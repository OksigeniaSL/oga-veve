/**
 * **El remolque de una avioneta desde su puesto hasta el eje de una calle** (ADR 0025, enmienda H153).
 *
 * En Los Rodeos, de la GA 2 —del AG4 al AG7— no se sale por sus medios: «The exit from the parking positions of the
 * General Aviation 2 (APN GA 2) apron shall be carried out by towing to the centre line of TWY W» (AD 2-GCXO, casilla
 * 20.1.2 J). Las avionetas están metidas de espaldas, con el morro hacia la calle, y el tractor las saca hacia delante,
 * tirando de la rueda de morro, hasta el eje de la W; ahí suelta, y de ahí se rueda.
 *
 * Es el tractor pequeño de cuna de la vuelta a la raya y su misma cuenta (`remolqueALaRaya`): el avión va hacia
 * delante, sin derrapar, girando con la rueda de morro llevada como mucho a setenta grados, y acaba unos metros por la
 * calle, encima de su eje y mirando hacia donde sigue. El motor, parado mientras tanto: nadie de tierra se acerca a la
 * rueda de morro con la hélice girando delante.
 */
import type { Aerodrome, Punto } from "./aerodrome";
import { conLaRuedaEn } from "./rueda-de-morro";
import { puestoEn } from "./puestos-del-aip";
import { type Empuje, type Pose, type PuntoXZ } from "./remolque";
import { remolqueALaRaya, type DestinoEnLaRaya } from "./vuelta-a-la-raya";

/** Lo que va del remolque al principio y al final: dónde está el avión en el puesto y el empuje, hacia delante. */
export interface RemolqueHastaLaCalle {
  /** El rumbo del avión aparcado, rad. */
  readonly rumbo: number;
  /** Su centro, con la rueda de morro en el punto del puesto. */
  readonly centro: PuntoXZ;
  /** Por dónde lo lleva el tractor, hacia delante: ver `Empuje.haciaDelante`. */
  readonly empuje: Empuje;
  /** La calle hasta la que se le remolca, por su letra. */
  readonly calle: string;
}

/** Lo que tiene que andar la calle desde el punto más cercano para saber hacia dónde se aleja del puesto, m. */
const PARA_SABER_HACIA_DONDE = 10;

/**
 * **El remolque desde el puesto que hay en `puesto` (ejes del mundo) hasta el eje de su calle** (`conTractorHasta`):
 * la rueda de morro en el punto del puesto, el avión mirando como aparca (`aparcadoAl`), y el tractor lo lleva hacia
 * delante hasta el punto del eje de esa calle más cercano al puesto y, de ahí, por ella, hacia donde se aleja del
 * puesto, que es la salida. `null` si el puesto no se deja con tractor, no dice cómo aparca o la calle no está.
 */
export function remolqueHastaSuCalle(
  aero: Pick<Aerodrome, "parkingPositions" | "taxiways">,
  puesto: PuntoXZ,
  batalla: number,
  morro: { readonly rueda: number },
): RemolqueHastaLaCalle | null {
  const suyo = puestoEn(aero, puesto.x, puesto.z);
  const calle = suyo?.aip?.conTractorHasta;
  const aparcadoAl = suyo?.aip?.aparcadoAl;
  if (!suyo || !calle || aparcadoAl === undefined) return null;
  const rumbo = (aparcadoAl * Math.PI) / 180;
  const punto = { x: suyo.xy[0], z: -suyo.xy[1] };
  const c = conLaRuedaEn(punto, rumbo, morro);
  const desde: Pose = { x: c.x, z: c.z, rumbo };
  // El eje de la calle: sus trozos de verdad, no las rayas solo pintadas de un puesto.
  let mejor: { d: number; trozo: readonly Punto[]; i: number; t: number } | null = null;
  for (const t of aero.taxiways ?? []) {
    if (t.ref !== calle || t.soloPintada) continue;
    for (let i = 1; i < t.path.length; i++) {
      const [a, b] = [t.path[i - 1]!, t.path[i]!];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const l2 = dx * dx + dy * dy;
      if (l2 < 1e-6) continue;
      const k = Math.max(0, Math.min(1, ((suyo.xy[0] - a[0]) * dx + (suyo.xy[1] - a[1]) * dy) / l2));
      const d = Math.hypot(a[0] + dx * k - suyo.xy[0], a[1] + dy * k - suyo.xy[1]);
      if (!mejor || d < mejor.d) mejor = { d, trozo: t.path, i, t: k };
    }
  }
  if (!mejor) return null;
  // La calle en los ejes del mundo, empezando en el punto más cercano y hacia donde se aleja del puesto.
  const { trozo, i, t } = mejor;
  const [a, b] = [trozo[i - 1]!, trozo[i]!];
  const cerca: PuntoXZ = { x: a[0] + (b[0] - a[0]) * t, z: -(a[1] + (b[1] - a[1]) * t) };
  const xz = (p: Punto): PuntoXZ => ({ x: p[0], z: -p[1] });
  const haciaElFinal = [cerca, ...trozo.slice(i).map(xz)];
  const haciaElPrincipio = [cerca, ...trozo.slice(0, i).reverse().map(xz)];
  const lejosDelPuesto = (raya: readonly PuntoXZ[]): number => {
    let s = 0;
    for (let k = 1; k < raya.length; k++) {
      const [p, q] = [raya[k - 1]!, raya[k]!];
      const l = Math.hypot(q.x - p.x, q.z - p.z);
      if (s + l >= PARA_SABER_HACIA_DONDE) {
        const f = (PARA_SABER_HACIA_DONDE - s) / l;
        return Math.hypot(p.x + (q.x - p.x) * f - punto.x, p.z + (q.z - p.z) * f - punto.z);
      }
      s += l;
    }
    return raya.length > 1 ? Math.hypot(raya.at(-1)!.x - punto.x, raya.at(-1)!.z - punto.z) : -Infinity;
  };
  const raya = lejosDelPuesto(haciaElFinal) >= lejosDelPuesto(haciaElPrincipio) ? haciaElFinal : haciaElPrincipio;
  if (raya.length < 2) return null;
  const destino: DestinoEnLaRaya = { punto: cerca, s: 0, rumbo: Math.atan2(raya[1]!.x - cerca.x, -(raya[1]!.z - cerca.z)) };
  const empuje = remolqueALaRaya(desde, raya, destino, batalla);
  return empuje ? { rumbo, centro: c, empuje: { ...empuje, haciaDelante: true }, calle } : null;
}

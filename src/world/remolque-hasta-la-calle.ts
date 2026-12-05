/**
 * **El remolque de una avioneta desde su puesto hasta el eje de una calle** (ADR 0025, enmienda H153).
 *
 * En Los Rodeos, de la GA 2 —del AG4 al AG7— no se sale por sus medios: «The exit from the parking positions of the
 * General Aviation 2 (APN GA 2) apron shall be carried out by towing to the centre line of TWY W» (AD 2-GCXO, casilla
 * 20.1.2 J). Las avionetas están metidas de espaldas, con el morro hacia la calle, y el tractor las saca hacia delante,
 * tirando de la rueda de morro, hasta el eje de la W; ahí suelta, y de ahí se rueda.
 *
 * Es el tractor pequeño de cuna de la vuelta a la raya: el avión va hacia delante, sin derrapar, girando con la rueda de
 * morro como mucho a `GIRO_CON_TRACTOR` (H160), y acaba en el eje de la calle, mirando hacia donde sigue. El motor,
 * parado mientras tanto: nadie de tierra se acerca a la rueda de morro con la hélice girando delante.
 */
import type { Aerodrome, Punto } from "./aerodrome";
import { conLaRuedaEn } from "./rueda-de-morro";
import { puestoEn } from "./puestos-del-aip";
import { diferencia, vector, type Empuje, type Pose, type PuntoXZ } from "./remolque";
import { empujaSobrePavimento } from "./ruedas-en-el-empuje";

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
 * delante hasta el eje de esa calle, cerca del punto más cercano al puesto, mirando hacia donde se aleja de él, que es
 * la salida. Con `sobreElPavimento`, solo un camino que lo cumpla. `null` si el puesto no se deja con tractor, no dice
 * cómo aparca, la calle no está o no hay camino.
 */
export function remolqueHastaSuCalle(
  aero: Pick<Aerodrome, "parkingPositions" | "taxiways">,
  puesto: PuntoXZ,
  batalla: number,
  morro: { readonly rueda: number },
  /** Si las posturas del centro del avión llevan sus ruedas por el pavimento: ver `empujaSobrePavimento`. */
  sobreElPavimento?: (poses: readonly Pose[]) => boolean,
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
  /*
   * **Con la rueda de morro como mucho a `GIRO_CON_TRACTOR`** (H160), como la llegada de espaldas: el camino más corto
   * hacia delante, un arco, una recta y otro arco (Dubins), hasta cada punto del eje de la calle a `BUSCA_DONDE_PARAR`
   * metros del más cercano, hacia la salida, mirando por ella. Se traza con el centro del avión, como
   * `remolqueDesdeSuCalle`, y medida en el tren principal la rueda de morro no pasa de ese ángulo. Se hacía con la cuenta
   * de la vuelta a la raya, que la deja llegar a setenta grados: el JAZ 40 giraba hasta 37 en el AG6.
   */
  const radio = batalla / Math.tan(GIRO_CON_TRACTOR);
  let elegido: { largo: number; poses: Pose[] } | null = null;
  let s = 0;
  for (let k = 1; k < raya.length && s <= BUSCA_DONDE_PARAR; k++) {
    const [p, q] = [raya[k - 1]!, raya[k]!];
    const l = Math.hypot(q.x - p.x, q.z - p.z);
    if (l < 1e-6) continue;
    const alCalle = Math.atan2(q.x - p.x, -(q.z - p.z));
    for (let d = 0; d < l && s + d <= BUSCA_DONDE_PARAR; d += PASO_DE_LA_PARADA) {
      const suelta: Pose = { x: p.x + ((q.x - p.x) * d) / l, z: p.z + ((q.z - p.z) * d) / l, rumbo: alCalle };
      for (const camino of dubins(desde, suelta, radio)) {
        if ((elegido && camino.largo >= elegido.largo) || camino.arcos > MAS_QUE_MEDIA_VUELTA) continue;
        const poses = camino.poses;
        const fin = poses.at(-1)!;
        if (Math.hypot(fin.x - suelta.x, fin.z - suelta.z) > 0.3) continue;
        if (sobreElPavimento && !sobreElPavimento(poses)) continue;
        elegido = { largo: camino.largo, poses };
      }
    }
    s += l;
  }
  // Lo deja el bucle, que TypeScript no sigue.
  const hecho = elegido as { largo: number; poses: Pose[] } | null;
  if (!hecho) return null;
  const { poses } = hecho;
  let [giro, largo] = [0, 0];
  for (let i = 1; i < poses.length; i++) {
    giro += diferencia(poses[i - 1]!.rumbo, poses[i]!.rumbo);
    largo += Math.hypot(poses[i]!.x - poses[i - 1]!.x, poses[i]!.z - poses[i - 1]!.z);
  }
  const fin = poses.at(-1)!;
  return { rumbo, centro: c, empuje: { poses, largo, radio, giro, cruce: { x: fin.x, z: fin.z }, haciaDelante: true }, calle };
}

/**
 * **Lo que gira la rueda de morro remolcada por un tractor**, rad: treinta grados a cada lado. «If the airplane is to
 * be towed by vehicle, never turn the nose wheel more than 30 degrees either side of center» (Cessna, manual del 172R;
 * H153). El radio del giro en el tren principal es la batalla entre la tangente de este ángulo: 2,9 m el JAZ 20.
 */
export const GIRO_CON_TRACTOR = (30 * Math.PI) / 180;

/** Lo que entra recto en la parada al final del empuje, m: para que el avión acabe derecho sobre su raya. */
const RECTO_EN_LA_PARADA = 4;

/** Lo que se busca dónde parar por la calle, a cada lado del punto más cercano al puesto, m, y de cuánto en cuánto. */
const BUSCA_DONDE_PARAR = 30;
const PASO_DE_LA_PARADA = 0.5;

/** De cuánto en cuánto van las posturas del empuje, m. */
const PASO_DEL_EMPUJE = 0.25;

/**
 * Lo más que suman los dos arcos, rad: la media vuelta del AG4 y el AG5 y lo que se corrige al entrar en la parada, sin dar
 * la vuelta entera. El JAZ 40 en el AG5 suma 216°: 195 de la media vuelta y 21 de la entrada.
 */
const MAS_QUE_MEDIA_VUELTA = (240 * Math.PI) / 180;

/** **El avión del tráfico, para el remolque de espaldas** (H162): su batalla y si las posturas de su centro llevan sus ruedas por el pavimento. */
export interface PorSusRuedas {
  readonly batalla: number;
  readonly sobreElPavimento: (poses: readonly Pose[]) => boolean;
}

/** Lo que va del remolque de espaldas: dónde se para el avión en la calle, y el empuje desde ahí hasta la parada. */
export interface RemolqueDesdeLaCalle {
  /** Dónde para el avión que llega, en el eje de la calle y mirando hacia donde venía rodando. */
  readonly parada: Pose;
  /** El empuje, hacia atrás, de la parada en la calle a la del puesto: ver `Empuje`. */
  readonly empuje: Empuje;
  /** El rumbo del avión aparcado, rad, y su centro con la rueda de morro en el punto del puesto. */
  readonly rumbo: number;
  readonly centro: PuntoXZ;
  /** La calle en la que para, por su letra. */
  readonly calle: string;
}

/**
 * **La llegada a un puesto que se deja con tractor hasta una calle** (H158): el avión llega rodando por el eje de la
 * calle, para en él frente al puesto, apaga, y el tractor lo mete de espaldas hasta la parada, mirando como aparca.
 *
 * Es lo que pide la GA 2 de Los Rodeos: quien llega por la W mira al oeste, y la 20.1.4 del AIP no deja dar la media
 * vuelta en ella rodando. El giro lo da el tractor, empujando, y no es el remolque de `remolqueHastaSuCalle` del revés:
 * ese empezaría en la W mirando al este.
 *
 * El camino es el más corto que se da con la rueda de morro como mucho a `GIRO_CON_TRACTOR`: un arco, una recta y otro
 * arco (Dubins), del puesto a cada punto de la calle a `BUSCA_DONDE_PARAR` metros del más cercano, recorrido del revés,
 * y entrando los últimos `RECTO_EN_LA_PARADA` metros derecho. Con `pavimento`, solo los que no sacan ninguna de las
 * tres ruedas. `null` si el puesto no es de tractor, no dice cómo aparca, o no hay camino.
 *
 * **Y el tráfico** (H162), que no tiene la ficha de un avión de quien juega: trae su batalla y cómo mira sus tres
 * ruedas sobre el pavimento (`PorSusRuedas`), como en el remolque hacia delante de la H160.
 */
export function remolqueDesdeSuCalle(
  aero: Pick<Aerodrome, "parkingPositions" | "taxiways">,
  puesto: PuntoXZ,
  avion: Parameters<typeof empujaSobrePavimento>[0] | PorSusRuedas,
  morro: { readonly rueda: number },
  pavimento?: (p: Punto) => boolean,
  /**
   * Dónde se ha parado ya el avión, si se ha parado (H159): el empuje sale de ahí, y no de la parada que se busca por la
   * calle, que es la que da el plan para rodar hasta ella.
   */
  desde?: Pose,
): RemolqueDesdeLaCalle | null {
  const suyo = puestoEn(aero, puesto.x, puesto.z);
  const calle = suyo?.aip?.conTractorHasta;
  const aparcadoAl = suyo?.aip?.aparcadoAl;
  if (!suyo || !calle || aparcadoAl === undefined) return null;
  const rumbo = (aparcadoAl * Math.PI) / 180;
  const centro = conLaRuedaEn({ x: suyo.xy[0], z: -suyo.xy[1] }, rumbo, morro);
  const radio = avion.batalla / Math.tan(GIRO_CON_TRACTOR);
  // Donde se puede parar: el trozo de la calle más cercano al puesto, recorrido hacia él, que es como se llega.
  let mejor: { d: number; trozo: readonly Punto[]; s: number } | null = null;
  for (const t of aero.taxiways ?? []) {
    if (t.ref !== calle || t.soloPintada || t.path.length < 2) continue;
    const alFinal = Math.hypot(t.path.at(-1)![0] - suyo.xy[0], t.path.at(-1)![1] - suyo.xy[1]);
    const alPrincipio = Math.hypot(t.path[0]![0] - suyo.xy[0], t.path[0]![1] - suyo.xy[1]);
    const trozo = alFinal <= alPrincipio ? t.path : [...t.path].reverse();
    let s = 0;
    for (let i = 1; i < trozo.length; i++) {
      const [a, b] = [trozo[i - 1]!, trozo[i]!];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const l = Math.hypot(dx, dy);
      if (l < 1e-6) continue;
      const k = Math.max(0, Math.min(1, ((suyo.xy[0] - a[0]) * dx + (suyo.xy[1] - a[1]) * dy) / (l * l)));
      const d = Math.hypot(a[0] + dx * k - suyo.xy[0], a[1] + dy * k - suyo.xy[1]);
      if (!mejor || d < mejor.d) mejor = { d, trozo, s: s + k * l };
      s += l;
    }
  }
  if (!mejor) return null;
  // El avión, saliendo de frente de su parada: desde ahí se busca hasta la calle, y luego se recorre del revés.
  const v = vector(rumbo);
  const recto: Pose = { x: centro.x + v.x * RECTO_EN_LA_PARADA, z: centro.z + v.z * RECTO_EN_LA_PARADA, rumbo };
  let elegido: { largo: number; poses: Pose[]; parada: Pose } | null = null;
  const probar = (parada: Pose): void => {
    for (const camino of dubins(recto, parada, radio)) {
      const largo = RECTO_EN_LA_PARADA + camino.largo;
      // Sin dar vueltas: de la calle a la parada se gira como mucho la media vuelta y un poco.
      if ((elegido && largo >= elegido.largo) || camino.arcos > MAS_QUE_MEDIA_VUELTA) continue;
      const fin = camino.poses.at(-1)!;
      if (Math.hypot(fin.x - parada.x, fin.z - parada.z) > 0.3) continue;
      // Del revés: de la calle a la parada, siempre hacia atrás.
      const poses = [...enRecta(centro, rumbo, RECTO_EN_LA_PARADA), ...camino.poses.slice(1)].reverse();
      if ("sobreElPavimento" in avion ? !avion.sobreElPavimento(poses) : pavimento && !empujaSobrePavimento(avion, poses, pavimento)) continue;
      elegido = { largo, poses, parada };
    }
  };
  if (desde) probar(desde);
  const { trozo } = mejor;
  let s = 0;
  for (let i = 1; i < trozo.length && !desde; i++) {
    const [a, b] = [trozo[i - 1]!, trozo[i]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-6) continue;
    const alCalle = (Math.atan2(b[0] - a[0], b[1] - a[1]) + 2 * Math.PI) % (2 * Math.PI);
    for (let k = 0; k <= l; k += PASO_DE_LA_PARADA) {
      if (Math.abs(s + k - mejor.s) > BUSCA_DONDE_PARAR) continue;
      probar({ x: a[0] + ((b[0] - a[0]) * k) / l, z: -(a[1] + ((b[1] - a[1]) * k) / l), rumbo: alCalle });
    }
    s += l;
  }
  // Lo deja `probar`, que TypeScript no sigue dentro de la función.
  const hecho = elegido as { largo: number; poses: Pose[]; parada: Pose } | null;
  if (!hecho) return null;
  const { poses, largo, parada } = hecho;
  let giro = 0;
  for (let i = 1; i < poses.length; i++) giro += diferencia(poses[i - 1]!.rumbo, poses[i]!.rumbo);
  return { parada, empuje: { poses, largo, radio, giro, cruce: { x: parada.x, z: parada.z }, alPuesto: true }, rumbo, centro, calle };
}

/** Las posturas de una recta de `largo` metros desde `p`, hacia `rumbo`, de `PASO_DEL_EMPUJE` en `PASO_DEL_EMPUJE`. */
function enRecta(p: PuntoXZ, rumbo: number, largo: number): Pose[] {
  const v = vector(rumbo);
  const n = Math.max(1, Math.round(largo / PASO_DEL_EMPUJE));
  return Array.from({ length: n + 1 }, (_, i) => ({ x: p.x + (v.x * largo * i) / n, z: p.z + (v.z * largo * i) / n, rumbo }));
}

/**
 * **Los caminos de Dubins de `a` a `b`, hacia delante**: arco, recta, arco, con el radio de giro `r`, a izquierda o a
 * derecha a cada lado de la recta. Cada uno con sus posturas, de `PASO_DEL_EMPUJE` en `PASO_DEL_EMPUJE`. En los ejes del
 * mundo: `x` al este, `z` al sur, rumbos del norte a la derecha.
 */
function dubins(a: Pose, b: Pose, r: number): { largo: number; arcos: number; poses: Pose[] }[] {
  // En el plano de siempre: este, norte, y el ángulo desde el este hacia el norte.
  const [ae, an, at] = [a.x, -a.z, Math.PI / 2 - a.rumbo];
  const bt = Math.PI / 2 - b.rumbo;
  const vuelta = (x: number) => ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const [dx, dy] = [(b.x - ae) / r, (-b.z - an) / r];
  const d = Math.hypot(dx, dy);
  const th = Math.atan2(dy, dx);
  const [al, be] = [vuelta(at - th), vuelta(bt - th)];
  const [sa, sb, ca, cb, cab] = [Math.sin(al), Math.sin(be), Math.cos(al), Math.cos(be), Math.cos(al - be)];
  const palabras: { w: string; t: number; p: number; q: number }[] = [];
  let p2 = 2 + d * d - 2 * cab + 2 * d * (sa - sb);
  if (p2 >= 0) {
    const tmp = Math.atan2(cb - ca, d + sa - sb);
    palabras.push({ w: "LSL", t: vuelta(-al + tmp), p: Math.sqrt(p2), q: vuelta(be - tmp) });
  }
  p2 = 2 + d * d - 2 * cab + 2 * d * (sb - sa);
  if (p2 >= 0) {
    const tmp = Math.atan2(ca - cb, d - sa + sb);
    palabras.push({ w: "RSR", t: vuelta(al - tmp), p: Math.sqrt(p2), q: vuelta(-be + tmp) });
  }
  p2 = -2 + d * d + 2 * cab + 2 * d * (sa + sb);
  if (p2 >= 0) {
    const p = Math.sqrt(p2);
    const tmp = Math.atan2(-ca - cb, d + sa + sb) - Math.atan2(-2, p);
    palabras.push({ w: "LSR", t: vuelta(-al + tmp), p, q: vuelta(-be + tmp) });
  }
  p2 = -2 + d * d + 2 * cab - 2 * d * (sa + sb);
  if (p2 >= 0) {
    const p = Math.sqrt(p2);
    const tmp = Math.atan2(ca + cb, d - sa - sb) - Math.atan2(2, p);
    palabras.push({ w: "RSL", t: vuelta(al - tmp), p, q: vuelta(be - tmp) });
  }
  return palabras.map(({ w, t, p, q }) => {
    let [e, n, ang] = [ae, an, at];
    const poses: Pose[] = [{ x: e, z: -n, rumbo: a.rumbo }];
    [t, p, q].forEach((tramo, k) => {
      const largo = tramo * r;
      const pasos = Math.max(1, Math.ceil(largo / PASO_DEL_EMPUJE));
      const ds = largo / pasos;
      const lado = w[k] === "L" ? 1 : w[k] === "R" ? -1 : 0;
      for (let i = 0; i < pasos; i++) {
        if (lado === 0) {
          e += Math.cos(ang) * ds;
          n += Math.sin(ang) * ds;
        } else {
          const dang = (lado * ds) / r;
          e += lado * r * (Math.sin(ang + dang) - Math.sin(ang));
          n -= lado * r * (Math.cos(ang + dang) - Math.cos(ang));
          ang += dang;
        }
        poses.push({ x: e, z: -n, rumbo: vuelta(Math.PI / 2 - ang) });
      }
    });
    return { largo: (t + p + q) * r, arcos: t + q, poses };
  });
}

/**
 * **Lo que recula el tractor que viene a la calle** (H163), m: se para delante del morro de quien ha apagado en la W y
 * vuelve marcha atrás hasta la rueda. Doce, los de la vuelta a la raya, lo paraban en la GA 2 de Los Rodeos junto a la
 * punta del ala del AG5; con seis queda en la losa libre.
 */
export const RECULA_EN_LA_CALLE = 6;

/**
 * **Lo que se aparta el tractor de un avión aparcado**, m, del centro del tractor a su fuselaje o a su ala: medio ancho
 * del tractor y lo que se deja a un ala parada.
 */
const APARTE_DE_LOS_APARCADOS = 2.5;

/**
 * **Por dónde viene el tractor a meter a alguien de espaldas en su puesto** (H163): de donde espera hasta la calle, en
 * metros del mundo, de lo que dice la ficha del puesto (`tractorViene`). Sin eso, `null`, y el tractor aparece ya
 * enganchado, como antes.
 */
export function porDondeVieneElTractor(aero: Aerodrome, puesto: PuntoXZ): PuntoXZ[] | null {
  const viene = puestoEn(aero, puesto.x, puesto.z)?.aip?.tractorViene;
  return viene?.length ? viene.map(([x, y]) => ({ x, z: -y })) : null;
}

/**
 * **Si el tractor viene sin salirse del pavimento y sin pasar por encima de nadie aparcado** (H163): cada medio metro de
 * su camino, con el centro sobre el pavimento dibujado y a `APARTE_DE_LOS_APARCADOS` del avión que pudiera estar en los
 * otros puestos de su misma calle de tractor (`conTractorHasta`), con el morro en su punto y mirando como aparca
 * (`aparcadoAl`): el fuselaje de un metro por delante a siete por detrás, y el ala, metro y medio detrás del punto, de seis
 * a cada lado. El puesto al que va, no, que está libre.
 */
export function tractorSinPisarANadie(aero: Aerodrome, camino: readonly PuntoXZ[], puesto: PuntoXZ, pavimento: (p: Punto) => boolean): boolean {
  const calle = puestoEn(aero, puesto.x, puesto.z)?.aip?.conTractorHasta;
  const aparcados: [PuntoXZ, PuntoXZ][] = [];
  for (const p of aero.parkingPositions ?? []) {
    if (!calle || p.aip?.conTractorHasta !== calle || p.aip.aparcadoAl === undefined) continue;
    const punto = { x: p.xy[0], z: -p.xy[1] };
    if (Math.hypot(punto.x - puesto.x, punto.z - puesto.z) < 1) continue;
    const v = vector((p.aip.aparcadoAl * Math.PI) / 180);
    const ala = { x: punto.x - v.x * 1.5, z: punto.z - v.z * 1.5 };
    aparcados.push([
      { x: punto.x + v.x, z: punto.z + v.z },
      { x: punto.x - v.x * 7, z: punto.z - v.z * 7 },
    ]);
    aparcados.push([
      { x: ala.x - v.z * 6, z: ala.z + v.x * 6 },
      { x: ala.x + v.z * 6, z: ala.z - v.x * 6 },
    ]);
  }
  for (let i = 1; i < camino.length; i++) {
    const [a, b] = [camino[i - 1]!, camino[i]!];
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    for (let k = 0; k <= l; k += 0.5) {
      const p = l < 1e-6 ? a : { x: a.x + ((b.x - a.x) * k) / l, z: a.z + ((b.z - a.z) * k) / l };
      if (!pavimento([p.x, -p.z])) return false;
      if (aparcados.some(([u, w]) => alSegmento(p, u, w) < APARTE_DE_LOS_APARCADOS)) return false;
    }
  }
  return true;
}

/** Lo que hay de `p` al segmento de `a` a `b`, m. */
function alSegmento(p: PuntoXZ, a: PuntoXZ, b: PuntoXZ): number {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const l2 = dx * dx + dz * dz;
  const t = l2 < 1e-9 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2));
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
}

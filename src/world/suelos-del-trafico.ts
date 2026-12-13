/**
 * **El suelo del tráfico de cada campo, hecho una vez** (ADR 0028, enmienda H263).
 *
 * `sueloDelTrafico` arma el grafo de las calles de un aeródromo y, a la primera
 * pregunta, las cuentas que de él salen siempre igual: si entre la plataforma y
 * la pista hay una sola calle (`unaSolaCalle`), con una búsqueda de ruta de cada
 * boca de la pista a cada puesto. El juego lo armaba de nuevo cada vez que
 * montaba el tráfico de un campo —al cambiar de campo, en pleno vuelo—, y la
 * radio lo preguntaba en ese mismo fotograma. Medido saltando de El Hierro a
 * encima de La Gomera con la CPU ×4 y la Intel: la calle única, 50 ms, y quién
 * le tapa la salida a quién, 15, dentro de un cuadro de 300.
 *
 * Aquí se guarda uno por aeródromo y por pista en uso, **con lo único que lee
 * de la pista** —el centro, el rumbo, el largo y el umbral desplazado— y el
 * ancho. El mismo aeródromo con la misma pista da el mismo suelo: no guarda
 * nada que no sea lo que ya calcularía otra vez —sus cuentas se apuntan la
 * primera vez que se hacen, y la altura del sol se le pregunta cada vez, que es
 * lo único que cambia con la hora—. Y así se puede preparar antes de hacer
 * falta: ver `prepararLosSuelosDeLosVecinos` en `game.ts`.
 */
import type { Aerodrome } from "./aerodrome";
import { sueloDelTrafico, type PistaEnUso, type SueloDelTrafico } from "./suelo-del-trafico";

export class SuelosDelTrafico {
  private readonly hechos = new WeakMap<Aerodrome, Map<string, SueloDelTrafico | null>>();
  /** Cuántos se han armado de verdad. Para las pruebas. */
  armados = 0;

  constructor(
    /** La altura del sol ahora, grados, para los puestos que cierran de noche. Ver `sueloDelTrafico`. */
    private readonly alturaDelSol?: () => number | null,
    /** Quién lo arma: `sueloDelTrafico`, salvo en las pruebas. */
    private readonly armar: typeof sueloDelTrafico = sueloDelTrafico,
  ) {}

  /** El suelo de ese aeródromo con esa pista en uso y ese ancho, armado la primera vez. */
  de(aero: Aerodrome, pista: PistaEnUso, ancho: number): SueloDelTrafico | null {
    let delCampo = this.hechos.get(aero);
    if (!delCampo) this.hechos.set(aero, (delCampo = new Map()));
    // `String` de un double es exacto de ida y vuelta: dos pistas con la misma llave son la misma.
    const llave = `${pista.x}|${pista.z}|${pista.heading}|${pista.length}|${pista.desplazado ?? ""}|${ancho}`;
    if (delCampo.has(llave)) return delCampo.get(llave) ?? null;
    const sol = this.alturaDelSol;
    const suelo = this.armar(aero, pista, ancho, undefined, sol ? () => sol() : undefined);
    this.armados++;
    delCampo.set(llave, suelo);
    return suelo;
  }
}

/**
 * **El ancho de la pista en uso**: el de la pista del aeródromo cuyo centro cae más cerca del de la pista en uso, o
 * 45 m si no hay ninguna. Es el que le da el juego al suelo del tráfico.
 */
export function anchoDeLaPistaEnUso(
  aero: Aerodrome | null | undefined,
  pista: { readonly x: number; readonly z: number },
): number {
  return (
    aero?.runways
      .map((r) => {
        const a = r.centerline[0] ?? [0, 0];
        const b = r.centerline[r.centerline.length - 1] ?? a;
        const cx = (a[0] + b[0]) / 2;
        const cz = -(a[1] + b[1]) / 2;
        return { r, d: Math.hypot(cx - pista.x, cz - pista.z) };
      })
      .sort((p, q) => p.d - q.d)[0]?.r.widthM ?? 45
  );
}

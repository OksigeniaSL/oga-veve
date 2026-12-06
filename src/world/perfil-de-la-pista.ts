/**
 * **La cota de la pista a lo largo, con cada cota donde la pone su AIP.**
 *
 * En el fichero de cada aeródromo, `xy` es la punta de la pista y `elevM` la
 * cota del umbral, la del AD 2.12. Donde el umbral está en la punta son el
 * mismo punto. Donde está desplazado, no: en Fuerteventura el umbral de la 01
 * está a mil metros de la punta sur, a 11,3 m, y la punta está a 7,31 (12.1
 * Perfil, AD 2-GCFV-7). El mundo ponía la cota del umbral en la punta, así que
 * el asfalto del tramo desplazado no tenía su cota y el umbral tampoco: 3,4 m
 * de más en el de la 01 (ADR 0019, enmienda H172).
 *
 * Aquí la cota del umbral va **en el umbral**, a `displacedM` de la punta, y la
 * de la punta (`endElevM`) va en la punta cuando el AIP la publica. Entre dos
 * puntos conocidos, una recta. Donde no se publica la punta, la recta entre
 * los dos umbrales sigue hasta ella, que es lo único que se sabe.
 *
 * Lo usan los cuatro que leen la cota de la pista: el asfalto dibujado
 * (`aerodrome.ts`), el aplanado del terreno y el suelo de las ruedas
 * (`terrain.ts`) y la pendiente de la cuenta (`pendiente-de-la-pista.ts`). Si
 * cada uno la sacara por su lado, el asfalto, el suelo y la cuenta dirían
 * cosas distintas.
 *
 * Sin nada desplazado quedan dos nudos, en 0 y en 1, y la cota sale con la
 * misma cuenta de antes, al bit: el pavimento horneado de esas pistas no cambia.
 */

/** Lo que hace falta de un umbral para poner su cota. */
export interface UmbralConCota {
  readonly xy: readonly [number, number] | null;
  readonly elevM: number | null;
  readonly displacedM: number;
  /** La cota de la punta de la pista, si el AIP la publica. */
  readonly endElevM?: number | null;
}

/** Un punto del perfil: cuánto se lleva de punta a punta, de 0 a 1, y su cota. */
export interface NudoDelPerfil {
  readonly t: number;
  readonly cota: number;
}

/**
 * Los puntos de cota conocida, de la punta de `a` (t = 0) a la de `b` (t = 1).
 * Vacío si a alguno le falta la posición o la cota.
 */
export function nudosDelPerfil(a: UmbralConCota, b: UmbralConCota): readonly NudoDelPerfil[] {
  if (!a.xy || !b.xy || a.elevM === null || b.elevM === null) return [];
  const largo = Math.hypot(b.xy[0] - a.xy[0], b.xy[1] - a.xy[1]);
  if (!(largo > 0)) return [];
  const nudos: NudoDelPerfil[] = [];
  const dA = a.displacedM > 0 ? a.displacedM : 0;
  const dB = b.displacedM > 0 ? b.displacedM : 0;
  if (dA > 0 && typeof a.endElevM === "number") nudos.push({ t: 0, cota: a.endElevM });
  nudos.push({ t: dA / largo, cota: a.elevM });
  nudos.push({ t: 1 - dB / largo, cota: b.elevM });
  if (dB > 0 && typeof b.endElevM === "number") nudos.push({ t: 1, cota: b.endElevM });
  return nudos;
}

/**
 * La cota en `t`, entre los nudos. Antes del primero y después del último
 * sigue el tramo de al lado: sin la punta publicada, la recta entre umbrales.
 */
export function cotaEnElPerfil(nudos: readonly NudoDelPerfil[], t: number): number {
  let i = 0;
  while (i < nudos.length - 2 && t > nudos[i + 1]!.t) i++;
  const p = nudos[i]!;
  const q = nudos[i + 1] ?? p;
  const tramo = q.t - p.t;
  if (!(tramo > 0)) return p.cota;
  return p.cota + (q.cota - p.cota) * ((t - p.t) / tramo);
}


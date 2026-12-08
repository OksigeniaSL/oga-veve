/**
 * **El punto donde empieza la aproximación, cuando hace dar la vuelta** (H197).
 *
 * Hay cartas cuya aproximación empieza lejos del campo y al otro lado: la RNP
 * de la 01 de Fuerteventura arranca en SOTAD, cincuenta y tres kilómetros al
 * sur de la pista (AIP España, AD 2-GCFV IAC 8). Quien llega desde Lanzarote
 * pasa la isla de largo, baja hacia el sur alejándose y en SOTAD vira casi en
 * redondo para volver por DEMEX y LIRBU, alineado con la pista y bajando de a
 * poco. Desde el asiento eso es lo más raro del vuelo: nos alejamos del sitio
 * al que vamos. El juego decía justo ahí, sin razón, «nos alejamos mucho del
 * campo» (ver `vaPorLaRuta` en `perdido.ts`); lo que pasa de verdad es que la
 * carta empieza allí, y eso es lo que se cuenta.
 *
 * Se cuenta al pasar el punto de inicio (IAF) cuando la ruta vira en él más
 * de noventa grados, que es cuando se da la vuelta. Donde se llega al punto de
 * inicio de frente no hay nada raro que contar.
 */

import type { Fijo } from "./ruta";

/** Más de esto de giro en el punto de inicio es darse la vuelta, rad. */
export const DA_LA_VUELTA = Math.PI / 2;

const rumbo = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.atan2(b.x - a.x, -(b.z - a.z));

/**
 * **Si el punto `i` de la ruta es el de inicio de la aproximación y en él se
 * da la vuelta**: papel `iaf`, con tramo de llegada y de salida, y más de
 * `DA_LA_VUELTA` entre los dos.
 */
export function daLaVueltaEnElInicio(fijos: readonly Pick<Fijo, "x" | "z" | "papel">[], i: number): boolean {
  const a = fijos[i - 1];
  const b = fijos[i];
  const c = fijos[i + 1];
  if (!a || !b || !c || b.papel !== "iaf") return false;
  let giro = rumbo(b, c) - rumbo(a, b);
  while (giro > Math.PI) giro -= 2 * Math.PI;
  while (giro < -Math.PI) giro += 2 * Math.PI;
  return Math.abs(giro) > DA_LA_VUELTA;
}

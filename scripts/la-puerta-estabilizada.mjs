/**
 * **La puerta de la final estabilizada, y qué se hace si no se pasa.**
 *
 * Es el criterio de aproximación estabilizada de la Flight Safety Foundation
 * (*ALAR Briefing Note 7.1*, «Stabilized Approach», 2000), el que llevan las
 * compañías en sus manuales: a mil pies en instrumental y a quinientos en
 * visual, el avión va configurado, de la Vref a la Vref más veinte nudos, en la
 * senda y en el eje, derecho y bajando a no más de mil pies por minuto. Y lo
 * que dice a continuación es lo que importa: «An approach that becomes
 * unstabilized below 1,000 feet above airport elevation in IMC or below 500
 * feet above airport elevation in VMC requires an immediate go-around». Es la
 * regla de las tres eses aplicada a la final: renunciar es ganar.
 *
 * El banco medía la puerta y seguía. Con aire movido —`03018G30KT` en Gran
 * Canaria, `03020KT` con la capa de abajo saltando en Los Rodeos— el piloto del
 * banco llegaba a la puerta bajando a cinco o seis metros por segundo, o con
 * la velocidad por encima del margen, y tocaba igual: lo que no hace nadie que
 * vuele de verdad, y lo que el juego enseña a no hacer. Ahora se va al aire.
 *
 * **Y dos veces como mucho.** Después de dos frustradas por lo mismo, una
 * tripulación se va a otro campo; este banco no tiene otro campo, así que
 * aterriza en la tercera y la comprobación de la puerta lo dice en rojo, que
 * es lo honrado: el piloto no ha sabido estabilizar esa final.
 *
 * **Y lo que se mide es la media de los últimos cinco segundos**, en la
 * velocidad, en lo que baja y en el rumbo por el suelo: con rachas, una muestra
 * suelta cae por encima o por debajo según la pille la ráfaga, y el criterio
 * habla de lo sostenido («sink rate is no greater than 1,000 fpm»), no de un
 * pico de un segundo.
 *
 * Sin nada de fuera: el banco copia `seVaPorLaPuerta` a la página como texto,
 * y `fallosDeLaPuerta` la usa también la comprobación del final.
 */

/** Cuántas veces se va el banco al aire por no llegar estabilizado antes de quedarse. */
export const FRUSTRADAS_POR_LA_PUERTA = 2;

/**
 * Lo que falla en la puerta, en palabras, o una lista vacía si se pasó bien.
 *
 * @param {{
 *   nudos: number, vref: number, flaps: number, tren: number,
 *   senda: number, tolSenda: number, eje: number, tolEje: number,
 *   rumbo: number, baja: number,
 * }} p la puerta, como la apunta el banco
 * @param {{ llevaFlaps?: boolean, trenRetractil?: boolean }} avion
 * @returns {string[]}
 */
export function fallosDeLaPuerta(p, avion) {
  const fallos = [];
  if (avion.llevaFlaps && p.flaps < 0.95) fallos.push(`flaps ${p.flaps}`);
  if (avion.trenRetractil && p.tren < 0.99) fallos.push("sin tren");
  if (p.nudos < p.vref || p.nudos > p.vref + 20) fallos.push(`${p.nudos} kt con Vref ${p.vref}`);
  if (Math.abs(p.senda) > p.tolSenda) fallos.push(`${p.senda} m de la senda (±${p.tolSenda})`);
  if (Math.abs(p.eje) > p.tolEje) fallos.push(`${p.eje} m del eje (±${p.tolEje})`);
  if (p.rumbo > 5) fallos.push(`${p.rumbo}° cruzado`);
  // Mil pies por minuto son 5,08 m/s.
  if (p.baja > 5.08) fallos.push(`bajando a ${p.baja} m/s de media`);
  return fallos;
}

/**
 * **Si el piloto del banco se va al aire en la puerta.**
 *
 * Solo si la final pasó por la puerta desde arriba: la que empieza por debajo
 * —un circuito bajo de un campo pequeño— se mide en el primer instante de la
 * final, todavía saliendo del viraje desde la base, y eso no es una final que
 * se haya desestabilizado sino una que aún no ha empezado. Ahí la puerta se
 * sigue apuntando y la comprobación la dice, pero el banco no se va.
 *
 * @param {{ fallos: string[], empezoPorDebajo: boolean, yaSeFue: number }} p
 * @returns {boolean}
 */
export function seVaPorLaPuerta(p) {
  // El 2 es `FRUSTRADAS_POR_LA_PUERTA`, repetido porque esto viaja a la página como texto.
  return p.fallos.length > 0 && !p.empezoPorDebajo && p.yaSeFue < 2;
}

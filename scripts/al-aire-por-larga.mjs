/**
 * **Si el piloto del banco se va al aire por toma larga** (H108): volando, por
 * debajo de los quince metros, pasada la zona de toma y con pista para irse.
 *
 * Es la regla del juego —`TomaLarga.paso` en `src/flight/toma-larga.ts`, con
 * su `ALTURA_DE_LA_RECOGIDA` y su `PISTA_PARA_IRSE`—, que la instructora
 * propone «así no, nos vamos al aire», y es lo que hace quien vuela un
 * reactor: «Do not allow the airplane to float» (Boeing, *777/787 Flight Crew
 * Training Manual*, FCT 777/787 (TM), rev. 14, 2021, p. 6.10), y una recogida
 * que saca la toma de la zona «is not impressive, desirable, or consistent
 * with safety» (FAA, AC 91-79A Chg 2, ap. 1, 4.a). El banco seguía flotando:
 * el JAZ 110 en La Palma tocó a 560 m con la zona del juego acabando en 500,
 * y el juego le negó las gafas.
 *
 * Sin nada de fuera, y con los números del juego repetidos aquí porque el
 * banco lo copia a la página como texto; `recogida-del-banco.test.mjs` lo ata
 * a `TomaLarga`.
 *
 * @param {{
 *   ruedas: number, // m sobre la pista
 *   pasado: number, // m pasado el umbral de aterrizaje
 *   zona: number,   // m pasado el umbral donde acaba la zona de toma del juego
 *   queda: number,  // m de pista por delante
 * }} p
 * @returns {boolean}
 */
export function alAirePorLarga(p) {
  return p.ruedas < 15 && p.pasado > p.zona && p.queda > 400;
}

/**
 * **Y la toma larga a propósito del banco, aguantada a un metro hasta pasar la
 * zona** (H116), en los reactores que no recogen a la altura de su manual: lo
 * que pide bajar la recogida, sin bajar nunca de lo que deja las ruedas a un
 * metro de la pista, o `null` pasada la zona, que es donde se va al aire
 * (`alAirePorLarga`).
 *
 * `OGA_TOMA_LARGA` pedía a `pideAlPuntoDeToma` un punto a cincuenta metros del
 * final de la zona, y eso solo le quita el empujón al que flota —el 787 en La
 * Palma llega así al final de la zona con las ruedas a un metro, y se va—. Al
 * que toca por su cuenta no lo aguanta en el aire: el JAZ 90 en Tukã tocó a
 * 512, 518, 581 y 527 m, con la zona de Los Rodeos acabando en 600, y la ida
 * al aire rozando la pista, que es lo que se quería ver, no se dio. Esto es
 * la otra palanca: un suelo a lo que se baja, que se acerca al metro en
 * `AGUANTA_EN`, y por debajo del metro pide subir.
 *
 * No es lo que se enseña —«Do not allow the airplane to float» (Boeing,
 * *777/787 Flight Crew Training Manual*, FCT 777/787 (TM), rev. 14, 2021,
 * p. 6.10)—: es lo que hace falta para provocar una sola vez lo que el juego
 * tiene que saber resolver, la ida al aire de una toma larga que roza.
 *
 * Sin nada de fuera, y con sus números aquí: el banco lo copia a la página como
 * texto.
 *
 * @param {{
 *   pide: number,   // lo que pide la recogida, m/s, negativo bajando
 *   ruedas: number, // m sobre la pista
 *   pasado: number, // m pasado el umbral de aterrizaje
 *   zona: number,   // m pasado el umbral donde acaba la zona de toma del juego
 * }} p
 * @returns {number | null}
 */
export function aguantaHastaPasarLaZona(p) {
  if (!(p.pasado <= p.zona)) return null;
  // Las ruedas a un metro, y el segundo y medio en que se acerca a él, aquí porque esto viaja como texto.
  const A_UN_METRO = 1;
  const AGUANTA_EN = 3;
  return Math.max(p.pide, (A_UN_METRO - p.ruedas) / AGUANTA_EN);
}

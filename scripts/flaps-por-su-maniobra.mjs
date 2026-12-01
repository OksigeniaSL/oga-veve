/**
 * **Los flaps de la subida y del viento cruzado, por la de maniobra de cada
 * muesca** (H132): la muesca más limpia que se puede volar a la indicada que
 * se lleva, la del piloto del vuelo entero (`configurar` en
 * `verificar-vuelo-entero.mjs`). Vive aparte para poder probarla: el banco la
 * mete en la página tal cual, como texto, y `flaps-por-su-maniobra.test.mjs`
 * la mide contra la ficha.
 *
 * Del viento en cola en adelante el banco ya volaba así —«lower flaps before
 * going below green dot SPD» (C. Regli, *Embraer EMB190 – Summary*, 2025,
 * p. 2-19), ver `deManiobra`—, pero hasta él, una vez fuera los de despegue o
 * los de la frustrada, pedía el ala limpia a cualquier velocidad. Y la de
 * circuito de los reactores es la de maniobra **con los flaps del viento en
 * cola** (`velocidadDeCircuito` en `aircraft.ts`): la del JAZ 90, 170 nudos
 * verdaderos, 162 indicados a la altura del circuito de Los Rodeos, cuando
 * limpio no maniobra por debajo de 176. Tras irse al aire por toma larga, el
 * JAZ 90 viró al viento cruzado limpio, a 146–156 nudos, con el ala en el
 * avisador —«stall, stall» cuatro veces—, bajó de 287 a 102 m sobre la pista
 * en veinte segundos y acabó contra la ladera de Anaga.
 *
 * Lo que se hace de verdad es sacar la muesca que pide la velocidad cuando se
 * baja de la de maniobra de la que se lleva, y recogerla solo a la de
 * maniobra de la más limpia. Con un margen al sacarla
 * (`holgura`) para que una racha no la meta y la saque cada segundo.
 *
 * Sin nada de fuera: el banco lo copia a la página como texto.
 *
 * @param {{
 *   indicada: number,             // la que se lleva, m/s
 *   maniobras: readonly number[], // la de maniobra con cada muesca de la palanca, indicada, m/s; la 0, limpio
 *   lleva: number,                // la muesca en que está la palanca ahora
 *   holgura: number,              // m/s por debajo de la de maniobra a los que se saca la siguiente
 * }} p
 * @returns {number} la muesca de la palanca que se pide
 */
export function muescaPorSuManiobra(p) {
  const n = p.maniobras.length;
  if (n === 0) return 0;
  for (let k = 0; k < n; k++) {
    // Recoger hasta k pide su de maniobra entera; quedarse o sacar, con la holgura.
    const basta = k < p.lleva ? p.maniobras[k] : p.maniobras[k] - p.holgura;
    if (p.indicada >= basta) return k;
  }
  return n - 1;
}

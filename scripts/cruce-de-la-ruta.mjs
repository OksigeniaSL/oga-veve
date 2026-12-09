/**
 * **Con la ruta, el banco cruza antes de que la torre de allí te vea en final**
 * (H218).
 *
 * Con `OGA_RUTA` el banco vuela el plan con el automático y, llegando, salta a
 * la final de allí: la etapa `cruzar` coloca el avión a diez kilómetros del
 * umbral, en su senda, configurado y a su velocidad. Cruzaba a dos kilómetros
 * de ese punto, o bajando a once del umbral. Y la sonda `colocar` es otra
 * situación para el juego (`colocadoParaBanco`): la final de la torre empieza
 * de cero y el permiso de aterrizar que hubiera se retira, «otraPista».
 *
 * La torre te ve en final en cuanto el plan entra en su tramo final, el punto
 * de final más media milla (`enLaFinal` en `src/flight/ruta.ts`), y en la RNP
 * 01 de Fuerteventura eso es a unos catorce kilómetros. De Lanzarote a
 * Fuerteventura con el JAZ 60, la torre te veía en final a 782 m, te daba el
 * permiso en cuanto el de delante dejaba la pista, el banco cruzaba a 654 m, el
 * salto lo retiraba y la torre lo volvía a dar entero, la lámpara y el
 * «cleared to land»: cinco de las siete trazas de ese vuelo en una semana.
 * Jugando no pasa, que nadie salta.
 *
 * Esto es lo que le falta al avión, por la ruta, para que el plan entre en su
 * tramo final: metros, negativo si ya está dentro. Con la misma cuenta que
 * `enLaFinal` —lo que queda hasta el punto al que se va, y de ahí al umbral
 * por los tramos; el punto de final, o cinco millas sin él—, para que el banco
 * cruce antes. Va al navegador con `toString()`: no puede tocar nada de fuera.
 *
 * @param {{ fijos: readonly { x: number; z: number; papel: string }[]; activo: number } | null | undefined} plan
 * @param {number} x
 * @param {number} z
 * @returns {number}
 */
export function faltaParaLaFinalDelPlan(plan, x, z) {
  const MILLA = 1852;
  const fijos = plan?.fijos ?? [];
  const n = fijos.length;
  if (n < 2) return Infinity;
  const tramos = (desde) => {
    let l = 0;
    for (let k = desde; k < n - 1; k++)
      l += Math.hypot(fijos[k + 1].x - fijos[k].x, fijos[k + 1].z - fijos[k].z);
    return l;
  };
  const i = Math.max(1, Math.min(n - 1, plan.activo ?? 1));
  const queda = Math.hypot(fijos[i].x - x, fijos[i].z - z) + tramos(i);
  const faf = fijos.findIndex((f) => f.papel === "faf");
  const suelo = faf > 0 ? tramos(faf) : 5 * MILLA;
  return queda - (suelo + MILLA / 2);
}

/**
 * **Cuánto antes de la final del plan se cruza**, m: un kilómetro, unos once
 * segundos a la velocidad a la que llega el automático, y la etapa `ruta` se
 * mira muchas veces en ese rato.
 */
export const CRUZA_ANTES_DE_LA_FINAL = 1000;

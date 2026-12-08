/**
 * **Los pasos que la cadena da por hablados, contra lo que se oyó** (H200).
 *
 * La traza de Lanzarote a Fuerteventura decía «paso cota: cota (215 kt) →
 * vuelo.paso.cotaAlMar» y «paso velocidad:terminal:llegada: frenar (155 kt) →
 * vuelo.paso.frenarGas», y ninguna de las dos sonó. No salían en lo que se
 * oyó ni en los descartes —la lista de la boca guarda las doscientas últimas
 * y en un vuelo de dos mil segundos lo de la bajada ya se había caído por
 * arriba—, y la comprobación de lo nombrado decía «nada parado». Tres
 * instrumentos y ninguno podía verlo.
 *
 * Esto cruza las tres fuentes que lo pueden ver: la línea de cada paso en el
 * registro de cantos —lo que la cadena dice que habla—, lo que pasó con su
 * voz —`pasosHablados` en `game.ts`, sin tope— y lo que la instructora dijo
 * de verdad. Un paso dado por hablado se oye, o tiene un motivo apuntado de
 * los que dicen que ya no tocaba: ya no era verdad, ya se dijo, riñe con lo
 * dicho, no se ve lo que nombra, lo barrió un aviso urgente. Caducar
 * esperando turno o no caber en la cola no son motivos: lo que dice un paso
 * sigue siendo verdad hasta el paso siguiente, y quien lo retira es ella.
 */

/** Lo que la cadena dice que dice un paso que no habla. */
const NO_HABLA = new Set(["la torre", "el cuadro", "cabina", "sin voz"]);

/** Los motivos que dicen que ese paso ya no tocaba decirse. */
const MOTIVO_QUE_VALE =
  /^(?:ya no es verdad|repetida|riñe con |no-se-ve|la barrió un urgente|sin-instructora|la boca es de la escena)/;

/**
 * Cada paso que la cadena dio por hablado, con lo que le pasó:
 * `oido`, `motivo` (con `porque`) o `perdido` (con `porque` si se sabe).
 *
 * - `consejos`: las líneas del registro de cantos que empiezan por «paso »,
 *   sin los números de detrás: «paso cota: cota (215 kt) → vuelo.paso.cotaAlMar».
 * - `oidas`: las claves que dijo la instructora, en orden.
 * - `pasosHablados`: lo que apuntó el juego de cada voz de paso, o nada si el
 *   juego es de antes de apuntarlo.
 */
export function pasosSinOir({ consejos = [], oidas = [], pasosHablados = [] }) {
  const pedidos = pasosHablados.filter((p) => p.que === "pide");
  const usados = new Set();
  const salida = [];
  for (const linea of consejos) {
    const m = /^paso (\S+): \S+ \(\d+ kt\) → (.+)$/.exec(String(linea).trim());
    if (!m) continue;
    const [, escalon, dice] = m;
    if (NO_HABLA.has(dice) || !dice.includes(".")) continue;
    // El pedido que le toca: el primero de su escalón y su clave sin usar.
    const i = pedidos.findIndex((p, j) => !usados.has(j) && p.escalon === escalon && p.clave === dice);
    if (i >= 0) {
      usados.add(i);
      const pedido = pedidos[i];
      const desde = pasosHablados.indexOf(pedido);
      // Lo que le pasó: lo siguiente apuntado de ese mismo paso.
      const fin = pasosHablados
        .slice(desde + 1)
        .find((p) => p.escalon === escalon && p.clave === dice && p.que !== "pide");
      const base = { escalon, clave: dice, t: pedido.t, altura: pedido.altura };
      if (fin?.que === "suena" || fin?.que === "cortada")
        salida.push({ ...base, estado: "oido", porque: fin.que === "cortada" ? "cortada" : undefined });
      else if (fin?.que === "se-cae" && MOTIVO_QUE_VALE.test(fin.porque ?? ""))
        salida.push({ ...base, estado: "motivo", porque: fin.porque });
      else
        salida.push({
          ...base,
          estado: "perdido",
          porque: fin ? `${fin.que}${fin.porque ? `: ${fin.porque}` : ""}` : "sin rastro",
        });
      continue;
    }
    // Sin lo que apunta el juego, lo que se oyó por su clave.
    salida.push({
      escalon,
      clave: dice,
      estado: oidas.includes(dice) ? "oido" : "perdido",
      porque: oidas.includes(dice) ? undefined : "no se oyó y no hay motivo apuntado",
    });
  }
  return salida;
}

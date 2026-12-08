/**
 * **El destino que se le pide al banco tiene que ser de este vuelo** (H209).
 *
 * Al banco del vuelo entero se le pidió `tenerife-norte taguato 1 jaz-90
 * lanzarote` con la ruta, y Lanzarote no es destino de Los Rodeos: los suyos
 * son Tenerife Sur, La Gomera, Gran Canaria, La Palma y El Hierro. El juego,
 * con un destino que no es de los suyos, toma el vecino más cercano sin decir
 * nada —`destinoDeSalida` en `src/game.ts`, que es lo que hace un enlace
 * directo—, y voló media hora a Tenerife Sur. El banco, mientras, buscaba la
 * final de Lanzarote: `puntoDeFinalDe(…, "lanzarote")` no da punto en un vuelo
 * que no lo lleva, así que no cruzó nunca a la final de aterrizar y llegó a la
 * de Tenerife Sur con el piloto del trayecto —flaps a un tercio, el gas de la
 * ruta—: frustrada, treinta y cuatro «stall, stall» y al terreno. El parte
 * acabó con veinticinco rojas de un vuelo que nadie había pedido.
 *
 * Así que antes de volar se pregunta al juego a qué campos va este vuelo
 * —`destinosDelVuelo` en `src/dev/sondas.ts`— y, si el pedido no es uno de
 * ellos, se dice con los que sí y no se vuela. La lista no se copia aquí: la
 * da el juego, con su avión y su ruta.
 */

/**
 * Por qué no vale el destino pedido, o `null` si vale.
 *
 * `delJuego` es lo que contesta la sonda: `salida`, los `campos` montados —los
 * únicos a los que el juego puede ir—, los destinos de la ruta (`deLaRuta`) y
 * los que este avión no puede hacer (`noCaben`). `tomaria` es a dónde iría el
 * juego en su lugar, si se sabe, y `avion` el identificador del avión.
 */
export function destinoQueNoVale(pedido, delJuego, { avion = null, tomaria = null } = {}) {
  if (!pedido) return null;
  const { salida, campos = [], deLaRuta = [], noCaben = [] } = delJuego;
  // La vuelta al campo también es una respuesta a «¿a dónde vas?».
  if (pedido === salida || campos.includes(pedido)) return null;
  const conAvion = avion ? ` con el ${avion}` : "";
  const porQue = noCaben.includes(pedido)
    ? `«${pedido}» es destino de ${salida}, pero${conAvion} no cabe en su pista`
    : deLaRuta.includes(pedido)
      ? `«${pedido}» no es un campo de este vuelo`
      : `«${pedido}» no es destino de ${salida}`;
  /*
   * Los que sí: los de la ruta que caben con este avión, o los montados si el
   * vuelo trae otros —el vuelo largo de noche—. Sin ningún campo montado no se
   * va a ninguno: el helicóptero, una lección en casa.
   */
  const siHay = campos.length
    ? [...new Set([...deLaRuta.filter((d) => !noCaben.includes(d)), ...campos])]
    : [];
  const lineas = [
    `✗ ${porQue}.`,
    siHay.length
      ? `  desde ${salida}${conAvion} se va a: ${siHay.join(", ")}`
      : `  desde ${salida}${conAvion} no se va a ningún otro campo`,
  ];
  if (noCaben.length) lineas.push(`  y${conAvion} no caben: ${noCaben.join(", ")}`);
  if (tomaria && tomaria !== pedido)
    lineas.push(`  el juego volaría a ${tomaria} sin decirlo, y eso no es lo pedido: no se vuela`);
  else lineas.push("  no se vuela: lo que se midiera sería otro vuelo");
  return lineas.join("\n");
}

/**
 * **La colación de quien vuela, y si se oyó** (H203).
 *
 * Es la respuesta obligatoria a lo que da la torre —la ruta y su código, un
 * relevo, la bajada, la aproximación— y no sonaba nunca: se pedía en el mismo
 * fotograma que la frase de la torre y tenía los cuatro segundos de un aviso,
 * y lo que dura la torre ya pasa de cuatro. De Lanzarote a Fuerteventura con
 * el JAZ 60, cero de cinco en las dos medidas con todas las voces volcadas. Y
 * ningún banco lo decía: lo que se oyó no lista la voz de quien vuela, y la
 * línea de lo que se cayó enseña solo los seis últimos descartes.
 *
 * Esto separa lo que le pasó a cada colación. Por reloj se lee de `caducadas`,
 * que no tiene tope; sin sitio en la cola, de los descartes, que guardan los
 * doscientos últimos. Las dos cosas son un fallo: una colación espera detrás
 * de lo que colaciona y no ocupa plaza (ver `esUnaColacion` en
 * `src/audio/boca.ts`). Lo demás que la tira tiene su motivo —se cayó la
 * frase de la torre que contestaba, o dejó de ser verdad— y se cuenta.
 *
 * La lista va escrita aquí aparte de la del juego a propósito, como la de
 * `explicaciones-caducadas.mjs`: si alguien la estrecha allí, el banco lo ve.
 */

/** Las cuatro colaciones. Ver `LO_QUE_COLACIONA` en `src/audio/boca.ts`. */
export const COLACION = /^piloto\.colacion(?:Autorizacion|Bajada|Aproximacion)?(?:[~@]|$)/;

/** Los motivos que no dicen que ya no tocaba: se perdió esperando. */
const PERDIDA = new Set(["caducó esperando", "no cabía en la cola"]);

/**
 * «12.3s clave: motivo», como lo apunta la boca, en sus tres piezas. La clave
 * lleva espacios en su relleno —«altura.miles.2 altura.cientos.5»—, así que va
 * hasta el primer «: ». Con `\S+` no se leía, y la bajada que no cabía en la
 * cola de la H201 no salía (H205).
 */
function leerDescarte(d) {
  const m = /^([\d.]+)s (.+?): (.+)$/.exec(String(d));
  return m ? { t: Number(m[1]), clave: m[2], porque: m[3] } : null;
}

/**
 * Lo que le pasó a cada colación del vuelo: las que se oyeron, las que se
 * perdieron por reloj (`porReloj`, con su línea de `caducadas`) o sin sitio
 * (`sinSitio`), y las que se cayeron con su motivo (`conMotivo`).
 */
export function colacionesDelVuelo({ caducadas = [], descartes = [], habladas = [] } = {}) {
  const oidas = habladas.filter((h) => COLACION.test(String(h).replace(/^[\d.]+s /, "")));
  const caidas = descartes.map(leerDescarte).filter((d) => d && COLACION.test(d.clave));
  return {
    oidas,
    porReloj: caducadas.filter((c) => COLACION.test(String(c.clave))),
    sinSitio: caidas.filter((d) => d.porque === "no cabía en la cola"),
    conMotivo: caidas.filter((d) => !PERDIDA.has(d.porque)),
  };
}

/** La clave sin su relleno, para leerla en una línea. */
export const sinRelleno = (clave) => String(clave).replace(/@.*$/, "");

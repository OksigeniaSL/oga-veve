/**
 * **Lo que la torre te da, y si se oyó** (H205).
 *
 * De Lanzarote a Fuerteventura con el JAZ 60 a ×4, la bajada de la torre se
 * echó de una cola llena —«torre.canario.descendTo: no cabía en la cola»— y la
 * instructora contó a los siete segundos el QNH de esa bajada. El banco lo
 * tenía delante, en la línea de la fraseología («de la torre se cayeron: …»),
 * y lo daba por bueno: esa comprobación mira que la torre hable, no que se oiga
 * lo que te da.
 *
 * Esto separa lo que le pasó a cada frase de la torre para ti. Por reloj se lee
 * de `caducadas`, que no tiene tope; sin sitio en la cola, de los descartes,
 * que guardan los doscientos últimos. Las dos cosas son un fallo: lo que la
 * torre te da o te manda no caduca ni se echa de la cola (ver `noSePierde` en
 * `src/audio/torre.ts`). Lo demás que la tira tiene su motivo —dejó de ser
 * verdad, la barrió un urgente— y se cuenta. Lo informativo, como el PIREP,
 * sigue con su reloj y no entra.
 *
 * Y lo que explica la instructora de una autorización —el QNH de la bajada, la
 * radio después del relevo, la altura— va detrás de ella: si suena y su
 * autorización se perdió sin sonar, es contar algo que no pasó.
 *
 * La lista va escrita aquí aparte de la del juego a propósito, como la de
 * `colaciones-perdidas.mjs`: si alguien la estrecha allí, el banco lo ve.
 */

/** Lo informativo de la torre, que sigue con su reloj. */
const INFORMATIVO = /^torre\.(?:[a-z]+\.)?(?:pirep|atis|tora|toraDeOtro)(?:[.~@]|$)/;

/** Lo que te da en vuelo, para cuando no se sabe el indicativo. */
const EN_VUELO =
  /^torre\.(?:[a-z]+\.)?(?:subir|climbTo|descendTo|clearedApproach|relevo|contact[A-Z][a-zA-Z]*)(?:[~@]|$)/;

/** Lo que explica la instructora de una autorización, y qué autorización. */
export const LO_QUE_EXPLICA = [
  {
    explica: /^vuelo\.radio\.bajadaConQnh(?:[~@]|$)/,
    torre: /^torre\.(?:[a-z]+\.)?descendTo(?:[~@]|$)/,
  },
  {
    explica: /^vuelo\.radio\.comCambiada(?:[~@]|$)/,
    torre: /^torre\.(?:[a-z]+\.)?(?:relevo|contact[A-Z][a-zA-Z]*)(?:[~@]|$)/,
  },
  {
    explica: /^vuelo\.(?:alturaDeLaTorre(?:Raya)?(?:YMarca)?|otraAlturaDeLaTorre)(?:[~@]|$)/,
    torre: /^torre\.(?:[a-z]+\.)?(?:subir|climbTo)(?:[~@]|$)/,
  },
];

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

/** «12.3s clave», como lo apunta lo oído; la clave, con los espacios de su relleno. */
function leerHablada(h) {
  const m = /^([\d.]+)s (.+)$/.exec(String(h));
  return m ? { t: Number(m[1]), clave: m[2] } : null;
}

/**
 * Las piezas del indicativo de quien vuela, de la matrícula que dice la
 * instructora al empezar: «vuelo.nuestroAvion@fonetico.zulu-…». Lo que la
 * torre te dice a ti lleva las mismas en su relleno.
 */
export function miIndicativo(habladas = []) {
  for (const h of habladas) {
    const m = /^[\d.]+s vuelo\.nuestroAvion@(\S+)/.exec(String(h));
    if (m) return m[1];
  }
  return null;
}

/**
 * Lo que le pasó a lo que la torre te da: lo perdido por reloj (`porReloj`,
 * con su línea de `caducadas`) o sin sitio (`sinSitio`), lo que se cayó con su
 * motivo (`conMotivo`), y lo que la instructora explicó de una autorización que
 * no sonó (`sinLoQueExplica`).
 */
export function laTorreDelVuelo({ caducadas = [], descartes = [], habladas = [] } = {}) {
  const yo = miIndicativo(habladas);
  const paraTi = (clave) =>
    /^torre\./.test(clave) && !INFORMATIVO.test(clave) && (yo ? clave.includes(yo) : EN_VUELO.test(clave));
  const caidas = descartes.map(leerDescarte).filter((d) => d !== null);
  const oidas = habladas.map(leerHablada).filter((h) => h !== null);
  const sinLoQueExplica = [];
  for (const regla of LO_QUE_EXPLICA) {
    let desde = -Infinity;
    for (const h of oidas.filter((o) => regla.explica.test(o.clave))) {
      const dentro = (t) => t > desde && t <= h.t;
      const oida = oidas.some((o) => regla.torre.test(o.clave) && dentro(o.t));
      const perdidas = [
        ...caidas.filter((d) => regla.torre.test(d.clave) && dentro(d.t)),
        ...caducadas.filter((c) => regla.torre.test(String(c.clave)) && dentro(c.t)),
      ];
      if (!oida && perdidas.length) sinLoQueExplica.push({ t: h.t, clave: h.clave, torre: perdidas[0].clave });
      desde = h.t;
    }
  }
  return {
    yo,
    porReloj: caducadas.filter((c) => paraTi(String(c.clave))),
    sinSitio: caidas.filter((d) => paraTi(d.clave) && d.porque === "no cabía en la cola"),
    conMotivo: caidas.filter((d) => paraTi(d.clave) && !PERDIDA.has(d.porque)),
    sinLoQueExplica,
  };
}

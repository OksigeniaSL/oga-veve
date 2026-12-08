/**
 * **Lo que la instructora pierde por reloj, y lo que no puede perder** (H201).
 *
 * La H200 arregló los pasos de la cadena, que caducaban esperando turno
 * detrás de la torre; y la misma causa tiraba otras explicaciones suyas: la
 * del «autopilot disconnect» en la final de cinco vuelos, los pedales a los
 * 6,2 s en seis vuelos del JAZ 20 en Tenerife Norte, el gas que ahora es tuyo,
 * la subida que da la torre, los consejos de la bajada. Lo único que había en
 * la traza era la hora a la que se caían, en una lista de descartes con tope
 * de doscientos y sin decir detrás de quién.
 *
 * Esto lee `caducadas` de la boca —sin tope, con quién hablaba al pedirla, qué
 * sonó mientras esperaba y cuánto esperó— y separa las de la instructora en
 * dos montones: las que pueden caducar, porque son de un instante —«¡eso es!»,
 * «bajá los flaps» de la banda de velocidad—, y las que valen mientras sean
 * verdad, que no pueden caerse por reloj: las retira quien sabe que dejaron de
 * serlo. Una de esas caída por reloj es un fallo.
 *
 * La lista es la misma que `valeMientrasSeaVerdad` en `src/audio/boca.ts`,
 * escrita aquí aparte a propósito: es lo que se decidió, y si alguien estrecha
 * la del juego, el banco lo ve.
 */

/** Las que valen mientras sean verdad. Ver `valeMientrasSeaVerdad` en `src/audio/boca.ts`. */
export const MIENTRAS_SEA_VERDAD =
  /^(?:vuelo\.(?:pilotoSuelto|automaticoParaAterrizar|alturaDeLaTorre(?:Raya)?(?:YMarca)?|otraAlturaDeLaTorre|radio\.(?:comCambiada|bajadaConQnh)|altitudDeTransicion|inicioDeLaAproximacion|paso\.gasTuyo(?:\.sinVer)?|consejo\.\w+)|tutor\.pedales)(?:[~@]|$)/;

/**
 * Y las de la H200, que tampoco: los pasos de la cadena y el punto de
 * descenso. Ver `esUnPasoDeLaCadena` y `anunciaElPuntoDeDescenso`.
 */
const DE_LA_CADENA =
  /^vuelo\.(?:paso\.(?!gasTuyo\b)[a-zA-Z]|empezamosABajar(?:[~@]|$))/;

/**
 * Y la tarjeta del tractor (H214), que va en vez de la de la fase y vale
 * mientras sea esa la tarjeta. Ver `esLaTarjetaDelTractor`. El banco la daba
 * por «de un instante» llegando a la GA 2, y saliendo de Los Rodeos con el
 * JAZ 90 se caían «vuelo.remolque» y «vuelo.remolqueArranca» sin que ninguna
 * comprobación lo viera.
 */
const DEL_TRACTOR = /^vuelo\.remolque(?:Baliza|Arranca|HaciaDelante|DeEspaldas)?(?:~\d+)?$/;

/** Lo que dice la instructora: lo suyo y lo que explica. */
const DE_LA_INSTRUCTORA = /^(?:vuelo|tutor|explica|ejercicio)\./;

/**
 * Las caducadas de la instructora, cada una con su montón: `vale` (no podía
 * caerse por reloj) o `instante` (puede). Las demás voces no entran.
 */
export function explicacionesCaducadas(caducadas = []) {
  return caducadas
    .filter((c) => DE_LA_INSTRUCTORA.test(String(c.clave)))
    .map((c) => ({
      ...c,
      monton:
        MIENTRAS_SEA_VERDAD.test(String(c.clave)) ||
        DE_LA_CADENA.test(String(c.clave)) ||
        DEL_TRACTOR.test(String(c.clave))
          ? "vale"
          : "instante",
    }));
}

/** Una línea para la traza: hora, clave, quién hablaba, qué sonó y cuánto esperó. */
export function lineaDeCaducada(c) {
  const sonaron = (c.sonaron ?? []).map((k) => String(k).replace(/@.*$/, ""));
  return (
    `${c.t} s ${c.clave} · hablaba ${String(c.hablaba ?? "nadie").replace(/@.*$/, "")}` +
    `${sonaron.length ? ` · sonaron ${sonaron.join(", ")}` : ""}` +
    ` · esperó ${c.espero} s · aguantaba ${Number.isFinite(c.aguantaba) ? `${c.aguantaba / 1000} s` : "sin reloj"}`
  );
}

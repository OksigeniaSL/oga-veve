/**
 * HUD: los cinco números que hacen falta para volar y nada más.
 *
 * AVISO PARA QUIEN EDITE ESTE FICHERO: nada de acentos graves dentro de los
 * comentarios HTML de las plantillas. Un acento grave cierra la plantilla y
 * el fichero deja de compilar con un error que señala a otro sitio. Ha
 * pasado tres veces.
 *
 * Es DOM y CSS, no canvas. Un canvas obligaría a redibujar texto a mano, a
 * pelearse con el dpi de cada pantalla y a reimplementar la accesibilidad.
 * El navegador ya sabe pintar texto nítido; que lo haga él.
 *
 * Cada instrumento se rotula dos veces. Arriba, la abreviatura aeronáutica
 * real —IAS, ALT, HDG, V/S, THR—, que es la misma en todo el mundo y en
 * todos los idiomas, exactamente como en una cabina de verdad. Debajo, en
 * pequeño, la palabra corriente en el idioma activo. Quien todavía no lee
 * se guía por la posición y el tamaño del número; quien empieza a leer lee
 * la palabra; y para cuando lea bien, ya conoce la abreviatura que va a
 * encontrarse el día que se suba a un avión. Ver AGENTS.md, regla 3.
 *
 * Las unidades siguen al modo de vuelo, no a un ajuste aparte: en Arcade se
 * ve km/h y metros, y en Piloto nudos y pies, que es lo que marca un
 * altímetro real. Así el paso a las unidades de verdad llega cuando alguien
 * decide que quiere volar en serio, y no antes.
 */

import type { FlightState } from "../flight/model";
import type { EstadoDeReversa } from "../flight/reversa";
import type { AudioLevel } from "../audio/audio";
import {
  type Aire,
  indicadaDe,
  velocidadDelSonido,
} from "../flight/atmosphere";
import { topeDeLoSacado } from "../flight/limites";
import { llevaFrenos } from "../flight/helicoptero-en-el-juego";
import { vueltasNominales } from "../flight/relojes-del-helicoptero";
import { t, type TranslationKey } from "../i18n";
import { leerTexto, ponerTexto } from "../datos/guardado";
import { cuantaLuz } from "../world/hora";
import { Tutor } from "./tutor";
import { bankAngleOf, pitchAngleOf } from "./actitud";
import type { Accion } from "../flight/keymap";
import { BANDA, cajaDe, familiaDe, LETRAS_DESDE, peldanoDe } from "./familia";
import { CuadroDelTelefono, type Grande } from "./cuadro-telefono";
import type { Mapa as MapaDeLaCarta } from "./carta";
import { Tablero, type DatosDelTablero } from "./tablero";
import type { Estado as EstadoDeAvisos } from "../flight/avisos-de-cabina";
import type { AnuncioDelGps } from "../flight/gps-con-apagones";
import { cuadroDe, enLaCinta, regimen } from "./cuadro";
import { comoSeDiceAqui, type Habla } from "../i18n/habla";
import { PYKASU, propulsionDe, esDeChorro, type AircraftConfig } from "../flight/aircraft";
import { GAS_DE_DESPEGUE, pasadaLaV1 } from "../flight/decide-con-v1";
import { alturaSobreLasRuedas } from "../flight/apoyo";
import { formaDelAparato, frenoDelHelicoptero, helicopteroDeLaTarjeta } from "./dibujos-del-helicoptero";
import { OJO, Pictogramas, motorMas, motorMenos } from "./pictogramas";
import { DIBUJOS, Senal } from "./senal";
import { Cronometro } from "./cronometro";
import { VentanaDeHistoria } from "./ventana-de-historia";
import { luzDelMando } from "../flight/tren";
import { anguloDePerdida, luzDeFlaps } from "../flight/flaps";
import { Mapa } from "./mapa";
import type { Scenario } from "../world/scenarios";
import { botonesDeLosPaneles } from "./paneles";
import { PanelDelTiempo } from "./tiempo";
import type { Tier } from "../flight/tiers";
import { canalesDe, claveDelAviso, type Peldano } from "../flight/escalera";
import { giroDeLaCuna, type ColorDeLaCuna } from "../flight/gafas-de-fisica";
import type { Galon } from "../flight/galones";
import { manga as dibujarManga, MANGA_ALTO } from "./manga";
import { hoja, VUELTA_AL_AVION, type NombresDeLaHoja } from "./hoja";
import {
  bandasInfladas,
  bocaRespectoAlMorro,
  mangaDeViento,
} from "./manga-de-viento";
import { matriculaDe } from "../flight/matricula";
import { reconocer } from "../flight/reconocimiento";
import { aPxDelHud, escalaDe, escribirRincon } from "./escala";
import { escribirMedida, escribirMedidas } from "./medidas-del-hud";
import { escribir, esconder, poner } from "./si-cambia";
import {
  TELEFONO_APAISADO,
  ahoraEsTelefonoApaisado,
  esTelefono,
  esTelefonoApaisado,
} from "./telefono";
import { hayPizarra } from "./pizarra";
import { alPulsar, alPulsarDentro } from "./pulsar";
import { botonDeNoExplicar } from "./no-volver-a-explicar";
import { ponerLasDeSerie } from "./explicaciones-de-serie";
import { escucharLosToquesQueExplican } from "./tocar-para-explicar";
import { type Caja, ESPERA, Repartidor } from "./reparto";
import { cedeElTurno, encolarEnLaTira, type FraseDeLaTira } from "./cola-de-la-radio";
// La ventana de las explicaciones se ofrece al registro al cargarse.
import "./ventana-de-explicacion";
import {
  alCambiarPantallaCompleta,
  alternarPantallaCompleta,
  enPantallaCompleta,
  seOfrecePantallaCompleta,
} from "./pantalla-completa";
import { avisaLaPerdida } from "../flight/avisos-de-actitud";
import { DURA_EL_SENALADO, type Pieza } from "../flight/lo-que-se-nombra";
import { nombreCorto } from "./nombre-del-campo";
import { dibujoDeLaCarga } from "./dibujo-de-la-carga";
import type { EstadoDeLaCarga, QueSeLleva } from "../missions/carga";
/**
 * Cuánto hay que arrastrar el dedo por la rueda de la ventanilla ALT para un
 * millar, en píxeles de pantalla: dieciocho, lo que se mueve un pulgar sin
 * pensarlo. Ver `onVentanillaAlt`.
 */
const TRECHO_DE_LA_RUEDA = 18;

/**
 * Lo menos que se queda a la vista una frase de la radio antes de que la tape la
 * siguiente, ms. Ver `Hud.radio`.
 */
const RADIO_A_LA_VISTA_MS = 2500;
/** Cada cuánto mira la radio si sigue esperando. Ver `ponerLaRadio`. */
const RADIO_PASO_MS = 250;

/**
 * **Tu avión, dibujado**: la silueta que marca en la tira de la radio y en la
 * lámpara de la torre lo que te dicen **a vos**. Es la misma silueta que ya
 * señala otros aviones en la ventanilla —ver `hito-avion` en `ui/senal.ts`—,
 * pero llena y en el ocre de lo tuyo, con el morro hacia arriba como en el
 * cuadro. Quien no lee no distingue su matrícula de otra por las letras, pero
 * sí distingue «esta es la mía» por el dibujo y por la placa de al lado.
 */
const TU_AVION = `<svg class="tu-avion" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M12 2.5 13.5 9.5 22 11.4v2l-8.4-1.2L13 19l2.6 1.6v1.2L12 21l-3.6.8v-1.2L11 19l-.6-6.8L2 13.4v-2l8.5-1.9Z" />
</svg>`;

/**
 * **Otro avión**, el mismo dibujo que el tuyo en el color de lo que no es
 * tuyo: los que salen antes que vos en la fila. Ver `setLuzDeTorre`.
 */
const OTRO_AVION = `<svg class="otro-avion" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M12 2.5 13.5 9.5 22 11.4v2l-8.4-1.2L13 19l2.6 1.6v1.2L12 21l-3.6.8v-1.2L11 19l-.6-6.8L2 13.4v-2l8.5-1.9Z" />
</svg>`;

/**
 * **La altura sobre la pista, dibujada**: el avión de perfil, con el morro a
 * la derecha como en una vista de libro, encima de la pista, y la flecha que
 * los une. Va delante del número en grande de Taguato para que el número
 * nunca salga solo: dice «esto es lo que hay de la pista al avión».
 */
const ALTURA_SOBRE_LA_PISTA = `<svg class="insignia__dibujo" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M7 4.2h2l2.6 2.6H19c1.4 0 2.4.6 2.4 1.3S20.4 9.4 19 9.4H8.4L7 7.2Z" fill="currentColor" />
  <path d="M4 10.5v8.2M2.2 12.4 4 10.5l1.8 1.9M2.2 16.8 4 18.7l1.8-1.9" fill="none"
        stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M7 20.2h15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
  <path d="M10 20.2h2.4M15 20.2h2.4" fill="none" stroke="var(--barro, #1a2420)" stroke-width="0.9" />
</svg>`;

/**
 * **El remolino que deja detrás**, para la espera por su estela: el avión que
 * salió y, detrás, su torbellino. Ver `setLuzDeTorre`.
 */
const REMOLINO = `<svg class="remolino" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M12 12a1 1 0 0 1 2 0a3 3 0 0 1-6 0a5 5 0 0 1 10 0a7 7 0 0 1-14 0a9 9 0 0 1 18 0" />
</svg>`;

/**
 * Rótulos de instrumento. No se traducen a propósito: son los mismos en
 * cualquier cabina del mundo, y aprenderlos es parte de lo que el juego
 * enseña sin proponérselo.
 */
/**
 * Lo que dura un destello de pantalla, en segundos. Ver `destellar`.
 *
 * Y sirve para dos cosas: para que la animación no se pise a sí misma y para
 * que dos destellos seguidos —V1 y Vr, que en una avioneta van a un segundo
 * uno del otro— salgan uno después del otro y no encima.
 */
const DURA_EL_DESTELLO = 1.6;
/**
 * **Lo que va de «V1» a «rotate» cuando las dos son la misma velocidad**, s.
 *
 * Con mucho peso la V1 llega a la Vr —no puede pasarla: se para o se rota—, y
 * entonces quien no pilota canta las dos seguidas, «V1, rotate», sin esperar.
 * Esperar a que se apague el destello de V1 era llegar tarde: en La Gomera con
 * el JAZ 90 lleno y a 40 °C, cuando Vr salía el avión ya estaba en el aire.
 * Lo justo para que se vea el V1 y se oiga antes de la otra.
 */
const DE_V1_A_ROTATE = 0.7;

/** Una milla náutica, m: la del plan de vuelo. Ver `ponerTrayecto`. */
const MILLA_HUD = 1852;

/**
 * **Una pantalla puesta en grande en el teléfono se redibuja una imagen sí y
 * otra no**, salvo que las imágenes ya vengan más espaciadas que esto, s.
 *
 * A sesenta son treinta veces por segundo, que es lo que refresca la pantalla
 * de un avión de verdad y deja las agujas y el horizonte igual de vivos.
 * Puesta en grande, la pantalla mide el ancho del teléfono, y redibujarla en
 * cada imagen pedía, con la CPU de un teléfono de gama media, de tres a seis
 * milisegundos más que con las losas: el juego caía por debajo de sesenta
 * justo cuando se quería leer algo. Y si el juego ya va a menos de cuarenta,
 * se dibuja en todas, que saltarse una sería bajar de veinte. Ver
 * `Hud.update`.
 */
const RITMO_DEL_CUADRO_GRANDE = 1 / 40;

/**
 * Lo que queda del plan, en cifras: «64/100 NM, 14 min», o con la hora de
 * llegada en el peldaño de cabina, «64/100 NM, ETA 2226.6z». Con coma, como
 * se escriben dos lecturas seguidas, y no con un punto medio.
 */
function cuentaDe(
  t: { readonly restante: number; readonly total: number; readonly segundos: number; readonly hora: string | null },
  peldano: Peldano,
): string {
  const millas = (m: number) => Math.round(m / MILLA_HUD);
  const cuanto = `${millas(t.restante)}/${millas(t.total)} NM`;
  const cuando =
    peldano === "cabina" && t.hora
      ? `ETA ${t.hora}`
      : Number.isFinite(t.segundos)
        ? `${Math.max(1, Math.round(t.segundos / 60))} min`
        : "";
  return cuando ? `${cuanto}, ${cuando}` : cuanto;
}

/**
 * Cuánto se estira la vía del compensador: media unidad a cada punta. Ver
 * `setTrim`.
 */
const ESCALA_DEL_TRIM = 2;

/** Lo que dura la salida del botón de freno al pasar V1, en segundos. */
const BRAKE_EXIT = 0.9;
/**
 * **Lo que tarda en irse el ⏩ que se apaga solo**, ms: un momento a la vista
 * en su estado de siempre, y el fundido. Lo mismo que `adelantar-se-va` en
 * `style.css`.
 */
const SE_VA_EL_ADELANTAR = 1300;

const INSTRUMENTS = {
  speed: "IAS",
  vspeed: "V/S",
  altitude: "ALT",
  heading: "HDG",
  throttle: "THR",
  brakes: "BRK",
} as const;

/** Conversión y rótulo de unidades para un sistema de medida. */
interface UnitSystem {
  /** Velocidad indicada, desde m/s. */
  speed: (metresPerSecond: number) => number;
  speedLabel: () => string;
  /** Altitud, desde metros. */
  altitude: (metres: number) => number;
  altitudeLabel: () => string;
  /** Velocidad vertical, desde m/s. */
  vspeed: (metresPerSecond: number) => number;
  vspeedLabel: () => string;
  /** Decimales de la velocidad vertical: los pies por minuto son enteros. */
  vspeedDecimals: number;
}

const METRIC: UnitSystem = {
  speed: (v) => v * 3.6,
  speedLabel: () => t("units.kmh"),
  altitude: (h) => h,
  altitudeLabel: () => t("units.metres"),
  vspeed: (v) => v,
  vspeedLabel: () => t("units.mps"),
  vspeedDecimals: 1,
};

/** Nudos, pies y pies por minuto. Lo que marca un avión de verdad. */
const AERONAUTICAL: UnitSystem = {
  speed: (v) => v * 1.943844,
  speedLabel: () => t("units.knots"),
  altitude: (h) => h * 3.28084,
  altitudeLabel: () => t("units.feet"),
  vspeed: (v) => v * 196.8504,
  vspeedLabel: () => t("units.fpm"),
  vspeedDecimals: 0,
};


/**
 * El cartel del cinturón: **una persona sentada de frente, con el cinturón
 * cruzándole la cintura y la hebilla en medio.**
 *
 * Es el dibujo del cartel de cabina de verdad. El primero era una U con un
 * rectángulo debajo que quería ser la hebilla y se leía como un tenedor. El
 * segundo, una persona sentada de perfil con una raya en el regazo: a
 * veinticuatro píxeles el perfil se perdía y quedaba un grifo con su chorro.
 *
 * De frente se lee sin querer: cabeza, hombros, piernas, y una banda que va de
 * lado a lado y **sobresale** del cuerpo —eso es lo que la hace cinturón y no
 * una prenda—, separada del tronco y de las piernas por un hueco para que no
 * se funda con ellos. La hebilla es un marco con su agujero, que es lo que es.
 */
/**
 * **La luz de llamada de un pasajero**: la figura de la tripulante, la que va
 * dibujada en el botón de llamada de encima de cada asiento. Ver
 * `ponerLlamadaDePasaje`.
 */
const LLAMADA_DE_PASAJE = `
  <circle cx="12" cy="5" r="3" fill="currentColor"/>
  <path d="M7.4 21 L8.6 12.4 a3.4 3.4 0 0 1 3.4-3 a3.4 3.4 0 0 1 3.4 3 L16.6 21 Z"
        fill="currentColor"/>
  <path d="M15.6 11 L19.4 4.6" stroke="currentColor" stroke-width="2.2"
        stroke-linecap="round"/>
`;

const CINTURON = `
  <circle cx="12" cy="4" r="2.7" fill="currentColor"/>
  <path d="M6.6 12 V10 a2.8 2.8 0 0 1 2.8-2.8 h5.2 a2.8 2.8 0 0 1 2.8 2.8 V12 Z"
        fill="currentColor"/>
  <path d="M7 16.6 h4 v5.2 H8.2 a1.2 1.2 0 0 1-1.2-1.2 Z M13 16.6 h4 v4
           a1.2 1.2 0 0 1-1.2 1.2 H13 Z" fill="currentColor"/>
  <path d="M2.6 14.3 H8.6 M15.4 14.3 H21.4" stroke="currentColor" stroke-width="2.4"
        stroke-linecap="round"/>
  <path fill-rule="evenodd" fill="currentColor"
        d="M9.2 12.3 h5.6 a0.8 0.8 0 0 1 .8.8 v2.4 a0.8 0.8 0 0 1-.8.8 H9.2
           a0.8 0.8 0 0 1-.8-.8 v-2.4 a0.8 0.8 0 0 1 .8-.8 Z
           M10.6 13.6 v1.4 h2.8 v-1.4 Z"/>
`;
export const UNIT_SYSTEMS = {
  metric: METRIC,
  aeronautical: AERONAUTICAL,
} as const;
export type UnitSystemName = keyof typeof UNIT_SYSTEMS;

/**
 * Los mandos que se tocan con `data-radio-mando`: las cajas NAV y ADF, el
 * OBS, la rueda del altímetro, la perilla del direccional y, desde H192, el
 * botón de cambio de la radio de hablar, `com`. Ver `onMandoDeRadio`.
 */
export type MandoDeLaRadio = "nav" | "adf" | "obs" | "qnh" | "dg" | "com";

/**
 * **El altavoz del sonido, con sus ondas.** Dos ondas es fuerte, una es bajo y
 * un aspa es callado: se lee contando, sin saber leer.
 *
 * Eran los emoji 🔊 🔉 🔇, y un emoji no es un dibujo del juego: lo pinta cada
 * sistema a su manera —en color, con su propio sombreado, en alguna tableta
 * como un recuadro vacío— y en la fila de botones era el único con otro
 * estilo. Aquí va del mismo trazo y el mismo color que sus vecinos.
 */
const altavoz = (resto: string): string => `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 9.2 h3.6 L12 4.6 v14.8 L6.6 14.8 H3 Z" />
    <g fill="none" stroke="currentColor" stroke-width="2.2"
       stroke-linecap="round">${resto}</g>
  </svg>`;
const ALTAVOZ: Record<AudioLevel["id"], string> = {
  normal: altavoz(
    '<path d="M15.2 9 a4.2 4.2 0 0 1 0 6" /><path d="M18 6.2 a8.2 8.2 0 0 1 0 11.6" />',
  ),
  bajo: altavoz('<path d="M15.2 9 a4.2 4.2 0 0 1 0 6" />'),
  mudo: altavoz('<path d="M15.4 9.4 l5.2 5.2 M20.6 9.4 l-5.2 5.2" />'),
};

/**
 * **El hangar: la nave de techo curvo con su portón abierto.**
 *
 * La misma puerta tenía dos dibujos: en la barra de arriba un arco de trazo
 * fino, y en la pantalla del final una casita. Una casa es «volver a casa», que
 * aquí no es lo que pasa: se vuelve al hangar, que es como se llama la
 * pantalla. Ahora es uno, relleno y con el portón grande, que es lo que hace
 * que un hangar no sea una casa.
 */
/**
 * **Dar la vuelta al avión**: el avión visto desde arriba y la flecha que lo
 * rodea, que es lo que se hace a pie antes de cada vuelo.
 */
// Vive en `ui/hoja.ts` porque la línea del vuelo en el cuaderno la dibuja igual.
const ICONO_VUELTA = VUELTA_AL_AVION;

/** **El tiempo de hoy**: el sol asomando detrás de la nube, en su hoja. */
const ICONO_PARTE = `<svg viewBox="0 0 24 24" aria-hidden="true">
  <circle cx="15" cy="8" r="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/>
  <path d="M15 2 v1.6 M20.8 8 h-1.6 M19.2 3.8 l-1.1 1.1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M5 19 a3.6 3.6 0 0 1 0.6 -7.1 a4.8 4.8 0 0 1 9.2 1 a3.1 3.1 0 0 1 0.4 6.1 Z" fill="currentColor"/>
</svg>`;

/**
 * **Seguir volando**: el avión que despega hacia la flecha. Es el dibujo del
 * vuelo siguiente en el panel del final; la raya de aquí a allí la pone el
 * mapa del país al lado. Ver `ofrecerElSiguiente`.
 */
const SEGUIR = `
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <path d="M2.6 17.4 l1.6 -1.2 l3.2 0.9 l7.6 -5.4 l-8.8 -3.2 l2.1 -1.5 l11 1.7
             l2.3 -1.6 a1.5 1.5 0 0 1 1.9 2.3 l-12.2 8.8 a3 3 0 0 1 -2.7 0.4 Z" />
    <path d="M3 21 h11.5" fill="none" stroke="currentColor" stroke-width="1.8"
          stroke-linecap="round" />
  </svg>`;

const HANGAR = `
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <path fill-rule="evenodd"
          d="M1.8 21 V12.6 A10.2 8.6 0 0 1 22.2 12.6 V21 Z
             M6.2 21 V13.4 h11.6 V21 Z" />
    <path d="M6.2 16.6 h11.6" stroke="currentColor" stroke-width="1.2"
          opacity="0.5" />
  </svg>`;

/**
 * **Las cuatro esquinas de la pantalla completa**, hacia fuera para entrar y
 * hacia dentro para salir: es el dibujo que lleva ese mando en cualquier
 * reproductor de vídeo, y es el que ya conoce quien ha visto uno. Van los dos
 * y la hoja enseña el que toca según `aria-pressed`.
 */
const PANTALLA_COMPLETA = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <g class="pantalla-completa__entrar" fill="none" stroke="currentColor"
       stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
    </g>
    <g class="pantalla-completa__salir" fill="none" stroke="currentColor"
       stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" />
    </g>
  </svg>`;

/** La mano abierta de parar. La misma que el botón de freno, a propósito. */
const MANO_PARAR = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 20 v-6 l-2.4-2.4 a1.4 1.4 0 0 1 2-2 L9.4 11.2 V4.6
             a1.3 1.3 0 0 1 2.6 0 v5 v-5.6 a1.3 1.3 0 0 1 2.6 0 V10
             v-4.4 a1.3 1.3 0 0 1 2.6 0 V14 a6 6 0 0 1-6 6 Z" />
  </svg>
`;

/** La flecha de seguir. */
const FLECHA_SEGUIR = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3 L20 13 H15.4 V21 H8.6 V13 H4 Z" />
  </svg>
`;

/**
 * La manga con las barras del grado, y al lado la hoja de la instructora.
 *
 * No es una estrella y no es una medalla, y eso está elegido: una estrella es
 * la moneda de los juegos de móvil y trae consigo lo que trae, repetir hasta
 * sacar las tres. Esto es lo que lleva en la manga quien vuela, y lo que le
 * apunta la instructora.
 *
 * **Las barras son el grado, no el vuelo.** Esta manga llegó a dibujar seis,
 * una por cada parte del vuelo bien hecha, y seis barras no las lleva ningún
 * uniforme. Ahora lleva las del grado de quien juega —ver `barrasDe`— y lo
 * que se gana en el vuelo se marca en la hoja, con un visto por parte. Ver
 * `ui/hoja.ts`.
 *
 * **Y no es un chevrón.** El primer intento eran uves invertidas de diecisiete
 * píxeles apiladas al lado de la insignia, y a tamaño real de pantalla dos de
 * ellas se leen exactamente como lo que se dijo al verlas: «las insignias
 * parecen las orejas de un murciélago». Además un chevrón es de sargento; un
 * galón de piloto son **barras horizontales alrededor del puño**, que es lo
 * que ya dibuja el hangar para los peldaños. Dos dibujos para la misma palabra
 * eran uno de más.
 *
 * Así que se dibuja la manga entera: el azul marino del uniforme —el único
 * sitio del juego con ese color, a propósito— con su puño y sus barras. Y en
 * vuelo sale con el primer visto de la hoja: este rincón es de lo que el vuelo
 * enciende, y hasta que no hay nada que marcar no hay nada que enseñar.
 */

/**
 * ¿Se juega con el dedo?
 *
 * Se pregunta una vez: el aparato no cambia a mitad de vuelo, y `matchMedia`
 * en cada fotograma es trabajo tirado.
 */
const ESTO_ES_TACTIL =
  typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;

/**
 * Cómo quiere el cuadro quien juega: lo guardado, y si no hay nada, recogido
 * en el teléfono y abierto en lo demás. Ver `cuadroBajado` en `Hud`.
 */
function cuadroElegido(): boolean {
  return (leerTexto("cuadro-bajado") ?? (esTelefono() ? "1" : "0")) === "1";
}

/**
 * **Lo del HUD que tapa el mundo**, para `tapaElPunto`: las barras de arriba,
 * los carteles de la radio, de la torre y del aviso, la tarjeta, el tutor,
 * los pictogramas, el cuadro y sus losas, la tarjeta de adónde se va.
 */
const LO_QUE_TAPA = [
  ".hud__arriba",
  ".hud__vistas",
  // La franja de la pizarra, con lo de la columna de la pausa dentro. Ver `bajarALaPizarra`.
  ".hud__pizarra",
  '[data-hud="radio"]',
  '[data-hud="torre"]',
  '[data-hud="warning"]',
  '[data-hud="senal"]',
  '[data-hud="cronometro"]',
  '[data-hud="tutor"]',
  '[data-hud="pictos"]',
  '[data-hud="cuadro"]',
  '[data-hud="cuadro-tel"]',
  '[data-hud="home"]',
].join(",");

/**
 * **Los minutos de frío, escritos**: «1 h 52» o «38 min», sin segundos. Un
 * reloj que cuenta segundos empuja; uno que cambia cada minuto se mira cuando
 * hace falta. Las unidades son los símbolos de siempre y no se traducen.
 */
export function minutosDeFrio(minutos: number): string {
  const m = Math.max(0, Math.floor(minutos));
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}

export class Hud {
  readonly tutor = new Tutor();
  readonly mapa = new Mapa();
  readonly tiempo = new PanelDelTiempo();
  private readonly root: HTMLElement;
  private units: UnitSystem = METRIC;
  /** Si ya se marcó V1 en esta carrera de despegue. Ver `update`. */
  private dijoV1 = false;
  /**
   * Si esto **ya es** una carrera de despegue, aunque ahora mismo parpadee.
   *
   * La condición de V1 era una conjunción de cuatro cosas —fase de despegue,
   * en la pista, por encima de la velocidad de decisión y con gas— mirada
   * fotograma a fotograma. Basta con que **una** de ellas parpadee justo en el
   * instante en que la aguja cruza V1 para perder el aviso, y entonces ya no
   * vuelve: el destello se marca una sola vez por carrera. Medido en el banco,
   * el mismo avión en el mismo aeropuerto lo canta en una tirada y no en la
   * siguiente, y pasa con la avioneta igual que con el 747. Se vio jugando:
   * «al despegar no me avisa del V1 ni VR ni nada».
   *
   * Y no es así como se canta una V1: se canta **cuando la aguja pasa**, no si
   * en ese fotograma se daban cuatro condiciones. Empezada la carrera, esto se
   * queda puesto hasta que la carrera acaba —se vuela, o el avión se para—, y
   * los dos avisos solo miran la velocidad.
   */
  private enLaCarrera = false;
  /**
   * En la carrera de despegue, pasado V1 y siguiendo: el aviso de fin de pista
   * no puede pedir frenar justo cuando el juego enseña que se sigue. En los
   * que deciden con V1, pasada; en los demás, además con el gas metido, que
   * quien lo corta está parando. Ver `pasadaLaV1` en
   * `flight/decide-con-v1.ts` y `setWarning`.
   */
  private callaElFinDePista = false;

  /**
   * El aviso de terreno que decide el juego, el mismo que dice la voz.
   *
   * El HUD tenía el suyo: «menos de seis segundos para tocar el suelo». Y en
   * cualquier aterrizaje faltan menos de seis segundos para tocar el suelo,
   * que es de lo que se trata: en Gran Canaria salía «Ground. Pull up» en rojo
   * y parpadeando justo al posarse. El del juego ya sabe que sobre la pista y
   * puesto para aterrizar no se avisa —ver `flight/aviso-de-terreno.ts`—, así
   * que es ése, y hay uno solo.
   */
  private terreno: "sube" | "bajo" | null = null;

  ponerTerreno(terreno: "sube" | "bajo" | null): void {
    this.terreno = terreno;
  }

  /**
   * **Y el tutor calla lo que ya dice la orden.**
   *
   * Los dos se deciden por separado —la señal es la orden y el tutor su
   * explicación—, y a veces la explicación es la misma frase: en la carrera
   * de despegue salían dos tarjetas lado a lado diciendo «Tirá para arriba».
   * Dos veces lo mismo no es más claro, es más ruido. Cuando las dos frases
   * coinciden, se queda la orden.
   */
  noRepetirElTutor(): void {
    const tutor = this.root.querySelector<HTMLElement>('[data-hud="tutor"]');
    const suyo = tutor?.querySelector('[data-hud="tutor-text"]')?.textContent;
    const senal = this.root.querySelector<HTMLElement>('[data-hud="senal"]');
    const orden = senal?.querySelector('[data-hud="senal-texto"]')?.textContent;
    const repite =
      !!suyo &&
      !!orden &&
      !!senal &&
      !senal.hidden &&
      suyo.trim().toLowerCase() === orden.trim().toLowerCase();
    tutor?.classList.toggle("tutor--repetido", repite);
  }

  /** Lo que ve el detector de V1, para los bancos. Ver `sondas.ts`. */
  get sondaDeV1(): Record<string, number | boolean> {
    return {
      enLaCarrera: this.enLaCarrera,
      dijoV1: this.dijoV1,
      dijoVr: this.dijoVr,
      // Y si hay alguien escuchando, que es la pregunta que faltaba.
      hayQuienEscuche: this.velocidadesHandler !== null,
      vr: this.vr,
      destello: +this.destelloRestante.toFixed(2),
    };
  }
  /** Y si ya se marcó Vr, que va justo detrás. */
  private dijoVr = false;
  /** Si la V1 de esta carrera llegó ya en la Vr: «V1, rotate». Ver `DE_V1_A_ROTATE`. */
  private v1EnLaVr = false;
  /** Velocidad de rotación de la aeronave de hoy, m/s. Ver `setAeronave`. */
  private vr = Infinity;
  /** Lo que le queda al destello de pantalla, s. Ver `destellar`. */
  private destelloRestante = 0;
  private cuadernoHandler: (() => void) | null = null;
  /** Quién se entera de que se ha pasado V1 o Vr. Ver `onVelocidades`. */
  private velocidadesHandler: ((cual: "V1" | "Vr") => void) | null = null;
  /** Quién vigila el alto de la barra. Ver `medirLaBarra`. */
  private barraObservada: ResizeObserver | null = null;
  /** Quién vigila el alto del subtítulo. Ver `medirElSubtitulo`. */
  private subtituloObservado: ResizeObserver | null = null;
  /** Quién vigila el alto de la lámpara de la torre. Ver `medirLaLampara`. */
  private torreObservada: ResizeObserver | null = null;
  /**
   * Quien coloca lo que se lee donde no pise lo que se toca, por prioridad, y
   * deja esperando lo que no cabe. Ver `ui/reparto.ts`.
   */
  private repartidor: Repartidor | null = null;
  /** Dónde cae la brújula del parabrisas en la pantalla, desde el asiento. Ver `ponerLaBrujula`. */
  private brujula: Caja | null = null;
  /** Lo que mide el cuadro en la pantalla, para sus rótulos. Ver `medirLaUnidad`. */
  private cuadroObservado: ResizeObserver | null = null;
  /**
   * Cuántos instrumentos enseña el HUD.
   *
   * Es la mitad visible de la escalera de tramos: de ninguno a los cinco. Un
   * niño de cinco años no necesita saber su rumbo, y enseñárselo solo le
   * quita paisaje.
   */
  private instruments: Tier["instruments"] = "numeric";

  /**
   * En qué peldaño de la escalera de comunicación se está avisando.
   *
   * Va aparte de `instruments` porque son dos preguntas distintas —cuántos
   * instrumentos marca la cabina, y cómo se cuenta lo que pasa— y el aviso de
   * peligro se estaba escribiendo con la primera. Ver `flight/escalera.ts`.
   */
  private escalera: Peldano = "cifra";

  /**
   * El cuadro de mandos. Solo existe en el peldaño más alto: seis esferas son
   * ruido para quien todavía está aprendiendo a mantener el rumbo, y son *la
   * cabina* para quien ya vuela.
   *
   * Y no es el mismo cuadro en los seis aviones: un pistón lleva relojes, el
   * turbohélice cristal y los reactores la cabina de línea entera. Ver
   * `tablero.ts` y `familia.ts`.
   */
  private readonly tablero = new Tablero();
  /**
   * **Y el del teléfono**: cuatro losas grandes en lugar del cuadro encogido.
   * La hoja enseña uno u otro según el aparato. Ver `ui/cuadro-telefono.ts`.
   */
  private readonly cuadroTel = new CuadroDelTelefono();
  /**
   * Qué pantalla del cuadro está puesta en grande en el teléfono, o `null`
   * con las losas. Ver `ponerGrande`.
   */
  private grande: Grande | null = null;
  /**
   * El tiempo y las imágenes que lleva sin redibujarse el cuadro. Ver
   * `RITMO_DEL_CUADRO_GRANDE`.
   */
  private sinDibujarElCuadro = 0;
  private imagenesSinDibujarElCuadro = 0;
  /** Lo último que medía el cuadro del teléfono con las losas. */
  private altoDeLasLosas = 0;
  /**
   * Cómo habla la torre de este aeródromo. Ver `i18n/habla.ts`.
   *
   * El cartel de la luz tiene que decir lo mismo que se oye, y lo que se oye
   * cambia con el sitio: en Tenerife la torre no vosea.
   */
  private habla: Habla = "paraguayo";
  /** Y la ficha entera, que es lo que sabe a cuánto gira su motor. */
  private ficha: AircraftConfig = PYKASU;

  /**
   * Los instrumentos del primer peldaño. Sin agujas y sin números: una
   * tortuga, un cerro y una hélice que gira.
   */
  private readonly pictos = new Pictogramas();
  readonly senal = new Senal();
  /** El rumbo y el reloj de la estima, en el rincón. Ver `ui/cronometro.ts`. */
  readonly cronometro = new Cronometro();
  /** La ilustración de la historia de la ventanilla, mientras se cuenta. */
  readonly historia = new VentanaDeHistoria();

  private speed: HTMLElement | null = null;
  /** Las vueltas del rotor y el par, en el helicóptero. Ver `ponerRotor`. */
  private rotorNr: HTMLElement | null = null;
  private rotorTq: HTMLElement | null = null;
  private altitude: HTMLElement | null = null;
  private heading: HTMLElement | null = null;
  /** Grados que hay que sumar al rumbo verdadero para obtener el magnético. */
  private magneticVariation = 0;
  /** La tarjeta de la velocidad, para poder encenderla en la aproximación. */
  private tarjetaVelocidad: HTMLElement | null = null;
  private fps: HTMLElement | null = null;
  /**
   * Si se ha pedido el contador.
   *
   * Va como bandera y no como un `hidden` quitado a mano porque **el HUD se
   * vuelve a dibujar entero** cada vez que cambia el idioma o el peldaño, y
   * ahí el nodo se recrea con el `hidden` de la plantilla. Encenderlo una vez
   * no bastaba: al primer repintado desaparecía.
   */
  private conFps = false;
  /** Media móvil de fotogramas por segundo. Ver `mostrarFps`. */
  private fpsMedia = 0;
  private vspeed: HTMLElement | null = null;
  private throttleFill!: HTMLElement;
  /** El rótulo de reversa metida, si este peldaño lo enseña. */
  private reversaAviso!: HTMLElement | null;
  private brakes!: HTMLElement;
  private brakeKey!: HTMLElement;
  private brakesTouch!: HTMLElement;
  /** El botón del tren y el de los flaps, que solo existen desde fuera. */
  private trenTouch!: HTMLElement;
  private flapsTouch!: HTMLElement;
  private aerofrenosTouch!: HTMLElement;
  private aerofrenosDibujo!: HTMLElement;
  private autofrenoRayas!: HTMLElement;
  /** El dibujo y el rótulo puestos, para no rehacerlos cada fotograma. */
  private palancaPintada = "";
  private autofrenoPintado = "";
  /** A quién se le cuenta que se han pulsado. Ver `onMandoDeCabina`. */
  private alTocarMando:
    | ((cual: "tren" | "flaps" | "aerofrenos" | "autofreno") => void)
    | null = null;

  /**
   * Si este avión tiene tren que meter.
   *
   * Sale de la ficha que el HUD ya tiene —la misma de la que sale el cuadro de
   * mandos— y no de un dato aparte que haya que acordarse de poner al día. Un
   * entrenador de escuela lleva las patas al aire y ahí no hay botón que
   * valga. Ver `trenRetractil` en `flight/aircraft.ts`.
   */
  private get hayTren(): boolean {
    return this.ficha.trenRetractil;
  }

  /** Y si lleva flaps, por lo mismo. Ver `llevaFlaps` en `aircraft.ts`. */
  private get hayFlaps(): boolean {
    return this.ficha.llevaFlaps;
  }

  /** Y aerofrenos, que solo los llevan los reactores. Ver `aerofrenos`. */
  private get hayAerofrenos(): boolean {
    return this.ficha.aerofrenos !== null || this.ficha.frenosDeTierra !== null;
  }

  /** Y autofreno, también solo ellos. Ver `autofreno` en la ficha. */
  private get hayAutofreno(): boolean {
    return this.ficha.autofreno;
  }

  /** Y frenos, que no lleva quien se posa en patines. Ver `llevaFrenos`. */
  private get hayFrenos(): boolean {
    return llevaFrenos(this.ficha);
  }

  private brakeHandler: ((pressed: boolean) => void) | null = null;
  private throttleDown!: HTMLElement;
  private throttleUp!: HTMLElement;
  private throttleHandler: ((direction: number) => void) | null = null;

  /** Segundos que le quedan a la despedida del freno en V1. */
  private brakeExit = 0;
  private horizon: HTMLElement | null = null;
  private homeArrow!: HTMLElement;
  private homeDistance: HTMLElement | null = null;
  private homeGloss: HTMLElement | null = null;
  private homeOaci: HTMLElement | null = null;
  private trayecto: HTMLElement | null = null;
  private trayectoLleno: HTMLElement | null = null;
  private trayectoAvion: HTMLElement | null = null;
  /**
   * Lo que queda del plan en cifras, para la línea de debajo del punto. Ver
   * `ponerTrayecto` y `setHome`.
   */
  private cuentaDelTrayecto: string | null = null;
  /**
   * **La matrícula de tu avión**, la que va en la placa del cuadro y en la
   * tira de la radio. Sale de la ficha, como en el juego: ver `miIndicativo`.
   */
  private get miMatricula(): string {
    return matriculaDe(this.ficha.id).matricula;
  }

  /** La manga del HUD y lo último que se pintó en ella. Ver `ponerLaManga`. */
  private mangaCaja: HTMLElement | null = null;
  private mangaPuesta = "";
  /**
   * El destino que está puesto en la tarjeta, para notar cuándo cambia. Ver
   * `setHome`.
   */
  private destinoPuesto: string | null = null;
  /**
   * **Si el nombre del destino se calla** en la línea de avisos: mientras dura
   * un ejercicio que se cierra en el aire, que lo que se lee es suyo. Ver
   * `callarElDestino`.
   */
  private destinoCallado = false;
  private home!: HTMLElement;
  private warning!: HTMLElement;
  private warningText!: HTMLElement;
  private warningArrow!: HTMLElement;
  private vignette!: HTMLElement;
  private badge!: HTMLElement;
  private galones!: HTMLElement;
  private fin!: HTMLElement;
  private progress!: HTMLElement;
  private cargaEl!: HTMLElement;
  /** Lo último que se pintó de la carga, para no repintarla en cada fotograma. */
  private cargaPintada = "";
  private sound!: HTMLElement;
  private hint!: HTMLElement;

  private badgeText: readonly string[] = [];
  /** La última banda de velocidad, para poder pintarla en el pictograma. */
  private bandaActual: "lento" | "bien" | "rapido" | null = null;
  /**
   * La velocidad de aproximación de la aeronave que vuela hoy.
   *
   * Es la referencia de la escala del pictograma de velocidad. La pone el
   * juego al montar el avión: una avioneta y un biplano no se parecen en nada
   * aquí, y una escala fija los pintaba a los dos mal.
   */
  private vref = 33;
  /**
   * Lo más rápido que sabe volar el modelo de hoy, m/s.
   *
   * **Y hace falta, porque una escala que promete una velocidad imposible
   * miente.** El pájaro estaba a vez y seis décimas de la de aproximación —52,8
   * en el Pykasu— y el modelo sencillo no pasa de 37,2: a tope de gas la
   * marca se quedaba en el 41 % del recorrido y ahí se quedaba para siempre.
   * «A toda velocidad la señal entre la tortuga y el ave están a mitad», y era
   * literal: el ave estaba pintada en un sitio al que no se llega.
   */
  private vmax = Infinity;
  private galonesState: readonly Galon[] = [];
  /** El grado de quien vuela: sus barras y la clave de su nombre. */
  private gradoState = { barras: 1, clave: "grado.aprendiz" as TranslationKey };
  /** Las partes de la hoja que ya están pintadas, para animar solo la nueva. */
  private hojaPintada: readonly string[] = [];
  /** Lo último que se pintó en la manga del HUD, para no rehacerla sin motivo. */
  private mangaDelHud = "";
  private progressState: { done: number; total: number } | null = null;
  private soundState: {
    nivel: AudioLevel["id"];
    label: string;
    /** Dónde está el deslizador, de 0 a 1. */
    mando: number;
  } = {
    nivel: "normal",
    label: "",
    mando: 0.92,
  };
  private soundHandler: (() => void) | null = null;
  private volumen: HTMLInputElement | null = null;
  private volumenHandler:
    | ((posicion: number, soltado: boolean) => void)
    | null = null;
  private keysHandler: (() => void) | null = null;
  private camaraHandler: (() => void) | null = null;
  private gafasHandler: (() => void) | null = null;
  /** Los de antes de volar: la vuelta al avión y el tiempo. */
  private antesHandler: ((que: "vuelta" | "tiempo") => void) | null = null;
  /** Lo que se enseñaba la última vez, para no tocar el DOM si no cambia. */
  private antesPuesto = -1;
  private gafas!: HTMLElement;
  private misionHandler: (() => void) | null = null;
  private mision!: HTMLElement;
  /**
   * Lo que hay que volver a poner después de cada `render()`.
   *
   * El HUD se rehace entero al cambiar de unidades o de idioma, y con el
   * marcado viejo se van **los oyentes y el estado**: un botón que nace
   * escondido vuelve a salir, y uno que alguien ató desde fuera se queda
   * muerto. El mapa y el tiempo ya se reataban aquí con ese motivo escrito al
   * lado; estos dos no existían entonces.
   *
   * Se vio con el panel de la misión: su botón seguía en pantalla y no abría
   * nada, y solo después de que el banco pasara por el ajuste de contraste
   * —que cambia las unidades y rehace el HUD—. Las gafas de sol tenían el
   * mismo fallo y nadie lo había notado.
   */
  private gafasState = { ganadas: false, puestas: false };
  /** Las gafas de física: si las hay para este modelo y si están puestas. Ver `setFisica`. */
  private fisicaState = { hay: false, puestas: false };
  private fisicaHandler: (() => void) | null = null;
  private fisica!: HTMLElement;
  private cuna!: HTMLElement;
  private cunaAbajo!: HTMLElement;
  private cunaArriba!: HTMLElement;
  private cunaAire!: HTMLElement;
  private cunaTexto!: HTMLElement;
  private cunaValor!: HTMLElement;
  /** Lo último pintado en la cuña, para no tocar el DOM si no cambia. */
  private curva!: HTMLElement;
  private curvaNecesaria!: SVGPathElement;
  private curvaDisponible!: SVGPathElement;
  private curvaMarca!: SVGLineElement;
  private curvaPunto!: HTMLElement;
  private curvaEje!: HTMLElement;
  private curvaFondoCifra!: HTMLElement;
  private curvaGlosa!: HTMLElement;
  private curvaGlosaNecesaria!: HTMLElement;
  private curvaGlosaDisponible!: HTMLElement;
  /** Lo último que se escribió de la curva: solo se toca el DOM si cambia. Ver `ponerPuntoDeLaCurva`. */
  private curvaPintada = { x: Number.NaN, y: Number.NaN, peldano: "" };
  private cunaPintada = { alpha: Number.NaN, color: "", grados: Number.NaN, texto: false, cuando: -Infinity };
  private misionState = false;
  /** Qué cerrar cuando se abre el plano o el tiempo. Ver donde se usa. */
  private otraLamina: (() => void) | null = null;
  private pausaHandler: (() => void) | null = null;
  private adelantarHandler: (() => void) | null = null;
  private noExplicarElAdelantoHandler: (() => void) | null = null;
  private noExplicarVolverHandler: (() => void) | null = null;
  /** Cómo está el «ya lo sé» de la flecha de casa. Ver `ponerYaLoSeDeVolver`. */
  private yaLoSeDeVolver: boolean | null = null;
  /** Cómo está la flecha de casa, para no tocar el DOM si no cambia. Ver `ponerPerdido`. */
  private casaLate: boolean | null = null;
  private casaVuelve: boolean | null = null;
  /** Cómo está ahora el «ya lo sé» del ⏩: `null` sin él; si no, si lleva la palabra. */
  private yaLoSeDelAdelanto: boolean | null = null;
  private botonAdelantar: HTMLButtonElement | null = null;
  /** El plazo del ⏩ que se va solo, mientras se va. Ver `ponerAdelantar`. */
  private adelantarSeVa: ReturnType<typeof setTimeout> | null = null;
  private creditsHandler: (() => void) | null = null;
  private alaHandler: (() => void) | null = null;
  private hangarHandler: (() => void) | null = null;
  private horaAtada: { hora: number; cambio: (h: number) => void } | null =
    null;
  private cieloAtado: {
    cielo: number;
    cambio: (alturaM: number | null, tapadura: number) => void;
  } | null = null;
  private tiempoAtado: {
    meteo: import("../world/meteo").Meteo;
    cambio: (m: import("../world/meteo").Meteo) => void;
    deVerdad: () => void;
  } | null = null;
  private mapaAtado: {
    esc: import("../world/scenarios").Scenario;
    cota: (x: number, z: number) => number | null;
  } | null = null;
  private torre: HTMLElement | null = null;
  /** La firma de quien hizo la fotografía que se está viendo. */
  private atribucionCaja: HTMLElement | null = null;
  private atribucionPuesta = "";
  /** La tira de la radio, y el reloj que la esconde. */
  private radioCaja: HTMLElement | null = null;
  private radioReloj = 0;
  /** Desde cuándo está a la vista la frase de ahora, y las que esperan turno. Ver `radio`. */
  private radioDesde = 0;
  private readonly radioEnCola: FraseDeLaTira[] = [];
  private radioTurno = 0;
  private hintTimer = 0;

  constructor(root: HTMLElement) {
    this.root = root;
    /*
     * **El tirador del cuadro, cableado una sola vez y por delegación.**
     *
     * Estaba dentro de `render`, que rehace el marcado entero al cambiar de
     * idioma, de unidades o de peldaño: con la escucha en el botón y la clase
     * puesta sobre un nodo capturado, cualquier repintado dejaba el mando
     * apuntando a algo que ya no estaba en la pantalla.
     *
     * Escuchando en la raíz y buscando el cuadro **en el momento del clic**,
     * no hay nada que se pueda quedar viejo.
     */
    /*
     * **Y se escucha `pointerdown`, no `click`.**
     *
     * Cuarto informe del mismo mando —«esto sigue ahí de adorno»— contra
     * pruebas que pasan: clic por coordenadas en ventanas de 1280, 1920 y
     * 2400, en dos peldaños, con tarjeta puesta y midiendo que el clic entra
     * en el tirador y que el cuadro baja. Cuando la prueba dice que va cuatro
     * veces y la persona dice que no cuatro veces, lo que está mal es la
     * prueba: mide un `click` de libro.
     *
     * Un `click` del navegador pide que el botón baje y suba **sobre el mismo
     * elemento y sin moverse**. En un panel táctil basta con que el dedo
     * resbale un píxel para que no llegue nunca; y si algo de encima se queda
     * el `pointerup`, tampoco. `pointerdown` no tiene ninguna de esas dos
     * condiciones: si el dedo aterriza ahí, el cuadro baja.
     *
     * No se pierde nada por el camino: esto no es un botón que dispare algo
     * irreversible, es una persiana.
     */
    this.root.addEventListener("pointerdown", (e) => {
      const donde = e.target as HTMLElement | null;
      if (!donde?.closest('[data-hud="cuadro-tirador"]')) return;
      // Y que no siga su camino: sin esto el gesto lo recoge además la palanca
      // táctil que hay debajo y el motor se mueve al bajar el cuadro.
      e.preventDefault();
      /*
       * **Lo que se invierte es lo que hay en la pantalla, no lo que yo creo.**
       *
       * Si por lo que sea el estado guardado y la clase del elemento se
       * separan —un repintado a destiempo, una pestaña vieja con el código
       * anterior— invertir el estado interno deja el clic sin efecto visible,
       * y quien lo pulsa solo sabe que «esto no cierra el panel». Leyendo la
       * clase, el mando siempre hace lo contrario de lo que se ve.
       */
      const bajadoAhora = !!this.root
        .querySelector('[data-hud="cuadro"]')
        ?.classList.contains("cuadro--bajado");
      this.ponerCuadroBajado(!bajadoAhora);
      ponerTexto("cuadro-bajado", this.cuadroBajado ? "1" : "0");
    });
    /*
     * **La rueda de la ventanilla ALT**, por delegación y con `pointerdown`,
     * por lo mismo que el tirador: el cuadro se repinta entero y un dedo que
     * resbala un píxel no hace `click`. Cada toque, un millar. Y la rueda del
     * ratón encima de la ventanilla, que es lo que se espera de una rueda.
     * Ver `flight/altitud-seleccionada.ts`.
     */
    /*
     * **El mando de la radio** en las esquinas de la pantalla de navegación,
     * por delegación y con `pointerdown`, por lo mismo que la rueda ALT: el
     * cuadro se repinta y un dedo que resbala no da `click`. Un toque, un paso:
     * un grado del OBS o la estación siguiente.
     */
    this.root.addEventListener("pointerdown", (e) => {
      const mando = (e.target as Element | null)?.closest?.("[data-radio-mando]");
      if (!(mando instanceof SVGElement || mando instanceof HTMLElement)) return;
      const que = mando.dataset.radioMando;
      if (que !== "nav" && que !== "adf" && que !== "obs" && que !== "qnh" && que !== "dg" && que !== "com") return;
      e.preventDefault();
      e.stopPropagation();
      const paso = Number(mando.dataset.paso) || 0;
      this.radioHandler?.(que, paso);
      /*
       * **Y el OBS, con el dedo puesto, sigue girando**, como la tecla
       * apretada: medio segundo quieto, que un toque siga siendo un grado, y
       * luego veinte grados por segundo hasta que se suelta. Volver a la radio
       * por el radial en que se está pide media vuelta, y ciento ochenta
       * toques no son una rueda. Ver `flight/en-que-radial-estoy.ts`.
       */
      /*
       * **Y la rueda del altímetro, igual pero más despacio**: diez muescas
       * por segundo. Un hectopascal son veintisiete pies, y lo que se busca es
       * un número concreto de la ventanilla: a veinte por segundo se pasa de
       * largo. Ver `flight/el-altimetro-miente.ts`.
       */
      /*
       * **Y la perilla del direccional, como la rueda**: diez grados por
       * segundo con el dedo puesto. Lo que se busca es que cuadre con la
       * brújula, a un grado, y se ha ido unos pocos (ADR 0031, enmienda H26r).
       */
      if ((que !== "obs" && que !== "qnh" && que !== "dg") || !paso) return;
      let cada: number | undefined;
      const empieza = window.setTimeout(() => {
        cada = window.setInterval(() => this.radioHandler?.(que, paso), que === "obs" ? 50 : 100);
      }, 500);
      const suelta = (): void => {
        window.clearTimeout(empieza);
        if (cada !== undefined) window.clearInterval(cada);
        window.removeEventListener("pointerup", suelta);
        window.removeEventListener("pointercancel", suelta);
      };
      window.addEventListener("pointerup", suelta);
      window.addEventListener("pointercancel", suelta);
    });
    this.root.addEventListener("pointerdown", (e) => {
      const zona = (e.target as Element | null)?.closest?.("[data-mcp-rueda], [data-mcp-alt]");
      if (!(zona instanceof SVGElement || zona instanceof HTMLElement)) return;
      e.preventDefault();
      e.stopPropagation();
      const paso = Number(zona.dataset.mcpRueda) || 0;
      /*
       * Y la ventanilla tocada sin girarla es comprobarla: lo que puso el otro
       * se mira (H232). Ver `onTocarLaVentanilla`.
       */
      if (paso) this.ventanillaHandler?.(paso);
      else if (zona.hasAttribute("data-mcp-alt")) this.tocarLaVentanillaHandler?.();
      this.arrastreDeLaRueda = { dedo: e.pointerId, y: e.clientY };
    });
    /*
     * Y arrastrando, un millar por cada trecho: hacia arriba sube. En la
     * ventana y no en el elemento, porque el dedo se sale de la tecla en
     * cuanto se mueve, y es del mismo dedo que la tocó.
     */
    window.addEventListener("pointermove", (e) => {
      const a = this.arrastreDeLaRueda;
      if (!a || e.pointerId !== a.dedo) return;
      const pasos = Math.trunc((a.y - e.clientY) / TRECHO_DE_LA_RUEDA);
      if (!pasos) return;
      a.y -= pasos * TRECHO_DE_LA_RUEDA;
      this.ventanillaHandler?.(pasos);
    });
    const soltar = (e: PointerEvent) => {
      if (this.arrastreDeLaRueda?.dedo === e.pointerId) this.arrastreDeLaRueda = null;
    };
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
    this.root.addEventListener(
      "wheel",
      (e) => {
        const donde = (e.target as Element | null)?.closest?.(
          "[data-mcp-alt], [data-mcp-rueda]",
        );
        if (!donde || e.deltaY === 0) return;
        e.preventDefault();
        this.ventanillaHandler?.(e.deltaY < 0 ? 1 : -1);
      },
      { passive: false },
    );
    /*
     * **El menú del teléfono**, por delegación como el tirador y por lo
     * mismo: `render` rehace los botones y la escucha tiene que sobrevivirle.
     *
     * Se abre y se cierra con su botón, y se cierra solo en cuanto se usa lo
     * que hay dentro —el clic del botón ya hizo lo suyo cuando llega aquí,
     * porque sube desde él— o se toca cualquier otra cosa: un menú que se
     * queda abierto encima del vuelo es otra cosa que tapa el avión.
     */
    /*
     * **Tocar una losa del cuadro del teléfono pone grande su pantalla**, y
     * tocar la pantalla grande vuelve a las losas. Salvo la ventanilla ALT y
     * sus teclas, que son la rueda: girarla no es pedir nada más. Ver
     * `ponerGrande`.
     *
     * **Con su propio dedo**, como el resto de los botones del vuelo: las
     * losas escuchaban `click`, y con el pulgar en la palanca el toque del
     * otro dedo no lo da nunca —el navegador lo cuenta como un gesto de dos
     * dedos—. Ver `ui/pulsar.ts`.
     */
    /*
     * **Y lo que se explica al tocarlo, tampoco.** La barra de la GS de rodar
     * va dentro de su losa, y en la pantalla grande cada símbolo tiene su
     * explicación: tocarlos abre la ventana, y si además pusieran grande la
     * losa o volvieran a las losas, el mismo toque haría dos cosas. Los
     * instrumentos enteros y el fondo de cada pantalla —`data-explica-fondo`—
     * no: tocar la pantalla grande sigue siendo volver a las losas. Ver
     * `ui/tocar-para-explicar.ts`.
     */
    const laRueda =
      "[data-mcp-rueda], [data-mcp-alt], [data-radio-mando], [data-explica]:not([data-explica-fondo])";
    alPulsarDentro(
      this.root,
      "[data-tel-grande]",
      (losa) => {
        const cual = (losa as HTMLElement).dataset.telGrande as Grande;
        /*
         * En el teléfono la cifra pedida va dentro de la losa de la altitud,
         * que no lleva rueda: tocar la losa para verla en grande es mirarla, y
         * eso comprueba lo que puso el otro (H232). Ver `onTocarLaVentanilla`.
         */
        if (losa.classList.contains("tel__losa--alt")) this.tocarLaVentanillaHandler?.();
        this.ponerGrande(cual);
      },
      laRueda,
    );
    alPulsarDentro(
      this.root,
      '[data-hud="tablero"]',
      () => {
        if (this.grande) this.ponerGrande(null);
      },
      laRueda,
    );
    /*
     * **Tocar una pieza del cuadro la explica**: qué es, para qué sirve y
     * cómo funciona, con su dibujo y su voz. Sin quitarle el dedo a la mirada
     * ni a los mandos. Ver `ui/tocar-para-explicar.ts` y
     * `ui/explicaciones.ts`.
     */
    ponerLasDeSerie();
    escucharLosToquesQueExplican(this.root);
    /*
     * Con su propio dedo, como todos los botones del vuelo: ver `ui/pulsar.ts`.
     * El cierre al usar lo de dentro sigue en el `click` que sube desde él.
     */
    /*
     * **La tarjeta del avión**: el retrato de la placa, la matrícula del
     * cuadro y, en el teléfono, su botón del menú. Con su propio dedo, como
     * todo lo que se toca volando. Ver `ui/tarjeta-del-avion.ts`.
     */
    alPulsarDentro(this.root, "[data-tarjeta-avion]", () => this.tarjetaHandler?.());
    // Antes de volar: la vuelta y el tiempo. Ver `ponerAntesDeVolar`.
    alPulsarDentro(this.root, '[data-hud="antes-vuelta"]', () => this.antesHandler?.("vuelta"));
    alPulsarDentro(this.root, '[data-hud="antes-tiempo"]', () => this.antesHandler?.("tiempo"));
    alPulsarDentro(this.root, '[data-hud="menu"]', () =>
      this.abrirMenu(!this.root.classList.contains("hud--menu")),
    );
    alPulsarDentro(this.root, '[data-hud="pantalla-completa"]', () =>
      alternarPantallaCompleta(),
    );
    this.root.addEventListener("click", (e) => {
      const donde = e.target as HTMLElement | null;
      if (donde?.closest('[data-hud="menu-caja"] button')) this.abrirMenu(false);
    });
    window.addEventListener(
      "pointerdown",
      (e) => {
        if (!this.root.classList.contains("hud--menu")) return;
        const donde = e.target as HTMLElement | null;
        if (donde?.closest('[data-hud="menu-caja"], [data-hud="menu"]')) return;
        this.abrirMenu(false);
      },
      true,
    );
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.root.classList.contains("hud--menu"))
        this.abrirMenu(false);
    });
    /*
     * **El «soltar» del freno, en la ventana y del mismo dedo que lo pisó.**
     *
     * En la ventana, porque al despegar el botón se oculta con el dedo todavía
     * encima, y un elemento oculto ya no recibe el `pointerup`: el freno se
     * quedaba puesto para siempre, y al aterrizar el avión no había forma de
     * moverlo hasta que algo lo soltaba — y entonces salía disparado con el gas
     * que hubiera puesto.
     *
     * **Y del mismo dedo**, que es lo que faltaba: soltaba cualquier dedo. Con
     * el teléfono en las dos manos, el pulgar derecho pisando el freno y el
     * izquierdo en la palanca, levantar el izquierdo soltaba el freno — y el
     * avión se iba justo mientras se esperaba en el punto de espera. Frenar
     * no puede depender de lo que haga la otra mano.
     *
     * Vivía dentro de `render`, que rehace el marcado: cada repintado añadía
     * otra escucha. Aquí va una vez. Y lo mismo para los botones del motor,
     * que al mantenerlos empujan: si el repintado se lleva el botón con el dedo
     * encima, el `pointerup` no llega al botón y el motor seguiría subiendo.
     */
    for (const evento of ["pointerup", "pointercancel"] as const) {
      window.addEventListener(evento, (e) => {
        if (e.pointerId === this.dedoDelFreno) {
          this.dedoDelFreno = null;
          this.setBraking(false);
        }
        if (e.pointerId === this.dedoDelMotor) this.soltarElMotor();
      });
    }
    alCambiarPantallaCompleta(() => this.pintarPantallaCompleta());
    /*
     * Y la pantalla grande es cosa del teléfono apaisado: si se gira o se
     * deja de serlo, vuelve el cuadro entero, que fuera de ahí es el único.
     */
    if (typeof matchMedia === "function")
      matchMedia(TELEFONO_APAISADO).addEventListener?.("change", () => {
        if (this.grande) this.ponerGrande(null);
      });
    this.render();
  }

  /**
   * **En el modo pizarra, lo que toca un niño baja a su franja.** Ver
   * `ui/pizarra.ts`.
   *
   * Se mueven los botones, no se dibujan otros: son los mismos nodos, con sus
   * escuchas y sus estados, y en la tablet y el portátil el marcado sigue
   * siendo el de siempre. Bajan a una caja abajo a la izquierda, al lado de
   * la palanca:
   *
   * - **directos**, lo que se toca a menudo o lo que pide la escena: la
   *   cámara, la pausa con el ⏩, las gafas y, antes de volar, la vuelta al
   *   avión y el tiempo;
   * - **detrás de los cuatro puntos**, en un cajón que se abre en la misma
   *   franja, lo que abre cosas —los paneles, la tarjeta del avión— y los
   *   interruptores de cabina —el automático, el cinturón y la baliza—. Abajo
   *   no hay sitio para doce botones sin tapar el cuadro ni los mandos, y lo
   *   que el vuelo pide de verdad ya lo pide la señal, que se toca para
   *   hacerlo y en los peldaños de los pequeños también baja (`.hud--pequenos`).
   *
   * Lo que es del adulto se queda arriba, donde llega él: el sonido de la
   * sala, los créditos y la puerta del hangar. En un teléfono no hace nada:
   * ahí manda su propio reparto, y una pizarra no es un teléfono.
   */
  private bajarALaPizarra(): void {
    const pizarra = hayPizarra() && !esTelefono();
    this.root.classList.toggle("hud--pizarra", pizarra);
    if (!pizarra) return;
    const de = (q: string): HTMLElement | null => this.root.querySelector<HTMLElement>(q);
    const arriba = de(".hud__arriba");
    const cajon = de('[data-hud="menu-caja"]');
    const boton = de('[data-hud="menu"]');
    if (!arriba || !cajon || !boton) return;
    // Lo del adulto sale del cajón y se queda en la barra.
    for (const q of ['[data-hud="pantalla-completa"]', '[data-hud="credits"]', '[data-hud="hangar"]']) {
      const b = de(q);
      if (b) arriba.append(b);
    }
    // Los interruptores de cabina entran en el cajón, delante de los paneles.
    cajon.prepend(
      ...['[data-hud="piloto-auto"]', '[data-hud="cinturon-mando"]', '[data-hud="baliza-mando"]']
        .map(de)
        .filter((b): b is HTMLElement => !!b),
    );
    const franja = document.createElement("div");
    franja.className = "hud__pizarra";
    franja.dataset.hud = "pizarra";
    franja.append(
      ...[de(".hud__vistas"), de('[data-hud="antes"]'), boton, cajon].filter(
        (b): b is HTMLElement => !!b,
      ),
    );
    this.root.append(franja);
  }

  /** Abre o cierra el menú del teléfono. Fuera del teléfono no se ve. */
  private abrirMenu(abierto: boolean): void {
    this.root.classList.toggle("hud--menu", abierto);
    this.root
      .querySelector('[data-hud="menu"]')
      ?.setAttribute("aria-expanded", String(abierto));
  }

  /**
   * El botón de la pantalla completa dice si está puesta: las esquinas hacia
   * fuera para entrar y hacia dentro para salir. Y no existe donde el
   * navegador no deja pedirla —el iPhone— o donde ya se abrió como aplicación.
   */
  private pintarPantallaCompleta(): void {
    const boton = this.root.querySelector<HTMLElement>(
      '[data-hud="pantalla-completa"]',
    );
    if (!boton) return;
    boton.hidden = !seOfrecePantallaCompleta();
    const puesta = enPantallaCompleta();
    boton.setAttribute("aria-pressed", String(puesta));
    boton.setAttribute(
      "aria-label",
      t(puesta ? "hud.salirPantallaCompleta" : "hud.pantallaCompleta"),
    );
  }

  /**
   * Baja el cuadro si está subido y al revés. La segunda vía del mismo mando.
   *
   * Lee **la clase que hay en la pantalla**, no el estado interno, por lo
   * mismo que el tirador: si los dos se separan, el mando siempre hace lo
   * contrario de lo que se ve. Ver el comentario del tirador en el
   * constructor.
   */
  alternarCuadro(): void {
    const bajado = !!this.root
      .querySelector('[data-hud="cuadro"]')
      ?.classList.contains("cuadro--bajado");
    this.ponerCuadroBajado(!bajado);
    ponerTexto("cuadro-bajado", this.cuadroBajado ? "1" : "0");
  }

  /**
   * **Pone grande una pantalla del cuadro, en el teléfono**, o vuelve a las
   * losas con `null`.
   *
   * Es el mismo dibujo del cuadro plano, recortado a la pantalla que se pidió
   * —la de actitud, la de navegación, la de motores— y puesto del alto que
   * deja libre el teléfono: «o que tocar una pantalla la ponga grande». Ahí
   * se leen el T/D, la carta y el resto de lo que en una losa no cabe. Se
   * recorta con la caja del dibujo y no se pinta otro: el cuadro es uno.
   */
  private ponerGrande(cual: Grande | null): void {
    this.grande = cual;
    const cuadro = this.root.querySelector('[data-hud="cuadro"]');
    cuadro?.classList.toggle("cuadro--grande", cual !== null);
    /*
     * **Y la raíz lo sabe por una clase, no preguntándolo con `:has()`.**
     * Con `.hud:has(.cuadro--grande) … [data-hud="hint"]` en la hoja, cada
     * vez que algo entraba debajo de `.hud` —una cifra nueva, un dibujo— el
     * navegador volvía a estilar toda pieza con `data-hud`, que son decenas.
     * Aquí es donde cambia, y aquí se dice. Ver `ui/si-cambia.ts`.
     */
    this.root.classList.toggle("hay-cuadro-grande", cual !== null && !!cuadro);
    /*
     * Y con la pantalla de vuelo en grande, la fila de sus glosas debajo: la
     * pantalla se queda una fila más baja para dejarle sitio (H212). Ver
     * `glosasDelFma` en `ui/tablero.ts`.
     */
    cuadro?.classList.toggle(
      "cuadro--glosas",
      cual === "actitud" && !!cuadro.querySelector('[data-hud="fma-glosas"]'),
    );
    const dibujo = this.root.querySelector('[data-hud="tablero"]');
    if (!dibujo) return;
    if (!dibujo.hasAttribute("data-entera"))
      dibujo.setAttribute("data-entera", dibujo.getAttribute("viewBox") ?? "");
    const que = cual ? this.cuadroTel.queSePoneGrande(cual) : null;
    /*
     * **Y lo que queda fuera del recorte, fuera del dibujo.**
     *
     * El recorte era solo la caja de la vista: las otras pantallas y la
     * visera seguían ahí, moviéndose, maquetándose y pintándose cada
     * fotograma para nadie. Medido en un teléfono de 915 × 412 con la CPU a
     * ×4, con una pantalla en grande el cuadro pedía de cinco a seis
     * milisegundos más por imagen que recogido —pintar, capas y estilo, sobre
     * todo— y el juego caía de sesenta a cuarenta y cinco imágenes por
     * segundo. Lo que no se ve se quita con `display: none`, que es lo único
     * que lo saca también de la maqueta y del pintado.
     */
    for (const g of dibujo.querySelectorAll<SVGGElement>("[data-caja]"))
      g.style.display = que === null || g.dataset.caja === que ? "" : "none";
    if (!cual || !que) {
      dibujo.setAttribute("viewBox", dibujo.getAttribute("data-entera") ?? "");
      this.escribirLaUnidad();
      return;
    }
    const caja = cajaDe(familiaDe(this.ficha), que);
    dibujo.setAttribute(
      "viewBox",
      `${caja.x - 4} ${BANDA.y - 4} ${caja.ancho + 8} ${BANDA.alto + 8}`,
    );
    this.escribirLaUnidad();
  }

  /**
   * **Ilumina en el cuadro la pieza que se está presentando**, unos segundos:
   * el canal que está siempre cuando la instructora presenta algo nuevo. Ver
   * `Game.presentarLoNuevo` y `.explica--presenta` en la hoja.
   */
  resaltarLoQueSeExplica(id: string, segundos = 6): void {
    const piezas = this.root.querySelectorAll(`.cuadro [data-explica="${id}"]`);
    for (const p of piezas) p.classList.add("explica--presenta");
    setTimeout(() => {
      for (const p of piezas) p.classList.remove("explica--presenta");
    }, segundos * 1000);
  }

  /**
   * **Hace latir lo que acaba de nombrar la instructora**, en el cuadro plano,
   * en las losas del teléfono y en la palanca del gas: lo mismo que se hace
   * con lo que se presenta, sobre las piezas marcadas con `data-nombra`. Ver
   * `flight/lo-que-se-nombra.ts`.
   */
  senalarLaPieza(pieza: Pieza, segundos = DURA_EL_SENALADO): void {
    for (const p of this.root.querySelectorAll(`[data-nombra="${pieza}"]`)) {
      /*
       * **Y si ya latía, vuelve a empezar**: nombrada otra vez, late otra vez
       * entera, y el reloj de la vez anterior no la apaga a medias.
       */
      const antes = this.senalando.get(p);
      if (antes !== undefined) clearTimeout(antes);
      p.classList.remove("explica--presenta");
      void p.getBoundingClientRect();
      p.classList.add("explica--presenta");
      this.senalando.set(
        p,
        setTimeout(() => {
          p.classList.remove("explica--presenta");
          this.senalando.delete(p);
        }, segundos * 1000),
      );
    }
  }

  /** Lo que late por haberlo nombrado, con el reloj que lo apaga. */
  private readonly senalando = new Map<Element, ReturnType<typeof setTimeout>>();

  /**
   * **Si la marca del motor se ve ahora**: puesta, y con la palanca del gas a
   * la vista. Ver `ponerGasDeNivel`.
   */
  seVeLaMarcaDelMotor(): boolean {
    const m = this.root.querySelector<HTMLElement>('[data-hud="gas-nivel"]');
    return !!m && !m.hidden && m.getClientRects().length > 0;
  }

  /**
   * **Si algo del HUD tapa ese punto de la pantalla**, en píxeles de
   * pantalla: los carteles, el cuadro y las barras que van encima del mundo.
   * Lo pregunta quien va a nombrar algo de fuera —las luces del PAPI—, que
   * detrás del cartel de la radio no se ven aunque la cámara las tenga
   * delante. Se mide solo cuando se pregunta: cada medida es una pasada de
   * maquetado. Ver `flight/lo-que-se-nombra.ts`.
   */
  tapaElPunto(x: number, y: number): boolean {
    return this.queTapaElPunto(x, y) !== null;
  }

  /** **Qué del HUD tapa ese punto**, por su nombre, o `null`. Para los bancos. */
  queTapaElPunto(x: number, y: number): string | null {
    for (const el of this.root.querySelectorAll<HTMLElement>(LO_QUE_TAPA)) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom)
        return el.dataset.hud ?? el.className.split(" ")[0] ?? "?";
    }
    return null;
  }

  /** Si se mira desde la cabina, donde el cuadro es el del avión. */
  private enCabina(): boolean {
    return this.root.classList.contains("hud--cabina");
  }

  /**
   * **Cuántos píxeles de pantalla mide una unidad del cuadro**, escrito en el
   * dibujo como `--px-por-unidad`.
   *
   * Lo leen los rótulos que tienen que leerse a tamaño real y no a tamaño de
   * dibujo: el «T/D» y el «T/C» de la carta, y el «TCAS STBY» de la carta en
   * tierra. Un rótulo de diecisiete unidades son catorce píxeles en el
   * portátil y nueve en la pantalla grande del teléfono —«en la captura no se
   * lee»—, así que la hoja les pone un mínimo en píxeles de pantalla dividido
   * por esto. Se mide al pintar, al cambiar de tamaño y al poner grande una
   * pantalla, que son las tres veces que cambia.
   */
  private escribirLaUnidad(): void {
    const dibujo = this.root.querySelector<SVGSVGElement>('[data-hud="tablero"]');
    if (!dibujo) return;
    const ancho = dibujo.viewBox?.baseVal?.width ?? 0;
    const mide = dibujo.getBoundingClientRect().width;
    if (!(ancho > 0) || !(mide > 0)) return;
    dibujo.style.setProperty("--px-por-unidad", (mide / ancho).toFixed(4));
  }

  private medirLaUnidad(): void {
    this.escribirLaUnidad();
    this.cuadroObservado?.disconnect();
    if (typeof ResizeObserver === "undefined") return;
    const dibujo = this.root.querySelector('[data-hud="tablero"]');
    if (!dibujo) return;
    this.cuadroObservado = new ResizeObserver(() => this.escribirLaUnidad());
    this.cuadroObservado.observe(dibujo);
  }

  /**
   * Si el cuadro está bajado ahora mismo. Se guarda por perfil.
   *
   * **Y en el teléfono nace recogido**, mientras nadie diga otra cosa. En
   * cuatrocientos píxeles de alto, el cuadro abierto y legible ocupa media
   * pantalla, y la otra media es la palanca y los pedales: el avión no se
   * veía. «Aviones que ni se aprecian.» Recogido queda su asa encima de los
   * pedales, y se abre de un toque cuando se quiera mirar. Lo que se elija a
   * partir de ahí se guarda y manda.
   */
  private cuadroBajado = cuadroElegido();

  /** Si se está mirando por una ventanilla del pasaje. Ver `ponerVistaDePasaje`. */
  private enPasaje = false;

  /**
   * **Desde la ventanilla del pasaje, el cuadro se recoge solo.**
   *
   * Ahí no hay cabina delante: un pasajero no ve los instrumentos, ve el ala
   * y el paisaje. Y en el portátil, con el cuadro abierto, la ventanilla
   * quedaba con su tercio de abajo detrás de él —en el JAZ 120, ciento
   * veinticinco píxeles de cristal—, que es justo donde va el ala. Recogido
   * queda su asa, como en el teléfono, y se puede abrir de un toque si se
   * quiere mirar algo; los avisos y los pictogramas siguen donde estaban.
   *
   * **Lo que se elige no se toca**: al volver a otra vista el cuadro queda
   * como lo tenía quien juega, que es lo que está guardado. Y si en el pasaje
   * lo abre a mano, eso también es elegir, y se guarda como siempre.
   */
  ponerVistaDePasaje(enPasaje: boolean): void {
    if (enPasaje === this.enPasaje) return;
    this.enPasaje = enPasaje;
    this.ponerCuadroBajado(enPasaje || cuadroElegido());
  }

  /**
   * Baja o sube el cuadro de mandos.
   *
   * Se vuelve a aplicar después de cada repintado, porque el marcado nuevo
   * nace sin la clase: sin esto, cambiar de idioma con el cuadro bajado lo
   * subía solo.
   */
  /**
   * **Recoge el cuadro un rato, o lo devuelve como estaba**, sin guardarlo
   * como lo elegido: el modo inicio lo recoge mientras dura —un primer vuelo
   * es el avión, el cielo y un mando— y al acabar lo deja como lo tenía quien
   * juega. Devuelve cómo estaba. Ver `Game.empezarElInicio`.
   */
  recogerElCuadro(recogido: boolean): boolean {
    const antes = this.cuadroBajado;
    this.ponerCuadroBajado(recogido);
    return antes;
  }

  private ponerCuadroBajado(bajado: boolean): void {
    this.cuadroBajado = bajado;
    // Recogido, se recoge entero: la pantalla grande también.
    if (bajado && this.grande) this.ponerGrande(null);
    const cuadro = this.root.querySelector('[data-hud="cuadro"]');
    cuadro?.classList.toggle("cuadro--bajado", bajado);
    /*
     * Y lo sabe la raíz, que es quien decide si hay pictogramas: fuera
     * mientras el cuadro está a la vista. Ver `.pictos` en la hoja.
     */
    this.root.classList.toggle("hud--cuadro-bajado", bajado);
    const tirador = this.root.querySelector('[data-hud="cuadro-tirador"]');
    tirador?.setAttribute("aria-pressed", String(bajado));
    tirador?.setAttribute(
      "aria-label",
      t(bajado ? "hud.subirCuadro" : "hud.bajarCuadro"),
    );
  }

  /**
   * Vuelve a pintar los rótulos. Se llama al cambiar de idioma o de
   * unidades: los textos fijos se generan una vez y no se atan a variables,
   * así que la forma barata y sin sorpresas de traducirlos es rehacerlos.
   */
  render(): void {
    // Rehecho el HUD, los botones de antes de volar se vuelven a poner.
    this.antesPuesto = -1;
    const gauges = this.instruments !== "none";
    const pictorial = this.instruments === "pictorial";
    // Hélice, reactor o rotor: decide el dibujo del motor en todo el HUD. Ver `dibujoDelMotor`.
    const motor = propulsionDe(this.ficha);
    const helicoptero = motor === "rotor";
    // Y la forma del helicóptero, de su ficha: sus palas y sus patines o ruedas.
    const forma = formaDelAparato(this.ficha);
    this.tutor.setMotor(motor, forma);
    this.senal.motor = motor;
    this.senal.forma = forma;
    /*
     * **El cuadro de mandos sale en los cuatro peldaños.**
     *
     * Aparecía de golpe en el de arriba, así que quien empezaba a los cuatro
     * años volaba sin instrumentos y a los catorce se encontraba seis de golpe.
     * Lo que hace el peldaño no es tener cuadro o no tenerlo: es **cuánto dice
     * el cuadro**. En el primero hay cintas con sus bandas de color, una rosa
     * con su flecha y una aguja de motor en el verde, sin una sola cifra —
     * porque no se lee—, y de ahí para arriba se encienden los números, las
     * escalas, los rótulos y los objetivos. Ver `markup` en `tablero.ts`.
     */
    const panel = true;
    /*
     * Qué peldaño es éste, de uno a cuatro. Lo mira el cuadro para crecer.
     *
     * **Y lo miran también las pantallas de la cabina**, que es por lo que la
     * cuenta ya no está escrita aquí: mientras vivió en el HUD, el cuadro
     * plano crecía con la escalera y la cabina no se enteraba. Ver `peldanoDe`.
     */
    const peldano = peldanoDe(this.instruments);
    // Los pictogramas cubren los dos peldaños de abajo. En el primero eran
    // «ningún instrumento», que sobre el papel suena limpio y en la práctica
    // dejaba a un niño de cuatro años volando a ciegas: sin saber si iba
    // deprisa, si subía, ni si el motor estaba puesto. Una tortuga no es un
    // instrumento, es un dibujo, y por eso sí cabe ahí.
    const pictos = this.instruments === "none" || pictorial;
    /*
     * **Y las cifras sueltas ya no existen en ningún peldaño.**
     *
     * Eran cuatro tarjetas —velocidad, vertical, altitud y rumbo— y vivían solo
     * en el tercero, porque en el cuarto ya estaban las esferas: «dejar las dos
     * cosas sería enseñar a mirar el número y no el instrumento». Ese argumento
     * vale igual ahora que el cuadro está en los cuatro, y encima el cuadro las
     * dice mejor: con su escala al lado, con su banda de color y moviéndose.
     */
    const numbers = false;

    this.root.innerHTML =
      `
      <!--
        La ilustración de la historia que se está contando, la primera de todas para
        que todo lo demás se pinte encima. Ver ui/ventana-de-historia.ts.
      -->
      ${VentanaDeHistoria.markup()}
      <!--
        La esquina de arriba a la izquierda, que estaba vacía.

        Aquí van los dos mandos que faltaban —cambiar de vista y parar—, y van
        aquí y no en la barra de arriba por una razón medida: la barra ya tenía
        siete botones y una insignia, y con dos más se partía en dos pisos y se
        metía encima de las tarjetas del vuelo en una tablet de 720 px.

        Y no son mandos de la misma familia que los otros: los de la barra
        abren cosas —el mapa, el cuaderno, los créditos— y estos dos actúan
        sobre el vuelo. Estar aparte también dice eso.
      -->
      <div class="hud__vistas">
        <!--
          La cámara, que hasta hoy solo se cambiaba con la tecla C.

          En el aparato del aula no hay teclado, así que **la mitad de las
          vistas del juego eran inalcanzables con el dedo**: la de cabina, las
          dos de ala y la de pájaro. Un botón redondo aquí arriba, fuera de la
          franja de los pulgares, y ya se recorren igual que con la tecla.
        -->
        <!--
          **Con el ojo, no con una cámara de fotos.** Una cámara de fotos
          dice «sacá una foto», que es lo que hace ese dibujo en cualquier
          teléfono; y la misma acción, en el teclado dibujado, ya llevaba el
          ojo: desde dónde se mira. Un dibujo por significado. Ver OJO en
          teclas.ts.
        -->
        <button class="sonido" type="button" data-hud="camara"
                aria-label="${t("hud.camara")}">${OJO}</button>
        <!--
          **Las gafas de sol**, y solo desde el día que se ganan.

          Nace escondido, no apagado: un botón gris con un candado es un
          reproche, y lo que hay que enseñar aquí es que un día apareció.
          Ver flight/gafas.ts y el issue 2.
        -->
        <button class="sonido gafas-boton" type="button" data-hud="gafas"
                aria-pressed="false" hidden
                aria-label="${t("hud.gafas")}">
          <!-- Las mismas gafas que la tarjeta que las da: un dibujo, un premio. -->
          ${DIBUJOS.gafas}
        </button>
        <!--
          **Las gafas de física** (#40): ver lo que el modelo ya calcula, la
          cuña del ángulo de ataque y las fuerzas sobre el avión. Apagadas al
          empezar, y escondidas donde el modelo no tiene fuerzas que enseñar
          (Guyrami, el helicóptero): un botón que no enciende nada enseña que
          el juego está roto.

          Otro dibujo que las de sol, que un dibujo es un significado: estas
          son de trazo, transparentes, y llevan dentro las dos fuerzas de los
          peldaños de abajo, el aire que sube y el peso que baja.

          La cuña va al lado, en su fila, como el ⏩ de la pausa: sale y se va
          con las gafas sin mover nada de la columna. De perfil y con el morro
          a la derecha, que es la vista de libro en la que un ángulo se lee.
        -->
        <div class="hud__fisica">
          <button class="sonido fisica-boton" type="button" data-hud="fisica"
                  aria-pressed="false" hidden
                  aria-label="${t("hud.fisica")}">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="6.6" cy="13.4" r="4.7" />
              <circle cx="17.4" cy="13.4" r="4.7" />
              <path d="M11.3 12.6 q0.7 -1.1 1.4 0" />
              <path d="M2.1 12.2 L1.2 8.4 M21.9 12.2 L22.8 8.4" />
              <path d="M6.6 16 v-5 M4.8 12.8 l1.8 -1.9 l1.8 1.9" />
              <path d="M17.4 10.8 v5 M15.6 14 l1.8 1.9 l1.8 -1.9" />
            </svg>
          </button>
          <!--
            **Y la cuña entra en el reparto como lo que se toca**, igual que el
            plano abierto (H31c): es un instrumento que quien juega ha puesto
            para mirarlo, y lo que se lee —el tutor, el subtítulo— se aparta de
            él y no le pasa por encima. Ver ui/reparto.ts.
          -->
          <div class="cuna" data-hud="cuna" data-tocable hidden>
            <!--
              El dibujo quieto en el SVG, y lo que gira con el ángulo en piezas
              HTML que solo cambian de transform: Chrome no compone el
              movimiento de un hijo de SVG, y escribirle la cuña en cada imagen
              costaba siete milisegundos por imagen a ×4 (el banco de
              rendimiento, en Tenerife Norte, con las gafas puestas).
            -->
            <div class="cuna__dibujo" aria-hidden="true">
              <svg class="cuna__fondo" viewBox="0 0 120 52">
                <line class="cuna__eje" x1="4" y1="26" x2="118" y2="26" />
                <path class="cuna__avion" d="M16 23 L12 11.5 L19.5 11.5 L29 23 L82 22.5 Q93 23.5 93.5 26.5 Q91.5 29.6 82 30 L22 29.5 L16 27.4 Z" />
                <path class="cuna__ala" d="M41 27.2 Q49 23.8 62 26.4 Q50 28.6 41 27.2 Z" />
              </svg>
              <div class="cuna__mitad cuna__mitad--abajo" data-hud="cuna-abajo">
                <div class="cuna__disco cuna--normal"></div>
              </div>
              <div class="cuna__mitad cuna__mitad--arriba" data-hud="cuna-arriba" hidden>
                <div class="cuna__disco cuna--normal"></div>
              </div>
              <div class="cuna__aire" data-hud="cuna-aire"></div>
            </div>
            <!-- El rótulo y la cifra, desde el peldaño de las cifras. Ver ponerCuna. -->
            <div class="cuna__texto" data-hud="cuna-texto" hidden>
              <div class="cuna__cifra">
                <span class="cuna__rotulo">AOA</span>
                <span class="cuna__valor" data-hud="cuna-valor">0°</span>
              </div>
              <div class="cuna__glosa">${t("hud.fisica.aoa")}</div>
            </div>
            <!--
              La curva de potencia, debajo de la cuña y en la misma tarjeta: las
              dos curvas en el SVG, que solo se reescriben cuando cambia lo que
              las mueve (la altura a tramos, el peso, los flaps, el tren), y el
              punto del avión en una pieza HTML que solo cambia de transform,
              por lo mismo que la cuña. Ver flight/curva-de-potencia.ts.
            -->
            <div class="curva" data-hud="curva" hidden>
              <div class="curva__dibujo" aria-hidden="true">
                <svg class="curva__lienzo" viewBox="0 0 150 64">
                  <path class="curva__ejes" d="M0.75 0 V63.25 H150" />
                  <line class="curva__marca" data-hud="curva-marca" x1="0" y1="0" x2="0" y2="64" />
                  <path class="curva__disponible" data-hud="curva-disponible" d="" />
                  <path class="curva__necesaria" data-hud="curva-necesaria" d="" />
                </svg>
                <div class="curva__punto" data-hud="curva-punto"></div>
              </div>
              <!-- Los números del eje, desde el peldaño de las cifras: el fondo y el rótulo de cabina. -->
              <div class="curva__eje" data-hud="curva-eje" hidden>
                <span class="curva__fondo-cifra" data-hud="curva-fondo-cifra"></span>
                <span class="curva__rotulo">IAS kt</span>
              </div>
              <div class="curva__glosa" data-hud="curva-glosa" hidden>
                <span class="curva__leyenda curva__leyenda--necesaria" data-hud="curva-glosa-necesaria"></span>
                <span class="curva__leyenda curva__leyenda--disponible" data-hud="curva-glosa-disponible" hidden>${t("hud.fisica.potencia.aFondo")}</span>
              </div>
            </div>
          </div>
        </div>
        <!--
          Y la pausa, que no existía en ninguna plataforma. Es lo primero que
          se busca cuando llaman a la puerta, y es el criterio 2.2.2 de WCAG:
          si algo se mueve, tiene que poder pararse.
        -->
        <!--
          **La pausa y el ⏩, en una fila que es suya.** El ⏩ va colgado a la
          derecha de la pausa, y colgado de la columna quedaba a la altura de lo
          primero de ella: de pasaje eso es la cámara, escondida pero en su
          sitio, y el ⏩ salía en diagonal, encima de la pausa —«aparece en un
          sitio un poco raro»—. Colgado de esta fila, va a su lado.
        -->
        <div class="hud__pausa">
        <button class="sonido" type="button" data-hud="pausa"
                aria-label="${t("hud.pausa")}">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="6.5" y="5" width="4" height="14" rx="1.4" />
            <rect x="13.5" y="5" width="4" height="14" rx="1.4" />
          </svg>
        </button>
        <!--
          **Y al lado de la pausa, el modo rápido**: las dos flechas de
          cualquier reproductor, que un niño de cuatro años ya conoce de los
          dibujos animados. Solo en la escena de pasaje, en el aire y antes de
          la llegada. Puesto, se enciende; y cuando el vuelo corre, las
          flechas corren. Y la primera vez que sale en un vuelo, Ara dice
          qué es en el primer rato largo sin nada, con el botón latiendo:
          sin explicar, «el botón no lo explica nadie». Ver «adelanto» en
          flight/motor-del-pasaje.ts.
        -->
        <button class="sonido adelantar" type="button" data-hud="adelantar"
                aria-label="${t("hud.adelantar")}" aria-pressed="false" hidden>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path class="adelantar__flecha" d="M3.5 6.2 L11.4 12 L3.5 17.8 Z" />
            <path class="adelantar__flecha" d="M12.1 6.2 L20 12 L12.1 17.8 Z" />
          </svg>
        </button>
        <!-- «Ya lo sé», al lado, mientras Ara explica el ⏩: desde la segunda vez. Ver ponerAdelantar. -->
        <span class="adelantar__ya-lo-se" hidden></span>
        <!--
          Y el de la flecha de casa, mientras la instructora explica cómo se
          vuelve desde lejos: en el hueco del ⏩, que solo sale de pasaje,
          donde nadie se pierde. Ver ponerYaLoSeDeVolver.
        -->
        <span class="volver__ya-lo-se" hidden></span>
        <!--
          Y el del tractor que devuelve a la raya, en el mismo hueco: la flecha
          de casa late en el aire y el tractor en tierra, nunca a la vez. Ver
          ponerYaLoSeDelTractor.
        -->
        <span class="tractor__ya-lo-se" hidden></span>
        </div>
        <!--
          El cartel del cinturón, el de verdad: el de la fila de arriba de un
          avión de pasaje. Se enciende solo —no se pilota— y solo en los aviones
          que llevan gente. Lo enciende «atenderAlCinturon», en game.ts.

          Es un dibujo y nada más, como en un avión de verdad: lo que enseña no
          es el pictograma, es **cuándo** se enciende.
        -->
        <div class="cinturon" data-hud="cinturon" hidden role="status">
          <svg viewBox="0 0 24 24" aria-hidden="true">${CINTURON}</svg>
        </div>
        <!--
          Y la luz de llamada de un pasajero, la azul de encima del asiento:
          solo en la vista de pasaje, que es desde donde se ve. Suena con su
          nota aguda y se apaga cuando la tripulación llega. La enciende
          «atenderAlPasaje», en game.ts. Ver audio/tonos-de-cabina.ts.
        -->
        <div class="cinturon llamada-de-pasaje" data-hud="llamada-de-pasaje" hidden role="status">
          <svg viewBox="0 0 24 24" aria-hidden="true">${LLAMADA_DE_PASAJE}</svg>
        </div>
      </div>
      <!--
        **Antes de volar**: la vuelta al avión y el tiempo de hoy. Solo en el
        puesto y con el motor parado, que es cuando se hacen las dos cosas de
        verdad; al arrancar se van. Al lado de la pausa y no en la barra, por
        lo mismo que la pausa: actúan sobre este vuelo. Ver
        flight/vuelta-al-avion.ts y flight/parte-de-salida.ts.
      -->
      <div class="antes" data-hud="antes" hidden>
        <button class="sonido antes__boton" type="button" data-hud="antes-vuelta"
                aria-label="${t("vuelta.abrir")}">${ICONO_VUELTA}</button>
        <button class="sonido antes__boton" type="button" data-hud="antes-tiempo"
                aria-label="${t("parte.abrir")}">${ICONO_PARTE}</button>
      </div>
      <div class="hud__arriba">
        <div class="tarjeta insignia" data-hud="badge"></div>
        <!--
          La manga del grado y la hoja de la instructora, con un visto por
          cada parte del vuelo bien hecha, apareciendo de uno en uno.

          Van al lado de la insignia porque es donde se lleva una manga: a la
          vista, sin ocupar sitio. Y **no hay huecos**: lo que todavía no se
          ha ganado no se enseña vacío ni tachado. Una fila vacía es un
          reproche y un visto que aparece es un premio, y a los cuatro años
          esa diferencia es toda la diferencia. Ver ui/hoja.ts.
        -->
        <div class="galones" data-hud="galones" hidden></div>
        <!--
          El contador de fotogramas, oculto salvo con fps=1 en la dirección.

          No es un adorno de programador: existe porque «va como una tortuga»
          y «no avanza en proporción a su velocidad» se dijeron cinco veces y
          las cinco tuve que pedir datos en vez de darlos. Un juego que se
          siente lento puede tener el reloj mal —ya pasó, tres veces— o
          simplemente ir a diez fotogramas por segundo, y esas dos cosas se
          arreglan en sitios opuestos. Con el número delante no hay que
          adivinar cuál de las dos es.
        -->
        <div class="tarjeta insignia" data-hud="fps" hidden></div>
        <!--
          Progreso de la misión, en puntos. Sin cifras ni fracciones: se ve
          cuántos faltan de un vistazo, y funciona igual con cinco años que
          con cuarenta.
        -->
        <div class="progreso" data-hud="progress" hidden></div>
        <!--
          La carga frágil, dibujada: entera, golpeada o rota, y celebrando
          una toma suave. Sin cifras: lo que se ve es la cosa. Ver
          missions/carga.ts.
        -->
        <div class="carga" data-hud="carga" hidden></div>
        <!--
          La lámpara de señales de la torre.

          Verde autoriza, rojo manda parar. **No es un apaño para quien no
          lee**: es la lámpara de verdad, la que usa una torre para hablar con
          un avión sin radio, y está en el Anexo 2 de OACI desde siempre. Un
          niño de cuatro años entiende un semáforo, y resulta que un semáforo es
          exactamente lo que hay ahí arriba.

          Lleva texto alternativo porque un color solo no es información: quien
          no distinga el rojo del verde tiene que poder saber si puede entrar.
        -->
        <div class="torre" data-hud="torre" hidden role="status">
          <span class="torre__luz" data-hud="torre-luz"></span>
          <!--
            **Y a quién va la luz: a vos.** La lámpara solo se enciende para
            tu avión, pero la tarjeta no lo decía y la radio le habla a todos:
            «¿cómo sé que soy yo?». Tu avión dibujado y tu matrícula en su
            placa —la misma que va en el cuadro— dicen que esto es tuyo, en
            los cuatro peldaños: la placa es una forma que se reconoce antes
            de saber leerla, como el OACI del destino.
          -->
          <!--
            **Y los que salen antes que vos**, dibujados delante del tuyo: uno
            por avión de la fila. «Hay dos aviones por salir, bien, pero
            tardan un montón y el radar no lo está diciendo»: en tierra el TCAS
            no pinta a nadie, así que la fila la cuenta la torre, y la tarjeta
            la dibuja para quien no lee.
          -->
          <span class="torre__fila" data-hud="torre-fila" hidden></span>
          <span class="torre__quien">${TU_AVION}<span class="placa-matricula">${this.miMatricula}</span></span>
          <span class="torre__texto" data-hud="torre-texto"></span>
        </div>
        <!--
          **El compensador de profundidad**, que es el mando que faltaba.

          Contado jugando: «las flechas no tienen stops, o subo o bajo, y eso
          impide mantener el avión estable». El cabeceo es un muelle y vuelve
          al centro; el compensador se queda donde lo dejes, y es lo que
          permite volar nivelado sin tener una tecla apretada.

          El rótulo va en inglés y no se traduce, como IAS o ALT: es lo que
          pone en la cabina. Lo que se lee sin palabras es la aguja: arriba,
          el morro se queda arriba. Ver flight/model.ts, ControlInputs.trim.

          Y lo que se lee se aparta de él como de un instrumento abierto
          (data-tocable, ver ui/reparto.ts): es la aguja que se mira volando,
          y a 900 × 600, en el aire, el subtítulo le pasaba por debajo y
          perdía el principio de la frase.
        -->
        <div class="trim" data-hud="trim" data-tocable hidden role="status">
          <span class="trim__rotulo">TRIM</span>
          <span class="trim__via">
            <!--
              La franja de despegue, en tierra antes de correr: donde va la
              aguja para despegar. Ver setTrim y flight/compensador-de-despegue.ts.
            -->
            <span class="trim__franja" data-hud="trim-franja" hidden></span>
            <span class="trim__marca" data-hud="trim-marca"></span>
          </span>
          <!--
            Y la flecha del paso: sale un momento con cada toque corto, hacia
            donde se ha movido. Es lo que dice sin leer que el toque ha hecho
            algo, porque un paso pequeño en la aguja apenas se ve. Ver
            pasoDelCompensador.
          -->
          <svg class="trim__paso" viewBox="0 0 12 8" aria-hidden="true">
            <path d="M1 7 L6 1 L11 7" />
          </svg>
        </div>
        <!--
          Y el interruptor, que es lo que tiene un comandante de verdad.

          Pedido tal cual: «es una decisión del piloto mandar a ponerlo
          (turbulencia, inicio de aproximación, etc.)». Se enciende y se apaga
          solo cuando el vuelo lo pide; esto es para cuando lo pide quien
          vuela, que es lo que pasa en cualquier avión con gente detrás.

          Solo en los aviones con pasaje, como el cartel: una avioneta de
          escuela no tiene a quién avisar. Ver flight/cinturon.ts.
        -->
        <!--
          **El piloto automático.**

          Va junto al cinturón porque son la misma clase de cosa: mandos de la
          cabina que no pilotan el avión, lo gobiernan. Y va con dibujo y sin
          texto, como todo lo que tiene que entenderse a los cuatro años: un
          avión con una línea recta detrás.

          Lo que hace y lo que no está en flight/piloto-automatico.ts. En
          corto: mantiene el rumbo y la altura que llevabas al apretarlo, y se
          suelta en cuanto tocás los mandos.
        -->
        <button class="sonido piloto-auto" type="button"
                data-hud="piloto-auto" aria-pressed="false" hidden
                aria-label="${t("hud.pilotoAutomatico")}">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 18h18" fill="none" stroke="currentColor"
                  stroke-width="2" stroke-linecap="round" />
            <path d="M12 4 13.4 11 21 12.6v1.6l-7.6-1.2L12 20l-1.4-6.2L3 14.2v-1.6L10.6 11Z"
                  fill="currentColor" />
          </svg>
        </button>
        <button class="sonido cinturon-mando" type="button"
                data-hud="cinturon-mando" aria-pressed="false" hidden
                aria-label="${t("hud.mandarCinturon")}">
          <svg viewBox="0 0 24 24" aria-hidden="true">${CINTURON}</svg>
        </button>
        <!--
          **Y la baliza**, la luz roja que destella: el interruptor que en un reactor va en
          el panel del techo, que aquí no hay, y que se enciende antes de arrancar o de que
          te saquen empujado. Va con los mandos que gobiernan el avión sin pilotarlo, y con
          el mismo dibujo que la tarjeta que la pide en el puesto. En todos los aviones,
          que todos la llevan. Ver flight/baliza.ts.
        -->
        <button class="sonido baliza-mando" type="button"
                data-hud="baliza-mando" aria-pressed="false"
                aria-label="${t("hud.baliza")}">${DIBUJOS.baliza}</button>
        <!--
          La radio: lo que se acaba de oír decir a otro avión.

          Va aparte de todo lo demás y en pequeño **porque no es una
          instrucción**: nadie tiene que hacer nada con esto. Es el gemelo en
          pantalla de una voz —cada aviso hablado tiene el suyo, ver
          audio/voz.ts— y está por quien no oye o juega en silencio, que si no
          se perdería entero que hay alguien más ahí fuera.
        -->
        <div class="radio" data-hud="radio" hidden role="status"></div>
        <!--
          Botón de sonido. Es un botón de verdad y no un adorno: se pulsa con
          el dedo, se enfoca con el tabulador y dice su estado. Existe porque
          la tecla V silenciaba sin dejar rastro en pantalla, y un estado
          invisible no es un estado: es un fallo esperando.
        -->
        <!--
          **Y al lado, el volumen fino, a mano.** «Un control de volumen en
          el juego, abajo, porque tengo música de fondo y a la vez el juego.»
          El altavoz sigue siendo el gesto de los pequeños —un toque calla,
          otro devuelve—, y el deslizador es para dejar el juego por debajo
          de la música sin perderlo. Van juntos porque son dos mandos sobre
          una cosa: ver audio/volumen.ts.

          Abajo a la izquierda en el portátil y en la tablet; en el teléfono
          apaisado, arriba, en la fila de lo que el vuelo enciende y al lado
          de los cuatro puntos: abajo están los pulgares. **Fuera de esa
          caja y no dentro**, que es donde vivió: en un aula el altavoz para
          quitar el sonido tiene que estar siempre a la vista, y el
          deslizador con él (oksigenia-hq, «la voz empieza baja»). Ver
          .volumen en la hoja.
        -->
        <div class="volumen">
          <div class="volumen__capsula" data-hud="volumen-caja" data-tocable>
            <button class="sonido" type="button" data-hud="sound" aria-pressed="false"></button>
            <span class="volumen__carril">
              <input class="volumen__mando" type="range" min="0" max="1" step="0.01"
                     value="0.5" data-hud="volumen"
                     aria-label="${t("hud.volumen")}" />
            </span>
          </div>
        </div>
        <!--
          **Lo que no es volar, en una caja que en el teléfono se recoge.**

          En la tablet y el portátil la caja no existe —\`display: contents\`,
          sus botones siguen en la barra como siempre—. En un teléfono
          apaisado eran nueve botones redondos que partían la barra en dos
          pisos y se metían encima del mundo: «botones invasivos». Ahí se
          recogen detrás de uno solo, el de los cuatro puntos, y se abren
          encima del vuelo al tocarlo. Ver la regla del teléfono en la hoja.
        -->
        <div class="hud__menu" id="hud-menu" data-hud="menu-caja">
        <!--
          La pantalla completa, que solo sale en ese menú y solo donde el
          navegador la deja pedir. Ver ui/pantalla-completa.ts.
        -->
        <button class="sonido pantalla-completa" type="button"
                data-hud="pantalla-completa" aria-pressed="false" hidden
                aria-label="${t("hud.pantallaCompleta")}">${PANTALLA_COMPLETA}</button>
        <!--
          Y la fila de paneles: mandos, plano, tiempo, ala, créditos y
          cuaderno. No están escritos aquí uno a uno a propósito — salen de
          «paneles.ts», que es la única lista. Antes eran seis sitios, y dos
          de ellos se quedaron sin banco de accesibilidad porque el banco
          tenía su propia copia de la lista. Ver #70.
        -->
        ${botonesDeLosPaneles()}
        <!--
          **La tarjeta del avión**, con su botón. Se abre también tocando el
          retrato o la matrícula del cuadro, pero la matrícula en una tablet
          mide doce píxeles de alto, el retrato solo lo llevan las avionetas y
          el cuadro del teléfono no lleva ninguno de los dos. Un mando que no
          se encuentra no existe. Ver ui/tarjeta-del-avion.ts.
        -->
        <button class="sonido tarjeta-avion-boton" type="button" data-tarjeta-avion=""
                aria-label="${t("tarjeta.abrir")}">
          <svg viewBox="0 0 24 24" aria-hidden="true">${
            forma
              ? helicopteroDeLaTarjeta(forma)
              : `
            <path d="M12 7.2 l1 3.2 4.4 1.6 v1.2 l-4.4-.8 -.4 2.8 1.4 1 v.9 l-2-.5 -2 .5 v-.9
                     l1.4-1 -.4-2.8 -4.4.8 v-1.2 l4.4-1.6 Z" fill="currentColor" />
            <path d="M4.2 9.4 A8.6 8.6 0 0 1 19.6 8 M19.8 14.6 A8.6 8.6 0 0 1 4.4 16"
                  fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />`
          }</svg>
        </button>
        <!--
          Y la puerta de vuelta al hangar. Un hangar al que solo se entra al
          arrancar es un hangar con la puerta tapiada: quien quiera cambiar de
          aeropuerto tendría que saber recargar la página.
        -->
        <button class="sonido" type="button" data-hud="hangar"
                aria-label="${t("hangar.volver")}">${HANGAR}</button>
        </div>
        <!--
          Y el botón que la abre, que solo existe en el teléfono. Cuatro
          puntos en cuadro: los botones redondos que hay dentro, dibujados.
        -->
        <button class="sonido hud__menu-boton" type="button" data-hud="menu"
                aria-expanded="false" aria-controls="hud-menu"
                aria-label="${t("hud.menu")}">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="7.5" cy="7.5" r="2.6" /><circle cx="16.5" cy="7.5" r="2.6" />
            <circle cx="7.5" cy="16.5" r="2.6" /><circle cx="16.5" cy="16.5" r="2.6" />
          </svg>
        </button>
      </div>
      <div class="hud__izquierda">
        ${numbers ? gauge("speed", INSTRUMENTS.speed, t("hud.speed"), this.units.speedLabel()) : ""}
        ${numbers ? gauge("vspeed", INSTRUMENTS.vspeed, t("hud.vspeed"), this.units.vspeedLabel()) : ""}
      </div>
      <div class="hud__derecha">
        ${numbers ? gauge("altitude", INSTRUMENTS.altitude, t("hud.altitude"), this.units.altitudeLabel()) : ""}
        ${numbers ? gauge("heading", INSTRUMENTS.heading, t("hud.heading"), "°") : ""}
        <!--
          En el helicóptero, lo que se mira para volarlo: las vueltas del rotor
          y el par de los motores, en tanto por ciento y con su rótulo de
          cabina. Ver ponerRotor.
        -->
        ${
          // El de agujas, en las unidades de sus relojes: rpm y psi, como su
          // doble tacómetro y su torquímetro. Ver `ui/relojes-del-rotor.ts`.
          this.ficha.helicoptero?.relojes
            ? gauge("rotor", "ROTOR", t("hud.rotor"), "RPM") + gauge("par", "TORQUE", t("hud.parDelMotor"), "PSI")
            : this.ficha.helicoptero
              ? gauge("rotor", "NR", t("hud.rotor"), "%") + gauge("par", "TQ", t("hud.par"), "%")
              : ""
        }
        <!--
          El motor lleva sus dos teclas dibujadas al lado, y no una sola en
          el tutor cuando toca. Un mando que solo enseña la mitad de su
          pareja no se puede deducir: se veía «baja el motor» y no había
          manera de saber con qué se sube.
        -->
        <div class="tarjeta medidor motor" data-tocable>
          ${gauges ? `<span class="medidor__etiqueta">${helicoptero ? "COLL" : INSTRUMENTS.throttle}</span>` : ""}
          <!--
            Y son botones de verdad, no dibujos. Estaban ahí para enseñar qué
            tecla usar y alguien intentó pulsarlos con el ratón, que es lo
            más razonable del mundo: si algo tiene forma de botón, se pulsa.
            Sirven igual con el dedo en una tablet.
          -->
          <!--
            En los peldaños con dibujos, los botones llevan **el motor con
            su flecha**: arriba para más motor, abajo para menos. El motor
            es el de este avión —hélice o reactor—; ver fan en
            pictogramas.ts. Y en el helicóptero, el colectivo: el helicóptero
            de perfil, que sube o baja.

            Llevaron la misma hélice en dos tamaños, y no valía: una hélice de
            cuatro palas de frente es una cruz, y en pantalla los dos botones
            se leían como dos ` +
      `. «Quiere que suba, pero no me deja meter gas
            ¿cómo subo?» — estaba apretando el de bajar.

            Llevaron un día la tortuga y el pájaro, y fue un error de bulto:
            esos dos son los extremos del velocímetro, no del gas. En pantalla
            quedaban dos escalas con los mismos dibujos midiendo cosas
            distintas, y en cuanto discrepaban —que es siempre, porque el motor
            manda y la velocidad obedece con retraso— parecía que una de las
            dos mentía.
          -->
          <div class="motor__fila">
            <button class="motor__tecla" type="button" data-hud="throttle-down"
                    data-objetivo="extendido"
                    aria-label="${t(helicoptero ? "hud.colectivoAbajo" : "hud.throttleDown")}">${pictos ? motorMenos(motor, forma) : "−"}</button>
            <!--
              Y la marca del gas que **sostiene el nivel**, en el peldaño donde
              eso existe. Ver ponerGasDeNivel.
            -->
            <div class="motor__pista"><div class="motor__relleno" data-hud="throttle"></div><span class="motor__nivel" data-hud="gas-nivel" data-nombra="motor" hidden></span></div>
            <button class="motor__tecla" type="button" data-hud="throttle-up" data-objetivo="extendido"
                    aria-label="${t(helicoptero ? "hud.colectivoArriba" : "hud.throttleUp")}">${pictos ? motorMas(motor, forma) : "+"}</button>
          </div>
          <!--
            **Quién lleva el gas**, cuando no lo lleva quien vuela: el avión
            —sus gases automáticos, con el dibujo del botón del automático— o
            la instructora en la final de Guyrami —una mano—. Sin esto la
            palanca se mueve sola y no se sabe por qué. En la pantalla de los
            de línea lo dice además el FMA; aquí lo dice el dibujo, que se lee
            sin saber leer. Ver ponerQuienLlevaElGas.
          -->
          <span class="motor__quien" data-hud="gas-quien" role="img" hidden>
            <svg class="motor__quien-avion" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 18h18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
              <path d="M12 4 13.4 11 21 12.6v1.6l-7.6-1.2L12 20l-1.4-6.2L3 14.2v-1.6L10.6 11Z" fill="currentColor" />
            </svg>
            <span class="motor__quien-ayuda" aria-hidden="true">${DIBUJOS.mano}</span>
          </span>
          ${gauges ? `<span class="medidor__glosa">${t(helicoptero ? "hud.colectivo" : "hud.throttle")}</span>` : ""}
          <!--
            Y la reversa, encima del gas y solo cuando no está recogida.

            Va aquí y no con el freno porque **no es un freno**: es el motor
            empujando al revés, y en la cabina se maneja con el mando de
            potencia. Un avión que la lleva metida y no lo dice es un avión que
            miente sobre lo que están haciendo sus motores.
          -->
          <span class="motor__reversa" data-hud="reversa" hidden>REV</span>
        </div>
        <!--
          El freno. Sale solo cuando se está en el suelo, porque en el aire
          no sirve de nada y ocuparía sitio; y sale **con su tecla dibujada**,
          igual que el motor. Estaba conectado desde el principio y nadie lo
          encontraba: se aterrizaba y el avión rodaba hasta el fin del mundo.
          Un mando que no se anuncia no existe.
        -->
        <!--
          Y para quien no lee, el freno no es una tecla dibujada: es un botón
          rojo grande con una mano. Se toca, y funciona igual con el dedo que
          con el teclado. Un rótulo que pone «espacio» no sirve de nada a los
          cuatro años ni en una tablet.
        -->
        <button class="freno freno--boton" type="button" data-hud="brakes-touch" hidden
                aria-label="${t("hud.brakes")}">
          <!--
            **El avión y la barra donde se para** — el mismo dibujo que la
            tarjeta que pide frenar.

            Aquí hubo una mano, y la mano estaba mal: es «alto», y el alto lo
            dice el señalero y lo dice la tarjeta de parar. «El freno no se
            entiende con una mano que se usa también para el despegue antes de
            V1 y durante toda la fase de rodaje.» Se le puso una rueda debajo
            para desambiguar y tampoco: «le pones un circulito pequeño debajo
            pensando que eso deja claro el mensaje, pero no se trata de eso».

            Y no se trataba de eso. Lo que hace que un botón se entienda sin
            leer no es afinar su símbolo: es que sea **el mismo dibujo** que
            aparece cuando el juego te pide esa acción. La tarjeta dice «frená»
            con el avión y una barra gorda delante; el botón que frena lleva
            eso mismo. Se ve una vez en la pantalla, se busca en los mandos, y
            está. Ver el dibujo FRENO de ui/senal.ts.
          -->
          <svg viewBox="0 0 24 24" aria-hidden="true">${
            forma
              ? frenoDelHelicoptero(forma)
              : `
            <rect x="2.4" y="3.2" width="19.2" height="3" rx="1.5" />
            <path d="M2.6 16.6 L11.2 15.8 V9.6 a0.9 0.9 0 0 1 1.8 0 v6.2 l8.4 0.9 v2
                     l-8.4 0.9 v3 l2.1 1.2 v1 L12 24 L6.9 24.2 v-1 l2.1-1.2 v-3
                     l-6.4-0.9 Z"
                  transform="translate(0 -1.6)" />
          `
          }</svg>
        </button>
        <div class="tarjeta medidor freno" data-hud="brakes" data-tocable hidden>
          ${gauges ? `<span class="medidor__etiqueta">${INSTRUMENTS.brakes}</span>` : ""}
          <!--
            La tecla se rellena desde el mapa al actualizar, no aquí. Escrita
            a mano decía «espacio» mientras el teclado dibujado encendía la B:
            el mismo fallo que ya tuvo el tutor, y por el mismo motivo.
          -->
          <span class="motor__tecla motor__tecla--ancha" data-hud="brake-key" aria-hidden="true"></span>
          ${gauges ? `<span class="medidor__glosa">${t("hud.brakes")}</span>` : ""}
        </div>
        <!--
          **El tren y los flaps, que hasta hoy no se podían tocar.**

          Volando desde fuera había palanca, gases, timón y freno al alcance
          del dedo, y nada más: el tren y los flaps solo existían como tecla
          —la G y la F— y como botón dentro de la cabina. O sea que en una
          tablet no existían, porque ahí no hay teclado; y en la vista de
          fuera, que es en la que se juega, tampoco.

          Dicho jugando, con el tren metido y el dibujo todavía puesto: «si
          pulsé la G para meter el tren ¿por qué sigo viéndolo? ¿en qué parte
          del panel veo que se está poniendo o quitando?». Las dos preguntas
          tienen la misma respuesta y hasta hoy no estaba en ninguna parte.

          Llevan **el mismo dibujo que la tarjeta que los pide**, que es la
          regla que ya se aprendió con el freno: lo que hace que un botón se
          entienda sin leer no es afinar su símbolo, es que sea el dibujo que
          se acaba de ver en pantalla pidiendo esa acción. Ver DIBUJOS en
          ui/senal.ts.

          Y el del tren **dice en qué estado está**, que es la otra mitad de
          la pregunta: apagado con el tren dentro, parpadeando mientras se
          mueve —esos diez segundos son media lección del mando— y encendido
          cuando está fuera y trabado. Los mismos tres estados que las luces
          del cuadro, porque son la misma cosa mirada desde otro sitio. Y el
          de flaps, los mismos: también tardan, y un botón que no cambia al
          pulsarlo parece que no se ha pulsado.
        -->
        <button class="mando mando--tren" type="button" data-hud="tren-touch" hidden
                aria-label="${t("tecla.tren")}">${DIBUJOS.tren}</button>
        <!--
          **Y la palanca de los aerofrenos, en tierra y en el aire.**

          Solo existía volando, y al tocar desaparecía: «¿cómo que solo se ve
          en el aire? ¿Pero no es que los aerofrenos sirven para tierra al
          frenar?». Sirven: son los mismos paneles. El botón es la palanca de
          tres posiciones —recogida, armada y fuera— y lleva el dibujo de la
          posición en que está: el panel tumbado, el panel con la flecha de que
          va a subir solo, y el panel de pie. Ver
          flight/palanca-de-aerofrenos.ts.

          Va **a la izquierda de la de flaps**, en la misma fila donde cabe,
          que es donde está en el pedestal de un avión de línea: la palanca de
          aerofrenos a la izquierda y la de flaps a la derecha. Y en su rincón,
          el autofreno: tres rayas, una por punto del selector —LO, MED,
          MAX—, que se arma con su tecla o tocando la tarjeta de la lista antes
          de aterrizar.
        -->
        <button class="mando mando--aerofrenos" type="button" data-hud="aerofrenos-touch" hidden
                aria-label="${t("tecla.aerofrenos")}"><span class="mando__dibujo"
                data-hud="aerofrenos-dibujo">${DIBUJOS["aerofrenos-recogidos"]}</span><span
                class="mando__autofreno" data-hud="autofreno-rayas" data-modo="off" hidden
                aria-label="${t("tecla.autofreno")}"><i></i><i></i><i></i></span></button>
        <button class="mando mando--flaps" type="button" data-hud="flaps-touch" hidden
                aria-label="${t("tecla.flaps")}">${DIBUJOS.flaps}</button>

        ${
          numbers
            ? `<div class="tarjeta horizonte">
          <div class="horizonte__cielo" data-hud="horizon"></div>
          <div class="horizonte__cruz"></div>
        </div>`
            : ""
        }
        <!--
          **Y la tarjeta se toca para cambiar de destino.**

          Es un botón y no un adorno porque en una tablet no hay tecla J, y
          porque el sitio donde se pregunta «¿a dónde voy?» es el mismo donde
          se contesta «a otro». Donde hay un solo destino no hace nada, que es
          mejor que desaparecer: un mando que va y viene no se aprende.
        -->
        <button class="tarjeta casa" type="button" data-hud="home"
                aria-label="${t("tecla.destino")}">
          <!--
            **Y a cuál se va, también para quien no lee.**

            En Guyrami la tarjeta era una flecha y nada más: apuntaba a un
            sitio sin decir cuál. Después llevó el plano del aeródromo en
            miniatura, y a ese tamaño una pista es una raya blanca y todas
            las rayas son iguales: «¿y esto ayuda a entender a qué aeropuerto
            voy?». No ayudaba.

            Lo que va es **su indicativo OACI en una placa**, la misma que
            lleva la ficha del destino en el hangar. Cuatro letras son una
            forma que se reconoce antes de saber leerla —SGAS no se parece a
            GCXO—, se aprende sin estudiarla, y es exactamente lo que pone en
            la carta y en el aeropuerto de verdad. Donde se lee, además, el
            nombre debajo.
          -->
          <span class="casa__fila">
            <span class="casa__aguja" data-hud="home-arrow" aria-hidden="true">➤</span>
            <!--
              **Y la vuelta al campo, cuando no hay otro sitio.** Se enseña en
              lugar de la flecha al tocar la tarjeta sin otro destino: el
              circuito alrededor de la pista, el mismo dibujo de la ficha de
              «Vuelta al campo» del hangar. Ver \`soloVueltaAlCampo\`.
            -->
            <svg class="casa__circuito" viewBox="0 0 100 60" aria-hidden="true">
              <path class="circuito__pista" d="M34 51H66" />
              <rect x="14" y="9" width="72" height="42" rx="18" />
              <path class="circuito__flecha" d="M50 3 l8 6 l-8 6 z" />
            </svg>
            <!-- El indicativo, al lado de la flecha y no en una línea más: con
                 un nombre largo, esa línea echaba la tarjeta fuera de la
                 pantalla en una tablet táctil. Lo midió verificar-carteles. -->
            <span class="casa__oaci${gauges ? "" : " casa__oaci--placa"}" data-hud="home-oaci" hidden></span>
            <!--
              **Y el viento, dibujado.** La manga vista desde arriba con el
              morro hacia arriba: la boca mira de donde viene y cuánto se
              infla dice la fuerza. En los cuatro peldaños, porque es un
              dibujo; la cifra sigue en la pantalla de navegación. Ver
              ui/manga-de-viento.ts.
            -->
            <span class="casa__viento" data-hud="viento" aria-hidden="true"></span>
          </span>
          ${gauges ? '<span class="casa__distancia" data-hud="home-distance">0</span>' : ""}
          ${gauges ? `<span class="medidor__glosa" data-hud="home-gloss">${t("hud.home")}</span>` : ""}
          <!--
            **El trayecto: cuánto se ha volado y cuánto queda.**

            Pedido jugando: «tampoco veo la distancia del vuelo», «cuando estoy
            volando no tengo manera de saber el tiempo estimado de llegada».
            Para quien no lee, una barra que se llena con el avioncito
            avanzando de la salida al destino, que se entiende a los cuatro
            años sin una cifra; y desde el peldaño que lee números, lo que
            falta en millas y en minutos, y arriba la hora de llegada como la
            da una cabina, en la línea de debajo del punto. Ver ponerTrayecto.
          -->
          <span class="casa__trayecto" data-hud="trayecto" hidden aria-hidden="true">
            <span class="casa__barra"><span class="casa__lleno" data-hud="trayecto-lleno"></span><span class="casa__avioncito" data-hud="trayecto-avion"></span></span>
          </span>
        </button>
      </div>
      <!--
        **La esquina de lo que el juego te enseña.**

        Los pictogramas y la tarjeta de aviso van juntos y en un solo
        contenedor, apilados por el navegador. Estaban cada uno por su lado,
        colocados con una medida que publicaba el HUD, y esa medida se toma
        una vez: en cuanto el bloque de pictogramas cambió de forma, la
        tarjeta se quedó encima de ellos. Dos cajas que tienen que ir una
        debajo de otra no se miden, se meten en la misma caja.

        Y en la esquina y no en medio porque el centro de la pantalla es del
        mundo: es donde se busca la pista de lejos y donde se mira adónde vas
        al despegar. Ver .rincon y .pictos en style.css.
      -->
      <div class="rincon">
      ${pictos ? Pictogramas.markup(motor, forma) : ""}
      <!--
        La señal del vuelo: qué toca hacer ahora, dibujado. Va en **todos** los
        peldaños y no solo en los que llevan texto — hay quien juega en
        silencio, hay quien tiene la pestaña muteada y hay quien no oye. Un
        juego que solo se puede seguir con sonido excluye por diseño.
      -->
      ${Senal.markup()}
      <!--
        Y debajo, el cronómetro de la estima: el rumbo y el reloj que cuenta
        hacia atrás, en la misma caja para que se apile con la tarjeta. Solo
        sale en «Rumbo y reloj». Ver ui/cronometro.ts.
      -->
      ${Cronometro.markup()}
      </div>
      ${Mapa.markup()}
      ${PanelDelTiempo.markup()}
      <div class="vineta" data-hud="vignette"></div>
      <!--
        **Y de pie, que se gire.**

        Con el dedo y la pantalla de pie no cabe un avión: la palanca, el
        motor, el timón, el cuadro y la columna de mandos piden una pantalla
        apaisada, y en cuatrocientos píxeles de ancho la barra de botones se
        parte en cuatro filas y los mandos caen fuera. Así que se pide girarla,
        como lo pide cualquier juego de esto: con el dibujo de un teléfono
        dando el cuarto de vuelta, que se entiende sin leer. La palabra
        acompaña. Solo sale con el dedo y de pie; ver la regla .gira de la hoja.
      -->
      <div class="gira" data-hud="gira" role="status">
        <svg class="gira__dibujo" viewBox="0 0 64 64" aria-hidden="true">
          <g class="gira__telefono">
            <rect x="22" y="10" width="20" height="36" rx="3.5" />
            <circle cx="32" cy="41" r="1.8" />
          </g>
          <path class="gira__flecha" d="M14 30 A18 18 0 0 1 30 12" />
          <path class="gira__punta" d="M26 8 L31 12 L26 16" />
        </svg>
        <span class="gira__texto">${t("hud.gira")}</span>
      </div>
      ${Tutor.markup()}
      <div class="hud__abajo">
        <!--
          **La firma de la fotografía, y no es un adorno.**
          La atribución de las teselas fotorrealistas es la condición de uso y
          **cambia con cada tesela**: quien fotografió esa ciudad tiene derecho
          a que se diga mientras se está viendo, no en un fichero del
          repositorio. CREDITOS.md llevaba meses afirmando que esto «se pinta
          siempre en pantalla» y no lo pintaba nadie. Va abajo del todo, en
          pequeño y sin papel de lector de pantalla, porque no es una
          instrucción para quien juega: es una obligación nuestra.
        -->
        <div class="atribucion" data-hud="atribucion" hidden></div>
        <!--
          Aquí sí: el aviso es assertive porque interrumpe (pérdida, suelo)
          y el mensaje efímero es polite porque puede esperar. Son las dos
          únicas cosas del HUD que un lector de pantalla debe leer.
        -->
        <div class="aviso-hud" role="alert" aria-live="assertive" data-hud="warning">
          <span class="aviso-hud__flecha" data-hud="warning-arrow" aria-hidden="true"></span>
          <span data-hud="warning-text"></span>
        </div>
        <div class="tarjeta insignia" aria-live="polite" data-hud="hint" style="margin-top:8px"></div>
        <!--
          El cuadro de mandos va aquí y no flotando aparte: compartiendo la
          franja de abajo se apila con el aviso en vez de taparlo, que es lo
          que pasaba. Un panel bonito que esconde un «terrain, pull up» es
          peor que no tener panel.
        -->
        ${
          panel
            ? `<div class="cuadro" data-hud="cuadro">
                 <!--
                   **El tirador para bajar el cuadro.**

                   Pedido jugando: «un botón para bajarlo o volver a
                   mostrarlo». Y tiene su motivo de verdad además del sitio en
                   pantalla: lo que se mira por la ventana es el instrumento
                   más importante que hay, y en un juego que enseña a mirar
                   fuera tiene que poder quitarse lo de dentro.

                   Es un tirador y no un aspa: se agarra por arriba y baja,
                   como la persiana que es. Sin texto, que aquí no se sabe
                   leer — la flecha dice a dónde va.
                 -->
                 <button class="sonido cuadro__tirador" type="button"
                         data-hud="cuadro-tirador" data-objetivo="extendido"
                         aria-pressed="false"
                         aria-label="${t("hud.bajarCuadro")}">
                   <!--
                     Y en el teléfono, donde nace recogido, una esfera al
                     lado de la flecha: el asa sola es una raya con un
                     «^», y lo que hay que saber es que ahí debajo están
                     los relojes. Fuera del teléfono no se enseña.
                   -->
                   <svg class="cuadro__esfera" viewBox="0 0 24 24" aria-hidden="true">
                     <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor"
                             stroke-width="2.2" />
                     <path d="M12 12 16.6 7.4" fill="none" stroke="currentColor"
                           stroke-width="2.4" stroke-linecap="round" />
                     <circle cx="12" cy="12" r="1.8" fill="currentColor" />
                   </svg>
                   <svg viewBox="0 0 24 24" aria-hidden="true">
                     <path d="M6 9.5 12 15l6-5.5" fill="none"
                           stroke="currentColor" stroke-width="2.4"
                           stroke-linecap="round" stroke-linejoin="round" />
                   </svg>
                 </button>
                 ${this.tablero.markup(this.ficha, peldano)}
                 ${this.cuadroTel.markup(this.ficha, peldano)}
               </div>`
            : ""
        }
      </div>
      <!--
        El final del vuelo.

        Va dentro del HUD y no en una pantalla aparte porque no es un menú: es
        el último cuadro de lo que acabás de hacer, y lo que enseña es **la
        hoja de la instructora con lo que hiciste bien**, al lado de la manga
        de tu grado. Sin cifras, sin «dos de seis» y sin filas vacías ni
        tachadas. Ver flight/reconocimiento.ts y ui/hoja.ts.
      -->
      <!--
        V1, en grande y tenue.

        Ocupa media pantalla y no tapa nada porque no tiene fondo ni recoge
        clics: es un destello, como el de un aro cruzado. Fuera de la carrera
        de despegue no existe.
      -->
      <div class="v1" data-hud="v1" aria-hidden="true">V1</div>
      <div class="fin" data-hud="fin" hidden>
        <div class="fin__panel">
          <!--
            La traza del vuelo sobre el plano del aeródromo, que se dibuja
            sola en poco más de un segundo. Es lo primero que se mira porque
            es lo único de esta pantalla que cuenta **este** vuelo y no otro:
            a los cuatro años eso se reconoce como «lo que acabo de hacer».
          -->
          <div class="fin__plano" data-hud="fin-plano" hidden></div>
          <div class="fin__manga" data-hud="fin-manga"></div>
          <p class="fin__frase" data-hud="fin-frase"></p>
          <!--
            Y las horas voladas, en avioncitos. La hoja dice qué tal salió
            este vuelo y se guarda en la bitácora; esto dice cuánto llevas, que
            es lo que hace volver mañana. Ver ui/reloj.ts.
          -->
          <div class="fin__reloj" data-hud="fin-reloj"></div>
          <!--
            Y la salida, que la primera versión no tenía: «vale, pero habrá
            que salir de aquí». La flecha que vuelve a empezar se entiende sin
            leer; el texto solo aparece donde ya se lee.
          -->
          <div class="fin__botones">
          <button type="button" class="fin__otra" data-hud="fin-otra">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5 a7 7 0 1 0 6.6 4.7" fill="none" stroke="currentColor"
                    stroke-width="2.6" stroke-linecap="round" />
              <path d="M11.2 1.6 L17 5 L11.2 8.4 Z" />
            </svg>
            <span data-hud="fin-otra-texto"></span>
          </button>
          <!--
            Y la puerta de al lado: volver al hangar a elegir otra cosa.
            Pequeña y al lado de la grande, porque lo que uno quiere hacer
            justo ahí es volver a volar; pero si lo que quiere es cambiar de
            sitio, hasta hoy había que recargar la página.
          -->
          <button type="button" class="fin__hangar" data-hud="fin-hangar"
                  aria-label="${t("hangar.volver")}">${HANGAR}</button>
          <!--
            Y el vuelo siguiente, si desde aquí sale una ruta para este avión:
            el país con la raya de aquí a allí y el avión que sigue. Se toca
            entero —el mapa también— y lleva al puesto de aquí, con ese
            destino. Una invitación: sin cuenta atrás y sin nada que se pierda
            por no tocarla. Ver flight/siguiente-vuelo.ts.
          -->
          <div class="fin__seguir" data-hud="fin-seguir" hidden>
            <span class="fin__seguir-mapa" data-hud="fin-seguir-mapa" aria-hidden="true"></span>
            <button type="button" class="fin__seguir-boton" data-hud="fin-seguir-boton">
              ${SEGUIR}<span data-hud="fin-seguir-texto"></span>
            </button>
          </div>
          </div>
        </div>
      </div>
    `;
    this.bajarALaPizarra();

    // Los instrumentos que este peldaño no enseña sencillamente no están en
    // el DOM, así que la actualización tiene que tolerar su ausencia.
    this.speed = optional(this.root, "speed");
    this.rotorNr = optional(this.root, "rotor");
    this.rotorTq = optional(this.root, "par");
    this.tarjetaVelocidad = optional(this.root, "tarjeta-speed");
    this.fps = optional(this.root, "fps");
    if (this.fps) this.fps.hidden = !this.conFps;
    this.altitude = optional(this.root, "altitude");
    this.heading = optional(this.root, "heading");
    this.torre = optional(this.root, "torre");
    this.atribucionCaja = optional(this.root, "atribucion");
    this.radioCaja = optional(this.root, "radio");
    this.vspeed = optional(this.root, "vspeed");
    this.throttleFill = pick(this.root, "throttle");
    this.reversaAviso = optional(this.root, "reversa");
    this.brakes = pick(this.root, "brakes");
    this.brakeKey = pick(this.root, "brake-key");
    this.brakesTouch = pick(this.root, "brakes-touch");
    this.brakesTouch.addEventListener("pointerdown", (e) => {
      this.dedoDelFreno = e.pointerId;
      this.setBraking(true);
    });
    /*
     * El tren y los flaps van **al soltar**, no al apretar, que es como
     * funciona cualquier botón: apretando se puede rectificar arrastrando el
     * dedo fuera. Es la misma regla que ya siguen los mandos de la cabina, y
     * la contraria que el freno — que es un pedal y se pisa. Ver
     * `pulsarMandoDeCabina` en `game.ts`.
     *
     * **Y con su propio dedo**, no con `click`: con el pulgar en la palanca,
     * el navegador no daba el clic al otro dedo y los flaps no bajaban. Ver
     * `ui/pulsar.ts`. Lo mismo todos los botones del vuelo.
     */
    this.trenTouch = pick(this.root, "tren-touch");
    this.flapsTouch = pick(this.root, "flaps-touch");
    this.aerofrenosTouch = pick(this.root, "aerofrenos-touch");
    this.aerofrenosDibujo = pick(this.root, "aerofrenos-dibujo");
    this.autofrenoRayas = pick(this.root, "autofreno-rayas");
    // El marcado es nuevo: lo pintado en él, también.
    this.palancaPintada = "";
    this.autofrenoPintado = "";
    for (const [boton, cual] of [
      [this.trenTouch, "tren"],
      [this.flapsTouch, "flaps"],
      [this.aerofrenosTouch, "aerofrenos"],
    ] as const) {
      alPulsar(boton, () => this.alTocarMando?.(cual));
    }
    // El «soltar» del freno y de los botones del motor se escucha en la
    // ventana: ver el constructor.

    this.throttleDown = pick(this.root, "throttle-down");
    this.throttleUp = pick(this.root, "throttle-up");
    for (const [boton, paso] of [
      [this.throttleDown, -1],
      [this.throttleUp, 1],
    ] as const) {
      boton.addEventListener("pointerdown", (e) => {
        this.dedoDelMotor = e.pointerId;
        this.throttleHandler?.(paso);
      });
      boton.addEventListener("pointerleave", (e) => {
        if (e.pointerId === this.dedoDelMotor) this.soltarElMotor();
      });
    }
    this.horizon = optional(this.root, "horizon");
    this.home = pick(this.root, "home");
    this.homeArrow = pick(this.root, "home-arrow");
    this.homeDistance = optional(this.root, "home-distance");
    this.homeGloss = optional(this.root, "home-gloss");
    this.homeOaci = optional(this.root, "home-oaci");
    this.mangaCaja = optional(this.root, "viento");
    this.mangaPuesta = "";
    this.trayecto = optional(this.root, "trayecto");
    this.trayectoLleno = optional(this.root, "trayecto-lleno");
    this.trayectoAvion = optional(this.root, "trayecto-avion");
    // La tarjeta es nueva, así que lo puesto en ella también.
    this.destinoPuesto = null;
    this.warning = pick(this.root, "warning");
    this.warningText = pick(this.root, "warning-text");
    this.warningArrow = pick(this.root, "warning-arrow");
    this.vignette = pick(this.root, "vignette");
    this.badge = pick(this.root, "badge");
    this.galones = pick(this.root, "galones");
    this.progress = pick(this.root, "progress");
    this.cargaEl = pick(this.root, "carga");
    this.sound = pick(this.root, "sound");
    alPulsar(this.sound, () => this.soundHandler?.());
    /*
     * El deslizador: mientras se arrastra, suena; al soltar, se guarda. Y sin
     * que el vuelo se entere de las flechas cuando tiene el foco: las mismas
     * teclas pilotan, y bajar el volumen no puede alabear el avión.
     */
    this.volumen = pick(this.root, "volumen") as HTMLInputElement;
    const alMover = (soltado: boolean) => () =>
      this.volumenHandler?.(Number(this.volumen!.value), soltado);
    this.volumen.addEventListener("input", alMover(false));
    this.volumen.addEventListener("change", alMover(true));
    this.volumen.addEventListener("keydown", (e) => e.stopPropagation());
    /*
     * Y soltado con el ratón o el dedo, suelta también el foco: si no, las
     * flechas del vuelo siguientes moverían el volumen y no el avión.
     */
    this.volumen.addEventListener("pointerup", () => this.volumen?.blur());
    alPulsar(pick(this.root, "camara"), () => this.camaraHandler?.());
    this.gafas = pick(this.root, "gafas");
    alPulsar(this.gafas, () => this.gafasHandler?.());
    this.fisica = pick(this.root, "fisica");
    alPulsar(this.fisica, () => this.fisicaHandler?.());
    this.cuna = pick(this.root, "cuna");
    this.cunaAbajo = pick(this.root, "cuna-abajo");
    this.cunaArriba = pick(this.root, "cuna-arriba");
    this.cunaAire = pick(this.root, "cuna-aire");
    this.cunaTexto = pick(this.root, "cuna-texto");
    this.cunaValor = pick(this.root, "cuna-valor");
    this.cunaPintada = { alpha: Number.NaN, color: "", grados: Number.NaN, texto: false, cuando: -Infinity };
    this.curva = pick(this.root, "curva");
    this.curvaNecesaria = pick(this.root, "curva-necesaria") as unknown as SVGPathElement;
    this.curvaDisponible = pick(this.root, "curva-disponible") as unknown as SVGPathElement;
    this.curvaMarca = pick(this.root, "curva-marca") as unknown as SVGLineElement;
    this.curvaPunto = pick(this.root, "curva-punto");
    this.curvaEje = pick(this.root, "curva-eje");
    this.curvaFondoCifra = pick(this.root, "curva-fondo-cifra");
    this.curvaGlosa = pick(this.root, "curva-glosa");
    this.curvaGlosaNecesaria = pick(this.root, "curva-glosa-necesaria");
    this.curvaGlosaDisponible = pick(this.root, "curva-glosa-disponible");
    this.curvaPintada = { x: Number.NaN, y: Number.NaN, peldano: "" };
    const cinturon = this.root.querySelector<HTMLElement>('[data-hud="cinturon-mando"]');
    if (cinturon) alPulsar(cinturon, () => this.cinturonHandler?.());
    const baliza = this.root.querySelector<HTMLElement>('[data-hud="baliza-mando"]');
    if (baliza) alPulsar(baliza, () => this.balizaHandler?.());
    const automatico = this.root.querySelector<HTMLElement>('[data-hud="piloto-auto"]');
    if (automatico) alPulsar(automatico, () => this.pilotoAutoHandler?.());
    alPulsar(this.home, () => this.destinoHandler?.());
    this.mision = pick(this.root, "mision-boton");
    alPulsar(this.mision, () => this.misionHandler?.());
    alPulsar(pick(this.root, "pausa"), () => this.pausaHandler?.());
    alPulsar(pick(this.root, "adelantar"), () => this.adelantarHandler?.());
    // «Ya lo sé» se pinta y se quita al vuelo: se escucha en su hueco, que no se va.
    this.root.querySelector(".adelantar__ya-lo-se")?.addEventListener("click", (ev) => {
      if ((ev.target as Element | null)?.closest('[data-hud="adelantar-ya-lo-se"]')) this.noExplicarElAdelantoHandler?.();
    });
    this.yaLoSeDelAdelanto = null;
    this.root.querySelector(".volver__ya-lo-se")?.addEventListener("click", (ev) => {
      if ((ev.target as Element | null)?.closest('[data-hud="volver-ya-lo-se"]')) this.noExplicarVolverHandler?.();
    });
    this.root.querySelector(".tractor__ya-lo-se")?.addEventListener("click", (ev) => {
      if ((ev.target as Element | null)?.closest('[data-hud="tractor-ya-lo-se"]')) this.noExplicarElTractorHandler?.();
    });
    this.yaLoSeDelTractor = null;
    // El marcado es nuevo: lo de la flecha de casa se vuelve a poner en el paso siguiente.
    this.yaLoSeDeVolver = null;
    this.casaLate = null;
    this.casaVuelve = null;
    alPulsar(pick(this.root, "keys"), () => this.keysHandler?.());
    alPulsar(pick(this.root, "ala"), () => this.alaHandler?.());
    alPulsar(pick(this.root, "credits"), () => this.creditsHandler?.());
    alPulsar(pick(this.root, "cuaderno"), () => this.cuadernoHandler?.());
    alPulsar(pick(this.root, "hangar"), () => this.hangarHandler?.());
    // El mapa se vuelve a atar en cada `render()`, como todo lo demás: el HUD
    // se rehace entero al cambiar de idioma y los oyentes viejos se van con el
    // marcado viejo.
    if (this.mapaAtado)
      this.mapa.bind(this.root, this.mapaAtado.esc, this.mapaAtado.cota);
    // El panel del tiempo se reata igual, y hay que devolverle sus oyentes:
    // el marcado es nuevo y los de antes se fueron con el viejo.
    this.tiempo.bind(this.root);
    /*
     * Uno u otro, nunca dos: son láminas que se miran volando y la segunda
     * taparía a la primera sin que nadie entendiera por qué.
     *
     * Y desde que existe el panel de la misión son **tres**, no dos. Se vio en
     * una captura: «qué hay que hacer» abierto encima del plano, cada uno
     * tapando la mitad del otro.
     */
    this.mapa.onAbrir(() => {
      this.tiempo.cerrar();
      this.otraLamina?.();
    });
    this.tiempo.onAbrir(() => {
      this.mapa.cerrar();
      this.otraLamina?.();
    });
    if (this.tiempoAtado) {
      this.tiempo.onCambio(this.tiempoAtado.cambio);
      this.tiempo.onDeVerdad(this.tiempoAtado.deVerdad);
      this.tiempo.poner(this.tiempoAtado.meteo);
    }
    if (this.horaAtada) {
      this.tiempo.onHora(this.horaAtada.cambio);
      this.tiempo.ponerHoraSinAvisar(this.horaAtada.hora);
    }
    if (this.cieloAtado) {
      this.tiempo.onNubes(this.cieloAtado.cambio);
      this.tiempo.ponerCieloSinAvisar(this.cieloAtado.cielo);
    }
    this.paintSound();
    this.paintProgress();
    this.paintGalones();
    // Y los dos que nacen escondidos, que si no reaparecen al repintar.
    this.setGafas(this.gafasState.ganadas, this.gafasState.puestas);
    this.setFisica(this.fisicaState.hay, this.fisicaState.puestas);
    this.setMisionVisible(this.misionState);
    this.hint = pick(this.root, "hint");
    this.fin = pick(this.root, "fin");
    // Se cierra tocando en cualquier parte: a los cuatro años no se busca una
    // equis.
    this.fin.addEventListener("click", (e) => {
      // Menos «no volver a explicar», que hace lo suyo y deja el final puesto.
      const no = (e.target as Element | null)?.closest?.(".fin__no-explicar");
      if (no) {
        no.remove();
        this.alNoExplicarElFinal?.();
        return;
      }
      this.cerrarFinDeVuelo();
    });
    // Y el botón vuelve a volar, que es lo que uno quiere hacer justo ahí.
    pick(this.root, "fin-otra").addEventListener("click", (e) => {
      e.stopPropagation();
      this.cerrarFinDeVuelo();
      this.otroVuelo?.();
    });
    /*
     * Y al hangar. Se hace recargando sin `?escenario=`, que es exactamente lo
     * que hace que el hangar salga: la dirección manda sobre lo guardado, y
     * sin ella el juego pregunta dónde, cómo y qué. Ver `main.ts`.
     */
    pick(this.root, "fin-hangar").addEventListener("click", (e) => {
      e.stopPropagation();
      location.href = location.pathname;
    });
    // Y el vuelo siguiente, tocando el mapa o el botón. Ver `ofrecerElSiguiente`.
    pick(this.root, "fin-seguir").addEventListener("click", (e) => {
      e.stopPropagation();
      this.alSeguir?.();
    });

    this.pintarInsignia();
    this.tablero.bind(this.root, this.ficha);
    this.cuadroTel.bind(this.root, this.ficha);
    // El marcado es nuevo, con el cuadro entero: nada puesto en grande.
    this.grande = null;
    this.root.classList.remove("hay-cuadro-grande");
    /*
     * La caja del cuadro, con la forma del dibujo que se acaba de pintar: sin
     * MCP la visera se queda fina y el dibujo sale más apaisado. Escrito en
     * la raíz porque lo lee también el volumen, que se pone al lado. Ver
     * `corteDeArriba` en `familia.ts`.
     */
    this.root.style.setProperty(
      "--cuadro-proporcion",
      this.tablero.proporcion.toFixed(4),
    );
    this.pictos.bind(this.root);
    this.medirLaUnidad();
    this.medirLaBarra();
    this.medirElSubtitulo();
    this.medirLaLampara();
    this.senal.bind(this.root);
    this.cronometro.bind(this.root);
    this.repartidor?.soltar();
    this.repartidor = new Repartidor(this.root);
    this.repartidor.ponerLoDelAvion(this.brujula ? [this.brujula] : []);
    this.repartidor.vigilar();
    this.tutor.bind(this.root);
    this.reserveForPanel();
    this.reservarArriba();
    // Y el cuadro se queda como lo dejó quien juega: el marcado nuevo nace
    // sin la clase. Ver `ponerCuadroBajado`.
    this.ponerCuadroBajado(this.cuadroBajado);
    // Y el menú del teléfono nace cerrado, con su botón de pantalla completa
    // diciendo lo que hay: el marcado es nuevo.
    this.abrirMenu(false);
    this.pintarPantallaCompleta();
    /*
     * **Y los mandos que este avión y este peldaño sí tienen, también.**
     *
     * Nacen `hidden` en el marcado y se encienden una vez al arrancar. Como
     * `render()` rehace el marcado entero —lo llaman cambiar de peldaño,
     * cambiar de unidades y cambiar de avión—, el botón volvía a esconderse y
     * **no había forma de recuperarlo en toda la partida**.
     *
     * Contado jugando después de pasar de Guyrami a Taguató: «yo no veo
     * piloto automático». Y no lo había: lo apagó el propio cambio de
     * peldaño que se hizo para tenerlo.
     *
     * Es el mismo fallo que el del tirador del cuadro, en el mismo sitio y por
     * el mismo motivo. Lo que dura más que un repintado se vuelve a aplicar
     * después de cada repintado.
     */
    this.ponerHayPilotoAutomatico(this.hayPilotoAuto);
    this.ponerHayCinturon(this.hayCinturon);
    this.ponerMandoDeCinturon(this.cinturonEncendido);
    this.ponerBaliza(this.balizaEncendida);
    this.proponerBaliza(this.balizaPropuesta);
    this.ponerGasDeNivel(this.gasDeNivel);
    this.ponerQuienLlevaElGas(this.quienLlevaElGas);
    // Y la ilustración de la historia, si había una puesta: el marcado es nuevo.
    this.historia.bind(this.root);
  }

  /**
   * El tutor va fijo sobre el fondo de la pantalla y el cuadro de mandos
   * también vive abajo, así que sin esto el cartel se planta encima de las
   * esferas. Se mide el panel y se levanta el tutor exactamente eso: la
   * altura cambia con el tamaño de pantalla y con la fila única del modo
   * apaisado, y un número escrito a mano acertaría en un caso y fallaría en
   * los otros.
   */
  /**
   * Cuánto ocupa la franja de arriba, para que la lámpara de la torre no se
   * meta debajo de ella.
   *
   * La lámpara vivía a un catorce por ciento de la altura, y un porcentaje no
   * sabe qué hay encima: en una tablet de aula en horizontal ese catorce por
   * ciento son noventa píxeles, o sea justo la fila de botones redondos, y la
   * lámpara se encendía detrás. Es el mismo fallo que el del cartel del
   * cinturón y del mismo tipo: un aviso que se enciende solo y queda tapado no
   * se lee como un solape, se lee como que el juego no avisa.
   *
   * Es la hermana de `reserveForPanel`: se mide lo que hay y se reserva, en
   * vez de escribir un número que acierta en una pantalla y falla en las otras.
   */
  private reservarArriba(): void {
    let abajo = 0;
    /*
     * Y en el teléfono, la tarjeta de la orden: ahí el rincón sube a la fila
     * de arriba, y lo que se ponga debajo —la lámpara de la torre, los
     * subtítulos— tiene que empezar donde acaba ella, que es más alta que los
     * botones. En la tablet cuelga de la esquina de la derecha y no está
     * encima de nada que se centre.
     */
    const lista = ['[data-hud="pictos"]', ".hud__arriba", ".hud__vistas"];
    if (esTelefonoApaisado()) lista.push('[data-hud="senal"]');
    for (const sel of lista) {
      const el = this.root.querySelector(sel);
      // Lo que bajó en la pizarra —la columna de la pausa, el rincón— no ocupa nada arriba.
      if (el?.closest(".hud--pizarra .hud__pizarra, .hud--pizarra.hud--pequenos .rincon")) continue;
      const caja = el?.getBoundingClientRect();
      if (!caja) continue;
      /*
       * Y solo cuenta mientras **siga siendo una barra**. En una pantalla
       * estrecha la fila de botones de arriba se parte y se convierte en una
       * columna que baja media pantalla: preguntarle «dónde acabas» devuelve
       * 558 de 780, y la lámpara se iría a parar encima de la tarjeta de abajo.
       * Una columna no tiene un «debajo» que sirva para nada.
       */
      if (caja.height > caja.width) continue;
      abajo = Math.max(abajo, caja.bottom);
    }
    escribirMedida(this.root, "--arriba-alto", `${Math.round(aPxDelHud(this.root, abajo))}px`);
    /*
     * Y lo que ocupa el rincón de la derecha —pictogramas y tarjeta—, para que
     * la columna de mandos no se le meta debajo.
     *
     * Los dos viven pegados al borde derecho y el rincón está fuera de la
     * rejilla: si estuviera dentro ensancharía su columna y le robaría sitio a
     * la barra de arriba, que es un fallo que ya costó una medida —ver
     * `.hud__vistas`—. Así que se mide y la columna de mandos se aparta.
     */
    escribirRincon(this.root);
  }

  /**
   * Cuánto alto le come el cuadro de mandos a la pantalla, en píxeles.
   *
   * Lo mide el HUD porque es suyo, y lo lee la cámara para no encuadrar el
   * avión detrás de él. Cero desde la cabina, donde el cuadro no se dibuja.
   */
  get altoDelCuadro(): number {
    /*
     * **En el teléfono, las losas.** Puesta en grande una pantalla, se sigue
     * contando lo que medían las losas: la grande es un vistazo que se cierra
     * de un toque, y reencuadrar el avión para ella lo metería en una rendija
     * para volver a sacarlo enseguida.
     */
    const losas = this.root
      .querySelector('[data-hud="cuadro-tel"]')
      ?.getBoundingClientRect();
    if (losas && losas.height > 0) {
      this.altoDeLasLosas = Math.max(0, window.innerHeight - losas.top);
      return this.altoDeLasLosas;
    }
    if (this.grande) return this.altoDeLasLosas;
    const panel = this.root.querySelector('[data-hud="tablero"]');
    if (!panel) return 0;
    const caja = panel.getBoundingClientRect();
    if (caja.height <= 0) return 0;
    /*
     * Y **el tirador**, que va por encima del dibujo: contando solo el dibujo,
     * la cámara dejaba la cola del avión debajo de la pestaña.
     */
    const tirador = this.root
      .querySelector('[data-hud="cuadro-tirador"]')
      ?.getBoundingClientRect();
    const arriba =
      tirador && tirador.height > 0 ? Math.min(caja.top, tirador.top) : caja.top;
    /*
     * Desde el borde de abajo y no la altura del dibujo: con el dedo el cuadro
     * vive despegado, encima de los pedales, y lo que tapa es todo lo que hay
     * de su borde de arriba para abajo. Y bajado, lo que asome.
     */
    return Math.max(0, window.innerHeight - arriba);
  }

  /**
   * Cuánto le come el HUD por arriba **encima del avión**, en píxeles de
   * pantalla: hasta dónde baja la barra de botones.
   *
   * Lo lee la cámara por lo mismo que lee el cuadro: **la franja útil de la
   * pantalla es la que queda entre los dos**, y es en ésa donde hay que
   * encuadrar. Ver `encuadrarSobreElCuadro`.
   *
   * Solo la barra, y no `--arriba-alto`, que cuenta también los pictogramas:
   * ésos viven en la esquina de la derecha, al lado del avión y no encima, y
   * en Guyrami bajan hasta media franja — contados, el avión no subía nada.
   */
  get altoDeArriba(): number {
    const barra = this.root.querySelector(".hud__arriba");
    if (!barra) return 0;
    const caja = barra.getBoundingClientRect();
    return caja.height > 0 && caja.height < caja.width ? caja.bottom : 0;
  }

  private reserveForPanel(): void {
    /*
     * Se mide con la caja del dibujo y no con `offsetHeight`: el cuadro es un
     * SVG, y un SVG no tiene `offsetHeight` — da `undefined`, y `undefined +
     * 10` es `NaN`, que en CSS no es cero sino «esta propiedad no existe». El
     * cartel del tutor se habría plantado encima de las esferas sin que nada
     * fallara por ningún sitio.
     */
    /*
     * En el teléfono lo que ocupa son las losas, no el dibujo, que ahí está
     * escondido. Ver `ui/cuadro-telefono.ts`.
     */
    const losas = this.root.querySelector('[data-hud="cuadro-tel"]');
    const altoDeLosas = losas?.getBoundingClientRect().height ?? 0;
    const panel =
      altoDeLosas > 0 ? losas : this.root.querySelector('[data-hud="tablero"]');
    /*
     * Y debajo del dibujo, la fila de las glosas del FMA, que es del cuadro
     * aunque no sea del dibujo (H212). Ver `glosasDelFma` en `ui/tablero.ts`.
     */
    const glosas =
      panel === losas ? null : this.root.querySelector('[data-hud="fma-glosas"]');
    const alto = panel
      ? aPxDelHud(
          this.root,
          panel.getBoundingClientRect().height + (glosas?.getBoundingClientRect().height ?? 0),
        )
      : 0;
    /*
     * **Y lo que el cuadro está despegado del borde**, que con el dedo no es
     * poco: sube por encima de la barra del timón. Se suma lo que dice la
     * hoja y no lo que se mide, porque bajado el cuadro se sale por abajo y
     * la caja medida no dice dónde vive. `bottom` ya viene en los píxeles del
     * propio cuadro.
     */
    const cuadro = this.root.querySelector('[data-hud="cuadro"]');
    const despegado = cuadro
      ? Number.parseFloat(getComputedStyle(cuadro).bottom) || 0
      : 0;
    escribirMedida(this.root, "--panel-alto", `${alto ? alto + despegado + 10 : 0}px`);
  }

  /**
   * Hacia dónde queda la pista y a qué distancia.
   *
   * La aguja gira respecto al morro: arriba es de frente. Es el canal que
   * funciona sin leer — se gira hasta que la flecha apunta arriba y se va
   * hacia allá. El número está para quien ya lee.
   *
   * @param relativeBearing rad, 0 al frente, positivo a la derecha
   * @param modo a qué apunta: la pista de casa, un objetivo de misión, o el
   *   aeropuerto al que se va
   * @param destino a cuál se va, cuando se va a otro campo: su nombre, su
   *   indicativo y su escenario, que es de donde sale su dibujo
   */
  setHome(
    relativeBearing: number,
    metres: number,
    modo: "pista" | "helipuerto" | "objetivo" | "destino" = "pista",
    destino?: {
      readonly nombre: string;
      readonly oaci: string | null;
      readonly escenario: Scenario;
    },
    /**
     * El punto del plan de vuelo al que señala la aguja, si señala a uno: su
     * nombre publicado. Ver `flight/ruta.ts`.
     */
    punto: string | null = null,
  ): void {
    const nombre = destino?.nombre;
    const toObjective = modo === "objetivo";
    // El glifo apunta a la derecha en reposo, de ahí los noventa grados. La
    // rotación entera se calcula aquí y no repartida entre CSS y JS: dos
    // sitios distintos girando el mismo elemento es como nacen los errores
    // de signo.
    const degrees = (relativeBearing * 180) / Math.PI - 90;
    this.homeArrow.style.transform = `rotate(${degrees}deg)`;
    if (this.homeDistance) {
      /*
       * **Con plan de vuelo, el punto y sus millas**: la aguja señala el
       * siguiente punto de la ruta, y lo que se escribe es a cuál y a cuánto,
       * como en la esquina de una pantalla de navegación. En millas, que es
       * como se mide una ruta en el aire; y desde el peldaño que lee, que un
       * nombre de cinco letras es lectura.
       */
      const conNombre =
        modo === "destino" &&
        punto &&
        (this.escalera === "cifra" || this.escalera === "cabina")
          ? punto
          : null;
      this.millasEnLaFlecha = conNombre !== null;
      escribir(this.homeDistance, conNombre
        ? `${conNombre} ${(metres / MILLA_HUD).toFixed(metres < 10 * MILLA_HUD ? 1 : 0)} NM`
        : metres >= 1000
          ? `${(metres / 1000).toFixed(1)} km`
          : `${Math.round(metres)} m`);
    }
    // Cerca y de frente, se apaga: ya la estás viendo por la ventanilla.
    this.home.classList.toggle("casa--cerca", metres < 900);
    // Y dice a qué apunta: con misión en curso no es la pista.
    this.home.classList.toggle("casa--objetivo", toObjective);
    /*
     * **Y yendo a otro aeropuerto, su nombre.**
     *
     * «Pista» vale mientras solo hay una. En cuanto se vuela a otra isla, esa
     * palabra es justo la que no se necesita: lo que hace falta saber es **a
     * cuál** se va, que es la diferencia entre una flecha y un viaje. Y es el
     * único sitio del juego donde aparece el nombre del sitio al que se va,
     * así que se aprende sin estudiarlo — igual que la matrícula por la radio.
     */
    this.home.classList.toggle("casa--destino", modo === "destino");
    if (this.homeGloss) {
      /*
       * El nombre corto: lo de antes de la coma. «Guaraní, Ciudad del
       * Este» ocupaba dos líneas y echaba la tarjeta por debajo de la pantalla
       * en una tablet táctil; el aeropuerto se llama Guaraní, y la ciudad ya
       * la dice el aviso al cambiar de destino.
       */
      /*
       * **Y con plan de vuelo y cifras, lo que queda**: millas y minutos, o la
       * hora de llegada en el peldaño de cabina. Va en esta línea y no en una
       * más porque la tarjeta no puede crecer: en una tablet táctil ya roza
       * el borde, lo mide `verificar-carteles`. El destino sigue dicho en su
       * placa, arriba.
       */
      this.millasEnLaCuenta = modo === "destino" && this.cuentaDelTrayecto !== null;
      escribir(this.homeGloss,
        modo === "destino" && this.cuentaDelTrayecto
          ? this.cuentaDelTrayecto
          : modo === "destino" && nombre
            ? nombreCorto(nombre)
            : t(toObjective ? "hud.objective" : modo === "helipuerto" ? "hud.helipuerto" : "hud.home"));
    }
    /*
     * **Y el código del destino se ve siempre, no solo volando.** La flecha
     * dice hacia dónde ir *ahora* —en tierra, la raya o la pista— y el código
     * dice *a dónde* se va el vuelo. Solo salía en el aire, así que en el
     * puesto tocar la tarjeta cambiaba el destino sin que se viera nada:
     * «esto no funciona ahora».
     */
    this.ponerDestino(destino ?? null);
  }

  /**
   * **El trayecto del plan de vuelo**, o `null` sin plan.
   *
   * La barra va en los cuatro peldaños —es el dibujo, el canal que siempre
   * está—; las cifras, desde el que lee números: lo que queda de lo que hay,
   * en millas, y el tiempo. En el de cabina, en vez de los minutos, **la hora
   * de llegada** en tiempo universal, que es como la da un ordenador de vuelo
   * y como la dice la radio.
   */
  ponerTrayecto(
    trayecto: {
      readonly restante: number;
      readonly total: number;
      readonly segundos: number;
      readonly hora: string | null;
    } | null,
  ): void {
    const numeros = this.escalera === "cifra" || this.escalera === "cabina";
    this.cuentaDelTrayecto = trayecto && numeros ? cuentaDe(trayecto, this.escalera) : null;
    if (!this.trayecto) return;
    esconder(this.trayecto, !trayecto);
    if (!trayecto) return;
    const hecho =
      trayecto.total > 0
        ? Math.max(0, Math.min(1, 1 - trayecto.restante / trayecto.total))
        : 0;
    const pc = `${(hecho * 100).toFixed(1)}%`;
    if (this.trayectoLleno) this.trayectoLleno.style.width = pc;
    if (this.trayectoAvion) this.trayectoAvion.style.left = pc;
  }

  /**
   * **Cambiar de destino se tiene que notar.**
   *
   * Tocar la tarjeta cambiaba el nombre de debajo de la flecha y nada más:
   * quien no lee no se enteraba de que había cambiado nada, y quien lee lo
   * descubría al rato. Ahora la tarjeta destella, se pone el dibujo del sitio
   * nuevo y su nombre sale en la línea de avisos. Lo mismo cuando cambia solo
   * —al despegar, al llegar, al entrar en la reserva—, que es cuando más hace
   * falta enterarse.
   *
   * Se llama cada fotograma y solo hace algo cuando el destino cambia.
   */
  private ponerDestino(
    destino: {
      readonly nombre: string;
      readonly oaci: string | null;
      readonly escenario: Scenario;
    } | null,
  ): void {
    const id = destino?.escenario.id ?? null;
    if (id === this.destinoPuesto) return;
    this.destinoPuesto = id;
    if (this.homeOaci) {
      this.homeOaci.hidden = !destino?.oaci;
      this.homeOaci.textContent = destino?.oaci ?? "";
    }
    if (!destino) return;
    /*
     * El destello: la animación se quita y se vuelve a poner, y la lectura
     * del ancho de por medio es lo que obliga al navegador a empezarla otra
     * vez. Sin ella, dos cambios seguidos solo destellan una vez.
     */
    this.home.classList.remove("casa--destello");
    void this.home.offsetWidth;
    this.home.classList.add("casa--destello");
    // Y el nombre, donde se escriben los avisos cortos. Sin letras no se
    // escribe nada: ahí habla el dibujo de la tarjeta.
    if (this.instruments !== "none" && !this.destinoCallado)
      this.flash(
        destino.oaci ? `${destino.nombre} (${destino.oaci})` : destino.nombre,
        4,
      );
  }

  /**
   * **El nombre del destino, callado mientras dura un ejercicio que se cierra
   * en el aire** (`LoQueCalla.laFase`, H26f). Volando «Rumbo y reloj» salía
   * «Mariscal Estigarribia · SGME» en la línea de avisos a los tres segundos,
   * justo cuando la tarjeta decía «Filadelfia · HDG 128»: dos sitios escritos
   * a la vez, y el que no es adonde se va, arriba (ADR 0031, H26n). La placa
   * de la tarjeta de casa sí cambia; lo que se calla es el rótulo, y cerrado
   * el ejercicio no se escribe tarde, que ya no es noticia.
   */
  callarElDestino(callado: boolean): void {
    this.destinoCallado = callado;
  }

  /**
   * **La placa de la matrícula se enciende** mientras la instructora la dice
   * al empezar: lo que se oye y lo que se ve son lo mismo, y a la primera se
   * sabe dónde mirar la próxima vez que la torre llame. Ver
   * `presentarLaMatricula` en `game.ts`.
   */
  destacarMatricula(segundos = 6): void {
    const placas = this.root.querySelectorAll('[data-hud="placa-matricula"]');
    for (const p of placas) p.classList.add("tablero__matricula--destacada");
    window.clearTimeout(this.matriculaReloj);
    this.matriculaReloj = window.setTimeout(() => {
      for (const p of this.root.querySelectorAll('[data-hud="placa-matricula"]'))
        p.classList.remove("tablero__matricula--destacada");
    }, segundos * 1000);
  }

  private matriculaReloj = 0;

  /**
   * **La manga del HUD**, con el viento que sopla donde está el avión y
   * respecto a su morro. Ver `ui/manga-de-viento.ts`.
   *
   * Se repinta solo cuando cambia lo que se ve —la boca de cinco en cinco
   * grados y las bandas llenas—: rehacer un SVG sesenta veces por segundo
   * para dibujar lo mismo no lo hace nadie.
   */
  private ponerLaManga(
    viento: { readonly desde: number; readonly nudos: number } | null,
    rumbo: number,
  ): void {
    const caja = this.mangaCaja;
    if (!caja) return;
    const boca =
      viento && viento.nudos >= 1
        ? Math.round(bocaRespectoAlMorro(viento.desde, rumbo) / 5) * 5
        : null;
    const nudos = viento?.nudos ?? 0;
    const clave = `${boca ?? "calma"}|${bandasInfladas(nudos)}`;
    if (clave === this.mangaPuesta) return;
    this.mangaPuesta = clave;
    caja.innerHTML = mangaDeViento(boca, nudos);
  }

  /**
   * La declinación del escenario. Ver por qué en la actualización de HDG.
   */
  setMagneticVariation(degrees: number): void {
    this.magneticVariation = degrees;
  }

  setUnits(name: UnitSystemName): void {
    this.units = UNIT_SYSTEMS[name];
    this.render();
  }

  /** Si la flecha del destino escribe millas, y si su línea de abajo lleva la cuenta en millas. */
  private millasEnLaFlecha = false;
  private millasEnLaCuenta = false;

  /**
   * **Si hay millas o nudos a la vista**: la velocidad en nudos con las
   * unidades de piloto, o las millas del destino y del trayecto, que salen
   * desde el peldaño de las cifras aunque la velocidad vaya en km/h. Es lo
   * que mira el porqué de los nudos: ver `flight/porques-de-cabina.ts`.
   */
  get unidadesDelAire(): boolean {
    return (
      this.millasEnLaFlecha ||
      this.millasEnLaCuenta ||
      (this.units === AERONAUTICAL && this.instruments !== "none")
    );
  }

  /** En qué peldaño de la escalera de comunicación avisa este tramo. */
  setEscalera(peldano: Peldano): void {
    this.escalera = peldano;
    // Los dos peldaños de los pequeños: en la pizarra, su señal baja a la mano. Ver `.hud--pequenos`.
    this.root.classList.toggle("hud--pequenos", peldano === "dibujo" || peldano === "palabra");
    // Y el plano lleva los calcos de la carta de ese peldaño.
    this.mapa.ponerPeldano(peldano);
  }

  /** Cuántos instrumentos enseña este peldaño de la escalera. */
  setInstruments(level: Tier["instruments"]): void {
    this.instruments = level;
    // Sin instrumentos es el peldaño de los pequeños, y ahí no va ni una
    // palabra: empiezan a los cuatro años y no leen.
    this.root.classList.toggle("hud--sin-letras", level === "none");
    this.render();
  }

  /**
   * **Desde la cabina, los instrumentos del juego se apartan del panel.**
   *
   * Las dos columnas del HUD van centradas a media altura, que es donde no
   * estorban en la vista de persecución. En la vista de cabina, media altura es
   * exactamente **donde está el salpicadero**: medido en el de fuselaje ancho,
   * la tarjeta del freno caía encima del reloj del motor 2 y la bola de
   * actitud, encima del 4. Dos instrumentos del avión tapados por dos tarjetas
   * que dicen lo mismo.
   *
   * Arriba no estorban a nadie: ahí está el cielo, y el cielo no lleva números.
   * Es la misma regla que ya aplicaba el teléfono, donde el sitio escaso es el
   * de abajo.
   */
  ponerVistaDeCabina(enCabina: boolean): void {
    this.root.classList.toggle("hud--cabina", enCabina);
    /*
     * Y se vuelve a medir el cuadro, porque acaba de cambiar de alto.
     *
     * Desde la cabina no se dibuja —ahí el cuadro es el del avión— así que
     * `--panel-alto` pasa a cero y todo lo que se apoyaba en él baja a ocupar
     * el sitio. Sin esta línea, la variable se queda con el alto de la última
     * vista y deja una franja muerta de cuatrocientos píxeles encima del
     * salpicadero.
     */
    this.reserveForPanel();
  }

  update(
    state: FlightState,
    throttle: number,
    dt: number,
    braking = 0,
    decisionSpeed = Infinity,
    runwayLeft = Infinity,
    engineOn = true,
    /**
     * Si esto es una **carrera de despegue** y no otra cosa.
     *
     * Lo dice el plan de vuelo, que es quien sabe, y hace falta porque el
     * despegue y la carrera de aterrizaje se parecen demasiado vistos solo con
     * la velocidad: en pista, rápido y con gas. Ver `despegando`.
     */
    enDespegue = true,
    /** Dónde está la reversa. Se enseña, porque es el motor al revés. */
    reversa: EstadoDeReversa = "recogida",
    /**
     * Lo que el cuadro de mandos necesita y el HUD no tenía de antes: los
     * flaps, adónde se va y de dónde sopla. Va en un solo objeto porque son
     * datos del **cuadro**, no del aviso ni del acelerador, y engordar la
     * lista de argumentos con tres más era la vía rápida a equivocarse de
     * posición al llamar.
     */
    mandos?: {
      readonly flaps: number;
      /**
       * Y dónde está la palanca, que no es lo mismo: los flaps tardan en
       * llegar a ella. Ver `luzDeFlaps`.
       */
      readonly palancaDeFlaps?: number;
      readonly tren: number;
      /** La pata de morro, si no va con las demás. Ver `lucesDeLasPatas`. */
      readonly trenDeMorro?: number;
      readonly objetivo: {
        readonly rumbo: number;
        readonly distancia: number;
      } | null;
      readonly viento: {
        readonly desde: number;
        readonly nudos: number;
      } | null;
      /** El mundo, para la carta de la pantalla de navegación. */
      readonly mapa: MapaDeLaCarta | null;
      /** El depósito. Ver `flight/combustible.ts`. */
      readonly combustible: {
        readonly kilos: number;
        readonly cabe: number;
        readonly reserva: number;
        readonly estado: "bien" | "reserva" | "poco";
      } | null;
      /** La ventanilla del altímetro. Ver `flight/altimetro.ts`. */
      readonly presion: {
        readonly puesta: number;
        readonly delSitio: number;
      } | null;
      /** Lo que marca de más la rosa del direccional, grados. Ver `flight/direccional.ts`. */
      readonly direccional?: number;
      /**
       * El aire del día, el mismo que vuela el modelo: la indicada, el Mach y
       * la temperatura de fuera tienen que salir de él, o el avión y los
       * relojes dirían cosas distintas. Ver `atmosphere.ts`.
       */
      readonly aire?: Aire;
      /** La ventanilla ALT del automático. Ver `DatosDelTablero.ventanilla`. */
      readonly ventanilla?: DatosDelTablero["ventanilla"];
      /** La altitud de cabina, m. Ver `DatosDelTablero.cabina`. */
      readonly cabina?: number;
      /**
       * Los aerofrenos: dónde están, de 0 a 1, y si se han pedido. Ver
       * `alternarAerofrenos` en `flight/input.ts`. Y la palanca de tres
       * posiciones, los de tierra y el autofreno. Ver
       * `flight/palanca-de-aerofrenos.ts`.
       */
      readonly aerofrenos?: {
        readonly donde: number;
        readonly pedidos: boolean;
        readonly palanca?: "recogida" | "armada" | "fuera";
        readonly deTierra?: number;
        readonly autofreno?: "off" | "lo" | "med" | "max";
        readonly frenando?: boolean;
      };
      /** La velocidad que toca y el FMA. Ver `DatosDelTablero.spd` y `.fma`. */
      readonly spd?: DatosDelTablero["spd"];
      readonly fma?: DatosDelTablero["fma"];
      /** Los mínimos puestos. Ver `DatosDelTablero.minimos`. */
      readonly minimos?: DatosDelTablero["minimos"];
      /** La cota de la pista a la que se va. Ver `DatosDelTablero.cotaDeLaPista`. */
      readonly cotaDeLaPista?: DatosDelTablero["cotaDeLaPista"];
      /** La senda a la vista. Ver `DatosDelTablero.perfil`. */
      readonly perfil?: DatosDelTablero["perfil"];
      /** La franja del RA en el variómetro. Ver `DatosDelTablero.ra`. */
      readonly ra?: DatosDelTablero["ra"];
      /** La VMS del helicóptero. Ver `DatosDelTablero.rotor`. */
      readonly rotor?: DatosDelTablero["rotor"];
      readonly relojes?: DatosDelTablero["relojes"];
      /** En tierra, la GS de rodar. Ver `DatosDelTablero.rodaje`. */
      readonly rodaje?: DatosDelTablero["rodaje"];
      /** Lo que acaba de cambiar, resaltado. Ver `DatosDelTablero.resaltes`. */
      readonly resaltes?: DatosDelTablero["resaltes"];
      /** La radio de navegación. Ver `DatosDelTablero.radio`. */
      readonly radio?: DatosDelTablero["radio"];
      /** Y la radio de hablar. Ver `DatosDelTablero.com`. */
      readonly com?: DatosDelTablero["com"];
      /** Y el transpondedor. Ver `DatosDelTablero.xpdr`. */
      readonly xpdr?: DatosDelTablero["xpdr"];
      /**
       * **Si el pitot lleva la funda puesta.** Entonces el anemómetro marca
       * cero corra lo que corra, en todos los relojes que lo enseñan, y sin
       * velocidad que leer no hay V1 que cantar. Ver
       * `flight/anemometro-tapado.ts`.
       */
      readonly pitotTapado?: boolean;
      /**
       * **Lo que marca la aguja con el pitot helado**, m/s, o `null` si no lo
       * está: la presión encerrada contra la estática de ahora, quieta en
       * nivel aunque el avión acelere. Ver `flight/pitot-helado.ts`.
       */
      readonly pitotHelado?: number | null;
      /**
       * Y lo que marca cada motor, de 0 a 1, si no marcan todos lo mismo: con
       * uno parado, su aguja cae. Sin esto, todas marcan el gas. Ver
       * `agujasDeLosMotores` en `game.ts`.
       */
      readonly motores?: readonly number[];
      /**
       * Y dónde está la reversa de cada motor, para la marca REV de su
       * instrumento. Sin esto, todas lo que diga `reversa`.
       */
      readonly reversas?: readonly EstadoDeReversa[];
      /**
       * **Quién sostiene la altura**, si no la sostiene quien vuela: la
       * nivelada de los peldaños de abajo, que es una ayuda, o el piloto
       * automático. Se ve en la tarjeta de la altura de los pictogramas. Ver
       * `sostenerElNivel` en `game.ts`.
       */
      readonly sostieneLaAltura?: "ayuda" | "automatico" | null;
    },
  ): void {
    // Velocidad indicada, no verdadera: es la que importa para no caerse, y
    // la que marcaría el instrumento de un avión real.
    const ias = mandos?.pitotTapado
      ? 0
      : mandos?.pitotHelado ?? indicadaDe(state, mandos?.aire);

    if (this.pictos.present) {
      // Fracciones, no unidades: aquí no hay nudos ni pies que valgan.
      // Altura **sobre el suelo**, no sobre el mar. Con la altitud absoluta
      // el avioncito arrancaba ya a media tarjeta —la pista está a ciento y
      // pico metros— y apenas se movía al despegar, que es justo lo único
      // que este dibujo tiene que contar. Y la escala es la del avión que
      // vuela aquí, no la de un reactor.
      // La altura no va lineal, va por raíz. Con escala lineal a 260 m, un
      // vuelo rasante sobre las lomas —que es lo que hace alguien de cuatro
      // años— movía el avioncito dos píxeles, y el dibujo parecía un adorno.
      // Con la raíz, los primeros cien metros ocupan la mitad de la tarjeta
      // y los cuatrocientos siguen cabiendo arriba.
      /*
       * **Y la escala sale de la aeronave, no de un cuarenta y seis suelto.**
       *
       * Cuarenta y seis metros por segundo no es el crucero de ningún avión
       * del juego: la avioneta cruza a sesenta y se aproxima a treinta y tres.
       * Con esa escala, en aproximación el avioncito iba al setenta y dos por
       * ciento del recorrido hacia el pájaro mientras el velocímetro numérico
       * marcaba el cincuenta y cinco por ciento del crucero. Los dos
       * instrumentos decían cosas distintas del mismo avión, y así se vio
       * jugando: «la tortuga y el ave dicen que estoy casi a tope y el
       * velocímetro está por debajo de la mitad».
       *
       * Ahora la tortuga es un pelo por debajo de la velocidad de
       * aproximación —por ahí abajo está el peligro— y el pájaro, bastante por
       * encima. De la ficha del avión, como todo lo demás.
       */
      /*
       * **En el helicóptero, de quieto al crucero.** Lo lento no es peligro: un
       * helicóptero se para en el aire, y es lo primero que hace. La tortuga es
       * el estacionario y el pájaro, los 136 nudos de su crucero.
       */
      const lenta = this.ficha.helicoptero ? 0 : this.vref * 0.8;
      // El pájaro, donde de verdad se llega. Ver `vmax`.
      const rapida = this.ficha.helicoptero
        ? this.ficha.cruiseSpeed
        : Math.min(this.vref * 1.6, this.vmax);
      /*
       * **Y hasta dónde se sube, en el avión que lo lleva marcado.** Con la
       * escala de siempre —cuatrocientos metros arriba— un turbohélice que
       * sube a cuatro mil pies se quedaba clavado en el techo de la tarjeta
       * desde el despegue, y la raya de la ventanilla con él: «no supe en
       * ningún momento a qué altura debía llegar». Con ventanilla, el techo
       * de la tarjeta es un cuarto más que ella, y la raya cae cerca de
       * arriba con sitio para ver al avioncito subir hacia ella. La raya va
       * sobre el mismo suelo que el avioncito —lo que hay debajo—, así que
       * los dos coinciden justo cuando el altímetro marca la ventanilla.
       */
      const ventanilla =
        mandos?.ventanilla && mandos.ventanilla.enLaCinta !== false
          ? mandos.ventanilla.pies * 0.3048
          : null;
      /*
       * Y con ventanilla, en línea recta y no por raíz: la raíz está para que
       * un vuelo rasante mueva el avioncito, y aquí lo que hay que ver es
       * cuánto falta hasta la raya. Por raíz, a tres mil pies con la raya en
       * cuatro mil, los dos quedaban a dos píxeles.
       */
      const techo = ventanilla !== null ? Math.max(400, ventanilla * 1.25) : 400;
      const suelo = state.position.y - state.heightAboveGround;
      const enLaTarjeta = (metros: number): number =>
        ventanilla !== null ? Math.max(0, metros) / techo : Math.sqrt(Math.max(0, metros) / techo);
      /*
       * Y la velocidad que toca, en el mismo avión: el que lleva bugs en el
       * anemómetro o velocidad seleccionada en su pantalla. Ver
       * `ObjetivoDeLosPictos`.
       */
      const marca = ventanilla !== null && mandos?.spd ? mandos.spd.kt * 0.514444 : null;
      const holgura = 5 * 0.514444;
      this.pictos.update(
        (ias - lenta) / (rapida - lenta),
        enLaTarjeta(state.heightAboveGround),
        /*
         * El rotor gira con sus vueltas y no con el colectivo: a sus vueltas
         * siempre, con más o con menos paso, y girando todavía con los motores
         * parados. Ver `ponerRotor`.
         */
        this.ficha.helicoptero ? this.vueltasDelRotor : engineOn ? throttle : 0,
        dt,
        this.ficha.helicoptero ? this.vueltasDelRotor > 0.02 : engineOn,
        this.bandaActual,
        // Cómo está puesto el avión. Se calcula más abajo para las esferas y
        // la tarjeta del horizonte, pero esos dos solo existen de Taguato
        // para arriba: aquí es el único sitio donde se ve en los peldaños de
        // los pequeños.
        bankAngleOf(state.orientation),
        /*
         * **Y dónde cae su velocidad de aproximación en esta misma vía.**
         *
         * Con la misma cuenta que la aguja, y por eso va aquí y no dentro del
         * pictograma: dos sitios normalizando el mismo número con dos fórmulas
         * es la vía rápida a que la marca y el avioncito discrepen — y una
         * marca que miente es peor que ninguna.
         *
         * Sale de la ficha de cada aeronave, así que se mueve sola al cambiar
         * de avión: la avioneta y el de fuselaje ancho no aterrizan a la misma
         * velocidad y la marca tiene que decirlo.
         */
        (this.vref - lenta) / (rapida - lenta),
        /*
         * **Y dónde está la senda, en la misma tarjeta de la altura.** Es lo
         * que dicen las luces del PAPI —«estás alto, estás bajo»— dibujado como
         * lo entiende quien todavía no lee: una raya rosa por la que hay que
         * llevar el avioncito, con la misma cuenta que lo coloca a él. Solo en
         * la final, que es donde hay una senda a la vista. Ver
         * `flight/perfil-vertical.ts`.
         */
        mandos?.perfil?.metros !== null && mandos?.perfil?.metros !== undefined
          ? enLaTarjeta(state.heightAboveGround - mandos.perfil.metros)
          : null,
        {
          altura: ventanilla !== null ? enLaTarjeta(ventanilla - suelo) : null,
          velocidad: marca !== null ? (marca - lenta) / (rapida - lenta) : null,
          banda:
            marca === null
              ? null
              : ias < marca - holgura
                ? "lento"
                : ias > marca + holgura
                  ? "rapido"
                  : "bien",
          sostiene: mandos?.sostieneLaAltura ?? null,
        },
      );
    }

    if (this.pictos.present) {
      // Nada más que hacer: los pictogramas ya están actualizados arriba y
      // estos peldaños no tienen cifras que escribir.
    } else {
      /*
       * **Y solo si cambia**, como el cuadro: ver `ui/si-cambia.ts`. Escribir
       * la misma cifra no es gratis —el navegador da la pieza por cambiada y
       * la vuelve a maquetar y a pintar— y estas cuatro, más las dos del
       * rotor, se escribían en cada imagen digan lo que digan. Medido con el
       * Super Puma en el aire sobre Los Rodeos y la CPU de una tablet (×4),
       * con y sin esto y alternando: recalcular estilos pasa de 3,4 a 2,4 ms
       * por imagen y maquetar de 1,3 a 0,9.
       */
      if (this.speed)
        escribir(this.speed, Math.round(this.units.speed(ias)).toString());
      if (this.altitude) {
        escribir(
          this.altitude,
          Math.round(this.units.altitude(state.position.y)).toString(),
        );
      }
      if (this.vspeed) {
        escribir(
          this.vspeed,
          this.units.vspeed(state.verticalSpeed).toFixed(this.units.vspeedDecimals),
        );
      }
      if (this.heading) {
        // **Magnético, no verdadero.** La brújula de un avión apunta al norte
        // magnético, y el número pintado en la cabecera de una pista es ese
        // rumbo dividido por diez. Enseñando el verdadero, el HUD decía 111 en
        // una pista donde pone 12, y ahí se pierde la lección mejor que tiene
        // este juego: alinearse, mirar el rumbo y reconocer el número del
        // suelo sin que nadie lo explique.
        const verdadero = (state.heading * 180) / Math.PI;
        const degrees =
          Math.round(verdadero + this.magneticVariation + 720) % 360;
        escribir(this.heading, degrees.toString().padStart(3, "0"));
      }
    }

    this.throttleFill.style.width = `${Math.round(throttle * 100)}%`;
    // Y la reversa, si no está recogida: ámbar mientras se mueve y verde fuera
    // del todo, que es cuando empuja. Ver el marcado de `motor__reversa`.
    esconder(this.reversaAviso, reversa === "recogida");
    this.reversaAviso?.classList.toggle("motor__reversa--fuera", reversa === "fuera");

    // El freno aparece al tocar suelo y se enciende al pisarlo.
    // Sin cifras, botón; con cifras, tarjeta con su tecla. Nunca los dos.
    const enSuelo = state.onGround;
    const sinLetras =
      this.instruments === "none" || this.instruments === "pictorial";
    // Y con el dedo, tampoco la tarjeta: enseña la tecla B de un teclado que
    // en una tablet no existe, y salía **además** del botón. En un teléfono
    // apaisado eran ciento veinte píxeles que echaban el destino fuera de la
    // pantalla. Ver `verificar-carteles.mjs`.
    esconder(this.brakes, !enSuelo || sinLetras || ESTO_ES_TACTIL || !this.hayFrenos);
    // El freno se retira en V1, no al despegar.
    //
    // V1 es la velocidad de decisión: el último instante en que queda pista
    // para pararse. Pasada, el despegue está comprometido y frenar deja de
    // ser una opción — así que el botón deja de estar. No es una comodidad:
    // es la única forma de enseñar qué es V1 a quien todavía no lee.
    //
    // Sigue apareciendo al aterrizar, porque ahí el motor está a ralentí y
    // frenar es justo lo que toca.
    /*
     * **Y esto solo pasa en la pista.**
     *
     * Faltaba mirar dónde está el avión, así que acelerando por una calle de
     * rodaje el freno se iba con la misma despedida que en la carrera de
     * despegue: «rodadura donde si acelero me quita la mano como para que
     * pueda despegar sobre pista R». Ahí no hay V1 que valga y quitarle el
     * freno a quien va rápido por una calle es exactamente lo contrario de lo
     * que hace falta.
     */
    /*
     * **Y solo si esto es un despegue.**
     *
     * «¿Por qué la retira si aumento la velocidad si lo que estoy haciendo es
     * aterrizar? Me marca V1 cuando debería decirme que bajara la velocidad.»
     * Exacto: en pista, rápido y con gas describe igual de bien una carrera de
     * despegue que una de aterrizaje en la que alguien acelera — y en la
     * segunda quitar el freno es justo lo contrario de lo que hace falta.
     *
     * **En un aterrizaje no hay V1.** V1 es el punto a partir del cual ya no
     * se puede abortar un despegue; después de tomar tierra no hay nada que
     * abortar, hay una pista que se acaba. Quién está en qué lo sabe el plan
     * de vuelo, no la velocidad.
     */
    // Empezar la carrera sí pide las cuatro cosas a la vez; seguir en ella, no.
    if (enDespegue && state.onRunway && throttle > GAS_DE_DESPEGUE)
      this.enLaCarrera = true;
    /*
     * Parado es **por el suelo**, no por el aire: con diez nudos de viento o más
     * la del aire no baja nunca de ahí, y tras un despegue abortado la carrera
     * siguiente se quedaba sin V1 (H80).
     */
    const parado = enSuelo && state.groundSpeed < 5;
    if (!enDespegue || parado) this.enLaCarrera = false;
    /*
     * Con la funda del pitot puesta no hay V1: es una velocidad que se lee en
     * el anemómetro, y el anemómetro marca cero. Y sin V1 el freno sigue a
     * mano, que es justo lo que hace falta para abortar.
     */
    /*
     * **Y se lee en la aguja, como la Vr**: la V1 de un manual es indicada.
     * Se miraba contra la verdadera, y en un campo alto o un día caliente
     * salía antes de tiempo: en La Gomera a 40 °C con el JAZ 90 lleno, a 63,6
     * m/s de verdadera, con la aguja un 6 % por debajo. Y la Vr, que sí iba
     * con la aguja, llegaba con el avión ya en el aire (enmienda H38d del
     * ADR 0019).
     */
    /*
     * **Y el freno se va solo donde V1 decide** (H44a). El destello sale en
     * todos, que así se pidió; pero en la avioneta, el fumigador y el bimotor
     * de pistón frenar sigue siendo lo que toca mientras quede pista —en el
     * Seneca, aunque no quede—, y quitarles el botón a esa velocidad era
     * enseñar justo lo que su manual no dice. Lo decide `pasadaLaV1`, con
     * `conV1`: un solo criterio para el freno, la fase y lo que se dice.
     */
    const pasada = pasadaLaV1(this.ficha, {
      enLaCarrera: this.enLaCarrera,
      pitotTapado: !!mandos?.pitotTapado,
      indicada: ias,
      v1: decisionSpeed,
      gas: throttle,
    });
    const despegando = pasada.destello;
    this.callaElFinDePista = pasada.callaElFinDePista;
    // La tecla del freno, la que se enseña para la mano elegida.
    const tecla = this.teclaDe?.("brakes") ?? "";
    if (tecla && this.brakeKey.textContent !== tecla)
      this.brakeKey.textContent = tecla;
    this.brakeKey.classList.toggle(
      "motor__tecla--ancha",
      tecla.length > 1 || tecla === "␣",
    );

    /*
     * **Y con el dedo, el botón rojo sale en todos los peldaños.**
     *
     * Estaba atado a «no hay letras», porque en Taguató y arriba la idea era
     * enseñar la tarjeta con la tecla dibujada en vez del botón. Con teclado
     * eso está bien; con el dedo dejaba a esos dos peldaños **sin ninguna
     * forma de frenar**, y desde que se quitó el botón de texto de la capa
     * táctil —que decía «Frenos» en castellano fijo— eso pasó de discutible a
     * agujero. Un mando de seguridad no puede depender del peldaño.
     */
    /*
     * **Y el momento se marca en la pantalla, en grande y tenue.**
     *
     * V1 es el punto a partir del cual ya no se puede abortar un despegue: si
     * falla algo, se vuela y se resuelve en el aire. Es de los conceptos más
     * bonitos que tiene la aviación y hasta hoy solo se contaba quitando el
     * botón del freno, que se entiende **después**, no en el instante.
     *
     * «Ese V1 sí se podría mostrar incluso a los pequeños, pensaba en un V1
     * que parpadeara un poco en grande en casi toda la pantalla pero tenue.»
     * Y sí: no está ahí para leerse —a los cuatro años no se lee— sino para
     * marcar un momento, como el destello de un aro. Quien juegue esto durante
     * meses acabará sabiendo qué es V1, igual que acaba sabiendo qué es la I
     * del contacto o para qué sirve la manga.
     */
    this.destelloRestante = Math.max(0, this.destelloRestante - dt);
    if (despegando && !this.dijoV1) {
      this.dijoV1 = true;
      // Por las dos velocidades del día, que son de la misma aguja: si V1 está en la
      // Vr, la aguja ya pasa las dos a la vez.
      this.v1EnLaVr = decisionSpeed >= this.vr - 0.5;
      this.destellar("V1");
      this.velocidadesHandler?.("V1");
    } else if (
      /*
       * **Y detrás de V1 viene Vr, que es la que se usa de verdad.**
       *
       * V1 es de aviones grandes; en una avioneta la uve que se dice en voz
       * alta cada vez que se despega es esta: la velocidad a la que se tira
       * para levantar el morro. Cincuenta y cinco nudos en un 172, dos por
       * encima de la de decisión — o sea que llegan a un segundo una de otra,
       * y por eso Vr espera a que se apague el destello de V1 en vez de
       * salir encima. Ver `DURA_EL_DESTELLO`.
       */
      /*
       * **Y Vr no vuelve a preguntar si esto sigue siendo una carrera.**
       *
       * Lo hacía, y en un reactor eso se traga el aviso: en el 747 la de
       * decisión y la de rotación van a cinco nudos una de otra —ochenta y uno
       * y ochenta y seis metros por segundo, medido— o sea poco más de un
       * segundo, y el destello de V1 dura uno y medio. Cuando el destello se
       * apaga, el avión ya está en el aire y la carrera ha terminado: Vr se
       * perdía siempre. Haber cantado V1 **ya dice** que esto era un despegue;
       * lo único que falta es que la aguja pase.
       */
      /*
       * **Y si V1 y Vr son la misma, van seguidas**: «V1, rotate», como se
       * cantan de verdad, sin esperar a que se apague el V1. Ver
       * `DE_V1_A_ROTATE`.
       */
      this.dijoV1 &&
      !this.dijoVr &&
      ias >= this.vr &&
      this.destelloRestante <= (this.v1EnLaVr ? DURA_EL_DESTELLO - DE_V1_A_ROTATE : 0)
    ) {
      this.dijoVr = true;
      this.destellar("Vr");
      this.velocidadesHandler?.("Vr");
    } else if (
      /*
       * Y se rearma cuando de verdad se ha dejado de despegar: bien arriba, o
       * parado en el suelo. Con «en cuanto no toca la pista» bastaba un rebote
       * en la rotación para que V1 saliera dos veces en la misma carrera, y V1
       * hay uno por despegue — esa es toda su gracia.
       */
      (!enSuelo && state.heightAboveGround > 40) ||
      parado
    ) {
      this.dijoV1 = false;
      this.dijoVr = false;
      this.enLaCarrera = false;
    }

    const escondeBoton =
      !enSuelo || (!sinLetras && !ESTO_ES_TACTIL) || pasada.seVaElFreno || !this.hayFrenos;

    // Y no se esfuma: **se va, y se ve adónde va.**
    //
    // Un botón que desaparece de golpe no enseña nada, o enseña que las
    // cosas se evaporan solas. Al llegar a V1 el freno sale volando hacia
    // arriba mientras la tarjeta de velocidad se enciende, que es lo más
    // parecido a decir «ya no puedes frenar, porque vas demasiado deprisa»
    // sin una sola palabra. Es una primera versión; la buena llevará su
    // animación y su voz.
    if (
      pasada.seVaElFreno &&
      enSuelo &&
      !this.brakesTouch.hidden &&
      this.brakeExit <= 0
    ) {
      this.brakeExit = BRAKE_EXIT;
      this.brakesTouch.classList.add("freno--se-va");
      this.root.querySelector(".picto")?.classList.add("picto--avisa");
    }
    if (this.brakeExit > 0) {
      this.brakeExit -= dt;
      if (this.brakeExit <= 0) {
        this.brakesTouch.classList.remove("freno--se-va");
        this.root.querySelector(".picto")?.classList.remove("picto--avisa");
      }
    }

    // Al ocultarlo se suelta, por si se ocultó con el dedo encima.
    if (escondeBoton && !this.brakesTouch.hidden) {
      this.dedoDelFreno = null;
      this.setBraking(false);
    }
    // Mientras dura la despedida sigue en pantalla, aunque ya no frene.
    esconder(this.brakesTouch, escondeBoton && this.brakeExit <= 0);
    const pisado = braking > 0.05;
    this.brakes.classList.toggle("freno--pisado", pisado);
    this.brakesTouch.classList.toggle("freno--pisado", pisado);

    /*
     * **El tren y los flaps, que no se esconden al despegar.**
     *
     * El freno sí: en el aire no sirve de nada. Éstos dos son justamente los
     * que se tocan volando —el tren se mete al subir y se saca en final, los
     * flaps se mueven en los dos extremos— así que están puestos todo el rato.
     *
     * Y el del tren **solo donde hay tren que meter**: un entrenador de
     * escuela lleva las patas al aire, y un botón que no hace nada enseña que
     * los mandos son adorno. Lo dice el avión, no una lista. Ver
     * `hayPalancaDeTren` en `flight/input.ts`. El de flaps, igual: el
     * fumigador no los lleva.
     */
    esconder(this.trenTouch, !this.hayTren);
    esconder(this.flapsTouch, !this.hayFlaps);
    /*
     * **Y el de los aerofrenos, en tierra y en el aire, donde los hay.**
     *
     * Estaba solo en el aire, con el argumento de que en el suelo no frenan
     * nada que no frene ya el freno. Es al revés: en el suelo es donde más
     * frenan, porque matan la sustentación y el peso pasa a las ruedas. Y la
     * palanca hay que verla al tocar, que es cuando sube sola.
     *
     * Lleva el dibujo de su posición —tumbado, armado, de pie— y los colores
     * de siempre: verde fuera del todo, ámbar mientras suben o bajan, y el
     * borde verde a trazos armada, que es «listo, sin sacar nada todavía».
     */
    esconder(this.aerofrenosTouch, !this.hayAerofrenos);
    const aerofrenos = mandos?.aerofrenos;
    const palanca = aerofrenos?.palanca ?? (aerofrenos?.pedidos ? "fuera" : "recogida");
    const donde = Math.max(aerofrenos?.donde ?? 0, aerofrenos?.deTierra ?? 0);
    const abiertos = palanca === "fuera" && donde > 0.98;
    const moviendose =
      !abiertos && (palanca === "fuera" ? true : donde > 0.02);
    this.aerofrenosTouch.classList.toggle("mando--fuera", abiertos);
    this.aerofrenosTouch.classList.toggle("mando--moviendose", moviendose);
    this.aerofrenosTouch.classList.toggle(
      "mando--armado",
      palanca === "armada" && !moviendose,
    );
    const dibujo =
      palanca === "fuera" || donde > 0.5
        ? "aerofrenos"
        : palanca === "armada"
          ? "aerofrenos-armados"
          : "aerofrenos-recogidos";
    if (dibujo !== this.palancaPintada) {
      this.palancaPintada = dibujo;
      this.aerofrenosDibujo.innerHTML = DIBUJOS[dibujo];
    }
    /*
     * Y el autofreno, en su rincón: una raya encendida por punto del selector,
     * y verdes mientras frena.
     */
    esconder(this.autofrenoRayas, !this.hayAutofreno);
    const modo = aerofrenos?.autofreno ?? "off";
    if (modo !== this.autofrenoPintado) {
      this.autofrenoPintado = modo;
      this.autofrenoRayas.dataset["modo"] = modo;
    }
    this.autofrenoRayas.classList.toggle(
      "mando__autofreno--frenando",
      !!aerofrenos?.frenando,
    );
    /*
     * Y los tres estados del tren, que son la pregunta que se hizo jugando:
     * «¿en qué parte del panel veo que se está poniendo o quitando?». Dentro,
     * apagado; moviéndose, en ámbar; fuera y trabado, en verde. Los mismos
     * que las luces del cuadro, y con la misma regla: verde solo cuando de
     * verdad está trabado, y **todas** las patas: con la de morro en su pozo,
     * ámbar. Ver `luzDelMando` en `flight/tren.ts`.
     */
    const luz = luzDelMando(mandos?.tren ?? 1, mandos?.trenDeMorro);
    this.trenTouch.classList.toggle("mando--fuera", luz === "fuera");
    this.trenTouch.classList.toggle("mando--moviendose", luz === "moviendose");
    /*
     * Y los mismos tres en el de flaps, porque también tardan: la palanca va
     * de un golpe y los flaps, a su paso. Encendido solo cuando han llegado a
     * la muesca pedida. Ver `luzDeFlaps` en `flight/flaps.ts`.
     */
    const flaps = mandos?.flaps ?? 0;
    const luzFlaps = luzDeFlaps(flaps, mandos?.palancaDeFlaps ?? flaps);
    this.flapsTouch.classList.toggle("mando--fuera", luzFlaps === "fuera");
    this.flapsTouch.classList.toggle(
      "mando--moviendose",
      luzFlaps === "moviendose",
    );

    // Alabeo y cabeceo los quieren dos consumidores —la tarjeta del horizonte
    // y el cuadro de mandos—, y solo uno de los dos existe a la vez. Se
    // calculan aquí una vez y no dentro de cada rama, que es como se acaba
    // teniendo dos definiciones del mismo signo.
    const bank = bankAngleOf(state.orientation);
    const pitch = pitchAngleOf(state.orientation);
    this.ponerLaManga(mandos?.viento ?? null, (state.heading * 180) / Math.PI);

    if (this.tablero.presente) {
      /*
       * Nudos y pies, siempre, sin pasar por el selector de unidades: un
       * anemómetro de verdad marca nudos aunque el resto de la pantalla esté
       * en kilómetros por hora. El instrumento no negocia.
       */
      const nudos = enLaCinta(cuadroDe(this.ficha), ias * 1.94384);
      this.tablero.medirAceleracion(nudos, dt);
      const datos: DatosDelTablero = {
        estado: state,
        nudos,
        pies: state.position.y * 3.28084,
        fpm: state.verticalSpeed * 196.85,
        // Y la altura **sobre el suelo**, que es otra cosa: la del
        // radioaltímetro. En La Palma o El Hierro la diferencia con la del
        // altímetro son seiscientos metros de montaña.
        //
        // **Y desde las ruedas**, que es como va calibrado el de verdad: posado
        // marca cero. Desde el centro de gravedad, el helicóptero posado
        // marcaba 6 ft, y la cuenta de la voz —que ya restaba las ruedas— y la
        // cifra no decían lo mismo. Ver `lecturaDeLaTripulacion` en `game.ts`.
        // Y las ruedas principales con el cabeceo de ahora: ver `flight/apoyo.ts`.
        sobreElTerreno:
          Math.max(0, state.heightAboveGround - alturaSobreLasRuedas(this.ficha, pitch)) * 3.28084,
        alabeo: bank,
        cabeceo: pitch,
        sobreElSuelo:
          Math.hypot(state.velocity.x, state.velocity.z) * 1.94384,
        mach: esDeChorro(this.ficha)
          ? state.airspeed /
            velocidadDelSonido(state.position.y, mandos?.aire)
          : null,
        aire: mandos?.aire,
        cabina: mandos?.cabina,
        motores:
          mandos?.motores ??
          Array.from({ length: this.ficha.motores }, () =>
            regimen(this.ficha, throttle, engineOn),
          ),
        flaps: mandos?.flaps ?? 0,
        // Lo más rápido que se puede ir con lo que está fuera: la banda
        // roja de la cinta baja hasta aquí. Ver `topeDeLoSacado`.
        topeKt: topeDeLoSacado(this.ficha, {
          tren: mandos?.tren ?? 1,
          flaps: mandos?.flaps ?? 0,
        }),
        tren: mandos?.tren ?? 1,
        trenDeMorro: mandos?.trenDeMorro,
        reversas: mandos?.reversas ?? Array.from({ length: this.ficha.motores }, () => reversa),
        v1: decisionSpeed * 1.94384,
        vr: this.vr * 1.94384,
        vref: this.vref * 1.94384,
        objetivo: mandos?.objetivo ?? null,
        declinacion: this.magneticVariation,
        direccional: mandos?.direccional ?? 0,
        viento: mandos?.viento ?? null,
        // La pérdida: marco rojo alrededor del horizonte, que es donde mira
        // quien ya está en apuros. Ver `cinta.ts` para el parpadeo. Y el
        // helicóptero no tiene ala que entre en pérdida: bajando sin motor, el
        // aire le da al fuselaje desde abajo y el marco se encendía en plena
        // autorrotación (ADR 0026, enmienda H16a).
        perdida:
          !state.onGround &&
          !this.ficha.helicoptero &&
          state.alpha > anguloDePerdida(this.ficha, mandos?.flaps ?? 0),
        /*
         * Y el mundo, para la carta. Llegaba solo a las pantallas de la
         * cabina y por eso el cuadro plano seguía con la brújula sobre el
         * fondo vacío: «en Lanzarote no veo la pista».
         */
        mapa: mandos?.mapa ?? null,
        combustible: mandos?.combustible ?? null,
        presion: mandos?.presion ?? null,
        ventanilla: mandos?.ventanilla ?? null,
        sostieneLaAltura: mandos?.sostieneLaAltura ?? null,
        spd: mandos?.spd ?? null,
        fma: mandos?.fma ?? null,
        minimos: mandos?.minimos ?? null,
        cotaDeLaPista: mandos?.cotaDeLaPista ?? null,
        perfil: mandos?.perfil ?? null,
        ra: mandos?.ra ?? null,
        rotor: mandos?.rotor ?? null,
        relojes: mandos?.relojes ?? null,
        rodaje: mandos?.rodaje ?? null,
        resaltes: mandos?.resaltes ?? null,
        radio: mandos?.radio ?? null,
        com: mandos?.com ?? null,
        xpdr: mandos?.xpdr ?? null,
      };
      /*
       * En el teléfono el cuadro plano solo se ve puesto en grande: lo de
       * siempre son las losas, y no se dibuja lo que no se ve —recogido
       * tampoco, que allí es recogido del todo—. En la tablet asoma la visera
       * con sus luces de aviso, y ésas sí tienen que seguir vivas.
       */
      const telefono = ahoraEsTelefonoApaisado();
      // Recogido o detrás de la cabina, lo que se dibuja no ha salido en la
      // pantalla. Ver `Tablero.aLaVista`.
      this.tablero.aLaVista = !this.cuadroBajado && !this.enCabina();
      // Y en el teléfono con una en grande, solo esa: lo demás se recorta.
      this.tablero.soloLaPantalla = telefono && this.grande !== null ? this.grande : null;
      /*
       * Y en grande, a su ritmo: lo que pasa entre dos dibujos se le da junto
       * al siguiente, para que las agujas con retardo y el parpadeo de los
       * avisos lleven el tiempo de verdad. Ver `RITMO_DEL_CUADRO_GRANDE`.
       */
      this.sinDibujarElCuadro += dt;
      this.imagenesSinDibujarElCuadro++;
      const aSuRitmo = telefono && this.grande !== null;
      if (
        !aSuRitmo ||
        this.imagenesSinDibujarElCuadro >= 2 ||
        this.sinDibujarElCuadro >= RITMO_DEL_CUADRO_GRANDE
      ) {
        this.tablero.update(datos, this.sinDibujarElCuadro, !telefono || this.grande !== null);
        this.sinDibujarElCuadro = 0;
        this.imagenesSinDibujarElCuadro = 0;
      }
      if (telefono && !this.cuadroBajado && this.grande === null)
        this.cuadroTel.update(datos);
    }

    // El horizonte gira al revés que el avión y sube y baja con el cabeceo:
    // así el instrumento representa el mundo, no la máquina.
    if (this.horizon) {
      this.horizon.style.transform = `rotate(${(-bank * 180) / Math.PI}deg) translateY(${((pitch * 180) / Math.PI) * 1.6}px)`;
    }

    this.setWarning(state, runwayLeft);

    /*
     * **Mientras el subtítulo espera, su reloj no corre.** Si coinciden el
     * aviso y la lámpara, la hoja esconde el subtítulo —ver «Con un aviso, el
     * aviso manda»—, pero la frase seguía gastando sus segundos detrás: el
     * aviso de suelo dura más que una frase de la instructora, y quien juega
     * sin sonido no llegaba a leer nunca lo que ella había explicado. Así sale
     * entera en cuanto se apaga uno de los dos. La altura en grande no espera:
     * una altura de hace diez segundos ya no es la del avión.
     */
    if (this.hintTimer > 0 && !this.subtituloEsperando()) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) {
        this.hint.textContent = "";
        this.hint.classList.remove("insignia--cifra");
      }
    }
  }

  /**
   * Cuántos objetivos van y cuántos hay, como una fila de puntos.
   *
   * `null` esconde la fila: en vuelo libre no hay nada que contar.
   */
  /**
   * **Las vueltas del rotor y el par**, en tanto por uno de las nominales y del
   * de despegue. Solo las enseña el helicóptero; en los aviones no hay dónde.
   */
  /** Las vueltas del rotor, por uno: hacen girar su pictograma. */
  private vueltasDelRotor = 0;

  ponerRotor(nr: number, tq: number): void {
    this.vueltasDelRotor = nr;
    // En el de agujas, rpm y psi, lo que marcan sus relojes; en el de pantallas, el tanto por ciento.
    const f = this.ficha.helicoptero;
    const relojes = f?.relojes;
    escribir(this.rotorNr, Math.round(nr * (f && relojes ? vueltasNominales(f) : 100)).toString());
    escribir(this.rotorTq, Math.round(tq * (relojes ? relojes.par : 100)).toString());
  }

  /**
   * **La carga frágil, dibujada**, o `null` si no se lleva nada.
   *
   * Lo que cambia se nota: el golpe sacude el dibujo y la toma suave lo hace
   * saltar con sus ondas, que una toma buena tiene que verse tanto como una
   * dura. Con el movimiento reducido, el dibujo cambia sin animarse.
   */
  ponerCarga(
    carga: {
      que: QueSeLleva;
      estado: EstadoDeLaCarga;
      celebra: boolean;
      /**
       * **El frío de la nevera**, si lo lleva: los copos que le quedan, que
       * van en los cuatro peldaños, y los minutos, solo donde la escalera abre
       * las cifras (`null` en los de abajo). Ver `missions/nevera.ts`.
       */
      frio?: { copos: number; minutos: number | null };
    } | null,
  ): void {
    const frio = carga?.frio;
    const clave = carga
      ? `${carga.que}:${carga.estado}:${carga.celebra}:${frio ? `${frio.copos}:${frio.minutos}` : ""}`
      : "";
    if (clave === this.cargaPintada) return;
    const antes = this.cargaPintada;
    // Lo que cambia la nevera o su toma, no un minuto menos de frío: eso no se anima.
    const cambioLaCarga = antes.split(":").slice(0, 3).join(":") !== clave.split(":").slice(0, 3).join(":");
    this.cargaPintada = clave;
    this.cargaEl.hidden = carga === null;
    if (!carga) return;
    this.cargaEl.dataset.estado = carga.estado;
    this.cargaEl.classList.toggle("carga--celebra", carga.celebra);
    this.cargaEl.innerHTML =
      dibujoDeLaCarga(carga.que, carga.estado, carga.celebra, frio?.copos) +
      (frio && frio.minutos !== null ? `<span class="carga__minutos">${minutosDeFrio(frio.minutos)}</span>` : "");
    // La animación, solo si cambió algo en vuelo: al aparecer, quieta.
    if (antes === "" || !cambioLaCarga) return;
    const anima = carga.celebra ? "carga--salta" : carga.estado !== "entera" ? "carga--sacude" : "";
    this.cargaEl.classList.remove("carga--salta", "carga--sacude");
    if (anima) {
      void this.cargaEl.offsetWidth;
      this.cargaEl.classList.add(anima);
    }
  }

  setMissionProgress(progress: { done: number; total: number } | null): void {
    this.progressState = progress;
    this.paintProgress();
  }

  private paintProgress(): void {
    if (!this.progress) return;
    const progress = this.progressState;
    this.progress.hidden = progress === null;
    if (!progress) return;

    this.progress.innerHTML = Array.from(
      { length: progress.total },
      (_, index) =>
        `<span class="progreso__punto${index < progress.done ? " progreso__punto--hecho" : ""}"></span>`,
    ).join("");
  }

  /**
   * Lo ganado en este vuelo: las partes de la hoja que llevan su visto.
   *
   * Se le da la lista entera y él marca las que falten: **las que ya estaban
   * no vuelven a entrar**, porque el visto nuevo entra con su animación y
   * rehacer la hoja entera haría saltar a todos a la vez, que es exactamente
   * lo contrario de «aparecen de uno en uno».
   */
  setGalones(lista: readonly Galon[]): void {
    this.galonesState = lista;
    this.paintGalones();
  }

  /**
   * **El grado de quien vuela**, que es lo que lleva la manga: sus barras y
   * su nombre. Lo pone el juego al empezar cada vuelo y al subir de grado.
   * Ver `barrasDe` en `flight/cuaderno.ts`.
   */
  ponerGrado(barras: number, clave: TranslationKey): void {
    this.gradoState = { barras, clave };
    this.paintGalones();
  }

  /** La manga del grado, con su nombre para quien no la ve. */
  private mangaDelGrado(alto: number, animarDesde?: number): string {
    const g = this.gradoState;
    return dibujarManga(
      g.barras,
      alto,
      t("manga.grado", { grado: t(g.clave) }),
      animarDesde ?? g.barras,
    );
  }

  private paintGalones(): void {
    if (!this.galones) return;
    const lista = this.galonesState;
    /*
     * **Hasta que no hay un visto, no hay nada**, ni la manga: este rincón es
     * de lo que el vuelo enciende, y en el teléfono comparte la fila de
     * arriba con la misión, el automático y el cinturón. Con el primer visto
     * sale la manga del grado —quién vuela— y al lado su hoja.
     */
    this.galones.hidden = lista.length === 0;
    if (!lista.length) {
      this.galones.innerHTML = "";
      this.hojaPintada = [];
      this.mangaDelHud = "";
      return;
    }
    let caja = this.galones.querySelector<HTMLElement>(".galones__manga");
    let papel = this.galones.querySelector<HTMLElement>(".galones__hoja");
    if (!caja || !papel) {
      this.galones.innerHTML =
        '<span class="galones__manga"></span><span class="galones__hoja"></span>';
      caja = this.galones.querySelector<HTMLElement>(".galones__manga")!;
      papel = this.galones.querySelector<HTMLElement>(".galones__hoja")!;
      this.mangaDelHud = "";
    }
    /*
     * La manga se rehace solo si cambia el grado o el idioma de su etiqueta, y
     * **sin animación**: las barras del grado no se ganan en este vuelo, y
     * verlas crecer con cada visto diría lo contrario.
     */
    const clave = `${this.gradoState.barras}|${t(this.gradoState.clave)}`;
    if (clave !== this.mangaDelHud) {
      caja.innerHTML = this.mangaDelGrado(MANGA_ALTO);
      this.mangaDelHud = clave;
    }
    papel.innerHTML = hoja(lista, { donde: "hud", yaEstaban: this.hojaPintada });
    this.hojaPintada = lista;
  }

  /**
   * El final del vuelo, con lo que se llevó puesto.
   *
   * Se enseña al apagar el motor, que es cuando un vuelo termina de verdad.
   * Van la manga del grado y la hoja de la instructora, grande —es lo que hay
   * que mirar—, con los vistos entrando de uno en uno; la frase solo aparece
   * en los peldaños que leen, y el nombre de cada parte de la hoja, también.
   * En Guyrami el dibujo y el visto **son** el mensaje.
   */
  mostrarFinDeVuelo(
    lista: readonly Galon[],
    frase: string,
    planoConTraza = "",
    reloj = "",
    conNombres: NombresDeLaHoja = frase ? "entero" : false,
    /**
     * «No volver a explicar», si toca: el final se explica en voz al salir, y
     * desde la segunda vez se ofrece dejar de hacerlo. Ver
     * `flight/explicacion-al-abrir.ts`.
     */
    noExplicar: { readonly conLetras: boolean } | null = null,
  ): void {
    if (!this.fin) return;
    this.ponerNoExplicarElFinal(noExplicar);
    this.ponerPlano(planoConTraza);
    this.ponerReloj(reloj);
    const final = reconocer(lista);
    const caja = pick(this.root, "fin-manga");
    caja.hidden = false;
    caja.innerHTML = `<span class="fin__mi-manga">${this.mangaDelGrado(MANGA_ALTO)}</span>${
      final.hoja ? hoja(lista, { donde: "fin", conNombres, yaEstaban: [] }) : ""
    }`;
    /*
     * La manga sola sale más grande que con la hoja al lado, y eso lo dice
     * esta clase y no un `:has(.hoja)`: con él en la hoja de estilos, cada
     * pieza que entraba debajo de `.hud` volvía a estilar todos los SVG del
     * juego. Ver `ui/si-cambia.ts`.
     */
    caja.classList.toggle("hay-hoja", caja.querySelector(".hoja") !== null);
    const texto = pick(this.root, "fin-frase");
    texto.textContent = frase;
    texto.hidden = !frase;
    const otra = pick(this.root, "fin-otra");
    otra.setAttribute("aria-label", t("fin.otra"));
    pick(this.root, "fin-otra-texto").textContent = frase ? t("fin.otra") : "";
    this.fin.classList.remove("fin--percance");
    this.fin.hidden = false;
    this.root.classList.add("hud--fin");
  }

  /**
   * Y el final que más importa: **has subido de grado**.
   *
   * Se enseña en la misma caja, con la manga del grado nuevo y su nombre.
   * Hasta hoy esto pasaba en silencio: se entraba al cuaderno un día
   * cualquiera y ya ponía «Comandante», que es tirar a la basura el único
   * momento del juego que de verdad significa algo.
   *
   * Va con la manga grande y sin cifras, como todo lo demás de esta pantalla:
   * la barra nueva, que entra creciendo, **es** el mensaje. `barrasAntes` son
   * las del grado de antes, que ya estaban cosidas y no se animan.
   */
  mostrarAscenso(barras: number, nombre: string, reloj = "", barrasAntes = 0): void {
    if (!this.fin) return;
    this.ponerReloj(reloj);
    // El ascenso se enseña solo: es el único momento del juego que pasa una
    // vez, y la traza del vuelo que lo ganó no le añade nada.
    this.ponerPlano("");
    const manga = pick(this.root, "fin-manga");
    manga.hidden = false;
    manga.classList.remove("hay-hoja");
    manga.innerHTML = `<span class="fin__mi-manga">${dibujarManga(
      barras,
      MANGA_ALTO,
      t("manga.grado", { grado: nombre || t(this.gradoState.clave) }),
      barrasAntes,
    )}</span>`;
    const texto = pick(this.root, "fin-frase");
    texto.textContent = nombre;
    texto.hidden = !nombre;
    texto.classList.add("fin__frase--ascenso");
    const otra = pick(this.root, "fin-otra");
    otra.setAttribute("aria-label", t("fin.otra"));
    pick(this.root, "fin-otra-texto").textContent = nombre ? t("fin.otra") : "";
    this.fin.classList.remove("fin--percance");
    this.fin.hidden = false;
    this.root.classList.add("hud--fin");
  }

  /**
   * El otro final: el percance.
   *
   * **Misma caja y mismo botón que el final bueno**, y eso es deliberado: un
   * niño aprende un sitio, no dos. Lo que cambia es el dibujo —la avioneta con
   * la hélice torcida, el del coche con cara de circunstancias— y que aquí no
   * hay hoja que enseñar, porque el vuelo no llegó a su sitio.
   *
   * Lo ganado **no se toca**: la hoja se queda en su rincón del HUD. Ver
   * `flight/percance.ts`.
   */
  mostrarPercance(dibujo: string, frase: string): void {
    if (!this.fin) return;
    this.ponerReloj("");
    // Un percance no enseña la traza: lo que hay que mirar es el dibujo de lo
    // que pasó, y una raya al lado solo repartiría la atención.
    this.ponerPlano("");
    const manga = pick(this.root, "fin-manga");
    manga.hidden = false;
    manga.innerHTML = dibujo;
    const texto = pick(this.root, "fin-frase");
    texto.textContent = frase;
    texto.hidden = !frase;
    const otra = pick(this.root, "fin-otra");
    otra.setAttribute("aria-label", t("fin.otra"));
    pick(this.root, "fin-otra-texto").textContent = frase ? t("fin.otra") : "";
    /*
     * **Y la flecha de volver a empezar, latiendo**: es el arreglo de un toque
     * de este lío, y la instructora ya lo dice —«Se rompió. Volvemos a
     * empezar»—, pero la flecha estaba quieta entre el dibujo y la frase. Se
     * apaga en los otros finales, que comparten caja. Ver `.fin--percance`.
     */
    this.fin.classList.add("fin--percance");
    this.fin.hidden = false;
    this.root.classList.add("hud--fin");
  }

  /**
   * **El final de un ejercicio de emergencia**, en la misma caja y con el
   * mismo botón de volver a empezar: un simulador se repite. El dibujo dice
   * cómo acabó —hecho, o a repetir— y la frase, que nunca es un reproche,
   * qué se practicó. Con la raya de por dónde se fue, como un vuelo. Ver
   * `flight/practica.ts`.
   */
  mostrarCierreDeEjercicio(dibujo: string, frase: string, planoConTraza = ""): void {
    if (!this.fin) return;
    this.ponerReloj("");
    this.ponerPlano(planoConTraza);
    const manga = pick(this.root, "fin-manga");
    manga.hidden = false;
    manga.innerHTML = dibujo;
    const texto = pick(this.root, "fin-frase");
    texto.textContent = frase;
    texto.hidden = !frase;
    const otra = pick(this.root, "fin-otra");
    otra.setAttribute("aria-label", t("fin.otra"));
    pick(this.root, "fin-otra-texto").textContent = frase ? t("fin.otra") : "";
    this.fin.classList.remove("fin--percance");
    this.fin.hidden = false;
    this.root.classList.add("hud--fin");
  }

  /**
   * Pone —o quita— la fila de avioncitos de las horas voladas.
   *
   * Vacía en el percance: ahí lo que hay que mirar es lo que pasó, y una fila
   * de premios al lado del avión roto es exactamente el mensaje contrario.
   */
  private ponerReloj(svg: string): void {
    const caja = optional(this.root, "fin-reloj");
    if (!caja) return;
    caja.innerHTML = svg;
    caja.hidden = !svg;
  }

  /**
   * Pone —o quita— el plano con la traza en la pantalla de fin de vuelo.
   *
   * El SVG lo trae hecho quien lo llama: aquí no se sabe de aeródromos. Ver
   * `plano()` en `ui/hangar.ts`.
   */
  private ponerPlano(svg: string): void {
    const hueco = pick(this.root, "fin-plano");
    hueco.innerHTML = svg;
    hueco.hidden = !svg;
  }

  /**
   * El destello grande y tenue, con lo que se le diga.
   *
   * Va por CSS —se pone la clase y se quita al acabar la animación— porque lo
   * único que hace es aparecer y desaparecer, y para eso el navegador ya sabe
   * hacerlo mejor que nosotros con un temporizador.
   */
  destellar(texto: string): void {
    const v1 = this.root.querySelector('[data-hud="v1"]');
    if (!v1 || !texto) return;
    v1.textContent = texto;
    // Dos letras ocupan media pantalla; cuatro no caben. El tamaño sale del
    // largo para que «09» y «Vr» se lean igual de grandes sin desbordar.
    (v1 as HTMLElement).style.fontSize =
      texto.length > 2 ? "min(24vw, 30vh)" : "";
    this.destelloRestante = DURA_EL_DESTELLO;
    v1.classList.remove("v1--suena");
    // Forzar el reflujo, que si no la animación no vuelve a empezar.
    void (v1 as HTMLElement).offsetWidth;
    v1.classList.add("v1--suena");
  }

  /**
   * **El vuelo siguiente**, en el panel del final: el mapa del país con la
   * raya de aquí al destino que se propone, el avión que sigue y, para quien
   * lee, «Seguir a…». `null` lo quita. Se pone después de enseñar el final y
   * se va con él. Ver `flight/siguiente-vuelo.ts`.
   */
  ofrecerElSiguiente(
    o: {
      readonly mapa: string;
      readonly texto: string;
      readonly etiqueta: string;
      readonly alTocar: () => void;
    } | null,
  ): void {
    const caja = optional(this.root, "fin-seguir");
    if (!caja) return;
    this.alSeguir = o?.alTocar ?? null;
    caja.hidden = !o;
    pick(this.root, "fin-seguir-mapa").innerHTML = o?.mapa ?? "";
    pick(this.root, "fin-seguir-texto").textContent = o?.texto ?? "";
    pick(this.root, "fin-seguir-boton").setAttribute("aria-label", o?.etiqueta ?? "");
  }

  private alSeguir: (() => void) | null = null;

  /** Y se quita. Otro vuelo, otra hoja. */
  /**
   * **«No volver a explicar», arriba a la derecha de la pantalla** y no dentro
   * del panel: el panel es el vuelo —el plano, la manga, la hoja— y esto es
   * otra cosa, pequeña y apartada. Fuera de él no pisa nada.
   */
  private ponerNoExplicarElFinal(que: { readonly conLetras: boolean } | null): void {
    this.fin?.querySelector(".fin__no-explicar")?.remove();
    if (!que) return;
    this.fin?.insertAdjacentHTML("afterbegin", botonDeNoExplicar(que.conLetras, "fin__no-explicar"));
  }

  /** Quién se entera de que no se quiere oír más la explicación del final. */
  onNoExplicarElFinal(fn: () => void): void {
    this.alNoExplicarElFinal = fn;
  }

  /** Y de que se cerró: lo que se estuviera explicando ya no lo mira nadie. */
  onCerrarElFinal(fn: () => void): void {
    this.alCerrarElFinal = fn;
  }

  private alNoExplicarElFinal: (() => void) | null = null;
  private alCerrarElFinal: (() => void) | null = null;

  cerrarFinDeVuelo(): void {
    const estaba = this.finPuesto;
    this.ofrecerElSiguiente(null);
    this.ponerNoExplicarElFinal(null);
    if (this.fin) this.fin.hidden = true;
    if (estaba) this.alCerrarElFinal?.();
    pick(this.root, "fin-frase").classList.remove("fin__frase--ascenso");
    this.root.classList.remove("hud--fin");
  }

  /** Si está puesto ahora mismo. Para el banco de pruebas. */
  get finPuesto(): boolean {
    return !!this.fin && !this.fin.hidden;
  }

  /**
   * Estado del sonido: el nivel, su etiqueta accesible y dónde va el
   * deslizador. Si no se dice, el deslizador se queda donde estaba.
   */
  setSoundLevel(
    nivel: AudioLevel["id"],
    label: string,
    mando = this.soundState.mando,
  ): void {
    this.soundState = { nivel, label, mando };
    this.paintSound();
  }

  /** Quién mueve el volumen cuando se arrastra el deslizador. */
  onVolumen(handler: (posicion: number, soltado: boolean) => void): void {
    this.volumenHandler = handler;
  }

  /** Quién vuelve a empezar cuando se toca el botón del final. */
  onOtroVuelo(handler: () => void): void {
    this.otroVuelo = handler;
  }

  private otroVuelo: (() => void) | null = null;

  /** Quién recibe el botón de freno táctil. */
  onBrake(handler: (pressed: boolean) => void): void {
    this.brakeHandler = handler;
  }

  /** Quién recibe los botones de motor: -1 baja, +1 sube, 0 suelta. */
  onThrottle(handler: (direction: number) => void): void {
    this.throttleHandler = handler;
  }

  private setBraking(pressed: boolean): void {
    this.brakeHandler?.(pressed);
  }

  /** El dedo que pisa el freno, para soltarlo solo cuando se levanta ése. */
  private dedoDelFreno: number | null = null;
  /** Y el que aprieta un botón del motor. */
  private dedoDelMotor: number | null = null;

  private soltarElMotor(): void {
    this.dedoDelMotor = null;
    this.throttleHandler?.(0);
  }

  /** De dónde sale el nombre de la tecla que se enseña para cada mando. */
  private teclaDe: ((accion: Accion) => string) | null = null;

  setKeySource(teclaDe: (accion: Accion) => string): void {
    this.teclaDe = teclaDe;
    this.tutor.setKeySource(teclaDe);
  }

  /** Quién abre la pantalla de mandos. */
  /**
   * Mide la barra de arriba y lo escribe donde la hoja lo pueda leer.
   *
   * Las tarjetas de dibujos flotan debajo de la barra, y la barra cambia de
   * alto: se parte en dos filas en cuanto los botones no caben, que en una
   * tablet de 720 px es siempre. Con la altura clavada a mano, ese día las
   * tarjetas se quedaban encima de los botones.
   *
   * Se vuelve a medir cuando cambia de tamaño —girar la tablet, abrir el
   * teclado del sistema— porque el número no es una constante: es una
   * consecuencia.
   */
  private medirLaBarra(): void {
    const barra = this.root.querySelector<HTMLElement>(".hud__arriba");
    if (!barra) return;
    /*
     * **Y lo ancha que es la columna de mandos**, para que el rincón de avisos
     * se ponga a su lado en las pantallas bajas. Se había escrito a mano —los
     * 116 de la tarjeta del destino— y la del motor mide 132 en un peldaño y
     * otra cosa en otro: el rincón quedaba encima del gas en ocho pantallas
     * de ocho. Cambia con lo que lleve puesto —el freno sale al tocar suelo—,
     * así que se observa.
     */
    const columna = this.root.querySelector<HTMLElement>(".hud__derecha");
    /*
     * **Y dónde acaba la columna de la pausa**, para la tarjeta de quien habla
     * del pasaje, que de pie va de lado a lado y empieza debajo de ella —ver
     * «El pasaje, de pie» en la hoja—. En la raíz del documento y en píxeles
     * de pantalla, sin `aPxDelHud`: quien la lee vive fuera del HUD y no va
     * con su `zoom`. Crece al encenderse el cinturón o la luz de llamada, así
     * que se observa con lo demás.
     */
    const vistas = this.root.querySelector<HTMLElement>(".hud__vistas");
    /*
     * **Y dónde acaban por la derecha los botones redondos de la izquierda**
     * —la cámara, la pausa y, antes de arrancar, la vuelta al avión y el
     * parte—, en píxeles del HUD, para que el subtítulo se aparte lo mismo de
     * los dos bordes y no se les ponga encima: con todo el ancho de la
     * pantalla se comía la pausa. Ver `--vistas-derecha` en la hoja.
     */
    const antes = this.root.querySelector<HTMLElement>(".antes");
    /*
     * **Primero se mide todo y después se escribe** (#198). Se medía la barra,
     * se escribía su alto, se medía la columna, se escribía, y lo mismo con
     * las vistas: cada medida detrás de una escritura le hacía rehacer al
     * navegador la maquetación del HUD entero, de 10 a 13 ms cada vez a ×4,
     * tres veces en cada salto de un campo a otro (ADR 0028, enmienda H263).
     * Nada de lo que se mide aquí —la barra, la columna y lo que lleva dentro,
     * las vistas, los botones de antes de arrancar— lee ninguna de las
     * variables que se escriben: las leen el rincón, el cuadro, el mapa y los
     * subtítulos. Así que medidas todas de una vez salen igual, y la
     * maquetación se hace una.
     */
    const medir = () => {
      const escala = escalaDe(this.root);
      const alPx = (px: number): number => Math.round(px / escala);
      const alto = alPx(barra.getBoundingClientRect().height);
      const caja = columna?.getBoundingClientRect();
      /*
       * **Y dónde acaba la columna por abajo**, para que de pie, en cabina, lo
       * que se lee empiece debajo de ella (ver «De pie, lo que se lee va
       * debajo de la columna de mandos» en la hoja). Lo de dentro y no la
       * caja, que en dos de fondo las tarjetas se salen de ella.
       */
      const columnaAbajo =
        columna && caja
          ? [...columna.children]
              .map((c) => c.getBoundingClientRect())
              .filter((c) => c.width > 0 && c.height > 0)
              .reduce((max, c) => Math.max(max, c.bottom), caja.height > 2 ? caja.bottom : 0)
          : 0;
      const cajaDeVistas = vistas?.getBoundingClientRect();
      const derecha = [vistas, antes]
        .map((e) => e?.getBoundingClientRect())
        .filter((c): c is DOMRect => !!c && c.width > 0 && c.height > 0)
        .reduce((max, c) => Math.max(max, c.right), 0);
      /*
       * **Y hasta dónde bajan**, para apartarse de ellos solo donde llegan.
       * En una tablet de 900 × 600 la barra se parte en dos filas y los
       * botones de la columna de la pausa acaban por encima del subtítulo:
       * apartado de ella igual, el hueco a la izquierda del rincón se quedaba
       * en 320 píxeles y la orden de la torre, en ocho líneas. Se miden los
       * botones y no sus cajas: medidas las cajas, en esa tablet bajaban
       * hasta el subtítulo y los botones no. Ver `--aparte-arriba`.
       */
      const bajan = [vistas, antes]
        .flatMap((e) => (e ? [...e.querySelectorAll("button")] : []))
        .map((b) => b.getBoundingClientRect())
        .filter((c) => c.width > 0 && c.height > 0)
        .reduce((max, c) => Math.max(max, c.bottom), 0);
      return {
        alto,
        columna: caja
          ? {
              ancho: alPx(caja.width),
              /*
               * **Y dónde empieza por la izquierda**, para que en cabina la
               * lámpara y el subtítulo acaben antes de la tarjeta del gas y
               * del freno: iban de lado a lado y les pasaban por encima. El
               * ancho no basta, que en el teléfono la columna no llega al
               * borde —le queda a la derecha la palanca del gas—.
               */
              izquierda: caja.width > 2 ? alPx(caja.left) : null,
              abajo: alPx(columnaAbajo),
            }
          : null,
        vistasAbajo: cajaDeVistas && cajaDeVistas.height > 0 ? Math.round(cajaDeVistas.bottom) : null,
        derecha: alPx(derecha),
        bajan: alPx(bajan),
      };
    };
    /*
     * En quien las lee y no en la raíz, que rehacía el estilo del HUD entero
     * (H297): ver `ui/medidas-del-hud.ts`. `--vistas-abajo` la leen la tarjeta
     * de quien habla y la siesta del pasaje, que no viven en el HUD.
     */
    const escribirTodo = (m: ReturnType<typeof medir>): void => {
      escribirMedidas(this.root, {
        ...(m.alto > 0 ? { "--alto-de-la-barra": `${m.alto}px` } : {}),
        ...(m.columna
          ? {
              "--columna-ancho": `${m.columna.ancho}px`,
              "--columna-izquierda": m.columna.izquierda !== null ? `${m.columna.izquierda}px` : null,
              "--columna-abajo": `${m.columna.abajo}px`,
            }
          : {}),
        "--vistas-derecha": `${m.derecha}px`,
        "--vistas-bajan": `${m.bajan}px`,
      });
      if (m.vistasAbajo !== null)
        document.documentElement.style.setProperty("--vistas-abajo", `${m.vistasAbajo}px`);
    };
    escribirTodo(medir());
    this.barraObservada?.disconnect();
    if (typeof ResizeObserver === "undefined") return;
    const rincon = this.root.querySelector(".rincon");
    this.barraObservada = new ResizeObserver(() => {
      escribirTodo(medir());
      /*
       * Y lo que ocupa todo lo de arriba, que también cambia: se medía una
       * sola vez al pintar, y los botones que se encienden después —el
       * piloto automático, el cinturón— parten la barra en dos filas. En un
       * teléfono, `--arriba-alto` se quedaba en la primera y los subtítulos
       * caían encima de la segunda. Mide también el rincón.
       */
      this.reservarArriba();
      // Y lo que se toca ha cambiado de sitio o de tamaño: otro reparto.
      this.repartidor?.pedir(true);
    });
    this.barraObservada.observe(barra);
    if (columna) this.barraObservada.observe(columna);
    if (rincon) this.barraObservada.observe(rincon);
    if (vistas) this.barraObservada.observe(vistas);
    // Se va al arrancar, y con ella el sitio que le dejaba el subtítulo.
    if (antes) this.barraObservada.observe(antes);
    /*
     * Y el tutor, que en cabina va debajo del rincón: el subtítulo empieza a
     * la derecha de los dos (`--rincon-derecha`, en `escribirRincon`), y el
     * tutor sale y se va con cada tecla que toca.
     */
    const tutor = this.root.querySelector('[data-hud="tutor"]');
    if (tutor) this.barraObservada.observe(tutor);
  }

  /**
   * **Lo que ocupa el subtítulo de alto**, para que la lámpara de la torre
   * baje lo que de verdad ocupa y no una línea contada a mano.
   *
   * Los dos viven debajo de la barra, el subtítulo primero, y la lámpara
   * bajaba 36 píxeles cuando había subtítulo: lo que mide una línea. Desde que
   * el subtítulo usa el ancho que tiene es más difícil que se parta, pero una
   * frase larga de la instructora sigue ocupando dos, y la lámpara se
   * encendía encima de la segunda. Están en cajas distintas —el subtítulo
   * vive con el aviso, abajo en el marcado—, así que no los puede apilar el
   * navegador: se mide y se escribe en `--subtitulo-alto`.
   *
   * Solo cuando cambia, que es cuando la instructora empieza o acaba una
   * frase: una variable que cambia hace mirar otra vez el estilo de todo lo
   * que cuelga de donde se escribe, que son quienes la leen
   * (`ui/medidas-del-hud.ts`). `offsetHeight` ya viene en los
   * píxeles del HUD (ver `aPxDelHud`), y vacío no ocupa nada.
   *
   * En cabina no lo lee nadie: allí la lámpara va encima del subtítulo y no
   * debajo. Ver `medirLaLampara`.
   */
  private medirElSubtitulo(): void {
    const hint = this.hint;
    let escrito = "";
    const escribir = (): void => {
      const alto = `${hint.offsetHeight}px`;
      if (alto === escrito) return;
      escrito = alto;
      escribirMedida(this.root, "--subtitulo-alto", alto);
      this.repartidor?.pedir(true);
    };
    escribir();
    this.subtituloObservado?.disconnect();
    if (typeof ResizeObserver === "undefined") return;
    this.subtituloObservado = new ResizeObserver(escribir);
    this.subtituloObservado.observe(hint);
  }

  /**
   * **Lo que ocupa la lámpara de la torre de alto**, con su respiro, para que
   * en cabina lo que va debajo de ella —la tarjeta de la orden y el
   * subtítulo— se aparte lo que de verdad mide.
   *
   * En cabina la franja de encima de la visera no da para la lámpara al lado
   * de la tarjeta de la orden: la lámpara va arriba, de lado a lado hasta la
   * columna de mandos, y la tarjeta y el subtítulo empiezan donde ella acaba.
   * Están en cajas distintas, así que no los puede apilar el navegador. La
   * orden ocupa una línea en el portátil y tres en una tablet de 900, así que
   * no vale un número escrito a mano: se mide, y apagada no ocupa nada.
   *
   * Sustituye a `--torre-ancho`, que se escribía en cada luz que se ponía y no
   * lo leía nadie desde que la tarjeta se fue al rincón. Solo cuando cambia,
   * como el subtítulo.
   */
  private medirLaLampara(): void {
    const torre = this.torre;
    if (!torre) return;
    let escrito = "";
    const escribir = (): void => {
      const alto = torre.hidden ? "0px" : `${torre.offsetHeight + 8}px`;
      if (alto === escrito) return;
      escrito = alto;
      escribirMedida(this.root, "--torre-alto", alto);
      this.repartidor?.pedir(true);
    };
    escribir();
    this.torreObservada?.disconnect();
    if (typeof ResizeObserver === "undefined") return;
    this.torreObservada = new ResizeObserver(escribir);
    this.torreObservada.observe(torre);
  }

  /**
   * **Reparte ya lo que se lee**, sin esperar al fotograma que viene. Para los
   * bancos, que encienden el aviso y la lámpara a mano mientras el juego los
   * apaga en cada fotograma: así miden el reparto del estado que han puesto y
   * no el de un fotograma a medias. El juego no lo necesita: lo suyo no cambia
   * entre fotograma y fotograma.
   */
  repartirAhora(): Record<string, string> | null {
    return this.repartidor?.ahora() ?? null;
  }

  /**
   * **Dónde cae la brújula del parabrisas en la pantalla**, desde el asiento,
   * en píxeles de pantalla; `null` sin ella o fuera de la cabina (H31a).
   *
   * Es lo único del panel que cuelga arriba, donde va lo que se lee del HUD, y
   * en el teléfono apaisado la tarjeta de la orden, en la fila de arriba, le
   * llegaba encima. No se arregla en el encuadre, como la fila de botones de
   * la tablet (ADR 0031, H26q): la tarjeta va y viene, y la cámara saltaría
   * con cada una. Se arregla en el reparto, que la esquiva como a un botón:
   * la tarjeta se estrecha en su sitio, el subtítulo y la radio buscan otra
   * fila. Lo pone el juego dos veces por segundo (`Game.dondeCaeLaBrujula`).
   */
  ponerLaBrujula(caja: Caja | null): void {
    this.brujula = caja;
    this.repartidor?.ponerLoDelAvion(caja ? [caja] : []);
  }

  /** Lo de `ponerLaBrujula`, para los bancos. */
  get cajaDeLaBrujula(): Caja | null {
    return this.brujula;
  }

  /** Lo que se ha llevado el reparto desde que se pintó el HUD. Para los bancos. */
  gastoDelReparto(): Repartidor["gasto"] | null {
    return this.repartidor?.gasto ?? null;
  }

  /**
   * Los dos momentos del despegue, para quien quiera sonarlos o decirlos.
   *
   * El destello lo pone el HUD porque es pintura; **el sonido y la voz no son
   * suyos**, y hasta hoy no salían de ningún sitio: V1 se marcaba solo
   * quitando el botón del freno y con un destello mudo. Ver #105.
   */
  onVelocidades(handler: (cual: "V1" | "Vr") => void): void {
    this.velocidadesHandler = handler;
  }

  onKeys(handler: () => void): void {
    this.keysHandler = handler;
  }

  /** El botón de cámara: lo mismo que la tecla C, pero con el dedo. */
  onCamara(handler: () => void): void {
    this.camaraHandler = handler;
  }

  /** Y el de pausa, que no tenía tecla ni botón. */
  onPausa(handler: () => void): void {
    this.pausaHandler = handler;
  }

  /** El de adelantar de la escena de pasaje. Ver `ponerAdelantar`. */
  onAdelantar(handler: () => void): void {
    this.adelantarHandler = handler;
  }

  /** El «ya lo sé» del ⏩, solo si cambia. Ver `ponerAdelantar`. */
  private ponerElYaLoSeDelAdelanto(conLetras: boolean | null): void {
    if (conLetras === this.yaLoSeDelAdelanto) return;
    this.yaLoSeDelAdelanto = conLetras;
    const hueco = this.root.querySelector<HTMLElement>(".adelantar__ya-lo-se");
    if (!hueco) return;
    hueco.hidden = conLetras === null;
    hueco.innerHTML = conLetras === null ? "" : botonDeNoExplicar(conLetras, "", 'data-hud="adelantar-ya-lo-se"');
  }

  /** Y su «ya lo sé»: que Ara no lo explique más. Ver `ponerAdelantar`. */
  onNoExplicarElAdelanto(handler: () => void): void {
    this.noExplicarElAdelantoHandler = handler;
  }

  /**
   * **El botón ⏩ del modo rápido**: si sale, si está puesto —encendido en
   * ocre—, si el vuelo corre ahora —las flechas corren— y si se acaba de
   * apagar solo al empezar la llegada: entonces vuelve a su estado de siempre
   * y, un momento después, se va, que se note sin una palabra. `null` fuera de
   * la escena de pasaje. Se mira cada fotograma, así que solo se toca el DOM
   * si cambia algo.
   */
  ponerAdelantar(
    e: {
      readonly sale: boolean;
      readonly puesto: boolean;
      readonly corre: boolean;
      readonly seVa: boolean;
      /** Mientras Ara lo explica, `suena`: el botón late. */
      readonly explica?: "suena" | "acaba" | null;
      /** «Ya lo sé» al lado, y si lleva la palabra; `null`, sin él. */
      readonly yaLoSe?: boolean | null;
    } | null,
  ): void {
    this.botonAdelantar ??= this.root.querySelector<HTMLButtonElement>('[data-hud="adelantar"]');
    const b = this.botonAdelantar;
    if (!b) return;
    const sale = !!e?.sale;
    const puesto = sale && !!e?.puesto;
    if ((b.getAttribute("aria-pressed") === "true") !== puesto) b.setAttribute("aria-pressed", String(puesto));
    b.classList.toggle("adelantar--puesto", puesto);
    b.classList.toggle("adelantar--corre", puesto && !!e?.corre);
    // Mientras Ara dice qué es, late: lo que se nombra se señala, que no lee quien más lo necesita.
    b.classList.toggle("adelantar--se-explica", sale && !puesto && e?.explica === "suena");
    this.ponerElYaLoSeDelAdelanto(sale && !puesto ? (e?.yaLoSe ?? null) : null);
    if (sale) {
      if (this.adelantarSeVa !== null) {
        clearTimeout(this.adelantarSeVa);
        this.adelantarSeVa = null;
        b.classList.remove("adelantar--se-va");
      }
      if (b.hidden) b.hidden = false;
      return;
    }
    // Se acaba de apagar solo, y estaba a la vista: se queda un momento como siempre, y se va.
    if (e?.seVa && !b.hidden && this.adelantarSeVa === null) {
      b.classList.add("adelantar--se-va");
      this.adelantarSeVa = setTimeout(() => {
        b.hidden = true;
        b.classList.remove("adelantar--se-va");
      }, SE_VA_EL_ADELANTAR);
      return;
    }
    if (this.adelantarSeVa === null && !b.hidden) b.hidden = true;
  }

  /** Los de antes de volar. Ver `ponerAntesDeVolar`. */
  onAntesDeVolar(handler: (que: "vuelta" | "tiempo") => void): void {
    this.antesHandler = handler;
  }

  /**
   * **Los botones de antes de volar**: cuáles se ven, y si alguno pide que lo
   * miren; sin `ver`, se esconden. La vuelta late hasta que se hace; el tiempo,
   * en ámbar, si algo del día pasa del límite de este avión.
   */
  ponerAntesDeVolar(
    ver: boolean,
    vuelta: boolean,
    vueltaHecha: boolean,
    tiempoAvisa: boolean,
  ): void {
    // Un número y no un objeto: se llama en cada paso del vuelo.
    const clave = ver ? 1 + (vuelta ? 2 : 0) + (vueltaHecha ? 4 : 0) + (tiempoAvisa ? 8 : 0) : 0;
    if (clave === this.antesPuesto) return;
    this.antesPuesto = clave;
    const caja = this.root.querySelector<HTMLElement>('[data-hud="antes"]');
    if (!caja) return;
    caja.hidden = !ver;
    const botonDeVuelta = caja.querySelector<HTMLElement>('[data-hud="antes-vuelta"]');
    const botonDelTiempo = caja.querySelector<HTMLElement>('[data-hud="antes-tiempo"]');
    if (botonDeVuelta) {
      botonDeVuelta.hidden = !vuelta;
      botonDeVuelta.classList.toggle("antes__boton--late", vuelta && !vueltaHecha);
    }
    botonDelTiempo?.classList.toggle("antes__boton--avisa", tiempoAvisa);
  }

  /** El de las gafas de sol. Ver `flight/gafas.ts`. */
  onGafas(handler: () => void): void {
    this.gafasHandler = handler;
  }

  /** El de las gafas de física. Ver `flight/gafas-de-fisica.ts`. */
  onFisica(handler: () => void): void {
    this.fisicaHandler = handler;
  }

  /**
   * **Las gafas de física**: si hay botón —solo con un modelo que calcula
   * fuerzas— y si están puestas. Un interruptor, con `aria-pressed` y el mismo
   * encendido que las de sol. La cuña no sale aquí: la enseña `ponerCuna`, que
   * sabe además si se está mirando desde fuera.
   */
  setFisica(hay: boolean, puestas: boolean): void {
    this.fisicaState = { hay, puestas };
    this.fisica.hidden = !hay;
    this.fisica.setAttribute("aria-pressed", String(hay && puestas));
    this.fisica.classList.toggle("fisica-boton--puestas", hay && puestas);
    if ((!hay || !puestas) && !this.cuna.hidden) {
      this.cuna.hidden = true;
      this.repartidor?.pedir(true);
    }
  }

  /**
   * **La cuña del ángulo de ataque**, leída del modelo en cada fotograma: el
   * ángulo, rad, y su color (`colorDeLaCuna`), o `null` para esconderla. Solo
   * toca el DOM cuando cambia algo que se ve: una décima de grado en el dibujo,
   * un grado en la cifra.
   */
  ponerCuna(alpha: number | null, color: ColorDeLaCuna = "normal"): void {
    /*
     * **Y no con los botones de antes de volar**: la vuelta al avión y el
     * tiempo de hoy van en la misma fila, a la derecha del botón de las gafas,
     * y la cuña les caía encima y les tapaba el dibujo. En el puesto, parado,
     * tampoco hay aire que dé un ángulo de ataque: la cuña sale cuando se deja
     * el puesto, que es cuando esos botones se van.
     */
    const ver =
      alpha !== null && this.fisicaState.hay && this.fisicaState.puestas && this.antesPuesto <= 0;
    if (this.cuna.hidden === ver) {
      this.cuna.hidden = !ver;
      // Lo que se lee se aparta de ella: ver `ui/reparto.ts`.
      this.repartidor?.pedir(true);
    }
    if (!ver || alpha === null) return;
    const p = this.cunaPintada;
    /*
     * El dibujo, solo con `transform`: la línea por la que va el avión gira el
     * ángulo, y la cuña es medio disco girado dentro de la mitad que le toca
     * —la de abajo con el ángulo positivo—, que deja a la vista justo el trozo
     * entre el eje y la línea. Una décima de grado, que menos no se ve.
     */
    const a = giroDeLaCuna(alpha);
    if (!(Math.abs(a - p.alpha) < 0.1)) {
      p.alpha = a;
      const abajo = a >= 0;
      if (this.cunaArriba.hidden === !abajo) {
        this.cunaArriba.hidden = abajo;
        this.cunaAbajo.hidden = !abajo;
      }
      const disco = (abajo ? this.cunaAbajo : this.cunaArriba).firstElementChild as HTMLElement;
      disco.style.transform = `rotate(${(abajo ? a - 180 : a).toFixed(2)}deg)`;
      this.cunaAire.style.transform = `rotate(${a.toFixed(2)}deg)`;
    }
    if (color !== p.color) {
      p.color = color;
      for (const mitad of [this.cunaAbajo, this.cunaArriba])
        (mitad.firstElementChild as HTMLElement).className = `cuna__disco cuna--${color}`;
      this.cuna.dataset.color = color;
    }
    const texto = canalesDe(this.escalera).cifra;
    if (texto !== p.texto) {
      p.texto = texto;
      this.cunaTexto.hidden = !texto;
    }
    // La cifra, cuatro veces por segundo como mucho: un texto que cambia sí
    // obliga a maquetar, y una cifra que baila más deprisa no se lee.
    const grados = Math.round((alpha * 180) / Math.PI);
    const ahora = performance.now();
    if (texto && grados !== p.grados && ahora - p.cuando > 250) {
      p.grados = grados;
      p.cuando = ahora;
      this.cunaValor.textContent = `${grados}°`;
    }
  }

  /**
   * **La curva de potencia de las gafas**, ya en píxeles (`trazosDeLaCurva`), o
   * `null` para quitarla. Se llama cuando cambia lo que la mueve, no en cada
   * imagen: reescribir un trazo de SVG sí cuesta.
   *
   * Lo que se lee crece con el peldaño como todo lo demás (`claveDelAviso` y
   * `canalesDe`): en el del dibujo, ni una letra; en el de la palabra, «Motor»;
   * desde el de las cifras, la glosa de las dos curvas y el eje de velocidades
   * con la del fondo en nudos y su rótulo de cabina, IAS kt, sin traducir.
   */
  ponerCurva(
    c: { readonly necesaria: string; readonly disponible: string; readonly fondo: number; readonly fondoKt: number } | null,
  ): void {
    if (c === null) {
      this.curva.hidden = true;
      return;
    }
    this.curva.hidden = false;
    this.curvaNecesaria.setAttribute("d", c.necesaria);
    this.curvaDisponible.setAttribute("d", c.disponible);
    const x = c.fondo.toFixed(1);
    this.curvaMarca.setAttribute("x1", x);
    this.curvaMarca.setAttribute("x2", x);
    const peldano = this.escalera;
    const glosa = claveDelAviso(peldano, "hud.fisica.potencia", "hud.fisica.potencia.corta");
    const cifras = canalesDe(peldano).cifra;
    this.curvaGlosa.hidden = glosa === null;
    if (glosa !== null) this.curvaGlosaNecesaria.textContent = t(glosa as TranslationKey);
    this.curvaGlosaDisponible.hidden = !cifras;
    this.curvaEje.hidden = !cifras;
    if (cifras) {
      this.curvaFondoCifra.textContent = String(Math.round(c.fondoKt));
      this.curvaFondoCifra.style.left = `${x}px`;
    }
    this.curvaPintada.peldano = peldano;
  }

  /**
   * **El punto del avión en la curva**, px dentro del dibujo (`dondeVaElPunto`):
   * en cada imagen, pero solo con `transform` y solo si se ha movido un cuarto
   * de píxel, que menos no se ve.
   */
  ponerPuntoDeLaCurva(x: number, y: number): void {
    const p = this.curvaPintada;
    if (Math.abs(x - p.x) < 0.25 && Math.abs(y - p.y) < 0.25) return;
    p.x = x;
    p.y = y;
    this.curvaPunto.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
  }

  /** Si el peldaño ha cambiado desde que se escribió la curva: entonces se reescribe. */
  curvaDeOtroPeldano(): boolean {
    return this.curvaPintada.peldano !== this.escalera;
  }

  /** El de «qué hay que hacer». Ver `ui/pantalla-mision.ts`. */
  onMision(handler: () => void): void {
    this.misionHandler = handler;
  }

  /**
   * Qué más hay que cerrar al abrir el plano o el tiempo.
   *
   * El panel de la misión no lo lleva el HUD —lo lleva `Game`— pero es la
   * tercera lámina de las que solo puede haber una a la vez.
   */
  alAbrirUnaLamina(cb: () => void): void {
    this.otraLamina = cb;
  }

  /**
   * Enseña o esconde el botón de la misión.
   *
   * Nace escondido: sin misión no hay nada que mirar, y un botón que abre un
   * panel vacío enseña que el juego está roto. La misma regla que los galones
   * y que las gafas de sol.
   */
  setMisionVisible(hay: boolean): void {
    this.misionState = hay;
    this.mision.hidden = !hay;
  }

  /**
   * Enseña o esconde el botón de las gafas, y dice si están puestas.
   *
   * `aria-pressed` y no una etiqueta que cambie: es un interruptor, y un
   * lector de pantalla ya sabe decir «gafas de sol, activado». Cambiarle el
   * nombre según el estado —«ponerse» / «quitarse»— es lo que hace que un
   * lector diga dos cosas distintas sobre el mismo botón.
   */
  setGafas(ganadas: boolean, puestas: boolean): void {
    this.gafasState = { ganadas, puestas };
    this.gafas.hidden = !ganadas;
    this.gafas.setAttribute("aria-pressed", String(puestas));
    this.gafas.classList.toggle("gafas-boton--puestas", puestas);
  }

  /**
   * La luz de la torre: verde, roja o apagada.
   *
   * Apagada quiere decir que ahora mismo la torre no tiene nada que decirte,
   * que es lo normal durante casi todo el vuelo.
   */
  /**
   * Dónde está el compensador, de −1 a 1.
   *
   * Se enseña **solo cuando hay instrumentos**: en el peldaño del dibujo el
   * avión lo vuela el modelo sencillo, donde el cabeceo no es un timón sino
   * directamente cuánto sube, y ahí un compensador no compensa nada. Ver
   * `ControlInputs.trim`.
   *
   * Y se esconde en el centro, que es lo que hace que se vea cuando no lo
   * está: un indicador siempre encendido es un indicador que no se mira.
   */
  setTrim(
    valor: number,
    /*
     * **Y la franja de despegue**, en tierra antes de correr: la de la marca de
     * despegue de su indicador, que en el de un reactor es verde. Con ella el
     * indicador sale aunque la aguja esté en el centro, que es justo cuando
     * hace falta verla: la lista pide llevar la aguja ahí. `null` el resto del
     * vuelo. Ver `flight/compensador-de-despegue.ts`.
     */
    franja: { readonly desde: number; readonly hasta: number } | null = null,
  ): void {
    const caja = this.root.querySelector<HTMLElement>('[data-hud="trim"]');
    const marca = this.root.querySelector<HTMLElement>('[data-hud="trim-marca"]');
    if (!caja || !marca) return;
    const hay =
      this.instruments !== "none" &&
      (Math.abs(valor) > 0.005 || this.trimRecienTocado || franja !== null);
    esconder(caja, !hay);
    const banda = this.root.querySelector<HTMLElement>('[data-hud="trim-franja"]');
    if (banda) {
      esconder(banda, !hay || franja === null);
      if (hay && franja) {
        // En la escala de la aguja: arriba es morro arriba, y de ahí el signo.
        const enLaVia = (t: number): number => Math.max(-1, Math.min(1, -t * ESCALA_DEL_TRIM));
        banda.style.setProperty("--franja-arriba", String(enLaVia(franja.hasta)));
        banda.style.setProperty("--franja-abajo", String(enLaVia(franja.desde)));
      }
    }
    if (!hay) return;
    const v = Math.max(-1, Math.min(1, valor));
    /*
     * Arriba en la escala es morro arriba, así que el signo se invierte: en
     * pantalla la Y crece hacia abajo.
     *
     * **Y la vía enseña lo que se usa, no el recorrido entero.** Volando se
     * usan unas décimas —ver `PASO_DE_UN_TOQUE`—, y con la escala de punta a
     * punta la aguja se quedaba a un par de píxeles del centro todo el vuelo:
     * un indicador que no se mueve no indica. De la raya del centro a cada
     * punta va media unidad, y de ahí para fuera la aguja se queda en el tope.
     */
    marca.style.setProperty(
      "--trim",
      String(Math.max(-1, Math.min(1, -v * ESCALA_DEL_TRIM))),
    );
    poner(
      caja,
      "aria-label",
      `${t(v > 0 ? "hud.trimArriba" : "hud.trimAbajo")} ${Math.round(Math.abs(v) * 100)}%`,
    );
  }

  /** Si acaba de haber un toque del compensador. Ver `pasoDelCompensador`. */
  private trimRecienTocado = false;
  private trimPasoReloj: ReturnType<typeof setTimeout> | null = null;

  /**
   * **Un toque corto del compensador, que se tiene que ver.**
   *
   * El paso es pequeño a propósito —ver `PASO_DE_UN_TOQUE`— y la aguja apenas
   * se mueve un píxel, así que el indicador enseña además **la flecha del
   * paso**, hacia donde se ha ido, durante medio segundo. Y sale aunque el
   * compensador haya vuelto justo al centro: el toque que lo centra también
   * es un toque.
   */
  pasoDelCompensador(sentido: number): void {
    const caja = this.root.querySelector<HTMLElement>('[data-hud="trim"]');
    if (!caja || this.instruments === "none") return;
    this.trimRecienTocado = true;
    caja.hidden = false;
    caja.classList.remove("trim--paso-arriba", "trim--paso-abajo");
    // Se fuerza un repintado para que dos toques seguidos vuelvan a animar.
    void caja.offsetWidth;
    caja.classList.add(sentido > 0 ? "trim--paso-arriba" : "trim--paso-abajo");
    if (this.trimPasoReloj) clearTimeout(this.trimPasoReloj);
    this.trimPasoReloj = setTimeout(() => {
      this.trimRecienTocado = false;
      caja.classList.remove("trim--paso-arriba", "trim--paso-abajo");
    }, 600);
  }

  /**
   * **La marca del motor: dónde va el gas que toca**, de 0 a 1, o `null` si
   * ahora no hay una que sea verdad. La cuenta la decide
   * `flight/gas-que-toca.ts`; aquí solo se pinta.
   *
   * En el peldaño de los pequeños, con la altura en manos de quien vuela, es
   * el gas que **mantiene el nivel**: el motor *es* la velocidad y hay un
   * punto exacto en el que el avión ni sube ni baja —por encima sube solo,
   * por debajo planea—. Esa es la lección entera de ese peldaño y no había
   * nada que la señalara: «no puedo estabilizar el avión, o sube o baja, pero
   * las flechas no me lo mantienen estable». Con la marca puesta se ve, y se
   * entiende sin una palabra.
   *
   * Y cuando algo sostiene la altura —la nivelada, el automático— o en la
   * final, es el gas que da **la velocidad de la marca rosa**: arriba, el gas
   * de crucero. «Ya estamos arriba: gas de crucero, hasta la marca del
   * motor» necesitaba una marca a la que llevarlo. En el modelo completo sale
   * nivelado o en la final —la referencia de empuje de una cabina de
   * verdad—, y subiendo o bajando se apaga: ahí la velocidad la lleva el
   * morro, y una marca de nivelar mentiría.
   */
  ponerGasDeNivel(fraccion: number | null): void {
    this.gasDeNivel = fraccion;
    const m = this.root.querySelector<HTMLElement>('[data-hud="gas-nivel"]');
    if (!m) return;
    m.hidden = fraccion === null;
    if (fraccion !== null)
      m.style.setProperty("--nivel", `${Math.round(fraccion * 100)}%`);
  }

  /** Se recuerda: `render()` rehace el marcado. Ver `ponerGasDeNivel`. */
  private gasDeNivel: number | null = null;

  /**
   * **Quién lleva el gas**, si no lo lleva quien vuela: `avion` con los gases
   * automáticos puestos, `ayuda` cuando lo lleva la instructora en la final de
   * Guyrami, `null` si es de quien vuela. El dibujo sale en la tarjeta del
   * motor, en los cuatro peldaños: es el canal que no se retira. Ver
   * `sostenerLaVelocidadDeLaFinal` en `game.ts`.
   */
  ponerQuienLlevaElGas(quien: "avion" | "ayuda" | null): void {
    this.quienLlevaElGas = quien;
    const m = this.root.querySelector<HTMLElement>('[data-hud="gas-quien"]');
    if (!m) return;
    m.hidden = quien === null;
    if (quien === null) {
      m.removeAttribute("data-quien");
      m.removeAttribute("aria-label");
      m.removeAttribute("title");
    } else {
      const dice = t(quien === "avion" ? "hud.gasDelAvion" : "hud.gasDeLaAyuda");
      m.dataset.quien = quien;
      m.setAttribute("aria-label", dice);
      m.title = dice;
    }
    m.closest(".motor")?.classList.toggle("motor--lo-llevan", quien !== null);
  }

  /** Se recuerda: `render()` rehace el marcado. Ver `ponerQuienLlevaElGas`. */
  private quienLlevaElGas: "avion" | "ayuda" | null = null;

  /**
   * **El avión de la palanca late tres veces** (H207): los gases acaban de
   * cambiar de modo y la palanca se va sola al ralentí o al empuje de subida.
   * Es lo que se ve sin leer, en todos los peldaños; el FMA lo dice con su
   * recuadro desde el de las letras. Ver `Game.leerElCambioDeModo`.
   */
  latirQuienLlevaElGas(): void {
    /*
     * Las dos palancas: la de la tarjeta del motor y, en el teléfono, la de
     * la pantalla, que es la que se ve allí. Su punto late con un aro.
     */
    const latir = (el: HTMLElement | null, clase: string): void => {
      if (!el || el.hidden) return;
      el.classList.remove(clase);
      // Sin un reflujo en medio, quitar y poner la clase no rearranca el latido.
      void el.offsetWidth;
      el.classList.add(clase);
      el.addEventListener("animationend", () => el.classList.remove(clase), { once: true });
    };
    latir(this.root.querySelector<HTMLElement>('[data-hud="gas-quien"]'), "motor__quien--late");
    latir(document.querySelector<HTMLElement>('#tactil [data-touch="throttle"]'), "pad--late");
  }

  /**
   * **Si el FMA se puede leer ahora**: el peldaño de las letras, el cuadro a
   * la vista y, en el teléfono, con la pantalla de vuelo en grande, que es la
   * única manera de que salga allí. Para que la instructora no diga «arriba
   * dice FLCH» de algo que no se ve. Ver `Game.leerElCambioDeModo`.
   */
  get seLeeElFma(): boolean {
    if (peldanoDe(this.instruments) < LETRAS_DESDE) return false;
    if (this.cuadroBajado || this.enCabina()) return false;
    return !ahoraEsTelefonoApaisado() || this.grande === "actitud";
  }

  /** Si la radio está callada. Ver `ponerSinRadio`. */
  private sinRadio = false;

  /**
   * **La radio callada** (H71, el fallo de radio): la tira de la radio no
   * escribe nada —no hay radio con qué oírlo— y la lámpara de la torre se
   * enciende grande y sin letras, que lo que dice es su color y si destella.
   * Se apaga la tira que hubiera puesta. Ver `seCallaLaRadio` en `game.ts`.
   */
  ponerSinRadio(sin: boolean): void {
    this.sinRadio = sin;
    this.torre?.classList.toggle("torre--sin-radio", sin);
    if (sin && this.radioCaja) {
      this.radioEnCola.length = 0;
      esconder(this.radioCaja, true);
    }
  }

  setLuzDeTorre(
    /**
     * Y «rodar» son los destellos verdes, «autorizado para rodaje»: la de quien
     * remonta la pista antes de despegar (H41h). Verde, con la flecha de
     * seguir, y parpadeando; con su orden escrita, «regreso por pista 34»
     * (H41i), donde se lee. Ver `flight/luz-de-la-salida.ts`.
     */
    luz: "verde" | "roja" | "rodar" | null,
    /**
     * Qué dice la luz roja cuando no es la del punto de espera.
     *
     * La roja nació en tierra, mirándola desde el punto de espera, y por eso
     * dice «mantenga fuera de pista». La orden de irse al aire la enciende
     * **en el aire**, y ahí esa orden no quiere decir nada: se leía volando
     * sobre unos cerros, con la pista fuera de la pantalla. En el aire no se
     * espera: se sube y se vuelve a probar.
     */
    rojaDice: "esperar" | "alAire" = "esperar",
    /**
     * Quién es el que oye la luz. Las frases de la torre empiezan por el
     * indicativo —«Kilo Papa, podés entrar»— y sin él el hueco `{indicativo}`
     * salía tal cual en la tarjeta: se vio en la web, en Pettirossi.
     */
    indicativo = "",
    /**
     * Si el avión está en el aire: ahí la verde es «autorizado para
     * aterrizar». Con la verde, `indicativo` llega con la pista detrás —«Kilo
     * Papa, pista 20»—, que la autorización dice por dónde. Ver `luzDeTorre`
     * en `game.ts`.
     */
    enElAire = false,
    /**
     * Y la pista de la roja del punto de espera, como está pintada: «mantenga
     * fuera de pista 20». Va detrás de la orden y no con la matrícula, porque
     * en la roja se nombra ahí; vacía donde el idioma no la dice. Y la de los
     * destellos, igual: «regreso por pista 34».
     */
    pista = "",
    /**
     * **Cuántos salen antes que vos** en la fila de salida, con la roja del
     * punto de espera. Se dibujan delante de tu avión y, donde hay letras, se
     * escribe tu número: «número dos para la salida». Ver `salenAntes` en
     * `flight/turno-de-pista.ts`.
     */
    delante = 0,
    /**
     * **Y si se espera la estela de la salida de delante**: se dibuja el que
     * salió con su remolino detrás. Ver `esperaPorEstela`.
     */
    estela = false,
  ): void {
    const caja = this.torre;
    if (!caja) return;
    esconder(caja, luz === null);
    caja.classList.toggle("torre--sin-radio", this.sinRadio);
    caja.classList.toggle("torre--verde", luz === "verde" || luz === "rodar");
    caja.classList.toggle("torre--destellos", luz === "rodar");
    caja.classList.toggle("torre--roja", luz === "roja");
    const enLaRoja = luz === "roja" && rojaDice !== "alAire";
    const enLaFila = enLaRoja ? delante : 0;
    const porLaEstela = enLaRoja && enLaFila === 0 && estela;
    const fila = caja.querySelector<HTMLElement>('[data-hud="torre-fila"]');
    const cual = `${enLaFila}:${porLaEstela}`;
    if (fila && fila.dataset.cual !== cual) {
      fila.dataset.cual = cual;
      fila.hidden = enLaFila === 0 && !porLaEstela;
      fila.innerHTML = porLaEstela ? OTRO_AVION + REMOLINO : OTRO_AVION.repeat(enLaFila);
      const dice = porLaEstela
        ? t("hud.esperaLaEstela")
        : enLaFila
          ? t("hud.filaDeSalida", { numero: String(enLaFila + 1) })
          : "";
      if (dice) {
        fila.setAttribute("aria-label", dice);
        fila.title = dice;
      } else {
        fila.removeAttribute("aria-label");
        fila.removeAttribute("title");
      }
    }
    // Tu número, escrito detrás de la orden: «número dos para la salida».
    const tuNumero =
      enLaFila === 1 ? "torre.numeroDos" : enLaFila >= 2 ? "torre.numeroTres" : null;
    escribir(
      caja.querySelector('[data-hud="torre-texto"]'),
      luz === "verde"
          ? t(
              comoSeDiceAqui(
                enElAire ? "torre.aterrizar" : "torre.verde",
                this.habla,
              ) as TranslationKey,
              { indicativo },
            )
          : luz === "rodar"
            ? [
                t(comoSeDiceAqui("torre.regreso", this.habla) as TranslationKey, {
                  indicativo,
                }),
                pista,
              ]
                .filter(Boolean)
                .join(" ")
          : luz === "roja" && rojaDice === "alAire"
            ? t(comoSeDiceAqui("torre.alAire", this.habla) as TranslationKey, {
                indicativo,
              })
            : luz === "roja"
              ? [
                  t(comoSeDiceAqui("torre.roja", this.habla) as TranslationKey, {
                    indicativo,
                  }),
                  pista,
                ]
                  .filter(Boolean)
                  .join(" ") +
                (tuNumero
                  ? `, ${t(comoSeDiceAqui(tuNumero, this.habla) as TranslationKey)}`
                  : "")
              : "",
    );
    // **Y una forma dentro de la luz**, no solo un color: la mano abierta de
    // parar o la flecha de seguir. Quien no distinga el rojo del verde —que es
    // uno de cada doce niños— tiene que enterarse igual, y quien no lea
    // también.
    /*
     * Y solo si es otro dibujo: esto se llama en cada imagen, y `innerHTML`
     * rehace el dibujo aunque sea el mismo, que es meter piezas nuevas debajo
     * de `.hud` y repreguntar todos sus `:has()`. Ver `ui/si-cambia.ts`.
     */
    const bombilla = caja.querySelector('[data-hud="torre-luz"]');
    const dibujo =
      luz === "verde" || luz === "rodar"
        ? "seguir"
        : luz
          ? // Y el dibujo va con las palabras: la mano de parar para el punto
            // de espera, la flecha de subir para la orden de irse al aire.
            rojaDice === "alAire"
            ? "seguir"
            : "parar"
          : "";
    if (bombilla && bombilla.getAttribute("data-dibujo") !== dibujo) {
      bombilla.setAttribute("data-dibujo", dibujo);
      bombilla.innerHTML = dibujo === "seguir" ? FLECHA_SEGUIR : dibujo === "parar" ? MANO_PARAR : "";
    }
  }

  /** De dónde saca el mapa el mundo que pinta. */
  ponerMapa(
    esc: import("../world/scenarios").Scenario,
    /** `null` donde el mundo no sabe qué hay. Ver `Terrain.cotaConocida`. */
    cota: (x: number, z: number) => number | null,
  ): void {
    this.mapaAtado = { esc, cota };
    this.mapa.bind(this.root, esc, cota);
  }

  /** De dónde saca el panel del tiempo lo que enseña y a quién avisa. */
  ponerTiempo(
    meteo: import("../world/meteo").Meteo,
    cambio: (m: import("../world/meteo").Meteo) => void,
    deVerdad: () => void,
  ): void {
    this.tiempoAtado = { meteo, cambio, deVerdad };
    this.tiempo.onCambio(cambio);
    this.tiempo.onDeVerdad(deVerdad);
    this.tiempo.poner(meteo);
  }

  /** Quién se entera de que se ha movido el sol. */
  ponerHora(hora: number, cambio: (h: number) => void): void {
    this.horaAtada = { hora, cambio };
    this.tiempo.onHora(cambio);
    this.tiempo.ponerHoraSinAvisar(hora);
  }

  /**
   * Cuánta luz hay fuera, para que el cuadro se comporte como un cuadro.
   *
   * Un panel de verdad no se ve igual a mediodía que de noche: de día se lee
   * por la luz que le da y de noche **se enciende él**, con sus números
   * brillando sobre el negro. Pedido jugando: «el cuadro encendido en
   * oscuridad o más clarito en el momento claro».
   *
   * Va como variable de CSS y no como clase para que el paso sea continuo: el
   * anochecer dura, y un cuadro que salta de apagado a encendido de un
   * fotograma a otro se ve falso. Ver `cuantaLuz`.
   *
   * Con la **altura del sol**, en grados, y no con la hora: el sol es el de
   * verdad y no se pone a la misma hora en junio que en diciembre, ni en
   * Asunción que en Tenerife (#50). Lo pone el juego cada vez que se mueve el
   * sol.
   */
  ponerLuzDeFuera(altura: number): void {
    const luz = cuantaLuz(altura);
    this.root.style.setProperty("--luz-de-fuera", luz.toFixed(3));
    /*
     * **Y el halo de las cifras, solo cuando hay halo.** Es un filtro por
     * cada texto del cuadro —trescientos— y de día valía cero píxeles, pero
     * seguía siendo un filtro: el navegador aislaba cada cifra en su capa para
     * aplicarle nada. En el teléfono con el cuadro abierto eso era un
     * milisegundo por imagen. Ver `.hud--cuadro-encendido` en la hoja.
     */
    this.root.classList.toggle("hud--cuadro-encendido", luz < 1);
  }

  /** Quién se entera de que han cambiado las nubes. */
  ponerCielo(
    cielo: number,
    cambio: (alturaM: number | null, tapadura: number) => void,
  ): void {
    this.cieloAtado = { cielo, cambio };
    this.tiempo.onNubes(cambio);
    this.tiempo.ponerCieloSinAvisar(cielo);
  }

  /** Quién vuelve al hangar. */
  onHangar(handler: () => void): void {
    this.hangarHandler = handler;
  }

  /**
   * Enciende la tarjeta de velocidad según se vaya en la aproximación.
   *
   * `null` la apaga, que es lo normal: fuera de la aproximación la velocidad
   * no tiene un valor «bueno» y pintarla de colores sería mentir.
   *
   * Y va en la tarjeta que ya existe en vez de en un instrumento nuevo porque
   * es la misma información: no hay que aprender a mirar otro sitio, hay que
   * mirar el de siempre y ver que ha cambiado de color.
   */
  /**
   * Enseña los fotogramas por segundo, si se han pedido con fps=1.
   *
   * Media móvil y no el instante: el número crudo baila tanto que no se puede
   * leer, y lo que hace falta saber es si esto va a sesenta o a diez.
   */
  mostrarFps(
    dt: number,
    coste?: { llamadas: number; triangulos: number },
  ): void {
    if (!this.fps || this.fps.hidden) return;
    const ahora = dt > 0 ? 1 / dt : 0;
    this.fpsMedia += (ahora - this.fpsMedia) * Math.min(1, dt * 3);
    /*
     * Y con lo que cuesta cada cuadro, que es lo que dice **por dónde** se va
     * el tiempo. Los fotogramas solos dicen que va lento; las llamadas de
     * dibujo y los triángulos dicen si es por dibujar demasiadas cosas o por
     * dibujar cosas demasiado gordas, y son arreglos distintos.
     */
    const n = (v: number): string =>
      v >= 1e6
        ? `${(v / 1e6).toFixed(1)}M`
        : v >= 1e3
          ? `${Math.round(v / 1e3)}k`
          : `${v}`;
    this.fps.textContent = coste
      ? `${Math.round(this.fpsMedia)} fps · ${coste.llamadas} dibujos · ${n(coste.triangulos)} △`
      : `${Math.round(this.fpsMedia)} fps`;
  }

  /** Enciende el contador. Lo llama el juego si se pidió por la dirección. */
  pedirFps(): void {
    this.conFps = true;
    if (this.fps) this.fps.hidden = false;
  }

  setBandaDeVelocidad(estado: "lento" | "bien" | "rapido" | null): void {
    // Se guarda para el pictograma, que es lo único que se ve en los peldaños
    // sin cifras. La tarjeta de abajo solo existe en Taguato.
    this.bandaActual = estado;
    const c = this.tarjetaVelocidad?.classList;
    if (!c) return;
    c.toggle("medidor--lento", estado === "lento");
    c.toggle("medidor--bien", estado === "bien");
    c.toggle("medidor--rapido", estado === "rapido");
  }

  /** Quién abre los créditos. Ver el botón en el marcado. */
  onCredits(handler: () => void): void {
    this.creditsHandler = handler;
  }

  /**
   * Quién atiende al tren y a los flaps cuando se tocan desde fuera.
   *
   * Lo mismo que hace el botón de dentro de la cabina, y por el mismo camino:
   * dos sitios que bajaran flaps con dos cuentas distintas sería la vía rápida
   * a que un día dijeran cosas distintas. Ver `pulsarMandoDeCabina`.
   */
  /**
   * El botón del tren da un respingo: se pidió meterlo con el avión apoyado.
   *
   * Un botón que no hace nada al tocarlo parece roto; uno que se niega
   * parece trabado, que es lo que está. El color no cambia —el tren sigue
   * fuera, en verde—: solo un meneo corto, como la cabeza que dice «no».
   * Ver `trenTrabado` en `game.ts`.
   */
  trenTrabado(): void {
    const b = this.trenTouch;
    b.classList.remove("mando--trabado");
    // Leer el tamaño obliga al navegador a soltar la animación anterior, y
    // así un segundo toque seguido vuelve a menearlo.
    void b.offsetWidth;
    b.classList.add("mando--trabado");
    window.setTimeout(() => b.classList.remove("mando--trabado"), 600);
  }

  onMandoDeCabina(
    handler: (cual: "tren" | "flaps" | "aerofrenos" | "autofreno") => void,
  ): void {
    this.alTocarMando = handler;
  }

  /** Quién abre el esquema de cómo vuela un ala. */
  onAla(handler: () => void): void {
    this.alaHandler = handler;
  }

  /** Y quién abre el cuaderno de vuelo. */
  onCuaderno(handler: () => void): void {
    this.cuadernoHandler = handler;
  }

  onSoundClick(handler: () => void): void {
    this.soundHandler = handler;
  }

  private paintSound(): void {
    if (!this.sound) return;
    this.sound.innerHTML = ALTAVOZ[this.soundState.nivel];
    this.sound.setAttribute("aria-label", this.soundState.label);
    this.sound.setAttribute(
      "aria-pressed",
      String(this.soundState.nivel === "mudo"),
    );
    if (this.volumen) {
      const mando = this.soundState.mando;
      this.volumen.value = String(mando);
      // El relleno de la pista, que es lo que se lee de reojo. Ver la hoja.
      this.volumen.style.setProperty("--volumen", mando.toFixed(3));
      this.volumen.setAttribute(
        "aria-valuetext",
        `${Math.round(mando * 100)} %`,
      );
    }
  }

  /**
   * La aeronave y el modelo que vuelan hoy: de ellos sale la escala.
   *
   * Los dos, y no solo la aeronave: el mismo avión en el peldaño de los
   * pequeños y en el de los mayores tiene techos distintos, y la escala tiene
   * que acabar donde acaba el avión que se está volando.
   */
  setAeronave(
    vref: number,
    vmax = Infinity,
    vr = Infinity,
    /**
     * Y la ficha entera, que es de donde sale el cuadro de mandos.
     *
     * Se rehace el panel solo si **cambia de aeronave**: `setAeronave` se llama
     * también al cambiar de idioma o de peldaño, y rehacer el marcado en cada
     * una de esas sería tirar y volver a montar seis esferas por nada.
     */
    ficha?: AircraftConfig,
  ): void {
    this.vref = vref;
    this.vmax = vmax;
    this.vr = vr;
    if (ficha && ficha.id !== this.ficha.id) {
      this.ficha = ficha;
      this.render();
    }
  }

  /**
   * **La Vref de ahora**, m/s: la del peso de hoy, que baja con lo que se quema.
   * La escala del pictograma y su marca la siguen sin rehacer nada. Ver
   * `vrefDeAhora` en `game.ts` (H114).
   */
  ponerVref(vref: number): void {
    if (vref > 0) this.vref = vref;
  }

  /**
   * Cómo se habla en el aeródromo de hoy.
   *
   * Lo llama el juego al montar el escenario, y lo mira el cartel de la luz de
   * la torre. Ver `i18n/habla.ts`.
   */
  /**
   * Enciende o apaga el botón del piloto automático.
   *
   * El botón dice en qué posición está, que es lo que hace que sea un mando y
   * no un disparador: un piloto automático que no se ve si está puesto es la
   * forma más rápida de que alguien crea que el avión se pilota solo cuando
   * no. Ver `flight/piloto-automatico.ts`.
   */
  ponerPilotoAutomatico(puesto: boolean): void {
    const b = this.root.querySelector<HTMLElement>('[data-hud="piloto-auto"]');
    b?.setAttribute("aria-pressed", String(puesto));
    b?.classList.toggle("boton--puesto", puesto);
  }

  /**
   * **El botón del automático se ofrece**: late suave mientras se propone.
   * Lo enciende el juego al llegar arriba, en los peldaños de abajo, en el
   * avión que lo lleva y si no está puesto; se apaga al ponerlo o al dejar el
   * nivel. Es el dedo de la instructora para quien no lee. Ver
   * `.piloto-auto--propuesto` en la hoja.
   */
  proponerPilotoAutomatico(si: boolean): void {
    const b = this.root.querySelector<HTMLElement>('[data-hud="piloto-auto"]');
    b?.classList.toggle("piloto-auto--propuesto", si && !b.hidden);
  }

  /**
   * El botón del piloto automático, apretado donde no puede engancharse.
   *
   * Se sacude —el «no» que se entiende sin leer— y el porqué va en la línea
   * de avisos. Ver `sePuedeConectar` en `flight/piloto-automatico.ts`.
   */
  pilotoAutomaticoNoEngancha(porque: string): void {
    const b = this.root.querySelector<HTMLElement>('[data-hud="piloto-auto"]');
    if (b) {
      b.classList.remove("piloto-auto--no");
      // Se fuerza el reflujo para que la sacudida vuelva a empezar si se
      // aprieta dos veces seguidas.
      void b.offsetWidth;
      b.classList.add("piloto-auto--no");
    }
    if (this.instruments !== "none") this.flash(porque, 3);
  }

  /** Si este peldaño lo trae. Se recuerda: `render()` rehace el marcado. */
  private hayPilotoAuto = false;

  /** El reloj que devuelve la flecha después de enseñar la vuelta al campo. */
  private soloAqui: ReturnType<typeof setTimeout> | null = null;

  /**
   * **Tocar la tarjeta sin otro sitio adonde ir.**
   *
   * No hacía nada, y un botón que no hace nada parece roto: «hace rato podía
   * ir desde Pettirossi hasta otro punto, ahora nada». Con el JAZ 120 allí no
   * hay destino —las dos pistas de la ruta le quedan cortas— y está bien que
   * no lo haya; lo que no estaba bien es no decirlo.
   *
   * Así que la tarjeta contesta: destella, y durante unos segundos la flecha
   * deja sitio al circuito alrededor de la pista —«de aquí se sale y aquí se
   * vuelve»—, que se entiende sin leer. Y a quien lee, en la línea de avisos,
   * el porqué y qué hacer. No es un cambio de rumbo: por eso no se queda.
   */
  soloVueltaAlCampo(texto: string): void {
    this.home.classList.add("casa--solo-aqui");
    this.home.classList.remove("casa--destello");
    void this.home.offsetWidth;
    this.home.classList.add("casa--destello");
    if (this.soloAqui !== null) clearTimeout(this.soloAqui);
    this.soloAqui = setTimeout(() => {
      this.home.classList.remove("casa--solo-aqui");
      this.soloAqui = null;
    }, 3200);
    if (this.instruments !== "none") this.flash(texto, 6);
  }

  /**
   * **Sin GPS**, mientras corre el reloj de «Rumbo y reloj» (ADR 0031,
   * H26n): la tarjeta de casa se queda —un mando que va y viene no se
   * aprende—, pero sin la aguja ni la distancia, que señalando el campo con
   * sus kilómetros son un GPS. La placa del campo y la manga siguen. Se llama
   * cada paso; con el mismo valor, `toggle` no toca el DOM.
   */
  ponerSinGps(sin: boolean): void {
    this.home?.classList.toggle("casa--sin-gps", sin);
  }

  /**
   * **El GPS como lo anuncia la cabina**: el «LOI» y el «DR» del G1000 en el
   * cuadro de los de cristal, o `null` con el GPS bien. Se llama cuando
   * cambia. Ver `anuncioDelGps` en `flight/gps-con-apagones.ts`.
   */
  ponerGpsEnCabina(a: AnuncioDelGps | null): void {
    this.tablero.ponerGps(a);
  }

  /**
   * **La flecha de casa late cuando alguien se ha perdido lejos**, o mar
   * adentro, y entonces tocarla hace virar el avión hacia el campo.
   *
   * Es el arreglo de un toque de ese lío, como la flecha de volver a empezar
   * lo es del percance: la instructora lo dice y la flecha late a la vez,
   * para quien no oye y para quien no lee. Late con el halo ocre de lo que se
   * pulsa y llama, y la aguja crece y vuelve, sin dejar de girar con el rumbo.
   *
   * `vuelve` es si tocarla ahora vira hacia el campo —perdido, o virando ya
   * hacia allá, en un avión con automático—; mientras tanto la tarjeta se
   * llama así para el lector de pantalla, y fuera de eso vuelve a ser la de
   * cambiar de destino. Ver `flight/perdido.ts` y `alTocarLaCasa` en
   * `game.ts`. Se llama cada paso y solo toca el DOM si cambia.
   */
  ponerPerdido(late: boolean, vuelve: boolean): void {
    if (late !== this.casaLate) {
      this.casaLate = late;
      this.home.classList.toggle("casa--perdida", late);
    }
    if (vuelve !== this.casaVuelve) {
      this.casaVuelve = vuelve;
      this.home.setAttribute("aria-label", t(vuelve ? "hud.volverAlCampo" : "tecla.destino"));
    }
  }

  /**
   * **El «ya lo sé» de la flecha de casa**, desde la segunda vez que alguien
   * se pierde y mientras dura: `null`, sin él; si no, si lleva la palabra. El
   * mismo botón de toda explicación que se puede quitar. Ver
   * `ui/no-volver-a-explicar.ts`.
   */
  ponerYaLoSeDeVolver(conLetras: boolean | null): void {
    if (conLetras === this.yaLoSeDeVolver) return;
    this.yaLoSeDeVolver = conLetras;
    const hueco = this.root.querySelector<HTMLElement>(".volver__ya-lo-se");
    if (!hueco) return;
    hueco.hidden = conLetras === null;
    hueco.innerHTML = conLetras === null ? "" : botonDeNoExplicar(conLetras, "", 'data-hud="volver-ya-lo-se"');
  }

  /** Y su «ya lo sé»: que la instructora no lo explique más. Ver `ponerYaLoSeDeVolver`. */
  onNoExplicarVolver(handler: () => void): void {
    this.noExplicarVolverHandler = handler;
  }

  /**
   * **El «ya lo sé» del tractor que devuelve a la raya**, desde la segunda vez que alguien
   * se queda parado en la hierba y mientras su tarjeta late: `null`, sin él; si no, si
   * lleva la palabra. Igual que el de la flecha de casa, en el mismo hueco.
   */
  ponerYaLoSeDelTractor(conLetras: boolean | null): void {
    if (conLetras === this.yaLoSeDelTractor) return;
    this.yaLoSeDelTractor = conLetras;
    const hueco = this.root.querySelector<HTMLElement>(".tractor__ya-lo-se");
    if (!hueco) return;
    hueco.hidden = conLetras === null;
    hueco.innerHTML = conLetras === null ? "" : botonDeNoExplicar(conLetras, "", 'data-hud="tractor-ya-lo-se"');
  }

  /** Y su «ya lo sé»: que la instructora no lo explique más. Ver `ponerYaLoSeDelTractor`. */
  onNoExplicarElTractor(handler: () => void): void {
    this.noExplicarElTractorHandler = handler;
  }

  /** Cómo está el «ya lo sé» del tractor, y quién se entera de que lo tocan. */
  private yaLoSeDelTractor: boolean | null = null;
  private noExplicarElTractorHandler: (() => void) | null = null;

  /** Y si este avión lo lleva, para enseñar el botón. */
  ponerHayPilotoAutomatico(hay: boolean): void {
    this.hayPilotoAuto = hay;
    const b = this.root.querySelector<HTMLElement>('[data-hud="piloto-auto"]');
    if (b) b.hidden = !hay;
  }

  /** Quién se entera de que han tocado el botón del piloto automático. */
  private destinoHandler: (() => void) | null = null;

  /** Quién se entera de que se ha tocado la tarjeta del destino. */
  onDestino(fn: () => void): void {
    this.destinoHandler = fn;
  }

  private pilotoAutoHandler: (() => void) | null = null;

  onPilotoAutomatico(fn: () => void): void {
    this.pilotoAutoHandler = fn;
  }

  /** Quién se entera de que se ha girado la rueda de la ventanilla ALT. */
  private ventanillaHandler: ((pasos: number) => void) | null = null;
  /** El dedo que está girando la rueda, y dónde contó el último paso. */
  private arrastreDeLaRueda: { dedo: number; y: number } | null = null;

  onVentanillaAlt(fn: (pasos: number) => void): void {
    this.ventanillaHandler = fn;
  }

  /**
   * Quién se entera de que se ha tocado la ventanilla ALT sin girar la rueda:
   * es comprobar la altitud que puso el otro. Ver
   * `flight/cruce-de-la-ventanilla.ts`.
   */
  private tocarLaVentanillaHandler: (() => void) | null = null;

  onTocarLaVentanilla(fn: () => void): void {
    this.tocarLaVentanillaHandler = fn;
  }

  /**
   * Quién atiende **el mando de la radio** en la pantalla de navegación:
   * `obs` con su paso, o la caja cuya estación se cambia. Ver
   * `ui/radio-en-la-rosa.ts`.
   */
  private radioHandler: ((mando: MandoDeLaRadio, paso: number) => void) | null = null;
  /**
   * Y `qnh`, la rueda de la ventanilla del altímetro de esferas: no es de la
   * radio, pero se toca igual —un toque, un paso; con el dedo puesto, sigue—
   * y por el mismo atributo, que es el que ya saben no explicar ni poner
   * grande (`tocar-para-explicar.ts`, `reparto.ts`). Ver `ui/six-pack.ts`.
   */
  onMandoDeRadio(fn: (mando: MandoDeLaRadio, paso: number) => void): void {
    this.radioHandler = fn;
  }

  /** Quién abre la tarjeta del avión. Ver `ui/tarjeta-del-avion.ts`. */
  private tarjetaHandler: (() => void) | null = null;
  onTarjetaDelAvion(fn: () => void): void {
    this.tarjetaHandler = fn;
  }

  /** Quién se entera de que han tocado el interruptor del cinturón. */
  private cinturonHandler: (() => void) | null = null;

  onCinturon(fn: () => void): void {
    this.cinturonHandler = fn;
  }

  /**
   * Y si el cartel del cinturón está encendido, en su interruptor.
   *
   * Se enseña en el propio botón, que es donde se mira. Un mando que no dice
   * en qué posición está no es un mando. Ver `mandarElCinturon`.
   */
  ponerMandoDeCinturon(encendido: boolean): void {
    this.cinturonEncendido = encendido;
    const b = this.root.querySelector<HTMLElement>(
      '[data-hud="cinturon-mando"]',
    );
    b?.setAttribute("aria-pressed", String(encendido));
    b?.classList.toggle("boton--puesto", encendido);
  }

  /**
   * Enciende o apaga el cartel del cinturón.
   *
   * No lleva texto traducido a propósito: es un cartel, y un cartel de cabina
   * es un dibujo iluminado. El que lo entiende lo entiende y el que no, aprende
   * que se enciende cuando se mueve — que es exactamente lo que aprende quien
   * vuela por primera vez.
   */
  /**
   * Y un destello del cartel, para que tocar el interruptor **se note**.
   *
   * En tierra el cartel ya está encendido siempre, así que ponerlo a mano no
   * cambiaba nada más que el color del botón. El interruptor tiene que
   * responder aunque el cartel ya estuviera como se pide: parpadea, que es lo
   * que hace un cartel de verdad cuando alguien lo toca.
   */
  destellarCinturon(): void {
    const caja = this.root.querySelector<HTMLElement>('[data-hud="cinturon"]');
    if (!caja) return;
    caja.classList.remove("cinturon--destello");
    void caja.offsetWidth;
    caja.classList.add("cinturon--destello");
  }

  ponerCinturon(encendido: boolean): void {
    const caja = this.root.querySelector<HTMLElement>('[data-hud="cinturon"]');
    if (caja) caja.hidden = !encendido;
  }

  /**
   * Enciende o apaga la luz de llamada de un pasajero. Como el cartel, es un
   * dibujo iluminado y nada más; solo se enseña en la vista de pasaje, que es
   * desde donde se ve. Ver `LlamadasDelPasaje` en `audio/tonos-de-cabina.ts`.
   */
  ponerLlamadaDePasaje(encendida: boolean): void {
    // Se mira cada imagen: la pieza se busca una vez.
    this.llamadaDePasaje ??= this.root.querySelector<HTMLElement>(
      '[data-hud="llamada-de-pasaje"]',
    );
    const caja = this.llamadaDePasaje;
    if (caja && caja.hidden === encendida) caja.hidden = !encendida;
  }

  private llamadaDePasaje: HTMLElement | null = null;

  /**
   * Y si este avión lleva cartel del cinturón, para enseñar su interruptor.
   *
   * El cartel se esconde y se enseña según se enciende; el interruptor tiene
   * que estar **siempre** en los aviones con pasaje, porque si solo apareciera
   * con el cartel puesto no habría forma de ponerlo. Ver `flight/cinturon.ts`.
   */
  /**
   * Enciende y apaga las señales luminosas del cuadro.
   *
   * El HUD no decide cuáles: le pasa el estado entero al tablero, que sabe qué
   * luces hay y en qué orden van. Ver `flight/avisos-de-cabina.ts`.
   */
  ponerLucesDeAviso(estado: EstadoDeAvisos): void {
    const raiz = this.root.querySelector('[data-hud="tablero"]');
    if (raiz) this.tablero.ponerLucesDeAviso(raiz, estado);
  }


  /** Quién se entera de que han tocado el interruptor de la baliza. */
  private balizaHandler: (() => void) | null = null;

  onBaliza(fn: () => void): void {
    this.balizaHandler = fn;
  }

  /** Si la baliza está encendida, y si se ofrece. Se recuerdan: `render()` rehace el botón. */
  private balizaEncendida = false;
  private balizaPropuesta = false;

  /** Y si está encendida, en su interruptor: un mando dice en qué posición está. */
  ponerBaliza(encendida: boolean): void {
    this.balizaEncendida = encendida;
    this.root.querySelector<HTMLElement>('[data-hud="baliza-mando"]')?.setAttribute("aria-pressed", String(encendida));
  }

  /**
   * **El botón de la baliza se ofrece** mientras es lo que falta: en el puesto, con el
   * tractor enganchado y la baliza apagada. El mismo latido que el del automático, que
   * es el dedo de la instructora señalando el botón. Ver `.baliza-mando--propuesto`.
   */
  proponerBaliza(si: boolean): void {
    this.balizaPropuesta = si;
    this.root.querySelector<HTMLElement>('[data-hud="baliza-mando"]')?.classList.toggle("baliza-mando--propuesto", si);
  }

  /** Si el cartel está encendido. Se recuerda: `render()` rehace el botón. */
  private cinturonEncendido = false;

  /** Si este avión lleva pasaje. Se recuerda, por lo mismo. */
  private hayCinturon = false;

  ponerHayCinturon(hay: boolean): void {
    this.hayCinturon = hay;
    const b = this.root.querySelector<HTMLElement>(
      '[data-hud="cinturon-mando"]',
    );
    if (b) b.hidden = !hay;
  }

  setHabla(habla: Habla): void {
    this.habla = habla;
  }

  /**
   * La insignia de arriba: el avión, el campo y el peldaño, **cada dato en su
   * elemento** y el hueco puesto por la hoja (`.insignia__datos`). Iban en una
   * cadena unida con puntos medios, que es una de las huellas de hecho con IA
   * (hq, `shared/forma-de-trabajar.md`). Entre uno y otro va un espacio, que
   * no se ve en la caja flexible pero sí lo oye el lector de pantalla.
   */
  setBadge(partes: readonly string[]): void {
    this.badgeText = partes;
    this.pintarInsignia();
  }

  private pintarInsignia(): void {
    const datos = document.createElement("span");
    datos.className = "insignia__datos";
    this.badgeText.forEach((parte, i) => {
      if (i > 0) datos.append(" ");
      const uno = document.createElement("span");
      uno.textContent = parte;
      datos.append(uno);
    });
    this.badge.replaceChildren(datos);
  }

  /** Mensaje efímero: cambio de modo, de cámara, de idioma. */
  /**
   * Enseña lo que se acaba de oír por la radio, y lo quita solo.
   *
   * No usa `flash` a propósito: el destello es para avisos —cosas que hay que
   * atender ya— y esto es lo contrario, alguien hablando de lo suyo. Ponerlo
   * en el mismo sitio y con la misma pinta enseñaría a un chico que la radio
   * de otro avión le manda algo.
   */
  /**
   * Pone la firma de la fotografía, o la quita si no hay ninguna.
   *
   * Se llama por fotograma y compara antes de escribir: la atribución cambia
   * al moverse —cada tesela trae la suya— pero cambia despacio, y reescribir
   * el DOM sesenta veces por segundo para poner lo mismo no lo hace nadie.
   */
  setAtribucion(firmas: readonly string[]): void {
    const caja = this.atribucionCaja;
    const clave = firmas.join("\n");
    if (!caja || clave === this.atribucionPuesta) return;
    this.atribucionPuesta = clave;
    // Cada casa en su elemento, con el hueco de la hoja: ver `escribirEnLaTira`.
    const lista = document.createElement("span");
    lista.className = "atribucion__lista";
    firmas.forEach((f, i) => {
      if (i > 0) lista.append(" ");
      const una = document.createElement("span");
      una.textContent = f;
      lista.append(una);
    });
    caja.replaceChildren(lista);
    caja.hidden = firmas.length === 0;
  }

  /**
   * **La tira, con la radio en otra frecuencia** (H192): lo que es de la
   * frecuencia —para vos o para otros— no se escribe y se lo queda quien
   * pregunta, con `otraVez` para escribirlo al volver; lo que es de nadie, la
   * megafonía o la bienvenida, pasa. Es la misma puerta que la de las voces:
   * ver `retenSi` en `audio/instructor-grabado.ts`. `null`, todo pasa.
   */
  retenSi: ((otraVez: () => void) => boolean) | null = null;

  radio(
    /*
     * Una frase, o los grupos de un parte escrito («SGAS ATIS», «RWY 02»,
     * «QNH 1013»): cada grupo va en su elemento y el hueco lo pone la hoja,
     * como en un ATIS impreso. Ver `atisEnGrupos`.
     */
    texto: string | readonly string[],
    segundos = 6,
    /**
     * **Si es para vos.** La torre le habla a todos por la misma frecuencia,
     * y la tira enseñaba igual lo tuyo y lo de los demás: se oía «Zulu Echo
     * Juliett Juliett, cleared for take-off» y no había forma de saber si
     * era uno mismo. «¿Cómo sé que soy yo?». Lo tuyo lleva tu avión dibujado
     * y tu matrícula en su placa, la misma que va en el cuadro; lo de otros,
     * nada de eso y en gris. `null` es de nadie: la megafonía, la bienvenida.
     */
    paraTi: boolean | null = null,
  ): void {
    // Lo de la frecuencia, con la activa en otra, no llega: se guarda. Ver `retenSi`.
    if (paraTi !== null && this.retenSi?.(() => this.radio(texto, segundos, paraTi))) return;
    const caja = this.radioCaja;
    if (!caja) return;
    // Sin radio no hay nada que escribir en su tira: ver `ponerSinRadio`.
    if (this.sinRadio) return;
    /*
     * **Y por turnos: la de ahora no tapa a la de antes en el mismo instante.**
     *
     * La voz ya las dice una detrás de otra —ver `audio/boca.ts`—, pero la tira
     * escribía la última al llegar, y dos que llegaban juntas se quedaban en una.
     * Se vio al salir empujado: el tractor suelta en el instante en que arrancan
     * los motores, que es cuando la torre da «cleared to», y el «Desconecto» de la
     * persona de tierra se oía y no se leía nunca. Para quien no oye, lo que no se
     * escribe no se dijo. Así que la nueva espera a que la de ahora lleve un rato a
     * la vista, y las que se junten salen en orden; tres como mucho, que si la
     * frecuencia corre más que eso, lo viejo ya no importa. Y lo que sobra es
     * antes lo de los demás que lo tuyo (H48): ver `encolarEnLaTira`.
     */
    const falta = RADIO_A_LA_VISTA_MS - (performance.now() - this.radioDesde);
    if (!caja.hidden && (falta > 0 || this.radioEnCola.length > 0)) {
      encolarEnLaTira(this.radioEnCola, { texto, segundos, paraTi });
      if (!this.radioTurno)
        this.radioTurno = window.setTimeout(() => this.siguienteDeLaRadio(), Math.max(0, falta));
      return;
    }
    this.ponerLaRadio(caja, texto, segundos, paraTi);
  }

  /** La siguiente frase de la radio que esperaba turno. Ver `radio`. */
  private siguienteDeLaRadio(): void {
    this.radioTurno = 0;
    const caja = this.radioCaja;
    // Si la de ahora estuvo esperando, aún no lleva su rato a la vista: ver
    // `ponerLaRadio`.
    const falta = RADIO_A_LA_VISTA_MS - (performance.now() - this.radioDesde);
    if (caja && !caja.hidden && falta > 0) {
      this.radioTurno = window.setTimeout(() => this.siguienteDeLaRadio(), falta);
      return;
    }
    const siguiente = this.radioEnCola.shift();
    if (!caja || !siguiente) return;
    this.ponerLaRadio(caja, siguiente.texto, siguiente.segundos, siguiente.paraTi);
    if (this.radioEnCola.length > 0)
      this.radioTurno = window.setTimeout(() => this.siguienteDeLaRadio(), RADIO_A_LA_VISTA_MS);
  }

  private ponerLaRadio(
    caja: HTMLElement,
    texto: string | readonly string[],
    segundos: number,
    paraTi: boolean | null,
  ): void {
    this.radioDesde = performance.now();
    caja.classList.toggle("radio--tuya", paraTi === true);
    caja.classList.toggle("radio--otro", paraTi === false);
    /*
     * **Primero se enseña y después se escribe.**
     *
     * Es `role="status"`, o sea una región viva: lo que anuncia un lector de
     * pantalla es el **cambio** de contenido. Escribiendo con la caja todavía
     * escondida, el cambio ocurre sobre algo que no está en el árbol visible y
     * no se anuncia nunca; quitar el `hidden` después no vuelve a contarlo.
     * Quien depende del lector se perdía entera la radio.
     */
    caja.hidden = false;
    if (paraTi === true) {
      caja.replaceChildren();
      caja.insertAdjacentHTML("beforeend", TU_AVION);
      const placa = document.createElement("span");
      placa.className = "placa-matricula radio__placa";
      placa.textContent = this.miMatricula;
      const dice = document.createElement("span");
      dice.className = "radio__texto";
      escribirEnLaTira(dice, texto);
      caja.append(placa, dice);
    } else escribirEnLaTira(caja, texto);
    window.clearTimeout(this.radioReloj);
    /*
     * **Y su rato a la vista, no de reloj** (ADR 0030, enmienda H28g). Si el
     * reparto la deja esperando porque no hay sitio donde no pise un mando
     * (`ui/reparto.ts`), su reloj no corre mientras espera, como el del
     * subtítulo, y la que va detrás tampoco le quita el turno. Si no, se iba
     * sin que nadie la hubiera visto: para quien no oye, no se dijo.
     */
    let queda = segundos * 1000;
    /*
     * **Y esperando sitio guarda su turno, pero no para siempre** (H48): con
     * otras detrás, pasado `ESPERANDO_SITIO_COMO_MUCHO_MS` deja de guardarlo y
     * pasa la siguiente. Ver `cedeElTurno`.
     */
    let esperandoSitio = 0;
    const mirar = (): void => {
      if (caja.classList.contains(ESPERA)) {
        esperandoSitio += RADIO_PASO_MS;
        if (!cedeElTurno(esperandoSitio, this.radioEnCola.length)) this.radioDesde += RADIO_PASO_MS;
      } else queda -= RADIO_PASO_MS;
      if (queda <= 0) {
        caja.hidden = true;
        return;
      }
      this.radioReloj = window.setTimeout(mirar, RADIO_PASO_MS);
    };
    this.radioReloj = window.setTimeout(mirar, RADIO_PASO_MS);
  }

  /**
   * Si el subtítulo está esperando detrás del aviso y de la lámpara de la
   * torre, que es cuando la hoja lo esconde (ver `.hud--avisando` con
   * `.hay-torre`). La altura en grande no cuenta: esa no espera.
   */
  private subtituloEsperando(): boolean {
    if (this.hint.classList.contains("insignia--cifra")) return false;
    /*
     * Y si espera porque no cabe sin pisar un mando o lo que manda más: el
     * reparto lo deja esperando (ver `ui/reparto.ts`), y espera entero igual.
     */
    if (this.hint.classList.contains(ESPERA)) return true;
    return (
      this.root.classList.contains("hud--avisando") &&
      !!this.torre &&
      !this.torre.hidden
    );
  }

  flash(text: string, seconds = 2.4): void {
    this.hint.classList.remove("insignia--cifra");
    this.hint.textContent = text;
    this.hintTimer = seconds;
  }

  /**
   * **La altura sobre la pista, en grande**, que es lo que la escalera promete
   * en Taguato al cruzar 150, 100 y 50 m (500, 100 y 50 ft en Taguato
   * Ruvicha). Antes salía por `flash`, a la letra del subtítulo, y un número
   * de 13 px no se lee de un vistazo en una final.
   *
   * Va donde los subtítulos —arriba, en el hueco de la barra—, que no tapa la
   * pista ni el aviso, que viven en el centro y abajo; y es el mismo elemento
   * para que el lector de pantalla lo diga como dice los demás. Nunca solo:
   * con el dibujo de la altura sobre la pista delante, su unidad detrás, y la
   * voz de máquina en el avión que lleva radioaltímetro.
   */
  alturaEnGrande(cifra: string, unidad: string, seconds = 1.6): void {
    this.hint.classList.add("insignia--cifra");
    this.hint.replaceChildren();
    this.hint.insertAdjacentHTML("beforeend", ALTURA_SOBRE_LA_PISTA.trim());
    const numero = document.createElement("span");
    numero.className = "insignia__cifra";
    numero.textContent = cifra;
    const u = document.createElement("span");
    u.className = "insignia__unidad";
    u.textContent = unidad;
    // El espacio no se pinta —entre piezas de una caja flex no cuenta— pero el
    // lector de pantalla dice «150 m» y no «150m».
    this.hint.append(numero, " ", u);
    this.hintTimer = seconds;
  }

  /**
   * Aviso de peligro, por tres canales a la vez: color en el borde de la
   * pantalla, una flecha que señala adónde hay que llevar la palanca, y el
   * texto. Los dos primeros funcionan sin saber leer, que es el caso de la
   * jugadora más joven. Ver AGENTS.md, regla 2.
   */
  private setWarning(state: FlightState, runwayLeft: number): void {
    let text = "";
    let arrow = "";
    let blink = false;
    /*
     * **El aviso y su texto son dos cosas.**
     *
     * `hay` dice si hay peligro y manda sobre el color, la flecha y el
     * parpadeo, que funcionan sin saber leer. El texto es el tercer canal y
     * sube con la escalera: ninguno en Guyrami, una palabra en Tukã, la frase
     * de Taguato en adelante. Antes iba todo junto, así que a los cuatro años
     * se leía «¡Pérdida! Bajá el morro» — o, peor, se dejaba de leer y con él
     * se apagaba el borde rojo. Ver `flight/escalera.ts`.
     */
    let corta: TranslationKey | null = null;

    if (state.crashed) {
      // El helicóptero no vuelve a la pista: vuelve a su helipuerto.
      text = t(this.ficha.helicoptero ? "hud.crashedHelicoptero" : "hud.crashed");
      corta = "palabra.roto";
      arrow = "↺";
    } else if (avisaLaPerdida(state)) {
      text = t("hud.stall");
      corta = "palabra.baja";
      arrow = "↓";
      blink = true;
    } else if (this.terreno !== null && !state.onGround) {
      text = t("hud.pullUp");
      corta = "palabra.subi";
      arrow = "↑";
      blink = true;
    } else if (!this.callaElFinDePista && runningOutOfRunway(state, runwayLeft)) {
      /*
       * **Y pasado V1, no.** Salía en la carrera de despegue de cualquier pista
       * corta —rápido, en el suelo y con poca pista delante es lo que es un
       * despegue—: en Yvytu Rape la mano con la flecha de frenar aparecía a la
       * vez que el destello de V1, y en el reactor «Runway ending» a la vez
       * que «ya volamos, seguí». Pasado V1 se vuela pase lo que pase; el aviso
       * es para la carrera de aterrizaje y para quien aborta antes de V1.
       *
       * Y en los que no deciden con V1 calla solo mientras se siga con gas:
       * su manual para aunque la pista se acabe, y a quien corta el gas
       * pasado el destello hay que decirle que se acaba (H44a).
       */
      // Se puede rodar por el campo hasta el fin del mundo sin que pase nada,
      // que en el peldaño de los pequeños está bien. Pero que no avise es
      // otra cosa: en un avión de verdad, quedarse sin pista es **la**
      // decisión, y aquí no se anunciaba de ninguna manera.
      text = t("hud.runwayEnd");
      corta = "palabra.frena";
      arrow = "↤";
      blink = true;
    }
    const hay = text !== "";
    const canales = canalesDe(this.escalera);
    if (!canales.texto) text = "";
    else if (canales.corto && corta) text = t(corta);
    /*
     * Y **declarado en el marcado**, que es cómo se comprueba desde fuera sin
     * saber en qué idioma está el juego: contar palabras no vale —«Runway
     * ending» son dos y «¡Se acaba la pista!» son cuatro, y las dos son la
     * frase entera—. El banco lee esto y comprueba que el peldaño que llega
     * del tramo es el que acaba mandando aquí.
     */
    this.warning.dataset.escalera = !canales.texto
      ? "sin-texto"
      : canales.corto
        ? "corto"
        : "largo";

    // **Cuando hay un aviso, el tutor se calla.** El cartel del tutor va fijo
    // sobre el fondo de la pantalla y tapaba el aviso de que se acaba la
    // pista, que es justo el momento en que hay que mirarlo. Y no se arregla
    // subiendo capas: dos carteles a la vez son ruido, y de los dos manda el
    // aviso. La lección puede esperar diez segundos; la pista, no.
    this.root.classList.toggle("hud--avisando", hay);

    /*
     * **Solo se escribe cuando cambia.**
     *
     * Esto corre una vez por fotograma y reasignaba el texto siempre, aunque
     * fuera el mismo. El elemento es `role="alert"` con `aria-live="assertive"`
     * —el papel que dice «interrumpí lo que estés leyendo y decí esto»— así
     * que eran **sesenta interrupciones por segundo** a quien usa lector de
     * pantalla mientras hubiera un aviso puesto. Un aviso que no calla no
     * avisa: impide oír.
     */
    if (this.warningText.textContent !== text) {
      this.warningText.textContent = text;
    }
    if (this.warningArrow.textContent !== arrow) {
      this.warningArrow.textContent = arrow;
    }
    this.warning.classList.toggle("aviso-hud--visible", hay);
    this.warning.classList.toggle("aviso-hud--parpadeo", blink);
    this.vignette.classList.toggle("vineta--activa", hay);
  }
}

/** Una tarjeta de instrumento: abreviatura, número, unidad y glosa. */
function gauge(
  name: string,
  instrument: string,
  gloss: string,
  unit: string,
): string {
  return `
    <div class="tarjeta medidor" data-hud="tarjeta-${name}">
      <span class="medidor__etiqueta">${instrument}</span>
      <span class="medidor__valor"><span data-hud="${name}">0</span
        ><span class="medidor__unidad">${unit}</span></span>
      <span class="medidor__glosa">${gloss}</span>
    </div>
  `;
}

/**
 * Arco de aguja para el peldaño pictórico: sin una sola cifra.
 *
 * Es un `conic-gradient` de CSS, así que no hay canvas, ni SVG, ni un solo
 * byte de imagen. La banda verde marca dónde está bien y la roja dónde no,
 * que es toda la lectura que necesita alguien de siete años.
 */
function optional(root: HTMLElement, name: string): HTMLElement | null {
  return root.querySelector<HTMLElement>(`[data-hud="${name}"]`);
}

/**
 * Escribe en la tira de la radio una frase o los grupos de un parte. Los
 * grupos, cada uno en su elemento dentro de una caja flexible, que pone el
 * hueco entre ellos y no deja un separador colgando al partirse el renglón;
 * el espacio de en medio no se ve en la caja flexible y el lector de pantalla
 * lo oye, que si no leería «SGAS ATISRWY 02».
 */
function escribirEnLaTira(donde: HTMLElement, texto: string | readonly string[]): void {
  if (typeof texto === "string") {
    donde.textContent = texto;
    return;
  }
  const grupos = document.createElement("span");
  grupos.className = "radio__grupos";
  texto.forEach((g, i) => {
    if (i > 0) grupos.append(" ");
    const uno = document.createElement("span");
    uno.textContent = g;
    grupos.append(uno);
  });
  donde.replaceChildren(grupos);
}

function pick(root: HTMLElement, name: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(`[data-hud="${name}"]`);
  if (!element) throw new Error(`Falta el elemento del HUD: ${name}`);
  return element;
}

/**
 * Aviso de proximidad del suelo.
 *
 * No avisa por estar bajo —volar rasante sobre el valle es media gracia del
 * juego— sino por **ir a chocar**: mide cuánto falta para llegar al suelo al
 * ritmo al que se está bajando. Es como funciona un GPWS de verdad, y tiene
 * la ventaja de que no salta al pasar rozando una loma en horizontal.
 *
 * Va por el mismo canal que la pérdida: flecha, viñeta roja y palabra. Los
 * dos primeros funcionan sin saber leer.
 */
/**
 * ¿Se está acabando la pista?
 *
 * Solo rodando y solo yendo deprisa: parado o a paso de peatón no hay nada
 * que avisar, y en el aire tampoco. El umbral va en segundos y no en metros,
 * porque lo que importa es **cuánto queda para llegar**, no cuánto falta.
 */
/**
 * ¿Se acaba la pista antes de que se pueda parar?
 *
 * **No es una cuenta de segundos, es una cuenta de frenada**, y ese fue el
 * error. Avisaba cuando quedaban cinco segundos de pista: a ciento cincuenta
 * por hora son doscientos metros, y en doscientos metros una avioneta a esa
 * velocidad **no para**. Un aviso que llega cuando ya no se puede hacer nada
 * no es un aviso, es un epitafio — y en el vídeo se ve exactamente eso: la
 * pista entera consumida y el avión saliéndose por el final.
 *
 * La cuenta buena es la de siempre: lo que se recorre mientras uno reacciona,
 * más `v²/2a`. Y se avisa con un tercio de margen encima, porque quien está a
 * los mandos tiene cinco años y el freno hay que encontrarlo.
 */
function runningOutOfRunway(state: FlightState, metresLeft: number): boolean {
  if (!state.onGround || state.crashed) return false;
  if (state.airspeed < 8) return false;
  const v = state.airspeed;
  return metresLeft < (v * REACCION + (v * v) / (2 * FRENADA)) * MARGEN_PISTA;
}

/** Lo que se tarda en reaccionar y encontrar el freno, s. */
const REACCION = 1.5;

/** Lo que frena una avioneta en asfalto seco, m/s². */
const FRENADA = 2.5;

/** Y cuánto antes se avisa de lo justo. */
const MARGEN_PISTA = 1.35;


/**
 * El hangar: la pantalla que se ve antes de volar.
 *
 * Hasta ahora había cuatro escenarios y a tres solo se llegaba escribiendo
 * `?escenario=tenerife-norte` en la barra del navegador. Una niña de cuatro
 * años no hace eso. Todo lo que se ha construido —dos aeródromos reales, sus
 * letras amarillas, sus puntos de espera— estaba colgado de una casa sin
 * puerta.
 *
 * Dos decisiones que mandan sobre todo lo demás:
 *
 * **El plano del aeródromo se dibuja con sus propios datos.** La ficha de
 * Silvio Pettirossi no lleva un icono de aeropuerto: lleva Silvio Pettirossi,
 * sus 54 calles de rodaje y su pista de 3,3 km, sacados del mismo fichero que
 * dibuja el juego. Dos aeropuertos no se parecen en nada vistos desde arriba,
 * y esa es exactamente la diferencia que hay que enseñar. Además no puede
 * mentir: si algún día el plano de la ficha y el del juego dejan de
 * coincidir, es que el fichero cambió.
 *
 * **El color de la ficha sale de la paleta del escenario.** El Chaco es
 * ocre pálido, el valle es verde, Tenerife es azul y roca. Quien no lee
 * distingue los cuatro sitios por el color antes que por el nombre, que es
 * como se distinguen los sitios de verdad.
 *
 * Lo que aquí **no** hay, a propósito: ninguna edad, ninguna palabra
 * imprescindible y ningún «modo fácil». Los tramos se eligen por su ave, por
 * sus peldaños y por el panel que traen, que es lo que de verdad cambia de un
 * peldaño al siguiente. Nadie quiere elegir el modo de pequeños.
 */

import { TIERS, type Tier } from "../flight/tiers";
import { canalesDe, type Peldano } from "../flight/escalera";
import { abrirExplicacion, ponerVozDeLasExplicaciones } from "./explicaciones";
import { quitarRotulo, tocarEnLaHoja } from "./carta/tocar-la-carta";
import { VozDelHangar } from "../audio/voz-del-hangar";
import { ponerLasDeSerie } from "./explicaciones-de-serie";
// La ventana de las explicaciones, que se apunta sola al cargarse: el hangar
// abre la de los bomberos antes de que haya vuelo. Ver `abrirBomberos`.
import "./ventana-de-explicacion";
import type { Aerodrome } from "../world/aerodrome";
import { dibujarElFijo, encajeDelFijo, type FijoEnElPlano } from "./fijo-en-el-plano";
import { AIRCRAFT, type AircraftConfig } from "../flight/aircraft";
import {
  cabeEn,
  campoDe,
  destinosParaEsteAvion,
  elQueQuepa,
  type PorQueNo,
  type Veredicto,
} from "../flight/cabe";
import { camposDeLaRuta, tramosDelPlan } from "../flight/alterno";
import { cargaParaElPlan, combustibleDelPlan, loQueCabe } from "../flight/combustible";
import { cargaDeSuTipo, hojaDeSuFicha, type Hoja } from "../flight/hoja-de-carga";
import {
  conGente,
  hojaDelPeldano,
  llevaCentrado,
  mandosDeLaHoja,
  pasarEnLaHoja,
  tocarAsiento,
  tocarBodega,
  amarrarEnLaHoja,
  PASO_CARGA,
  veredicto as veredictoDeLaHoja,
  vistaDeLaHoja,
  type VueloDeLaHoja,
} from "./hoja-de-carga";
import { leerMetar, pedirMetar, proxyDelParte, vientoDeCasa, type Meteo } from "../world/meteo";
import { FABRICANTE, modeloPorId } from "../flight/flota";
import { AERONAVES, aeronavePorId, laQueSeVuelaEn, seVuelaEn } from "../flight/aeronaves";
import { esHelicoptero } from "../flight/helicoptero-en-el-juego";
import {
  type FormaDeHelicoptero,
  formaDelAparato,
  helicopteroDesdeArriba,
  helicopteroDePerfil,
} from "./dibujos-del-helicoptero";
import { retratoDe, TAMANO_DE_RETRATO } from "./retratos";
import { AVES, LADO_DEL_AVE } from "./aves";
import { TarjetaDelAvion } from "./tarjeta-del-avion";
import { caraDentro } from "./inicio";
import { DIBUJOS, dibujoEn } from "./senal";
import type { EscenaDelInicio } from "../flight/inicio";
import { capitulosHechos } from "../flight/capitulos-hechos";
import { LECCIONES, VUELTA, type Leccion } from "../flight/lecciones";
import {
  ejerciciosPara,
  seOfrece,
  type Ejercicio,
} from "../flight/ejercicios";
import { missionsFor } from "../content/missions";
import { camposDeLaMision, objectiveTarget, type Mission } from "../missions/types";
import {
  DEL_HANGAR,
  SCENARIOS,
  conViento,
  destinosDe,
  oaciDe,
  type Scenario,
} from "../world/scenarios";
import { cabeceraEnUso } from "../world/cabecera-en-uso";
import { pendienteAlDespegar } from "../world/pendiente-de-la-pista";
import { PROXIMAMENTE } from "../world/proximamente";
import {
  abrirFichaDeLaCarta,
  campoTocado,
  cartaDePie,
  colocarLaCarta,
  mapaDelPais,
  type RutaEnElMapa,
} from "./mapa-del-pais";
import { engancharElLapiz, fraseDeLaTraza } from "./carta/trazar-la-ruta";
import { LOCALES, LOCALE_NAMES, getLocale, setLocale, t } from "../i18n";
import { cielo, marca, pie } from "./marca";
import { elegirMundo, mundoElegido } from "./mundo";
import { hayPizarra, ponerPizarra, PIZARRA } from "./pizarra";
import { nombreCorto, partesDelNombre } from "./nombre-del-campo";
import {
  leerProgreso,
  leerTexto,
  ponerProgreso,
  ponerTexto,
} from "../datos/guardado";

/** Lo que el hangar devuelve cuando alguien le da al botón de despegar. */
export interface Eleccion {
  readonly scenario: Scenario;
  readonly tier: Tier;
  readonly leccion: Leccion;
  /** Con qué avión se vuela. Ver `flight/flota.ts`. */
  readonly aircraft: AircraftConfig;
  /**
   * La misión elegida, si se eligió una.
   *
   * Va aparte de la lección porque son dos cosas distintas: la lección es
   * **qué se practica** —rodar, despegar, aterrizar— y la misión es **a dónde
   * se va**. Elegir una misión implica una lección, la de dar una vuelta, que
   * es la que deja el avión en la pista sin guías por medio; pero elegir una
   * lección no implica ninguna misión.
   */
  readonly mision: Mission | null;
  /**
   * **El ejercicio de emergencia**, si se eligió uno. Va aparte de la lección
   * por lo mismo que la misión: la lección dice desde dónde se empieza —la
   * pista o el aire— y el ejercicio, qué va a fallar. Elegir un ejercicio
   * pone su lección y deja la vuelta al campo como destino, que una
   * emergencia se practica en casa. Ver `flight/ejercicios.ts`.
   */
  readonly ejercicio: Ejercicio | null;
  /**
   * A dónde se va: el identificador de uno de los destinos del sitio, o el
   * del propio sitio para una vuelta al campo. Ver `destinosPosibles`.
   */
  readonly destino: string;
  /**
   * **El modo inicio**: el primer vuelo, paso a paso, con Jazlyn —`despegar`—,
   * o la segunda escena, aterrizar con ella. Es su propio vuelo —el sitio, el
   * avión y el peldaño los pone él— y no cambia nada de lo elegido. Ver
   * `flight/inicio.ts`, `flight/inicio-aterrizar.ts` y `main.ts`.
   */
  readonly inicio?: EscenaDelInicio;
  /** **El capítulo del vuelo largo, si no es el tercero**: el de la ficha de Madrid o el de la noche. */
  readonly capitulo?: 1 | 2;
  /**
   * **La hoja de carga** de este avión: cuánta gente sube y si se llenan los
   * depósitos. Ver `flight/hoja-de-carga.ts` y `ui/hoja-de-carga.ts`.
   */
  readonly hoja?: Hoja;
}

// ── Qué cambia en cada tramo ─────────────────────────────────────────────
//
// Aquí iban cuatro aves y tardaron en llegar: los dos primeros intentos
// salieron huevos con pico y libélulas, y mientras tanto la ficha llevó **el
// panel de ese tramo**. Ya están —ver `ui/aves.ts`—, y el panel no se va:
// el ave arriba, que es por lo que se elige, y el panel debajo, que es lo que
// se gana al subir. Porque un tramo no es un personaje: es cuánta física se
// te confía, y eso se ve en los instrumentos. Guyrami vuela sin ninguno; Tukã
// tiene dibujos; Taguato, cifras; Taguato Ruvicha, los seis relojes de un
// avión de verdad.
//
// **Debajo y no al pasar por encima**: en una tablet o un teléfono no se pasa
// por encima de nada, y un panel que solo sale con ratón es un panel que
// quien más lo necesita no ve.

const panel = (cuerpo: string): string => `
  <svg class="ficha__panel" viewBox="0 0 120 84" aria-hidden="true">
    <rect class="panel__cielo" x="0" y="0" width="120" height="40" rx="3" />
    <rect class="panel__tierra" x="0" y="40" width="120" height="44" rx="3" />
    <path class="panel__horizonte" d="M0 40 h120" />
    ${cuerpo}
  </svg>
`;

/** Guyrami: la ventanilla y nada más. Se vuela mirando fuera. */
const GUYRAMI_SVG = panel("");

/**
 * Tukã: dibujos. Cada instrumento es una imagen, no un número.
 *
 * Y las dos imágenes tienen que **distinguirse entre sí**, que en el primer
 * intento las dos eran una loma con una flecha y parecían el mismo
 * instrumento repetido. La velocidad son barras que crecen; la altura, una
 * loma con el avión por encima.
 */
const TUKA_SVG = panel(`
  <rect class="panel__caja" x="8" y="48" width="46" height="30" rx="5" />
  <rect class="panel__pinta" x="15" y="66" width="6" height="7" rx="1.5" />
  <rect class="panel__pinta" x="24" y="61" width="6" height="12" rx="1.5" />
  <rect class="panel__pinta" x="33" y="56" width="6" height="17" rx="1.5" />
  <path class="panel__aguja" d="M42 60 l7 6 l-7 6 z" />
  <rect class="panel__caja" x="66" y="48" width="46" height="30" rx="5" />
  <path class="panel__pinta" d="M71 73 l12-14 l12 14 z" />
  <path class="panel__aguja" d="M92 56 l13-3 l-4 3 l4 3 z" />
  <circle class="panel__aguja" cx="88" cy="56" r="2.6" />
`);

/** Taguato: cifras. Es cuando aparecen los números y sus unidades. */
const TAGUATO_SVG = panel(`
  <rect class="panel__caja" x="6" y="48" width="32" height="30" rx="5" />
  <rect class="panel__cifra" x="11" y="55" width="22" height="8" rx="2" />
  <rect class="panel__cifra" x="11" y="67" width="14" height="4" rx="1.6" />
  <rect class="panel__caja" x="44" y="48" width="32" height="30" rx="5" />
  <rect class="panel__cifra" x="49" y="55" width="22" height="8" rx="2" />
  <rect class="panel__cifra" x="49" y="67" width="14" height="4" rx="1.6" />
  <rect class="panel__caja" x="82" y="48" width="32" height="30" rx="5" />
  <rect class="panel__cifra" x="87" y="55" width="22" height="8" rx="2" />
  <rect class="panel__cifra" x="87" y="67" width="14" height="4" rx="1.6" />
`);

/**
 * Taguato Ruvicha: los seis relojes.
 *
 * No son seis círculos de adorno: es **el six-pack**, dos filas de tres, la
 * disposición que llevan todos los aviones del mundo desde los años cincuenta
 * y en ese orden. Quien la reconozca aquí la va a reconocer en la cabina de un
 * avión de línea.
 */
const RUVICHA_SVG = panel(
  Array.from({ length: 6 }, (_, i) => {
    const cx = 24 + (i % 3) * 36;
    const cy = 54 + Math.floor(i / 3) * 21;
    // Cada aguja mira a un sitio distinto: seis relojes con la aguja clavada
    // en el mismo punto no parecen instrumentos, parecen un dibujo repetido.
    const a = (i * 47 - 60) * (Math.PI / 180);
    return `
      <circle class="panel__reloj" cx="${cx}" cy="${cy}" r="9" />
      <path class="panel__aguja"
            d="M${cx} ${cy} l${(Math.sin(a) * 6.5).toFixed(1)} ${(-Math.cos(a) * 6.5).toFixed(1)}" />
      <circle class="panel__eje" cx="${cx}" cy="${cy}" r="1.5" />`;
  }).join(""),
);

const PANELES: Record<string, string> = {
  guyrami: GUYRAMI_SVG,
  tuka: TUKA_SVG,
  taguato: TAGUATO_SVG,
  "taguato-ruvicha": RUVICHA_SVG,
};

// ── El plano del aeródromo ───────────────────────────────────────────────

/** Un punto del fichero, pasado a coordenadas de dibujo. La Y del norte sube. */
const aPantalla = (p: readonly [number, number]): string => `${p[0]},${-p[1]}`;

export interface Caja {
  readonly cx: number;
  readonly cy: number;
  readonly lado: number;
}

/**
 * La caja que ocupa un escenario visto desde arriba.
 *
 * **Es la caja de lo dibujado, no la distancia al punto de referencia.** El
 * primer intento midió desde el origen del fichero, y el origen es el punto de
 * referencia del aeropuerto, que en Silvio Pettirossi está a casi trescientos
 * metros de la pista y descentrado respecto a las plataformas: salía una caja
 * el doble de grande de lo que hay, y por eso Asunción se veía más pequeña que
 * Tenerife siendo mayor. Es el mismo error de marcos de siempre, otra vez, y
 * van diez.
 */
export function caja(escenario: Scenario): Caja {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const mirar = (pts: readonly (readonly [number, number])[]) => {
    for (const [x, y] of pts) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  };

  const aero = escenario.aerodrome;
  if (aero) {
    for (const p of aero.runways) mirar(p.centerline);
    for (const c of aero.taxiways) mirar(c.path);
    for (const p of aero.aprons) mirar(p.polygon);
  } else {
    const { length, heading } = escenario.runway;
    const h = (heading * Math.PI) / 180;
    mirar([
      [(-Math.sin(h) * length) / 2, (-Math.cos(h) * length) / 2],
      [(Math.sin(h) * length) / 2, (Math.cos(h) * length) / 2],
    ]);
  }

  if (!Number.isFinite(minX))
    return { cx: 0, cy: 0, lado: escenario.runway.length };
  return {
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    // Un margen del diez por ciento, para que la pista no muera en el filo.
    lado: Math.max(maxX - minX, maxY - minY) * 1.1,
  };
}

/**
 * El plano de un escenario, dibujado con sus propios datos.
 *
 * Cuando hay aeródromo real se dibuja lo que hay: plataformas, calles de
 * rodaje y pista, cada cosa con su grosor. Cuando no —los escenarios
 * inventados—, se dibuja su pista y ya, que es lo único que hay.
 *
 * Todos comparten escala, así que **la ficha de Silvio Pettirossi se ve más
 * grande que la del valle porque lo es**: 3,4 km de pista contra 1,1. Cuatro
 * iconos iguales no dirían eso; cuatro planos a escala sí, y sin una palabra.
 */
/**
 * El plano de un aeródromo, en SVG y en coordenadas de su fichero.
 *
 * Se exporta porque lo usan dos: las fichas del hangar —para elegir dónde
 * volar— y la pantalla de fin de vuelo, que dibuja encima **la traza de lo que
 * acabás de hacer**. Es el mismo dibujo y tiene que serlo: quien reconoce el
 * plano en el hangar reconoce su vuelo al acabarlo.
 *
 * `traza`, si viene, son puntos en coordenadas del fichero (x al este, y al
 * norte) y se dibuja como una polilínea encima de todo.
 *
 * `otros` son los aeródromos de los otros campos del vuelo, **ya corridos** a
 * esas mismas coordenadas. Sin ellos, el plano de un vuelo de Gran Canaria a
 * Los Rodeos enseñaba Gando como un punto y una raya que se acababa en
 * blanco, donde tenía que estar el aeropuerto al que se llegó.
 *
 * `fijo`, si viene, es el de «Dos radiales que se cortan»: sus dos rayas, la
 * cruz y el avión, encima de la traza y con el encuadre de ellos y no el del
 * aeródromo. Ver `fijo-en-el-plano.ts`.
 */
export function plano(
  escenario: Scenario,
  escala: number,
  traza?: readonly (readonly [number, number])[],
  otros: readonly Aerodrome[] = [],
  fijo?: FijoEnElPlano,
): string {
  const encaje = caja(escenario);
  /*
   * **Y si hay traza, la ventana la tiene que contener.**
   *
   * El encuadre sale del aeródromo, que es lo que se dibuja en el hangar. Un
   * vuelo se va mucho más lejos —un circuito son cinco kilómetros y una vuelta
   * al pueblo, veinte—, así que sin esto la raya se saldría por el borde y lo
   * que se vería sería un trozo de vuelo, que es peor que no verlo.
   */
  const { cx, cy, lado } = fijo ? encajeDelFijo(fijo, traza) : traza?.length ? conLaTraza(encaje, traza) : encaje;
  // **Con suelo de escala.** Todas comparten escala para que se vea de un
  // vistazo cuál es la pista larga, pero sin suelo el valle salía como un
  // palito perdido en medio de la ficha. Con el suelo al 55 % la diferencia se
  // sigue leyendo —el valle ocupa la mitad que Asunción— y el pequeño se ve.
  const v = Math.max(lado, escala * 0.55) * 1.15;
  /*
   * **La ventana es apaisada, como la tarjeta.** Era cuadrada, y mientras la
   * tarjeta también lo era no se notaba; al dejarla en 5/3 el plano se salía
   * por abajo y las calles de rodaje de Asunción se dibujaban encima del
   * nombre. Con la ventana de la misma proporción que el hueco, lo que se
   * dibuja cae dentro. El 1,15 es el margen: `lado` mide el aeródromo, y las
   * marcas de cabecera y el grosor del trazo se salen un poco de esa medida.
   */
  const ancho = (v * 5) / 3;
  const vb = `${cx - ancho / 2} ${-cy - v / 2} ${ancho} ${v}`;
  const aero = escenario.aerodrome;
  const elFijo = fijo ? dibujarElFijo(fijo, traza, { x: cx - ancho / 2, y: -cy - v / 2, ancho, alto: v }) : null;

  /** Las dos cabeceras, marcadas. Sin esto una pista corta es una raya y ya. */
  const umbrales = (
    a: readonly [number, number],
    b: readonly [number, number],
    ancho: number,
  ): string => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const px = (-dy / l) * (ancho / 2);
    const py = (dx / l) * (ancho / 2);
    return [a, b]
      .map(
        (p) =>
          `<line class="plano__umbral" x1="${p[0] - px}" y1="${-(p[1] - py)}"
                 x2="${p[0] + px}" y2="${-(p[1] + py)}" />`,
      )
      .join("");
  };

  if (!aero) {
    const { length, heading, width } = escenario.runway;
    const h = (heading * Math.PI) / 180;
    const a: readonly [number, number] = [
      (-Math.sin(h) * length) / 2,
      (-Math.cos(h) * length) / 2,
    ];
    const b: readonly [number, number] = [
      (Math.sin(h) * length) / 2,
      (Math.cos(h) * length) / 2,
    ];
    return `
      <svg class="ficha__plano" viewBox="${vb}" preserveAspectRatio="xMidYMid meet"
           aria-hidden="true">
        <line class="plano__pista" x1="${a[0]}" y1="${-a[1]}" x2="${b[0]}" y2="${-b[1]}" />
        ${umbrales(a, b, width * 2.6)}
        ${elFijo?.debajo ?? ""}
        ${dibujarTraza(traza)}
        ${elFijo?.encima ?? ""}
      </svg>`;
  }

  // Los tres dibujos de un aeródromo, en capas: primero todas las
  // plataformas, luego las calles y encima las pistas, sean del campo que
  // sean. Con dos aeródromos pintados uno detrás de otro, las plataformas del
  // segundo taparían las pistas del primero allí donde se toquen.
  const todos = [aero, ...otros];
  const rodaduras = todos
    .flatMap((a) => a.taxiways)
    .filter((c) => c.path.length > 1)
    .map(
      (c) =>
        `<polyline class="plano__rodadura" points="${c.path.map(aPantalla).join(" ")}" />`,
    )
    .join("");

  const plataformas = todos
    .flatMap((a) => a.aprons)
    .filter((p) => p.polygon.length > 2)
    .map(
      (p) =>
        `<polygon class="plano__plataforma" points="${p.polygon.map(aPantalla).join(" ")}" />`,
    )
    .join("");

  const pistas = todos
    .flatMap((a) => a.runways)
    .filter((p) => p.centerline.length > 1)
    .map((p) => {
      const eje = p.centerline;
      const a = eje[0]!;
      const b = eje[eje.length - 1]!;
      return (
        `<polyline class="plano__pista" points="${eje.map(aPantalla).join(" ")}" />` +
        umbrales(a, b, (p.widthM ?? 45) * 2.6)
      );
    })
    .join("");

  return `
    <svg class="ficha__plano" viewBox="${vb}" preserveAspectRatio="xMidYMid meet"
         aria-hidden="true">
      ${plataformas}${rodaduras}${pistas}
      ${elFijo?.debajo ?? ""}
      ${dibujarTraza(traza)}
      ${elFijo?.encima ?? ""}
    </svg>`;
}

/** Agranda el encuadre hasta que quepan el aeródromo y la traza. */
function conLaTraza(
  encaje: Caja,
  traza: readonly (readonly [number, number])[],
): Caja {
  let minX = encaje.cx - encaje.lado / 2;
  let maxX = encaje.cx + encaje.lado / 2;
  let minY = encaje.cy - encaje.lado / 2;
  let maxY = encaje.cy + encaje.lado / 2;
  for (const [x, y] of traza) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  return {
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    lado: Math.max(maxX - minX, maxY - minY),
  };
}

/**
 * La traza del vuelo, encima del plano.
 *
 * Va la última porque va encima de todo: es lo que se mira. Y lleva su propio
 * largo escrito —`pathLength`— para que la animación que la dibuja no dependa
 * de cuántos metros se volaran: un circuito de cinco kilómetros y una vuelta a
 * la manzana tienen que tardar lo mismo en pintarse.
 */
function dibujarTraza(traza?: readonly (readonly [number, number])[]): string {
  if (!traza || traza.length < 2) return "";
  const puntos = traza.map(([x, y]) => `${x},${-y}`).join(" ");
  return `<polyline class="plano__traza" pathLength="100" points="${puntos}" />`;
}

/** El designador pintado en la cabecera, si el aeródromo lo trae. */
export function designador(escenario: Scenario): string {
  const nombres = Object.keys(
    escenario.aerodrome?.runways[0]?.thresholds ?? {},
  );
  if (nombres.length >= 2) return `${nombres[0]}/${nombres[1]}`;
  // Los escenarios inventados sí calculan el número: es su rumbo magnético
  // partido por diez, que es de donde sale el número de una pista.
  const mag =
    (escenario.runway.heading + escenario.magneticVariation + 360) % 360;
  const n = Math.round(mag / 10) || 36;
  const otro = ((n + 17) % 36) + 1;
  return `${String(n).padStart(2, "0")}/${String(otro).padStart(2, "0")}`;
}

/**
 * Los dos colores de la ficha, sacados de la paleta del escenario.
 *
 * No son colores elegidos a mano: son el cielo y el suelo de ese sitio, los
 * mismos que se van a ver al volar. Por eso el Chaco sale pálido, el valle
 * verde y Tenerife azul y roca, y por eso quien no lee los distingue.
 */
export function pieles(escenario: Scenario): { cielo: string; suelo: string } {
  const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
  const bandas = escenario.bands;
  return {
    cielo: hex(escenario.sky.zenith),
    suelo: hex(bandas[Math.min(2, bandas.length - 1)]?.colour ?? 0x4d6136),
  };
}

/** El idioma en el formato que entiende `Intl`. */
const idioma = (): string => (getLocale() === "gug" ? "es-PY" : getLocale());

/*
 * El nombre de un sitio sin lo de detrás de la coma, para la barra
 * (`nombreCorto`, en `nombre-del-campo.ts`, y de aquí lo toma el cuaderno).
 *
 * «Mariscal Estigarribia, el Chaco» no cabe en el paso de un teléfono: en dos
 * renglones salía «Mariscal Estigarribia, e…», que es peor que no poner la
 * coletilla. La tarjeta del destino del vuelo ya lo corta igual, y la ficha,
 * que tiene sitio, lo lleva entero.
 */
export { nombreCorto };

// ── La pantalla ──────────────────────────────────────────────────────────

const ESCALA = Math.max(...DEL_HANGAR.map((e) => caja(e).lado));

function fichaDeSitio(escenario: Scenario, elegido: boolean): string {
  const { cielo, suelo } = pieles(escenario);
  // Con la coma decimal que toca. `toFixed` da un punto, y «3.4 km» en un
  // producto para Paraguay está mal escrito.
  const km = (escenario.runway.length / 1000).toLocaleString(idioma(), {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const aero = escenario.aerodrome;

  /*
   * El código OACI, en grande y sobre el plano.
   *
   * Es la matrícula de un aeropuerto: cuatro letras que lo identifican en todo
   * el mundo, y las dos primeras dicen la región —SG es Paraguay, GC son las
   * Canarias—. Quien aprenda aquí que Asunción es SGAS ha aprendido algo que
   * usa un comandante todos los días, y no cuesta nada: ya está en el fichero.
   *
   * Los escenarios inventados no llevan ninguno, porque inventarse un código
   * OACI es inventarse el de alguien.
   */
  /*
   * Los dos datos van **en la misma pastilla y arriba a la izquierda**. Iban
   * uno en cada esquina de arriba y la cota de Tenerife quedaba justo debajo
   * de la marca de elegido: 633 m tapados por un visto.
   */
  const ficha =
    aero &&
    `<span class="plano__ficha"><b>${aero.id}</b>${
      aero.elevationM != null ? `<i>${Math.round(aero.elevationM)} m</i>` : ""
    }</span>`;

  return `
    <button class="ficha ficha--sitio" type="button" role="radio"
            aria-checked="${elegido}" tabindex="${elegido ? 0 : -1}"
            data-sitio="${escenario.id}"
            style="--cielo: ${cielo}; --suelo: ${suelo}">
      <span class="ficha__lienzo">${ficha || ""}${plano(escenario, ESCALA)}</span>
      <span class="ficha__pie">
        <!--
          En dos filas. En una sola, «Valle de la Cordillera» y «Llanura del
          Chaco» se partían en dos líneas y descuadraban la ficha: el nombre
          necesita el ancho entero y los datos caben de sobra en su renglón.
        -->
        <span class="ficha__renglon">
          <span class="ficha__numero">${designador(escenario)}</span>
          <span class="ficha__dato">${km} km</span>
        </span>
        <span class="ficha__nombre">${t(escenario.nameKey as never)}</span>
      </span>
    </button>`;
}

// ── A dónde se va ────────────────────────────────────────────────────────
//
// Preguntado por el dueño del juego: «¿cómo sabe el jugador qué aeropuerto
// es?, ¿cómo cambia el combustible o la hoja de ruta en función del destino
// elegido?». No lo sabía y no cambiaba: el destino se elegía en el aire
// tocando una tarjeta, el hangar no preguntaba a dónde se iba, y la carga era
// la misma fuera a donde fuera.
//
// Un vuelo de verdad empieza por ahí: a dónde, por dónde, con cuánto y a qué
// sitio se va si allí no se puede. Aquí se elige el destino con su dibujo —el
// plano de su aeródromo, como las fichas de sitio—, y cada ficha enseña lo
// que ese destino cuesta: la barra del depósito con lo que se va a cargar, y
// el alternativo con su indicativo.

/** Los destinos de la ruta de este sitio, quepa o no el avión. */
function destinosDeLaRuta(sitio: Scenario): readonly Scenario[] {
  return destinosDe(sitio)
    .map((id) => SCENARIOS.find((e) => e.id === id))
    .filter((e): e is Scenario => e !== undefined);
}

/** Los destinos a los que este avión puede ir desde este sitio. */
export function destinosPosibles(
  sitio: Scenario,
  avion: AircraftConfig,
): readonly Scenario[] {
  return destinosParaEsteAvion(avion, destinosDeLaRuta(sitio));
}

/** Un destino de la ruta al que este avión no llega, y con qué sí. */
export interface DestinoQueNoCabe {
  readonly destino: Scenario;
  /** Por qué no, con lo que pide y lo que hay. Ver `cabeEn`. */
  readonly veredicto: Veredicto;
  /**
   * **El mayor avión de la flota que sí cabe** en los dos campos, el de
   * salida y ese, o `null` si no hay ninguno.
   */
  readonly propuesto: AircraftConfig | null;
}

/**
 * **Los destinos a los que este avión no llega, y por qué.**
 *
 * El hangar los escondía: con el JAZ 120 en Pettirossi, Yvytu Rape —900
 * metros de hierba— y Encarnación —1.990 de los 2.562 que pide— no salían,
 * el paso de «¿A dónde vas?» desaparecía entero y el vuelo se quedaba en la
 * vuelta al campo sin que nadie supiera por qué. «Hace rato podía ir desde
 * Pettirossi hasta otro punto, ahora nada.»
 *
 * Que ese avión no vaya allí es verdad y se queda. Lo que estaba mal era
 * esconderlo: las normas se muestran, no se imponen. Así que se enseñan
 * apagados, con el porqué dibujado, y con el avión que sí iría.
 */
export function destinosQueNoCaben(
  sitio: Scenario,
  avion: AircraftConfig,
): readonly DestinoQueNoCabe[] {
  const aqui = campoDe(sitio);
  const salen = AIRCRAFT.filter((a) => cabeEn(a, aqui).cabe);
  return destinosDeLaRuta(sitio).flatMap((destino) => {
    const alli = campoDe(destino);
    const veredicto = cabeEn(avion, alli);
    if (veredicto.cabe) return [];
    const mayor = elQueQuepa(avion, alli, salen);
    return [
      {
        destino,
        veredicto,
        propuesto: mayor !== avion && cabeEn(mayor, alli).cabe ? mayor : null,
      },
    ];
  });
}

/**
 * **Las rutas de este sitio tal como las ve este avión**, para el mapa del
 * país: las que hace, y las que no con el avión que sí las haría. Es la misma
 * cuenta que las fichas —`destinosPosibles` y `destinosQueNoCaben`—, así que
 * el mapa y las fichas no pueden decir cosas distintas.
 */
export function rutasDelMapa(
  sitio: Scenario,
  avion: AircraftConfig,
): readonly RutaEnElMapa[] {
  return [
    ...destinosPosibles(sitio, avion).map((destino) => ({
      destino,
      cabe: true,
      con: null,
    })),
    ...destinosQueNoCaben(sitio, avion).map(({ destino, propuesto }) => ({
      destino,
      cabe: false,
      con: propuesto?.id ?? null,
    })),
  ];
}

/**
 * El destino que se propone si no se ha elegido ninguno.
 *
 * Para dar una vuelta, el vecino más cercano, que es lo que hacía el juego
 * antes de que se pudiera elegir: **no hay que elegir nada para volar a otro
 * sitio**. Para las lecciones y las misiones, la vuelta al campo, que es lo
 * que se practica en ellas.
 */
export function destinoPorDefecto(
  sitio: Scenario,
  avion: AircraftConfig,
  leccion: Leccion,
  mision: Mission | null,
): string {
  if (mision || leccion.id !== VUELTA.id) return sitio.id;
  const campos = camposDeLaRuta(sitio, destinosPosibles(sitio, avion));
  const casa = campos[0]!;
  let mejor = sitio.id;
  let corto = Infinity;
  for (const c of campos.slice(1)) {
    const d = Math.hypot(c.x - casa.x, c.z - casa.z);
    if (d < corto) {
      corto = d;
      mejor = c.id;
    }
  }
  return mejor;
}

/** La clave con la que se recuerda el destino de cada sitio. */
export const recuerdoDelDestino = (sitio: Scenario): string =>
  `destino.${sitio.id}`;

/** Los kilos, como se leen: en kilos hasta diez mil, luego en toneladas. */
function kilos(kg: number): string {
  if (kg < 10000) return `${Math.round(kg).toLocaleString(idioma())} kg`;
  return `${(kg / 1000).toLocaleString(idioma(), { maximumFractionDigits: 1 })} t`;
}

/**
 * El depósito que se va a llevar, dibujado.
 *
 * Una barra que se llena en proporción a lo que cabe en ese avión, con el
 * surtidor delante: **se ve sin leer que ir más lejos pide más**, que es la
 * lección entera. El número va al lado para quien lee, en kilos, que es como
 * se escribe en un plan de vuelo.
 */
function deposito(avion: AircraftConfig, carga: number): string {
  const lleno = Math.max(0.04, Math.min(1, carga / loQueCabe(avion)));
  return `
    <span class="ficha__deposito" aria-label="${t("hangar.combustible")}: ${kilos(carga)}">
      <svg class="deposito__surtidor" viewBox="0 0 24 24" aria-hidden="true"
           fill="none" stroke="currentColor" stroke-width="1.9"
           stroke-linecap="round" stroke-linejoin="round">
        <path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16" />
        <path d="M4 21h12M8 8h4" />
        <path d="M15 11h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V9l-3-3" />
      </svg>
      <span class="deposito__barra" aria-hidden="true"><i style="width: ${(lleno * 100).toFixed(0)}%"></i></span>
      <span class="ficha__dato">${kilos(carga)}</span>
    </span>`;
}

/**
 * El circuito alrededor del campo: la vuelta al campo, dibujada.
 *
 * Es el rectángulo de esquinas redondas que vuela cualquier escuela —salir,
 * dar la vuelta y volver a la misma pista— puesto encima del plano del
 * aeródromo. Sin palabras: la raya sale de la pista y vuelve a ella.
 */
const CIRCUITO = `
  <svg class="ficha__circuito" viewBox="0 0 100 60" aria-hidden="true">
    <rect x="14" y="9" width="72" height="42" rx="18" />
    <path d="M50 5.5 l6 3.5 l-6 3.5 z" />
  </svg>`;

/**
 * **El nombre de un campo y su comarca**, por separado: «Pedro Juan
 * Caballero» y «, Amambay». En la ficha estrecha de la pizarra, con la carta
 * de pie, la comarca no cabe y se aparta —sigue ahí para el lector de
 * pantalla, y entera en la ficha de la carta al tocar el campo—; cortar el
 * nombre con «…» dejaba «Yvytu Rape, Granja Ó…». Ver `style.css`,
 * «¿A dónde vas?», entera y sin desplazar.
 */
function nombreYComarca(entero: string): string {
  const { nombre, sitio } = partesDelNombre(entero);
  if (!sitio) return entero;
  return `${nombre}<span class="ficha__comarca">, ${sitio}</span>`;
}

/**
 * La ficha de un destino: su plano, su distancia, su alternativo y su carga.
 *
 * `destino` nulo es la vuelta al campo: el plano de casa con el circuito
 * encima.
 */
function fichaDeDestino(
  sitio: Scenario,
  destino: Scenario | null,
  avion: AircraftConfig,
  elegido: boolean,
): string {
  const campos = camposDeLaRuta(sitio, destinosPosibles(sitio, avion));
  const casa = campos[0]!;
  const donde = destino ?? sitio;
  const aqui = campos.find((c) => c.id === donde.id) ?? casa;
  const tramos = tramosDelPlan(casa, aqui, campos);
  const carga = cargaParaElPlan(avion, tramos);
  const { cielo, suelo } = pieles(donde);
  const oaci = oaciDe(donde);
  const km = Math.round(tramos.alDestino / 1000);
  const alterno = tramos.alterno ? oaciDe(tramos.alterno.escenario) : null;
  return `
    <button class="ficha ficha--sitio ficha--destino" type="button" role="radio"
            aria-checked="${elegido}" tabindex="${elegido ? 0 : -1}"
            data-destino="${donde.id}"
            style="--cielo: ${cielo}; --suelo: ${suelo}">
      <span class="ficha__lienzo">${
        oaci ? `<span class="plano__ficha"><b>${oaci}</b></span>` : ""
      }${plano(donde, destino ? ESCALA : caja(sitio).lado * 2.2)}${
        destino ? "" : CIRCUITO
      }</span>
      <span class="ficha__pie">
        <span class="ficha__renglon">
          ${
            destino
              ? `<span class="ficha__numero">${km.toLocaleString(idioma())} km</span>`
              : `<span class="ficha__numero">${designador(sitio)}</span>`
          }
          ${
            // ALTN es la abreviatura de un plan de vuelo, y como los rótulos
            // de los instrumentos no se traduce: es la que se va a encontrar
            // quien vuele de verdad.
            alterno ? `<span class="ficha__dato">ALTN ${alterno}</span>` : ""
          }
        </span>
        <span class="ficha__nombre">${
          destino ? nombreYComarca(t(destino.nameKey as never)) : t("hangar.vuelta")
        }</span>
        ${deposito(avion, carga)}
      </span>
    </button>`;
}

/**
 * La ficha de un destino al que **este avión no llega**: apagada, con el
 * porqué dibujado encima y el avión que sí iría.
 *
 * Tres canales, como todo lo que importa aquí. El dibujo de `dibujoDeNoCabe`
 * para quien no lee; la cuenta —lo que pide y lo que hay— para quien sí; y el
 * retrato del avión que cabe, encendido en una ficha apagada, que es la
 * propuesta. Tocarla la acepta: se cambia a ese avión y se va allí. No es un
 * castigo ni un callejón: es la misma pregunta de «¿a dónde vas?» contestada
 * con la verdad de ese avión.
 */
function fichaDeDestinoQueNoCabe(
  sitio: Scenario,
  { destino, veredicto, propuesto }: DestinoQueNoCabe,
  /** El peldaño de la escalera del tramo elegido: decide si hay cifras. */
  peldano: Peldano,
): string {
  const campos = camposDeLaRuta(sitio, [destino]);
  const casa = campos[0]!;
  const aqui = campos.find((c) => c.id === destino.id) ?? casa;
  const km = Math.round(tramosDelPlan(casa, aqui, campos).alDestino / 1000);
  const { cielo, suelo } = pieles(destino);
  const oaci = oaciDe(destino);
  const nombre = t(destino.nameKey as never);
  const m = (n: number): string => Math.round(n).toLocaleString(idioma());
  const cuenta = cuentaDeNoCabe(veredicto, peldano, m);
  const bomberos = veredicto.porQueNo === "bomberos";
  const modelo = propuesto ? modeloPorId(propuesto.id) : undefined;
  const conQuien = propuesto
    ? `${FABRICANTE} ${modelo?.numero ?? ""} ${modelo?.nombre ?? propuesto.name}`
    : "";
  const porque = veredicto.porQueNo ? t(PORQUE[veredicto.porQueNo]) : "";
  return `
    <button class="ficha ficha--sitio ficha--destino ficha--lejos" type="button"
            role="radio" aria-checked="false" tabindex="-1"
            ${
              propuesto
                ? `data-destino-lejos="${destino.id}" data-con="${propuesto.id}"`
                : // Sin propuesta no se va a ningún sitio, pero el dibujo de
                  // los bomberos se toca para que se explique: un botón
                  // apagado no recibe el dedo.
                  bomberos
                  ? 'aria-disabled="true"'
                  : "disabled"
            }
            aria-label="${nombre} — ${porque} (${cuenta}).${
              propuesto ? ` ${t("hangar.nocabe.con", { avion: conQuien })}` : ""
            }"
            style="--cielo: ${cielo}; --suelo: ${suelo}">
      <span class="ficha__lienzo">${
        oaci ? `<span class="plano__ficha"><b>${oaci}</b></span>` : ""
      }${plano(destino, ESCALA)}${
        // El de los bomberos se toca y se explica. Ver `abrirBomberos`.
        dibujoDeNoCabe(veredicto.porQueNo, bomberos)
      }</span>
      <span class="ficha__pie">
        <span class="ficha__renglon">
          <span class="ficha__numero">${km.toLocaleString(idioma())} km</span>
        </span>
        <span class="ficha__nombre">${nombre}</span>
        ${cuenta ? `<span class="ficha__cuenta">${cuenta}</span>` : ""}
        ${
          propuesto
            ? `<span class="ficha__propuesta" aria-hidden="true">
          <img src="${retratoDe(propuesto.id)}" alt=""
               width="${TAMANO_DE_RETRATO.ancho}" height="${TAMANO_DE_RETRATO.alto}"
               decoding="async" />
          <span>${conQuien}</span>
        </span>`
            : ""
        }
      </span>
    </button>`;
}

/**
 * **Los peldaños, como escalones que suben.** Uno por peldaño.
 *
 * Es la única forma que se nos ocurrió de decir «este es el siguiente» sin
 * decir «este es el de mayores»: se cuentan, y contar hasta cuatro sí se sabe
 * a los cuatro años.
 *
 * Eran galones, «como en la manga de un uniforme», y desde que la manga lleva
 * las barras de verdad del grado (1, 3, 4 y 4: ver `barrasDe`) dos barras en
 * el hangar habrían sido un grado que no existe. Así que son lo que es un
 * peldaño: escalones de una escalera, cada uno un poco más alto que el
 * anterior, que se cuentan igual y no se confunden con una manga.
 */
const peldanos = (n: number): string =>
  `<span class="ficha__peldanos" aria-hidden="true">${Array.from(
    { length: n },
    (_, i) => `<i style="height:${6 + i * 4}px"></i>`,
  ).join("")}</span>`;

/**
 * La ficha de una aeronave: su retrato y su nombre entero.
 *
 * El retrato es el avión que se vuela —el mismo modelo con la misma librea,
 * fotografiado de antemano: ver `ui/retratos.ts`—, porque un dibujo aparte y
 * el avión de verdad empiezan iguales y acaban distintos, y entonces el
 * hangar promete un avión que luego no es.
 *
 * Y el nombre va entero, «JAZ 20 Pykasu», aunque en pantalla se recuerde el
 * pájaro: la estructura de fabricante y modelo es en sí misma algo que se
 * aprende, y el hangar es donde se lee. Ver `flight/flota.ts` y #69.
 */
/**
 * El campo elegido, visto por la cuenta de si un avión cabe.
 *
 * La superficie sale de la pista de verdad cuando la hay: en Yvytu Rape es
 * hierba, y en hierba se rueda peor y se frena mejor, así que las dos cuentas
 * cambian. Un escenario sin aeródromo real tiene su pista inventada, y ésas son
 * de asfalto — lo dice `superficieEn`.
 */
/** El rótulo de cada motivo, para el lector de pantalla. */
const PORQUE = {
  corta: "hangar.nocabe.corta",
  estrecha: "hangar.nocabe.estrecha",
  "no-da-la-vuelta": "hangar.nocabe.no-da-la-vuelta",
  bomberos: "hangar.nocabe.bomberos",
} as const;

/**
 * **Lo que pide y lo que hay**, para quien lee, debajo del nombre del destino.
 *
 * La pista, en metros, como siempre. **Los bomberos, por la escalera**: en el
 * peldaño del dibujo, nada —el camión ya lo dice—; desde el de la palabra, la
 * palabra; desde el de las cifras, la categoría del aeropuerto y la más baja
 * que acepta el avión. Vacío si no hay nada que escribir.
 */
function cuentaDeNoCabe(
  veredicto: Veredicto,
  peldano: Peldano,
  m: (n: number) => string,
): string {
  if (veredicto.porQueNo === "bomberos") {
    const canales = canalesDe(peldano);
    if (!canales.texto) return "";
    if (!canales.cifra) return t("explica.bomberos.corta");
    return t("hangar.nocabe.categoria", {
      hay: String(veredicto.hay),
      pide: String(veredicto.necesita),
    });
  }
  return t(
    veredicto.porQueNo === "corta" ? "hangar.nocabe.largo" : "hangar.nocabe.ancho",
    { pide: m(veredicto.necesita), hay: m(veredicto.hay) },
  );
}

/**
 * **La explicación de los bomberos**, abierta desde el hangar: con el peldaño
 * del tramo elegido y en tierra, que es donde se está. Antes del primer vuelo
 * las explicaciones de serie todavía no están apuntadas; se apuntan aquí, que
 * apuntarlas otra vez no pisa nada. Ver `ponerLasDeSerie`.
 *
 * Y se oye: la dice la instructora del hangar, que se despierta con el primer
 * gesto, como los globos de la tarjeta del avión. Ver `audio/voz-del-hangar.ts`.
 */
function abrirBomberos(peldano: Peldano): void {
  ponerLasDeSerie();
  abrirExplicacion("bomberos", { peldano, enTierra: true });
}

/**
 * El dibujo de «aquí no cabe», **uno por motivo**.
 *
 * **Sin una palabra**, que es la regla de esta casa: esto lo mira quien tiene
 * cuatro años y no lee, y un mensaje de error sería exactamente el canal que no
 * tiene. Había uno solo —el avión sobresaliendo de una pista corta— y valía
 * para los tres motivos de `cabeEn`, que son tres cosas distintas que se ven
 * distintas:
 *
 * - **corta**: el avión en la cabecera y la carrera que necesita, que sigue
 *   de largo por donde la pista ya se acabó;
 * - **estrecha**: el avión encima de la pista, con las alas asomando por los
 *   dos bordes;
 * - **no da la vuelta**: la media vuelta del final de la pista, que se sale
 *   por el borde antes de volver;
 * - **bomberos**: el camión de bomberos, pequeño, al lado de un avión que le
 *   queda grande. Es el único que no sale de lo que pasaría visto desde
 *   arriba, porque lo que falta no se ve: se dibuja quién falta.
 *
 * Es literalmente lo que pasaría, visto desde arriba.
 */
function dibujoDeNoCabe(
  porque: PorQueNo | null,
  /** Si al tocarlo se abre su explicación. Ver `abrirBomberos`. */
  explica = false,
): string {
  const pista = (y: number, alto: number, x0: number, x1: number): string => `
    <rect x="${x0}" y="${y}" width="${x1 - x0}" height="${alto}" rx="1.5"
          fill="#d8d5c8" opacity="0.85" />
    <path d="M${x0 + 2.5} ${y + 1.5}v${alto - 3}M${x1 - 2.5} ${y + 1.5}v${alto - 3}"
          stroke="#12190f" stroke-width="1.2" stroke-linecap="round" />`;
  /** Un avión visto desde arriba con el morro a la derecha, en `x, y`. */
  const avion = (x: number, y: number, k: number): string => `
    <path d="M${x - 5 * k} ${y}h${10 * k}M${x + 1 * k} ${y - 6 * k}v${12 * k}M${
      x - 4.2 * k
    } ${y - 2.4 * k}v${4.8 * k}" />`;
  const dibujo =
    porque === "bomberos"
      ? `${CAMION_DE_BOMBEROS}
    <g fill="none" stroke="#dd923f" stroke-width="2.2" stroke-linecap="round">
      ${avion(45, 17, 1.45)}
    </g>`
      : porque === "estrecha"
      ? `${pista(19.5, 5, 4, 60)}
    <g fill="none" stroke="#dd923f" stroke-width="2.4" stroke-linecap="round">
      ${avion(31, 22, 2)}
    </g>`
      : porque === "no-da-la-vuelta"
        ? `${pista(7, 11, 4, 60)}
    <g fill="none" stroke="#dd923f" stroke-width="2.2" stroke-linecap="round"
       stroke-linejoin="round">
      ${avion(13, 12.5, 0.75)}
      <path d="M20 12.5H45a9 9 0 0 1 0 18H37" />
      <path d="M40 27.3l-3.4 3.2 3.4 3.2" />
    </g>`
        : `${pista(17, 10, 5, 38)}
    <g fill="none" stroke="#dd923f" stroke-width="2.2" stroke-linecap="round"
       stroke-linejoin="round">
      ${avion(14, 22, 0.6)}
      <path d="M20.5 22H54" stroke-dasharray="3.2 3" />
      <path d="M53 18.5l4.5 3.5-4.5 3.5" />
    </g>`;
  return `
  <svg class="ficha__nocabe${explica ? " ficha__nocabe--explica" : ""}" viewBox="0 0 64 34"
       aria-hidden="true"${explica && porque ? ` data-explicar="${porque}"` : ""}>
    <rect x="0" y="0" width="64" height="34" rx="7" fill="#12190f"
          opacity="0.82" />${dibujo}
  </svg>`;
}

/**
 * **El camión de bomberos de un aeropuerto**, de lado, en el lienzo del
 * porqué: la cabina con su luz, la cisterna con su cañón de agua encima y las
 * ruedas. En el rojo de los camiones y con trazo claro, que sobre el fondo
 * oscuro se lea de un vistazo. Ver `dibujoDeNoCabe`.
 */
const CAMION_DE_BOMBEROS = `
    <g stroke="#f0ede4" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">
      <rect x="5" y="15" width="15" height="9" rx="1.2" fill="#c2412d" />
      <path d="M20 24 V17.5 h4.6 l3 3.4 V24 Z" fill="#c2412d" />
      <path d="M21.6 19 h2.6 l1.6 1.9" fill="none" />
      <path d="M9 15 l3 -3.4 h3.6" fill="none" />
      <path d="M15.6 11.6 q3.4 -2.6 7 -1.4" fill="none" stroke-dasharray="1.6 1.6" />
      <path d="M22 16.4 h2" fill="none" />
      <circle cx="9.5" cy="25" r="2.1" fill="#12190f" />
      <circle cx="23.5" cy="25" r="2.1" fill="#12190f" />
    </g>`;

function fichaDeAvion(
  avion: AircraftConfig,
  retrato: string | undefined,
  elegido: boolean,
  /**
   * Si cabe en el campo que está elegido, y por qué no.
   *
   * **El hangar ofrecía los seis aviones en los once campos**, sin mirar el
   * sitio ni una sola vez: el juego colocaba el JAZ 120 en La Palma —2.202 m de
   * pista para un avión que necesita 2.562—, la torre lo autorizaba y el avión
   * se salía por el final. Ver `cabeEn`.
   */
  veredicto: Veredicto,
): string {
  const modelo = modeloPorId(avion.id);
  const no = !veredicto.cabe;
  /*
   * **Y al lado, el botón de mirarlo de cerca**: la tarjeta del avión, en 3D,
   * con sus piezas y su ficha. Va fuera del botón de elegir —un botón no
   * puede ir dentro de otro— y encima de su esquina, en la misma celda de la
   * rejilla. También en los que no caben aquí: mirar un avión no es volarlo.
   * Ver `ui/tarjeta-del-avion.ts`.
   */
  return `
    <div class="ficha-avion">
    <button class="ficha ficha--avion${no ? " ficha--nocabe" : ""}"
            type="button" role="radio"
            aria-checked="${elegido}" tabindex="${elegido ? 0 : -1}"
            ${no ? "disabled" : ""}
            aria-label="${FABRICANTE} ${modelo?.numero ?? ""} ${
              modelo?.nombre ?? avion.name
            }${no && veredicto.porQueNo ? ` — ${t(PORQUE[veredicto.porQueNo])}` : ""}"
            data-avion="${avion.id}">
      <span class="ficha__lienzo ficha__lienzo--avion">${
        retrato
          ? `<img class="ficha__retrato" src="${retrato}" alt=""
                  width="${TAMANO_DE_RETRATO.ancho}" height="${TAMANO_DE_RETRATO.alto}"
                  decoding="async" />`
          : ""
      }${no ? dibujoDeNoCabe(veredicto.porQueNo) : ""}</span>
      <span class="ficha__pie">
        <span class="ficha__dato">${FABRICANTE} ${modelo?.numero ?? ""}</span>
        <span class="ficha__nombre">${modelo?.nombre ?? avion.name}</span>
      </span>
    </button>${
      /*
       * **Y el camión de los bomberos se toca**, y se explica. La ficha va
       * apagada —un avión que no cabe no se elige— y un botón apagado no
       * recibe el dedo, así que encima del dibujo va uno transparente que sí.
       * «Y se explica de algún modo, eso se tiene que saber, yo no tenía ni
       * idea», dijo Enrique. Ver `abrirBomberos`.
       */
      no && veredicto.porQueNo === "bomberos"
        ? `<button class="ficha__porque" type="button" data-explicar="bomberos"
            aria-label="${t("explica.bomberos.corta")}"></button>`
        : ""
    }
    <button class="ficha__de-cerca" type="button" data-de-cerca="${avion.id}"
            aria-label="${t("tarjeta.abrir")} — ${FABRICANTE} ${modelo?.numero ?? ""} ${
              modelo?.nombre ?? avion.name
            }">${DE_CERCA}</button>
    </div>`;
}

/**
 * El dibujo de mirarlo de cerca: un avión con la flecha que lo rodea, que es
 * lo que se hace dentro —girarlo con el dedo—.
 */
const DE_CERCA = `<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d="M12 7.2 l1 3.2 4.4 1.6 v1.2 l-4.4-.8 -.4 2.8 1.4 1 v.9 l-2-.5 -2 .5 v-.9
           l1.4-1 -.4-2.8 -4.4.8 v-1.2 l4.4-1.6 Z" fill="currentColor" />
  <path d="M4.2 9.4 A8.6 8.6 0 0 1 19.6 8" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round" />
  <path d="M20.6 4.8 l-.6 3.8 -3.8-.8" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M19.8 14.6 A8.6 8.6 0 0 1 4.4 16" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round" />
  <path d="M3.4 19.2 l.6-3.8 3.8.8" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
</svg>`;

function fichaDeTramo(tier: Tier, indice: number, elegido: boolean): string {
  return `
    <button class="ficha ficha--tramo" type="button" role="radio"
            aria-checked="${elegido}" tabindex="${elegido ? 0 : -1}"
            data-tramo="${tier.id}">
      <span class="ficha__lienzo ficha__lienzo--panel ficha__lienzo--tramo">
        <img class="ficha__ave" src="${AVES[tier.id]}" alt=""
             width="${LADO_DEL_AVE}" height="${LADO_DEL_AVE}" decoding="async" />
        ${PANELES[tier.id] ?? GUYRAMI_SVG}
      </span>
      <span class="ficha__pie">
        <!-- Dos filas, igual que las de sitio: en columna estrecha «Taguato
             Ruvicha» no cabe al lado de los galones. -->
        ${peldanos(indice + 1)}
        <span class="ficha__nombre">${tier.name}</span>
      </span>
    </button>`;
}

/**
 * Los cuatro dibujos de lección.
 *
 * Cada uno tiene que decir la lección entera **sin una palabra**, porque esto
 * lo elige quien no lee. Así que ninguno es un símbolo: los cuatro son la misma
 * avioneta en cuatro sitios distintos, que es lo único que un niño de cuatro
 * años necesita comparar.
 *
 * Se dibujan sobre el mismo lienzo que las fichas de tramo —cielo arriba,
 * tierra abajo— para que las tres filas del hangar se lean como tres preguntas
 * sobre la misma cosa y no como tres pantallas distintas.
 */
const AVION = (t: string): string =>
  `<path class="leccion__avion" transform="${t}"
     d="M-11 0.6 L-1.2 -0.4 V-7 a1 1 0 0 1 2 0 v6.6 L11 0.6 v2.4 L0.8 4 v3.8
        l2.4 1.4 v1.2 L0 9.6 L-3.2 10.4 V9.2 L-0.8 7.8 V4 L-11 3 Z" />`;

const escena = (cuerpo: string): string => `
  <svg class="ficha__panel" viewBox="0 0 120 84" aria-hidden="true">
    <rect class="panel__cielo" x="0" y="0" width="120" height="46" rx="3" />
    <rect class="panel__tierra" x="0" y="42" width="120" height="42" rx="3" />
    ${cuerpo}
  </svg>
`;

/** Dar una vuelta: el avión arriba, y nada más. El paisaje es el premio. */
const LEC_VUELTA = escena(`
  <path class="leccion__loma" d="M0 62 q22-12 40-2 q18 10 34-4 q16-13 46 2 v26 H0 Z" />
  ${AVION("translate(60 26) rotate(-8)")}
`);

/** Rodar: el avión sobre la raya amarilla, camino de la doble raya. */
const LEC_RODAJE = escena(`
  <path class="leccion__asfalto" d="M14 84 L44 46 h30 L58 84 Z" />
  <path class="leccion__amarilla" d="M40 84 L58 47" />
  <path class="leccion__doble" d="M22 74 h34 M26 79 h34" />
  ${AVION("translate(52 60) rotate(-38) scale(1.15)")}
`);

/** Despegar: el avión subiendo desde la pista. */
const LEC_DESPEGUE = escena(`
  <path class="leccion__asfalto" d="M0 84 L34 50 h26 L26 84 Z" />
  <path class="leccion__estela" d="M22 72 q26-14 52-34" />
  ${AVION("translate(84 26) rotate(-26) scale(1.05)")}
`);

/** Aterrizar: el avión bajando a la pista, con su senda. */
const LEC_ATERRIZAJE = escena(`
  <path class="leccion__asfalto" d="M52 84 L86 50 h26 L78 84 Z" />
  <path class="leccion__estela" d="M14 22 q34 18 70 34" />
  ${AVION("translate(34 30) rotate(24) scale(1.05)")}
`);

/**
 * **Aprender con Jazlyn**: la avioneta despegando, como la de despegar, y la
 * cara de Jazlyn en la esquina, con su gorra y sus gafas, y la de Ara a su
 * lado. Es lo que dice sin una palabra con quién se va a volar. Ver
 * `ui/inicio.ts`.
 */
const LEC_INICIO = escena(`
  <path class="leccion__asfalto" d="M0 84 L34 50 h26 L26 84 Z" />
  <path class="leccion__estela" d="M22 72 q26-14 52-34" />
  ${AVION("translate(86 26) rotate(-26) scale(1.05)")}
  ${caraDentro("mama", 4, 4, 34)}
  ${caraDentro("ara", 30, 14, 24)}
`);

/**
 * **Aterrizar con Jazlyn**: la avioneta bajando a la pista con su senda, como
 * la de aterrizar, y las mismas dos caras en la esquina. Al lado de la de
 * aprender, que se lee como «lo mismo, pero ahora bajando». Ver
 * `flight/inicio-aterrizar.ts`.
 */
const LEC_INICIO_ATERRIZAR = escena(`
  <path class="leccion__asfalto" d="M52 84 L86 50 h26 L78 84 Z" />
  <path class="leccion__estela" d="M40 30 q22 12 46 26" />
  ${AVION("translate(58 38) rotate(24) scale(1.05)")}
  ${caraDentro("mama", 4, 4, 34)}
  ${caraDentro("ara", 30, 14, 24)}
`);

/**
 * **Viajar con Jazlyn**: la ventanilla de un avión de línea, con el ala y una
 * nube, y las mismas dos caras en la esquina. Es la tercera escena, de pasaje:
 * Ara mira por la ventanilla y Jazlyn es la comandante. Ver
 * `flight/inicio-pasaje.ts`.
 */
const LEC_INICIO_PASAJE = escena(`
  <rect class="leccion__marco" x="60" y="5" width="44" height="74" rx="20" />
  <rect class="panel__cielo" x="66" y="11" width="32" height="62" rx="15" />
  <path class="leccion__mar" d="M66 50 H98 V58 q0 15-15 15 h-2 q-15 0-15-15 Z" />
  <path class="leccion__nube" d="M70 36 a5 5 0 0 1 7-4 a6.5 6.5 0 0 1 12 1.5 a4.5 4.5 0 0 1 2 8.5 h-19 a3.8 3.8 0 0 1-2-6 Z" />
  <path class="leccion__ala" d="M66 60 L98 52 V56.5 L66 68 Z" />
  ${caraDentro("mama", 4, 4, 34)}
  ${caraDentro("ara", 30, 14, 24)}
`);

/**
 * **Llegar a Asunción**: la Tierra con su raya hasta casa, el avión casi al final y
 * Ara al lado. Se entiende sin leer, y como es un viaje de muchas horas, se dibuja
 * entero y no solo su final: el de la pelota, con el camino de un lado a otro del mar.
 */
const LEC_INICIO_LARGO = `
  <svg class="ficha__panel" viewBox="0 0 120 84" aria-hidden="true">
    <rect class="panel__cielo" x="0" y="0" width="120" height="84" rx="3" />
    <circle class="leccion__mar" cx="74" cy="42" r="38" />
    <path fill="#8fd06c" d="M84 7 q14 3 21 16 q-4 11 -13 11 q-9 -1 -11 -9 q-3 -9 3 -18 Z" />
    <path fill="#8fd06c" d="M46 38 q10 -7 22 -2 q9 8 8 20 q-4 13 -11 21 q-6 -2 -9 -11 q-2 -9 -7 -14 q-3 -6 -3 -14 Z" />
    <path class="leccion__estela" d="M95 24 Q82 40 66 56" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="0.1 5" />
    <circle cx="65" cy="58" r="3.4" fill="#c62f2f" stroke="#fff" stroke-width="1.4" />
    <g transform="translate(77 41) rotate(-138)">
      <path class="leccion__avion" fill="#fff" stroke="#2a1c14" stroke-width="0.8" d="M0 -10 q1.6 2 1.6 5 v2.6 l8.4 5.4 v2 l-8.4 -2.6 l-0.4 5 l3 2.4 v1.4 l-4.2 -1.2 l-4.2 1.2 v-1.4 l3 -2.4 l-0.4 -5 l-8.4 2.6 v-2 l8.4 -5.4 v-2.6 q0 -3 1.6 -5 Z" />
    </g>
    ${caraDentro("ara", 4, 48, 30)}
  </svg>
`;

/*
 * **La ficha de la noche**: el cielo oscuro con sus estrellas, las islas con sus luces
 * abajo y el avión que las cruza. Sin una letra, y distinta a primera vista de la de
 * llegar, que es la Tierra de día con su camino.
 */
const LEC_INICIO_NOCHE = `
  <svg class="ficha__panel" viewBox="0 0 120 84" aria-hidden="true">
    <rect fill="#101d45" x="0" y="0" width="120" height="84" rx="3" />
    <g fill="#fff">
      <circle cx="58" cy="10" r="1" /><circle cx="74" cy="20" r="0.8" /><circle cx="88" cy="9" r="1.1" />
      <circle cx="108" cy="16" r="0.8" /><circle cx="48" cy="24" r="0.7" /><circle cx="98" cy="30" r="0.9" />
    </g>
    <path fill="#f4e3a1" d="M112 34 a7 7 0 1 1 -6 -11 a5.6 5.6 0 0 0 6 11 Z" />
    <rect fill="#1c3a78" x="0" y="60" width="120" height="24" />
    <path fill="#0a1430" d="M38 66 q9 -11 18 -2 q5 -6 10 2 Z" />
    <path fill="#0a1430" d="M82 72 q6 -7 12 0 Z" />
    <g fill="#ffd27a">
      <circle cx="46" cy="64" r="1" /><circle cx="52" cy="65" r="0.9" /><circle cx="60" cy="65" r="1" /><circle cx="88" cy="70.5" r="0.9" />
    </g>
    <path d="M112 40 Q84 46 62 42" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-dasharray="0.1 5" />
    <g transform="translate(55 41) rotate(-96)">
      <path fill="#fff" stroke="#0a1430" stroke-width="0.8" d="M0 -10 q1.6 2 1.6 5 v2.6 l8.4 5.4 v2 l-8.4 -2.6 l-0.4 5 l3 2.4 v1.4 l-4.2 -1.2 l-4.2 1.2 v-1.4 l3 -2.4 l-0.4 -5 l-8.4 2.6 v-2 l8.4 -5.4 v-2.6 q0 -3 1.6 -5 Z" />
    </g>
    ${caraDentro("ara", 4, 48, 30)}
  </svg>
`;

/*
 * **La ficha de Madrid**: la pista de noche con sus luces, el avión que se va hacia el
 * oeste y la ciudad encendida en el horizonte. Sin una letra, y distinta de la de la noche,
 * que es el mar con sus islas: aquí se ve que se despega.
 */
const LEC_INICIO_MADRID = `
  <svg class="ficha__panel" viewBox="0 0 120 84" aria-hidden="true">
    <rect fill="#101d45" x="0" y="0" width="120" height="84" rx="3" />
    <g fill="#fff">
      <circle cx="14" cy="10" r="0.9" /><circle cx="30" cy="20" r="0.7" /><circle cx="52" cy="8" r="1" />
      <circle cx="96" cy="12" r="0.8" /><circle cx="110" cy="26" r="1" /><circle cx="78" cy="22" r="0.7" />
    </g>
    <rect fill="#0a1430" x="0" y="58" width="120" height="26" />
    <path fill="#3a3f78" opacity="0.55" d="M30 58 q22 -9 46 0 Z" />
    <g fill="#ffd27a">
      <circle cx="36" cy="60" r="0.9" /><circle cx="41" cy="61.5" r="1" /><circle cx="46" cy="60.5" r="0.8" /><circle cx="50" cy="62" r="1" />
      <circle cx="55" cy="60.6" r="0.9" /><circle cx="60" cy="61.8" r="0.8" /><circle cx="65" cy="60.4" r="1" /><circle cx="70" cy="61.6" r="0.8" />
    </g>
    <path fill="#262a36" d="M78 84 L118 84 L101 60 L97 60 Z" />
    <g fill="#fff">
      <circle cx="80" cy="81" r="1.1" /><circle cx="85" cy="74" r="0.9" /><circle cx="89" cy="68.5" r="0.8" /><circle cx="92.5" cy="64" r="0.6" />
      <circle cx="116" cy="81" r="1.1" /><circle cx="111" cy="74" r="0.9" /><circle cx="107" cy="68.5" r="0.8" /><circle cx="103.5" cy="64" r="0.6" />
    </g>
    <path d="M99 58 Q90 40 70 30" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-dasharray="0.1 5" />
    <g transform="translate(62 26) rotate(-62)">
      <path fill="#fff" stroke="#0a1430" stroke-width="0.8" d="M0 -10 q1.6 2 1.6 5 v2.6 l8.4 5.4 v2 l-8.4 -2.6 l-0.4 5 l3 2.4 v1.4 l-4.2 -1.2 l-4.2 1.2 v-1.4 l3 -2.4 l-0.4 -5 l-8.4 2.6 v-2 l8.4 -5.4 v-2.6 q0 -3 1.6 -5 Z" />
    </g>
    ${caraDentro("ara", 4, 48, 30)}
  </svg>
`;

/**
 * Las fichas del modo inicio. **No son lecciones más del grupo**: no se eligen
 * y se despega después, sino que se tocan y se vuelan, con su sitio, su avión
 * y su peldaño. Por eso van fuera del grupo de radio, delante de todo: la de
 * aprender a volar y, al lado, la de aterrizar.
 */
function fichaDelInicio(cual: EscenaDelInicio | "noche" | "madrid"): string {
  const dibujo =
    cual === "aterrizar"
      ? LEC_INICIO_ATERRIZAR
      : cual === "pasaje"
        ? LEC_INICIO_PASAJE
        : cual === "largo"
          ? LEC_INICIO_LARGO
          : cual === "noche"
            ? LEC_INICIO_NOCHE
            : cual === "madrid"
              ? LEC_INICIO_MADRID
              : LEC_INICIO;
  const nombre =
    cual === "aterrizar"
      ? "inicio.modo.aterrizar"
      : cual === "pasaje"
        ? "inicio.modo.pasaje"
        : cual === "largo"
          ? "inicio.modo.largo"
          : cual === "noche"
            ? "inicio.modo.noche"
            : cual === "madrid"
              ? "inicio.modo.madrid"
              : "inicio.modo.nombre";
  /*
   * **Y si es un capítulo del viaje largo ya acabado, su marca de hecho**: la misma de
   * los pasos hechos de una misión. Se ve sin leer, y la lee quien no ve. No cambia lo que
   * abre la ficha: se vuelve a jugar igual. Ver `flight/capitulos-hechos.ts`.
   */
  const capitulo = cual === "madrid" ? 1 : cual === "noche" ? 2 : cual === "largo" ? 3 : null;
  const hecho = capitulo !== null && capitulosHechos().has(capitulo);
  return `
    <button class="ficha ficha--leccion ficha--inicio${hecho ? " ficha--hecha" : ""}" type="button" data-inicio-modo="${cual}"${
      hecho ? ` aria-label="${t(nombre)} — ${t("mision.hecho")}"` : ""
    }>
      <span class="ficha__lienzo ficha__lienzo--panel">${dibujo}</span>
      ${
        hecho
          ? `<span class="ficha__hecha" aria-hidden="true">
               <svg viewBox="0 0 24 24">
                 <path d="M4 12.6 L9.6 18 L20 6.4" fill="none" stroke="currentColor" stroke-width="3"
                       stroke-linecap="round" stroke-linejoin="round" />
               </svg>
             </span>`
          : ""
      }
      <span class="ficha__pie">
        <span class="ficha__nombre">${t(nombre)}</span>
      </span>
    </button>`;
}

const DIBUJOS_LECCION: Record<string, string> = {
  vuelta: LEC_VUELTA,
  rodaje: LEC_RODAJE,
  despegue: LEC_DESPEGUE,
  aterrizaje: LEC_ATERRIZAJE,
};

/*
 * ## La misión, dibujada como lo que es: un camino
 *
 * Las misiones existían desde hace mucho y no se podía llegar a ellas más que
 * pulsando una tecla. Para el público de este juego eso es lo mismo que no
 * existir: un niño de cuatro años no descubre una tecla, y el adulto que está
 * al lado tampoco si nadie se lo cuenta.
 *
 * Así que se eligen aquí, y se dibujan como un camino sobre el aeropuerto,
 * porque eso es lo que las distingue de un tramo de vuelo. Un tramo enseña a
 * hacer algo —rodar, despegar, aterrizar— y su dibujo es un avión haciéndolo.
 * Una misión es ir a un sitio y volver, y su dibujo es la ruta.
 */

/** El sitio del aeródromo y cada punto de paso, en coordenadas del plano. */
function ruta(escenario: Scenario, mision: Mission): [number, number][] {
  const { cx, cy } = caja(escenario);
  // El aeródromo. La Y del fichero mira al norte y el dibujo la tiene al
  // revés, igual que en `plano`.
  const casa: [number, number] = [cx, -cy];
  const puntos: [number, number][] = [casa];
  for (const o of mision.objectives) {
    const p = objectiveTarget(o);
    // Los objetivos vienen en coordenadas del mundo, donde la Z ya es la Y del
    // dibujo. Despegar y aterrizar no son un sitio: pasan de largo.
    if (p) puntos.push([p.x, p.z]);
  }
  /*
   * **La vuelta a casa no se dibuja, aunque se vuele.**
   *
   * Se dibujaba, y era un error que se veía enseguida: «El traslado» salía con
   * la línea entera y los otros dos a rayas. La ruta se pintaba de ida y
   * vuelta sobre sí misma, y al volver las rayas caen en los huecos de la ida
   * y los rellenan — que salga a rayas o entero depende de si la distancia da
   * un número par de rayas, o sea, de la suerte.
   *
   * Dibujar solo la ida lo arregla y además se lee mejor: la tarjeta enseña
   * **a dónde vas**, que es lo que distingue una misión de otra. Que luego hay
   * que volver lo sabe cualquiera que haya volado una vez.
   */
  return puntos;
}

/**
 * Cuánto se vuela, en kilómetros, **contando la vuelta**.
 *
 * El dibujo enseña la ida y el número dice el viaje entero, y eso no es una
 * incoherencia: el número tiene que decir en qué te estás metiendo.
 *
 * **Y sin vuelta si la misión acaba en otro sitio**: la de Teno termina
 * posada en el puerto de Garachico, y sumarle los cuarenta kilómetros de
 * vuelta a Los Rodeos sería prometer un viaje que no se vuela.
 */
function largoDeRuta(puntos: readonly [number, number][], vuelve = true): number {
  let d = 0;
  for (let i = 1; i < puntos.length; i++) {
    d += Math.hypot(
      puntos[i]![0] - puntos[i - 1]![0],
      puntos[i]![1] - puntos[i - 1]![1],
    );
  }
  const ultimo = puntos[puntos.length - 1]!;
  if (vuelve) d += Math.hypot(ultimo[0] - puntos[0]![0], ultimo[1] - puntos[0]![1]);
  return d / 1000;
}

/** Si la misión acaba en casa: su último objetivo no es posarse ni esperar en un sitio. */
function vuelveACasa(mision: Mission): boolean {
  const ultimo = mision.objectives[mision.objectives.length - 1];
  return !(ultimo && (ultimo.kind === "land" || ultimo.kind === "wait") && ultimo.sitio);
}

function planoDeMision(puntos: readonly [number, number][]): string {
  const xs = puntos.map((p) => p[0]);
  const ys = puntos.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  // La ventana cuadra con el hueco de la tarjeta y deja un 20 % de margen,
  // para que un punto de paso no quede pegado al borde.
  const alto =
    Math.max(
      Math.max(...ys) - Math.min(...ys),
      (Math.max(...xs) - Math.min(...xs)) * 0.6,
      500,
    ) * 1.35;
  const ancho = (alto * 5) / 3;
  const vb = `${cx - ancho / 2} ${cy - alto / 2} ${ancho} ${alto}`;
  const r = alto / 26;
  const casa = puntos[0]!;
  return `
    <svg class="ficha__plano" viewBox="${vb}" preserveAspectRatio="xMidYMid meet"
         aria-hidden="true" focusable="false">
      <polyline class="mision__ruta" fill="none"
                points="${puntos.map((p) => `${p[0]},${p[1]}`).join(" ")}" />
      ${puntos
        .slice(1)
        .map(
          (p) =>
            `<circle class="mision__parada" cx="${p[0]}" cy="${p[1]}" r="${r}" />`,
        )
        .join("")}
      <circle class="mision__casa" cx="${casa[0]}" cy="${casa[1]}" r="${r * 1.5}" />
    </svg>`;
}

function fichaDeMision(
  escenario: Scenario,
  mision: Mission,
  numero: number,
  elegida: boolean,
): string {
  const puntos = ruta(escenario, mision);
  /*
   * **Y su dibujo, si lo tiene**: el mismo con que se presenta en el vuelo
   * —el faro de Teno—, en la esquina del plano. Un plano con tres puntos no le
   * dice nada a quien no lee; el faro, sí, y es el que verá al despegar. Un
   * significado, un dibujo.
   */
  const dibujo = mision.presenta?.dibujo;
  const insignia = dibujo ? `<span class="ficha__insignia">${DIBUJOS[dibujo]}</span>` : "";
  return `
    <button class="ficha ficha--mision" type="button" role="radio"
            aria-checked="${elegida}" tabindex="${elegida ? 0 : -1}"
            data-mision="${mision.id}">
      <span class="ficha__lienzo ficha__lienzo--mision">${planoDeMision(puntos)}${insignia}</span>
      <span class="ficha__pie">
        <span class="ficha__renglon">
          <span class="ficha__numero">${numero}</span>
          <span class="ficha__dato">${largoDeRuta(puntos, vuelveACasa(mision)).toFixed(1).replace(".", ",")} km</span>
        </span>
        <span class="ficha__nombre">${t(mision.nameKey)}</span>
      </span>
    </button>`;
}

/**
 * **Las misiones de este sitio con este aparato**: el helicóptero, solo las
 * suyas —se posa junto a un faro y no aterriza en una pista—; un avión, las
 * que no piden ninguno. Ver `missionsFor`.
 */
export function misionesDe(sitio: Scenario, avion: AircraftConfig): readonly Mission[] {
  // Y la que acaba en otro campo, solo si el avión cabe allí, y en su alternativo si lo tiene.
  const todas = missionsFor(sitio.id, avion.id).filter((m) =>
    camposDeLaMision(m).every((id) => {
      const alli = SCENARIOS.find((e) => e.id === id);
      return alli !== undefined && destinosParaEsteAvion(avion, [alli]).length > 0;
    }),
  );
  return esHelicoptero(avion) ? todas.filter((m) => m.aeronave === avion.id) : todas;
}

/**
 * **Las aeronaves que se enseñan al elegir con qué se vuela**: todos los
 * aviones —los que no caben, apagados y con su porqué— y el helicóptero solo
 * en el campo de su helipuerto. Fuera de él no se apaga con un porqué de
 * pista, que no es el suyo: no está, como no está un helicóptero del Ejército
 * en el hangar de otro aeropuerto.
 */
export function aeronavesDelHangar(sitio: Scenario): readonly AircraftConfig[] {
  return AERONAVES.filter((a) => !esHelicoptero(a) || seVuelaEn(a, sitio));
}

/** El veredicto del helicóptero donde se ofrece: no mira pista, que no la usa. */
const SE_VUELA_AQUI: Veredicto = { cabe: true, porQueNo: null, necesita: 0, hay: 0 };

/**
 * **El vuelo libre del helicóptero**: el helicóptero quieto en el aire encima
 * de la hache de su helipuerto, con la estela recta hacia arriba, que es como
 * despega. Es la pareja de «Dar una vuelta» de los aviones —el paisaje es el
 * premio— con lo que lo distingue a la vista: no hay pista, se sube derecho.
 */
const LEC_VUELO_LIBRE_HELICOPTERO = (forma: FormaDeHelicoptero): string => escena(`
  <path class="leccion__loma" d="M0 62 q22-12 40-2 q18 10 34-4 q16-13 46 2 v26 H0 Z" />
  <ellipse class="leccion__asfalto" cx="60" cy="73" rx="25" ry="7.5" />
  <ellipse class="leccion__amarilla" cx="60" cy="73" rx="17" ry="5" />
  <path class="leccion__amarilla" d="M55.5 70.4 v5.2 M64.5 70.4 v5.2 M55.5 73 h9" />
  <path class="leccion__estela" d="M60 64 V46" />
  <g class="leccion__avion">${helicopteroDePerfil(60, 25, 21, forma)}</g>
`);

function fichaDeVueloLibreDelHelicoptero(elegida: boolean, forma: FormaDeHelicoptero): string {
  return `
    <button class="ficha ficha--leccion" type="button" role="radio"
            aria-checked="${elegida}" tabindex="${elegida ? 0 : -1}"
            data-leccion="${VUELTA.id}">
      <span class="ficha__lienzo ficha__lienzo--panel">${LEC_VUELO_LIBRE_HELICOPTERO(forma)}</span>
      <span class="ficha__pie">
        <span class="ficha__nombre">${t("mission.none")}</span>
      </span>
    </button>`;
}

function fichaDeLeccion(leccion: Leccion, elegida: boolean): string {
  return `
    <button class="ficha ficha--leccion" type="button" role="radio"
            aria-checked="${elegida}" tabindex="${elegida ? 0 : -1}"
            data-leccion="${leccion.id}">
      <span class="ficha__lienzo ficha__lienzo--panel">${DIBUJOS_LECCION[leccion.id] ?? ""}</span>
      <span class="ficha__pie">
        <span class="ficha__nombre">${t(`leccion.${leccion.id}` as never)}</span>
      </span>
    </button>`;
}

/*
 * ## Los ejercicios de emergencia, dibujados
 *
 * Cada uno dice su ejercicio sin una palabra, como las lecciones: el mismo
 * avión en su sitio y lo que va a pasar. El motor dormido son dos zetas —no
 * humo, no fuego: dormido, que es lo que es un motor parado—; parar es la
 * mano; seguir es el avión subiendo con las zetas en un ala. Y la sesión de
 * simulador lleva una interrogación: no se sabe qué va a fallar, que es de lo
 * que va. Ver `flight/ejercicios.ts`.
 */
const ZETAS = (x: number, y: number): string =>
  `<path class="ejercicio__zetas" transform="translate(${x} ${y})"
     d="M0 0 h7 l-7 7 h7 M9 -7 h5 l-5 5 h5" />`;

/** Planear: el avión bajando hacia la pista, con el motor dormido. */
const EJ_PLANEO = escena(`
  <path class="leccion__asfalto" d="M58 84 L90 52 h24 L90 84 Z" />
  <path class="leccion__estela" d="M10 18 q34 16 76 36" stroke-dasharray="4 4" />
  ${AVION("translate(38 30) rotate(26) scale(1.05)")}
  ${ZETAS(52, 12)}
`);

/** Motor antes de V1: el avión en la pista, y la mano de parar. */
const EJ_ANTES_DE_V1 = escena(`
  <path class="leccion__asfalto" d="M18 84 L48 46 h26 L62 84 Z" />
  ${AVION("translate(50 64) scale(1.2)")}
  <path class="ejercicio__mano" transform="translate(76 12) scale(1.3)"
        d="M8 20 v-6 l-2.4-2.4 a1.4 1.4 0 0 1 2-2 L9.4 11.2 V4.6
           a1.3 1.3 0 0 1 2.6 0 v5 v-5.6 a1.3 1.3 0 0 1 2.6 0 V10
           v-4.4 a1.3 1.3 0 0 1 2.6 0 V14 a6 6 0 0 1-6 6 Z" />
`);

/** Motor después de V1: el avión subiendo desde la pista con un ala dormida. */
const EJ_DESPUES_DE_V1 = escena(`
  <path class="leccion__asfalto" d="M0 84 L34 50 h26 L26 84 Z" />
  <path class="leccion__estela" d="M22 72 q26-14 52-34" />
  ${AVION("translate(84 26) rotate(-26) scale(1.05)")}
  ${ZETAS(66, 12)}
`);

/** Volar con un motor: el avión en el aire, las zetas en un ala. */
const EJ_UN_MOTOR = escena(`
  <path class="leccion__loma" d="M0 62 q22-12 40-2 q18 10 34-4 q16-13 46 2 v26 H0 Z" />
  ${AVION("translate(60 30) scale(1.3)")}
  ${ZETAS(34, 14)}
`);

/** La sesión de simulador: el avión, y no se sabe qué. */
const EJ_SIMULADOR = escena(`
  <path class="leccion__asfalto" d="M0 84 L34 50 h26 L26 84 Z" />
  <path class="leccion__estela" d="M22 72 q26-14 52-34" />
  ${AVION("translate(84 30) rotate(-26) scale(1.05)")}
  <text class="ejercicio__pregunta" x="36" y="34" text-anchor="middle">?</text>
`);

/**
 * La cabina sin aire: el avión alto, bajando por una raya empinada, y la
 * máscara colgando de su tubo, que es el dibujo del cartel de seguridad y el
 * de su aviso en vuelo. Ver `MASCARA` en `senal.ts`.
 */
const EJ_DESPRESURIZACION = escena(`
  <path class="leccion__loma" d="M0 66 q22-10 40-2 q18 8 34-3 q16-10 46 2 v21 H0 Z" />
  <path class="leccion__estela" d="M30 16 q30 10 70 40" stroke-dasharray="4 4" />
  ${AVION("translate(30 14) rotate(14) scale(1)")}
  <path class="ejercicio__mascara" transform="translate(76 4) scale(1.6)"
        d="M6.6 11.2 h10.8 l-1.7 7.2 a3.2 3.2 0 0 1 -3.1 2.5 h-1.2 a3.2 3.2 0 0 1 -3.1 -2.5 Z" />
  <path class="ejercicio__tubo" transform="translate(76 4) scale(1.6)"
        d="M12 11 V6.2 q0 -3 3 -3.2 h4.6" />
`);

/**
 * La tormenta: el cumulonimbo —la torre con su base oscura, el yunque arriba,
 * el agua y el rayo debajo— y el avión que la rodea de lejos por delante, con
 * su estela curvándose. Sin palabras: a la nube grande no se entra, se le da
 * la vuelta. Ver `flight/practica-de-tormenta.ts`.
 */
const EJ_TORMENTA = escena(`
  <path class="ejercicio__yunque" d="M30 13 q26 -9 66 -3 l-5 5 q-26 -3 -55 2 Z" />
  <path class="ejercicio__nube"
        d="M38 41 q-8 0 -8 -7 q0 -6 7 -7 q-1 -8 8 -10 q2 -6 9 -6 q8 0 10 7
           q8 0 9 8 q7 1 7 8 q0 7 -8 7 Z" />
  <path class="ejercicio__base" d="M34 37 h44 q2 4 -3 4 h-38 q-5 0 -3 -4 Z" />
  <path class="ejercicio__lluvia" d="M42 44 l-2 9 M49 44 l-2 9 M66 44 l-2 9 M73 44 l-2 9" />
  <path class="ejercicio__rayo" d="M58 42 l-4 8 h5 l-4 9" />
  <path class="leccion__estela" d="M8 70 q52 22 104 -14" stroke-dasharray="4 4" />
  ${AVION("translate(104 58) rotate(-26) scale(0.95)")}
`);

/**
 * La autorrotación: el helicóptero bajando en diagonal hacia la hache, con el
 * motor dormido y la estela de puntos del planeo. Es el planeo del avión con
 * su aparato: sin motor no se cae, baja. Ver `flight/ejercicios.ts`.
 */
const EJ_AUTORROTACION = (forma: FormaDeHelicoptero): string => escena(`
  <path class="leccion__loma" d="M0 66 q22-10 40-2 q18 8 34-3 q16-10 46 2 v21 H0 Z" />
  <ellipse class="leccion__asfalto" cx="88" cy="74" rx="22" ry="6.5" />
  <path class="leccion__amarilla" d="M84 71.8 v4.4 M92 71.8 v4.4 M84 74 h8" />
  <path class="leccion__estela" d="M14 16 q30 14 62 44" stroke-dasharray="4 4" />
  <g class="leccion__avion">${helicopteroDePerfil(40, 30, 19, forma)}</g>
  ${ZETAS(60, 10)}
`);

/*
 * ## Las lecciones del ala rotatoria, dibujadas
 *
 * Las tres que no son una avería (#113), cada una con lo que se va a ver: el
 * helicóptero quieto encima de la hache, el morro que se va y el pedal que lo
 * para, y el aire del rotor que rebota en el suelo. Las flechas, en el ocre de
 * lo que se pide. La cuarta es la autorrotación, de arriba. Ver
 * `flight/lecciones-del-rotor.ts`.
 */

/** Quedarse quieto: encima de la hache, a plomo, con las dos flechas que lo sujetan. */
const EJ_ESTACIONARIO = (forma: FormaDeHelicoptero): string => escena(`
  <path class="leccion__loma" d="M0 62 q22-12 40-2 q18 10 34-4 q16-13 46 2 v26 H0 Z" />
  <ellipse class="leccion__asfalto" cx="60" cy="73" rx="25" ry="7.5" />
  <ellipse class="leccion__amarilla" cx="60" cy="73" rx="17" ry="5" />
  <path class="leccion__amarilla" d="M55.5 70.4 v5.2 M64.5 70.4 v5.2 M55.5 73 h9" />
  <path class="leccion__estela" d="M60 52 V67" />
  <g class="leccion__avion">${helicopteroDePerfil(60, 38, 20, forma)}</g>
  <path class="ejercicio__flecha" d="M18 38 h14 m-4 -4 l4 4 l-4 4 M102 38 h-14 m4 -4 l-4 4 l4 4" />
`);

/**
 * El par: el helicóptero desde arriba, con el morro arriba; la flecha que lo
 * lleva hacia donde se va al subir el colectivo y, abajo, el pedal que lo
 * para. El mismo pedal que la tarjeta pide en vuelo. El lado es el de su
 * ficha: el Super Puma, que gira en horario, se va a la izquierda y se para
 * con el derecho; el UH-1H, al revés.
 */
const EJ_PAR = (forma: FormaDeHelicoptero): string => escena(`
  <g class="leccion__avion" transform="translate(32 8) scale(2.6)">${helicopteroDesdeArriba(forma)}</g>
  <path class="ejercicio__flecha" d="M70 12 q-9 -9 -20 -3 m3 -5 l-3 5 l6 1"${
    forma.sentido > 0 ? "" : ' transform="translate(126.4 0) scale(-1 1)"'
  } />
  <path class="ejercicio__flecha" d="M14 62 v-22 m-5 5 l5 -5 l5 5" />
  <g class="ejercicio__pedal">${dibujoEn(forma.sentido > 0 ? "pie-derecho" : "pie-izquierdo", 84, 48, 32)}</g>
`);

/**
 * Cerca del suelo cuesta menos: el helicóptero bajito, y el aire de su rotor
 * que baja, da en el suelo y se abre a los lados.
 */
const EJ_EFECTO_SUELO = (forma: FormaDeHelicoptero): string => escena(`
  <ellipse class="leccion__asfalto" cx="60" cy="74" rx="44" ry="7" />
  <g class="leccion__avion">${helicopteroDePerfil(60, 50, 19, forma)}</g>
  <path class="ejercicio__flecha"
        d="M34 40 v24 q0 6 -8 6 h-12 m4 -4 l-4 4 l4 4 M86 40 v24 q0 6 8 6 h12 m-4 -4 l4 4 l-4 4" />
`);

/**
 * **Seguí la aguja**: la antena de la radio en el suelo con sus ondas, la
 * estela de la avioneta curvándose hacia donde la empuja el viento —las dos
 * flechas de arriba— y la avioneta que llega a la antena de cara al viento.
 * Es la curva del perro, dibujada. Ver `flight/seguir-la-aguja.ts`.
 */
const EJ_AGUJA = escena(`
  <path class="ejercicio__ondas" d="M93 39 a9 9 0 0 1 14 0 M89 34 a15 15 0 0 1 22 0" />
  <path class="ejercicio__mastil" d="M96 68 L100 43 L104 68 M97.4 60 h5.2 M98.6 52 h2.8" />
  <path class="leccion__estela" d="M6 48 q34 30 58 22" stroke-dasharray="4 4" />
  <path class="ejercicio__flecha" d="M30 6 v13 m-4 -4 l4 4 l4 -4 M48 6 v13 m-4 -4 l4 4 l4 -4" />
  ${AVION("translate(76 67) rotate(80) scale(0.8)")}
`);

/**
 * **¿En qué radial estoy?**: el VOR en el suelo, visto desde arriba, con sus
 * radiales como los rayos de una rueda; uno, el del avión, marcado; y el
 * avión de través sobre él, con la flecha del cuarto de vuelta hacia la
 * radio. Girar no lo saca del rayo: es la lección. Ver
 * `flight/en-que-radial-estoy.ts`.
 */
const EJ_RADIAL = escena(`
  <path class="ejercicio__ondas"
        d="M96 63 h22 M93.7 68.7 l14 14 M88 71 v12 M82.3 68.7 l-12 12 M82.3 57.3 l-14 -14 M88 55 v-20 M93.7 57.3 l15 -15" />
  <path class="leccion__estela" d="M80.5 60.3 L40 46" stroke-dasharray="4 4" />
  <path class="ejercicio__mastil" d="M88 56 l6 3.5 v7 l-6 3.5 l-6 -3.5 v-7 Z" />
  <circle cx="88" cy="63" r="1.3" class="ejercicio__mastil" />
  ${AVION("translate(56 51.4) rotate(20) scale(0.8)")}
  <path class="ejercicio__flecha" d="M60.8 38.2 A14 14 0 0 1 69.2 56.2 M69.2 56.2 l3.3 -2.3 M69.2 56.2 l-1 -3.9" />
`);

/**
 * **Interceptar un radial**: el VOR a la izquierda con un solo radial, el
 * pedido, saliendo hacia la derecha; la estela del avión que baja cortándolo
 * a cuarenta y cinco grados y **se curva antes de llegar**, para entrar en él
 * sin pasarse; y el avión ya encima, siguiéndolo. La curva es la
 * anticipación, dibujada. Ver `flight/interceptar-un-radial.ts`.
 */
const EJ_INTERCEPTAR = escena(`
  <path class="ejercicio__ondas" d="M23 64 H118" />
  <path class="leccion__estela" d="M30 30 L50 50 Q60 60 74 63 L86 64" stroke-dasharray="4 4" />
  <path class="ejercicio__mastil" d="M16 57 l6 3.5 v7 l-6 3.5 l-6 -3.5 v-7 Z" />
  <circle cx="16" cy="64" r="1.3" class="ejercicio__mastil" />
  ${AVION("translate(98 64) rotate(90) scale(0.8)")}
`);

/**
 * **Dos radiales que se cortan**: dos VOR en el suelo, a los lados, con una
 * raya saliendo de cada uno, y donde se cortan, en el cielo, el avión dentro
 * del aro del fijo. Dos rayas y el avión en el cruce: es la lección entera.
 * Ver `flight/dos-radiales.ts`.
 */
const EJ_CRUCE = escena(`
  <path class="ejercicio__ondas" d="M18 66 L70 18 M102 66 L50 18" />
  <path class="ejercicio__mastil" d="M18 59 l6 3.5 v7 l-6 3.5 l-6 -3.5 v-7 Z M102 59 l6 3.5 v7 l-6 3.5 l-6 -3.5 v-7 Z" />
  <circle cx="18" cy="66" r="1.3" class="ejercicio__mastil" />
  <circle cx="102" cy="66" r="1.3" class="ejercicio__mastil" />
  <circle cx="60" cy="27.2" r="10" class="leccion__estela" fill="none" stroke-dasharray="4 3" />
  ${AVION("translate(60 27.2) rotate(-133) scale(0.7)")}
`);

/**
 * **Aterrizar con las agujas**: de perfil, la capa de nubes arriba, la pista
 * abajo a la derecha y la senda bajando hasta ella, a rayas como la estela;
 * el avión en la senda, saliendo por la base de la nube con la pista ya
 * delante. Encima, en la nube, las dos agujas en cruz: dentro no se ve nada y
 * se baja con ellas. Ver `flight/ils-con-agujas.ts`.
 */
const EJ_ILS = escena(`
  <path class="ejercicio__nube" d="M0 10 h120 v22 q-10 5 -20 0 q-10 5 -20 0 q-10 5 -20 0 q-10 5 -20 0 q-10 5 -20 0 q-10 5 -20 0 Z" />
  <path class="leccion__asfalto" d="M70 84 L86 70 h26 L104 84 Z" />
  <path class="leccion__estela" d="M6 22 L92 74" stroke-dasharray="4 4" />
  <g transform="translate(16 2)">
    <circle cx="10" cy="10" r="8.4" style="fill: none; stroke: #6c7480; stroke-width: 1.6" />
    <path class="ejercicio__base" d="M9.1 3.6 h1.8 v12.8 h-1.8 Z M3.6 9.1 h12.8 v1.8 h-12.8 Z" />
  </g>
  ${AVION("translate(56 52) rotate(31) scale(0.85)")}
`);

/**
 * **Apuntá al viento**: desde arriba, todo suelo —es un plano, no un paisaje
 * con cielo—, el río de lado a lado con su puente, la recta fina hasta él, el
 * viento entrando por la izquierda con dos flechas, y la estela a rayas que
 * sale de abajo y se va de costado hacia la derecha, con el avión al final
 * apuntando arriba, al puente: el morro va bien y el camino no. Ver
 * `flight/deriva.ts`.
 */
const EJ_DERIVA = escena(`
  <rect class="panel__tierra" x="0" y="0" width="120" height="84" rx="3" />
  <path class="leccion__mar" d="M0 9 Q30 15 60 10 T120 11 V21 Q90 25 60 20 T0 19 Z" />
  <path class="leccion__asfalto" d="M57 4 h6 v23 h-6 Z" />
  <path class="ejercicio__ondas" d="M55.6 6 v19 M64.4 6 v19" />
  <path class="ejercicio__ondas" d="M60 82 V29" />
  <path class="ejercicio__flecha" d="M6 46 h14 M20 46 l-4 -3 M20 46 l-4 3 M6 60 h14 M20 60 l-4 -3 M20 60 l-4 3" />
  <path class="leccion__estela" d="M60 82 Q62 62 86 44" />
  ${AVION("translate(88 38) scale(0.85)")}
`);

/**
 * **Aterrizar en cangrejo**: desde arriba, todo suelo como la deriva —es un
 * plano—, la pista de abajo arriba con su raya del centro, el viento entrando
 * por la izquierda con dos flechas, el camino a rayas **por la raya** y, al
 * final, el avión encima de ella **torcido**, con el morro hacia el viento. El
 * camino va derecho y el morro no: es el cangrejo. Ver
 * `flight/final-con-viento-cruzado.ts`.
 */
const EJ_CANGREJO = escena(`
  <rect class="panel__tierra" x="0" y="0" width="120" height="84" rx="3" />
  <path class="leccion__asfalto" d="M48 0 h24 v84 h-24 Z" />
  <path class="leccion__estela" style="stroke: #f2f5f7" d="M60 84 V50" />
  <path class="ejercicio__ondas" style="stroke: #f2f5f7" d="M60 4 v8 M60 20 v8" />
  <path class="ejercicio__flecha" d="M8 26 h16 M24 26 l-4 -3 M24 26 l-4 3 M8 42 h16 M24 42 l-4 -3 M24 42 l-4 3" />
  ${AVION("translate(60 40) rotate(-18) scale(1.15)")}
`);

/**
 * **Aterrizar con el ala baja**: desde detrás, como se ve llegar un avión por
 * la final, la pista que se va hacia el horizonte con su raya, el viento por
 * la izquierda y el avión **derecho sobre la raya e inclinado**: el ala del
 * viento abajo, con su rueda más cerca de la pista, que es la que toca
 * primero. Ver `flight/final-con-viento-cruzado.ts`.
 */
const EJ_ALA_BAJA = escena(`
  <path class="leccion__asfalto" d="M14 84 L54 44 h12 L106 84 Z" />
  <path class="ejercicio__ondas" style="stroke: #f2f5f7" d="M60 82 v-8 M60 68 v-6 M60 57 v-4 M60 49 v-2" />
  <path class="ejercicio__flecha" d="M6 18 h16 M22 18 l-4 -3 M22 18 l-4 3 M6 32 h16 M22 32 l-4 -3 M22 32 l-4 3" />
  <g transform="rotate(-12 60 30)">
    <path class="leccion__avion" d="M26 29 H94 v2.6 H26 Z" />
    <path class="leccion__avion" d="M58.6 22 V12 h2.8 V22 Z M52 21 h16 v2.2 H52 Z" />
    <circle class="leccion__avion" cx="60" cy="30" r="6.4" />
    <path class="leccion__avion" d="M53.6 35 h1.8 v6 h-1.8 Z M64.6 35 h1.8 v6 h-1.8 Z" />
    <circle class="leccion__avion" cx="54.5" cy="42.6" r="2.4" />
    <circle class="leccion__avion" cx="65.5" cy="42.6" r="2.4" />
  </g>
`);

/**
 * **Rumbo de noche**: desde arriba, como la deriva, el río que sube de abajo
 * a arriba; la mitad de abajo todavía con luz y la de arriba ya de noche, con
 * las luces de la orilla. El avión en la raya entre las dos, y por delante la
 * recta a rayas del rumbo, que va encima del río aunque el río ya no se vea.
 * Ver `flight/rumbo-de-noche.ts`.
 */
const EJ_RUMBO = escena(`
  <rect class="panel__tierra" x="0" y="0" width="120" height="84" rx="3" />
  <path class="leccion__mar" d="M44 84 Q40 66 54 54 L86 0 H100 L68 56 Q58 68 62 84 Z" />
  <path d="M0 3 a3 3 0 0 1 3 -3 H117 a3 3 0 0 1 3 3 V44 H0 Z" style="fill: #0b1322; opacity: 0.88" />
  <g style="fill: #ffe9a8">
    <circle cx="96" cy="30" r="1.4" /><circle cx="104" cy="22" r="1.2" /><circle cx="90" cy="38" r="1.2" />
    <circle cx="110" cy="12" r="1.4" /><circle cx="100" cy="36" r="1" /><circle cx="114" cy="30" r="1.2" />
  </g>
  <path class="ejercicio__ondas" d="M60 50 L88 4" stroke-dasharray="4 4" />
  ${AVION("translate(60 50) rotate(31) scale(0.8)")}
`);

/**
 * **Rumbo y reloj**: desde arriba, todo suelo, el pueblo arriba —una
 * cuadrícula de manzanas, como Filadelfia vista desde el aire—, la recta fina
 * hasta él, el avión abajo apuntando por ella y, al lado, un reloj grande con
 * su aguja y lo que ya corrió marcado: rumbo tanto durante tantos minutos. Ver
 * `flight/estima.ts`.
 */
const EJ_ESTIMA = escena(`
  <rect class="panel__tierra" x="0" y="0" width="120" height="84" rx="3" />
  <rect class="leccion__asfalto" x="49" y="5" width="6" height="5" rx="0.8" /><rect class="leccion__asfalto" x="49" y="12" width="6" height="5" rx="0.8" /><rect class="leccion__asfalto" x="49" y="19" width="6" height="5" rx="0.8" /><rect class="leccion__asfalto" x="57" y="5" width="6" height="5" rx="0.8" /><rect class="leccion__asfalto" x="57" y="12" width="6" height="5" rx="0.8" /><rect class="leccion__asfalto" x="57" y="19" width="6" height="5" rx="0.8" /><rect class="leccion__asfalto" x="65" y="5" width="6" height="5" rx="0.8" /><rect class="leccion__asfalto" x="65" y="12" width="6" height="5" rx="0.8" /><rect class="leccion__asfalto" x="65" y="19" width="6" height="5" rx="0.8" />
  <path class="ejercicio__ondas" d="M60 82 V28" stroke-dasharray="3 3" />
  <circle class="ejercicio__ondas" cx="26" cy="52" r="15" />
  <path class="ejercicio__flecha" d="M26 52 V41 M26 52 L34 57" />
  <path class="ejercicio__flecha" d="M26 34 v3 M44 52 h-3 M26 70 v-3 M8 52 h3" />
  ${AVION("translate(60 66) scale(0.85)")}
`);

/**
 * **El altímetro miente**: de perfil, el mar a la derecha y la ladera que
 * sube a la izquierda hasta su cima; arriba, la silueta clara del avión
 * donde dice la aguja, y debajo el de verdad, más cerca del cerro, con la
 * cota entre los dos —una cota, no una flecha, que no se pide bajar—. En la esquina, la esfera del altímetro con
 * su ventanilla. Ver `flight/el-altimetro-miente.ts`.
 */
const AVION_DE_PERFIL = (t: string, estilo = ""): string =>
  `<path class="leccion__avion" transform="${t}"${estilo ? ` style="${estilo}"` : ""}
     d="M-10 1.6 Q-9.6 -0.6 -6.8 -0.8 H4.2 L7.8 -5.6 H10 L9.2 -0.8 Q10.4 -0.3 10.4 1.1 Q9.9 2.8 7.3 2.9 H-6.8 Q-9.4 2.8 -10 1.6 Z" />`;
const EJ_ALTIMETRO = escena(`
  <path class="leccion__mar" d="M56 84 V60 H120 V84 Z" />
  <path class="leccion__loma" d="M0 84 V36 L10 30 L18 33 L30 22 L40 31 L50 46 L62 60 L70 84 Z" />
  ${AVION_DE_PERFIL("translate(86 14) scale(1.2)", "opacity: 0.35")}
  ${AVION_DE_PERFIL("translate(86 30) scale(1.2)")}
  <path class="ejercicio__flecha" d="M60 12 H68 M64 12 V31 M60 31 H68" />
  <g transform="translate(100 64)">
    <circle cx="0" cy="0" r="12" style="fill: #1b1f26; stroke: #6c7480; stroke-width: 1.6" />
    <rect x="2.6" y="-2.6" width="7.4" height="5.2" rx="1" style="fill: #ffb02e" />
    <path d="M0 0 L-5 -9" style="stroke: #f2f1ec; stroke-width: 1.8; stroke-linecap: round" />
  </g>
`);

/**
 * **La brújula baila**: desde el asiento, el travesaño del parabrisas con la
 * brújula colgada y, abajo, el panel con el direccional. La aguja del
 * direccional, quieta y blanca; la de la brújula, en ámbar y temblando, con
 * su aguja de antes y de después. Ver `flight/brujula-que-baila.ts`.
 */
const EJ_BRUJULA = escena(`
  <path d="M0 10 H120" style="stroke: #2b2f36; stroke-width: 6" />
  <path d="M38 13 V22" style="stroke: #2b2f36; stroke-width: 3" />
  <rect x="0" y="58" width="120" height="26" rx="3" style="fill: #2b2f36" />
  <circle cx="38" cy="35" r="13" style="fill: #0b1322; stroke: #ffb02e; stroke-width: 2" />
  <path d="M38 35 V25" style="stroke: #ffb02e; stroke-width: 1.6; stroke-linecap: round; opacity: 0.45" transform="rotate(-26 38 35)" />
  <path d="M38 35 V25" style="stroke: #ffb02e; stroke-width: 1.6; stroke-linecap: round; opacity: 0.45" transform="rotate(26 38 35)" />
  <path d="M38 35 V24" style="stroke: #ffb02e; stroke-width: 2.6; stroke-linecap: round" />
  <path d="M21 29 Q19 35 21 41 M55 29 Q57 35 55 41" style="fill: none; stroke: #ffb02e; stroke-width: 1.6; stroke-linecap: round" />
  <circle cx="82" cy="60" r="15" style="fill: #0b1322; stroke: #f2f5f7; stroke-width: 2" />
  <path d="M82 60 V48" style="stroke: #f2f5f7; stroke-width: 2.6; stroke-linecap: round" />
`);

/**
 * **Poné en hora el giróscopo**: desde el asiento, la brújula colgada del
 * travesaño, quieta y blanca, y abajo el direccional que se fue, en ámbar,
 * con su perilla abajo a la izquierda y la flecha de girarla. Ver
 * `flight/giroscopo-en-hora.ts`.
 */
const EJ_GIROSCOPO = escena(`
  <path d="M0 10 H120" style="stroke: #2b2f36; stroke-width: 6" />
  <path d="M38 13 V22" style="stroke: #2b2f36; stroke-width: 3" />
  <rect x="0" y="58" width="120" height="26" rx="3" style="fill: #2b2f36" />
  <circle cx="38" cy="35" r="13" style="fill: #0b1322; stroke: #f2f5f7; stroke-width: 2" />
  <path d="M38 35 V24" style="stroke: #f2f5f7; stroke-width: 2.6; stroke-linecap: round" />
  <circle cx="82" cy="60" r="15" style="fill: #0b1322; stroke: #ffb02e; stroke-width: 2" />
  <path d="M82 60 V48" style="stroke: #ffb02e; stroke-width: 2.6; stroke-linecap: round" transform="rotate(-28 82 60)" />
  <circle cx="66" cy="76" r="4" style="fill: #ffb02e" />
  <path d="M58 70 A9 9 0 0 0 61 83 M57.5 79 L61 83 L62.5 78.5" style="fill: none; stroke: #ffb02e; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round" />
`);

/**
 * **El pitot se hiela**: dentro de la nube, el velocímetro con la aguja
 * quieta y, debajo del ala, el tubo del pitot con un copo de hielo en la
 * boca, en ámbar. Ver `flight/pitot-helado.ts`.
 */
const EJ_PITOT = escena(`
  <path d="M8 40 Q8 24 26 26 Q32 10 52 16 Q66 6 80 18 Q100 14 104 32 Q118 36 112 52 H12 Q2 50 8 40 Z" style="fill: #c9d3dc; opacity: 0.35" />
  <circle cx="40" cy="44" r="18" style="fill: #0b1322; stroke: #f2f5f7; stroke-width: 2" />
  <path d="M40 44 L51 31" style="stroke: #f2f5f7; stroke-width: 2.6; stroke-linecap: round" />
  <circle cx="40" cy="44" r="2.4" style="fill: #f2f5f7" />
  <path d="M66 54 H120" style="stroke: #2b2f36; stroke-width: 6" />
  <path d="M84 57 V64 M80 66 H106" style="stroke: #f2f5f7; stroke-width: 3; stroke-linecap: round" />
  <path d="M110.0 58.0 L110.0 74.0 M116.9 62.0 L103.1 70.0 M116.9 70.0 L103.1 62.0 M111.7 72.7 L110.0 71.0 L108.3 72.7 M105.1 70.8 L105.7 68.5 L103.4 67.9 M103.4 64.1 L105.7 63.5 L105.1 61.2 M108.3 59.3 L110.0 61.0 L111.7 59.3 M114.9 61.2 L114.3 63.5 L116.6 64.1 M116.6 67.9 L114.3 68.5 L114.9 70.8" style="fill: none; stroke: #ffb02e; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round" />
`);

/**
 * **Despegar de una pista corta**: la hierba que se acaba, el avión que sube
 * empinado y el monte del final, que pasa por debajo con margen. Ver
 * `flight/pista-corta.ts`.
 */
const EJ_PISTA_CORTA = escena(`
  <path class="ejercicio__hierba" d="M0 84 L30 56 h20 L32 84 Z" />
  <path class="leccion__estela" d="M26 72 q14-8 36-38" />
  ${AVION("translate(68 26) rotate(-40) scale(1.05)")}
  <path class="ejercicio__monte" d="M74 84 V72 q3-12 8-3 q4-13 9-1 q4-12 9 0 q4-11 9 1 q4-9 7 1 V84 Z" />
`);

/**
 * **Se apaga el GPS**: a la izquierda, el plano con la ruta en magenta y el
 * avión en blanco a rayas, que ya no sabe dónde está; arriba, el satélite
 * tachado en ámbar; y a la derecha el CDI del VOR con la barra en el centro y
 * su TO: el plan B. Ver `flight/gps-con-apagones.ts`.
 */
const EJ_GPS = escena(`
  <rect x="6" y="18" width="52" height="58" rx="3" style="fill: #f3efe3" />
  <path d="M16 68 L46 26" style="stroke: #c0219b; stroke-width: 3; stroke-linecap: round" />
  <path d="M29 51 l0 -10 M24 46 l10 0 M26.5 49.5 l5 0" style="stroke: #22302a; stroke-width: 2; stroke-linecap: round; stroke-dasharray: 2 2; opacity: 0.6" />
  <g transform="translate(60 12) rotate(-35 8 6)">
    <rect x="5.6" y="3.4" width="4.8" height="5.2" rx="0.9" style="fill: #f2f5f7" />
    <rect x="-1.8" y="4.3" width="6" height="3.4" rx="0.5" style="fill: #f2f5f7" />
    <rect x="11.8" y="4.3" width="6" height="3.4" rx="0.5" style="fill: #f2f5f7" />
  </g>
  <path d="M58 26 L80 2" style="stroke: #ffb02e; stroke-width: 3; stroke-linecap: round" />
  <circle cx="92" cy="52" r="22" style="fill: #0b1322; stroke: #f2f5f7; stroke-width: 2" />
  <path d="M92 36 V68" style="stroke: #f2f5f7; stroke-width: 3; stroke-linecap: round" />
  <path d="M82 52 H86 M98 52 H102 M76 52 H78 M106 52 H108" style="stroke: #f2f5f7; stroke-width: 2; stroke-linecap: round" />
  <path d="M100 42 l5 -6 l5 6 Z" style="fill: #f2f5f7" />
`);

/**
 * **La carga suelta**: el avión de perfil subiendo, y dentro la maleta que se
 * fue al fondo de la bodega, con su sombra donde iba y la flecha hacia la
 * cola. Ver `flight/carga-suelta.ts`.
 */
const EJ_CARGA = escena(`
  <path class="leccion__loma" d="M0 68 q22-10 40-2 q18 8 34-3 q16-10 46 2 v19 H0 Z" />
  <path class="leccion__estela" d="M104 58 q-12-6 -20-12" stroke-dasharray="4 4" />
  <g transform="translate(58 34) rotate(12)">
    ${AVION_DE_PERFIL("scale(4.4)")}
    <rect x="2" y="0.5" width="9" height="8" rx="1.6" style="fill: none; stroke: #2b2f36; stroke-width: 1.2; stroke-dasharray: 2 1.6; opacity: 0.55" />
    <path d="M12.5 4.5 H20.5 M17.5 1.8 L20.5 4.5 L17.5 7.2" style="fill: none; stroke: #2b2f36; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round" />
    <rect x="22" y="0.5" width="9" height="8" rx="1.6" style="fill: #ffb02e; stroke: #2b2f36; stroke-width: 1.2" />
    <path d="M24.5 0.5 v-1.6 h4 v1.6" style="fill: none; stroke: #2b2f36; stroke-width: 1.2" />
  </g>
`);

/**
 * **El tren de morro que no sale**: el avión sobre la pista con las ruedas de
 * atrás y la nariz arriba, y el hueco de la rueda de morro vacío, con su
 * raya. Es la postura que se practica. Ver el ADR 0014, enmienda H70.
 *
 * **Con la pata puesta, y la cola en el aire** (H70b). Mirado con la tarjeta:
 * a diez grados la cola quedaba a punto de rozar el asfalto, la rueda era una
 * bola suelta debajo de la panza y la de morro, rayada, estaba en el suelo y
 * no debajo del morro —se leía como una rueda que se cae—. A siete grados la
 * nariz sigue arriba y la cola, lejos; la rueda cuelga de su pata, y la
 * rayada, de la panza, donde tendría que estar.
 */
const EJ_TREN_DE_MORRO = escena(`
  <path class="leccion__asfalto" d="M0 76 H120 V84 H0 Z" />
  ${AVION_DE_PERFIL("translate(60 56) rotate(7) scale(4)")}
  <path d="M61 67 L62 73" style="stroke: #2b2f36; stroke-width: 1.6; stroke-linecap: round" />
  <circle cx="62" cy="73" r="3" style="fill: #2b2f36" />
  <circle cx="32" cy="66.8" r="2.6" style="fill: none; stroke: #2b2f36; stroke-width: 1.2; stroke-dasharray: 2 1.6; opacity: 0.7" />
  <path class="ejercicio__flecha" d="M14 34 q-4 12 2 24 M12 53 l4 5 l3 -6" />
`);

/**
 * **El fallo de radio**: la torre con su lámpara encendida en verde y el haz
 * hasta el avión, que vuelve hacia ella. Es lo que se descubre: que una luz
 * habla. Ver el ADR 0014, enmienda H71.
 */
const EJ_FALLO_DE_RADIO = escena(`
  <path class="leccion__asfalto" d="M0 76 H120 V84 H0 Z" />
  <path d="M11 76 V42 H19 V76 Z" style="fill: #2b2f36" />
  <path d="M6 42 H24 L22 31 H8 Z" style="fill: #2b2f36" />
  <path d="M9.5 39 H20.5 L19.5 33.5 H10.5 Z" style="fill: #cfe3ea" />
  <path d="M23 35 L92 18 L95 34 Z" style="fill: #7ec86a; opacity: 0.4" />
  <circle cx="23" cy="35.5" r="3.4" style="fill: #7ec86a; stroke: #2b2f36; stroke-width: 1" />
  ${AVION_DE_PERFIL("translate(90 26) scale(3.6)")}
`);

/**
 * **El reventón en la carrera**: el avión por detrás en la pista, con la rueda
 * de la izquierda aplastada y la flecha de hacia dónde tira, y al lado el
 * pedal derecho, que es el que lo sostiene. Ver el ADR 0014, enmienda H74.
 */
const EJ_REVENTON = escena(`
  <path class="leccion__asfalto" d="M-6 84 L26 42 h34 L92 84 Z" />
  <path d="M43 46 V56 M43 62 V84" style="stroke: #f2f1ec; stroke-width: 1.6; opacity: 0.7" />
  <g class="ejercicio__pedal">${dibujoEn("reventon-izquierda", 16, 22, 54)}</g>
  <g class="ejercicio__pedal">${dibujoEn("pie-derecho", 86, 44, 30)}</g>
`);

/**
 * **El reventón al tomar**: el avión por detrás en la pista, con la rueda de la
 * derecha aplastada y la flecha de hacia dónde tira, y al lado lo que se hace,
 * en su orden: el pedal del otro lado y el freno suave. Ver el ADR 0014,
 * enmienda H84.
 */
const EJ_REVENTON_AL_TOMAR = escena(`
  <path class="leccion__asfalto" d="M-6 84 L26 42 h34 L92 84 Z" />
  <path d="M43 46 V56 M43 62 V84" style="stroke: #f2f1ec; stroke-width: 1.6; opacity: 0.7" />
  <g class="ejercicio__pedal">${dibujoEn("reventon-derecha", 16, 22, 54)}</g>
  <g class="ejercicio__pedal">${dibujoEn("pie-izquierdo", 88, 8, 26)}</g>
  <g class="ejercicio__pedal">${dibujoEn("freno-suave", 86, 46, 30)}</g>
`);

/**
 * **El ave en el motor**: el ave por delante, el avión por detrás con el motor
 * de la izquierda petardeando, y al lado la palanca de ese motor atrás. El ave
 * vuela, y nada más: sin morbo. Ver el ADR 0014, enmienda H77.
 */
const EJ_AVE = escena(`
  <path class="leccion__loma" d="M0 66 q22-10 40-2 q18 8 34-4 q16-11 46 2 v22 H0 Z" />
  <path d="M15 17 q4.5-6 8 0 q3.5-6 8 0 q-4.6-2.6-8 2.4 q-3.4-5-8-2.4 Z" style="fill: #2b2f36" />
  <g class="ejercicio__pedal">${dibujoEn("ave-izquierdo", 28, 16, 50)}</g>
  <g class="ejercicio__pedal">${dibujoEn("palanca-atras-izquierda", 84, 42, 32)}</g>
`);

/**
 * **El regreso con el avión pesado**: la gente a bordo, que es por quien se
 * vuelve, y la toma, que es lo que se practica: suave, en su sitio. Sin morbo:
 * dos personas de pie, como en la misión de Teno. Ver el ADR 0019, enmienda
 * H178.
 */
const EJ_REGRESO_PESADO = escena(`
  <path class="leccion__asfalto" d="M-6 84 L26 52 h34 L92 84 Z" />
  <path d="M43 56 V64 M43 70 V84" style="stroke: #f2f1ec; stroke-width: 1.6; opacity: 0.7" />
  <g class="ejercicio__pedal">${dibujoEn("toma", 10, 4, 56)}</g>
  <g class="ejercicio__pedal">${dibujoEn("gente", 84, 30, 30)}</g>
`);

/**
 * **El ave contra el parabrisas**: el cristal con su raja, que es lo que se ve,
 * y la subida, que es lo que se sigue haciendo: primero se vuela. Ver el ADR
 * 0014, enmienda H227.
 */
const EJ_PARABRISAS = escena(`
  <path class="leccion__loma" d="M0 66 q22-10 40-2 q18 8 34-4 q16-11 46 2 v22 H0 Z" />
  <g class="ejercicio__pedal">${dibujoEn("parabrisas-con-ave", 14, 8, 56)}</g>
  <g class="ejercicio__pedal">${dibujoEn("subida", 84, 38, 30)}</g>
`);

/**
 * **El amerizaje**: el mar con sus olas y el avión que baja con las alas
 * niveladas, que es lo que se practica. Ver el ADR 0014, enmienda H237.
 */
const EJ_AMERIZAJE = escena(`
  <path class="leccion__mar" d="M0 64 Q15 58 30 64 T60 64 T90 64 T120 64 V88 H0 Z" />
  <g class="ejercicio__pedal">${dibujoEn("nivelar", 12, 6, 50)}</g>
  <g class="ejercicio__pedal">${dibujoEn("descenso", 74, 12, 38)}</g>
`);

/**
 * **La cortante de viento en la final**: el cumulonimbo con su cortina de
 * agua, el chorro que baja y se abre sobre el suelo hacia los dos lados, la
 * pista al fondo y el avión que se va al aire por encima, con su estela que
 * baja y sube. Sin palabras: debajo de esa nube, gas y arriba. Ver
 * `flight/microrrafaga.ts`.
 */
const EJ_CORTANTE = escena(`
  <path class="leccion__loma" d="M0 70 q22-6 40-1 q18 5 34-2 q16-6 46 1 v20 H0 Z" />
  <path class="leccion__asfalto" d="M86 71 h30 l2 4 h-34 Z" />
  <path class="ejercicio__nube"
        d="M18 30 q-8 0 -8 -7 q0 -6 7 -7 q-1 -8 8 -10 q2 -6 9 -6 q8 0 10 7
           q8 0 9 8 q7 1 7 8 q0 7 -8 7 Z" />
  <path class="ejercicio__base" d="M14 26 h44 q2 4 -3 4 h-38 q-5 0 -3 -4 Z" />
  <path class="ejercicio__lluvia" d="M24 33 l-1 9 M31 33 l-1 9 M44 33 l-1 9 M51 33 l-1 9" />
  <path class="ejercicio__flecha" d="M37 34 v22 q0 8 -9 9 h-14 M14 65 l4 -3 M14 65 l4 3
                                     M37 56 q0 8 9 9 h14 M60 65 l-4 -3 M60 65 l-4 3" />
  <path class="leccion__estela" d="M4 44 q26 6 44 14 q16 6 30 -8" stroke-dasharray="4 4" />
  ${AVION("translate(88 40) rotate(-24) scale(0.95)")}
`);

/**
 * Los de los ejercicios del helicóptero llevan **su forma**, la del aparato
 * elegido —sus palas, sus patines o ruedas, hacia dónde se va el morro—: ver
 * `ui/dibujos-del-helicoptero.ts`.
 */
const DIBUJOS_EJERCICIO: Record<Ejercicio["id"], string | ((forma: FormaDeHelicoptero) => string)> = {
  rumbo: EJ_RUMBO,
  deriva: EJ_DERIVA,
  cangrejo: EJ_CANGREJO,
  "ala-baja": EJ_ALA_BAJA,
  estima: EJ_ESTIMA,
  altimetro: EJ_ALTIMETRO,
  ils: EJ_ILS,
  aguja: EJ_AGUJA,
  radial: EJ_RADIAL,
  interceptar: EJ_INTERCEPTAR,
  cruce: EJ_CRUCE,
  autorrotacion: EJ_AUTORROTACION,
  estacionario: EJ_ESTACIONARIO,
  par: EJ_PAR,
  "efecto-suelo": EJ_EFECTO_SUELO,
  planeo: EJ_PLANEO,
  "antes-de-v1": EJ_ANTES_DE_V1,
  "despues-de-v1": EJ_DESPUES_DE_V1,
  /*
   * Los del bimotor de pistón, con los mismos dibujos: en la pista con la mano
   * de parar, y subiendo con el ala dormida. Ver `conV1` en `flight/decide-con-v1.ts`.
   */
  "en-la-carrera": EJ_ANTES_DE_V1,
  "tren-arriba": EJ_DESPUES_DE_V1,
  "un-motor": EJ_UN_MOTOR,
  simulador: EJ_SIMULADOR,
  despresurizacion: EJ_DESPRESURIZACION,
  tormenta: EJ_TORMENTA,
  // La brújula del parabrisas que tiembla y el direccional quieto. Ver `brujula-que-baila.ts`.
  brujula: EJ_BRUJULA,
  // El direccional que se fue, en ámbar, con su perilla, y la brújula derecha. Ver `giroscopo-en-hora.ts`.
  giroscopo: EJ_GIROSCOPO,
  // La aguja quieta dentro de la nube y el hielo en la boca del pitot. Ver `pitot-helado.ts`.
  pitot: EJ_PITOT,
  // El plano sin el avión, el satélite tachado y el CDI centrado con TO. Ver `gps-con-apagones.ts`.
  gps: EJ_GPS,
  // La hierba que se acaba, la subida empinada y el monte. Ver `pista-corta.ts`.
  "pista-corta": EJ_PISTA_CORTA,
  // La maleta que se fue al fondo de la bodega. Ver `carga-suelta.ts`.
  carga: EJ_CARGA,
  // Las de atrás en la pista y la nariz arriba, sin su rueda. Ver el ADR 0014, enmienda H70.
  "tren-de-morro": EJ_TREN_DE_MORRO,
  // La lámpara de la torre en verde, hasta el avión que vuelve. Ver el ADR 0014, enmienda H71.
  "fallo-de-radio": EJ_FALLO_DE_RADIO,
  // La rueda aplastada, hacia dónde tira y el pie que lo sostiene. Ver el ADR 0014, enmienda H74.
  reventon: EJ_REVENTON,
  // Lo mismo al tocar, con el pie y el freno suave. Ver el ADR 0014, enmienda H84.
  "reventon-al-tomar": EJ_REVENTON_AL_TOMAR,
  // El ave, el motor que petardea y su palanca atrás. Ver el ADR 0014, enmienda H77.
  ave: EJ_AVE,
  // La toma y la gente por la que se vuelve. Ver el ADR 0019, enmienda H178.
  "regreso-pesado": EJ_REGRESO_PESADO,
  parabrisas: EJ_PARABRISAS,
  amerizaje: EJ_AMERIZAJE,
  // La nube, el chorro que se abre y el avión que se va al aire. Ver el ADR 0027, enmienda H244.
  cortante: EJ_CORTANTE,
};

/**
 * **El dibujo de la ficha de un ejercicio**, con la forma del aparato elegido
 * si es de helicóptero. Aparte para que la prueba mire los del UH-1H.
 */
export function dibujoDelEjercicio(id: Ejercicio["id"], forma: FormaDeHelicoptero | null): string {
  const dibujo = DIBUJOS_EJERCICIO[id];
  return typeof dibujo === "string" ? dibujo : forma ? dibujo(forma) : "";
}

function fichaDeEjercicio(e: Ejercicio, elegido: boolean, forma: FormaDeHelicoptero | null): string {
  return `
    <button class="ficha ficha--leccion ficha--ejercicio" type="button" role="radio"
            aria-checked="${elegido}" tabindex="${elegido ? 0 : -1}"
            data-ejercicio="${e.id}">
      <span class="ficha__lienzo ficha__lienzo--panel">${dibujoDelEjercicio(e.id, forma)}</span>
      <span class="ficha__pie">
        <span class="ficha__nombre">${t(`hangar.ejercicio.${e.id}` as never)}</span>
      </span>
    </button>`;
}

/** El avión despegando del botón de despegar. */
const DESPEGA = `
  <svg viewBox="0 0 48 32" aria-hidden="true">
    <path d="M4 26 h34" class="despega__pista" />
    <path d="M9 19 L27 13 L33 6 L36 7 L33 14 L42 12 L44 15 L34 19 L26 22 L11 22 Z" />
  </svg>
`;

/**
 * **Y el helicóptero, que despega hacia arriba**: el suelo y el helicóptero de
 * perfil separándose de él. Con el JAZ 70 elegido, el botón llevaba el avión
 * subiendo en diagonal desde una pista, que es justo lo que un helicóptero no
 * hace. Ver `ui/dibujos-del-helicoptero.ts`.
 */
const DESPEGA_EL_HELICOPTERO = (forma: FormaDeHelicoptero): string => `
  <svg viewBox="0 0 48 32" aria-hidden="true">
    <path d="M8 28 h32" class="despega__pista" />
    ${helicopteroDePerfil(24, 12, 13, forma)}
  </svg>
`;

/**
 * Abre el hangar y no vuelve hasta que alguien elige.
 *
 * Devuelve una promesa a propósito: el juego no se construye hasta que hay
 * escenario, y así no hay que inventar un mecanismo para cambiárselo en
 * caliente. Cambiar de aeropuerto es empezar otro vuelo, que es lo que es.
 */
/**
 * La ficha de un sitio que todavía no está.
 *
 * Sin dibujo de pista, y eso importa: dibujar una pista inventada para un sitio
 * que no está construido sería enseñar un dato que no tenemos. Lo que hay es el
 * nombre de la ciudad y la palabra.
 */
function fichaProximamente(ciudad: string): string {
  return `
    <div class="ficha ficha--proyecto" aria-disabled="true">
      <span class="ficha__lienzo ficha__lienzo--proyecto">
        <span class="ficha__proximamente">${t("hangar.proximamente")}</span>
      </span>
      <span class="ficha__pie">
        <span class="ficha__nombre">${ciudad}</span>
      </span>
    </div>`;
}

/*
 * Los dibujos de los cuatro pasos. Trazo y no relleno: al lado de las fichas
 * —que son ilustraciones llenas de color— un icono relleno compite, y uno de
 * línea acompaña.
 */
const trazo = (d: string): string =>
  `<svg class="paso__icono" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true">${d}</svg>`;

/*
 * ## Los sitios, agrupados por país
 *
 * Cuatro sitios caben en una fila y agruparlos no aporta nada. Pero el plan
 * son veinte, y veinte tarjetas seguidas no son una lista: son un muro. La
 * bandera parte ese muro en trozos que se reconocen de un vistazo.
 *
 * Y aquí hay que ser honesto con para quién es esto: **el grupo no es para el
 * niño de cuatro años**, que navega por la foto de la tarjeta y no lee el
 * rótulo. Es para el adulto que está al lado, y es lo que hace que quepan
 * veinte aeropuertos sin que la pantalla se vuelva inmanejable. Lo que sí es
 * para el niño es la bandera, que se reconoce mucho antes que el nombre.
 *
 * El grupo de los inventados va primero porque son los mundos dibujados, los
 * que se juegan sin clave de teselas y por donde se empieza a aprender. Y va
 * aparte, con su marco de rayas en vez de bandera, porque el Valle de la
 * Cordillera y la Llanura del Chaco tienen nombre paraguayo pero no son
 * ningún aeropuerto de verdad, y la isla Yvyty no está en ningún mapa:
 * meterlos con Silvio Pettirossi sería decir que existen.
 */

/** Los grupos, en el orden en que se leen. */
const PAISES = ["inventado", "py", "es"] as const;

/**
 * Las banderas, dibujadas a mano y no con emojis.
 *
 * Un emoji de bandera no se ve igual en todas partes —en Windows sale la
 * pareja de letras, «PY»— y una bandera que a veces es texto no sirve para
 * quien no lee. Tres bandas de color son tres bandas de color en cualquier
 * pantalla.
 *
 * El escudo del centro de la paraguaya no se dibuja: a este tamaño sería una
 * mancha, y las bandas con el nombre al lado ya la identifican.
 */
const BANDERAS: Record<(typeof PAISES)[number], string> = {
  py: `<rect width="24" height="5.33" y="0" fill="#d52b1e" /><rect width="24" height="5.34" y="5.33" fill="#fff" /><rect width="24" height="5.33" y="10.67" fill="#0038a8" />`,
  es: `<rect width="24" height="4" y="0" fill="#aa151b" /><rect width="24" height="8" y="4" fill="#f1bf00" /><rect width="24" height="4" y="12" fill="#aa151b" />`,
  // Los inventados no tienen bandera porque no tienen país. Un marco de rayas
  // dice «esto es de mentira» sin tener que escribirlo.
  inventado: `<rect x="0.75" y="0.75" width="22.5" height="14.5" rx="2" fill="none"
      stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 2.5" opacity="0.6" />`,
};

/**
 * Un grupo de tarjetas con su rótulo, o nada si está vacío.
 *
 * Lo usan las dos pantallas que agrupan: los sitios por país y lo que se juega
 * —tramos de vuelo por un lado, misiones por otro—. Un grupo vacío no se
 * dibuja: en Asunción todavía no hay misiones y un rótulo sobre un hueco solo
 * dice que falta algo.
 */
function grupo(marca: string, titulo: string, tarjetas: string): string {
  if (!tarjetas) return "";
  return `
      <section class="hangar__grupo">
        <h3 class="hangar__grupo-nombre">${marca}${titulo}</h3>
        <div class="hangar__rejilla hangar__rejilla--suelta">${tarjetas}</div>
      </section>`;
}

/** La bandera de un país, para el rótulo de su grupo. */
const bandera = (pais: (typeof PAISES)[number]): string =>
  `<svg class="hangar__bandera" viewBox="0 0 24 16" width="24" height="16"
        aria-hidden="true" focusable="false">${BANDERAS[pais]}</svg>`;

/** Un grupo de sitios con su bandera, o nada si ese país no tiene ninguno. */
function grupoDeSitios(pais: (typeof PAISES)[number], elegido: string): string {
  const hechos = DEL_HANGAR.filter((e) => e.pais === pais);
  const pronto = PROXIMAMENTE.filter((p) => p.pais === pais);
  return grupo(
    bandera(pais),
    t(`hangar.pais.${pais}` as never),
    hechos.map((e) => fichaDeSitio(e, e.id === elegido)).join("") +
      pronto.map((p) => fichaProximamente(p.ciudad)).join(""),
  );
}

const PASO_DONDE = trazo(
  '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" /><circle cx="12" cy="10" r="2.6" />',
);
/*
 * A dónde se va: una ruta de puntos que sale de un sitio y llega a una
 * bandera. La bandera es la meta, y es lo que la distingue del dibujo de las
 * misiones, que son paradas.
 */
const PASO_ADONDE = trazo(
  '<circle cx="5" cy="18.5" r="2.2" /><path d="M7 17q5.5-1 7.5-6.5" stroke-dasharray="2.4 2.6" /><path d="M15 12.5V3.2" /><path d="M15 3.6h5.6l-1.7 2.3 1.7 2.3H15" />',
);
const PASO_QUE = trazo(
  '<path d="M3 17h18" /><path d="M5 13.5 12.5 6l2.6 2.6-4.2 4.9Z" /><path d="M15 6.4 17.3 4l2.7 2.7-2.4 2.3Z" />',
);
const PASO_QUIEN = trazo(
  '<circle cx="12" cy="8.4" r="3.6" /><path d="M4.8 20c.7-3.7 3.6-5.6 7.2-5.6s6.5 1.9 7.2 5.6" />',
);
/*
 * Con qué se vuela: un avión visto de frente, que es como se distingue uno de
 * otro de un vistazo —un ala arriba, dos alas, dos motores—. Las demás marcas
 * de la barra son un sitio, una maniobra y una persona; ésta tenía que ser la
 * cosa, no otra persona.
 */
const PASO_CONQUE = trazo(
  '<path d="M12 3.4v14.8" /><path d="M2.6 12.4h18.8" /><path d="M7.6 20.6h8.8" /><path d="M9.4 17h5.2" />',
);
const PASO_AJUSTES = trazo(
  '<circle cx="12" cy="12" r="3.1" /><path d="M12 2.6v3M12 18.4v3M21.4 12h-3M5.6 12h-3M18.6 5.4l-2.1 2.1M7.5 16.5l-2.1 2.1M18.6 18.6l-2.1-2.1M7.5 7.5 5.4 5.4" />',
);
const PASO_VOLVER = trazo('<path d="M15 5 8 12l7 7" />');

/*
 * Las marcas de los dos grupos de «¿A qué jugás?». Dicen la diferencia sin
 * palabras: un tramo es una maniobra —el avión subiendo—, y una misión es un
 * camino con paradas.
 */
const MARCA_TRAMOS = trazo(
  '<path d="M3 19 q7-3 11-8 t7-7" /><path d="M14 4h7v7" />',
);
/** El motor dormido: la marca del grupo de las emergencias. */
const MARCA_EMERGENCIAS = trazo(
  '<path d="M12 3v18" /><circle cx="12" cy="12" r="2.4" />' +
    '<path d="M16 3h4l-4 4h4" />',
);
const MARCA_MISIONES = trazo(
  '<circle cx="5" cy="18" r="2.2" /><circle cx="19" cy="6" r="2.2" />' +
    '<path d="M7 17q5 1 6-4t6-6" stroke-dasharray="3 2.5" />',
);

/**
 * Los últimos sitios jugados, del más reciente al más antiguo.
 *
 * La pantalla de inicio enseña **dónde se estuvo**, no un catálogo, y para eso
 * hace falta acordarse. Sin historial —primera partida, ventana privada— se
 * enseñan los primeros del catálogo, que es lo más parecido a «lo de siempre»
 * que se puede decir sin saber nada.
 *
 * Y **el sitio elegido va siempre el primero**, aunque no esté en el historial.
 * Sin eso el panel se contradecía: la barra de abajo decía «Tenerife Norte» y
 * arriba había tres fichas entre las que no estaba, ninguna marcada. Se ve al
 * primer vistazo y no hay forma de entenderlo.
 *
 * El relleno, cuando falta historial, **empieza por los aeródromos de verdad**.
 * Por orden de fichero se caía Silvio Pettirossi de la portada en cuanto se
 * elegía Tenerife, y ése es el aeropuerto del que va este juego. Un valle y una
 * llanura inventados son sitios para practicar; un aeropuerto con su
 * designador, su cota y su nombre es un sitio al que se va.
 */
const ALMACEN_RECIENTES = "recientes";

export function recientes(elegido: Scenario): Scenario[] {
  const guardado = leerProgreso(ALMACEN_RECIENTES);
  const ids: string[] = Array.isArray(guardado)
    ? guardado.filter((x): x is string => typeof x === "string")
    : [];
  const vistos = [elegido];
  const anadir = (e: Scenario | undefined): void => {
    if (e && vistos.length < 3 && !vistos.some((v) => v.id === e.id))
      vistos.push(e);
  };
  for (const id of ids) anadir(DEL_HANGAR.find((e) => e.id === id));
  for (const e of DEL_HANGAR) if (e.aerodrome) anadir(e);
  for (const e of DEL_HANGAR) anadir(e);
  return vistos;
}

function apuntarReciente(id: string): void {
  const guardado = leerProgreso(ALMACEN_RECIENTES);
  const ids: string[] = Array.isArray(guardado)
    ? guardado.filter((x): x is string => typeof x === "string")
    : [];
  ponerProgreso(
    ALMACEN_RECIENTES,
    [id, ...ids.filter((x) => x !== id)].slice(0, 6),
  );
}

/**
 * Cuánto se espera sin tocar nada antes de volver a la pantalla de inicio.
 *
 * Dos minutos. No es una medida de seguridad ni de rendimiento: es que una
 * tablet compartida —un aula, una feria, la mesa de casa— tiene que quedar
 * lista para el siguiente **sin que nadie la ordene**. Quien se levantó a medio
 * elegir no deja su elección a medias encima de la mesa.
 */
const REPOSO_MS = 120000;

/** Las pantallas del hangar. Una cada vez, y la de inicio no crece nunca. */
type Pantalla =
  | "inicio"
  | "donde"
  | "adonde"
  | "carga"
  | "que"
  | "quien"
  | "conque"
  | "ajustes";

export function abrirHangar(
  root: HTMLElement,
  inicial: {
    scenario: Scenario;
    tier: Tier;
    leccion: Leccion;
    aircraft?: AircraftConfig;
  },
): Promise<Eleccion> {
  let sitio = inicial.scenario;
  let tramo = inicial.tier;
  /*
   * **Y el avión tiene que caber en el sitio desde el primer fotograma.**
   *
   * El hangar comprobaba `cabeEn` en dos sitios —al pulsar una ficha de avión y
   * al cambiar de aeropuerto— y en ninguno de los dos comprobaba **el par con
   * el que se abre**. El sitio y el avión se recuerdan por separado entre
   * partidas, así que basta con que una sesión guarde uno y otra guarde el otro
   * para que el hangar arranque con un avión que no cabe, con su ficha marcada
   * y el botón de volar puesto. Se vio jugando: se despegó un JAZ 120 en El
   * Hierro, que tiene 1.254 metros de pista y le pide 2.562.
   *
   * Se baja al mayor que quepa, que es lo mismo que hace el cambio de sitio y
   * lo que haría cualquiera: el avión más grande que entre en esa pista.
   */
  /*
   * **El último avión elegido**, aparte: el helicóptero solo se ofrece en
   * Tenerife Norte, y quien lo deja puesto y se va a otro campo vuelve al
   * avión que tenía —si cabe allí—, no al primero de la lista. Ver
   * `laQueSeVuelaEn`.
   */
  let avionDeAla: AircraftConfig =
    inicial.aircraft && !esHelicoptero(inicial.aircraft) ? inicial.aircraft : AIRCRAFT[0]!;
  let avion = laQueSeVuelaEn(inicial.aircraft ?? AIRCRAFT[0]!, sitio, avionDeAla);
  let leccion = esHelicoptero(avion) ? VUELTA : inicial.leccion;
  let mision: Mission | null = null;
  /*
   * **El ejercicio, que no se recuerda**: una emergencia se elige cada vez.
   * Y deja de valer si se cambia a un peldaño o a un avión que no la tiene:
   * el hangar no ofrece un motor parado a quien vuela un monomotor en
   * Taguato, ni nada a Guyrami. Ver `sigueValiendo`.
   */
  let ejercicio: Ejercicio | null = null;
  const sigueValiendo = (): void => {
    if (ejercicio && !seOfrece(ejercicio, tramo.id, avion, oaciDe(sitio))) ejercicio = null;
  };
  /*
   * **El destino, recordado por sitio.** Cada aeropuerto tiene los suyos, así
   * que lo que se eligió en Gran Canaria no vale en Asunción. `null` es que no
   * se eligió nada, y entonces se propone uno: ver `destinoPorDefecto`.
   */
  const recordarDestino = (s: Scenario): string | null => {
    try {
      return leerTexto(recuerdoDelDestino(s));
    } catch {
      return null;
    }
  };
  let destinoElegido: string | null = recordarDestino(sitio);
  /** El destino de ahora: el elegido si vale para este avión, o el propuesto. */
  const destinoDeAhora = (): string => {
    // El helicóptero vuela por casa: su vuelo libre y su misión salen de su helipuerto.
    if (esHelicoptero(avion)) return sitio.id;
    if (
      destinoElegido === sitio.id ||
      destinosPosibles(sitio, avion).some((d) => d.id === destinoElegido)
    )
      return destinoElegido!;
    // Un ejercicio se practica en casa: la vuelta al campo.
    if (ejercicio) return sitio.id;
    return destinoPorDefecto(sitio, avion, leccion, mision);
  };
  /*
   * **La hoja de carga**, de un avión: la gente de un 1900D no se sienta en un
   * 172. Al cambiar de avión se vuelve a la de su ficha.
   */
  let hoja: Hoja | null = null;
  let hojaDe = "";
  /*
   * Y el reparto, solo donde la hoja lo enseña: en Taguató y por encima, en el
   * avión con hoja de centrado. Ver `hojaDelPeldano`.
   */
  const hojaDeAhora = (): Hoja =>
    hojaDelPeldano(avion, hoja && hojaDe === avion.id ? hoja : hojaDeSuFicha(avion), tramo.avisos);
  const ponerHoja = (h: Hoja): void => {
    hoja = h;
    hojaDe = avion.id;
  };
  /**
   * **Todo lo que la hoja necesita del vuelo elegido**: el combustible del
   * plan del destino de ahora —sin recortarlo al peso de la ficha—, la TORA
   * del campo y su aire. El aire es el del parte si viene en la dirección
   * (`?metar=`), y si no el día de siempre del sitio, el mismo que usa el
   * vuelo cuando no hay METAR, hasta que llega el de verdad: se pide al abrir
   * la hoja, como lo pide el vuelo al salir, y si no llega se queda el de
   * siempre. Ver `pedirElParte`.
   */
  const partes = new Map<string, Meteo>();
  const pedidos = new Set<string>();
  const pedirElParte = (): void => {
    const oaci = sitio.aerodrome?.id;
    const proxy = proxyDelParte();
    if (!oaci || !proxy || pedidos.has(oaci)) return;
    pedidos.add(oaci);
    void pedirMetar(oaci, proxy, vientoDeCasa(sitio.vientoDominante)).then((parte) => {
      partes.set(oaci, parte);
      // Si la hoja sigue abierta, se repinta con el aire de hoy.
      const vista = root.querySelector<HTMLElement>("[data-hoja-vista]");
      if (pantalla === "carga" && vista && sitio.aerodrome?.id === oaci)
        vista.innerHTML = vistaDeLaHoja(vueloDeLaHoja());
    });
  };
  const vueloDeLaHoja = (): VueloDeLaHoja => {
    const campos = camposDeLaRuta(sitio, destinosPosibles(sitio, avion));
    const casa = campos[0]!;
    const aqui = campos.find((c) => c.id === destinoDeAhora()) ?? casa;
    const campo = campoDe(sitio);
    const crudo = new URLSearchParams(location.search).get("metar");
    const parte =
      (crudo ? leerMetar(crudo) : null) ??
      partes.get(sitio.aerodrome?.id ?? "") ??
      vientoDeCasa(sitio.vientoDominante);
    /*
     * La pista en uso, la que da el viento del parte, como en el vuelo
     * (`conViento`), y su pendiente de un solo sitio: la misma que cuenta la
     * torre. El viento, en calma, como se despacha (ADR 0019, H38a).
     */
    const enUso = conViento(sitio, parte);
    return {
      avion,
      hoja: hojaDeAhora(),
      delPlan: combustibleDelPlan(avion, tramosDelPlan(casa, aqui, campos)),
      tora: campo.tora ?? campo.largo,
      aire: {
        temp: parte.temp,
        qnh: parte.qnh,
        cota: sitio.aerodrome?.elevationM ?? 0,
        superficie: campo.superficie,
        pendiente: pendienteAlDespegar(enUso),
        cabecera: cabeceraEnUso(enUso),
      },
      peldano: tramo.avisos,
    };
  };
  let pantalla: Pantalla = "inicio";
  /** La que está pintada, para saber si se cambió de pantalla o se repinta. */
  let pintada: Pantalla | null = null;
  let reposo: ReturnType<typeof setTimeout> | null = null;
  /**
   * Si el avión acaba de cambiar por aceptar la propuesta de un destino: el
   * paso del avión destella una vez al volver al inicio. Ver
   * `fichaDeDestinoQueNoCabe`.
   */
  let avionCambiado = false;
  /*
   * **La tarjeta del avión**, la misma que se abre en el vuelo. Se crea al
   * pedirla, no antes: es un contexto de WebGL y un modelo que leer, y quien
   * no la abre no tiene por qué pagarlos. Ver `ui/tarjeta-del-avion.ts`.
   */
  let tarjeta: TarjetaDelAvion | null = null;
  /*
   * **Y la voz de la instructora, también aquí**: los globos de la tarjeta y
   * el camión de los bomberos se leían y no se oían, y aquí se juega sin saber
   * leer. Se despierta con el primer gesto, que es cuando el navegador deja
   * sonar, y solo dice lo que está grabado. Ver `audio/voz-del-hangar.ts`.
   */
  const voz = new VozDelHangar();
  const despertar = (): void => voz.despertar();
  window.addEventListener("pointerdown", despertar, true);
  window.addEventListener("keydown", despertar, true);
  ponerVozDeLasExplicaciones(voz.paraLasExplicaciones);
  if (import.meta.env.DEV)
    (globalThis as { __ogaVozDelHangar?: VozDelHangar }).__ogaVozDelHangar = voz;
  const abrirTarjeta = (a: AircraftConfig): void => {
    const raiz = document.getElementById("tarjeta-avion");
    if (!raiz) return;
    tarjeta ??= new TarjetaDelAvion(raiz, {
      enVuelo: false,
      decir: (texto, clave) => voz.decir(clave, texto),
      // La figura de «por dentro», con las letras del tramo elegido.
      peldano: () => tramo.avisos,
    });
    tarjeta.abrir(a);
  };

  /*
   * Los dos mundos, dibujados. El de la foto es una loma con su textura y sus
   * casas; el dibujado, la misma loma en tres planos planos. Es literalmente
   * lo que se ve al elegir uno u otro.
   */
  /*
   * **Los dos mundos, y tienen que distinguirse a un vistazo.**
   *
   * Eran dos rectángulos con un monte dentro y solo cambiaba el detalle: a
   * veinticuatro píxeles y en gris, el mismo dibujo dos veces. «Los iconos
   * tampoco ayudan a entender.»
   *
   * Lo que los separa no es el detalle del monte: es **de qué está hecho el
   * mundo**. Uno es una fotografía —con su marco de foto y su sol— y el otro
   * son polígonos, así que se dibuja con los triángulos a la vista y las
   * aristas marcadas. Distinto contorno, distinta silueta, distinta idea.
   */
  const MUNDO_FOTO = `
    <svg viewBox="0 0 28 20" aria-hidden="true">
      <rect x="1" y="1" width="26" height="18" rx="2" fill="none"
            stroke="currentColor" stroke-width="1.6" />
      <path d="M2.5 15.5 L9 9 L13.5 13 L18.5 7.5 L25.5 14.5 V16.6
               a1 1 0 0 1-1 1 H3.5 a1 1 0 0 1-1-1 Z" fill="currentColor" />
      <circle cx="20.5" cy="5.5" r="2.2" fill="currentColor" />
    </svg>`;
  const MUNDO_DIBUJADO = `
    <svg viewBox="0 0 28 20" aria-hidden="true">
      <path d="M2 17 L9 5 L16 17 Z M13 17 L19.5 8 L26 17 Z"
            fill="none" stroke="currentColor" stroke-width="1.7"
            stroke-linejoin="round" />
      <path d="M9 5 L9 17 M19.5 8 L19.5 17" stroke="currentColor"
            stroke-width="1.1" opacity=".5" />
    </svg>`;

  /*
   * **El paso de a dónde se va**, solo donde hay a dónde ir, y no con el
   * helicóptero: vuela por casa, y un paso que no se puede cambiar es un paso
   * que sobra.
   */
  const hayAdonde = (): boolean => destinosDeLaRuta(sitio).length > 0 && !esHelicoptero(avion);

  const pintar = (): void => {
    // La hoja de carga, con el aire de hoy: el parte se pide al abrirla.
    if (pantalla === "carga") pedirElParte();
    root.innerHTML = `
      ${cielo()}
      ${marca()}
      <div class="hangar__marco">
        <!--
          El idioma, aquí y no escondido detrás de una tecla del vuelo.
          Estaba solo en un atajo de teclado, así que a quien le abría en
          inglés le abría en inglés para siempre: un mando que no se anuncia
          no existe, y esta es la segunda vez que nos pasa lo mismo.
        -->
        <h1 class="hangar__marca">Óga Veve</h1>

        ${
          pantalla === "inicio"
            ? `
        <!--
          **Se abre listo para volar, no preguntando.**

          Antes esto era un formulario: tres preguntas apiladas que había que
          contestar antes de jugar, y en un portátil la tercera ya no cabía. Lo
          que se enseña ahora es **dónde se estuvo**, con el botón a mano;
          cambiar algo es entrar a cambiarlo.
        -->
        <section class="hangar__bloque" aria-labelledby="hangar-seguimos">
          <h2 class="hangar__pregunta" id="hangar-seguimos">${t("hangar.seguimos")}</h2>
          <div class="hangar__fila hangar__fila--tres" role="radiogroup"
               aria-labelledby="hangar-seguimos">
            ${recientes(sitio)
              .map((e) => fichaDeSitio(e, e.id === sitio.id))
              .join("")}
          </div>
          <p class="hangar__reposo">${t("hangar.reposo")}</p>
        </section>`
            : ""
        }

        ${
          pantalla === "donde"
            ? `
        <section class="hangar__bloque" aria-labelledby="hangar-sitio">
          <h2 class="hangar__pregunta" id="hangar-sitio">${t("hangar.donde")}</h2>
          <div class="hangar__grupos" role="radiogroup" aria-labelledby="hangar-sitio">
            ${PAISES.map((p) => grupoDeSitios(p, sitio.id)).join("")}
          </div>
        </section>`
            : ""
        }

        ${
          pantalla === "adonde"
            ? `
        <!--
          **A dónde se va, con lo que cuesta ir.**

          Cada ficha es un destino con su plano, su distancia, su alternativo
          y la barra del depósito que se va a llevar. Y la primera es quedarse:
          la vuelta al campo, que es lo que hacen las lecciones.
        -->
        <section class="hangar__bloque" aria-labelledby="hangar-destino">
          <h2 class="hangar__pregunta" id="hangar-destino">${t("hangar.adonde")}</h2>
          <div class="hangar__rejilla hangar__rejilla--destinos${
            cartaDePie(sitio) ? " hangar__rejilla--carta-de-pie" : ""
          }" role="radiogroup" aria-labelledby="hangar-destino" data-cine-la-carta
               style="--destinos: ${
                 // Cuántas fichas van: con la carta tumbada, todas en una fila.
                 1 + destinosPosibles(sitio, avion).length + destinosQueNoCaben(sitio, avion).length
               }">
            ${mapaDelPais(
              sitio,
              DEL_HANGAR.filter((e) => e.pais === sitio.pais && e.aerodrome),
              rutasDelMapa(sitio, avion),
              destinoDeAhora(),
              // Los calcos de la carta van con el peldaño del piloto elegido.
              tramo.avisos,
              // Y la ficha de cada campo enseña el avión que va a ir.
              avion.id,
            )}
            ${fichaDeDestino(sitio, null, avion, destinoDeAhora() === sitio.id)}
            ${destinosPosibles(sitio, avion)
              .map((d) =>
                fichaDeDestino(sitio, d, avion, destinoDeAhora() === d.id),
              )
              .join("")}
            ${destinosQueNoCaben(sitio, avion)
              .map((d) => fichaDeDestinoQueNoCabe(sitio, d, tramo.avisos))
              .join("")}
          </div>
        </section>`
            : ""
        }

        ${
          pantalla === "carga"
            ? `
        <!--
          **Qué se lleva, y si cabe.** La gente y el depósito arriba, que es lo
          que se elige; la báscula y la pista debajo, que es lo que sale. Ver
          \`ui/hoja-de-carga.ts\`.
        -->
        <section class="hangar__bloque hoja" aria-labelledby="hangar-carga">
          <h2 class="hangar__pregunta" id="hangar-carga">${t("hangar.carga")}</h2>
          <div class="hoja__tarjeta${llevaCentrado(avion, tramo.avisos) ? " hoja__tarjeta--centrado" : ""}">
            <div class="hoja__mandos">${mandosDeLaHoja(avion, hojaDeAhora(), tramo.avisos)}</div>
            <div class="hoja__vista" data-hoja-vista>${vistaDeLaHoja(vueloDeLaHoja())}</div>
          </div>
        </section>`
            : ""
        }

        ${
          pantalla === "que" && esHelicoptero(avion)
            ? `
        <!--
          **Con el helicóptero, lo que hace el helicóptero**: su vuelo libre y
          su misión, cada uno con su dibujo. Ni las lecciones ni los ejercicios
          de avión —despegar de una pista, la frustrada, el motor que se para
          en la carrera—, que no son suyos, ni las escenas del modo inicio, que
          se vuelan en avioneta y cambiarían de aparato sin decirlo.
        -->
        <section class="hangar__bloque" aria-labelledby="hangar-leccion">
          <h2 class="hangar__pregunta" id="hangar-leccion">${t("hangar.aque")}</h2>
          <div class="hangar__rejilla hangar__rejilla--suelta" role="radiogroup"
               aria-labelledby="hangar-leccion">
            ${fichaDeVueloLibreDelHelicoptero(!mision && !ejercicio, formaDelAparato(avion)!)}
            ${misionesDe(sitio, avion)
              .map((m, i) => fichaDeMision(sitio, m, i + 1, mision?.id === m.id))
              .join("")}
            ${ejerciciosPara(tramo.id, avion, oaciDe(sitio))
              .map((e) => fichaDeEjercicio(e, ejercicio?.id === e.id, formaDelAparato(avion)))
              .join("")}
          </div>
        </section>`
            : ""
        }

        ${
          pantalla === "que" && !esHelicoptero(avion)
            ? `
        <!--
          **A qué se juega dice también desde dónde se empieza.**

          Aterrizar arranca ya volando, en final; despegar, en el puesto. No
          hace falta preguntarlo aparte: ya está dicho al elegir a qué se juega.
        -->
        <section class="hangar__bloque" aria-labelledby="hangar-leccion">
          <h2 class="hangar__pregunta" id="hangar-leccion">${t("hangar.aque")}</h2>
          <div class="hangar__rejilla hangar__rejilla--suelta hangar__inicio">${fichaDelInicio("despegar")}${fichaDelInicio("aterrizar")}${fichaDelInicio("pasaje")}${fichaDelInicio("madrid")}${fichaDelInicio("noche")}${fichaDelInicio("largo")}</div>
          <div class="hangar__grupos" role="radiogroup" aria-labelledby="hangar-leccion">
            ${grupo(
              MARCA_TRAMOS,
              t("hangar.tramos"),
              LECCIONES.map((l) =>
                fichaDeLeccion(l, !mision && !ejercicio && l.id === leccion.id),
              ).join(""),
            )}
            ${grupo(
              MARCA_EMERGENCIAS,
              t("hangar.emergencias"),
              ejerciciosPara(tramo.id, avion, oaciDe(sitio))
                .map((e) => fichaDeEjercicio(e, ejercicio?.id === e.id, formaDelAparato(avion)))
                .join(""),
            )}
            ${grupo(
              MARCA_MISIONES,
              t("hangar.misiones"),
              misionesDe(sitio, avion)
                .map((m, i) =>
                  fichaDeMision(sitio, m, i + 1, mision?.id === m.id),
                )
                .join(""),
            )}
          </div>
        </section>`
            : ""
        }

        ${
          pantalla === "quien"
            ? `
        <section class="hangar__bloque" aria-labelledby="hangar-tramo">
          <h2 class="hangar__pregunta" id="hangar-tramo">${t("hangar.como")}</h2>
          <div class="hangar__rejilla hangar__rejilla--tramos" role="radiogroup"
               aria-labelledby="hangar-tramo">
            ${TIERS.map((tier, i) => fichaDeTramo(tier, i, tier.id === tramo.id)).join("")}
          </div>
        </section>`
            : ""
        }

        ${
          pantalla === "conque"
            ? `
        <!--
          **Y con qué se vuela.**
          Faltaba, y se notó en cuanto la flota tuvo nombres: «¿cómo cambio de
          avión?». Se cambiaba con una tecla, que es un mando escondido detrás
          de otro mando — lo mismo que ya se arregló con la pantalla de teclas
          y con el hangar. Aquí se ve el avión antes de elegirlo, que es lo
          único que sirve a quien no lee: lo que distingue un Pykasu de un
          Mainumby es que uno tiene un ala y el otro dos.
        -->
        <section class="hangar__bloque" aria-labelledby="hangar-avion">
          <h2 class="hangar__pregunta" id="hangar-avion">${t("hangar.conque")}</h2>
          <div class="hangar__rejilla" role="radiogroup" aria-labelledby="hangar-avion">
            ${aeronavesDelHangar(sitio)
              .map((a) =>
                fichaDeAvion(
                  a,
                  retratoDe(a.id),
                  a.id === avion.id,
                  esHelicoptero(a) ? SE_VUELA_AQUI : cabeEn(a, campoDe(sitio)),
                ),
              )
              .join("")}
          </div>
        </section>`
            : ""
        }

        ${
          pantalla === "ajustes"
            ? `
        <!--
          **Lo que se decide una vez, fuera del camino.**

          Idioma y mundo no son preguntas de partida. Estaban arriba a la
          derecha porque no había otro sitio; ahora lo hay, y quien tiene cuatro
          años no entra aquí nunca.
        -->
        <section class="hangar__bloque" aria-labelledby="hangar-ajustes">
          <h2 class="hangar__pregunta" id="hangar-ajustes">${t("hangar.ajustes")}</h2>
          <div class="hangar__ajustes">
            <div class="ajuste">
              <span class="ajuste__titulo">${t("language.label")}</span>
              <div class="hangar__idiomas" role="radiogroup" aria-label="${t("language.label")}">
                ${LOCALES.map(
                  (l) => `
                <button class="idioma" type="button" role="radio" lang="${l === "gug" ? "gn" : l}"
                        aria-checked="${l === getLocale()}" tabindex="${l === getLocale() ? 0 : -1}"
                        data-idioma="${l}">${LOCALE_NAMES[l]}</button>`,
                ).join("")}
              </div>
            </div>
            <div class="ajuste">
              <span class="ajuste__titulo">${t("mundo.label")}</span>
              <div class="hangar__mundos" role="radiogroup" aria-label="${t("mundo.label")}">
                ${(["foto", "dibujado"] as const)
                  .map(
                    (m) => `
                <button class="mundo" type="button" role="radio" data-mundo="${m}"
                        aria-checked="${m === mundoElegido()}"
                        tabindex="${m === mundoElegido() ? 0 : -1}"
                        aria-label="${t(m === "foto" ? "mundo.foto" : "mundo.dibujado")}"
                        title="${t(m === "foto" ? "mundo.foto" : "mundo.dibujado")}">
                  ${m === "foto" ? MUNDO_FOTO : MUNDO_DIBUJADO}
                </button>`,
                  )
                  .join("")}
              </div>
            </div>
            <!--
              **La pizarra del aula**, que se elige porque no se puede
              adivinar: una pizarra y una tablet apaisada dan lo mismo a la
              hoja de estilos. Un botón que se enciende, con su dibujo —la
              pizarra y el niño de pie que llega a su franja de abajo— y su
              glosa debajo. Ver ui/pizarra.ts.
            -->
            <div class="ajuste">
              <span class="ajuste__titulo" id="hangar-pizarra">${t("pizarra.label")}</span>
              <button class="pizarra-boton" type="button" data-pizarra=""
                      aria-pressed="${hayPizarra()}" aria-describedby="hangar-pizarra">
                ${PIZARRA}
                <span class="pizarra-boton__glosa">${t("pizarra.glosa")}</span>
              </button>
            </div>
          </div>
        </section>`
            : ""
        }
      </div>

      <!--
        **La barra de abajo no es un menú: es el estado.**

        Dice qué está elegido ahora mismo, y de paso deja entrar a cambiarlo.
        Quien tiene cuatro años ve fichas y un botón naranja; quien tiene
        cuarenta ve la partida entera configurada de un vistazo.

        Y no crece: da igual que haya cuatro aeropuertos o cuarenta, aquí
        siempre hay cuatro pasos y un botón. Lo que crece son las pantallas de
        detalle, que sí pueden desplazarse.
      -->
      <div class="hangar__barra">
        ${
          pantalla === "inicio"
            ? `
        <div class="hangar__pasos" style="--pasos: ${
          (hayAdonde() ? 6 : 5) + (esHelicoptero(avion) ? 0 : 1)
        }">
          ${[
            [
              "donde",
              t("hangar.donde"),
              nombreCorto(t(sitio.nameKey as never)),
              PASO_DONDE,
            ],
            /*
             * El destino, solo donde hay a dónde ir: en un campo sin vecinos
             * la única respuesta es la vuelta al campo, y un paso que no se
             * puede cambiar es un paso que sobra.
             *
             * **Y donde hay a dónde ir aunque este avión no llegue.** Se
             * miraba si había destinos *para este avión*, y con el JAZ 120 en
             * Pettirossi no había ninguno: el paso desaparecía entero, y con
             * él la única pista de que ahí había a dónde ir. Ahora se ve, y
             * dentro se ve por qué no.
             */
            ...(hayAdonde()
              ? [
                  [
                    "adonde",
                    t("hangar.adonde"),
                    destinoDeAhora() === sitio.id
                      ? t("hangar.vuelta")
                      : nombreCorto(
                          t(
                            (SCENARIOS.find((e) => e.id === destinoDeAhora())
                              ?.nameKey ?? "hangar.vuelta") as never,
                          ),
                        ),
                    PASO_ADONDE,
                  ],
                ]
              : []),
            /*
             * **La hoja de carga**, detrás del destino: lo que se lleva depende
             * de a dónde se va. El helicóptero no la tiene: su carga es otra
             * cuenta.
             */
            ...(esHelicoptero(avion)
              ? []
              : [
                  [
                    "carga",
                    t("hangar.carga"),
                    ((tipo) =>
                      tipo
                        ? `${Math.round(hojaDeAhora().pasajeros)}/${tipo.plazas}`
                        : t(hojaDeAhora().llenos ? "hoja.llenos" : "hoja.plan"))(
                      cargaDeSuTipo(avion),
                    ),
                    PASO_CARGA,
                  ],
                ]),
            [
              "que",
              t("hangar.aque"),
              mision
                ? t(mision.nameKey)
                : ejercicio
                  ? t(`hangar.ejercicio.${ejercicio.id}` as never)
                  : esHelicoptero(avion)
                    ? t("mission.none")
                    : t(`leccion.${leccion.id}` as never),
              PASO_QUE,
            ],
            ["quien", t("hangar.como"), tramo.name, PASO_QUIEN],
            [
              "conque",
              t("hangar.conque"),
              modeloPorId(avion.id)?.nombre ?? avion.name,
              PASO_CONQUE,
            ],
            [
              "ajustes",
              t("hangar.ajustes"),
              LOCALE_NAMES[getLocale()],
              PASO_AJUSTES,
            ],
          ]
            .map(
              ([id, que, valor, icono]) => `
          <button class="paso${
            id === "conque" && avionCambiado ? " paso--cambio" : ""
          }" type="button" data-pantalla="${id}">
            ${icono}
            <span class="paso__texto">
              <span class="paso__que">${que}</span>
              <span class="paso__valor">${valor}</span>
            </span>
          </button>`,
            )
            .join("")}
        </div>`
            : `
        <button class="paso paso--volver" type="button" data-pantalla="inicio">
          ${PASO_VOLVER}
          <span class="paso__texto">
            <span class="paso__valor">${t("hangar.atras")}</span>
          </span>
        </button>`
        }
        <button class="hangar__despegar" type="button" data-despegar>
          ${avion.helicoptero ? DESPEGA_EL_HELICOPTERO(formaDelAparato(avion)!) : DESPEGA}
          <span>${t("hangar.despegar")}</span>
        </button>
      </div>
      ${pie()}
    `;
    /*
     * Un retrato que no llega —sin red la primera vez, un fichero que
     * falta— se quita, y queda la ficha con su nombre. Sin esto el navegador
     * pone su icono de imagen rota, que a quien no lee le dice «esto está
     * roto» y no «este es el Pykasu».
     */
    for (const img of root.querySelectorAll<HTMLImageElement>(
      ".ficha__retrato, .ficha__propuesta img",
    ))
      img.addEventListener("error", () => img.remove(), { once: true });
    /*
     * Los rótulos de la carta, en su sitio: dónde cabe cada uno depende del
     * tamaño que le ha dado la página, y eso solo se sabe ya pintada.
     */
    colocarLaCarta(root);
    // El destello del cambio de avión es de una sola vez.
    avionCambiado = false;
    /*
     * **Qué pantalla es, para la hoja de estilos.** En un teléfono de pie la
     * barra de abajo cambia de forma según haya pasos o solo «Volver», y en uno
     * tumbado el título se aparta en las listas para dejarles el alto.
     */
    root.dataset.pantalla = pantalla;
    /*
     * **Y una pantalla nueva empieza arriba.** El hangar rueda entero —para
     * llegar al pie en un teléfono— y el desplazamiento se quedaba puesto al
     * cambiar de pantalla: quien bajaba hasta el pie en «¿Desde dónde salís?»
     * entraba luego en «¿A qué jugás?» con la pregunta fuera de la pantalla.
     * Repintar la misma —al cambiar de idioma, por ejemplo— no lo toca.
     */
    if (pintada !== pantalla) root.scrollTop = 0;
    pintada = pantalla;
  };

  pintar();
  root.hidden = false;

  return new Promise<Eleccion>((resolve) => {
    /** Elegir una ficha: repintar y devolverle el foco a la que se eligió. */
    const elegir = (
      atributo: "data-sitio" | "data-tramo" | "data-leccion",
      id: string,
    ): void => {
      if (atributo === "data-sitio") {
        sitio = SCENARIOS.find((e) => e.id === id) ?? sitio;
        // Los destinos son de cada sitio: se trae el que se eligió aquí.
        destinoElegido = recordarDestino(sitio);
        // Una misión es de un sitio. Al cambiar de aeropuerto deja de valer, y
        // dejarla puesta sería mandar a alguien a un cerro que no está ahí.
        mision = null;
        /*
         * **Y el avión, si no cabe en el campo nuevo.**
         *
         * Sin esto se puede llegar a despegar con un avión que el propio
         * hangar está pintando apagado: se elige el JAZ 120 en Pettirossi y
         * luego se cambia a La Palma, donde no cabe. Se baja al mayor que sí
         * quepa, que es lo que haría cualquiera: el avión más grande que entre
         * en esa pista.
         */
        avion = laQueSeVuelaEn(avion, sitio, avionDeAla);
      } else if (atributo === "data-tramo")
        tramo = TIERS.find((x) => x.id === id) ?? tramo;
      else {
        leccion = LECCIONES.find((x) => x.id === id) ?? leccion;
        // Elegir un tramo es elegir practicar, no viajar.
        mision = null;
        ejercicio = null;
      }
      sigueValiendo();
      pintar();
      // Sin esto, quien navega con teclado se queda tirado al principio del
      // documento cada vez que elige algo, porque el nodo que tenía el foco
      // ha dejado de existir.
      root.querySelector<HTMLElement>(`[${atributo}="${id}"]`)?.focus();
    };

    /*
     * El reposo: si nadie toca nada, el hangar se recompone solo.
     *
     * No es limpieza ni ahorro: una tablet compartida tiene que quedar lista
     * para el siguiente sin que nadie la ordene. Quien se levantó a medio
     * elegir no deja su elección a medias encima de la mesa.
     */
    const aplazarReposo = (): void => {
      if (reposo !== null) clearTimeout(reposo);
      reposo = setTimeout(() => {
        if (pantalla !== "inicio") {
          pantalla = "inicio";
          pintar();
        }
      }, REPOSO_MS);
    };
    aplazarReposo();
    root.addEventListener("pointerdown", aplazarReposo);
    root.addEventListener("keydown", aplazarReposo);

    /*
     * **El papel, también al abrir la carta de aproximación**: se abre con
     * una etiqueta que marca un botón de radio escondido, sin código, así que
     * se oye en el cambio. Volver a la ficha no suena, como cerrar una hoja.
     */
    /** Repinta la vista de la hoja y deja los mandos donde están. Ver `pintar`. */
    const repintarLaHoja = (): void => {
      const vista = root.querySelector<HTMLElement>("[data-hoja-vista]");
      if (vista) vista.innerHTML = vistaDeLaHoja(vueloDeLaHoja());
      const h = hojaDeAhora();
      const deslizador = root.querySelector<HTMLInputElement>("[data-hoja-gente]");
      if (deslizador && Number(deslizador.value) !== h.pasajeros) deslizador.value = String(h.pasajeros);
      for (const b of root.querySelectorAll<HTMLElement>(".hoja__opcion[data-hoja-llenos]"))
        b.setAttribute("aria-checked", String((b.getAttribute("data-hoja-llenos") === "1") === h.llenos));
    };
    root.addEventListener("input", (event) => {
      const deslizador = event.target as HTMLInputElement | null;
      if (!deslizador?.matches("[data-hoja-gente]")) return;
      ponerHoja(conGente(avion, hojaDeAhora(), Number(deslizador.value)));
      repintarLaHoja();
    });
    /*
     * **Y en la carta del país se traza la ruta con el dedo** (#72): desde un
     * aeródromo hasta otro, y el rumbo y la distancia salen solos. Al soltar
     * suena el clic de la carta, y la instructora lo cuenta **una vez** por
     * frase: la de las rayitas o la de las cifras. Ver `carta/trazar-la-ruta.ts`.
     */
    const trazasContadas = new Set<string>();
    engancharElLapiz(root, (_medida, peldano) => {
      voz.ruido("clic");
      const clave = fraseDeLaTraza(peldano);
      if (!clave || trazasContadas.has(clave)) return;
      trazasContadas.add(clave);
      voz.decir(clave, t(clave));
    });
    root.addEventListener("change", (event) => {
      const llave = event.target as HTMLInputElement | null;
      if (!llave?.matches(".iac__llave")) return;
      const ficha = llave.closest<HTMLElement>(".ficha-carta");
      if (ficha) quitarRotulo(ficha);
      if (llave.checked && !llave.matches(".iac__llave--no")) voz.ruido("papel");
    });
    root.addEventListener("click", (event) => {
      /*
       * **Lo que se explica, antes que nada**: el camión de los bomberos de un
       * destino va dentro de su ficha, y tocarlo explica en vez de elegir.
       */
      const explica = (event.target as HTMLElement | null)?.closest("[data-explicar]");
      if (explica) {
        if (explica.getAttribute("data-explicar") === "bomberos") abrirBomberos(tramo.avisos);
        return;
      }
      const boton = (event.target as HTMLElement | null)?.closest("button");
      /*
       * **Y la carta se toca** (#72): en la ficha de un campo y en su carta de
       * aproximación, lo que no es un botón ni una etiqueta dice qué es, por
       * rótulo y por voz. Ver `ui/carta/tocar-la-carta.ts`.
       */
      if (!boton) {
        const objetivo = event.target as HTMLElement | null;
        const ficha = objetivo?.closest<HTMLElement>(".ficha-carta");
        if (ficha && !objetivo?.closest("label, input, a")) {
          const tocado = tocarEnLaHoja(ficha, event.clientX, event.clientY, tramo.avisos);
          if (tocado) {
            voz.ruido("clic");
            voz.decir(tocado.como.voz.clave, tocado.como.voz.texto);
          }
        }
        return;
      }

      /*
       * **La hoja de carga** se repinta por dentro y no entera: el deslizador
       * no se puede reconstruir debajo del dedo que lo arrastra.
       */
      const paso = boton.getAttribute("data-hoja-paso");
      const llenos = boton.getAttribute("data-hoja-llenos");
      const quitar = boton.getAttribute("data-hoja-quitar");
      // Y dónde va cada uno: el asiento que se toca, la maleta y el arreglo del centro.
      const asiento = boton.getAttribute("data-hoja-asiento");
      const maleta = boton.getAttribute("data-hoja-maleta");
      const pasar = boton.getAttribute("data-hoja-pasar");
      const amarre = boton.getAttribute("data-hoja-amarre");
      if (paso !== null || llenos !== null || quitar !== null || asiento || maleta || pasar || amarre) {
        const h = hojaDeAhora();
        const plazas = cargaDeSuTipo(avion)?.plazas ?? 0;
        const gente = (n: number): number => Math.max(0, Math.min(plazas, n));
        const par = (texto: string): [number, number] => {
          const [a, b] = texto.split(",").map(Number);
          return [a ?? 0, b ?? 0];
        };
        if (paso !== null) ponerHoja(conGente(avion, h, gente(h.pasajeros + Number(paso))));
        else if (llenos !== null) ponerHoja({ ...h, llenos: llenos === "1" });
        else if (asiento) ponerHoja(tocarAsiento(avion, h, ...par(asiento)));
        else if (maleta) ponerHoja(tocarBodega(avion, h, ...par(maleta)));
        else if (pasar) ponerHoja(pasarEnLaHoja(avion, h, ...par(pasar)));
        else if (amarre) ponerHoja(amarrarEnLaHoja(avion, h, amarre === "1"));
        else ponerHoja(conGente(avion, h, gente(h.pasajeros - Number(quitar))));
        voz.ruido("clic");
        repintarLaHoja();
        return;
      }

      const aDonde = boton.getAttribute("data-pantalla");
      if (aDonde) {
        pantalla = aDonde as Pantalla;
        pintar();
        return;
      }

      const idIdioma = boton.getAttribute("data-idioma");
      if (idIdioma) {
        setLocale(idIdioma as (typeof LOCALES)[number]);
        pintar();
        root.querySelector<HTMLElement>(`[data-idioma="${idIdioma}"]`)?.focus();
        return;
      }

      if (boton.hasAttribute("data-pizarra")) {
        ponerPizarra(!hayPizarra());
        pintar();
        root.querySelector<HTMLElement>("[data-pizarra]")?.focus();
        return;
      }

      const idSitio = boton.getAttribute("data-sitio");
      const idMundo = boton.getAttribute("data-mundo");
      if (idMundo === "foto" || idMundo === "dibujado") {
        elegirMundo(idMundo);
        pintar();
        return;
      }
      if (idSitio) {
        elegir("data-sitio", idSitio);
        if (pantalla === "donde") {
          pantalla = "inicio";
          pintar();
        }
        return;
      }

      /*
       * **Un aeródromo de la carta abre su ficha**, sin repintar: la ficha ya
       * está en la página. Elegir ese destino es el botón de ir de la ficha,
       * que lleva el `data-destino` de siempre. Ver `abrirFichaDeLaCarta`.
       */
      const ficha = boton.getAttribute("data-ficha");
      if (ficha !== null) {
        // El más cercano al dedo, que en una carta pequeña los círculos de tocar se solapan.
        const cual = ficha && campoTocado(boton, event);
        abrirFichaDeLaCarta(root, cual);
        // Y suena el papel al abrirla; al cerrarla, no: lo que se oye es lo que se abre.
        if (cual) voz.ruido("papel");
        return;
      }

      const idDestino = boton.getAttribute("data-destino");
      if (idDestino) {
        destinoElegido = idDestino;
        // Por sitio y por perfil, como el resto: ver `recuerdoDelDestino`.
        try {
          ponerTexto(recuerdoDelDestino(sitio), idDestino);
        } catch {
          // Sin almacenamiento se juega igual, solo que no se recuerda.
        }
        pantalla = "inicio";
        pintar();
        return;
      }

      /*
       * **Un destino al que este avión no llega: se acepta la propuesta.**
       * Se cambia al avión que la ficha enseña —el mayor que cabe en los dos
       * campos— y se va allí. Y el paso del avión destella al volver, que
       * cambiarle el avión a alguien sin que se note es lo que no se hace.
       */
      const lejos = boton.getAttribute("data-destino-lejos");
      if (lejos) {
        const con = AIRCRAFT.find((a) => a.id === boton.getAttribute("data-con"));
        const alli = SCENARIOS.find((e) => e.id === lejos);
        if (
          !con ||
          !alli ||
          !cabeEn(con, campoDe(sitio)).cabe ||
          !cabeEn(con, campoDe(alli)).cabe
        )
          return;
        avion = con;
        avionDeAla = con;
        avionCambiado = true;
        destinoElegido = lejos;
        try {
          ponerTexto(recuerdoDelDestino(sitio), lejos);
        } catch {
          // Sin almacenamiento se juega igual.
        }
        pantalla = "inicio";
        pintar();
        return;
      }

      const deCerca = boton.getAttribute("data-de-cerca");
      if (deCerca) {
        const a = aeronavePorId(deCerca);
        if (a) abrirTarjeta(a);
        return;
      }

      const idAvion = boton.getAttribute("data-avion");
      if (idAvion) {
        const pedido = aeronavePorId(idAvion);
        // Un avión que no cabe no se puede elegir. El botón ya va apagado, y
        // esto es el cinturón: el teclado y los lectores llegan por otro lado.
        if (pedido && !seVuelaEn(pedido, sitio)) return;
        avion = pedido ?? avion;
        if (!esHelicoptero(avion)) avionDeAla = avion;
        /*
         * **Y lo elegido para jugar, si no es de este aparato**: el helicóptero
         * vuela su vuelo libre o su misión, sin lección ni ejercicio de avión;
         * y un avión no vuela la misión del helicóptero.
         */
        if (mision && !misionesDe(sitio, avion).includes(mision)) mision = null;
        if (esHelicoptero(avion)) {
          leccion = VUELTA;
          ejercicio = null;
        }
        sigueValiendo();
        pantalla = "inicio";
        pintar();
        return;
      }

      const idTramo = boton.getAttribute("data-tramo");
      if (idTramo) {
        elegir("data-tramo", idTramo);
        if (pantalla === "quien") {
          pantalla = "inicio";
          pintar();
        }
        return;
      }

      const idMision = boton.getAttribute("data-mision");
      if (idMision) {
        mision = misionesDe(sitio, avion).find((m) => m.id === idMision) ?? null;
        // Una misión empieza despegando, así que se vuela con la lección de
        // dar una vuelta: en la pista, con el motor en marcha y sin guías por
        // medio. Lo que guía en una misión es la misión.
        if (mision) {
          leccion = VUELTA;
          ejercicio = null;
        }
        pantalla = "inicio";
        pintar();
        return;
      }

      /*
       * **Un ejercicio de emergencia**: su lección —la pista o el aire— y
       * ninguna misión. Lo que va a fallar lo cuenta la instructora al
       * empezar, con calma: ver `presentarElEjercicio` en `game.ts`.
       */
      const idEjercicio = boton.getAttribute("data-ejercicio");
      if (idEjercicio) {
        ejercicio =
          ejerciciosPara(tramo.id, avion, oaciDe(sitio)).find((e) => e.id === idEjercicio) ??
          null;
        if (ejercicio) {
          leccion = LECCIONES.find((l) => l.id === ejercicio!.leccion) ?? leccion;
          mision = null;
        }
        pantalla = "inicio";
        pintar();
        return;
      }

      const idLeccion = boton.getAttribute("data-leccion");
      if (idLeccion) {
        elegir("data-leccion", idLeccion);
        if (pantalla === "que") {
          pantalla = "inicio";
          pintar();
        }
        return;
      }

      /*
       * **Y el modo inicio, que se toca y se vuela**: ver `fichaDelInicio`.
       */
      const conInicio = boton.hasAttribute("data-inicio-modo");
      const modo = boton.getAttribute("data-inicio-modo");
      // Madrid y la noche son el mismo vuelo largo que la llegada, con otro capítulo: la escena es la misma.
      const escenaDelInicio: EscenaDelInicio =
        modo === "aterrizar"
          ? "aterrizar"
          : modo === "pasaje"
            ? "pasaje"
            : modo === "largo" || modo === "noche" || modo === "madrid"
              ? "largo"
              : "despegar";
      /*
       * **Sin el combustible legal no se sale.** Si el plan de este destino no
       * cabe en los depósitos —el JAZ 40 de Pettirossi a Mariscal
       * Estigarribia, con su alternativo—, despegar abre la hoja, que dice por
       * qué y trae el arreglo: un destino más cerca. No es un castigo ni un
       * cartel rojo: es lo que haría quien despacha, enseñado en vez de
       * mandado.
       */
      if (
        boton.hasAttribute("data-despegar") &&
        !esHelicoptero(avion) &&
        !veredictoDeLaHoja(vueloDeLaHoja()).pesada.llega
      ) {
        pantalla = "carga";
        voz.ruido("clic");
        pintar();
        return;
      }
      if (boton.hasAttribute("data-despegar") || conInicio) {
        if (reposo !== null) clearTimeout(reposo);
        apuntarReciente(sitio.id);
        // La tarjeta suelta su tarjeta gráfica: el vuelo monta la suya.
        tarjeta?.soltar();
        // Y la voz del hangar, su sonido: el vuelo monta el suyo.
        window.removeEventListener("pointerdown", despertar, true);
        window.removeEventListener("keydown", despertar, true);
        ponerVozDeLasExplicaciones(null);
        voz.soltar();
        root.hidden = true;
        root.innerHTML = "";
        resolve({
          scenario: sitio,
          tier: tramo,
          leccion,
          mision,
          ejercicio,
          aircraft: avion,
          destino: destinoDeAhora(),
          ...(esHelicoptero(avion) ? {} : { hoja: hojaDeAhora() }),
          ...(conInicio ? { inicio: escenaDelInicio } : {}),
          ...(modo === "madrid" ? { capitulo: 1 as const } : modo === "noche" ? { capitulo: 2 as const } : {}),
        });
      }
    });

    /**
     * Las flechas recorren el grupo, que es como se recorre un `radiogroup`.
     *
     * Con solo el tabulador hacen falta ocho pulsaciones para llegar al botón
     * de despegar, y quien navega con teclado tiene que pasar por las ocho
     * tarjetas aunque ya sepa cuál quiere. Con flechas son dos: elegir sitio,
     * tabular, elegir tramo, tabular.
     */
    root.addEventListener("keydown", (event) => {
      const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[
        event.key
      ];
      if (paso === undefined) return;
      const boton = (event.target as HTMLElement | null)?.closest("button");
      const grupo = boton?.closest('[role="radiogroup"]');
      if (!boton || !grupo) return;
      event.preventDefault();

      const tarjetas = [
        ...grupo.querySelectorAll<HTMLElement>('[role="radio"]'),
      ];
      const i = tarjetas.indexOf(boton as HTMLElement);
      // Da la vuelta al llegar al final, que es lo que hace un grupo de radio.
      const siguiente =
        tarjetas[(i + paso + tarjetas.length) % tarjetas.length];
      // Una ficha de destino apagada se recorre pero no se elige al pasar:
      // elegirla cambia de avión, y eso se hace tocándola, no de camino.
      if (siguiente?.hasAttribute("data-destino-lejos")) {
        siguiente.focus();
        return;
      }
      const aDestino = siguiente?.getAttribute("data-destino");
      if (aDestino) {
        destinoElegido = aDestino;
        try {
          ponerTexto(recuerdoDelDestino(sitio), aDestino);
        } catch {
          // Sin almacenamiento se juega igual.
        }
        pintar();
        root.querySelector<HTMLElement>(`[data-destino="${aDestino}"]`)?.focus();
        return;
      }
      const atributo = siguiente?.hasAttribute("data-sitio")
        ? "data-sitio"
        : siguiente?.hasAttribute("data-leccion")
          ? "data-leccion"
          : "data-tramo";
      const id = siguiente?.getAttribute(atributo);
      if (id) elegir(atributo, id);
    });
  });
}

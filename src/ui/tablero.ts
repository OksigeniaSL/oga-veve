/**
 * El cuadro de mandos entero, de una pieza.
 *
 * Esto es lo que arregla el «esto no está centrado ni aunque venga Cristo y me
 * lo diga», y lo arregla de raíz: **el cuadro es un solo dibujo con su caja de
 * mil doscientos ochenta por quinientos cuarenta, y esa caja se escala
 * entera**. Antes eran cajas de HTML que cada avión colocaba como podía, y con
 * seis aviones de anchos distintos el resultado era inevitable. Ahora no hay
 * forma de descentrarlo: el centro de la caja es el centro de la pantalla, y
 * dentro de la caja el reparto lo decide `familia.ts` con margen duro de
 * veinte píxeles a cada lado.
 *
 * Y con el anclaje resuelto, lo otro que se pidió: «que cada aeronave parezca
 * lo que es, que un 747 no parezca un juguete, que contenga información, que
 * sea una información viva». De ahí las tres familias —esferas, cristal de dos
 * pantallas y cabina de línea— y de ahí que lo que se mueve se mueva **como**
 * se mueve el instrumento de verdad: las cintas se desplazan, los dígitos
 * ruedan, los bugs viajan, y la aguja de un reactor tarda tres segundos en
 * despertar mientras la de un pistón obedece al momento.
 *
 * Lo que **no** cambia entre familias es dónde está cada cosa: velocidad a la
 * izquierda, actitud en el medio, altitud a la derecha, rumbo abajo. En una
 * avioneta son seis esferas y en un Boeing son seis regiones de una pantalla,
 * y ese parecido es el hallazgo que se lleva quien aprende aquí.
 */

import { esDeChorro, type AircraftConfig } from "../flight/aircraft";
import type { FlightState } from "../flight/model";
import type { EstadoDeReversa } from "../flight/reversa";
import { SixPack } from "./six-pack";
import {
  anguloEn,
  cifraDeMotor,
  cuadroDe,
  enLaEscala,
  flapsEnLaEscala,
  PIES,
  valorDeMotor,
  type Cuadro,
  type Escala,
} from "./cuadro";
import { enLaMuesca } from "../flight/flaps";
import { temperaturaExterior, type Aire } from "../flight/atmosphere";
import { altitudDeCabina } from "../flight/cabina-presurizada";
import { AVISO_DE_CABINA } from "../flight/despresurizacion";
import {
  ALTO_DEL_CUADRO,
  ANCHO_DEL_CUADRO,
  BANDA,
  MARGEN,
  VISERA,
  VISERA_FINA,
  cajaDe,
  corteDeArriba,
  familiaDe,
  patasDe,
  type Familia,
  MARCA_CON_SU_APARATO,
  MARCA_ROTULO,
} from "./familia";
import {
  CUANTOS_FIJOS,
  CUANTOS_OTROS,
  franjaEnElVariometro,
  rodajeEnTierra,
  TRAMOS_ROJOS,
} from "./cristal";
import type { Franja } from "../flight/tcas";
import { dibujarLaCarta, pixelesPorMetro, siQuedaCamino as lejos, type Mapa } from "./carta";
import { PUNTOS_A_FONDO, type PerfilEnElCuadro } from "../flight/perfil-vertical";
import { retratoDe, tieneRetrato, TAMANO_DE_RETRATO } from "./retratos";
import { formaDe, helicopteroDePerfil } from "./dibujos-del-helicoptero";
import { anguloDelDial, pantallaVms } from "./vms";
import { bandasDelRotor, FLI, NR_MAXIMO, type LecturaDeLaVms } from "../flight/vms";
import type { LecturaDeLosRelojes } from "../flight/relojes-del-helicoptero";
import { columnaDelRotor, type AgujaDelRotor } from "./relojes-del-rotor";
import { llevaVentanillaDeAltitud } from "../flight/altitud-seleccionada";
import { decima as n1, escribir, poner } from "./si-cambia";
import { partirLaGlosa } from "./glosas-del-fma";
import { apareceEnPantalla, pasaElTiempoDelCuadro, seVeEnPantalla } from "./explicaciones";
import type { Pieza } from "../flight/lo-que-se-nombra";
import type { AnuncioDelGps } from "../flight/gps-con-apagones";

/** Un punto de la carta, en píxeles desde el centro de la rosa. */
type Punto2 = { dx: number; dy: number };
import {
  POR_GRADO,
  POR_NUDO,
  columnaDeMotor,
  franjaDeMotor,
  hayQueMoverElTrozo,
  marcasDeAltitud,
  lucesDeTren,
  pantallaDeActitud,
  pantallaDeMotores,
  pantallaDeNavegacion,
  tamborDeAltitud,
} from "./cristal";
import { lucesDeLasPatas, luzDeTren } from "../flight/tren";
import { parteDeLaBarra } from "../flight/velocidades-en-tierra";
import {
  DURA_EL_RESALTE,
  COLUMNAS_DEL_FMA,
  PARPADEA_AL_CAMBIAR,
  luceLaVentanilla,
  type Resaltes,
} from "../flight/lo-que-cambia";
import { bienPuesta } from "../flight/altimetro";
import { matriculaDe } from "../flight/matricula";
import { anillosDe } from "../flight/tormentas";
import { t, type TranslationKey } from "../i18n";
import {
  encendidas,
  LUCES,
  type Estado as EstadoDeAvisos,
} from "../flight/avisos-de-cabina";
import { dibujoEn, type DibujoDeSenal } from "./senal";
import { ANCHO_DEL_CRS, crsEnLaViseraSvg, pintarLaRadio, type RadioEnElCuadro } from "./radio-en-la-rosa";
import type { Alerta } from "../flight/altitud-seleccionada";
import type { RadioDeHablar } from "../flight/radio-de-hablar";
import type { Transpondedor } from "../flight/transpondedor";
import {
  QUIETA_LA_ALTITUD,
  QUIETA_LA_VELOCIDAD,
  TARDA_EL_MOTOR,
  conRetardo,
  deslizaBug,
  parpadeo,
  precesion,
  tendencia,
} from "./cinta";

/** Lo que el cuadro necesita saber del vuelo para contarlo. */
export interface DatosDelTablero {
  readonly estado: FlightState;
  /** Velocidad indicada, en nudos. La esfera no negocia las unidades. */
  readonly nudos: number;
  /** Altitud, en pies. */
  readonly pies: number;
  /** Velocidad vertical, en pies por minuto. */
  readonly fpm: number;
  /** Altura **sobre el suelo**, en pies. La del radioaltímetro. */
  readonly sobreElTerreno: number;
  readonly alabeo: number;
  readonly cabeceo: number;
  /** Velocidad respecto al suelo, en nudos. Dato auxiliar: va en cian. */
  readonly sobreElSuelo: number;
  /** Número de Mach, o `null` si este avión no lo enseña. */
  readonly mach: number | null;
  /** El aire del día, para la temperatura de fuera. Sin él, la estándar. */
  readonly aire?: Aire;
  /**
   * **La altitud de cabina, m**, la de verdad: la del control de presión con
   * su ritmo, o la del avión si se fue el aire. Sin ella, la del programa.
   * Ver `flight/cabina-presurizada.ts`.
   */
  readonly cabina?: number;
  /** A cuánto va cada motor, de 0 a 1, en su orden. */
  readonly motores: readonly number[];
  readonly flaps: number;
  /**
   * **Lo más rápido que se puede ir con lo que se lleva sacado**, en nudos, o
   * `Infinity` si no se lleva nada. Es lo que baja la banda roja de la cinta
   * y enciende la caja de la velocidad. Ver `topeDeLoSacado`.
   */
  readonly topeKt?: number;
  /** Dónde está el tren: 0 dentro, 1 fuera y trabado. Ver `flight/tren.ts`. */
  readonly tren: number;
  /**
   * Y dónde está la pata de morro, si no va con las demás: la que se queda en
   * su pozo en el ejercicio del tren de nariz. Sin poner, va con `tren`. Ver
   * `lucesDeLasPatas`.
   */
  readonly trenDeMorro?: number;
  /**
   * Dónde está la reversa **de cada motor**, en su orden: la marca REV de su
   * instrumento sale ámbar moviéndose y verde fuera, y no sale en el recogido.
   */
  readonly reversas: readonly EstadoDeReversa[];
  /** Las velocidades que se cantan, en nudos. `Infinity` si no aplican. */
  readonly v1: number;
  readonly vr: number;
  readonly vref: number;
  /** Adónde se va, si se va a algún sitio. Rumbo en radianes. */
  readonly objetivo: {
    readonly rumbo: number;
    readonly distancia: number;
  } | null;
  /**
   * La declinación del campo en el que se está, en grados: lo que hay que
   * sumar al rumbo verdadero para leerlo en la brújula.
   *
   * La caja del rumbo enseñaba el verdadero —111 en la 12 de Los Rodeos—, y
   * con él se pierde la lección de alinearse y reconocer en el rumbo el número
   * pintado en el suelo. El HUD plano ya lo sumaba; este tablero no.
   */
  readonly declinacion?: number;
  /**
   * **Lo que marca de más la rosa del direccional** de un avión de esferas,
   * grados: el giróscopo sin esclavizar que se va solo (`flight/direccional.ts`,
   * ADR 0031, enmienda H26r). Solo la rosa del direccional y lo que va en
   * ella; el rumbo de todo lo demás sigue siendo el de verdad.
   */
  readonly direccional?: number;
  /** De dónde sopla y cuánto. */
  readonly viento: { readonly desde: number; readonly nudos: number } | null;
  /**
   * El reglaje del altímetro y el del sitio, hPa.
   *
   * Dos números y no uno, porque lo que hay que poder ver es **si coinciden**.
   * Con uno solo la ventanilla sería un adorno: enseñaría lo que se ha puesto
   * sin decir nunca que está mal puesto, que es justo la mitad que enseña
   * algo. Ver `flight/altimetro.ts`.
   */
  readonly presion: { readonly puesta: number; readonly delSitio: number } | null;
  readonly perdida: boolean;
  /**
   * El depósito: lo que queda, lo que cabe y dónde empieza la reserva.
   *
   * `null` mientras no haya vuelo del que decirlo — el instrumento se queda
   * vacío, que es lo que hace un instrumento sin señal, y no marcando cero,
   * que sería mentir.
   */
  readonly combustible: {
    /** Lo que queda, en kilos. */
    readonly kilos: number;
    /** Lo que cabe en los depósitos, en kilos. Ver `loQueCabe`. */
    readonly cabe: number;
    /** Los kilos de la reserva de ley, al consumo de ahora. */
    readonly reserva: number;
    readonly estado: "bien" | "reserva" | "poco";
  } | null;
  /**
   * El mundo, para la carta de la pantalla de navegación.
   *
   * Llegaba solo a las pantallas de la cabina, así que el cuadro plano —el que
   * se ve desde fuera— seguía con la brújula sobre el fondo vacío: «en
   * Lanzarote no veo la pista». Ver `ui/carta.ts`.
   */
  readonly mapa: Mapa | null;
  /**
   * **La ventanilla ALT del automático**: la altura que se le ha pedido, en
   * pies, y lo que dice el avisador. `null` si el avión no la lleva o no hay
   * ninguna puesta. Ver `flight/altitud-seleccionada.ts`.
   */
  /**
   * **Quién sostiene la altura**, si no es quien vuela: la nivelada de los
   * peldaños de abajo o el automático. Ver `quienSostieneLaAltura` en
   * `game.ts`.
   */
  readonly sostieneLaAltura?: "ayuda" | "automatico" | null;
  readonly ventanilla?: {
    readonly pies: number;
    readonly alerta: Alerta;
    /**
     * Si la cinta la marca: el bug, la raya y su cifra encima. En la final de
     * los peldaños que no leen cifras, no: ahí manda la senda. Ver
     * `ventanillaParaElCuadro` en `game.ts`.
     */
    readonly enLaCinta?: boolean;
    /**
     * Si late esperando que quien juega la toque para comprobarla: la puso el
     * otro (H232). Ver `flight/cruce-de-la-ventanilla.ts`.
     */
    readonly porComprobar?: boolean;
  } | null;
  /**
   * **La velocidad que toca**, de la escalera de velocidades: los nudos y,
   * arriba, el Mach. La enseñan la ventanilla SPD y la muesca magenta de la
   * cinta. Ver `flight/escalera-de-velocidades.ts`.
   */
  readonly spd?: { readonly kt: number; readonly mach: number | null } | null;
  /**
   * **En tierra, rodando**: la velocidad sobre el suelo, en nudos, el fondo de
   * su barra y si se va rápido para lo que viene —una curva, la salida—.
   * `null` en el aire y en la carrera de despegue, donde manda la cinta. Ver
   * `rodajeEnTierra` en `cristal.ts`.
   */
  readonly rodaje?: {
    readonly nudos: number;
    readonly escala: number;
    /** La velocidad que toca aquí, nudos: la marca. Ver `barraDeRodaje`. */
    readonly toca: number;
    readonly rapido: boolean;
  } | null;
  /** Lo que hace cada mano del automático, para el FMA. `null` sin automático. */
  readonly fma?: Fma | null;
  /**
   * **Lo que acaba de cambiar**, con cuánto hace: la ventanilla SPD y la marca
   * de la cinta, la ventanilla ALT y su marca, los modos del FMA. Ver
   * `flight/lo-que-cambia.ts` y `Tablero.resaltar`.
   */
  readonly resaltes?: Resaltes | null;
  /**
   * **La radio de navegación**: lo que recibe la NAV y el ADF, con su
   * frecuencia y el curso del OBS. `null` o sin cajas si el avión no lleva
   * ninguna. Ver `flight/radio-de-navegacion.ts` y `ui/radio-en-la-rosa.ts`.
   */
  readonly radio?: RadioEnElCuadro | null;
  /**
   * **La radio de hablar**: la frecuencia activa y la de reserva, desde el
   * peldaño que da cifras. `null` abajo. Ver `flight/radio-de-hablar.ts`.
   */
  readonly com?: RadioDeHablar | null;
  /**
   * **El transpondedor**: el código y el modo, desde el peldaño que da
   * cifras. `null` abajo. Ver `flight/transpondedor.ts`.
   */
  readonly xpdr?: Transpondedor | null;
  /**
   * **Los mínimos puestos**: la altitud de decisión, en pies con el QNH —la
   * cota del umbral de la pista a la que se va más doscientos—, y si ya se ha
   * llegado a ella. `null` sin pista a la que ir. Ver `minimos` en
   * `ui/cristal.ts`.
   */
  readonly minimos?: { readonly pies: number; readonly enEllos: boolean } | null;
  /**
   * **La cota de la pista a la que se va**, pies, o `null`: la cinta de
   * altitud pinta ahí la pista, con el suelo debajo, y bajo la cinta va la
   * cifra con su dibujo. Ver `Game.cotaParaLaCinta`.
   */
  readonly cotaDeLaPista?: number | null;
  /**
   * **La senda a la vista**: el desvío en puntos, la marca del ritmo del
   * variómetro y el arco verde de la carta, en el avión que los lleva. Ver
   * `flight/perfil-vertical.ts`.
   */
  readonly perfil?: PerfilEnElCuadro | null;
  /**
   * **La franja del RA en el variómetro**, mientras el TCAS pide maniobra:
   * rojo lo que no se puede volar y verde a donde llevar la aguja. `null`
   * sin maniobra. Ver `Franja` en `flight/tcas.ts`.
   */
  readonly ra?: Franja | null;
  /**
   * **La VMS del helicóptero**: el FLI de cada motor, las vueltas del rotor y
   * las de las turbinas libres. `null` en lo que no tiene rotor. Ver
   * `flight/vms.ts`.
   */
  readonly rotor?: LecturaDeLaVms | null;
  /**
   * **Los relojes del helicóptero de agujas**: el doble tacómetro, el par, la
   * temperatura de escape y el generador de gas. `null` en lo que no los lleva.
   * Ver `flight/relojes-del-helicoptero.ts`.
   */
  readonly relojes?: LecturaDeLosRelojes | null;
}

/**
 * **Las tres columnas del FMA** y si el automático está puesto. Cadena vacía
 * es columna en blanco: esa mano es de quien vuela. Ver `fma` en
 * `ui/cristal.ts`.
 */
export interface Fma {
  readonly gases: string;
  readonly lateral: string;
  readonly vertical: string;
  readonly piloto: boolean;
  /**
   * La glosa de cada columna, ya traducida, o vacía (H207). Ver
   * `ui/glosas-del-fma.ts`.
   */
  readonly glosas?: { readonly gases: string; readonly lateral: string; readonly vertical: string };
}

const GRADOS = 180 / Math.PI;

/** Lo que mide una luz del panel de avisos, en unidades del cuadro. */
const ANCHO_DE_LUZ = 96;
const ALTO_DE_LUZ = 20;

/**
 * Cuántas caben encendidas a la vez en la visera.
 *
 * Cuatro: dos columnas por dos filas. La visera mide 64 de alto y una luz 20,
 * así que dos filas es lo que entra —`8 + 2 × 23 = 54`— y dos columnas de 96
 * acaban en la 208, lejos del MCP, que empieza en la 490.
 */
const HUECOS_DE_AVISO = 4;

/**
 * Dónde va cada aviso encendido, en unidades del cuadro.
 *
 * Aparte y pura porque es la cuenta que se equivocaba, y una cuenta que se
 * equivoca dentro de un método que toca el DOM no se puede comprobar sin un
 * navegador. Recibe las luces **ya ordenadas por gravedad** —`encendidas` las
 * devuelve así— y devuelve el hueco de las que caben.
 */
export function huecosDeAviso(
  ids: readonly string[],
  corte = 0,
): readonly { id: string; x: number; y: number }[] {
  /*
   * **Y con la visera fina, en una sola fila.** Ahí no hay MCP a la derecha,
   * así que las cuatro caben lado a lado —acaban en la 416— en el alto de
   * una luz. Ver `VISERA_FINA` en `familia.ts`.
   */
  if (corte > 0)
    return ids.slice(0, HUECOS_DE_AVISO).map((id, i) => ({
      id,
      x: 8 + i * (ANCHO_DE_LUZ + 8),
      y: corte + (VISERA_FINA - ALTO_DE_LUZ) / 2,
    }));
  return ids.slice(0, HUECOS_DE_AVISO).map((id, i) => ({
    id,
    x: 8 + (i % 2) * (ANCHO_DE_LUZ + 8),
    y: 8 + Math.floor(i / 2) * (ALTO_DE_LUZ + 3),
  }));
}

/** El dibujo de cada luz. Ver `panelDeAvisos`. */
const DIBUJO_DE_LUZ: Readonly<Record<string, DibujoDeSenal>> = {
  terreno: "terreno",
  perdida: "ala",
  rapido: "sobrevelocidad",
  tren: "tren",
  frustrada: "frustrada",
  piloto: "piloto-fuera",
  freno: "freno",
  combustible: "combustible",
  cabina: "mascara",
  motor: "motor-parado",
};

/**
 * **El tren de la luz roja, en el peldaño del dibujo: tres patas abajo.**
 *
 * Con el cuadro recogido, de esta luz solo asoma la visera, y lo que se veía
 * era una ficha roja con una rueda de catorce unidades en medio: «una ficha
 * roja abajo a la izquierda que no se entiende». Sin palabra que la acompañe,
 * la luz tiene que decir «tren» de un vistazo, y lo que dice tren es lo que
 * se ve desde fuera: las tres patas con su rueda. Ocupan la luz entera.
 */
function tresPatas(ancho: number, alto: number): string {
  const r = alto * 0.26;
  const paso = ancho / 4;
  let patas = "";
  for (let k = 1; k <= 3; k++) {
    const cx = paso * k;
    patas +=
      `<path d="M${cx} 2 V${alto - 2 * r - 1}" class="aviso-luz__pata" />` +
      `<circle cx="${cx}" cy="${alto - r - 1.5}" r="${r}" class="aviso-luz__rueda" />`;
  }
  return patas;
}

/**
 * El dibujo de una luz en este avión: el motor dormido de un reactor es su
 * fan quieto, no una hélice. Ver `REACTOR_PARADO` en `senal.ts`.
 */
function dibujoDeLuz(id: string, chorro: boolean): DibujoDeSenal {
  const dibujo = DIBUJO_DE_LUZ[id] ?? "fuera";
  return chorro && dibujo === "motor-parado" ? "reactor-parado" : dibujo;
}

/**
 * **La placa de la matrícula**, atornillada al cuadro como en los aviones de
 * verdad.
 *
 * Todo avión lleva su matrícula en una placa del panel, delante de quien
 * vuela: es lo que se lee para decirla por radio sin tener que acordarse. Y
 * aquí faltaba justo eso. La matrícula solo iba pintada fuera, en el fuselaje,
 * y la torre llamaba «Zulu Echo Juliett Juliett» sin que hubiera en la cabina
 * nada con qué compararlo: «¿cómo sé que soy yo?».
 *
 * Abajo a la izquierda, en la franja que queda libre debajo de los
 * instrumentos en las tres familias, y **en los cuatro peldaños**: no es un
 * rótulo que se lea, es una forma que se reconoce —la misma que va pintada
 * en el avión, en la lámpara de la torre y en la tira de la radio—. Chapa
 * clara y letra negra grabada, distinta de la placa oscura del OACI del
 * destino. Ver `.placa-matricula` en la hoja.
 *
 * **Y lo dice en el dibujo: `data-se-reconoce`.** El banco del cuadro cuenta
 * las palabras del primer peldaño, y estas letras las contaba —doce fallos,
 * dos por avión—, porque no tenía cómo saber que esta forma se mira y no se
 * lee. La marca es esa decisión escrita donde el banco la ve, no una
 * excepción en el banco. Ver `verificar-cuadro.mjs`. Y tocada, abre la
 * tarjeta del avión, que la explica con su chapa y su bandera junto al resto
 * del avión: dos ventanas para un mismo toque taparían una a la otra. Ver
 * `ui/tarjeta-del-avion.ts`.
 */
/**
 * **La glosa de cada columna del FMA, debajo de la pantalla de vuelo** (H212).
 *
 * Iba dentro del FMA, a diez unidades del dibujo, y el cuadro se dibuja a
 * poco más de la mitad en una tablet y a un tercio en la pantalla grande del
 * teléfono: seis y cinco píxeles de pantalla, que no se leen. Dentro del FMA
 * no cabe a un tamaño que se lea —es una franja de tres columnas sobre el
 * horizonte—, así que la glosa sale del dibujo y va en una fila de HTML al
 * pie del cuadro, debajo de la pantalla de vuelo, en letra de tamaño fijo en
 * píxeles de pantalla, como el «TCAS STBY» o el «T/D». El rótulo en inglés se
 * queda arriba, en el FMA, que es donde lo lleva el avión de verdad.
 *
 * Tres celdas en el orden de las columnas —gases, lateral, vertical—, con la
 * misma raya entre ellas que el FMA, para que cada glosa se lea como la de su
 * columna. Solo en el peldaño de las letras: en el de cabina el FMA es el de
 * un avión de verdad y no lleva glosas. Ver `ui/glosas-del-fma.ts` y la
 * enmienda H207 del ADR 0015.
 */
export function glosasDelFma(): string {
  const pfd = cajaDe("linea", "pfd");
  const enTanto = (v: number) => `${((v / ANCHO_DEL_CUADRO) * 100).toFixed(4)}%`;
  return `
    <div class="fma-glosas" data-hud="fma-glosas" aria-hidden="true"
         style="--glosas-x: ${enTanto(pfd.x)}; --glosas-ancho: ${enTanto(pfd.ancho)}">
      ${COLUMNAS_DEL_FMA.map((col) => `<span class="fma-glosas__una" data-fma-glosa="${col}"></span>`).join("")}
    </div>`;
}

export function placaDeMatricula(matricula: string): string {
  const ancho = 30 + matricula.length * 14;
  return `
      <g class="tablero__matricula" data-hud="placa-matricula" data-tarjeta-avion=""
         data-se-reconoce
         transform="translate(14 ${ALTO_DEL_CUADRO - 32})">
        <rect width="${ancho}" height="27" rx="3" class="tablero__matricula-chapa" />
        <circle cx="6" cy="13.5" r="2" class="tablero__matricula-tornillo" />
        <circle cx="${ancho - 6}" cy="13.5" r="2" class="tablero__matricula-tornillo" />
        <text x="${ancho / 2}" y="20.5" text-anchor="middle"
              class="tablero__matricula-letras">${matricula}</text>
      </g>`;
}

/**
 * **La radio de hablar (COM), con su frecuencia puesta**: abajo a la derecha,
 * en la misma franja que la placa de la matrícula, que va a la izquierda.
 *
 * Dos ventanillas, como en cualquier cabina: la activa en verde, que es la
 * que se oye y por la que se habla, y la de reserva en blanco con su «STBY»,
 * donde se prepara la siguiente, con el botón de cambio en medio. Son los
 * colores de la barra de radios de un G1000. «COM» y «STBY» no se traducen,
 * como los demás rótulos de instrumento.
 *
 * **El botón de cambio se toca** (H192): un toque intercambia las dos, como el
 * *flip-flop* de una KX 155. La diana es la ventanilla entera y un poco más,
 * que con el dedo en un teléfono el botón solo es una uña; va con
 * `data-radio-mando`, como los mandos de la radio de navegación, así que ni se
 * explica ni pone grande la losa. Ver `cambiarLaRadioDeHablar` en `game.ts`.
 *
 * **Desde Taguató**, el peldaño que da cifras y el primero en el que el
 * relevo se dice con la frecuencia de su AIP; abajo no hay cifra que enseñar.
 * La ventanilla de la cabina en 3D es la misma: ver `atornillarRadioDeHablar`.
 */
export function radioDeHablar(): string {
  const ancho = 214;
  return `
      <g class="tablero__com" data-hud="radio-de-hablar" data-desde="3"
         transform="translate(${ANCHO_DEL_CUADRO - 14 - ancho} ${ALTO_DEL_CUADRO - 32})">
        <rect width="${ancho}" height="27" rx="3" class="tablero__com-caja" />
        <text x="7" y="11" class="tablero__com-rotulo">COM</text>
        <text x="7" y="23.5" class="tablero__com-activa" data-com="activa"></text>
        <rect x="103" y="3.5" width="22" height="20" rx="3" class="tablero__com-boton" />
        <path d="M 108 9 h 12 l -3 -3 M 120 19 h -12 l 3 3" class="tablero__com-cambio" />
        <text x="127" y="11" class="tablero__com-rotulo">STBY</text>
        <text x="127" y="23.5" class="tablero__com-reserva" data-com="reserva"></text>
        <rect data-radio-mando="com" class="cr__radio-dedo" x="-3" y="-5" width="${ancho + 13}" height="37" />
      </g>`;
}

/** Lo ancho de la ventanilla del transpondedor, y lo que la separa de la COM. */
const ANCHO_XPDR = 96;
const ENTRE_XPDR_Y_COM = 6;

/**
 * **El transpondedor, con su código**: a la izquierda de la COM, en la misma
 * franja. «XPDR» y el modo arriba, y las cuatro cifras grandes. Con un código
 * de emergencia puesto, el 7600 o el 7700, la caja y las cifras pasan a ámbar
 * (`data-especial`): se nota sin leer que el número ya no es el de siempre, y
 * es ámbar y no rojo porque es un procedimiento, no una alarma. «XPDR», «ALT»
 * y «STBY» no se traducen, como los demás rótulos de instrumento.
 *
 * Desde Taguató, como la COM. La de la cabina en 3D va en la misma chapa que
 * la COM: ver `pintarTranspondedor` en `world/placa-de-cabina.ts`.
 */
export function transpondedor(): string {
  const x = ANCHO_DEL_CUADRO - 14 - 214 - ENTRE_XPDR_Y_COM - ANCHO_XPDR;
  return `
      <g class="tablero__xpdr" data-hud="transpondedor" data-desde="3"
         transform="translate(${x} ${ALTO_DEL_CUADRO - 32})">
        <rect width="${ANCHO_XPDR}" height="27" rx="3" class="tablero__xpdr-caja" />
        <text x="7" y="11" class="tablero__com-rotulo">XPDR</text>
        <text x="${ANCHO_XPDR - 7}" y="11" text-anchor="end" class="tablero__com-rotulo" data-xpdr="modo"></text>
        <text x="7" y="23.5" class="tablero__xpdr-codigo" data-xpdr="codigo"></text>
      </g>`;
}

export class Tablero {
  private raiz: SVGElement | null = null;
  private familia: Familia = "esferas";
  /** Lo recortado por arriba en el último dibujo. Ver `corteDeArriba`. */
  private corte = 0;
  /**
   * Ancho entre alto del último dibujo, recorte incluido. Lo lee el HUD para
   * que la caja del cuadro tenga la forma del dibujo. Ver `Hud.render`.
   */
  proporcion = ANCHO_DEL_CUADRO / ALTO_DEL_CUADRO;
  /** El avión que se vuela: la altura de su cabina depende de él. */
  private avion: AircraftConfig | null = null;
  private cuadro: Cuadro | null = null;
  private readonly seisPack = new SixPack();

  /**
   * El estado en coma flotante de lo que se mueve con retardo.
   *
   * Vive aquí y no en el DOM porque redondear antes de dibujar es lo que hace
   * temblar una cinta en reposo — y un instrumento que tiembla cuando todo va
   * bien está mintiendo sobre la calma.
   */
  private agujas: number[] = [];
  private carta = { desviacion: 0, velocidad: 0 };
  /**
   * Si la carta de rumbo ya sabe adónde mira.
   *
   * La primera imagen de un vuelo se planta: sin esto la carta arrancaba en el
   * norte y se venía al rumbo de la pista girando, que es un giro que el avión
   * no ha hecho. Un instrumento se **enciende** marcando lo que hay, y a
   * partir de ahí ya se mueve como se mueve.
   */
  private cartaPuesta = false;
  private bugDeRumbo = 0;
  /**
   * Cuánto llevan encendidos los avisos.
   *
   * Hace falta guardarlo porque la regla no es «está o no está»: una alerta
   * **recién nacida** parpadea un segundo sí y otro no durante cinco segundos,
   * y después se queda fija mientras la condición dure. Lo primero llama la
   * atención; lo segundo deja leer. Un aviso que parpadea sin parar acaba
   * siendo parte del decorado, que es la peor forma de fallar de un aviso.
   */
  private readonly edades = new Map<string, number>();
  /** La línea que lee un lector de pantalla, y cuándo se dijo la última vez. */
  private lectura: HTMLElement | null = null;
  private desdeLaLectura = 0;
  /** Las glosas del FMA, fuera del dibujo, una por columna. Ver `glosasDelFma`. */
  private glosas: readonly (HTMLElement | null)[] = [];

  /**
   * **Las piezas que se mueven, buscadas una vez por dibujo y no en cada
   * imagen.**
   *
   * Cada fotograma se buscaban cuarenta piezas por selector en un árbol de
   * setecientos elementos, y las que este avión no lleva —la carta en una
   * avioneta, el depósito de barra en un reloj— recorrían el árbol entero para
   * no encontrar nada. Con la CPU de un teléfono barato era un milisegundo por
   * imagen en buscar lo que no cambia de sitio. Se vacía en `bind`, que es
   * cuando el dibujo es otro.
   */
  private readonly piezas = new Map<string, Element | null>();
  private readonly listas = new Map<string, readonly Element[]>();
  /**
   * Cuánto hace que se escribieron las cifras de apoyo. Ver `CIFRAS_POR_SEGUNDO`.
   */
  private desdeLasCifras = Infinity;
  /** Lo que lleva dibujado el radar, para no rehacerlo si no cambia. */
  private ecos = "";
  /** Las zonas que hay puestas en la carta, para no rehacerlas si no cambian. */
  private zonasPintadas = "";
  /** Y el relieve, por lo mismo. Ver `relieveEnLaCarta`. */
  private relieve: readonly unknown[] | null = null;

  /**
   * **Si el cuadro se ve ahora mismo**: ni recogido ni detrás de la vista de
   * cabina. Lo pone el HUD antes de cada dibujo. Hace falta para saber que un
   * símbolo **ha salido en la pantalla** —el primer arco, el primer T/D—, que
   * es cuando la instructora lo presenta: dibujado detrás de un cuadro
   * recogido no ha salido en ninguna parte. Ver `seVe`.
   */
  aLaVista = true;

  /**
   * **Y de qué pantalla**, cuando en el teléfono se pone una sola en grande:
   * el dibujo se recorta a ella y lo demás no sale, aunque se pinte. `null`,
   * el cuadro entero. Lo pone el HUD; ver `ponerGrande`.
   */
  soloLaPantalla: "actitud" | "rumbo" | "motor" | null = null;

  /**
   * El dibujo entero. Se llama al montar el HUD y al cambiar de aeronave.
   *
   * ## **El cuadro no cambia entre peldaños: crece**
   *
   * Es la apuesta central del diseño de cabinas y la última que quedaba por
   * aplicar. Mismas posiciones, mismos colores, mismos movimientos en los
   * cuatro; lo que aparece es **lenguaje**. Un niño que sube de peldaño
   * reconoce su cabina al instante y descubre que siempre estuvo diciéndole
   * más de lo que él podía oír.
   *
   * Antes el cuadro aparecía de golpe en el peldaño de arriba y abajo no había
   * nada, así que quien empezaba a los cuatro años volaba sin instrumentos y a
   * los catorce se encontraba seis de golpe. Ahora en el primero hay cintas con
   * sus bandas de color, una rosa con su flecha y una aguja de motor en el
   * verde — sin una sola cifra, porque no se lee— y de ahí para arriba se van
   * encendiendo los números, las escalas, los rótulos y los objetivos.
   *
   * Y el mecanismo es el que tiene que ser: **un solo dibujo**, con cada pieza
   * marcada con el peldaño desde el que se ve. Nadie dibuja cuatro cuadros.
   * Ver `data-desde` y las reglas de `.tablero[data-peldano]` en la hoja.
   */
  markup(a: AircraftConfig, peldano = 4): string {
    const c = cuadroDe(a);
    const familia = familiaDe(a);
    this.seisPack.ponerCuadro(c);
    const dentro =
      familia === "esferas"
        ? this.deEsferas(a, c)
        : familia === "cristal"
          ? this.deCristal(a, c)
          : familia === "helicoptero"
            ? this.deHelicoptero(a, c)
            : this.deLinea(a, c);
    const escalon = Math.max(1, Math.min(4, peldano));
    const corte = corteDeArriba(familia, escalon);
    this.corte = corte;
    this.proporcion = ANCHO_DEL_CUADRO / (ALTO_DEL_CUADRO - corte);
    return `
      <!--
        **El dibujo, para un lector de pantalla, es ruido.**

        Un cuadro de mandos completo son cuatrocientos rótulos, y casi todos
        son cifras de escala que no dicen nada sueltas: leerlos en voz alta no
        es accesibilidad, es un muro. Lo que hace falta es lo que un piloto
        cantaría —velocidad, altitud y rumbo—, y eso va debajo, en una línea
        que se relee sola de tanto en tanto. La versión anterior tampoco lo
        daba: rotulaba las seis esferas y no decía ni un número.
      -->
      <p class="tablero__lectura" data-hud="lectura" aria-live="polite"></p>
      <svg class="tablero" data-hud="tablero" data-familia="${familia}"
           data-peldano="${escalon}"
           data-visera="${corte > 0 ? "fina" : "mcp"}"
           viewBox="0 ${corte} ${ANCHO_DEL_CUADRO} ${ALTO_DEL_CUADRO - corte}"
           preserveAspectRatio="xMidYMid meet"
           aria-hidden="true" focusable="false">
        ${this.mueble(a, familia, corte)}
        ${dentro}
        ${
          /*
           * Con la visera fina, su sombra cae **encima** de los instrumentos,
           * que empiezan justo debajo: sin hueco para ella, se pinta la
           * última, tenue y corta, y no recoge toques.
           */
          corte > 0
            ? `<rect y="${BANDA.y}" width="${ANCHO_DEL_CUADRO}" height="12"
                     class="tablero__sombra tablero__sombra--encima" />`
            : ""
        }
      </svg>
      ${familia === "linea" && escalon === 3 ? glosasDelFma() : ""}
    `;
  }

  /**
   * La fascia, la visera y su sombra: el cuadro como **objeto físico**.
   *
   * «Nada flota sobre una losa negra». Un cuadro de mandos de verdad vive
   * debajo de un alero que le da sombra, y sin ese alero los instrumentos
   * parecen pegatinas. Cuesta cuatro rectángulos y cambia la cabina entera.
   */
  private mueble(a: AircraftConfig, familia: Familia, corte: number): string {
    const visera =
      corte > 0
        ? `<rect y="${corte}" width="${ANCHO_DEL_CUADRO}" height="${VISERA_FINA}" class="tablero__visera" />`
        : `<rect y="${VISERA}" width="${ANCHO_DEL_CUADRO}" height="24" class="tablero__sombra" />
      <rect width="${ANCHO_DEL_CUADRO}" height="${VISERA}" class="tablero__visera" />`;
    return `
      <defs>
        <linearGradient id="cabina-sombra" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000" stop-opacity="0.75" />
          <stop offset="1" stop-color="#000" stop-opacity="0" />
        </linearGradient>
      </defs>
      <rect y="${corte}" width="${ANCHO_DEL_CUADRO}" height="${ALTO_DEL_CUADRO - corte}" class="tablero__fascia" />
      ${visera}
      <!--
        La visera, con su MCP y sus luces de aviso, marcada como una caja más:
        con una pantalla puesta en grande en el teléfono no se ve, y no se
        dibuja. Ver data-caja en Hud.ponerGrande.
      -->
      <g data-caja="visera">
      ${familia === "linea" ? this.mcp(["SPD", "HDG", "ALT"]) : familia === "cristal" ? this.mcp(["ALT"]) : ""}
      ${
        /*
         * Y en la punta derecha, la ventanilla CRS del VOR con su rueda,
         * desde el peldaño de la radio: donde va la COURSE en el MCP de un
         * Boeing. Las de pistón no llevan MCP: su curso va en el direccional.
         */
        familia !== "esferas" ? crsEnLaViseraSvg(ANCHO_DEL_CUADRO - MARGEN - ANCHO_DEL_CRS, BANDA.y) : ""
      }
      ${
        /*
         * **El helicóptero, solo la de altitud**, y solo si la lleva. Las
         * ventanillas de la visera de un H215 son las de su piloto automático
         * de cuatro ejes, y aquí no lleva automático: SPD y HDG serían dos
         * mandos que no hacen nada, que es enseñar una mentira. La de altitud
         * sí hace: pone la raya en la cinta y suena el avisador al irse de
         * ella. Ver `flight/altitud-seleccionada.ts`.
         */
        familia === "helicoptero" && llevaVentanillaDeAltitud(a) ? this.mcp(["ALT"]) : ""
      }
      ${this.panelDeAvisos(corte, esDeChorro(a))}
      </g>
      ${
        // El helicóptero lleva la placa con el nombre bajo la pantalla de vuelo, y
        // en el centro las luces del tren. Ver `deHelicoptero`.
        familia === "helicoptero"
          ? ""
          : `<text x="${ANCHO_DEL_CUADRO / 2}" y="${ALTO_DEL_CUADRO - 10}"
            ${MARCA_ROTULO} class="tablero__placa" text-anchor="middle">${a.name.toUpperCase()}</text>`
      }
      ${placaDeMatricula(matriculaDe(a.id).matricula)}
      ${radioDeHablar()}
      ${transpondedor()}
    `;
  }

  /**
   * El panel de avisos, en la visera y a la izquierda.
   *
   * **En la visera y no entre los instrumentos**, que es donde va en una
   * cabina de verdad: un aviso tiene que estar donde se ve sin buscarlo, y
   * entre los instrumentos se busca. Y a la izquierda porque la derecha ya es
   * del MCP en los reactores; que los dos no se estorben es lo que permite que
   * el mismo sitio valga para las tres familias.
   *
   * Las piezas se dejan puestas y apagadas —`Tablero.avisos` solo cambia
   * clases—, por lo mismo que el resto del cuadro: rehacer el marcado sesenta
   * veces por segundo cuesta fotogramas y esto tiene que costar cero cuando no
   * pasa nada, que es casi siempre.
   *
   * La palabra que lleva encima la decide el peldaño, con las reglas de
   * `data-desde` que ya usa todo lo demás: en el primero solo el color, desde
   * el segundo la palabra de casa, y desde el cuarto la de cabina en inglés
   * aeronáutico. Ver `escalera.ts`.
   */
  /**
   * Qué dibujo lleva cada luz.
   *
   * Vive aquí y no en `avisos-de-cabina.ts` porque aquello es la regla —qué
   * luces hay, en qué orden y de qué grado— y esto es cómo se pinta. Y se
   * reusan los dibujos que ya existen: el del terreno, el del ala, el del
   * tren, el de la frustrada y el del freno son **los mismos** que salen en
   * la tarjeta grande, y que sean los mismos es media lección — quien
   * aprendió el dibujo en la tarjeta lo reconoce en la luz.
   */
  private panelDeAvisos(corte: number, chorro = false): string {
    const ancho = ANCHO_DE_LUZ;
    const alto = ALTO_DE_LUZ;
    /*
     * **Y apagadas, en su primer hueco y no en lo alto del dibujo.**
     *
     * Escondidas se quedaban en `translate(8 8)`, que con la visera fina —la
     * de las avionetas, que recorta el dibujo por arriba— cae **fuera de la
     * caja**: TERRAIN, STALL y CABIN ALT, con su caja puesta aunque no se
     * vean, se salían del cuadro y el banco lo contaba. No se veía nada, pero
     * una pieza fuera de su caja es una pieza que mañana se ve donde no toca.
     * Donde esperan es donde se encienden. Ver `huecosDeAviso`.
     */
    const reposo = huecosDeAviso(["reposo"], corte)[0] ?? { x: 8, y: 8 };
    return LUCES.map((l) => {
      return `
        <g class="aviso-luz" data-luz="${l.id}" data-grado="${l.grado}" data-explica="avisos"
           transform="translate(${reposo.x} ${reposo.y})" visibility="hidden">
          <rect width="${ancho}" height="${alto}" rx="3" class="aviso-luz__caja" />
          <!--
            Y aquí NO va MARCA_ROTULO, que es la marca de rótulo que usa el
            resto del cuadro: esa constante ya escribe data-desde="2", así que
            poner otro detrás dejaba el atributo repetido y ganaba el primero
            — las dos palabras salían a la vez en el peldaño de las cifras.
            Estas dos son la excepción de la escalera: una sustituye a la
            otra en vez de sumarse.
          -->
          <!--
            **Y el dibujo, que va en los cuatro peldaños.**

            Sin él, en el primero la luz era un rectángulo de color y nada
            más. Se preguntó con una foto delante: «¿qué significa la banda
            roja?». Y no significaba nada, porque no había con qué saberlo —
            un color solo no es un canal, es un color. La escalera lo tiene
            escrito desde el principio: el dibujo en los cuatro, la palabra
            desde el segundo. Ver flight/escalera.ts.

            Dos copias, como las dos palabras: en el peldaño del dibujo va en
            medio, porque es lo único que hay; desde el segundo se corre a la
            izquierda y le deja el sitio a la palabra.
          -->
          <g data-hasta="1" class="aviso-luz__dibujo">${
            l.id === "tren"
              ? tresPatas(ancho, alto)
              : dibujoEn(dibujoDeLuz(l.id, chorro), ancho / 2 - 9, 1, 18)
          }</g>
          <g data-desde="2">${dibujoEn(dibujoDeLuz(l.id, chorro), 3, 3, 14)}</g>
          <text x="${(ancho + 17) / 2}" y="${alto - 6}" data-desde="4"
                class="aviso-luz__palabra" text-anchor="middle">${l.cabina}</text>
          <text x="${(ancho + 17) / 2}" y="${alto - 6}" data-desde="2" data-hasta="3"
                class="aviso-luz__palabra aviso-luz__palabra--casa"
                text-anchor="middle">${t(l.clave as TranslationKey)}</text>
        </g>`;
    }).join("");
  }

  /**
   * Enciende y apaga las luces del panel.
   *
   * Se le da el estado entero y él decide: quien llama no tiene que saber qué
   * luces hay ni en qué orden van. Ver `flight/avisos-de-cabina.ts`.
   */
  ponerLucesDeAviso(raiz: Element, estado: EstadoDeAvisos): void {
    /*
     * **Y se colocan al encenderlas, no al dibujarlas.**
     *
     * Cada luz tenía su sitio fijo en una columna de ocho, y ocho por
     * veintitrés píxeles son ciento ochenta y cuatro: la visera mide sesenta
     * y cuatro. O sea que **de la tercera en adelante el aviso salía por
     * debajo de la banda negra**, encima de los instrumentos. Contado
     * jugando: «el aviso rojo se pone por debajo de la banda negra».
     *
     * Lo que se dibuja ahora es solo lo que está encendido, apretado contra
     * la esquina de arriba a la izquierda en cuatro huecos —dos columnas por
     * dos filas— que sí caben en la visera y que quedan lejos del MCP, que
     * empieza en la 490. `encendidas` las devuelve por gravedad, así que si
     * alguna vez hubiera más de cuatro a la vez, las que se ven son las que
     * hay que ver.
     */
    const donde = new Map(
      huecosDeAviso(
        encendidas(estado).map((l) => l.id),
        this.corte,
      ).map((h) => [h.id, h]),
    );
    for (const l of LUCES) {
      const sel = `[data-luz="${l.id}"]`;
      const g = raiz === this.raiz ? this.pieza(sel) : raiz.querySelector(sel);
      if (!g) continue;
      const hueco = donde.get(l.id);
      poner(g, "visibility", hueco ? "visible" : "hidden");
      if (!hueco) continue;
      poner(g, "transform", `translate(${hueco.x} ${hueco.y})`);
    }
  }

  /**
   * El MCP de la visera: las tres ventanillas donde un Boeing guarda lo que le
   * has pedido —velocidad, rumbo y altitud—. Es la firma visual de una cabina
   * de línea, y aquí además es coherente: lo que se quiere va siempre en
   * magenta, en los seis aviones.
   *
   * **Y el turbohélice, su ventanilla de altitud**, en el mismo sitio: un
   * avión de pasaje de turbina lleva preselector de altitud en la visera
   * aunque no lleve un MCP entero. Lo que no lleva, no se le pinta.
   *
   * La de altitud es **la de verdad**: lo que se le ha pedido al automático,
   * no la altura de ahora redondeada, que es lo que enseñaba antes y no es lo
   * que dice ninguna ventanilla de ningún avión. Y se gira: con la rueda de
   * al lado —los dos botones, bajar y subir—, con la rueda del ratón encima
   * y con la T y la Y. Ver `flight/altitud-seleccionada.ts`.
   */
  private mcp(rotulos: readonly string[]): string {
    const primera = 690 - (rotulos.length - 1) * 100;
    return rotulos
      .map((r, i) => {
        const x = primera + i * 100;
        const alt = r === "ALT";
        return `
          <g class="tablero__mcp" ${MARCA_CON_SU_APARATO} ${alt ? 'data-mcp-alt=""' : ""}>
            <rect x="${x}" y="12" width="84" height="40" rx="3" />
            <!--
              Y el rótulo con la ventanilla, desde el mismo peldaño: tres
              cifras magenta sin decir de qué son no son tres objetivos, son
              tres números. La ventanilla y su nombre son la misma cosa.
            -->
            <text x="${x + 42}" y="24" ${MARCA_CON_SU_APARATO} class="cr__rotulo"
                  text-anchor="middle">${r}</text>
            <text data-mcp="${r.toLowerCase()}" x="${x + 42}" y="45"
                  class="cr__objetivo" text-anchor="middle">---</text>
          </g>${alt ? this.ruedaDeAltitud(x + 92) : ""}`;
      })
      .join("");
  }

  /**
   * **La rueda de la ventanilla de altitud**: dos teclas, bajar y subir, al
   * lado de la ventanilla. Cada toque, un millar; y arrastrando el dedo hacia
   * arriba o hacia abajo, uno por cada trecho, que es como se gira una rueda.
   *
   * El sitio del dedo es **más grande que la tecla**: todo el alto de la
   * visera y la sombra de debajo, que no tapan nada. En un teléfono el cuadro
   * va a un tercio de su tamaño, y una tecla de veinte píxeles pintada es una
   * de siete en la pantalla; el dedo necesita la zona entera.
   */
  private ruedaDeAltitud(x: number): string {
    const tecla = (sube: boolean) => {
      // Una al lado de la otra, bajar y subir: en la visera cabe más ancho
      // que alto, y el dedo necesita sitio más que el ojo.
      const x0 = sube ? x + 122 : x;
      const cx = x0 + 60;
      const punta = sube ? `M${cx} 22 l9 14 l-18 0 Z` : `M${cx} 42 l9 -14 l-18 0 Z`;
      return `
        <g class="tablero__rueda" data-mcp-rueda="${sube ? 1 : -1}">
          <rect class="tablero__rueda-dedo" x="${x0}" y="0" width="120" height="${BANDA.y}" />
          <rect x="${x0 + 8}" y="12" width="104" height="40" rx="4" />
          <path d="${punta}" />
        </g>`;
    };
    return `<g ${MARCA_CON_SU_APARATO}>${tecla(false)}${tecla(true)}</g>`;
  }

  /** Familia de esferas: seis relojes, columna de motor y placa a la izquierda. */
  private deEsferas(a: AircraftConfig, c: Cuadro): string {
    const motor = cajaDe("esferas", "motor");
    const placa = cajaDe("esferas", "placa");
    return `
      <g data-caja="seispack">${SixPack.grupo(c)}</g>
      <g data-caja="motor" transform="translate(${motor.x} ${BANDA.y})">
        ${
          // El helicóptero de agujas lleva aquí los relojes del motor y del rotor.
          c.relojesDelRotor
            ? columnaDelRotor(motor.ancho, BANDA.alto, c)
            : columnaDeMotor(motor.ancho, BANDA.alto, c)
        }
      </g>
      <g data-caja="placa" transform="translate(${placa.x} ${BANDA.y})">
        <!--
          **La placa lleva el avión en los cuatro peldaños.**

          La chapa con el nombre es letra, así que empieza en el tercer
          peldaño, y en los dos de los pequeños el tercio izquierdo del cuadro
          se quedaba vacío: primero enmarcado y sin nada escrito, que parecía
          un instrumento roto, y después sin marco, que dejaba las esferas y el
          motor corridos a la derecha de un cuadro medio negro. Dicho con una
          captura de Guyrami: «textos descentrados». No eran los textos: era
          el hueco.

          Así que la placa lleva el retrato del avión que se vuela, que es un
          dibujo y no una letra, en el mismo sitio en los cuatro peldaños y en
          medio del alto, a la altura de la raya entre las dos filas de
          esferas. Desde el tercero se le suma encima el nombre —el cuadro no
          se recoloca entre peldaños: crece— y el marco va siempre, porque ya
          nunca enmarca un sitio vacío.
        -->
        <rect data-fondo="placa" width="${placa.ancho}" height="${BANDA.alto}" rx="4" class="tablero__hueco" />
        ${this.retrato(a, placa.ancho)}
        ${this.fotoDeLaHistoria(placa.ancho)}
        ${this.chapa(a, placa.ancho)}
        <text data-cristal="gs" x="${placa.ancho / 2}" y="${BANDA.alto - 74}"
              ${MARCA_ROTULO} class="cr__aux" text-anchor="middle"></text>
        <!--
          Y en tierra, la GS de rodar con su dibujo, su barra y su marca, en
          el sitio de la pequeña, entre el retrato y las luces del tren. Una
          avioneta de esta clase no lleva pantalla de navegación: la que se
          lee rodando es la del GPS. Ver rodajeEnTierra en cristal.ts.
        -->
        ${rodajeEnTierra(14, BANDA.alto - 92, placa.ancho - 28)}
        ${lucesDeTren(
          (placa.ancho - patasDe(a) * 22 + 6) / 2,
          BANDA.alto - 48,
          patasDe(a),
        )}
      </g>
    `;
  }

  /**
   * La chapa del fabricante, con el nombre y la silueta del avión.
   *
   * Ocupa el hueco de la izquierda, que en una avioneta de verdad es donde van
   * los papeles y la placa de matrícula, y hace dos cosas: le da al cuadro una
   * simetría que no tenía y **enseña a reconocer tipos**, que es lo anterior a
   * saber leer un instrumento. A los cuatro años eso es la mitad de la gracia
   * de un juego de aviones.
   */
  private chapa(a: AircraftConfig, ancho: number): string {
    const partes = a.name.toUpperCase().split(" ");
    const arriba = partes.slice(0, 2).join(" ");
    const abajo = partes.slice(2).join(" ");
    return `
      <text x="${ancho / 2}" y="46" ${MARCA_ROTULO} class="tablero__chapa" text-anchor="middle">${arriba}</text>
      <text x="${ancho / 2}" y="76" ${MARCA_ROTULO} class="tablero__chapa tablero__chapa--nombre"
            text-anchor="middle">${abajo}</text>
      <line x1="${ancho * 0.2}" y1="94" x2="${ancho * 0.8}" y2="94" ${MARCA_ROTULO} class="tablero__filete" />
    `;
  }

  /**
   * El retrato del avión, en la placa: el mismo del hangar.
   *
   * Es el avión que se vuela, fotografiado por el propio juego con su pintura
   * —ver `retratos.ts`—, así que quien lo eligió en el hangar lo reconoce en
   * el cuadro sin leer su nombre. Va entre el filete de la chapa y la
   * velocidad sobre el suelo, centrado en el alto de la banda, y no se mueve
   * nunca: se pinta una vez y no le cuesta nada a ningún fotograma.
   *
   * Si la imagen no llega, la placa se queda con su marco, que es lo que
   * había.
   *
   * **Y se toca**: abre la tarjeta del avión, en 3D y en vivo. Enrique, de
   * este mismo retrato: «no quedó mal, pero podría llevar datos técnicos y
   * detalles que lo hagan interesante». La placa de la matrícula la abre
   * también, que es la que llevan las tres familias. Ver
   * `ui/tarjeta-del-avion.ts`.
   */
  private retrato(a: AircraftConfig, ancho: number): string {
    const lado = 4;
    const w = ancho - lado * 2;
    const h = (w * TAMANO_DE_RETRATO.alto) / TAMANO_DE_RETRATO.ancho;
    /*
     * **El que no tiene retrato todavía**, el UH-1H en desarrollo, lleva su
     * silueta: con la dirección de un retrato que no existe, el navegador
     * pintaba el icono de imagen rota en medio del cuadro.
     */
    if (!tieneRetrato(a.id))
      return a.helicoptero
        ? `<g class="tablero__silueta">${helicopteroDePerfil(ancho / 2, BANDA.alto / 2, w * 0.36, formaDe(a.helicoptero))}</g>`
        : "";
    return `<image href="${retratoDe(a.id)}" x="${lado}" y="${BANDA.alto / 2 - h / 2}"
      width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"
      class="tablero__retrato" data-tarjeta-avion="" />`;
  }

  /**
   * **La ilustración de la historia, en el sitio del retrato.**
   *
   * Mientras Jazlyn —o la instructora, en la avioneta— cuenta la historia de
   * lo que se ve por la ventanilla, la placa enseña el dibujo de eso mismo en
   * vez del avión, y al acabar vuelve el avión: «en los aviones pequeños, en
   * el recuadro del dibujo del avión, alternando con el avión en 3D». Ocupa
   * la caja del retrato, ni un píxel más, así que no tapa la chapa, la GS de
   * rodar ni las luces del tren.
   *
   * Nace vacía y transparente; la pone `VentanaDeHistoria`, que también la
   * encuadra: la caja es de 5:3 y las ilustraciones de 4:3, así que el `<svg>`
   * de dentro recorta lo que sobra de alto por donde dice el foco de cada una
   * —ver `encuadrarEnLaPlaca`—. Y no recoge el dedo: tocar la placa con la
   * ilustración puesta abre la tarjeta del avión igual que con el retrato.
   */
  private fotoDeLaHistoria(ancho: number): string {
    const lado = 4;
    const w = ancho - lado * 2;
    const h = (w * TAMANO_DE_RETRATO.alto) / TAMANO_DE_RETRATO.ancho;
    const y = BANDA.alto / 2 - h / 2;
    return `
      <g class="tablero__historia" data-historia="placa" aria-hidden="true">
        <svg data-historia="ventana" x="${lado}" y="${y}" width="${w}" height="${h}" overflow="hidden">
          <image data-historia="foto" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" />
        </svg>
        <rect data-historia="marco" class="tablero__historia-marco" x="${lado}" y="${y}" width="${w}" height="${h}" />
      </g>`;
  }

  /** Familia de cristal: horizonte a la izquierda, mapa con motor a la derecha. */
  private deCristal(a: AircraftConfig, c: Cuadro): string {
    const pfd = cajaDe("cristal", "pfd");
    const mfd = cajaDe("cristal", "mfd");
    const franja = 128;
    return `
      <g data-caja="pfd" transform="translate(${pfd.x} ${BANDA.y})">
        ${pantallaDeActitud(pfd.ancho, BANDA.alto, c, { rosa: true, mach: false, helicoptero: !!a.helicoptero })}
      </g>
      <g data-caja="mfd" transform="translate(${mfd.x} ${BANDA.y})">
        <rect width="${mfd.ancho}" height="${BANDA.alto}" rx="6" class="tablero__pantalla" />
        <g transform="translate(${franja + 8} 0)">
          ${pantallaDeNavegacion(mfd.ancho - franja - 8, BANDA.alto, !!a.helicoptero)}
        </g>
        ${franjaDeMotor(franja, BANDA.alto, c, a)}
      </g>
    `;
  }

  /** Familia de línea: actitud, navegación y motores, en ese orden de barrido. */
  private deLinea(a: AircraftConfig, c: Cuadro): string {
    const pfd = cajaDe("linea", "pfd");
    const nd = cajaDe("linea", "nd");
    const eicas = cajaDe("linea", "eicas");
    return `
      <g data-caja="pfd" transform="translate(${pfd.x} ${BANDA.y})">
        ${pantallaDeActitud(pfd.ancho, BANDA.alto, c, { rosa: false, mach: true, fma: true, helicoptero: !!a.helicoptero })}
      </g>
      <g data-caja="nd" transform="translate(${nd.x} ${BANDA.y})">
        ${pantallaDeNavegacion(nd.ancho, BANDA.alto, !!a.helicoptero)}
      </g>
      <g data-caja="eicas" transform="translate(${eicas.x} ${BANDA.y})">
        ${pantallaDeMotores(eicas.ancho, BANDA.alto, c, a)}
      </g>
    `;
  }

  /**
   * **Familia del helicóptero**: la retícula de la de línea, y lo que cambia
   * es lo de dentro. La pantalla de vuelo sin FMA —no hay automático del que
   * decir qué hace— y con el helipuerto en la cinta y la radioaltura en
   * grande; la de navegación con el helicóptero en medio; y en el sitio de
   * los motores, la VMS. Debajo de las pantallas, la placa con el nombre y las
   * tres luces del tren, que el del Super Puma se recoge.
   */
  private deHelicoptero(a: AircraftConfig, c: Cuadro): string {
    const pfd = cajaDe("helicoptero", "pfd");
    const nd = cajaDe("helicoptero", "nd");
    const vms = cajaDe("helicoptero", "vms");
    const patas = patasDe(a);
    const abajo = BANDA.y + BANDA.alto;
    /*
     * La placa, a la derecha de la de la matrícula y bajo la pantalla de
     * vuelo, con el nombre desde el peldaño de las letras: sin él no se pinta
     * el marco, que un marco vacío parece un instrumento roto.
     */
    const placa = { x: pfd.x + 136, ancho: pfd.ancho - 146 };
    return `
      <g data-caja="pfd" transform="translate(${pfd.x} ${BANDA.y})">
        ${pantallaDeActitud(pfd.ancho, BANDA.alto, c, { rosa: false, mach: false, helicoptero: true })}
      </g>
      <g data-caja="nd" transform="translate(${nd.x} ${BANDA.y})">
        ${pantallaDeNavegacion(nd.ancho, BANDA.alto, true)}
      </g>
      <g data-caja="vms" transform="translate(${vms.x} ${BANDA.y})">
        ${pantallaVms(vms.ancho, BANDA.alto, a)}
      </g>
      <g ${MARCA_ROTULO}>
        <rect x="${placa.x}" y="${abajo + 6}" width="${placa.ancho}" height="26" rx="3" class="tablero__chapa-heli" />
        <text x="${placa.x + placa.ancho / 2}" y="${abajo + 24}" class="tablero__placa" text-anchor="middle">${a.name.toUpperCase()}</text>
      </g>
      ${lucesDeTren(nd.x + nd.ancho / 2 - (patas * 30 - 8) / 2, abajo + 7, patas)}
    `;
  }

  bind(raiz: HTMLElement, a: AircraftConfig): void {
    this.raiz = raiz.querySelector<SVGElement>('[data-hud="tablero"]');
    this.lectura = raiz.querySelector<HTMLElement>('[data-hud="lectura"]');
    this.glosas = COLUMNAS_DEL_FMA.map((col) =>
      raiz.querySelector<HTMLElement>(`[data-hud="fma-glosas"] [data-fma-glosa="${col}"]`),
    );
    this.familia = familiaDe(a);
    this.avion = a;
    this.cuadro = cuadroDe(a);
    this.agujas = Array.from({ length: a.motores }, () => 0);
    this.carta = { desviacion: 0, velocidad: 0 };
    this.cartaPuesta = false;
    this.piezas.clear();
    this.listas.clear();
    this.desdeLasCifras = Infinity;
    this.ecos = "";
    this.relieve = null;
    this.vmsFli = [];
    this.relojes = null;
    this.bandasDelRotor = a.helicoptero ? bandasDelRotor(a.helicoptero) : null;
    if (this.familia === "esferas") this.seisPack.bind(raiz);
  }

  /**
   * La primera pieza del dibujo con ese selector, o `null` si no la lleva.
   *
   * El «no la lleva» también se guarda, que es lo que más ahorra: buscar lo
   * que no está es recorrer el árbol entero. Y si la guardada ya no está en la
   * página —un repintado que no pasó por `bind`—, se vuelve a buscar.
   */
  private pieza<T extends Element = SVGElement>(sel: string): T | null {
    let el = this.piezas.get(sel);
    if (el === undefined || (el !== null && !el.isConnected)) {
      el = this.raiz?.querySelector(sel) ?? null;
      this.piezas.set(sel, el);
    }
    return el as T | null;
  }

  /** Todas las piezas con ese selector, con la misma regla que `pieza`. */
  private todas<T extends Element = SVGElement>(sel: string): readonly T[] {
    let lista = this.listas.get(sel);
    if (!lista || lista.some((el) => !el.isConnected)) {
      lista = this.raiz ? [...this.raiz.querySelectorAll(sel)] : [];
      this.listas.set(sel, lista);
    }
    return lista as readonly T[];
  }

  get presente(): boolean {
    return this.raiz !== null;
  }

  /**
   * **Esta pieza con explicación acaba de verse.** Se apunta en el registro
   * de explicaciones, que lleva la cuenta de lo que falta presentar; ver
   * `apareceEnPantalla` en `explicaciones.ts`. Cuesta una comparación por
   * fotograma cuando ya está apuntada.
   */
  private seVe(id: string): void {
    if (this.aLaVista) apareceEnPantalla(id);
  }

  /**
   * **Y esta pieza, de las que nombra la instructora, se ve ahora**: el
   * rombo, la marca rosa, la raya de la altura… Solo con el cuadro a la vista
   * y, en el teléfono con una pantalla en grande, si es de esa. Ver
   * `flight/lo-que-se-nombra.ts`.
   */
  private seVePieza(p: Pieza): void {
    if (!this.aLaVista) return;
    const de = p === "carta" || p === "trafico" ? "rumbo" : "actitud";
    if (this.soloLaPantalla !== null && this.soloLaPantalla !== de) return;
    seVeEnPantalla(p);
  }

  update(d: DatosDelTablero, dt: number, dibujar = true): void {
    pasaElTiempoDelCuadro(dt);
    const raiz = this.raiz;
    const c = this.cuadro;
    if (!raiz || !c) return;
    /*
     * **Recogido y fuera de la vista, no se dibuja: solo se canta.** Son
     * seiscientos elementos de SVG moviéndose cada fotograma detrás de un
     * recorte, y en el teléfono —donde el cuadro nace recogido— era trabajo
     * tirado en el aparato que menos tiene. La línea del lector de pantalla
     * sigue: quien no ve la pantalla no ha recogido nada. Ver `Hud.update`.
     */
    if (!dibujar) {
      this.cantar(d, dt);
      return;
    }
    this.desdeLasCifras += dt;
    const cifras = this.desdeLasCifras >= 1 / CIFRAS_POR_SEGUNDO;
    if (cifras) this.desdeLasCifras = 0;

    if (this.familia === "esferas" && this.seisPack.present) {
      this.seisPack.update(
        d.estado,
        d.nudos,
        d.pies,
        d.fpm,
        d.alabeo,
        d.cabeceo,
        d.presion,
        d.declinacion ?? 0,
        // La marca de rumbo, al objetivo como la de los de cristal; ya en el sitio, ninguna. Ver `bugs`.
        ((): number | null => {
          const o = lejos(d.objetivo);
          return o ? (((o.rumbo * GRADOS + (d.declinacion ?? 0)) % 360) + 360) % 360 : null;
        })(),
        // Y lo que se ha ido el giróscopo: solo la rosa. Ver `flight/direccional.ts`.
        d.direccional ?? 0,
      );
    } else {
      this.cintas(d, dt, cifras);
    }
    this.motores(c, d, dt, cifras);
    if (this.familia === "helicoptero") this.vms(d.rotor ?? null, dt, cifras);
    if (c.relojesDelRotor) this.relojesDelRotor(c, d.relojes ?? null, dt, cifras);
    this.mandos(d, cifras);
    // Los avisos, en todas las familias: la avioneta también se cae.
    this.avisos(raiz, d, dt);
    if (cifras) this.texto("gs", `GS ${Math.round(d.sobreElSuelo)}`);
    this.rodaje(d.rodaje ?? null, cifras);
    if (cifras && this.familia === "linea" && this.avion) {
      /*
       * Las mismas dos cuentas que el EICAS de la cabina, de los mismos sitios:
       * la temperatura de la atmósfera tipo y la altura de la cabina de
       * `cabina-presurizada.ts`. Ver `aireYCabina` en `cristal.ts`.
       */
      const metros = d.pies / PIES;
      const oat = Math.round(temperaturaExterior(metros, d.aire));
      this.texto("oat", `${oat > 0 ? "+" : ""}${oat}°C`);
      const cabina = d.cabina ?? altitudDeCabina(metros, this.avion);
      this.texto("cabina", String(Math.round(cabina / 0.3048 / 50) * 50));
      // En rojo por encima de diez mil pies, como el EICAS de verdad.
      this.pieza('[data-cristal="cabina"]')?.classList.toggle(
        "cr__aire--limite",
        cabina > AVISO_DE_CABINA,
      );
    }
    // La presión, en cada imagen: la cambia una rueda que se gira a mano, y
    // la ventanilla tiene que contestar al dedo. Casi nunca cambia, así que
    // casi nunca se escribe.
    this.presion(d.presion);
    this.cantar(d, dt);
  }

  // ── Lo que se mueve ─────────────────────────────────────────────────

  private cintas(d: DatosDelTablero,
    dt: number,
    cifras: boolean,
  ): void {
    // En magnéticos, que es lo que marca una brújula y lo que va pintado en
    // la cabecera. Ver `declinacion`.
    const decl = d.declinacion ?? 0;
    const rumbo = (((d.estado.heading * GRADOS + decl) % 360) + 360) % 360;

    this.tira("ias", d.nudos);
    this.tira("alt", d.pies);

    /*
     * La carta de rumbo se pasa un par de grados al salir de un viraje, como
     * se pasa un giróscopo de verdad: tiene masa. Es de las cosas que hacen
     * que un instrumento parezca de verdad sin que nadie sepa decir por qué.
     *
     * Se persigue el rumbo por el camino corto para que no dé la vuelta entera
     * al cruzar el norte, que es donde esta clase de suavizado se delata.
     */
    if (!this.cartaPuesta) {
      this.carta = { desviacion: rumbo, velocidad: 0 };
      this.cartaPuesta = true;
    }
    const corto = ((rumbo - this.carta.desviacion + 540) % 360) - 180;
    this.carta = precesion(
      this.carta.desviacion,
      this.carta.velocidad,
      this.carta.desviacion + corto,
      dt,
    );
    const cartaDeg = ((this.carta.desviacion % 360) + 360) % 360;
    this.tira("hdg", cartaDeg);
    /*
     * **Todas las rosas, no la primera.** El de cristal lleva dos —la de
     * dentro del horizonte y la del mapa— y girando solo la primera, la del
     * mapa se quedaba con el norte arriba mientras la de la cabina giraba con
     * el avión: el mismo instrumento, quieto en una vista y vivo en la otra.
     */
    for (const rosa of this.todas('[data-cristal="rosa"]'))
      poner(rosa, "transform", `rotate(${n1(-cartaDeg)})`);

    // El horizonte, en cambio, va sin retardo: es el instrumento más directo
    // de la cabina y meterle inercia sería enseñar mal.
    const disco = this.pieza('[data-cristal="disco"]');
    if (disco) {
      const cx = Number(disco.dataset.cx);
      const cy = Number(disco.dataset.cy);
      const porGrado = Number(disco.dataset.porgrado);
      poner(
        disco,
        "transform",
        `rotate(${n1(-d.alabeo * GRADOS)} ${cx} ${cy}) translate(0 ${n1(cy + d.cabeceo * GRADOS * porGrado)})`,
      );
    }
    const resbala = this.pieza('[data-cristal="deslizamiento"]');
    if (resbala) {
      const ampl = Number(resbala.dataset.ampl) || 20;
      const cuanto = Math.max(-1, Math.min(1, d.estado.beta * 6)) * ampl * 0.4;
      poner(resbala, "transform", `translate(${n1(cuanto)} 0)`);
    }

    this.texto("ias", String(Math.round(d.nudos)));
    this.altitud(d.pies, d.fpm);
    this.seVePieza("altimetro");
    this.texto("hdg", pad3(Math.round(rumbo) % 360));
    this.texto("nd-rumbo", pad3(Math.round(rumbo) % 360));
    // Las de apoyo, a su ritmo: ver `CIFRAS_POR_SEGUNDO`.
    if (cifras) {
      if (d.mach !== null && d.mach >= 0.4) {
        this.texto("mach", `M ${d.mach.toFixed(2).slice(1)}`);
      } else {
        this.texto("mach", "");
      }
      this.texto("viento",
        d.viento
          ? `${pad3(Math.round(d.viento.desde))}/${Math.round(d.viento.nudos)}`
          : "",
      );
      this.texto("distancia",
        d.objetivo ? `${(d.objetivo.distancia / 1852).toFixed(1)} NM` : "",
      );
    }

    /*
     * El radioaltímetro, que aparece por debajo de dos mil quinientos pies y
     * desaparece por encima: mientras sobra altura no dice nada, y en cuanto
     * empieza a faltar es el único número que se mira.
     */
    const radio = this.pieza('[data-cristal="radio"]');
    if (radio) {
      const cerca = d.sobreElTerreno < DESDE_EL_RADIO;
      poner(radio, "visibility", cerca ? "visible" : "hidden");
      /*
       * Ámbar en los últimos doscientos pies, que en un avión es la final. En
       * el helicóptero no: ahí abajo es donde vuela y donde se posa, y una
       * cifra en ámbar todo el rato enseña a no hacer caso del ámbar.
       */
      radio.classList.toggle(
        "cr--bajito",
        this.familia !== "helicoptero" && d.sobreElTerreno < YA_ES_BAJO,
      );
      const cifra = this.pieza('[data-cristal="radio"] text');
      if (cifra && cerca)
        escribir(cifra, String(Math.max(0, Math.round(d.sobreElTerreno))));
    }

    /*
     * Y los mínimos puestos, «BARO» y su altitud: verdes, y ámbar al llegar a
     * ellos. Ver `minimos` en `ui/cristal.ts`.
     */
    const minimos = this.pieza('[data-cristal="minimos"]');
    if (minimos) {
      const m = d.minimos ?? null;
      poner(minimos, "visibility", m ? "visible" : "hidden");
      minimos.classList.toggle("cr--en-los-minimos", !!m?.enEllos);
      if (m) escribir(this.pieza('[data-cristal="minimos-cifra"]'), String(m.pies));
    }

    this.vsi(d.fpm);
    this.franjaDelRa(d.ra ?? null);
    this.senda(d.perfil ?? null);
    this.tendencias(d);
    this.bugs(d, dt, rumbo);

    // La ruta, en magenta, desde el avión hacia donde se va.
    const ruta = this.pieza('[data-cristal="ruta"] path');
    if (ruta) {
      // Y ya en el sitio, sin raya. Ver `lejos`.
      const objetivo = lejos(d.objetivo);
      if (!objetivo) poner(ruta, "d", "M0 0");
      else {
        // El objetivo viene en verdaderos: se pasa a magnéticos para
        // restarlo del rumbo, que ya lo está.
        const rel =
          ((objetivo.rumbo * GRADOS + decl - rumbo) * Math.PI) / 180;
        poner(
          ruta,
          "d",
          `M0 0 L${n1(Math.sin(rel) * 160)} ${n1(-Math.cos(rel) * 160)}`,
        );
      }
    }
  }

  /**
   * Los avisos, con la política de una cabina de verdad.
   *
   * Dos y nada más, que es el máximo que puede parpadear a la vez: la pérdida
   * —marco rojo alrededor del horizonte, que es donde mira quien ya está en
   * apuros— y la sobrevelocidad, en la caja de la velocidad. Ámbar quiere
   * decir «mirame»; rojo, «actuá ya». No significan ninguna otra cosa en todo
   * el juego, y ninguna otra cosa se pinta de esos colores.
   */
  private avisos(raiz: SVGElement, d: DatosDelTablero, dt: number): void {
    /*
     * Y con «Movimiento: reducido» puesto, el aviso **no parpadea: se enciende
     * y se queda**. Un parpadeo es exactamente la clase de movimiento que ese
     * ajuste existe para quitar, y lo que el aviso tiene que hacer —estar y
     * verse— no depende de que se mueva. Apagarlo del todo sí sería un fallo:
     * el ajuste reduce el movimiento, no la información.
     */
    const quieto = raiz.closest(".sin-movimiento") !== null;
    const enciende = (que: string, activo: boolean) =>
      activo && (quieto || parpadeo(this.edad(que, activo, dt)));

    poner(
      this.pieza('[data-cristal="perdida"]'),
      "visibility",
      enciende("perdida", d.perdida) ? "visible" : "hidden",
    );

    /*
     * Y la de nunca pasar, que sale de la ficha de **este** avión: ámbar cinco
     * nudos antes, rojo al llegar. Es el mismo número que pinta el arco rojo de
     * la esfera, y sale del mismo sitio para que no puedan discrepar.
     */
    const c = this.cuadro;
    const caja = this.pieza('[data-alerta="ias"]');
    if (!c || !caja) return;
    // Y el tope de lo que se lleve sacado, si es más bajo: con los flaps de
    // aterrizaje fuera, la cifra se enciende en su placa y no en la Vne.
    const vne = Math.min(c.velocidades.vne, d.topeKt ?? Infinity);
    const pasado = d.nudos >= vne;
    const cerca = d.nudos >= vne - AVISA_CINCO_ANTES;
    caja.classList.toggle("cr__caja--limite", enciende("exceso", pasado));
    caja.classList.toggle("cr__caja--precaucion", cerca && !pasado);
  }

  /** Cuánto lleva encendido un aviso. Se pone a cero en cuanto se apaga. */
  private edad(que: string, encendido: boolean, dt: number): number {
    if (!encendido) {
      this.edades.set(que, 0);
      return 0;
    }
    const edad = (this.edades.get(que) ?? 0) + dt;
    this.edades.set(que, edad);
    return edad;
  }

  /** Desplaza una tira para que el valor de ahora caiga en la línea de fe. */
  private tira(que: string, valor: number): void {
    const g = this.pieza(`[data-tira="${que}"]`);
    if (!g) return;
    const medio = Number(g.dataset.medio);
    const porUnidad = Number(g.dataset.porunidad);
    if (que === "hdg") {
      poner(g, "transform", `translate(${n1(medio - valor * porUnidad)} 0)`);
    } else {
      poner(g, "transform", `translate(0 ${n1(medio + valor * porUnidad)})`);
    }
    /*
     * Y la de altitud va grabada a trozos: si el avión se acerca al borde del
     * que hay, se graba otro centrado en él. Pasa cada muchos cientos de pies,
     * no en cada imagen. Ver `TROZO_DE_CINTA`.
     */
    const trozo = que === "alt" ? this.pieza('[data-trozo="alt"]') : null;
    if (trozo && hayQueMoverElTrozo(valor, Number(trozo.dataset.base), medio * 2)) {
      const base = Math.round(valor / 100) * 100;
      trozo.dataset.base = String(base);
      trozo.innerHTML = marcasDeAltitud(base, medio * 2);
    }
  }

  /**
   * La altitud: la caja con lo de delante y el tambor con los dos últimos
   * dígitos rodando. Que es como se lee un altímetro de verdad de un vistazo.
   */
  private altitud(pies: number, fpm: number): void {
    this.texto("alt", String(Math.floor(pies / 100)));
    const tambor = this.pieza('[data-tambor="alt"]');
    if (!tambor) return;
    const paso = Number(tambor.dataset.paso) || 26;
    const { centro, fraccion } = tamborDeAltitud(pies, fpm);
    poner(tambor, "transform", `translate(0 ${n1(fraccion * paso)})`);
    for (const t of this.todas('[data-tambor="alt"] [data-tambor-cifra]')) {
      const k = Number(t.dataset.tamborCifra) - 1; // -1 arriba, +1 abajo
      const valor = centro - k * 20;
      escribir(t, String(((valor % 100) + 100) % 100).padStart(2, "0"));
    }
  }

  /**
   * La ventanilla de presión del altímetro.
   *
   * Ámbar cuando no es la del sitio, y nada más: no hay aviso, ni sonido, ni
   * pantalla roja. Un altímetro mal puesto no se queja — sigue funcionando y
   * mintiendo, y eso es exactamente lo que hay que aprender. En este juego
   * las normas se muestran, no se imponen. Ver `flight/altimetro.ts`.
   */
  private presion(p: DatosDelTablero["presion"],
  ): void {
    const t = this.pieza('[data-cristal="qnh"]');
    if (!t) return;
    if (!p) {
      escribir(t, "");
      return;
    }
    escribir(t, `QNH ${Math.round(p.puesta)}`);
    t.classList.toggle("cr__qnh--mal", !bienPuesta(p.puesta, p.delSitio));
  }

  private vsi(fpm: number): void {
    const g = this.pieza('[data-cristal="vsi"]');
    if (!g) return;
    const ampl = Number(g.dataset.ampl);
    const max = Number(g.dataset.max);
    const f = Math.max(-1, Math.min(1, fpm / max));
    poner(g, "transform", `translate(0 ${n1(-f * ampl)})`);
  }

  /**
   * **La franja del RA**: se enciende con la maniobra y se apaga con ella. Las
   * piezas están puestas —ver `variometro` en `cristal.ts`— y aquí solo se
   * mueven. Ver `Franja` en `flight/tcas.ts`.
   */
  private franjaDelRa(f: Franja | null): void {
    const g = this.pieza('[data-cristal="vsi-ra"]');
    if (!g) return;
    poner(g, "visibility", f ? "visible" : "hidden");
    if (!f) return;
    const ampl = Number(g.dataset.ampl);
    const max = Number(g.dataset.max);
    const medio = Number(g.dataset.medio);
    const tramo = (el: SVGElement | HTMLElement | null, t: readonly [number, number] | null | undefined) => {
      if (!el) return;
      if (!t) {
        poner(el, "height", "0");
        return;
      }
      const [arriba, abajo] = franjaEnElVariometro(t, max, medio, ampl);
      poner(el, "y", n1(arriba));
      poner(el, "height", n1(Math.max(1, abajo - arriba)));
    };
    for (let i = 0; i < TRAMOS_ROJOS; i++)
      tramo(this.pieza(`[data-cristal="vsi-rojo-${i}"]`), f.rojo[i]);
    tramo(this.pieza('[data-cristal="vsi-verde"]'), f.verde);
  }

  /**
   * **La senda y la marca del ritmo.** El rombo dice dónde está la senda:
   * yendo alto queda por debajo de la raya, y se baja hasta que quede en el
   * medio. Pasado el último punto se queda en el borde, asomando, que es lo
   * que hace el de verdad. Ver `escalaDeLaSenda` en `cristal.ts`.
   */
  private senda(p: PerfilEnElCuadro | null): void {
    const g = this.pieza('[data-cristal="senda"]');
    if (g) {
      const puntos = p?.puntos ?? null;
      poner(g, "visibility", puntos === null ? "hidden" : "visible");
      if (puntos !== null) {
        this.seVe("senda");
        this.seVePieza("rombo");
        const rombo = this.pieza('[data-cristal="senda-rombo"]');
        const paso = Number(rombo?.dataset.paso) || 20;
        const k = Math.max(-PUNTOS_A_FONDO, Math.min(PUNTOS_A_FONDO, puntos));
        poner(rombo, "transform", `translate(0 ${n1(k * paso)})`);
        escribir(
          this.pieza('[data-cristal="senda-rotulo"]'),
          p?.modo === "bajada" ? "VDEV" : "G/S",
        );
      }
    }
    const v = this.pieza('[data-cristal="vsi-objetivo"]');
    if (v) {
      const fpm = p?.ritmoFpm ?? null;
      poner(v, "visibility", fpm === null ? "hidden" : "visible");
      if (fpm !== null) {
        this.seVePieza("ritmo");
        const ampl = Number(v.dataset.ampl);
        const max = Number(v.dataset.max);
        const f = Math.max(-1, Math.min(1, fpm / max));
        poner(v, "transform", `translate(0 ${n1(-f * ampl)})`);
      }
    }
  }

  /**
   * Los vectores de tendencia: dónde estarás dentro de seis segundos si no
   * tocas nada. Es la animación más valiosa del cuadro, porque lo que enseña
   * es anticipación — que es casi todo lo que es pilotar.
   */
  private tendencias(d: DatosDelTablero): void {
    const v = tendencia(this.aceleracion, QUIETA_LA_VELOCIDAD);
    const a = tendencia(d.fpm / 60, QUIETA_LA_ALTITUD / 60);
    this.barra("ias", v);
    this.barra("alt", a);
  }

  private barra(que: string, salto: number | null): void {
    const r = this.pieza(`[data-tendencia="${que}"]`);
    if (!r) return;
    if (salto === null) {
      poner(r, "height", "0");
      return;
    }
    const medio = Number(r.dataset.medio);
    const porUnidad = Number(r.dataset.porunidad);
    const largo = Math.min(Math.abs(salto) * porUnidad, medio - 6);
    poner(r, "y", n1(salto > 0 ? medio - largo : medio));
    poner(r, "height", n1(largo));
  }

  /** Lo que se persigue: los bugs viajan a su sitio, no aparecen en él. */
  private bugs(d: DatosDelTablero,
    dt: number,
    rumbo: number,
  ): void {
    const ponV = (que: string, kt: number) => {
      const g = this.pieza(`[data-bug="${que}"]`);
      if (!g) return;
      if (!Number.isFinite(kt) || kt <= 0) {
        poner(g, "visibility", "hidden");
        return;
      }
      poner(g, "visibility", "visible");
      poner(g, "transform", `translate(0 ${n1(-kt * POR_NUDO)})`);
    };
    ponV("v1", d.v1);
    ponV("vr", d.vr);
    ponV("vref", d.vref);

    /*
     * **Y la banda roja, que baja con lo que se saca.** En la cinta de un
     * avión de línea la franja de «más rápido no» no está quieta: con los
     * flaps o el tren fuera baja hasta su placa, y sube otra vez al
     * recogerlos. Mirándola se sabe cuánto se puede acelerar ahora mismo sin
     * haber leído la placa. Con nada fuera, se queda en la de siempre.
     */
    const tope = this.pieza('[data-tope="ias"]');
    const c = this.cuadro;
    if (tope && c) {
      const vne = c.velocidades.vne;
      const kt = Math.min(vne, d.topeKt ?? Infinity);
      poner(tope, "transform", `translate(0 ${n1(-kt * POR_NUDO)})`);
      poner(tope, "visibility", kt < vne ? "visible" : "hidden");
    }

    // Y ya en el sitio, como sin objetivo: la marca se queda en el rumbo. Ver `lejos`.
    const objetivo = lejos(d.objetivo);
    const quiero = objetivo
      ? (((objetivo.rumbo * GRADOS + (d.declinacion ?? 0)) % 360) + 360) %
        360
      : rumbo;
    const corto = ((quiero - this.bugDeRumbo + 540) % 360) - 180;
    this.bugDeRumbo = deslizaBug(this.bugDeRumbo, this.bugDeRumbo + corto, dt);
    const bugDeg = ((this.bugDeRumbo % 360) + 360) % 360;
    poner(
      this.pieza('[data-bug="hdg"]'),
      "transform",
      `translate(${n1(bugDeg * POR_GRADO)} 0)`,
    );
    for (const enRosa of this.todas('[data-bug="rosa"]'))
      poner(enRosa, "transform", `rotate(${n1(bugDeg)})`);
    escribir(this.pieza('[data-mcp="hdg"]'), pad3(Math.round(bugDeg) % 360));
    /*
     * **La ventanilla SPD y su muesca, con la velocidad que toca.** Enseñaba
     * la Vref siempre: 146 en plena subida del JAZ 120, que es una velocidad
     * de aterrizar puesta donde va la de subir. Ahora es la de la escalera de
     * velocidades —250 abajo, la de subida, el Mach arriba, la de la llegada
     * y la de final—, que es la que sostienen los gases si los hay. Arriba,
     * con el Mach, como la escribe un panel: «.78».
     */
    const spd = d.spd ?? null;
    const enMcp = spd
      ? spd.mach !== null
        ? `.${Math.round(spd.mach * 100)}`
        : String(Math.round(spd.kt))
      : "---";
    escribir(this.pieza('[data-mcp="spd"]'), enMcp);
    ponV("spd", spd ? spd.kt : NaN);
    /*
     * **La marca rosa se ve si cae dentro de la ventana de la cinta.** Fuera
     * de ella se recorta, como en la de verdad, y «hasta la marca rosa» sería
     * nombrar algo que no está. Ver `flight/lo-que-se-nombra.ts`.
     */
    const ventanaIas = Number(this.pieza('[data-tira="ias"]')?.dataset.medio);
    if (spd && Math.abs(d.nudos - spd.kt) * POR_NUDO < ventanaIas - 8)
      this.seVePieza("marca");
    poner(this.pieza('[data-cristal="spd-sel-caja"]'), "visibility", spd ? "visible" : "hidden");
    escribir(this.pieza('[data-cristal="spd-sel"]'), spd ? enMcp : "");
    this.fma(d.fma ?? null);
    this.ventanillaAlt(d, dt);
    this.cotaDeLaPista(d);
    this.resaltar(d);
  }

  /**
   * **Lo que acaba de cambiar, en su sitio.** La ventanilla —la de encima de
   * la cinta y la del panel del automático— parpadea su marco al principio,
   * nunca la cifra; la marca de la cinta lleva al lado la flecha de hacia
   * dónde se fue, que es el dibujo del cambio y se lee sin números; y el modo
   * nuevo del FMA se recuadra sus diez segundos. Con «Movimiento: reducido»,
   * nada parpadea: luce y se apaga. Ver `flight/lo-que-cambia.ts`.
   */
  private resaltar(d: DatosDelTablero): void {
    const r = d.resaltes ?? null;
    const quieto = this.raiz?.closest(".sin-movimiento") !== null;
    const conMarca = {
      spd: !!d.spd,
      alt: !!d.ventanilla && d.ventanilla.enLaCinta !== false,
    };
    for (const que of ["spd", "alt"] as const) {
      const x = r?.[que];
      const luce = luceLaVentanilla(x, quieto);
      this.pieza(`[data-cristal="${que}-sel-caja"]`)?.classList.toggle("cr__cambia", luce);
      this.pieza(`[data-mcp="${que}"]`)?.parentElement?.classList.toggle("cr__cambia", luce);
      // La flecha late con la ventanilla y luego se queda hasta el final.
      const flecha =
        x?.hacia && conMarca[que] && (luce || x.edad >= PARPADEA_AL_CAMBIAR) ? x.hacia : null;
      for (const hacia of ["sube", "baja"] as const)
        poner(
          this.pieza(`[data-flecha="${que}-${hacia}"]`),
          "visibility",
          flecha === hacia ? "visible" : "hidden",
        );
    }
    for (const col of COLUMNAS_DEL_FMA) {
      const x = r?.[`fma-${col}`];
      poner(
        this.pieza(`[data-fma-caja="${col}"]`),
        "visibility",
        x && x.edad < DURA_EL_RESALTE ? "visible" : "hidden",
      );
    }
  }

  /**
   * **La pista a su cota en la cinta, y su cifra debajo.** Sin pista a la que
   * ir, la pista vuelve al cero y la cifra se esconde. Ver
   * `Game.cotaParaLaCinta`.
   */
  private cotaDeLaPista(d: DatosDelTablero): void {
    const cota = d.cotaDeLaPista ?? null;
    for (const g of this.todas<SVGElement>('[data-cristal="pista-cinta"]'))
      poner(g, "transform", `translate(0 ${n1(-(cota ?? 0) * Number(g.dataset.porunidad))})`);
    for (const g of this.todas<SVGElement>('[data-cristal="cota-pista"]'))
      poner(g, "visibility", cota === null ? "hidden" : "visible");
    if (cota !== null) {
      this.seVePieza("cota");
      for (const t of this.todas<SVGElement>('[data-cristal="cota-pista-cifra"]'))
        escribir(t, String(cota));
    }
  }

  /** **El FMA**: lo que hace cada mano. Ver `fma` en `ui/cristal.ts`. */
  private fma(f: Fma | null): void {
    escribir(this.pieza('[data-fma="gases"]'), f?.gases ?? "");
    escribir(this.pieza('[data-fma="lateral"]'), f?.lateral ?? "");
    escribir(this.pieza('[data-fma="vertical"]'), f?.vertical ?? "");
    escribir(this.pieza('[data-fma="piloto"]'), f?.piloto ? "A/P" : "");
    COLUMNAS_DEL_FMA.forEach((col, i) => {
      const [uno, dos] = partirLaGlosa(f?.glosas?.[col] ?? "");
      escribir(this.glosas[i], dos ? `${uno}\n${dos}` : uno);
    });
  }

  /** Dónde va el bug de la ventanilla ALT en la cinta, viajando. */
  private bugDeAltitud: number | null = null;

  /**
   * **La ventanilla ALT**: la cifra del MCP, la de encima de la cinta, el bug
   * en el borde —o la raya de «hasta aquí» en el primer peldaño— y el
   * avisador. Acercándose, la caja se resalta en blanco; ida, en ámbar, que
   * parpadea al nacer y se queda fija, como toda alerta de este cuadro. Nunca
   * parpadean los dígitos. Ver `flight/altitud-seleccionada.ts`.
   */
  private ventanillaAlt(d: DatosDelTablero, dt: number): void {
    const v = d.ventanilla ?? null;
    // Quién sostiene la altura, con la ventanilla o sin ella.
    const quien = d.sostieneLaAltura ?? null;
    const sostiene = this.pieza('[data-cristal="alt-quien"]');
    poner(sostiene, "visibility", quien ? "visible" : "hidden");
    if (sostiene && quien)
      for (const p of sostiene.querySelectorAll<SVGElement>("[data-quien]"))
        poner(p, "visibility", p.getAttribute("data-quien") === quien ? "visible" : "hidden");
    const bug = this.pieza('[data-bug="alt-sel"]');
    const caja = this.pieza('[data-cristal="alt-sel-caja"]');
    const mcp = this.pieza("[data-mcp-alt]");
    escribir(this.pieza('[data-mcp="alt"]'), v ? String(v.pies) : "-----");
    // El aro suave de lo que puso el otro, en la visera, que es lo que se toca.
    mcp?.classList.toggle("cr__sel--comprobar", !!v?.porComprobar);
    // La visera la enseña siempre; la cinta, si la marca. Ver `enLaCinta`.
    if (!v || v.enLaCinta === false) {
      this.bugDeAltitud = null;
      poner(bug, "visibility", "hidden");
      poner(caja, "visibility", "hidden");
      mcp?.classList.remove("cr__sel--cerca", "cr__sel--fuera");
      return;
    }
    this.bugDeAltitud =
      this.bugDeAltitud === null ? v.pies : deslizaBug(this.bugDeAltitud, v.pies, dt);
    if (bug) {
      const medio = Number(bug.dataset.medio);
      const alto = Number(bug.dataset.alto);
      const porUnidad = Number(bug.dataset.porunidad);
      // Aparcado en el borde si cae fuera, por debajo de la caja de la cifra.
      const y = Math.max(40, Math.min(alto - 12, medio - (this.bugDeAltitud - d.pies) * porUnidad));
      poner(bug, "visibility", "visible");
      poner(bug, "transform", `translate(0 ${n1(y)})`);
    }
    poner(caja, "visibility", "visible");
    this.seVePieza("raya");
    escribir(this.pieza('[data-cristal="alt-sel"]'), String(v.pies));
    const quieto = this.raiz?.closest(".sin-movimiento") !== null;
    const fuera = v.alerta === "fuera";
    const edad = this.edad("alt-sel", fuera, dt);
    const ambar = fuera && (quieto || parpadeo(edad));
    for (const g of [caja, mcp]) {
      g?.classList.toggle("cr__sel--cerca", v.alerta === "cerca");
      g?.classList.toggle("cr__sel--fuera", ambar);
    }
  }

  // ── Los motores y los mandos ────────────────────────────────────────

  /**
   * Cada motor tiene su carácter temporal, y la aguja lo enseña.
   *
   * Un pistón obedece en tres décimas; un turbofán tarda tres segundos en
   * despertar. Ese retardo es real y es lo que hace que un avión de línea se
   * vuele con paciencia, adelantándose. Que la aguja tarde no es un defecto
   * del dibujo: **es la lección**.
   */
  private motores(c: Cuadro,
    d: DatosDelTablero,
    dt: number,
    cifras: boolean,
  ): void {
    const tau = TARDA_EL_MOTOR[c.queMarca];
    for (let i = 0; i < this.agujas.length; i++) {
      const objetivo = d.motores[i] ?? 0;
      this.agujas[i] = conRetardo(this.agujas[i]!, objetivo, dt, tau);
      const f = Math.max(0, Math.min(1, this.agujas[i]!));
      /*
       * El ángulo y la cifra, de la escala del avión: vueltas en un pistón,
       * tanto por ciento en una turbina. Aquí se escribía siempre el tanto por
       * ciento, y el mismo motor marcaba «100» en el cuadro y «2700» dentro.
       */
      const giro = (r: number) =>
        anguloEn(c.motor.barrido, enLaEscala(c.motor, valorDeMotor(c, r)));
      poner(
        this.pieza(`[data-motor-aguja="${i}"]`),
        "transform",
        `rotate(${n1(giro(f))})`,
      );
      const barra = this.pieza(`[data-motor-barra="${i}"]`);
      if (barra) {
        const alto = Number(barra.dataset.alto);
        const suelo = Number(barra.dataset.suelo);
        poner(barra, "y", n1(suelo - f * alto));
        poner(barra, "height", n1(f * alto));
        barra.classList.toggle("cr__barra--tope", f > 0.95);
      }
      if (cifras)
        escribir(this.pieza(`[data-motor-cifra="${i}"]`), cifraDeMotor(c, f));
      /*
       * Y lo que se le ha **pedido**, que no es lo mismo: el bug y la barra van
       * al mando, la aguja y la cifra van a lo que está dando. Verlos separarse
       * en cada empujón de gas es toda la lección de un reactor.
       */
      const pedido = Math.max(0, Math.min(1, objetivo));
      poner(
        this.pieza(`[data-motor-bug="${i}"]`),
        "transform",
        `rotate(${n1(giro(pedido))})`,
      );
      const mando = this.pieza(`[data-mando-motor="${i}"]`);
      if (mando)
        poner(mando, "width", n1(pedido * Number(mando.dataset.ancho)));
      this.pieza(`[data-motor="${i}"]`)?.classList.toggle("cr--tope", f > 0.95);
    }
  }

  /** Lo que marcan el par, la EGT y el N1, en coma flotante. Ver `relojesDelRotor`. */
  private relojes: { par: number; egt: number; n1: number } | null = null;

  /**
   * **Los relojes del helicóptero de agujas**: las cinco agujas y las tres
   * lecturas.
   *
   * El rotor y la turbina van tal cual, como el NR de la VMS: los sostiene el
   * regulador, y si caen tiene que verse en el momento. El par, la temperatura
   * y el generador de gas siguen al modelo con el retraso de la aguja del FLI.
   * La lectura se pone ámbar en el arco ámbar y roja pasada la raya, como el
   * depósito en su reserva.
   */
  private relojesDelRotor(c: Cuadro, l: LecturaDeLosRelojes | null, dt: number, cifras: boolean): void {
    const r = c.relojesDelRotor;
    if (!r || !l) return;
    const antes = this.relojes ?? { par: l.par, egt: l.egt, n1: l.n1 };
    const ahora = {
      par: conRetardo(antes.par, l.par, dt, SIGUE_EL_FLI),
      egt: conRetardo(antes.egt, l.egt, dt, SIGUE_EL_FLI),
      n1: conRetardo(antes.n1, l.n1, dt, SIGUE_EL_FLI),
    };
    this.relojes = ahora;
    const valores: Record<AgujaDelRotor, readonly [Escala, number]> = {
      motor: [r.motor, l.motor],
      rotor: [r.rotor, l.rotor],
      par: [r.par, ahora.par],
      egt: [r.egt, ahora.egt],
      n1: [r.n1, ahora.n1],
    };
    for (const que of Object.keys(valores) as AgujaDelRotor[]) {
      const [e, v] = valores[que];
      poner(
        this.pieza(`[data-rotor-aguja="${que}"]`),
        "transform",
        `rotate(${n1(anguloEn(e.barrido, enLaEscala(e, v)))})`,
      );
    }
    if (!cifras) return;
    const lecturas: readonly [AgujaDelRotor, Escala, number, string][] = [
      ["par", r.par, ahora.par, String(Math.round(ahora.par))],
      ["egt", r.egt, ahora.egt, String(Math.round(ahora.egt))],
      ["n1", r.n1, ahora.n1, ahora.n1.toFixed(1)],
    ];
    for (const [que, e, v, texto] of lecturas) {
      const el = this.pieza(`[data-rotor-cifra="${que}"]`);
      escribir(el, texto);
      const f = enLaEscala(e, v);
      const ambar = e.arcos.some((a) => a.color === "ambar" && f >= a.desde && f <= a.hasta);
      el?.classList.toggle("cr--reserva", ambar);
      el?.classList.toggle("cr--poco", e.raya !== null && f > e.raya + 1e-6);
    }
  }

  /** El FLI de cada motor, en coma flotante. Ver `vms`. */
  private vmsFli: number[] = [];
  /** Las bandas del reloj del rotor de este helicóptero. Ver `bandasDelRotor`. */
  private bandasDelRotor: ReturnType<typeof bandasDelRotor> | null = null;

  /**
   * **La VMS**: las agujas del FLI con sus discos, la del rotor y las de las
   * turbinas libres, y sus lecturas.
   *
   * El NR va tal cual, sin suavizar: lo sostiene el regulador y casi no se
   * mueve, y si cae tiene que verse en el momento. El FLI sigue al colectivo
   * en un segundo, más o menos, como el par de un turbohélice: el modelo ya
   * tarda lo que tardan los motores, y aquí se le suma el poco de la aguja.
   */
  private vms(l: LecturaDeLaVms | null, dt: number, cifras: boolean): void {
    if (!l) return;
    for (let i = 0; i < l.motores.length; i++) {
      const m = l.motores[i]!;
      const fli = conRetardo(this.vmsFli[i] ?? m.fli, m.fli, dt, SIGUE_EL_FLI);
      this.vmsFli[i] = fli;
      const g = anguloDelDial(fli, FLI.maximo);
      poner(this.pieza(`[data-vms-fli="${i}"]`), "transform", `rotate(${n1(g)})`);
      const disco = this.pieza(`[data-vms-disco="${i}"]`);
      if (disco) {
        const rr = Number(disco.dataset.radio);
        const a = (g * Math.PI) / 180;
        poner(disco, "transform", `translate(${n1(Math.sin(a) * rr)} ${n1(-Math.cos(a) * rr)})`);
      }
      poner(
        this.pieza(`[data-vms-nf="${i}"]`),
        "transform",
        `rotate(${n1(anguloDelDial(m.nf, NR_MAXIMO))})`,
      );
      if (!cifras) continue;
      const lectura = this.pieza(`[data-vms-lectura="fli-${i}"]`);
      lectura?.classList.toggle("vms--precaucion", fli >= FLI.continua && fli <= FLI.despegue);
      lectura?.classList.toggle("vms--limite", fli > FLI.despegue);
      escribir(this.pieza(`[data-vms-fli-cifra="${i}"]`), fli.toFixed(1));
      escribir(this.pieza(`[data-vms-ng="${i}"]`), `${Math.round(m.ng)}%`);
      escribir(this.pieza(`[data-vms-t4="${i}"]`), `${Math.round(m.t4)}°`);
    }
    poner(this.pieza("[data-vms-nr]"), "transform", `rotate(${n1(anguloDelDial(l.nr, NR_MAXIMO))})`);
    if (!cifras) return;
    escribir(this.pieza("[data-vms-nr-cifra]"), String(Math.round(l.nr)));
    /*
     * La cifra del rotor en ámbar fuera de las vueltas con motor, y en rojo
     * fuera de las que se admiten sin él. Parado en el suelo no avisa: un
     * rotor parado no está fuera de nada.
     */
    const b = this.bandasDelRotor;
    const lectura = this.pieza('[data-vms-lectura="nr"]');
    const girando = l.nr > 5;
    const fuera = !!b && girando && (l.nr < b.conMotor[0] || l.nr > b.conMotor[1]);
    const limite = !!b && girando && (l.nr < b.sinMotor[0] || l.nr > b.sinMotor[1]);
    const conMotor = l.motores.some((m) => m.nf > 1);
    lectura?.classList.toggle("vms--precaucion", conMotor && fuera && !limite);
    lectura?.classList.toggle("vms--limite", conMotor && limite);
  }

  private mandos(d: DatosDelTablero, cifras: boolean): void {
    /*
     * Los flaps, **en grados y donde caen en la escala**: la regla y el reloj
     * llevan las muescas en proporción a sus grados, y el puntero va a los
     * grados que tienen los flaps ahora. Ver `escalaDeFlaps`.
     */
    const c = this.cuadro;
    const grados = c ? enLaMuesca(c.flaps, d.flaps) : 0;
    const enLaRegla = c ? flapsEnLaEscala(c, grados) : 0;
    const flaps = this.pieza('[data-cristal="flaps"]');
    if (flaps) {
      const largo = Number(flaps.dataset.largo);
      const cuanto = n1(enLaRegla * largo);
      poner(
        flaps,
        "transform",
        flaps.dataset.tumbada === "1"
          ? `translate(${cuanto} 0)`
          : `translate(0 ${cuanto})`,
      );
    }
    if (c?.escalaDeFlaps) {
      poner(
        this.pieza("[data-flaps-aguja]"),
        "transform",
        `rotate(${n1(anguloEn(c.escalaDeFlaps.barrido, enLaRegla))})`,
      );
      escribir(this.pieza("[data-flaps-cifra]"), `${Math.round(grados)}°`);
    }
    this.deposito(d, cifras);
    /*
     * **REV, en el instrumento de cada motor** y solo en el que se mueve o está
     * fuera: con uno parado, la suya no se abre y la suya no sale. Ver `Reversa`.
     */
    const marcas = this.todas("[data-motor-reversa]");
    for (let i = 0; i < marcas.length; i++) {
      const estado = d.reversas[i] ?? "recogida";
      poner(marcas[i]!, "visibility", estado === "recogida" ? "hidden" : "visible");
      poner(marcas[i]!, "data-estado", estado);
    }

    /*
     * Y las luces del tren, con sus tres estados. Verde solo cuando está fuera
     * **y trabado**: con el tren a medio camino la luz es ámbar, que quiere
     * decir «esperá», y esa espera de diez segundos es media lección del
     * mando. Ver `flight/tren.ts`.
     */
    this.laCarta(d, cifras);
    this.laRadio(d, cifras);
    this.laRadioDeHablar(d);
    this.elTranspondedor(d);
    this.elGps();
    /*
     * **Y cada rueda con su pata**: con la de morro en su pozo, dos verdes y
     * la de en medio apagada, que es lo que enseña el de verdad. Ver
     * `lucesDeLasPatas`.
     */
    const ruedas = this.todas('[data-cristal="tren"] [data-pata]');
    const luces = lucesDeLasPatas(ruedas.length, d.tren, d.trenDeMorro);
    ruedas.forEach((rueda, k) => {
      const luz = luces[k] ?? luzDeTren(d.tren);
      rueda.classList.toggle("cr--moviendose", luz === "moviendose");
      rueda.classList.toggle("cr--dentro", luz === "dentro");
    });
  }

  /**
   * El depósito: la barra que se acorta y la franja de la reserva.
   *
   * La franja está donde empiezan los cuarenta y cinco minutos de ley de
   * **este** avión y no se mueve: es la meta, y una meta que se desplaza no
   * enseña nada. Lo que se mueve es la barra. Ver `reservaEnKilos`.
   *
   * Y el color dice lo mismo que la raya, porque sale del mismo número. Fue
   * al revés un rato —el color por la autonomía de ahora, la raya por la de
   * crucero— y el banco enseñó por qué no: con el motor a fondo despegando, la
   * autonomía instantánea de cualquier avión baja de los cuarenta y cinco
   * minutos, y el aviso saltaba en todos los despegues. Ver
   * `comoVaElDeposito`.
   */
  private deposito(d: DatosDelTablero, cifras: boolean): void {
    this.relojDeCombustible(d, cifras);
    const g = this.pieza('[data-cristal="combustible"]');
    if (!g) return;
    if (!d.combustible) {
      poner(g, "visibility", "hidden");
      return;
    }
    poner(g, "visibility", "visible");
    const { kilos, cabe, reserva, estado } = d.combustible;
    g.classList.toggle("cr--reserva", estado === "reserva");
    g.classList.toggle("cr--poco", estado === "poco");

    const largo = Number(g.dataset.largo) || 1;
    const tumbada = g.dataset.tumbada === "1";
    const parte = (k: number) => Math.max(0, Math.min(1, k / Math.max(1, cabe)));
    const dentro = (que: string) =>
      this.pieza(`[data-cristal="combustible"] [data-combustible="${que}"]`);
    const llenar = (que: string, k: number): void => {
      const r = dentro(que);
      if (!r) return;
      const cuanto = parte(k) * largo;
      if (tumbada) poner(r, "width", n1(cuanto));
      else {
        // De pie se vacía por arriba: el suelo del rectángulo no se mueve.
        poner(r, "y", n1(largo - cuanto));
        poner(r, "height", n1(cuanto));
      }
    };
    llenar("barra", kilos);
    llenar("reserva", reserva);

    // Y la raya, que no se estira: se coloca. Ver `reglaDeCombustible`.
    const raya = dentro("raya");
    if (raya) {
      const donde = parte(reserva) * largo;
      if (tumbada) {
        poner(raya, "x1", n1(donde));
        poner(raya, "x2", n1(donde));
      } else {
        poner(raya, "y1", n1(largo - donde));
        poner(raya, "y2", n1(largo - donde));
      }
    }

    if (cifras) escribir(dentro("cifra"), String(Math.round(kilos)));
  }

  /**
   * El reloj de combustible de los de pistón: el mismo que el de la cabina.
   *
   * Sin vuelo del que decirlo no hay señal, y un instrumento sin señal no
   * marca cero: la aguja descansa en la E y la cifra se queda en blanco.
   */
  private relojDeCombustible(d: DatosDelTablero,
    cifras: boolean,
  ): void {
    const c = this.cuadro;
    const aguja = this.pieza("[data-fuel-aguja]");
    if (!c || !aguja) return;
    const kilos = d.combustible?.kilos ?? 0;
    poner(
      aguja,
      "transform",
      `rotate(${n1(anguloEn(c.combustible.barrido, enLaEscala(c.combustible, kilos)))})`,
    );
    const cifra = this.pieza("[data-fuel-cifra]");
    if (!cifra) return;
    // Sin vuelo se borra en el acto, sin esperar al turno de las cifras.
    if (cifras || !d.combustible)
      escribir(cifra, d.combustible ? String(Math.round(kilos)) : "");
    cifra.classList.toggle("cr--reserva", d.combustible?.estado === "reserva");
    cifra.classList.toggle("cr--poco", d.combustible?.estado === "poco");
  }

  /**
   * La carta: pone la pista, el eje de entrada y los otros donde toca.
   *
   * Solo mueve atributos de piezas que ya existen —las deja puestas `carta()`
   * en `cristal.ts`—: rehacer el marcado sesenta veces por segundo para cuatro
   * líneas sería pagar un repintado entero por nada.
   *
   * Y las cuentas son las de `ui/carta.ts`, las mismas que usan las pantallas
   * de la cabina. El dibujo puede ser distinto —aquí SVG, allí lienzo— pero
   * **dónde va cada cosa, no**: de eso se trataba.
   */
  /**
   * **La radio sobre la rosa**: la aguja del ADF y el CDI, girando con la
   * rosa —con la misma carta de rumbo, que tiene masa—, y las esquinas con la
   * estación, la frecuencia, el curso y el DME. Si el avión no lleva ninguna
   * caja, no sale nada: ni un hueco, ni una bandera. Ver
   * `ui/radio-en-la-rosa.ts`.
   */
  private laRadio(d: DatosDelTablero, cifras: boolean): void {
    const caja = this.pieza('[data-radio-caja]');
    if (!caja) return;
    const r = d.radio ?? null;
    const lleva = !!r && (r.nav !== null || r.adf !== null);
    poner(caja, "visibility", lleva ? "visible" : "hidden");
    poner(this.pieza("[data-radio-mcp]"), "visibility", r?.nav ? "visible" : "hidden");
    if (!lleva) return;
    const p = pintarLaRadio(r, d.declinacion ?? 0);
    /*
     * Con la rosa de su instrumento: la de la pantalla de navegación lleva
     * la masa de la carta de rumbo (`cintas`); la del direccional, el rumbo
     * tal cual, como la gira `SixPack`.
     */
    const rosa = this.pieza("[data-radio-rosa]");
    const giro =
      this.familia === "esferas"
        ? -(d.estado.heading * GRADOS + (d.declinacion ?? 0) + (d.direccional ?? 0))
        : -(((this.carta.desviacion % 360) + 360) % 360);
    poner(rosa, "transform", `rotate(${n1(giro)})`);
    const adf = this.pieza('[data-radio="adf"]');
    poner(adf, "visibility", p.adf === null ? "hidden" : "visible");
    /*
     * **La aguja del ADF apunta a la estación**, aunque la rosa del
     * direccional se haya ido: es una aguja aparte, y lo que dice contra la
     * línea de fe es la marcación relativa, que no sabe nada del giróscopo.
     * El curso sí va en la rosa, como en un HSI. Ver `flight/direccional.ts`.
     */
    const seFue = this.familia === "esferas" ? d.direccional ?? 0 : 0;
    if (p.adf !== null) poner(adf, "transform", `rotate(${n1(p.adf + seFue)})`);
    const curso = this.pieza('[data-radio="curso"]');
    poner(curso, "visibility", p.curso === null ? "hidden" : "visible");
    if (p.curso !== null) poner(curso, "transform", `rotate(${n1(p.curso)})`);
    // Lo que mide un punto del CDI lo dice quien lo dibujó: la pantalla o la esfera.
    const punto = Number(rosa?.getAttribute("data-punto")) || 20;
    const barra = this.pieza('[data-radio="barra"]');
    poner(barra, "visibility", p.bandera ? "hidden" : "visible");
    poner(barra, "transform", `translate(${n1(p.barra * punto * 2)} 0)`);
    const tf = this.pieza('[data-radio="tofrom"]');
    poner(tf, "visibility", p.toFrom ? "visible" : "hidden");
    poner(tf, "transform", p.toFrom === "FROM" ? "rotate(180)" : "");
    poner(this.pieza('[data-radio="bandera"]'), "visibility", p.bandera ? "visible" : "hidden");
    /*
     * **La senda**, con un ILS puesto: el rombo baja cuando se va alto, que es
     * donde queda la senda, y con la bandera GS se esconde.
     */
    const senda = this.pieza('[data-radio="senda"]');
    poner(senda, "visibility", p.conSenda ? "visible" : "hidden");
    if (p.conSenda) {
      const paso = Number(senda?.getAttribute("data-punto-senda")) || 20;
      const rombo = this.pieza('[data-radio="senda-rombo"]');
      poner(rombo, "visibility", p.senda === null ? "hidden" : "visible");
      if (p.senda !== null) poner(rombo, "transform", `translate(0 ${n1(p.senda * paso * 2)})`);
      poner(this.pieza('[data-radio="senda-bandera"]'), "visibility", p.banderaSenda ? "visible" : "hidden");
    }
    if (!cifras) return;
    escribir(this.pieza('[data-radio="nav-id"]'), p.textos.navId);
    escribir(this.pieza('[data-radio="nav-mhz"]'), p.textos.navMhz);
    escribir(this.pieza('[data-radio="nav-crs"]'), p.textos.crs);
    escribir(this.pieza('[data-radio="nav-dme"]'), p.textos.dme);
    escribir(this.pieza('[data-radio="adf-id"]'), p.textos.adfId);
    escribir(this.pieza('[data-radio="adf-khz"]'), p.textos.adfKhz);
    escribir(this.pieza('[data-radio="nav-crs-cifra"]'), p.textos.crsCifra);
    escribir(this.pieza('[data-radio="mcp-crs"]'), p.textos.crsCifra);
    escribir(this.pieza('[data-radio="nav-ident"]'), p.textos.navIdent);
    escribir(this.pieza('[data-radio="adf-ident"]'), p.textos.adfIdent);
  }

  /** **La radio de hablar**, con lo que diga el juego. Ver `radioDeHablar`. */
  private laRadioDeHablar(d: DatosDelTablero): void {
    const com = d.com ?? null;
    poner(this.pieza('[data-hud="radio-de-hablar"]'), "visibility", com ? "visible" : "hidden");
    if (!com) return;
    escribir(this.pieza('[data-com="activa"]'), com.activa ?? "");
    escribir(this.pieza('[data-com="reserva"]'), com.reserva ?? "");
  }

  /** **El transpondedor**, con lo que diga el juego. Ver `transpondedor`. */
  private elTranspondedor(d: DatosDelTablero): void {
    const x = d.xpdr ?? null;
    const caja = this.pieza('[data-hud="transpondedor"]');
    poner(caja, "visibility", x ? "visible" : "hidden");
    if (!x) return;
    escribir(this.pieza('[data-xpdr="codigo"]'), x.codigo);
    escribir(this.pieza('[data-xpdr="modo"]'), x.modo);
    if (caja && caja.hasAttribute("data-especial") !== x.especial) caja.toggleAttribute("data-especial", x.especial);
  }

  private laCarta(d: DatosDelTablero, cifras: boolean): void {
    const grupo = this.pieza('[data-carta="grupo"]');
    if (!grupo) return;
    this.seVePieza("carta");
    // El radio de **su** rosa, la del mapa: la primera de la página es la del
    // horizonte en el de cristal, y con ella la carta salía a otra escala.
    const radio = Number(grupo.getAttribute("data-radio")) || 120;
    /*
     * Con el rumbo **verdadero**, que es en lo que está el mundo. La rosa va
     * en magnéticos y la diferencia entre las dos es la declinación: una pista
     * rotulada 07 cae bajo el 07 de la rosa, que es lo correcto.
     */
    const dibujo = dibujarLaCarta(
      d.mapa,
      (d.estado.heading * 180) / Math.PI,
      radio,
    );
    const raya = (sel: string, a: Punto2 | null, b: Punto2 | null): void => {
      const el = this.pieza(sel);
      if (!el) return;
      if (!a || !b) {
        poner(el, "visibility", "hidden");
        return;
      }
      poner(el, "visibility", "visible");
      poner(el, "x1", n1(a.dx));
      poner(el, "y1", n1(a.dy));
      poner(el, "x2", n1(b.dx));
      poner(el, "y2", n1(b.dy));
    };
    raya(
      '[data-carta="eje"]',
      dibujo.eje?.desde ?? null,
      dibujo.eje?.hasta ?? null,
    );
    /*
     * **El arco verde**, a la escala de la carta y delante del avión: la
     * carta va con el rumbo hacia arriba, así que delante es arriba. Fuera de
     * la rosa, o pegado al avión, no se pinta. Ver `arcoDeAltitud`.
     */
    const arco = this.pieza('[data-carta="arco"]');
    if (arco) {
      const m = d.perfil?.arco ?? null;
      const r = m === null ? null : m * pixelesPorMetro(dibujo.rango, radio);
      if (r === null || r < 8 || r > radio - 2) poner(arco, "visibility", "hidden");
      else {
        const x = r * Math.sin(Math.PI / 6);
        const y = -r * Math.cos(Math.PI / 6);
        poner(arco, "visibility", "visible");
        this.seVe("arco");
        poner(arco, "d", `M${n1(-x)} ${n1(y)} A${n1(r)} ${n1(r)} 0 0 1 ${n1(x)} ${n1(y)}`);
      }
    }
    raya(
      '[data-carta="pista"]',
      dibujo.pista?.[0] ?? null,
      dibujo.pista?.[1] ?? null,
    );
    /*
     * **Los tráficos, con el símbolo del TCAS.** Rombo hueco para el que anda
     * por ahí, lleno para el que está cerca, círculo ámbar para el que avisa
     * y cuadrado rojo para el de la maniobra; encima o debajo, su altura en centenas de pies, y a la derecha la
     * flecha si sube o baja deprisa. Las piezas están puestas —ver `carta` en
     * `cristal.ts`— y aquí solo se encienden. Lo que es cada uno lo decide
     * `flight/tcas.ts`, y dónde va, `ui/carta.ts`.
     */
    /*
     * **Y el que más importa, en la última pieza**, que en SVG es la que queda
     * encima. La lista viene del más importante al menos —así, si no caben
     * todos, sobran los que menos—, y repartida en ese orden el círculo ámbar
     * quedaba debajo del rombo de otro que pasaba por el mismo sitio. Visto
     * con la GPU, en Pettirossi.
     */
    const caben = dibujo.otros.slice(0, CUANTOS_OTROS);
    for (let i = 0; i < CUANTOS_OTROS; i++) {
      const otro = `[data-carta="otro-${i}"]`;
      const pieza = this.pieza(otro);
      if (!pieza) continue;
      const o = caben[caben.length - 1 - i];
      if (!o) {
        poner(pieza, "visibility", "hidden");
        continue;
      }
      poner(pieza, "visibility", "visible");
      this.seVePieza("trafico");
      poner(pieza, "transform", `translate(${n1(o.dx)} ${n1(o.dy)})`);
      poner(pieza, "class", `cr__trafico cr__trafico--${o.clase}`);
      const aviso = o.clase === "aviso";
      const maniobra = o.clase === "resolucion";
      poner(
        this.pieza(`${otro} [data-tcas="rombo"]`),
        "visibility",
        aviso || maniobra ? "hidden" : "inherit",
      );
      poner(
        this.pieza(`${otro} [data-tcas="circulo"]`),
        "visibility",
        aviso ? "inherit" : "hidden",
      );
      poner(
        this.pieza(`${otro} [data-tcas="cuadrado"]`),
        "visibility",
        maniobra ? "inherit" : "hidden",
      );
      const altura = this.pieza(`${otro} [data-tcas="altura"]`);
      if (altura) {
        escribir(altura, o.etiqueta ?? "");
        // Encima si está más alto, debajo si está más bajo: la etiqueta dice
        // por dónde anda antes de leer el número.
        poner(altura, "y", o.encima ? "-10" : "18");
      }
      const flecha = this.pieza(`${otro} [data-tcas="flecha"]`);
      if (flecha) {
        const hay = o.tendencia !== 0 && !o.alBorde;
        poner(flecha, "visibility", hay ? "inherit" : "hidden");
        if (hay)
          poner(flecha, "transform", o.tendencia > 0 ? "" : "rotate(180 10 0)");
      }
    }
    /*
     * Fuera del grupo recortado: es un rótulo de la pantalla, como el rango.
     * **Y dice el modo que hay**, no solo el de en marcha: «TCAS STBY» en
     * tierra hasta el punto de espera, que una carta vacía con aviones en el
     * cielo no se entiende si no dice que el equipo está en espera. Ver
     * `modoEnPantalla` en `flight/tcas.ts`.
     */
    const modo = this.pieza('[data-carta="solo-ta"]');
    poner(modo, "visibility", dibujo.modoTcas ? "visible" : "hidden");
    if (dibujo.modoTcas) escribir(modo, dibujo.modoTcas);
    /*
     * **Y el relieve del avisador de terreno**, debajo de todo: un trazo por
     * color con todas sus celdas. Se rehace solo cuando la cuenta es otra, que
     * es pocas veces por segundo. Ver `relieveEnLaCarta` en `ui/carta.ts`.
     */
    const relieve = this.pieza('[data-carta="relieve"]');
    if (relieve && dibujo.relieve !== this.relieve) {
      this.relieve = dibujo.relieve;
      const trazos = new Map<string, string>();
      for (const c of dibujo.relieve) {
        const l = c.lado;
        trazos.set(
          c.color,
          `${trazos.get(c.color) ?? ""}M${n1(c.dx - l / 2)} ${n1(c.dy - l / 2)}h${n1(l)}v${n1(l)}h${n1(-l)}z`,
        );
      }
      relieve.innerHTML = [...trazos]
        .map(([color, d]) => `<path class="cr__relieve cr__relieve--${color}" d="${d}" />`)
        .join("");
    }
    /*
     * **Y el radar meteorológico.**
     *
     * Éste sí se rehace entero, y es la excepción del fichero: las células
     * son cuatro como mucho y cambian de sitio con el avión, así que mantener
     * piezas puestas costaría más de lo que ahorra. Todo lo demás de aquí
     * mueve atributos de piezas que ya existen. **Pero solo si ha cambiado**:
     * sin nubes se vaciaba un grupo vacío sesenta veces por segundo, y cada
     * vaciado es un repintado.
     */
    const radar = this.pieza('[data-carta="radar"]');
    if (radar) {
      const ecos = dibujo.celdas
        .flatMap((c) =>
          anillosDe(c.fuerza).map(
            ({ parte, color }) =>
              `<circle class="cr__eco cr__eco--${color}" cx="${c.dx.toFixed(1)}" cy="${c.dy.toFixed(1)}" r="${(c.radio * parte).toFixed(1)}" />`,
          ),
        )
        .join("");
      if (ecos !== this.ecos) {
        this.ecos = ecos;
        radar.innerHTML = ecos;
      }
    }

    /*
     * **Las zonas prohibidas, restringidas y peligrosas** (H222), con el
     * símbolo de la carta: la raya del borde y un rayado corto por dentro,
     * que sale de una raya ancha a trazos recortada por la propia zona. Se
     * rehace como el radar, solo si cambia, y en píxeles enteros: en recto,
     * con el rango abierto, la zona tarda segundos en moverse un píxel, y así
     * no se rehace cada fotograma.
     */
    const zonas = this.pieza('[data-carta="zonas"]');
    if (zonas) {
      const html = dibujo.zonas
        .map((z, i) => {
          const d = `M${z.puntos.map((p) => `${Math.round(p.dx)} ${Math.round(p.dy)}`).join("L")}Z`;
          const id = `cr-zona-${i}`;
          // Sin rótulo si otro anillo ya lo lleva o no cabe. Ver `zonasEnLaCarta`.
          const rotulo = z.rotulo
            ? `<text class="cr__zona-nombre" x="${Math.round(z.rotulo.dx)}" y="${Math.round(z.rotulo.dy)}">${z.nombre}</text>` +
              `<text class="cr__zona-limites" x="${Math.round(z.rotulo.dx)}" y="${Math.round(z.rotulo.dy) + 11}">${z.limites}</text>`
            : "";
          return (
            `<clipPath id="${id}"><path d="${d}" /></clipPath>` +
            `<path class="cr__zona-rayado" d="${d}" clip-path="url(#${id})" />` +
            `<path class="cr__zona" d="${d}" />` +
            rotulo
          );
        })
        .join("");
      if (html !== this.zonasPintadas) {
        this.zonasPintadas = html;
        zonas.innerHTML = html;
      }
    }

    /*
     * **Y el aeropuerto de destino**, si esta ruta lleva a otro.
     *
     * Va aquí y en el lienzo de la cabina, que es la regla de esta casa: dos
     * superficies que enseñan lo mismo se tocan las dos o no se toca ninguna.
     * Las cuentas son las mismas para las dos — ver `ui/carta.ts`.
     */
    const destino = this.pieza('[data-carta="destino"]');
    if (destino) {
      const d2 = dibujo.destino;
      poner(destino, "visibility", d2 ? "visible" : "hidden");
      if (d2) {
        poner(destino, "transform", `translate(${n1(d2.dx)} ${n1(d2.dy)})`);
        const punta = this.pieza('[data-carta="destino-punta"]');
        // La punta solo cuando está pegado al borde: dentro de la carta el
        // símbolo ya dice dónde está y una flecha encima sobra.
        poner(punta, "visibility", d2.dentro ? "hidden" : "visible");
        // Y apuntando hacia fuera, que es hacia donde queda el aeropuerto.
        if (!d2.dentro)
          poner(
            punta,
            "transform",
            `rotate(${n1((Math.atan2(d2.dx, -d2.dy) * 180) / Math.PI)})`,
          );
        escribir(this.pieza('[data-carta="destino-oaci"]'), d2.oaci ?? "");
      }
    }
    // Y el alternativo, igual pero sin punta: pegado al borde, el símbolo
    // ya dice por dónde cae, y una segunda flecha competiría con la del
    // destino, que es la que se sigue.
    const alterno = this.pieza('[data-carta="alterno"]');
    if (alterno) {
      const a2 = dibujo.alterno;
      poner(alterno, "visibility", a2 ? "visible" : "hidden");
      if (a2) {
        poner(alterno, "transform", `translate(${n1(a2.dx)} ${n1(a2.dy)})`);
        escribir(this.pieza('[data-carta="alterno-oaci"]'), a2.oaci ?? "");
      }
    }
    /*
     * **Lo que falta del tramo**, la barra que se vacía al llegar al punto:
     * el dibujo, en los cuatro peldaños. Ver `Dibujo.ruta.falta`.
     */
    const falta = dibujo.ruta?.falta ?? null;
    for (const g of this.todas<SVGElement>('[data-carta="falta"]'))
      poner(g, "visibility", falta === null ? "hidden" : "visible");
    if (falta !== null)
      for (const relleno of this.todas<SVGElement>('[data-carta="falta-relleno"]'))
        poner(relleno, "width", n1(falta * Number(relleno.dataset.ancho)));
    if (!cifras) return;
    // La cifra del anillo de en medio, la mitad del rango. Ver `rangoConMemoria`.
    for (const anillo of this.todas<SVGElement>('[data-carta="anillo"]'))
      escribir(anillo, String(dibujo.rango / 2));
    this.texto("millas-destino",
      // Con el indicativo delante: a qué sitio son esas millas.
      dibujo.destino
        ? `${dibujo.destino.oaci ? `${dibujo.destino.oaci} ` : ""}${dibujo.destino.millas.toFixed(1)} NM`
        : "",
    );
    this.texto("rango", `${dibujo.rango} NM`);
    this.elPlan(d, dibujo);
  }

  /**
   * **El plan de vuelo en la carta**: la línea magenta por sus puntos, las
   * estrellas con su nombre, el círculo del descenso y, arriba a la derecha,
   * el punto al que se va con sus millas y —en el peldaño de cabina— su hora.
   * Las cuentas son las de `ui/carta.ts`, las mismas que la cabina. Se escribe
   * solo lo que cambia, como el resto del cuadro: ver `si-cambia.ts`.
   */
  private elPlan(
    d: DatosDelTablero,
    dibujo: ReturnType<typeof dibujarLaCarta>,
  ): void {
    const plan = dibujo.ruta;
    const linea = this.pieza('[data-carta="plan"]');
    if (linea) {
      poner(linea, "visibility", plan ? "visible" : "hidden");
      if (plan)
        poner(
          linea,
          "d",
          plan.linea
            .map((p, i) => `${i ? "L" : "M"}${n1(p.dx)} ${n1(p.dy)}`)
            .join(" "),
        );
    }
    for (let i = 0; i < CUANTOS_FIJOS; i++) {
      const pieza = this.pieza(`[data-carta="fijo-${i}"]`);
      if (!pieza) continue;
      const f = plan?.fijos[i];
      if (!f) {
        poner(pieza, "visibility", "hidden");
        continue;
      }
      poner(pieza, "visibility", "visible");
      poner(pieza, "transform", `translate(${n1(f.dx)} ${n1(f.dy)})`);
      pieza.classList.toggle("cr__fijo--activo", f.activo);
      escribir(pieza.querySelector('[data-carta="fijo-nombre"]'), f.nombre);
      // Y en el umbral, su cota, junto a la pista en uso. Ver `cotaEscrita`.
      escribir(pieza.querySelector('[data-carta="fijo-cota"]'), f.cota ?? "");
    }
    /*
     * **El T/C, en los reactores**, igual que el T/D: el punto de la ruta en
     * el que se llega al crucero. Es de su pantalla de navegación; el cristal
     * del turbohélice no lo pinta. Ver `puntoDeSubida` en `flight/ruta.ts`.
     */
    const tc = this.pieza('[data-carta="tc"]');
    if (tc) {
      const subida = this.familia === "linea" ? (plan?.subida ?? null) : null;
      poner(tc, "visibility", subida ? "visible" : "hidden");
      if (subida) {
        this.seVe("tc");
        poner(tc, "transform", `translate(${n1(subida.dx)} ${n1(subida.dy)})`);
      }
    }
    // Y el nivel del plan, en magenta y con su «CRZ».
    this.texto("crz", plan?.crucero ? `CRZ ${plan.crucero}` : "");
    const td = this.pieza('[data-carta="td"]');
    if (td) {
      poner(td, "visibility", plan?.descenso ? "visible" : "hidden");
      if (plan?.descenso) this.seVe("td");
      if (plan?.descenso)
        poner(
          td,
          "transform",
          `translate(${n1(plan.descenso.dx)} ${n1(plan.descenso.dy)})`,
        );
    }
    /*
     * Arriba a la derecha, el punto al que se va y a cuántas millas: es lo
     * primero que se lee en una pantalla de navegación de verdad. Con misión
     * en curso manda la misión, que es a donde señala la aguja.
     */
    if (!d.objetivo)
      this.texto(
        "distancia",
        plan?.siguiente
          ? `${plan.siguiente.nombre} ${plan.siguiente.millas.toFixed(1)} NM`
          : "",
      );
    this.texto("eta", !d.objetivo && plan?.hora ? plan.hora : "");
  }

  /**
   * Cuánto acelera, en nudos por segundo, para el vector de tendencia.
   *
   * Se guarda porque la tendencia es una **derivada** y el cuadro solo recibe
   * el valor: derivarla aquí, con la velocidad del cuadro anterior, es la
   * única fuente que hay. Ver `cinta.ts`.
   */
  private aceleracion = 0;
  private nudosAntes: number | null = null;

  /** Lo llama el HUD antes de `update`, con el mismo paso de tiempo. */
  medirAceleracion(nudos: number, dt: number): void {
    if (dt > 0 && this.nudosAntes !== null) {
      /*
       * Suavizado de medio segundo: la derivada cruda de una velocidad que ya
       * viene muestreada da un vector de tendencia que baila, y un vector que
       * baila no enseña a anticipar nada.
       */
      const cruda = (nudos - this.nudosAntes) / dt;
      this.aceleracion = conRetardo(this.aceleracion, cruda, dt, 0.5);
    }
    this.nudosAntes = nudos;
  }

  /**
   * Lo que se lee en voz alta, cada tantos segundos.
   *
   * **Cada tanto y no en cada imagen**: una región viva que cambia sesenta
   * veces por segundo no se lee, se atasca — el lector empieza la frase, la
   * abandona y empieza otra, y quien escucha no se entera de nada. Cinco
   * segundos es más o menos lo que tarda en decirse, que es el único ritmo
   * que tiene sentido.
   */
  private cantar(d: DatosDelTablero, dt: number): void {
    if (!this.lectura) return;
    this.desdeLaLectura += dt;
    if (this.desdeLaLectura < ENTRE_LECTURAS) return;
    this.desdeLaLectura = 0;
    const rumbo = pad3(
      Math.round(
        (((d.estado.heading * GRADOS + (d.declinacion ?? 0)) % 360) + 360) %
          360,
      ) % 360,
    );
    this.lectura.textContent =
      `${Math.round(d.nudos)} nudos, ` +
      `${Math.round(d.pies / 10) * 10} pies, ` +
      `rumbo ${rumbo}`;
  }

  /**
   * **La GS de rodar**: grande, verde o ámbar, en tierra; y la pequeña de
   * apoyo, en el aire. Las dos no a la vez: es la misma velocidad. Ver
   * `rodajeEnTierra` en `cristal.ts`.
   */
  private rodaje(r: DatosDelTablero["rodaje"] | null, cifras: boolean): void {
    poner(this.pieza('[data-cristal="rodaje"]'), "visibility", r ? "visible" : "hidden");
    poner(this.pieza('[data-cristal="gs"]'), "visibility", r ? "hidden" : "visible");
    if (!r) return;
    this.seVe("gs-rodaje");
    const parte = parteDeLaBarra(r.nudos, r.escala);
    for (const relleno of this.todas<SVGElement>('[data-cristal="rodaje-relleno"]')) {
      poner(relleno, "width", n1(parte * Number(relleno.dataset.ancho)));
      relleno.classList.toggle("cr__rodaje-relleno--rapido", r.rapido);
    }
    // Y la marca de hasta dónde llenarla. Ver `barraDeRodaje`.
    const marca = parteDeLaBarra(r.toca, r.escala);
    for (const m of this.todas<SVGElement>('[data-cristal="rodaje-marca"]'))
      poner(m, "transform", `translate(${n1(marca * Number(m.dataset.ancho))} 0)`);
    const cifra = this.pieza('[data-cristal="rodaje-cifra"]');
    cifra?.classList.toggle("cr__rodaje-cifra--rapido", r.rapido);
    if (cifras) escribir(cifra, String(Math.max(0, Math.round(r.nudos))));
  }

  private texto(que: string, valor: string): void {
    if (!que) return;
    escribir(this.pieza(`[data-cristal="${que}"]`), valor);
  }

  /** **Lo que la cabina enseña del GPS**, o `null` con el GPS bien. Ver `ponerGps`. */
  private gps: AnuncioDelGps | null = null;

  /**
   * **El GPS como lo anuncia esta cabina** (ADR 0031, enmienda H26w): lo pone
   * el juego cuando cambia, y `update` lo pinta en cada vuelta, así que un
   * cuadro rehecho lo vuelve a enseñar. Ver `anuncioDelGps`.
   */
  ponerGps(a: AnuncioDelGps | null): void {
    this.gps = a;
  }

  /**
   * **El «LOI» y el «DR» del G1000**: junto al avioncito del HSI, encima del
   * de la carta, y las millas y la hora de llegada en ámbar mientras salen de
   * una posición a estima. Las piezas solo están en el de cristal; en los
   * demás no se encuentra ninguna y no se hace nada.
   */
  private elGps(): void {
    const a = this.gps;
    const hsi = this.pieza('[data-cristal="gps-hsi"]');
    if (hsi) {
      poner(hsi, "visibility", a?.hsi ? "visible" : "hidden");
      escribir(hsi, a?.hsi ?? "");
    }
    poner(this.pieza('[data-cristal="gps-carta"]'), "visibility", a?.enLaCarta ? "visible" : "hidden");
    const estima = !!a?.aEstima;
    for (const que of ["distancia", "eta"]) this.pieza(`[data-cristal="${que}"]`)?.classList.toggle("cr__aux--estima", estima);
  }
}

/** Cada cuánto se relee el cuadro en voz alta, en segundos. */
const ENTRE_LECTURAS = 5;

/**
 * **Cuántas veces por segundo se reescriben las cifras de apoyo**: la
 * velocidad sobre el suelo, los kilos, el régimen, el viento, las millas.
 *
 * Escritas en cada imagen, una cifra que baila entre 104 y 105 obligaba a
 * volver a maquetar y pintar su texto sesenta veces por segundo, y en el
 * cuadro abierto del teléfono eso se notaba en el fotograma. Ocho veces por
 * segundo es más de lo que se lee —una pantalla de verdad refresca sus
 * cifras a ese ritmo, justo para que se puedan leer— y la aguja de al lado
 * sigue moviéndose en cada imagen, que es lo que enseña la tendencia.
 */
const CIFRAS_POR_SEGUNDO = 8;

/** Cuántos nudos antes de la de nunca pasar se enciende el ámbar. */
const AVISA_CINCO_ANTES = 5;

/**
 * Desde qué altura sobre el suelo aparece el radioaltímetro, en pies.
 *
 * Dos mil quinientos, que es donde lo encienden los de verdad. Y por debajo de
 * doscientos se pone ámbar: ahí ya no es un dato, es un aviso.
 */
const DESDE_EL_RADIO = 2500;
/** Lo que tarda la aguja del FLI en seguir al modelo, s. Ver `Tablero.vms`. */
const SIGUE_EL_FLI = 0.4;
const YA_ES_BAJO = 200;

function pad3(g: number): string {
  return String(((g % 360) + 360) % 360).padStart(3, "0");
}

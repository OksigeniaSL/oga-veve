/**
 * El plan de vuelo: por dónde toca ir ahora y cómo se ve.
 *
 * Junta tres cosas que por separado no sirven de nada: el grafo del aeropuerto
 * —que sabe por dónde se va—, la máquina de fases —que sabe qué toca ahora— y
 * la pintura de la ruta —que es lo único de todo esto que ve quien juega.
 *
 * **La ruta se pinta en el suelo, no se cuenta.** Una flecha en el HUD o una
 * frase con la letra de la calle no le sirven a alguien de cuatro años. Una
 * raya de color en el asfalto que va desde las ruedas hasta donde hay que
 * llegar, sí: es la misma idea que el «follow me» de los aeropuertos de verdad,
 * el coche que sale delante del avión con un cartel.
 *
 * La existencia de este fichero es a propósito: `game.ts` ya tiene ochocientas
 * líneas y todo esto es una cosa sola con vida propia. Lo que `game.ts` ve son
 * cinco métodos.
 */

import { UNA_PASADA } from "./una-pasada";
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  RingGeometry,
  SRGBColorSpace,
} from "three";
import { laRedonda } from "./luces-de-posicion";
import { jalonar } from "./luces-de-rodadura";
import type { Aerodrome, Punto } from "./aerodrome";
import { aLaPolilinea, ANCHO_RODADURA } from "./aerodrome";
import { sinTemblor } from "./sin-temblor";
import { conMasa, velocidadDePerdida, type AircraftConfig } from "../flight/aircraft";
import {
  DE_TRANSPORTE,
  RECTA_LARGA,
  esDeLinea,
  vaALaPasarela,
  velocidadDeLaSalida,
  velocidadesEnTierra,
  type VelocidadesEnTierra,
} from "../flight/velocidades-en-tierra";
import {
  AIRE_ESTANDAR,
  type Aire,
  trueFromIndicated,
} from "../flight/atmosphere";
import {
  DIA_DE_TABLAS,
  pistaNecesariaHoy,
  pistaQueHaceFalta,
  porQueHoyMasPista,
  type PorQueMasPista,
  remontaHastaLaCabecera,
  type DiaDeDespegue,
  distanciaDeDespegue,
} from "../flight/carrera";
import { radioDeGiro } from "../flight/cabe";
import { DE_LADO_RODANDO } from "../flight/fdm";
import { ESPERA_MAXIMA } from "../flight/radio";
import { PuertaAsignada } from "./puerta-asignada";
import {
  acabaEnLaCalle,
  edificiosDePasarela,
  empujeDesdeElPuesto,
  entradaDelPuesto,
  esDeContacto,
  esPuestoDeContacto,
  saleConRemolque,
  salePorSuRayaConPotencia,
  rayaDeLado,
  rumboAlEdificio,
  rumboDeLaPintada,
  SIGUE_LA_RAYA,
  tuerceBajoElAvion,
} from "./remolque";
import { abiertoConElSol, admite, aproarDe, cumpleElAproar, deAviacionGeneral, delAipEn, dePorSusMedios, EN_ESE_PUESTO, ENTRANDO_EN_SU_PUESTO, ESPERA_AL_DE_AL_LADO, incompatiblesCon, llegaPorDe, puestoEn, rumboDeSuVuelta, saleDeFrente, saleDeSuVuelta, salePorPotencia, tramoDelSol, valeParaElEmpuje, vueltaDeSalida, type DelAip } from "./puestos-del-aip";
import { conLaRuedaEn, morroDe, ruedaDeMorroEn } from "./rueda-de-morro";
import { remolqueDesdeSuCalle, type RemolqueDesdeLaCalle } from "./remolque-hasta-la-calle";
import { empujaSobrePavimento, fueraDelPavimento, ruedasEn } from "./ruedas-en-el-empuje";
import { YA_EN_SU_SITIO } from "../flight/senalero";
import {
  aLaCaja,
  cajasDeLosTramos,
  construirGrafo,
  HOLGURA_DE_LA_CAJA,
  grafoPorSusCalles,
  pasandoElCruce,
  pavimentoDibujado,
  porLaPrimeraPuerta,
  porLaRectaDeSuCalle,
  precedidaDe,
  puestosEnElPavimento,
  rectaPorPavimento,
  rodajeEntre,
  rodajesDesde,
  type Grafo,
  type Ocupados,
  type Ruta,
  type Tramo,
} from "./rodaje";
import { delante, enEjesDePista, puntoDePista, traves } from "./rumbo";
import { hastaElUmbralDeToma } from "./umbral-desplazado";
import {
  cabeceraPorRumbo,
  calleDeLaBoca,
  desdeLaInterseccion,
} from "./salidas-por-interseccion";
import {
  dondeSeAcerca,
  porDelanteDe,
  tramoDeFrente,
  type QuienTieneElTramo,
} from "./tramo-de-frente";
import {
  GUION,
  PARADO,
  Vuelo,
  type Fase,
  type Paso,
  type Situacion,
} from "../flight/vuelo";
import type { FlightState } from "../flight/model";
import { conV1 } from "../flight/decide-con-v1";
import { LoRemontado } from "../flight/lo-remontado";

/**
 * Ancho de la raya que marca la ruta, m.
 *
 * **Medio metro.** Con cuatro parecía un río verde de orilla a orilla de la
 * calle; con dos **tapaba las letras pintadas en el asfalto**, que son justo
 * lo que hay que aprender a leer ahí: «la línea a seguir es gruesa y tapa las
 * marcas de la pista (las letras) y creo que eso es un elemento que el
 * jugador debe ver». Con uno y medio seguía siendo lo que más se veía del
 * suelo: «siempre me ha parecido muy invasiva, podría ser algo más estrecha y
 * bonita».
 *
 * Lo que la hace legible de lejos ya no es el ancho: son **las luces** que
 * lleva encima. Ver `SEPARACION_DE_LUCES`.
 */
const ANCHO = 0.5;

/**
 * Cada cuántos metros va una luz sobre la raya, m.
 *
 * **Es el «follow the greens» de los aeropuertos grandes**: luces verdes
 * empotradas en el eje de la calle de rodaje que la torre enciende solo por
 * delante del avión al que guía, tramo a tramo, y apaga por detrás. Quien
 * aprenda aquí a seguir la raya se encontrará lo mismo el día que ruede por
 * Heathrow o por Dubái, que es la regla de la casa: lo que se enseña es real.
 *
 * Siete y medio es la separación de las luces de eje en curva y en las zonas
 * de baja visibilidad; en recta de verdad van a quince, pero a quince, desde la
 * cabina de un teléfono, la fila se lee como puntos sueltos y no como camino.
 */
const SEPARACION_DE_LUCES = 7.5;

/** El radio de cada luz en el suelo, m: una bombilla de medio metro por lado. */
const RADIO_DE_LUZ = 0.5;

/**
 * Cuánta raya se enciende por delante del avión, m.
 *
 * Trescientos: lo que se rueda en medio minuto, y lo que cabe en pantalla desde
 * la cámara de persecución. Más allá quedan tenues —la ruta entera se sigue
 * viendo, para saber a dónde se va— y por detrás se apagan, que es lo que
 * hacen las de verdad: las que ya se pisaron no guían a nadie.
 */
const ENCENDIDO_POR_DELANTE = 300;

/** Lo que brillan las del fondo, de uno. Se ven, pero no llaman. */
const TENUES = 0.3;

/**
 * **Lo que se deja ver de la vuelta del back-taxi antes de darla**, m de ruta
 * pasada la media vuelta: un trozo, que diga «y de ahí, hacia allá». Ver
 * `hastaDondeSePinta`.
 */
const VER_DESPUES_DE_LA_VUELTA = 30;

/** Lo que mide cada luz en pantalla, en píxeles: su brillo, visto de lejos. */
const LUZ_EN_PANTALLA = 7;

/**
 * Cuánto se levanta la raya sobre el **terreno**, m.
 *
 * Cuarenta y cinco centímetros: justo por encima del pavimento, que sobresale
 * treinta y cinco del terreno aplanado.
 *
 * **Lo que la mantiene visible no es la altura, es el desplazamiento de
 * polígono.** Separar cosas coplanares subiéndolas funciona de cerca y falla
 * de lejos: con el fondo de profundidad repartido entre sesenta centímetros y
 * veintidós kilómetros, a doscientos metros ya no distingue medio metro y las
 * superficies se pelean fotograma a fotograma. Es lo que se veía como «el
 * suelo tiembla y salen parches», y subir más la raya no lo arregla — solo la
 * despega del asfalto y la deja flotando.
 */
const ALTURA = 0.45;

/** Las luces de la raya, para encenderlas según avanza el avión. */
interface LucesDeLaRaya {
  /** Dónde cae cada una, en metros de ruta desde el principio. */
  readonly s: Float32Array;
  /** La bombilla en el suelo: nueve vértices por luz, con su transparencia. */
  readonly bombillas: Float32BufferAttribute;
  /** Y su brillo en pantalla, uno por luz. */
  readonly brillos: Float32BufferAttribute;
  /** Cada cuántos índices empieza un tramo de la raya. Ver `apagarDetras`. */
  readonly acumulado: Float32Array;
  readonly raya: BufferGeometry;
}

/**
 * Los tres colores de la raya: **la línea de conducción**.
 *
 * Es el patrón de los juegos de coches —la *braking line* de Forza, la de Gran
 * Turismo— y contesta dos preguntas con una sola cosa: por dónde se va y a qué
 * velocidad. Verde donde se puede rodar, ámbar donde hay que aflojar, rojo
 * donde hay que parar.
 *
 * Sin esto, la raya era verde de punta a punta y quien la seguía no tenía
 * **ninguna** forma de saber si iba rápido o lento, ni que se acercaba a la
 * doble raya. Se lo preguntó la primera persona que jugó: «¿quién me indica si
 * voy muy rápido o lento en rodadura?». Nadie.
 *
 * No es el amarillo de rodadura: aquello es el aeropuerto y esto es tu ruta de
 * hoy. Confundirlos sería enseñar mal.
 */
/*
 * **Y en lineal, que es como los lee la tarjeta.** Los tres están escritos en
 * sRGB, que es como se eligen a ojo; un color de vértice se toma tal cual como
 * lineal, y sin sombreado encima salían lavados —el verde, casi menta, y las
 * luces casi blancas—. Con luz de escena no se notaba porque el sombreado los
 * oscurecía. El verde es el de las luces de eje de rodadura del propio
 * aeropuerto (`luces-de-rodadura.ts`): son lo mismo, y se ven igual.
 */
const enLineal = (hex: number): readonly [number, number, number] => {
  const c = new Color().setHex(hex, SRGBColorSpace);
  return [c.r, c.g, c.b];
};
const VERDE = enLineal(0x2fd36b);
const AMBAR = enLineal(0xe8b13a);
const ROJO = enLineal(0xc94a3d);

/**
 * **La barra de parada**: una fila de luces rojas de lado a lado de la calle
 * donde se corta tu raya por uno que viene de frente y tiene ese tramo.
 *
 * Es lo de verdad: donde se guía con las luces de eje —el «follow the
 * greens»—, delante de quien tiene que esperar no se apagan las verdes sin
 * más, se enciende una barra roja que dice «aquí se para» (OACI, Anexo 14,
 * vol. I, cap. 5, «Barras de parada»: luces rojas empotradas a lo ancho de
 * la calle, a no más de tres metros una de otra, que se ven desde quien se
 * acerca; el número del apartado, por verificar). La raya cortada sola
 * dejaba la pregunta abierta —¿se acabó el camino?—; la barra la contesta, y
 * se ve igual en los cuatro peldaños, sin leer nada. Ver `ponerLaBarra`.
 */
const BARRA_CADA = 3;

/** El rojo de la barra: el de las luces de parada, más vivo que el de la raya. */
const ROJO_DE_LA_BARRA = enLineal(0xff3a22);

/** Lo que se deja entre el morro y la barra al pararse, m. */
const MORRO_A_LA_BARRA = 4;

/**
 * La velocidad de rodaje en recta de un avión de línea, m/s: veinte nudos.
 *
 * **Ya no es la de todos.** Eran trece metros por segundo, veinticinco nudos,
 * para los seis aviones y en cualquier recta. Cada avión rueda ahora a lo de
 * su clase —ver `flight/velocidades-en-tierra.ts`—: veinte nudos en recta y
 * hasta treinta en las rectas largas un avión de línea, menos una avioneta.
 * Esto queda para quien necesita una sola velocidad sin saber de qué avión:
 * el coche del sígame mientras nadie le dice cuál sigue.
 *
 * Lo del aburrimiento —«es aburrido pasarse cuatro minutos en una pista, eso
 * un niño no lo aguanta»— no se arregla rodando más deprisa de lo que se rueda:
 * se arregla con lo que se rueda. Ver `puestoDeLlegada` y
 * `salidaPorDelanteQue`.
 */
export const CRUCERO = DE_TRANSPORTE.recta;

/*
 * **Cuánta pista hace falta lo dice el avión, no una constante.**
 *
 * Aquí había mil doscientos metros escritos a mano —casi el triple de lo que
 * corre el Pykasu— y en `aerodrome.ts` seiscientos para entrar y despegar.
 * Los dos son el primer avión de la flota con propina, y con dos avionetas eso
 * valía. Con seis aviones no: en La Palma la calle de rodaje muere en el medio
 * de una pista de dos mil doscientos, así que entrar por ahí deja mil cien por
 * delante — pista de sobra para el Pykasu y la mitad de lo que necesita el
 * JAZ 120. «Me hace despegar desde la mitad de la pista, vaya locos.»
 *
 * Ahora las dos cuentas salen de `flight/carrera.ts`, que integra la rodadura
 * de este avión con su empuje, su peso y su rozamiento. Para el Pykasu dan los
 * mismos seiscientos y mil doscientos de antes, así que **nada de lo que ya
 * estaba medido en los diez aeródromos cambia**; para el grande dicen que a
 * ese avión no se le entra por una intersección nunca, y se hace el back-taxi
 * hasta la cabecera como en la vida real.
 */

/**
 * Cuánto hay que apartarse del borde de la pista para esperar, m.
 *
 * Cuarenta: el punto de espera de un aeródromo pequeño está entre treinta y
 * cinco y cincuenta metros del eje, y lo que importa aquí es que el avión
 * quepa entero fuera con sitio de sobra para que la torre lo vea parado.
 */
const FUERA_DE_LA_PISTA = 40;

/**
 * Lo lejos que puede quedar un punto de espera publicado del asfalto que
 * conocemos, m.
 *
 * Cuarenta: el ancho de la boca de una calle donde se une a la pista. Más que
 * eso ya no es «nos falta el dibujo del trocito», es campo.
 */
const SALTO_A_LA_ESPERA = 40;

/**
 * Lo menos que se rueda de un puesto a la pista, m.
 *
 * Sesenta. Lo que esto descarta son los pares degenerados: un puesto y un
 * punto de espera que caen sobre el mismo nudo del grafo dan una «ruta» de dos
 * puntos y cero metros, que es la mejor de todas y va por encima de la hierba.
 *
 * **Estaba en doscientos y era demasiado**, con un argumento que sonaba bien
 * —«rodar es la lección, y una lección de veinte segundos no se aprende»— y
 * que en un aeródromo de verdad para avionetas es falso: en Yvytu Rape el
 * puesto está a ciento cincuenta metros del punto de espera porque **así son
 * esos campos**, y con el listón en doscientos el juego descartaba el
 * aeródromo entero y arrancaba el avión ya autorizado en la pista. De que la
 * ruta sea un camino y no un salto se encarga el enganche.
 *
 * **Y ya no descarta: prefiere.** Ver `parDeSalida`. Sesenta sigue siendo lo
 * que se quiere rodar, pero El Hierro no lo da —de sus nueve puestos al punto
 * de espera hay entre 37 y 59 metros, y es así de verdad— y un campo que no lo
 * da no puede quedarse sin ruta por ello.
 */
const LO_MINIMO_QUE_SE_RUEDA = 60;

/**
 * Dónde se da por hecho que el avión ha dejado de correr al aterrizar, m.
 *
 * Mil metros pasado el umbral —el de aterrizar, que con el umbral desplazado
 * no es la punta—. El Pykasu para en bastante menos, pero lo que
 * se busca con este número no es una toma concreta: es el sitio desde el que
 * se mide **cuánto se rueda hasta casa** al elegir el puesto.
 */
const TRAS_TOMAR_TIERRA = 1000;

/** Metros que tiene que quedar por delante para poder tomar una salida. */
const HUECO_PARA_GIRAR = 25;

/**
 * Con qué se frena para tomar una salida de pista, m/s². Ver
 * `salidaPorDelanteQue`.
 *
 * Un metro y medio por segundo cada segundo es una frenada de aterrizaje
 * tranquila —la de un freno automático en su punto más suave anda por ahí—.
 *
 * **Y a qué velocidad se toma ya no es un número para todas.** Eran ocho
 * metros por segundo, treinta por hora, tanto para una salida en ángulo recto
 * como para una rápida, que está hecha para dejar la pista a cincuenta nudos:
 * el juego pedía frenar hasta paso de calle para tomarla, y con eso la primera
 * salida útil quedaba siempre más lejos de lo que queda de verdad. Ahora cada
 * salida se toma a la suya —la rápida a la de su clave, la de ángulo a la de
 * viraje—, y un reactor que toca a setenta metros por segundo encuentra su
 * salida rápida donde la pone el aeropuerto. Ver
 * `flight/velocidades-en-tierra.ts`.
 */
const FRENADA_PARA_SALIR = 1.5;

/**
 * **Cuánto más allá de la boca hay que estar para habérsela pasado**, m,
 * además del radio de giro: media calle de rodaje y el chaflán de su boca.
 * Hasta ahí, girando, todavía se entra. Ver `seHaPasadoLaSalida`.
 *
 * Aquí estaba la frenada a fondo con la que se decidía si la salida que se
 * tenía delante «ya no daba» para girar, y con ella el «te pasaste» antes de
 * llegar a la boca —o al filo, mientras se giraba— en Pettirossi, Gran Canaria
 * y Tenerife Sur. Se dice cuando la pasada es evidente, no cuando una cuenta
 * la prevé.
 */
const PASADA_EVIDENTE = ANCHO_RODADURA / 2 + 15;

/**
 * Lo que tiene que apuntar el morro hacia el lado de la salida para ser un
 * giro hacia ella y no ir pista abajo, rad: cinco grados. Ver
 * `seHaPasadoLaSalida`.
 */
const RUMBO_DE_ENTRADA = (5 * Math.PI) / 180;

/**
 * A qué distancia de la raya va, como mucho, quien la sigue por una salida,
 * m: media calle, y mirando hacia donde ella va. Ver `vaPorLaRaya`.
 */
const TOMANDO_LA_SALIDA = ANCHO_RODADURA / 2;

/** Y a qué distancia se va encima de ella, m, mire hacia donde mire. */
const ENCIMA_DE_LA_RAYA = 5;

/** Lo que se aparta el morro de la raya en quien la sigue, rad: diez grados. */
const MIRANDO_A_LA_RAYA = (10 * Math.PI) / 180;

/**
 * Volviendo por la pista después de aterrizar: con qué se frena hasta el paso
 * de la media vuelta, m/s²; lo que se deja entre la vuelta y el final de la
 * pista, y lo que se deja entre las ruedas y el borde del asfalto. Ver
 * `vueltaPorLaPista`.
 */
const FRENADA_DE_RODAJE = 1;

/**
 * **Lo que se queda antes de la calle de otro** quien le da paso, m, además
 * de la separación de ala, que ya cuenta dónde empieza la calle. Ver
 * `paradaPorElTramo`.
 */
const ANTES_DEL_TRAMO = 5;

/**
 * **Lo que se aparta el coche del sígame del camino del que pasa**, m, al
 * esperar con quien guía: la semiala del más grande del tráfico y el margen de
 * ala. El coche no tiene alas que meter; el que pasa, sí. Ver
 * `paradaDelSigueme`.
 */
const EL_COCHE_SE_APARTA = 17 + 7.5;

/**
 * **A cuánto de donde se espera se dice que se da paso**, m de raya: a la
 * vista de la calle del otro y con tiempo de pararse sin clavarse. Antes es
 * hablar de algo que todavía no se ve; ver `dandoPasoA`.
 */
const SE_DICE_AL_ACERCARSE = 150;

/**
 * **Cada cuántos metros de raya se le da al tráfico la que te queda**: menos
 * que media calle, así que entre dos puntos no se pierde ninguna. Ver
 * `rutaReservada`.
 */
const PASO_DE_LA_RESERVA = 8;

/**
 * **Las fases en las que tu raya es un camino que has pedido rodar**, y por
 * eso nadie se mete de frente en ella: rodando a la pista, y de vuelta desde
 * que tocas. En el puesto, antes de arrancar, no: un avión que todavía no ha
 * pedido rodar no tiene la calle para él, y reservársela tendría al tráfico
 * esperando a alguien que a lo mejor tarda minutos. Ver `rutaReservada`.
 */
const RUEDA_POR_SU_RAYA: ReadonlySet<Fase> = new Set<Fase>([
  "rodando",
  "esperando",
  "aterrizado",
  "abandonando",
  "a-plataforma",
]);
const FIN_PARA_LA_VUELTA = 10;
const BORDE_DE_LA_VUELTA = 2;

/**
 * Lo más que puede volverse una salida contra el sentido del aterrizaje, en
 * grados.
 *
 * Cien: una salida en ángulo recto vale —hay calles que salen a noventa y dos
 * o noventa y tres grados según cómo esté dibujado el eje—, y una que obliga a
 * dar media vuelta no. En Los Rodeos, aterrizando por la 12, la E2 sale a
 * ciento setenta grados: se cogía porque ahorraba metros de calle, y el avión
 * rodaba doscientos cuarenta metros pista adelante, daba media vuelta sobre el
 * asfalto y deshacía doscientos hacia atrás, alejándose del coche que lo
 * esperaba. Una salida rápida se toma hacia donde se va.
 */
const GIRO_MAXIMO_DE_UNA_SALIDA = 100;

/** Cuánto de la calle se mira para saber hacia dónde sale, m. */
const PRIMER_TRAMO_DE_CALLE = 40;

/**
 * Hasta dónde del final de la pista se busca el apartadero de viraje, m. Ver
 * `raquetaDeLaCabecera`.
 */
const RAQUETA = 200;

/**
 * Lo cerca que tiene que estar una entrada de una boca permitida para ser
 * esa boca, m: las calles llegan a la pista en ramales, y cada ramal es un
 * nudo. Ver `sePuedeSalirDesde`.
 */
const MISMA_BOCA = 60;

/** Y lo que se aparta de la pista, m: más allá está la paralela. */
const RAQUETA_DE_LADO = 60;

/**
 * **Por dónde empieza el despegue.** Ver `PlanDeVuelo.comoSeSale`.
 */
export interface ComoSeSale {
  /**
   * `cabecera`: se entra por el principio de la pista; `interseccion`: se
   * entra a media pista y se despega desde ahí, sin remontar; `remonte`: se
   * rueda por la pista hacia atrás y se da la vuelta.
   */
  readonly desde: "cabecera" | "interseccion" | "remonte";
  /** Si el remonte llega hasta el final de la pista; si no, es un trozo. */
  readonly hastaElFinal: boolean;
  /**
   * La pista que queda por delante al soltar frenos, m: desde la cabecera o
   * la intersección, su TORA menos lo que se come alinearse (`alinearse`).
   */
  readonly porDelante: number;
  /** La calle por la que se llega a la pista, si tiene nombre. */
  readonly calle: string | null;
  /**
   * La TORA desde donde se entra, m: la publicada, contada desde el borde de
   * la calle y sin restar la alineación. Es la que dice la torre. Ver
   * `PistaDesdeLaBoca`.
   */
  readonly desdeLaEntrada: number;
  /**
   * La pérdida por alineación entrando por ahí, m: lo que va del principio de
   * esa TORA a donde el avión queda alineado en el eje. Ver `PistaDesdeLaBoca`.
   */
  readonly alinearse: number;
  /** La pista entera, m: la TORA desde la cabecera. */
  readonly entera: number;
  /** La que este avión necesita hoy, con su margen, m. Ver `pistaNecesariaHoy`. */
  readonly necesitaHoy: number;
  /** Por qué hoy necesita bastante más que en las tablas, si es así. */
  readonly porQue: PorQueMasPista | null;
}

/**
 * **La pista desde una boca: la que se publica y la que queda al alinearse**
 * (H41f). Ver `PlanDeVuelo.pistaDesdeLaBoca`.
 *
 * Son dos números y no uno porque de verdad son dos. La TORA de una
 * intersección se publica desde el borde de la calle —el que queda del lado
 * de la cabecera; así la cuenta la autoridad británica, CAP 168, cap. 3—, y
 * esa longitud declarada «no tiene en cuenta la alineación del avión en el
 * sentido del despegue»: quien despega le resta lo que se come girar hasta
 * quedar en el eje, la pérdida por alineación (AMC1 CAT.POL.A.205,
 * Reglamento (UE) 965/2012, que la pide para la entrada a noventa grados y
 * para la media vuelta en la pista). La torre dice la primera; la cuenta de
 * si basta se hace con la segunda.
 */
export interface PistaDesdeLaBoca {
  /** La TORA publicada desde ahí, m: la del AIP si la da, y si no, la del borde de la calle. */
  readonly tora: number;
  /** La pérdida por alineación, m: del principio de esa TORA al avión alineado en el eje. */
  readonly alinearse: number;
  /** La que queda por delante al soltar frenos, m: la TORA menos la alineación. Es la que decide. */
  readonly alSoltarFrenos: number;
}

/**
 * El coseno con el que un tramo de la raya ya va por el eje, recto: un grado.
 * Ver `pistaDesdeLaBoca`.
 */
const EN_LA_RECTA = Math.cos(Math.PI / 180);

/**
 * **La TORA desde una boca y lo que se come alinearse** (H41f), por la calle
 * `hastaElEje` —en coordenadas de fichero— que llega al eje en `along`. Ver
 * `PistaDesdeLaBoca`.
 *
 * Lo que se decía y lo que se tenía eran dos cosas. La torre daba la pista
 * desde el nudo del eje —725 m en la C de El Hierro con el JAZ 40—, la
 * cuenta de si bastaba usaba ese mismo número, y el avión soltaba frenos
 * con menos: 717,6 m con el piloto perfecto, porque para quedar en el eje
 * la raya redondea el codo y eso se come unos metros pasado el nudo. Ni lo
 * dicho era lo publicado ni la cuenta restaba la alineación.
 *
 * - **La TORA es la publicada.** `delAip` si el AIP la da para esa calle y
 *   esa cabecera —Los Rodeos, La Gomera; ver `desdeLaInterseccion`—, y si
 *   no, la que publicaría: desde el borde de la calle del lado de la
 *   cabecera, donde la calle se junta con el borde de la pista. Una entrada a
 *   menos de `EN_LA_CABECERA` del final es la de la cabecera: la pista entera.
 * - **La pérdida por alineación es de este avión y de esta entrada**: del
 *   principio de esa TORA a donde el avión queda en el eje siguiendo la
 *   raya, alisada como la alisa `ponerRuta` con el radio de giro del avión
 *   (`radio`). Como mucho, la de un codo de noventa grados: una calle que
 *   llega mirando a la cabecera es de remontar (`bocaDeEntrada`), y desde
 *   ella no se despega sin rodar hacia atrás.
 *
 * **Y es una sola para quien juega y para el tráfico** (H41g). El tráfico
 * decidía con la TORA desde el nudo y sin restar nada, así que con el mismo
 * avión y por la misma boca uno remontaba y el otro salía desde la calle:
 * dos reglas para lo mismo, y la torre diciéndole a cada uno una distinta.
 * Por eso vive fuera de `PlanDeVuelo`: ver `pistaDesde` en
 * `suelo-del-trafico.ts`.
 */
export function pistaDesdeLaBoca(
  pista: {
    readonly x: number;
    readonly z: number;
    readonly heading: number;
    readonly width: number;
    /** Entre umbrales, m. */
    readonly length: number;
  },
  along: number,
  hastaElEje: readonly Punto[],
  /** El radio de giro del avión, m: ver `radioDeGiro` en `flight/cabe.ts`. */
  radio: number,
  /** El ancho de la calle que pasa por un punto, m. Ver `anchoDeLaCalleEn`. */
  anchoDeLaCalle: (p: Punto) => number,
  /** La TORA que publica el AIP desde esa boca, m, o `null` si no la publica. */
  delAip: number | null,
): PistaDesdeLaBoca {
  const mitad = pista.length / 2;
  const semiancho = pista.width / 2;
  const enEjes = (x: number, z: number) => enEjesDePista(x, z, pista.x, pista.z, pista.heading);
  /*
   * Donde el eje de la calle cruza el borde de la pista, mirado desde el
   * nudo hacia atrás, y con qué ángulo: el borde de la calle cae medio
   * ancho de calle más atrás, y más cuanto más en diagonal llega.
   */
  let principio = along;
  for (let i = hastaElEje.length - 1; i > 0; i--) {
    const fuera = hastaElEje[i - 1]!;
    const a = enEjes(fuera[0], -fuera[1]);
    const b = enEjes(hastaElEje[i]![0], -hastaElEje[i]![1]);
    if (Math.abs(a.across) < semiancho || Math.abs(b.across) >= semiancho) continue;
    const u = (Math.abs(a.across) - semiancho) / (Math.abs(a.across) - Math.abs(b.across));
    const enElBorde = a.along + (b.along - a.along) * u;
    const largo = Math.hypot(b.along - a.along, b.across - a.across);
    const seno = largo > 0 ? Math.abs(b.across - a.across) / largo : 1;
    principio = enElBorde - anchoDeLaCalle(fuera) / 2 / Math.max(seno, 0.5);
    break;
  }
  if (along + mitad <= EN_LA_CABECERA) principio = -mitad;
  principio = Math.max(-mitad, Math.min(principio, along));
  /*
   * Y dónde queda alineado: donde empieza la recta final de la raya que se
   * va a seguir. Mirar solo el último tramo de la calle contra el eje daba
   * poco —3 m de menos en la C de El Hierro—: el chaflán llega por varios
   * codos, y la raya los redondea juntos.
   */
  const lejos = puntoDePista(pista, -Math.min(mitad - 60, along + 500));
  const { puntos } = alisarRuta(
    [...hastaElEje.map((p) => [p[0], -p[1]] as Punto), [lejos[0], lejos[1]]],
    undefined,
    Math.max(RADIO_CURVA / 2, radio),
  );
  /*
   * La recta final se mide contra sí misma y no contra el rumbo de la pista:
   * el nudo de la boca no siempre cae en el eje del juego —en la C de El
   * Hierro, a 4,6 m— y la raya se acerca a él a lo largo de quinientos
   * metros, como la que dibuja `alEjeDesde`.
   */
  const fin = puntos.at(-1)!;
  const antesDelFin = puntos.at(-2) ?? fin;
  const recta = Math.atan2(fin[1] - antesDelFin[1], fin[0] - antesDelFin[0]);
  let alineado = along;
  for (let i = puntos.length - 1; i > 0; i--) {
    const a = puntos[i - 1]!;
    const b = puntos[i]!;
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.01) continue;
    if (Math.cos(Math.atan2(b[1] - a[1], b[0] - a[0]) - recta) < EN_LA_RECTA) break;
    alineado = enEjes(a[0], a[1]).along;
  }
  alineado = Math.min(alineado, along + Math.max(RADIO_CURVA, radio));
  /*
   * **Y con la del AIP, la alineación se cuenta desde donde empieza la
   * suya**, que llega hasta el final de la pista como todas. En Los Rodeos
   * la E-2 entra a doce grados, como la salida rápida que es para la 30:
   * desde el borde de la calle en los datos de OpenStreetMap habría 2.705 m
   * por la 12, y el AIP publica 2.546, que empiezan unos treinta metros
   * pasado el sitio donde el avión ya queda alineado. Restarle a esa cifra
   * los ciento treinta metros del chaflán sería contarlos dos veces.
   */
  if (delAip !== null) principio = mitad - delAip;
  const tora = mitad - principio;
  const alinearse = Math.max(0, alineado - principio);
  return { tora, alinearse, alSoltarFrenos: tora - alinearse };
}

/**
 * El ancho de la calle que pasa por `p`, m: el de los datos, o el que se
 * dibuja si no lo traen. Ver `pistaDesdeLaBoca`.
 */
export function anchoDeLaCalleEn(aero: Aerodrome, p: Punto): number {
  let cerca = Infinity;
  let ancho = ANCHO_RODADURA;
  for (const calle of aero.taxiways) {
    const d = aLaPolilinea(p, calle.path);
    if (d < cerca) {
      cerca = d;
      ancho = calle.widthM ?? ANCHO_RODADURA;
    }
  }
  return ancho;
}

/**
 * Lo que tiene que quedar detrás de un remonte parcial para que compense no ir
 * hasta el final, m. Ver `vueltaDelBackTaxi`.
 */
const TROZO_QUE_NO_COMPENSA = 300;

/**
 * Lo menos que se remonta, m, cuando se remonta por entrar mirando a la
 * cabecera: menos es dar la vuelta pegado a la boca. Ver `vueltaDelBackTaxi`.
 */
const REMONTE_QUE_SE_ENTIENDE = 100;

/** Cómo se da la media vuelta del back-taxi. Ver `vueltaDelBackTaxi`. */
interface VueltaDelBackTaxi {
  readonly forma: "apartada" | "centrada" | "raqueta";
  /** Dónde se gira, a lo largo del eje, m: donde se deja de remontar. */
  readonly giro: number;
  /** Lo apartada del eje que va la raya de ida, m. */
  readonly lado: number;
  readonly radio: number;
  /** El apartadero, de la boca por la que se entra a la que devuelve a la pista. */
  readonly camino: readonly Punto[];
  /**
   * Si se remonta hasta el final de la pista o solo un trozo. Ver
   * `remontaHastaLaCabecera` en `flight/carrera.ts`.
   */
  readonly hastaElFinal: boolean;
}

/**
 * Lo lejos del final de la pista que puede llegar una calle y ser todavía la
 * de la cabecera, m: la que entra ahí da la pista entera, o casi, y no es una
 * salida por intersección. Ver `esperasPorInterseccion`.
 */
const EN_LA_CABECERA = 150;

/**
 * Lo que puede quedar un cruce por detrás de la punta de la pista y seguir
 * siendo su entrada, m: la calle que llega a la cabecera y la zona de viraje
 * de las que la tienen. Más allá ya no es la pista, es su prolongación. Ver
 * `esperasPorInterseccion`.
 */
const ANTES_DE_LA_PISTA = 400;

/**
 * Hasta dónde un punto de espera es de la pista que tiene al lado, m. Los de
 * verdad van a noventa del eje, o a ciento siete y medio con ILS de categoría
 * II o III. Ver `juntoALaPista`.
 */
const DE_SU_PISTA = 250;

/**
 * Cuánto de una salida de pista se mira para ver si se toma al revés, m: lo
 * que mide una salida rápida de la pista a su paralela. Ver
 * `salidaPorDelanteQue`.
 */
const BOCA_DE_LA_SALIDA = 250;

/** Una raya cortada a tantos metros de su principio. */
function hastaLosMetros(puntos: readonly Punto[], metros: number): Punto[] {
  const salida: Punto[] = [];
  let recorrido = 0;
  for (let i = 0; i < puntos.length; i++) {
    const p = puntos[i]!;
    if (i > 0) {
      const a = puntos[i - 1]!;
      const l = Math.hypot(p[0] - a[0], p[1] - a[1]);
      if (recorrido + l >= metros) {
        const t = l > 0 ? (metros - recorrido) / l : 0;
        salida.push([a[0] + (p[0] - a[0]) * t, a[1] + (p[1] - a[1]) * t]);
        return salida;
      }
      recorrido += l;
    }
    salida.push(p);
  }
  return salida;
}

/**
 * Hacia dónde sale una calle de un nudo: el vector unitario desde el nudo
 * hasta el punto de la calle a `PRIMER_TRAMO_DE_CALLE` metros, en coordenadas
 * del fichero (la Y al norte).
 */
export function haciaDondeSale(
  tramo: { readonly puntos: readonly Punto[] },
  nudo: Punto,
): readonly [number, number] | null {
  const pts = tramo.puntos;
  if (pts.length < 2) return null;
  const alPrincipio =
    Math.hypot(pts[0]![0] - nudo[0], pts[0]![1] - nudo[1]) <=
    Math.hypot(
      pts[pts.length - 1]![0] - nudo[0],
      pts[pts.length - 1]![1] - nudo[1],
    );
  const orden = alPrincipio ? pts : [...pts].reverse();
  let lejos = orden[orden.length - 1]!;
  for (const q of orden) {
    if (Math.hypot(q[0] - nudo[0], q[1] - nudo[1]) >= PRIMER_TRAMO_DE_CALLE) {
      lejos = q;
      break;
    }
  }
  const dx = lejos[0] - nudo[0];
  const dy = lejos[1] - nudo[1];
  const l = Math.hypot(dx, dy);
  return l < 1 ? null : [dx / l, dy / l];
}

/**
 * Si una calle sale de la pista hacia donde se va rodando, o casi: no más de
 * `GIRO_MAXIMO_DE_UNA_SALIDA` grados contra el rumbo de la carrera. El rumbo
 * es verdadero, en grados; la dirección, en coordenadas del fichero.
 */
export function saleHaciaDelante(
  direccion: readonly [number, number],
  rumbo: number,
): boolean {
  const h = (rumbo * Math.PI) / 180;
  // Hacia delante en el fichero es (sen h, cos h): la Y apunta al norte.
  const coseno = direccion[0] * Math.sin(h) + direccion[1] * Math.cos(h);
  return coseno >= Math.cos((GIRO_MAXIMO_DE_UNA_SALIDA * Math.PI) / 180);
}

/**
 * Lo estrecha que puede ser una pista y aun así admitir la media vuelta
 * **apartada** del back-taxi, m.
 *
 * Treinta y seis. Esa maniobra se rueda por una raya apartada del eje y se
 * vuelve **por el eje**, así que lo que separa la ida de la vuelta es esa
 * apartada: medio ancho menos cuatro metros de borde. Con treinta y seis
 * salen catorce, más que la envergadura de el Pykasu, y por debajo de eso
 * las dos rayas dejan de ser dos.
 *
 * Lo puso Yvytu Rape, que son dieciocho metros de hierba: ahí quedaban a
 * cinco, y medido con el banco el avión entraba, se enganchaba a la raya de
 * vuelta antes de haberse ido, daba media vuelta sobre sí mismo y se
 * plantaba. Ver #151.
 *
 * Y aquí ponía que en campos así «se entra donde muere la calle y se despega
 * con lo que queda», y eso era enseñar algo falso y peligroso: en La Gomera,
 * el JAZ 60 con cuatrocientos metros por delante. Por debajo de este ancho el
 * back-taxi se hace igual, con la media vuelta **centrada** —las dos rayas a
 * los dos lados del eje— o por el apartadero de la cabecera. Ver
 * `vueltaDelBackTaxi`.
 */
export const ANCHO_PARA_LA_VUELTA = 36;

/**
 * A cuántos grados del rumbo de despegue se da por acabada la media vuelta
 * del back-taxi.
 *
 * Treinta: pasado eso ya no se está girando sino corrigiendo, y lo que queda
 * es ponerse en el eje, que es la fase «alineando». Ver `situacion`.
 */
const YA_DIO_LA_VUELTA = 30;

/**
 * Pista que se procura dejar por delante al entrar, m.
 *
 * Cuatrocientos: el Pykasu despega en doscientos sesenta medidos en el banco,
 * así que esto es esa carrera con la mitad de propina. En una pista corta se
 * usa el cuarenta por ciento de lo que haya, que es lo que se puede prometer
 * sin empujar la entrada fuera del asfalto.
 */
const PARA_DESPEGAR = 400;

/**
 * Lo más que se rueda para ir a despegar, m.
 *
 * Setecientos: a velocidad de rodaje, minuto y medio largo. Es lo que aguanta
 * la paciencia de quien tiene cuatro años y todavía no ha volado.
 */
const LO_MAXIMO_DE_IDA = 700;

/** Cada cuánto se mira si la raya sigue sirviendo, s. */
const CADA_CUANTO_SE_REHACE = 2;

/**
 * La semiala del más grande del tráfico dibujado, m: el reactor, de treinta y
 * cuatro de envergadura. Ver `TIPOS` en `trafico.ts`. Con la del grande vale
 * para todos: sobra sitio con uno pequeño, y nunca falta.
 */
const SEMIALA_DEL_TRAFICO = 17;

/**
 * Lo que se dejan entre puntas de ala dos aviones que se cruzan en una calle,
 * m. El de la clave C de la OACI, como `MARGEN_DE_ALA` en `rodaje.ts`. Lo
 * mira también el banco de `salida-tapada.test.ts` para saber si uno parado
 * está a tu lado.
 */
export const MARGEN_ENTRE_ALAS = 7.5;

/**
 * **El sitio de un ala entre dos puestos.** OACI, Anexo 14, 3.13.6: en un
 * puesto de clave C —de 24 a 36 m de envergadura, la de un E170 o un 737—, 4,5 m
 * entre las puntas de las alas de dos aviones aparcados. Con dos aviones como
 * el que busca puesto, de centro a centro hacen su envergadura y esa holgura.
 *
 * Y con la envergadura de un fuselaje ancho no se mide, se para en la clave C:
 * sus puestos de OpenStreetMap son los mismos que los de dos aviones más
 * pequeños, solapados —R40 de Tenerife Sur está a seis metros de H38—, y
 * pidiéndole sesenta y cuatro metros de vecino a vecino no se quedaba con
 * ninguno.
 */
const ENVERGADURA_DE_CLAVE_C = 36;
const HOLGURA_DE_CLAVE_C = 4.5;

/**
 * Lo que separa a dos puestos que son el mismo sitio, m: un puesto grande
 * dibujado encima de dos pequeños, para usarlo cuando están libres.
 */
const SOLAPADOS = 8;

/**
 * **El hueco de la plataforma al que pertenece un puesto**, sacado de su
 * `ref`: el número sin la letra de detrás. «1», «1A» y «1A - 1» son el hueco
 * «1»; «H43» es el «H43». Sin `ref`, o con una que junta dos números
 * distintos, ninguno.
 *
 * Es como se pintan en España los puestos alternativos de un mismo sitio: el
 * AIP de El Hierro publica el 1 y el 1A, los dos con «MAX SPAN 28.6 m», y del
 * uno dice «INCOMP. 1A» y del otro «INCOMP. 1». Son el mismo hueco en dos
 * versiones —se usa uno o el otro, nunca los dos a la vez—, y contarlos como
 * vecinos dejaba la plataforma entera sin sitio para un ala de veintiséis
 * metros. Ver `mismoHueco`.
 */
export function huecoDeLaRef(ref: string | null): string | null {
  if (!ref) return null;
  const partes = ref.toUpperCase().split(/[^0-9A-Z]+/).filter(Boolean);
  const bases = new Set(partes.map((p) => p.replace(/(\d)[A-Z]$/, "$1")));
  return bases.size === 1 ? [...bases][0]! : null;
}

/**
 * **Si dos puestos son el mismo hueco**: se solapan —un puesto grande dibujado
 * encima de dos pequeños—, o son dos versiones del mismo puesto, con el mismo
 * número en la `ref` y más cerca que un ala de clave C. Con la distancia,
 * porque un «1A» de una terminal y un «1» de otra en un aeropuerto grande no
 * tienen nada que ver. Ver `huecoDeLaRef`.
 */
function mismoHueco(
  a: { readonly ref: string | null; readonly xy: Punto },
  b: { readonly ref: string | null; readonly xy: Punto },
): boolean {
  const d = Math.hypot(a.xy[0] - b.xy[0], a.xy[1] - b.xy[1]);
  if (d < SOLAPADOS) return true;
  const hueco = huecoDeLaRef(a.ref);
  return hueco !== null && hueco === huecoDeLaRef(b.ref) && d < ENVERGADURA_DE_CLAVE_C;
}

/**
 * **Si un puesto deja sitio a un ala de este tamaño**: el puesto más cercano,
 * sin contar los de su mismo hueco, está al menos a `hueco` metros. Ver
 * `puestosDeLinea` y `mismoHueco`.
 *
 * **Ni los que la tabla de la PDC no deja usar a la vez que él** (H164,
 * `incompatibles`, sus puntos): son el mismo sitio aparcado de otra manera. Del
 * 28 al 38 de Los Rodeos cada pareja está en una recta, a quince metros, una
 * mirando a la R y otra a la Z, y ninguno dejaba sitio al ala de un ATR.
 */
function conSitioParaElAla(
  puesto: { readonly ref: string | null; readonly xy: Punto },
  todos: readonly { readonly ref: string | null; readonly xy: Punto }[],
  hueco: number,
  incompatibles: readonly Punto[] = [],
): boolean {
  for (const o of todos) {
    /*
     * Primero lo lejos, que es una resta: el que está a más de `hueco` no
     * quita sitio sea o no del mismo hueco, y mirar el hueco es partir las
     * dos `ref`. En Barajas son 425 por 425.
     */
    if (!(Math.hypot(o.xy[0] - puesto.xy[0], o.xy[1] - puesto.xy[1]) < hueco)) continue;
    if (mismoHueco(puesto, o)) continue;
    if (incompatibles.some((q) => Math.hypot(q[0] - o.xy[0], q[1] - o.xy[1]) < 1)) continue;
    return false;
  }
  return true;
}

/**
 * **Las paredes de cada edificio del fichero, cerradas y con su caja**, para
 * medir los puestos contra ellas. Elegir la salida mide cada puesto contra
 * todos los edificios —lo lejos que queda de ellos la avioneta, si caben las
 * alas del de línea—, y en Barajas son 425 puestos por 295 edificios. Con
 * la caja se salta el que no puede contestar otra cosa, y contesta lo mismo:
 * ver la enmienda H23a del ADR 0028.
 */
interface Pared {
  readonly anillo: readonly Punto[];
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

function paredesDe(aero: Aerodrome): readonly Pared[] {
  const ya = PAREDES.get(aero);
  if (ya) return ya;
  const paredes: Pared[] = [];
  for (const e of aero.buildings ?? []) {
    if (e.polygon.length < 2) continue;
    const anillo = [...e.polygon, e.polygon[0]!];
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const [x, y] of anillo) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
    paredes.push({ anillo, x0, y0, x1, y1 });
  }
  PAREDES.set(aero, paredes);
  return paredes;
}

const PAREDES = new WeakMap<Aerodrome, readonly Pared[]>();

/** Lo que dista un punto de la caja de una pared, m; cero dentro. */
function aLaCajaDe(c: Pared, p: Punto): number {
  return Math.hypot(Math.max(c.x0 - p[0], 0, p[0] - c.x1), Math.max(c.y0 - p[1], 0, p[1] - c.y1));
}

/**
 * **Cómo aparca un avión de línea en un campo**, de mejor a peor:
 *
 * - `con-sitio`: hay puestos con sitio para sus alas aunque todos los de al
 *   lado estén ocupados. Es lo de un aeropuerto con plataforma de línea.
 * - `deja-libre-el-de-al-lado`: una plataforma pequeña, con los puestos
 *   pintados más juntos que sus alas. Ocupa uno y deja libre el de al lado,
 *   como lo aparca el señalero: el ala se mide contra los que están ocupados
 *   de verdad, y el tráfico no aparca luego a su lado. Ver `puestosDelTrafico`
 *   y `tuPuesto` en `trafico.ts`.
 * - `de-avioneta`: ni así; la regla de la avioneta. Con un avión que el campo
 *   admite —`cabeEn`—, no pasa en ninguno: lo mira `puestos-de-linea.test.ts`.
 */
export type ComoAparcaDeLinea = "con-sitio" | "deja-libre-el-de-al-lado" | "de-avioneta";

/**
 * **Lo que tienen que separarse los ejes de tu avión y uno del tráfico** en
 * las calles, m: tu semiala, la del más grande del tráfico y el margen de ala.
 *
 * Es una regla y no un número suelto, porque la usan los dos lados: tu raya
 * rodea a un parado a esta distancia —ver `ocupadosAhora`— y el tráfico que
 * rueda no se te acerca a menos de ella —ver `cedeA` en `trafico.ts`—. Si
 * cada uno llevara la suya, uno se pararía a cuarenta metros y el otro
 * pasaría a treinta.
 */
export function separacionEnTierra(envergadura: number): number {
  return envergadura / 2 + SEMIALA_DEL_TRAFICO + MARGEN_ENTRE_ALAS;
}

/**
 * **El hueco que se deja al de delante en la cola de salida**, m, de borde a
 * borde: entre la cola del uno y el morro del otro, contados con la semiala
 * de cada uno como largo. Treinta: sitio para que el de delante gire al
 * entrar en la pista sin que el de detrás tenga que moverse, y fuera de lo
 * peor del chorro de su motor. Ver `hastaElDeDelante`.
 */
const HUECO_EN_LA_COLA = 30;

/**
 * **Lo que se espera detrás de uno que no se mueve**, s, antes de dejar de
 * esperarle y buscar otro camino. Es `ESPERA_MAXIMA` de la radio: lo más que
 * pasa entre dos llamadas de un mismo vuelo, o sea lo más que puede tardar la
 * torre en darle la orden al de delante. Pasado eso ya no se la va a dar —su
 * vuelo se acabó en la frecuencia, o se quedó colgado—, y una cola que no
 * avanza nunca es un juego colgado para quien espera en ella. Ver
 * `hastaElDeDelante`.
 */
const PACIENCIA_EN_LA_COLA = ESPERA_MAXIMA;

/**
 * Lo cerca de donde se le dejó de esperar que tiene que seguir uno de la cola
 * para ser el mismo, m: el que se ha movido más que esto ya avanza, y vuelve
 * a contar.
 */
const YA_NO_SE_LE_ESPERA = 10;

/**
 * Lo que cuesta de más, en metros, salir de la pista por una calle en la que
 * hay un avión parado. Un kilómetro: se rueda hasta la siguiente salida antes
 * que meterse por esa, y solo se coge si no hay otra.
 */
const SALIDA_OCUPADA = 1000;

/**
 * Y lo que cuesta de más una salida desde la que se vuelve por la pista, m:
 * más que una ocupada. Ver la pasada de «todas» en `salidaPorDelanteQue`.
 */
const VOLVER_POR_LA_PISTA = 2 * SALIDA_OCUPADA;

/**
 * **Y lo que cuesta de más una salida desde la que, para llegar al puesto, hay
 * que volver a pisar una pista** —cruzarla o rodar por ella—, m.
 *
 * Diez kilómetros: más que cualquier pista entera y que las otras dos juntas,
 * así que cualquier salida por delante que no cruce gana a todas las que
 * cruzan; y si cruzan todas —un campo con la plataforma al otro lado de otra
 * pista—, gana la primera, como siempre. Ver `vuelveAPisarUnaPista`.
 */
const CRUZAR_UNA_PISTA = 10 * SALIDA_OCUPADA;

/** Cada cuánto se mira si la raya pisa una pista, m. Ver `vuelveAPisarUnaPista`. */
const CADA_CUANTO_SE_MIRA_LA_PISTA = 5;

/**
 * A partir de cuántos metros de la raya se considera que ya no vas por ella, m.
 *
 * Veinticinco: más de media calle de rodaje. Menos que eso es ir por la raya
 * torcido, que no es motivo para recalcular nada.
 */
const LEJOS_DE_LA_RAYA = 25;

/**
 * Y cuánto se le perdona al **destino** de la ruta de entrada, m.
 *
 * Cuatrocientos, que es mucho a propósito: el destino es un punto del eje de
 * la pista y los nudos de la pista solo están donde se le cose una calle, así
 * que puede quedar a doscientos metros del más cercano. El trozo que los une
 * va por el eje, o sea por asfalto, y por eso aquí sí se puede ser generoso.
 */
const HASTA_EL_EJE = 400;

/**
 * Aceleración y frenada cómodas rodando, m/s².
 *
 * Estaba en 0,9, que es una cifra de autobús con gente de pie, y con las dos
 * pasadas del perfil de velocidad eso se nota mucho: para volver de un codo a
 * velocidad de crucero hacían falta setenta y cuatro metros, así que en una
 * plataforma con codos cada treinta el avión no levantaba de los seis metros
 * por segundo en todo el rodaje. Con 1,6 —lo que frena un coche sin que se
 * caiga nada del asiento— son cuarenta metros, y entre codo y codo se
 * recupera.
 */
const FRENADA = 1.6;

/**
 * El radio con el que se redondean los codos de la ruta, m.
 *
 * El grafo de rodaje da esquinas de verdad: dos rectas que se encuentran en un
 * punto y giran noventa grados de golpe. Un avión no hace eso, y la raya
 * tampoco debería pedirlo. Dieciocho metros es un giro que un ligero toma
 * cómodo, y es lo que hace que la curva **se pueda seguir** en vez de tener que
 * adivinarla.
 */
const RADIO_CURVA = 18;

/** Lo que puede quedar la punta de una línea de entrada del eje de su calle, m: se dibuja hasta él. */
const JUNTO_A_LA_CALLE = 3;

/** Hacia dónde va un rumbo en los ejes del grafo, que tiene la y al norte. */
const enElGrafo = (rumbo: number): Punto => [Math.sin(rumbo), Math.cos(rumbo)];

/**
 * A cuánto de donde la raya da la vuelta en seco, m, y con cuánto del morro hacia donde sigue, el
 * empuje ya está donde la ruta empieza: lo que se pasa de ella el tractor es la mitad, y el giro a
 * la calle se acaba antes. Ver `empiezaDondeAcabaElEmpuje`.
 */
const EN_LA_VUELTA = 6;

/**
 * Cómo tiene que quedar la raya que traía del puesto para que la de rodar siga por ella al acabar el
 * empuje: a menos de tres metros del eje del avión —lo que se le pide al tractor, `quedaSobreLaRaya`—,
 * hacia donde mira con cinco grados, y entre uno y ochenta metros por delante. Ver `acabaElEmpuje`.
 */
const EN_EL_EJE = 3;
const SIGUE_POR_EL_EJE = Math.cos((5 * Math.PI) / 180);
const DELANTE_DEL_MORRO = 1;
const HASTA_DONDE_SE_BUSCA = 80;
const HACIA_DONDE_SIGUE = Math.cos((20 * Math.PI) / 180);

/** De cuántos puestos, de los más cercanos, se mira lo que se rueda por las calles que publica el AIP. Ver `puestoDeLlegada`. */
const MIRA_POR_LAS_SUYAS = 12;

/**
 * Hasta dónde del puesto del que se sale por delante no se ha llegado todavía a la calle de plataforma, m
 * (H95): en Tenerife Sur, de la parada de la segunda línea a su eje hay cincuenta y seis.
 */
const HASTA_SU_CALLE = 60;

/** Lo que puede apartarse de la raya de un puesto que da la vuelta un punto de la ruta que va por ella, m (H149). */
const SOBRE_SU_VUELTA = 0.5;

/**
 * Lo que puede apartarse de su vuelta de salida pintada el avión que va por ella para seguirla al recalcular, m (H150):
 * lo que se abre en las esquinas pintadas quien las tuerce con su radio de giro. A más, ya no va por ella.
 */
const SOBRE_SU_VUELTA_DE_SALIDA = 3;

/**
 * **Lo que queda de una línea desde el punto suyo más cercano a `p`**, si está a menos de `cerca`: ese punto y los que
 * siguen. `null` si no pasa cerca, o si ya no queda nada de ella. Los dos, en los mismos ejes.
 */
function loQueQuedaDe(linea: readonly Punto[], p: Punto, cerca: number): Punto[] | null {
  let mejor: { d: number; i: number; q: Punto } | null = null;
  for (let i = 1; i < linea.length; i++) {
    const [a, b] = [linea[i - 1]!, linea[i]!];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
    const q: Punto = [a[0] + dx * t, a[1] + dy * t];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (d <= cerca && (!mejor || d < mejor.d - 1e-6)) mejor = { d, i, q };
  }
  if (!mejor) return null;
  const resto = [mejor.q, ...linea.slice(mejor.i)];
  const fin = resto.at(-1)!;
  return Math.hypot(fin[0] - mejor.q[0], fin[1] - mejor.q[1]) > 1 ? resto : null;
}

/**
 * A cuánto por delante de quien rueda por sus medios tiene que quedar una puerta de la plataforma para
 * tomarla, m: de su centro, con el morro a unos quince. El tráfico, igual. Ver `porLaPrimeraPuerta`.
 */
export const DELANTE_DE_QUIEN_RUEDA = 20;

/** Lo que se rueda de más por la puerta que se llevaba antes de darla por pasada, m: con la de antes o la siguiente se llega casi igual. */
const YA_LA_HA_PASADO = 40;

/** Cuántos puestos más prueba el plan si del elegido se sale mal: ver `saleMal`. */
const OTROS_SI_SALE_DE_LADO = 8;

/**
 * A partir de qué giro un codo de la ruta es una media vuelta, en radianes.
 *
 * Ciento cincuenta grados. Por debajo es una esquina cerrada —la salida de
 * una calle que sale cruzada— y se redondea como todas; por encima, el
 * filete de un codo deja de tener sentido y se dibuja la vuelta entera. Ver
 * `redondear`.
 */
const MEDIA_VUELTA = (150 * Math.PI) / 180;

/**
 * **Cuánto por detrás de la boca tiene que dejar la pista una salida para ir
 * hacia atrás**, m: más que la media calle y el chaflán de una boca. Por
 * debajo, lo que vuelve es el dibujo de los datos —el nudo de la boca unos
 * metros más allá de donde la calle deja la pista— y no la salida. Ver
 * `sinGanchoAlSalir`.
 */
const SALIDA_AL_REVES = 15;

/**
 * Aceleración lateral cómoda en tierra, m/s².
 *
 * De aquí sale la velocidad de cada curva: `v = √(a·r)`. Es la misma cuenta que
 * usa un coche para saber a qué velocidad entra en un peralte, y tiene la
 * ventaja de que **no depende de cómo esté troceada la ruta**. Antes la
 * velocidad salía del ángulo de cada vértice, y eso significaba que redondear
 * un codo —repartir el mismo giro entre veinte puntos— lo convertía en recta a
 * ojos del cálculo. El radio no se deja engañar.
 *
 * **Estaba en 1,2 y era una cifra de coche de línea.** El propio modelo de
 * vuelo tolera seis metros por segundo al cuadrado rodando —ver
 * `DE_LADO_RODANDO`—, así que el plan pedía ir cinco veces más despacio de lo
 * que el avión aguanta, y cada codo de la ruta se tomaba a paso de peatón. Con
 * 2,5 una curva de dieciocho metros se toma a siete y medio y una de cuarenta,
 * a la velocidad de crucero, que es como se rueda de verdad.
 */
const LATERAL = 2.5;

/**
 * **Hasta qué radio una curva es un viraje**, m: ahí se rueda a la velocidad
 * de viraje de cada avión —diez nudos uno de línea—, que es lo que pide el
 * manual antes de cualquier giro de más de treinta grados. Por encima es una
 * curva suave de la calle, y su velocidad sale de la cuenta del radio.
 *
 * Aquí había un suelo de seis metros por segundo, «por debajo, una curva
 * parece una parada»; diez nudos son cinco y pico, y una curva a diez nudos
 * no parece una parada: es como se gira.
 */
const ES_UN_VIRAJE = 60;

/**
 * Y desde qué radio un punto ya es recta, m: por encima, la cuenta del radio
 * deja ir más deprisa que la recta larga.
 */
const YA_ES_RECTA = 150;

/**
 * Cuánto de la ruta se cuenta como la boca de la salida de pista, a cada lado
 * de donde la ruta deja el eje, m: lo que mide el redondeo de ese codo.
 */
const BOCA_DE_LA_RUTA = 30;

/**
 * Lo más largo que se deja un tramo de la raya, m.
 *
 * El color va en los vértices y la tarjeta gráfica lo interpola por el medio,
 * así que **un tramo largo es una degradación larga**. En Tenerife el último
 * iba de un vértice al siguiente en novecientos treinta y cinco metros: el rojo
 * de la doble raya se repartía por casi un kilómetro de rodadura y lo que se
 * veía no era ni verde ni rojo, era un salmón uniforme que no dice nada. El
 * aviso de parar tiene que aparecer donde hay que parar.
 *
 * Veinticinco metros es también lo que hace que el color se lea como un semáforo
 * y no como un degradado. Cuesta unos ochenta vértices por ruta, que a estas
 * alturas no es nada.
 */
const PASO_MAXIMO = 25;

/** Por encima de esto respecto a lo que toca, se avisa de que se va rápido. */
const MARGEN = 1.6;

/**
 * El colchón de la cuenta de frenada, **en segundos**.
 *
 * Sin él, el aviso salta exactamente cuando ya no queda margen, que es tarde:
 * hay que enterarse, decidir y mover la mano, y eso es un segundo y medio.
 *
 * Eran quince metros fijos —ese segundo y medio a velocidad de rodaje—, y un
 * colchón en metros no se encoge con la velocidad: a menos de quince metros
 * de la doble raya no cabía nada, y cualquiera que se moviera iba «rápido»,
 * también quien se arrimaba a paso de persona, que es justo como se llega a
 * una doble raya. Lo que se tarda en reaccionar es tiempo; en metros es lo
 * que se recorre mientras tanto, y a paso de persona es poco.
 */
const REACCION = 1.5;

/**
 * A cuántos metros del final la ayuda de dirección suelta el mando, m.
 *
 * De aquí adentro ya se ve la doble raya pintada en el suelo y parar encima es
 * lo que hay que aprender. Y sobre todo: apuntando a un punto que ya se ha
 * pasado, la ayuda manda girar a buscarlo eternamente.
 */
const LLEGADA_SIN_AYUDA = 25;

/**
 * A qué distancia de la raya la ayuda de dirección deja de ayudar, m.
 *
 * Una calle de rodaje y su margen. Más lejos que eso, uno no se ha desviado:
 * está en otro sitio, y llevarlo de vuelta a la fuerza no es ayudar.
 */
const SIN_AYUDA_FUERA = 60;

/**
 * Lo más que puede mandar la ayuda de dirección, de 0 a 1.
 *
 * Sin tope, este proporcional pedía **alerón a fondo a veinte metros de la
 * raya**, y en una curva con el mando suelto el desvío crece solo: corregir el
 * desvío y girar por ti pasaban a ser la misma cosa.
 *
 * El número salió de medir con `scripts/verificar-asistencia.mjs`, que rueda
 * sin tocar nada y anota cuánto se aparta cada peldaño. Con y sin tope,
 * Guyrami da el mismo desvío —catorce metros de máximo, once al final—, así
 * que el tope no le quita nada a quien lo necesita: lo que quita es el alerón
 * a fondo del que se ha ido lejos, que es de donde salía la sensación del imán.
 *
 * Y de paso quedó medido que **Guyrami no cumple su promesa**: catorce metros
 * es fuera de la calle, y ese peldaño existe para llevarte. Eso es otro
 * arreglo y tiene su issue.
 */
const TOPE_DE_AYUDA = 0.7;

/**
 * Cuánto acercamiento a la raya cuenta el amortiguador, como mucho, m/s.
 *
 * Dos. No es un ajuste fino: es lo que separa amortiguar de estrellarse. Cerca
 * de una plataforma la ruta hace codos cerrados, el error de rumbo contra el
 * tramo más próximo es enorme, y sin tope el término se dispara y manda girar
 * al lado que no. Ver `asistencia`.
 */
const TOPE_DE_ACERCAMIENTO = 2;

/**
 * A partir de qué error de rumbo la ayuda deja de ayudar, en radianes.
 *
 * Ciento veinte grados. Por debajo es una curva de calle de rodaje —cerrada,
 * pero una curva—; por encima ya no se está corrigiendo un rumbo, se está
 * pidiendo media vuelta, y eso no lo hace una ayuda: lo hace quien pilota. Ver
 * `asistencia`.
 *
 * **Estaba en setenta, y setenta prohíbe la curva que hay que dar.** La salida
 * de un puesto a su calle es una esquina de noventa grados largos —medida en
 * Pettirossi, noventa y seis— así que el guardia se disparaba justo ahí y la
 * ayuda callaba en la primera curva del rodaje. Una esquina de noventa grados
 * es lo más corriente que hay en un aeropuerto; media vuelta es lo que se
 * acerca a ciento ochenta.
 *
 * Y lo que este número protegía —la pirueta al pasar la boca de la salida, con
 * el avión girando sobre sí mismo y retrocediendo por la pista— hace tiempo
 * que lo protege algo mejor y en el sitio que le toca: la autoridad de la rueda
 * de morro cae con la velocidad, que es física y no una regla de ayuda. Ver
 * `arcade-rodaje.test.ts`. Aquí solo queda el caso de verdad: el punto de la
 * ruta que toca ha quedado a la espalda.
 */
export const VUELTA_EN_U = (120 * Math.PI) / 180;

/**
 * **A qué distancia se mira dentro de una media vuelta de la raya**, m, de la
 * más larga a la más corta. Ver `asistencia`.
 *
 * Diez, seis y tres: una media vuelta de radio de giro de avioneta —de cuatro
 * a nueve metros— tiene medio perímetro de trece a veintiocho, así que la
 * primera que cae por delante está dentro de la curva y no pasada.
 */
const MIRADAS_EN_LA_VUELTA = [10, 6, 3] as const;

/**
 * Cuánto se puede estar de la raya para que su media vuelta se tome, m.
 *
 * Veinte, media pista y algo. Una media vuelta se da a lo ancho de la pista,
 * y quien llega a ella algo rápido se abre: medido en Estigarribia, con el
 * gas a fondo y la verde, el JAZ 20 entraba en la vuelta del back-taxi y a
 * los nueve metros de la raya —con ocho de límite— la ayuda soltaba y el
 * avión se iba recto por la hierba. Más lejos que esto ya no se va por la
 * raya, y lo que haya detrás no es una vuelta suya.
 */
const EN_LA_RAYA_PARA_VOLVER = 20;

/**
 * El error de rumbo para ir de un sitio a otro, en radianes y entre ±π.
 *
 * Suelto y exportado porque es la cuenta con la que la ayuda de rodaje decide
 * si lo que tiene delante es una curva o una media vuelta, y esa decisión se
 * comprueba sin navegador. Ver `VUELTA_EN_U` y `asistencia`.
 */
export function errorDeRumbo(
  desde: Punto,
  rumbo: number,
  hacia: Punto,
): number {
  const quiero = Math.atan2(hacia[0] - desde[0], -(hacia[1] - desde[1]));
  let e = quiero - rumbo;
  while (e > Math.PI) e -= Math.PI * 2;
  while (e < -Math.PI) e += Math.PI * 2;
  return e;
}

/**
 * **Por dónde deja la pista una ruta de vuelta**: cuántos metros de ella van
 * por la pista hasta la boca de la salida, y a qué velocidad se toma esa
 * salida, m/s. Ver `calcularVelocidades`.
 */
export interface SalidaDeLaRuta {
  readonly porLaPista: number;
  readonly velocidad: number;
}

export interface Vista {
  readonly fase: Fase;
  readonly clave: string;
  readonly icono: string;
  readonly luzVerde: boolean;
  /** La letra de la calle por la que toca ir, si la hay. */
  readonly letra: string | null;
  /** A qué velocidad habría que ir aquí, m/s. */
  readonly velocidadSugerida: number;
  /**
   * **Lo más que rueda este avión**, m/s: lo de su recta larga, o lo de la
   * salida rápida por la que va su ruta si es más. Ver
   * `flight/velocidades-en-tierra.ts`.
   */
  readonly velocidadMaxima: number;
  /**
   * A qué velocidad se toma la salida de pista por la que va la ruta, m/s, si
   * va por una. Ver `laSalida`.
   */
  readonly velocidadDeSalida?: number;
  /** Va bastante más rápido de lo que toca. */
  readonly rapido: boolean;
  /** Metros que faltan para el final del tramo actual. */
  readonly restante: number;
  /**
   * Metros del avión a la raya verde.
   *
   * Se saca aquí porque **salirse de la ruta no cambia de fase pero sí cambia
   * lo que hay que decirte**: la máquina de estados no retrocede —eso hacía que
   * el tutor se contradijera cada dos segundos— y en cambio esto sí sirve para
   * avisar de que hay que volver a la línea.
   */
  readonly fuera: boolean;
  readonly cambio: boolean;
  /** Se acaba de entrar en la pista sin permiso. */
  readonly saltoLaLuz: boolean;
  /** Se acaba de empezar la carrera sin remontar. Ver `vigilarElRemonte` en `flight/vuelo.ts`. */
  readonly sinRemontar: "basta" | "noBasta" | null;
  /**
   * Se acaba de empezar la carrera sin la autorización de despegar. Ver
   * `vigilarLaCarrera` en `flight/vuelo.ts`.
   */
  readonly sinAutorizacion: boolean;
  /** La lección de rodar, terminada: parado en la doble raya. */
  readonly leccionHecha: boolean;
  /**
   * En la pista y con el morro hacia donde se despega, a menos de
   * `MIRANDO_LA_PISTA`: la vuelta de entrar ya está dada. Lo mira el tope de
   * rodaje de Guyrami. Ver `entraConElJuego` en `flight/tope-de-rodaje.ts`.
   *
   * **Y una vez dada, dada**: deja de valer solo con otra vuelta de verdad,
   * más de `YA_DIO_LA_VUELTA`. Ver `yaMiraLaPista`.
   */
  readonly mirandoLaPista: boolean;
}

/**
 * **Cuánto puede apartarse el morro del rumbo de la pista para darla por
 * encarada**, en grados.
 *
 * Ocho, los mismos que pide la fase de despegar, pero sin sus doce metros de
 * eje: es haber acabado de girar hacia la pista, esté el avión donde esté de
 * lo ancho. Se probó con treinta y era pronto: con el gas a fondo, el avión
 * que acababa de encarar la pista salía disparado con el giro a medias, a la
 * ayuda de rodaje no le daba tiempo y se iba de la pista en nueve campos de
 * dieciocho. Medido con `verificar-verde-sin-volante`.
 */
export const MIRANDO_LA_PISTA = 8;

/**
 * Las fases en las que se rueda por una calle y tiene sentido pedir despacio.
 *
 * No están las de la pista —autorizado, alineando, despegando, comprometido,
 * aterrizado— porque ahí la velocidad es la lección, ni las del aire.
 */
const RODANDO_DE_VERDAD: ReadonlySet<Fase> = new Set<Fase>([
  "arrancando",
  "rodando",
  "esperando",
  "abandonando",
  "a-plataforma",
  /*
   * Y el back-taxi, que se rueda por la pista pero es rodaje: llegar deprisa
   * a la media vuelta del final es salirse de la pista. Donde el juego lleva
   * el gas no se riñe —ver `laVelocidadEsDelJuego`—; donde lo llevás vos, se
   * avisa como en cualquier curva.
   */
  "back-taxi",
]);

/**
 * Si se rueda **más deprisa de lo que toca**: más que la velocidad de aquí con
 * su margen, o más de lo que se puede parar en lo que queda de ruta: lo que se
 * recorre reaccionando y lo que se recorre frenando. Ver el porqué de cada
 * cosa donde se usa, en `paso`, y el colchón en `REACCION`.
 *
 * **Y parado no se va rápido.** Con el colchón en metros fijos, a menos de
 * quince de la doble raya la cuenta de frenada daba «rápido» también a cero
 * por hora: con el avión quieto en el punto de espera, «más despacio» cada
 * seis segundos. Se tapó con lo de parado, y seguía igual para quien se
 * arrimaba despacio, que es lo que se pide ahí. Con el colchón en tiempo,
 * parado no hay nada que recorrer, y despacio casi nada.
 */
export function vaRapido(
  fase: Fase,
  porElSuelo: number,
  sugerida: number,
  restante: number,
): boolean {
  if (!RODANDO_DE_VERDAD.has(fase) || porElSuelo < PARADO) return false;
  const paraParar =
    porElSuelo * REACCION + (porElSuelo * porElSuelo) / (2 * FRENADA);
  return porElSuelo > sugerida * MARGEN + 2 || paraParar > restante;
}

/** A cuántos metros de la raya verde se considera que uno se ha salido. */
const FUERA_DE_RUTA = 30;

/**
 * Cuánto se le perdona retroceder, además de lo que el avión se ha movido.
 *
 * Dos metros: lo que puede bailar la proyección entre fotogramas por las
 * curvas redondeadas de la ruta y por el propio muestreo. No es una tolerancia
 * a equivocarse, es el ruido de la cuenta.
 */
const HOLGURA_DEL_AVANCE = 2;

/**
 * Cuánto puede adelantarse el avance, además de lo movido, sin salir de su
 * tramo, m.
 *
 * Treinta: más que lo que una curva redondeada alarga la ruta frente a su
 * cuerda en un fotograma, que es lo que obligó a no frenar el avance hacia
 * delante, y mucho menos que el salto al tramo de vuelta de un back-taxi, que
 * son cientos. Ver `avanzarEnRuta`.
 */
const ADELANTO_EN_SU_TRAMO = 30;

/**
 * Hasta qué distancia de su tramo se da por hecho que el avión sigue por él,
 * m.
 *
 * Veinte: más que lo que separa la ida de la vuelta en un back-taxi —ocho
 * metros con el JAZ 90, quince con el Pykasu— y menos que lo que hace falta
 * para rehacer la ruta por haberse ido de ella. Ver `LEJOS_DE_LA_RAYA`.
 */
const SIGUE_EN_SU_TRAMO = 20;

/**
 * Cuánta raya se mira a cada lado del avance para corregir la deriva, m. Ver
 * `asistencia`.
 */
const CERCA_DEL_AVANCE = 40;

/** Por dónde va el avión en su ruta. */
export interface EnLaRuta {
  /** Metros de ruta recorridos hasta el punto más cercano. */
  readonly recorrido: number;
  /** Y los que quedan. */
  readonly restante: number;
  /** A qué distancia queda la raya, en perpendicular. */
  readonly aLaRaya: number;
}

/**
 * Por dónde va el avión en la ruta, sin poder saltar a otro trozo del camino.
 *
 * ## El fallo que arregla
 *
 * Buscar el tramo **más cercano en perpendicular** parece la respuesta obvia y
 * es correcta solo mientras la ruta no se pise a sí misma. En cuanto se dobla
 * —y se dobla siempre que un aeródromo tiene una sola calle de rodaje, porque
 * se va y se vuelve por ella— hay dos tramos igual de cerca del avión, y uno
 * de los dos dice que quedan trescientos metros cuando quedan cinco.
 *
 * Se midió en Mariscal Estigarribia, que tiene exactamente esa forma: el avión
 * rodando hacia la doble raya a 6,7 m/s y la cuenta de lo que faltaba
 * **subiendo** —281 metros, 300, 307, 315—. La fase no llegaba nunca a
 * «esperando», la torre no autorizaba nunca, y el aeródromo entero se quedó
 * fuera de la lista de escenarios por esto. Ver #151.
 *
 * ## Y por qué la tolerancia es lo que se ha movido y no un número
 *
 * El primer arreglo permitía retroceder hasta veinticinco metros —«rodando se
 * puede retroceder un poco»— y **no arregló nada**: medido, el resbalón era de
 * veinte metros y pasaba por debajo del umbral, y luego otros veinte, y otros.
 * Una tolerancia fija se la come cualquier deslizamiento gradual.
 *
 * Lo que no admite discusión es la física: entre dos fotogramas, el avance por
 * la ruta no puede cambiar más de lo que el avión se ha movido. Con eso,
 * parado no se mueve nada —que es justo el caso de la doble raya— y rodando a
 * siete metros por segundo se mueve un palmo por fotograma. Y un avión
 * teletransportado —un banco que lo coloca, un reinicio en el aire— trae un
 * `movido` enorme, así que la ventana se abre sola y vuelve a engancharse
 * donde toca sin ningún caso especial.
 */
export function avanzarEnRuta(
  ruta: readonly Punto[],
  p: Punto,
  avanceAnterior = 0,
  movido = Infinity,
): EnLaRuta {
  if (ruta.length < 2) return { recorrido: 0, restante: 0, aLaRaya: 0 };

  let total = 0;
  const largos: number[] = [];
  for (let i = 0; i < ruta.length - 1; i++) {
    const largo = Math.hypot(
      ruta[i + 1]![0] - ruta[i]![0],
      ruta[i + 1]![1] - ruta[i]![1],
    );
    largos.push(largo);
    total += largo;
  }

  /*
   * Se miran todos los tramos y se apuntan dos candidatos: el más cercano de
   * todos, y el más cercano **de los que no van hacia atrás**.
   *
   * Hacia adelante no se restringe nada, y eso costó una regresión: la primera
   * versión puso una ventana simétrica —no más de lo que el avión se ha
   * movido, ni adelante ni atrás— y frenó también el avance legítimo. En una
   * curva redondeada la ruta es más larga que la cuerda, así que el avance por
   * la polilínea corre más que el avión y la ventana lo dejaba atrás. Medido
   * en Tenerife Norte: el avión a dos metros del final y el plan creyendo que
   * quedaban cuarenta y seis, justo un metro por encima del umbral que cambia
   * la fase. Un aeródromo que funcionaba, roto por el arreglo de otro.
   *
   * Y no hace falta: **el fallo es un salto hacia atrás**. En un empate gana
   * el primero que se encuentra, que es el tramo de ida —el de menos recorrido—
   * y por eso la cuenta se iba hacia atrás y nunca hacia adelante.
   */
  const noAntesDe = avanceAnterior - movido - HOLGURA_DEL_AVANCE;
  /*
   * **Pero tampoco se salta a un tramo que va por delante y se pisa con el
   * de ahora.**
   *
   * El back-taxi es exactamente eso: se va por una raya apartada del eje y se
   * vuelve **por el eje**, a ocho metros con el JAZ 90. Rodando por el eje a
   * la ida —que es lo natural en una pista—, el tramo más cercano era el de
   * vuelta: la cuenta saltaba cientos de metros hacia delante, la velocidad
   * sugerida era la del final de la ruta —cero— y el avión se quedaba
   * clavado a mitad de pista. Medido en el banco en Lanzarote, parado para
   * siempre justo en el último punto de la ruta.
   *
   * Así que, cuando el más cercano queda **más allá** de su tramo —lo que va
   * desde donde se iba hasta lo movido más una propina larga, que es lo que
   * deja correr al avance en las curvas—, se mira si el avión sigue cerca de
   * su tramo: si sigue, es por ahí por donde va. Solo si se ha ido lejos de
   * todo lo de su tramo —un atajo, un salto— manda el más cercano de los que
   * no van hacia atrás, como antes.
   */
  const hasta = avanceAnterior + movido + ADELANTO_EN_SU_TRAMO;
  let deTodos = { d: Infinity, recorrido: 0 };
  let sinRetroceder = { d: Infinity, recorrido: 0 };
  let enSuTramo = { d: Infinity, recorrido: 0 };
  let acumulado = 0;
  for (let i = 0; i < ruta.length - 1; i++) {
    const a = ruta[i]!;
    const b = ruta[i + 1]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l2 = dx * dx + dy * dy || 1;
    const t = Math.max(
      0,
      Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2),
    );
    const d = Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
    const largo = largos[i]!;
    const recorrido = acumulado + t * largo;
    if (d < deTodos.d) deTodos = { d, recorrido };
    if (d < sinRetroceder.d && recorrido >= noAntesDe) {
      sinRetroceder = { d, recorrido };
    }
    // El punto de este tramo más cercano **sin salirse de la ventana**.
    if (acumulado + largo >= noAntesDe && acumulado <= hasta) {
      const desde = largo > 0 ? Math.max(0, (noAntesDe - acumulado) / largo) : 0;
      const tope = largo > 0 ? Math.min(1, (hasta - acumulado) / largo) : 1;
      const tv = Math.max(desde, Math.min(tope, t));
      const dv = Math.hypot(p[0] - (a[0] + tv * dx), p[1] - (a[1] + tv * dy));
      if (dv < enSuTramo.d) enSuTramo = { d: dv, recorrido: acumulado + tv * largo };
    }
    acumulado += largo;
  }

  // Y si no queda ninguno, es que el avión no está donde creíamos: se vuelve a
  // empezar por el más cercano en vez de defender una cuenta que ya no
  // describe nada. Pasa siempre en una ruta de un solo tramo, donde tampoco
  // hay ambigüedad de la que protegerse.
  const salta = sinRetroceder.d < Infinity && sinRetroceder.recorrido > hasta;
  const elegido =
    salta && enSuTramo.d <= SIGUE_EN_SU_TRAMO
      ? enSuTramo
      : sinRetroceder.d < Infinity
        ? sinRetroceder
        : deTodos;
  return {
    recorrido: elegido.recorrido,
    restante: Math.max(0, total - elegido.recorrido),
    aLaRaya: elegido.d,
  };
}

/**
 * Redondea los codos de una polilínea y dice el radio de cada punto.
 *
 * Cada esquina interior se sustituye por un filete: se retrocede un poco por
 * cada tramo y se une con una Bézier cuadrática, que a estos radios es un arco
 * a todos los efectos y no obliga a resolver el centro del círculo.
 *
 * El filete nunca se come más del cuarenta y cinco por ciento de ninguno de los
 * dos tramos que une. Sin ese tope, dos codos seguidos y cercanos —que en una
 * plataforma los hay— se solapaban y la raya se cruzaba consigo misma.
 *
 * Devuelve también el radio en cada punto porque **quien pinta y quien calcula
 * la velocidad necesitan lo mismo**, y calcularlo dos veces era justo lo que
 * hacía que no coincidieran.
 */
function redondear(
  pts: readonly Punto[],
  radio: number,
  /** Con qué radio se dibuja una media vuelta. Ver `MEDIA_VUELTA`. */
  radioDeVuelta = radio,
): { puntos: Punto[]; radios: number[]; vueltas: boolean[] } {
  /*
   * **Y una recta sola también se trocea.** Sin codo que redondear se
   * devolvía tal cual, sin pasar por `trocear`, y una recta de ciento
   * cincuenta metros —la ida por la pista hasta la media vuelta, ver
   * `vueltaPorLaPista`— se quedaba en dos puntos: ni luces por el camino ni
   * nada que el banco de llegadas pudiera ver delante del morro.
   */
  if (pts.length < 3)
    return trocear(
      pts.map((p) => [...p] as Punto),
      pts.map(() => Infinity),
      pts.map(() => false),
    );

  const puntos: Punto[] = [[...pts[0]!] as Punto];
  const radios: number[] = [Infinity];
  /*
   * Y qué puntos son de una media vuelta, que el perfil de velocidad trata
   * aparte: ver `alisarRuta` y `calcularVelocidades`.
   */
  const vueltas: boolean[] = [false];

  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const c = pts[i + 1]!;
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
    if (l1 < 0.01 || l2 < 0.01) continue;

    const u1: Punto = [(b[0] - a[0]) / l1, (b[1] - a[1]) / l1];
    const u2: Punto = [(c[0] - b[0]) / l2, (c[1] - b[1]) / l2];
    const giro = Math.acos(
      Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1])),
    );

    // Casi recto: no hay codo que redondear y meter puntos solo gasta.
    if (giro < 0.05) {
      puntos.push([...b] as Punto);
      radios.push(Infinity);
      vueltas.push(false);
      continue;
    }

    /*
     * **Y una media vuelta se dibuja como media vuelta.**
     *
     * El filete de abajo retrocede `radio·tan(giro/2)` por cada tramo, y a
     * ciento ochenta grados la tangente es infinita: el retroceso se iba al
     * tope del cuarenta y cinco por ciento del tramo y la curva, que es una
     * Bézier con el vértice de control, **daba la vuelta a mitad de camino**.
     * En La Gomera, rodando hacia la raqueta del final para volver por la
     * pista, la raya se daba la vuelta ciento setenta metros antes de llegar,
     * en mitad de la pista, y la ayuda de rodaje giraba el avión allí.
     *
     * Así que la vuelta se dibuja con su forma: se llega al vértice apartado
     * a un lado del eje y se vuelve por el otro con una semicircunferencia
     * del radio de giro de este avión, que es como se da en una pista o en
     * una raqueta.
     */
    if (giro > MEDIA_VUELTA) {
      const r = Math.max(2, Math.min(radioDeVuelta, l1 * 0.45, l2 * 0.45));
      // Hacia el lado al que se va la vuelta; si es exacta, a la izquierda.
      const cruz = u1[0] * u2[1] - u1[1] * u2[0];
      const lado = cruz >= 0 ? 1 : -1;
      const n: Punto = [-u1[1] * lado, u1[0] * lado];
      const c: Punto = [b[0] - u1[0] * r, b[1] - u1[1] * r];
      const PASOS = 12;
      for (let k = 0; k <= PASOS; k++) {
        const th = -Math.PI / 2 + (Math.PI * k) / PASOS;
        puntos.push([
          c[0] + u1[0] * r * Math.cos(th) + n[0] * r * Math.sin(th),
          c[1] + u1[1] * r * Math.cos(th) + n[1] * r * Math.sin(th),
        ] as Punto);
        radios.push(r);
        vueltas.push(true);
      }
      continue;
    }

    const media = Math.tan(giro / 2);
    const retroceso = Math.min(radio * media, l1 * 0.45, l2 * 0.45);
    const r = retroceso / media;
    const p1: Punto = [b[0] - u1[0] * retroceso, b[1] - u1[1] * retroceso];
    const p2: Punto = [b[0] + u2[0] * retroceso, b[1] + u2[1] * retroceso];

    // Un punto cada quince grados de giro, y nunca menos de dos.
    const pasos = Math.max(2, Math.round(giro / 0.26));
    for (let k = 0; k <= pasos; k++) {
      const t = k / pasos;
      const m = (1 - t) * (1 - t);
      puntos.push([
        m * p1[0] + 2 * (1 - t) * t * b[0] + t * t * p2[0],
        m * p1[1] + 2 * (1 - t) * t * b[1] + t * t * p2[1],
      ] as Punto);
      radios.push(r);
      vueltas.push(false);
    }
  }

  puntos.push([...pts[pts.length - 1]!] as Punto);
  radios.push(Infinity);
  vueltas.push(false);
  return trocear(puntos, radios, vueltas);
}

/**
 * El radio de la circunferencia que pasa por tres puntos, m, o `Infinity` si
 * están alineados.
 *
 * Es lo que se le pregunta a la geometría exacta —la media vuelta del
 * back-taxi—, que no pasa por `redondear` y por tanto no trae el radio
 * apuntado: se mide.
 */
export function radioPorTres(a: Punto, b: Punto, c: Punto): number {
  const ab = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const bc = Math.hypot(c[0] - b[0], c[1] - b[1]);
  const ca = Math.hypot(a[0] - c[0], a[1] - c[1]);
  const doble =
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (Math.abs(doble) < 1e-6) return Infinity;
  return (ab * bc * ca) / (2 * Math.abs(doble));
}

/**
 * La ruta tal como se pinta y se rueda: sin temblor, con los codos
 * redondeados y el radio de cada punto — **menos lo que ya viene exacto**.
 *
 * `exactaDesde` es el índice desde el que la geometría no se toca: la media
 * vuelta del back-taxi, que ya es un arco con el radio de giro de ese avión y
 * que el quitatemblores y el redondeo convertían en un codo más cerrado de lo
 * que el avión puede girar. De ahí en adelante los puntos se dejan como están
 * y el radio se mide con `radioPorTres`.
 *
 * `exactos` dice qué puntos son de esa parte, que es lo que necesita el perfil
 * de velocidad: una media vuelta no se toma como una curva. Ver
 * `calcularVelocidades`.
 */
export function alisarRuta(
  crudos: readonly Punto[],
  exactaDesde?: number,
  /** El radio de giro del avión, para las medias vueltas. Ver `redondear`. */
  radioDeVuelta = RADIO_CURVA,
  /** Hasta dónde llega lo exacto, si no llega al final. Ver `Ruta.exactaHasta`. */
  exactaHasta?: number,
): { puntos: Punto[]; radios: number[]; exactos: boolean[] } {
  /*
   * **Y una media vuelta que dibuja el redondeo es tan media vuelta como la
   * del back-taxi**: la raya que entra en la pista por una calle que llega al
   * revés —en Silvio Pettirossi, la del punto de espera— da la vuelta en
   * cuatro metros y medio de radio, y con el suelo de seis metros por segundo
   * de las curvas el perfil pedía tomarla a una velocidad a la que ningún
   * avión la da. Se marca como exacta, que es lo que el perfil de velocidad
   * sabe tomar a paso de persona. Ver `calcularVelocidades`.
   */
  if (
    exactaDesde === undefined ||
    exactaDesde <= 0 ||
    exactaDesde >= crudos.length - 1
  ) {
    const r = redondear(sinTemblor(crudos), RADIO_CURVA, radioDeVuelta);
    return { puntos: r.puntos, radios: r.radios, exactos: r.vueltas };
  }
  // Lo de antes, alisado como siempre, y acabando justo donde empieza el arco:
  // los extremos no los mueve ni el quitatemblores ni el redondeo.
  const antes = redondear(
    sinTemblor(crudos.slice(0, exactaDesde + 1)),
    RADIO_CURVA,
    radioDeVuelta,
  );
  const hasta =
    exactaHasta !== undefined &&
    exactaHasta > exactaDesde &&
    exactaHasta < crudos.length - 1
      ? exactaHasta
      : crudos.length - 1;
  const cola = crudos.slice(exactaDesde, hasta + 1);
  const radiosCola = cola.map((p, i) => {
    const a = cola[i - 1];
    const c = cola[i + 1];
    return a && c ? radioPorTres(a, p, c) : Infinity;
  });
  const exacta = trocear(cola, radiosCola);
  const sigue = exacta.puntos.slice(1);
  const puntos = [...antes.puntos, ...sigue];
  const radios = [...antes.radios, ...exacta.radios.slice(1)];
  const exactos = [...antes.vueltas, ...sigue.map(() => true)];
  // Y lo de después, alisado como lo de antes, empezando donde acaba el arco.
  if (hasta < crudos.length - 1) {
    const despues = redondear(
      sinTemblor(crudos.slice(hasta)),
      RADIO_CURVA,
      radioDeVuelta,
    );
    const mas = despues.puntos.slice(1);
    puntos.push(...mas);
    radios.push(...despues.radios.slice(1));
    exactos.push(...despues.vueltas.slice(1));
  }
  return { puntos, radios, exactos };
}

/**
 * Trocea las rectas largas de una polilínea con sus radios.
 *
 * Los puntos que se meten van con radio infinito porque están sobre una
 * recta: solo sirven para que el color cambie donde toca en vez de degradarse
 * durante un kilómetro.
 */
function trocear(
  puntos: readonly Punto[],
  radios: readonly number[],
  /** Qué puntos son de una media vuelta; los que se meten, no. */
  vueltas: readonly boolean[] = [],
): { puntos: Punto[]; radios: number[]; vueltas: boolean[] } {
  if (!puntos.length) return { puntos: [], radios: [], vueltas: [] };
  const densos: Punto[] = [puntos[0]!];
  const densosRadios: number[] = [radios[0]!];
  const densasVueltas: boolean[] = [vueltas[0] ?? false];
  for (let i = 1; i < puntos.length; i++) {
    const a = puntos[i - 1]!;
    const b = puntos[i]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const trozos = Math.ceil(l / PASO_MAXIMO);
    for (let k = 1; k < trozos; k++) {
      const t = k / trozos;
      densos.push([
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
      ] as Punto);
      densosRadios.push(Infinity);
      densasVueltas.push(false);
    }
    densos.push(b);
    densosRadios.push(radios[i]!);
    densasVueltas.push(vueltas[i] ?? false);
  }
  return { puntos: densos, radios: densosRadios, vueltas: densasVueltas };
}

/** Un puesto y un punto de espera, con lo que hace falta para elegirlos. */
interface ParDeSalida {
  readonly puesto: { ref: string | null; xy: Punto };
  readonly espera: Punto;
  /** Metros rodados del puesto a la doble raya. */
  readonly ida: number;
  /** Y la ida más la vuelta estimada desde la toma. */
  readonly viaje: number;
  /** Si la ida atraviesa la pista. Ver `cruzaElAsfalto`. */
  readonly cruza: boolean;
  /** Metros de pista que quedan por delante entrando por ahí. */
  readonly porDelante: number;
  /** Metros de pista que hay que remontar para despegar. Ver `pistaParaRemontar`. */
  readonly remonta: number;
  /** Medias vueltas por el camino, del puesto al eje. Ver `mediasVueltas`. */
  readonly vueltas: number;
}

/**
 * **Las rutas de salida de un campo**, de cada puesto a cada espera, y lo que se
 * rueda de vuelta a cada puesto desde donde se para quien aterriza. Ver
 * `rutasDeSalida` en `PlanDeVuelo`.
 */
interface RutasDeSalida {
  readonly puestos: readonly { readonly ref: string | null; readonly xy: Punto }[];
  readonly esperas: Punto[];
  /** Metros de vuelta a cada puesto. */
  readonly casa: readonly number[];
  /** La ruta de cada puesto a cada espera, por el orden de los dos, o nada si no se deja rodar. */
  readonly rutas: readonly (readonly (Ruta | null)[])[];
}

/** La pista con la que trabaja el plan. Ver el constructor de `PlanDeVuelo`. */
interface PistaDelPlan {
  x: number;
  z: number;
  heading: number;
  width: number;
  length: number;
  desplazado?: number;
}

/** Si las dos pistas son la misma para el plan, número a número. */
function mismaPistaDelPlan(a: PistaDelPlan, b: PistaDelPlan): boolean {
  return (
    a.x === b.x &&
    a.z === b.z &&
    a.heading === b.heading &&
    a.width === b.width &&
    a.length === b.length &&
    (a.desplazado ?? 0) === (b.desplazado ?? 0)
  );
}

/** Si las dos listas de puntos son la misma, punto a punto y en el mismo orden. */
function mismosPuntos(a: readonly Punto[], b: readonly Punto[]): boolean {
  return a.length === b.length && a.every((p, i) => p[0] === b[i]![0] && p[1] === b[i]![1]);
}

/**
 * Lo que se deja fuera de la cuenta de medias vueltas al salir de un puesto,
 * m: salir de él puede ser dar la vuelta entera, que para eso se aparca de
 * morro a la terminal.
 */
const SALIR_DEL_PUESTO = 40;

/**
 * **Cuántas medias vueltas da una raya**: sitios donde el rumbo de los diez
 * metros de antes y el de los diez de después se separan más de ciento
 * cincuenta grados. A trozos de cinco metros, que el dibujo de OpenStreetMap
 * tiene codos de palmo que no son vueltas.
 * Sin contar los primeros `desde` metros.
 */
export function mediasVueltas(puntos: readonly Punto[], desde = 0): number {
  const muestras: Punto[] = [];
  let recorrido = 0;
  let siguiente = desde;
  for (let i = 0; i < puntos.length - 1; i++) {
    const a = puntos[i]!;
    const b = puntos[i + 1]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (siguiente <= recorrido + l && l > 0) {
      const t = (siguiente - recorrido) / l;
      muestras.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      siguiente += 5;
    }
    recorrido += l;
  }
  let vueltas = 0;
  let dentro = false;
  for (let i = 2; i < muestras.length - 2; i++) {
    const [a, b, c] = [muestras[i - 2]!, muestras[i]!, muestras[i + 2]!];
    const h1 = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const h2 = Math.atan2(c[0] - b[0], c[1] - b[1]);
    let d = Math.abs(h2 - h1);
    if (d > Math.PI) d = 2 * Math.PI - d;
    const vuelta = d > (150 * Math.PI) / 180;
    if (vuelta && !dentro) vueltas++;
    dentro = vuelta;
  }
  return vueltas;
}

export class PlanDeVuelo {
  readonly grupo = new Group();
  /*
   * El grafo, el aeródromo y la pista dejaron de ser `readonly` el día que se
   * pudo aterrizar en otro aeropuerto. Ver `mudarseA`.
   */
  private grafo: Grafo;
  private readonly vuelo = new Vuelo();

  /** Si la torre ya dio la luz verde para entrar en pista. Para el banco. */
  get autorizado(): boolean {
    return this.vuelo.autorizado;
  }
  private ruta: Ruta | null = null;
  /** La ruta en coordenadas de mundo, que es donde vive el avión. */
  private rutaMundo: Punto[] = [];

  /**
   * La raya, en coordenadas del mundo, para quien tenga que señalarla.
   *
   * La usa la aguja del HUD cuando el avión se sale: decir «volvé a la raya
   * verde» sin decir hacia dónde es medio consejo, y si te has ido lejos la
   * raya te queda fuera de la pantalla. Ver `updateHomeIndicator` en
   * `game.ts` y `puntoMasCercanoDe`.
   */
  get laRaya(): readonly Punto[] {
    return this.rutaMundo;
  }
  /**
   * Cuánta ruta se lleva recorrida, en metros. Se acuerda entre fotogramas.
   *
   * Es lo que impide que la proyección salte a un tramo anterior cuando la
   * ruta se dobla sobre sí misma. Ver `avanzarEnRuta`.
   */
  private avance = 0;
  /** Y dónde estaba el fotograma anterior, para saber cuánto se ha movido. */
  private dondeEstaba: Punto | null = null;
  /** El radio de giro en cada punto de la ruta. `Infinity` donde va recta. */
  private radios: number[] = [];
  /**
   * Qué puntos de la ruta son geometría exacta —la media vuelta del
   * back-taxi— y no curvas de calle. Ver `alisarRuta`.
   */
  private exactos: boolean[] = [];

  constructor(
    private aero: Aerodrome,
    private pista: {
      x: number;
      z: number;
      heading: number;
      width: number;
      length: number;
      desplazado?: number;
    },
    private readonly cota: (x: number, z: number) => number,
    /*
     * **Y con qué avión se vuela**, que es lo que decide cuánta pista hace
     * falta por delante. Ver la nota de `pistaQueHaceFalta`.
     */
    private readonly avion: AircraftConfig,
  ) {
    this.grupo.name = "plan-de-vuelo";
    this.grafo = construirGrafo(aero, this.avion.wingSpan / 2);
  }

  /**
   * **Dónde hay aviones parados en las calles**, en los ejes del fichero —la
   * y al norte—. Lo pone quien sabe del tráfico; el plan solo los rodea al
   * trazar la raya, si hay por dónde. Ver `Ocupados` en `rodaje.ts`.
   *
   * Son los que **no** van a despegar: los que acaban de aterrizar y ruedan a
   * su puesto. Los que van a despegar están en `enCola`.
   */
  ocupados: () => readonly Punto[] = () => [];

  /**
   * **Los que van a despegar**: ruedan hacia la pista o esperan en su doble
   * raya. Lo pone quien sabe del tráfico, como `ocupados`.
   *
   * Van aparte porque no son lo mismo según a dónde vayas vos. Saliendo, son
   * **tu cola**: van a la misma pista, y al de delante no se le rodea, se le
   * sigue y se espera detrás de él. Rodearle era lo que mandaba la raya por la
   * pista en Los Rodeos: con la cola parada en la paralela, la pista era el
   * único camino «libre». Volviendo de aterrizar, en cambio, vienen de frente
   * por tu calle, y a esos sí se les rodea si hay por dónde.
   */
  enCola: () => readonly Punto[] = () => [];

  /**
   * **Y de ésos, los que están ahí ahora**: sin la doble raya a la que va
   * cada uno cuando todavía no ha llegado. `enCola` sirve para trazar, y ahí
   * vale saber dónde va a haber alguien; para pararse detrás hace falta que
   * haya alguien, o se espera para siempre detrás de un sitio vacío. Ver
   * `hastaElDeDelante`.
   */
  colaQueHay: () => readonly Punto[] = () => this.enCola();

  /**
   * **Los caminos por delante de los que tienen una calle de tu raya**, en
   * los ejes del mundo: los que ya rodaban por ella, de frente, cuando tu raya
   * apareció. Hasta que la dejen, tu raya se corta antes y se espera ahí. Lo
   * pone quien sabe del tráfico, como `ocupados`. Ver `tramosQueTienen` en
   * `trafico.ts` y `paradaPorElTramo`.
   */
  tramosDeOtros: () => readonly QuienTieneElTramo[] = () => [];

  /**
   * **Si el coche del sígame te va guiando ahora**: delante y sin apartarse.
   * Lo pone el juego, que es quien lo lleva. Ver `paradaPorElTramo`.
   */
  conCocheDelante: () => boolean = () => false;

  /**
   * El de la cola detrás del que se está parado ahora, en los ejes del
   * fichero, y cuánto hace que no se avanza detrás de él. Ver
   * `PACIENCIA_EN_LA_COLA`.
   */
  private detrasDe: Punto | null = null;
  /** Dónde pasa tu raya junto al de delante, m de ruta; `Infinity` si no hay nadie. Ver `paradaDelSigueme`. */
  private elDeDelanteEn = Infinity;
  private esperandoDetras = 0;
  /**
   * Si el de delante es **de tu cola** —va a despegar por tu pista— y no uno
   * de los parados que vuelven. Ver `detrasDeQuien`.
   */
  private detrasDeTuCola = false;

  /**
   * **Detrás de quién se rueda ahora**, si hay alguien en tu raya: `cola` si
   * es uno de tu cola, que va a despegar por la misma pista; `otro` si es un
   * parado que no va a la pista; `null` si no hay nadie.
   *
   * Lo mira el banco del vuelo entero: el rato parado detrás de uno que espera
   * su despegue es tráfico de verdad, dicho con voz, y no rodaje lento. Ver
   * «el rodaje de ida no aburre» en `scripts/verificar-vuelo-entero.mjs`.
   */
  get detrasDeQuien(): "cola" | "otro" | null {
    if (!this.detrasDe) return null;
    return this.detrasDeTuCola ? "cola" : "otro";
  }

  /**
   * Los de la cola a los que ya no se espera: se rodean como a cualquier
   * parado. Se olvidan al cambiar de fase.
   */
  private hartos: Punto[] = [];

  /**
   * Los parados que hay que rodear ahora, con lo que tienen que separarse los
   * ejes: la semiala de este avión, la del más grande del tráfico y el margen
   * de ala. `saliendo` es si se va hacia la pista: entonces los de tu cola no
   * cuentan. Ver `enCola`.
   */
  private ocupadosAhora(saliendo: boolean): Ocupados {
    return {
      puntos: saliendo
        ? [...this.ocupados(), ...this.hartos]
        : [...this.ocupados(), ...this.enCola()],
      radio: separacionEnTierra(this.avion.wingSpan),
    };
  }

  /** En qué aeródromo está trabajando el plan ahora mismo. */
  get aerodromoActual(): Aerodrome {
    return this.aero;
  }

  /**
   * Cambia de aeropuerto sin cambiar de vuelo.
   *
   * **Lo que se muda es el suelo, no el vuelo.** La máquina de fases sigue
   * siendo la misma —se despegó una vez y se aterriza una vez—, pero el grafo
   * de rodaje, los puestos y los puntos de espera pasan a ser los del campo en
   * el que se va a tomar tierra. Sin esto, quien aterrizaba fuera se
   * encontraba lo que contó jugando: «no hay coche, no sé la ruta a mi
   * hangar». La raya verde la dibuja el grafo, y el grafo era el de casa.
   *
   * Se tira todo lo que estaba cacheado del campo anterior: el par de salida
   * —que se eligió para salir de allí—, el puesto elegido y la puerta de
   * llegada. La puerta sobre todo: una llegada, una puerta, y ésta es otra
   * llegada.
   */
  mudarseA(
    aero: Aerodrome,
    pista: {
      x: number;
      z: number;
      heading: number;
      width: number;
      length: number;
      desplazado?: number;
    },
  ): void {
    if (aero === this.aero) return;
    this.aero = aero;
    this.pista = pista;
    this.grafo = construirGrafo(aero, this.avion.wingSpan / 2);
    this.par = undefined;
    this.paresVistos = [];
    this.esperasPorPuesto.clear();
    this.remontasPorEspera.clear();
    this.vueltasPorEspera.clear();
    this.alEjePorEspera.clear();
    this.raquetaGuardada = undefined;
    this.bocasPermitidasGuardadas = null;
    this.candidatosGuardados.clear();
    this.candidatosParaSalir.clear();
    this.deLineaGuardados = null;
    this.deContactoGuardados = null;
    this.empujesMirados.clear();
    this.puestoElegido = null;
    this.puerta.olvidar();
    this.destino = null;
    /*
     * Y la raya se apaga: la que había iba por las calles del otro campo, y
     * dejarla puesta es peor que no tener ninguna.
     */
    this.ponerRuta(null);
    /*
     * **Y se pide una raya nueva para la fase en la que se va, sin esperar a
     * que cambie.**
     *
     * Esto es un seguro, y conviene decirlo: hoy la mudanza siempre ocurre
     * volando —el campo de ahora es el de la pista más cerca, así que cambia a
     * mitad de camino— y después hay un cambio de fase seguro, el de tomar
     * tierra, que traza la ruta. Con lo cual esto no se ha visto hacer falta
     * nunca.
     *
     * Está porque el agujero que tapa es de los que no avisan: `mudarseA` deja
     * el destino a nulo, y mientras el destino sea nulo `rehacerSiHaceFalta`
     * no hace nada. Una mudanza que cayera en una fase que ya no va a cambiar
     * dejaría el plan **sin ruta y sin manera de recuperarla**, y eso en
     * pantalla es quedarse sin raya verde en un aeropuerto desconocido.
     */
    this.acabaDeMudarse = true;
  }

  /** Ver `mudarseA`: lo consume el primer `paso` que venga detrás. */
  private acabaDeMudarse = false;

  /** Que la torre no autorice nunca: es la lección de rodar. */
  set soloRodaje(si: boolean) {
    this.vuelo.acabaEnLaEspera = si;
  }

  /**
   * Si alguien de la frecuencia ocupa la pista: la torre no te pone la
   * lámpara en verde hasta que la deja. Ver `Vuelo.pistaDeOtros`.
   */
  set pistaDeOtros(si: boolean) {
    this.vuelo.pistaDeOtros = si;
  }

  /**
   * Si la pista te la dieron detrás del que aterriza y él todavía no la ha
   * dejado (H115). Ver `Vuelo.detrasDe`.
   */
  set detrasDelQueAterriza(si: boolean) {
    this.vuelo.detrasDe = si;
  }

  /**
   * Si la lista de antes de despegar está a medias: la torre no te mira hasta
   * que se lea. Ver `Vuelo.listaPorLeer`.
   */
  set listaPorLeer(si: boolean) {
    this.vuelo.listaPorLeer = si;
  }

  /** Lo que lee el banco. Ver `Vuelo.listaPorLeer`. */
  get listaPorLeer(): boolean {
    return this.vuelo.listaPorLeer;
  }

  /**
   * El gas y si hay puesta una orden de irse al aire: con ellos la fase sabe
   * cuándo uno se va de verdad, y no vuelve a «final» en la frustrada. Ver
   * `Vuelo.trasIrse`.
   */
  set paraIrse(v: { readonly gas: number; readonly orden: boolean }) {
    this.vuelo.gas = v.gas;
    this.vuelo.ordenDeIrse = v.orden;
  }

  /** Si se está en la frustrada, para el banco. Ver `Vuelo.trasIrse`. */
  get enLaFrustrada(): boolean {
    return this.vuelo.enLaFrustrada;
  }

  /** Si se acaba de despegar y no se ha dado la vuelta. Ver `Vuelo.recienDespegado`. */
  get acabaDeDespegar(): boolean {
    return this.vuelo.acabaDeDespegar;
  }

  /** Por qué la torre no te mira ahora. Ver `Vuelo.noTeMiraPor` (H48). */
  get noTeMiraPor(): string | null {
    return this.vuelo.noTeMiraPor;
  }

  /**
   * **El aire del día**, para pasar la pérdida a velocidad verdadera. Lo pone
   * el juego antes de cada paso, como `pistaDeOtros`. Ver `perdida` abajo.
   */
  aire: Aire = AIRE_ESTANDAR;

  /**
   * El puesto que se está usando de verdad, si no es el que tocaba por cercanía.
   *
   * Lo pone `reiniciarDesde` cuando el juego encuentra que el mejor puesto tiene
   * un avión aparcado encima en la fotografía. Sin esto, la ruta salía del
   * puesto nuevo y el avión aparecía en el viejo — dentro del Boeing.
   */
  private puestoElegido: Punto | null = null;
  /**
   * Todos los pares que se consideraron, con sus metros. **Para medir**: sin
   * esto, discutir si el rodaje se puede acortar es discutir de memoria.
   */
  paresVistos: readonly {
    ref: string | null;
    ida: number;
    viaje: number;
    /** Si la ida pisa el asfalto de la pista. Ver `parDeSalida`. */
    cruza: boolean;
  }[] = [];
  /** El par puesto + espera con el que menos se rueda. Ver `parDeSalida`. */
  private par:
    | { puesto: { ref: string | null; xy: Punto }; espera: Punto }
    | null
    | undefined;

  /** Dónde empieza el vuelo: el puesto de estacionamiento, si lo hay. */
  arranque(): readonly [number, number] | null {
    // Si esta lección sale de la cabecera, no hay puesto del que salir aunque
    // el aeropuerto tenga plataforma. Ver `reiniciar`.
    if (this.desdeLaPista) return null;
    if (this.puestoElegido)
      return [this.puestoElegido[0], -this.puestoElegido[1]];
    const puesto = this.puestoDeSalida();
    return puesto ? [puesto.xy[0], -puesto.xy[1]] : null;
  }

  /**
   * El puesto del que se sale.
   *
   * El más cercano a la terminal si la hay, y si no el primero. No se elige al
   * azar: **el sitio del que se sale tiene que ser el mismo siempre**, porque
   * quien juega se lo aprende, y un aeropuerto que te cambia el puesto cada
   * partida no se aprende nunca.
   */
  /**
   * Todos los puestos, del mejor al peor.
   *
   * Existe porque el mejor puede estar ocupado. En la fotogrametría están
   * congelados los aviones que había el día que Google voló, y el puesto que
   * sale de esta cuenta en Tenerife tiene encima un avión de línea: el nuestro
   * aparecía dentro de él. Con la lista se puede ir bajando hasta encontrar uno
   * libre.
   */
  puestosPorOrden(): readonly { ref: string | null; xy: Punto }[] {
    const puestos = this.puestosEnElAsfalto();
    if (!puestos.length) return [];
    const cabecera = this.cabeceraDeSalida();
    return [...puestos].sort(
      (a, b) =>
        Math.hypot(a.xy[0] - cabecera[0], a.xy[1] - cabecera[1]) -
        Math.hypot(b.xy[0] - cabecera[0], b.xy[1] - cabecera[1]),
    );
  }

  /**
   * Empieza el vuelo desde un puesto concreto, no del que toca por cercanía.
   *
   * Es también como empieza el tramo de vuelta: desde donde se apagó el
   * motor en el campo de llegada, sin mover el avión. Ver `empezarOtroTramo`
   * en `game.ts`.
   */
  reiniciarDesde(
    puesto: Punto,
    /**
     * Si es donde se paró el avión y no un puesto: puede haberse quedado con
     * una rueda en la hierba, y volver al asfalto no es un atajo. Ver
     * `otroTramoDesde` y `enganches` en `rodaje.ts`.
     */
    desdeFuera = false,
  ): boolean {
    /*
     * **Y el punto de espera, el de este puesto.** Se pedía antes de apuntar
     * el puesto nuevo, así que salía el del puesto de siempre: desde el otro
     * lado del campo, la raya iba a una doble raya elegida para otro sitio.
     */
    const espera = this.esperaDeSalida(puesto, desdeFuera);
    if (!espera) return false;
    /*
     * **Primero se busca la ruta y solo después se cambia nada.**
     *
     * Antes se apuntaba el puesto nuevo y se pedía la ruta a continuación; si
     * no había —hay puestos de OpenStreetMap que no llegan a conectar con
     * ninguna calle de rodaje—, el juego se quedaba arrancando de un sitio del
     * que no sabía salir: el avión aparecía allí y **la raya verde no se
     * pintaba**. Se vio en Tenerife Norte, en un puesto por lo demás perfecto.
     */
    const ruta = this.salidaDesde(puesto, espera, desdeFuera);
    if (!ruta) return false;
    this.puestoElegido = puesto;
    this.vuelo.reiniciar(false);
    this.trazadaAlTocar = false;
    this.destino = "espera";
    this.ultimaPos = puesto;
    this.ponerRuta(ruta);
    return true;
  }

  /**
   * **Un tramo nuevo desde donde está el avión, pase lo que pase.**
   *
   * Es `reiniciarDesde` con una salida para cuando no puede: el avión se
   * apagó lejos de toda calle —más de lo que el buscador engancha— o el campo
   * no tiene dónde esperar. `empezarOtroTramo` no miraba lo que devolvía, y
   * con `false` **la máquina de fases no se reiniciaba**: seguía siendo el
   * vuelo de antes, ya volado, y la carrera de despegue siguiente se deducía
   * como un aterrizaje. Sin raya desde aquí se puede vivir —la recoge
   * `rehacerSiHaceFalta` en cuanto el avión se mueve—; con el vuelo viejo
   * abierto, no.
   *
   * Devuelve si la raya sale de donde está el avión.
   */
  otroTramoDesde(donde: Punto, desdeLaPista = false): boolean {
    if (this.reiniciarDesde(donde, true)) return true;
    this.reiniciar(desdeLaPista);
    return false;
  }

  private puestoDeSalida(): { ref: string | null; xy: Punto } | null {
    const puestos = this.puestosEnElAsfalto();
    if (!puestos.length) return null;

    // **El más cercano a la cabecera de salida**, no el más cercano a la
    // terminal. Silvio Pettirossi tiene sesenta y dos puestos repartidos por
    // un kilómetro y medio de plataforma, y saliendo del que toca a la
    // terminal el rodaje eran quince minutos entre ir y volver: «es mucho rato
    // en rodadura salir y entrar, la verdad». Un aeropuerto de verdad asigna
    // el puesto por muchas cosas; un juego para prelectores lo asigna por que
    // se pueda jugar.
    //
    // Sigue siendo el mismo siempre, que es lo que importa: quien juega se
    // aprende su sitio, y un aeropuerto que te cambia el puesto cada partida
    // no se aprende nunca.
    /*
     * **Los puestos pegados a un edificio son pasarelas, y ahí no aparca una
     * avioneta.**
     *
     * Esto costó dos intentos de medir la fotografía —cuánto sobresale en cada
     * puesto, si hay algo alto al lado— para acabar en el sitio de siempre:
     * bajo el ala de un 737 de Iberia Express, partida tras partida. Se dijo
     * con toda la razón: «¿es tan difícil empezar el juego en otro punto del
     * aeropuerto? Que mira que es grande».
     *
     * Y no hacía falta medir nada. OpenStreetMap trae los edificios, y en
     * cualquier aeropuerto del mundo los puestos de las aeronaves grandes están
     * pegados a la terminal y los de aviación general, lejos. Sesenta metros es
     * más que la envergadura de un 737 y menos que la distancia a la que queda
     * una plataforma de aviación general.
     *
     * De los que quedan se sigue cogiendo el más cercano a la cabecera de
     * salida, que es lo que evita quince minutos de rodaje.
     */
    /*
     * **Y el corte no puede ser un número fijo, porque cada aeropuerto tiene
     * los suyos.** Medido:
     *
     *   Silvio Pettirossi · 62 puestos · 43 a más de 300 m de un edificio
     *   Tenerife Norte    · 32 puestos · **ninguno** más allá de 130 m
     *
     * En Asunción hay plataforma de aviación general y se ve en los datos. En
     * Tenerife Norte no la hay —o no está en OpenStreetMap, que para nosotros
     * es lo mismo—, así que con un corte de sesenta metros se elegía un puesto
     * de la fila de los grandes: «que me suba a la chepa del Iberia».
     *
     * Así que el corte es **relativo**: se ordenan por lo lejos que están de
     * cualquier edificio y se coge el tercio de arriba. Donde hay aviación
     * general, se va a ella; donde no la hay, se va a la punta de la
     * plataforma, que es lo más parecido que ese aeropuerto puede ofrecer. Y
     * de ese grupo se sigue eligiendo el más cercano a la cabecera, que es lo
     * que evita quince minutos de rodaje.
     */
    const donde = this.puestosDeSalidaPosibles();
    /*
     * **Y de ese grupo, el que menos rodaje tiene por delante — rodando.**
     *
     * Se cogía el más cercano a la cabecera en línea recta, y eso no es lo
     * mismo: en Tenerife Norte el puesto que gana está a la vista de la
     * cabecera y hay que dar la vuelta al aeropuerto para llegar, dos
     * kilómetros y tres minutos. Lo que decide es lo que se rueda, y el juego
     * ya sabe calcularlo. Ver `parDeSalida`.
     */
    return this.parDeSalida()?.puesto ?? donde[0]!;
  }

  /**
   * El puesto al que se vuelve: **el más cercano rodando desde donde estás**.
   *
   * Se volvía siempre al puesto de salida, y eso es lo que hacía que en los
   * campos grandes el rodaje fuera más de la mitad del vuelo: medido en el
   * barrido, doscientos setenta y un segundos de vuelta en Silvio Pettirossi
   * sobre seiscientos doce de vuelo entero — el cincuenta y siete por ciento
   * del vuelo rodando. Y quien juega tiene cuatro años y ha venido a volar.
   *
   * **Y es lo que pasa de verdad.** A un avión que llega se le asigna una
   * puerta libre; nadie cruza un aeropuerto para dejarlo donde lo cogió. Así
   * que esto no es un atajo para ahorrar tiempo: es la regla de la casa
   * —cuando la realidad y la comodidad coinciden, mejor— y encima quita el
   * número que peor sentaba.
   *
   * Se mide **rodando** y no en línea recta, que es la diferencia que ya costó
   * una medida: en Tenerife Norte el puesto que gana en línea recta está a la
   * vista de la cabecera y hay que dar la vuelta al aeropuerto para llegar.
   * Ver `parDeSalida`.
   *
   * Y del mismo grupo de siempre —el tercio más alejado de los edificios— para
   * no aparcar pegado a la terminal entre dos aviones de línea: «que me suba a
   * la chepa del Iberia». Ver `puestosCandidatos`.
   */
  private puestoDeLlegada(
    desde: Punto,
    /**
     * Si esta elección es la definitiva. Ver `puestoEnFirme`.
     *
     * **Y aquí estaba el paseo por el aeropuerto.** Esto se llamaba en cada
     * fotograma del tramo de abandonar la pista, y como mide «el más cercano
     * rodando **desde donde estás**», al avanzar el avión cambiaba el ganador:
     * la ruta saltaba de un puesto a otro, la raya verde con ella, y el avión
     * iba detrás. Medido en el barrido: en Tenerife Sur, 1682 metros rodados
     * para una ruta de 1098 —×1,53—, y en La Palma ×1,40. Contado jugando:
     * «estoy paseando por el aeropuerto y ni coche, ni señor de las balizas,
     * ni rayas verdes».
     */
    enFirme: boolean,
  ): { ref: string | null; xy: Punto } | null {
    return this.puerta.pedir(enFirme, () => {
      const puestos = this.sinIncompatiblesDelTrafico(this.puestosParaLlegar());
      if (!puestos.length) return null;
      let mejor: { ref: string | null; xy: Punto } | null = null;
      let corto = Infinity;
      /*
       * Hasta donde para la rueda de morro: el punto del puesto, o el de la calle en la que se para a que el tractor lo
       * meta de espaldas (H159, `metaDeLlegada`).
       */
      const metas = puestos.map((p) => this.metaDeLlegada(p)!);
      const rutas = rodajesDesde(
        this.grafo,
        desde,
        metas,
        600,
        undefined,
        { desdeFuera: true },
      );
      let largos = rutas.map((r) => r?.largo ?? Infinity);
      /*
       * Y si el AIP dice por dónde se llega a cada uno (H85), lo que se rueda por ahí, en los doce más
       * cercanos: en Fuerteventura el 36B queda a ciento sesenta metros de la E6 cruzando la plataforma,
       * y a él se llega por el otro lado, por la L1 y la A1.
       */
      if (this.aero.aipPuestos?.callesDePlataforma) {
        const cerca = new Set([...largos.keys()].sort((a, b) => largos[a]! - largos[b]!).slice(0, MIRA_POR_LAS_SUYAS));
        largos = largos.map((l, k) => {
          const xy = metas[k]!;
          if (!cerca.has(k) || l === Infinity) return Infinity;
          const r = rodajeEntre(this.grafoDeLlegada(xy), desde, xy, 600, undefined, { desdeFuera: true, ...this.llegaEn(xy) });
          return r ? r.largo : l;
        });
      }
      for (const [k, p] of puestos.entries()) {
        const d = largos[k]!;
        if (d < corto) {
          corto = d;
          mejor = p;
        }
      }
      // Si ninguno se deja alcanzar por asfalto, el de salida: mejor una vuelta
      // larga que no tener adónde ir.
      return mejor ?? this.puestoDeSalida();
    });
  }

  /**
   * **Los puestos que están en el pavimento**, que son los únicos que hay.
   *
   * OpenStreetMap trae algunos puestos dibujados fuera de toda plataforma: en
   * Tenerife Sur, los de aviación general de la punta oeste caen a noventa
   * metros del asfalto más cercano. Ahí el juego no puede poner un avión —ni
   * sacarlo, que la raya no cruza hierba— y como esos puestos quedan lejos
   * de los edificios, eran justo los que se elegían: la vuelta de Tenerife
   * Sur se quedaba sin puesto al que ir. Si un campo no tuviera ninguno en el
   * asfalto, se quedan todos, que sin puesto no hay juego.
   *
   * Y en el asfalto **dibujado**, no en el de la holgura de la raya: ver
   * `puestosEnElPavimento` en `rodaje.ts`.
   */
  private puestosEnElAsfalto(): readonly { ref: string | null; xy: Punto; aip?: DelAip }[] {
    /*
     * **Y una vez por campo.** Mirar cada puesto contra cada pista, calle y
     * plataforma del fichero son 425 puestos por 756 calles en Barajas, y
     * elegir la salida lo preguntaba tres o cuatro veces: un cuarto de lo que
     * costaba elegir, medido en la mesa (ADR 0028, enmienda H23a).
     * Sale de los puestos del fichero y del grafo, y el grafo se rehace al
     * mudarse de campo: guardado contra él, se tira solo.
     */
    if (this.asfaltoGuardado?.grafo !== this.grafo) {
      /*
       * Con los que se dejan con tractor hasta una calle (H105, `conTractorHasta`): desde la H153 el tractor saca de
       * ellos a quien juega. Para llegar no se dan: ver `puestosCandidatos`.
       */
      const todos = puestosEnElPavimento(this.aero.parkingPositions ?? [], this.aero, this.grafo);
      /*
       * **Y de esos, los que admiten este avión** según el AIP (H60f): el mayor que publica
       * cada puesto, por envergadura. Si no admite ninguno, todos, como antes: el avión tiene
       * que tener dónde estar, y que llegue a ese campo no lo decide el puesto.
       */
      const admitidos = todos.filter((p) => admite(p.aip, this.avion.wingSpan));
      this.asfaltoGuardado = { grafo: this.grafo, puestos: admitidos.length ? admitidos : todos };
    }
    return this.asfaltoGuardado.puestos;
  }

  /** Ver `puestosEnElAsfalto`. */
  private asfaltoGuardado: {
    readonly grafo: Grafo;
    readonly puestos: readonly { ref: string | null; xy: Punto; aip?: DelAip }[];
  } | null = null;

  /**
   * Los puestos de los que puede salir una avioneta, sin ordenar; o, sin `paraSalir`, a los que puede llegar.
   *
   * **Los que se dejan con tractor hasta una calle** (H153): de la GA 2 de Los Rodeos el tractor te saca hasta el eje de
   * la W (`remolqueHastaSuCalle`); y desde la H159 se llega a ella parando en la W, y el tractor te mete de espaldas
   * (`llegadaConTractorA`).
   *
   * **Y de noche, los que no cierran** (H154, `abiertoConElSol`): en Los Rodeos la GA 2 cierra al ponerse el sol
   * (casilla 20.1.4), y quien vuela VFR de noche sale de la plataforma comercial y llega a ella (22.5). Sin aviación
   * general abierta, la avioneta va a los de salir por sus medios, el 17 y el 19, como antes de la H105.
   */
  private puestosCandidatos(paraSalir = false): { ref: string | null; xy: Punto }[] {
    // Se pregunta por cada boca de pista al aterrizar, y ordenar los puestos
    // contra todas las esquinas de todos los edificios no es gratis.
    const sol = this.alturaDelSol?.() ?? null;
    const tramo = tramoDelSol(sol);
    const guardados = (paraSalir ? this.candidatosParaSalir : this.candidatosGuardados).get(tramo);
    if (guardados) return guardados;
    const deTodos = this.puestosEnElAsfalto().filter((p) => abiertoConElSol(p.aip, sol));
    const enElAsfalto = deTodos.filter((p) => !p.aip?.conTractorHasta);
    // Donde la carta dice cuáles son de aviación general, a esos (H85); si no, el tercio más apartado de todos.
    // Los que piden tractor para salir, no (H105): ver `deAviacionGeneral`.
    const generales = enElAsfalto.filter((p) => deAviacionGeneral(p.aip));
    const elegidos = this.candidatosDe(enElAsfalto, generales);
    /*
     * **Y para salir, además, los que se dejan con tractor hasta una calle y admiten el avión** (H153): todos, que
     * son otra plataforma y no compiten por lo apartados con los de la primera; elige entre ellos lo que se rueda.
     * `puestosEnElAsfalto` ya quita los que no lo admiten: el JAZ 25, de 12,5 m, no va a la GA 2 de Los Rodeos.
     */
    if (paraSalir) elegidos.push(...deTodos.filter((p) => p.aip?.conTractorHasta && deAviacionGeneral(p.aip, true)));
    /*
     * **Y para llegar, los mismos, si el tractor puede meter este avión de espaldas desde la calle** (H159,
     * `llegadaConTractorA`): se para en el eje de la W frente al puesto, se apaga y el tractor lo empuja hasta la parada.
     * De noche ya no están (`abiertoConElSol`), y el que no cabe tampoco (`puestosEnElAsfalto`).
     */
    if (!paraSalir) elegidos.push(...deTodos.filter((p) => p.aip?.conTractorHasta && deAviacionGeneral(p.aip, true) && this.llegadaConTractorA(p.xy)));
    (paraSalir ? this.candidatosParaSalir : this.candidatosGuardados).set(tramo, elegidos);
    return elegidos;
  }

  /** Ver `puestosCandidatos`: de los del asfalto y, de ellos, los de aviación general. */
  private candidatosDe(
    enElAsfalto: readonly { ref: string | null; xy: Punto; aip?: DelAip }[],
    generales: readonly { ref: string | null; xy: Punto; aip?: DelAip }[],
  ): { ref: string | null; xy: Punto }[] {
    /*
     * Y donde no lo dice y trae de cuáles se sale sin tractor, a uno de esos, el que menos se ruede (H97): en
     * La Palma, del 11 y del 16, que son de retroceso, la avioneta salía por sus medios.
     */
    const autonomos = generales.length ? [] : dePorSusMedios(this.aero, enElAsfalto, this.avion.wingSpan);
    if (autonomos.length) return [...autonomos];
    const puestos = generales.length ? generales : enElAsfalto;
    if (!puestos.length) return [];
    /*
     * **A la pared, no a la esquina.** Se medía a los vértices, y un hangar
     * largo y estrecho tiene las esquinas lejos de su puerta: en Silvio
     * Pettirossi los puestos de delante de uno de noventa metros quedaban a
     * doce de la pared y a cincuenta de la esquina más cercana, o sea «lejos
     * de todo edificio». Y el JAZ 90 salía de ahí, pegado al hangar.
     */
    const paredes = paredesDe(this.aero);
    const cerca = (p: Punto): number => {
      let d = Infinity;
      for (const e of paredes) {
        // La que tiene la caja más lejos que la mejor no puede mejorarla.
        if (aLaCajaDe(e, p) > d + HOLGURA_DE_LA_CAJA) continue;
        d = Math.min(d, aLaPolilinea(p, e.anillo));
      }
      return d;
    };
    const lejos = new Map(puestos.map((p) => [p, cerca(p.xy)]));
    const porLejania = [...puestos].sort((a, b) => lejos.get(b)! - lejos.get(a)!);
    return porLejania.slice(
      0,
      Math.max(1, Math.ceil(porLejania.length / 3)),
    );
  }

  /**
   * **El remolque de espaldas de la llegada a un puesto que se deja con tractor hasta una calle** (H159): el de
   * `remolqueDesdeSuCalle` para este avión, con las tres ruedas sobre el pavimento dibujado; `null` si el puesto no es
   * de esos o no hay por dónde. Una vez por puesto y grafo, que el grafo se rehace al mudarse de campo.
   */
  private llegadaConTractorA(xy: Punto): RemolqueDesdeLaCalle | null {
    if (this.remolquesDeLlegada.grafo !== this.grafo) this.remolquesDeLlegada = { grafo: this.grafo, de: new Map() };
    const clave = `${xy[0]},${xy[1]}`;
    const de = this.remolquesDeLlegada.de;
    if (!de.has(clave)) {
      const aip = delAipEn(this.aero, xy[0], -xy[1]);
      de.set(
        clave,
        aip?.conTractorHasta
          ? remolqueDesdeSuCalle(this.aero, { x: xy[0], z: -xy[1] }, this.avion, morroDe(this.avion), pavimentoDibujado(this.aero))
          : null,
      );
    }
    return de.get(clave) ?? null;
  }

  private remolquesDeLlegada: { readonly grafo: Grafo | null; readonly de: Map<string, RemolqueDesdeLaCalle | null> } = {
    grafo: null,
    de: new Map(),
  };

  /**
   * **Hasta dónde se rueda para llegar a un puesto**: su punto, que es donde para la rueda de morro; o, si se entra en él
   * de espaldas con el tractor (H159), el punto de la calle en el que se para la rueda de morro, mirando hacia donde se
   * venía. La raya de la vuelta acaba ahí, y ahí lo para el señalero.
   */
  private metaDeLlegada(p: { readonly xy: Punto } | null): Punto | undefined {
    if (!p) return undefined;
    const conTractor = this.llegadaConTractorA(p.xy);
    if (!conTractor) return p.xy;
    const rueda = ruedaDeMorroEn(conTractor.parada, conTractor.parada.rumbo, morroDe(this.avion));
    return [rueda.x, -rueda.z];
  }

  /**
   * **El remolque de espaldas de esta llegada**, si el puesto que le toca se deja con tractor hasta una calle (H159): con
   * la parada en la calle, el empuje hasta el puesto y el puesto. Lo mira el juego al apagar en esa parada, que no
   * termina el vuelo: lo termina el tractor al dejarlo en su sitio. `null` en cualquier otra llegada.
   */
  get llegadaConTractor(): (RemolqueDesdeLaCalle & { readonly puesto: Punto; readonly meta: Punto }) | null {
    if (this.destino !== null && this.destino !== "puesto") return null;
    const p = this.puerta.ahora;
    const conTractor = p ? this.llegadaConTractorA(p.xy) : null;
    const meta = conTractor ? this.metaDeLlegada(p) : undefined;
    return p && conTractor && meta ? { ...conTractor, puesto: p.xy, meta } : null;
  }

  /** Ver `puestosCandidatos`, por el tramo del día (`tramoDelSol`). Se tira al mudarse de campo. */
  private readonly candidatosGuardados = new Map<number, { ref: string | null; xy: Punto }[]>();
  private readonly candidatosParaSalir = new Map<number, { ref: string | null; xy: Punto }[]>();

  /**
   * **Y un avión de línea llega a un puesto de avión de línea.**
   *
   * El tercio más alejado de los edificios —`puestosCandidatos`— es la regla
   * de la avioneta: «que me suba a la chepa del Iberia»; donde hay aviación
   * general, se va a ella. Y se aplicaba a los seis, así que el JAZ 120
   * llegaba a Tenerife Sur y rodaba hasta la punta oeste, a la plataforma de
   * las avionetas: dos kilómetros y medio de calle. «Un niño, a esta
   * velocidad, para llegar hasta allá, se muere del aburrimiento.» Y no es lo
   * que pasa: a un avión de pasaje se le da un puesto de los suyos.
   *
   * Así que el de línea llega a un puesto de línea donde quepa —ver
   * `puestosDeLinea`— y, de esos, `puestoDeLlegada` coge el más cercano
   * rodando. En una plataforma pequeña, uno que deje sitio a sus alas con el
   * tráfico que haya: ver `ComoAparcaDeLinea`.
   */
  private puestosParaLlegar(): { ref: string | null; xy: Punto }[] {
    if (!esDeLinea(this.avion)) return this.puestosCandidatos();
    // Con pasaje, a una pasarela, donde quepa: ver `deContacto`.
    if (this.deContacto) {
      /*
       * Y el que tiene pasarela en la foto y publica un mayor avión que lo admite, cabe (H87): ese número
       * ya cuenta las paredes, como al salir (H60f). Con las alas medidas alrededor de la rueda de morro
       * no cabía ninguno de los tres de La Palma, y se llegaba a uno sin ella.
       */
      const caben = this.puestosDeContacto().filter(
        (p) => (p.aip?.pasarela === true && p.aip.max !== null) || this.cabeDeLinea(p.xy),
      );
      /*
       * Y de esos, uno que el tráfico no tenga ni le toque las alas (H87): en La Palma son tres, y dos de
       * ellos, el 5 y el 4A, son el mismo hueco. Si no queda ninguno, a un remoto libre, que es a donde se
       * manda a un avión cuando no hay pasarela; y si tampoco, al suyo.
       */
      const libres = this.conTusAlasLibres(caben);
      if (libres.length) return libres;
      if (caben.length) {
        const remotos = this.conTusAlasLibres(this.puestosDeLinea());
        return remotos.length ? remotos : caben;
      }
    }
    return this.puestosDeLinea();
  }

  /**
   * **Los puestos de la plataforma comercial en los que cabe este avión de
   * línea**, para llegar y para salir.
   *
   * Caber es dos cosas. Sus alas y su margen lejos de toda pared, que es lo que
   * lo protege del edificio de al lado —`cabeDeLinea`—. Y sitio para sus alas
   * entre los puestos de al lado: un puesto de aviación general está a trece o
   * veinte metros del siguiente, porque es para avionetas, y uno de avión de
   * línea, a cuarenta o cincuenta. Se salía con la regla de la avioneta, y el
   * JAZ 90 —un E170 de veintiséis metros de ala— salía de Tenerife Sur desde la
   * punta oeste, de un puesto de avioneta en una franja más estrecha que sus
   * alas. Ver `conSitioParaElAla`.
   *
   * **Y también para salir.** El de salida era siempre el de la avioneta, para
   * que quien juega se aprenda su sitio; sigue siendo siempre el mismo, pero de
   * los de su plataforma, que es de donde sale un avión de línea de verdad.
   */
  private puestosDeLinea(): { ref: string | null; xy: Punto }[] {
    if (!this.deLineaGuardados) {
      const todos = this.aero.parkingPositions ?? [];
      const hueco = Math.min(this.avion.wingSpan, ENVERGADURA_DE_CLAVE_C) + HOLGURA_DE_CLAVE_C;
      /*
       * Lejos de las paredes, o con un mayor avión publicado en el AIP que lo admite (H60f):
       * ese número ya cuenta las paredes, las pasarelas y el puesto de al lado. El 24 de Los
       * Rodeos es de B744 y tiene el tejado del pasillo de las pasarelas a un ala (H59).
       */
      // Los de la plataforma de carga y aviación general no son para el pasaje, si hay otros (H85).
      const enElAsfalto = this.puestosEnElAsfalto();
      // Y el de línea que no sale empujado, a los de salir por sus medios, donde la ficha los trae (H97).
      const autonomos = vaALaPasarela(this.avion) ? [] : dePorSusMedios(this.aero, enElAsfalto, this.avion.wingSpan);
      const comerciales = autonomos.length ? autonomos : enElAsfalto.filter((p) => !p.aip?.uso);
      const caben = (comerciales.length ? comerciales : enElAsfalto).filter(
        (p) => (p.aip?.max != null && admite(p.aip, this.avion.wingSpan)) || this.cabeDeLinea(p.xy),
      );
      /*
       * **Y de esos, si es de pasarela, los que publica el AIP** (H83): a un reactor de línea se le
       * da un puesto de la carta, y lo que no está en ella puede no ser ningún puesto. En Pettirossi
       * los reactores salían, sin pasaje, del centro de la línea de una puerta, del de un ramal que
       * lleva a otra y de la plataforma militar. Si la carta no publica ninguno en el que quepa, o
       * no hay carta, como siempre; y el turbohélice también, que a la puerta no va.
       */
      const publicados = vaALaPasarela(this.avion) ? caben.filter((p) => p.aip?.carta != null) : [];
      const sinPared = publicados.length ? publicados : caben;
      /*
       * Entre los de salir por sus medios, sin el otro de ellos que la tabla no deja usar a la vez (H164): ver
       * `conSitioParaElAla`. Solo entre ellos: el 12 de La Palma no se usa con el 11 ni con el 13, que son de retroceso
       * y de otro avión, y su sitio se mide como estaba.
       */
      const deSalidaAutonoma = (q: Punto) => autonomos.some((a) => Math.hypot(a.xy[0] - q[0], a.xy[1] - q[1]) < 1);
      const conSitio = sinPared.filter((p) =>
        conSitioParaElAla(p, todos, hueco, incompatiblesCon(this.aero, p.xy[0], -p.xy[1]).filter(deSalidaAutonoma)),
      );
      /*
       * **Y en una plataforma pequeña, uno sí y otro no.** En Encarnación los
       * cuatro puestos están a veinte metros y en Pedro Juan Caballero a
       * veinticuatro: con todos ocupados no cabe nada más grande que una
       * avioneta, y el JAZ 90 se iba a la regla de la avioneta. Pero esas
       * plataformas no se llenan nunca de aviones de línea: el señalero pone
       * al grande en un puesto y deja vacío el de al lado. Así que ahí el ala
       * se mide contra los ocupados —ver `libresDelTrafico`— y no contra los
       * pintados. El AIP de los dos no publica puestos («NIL», AD 2.x-9): los
       * pintó el juego, y la plataforma es la que es.
       */
      if (conSitio.length) {
        this.deLineaGuardados = conSitio;
        this.comoAparca = "con-sitio";
      } else if (sinPared.length) {
        this.deLineaGuardados = sinPared;
        this.comoAparca = "deja-libre-el-de-al-lado";
      } else {
        this.deLineaGuardados = this.puestosCandidatos();
        this.comoAparca = "de-avioneta";
      }
    }
    return this.comoAparca === "deja-libre-el-de-al-lado"
      ? this.libresDelTrafico(this.deLineaGuardados)
      : this.deLineaGuardados;
  }

  /**
   * **De estos puestos, los que dejan sitio a tus alas con el tráfico que hay
   * aparcado**: su semiala, la tuya y la holgura de la clave C entre las dos
   * puntas. Si no queda ninguno, todos: mejor un puesto justo que no tener
   * adónde ir. Ver `puestosDeLinea`.
   */
  private libresDelTrafico(
    puestos: { ref: string | null; xy: Punto }[],
  ): { ref: string | null; xy: Punto }[] {
    const libres = this.conTusAlasLibres(puestos);
    return libres.length ? libres : puestos;
  }

  /**
   * **De estos puestos, los que la tabla de la PDC deja usar con el tráfico que hay** (H106): ninguno incompatible con
   * uno que tiene, o va a tener, un avión del tráfico. En La Palma, con un ATR en el 12, al 11 y al 13 no se manda a
   * nadie, que el señalero no te mete ahí. Si no queda ninguno, todos, como en `libresDelTrafico`.
   */
  private sinIncompatiblesDelTrafico<T extends { readonly xy: Punto }>(puestos: T[]): T[] {
    const otros = this.puestosDelTrafico();
    if (!otros.length || !this.aero.aipPuestos?.incompatibles) return puestos;
    const libres = puestos.filter(
      (p) => !incompatiblesCon(this.aero, p.xy[0], -p.xy[1]).some((q) => otros.some((o) => Math.hypot(o.xy[0] - q[0], o.xy[1] - q[1]) < 5)),
    );
    return libres.length ? libres : puestos;
  }

  /** De estos puestos, en los que caben tus alas con el tráfico que hay en los suyos, con la holgura de la clave C entre las dos puntas. */
  private conTusAlasLibres<T extends { readonly xy: Punto }>(puestos: readonly T[]): T[] {
    const otros = this.puestosDelTrafico();
    const mia = this.avion.wingSpan / 2;
    return puestos.filter((p) =>
      otros.every((o) => Math.hypot(o.xy[0] - p.xy[0], o.xy[1] - p.xy[1]) >= mia + o.semiala + HOLGURA_DE_CLAVE_C),
    );
  }

  /**
   * **Cómo aparca este avión en este campo**, si es de línea; `null` si es una
   * avioneta, que va siempre a la regla de la avioneta. Ver `ComoAparcaDeLinea`.
   */
  comoAparcaDeLinea(): ComoAparcaDeLinea | null {
    if (!esDeLinea(this.avion)) return null;
    this.puestosDeLinea();
    return this.comoAparca;
  }

  /** Ver `puestosDeLinea`. Se rehace con `deLineaGuardados`. */
  private comoAparca: ComoAparcaDeLinea = "con-sitio";

  /**
   * **Los puestos que tiene ahora el tráfico**, con la semiala de cada avión,
   * en los ejes del fichero —la y al norte—. Lo pone quien sabe del tráfico,
   * como `ocupados`. Solo se mira en una plataforma pequeña: ver
   * `libresDelTrafico`.
   */
  puestosDelTrafico: () => readonly { readonly xy: Punto; readonly semiala: number }[] = () => [];

  /**
   * **El puesto que es tuyo ahora**, en los ejes del mundo: al que vas si la
   * raya va a un puesto, y si no el de salida. Es el que el tráfico no puede
   * coger, ni el de al lado si las alas se tocan. Ver `tuPuesto` en
   * `trafico.ts`.
   */
  puestoQueTienes(): readonly [number, number] | null {
    if (this.destino === "puesto") {
      const fin = this.rutaVisible().at(-1);
      if (fin) return [fin[0], fin[1]];
    }
    return this.arranque();
  }

  /** Si un avión de línea cabe en este puesto: con sus alas y su margen lejos de toda pared. */
  private cabeDeLinea(xy: Punto): boolean {
    const holgura = this.avion.wingSpan / 2 + MARGEN_ENTRE_ALAS;
    for (const e of paredesDe(this.aero)) {
      // Con la caja más lejos que la holgura, la pared también lo está.
      if (aLaCajaDe(e, xy) > holgura + HOLGURA_DE_LA_CAJA) continue;
      if (aLaPolilinea(xy, e.anillo) < holgura) return false;
    }
    return true;
  }

  /** Ver `puestosDeLinea`. Se tira al mudarse de campo. */
  private deLineaGuardados: { ref: string | null; xy: Punto }[] | null = null;

  /**
   * **Si el vuelo sale de un puesto de contacto y llega a otro.**
   *
   * Un avión de pasarela embarca y desembarca pegado a la terminal, con el morro
   * hacia el edificio: se sale empujado por un tractor y se llega de frente, con
   * el señalero. Lo pone el juego en los vuelos de pasaje y en los de quien juega
   * pilotando uno de los reactores —ver `vaALaPasarela`, `world/remolque.ts` y el
   * ADR 0025—. Los demás siguen con la regla de siempre, la de la avioneta, que es
   * la de `puestosCandidatos`. Si el campo no tiene ninguno de contacto para este
   * avión, como siempre.
   */
  deContacto = false;

  /**
   * **Los puestos de contacto para este avión**: los de pasarela, pegados a un
   * edificio con el morro sin meterse en él, y solo en un campo que embarca por
   * pasarela. Ver `esDeContacto` y `edificiosDePasarela`.
   *
   * **Y que el AIP no lo desmienta** (H60f, `valeParaElEmpuje`): de contacto si la carta
   * lo dice, de salida con tractor y que admita el avión. Por la 18 de Barajas el plan
   * sacaba a los reactores empujados del 329, que la regla de la pared daba por de
   * contacto y el AIP publica de salida autónoma y sin pasarela.
   *
   * **Y si la carta no dice cuáles tienen pasarela, los que la tienen en la foto** (H87,
   * `tienePasarela`); y si tampoco se sabe, que le llegue una (H75, `leLlegaLaPasarela`) y que
   * con el morro mire a la terminal: ver `esDeContacto`.
   */
  private puestosDeContacto(): { ref: string | null; xy: Punto; aip?: DelAip }[] {
    if (this.deContactoGuardados) return this.deContactoGuardados;
    const morro = morroDe(this.avion);
    const edificios = edificiosDePasarela(this.aero);
    this.deContactoGuardados = vaALaPasarela(this.avion)
      ? this.puestosEnElAsfalto().filter(
          (p) =>
            valeParaElEmpuje(p.aip, this.avion.wingSpan) &&
            esDeContacto(p.xy[0], -p.xy[1], edificios, morro, p.aip, entradaDelPuesto(this.aero, p.xy[0], -p.xy[1])),
        )
      : [];
    return this.deContactoGuardados;
  }

  /**
   * **Si de este puesto se sale de espaldas**: empujado, con pasaje y a una pasarela; o, un turbohélice en un «R» de
   * Los Rodeos, en power-back, marcha atrás con sus hélices por donde lo llevaría el tractor (H165, `porPotenciaDe`).
   * Las dos van por la misma trayectoria y la ruta empieza donde acaba.
   */
  private saleDeEspaldas(puesto: Punto): boolean {
    return (this.deContacto && vaALaPasarela(this.avion)) || this.porPotenciaDe(puesto);
  }

  /**
   * **Si de este puesto sale en power-back** (H165): un turbohélice hasta el AT72 en un «R» con la observación (1) de
   * Los Rodeos. Ver `salePorPotencia`. En el grafo, `y` al norte.
   */
  porPotenciaDe(puesto: Punto): boolean {
    return salePorPotencia(this.aero, delAipEn(this.aero, puesto[0], -puesto[1]), {
      motor: this.avion.sound.engine,
      envergadura: this.avion.wingSpan,
    });
  }

  /**
   * **Si la ruta de este puesto es la de salir empujado**: el que tiene la terminal a lo que alcanza una
   * pasarela, y el que no la tiene y del que el tractor saca igual (H87, `saleConRemolque`): si el plan
   * pone ahí al avión, la ruta empieza donde el tractor lo deja.
   */
  private seEmpujaDe(x: number, z: number, edificios: ReturnType<typeof edificiosDePasarela>): boolean {
    const morro = morroDe(this.avion);
    if (esPuestoDeContacto(x, z, edificios, morro)) return true;
    const aip = delAipEn(this.aero, x, z);
    const entrada = entradaDelPuesto(this.aero, x, z);
    // O en power-back por su raya, el turbohélice que puede (H165).
    if (this.porPotenciaDe([x, -z]) && salePorSuRayaConPotencia(aip, entrada)) return true;
    return saleConRemolque(true, x, z, edificios, morro, aip, entrada);
  }

  /**
   * **Hacia dónde sale de espaldas el avión de este puesto, si sale por su raya pintada**
   * (H60c): la prolongación de la línea de entrada, en los ejes del grafo, para que la ruta
   * de salida empiece donde el tractor deja el avión, en la calle a la que llega esa recta
   * (`deEspaldas` en `rodajesDesde`). Solo si se sale empujado —con pasaje, un avión de
   * pasarela y un puesto de contacto— y la raya pintada mira al edificio
   * (`rumboDeLaPintada`): es con la que se aparca el avión. Si no, `null`, y la ruta sale
   * como siempre.
   *
   * Sin esto la ruta salía del puesto hacia la calle más cercana, que no siempre es la de
   * su línea de entrada: la del 13 de Los Rodeos que traía OpenStreetMap llegaba del sur-suroeste cruzando la
   * plataforma, y la ruta salía recta hacia el sur. Con el avión sobre su raya, el tractor
   * no tenía por dónde llevarlo a esa ruta, y se aparcaba con el rumbo de la ruta y no
   * sobre su raya (H60b, 202 de los 280 empujes del barrido en los que no coinciden).
   */
  private deEspaldasDesde(puesto: Punto): Punto | null {
    if (!this.saleDeEspaldas(puesto)) return null;
    const x = puesto[0];
    const z = -puesto[1];
    const edificios = edificiosDePasarela(this.aero);
    if (!this.seEmpujaDe(x, z, edificios)) return null;
    const pintada = rumboDeLaPintada(x, z, edificios, entradaDelPuesto(this.aero, x, z));
    if (pintada === null) return null;
    // La cola, hacia atrás por la raya: en el mundo (sen, −cos) del rumbo más media vuelta, y en el grafo la z cambia de signo.
    return [-Math.sin(pintada), -Math.cos(pintada)];
  }

  /**
   * **Las rutas de espaldas por la raya pintada cuando tuerce bajo el avión** (H169, `tuerceBajoElAvion`): la raya al
   * revés, de la parada a donde empieza, tal cual, y desde ahí de espaldas por la prolongación de su primer tramo hasta la
   * calle, como cualquier otra (`deEspaldas` en `rodajesDesde`). La del 11 de Los Rodeos viene de la R recta y tuerce en
   * sus últimos treinta metros: con la prolongación de su final la ruta de espaldas iba recta al 205 por la plataforma, el
   * empuje no la encontraba y el avión se quedaba en ella (por la 12) o cruzaba la plataforma en diagonal 235 m (por la
   * 30). `null` si de este puesto no se sale de espaldas o su raya no tuerce así; entonces, lo de siempre.
   */
  private porSuRayaQueTuerce(puesto: Punto, esperas: readonly Punto[], ocupados: Ocupados | undefined): (Ruta | null)[] | null {
    if (!this.saleDeEspaldas(puesto)) return null;
    const x = puesto[0];
    const z = -puesto[1];
    const entrada = entradaDelPuesto(this.aero, x, z);
    if (!entrada || entrada.length < 3 || !tuerceBajoElAvion(entrada) || !this.seEmpujaDe(x, z, edificiosDePasarela(this.aero)))
      return null;
    if (rumboDeLaPintada(x, z, edificiosDePasarela(this.aero), entrada) === null) return null;
    const alReves: Punto[] = [...entrada].reverse().map((q) => [q.x, -q.z]);
    const [inicio, siguiente] = [entrada[0]!, entrada[1]!];
    const largo = Math.hypot(inicio.x - siguiente.x, inicio.z - siguiente.z);
    if (largo < 1e-6) return null;
    const deEspaldas: Punto = [(inicio.x - siguiente.x) / largo, -(inicio.z - siguiente.z) / largo];
    return this.porSuPuerta(this.grafoDeSalida(puesto), alReves.at(-1)!, esperas, ocupados, { deEspaldas }).map(
      (r) => r && precedidaDe(alReves, null, alReves.length - 1, r),
    );
  }

  /**
   * **La ruta de salida de un puesto a su punto de espera**: hacia el APROAR que publica el AIP,
   * si lo publica y el tractor lo deja así (H76, `rutasHaciaElAproar`); si no, de espaldas por su
   * raya pintada hasta la calle a la que llega, si de ahí sale empujado y el tractor lo saca bien
   * por ella (H60c, `saleBienDeEspaldas`); y si no, como siempre, enganchada a la calle más cercana.
   */
  private salidaDesde(puesto: Punto, espera: Punto, desdeFuera = false): Ruta | null {
    const ocupados = this.ocupadosAhora(true);
    const haciaSuAproar = desdeFuera ? null : this.rutasHaciaElAproar(puesto, [espera], ocupados)[0];
    if (haciaSuAproar) return haciaSuAproar;
    const deEspaldas = desdeFuera ? null : this.deEspaldasDesde(puesto);
    if (deEspaldas) {
      // Sin la terminal a su alcance, sin sacar una rueda del pavimento, o no hay tractor (H87): ver `sacaBienPorSuRaya`.
      const sobrePavimento = !esPuestoDeContacto(puesto[0], -puesto[1], edificiosDePasarela(this.aero), morroDe(this.avion));
      // Por su raya, si tuerce bajo el avión (H169).
      const [porSuRaya = null] = this.porSuRayaQueTuerce(puesto, [espera], ocupados) ?? [];
      if (porSuRaya && this.saleBienDeEspaldas(puesto, porSuRaya, null, sobrePavimento)) return porSuRaya;
      const [porLaPintada = null] = this.porSuPuerta(this.grafoDeSalida(puesto), puesto, [espera], ocupados, { deEspaldas });
      if (porLaPintada && this.saleBienDeEspaldas(puesto, porLaPintada, null, sobrePavimento))
        return this.desdeDondeAcabaElEmpuje(puesto, [espera], [porLaPintada], deEspaldas, ocupados)[0] ?? porLaPintada;
    }
    return this.porSusMedios(puesto, [espera], ocupados, desdeFuera)[0] ?? null;
  }

  /**
   * **Las rutas de un puesto a cada punto de espera, saliendo por sus medios**: enganchado a la calle
   * más cercana —o a la que publica la casilla 20 (H85)—, y por la primera puerta de la plataforma que
   * se encuentra, si el AIP lo manda (H95).
   *
   * Y de la segunda línea de Tenerife Sur, **por delante**: se entra en él de la paralela, con el morro a
   * la calle de plataforma, y se sale recto a ella y hacia el umbral en uso («nosing to the threshold in
   * use», casilla 20.3.2.1 B; H95). Si por ahí no hay ruta, como siempre. Y del que tiene la raya dando la vuelta
   * alrededor de la parada, hacia delante, hacia donde empieza la raya (H149, `saleDeSuVuelta`). Y del que tiene pintada
   * su vuelta de salida, por ella (H150, `porSuVueltaDeSalida`).
   */
  private porSusMedios(puesto: Punto, esperas: readonly Punto[], ocupados: Ocupados | undefined, desdeFuera: boolean): (Ruta | null)[] {
    const grafo = this.grafoDeSalida(puesto);
    const porSuVuelta = desdeFuera ? null : this.porSuVueltaDeSalida(grafo, puesto, puesto, esperas, ocupados);
    if (porSuVuelta?.every((r) => r)) return porSuVuelta;
    const deFrente = saleDeFrente(this.aero, puesto, this.pista.heading) ?? saleDeSuVuelta(this.aero, puesto);
    const rutas = deFrente
      ? this.porSuPuerta(grafo, puesto, esperas, ocupados, deFrente, DELANTE_DE_QUIEN_RUEDA)
      : esperas.map(() => null);
    if (rutas.every((r) => r)) return rutas;
    const comoSiempre = this.porSuPuerta(grafo, puesto, esperas, ocupados, { desdeFuera, ...this.saleEn(puesto) });
    return rutas.map((r, k) => r ?? comoSiempre[k] ?? null);
  }

  /**
   * **Las rutas de un puesto que tiene pintada su vuelta de salida, por ella** (H150, `vueltaDeSalida`): el AG2 y el AG3
   * de Los Rodeos, que aparcan mirando hacia dentro de la losa. De la parada hacia delante por la vuelta, tal cual, hasta
   * la raya de entrada, y de ahí lo que da el buscador por ella hacia la calle, sin dar la vuelta. Desde `aqui`, lo que
   * queda de ella: el avión que ya va por la vuelta sigue por donde va (`aLaEsperaDesdeAqui`). `null` si el puesto no la
   * tiene, o si `aqui` no está sobre ella.
   */
  private porSuVueltaDeSalida(
    grafo: Grafo,
    puesto: Punto,
    aqui: Punto,
    esperas: readonly Punto[],
    ocupados: Ocupados | undefined,
  ): (Ruta | null)[] | null {
    const vuelta = vueltaDeSalida(this.aero, puesto);
    const resto = vuelta && loQueQuedaDe(vuelta.puntos, aqui, SOBRE_SU_VUELTA_DE_SALIDA);
    if (!vuelta || !resto) return null;
    const desde = this.porSuPuerta(grafo, vuelta.vuelveA, esperas, ocupados, { sentido: [vuelta.sentido] }, DELANTE_DE_QUIEN_RUEDA);
    const pintada = Math.max(0, vuelta.pintadaHasta - (vuelta.puntos.length - resto.length));
    return desde.map((r) => r && precedidaDe(resto, delAipEn(this.aero, puesto[0], -puesto[1])?.salePor?.[0] ?? null, pintada, r));
  }

  /**
   * **Las rutas de un puesto, por la primera puerta de su plataforma** (H95, `porLaPrimeraPuerta` en
   * `rodaje.ts`), si el AIP lo manda; si no, las del buscador.
   */
  private porSuPuerta(
    grafo: Grafo,
    desde: Punto,
    esperas: readonly Punto[],
    ocupados: Ocupados | undefined,
    opciones: NonNullable<Parameters<typeof rodajesDesde>[5]>,
    margen?: number,
  ): (Ruta | null)[] {
    const trazar = (g: Grafo) => rodajesDesde(g, desde, esperas, 220, ocupados, opciones);
    return porLaPrimeraPuerta(grafo, trazar(grafo), this.aero.aipPuestos?.primeraPuerta, trazar, margen);
  }

  /**
   * **El grafo con las calles por las que el AIP saca de este puesto** (H85, `grafoPorSusCalles`);
   * el de siempre si no las publica.
   */
  private grafoDeSalida(puesto: Punto): Grafo {
    return this.porLasDeLaCasilla(delAipEn(this.aero, puesto[0], -puesto[1])?.salePor);
  }

  /** Y con las de llegar a él con la pista en uso. */
  private grafoDeLlegada(puesto: Punto): Grafo {
    const aip = delAipEn(this.aero, puesto[0], -puesto[1]);
    const suyas = llegaPorDe(aip, this.pista.heading);
    // Con la calle que pasa por él, que la casilla da por sabida: «PRKG from 13 to 18: TWY L2 - assigned stand».
    return this.porLasDeLaCasilla(suyas && aip?.salePor ? [...new Set([...suyas, aip.salePor[0]!])] : suyas);
  }

  /** Y en cuál se engancha el puesto, al salir y al llegar: ver `saleEn` y `llegaEn` en `rodajesDesde`. */
  private saleEn(puesto: Punto): { readonly saleEn?: (t: Tramo) => boolean } {
    const suyas = delAipEn(this.aero, puesto[0], -puesto[1])?.salePor;
    return suyas && this.aero.aipPuestos?.callesDePlataforma ? { saleEn: this.esDeLaCalle(suyas[0]!) } : {};
  }

  private llegaEn(puesto: Punto): Pick<NonNullable<Parameters<typeof rodajeEntre>[5]>, "llegaEn" | "llegaPorSuRaya"> {
    const aip = delAipEn(this.aero, puesto[0], -puesto[1]);
    const calles = this.aero.aipPuestos?.callesDePlataforma;
    const ultima = llegaPorDe(aip, this.pista.heading)?.at(-1);
    if (!ultima || !calles) return {};
    // «FM TWY T3 - assigned stand»: de la paralela al puesto. Si no, de la calle de la plataforma que pasa por él.
    const suya = aip?.salePor?.[0];
    const llegaEn = this.esDeLaCalle(calles.includes(ultima) && suya && calles.includes(suya) ? suya : ultima);
    // Y por su raya pintada, si la tiene: de la calle de la que sale, de frente a la parada.
    const entrada = puestoEn(this.aero, puesto[0], -puesto[1])?.entrada;
    const [a, b] = [entrada?.at(-2), entrada?.at(-1)];
    if (!entrada || !a || !b) return { llegaEn };
    let mide = 0;
    for (let i = 1; i < entrada.length; i++) mide += Math.hypot(entrada[i]![0] - entrada[i - 1]![0], entrada[i]![1] - entrada[i - 1]![1]);
    return { llegaEn, llegaPorSuRaya: { haciaAtras: [a[0] - b[0], a[1] - b[1]], mide } };
  }

  /**
   * Si un tramo es de esa calle: lleva su letra, o es el que une dos de la plataforma en un cruce,
   * que en OpenStreetMap va sin ella —entre la A1 y la A2 de Fuerteventura, setenta y ocho metros—.
   */
  private esDeLaCalle(letra: string): (t: Tramo) => boolean {
    const calles = this.aero.aipPuestos?.callesDePlataforma ?? [];
    const { desde, tramos } = this.grafo;
    return (t) => {
      if (t.ref !== null) return t.ref === letra;
      const vecinas = [...(desde[t.a] ?? []), ...(desde[t.b] ?? [])].map((k) => tramos[k]!.ref).filter((r) => r !== null);
      return vecinas.includes(letra) && vecinas.every((r) => calles.includes(r));
    };
  }

  private porLasDeLaCasilla(suyas: readonly string[] | null | undefined): Grafo {
    const calles = this.aero.aipPuestos?.callesDePlataforma;
    return suyas && calles ? grafoPorSusCalles(this.grafo, suyas, new Set(calles)) : this.grafo;
  }

  /**
   * **Si el tractor saca bien el avión por su raya pintada con esta ruta** (H60c): con la
   * ruta como se pinta (`alisarRuta`), el empuje de `empujeDesdeElPuesto` deja el avión
   * sobre su raya pintada, que es cuando cumple las tres de la H60b —de culo en todo él,
   * sobre la ruta y mirando por ella—. Si no las cumple, la ruta de espaldas no se usa: con
   * ella, lo que queda es el empuje de la raya del plan sin mirar, y en el 24 de Los Rodeos
   * era el de «La esquina, que vio el banco». Así ningún empuje que salía bien sale peor.
   *
   * **Y sin sacar las ruedas del pavimento** (H81): con `sobrePavimento`, ni un metro; sin él, lo
   * que mide el avión entre ejes, que es una rueda que se sale por el borde al girar. El 388 de
   * Barajas acaba con las principales a cinco metros del borde de la J-6, y es la única manera
   * de dejarlo mirando a su calle. El que se mete en la hierba no sale bien, acabe como acabe.
   *
   * Se guarda por puesto y por los primeros quinientos metros de la ruta, que es todo lo que
   * mira el empuje: elegir el par de salida pregunta por el mismo puesto con cada punto de
   * espera, y casi todas sus rutas salen del puesto igual.
   */
  private saleBienDeEspaldas(
    puesto: Punto,
    ruta: Ruta,
    aproar: readonly number[] | null = null,
    sobrePavimento = false,
  ): boolean {
    let andado = 0;
    const firma: string[] = [];
    for (let i = 0; i < ruta.puntos.length && andado <= 500; i++) {
      const p = ruta.puntos[i]!;
      if (i > 0) andado += Math.hypot(p[0] - ruta.puntos[i - 1]![0], p[1] - ruta.puntos[i - 1]![1]);
      firma.push(`${p[0].toFixed(1)},${p[1].toFixed(1)}`);
    }
    const clave = `${this.avion.id}|${puesto[0].toFixed(2)},${puesto[1].toFixed(2)}|${aproar?.join(",") ?? ""}|${firma.join(";")}`;
    const ya = this.empujesMirados.get(clave);
    if (ya !== undefined) return ya <= (sobrePavimento ? 0 : this.avion.batalla);
    if (this.empujesMirados.size > 2000) this.empujesMirados.clear();
    const x = puesto[0];
    const z = -puesto[1];
    const { puntos } = this.comoSePinta(ruta);
    const morro = morroDe(this.avion);
    const enElSuyo = empujeDesdeElPuesto(
      { x, z },
      edificiosDePasarela(this.aero),
      puntos.map(([px, pz]) => ({ x: px, z: pz })),
      entradaDelPuesto(this.aero, x, z),
      this.avion.batalla,
      (r) => conLaRuedaEn({ x, z }, r, morro),
    );
    /*
     * Hacia el APROAR, además, con el morro hacia él; y si el puesto no tiene raya pintada o no se
     * puede salir por ella, con las mismas tres condiciones por la raya del plan.
     */
    const empuje = enElSuyo?.empuje;
    const raya = puntos.map(([px, pz]) => ({ x: px, z: pz }));
    const bien = aproar
      ? !!empuje &&
        cumpleElAproar(empuje.poses.at(-1)!.rumbo, aproar) &&
        (enElSuyo.porLaPintada || (!rayaDeLado(enElSuyo.rumbo, raya) && acabaEnLaCalle(empuje, raya, this.avion.batalla)))
      : enElSuyo?.porLaPintada === true;
    // Y cuánto pisa fuera del pavimento, m (H81): el que no sale bien, infinito; y el que se mete por una puerta que no debe (H88).
    let fuera = Infinity;
    if (bien && empuje && !this.seMetePorUnaPuerta(empuje.poses)) {
      const f = fueraDelPavimento(this.avion, empuje.poses, pavimentoDibujado(this.aero));
      fuera = f.alAcabar > 0 ? Math.max(f.metros, 1) : f.metros;
    }
    this.empujesMirados.set(clave, fuera);
    return fuera <= (sobrePavimento ? 0 : this.avion.batalla);
  }

  /**
   * **Si el empuje se mete por una puerta de plataforma que el AIP manda dejar libre** (H88,
   * `aipPuestos.puertasLibres`): si alguna rueda pasa por su calle. Sin el dato, ninguna.
   */
  private seMetePorUnaPuerta(poses: Parameters<typeof fueraDelPavimento>[1]): boolean {
    const puertas = this.aero.aipPuestos?.puertasLibres;
    if (!puertas?.length) return false;
    const suyas = this.aero.taxiways.filter((t) => t.ref && puertas.includes(t.ref));
    return poses.some((q) =>
      ruedasEn(this.avion, q).some((r) =>
        suyas.some((t) => aLaPolilinea([r.x, -r.z], t.path) < (t.widthM ?? ANCHO_RODADURA) / 2),
      ),
    );
  }

  /** Ver `saleBienDeEspaldas`. Se tira al mudarse de campo. */
  private readonly empujesMirados = new Map<string, number>();

  /**
   * **Las rutas de un puesto hacia su APROAR** (H76), a cada punto de espera: la calle a la que
   * sale el empuje, en el sentido que publica el AIP, y por las calles desde ahí; `null` donde no
   * la hay o el tractor no lo deja así. La pista en uso puede quedar del otro lado: se rueda hacia
   * el APROAR igual, que es por donde lo saca el aeropuerto.
   *
   * De espaldas por su raya pintada; si por ella no sale, perpendicular a la pared, que es como se
   * empuja de un puesto del que no se tiene la raya; y si tampoco, por la calle más cercana, y por
   * la que se llega atravesado a ella (`enganchesAtravesados`, H81). De espaldas, primero por la primera calle que encuentra, que es la de su plataforma. Y antes que
   * ninguna, la que va entera sobre pavimento (H81); la que saca una rueda por el borde, solo si
   * no hay otra (`saleBienDeEspaldas`). Y donde el AIP manda dejar libres las puertas de la plataforma,
   * la que se mete de espaldas por una no vale, y se prueba la que tuerce antes (`porLaRectaDeSuCalle`, H88).
   */
  private rutasHaciaElAproar(puesto: Punto, esperas: readonly Punto[], ocupados?: Ocupados): (Ruta | null)[] {
    const rutas: (Ruta | null)[] = esperas.map(() => null);
    if (!this.saleDeEspaldas(puesto)) return rutas;
    const aproar = aproarDe(delAipEn(this.aero, puesto[0], -puesto[1]), this.pista.heading);
    if (!aproar || !this.seEmpujaDe(puesto[0], -puesto[1], edificiosDePasarela(this.aero))) return rutas;
    const haciaEl = this.rutasHacia(aproar, puesto, esperas, ocupados);
    /*
     * **Y si hacia él no le queda más puerta que una por la que no cabe, hacia el otro lado y por otra** (H97). La
     * casilla 20.3.3 de Tenerife Sur no deja salir por la D1 a la 07 a los de letra E, y del R45 y del R47, con
     * el morro a la 07, no hay otra por delante; la 20.3.2.1 exceptúa el APROAR del umbral en uso «when there are
     * operational or safety reasons», y a los de letra F del S41 los saca por la D2. Así los dos grandes salen
     * empujados hacia la 25 y bajan por la primera puerta de ese lado.
     */
    const estrechas = this.puertasEstrechas();
    const porUnaEstrecha = (r: Ruta | null): boolean => !!r && r.letras.some((l) => estrechas.includes(l));
    if (!estrechas.length || !haciaEl.some(porUnaEstrecha)) return haciaEl;
    const alOtroLado = this.rutasHacia(aproar.map((a) => a + Math.PI), puesto, esperas, ocupados);
    return haciaEl.map((r, k) => {
      const otra = alOtroLado[k];
      return porUnaEstrecha(r) && otra && !porUnaEstrecha(otra) && !(otra.ocupada && !r!.ocupada) ? otra : r;
    });
  }

  /** Las puertas de la plataforma por las que el AIP no deja pasar a este avión. Ver `rutasHaciaElAproar`. */
  private puertasEstrechas(): readonly string[] {
    const puertas = this.aero.aipPuestos?.primeraPuerta?.puertas ?? [];
    return (this.aero.restriccionesDeRodaje ?? [])
      .filter((r) => r.calle && puertas.includes(r.calle) && this.avion.wingSpan > r.masDeM)
      .map((r) => r.calle!);
  }

  /** Las de un puesto con el morro, al acabar el empuje, hacia alguno de estos rumbos: ver `rutasHaciaElAproar`. */
  private rutasHacia(aproar: readonly number[], puesto: Punto, esperas: readonly Punto[], ocupados?: Ocupados): (Ruta | null)[] {
    const rutas: (Ruta | null)[] = esperas.map(() => null);
    const x = puesto[0];
    const z = -puesto[1];
    const aip = delAipEn(this.aero, x, z);
    const edificios = edificiosDePasarela(this.aero);
    const sentido = aproar.map(enElGrafo);
    const alEdificio = rumboAlEdificio(x, z, edificios);
    const pared = alEdificio === null ? null : enElGrafo(alEdificio + Math.PI);
    const entrada = entradaDelPuesto(this.aero, x, z) ?? [];
    let pintadaHasta = 0;
    for (let i = 1; i < entrada.length; i++)
      pintadaHasta += Math.hypot(entrada[i]!.x - entrada[i - 1]!.x, entrada[i]!.z - entrada[i - 1]!.z);
    const maneras = [
      ...[
        { deEspaldas: this.deEspaldasDesde(puesto), pintadaHasta: pintadaHasta + JUNTO_A_LA_CALLE },
        { deEspaldas: pared, pintadaHasta: 0 },
      ].flatMap((manera) =>
        manera.deEspaldas ? [{ ...manera, enLaPrimera: true }, { ...manera, enLaPrimera: false }] : [],
      ),
      { deEspaldas: null },
      ...[0, 16, 32].map((atravesada) => ({ deEspaldas: null, atravesada })),
    ];
    // Por las calles que publica para salir de él, si las publica (H85); si por ellas no sale, como siempre.
    const grafo = this.grafoDeSalida(puesto);
    const porLasSuyas = aip?.salePor && this.vaPorSuSalida(aip.salePor);
    const trazadas = new Map<(typeof maneras)[number], (Ruta | null)[]>();
    for (const soloPorLasSuyas of porLasSuyas ? [true, false] : [false])
      for (const sobrePavimento of [true, false])
        for (const manera of maneras) {
          if (rutas.every((r) => r)) break;
          let delSentido = trazadas.get(manera);
          if (!delSentido)
            trazadas.set(manera, (delSentido = this.porSuPuerta(grafo, puesto, esperas, ocupados, { ...manera, sentido })));
          const vale = (r: Ruta): boolean => !soloPorLasSuyas || !porLasSuyas || porLasSuyas(r);
          const buenas = delSentido.map((r, k) =>
            !rutas[k] && r && vale(r) && this.saleBienDeEspaldas(puesto, r, aproar, sobrePavimento) ? r : null,
          );
          /*
           * Y empujando un poco más, si así se llega a un ramal que queda antes del cruce (H79). Donde
           * manda la casilla 20 (H85), también desde la que no va por las suyas: al 18 de Fuerteventura
           * la L2 le queda detrás, y de su cruce al sur no hay otra que la L3.
           */
          const desde = soloPorLasSuyas ? delSentido.map((r, k) => (rutas[k] ? null : r)) : buenas;
          const pasando = manera.deEspaldas
            ? this.desdeDondeAcabaElEmpuje(puesto, esperas, desde, manera.deEspaldas, ocupados, aproar, sobrePavimento, grafo, porLasSuyas)
            : [];
          // Y torciendo antes de la curva de la calle, donde por ella se metería por una puerta (H88).
          const porLaRecta =
            manera.deEspaldas && this.aero.aipPuestos?.puertasLibres?.length && rutas.some((r, k) => !r && !buenas[k])
              ? porLaRectaDeSuCalle(grafo, puesto, esperas, manera.deEspaldas, sentido, {
                  maxSalto: 220,
                  pintadaHasta: manera.pintadaHasta,
                  ocupados,
                }).map((r, k) =>
                  r && !rutas[k] && !buenas[k] && vale(r) && this.saleBienDeEspaldas(puesto, r, aproar, sobrePavimento) ? r : null,
                )
              : [];
          buenas.forEach((r, k) => {
            const otra = pasando[k];
            const ruta = (otra && vale(otra) ? otra : r) ?? porLaRecta[k];
            if (!ruta || rutas[k]) return;
            this.conAproar.add(ruta);
            rutas[k] = ruta;
          });
        }
    return rutas;
  }

  /**
   * **Si una ruta sale por las calles que publica el AIP para su puesto** (H85): por la última que
   * nombra, que es la que deja la plataforma, y sin otra de plataforma que las suyas.
   */
  private vaPorSuSalida(salePor: readonly string[]): (ruta: Ruta) => boolean {
    const calles = this.aero.aipPuestos?.callesDePlataforma ?? [];
    const otras = new Set(calles.filter((c) => !salePor.includes(c)));
    const sale = salePor[salePor.length - 1]!;
    return (ruta) => ruta.letras.includes(sale) && !ruta.letras.some((l) => otras.has(l));
  }

  /**
   * **De estas rutas de espaldas, las que salen mejor empezando donde acaba el empuje** (H79,
   * `pasandoElCruce` en `rodaje.ts`): si el tractor, empujando por la calle unos metros más allá
   * del cruce, deja el avión antes de un ramal por el que se rueda menos, y lo saca bien así.
   * `null` donde no.
   */
  private desdeDondeAcabaElEmpuje(
    puesto: Punto,
    esperas: readonly Punto[],
    rutas: readonly (Ruta | null)[],
    deEspaldas: Punto,
    ocupados?: Ocupados,
    aproar: readonly number[] | null = null,
    sobrePavimento = true,
    grafo: Grafo = this.grafo,
    porLasSuyas?: (ruta: Ruta) => boolean,
  ): (Ruta | null)[] {
    if (!rutas.some((r) => r)) return rutas.map(() => null);
    return pasandoElCruce(grafo, esperas, rutas, deEspaldas, ocupados, porLasSuyas).map((r) =>
      r && this.saleBienDeEspaldas(puesto, r, aproar, sobrePavimento) ? r : null,
    );
  }

  /**
   * Las rutas que salen hacia el APROAR de su puesto: si hay que recalcularlas con el avión ya en
   * la calle, se recalculan hacia donde mira. Ver `trazarDesdeAqui`.
   */
  private readonly conAproar = new WeakSet<Ruta>();

  /** Ver `puestosDeContacto`. Se tira al mudarse de campo. */
  private deContactoGuardados: { ref: string | null; xy: Punto; aip?: DelAip }[] | null = null;

  /**
   * De dónde se puede salir: los de contacto con pasaje, si los hay; si no, los
   * de línea para un avión de línea —ver `puestosDeLinea`— y los de siempre
   * para una avioneta.
   */
  private puestosDeSalidaPosibles(): { ref: string | null; xy: Punto }[] {
    const contacto = this.deContacto ? this.puestosDeContacto() : [];
    if (contacto.length) return contacto;
    return esDeLinea(this.avion) ? this.puestosDeLinea() : this.puestosCandidatos(true);
  }

  /**
   * **Las rutas de salida de cada campo vecino, buscadas antes de llegar** (ADR
   * 0028, enmienda H266), por aeródromo.
   *
   * Al cambiar de campo en el aire —al cruzar a la isla de enfrente, o al
   * saltar encima de ella— el plan se muda y el señalero se coloca en el
   * puesto de salida de allí, que se elige en ese mismo fotograma con unas
   * decenas de búsquedas de camino: de 22 a 28 ms en el cuadro del salto de El
   * Hierro a La Gomera, con la CPU ×4 y la Intel. Son las mismas búsquedas
   * para el mismo campo con la misma pista en uso, así que se hacen antes, en
   * un rato libre, con un plan gemelo que no se ve (`prepararLaSalidaEn`).
   */
  private readonly salidasPreparadas = new Map<
    Aerodrome,
    RutasDeSalida & { readonly pista: PistaDelPlan; readonly deContacto: boolean }
  >();
  /** Cuántas veces se eligió el par de salida con rutas preparadas. Para el banco y las pruebas. */
  salidasPreparadasUsadas = 0;

  /**
   * **Busca ya las rutas de salida de otro campo**, para cuando el plan se mude
   * a él con esta pista: ver `salidasPreparadas`. Lo pide el juego en un rato
   * libre, para cada vecino.
   *
   * Lo que se guarda es solo lo que no depende del día: las rutas de cada
   * puesto a cada espera y lo que se rueda de vuelta. Cuánta pista se remonta
   * y las vueltas de la entrada se cuentan al llegar, con el aire, el viento y
   * lo que pese el avión entonces, y con ellas se elige como siempre. Y se usan
   * solo si al llegar todo lo demás es igual —la pista, si se sale empujado,
   * los puestos posibles (que cambian con la hora y, en una plataforma
   * pequeña, con el tráfico que hay aparcado) y las esperas—; si no, se buscan
   * entonces, como antes. Ver `rutasPreparadas`.
   */
  prepararLaSalidaEn(aero: Aerodrome, pista: PistaDelPlan): void {
    if (aero === this.aero) return;
    const gemelo = new PlanDeVuelo(aero, pista, this.cota, this.avion);
    gemelo.deContacto = this.deContacto;
    gemelo.alturaDelSol = this.alturaDelSol;
    gemelo.puestosDelTrafico = this.puestosDelTrafico;
    gemelo.diaDeDespegue = this.diaDeDespegue;
    const puestos = gemelo.puestosDeSalidaPosibles();
    const rutas = gemelo.rutasDeSalida(puestos, gemelo.esperasPosibles(), false);
    this.salidasPreparadas.set(aero, {
      ...rutas,
      pista: { ...pista },
      deContacto: this.deContacto,
    });
  }

  /**
   * Las rutas preparadas para estos puestos en el campo de ahora, si valen: con
   * la misma pista, el mismo `deContacto`, los mismos puestos y las mismas
   * esperas que se usarían ahora. Ver `prepararLaSalidaEn`.
   */
  private rutasPreparadas(puestos: readonly { ref: string | null; xy: Punto }[]): RutasDeSalida | undefined {
    const p = this.salidasPreparadas.get(this.aero);
    if (!p || p.deContacto !== this.deContacto || !mismaPistaDelPlan(p.pista, this.pista)) return undefined;
    if (p.puestos.length !== puestos.length || p.puestos.some((q, i) => q.ref !== puestos[i]!.ref)) return undefined;
    if (!mismosPuntos(p.puestos.map((q) => q.xy), puestos.map((q) => q.xy))) return undefined;
    const esperas = this.esperasPosibles();
    if (!mismosPuntos(p.esperas, esperas)) return undefined;
    this.salidasPreparadasUsadas++;
    // Con las esperas de aquí, que son las mismas: el par lleva los puntos de este plan y no los del gemelo.
    return { ...p, esperas };
  }

  /**
   * El par puesto + punto de espera con el que menos se rueda.
   *
   * **Se eligen juntos, y por metros rodados.** Por separado no sale: el
   * puesto más cercano a la cabecera puede estar al otro lado de un aeropuerto
   * sin conexión directa, y la intersección que se ve al lado del puesto puede
   * pedir un rodeo. Los dos se probaban por línea recta y los dos acertaban
   * por separado y fallaban juntos: 244 segundos de rodaje en Tenerife Norte,
   * «cuatro minutos en una pista, eso un niño no lo aguanta».
   *
   * Se calcula una vez y se guarda: son unas decenas de búsquedas de camino en
   * un grafo de unos cientos de nudos, y el sitio del que se sale **tiene que
   * ser el mismo siempre** — quien juega se aprende su puesto.
   */
  private parDeSalida(): {
    puesto: { ref: string | null; xy: Punto };
    espera: Punto;
  } | null {
    if (this.par !== undefined) return this.par;
    this.par = null;
    const puestos = this.puestosDeSalidaPosibles();
    const pares = this.paresDeSalida(puestos, false, this.rutasPreparadas(puestos));
    this.paresVistos = pares.map((p) => ({
      ref: p.puesto.ref,
      ida: Math.round(p.ida),
      viaje: Math.round(p.viaje),
      cruza: p.cruza,
    }));
    let donde = this.elegirSalida(pares);
    /*
     * **Y de un puesto del que el tractor sepa sacarlo** (H60f): si de ahí se sale empujado y
     * la raya sale del puesto de lado —el empuje se queda en quince metros con el avión
     * atravesado a ella— o el empuje saca una rueda del pavimento (H81), el siguiente de la
     * lista que no, hasta `OTROS_SI_SALE_DE_LADO`; si ninguno, el primero, como antes. Con el
     * AIP el 329 de Barajas dejó de ser de contacto, y por la 18 el plan pasó al 330, que sale
     * así (los «siguen mal» de la H60e).
     */
    if (donde && this.deContacto && vaALaPasarela(this.avion)) {
      let quedan = pares;
      let otro: ParDeSalida | null = donde;
      for (let i = 0; otro && i < OTROS_SI_SALE_DE_LADO && this.saleMal(otro); i++) {
        const fuera = otro.puesto;
        quedan = quedan.filter((p) => p.puesto !== fuera);
        otro = this.elegirSalida(quedan);
      }
      if (otro && !this.saleMal(otro)) donde = otro;
    }
    if (donde) this.par = { puesto: donde.puesto, espera: donde.espera };
    return this.par;
  }

  /**
   * **Si de este par se sale empujado con la raya de lado, o sacando una rueda del pavimento**: con
   * la ruta como se pinta y el avión aparcado como lo pone `empujeDesdeElPuesto`, la raya sale a
   * más de cincuenta grados de su cola (`rayaDeLado`), o el empuje pisa fuera
   * (`empujaSobrePavimento`, H81). Solo si de ahí se sale empujado.
   */
  private saleMal(par: ParDeSalida): boolean {
    const [px, py] = par.puesto.xy;
    const x = px;
    const z = -py;
    const edificios = edificiosDePasarela(this.aero);
    const morro = morroDe(this.avion);
    if (!this.seEmpujaDe(x, z, edificios)) return false;
    const ruta = this.salidaDesde(par.puesto.xy, par.espera);
    if (!ruta) return false;
    const { puntos } = this.comoSePinta(ruta);
    const raya = puntos.map(([qx, qz]) => ({ x: qx, z: qz }));
    const enElSuyo = empujeDesdeElPuesto(
      { x, z },
      edificios,
      raya,
      entradaDelPuesto(this.aero, x, z),
      this.avion.batalla,
      (r) => conLaRuedaEn({ x, z }, r, morro),
    );
    if (enElSuyo === null) return false;
    if (rayaDeLado(enElSuyo.rumbo, raya)) return true;
    return !!enElSuyo.empuje && !empujaSobrePavimento(this.avion, enElSuyo.empuje.poses, pavimentoDibujado(this.aero));
  }

  /**
   * Cada par puesto + punto de espera que se deja rodar, con lo que hace falta
   * para elegir. Ver `parDeSalida` y `elegirSalida`.
   */
  private paresDeSalida(
    puestos: readonly { ref: string | null; xy: Punto }[],
    desdeFuera: boolean,
    /** Las rutas ya buscadas para estos puestos y sus esperas, si las hay. Ver `rutasPreparadas`. */
    hechas?: RutasDeSalida,
  ): ParDeSalida[] {
    const esperas = hechas?.esperas ?? this.esperasPosibles();
    const { casa, rutas } = hechas ?? this.rutasDeSalida(puestos, esperas, desdeFuera);
    const pares: ParDeSalida[] = [];
    for (const [i, puesto] of puestos.entries()) {
      esperas.forEach((espera, k) => {
        const ruta = rutas[i]?.[k] ?? null;
        /*
         * **Y tiene que ser un camino, no un salto.**
         *
         * El buscador engancha cada punta a la calle más cercana por donde
         * cae y une el resto por las calles, así que lo único que no va por
         * una calle son esas dos rectas: del puesto a la calle y de la calle
         * a la doble raya. Lo dice el buscador, que es quien sabe cuáles son;
         * ver `Ruta.enganche`. Y ya no pueden cruzar hierba: si la recta no va
         * por pavimento, el buscador no la tira.
         *
         * Antes esto se medía contando puntos —menos de cinco, fuera—, y era
         * un apaño que valía mientras todos los aeródromos tuvieran calles de
         * rodaje enredadas. En Mariscal Estigarribia hay **una sola calle**:
         * la ruta del puesto a la doble raya son 361 metros de asfalto en
         * cuatro puntos, y el filtro la tiraba. El juego arrancaba el vuelo ya
         * autorizado, con el motor en marcha y sin rodaje ninguno.
         *
         * **Y ya no hay tope de largo para esas rectas.** Había uno, de
         * ciento diez metros, puesto para tirar el atajo por el campo cuando
         * nadie miraba por dónde iba la recta. Ahora se mira, y lo que se
         * llevaba por delante era lo contrario: en Los Rodeos la plataforma
         * solo sale a la red por una calle, y desde diez de sus puestos se
         * llega a ella cruzando ciento noventa metros de plataforma, que es
         * como se sale de una plataforma. Sin esos diez, el juego arrancaba
         * en otro puesto.
         */
        if (!ruta) return;
        pares.push({
          puesto,
          espera,
          ida: ruta.largo,
          viaje: ruta.largo + casa[i]!,
          cruza: this.cruzaElAsfalto(ruta.puntos),
          porDelante: this.pistaQueQueda(espera),
          // Lo que se remonta y las vueltas de la entrada cuentan con el día de hoy: aquí, y no en las rutas.
          remonta: this.pistaParaRemontar(espera),
          vueltas:
            mediasVueltas(ruta.puntos.slice(ruta.vuelveEn ?? 0), ruta.vuelveEn === undefined ? SALIR_DEL_PUESTO : 0) +
            this.vueltasDeLaEntrada(espera),
        });
      });
    }
    return pares;
  }

  /**
   * **Las rutas de salida de cada puesto a cada espera, y lo que se rueda de
   * vuelta a cada puesto**: lo caro de `paresDeSalida`, unas decenas de
   * búsquedas de camino, y lo que no depende del día —el aire, el viento y lo
   * que pesa el avión, que deciden cuánta pista se remonta—. Solo de las
   * calles del campo, de la pista en uso, del avión y de si sale empujado
   * (`deContacto`). Ver `prepararLaSalidaEn`.
   */
  private rutasDeSalida(
    puestos: readonly { ref: string | null; xy: Punto }[],
    esperas: Punto[],
    desdeFuera: boolean,
  ): RutasDeSalida {
    /*
     * **Y se cuenta el viaje entero: la ida y la vuelta.**
     *
     * Contando solo la ida sale un puesto pegado a su entrada y a dos
     * kilómetros de donde se toma tierra: 34 segundos de ida y **227 de
     * vuelta**, que es la misma queja de siempre con el reloj al revés. Lo que
     * cansa no es salir: es el viaje.
     *
     * La vuelta se estima desde donde un avión ligero ha dejado de correr —mil
     * metros pasado el umbral— hasta el puesto. No hace falta más precisión:
     * lo que se está comparando son puestos entre sí.
     */
    // Contado desde el umbral de aterrizar, que con el umbral desplazado está
    // pista adentro: se deja de correr mil metros después de donde se toca.
    const dondeSePara = puntoDePista(
      this.pista,
      hastaElUmbralDeToma(this.pista) - TRAS_TOMAR_TIERRA,
    );
    const traeDeVuelta: Punto = [dondeSePara[0], -dondeSePara[1]];

    /*
     * Y las vueltas, de una sola búsqueda: salen todas del mismo sitio, y
     * `rodajesDesde` corre el buscador una vez por origen. Es lo mismo que
     * pedirlas de una en una —`rodajeEntre` es esto con un destino—, con un
     * Dijkstra en vez de uno por puesto.
     */
    const vueltas = rodajesDesde(
      this.grafo,
      traeDeVuelta,
      puestos.map((p) => p.xy),
      600,
    );
    const casa: number[] = [];
    const todas: (Ruta | null)[][] = [];
    for (const [i, puesto] of puestos.entries()) {
      const vuelta = vueltas[i] ?? null;
      casa.push(vuelta ? vuelta.largo : 0);
      // Hacia su APROAR, si la carta lo da y el tractor lo deja así (H76).
      const rutas = desdeFuera ? esperas.map(() => null) : this.rutasHaciaElAproar(puesto.xy, esperas);
      if (!rutas.every((r) => r)) {
        const deEspaldas = desdeFuera ? null : this.deEspaldasDesde(puesto.xy);
        const grafo = this.grafoDeSalida(puesto.xy);
        const comoSiempre = this.porSusMedios(puesto.xy, esperas, undefined, desdeFuera);
        // Por su raya pintada donde el tractor saca bien el avión por ella (H60c); si no, como siempre.
        const porLaPintada = deEspaldas
          ? this.porSuPuerta(grafo, puesto.xy, esperas, undefined, { deEspaldas })
          : [];
        const buenas = comoSiempre.map((_, k) => {
          const p = porLaPintada[k];
          return !rutas[k] && p && this.saleBienDeEspaldas(puesto.xy, p) ? p : null;
        });
        const pasando = deEspaldas
          ? this.desdeDondeAcabaElEmpuje(puesto.xy, esperas, buenas, deEspaldas, undefined, null, true, grafo)
          : [];
        // Por su raya, si tuerce bajo el avión (H169).
        const porSuRaya = (deEspaldas && this.porSuRayaQueTuerce(puesto.xy, esperas, undefined)) || [];
        const sobrePavimento = !esPuestoDeContacto(puesto.xy[0], -puesto.xy[1], edificiosDePasarela(this.aero), morroDe(this.avion));
        const suyas = comoSiempre.map((_, k) => {
          const p = porSuRaya[k];
          return !rutas[k] && p && this.saleBienDeEspaldas(puesto.xy, p, null, sobrePavimento) ? p : null;
        });
        /*
         * **Y en power-back, de espaldas o a otra espera** (H169): de un «R» se sale en retroceso hasta la calle (AD 2-GCXO
         * PDC 1.3, (1), y casilla 20.1.2 D), y la ruta hacia delante no es una salida de ese puesto. Si de espaldas sale
         * bien a alguna espera, las que solo tienen la de hacia delante no se ofrecen. Del 23 de Los Rodeos por la 12, el
         * JAZ 50 y el JAZ 60 elegían el Z1, al que de espaldas no se llega sin subir la Z hacia la plataforma, y salían
         * dados la vuelta por ella. Solo el power-back: el reactor de un puesto de contacto va siempre con tractor.
         */
        const soloDeEspaldas =
          this.porPotenciaDe(puesto.xy) && comoSiempre.some((_, k) => suyas[k] ?? pasando[k] ?? buenas[k]);
        comoSiempre.forEach((r, k) => {
          rutas[k] ??= suyas[k] ?? pasando[k] ?? buenas[k] ?? (soloDeEspaldas ? null : r);
        });
      }
      todas.push(rutas.map((r) => r ?? null));
    }
    return { puestos, esperas, casa, rutas: todas };
  }

  /**
   * De todos los pares que se dejan rodar, el que se usa.
   *
   * Es una lista de preferencias **por orden**, y el orden es la lección: lo
   * de arriba no se cambia por nada de lo de abajo.
   */
  private elegirSalida(pares: readonly ParDeSalida[]): ParDeSalida | null {
    if (!pares.length) return null;
    /*
     * **Y antes que nada: que la ida no cruce la pista.**
     *
     * En El Hierro la plataforma cae a un lado y el punto de espera más
     * cercano al otro, así que la ruta más corta atravesaba el asfalto en
     * diagonal —veintiséis de sus cuarenta y siete puntos sobre la pista— y el
     * juego hacía lo correcto en cuanto el avión pisaba: percance «entraste en
     * la pista sin la luz verde», a los veinte segundos de arrancar y sin que
     * nadie hubiera hecho nada más que seguir la raya verde que el propio
     * juego pintaba. Lo mismo en Fuerteventura.
     *
     * Cruzar una pista es una autorización aparte, y el juego todavía no la
     * sabe pedir ni dar. Hasta que la sepa, se rodea. Es **preferencia y no
     * prohibición**: hay campos donde la única calle cruza la pista —Pedro
     * Juan Caballero es uno— y allí se cruza, porque la alternativa es no
     * salir del puesto.
     */
    const porTierra = pares.filter((p) => !p.cruza);
    const posibles = porTierra.length ? porTierra : pares;
    /*
     * **Y después, que no haya que remontar la pista para despegar.**
     *
     * Estaba por debajo de lo que se rueda, y así salió lo de Los Rodeos con
     * la 30: el punto de espera de la cabecera queda a dos kilómetros de la
     * plataforma, el tope de setecientos metros de ida lo tiraba, y ganaba
     * una doble raya a mitad de campo desde la que el reactor no tiene pista
     * para despegar. Así que se entraba en la pista por la mitad y se
     * remontaban mil quinientos metros por ella hasta la cabecera, con la
     * paralela al lado vacía: «usas la pista de despegue y aterrizaje como
     * pista de rodadura por lo menos la mitad del trayecto, cuando hay una
     * paralela para eso».
     *
     * Remontar la pista —el back-taxi— es una maniobra de verdad, pero de los
     * campos **sin paralela hasta la cabecera**, donde no hay otra forma de
     * llegar. Donde la hay, se va por ella aunque sea más larga: una pista no
     * es una calle, y en Los Rodeos precisamente la paralela existe para que
     * no lo sea. Así que se quedan los que menos pista piden remontar —cero,
     * donde hay paralela; lo mínimo, donde no—, con treinta metros de
     * holgura para no desempatar por un palmo de dibujo.
     */
    const menos = Math.min(...posibles.map((p) => p.remonta));
    const sinRemontar0 = posibles.filter((p) => p.remonta <= menos + 30);
    /*
     * **Y sin medias vueltas por el camino, si hay otro.**
     *
     * Con la pista ya descartada como calle, en Los Rodeos por la 30 la
     * avioneta seguía saliendo por la doble raya de media paralela, y desde
     * ella a la pista solo se llega por una salida rápida, que está hecha
     * para salir de la pista y no para entrar: se rodaba la paralela, se
     * pasaba la boca, se volvía y se bajaba por la salida al revés. Una media
     * vuelta en una calle es una calle usada al revés, y en una pista, entrar
     * por donde se sale. Se hacen cuando no hay más remedio —hay calles que
     * llegan a la pista así—, no para ahorrar un minuto.
     */
    /*
     * **Pero antes, que desde ahí se pueda despegar.** Un avión grande que no
     * cabe dando la vuelta en la pista no hace back-taxi, así que un punto de
     * espera del otro extremo no le pide remontar nada... y tampoco le deja
     * pista: con las medias vueltas por delante de la pista que queda, el
     * JAZ 120 salía en Tenerife Sur por el punto de espera de la cabecera
     * contraria, con cero metros por delante. Así que primero se quedan los
     * que dejan casi tanta pista como el mejor —trescientos metros de
     * holgura, que la saturación de abajo sigue repartiendo— y de esos, los
     * de menos vueltas.
     */
    const quiere0 = this.pistaQueSeQuiere();
    const conPista = (p: ParDeSalida) => Math.min(quiere0, p.porDelante + p.remonta);
    const mejorPista = Math.max(...sinRemontar0.map(conPista));
    const despegan = sinRemontar0.filter((p) => conPista(p) >= mejorPista - 300);
    const menosVueltas = Math.min(...despegan.map((p) => p.vueltas));
    const sinRemontar = despegan.filter((p) => p.vueltas <= menosVueltas);
    /*
     * **Y los metros mínimos de rodaje son un deseo, no un requisito.**
     *
     * Estaba puesto como filtro, y un filtro se come el aeródromo entero
     * cuando el aeródromo no da esos metros. En El Hierro la plataforma está
     * pegada a la pista: de los nueve puestos a sus puntos de espera hay 37,
     * 45, 46, 48, 50, 53 y 59 metros — **todos por debajo del listón de
     * sesenta**. Lo que quedaba después del filtro eran las rutas largas, que
     * allí son las que bajan al eje y se van por la pista: el juego mandaba al
     * avión a atravesar el asfalto para cumplir una regla sobre cuánto se
     * tiene que rodar.
     *
     * Un aeropuerto donde se rueda cuarenta metros existe y es éste. Se
     * prefiere el que dé rodaje de verdad; si ninguno lo da, se rueda lo que
     * haya.
     */
    const conRodaje = sinRemontar.filter((p) => p.ida >= LO_MINIMO_QUE_SE_RUEDA);
    const bastantes = conRodaje.length ? conRodaje : sinRemontar;
    /*
     * **La ida manda, y por eso tiene tope propio.**
     *
     * Sumando ida y vuelta a secas sale un puesto que está al lado de donde se
     * toma tierra y lejísimos de cualquier entrada: la suma baja y **lo
     * primero que hace quien juega son mil quinientos metros de calle**.
     * Medido: 350 segundos y ni siquiera llegó. El viaje de ida es el que se
     * hace con la ilusión de despegar, así que se acota; de los que caben,
     * gana el que además vuelve pronto. Y si ninguno cabe, gana el viaje más
     * corto, que es mejor que rendirse.
     *
     * **Y va por debajo de no remontar la pista**, que es lo que se rompió:
     * es una comodidad, y no se paga rodando por donde no se rueda.
     */
    const cortos = bastantes.filter((p) => p.ida <= LO_MAXIMO_DE_IDA);
    const entre = cortos.length ? cortos : bastantes;
    /*
     * **Y entre los que quedan, el que más pista deja por delante.**
     *
     * Entrando por el punto de espera más cómodo se salía a media pista:
     * «¿qué sentido tiene darme poca pista para salir? Motor a fondo a mitad
     * de pista, a ver si no nos caemos al mar».
     *
     * Va aquí y no como filtro, y las dos cosas importan:
     *
     * - **Aquí abajo**, o sea por debajo de no cruzar la pista. Filtrándolo
     *   de raíz se rompía El Hierro: en mil doscientos metros de pista casi
     *   ningún punto de espera deja los mil doscientos que se piden, quedaba
     *   uno, estaba al otro lado del asfalto y la única ruta cruzaba la
     *   pista. Percance «entraste en la pista sin la luz verde» a los veinte
     *   segundos de arrancar. Entrar sin permiso es lo más grave que se
     *   puede hacer rodando; salir por una intersección es como mucho
     *   incómodo.
     *
     * - **Y saturado en lo que hace falta**, con `min`. Sin saturar, el que
     *   más pista deja gana siempre y todo el mundo se va a la cabecera, que
     *   es el rodaje eterno de antes. Con la saturación, en cuanto dos dejan
     *   pista de sobra empatan y decide el viaje: la avioneta sigue saliendo
     *   por la intersección de al lado de su puesto y el reactor se va a la
     *   cabecera, que es lo que hace cada uno de verdad.
     */
    const quiere = this.pistaQueSeQuiere();
    const bastante = (p: ParDeSalida): number => Math.min(quiere, p.porDelante);
    return [...entre].sort((a, b) => {
      const d = bastante(b) - bastante(a);
      // Un metro de holgura: por debajo de eso los dos dejan lo mismo.
      return Math.abs(d) > 1 ? d : a.viaje - b.viaje;
    })[0]!;
  }

  /**
   * **Cuánta pista hay que remontar** para despegar entrando por un punto de
   * espera, m: lo que se rueda por la pista contra el sentido del despegue.
   *
   * Son dos cosas y las dos se ven desde la cabina igual, rodando por una pista
   * hacia atrás:
   *
   * - **El back-taxi**, si desde donde se entra no queda pista para despegar:
   *   lo que va de la entrada al sitio donde se da la vuelta. Es la misma
   *   cuenta que hace `backTaxiDesde` al trazar la maniobra, sin trazarla.
   * - **Y la propia entrada**, si la calle llega a la pista lejos de la doble
   *   raya. En Los Rodeos hay puntos de espera pintados **en la paralela**
   *   —son de espera intermedia, no de pista— y el más cercano a la
   *   plataforma se daba por entrada: desde él, la raya iba a la calle de
   *   salida siguiente y volvía por la pista quinientos cincuenta metros. Un
   *   punto de espera es de pista si desde él se entra en la pista, y eso se
   *   mide.
   *
   * `Infinity` si desde ahí no se llega al eje por pavimento.
   */
  private pistaParaRemontar(espera: Punto): number {
    const clave = `${espera[0].toFixed(1)},${espera[1].toFixed(1)}`;
    const guardada = this.remontasPorEspera.get(clave);
    if (guardada !== undefined) return guardada;
    const alEje = this.alEjeDesdeLaEspera(espera);
    let remonta = Infinity;
    if (alEje) {
      const alinear = this.contraElDespegue(alEje.hastaElEje);
      const giro = this.dondeSeDaLaVuelta(
        alEje.along,
        alEje.remontaPorLaBoca,
        alEje.pista.alSoltarFrenos,
      );
      const mitad = this.largoDePista / 2;
      const paraDespegar = Math.min(PARA_DESPEGAR, this.largoDePista * 0.4);
      const entra = Math.max(-mitad + 40, Math.min(alEje.along, mitad - paraDespegar));
      remonta = alinear + (giro === null ? 0 : Math.max(0, entra - giro));
    }
    this.remontasPorEspera.set(clave, remonta);
    return remonta;
  }

  /** Ver `pistaParaRemontar`. Se tira al mudarse de campo. */
  private remontasPorEspera = new Map<string, number>();

  /**
   * Las medias vueltas de la entrada en pista desde un punto de espera: la
   * de la calle que llega a la pista al revés, sobre todo. Ver
   * `mediasVueltas` y `bocaDeEntrada`.
   */
  private vueltasDeLaEntrada(espera: Punto): number {
    const clave = `${espera[0].toFixed(1)},${espera[1].toFixed(1)}`;
    const guardadas = this.vueltasPorEspera.get(clave);
    if (guardadas !== undefined) return guardadas;
    const alEje = this.alEjeDesdeLaEspera(espera);
    const vueltas = alEje
      ? mediasVueltas([...alEje.hastaElEje, alEje.ejeAbajo])
      : Infinity;
    this.vueltasPorEspera.set(clave, vueltas);
    return vueltas;
  }

  /** Ver `vueltasDeLaEntrada`. Se tira al mudarse de campo. */
  private vueltasPorEspera = new Map<string, number>();

  /**
   * `alEjeDesde` para elegir la salida, guardado por punto de espera: lo
   * preguntan dos cuentas por cada par y los pares se repiten.
   */
  private alEjeDesdeLaEspera(espera: Punto): ReturnType<PlanDeVuelo["alEjeDesde"]> {
    const clave = `${espera[0].toFixed(1)},${espera[1].toFixed(1)}`;
    if (!this.alEjePorEspera.has(clave))
      this.alEjePorEspera.set(clave, this.alEjeDesde(espera));
    return this.alEjePorEspera.get(clave) ?? null;
  }

  /** Ver `alEjeDesdeLaEspera`. Se tira al mudarse de campo. */
  private alEjePorEspera = new Map<string, ReturnType<PlanDeVuelo["alEjeDesde"]>>();

  /**
   * Metros de una raya que van por la pista **hacia atrás**: dentro del
   * rectángulo de la pista y rodando a más de sesenta grados del rumbo de
   * despegue. Lo de cruzarla o girar para ponerse en el eje no cuenta.
   */
  private contraElDespegue(puntos: readonly Punto[]): number {
    const [fx, fz] = delante(this.pista.heading);
    // Hacia delante en el fichero, donde la y es la z cambiada de signo.
    const ux = fx;
    const uy = -fz;
    let metros = 0;
    for (let i = 0; i < puntos.length - 1; i++) {
      const a = puntos[i]!;
      const b = puntos[i + 1]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 1e-6) continue;
      const cos = ((b[0] - a[0]) * ux + (b[1] - a[1]) * uy) / l;
      if (cos > -0.5) continue;
      const n = Math.max(1, Math.ceil(l / 2));
      for (let k = 0; k < n; k++) {
        const s = (k + 0.5) / n;
        if (this.enElAsfalto([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]))
          metros += l / n;
      }
    }
    return metros;
  }

  /** La cabecera por la que se despega, en coordenadas de fichero. */
  private cabeceraDeSalida(): Punto {
    const [fx, fz] = delante(this.pista.heading);
    /*
     * **Media pista, no mil seiscientos metros.**
     *
     * Estaba escrito a mano, y mil seiscientos es media pista de Tenerife
     * Norte: en un aeródromo de novecientos metros esa «cabecera» cae a
     * kilómetro y pico por delante del umbral, en mitad del campo. Todo lo que
     * se decide contra ella —qué punto de espera es el de la cabecera, qué
     * puesto queda cerca— se decidía entonces mirando a un sitio que no existe.
     */
    const media = this.pista.length / 2;
    return [this.pista.x - fx * media, -(this.pista.z - fz * media)];
  }

  /**
   * El punto de espera por el que se sale a la pista.
   *
   * El más cercano a la cabecera de salida, que es a donde hay que ir: entrar
   * por el punto de espera del otro extremo significaría recorrer la pista
   * entera en sentido contrario, que es de las cosas que más asustan a una
   * torre.
   */
  /**
   * Metros de pista que quedan por delante desde un punto de espera.
   *
   * Se proyecta el punto sobre el eje y se mide hasta el final. Es la cuenta
   * que hace cualquier piloto antes de aceptar una salida por intersección.
   */
  private pistaQueQueda(p: Punto): number {
    const [fx, fz] = delante(this.pista.heading);
    // El eje, en las coordenadas del plan, donde la y es la z cambiada de signo.
    const ux = fx;
    const uy = -fz;
    const media = this.pista.length / 2;
    const fin: Punto = [
      this.pista.x + fx * media,
      -(this.pista.z + fz * media),
    ];
    return (fin[0] - p[0]) * ux + (fin[1] - p[1]) * uy;
  }

  /**
   * De qué punto de espera se sale.
   *
   * **Del más cercano al puesto, no del de la cabecera**, mientras quede pista
   * de sobra por delante. Eso tiene nombre en aviación —salida por
   * intersección— y es lo que hace todos los días una avioneta que aparca a
   * mitad de campo: no se recorre el aeropuerto entero para usar los tres
   * kilómetros de pista cuando con doscientos cincuenta metros vuela.
   *
   * Es la mitad del problema del rodaje eterno: «es aburrido pasarse cuatro
   * minutos en una pista, eso un niño no lo aguanta, se aburre». La otra mitad
   * era la velocidad, y está arriba, en `CRUCERO`. Medido en Tenerife Norte:
   * 244 segundos del puesto a la cabecera, 74 hasta la intersección.
   *
   * Si no hay ninguna intersección utilizable —una pista corta, un aeródromo
   * con una sola entrada— se vuelve a lo de siempre: el punto de espera
   * publicado más cercano a la cabecera, que ahí sí hace falta la pista
   * entera.
   */
  /**
   * Todos los sitios donde se puede esperar para entrar en pista: las
   * intersecciones con pista de sobra por delante y el punto de espera
   * publicado de la cabecera, que es el que siempre vale.
   */
  /**
   * Los puntos de espera que se consideraron, para los bancos y las pruebas.
   *
   * Se apunta en cada elección. Sin esto, «el avión entra a media pista» es
   * imposible de perseguir desde fuera: no se sabe si es que el bueno no
   * estaba en la lista o si es que perdió el sorteo.
   */
  esperasVistas: readonly Punto[] = [];

  private esperasPosibles(): Punto[] {
    const cabecera = this.cabeceraDeSalida();
    const publicada = [...this.aero.holdingPositions].sort(
      (a, b) =>
        Math.hypot(a.xy[0] - cabecera[0], a.xy[1] - cabecera[1]) -
        Math.hypot(b.xy[0] - cabecera[0], b.xy[1] - cabecera[1]),
    )[0]?.xy;
    const sitios = this.esperasPorInterseccion();
    /*
     * **Y los puntos de espera publicados que estén al alcance de una calle.**
     *
     * OpenStreetMap los trae, y son los buenos: es donde se espera de verdad.
     * Lo que a veces no trae es el trocito de calle que va de la calle
     * paralela hasta ellos, y sin ese trozo el buscador llega hasta donde
     * puede y salta en línea recta. Un salto corto se puede permitir —ahí hay
     * asfalto de verdad, aunque en nuestros datos no esté dibujado—; uno largo
     * es cruzar el campo, y eso ya se vio: «salgo por E4 atravesando los
     * jardines».
     */
    /*
     * **Y con la misma vara de medir que las intersecciones.**
     *
     * Éstos entraban sin que nadie mirara cuánta pista dejan por delante, y
     * como después se elige **el más corto de rodar**, ganaba siempre el que
     * está más cerca del puesto — que en La Palma y en Fuerteventura es uno
     * de media pista. Resultado: el reactor regional con 2.119 metros de
     * pista entrando por la mitad, y el de fuselaje ancho igual.
     *
     * Contado jugando: «¿qué sentido tiene darme poca pista para salir?
     * Motor a fondo a mitad de pista, a ver si no nos caemos al mar. Esto en
     * aviación debería estar penalizado, ir con la pista justa cuando hay
     * media de sobra para poder realizar un despegue seguro».
     *
     * Tiene razón entera, y la regla ya estaba escrita para las
     * intersecciones calculadas: `pistaQueHaceFalta` pide casi cinco veces la
     * rodadura hasta rotar, que es sitio para el despegue, para uno mal hecho
     * y para arrepentirse a mitad. Lo que faltaba era aplicarla también a los
     * puntos publicados. Con ella, al JAZ 90 no se le ofrece intersección en
     * ninguna pista de menos de 4.172 m y al JAZ 120 en ninguna de menos de
     * 6.833: hacen el recorrido hasta la cabecera, como en la vida real.
     */
    /*
     * **Y se quedan todos, que tirarlos rompió El Hierro.**
     *
     * El primer intento filtraba aquí los que no dejan pista bastante por
     * delante, y en una pista de mil doscientos metros eso los tira casi
     * todos: en El Hierro quedaba **uno**, al otro lado del asfalto que la
     * plataforma, así que la única ruta posible cruzaba la pista en diagonal
     * y el juego hacía lo correcto —percance «entraste en la pista sin la luz
     * verde», a los veinte segundos de arrancar—. Medido en el barrido: 11 de
     * 22 en El Hierro y 12 de 22 en Cuatro Vientos.
     *
     * No cruzar la pista manda sobre cuánta pista queda, y con razón: entrar
     * sin permiso es lo más grave que se puede hacer rodando, y salir por una
     * intersección es como mucho incómodo. Así que la pista que queda deja de
     * ser un filtro y pasa a ser **un criterio de la elección**, por debajo
     * de no cruzar. Ver `elegirPuestoYEspera`.
     */
    for (const e of this.aero.holdingPositions) {
      if (this.alGrafo(e.xy) > SALTO_A_LA_ESPERA) continue;
      if (!this.juntoALaPista(e.xy)) continue;
      sitios.push(e.xy);
    }
    /*
     * Y la publicada de la cabecera va siempre, sin filtro: es la que da la
     * pista entera y es la que tiene que quedar cuando no queda ninguna otra.
     */
    if (publicada) sitios.push(publicada);
    this.esperasVistas = sitios;
    return sitios;
  }

  /**
   * **Si un punto de espera es de la pista en la que se opera.**
   *
   * Con una pista no hacía falta preguntarlo: todos los puntos de espera del
   * campo eran suyos. Barajas tiene cuatro pistas y OpenStreetMap le trae
   * doscientos noventa y tres puntos de espera, de las cuatro y de las calles
   * de la plataforma, y la cuenta de cuánta pista queda por delante, que mira
   * a lo largo del eje, daba la pista entera a uno de la plataforma de la T1
   * a tres kilómetros y medio de la 36L. La raya verde de un puesto de la T1
   * acababa ahí, a seiscientos metros, junto a la 14R/32L.
   *
   * Así que un punto de espera es de esta pista si está a su lado: a lo largo
   * de ella y a menos de `DE_SU_PISTA` de su eje, que es más de lo que se
   * aparta cualquier punto de espera de verdad. Medido en los diecinueve
   * campos: quita doscientos sesenta y ocho en Barajas, los cuatro de la 03R
   * en Gran Canaria, cuatro de la plataforma de Tenerife Sur que quedan a más
   * de doscientos cincuenta metros de la pista, y ninguno en los demás.
   */
  private juntoALaPista(p: Punto): boolean {
    const queda = this.pistaQueQueda(p);
    if (queda < -ANTES_DE_LA_PISTA || queda > this.pista.length + ANTES_DE_LA_PISTA) return false;
    const [fx, fz] = delante(this.pista.heading);
    const media = this.pista.length / 2;
    const esta: Punto[] = [
      [this.pista.x - fx * media, -(this.pista.z - fz * media)],
      [this.pista.x + fx * media, -(this.pista.z + fz * media)],
    ];
    return aLaPolilinea(p, esta) <= DE_SU_PISTA;
  }

  /**
   * **Si en este campo se puede despegar desde una intersección**, que es lo
   * que dice su AIP. Donde no, se despega siempre desde la cabecera, con la
   * pista entera: en Lanzarote, «Take-offs from runway intersections are not
   * permitted», y el JAZ 20 salía desde la E3. Lo real no se consulta: si el
   * AIP de un campo lo prohíbe, el juego no lo hace. Ver
   * `Aerodrome.salidasPorInterseccion`.
   */
  private salidasPorInterseccion(): boolean {
    return this.aero.salidasPorInterseccion?.permitidas !== false;
  }

  /**
   * **Y si desde esta boca en concreto**, a `along` metros del centro de la
   * pista. Hay AIP que las permiten solo desde algunas calles: en Los Rodeos
   * desde la E-2 y la E-4, en La Gomera desde la A. Ver `bocasPermitidas`.
   */
  private sePuedeSalirDesde(along: number): boolean {
    const regla = this.aero.salidasPorInterseccion;
    if (!regla) return true;
    if (!regla.permitidas) return false;
    if (!regla.soloDesde?.length && !regla.tora) return true;
    return this.bocasPermitidas().some((b) => Math.abs(b.along - along) < MISMA_BOCA);
  }

  /**
   * Dónde están, a lo largo del eje, las bocas de las calles desde las que el
   * AIP deja salir por intersección **por la cabecera de ahora**. La calle de
   * una boca es la primera con nombre que se encuentra saliendo de ella: ver
   * `calleDeLaBoca`. Y la regla, la misma que mira el tráfico: ver
   * `desdeLaInterseccion` en `salidas-por-interseccion.ts`.
   */
  private bocasPermitidas(): { along: number; tora: number | null }[] {
    if (this.bocasPermitidasGuardadas) return this.bocasPermitidasGuardadas;
    const cabecera = cabeceraPorRumbo(this.aero, this.pista.heading);
    const bocas: { along: number; tora: number | null }[] = [];
    this.grafo.nudos.forEach((nudo, i) => {
      const tramos = (this.grafo.desde[i] ?? []).map((k) => this.grafo.tramos[k]!);
      if (!tramos.some((t) => t.pista) || !tramos.some((t) => !t.pista)) return;
      if (!this.enLaPista(nudo)) return;
      const calle = calleDeLaBoca(this.grafo, i);
      const aip = calle ? desdeLaInterseccion(this.aero, cabecera, calle) : null;
      if (!aip?.permitida) return;
      bocas.push({
        along: enEjesDePista(nudo[0], -nudo[1], this.pista.x, this.pista.z, this.pista.heading)
          .along,
        // Y la TORA que publica desde ella, si la publica: ver `pistaDesdeLaBoca`.
        tora: aip.tora,
      });
    });
    this.bocasPermitidasGuardadas = bocas;
    return bocas;
  }

  /** Ver `bocasPermitidas`. Se tira al mudarse de campo. */
  private bocasPermitidasGuardadas: { along: number; tora: number | null }[] | null = null;

  /**
   * La pista que se quiere por delante al elegir por dónde se entra, m: la de
   * `pistaQueHaceFalta`, o la pista entera donde el AIP no deja salir por
   * intersección.
   */
  private pistaQueSeQuiere(): number {
    return this.salidasPorInterseccion() ? pistaQueHaceFalta(this.avion) : Infinity;
  }

  /**
   * **La pista que tiene que quedar por delante para despegar desde donde se
   * entra, sin remontar**, m: la que este avión necesita **hoy**, con el aire,
   * el viento y el suelo del día y el margen de su clase —ver
   * `pistaNecesariaHoy` en `flight/carrera.ts`—, que es la cuenta que hace
   * quien vuela antes de aceptar una intersección (FAA, AIM 4-3-10 b).
   *
   * Enrique lo precisó: no es una regla por tipo de avión, es lo que se hace
   * en cada momento. La misma avioneta sale desde la calle una mañana fresca
   * con viento de cara y remonta una tarde de calor con viento de cola.
   *
   * Con el suelo de siempre para la avioneta, seiscientos metros: por debajo
   * de eso no se entra a una pista ni con el avión más pequeño de la flota, y
   * los veredictos medidos en los aeródromos del juego siguen siendo los
   * mismos. Ver `paraEntrarYDespegar`.
   */
  private pistaParaNoRemontar(): number {
    const hoy = pistaNecesariaHoy(this.avion, this.diaDeHoy());
    return esDeLinea(this.avion) ? hoy : Math.max(600, hoy);
  }

  /**
   * **Hasta dónde remonta la avioneta cuando remonta un trozo**, m de pista
   * por delante: el doble de la que necesita hoy, con los mil doscientos de
   * siempre como suelo, que es la que se quiere al elegir intersección
   * —`pistaQueHaceFalta`— contada con el día. Ver `remontaHastaLaCabecera`.
   */
  private pistaParaElTrozo(): number {
    const quiere = this.pistaQueSeQuiere();
    if (!Number.isFinite(quiere)) return quiere;
    return Math.max(1200, 2 * pistaNecesariaHoy(this.avion, this.diaDeHoy()));
  }

  /**
   * **El día de hoy para despegar**: el aire, el viento en la cabecera en uso
   * y el suelo. Lo pone quien sabe del tiempo —el juego—; sin él, el día de
   * tablas, que es con el que se mide en las pruebas.
   */
  diaDeDespegue: (() => DiaDeDespegue) | null = null;

  /**
   * **La altura del sol ahora, grados** (H154): con ella se sabe si es de noche para los puestos que cierran por la
   * tarde (`abiertoConElSol`). La pone el juego, que sabe la hora; sin ella, de día, que es con lo que se mide en las
   * pruebas. Ver `puestosCandidatos`.
   */
  alturaDelSol: (() => number | null) | null = null;

  private diaDeHoy(): DiaDeDespegue {
    return this.diaDeDespegue?.() ?? DIA_DE_TABLAS;
  }

  /** La distancia de despegue de hoy, sin márgenes, m. Ver `paso`. */
  private distanciaDeDespegueDeHoy(): number {
    const dia = this.diaDeHoy();
    return distanciaDeDespegue(
      dia.masa === undefined ? this.avion : conMasa(this.avion, dia.masa),
      dia.superficie,
      dia.densidad,
      dia.vientoDeFrente,
      dia.pendiente,
    );
  }

  /** Lo lejos que queda un punto del asfalto que el juego conoce, m. */
  private alGrafo(p: Punto): number {
    let mejor = Infinity;
    // Sin medir los tramos cuya caja queda más lejos que lo mejor hasta ahora:
    // no pueden mejorarlo. Ver `cajasDeLosTramos`.
    const cajas = cajasDeLosTramos(this.grafo.tramos);
    for (const [k, t] of this.grafo.tramos.entries()) {
      if (aLaCaja(cajas, k, p) > mejor + HOLGURA_DE_LA_CAJA) continue;
      for (let i = 0; i < t.puntos.length - 1; i++) {
        const a = t.puntos[i]!;
        const b = t.puntos[i + 1]!;
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const l2 = dx * dx + dy * dy;
        if (l2 < 1) continue;
        const u = Math.max(
          0,
          Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2),
        );
        mejor = Math.min(
          mejor,
          Math.hypot(p[0] - (a[0] + dx * u), p[1] - (a[1] + dy * u)),
        );
      }
    }
    return mejor;
  }

  /**
   * Si un punto cae **dentro del rectángulo de la pista**.
   *
   * A lo ancho y a lo largo, con el mismo margen con el que el juego decide
   * que el avión está en pista. Ver `enPista` en `paso`.
   */
  private enElAsfalto(p: Punto): boolean {
    const [fx, fz] = delante(this.pista.heading);
    // El eje, en las coordenadas del plan, donde la y es la z cambiada de signo.
    const ux = fx;
    const uy = -fz;
    const dx = p[0] - this.pista.x;
    const dy = p[1] - -this.pista.z;
    const along = dx * ux + dy * uy;
    const across = dx * -uy + dy * ux;
    return (
      Math.abs(across) < this.pista.width / 2 + 3 &&
      Math.abs(along) < this.pista.length / 2 + 3
    );
  }

  /**
   * Si una ruta **cruza** la pista: entra en el asfalto y vuelve a salir.
   *
   * La diferencia con «pisa el asfalto» no es una sutileza, es el caso normal:
   * **una salida por intersección termina en la pista a propósito**. Los
   * puntos de espera que calcula `esperasPorInterseccion` son nudos del grafo
   * que están sobre el asfalto —es donde se entra—, así que mirando punto por
   * punto salían marcadas como travesía las nueve rutas de El Hierro, que es
   * todas, y la preferencia de no cruzar se quedaba sin nada que preferir.
   *
   * Lo que de verdad hay que evitar es **atravesar**: meterse en la pista para
   * salir por el otro lado y seguir rodando. Eso se ve solo mirando si después
   * de estar dentro se vuelve a estar fuera.
   */
  private cruzaElAsfalto(puntos: readonly Punto[]): boolean {
    let dentro = false;
    for (const q of puntos) {
      if (this.enElAsfalto(q)) dentro = true;
      else if (dentro) return true;
    }
    return false;
  }

  /**
   * El punto de espera por el que se sale desde un puesto: **uno que no
   * obligue a cruzar la pista** y, de los que quedan, el que diga
   * `elegirSalida`.
   *
   * Esto elegía por distancia y nada más, y en El Hierro eso salía carísimo:
   * la plataforma está a un lado y el punto de espera más cercano al otro, así
   * que la ruta más corta **atravesaba la pista en diagonal** —veintiséis de
   * sus cuarenta y siete puntos caen sobre el asfalto— y el juego hacía lo
   * correcto: percance «entraste en la pista sin la luz verde», a los veinte
   * segundos de arrancar y sin que nadie hubiera hecho nada mal salvo seguir
   * la raya verde que el propio juego pintaba.
   *
   * Cruzar una pista es una autorización aparte y el juego todavía no la sabe
   * dar, así que de momento se rodea. Y es **preferencia, no prohibición**:
   * hay campos donde la única calle cruza la pista —Pedro Juan Caballero es
   * uno— y ahí se cruza, porque la alternativa es no salir.
   */
  private esperaDeSalida(
    puesto: Punto | null = this.puestoElegido,
    desdeFuera = false,
  ): Punto | null {
    // Sin puesto a mano manda el par calculado; con uno —el mejor estaba
    // ocupado y el juego eligió otro, o es donde se paró el avión— se vuelve
    // a mirar desde ahí.
    if (!puesto) return this.parDeSalida()?.espera ?? null;
    /*
     * **Y con las mismas preferencias que el par**, no con las suyas.
     *
     * Esto elegía «la más corta que no cruce», sin mirar si desde ahí se
     * puede despegar: la doble raya más cercana al puesto, aunque sea una de
     * media pista desde la que el avión tiene que remontar la pista entera. Es
     * la misma elección que hace `parDeSalida` para el puesto de siempre, y
     * tiene que salir igual para cualquier otro. Ver `elegirSalida`.
     *
     * Se guarda por puesto: la raya se rehace cada dos segundos si el avión se
     * aparta, y esto son una docena de búsquedas de camino.
     */
    const clave = `${puesto[0].toFixed(1)},${puesto[1].toFixed(1)}`;
    const guardada = this.esperasPorPuesto.get(clave);
    if (guardada !== undefined) return guardada;
    const elegido = this.elegirSalida(
      this.paresDeSalida([{ ref: null, xy: puesto }], desdeFuera),
    );
    const espera = elegido?.espera ?? null;
    this.esperasPorPuesto.set(clave, espera);
    return espera;
  }

  /** Ver `esperaDeSalida`. Se tira al mudarse de campo. */
  private esperasPorPuesto = new Map<string, Punto | null>();

  /**
   * Todos los sitios donde se puede esperar para entrar por una intersección
   * con pista de sobra por delante. Quien llama elige por distancia rodada.
   *
   * **No se usan los puntos de espera publicados**, y costó una tarde
   * entenderlo: OpenStreetMap los trae sueltos, a treinta metros de la calle
   * más cercana, y el buscador de rutas solo sabe enganchar en los **nudos**
   * del grafo —los cruces—, así que el camino hasta ellos se trazaba en línea
   * recta por encima de la hierba. Cuatro puntos de la ruta a treinta y cuatro
   * metros del asfalto, medidos.
   *
   * Lo que sí es asfalto seguro es el grafo. Así que la intersección se busca
   * donde el juego ya sabe buscar salidas de pista —un nudo sobre el eje con
   * una calle colgando— y desde ahí se retrocede por esa calle hasta quedar
   * fuera de la pista. El sitio de esperar sale de la geometría del aeropuerto,
   * no de que alguien haya dibujado un nodo.
   */
  private esperasPorInterseccion(): Punto[] {
    const sitios: Punto[] = [];
    this.grafo.nudos.forEach((nudo, i) => {
      const { across } = enEjesDePista(
        nudo[0],
        -nudo[1],
        this.pista.x,
        this.pista.z,
        this.pista.heading,
      );
      // Sobre el asfalto de la pista, no «cerca»: ver `primeraSalida`.
      if (Math.abs(across) > this.pista.width / 2) return;
      const calles = (this.grafo.desde[i] ?? [])
        .map((t) => this.grafo.tramos[t]!)
        .filter((t) => !t.pista);
      if (!calles.length) return;
      /*
       * **Y la calle que llega a la cabecera vale siempre**, aunque no deje
       * la pista que este avión querría: es la de la pista entera, no una
       * intersección. En Lanzarote la de la 03 llega a ochenta y tres metros
       * del final, y con el filtro a secas no pasaba —al JAZ 90 no le basta
       * ninguna pista del campo—, así que el reactor salía por la mitad del
       * campo y remontaba mil cien metros de pista hasta la cabecera por la
       * que se podía haber entrado rodando. El AIP lo dice así: la espera de
       * la 03 está en la E4, que es esa, y no se despega desde
       * intersecciones.
       */
      const queda = this.pistaQueQueda(nudo);
      /*
       * **Y sobre la pista, no sobre su prolongación.** Lo de arriba mira solo
       * de lado, contra la recta entera del eje, y en Barajas esa recta sigue
       * hacia el sur desde la 36L y cruza la plataforma de la T1, la T2 y la T3
       * tres kilómetros y medio más allá: un cruce de calles de la plataforma
       * salía como «la cabecera» —toda la pista por delante— y la raya verde
       * de un puesto de la T1 acababa a seiscientos metros, en mitad de la
       * plataforma.
       */
      if (queda > this.pista.length + ANTES_DE_LA_PISTA) return;
      if (queda < this.pista.length - EN_LA_CABECERA) {
        if (queda < this.pistaQueSeQuiere()) return;
        // Y la intersección, solo si el AIP deja salir desde ella.
        const { along } = enEjesDePista(
          nudo[0],
          -nudo[1],
          this.pista.x,
          this.pista.z,
          this.pista.heading,
        );
        if (!this.sePuedeSalirDesde(along)) return;
      }
      const punto = this.atrasPorLaCalle(calles[0]!, nudo);
      if (punto) sitios.push(punto);
    });
    return sitios;
  }

  /**
   * Retrocede por una calle desde su encuentro con la pista hasta quedar bien
   * fuera de ella. Es donde se pinta la doble raya y donde se espera el verde.
   */
  private atrasPorLaCalle(tramo: Tramo, nudo: Punto): Punto | null {
    const puntos = tramo.puntos;
    const desdeElFinal =
      Math.hypot(puntos[0]![0] - nudo[0], puntos[0]![1] - nudo[1]) >
      Math.hypot(
        puntos[puntos.length - 1]![0] - nudo[0],
        puntos[puntos.length - 1]![1] - nudo[1],
      );
    const orden = desdeElFinal ? [...puntos].reverse() : [...puntos];
    for (const p of orden) {
      const { across } = enEjesDePista(
        p[0],
        -p[1],
        this.pista.x,
        this.pista.z,
        this.pista.heading,
      );
      if (Math.abs(across) >= this.pista.width / 2 + FUERA_DE_LA_PISTA)
        return p;
    }
    return null;
  }

  /**
   * **El puesto del que sale este vuelo, si es uno concreto**: su `ref` en el
   * fichero del aeródromo. Lo pone quien sabe de dónde sale de verdad —el
   * primer capítulo del viaje largo, del T5 de la T1 de Barajas— y el juego, sin
   * él, elegiría el que menos se rueda. Si no está o no lleva a ninguna espera,
   * se elige como siempre. Ver `reiniciar`.
   */
  puestoPedido: string | null = null;

  /** Empieza un vuelo. Devuelve `false` si este aeródromo no da para rodar. */
  /** Si esta lección empieza alineado en la cabecera. Ver `reiniciar`. */
  private desdeLaPista = false;

  reiniciar(desdeLaPista = false): boolean {
    /*
     * **Y a veces no se sale del puesto, aunque el puesto exista.**
     *
     * La lección «dar una vuelta» empieza alineado en la cabecera y con el
     * motor en marcha, y hasta hoy eso se conseguía **no montando el plan**.
     * El precio era caro y estaba escondido: sin plan no hay fases, y de las
     * fases cuelgan el aviso de V1, la megafonía de la comandante, la lámpara
     * de la torre y los silencios de la radio. Todo mudo en esa lección sin
     * que nada fallara. Ahora el plan se monta siempre y es **la lección**
     * quien dice de dónde se sale, que es de quien tenía que depender.
     */
    this.desdeLaPista = desdeLaPista;
    this.loRemontado.olvidar();
    /*
     * Y el puesto elegido a mano se olvida: un vuelo nuevo sale del que toca.
     * Si se quedara, `arranque` pondría el avión en el sitio de la vez
     * anterior y la raya saldría del puesto de siempre. Ver `reiniciarDesde`.
     */
    this.puestoElegido = null;
    /*
     * **Y si el vuelo trae su puesto, de ese**, sin elegir. Va antes de
     * `puestoDeSalida` porque elegir es caro: en Barajas son ciento cuarenta y
     * dos candidatos con su rodaje cada uno, seis décimas de segundo para
     * acabar tirando lo elegido. Ver `puestoPedido`.
     */
    const pedido = desdeLaPista || !this.puestoPedido ? undefined : this.aero.parkingPositions?.find((p) => p.ref === this.puestoPedido);
    if (pedido && this.reiniciarDesde(pedido.xy)) return true;
    const puesto = desdeLaPista ? null : this.puestoDeSalida();
    const espera = this.esperaDeSalida();
    if (!puesto || !espera) {
      this.vuelo.reiniciar(true);
      this.trazadaAlTocar = false;
      this.destino = null;
      this.ponerRuta(null);
      return false;
    }
    this.vuelo.reiniciar(false);
    this.trazadaAlTocar = false;
    this.destino = "espera";
    this.ultimaPos = puesto.xy;
    this.ponerRuta(this.salidaDesde(puesto.xy, espera));
    return this.ruta !== null;
  }

  /**
   * **Hacia dónde mira el avión al arrancar en un puesto cuya raya da la vuelta** (H149, `daLaVuelta`): como lo deja
   * la raya pintada, con el morro a la salida, en radianes del norte a la derecha. En el AG1 de Los Rodeos, al 115, y no
   * al 171 de `primerPaso`, que es hacia donde ya ha torcido. `null` en los demás, que miran a su primer paso.
   */
  rumboEnSuVuelta(): number | null {
    const aqui = this.arranque();
    return aqui ? rumboDeSuVuelta(this.aero, [aqui[0], -aqui[1]]) : null;
  }

  /**
   * El primer punto de la ruta que no es el propio puesto.
   *
   * Sirve para orientar el avión al aparecer: mirando a por donde tiene que
   * irse. Se salta los puntos pegados al morro porque el primero de la ruta
   * suele ser el nudo de al lado del puesto, y apuntar a un metro de distancia
   * da un rumbo cualquiera.
   */
  primerPaso(): readonly [number, number] | null {
    const inicio = this.rutaMundo[0];
    if (!inicio) return null;
    for (const p of this.rutaMundo) {
      if (Math.hypot(p[0] - inicio[0], p[1] - inicio[1]) > 25) return p;
    }
    return this.rutaMundo[this.rutaMundo.length - 1] ?? null;
  }

  /**
   * Y el último punto de la ruta que no es el propio destino.
   *
   * El espejo de `primerPaso`, y hace falta por el señalero: se planta
   * **mirando por donde viene el avión**, y al salir lo único que se sabe es
   * por dónde se va. A la vuelta suele ser lo mismo... salvo cuando no lo es,
   * que es en cuanto el rodaje de vuelta entra al puesto por el otro lado.
   * Ver `senaleroAlPuestoDeLlegada` en `game.ts` y `senalero.test.ts`.
   */
  ultimoPaso(): readonly [number, number] | null {
    const fin = this.rutaMundo[this.rutaMundo.length - 1];
    if (!fin) return null;
    for (let i = this.rutaMundo.length - 1; i >= 0; i--) {
      const p = this.rutaMundo[i]!;
      if (Math.hypot(p[0] - fin[0], p[1] - fin[1]) > 25) return p;
    }
    return this.rutaMundo[0] ?? null;
  }

  /**
   * Un punto de la ruta a `adelanto` metros por delante de donde estoy.
   *
   * «Por delante» se mide **sobre la propia ruta**, no en línea recta: en una
   * curva cerrada el punto en línea recta cae por dentro del codo, y la ayuda
   * cortaría la curva en vez de tomarla.
   */
  private puntoDeLaRutaTrasMi(p: Punto, adelanto: number): Punto | null {
    if (this.rutaMundo.length < 2) return null;
    /*
     * Dónde estoy sobre la ruta, en metros recorridos: **lo que lleva la
     * cuenta del avance**, no el tramo más cercano de todos.
     *
     * Era el más cercano, y en el back-taxi el más cercano puede ser el de
     * vuelta —la ida va a ocho metros del eje y la vuelta por él—: rodando por
     * el eje, el punto de delante caía en la vuelta, detrás del avión, y la
     * ayuda de rodaje se callaba por creer que se le pedía media vuelta. El
     * avance ya sabe por qué tramo se va. Ver `avanzarEnRuta`.
     */
    this.restanteHasta(p);
    const recorrido = this.avance;

    // Y el punto que queda a `adelanto` metros más allá.
    const meta = recorrido + adelanto;
    let anda = 0;
    for (let i = 0; i < this.rutaMundo.length - 1; i++) {
      const a = this.rutaMundo[i]!;
      const b = this.rutaMundo[i + 1]!;
      const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (anda + largo >= meta) {
        const t = largo > 0 ? (meta - anda) / largo : 0;
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      }
      anda += largo;
    }
    return this.rutaMundo[this.rutaMundo.length - 1] ?? null;
  }


  /**
   * Cuánto alerón haría falta para volver a la raya, de −1 a 1.
   *
   * Es el *Smart Steering* de los juegos de conducción para niños. Devuelve el
   * mando que hace falta, no lo aplica: quién y cuánto lo aplica lo decide el
   * peldaño, que es donde vive esa escalera.
   *
   * Dos términos, como cualquier seguidor de línea que funcione:
   *
   * - **Cuánto te has desviado**, que dice hacia dónde hay que apuntar.
   * - **Cuánto te falta para apuntar ahí**, que es lo que evita que el avión
   *   serpentee cruzando la raya una y otra vez. Sin este segundo término el
   *   remedio es peor que la enfermedad, y ya lo aprendimos con el piloto de
   *   pruebas.
   *
   * Devuelve cero si no hay ruta, si se va en el aire o si se va demasiado
   * deprisa para estar rodando: en la carrera de despegue nadie debe empujar
   * el volante salvo quien pilota.
   */
  asistencia(
    estado: FlightState,
    sobreElSuelo: number,
    /**
     * Cuánto **anticipa** la ayuda, de 0 a 1. Lo dice el peldaño.
     *
     * Es la diferencia entre sujetar y conducir, y las dos cosas son correctas
     * en sitios distintos. Con cero, la ayuda solo corrige la deriva: sobre la
     * raya calla y en una curva giras tú. Con uno, además apunta a un punto de
     * la ruta por delante, o sea **toma la curva**.
     *
     * Hizo falta separarlo porque las dos versiones estuvieron mal por
     * separado. Apuntando siempre por delante, el juego giraba por ti en todos
     * los peldaños: «ese giro del final no lo di yo, parece que hay una línea
     * oculta que me imanta la aeronave». Y solo con la deriva, el banco de
     * pruebas demostró lo contrario: **en Guyrami, rodando sin tocar nada, el
     * avión no llega nunca al punto de espera** — se sale en la primera curva.
     * Y ese peldaño es de cuatro a seis años y su promesa entera es llevarte:
     * nadie de cuatro años va a hilar dos kilómetros de calle de rodaje.
     *
     * Así que no es una cosa ni la otra: es la escalera. Abajo se conduce,
     * arriba solo se sujeta.
     */
    anticipa = 0,
  ): number {
    if (this.rutaMundo.length < 2) return 0;
    /*
     * **Y saliendo de la pista, hasta la velocidad de la salida.** Por encima
     * de dieciocho metros por segundo la ayuda callaba, que es lo que protege
     * la carrera de despegue; pero una salida rápida se toma a cincuenta
     * nudos, veintiséis, y donde el juego conduce el avión se la pasaba de
     * largo sin que nadie girara. Después de tocar, y solo hasta lo que pide
     * esa salida: a la velocidad de la toma sigue sin tocar el volante.
     */
    const recienLlegado =
      this.faseAnterior === "aterrizado" || this.faseAnterior === "abandonando";
    const tope = recienLlegado
      ? Math.max(18, (this.laSalida?.velocidad ?? 0) + 4)
      : 18;
    const rapido = recienLlegado ? estado.groundSpeed : estado.airspeed;
    if (this.ruedasSobreElSuelo(sobreElSuelo) > 4 || rapido > tope) return 0;

    const p: Punto = [estado.position.x, estado.position.z];

    /*
     * **Al llegar, la ayuda se calla.**
     *
     * Apuntaba siempre a un punto de la ruta por delante, y sobre el final de
     * la ruta ese punto es el propio final: en cuanto se pasa un metro, queda
     * detrás, la ayuda manda girar a buscarlo, se pasa otra vez y vuelta a
     * empezar. El avión se quedaba dando vueltas sobre sí mismo encima de la
     * diana sin poder terminar los últimos metros, y en Guyrami —donde la ayuda
     * manda del todo— no había forma de salir de ahí.
     *
     * Veinticinco metros es donde ya se ve la doble raya pintada en el suelo.
     * De ahí adentro se para solo, que es justamente lo que hay que aprender.
     */
    if (this.restanteHasta(p) < LLEGADA_SIN_AYUDA) return 0;

    /*
     * **Y la ayuda mantiene en la raya; no arrastra hasta ella.**
     *
     * Solo miraba la altura y la velocidad, así que a quinientos metros de la
     * ruta —aterrizado en la hierba, fuera del aeropuerto— seguía tirando del
     * avión hacia una raya que no se veía. Quien lo probó lo describió exacto:
     * «pulso las flechas derecha/izquierda y parece como que quiere ir a alguna
     * parte prefijada y está fuera de control».
     *
     * Sesenta metros es más o menos una calle de rodaje y su margen. De ahí
     * para fuera uno está donde no debería y **eso también hay que poder
     * hacerlo**: el juego avisa con la señal de volver a la raya, que es lo que
     * enseña, y no con el mando, que es lo que quita las ganas.
     */
    if (aLaPolilinea(p, this.rutaMundo) > SIN_AYUDA_FUERA) return 0;

    /*
     * **La ayuda corrige la deriva. No toma las curvas.**
     *
     * Aquí se apuntaba a un punto treinta metros por delante de la ruta y se
     * giraba hacia él, que es lo que hace un piloto automático: **conducir**.
     * Y en una curva eso significa que el juego gira por ti. «Ese giro del
     * final no lo di yo, el juego me obliga moviendo el avión; parece que hay
     * una línea oculta que me imanta la aeronave.»
     *
     * Es exactamente lo contrario de lo que dice el comentario de arriba —«la
     * ayuda mantiene en la raya; no arrastra hasta ella»— y de lo que hace el
     * *Smart Steering* del que salió la idea, que no toma curvas: evita que te
     * salgas.
     *
     * La cuenta base sale de **lo desviado que vas del eje**, con su signo, y
     * de nada más. Sobre la raya vale cero, así que en una curva la ayuda calla
     * y giras tú; si te vas yendo, tira suavemente hacia dentro. Con el
     * amortiguador de guiñada para que no oscile — que **en Guyrami valía
     * cero**, porque el modelo sencillo publicaba `yawRate = 0` siempre, aunque
     * el avión estuviera girando. Ver `arcade.ts`.
     *
     * Y encima, **solo en los peldaños de abajo**, la anticipación: apuntar a
     * un punto de la ruta por delante. Ver el parámetro `anticipa`.
     */
    let mejor = Infinity;
    let desvio = 0;
    let rumboDeLaRaya = 0;
    /*
     * **Y el tramo de la raya es el que se está rodando, no el más cercano.**
     *
     * En el back-taxi la vuelta va por el eje y la ida a ocho metros: rodando
     * por el eje a la ida, el tramo más cercano era el de vuelta, que va en
     * sentido contrario, y la corrección empujaba hacia él. Se mira solo lo
     * que queda cerca del avance —ver `avanzarEnRuta`—, y si ahí no hay nada,
     * todo, como antes.
     */
    const cerca = (i: number): boolean =>
      this.recorridos.length !== this.rutaMundo.length ||
      ((this.recorridos[i + 1] ?? Infinity) >= this.avance - CERCA_DEL_AVANCE &&
        (this.recorridos[i] ?? 0) <= this.avance + CERCA_DEL_AVANCE);
    const hayCerca = this.rutaMundo.some(
      (_, i) => i < this.rutaMundo.length - 1 && cerca(i),
    );
    for (let i = 0; i < this.rutaMundo.length - 1; i++) {
      if (hayCerca && !cerca(i)) continue;
      const a = this.rutaMundo[i]!;
      const b = this.rutaMundo[i + 1]!;
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l2 = dx * dx + dy * dy;
      if (l2 < 1) continue;
      const t = Math.max(
        0,
        Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2),
      );
      const cx = a[0] + dx * t;
      const cy = a[1] + dy * t;
      const d = Math.hypot(cx - p[0], cy - p[1]);
      if (d >= mejor) continue;
      mejor = d;
      // El signo: a qué lado de la raya se está, mirando en su sentido.
      const l = Math.sqrt(l2);
      desvio = ((p[0] - cx) * -dy + (p[1] - cy) * dx) / l;
      // Y hacia dónde va la calle ahí, que es lo que decide si esto sigue
      // siendo una corrección o ya es una media vuelta. Ver `VUELTA_EN_U`.
      rumboDeLaRaya = Math.atan2(dx, -dy);
    }
    if (!Number.isFinite(desvio)) return 0;

    /*
     * **Si la calle ya no va por donde apunta el morro, la ayuda se calla.**
     *
     * Pasada la boca de la salida, el trozo de ruta más cercano es el que se
     * va por la calle, y tirar hacia él significa dar la vuelta al avión. La
     * ayuda lo hacía sin parar —y girando sobre sí mismo nunca llegaba—:
     * medido en el banco con el mando suelto, **alerón 0,63 sostenido y 63
     * grados por segundo**, con el avión haciendo una pirueta y retrocediendo
     * por la pista.
     *
     * Una ayuda de rodaje corrige un rumbo; no da la vuelta a un avión. Cuando
     * hace falta más que esto, es que hay que rehacer el camino o seguir hasta
     * la siguiente salida, y eso lo decide quien pilota — con la raya y la
     * tarjeta delante, que para eso están.
     */
    let contra = rumboDeLaRaya - estado.heading;
    while (contra > Math.PI) contra -= Math.PI * 2;
    while (contra < -Math.PI) contra += Math.PI * 2;

    /*
     * **Y la pregunta se le hace al punto de delante, no al trozo de al lado.**
     *
     * Esto miraba el rumbo del trozo de ruta más cercano, y un trozo cercano no
     * dice hacia dónde hay que ir: dice por dónde va la calle **ahí**. En una
     * esquina de noventa grados —la de cualquier puesto con su calle— el trozo
     * más cercano cambia de golpe al doblarla, así que el número saltaba de
     * doce grados a ochenta y ocho **sin que el avión girase**, y la ayuda se
     * apagaba justo en la curva que estaba para ayudar a tomar.
     *
     * Medido con `verificar-asistencia`: en Guyrami, con gas y sin tocar el
     * volante, el avión salía del puesto de Pettirossi, doblaba, la ayuda
     * callaba a los tres segundos y medio, y de quinientos cuarenta metros de
     * ruta hacía cuarenta y tres. Al peldaño de cuatro años no le llegaba la
     * calle de rodaje a ninguna parte.
     *
     * Lo que sí separa «tomar la curva» de «dar media vuelta» es si el sitio al
     * que iría queda **delante o detrás**, y eso es justo lo que contesta
     * `puntoDeLaRutaTrasMi`: pasada la boca de la salida, el punto que toca es
     * el final de la ruta, que queda a la espalda, y ahí la ayuda sigue
     * callándose como tiene que hacer.
     */
    let adelante = this.puntoDeLaRutaTrasMi(
      p,
      Math.max(15, estado.airspeed * 2),
    );
    let haciaDondeToca = adelante
      ? errorDeRumbo(p, estado.heading, adelante)
      : contra;
    /*
     * **Y donde el juego conduce del todo, la media vuelta de la propia raya
     * se toma.**
     *
     * El guardia de arriba está para cuando el sitio que toca ha quedado a la
     * espalda porque **el avión** se pasó —la boca de una salida—, y ahí dar
     * la vuelta es cosa de quien pilota. Pero hay otra forma de tener el punto
     * detrás: que **la raya** dé la vuelta, porque la calle llega a la pista
     * al revés del despegue. Es el punto de espera de Silvio Pettirossi: la
     * calle entra en diagonal hacia el sur, el despegue es hacia el norte y
     * la raya dibuja una media vuelta de cuatro metros y medio. Mirando quince
     * metros por delante, el punto caía pasada la vuelta, a la espalda, y la
     * ayuda se callaba justo en ella: con la verde y sin tocar el volante, el
     * JAZ 20 seguía recto por la pista y fuera. Medido con
     * `verificar-verde-sin-volante`.
     *
     * En Guyrami eso no puede quedar en manos de quien tiene cuatro años. Si
     * el avión va sobre la raya, se mira más cerca —dentro de la vuelta—
     * hasta encontrar un punto por delante, y se toma. Con el avión fuera de
     * la raya, o en los peldaños donde la curva es de quien juega, el guardia
     * sigue mandando.
     */
    let tomaLaVuelta = false;
    if (
      Math.abs(haciaDondeToca) > VUELTA_EN_U &&
      anticipa >= 1 &&
      mejor < EN_LA_RAYA_PARA_VOLVER
    ) {
      for (const cerca of MIRADAS_EN_LA_VUELTA) {
        const q = this.puntoDeLaRutaTrasMi(p, cerca);
        if (!q) break;
        adelante = q;
        haciaDondeToca = errorDeRumbo(p, estado.heading, q);
        if (Math.abs(haciaDondeToca) <= VUELTA_EN_U) break;
      }
      /*
       * Y si ni a tres metros queda por delante —el avión llegó a la vuelta
       * con el morro todavía como venía la calle—, se gira hacia ese punto
       * igual: la raya da la vuelta aquí mismo y el avión va encima de ella.
       */
      tomaLaVuelta = true;
    }
    if (!tomaLaVuelta && Math.abs(haciaDondeToca) > VUELTA_EN_U) return 0;

    /*
     * Seis metros de holgura: medio ancho de calle. Dentro de eso no se toca
     * nada, porque ahí no hay deriva que corregir — hay un avión rodando.
     */
    const fuera = Math.abs(desvio) < 6 ? 0 : desvio - Math.sign(desvio) * 6;
    /*
     * **Y a qué velocidad te acercas a la raya, no solo cuánto te falta.**
     *
     * El amortiguador de aquí miraba solo `yawRate`, que frena el **giro** del
     * avión y no dice nada de si te estás acercando a la raya despacio o a
     * toda prisa. Con eso la ayuda mete el avión hacia la raya, llega, y como
     * lo único que la frenaba era el giro, **se pasa**. Medido con
     * `verificar-asistencia`, soltando el avión ocho metros al costado de un
     * tramo recto: se quedaba dando bandazos de tres metros de media en los
     * peldaños de en medio, y clavado a 6,6 en Guyrami — que es el modelo
     * sencillo, donde el empujón no llega ni a cruzar la raya, así que se
     * aparcaba justo en el borde de la holgura y ahí se quedaba.
     *
     * Esto es la derivada del desvío: cuántos metros por segundo te estás
     * comiendo. Con ella la corrección afloja **antes** de llegar, que es lo
     * que hace cualquiera al aparcar.
     *
     * **Con tope y flojita, y las dos cosas costaron un vuelo entero.** Sin
     * tope y con ganancia un sexto, cerca de la plataforma de Pettirossi
     * —donde la ruta hace codos cerrados y el error de rumbo es enorme— el
     * término se dispara y manda girar al lado que no es: el avión se lleva un
     * edificio por delante a los veintiséis segundos de rodaje, reproducible.
     * Dos metros por segundo de tope y un veinteavo de ganancia dejan el vuelo
     * de Pettirossi en 14 de 14 y arreglan igual lo que había que arreglar.
     *
     * Y el signo **suma**. Con el signo cambiado el avión se va a cincuenta y
     * siete metros del eje, que es como se descubrió cuál era.
     */
    const cerrando = Math.max(
      -TOPE_DE_ACERCAMIENTO,
      Math.min(TOPE_DE_ACERCAMIENTO, estado.airspeed * Math.sin(contra)),
    );
    let giro = Math.max(
      -TOPE_DE_AYUDA,
      Math.min(
        TOPE_DE_AYUDA,
        -fuera / 14 + cerrando / 20 - (estado.yawRate * 180) / Math.PI / 40,
      ),
    );

    /*
     * **La anticipación: mirar a dónde va la calle, no dónde estoy.**
     *
     * Se apunta al punto de la ruta que toca —el mismo que ya se buscó arriba
     * para saber si esto era una curva o una media vuelta— y se corrige el
     * rumbo hacia él. Es lo que hace cualquiera que conduce: se mira a la
     * salida de la curva.
     *
     * **Y esto sí puede llegar al volante entero.** El tope de arriba está
     * para el término del desvío, que es de donde salía la sensación del imán:
     * un proporcional que a veinte metros de la raya pedía volante a fondo para
     * arrastrarte hasta ella. Tomar la curva **en la que ya estás** no es eso, y
     * con el tope puesto no salía la cuenta: una esquina de dieciocho metros a
     * siete por segundo pide 0,45 de volante, y la ayuda de Guyrami llegaba a
     * 0,35 —0,7 de tope por 0,5 que pesa el peldaño—. O sea que **el juego
     * dibujaba una raya que su propio peldaño conductor no podía seguir**, y el
     * avión se salía a la hierba en la primera esquina.
     *
     * Se probaron antes otras dos formas de la cuenta y las dos salieron peor,
     * porque las dos atacaban el síntoma: la persecución pura —pedir curvatura,
     * `ω = 2·v·sen(ε)/L`— da 29,7 m, porque el seno se queda en casi uno entre
     * sesenta y ciento veinte grados y pide lo mismo durante toda la parte
     * cerrada de la curva; y descontar el giro que el avión ya lleva, para
     * soltar el volante antes de estar alineado, da 28,0. Contra 24,6 del
     * ángulo pelado. El sobrepaso no era de soltar tarde: era de no caber.
     */
    if (anticipa > 0 && adelante) giro += anticipa * (haciaDondeToca / 0.7);
    return Math.max(-1, Math.min(1, giro));
  }

  /** La ruta en coordenadas de mundo. Para las herramientas de comprobación. */
  rutaVisible(): readonly Punto[] {
    return this.rutaMundo;
  }

  /**
   * **Por dónde vas a pasar en los próximos `metros`**, en los ejes del mundo:
   * la raya por delante de lo recorrido, un punto cada `paso`. Es lo que mira
   * el tráfico que rueda para cederte el paso en un cruce antes de que
   * llegues a él, y no al verte encima. Ver `cedeA` en `trafico.ts`.
   */
  porDondeVas(metros: number, paso = 6): { x: number; z: number }[] {
    const ruta = this.rutaMundo;
    const hechos = this.recorridos;
    if (ruta.length < 2 || hechos.length !== ruta.length || metros <= 0) return [];
    const puntos: { x: number; z: number }[] = [];
    // Y no más allá de donde se espera a otro: por ahí no se va a pasar.
    const hasta = Math.min(this.avance + metros, this.paradaPorElTramo());
    for (let d = this.avance + paso; d <= hasta; d += paso) {
      let i = 1;
      while (i < ruta.length - 1 && hechos[i]! < d) i++;
      const a = ruta[i - 1]!;
      const b = ruta[i]!;
      const largo = hechos[i]! - hechos[i - 1]!;
      if (d > hechos[ruta.length - 1]!) break;
      const t = largo > 0 ? Math.max(0, Math.min(1, (d - hechos[i - 1]!) / largo)) : 0;
      puntos.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t });
    }
    return puntos;
  }

  /**
   * **La raya que te queda por delante, entera**, en los ejes del mundo y un
   * punto cada pocos metros, desde donde vas: el camino que el control te ha
   * dado. Es la que no pisa de frente nadie del tráfico que no esté ya en
   * ella. Vacía si no estás rodando por tu raya. Ver `RUEDA_POR_SU_RAYA` y
   * `repartirLosTramos` en `trafico.ts`.
   */
  rutaReservada(): readonly { x: number; z: number }[] {
    const fase = this.faseAnterior;
    if (!fase || !RUEDA_POR_SU_RAYA.has(fase)) return [];
    if (this.destino !== "espera" && this.destino !== "puesto") return [];
    // La pide el tráfico varias veces por fotograma: se rehace al avanzar.
    const c = this.reservada;
    if (c && c.ruta === this.rutaMundo && Math.abs(c.avance - this.avance) < 1)
      return c.puntos;
    const puntos = this.porDelanteDeLaRaya(PASO_DE_LA_RESERVA);
    this.reservada = { ruta: this.rutaMundo, avance: this.avance, puntos };
    return puntos;
  }

  private reservada: {
    ruta: readonly Punto[];
    avance: number;
    puntos: { x: number; z: number }[];
  } | null = null;

  /** La raya de ahora desde lo recorrido hasta su final, un punto cada `paso`. */
  private porDelanteDeLaRaya(paso: number): { x: number; z: number }[] {
    const ruta = this.rutaMundo;
    if (ruta.length < 2) return [];
    return porDelanteDe(
      ruta.map(([x, z]) => ({ x, z })),
      this.avance,
      Infinity,
      paso,
    );
  }

  /**
   * **Dónde se para tu raya por una calle que tiene otro**, m de ruta, y dónde
   * espera el coche del sígame; `Infinity` si no hay ninguna. Se calcula una
   * vez por reparto de tramos —la lista llega igual entre uno y otro— y por
   * cada par de metros que se avanza.
   */
  private paradaCalculada: {
    de: readonly QuienTieneElTramo[];
    ruta: readonly Punto[];
    avance: number;
    avion: number;
    coche: number;
    quien: QuienTieneElTramo | null;
  } | null = null;

  private paradasPorElTramo(): {
    avion: number;
    coche: number;
    quien: QuienTieneElTramo | null;
  } {
    const nada = { avion: Infinity, coche: Infinity, quien: null };
    const suyos = this.destino === "espera" || this.destino === "puesto" ? this.tramosDeOtros() : [];
    const ruta = this.rutaMundo;
    if (!suyos.length || ruta.length < 2) {
      if (this.empujesAlLado.size) this.empujesAlLado.clear();
      return nada;
    }
    const c = this.paradaCalculada;
    if (c && c.de === suyos && c.ruta === ruta && Math.abs(c.avance - this.avance) < 2)
      return c;
    const delante = this.porDelanteDeLaRaya(PASO_DE_LA_RESERVA / 2);
    const separacion = separacionEnTierra(this.avion.wingSpan);
    let avion = Infinity;
    let coche = Infinity;
    let quien: QuienTieneElTramo | null = null;
    for (const suyo of suyos) {
      // Al que empuja un tractor no se le mira solo de frente: lo que barre es suyo.
      const tramo = suyo.empuja ? dondeSeAcerca : tramoDeFrente;
      const t = tramo(delante, suyo.porDelante, separacion);
      if (t && this.avance + t.entra - ANTES_DEL_TRAMO < avion) {
        avion = this.avance + t.entra - ANTES_DEL_TRAMO;
        quien = suyo;
      }
      const tc = tramo(delante, suyo.porDelante, EL_COCHE_SE_APARTA);
      if (tc) coche = Math.min(coche, this.avance + tc.entra - ANTES_DEL_TRAMO);
    }
    const alLado = this.antesDeEntrar(suyos, ruta);
    if (alLado) {
      if (alLado.avion < avion) ({ avion, quien } = alLado);
      coche = Math.min(coche, alLado.coche);
    }
    // El coche no espera más atrás que el avión: va delante de él.
    coche = Math.max(coche, avion);
    this.paradaCalculada = { de: suyos, ruta, avance: this.avance, avion, coche, quien };
    return { avion, coche, quien };
  }

  /**
   * **Y antes de entrar en tu puesto, si empujan al de al lado** (H148), m de ruta: «Simultaneous arrival/departure
   * manoeuvres from adjacent stands J1 and G2, G9 and G10 and G10 and H37 are incompatible» (AD 2-GCTS, casilla
   * 20.3.2.1), y lo mismo con los que la tabla no deja usar a la vez (`nuncaALaVezCon`). El tráfico que llega ya
   * esperaba en la calle (H98); tú no: lo que barre el empuje no llega a tu raya y el señalero te metía en tu puesto
   * con el tractor empujando al lado.
   *
   * Lo mismo que el tráfico, con el coche del sígame delante: **el coche espera a los metros de entrar**
   * (`ENTRANDO_EN_SU_PUESTO`) del final de tu raya, que es el punto de tu puesto, y tú detrás, con la barra roja delante
   * del morro a lo que se aparta un coche (`EL_COCHE_SE_APARTA`) del coche: delante de ti y no debajo de tu morro. Donde
   * te lleva siempre, setenta metros por delante del JAZ 90, caía dentro de esos metros y en el camino del que sacaron.
   * Si al empezar el empuje ya habías pasado de donde te pararías, entras; se decide una vez por empuje, que pasarse un
   * metro de la parada no te mete.
   *
   * **Y se sigue esperando, ya suelto, hasta que se aleja de su puesto lo mismo** (`saliendo`): arranca a rodar por la
   * calle de delante de los dos puestos, y echar a andar con él ahí os dejaba mirándoos, él cediéndote y tú detrás de
   * él, hasta que la red de los atascos lo quitaba. Con su red, `ESPERA_AL_DE_AL_LADO`. `null` si no hay que esperar.
   */
  private antesDeEntrar(
    suyos: readonly QuienTieneElTramo[],
    ruta: readonly Punto[],
  ): { avion: number; coche: number; quien: QuienTieneElTramo } | null {
    const hechos = this.recorridos;
    if (this.destino !== "puesto" || hechos.length !== ruta.length) {
      if (this.empujesAlLado.size) this.empujesAlLado.clear();
      return null;
    }
    const [fx, fz] = ruta[ruta.length - 1]!;
    const total = hechos[hechos.length - 1]!;
    let mejor: { avion: number; coche: number; quien: QuienTieneElTramo } | null = null;
    const vistos = new Set<string>();
    for (const suyo of suyos) {
      if (!suyo.noALaVez?.some((p) => Math.hypot(p.x - fx, p.z - fz) < EN_ESE_PUESTO)) continue;
      let visto = this.empujesAlLado.get(suyo.matricula);
      // Al que ya suelto sale de su puesto solo se le espera si se le esperaba empujando: si no, es uno que rueda.
      if (suyo.saliendo && !visto) continue;
      vistos.add(suyo.matricula);
      const coche = total - ENTRANDO_EN_SU_PUESTO;
      const avion = coche - this.avion.batalla - MORRO_A_LA_BARRA - EL_COCHE_SE_APARTA;
      if (!visto) {
        visto = { desde: this.relojDelSuelo, dentro: this.avance > avion };
        this.empujesAlLado.set(suyo.matricula, visto);
      }
      if (visto.dentro || this.relojDelSuelo - visto.desde > ESPERA_AL_DE_AL_LADO) continue;
      if (!mejor || avion < mejor.avion) mejor = { avion, coche, quien: suyo };
    }
    for (const m of [...this.empujesAlLado.keys()]) if (!vistos.has(m)) this.empujesAlLado.delete(m);
    return mejor;
  }

  /**
   * **Los empujes de al lado de tu puesto que se han visto**, por matrícula: desde cuándo, s de `relojDelSuelo`, y si
   * al verlo empezar ya habías pasado de donde te pararías. Ver `antesDeEntrar`.
   */
  private readonly empujesAlLado = new Map<string, { desde: number; dentro: boolean }>();

  /** Los segundos de `paso` desde que se creó el plan: el reloj de la red de `antesDeEntrar`. */
  private relojDelSuelo = 0;

  /**
   * **Hasta dónde puede rodar el avión por su raya ahora**, m de ruta: antes
   * de la calle de otro que viene de frente y la tiene. Ahí la raya se corta
   * —se pinta hasta ahí, como las luces de eje que solo se encienden por
   * delante de quien tiene el camino libre— y la velocidad que se sugiere
   * llega a cero. `Infinity` si nada lo impide.
   */
  private paradaPorElTramo(): number {
    const { avion, coche } = this.paradasPorElTramo();
    /*
     * **Y con el coche del sígame delante, detrás de él** a lo que se aparta
     * un coche, como al entrar en el puesto (`antesDeEntrar`, H148). El coche
     * espera antes de la calle del otro a su distancia (`EL_COCHE_SE_APARTA`)
     * y el avión a la suya, que en la avioneta es menos: con `30015G28KT` en
     * Los Rodeos, saliendo por la 30 con un tráfico en la calle de enfrente, el
     * coche se paró a siete metros del punto donde se paraba el JAZ 20, y el
     * avión, a diez metros por segundo a treinta del coche, frenó hasta él. Un
     * coche de verdad se para delante del avión que lleva, y el avión, detrás.
     */
    if (!this.conCocheDelante() || !Number.isFinite(coche)) return avion;
    return Math.min(avion, coche - this.avion.batalla - MORRO_A_LA_BARRA - EL_COCHE_SE_APARTA);
  }

  /**
   * **Hasta dónde llega el coche del sígame**, m de ruta, si hay que esperar
   * a uno que viene de frente: antes de su camino, a lo que se aparta un
   * coche, que es menos que lo que se aparta el avión. Así espera delante del
   * avión parado y no debajo de su morro. `Infinity` si no hay que esperar.
   *
   * **Y antes del de delante, al que tu raya espera detrás** (H146), a lo
   * mismo. Tú te parabas a la separación y la cola de él (`hastaElDeDelante`),
   * y el coche, que va setenta metros por delante del JAZ 120, seguía hasta
   * meterse debajo de su ala: en La Palma, con el turbohélice del tráfico
   * entrando en tu calle desde el 14, el coche le pasaba a quince metros. Un
   * coche de verdad se para antes del avión que se le cruza, y el avión al que
   * lleva, detrás de él.
   */
  get paradaDelSigueme(): number {
    return Math.min(this.paradasPorElTramo().coche, this.elDeDelanteEn - EL_COCHE_SE_APARTA);
  }

  /**
   * **A quién se le da paso ahora**, si la raya se corta por uno que viene de
   * frente y la parada ya está cerca: es cuando se dice, como lo diría el
   * control de tierra al ver que te acercás a esa calle. `null` si no.
   */
  get dandoPasoA(): QuienTieneElTramo | null {
    const p = this.paradasPorElTramo();
    // Al que ya rueda saliendo de su puesto no hay frase que sea verdad: lo cuentan la raya cortada y la barra.
    return p.avion - this.avance < SE_DICE_AL_ACERCARSE && !p.quien?.saliendo ? p.quien : null;
  }

  /** La ruta **sin redondear**, tal y como la da el buscador. Para medirla. */
  rutaCruda(): readonly Punto[] {
    return this.ruta?.puntos ?? [];
  }

  /**
   * **Recalcula la raya como si el avión estuviera ahí**, en los ejes del
   * fichero y con ese rumbo —en radianes, como `FlightState.heading`—, y la
   * devuelve sin redondear. Es exactamente lo que hace el juego cuando el
   * avión se aparta de la raya o se pasa una salida; lo usa la prueba de los
   * dieciocho campos para mirar la raya recalculada desde cualquier punto de
   * la ruta. Ver `rodar-por-el-asfalto.test.ts`.
   */
  recalcularDesde(donde: Punto, rumbo: number, fase: Fase): readonly Punto[] {
    this.ultimaPos = donde;
    this.ultimoRumbo = rumbo;
    this.trazarDesdeAqui(fase);
    return this.rutaCruda();
  }

  /**
   * **La raya de entrar en la pista desde un punto de espera**, sin redondear,
   * o `null` si desde ahí no hay por dónde. Es la que el juego pone con la luz
   * verde; se pregunta sin tocar la raya de ahora ni el back-taxi que haya en
   * marcha. Para la prueba de los dieciocho campos.
   */
  entradaDesde(espera: Punto): readonly Punto[] | null {
    const giro = this.giroDelBackTaxi;
    const entrada = this.entradaEnPista(espera);
    this.giroDelBackTaxi = giro;
    return entrada?.puntos ?? null;
  }

  /**
   * **Lo alto que van las ruedas**, m, y no el avión.
   *
   * Lo que llega es la altura del avión sobre el suelo, y rodando un avión no
   * está a cero: está a la altura de su tren —ver `gearHeight`—. Los listones
   * de aquí eran de avioneta, con su metro y medio: cuatro metros para que la
   * ayuda de rodaje ayude y tres para avisar de «más despacio» y de «te
   * saliste de la raya». El JAZ 120 rueda a casi seis metros y el JAZ 90 a
   * más de tres, así que en Guyrami la ayuda no le giraba nunca al de cuatro
   * motores —con la verde y sin tocar el volante seguía recto hasta salirse—
   * y a los dos reactores no se les avisaba de nada. Medido con
   * `verificar-verde-sin-volante` en Pettirossi, buscando por qué Enrique
   * entraba en la pista de Los Rodeos «sin pasar de cinco».
   */
  private ruedasSobreElSuelo(sobreElSuelo: number): number {
    return sobreElSuelo - this.avion.gearHeight;
  }

  /** Avanza un fotograma y dice qué hay que enseñar. */
  paso(
    estado: FlightState,
    sobreElSuelo: number,
    motor: boolean,
    dt: number,
  ): Vista {
    this.relojDelSuelo += dt;
    const s = this.situacion(estado, sobreElSuelo, motor);
    const p: Paso = this.vuelo.paso(s, dt);
    const sugerida = this.velocidadAqui();
    this.paciencia(p.fase, estado.groundSpeed, sugerida, dt);

    const puestas = this.vecesQueSePusoLaRuta;
    if (p.cambio || this.acabaDeMudarse) {
      // Mudarse de aeropuerto es, para la ruta, lo mismo que cambiar de fase:
      // lo que había ya no vale y hay que trazar desde donde se está.
      this.acabaDeMudarse = false;
      this.alCambiarDeFase(p.fase);
    } else this.rehacerSiHaceFalta(p.fase, dt);
    this.empiezaDondeAcabaElEmpuje();
    /*
     * **Y con ruta nueva, el avance se mide sobre ella ya, no en el fotograma
     * siguiente.**
     *
     * Poner una ruta deja el avance en cero hasta que la situación del paso
     * siguiente lo vuelva a medir, y en ese fotograma quien pregunta por él
     * —el coche del sígame— oía «el avión está al principio de la ruta». Y la
     * ruta de vuelta empieza donde se tocó tierra, que en El Hierro quedaba
     * ciento cincuenta metros detrás del avión: un coche que se planta con
     * ese número se planta **detrás**, y en el fotograma siguiente tiene que
     * pasar por el avión para ponerse delante. Un fotograma con el número de
     * otra ruta es un número falso.
     */
    if (this.vecesQueSePusoLaRuta !== puestas && this.rutaMundo.length > 1)
      this.restanteHasta([estado.position.x, estado.position.z]);
    this.encender();

    return {
      fase: p.fase,
      clave: GUION[p.fase].clave,
      icono: GUION[p.fase].icono,
      luzVerde: p.luzVerde,
      letra: this.letraActual(estado),
      velocidadSugerida: sugerida,
      velocidadMaxima: Math.max(this.enTierra.rectaLarga, this.laSalida?.velocidad ?? 0),
      velocidadDeSalida: this.laSalida?.velocidad,
      /*
       * **Vas rápido para lo que te queda**, que no es lo mismo que ir rápido.
       *
       * Primero se comparaba con la velocidad que tocaba en ese punto, y junto
       * a la doble raya esa velocidad baja a cero: cualquier movimiento pasaba
       * el margen y el juego le pedía ir más despacio a quien ya estaba
       * parando. Se tapó exigiendo que la velocidad sugerida fuera mayor que
       * tres, y con eso el aviso **desapareció justo donde más falta hacía**:
       * «al llegar al círculo rojo de espera no me viene avisando de bajar
       * velocidad, si he parado es porque yo ya sabía la dinámica».
       *
       * Lo que hay que mirar no es la velocidad: es si se puede parar. La
       * distancia de frenada es `v²/2a`, y si no cabe en lo que queda de ruta,
       * hay que aflojar ya. Eso avisa **ochenta metros antes** de la doble raya
       * a velocidad de rodaje, que es cuando sirve de algo, y no avisa nunca a
       * quien va frenando bien.
       */
      /*
       * **Y solo mientras se rueda de verdad.**
       *
       * Esto no miraba la fase, así que seguía juzgando la velocidad **en la
       * carrera de despegue**: con el gas a fondo, acelerando por la pista y lo
       * que queda de ruta en cero, la cuenta de frenada da que no se para ni
       * loco y el juego pide «más despacio». Se vio jugando, y no hay manera
       * más rápida de perder la confianza de quien juega: «estoy saliendo
       * metiendo motores, todavía en aceleración, y "más despacio"».
       *
       * En una pista la velocidad **es** el asunto. Se avisa en las calles, que
       * es donde una curva se pasa por ir rápido.
       *
       * Y se mide por el suelo, no por el aire: con viento de cara, un avión
       * parado ya marca la velocidad del viento. Es la misma corrección que
       * hubo que hacer en el tope de rodaje.
       */
      rapido:
        /*
         * **Y nunca sobre la pista, mire la fase lo que mire.**
         *
         * Gatear esto por la fase no bastó: la máquina de fases tarda en pasar
         * de «rodando» a «alineando», y en ese hueco el avión ya está en la
         * pista con el gas a fondo. «¿Pero por qué más despacio si acabo de
         * empezar a arrancar para hacer volar un 747 y no llevo ni dos segundos
         * acelerando?»
         *
         * Lo que no se equivoca es dónde están las ruedas: en una pista la
         * velocidad **es** el asunto y no hay nada que avisar. Es la misma
         * pregunta que ya contestaba el tope de rodaje con `onRunway`.
         */
        !estado.onRunway &&
        this.ruedasSobreElSuelo(sobreElSuelo) < 3 &&
        this.rutaMundo.length > 1 &&
        vaRapido(p.fase, estado.groundSpeed, sugerida, s.restante),
      restante: s.restante,
      // Solo se avisa **mientras se rueda**. Antes de arrancar nadie se ha
      // salido de nada, y decírselo a quien todavía no se ha movido es ruido.
      saltoLaLuz: p.saltoLaLuz,
      sinRemontar: p.sinRemontar,
      sinAutorizacion: p.sinAutorizacion,
      leccionHecha: p.leccionHecha,
      mirandoLaPista: this.miraLaPista(s.enPista, s.desalineado),
      fuera:
        (p.fase === "rodando" || p.fase === "a-plataforma") &&
        this.rutaMundo.length > 1 &&
        s.alaRuta > FUERA_DE_RUTA &&
        this.ruedasSobreElSuelo(sobreElSuelo) < 3,
      cambio: p.cambio,
    };
  }

  /**
   * A dónde hay que ir ahora, y por dónde.
   *
   * **Se recalcula por lo que hace falta, no por la fase que se acaba de
   * cruzar.** La primera versión ponía la ruta de vuelta en el instante en que
   * la fase pasaba a «a plataforma», y si esa fase no llegaba nunca —porque
   * alguien despegó en travesía y volvió por donde le pareció— no había ruta y
   * el juego se quedaba mudo.
   *
   * Ahora es como un GPS: cada vez que cambia el destino, se traza el camino
   * desde donde esté el avión. Da igual cómo haya llegado ahí.
   */
  private alCambiarDeFase(fase: Fase): void {
    // La de antes, y se apunta ya la de ahora: el cuerpo de esto sale por seis
    // sitios distintos y apuntarla al final se olvidaría en cinco.
    const antes = this.faseAnterior;
    this.faseAnterior = fase;
    // Y la cola de antes ya no es la de ahora. Ver `hartos`.
    this.hartos = [];
    this.esperandoDetras = 0;
    /*
     * **Alinearse también se guía.**
     *
     * Antes esta fase borraba la raya, y ahí se quedaba quien la seguía: con la
     * luz verde dada, la doble raya detrás y ciento cuarenta y cinco metros
     * hasta la pista sin nada que seguir. «No me deja terminar lo poquito que
     * me queda hasta la cabecera», y después, a fuerza de motor, despegando por
     * la calle de rodaje.
     *
     * Es la maniobra más delicada del rodaje —hay que entrar en la pista y
     * ponerse en su eje— y era justo la única sin ayuda.
     */
    /*
     * **Y la raya entra en la pista en cuanto la torre autoriza, no cuando ya
     * estás dentro.**
     *
     * Esto solo miraba «alineando», y esa fase exige estar **ya sobre el
     * asfalto**. O sea: con la luz verde dada, la raya seguía acabándose en la
     * doble raya y los ciento cuarenta y cinco metros que van de ahí a la
     * pista eran el único trozo del rodaje sin nada que seguir — justo la
     * maniobra más delicada, y justo después de que el juego te diga que
     * pases. Lo encontró el banco de pruebas: con el verde dado, el avión se
     * quedaba en el punto de espera sin ruta a la que agarrarse.
     */
    if (fase === "alineando" || fase === "autorizado" || fase === "back-taxi") {
      if (this.destino === "pista") return;
      this.destino = "pista";
      this.ponerRuta(this.entradaEnPista());
      return;
    }

    // Volando no hay nada que rodar.
    if (
      fase === "despegando" ||
      fase === "comprometido" ||
      fase === "en-vuelo" ||
      fase === "final"
    ) {
      this.ponerRuta(null);
      this.destino = null;
      this.giroDelBackTaxi = null;
      this.laSalidaDeHoy = null;
      // Volando no hay puerta asignada: la siguiente llegada se asigna sola.
      this.puerta.olvidar();
      return;
    }

    const quiere: "espera" | "puesto" | null =
      fase === "aterrizado" || fase === "abandonando" || fase === "a-plataforma"
        ? "puesto"
        : fase === "apagado" || fase === "en-puesto"
          ? null
          : "espera";

    /*
     * **Y al dejar la pista se vuelve a trazar, aunque el destino no cambie.**
     *
     * La ruta de vuelta se trazaba una sola vez, al saltar «aterrizado», que
     * ocurre **con el avión todavía en el aire**: a doce metros del suelo, a
     * treinta metros por segundo y treinta y seis metros antes del umbral. Con
     * esos datos se elegía por dónde salir y ahí se quedaba, porque las fases
     * siguientes querían el mismo destino y la comparación de abajo cortaba.
     *
     * Al dejar la pista ya se sabe de verdad dónde se está y a qué velocidad,
     * que es cuando la pregunta «¿por dónde vuelvo?» tiene una respuesta
     * buena.
     */
    /*
     * **Y una vez por aterrizaje, no una vez por frenada.**
     *
     * Esto rehacía la ruta cada vez que la fase **entraba** en «abandonando»,
     * y se entra más de una vez: quien frena, rueda por la pista hacia su
     * salida y se pasa de rápido vuelve a la carrera, y al frenar para girar
     * vuelve a «abandonando». Ahí, a veinte metros de la boca, la salida que
     * tenía delante ya no cuenta como «por delante con sitio para girar», así
     * que ganaba la siguiente. En Fuerteventura, aterrizando por la 01, la
     * raya saltó así de salida en salida hasta el final de la pista: 4,9 km
     * rodados sobre 2,8 trazados. Frenar para tomar una salida la cambiaba por
     * otra.
     *
     * Lo que había que rehacer era la ruta trazada en el aire, y esa se rehace
     * una vez. Si después el avión se sale de ella, la recoge
     * `rehacerSiHaceFalta`, que traza desde donde esté.
     */
    if (fase === "aterrizado" && (antes === "final" || antes === "en-vuelo"))
      this.trazadaAlTocar = true;
    if (fase === "abandonando" && this.trazadaAlTocar) {
      this.trazadaAlTocar = false;
      this.destino = null;
    }

    if (quiere === this.destino) return;
    /*
     * **Y al llegar al puesto, la raya se va pero el puesto se queda**: su
     * punto y por dónde se entra en él, que es lo que mide el señalero. Sin
     * raya la sugerida volvía a la de crucero, y en los peldaños donde el juego
     * lleva la velocidad el gas a fondo sacaba al avión del puesto hasta que la
     * raya se rehacía hacia ese mismo puesto. Ver `velocidadEnElPuesto`.
     */
    const llegada =
      quiere === null && fase === "en-puesto" && this.destino === "puesto"
        ? this.entradaDelPuesto()
        : null;
    this.destino = quiere;
    if (quiere === null) {
      this.ponerRuta(null);
      this.llegadaAlPuesto = llegada;
      return;
    }

    /*
     * **Y al volver, al puesto más cercano; al salir, al de siempre.**
     *
     * La ruta de vuelta iba al puesto de salida, o sea a cruzar el aeropuerto
     * entero para dejar el avión donde se cogió. Ver `puestoDeLlegada`.
     */
    const meta =
      quiere === "puesto"
        ? fase === "aterrizado" ||
          fase === "abandonando" ||
          fase === "a-plataforma"
          ? this.metaDeLlegada(this.puestoDeLlegada(this.ultimaPos, fase !== "aterrizado"))
          : this.puestoDeSalida()?.xy
        : this.esperaDeSalida();
    if (!meta) {
      this.ponerRuta(null);
      return;
    }
    // Desde donde esté el avión, y con margen ancho: quien vuelve de volar
    // puede haber tomado tierra lejos de cualquier calle.
    if (quiere === "puesto") {
      this.ponerLaVuelta(this.rutaDeVuelta(meta));
      return;
    }
    this.ponerRuta(this.aLaEsperaDesdeAqui(meta));
  }

  /**
   * **La ruta al punto de espera desde donde está el avión**: por las calles que publica la casilla 20
   * para salir de su puesto (H85) y por la primera puerta de la plataforma que le queda por delante, si
   * el AIP manda esa (H95). Y si sale por delante de un puesto de la segunda línea de Tenerife Sur y no
   * ha llegado a su calle, sigue recto a ella: la paralela, por la que entró, le queda a la espalda. Lo mismo
   * del que tiene la raya dando la vuelta (H149): a la calle por delante, y no por la vuelta del revés.
   */
  private aLaEsperaDesdeAqui(meta: Punto, siguiendo = false): Ruta | null {
    const arranque = this.arranque();
    const salio: Punto | null = arranque ? [arranque[0], -arranque[1]] : null;
    const grafo = salio ? this.grafoDeSalida(salio) : this.grafo;
    const deSuVuelta = salio && saleDeSuVuelta(this.aero, salio);
    const deFrente = (salio && saleDeFrente(this.aero, salio, this.pista.heading)) || deSuVuelta;
    // Y del que da la vuelta (H149), hasta donde empieza su raya: pasado eso, la calle más cercana ya es la buena.
    const hasta = deSuVuelta ? Math.hypot(deSuVuelta.deEspaldas[0], deSuVuelta.deEspaldas[1]) : HASTA_SU_CALLE;
    const enElPuesto = deFrente && Math.hypot(this.ultimaPos[0] - salio[0], this.ultimaPos[1] - salio[1]) < hasta;
    // Y del que sale por su vuelta pintada (H150), lo que queda de ella si va por encima.
    const porSuVuelta = salio && this.porSuVueltaDeSalida(grafo, salio, this.ultimaPos, [meta], this.ocupadosAhora(true))?.[0];
    return (
      porSuVuelta ??
      (enElPuesto ? this.siguePorSuPuerta(grafo, meta, deFrente, siguiendo) : null) ??
      this.siguePorSuPuerta(grafo, meta, { desdeFuera: true }, siguiendo)
    );
  }

  /**
   * Y rodando ya, por la puerta de la plataforma por la que iba, si no se la ha pasado; si no, por la
   * primera que le quede por delante. Sin lo primero, empujado del J8 de Tenerife Sur, que va a la D2, al
   * recalcular la raya saltaba a la D3, que el tractor le deja veinte metros delante del morro.
   */
  private siguePorSuPuerta(
    grafo: Grafo,
    meta: Punto,
    opciones: NonNullable<Parameters<typeof rodajeEntre>[5]>,
    siguiendo: boolean,
  ): Ruta | null {
    const ocupados = this.ocupadosAhora(true);
    const trazar = (g: Grafo) => rodajeEntre(g, this.ultimaPos, meta, 600, ocupados, opciones);
    const corta = trazar(grafo);
    const datos = this.aero.aipPuestos?.primeraPuerta;
    const llevaba = siguiendo ? this.ruta?.letras.find((l) => datos?.puertas.includes(l)) : undefined;
    if (corta && datos && llevaba) {
      const suya = trazar(grafoPorSusCalles(grafo, [llevaba], new Set(datos.puertas)));
      if (suya?.letras.includes(llevaba) && suya.largo <= corta.largo + YA_LA_HA_PASADO) return suya;
    }
    return porLaPrimeraPuerta(grafo, [corta], datos, (g) => [trazar(g)], DELANTE_DE_QUIEN_RUEDA)[0] ?? null;
  }

  /**
   * La ruta de vuelta al puesto desde donde está el avión, y la salida de
   * pista por la que va, si va por una.
   *
   * **Si está en la pista, saliendo por delante.** El camino más corto al
   * puesto puede empezar dando media vuelta, y eso en una pista no se hace ni
   * se enseña: se abandona por una salida que quede por delante. Con la ruta
   * más corta, la raya salía hacia atrás —fuera de la pantalla, que mira
   * adelante— y quien acababa de aterrizar no tenía nada que seguir: «al
   * aterrizar no tuve línea de regreso al hangar».
   *
   * **Y hasta esa salida se va rodando, no en línea recta.** Aquí se trazaba
   * la ruta *desde la salida* y después se le pegaba delante la posición del
   * avión: una recta desde donde estabas hasta la boca, por encima de lo que
   * hubiera en medio —«salgo por E4 atravesando los jardines»—. Son dos rutas
   * encadenadas: de las ruedas a la salida por la pista, y de la salida al
   * puesto por el grafo. Y si la segunda no sale —una toma muy lejos de
   * todo—, la ruta directa, que es mejor que quedarse sin raya.
   *
   * La salida es siempre **la primera útil**: al tocar tierra, la primera a
   * la que se llega frenando; y si esa ya se ha pasado, lo que dice una torre
   * es «vacate next available» —abandone por la próxima disponible—, que es
   * la misma cuenta desde donde se esté. Ver `salidaPorDelanteQue` y
   * `seHaPasadoLaSalida`.
   */
  private rutaDeVuelta(meta: Punto): {
    ruta: Ruta | null;
    salida: Punto | null;
    porLaSalida?: SalidaDeLaRuta | null;
  } {
    const porLaSalida = (salida: Punto | null) => {
      if (!salida) return null;
      const hastaLaSalida = this.porLaPistaHasta(salida);
      const desdeLaSalida = rodajeEntre(
        this.grafoDeLlegada(meta),
        salida,
        meta,
        600,
        this.ocupadosAhora(false),
        { desdeLaCalle: true, ...this.llegaEn(meta) },
      );
      if (!desdeLaSalida) return null;
      /*
       * Y a qué velocidad se toma, mirando por dónde se va de verdad: los
       * primeros metros de la calle por la que sigue la ruta. Ver
       * `velocidadParaSalirPor`.
       */
      const boca = hastaLosMetros(desdeLaSalida.puntos, PRIMER_TRAMO_DE_CALLE);
      const lejos = boca[boca.length - 1]!;
      const dx = lejos[0] - salida[0];
      const dy = lejos[1] - salida[1];
      const l = Math.hypot(dx, dy);
      return {
        ruta: {
          ...desdeLaSalida,
          puntos: this.sinGanchoAlSalir([...hastaLaSalida.puntos, ...desdeLaSalida.puntos]),
          largo: hastaLaSalida.largo + desdeLaSalida.largo,
          letras: [...hastaLaSalida.letras, ...desdeLaSalida.letras],
        },
        salida,
        porLaSalida: {
          porLaPista: hastaLaSalida.largo,
          velocidad: this.velocidadParaSalirPor(l > 1 ? [dx / l, dy / l] : null),
        },
      };
    };
    /*
     * Primero, solo entre las que salen hacia delante. Si no queda ninguna
     * —un campo pequeño con una única salida hacia atrás—, entre todas: la
     * raqueta del final o la rápida tomada al revés, que es lo que dice la
     * torre, «vacate next available», y lo que manda el AIP de La Palma,
     * «back-track at the end of the runway». La media vuelta en mitad de la
     * pista solo si por delante no queda nada. Ver `pasarse la salida` en
     * `salidas-a-un-puesto.test.ts`.
     */
    /*
     * **Y la elegida no se cambia mientras se pueda tomar.** Esto se volvía a
     * decidir en cada trazado con la velocidad de ese momento, y frenando
     * hacia la salida la cuenta podía dar otra. Ver `seHaPasadoLaSalida`.
     */
    const elegida = this.salidaDeLaRuta;
    const primera = this.salidaPorDelanteQue(true, meta);
    if (elegida && this.rodandoPorLaPista() && !this.seHaPasadoLaSalida()) {
      /*
       * Salvo por una **anterior** que ahora sí se toma: quien frena más de lo
       * que se contaba al tocar tierra sale por la primera que tenga delante,
       * no por la raqueta del final que le tocaba a la velocidad de la toma.
       * Cambiar hacia delante nunca; hacia atrás, a una que no se ha pasado.
       */
      const antes =
        primera && this.adelanteHasta(primera) < this.adelanteHasta(elegida)
          ? porLaSalida(primera)
          : null;
      const sigue = antes ?? porLaSalida(elegida);
      if (sigue) return sigue;
    }
    const delante =
      porLaSalida(primera) ?? porLaSalida(this.salidaPorDelanteQue(false, meta));
    if (delante) return delante;
    /*
     * **Y si no queda ninguna por delante, se vuelve por la pista.** Ver
     * `vueltaPorLaPista`. Sin salida de pista que recordar: la boca queda
     * detrás del avión hasta que se da la vuelta, y `seHaPasadoLaSalida` la
     * daría por pasada en cada fotograma.
     */
    const porLaPista = this.vueltaPorLaPista(meta);
    if (porLaPista) return { ruta: porLaPista, salida: null };
    const porLaPistaAun = this.rodandoPorLaPista();
    const directa = rodajeEntre(
      this.grafoDeLlegada(meta),
      this.ultimaPos,
      meta,
      600,
      this.ocupadosAhora(false),
      // Y si ya está girando hacia una calle, por la calle.
      { desdeFuera: true, desdeLaCalle: !porLaPistaAun, ...this.llegaEn(meta) },
    );
    /*
     * **Y la calle que cruza pista no se coge si todavía se puede seguir.**
     *
     * Una salida rápida nace en el eje, y a sus primeros metros
     * `rodandoPorLaPista` da por metido en ella a quien pasa por delante de
     * la boca rodando derecho: ahí no hay salida «por delante» que buscar y
     * la raya sale de esa calle. En Gando, tomando por la 03L, la fase pasaba
     * a «abandonando» justo en la boca de la que sale hacia la 03R —al revés
     * de la plataforma—, a cinco metros de ella, y la raya volvía a cruzar
     * las dos pistas por sus puntas norte. Ver `CRUZAR_UNA_PISTA`.
     *
     * Si quien está en esa boca sigue encima del asfalto de la pista y desde
     * esa calle a casa hay que volver a pisar una, se mira si hay una salida
     * por delante que no la pise; si la hay, se sigue rodando hasta ella, que
     * es lo que hace quien todavía no ha girado.
     */
    if (
      directa &&
      !porLaPistaAun &&
      this.encimaDeLaPista() &&
      this.vuelveAPisarUnaPista(directa)
    ) {
      const otra = porLaSalida(this.salidaPorDelanteQue(true, meta, true));
      if (otra?.ruta && !this.vuelveAPisarUnaPista(otra.ruta)) return otra;
    }
    /*
     * Y si sale rodando por la pista, también sin ganchos: es la raya de
     * recién tocado, a setenta metros por segundo, que va por el eje de la
     * pista de los datos —en Mariscal Estigarribia, cinco metros al lado del
     * de verdad— y hace el mismo zigzag en la boca. Ver `sinGanchoAlSalir`.
     */
    return {
      ruta:
        directa && porLaPistaAun
          ? { ...directa, puntos: this.sinGanchoAlSalir(directa.puntos) }
          : directa,
      salida: null,
    };
  }

  /**
   * **La raya de salida, del eje hacia la calle y sin ganchos.**
   *
   * Tras aterrizar en Pettirossi, la raya verde se torcía primero a la
   * izquierda y luego barría a la derecha hacia la salida: una ese. «Esa curva
   * ahí, ¿qué pinta?» El nudo de la boca —donde la calle toca la pista en los
   * datos— no está en el eje: en la 12 de Pettirossi cae seis metros al otro
   * lado del de la salida, porque la calle de los datos cruza el eje antes de
   * acabar. La raya iba del eje a ese nudo y de ahí a la calle, y el redondeo
   * dibujaba un gancho hacia fuera antes del giro. Lo mismo, de uno a seis
   * metros, en diez de los dieciocho campos. Y de la misma familia, en
   * Mariscal Estigarribia y en El Hierro: el nudo de la boca diez metros más
   * allá de donde la calle deja la pista, así que la raya llegaba a él, daba
   * media vuelta, deshacía esos diez metros y volvía a girar. Un zigzag.
   *
   * Un avión que deja la pista rueda por el eje y gira desde él hacia el lado
   * de la salida, sin abrirse al contrario ni pasarse para volver. Así que,
   * hasta dejar la pista:
   *
   * - lo que cae sobre ella al otro lado del eje se lleva al eje;
   * - y lo que se pasa de largo para volver se quita: se gira donde la calle
   *   deja la pista de verdad. Salvo si la salida misma va hacia atrás —una
   *   rápida tomada al revés, que es la última que se coge—: ahí volver es la
   *   salida.
   *
   * El nudo de la boca sigue siendo la boca —es lo que miran «te pasaste» y el
   * sígame—; solo cambia lo que se pinta y se rueda.
   */
  private sinGanchoAlSalir(puntos: readonly Punto[]): Punto[] {
    const { x, z, heading, width } = this.pista;
    const ejes = puntos.map((p) => enEjesDePista(p[0], -p[1], x, z, heading));
    const fuera = ejes.findIndex((e) => Math.abs(e.across) > width / 2);
    if (fuera < 1) return [...puntos];
    const lado = Math.sign(ejes[fuera]!.across);
    const sentido = Math.cos(this.ultimoRumbo - (heading * Math.PI) / 180) >= 0 ? 1 : -1;
    const delante = (i: number) => ejes[i]!.along * sentido;
    let masLejos = -Infinity;
    for (let i = 1; i < fuera; i++) masLejos = Math.max(masLejos, delante(i));
    const alReves = delante(fuera) < masLejos - SALIDA_AL_REVES;
    const enElEje = (along: number): Punto => {
      const [ex, ez] = puntoDePista(this.pista, -along);
      return [ex, -ez];
    };
    const quedan: { p: Punto; d: number }[] = [];
    const poner = (p: Punto, d: number) => {
      const antes = quedan[quedan.length - 1]?.p;
      if (antes && Math.hypot(p[0] - antes[0], p[1] - antes[1]) < 0.5) return;
      quedan.push({ p, d });
    };
    puntos.forEach((p, i) => {
      // El primero es el avión, que está donde esté.
      if (i === 0 || i >= fuera) return poner(p, delante(i));
      const d = delante(i);
      const q = ejes[i]!.across * lado < 0 ? enElEje(ejes[i]!.along) : p;
      let quitado = false;
      if (!alReves && d >= delante(0))
        while (quedan.length > 1 && quedan[quedan.length - 1]!.d > d + 0.5) {
          quedan.pop();
          quitado = true;
        }
      // Y si se quitó lo que se pasaba, se gira desde el eje, a su altura.
      if (quitado) poner(enElEje(ejes[i]!.along), d);
      poner(q, d);
    });
    return quedan.map((q) => q.p);
  }

  /** Lo que queda hasta una boca, a lo largo de la pista y hacia donde se rueda, m. */
  private adelanteHasta(boca: Punto): number {
    const { x, z, heading } = this.pista;
    const aqui = enEjesDePista(this.ultimaPos[0], -this.ultimaPos[1], x, z, heading);
    const alEje = Math.cos(this.ultimoRumbo - (heading * Math.PI) / 180);
    const sentido = alEje >= 0 ? 1 : -1;
    return (enEjesDePista(boca[0], -boca[1], x, z, heading).along - aqui.along) * sentido;
  }

  /** Pone una ruta de vuelta y se acuerda de su salida de pista. */
  private ponerLaVuelta(vuelta: {
    ruta: Ruta | null;
    salida: Punto | null;
    porLaSalida?: SalidaDeLaRuta | null;
  }): void {
    this.ponerRuta(vuelta.ruta, vuelta.porLaSalida ?? null);
    this.salidaDeLaRuta = vuelta.ruta ? vuelta.salida : null;
  }

  /**
   * **Por dónde y a qué velocidad deja la pista la ruta de ahora**, o `null`
   * si no la deja por una salida. Ver `calcularVelocidades`.
   */
  private laSalida: SalidaDeLaRuta | null = null;

  /** Las velocidades en tierra de este avión. Ver `flight/velocidades-en-tierra.ts`. */
  private get enTierra(): VelocidadesEnTierra {
    return velocidadesEnTierra(this.avion);
  }

  /**
   * **El rumbo de la carrera**, en grados verdaderos: el de la pista hacia
   * donde mira el morro, que al tocar es la trayectoria y parado es lo que
   * decide quien pilota. Ver «por delante» en `salidaPorDelanteQue`.
   */
  private rumboDeLaCarrera(): number {
    const sentido =
      Math.cos(this.ultimoRumbo - (this.pista.heading * Math.PI) / 180) >= 0 ? 1 : -1;
    return sentido > 0 ? this.pista.heading : (this.pista.heading + 180) % 360;
  }

  /**
   * **A qué velocidad se toma una salida**: lo que se aparta del eje la calle
   * por la que se sale, mirado en sus primeros metros, y la velocidad de este
   * avión para una salida así. Ver `velocidadDeLaSalida`.
   */
  private velocidadParaSalirPor(direccion: readonly [number, number] | null): number {
    const t = this.enTierra;
    if (!direccion) return t.viraje;
    const h = (this.rumboDeLaCarrera() * Math.PI) / 180;
    const coseno = direccion[0] * Math.sin(h) + direccion[1] * Math.cos(h);
    const giro = (Math.acos(Math.max(-1, Math.min(1, coseno))) * 180) / Math.PI;
    return velocidadDeLaSalida(t, giro);
  }

  /**
   * La boca de la salida de pista por la que va la ruta de ahora, en
   * coordenadas del fichero, o `null` si la ruta no deja la pista por una.
   */
  private salidaDeLaRuta: Punto | null = null;

  /**
   * **Si el avión se ha pasado la salida por la que iba su ruta**: sigue en
   * la pista, rodando a lo largo de ella, y la boca ha quedado atrás.
   *
   * Pasarse la salida es lo más corriente del mundo —se frena tarde y ya no
   * da para girar— y hasta aquí lo recogía la regla general de «te has ido
   * de la raya», que traza el camino más corto desde donde estés. Desde la
   * pista, el camino más corto engancha por el nudo más cercano, que suele
   * ser el de la salida que se acaba de pasar: la raya nueva volvía **hacia
   * atrás por la pista** a buscarla, cada dos segundos una vez más, mientras
   * el avión se alejaba. Medido en Los Rodeos rodando a doce metros por
   * segundo: la salida seguía siendo la de atrás durante trescientos metros,
   * y la siguiente, también, hasta pasar la otra.
   */
  /*
   * **Y «te pasaste» solo cuando es verdad.** Aterrizando en Tenerife Sur:
   * «cada vez que voy a tomar una salida me dice que me la había pasado, no
   * siendo cierto, y me da otra salida más adelante; no me deja salir por la
   * que tenía y me obliga a ir a la siguiente, donde me vuelve a hacer lo
   * mismo. Es decir, que no pude salir.» Las salidas rápidas dejan la pista
   * en ángulo de treinta grados o menos, así que quien la toma sigue un buen
   * trecho dentro del asfalto y mirando casi a lo largo de la pista, más allá
   * de la boca: para esta cuenta —treinta metros pasada la boca—, eso era
   * pasársela. Se la pasa quien sigue pista abajo y se aparta de la raya, no
   * quien va por ella. Ver `salir-a-la-primera.test.ts`.
   *
   * **Y volvió, y era otra vez la cuenta.** Con el JAZ 120 en Pettirossi y en
   * Gran Canaria, «te pasaste» y la raya rehecha antes de llegar a la salida
   * o al filo de su boca, mientras se giraba hacia ella; con el JAZ 90 en
   * Fuerteventura, pegado a la raya nueva sin poder salir por la que tenía
   * delante. Quedaba «y quien ya no puede frenar para girar allí, aunque la
   * tenga delante», que es una previsión: sale de girar donde lo calcula la
   * raya, y una persona gira tarde y abierta. La prueba de antes no lo veía
   * porque su piloto es perfecto; ver `salida-con-giro-humano.test.ts`. Ahora
   * solo se dice cuando la pasada es evidente: claramente más allá de la
   * boca, sin el morro hacia ella y sin poder girar allí. Y lo de pegado era
   * la ayuda de rodaje sumando contra el volante: ver `asistirRodaje` en
   * `game.ts`.
   */
  private seHaPasadoLaSalida(): boolean {
    const salida = this.salidaDeLaRuta;
    if (!salida) return false;
    const { x, z, heading, width } = this.pista;
    const aqui = enEjesDePista(this.ultimaPos[0], -this.ultimaPos[1], x, z, heading);
    // Fuera del asfalto ya no se la está pasando: la está tomando, o es otra.
    if (Math.abs(aqui.across) > width / 2) return false;
    // Y rodando a lo largo de la pista, no girando hacia la calle.
    const relativo = this.ultimoRumbo - (heading * Math.PI) / 180;
    const alEje = Math.cos(relativo);
    if (Math.abs(alEje) < Math.cos(Math.PI / 6)) return false;
    const sentido = alEje >= 0 ? 1 : -1;
    const boca = enEjesDePista(salida[0], -salida[1], x, z, heading);
    /*
     * **Solo pasada, y pasada de verdad: lo que ya no se puede girar.**
     *
     * Delante de la boca no se dice nunca, ni aunque se llegue deprisa:
     * aquí estaba «ya no da para frenar hasta girar en ella», y una persona
     * no gira donde lo calcula la raya —empieza tarde y abre la curva—, así
     * que la cuenta la daba por perdida justo mientras giraba hacia ella. Y
     * pasada la boca, unos metros no son pasársela: el morro de un JAZ 120
     * cruza la boca bastante antes de que el avión acabe de girar. Pasársela
     * es estar más allá de donde todavía se puede girar hacia ella: de la
     * boca, el radio de giro a la velocidad que se lleva —el de la rueda de
     * morro, o el que deja `DE_LADO_RODANDO`—, y media calle con su chaflán.
     * Ver `PASADA_EVIDENTE`.
     */
    const pasado = (aqui.along - boca.along) * sentido;
    const v = this.ultimaVelocidad;
    const radio = Math.max(radioDeGiro(this.avion), (v * v) / DE_LADO_RODANDO);
    if (pasado < radio + PASADA_EVIDENTE) return false;
    // Ni yendo por la raya, que es por la salida.
    if (this.vaPorLaRaya()) return false;
    /*
     * **Y sin rumbo de entrada.** Con el morro torcido hacia el lado de la
     * salida, quien juega está girando hacia ella —o hacia otra que tiene
     * delante, que también vale—, y eso no es pasársela.
     */
    const lado = this.dondeDejaLaPista(boca.along)?.lado ?? 0;
    if (lado !== 0 && Math.sin(relativo) * lado > Math.sin(RUMBO_DE_ENTRADA)) return false;
    return true;
  }

  /**
   * **Por dónde deja la pista la raya al salir por su salida**: a lo largo del
   * eje, m, y hacia qué lado —1 a la derecha del rumbo de la pista, −1 a la
   * izquierda—, o `null` si no la deja. Es el primer punto de la raya, desde
   * su boca, que ya está fuera del asfalto de la pista. Lo que se usa es el
   * lado: ver «sin rumbo de entrada» en `seHaPasadoLaSalida`.
   */
  private dondeDejaLaPista(alongDeLaBoca: number): { along: number; lado: number } | null {
    const { x, z, heading, width } = this.pista;
    let cerca = Infinity;
    let desde = 0;
    this.rutaMundo.forEach(([px, pz], i) => {
      const e = enEjesDePista(px, pz, x, z, heading);
      const d = Math.hypot(e.along - alongDeLaBoca, e.across);
      if (d < cerca) {
        cerca = d;
        desde = i;
      }
    });
    for (let i = desde; i < this.rutaMundo.length; i++) {
      const [px, pz] = this.rutaMundo[i]!;
      const e = enEjesDePista(px, pz, x, z, heading);
      if (Math.abs(e.across) > width / 2) return { along: e.along, lado: Math.sign(e.across) };
    }
    return null;
  }

  /**
   * **Si el avión va por la raya**: encima de ella, o cerca y mirando hacia
   * donde va. La distancia sola no basta: una salida rápida se aparta del eje
   * tan despacio que quien sigue recto pista abajo pasa a diez metros de ella
   * durante cincuenta, y quien la toma de verdad va donde ella va. Ver
   * `seHaPasadoLaSalida`.
   */
  private vaPorLaRaya(): boolean {
    const ruta = this.rutaMundo;
    if (ruta.length < 2) return false;
    // En los ejes del mundo, que son los de la raya: la z es la y cambiada.
    const x = this.ultimaPos[0];
    const z = -this.ultimaPos[1];
    let cerca = Infinity;
    let hacia = 0;
    for (let i = 0; i < ruta.length - 1; i++) {
      const [ax, az] = ruta[i]!;
      const [bx, bz] = ruta[i + 1]!;
      const dx = bx - ax;
      const dz = bz - az;
      const l2 = dx * dx + dz * dz;
      if (l2 < 1e-6) continue;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const d = Math.hypot(x - (ax + dx * u), z - (az + dz * u));
      if (d < cerca) {
        cerca = d;
        hacia = Math.atan2(dx, -dz);
      }
    }
    if (cerca < ENCIMA_DE_LA_RAYA) return true;
    let desvio = this.ultimoRumbo - hacia;
    while (desvio > Math.PI) desvio -= 2 * Math.PI;
    while (desvio < -Math.PI) desvio += 2 * Math.PI;
    return cerca < TOMANDO_LA_SALIDA && Math.abs(desvio) < MIRANDO_A_LA_RAYA;
  }

  /**
   * Rehace la ruta si el avión ya no va por ella. Un GPS, vamos.
   *
   * **La raya se trazaba solo al cambiar de fase**, y eso deja dos agujeros que
   * se vieron los dos en el mismo vuelo. Uno: si el trazado falla —una toma
   * lejos de todo, una salida que el grafo no sabía coser— la raya se borra y
   * no vuelve hasta el siguiente cambio de fase, que puede tardar un minuto.
   * «Cuando doy el giro dejo de ver la línea verde… la línea verde había
   * desaparecido hasta A3.» Y dos: si la raya se queda dibujada por donde ya
   * no vas, la ayuda de rodaje sigue tirando hacia ella — «hay un efecto imán
   * que intenta meterme en la A3 cuando ya estoy por la R».
   *
   * Las dos son el mismo fallo: una ruta que se calcula una vez y se cree
   * eterna. Un GPS recalcula cuando te sales, y aquí se hace igual, con su
   * intervalo para no ponerse a buscar caminos sesenta veces por segundo.
   */
  private rehacerSiHaceFalta(fase: Fase, dt: number): void {
    if (this.destino === null) return;
    // En el aire no hay nada que rodar, y entrando en pista la raya es
    // geometría de la pista y no del grafo: ahí no se recalcula.
    if (fase === "alineando" || fase === "autorizado" || fase === "back-taxi")
      return;
    /*
     * **Y pasarse la salida no espera al reloj ni a alejarse de la raya.** Ver
     * `seHaPasadoLaSalida`: la raya nueva sale de donde se está, por la
     * próxima salida, en el mismo fotograma en que la de antes queda atrás.
     */
    const pasada = this.destino === "puesto" && this.seHaPasadoLaSalida();
    this.desdeElUltimoTrazado += dt;
    if (!pasada) {
      if (this.desdeElUltimoTrazado < CADA_CUANTO_SE_REHACE) return;
      this.desdeElUltimoTrazado = 0;
      const hayRaya = this.rutaMundo.length > 1;
      const fuera = hayRaya
        ? aLaPolilinea(
            [this.ultimaPos[0], this.ultimaPos[1]],
            this.rutaMundo.map((q) => [q[0], -q[1]] as Punto),
          ) > LEJOS_DE_LA_RAYA
        : true;
      if (!fuera) return;
    } else this.desdeElUltimoTrazado = 0;
    this.trazarDesdeAqui(fase, pasada);
  }

  /**
   * **La raya de ahora, trazada desde donde está el avión**: lo que hace el
   * GPS cuando decide recalcular. Suelto de `rehacerSiHaceFalta`, que es quien
   * decide cuándo, para que las pruebas puedan preguntar lo mismo desde
   * cualquier sitio. Ver `recalcularDesde`.
   */
  private trazarDesdeAqui(fase: Fase, pasada = false): void {
    /*
     * **Y volviendo, a la puerta que se asignó, no al puesto de salida.**
     *
     * Esto rehacía la ruta hacia `puestoDeSalida` también de vuelta, así que
     * bastaba con salirse de la raya un momento para que la llegada cambiara
     * de puerta: la raya saltaba a otro puesto, el señalero detrás, y quedaba
     * dicho y sin cumplir lo de «una llegada, una puerta». Medido aterrizando
     * en Tenerife Norte: el final de la raya pasó de (-93878, -61624) a
     * (-94252, -61751) a los tres segundos de haber dejado la pista.
     */
    const volviendo =
      fase === "aterrizado" || fase === "abandonando" || fase === "a-plataforma";
    const meta =
      this.destino === "puesto"
        ? volviendo
          ? this.metaDeLlegada(this.puestoDeLlegada(this.ultimaPos, fase !== "aterrizado"))
          : this.puestoDeSalida()?.xy
        : this.esperaDeSalida();
    if (!meta) return;
    /*
     * **Y volviendo desde la pista, por una salida que quede delante**, la
     * primera: es la misma cuenta que al tocar tierra, con lo que dice la
     * torre a quien se pasó la suya. Desde fuera de la pista no hay «por
     * delante» —`salidaPorDelanteQue` no da ninguna— y queda lo de siempre, el
     * camino más corto desde donde se esté.
     */
    const vuelta =
      this.destino === "puesto" && volviendo
        ? this.rutaDeVuelta(meta)
        : null;
    // Por las calles que publica la casilla 20 para salir del puesto o llegar a él, si las publica (H85).
    const salio = this.arranque();
    const grafo =
      this.destino === "puesto" ? this.grafoDeLlegada(meta) : salio ? this.grafoDeSalida([salio[0], -salio[1]]) : this.grafo;
    const desdeAqui = (desdeLaCalle: boolean) =>
      this.destino === "espera"
        ? this.aLaEsperaDesdeAqui(meta, true)
        : rodajeEntre(grafo, this.ultimaPos, meta, 600, this.ocupadosAhora(false), { desdeFuera: true, desdeLaCalle, ...this.llegaEn(meta) });
    /*
     * **Y si desde la calle no se llega, desde la pista.** Quien ya no rueda
     * pista abajo sale por la calle que pisa, y no se le devuelve a la pista
     * —ver `rodandoPorLaPista`—. Pero quien está parado en mitad de la pista
     * y cruzado, sin calle a la vista, no pisa ninguna: en Mariscal
     * Estigarribia, con el JAZ 120 girado hacia el borde a mil cien metros de
     * la única salida, no salía ninguna raya y se quedaba la vieja. La pista
     * es por donde se vuelve, y es mejor volver por ella que quedarse sin
     * raya.
     */
    const desdeLaCalle = this.destino === "puesto" && !this.rodandoPorLaPista();
    /*
     * **Y quien salió empujado hacia su APROAR sigue hacia donde mira** (H76). El tractor lo deja
     * en la calle, a un largo de avión de la raya que traía del puesto —treinta y siete metros con
     * el JAZ 110—, y recalculando por lo más corto la raya le salía por detrás si la pista queda
     * del otro lado: con el morro hacia allí, se rueda hacia allí. Solo a lo que llega un empuje
     * del puesto: más allá, quien se sale de la raya la recupera por lo más corto, como todos. Ver
     * `rodajesConSentido`.
     */
    const haciaDondeMira =
      this.destino === "espera" &&
      this.ruta &&
      this.conAproar.has(this.ruta) &&
      salio &&
      Math.hypot(this.ultimaPos[0] - salio[0], this.ultimaPos[1] + salio[1]) < SIGUE_LA_RAYA
        ? this.siguePorSuPuerta(grafo, meta, { sentido: [enElGrafo(this.ultimoRumbo)], enLaCalle: true }, true)
        : null;
    if (haciaDondeMira) this.conAproar.add(haciaDondeMira);
    const ruta =
      haciaDondeMira ?? vuelta?.ruta ?? desdeAqui(desdeLaCalle) ?? (desdeLaCalle ? desdeAqui(false) : null);
    // Y si no sale, **se deja la que había**: una raya vieja guía peor que una
    // nueva, pero infinitamente mejor que ninguna.
    if (!ruta) return;
    if (vuelta?.ruta) this.ponerLaVuelta(vuelta);
    else this.ponerRuta(ruta);
    /*
     * **Y se apunta que la raya ya va por la siguiente**, para que la torre
     * lo diga como se dice: «vacate next available». La raya nueva salía sola
     * y en silencio, y quien se había pasado la salida no sabía si seguir,
     * frenar o volver. Ver `salidasPasadas`.
     */
    if (pasada && vuelta?.salida) this.pasadas++;
  }

  /**
   * **Cuántas veces se ha pasado la salida en este vuelo** y la raya se ha
   * rehecho por la siguiente. Lo mira el juego para que la torre diga
   * «vacate next available» una vez por salida pasada; un contador y no un
   * aviso porque el plan no habla, solo cuenta.
   */
  get salidasPasadas(): number {
    return this.pasadas;
  }

  private pasadas = 0;

  /**
   * **Dónde se da la media vuelta del back-taxi** entrando en la pista por
   * `along`, y cómo; `null` si desde ahí no hay back-taxi. Sin trazar nada,
   * porque lo pregunta también quien elige por dónde salir: ver
   * `pistaParaRemontar`. Las dos preguntas tienen que tener la misma
   * respuesta, y por eso es una cuenta y no dos.
   *
   * **Y el back-taxi no se salta nunca por falta de sitio para dibujarlo.**
   * Aquí había dos salidas que decían «sin back-taxi»: en una pista de menos
   * de treinta y seis metros, porque las dos rayas se confundían, y con un
   * avión cuyas alas no caben dando la vuelta. Y «sin back-taxi» quería decir
   * entrar por donde se pueda y despegar con lo que quede: en La Gomera, el
   * JAZ 60 salía de la intersección de la A con cuatrocientos metros por
   * delante, cuando necesita mil cien. Eso es enseñar algo falso y peligroso:
   * ningún avión sale con menos pista de la que necesita. Las dos cosas son
   * de **cómo se dibuja** la vuelta, no de si se da, y ahora deciden la forma:
   *
   * - **`raqueta`**: el apartadero de viraje de la cabecera, si lo hay en los
   *   datos y hace falta la pista entera. Es lo que se hace de verdad en La
   *   Gomera, en El Hierro y en La Palma —«back-track at the end of the
   *   runway by following the taxiing guidance markings», AIP AD 2-GCLA—.
   * - **`apartada`**: la de siempre, por una raya a un lado del eje y
   *   acabando sobre él, si la pista es ancha y las alas caben dentro.
   * - **`centrada`**: la media vuelta con el centro en el eje, a lo ancho de
   *   toda la pista con las ruedas dentro, para las pistas estrechas y los
   *   aviones de ala grande. Acaba a un lado del eje y se endereza al
   *   alinearse. Cabe siempre que el avión quepa en el campo: `cabeEn` ya
   *   pide sitio para dar la vuelta con las ruedas.
   */
  private vueltaDelBackTaxi(
    along: number,
    /**
     * Si se entra mirando a la cabecera: entonces se remonta aunque la pista
     * de por delante bastara, porque para despegar hay que rodar por ella
     * hacia atrás. Ver `bocaDeEntrada`.
     */
    porLaBoca = false,
    /**
     * La pista que queda por delante al soltar frenos entrando por ahí, m: la
     * TORA publicada menos la pérdida por alineación (H41f). Sin ella, desde
     * el punto del eje. Ver `pistaDesdeLaBoca`.
     */
    alSoltarFrenos?: number,
  ): VueltaDelBackTaxi | null {
    const mitad = this.largoDePista / 2;
    const soloLaCabecera = !this.sePuedeSalirDesde(along);
    // Si desde aquí ya queda pista de sobra, esto no es un back-taxi: es
    // entrar y despegar, que es lo que pasa en casi todos los aeródromos.
    // Salvo donde el AIP no deja salir por intersección: ver
    // `salidasPorInterseccion`.
    const queda = alSoltarFrenos ?? mitad - along;
    if (!soloLaCabecera && !porLaBoca && queda >= this.pistaParaNoRemontar()) return null;
    const umbral = -mitad + HUECO_PARA_GIRAR;
    /*
     * **Y donde el AIP limita las intersecciones, a la cabecera y no a medio
     * camino.** Un back-taxi que se para donde ya queda pista bastante deja
     * al avión despegando desde un punto de la pista que no es ninguna boca:
     * en Los Rodeos, que solo las permite desde la E-2 y la E-4, el JAZ 20
     * remontaba desde la E-2 hasta dejar mil doscientos metros por delante.
     * Eso es una salida por intersección, y no por una de las permitidas.
     */
    /*
     * **Y en cualquier caso, hasta el final: remontar es ir a la cabecera**
     * (punto 234). Aquí se daba la vuelta en el primer sitio desde el que ya
     * quedaba pista para despegar, «ni un metro más», y eso dejaba el lazo a
     * media pista, a veces a cuarenta metros de por donde se había entrado.
     * Mirado en Pilar con el turbohélice: «esto es lo que no se entiende: ese
     * giro ahí en la pista». Y no se entiende porque no es lo que se hace: la
     * radio dice «backtrack runway two zero» —Doc 4444, 12.3.4.7 p); en
     * Canarias «regreso por pista», RD 1180/2018, anexo V, 1.4.8—, se rueda
     * por la pista hasta su final y la vuelta se da allí, en el ensanche de la
     * cabecera si lo hay y si no en el ancho de la pista. El AIP de La Palma
     * lo escribe así: «must accomplish back-track at the end of the runway».
     * Un lazo en la cabecera se entiende solo: es donde empieza la pista.
     */
    /*
     * **Pero hasta el final, el avión de línea; la avioneta, un trozo.**
     *
     * Con lo de arriba, en Mariscal Estigarribia por la 01 se remontaban dos
     * kilómetros y novecientos con cualquier avión, también con la avioneta
     * que despega en cuatrocientos metros. Enrique no tenía claro que eso
     * fuera lo habitual, y no lo es: el de línea sale casi siempre con la
     * pista entera, que es para la que tiene hecho su cálculo de despegue; la
     * avioneta remonta hasta tener por delante la pista que se quiere y da la
     * vuelta ahí. Ver `remontaHastaLaCabecera` en `flight/carrera.ts`, con sus
     * fuentes.
     *
     * Y el lazo de la avioneta no queda «pegado a la entrada», que era la otra
     * mitad de lo que no se entendía en Pilar: solo se remonta si desde la
     * entrada no llega la pista de escuela, y entonces se va hasta la que se
     * quiere, que es el doble. El trozo es de cientos de metros, no de cuatro.
     * Donde el AIP limita las intersecciones a unas bocas, el sitio de dar la
     * vuelta no es ninguna de ellas, así que ahí también se va al final.
     */
    const remontaEntera =
      soloLaCabecera ||
      !!this.aero.salidasPorInterseccion?.soloDesde?.length ||
      remontaHastaLaCabecera(this.avion);
    const seQuiere = remontaEntera ? Infinity : this.pistaParaElTrozo();
    /*
     * Y si el trozo que se dejaría detrás es corto, hasta el final igual: dar
     * la vuelta a ciento ochenta metros de la punta —el bimotor de pistón en
     * Encarnación— no ahorra nada y deja un lazo que no se entiende.
     */
    /*
     * **Y el remonte de quien entra mirando a la cabecera, tampoco pegado a la
     * boca** (H41e). Ahí la pista de por delante ya bastaba, así que el trozo
     * de la avioneta puede caer a pocos metros de la entrada, o delante de
     * ella: sería otra vez el lazo de Pilar. Si es así, hasta el final.
     */
    const pegadoALaBoca = porLaBoca && along - (mitad - seQuiere) < REMONTE_QUE_SE_ENTIENDE;
    const aLaCabecera =
      pegadoALaBoca || mitad - seQuiere <= umbral + RADIO_CURVA + TROZO_QUE_NO_COMPENSA;
    const quiere = aLaCabecera ? Infinity : seQuiere;

    // Con apartadero en la cabecera y la pista entera por delante, por él.
    const raqueta = aLaCabecera ? this.raquetaDeLaCabecera() : null;
    if (raqueta && along - raqueta.giro >= HUECO_PARA_GIRAR)
      return {
        forma: "raqueta",
        giro: raqueta.giro,
        lado: 0,
        radio: 0,
        camino: raqueta.camino,
        hastaElFinal: true,
      };

    /*
     * **La media vuelta acaba en el eje, no al lado.**
     *
     * Una circunferencia de 180 grados te deja a dos radios de donde
     * entraste, así que si se rueda por una raya a `L` del eje y se gira con
     * radio `L/2`, se sale **exactamente sobre el eje** y mirando a donde se
     * despega. Ni una recta más: el avión termina la maniobra alineado y ya
     * puede dar gas.
     *
     * La primera versión giraba con el centro en el eje y terminaba a
     * dieciséis metros de él, con un tramo de ciento veinte metros para ir
     * acercándose. Y ese tramo se hacía **acelerando**: el avión cruzaba el
     * listón de los doce metros ya lanzado, la fase saltaba de «despegando» a
     * «alineando» a media carrera y el destello de Vr se perdía por el camino.
     * Por eso la centrada se endereza antes de dar gas: ver `backTaxiDesde`.
     *
     * **Y lo que cabe lo dicen las alas de este avión, no el ancho a secas.**
     * En una pista de cuarenta y cinco metros la raya a dieciocho y medio del
     * eje dejaba el ala del reactor nueve metros fuera del asfalto: «esta
     * pista, ¿es normal este dibujo que me hace ir por el borde?». Así que la
     * apartada se aparta lo que deja el ala dentro con dos metros de margen,
     * y nunca menos de dos radios de giro; y donde ni eso cabe, la centrada,
     * que lleva dentro las ruedas.
     */
    const minimo = radioDeGiro(this.avion);
    const alaDentro = this.pista.width / 2 - this.avion.wingSpan / 2 - 2;
    /*
     * Dos radios de giro **más la envergadura**: el ala de fuera barre por
     * fuera del camino que hacen las ruedas. Un 747 pide setenta y ocho metros
     * y una pista de línea tiene cuarenta y cinco: ése, y cualquiera en una
     * pista estrecha, da la vuelta centrada.
     */
    const apartada =
      this.pista.width >= ANCHO_PARA_LA_VUELTA &&
      2 * minimo + this.avion.wingSpan <= this.pista.width;
    let forma: "apartada" | "centrada";
    let lado: number;
    let radio: number;
    if (apartada) {
      forma = "apartada";
      lado = Math.max(2 * minimo, Math.min(2 * RADIO_CURVA, alaDentro));
      radio = lado / 2;
    } else {
      forma = "centrada";
      // Las ruedas de fuera, con dos metros de borde: la vía del tren principal
      // es más o menos la sexta parte del ala en toda la flota.
      const ruedasDentro = this.pista.width / 2 - this.avion.wingSpan / 12 - 2;
      radio = Math.min(RADIO_CURVA, ruedasDentro);
      lado = radio;
      if (radio < minimo) return raqueta ? this.porLaRaqueta(along, raqueta) : null;
    }
    const giro = Math.max(umbral + radio, mitad - quiere);
    /*
     * **Y si ya se entra en la cabecera, no hay nada que remontar.** En Ayolas
     * la calle llega a la pista a veinte metros del umbral de la 02; el JAZ 90
     * querría más pista de la que tiene el campo, así que la cuenta pedía
     * back-taxi, y el sitio de dar la vuelta caía **por delante** de la
     * entrada: la raya se iba sesenta metros hacia atrás, por detrás del
     * umbral y fuera del asfalto, para volver. Desde la cabecera se despega
     * con la pista que hay.
     */
    if (along - giro < HUECO_PARA_GIRAR + lado) return null;
    return {
      forma,
      giro,
      lado,
      radio,
      camino: [],
      hastaElFinal: giro <= umbral + radio + 1,
    };
  }

  /** La vuelta por el apartadero, si se llega a él. Ver `vueltaDelBackTaxi`. */
  private porLaRaqueta(
    along: number,
    raqueta: { giro: number; camino: Punto[] },
  ): VueltaDelBackTaxi | null {
    if (along - raqueta.giro < HUECO_PARA_GIRAR) return null;
    return {
      forma: "raqueta",
      giro: raqueta.giro,
      lado: 0,
      radio: 0,
      camino: raqueta.camino,
      hastaElFinal: true,
    };
  }

  /**
   * **El apartadero de viraje de la cabecera de salida**, si los datos lo
   * traen: una calle que sale de la pista y vuelve a ella cerca del final,
   * sin ir a ninguna otra parte. En OpenStreetMap La Gomera, El Hierro, La
   * Palma y Guaraní los tienen en las dos cabeceras.
   *
   * `giro` es dónde se deja la pista para entrar en él —el nudo más lejano
   * del final, a lo largo del eje—, y `camino`, el apartadero de ese nudo al
   * otro, por donde se vuelve a la pista ya mirando hacia donde se despega.
   */
  private raquetaDeLaCabecera(): { giro: number; camino: Punto[] } | null {
    if (this.raquetaGuardada !== undefined) return this.raquetaGuardada;
    const mitad = this.largoDePista / 2;
    const ejes = (q: Punto) =>
      enEjesDePista(q[0], -q[1], this.pista.x, this.pista.z, this.pista.heading);
    // El final de la cabecera de salida, y pegado a la pista: lo que se va
    // más lejos de eso es la paralela o la plataforma, no un apartadero.
    const enElFinal = (q: Punto) => {
      const e = ejes(q);
      return (
        e.along < -mitad + RAQUETA &&
        e.along > -mitad - RAQUETA &&
        Math.abs(e.across) < this.pista.width / 2 + RAQUETA_DE_LADO
      );
    };
    const bocas: number[] = [];
    this.grafo.nudos.forEach((nudo, i) => {
      const tramos = (this.grafo.desde[i] ?? []).map((k) => this.grafo.tramos[k]!);
      if (!tramos.some((t) => t.pista) || !tramos.some((t) => !t.pista)) return;
      if (!this.enLaPista(nudo) || !enElFinal(nudo)) return;
      bocas.push(i);
    });
    /*
     * **Y que sea una vuelta de verdad**: se entra rodando hacia el final —o
     * de lado— y se sale mirando hacia donde se despega, sin media vuelta
     * por el camino. OpenStreetMap dibuja algunos apartaderos como el
     * contorno del ensanche, y seguirlo es ir y volver: en El Hierro, el de la
     * 34 sale de la pista hacia delante y vuelve a ella hacia el final. Un
     * dibujo así no se sigue, y la vuelta se da en la pista.
     */
    const haciaDelante = (a: Punto, b: Punto) => {
      const ea = ejes(a);
      const eb = ejes(b);
      const l = Math.hypot(eb.along - ea.along, eb.across - ea.across);
      return l < 1e-6 ? 0 : (eb.along - ea.along) / l;
    };
    let mejor: { giro: number; camino: Punto[] } | null = null;
    for (const desde of bocas) {
      const otras = new Set(bocas.filter((b) => b !== desde));
      if (!otras.size) continue;
      const camino = this.porCallesDelFinal(desde, otras, enElFinal);
      if (!camino || camino.length < 3) continue;
      const n = camino.length;
      if (haciaDelante(camino[0]!, camino[1]!) > 0.5) continue;
      if (haciaDelante(camino[n - 2]!, camino[n - 1]!) < 0.5) continue;
      if (mediasVueltas(camino) > 0) continue;
      const giro = ejes(this.grafo.nudos[desde]!).along;
      // La que menos pista remonta: la que se coge más lejos del final.
      if (!mejor || giro > mejor.giro) mejor = { giro, camino };
    }
    this.raquetaGuardada = mejor;
    return mejor;
  }

  /** Ver `raquetaDeLaCabecera`. Se tira al mudarse de campo. */
  private raquetaGuardada: { giro: number; camino: Punto[] } | null | undefined = undefined;

  /**
   * El camino más corto de un nudo a cualquiera de `metas` por calles que no
   * son pista y sin salir de la zona `dentro`, en puntos del fichero.
   */
  private porCallesDelFinal(
    desde: number,
    metas: ReadonlySet<number>,
    dentro: (q: Punto) => boolean,
  ): Punto[] | null {
    const dist = new Map<number, number>([[desde, 0]]);
    const previo = new Map<number, { nudo: number; tramo: number }>();
    const abiertos = new Set<number>([desde]);
    while (abiertos.size) {
      let n = -1;
      let d = Infinity;
      for (const a of abiertos) if (dist.get(a)! < d) (d = dist.get(a)!), (n = a);
      abiertos.delete(n);
      if (metas.has(n) && n !== desde) {
        const puntos: Punto[] = [];
        for (let k = n; k !== desde; ) {
          const p = previo.get(k)!;
          const t = this.grafo.tramos[p.tramo]!;
          const trozo = t.a === p.nudo ? [...t.puntos] : [...t.puntos].reverse();
          puntos.unshift(...(puntos.length ? trozo.slice(0, -1) : trozo));
          k = p.nudo;
        }
        return puntos;
      }
      for (const k of this.grafo.desde[n] ?? []) {
        const t = this.grafo.tramos[k]!;
        if (t.pista || !t.puntos.every(dentro)) continue;
        const otro = t.a === n ? t.b : t.a;
        const nd = d + t.largo;
        if (nd < (dist.get(otro) ?? Infinity)) {
          dist.set(otro, nd);
          previo.set(otro, { nudo: n, tramo: k });
          abiertos.add(otro);
        }
      }
    }
    return null;
  }

  /** Ver `vueltaDelBackTaxi`. */
  private dondeSeDaLaVuelta(
    along: number,
    porLaBoca = false,
    alSoltarFrenos?: number,
  ): number | null {
    return this.vueltaDelBackTaxi(along, porLaBoca, alSoltarFrenos)?.giro ?? null;
  }

  /**
   * El back-taxi: rodar por la propia pista hasta la cabecera y dar la vuelta.
   *
   * Hay aeródromos donde la plataforma está en un extremo y la única calle de
   * rodaje muere ahí. Con el viento en contra de esa cabecera hay que despegar
   * por la otra, y a la otra **no se llega rodando por calles**: se llega
   * entrando en la pista y recorriéndola en sentido contrario. Es una maniobra
   * de verdad, se pide por radio con esas palabras —«back-track runway 01»— y
   * es la única forma de operar la mitad de los campos pequeños del mundo.
   *
   * Devuelve `null` cuando no hace falta, que es lo normal: si desde donde se
   * entra ya queda pista de sobra por delante, se entra y se despega.
   *
   * **Hasta dónde se vuelve: hasta el final** (punto 234). Se volvía hasta el
   * primer sitio desde el que ya se podía despegar —«ni un metro más», por no
   * aburrir a nadie rodando—, y el lazo salía a media pista y a veces pegado
   * a la entrada: «esto es lo que no se entiende: ese giro ahí en la pista».
   * Remontar es ir a la cabecera, que es lo que dice la radio y lo que se
   * entiende sin que nadie lo explique. Ver `vueltaDelBackTaxi`.
   *
   * Medido: en Mariscal Estigarribia, por la 01, se entra en el metro 1208 del
   * eje y se remonta hasta treinta metros de la punta: dos kilómetros y
   * novecientos de pista. Es lo largo de ese campo, no del dibujo. **Y eso,
   * con un avión de línea**: la avioneta remonta un trozo, hasta tener por
   * delante la pista que se quiere. Ver `remontaHastaLaCabecera`.
   *
   * **Y la media vuelta se dibuja, no se pide.** Un vértice de ciento ochenta
   * grados no lo redondea nadie —`redondear` se queda con radio cero y la
   * ayuda de rodaje se planta, que para eso está `VUELTA_EN_U`—, así que la
   * vuelta va como lo que es: media circunferencia de puntos, con el avión
   * rodando por un lado del eje a la ida y por el otro a la vuelta, que es
   * exactamente como se hace. O por el apartadero de viraje, si lo hay: ver
   * `vueltaDelBackTaxi`.
   */
  private backTaxiDesde(
    along: number,
    /**
     * Si se llega al eje mirando hacia donde se despega, que es lo contrario
     * de hacia donde se va a rodar. Ver «Y si se llega de frente» abajo.
     */
    llegaDeFrente = false,
    /** Si se remonta por llegar mirando a la cabecera. Ver `bocaDeEntrada`. */
    porLaBoca = false,
    /** La que queda al soltar frenos sin remontar. Ver `vueltaDelBackTaxi`. */
    alSoltarFrenos?: number,
  ): { puntos: Punto[]; arco: number | null } | null {
    this.giroDelBackTaxi = null;
    this.remonteHastaElFinal = false;
    const vuelta = this.vueltaDelBackTaxi(along, porLaBoca, alSoltarFrenos);
    if (!vuelta) return null;
    const { giro, lado, radio } = vuelta;
    const mitad = this.largoDePista / 2;
    this.giroDelBackTaxi = giro;
    this.remonteHastaElFinal = vuelta.hastaElFinal;

    const [fx, fz] = delante(this.pista.heading);
    const [tx, tz] = traves(this.pista.heading);
    /** Un punto del asfalto, en coordenadas de fichero. */
    const enLaPista = (a: number, lado: number): Punto => [
      this.pista.x + fx * a + tx * lado,
      -(this.pista.z + fz * a + tz * lado),
    ];

    /*
     * **Y si se llega de frente, primero se da la vuelta.**
     *
     * Entrando por una calle que llega a la pista en diagonal, mirando hacia
     * donde se despega —una salida rápida tomada al revés—, el back-taxi empieza
     * rodando hacia el otro lado: media vuelta sobre la pista antes de nada.
     * Se dibuja como la del final, media circunferencia, que deja el avión
     * justo en la raya de ida y mirando hacia la cabecera. Sin ella la raya
     * pasaba del eje a la raya de ida por un codo de ciento setenta grados, y
     * un codo así no se sigue: quien iba por la raya se quedaba clavado en él.
     */
    const r0 = vuelta.forma === "raqueta" ? Math.max(radioDeGiro(this.avion), 6) : lado / 2;
    const antes: Punto[] = [];
    if (llegaDeFrente)
      for (let g = -75; g <= 90; g += 15) {
        const rad = (g * Math.PI) / 180;
        antes.push(enLaPista(along + r0 * Math.cos(rad), r0 + r0 * Math.sin(rad)));
      }

    /*
     * **Por el apartadero**: pista abajo por el eje hasta su boca, la vuelta
     * por él, y a la pista otra vez ya mirando hacia donde se despega, junto
     * al final.
     */
    if (vuelta.forma === "raqueta") {
      const vuelve = vuelta.camino[vuelta.camino.length - 1]!;
      const { along: aLaVuelta } = enEjesDePista(
        vuelve[0],
        -vuelve[1],
        this.pista.x,
        this.pista.z,
        this.pista.heading,
      );
      const puntos: Punto[] = [
        ...antes,
        ...vuelta.camino,
        enLaPista(aLaVuelta + 40, 0),
        enLaPista(Math.min(mitad - 60, aLaVuelta + 620), 0),
      ];
      return { puntos, arco: null };
    }

    /*
     * La apartada rueda la ida por una raya a `lado` del eje y gira con el
     * centro a medio camino; la centrada rueda la ida a `radio` de un lado y
     * gira con el centro en el eje, y acaba a `radio` del otro.
     */
    const centro = vuelta.forma === "apartada" ? radio : 0;
    const ida = vuelta.forma === "apartada" ? lado : radio;
    const puntos: Punto[] = [
      ...antes,
      // Del eje al lado por el que se va: entrar y apartarse, sin cruzarse.
      ...(llegaDeFrente ? [] : [enLaPista(Math.min(along, mitad - 40) - 60, ida)]),
      enLaPista(giro + radio, ida),
    ];
    /*
     * Media circunferencia, un punto cada quince grados: se entra por la raya
     * de ida y se sale sobre el eje, o al otro lado de él en la centrada.
     *
     * **Y llega entera al suelo, que no llegaba.** La ruta pasa por el
     * quitatemblores y por el redondeo de codos, que están para las calles
     * dibujadas a mano en OpenStreetMap; a este arco le hacían lo contrario
     * de lo que prometen. Con el JAZ 90 en Lanzarote —radio de giro de 4,19
     * m— el quitatemblores lo dejaba en tres codos y el redondeo, con los
     * tramos tan cortos, les ponía 6,4 · 2,66 · 6,4 m de radio: **un giro más
     * cerrado de lo que ese avión puede dar**, pedido además a seis metros por
     * segundo, cuando con la rueda de morro a tope solo cierra ese radio a
     * menos de cinco. Así que el arco va marcado como geometría exacta —ver
     * `Ruta.exactaDesde`— y su radio sale de él. Ver `alisarRuta`.
     *
     * Es la maniobra de verdad en los campos sin paralela hasta la cabecera
     * —Encarnación, Concepción, Mariscal Estigarribia—: rodar por la pista
     * hasta el final y dar la vuelta allí, dentro del ancho de la pista cuando
     * los datos no traen apartadero.
     *
     * Aquí se ponía de ejemplo la 03 de Lanzarote, «desde la espera de la E4
     * y remontando», y era una lectura torcida del AIP: la espera de la 03
     * está en la E4 porque la E4 **es la cabecera**, a la que se llega por la
     * paralela R4-R5. Allí no se remonta nada. Ver `esperasPorInterseccion`.
     */
    const arco = puntos.length;
    for (let g = 90; g <= 270; g += 15) {
      const rad = (g * Math.PI) / 180;
      puntos.push(
        enLaPista(giro + radio * Math.cos(rad), centro + radio * Math.sin(rad)),
      );
    }
    /*
     * Y la centrada, enderezándose al eje antes de dar gas: acaba a `radio`
     * del eje, y ahí no se despega —ver «La media vuelta acaba en el eje» en
     * `vueltaDelBackTaxi`—.
     *
     * **Y se endereza con una ese, no con una diagonal de setenta metros**
     * (H41g). Iba en recta hasta un punto del eje `4 · radio + 20` más allá
     * del giro, a diez grados del eje: en El Hierro, con el JAZ 40 y doce
     * metros de radio, el avión del banco quedaba en el eje sesenta y ocho
     * metros pista abajo del giro y soltaba frenos en el metro −516 con el
     * giro en el −590, cuando la cuenta le daba la pista desde el giro. Es
     * pista que se pierde por cómo se dibuja la raya, no por cómo gira el
     * avión: con el mismo radio de la media vuelta se sigue girando sesenta
     * grados hacia el eje y se deshacen otros sesenta, y queda en el eje y
     * mirando pista abajo a `√3 · radio` del giro, veintiún metros allí. Es
     * lo que hace quien remonta una pista estrecha: termina la vuelta pegado
     * al borde y se mete en el eje sin dar más que el giro que ya estaba dando.
     */
    if (vuelta.forma === "centrada") {
      // Sigue la misma circunferencia sesenta grados más, hacia el eje…
      for (let g = 285; g <= 330; g += 15) {
        const rad = (g * Math.PI) / 180;
        puntos.push(enLaPista(giro + radio * Math.cos(rad), centro + radio * Math.sin(rad)));
      }
      // …y los deshace con otra del mismo radio, que acaba en el eje.
      for (let h = 135; h >= 90; h -= 15) {
        const rad = (h * Math.PI) / 180;
        puntos.push(
          enLaPista(giro + Math.sqrt(3) * radio + radio * Math.cos(rad), -radio + radio * Math.sin(rad)),
        );
      }
    }
    // Y eje abajo, que es lo que dice hacia dónde se despega.
    puntos.push(enLaPista(Math.min(mitad - 60, giro + 620), 0));
    return { puntos, arco };
  }

  /**
   * La entrada en pista: de donde esté el avión al eje, y eje abajo.
   *
   * No sale del grafo de rodaje —la pista no es una calle de rodaje— sino de la
   * geometría de la propia pista: se entra por la cabecera de salida, se pone
   * el morro en el eje y se apunta pista abajo. Los cuatrocientos metros
   * finales no son para rodarlos: son para que la raya diga **hacia dónde**,
   * que es lo que se pierde en cuanto uno se mete en una pista de cuarenta y
   * cinco metros de ancha y tres kilómetros de larga.
   */
  private entradaEnPista(desde: Punto = this.ultimaPos): Ruta | null {
    const alEje = this.alEjeDesde(desde);
    if (!alEje) {
      this.giroDelBackTaxi = null;
      this.laSalidaDeHoy = null;
      return null;
    }
    const { hastaElEje, ejeAbajo } = alEje;
    // La calle por la que se llega, que es la que nombra la intersección. Se
    // mira antes de cambiar de ruta: la de ahora es la que trajo hasta aquí.
    const calle = this.ruta?.letras.at(-1) ?? null;
    // Y la vuelta entera, si desde aquí no hay pista para despegar.
    const vuelta = this.backTaxiDesde(
      alEje.along,
      alEje.llegaDeFrente,
      alEje.remontaPorLaBoca,
      alEje.pista.alSoltarFrenos,
    );
    this.laSalidaDeHoy = this.comoSeSaleDesde(alEje.along, vuelta !== null, calle, alEje.pista);
    const puntos: Punto[] = vuelta
      ? [...hastaElEje, ...vuelta.puntos]
      : [...hastaElEje, ejeAbajo];
    let largo = 0;
    for (let i = 1; i < puntos.length; i++) {
      largo += Math.hypot(
        puntos[i]![0] - puntos[i - 1]![0],
        puntos[i]![1] - puntos[i - 1]![1],
      );
    }
    // Sin letras: en la pista no se anuncia una calle, se anuncia la pista, y
    // de eso ya se encarga el designador pintado en la cabecera.
    return {
      tramos: [{ ref: null, puntos }],
      puntos,
      largo,
      // Trazada a mano: lo que mide es lo que cuesta.
      coste: largo,
      letras: [],
      // Trazada a mano sobre la pista: no hay puntas que enganchar al grafo.
      enganche: 0,
      // Y la media vuelta, tal cual: ver `backTaxiDesde`.
      ...(vuelta && vuelta.arco !== null
        ? { exactaDesde: hastaElEje.length + vuelta.arco }
        : {}),
    };
  }

  /**
   * **Del avión al eje de la pista**, por donde entra, y la raya que dice
   * hacia dónde se despega; sin el back-taxi, que lo pone `entradaEnPista`.
   * Suelto porque lo pregunta también quien elige por dónde salir: ver
   * `pistaParaRemontar`.
   */
  private alEjeDesde(desde: Punto): {
    hastaElEje: Punto[];
    along: number;
    ejeAbajo: Punto;
    /** Si se llega al eje mirando hacia donde se despega. */
    llegaDeFrente: boolean;
    /**
     * Si se llega mirando a la cabecera, y por eso se remonta aunque la pista
     * de por delante bastara. Ver `bocaDeEntrada`.
     */
    remontaPorLaBoca: boolean;
    /** La TORA desde ahí y lo que se come alinearse. Ver `pistaDesdeLaBoca`. */
    pista: PistaDesdeLaBoca;
  } | null {
    const x = desde[0];
    const z = -desde[1];

    /*
     * **Se entra por donde se está, no por la cabecera.**
     *
     * El primer intento tiraba una recta desde el avión hasta un punto sesenta
     * metros pasada la cabecera de salida. Y una recta entre dos sitios del
     * aeropuerto no pasa por el asfalto: la doble raya está al costado de la
     * pista, así que esa recta cortaba por la hierba —«la entrada en pista no
     * va bien por encima del asfalto y el avión toca hierba»— y, si uno paraba
     * un poco pasado el punto de espera, apuntaba hacia atrás y la ayuda le
     * daba la vuelta entera: «da un giro de 360º como si tuvieras que empezar
     * por narices desde donde habías marcado el punto».
     *
     * Lo que hace un piloto es entrar **de costado, por donde está**, y girar
     * ya sobre el eje. Así que el punto de entrada es la proyección del avión
     * sobre el eje de la pista: se cruza el borde por lo más corto y se gira
     * una vez dentro.
     */
    const { along } = enEjesDePista(
      x,
      z,
      this.pista.x,
      this.pista.z,
      this.pista.heading,
    );
    const mitad = this.largoDePista / 2;
    // Nunca antes del umbral —eso es entrar por fuera de la pista— ni tan
    // adelante que no quede pista para despegar.
    /*
     * **Y lo que hay que dejar por delante no son setecientos metros.**
     *
     * Ese número es de aeropuerto grande, y en una pista de novecientos es más
     * que la mitad: el tope empujaba el punto de entrada **doscientos cincuenta
     * metros por detrás del avión**, así que la raya de entrada salía hacia
     * atrás y cruzaba el campo en diagonal. «Sigue marcándome fuera de la
     * pista por el césped.» El Pykasu despega en doscientos sesenta metros
     * medidos, así que lo que hay que dejar es eso con margen — y en una pista
     * corta, lo que se pueda sin salirse de ella.
     */
    const paraDespegar = Math.min(PARA_DESPEGAR, this.largoDePista * 0.4);
    const dentroDelEje = Math.max(
      -mitad + 40,
      Math.min(along, mitad - paraDespegar),
    );
    const entrada = puntoDePista(this.pista, -dentroDelEje);
    const rodada = puntoDePista(
      this.pista,
      -Math.min(mitad - 60, dentroDelEje + 500),
    );

    // De mundo a fichero: el norte del fichero es la Z negativa del mundo.
    const enElEje: Punto = [entrada[0], -entrada[1]];
    const ejeAbajo: Punto = [rodada[0], -rodada[1]];


    /*
     * **Y hasta el eje se va por la calle, si hay calle.**
     *
     * Esto tiraba una recta desde el avión hasta su proyección en el eje, y en
     * Tenerife Norte cuela porque el punto de espera está pegado al asfalto de
     * la pista. En un campo donde la calle entra en diagonal, esa recta cruza
     * la hierba: «sigue enviándome sobre la hierba cuando ya estaba casi
     * llegando a la pista». Y detrás iba el coche del sígame, guiando por el
     * césped.
     *
     * El grafo ya sabe ir del punto de espera a la pista —la pista está en él
     * desde que se cosieron las calles—, así que se le pregunta.
     *
     * **Y si no contesta, no se inventa.** Aquí caía a la recta de antes, «que
     * guía peor pero guía», y guiaba por la hierba: en Los Rodeos, desde la
     * doble raya de media pista, cincuenta metros de césped en diagonal hasta
     * el eje, con la verde ya dada: «en el círculo de espera para el permiso
     * me haces salir otra vez por ese jardín». La recta solo vale si va por
     * pavimento de punta a punta —el avión que ya está en la pista, o al
     * borde—; si no, no hay raya, y quien juega entra por donde ve el asfalto,
     * que es lo que haría cualquiera.
     */
    /*
     * **Y se le pregunta con el salto largo, no con el corto.**
     *
     * Iba con ciento veinte metros de salto máximo, y ese número mata la
     * respuesta buena: el punto al que se va —la proyección del avión sobre el
     * eje— cae **entre** dos nudos de la pista, porque la pista solo tiene
     * nudos donde se le cose una calle. Medido en Tenerife Norte: el nudo más
     * cercano estaba a ciento veintiún metros, uno más que el tope, así que el
     * buscador devolvía «no hay camino» y entraba la recta de emergencia — que
     * es justo la que cruza la hierba. «Me sale atravesando el jardín.»
     *
     * Con el salto largo la respuesta es buena **y sigue siendo asfalto**: el
     * último nudo está en el eje de la pista y el punto al que se va también,
     * así que el trozo que los une va por el eje. Lo que no puede ser largo es
     * el salto **de salida**, que sí cruzaría campo: por eso se mira aparte y
     * se exige que el avión esté pegado a una calle.
     */
    /*
     * **Y el avión se engancha a la calle por donde está**, no a su nudo más
     * cercano, que era lo que se medía con un tope de cuarenta metros: en la doble
     * raya de media pista de Los Rodeos el nudo más cercano quedaba a noventa
     * metros, la cuenta decía «lejos de la calle» y caía a la recta. Ahora
     * el enganche es a la calle que pisa y su recta se mira: ver `enganches`
     * en `rodaje.ts`.
     */
    /*
     * **Y desde fuera de la pista, se entra por donde la calle llega a ella.**
     *
     * El sitio de entrar era la proyección del avión sobre el eje, y eso vale
     * cuando la calle llega de frente. Cuando llega en diagonal, la
     * proyección cae **entre** dos bocas: en la doble raya de la 02 de Silvio
     * Pettirossi salen dos ramales, uno hacia cada lado, y la raya entraba por
     * el que miraba a la pista, rodaba cuarenta metros por ella hacia atrás
     * hasta la proyección y ahí volvía a girar para despegar: dos medias
     * vueltas sobre la pista donde no hacía falta ninguna. Un piloto entra por
     * la boca y se alinea en ella. Ver `bocaDeEntrada`.
     */
    const boca = this.enLaPista(desde) ? null : this.bocaDeEntrada(desde);
    if (boca) {
      const { along: alongDeLaBoca } = enEjesDePista(
        boca.nudo[0],
        -boca.nudo[1],
        this.pista.x,
        this.pista.z,
        this.pista.heading,
      );
      const enLaBoca = Math.max(
        -mitad + 40,
        Math.min(alongDeLaBoca, mitad - paraDespegar),
      );
      const masAlla = puntoDePista(this.pista, -Math.min(mitad - 60, enLaBoca + 500));
      return {
        hastaElEje: [...boca.ruta.puntos],
        along: alongDeLaBoca,
        ejeAbajo: [masAlla[0], -masAlla[1]],
        llegaDeFrente: boca.deFrente,
        remontaPorLaBoca: boca.remontaPorLaBoca,
        pista: boca.pista,
      };
    }
    const porLaCalle = rodajeEntre(
      this.grafo,
      desde,
      enElEje,
      HASTA_EL_EJE,
      undefined,
      { desdeFuera: true, alEje: true },
    );
    const hastaElEje: Punto[] | null = porLaCalle
      ? [...porLaCalle.puntos]
      : rectaPorPavimento(this.grafo, desde, enElEje)
        ? [desde, enElEje]
        : null;
    if (!hastaElEje) return null;
    return {
      hastaElEje,
      along,
      ejeAbajo,
      llegaDeFrente: false,
      remontaPorLaBoca: false,
      pista: this.pistaDesdeLaBoca(along, hastaElEje),
    };
  }

  /**
   * **La TORA desde donde se entra y lo que se come alinearse** (H41f), por
   * la calle `hastaElEje` que llega al eje en `along`, con este avión y la
   * TORA que publique el AIP desde esa boca. La cuenta vive fuera de la clase
   * porque el tráfico la hace igual: ver `pistaDesdeLaBoca` (la función).
   */
  private pistaDesdeLaBoca(along: number, hastaElEje: readonly Punto[]): PistaDesdeLaBoca {
    const mitad = this.largoDePista / 2;
    const delAip =
      along + mitad > EN_LA_CABECERA
        ? (this.bocasPermitidas().find((b) => Math.abs(b.along - along) < MISMA_BOCA)?.tora ??
          null)
        : null;
    return pistaDesdeLaBoca(
      { ...this.pista, length: this.largoDePista },
      along,
      hastaElEje,
      radioDeGiro(this.avion),
      (p) => anchoDeLaCalleEn(this.aero, p),
      delAip,
    );
  }

  /** Si un punto cae en la pista en uso, con el margen de `enElAsfalto`. */
  private enLaPista(p: Punto): boolean {
    return this.enElAsfalto(p);
  }

  /**
   * **Por qué boca se entra en la pista** desde un punto de fuera: el nudo del
   * eje al que se llega por las calles sin pisar la pista, con la ruta hasta
   * él. De los que hay, uno al que la calle llegue **mirando hacia donde se
   * va a rodar**: hacia donde se despega, que es entrar y alinearse, o hacia
   * la cabecera si desde ahí toca back-taxi. Si ninguno, el más cercano, y
   * ahí la raya da la media vuelta sobre la pista, como toca. `null` si no se
   * llega a ninguno sin pisar pista.
   *
   * **Y la que llega mirando a la cabecera es de remontar, sobre la pista
   * que haya por delante** (H41e). Desde ella no se despega sin rodar por la
   * pista hacia atrás: para ponerse mirando hacia donde se despega hay que ir
   * hacia la cabecera y dar la media vuelta, y eso es remontar, aunque sean
   * diez metros —«backtrack», Doc 4444, 12.3.4.7 p; en Canarias «regreso por
   * pista», RD 1180/2018, anexo V, 1.4.8—. En El Hierro, por la 34, con
   * cuatro metros por segundo de cola, el JAZ 40 pide 740,7 m: el chaflán de
   * la C que mira hacia donde se despega le deja 724,9, y el que mira a la
   * cabecera, 23 m más atrás, 748,1, pero mirando al revés. Se cogía el
   * segundo por ser el de menos rodaje, se rodaban unos diez metros pista
   * abajo hacia la cabecera, se daba la media vuelta y la radio lo llamaba
   * «salida por intersección». Esos 748 no son la pista de la intersección
   * —la de la C es la del chaflán que mira hacia donde se despega—, son lo
   * que queda después de remontar un poco. Así que esa boca va como lo que
   * es, una de remontar (`remontaPorLaBoca`), y desde ella se remonta como se
   * remonta: hasta el final o el trozo de la avioneta, ver
   * `vueltaDelBackTaxi`. Solo si ese remonte se puede dar, y detrás de las
   * que no lo piden: una boca que llega bien no se cambia por una al revés.
   */
  private bocaDeEntrada(
    desde: Punto,
  ): {
    nudo: Punto;
    ruta: Ruta;
    deFrente: boolean;
    remontaPorLaBoca: boolean;
    pista: PistaDesdeLaBoca;
  } | null {
    const [fx, fz] = delante(this.pista.heading);
    let mejor: {
      nudo: Punto;
      ruta: Ruta;
      deFrente: boolean;
      bien: boolean;
      remontaPorLaBoca: boolean;
      pista: PistaDesdeLaBoca;
    } | null = null;
    /*
     * Los nudos **del eje**: las calles se cosen hasta él —ver «Coser las
     * calles a la pista» en `rodaje.ts`— y ahí es donde se entra. Un codo de
     * la calle junto al borde también cae «en la pista», y entrando por él la
     * raya de despegar salía del borde en diagonal hacia el eje: en La Gomera,
     * trescientos metros por el margen de la pista.
     *
     * **Y del eje es de un tramo de pista, no de cerca del eje del juego.** Se
     * medía la distancia a la raya que va de umbral a umbral, con ocho metros
     * de tolerancia, y el eje de OpenStreetMap no siempre cae ahí: en Ayolas
     * va a once metros. Allí no quedaba ninguna boca, la entrada caía a la
     * cuenta de emergencia —ir por la pista a un punto que deja cuatrocientos
     * metros delante— y la raya remontaba la pista, volvía a bajar trescientos
     * metros y la remontaba otra vez para el back-taxi. Lo que dice que un
     * nudo es del eje es que está en la pista dibujada.
     */
    const delEje = (i: number) =>
      (this.grafo.desde[i] ?? []).some((k) => this.grafo.tramos[k]!.pista);
    const bocas = this.grafo.nudos.filter(
      (nudo, i) =>
        this.enLaPista(nudo) &&
        delEje(i) &&
        Math.hypot(nudo[0] - desde[0], nudo[1] - desde[1]) <= HASTA_EL_EJE &&
        (this.grafo.desde[i] ?? []).some((k) => !this.grafo.tramos[k]!.pista),
    );
    const rutas = rodajesDesde(this.grafo, desde, bocas, HASTA_EL_EJE, undefined, {
      desdeFuera: true,
    });
    for (const [k, nudo] of bocas.entries()) {
      const ruta = rutas[k] ?? null;
      if (!ruta || ruta.puntos.length < 2) continue;
      // Por las calles y nada más: una boca a la que se llega rodando por la
      // pista no es una boca, es otra entrada más allá.
      if (ruta.coste > ruta.largo + 1) continue;
      const n = ruta.puntos.length;
      const a = ruta.puntos[Math.max(0, n - 4)]!;
      const b = ruta.puntos[n - 1]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      // Hacia delante en el fichero es (fx, −fz): la y es la z cambiada.
      const coseno = l < 1 ? 0 : ((b[0] - a[0]) * fx - (b[1] - a[1]) * fz) / l;
      const { along } = enEjesDePista(
        nudo[0],
        -nudo[1],
        this.pista.x,
        this.pista.z,
        this.pista.heading,
      );
      // La que queda al soltar frenos, alineado: la misma cuenta que dirá la torre.
      const pista = this.pistaDesdeLaBoca(along, ruta.puntos);
      const alSoltarFrenos = pista.alSoltarFrenos;
      const porLaPista = this.dondeSeDaLaVuelta(along, false, alSoltarFrenos) !== null;
      // Llega mirando a la cabecera: lo contrario de lo que pide `bien` sin remontar.
      const remontaPorLaBoca =
        !porLaPista &&
        coseno <= -0.2 &&
        this.dondeSeDaLaVuelta(along, true, alSoltarFrenos) !== null;
      const haciaAtras = porLaPista || remontaPorLaBoca;
      const bien = haciaAtras ? coseno < 0.2 : coseno > -0.2;
      if (
        !mejor ||
        (bien && !mejor.bien) ||
        (bien === mejor.bien &&
          remontaPorLaBoca !== mejor.remontaPorLaBoca &&
          !remontaPorLaBoca) ||
        (bien === mejor.bien &&
          remontaPorLaBoca === mejor.remontaPorLaBoca &&
          ruta.largo < mejor.ruta.largo)
      )
        mejor = { nudo, ruta, deFrente: coseno > 0.5, bien, remontaPorLaBoca, pista };
    }
    return mejor
      ? {
          nudo: mejor.nudo,
          ruta: mejor.ruta,
          deFrente: mejor.deFrente,
          remontaPorLaBoca: mejor.remontaPorLaBoca,
          pista: mejor.pista,
        }
      : null;
  }

  /**
   * El primer nudo de rodaje que queda **por delante** en la pista.
   *
   * Se mira solo entre los que están cerca del eje —treinta y cinco metros de
   * media anchura de pista más un margen— y por delante en el sentido de la
   * carrera. De esos, el más cercano: la primera salida, que es exactamente lo
   * que se hace en un aeropuerto de verdad y lo que deja la raya delante de
   * los ojos.
   *
   * Si no hay ninguna por delante —se ha aterrizado muy largo, o fuera de la
   * pista— devuelve `null` y la ruta sale del sitio donde esté el avión, que es
   * lo que hacía antes.
   *
   * Con `soloHaciaDelante`, solo las que salen hacia delante; sin él, todas,
   * también la raqueta del final y la rápida tomada al revés. En qué orden se
   * pregunta lo decide `rutaDeVuelta`.
   */
  private salidaPorDelanteQue(
    soloHaciaDelante: boolean,
    /** A dónde se va de verdad; sin ella, al puesto de salida. */
    meta?: Punto,
    /**
     * Y si se busca aunque parezca que ya se está saliendo por una calle. Ver
     * «la calle que cruza pista» en `rutaDeVuelta`.
     */
    aunqueSalga = false,
  ): Punto | null {
    const x = this.ultimaPos[0];
    const z = -this.ultimaPos[1];
    const aqui = enEjesDePista(
      x,
      z,
      this.pista.x,
      this.pista.z,
      this.pista.heading,
    );
    // Fuera de la pista no hay «por delante» que valga.
    if (Math.abs(aqui.across) > this.pista.width) return null;
    // Ni girando ya hacia una calle: quien está saliendo, sale. Ver
    // `rodandoPorLaPista`.
    if (!aunqueSalga && !this.rodandoPorLaPista()) return null;

    /*
     * **Y «por delante» es hacia donde mira el morro, no hacia donde mira la
     * pista en uso.**
     *
     * `this.pista` es la del viento, la que dice la torre, y para salir y
     * para entrar en final es la buena. Pero después de tocar tierra la
     * pregunta es otra —¿qué salida me queda delante?— y la contesta el
     * avión, no el parte. Se medía todo con el rumbo de la pista en uso, así
     * que quien aterrizaba por la otra punta —se puede: con el viento en
     * calma, o con permiso de la torre— tenía la salida elegida **a la
     * espalda**. En Fuerteventura, con la 01 en uso y la toma por la 19, la
     * raya nacía detrás del avión y se iba hacia la punta norte; el coche del
     * sígame esperaba en una boca que ya se había dejado atrás, y el
     * señalero en el puesto al que llevaba esa raya. Contado jugando: «no veo
     * ni coche ni línea ni señor esperando». Ver `aterrizar-por-la-otra.test.ts`.
     *
     * El sentido de la carrera sale del rumbo del avión respecto al eje, que
     * al tocar es la trayectoria y parado es el morro: las dos cosas que
     * decide quien pilota.
     */
    const sentido =
      Math.cos(this.ultimoRumbo - (this.pista.heading * Math.PI) / 180) >= 0
        ? 1
        : -1;
    const rumboDeLaCarrera =
      sentido > 0 ? this.pista.heading : (this.pista.heading + 180) % 360;

    let mejor: Punto | null = null;
    let cerca = Infinity;
    for (const nudo of this.grafo.nudos) {
      const { along, across } = enEjesDePista(
        nudo[0],
        -nudo[1],
        this.pista.x,
        this.pista.z,
        this.pista.heading,
      );
      /*
       * **Dentro del asfalto, no «cerca» del asfalto.**
       *
       * El margen era ancho de pista × 1,6, o sea setenta y dos metros del
       * eje. En Tenerife Norte, E4 tiene un codo **a sesenta y dos metros del
       * eje** y otro nudo en la boca de verdad, sobre el eje, doscientos
       * metros más adelante. Ganaba el codo, porque estaba antes — y ese codo
       * no está en la pista: está en la hierba. Toda la ruta salía de ahí.
       */
      if (Math.abs(across) > this.pista.width / 2) continue;
      /*
       * **Y tiene que haber una calle colgando.**
       *
       * Un nudo en mitad de la pista del que solo sale más pista no es una
       * salida: es un punto del eje. Sin esta condición, «la primera salida
       * por delante» podía ser un trozo de la propia pista.
       */
      const i = this.grafo.nudos.indexOf(nudo);
      const calles = (this.grafo.desde[i] ?? [])
        .map((t) => this.grafo.tramos[t]!)
        .filter((t) => !t.pista);
      if (!calles.length) continue;
      /*
       * **Y que salga hacia donde se va**, no hacia atrás. Ver
       * `GIRO_MAXIMO_DE_UNA_SALIDA`.
       */
      if (
        soloHaciaDelante &&
        !calles.some((t) => {
          const d = haciaDondeSale(t, nudo);
          return d !== null && saleHaciaDelante(d, rumboDeLaCarrera);
        })
      )
        continue;
      const adelante = (along - aqui.along) * sentido;
      /*
       * **Y por delante de verdad, con sitio para girar.**
       *
       * Eran sesenta metros, que es lo que ocupa la boca de una salida en un
       * aeropuerto grande. En un campo de novecientos metros con una sola
       * salida, eso la descartaba justo cuando el avión estaba parado a
       * cincuenta metros de ella, y entonces la ruta a casa se trazaba desde
       * donde fuera: naciendo por detrás del avión, o sea fuera de la pantalla.
       * Veinticinco metros son de sobra para girar a paso de rodaje.
       */
      if (adelante < HUECO_PARA_GIRAR) continue;
      /*
       * **Y a la que se llega frenando como se frena**, no a la que se tiene
       * delante: a cuarenta metros por segundo una boca a cien metros no es
       * una salida, es una que se va a pasar. Ver `FRENADA_PARA_SALIR`.
       */
      /*
       * **Y frenando hasta la velocidad de esa salida**, no hasta paso de
       * calle: a una rápida se llega a la suya. Se mira la calle más derecha
       * de las que salen de este nudo hacia delante.
       */
      let aLaSalida = 0;
      for (const t of calles) {
        const d = haciaDondeSale(t, nudo);
        if (d && saleHaciaDelante(d, rumboDeLaCarrera))
          aLaSalida = Math.max(aLaSalida, this.velocidadParaSalirPor(d));
      }
      if (!aLaSalida) aLaSalida = this.enTierra.viraje;
      const v = this.ultimaVelocidad;
      const paraFrenar =
        Math.max(0, v * v - aLaSalida * aLaSalida) / (2 * FRENADA_PARA_SALIR);
      if (adelante < HUECO_PARA_GIRAR + paraFrenar) continue;
      /*
       * **Y la primera de esas, no la que deja más cerca de casa.**
       *
       * Aquí se cogía la que dejaba más corto el viaje entero —la pista que
       * queda hasta la boca más la calle hasta el puesto—, con un argumento
       * que sonaba a oficio: «rodar doscientos metros más de pista para
       * ahorrar un kilómetro de calle es lo que hace cualquiera que conozca el
       * campo». Y se pagaba en la moneda equivocada: un metro de pista valía
       * uno de calle, así que en Los Rodeos se rodaba un kilómetro por la pista
       * a paso de calle hasta la salida que caía frente a la plataforma, con la
       * paralela al lado. Eso es usar la pista de calle, que es justo lo que
       * no se hace: la pista se deja libre en cuanto se puede, por la primera
       * salida útil, y lo que quede se rueda por la paralela. «Es un
       * despropósito meter un avión en la pista principal cuando tiene una
       * paralela para eso.»
       */
      const casa = meta ?? this.puestoDeSalida()?.xy;
      const hasta = casa
        ? rodajeEntre(this.grafo, nudo, casa, 600, this.ocupadosAhora(false), {
            desdeLaCalle: true,
          })
        : null;
      /*
       * **Y una salida que no lleva a ningún puesto no es una salida.** Un
       * trozo de calle suelto —los hay en los datos, cosidos a la pista y a
       * nada más— costaba solo lo que queda de pista hasta él, o sea menos
       * que cualquier salida de verdad, y ganaba. La ruta de vuelta se caía
       * entonces a la directa desde el avión, que es justo lo que esto evita.
       */
      if (casa && !hasta) continue;
      /*
       * **Y una raqueta no es una salida hacia delante.** Hay nudos en la pista
       * con un trozo de calle que sale hacia donde se va —la raqueta del final,
       * un apartadero— y desde los que el camino a casa **vuelve por la
       * pista**. Pasaban por salidas hacia delante y ganaban a la de verdad,
       * que salía algo cruzada: la raya iba hasta el fondo, daba media vuelta
       * y deshacía cuatrocientos metros de pista hasta la calle que se había
       * pasado. Medido en La Palma, en Guaraní y en La Gomera. Volver por la
       * pista se hace —es el «backtrack» de los campos de una sola calle—,
       * pero solo cuando no hay otra: queda para la pasada de «todas».
       */
      if (soloHaciaDelante && hasta && this.vuelvePorLaPista(hasta, along, sentido))
        continue;
      /*
       * **Ni una salida rápida tomada al revés.** Las de Los Rodeos salen de
       * la pista en diagonal hacia la 30; aterrizando por la 12, la boca mira
       * hacia delante los primeros metros y enseguida vuelve hacia atrás en
       * un codo de ciento cincuenta grados. Eso es entrar en una salida por su
       * punta de salida, y solo se hace si no hay otra: queda para la pasada
       * de «todas», como la raqueta. Se mira hacia dónde va la calle pasada su
       * boca, entre los cuarenta metros y el final de la salida.
       *
       * **Y el final de la salida es donde deja la pista**, no doscientos
       * cincuenta metros de camino. Contando por metros se metía en la cuenta
       * la paralela, y la paralela va hacia casa, que muchas veces queda
       * detrás: en Lanzarote, aterrizando por la 21, la salida recta de media
       * pista contaba como tomada al revés porque a la paralela se gira
       * hacia atrás, y el avión rodaba mil doscientos metros de pista hasta
       * la R5 para volver después por la paralela.
       */
      if (soloHaciaDelante && hasta) {
        const boca = hastaLosMetros(hasta.puntos, PRIMER_TRAMO_DE_CALLE);
        const tramo = this.hastaDejarLaPista(hastaLosMetros(hasta.puntos, BOCA_DE_LA_SALIDA));
        const a = boca[boca.length - 1]!;
        const b = tramo[tramo.length - 1]!;
        const d: [number, number] = [b[0] - a[0], b[1] - a[1]];
        const l = Math.hypot(d[0], d[1]);
        if (l > PRIMER_TRAMO_DE_CALLE && !saleHaciaDelante([d[0] / l, d[1] / l], rumboDeLaCarrera))
          continue;
      }
      /*
       * Y una salida por la que se va a pasar junto a un avión parado —el
       * que espera en su doble raya para entrar en la pista, casi siempre en
       * esa misma calle— cuesta como si fuera larga: se coge otra si la hay.
       */
      /*
       * Y en la pasada de «todas», la que vuelve por la pista cuesta más que
       * una ocupada: pasar junto a un avión parado se hace rodeándolo, y
       * volver por la pista es tenerla ocupada el doble. En El Hierro, con
       * el tráfico aparcado en la plataforma, se elegía la raqueta del final
       * —medio kilómetro más allá— y se volvía por la pista hasta la calle
       * que se había dejado atrás.
       */
      const vuelve =
        !soloHaciaDelante && hasta && this.vuelvePorLaPista(hasta, along, sentido);
      /*
       * **Y la primera útil es la que deja la pista hacia casa**, no la
       * primera que hay.
       *
       * En Gando, tomando por la 03L, la primera boca por delante es una
       * calle que sale hacia el este, hacia la 03R, y la plataforma está al
       * oeste. Desde ahí no hay manera de volver sin pisar pista: la raya
       * rodaba ciento cuarenta y cinco metros **por la 03R**, subía por la
       * paralela del este, cruzaba las dos pistas por sus puntas norte y
       * bajaba por la del oeste: 4,5 km de raya para un puesto al que,
       * saliendo hacia el oeste, hay uno. Y al cruzar la punta de la 03L la
       * fase volvía a «abandonando» con otro avión ya alineado en ella, que
       * la torre había autorizado porque la pista estaba libre cuando se le
       * dio. Medido con el banco del vuelo entero Fuerteventura–Gran Canaria:
       * «dos encima de la pista» ciento cincuenta y seis muestras, a 3.092 m
       * del umbral.
       *
       * Ningún piloto deja la pista hacia el lado contrario de su plataforma
       * si puede dejarla hacia ella: cruzar una pista en uso pide una
       * autorización expresa de la torre, y la otra pista de un campo con dos
       * no es una calle. Se rueda un poco más por la pista que se acaba de
       * usar —que es lo normal— y se sale por la primera que lleva a casa
       * sin pisar otra.
       */
      const cruza = hasta !== null && this.vuelveAPisarUnaPista(hasta);
      const coste =
        adelante +
        (hasta?.ocupada ? SALIDA_OCUPADA : 0) +
        (vuelve ? VOLVER_POR_LA_PISTA : 0) +
        (cruza ? CRUZAR_UNA_PISTA : 0);
      if (coste < cerca) {
        cerca = coste;
        mejor = nudo;
      }
    }
    return mejor;
  }

  /** Si el avión está sobre el asfalto de la pista en uso, de punta a punta. */
  private encimaDeLaPista(): boolean {
    const { x, z, heading, width, length } = this.pista;
    const aqui = enEjesDePista(this.ultimaPos[0], -this.ultimaPos[1], x, z, heading);
    return Math.abs(aqui.across) <= width / 2 && Math.abs(aqui.along) <= length / 2;
  }

  /**
   * Si una ruta que sale de la pista en uso **vuelve a pisar una pista**
   * —esta misma o la otra de un campo con dos— después de haberla dejado:
   * cruzarla o rodar por ella. Ver `CRUZAR_UNA_PISTA`.
   *
   * «Dejada» es a `FUERA_DE_LA_PISTA` del borde, donde se pinta la doble
   * raya: una salida rápida va casi pegada al borde sus primeros metros y no
   * puede contar como volver a ella. Y se mira cada pocos metros y no en los
   * vértices, porque una calle que cruza una pista de cuarenta y cinco metros
   * puede no tener ninguno encima del asfalto.
   */
  private vuelveAPisarUnaPista(ruta: Ruta): boolean {
    const enPista = this.grafo.enPista;
    if (!enPista) return false;
    const { x, z, heading, width } = this.pista;
    const fuera = width / 2 + FUERA_DE_LA_PISTA;
    let dejada = false;
    for (let i = 1; i < ruta.puntos.length; i++) {
      const a = ruta.puntos[i - 1]!;
      const b = ruta.puntos[i]!;
      const n = Math.max(
        1,
        Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / CADA_CUANTO_SE_MIRA_LA_PISTA),
      );
      for (let k = 0; k <= n; k++) {
        const q: Punto = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
        if (dejada) {
          if (enPista(q)) return true;
        } else if (
          Math.abs(enEjesDePista(q[0], -q[1], x, z, heading).across) >= fuera
        )
          dejada = true;
      }
    }
    return false;
  }

  /**
   * Una ruta hasta su primer punto bien fuera de la pista en uso —a
   * `FUERA_DE_LA_PISTA` del borde, donde se pinta la doble raya—, ese
   * incluido; entera si no sale.
   */
  private hastaDejarLaPista(puntos: readonly Punto[]): Punto[] {
    const fuera = this.pista.width / 2 + FUERA_DE_LA_PISTA;
    const o: Punto[] = [];
    for (const p of puntos) {
      o.push(p);
      const { across } = enEjesDePista(p[0], -p[1], this.pista.x, this.pista.z, this.pista.heading);
      if (Math.abs(across) >= fuera) break;
    }
    return o;
  }

  /**
   * Si una ruta que sale de la pista en `along` vuelve a rodar por la pista
   * hacia atrás: algún punto suyo sobre el asfalto, más de un ancho de pista
   * por detrás de la boca en el sentido de la carrera.
   */
  private vuelvePorLaPista(ruta: Ruta, along: number, sentido: number): boolean {
    const { x, z, heading, width } = this.pista;
    return ruta.puntos.some((q) => {
      const e = enEjesDePista(q[0], -q[1], x, z, heading);
      return (
        Math.abs(e.across) < width / 2 && (e.along - along) * sentido < -width
      );
    });
  }

  /**
   * **Volver por la pista**: la ruta de vuelta cuando ya no queda ninguna
   * salida por delante, que en un campo de una sola calle es casi siempre.
   *
   * Es el «backtrack» de la radio, y en Ayolas y en Pilar es la manera de
   * operar: Ayolas tiene su única calle en la punta sur, al lado del umbral
   * 02, así que quien aterriza por la 02 la deja atrás antes de tocar; Pilar
   * la tiene a 390 m del umbral 02 y el turbohélice se para más lejos. Se
   * sigue por el eje, se da media vuelta **en la pista**, se vuelve por ella
   * hasta la calle y de ahí al puesto.
   *
   * Antes de esto la ruta se trazaba desde el avión por el camino más corto,
   * que empieza **detrás** del morro: la raya nacía a la espalda y fuera de la
   * pantalla —el banco de llegadas lo midió, cero de cinco fotogramas con la
   * raya a la vista en Ayolas—, y quien daba la vuelta a su aire la daba
   * ancha: en la pista de dieciocho metros de Pilar, el banco del vuelo entero
   * se salió al pasto, volvió a la pista y se llevó por delante el coche del
   * sígame.
   *
   * **La media vuelta, con las ruedas en el asfalto.** Un semicírculo hacia el
   * lado contrario de la plataforma —así la vuelta llega a la calle cruzando
   * la pista, no dándose otra media vuelta—, con el radio de giro de este
   * avión o el de la raya de un avión chico, lo que sea más, y nunca más
   * ancho que media pista menos dos metros de borde. Si ni así cabe, no se
   * dibuja y queda lo de antes. Va marcada como geometría exacta, igual que
   * la del back-taxi: ver `alisarRuta`.
   *
   * **Dónde se da.** Donde se pueda frenar hasta el paso de una media vuelta
   * con una frenada de rodaje tranquila, más el hueco para girar: parado,
   * veinticinco metros y el radio; a quince metros por segundo, unos ciento
   * cuarenta; recién tocado, al final de la pista. Y nunca más allá. La ruta
   * se traza al tocar y se rehace una vez al abandonar —ver `trazadaAlTocar`—,
   * así que es la segunda la que manda; la primera solo tiene que no quedarse
   * por detrás del avión mientras frena, que es lo que pasaba con un tope de
   * ciento cincuenta metros: el avión se pasaba la media vuelta y la raya lo
   * mandaba a volver antes de tiempo.
   */
  private vueltaPorLaPista(meta: Punto): Ruta | null {
    const { x: cx, z: cz, heading, width } = this.pista;
    const aqui = enEjesDePista(
      this.ultimaPos[0],
      -this.ultimaPos[1],
      cx,
      cz,
      heading,
    );
    if (Math.abs(aqui.across) > width / 2) return null;
    if (!this.rodandoPorLaPista()) return null;
    const radioDelAvion = radioDeGiro(this.avion);
    const radio = Math.min(
      Math.max(radioDelAvion, RADIO_CURVA / 2),
      (width / 2 - BORDE_DE_LA_VUELTA) / 2,
    );
    if (radio < radioDelAvion) return null;

    // Hacia dónde rueda el avión, a lo largo del eje. Ver `salidaPorDelanteQue`.
    const sentido =
      Math.cos(this.ultimoRumbo - (heading * Math.PI) / 180) >= 0 ? 1 : -1;
    const va = aqui.along * sentido;
    const tope = this.largoDePista / 2 - radio - FIN_PARA_LA_VUELTA;
    const frenar =
      (this.ultimaVelocidad * this.ultimaVelocidad) / (2 * FRENADA_DE_RODAJE);
    const adelante = HUECO_PARA_GIRAR + radio + frenar;
    const giro = Math.min(va + adelante, tope);
    if (giro < va) return null;

    /*
     * La salida: **la primera por detrás del giro**, que es la que deja antes
     * la pista libre. Se cogía la que dejaba más corto el camino a casa, y eso
     * podía ser remontar la pista pasando de largo otras bocas para ahorrarse
     * calle. Ver «la primera de esas» en `salidaPorDelanteQue`.
     */
    let salida: Punto | null = null;
    let hasta: Ruta | null = null;
    let mejor = Infinity;
    this.grafo.nudos.forEach((nudo, i) => {
      const e = enEjesDePista(nudo[0], -nudo[1], cx, cz, heading);
      if (Math.abs(e.across) > width / 2) return;
      const calles = (this.grafo.desde[i] ?? []).filter(
        (t) => !this.grafo.tramos[t]!.pista,
      );
      if (!calles.length) return;
      const atras = giro - e.along * sentido;
      if (atras < HUECO_PARA_GIRAR) return;
      const ruta = rodajeEntre(this.grafo, nudo, meta, 600, this.ocupadosAhora(false), {
        desdeLaCalle: true,
      });
      if (!ruta) return;
      const coste = atras + (ruta.ocupada ? SALIDA_OCUPADA : 0);
      if (coste < mejor) {
        mejor = coste;
        salida = nudo;
        hasta = ruta;
      }
    });
    if (!salida || !hasta) return null;
    const boca: Punto = salida;
    const desdeLaBoca: Ruta = hasta;

    /*
     * Hacia el lado contrario de la plataforma: lo dice el puesto, que está en
     * ella. Y en coordenadas de la pista —a lo largo y de través, como las da
     * `enEjesDePista`— pasadas a las del fichero.
     */
    const casa = enEjesDePista(meta[0], -meta[1], cx, cz, heading);
    const lado = casa.across >= 0 ? -1 : 1;
    const [fx, fz] = delante(heading);
    const [tx, tz] = traves(heading);
    const enLaPista = (along: number, across: number): Punto => [
      cx + fx * along + tx * across,
      -(cz + fz * along + tz * across),
    ];
    const bocaEnEjes = enEjesDePista(boca[0], -boca[1], cx, cz, heading);

    const puntos: Punto[] = [this.ultimaPos, enLaPista(aqui.along, 0)];
    const exactaDesde = puntos.length;
    for (let g = -90; g <= 90; g += 15) {
      const f = (g * Math.PI) / 180;
      puntos.push(
        enLaPista(
          sentido * (giro + radio * Math.cos(f)),
          lado * radio * (1 + Math.sin(f)),
        ),
      );
    }
    const exactaHasta = puntos.length - 1;
    puntos.push(enLaPista(bocaEnEjes.along, 2 * lado * radio), boca);
    puntos.push(...desdeLaBoca.puntos);

    let largo = 0;
    for (let i = 1; i < puntos.length; i++) {
      largo += Math.hypot(
        puntos[i]![0] - puntos[i - 1]![0],
        puntos[i]![1] - puntos[i - 1]![1],
      );
    }
    return {
      ...desdeLaBoca,
      tramos: [{ ref: null, puntos: puntos.slice(0, exactaHasta + 3) }, ...desdeLaBoca.tramos],
      puntos,
      largo,
      coste: largo,
      exactaDesde,
      exactaHasta,
    };
  }

  /**
   * El tramo que va del avión a la salida, **por la pista y a mano**.
   *
   * Es la misma decisión que ya se tomó para entrar en pista, y por el mismo
   * motivo. Este trozo se pedía al buscador de caminos, y el buscador engancha
   * por el nudo más cercano: recién aterrizado, en la zona de toma, el nudo
   * más cercano es **el extremo de atrás de la pista**, sesenta metros a la
   * espalda. Desde ahí, ir por la pista hasta la salida cuesta seis veces su
   * longitud —la penalización que mantiene a los aviones fuera del asfalto— y
   * el buscador prefería dar la vuelta por la calle paralela.
   *
   * Resultado medido: con el avión parado a doscientos cincuenta metros del
   * umbral, la raya empezaba **doscientos ochenta y seis metros por detrás** y
   * se iba por E5 y por R. Ni un punto de la ruta por delante del morro, en
   * ningún fotograma. Eso es «no me señala el camino, entré por E4 porque
   * sabía dónde estaba».
   *
   * En la pista no hay que buscar camino: la pista **es** el camino. Se va
   * recto por el eje hasta la salida, que es lo que hace cualquiera.
   */
  private porLaPistaHasta(salida: Punto): Ruta {
    const x = this.ultimaPos[0];
    const z = -this.ultimaPos[1];
    const { along } = enEjesDePista(
      x,
      z,
      this.pista.x,
      this.pista.z,
      this.pista.heading,
    );
    const enElEje = puntoDePista(this.pista, -along);
    /*
     * **Y por el eje hasta estar a la altura de la salida, no en diagonal.**
     *
     * Faltaba este punto. Se iba de la proyección del avión sobre el eje
     * directamente a la boca de la salida, y eso son quinientos metros de
     * diagonal: la raya salía del eje poco a poco y acababa pegada al borde
     * del asfalto. «Línea de guía verde hacia E4 que se va hacia fuera de
     * pista» — era exactamente eso, y era mío de anoche.
     *
     * Un avión que acaba de aterrizar rueda **por el eje** hasta la salida y
     * gira allí. Así que el camino son tres tramos: hasta el eje, por el eje,
     * y el giro a la calle.
     */
    const salidaEnEjes = enEjesDePista(
      salida[0],
      -salida[1],
      this.pista.x,
      this.pista.z,
      this.pista.heading,
    );
    const frenteALaSalida = puntoDePista(this.pista, -salidaEnEjes.along);
    // De mundo a fichero: el norte del fichero es la Z negativa del mundo.
    const puntos: Punto[] = [
      this.ultimaPos,
      [enElEje[0], -enElEje[1]],
      [frenteALaSalida[0], -frenteALaSalida[1]],
      salida,
    ];
    let largo = 0;
    for (let i = 1; i < puntos.length; i++) {
      largo += Math.hypot(
        puntos[i]![0] - puntos[i - 1]![0],
        puntos[i]![1] - puntos[i - 1]![1],
      );
    }
    return {
      tramos: [{ ref: null, puntos }],
      puntos,
      largo,
      // Trazada a mano: lo que mide es lo que cuesta.
      coste: largo,
      letras: [],
      // Trazada a mano sobre la pista: no hay puntas que enganchar al grafo.
      enganche: 0,
    };
  }

  /**
   * **Si el avión rueda a lo largo de la pista**, y no cruzado: con el morro a
   * menos de cuarenta y cinco grados del eje, en un sentido o en el otro.
   *
   * Quien ya está girando hacia una calle no tiene «salida por delante» ni
   * vuelta que dar: está saliendo. Preguntándoselo igual, con el morro de
   * lado, el sentido de la carrera salía a cara o cruz y la raya nueva podía
   * mandarle a remontar la pista hasta una boca que ya había dejado atrás.
   */
  private rodandoPorLaPista(): boolean {
    const alEje = Math.cos(this.ultimoRumbo - (this.pista.heading * Math.PI) / 180);
    if (Math.abs(alEje) < Math.SQRT1_2) return false;
    /*
     * **Y rodando por la pista, no por la boca de una salida.** Las salidas
     * rápidas se separan del eje en un ángulo de quince grados y tardan cien
     * metros en dejar el asfalto de la pista: con el morro casi alineado, el
     * avión ya va por su calle. En Gran Canaria, recalculando ahí, la raya lo
     * devolvía al eje para mandarlo a la salida siguiente. Lo que manda es
     * por qué camino va: el más cercano de todos.
     */
    let pista = Infinity;
    let calle = Infinity;
    for (const t of this.grafo.tramos) {
      const d = aLaPolilinea(this.ultimaPos, t.puntos as Punto[]);
      if (t.pista) pista = Math.min(pista, d);
      else calle = Math.min(calle, d);
    }
    return pista <= calle;
  }

  /** El largo de la pista, medido entre umbrales. */
  private get largoDePista(): number {
    const p = this.aero.runways[0];
    const u = p
      ? Object.values(p.thresholds).flatMap((t) =>
          t?.xy ? [t.xy as Punto] : [],
        )
      : [];
    const [a, b] = u;
    if (!a || !b) return 2000;
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  }

  /**
   * En qué metro de la pista toca dar la media vuelta, o `null` si no hay
   * back-taxi. Se mide a lo largo del eje desde el centro, como `alLargoDePista`.
   *
   * Lo pone `entradaEnPista` al trazar la ruta y lo lee `situacion` para
   * decirle a la máquina de fases que lo que está haciendo el avión no es
   * alinearse. Ver `Situacion.backTaxi`.
   */
  private giroDelBackTaxi: number | null = null;

  /** Lo remontado desde que se pisó la pista. Ver `situacion` y `flight/lo-remontado.ts`. */
  private readonly loRemontado = new LoRemontado();

  /** Dónde toca girar en el back-taxi, para los bancos. Ver `sondas.ts`. */
  get dondeSeGira(): number | null {
    return this.giroDelBackTaxi;
  }

  /** Si el back-taxi de ahora llega hasta el final de la pista. */
  private remonteHastaElFinal = false;

  /**
   * **Por dónde empieza este despegue**, para contarlo antes de entrar: desde
   * la cabecera, desde una intersección o remontando —hasta el final o un
   * trozo—. Lo pone `entradaEnPista` con el verde, y lo lee el juego para que
   * la instructora y la radio digan lo que corresponde. Ver
   * `contarPorDondeSeSale` en `game.ts` y `remontaHastaLaCabecera`.
   */
  get comoSeSale(): ComoSeSale | null {
    return this.laSalidaDeHoy;
  }

  /**
   * **Y por dónde se saldrá, preguntado antes de la verde**: lo mismo que
   * pondrá `entradaEnPista` al dibujar la raya que entra en la pista, contado
   * desde donde está el avión y sin tocar la raya de ahora ni el back-taxi.
   *
   * Hace falta porque `comoSeSale` solo existe desde la verde, y la torre
   * pregunta por la intersección antes, en la roja, en cuanto calla la
   * frecuencia —ver `contarPorDondeSeSale` en `game.ts`—. Preguntando a
   * `comoSeSale` en la roja la respuesta era siempre «nada», el aviso se
   * apagaba al preguntar y la oferta acababa saliendo con la verde:
   * dieciocho segundos de radio justo delante de la carrera, en los tres
   * vuelos de Los Rodeos con el JAZ 90 en Taguató medidos en H29i, con hasta
   * cuatro minutos callados en la roja. Lo dijo la sonda del banco (H29j): la
   * rama de la roja saltaba a los 256 s, con la salida sin saber.
   *
   * En la roja el avión está parado en el punto de espera y la calle que lo
   * trajo es la que leerá la verde, así que la cuenta da lo que dará la
   * verde. Ver `por-donde-se-sale-en-la-roja.test.ts`.
   */
  comoSeSaldraDesdeAqui(): ComoSeSale | null {
    return this.comoSeSaldraDesde(this.ultimaPos);
  }

  /**
   * **Y lo mismo rodando, contado desde el punto de espera al que se va**, y
   * no desde donde está el avión: la torre pregunta por la intersección
   * antes de llegar (H29m). `null` si la raya no va a un punto de espera.
   *
   * Con la roja sola no bastaba. Con la pista libre la verde llega a los
   * cuatro segundos de pararse —lo que tarda la torre en mirarte, ver
   * `TORRE_TARDA` en `flight/vuelo.ts`—, y en ese rato la boca está con la
   * roja y su «hold short»: en Los Rodeos con el JAZ 90 en Taguató la oferta
   * y la TORA salían otra vez detrás del «cleared for take-off». Rodando hay
   * tiempo, y la calle por la que se llega a la espera es la última de la
   * raya, la misma que leerá la verde. Ver `contarPorDondeSeSale` en
   * `game.ts`.
   */
  comoSeSaldraDesdeLaEspera(): ComoSeSale | null {
    if (!this.vaAlPuntoDeEspera) return null;
    const espera = this.ruta?.puntos.at(-1);
    return espera ? this.comoSeSaldraDesde(espera) : null;
  }

  /** Si la raya de ahora lleva a un punto de espera. Ver `comoSeSaldraDesdeLaEspera`. */
  get vaAlPuntoDeEspera(): boolean {
    return this.destino === "espera" && (this.ruta?.puntos.length ?? 0) > 1;
  }

  /** Ver `comoSeSaldraDesdeAqui` y `comoSeSaldraDesdeLaEspera`. */
  private comoSeSaldraDesde(desde: Punto): ComoSeSale | null {
    if (this.laSalidaDeHoy) return this.laSalidaDeHoy;
    const alEje = this.alEjeDesde(desde);
    if (!alEje) return null;
    // `backTaxiDesde` deja puesto su giro: se pregunta y se deja como estaba.
    const giro = this.giroDelBackTaxi;
    const hastaElFinal = this.remonteHastaElFinal;
    const calle = this.ruta?.letras.at(-1) ?? null;
    const vuelta = this.backTaxiDesde(
      alEje.along,
      alEje.llegaDeFrente,
      alEje.remontaPorLaBoca,
      alEje.pista.alSoltarFrenos,
    );
    const sale = this.comoSeSaleDesde(alEje.along, vuelta !== null, calle, alEje.pista);
    this.giroDelBackTaxi = giro;
    this.remonteHastaElFinal = hastaElFinal;
    return sale;
  }

  /** Ver `comoSeSale`. */
  private laSalidaDeHoy: ComoSeSale | null = null;

  /**
   * De dónde sale el despegue entrando a `along` metros del centro de la
   * pista. Una entrada a menos de `EN_LA_CABECERA` del principio de la pista
   * es la de la cabecera: da la pista entera, o casi, y no es una
   * intersección.
   */
  private comoSeSaleDesde(
    along: number,
    remonta: boolean,
    calle: string | null,
    /** La TORA desde ahí y la alineación: la misma cuenta que decide. Ver `pistaDesdeLaBoca`. */
    pista: PistaDesdeLaBoca,
  ): ComoSeSale {
    const mitad = this.largoDePista / 2;
    const giro = this.giroDelBackTaxi;
    const dia = this.diaDeHoy();
    const comun = {
      calle,
      desdeLaEntrada: pista.tora,
      alinearse: pista.alinearse,
      entera: this.largoDePista,
      necesitaHoy: pistaNecesariaHoy(this.avion, dia),
      porQue: porQueHoyMasPista(this.avion, dia),
    };
    if (remonta && giro !== null)
      return {
        ...comun,
        desde: "remonte",
        hastaElFinal: this.remonteHastaElFinal,
        porDelante: mitad - giro,
      };
    return {
      ...comun,
      desde: along + mitad > EN_LA_CABECERA ? "interseccion" : "cabecera",
      hastaElFinal: false,
      porDelante: pista.alSoltarFrenos,
    };
  }

  /**
   * La puerta asignada **en firme** a esta llegada, si ya la hay.
   *
   * Existe para poder comprobar desde fuera **que no cambia**, que es la regla
   * que se rompía. Y es la firme y no la provisional a propósito: la
   * provisional se elige con el avión todavía en el aire y se sustituye una
   * vez, a posta, al dejar la pista. Lo que no puede cambiar es la de después.
   * Ver `puestoDeLlegada` y `puestoEnFirme`.
   */
  get puertaAsignada(): Punto | null {
    return this.puerta.enFirme?.xy ?? null;
  }

  /** A dónde va ahora mismo. Sirve para no recalcular la misma ruta cada fase. */
  private destino: "espera" | "puesto" | "pista" | null = null;

  /**
   * La puerta de esta llegada. Una llegada, una puerta.
   *
   * La regla vive en su propio módulo porque **así se puede probar sin
   * volar**: ver `puerta-asignada.ts`, que cuenta lo que pasaba y por qué el
   * banco no bastaba para comprobarlo.
   */
  private readonly puerta = new PuertaAsignada<{
    ref: string | null;
    xy: Punto;
  }>();

  /**
   * La fase del fotograma anterior, para distinguir **entrar** en una fase de
   * **estar** en ella.
   *
   * Sin esto, el «al dejar la pista se vuelve a trazar» de abajo se ejecutaba
   * los cientos de fotogramas que dura abandonar la pista, no una vez.
   */
  private faseAnterior: Fase | null = null;
  /**
   * Si la ruta de vuelta todavía es la que se trazó al tocar, con el avión
   * en el aire. Es la única que se rehace al dejar la pista; ver
   * `alCambiarDeFase`.
   */
  private trazadaAlTocar = false;
  /** Segundos desde el último trazado. Ver `rehacerSiHaceFalta`. */
  private desdeElUltimoTrazado = 0;

  private ultimaPos: Punto = [0, 0];
  /**
   * Hacia dónde miraba el avión en el último paso, en radianes. Es lo que
   * dice qué queda «por delante» al salir de la pista. Ver `salidaPorDelanteQue`.
   */
  private ultimoRumbo = 0;
  /** Y su velocidad sobre el suelo, m/s. Ver `vueltaPorLaPista`. */
  private ultimaVelocidad = 0;

  private situacion(
    estado: FlightState,
    sobreElSuelo: number,
    motor: boolean,
  ): Situacion {
    const x = estado.position.x;
    const z = estado.position.z;
    this.ultimaPos = [x, -z];
    this.ultimoRumbo = estado.heading;
    this.ultimaVelocidad = estado.groundSpeed ?? 0;

    const { along, across } = enEjesDePista(
      x,
      z,
      this.pista.x,
      this.pista.z,
      this.pista.heading,
    );
    const alEjeDePista = Math.abs(across);

    let alaRuta = 0;
    let restante = 0;
    if (this.rutaMundo.length > 1) {
      alaRuta = aLaPolilinea([x, z], this.rutaMundo);
      restante = this.restanteHasta([x, z]);
    }

    /*
     * **Y el back-taxi se acaba al llegar al sitio de girar, y no vuelve.**
     *
     * Esto se preguntaba cada fotograma —«¿queda pista por detrás?»— y la
     * respuesta volvía a ser que sí en cuanto el avión daba la vuelta y
     * empezaba a correr, porque desde ahí la cuenta a lo largo del eje sube
     * otra vez. O sea que la carrera de despegue entera se hacía en fase de
     * back-taxi: sin V1, sin Vr y sin la flecha de tirar, que son las tres
     * cosas que marcan ese medio minuto. Se ve en el banco tal cual.
     *
     * Así que la bandera es de ida y no de vuelta: se levanta al trazar la
     * ruta y se baja al acabar la media vuelta. Ver `backTaxiDesde`.
     *
     * **Al acabarla, no al empezarla.** Se bajaba veinticinco metros antes del
     * sitio de girar, así que la media vuelta entera se daba en «alineando»:
     * una fase de pista en la que el tope de rodaje no actúa —ver
     * `tope-de-rodaje.ts`— y en la que el banco dejaba la raya y apuntaba al
     * rumbo de despegue sin frenar. Con el JAZ 90 en Lanzarote eso era dar la
     * vuelta a diez metros por segundo, con un radio de más de dieciséis, en
     * una pista de cuarenta y cinco: no cabía. La vuelta es parte del
     * back-taxi —«andá hasta el fondo y dá la vuelta»— y se acaba cuando el
     * morro ya mira hacia donde se despega. Y si el avión se sale por la
     * punta, también se acaba: ahí ya no hay back-taxi que seguir.
     */
    const rumbo = ((estado.heading * 180) / Math.PI + 360) % 360;
    let desalineado = rumbo - this.pista.heading;
    while (desalineado > 180) desalineado -= 360;
    while (desalineado < -180) desalineado += 360;

    const enPista =
      alEjeDePista < this.pista.width / 2 + 3 &&
      Math.abs(along) < this.pista.length / 2 + 3;
    this.loRemontado.mirar(enPista, along);
    /*
     * **Y quien da la vuelta antes del lazo dibujado, también la ha dado**
     * (H41i). Si remontó más de treinta metros y ya mira pista abajo, hizo lo
     * que dijo la torre —ver `vigilarElRemonte` en `flight/vuelo.ts`—, y la
     * bandera seguía puesta hasta el lazo: la fase no salía del back-taxi, la
     * lámpara no pasaba de los destellos a la verde fija y despegaba sin oír
     * su «cleared for take-off». Mirar pista abajo solo no basta: hay
     * entradas que llegan así antes de remontar. Por eso va con lo remontado,
     * que es la misma regla que mira el vuelo. Ver `flight/lo-remontado.ts`.
     */
    const vueltoAntes =
      enPista && this.loRemontado.remonto && Math.abs(desalineado) < YA_DIO_LA_VUELTA;
    if (
      this.giroDelBackTaxi !== null &&
      ((along <= this.giroDelBackTaxi + HUECO_PARA_GIRAR &&
        Math.abs(desalineado) < YA_DIO_LA_VUELTA) ||
        vueltoAntes ||
        along < -this.largoDePista / 2 - 3)
    )
      this.giroDelBackTaxi = null;

    return {
      estado,
      alaRuta,
      restante,
      alEjeDePista,
      alLargoDePista: along,
      /*
       * **Y estar en la pista es estar dentro del rectángulo, no del pasillo.**
       *
       * Esto miraba solo la distancia al eje, y un eje es una recta infinita:
       * cualquier punto alineado con la pista contaba como estar en ella,
       * estuviera a un kilómetro por delante del umbral o rodando por la
       * plataforma. En casi todos los campos no se notaba porque la
       * plataforma cae a un lado; en El Hierro y en Fuerteventura la calle de
       * salida sale por la prolongación del eje, y allí el juego decía que el
       * avión se había metido en la pista **sin haber salido de la
       * plataforma**: percance «entraste en la pista sin la luz verde» a los
       * veinte segundos de arrancar, sin haber pisado asfalto.
       *
       * Una pista es un rectángulo. Se mira a lo ancho y también a lo largo.
       */
      enPista,
      backTaxi: this.giroDelBackTaxi !== null,
      pistaRestante: Math.max(0, this.pista.length / 2 - along),
      /*
       * **La distancia de despegue de hoy, sin márgenes**: con menos pista por
       * delante este avión no se va del suelo, se haga lo que se haga. Era la
       * mayor de la de despegue y la de aterrizaje —la regla de qué avión cabe
       * en un campo—, y aquí la de aterrizaje no pinta nada: se está saliendo.
       * Con el aire, el viento y el peso del día, que es como corre. Ver
       * `pistaQueNecesita` en `flight/vuelo.ts`.
       */
      pistaQueNecesita: this.distanciaDeDespegueDeHoy(),
      /*
       * Por encima de esto el avión vuela, esté a la altura que esté. Ver
       * «Rozar el monte no es llegar» en `vuelo.ts`.
       *
       * **En verdadera**, que es la que se le compara: la pérdida es de
       * indicada, y en un campo alto o en una tarde de calor la misma
       * indicada es más velocidad real. Comparando la verdadera con la
       * indicada, el avión seguía «volando» un rato después de tocar.
       */
      perdida: trueFromIndicated(
        velocidadDePerdida(this.avion),
        estado.position.y,
        this.aire,
      ),
      sobreElSuelo,
      motor,
      desalineado,
      // La de la salida por la que va la ruta de vuelta. Ver `laSalida`.
      velocidadDeSalida: this.laSalida?.velocidad,
      // Sin V1 no hay «comprometido». Ver `yaNoSePuedeParar` en `vuelo.ts`.
      decideConV1: conV1(this.avion),
    };
  }

  /**
   * A qué velocidad habría que ir en cada punto de la ruta, m/s.
   *
   * Dos cosas la bajan, y son las dos que hay de verdad rodando:
   *
   * - **Lo que falta hasta el final.** Se calcula hacia atrás desde la doble
   *   raya con una deceleración cómoda, que es la cuenta de toda la vida:
   *   `v = √(2·a·d)`. A cuarenta y cinco metros salen nueve por segundo, a
   *   diez salen cuatro, y en la raya, cero.
   * - **Lo cerrada que viene la curva.** El ángulo entre un tramo y el
   *   siguiente: una curva de noventa grados se toma a paso de peatón.
   *
   * Se calcula una vez, al trazar la ruta, y luego solo se consulta.
   */
  private velocidades: number[] = [];

  private calcularVelocidades(): void {
    const n = this.rutaMundo.length;
    /*
     * **Lo de este avión**, y no un número para los seis: ver
     * `flight/velocidades-en-tierra.ts`.
     */
    const t = this.enTierra;
    this.velocidades = new Array<number>(n).fill(t.recta);
    this.recorridos = new Array<number>(n).fill(0);
    for (let i = 1; i < n; i++) {
      this.recorridos[i] =
        this.recorridos[i - 1]! +
        Math.hypot(
          this.rutaMundo[i]![0] - this.rutaMundo[i - 1]![0],
          this.rutaMundo[i]![1] - this.rutaMundo[i - 1]![1],
        );
    }
    if (n < 2) return;
    const recto = (i: number): boolean => (this.radios[i] ?? Infinity) > YA_ES_RECTA;

    /*
     * **En las rectas largas, hasta treinta nudos.** «On long straight taxi
     * routes, speeds up to 30 knots are acceptable», y en las demás veinte. Se
     * mira el tramo entero sin curva: si mide `RECTA_LARGA` o más, se rueda a
     * la de recta larga; si no, a la de recta.
     */
    let desde = 0;
    for (let i = 0; i <= n; i++) {
      if (i < n && recto(i)) continue;
      const hasta = i - 1;
      if (hasta > desde && this.recorridos[hasta]! - this.recorridos[desde]! >= RECTA_LARGA)
        for (let k = desde; k <= hasta; k++) this.velocidades[k] = t.rectaLarga;
      desde = i + 1;
    }

    // **Por el radio de la curva, no por el ángulo del vértice.**
    //
    // `v = √(a·r)` es la cuenta de toda la vida: la velocidad a la que una
    // curva de radio `r` se toma con una aceleración lateral de `a`. Y como
    // mira el radio y no el troceado, redondear los codos no la engaña. Con el
    // ángulo de cada vértice sí lo hacía: repartir un giro de noventa grados
    // entre veinte puntos lo dejaba en cuatro grados por punto, o sea recta.
    for (let i = 0; i < n; i++) {
      const r = this.radios[i] ?? Infinity;
      if (!Number.isFinite(r) || recto(i)) continue;
      const fisica = Math.sqrt(LATERAL * r);
      /*
       * **Y una media vuelta no es una curva.** Con la rueda de morro a tope,
       * el JAZ 90 cierra su radio de 4,19 m a menos de cinco metros por
       * segundo —ver `DE_LADO_RODANDO` en `fdm.ts`— y a seis se abre y se
       * sale de la raya. Una media vuelta en pista se da a paso de persona,
       * que es lo que sale de la cuenta del radio; y nunca más deprisa que un
       * viraje.
       *
       * **Y un viraje, a la de viraje de este avión**: diez nudos uno de
       * línea, ocho una avioneta, «10 knots or less prior to turn entry». Las
       * curvas suaves de la calle, a lo que dé su radio.
       */
      this.velocidades[i] = this.exactos[i]
        ? Math.min(t.viraje, fisica)
        : r < ES_UN_VIRAJE
          ? t.viraje
          : Math.min(this.velocidades[i]!, fisica);
    }

    /*
     * **Y saliendo de la pista, la velocidad de la salida que se va a tomar.**
     *
     * «Frená, pretende que me mueva por la pista a cuatro nudos pero que salga
     * ya porque viene otro.» La ruta de vuelta empieza en la pista y deja el eje
     * por una salida, y aquí todo eso era calle: veinticinco nudos por la pista
     * y la boca de la salida rápida, redondeada a dieciocho metros, como un
     * codo de plataforma. Lo de verdad: por la pista se va como mucho a lo que
     * se rueda en una recta larga, y frenando para llegar a la boca a la de la
     * salida —la rápida, a cincuenta nudos, y la que sale en ángulo, a la de
     * viraje—; y por la rápida se sigue a la suya hasta la curva del final,
     * frenando para tomarla. Ver `rutaDeVuelta`.
     */
    const salida = this.laSalida;
    if (salida) {
      const boca = salida.porLaPista;
      const deLaPista = Math.max(t.rectaLarga, salida.velocidad);
      let enLaRapida = salida.velocidad > t.viraje;
      for (let i = 0; i < n; i++) {
        const d = this.recorridos[i]!;
        if (d < boca - BOCA_DE_LA_RUTA) this.velocidades[i] = deLaPista;
        else if (d <= boca + BOCA_DE_LA_RUTA) this.velocidades[i] = salida.velocidad;
        else if (enLaRapida) {
          // Por la salida rápida hasta su primer viraje.
          if (!recto(i) && (this.radios[i] ?? Infinity) < ES_UN_VIRAJE) enLaRapida = false;
          else this.velocidades[i] = Math.max(this.velocidades[i]!, salida.velocidad);
        }
      }
    }

    /*
     * ── Y dos pasadas para que el perfil se pueda **conducir** ─────────────
     *
     * Con la velocidad de cada punto sacada solo de su curva, el resultado es
     * una sierra: trece, seis, trece, seis, cada veinte metros, porque una
     * calle de rodaje es una sucesión de codos cortos. Y una sierra no se
     * conduce: el avión pasa el rodaje entero acelerando y frenando. En la
     * traza del vuelo entero se lee tal cual —«6/6, 13/13, 6/6, 13/13»— y en
     * la cabina eso es un tirón detrás de otro.
     *
     * Es el perfil de velocidad de toda la vida, el de cualquier robot que
     * sigue un camino:
     *
     * - **hacia atrás**, para llegar a cada curva ya frenado —incluida la
     *   última, que es la parada—;
     * - **hacia delante**, porque tampoco se acelera de golpe al salir.
     *
     * Con las dos, entre dos codos cercanos la velocidad ya no sube: se queda
     * en la del codo, que es exactamente lo que hace quien conduce.
     */
    const tramo = (i: number): number =>
      Math.hypot(
        this.rutaMundo[i + 1]![0] - this.rutaMundo[i]![0],
        this.rutaMundo[i + 1]![1] - this.rutaMundo[i]![1],
      );

    // El final de la ruta es una parada: ahí está el puesto o la doble raya.
    this.velocidades[n - 1] = 0;
    for (let i = n - 2; i >= 0; i--) {
      const cabe = Math.sqrt(
        this.velocidades[i + 1]! * this.velocidades[i + 1]! +
          2 * FRENADA * tramo(i),
      );
      this.velocidades[i] = Math.min(this.velocidades[i]!, cabe);
    }
    for (let i = 1; i < n; i++) {
      const cabe = Math.sqrt(
        this.velocidades[i - 1]! * this.velocidades[i - 1]! +
          2 * FRENADA * tramo(i - 1),
      );
      this.velocidades[i] = Math.min(this.velocidades[i]!, cabe);
    }
  }

  /** Los metros de ruta recorridos hasta cada punto. Ver `velocidadAqui`. */
  private recorridos: number[] = [];

  /**
   * **Lo que se tarda en rodar la ruta entera a lo que pide el juego**, s:
   * cada tramo a la velocidad de su perfil, con sus curvas y su parada. Es la
   * cuenta del rodaje bien hecho, la de quien sigue la raya sin perder un
   * segundo; lo mira el banco para saber si un rodaje aburre por lento o por
   * largo. Ver «el rodaje de ida no aburre» en `verificar-vuelo-entero`.
   */
  get segundosDeLaRuta(): number {
    const v = this.velocidades;
    const r = this.recorridos;
    let t = 0;
    for (let i = 1; i < v.length && i < r.length; i++) {
      const tramo = r[i]! - r[i - 1]!;
      // Arrancando y parando el perfil vale cero; a paso de persona, no menos.
      t += tramo / Math.max(1, (v[i]! + v[i - 1]!) / 2);
    }
    return t;
  }

  /**
   * La velocidad que toca donde va el avión ahora, m/s.
   *
   * **Por lo recorrido y no por lo cercano.** Esto buscaba el punto de la ruta
   * más próximo al avión, y eso solo vale mientras la ruta no se pise a sí
   * misma. El back-taxi la pisa por definición —se va y se vuelve por la misma
   * pista, con diez metros entre la ida y la vuelta—, así que a veinte metros
   * de entrar el punto más cercano era ya **el último de la ruta**, que va a
   * cero porque ahí se para. El avión frenaba en seco y se quedaba clavado
   * seiscientos metros antes de la cabecera: medido, parado a los cincuenta
   * segundos y sin moverse en los ciento cincuenta siguientes.
   *
   * El avance por la ruta ya lo lleva `avanzarEnRuta`, con su memoria de un
   * fotograma para el siguiente, que es justo lo que distingue la ida de la
   * vuelta. Ver #151.
   */
  private velocidadAqui(): number {
    const n = this.velocidades.length;
    if (n < 2 || this.recorridos.length !== n) {
      this.elDeDelanteEn = Infinity;
      return this.llegadaAlPuesto ? this.velocidadEnElPuesto(this.llegadaAlPuesto) : CRUCERO;
    }
    const donde = this.avance;
    let i = 1;
    while (i < n - 1 && this.recorridos[i]! < donde) i++;
    const antes = this.recorridos[i - 1]!;
    const largo = this.recorridos[i]! - antes;
    const t = largo > 0 ? Math.max(0, Math.min(1, (donde - antes) / largo)) : 0;
    return Math.min(
      this.velocidades[i - 1]! + (this.velocidades[i]! - this.velocidades[i - 1]!) * t,
      this.hastaElDeDelante(),
      this.antesDelTramo(),
      this.antesDelPuesto(),
    );
  }

  /**
   * **Y en un puesto, parado con la rueda de morro en su punto**, que es lo que
   * marca el punto (#191) y lo que mira el señalero (ver `world/rueda-de-morro.ts`).
   * El avance es el del centro del avión, así que el perfil, que llega a cero al
   * final de la raya, lo paraba con el centro en el punto y la rueda de morro más
   * allá: 3,8 m en el JAZ 50, diez en el JAZ 90 y veinticuatro en los dos grandes.
   * Con el JAZ 50 en Los Rodeos el banco del vuelo entero, que rueda a lo que pide
   * esto, se pasaba del punto, giraba buscando el final de la raya y se paraba
   * con la rueda de morro donde el señalero seguía pidiendo «adelante». Aquí se
   * frena con la misma frenada que el perfil para que el centro se quede antes
   * del final tanto como va la rueda por delante.
   */
  private antesDelPuesto(): number {
    if (this.destino !== "puesto") return Infinity;
    const total = this.recorridos[this.recorridos.length - 1];
    if (total === undefined) return Infinity;
    const queda = total - Math.max(0, morroDe(this.avion).rueda) - this.avance;
    return Math.sqrt(2 * FRENADA * Math.max(0, queda));
  }

  /**
   * **El puesto al que se ha llegado**, en mundo: el final de la raya y hacia
   * dónde se entraba en él, unitario. Lo pone la llegada y lo quita la raya
   * siguiente, sea la de volver a él o la del tramo que empieza. Ver
   * `velocidadEnElPuesto`.
   */
  private llegadaAlPuesto: { readonly fin: Punto; readonly hacia: Punto } | null = null;

  /**
   * Por dónde se entra en el puesto en que acaba la raya de ahora: del punto de
   * `ultimoPaso` al final, que es lo mismo que mira el señalero para plantarse
   * (`senaleroAlPuestoDeLlegada` en `game.ts`).
   */
  private entradaDelPuesto(): { readonly fin: Punto; readonly hacia: Punto } | null {
    const fin = this.rutaMundo[this.rutaMundo.length - 1];
    const antes = this.ultimoPaso();
    if (!fin || !antes) return null;
    const largo = Math.hypot(fin[0] - antes[0], fin[1] - antes[1]);
    if (largo < 1) return null;
    return { fin, hacia: [(fin[0] - antes[0]) / largo, (fin[1] - antes[1]) / largo] };
  }

  /**
   * **Ya en el puesto, lo que queda hasta su punto, y en él, cero.**
   *
   * Lo de verdad: llegado al puesto, el avión se para, se pone el freno de
   * aparcamiento y se apaga, y no se vuelve a mover hasta la salida siguiente
   * —que empieza con otro tramo, el empuje o el tractor—. Al llegar el plan
   * quita la raya, y sin raya sugería la de crucero (`CRUCERO`), como si el
   * avión estuviera rodando por ahí sin plan: en Guyrami y en Tukã, donde el
   * tope de rodaje cierra el gas a lo que sugiere el plan, el gas a fondo de un
   * crío que no lo suelta sacaba al avión del puesto, la fase volvía a «a la
   * plataforma» y la raya se rehacía hacia ese mismo puesto.
   *
   * **Y lo que queda se mide como lo mide el señalero**: desde la rueda de morro
   * y a lo largo de la raya de entrada. A menos de `YA_EN_SU_SITIO` del punto, o
   * pasado, él pide frenos, calzos y cortar motores, y aquí es cero. Más lejos
   * —quien se paró antes, a hasta cuarenta y cinco metros, que también es «en el
   * puesto» para la máquina de fases— él sigue llamando «adelante», y aquí se
   * deja llegar, con la frenada del perfil y a paso de giro como mucho: un cero
   * ahí dejaría al avión clavado con el señalero llamándole. Al moverse, la fase
   * vuelve a «a la plataforma» y la raya lo lleva al punto, como antes.
   */
  private velocidadEnElPuesto(llegada: { readonly fin: Punto; readonly hacia: Punto }): number {
    const centro: Punto = [this.ultimaPos[0], -this.ultimaPos[1]];
    const queda =
      (llegada.fin[0] - centro[0]) * llegada.hacia[0] +
      (llegada.fin[1] - centro[1]) * llegada.hacia[1] -
      Math.max(0, morroDe(this.avion).rueda);
    if (queda < YA_EN_SU_SITIO) return 0;
    return Math.min(this.enTierra.viraje, Math.sqrt(2 * FRENADA * queda));
  }

  /**
   * **Y antes de la calle de otro que viene de frente**, parado a tiempo: la
   * velocidad a la que se puede ir para pararse donde se corta la raya. Ver
   * `paradaPorElTramo`.
   */
  private antesDelTramo(): number {
    const queda = this.paradaPorElTramo() - this.avance;
    if (!Number.isFinite(queda)) return Infinity;
    return Math.sqrt(2 * FRENADA_DE_RODAJE * Math.max(0, queda));
  }

  /**
   * **Y en la cola, detrás del de delante.**
   *
   * La raya de salida ya no rodea a los que van a despegar —ver `enCola`—, así
   * que pasa por donde están ellos: por la misma calle, hasta la misma doble
   * raya. Lo que se hace ahí es lo de cualquier cola: acercarse y pararse
   * detrás, a `HUECO_EN_LA_COLA`, y seguir cuando el de delante se mueve. Esto
   * da la velocidad a la que se puede ir para pararse a tiempo, frenando como
   * se frena rodando; sin nadie en la raya, sin límite.
   *
   * **Y detrás de cualquiera que esté en tu raya, no solo de tu cola.** El
   * tráfico ya no atraviesa a nadie: se para y te cede el paso —ver `cedeA`
   * en `trafico.ts`—. Si después el que se queda quieto en tu raya es él —uno
   * que acaba de aterrizar y rueda a su puesto, o uno que sale y viene de
   * frente mientras vuelves—, la raya pasaba por encima y te llevaba a
   * atravesarle a ti. La raya los rodea al trazarla si hay por dónde; si no,
   * o si aparecen después, se para detrás, a la ida y a la vuelta. Frente a
   * frente, el que se quita es él: ver `PACIENCIA_CON_QUIEN_JUEGA` en
   * `trafico.ts`.
   *
   * **Por las calles, no entrando en la pista.** Con la verde la pista es
   * tuya y el tráfico te cede la entrada; mirando aquí también se paraba por
   * los que esperaban detrás de ti —la raya de entrada da media vuelta en
   * Pettirossi y pasa junto a ellos—, y la red de la cola que no avanza,
   * pensada para las calles, rehacía la raya hacia la doble raya en la que
   * ya estabas: con la verde puesta, parado para siempre.
   */
  private hastaElDeDelante(): number {
    this.detrasDe = null;
    this.detrasDeTuCola = false;
    this.elDeDelanteEn = Infinity;
    if (this.destino !== "espera" && this.destino !== "puesto") return Infinity;
    const ruta = this.rutaMundo;
    const tuCola = this.colaQueHay();
    const cola = [...tuCola, ...this.ocupados()].filter(
      (q) => !this.hartos.some((h) => Math.hypot(q[0] - h[0], q[1] - h[1]) < YA_NO_SE_LE_ESPERA),
    );
    if (ruta.length < 2 || !cola.length) return Infinity;
    // Se tocan si sus ejes pasan a menos de las dos semialas.
    const seTocan = this.avion.wingSpan / 2 + SEMIALA_DEL_TRAFICO;
    let primero = Infinity;
    let quien: Punto | null = null;
    for (const [fx, fy] of cola) {
      // De fichero a mundo: la y del fichero es la z cambiada de signo.
      const x = fx;
      const z = -fy;
      /*
       * Dónde lo pasa la raya: lo más cerca de él en la primera pasada a
       * menos de `seTocan`, no el primer trozo que entra en ese radio, que
       * en un codo es el final del tramo de antes y dejaba la cola veinte
       * metros más atrás de lo que toca.
       */
      let recorrido = 0;
      let cerca = Infinity;
      let aqui = Infinity;
      for (let i = 0; i < ruta.length - 1; i++) {
        const [ax, az] = ruta[i]!;
        const [bx, bz] = ruta[i + 1]!;
        const dx = bx - ax;
        const dz = bz - az;
        const l = Math.hypot(dx, dz);
        if (l < 1e-6) continue;
        const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l)));
        const donde = recorrido + u * l;
        recorrido += l;
        const d = Math.hypot(x - (ax + dx * u), z - (az + dz * u));
        if (donde > this.avance && d < seTocan) {
          if (d < cerca) {
            cerca = d;
            aqui = donde;
          }
        } else if (Number.isFinite(aqui)) break;
      }
      if (aqui < primero) {
        primero = aqui;
        quien = [fx, fy];
      }
    }
    if (!Number.isFinite(primero)) return Infinity;
    this.detrasDe = quien;
    this.elDeDelanteEn = primero;
    this.detrasDeTuCola =
      !!quien && tuCola.some((q) => q[0] === quien![0] && q[1] === quien![1]);
    const hueco = primero - this.avance - seTocan - HUECO_EN_LA_COLA;
    return Math.sqrt(2 * FRENADA_DE_RODAJE * Math.max(0, hueco));
  }

  /**
   * **La red de la cola que no avanza**: parado detrás del mismo más de
   * `PACIENCIA_EN_LA_COLA`, se deja de esperarle y se traza por otro sitio,
   * rodeándole como a cualquier parado. Si no hay por dónde, la raya pasa
   * junto a él y ya no se para: esperar para siempre es peor.
   */
  private paciencia(fase: Fase, porElSuelo: number, sugerida: number, dt: number): void {
    const parado = this.detrasDe && sugerida < 0.5 && Math.abs(porElSuelo) < 0.5;
    this.esperandoDetras = parado ? this.esperandoDetras + dt : 0;
    if (!this.detrasDe || this.esperandoDetras < PACIENCIA_EN_LA_COLA) return;
    this.hartos.push(this.detrasDe);
    this.esperandoDetras = 0;
    this.trazarDesdeAqui(fase);
  }

  /**
   * Metros de ruta recorridos, con la memoria de un fotograma para el
   * siguiente. Lo mira el coche del sígame. Ver `avanzarEnRuta`.
   */
  get avanceEnLaRuta(): number {
    return this.avance;
  }

  /** El largo total de la ruta de hoy y lo recorrido. Lo mira el banco. #151. */
  get comoVaLaRuta(): { total: number; recorrido: number; puntos: number } {
    let total = 0;
    for (let i = 0; i < this.rutaMundo.length - 1; i++) {
      total += Math.hypot(
        this.rutaMundo[i + 1]![0] - this.rutaMundo[i]![0],
        this.rutaMundo[i + 1]![1] - this.rutaMundo[i]![1],
      );
    }
    return {
      total: Math.round(total),
      recorrido: Math.round(this.avance),
      puntos: this.rutaMundo.length,
    };
  }

  /**
   * Metros de ruta que quedan, contando desde donde va el avión.
   *
   * Delega en `avanzarEnRuta`, que es la parte que se puede comprobar sin
   * navegador, y **guarda el avance de un fotograma para el siguiente**: sin
   * esa memoria no hay forma de saber por cuál de dos tramos que se pisan va
   * el avión. Ver el porqué en `avanzarEnRuta`.
   */
  private restanteHasta(p: Punto): number {
    const movido = this.dondeEstaba
      ? Math.hypot(p[0] - this.dondeEstaba[0], p[1] - this.dondeEstaba[1])
      : Infinity;
    const donde = avanzarEnRuta(this.rutaMundo, p, this.avance, movido);
    this.avance = donde.recorrido;
    this.dondeEstaba = p;
    this.alRamalDeAhora = donde.aLaRaya;
    return donde.restante;
  }

  /**
   * Cuánto se está del **tramo que toca**, y no del más cercano de todos.
   *
   * Son dos cosas distintas y una de ellas no vale para medir la ayuda de
   * dirección. `alaRuta` mide la distancia al punto más próximo de **toda** la
   * polilínea, que para saber si estás sobre asfalto está bien: en un
   * aeropuerto la ruta se cruza consigo misma, y estar encima de otro ramal es
   * estar en una calle igual.
   *
   * Para juzgar si la ayuda te lleva por la raya, no. El avión rodando recto
   * sin tocar nada daba «0 m · 20 m · 0 m · 21 m» a lo largo de trescientos
   * metros, y eso no es un avión que se aparta y vuelve —no tiene con qué
   * volver, nadie está girando—: es la cuenta enganchándose a un ramal
   * distinto cada vez que pasa cerca de uno. Cuatro peldaños con ayudas muy
   * distintas daban el mismo número por eso.
   *
   * Esto es lo que dice `avanzarEnRuta` una vez enganchado el tramo por el que
   * se va, con su ventana de no retroceder. Ver `scripts/verificar-asistencia`.
   */
  alRamalDeAhora = 0;

  /** La letra de la calle por la que toca ir ahora mismo. */
  private letraActual(estado: FlightState): string | null {
    if (!this.ruta || !this.ruta.tramos.length) return null;
    const p: Punto = [estado.position.x, estado.position.z];
    let mejor = Infinity;
    let letra: string | null = null;
    for (const tramo of this.ruta.tramos) {
      const mundo = tramo.puntos.map((q) => [q[0], -q[1]] as Punto);
      const d = aLaPolilinea(p, mundo);
      if (d < mejor) {
        mejor = d;
        letra = tramo.ref;
      }
    }
    return letra;
  }

  /** Cuántas veces se ha puesto una ruta. Lo mira el banco. Ver #151. */
  vecesQueSePusoLaRuta = 0;

  /**
   * La ruta como se pinta y se rueda, en los ejes del mundo: ver `alisarRuta`. Si da la vuelta en
   * seco, donde acaba el empuje (`Ruta.vuelveEn`), lo de antes y lo de después cada uno por su
   * lado: alisada entera, la vuelta se dibujaría en redondo, y ahí el avión no gira.
   */
  /**
   * **Desde dónde va la ruta por la raya de un puesto que da la vuelta** (H149, `daLaVuelta`), si acaba en él: el
   * índice del primer punto de lo que queda sobre ella hasta el final. Lo de ahí se pinta y se rueda tal cual
   * (`exactaDesde` en `alisarRuta`): la vuelta del AG1 de Los Rodeos tiene 7,9 m de radio y dos esquinas, y el
   * quitatemblores, que deja pasar dos metros y medio, se comía la esquina de la parada, y el redondeo de dieciocho
   * cerraba la vuelta. Se aparcaba con el morro a 132 en vez de a 114, que es como lo deja la raya pintada.
   */
  private porSuVuelta(crudos: readonly Punto[]): number | undefined {
    const fin = crudos.at(-1);
    const suyo = fin && puestoEn(this.aero, fin[0], fin[1]);
    const raya = suyo && suyo.aip?.daLaVuelta ? suyo.entrada : undefined;
    if (!raya || raya.length < 2) return undefined;
    // En los ejes del mundo, como `crudos`: la z, del revés.
    const sobreLaRaya = (p: Punto): boolean => {
      for (let i = 1; i < raya.length; i++) {
        const [a, b] = [raya[i - 1]!, raya[i]!];
        const [dx, dy] = [b[0] - a[0], -(b[1] - a[1])];
        const l2 = dx * dx + dy * dy;
        const t = l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] + a[1]) * dy) / l2)) : 0;
        if (Math.hypot(a[0] + dx * t - p[0], -a[1] + dy * t - p[1]) <= SOBRE_SU_VUELTA) return true;
      }
      return false;
    };
    let i = crudos.length - 1;
    while (i > 0 && sobreLaRaya(crudos[i - 1]!)) i--;
    return i < crudos.length - 2 ? i : undefined;
  }

  private comoSePinta(ruta: Ruta | null): ReturnType<typeof alisarRuta> {
    const crudos = ruta ? ruta.puntos.map((p) => [p[0], -p[1]] as Punto) : [];
    // Nunca más cerrada que la curva de calle: la raya de un avión chico
    // también tiene que leerse como una vuelta y no como un punto.
    const radio = Math.max(RADIO_CURVA / 2, radioDeGiro(this.avion));
    const k = ruta?.vuelveEn;
    if (k === undefined) return alisarRuta(crudos, ruta?.exactaDesde ?? this.porSuVuelta(crudos), radio, ruta?.exactaHasta);
    const ida = alisarRuta(crudos.slice(0, k + 1), undefined, radio);
    const sigue = alisarRuta(
      crudos.slice(k),
      ruta?.exactaDesde === undefined ? undefined : ruta.exactaDesde - k,
      radio,
      ruta?.exactaHasta === undefined ? undefined : ruta.exactaHasta - k,
    );
    return {
      puntos: [...ida.puntos, ...sigue.puntos.slice(1)],
      radios: [...ida.radios, ...sigue.radios.slice(1)],
      exactos: [...ida.exactos, ...sigue.exactos.slice(1)],
    };
  }

  /**
   * **El tractor acaba de empujar, y la raya empieza ahí** (H79): donde está el avión, con el morro
   * hacia donde va a rodar, y por delante la raya que traía del puesto, desde el primer sitio en el
   * que le queda en el eje y va hacia donde mira. Hasta aquí empezaba en el puesto: con los dos
   * grandes, que acaban a treinta y siete metros del cruce de su línea con la calle, se volvía a
   * trazar entera al echar a rodar (`LEJOS_DE_LA_RAYA`). Si no queda ninguno en el eje —un empuje
   * de frente, a medio camino—, la raya se queda como estaba.
   */
  acabaElEmpuje(donde: { readonly x: number; readonly z: number; readonly rumbo: number }): void {
    if (this.destino !== "espera" || !this.ruta) return;
    this.ultimaPos = [donde.x, -donde.z];
    this.ultimoRumbo = donde.rumbo;
    this.empiezaDondeAcabaElEmpuje();
    const ruta = this.ruta;
    const aqui = this.ultimaPos;
    const [mx, my] = enElGrafo(donde.rumbo);
    const porDelante = (p: Punto) => (p[0] - aqui[0]) * mx + (p[1] - aqui[1]) * my;
    const deLado = (p: Punto) => Math.abs((p[0] - aqui[0]) * my - (p[1] - aqui[1]) * mx);
    let andado = 0;
    for (let i = 0; i + 1 < ruta.puntos.length && andado <= SIGUE_LA_RAYA; i++) {
      const a = ruta.puntos[i]!;
      const b = ruta.puntos[i + 1]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const recto = l > 0.5 ? ((b[0] - a[0]) * mx + (b[1] - a[1]) * my) / l : 0;
      // Lo que falta del tramo para quedar por delante del morro: el principio, si ya lo está.
      const t = recto >= SIGUE_POR_EL_EJE ? Math.max(0, (DELANTE_DEL_MORRO - porDelante(a)) / (recto * l)) : Infinity;
      const q: Punto = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      if (t < 1 && deLado(q) <= EN_EL_EJE && porDelante(q) <= HASTA_DONDE_SE_BUSCA) {
        const puntos: Punto[] = [aqui, q, ...ruta.puntos.slice(i + 1)];
        const corre = (n: number | undefined) => (n === undefined ? undefined : n - (i + 1) + 2);
        const { exactaDesde, exactaHasta, ...resto } = ruta;
        const desdeAhi: Ruta = {
          ...resto,
          puntos,
          largo: Math.max(0, ruta.largo - andado - l * t + Math.hypot(q[0] - aqui[0], q[1] - aqui[1])),
          ...(exactaDesde === undefined ? {} : { exactaDesde: corre(exactaDesde)! }),
          ...(exactaHasta === undefined ? {} : { exactaHasta: corre(exactaHasta)! }),
        };
        if (this.conAproar.has(ruta)) this.conAproar.add(desdeAhi);
        this.ponerRuta(desdeAhi);
        return;
      }
      andado += l;
    }
  }

  /**
   * **La raya empieza donde acaba el empuje** (H79): la que da la vuelta en seco (`Ruta.vuelveEn`)
   * se queda, en cuanto el tractor lleva el avión hasta ahí con el morro hacia delante, en lo que
   * queda por rodar. Hasta entonces va entera, desde el puesto, que es por donde se empuja; con el
   * avión ya allí, la ida y la vuelta son la misma línea y no se sabría por cuál va.
   */
  private empiezaDondeAcabaElEmpuje(): void {
    const ruta = this.ruta;
    const k = ruta?.vuelveEn;
    if (!ruta || k === undefined || this.destino !== "espera") return;
    const v = ruta.puntos[k]!;
    const sigue = ruta.puntos[k + 1];
    if (!sigue || Math.hypot(this.ultimaPos[0] - v[0], this.ultimaPos[1] - v[1]) > EN_LA_VUELTA) return;
    const l = Math.hypot(sigue[0] - v[0], sigue[1] - v[1]) || 1;
    const [mx, my] = enElGrafo(this.ultimoRumbo);
    if (((sigue[0] - v[0]) * mx + (sigue[1] - v[1]) * my) / l < HACIA_DONDE_SIGUE) return;
    let antes = 0;
    for (let i = 1; i <= k; i++) antes += Math.hypot(ruta.puntos[i]![0] - ruta.puntos[i - 1]![0], ruta.puntos[i]![1] - ruta.puntos[i - 1]![1]);
    const { vuelveEn: _, exactaDesde, exactaHasta, ...resto } = ruta;
    const desdeAhi: Ruta = {
      ...resto,
      puntos: ruta.puntos.slice(k),
      largo: Math.max(0, ruta.largo - antes),
      ...(exactaDesde === undefined ? {} : { exactaDesde: exactaDesde - k }),
      ...(exactaHasta === undefined ? {} : { exactaHasta: exactaHasta - k }),
    };
    if (this.conAproar.has(ruta)) this.conAproar.add(desdeAhi);
    this.ponerRuta(desdeAhi);
  }

  private ponerRuta(ruta: Ruta | null, salida: SalidaDeLaRuta | null = null): void {
    this.vecesQueSePusoLaRuta++;
    this.ruta = ruta;
    // Raya nueva, o ninguna: el puesto al que se llegó ya no es lo que toca. Lo
    // vuelve a poner la llegada, después de esto. Ver `velocidadEnElPuesto`.
    this.llegadaAlPuesto = null;
    // La pone `ponerLaVuelta` después, si esta ruta deja la pista por una.
    this.salidaDeLaRuta = null;
    // Y por dónde y a qué la deja, que lo necesita ya el perfil de velocidad.
    this.laSalida = ruta ? salida : null;
    // Ruta nueva, cuenta nueva: el avance que se llevaba era de otro camino.
    this.avance = 0;
    this.dondeEstaba = null;
    const { puntos, radios, exactos } = this.comoSePinta(ruta);
    this.rutaMundo = puntos;
    this.radios = radios;
    this.exactos = exactos;
    this.calcularVelocidades();
    this.pintar();
  }

  /** Las luces de la raya de ahora, o `null` si no hay raya. */
  private luces: LucesDeLaRaya | null = null;

  /** Con qué avance se encendieron por última vez. Ver `encender`. */
  private encendidasHasta = NaN;

  /**
   * Las luces de la raya: una bombilla en el suelo cada siete metros y medio,
   * y su brillo en pantalla encima.
   *
   * **Van dos cosas por luz, y hacen falta las dos.** La bombilla es un disco
   * de un metro pegado al asfalto: de cerca es lo que se ve, con su centro
   * más blanco que el borde como cualquier luz encendida. Pero un disco en el
   * suelo visto de lejos y rasante es una raya de un píxel, y desde la cabina
   * de un teléfono la ruta se perdía a los cien metros. El brillo es un punto
   * de tamaño fijo en pantalla —como las luces de rodadura del aeropuerto—
   * y es lo que hace que la fila se lea entera hasta la curva.
   *
   * Todo va en dos llamadas de dibujo, con el color en los vértices: encender
   * y apagar es cambiar un número por vértice, no rehacer nada.
   */
  private ponerLuces(
    colorDe: (v: number) => readonly [number, number, number],
    raya: BufferGeometry,
  ): LucesDeLaRaya | null {
    const ruta = this.rutaMundo;
    const acumulado = new Float32Array(ruta.length);
    for (let i = 1; i < ruta.length; i++) {
      acumulado[i] =
        acumulado[i - 1]! +
        Math.hypot(
          ruta[i]![0] - ruta[i - 1]![0],
          ruta[i]![1] - ruta[i - 1]![1],
        );
    }
    // `jalonar` reparte por longitud recorrida, así que la luz k cae a k·paso
    // metros del principio: no hace falta medirlo otra vez.
    const sitios = jalonar(ruta, SEPARACION_DE_LUCES);
    if (!sitios.length) return null;
    const n = sitios.length;
    const s = new Float32Array(n);
    const LADOS = 8;
    const porLuz = LADOS + 1;
    const pos = new Float32Array(n * porLuz * 3);
    const col = new Float32Array(n * porLuz * 4);
    const brillo = new Float32Array(n * 3);
    const brilloCol = new Float32Array(n * 4);
    const indices: number[] = [];
    let tramo = 0;
    sitios.forEach((p, k) => {
      s[k] = k * SEPARACION_DE_LUCES;
      while (tramo < ruta.length - 2 && acumulado[tramo + 1]! < s[k]!) tramo++;
      const c = colorDe(this.velocidades[tramo] ?? CRUCERO);
      const y = this.cota(p.x, p.y) + ALTURA + 0.02;
      const base = k * porLuz;
      // El centro, casi blanco: es lo que dice «esto está encendido».
      pos.set([p.x, y, p.y], base * 3);
      col.set(
        [
          c[0] + (1 - c[0]) * 0.35,
          c[1] + (1 - c[1]) * 0.35,
          c[2] + (1 - c[2]) * 0.35,
          1,
        ],
        base * 4,
      );
      for (let j = 0; j < LADOS; j++) {
        const a = (j / LADOS) * Math.PI * 2;
        const v = base + 1 + j;
        pos.set(
          [p.x + Math.cos(a) * RADIO_DE_LUZ, y, p.y + Math.sin(a) * RADIO_DE_LUZ],
          v * 3,
        );
        col.set([c[0], c[1], c[2], 1], v * 4);
        indices.push(base, base + 1 + ((j + 1) % LADOS), v);
      }
      brillo.set([p.x, y + 0.2, p.y], k * 3);
      brilloCol.set([c[0], c[1], c[2], 1], k * 4);
    });

    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
    const bombillas = new Float32BufferAttribute(col, 4);
    geo.setAttribute("color", bombillas);
    geo.setIndex(indices);
    const discos = new Mesh(
      geo,
      new MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -5,
        polygonOffsetUnits: -5,
      }),
    );
    discos.name = "ruta-luces";
    this.grupo.add(discos);

    const geoBrillo = new BufferGeometry();
    geoBrillo.setAttribute("position", new Float32BufferAttribute(brillo, 3));
    const brillos = new Float32BufferAttribute(brilloCol, 4);
    geoBrillo.setAttribute("color", brillos);
    const puntos = new Points(
      geoBrillo,
      new PointsMaterial({
        size: LUZ_EN_PANTALLA,
        sizeAttenuation: false,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        // Redondos y con halo, como las de rodadura: un punto sin dibujo es
        // un cuadrado.
        map: laRedonda(),
      }),
    );
    puntos.name = "ruta-brillos";
    this.grupo.add(puntos);

    return { s, bombillas, brillos, acumulado, raya };
  }

  /**
   * **Se encienden por delante y se apagan por detrás**, como las de verdad.
   *
   * Y la raya se recorta igual: el trozo que ya se pisó no guía a nadie y es
   * lo único que queda entre la cámara de persecución y el avión, tapando el
   * asfalto justo donde se mira.
   *
   * Solo trabaja cuando el avión se ha movido medio metro: parado no cambia
   * nada, y son unos cientos de números por vez.
   */
  private encender(): void {
    // La barra de parada, aunque no haya luces que encender. Ver `ponerLaBarra`.
    this.ponerLaBarra();
    const luces = this.luces;
    if (!luces) return;
    const avance = this.avance;
    const hasta = this.hastaDondeSePinta();
    if (
      Math.abs(avance - this.encendidasHasta) < 0.5 &&
      hasta === this.pintadaHasta
    )
      return;
    this.encendidasHasta = avance;
    this.pintadaHasta = hasta;
    const { s, bombillas, brillos } = luces;
    const porLuz = bombillas.count / s.length;
    for (let k = 0; k < s.length; k++) {
      const d = s[k]! - avance;
      const alfa =
        d < -3 || s[k]! > hasta
          ? 0
          : d <= ENCENDIDO_POR_DELANTE
            ? 1
            : Math.max(TENUES, 1 - ((d - ENCENDIDO_POR_DELANTE) / 150) * (1 - TENUES));
      for (let j = 0; j < porLuz; j++) bombillas.setW(k * porLuz + j, alfa);
      brillos.setW(k, alfa);
    }
    bombillas.needsUpdate = true;
    brillos.needsUpdate = true;

    // La raya, desde el tramo en el que se está: seis índices por tramo.
    let i = 0;
    const { acumulado, raya } = luces;
    while (i < acumulado.length - 2 && acumulado[i + 1]! < avance - 3) i++;
    // Y hasta el último punto del tramo que toca, si no se pinta entera: las
    // luces llegan justo hasta ahí, la raya hasta su último vértice.
    let j = i;
    while (j < acumulado.length - 1 && acumulado[j + 1]! <= hasta) j++;
    raya.setDrawRange(i * 6, hasta === Infinity ? Infinity : Math.max(0, j - i) * 6);
    // La diana es el final de la raya: con la raya a medias, no se pone.
    const diana = this.grupo.getObjectByName("diana");
    if (diana) diana.visible = hasta === Infinity;
  }

  /** La barra de parada puesta, y a cuántos metros de ruta. Ver `BARRA_CADA`. */
  private barraDeParada: { grupo: Group; donde: number } | null = null;

  /**
   * **Pone la barra roja de parada donde se corta tu raya**, delante del morro
   * del avión parado, y la quita cuando el tramo vuelve a estar libre. Ver
   * `BARRA_CADA` y `paradaPorElTramo`.
   *
   * La parada es donde se detiene el avión, contado en su centro; la barra va
   * delante de su morro, que es donde la vería un piloto al pararse.
   */
  private ponerLaBarra(): void {
    const parada = this.paradaPorElTramo();
    const ruta = this.rutaMundo;
    const hechos = this.recorridos;
    const total = hechos[hechos.length - 1] ?? 0;
    const donde = Math.min(total, parada + this.avion.batalla + MORRO_A_LA_BARRA);
    const hay =
      Number.isFinite(parada) && parada >= this.avance - 1 && ruta.length > 1 && hechos.length === ruta.length;
    const ya = this.barraDeParada;
    if (ya && (!hay || Math.abs(ya.donde - donde) > 0.5 || ya.grupo.parent !== this.grupo)) {
      this.grupo.remove(ya.grupo);
      for (const hijo of ya.grupo.children) {
        const m = hijo as Mesh;
        m.geometry?.dispose();
        (m.material as { dispose?: () => void })?.dispose?.();
      }
      this.barraDeParada = null;
    }
    if (!hay || this.barraDeParada) return;
    // Dónde cae y hacia dónde va la raya ahí.
    let i = 1;
    while (i < ruta.length - 1 && hechos[i]! < donde) i++;
    const a = ruta[i - 1]!;
    const b = ruta[i]!;
    const largo = Math.max(1e-6, hechos[i]! - hechos[i - 1]!);
    const t = Math.max(0, Math.min(1, (donde - hechos[i - 1]!) / largo));
    const cx = a[0] + (b[0] - a[0]) * t;
    const cz = a[1] + (b[1] - a[1]) * t;
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    // De lado a lado: la perpendicular a la raya.
    const lx = -(b[1] - a[1]) / d;
    const lz = (b[0] - a[0]) / d;
    const n = Math.max(2, Math.floor(ANCHO_RODADURA / BARRA_CADA) + 1);
    const LADOS = 8;
    const pos: number[] = [];
    const indices: number[] = [];
    const brillo: number[] = [];
    for (let k = 0; k < n; k++) {
      const off = -ANCHO_RODADURA / 2 + (k * ANCHO_RODADURA) / (n - 1);
      const x = cx + lx * off;
      const z = cz + lz * off;
      const y = this.cota(x, z) + ALTURA + 0.03;
      const base = pos.length / 3;
      pos.push(x, y, z);
      for (let j = 0; j < LADOS; j++) {
        const ang = (j / LADOS) * Math.PI * 2;
        pos.push(x + Math.cos(ang) * RADIO_DE_LUZ, y, z + Math.sin(ang) * RADIO_DE_LUZ);
        indices.push(base, base + 1 + ((j + 1) % LADOS), base + 1 + j);
      }
      brillo.push(x, y + 0.2, z);
    }
    const color = new Color(...ROJO_DE_LA_BARRA);
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
    geo.setIndex(indices);
    const discos = new Mesh(
      geo,
      new MeshBasicMaterial({
        color,
        side: DoubleSide,
        ...UNA_PASADA,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -6,
        polygonOffsetUnits: -6,
      }),
    );
    const geoBrillo = new BufferGeometry();
    geoBrillo.setAttribute("position", new Float32BufferAttribute(brillo, 3));
    const brillos = new Points(
      geoBrillo,
      new PointsMaterial({
        color,
        size: LUZ_EN_PANTALLA,
        sizeAttenuation: false,
        transparent: true,
        depthWrite: false,
        map: laRedonda(),
      }),
    );
    const grupo = new Group();
    grupo.name = "barra-de-parada";
    grupo.add(discos, brillos);
    this.grupo.add(grupo);
    this.barraDeParada = { grupo, donde };
  }

  /** Si se ve ahora la barra roja de parada, para el banco y las pruebas. */
  get barraDeParadaPuesta(): boolean {
    return !!this.barraDeParada && this.barraDeParada.grupo.parent === this.grupo;
  }

  /**
   * Dónde se corta tu raya por uno que viene de frente, m de ruta, o
   * `Infinity`: para el banco y las pruebas. Ver `paradaPorElTramo`.
   */
  get paradaDeTuRaya(): number {
    return this.paradaPorElTramo();
  }

  /**
   * **Si el morro ya mira a la pista**, con memoria.
   *
   * Sin memoria, el tope de rodaje de Guyrami se soltaba y se volvía a poner
   * mientras el avión se ponía en el eje: con el morro a siete grados se
   * soltaba, la ayuda de rodaje lo llevaba hacia el eje torciéndolo diez, y
   * se volvía a cerrar el gas. Medido en Mariscal Estigarribia con el JAZ
   * 120 y el gas a fondo, acabada la media vuelta del back-taxi: gas uno, gas
   * ocho centésimas, gas una décima, y así hasta estar en el eje. «Hay que
   * rodar un poco antes de que los motores respondan, eso es desaprovechar
   * pista» (captura 131). Lo que el tope impide es seguir recto mientras la
   * raya gira, no corregir el eje con el avión ya mirando pista abajo: eso lo
   * hace la ayuda con el avión corriendo.
   */
  private miraLaPista(enPista: boolean, desalineado: number): boolean {
    const mira =
      enPista &&
      (Math.abs(desalineado) < MIRANDO_LA_PISTA ||
        (this.yaMiraLaPista && Math.abs(desalineado) < YA_DIO_LA_VUELTA));
    this.yaMiraLaPista = mira;
    return mira;
  }

  /** Si en el paso anterior el morro ya miraba a la pista. Ver `miraLaPista`. */
  private yaMiraLaPista = false;

  /** Hasta dónde se pintó la raya la última vez, m de ruta. Ver `encender`. */
  private pintadaHasta = Infinity;

  /**
   * **Hasta dónde se pinta la raya**, m de ruta: entera, salvo en el
   * back-taxi.
   *
   * La raya del back-taxi es una sola ruta que va y vuelve —pista abajo hasta
   * el sitio de dar la vuelta, la media vuelta y pista arriba otra vez hasta
   * donde se despega— y se pintaba entera desde el principio. Vista al entrar
   * en la pista, eran dos rayas: la de ida curvándose hacia un lado y la de
   * vuelta, por el eje, hacia el otro y con la diana al final. «Esto es un lío
   * de líneas», en Mariscal Estigarribia con el JAZ 120 (captura 130). Se
   * pinta lo que toca ahora, que es un tramo: hasta acabar la media vuelta y
   * un trozo de lo que viene, para saber hacia dónde; dada la vuelta, el resto.
   */
  private hastaDondeSePinta(): number {
    /*
     * **Y hasta donde se espera a otro, si viene de frente por una calle que
     * tiene él.** Las luces de eje que guían de verdad —el «follow the
     * greens»— se encienden por tramos y solo por delante de quien tiene el
     * camino libre: lo que se ve encendido es por donde se puede ir ya. Ver
     * `paradaPorElTramo`.
     */
    const espera = this.paradaPorElTramo();
    if (this.giroDelBackTaxi === null) return espera;
    return Math.min(espera, this.finDeLaMediaVuelta + VER_DESPUES_DE_LA_VUELTA);
  }

  /**
   * Dónde acaba la media vuelta de la raya de ahora, m de ruta, si la tiene:
   * el primer tramo que mira hacia donde se despega después de haber ido al
   * revés. `Infinity` si no da ninguna. Se mide al pintar.
   */
  private finDeLaMediaVuelta = Infinity;

  private medirLaMediaVuelta(): void {
    this.finDeLaMediaVuelta = Infinity;
    const ruta = this.rutaMundo;
    const [fx, fz] = delante(this.pista.heading);
    let alReves = false;
    let recorrido = 0;
    for (let i = 0; i < ruta.length - 1; i++) {
      const dx = ruta[i + 1]![0] - ruta[i]![0];
      const dz = ruta[i + 1]![1] - ruta[i]![1];
      const l = Math.hypot(dx, dz);
      if (l > 1e-6) {
        const hacia = (dx * fx + dz * fz) / l;
        if (hacia < -0.5) alReves = true;
        else if (alReves && hacia > Math.cos(Math.PI / 6)) {
          this.finDeLaMediaVuelta = recorrido;
          return;
        }
      }
      recorrido += l;
    }
  }

  /** Dibuja la ruta en el suelo, y una diana donde termina. */
  private pintar(): void {
    for (const hijo of [...this.grupo.children]) {
      this.grupo.remove(hijo);
      const m = hijo as Mesh;
      m.geometry?.dispose();
      (m.material as { dispose?: () => void })?.dispose?.();
    }
    this.luces = null;
    if (this.rutaMundo.length < 2) return;

    /** De la velocidad que toca al color que se pinta. */
    const colorDe = (v: number): readonly [number, number, number] =>
      v < 3.5 ? ROJO : v < 7.5 ? AMBAR : VERDE;

    /*
     * **Una sola tira, cosida por los vértices.**
     *
     * Antes era un rectángulo suelto por tramo, cada uno con sus extremos
     * cortados en perpendicular a su propia dirección. En recta no se nota; en
     * un codo, los dos rectángulos se encuentran en ángulo y dejan una cuña de
     * asfalto por fuera y un solape por dentro. Eso es lo que se veía: «fíjate
     * en cómo se quiebra a veces». No era un fallo de los datos ni del terreno,
     * era la costura.
     *
     * El arreglo es el inglete de toda la vida: en cada vértice el borde se
     * desplaza por la **bisectriz** de los dos tramos, y se alarga lo justo
     * —`1/cos(θ/2)`— para que la esquina exterior cierre. El tope de dos y
     * medio es para que un giro casi en horquilla no dispare una púa de
     * cincuenta metros.
     */
    const n = this.rutaMundo.length;
    const bordes: { ix: number; iz: number; dx: number; dz: number }[] = [];
    for (let i = 0; i < n; i++) {
      const previo = this.rutaMundo[Math.max(0, i - 1)]!;
      const actual = this.rutaMundo[i]!;
      const siguiente = this.rutaMundo[Math.min(n - 1, i + 1)]!;

      /** La normal a la izquierda de un tramo, o `null` si el tramo es nulo. */
      const izquierdaDe = (a: Punto, b: Punto): Punto | null => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return l < 1e-6 ? null : [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      };
      const n1 = izquierdaDe(previo, actual);
      const n2 = izquierdaDe(actual, siguiente);
      const base = n1 ?? n2;
      if (!base) {
        bordes.push({ ix: actual[0], iz: actual[1], dx: 0, dz: 0 });
        continue;
      }

      const sx = (n1?.[0] ?? base[0]) + (n2?.[0] ?? base[0]);
      const sz = (n1?.[1] ?? base[1]) + (n2?.[1] ?? base[1]);
      const l = Math.hypot(sx, sz);
      const bx = l < 1e-6 ? base[0] : sx / l;
      const bz = l < 1e-6 ? base[1] : sz / l;
      // Cuánto hay que alargar por la bisectriz para que la esquina cierre.
      const coseno = Math.max(0.4, bx * base[0] + bz * base[1]);
      const escala = Math.min(2.5, 1 / coseno) * (ANCHO / 2);
      bordes.push({
        ix: actual[0],
        iz: actual[1],
        dx: bx * escala,
        dz: bz * escala,
      });
    }

    const pos = new Float32Array(n * 2 * 3);
    const col = new Float32Array(n * 2 * 3);
    const indices: number[] = [];
    for (let i = 0; i < n; i++) {
      const b = bordes[i]!;
      const c = colorDe(this.velocidades[i] ?? CRUCERO);
      // Izquierda y derecha del mismo vértice, en ese orden.
      const lados: readonly [number, number][] = [
        [b.ix + b.dx, b.iz + b.dz],
        [b.ix - b.dx, b.iz - b.dz],
      ];
      lados.forEach(([qx, qz], lado) => {
        const k = (i * 2 + lado) * 3;
        pos[k] = qx;
        // La cota se muestrea en cada esquina y no una vez por tramo: sobre una
        // pista con pendiente, una raya plana se entierra por un extremo.
        pos[k + 1] = this.cota(qx, qz) + ALTURA;
        pos[k + 2] = qz;
        // El color va **en los vértices**, no en el material: así la raya
        // entera sigue siendo una sola llamada de dibujo y a la vez cambia de
        // color a lo largo, que es de lo que se trata.
        col[k] = c[0];
        col[k + 1] = c[1];
        col[k + 2] = c[2];
      });
      if (i < n - 1) {
        const a = i * 2;
        indices.push(a, a + 2, a + 3, a, a + 3, a + 1);
      }
    }

    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new Float32BufferAttribute(col, 3));
    geo.setIndex(indices);
    /*
     * **Sin sombrear**, como una luz: la raya se ve igual con el sol de cara
     * que de noche, y un material que se oscurece al atardecer justo cuando
     * se encienden las luces del aeropuerto es una guía que se apaga cuando
     * más falta hace.
     */
    const malla = new Mesh(
      geo,
      new MeshBasicMaterial({
        vertexColors: true,
        // Y un poco translúcida: la raya va encima del eje amarillo pintado
        // de la calle, y ése también se tiene que ver debajo.
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        // Gana siempre contra el asfalto, esté a la distancia que esté. Y con
        // menos prioridad que las letras del suelo: la ayuda va debajo de la
        // lección, no encima.
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
    );
    malla.name = "ruta";
    this.grupo.add(malla);

    this.luces = this.ponerLuces(colorDe, geo);
    this.encendidasHasta = NaN;
    this.medirLaMediaVuelta();

    /*
     * La diana del final: un aro, que se ve de lejos y no tapa nada.
     *
     * **Ni tan grande ni rojo, que las dos cosas estaban mal.** Eran
     * veinticuatro metros de diámetro —más del doble de la envergadura— y a
     * ras de suelo con la cámara detrás llenaban media pantalla al llegar; y
     * encima tapaban una banda de tres metros de las marcas de puesto de la
     * fotografía, o la doble raya de espera cuando la ruta acaba ahí, que es
     * justo lo que hay que aprender a respetar.
     *
     * Y el rojo ya está cogido. En este juego significa «pará» o «esto salió
     * mal»: la lámpara de la torre, el aro de la senda que se escapó, el
     * extremo donde se acaba la pista. Premiar la llegada con un rojo gigante
     * es enseñar dos cosas contrarias con el mismo color, en un juego que se
     * apoya en el color justamente para no tener que escribir.
     *
     * Ahora es del tamaño de la envergadura y del mismo ocre que los aros de
     * la senda cuando todavía te faltan: «esto es lo que te queda». Quien dice
     * «pará aquí» es el señor de los bastones, que para eso está.
     */
    const fin = this.rutaMundo[this.rutaMundo.length - 1]!;
    const aro = new Mesh(
      new RingGeometry(5, 6.4, 32),
      new MeshBasicMaterial({
        color: 0xdd923f,
        transparent: true,
        opacity: 0.8,
        polygonOffset: true,
        polygonOffsetFactor: -5,
        polygonOffsetUnits: -5,
      }),
    );
    aro.rotation.x = -Math.PI / 2;
    aro.position.set(fin[0], this.cota(fin[0], fin[1]) + ALTURA + 0.02, fin[1]);
    aro.name = "diana";
    this.grupo.add(aro);
    // Encendida al final, con la diana ya puesta: ver `hastaDondeSePinta`.
    this.encender();
  }
}

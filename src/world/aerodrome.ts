/**
 * De `.aero.json` a geometría: un aeródromo real, dibujado.
 *
 * Lo que sale del extractor es una lista de polilíneas y polígonos en metros
 * sobre plano local. Aquí se convierte en algo que se puede sobrevolar.
 *
 * ## Por qué se fusiona todo
 *
 * Silvio Pettirossi tiene **54 calles de rodaje y 21 plataformas**. Dibujadas
 * una a una son setenta y cinco mallas, setenta y cinco llamadas de dibujo, y
 * una tablet de gama media no lo aguanta. Se fusiona por tipo de superficie:
 * el aeropuerto entero cabe en dos o tres llamadas.
 *
 * El presupuesto es **≤50.000 triángulos y ≤12 llamadas de dibujo** por
 * aeródromo, y hay una prueba que lo comprueba con el aeropuerto real.
 *
 * ## La pendiente
 *
 * La pista no es plana. La de Asunción cae trece metros de un umbral al otro
 * —un 0,39 %— y la de Tenerife dieciséis. Eso se nota al aterrizar, así que
 * el pavimento se construye interpolando entre las elevaciones reales de los
 * dos umbrales en vez de tumbarlo todo a una cota.
 */

import { UNA_PASADA } from "./una-pasada";
import type { DelAip } from "./puestos-del-aip";
import { encogerConLaDistancia, lucesDeDosCaras } from "./material-de-luces";
import { queSeVeaDeLejos, segarLaPista } from "./pista-de-hierba";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  BoxGeometry,
  CylinderGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  CanvasTexture,
  MeshBasicMaterial,
  SphereGeometry,
  Group,
  Mesh,
  MeshLambertMaterial,
  DoubleSide,
  ExtrudeGeometry,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector2,
  type ColorRepresentation,
} from "three";
import { RESALTE } from "./terrain";
import { sinTemblor } from "./sin-temblor";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { partirLoLargo } from "./curvatura";
import { alturaDelPavimento } from "./mapa-del-pavimento";
import { letreroAtlasTexture, numberTexture } from "./runway-markings";
import { laRedonda } from "./luces-de-posicion";
import { laDibujaLaGranja } from "./granja";
import { esDura } from "./superficie";
import { ANCHO_RODADURA } from "./ancho-de-rodadura";
import { umbralPublicado } from "./umbrales-publicados";
import { ayudasVisuales, lucesDePistaPublicadas, separacionDelBorde } from "./sendas-publicadas";
import { origenDeLaSendaVisual, type AyudaVisual } from "./sitio-del-papi";
import {
  LARGO_DE_LA_BARRA,
  LARGO_DEL_PUNTO_DE_VISADA,
  marcasDeLaZonaDeToma,
  puntoDeVisada,
} from "../flight/toma-larga";
import { TramosCercanos } from "./calle-mas-cercana";
import { cotaEnElPerfil, nudosDelPerfil } from "./perfil-de-la-pista";

/**
 * Lo más corto que puede medir algo para que cuente como pista, m.
 *
 * Quinientos. OpenStreetMap trae trozos sueltos etiquetados como pista —en
 * Lanzarote, noventa metros con los mismos umbrales que la buena; en La Palma
 * y en Mariscal Estigarribia, ochenta y cero— y son restos del trazado, no
 * pistas. La más corta del juego mide novecientos.
 */
const PISTA_DE_VERDAD = 500;

/** Lo que mide una pista de umbral a umbral, o de punta a punta del eje. */
function largoDePista(pista: Pista): number {
  const c = pista.centerline;
  const a = c[0];
  const b = c[c.length - 1];
  if (!a || !b) return 0;
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

/** Un punto en metros sobre el plano local del aeródromo. */
export type Punto = readonly [number, number];

export interface Umbral {
  /** La punta de la pista por esta cabecera. */
  readonly xy: Punto | null;
  /** La cota del umbral (AD 2.12), que está a `displacedM` de la punta. */
  readonly elevM: number | null;
  readonly headingTrue: number | null;
  readonly displacedM: number;
  /**
   * La cota de la punta, si el AIP la publica (12.1 Perfil) y el umbral está
   * desplazado. Ver `perfil-de-la-pista.ts`.
   */
  readonly endElevM?: number | null;
}

export interface Pista {
  readonly ref: string;
  readonly widthM: number | null;
  readonly surface: string | null;
  readonly lit: boolean;
  readonly centerline: readonly Punto[];
  readonly thresholds: Record<string, Umbral | null>;
  readonly magneticVariation: number | null;
}

export interface Aerodrome {
  readonly id: string;
  readonly name: string;
  /**
   * Si es un campo particular, sin servicios de plataforma.
   *
   * **Lo que cambia es quién sale a buscarte.** En un aeropuerto hay un coche
   * de «sígame» y un señalero con bastones; en un campo de una granja no hay
   * nada de eso — «me sale hasta el coche follow-me, que está bien que salga,
   * pero en un aeródromo particular es raro»—. Y tiene razón: ese coche existe
   * porque hay cincuenta calles y aviones grandes moviéndose, no porque sí.
   */
  readonly privado?: boolean;
  /**
   * Si es un aeródromo público **sin nadie en la radio**: ni torre ni
   * servicio de información de vuelo.
   *
   * Existe por Ayolas. Es de la DINAC y lo administra Yacyretá, tiene mil
   * ochocientos cincuenta metros de asfalto, y en el AIP no tiene ninguna
   * dependencia de tránsito aéreo: se mira la manga, se mira la pista y se
   * decide, como en la pista de casa. Lo que no tiene de la pista de casa es
   * lo de casa: ni la bici de quien te sale a buscar ni el «volvé a casa».
   * Por eso va aparte de `privado`, y lo que es de la radio pregunta por los
   * dos a la vez. Ver `sinTorre`.
   */
  readonly sinTorre?: boolean;
  /**
   * Si quien contesta en la radio es un **AFIS** y no una torre: el servicio
   * de información de vuelo de aeródromo.
   *
   * Un AFIS **no autoriza**. No hay «cleared for take-off» ni «cleared to
   * land», ni lámpara verde o roja: da la pista en uso, el viento y el tráfico
   * que conoce —«pista libre», «sin tráfico conocido»—, y quien vuela decide.
   * Es lo que hay en Pilar, Pedro Juan Caballero, Mariscal Estigarribia y
   * Concepción según el AIP de la DINAC (AD 2, «Instalaciones de
   * comunicaciones ATS»), y en La Gomera según el de España. El Hierro es
   * torre entre semana y AFIS el fin de semana, y va con torre: ver su nota.
   * Ver `esAfis` y `EN_UN_AFIS` en `audio/torre.ts`.
   */
  readonly afis?: boolean;
  /**
   * **Si el campo embarca por pasarela**, con de dónde sale el dato.
   *
   * Es lo que separa un puesto de contacto —morro a la terminal, pasarela a la
   * puerta, y de ahí se sale empujado por un tractor— de uno de plataforma, del
   * que un reactor sale de frente. OpenStreetMap lo trae a medias: preguntado
   * el 10-11-2026, solo Pettirossi, Lanzarote y Fuerteventura tenían sus
   * pasarelas dibujadas, y Gran Canaria y los dos de Tenerife, que las tienen,
   * ninguna. Así que va escrito a mano, con la cita, como
   * `salidasPorInterseccion`. Sin él,
   * el campo no tiene pasarelas: en La Gomera, Ayolas o Cuatro Vientos un
   * reactor aparcaba junto al edificio y salía empujado de una pasarela que no
   * existe. Ver `edificiosDePasarela` en `remolque.ts` y el ADR 0025.
   */
  readonly pasarelas?: { readonly hay: boolean; readonly fuente: string };
  /**
   * Si alrededor de la pista hay una granja: la casa, los potreros, el
   * ganado. Entonces la casa, el galpón y el hangar del fichero los dibuja
   * ella, con su tejado y su corredor, y no como prismas de aeropuerto. Ver
   * `world/granja.ts`.
   */
  readonly granja?: boolean;
  /**
   * **Lo que dice su AIP de despegar desde una intersección**, con la cita.
   *
   * No es de OpenStreetMap: es de la publicación de información aeronáutica
   * del campo, y va escrito a mano en su fichero con la frase tal cual y de
   * dónde sale. Donde `permitidas` es `false` se despega siempre desde la
   * cabecera, con la pista entera. Sin el dato, se permiten, que es lo que
   * dicen casi todos los AIP callando. Ver `salidasPorInterseccion` en
   * `plan-de-vuelo.ts`.
   */
  readonly salidasPorInterseccion?: {
    readonly permitidas: boolean;
    /**
     * Si solo desde algunas calles, cuáles, por su nombre. En Los Rodeos, la
     * E-2 y la E-4; en La Gomera, la A.
     */
    readonly soloDesde?: readonly string[];
    /**
     * **La TORA que publica desde cada intersección**, m, por cabecera y por
     * calle: las filas «12 INT E-2» de su AD 2.13. Si está, solo se sale por
     * intersección desde las que tienen cifra para la cabecera en uso, y con
     * esa cifra. Ver `desdeLaInterseccion` en `salidas-por-interseccion.ts`.
     */
    readonly tora?: Readonly<Record<string, Readonly<Record<string, number>>>>;
    /** La frase del AIP, tal cual, y de dónde. */
    readonly fuente: string;
  };
  /**
   * **Por dónde no deja rodar su AIP con más de una envergadura** (H79), con la cita: las
   * «restricciones de rodaje» de la casilla 20 del AD 2. Cada una, los metros de envergadura a
   * partir de los que vale y por dónde: la calle de una letra (`calle`) o la que va por una línea
   * (`por`), en los metros de la ficha. El buscador la encarece como un paso en el que no cabe el
   * ala: ver `construirGrafo` en `rodaje.ts`. Va escrito a mano en el fichero del campo.
   */
  readonly restriccionesDeRodaje?: readonly {
    readonly masDeM: number;
    readonly calle?: string;
    readonly por?: readonly Punto[];
    /** La frase del AIP, tal cual, y de dónde. */
    readonly fuente: string;
  }[];
  readonly origin: { readonly lat: number; readonly lon: number };
  readonly elevationM: number | null;
  readonly runways: readonly Pista[];
  readonly taxiways: readonly {
    readonly ref?: string | null;
    readonly widthM: number | null;
    readonly path: readonly Punto[];
    /**
     * **Si no es más que una raya pintada en la losa** (H97): las calles de una plataforma que no tienen asfalto
     * ni luces propias, como la U1, la U2 y la U3 de la aviación general de Tenerife Sur, y las líneas por las que
     * se entra y se sale de sus puestos. Se rueda por ellas y se pinta su eje; la losa es la de la plataforma, y
     * no llevan balizas azules: ahí su carta da «balizas reflectantes en el lado oeste» (AD 2-GCTS PDC 1.1).
     */
    readonly soloPintada?: boolean;
    /**
     * **Si se pinta tal como está trazada, sin quitarle el temblor** (H149): la raya del AG1 de Los Rodeos, trazada
     * sobre la ortofoto, da una vuelta de 7,9 m de radio y acaba con una esquina a 5,7 m de la parada, y el
     * quitatemblores, que deja pasar dos metros y medio, se comía la esquina y pintaba la raya 2,6 m más corta. La
     * ruta de quien llega va por ella tal cual (`porSuVuelta` en `plan-de-vuelo.ts`), y la pintura, igual.
     */
    readonly talCual?: boolean;
    /** De dónde sale, si se puso a mano. Con `manual`, la extracción la conserva. */
    readonly fuente?: string;
  }[];
  readonly aprons: readonly {
    readonly polygon: readonly Punto[];
    /**
     * De qué está hecha, si el fichero lo dice.
     *
     * OpenStreetMap muchas veces no lo dice —las plataformas de Tenerife y
     * Asunción vienen sin ello— y entonces manda la pista: un campo cuya pista
     * es de hierba tiene la plataforma de hierba, y uno con pista de asfalto la
     * tiene de hormigón. Ver `world/superficie.ts`.
     */
    readonly surface?: string | null;
  }[];
  /**
   * **Las plataformas que OpenStreetMap no dibuja y la carta de puestos del AIP, sí** (H81), con
   * la carta y de dónde sale su contorno. Van escritas a mano en el fichero del campo, aparte de
   * las de OpenStreetMap, y `conPlataformasCosidas` las junta con ellas: se dibujan, se ruedan y
   * se miden igual, porque son plataforma.
   */
  readonly plataformasDeducidas?: readonly {
    readonly nombre: string;
    readonly polygon: readonly Punto[];
    readonly surface?: string | null;
    readonly fuente: string;
  }[];
  readonly buildings: readonly {
    readonly heightM: number | null;
    readonly polygon: readonly Punto[];
    /**
     * Qué clase de edificio dice OpenStreetMap que es.
     *
     * Hace falta por uno en concreto: **`roof`**, que no es un edificio sino
     * un tejado sobre pilares —las marquesinas de la plataforma, el techo del
     * surtidor, el pasillo cubierto—. Se dibujan, porque están ahí, pero no
     * paran a un avión: ponerles pared pone muros invisibles justo donde hay
     * que rodar. Ver dónde se apuntan los bultos, en `game.ts`.
     */
    readonly kind?: string | null;
    /**
     * De dónde sale, si no es de la extracción: la nave grande de la terminal de Tenerife Sur, que en
     * OpenStreetMap no está y se trazó sobre la ortofoto del PNOA (H87). Con `manual`, la extracción la conserva.
     */
    readonly fuente?: string;
  }[];
  readonly windsocks: readonly Punto[];
  /**
   * Los helipuertos del campo: el círculo con la hache pintado en el suelo.
   *
   * Se extraían desde el principio —`aeroway=helipad`— y hasta ahora se
   * tiraban por el camino, porque aquí no estaban declarados. Son datos de
   * verdad y se ven desde el aire: Lanzarote tiene tres, Tenerife Sur tres,
   * Silvio Pettirossi dos.
   *
   * Se dibujan ya, aunque todavía no haya helicópteros que se posen en ellos,
   * por lo mismo que se dibujan las mangas y los letreros de calle: **un
   * aeródromo se señaliza como se señaliza uno de verdad**. Y el día que
   * lleguen los helicópteros, el sitio donde van ya está.
   */
  readonly helipads?: readonly Punto[];
  /**
   * **Los helipuertos puestos a mano**, con su fuente, que OpenStreetMap no trae:
   * el del Ejército de Tierra junto a Los Rodeos (GCXM), de donde sale el Super
   * Puma, está publicado en el AIP y no dibujado en el mapa. La extracción los
   * conserva, como las pasarelas. Van delante de los de OpenStreetMap: ver
   * `helipuertosDe`.
   */
  readonly helipuertosAMano?: {
    readonly puntos: readonly Punto[];
    readonly fuente: string;
    /** El indicativo del helipuerto, si tiene uno propio en el AIP. */
    readonly oaci?: string;
  };
  /**
   * **Las luces de pista puestas a mano**, con su fuente: si cada pista, por
   * su `ref`, tiene luces, cuando lo publica el AIP y las dos fuentes de la
   * extracción no lo traen. Pedro Juan Caballero salía sin ninguna y su AIP
   * le publica las de borde, de umbral, de final y de rodaje. La extracción
   * las conserva y las copia a `lit`: ver `scripts/osm-a-aerodromo.mjs`.
   */
  readonly lucesAMano?: {
    readonly pistas: Readonly<Record<string, boolean>>;
    readonly fuente: string;
  };
  /**
   * Dónde para un avión que rueda antes de pisar la pista.
   *
   * `source` dice si el dato está medido o calculado, y no es un detalle
   * administrativo: Tenerife Norte trae trece mapeados en OpenStreetMap y
   * Silvio Pettirossi ninguno —que no significa que no existan, significa que
   * nadie los ha dibujado—. Los que faltan se deducen de dónde cada calle de
   * rodaje llega a la pista, y se marcan, porque un dato calculado que se hace
   * pasar por medido es peor que no tenerlo.
   */
  readonly holdingPositions: readonly {
    readonly xy: Punto;
    readonly ref: string | null;
    readonly runway?: string | null;
    readonly source: "osm" | "derivado";
  }[];
  /** Los puestos de estacionamiento, numerados. De aquí sale y aquí vuelve. */
  readonly parkingPositions?: readonly {
    readonly ref: string | null;
    readonly xy: Punto;
    /**
     * **La línea de entrada pintada**, de fuera hacia la parada: el último punto es
     * `xy`. Es la raya sobre la que se aparca, con el morro a la pasarela, y manda
     * sobre la ruta para poner el avión en el puesto (H60, `rumboEnElPuesto`). Solo
     * en los puestos que la tienen en OpenStreetMap. Ver `entradasDeOsm` en
     * `scripts/puestos-de-osm.mjs`.
     */
    readonly entrada?: readonly Punto[];
    /**
     * Si esa línea no está en OpenStreetMap y es la paralela a las de los dos puestos con los
     * que la carta lo da por incompatible: el T7 de Lanzarote (H75, `lineaEntreIncompatibles`
     * en `scripts/puestos-del-aip.mjs`). O, en un campo del que OpenStreetMap no trae ninguno, la
     * que dibuja la carta, del eje de su calle a la parada: Fuerteventura (H85, `DE_LA_CARTA`).
     */
    readonly entradaDeducida?: boolean;
    /**
     * **Lo que publica el AIP del puesto**: cómo se sale, el mayor avión que admite y si
     * es de contacto (H60f). En los campos españoles con cartas PDC y en Silvio Pettirossi
     * (H83). Ver `world/puestos-del-aip.ts` y `scripts/puestos-del-aip.mjs`.
     */
    readonly aip?: DelAip;
  }[];
  /** De dónde sale `aip` de los puestos: la fuente, cuándo se leyó y cada hoja con su fecha (WEF). */
  readonly aipPuestos?: {
    readonly fuente: string;
    readonly url: string;
    readonly leido: string;
    readonly cartas: readonly { readonly carta: string | null; readonly wef: string | null }[];
    /**
     * De dónde sale qué puestos tienen pasarela (`aip.pasarela`), donde la carta no lo dice (H87): la
     * ortofoto, el mes de la foto y cuándo se leyó. Puesto a puesto, en `data/aerodromes/aip/pasarelas.json`.
     */
    readonly pasarelas?: { readonly fuente: string; readonly url: string; readonly foto: string; readonly leido: string };
    /** De dónde sale el APROAR de los que no lo llevan en su tabla, si lo da la casilla 20 para todos (H88). */
    readonly aproar?: string;
    /** Y las puertas de plataforma que esa casilla manda dejar libres al empujar, por su letra: «leaving apron gates "D" free» (H88). */
    readonly puertasLibres?: readonly string[];
    /** De dónde salen `salePor` y `llegaPor` de los puestos, si los llevan (H85). */
    readonly rodaje?: string;
    /** Y las calles de la plataforma, por su letra: las que se toman solo si la ruta las nombra. Ver `grafoPorSusCalles`. */
    readonly callesDePlataforma?: readonly string[];
    /**
     * **Por qué puertas se deja la plataforma, si el AIP manda dejarla por la primera** (H95): «aircraft
     * shall proceed to the threshold in use through the first available apron gate» (AD 2-GCTS, casilla
     * 20.3.2.1). La calle por la que se rueda dentro de ella y las puertas a la paralela, por su letra en
     * la ficha. Ver `porLaPrimeraPuerta` en `rodaje.ts`.
     */
    readonly primeraPuerta?: { readonly calle: string; readonly puertas: readonly string[] };
    /** De dónde sale qué puestos son de aviación general, si no es de la columna de la tabla (H97). */
    readonly general?: string;
    /** De dónde sale cuándo cierran por la tarde los que lo hacen (H154): ver `cierra` en `puestos-del-aip.ts`. */
    readonly deNoche?: string;
    /**
     * **De qué puestos sale quien se va por sus medios**, sin tractor, donde de los puestos de la ficha casi todos
     * son de salida en retroceso y ninguno es de aviación general (H97): en La Palma, el 12 y el 14; en Los Rodeos,
     * el 17 y el 19, por la F (H103); su aviación general está en la ficha desde la H105, y a ella van las
     * avionetas. Ver `dePorSusMedios`.
     */
    readonly porSusMedios?: { readonly puestos: readonly string[]; readonly fuente: string };
    /**
     * **De qué puestos se sale marcha atrás con los motores, y quién** (H165): en Los Rodeos, los «R» con la
     * observación (1) de la PDC 1.3, y los turbohélices hasta el AT72 (casilla 20.1.2 H). Ver `salePorPotencia`.
     */
    readonly porPotencia?: { readonly hasta: string; readonly fuente: string };
    /** De dónde salen los puestos de OpenStreetMap puestos en su punto publicado con la raya de su rumbo (H167). */
    readonly deSuRumbo?: string;
    /** Y por qué se quitaron los de OpenStreetMap que el AIP no publica (H167). */
    readonly noPublicados?: string;
    /**
     * **Los puestos de al lado en los que no se maniobra a la vez** (H97): «simultaneous arrival/departure
     * manoeuvres from adjacent stands J1 and G2 (…) are incompatible» (AD 2-GCTS, casilla 20.3.2). Ver
     * `nuncaALaVezCon`.
     */
    readonly nuncaALaVez?: { readonly parejas: readonly (readonly [string, string])[]; readonly fuente: string };
    /**
     * **Los puestos que no se usan a la vez** (H106): lo que dice la observación «INCOMP.» de cada uno en la tabla de
     * la PDC —en La Palma, el 12, «INCOMP. 10 (2), 11, 13, 14 (3), 15 (3)»—. No es solo no maniobrar a la vez, como
     * `nuncaALaVez`: con un avión en uno, el otro no se da. Las que una nota deja para un tipo, en `soloCon`: el avión
     * que tiene que estar en `en`, por su designador de la OACI. Sale de `scripts/puestos-del-aip.mjs`. Ver
     * `incompatiblesCon`.
     */
    readonly incompatibles?: {
      readonly parejas: readonly (readonly [string, string])[];
      readonly soloCon?: readonly {
        readonly pareja: readonly [string, string];
        readonly en: string;
        readonly tipos: readonly string[];
        readonly nota: string;
      }[];
      readonly fuente: string;
    };
  };
  /**
   * Las ayudas **visuales** de OpenStreetMap: PAPI, VASI, luces de aproximación.
   *
   * `tipo` es el valor de `aeroway=navigationaid`, y es lo único que las hace
   * servibles: un nodo sin valor no dice qué es. Medido en los cuatro
   * aeródromos que volamos: La Palma trae dieciséis y los dieciséis dicen
   * `papi`; Cuatro Vientos trae uno; Tenerife Norte trae veinticinco **sin
   * valor ninguno** —y no son PAPI, son una barra cruzada de luces de
   * aproximación—; Asunción no trae ninguno.
   *
   * Por eso el `tipo` no se adivina. Ver `world/aproximacion.ts`.
   */
  readonly visualAids?: readonly {
    readonly tipo: string | null;
    readonly xy: Punto;
  }[];
}

/**
 * Si en este campo **no hay torre que conteste**: el particular, sin nadie,
 * y el público sin servicio de tránsito aéreo. Ver `Aerodrome.sinTorre`.
 *
 * Es la pregunta de la radio, de la lámpara y del tráfico, y se hace aquí
 * para que las dos razones no se tengan que acordar en cada sitio: la
 * primera vez que hizo falta la segunda había catorce preguntas por
 * `privado` repartidas por el juego.
 *
 * **Y donde no hay aeródromo, tampoco hay torre.** Los escenarios inventados
 * —el valle y el Chaco— tienen una pista en medio del campo y nada más: ni
 * fichero, ni AIP, ni nadie en la radio. Esta pregunta decía que sí había
 * torre, porque solo miraba las dos razones de un aeródromo que existe, y en
 * los vuelos del Chaco sonaba la frecuencia de un campo —el «buenos días» de
 * otro avión, la torre mandándole esperar— sin un solo avión a la vista. El
 * banco ya lo sabía: su `conFrecuencia` preguntaba aparte si había aeródromo.
 */
export function sinTorre(
  aero: Pick<Aerodrome, "privado" | "sinTorre"> | null | undefined,
): boolean {
  return !aero || aero.privado === true || aero.sinTorre === true;
}

/**
 * Si en este campo contesta un AFIS y no una torre. Ver `Aerodrome.afis`.
 *
 * Un campo sin nadie en la radio no es AFIS aunque lo diga el fichero: lo que
 * no hay no puede informar.
 */
export function esAfis(
  aero: Pick<Aerodrome, "privado" | "sinTorre" | "afis"> | null | undefined,
): boolean {
  return !!aero && aero.afis === true && !sinTorre(aero);
}

/*
 * La anchura por defecto de una calle de rodaje vive en su propio fichero, sin
 * dependencias: la usan también los escenarios **al cargarse**, y este fichero
 * y el de los escenarios se importan en círculo. Ver `ancho-de-rodadura.ts`.
 */
export { ANCHO_RODADURA };

/**
 * ¿Pisa asfalto el avión, o está en la hierba?
 *
 * Pista, calle de rodaje o plataforma. Es la pregunta de verdad del rodaje —lo
 * que se ve por la ventanilla y lo que nota quien juega—, y hasta ahora solo se
 * podía contestar mirando. Los bancos medían metros de desvío de la raya, que
 * es un número relacionado pero no el mismo: una plataforma es ancha y treinta
 * metros de desvío ahí siguen siendo asfalto, mientras que en una calle de
 * veintitrés metros doce ya son hierba.
 *
 * `margen` ensancha **las pistas y las calles** para preguntar por el ala en
 * vez de por el eje del avión. **Las plataformas no**: con ellas solo se mira
 * si el punto está dentro del polígono, con margen o sin él. Y así se queda,
 * porque de ese borde exacto dependen el tráfico —por dónde rueda y dónde se
 * para: con el margen también en las plataformas, en Los Rodeos la raya verde
 * dejaba de rodear a los aviones parados, ver `trafico-en-tu-calle.test.ts`—,
 * las aves y la fauna. Para saber si hay pavimento cerca, plataformas
 * incluidas —lo que necesita el aplanado del recinto—, está
 * `cercaDelPavimento`.
 */
/**
 * Si un punto cae sobre **la pista** —no sobre cualquier asfalto—.
 *
 * Hace falta para lo contrario de lo que suele hacer falta: para **quitar**
 * cosas de ahí. En una pista en uso no hay nada que no sea de la pista, y lo
 * que se colaba eran las luces azules de calle de rodaje: OpenStreetMap
 * dibuja las salidas rápidas hasta el eje de la pista, así que las luces
 * calculadas de sus bordes acababan cruzándola.
 *
 * Contado jugando, con foto de noche en Los Rodeos: «luces cruzando la
 * pista». Y el azul dice «esto no es pista», así que cruzarla con azules
 * enseña justo lo contrario de lo que enseñan.
 *
 * `margen` ensancha la pista: para quitar algo conviene pasarse un poco, que
 * una bombilla pegada al borde tampoco está.
 */
export function sobreLaPista(
  aero: Aerodrome,
  p: Punto,
  margen = 0,
): boolean {
  for (const pista of aero.runways)
    if (aLaPolilinea(p, pista.centerline) < (pista.widthM ?? 45) / 2 + margen)
      return true;
  return false;
}

export function enElPavimento(aero: Aerodrome, p: Punto, margen = 0): boolean {
  for (const pista of aero.runways)
    if (aLaPolilinea(p, pista.centerline) < (pista.widthM ?? 45) / 2 + margen)
      return true;
  for (const calle of aero.taxiways)
    if (
      aLaPolilinea(p, calle.path) <
      (calle.widthM ?? ANCHO_RODADURA) / 2 + margen
    )
      return true;
  for (const plataforma of aero.aprons)
    if (dentroDelRecinto(p, plataforma.polygon)) return true;
  return false;
}

/**
 * **`enElPavimento`, para preguntar muchas veces en el mismo campo**, con su
 * margen o sin él. Contesta lo mismo, pregunta a pregunta: mira las mismas pistas,
 * calles y plataformas con las mismas cuentas, pero solo las que tienen el
 * punto dentro de su caja —la del eje ensanchada medio ancho, o la del
 * polígono—, que fuera de ella no puede caer dentro de ninguna. Es un «o»,
 * así que el orden no cambia nada.
 *
 * Existe por `puestosEnElPavimento`: los 425 puestos de Barajas contra sus
 * 756 calles eran una décima de segundo en la mesa al elegir la salida (ADR
 * 0028, enmienda H23a). Y el tráfico lo pregunta cada cinco metros de cada
 * camino: en Barajas, elegir su llegada eran dos décimas y media, casi todo
 * esto (ADR 0025, enmienda H95). Las cajas se hacen una vez por aeródromo y
 * margen.
 */
export function enElPavimentoDe(aero: Aerodrome, margen = 0): (p: Punto) => boolean {
  let porMargen = PAVIMENTO_CON_CAJAS.get(aero);
  if (!porMargen) PAVIMENTO_CON_CAJAS.set(aero, (porMargen = new Map()));
  const ya = porMargen.get(margen);
  if (ya) return ya;
  // Un milímetro de más: lo que se deja fuera tiene que estar fuera de verdad.
  const holgura = 1e-3;
  const piezas: { x0: number; y0: number; x1: number; y1: number; mira: (p: Punto) => boolean }[] = [];
  const caja = (puntos: readonly Punto[], ancho: number, mira: (p: Punto) => boolean): void => {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const [x, y] of puntos) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
    const m = ancho + holgura;
    piezas.push({ x0: x0 - m, y0: y0 - m, x1: x1 + m, y1: y1 + m, mira });
  };
  for (const pista of aero.runways) {
    const medio = (pista.widthM ?? 45) / 2;
    caja(pista.centerline, medio + margen, (p) => aLaPolilinea(p, pista.centerline) < medio + margen);
  }
  for (const calle of aero.taxiways) {
    const medio = (calle.widthM ?? ANCHO_RODADURA) / 2;
    caja(calle.path, medio + margen, (p) => aLaPolilinea(p, calle.path) < medio + margen);
  }
  for (const plataforma of aero.aprons)
    caja(plataforma.polygon, 0, (p) => dentroDelRecinto(p, plataforma.polygon));
  const dentro = (p: Punto): boolean => {
    for (const c of piezas)
      if (p[0] >= c.x0 && p[0] <= c.x1 && p[1] >= c.y0 && p[1] <= c.y1 && c.mira(p)) return true;
    return false;
  };
  porMargen.set(margen, dentro);
  return dentro;
}

const PAVIMENTO_CON_CAJAS = new WeakMap<Aerodrome, Map<number, (p: Punto) => boolean>>();

/**
 * ¿Hay pavimento a menos de `margen` metros? **Plataformas incluidas.**
 *
 * `enElPavimento` ensancha con su margen las pistas y las calles, pero no las
 * plataformas: con ellas solo mira si se está dentro. Para el ala y para el
 * tráfico eso está medido así, y cambiarlo cambia por dónde ruedan. Para
 * sostener el suelo no vale, y de ahí esta pregunta aparte.
 *
 * El aplanado del recinto sostiene lo que el mapa pone bajo el agua «si tiene
 * pavimento encima o a dos nudos», y lo preguntaba con `enElPavimento`. En
 * Gando la plataforma grande llega al mar por levante, y siete nudos de mar a
 * entre veinticuatro y cincuenta y seis metros de su borde se quedaron a la
 * cota del agua: la rejilla interpola hacia ellos dentro de la plataforma, el
 * suelo caía hasta veintisiete centímetros por metro y el avión iba dando
 * saltos al rodar. Ver «el mar se queda en el mar» en `flattenAerodrome`.
 */
export function cercaDelPavimento(aero: Aerodrome, p: Punto, margen: number): boolean {
  if (enElPavimento(aero, p, margen)) return true;
  for (const plataforma of aero.aprons)
    if (alContorno(p, plataforma.polygon) < margen) return true;
  return false;
}

/** Lo que dista un punto del borde de un polígono cerrado, m. */
function alContorno(p: Punto, poligono: readonly Punto[]): number {
  let mejor = Infinity;
  for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
    const [ax, ay] = poligono[j]!;
    const [bx, by] = poligono[i]!;
    const dx = bx - ax;
    const dy = by - ay;
    const l = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / l));
    mejor = Math.min(mejor, Math.hypot(p[0] - (ax + t * dx), p[1] - (ay + t * dy)));
  }
  return mejor;
}

/** Punto dentro de un polígono, por el número de cruces. */
function dentroDelRecinto(p: Punto, poligono: readonly Punto[]): boolean {
  let dentro = false;
  for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
    const a = poligono[i]!;
    const b = poligono[j]!;
    if (
      a[1] > p[1] !== b[1] > p[1] &&
      p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      dentro = !dentro;
  }
  return dentro;
}

/** Colores del pavimento. Mate, como el asfalto de verdad. */
const COLORES: Record<string, ColorRepresentation> = {
  // Gris de verdad, no tierra. El primer tono era cálido y bajo el sol de
  // mediodía leía como tierra roja: muy paraguayo y muy poco aeropuerto
  // internacional. El asfalto de una pista está gastado y es casi neutro.
  //
  // Y aclarado desde entonces, porque ahora **se ve junto al de la fotografía**
  // en el mismo encuadre: nuestro asfalto acaba donde acaba la pista y la foto
  // sigue. Con el gris casi negro de antes el borde era un escalón; con este,
  // que es el tono que trae la ortofoto, el corte se lee como lo que es —el
  // filo del pavimento— y no como un parche pegado encima.
  asphalt: 0x4e4f51,
  /*
   * **La rodadura, más clara que la pista.** No es un capricho: es lo que pasa
   * de verdad —una pista se tiñe de goma en las tomas y una calle de rodaje
   * no— y sobre todo es lo que hace que se distingan.
   *
   * Con las dos del mismo gris, la pista y su calle paralela pegada al lado se
   * leen desde la cabina como **una sola pista del doble de ancha**, con la
   * pintura ocupando solo la mitad. Se dijo tal cual: «media pista sin pintar».
   * Y no faltaba pintura ninguna: sobraba asfalto indistinguible.
   */
  rodadura: 0x5d6063,
  concrete: 0x646669,
  gravel: 0x5a5348,
  /*
   * **La hierba de la pista, segada: más clara que el pasto de alrededor.**
   *
   * Era un verde oscuro, más que el de la foto, y bastaba mientras alrededor
   * estaba la foto de Sentinel-2, más oscura todavía. Con los potreros de la
   * granja pintados alrededor, la pista pasó a ser una raya más oscura dentro
   * de un potrero del mismo tono. Y en una estancia es al revés: la franja se
   * ve de lejos **porque está segada**, más corta y más clara que el pasto.
   * Ver `HIERBA` en `granja.ts`, que es con lo que tiene que contrastar.
   */
  grass: 0x8a8f58,
  /** Las calles y la plataforma de un campo de hierba. Ver `createAerodrome`. */
  "hierba-segada": 0x717c46,
};

/** ¿Está este punto a menos de `margen` metros del asfalto de una pista? */
function cercaDeLaPista(aero: Aerodrome, p: Punto, margen: number): boolean {
  return aero.runways.some(
    (pista) =>
      aLaPolilinea(p, pista.centerline) < (pista.widthM ?? 45) / 2 + margen,
  );
}

/** Cuánto se corre la letra a un costado del eje, m. Ver `letreros`. */
const DESVIO_LETRERO = 8;

/** Cada cuánto se repite la letra a lo largo de una calle de rodaje, m. */
const PASO_LETRERO = 200;

/** Lado del cuadrado de un letrero de rodadura, m. Un rótulo de superficie de
 * verdad lleva la letra de unos cuatro metros de alto; aquí es algo mayor,
 * porque quien la lee tiene cuatro años y va mirando por una ventana. */
const LETRERO_LADO = 9;

/** Longitud mínima de una calle para que merezca rótulo, m. */
const LETRERO_MINIMO = 90;

/** Amarillo de rodadura. Es el color que dice «esto no es pista». */
const AMARILLO = 0xd8a521;

/**
 * Cómo se ponen las cosas planas unas encima de otras sin que se peleen.
 *
 * Subirlas no basta. El fondo de profundidad se reparte entre sesenta
 * centímetros y veintidós kilómetros, así que a doscientos metros ya no
 * distingue veinte centímetros: la pintura y el asfalto empiezan a ganar
 * alternativamente fotograma a fotograma y se ve **temblar el suelo con
 * parches**, que es exactamente como lo describió quien lo jugó.
 *
 * El desplazamiento de polígono resuelve eso de raíz: le dice a la tarjeta
 * gráfica «esta superficie va delante de aquella», sin depender de la
 * distancia. La altura se queda solo para que no se entierre de cerca.
 *
 * El orden, de abajo arriba: asfalto, pintura de pista, letras de rodadura.
 * La raya verde de la ruta va entre la pintura y las letras, porque la ayuda
 * no puede tapar la lección.
 */
/**
 * Con qué fuerza gana la pintura el empate contra el asfalto de debajo.
 *
 * **Tiene que ser más fuerte que la del pavimento**, y eso ahora importa. Al
 * poner nuestro asfalto sobre la fotografía hubo que darle su propio empujón
 * para ganarle a la foto, y se le dio uno mayor que este: el asfalto pasó a
 * taparle la pintura a sí mismo. Se veía exacto — el «30» estaba, y al llegar
 * el avión y mirarlo a ras de suelo, desaparecía.
 *
 * El orden es foto < pavimento < pintura, y hay que leerlo así de seguido.
 */
export const ENCIMA_PINTURA = {
  polygonOffset: true,
  polygonOffsetFactor: -3,
  polygonOffsetUnits: -9,
};
/** Y las letras y números por encima de la pintura, con el mismo orden. */
export const ENCIMA_LETRAS = {
  polygonOffset: true,
  polygonOffsetFactor: -6,
  polygonOffsetUnits: -15,
};

/**
 * Cuánto se levanta la pintura sobre el asfalto dibujado, m.
 *
 * **Dos centímetros, y eran veinte.** Los veinte eran para que la pintura no
 * quedara enterrada donde el pavimento, con sus triángulos grandes, se aparta
 * de la cota con la que se pintaba: diez centímetros en la pista de Los
 * Rodeos, cuarenta en una plataforma de Cuatro Vientos. El precio se veía en
 * cada puesto: la rueda que para encima de una línea se hundía veinte
 * centímetros en ella. Ahora la pintura se pone sobre el propio asfalto
 * dibujado —ver `sobreElAsfalto`—, así que no hay nada que salvar con altura;
 * de lejos no se pelea con él por el desplazamiento de polígono, que es lo
 * que ya lo resolvía (ver `ENCIMA_PINTURA`).
 */
export const PINTURA_ALTURA = 0.02;

/**
 * Y las letras y los números, otro poco por encima: van sobre la pintura, y
 * de lejos las ordena el desplazamiento de polígono, que es lo que manda ahí.
 * Ver `ENCIMA_LETRAS`.
 */
const ENCIMA_DE_LA_PINTURA = PINTURA_ALTURA + 0.03;

/** Lo más largo que puede ser un trozo de pintura sin apoyarse, m. */
export const LADO_DE_PINTURA = 6;

/**
 * Una pieza de pintura **sobre el asfalto que hay debajo**, con cada vértice a
 * la altura del pavimento dibujado en su sitio —`suelo`, ver
 * `alturaDelPavimento`— más lo que se levanta la pintura.
 *
 * Y las piezas de cuatro esquinas —rayas, bandas, barras, teclas de piano, que
 * son casi toda la pintura— se tienden como una rejilla de `LADO_DE_PINTURA`
 * metros: una raya de treinta metros hecha de dos triángulos no se apoya en el
 * asfalto más que por las puntas, y el pavimento de debajo dobla por en
 * medio. Medido con solo los vértices en su sitio, las bandas laterales de Los
 * Rodeos —tres kilómetros en dos triángulos— quedaban hasta treinta y siete
 * centímetros bajo el asfalto. Una rejilla y no una partición de triángulos:
 * partir en cuatro multiplicaba la pintura de la pista por cuatrocientos, y
 * partir por el lado más largo, por quince en las tiras largas; la rejilla
 * cuesta `2·L/6` triángulos por tira.
 *
 * Las figuras —flechas, puntas— son pequeñas y van con sus vértices.
 *
 * **Y todas las piezas de una malla, escritas de seguido** (ADR 0028, enmienda
 * H23c). Cada trozo era su propia geometría de three —su arreglo, sus
 * atributos, sus normales—, y al final se juntaban con `mergeGeometries`: en
 * Barajas, cincuenta y seis mil trozos de dos metros de amarillo, cada uno con
 * sus objetos, para tirarlos al juntar. Y la cota se preguntaba por cada
 * vértice de cada triángulo, seis por celda, cuando una celda solo tiene
 * cuatro esquinas y las comparte con las de al lado.
 *
 * Ahora la cota se pregunta una vez por esquina —la rejilla de una pieza tiene
 * `(n + 1)(m + 1)`—, la esquina que ya era de la pieza anterior se toma de
 * ella, y los vértices van al arreglo de la malla. **Da lo mismo al bit** que
 * pieza a pieza: el mismo punto da la misma cota, porque `suelo` no guarda
 * nada; los vértices salen en el mismo orden y se pasan a `Float32` igual; y
 * las normales las calcula three sobre esos mismos triángulos, que sin índice
 * no se miran entre sí —cada vértice lleva la de su cara—. Las piezas que no
 * son de cuatro esquinas traen las suyas, suavizadas con índice, y se ponen
 * encima. Lo comprueba `pintura-de-seguido.test.ts` en todos los campos,
 * contra la pieza a pieza.
 */
export class Pintura {
  /** Cuántas piezas se han puesto, aunque no tengan triángulos: con una, hay malla. */
  private piezas = 0;
  private pos = new Float32Array(3 * 6 * 256);
  private usado = 0;
  /** Las normales que no son las de la cara, y desde qué número van. */
  private readonly suyas: { desde: number; normales: ArrayLike<number> }[] = [];
  /** Las cuatro esquinas de la pieza anterior: x e y del contorno y su altura. */
  private antes: number[] = [];

  constructor(readonly suelo: (p: Punto) => number) {}

  private sitio(cuantos: number): void {
    if (this.usado + cuantos <= this.pos.length) return;
    let largo = this.pos.length * 2;
    while (largo < this.usado + cuantos) largo *= 2;
    const mayor = new Float32Array(largo);
    mayor.set(this.pos.subarray(0, this.usado));
    this.pos = mayor;
  }

  /** La altura de la pintura en una esquina, o la de la pieza anterior si era la misma. */
  private altura(q: Punto, previas: readonly number[]): number {
    for (let k = 0; k < previas.length; k += 3)
      if (previas[k] === q[0] && previas[k + 1] === q[1]) return previas[k + 2]!;
    return this.suelo(q) + PINTURA_ALTURA;
  }

  poner(contorno: readonly Punto[]): void {
    if (contorno.length !== 4) {
      const geo = desdePoligono(contorno, (q) => this.suelo(q) + PINTURA_ALTURA);
      if (!geo) return;
      // Como las de la rejilla, para que se puedan fundir con ellas en una sola
      // malla: sin índice y sin coordenadas de textura, que la pintura no lleva.
      const suelta = geo.toNonIndexed();
      const pos = suelta.getAttribute("position")!.array;
      this.sitio(pos.length);
      this.pos.set(pos, this.usado);
      this.suyas.push({ desde: this.usado, normales: suelta.getAttribute("normal")!.array });
      this.usado += pos.length;
      this.piezas++;
      this.antes = [];
      return;
    }
    const [a, b, c, d] = contorno as [Punto, Punto, Punto, Punto];
    // Los lados «largos» son a→b y d→c; los cortos, a→d y b→c.
    const largo = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - d[0], c[1] - d[1]));
    const corto = Math.max(Math.hypot(d[0] - a[0], d[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1]));
    const n = Math.max(1, Math.ceil(largo / LADO_DE_PINTURA));
    const m = Math.max(1, Math.ceil(corto / LADO_DE_PINTURA));
    const en = (i: number, j: number): Punto => {
      const s = i / n;
      const t = j / m;
      const ab: Punto = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
      const dc: Punto = [d[0] + (c[0] - d[0]) * s, d[1] + (c[1] - d[1]) * s];
      return [ab[0] + (dc[0] - ab[0]) * t, ab[1] + (dc[1] - ab[1]) * t];
    };
    // Las esquinas de la rejilla, con su altura: x, altura y z de cada una.
    const fila = m + 1;
    const esquinas = new Float64Array((n + 1) * fila * 3);
    const previas = this.antes;
    const deAhora: number[] = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const q = en(i, j);
        const borde = (i === 0 || i === n) && (j === 0 || j === m);
        const y = borde ? this.altura(q, previas) : this.suelo(q) + PINTURA_ALTURA;
        if (borde) deAhora.push(q[0], q[1], y);
        const k = (i * fila + j) * 3;
        esquinas[k] = q[0];
        esquinas[k + 1] = y;
        esquinas[k + 2] = -q[1];
      }
    this.antes = deAhora;
    // Mirando al cielo, se haya dado el contorno en el sentido que se haya
    // dado: la cuenta de siempre sobre el primer triángulo —esquinas 00, 10 y
    // 11—, con los mismos números.
    const e00 = 0;
    const e10 = fila * 3;
    const e11 = (fila + 1) * 3;
    const arriba =
      (esquinas[e10 + 2]! - esquinas[e00 + 2]!) * (esquinas[e11]! - esquinas[e00]!) -
      (esquinas[e10]! - esquinas[e00]!) * (esquinas[e11 + 2]! - esquinas[e00 + 2]!);
    const vuelta = arriba < 0;
    this.sitio(n * m * 18);
    const pos = this.pos;
    let w = this.usado;
    const vertice = (k: number) => {
      pos[w++] = esquinas[k]!;
      pos[w++] = esquinas[k + 1]!;
      pos[w++] = esquinas[k + 2]!;
    };
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const p00 = (i * fila + j) * 3;
        const p10 = ((i + 1) * fila + j) * 3;
        const p11 = p10 + 3;
        const p01 = p00 + 3;
        // Los dos triángulos de la celda, 00-10-11 y 00-11-01, con el segundo
        // y el tercer vértice cambiados si miraban al suelo.
        vertice(p00);
        vertice(vuelta ? p11 : p10);
        vertice(vuelta ? p10 : p11);
        vertice(p00);
        vertice(vuelta ? p01 : p11);
        vertice(vuelta ? p11 : p01);
      }
    this.usado = w;
    this.piezas++;
  }

  /** La malla de todas las piezas, o nada si no se puso ninguna. */
  geometria(): BufferGeometry | null {
    if (!this.piezas) return null;
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(this.pos.slice(0, this.usado), 3));
    geo.computeVertexNormals();
    const normal = geo.getAttribute("normal")!.array as Float32Array;
    for (const { desde, normales } of this.suyas) normal.set(normales, desde);
    return geo;
  }
}

/**
 * Y lo mismo para lo que ya viene hecho —las letras, los números—: cada
 * vértice sobre el asfalto dibujado. Se les da la rejilla al crearlos.
 */
function sobreElAsfalto(
  geo: BufferGeometry,
  suelo: (p: Punto) => number,
  alzado: number,
): BufferGeometry {
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, suelo([pos.getX(i), -pos.getZ(i)]) + alzado);
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** Blanco de pintura de pista. Gastado, no papel. */
const PINTURA = 0xd8d6cd;

const color = (superficie: string | null): ColorRepresentation =>
  COLORES[superficie ?? "asphalt"] ?? COLORES.asphalt!;

/**
 * Una cinta de pavimento a partir de un eje y una anchura.
 *
 * Los bordes se sacan desplazando cada punto perpendicularmente al tramo, y
 * en los vértices interiores se usa la bisectriz para que la junta no se abra
 * ni se monte. No hace falta más: una calle de rodaje no tiene curvas
 * cerradas y, cuando las tiene, OSM ya las trae partidas en tramos.
 */
/**
 * Mete puntos intermedios en una polilínea hasta que ningún tramo pase de
 * `paso` metros.
 *
 * **Sin esto, una pista es un plano.** El eje de Tenerife Norte que trae
 * OpenStreetMap son dos puntos, así que la cinta salía con cuatro vértices: un
 * cuadrilátero plano de tres kilómetros y medio para una pista que **cae
 * diecisiete metros** de una cabecera a la otra. Un plano no puede seguir una
 * pendiente: la corta por el medio.
 *
 * Y lo que pasa entonces se vio jugando durante horas sin dar con ello. Por la
 * mitad donde el plano queda por encima, el asfalto tapa su propia pintura —
 * «las líneas siguen desapareciendo, el 30 se quiere dejar ver pero
 * desaparece»— y el avión se hunde en él. Por la otra mitad asoma el terreno.
 *
 * Cincuenta metros: con diecisiete de caída en tres mil cuatrocientos, cada
 * tramo se aparta de la rasante menos de un centímetro.
 */
function densificar(eje: readonly Punto[], paso = 50): Punto[] {
  const salida: Punto[] = [];
  for (let i = 0; i < eje.length - 1; i++) {
    const [ax, ay] = eje[i]!;
    const [bx, by] = eje[i + 1]!;
    const largo = Math.hypot(bx - ax, by - ay);
    const trozos = Math.max(1, Math.ceil(largo / paso));
    for (let k = 0; k < trozos; k++) {
      const t = k / trozos;
      salida.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
    }
  }
  salida.push(eje[eje.length - 1]!);
  return salida;
}

/**
 * Mete en el eje, como un punto más, cada quiebro del perfil que caiga sobre
 * él: el sitio exacto donde cambia la pendiente.
 */
function conQuiebros(eje: readonly Punto[], quiebros: readonly Punto[]): Punto[] {
  const salida = [...eje];
  for (const [qx, qy] of quiebros) {
    for (let i = 0; i < salida.length - 1; i++) {
      const [ax, ay] = salida[i]!;
      const [bx, by] = salida[i + 1]!;
      const dx = bx - ax;
      const dy = by - ay;
      const l2 = dx * dx + dy * dy;
      if (!(l2 > 0)) continue;
      const s = ((qx - ax) * dx + (qy - ay) * dy) / l2;
      if (s <= 0 || s >= 1) continue;
      const p: Punto = [ax + dx * s, ay + dy * s];
      if (Math.hypot(p[0] - qx, p[1] - qy) > 60) continue;
      salida.splice(i + 1, 0, p);
      break;
    }
  }
  return salida;
}

function cinta(
  ejeCrudo: readonly Punto[],
  ancho: number,
  altura: (p: Punto) => number,
  /**
   * Dónde cambia la pendiente a lo largo, si cambia: los umbrales desplazados
   * (ver `quiebrosDelPerfil`). *Earcut* une puntos lejanos del eje con
   * triángulos largos, y uno que salta un quiebro corta la loma por debajo: en
   * el umbral de la 19 de Fuerteventura el asfalto quedaba 74 cm por debajo del
   * suelo. Con quiebros, la cinta va en franjas de estación a estación, con un
   * quiebro en cada una. Sin ellos, como siempre.
   */
  quiebros: readonly Punto[] = [],
): BufferGeometry | null {
  if (ejeCrudo.length < 2) return null;
  const eje = quiebros.length ? conQuiebros(densificar(ejeCrudo), quiebros) : densificar(ejeCrudo);
  const medio = ancho / 2;
  const izq: Punto[] = [];
  const der: Punto[] = [];

  for (let i = 0; i < eje.length; i++) {
    const previo = eje[Math.max(0, i - 1)]!;
    const siguiente = eje[Math.min(eje.length - 1, i + 1)]!;
    let dx = siguiente[0] - previo[0];
    let dy = siguiente[1] - previo[1];
    const largo = Math.hypot(dx, dy) || 1;
    dx /= largo;
    dy /= largo;
    // Normal a la izquierda del avance.
    const nx = -dy * medio;
    const ny = dx * medio;
    const p = eje[i]!;
    izq.push([p[0] + nx, p[1] + ny]);
    der.push([p[0] - nx, p[1] - ny]);
  }

  if (quiebros.length) return enFranjas(izq, der, altura);
  // Se cierra el contorno: por un borde y de vuelta por el otro.
  const contorno = [...izq, ...der.slice().reverse()];
  return desdePoligono(contorno, altura);
}

/**
 * La cinta en franjas: dos triángulos de cada estación a la siguiente, en el
 * plano XY como los de `ShapeGeometry` (posición, normal y uv) y colocada
 * igual que en `desdePoligono`.
 */
function enFranjas(
  izq: readonly Punto[],
  der: readonly Punto[],
  altura: (p: Punto) => number,
): BufferGeometry {
  const n = izq.length;
  const pos = new Float32Array(n * 2 * 3);
  const uv = new Float32Array(n * 2 * 2);
  const nor = new Float32Array(n * 2 * 3);
  for (let i = 0; i < n; i++) {
    const a = der[i]!;
    const b = izq[i]!;
    pos.set([a[0], a[1], 0, b[0], b[1], 0], i * 6);
    uv.set([a[0], a[1], b[0], b[1]], i * 4);
    nor.set([0, 0, 1, 0, 0, 1], i * 6);
  }
  const indice: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const d0 = i * 2;
    const i0 = i * 2 + 1;
    const d1 = (i + 1) * 2;
    const i1 = (i + 1) * 2 + 1;
    indice.push(d0, d1, i1, d0, i1, i0);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setAttribute("normal", new BufferAttribute(nor, 3));
  geo.setAttribute("uv", new BufferAttribute(uv, 2));
  geo.setIndex(indice);
  const arr = pos;
  for (let i = 0; i < n * 2; i++) {
    const x = arr[i * 3]!;
    const y = arr[i * 3 + 1]!;
    arr[i * 3 + 1] = altura([x, y]);
    arr[i * 3 + 2] = -y;
  }
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Un polígono tumbado, triangulado y colocado a su altura.
 *
 * La triangulación la hace three con `ShapeGeometry`, que ya lleva un
 * *earcut* dentro. No hacía falta escribir uno.
 */
export function desdePoligono(
  contorno: readonly Punto[],
  altura: (p: Punto) => number,
  /**
   * Lo más largo que puede quedar un lado antes de ponerle la altura, m, o
   * nada para dejar los triángulos de *earcut* tal cual. Ver
   * `LADO_DE_PLATAFORMA`.
   */
  lado?: number,
): BufferGeometry | null {
  if (contorno.length < 3) return null;
  const forma = new Shape(contorno.map(([x, y]) => new Vector2(x, y)));
  const tal = new ShapeGeometry(forma);
  /*
   * Partida en llano, antes de subir cada vértice a su cota: así los puntos
   * nuevos toman la del terreno y no la de la recta entre dos esquinas. Y
   * **con índice otra vez**, como sale de *earcut*: las plataformas de una
   * superficie se funden en una malla con las que no hizo falta partir, y
   * `mergeGeometries` no junta una con índice y otra sin él — devuelve nada,
   * y la plataforma entera de La Palma desaparecía.
   */
  const partida = lado ? partirLoLargo(tal, lado) : tal;
  const geo = partida.index ? partida : mergeVertices(partida);

  // ShapeGeometry vive en el plano XY. Se tumba a XZ, cada vértice sube a la
  // cota que le toca —eso es la pendiente de la pista— y **la Z se invierte**.
  //
  // Lo último no es un capricho: en el fichero el eje Y apunta al norte, y en
  // el mundo del juego el norte es la Z negativa. Sin invertir, el aeropuerto
  // sale espejado de norte a sur y el avión aparece en el punto simétrico, con
  // el asfalto a un lado y él en la hierba.
  //
  // Y de paso arregla otra cosa: invertir un eje devuelve el sentido de giro
  // de los triángulos al que tenía, así que ya no hace falta darles la vuelta
  // a mano para que las caras no miren al suelo.
  const pos = geo.attributes.position!;
  const arr = pos.array as Float32Array;
  for (let i = 0; i < pos.count; i++) {
    const x = arr[i * 3]!;
    const y = arr[i * 3 + 1]!;
    arr[i * 3 + 1] = altura([x, y]);
    arr[i * 3 + 2] = -y;
  }
  geo.computeVertexNormals();
  /*
   * Y la caja y la esfera, de nuevo: `partirLoLargo` las deja calculadas sobre
   * el polígono en llano, y con ellas puestas el rayo y el recorte de la
   * cámara miraban dónde estaba la plataforma antes de tumbarla. La de La
   * Palma no la encontraba el rayo de las ruedas.
   */
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * **Lo más largo que puede ser un triángulo de plataforma**, m.
 *
 * *Earcut* triangula una plataforma de esquina a esquina, y en una de
 * seiscientos metros eso son triángulos de seiscientos metros que solo tocan
 * el terreno en sus esquinas. Las calles de rodaje, en cambio, van en trozos
 * cortos que siguen el terreno, así que donde una calle se mete en la
 * plataforma quedaba un escalón. En Barajas, con nueve kilómetros de
 * aeropuerto y treinta y seis metros de desnivel, el escalón era de diez
 * centímetros entre la plataforma de la T4 y su calle: la pintura se hundía
 * en el asfalto y las ruedas, en el borde. Partidas a cincuenta metros —lo que
 * miden los trozos de las calles—, las dos siguen el mismo terreno.
 */
const LADO_DE_PLATAFORMA = 50;

/** Altura constante. Para lo que no tiene pendiente conocida. */
const plano = (h: number) => () => h;

/**
 * Altura interpolada entre los dos umbrales de una pista.
 *
 * Se proyecta el punto sobre el eje que une las puntas y se interpola. Es
 * lo que hace que la pista de Asunción caiga sus trece metros de verdad en
 * lugar de quedarse tumbada a una cota media. Con umbral desplazado, cada cota
 * va donde la pone el AIP: ver `perfil-de-la-pista.ts`.
 */
function perfil(pista: Pista, base: number): (p: Punto) => number {
  const umbrales = Object.values(pista.thresholds).filter(
    (u): u is Umbral => u !== null && u.xy !== null && u.elevM !== null,
  );
  if (umbrales.length < 2) return plano(base);

  const [a, b] = umbrales as [Umbral, Umbral];
  const ax = a.xy![0];
  const ay = a.xy![1];
  const dx = b.xy![0] - ax;
  const dy = b.xy![1] - ay;
  const largo2 = dx * dx + dy * dy || 1;
  const nudos = nudosDelPerfil(a, b);

  return ([x, y]) => {
    const t = Math.max(
      0,
      Math.min(1, ((x - ax) * dx + (y - ay) * dy) / largo2),
    );
    return cotaEnElPerfil(nudos, t);
  };
}

/**
 * Los umbrales desplazados de una pista, que es donde su perfil puede cambiar
 * de pendiente. Vacío si no hay ninguno. Ver `perfil-de-la-pista.ts`.
 */
function quiebrosDelPerfil(pista: Pista): Punto[] {
  const umbrales = Object.values(pista.thresholds).filter(
    (u): u is Umbral => u !== null && u.xy !== null && u.elevM !== null,
  );
  if (umbrales.length < 2) return [];
  const [a, b] = umbrales as [Umbral, Umbral];
  const largo = Math.hypot(b.xy![0] - a.xy![0], b.xy![1] - a.xy![1]);
  if (!(largo > 0)) return [];
  const quiebros: Punto[] = [];
  for (const [u, otro] of [
    [a, b],
    [b, a],
  ] as const) {
    if (!(u.displacedM > 0)) continue;
    const k = u.displacedM / largo;
    quiebros.push([u.xy![0] + (otro.xy![0] - u.xy![0]) * k, u.xy![1] + (otro.xy![1] - u.xy![1]) * k]);
  }
  return quiebros;
}

/** Cuánto mide un aeródromo, para saber qué trozo de terreno ocupa. */
export function extension(aero: Aerodrome): { radio: number } {
  let radio = 0;
  const mirar = (puntos: readonly Punto[]) => {
    for (const [x, y] of puntos) radio = Math.max(radio, Math.hypot(x, y));
  };
  for (const r of aero.runways) mirar(r.centerline);
  for (const t of aero.taxiways) mirar(t.path);
  for (const a of aero.aprons) mirar(a.polygon);
  return { radio };
}

/**
 * El aeródromo entero, en dos o tres mallas.
 *
 * @param aero lo que salió del extractor
 * @param baseY cota del terreno donde se planta, m
 */
export function createAerodrome(
  aero: Aerodrome,
  baseY = 0,
  viento: { readonly de: number | null; readonly kt: number } = {
    de: null,
    kt: 0,
  },
  /**
   * Cuánto hay que subir el aeródromo entero, en metros.
   *
   * Todo esto se construye sobre `elevationM`, que es la cota que da
   * OurAirports sobre el nivel del mar. Cuando llega la fotografía, el suelo
   * pasa a estar en **otro datum** —cuarenta y siete metros y medio más arriba
   * en Tenerife, trece y medio en Asunción— y el aeródromo se queda enterrado
   * entero. No hay que recalcular nada: la forma es la misma y solo cambia el
   * cero, así que se sube en bloque por lo que se haya medido.
   */
  alzado = 0,
  /**
   * El suelo de verdad, si lo hay: la cota de la fotografía en cada punto.
   *
   * Cuando se le pasa, **el aeródromo se construye sobre ella** en vez de sobre
   * un plano deducido de `elevationM`. Y hace falta de verdad: subir el
   * aeródromo entero por un solo número no vale, porque ese número se mide en
   * la pista y la plataforma está a otra cota. En Silvio Pettirossi eso dejaba
   * el asfalto tres metros y medio por debajo de la foto — enterrado, que es
   * como si no estuviera.
   *
   * Seguir la foto no es solo más exacto: es que la foto **es** la explanada,
   * con su pendiente y sus rampas, y ya se le han quitado los bultos que no son
   * suelo. Es mejor referencia que cualquier plano que podamos deducir.
   */
  sueloReal: ((p: Punto) => number | null) | null = null,
): Group {
  const grupo = new Group();
  grupo.name = `aerodromo:${aero.id}`;

  // La cota de referencia: la del aeródromo si la sabemos, más el datum.
  const suelo = (aero.elevationM ?? baseY) + alzado;

  /** Geometrías agrupadas por superficie, para fusionar cada grupo. */
  const porSuperficie = new Map<string, BufferGeometry[]>();
  const anotar = (superficie: string | null, geo: BufferGeometry | null) => {
    if (!geo) return;
    const clave = superficie ?? "asphalt";
    const lista = porSuperficie.get(clave) ?? [];
    lista.push(geo);
    porSuperficie.set(clave, lista);
  };

  // **Todo el aeródromo sigue el perfil de la pista principal**, y esto no es
  // un adorno: el terreno se aplana con ese mismo perfil, así que cualquier
  // cosa que se dibuje a una cota fija se queda flotando por un extremo y
  // enterrada por el otro. Con los trece metros de caída de Asunción, las
  // plataformas quedaban siete metros en el aire.
  //
  // El perfil real de cada calle de rodaje no está en ninguna fuente abierta.
  // Tumbarlas todas al del eje de la pista es una aproximación, pero es una
  // aproximación coherente: un aeródromo se construye sobre una explanada, y
  // la explanada acompaña a la pista.
  const principal = aero.runways[0];
  const deducida = principal ? perfil(principal, suelo) : plano(suelo);
  /*
   * Sobre la foto, y si la foto no sabe qué hay en ese punto, sobre el plano
   * deducido. Y un dedo por encima: dos superficies exactamente en el mismo
   * plano parpadean una sobre otra.
   *
   * **Ese dedo tiene que ser el mismo con el que se aplana el relieve.** Eran
   * cinco centímetros aquí y treinta y cinco allí (`RESALTE`, en
   * `terrain.ts`), cada número escrito sin saber del otro. Al arrancar no se
   * notaba porque el aeródromo se construye con la cota deducida; en cuanto
   * cambiaba el viento y se rehacía con el suelo real, el pavimento se plantaba
   * a cinco centímetros **exactamente donde ya estaba la manta de la
   * fotografía**, y a empate exacto gana el que lleva empujón.
   */
  const sobreLaFoto =
    (base: (p: Punto) => number) =>
    (p: Punto): number => {
      const y = sueloReal?.(p);
      return y === null || y === undefined ? base(p) : y + RESALTE;
    };
  const cota = sobreLaFoto(deducida);

  for (const pista of aero.runways) {
    anotar(
      pista.surface,
      cinta(
        pista.centerline,
        pista.widthM ?? 45,
        sobreLaFoto(perfil(pista, suelo)),
        quiebrosDelPerfil(pista),
      ),
    );
  }
  /*
   * **La rodadura se corta donde empieza la pista.**
   *
   * Una calle de rodaje cruza la pista en el mapa, y su cinta se dibujaba
   * entera: encima del asfalto de la pista quedaba un trozo de otro gris con
   * los bordes en pico, justo donde se juntan las salidas rápidas. «No queda
   * muy mal, pero hay un trozo de asfalto llegando al final.» Sobre la
   * fotografía canta más todavía, porque ahí el trozo es nuestro y lo de
   * alrededor es la foto.
   *
   * Y no hace falta pintarlo: debajo está la pista, que es asfalto también y
   * del bueno. Es el mismo recorte que ya se le hace al amarillo, y por el
   * mismo motivo — en la pista manda la pista.
   */
  const cortarEnLaPista = (camino: readonly Punto[]): Punto[][] => {
    const trozos: Punto[][] = [];
    let actual: Punto[] = [];
    for (const p of densificar(camino, 5)) {
      // Sin margen, al filo: así la cinta llega a tocar el borde del asfalto
      // de la pista y no queda una costura de tierra entre las dos.
      const dentro = aero.runways.some(
        (pista) => aLaPolilinea(p, pista.centerline) < (pista.widthM ?? 45) / 2,
      );
      if (dentro) {
        if (actual.length > 1) trozos.push(actual);
        actual = [];
      } else {
        actual.push(p);
      }
    }
    if (actual.length > 1) trozos.push(actual);
    return trozos;
  };

  /*
   * **Y en un campo de hierba, las calles y la plataforma son de hierba.**
   *
   * Se pintaban del gris del hormigón en todos los campos, y en la pista de
   * la granja eso era una calle de aeropuerto cruzando un potrero. El suelo
   * ya lo sabía —se rueda sobre hierba, con su rozamiento: ver
   * `superficieEn`—; lo que se veía decía otra cosa. Van de la hierba
   * segada y gastada de por donde pasan las ruedas, más clara que la pista,
   * que es lo que las distingue de ella.
   */
  const deHierba = !esDura(principal?.surface);
  for (const calle of aero.taxiways) {
    // La que es solo una raya en la losa no tiene asfalto suyo que tender.
    if (calle.soloPintada) continue;
    for (const trozo of cortarEnLaPista(calle.path)) {
      anotar(
        deHierba ? "hierba-segada" : "rodadura",
        cinta(trozo, calle.widthM ?? ANCHO_RODADURA, cota),
      );
    }
  }
  for (const plataforma of aero.aprons) {
    /*
     * Solo en un campo de hierba. En uno de asfalto, una plataforma que el
     * fichero dé por hierba —Pettirossi tiene una— se queda como estaba:
     * pisa a otras de hormigón y, de dos colores, parpadearían una sobre otra.
     */
    const blanda =
      deHierba && (!plataforma.surface || !esDura(plataforma.surface));
    anotar(
      blanda ? "hierba-segada" : "concrete",
      desdePoligono(plataforma.polygon, cota, LADO_DE_PLATAFORMA),
    );
  }

  const dibujados: BufferGeometry[] = [];
  for (const [superficie, geos] of porSuperficie) {
    const junta = geos.length === 1 ? geos[0]! : mergeGeometries(geos, false);
    if (!junta) continue;
    /*
     * **Y sin triángulos de kilómetros**, por la curva de la Tierra: una
     * pista de OpenStreetMap llega en triángulos de dos kilómetros de largo,
     * y el dibujo curvo los hundía por el medio ocho centímetros —justo bajo
     * las ruedas— mientras el suelo de al lado, en cuadros de metros, se
     * quedaba en su sitio. Ver `partirLoLargo`.
     */
    const fusionada = partirLoLargo(junta);
    const malla = new Mesh(
      fusionada,
      /*
       * **El pavimento va sin `polygonOffset`, y quitarlo fue el arreglo.**
       *
       * Lo llevaba porque nuestro asfalto y el de la fotografía quedaban casi
       * en el mismo plano y parpadeaban uno sobre otro. Eso dejó de ser verdad
       * en cuanto el aeródromo se reasienta por encima de la foto: hoy está
       * metro y medio más arriba y no tiene con quién empatar.
       *
       * Y lo que sobra, estorba. El empujón del `polygonOffset` escala con la
       * pendiente de profundidad del polígono, así que **mirando la pista a ras
       * de suelo se vuelve enorme** y el asfalto se adelanta a su propia
       * pintura. Se veía exacto: «las líneas siguen desapareciendo, el 30 se
       * quiere dejar ver pero desaparece».
       *
       * Costó cuatro hipótesis falsas —el orden de los empujones, el eje, el
       * búfer de profundidad y la altura— y lo que lo resolvió fue medir dónde
       * estaba cada malla: la pintura estaba veinte centímetros por encima del
       * asfalto, encendida y bien puesta. Si está bien puesta y no se ve, lo
       * que sobra es un empujón.
       */
      new MeshLambertMaterial({ color: color(superficie) }),
    );
    malla.name = `pavimento:${superficie}`;
    /*
     * **Y la pista de hierba, segada**: con las pasadas de la segadora a lo
     * largo, que es lo que la distingue del pasto de alrededor además del
     * tono. Ver `world/pista-de-hierba.ts`.
     */
    if (superficie === "grass" && principal)
      segarLaPista(malla.material, principal.centerline);
    // El pavimento no proyecta sombra sobre sí mismo y no la recibe de nada
    // que importe: apagarlo es rendimiento gratis.
    malla.castShadow = false;
    grupo.add(malla);
    dibujados.push(fusionada);
  }
  /*
   * **La pintura va sobre el asfalto dibujado, no sobre la cota.** Ver
   * `alturaDelPavimento` y `PINTURA_ALTURA`. Donde no hay asfalto debajo —un
   * trozo de pintura que se sale del polígono de OpenStreetMap—, la cota de
   * siempre.
   */
  const delDibujo = alturaDelPavimento(dibujados);
  const pintada = (p: Punto): number => delDibujo(p[0], -p[1]) ?? cota(p);

  /*
   * **Las marcas, en todas las pistas que sean una pista.**
   *
   * Se pintaban solo en la primera, y hay aeropuertos con dos: Gran Canaria
   * tiene la 03L/21R y la 03R/21L, las dos de tres kilómetros, y Cuatro
   * Vientos tiene sus dos paralelas. La segunda salía como una franja de
   * asfalto pelado, sin número, sin umbral y sin zona de toma — o sea, sin
   * nada de lo que dice que eso es una pista. Preguntado jugando delante de
   * las dos: «¿cómo sé cuál es la pista que debo elegir?».
   *
   * Con las dos pintadas, la pregunta la contesta el suelo: el número lleva
   * su lado —«03L», que sale del nombre del umbral y no del rumbo— y es lo
   * único que hay escrito en el suelo de un aeropuerto.
   *
   * **Y las luces, solo en la que se opera.** Eso también es de verdad —en un
   * campo con dos pistas se encienden las de la que está en servicio— y de
   * paso es la respuesta a esa misma pregunta vista desde el aire: la que
   * está iluminada es la tuya.
   */
  for (const pista of aero.runways) {
    // Los fragmentos que trae OpenStreetMap no son pistas: Lanzarote tiene un
    // trozo de noventa metros con los mismos umbrales que la buena, y
    // pintarlo sería pintar dos veces encima.
    if (largoDePista(pista) < PISTA_DE_VERDAD) continue;
    grupo.add(marcas(pista, pintada, aero.id, aero.visualAids ?? []));
  }
  if (principal) {
    grupo.add(luces(principal, cota, aero.id));
  }
  grupo.add(rodadura(aero, pintada));
  grupo.add(mangas(aero, cota, viento));
  grupo.add(helipuertos(aero, cota));
  grupo.add(edificios(aero, cota));

  return grupo;
}

/**
 * Lo que mide de alto un edificio del aeródromo, m.
 *
 * OpenStreetMap trae la altura de algunos y de la mayoría no. Cuando no está,
 * **se deduce de la planta**, que es lo que hace cualquiera mirando un plano:
 * una nave de cuatro mil metros cuadrados es un hangar y tiene una altura de
 * hangar; una caseta de cincuenta es una caseta. No es adivinar por adivinar:
 * el volumen de un edificio de aeropuerto va con su función y su función va
 * con su tamaño.
 *
 * Vive aparte porque hace falta en dos sitios —para dibujarlo y para que el
 * avión no lo atraviese— y dos alturas distintas para el mismo edificio serían
 * un edificio que se ve donde no está.
 */
/**
 * Si este edificio **para a un avión**.
 *
 * Casi todos sí: una terminal, un hangar o una caseta son volumen macizo y
 * chocar con ellos es chocar. La excepción es `roof`, que en OpenStreetMap no
 * es un edificio sino **un tejado sobre pilares**: las marquesinas de la
 * plataforma, el techo del surtidor, el pasillo cubierto hasta la terminal.
 *
 * Y no son cuatro: Tenerife Sur tiene treinta y nueve, Tenerife Norte siete,
 * Silvio Pettirossi cinco. Están **justo donde hay que rodar**, porque para eso
 * se ponen — para cubrir donde se aparca —, así que convertirlas en prismas
 * macizos de cinco metros pone paredes invisibles en la plataforma.
 *
 * Costó encontrarlo: en Tenerife Norte se llevaba **un vuelo de cada cuatro**
 * con percance «edificio», y en la traza salía en fase de final, lo que hacía
 * pensar en un choque en el aire. No era el aire: era el avión volviendo a
 * casa, a metro y medio del suelo, rozando una marquesina a doscientos ochenta
 * y ocho metros del eje de pista.
 *
 * Se siguen dibujando, que están ahí de verdad; lo que no hacen es parar a
 * nadie.
 */
export function paraUnAvion(e: { readonly kind?: string | null }): boolean {
  return e.kind !== "roof";
}

export function alturaDeEdificio(e: {
  readonly heightM: number | null;
  readonly polygon: readonly Punto[];
  readonly kind?: string | null;
}): number {
  if (e.heightM && e.heightM > 2) return e.heightM;
  /*
   * **Y una torre de control es alta, aunque OSM no diga cuánto.**
   *
   * Es lo que la define: desde ella se ve la pista entera y los dos
   * circuitos, y por eso se construye por encima de todo lo demás. Una torre
   * de planta pequeña caía en el último renglón de aquí abajo y se levantaba
   * cinco metros — o sea, una caseta. Treinta es la altura de una torre de
   * campo medio: Los Rodeos tiene treinta y tres, Lanzarote treinta y uno.
   */
  if (esTorreDeControl(e)) return 30;
  /*
   * Un radar de aproximación va subido a una torre para ver por encima de
   * hangares y árboles: quince a veinticinco metros. Y una antena de
   * telecomunicaciones, treinta, que es lo corriente en una de telefonía.
   */
  if (esRadar(e)) return 18;
  if (esAntena(e)) return 30;
  if (esTorreLisa(e)) return 15;
  /*
   * Y un depósito es tan alto como ancho, más o menos: un cilindro de
   * combustible de aeropuerto ronda los doce o catorce metros de diámetro y
   * otros tantos de alto. Con la regla general de abajo, su planta pequeña lo
   * dejaba en cinco metros — una tapa de alcantarilla.
   */
  if (esDeposito(e)) {
    const r = Math.sqrt(Math.abs(areaDe(e.polygon)) / Math.PI);
    return Math.max(6, Math.min(18, r * 1.8));
  }
  const area = Math.abs(areaDe(e.polygon));
  if (area > 3000) return 12; // Hangar o terminal.
  if (area > 600) return 8; // Nave de servicio, taller.
  return 5; // Caseta, subestación, cuartelillo.
}

/**
 * Si este edificio es la torre de control.
 *
 * OSM la etiqueta de varias formas según quién la mapeara —`aeroway=tower`,
 * `building=tower`, `man_made=tower`— y las tres llegan aquí por el mismo
 * campo. Se aceptan todas: lo que importa es qué es, no quién la escribió.
 */
export function esTorreDeControl(e: {
  readonly kind?: string | null;
}): boolean {
  return e.kind === "tower" || e.kind === "control_tower";
}

/**
 * Si esto es un depósito: el parque de combustible del aeropuerto.
 *
 * Preguntado jugando —«no sé dónde está el depósito de combustible»— y la
 * respuesta era que en ninguna parte: los depósitos estaban en OSM y no se
 * pedían, y los que llegaban por la puerta de `building` se levantaban como
 * cajas grises indistinguibles de un hangar.
 *
 * Un depósito es un **cilindro**, y eso es lo que lo delata desde el aire: la
 * única planta redonda de todo el recinto. Ahí se reposta, y en un juego que
 * ya lleva la aguja del combustible y la raya de la reserva, saber dónde está
 * el sitio del que sale es la otra mitad de esa lección.
 */
export function esDeposito(e: { readonly kind?: string | null }): boolean {
  return (
    e.kind === "storage_tank" || e.kind === "tank" || e.kind === "water_tower"
  );
}

/**
 * Si esto es un radar: la antena que gira y ve a los aviones.
 *
 * Preguntado jugando, junto con el depósito: «todavía no sé dónde están los
 * radares». En OSM se mapea como `tower:type=radar`, y el extractor lo guarda
 * con esta clase. Lo que lo delata desde el aire no es la torre, que es una
 * torre más: es **la antena de arriba dando vueltas**.
 */
export function esRadar(e: { readonly kind?: string | null }): boolean {
  return e.kind === "radar";
}

/**
 * Si esto es una antena o cualquier torre que no es la de control.
 *
 * `man_made=tower` es cualquier torre —de telefonía, de iluminación, un
 * mirador—, y el extractor guarda el tipo en la clase: `tower:communication`,
 * `tower:lighting`... Antes todas se levantaban como torre de control, con su
 * cabina y su cristalera, y una antena de telefonía con cristalera enseña una
 * cosa que no existe. Ver `claseDeEdificio` en `scripts/osm-a-aerodromo.mjs`.
 */
export function esAntena(e: { readonly kind?: string | null }): boolean {
  return (
    !!e.kind &&
    ((e.kind.startsWith("tower:") && !esTorreLisa(e)) ||
      e.kind === "mast" ||
      e.kind === "communications_tower")
  );
}

/**
 * Una `man_made=tower` que no dice qué es. No se sabe si es de control, de
 * agua o un mirador, así que no se le pone ni cabina ni mástil: se levanta
 * como torre lisa, de su planta, y ya está. Suponer es enseñar algo que puede
 * ser falso.
 */
export const TORRE_SIN_TIPO = "tower:unknown";

/**
 * Las torres que se levantan lisas: la que no dice qué es y la de
 * observación. Esta última porque en Asunción hay una, sin nombre, junto al
 * campo: puede ser la de control mal etiquetada o un mirador, y dibujarla
 * como antena sería suponer tanto como dibujarla con cristalera.
 */
export function esTorreLisa(e: { readonly kind?: string | null }): boolean {
  return e.kind === TORRE_SIN_TIPO || e.kind === "tower:observation";
}

/** Cuánto tarda en dar una vuelta la antena de un radar de aproximación, s. */
export const VUELTA_DEL_RADAR = 5;

/**
 * El centro de una planta: la media de sus vértices.
 *
 * No es el centroide de área, y da igual: esto solo sirve para escalar la
 * cabina de la torre alrededor de su propio edificio, y una planta de torre
 * es casi siempre un cuadrado o un círculo de ocho lados.
 */
function centroDe(poli: readonly Punto[]): Punto {
  let x = 0;
  let y = 0;
  for (const p of poli) {
    x += p[0];
    y += p[1];
  }
  return [x / poli.length, y / poli.length];
}

/** El área con signo de un polígono, por la fórmula del cordón de zapato. */
function areaDe(poli: readonly Punto[]): number {
  let a = 0;
  for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
    a += (poli[j]![0] + poli[i]![0]) * (poli[j]![1] - poli[i]![1]);
  }
  return a / 2;
}

/**
 * Los edificios del aeródromo: la terminal, la torre, los hangares.
 *
 * **Faltaban, y se notaba más que ninguna otra cosa.** El aeropuerto era una
 * explanada pelada con la ciudad procedimental asomando por los bordes, así
 * que la terminal de Tenerife Norte se veía como «dos cuadraditos, como si
 * alguien hubiera construido una cabaña encima»: no era la terminal, eran
 * casas del generador cayendo dentro del recinto.
 *
 * Salen de OpenStreetMap con su planta de verdad, así que no hay nada que
 * inventar en la forma. Se levantan como prismas rectos, sin ventanas ni
 * tejados a dos aguas, y es a propósito: **desde el aire un edificio de
 * aeropuerto es un volumen**, y a la altura a la que se vuela aquí lo que
 * cuenta es la silueta y la sombra. Un tejado dibujado que nadie va a ver de
 * cerca cuesta triángulos y no aporta nada.
 *
 * El color es el del hormigón, un punto más claro en las cubiertas, que es lo
 * que devuelve una foto aérea de cualquier aeropuerto del mundo.
 */
function edificios(aero: Aerodrome, altura: (p: Punto) => number): Group {
  const grupo = new Group();
  grupo.name = "edificios-aerodromo";
  if (!aero.buildings.length) return grupo;

  const paredes: BufferGeometry[] = [];
  const cubiertas: BufferGeometry[] = [];
  /*
   * **Y el cristal de la torre, aparte.**
   *
   * Es la única banda de este aeródromo que no es hormigón, y por eso va en
   * su propia lista: un solo material para todo obligaría a pintar el cristal
   * del color de la pared, que es justo lo que hacía que la torre pareciera
   * una caseta alta. Ver `esTorreDeControl`.
   */
  const cristales: BufferGeometry[] = [];
  /** Dónde va la antena de cada radar: encima de su torre. */
  const radares: { x: number; z: number; arriba: number }[] = [];
  for (const e of aero.buildings) {
    if (e.polygon.length < 3) continue;
    // Los de la granja los levanta ella, con su forma. Ver `world/granja.ts`.
    if (aero.granja && laDibujaLaGranja(e)) continue;
    const alto = alturaDeEdificio(e);
    /*
     * La cota, la del punto más bajo de la planta. Un edificio no se dobla
     * con el terreno: se apoya y se rellena, así que si se toma la media
     * queda una esquina en el aire.
     */
    let base = Infinity;
    for (const p of e.polygon) base = Math.min(base, altura(p));

    /*
     * Una antena es un **mástil**: la planta que trae OSM es la de su base,
     * o la que se le da a un punto, y levantada entera sería una chimenea de
     * seis metros de ancho. Se encoge a metro y medio alrededor del centro.
     */
    const planta = esAntena(e) ? encoger(e.polygon, 1.5) : e.polygon;
    const forma = new Shape(planta.map((p) => new Vector2(p[0], p[1])));
    /*
     * Se extruye en el plano XY y se tumba: el `-90°` lleva la Y del fichero
     * —que apunta al norte— a la Z del mundo, que apunta al sur. Es la misma
     * conversión que hace todo lo demás de este fichero, escrita como giro.
     */
    const cuerpo = new ExtrudeGeometry(forma, {
      depth: alto,
      bevelEnabled: false,
    });
    cuerpo.rotateX(-Math.PI / 2);
    cuerpo.translate(0, base, 0);
    paredes.push(cuerpo);

    // Y la cubierta, en su color, un dedo por encima del prisma.
    const tapa = new ShapeGeometry(forma);
    tapa.rotateX(-Math.PI / 2);
    tapa.translate(0, base + alto + 0.05, 0);
    cubiertas.push(tapa);

    /*
     * **Y si es la torre, la cabina de arriba y su cristal.**
     *
     * Una torre de control se reconoce a un kilómetro por dos cosas: es lo
     * más alto del campo y **vuela por arriba** —la cabina es más ancha que
     * el fuste, con la cristalera inclinada hacia fuera para que no reflejen
     * las luces de la pista de noche—. Sin eso es una chimenea.
     *
     * Y aquí no es adorno: este juego enseña a mirar la lámpara de la torre y
     * a esperar el verde, y hasta hoy esa voz salía de una caja gris igual
     * que las otras treinta. Que se vea **de dónde** sale es parte de la
     * lección, igual que la manga o las letras del asfalto.
     *
     * Se hace escalando la misma planta que ya trae OSM: la cabina es esa
     * planta un tercio más ancha. Así no hay nada inventado en la forma —es
     * la torre que hay, más alta y con su remate.
     */
    if (esRadar(e)) {
      const [x, y] = centroDe(e.polygon);
      radares.push({ x, z: -y, arriba: base + alto });
    }
    if (esTorreDeControl(e)) {
      const centro = centroDe(e.polygon);
      const ancha = new Shape(
        e.polygon.map(
          (p) =>
            new Vector2(
              centro[0] + (p[0] - centro[0]) * 1.35,
              centro[1] + (p[1] - centro[1]) * 1.35,
            ),
        ),
      );
      // El cristal: la banda de abajo de la cabina, que es lo que se ve.
      const vidrio = new ExtrudeGeometry(ancha, {
        depth: 3.2,
        bevelEnabled: false,
      });
      vidrio.rotateX(-Math.PI / 2);
      vidrio.translate(0, base + alto, 0);
      cristales.push(vidrio);
      // Y el techo de la cabina, que sobresale y da la sombra que la delata.
      const techo = new ExtrudeGeometry(ancha, {
        depth: 1.1,
        bevelEnabled: false,
      });
      techo.rotateX(-Math.PI / 2);
      techo.translate(0, base + alto + 3.2, 0);
      paredes.push(techo);
      const tapaAlta = new ShapeGeometry(ancha);
      tapaAlta.rotateX(-Math.PI / 2);
      tapaAlta.translate(0, base + alto + 4.35, 0);
      cubiertas.push(tapaAlta);
    }
  }

  // Puede no quedar ninguno: en la granja los levanta todos ella.
  const pared = paredes.length ? mergeGeometries(paredes, false) : null;
  if (pared) {
    const malla = new Mesh(pared, new MeshLambertMaterial({ color: 0xc9c6bd }));
    malla.name = "edificios:paredes";
    malla.castShadow = true;
    malla.receiveShadow = true;
    grupo.add(malla);
  }
  /*
   * El cristal: verde azulado y oscuro, que es el color de un vidrio de
   * control tower con la lámina antirreflejo puesta. No es negro: un cristal
   * negro a mediodía se lee como un hueco en el edificio.
   */
  // Con la lista vacía `mergeGeometries` no devuelve nulo: revienta leyendo
  // el primero. Y vacía está en todo campo que no tenga torre mapeada.
  const vidrio = cristales.length ? mergeGeometries(cristales, false) : null;
  if (vidrio) {
    const malla = new Mesh(
      vidrio,
      new MeshLambertMaterial({ color: 0x3a4f57 }),
    );
    malla.name = "edificios:cristal-torre";
    malla.castShadow = true;
    grupo.add(malla);
  }
  const cubierta = cubiertas.length ? mergeGeometries(cubiertas, false) : null;
  if (cubierta) {
    const malla = new Mesh(
      cubierta,
      new MeshLambertMaterial({ color: 0xdad7cd, side: DoubleSide }),
    );
    malla.name = "edificios:cubiertas";
    malla.receiveShadow = true;
    grupo.add(malla);
  }
  for (const r of radares) grupo.add(antenaDeRadar(r.x, r.arriba, r.z));
  return grupo;
}

/**
 * La antena de un radar, **dando vueltas**.
 *
 * Un radar de aproximación es una antena alargada, más ancha que alta, que
 * gira sin parar sobre un pedestal: doce vueltas por minuto, una cada cinco
 * segundos. Es lo único del aeropuerto que se mueve solo, y por eso es lo que
 * lo delata desde el aire — y lo que responde a «¿dónde está el radar?».
 *
 * Gira con `onBeforeRender`, que solo corre cuando se dibuja: fuera de la
 * vista no cuesta nada, y es una llamada de dibujo por radar.
 */
function antenaDeRadar(x: number, y: number, z: number): Group {
  const radar = new Group();
  radar.name = "radar";
  radar.position.set(x, y, z);
  const blanco = new MeshLambertMaterial({ color: 0xe8e6df });
  const pedestal = new Mesh(new CylinderGeometry(0.7, 0.9, 1.6, 10), blanco);
  pedestal.position.y = 0.8;
  radar.add(pedestal);
  const giro = new Group();
  giro.position.y = 1.6;
  radar.add(giro);
  // El reflector: siete metros de ancho, dos de alto, un palmo de grueso, y
  // un poco inclinado hacia arriba, que es como mira un radar de verdad.
  const reflector = new Mesh(new BoxGeometry(7, 2, 0.35), blanco);
  reflector.position.set(0, 1, 0.5);
  reflector.rotation.x = -0.18;
  reflector.castShadow = true;
  reflector.onBeforeRender = () => {
    giro.rotation.y =
      ((performance.now() / 1000) * Math.PI * 2) / VUELTA_DEL_RADAR;
  };
  giro.add(reflector);
  return radar;
}

/** Una planta encogida a un radio dado alrededor de su centro. */
function encoger(poli: readonly Punto[], radio: number): Punto[] {
  const c = centroDe(poli);
  let lejos = 0;
  for (const p of poli) lejos = Math.max(lejos, Math.hypot(p[0] - c[0], p[1] - c[1]));
  if (lejos <= radio) return [...poli];
  const k = radio / lejos;
  return poli.map((p) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]);
}

/**
 * Las marcas amarillas: eje de las calles de rodaje y puntos de espera.
 *
 * El amarillo no es decoración: **es el color que dice «esto no es pista»**.
 * Un piloto que rueda sigue el amarillo, y cuando llega a las dos rayas
 * continuas del punto de espera, para y pide permiso. Eso es lo que convierte
 * rodar en algo que se puede aprender, y no en conducir por una explanada.
 */
function rodadura(aero: Aerodrome, altura: (p: Punto) => number): Group {
  const grupo = new Group();
  grupo.name = "rodadura";
  /*
   * **Y sobre la hierba no se pinta nada.**
   *
   * Es la misma regla que ya tiene la pista —ver `marcas`—, que en un campo
   * de hierba lleva balizas y no pintura: el césped no se puede pintar. Las
   * calles de Yvytu Rape seguían con su raya amarilla, su doble raya del
   * punto de espera y su «A» de dos metros, o sea con la señalización de
   * Pettirossi puesta en un potrero. Quien aprenda aquí que una granja tiene
   * una calle «A» se lo tiene que desaprender. Lo que marca por dónde se va
   * y dónde se para es la raya verde del juego, que es del juego y no del
   * campo.
   */
  if (!esDura(aero.runways[0]?.surface)) return grupo;
  const amarillo = new Pintura(altura);

  // El amarillo **se corta al llegar a la pista**. Una calle de rodaje cruza
  // una pista en el mapa, pero su línea no se pinta encima del asfalto de la
  // pista: ahí manda el blanco, y el amarillo pintado a través confundía
  // justo donde menos conviene confundirse.
  const enLaPista = (p: Punto) => {
    for (const pista of aero.runways) {
      const media = (pista.widthM ?? 45) / 2 + 3;
      if (aLaPolilinea(p, pista.centerline) < media) return true;
    }
    return false;
  };

  /*
   * **Y las vueltas de salida pintadas de los puestos** (H150, `vueltaDeSalida` en `puestos-del-aip.ts`): la del AG2 y la del
   * AG3 de Los Rodeos, de la parada a la flecha. No son calles del grafo, y se pintan tal cual, como la vuelta del AG1.
   */
  const vueltas = (aero.parkingPositions ?? []).flatMap((p) => (p.aip?.vueltaDeSalida ? [{ path: p.aip.vueltaDeSalida.raya, talCual: true }] : []));
  for (const calle of [...aero.taxiways, ...vueltas]) {
    /*
     * **Partido en trozos cortos antes de cortar.**
     *
     * El recorte de arriba miraba el punto medio de cada tramo del fichero, y
     * los tramos del fichero son largos: una salida rápida entra en la pista
     * con un solo tramo de cien metros cuyo medio cae fuera del asfalto, así
     * que el tramo entero se daba por bueno y se pintaba amarillo **por
     * dentro de la pista**. En Tenerife Norte salían cientos de metros de raya
     * amarilla a lo largo de la 12/30, y quien despegaba la tomaba por el eje
     * y se pasaba la carrera corrigiendo hacia ella: «esta línea atrapa a la
     * avioneta y hay que estar dando golpes de timón para ponerla en el
     * centro».
     *
     * Con trozos de dos metros el punto medio ya dice la verdad, y el amarillo
     * se corta donde empieza el asfalto de la pista, que es donde se corta de
     * verdad.
     */
    /*
     * **Y sin el temblor del trazado, que la que se sigue es ésta.**
     *
     * La geometría de las calles la dibuja alguien siguiendo una foto aérea
     * con el ratón, y eso deja los ejes con un serpenteo de un par de metros
     * que sobre el mapa no se ve y en el suelo del juego sí. La raya **verde**
     * ya se limpiaba —ver `sinTemblor`—; la amarilla no, y la amarilla es la
     * que se mira desde la cabina para rodar. Resultado: el plan iba recto y
     * la pintura culebreaba, y quien seguía la pintura culebreaba con ella.
     *
     * Contado con el vídeo delante: «esas curvas no las hago yo, he dejado que
     * el avión se guíe por las rayas que has pintado… mira los fotogramas y
     * verás el avión haciendo en tierra el movimiento izquierda derecha como
     * si el piloto estuviera borracho».
     *
     * Va **antes** de densificar: quitar el temblor de una línea ya partida en
     * trozos de dos metros no quita nada, porque cada trozo es recto por
     * construcción.
     */
    const eje = densificar(calle.talCual ? calle.path : sinTemblor(calle.path), 2);
    for (let i = 0; i < eje.length - 1; i++) {
      const [ax, ay] = eje[i]!;
      const [bx, by] = eje[i + 1]!;
      const largo = Math.hypot(bx - ax, by - ay);
      if (largo < 1) continue;
      if (enLaPista([(ax + bx) / 2, (ay + by) / 2])) continue;
      const ux = (bx - ax) / largo;
      const uy = (by - ay) / largo;
      const px = -uy * 0.075;
      const py = ux * 0.075;
      const contorno: Punto[] = [
        [ax + px, ay + py],
        [bx + px, by + py],
        [bx - px, by - py],
        [ax - px, ay - py],
      ];
      amarillo.poner(contorno);
    }
  }

  // Puntos de espera: dos barras gruesas cruzando la calle. Se orientan según
  // la rodadura más cercana, porque OSM da el punto pero no su dirección.
  // Los tramos de las calles, repartidos una vez para todos. Ver `world/calle-mas-cercana.ts`.
  let cercanas: TramosCercanos | null = null;
  for (const { xy: punto } of aero.holdingPositions) {
    cercanas ??= new TramosCercanos(aero.taxiways);
    const dir = cercanas.direccion(punto);
    if (!dir) continue;
    const [ux, uy] = dir;
    for (const desfase of [-1.5, 1.5]) {
      const cx = punto[0] + ux * desfase;
      const cy = punto[1] + uy * desfase;
      const contorno: Punto[] = [
        [cx + ux * 0.3 - uy * 11, cy + uy * 0.3 + ux * 11],
        [cx + ux * 0.3 + uy * 11, cy + uy * 0.3 - ux * 11],
        [cx - ux * 0.3 + uy * 11, cy - uy * 0.3 - ux * 11],
        [cx - ux * 0.3 - uy * 11, cy - uy * 0.3 + ux * 11],
      ];
      amarillo.poner(contorno);
    }
  }

  {
    const juntas = amarillo.geometria();
    if (juntas) {
      // Partida como el pavimento que tiene debajo. Ver `partirLoLargo`.
      const fusionadas = partirLoLargo(juntas);
      const malla = new Mesh(
        fusionadas,
        new MeshLambertMaterial({ color: AMARILLO, ...ENCIMA_PINTURA }),
      );
      malla.name = "amarillo";
      grupo.add(malla);
    }
  }

  const rotulos = letreros(aero, altura, enLaPista);
  if (rotulos) grupo.add(rotulos);

  return grupo;
}

/**
 * Las letras pintadas de las calles de rodaje.
 *
 * OSM no mapea la pintura —el tag `aeroway=marking` tiene ochocientos usos en
 * todo el planeta y ni siquiera esquema aprobado—, pero sí trae el `ref` de
 * cada calle, que es justo el dato que hace falta: la letra. El pintado se
 * genera, no se descarga.
 *
 * **Todas las letras van en una sola malla.** Cada rótulo necesita su propia
 * textura, y un aeródromo mediano tiene trece calles con nombre: trece mallas
 * serían trece llamadas de dibujo, más que todo el resto del aeródromo junto.
 * Así que las letras se hornean en un único atlas y cada cuadrado se queda con
 * su celda a base de UVs. Trece rótulos, una llamada.
 */
/**
 * **Si una calle lleva su letra pintada en el suelo** (`letreros`): la que tiene nombre corto. Y no la que es solo una
 * raya en la losa (`soloPintada`): la raya de un puesto no lleva rótulo de calle. En la GA 1 de Los Rodeos la del AG3
 * mide 105 m, y le salía una Y pintada a los cien, junto a la parada, que en la ortofoto no está (H105). Las de Tenerife
 * Sur no llegan a los cien, que es donde se pinta la primera.
 */
export function llevaRotulo(c: Aerodrome["taxiways"][number]): boolean {
  return typeof c.ref === "string" && c.ref.length > 0 && c.ref.length <= 3 && !c.soloPintada;
}

function letreros(
  aero: Aerodrome,
  altura: (p: Punto) => number,
  enLaPista: (p: Punto) => boolean,
): Mesh | null {
  const conNombre = aero.taxiways.filter(llevaRotulo);
  if (!conNombre.length) return null;

  const refs = [...new Set(conNombre.map((c) => c.ref as string))].sort();
  const lado = Math.ceil(Math.sqrt(refs.length));
  const atlas = letreroAtlasTexture(refs, lado);
  if (!atlas) return null;

  /*
   * **Aquí se elegía un sentido de lectura por calle, y ya no hace falta.**
   *
   * Costó tres intentos —por tramo, por nombre, mirando al umbral más
   * cercano— y ninguno podía funcionar: por una calle de rodaje se pasa en los
   * dos sentidos, así que cualquier elección deja la mitad de los vuelos
   * leyendo del revés. Ahora se pintan los dos. Ver el bucle de abajo.
   */

  const piezas: BufferGeometry[] = [];
  for (const calle of conNombre) {
    const largo = longitudDe(calle.path);
    // Un tramo corto es un empalme, no una calle: rotularlo llena el asfalto
    // de letras repetidas justo donde se cruzan tres calles.
    if (largo < LETRERO_MINIMO) continue;

    /*
     * **Una letra cada doscientos metros, no una por calle.**
     *
     * Se pintaba una sola en el centro de cada calle, y en una calle de
     * rodaje paralela a la pista eso es una letra en mil setecientos metros:
     * no la ves nunca. Y mientras tanto el cartel de la señal te dice que vas
     * por la R, así que la letra que te está guiando no está escrita en
     * ninguna parte. «R, sí, pero el jugador no entiende qué es eso de R. No
     * hay una R, no se explica nada.»
     *
     * En un aeropuerto de verdad los carteles de posición se repiten a lo
     * largo de la calle por este mismo motivo. Doscientos metros es lo que se
     * ve rodando: no llenas el asfalto de letras y no te quedas sin ninguna.
     */
    /*
     * **El sentido se decide una vez por calle, y mirando al umbral.**
     *
     * Van dos intentos y los dos median contra **la pista**: hacia dónde cae
     * el asfalto desde ese punto. En una calle que cruza la pista eso
     * funciona; en una que va paralela —la R de Tenerife Norte, mil
     * setecientos metros al costado de la 12/30— la pista queda siempre de
     * lado, el producto ronda el cero y lo resuelven los decimales. Primero
     * salieron mezcladas, después todas al revés menos una: lo que cambiaba
     * no era el criterio, era el ruido.
     *
     * La referencia buena no es la pista, **es el umbral**. Quien rueda no va
     * «hacia el asfalto», va a un extremo concreto a despegar, y desde
     * cualquier punto de una calle paralela ese extremo está *adelante o
     * atrás*, no de lado. El producto pasa a estar bien condicionado, que era
     * todo el problema.
     */

    for (let d = PASO_LETRERO / 2; d < largo; d += PASO_LETRERO) {
      const p = sobreElEje(calle.path, d);
      if (!p) continue;
      const [cx, cy] = p;
      /*
       * Y bien lejos del asfalto de la pista. El recorte era el borde justo, y
       * una letra mide nueve metros de lado: puesta a diez del borde se sale
       * media encima —«tapada por la línea amarilla», y sobre el asfalto de la
       * pista, que es donde no pinta nada—. Con `LETRERO_LADO` de margen no
       * hay letra que asome, y de paso deja limpia la boca de las salidas
       * rápidas.
       */
      if (enLaPista([cx, cy]) || cercaDeLaPista(aero, [cx, cy], LETRERO_LADO))
        continue;

      /*
       * **Dos rótulos por sitio, uno para cada sentido de marcha.**
       *
       * Antes había uno solo y había que **elegir** hacia dónde se leía. Se
       * eligió hacia la pista, que es lo correcto saliendo a despegar, y por
       * eso volviendo al puesto salían todas giradas: «la R sale al revés»,
       * «el E5 al final de rodadura también está al revés». No era un espejo,
       * era media vuelta — y con un solo rótulo no había forma de acertar,
       * porque por una calle de rodaje se pasa en los dos sentidos.
       *
       * Un aeropuerto de verdad tampoco elige: pinta el cartel **a los dos
       * lados del eje**, cada uno legible para quien viene de frente. Se hace
       * igual. Cuesta el doble de cuadrados en la misma malla y ni una llamada
       * de dibujo más.
       *
       * Y cada uno se corre a **su** izquierda, que son lados opuestos del
       * eje: no se pisan entre ellos y siguen dejando limpia la raya amarilla.
       */
      const celda = refs.indexOf(calle.ref as string);
      const u = (celda % lado) / lado;
      const v = 1 - (Math.floor(celda / lado) + 1) / lado;

      for (const sentido of [1, -1] as const) {
        const dx = p[2] * sentido;
        const dy = p[3] * sentido;

        const geo = new PlaneGeometry(LETRERO_LADO, LETRERO_LADO, 2, 2);
        const uv = geo.getAttribute("uv");
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(i, u + uv.getX(i) / lado, v + uv.getY(i) / lado);
        }
        /*
         * **Al lado de la raya, no encima.**
         *
         * Se pintaba en el eje de la calle, y el eje de la calle es justo por
         * donde va la raya amarilla: se tapaban por construcción. «Todas están
         * tapadas por la línea amarilla.» Se corre a un costado lo justo para
         * que la raya pase limpia por al lado, que además es donde se pintan
         * de verdad.
         */
        const lx = cx - dy * DESVIO_LETRERO;
        const ly = cy + dx * DESVIO_LETRERO;
        geo.rotateX(-Math.PI / 2);
        geo.rotateY(Math.atan2(-dx, dy));
        geo.translate(lx, 0, -ly);
        piezas.push(sobreElAsfalto(geo, altura, ENCIMA_DE_LA_PINTURA));
      }
    }
  }
  if (!piezas.length) return null;

  const fusionadas = mergeGeometries(piezas, false);
  if (!fusionadas) return null;
  const malla = new Mesh(
    fusionadas,
    new MeshLambertMaterial({
      map: atlas,
      transparent: true,
      side: DoubleSide,
      // Las letras van encima de todo: son lo que hay que leer.
      ...ENCIMA_LETRAS,
      ...UNA_PASADA,
    }),
  );
  malla.name = "letreros";
  return malla;
}

/** Distancia de un punto a una polilínea. */
/**
 * El punto de la polilínea más cercano a `p`, o `null` si no hay polilínea.
 *
 * Es la misma cuenta que `aLaPolilinea` pero devolviendo **dónde** en vez de
 * **cuánto**, y hace falta porque decirle a alguien que vuelva a la raya sin
 * decirle hacia dónde está es medio consejo. Contado jugando, rodando perdido
 * por Fuerteventura: «la instructora me dice que vuelva a la raya verde, será
 * que se la metió por la nariz, porque yo no la veo».
 *
 * Y es que puede no verla: la raya está dibujada, pero si te has ido lo
 * bastante lejos te queda fuera de la pantalla. Un aviso correcto que no se
 * puede obedecer es tan inútil como uno equivocado.
 */
export function puntoMasCercanoDe(
  p: Punto,
  eje: readonly Punto[],
): Punto | null {
  let mejor = Infinity;
  let donde: Punto | null = null;
  for (let i = 0; i < eje.length - 1; i++) {
    const [ax, ay] = eje[i]!;
    const [bx, by] = eje[i + 1]!;
    const dx = bx - ax;
    const dy = by - ay;
    const l = dx * dx + dy * dy || 1;
    const t = Math.max(
      0,
      Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / l),
    );
    const qx = ax + t * dx;
    const qy = ay + t * dy;
    const d = Math.hypot(p[0] - qx, p[1] - qy);
    if (d < mejor) {
      mejor = d;
      donde = [qx, qy];
    }
  }
  return donde;
}

export function aLaPolilinea(p: Punto, eje: readonly Punto[]): number {
  let mejor = Infinity;
  for (let i = 0; i < eje.length - 1; i++) {
    const [ax, ay] = eje[i]!;
    const [bx, by] = eje[i + 1]!;
    const dx = bx - ax;
    const dy = by - ay;
    const l = dx * dx + dy * dy || 1;
    const t = Math.max(
      0,
      Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / l),
    );
    mejor = Math.min(
      mejor,
      Math.hypot(p[0] - (ax + t * dx), p[1] - (ay + t * dy)),
    );
  }
  return mejor;
}

/**
 * Dónde arranca el avión: en la cabecera, **sobre el eje del pavimento**.
 *
 * El umbral que da OurAirports está en la pista pero no exactamente sobre el
 * eje que dibuja OpenStreetMap — se diferencian en unos metros, como todo lo
 * demás—, así que el avión aparecía descentrado. Se proyecta el umbral sobre
 * el eje y se avanza `dentro` metros pista adentro.
 *
 * @returns `[x, z]` en coordenadas del mundo, o `null` si no se puede.
 */
export function arranqueEnPista(
  pista: Pista,
  headingTrue: number,
  dentro = 60,
): readonly [number, number] | null {
  const umbral = Object.values(pista.thresholds).find(
    (u) =>
      u?.xy != null &&
      Math.abs((((u.headingTrue ?? 0) - headingTrue + 540) % 360) - 180) < 20,
  );
  if (!umbral?.xy) return null;

  // Distancia recorrida por el eje hasta el punto más cercano al umbral.
  const eje = pista.centerline;
  let recorrido = 0;
  let mejor = Infinity;
  let dUmbral = 0;
  for (let i = 0; i < eje.length - 1; i++) {
    const [ax, ay] = eje[i]!;
    const [bx, by] = eje[i + 1]!;
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy || 1;
    const l = Math.sqrt(l2);
    const t = Math.max(
      0,
      Math.min(1, ((umbral.xy[0] - ax) * dx + (umbral.xy[1] - ay) * dy) / l2),
    );
    const d = Math.hypot(
      umbral.xy[0] - (ax + t * dx),
      umbral.xy[1] - (ay + t * dy),
    );
    if (d < mejor) {
      mejor = d;
      dUmbral = recorrido + t * l;
    }
    recorrido += l;
  }

  // Y se entra pista adentro, hacia el otro extremo.
  const total = longitudDe(eje);
  const haciaDentro = dUmbral < total / 2 ? 1 : -1;
  const p = sobreElEje(eje, dUmbral + haciaDentro * dentro);
  return p ? [p[0], -p[1]] : null;
}

/** Lo que mide una polilínea. */
/**
 * A cuántos metros del principio del eje cae un punto, medido sobre el eje.
 *
 * Se proyecta sobre cada tramo y se queda con el más cercano. Hace falta para
 * casar dos medidas que vienen de sitios distintos: los umbrales los da
 * OurAirports y el trazado del asfalto OpenStreetMap, y ninguno de los dos sabe
 * del otro.
 */
function alLargoDelEje(eje: readonly Punto[], punto: Punto): number {
  let acumulado = 0;
  let mejor = 0;
  let cerca = Infinity;
  for (let i = 0; i < eje.length - 1; i++) {
    const [ax, ay] = eje[i]!;
    const [bx, by] = eje[i + 1]!;
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy;
    const t =
      l2 === 0
        ? 0
        : Math.max(
            0,
            Math.min(1, ((punto[0] - ax) * dx + (punto[1] - ay) * dy) / l2),
          );
    const d = Math.hypot(punto[0] - (ax + t * dx), punto[1] - (ay + t * dy));
    if (d < cerca) {
      cerca = d;
      mejor = acumulado + t * Math.sqrt(l2);
    }
    acumulado += Math.sqrt(l2);
  }
  return mejor;
}

function longitudDe(eje: readonly Punto[]): number {
  let total = 0;
  for (let i = 0; i < eje.length - 1; i++) {
    total += Math.hypot(
      eje[i + 1]![0] - eje[i]![0],
      eje[i + 1]![1] - eje[i]![1],
    );
  }
  return total;
}

/**
 * Un punto a `d` metros del principio de una polilínea, con su dirección.
 *
 * Existe para que las luces y las líneas de borde se sitúen sobre **el mismo
 * eje con el que se dibuja el asfalto**. Las dos veces que se midieron desde
 * la recta que une los umbrales acabaron en la hierba: son dos rectas
 * parecidas y no la misma.
 *
 * @returns `[x, y, dx, dy]` o `null` si la polilínea es más corta que `d`.
 */
function sobreElEje(
  eje: readonly Punto[],
  d: number,
): readonly [number, number, number, number] | null {
  let recorrido = 0;
  for (let i = 0; i < eje.length - 1; i++) {
    const [ax, ay] = eje[i]!;
    const [bx, by] = eje[i + 1]!;
    const l = Math.hypot(bx - ax, by - ay);
    if (l < 0.001) continue;
    if (recorrido + l >= d) {
      const t = (d - recorrido) / l;
      return [
        ax + (bx - ax) * t,
        ay + (by - ay) * t,
        (bx - ax) / l,
        (by - ay) / l,
      ];
    }
    recorrido += l;
  }
  return null;
}

/**
 * Una luz del balizamiento de la pista, y de qué color se ve **según desde
 * dónde se mire**.
 *
 * Porque así son las de verdad (OACI, Anexo 14): cada luz lleva filtros y
 * ópticas que mandan un color hacia un lado de la pista y otro hacia el otro,
 * o nada. Las de umbral son verdes **hacia fuera**, para quien llega; las de
 * final de pista, rojas **hacia dentro**, para quien rueda hacia esa punta; y
 * las de borde, blancas, salvo los últimos seiscientos metros **según hacia
 * dónde se vaya**. Con umbral desplazado, las de borde de la zona de antes de
 * la barra se ven rojas desde la aproximación. Es exactamente lo que publica
 * el AIP de Fuerteventura para la 01: «3406 m: 1000 m red + 1806 m white +
 * 600 m yellow», y para la 19 «466 m red + 2340 m white + 600 m yellow» — la
 * misma fila de luces, leída desde cada punta.
 *
 * `principio` y `fin` son los dos extremos del eje de la pista tal y como lo
 * trae el fichero; `eje` apunta del uno al otro, en el plano del mundo
 * (x, z). Quien está del lado del fin respecto de la luz —`(ojo − luz) · eje ≥
 * 0`— ve `desdeElFin`; quien está del otro, `desdeElPrincipio`. `null` es que
 * desde ese lado no se ve nada.
 */
export interface LuzDePista {
  /** Dónde está, en coordenadas de la escena (x, y, z). */
  readonly p: readonly [number, number, number];
  /** Hacia dónde queda el fin del eje, en el plano (x, z) del mundo. */
  readonly eje: readonly [number, number];
  readonly desdeElFin: number | null;
  readonly desdeElPrincipio: number | null;
}

/** Los colores del balizamiento, en sRGB. */
export const COLOR_DE_PISTA = {
  blanca: 0xfff0cc,
  ambar: 0xffb03a,
  verde: 0x4ade6a,
  roja: 0xe8402c,
} as const;

/**
 * De qué color ve una luz quien tiene el ojo en `ojo` (x, z del mundo), o
 * `null` si desde ahí no se ve. Es la misma cuenta que hace el sombreador —
 * ver `lucesDeDosCaras` en `material-de-luces.ts`—, escrita aquí para que se
 * pueda comprobar sin tarjeta gráfica.
 */
export function colorVisto(
  luz: LuzDePista,
  ojo: { readonly x: number; readonly z: number },
): number | null {
  const lado =
    (ojo.x - luz.p[0]) * luz.eje[0] + (ojo.z - luz.p[2]) * luz.eje[1];
  return lado >= 0 ? luz.desdeElFin : luz.desdeElPrincipio;
}

/**
 * Dónde va cada luz de la pista y qué color enseña a cada lado.
 *
 * **No depende de por qué cabecera se opera**, y ese es el arreglo. Se
 * pintaban con un color fijo cada una —verde en la punta por la que se sale,
 * roja en la contraria, ámbar en los últimos seiscientos metros de la pista en
 * uso—, así que llegando por la otra punta se veía todo del revés: el rojo de
 * «aquí se acaba» delante del morro en la aproximación y el verde al fondo.
 * Contado en Fuerteventura: «¿a quién le hago caso?». En un aeropuerto de
 * verdad no hay a quién hacerle caso porque no hay contradicción: la misma
 * fila se ve verde desde fuera y roja desde dentro.
 */
export function lucesDePista(
  pista: Pista,
  altura: (p: Punto) => number,
  /** El indicativo OACI del campo, para leer su AIP. Ver `umbrales-publicados.ts`. */
  oaci: string | null = null,
): LuzDePista[] {
  if (!pista.lit) return [];
  const conNombre = Object.entries(pista.thresholds).filter(
    (e): e is [string, Umbral] => e[1] !== null && e[1].xy !== null,
  );
  if (conNombre.length < 2) return [];
  const [[nombreA, a], [nombreB, b]] = conNombre as [[string, Umbral], [string, Umbral]];
  const ancho = pista.widthM ?? 45;

  /*
   * Sobre el eje del pavimento, no sobre la recta de los umbrales: son dos
   * rectas parecidas y distintas, y con las luces a metro y medio del filo la
   * diferencia las mandaba a la hierba. Y de umbral a umbral: el eje de
   * OpenStreetMap es más largo que la pista —en Tenerife, 3390 metros contra
   * 3168 entre umbrales— y contado desde su punta, la fila roja caía ochenta y
   * ocho metros pista adentro.
   */
  const dA = alLargoDelEje(pista.centerline, a.xy!);
  const dB = alLargoDelEje(pista.centerline, b.xy!);
  const [alPrincipio, alFin] = dA <= dB ? [a, b] : [b, a];
  const [nombrePrincipio, nombreFin] = dA <= dB ? [nombreA, nombreB] : [nombreB, nombreA];
  const desde = Math.min(dA, dB);
  const largo = Math.abs(dB - dA);
  if (largo < 1) return [];
  const desplazado = (u: Umbral): number =>
    Math.max(0, Math.min(u.displacedM ?? 0, largo / 2));
  const dPrincipio = desplazado(alPrincipio);
  const dFin = desplazado(alFin);
  /*
   * **Y dónde se acaba la pista para cada uno**, que no siempre es la punta:
   * en La Palma, quien aterriza por la 36 acaba en el umbral 18 —«the last 52
   * m of RWY 36 are not usable for take-off and landing»— y viceversa. Quien
   * va hacia el fin acaba en `hastaFin`, y quien va hacia el principio, en
   * `hastaPrincipio`. Sin el dato, en la punta. Ver `umbrales-publicados.ts`.
   */
  const acabaEnSuUmbral = (llega: string): boolean =>
    !!umbralPublicado(oaci, llega)?.hastaElOtroUmbral;
  const hastaFin = acabaEnSuUmbral(nombrePrincipio) ? largo - dFin : largo;
  const hastaPrincipio = acabaEnSuUmbral(nombreFin) ? dPrincipio : 0;
  // Seiscientos metros o un tercio de la pista, lo que sea menos: OACI.
  const AMBAR = Math.min(600, largo / 3);
  /*
   * **Y las que publica su AIP para quien aterriza por cada cabecera**, que no
   * siempre son todas: las de despegar de Barajas no tienen barra verde,
   * Concepción no tiene ni verde ni roja, y en La Gomera el borde es blanco
   * hasta el final. Ver `lucesDePistaPublicadas`.
   */
  const porElPrincipio = lucesDePistaPublicadas(oaci, nombrePrincipio);
  const porElFin = lucesDePistaPublicadas(oaci, nombreFin);
  // Y los metros de ámbar que da su AIP, donde los da: 400 en El Hierro.
  const ambarHaciaElFin = porElPrincipio.ambarM ?? AMBAR;
  const ambarHaciaElPrincipio = porElFin.ambarM ?? AMBAR;

  const luces: LuzDePista[] = [];
  const poner = (
    s: number,
    lado: number,
    desdeElFin: number | null,
    desdeElPrincipio: number | null,
  ): void => {
    const e = sobreElEje(pista.centerline, desde + s);
    if (!e) return;
    const [px, py, ex, ey] = e;
    const cx = px - ey * lado;
    const cy = py + ex * lado;
    luces.push({
      p: [cx, altura([cx, cy]) + 0.5, -cy],
      // Del plano del fichero al del mundo: la y del fichero es −z.
      eje: [ex, -ey],
      desdeElFin,
      desdeElPrincipio,
    });
  };

  // ── Las de borde, cada cincuenta o sesenta metros por los dos lados ──────
  const { blanca, ambar, verde, roja } = COLOR_DE_PISTA;
  // La que publica su AIP: cincuenta metros en casi todas las de Canarias.
  const SEPARACION = separacionDelBorde(oaci);
  for (let s = SEPARACION / 2; s < largo; s += SEPARACION) {
    // Quien va hacia el fin: rojas en la zona desplazada de su umbral, ámbar
    // en los últimos seiscientos metros por delante, blancas en medio.
    // Y pasado el final de su pista para aterrizar, rojas: ahí ya no es suya.
    const haciaElFin =
      s < dPrincipio || s > hastaFin
        ? roja
        : hastaFin - s < ambarHaciaElFin && porElPrincipio.ambar
          ? ambar
          : blanca;
    // Y quien va hacia el principio, lo mismo desde la otra punta.
    const haciaElPrincipio =
      largo - s < dFin || s < hastaPrincipio
        ? roja
        : s - hastaPrincipio < ambarHaciaElPrincipio && porElFin.ambar
          ? ambar
          : blanca;
    for (const lado of [-1, 1])
      poner(s, lado * (ancho / 2 + 1.5), haciaElPrincipio, haciaElFin);
  }

  // ── Las filas de cabecera ────────────────────────────────────────────────
  /*
   * Una fila cruzando cada punta. Sin desplazado, umbral y final de pista son
   * la misma fila: verde hacia fuera, roja hacia dentro. Con desplazado son
   * dos: la roja en la punta del asfalto, que es donde se acaba para quien
   * rueda hacia ella, y la verde en la barra, que es donde empieza la pista
   * para tocar. Es la barra blanca pintada, vista de noche. Ver
   * `umbral-desplazado.ts`.
   */
  const fila = (
    s: number,
    desdeElFin: number | null,
    desdeElPrincipio: number | null,
  ): void => {
    // Una fila que no se ve desde ningún lado no es una fila.
    if (desdeElFin === null && desdeElPrincipio === null) return;
    for (let k = -5; k <= 5; k++)
      poner(s, k * (ancho / 11), desdeElFin, desdeElPrincipio);
  };
  /*
   * La verde de cada punta es el umbral de quien llega por ella, y la roja,
   * el final de la pista de quien llega por la otra.
   */
  const verdeDelPrincipio = porElPrincipio.umbral ? verde : null;
  const rojaDelPrincipio = porElFin.extremo ? roja : null;
  const verdeDelFin = porElFin.umbral ? verde : null;
  const rojaDelFin = porElPrincipio.extremo ? roja : null;
  // En la punta del principio, quien está fuera está del lado del principio.
  /*
   * Y donde la pista de enfrente acaba en el umbral, las dos filas son una:
   * verde hacia fuera para quien llega y roja hacia dentro para quien rueda
   * hacia ella, en la barra. Lo que queda detrás es el principio de la carrera
   * de despegue de esa cabecera, y no lleva fila. Es La Palma.
   */
  if (hastaPrincipio > 0) {
    fila(dPrincipio, rojaDelPrincipio, verdeDelPrincipio);
  } else if (dPrincipio > 0) {
    fila(0, rojaDelPrincipio, null);
    fila(dPrincipio, null, verdeDelPrincipio);
  } else {
    fila(0, rojaDelPrincipio, verdeDelPrincipio);
  }
  if (hastaFin < largo) {
    fila(largo - dFin, verdeDelFin, rojaDelFin);
  } else if (dFin > 0) {
    fila(largo, null, rojaDelFin);
    fila(largo - dFin, verdeDelFin, null);
  } else {
    fila(largo, verdeDelFin, rojaDelFin);
  }
  return luces;
}

/**
 * Luces de borde de pista y de cabecera.
 *
 * Todas en **una sola instancia**: son doscientas y pico y sueltas serían
 * doscientas llamadas de dibujo. Y el color de cada una lo decide el
 * sombreador según el lado desde el que se mira, así que ser direccionales no
 * cuesta ni una malla ni una llamada más. Ver `lucesDePista`.
 *
 * El PAPI y las luces de aproximación van aparte, en la cabecera en uso: ver
 * `world/aproximacion.ts`.
 */
function luces(
  pista: Pista,
  altura: (p: Punto) => number,
  oaci: string | null,
): Group {
  const grupo = new Group();
  grupo.name = "luces";
  const todas = lucesDePista(pista, altura, oaci);
  if (todas.length === 0) return grupo;

  /*
   * Lo que cada luz enseña a cada lado, en lineal —`setHex` pasa el sRGB a
   * lineal, que es en lo que trabaja el sombreador— y con el cuarto número
   * diciendo si desde ese lado se ve.
   */
  const tono = new Color();
  const aColor = (hex: number | null, destino: Float32Array, k: number) => {
    if (hex === null) {
      destino.set([0, 0, 0, 0], k * 4);
      return;
    }
    tono.setHex(hex);
    destino.set([tono.r, tono.g, tono.b, 1], k * 4);
  };
  const ejes = new Float32Array(todas.length * 2);
  const alFin = new Float32Array(todas.length * 4);
  const alPrincipio = new Float32Array(todas.length * 4);
  const sitios = new Float32Array(todas.length * 3);
  todas.forEach((luz, k) => {
    ejes.set(luz.eje, k * 2);
    aColor(luz.desdeElFin, alFin, k);
    aColor(luz.desdeElPrincipio, alPrincipio, k);
    sitios.set(luz.p, k * 3);
  });

  /*
   * **Veinte centímetros de radio, no cincuenta y ocho.** Una baliza de borde
   * de pista es un casquete de veinte o treinta centímetros; una bola de más
   * de un metro, vista rodando a cinco metros de ella, era un disco naranja
   * del tamaño de un neumático —se vio con fotos en Encarnación—. De lejos no
   * cambia nada: ahí manda el punto de ocho píxeles de abajo, y la esfera solo
   * le gana a menos de unos veinticinco metros, que es cuando se ve la baliza.
   */
  const esfera = new SphereGeometry(0.2, 6, 4);
  esfera.setAttribute("luzEje", new InstancedBufferAttribute(ejes, 2));
  esfera.setAttribute("luzFin", new InstancedBufferAttribute(alFin, 4));
  esfera.setAttribute(
    "luzPrincipio",
    new InstancedBufferAttribute(alPrincipio, 4),
  );
  const deCerca = new MeshBasicMaterial();
  lucesDeDosCaras(deCerca);
  const malla = new InstancedMesh(esfera, deCerca, todas.length);
  malla.name = "luces-pista";
  const m = new Matrix4();
  todas.forEach((luz, k) => {
    m.makeTranslation(luz.p[0], luz.p[1], luz.p[2]);
    malla.setMatrixAt(k, m);
  });
  /*
   * Y la lista entera, para quien quiera preguntar qué se ve desde dónde —las
   * pruebas—: los atributos del sombreador no se leen bien de vuelta.
   */
  malla.userData.luces = todas;
  grupo.add(malla);

  /*
   * **Y las mismas luces otra vez, como puntos que no encogen.**
   *
   * Las de arriba son esferas de veinte centímetros, y a dos kilómetros
   * veinte centímetros no llegan a un píxel: desde el
   * aire la pista se quedaba sin sus luces justo cuando hacen falta. Se vio en
   * cuanto la pista pasó a ser la de la fotografía y dejamos de pintar encima
   * nuestro asfalto negro: «uf, difícil ver la pista ahora».
   *
   * Una luz de verdad no encoge con la distancia. Se ve desde millas porque es
   * **una luz y no un objeto**: lo que llega es su brillo, no su tamaño. Por
   * eso un aeropuerto de noche se reconoce antes que de día, y por eso lo
   * primero que se ve de una pista son sus bordes.
   *
   * Así que van dos veces: la esfera, que manda de cerca y tiene volumen, y
   * una capa de puntos sin atenuación por distancia, que mantiene cuatro
   * píxeles pase lo que pase. De cerca la esfera es mayor y se come al punto;
   * de lejos solo queda el punto, que es justo lo que se ve en la realidad.
   * Con el mismo color por lado que la esfera, que si no de cerca se vería
   * una cosa y de lejos otra.
   */
  const geoPuntos = new BufferGeometry();
  geoPuntos.setAttribute("position", new BufferAttribute(sitios, 3));
  geoPuntos.setAttribute("luzEje", new BufferAttribute(ejes, 2));
  geoPuntos.setAttribute("luzFin", new BufferAttribute(alFin, 4));
  geoPuntos.setAttribute("luzPrincipio", new BufferAttribute(alPrincipio, 4));
  const puntos = new Points(
    geoPuntos,
    new PointsMaterial({
      /*
       * Ocho píxeles, no cuatro. Con cuatro seguían sin dibujar la pista desde
       * el aire: un punto pequeño y claro contra un cielo del atardecer no
       * destaca, y lo que tiene que pasar es que **la fila de luces dibuje el
       * rectángulo de la pista** desde lejos. Ocho lo hace y de cerca lo tapa
       * la esfera igual.
       */
      size: 8,
      // Lo importante de todo esto: sin atenuación, el tamaño es en píxeles de
      // pantalla y no en metros de mundo.
      sizeAttenuation: false,
      // Ni tapan ni son tapadas por el aire: son luces.
      depthWrite: false,
      toneMapped: false,
      /*
       * Y redondas. Un punto sin textura es un cuadrado, y hasta que la esfera
       * de cerca era de más de un metro no se notaba porque lo tapaba; con la
       * baliza a su tamaño de verdad, las luces cercanas salían cuadradas. La
       * misma textura que las luces de posición del avión.
       */
      map: laRedonda(),
      transparent: true,
      alphaTest: 0.05,
    }),
  );
  puntos.name = "luces-pista-lejos";
  /*
   * Y a partir de diez kilómetros, encogiendo: los ocho píxeles son para
   * dibujar la pista desde el circuito y desde la final, no desde la isla de
   * enfrente, donde la pista entera cabía en una barra de colores. Ver
   * `encogerConLaDistancia`.
   */
  encogerConLaDistancia(puntos.material as PointsMaterial, 10000, 0.3);
  lucesDeDosCaras(puntos.material as PointsMaterial);
  grupo.add(puntos);

  /*
   * **Aquí había un segundo PAPI, y estaba siempre en rojo.**
   *
   * Cuatro esferas fijas de color rojo junto a la **primera** cabecera del
   * fichero, puestas «de momento» antes de que existiera el PAPI de verdad. El
   * de verdad —`world/aproximacion.ts`— se monta en la cabecera en uso y
   * cambia de color con el ángulo, que es lo que hace un PAPI.
   *
   * Operando por la 30 en Tenerife Norte, esto eran **cuatro rojas
   * permanentes pintadas en la 12**: *red over red* en el suelo, por sistema,
   * en un juego que existe para enseñar a leer justamente eso. Y operando por
   * la 12, dos PAPI superpuestos con separaciones distintas, uno siempre rojo.
   */

  return grupo;
}

/**
 * Las mangas de viento, donde están de verdad.
 *
 * OpenStreetMap las trae mapeadas —Tenerife Norte tiene dos— y son el
 * instrumento más honesto de un aeródromo: se lee mirándola, sin números y sin
 * saber leer. Un niño que aprende a mirar la manga sabe de dónde viene el
 * viento antes que muchos adultos.
 */
/**
 * Los helipuertos: el círculo y la hache.
 *
 * Es la marca de un área de toma de contacto de verdad —una **H** blanca
 * dentro de un círculo blanco— y está donde OpenStreetMap dice que está. No
 * se inventa el sitio ni el tamaño: el círculo de la señal mide unos dieciocho
 * metros en un helipuerto de aeropuerto, y la hache un tercio de eso.
 *
 * Todavía no se puede aterrizar en ellos, y aun así se pintan. Es lo mismo que
 * con las mangas y los letreros de calle: el campo se señaliza como se
 * señaliza uno de verdad, y quien lo vea desde el aire está viendo lo que hay.
 * El día que haya helicópteros, el sitio ya está marcado.
 */
/**
 * **Todos los helipuertos del campo**: primero los puestos a mano con su fuente,
 * y luego los de OpenStreetMap. El primero es de donde sale el helicóptero.
 */
export function helipuertosDe(aero: Pick<Aerodrome, "helipads" | "helipuertosAMano"> | null | undefined): readonly Punto[] {
  if (!aero) return [];
  return [...(aero.helipuertosAMano?.puntos ?? []), ...(aero.helipads ?? [])];
}

function helipuertos(
  aero: Aerodrome,
  altura: (p: Punto) => number,
): Group {
  const grupo = new Group();
  grupo.name = "helipuertos";
  const sitios = helipuertosDe(aero);
  if (sitios.length === 0) return grupo;
  const textura = helipuertoTextura();
  if (!textura) return grupo;
  for (const [x, y] of sitios) {
    const geo = new PlaneGeometry(LADO_HELIPUERTO, LADO_HELIPUERTO);
    geo.rotateX(-Math.PI / 2);
    const malla = new Mesh(
      geo,
      /*
       * Lambert y no básico: la pintura de un aeródromo se apaga de noche
       * como todo lo demás. Un material sin luz deja la hache blanca
       * brillando sobre una plataforma a oscuras.
       */
      new MeshLambertMaterial({
        map: textura,
        transparent: true,
        depthWrite: false,
        ...ENCIMA_PINTURA,
      }),
    );
    malla.position.set(x, altura([x, y]) + 0.06, -y);
    grupo.add(malla);
  }
  return grupo;
}

/** Lo que mide de lado la señal, m. Ver `helipuertos`. */
const LADO_HELIPUERTO = 20;

/** El dibujo de la señal, una vez y compartido por todas. */
let dibujoDelHelipuerto: CanvasTexture | null | undefined;
function helipuertoTextura(): CanvasTexture | null {
  if (dibujoDelHelipuerto !== undefined) return dibujoDelHelipuerto;
  if (typeof document === "undefined") {
    dibujoDelHelipuerto = null;
    return null;
  }
  const lado = 256;
  const lienzo = document.createElement("canvas");
  lienzo.width = lado;
  lienzo.height = lado;
  const c = lienzo.getContext("2d")!;
  c.strokeStyle = "#e8e2d4";
  c.lineWidth = lado * 0.05;
  c.beginPath();
  c.arc(lado / 2, lado / 2, lado * 0.42, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = "#e8e2d4";
  c.font = `bold ${lado * 0.5}px system-ui, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("H", lado / 2, lado / 2 + lado * 0.02);
  dibujoDelHelipuerto = new CanvasTexture(lienzo);
  // En sRGB, que es en lo que pinta un lienzo. Ver `relojes-cabina.ts`.
  dibujoDelHelipuerto.colorSpace = SRGBColorSpace;
  return dibujoDelHelipuerto;
}

function mangas(
  aero: Aerodrome,
  altura: (p: Punto) => number,
  viento: { readonly de: number | null; readonly kt: number },
): Group {
  const grupo = new Group();
  grupo.name = "mangas";
  if (!aero.windsocks.length) return grupo;

  // Cada manga son un poste y cinco tramos de cono; sueltas, dos mangas ya eran
  // doce llamadas de dibujo y se comían el presupuesto del aeródromo entero.
  //
  // Y no van en dos mallas, una por color, sino **en una sola con el color en
  // los vértices**. Es una llamada menos, que suena a poco, pero es que
  // Tenerife Norte iba por once de doce y todavía faltan las luces de
  // aproximación y el PAPI.
  const piezas: BufferGeometry[] = [];
  const CLARO: readonly [number, number, number] = [0.949, 0.945, 0.925];
  const NARANJA: readonly [number, number, number] = [0.851, 0.31, 0.184];

  const tiñe = (
    geo: BufferGeometry,
    [r, g, b]: readonly [number, number, number],
  ) => {
    const n = geo.getAttribute("position").count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      col[i * 3] = r;
      col[i * 3 + 1] = g;
      col[i * 3 + 2] = b;
    }
    geo.setAttribute("color", new BufferAttribute(col, 3));
    piezas.push(geo);
  };

  /*
   * **La manga dice el viento, y ese es el instrumento entero.**
   *
   * Apunta a donde va el viento —o sea, al contrario de donde viene— y cae
   * tanto como flojo sopla: tumbada del todo a partir de quince nudos, colgando
   * casi a plomo en calma. Es exactamente lo que hace una de verdad, y es el
   * único instrumento de este juego que se lee sin instrucciones, sin números y
   * sin saber leer. Un niño mira la manga y sabe por dónde despegar.
   *
   * Sin dirección —calma o viento variable— se queda colgando, que es lo que
   * hace una manga cuando no hay nada que contar.
   */
  const hacia =
    viento.de === null ? 0 : ((viento.de + 180) % 360) * (Math.PI / 180);
  // Cero es colgando a plomo; uno es horizontal. Quince nudos la ponen tiesa.
  const tiesa = Math.min(1, viento.kt / 15);
  const caida = (1 - tiesa) * (Math.PI / 2);
  const ux = Math.sin(hacia) * Math.cos(caida);
  const uz = -Math.cos(hacia) * Math.cos(caida);
  const uy = -Math.sin(caida);

  for (const [x, y] of aero.windsocks) {
    const base = altura([x, y]);

    const poste = new CylinderGeometry(0.12, 0.16, 6, 6);
    poste.translate(x, base + 3, -y);
    tiñe(poste, CLARO);

    // El cono, a rayas. Cinco tramos, como las de verdad.
    for (let k = 0; k < 5; k++) {
      const largo = 0.7;
      const d = 0.6 + k * 0.72;
      const tramo = new CylinderGeometry(
        0.55 - k * 0.07,
        0.62 - k * 0.07,
        largo,
        8,
        1,
        true,
      );
      // El cilindro nace con el eje en Y; se tumba al eje X y se gira al viento.
      tramo.rotateZ(Math.PI / 2);
      tramo.rotateZ(-caida);
      tramo.rotateY(-hacia);
      tramo.translate(x + ux * d, base + 6 + uy * d, -y + uz * d);
      tiñe(tramo, k % 2 === 0 ? NARANJA : CLARO);
    }
  }

  const fusionada = mergeGeometries(piezas, false);
  if (fusionada) {
    const malla = new Mesh(
      fusionada,
      new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }),
    );
    malla.name = "mangas";
    grupo.add(malla);
  }

  return grupo;
}

/**
 * Las pinturas de la pista: eje, teclas de piano y designador.
 *
 * Los rectángulos se construyen con la **misma función que el pavimento**, en
 * coordenadas del fichero. Se probó a meterlos en un grupo girado al rumbo,
 * que es como se hacen las marcas del escenario sintético, y ahí desaparecían:
 * si el resto del aeródromo se dibuja en coordenadas del mundo, las pinturas
 * también.
 *
 * Los números **salen del fichero**, que es donde está el designador de
 * verdad. Calcularlos del rumbo daría 01 donde pone 02: el número de una
 * pista es su rumbo magnético, y el geométrico no lo es.
 */
/**
 * Las balizas de una pista de hierba: dos filas de tablillas blancas.
 *
 * Es lo que hay en un campo de verdad, y hace el mismo trabajo que la pintura
 * —decir dónde está la pista y hasta dónde llega— con la ventaja de que se ve
 * desde el aire con el sol de frente, que es cuando la pintura desaparece.
 */
function balizas(pista: Pista, altura: (p: Punto) => number): Group {
  const grupo = new Group();
  grupo.name = "marcas";
  const umbrales = Object.entries(pista.thresholds)
    .map((e) => e[1])
    .filter((u): u is Umbral => !!u?.xy);
  if (umbrales.length < 2) return grupo;
  const [a, b] = umbrales as [Umbral, Umbral];
  const ancho = pista.widthM ?? 18;
  const largo = Math.hypot(b.xy![0] - a.xy![0], b.xy![1] - a.xy![1]);
  const ux = (b.xy![0] - a.xy![0]) / largo;
  const uy = (b.xy![1] - a.xy![1]) / largo;

  /**
   * Cada cuánto va una baliza, m.
   *
   * Cuarenta, y estuvieron en cincuenta: lo que hace que una pista se lea
   * desde el aire no es una tablilla, son **dos hileras de puntos que
   * convergen**, y para eso hacen falta puntos suficientes. Con cincuenta, a
   * trescientos metros del umbral no se distinguía ninguno.
   */
  const PASO = 40;
  /**
   * Y lo que mide cada una: un metro de ancho por metro y cuarenta de alto.
   *
   * Más grande que la tablilla de verdad, como todo lo que este juego tiene
   * que verse desde el aire: a media tablilla real no se distingue nada a
   * doscientos metros, y lo que se busca es que la pista se lea **como una
   * hilera de puntos blancos** desde la aproximación.
   */
  const cuantas = Math.max(2, Math.round(largo / PASO));
  const total = (cuantas + 1) * 2;
  const malla = new InstancedMesh(
    new BoxGeometry(1, 1.4, 1),
    new MeshLambertMaterial({ color: PINTURA }),
    total,
  );
  malla.name = "balizas";
  // Y que se vean desde la final: ver `queSeVeaDeLejos`. La caja va de −0,7 a
  // 0,7 en su eje, así que el pie está en −0,7.
  queSeVeaDeLejos(malla, 1, -0.7);
  const m = new Matrix4();
  let k = 0;
  for (let i = 0; i <= cuantas; i++) {
    const d = (i / cuantas) * largo;
    for (const lado of [-1, 1]) {
      const x = a.xy![0] + ux * d - uy * lado * (ancho / 2 + 1.5);
      const y = a.xy![1] + uy * d + ux * lado * (ancho / 2 + 1.5);
      m.makeTranslation(x, altura([x, y]) + 0.5, -y);
      malla.setMatrixAt(k++, m);
    }
  }
  malla.count = k;
  malla.instanceMatrix.needsUpdate = true;
  grupo.add(malla);

  /*
   * **Y dónde empieza la pista, y dónde hay que posarse.**
   *
   * «A ver si veo dónde tengo que tomar tierra.» Con la hilera de tablillas
   * sola no había manera: son todas iguales cada cincuenta metros, así que la
   * pista se veía entera pero **la cabecera no se veía en ninguna parte**, y
   * en un campo de hierba el césped de antes del umbral es el mismo césped que
   * el de después. Tocar veinte metros corto y tocar veinte metros dentro se
   * ven igual, y solo uno de los dos vale.
   *
   * Se marcan las dos cosas que un piloto mira al llegar, y las dos existen:
   *
   * - **La cabecera**, con una fila de tablillas cruzada delante del umbral.
   *   Es lo que lleva un campo de verdad: la puerta por la que se entra.
   * - **El punto de mira**, dos tablillas más grandes a los lados, ciento
   *   cincuenta metros dentro. Es la marca gorda que el asfalto lleva pintada
   *   —a ciento cincuenta metros justos en las pistas de menos de kilómetro y
   *   pico, que es esta— traducida a tablillas, que es lo único que se puede
   *   plantar en un prado. Ahí es donde se ponen las ruedas.
   *
   * Las dos van **fuera** de la pista, como las de verdad: lo que se planta en
   * un sitio donde aterrizan aviones es algo con lo que se choca.
   */
  const RUMBO = Math.atan2(ux, -uy);
  /** A cuánto del umbral va el punto de mira, m. Ver arriba. */
  const PUNTO_DE_MIRA = 150;
  /**
   * Y cuánto antes del umbral va la fila de la cabecera, m.
   *
   * Ocho, y no tres: la fila cruza la pista de lado a lado, así que a tres
   * metros el avión alineado para despegar se sienta encima de sus propias
   * tablillas. Ocho dejan sitio para la cola y siguen leyéndose como la puerta
   * por la que se entra.
   */
  const ANTES = 8;
  /** Cuántas tablillas cruzan la cabecera. */
  const CRUZANDO = 5;

  /*
   * **Y la cabecera va en naranja, que es lo que se ve de lejos.**
   *
   * Los tableros de las cabeceras de los campos de hierba son de verdad
   * naranjas —o naranjas y blancos a cuadros—, y no por gusto: sobre un prado
   * verde a la última hora de la tarde, el blanco se apaga y el naranja no. Y
   * aquí, además, el naranja ya quiere decir «aquí» en el resto del juego: la
   * flecha del sígame, los bastones del señalero, los galones.
   */
  /**
   * **Con el umbral desplazado, la puerta se abre a los lados** (H35d): tres
   * tablillas a cada lado, fuera de la pista, a la altura del umbral nuevo.
   * Cruzándola no pueden ir, porque el trozo de antes es pista para rodar y
   * despegar, y lo que se planta donde ruedan aviones es algo con lo que se
   * choca. Es lo que en el asfalto son las barras de ala del umbral.
   */
  const POR_ALA = 3;
  const puerta = new InstancedMesh(
    new BoxGeometry(2.6, 1.6, 0.5),
    new MeshLambertMaterial({ color: 0xe8752e }),
    2 * Math.max(CRUZANDO, 2 * POR_ALA),
  );
  puerta.name = "cabeceras";
  const mira = new InstancedMesh(
    new BoxGeometry(1.1, 1.6, 6),
    new MeshLambertMaterial({ color: PINTURA }),
    4,
  );
  mira.name = "puntos-de-mira";
  /*
   * **Y las dos, a la vista desde la final.** La puerta naranja es lo que dice
   * dónde empieza la pista, y a dos kilómetros sus tablillas de metro y medio
   * no llegaban a un píxel: se veía la pista y no por dónde se entraba.
   */
  queSeVeaDeLejos(puerta, 1.6, -0.8);
  queSeVeaDeLejos(mira, 1.1, -0.8);

  const plantar = (
    malla: InstancedMesh,
    i: number,
    d: number,
    lado: number,
  ) => {
    const x = a.xy![0] + ux * d - uy * lado;
    const y = a.xy![1] + uy * d + ux * lado;
    m.makeRotationY(RUMBO);
    m.setPosition(x, altura([x, y]) + 0.6, -y);
    malla.setMatrixAt(i, m);
  };

  /*
   * **Y el umbral desplazado, tendido en la hierba** (H35d): el mismo dibujo
   * que en el asfalto —flechas por el eje apuntando al umbral, la fila de
   * puntas justo antes y la barra de lado a lado donde empieza la parte en
   * la que se toca—, porque es el que se reconoce desde la ventanilla en
   * cualquier campo. En un prado no se pinta: se tiende a ras de suelo, con
   * tiras blancas estaquilladas o con cal, que se ruedan por encima sin
   * notarlas. Sin desplazado, nada de esto y todo como siempre. Ver
   * `world/umbral-desplazado.ts`.
   */
  const dA = Math.max(0, Math.min(a.displacedM ?? 0, largo / 2));
  const dB = Math.max(0, Math.min(b.displacedM ?? 0, largo / 2));
  const tendido = new Pintura(altura);
  /** Una figura tendida a `d` del umbral A y `lado` del eje, apuntando hacia B con `signo` uno y hacia A con menos uno. */
  const tender = (d: number, lado: number, puntos: readonly Punto[], signo: number) => {
    const cx = a.xy![0] + ux * d - uy * lado;
    const cy = a.xy![1] + uy * d + ux * lado;
    tendido.poner(puntos.map(([s, t]): Punto => [cx + ux * s * signo - uy * t, cy + uy * s * signo + ux * t]));
  };
  /** Las puntas de la fila de antes del umbral: dos en una pista de dieciocho metros, y no se pisan. */
  const puntas = Math.max(1, Math.floor(ancho / 9));

  let p = 0;
  let q = 0;
  for (const [desde, desplazado] of [
    [0, dA],
    [largo, dB],
  ] as const) {
    const dentro = desde === 0 ? 1 : -1;
    const umbral = desde + dentro * desplazado;
    if (desplazado > 0) {
      for (const ala of [-1, 1])
        for (let i = 0; i < POR_ALA; i++) plantar(puerta, p++, umbral, ala * (ancho / 2 + 3.5 + i * 3.2));
      for (let c = 40; c <= desplazado - 40; c += 60) tender(desde + dentro * c, 0, FLECHA, dentro);
      if (desplazado > 30)
        for (let i = 0; i < puntas; i++)
          tender(umbral - dentro * 15, ((i + 0.5) / puntas - 0.5) * ancho, PUNTA, dentro);
      // La barra: tres metros a lo largo, de borde a borde.
      tender(umbral, 0, [[-1.5, -(ancho - 3) / 2], [1.5, -(ancho - 3) / 2], [1.5, (ancho - 3) / 2], [-1.5, (ancho - 3) / 2]], dentro);
    } else {
      for (let i = 0; i < CRUZANDO; i++) {
        const lado = (i / (CRUZANDO - 1) - 0.5) * (ancho + 3);
        plantar(puerta, p++, desde - dentro * ANTES, lado);
      }
    }
    // El punto de mira, contado desde el umbral, y solo si la pista para aterrizar da para él.
    if (largo - desplazado > PUNTO_DE_MIRA * 2.5) {
      for (const lado of [-1, 1]) {
        plantar(
          mira,
          q++,
          umbral + dentro * PUNTO_DE_MIRA,
          lado * (ancho / 2 + 2.5),
        );
      }
    }
  }
  puerta.count = p;
  puerta.instanceMatrix.needsUpdate = true;
  mira.count = q;
  mira.instanceMatrix.needsUpdate = true;
  grupo.add(puerta);
  if (q) grupo.add(mira);
  const tendida = tendido.geometria();
  if (tendida) {
    const malla = new Mesh(tendida, new MeshLambertMaterial({ color: PINTURA, ...ENCIMA_PINTURA }));
    malla.name = "umbral-desplazado";
    grupo.add(malla);
  }
  return grupo;
}

/**
 * **Las figuras de la zona desplazada**, en metros: la flecha del eje, de
 * treinta de largo, y la punta de flecha de la fila de antes del umbral. El
 * primer número va a lo largo de hacia donde apuntan; el segundo, de lado.
 * Las pinta `marcas` en el asfalto y las tiende `balizas` en la hierba.
 */
const FLECHA: readonly Punto[] = [
  [-15, -0.45],
  [5, -0.45],
  [5, -2.25],
  [15, 0],
  [5, 2.25],
  [5, 0.45],
  [-15, 0.45],
];
const PUNTA: readonly Punto[] = [
  [-4, -3.5],
  [4, 0],
  [-4, 3.5],
  [-1.6, 0],
];

function marcas(
  pista: Pista,
  altura: (p: Punto) => number,
  /** El indicativo OACI del campo, para leer su AIP. Ver `umbrales-publicados.ts`. */
  oaci: string | null = null,
  /** Las ayudas visuales del fichero, para saber dónde está su PAPI. Ver `sitiarPapi`. */
  ayudas: readonly AyudaVisual[] = [],
): Group {
  const grupo = new Group();
  grupo.name = "marcas";

  const umbrales = Object.entries(pista.thresholds).filter(
    (e): e is [string, Umbral] => e[1] !== null && e[1].xy !== null,
  );
  if (umbrales.length < 2) return grupo;

  const ancho = pista.widthM ?? 45;
  /*
   * **Una pista de hierba no lleva pintura.**
   *
   * No se puede pintar el césped: lo que llevan esos campos son **balizas
   * blancas** a los lados —conos, tablillas o medios bidones— cada cincuenta
   * metros, y con eso se ve dónde empieza, dónde acaba y por dónde va. Se vio
   * en cuanto existió el primer campo de hierba: «esas líneas de pintura de la
   * pista, ¿están bien?» No lo estaban.
   */
  if (pista.surface === "grass") return balizas(pista, altura);
  const [[nombreA, a], [nombreB, b]] = umbrales as [
    [string, Umbral],
    [string, Umbral],
  ];
  const ax = a.xy![0];
  const ay = a.xy![1];
  const largo = Math.hypot(b.xy![0] - ax, b.xy![1] - ay);

  const pintura = new Pintura(altura);

  // **Todo se sitúa sobre el eje del pavimento**, no sobre la recta que une
  // los umbrales. Son dos rectas parecidas y no la misma —una viene de
  // OurAirports y la otra de OpenStreetMap—, y medir desde la que no toca
  // desplaza toda la pintura hacia un lado: el eje discontinuo, el punto de
  // toma y las teclas de piano salían descentrados respecto al asfalto.
  //
  // El eje del fichero puede recorrerse en cualquiera de los dos sentidos, así
  // que primero se mira por cuál de los dos umbrales empieza.
  const alRevés =
    Math.hypot(pista.centerline[0]![0] - ax, pista.centerline[0]![1] - ay) >
    Math.hypot(
      pista.centerline[0]![0] - b.xy![0],
      pista.centerline[0]![1] - b.xy![1],
    );

  /*
   * **Dónde cae el umbral A sobre el eje del pavimento.**
   *
   * Las distancias de las marcas se cuentan desde el umbral, pero `sobreElEje`
   * las cuenta desde donde empieza la polilínea de OpenStreetMap, y esas dos
   * cosas no son la misma. En Tenerife Norte el eje mide 3.390 metros y los
   * umbrales están a 3.168: sobran 223 de asfalto —calles de acceso, apartaderos,
   * lo que haya mapeado como parte de la pista— y el umbral 12 empieza en el
   * metro 86.
   *
   * Sin corregirlo, el eje discontinuo se pintaba de 190 a 2.978 contados desde
   * el principio del eje, y **los últimos 413 metros se quedaban en blanco**:
   * justo el extremo de la 30, que es por donde se despega. Se veía exacto —«las
   * líneas van desapareciendo a medida que avanzo por la pista»— porque no
   * desaparecían, es que nunca estuvieron pintadas ahí.
   *
   * Es el mismo fallo de siempre: dos ejes parecidos que no coinciden.
   */
  const desdeElUmbral = alLargoDelEje(pista.centerline, [ax, ay]);

  /** Un rectángulo de pintura centrado a `d` metros del umbral A. */
  const raya = (d: number, lado: number, largoM: number, anchoM: number) => {
    const p = sobreElEje(
      pista.centerline,
      alRevés ? desdeElUmbral - d : desdeElUmbral + d,
    );
    if (!p) return;
    const [ejeX, ejeY, dirX, dirY] = p;
    const sentido = alRevés ? -1 : 1;
    const ux = dirX * sentido;
    const uy = dirY * sentido;
    const px = -uy;
    const py = ux;
    const cx = ejeX + px * lado;
    const cy = ejeY + py * lado;
    const contorno: Punto[] = [
      [
        cx + (ux * largoM + px * anchoM) / 2,
        cy + (uy * largoM + py * anchoM) / 2,
      ],
      [
        cx + (ux * largoM - px * anchoM) / 2,
        cy + (uy * largoM - py * anchoM) / 2,
      ],
      [
        cx - (ux * largoM + px * anchoM) / 2,
        cy - (uy * largoM + py * anchoM) / 2,
      ],
      [
        cx - (ux * largoM - px * anchoM) / 2,
        cy - (uy * largoM - py * anchoM) / 2,
      ],
    ];
    pintura.poner(contorno);
  };

  /**
   * Una figura de pintura —una flecha, una punta de flecha— puesta a `d`
   * metros del umbral A y `lado` del eje, **apuntando hacia B** con `signo`
   * uno y hacia A con menos uno. `puntos` va en metros de la figura: el
   * primero a lo largo de hacia donde apunta, el segundo de lado.
   */
  const figura = (
    d: number,
    lado: number,
    puntos: readonly Punto[],
    signo: number,
  ) => {
    const p = sobreElEje(
      pista.centerline,
      alRevés ? desdeElUmbral - d : desdeElUmbral + d,
    );
    if (!p) return;
    const [ejeX, ejeY, dirX, dirY] = p;
    const sentido = alRevés ? -1 : 1;
    const ux = dirX * sentido;
    const uy = dirY * sentido;
    const px = -uy;
    const py = ux;
    const cx = ejeX + px * lado;
    const cy = ejeY + py * lado;
    const contorno: Punto[] = puntos.map(([s, t]) => [
      cx + ux * s * signo + px * t,
      cy + uy * s * signo + py * t,
    ]);
    pintura.poner(contorno);
  };

  /*
   * **Dónde empieza la pista para aterrizar en cada punta.**
   *
   * Hay cabeceras con el umbral desplazado: el asfalto de antes es pista para
   * rodar y despegar, pero no para tocar. En la 01 de Fuerteventura son mil
   * metros; en la 19, cuatrocientos sesenta. Lo de «aterrizar» —las teclas de
   * piano, el número, el punto de toma y la zona de toma— se cuenta desde el
   * umbral de aterrizaje, y el trozo de antes se pinta como se pinta de
   * verdad: flechas por el eje hacia el umbral y una barra blanca de lado a
   * lado donde empieza. Sin dato, cero, y todo como siempre. Ver
   * `umbral-desplazado.ts`.
   */
  const dA = Math.max(0, Math.min(a.displacedM ?? 0, largo / 2));
  const dB = Math.max(0, Math.min(b.displacedM ?? 0, largo / 2));
  /** Dónde se aterriza por A y por B, en metros desde el umbral A. */
  const tomaA = dA;
  const tomaB = largo - dB;

  // ── Las marcas de una pista, que no son las de una carretera ──────────
  //
  // Con solo el eje discontinuo esto parecía una comarcal. Lo que hace que se
  // lea como pista son **las líneas de borde**: dos trazos continuos de punta
  // a punta que encierran el asfalto. Y luego las marcas que dicen dónde
  // posarse, que son las gordas.

  // Líneas de borde, continuas y **sobre el eje que usa el pavimento**.
  //
  // Iban medidas desde la recta que une los umbrales, que no es exactamente
  // la misma que el eje de OpenStreetMap con el que se dibuja el asfalto. Con
  // unos metros de diferencia y la línea casi en el filo, acababan pintadas
  // sobre la hierba: los chicos se salieron por fuera.
  for (let i = 0; i < pista.centerline.length - 1; i++) {
    const [cax, cay] = pista.centerline[i]!;
    const [cbx, cby] = pista.centerline[i + 1]!;
    const l = Math.hypot(cbx - cax, cby - cay);
    if (l < 1) continue;
    const ex = (cbx - cax) / l;
    const ey = (cby - cay) / l;
    for (const lado of [-1, 1]) {
      const off = lado * (ancho / 2 - 1.5);
      const contorno: Punto[] = [
        [cax - ey * off - ex * 0.45, cay + ex * off - ey * 0.45],
        [cbx - ey * off + ex * 0.45, cby + ex * off + ey * 0.45],
        [
          cbx - ey * off + ex * 0.45 + ey * 0.9,
          cby + ex * off + ey * 0.45 - ex * 0.9,
        ],
        [
          cax - ey * off - ex * 0.45 + ey * 0.9,
          cay + ex * off - ey * 0.45 - ex * 0.9,
        ],
      ];
      pintura.poner(contorno);
    }
  }

  // Eje discontinuo: trazo de 30 m y hueco de 20, que es la proporción real.
  // Con hueco de 30 parecía la línea de una carretera. Entre los umbrales de
  // aterrizaje: antes de un umbral desplazado, el eje lo llevan las flechas.
  for (let d = tomaA + 190; d < tomaB - 190; d += 50) raya(d, 0, 30, 0.9);

  /*
   * **La zona desplazada: flechas y barra.**
   *
   * Flechas blancas por el eje, cada sesenta metros y apuntando al umbral;
   * una fila de puntas de flecha de lado a lado justo antes; y la barra
   * blanca que cruza la pista donde empieza la parte en la que se toca. Es lo
   * que se ve desde la ventanilla en una cabecera así, y lo que dice sin una
   * palabra «por aquí se rueda, se toca pasada la barra».
   */
  for (const [desplazado, desde, signo] of [
    [dA, 0, 1],
    [dB, largo, -1],
  ] as const) {
    if (desplazado <= 0) continue;
    const umbralDeToma = desde + signo * desplazado;
    for (let c = 40; c <= desplazado - 40; c += 60)
      figura(desde + signo * c, 0, FLECHA, signo);
    if (desplazado > 30)
      for (const lado of [-0.36, -0.12, 0.12, 0.36])
        figura(umbralDeToma - signo * 15, lado * ancho, PUNTA, signo);
    raya(umbralDeToma, 0, 3, ancho - 3);
  }

  // Teclas de piano, y **el número de barras no es decorativo**: dice el
  // ancho de la pista de un vistazo. Son pares, con anchura y separación
  // fijas de metro ochenta, y salen doce en una pista de 45 metros, dieciséis
  // en una de 60. Iban ocho a ojo, con la anchura escalada con la pista, que
  // es justo lo que hace que dejen de significar nada.
  const BARRA = 1.8;
  const PASO = BARRA * 2; // barra y hueco, los dos de metro ochenta
  const HUECO_CENTRAL = 3.6; // el eje se deja libre
  // Doce barras en una pista de 45 m, dieciséis en una de 60, ocho en una de
  // 30. Es lo que sale de repartir con paso fijo, y por eso contarlas dice el
  // ancho.
  const barras = Math.max(4, 2 * Math.round(ancho / (2 * PASO * 1.04)));
  // En el umbral de aterrizaje, y pasada la barra si lo hay desplazado.
  for (const d of [
    tomaA + BARRA * 9 + (dA > 0 ? 4 : 0),
    tomaB - BARRA * 9 - (dB > 0 ? 4 : 0),
  ]) {
    for (let k = 0; k < barras / 2; k++) {
      const lado = HUECO_CENTRAL / 2 + BARRA / 2 + k * PASO;
      raya(d, -lado, 30, BARRA);
      raya(d, lado, 30, BARRA);
    }
  }

  /*
   * **La distancia de aterrizaje de cada cabecera**, que es la que manda en
   * el punto de toma y en la zona de toma (OACI, Anexo 14, vol. I, 5.2.5.4 y
   * 5.2.6.3): del umbral de aterrizaje a la otra punta, o al umbral de enfrente
   * si la pista acaba en él, como en La Palma. Ver `umbrales-publicados.ts`.
   */
  const acaba = (n: string) => !!umbralPublicado(oaci, n)?.hastaElOtroUmbral;
  const ldaA = (acaba(nombreA) ? largo - dB : largo) - dA;
  const ldaB = (acaba(nombreB) ? largo - dA : largo) - dB;

  // Punto de toma: los dos rectángulos gordos. Son la referencia visual de
  // dónde apuntar en la aproximación, y en un aeropuerto grande se ven desde
  // muy lejos.
  /*
   * **Y a la distancia de su tabla, no a cuatrocientos en todas.** Cuatrocientos
   * metros es lo de una pista de 2.400 o más; en una de 1.200 a 2.400 van a
   * trescientos, y así se ven en la foto de La Palma. Con cuatrocientos en
   * todas, la pintura decía una cosa y la toma larga —que cuenta con la
   * tabla, ver `puntoDeVisada`— otra.
   *
   * **Y donde hay PAPI, en el origen de su senda** (5.2.5.4): en la 16 de El
   * Hierro, a 133 m y no a trescientos; en la 03L de Gran Canaria, a 461 y no
   * a cuatrocientos. El PAPI es el de su AIP, donde lo pone el fichero o donde
   * se calcula, el mismo que dibujan las luces: ver `origenDeLaSendaVisual`.
   * Se pinta en las dos cabeceras aunque las luces solo se monten en la que
   * se opera, porque la pintura no cambia con el viento.
   */
  const origenA = origenDeLaSendaVisual(pista, nombreA, ayudas, ayudasVisuales(oaci, nombreA));
  const origenB = origenDeLaSendaVisual(pista, nombreB, ayudas, ayudasVisuales(oaci, nombreB));
  const visadaA = puntoDeVisada(ldaA, origenA);
  const visadaB = puntoDeVisada(ldaB, origenB);
  // Las dos señales **empiezan** a su distancia del umbral, y `raya` va
  // centrada: de ahí el medio largo.
  for (const [desde, sentido, visada] of [
    [tomaA, 1, visadaA],
    [tomaB, -1, visadaB],
  ] as const) {
    for (const lado of [-1, 1]) {
      raya(
        desde + sentido * (visada + LARGO_DEL_PUNTO_DE_VISADA / 2),
        lado * (ancho * 0.24),
        LARGO_DEL_PUNTO_DE_VISADA,
        7,
      );
    }
  }

  /*
   * **Zona de toma: los pares de su tabla**, cada ciento cincuenta metros
   * desde el umbral y sin los que caen encima del punto de visada (Anexo 14,
   * 5.2.6.3 y 5.2.6.4). Iban a 150, 550 y 700 en todas las pistas, y la toma
   * larga contaba otra zona: quien jugaba la veía pintada en un sitio y el
   * juego le decía otro. Ahora salen de la misma cuenta, `marcasDeLaZonaDeToma`,
   * y la zona acaba donde acaba esta pintura. Como aquí se pinta en las dos
   * cabeceras, los pares se cuentan por la distancia entre umbrales; y con el
   * punto de visada donde quede, en su tabla o en el PAPI.
   */
  const entreUmbrales = largo - dA - dB;
  for (const [desde, sentido, lda, origen] of [
    [tomaA, 1, ldaA, origenA],
    [tomaB, -1, ldaB, origenB],
  ] as const) {
    for (const d of marcasDeLaZonaDeToma(lda, entreUmbrales, origen)) {
      for (const lado of [-1, 1]) {
        raya(
          desde + sentido * (d + LARGO_DE_LA_BARRA / 2),
          lado * (ancho * 0.24),
          LARGO_DE_LA_BARRA,
          3,
        );
      }
    }
  }

  {
    const juntas = pintura.geometria();
    if (juntas) {
      // Las rayas de borde miden la pista entera: partidas como el asfalto
      // que tienen debajo. Ver `partirLoLargo`.
      const fusionadas = partirLoLargo(juntas);
      const malla = new Mesh(
        fusionadas,
        new MeshLambertMaterial({ color: PINTURA, ...ENCIMA_PINTURA }),
      );
      malla.name = "pintura";
      grupo.add(malla);
    }
  }

  // Y el designador de cada cabecera. Cada una lee al revés que la otra: es el
  // mismo asfalto visto desde los dos lados, y por eso una es la 02 y la otra
  // la 20.
  //
  // La orientación va **horneada en la geometría** y no en la malla, por lo
  // mismo que las rayas: aquí se trabaja en coordenadas del mundo.
  for (const [nombre, d, giro] of [
    [nombreA, tomaA + 100, 0],
    [nombreB, tomaB - 100, Math.PI],
  ] as const) {
    const textura = numberTexture(nombre);
    const geo = new PlaneGeometry(
      ancho * 0.5,
      ancho * 0.62,
      Math.ceil((ancho * 0.5) / LADO_DE_PINTURA),
      Math.ceil((ancho * 0.62) / LADO_DE_PINTURA),
    );
    geo.rotateX(-Math.PI / 2);
    // El giro se calcula **en coordenadas del mundo**, que es donde acaba la
    // geometría: la dirección de la pista allí es `(ux, −uy)`, porque la Y del
    // fichero apunta al norte y el norte es la Z negativa. Girarlo con el
    // ángulo del fichero y colocarlo en el mundo es lo que salía espejado —el
    // «20» se leía al revés—, y es el mismo desajuste de marco que ya había
    // aparecido tres veces con los rumbos.
    /*
     * **Desde el umbral, como todo lo demás.**
     *
     * Aquí se medía desde el principio de la polilínea de OpenStreetMap, y esa
     * no empieza en el umbral: en Tenerife Norte el eje mide 3.390 metros, los
     * umbrales están a 3.168 y el 12 empieza en el metro 86. Con eso, el «12»
     * caía a catorce metros de su umbral —encima de las teclas de piano— y el
     * «30» a ciento ochenta y seis del suyo, pasada la zona de toma. Los cien
     * metros son los de verdad, y son los que ya usaban las rayas.
     *
     * Es el mismo desajuste de dos ejes parecidos que ya se llevó por delante
     * el eje discontinuo y las luces de cabecera. Van tres.
     */
    const p = sobreElEje(
      pista.centerline,
      alRevés ? desdeElUmbral - d : desdeElUmbral + d,
    );
    if (!p) continue;
    const sentido = alRevés ? -1 : 1;
    const dirX = p[2] * sentido;
    const dirY = p[3] * sentido;
    geo.rotateY(Math.atan2(-dirX, dirY) + giro);
    const cx = p[0];
    const cy = p[1];
    geo.translate(cx, 0, -cy);
    const numero = new Mesh(
      sobreElAsfalto(geo, altura, ENCIMA_DE_LA_PINTURA),
      new MeshLambertMaterial({
        map: textura,
        color: textura ? 0xffffff : PINTURA,
        transparent: true,
        side: DoubleSide,
        ...ENCIMA_LETRAS,
        ...UNA_PASADA,
      }),
    );
    // Con nombre, para poder apagarlo: sobre la fotografía el número de la
    // pista ya está pintado en el asfalto de verdad. Ver `game.ts`.
    numero.name = "designador";
    grupo.add(numero);
  }

  return grupo;
}

/**
 * Pista que tiene que quedar por delante para entrar y despegar sin más, m.
 *
 * Seiscientos: la carrera de despegue de el Pykasu con la mitad de propina.
 * Por debajo de esto, entrar donde muere la calle de rodaje **no es una
 * opción**, y para llegar a la cabecera hay que rodar por la propia pista y
 * dar la vuelta al final. Eso es el back-taxi, y así se pide por radio.
 *
 * Es deliberadamente más bajo que `PISTA_QUE_HACE_FALTA`, que responde a otra
 * pregunta: aquélla dice cuánta pista se quiere para **elegir** una salida por
 * intersección habiendo alternativa; ésta dice cuándo ya no hay alternativa.
 *
 * Medido en los aeródromos del juego, entrando por donde hay calle: Silvio
 * Pettirossi, Tenerife Norte, Guaraní, La Palma y Cuatro Vientos dejan más de
 * mil quinientos metros y no se enteran de esto; Pedro Juan Caballero deja
 * novecientos treinta y tampoco. Se quedan cortos la 01 de Mariscal
 * Estigarribia —quinientos cincuenta y nueve—, la 02 de Encarnación
 * —trescientos ochenta y nueve, menos de lo que corre el avión— y las dos
 * cabeceras de Yvytu Rape, que es un campo de novecientos metros con la calle
 * en el medio. Los dos primeros hacen el back-taxi; Yvytu no, porque su pista
 * de hierba es demasiado estrecha para dibujarlo. Ver `ANCHO_PARA_LA_VUELTA`.
 */
export const PARA_ENTRAR_Y_DESPEGAR = 600;

/**
 * Metros de pista que quedan por delante si se entra por donde hay calle de
 * rodaje, despegando por la cabecera que se pide.
 *
 * Devuelve `Infinity` cuando no hay calles dibujadas: sin datos no se puede
 * decir que falte sitio, y quedarse sin respuesta es peor que no preguntar.
 *
 * Se mira la entrada **más cercana a la cabecera**, que es la que más pista
 * deja: si hay varias, el avión usará la que le convenga.
 */
export function pistaTrasLaCalle(aero: Aerodrome, cabecera: string): number {
  const pista = aero.runways[0];
  const umbral = pista?.thresholds?.[cabecera]?.xy;
  if (!pista || !umbral) return Infinity;
  const c = pista.centerline;
  const a = c[0];
  const b = c[c.length - 1];
  if (!a || !b) return Infinity;
  const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (largo < 1) return Infinity;
  const ux = (b[0] - a[0]) / largo;
  const uy = (b[1] - a[1]) / largo;
  /** Dónde cae un punto a lo largo del eje, medido desde el extremo `a`. */
  const alEje = (p: Punto): number => (p[0] - a[0]) * ux + (p[1] - a[1]) * uy;
  const alLado = (p: Punto): number =>
    Math.abs(-(p[0] - a[0]) * uy + (p[1] - a[1]) * ux);

  const desdeElUmbral = alEje(umbral);
  // Hacia dónde se despega: al extremo contrario al de la cabecera.
  const fin = desdeElUmbral < largo / 2 ? largo : 0;

  let entrada = Infinity;
  for (const calle of aero.taxiways ?? []) {
    for (const p of calle.path) {
      // Medio ancho de pista de sobra: lo que se busca es el punto donde la
      // calle toca el asfalto, no la calle entera.
      if (alLado(p) > (pista.widthM ?? 45) / 2 + 40) continue;
      const s = alEje(p);
      if (s < -50 || s > largo + 50) continue;
      if (Math.abs(s - desdeElUmbral) < Math.abs(entrada - desdeElUmbral))
        entrada = s;
    }
  }
  if (!Number.isFinite(entrada)) return Infinity;
  return Math.abs(fin - entrada);
}

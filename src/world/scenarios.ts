/**
 * Escenarios: qué relieve, qué paleta y dónde está la pista.
 *
 * Un escenario es un puñado de números. Esa es la gracia del pipeline
 * elegido (ver docs/adr/0003-terreno-nasadem.md): añadir un desierto, un
 * glaciar o una isla inventada es añadir una entrada a esta lista, no
 * escribir código. Cuando haya mapas de altura reales de NASADEM, el mismo
 * escenario apuntará a un PNG en vez de a una semilla.
 *
 * Con un matiz que enseñó la isla: el ruido suelto hace lomas y sierras, pero
 * no costa. La isla necesitó su generador —`isla-inventada.ts`—, y el
 * desierto o el glaciar necesitarán el suyo; lo que sigue siendo una entrada
 * de esta lista es todo lo demás.
 *
 * Las paletas son de bandas por altitud, de abajo arriba. El color del
 * terreno no viene de ninguna ortofoto: lo elegimos nosotros, y por eso el
 * juego tiene un aspecto propio y no cuesta nada al mes.
 */

import type { Aerodrome } from "./aerodrome";
/*
 * Y cada aeródromo, con sus plataformas sueltas cosidas a su calle. Ver
 * `plataformas-cosidas.ts`: sin esto, noventa y un puestos de Tenerife Sur no
 * tenían por dónde salir.
 */
import { conPlataformasCosidas } from "./plataformas-cosidas";
import { umbralPublicado } from "./umbrales-publicados";
import { ayudasVisuales } from "./sendas-publicadas";
import { origenDeLaSendaVisual } from "./sitio-del-papi";
import SGAS from "../../data/aerodromes/sgas.aero.json";
import GCXO from "../../data/aerodromes/gcxo.aero.json";
import YVYTU from "../../data/aerodromes/yvytu.aero.json";
import GCLA from "../../data/aerodromes/gcla.aero.json";
import GCHI from "../../data/aerodromes/gchi.aero.json";
import GCGM from "../../data/aerodromes/gcgm.aero.json";
import GCTS from "../../data/aerodromes/gcts.aero.json";
import GCLP from "../../data/aerodromes/gclp.aero.json";
import GCRR from "../../data/aerodromes/gcrr.aero.json";
import GCFV from "../../data/aerodromes/gcfv.aero.json";
import LECU from "../../data/aerodromes/lecu.aero.json";
import SGES from "../../data/aerodromes/sges.aero.json";
import SGME from "../../data/aerodromes/sgme.aero.json";
import SGPJ from "../../data/aerodromes/sgpj.aero.json";
import SGEN from "../../data/aerodromes/sgen.aero.json";
import SGCO from "../../data/aerodromes/sgco.aero.json";
import SGAY from "../../data/aerodromes/sgay.aero.json";
import SGPI from "../../data/aerodromes/sgpi.aero.json";
import type { Ciudad } from "./ciudad";
import type { ParcheDeRelieve } from "./parches-de-relieve";
import type { Lago } from "./lagos";
import type { Laguna } from "./lagunas";
import type { Mano } from "./circuito";
import { deFrente, type Meteo } from "./meteo";
import type { IslaInventada } from "./isla-inventada";

export interface TerrainBand {
  /** Altitud a la que empieza la banda, en metros. */
  from: number;
  /** Color hexadecimal. */
  colour: number;
}

/**
 * Cuántas veces más ancho es el mapa del horizonte que el de al lado.
 *
 * Seis. Con los dieciocho kilómetros de Tenerife son ciento ocho, y el Teide
 * —que está a treinta y siete y medio— entra con sitio de sobra. Lo usan el
 * extractor y el terreno, y **tienen que estar de acuerdo**: si no, el anillo
 * se dibuja a otra escala que el agujero que deja el mapa fino y aparece un
 * escalón de trescientos metros alrededor del aeropuerto.
 */
export const VECES_LEJOS = 6;

/**
 * Y cuántas veces es este escenario en concreto.
 *
 * Seis para todos hasta que apareció el primer escenario con **un segundo
 * aeropuerto al que ir**: el mundo tiene que llegar hasta él con sitio para la
 * aproximación, y Tenerife Norte a Tenerife Sur son cincuenta y cuatro
 * kilómetros, justo en el borde de los cincuenta y cuatro que da un seis.
 *
 * **Y ensanchar no es repartir las mismas muestras sobre más kilómetros**: el
 * mapa lejano se regenera con más muestras, de forma que los metros por muestra
 * no suban de los doscientos sesenta de hoy, que son los que hacen que el Teide
 * se reconozca. Ver el ADR 0007.
 */
export function vecesLejosDe(esc: Pick<Scenario, "vecesLejos">): number {
  return esc.vecesLejos ?? VECES_LEJOS;
}

/**
 * A qué aeropuertos se puede ir desde éste, siempre como lista.
 *
 * `destino` admite uno suelto o varios porque casi todos tienen uno y
 * escribirlo en una lista de un elemento es ruido. Quien lo lee no se entera
 * de la diferencia: aquí siempre es una lista, vacía incluida.
 */
export function destinosDe(esc: Pick<Scenario, "destino">): readonly string[] {
  const d = esc.destino;
  if (!d) return [];
  return typeof d === "string" ? [d] : d;
}

/**
 * El indicativo OACI del campo, si es un aeródromo con uno.
 *
 * Es el `id` del fichero del aeródromo —así se llama el fichero y así lo pide
 * el METAR—, de modo que no hay una segunda lista que mantener. Los escenarios
 * inventados sin aeródromo no llevan ninguno, porque inventarse un indicativo
 * es inventarse el de alguien.
 */
export function oaciDe(esc: Pick<Scenario, "aerodrome">): string | null {
  return esc.aerodrome?.id ?? null;
}

export interface Scenario {
  id: string;
  nameKey: string;
  /**
   * De qué país es, para agruparlos en el hangar.
   *
   * Cuatro sitios caben en una fila y no hace falta agrupar nada. Veinte no
   * caben de ninguna manera, y agruparlos por país es lo que un niño reconoce
   * sin leer, porque la bandera se reconoce antes que el nombre.
   *
   * `inventado` es su propio grupo a propósito: el Valle de la Cordillera y la
   * Llanura del Chaco son sitios paraguayos de nombre pero no son ningún
   * aeropuerto de verdad, y mezclarlos con Silvio Pettirossi diría que existen.
   * La isla Yvyty, que no está en ningún mapa, va con ellos.
   */
  pais: "py" | "es" | "inventado";
  /** Semilla del generador. Cambiarla cambia el relieve por completo. */
  seed: number;
  /** Lado del terreno, en metros. */
  size: number;
  /** Resolución de la malla. Más segmentos, más detalle y más coste. */
  segments: number;
  /** Altura máxima del relieve, en metros. */
  reliefHeight: number;
  /** Escala horizontal del ruido: números altos, montañas más juntas. */
  reliefScale: number;
  /** Peso del ruido de crestas frente al suave, 0 a 1. */
  ridgeMix: number;
  /** Cota del agua. El relieve por debajo queda sumergido. */
  waterLevel: number;
  /**
   * Cuántos metros se espera que la pista quede por encima del agua.
   *
   * Veinte por defecto, y no es una manía: la primera pista del Valle de la
   * Cordillera cayó **dentro del cauce del río** y no se descubrió hasta
   * arrancar el juego. Desde entonces hay una prueba que lo comprueba en todos
   * los escenarios.
   *
   * Se declara aquí, y solo aquí, cuando un campo de verdad está a la orilla:
   * en Lanzarote la pista corre a cien metros del mar con su cota a nueve y
   * medio. Bajar la lámina para que pasara la prueba sería quitarle el mar;
   * aflojar la prueba para todos sería perder el guardarraíl. Se declara la
   * excepción, con su motivo, y el guardarraíl sigue en pie.
   *
   * Encarnación la tuvo declarada en dos metros, y no era una orilla: era la
   * cota del aeródromo mal puesta, cien metros por debajo de la de verdad.
   * Una excepción que tapa un dato malo es la más cara de todas, porque la
   * prueba que lo habría cazado se apartó para dejarlo pasar.
   */
  orilla?: number;
  /** Ancho del cauce principal, en metros. 0 para no excavar río. */
  riverWidth: number;
  /**
   * **La isla inventada**, si este escenario es una: el relieve sale de
   * `isla-inventada.ts` y no del ruido suelto, que no sabe hacer costa. Con
   * la misma semilla, la misma isla. Ver `ISLA_YVYTY`.
   */
  isla?: IslaInventada;
  bands: readonly TerrainBand[];
  water: number;
  /** Color del rebote del suelo para el relleno hemisférico. */
  fill: number;
  sky: { horizon: number; zenith: number };
  fog: { colour: number; density: number };
  /**
   * Pista: centro en coordenadas de mundo, rumbo **verdadero** en grados, y
   * longitud y anchura en metros.
   */
  runway: {
    x: number;
    z: number;
    heading: number;
    length: number;
    width: number;
    /**
     * Color del firme de la pista de juguete, si no es el de siempre. Ver
     * `buildRunway` en `terrain.ts`.
     */
    firme?: number;
    /**
     * Metros de asfalto antes del umbral de aterrizaje de la cabecera en uso,
     * si lo tiene desplazado. Ver `world/umbral-desplazado.ts`.
     */
    desplazado?: number;
    /** Y los de la cabecera de la otra punta, que solo hacen falta para pintarla. */
    desplazadoEnfrente?: number;
    /**
     * Si aterrizando por la cabecera en uso la pista acaba en el umbral de
     * enfrente y no en la punta del asfalto, como publica su AIP. Ver
     * `world/umbrales-publicados.ts`.
     */
    acabaEnElOtroUmbral?: boolean;
    /** Y lo mismo para quien aterriza por la otra punta. */
    acabaEnElOtroUmbralEnfrente?: boolean;
    /**
     * Del umbral de aterrizaje de la cabecera en uso al origen de la senda de
     * su PAPI, m, o `null` si no tiene: ahí empieza el punto de visada, y con
     * él la zona de toma. Ver `origenDeLaSendaVisual` en `sitio-del-papi.ts`.
     */
    origenDeLaSenda?: number | null;
    /** Y el de la otra punta. */
    origenDeLaSendaEnfrente?: number | null;
  };
  /**
   * Declinación magnética del escenario: grados que hay que **sumar al rumbo
   * verdadero para obtener el magnético**.
   *
   * Existe porque el número pintado en una pista es su rumbo magnético, y sin
   * declinación un escenario inventado enseñaría una relación entre rumbo y
   * designador que no se cumple en ningún sitio del mundo. Los valores son
   * los de la región que representa el escenario: unos trece grados al oeste
   * en Paraguay, unos nueve en Canarias.
   *
   * En los aeródromos extraídos no se usa esto: allí el designador es el de
   * verdad y viene en el propio fichero.
   */
  magneticVariation: number;
  /**
   * El relieve medido, si lo hay.
   *
   * Cuando está, **manda él**: no se genera ruido, ni se excava río, ni se
   * dibuja isla, ni hace falta buscar semilla. Lo rellena `main.ts` antes de
   * construir el juego, porque son trescientos kilobytes que no tienen por qué
   * ir en el paquete inicial.
   *
   * Sale de Copernicus DEM GLO-30, que se puede usar comercialmente con
   * atribución. Ver `docs/adr/0005-que-se-puede-comprar.md`.
   */
  relieve?: { readonly datos: Int16Array; readonly resolucion: number };

  /**
   * Cuántas veces más ancho que el mapa fino es el del horizonte.
   *
   * Seis si no se dice otra cosa. Lo sube un escenario que tenga un segundo
   * aeropuerto al que volar, para que quepa. Ver `vecesLejosDe`.
   */
  vecesLejos?: number;

  /**
   * Cuántas muestras por lado tiene el **mapa lejano**, si no las mismas que
   * el fino.
   *
   * Nació atado a `segments`, y con un solo destino eso valía: el mundo era
   * siete veces el mapa fino y cada muestra cubría trescientos metros. Con la
   * red de verdad deja de valer — Tenerife Norte necesita 324 km para
   * alcanzar La Palma y El Hierro, y repartir las mismas 416 muestras en ese
   * ancho deja cada una en **779 metros**: exactamente el «Minecraft» que se
   * acababa de quitar, y con el Teide dentro.
   *
   * Así que se desatan. El mapa fino sigue con las suyas —es el que se pisa y
   * el que cuesta triángulos— y el lejano lleva las que haga falta para que
   * el horizonte siga siendo un horizonte. Se paga en kilobytes de fichero,
   * que es donde se puede pagar: mil muestras por lado son dos megas de
   * relieve, y las ortofotos de ese escenario ya pesan más.
   */
  segmentosLejos?: number;

  /**
   * El aeropuerto al que se puede ir volando desde aquí.
   *
   * Es el identificador de **otro escenario** de esta misma lista, y no un
   * aeródromo suelto: lo que hace falta para aterrizar allí es todo lo que
   * tiene un escenario —su pista, su torre, su plataforma, su meteorología—, y
   * eso ya está escrito una vez.
   *
   * Y tiene que caber en el mundo: el banco lo comprueba contra `vecesLejos`,
   * con sitio de sobra para la aproximación. Ver `entre-aerodromos.ts`.
   *
   * **Pueden ser varios.** Nació como uno solo —«volar a otro aeropuerto»,
   * ADR 0007— y con uno se quedó corto en cuanto alguien voló de verdad:
   * desde El Hierro se ven La Gomera y La Palma las dos en el horizonte, se
   * pone rumbo a la que se quiera, y solo una tenía pista. Contado así: «¿y
   * el aeropuerto de La Palma?».
   *
   * Cada destino de la lista cuesta un mundo vecino entero —su relieve, su
   * ortofoto, su aeródromo— así que no se ponen por poner: se ponen los que
   * se ven desde aquí y a los que iría alguien. Ver `destinosDe`.
   */
  destino?: string | readonly string[];

  /**
   * El relieve del horizonte, si lo hay: el mismo sitio, seis veces más ancho.
   *
   * Existe porque **el Teide no cabía**. El mapa fino de Tenerife Norte mide
   * dieciocho kilómetros de lado y llega a nueve de la pista; el Teide está a
   * treinta y siete y medio. Lo que se veía al fondo y se confundía con él era
   * la Cumbre de Tigaiga: mil seiscientos setenta y un metros a once
   * kilómetros y medio, en la dirección exacta de la cabecera 30.
   *
   * Ensanchar el mapa fino no valía. Con las mismas muestras repartidas en
   * cien kilómetros, cada una cubre doscientos sesenta metros y el aeródromo
   * se queda sin relieve alrededor, que es justo donde hace falta.
   */
  relieveLejano?: { readonly datos: Int16Array; readonly resolucion: number };

  /**
   * **El relieve fino de lo que el horizonte alisa**: el Teide, los roques,
   * el cañón del Paraná bajo Itaipú. Solo los que caen en el horizonte de
   * este mundo. Ver `world/parches-de-relieve.ts` y el ADR 0022.
   */
  parches?: readonly ParcheDeRelieve[];

  /**
   * **Los lagos**: agua de tierra adentro a su propia cota, con su contorno
   * de OpenStreetMap. Ver `world/lagos.ts`.
   */
  lagos?: readonly Lago[];

  /**
   * **Las lagunas, balsas y embalses del mapa fino**, cada una a su cota,
   * en metros de este mundo. Ver `world/lagunas.ts`.
   */
  lagunas?: readonly Laguna[];

  /**
   * La ciudad de alrededor, si la hay: dónde hay casas y por dónde van las
   * carreteras. Ver `ciudad.ts`, que explica por qué no son casas de verdad.
   */
  ciudad?: Ciudad;

  /** El tiempo que hace. Lo pone `conViento`, y de él sale la cabecera en uso. */
  meteo?: Meteo;
  /**
   * El viento que hace aquí **casi siempre**, de dónde viene y cuánto sopla.
   *
   * Es climatología del sitio, no el tiempo de hoy: el alisio del nordeste en
   * Canarias, el norte húmedo del Paraguay. Se usa cuando no hay METAR, que es
   * casi siempre, y de él sale **la cabecera en uso**.
   *
   * Sin esto el juego daba tres nudos del norte en los once campos, y con norte
   * franco en Tenerife Norte gana la 30 — la cuenta estaba bien y el dato mal.
   * «No entiendo por qué en TFN siempre se despega igual, hacia la 30 cuando lo
   * normal es 12; el 80 % del tiempo el viento viene del norte.» Con el alisio
   * puesto —del nordeste, que es de donde viene de verdad— gana la 12, que es
   * la que opera y la que lleva el ILS. Ver `vientoDeCasa`.
   *
   * **Y con él va el resto del tiempo típico del sitio**: el techo de nubes, la
   * visibilidad y la temperatura. El alisio no viene solo — trae la capa de
   * estratocúmulos que en Canarias llaman el mar de nubes, y que es lo primero
   * que se ve desde el aire. Sin esto el cielo salía vacío en casi todos los
   * vuelos, porque solo había nubes si un METAR las anunciaba.
   */
  vientoDominante?: Partial<Meteo>;
  /**
   * Un aeródromo real extraído, si lo hay.
   *
   * Cuando está, manda él: la cota sale de sus datos medidos, el pavimento lo
   * dibuja él con sus calles de rodaje y sus plataformas, y la pista de
   * juguete del escenario no se dibuja. El relieve de alrededor sigue siendo
   * procedimental hasta que entre el mapa de alturas real.
   */
  aerodrome?: Aerodrome;
  /**
   * **El circuito de tránsito que publica el AIP**, por cabecera: de qué lado
   * de la pista se vuela despegando y aterrizando por ella.
   *
   * Donde el AIP lo publica no hay nada que deducir: los aeropuertos de
   * Canarias lo dibujan del lado del mar, y quien lo aprenda aquí tiene que
   * encontrárselo igual en la carta. Donde publica los dos lados —Los Rodeos,
   * norte y sur— o donde no lo sabemos, no se pone y lo decide el terreno.
   * Ver `formaDelCircuito`.
   *
   * Con `ligero` y `resto` cuando el AIP separa el tráfico ligero —categorías
   * A y B— del resto: Lanzarote tiene su circuito de avionetas al otro lado.
   */
  circuitoPublicado?: Readonly<Record<string, CircuitoPublicado>>;
  /**
   * **La altitud a la que publica el AIP ese circuito**, en pies sobre el nivel
   * del mar: es la que marca el altímetro con el QNH, no la altura sobre el
   * campo. Donde no la publica —todas las islas, y Minga Guazú— no se pone, y la
   * altura es la de costumbre o la que pida el terreno. Ver `formaDelCircuito`.
   *
   * Con `convencional` y `reactor` cuando el AIP los separa, que es Asunción.
   */
  altitudDelCircuito?: AltitudDelCircuito;
  /**
   * **Cuánta cola aguanta la pista preferente, en nudos, si el AIP lo dice.**
   *
   * La preferente es la cabecera escrita en `runway`, y se mantiene con poco
   * viento de cola: cinco nudos, el número de siempre —ver
   * `COLA_QUE_SE_AGUANTA`—. Hay campos que publican el suyo, y manda el
   * publicado: La Palma opera por la 36 «siempre y cuando la componente de
   * viento en cola no exceda de 10 kt» (AIP España, AD 2-GCLA, 20.3).
   */
  colaPreferente?: number;
  /**
   * **La cabecera de siempre**, la preferente, cuando el viento ha movido la
   * operación a la otra. La pone `conViento`, que es quien sabe cuál era la
   * escrita antes de cambiar `runway`; sin ella, la de siempre es la que hay.
   * Ver `flight/la-pista-de-hoy.ts`.
   */
  cabeceraDeSiempre?: string;
  /**
   * **Un mundo que no sale en el hangar**, porque es el de un cuento y no el de
   * un vuelo suelto: Barajas, donde empieza el viaje largo de Ara. Está en la
   * lista como los demás —con su relieve, su ciudad y sus pruebas— y lo abre
   * su capítulo; en el menú del vuelo libre no aparece.
   */
  fueraDelHangar?: boolean;
  /**
   * **Si el viento no cambia la cabecera**, porque la otra punta de esta pista
   * no es una salida. En Barajas, la 18R no publica TORA —no se despega por
   * ella nunca— y lo que hace el aeropuerto con viento del sur es pasarse a la
   * configuración sur, que sale por la 14L: otra pista, y el juego opera una
   * sola. Ver `MADRID_BARAJAS`.
   */
  sinCambioDeCabecera?: boolean;
  /**
   * **El aeródromo, bajado al abrir el mundo** y no con el juego. Barajas son
   * novecientos cuarenta kilobytes de OpenStreetMap —noventa comprimidos— que
   * solo usa el primer capítulo del viaje largo, y con un `import` de los de
   * arriba los bajaba todo el mundo en la primera visita, vuele o no a Madrid.
   * Así el escenario está en la lista sin `aerodrome`, y con la pista de la
   * cabecera escrita a mano para que nada se rompa si alguien lo mira antes de
   * tiempo; quien lo abre lo completa con `conSuAerodromo`, y una prueba mira
   * que esa pista sea la misma que sale del fichero.
   */
  aerodromoAparte?: {
    readonly cargar: () => Promise<{ readonly default: unknown }>;
    /** La cabecera por la que se opera, la que se le pasaría a `pistaDe`. */
    readonly despegaPor: string;
  };
}

/**
 * **El escenario entero**, con su aeródromo, si lo trae aparte. Ver
 * `Scenario.aerodromoAparte`: lo llama quien va a montar el mundo, antes del
 * relieve, y a los demás escenarios no les hace nada.
 */
export async function conSuAerodromo(e: Scenario): Promise<Scenario> {
  if (e.aerodrome || !e.aerodromoAparte) return e;
  const aero = (await e.aerodromoAparte.cargar()).default as Aerodrome;
  return {
    ...e,
    runway: pistaDe(aero, e.aerodromoAparte.despegaPor),
    aerodrome: conPlataformasCosidas(aero),
  };
}

/** Un lado publicado, para todos o separando las avionetas del resto. */
export type CircuitoPublicado =
  | Mano
  | { readonly ligero: Mano; readonly resto: Mano };

/** Una altitud publicada, pies: para todos, o separando los reactores del resto. */
export type AltitudDelCircuito =
  | number
  | { readonly convencional: number; readonly reactor: number };

/**
 * Valle de la Cordillera — escenario de partida.
 *
 * Inspirado en la cordillera de los Altos y el valle del río Paraguay:
 * lomas suaves y verdes, un río ancho y una pista de tierra en el llano.
 * Es el escenario donde se aprende a volar, así que el relieve es amable y
 * la pista es larga y está a la vista.
 */
export const VALLE_CORDILLERA: Scenario = {
  id: "valle-cordillera",
  nameKey: "scenario.valle.name",
  pais: "inventado",
  seed: 19540514,
  size: 14000,
  segments: 384,
  reliefHeight: 520,
  reliefScale: 3.1,
  ridgeMix: 0.35,
  waterLevel: 46,
  riverWidth: 420,
  // Recorrido de oscuro a claro, no seis verdes parecidos. La versión
  // anterior tenía cuatro bandas entre #7fa663 y #9a9d5c y el valle entero se
  // leía como una alfombra: si el color lo ponemos nosotros, tiene que
  // notarse. De abajo arriba: fondo húmedo de valle, verde de ladera, verde
  // claro de loma, pastizal seco, ocre y roca.
  bands: [
    { from: -100, colour: 0x35603f },
    { from: 55, colour: 0x4d7f47 },
    { from: 130, colour: 0x6d9b52 },
    { from: 215, colour: 0x94ac5e },
    { from: 305, colour: 0xbba874 },
    { from: 400, colour: 0xa9968a },
  ],
  water: 0x3e7f9c,
  fill: 0x4d6b45,
  sky: { horizon: 0xe6edf2, zenith: 0x4d92d4 },
  fog: { colour: 0xd2e0ea, density: 0.00005 },
  // Emplazamiento elegido buscando el tramo más llano y seco del valle:
  // 142 m de cota, en el llano del norte y a casi tres kilómetros del cauce.
  // Una pista dentro del río no la ve nadie hasta que despega.
  runway: { x: 800, z: 4600, heading: 90, length: 1100, width: 30 },
  // Paraguay: declinación oeste de unos trece grados.
  magneticVariation: 13,
};

/**
 * Chaco — llanura seca, casi sin relieve, horizonte hasta donde alcanza.
 *
 * Es el escenario fácil: no hay contra qué chocar. Sirve para practicar
 * aterrizajes y para el primer vuelo de alguien que no ha volado nunca.
 */
export const CHACO: Scenario = {
  id: "chaco",
  nameKey: "scenario.chaco.name",
  pais: "inventado",
  seed: 18701201,
  size: 16000,
  segments: 320,
  reliefHeight: 85,
  reliefScale: 1.7,
  ridgeMix: 0.05,
  waterLevel: 8,
  riverWidth: 260,
  bands: [
    { from: -100, colour: 0x6f7a45 },
    { from: 22, colour: 0x93924f },
    { from: 45, colour: 0xb5a468 },
    { from: 68, colour: 0xd2bd8c },
  ],
  water: 0x4f8a8c,
  fill: 0x8a7f52,
  sky: { horizon: 0xf4e9d4, zenith: 0x62a2d6 },
  fog: { colour: 0xe8dcc4, density: 0.00006 },
  runway: { x: 300, z: -200, heading: 30, length: 1400, width: 34 },
  magneticVariation: 13,
};

/**
 * Isla Yvyty — una isla volcánica pequeña en medio del mar, **inventada**.
 *
 * El primero de los inventados que pide el issue #14. No es ninguna isla de
 * verdad ni lleva el nombre de ninguna: «yvyty» es «cerro» en guaraní, y eso
 * es lo que es, un cerro que sale del agua. Diez kilómetros de punta a punta y
 * mil cincuenta metros de cumbre, como Nevis o Saba, no como Tenerife.
 *
 * Lo que se enseña dentro sí es de verdad, y es lo de siempre: el viento, el
 * circuito, la toma. Y lo que trae de nuevo es lo que trae una isla: la pista
 * en una repisa entre el mar y la montaña —como La Palma—, el circuito que no
 * puede ir del lado del monte y el mar que no perdona una toma larga.
 *
 * **El viento** es el alisio del sudeste, porque el cielo de los inventados es
 * el de Asunción —ver `sitioDelCielo`—: a veinticinco grados sur, sobre el
 * mar, el viento de casi siempre viene de ahí. Por eso la pista corre de
 * sudeste a noroeste, y por eso los acantilados altos están en la costa del
 * sudeste, que es la que el mar se come.
 *
 * Sin indicativo OACI: inventarse uno es inventarse el de alguien.
 */
export const ISLA_YVYTY: Scenario = {
  id: "isla-yvyty",
  nameKey: "scenario.islaYvyty.name",
  pais: "inventado",
  vientoDominante: { vientoDe: 130, vientoKt: 12, temp: 24 },
  seed: 20261218,
  size: 14000,
  segments: 384,
  // La cumbre, para quien divide por esto —la vegetación, por ejemplo—: el
  // relieve de la isla va de cero a aquí, como el generado.
  reliefHeight: 1050,
  reliefScale: 1,
  ridgeMix: 0,
  waterLevel: 2,
  riverWidth: 0,
  isla: {
    centro: [-200, -300],
    eje: 130,
    semiejes: [5000, 3500],
    // La punta del cono, que no existe: el cráter la corta, y lo más alto
    // queda en su borde, a mil cincuenta y pico.
    cumbre: 1150,
    barlovento: 130,
    barrancos: 12,
    conos: 6,
    // Al sudoeste, en la costa de través al viento: ahí la colada dejó la
    // repisa, y la pista corre a lo largo de ella, de cara al alisio.
    fajana: {
      x: -2420,
      z: 2340,
      rumbo: 130,
      medioLargo: 1750,
      medioAncho: 450,
      cotaMar: 22,
      cotaMonte: 34,
    },
  },
  /*
   * **La paleta de una isla volcánica, de abajo arriba**: el fondo del mar,
   * el callao negro de las calas y las bocas de los barrancos, la tierra parda
   * de la costa —tabaiba y piedra—, el verde oliva de las medianías, el verde
   * oscuro del monte de niebla donde se pega la nube del alisio, el brezo de
   * arriba y el picón rojizo de la cumbre. Las mismas bandas que se ven
   * subiendo por La Gomera, sin copiar ninguna isla.
   */
  //
  // Más oscuras de lo que parece que deberían: el sol de mediodía de la
  // latitud de Asunción aclara y calienta las laderas que le miran, y con las
  // primeras —un ocre de #8a7a58 en la costa— la isla entera salía color
  // playa, con los árboles como motas encima. Y la playa, negra: la arena
  // clara es de islas viejas o de conchas, y una isla volcánica joven tiene
  // playas de arena negra y de cantos. Con la banda clara de antes, cada cala
  // era un trozo de desierto.
  //
  // Lo que no sale de una banda —la roca de basalto en las paredes, la lava
  // reciente, los conos de picón, la fajana— lo pinta `colourFor` con lo que
  // le pasa la isla. Ver `Volcan` en `terrain.ts`.
  bands: [
    { from: -300, colour: 0x3f504f },
    { from: 2, colour: 0x34312e },
    { from: 8, colour: 0x5a4a3a },
    { from: 170, colour: 0x545238 },
    { from: 400, colour: 0x46583a },
    { from: 760, colour: 0x4d4b38 },
    { from: 900, colour: 0x5e4436 },
  ],
  water: 0x3f6a80,
  fill: 0x6a6a4c,
  sky: { horizon: 0xe1e9ec, zenith: 0x4a8acb },
  fog: { colour: 0xdbe4e8, density: 0.00003 },
  // En la fajana, a veintiocho metros sobre el mar. Mil metros: lo que pide
  // una avioneta con sitio de sobra, y lo que cabe en una repisa.
  //
  // Y el firme, oscuro: asfalto con árido de basalto, que es el que hay en
  // una isla así. El pardo de las pistas de juguete era del color de la
  // ladera, y en final a dos kilómetros la pista no se veía. Con la franja
  // clara alrededor —ver `FRANJA_DE_PISTA`— y las marcas blancas, se lee
  // como cualquier pista de verdad desde el aire.
  runway: { x: -2420, z: 2340, heading: 130, length: 1000, width: 23, firme: 0x4a4744 },
  // La de los demás inventados, que viven bajo el mismo cielo: trece grados
  // oeste. Con 130° verdaderos, 143° magnéticos: la 14 y la 32.
  magneticVariation: 13,
};

/**
 * Silvio Pettirossi — el primero de verdad.
 *
 * Aquí la pista no la ponemos nosotros: sale del extractor, con sus 54 calles
 * de rodaje, sus 21 plataformas y sus umbrales medidos. La 02/20 tiene 3359
 * metros y **cae trece de un extremo al otro**, un 0,39 %, y eso se nota al
 * aterrizar.
 *
 * El relieve de alrededor sigue siendo procedimental hasta que entre el mapa
 * de alturas real: es el llano del río Paraguay, así que un terreno suave y
 * bajo se parece bastante a lo que hay. Lo que es real es el aeropuerto.
 *
 * Y el número pintado en la pista tampoco lo calculamos: viene del propio
 * fichero, que es donde está el de verdad. El umbral 02 apunta a diez grados
 * verdaderos — calcularlo nosotros habría pintado un 01.
 */
/**
 * Dónde está la pista de un aeródromo extraído, en el formato que espera un
 * escenario: centro, rumbo verdadero, longitud y anchura.
 *
 * Sale de los umbrales medidos, así que el avión aparece donde aparecería de
 * verdad y la guía de pista apunta a donde tiene que apuntar.
 */
/**
 * Viento de cola que se acepta con tal de no hacer el back-taxi, en nudos.
 *
 * Cinco. Es el número de siempre para un ligero: por debajo no cambia nada que
 * se note en la carrera de despegue, y por encima sí. Aquí decide algo más
 * que la carrera —decide si el vuelo empieza con un minuto largo de rodaje por
 * la pista— y por eso está escrito y no supuesto.
 */
const COLA_QUE_SE_AGUANTA = 5;

/**
 * La cabecera que toca con este viento.
 *
 * Se opera por la que da más viento de frente, que es la regla de verdad y la
 * única que hace falta: el viento de cara acorta la carrera de despegue y la de
 * aterrizaje, y el de cola las alarga. Con viento variable o en calma se queda
 * la que venga escrita, porque **un aeropuerto que cambia de cabecera cada
 * partida no se aprende**, y aprenderse un sitio es de lo que va esto.
 */
export function conViento(esc: Scenario, meteo: Meteo): Scenario {
  const aero = esc.aerodrome;
  if (!aero || meteo.vientoDe === null || esc.sinCambioDeCabecera) return { ...esc, meteo };
  const pista = aero.runways[0];
  const nombres = pista
    ? Object.entries(pista.thresholds)
        .filter((e) => e[1]?.xy)
        .map((e) => e[0])
    : [];
  if (nombres.length < 2) return { ...esc, meteo };

  let mejor = nombres[0]!;
  let masFrente = -Infinity;
  for (const nombre of nombres) {
    const r = pistaDe(aero as unknown as Aerodrome, nombre);
    const f = deFrente(r.heading, meteo);
    if (f > masFrente) {
      masFrente = f;
      mejor = nombre;
    }
  }

  /*
   * **Y tres nudos no valen un back-taxi.**
   *
   * Hay cabeceras a las que no se llega rodando por calles: la calle muere en
   * el otro extremo y para ponerse ahí hay que entrar en la pista, recorrerla
   * al revés y dar la vuelta. Es una maniobra de verdad y el juego la sabe
   * hacer —ver `backTaxiDesde`—, pero cuesta un minuto largo de rodaje, y eso
   * solo se paga cuando el viento lo vale.
   *
   * La regla es la que usa cualquiera con una avioneta en un campo sin torre:
   * **se despega con viento de cola mientras sea poco**. Cinco nudos es lo que
   * se acepta sin pensarlo; por encima, se va uno a la otra cabecera aunque
   * haya que rodar.
   *
   * Sin esto, Mariscal Estigarribia hacía el back-taxi en todos los vuelos:
   * el tiempo de por defecto son tres nudos del norte, la 01 gana por seis y
   * la 19 —que tiene la plataforma al lado— se quedaba sin usar nunca.
   *
   * Solo protege a la cabecera **escrita**, y a propósito: si la del escenario
   * ya es de las que piden back-taxi —la 02 de Encarnación—, esto no la mueve.
   * Ahí el back-taxi es la operación normal del campo, no un capricho del
   * viento.
   */
  const escrita = nombres.find(
    (n) =>
      Math.abs(
        pistaDe(aero as unknown as Aerodrome, n).heading - esc.runway.heading,
      ) < 1,
  );
  /*
   * **Y la preferente se mantiene con poco viento, haya back-taxi o no.**
   *
   * Esto protegía a la cabecera escrita solo cuando la otra pedía un
   * back-taxi. Fuera de ese caso, **cuatro nudos de brisa daban la vuelta al
   * aeropuerto**: en Los Rodeos, una mañana con 250/4 —la brisa terrestre de
   * madrugada, que ahí es de todos los días— movía la operación a la otra
   * cabecera. Contado jugando: «¿por qué SIEMPRE despego desde TFN justamente
   * del lado contrario al más frecuente?».
   *
   * Un aeropuerto de verdad no hace eso. Tiene **pista preferente** —por
   * procedimientos, por ayudas a la aproximación, por ruido— y la mantiene
   * mientras el viento de cola no pase de cinco nudos, que es el número de
   * OACI y el mismo que ya estaba escrito aquí para el back-taxi. Sobre eso,
   * se cambia.
   *
   * Y hay un motivo de juego además del real, y es el de siempre: **un
   * aeropuerto que cambia de cabecera cada partida no se aprende**, y
   * aprenderse un sitio es de lo que va esto.
   */
  if (escrita && escrita !== mejor) {
    const cola = -deFrente(
      pistaDe(aero as unknown as Aerodrome, escrita).heading,
      meteo,
    );
    if (cola <= (esc.colaPreferente ?? COLA_QUE_SE_AGUANTA)) mejor = escrita;
  }

  return {
    ...esc,
    runway: pistaDe(aero as unknown as Aerodrome, mejor),
    meteo,
    /*
     * Y cuál era la de siempre, que al cambiar `runway` se pierde: es lo que
     * espera ver quien ya ha volado aquí. La primera que se apuntó vale, por
     * si a un escenario ya pasado por aquí le llega otro parte.
     */
    ...((esc.cabeceraDeSiempre ?? escrita)
      ? { cabeceraDeSiempre: esc.cabeceraDeSiempre ?? escrita }
      : {}),
  };
}

function pistaDe(aero: Aerodrome, despegaPor?: string): Scenario["runway"] {
  const pista = aero.runways[0]!;
  const umbrales = Object.entries(pista.thresholds).filter(
    (e): e is [string, NonNullable<(typeof e)[1]>] => e[1]?.xy != null,
  );
  if (umbrales.length < 2)
    throw new Error(`${aero.id}: la pista no tiene dos umbrales situados`);

  /*
   * **Por qué cabecera se opera.**
   *
   * No es un detalle: la elige el viento, y de ahí sale todo lo demás —de qué
   * punta se despega, por dónde se entra, qué número va pintado delante y qué
   * puesto de estacionamiento queda cerca—.
   *
   * En Tenerife Norte la preferente es la 30, y eso no lo dice un dato: lo dijo
   * quien trabaja al lado de la cabecera. Operando por la 12 se aterrizaba con
   * viento sur, que allí es raro.
   *
   * Lo que falta para hacerlo bien es viento de verdad, y con él la lección de
   * la manga —que ya se extrae, dos en Tenerife—. Queda apuntado.
   */
  const [salida, llegada] = despegaPor
    ? [
        umbrales.find(([n]) => n === despegaPor) ?? umbrales[0]!,
        umbrales.find(([n]) => n !== despegaPor) ?? umbrales[1]!,
      ]
    : [umbrales[0]!, umbrales[1]!];

  const [ax, az] = salida[1].xy!;
  const [bx, bz] = llegada[1].xy!;
  // Z invertida: en el fichero la Y apunta al norte y en el mundo del juego el
  // norte es la Z negativa.
  const mundoA: readonly [number, number] = [ax, -az];
  const mundoB: readonly [number, number] = [bx, -bz];

  return {
    x: (mundoA[0] + mundoB[0]) / 2,
    z: (mundoA[1] + mundoB[1]) / 2,
    /**
     * El rumbo **medido entre los dos umbrales**, no el publicado.
     *
     * En Silvio Pettirossi el publicado es 190° y el asfalto corre a 192,5°.
     * Dos grados y medio parecen nada, y en setecientos metros de carrera son
     * treinta metros de deriva: más de media pista. El avión arrancaba bien
     * centrado y se salía a la hierba antes de despegar.
     *
     * El publicado se redondea y el asfalto no. Para volar hay que seguir al
     * asfalto; el número redondeado es el que va pintado en la cabecera, y de
     * eso se encarga el designador.
     */
    heading:
      ((Math.atan2(mundoB[0] - mundoA[0], -(mundoB[1] - mundoA[1])) * 180) /
        Math.PI +
        360) %
      360,
    length: Math.round(Math.hypot(bx - ax, bz - az)),
    width: pista.widthM ?? 45,
    /*
     * **Y dónde empieza la pista para aterrizar**, que en algunas cabeceras
     * no es la punta. Se entra por la de salida —es la misma punta por la que
     * se aterriza con este rumbo— y la otra se guarda para pintarla. Sin el
     * dato, cero: todo como siempre. Ver `umbral-desplazado.ts`.
     */
    desplazado: salida[1].displacedM ?? 0,
    desplazadoEnfrente: llegada[1].displacedM ?? 0,
    /*
     * **Y hasta dónde se aterriza**, que no siempre es la punta: en La Palma
     * cada cabecera acaba en el umbral de la otra. Lo dice el AIP y no el
     * fichero: ver `umbrales-publicados.ts`.
     */
    acabaEnElOtroUmbral: !!umbralPublicado(aero.id, salida[0])?.hastaElOtroUmbral,
    acabaEnElOtroUmbralEnfrente: !!umbralPublicado(aero.id, llegada[0])?.hastaElOtroUmbral,
    /*
     * **Y dónde empieza el punto de visada**: en el origen de la senda del
     * PAPI, si su AIP se lo pone, que es el que pinta la pista y el que mira
     * la toma larga. Ver `puntoDeVisada` en `flight/toma-larga.ts`.
     */
    origenDeLaSenda: origenDeLaSendaVisual(
      pista,
      salida[0],
      aero.visualAids ?? [],
      ayudasVisuales(aero.id, salida[0]),
    ),
    origenDeLaSendaEnfrente: origenDeLaSendaVisual(
      pista,
      llegada[0],
      aero.visualAids ?? [],
      ayudasVisuales(aero.id, llegada[0]),
    ),
  };
}

export const PETTIROSSI: Scenario = {
  id: "pettirossi",
  /*
   * El norte del Paraguay: el viento manda del norte y del nordeste casi todo
   * el año, y solo gira al sur con los frentes fríos. Ocho nudos.
   */
  vientoDominante: { vientoDe: 20, vientoKt: 8, techoM: 1500, temp: 28 },
  nameKey: "scenario.pettirossi.name",
  pais: "py",
  seed: 19161017,
  /*
   * **Veintidós kilómetros, y son por el río.**
   *
   * Con catorce, el mundo llegaba a siete kilómetros de la pista y el río
   * Paraguay se quedaba fuera: el puente Remanso está a 10,7 km, la bahía a
   * 11,6 y el centro de Asunción a 12,5. Quien lo probó salió a buscarlo y se
   * perdió — «estoy buscando el río Paraguay, el que pasa por debajo del puente
   * del Chaco, pero estoy desorientado»—, y es que estaba buscando algo que no
   * existía.
   *
   * Y el río no es un adorno de Asunción: **es lo que se reconoce desde el
   * aire**. Antes que la pista, antes que la ciudad.
   *
   * El paso de relieve sube de 36 a 57 metros, y aquí eso da igual: en estos
   * veintidós kilómetros el terreno va de cincuenta a ciento sesenta metros y
   * es llano de verdad. Donde el paso importaría —el aeródromo— el terreno se
   * aplana de todos modos y el asfalto lo dibuja OpenStreetMap.
   */
  size: 22000,
  segments: 384,
  // Asunción está en el llano: nada de cordilleras. Lo más alto de la zona
  // son lomas suaves, y el aeropuerto está a 89 m.
  reliefHeight: 150,
  reliefScale: 4.2,
  ridgeMix: 0.12,
  /*
   * **Cincuenta y seis metros: la lámina del río Paraguay.**
   *
   * No es una perilla ni un número bonito, es una cota medida. Con el mapa
   * ensanchado a veintidós kilómetros el río entra, y en el relieve de
   * Copernicus se ve solo: por debajo de cincuenta y seis metros aparece una
   * cinta estrecha y continua que baja del noroeste al sur, serpenteando. Por
   * debajo de sesenta ya no es el río, es toda la llanura de inundación.
   *
   * El aeropuerto está a ochenta y tres, así que ni se entera. Y el borde de la
   * lámina lo pone el terreno de verdad, con sus meandros y sus islas, que es
   * exactamente lo que no consigue un río dibujado a mano — el de antes era un
   * archipiélago de charcos.
   */
  waterLevel: 56,
  riverWidth: 900,
  // Ajustadas al relieve **medido**, que en estos catorce kilómetros va de 54 a
  // 161 m. Con las bandas del relieve inventado —que llegaban a 240— todo salía
  // del mismo verde y no se distinguía una loma de un valle.
  bands: [
    { from: -20, colour: 0x3d6b44 },
    { from: 60, colour: 0x55854c },
    { from: 85, colour: 0x6f9a55 },
    { from: 110, colour: 0x8fa961 },
    { from: 140, colour: 0xb5a878 },
    { from: 165, colour: 0xa89688 },
  ],
  water: 0x5b7f6a,
  fill: 0x4f7048,
  sky: { horizon: 0xe9eef1, zenith: 0x5397d8 },
  fog: { colour: 0xd8e3ea, density: 0.000045 },
  // La pista, sacada del propio fichero.
  //
  // No vale poner (0, 0): el origen del aeródromo es su **punto de
  // referencia**, que en Silvio Pettirossi está a casi trescientos metros de
  // la pista. El avión aparecía en la hierba mirando al asfalto de lejos.
  runway: pistaDe(SGAS as unknown as Aerodrome),
  // Deducida de los propios datos: el umbral 02 apunta a 10° verdaderos.
  magneticVariation: 10,
  aerodrome: conPlataformasCosidas(SGAS as unknown as Aerodrome),
  /*
   * **Por el este, por las dos cabeceras**, los convencionales a 1.500 pies y
   * los reactores a 1.800, los dos con QNH (AIP Paraguay, AD 2.1-48, la carta de
   * aproximación visual del 1 de octubre de 2026, y AD 2.1-48.1, del 18 de abril
   * de 2024: «tránsito del aeródromo: sector "E"»). El oeste es del circuito de
   * la base aérea de Ñu Guazú, pegada al sur.
   */
  circuitoPublicado: { "02": "derecha", "20": "izquierda" },
  altitudDelCircuito: { convencional: 1500, reactor: 1800 },
  /**
   * **Y de Asunción se sale a algún sitio, que es lo que faltaba.**
   *
   * Este juego es paraguayo y durante meses **volar de una pista a otra solo
   * se podía en Canarias**: las ocho islas tenían su red y los campos
   * paraguayos, ninguno. Contado jugando: «yo no sé la de veces que he
   * querido despegar de una pista y llegar a otra y todavía en Paraguay no he
   * encontrado el modo». Y no lo encontraba porque no existía.
   *
   * Al principio solo cabían dos rutas —la granja y Encarnación—, porque se
   * daba por hecho que ensanchar el mundo más allá de trescientos kilómetros
   * costaba demasiado. **Se midió, y no era el ancho lo que costaba**: con las
   * mismas muestras de relieve, un mundo de 748 km dibuja los mismos
   * triángulos que uno de 462. Lo que pesa es cada aeropuerto vecino que se
   * monta, y eso tiene su propio tope. Ver el ADR 0010.
   *
   * Así que de Asunción sale ya todo lo que sale de verdad. Medido con la
   * misma cuenta que usa `destinos.test.ts` —el eje más largo, más los nueve
   * kilómetros de sitio para aproximar—:
   *
   *     a Yvytu Rape     146 km  ·  eje 138  ·  veces ≥ 13,4
   *     a Concepción     200 km  ·  eje 200  ·  veces ≥ 19,0
   *     a Encarnación    277 km  ·  eje 221  ·  veces ≥ 20,9
   *     a Guaraní        270 km  ·  eje 269  ·  veces ≥ 25,3
   *     a Pedro Juan     336 km  ·  eje 289  ·  veces ≥ 27,1
   *     a Estigarribia   475 km  ·  eje 355  ·  veces ≥ 33,1
   *
   * Treinta y cuatro veces son 748 km de mundo: el Chaco central por el
   * oeste y el Paraná por el este, y la foto del horizonte sigue en el mismo
   * nivel de zoom que ya tenía.
   *
   * **Y que sea Yvytu Rape no es solo porque quepa.** Es la pista de la
   * granja: de la terminal internacional a casa. Un chico de Asunción que
   * despega de donde ve despegar los aviones de verdad y aterriza en una
   * pista de hierba con una manga y una vaca al lado aprende, en un vuelo, lo
   * que separa un aeropuerto de un aeródromo — que es una de las cosas que
   * este juego quiere enseñar.
   */
  /*
   * Y el resto son las rutas que el país vuela o ha volado de verdad:
   * Encarnación, Ciudad del Este y Pedro Juan Caballero las tuvo Sol del
   * Paraguay —la de Ciudad del Este, además, Paranair con reactores—;
   * Concepción la vuela el transporte aéreo militar con un CASA 212; y
   * Mariscal Estigarribia es la del Chaco que anunció en 2024 el gobernador de
   * Boquerón. Ver el ADR 0010.
   *
   * Y los dos del sur que no tienen línea y sí vuelos: Pilar, 199 km, el de
   * los vuelos a requerimiento, y Ayolas, 247, el de los aviones de
   * Yacyretá. Los dos caben de sobra en este mundo.
   *
   * Son ocho y no se montan las ocho a la vez: ver `vecinosQueSeMontan`.
   */
  destino: [
    "yvytu-rape",
    "encarnacion",
    "guarani",
    "concepcion",
    "pedro-juan",
    "estigarribia",
    "pilar",
    "ayolas",
  ],
  vecesLejos: 34,
};

/**
 * Tenerife Norte — el segundo aeródromo real, y el que pone a prueba todo.
 *
 * Silvio Pettirossi está en el llano, a 89 metros, con una pista que cae trece.
 * Tenerife Norte está **en una meseta a seiscientos treinta**, entre el macizo
 * de Anaga y el Teide, y su 12/30 cae diecisiete metros de una cabecera a la
 * otra. Todo lo que en Asunción se podía dar por bueno por casualidad —la cota,
 * el aplanado, el desnivel de la pista— aquí no cuela.
 *
 * Lo que trajo el extractor sin tocar nada: pista 12/30 de 3168 metros
 * medidos, 35 calles de rodaje, **trece puntos de espera** —Asunción no tiene
 * ninguno mapeado— y **dos mangas de viento**, que son las primeras del juego.
 *
 * El relieve sigue siendo procedimental. Es una isla volcánica: crestas duras,
 * el mar cerca por los dos lados y una meseta en medio. El Teide de verdad
 * está a treinta kilómetros y no cabe en el escenario; lo que sí cabe, y es lo
 * que se ve al despegar de la 12, es el macizo y la costa.
 *
 * **Ni la semilla ni la isla son números al azar.** El primer intento fue
 * buscar una semilla con mar: mil cuatrocientas cuarenta combinaciones, y
 * ninguna lo tenía. El ruido fractal hace cordilleras que siguen y siguen, no
 * tierra rodeada de agua. Así que la isla se dice —ver `island`— y la semilla
 * se elige midiendo, con `scripts/buscar-semilla.mjs`.
 */
export const TENERIFE_NORTE: Scenario = {
  id: "tenerife-norte",
  /*
   * **La primera ruta del juego a otro aeropuerto**, y la más corta de las que
   * se pueden hacer con los campos que ya están extraídos: cincuenta y cuatro
   * kilómetros hasta Tenerife Sur, por encima de la cumbre o por la costa. Es
   * un vuelo de verdad, de los que se hacen a diario.
   *
   * Con seis, el mundo llega a cincuenta y cuatro y el aeropuerto de destino
   * caería justo en el borde, sin sitio para el circuito. Con siete llega a
   * sesenta y tres: nueve kilómetros de margen, que es una aproximación
   * entera. Lo comprueba `destinos.test.ts`.
   */
  /*
   * **La red de Binter, que es como se vuela Canarias de verdad.**
   *
   * Desde Los Rodeos se va todos los días a media provincia, y el juego
   * declaraba un solo destino. Preguntado jugando después de despegar hacia
   * el oeste: «desde TFN no veo La Palma, ¿al final puedo hacer ese trayecto
   * o no lo tenemos contemplado?».
   *
   * Cinco, ordenados por distancia: Tenerife Sur 54 km, La Gomera 99, Gran
   * Canaria 112, La Palma 139 y El Hierro 169. El que manda el ancho es El
   * Hierro, que pide 178 km con sitio para aproximar.
   *
   * Lanzarote y Fuerteventura quedan fuera a propósito: están a 272 y 242, y
   * pedirle a un escenario un mundo de 550 kilómetros ya no es ensancharlo.
   * Ésas se vuelan desde Gran Canaria, que es exactamente como se hace.
   */
  destino: [
    "tenerife-sur",
    "la-gomera",
    "gran-canaria",
    "la-palma",
    "el-hierro",
  ],
  vecesLejos: 18,
  /*
   * Y con sus propias muestras en el mapa lejano: con las 416 del fino, 324
   * km dan 779 metros por muestra. Con 1.024 se quedan en 316, que es lo que
   * hay hoy con un mundo cinco veces más pequeño. Ver `segmentosLejos`.
   */
  segmentosLejos: 1024,
  /*
   * **El alisio**, que en Canarias sopla del nordeste el año entero y es el que
   * decide por qué cabecera se opera: con él, la 12. Doce nudos, que es lo
   * normal de una tarde de alisio en Los Rodeos.
   */
  vientoDominante: { vientoDe: 40, vientoKt: 12, techoM: 900, temp: 21 },
  nameKey: "scenario.tenerife.name",
  pais: "es",
  // Elegida midiendo con `scripts/buscar-semilla.mjs`, que puntúa dos cosas:
  // que el terreno de alrededor esté a la cota del aeropuerto y que **no haya
  // un muro en la prolongación del eje de pista**. La primera versión tenía
  // +658 m de montaña a 2,7 km de la cabecera, y eso no es Los Rodeos: es un
  // circo. Se despega y se entra por donde se entra de verdad.
  seed: 19770329,
  size: 18000,
  segments: 416,
  // Una isla volcánica no tiene lomas: tiene aristas. De ahí que la mezcla de
  // crestas sea alta y la escala más apretada que en el llano paraguayo.
  // Mil setecientos, no dos mil doscientos. El macizo de Anaga anda por los
  // mil metros y el aeropuerto está a 632: con el relieve más alto salían
  // paredes de seiscientos metros a los dos lados de la pista.
  reliefHeight: 1700,
  // Escala amplia a propósito. Con el ruido más apretado el relieve salía
  // picado como corteza de árbol: mucho detalle y ninguna forma. Una isla
  // volcánica tiene barrancos largos que bajan del centro al mar, no grumos.
  reliefScale: 3.4,
  ridgeMix: 0.55,
  // **El nivel del mar es el nivel del mar.** Con relieve medido esto deja de
  // ser una perilla que se toca hasta que quede bonito y pasa a ser un dato: el
  // Atlántico está a cero. Antes hubo que inventarse una isla —una elipse
  // escrita a mano con su centro, sus semiejes y su rumbo— porque de mil
  // cuatrocientas cuarenta combinaciones de semilla y parámetros ninguna daba
  // un Tenerife con mar. Ahora el mar viene en los datos.
  waterLevel: 2,
  // Tenerife no tiene ríos: tiene barrancos, que son otra cosa y no los
  // excava esto. Mejor ninguno que uno falso.
  riverWidth: 0,

  bands: [
    // Ajustadas al relieve **medido**: de cero a 1.671 m. La laurisilva del
    // norte, el pinar por encima, y la roca desnuda arriba del todo.
    { from: -50, colour: 0x6b6a55 },
    { from: 120, colour: 0x7a7c5c },
    { from: 400, colour: 0x3f5d3a },
    { from: 800, colour: 0x4f6b41 },
    { from: 1150, colour: 0x6e5f52 },
    { from: 1450, colour: 0x9c8e7f },
  ],
  water: 0x3f6a80,
  fill: 0x53614a,
  sky: { horizon: 0xdfe7ea, zenith: 0x4a86c8 },
  /*
   * Bruma, pero **poca**: el aire del Atlántico no es el del Chaco, y desde La
   * Laguna se ve el Teide.
   *
   * Con seis cienmilésimas, a los treinta y siete kilómetros del Teide quedaba
   * medio punto porcentual de montaña sin comerse la niebla, o sea nada: el
   * horizonte que se acaba de traer no se habría visto. Con dieciocho
   * millonésimas queda en el sesenta por ciento, que es exactamente la pinta
   * que tiene un volcán a esa distancia — azulado y ahí.
   */
  fog: { colour: 0xdae4e8, density: 0.000018 },
  /*
   * **La preferente es la 12.**
   *
   * Aquí estuvo la 30 y era un error, y conviene dejarlo escrito porque el
   * dato vino de un testimonio y el testimonio se corrigió a sí mismo: «¿por
   * qué SIEMPRE despego desde TFN justamente del lado contrario al más
   * frecuente?». Lo que lo decide sin depender de nadie son dos cosas
   * objetivas: el alisio sopla del nordeste el año entero —con él la 30 lleva
   * viento de cola— y **el ILS de Los Rodeos está en la 12**, que es como se
   * llega los días que la meseta está metida en el mar de nubes, que son
   * muchos.
   *
   * Se mantiene con hasta cinco nudos de cola. Por encima se opera la 30, que
   * es lo que pasa las mañanas de brisa terrestre del suroeste.
   */
  runway: pistaDe(GCXO as unknown as Aerodrome, "12"),
  /**
   * Nueve grados, y no es la declinación geomagnética de Canarias —que anda
   * por los cinco al oeste—. Es la que hace que **el número pintado y la
   * brújula digan lo mismo**: el asfalto corre a 110,7° verdaderos y la
   * cabecera pone 12.
   *
   * Es la misma convención que en Silvio Pettirossi y es deliberada: la
   * lección regalada de este juego es alinearse con la pista, mirar el rumbo y
   * ver el número del suelo. Si no coinciden, no hay lección.
   */
  magneticVariation: 9,
  aerodrome: conPlataformasCosidas(GCXO as unknown as Aerodrome),
  /*
   * Sin circuito publicado a propósito: Los Rodeos publica **dos**, el norte y
   * el sur (AIP España, AD 2-GCXO, 22.4), así que el lado lo decide el terreno
   * de cada avión. Del norte dice «maintain minimum 1000 ft AGL». Ver
   * `formaDelCircuito`.
   */
};

/**
 * Yvytu Rape — el aeródromo de Granja Óga, y el primero hecho a medida.
 *
 * «No es lo mismo un aeródromo para avionetas que un aeropuerto internacional
 * y, francamente, estar rodando y rodando aburre, especialmente con una
 * avioneta que en la pista parece un juguete.» Exacto, y no se arregla con
 * ajustes: en Tenerife Norte la plataforma está a dos kilómetros de la
 * cabecera y una de las dos patas del rodaje es larga por geometría. Aquí no:
 * el puesto está a ciento cincuenta metros del punto de espera, así que se
 * arranca, se rueda medio minuto y se vuela.
 *
 * **Y es inventado a propósito.** No sale de OpenStreetMap —no hay geometría
 * de terceros en su fichero— sino dibujado a mano para que quepa exactamente
 * lo que hace falta: novecientos metros de hierba, una calle, tres puestos, un
 * hangar, la casa de la granja y la manga. Un campo así existe a cientos por
 * todo Paraguay, y es donde de verdad aprende a volar quien aprende.
 *
 * La pista es de hierba, que es la otra mitad de la sensación: la hierba se ve
 * pasar por debajo —tiene textura, y el asfalto de una pista de tres
 * kilómetros no— y sus bordes están a nueve metros del eje en vez de a
 * veintidós. Correr a cien por hora se nota cuando hay algo cerca que pasa.
 */
export const YVYTU_RAPE: Scenario = {
  id: "yvytu-rape",
  // Yvytu Rape es «el camino del viento», y el de allí es el del norte.
  vientoDominante: { vientoDe: 20, vientoKt: 6, techoM: 1500, temp: 28 },
  nameKey: "scenario.yvytu.name",
  pais: "py",
  seed: 20260906,
  // Doce kilómetros: lo que se ve desde mil pies sobre el campo, y bastante
  // más de lo que hace falta para un circuito de tráfico.
  size: 12000,
  segments: 384,
  /*
   * **Y aquí el relieve ya no se inventa: se mide.**
   *
   * Este campo está en un sitio de verdad —San José Obrero, cerca de
   * Capiibary, en el departamento de San Pedro— y desde que se supo el punto
   * exacto, el terreno sale de Copernicus como el de Asunción y el de
   * Tenerife: `data/terrain/yvytu-rape.bin`. Las lomas que se ven volando son
   * las que hay.
   *
   * La semilla y los tres números de aquí abajo se quedan porque el escenario
   * los pide, pero **no los usa nadie** mientras haya relieve medido: ver
   * `buildHeightfield`. Sirven de red por si el fichero no llega, y por eso
   * el techo es ahora el de verdad —cuatrocientos veinte, que es lo más alto
   * del anillo— y no los ciento noventa de cuando el terreno se inventaba: si
   * un día falta el fichero, lo generado tiene que parecerse a lo que
   * sustituye, con su agua a cien metros y sus árboles a media ladera.
   */
  reliefHeight: 420,
  reliefScale: 4.4,
  ridgeMix: 0.1,
  /*
   * El agua, muy abajo y solo en el anillo lejano.
   *
   * Medido: en los doce kilómetros de alrededor del campo, lo más bajo está a
   * ciento ochenta y cuatro metros, y en los setenta y dos del horizonte, a
   * ochenta y siete. Así que a cien metros no hay una gota de agua donde se
   * vuela y sí una línea de río lejísimos, que es exactamente lo que hay:
   * el Jejuí queda a más de veinte kilómetros.
   */
  waterLevel: 100,
  riverWidth: 260,
  /*
   * Y las bandas de color, repartidas sobre lo que mide el terreno de verdad:
   * de ciento ochenta y cuatro a trescientos sesenta y siete metros cerca, y
   * hasta cuatrocientos veintinueve en el anillo. El aeródromo, a doscientos
   * sesenta y ocho, cae justo en el verde de en medio.
   */
  bands: [
    { from: 80, colour: 0x3f6b45 },
    { from: 190, colour: 0x58864d },
    { from: 240, colour: 0x749c56 },
    { from: 290, colour: 0x94ab62 },
    { from: 340, colour: 0xb7a97a },
    { from: 390, colour: 0xa89688 },
  ],
  water: 0x3e7f9c,
  fill: 0x4d6b45,
  sky: { horizon: 0xe6edf2, zenith: 0x4d92d4 },
  fog: { colour: 0xd2e0ea, density: 0.00005 },
  runway: pistaDe(YVYTU as unknown as Aerodrome),
  /*
   * Paraguay: declinación oeste de unos trece grados. Con el umbral 15
   * apuntando a 140° verdaderos, el designador sale redondo: 140 + 13 = 153,
   * y una pista se llama por las dos primeras cifras de su rumbo magnético.
   *
   * El rumbo no se eligió: **lo eligió el terreno**. Con el relieve medido
   * puesto, se barrió el campo de alrededor buscando novecientos metros llanos
   * con las dos aproximaciones limpias —que es exactamente lo que hace quien
   * decide dónde poner una pista— y el mejor trozo salió un kilómetro al este
   * del casco de la granja, apuntando al sureste. En el sitio anterior había
   * diecisiete metros de desnivel a lo largo de la pista y una loma que
   * obligaba a levantar los aros veintisiete metros sobre la senda; aquí, doce
   * y dos.
   */
  magneticVariation: 13,
  aerodrome: conPlataformasCosidas(YVYTU as unknown as Aerodrome),
  /**
   * **Y la granja está en medio de la red paraguaya, no en un rincón.**
   *
   * Cae entre Asunción y Ciudad del Este —146 km a una, 149 a la otra—, y
   * mientras se creyó que un mundo de más de trescientos kilómetros era caro,
   * fueron las dos únicas rutas paraguayas que cabían y pasaban las dos por
   * aquí. Desde el ADR 0010 las dos ciudades se unen directo, y la granja
   * sigue siendo la escala natural de quien hace ese vuelo en avioneta.
   *
   * Y se aguanta solo como lección: **las dos son la misma distancia y no son
   * el mismo vuelo**. A Asunción se llega a una pista de asfalto con torre,
   * luces, señalero y tráfico; a Ciudad del Este, a otra igual. Pero se sale
   * de una de hierba con una manga y nada más, y volver a ella es lo que
   * enseña a buscar un campo pequeño desde el aire, que es de las cosas más
   * difíciles que hay y no se aprende en ningún aeropuerto grande.
   *
   * Veinticinco veces porque el lado de este escenario es de doce kilómetros
   * —es un aeródromo chico y su mundo cercano no necesita más—, así que hace
   * falta un número más alto para llegar a un mundo de trescientos. Lo que
   * manda es el mundo, no el múltiplo:
   *
   *     a Pettirossi   eje 138 km  ·  veces ≥ 24,5
   *     a Guaraní      eje 132 km  ·  veces ≥ 23,4
   */
  destino: ["pettirossi", "guarani"],
  vecesLejos: 25,
};

/**
 * La Palma — la pista entre el mar y la pared.
 *
 * Es el segundo escenario canario y está aquí por lo que enseña, no por
 * completar la lista: **una pista de dos kilómetros en una repisa entre el
 * Atlántico y una montaña de dos mil metros**, con el mar por un lado y la
 * caldera por el otro a ocho kilómetros. Volando ahí se entiende de una vez
 * por qué existen la senda de planeo, la altura mínima y el circuito, que es
 * de lo que va este juego.
 *
 * El relieve es medido, como el de Tenerife y el de la granja: la pared de
 * enfrente es la que hay.
 */
export const LA_PALMA: Scenario = {
  id: "la-palma",
  // El mismo alisio, algo más flojo por el abrigo de la isla.
  vientoDominante: { vientoDe: 35, vientoKt: 10, techoM: 1100, temp: 22 },
  nameKey: "scenario.laPalma.name",
  pais: "es",
  seed: 19710101,
  // Dieciséis kilómetros: los que hacen falta para que entre la cumbre, que
  // es lo que hay que ver desde el aire para entender dónde estás.
  size: 16000,
  segments: 400,
  /*
   * Los tres de abajo son la red por si falta el fichero de relieve. La isla
   * de verdad sube de cero a dos mil cuatrocientos en quince kilómetros, y eso
   * no lo imita un ruido; lo que se busca aquí es que, sin datos, salga algo
   * con la forma correcta —aristas, no lomas— y no una llanura.
   */
  reliefHeight: 2000,
  reliefScale: 3.2,
  ridgeMix: 0.6,
  // El Atlántico está a cero, y con relieve medido eso es un dato y no una
  // perilla. Y no hay ríos: hay barrancos, que son otra cosa.
  waterLevel: 2,
  riverWidth: 0,
  /*
   * Las bandas, repartidas sobre lo que mide la isla alrededor del aeropuerto:
   * la costa de lava oscura, el pinar canario de media ladera —que es lo que
   * de verdad viste esa montaña— y la roca desnuda de la cumbre.
   */
  bands: [
    { from: -50, colour: 0x5f5b4e },
    { from: 150, colour: 0x6f7a52 },
    { from: 500, colour: 0x44643f },
    { from: 1000, colour: 0x556b42 },
    { from: 1500, colour: 0x6f6152 },
    { from: 1950, colour: 0x9a8d7e },
  ],
  water: 0x3f6a80,
  fill: 0x53614a,
  sky: { horizon: 0xdfe7ea, zenith: 0x4a86c8 },
  // El mismo aire atlántico que en Tenerife: bruma poca, y la cumbre se ve.
  fog: { colour: 0xdae4e8, density: 0.000018 },
  /*
   * **La 36, que es la preferente del AIP**, con sus diez nudos de cola
   * (AD 2-GCLA, 20.3). Estaba escrita la 18, y la 18 ganaba todos los empates:
   * con calma o con el viento de costado se llegaba por el norte —«aterrizar
   * desde el norte es poco frecuente en La Palma», dijo quien la voló— y
   * por la final recta calculada sobre la ladera de Barlovento. Ahora la 18
   * se usa cuando el viento la pide de verdad, y se llega por su RNP A, sobre
   * el mar. Ver `procedimientos-canarias.ts`.
   */
  runway: pistaDe(GCLA as unknown as Aerodrome, "36"),
  colaPreferente: 10,
  /*
   * **Cuatro grados al oeste, los del AIP**, y aquí la de verdad sirve tal
   * cual: con ella el número pintado y la brújula dicen lo mismo.
   *
   * Ponía uno, «la declinación de verdad», y no lo era. El AIP de ENAIRE
   * (AD 2-GCLA, en vigor desde el 1-oct-2026) da «4º W (2025)» en el 2.2, y
   * en el 2.12 la pista corre a 179,01° y 359,01° verdaderos, o sea a 183° y
   * 003° magnéticos: la 18 y la 36, que son los números de verdad —el 003
   * redondea a cero, y el cero se pinta 36—. Con uno, alineado en la 36 el
   * HDG marcaba 000 y no el 003 que se lee en esa cabina.
   */
  magneticVariation: 4,
  aerodrome: conPlataformasCosidas(GCLA as unknown as Aerodrome),
  // Por el este, sobre el mar (AIP España, AD 2-GCLA, 22.4).
  circuitoPublicado: { "36": "derecha", "18": "izquierda" },
  /*
   * **Y desde aquí también se vuelve.**
   *
   * La Palma era destino de Los Rodeos y de El Hierro y no tenía ninguno
   * propio: dos flechas entrando y ninguna saliendo. Eso no es una isla mal
   * comunicada, es una ruta a medias — se podía venir y no se podía volver,
   * que en un juego donde la lección es el viaje entero sobra explicación.
   *
   * Así que los dos destinos son **los dos que ya apuntaban aquí**. El
   * criterio no es la distancia: es que una ruta se vuele en los dos
   * sentidos. Santa Cruz de La Palma–Los Rodeos es además la ruta de verdad,
   * la que tiene aviones a todas horas.
   *
   * La cuenta del mundo, con el eje más largo mandando porque es un cuadrado
   * —ver `destinos.test.ts`—:
   *
   *     La Gomera         66 km de eje  ·  veces ≥  9,5
   *     El Hierro         90 km         ·  veces ≥ 12,5
   *     Tenerife Sur     116 km         ·  veces ≥ 15,6
   *     Tenerife Norte   138 km         ·  veces ≥ 18,4
   *     Gran Canaria     232 km         ·  veces ≥ 30,2
   *
   * Con diecinueve el mundo mide trescientos cuatro kilómetros y caben los
   * cuatro primeros. Se cargan dos, que son los que devuelven un vuelo; La
   * Gomera y Tenerife Sur entrarían sin ensanchar nada más el día que haya
   * motivo, porque lo caro —el relieve y la foto de trescientos kilómetros—
   * ya está pagado. Gran Canaria no cabe de ninguna manera razonable.
   */
  destino: ["tenerife-norte", "el-hierro"],
  vecesLejos: 19,
  /*
   * **Y con sus propias muestras, como Los Rodeos y Gando.** Con las 400 del
   * fino, 304 km daban 760 metros por muestra: la Caldera de Taburiente y la
   * Cumbre Vieja, que empiezan a nueve kilómetros de la pista —donde se acaba
   * el mapa fino—, salían en facetas de casi un kilómetro. Es la mitad que
   * quedaba de la captura de Enrique del punto 166 —«el resto de la isla,
   * verde plano y a bloques, como estar jugando en Minecraft»—: lo verde
   * plano lo quitó la ortofoto por teselas, y lo de a bloques era esto. Con
   * 1.024 se quedan en 297, lo mismo que los otros dos, y el mar abierto no
   * se malla —ver `buildFarMesh`—, así que lo que se paga en triángulos es
   * solo tierra.
   */
  segmentosLejos: 1024,
};

/**
 * Tenerife Sur — Reina Sofía, que es la otra mitad de la lección de Tenerife.
 *
 * **La misma isla y otro tiempo.** Los Rodeos está a 632 metros, o sea dentro
 * del mar de nubes que el alisio apila contra la cara norte; Reina Sofía está a
 * 64, al sur de la cumbre y debajo de la inversión, y por eso hay dos
 * aeropuertos en una isla de ochenta kilómetros. Volar de uno a otro son doce
 * minutos y el cielo cambia entero por el camino: se sale entre nubes y se
 * llega a un secarral con sol.
 *
 * Y trae lo suyo para el juego: 3.195 metros de pista al nivel del mar contra
 * los 3.400 a 632 metros del norte. Es el mismo avión y no es la misma carrera.
 */
export const TENERIFE_SUR: Scenario = {
  id: "tenerife-sur",
  /* Y la de vuelta, que es el mismo vuelo al revés. Ver `tenerife-norte`. */
  destino: "tenerife-norte",
  vecesLejos: 8,
  /*
   * El alisio otra vez, y aquí más recio: el sur de Tenerife está en la
   * aceleración que hace la isla por los dos costados, y por eso está lleno de
   * molinos y de cometas. Con él se opera por la 07.
   */
  vientoDominante: { vientoDe: 35, vientoKt: 18, techoM: 2400, temp: 24 },
  nameKey: "scenario.tenerifeSur.name",
  pais: "es",
  seed: 19781106,
  size: 16000,
  segments: 400,
  reliefHeight: 1000,
  reliefScale: 3.2,
  ridgeMix: 0.55,
  waterLevel: 2,
  riverWidth: 0,
  /*
   * El sur es otro color. Aquí no hay laurisilva ni pinar: hay malpaís, tabaibal
   * y picón, o sea ocres, negros y un verde gris que no tapa el suelo. Las
   * bandas van de la costa a las medianías, que es todo lo que entra en
   * dieciséis kilómetros.
   */
  bands: [
    { from: -50, colour: 0x6a5f4c },
    { from: 80, colour: 0x7b6e55 },
    { from: 250, colour: 0x85775c },
    { from: 450, colour: 0x7d6f57 },
    { from: 700, colour: 0x6f6250 },
    { from: 900, colour: 0x8d8172 },
  ],
  water: 0x3f6a80,
  fill: 0x6d6350,
  sky: { horizon: 0xe6e9e6, zenith: 0x4f8bcb },
  // Menos bruma todavía que en el norte: el sur está debajo de la inversión y
  // el aire de allí es seco.
  fog: { colour: 0xe2e6e2, density: 0.000014 },
  runway: pistaDe(GCTS as unknown as Aerodrome, "07"),
  // El asfalto corre a 68,6° verdaderos y la cabecera pone 07.
  magneticVariation: 1.4,
  aerodrome: conPlataformasCosidas(GCTS as unknown as Aerodrome),
  // Por el sur, sobre el mar (AIP España, AD 2-GCTS, 22.6).
  circuitoPublicado: { "07": "derecha", "25": "izquierda" },
};

/**
 * Gran Canaria — Gando, que es el cruce de las islas.
 *
 * Es el aeropuerto por el que se pasa: **de aquí salen los saltos a las islas
 * que no tienen vuelo directo entre ellas**, y en un juego de islas eso es la
 * pieza que faltaba. Dos pistas paralelas de tres kilómetros, a veinticuatro
 * metros sobre el mar y con el agua pegada al asfalto por el lado de levante.
 *
 * Y el viento. Gando está en el pasillo del alisio, que entre La Isleta y el
 * macizo se estrecha y acelera: veinte nudos del nordeste es un martes
 * cualquiera. Se opera por la 03 casi siempre.
 */
export const GRAN_CANARIA: Scenario = {
  id: "gran-canaria",
  vientoDominante: { vientoDe: 25, vientoKt: 20, techoM: 1100, temp: 23 },
  nameKey: "scenario.granCanaria.name",
  pais: "es",
  seed: 19301207,
  // Veinte kilómetros: los que hacen falta para que entren las cumbres, que
  // aquí están tierra adentro y suben a mil quinientos.
  size: 20000,
  segments: 416,
  reliefHeight: 1000,
  reliefScale: 3.4,
  ridgeMix: 0.55,
  waterLevel: 2,
  /*
   * **Catorce metros, y son los que hay.** Gando tiene la pista pegada al mar
   * por el lado de levante: su cota medida sobre el relieve de Copernicus es
   * 16,6 m y la lámina está en 2. El guardarraíl de veinte metros es para
   * pistas mal colocadas, no para aeropuertos costeros de verdad.
   */
  orilla: 12,
  riverWidth: 0,
  /*
   * La cara de levante de Gran Canaria es árida —ésta es la isla que tiene las
   * dos cosas, y el aeropuerto está en la seca—: costa de callao y picón,
   * medianías de tabaiba y, arriba, el pinar.
   */
  bands: [
    { from: -50, colour: 0x6b6150 },
    { from: 100, colour: 0x7c7059 },
    { from: 300, colour: 0x7e7257 },
    { from: 600, colour: 0x5d6b45 },
    { from: 850, colour: 0x4e6340 },
    { from: 1000, colour: 0x8b7f6f },
  ],
  water: 0x3f6a80,
  fill: 0x6b6150,
  sky: { horizon: 0xe3e8e7, zenith: 0x4c88c9 },
  fog: { colour: 0xdfe5e4, density: 0.000016 },
  runway: pistaDe(GCLP as unknown as Aerodrome, "03L"),
  // El asfalto corre a 22° verdaderos y la cabecera pone 03.
  magneticVariation: 8,
  aerodrome: conPlataformasCosidas(GCLP as unknown as Aerodrome),
  // Por el este, sobre el mar (AIP España, AD 2-GCLP, 22.7).
  circuitoPublicado: { "03L": "derecha", "21R": "izquierda" },
  /*
   * **Y desde aquí se sale, que para eso es el centro de la red.**
   *
   * Gando es por donde pasa todo en Canarias —es el aeropuerto con más
   * tráfico del archipiélago y el nudo de la red insular— y era el único que
   * no llevaba a ninguna parte: se podía volar **a** Gran Canaria desde Los
   * Rodeos y no se podía salir de Gran Canaria. Un centro del que no sale
   * nada no es un centro.
   *
   * Tres destinos, y son las tres rutas con más aviones al día que salen de
   * aquí. Gando–Los Rodeos es de las más transitadas del mundo.
   *
   * **Y tres y no siete.** Cada destino carga su isla entera —relieve,
   * ortofoto y aeródromo—, y el mundo tiene que ser lo bastante ancho para
   * que quepan con sitio para aproximar. La cuenta está en `destinos.test.ts`
   * y sale así desde aquí, con el eje más largo mandando porque el mundo es
   * un cuadrado:
   *
   *     Tenerife Norte    94 km de eje  ·  veces ≥ 10,3
   *     Tenerife Sur     116 km         ·  veces ≥ 12,6
   *     Fuerteventura    149 km         ·  veces ≥ 15,9
   *     Lanzarote        174 km         ·  veces ≥ 18,4
   *     La Gomera        180 km         ·  veces ≥ 18,9
   *     La Palma         232 km         ·  veces ≥ 24,1
   *     El Hierro        246 km         ·  veces ≥ 25,5
   *
   * Con dieciséis el mundo mide trescientos veinte kilómetros, que es el
   * mismo que ya vuela Los Rodeos. Llegar a Lanzarote y La Gomera costaría
   * diecinueve y **cinco vecinos cargados a la vez** —más que ningún
   * escenario de hoy— y otro nivel de zoom menos en la foto del horizonte.
   * Las dos islas del oeste no caben de ninguna manera razonable.
   */
  destino: ["tenerife-norte", "tenerife-sur", "fuerteventura", "lanzarote"],
  /*
   * **Y Lanzarote, que se pidió y se dijo que no cabía.**
   *
   * «Desde Gran Canaria no localizo Fuerteventura ni Lanzarote.» Fuerteventura
   * entró con dieciséis; Lanzarote se quedó fuera con la tabla de arriba
   * delante —174 km de eje, veces ≥ 18,4— y la frase «no cabe». No era verdad
   * que no cupiera: costaba un mundo más grande, y eso se mide en vez de
   * suponerse.
   *
   * Con diecinueve el mundo llega a 190 km de radio y hacen falta 183: y ni
   * uno más, que lo vigila `destinos.test.ts` — cada vez de mundo de sobra es
   * foto del horizonte que baja de nivel y memoria que se gasta en mar.
   * Medido en esta máquina, antes y después: ver el commit que lo metió.
   *
   * **Y el mapa lejano se volvió a extraer a esa medida**, que es lo que no
   * se hizo al subir de dieciséis a diecinueve. El fichero seguía midiendo
   * los trescientos veinte kilómetros de antes y el terreno lo estiraba a
   * trescientos ochenta: todo lo que no es Gran Canaria salía un 19 % más
   * lejos de donde está. El Teide, a ciento veintiocho kilómetros, se
   * dibujaba a ciento cincuenta y dos —y fuera del plano lejano—, y su
   * relieve no caía debajo de su foto ni de la isla del vecino. Lo vigila
   * ahora `relieve-lejano.test.ts`.
   */
  vecesLejos: 19,
  /*
   * Con sus propias muestras, como Los Rodeos: con las 416 del fino, 380 km
   * dan 913 metros por muestra y el Teide visto desde aquí es una loma. Con
   * 1.024 se quedan en 371, y el mar abierto no se malla —ver
   * `buildFarMesh`—, así que lo que se paga en triángulos es solo tierra.
   */
  segmentosLejos: 1024,
};

/**
 * Lanzarote — César Manrique, y el paisaje que no se parece a ninguno.
 *
 * Una isla **plana y negra**: nada de los dos mil metros de La Palma ni de los
 * barrancos de Tenerife, sino malpaís hasta el horizonte, conos rojos sueltos y
 * el Risco de Famara —seiscientos metros— como única pared. Para quien vuela es
 * la lección contraria a la de La Palma: aquí no hay terreno del que
 * preocuparse, hay **viento**, que sopla del nordeste sin nada que lo pare.
 *
 * Dos mil trescientos metros de pista a catorce sobre el mar. Se opera por la
 * 03.
 */
export const LANZAROTE: Scenario = {
  id: "lanzarote",
  /*
   * Sesenta kilómetros hasta Fuerteventura, con el estrecho de La Bocayna en
   * medio. Las dos islas se ven la una a la otra desde el suelo, así que aquí
   * el destino no hay ni que buscarlo: está a la vista desde la cabecera.
   *
   * El mundo se ensancha lo justo para que el otro campo caiga dentro con
   * sitio para la aproximación, y ni un kilómetro más: lo comprueba
   * `destinos.test.ts` por los dos lados. Ver el ADR 0007.
   */
  destino: "fuerteventura",
  vecesLejos: 8,
  vientoDominante: { vientoDe: 30, vientoKt: 18, techoM: 1900, temp: 22 },
  nameKey: "scenario.lanzarote.name",
  pais: "es",
  seed: 19190424,
  size: 16000,
  segments: 400,
  // Seiscientos y no dos mil: el punto más alto de la isla es Peñas del Chache,
  // 671 m, y está en la otra punta.
  reliefHeight: 580,
  reliefScale: 4.2,
  ridgeMix: 0.4,
  waterLevel: 2,
  /*
   * **Siete metros y medio.** Arrecife está más bajo todavía: la pista corre a
   * cien metros del agua y su cota medida es 9,5. Es el aeropuerto más a ras
   * de mar del juego, y es así de verdad.
   */
  orilla: 6,
  riverWidth: 0,
  /*
   * Negro, rojo y arena, que es lo que hay. La banda de abajo es lava
   * reciente; la de arriba, jable — la arena que el viento sube desde la costa.
   */
  bands: [
    { from: -50, colour: 0x4d473f },
    { from: 50, colour: 0x5e5549 },
    { from: 140, colour: 0x77694f },
    { from: 260, colour: 0x8a7a5c },
    { from: 400, colour: 0x7a6a52 },
    { from: 530, colour: 0x8f8272 },
  ],
  water: 0x3f7a92,
  fill: 0x5e5549,
  sky: { horizon: 0xe8e9e3, zenith: 0x4f8ecf },
  // El aire más seco del archipiélago: desde el aire se ve Fuerteventura.
  fog: { colour: 0xe4e6de, density: 0.000012 },
  runway: pistaDe(GCRR as unknown as Aerodrome, "03"),
  // El asfalto corre a 27° verdaderos y la cabecera pone 03.
  magneticVariation: 3,
  aerodrome: conPlataformasCosidas(GCRR as unknown as Aerodrome),
  /*
   * Dos circuitos (AIP España, AD 2-GCRR, 22.7): el del tránsito regular por
   * el este, sobre el mar, y otro por el oeste de uso exclusivo del tráfico
   * ligero visual —categorías A y B—. Las avionetas del juego vuelan el suyo.
   */
  circuitoPublicado: {
    "03": { ligero: "izquierda", resto: "derecha" },
    "21": { ligero: "derecha", resto: "izquierda" },
  },
};

export const FUERTEVENTURA: Scenario = {
  id: "fuerteventura",
  /*
   * Y la de vuelta. Ver `lanzarote`.
   *
   * El mundo se ensancha lo justo para que el otro campo caiga dentro con
   * sitio para la aproximación, y ni un kilómetro más: lo comprueba
   * `destinos.test.ts` por los dos lados. Ver el ADR 0007.
   */
  /*
   * **Y Gando, que apuntaba aquí y no recibía vuelta.**
   *
   * Fuerteventura era destino de Lanzarote y ahora también de Gran Canaria, y
   * sólo devolvía el vuelo a Lanzarote. Mismo criterio que en las demás: una
   * ruta se vuela en los dos sentidos. Y Gando–Fuerteventura es de las que
   * tienen aviones a todas horas.
   *
   * Sale cara, y es la más cara de las cuatro, porque esta isla está en el
   * extremo de levante y todo lo demás le queda lejos:
   *
   *     Lanzarote         55 km de eje  ·  veces ≥  8,0
   *     Gran Canaria     149 km         ·  veces ≥ 19,8
   *     Tenerife Norte   242 km         ·  veces ≥ 31,5
   *     Tenerife Sur     265 km         ·  veces ≥ 34,3
   *     La Gomera        328 km         ·  veces ≥ 42,2
   *     La Palma         380 km         ·  veces ≥ 48,7
   *     El Hierro        395 km         ·  veces ≥ 50,5
   *
   * De ocho a veinte: el mundo pasa de ciento veintiocho kilómetros a
   * trescientos veinte, y con ello la foto del horizonte baja un nivel de
   * zoom. Es el precio de que el archipiélago se vea desde aquí, y las islas
   * del oeste siguen sin caber de ninguna manera razonable.
   */
  destino: ["lanzarote", "gran-canaria"],
  vecesLejos: 20,
  /*
   * **Y sus propias muestras, como La Palma: 313 m y no 800.** Con las 400
   * del fino, 320 km daban 800 m por muestra, y el relieve de la isla salía
   * en facetas de casi un kilómetro — lo «a bloques» que Enrique vio en La
   * Palma, «como estar jugando en Minecraft».
   *
   * Se quedó en 800 un tiempo por el coste: este mundo lleva Fuerteventura,
   * Lanzarote y el este de Gran Canaria, y, cuadro a cuadro, el horizonte
   * pasaba de 41.000 triángulos a 264.000. Pero las dos primeras son llanos
   * de kilómetros, y doscientos triángulos para un llano es tirar vértices:
   * ahora el horizonte junta lo llano en bloques y deja cuadro a cuadro la
   * montaña y la costa —ver `world/malla-lejana.ts`—, y a 313 m se queda en
   * unos 127.000.
   */
  segmentosLejos: 1024,
  /*
   * El alisio, que aquí sopla más constante que en ninguna otra isla: del
   * nordeste y sin descanso. Es lo que hace que la 01 sea la cabecera de casa.
   */
  vientoDominante: { vientoDe: 30, vientoKt: 20, techoM: 2000, temp: 23 },
  nameKey: "scenario.fuerteventura.name",
  pais: "es",
  seed: 28452786,
  size: 16000,
  segments: 400,
  /*
   * **Ochocientos y no dos mil.** Fuerteventura es la isla más vieja y la más
   * gastada: el Pico de la Zarza son 807 m y está en Jandía, en la otra punta.
   * Alrededor del aeropuerto, que está en la costa de El Matorral, el suelo no
   * pasa de doscientos.
   */
  reliefHeight: 700,
  reliefScale: 4.6,
  ridgeMix: 0.35,
  waterLevel: 2,
  orilla: 6,
  riverWidth: 0,
  /*
   * La paleta de la isla seca: arena, picón y malpaís. Sin el verde que tienen
   * las de arriba, porque aquí no llueve.
   */
  bands: [
    { from: -50, colour: 0x6b5f4c },
    { from: 40, colour: 0x8a7a5e },
    { from: 130, colour: 0x9c8a68 },
    { from: 250, colour: 0x8f7d5d },
    { from: 400, colour: 0x7d6c50 },
    { from: 600, colour: 0x8b7c60 },
  ],
  water: 0x3f7f9a,
  fill: 0x8a7a5e,
  sky: { horizon: 0xe9e8e0, zenith: 0x4f8ecf },
  // El aire más seco y más limpio del archipiélago: desde el aire se ve Lanzarote.
  fog: { colour: 0xe6e5dc, density: 0.000011 },
  runway: pistaDe(GCFV as unknown as Aerodrome, "01"),
  // El asfalto corre a 1,6° verdaderos y la cabecera pone 01: seis grados de
  // declinación al oeste, que es la de Canarias.
  magneticVariation: 6,
  aerodrome: conPlataformasCosidas(GCFV as unknown as Aerodrome),
  // Por el este, sobre el mar, por las dos cabeceras (AIP España, AD
  // 2-GCFV, 22.6).
  circuitoPublicado: { "01": "derecha", "19": "izquierda" },
};

/**
 * El Hierro — el aeropuerto más pequeño y el más lejos de todo.
 *
 * Mil doscientos cincuenta y seis metros de asfalto y **treinta de ancho**, en
 * una lengua de lava al nordeste de la isla, con el mar por delante y la pared
 * de El Golfo por detrás. Vuelan aquí los turbohélices pequeños y nada más, y
 * no por costumbre: es que no cabe otra cosa, que es lo que `cabeEn` va a
 * contestarle a quien se plante en el hangar con un avión grande.
 *
 * Es además el campo que cierra el archipiélago: con éste están **los ocho**
 * aeropuertos canarios, y con los ocho el prefijo `GC` deja de ser una regla
 * escrita para dos campos y pasa a ser lo que decía que era. Ver
 * `i18n/habla.ts`.
 */
export const EL_HIERRO: Scenario = {
  id: "el-hierro",
  /*
   * Setenta kilómetros hasta La Gomera. La ruta del Hierro con el resto del
   * archipiélago pasa siempre por otra isla: es el sitio más apartado de
   * España y eso se aprende volándolo.
   *
   * El mundo se ensancha lo justo para que el otro campo caiga dentro con
   * sitio para la aproximación, y ni un kilómetro más: lo comprueba
   * `destinos.test.ts` por los dos lados. Ver el ADR 0007.
   */
  /*
   * **Dos destinos, y por eso el mundo es tan ancho.**
   *
   * La Gomera a 70 km al 070 y La Palma a 91 al 008. Desde El Hierro se ven
   * las dos en el horizonte y solo una tenía pista: «¿y el aeropuerto de La
   * Palma?». La que manda el ancho es La Palma, que cae a 90 km en el eje
   * norte-sur y pide 99 con sitio para aproximar.
   */
  destino: ["la-gomera", "la-palma"],
  vecesLejos: 13,
  // Y sus propias muestras, por lo mismo que La Palma: con las 400 del fino,
  // 208 km daban 520 m por muestra. Con 640, 325.
  segmentosLejos: 640,
  // Alisio del nornordeste. Con él se entra por la 34, o sea desde el mar.
  vientoDominante: { vientoDe: 20, vientoKt: 14, techoM: 1200, temp: 22 },
  nameKey: "scenario.elHierro.name",
  pais: "es",
  seed: 20111010,
  size: 16000,
  segments: 400,
  // El Hierro sube a 1.501 m en Malpaso; dentro del cuadro, a 1.236.
  reliefHeight: 1230,
  reliefScale: 3.0,
  ridgeMix: 0.6,
  waterLevel: 2,
  riverWidth: 0,
  /*
   * Lava, sabinar y pinar: la isla más joven del archipiélago y la que más se
   * nota que lo es. Abajo el malpaís negro, arriba el verde que trae la nube.
   */
  bands: [
    { from: -50, colour: 0x554e45 },
    { from: 100, colour: 0x6b6350 },
    { from: 350, colour: 0x5f6a47 },
    { from: 650, colour: 0x44603c },
    { from: 950, colour: 0x536344 },
    { from: 1180, colour: 0x7b7061 },
  ],
  water: 0x3f6a80,
  fill: 0x6b6350,
  sky: { horizon: 0xdde6e9, zenith: 0x4884c6 },
  fog: { colour: 0xd8e3e7, density: 0.000018 },
  runway: pistaDe(GCHI as unknown as Aerodrome, "34"),
  // El asfalto corre a 332,6° verdaderos y la cabecera pone 34.
  magneticVariation: 7.4,
  aerodrome: conPlataformasCosidas(GCHI as unknown as Aerodrome),
  // Por el este, sobre el mar (AIP España, AD 2-GCHI, 22.4).
  circuitoPublicado: { "34": "derecha", "16": "izquierda" },
};

/**
 * La Gomera — la pista corta, y el campo que le dice que no a media flota.
 */
export const LA_GOMERA: Scenario = {
  id: "la-gomera",
  /*
   * Y de aquí a Tenerife Sur, sesenta y tres kilómetros de agua. Es el vuelo
   * que se hace a diario con turbohélice, y el que se intentó volar cuando
   * todavía no existía: «si voy de una isla a otra no encuentro nada más allá
   * de Finisterre».
   *
   * El mundo se ensancha lo justo para que el otro campo caiga dentro con
   * sitio para la aproximación, y ni un kilómetro más: lo comprueba
   * `destinos.test.ts` por los dos lados. Ver el ADR 0007.
   */
  /*
   * **Y los dos que ya apuntaban aquí.**
   *
   * Los Rodeos y El Hierro tenían a La Gomera en su lista y La Gomera no les
   * devolvía el vuelo: se podía venir y no se podía volver. El criterio de
   * los destinos nuevos no es la distancia, es que una ruta se vuele en los
   * dos sentidos.
   *
   * Y sale barato, porque la isla está en el centro del archipiélago —con el
   * eje más largo mandando, que el mundo es un cuadrado—:
   *
   *     Tenerife Sur      63 km de eje  ·  veces ≥  9,1
   *     El Hierro         66 km         ·  veces ≥  9,4
   *     La Palma          66 km         ·  veces ≥  9,5
   *     Tenerife Norte    85 km         ·  veces ≥ 11,9
   *     Gran Canaria     180 km         ·  veces ≥ 23,6
   *
   * De diez a doce: treinta y dos kilómetros más de mundo y entra Los Rodeos.
   * El Hierro ya cabía. La Palma también, y se queda fuera por ahora porque
   * no apunta aquí — El Hierro sí lo hace y por eso entra.
   */
  destino: ["tenerife-sur", "tenerife-norte", "el-hierro"],
  vecesLejos: 12,
  /*
   * **Y sus propias muestras: 300 m y no 480.** Con las 400 del fino, 192
   * km daban 480 m por muestra, y Garajonay y los barrancos del norte, que
   * empiezan donde se acaba el mapa fino, salían en facetas de medio
   * kilómetro.
   *
   * Se quedó en 480 un tiempo porque con 640 este mapa pasa a ser el más fino
   * sobre el puerto de Santa Cruz de Tenerife, y dos de sus muestras caen en
   * él a dos metros: `rutas-de-barcos.test.ts` daba la línea de Las Palmas
   * por tierra. Era la prueba: contaba como tierra todo lo que pasara de un
   * metro, y el juego da por mar lo que no pasa del agua, que aquí está a dos
   * —ver `esAguaDeCasa`—. Con la regla del juego, ese barco va por el agua
   * del puerto, que es por donde va.
   */
  segmentosLejos: 640,
  vientoDominante: { vientoDe: 45, vientoKt: 12, techoM: 1300, temp: 23 },
  nameKey: "scenario.laGomera.name",
  pais: "es",
  seed: 19991122,
  size: 16000,
  segments: 400,
  reliefHeight: 1400,
  reliefScale: 3.0,
  ridgeMix: 0.65,
  waterLevel: 2,
  riverWidth: 0,
  bands: [
    { from: -50, colour: 0x6b6151 },
    { from: 120, colour: 0x7a6d57 },
    { from: 400, colour: 0x6d6b4c },
    { from: 750, colour: 0x46603c },
    { from: 1050, colour: 0x3b5a38 },
    { from: 1300, colour: 0x5f6a4a },
  ],
  water: 0x3f6a80,
  fill: 0x6b6151,
  sky: { horizon: 0xe0e7e8, zenith: 0x4b87c7 },
  fog: { colour: 0xdbe4e7, density: 0.000017 },
  runway: pistaDe(GCGM as unknown as Aerodrome, "09"),
  magneticVariation: 8.8,
  aerodrome: conPlataformasCosidas(GCGM as unknown as Aerodrome),
  // Por el sur, sobre el mar (AIP España, AD 2-GCGM, 22.2).
  circuitoPublicado: { "09": "derecha", "27": "izquierda" },
};

/**
 * Madrid–Cuatro Vientos, que es el aeródromo de las avionetas.
 *
 * Y no Barajas, para volar suelto. Barajas es el aeropuerto de Madrid y para
 * una avioneta sería un decorado enorme por el que rodar veinte minutos;
 * **Cuatro Vientos es donde se aprende a volar en Madrid** desde 1911 —es el
 * más antiguo de España en servicio— y es donde estaría de verdad un Pykasu un
 * sábado por la mañana. Pista de kilómetro y medio, mucha escuela, y la
 * meseta alrededor. Barajas entró después, y solo para el vuelo largo de Ara:
 * ver `MADRID_BARAJAS`, más abajo.
 *
 * La meseta importa: setecientos metros de altitud es aire menos denso, más
 * carrera de despegue y más velocidad real para la misma indicada. Es el
 * primer escenario del juego que enseña eso sin decir nada.
 */
export const CUATRO_VIENTOS: Scenario = {
  id: "cuatro-vientos",
  /*
   * Madrid: el dominante es del suroeste, y por eso Cuatro Vientos opera casi
   * siempre por la 28. El nombre del campo no es casualidad.
   */
  vientoDominante: { vientoDe: 240, vientoKt: 8, techoM: 1800, temp: 18 },
  nameKey: "scenario.cuatroVientos.name",
  pais: "es",
  seed: 19110415,
  size: 14000,
  segments: 384,
  // La red por si falta el relieve medido: la meseta con sus cerros, que
  // alrededor de Madrid suben poco y despacio.
  reliefHeight: 900,
  reliefScale: 4.6,
  ridgeMix: 0.15,
  // Aquí no hay mar. El agua se queda muy por debajo de todo para que no
  // aparezca un lago donde hay campo de Castilla.
  waterLevel: 400,
  riverWidth: 0,
  /*
   * Y los colores de la meseta en septiembre: rastrojo, encinar y tierra. Las
   * bandas se reparten sobre lo que mide el terreno medido alrededor del
   * aeródromo, que va de unos seiscientos a novecientos metros.
   */
  bands: [
    { from: 500, colour: 0x8a8a5c },
    { from: 620, colour: 0x94925f },
    { from: 700, colour: 0x7d8a55 },
    { from: 780, colour: 0x8f8f60 },
    { from: 860, colour: 0xa39670 },
    { from: 950, colour: 0xa89681 },
  ],
  water: 0x4d7d95,
  fill: 0x6f7350,
  sky: { horizon: 0xe8ecec, zenith: 0x4d8ecb },
  // El aire seco de la meseta: se ve lejos, y en verano tiembla de calor.
  fog: { colour: 0xdfe3dc, density: 0.00003 },
  runway: pistaDe(LECU as unknown as Aerodrome, "27"),
  /*
   * Un grado. El asfalto corre a 274° verdaderos y la cabecera pone 27, así
   * que el número pintado y la brújula dicen lo mismo, que es la lección
   * regalada de este juego.
   */
  magneticVariation: 1,
  aerodrome: conPlataformasCosidas(LECU as unknown as Aerodrome),
  /*
   * **Por el sur, por las dos cabeceras, a 3.000 pies** sobre el nivel del mar
   * (AIP España, AD 2-LECU/LEVS-12, 22.4, WEF 6-8-2026: «ACFT / HEL 3000 ft
   * AMSL»). Al norte están la pista militar y su circuito de helicópteros.
   */
  circuitoPublicado: { "09": "derecha", "27": "izquierda" },
  altitudDelCircuito: 3000,
};

/**
 * Madrid–Barajas, que es donde empieza el viaje largo de Ara.
 *
 * **No es un campo para volar suelto**, y por eso no sale en el hangar (ver
 * `fueraDelHangar`): es el mundo del primer capítulo del vuelo de Madrid a
 * Asunción —el embarque, el rodaje y el despegue de noche—, y a Barajas no va
 * ninguno de los aviones del vuelo libre. Se hace **solo de noche y sin
 * ortofoto**, que es lo que decidió el dueño del producto: el capítulo es de
 * noche entero y de noche lo que se ve son las luces.
 *
 * Cuatro pistas, dos parejas: la 18R/36L y la 18L/36R de norte a sur, y la
 * 14R/32L y la 14L/32R en diagonal. **Y una configuración de verdad**, del
 * AIP de ENAIRE (AD 2-LEMD, 2.20, AIRAC 10/26):
 *
 *                     de día (07-23 h)              de noche (23-07 h)
 *     norte, la preferente   llegadas 32L/32R · salidas 36L/36R   llegadas 32R · salidas 36L
 *     sur                    llegadas 18L/18R · salidas 14L/14R   llegadas 18L · salidas 14L
 *
 * La norte se mantiene con hasta diez nudos de cola, rachas incluidas, o
 * veinte de costado; con siete de cola ya se puede pensar en cambiar. El vuelo
 * de Asunción sale a las 23:45, de noche, y por eso la cabecera de este
 * escenario es **la 36L**: la única de salidas de la configuración preferente
 * nocturna. El juego opera una sola pista por campo —la primera del fichero,
 * que aquí es justo la 18R/36L—, así que la configuración sur, que despega
 * por la 14L, no se puede poner todavía. Y la otra punta de la que sí se
 * opera, la 18R, no es una salida —el AIP no le publica TORA—, así que aquí
 * el viento no da la vuelta a la pista (`sinCambioDeCabecera`): con viento del
 * sur de verdad, que es cuando Barajas se pasa a la sur, la 36L llevaría cola.
 * El tiempo del capítulo es cosa del capítulo; queda apuntado.
 *
 * Veintiséis kilómetros de lado: el aeropuerto mide nueve de norte a sur y la
 * Puerta del Sol está a catorce del centro del mapa, hacia el suroeste, que es
 * por donde se va a Asunción. Madrid entera no cabe; el centro sí.
 */
export const MADRID_BARAJAS: Scenario = {
  id: "barajas",
  fueraDelHangar: true,
  /*
   * Seis nudos del suroeste: el dominante de Madrid —el mismo que pone a
   * Cuatro Vientos por la 28—, flojo como suele de noche. Con él la 36L lleva
   * unos tres nudos de cola, que la configuración norte aguanta (ver
   * `colaPreferente`). Sin techo: la noche de la meseta suele estar raso.
   */
  vientoDominante: { vientoDe: 240, vientoKt: 6, techoM: null, temp: 12 },
  nameKey: "scenario.barajas.name",
  pais: "es",
  seed: 19310422,
  size: 26000,
  segments: 384,
  // La red por si falta el relieve medido: la meseta, como en Cuatro Vientos.
  reliefHeight: 900,
  reliefScale: 4.6,
  ridgeMix: 0.15,
  /*
   * Sin mar. El Jarama pasa al lado de la pista, pero su agua no la trae la
   * lámina: el río y las graveras de la vega se ven en la fotografía y la
   * física no los sabe. El agua de OpenStreetMap del fichero de la ciudad no
   * se dibuja ni se pisa (ADR 0032, enmienda H177). Y la lámina a 350, no a 400 como en
   * Cuatro Vientos: el anillo lejano de aquí baja hasta el Tajo, a 388 m, y a
   * 400 salía un lago donde está la vega de Aranjuez.
   */
  waterLevel: 350,
  riverWidth: 0,
  /*
   * La vega del Jarama a quinientos cincuenta metros y los altos de Madrid y
   * Alcobendas a setecientos. De noche estos colores casi no se ven: los pone
   * la red de día por si alguien entra a otra hora.
   */
  bands: [
    { from: 450, colour: 0x8a8a5c },
    { from: 560, colour: 0x7d8a55 },
    { from: 620, colour: 0x94925f },
    { from: 680, colour: 0x8f8f60 },
    { from: 740, colour: 0xa39670 },
    { from: 820, colour: 0xa89681 },
  ],
  water: 0x4d7d95,
  fill: 0x6f7350,
  sky: { horizon: 0xe8ecec, zenith: 0x4d8ecb },
  fog: { colour: 0xdfe3dc, density: 0.00003 },
  /*
   * La 36L, como la da `pistaDe` con el fichero de OpenStreetMap: está escrita
   * porque el fichero se baja al abrir el capítulo y no antes. Ver
   * `aerodromoAparte`; la prueba de `salida-de-barajas.test.ts` mira que sean
   * la misma.
   */
  runway: {
    x: -209.9,
    z: -2000.6,
    heading: 359.748,
    length: 4183,
    width: 60,
    desplazado: 0,
    desplazadoEnfrente: 814,
    acabaEnElOtroUmbral: false,
    acabaEnElOtroUmbralEnfrente: false,
    // La 36L es de despegar y no tiene PAPI; el de la 18R, a 416 m de su umbral.
    origenDeLaSenda: null,
    origenDeLaSendaEnfrente: 415.97,
  },
  /*
   * **Ocho décimas al este, y con el signo cambiado.** El AIP da 0° en 2020 con
   * 8,1' al este por año (AD 2-LEMD, 2.2): en 2026 son unos 0,8° E, y el
   * magnético es el verdadero **menos** eso. La 36L corre a 359,76°
   * verdaderos, 359° magnéticos: el 36 pintado.
   */
  magneticVariation: -0.8,
  aerodromoAparte: { cargar: () => import("../../data/aerodromes/lemd.aero.json"), despegaPor: "36L" },
  /*
   * Diez nudos de cola, rachas incluidas, antes de dejar la norte: «including
   * 10 kt gusts of tailwind» (AIP España, AD 2-LEMD, 2.20).
   */
  colaPreferente: 10,
  sinCambioDeCabecera: true,
};

/**
 * **La salida de Barajas del vuelo de Asunción**, como datos para el capítulo
 * que la vuela: de qué puesto, por dónde se espera y por qué salida
 * publicada. Coordenadas en metros del fichero del aeródromo —x al este, y al
 * norte—, como los puestos.
 *
 * - **El puesto**: Air Europa es la única que vuela Madrid-Asunción sin
 *   escalas —el UX023 de las 23:45, a diario—, y opera los vuelos de fuera de
 *   Schengen desde la T1 (Aena, ficha de Air Europa en Madrid-Barajas: «Vuelos
 *   no Schengen. Terminal T1»). El T5 de OpenStreetMap es un puesto de contacto
 *   frente a las puertas B26-B29 del dique de la T1, las de largo radio. El
 *   juego, solo, sacaría el avión de la T4S, que es lo más cerca de la 36L:
 *   el capítulo lo tiene que poner aquí con `reiniciarDesde`.
 * - **La espera**: la doble raya de la Z4, al oeste de la cabecera, que es la
 *   que elige el juego desde el T5 por las calles A, sin cruzar ninguna pista.
 *   Unos cuatro kilómetros cien de rodaje.
 * - **La salida**: la CCS6L, la de la 36L hacia Cáceres, que es por donde se
 *   va al suroeste; de noche se puede usar, y el 787 no está en la lista de
 *   los que tienen que ir por las «X» (AD 2-LEMD, 2.21). De la carta AD 2-LEMD
 *   SID 5, AIRAC AMDT 05/25: recto al norte hasta SSY, por encima de 2.400
 *   ft; a la izquierda a rumbo 285 hasta cortar la 320 hacia MD039, por encima
 *   de 5.200 ft y a 210 kt como mucho; a AVILA por la 269, por encima de
 *   12.000 ft; y a LONGA y CCS por la 234. Pendiente mínima del 7,5 % hasta
 *   MD039, 250 kt hasta los 10.000 ft y autorización inicial a 13.000 ft.
 *   SSY cae seis kilómetros al norte, dentro del mapa fino; MD039, ya fuera.
 */
export const SALIDA_DE_BARAJAS = {
  puesto: "T5",
  espera: [-320, -95.1] as const,
  cabecera: "36L",
  sid: "CCS6L",
  tramos: [
    { fijo: "SSY", lat: 40.546417, lon: -3.575361, xy: [-263, 5894], rumbo: 360, porEncimaFt: 2400 },
    { rumboDeVuelo: 285, viraje: "izquierda", maxKt: 205 },
    { fijo: "MD039", lat: 40.640444, lon: -3.678778, xy: [-9008, 16350], rumbo: 320, porEncimaFt: 5200, maxKt: 210 },
    { fijo: "AVILA", lat: 40.624611, lon: -4.549889, rumbo: 269, porEncimaFt: 12000 },
    { fijo: "LONGA", lat: 40.438361, lon: -4.877111, rumbo: 234, porEncimaFt: 13000 },
    { fijo: "CCS", lat: 39.524361, lon: -6.434667, rumbo: 234, porEncimaFt: 13000 },
  ],
} as const;

/**
 * Guaraní — el segundo aeropuerto internacional del país, y el que cae.
 *
 * Silvio Pettirossi está en el llano y su pista baja trece metros. Aquí la
 * 05/23 mide tres kilómetros y medio y **cae veintidós de una cabecera a la
 * otra**: la 05 arranca a 258 m y el umbral 23 está a 236. Es la pista más
 * inclinada del juego con diferencia, y eso se nota en las dos direcciones —
 * despegar por la 05 es cuesta abajo y aterrizar por ella es contra la
 * cuesta—. No hay que explicarlo: se siente en el gas.
 *
 * Está en Minga Guazú, entre Ciudad del Este y Hernandarias, o sea en la
 * esquina del país donde el Paraná hace de frontera con Brasil y donde está
 * Itaipú. Lo que trajo el extractor sin tocar nada: cuarenta calles de rodaje
 * y cuarenta edificios, que es un aeropuerto de verdad; ni una manga ni un
 * punto de espera mapeados, que es lo que pasa fuera de Europa.
 *
 * Los cuatro puestos de estacionamiento están puestos a mano sobre la
 * plataforma, como en Cuatro Vientos: OpenStreetMap no trae ninguno y sin
 * puestos no hay de dónde salir ni a dónde volver.
 */
export const GUARANI: Scenario = {
  id: "guarani",
  // Ciudad del Este: nordeste flojo casi siempre.
  vientoDominante: { vientoDe: 40, vientoKt: 7, techoM: 1400, temp: 27 },
  nameKey: "scenario.guarani.name",
  pais: "py",
  seed: 19540101,
  size: 20000,
  segments: 384,
  // La red por si falta el relieve medido. El oriente paraguayo es una meseta
  // ondulada, no una llanura: sube y baja despacio entre 200 y 300 metros.
  reliefHeight: 320,
  reliefScale: 4.4,
  ridgeMix: 0.14,
  /*
   * **Ciento cinco metros: el Paraná, y solo el Paraná.**
   *
   * No es una perilla: es una cota medida. Alrededor del aeropuerto el
   * terreno de Copernicus va de 184 a 286 metros, así que ahí no puede
   * aparecer agua por mucho que se baje el número. En el anillo lejano, en
   * cambio, baja hasta 97: eso es la garganta del Paraná aguas abajo de
   * Itaipú, donde el río hace de frontera con Brasil.
   *
   * Con la lámina en ciento cinco, el río sale **donde está de verdad** y con
   * sus meandros, y el embalse de Itaipú —que está a más de doscientos— sigue
   * siendo tierra, que es lo que le toca a esta altura de lámina. Un río
   * dibujado a mano en esta esquina del país habría salido recto y en el
   * sitio equivocado.
   */
  waterLevel: 105,
  riverWidth: 0,
  /*
   * Y los colores repartidos sobre lo que **mide** el terreno alrededor del
   * aeródromo: de 184 a 286 metros. Tierra colorada y bosque atlántico, que es
   * lo que hay entre Minga Guazú y el río.
   */
  bands: [
    { from: 175, colour: 0x4f7a45 },
    { from: 205, colour: 0x5c8a4a },
    { from: 228, colour: 0x6f9a52 },
    { from: 250, colour: 0x8a9a5a },
    { from: 270, colour: 0xa4835c },
    { from: 292, colour: 0xa8785f },
  ],
  water: 0x5b7f6a,
  fill: 0x557d47,
  sky: { horizon: 0xe7edf0, zenith: 0x4f95d6 },
  // Aire húmedo del oriente: se ve menos lejos que en el Chaco.
  fog: { colour: 0xd9e4ea, density: 0.00005 },
  runway: pistaDe(SGES as unknown as Aerodrome, "05"),
  /*
   * Nueve grados. El asfalto de la 05 corre a 40,8° verdaderos y la cabecera
   * pone 05, o sea 050 magnéticos: la diferencia es la declinación del
   * oriente paraguayo, y es lo que hace que el HDG del HUD marque cincuenta
   * cuando estás alineado.
   */
  magneticVariation: 9,
  aerodrome: conPlataformasCosidas(SGES as unknown as Aerodrome),
  // Por el noroeste, por las dos cabeceras: dibujado en la carta de los circuitos
  // de la TMA Foz, sin altitud (AIP Paraguay, AD 2.2-22, 18 de abril de 2024).
  circuitoPublicado: { "05": "izquierda", "23": "derecha" },
  /**
   * **Y de Ciudad del Este se vuela a la granja, al sur, a la capital y al
   * norte.**
   *
   * A la granja, 149 km; a Encarnación, 221 río abajo, cruzando la cuenca del
   * Paraná.
   *
   * **Y a Asunción directo, que es la ruta más transitada del país** y la que
   * vuelan los reactores de Paranair. Estuvo fuera por el tamaño del mundo:
   * 270 km de distancia pero **269 de eje**, porque los dos campos están casi
   * en el mismo paralelo, y el mundo es un cuadrado. Se hacía en dos tramos,
   * con escala en la granja. Medido, ensanchar no costaba cuadro —ver el
   * ADR 0010—, así que ahora se va directo.
   *
   * Y a Pedro Juan Caballero, que era la otra ruta de Sol del Paraguay desde
   * aquí: 329 km, eje 313. Es la que fija el ancho: treinta y tres veces, 660
   * kilómetros.
   */
  destino: ["yvytu-rape", "encarnacion", "pettirossi", "pedro-juan"],
  vecesLejos: 33,
};

/**
 * Mariscal Estigarribia — tres kilómetros y medio de hormigón en medio del
 * Chaco, y nada más.
 *
 * Es el escenario que enseña por lo que **no** tiene. Dos calles de rodaje,
 * dos plataformas, ocho edificios: al lado de las cuarenta rodaduras de
 * Guaraní o las treinta y cinco de Tenerife, esto es una pista y un camino
 * para llegar a ella. Y sin embargo la pista es la más larga de las tres.
 *
 * El Chaco es la llanura de verdad: el terreno medido en veinte kilómetros
 * alrededor apenas se mueve, así que aquí no hay lomas que ayuden a
 * orientarse ni río que reconocer. Lo único que hay para volver es la pista,
 * y por eso este es el sitio donde el circuito de tráfico deja de ser un
 * adorno — sin él, uno se pierde de verdad.
 *
 * Hormigón y no asfalto, que se nota en el color y en el traqueteo.
 */
export const ESTIGARRIBIA: Scenario = {
  id: "estigarribia",
  // El Chaco: norte, y en verano caliente y seco.
  vientoDominante: { vientoDe: 10, vientoKt: 8, techoM: 1800, temp: 31 },
  nameKey: "scenario.estigarribia.name",
  pais: "py",
  seed: 19351201,
  size: 20000,
  segments: 320,
  /*
   * **Ciento noventa, y no sesenta.**
   *
   * `reliefHeight` es la cota máxima del mundo de repuesto, el que se dibuja
   * si falta el relieve medido, y no la amplitud de lo que hay aquí. Con
   * sesenta —que es lo que de verdad se mueve el Chaco— el mundo de repuesto
   * iba de cero a sesenta metros y **quedaba entero por debajo de la lámina
   * de agua**: un océano donde hay espinal, y ni un árbol plantado, porque
   * nada crece bajo el mar. Lo cazó la prueba de vegetación.
   *
   * Lo llano de verdad lo dicen `ridgeMix` y el relieve medido, que va de 158
   * a 176 metros en veinte kilómetros.
   */
  reliefHeight: 190,
  reliefScale: 5.5,
  ridgeMix: 0.05,
  // Y el agua, muy por debajo de todo: en el Chaco central no hay ni río ni
  // laguna que dibujar, y el terreno medido no baja de 132 en ningún sitio.
  waterLevel: 20,
  riverWidth: 0,
  /*
   * Los colores del Chaco en seco: espinal gris verdoso, palo santo y polvo.
   *
   * Las bandas se reparten en **dieciocho metros**, que es lo que mide de
   * verdad el terreno en los veinte kilómetros de alrededor: de 158 a 176.
   * Repartirlas como en un escenario de montaña dejaría los veinte kilómetros
   * enteros del mismo tono, y entonces el Chaco no se vería llano: se vería
   * vacío, que no es lo mismo.
   */
  bands: [
    { from: 152, colour: 0x7d8452 },
    { from: 158, colour: 0x8a8a56 },
    { from: 163, colour: 0x93875a },
    { from: 168, colour: 0x9e8b5f },
    { from: 173, colour: 0xa89268 },
    { from: 179, colour: 0xb09a74 },
  ],
  water: 0x6a7f66,
  fill: 0x8a8a56,
  sky: { horizon: 0xeae7dc, zenith: 0x5b9ad4 },
  // El aire seco del Chaco: se ve lejísimos, y al mediodía tiembla.
  fog: { colour: 0xe4dfd0, density: 0.000025 },
  /*
   * **La 19 de casa, y la 01 cuando el viento la pida.**
   *
   * La plataforma y la única calle de rodaje están en el extremo norte, a
   * quinientos sesenta metros del umbral 19 y a más de tres kilómetros del 01.
   * Para despegar por la 01 hay que entrar en la pista y recorrerla al revés
   * —el back-taxi—, que es exactamente como se opera este campo de verdad.
   *
   * Durante meses esto llevó `cabeceraFija: true` porque la maniobra no
   * existía y el juego, con la 01 puesta, arrancaba el vuelo ya autorizado y
   * sin rodaje ninguno. Ahora existe, así que manda el viento como en todas
   * partes — con la salvedad de que tres nudos de cola no valen un back-taxi.
   * Ver `COLA_QUE_SE_AGUANTA`.
   */
  runway: pistaDe(SGME as unknown as Aerodrome, "19"),
  // Doce grados: la 19 corre a 177,8° verdaderos y la cabecera pone 19.
  magneticVariation: 12,
  aerodrome: conPlataformasCosidas(SGME as unknown as Aerodrome),
  // Por el oeste, por las dos cabeceras, a 1.700 pies (AIP Paraguay, AD 2.3-16,
  // la carta de aproximación visual del 5 de octubre de 2023).
  circuitoPublicado: { "01": "izquierda", "19": "derecha" },
  altitudDelCircuito: 1700,
  /*
   * **Y del Chaco a la capital**: 475 km, eje 355 —en diagonal, y por eso
   * tanto—. Es la ruta que anunció en 2024 el gobernador de Boquerón para
   * unir el Chaco central con Asunción, y la más larga del juego: casi tres
   * horas en avioneta, una en turbohélice. Treinta y siete veces, 740 km.
   */
  destino: ["pettirossi"],
  vecesLejos: 37,
};

/**
 * **Pedro Juan Caballero: el aeródromo alto, y la frontera pegada.**
 *
 * Quinientos setenta y un metros, la cota más alta de todos los campos de este
 * juego y trescientos por encima de Asunción. Eso no es un dato de ficha: es
 * la mitad de una lección que hasta ahora no se podía dar. **El altímetro
 * marca quinientos setenta con el avión parado en el suelo**, y ahí se
 * entiende de una vez que un altímetro no mide lo alto que vas: mide sobre el
 * mar, y el suelo también está sobre el mar. Ver #39.
 *
 * Y el aire es más fino: a esa cota el avión corre más metros antes de
 * despegar y baja con menos ganas de frenar. No hay que explicarlo, se nota.
 *
 * La ciudad está partida por la frontera —Pedro Juan Caballero de este lado,
 * Ponta Porã del otro, y en medio una avenida— y el aeródromo queda al norte,
 * en la sierra de Amambay. Pista sin luces, así que aquí no se vuela de noche.
 */
export const PEDRO_JUAN: Scenario = {
  id: "pedro-juan",
  vientoDominante: { vientoDe: 40, vientoKt: 7, techoM: 1400, temp: 27 },
  nameKey: "scenario.pedroJuan.name",
  pais: "py",
  seed: 19450501,
  size: 18000,
  segments: 352,
  // La red de repuesto, por si falta el relieve medido.
  reliefHeight: 700,
  reliefScale: 4.8,
  ridgeMix: 0.28,
  /*
   * **Sin agua, y eso es una medida, no una suposición.**
   *
   * El relieve medido en los dieciocho kilómetros de alrededor va de 302 a 638
   * metros, y el anillo lejano no baja de 174. Aquí arriba no hay río ni
   * laguna que dibujar en cien kilómetros a la redonda.
   */
  waterLevel: 30,
  riverWidth: 0,
  /*
   * Y los colores repartidos sobre lo que **mide** el terreno: de 302 a 638.
   *
   * Trescientos treinta y seis metros de desnivel, que es lo más movido de
   * los cuatro escenarios paraguayos: la sierra de Amambay se levanta como un
   * escalón y el aeródromo está arriba, a 571. La primera versión de estas
   * bandas iba de 500 a 625 porque di por hecho que un campo alto está en una
   * comarca alta, y no: la mitad del mapa se habría pintado del mismo tono más
   * bajo. Lo dijo la descarga, no yo.
   */
  bands: [
    { from: 295, colour: 0x4a6f3f },
    { from: 360, colour: 0x587c45 },
    { from: 425, colour: 0x688a4b },
    { from: 490, colour: 0x7d9453 },
    { from: 555, colour: 0x97925c },
    { from: 615, colour: 0xa98a66 },
  ],
  water: 0x5b7f6a,
  fill: 0x688a4b,
  sky: { horizon: 0xe9eef1, zenith: 0x4b93d8 },
  fog: { colour: 0xdde7ec, density: 0.000042 },
  runway: pistaDe(SGPJ as unknown as Aerodrome, "03"),
  // Dieciséis grados, deducidos de los propios datos: la 03 corre a 14°
  // verdaderos y la cabecera pone 03.
  magneticVariation: 16,
  aerodrome: conPlataformasCosidas(SGPJ as unknown as Aerodrome),
  // Por el oeste, por las dos cabeceras, a 3.000 pies: «entrada al circuito de
  // tránsito de aeródromo solamente por el sector "oeste"» (AIP Paraguay,
  // AD 2.4-15, la carta de aproximación visual del 5 de octubre de 2023). Al
  // este está Brasil.
  circuitoPublicado: { "03": "izquierda", "21": "derecha" },
  altitudDelCircuito: 3000,
  /*
   * **Y las dos rutas que tuvo de verdad**, las de Sol del Paraguay: a
   * Asunción, 336 km, y a Ciudad del Este, 329. Esta segunda es la que fija
   * el ancho —eje 313—: treinta y seis veces, 648 km.
   */
  destino: ["pettirossi", "guarani"],
  vecesLejos: 36,
};

/**
 * **Encarnación: el río que es frontera, y una pista con dos países a la vista.**
 *
 * El Paraná aquí mide más de un kilómetro de ancho y del otro lado está
 * Posadas, en Argentina. La pista no está en la orilla: está en la loma,
 * catorce kilómetros al norte de la ciudad, en Capitán Miranda. Pero en cuanto
 * se levanta el morro el río se ve entero al sur, con la ciudad y el puente,
 * que es lo que hace de éste el escenario del agua.
 *
 * Y ciento noventa y nueve metros de cota —la oficial, 653 pies—, que al lado
 * de Pedro Juan Caballero es la otra mitad de la lección del altímetro: el
 * mismo avión, el mismo instrumento, y trescientos setenta metros de
 * diferencia con el avión parado.
 */
export const ENCARNACION: Scenario = {
  id: "encarnacion",
  // Encarnación, sobre el Paraná: norte y nordeste.
  vientoDominante: { vientoDe: 20, vientoKt: 8, techoM: 1500, temp: 28 },
  nameKey: "scenario.encarnacion.name",
  pais: "py",
  seed: 19900101,
  size: 20000,
  segments: 384,
  reliefHeight: 320,
  reliefScale: 5.2,
  ridgeMix: 0.1,
  /*
   * **Ochenta y dos metros: el Paraná embalsado.**
   *
   * El relieve de los veinte kilómetros de alrededor baja hasta ochenta
   * justos, y ese ochenta es el río y los arroyos que el embalse de Yacyretá
   * —a ochenta y tres metros— ha inundado tierra adentro. La pista queda
   * ciento diecisiete metros más arriba, en la loma.
   *
   * **Y esa cota costó dos vueltas.** OurAirports da dos cifras que no pueden
   * ser las dos: 659 pies en la ficha y 279 en los dos umbrales. Se eligió la
   * de los umbrales razonando que Encarnación está a orillas del Paraná, y el
   * razonamiento era falso: la ciudad lo está, el aeropuerto no. Con ochenta y
   * cinco la pista quedaba en un hoyo cien metros por debajo del relieve
   * medido, con la senda de tres grados atravesando el suelo en las dos
   * finales, y esta lámina a dos metros de ella. La cota buena es la oficial,
   * que casa al metro con el relieve: ver `COTAS_OFICIALES` en
   * `scripts/osm-a-aerodromo.mjs` y `cota-de-pista.test.ts`, que lo vigila en
   * todos los campos.
   */
  waterLevel: 82,
  riverWidth: 0,
  /*
   * Los colores sobre lo medido: de 80 a 288 metros. Del agua a la loma de
   * tierra colorada, que es lo que hay entre Encarnación y Cambyretá.
   */
  bands: [
    { from: 84, colour: 0x5c7f52 },
    { from: 110, colour: 0x678c4f },
    { from: 145, colour: 0x789751 },
    { from: 185, colour: 0x8f9857 },
    { from: 225, colour: 0xa08a5c },
    { from: 265, colour: 0xa8815f },
  ],
  water: 0x55738a,
  fill: 0x678c4f,
  sky: { horizon: 0xe6ecf2, zenith: 0x4d92d6 },
  // Aire húmedo del sur, con el río al lado.
  fog: { colour: 0xd8e3ec, density: 0.000055 },
  runway: pistaDe(SGEN as unknown as Aerodrome, "02"),
  // Ocho grados, deducidos del eje de OpenStreetMap: la 02 corre a 12°
  // verdaderos y la cabecera pone 02.
  magneticVariation: 8,
  aerodrome: conPlataformasCosidas(SGEN as unknown as Aerodrome),
  // Por el este, por las dos cabeceras, a 2.100 pies: «entrada al circuito de
  // tránsito de aeródromo solamente por el sector "este"» (AIP Paraguay,
  // AD 2.5-16, la carta de aproximación visual del 9 de julio de 2026). Las
  // salidas de la 20 por el oeste se coordinan con Posadas.
  circuitoPublicado: { "02": "derecha", "20": "izquierda" },
  altitudDelCircuito: 2100,
  /**
   * **Y Encarnación deja de ser un campo suelto.**
   *
   * Era el único de los cuatro del sur y el centro que no llevaba a ninguna
   * parte. Ahora sale a Asunción —la ruta que el país tiene de verdad entre
   * sus dos ciudades más grandes del sur y la capital— y a Ciudad del Este,
   * cruzando la cuenca del Paraná de punta a punta.
   *
   *     a Pettirossi   277 km  ·  eje 221 km
   *     a Guaraní      221 km  ·  eje 197 km
   *
   * El eje manda y no la distancia: el mundo es un cuadrado. Con los dos, el
   * mundo pasó del de un campo suelto al más grande que Paraguay tenía
   * entonces; hoy los hay de setecientos kilómetros. Ver el ADR 0010.
   */
  destino: ["pettirossi", "guarani"],
  vecesLejos: 23,
};

/**
 * **Concepción: la puerta del norte, y la ruta que el país vuela de verdad.**
 *
 * La ciudad está en la orilla este del río Paraguay, a medio camino entre
 * Asunción y la frontera con Brasil, y del otro lado del río empieza el Chaco.
 * El aeródromo queda al nordeste del casco, en la loma, con una pista de
 * asfalto de mil ochocientos cincuenta metros —la 03/21— y una plataforma
 * pequeña al oeste.
 *
 * Y la ruta no es un capricho del juego: el Servicio de Transporte Aéreo
 * Militar la vuela con un CASA 212 —Asunción, Concepción, Vallemí, Fuerte
 * Olimpo, Bahía Negra—, que es lo que une por aire el norte del país con la
 * capital. El turbohélice de ala alta, a doscientos kilómetros de Asunción.
 */
export const CONCEPCION: Scenario = {
  id: "concepcion",
  // El norte del Paraguay, como Asunción: norte y nordeste casi todo el año.
  vientoDominante: { vientoDe: 20, vientoKt: 8, techoM: 1500, temp: 29 },
  nameKey: "scenario.concepcion.name",
  pais: "py",
  seed: 19310301,
  size: 20000,
  segments: 384,
  // La red por si falta el relieve medido: el llano del río, sin sierras.
  reliefHeight: 180,
  reliefScale: 4.6,
  ridgeMix: 0.08,
  /*
   * **Sesenta y siete metros: la lámina del río Paraguay, medida.**
   *
   * En los veinte kilómetros de alrededor el relieve de Copernicus va de 65 a
   * 151 metros. Por debajo de sesenta y siete aparece una cinta continua que
   * baja del noroeste al sur a dos kilómetros al oeste de la pista, que es el
   * río; con sesenta y seis se corta en charcos, y con sesenta y ocho ya se
   * inunda el bañado del Chaco entero. La misma cuenta que dio los cincuenta y
   * seis de Asunción.
   */
  waterLevel: 67,
  /*
   * Y la pista a diez metros por encima, que es lo que hay: el campo está en
   * la loma del casco, pero la loma aquí es baja y el río está al lado. El
   * guardarraíl de veinte metros es para pistas mal colocadas, no para un
   * aeródromo ribereño de verdad. Ver `orilla`.
   */
  orilla: 8,
  riverWidth: 0,
  // Los colores sobre lo medido: del río, a 65, a la loma, a 151.
  bands: [
    { from: 60, colour: 0x3d6b44 },
    { from: 70, colour: 0x55854c },
    { from: 78, colour: 0x6f9a55 },
    { from: 90, colour: 0x8fa961 },
    { from: 110, colour: 0xb5a878 },
    { from: 135, colour: 0xa89688 },
  ],
  water: 0x5b7f6a,
  fill: 0x4f7048,
  sky: { horizon: 0xe9eef1, zenith: 0x5397d8 },
  fog: { colour: 0xd8e3ea, density: 0.000045 },
  runway: pistaDe(SGCO as unknown as Aerodrome, "03"),
  // Catorce grados, deducidos de los propios datos: la 03 corre a 16°
  // verdaderos y la cabecera pone 03.
  magneticVariation: 14,
  aerodrome: conPlataformasCosidas(SGCO as unknown as Aerodrome),
  /*
   * A Asunción y de vuelta: 200 km, eje 200 —los dos campos están casi en el
   * mismo meridiano, así que aquí manda el norte-sur—. Con veintiuna veces el
   * mundo mide cuatrocientos veinte kilómetros.
   */
  destino: ["pettirossi"],
  vecesLejos: 21,
};

/**
 * **Ayolas: la pista de la represa.**
 *
 * Mil ochocientos cincuenta metros de asfalto y cuarenta y cinco de ancho —la
 * 02/20— para una ciudad de veinte mil habitantes: la pista no es de la
 * ciudad, es de Yacyretá. La represa está a veinte kilómetros, y el
 * aeródromo lo administra la Entidad Binacional para sus aviones y los de las
 * autoridades nacionales. Ningún vuelo comercial sin su permiso, ninguno de
 * noche y ningún avión que se quede a dormir: es lo que dicen el AIP (AD 3) y
 * el protocolo de la EBY de abril de 2024.
 *
 * Y es el primer campo del juego **sin nadie en la radio**. No tiene torre ni
 * servicio de información de vuelo: se mira la manga, se mira la pista y se
 * decide. Ver `Aerodrome.sinTorre`.
 *
 * La cota es la medida, 77 m, y no los 68 de la lista del AIP: los dos
 * relieves que hay ponen la pista siete metros más arriba, y en Pilar y
 * Encarnación esos mismos relieves casan al metro con el AIP. Ver
 * `COTAS_MEDIDAS` en `scripts/osm-a-aerodromo.mjs`.
 */
export const AYOLAS: Scenario = {
  id: "ayolas",
  // El sur, sobre el Paraná, como Encarnación: norte y nordeste.
  vientoDominante: { vientoDe: 20, vientoKt: 8, techoM: 1500, temp: 28 },
  nameKey: "scenario.ayolas.name",
  pais: "py",
  seed: 19731203,
  size: 20000,
  segments: 384,
  // La red por si falta el relieve medido: el llano del Paraná, sin sierras.
  reliefHeight: 160,
  reliefScale: 4.6,
  ridgeMix: 0.08,
  /*
   * **Cincuenta y ocho metros: el Paraná aguas abajo de la represa, medido.**
   *
   * En los veinte kilómetros de alrededor el relieve de Copernicus va de 54 a
   * 107 metros, y la mitad sur es río. Con cincuenta y ocho sale una cinta
   * continua que entra por el oeste y baja al sudeste, a cuatro kilómetros al
   * sur de la pista; con cincuenta y siete se parte en dos, y con sesenta se
   * llenan los bañados del este. El embalse de Yacyretá, aguas arriba, está a
   * ochenta y tres, pero no cae en estos veinte kilómetros: la represa está a
   * veinte de la pista, y lo que se ve desde Ayolas es el río de abajo.
   */
  waterLevel: 58,
  /*
   * Y la pista a diecisiete metros por encima: el aeródromo está en el llano
   * de la ribera, no en una loma. Ver `orilla`.
   */
  orilla: 15,
  riverWidth: 0,
  // Los colores sobre lo medido: del río, a 54, al llano, a 72, y las lomas.
  bands: [
    { from: 56, colour: 0x3d6b44 },
    { from: 62, colour: 0x55854c },
    { from: 70, colour: 0x6f9a55 },
    { from: 76, colour: 0x8fa961 },
    { from: 86, colour: 0xb5a878 },
    { from: 98, colour: 0xa89688 },
  ],
  water: 0x55738a,
  fill: 0x55854c,
  sky: { horizon: 0xe6ecf2, zenith: 0x4d92d6 },
  fog: { colour: 0xd8e3ec, density: 0.000055 },
  /*
   * La 02 de casa: la plataforma está en la punta sur, al lado del umbral 02,
   * y con el viento del norte de casi todo el año se sale por ahí sin rodar
   * la pista entera.
   */
  runway: pistaDe(SGAY as unknown as Aerodrome, "02"),
  /*
   * **Diez grados, los que hacen que el número pintado y la brújula digan lo
   * mismo**: la 02 corre a 10° verdaderos y la cabecera pone 02. Es la
   * convención de Tenerife Norte y de Silvio Pettirossi —ver la de Los
   * Rodeos—, y aquí se nota más que en ningún sitio: la declinación de hoy,
   * la del modelo magnético mundial (WMM2025), es de 15,3° W, y el número de
   * esta pista es de cuando se construyó, con el norte magnético cinco grados
   * más al este. Con la de verdad, el HDG marcaría veinticinco alineado en la
   * 02, y la lección de mirar el rumbo y ver el número del suelo se perdería.
   */
  magneticVariation: 10,
  aerodrome: conPlataformasCosidas(SGAY as unknown as Aerodrome),
  /*
   * **Y a Asunción, que es de donde vienen los aviones que aterrizan aquí.**
   *
   * El protocolo de la EBY es para sus aviones y las delegaciones que
   * autoriza su departamento administrativo, que está en Asunción, y para las
   * autoridades nacionales. No es una línea regular —aquí no la hay—: es el
   * vuelo que se hace de verdad. 247 km, eje 238: veinticinco veces, 500 km.
   */
  destino: ["pettirossi"],
  vecesLejos: 25,
};

/**
 * **Pilar: la ciudad del Ñeembucú, y una pista de avioneta.**
 *
 * Mil quinientos metros de hormigón y dieciocho de ancho, con el umbral de
 * la 02 desplazado sesenta, que es lo que publica el AIP desde la AMDT AIRAC
 * 02/2026: hasta entonces eran mil doscientos entre dos umbrales, y el
 * pavimento de más al sur no era pista. Caben la avioneta, el biplano y el
 * bimotor. El turbohélice de diecinueve plazas y el reactor de pasaje
 * cabrían en la pista, pero no van: el AIP no le da a Pilar categoría de
 * salvamento y extinción de incendios (AD 2.8-6, «NIL»), y un avión de
 * línea solo va adonde hay bomberos de su categoría o de una menos (ver
 * `flight/bomberos.ts`). Al de fuselaje ancho le falta pista.
 *
 * Tiene quien conteste en la radio: Pilar AFIS en 122.0, de día. Y desde
 * 2023 puede recibir vuelos internacionales a requerimiento.
 */
export const PILAR: Scenario = {
  id: "pilar",
  // El sudoeste del país, en el llano del río Paraguay: norte y nordeste.
  vientoDominante: { vientoDe: 20, vientoKt: 8, techoM: 1500, temp: 28 },
  nameKey: "scenario.pilar.name",
  pais: "py",
  seed: 17791012,
  size: 20000,
  segments: 384,
  reliefHeight: 140,
  reliefScale: 4.6,
  ridgeMix: 0.06,
  /*
   * **Cincuenta y un metros: el río Paraguay, medido.**
   *
   * El relieve de alrededor va de 49 a 76 metros y casi todo está entre 52 y
   * 58: esteros. Con cincuenta y uno sale el río como una cinta que baja del
   * norte, pasa a menos de un kilómetro al oeste de la pista y se va al
   * sudoeste; con cincuenta se corta en trozos, y con cincuenta y tres se
   * inundan los esteros del Ñeembucú enteros.
   */
  waterLevel: 51,
  /*
   * Y la pista a casi seis metros por encima del agua en su umbral más bajo,
   * el 20, que es lo que publica el AIP desde la AMDT AIRAC 02/2026: 56,77.
   * Pilar es ciudad de ribera, y el aeródromo está en el barrio del puerto.
   * Ver `orilla`.
   */
  orilla: 5,
  riverWidth: 0,
  // Los colores sobre lo medido, que se mueve poco: del río al albardón.
  bands: [
    { from: 48, colour: 0x3d6b44 },
    { from: 52, colour: 0x55854c },
    { from: 55, colour: 0x6f9a55 },
    { from: 58, colour: 0x8fa961 },
    { from: 62, colour: 0xb5a878 },
    { from: 67, colour: 0xa89688 },
  ],
  water: 0x5b7f6a,
  fill: 0x4f7048,
  sky: { horizon: 0xe9eef1, zenith: 0x5397d8 },
  fog: { colour: 0xd8e3ea, density: 0.000045 },
  runway: pistaDe(SGPI as unknown as Aerodrome, "02"),
  // Catorce grados, los del AIP (AD 2.8-2, 14° W de 2024): la 02 corre a
  // 4,8° verdaderos, el HDG marca diecinueve alineado en ella y el número del
  // suelo dice 02, que es lo mismo. Aquí la convención de Los Rodeos y la
  // declinación de verdad coinciden.
  magneticVariation: 14,
  aerodrome: conPlataformasCosidas(SGPI as unknown as Aerodrome),
  /*
   * **A Asunción y de vuelta**, que es lo que vuela de verdad este campo: en
   * marzo de 2026 un bimotor de negocios hizo Posadas–Pilar–Asunción con la
   * habilitación internacional a requerimiento (ABC Color, 17 de marzo de
   * 2026). 199 km, eje 183: veinte veces, 400 km.
   */
  destino: ["pettirossi"],
  vecesLejos: 20,
};

export const SCENARIOS: readonly Scenario[] = [
  VALLE_CORDILLERA,
  CHACO,
  ISLA_YVYTY,
  YVYTU_RAPE,
  PETTIROSSI,
  GUARANI,
  ENCARNACION,
  CONCEPCION,
  AYOLAS,
  PILAR,
  /*
   * **Los dos que faltaban entraron el día que el rodaje supo parar a mitad de
   * calle.**
   *
   * Mariscal Estigarribia tiene una sola calle de rodaje y Pedro Juan
   * Caballero tiene una que **cruza la pista**. Los dos se quedaron fuera
   * meses por lo mismo: el buscador de rutas solo sabía terminar en un nudo
   * del grafo, y en un campo así el punto de espera cae a mitad de arista, con
   * lo que la ruta se pasaba de largo y volvía. Trescientos cincuenta segundos
   * de rodaje para no llegar nunca a la doble raya, medidos en los dos.
   *
   * Con el recorte —ver `recortada` en `rodaje.ts`— los dos pasan el banco de
   * despegue entero. Y traen lo suyo: el Chaco central se mueve dieciocho
   * metros en veinte kilómetros, así que en Estigarribia no hay lomas ni río
   * para volver y el circuito de tráfico deja de ser un adorno; Pedro Juan
   * pone quinientos setenta y un metros de cota, la más alta del juego, que es
   * media lección de altimetría regalada. Ver #151.
   */
  ESTIGARRIBIA,
  PEDRO_JUAN,
  TENERIFE_NORTE,
  LA_PALMA,
  TENERIFE_SUR,
  GRAN_CANARIA,
  LANZAROTE,
  FUERTEVENTURA,
  EL_HIERRO,
  LA_GOMERA,
  CUATRO_VIENTOS,
  MADRID_BARAJAS,
];

/**
 * **Los que se eligen en el hangar**: todos menos los mundos de un cuento. Ver
 * `fueraDelHangar`. Lo usa todo lo que enseña sitios para volar —las fichas,
 * el mapa del país, los recientes— y también la escala de los planos, que si
 * contara con Barajas encogería el dibujo de todos los demás campos.
 */
export const DEL_HANGAR: readonly Scenario[] = SCENARIOS.filter((e) => !e.fueraDelHangar);

export function scenarioById(id: string): Scenario {
  const found = SCENARIOS.find((s) => s.id === id);
  if (!found) throw new Error(`Escenario desconocido: ${id}`);
  return found;
}

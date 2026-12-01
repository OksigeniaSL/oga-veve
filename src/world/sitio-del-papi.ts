/**
 * **Dónde va el PAPI de una cabecera**, sin dibujarlo: lo leen las luces de
 * `aproximacion.ts`, la pintura de `aerodrome.ts` y la pista del juego en
 * `scenarios.ts`. Vive aparte y sin `three` para que lo pueda leer quien no
 * dibuja.
 *
 * Y lo que sale de aquí además del sitio de las luces es **el origen de la
 * senda**: el PAPI la define desde donde están sus luces, y ahí mismo empieza
 * la señal de punto de visada (OACI, Anexo 14, vol. I, 5.2.5.4). Ver
 * `origenDeLaSendaVisual`.
 */

import type { Pista, Punto, Umbral } from "./aerodrome";
import type { AyudasVisualesPublicadas } from "./sendas-publicadas";

/** Un umbral del que sí sabemos dónde está. */
type Situado = Umbral & { readonly xy: Punto };

/**
 * Y las medidas del PAPI cuando hay que calcularlo, sacadas de las de verdad.
 *
 * En La Palma, que es el único de los nuestros que trae las dieciséis luces
 * etiquetadas en OpenStreetMap, están a 297 m del umbral 18 y a 284 del 36, y
 * los cuatro focos caen a 37, 46, 55 y 63 m del eje sobre una pista de 45 de
 * ancha. O sea: unos quince metros por fuera del borde y nueve entre foco y
 * foco. Es lo que se calcula aquí cuando el fichero no dice dónde están.
 */
export const PAPI_ADENTRO = 300;
const PAPI_DEL_BORDE = 15;
export const PAPI_SEPARACION = 9;
/**
 * Y las del APAPI: la luz de dentro a diez metros del borde de la pista y seis
 * entre las dos (Doc 9157, parte 4, 8.3.2 y 8.3.3).
 */
const APAPI_DEL_BORDE = 10;
const APAPI_SEPARACION = 6;

/** Una ayuda visual del fichero del aeródromo. */
export interface AyudaVisual {
  readonly tipo: string | null;
  readonly xy: Punto;
}

/** Dónde acaban las luces, y si eso se midió o se dedujo. */
export interface SitioDelPapi {
  /** Las cuatro, o las dos del APAPI, de la más cercana al eje a la más lejana. */
  readonly luces: readonly Punto[];
  readonly origen: "osm" | "calculado";
}

/**
 * Dónde va el PAPI de este umbral: donde OpenStreetMap dice, o donde toca.
 *
 * ## Por qué esto no se puede adivinar
 *
 * El PAPI no está siempre a la misma distancia ni siempre al mismo lado.
 * Cuatro Vientos lo tiene a **162 m** del umbral 27, no a trescientos; La
 * Palma lo tiene a los dos costados. Cuando el dato existe, ponerlo donde está
 * de verdad no es un detalle de decoración: es que la senda que enseña sea la
 * senda de esa pista.
 *
 * ## Y por qué se mira el valor de la etiqueta y no el nodo
 *
 * Tenerife Norte trae veinticinco nodos `aeroway=navigationaid` **sin valor**,
 * alineados en una barra de cuarenta metros a 225 del umbral 30: son luces de
 * aproximación, no un PAPI. Tomarlos por PAPI pondría cuatro focos donde no
 * hay ninguno y le enseñaría a un chico una senda de planeo inventada. Sin
 * `tipo`, no se toca.
 *
 * Tres casos, y los tres salen del mismo sitio:
 *
 * - **Cuatro o más nodos de un costado**: son las luces, una por una.
 * - **Uno o dos**: el nodo dice el costado y la distancia, que es lo que no se
 *   podía saber; la separación entre focos se completa con la de siempre.
 * - **Ninguno**: se calcula, como hasta hoy.
 */
export function sitiarPapi(
  entrada: Punto,
  eje: readonly [number, number],
  ancho: number,
  largo: number,
  ayudas: readonly AyudaVisual[] = [],
  /**
   * Si su AIP lo pone **solo a la derecha**, como la 12 de Tenerife Norte. Es
   * el costado que se calcula cuando el fichero no trae las luces; si las
   * trae, mandan ellas.
   */
  aLaDerecha = false,
  /** Cuatro luces, o las dos de un APAPI. */
  unidades: 2 | 4 = 4,
): SitioDelPapi {
  const [ux, uy] = eje;
  // A la izquierda vista desde la aproximación, que es donde va un PAPI solo.
  const izquierda: Punto = [-uy, ux];
  const separacion = unidades === 2 ? APAPI_SEPARACION : PAPI_SEPARACION;
  const delBorde = unidades === 2 ? APAPI_DEL_BORDE : PAPI_DEL_BORDE;

  const calculada = (adentro: number, sitio: number, signo: number): Punto[] =>
    Array.from({ length: unidades }, (_, k) => {
      const lado = signo * (sitio + k * separacion);
      return [
        entrada[0] + ux * adentro + izquierda[0] * lado,
        entrada[1] + uy * adentro + izquierda[1] * lado,
      ] as Punto;
    });

  const porDefecto: SitioDelPapi = {
    luces: calculada(PAPI_ADENTRO, ancho / 2 + delBorde, aLaDerecha ? -1 : 1),
    origen: "calculado",
  };

  /*
   * Solo la mitad de la pista que toca. Sin este tope, el PAPI del umbral
   * contrario —que está a mil novecientos metros y mirando al revés— entra en
   * la cuenta y el aeródromo se llena de luces que no van a ninguna parte.
   */
  const hastaDonde = Math.min(900, largo / 2);
  const cerca = ayudas
    .filter((a) => a.tipo === "papi")
    .map((a) => {
      const px = a.xy[0] - entrada[0];
      const py = a.xy[1] - entrada[1];
      return {
        xy: a.xy,
        adentro: px * ux + py * uy,
        lado: px * izquierda[0] + py * izquierda[1],
      };
    })
    .filter(
      (a) =>
        a.adentro > 30 &&
        a.adentro < hastaDonde &&
        Math.abs(a.lado) > ancho / 2 &&
        Math.abs(a.lado) < 200,
    );
  if (!cerca.length) return porDefecto;

  // Si están a los dos costados —La Palma— manda el izquierdo, que es el que
  // se mira desde la aproximación y el que sigue teniendo cualquier pista con
  // uno solo.
  const izq = cerca.filter((a) => a.lado > 0);
  const der = cerca.filter((a) => a.lado < 0);
  const grupo = izq.length >= der.length ? izq : der;
  const signo = grupo === izq ? 1 : -1;
  grupo.sort((a, b) => Math.abs(a.lado) - Math.abs(b.lado));

  if (grupo.length >= unidades) {
    return { luces: grupo.slice(0, unidades).map((a) => a.xy), origen: "osm" };
  }

  /*
   * Con uno o dos nodos no hay cuatro luces que copiar, pero sí está lo que
   * no se podía calcular: **de qué costado y a cuántos metros**. El resto se
   * completa con la separación de siempre, y el nodo se toma por la luz de
   * dentro, que es equivocarse hacia fuera y no hacia la pista.
   */
  const adentro = grupo.reduce((suma, a) => suma + a.adentro, 0) / grupo.length;
  return {
    luces: calculada(adentro, Math.abs(grupo[0]!.lado), signo),
    origen: "osm",
  };
}

/** Una cabecera de una pista, contada desde su umbral de aterrizar. */
export interface CabeceraDeLaPista {
  /** El umbral por el que se entra, y el de la otra punta. */
  readonly entrada: Situado;
  readonly salida: Situado;
  /** El eje, de la entrada a la salida, unitario. */
  readonly eje: readonly [number, number];
  readonly ancho: number;
  /** De umbral a umbral, m. */
  readonly largo: number;
  /** Lo desplazado del umbral de aterrizar, m. */
  readonly desplazado: number;
  /** El umbral de aterrizar: la punta más lo desplazado. */
  readonly toma: Punto;
}

/**
 * **Una cabecera de la pista**, por su nombre. Si no se dice cuál, el primero:
 * lo que importa es que las luces estén en **una** cabecera y no repartidas
 * entre las dos. Pero si se dice y la pista no la tiene, nada: lo publicado es
 * de esa cabecera y no de la otra.
 */
export function cabeceraDeLaPista(pista: Pista, cabecera: string | null): CabeceraDeLaPista | null {
  const conNombre = Object.entries(pista.thresholds).filter(
    (e): e is [string, Situado] => e[1] !== null && e[1].xy !== null,
  );
  if (conNombre.length < 2) return null;
  const i = cabecera ? conNombre.findIndex(([n]) => n === cabecera) : 0;
  if (i < 0) return null;
  const [, entrada] = conNombre[i]!;
  const [, salida] = conNombre[i === 0 ? 1 : 0]!;
  const dx = salida.xy[0] - entrada.xy[0];
  const dy = salida.xy[1] - entrada.xy[1];
  const largo = Math.hypot(dx, dy);
  const l = largo || 1;
  const eje = [dx / l, dy / l] as const;
  /*
   * **Y desde el umbral de aterrizar, que no siempre es la punta.**
   *
   * Con el umbral desplazado, las luces de aproximación llevan al sitio donde
   * se puede tocar —las del trozo de pista de antes van empotradas en el
   * asfalto, a ras— y el PAPI se calibra desde ahí: en la 01 de Fuerteventura,
   * mil metros pista adentro. Contadas desde la punta, las dos enseñaban a
   * posarse en la zona de las flechas, que es justo donde no se puede. Ver
   * `umbral-desplazado.ts`.
   */
  const desplazado = Math.max(0, Math.min(entrada.displacedM ?? 0, largo / 2));
  return {
    entrada,
    salida,
    eje,
    ancho: pista.widthM ?? 45,
    largo,
    desplazado,
    toma: [entrada.xy[0] + eje[0] * desplazado, entrada.xy[1] + eje[1] * desplazado],
  };
}

/**
 * El PAPI de esa cabecera, si su AIP lo publica: a la izquierda visto desde la
 * aproximación, que es donde va; o donde lo diga el fichero, o a la derecha si
 * su AIP lo pone ahí. Ver `sitiarPapi`.
 */
export function papiDeLaCabecera(
  c: CabeceraDeLaPista,
  ayudas: readonly AyudaVisual[],
  publicado: AyudasVisualesPublicadas,
): SitioDelPapi | null {
  if (publicado.papi === null) return null;
  return sitiarPapi(
    c.toma,
    c.eje,
    c.ancho,
    c.largo - c.desplazado,
    ayudas,
    publicado.papiALaDerecha,
    publicado.apapi ? 2 : 4,
  );
}

/**
 * A cuánto del umbral de aterrizar están las luces, medido sobre el eje de la
 * pista, m. **Medido y no supuesto**: en Cuatro Vientos el fichero las trae a
 * 162 m y en La Palma a 297, y esos ciento treinta y cinco metros son siete de
 * altura sobre el umbral. Ver `papiAdentro` en `aproximacion.ts`.
 */
export function adentroDelPapi(sitio: SitioDelPapi, c: CabeceraDeLaPista): number | null {
  const l = sitio.luces[0];
  if (!l) return null;
  return Math.abs((l[0] - c.toma[0]) * c.eje[0] + (l[1] - c.toma[1]) * c.eje[1]);
}

/**
 * **El origen de la senda del PAPI de esa cabecera**, m pista adentro de su
 * umbral de aterrizar, o `null` si su AIP no le pone PAPI. Es el mismo número
 * que `papiAdentro` de las luces dibujadas, y es donde **empieza el punto de
 * visada**: «en una pista con sistema visual indicador de pendiente de
 * aproximación, el comienzo de la señal coincidirá con el origen de la
 * pendiente de aproximación visual» (Anexo 14, vol. I, 5.2.5.4, tal como lo
 * transpone la Orden FOM/2086/2011, BOE núm. 178, pág. 83785). Ver
 * `puntoDeVisada` en `flight/toma-larga.ts`.
 */
export function origenDeLaSendaVisual(
  pista: Pista,
  cabecera: string,
  ayudas: readonly AyudaVisual[],
  publicado: AyudasVisualesPublicadas,
): number | null {
  const c = cabeceraDeLaPista(pista, cabecera);
  if (!c) return null;
  const sitio = papiDeLaCabecera(c, ayudas, publicado);
  return sitio && adentroDelPapi(sitio, c);
}

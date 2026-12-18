/**
 * **El lado verde y el lado seco** (#87): la raya del alisio, vista desde el
 * avión.
 *
 * En Tenerife, en Gran Canaria y en La Palma una cara de la isla es verde y la
 * otra seca, y desde el aire se ve la raya donde cambia. El porqué cabe en una
 * frase: el alisio llega del mar cargado de agua, choca con la montaña, sube,
 * se enfría, hace nubes y deja el agua en la cara que lo recibe; a la otra
 * llega seco. Es la misma capa de nubes que cierra Tenerife Norte.
 *
 * **Dónde está la raya no se pone a ojo**: la mide
 * `scripts/lado-verde-y-seco.mjs` con el relieve —la cresta— y la ortofoto
 * —cuánto verde tiene cada cara—, y la deja en
 * `data/hitos/lado-verde-y-seco.json`. Aquí se pasa al marco del escenario y
 * se decide si se ve.
 *
 * **Y solo se cuenta si se ve de verdad** (la restricción del #87: si no se
 * puede señalar por la ventanilla, no entra). Las dos caras y la cresta, a la
 * vez:
 *
 * - **La cresta delante o debajo**, no a un lado ni detrás: es lo que tiene
 *   delante quien va en la cabina y lo que enseña la cámara de fuera, que va
 *   detrás del avión. Ver `DELANTE` y `DEBAJO`.
 * - **Por encima de ella**: una ladera que sube hacia los ojos tapa la otra
 *   cara. Ver `POR_ENCIMA_DE_LA_CRESTA`.
 * - **Sin relieve ni nubes en medio**: la línea de vista hasta un punto de
 *   cada cara y hasta la cresta, contra el relieve que el juego tiene y contra
 *   la capa del parte, como lo que se ve por la ventanilla (`seVe` y
 *   `laCapaTapa` en `world/hitos.ts`). Quien llama puede pedir más —el juego
 *   mira además la nube y la bruma que se pintan—: `ademas`.
 *
 * Y cuándo se dice: fuera de las fases de trabajo, con hueco, **una vez por
 * vuelo** y, entre vuelos, el porqué solo las primeras veces. Ver
 * `LaRayaDelAlisio` y `queSeDiceDeLaRaya`.
 *
 * Sin three.js ni audio, para poder comprobarlo sin navegador.
 */

import FICHA from "../../data/hitos/lado-verde-y-seco.json";
import type { CapaDeNubes } from "./capa-de-nubes";
import { dondeCae, type Sitio } from "./entre-aerodromos";
import { laCapaTapa, seVe } from "./hitos";

/** Un punto de la raya o de una cara, en el marco del escenario, m. */
export interface PuntoDeLaCara {
  readonly x: number;
  readonly z: number;
  /** Su cota, m. */
  readonly ele: number;
}

/** Un tramo de la raya: la cresta y un punto de cada cara, a unos dos kilómetros y medio. */
export interface TramoDeLaRaya {
  readonly isla: string;
  readonly cresta: PuntoDeLaCara;
  readonly verde: PuntoDeLaCara;
  readonly seco: PuntoDeLaCara;
}

/** Cómo viene un tramo en el fichero: `[lat, lon, cota]`. */
interface TramoEnBruto {
  readonly cresta: readonly number[];
  readonly verde: readonly number[];
  readonly seco: readonly number[];
  /** El verde medio de cada cara, barlovento y sotavento: lo que hace que el tramo esté. */
  readonly indice: readonly number[];
}

/** Las islas, tal cual están en el fichero. */
export const ISLAS_CON_RAYA: readonly { readonly isla: string; readonly tramos: readonly TramoEnBruto[] }[] = (
  FICHA as unknown as { islas: { isla: string; tramos: TramoEnBruto[] }[] }
).islas;

/**
 * Hasta dónde del campo de casa se pone la raya en el mundo, m: lo mismo que
 * los destacados (`world/lo-destacado.ts`). Desde Los Rodeos llega a La Palma
 * y a Gran Canaria; desde Asunción, a nada.
 */
const HASTA = 400_000;

/** La raya de las islas que caen cerca de este origen, en sus metros. */
export function rayaDesde(origen: Sitio): TramoDeLaRaya[] {
  const salida: TramoDeLaRaya[] = [];
  const aqui = (p: readonly number[]): PuntoDeLaCara => {
    const { x, z } = dondeCae(origen, { lat: p[0]!, lon: p[1]! });
    return { x, z, ele: p[2] ?? 0 };
  };
  for (const { isla, tramos } of ISLAS_CON_RAYA)
    for (const t of tramos) {
      const cresta = aqui(t.cresta);
      if (Math.hypot(cresta.x, cresta.z) > HASTA) continue;
      salida.push({ isla, cresta, verde: aqui(t.verde), seco: aqui(t.seco) });
    }
  return salida;
}

/**
 * **Hasta dónde se señala la raya**, m: veinte kilómetros. Es un cambio de
 * color en una ladera, no un volcán: más lejos, con la bruma de un día de
 * alisio, las dos caras son del mismo gris.
 */
export const ALCANCE_DE_LA_RAYA = 20_000;

/**
 * **«Delante»**: a cuántos grados del morro como mucho cae la cresta. Lo que
 * se ve por el parabrisas y lo que tiene delante la cámara de fuera, que mira
 * por encima del avión hacia donde va. A un lado, la raya corre de cara al
 * cristal y una de las dos caras queda tapada por la otra.
 */
export const DELANTE = 50;

/**
 * **«Debajo»**: desde cuántos grados bajo el horizonte de los ojos la cresta
 * está debajo del avión. Pasando por encima de la Dorsal se ven las dos
 * laderas a la vez, una a cada lado del morro, aunque la cresta no esté
 * delante.
 */
export const DEBAJO = 35;

/**
 * **Cuánto por encima de la cresta tienen que ir los ojos**, m. Para ver la
 * cara de detrás de una montaña hay que mirar por encima de ella, y con poco
 * margen la ladera de detrás se ve de canto, que no es verla.
 */
export const POR_ENCIMA_DE_LA_CRESTA = 300;

/**
 * Cuánto por encima del suelo se apunta en cada cara, m: lo que hace
 * `world/hitos.ts` con lo que no tiene cota propia. Un bosque o un tabaibal
 * tienen su alto, y el mapa lejano va a trescientos metros por muestra.
 */
const SOBRE_LA_LADERA = 30;

/** Desde dónde se mira: los ojos —la cámara— y hacia dónde va el avión. */
export interface OjoQueMira {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Rumbo verdadero del avión, grados. */
  readonly rumbo: number;
}

/** La raya vista: qué tramo, a cuánto y de qué lado de la cresta queda lo verde. */
export interface RayaALaVista {
  readonly tramo: TramoDeLaRaya;
  /** En planta, m. */
  readonly distancia: number;
  /** Ángulo de la cresta respecto al morro, de 0 a 180 grados. */
  readonly desdeElMorro: number;
  /** De qué lado del morro cae la cresta, aunque caiga delante: hacia dónde se gira la cabeza. */
  readonly lado: "izquierda" | "derecha";
  /**
   * **De qué lado de la cresta queda la cara verde**, mirando hacia ella. Es
   * lo que decide cómo se dibuja la tarjeta: la ladera verde del lado en que
   * se ve.
   */
  readonly verdeA: "izquierda" | "derecha";
}

/**
 * **Si desde aquí se ven las dos caras y la cresta**, y cuál. Se mira por
 * orden de cercanía y se para en el primero que se ve.
 *
 * `suelo` contesta la cota del terreno, como en `seVe`; `capa`, la del parte;
 * y `ademas`, si se da, lo que además tiene que cumplir cada punto —el juego
 * mira la nube y la bruma que se pintan—.
 */
export function seVenLasDosCaras(
  tramos: readonly TramoDeLaRaya[],
  ojo: OjoQueMira,
  suelo: ((x: number, z: number) => number | null) | null,
  capa: CapaDeNubes | null,
  ademas?: (p: { readonly x: number; readonly y: number; readonly z: number }) => boolean,
): RayaALaVista | null {
  const cerca: { tramo: TramoDeLaRaya; d: number; rel: number }[] = [];
  for (const tramo of tramos) {
    const dx = tramo.cresta.x - ojo.x;
    const dz = tramo.cresta.z - ojo.z;
    const d = Math.hypot(dx, dz);
    if (d > ALCANCE_DE_LA_RAYA) continue;
    if (ojo.y < tramo.cresta.ele + POR_ENCIMA_DE_LA_CRESTA) continue;
    const rel = anguloRelativo(ojo.rumbo, rumboHacia(dx, dz));
    const bajoElHorizonte = (Math.atan2(ojo.y - tramo.cresta.ele, d) * 180) / Math.PI;
    if (Math.abs(rel) > DELANTE && bajoElHorizonte < DEBAJO) continue;
    cerca.push({ tramo, d, rel });
  }
  cerca.sort((a, b) => a.d - b.d);
  for (const { tramo, d, rel } of cerca) {
    const aLaVista = [tramo.cresta, tramo.verde, tramo.seco].every((p) => {
      const alli = { x: p.x, y: p.ele + SOBRE_LA_LADERA, z: p.z };
      if (suelo && !seVe(ojo, alli, suelo)) return false;
      if (laCapaTapa(ojo, alli, capa)) return false;
      return ademas ? ademas(alli) : true;
    });
    if (!aLaVista) continue;
    return {
      tramo,
      distancia: d,
      desdeElMorro: Math.abs(rel),
      lado: rel < 0 ? "izquierda" : "derecha",
      verdeA: ladoDeLaCara(ojo, tramo),
    };
  }
  return null;
}

/**
 * De qué lado de la cresta queda la cara verde, mirando desde los ojos hacia
 * la cresta. Con la Z hacia el sur, la derecha de mirar hacia `(vx, vz)` es
 * `(−vz, vx)`: mirando al norte, el este.
 *
 * **Y mirando la cresta de frente, a la izquierda.** Así una cara queda
 * delante y la otra detrás, no a los lados, y ningún lado de la tarjeta es
 * el de verdad: la tarjeta se dibuja entonces como en un libro, con el
 * viento entrando por la izquierda. Solo cuando se mira a lo largo de la
 * cresta —una cara a cada lado del morro— la ladera verde va del lado en que
 * se ve. Medido en el banco: desde el lado verde de la Dorsal, con el morro
 * hacia ella, la cuenta sin esto salía de un lado o del otro por unos metros.
 */
export function ladoDeLaCara(ojo: { readonly x: number; readonly z: number }, tramo: TramoDeLaRaya): "izquierda" | "derecha" {
  const vx = tramo.cresta.x - ojo.x;
  const vz = tramo.cresta.z - ojo.z;
  const ax = tramo.verde.x - tramo.cresta.x;
  const az = tramo.verde.z - tramo.cresta.z;
  const aLaDerecha = ax * -vz + az * vx;
  const haciaLosOjos = ax * vx + az * vz;
  if (Math.abs(aLaDerecha) < Math.abs(haciaLosOjos)) return "izquierda";
  return aLaDerecha >= 0 ? "derecha" : "izquierda";
}

/**
 * **Hasta qué vez se explica el porqué**, contando los vuelos en que se ha
 * visto la raya en este perfil. Dos: la primera se oye, la segunda se
 * entiende. Desde la tercera, lo que ya se sabe se recuerda en una frase
 * corta, y desde la sexta ya no se dice: la tarjeta sigue saliendo con su
 * dibujo, que es lo que enseña a mirar. Ver la memoria del proyecto
 * «Explicar y dejar de explicar».
 */
export const SE_EXPLICA_HASTA_LA_VEZ = 2;
export const SE_RECUERDA_HASTA_LA_VEZ = 5;

/** Qué dice la instructora la vez `vez` que se ve la raya en este perfil (la primera es la 1). */
export function queSeDiceDeLaRaya(vez: number): "porque" | "recuerdo" | null {
  if (vez <= SE_EXPLICA_HASTA_LA_VEZ) return "porque";
  if (vez <= SE_RECUERDA_HASTA_LA_VEZ) return "recuerdo";
  return null;
}

/**
 * Cada cuánto se mira si la raya está a la vista, s: recorrer tres líneas de
 * vista contra el relieve no hace falta en cada fotograma, como en
 * `flight/lo-que-se-ve.ts`.
 */
export const MIRAR_LA_RAYA_CADA = 1;

/**
 * **Cuándo se señala la raya**: una vez por vuelo, en cuanto se ve y hay hueco.
 *
 * El momento —fuera de las fases de trabajo y sin nadie hablando— lo decide
 * quien llama, con las mismas reglas que lo que se ve por la ventanilla: aquí
 * llega `puede`. Y si no puede, no se mira: la raya que se vio en la
 * aproximación no se guarda para después, que entonces ya no se ve.
 */
export class LaRayaDelAlisio {
  private tramos: readonly TramoDeLaRaya[] = [];
  private mirado = 0;
  private dicha = false;

  /** Otro escenario, otra raya. Y lo dicho se queda dicho de aquel vuelo. */
  ponerTramos(tramos: readonly TramoDeLaRaya[]): void {
    this.tramos = tramos;
    this.reiniciar();
  }

  /** Vuelo nuevo: se puede volver a señalar. */
  reiniciar(): void {
    this.dicha = false;
    this.mirado = 0;
  }

  /** Si ya se señaló en este vuelo. */
  get yaDicha(): boolean {
    return this.dicha;
  }

  /** Si hay raya cerca de este escenario: sin ella, no hay nada que mirar. */
  get hayRaya(): boolean {
    return this.tramos.length > 0;
  }

  /**
   * Un fotograma. Devuelve la raya cuando toca señalarla, que es una vez por
   * vuelo como mucho; si no, `null`.
   */
  paso(dt: number, puede: boolean, mirar: (tramos: readonly TramoDeLaRaya[]) => RayaALaVista | null): RayaALaVista | null {
    if (this.dicha || this.tramos.length === 0 || !puede) {
      this.mirado = 0;
      return null;
    }
    this.mirado += dt;
    if (this.mirado < MIRAR_LA_RAYA_CADA) return null;
    this.mirado = 0;
    const vista = mirar(this.tramos);
    if (!vista) return null;
    this.dicha = true;
    return vista;
  }
}

/** El rumbo verdadero hacia un desplazamiento, grados: la Z apunta al sur. Ver `world/hitos.ts`. */
function rumboHacia(dx: number, dz: number): number {
  return (Math.atan2(dx, -dz) * 180) / Math.PI;
}

/** De −180 a 180: negativo a babor, positivo a estribor. */
function anguloRelativo(rumbo: number, hacia: number): number {
  return ((((hacia - rumbo) % 360) + 540) % 360) - 180;
}

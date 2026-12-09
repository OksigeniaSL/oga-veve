/**
 * **Las lagunas, balsas y embalses del mapa fino**, a su cota.
 *
 * Se veían en la fotografía y la física no las sabía: posarse en una era
 * aterrizar en un potrero. Entran como entraron el Ypacaraí e Itaipú —ver
 * `world/lagos.ts`—, con su contorno de OpenStreetMap, y de ese mismo
 * contorno salen a la vez **la lámina que se dibuja** y **el agua que se
 * pisa**: retocar una mueve la otra. Las saca `scripts/lagunas-de-osm.mjs` a
 * `data/terrain/lagunas/<escenario>.json`, ya en metros del mundo de su
 * escenario. Ver el ADR 0032, enmienda H204.
 *
 * ## Por qué no son lagos
 *
 * Por el tamaño y por dónde caen. Los lagos son dos, enormes y casi siempre
 * en el horizonte, y su agua se pregunta con la latitud redondeada a
 * cincuenta y cinco metros (`AguaDeLosLagos.cotaParaPisar`), que en el
 * Ypacaraí no se nota y en una balsa de setenta metros es la balsa entera.
 * Las lagunas son decenas, chicas y todas en el mapa fino, así que se
 * preguntan con su contorno exacto y un índice por cuadros que deja la
 * pregunta en unos pocos lados: la física la hace doscientas cuarenta veces
 * por segundo.
 *
 * ## Por qué no se hunde el suelo
 *
 * El lago hunde su fondo porque está en el horizonte, a muestras de
 * kilómetro. Una laguna ocupa una o dos muestras del mapa fino, y hundir un
 * nudo abriría un hoyo de sesenta metros alrededor de la orilla, fuera del
 * agua. Así que el suelo se queda como está y la lámina va a la cota que
 * mide el extractor —la mediana del relieve dentro, más medio metro—: donde
 * el suelo asoma por encima, lo que se ve es la fotografía de la laguna, que
 * también es agua.
 *
 * ## Los ríos con cuesta
 *
 * Lo que corre y baja no puede ser una lámina plana: enseñaría un río que no
 * corre. Así que un río con cuesta trae **una cota por vértice** (`cotas`),
 * la del relieve de su cauce en ese tramo, y su lámina baja con él. Sale del
 * mismo contorno y del mismo triangulado para el dibujo y para la física
 * (`triangulosDe`): lo que se pisa en cada punto es la altura del triángulo
 * dibujado encima, interpolada entre sus tres vértices. Ver el ADR 0032,
 * enmienda H220.
 */

import { BufferAttribute, BufferGeometry, Mesh, MeshLambertMaterial, ShapeUtils, Vector2 } from "three";

/** Una laguna, tal cual la escribe el extractor. */
export interface Laguna {
  /** De dónde sale: `way/…` o `relation/…` de OpenStreetMap. */
  readonly de: string;
  readonly nombre?: string;
  /** La cota de su lámina, m. */
  readonly cota: number;
  /** Su orilla, en metros del mundo: `x0, z0, x1, z1…`, sin cerrar. */
  readonly exterior: readonly number[];
  /** Sus islas, igual. */
  readonly islas: readonly (readonly number[])[];
  /**
   * **Solo en un río con cuesta**: la cota de cada vértice, m, primero los de
   * la orilla y luego los de cada isla, en su orden. Sin ellas, la lámina es
   * plana a `cota`.
   */
  readonly cotas?: readonly number[];
}

/**
 * **Los triángulos de una lámina**, hacia arriba: `x, y, z` de sus tres
 * vértices, uno detrás de otro. Es el único sitio donde se triangula, para
 * que la lámina que se ve y el agua que se pisa sean la misma superficie
 * también donde baja.
 */
export function triangulosDe(l: Laguna): number[] {
  const contorno: Vector2[] = [];
  for (let i = 0; i < l.exterior.length; i += 2) contorno.push(new Vector2(l.exterior[i]!, l.exterior[i + 1]!));
  const islas = l.islas.map((anillo) => {
    const v: Vector2[] = [];
    for (let i = 0; i < anillo.length; i += 2) v.push(new Vector2(anillo[i]!, anillo[i + 1]!));
    return v;
  });
  const todos = [contorno, ...islas].flat();
  const altura = (i: number): number => l.cotas?.[i] ?? l.cota;
  const salida: number[] = [];
  for (const [a, b, c] of ShapeUtils.triangulateShape(contorno, islas)) {
    const p = [todos[a!]!, todos[b!]!, todos[c!]!] as const;
    // Hacia arriba: el triangulador no promete el sentido.
    const cruz = (p[1].x - p[0].x) * (p[2].y - p[0].y) - (p[1].y - p[0].y) * (p[2].x - p[0].x);
    const orden = cruz > 0 ? [a!, c!, b!] : [a!, b!, c!];
    for (const i of orden) salida.push(todos[i]!.x, altura(i), todos[i]!.y);
  }
  return salida;
}

/** El lado de un cuadro del índice, m. */
const CUADRO = 200;

/** Si un punto cae dentro de un anillo plano, por paridad. */
function dentroDelAnillo(anillo: readonly number[], x: number, z: number): boolean {
  let si = false;
  const n = anillo.length;
  for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
    const za = anillo[i + 1]!;
    const zb = anillo[j + 1]!;
    if (za > z === zb > z) continue;
    const xa = anillo[i]!;
    const xb = anillo[j]!;
    if (x < ((xb - xa) * (z - za)) / (zb - za) + xa) si = !si;
  }
  return si;
}

/**
 * **Si un punto del mapa fino cae en el agua de alguna laguna**, y a qué
 * cota. Lo pregunta el terreno en `esAgua` y en `sampleSurface`.
 */
export class AguaDeLasLagunas {
  private readonly lagunas: readonly Laguna[];
  private readonly cajas: Float64Array;
  private readonly x0: number;
  private readonly z0: number;
  private readonly columnas: number;
  private readonly filas: number;
  private readonly indice: (number[] | undefined)[];
  /**
   * Los triángulos de los ríos con cuesta, nueve números cada uno (`x, y, z`
   * de sus tres vértices), y en qué cuadros cae cada uno: un río largo
   * cruza muchos cuadros, y así cada pregunta mira dos o tres triángulos y
   * no la orilla entera.
   */
  private readonly triangulos: Float64Array;
  private readonly indiceDeRios: (number[] | undefined)[];

  constructor(todas: readonly Laguna[]) {
    const lagunas = todas.filter((l) => !l.cotas);
    const rios = todas.filter((l) => l.cotas);
    this.lagunas = lagunas;
    this.cajas = new Float64Array(lagunas.length * 4);
    let x0 = Infinity;
    let z0 = Infinity;
    let x1 = -Infinity;
    let z1 = -Infinity;
    todas.forEach((l) => {
      for (let i = 0; i < l.exterior.length; i += 2) {
        x0 = Math.min(x0, l.exterior[i]!);
        z0 = Math.min(z0, l.exterior[i + 1]!);
        x1 = Math.max(x1, l.exterior[i]!);
        z1 = Math.max(z1, l.exterior[i + 1]!);
      }
    });
    lagunas.forEach((l, k) => {
      let a = Infinity;
      let b = Infinity;
      let c = -Infinity;
      let d = -Infinity;
      for (let i = 0; i < l.exterior.length; i += 2) {
        const x = l.exterior[i]!;
        const z = l.exterior[i + 1]!;
        if (x < a) a = x;
        if (z < b) b = z;
        if (x > c) c = x;
        if (z > d) d = z;
      }
      this.cajas.set([a, b, c, d], k * 4);
    });
    this.x0 = todas.length ? x0 : 0;
    this.z0 = todas.length ? z0 : 0;
    this.columnas = todas.length ? Math.floor((x1 - x0) / CUADRO) + 1 : 0;
    this.filas = todas.length ? Math.floor((z1 - z0) / CUADRO) + 1 : 0;
    this.indice = new Array(this.columnas * this.filas);
    for (let k = 0; k < lagunas.length; k++) {
      const c0 = Math.floor((this.cajas[k * 4]! - this.x0) / CUADRO);
      const f0 = Math.floor((this.cajas[k * 4 + 1]! - this.z0) / CUADRO);
      const c1 = Math.floor((this.cajas[k * 4 + 2]! - this.x0) / CUADRO);
      const f1 = Math.floor((this.cajas[k * 4 + 3]! - this.z0) / CUADRO);
      for (let f = f0; f <= f1; f++)
        for (let c = c0; c <= c1; c++) (this.indice[f * this.columnas + c] ??= []).push(k);
    }
    this.triangulos = Float64Array.from(rios.flatMap(triangulosDe));
    this.indiceDeRios = new Array(this.columnas * this.filas);
    const t = this.triangulos;
    for (let k = 0; k * 9 < t.length; k++) {
      const i = k * 9;
      const c0 = Math.floor((Math.min(t[i]!, t[i + 3]!, t[i + 6]!) - this.x0) / CUADRO);
      const c1 = Math.floor((Math.max(t[i]!, t[i + 3]!, t[i + 6]!) - this.x0) / CUADRO);
      const f0 = Math.floor((Math.min(t[i + 2]!, t[i + 5]!, t[i + 8]!) - this.z0) / CUADRO);
      const f1 = Math.floor((Math.max(t[i + 2]!, t[i + 5]!, t[i + 8]!) - this.z0) / CUADRO);
      for (let f = f0; f <= f1; f++)
        for (let c = c0; c <= c1; c++) (this.indiceDeRios[f * this.columnas + c] ??= []).push(k);
    }
  }

  get cuantas(): number {
    return this.lagunas.length;
  }

  /**
   * La cota del agua en la que cae el punto, o `null`: la de su laguna, o la
   * del río con cuesta en ese punto, que es la de su lámina dibujada.
   */
  cotaEn(x: number, z: number): number | null {
    const c = Math.floor((x - this.x0) / CUADRO);
    const f = Math.floor((z - this.z0) / CUADRO);
    if (c < 0 || f < 0 || c >= this.columnas || f >= this.filas) return null;
    const aqui = this.indice[f * this.columnas + c];
    if (aqui)
      for (const k of aqui) {
        const i = k * 4;
        if (x < this.cajas[i]! || z < this.cajas[i + 1]! || x > this.cajas[i + 2]! || z > this.cajas[i + 3]!) continue;
        const l = this.lagunas[k]!;
        if (!dentroDelAnillo(l.exterior, x, z)) continue;
        if (l.islas.some((isla) => dentroDelAnillo(isla, x, z))) continue;
        return l.cota;
      }
    const rios = this.indiceDeRios[f * this.columnas + c];
    if (rios) {
      const t = this.triangulos;
      for (const k of rios) {
        const i = k * 9;
        // Las coordenadas baricéntricas del punto en el triángulo: dentro si
        // las tres son positivas, y con ellas, la altura del dibujo.
        const ax = t[i]!;
        const az = t[i + 2]!;
        const e1x = t[i + 3]! - ax;
        const e1z = t[i + 5]! - az;
        const e2x = t[i + 6]! - ax;
        const e2z = t[i + 8]! - az;
        const det = e1x * e2z - e2x * e1z;
        if (det === 0) continue;
        const px = x - ax;
        const pz = z - az;
        const u = (px * e2z - e2x * pz) / det;
        const v = (e1x * pz - px * e1z) / det;
        if (u < 0 || v < 0 || u + v > 1) continue;
        return t[i + 1]! + u * (t[i + 4]! - t[i + 1]!) + v * (t[i + 7]! - t[i + 1]!);
      }
    }
    return null;
  }
}

/**
 * **Todas las láminas en una sola malla**, cada una a su cota: son decenas
 * y cada malla aparte sería una llamada de dibujo más por fotograma.
 */
export function laminaDeLasLagunas(lagunas: readonly Laguna[]): BufferGeometry {
  const posiciones = lagunas.flatMap(triangulosDe);
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(Float32Array.from(posiciones), 3));
  // Hacia arriba también en los ríos: bajan unos pocos metros por cada cien,
  // y la luz de una cuesta así no se distingue de la de un llano.
  const normales = new Float32Array(posiciones.length);
  for (let i = 1; i < normales.length; i += 3) normales[i] = 1;
  geo.setAttribute("normal", new BufferAttribute(normales, 3));
  geo.computeBoundingSphere();
  return geo;
}

/**
 * La malla de las lagunas, con un material provisional hasta que llegue el
 * del cielo. Se llama `lago:…` para que `ponerMaterialDelAgua` le ponga el
 * mismo agua que a los lagos, sin orillas: la suya es su contorno.
 */
export function crearLagunas(lagunas: readonly Laguna[], color: number): Mesh {
  const malla = new Mesh(
    laminaDeLasLagunas(lagunas),
    new MeshLambertMaterial({ color, transparent: true, opacity: 0.86 }),
  );
  malla.name = "lago:lagunas";
  // En el turno del agua de casa, como los lagos: ver `crearLago`.
  malla.renderOrder = -0.5;
  malla.matrixAutoUpdate = false;
  malla.updateMatrix();
  return malla;
}

// ── Lo que hay, y cómo se carga ───────────────────────────────────────────

const RUTAS = import.meta.glob("../../data/terrain/lagunas/*.json", {
  query: "?url",
  import: "default",
  eager: true,
}) as Record<string, string>;

/**
 * Las lagunas de un escenario, o ninguna si no tiene o si falla: sin
 * lagunas se vuela como antes, con la foto.
 */
export async function cargarLagunas(
  id: string,
  pedir: (url: string) => Promise<Response | undefined> = (url) => fetch(url),
): Promise<Laguna[]> {
  const url = Object.entries(RUTAS).find(([k]) => k.endsWith(`/${id}.json`))?.[1];
  if (!url) return [];
  try {
    const res = await pedir(url);
    if (!res?.ok) return [];
    const todo = (await res.json()) as { lagunas?: Laguna[] };
    return todo.lagunas ?? [];
  } catch {
    return [];
  }
}

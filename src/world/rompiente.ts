/**
 * **La rompiente**: la raya blanca donde el mar rompe contra la costa.
 *
 * Desde el aire es lo primero que dibuja una isla, antes que el color de la
 * tierra: cualquier costa de verdad acaba en espuma, y una que acaba en el
 * agua a secas se lee como recortada y pegada encima. La isla inventada no
 * lleva fotografía que la traiga, así que se pinta.
 *
 * Una cinta sobre la lámina de agua, siguiendo la línea donde el relieve
 * cruza el nivel del mar —la misma que se ve, porque el agua tapa lo de
 * debajo—, blanca y opaca contra la orilla y que se deshace mar adentro. Más
 * ancha y más blanca en la costa de barlovento, que es la que se come el
 * alisio con su mar de fondo, y fina y a trozos en la de sotavento, que está
 * en calma. Nunca igual a lo largo: una raya de grosor constante alrededor de
 * la isla sería un contorno de dibujo animado, no espuma.
 *
 * Cuesta una malla, sin textura, de unos pocos miles de triángulos.
 */

import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
} from "three";
import type { ValueNoise2D } from "./noise";
import { UNA_PASADA } from "./una-pasada";

export interface DatosDeLaRompiente {
  readonly heights: Float32Array;
  readonly resolution: number;
  readonly step: number;
  readonly half: number;
  /** Cota de la lámina de agua, m. */
  readonly nivel: number;
  /**
   * De qué lado del viento cae un punto: uno a barlovento, menos uno a
   * sotavento. Ver `ladoDelViento` en `isla-inventada.ts`.
   */
  readonly viento: (x: number, z: number) => number;
  /** Para que la espuma vaya a trozos. */
  readonly ruido: ValueNoise2D;
}

/** Ancho de la espuma, m: en calma y con el alisio de cara. */
const ANCHO_EN_CALMA = 9;
const ANCHO_A_BARLOVENTO = 26;

export function crearRompiente(d: DatosDeLaRompiente): Mesh {
  const { heights, resolution, step, half, nivel } = d;
  const altura = (fila: number, col: number): number =>
    heights[fila * resolution + col] ?? 0;

  /*
   * Los puntos de la orilla, uno por arista de la malla que cruce el nivel
   * del mar —la marcha de cuadrados de siempre—. Se guardan por arista para
   * que los dos cuadros que la comparten usen el mismo, y la cinta salga
   * seguida y sin solapes que se pintarían el doble de blancos.
   */
  const porArista = new Map<number, number>();
  const xs: number[] = [];
  const zs: number[] = [];
  const nx: number[] = [];
  const nz: number[] = [];
  const punto = (f0: number, c0: number, f1: number, c1: number, vertical: boolean): number => {
    const id = (f0 * resolution + c0) * 2 + (vertical ? 1 : 0);
    const hay = porArista.get(id);
    if (hay !== undefined) return hay;
    const h0 = altura(f0, c0);
    const h1 = altura(f1, c1);
    const t = (nivel - h0) / (h1 - h0);
    xs.push(-half + (c0 + (c1 - c0) * t) * step);
    zs.push(-half + (f0 + (f1 - f0) * t) * step);
    nx.push(0);
    nz.push(0);
    porArista.set(id, xs.length - 1);
    return xs.length - 1;
  };

  const tramos: number[] = [];
  for (let fila = 0; fila < resolution - 1; fila++) {
    for (let col = 0; col < resolution - 1; col++) {
      const a = altura(fila, col) > nivel;
      const b = altura(fila, col + 1) > nivel;
      const c = altura(fila + 1, col) > nivel;
      const e = altura(fila + 1, col + 1) > nivel;
      if (a === b && b === c && c === e) continue;
      const cortes: number[] = [];
      if (a !== b) cortes.push(punto(fila, col, fila, col + 1, false));
      if (b !== e) cortes.push(punto(fila, col + 1, fila + 1, col + 1, true));
      if (e !== c) cortes.push(punto(fila + 1, col, fila + 1, col + 1, false));
      if (c !== a) cortes.push(punto(fila, col, fila + 1, col, true));
      // Dos cortes, un tramo; cuatro —un cuadro en silla—, dos tramos.
      for (let i = 0; i + 1 < cortes.length; i += 2) tramos.push(cortes[i]!, cortes[i + 1]!);
    }
  }

  /*
   * Hacia dónde queda el mar en cada punto: la normal de cada tramo, sumada en
   * sus dos puntas y vuelta hacia el lado más bajo. Sumada, la cinta dobla en
   * las esquinas en vez de abrirse en abanico.
   */
  const cota = (x: number, z: number): number => {
    const col = Math.min(resolution - 1, Math.max(0, Math.round((x + half) / step)));
    const fila = Math.min(resolution - 1, Math.max(0, Math.round((z + half) / step)));
    return altura(fila, col);
  };
  for (let i = 0; i < tramos.length; i += 2) {
    const p = tramos[i]!;
    const q = tramos[i + 1]!;
    let ux = -(zs[q]! - zs[p]!);
    let uz = xs[q]! - xs[p]!;
    const largo = Math.hypot(ux, uz) || 1;
    ux /= largo;
    uz /= largo;
    const mx = (xs[p]! + xs[q]!) / 2;
    const mz = (zs[p]! + zs[q]!) / 2;
    if (cota(mx + ux * step, mz + uz * step) > cota(mx - ux * step, mz - uz * step)) {
      ux = -ux;
      uz = -uz;
    }
    for (const k of [p, q]) {
      nx[k] = nx[k]! + ux;
      nz[k] = nz[k]! + uz;
    }
  }

  // Cada punto da dos vértices: el de la orilla y el de mar adentro.
  const n = xs.length;
  const posiciones = new Float32Array(n * 2 * 3);
  const colores = new Float32Array(n * 2 * 4);
  const y = nivel + 0.2;
  for (let k = 0; k < n; k++) {
    const l = Math.hypot(nx[k]!, nz[k]!) || 1;
    const x = xs[k]!;
    const z = zs[k]!;
    const expuesto = Math.max(0, d.viento(x, z)) ** 0.8;
    const trozos = d.ruido.fbm(x / 340 + 61.7, z / 340 - 23.1, 3);
    const ancho =
      (ANCHO_EN_CALMA + (ANCHO_A_BARLOVENTO - ANCHO_EN_CALMA) * expuesto) *
      (0.6 + trozos * 0.8);
    const blanco = Math.min(
      0.9,
      (0.35 + 0.5 * expuesto) * Math.max(0, Math.min(1, (trozos - 0.28) * 2.6)),
    );
    posiciones.set([x, y, z], k * 6);
    posiciones.set([x + (nx[k]! / l) * ancho, y, z + (nz[k]! / l) * ancho], k * 6 + 3);
    colores.set([1, 1, 1, blanco, 1, 1, 1, 0], k * 8);
  }
  const indices = new Uint32Array((tramos.length / 2) * 6);
  for (let i = 0, j = 0; i < tramos.length; i += 2, j += 6) {
    const p = tramos[i]! * 2;
    const q = tramos[i + 1]! * 2;
    indices.set([p, q, p + 1, q, q + 1, p + 1], j);
  }

  const geometria = new BufferGeometry();
  geometria.setAttribute("position", new BufferAttribute(posiciones, 3));
  geometria.setAttribute("color", new BufferAttribute(colores, 4));
  geometria.setIndex(new BufferAttribute(indices, 1));
  geometria.computeBoundingSphere();
  const malla = new Mesh(
    geometria,
    new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      // Las dos caras, que así no importa hacia dónde gira cada tramo; y en
      // una pasada, que transparente y de doble cara three la pinta en dos y
      // recompila el material dos veces por cuadro. Ver `una-pasada.ts`.
      side: DoubleSide,
      ...UNA_PASADA,
      // Encima del agua aunque el fondo de profundidad no distinga veinte
      // centímetros, que a unos kilómetros ya no los distingue.
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -8,
    }),
  );
  malla.name = "rompiente";
  // Después del agua, que va en −0,5: si no, la lámina la taparía.
  malla.renderOrder = -0.4;
  malla.matrixAutoUpdate = false;
  return malla;
}

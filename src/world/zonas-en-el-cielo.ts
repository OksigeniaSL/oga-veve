/**
 * **Las zonas prohibidas, restringidas y peligrosas, en el cielo** (H222).
 *
 * En la carta y en la pantalla de navegación una zona es un borde con su
 * rayado por dentro. Por la ventana no hay nada que la marque, y quien no lee
 * no tiene cómo saber que el Teide no se sobrevuela. Así que el mismo símbolo
 * se levanta en el aire: **una cortina rayada sobre el borde**, desde el límite
 * de abajo, que se enciende al acercarse y se apaga al alejarse.
 *
 * ## Discreta, y gratis lejos
 *
 * - La cortina solo existe a menos de `SE_VE_DESDE` millas de su borde. Más
 *   lejos, la malla no se dibuja: ni una llamada de dibujo.
 * - Se enciende poco a poco y sin pasar de `TINTA_MAXIMA`: se ve a través,
 *   como el rayado de la carta, que deja leer el relieve de debajo.
 * - No escribe profundidad: no tapa nubes, aviones ni pistas de detrás.
 * - **Sube hasta un poco por encima del avión y se apaga ahí**, o hasta su
 *   techo si el avión va más alto. El parque del Teide llega al FL220: una
 *   pared rayada de siete kilómetros tapaba medio cielo, medido en la primera
 *   foto. Lo que hace falta ver es que la zona está a la altura a la que se
 *   vuela, no dónde acaba.
 *
 * Una malla por zona, de cuatro a cuarenta y ocho lados, de un metro de alto:
 * cada paso se coloca en su suelo y se estira hasta donde toca, y el rayado se
 * repite por metros para que siga a cuarenta y cinco grados.
 */

import { UNA_PASADA } from "./una-pasada";
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from "three";

/** Una zona en el mundo: su contorno y sus dos límites, en metros sobre el mar. */
export interface ZonaEnElMundo {
  readonly puntos: readonly { readonly x: number; readonly z: number }[];
  readonly abajo: number;
  readonly arriba: number;
}

const MILLA = 1852;
/** Desde cuántas millas del borde empieza a verse la cortina. */
export const SE_VE_DESDE = 4;
/** A cuántas se ve del todo. */
const DEL_TODO_A = 1.5;
/** Lo más opaca que llega a estar: se ve a través, como el rayado de la carta. */
export const TINTA_MAXIMA = 0.42;
/** Cuánto sube la cortina por encima del avión antes de apagarse, m. */
export const POR_ENCIMA = 1200;
/** Lo menos que mide la cortina, m: una zona que empieza justo encima se ve igual. */
const LO_MENOS = 300;
/** Cada cuántos metros se repite el rayado, a lo largo y a lo alto. */
const PASO_DEL_RAYADO = 240;
/** Desde qué parte de la altura empieza a apagarse hacia arriba. */
const SE_APAGA_DESDE = 0.6;

/** El azul de los datos aeronáuticos de la carta, el de ENAIRE. Ver `carta/estilo.ts`. */
const TINTA = "#2e537a";

let lienzo: HTMLCanvasElement | null | undefined;

/**
 * El lienzo del rayado: rayas a cuarenta y cinco grados sobre transparente,
 * que casan por los cuatro lados para repetirse a lo largo y a lo alto.
 */
function lienzoDelRayado(): HTMLCanvasElement | null {
  if (lienzo !== undefined) return lienzo;
  lienzo = null;
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const g = c.getContext("2d");
  if (!g) return null;
  g.strokeStyle = TINTA;
  g.lineWidth = 10;
  for (let k = -2; k <= 2; k++) {
    g.beginPath();
    g.moveTo(k * 32 - 8, 72);
    g.lineTo(k * 32 + 72, -8);
    g.stroke();
  }
  lienzo = c;
  return c;
}

/** Una textura por zona sobre el mismo lienzo: cada una repite a su alto. En sRGB: es color. */
function texturaDelRayado(): Texture | null {
  const c = lienzoDelRayado();
  if (!c) return null;
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  return t;
}

/**
 * La cortina de una zona, de un metro de alto: un cuadrilátero por lado, en
 * dos franjas, la de abajo entera y la de arriba apagándose.
 */
function cortina(z: ZonaEnElMundo): BufferGeometry {
  const n = z.puntos.length;
  const filas = [0, SE_APAGA_DESDE, 1];
  const alfa = [1, 1, 0];
  const pos: number[] = [];
  const uv: number[] = [];
  const color: number[] = [];
  const idx: number[] = [];
  let u = 0;
  for (let i = 0; i < n; i++) {
    const a = z.puntos[i]!;
    const b = z.puntos[(i + 1) % n]!;
    const largo = Math.hypot(b.x - a.x, b.z - a.z) / PASO_DEL_RAYADO;
    const o = pos.length / 3;
    for (let f = 0; f < filas.length; f++) {
      const y = filas[f]!;
      pos.push(a.x, y, a.z, b.x, y, b.z);
      uv.push(u, y, u + largo, y);
      color.push(1, 1, 1, alfa[f]!, 1, 1, 1, alfa[f]!);
    }
    for (let f = 0; f < filas.length - 1; f++) {
      const p = o + f * 2;
      idx.push(p, p + 1, p + 3, p, p + 3, p + 2);
    }
    u += largo;
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geo.setAttribute("color", new BufferAttribute(new Float32Array(color), 4));
  geo.setIndex(idx);
  return geo;
}

/**
 * Millas del punto a la raya del contorno, en planta, se esté dentro o fuera:
 * lo que se ve es la cortina, y la cortina está en la raya.
 */
export function millasAlContorno(p: { x: number; z: number }, puntos: ZonaEnElMundo["puntos"]): number {
  let mejor = Infinity;
  for (let i = 0, j = puntos.length - 1; i < puntos.length; j = i++) {
    const a = puntos[i]!;
    const b = puntos[j]!;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2)) : 0;
    mejor = Math.min(mejor, Math.hypot(a.x + t * dx - p.x, a.z + t * dz - p.z));
  }
  return mejor / MILLA;
}

/**
 * **Lo encendida que va la cortina**, de cero a `TINTA_MAXIMA`, por las millas
 * a su raya. Vale igual desde dentro: se ve el borde por donde se sale.
 */
export function tintaDeLaCortina(millasAlBorde: number): number {
  if (millasAlBorde >= SE_VE_DESDE) return 0;
  const t = Math.min(1, (SE_VE_DESDE - millasAlBorde) / (SE_VE_DESDE - DEL_TODO_A));
  return TINTA_MAXIMA * t;
}

/**
 * **Hasta dónde sube la cortina**, en metros sobre el mar: un poco por encima
 * del avión, sin pasar del techo de la zona, y nunca menos de `LO_MENOS` sobre
 * su suelo. Ver la cabecera.
 */
export function techoDeLaCortina(z: ZonaEnElMundo, altitud: number): { suelo: number; techo: number } {
  const suelo = Math.max(0, z.abajo);
  const techo = Math.min(z.arriba, Math.max(suelo + LO_MENOS, altitud + POR_ENCIMA));
  return { suelo, techo: Math.max(techo, suelo + 1) };
}

export class ZonasEnElCielo {
  readonly grupo = new Group();
  private readonly mallas: {
    zona: ZonaEnElMundo;
    malla: Mesh;
    material: MeshBasicMaterial;
    textura: Texture | null;
  }[] = [];

  constructor(zonas: readonly ZonaEnElMundo[]) {
    this.grupo.name = "zonas-en-el-cielo";
    for (const zona of zonas) {
      if (zona.puntos.length < 3) continue;
      const textura = texturaDelRayado();
      const material = new MeshBasicMaterial({
        map: textura,
        color: textura ? 0xffffff : TINTA,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: DoubleSide,
        ...UNA_PASADA,
      });
      const malla = new Mesh(cortina(zona), material);
      malla.visible = false;
      // La caja de la malla de un metro no vale estirada: sin recorte por vista.
      malla.frustumCulled = false;
      malla.renderOrder = 2;
      this.grupo.add(malla);
      this.mallas.push({ zona, malla, material, textura });
    }
  }

  /**
   * Cada paso: lo encendida que va cada cortina por lo lejos que está su borde
   * del avión, en planta, y hasta dónde sube por su altura. Las apagadas no
   * se tocan más.
   */
  paso(x: number, altitud: number, z: number): void {
    for (const m of this.mallas) {
      const tinta = tintaDeLaCortina(millasAlContorno({ x, z }, m.zona.puntos));
      const se = tinta > 0.005;
      m.malla.visible = se;
      if (!se) continue;
      m.material.opacity = tinta;
      const { suelo, techo } = techoDeLaCortina(m.zona, altitud);
      m.malla.position.y = suelo;
      m.malla.scale.y = techo - suelo;
      m.textura?.repeat.set(1, (techo - suelo) / PASO_DEL_RAYADO);
    }
  }

  liberar(): void {
    for (const m of this.mallas) {
      m.malla.geometry.dispose();
      m.material.dispose();
      m.textura?.dispose();
    }
    this.mallas.length = 0;
    this.grupo.clear();
  }
}

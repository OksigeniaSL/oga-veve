/**
 * **Las zonas prohibidas, restringidas y peligrosas, en el cielo** (H222).
 *
 * En la carta y en la pantalla de navegación una zona es un borde con su
 * rayado por dentro. Por la ventana no hay nada que la marque, y quien no lee
 * no tiene cómo saber que el Teide no se sobrevuela. Así que el mismo símbolo
 * se levanta en el aire: **una cortina rayada sobre el borde**, del límite de
 * abajo al de arriba, que se enciende al acercarse y se apaga al alejarse.
 *
 * ## Discreta, y gratis lejos
 *
 * - La cortina solo existe a menos de `SE_VE_DESDE` millas de su borde. Más
 *   lejos, la malla no se dibuja: ni una llamada de dibujo.
 * - Se enciende poco a poco y sin pasar de `TINTA_MAXIMA`: se ve a través,
 *   como el rayado de la carta, que deja leer el relieve de debajo.
 * - No escribe profundidad: no tapa nubes, aviones ni pistas de detrás.
 * - Se apaga hacia arriba, que es donde la cortina mide kilómetros y no hace
 *   falta verla entera para saber que está ahí.
 *
 * Una malla por zona, de cuatro a cuarenta y ocho lados, y un lienzo de
 * rayado compartido por todas.
 */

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
/**
 * El techo de la cortina, m: un «UNL» o un FL340 no se levantan hasta donde
 * dicen, que no se ve desde ningún avión del juego y costaría píxeles.
 */
const TECHO = 12000;
/** Cada cuántos metros se repite el rayado a lo largo del borde. */
const PASO_DEL_RAYADO = 240;

/** El azul de los datos aeronáuticos de la carta, el de ENAIRE. Ver `carta/estilo.ts`. */
const TINTA = "#2e537a";

let rayado: CanvasTexture | null = null;

/**
 * El lienzo del rayado: rayas oblicuas sobre transparente, con la raya del
 * borde abajo, y apagándose hacia arriba. En sRGB: es color.
 */
function texturaDelRayado(): CanvasTexture | null {
  if (rayado) return rayado;
  if (typeof document === "undefined") return null;
  const lienzo = document.createElement("canvas");
  lienzo.width = 64;
  lienzo.height = 256;
  const g = lienzo.getContext("2d");
  if (!g) return null;
  g.strokeStyle = TINTA;
  g.lineWidth = 9;
  for (let x = -256; x < 64 + 256; x += 32) {
    g.beginPath();
    g.moveTo(x, 256);
    g.lineTo(x + 256, 0);
    g.stroke();
  }
  // La raya del borde, abajo, como el contorno de la carta.
  g.fillStyle = TINTA;
  g.fillRect(0, 244, 64, 12);
  // Y se apaga hacia arriba.
  g.globalCompositeOperation = "destination-in";
  const fundido = g.createLinearGradient(0, 0, 0, 256);
  fundido.addColorStop(0, "rgba(0,0,0,0)");
  fundido.addColorStop(0.55, "rgba(0,0,0,0.75)");
  fundido.addColorStop(1, "rgba(0,0,0,1)");
  g.fillStyle = fundido;
  g.fillRect(0, 0, 64, 256);
  rayado = new CanvasTexture(lienzo);
  rayado.colorSpace = SRGBColorSpace;
  rayado.wrapS = RepeatWrapping;
  return rayado;
}

/** La cortina de una zona: un cuadrilátero por lado, del límite de abajo al de arriba. */
function cortina(z: ZonaEnElMundo): BufferGeometry {
  const n = z.puntos.length;
  const pos = new Float32Array(n * 4 * 3);
  const uv = new Float32Array(n * 4 * 2);
  const idx: number[] = [];
  const abajo = Math.max(0, z.abajo);
  const arriba = Math.min(TECHO, z.arriba);
  let u = 0;
  for (let i = 0; i < n; i++) {
    const a = z.puntos[i]!;
    const b = z.puntos[(i + 1) % n]!;
    const largo = Math.hypot(b.x - a.x, b.z - a.z) / PASO_DEL_RAYADO;
    const o = i * 4;
    pos.set([a.x, abajo, a.z, b.x, abajo, b.z, b.x, arriba, b.z, a.x, arriba, a.z], o * 3);
    uv.set([u, 0, u + largo, 0, u + largo, 1, u, 1], o * 2);
    u += largo;
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setAttribute("uv", new BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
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

export class ZonasEnElCielo {
  readonly grupo = new Group();
  private readonly mallas: { zona: ZonaEnElMundo; malla: Mesh; material: MeshBasicMaterial }[] = [];

  constructor(zonas: readonly ZonaEnElMundo[]) {
    this.grupo.name = "zonas-en-el-cielo";
    const textura = texturaDelRayado();
    for (const zona of zonas) {
      if (zona.puntos.length < 3) continue;
      const material = new MeshBasicMaterial({
        map: textura,
        color: textura ? 0xffffff : TINTA,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: DoubleSide,
      });
      const malla = new Mesh(cortina(zona), material);
      malla.visible = false;
      malla.frustumCulled = true;
      malla.renderOrder = 2;
      this.grupo.add(malla);
      this.mallas.push({ zona, malla, material });
    }
  }

  /**
   * Cada paso: lo encendida que va cada cortina por lo lejos que está su borde
   * del avión, en planta. Con dos millas de bisagra no hace falta mirar la
   * altura: quien pasa muy por encima del techo ve la cortina por debajo, que
   * es justo dónde está.
   */
  paso(x: number, z: number): void {
    for (const m of this.mallas) {
      const tinta = tintaDeLaCortina(millasAlContorno({ x, z }, m.zona.puntos));
      m.malla.visible = tinta > 0.005;
      m.material.opacity = tinta;
    }
  }

  liberar(): void {
    for (const m of this.mallas) {
      m.malla.geometry.dispose();
      m.material.dispose();
    }
    this.mallas.length = 0;
    this.grupo.clear();
  }
}

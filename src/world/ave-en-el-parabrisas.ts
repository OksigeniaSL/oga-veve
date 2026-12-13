/**
 * **La marca de un ave en el parabrisas**, vista desde la cabina: el ejercicio
 * «Un ave contra el parabrisas» (#90, ADR 0014, enmienda H227).
 *
 * Lo que queda de verdad en el cristal de un avión de transporte cuando un ave
 * lo golpea y el parabrisas aguanta, que es para lo que está hecho: una mancha
 * de lo que era el ave, que el aire empuja hacia arriba y hacia fuera como
 * empuja el agua (ver `gotas-en-el-parabrisas.ts`), y, si el golpe fue fuerte,
 * la capa de fuera rajada en estrella desde el punto del golpe. La de fuera no
 * es la que aguanta la cabina: eso lo hacen las de dentro, y por eso se sigue
 * volando. Sin sangre y sin rojo: la mancha es gris y parda, como el polvo de
 * un insecto en el cristal de un coche, y la grieta, blanca y fina.
 *
 * ## Dónde se pinta
 *
 * Como las gotas, en un plano a metro y medio de los ojos, más allá del
 * cristal y de los montantes, que la tapan con la profundidad de siempre. Pero
 * **atada al avión y no a la cabeza**: las gotas pueden ir pegadas a la
 * cámara porque corren y se renuevan; una grieta se queda donde está, y si
 * quien vuela mira a un lado, la grieta no se va con la mirada. En el cristal
 * de quien vuela, a la derecha del morro: tapa un trozo, y por la izquierda se
 * sigue viendo la pista y el horizonte, que es lo que pide la norma (14 CFR
 * 25.775 (e): perdida la vista por un panel, queda otro desde el que se
 * vuela).
 *
 * Una sola llamada de dibujo, un cuadrado con un lienzo que se pinta una vez.
 */

import { UNA_PASADA } from "./una-pasada";
import {
  CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";

/** A cuánto de los ojos se pinta, m: más allá del cristal, como las gotas. */
export const PLANO = 1.5;

/**
 * **Dónde queda el golpe**, m en el plano, desde la línea de los ojos hacia
 * delante: `x` a la derecha y `y` hacia arriba. Unos once grados a la derecha
 * del morro y tres por debajo: dentro del cristal de quien vuela, que llega
 * hasta el montante de en medio, a unos treinta grados; por encima de la
 * visera; y fuera de lo de delante, que es por donde se ve la pista en la
 * final, unos cinco grados por debajo del morro. En la primera foto iba a
 * cuatro grados por encima, y como la cabina mira un poco hacia abajo, en la
 * tablet y en el teléfono quedaba arriba del todo, entre los botones.
 */
export const GOLPE = { x: 0.29, y: -0.08 } as const;

/**
 * **Lo que mide la marca**, de lado, m en el plano: unos veinte grados de la
 * vista. En el cristal de verdad, a sesenta centímetros de los ojos, son unos
 * veinte centímetros: lo que deja un ave de un kilo y poco, que es la del
 * ensayo (25.775 (b): cuatro libras).
 */
export const LADO = 0.54;

/** Un trazo de la grieta: de dónde a dónde, en el lienzo de uno por uno, con el golpe en el centro. */
export interface Trazo {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

/**
 * **La grieta en estrella**: rayas que salen del golpe, de un tercio a casi
 * medio lado, y dos o tres arcos de corro alrededor, que es como se raja un
 * cristal laminado por fuera. En coordenadas de -0,5 a 0,5, con el golpe en el
 * cero y `y` hacia arriba. Con el mismo azar, la misma grieta.
 */
export function grietaEnEstrella(azar: () => number): { readonly rayos: Trazo[]; readonly arcos: Trazo[] } {
  const rayos: Trazo[] = [];
  const n = 9 + Math.floor(azar() * 4);
  for (let i = 0; i < n; i++) {
    const a = ((i + azar() * 0.6) / n) * 2 * Math.PI;
    const largo = 0.18 + azar() * 0.27;
    // Quebrada en dos tramos, que una raja de verdad no es recta.
    const codo = 0.35 + azar() * 0.3;
    const torcido = a + (azar() - 0.5) * 0.35;
    const xm = Math.cos(a) * largo * codo;
    const ym = Math.sin(a) * largo * codo;
    rayos.push({ x0: 0, y0: 0, x1: xm, y1: ym });
    rayos.push({
      x0: xm,
      y0: ym,
      x1: xm + Math.cos(torcido) * largo * (1 - codo),
      y1: ym + Math.sin(torcido) * largo * (1 - codo),
    });
  }
  // Los arcos: tramos cortos entre rayos vecinos, a dos distancias.
  const arcos: Trazo[] = [];
  for (const r of [0.07, 0.15]) {
    for (let i = 0; i < n; i++) {
      if (azar() < 0.35) continue;
      const a0 = (i / n) * 2 * Math.PI;
      const a1 = ((i + 1) / n) * 2 * Math.PI;
      const rr = r * (0.85 + azar() * 0.3);
      arcos.push({
        x0: Math.cos(a0) * rr,
        y0: Math.sin(a0) * rr,
        x1: Math.cos(a1) * rr,
        y1: Math.sin(a1) * rr,
      });
    }
  }
  return { rayos, arcos };
}

/**
 * **Las rayas de la mancha**: lo que el aire se lleva del golpe, hacia arriba
 * y abriéndose hacia fuera, como las gotas corriendo. Cada una, de dónde sale
 * y hasta dónde llega, en el mismo lienzo que la grieta.
 */
export function rayasDeLaMancha(azar: () => number): Trazo[] {
  const rayas: Trazo[] = [];
  for (let i = 0; i < 7; i++) {
    const x0 = (azar() - 0.5) * 0.12;
    const y0 = (azar() - 0.5) * 0.08;
    const sube = 0.16 + azar() * 0.22;
    // Hacia fuera: el lado del cristal en que está el golpe es la derecha.
    const abre = 0.02 + azar() * 0.1;
    rayas.push({ x0, y0, x1: x0 + abre + x0 * 0.8, y1: y0 + sube });
  }
  return rayas;
}

export interface AveEnElParabrisas {
  readonly grupo: Group;
  /** Que se vea, desde ahora: el golpe. */
  poner(): void;
  /** Que no: un vuelo nuevo, con el cristal cambiado. */
  quitar(): void;
  /** Si está en el cristal. Para el banco y las pruebas. */
  readonly puesta: boolean;
  /**
   * Un paso: los ojos y el giro del avión. Desde fuera no hay cristal
   * delante, y no se ve.
   */
  paso(
    ojos: { readonly x: number; readonly y: number; readonly z: number },
    giroDelAvion: { readonly x: number; readonly y: number; readonly z: number; readonly w: number },
    desdeDentro: boolean,
  ): void;
  dispose(): void;
}

/** El lado del lienzo, px: a la mitad de una pantalla de tablet ya no se ve el pixel. */
const LIENZO = 512;

/**
 * Pinta la mancha y la grieta en un lienzo nuevo. En color, así que con
 * `SRGBColorSpace`: sin él three.js lo toma por lineal y el gris sale lavado
 * (ver la memoria de los lienzos y `aerodrome.ts`).
 */
function pintar(azar: () => number): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const lienzo = document.createElement("canvas");
  lienzo.width = LIENZO;
  lienzo.height = LIENZO;
  const c = lienzo.getContext("2d");
  if (!c) return null;
  const aPx = (v: number): number => (v + 0.5) * LIENZO;
  // `y` hacia arriba en las cuentas, hacia abajo en el lienzo.
  const aPy = (v: number): number => (0.5 - v) * LIENZO;

  // La mancha: un borrón gris pardo, más denso en el golpe, y sus rayas hacia arriba.
  const borron = c.createRadialGradient(aPx(0), aPy(0), 0, aPx(0), aPy(0), LIENZO * 0.17);
  borron.addColorStop(0, "rgba(92, 86, 76, 0.88)");
  borron.addColorStop(0.5, "rgba(108, 102, 90, 0.6)");
  borron.addColorStop(1, "rgba(130, 124, 112, 0)");
  c.fillStyle = borron;
  c.fillRect(0, 0, LIENZO, LIENZO);
  c.lineCap = "round";
  for (const r of rayasDeLaMancha(azar)) {
    const g = c.createLinearGradient(aPx(r.x0), aPy(r.y0), aPx(r.x1), aPy(r.y1));
    g.addColorStop(0, "rgba(96, 90, 80, 0.75)");
    g.addColorStop(1, "rgba(130, 124, 112, 0)");
    c.strokeStyle = g;
    c.lineWidth = 12 + azar() * 14;
    c.beginPath();
    c.moveTo(aPx(r.x0), aPy(r.y0));
    c.lineTo(aPx(r.x1), aPy(r.y1));
    c.stroke();
  }

  // La grieta: cada raya dos veces, una sombra oscura debajo y la raja clara
  // encima, que en el cielo blanco una raya blanca sola no se ve.
  const { rayos, arcos } = grietaEnEstrella(azar);
  const trazar = (trazos: readonly Trazo[], color: string, ancho: number, dx: number): void => {
    c.strokeStyle = color;
    c.lineWidth = ancho;
    c.beginPath();
    for (const t of trazos) {
      c.moveTo(aPx(t.x0) + dx, aPy(t.y0) + dx);
      c.lineTo(aPx(t.x1) + dx, aPy(t.y1) + dx);
    }
    c.stroke();
  };
  trazar(rayos, "rgba(40, 44, 50, 0.7)", 3.6, 1.4);
  trazar(arcos, "rgba(40, 44, 50, 0.6)", 3, 1.4);
  trazar(rayos, "rgba(238, 242, 246, 0.92)", 1.8, 0);
  trazar(arcos, "rgba(238, 242, 246, 0.8)", 1.4, 0);
  // Y el golpe, donde la capa se ha astillado: un corro blanquecino.
  const astillado = c.createRadialGradient(aPx(0), aPy(0), 0, aPx(0), aPy(0), LIENZO * 0.03);
  astillado.addColorStop(0, "rgba(228, 232, 236, 0.75)");
  astillado.addColorStop(1, "rgba(228, 232, 236, 0)");
  c.fillStyle = astillado;
  c.fillRect(0, 0, LIENZO, LIENZO);

  const textura = new CanvasTexture(lienzo);
  textura.colorSpace = SRGBColorSpace;
  return textura;
}

export function crearAveEnElParabrisas(azar: () => number = Math.random): AveEnElParabrisas {
  const grupo = new Group();
  grupo.name = "ave-en-el-parabrisas";
  grupo.visible = false;
  const geo = new PlaneGeometry(LADO, LADO);
  const material = new MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    // Con la profundidad, que es lo que deja la visera y los montantes por delante.
    depthTest: true,
    side: DoubleSide,
    ...UNA_PASADA,
    toneMapped: false,
  });
  const malla = new Mesh(geo, material);
  malla.position.set(GOLPE.x, GOLPE.y, -PLANO);
  malla.frustumCulled = false;
  // Con lo último de lo transparente, como las gotas: está pegada al cristal.
  malla.renderOrder = 10;
  grupo.add(malla);
  let puesta = false;
  let textura: CanvasTexture | null = null;

  return {
    grupo,
    get puesta() {
      return puesta;
    },
    poner() {
      if (puesta) return;
      puesta = true;
      // Una grieta nueva cada vez: no hay dos golpes iguales.
      textura?.dispose();
      textura = pintar(azar);
      material.map = textura;
      material.needsUpdate = true;
    },
    quitar() {
      puesta = false;
      grupo.visible = false;
    },
    paso(ojos, giro, desdeDentro) {
      grupo.visible = puesta && desdeDentro && textura !== null;
      if (!grupo.visible) return;
      grupo.position.set(ojos.x, ojos.y, ojos.z);
      grupo.quaternion.set(giro.x, giro.y, giro.z, giro.w);
    },
    dispose() {
      geo.dispose();
      material.dispose();
      textura?.dispose();
    },
  };
}

/**
 * **Un banco de niebla sobre un campo**: el que cierra el destino de «La
 * niebla» (#29).
 *
 * La capa de nubes del juego es una sola y cubre el mundo entero a la altura
 * del parte de casa —ver `techoSobre` en `game.ts`—, así que no sabe tapar un
 * campo y dejar otro despejado. Y eso es justo lo que hace la niebla de
 * radiación: el aire húmedo se enfría de noche junto al suelo, se condensa en
 * lo bajo y en los valles de los ríos, y amanece una manta blanca de cien o
 * doscientos metros de alto encima de una pista, con sol a cien kilómetros. Se
 * ve desde arriba como lo que es: el suelo tapado, la pista debajo, y los
 * cerros asomando.
 *
 * Así que esto es la manta, y nada más: unas láminas apiladas del ancho del
 * banco, con el borde deshilachado, que desde arriba suman un blanco que no
 * deja ver la pista; y la cuenta de cuánto está el ojo dentro, que entra en el
 * mismo blanco que la capa y los cúmulos —ver `enLaNube` en `world/sky.ts`—.
 * Dentro de una nube se ve a doscientos metros, que es lo que dice un parte
 * de niebla cerrada: no hay que inventar otra cuenta.
 *
 * Coste: cinco láminas de 16 × 16 cuadros y una textura de 256, con el mismo
 * material sin luces de las nubes. Se dibuja solo mientras dura la misión.
 */

import {
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { mulberry32 } from "./noise";
import { UNA_PASADA } from "./una-pasada";

/** Dónde está el banco y cuánto mide, en metros del mundo. */
export interface BancoDeNiebla {
  /** El centro, que es el de la pista que tapa. */
  readonly x: number;
  readonly z: number;
  /** La cota del suelo debajo, m: la de la pista. */
  readonly suelo: number;
  /** El radio, m. */
  readonly radio: number;
  /** El techo sobre el suelo, m. */
  readonly techo: number;
}

/**
 * **Lo que se deshilacha el borde**, en fracción del radio: el banco no acaba
 * en una raya, se aclara. Lo mismo arriba, en metros: la manta no tiene una
 * tapa dura, se mete uno en ella poco a poco.
 */
const BORDE = 0.18;
const TAPA = 40;

function suave(desde: number, hasta: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - desde) / (hasta - desde)));
  return t * t * (3 - 2 * t);
}

/**
 * **Cuánto está un punto dentro del banco**, de 0 a 1: uno en medio y por
 * debajo de la tapa, cero fuera o por encima. Es lo que se le pasa al cielo
 * para fundir a blanco.
 */
export function cuantoDentroDelBanco(b: BancoDeNiebla, x: number, y: number, z: number): number {
  const d = Math.hypot(x - b.x, z - b.z);
  const enPlanta = 1 - suave(b.radio * (1 - BORDE), b.radio, d);
  const arriba = b.suelo + b.techo;
  const enAlto = 1 - suave(arriba - TAPA, arriba, y);
  return enPlanta * enAlto;
}

/** Cuántas láminas y cuánto tapa cada una: cinco a 0,55 suman el 98 % en el centro. */
const LAMINAS = 5;
const OPACIDAD = 0.55;
const LADO = 256;

/**
 * El dibujo de la manta, visto desde arriba: blanco en medio y el borde
 * deshilachado en copos. Una semilla fija, para que sea siempre la misma.
 */
function dibujoDeLaManta(): CanvasTexture {
  const lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = LADO;
  const g = lienzo.getContext("2d")!;
  const azar = mulberry32(29);
  const c = LADO / 2;
  const fondo = g.createRadialGradient(c, c, 0, c, c, c * 0.8);
  fondo.addColorStop(0, "rgba(255,255,255,1)");
  fondo.addColorStop(0.75, "rgba(255,255,255,1)");
  fondo.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = fondo;
  g.fillRect(0, 0, LADO, LADO);
  // Los copos del borde: la niebla entra por lo bajo y no hace círculos.
  for (let i = 0; i < 90; i++) {
    const a = azar() * Math.PI * 2;
    const r = c * (0.55 + azar() * 0.3);
    const x = c + Math.cos(a) * r;
    const y = c + Math.sin(a) * r;
    const t = c * (0.08 + azar() * 0.12);
    const copo = g.createRadialGradient(x, y, 0, x, y, t);
    copo.addColorStop(0, "rgba(255,255,255,0.9)");
    copo.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = copo;
    g.fillRect(x - t, y - t, t * 2, t * 2);
  }
  const textura = new CanvasTexture(lienzo);
  // Toda textura de color, en sRGB: sin esto el blanco sale gris.
  textura.colorSpace = SRGBColorSpace;
  return textura;
}

/** La manta montada: el grupo que se cuelga de la escena y su paso. */
export interface MantaDeNiebla {
  readonly grupo: Group;
  readonly banco: BancoDeNiebla;
  /** Le pone el color de la nube de ahora, que cambia con la hora. */
  teñir(color: Color): void;
  /** Cuánto está el ojo dentro. */
  enElOjo(x: number, y: number, z: number): number;
  soltar(): void;
}

export function mantaDeNiebla(banco: BancoDeNiebla): MantaDeNiebla {
  const textura = dibujoDeLaManta();
  const material = new MeshBasicMaterial({
    map: textura,
    transparent: true,
    opacity: OPACIDAD,
    depthWrite: false,
    side: DoubleSide,
    fog: true,
    // Una lámina plana: de ella se ve una cara cada vez. Ver `una-pasada.ts`.
    ...UNA_PASADA,
  });
  /*
   * Dieciséis cuadros por lado para que la curvatura del dibujo la doble con
   * el suelo: con cuatro esquinas, de lejos flotaría por encima de la tierra
   * que ya se curvó. Ver `world/curvatura.ts`.
   */
  const lamina = new PlaneGeometry(banco.radio * 2, banco.radio * 2, 16, 16);
  lamina.rotateX(-Math.PI / 2);
  const grupo = new Group();
  grupo.name = "banco-de-niebla";
  for (let i = 0; i < LAMINAS; i++) {
    const m = new Mesh(lamina, material);
    // De un quinto del techo hasta el techo: la de arriba es la que se ve desde el aire.
    m.position.set(banco.x, banco.suelo + banco.techo * ((i + 1) / LAMINAS), banco.z);
    // Cada una girada, para que los copos del borde no se repitan encima unos de otros.
    m.rotation.y = i * 1.3;
    m.renderOrder = 2;
    m.frustumCulled = false;
    grupo.add(m);
  }
  return {
    grupo,
    banco,
    teñir(color) {
      material.color.copy(color);
    },
    enElOjo(x, y, z) {
      return cuantoDentroDelBanco(banco, x, y, z);
    },
    soltar() {
      grupo.removeFromParent();
      lamina.dispose();
      material.dispose();
      textura.dispose();
    },
  };
}

/**
 * **Los cúmulos de buen tiempo**: el que se enciende encima de cada térmica
 * que llega a su nivel de condensación.
 *
 * Es la otra mitad de la lección del #35: **bajo cada cúmulo hay
 * ascendencia**. La térmica es la de `flight/termicas.ts`, en el mismo sitio y
 * con el mismo techo, así que la nube está justo encima del aire que sube y
 * sale solo donde ese aire llega a condensar: con el aire seco, térmicas sin
 * nube —las «azules» del manual de planeadores de la FAA—, y sobre el monte
 * antes que sobre el llano, porque la térmica del monte sale de más arriba.
 *
 * ## Cómo está hecho
 *
 * Como el cumulonimbo de `cumulonimbo.ts`: bolas, con la luz del sol de la
 * escena, blancas arriba y grises abajo. Aquí cada nube son seis bolas de una
 * sola malla con instancias —una llamada de dibujo para todas—, y **la base es
 * plana y la misma para todas**, como la de un campo de cúmulos de verdad: lo
 * que queda por debajo del nivel de condensación se aplasta contra él en el
 * sombreador. Opacas: no escriben transparencia, y así no cuestan lo que
 * cuesta pintar dos veces un píxel.
 *
 * Solo las más cercanas al ojo, hasta `CUANTAS`, y se recolocan cuando el
 * ojo se ha movido una casilla de térmicas: entre una cosa y otra, nada.
 */

import {
  Color,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from "three";
import {
  CELDA,
  haceCumulo,
  radioDeLaTermica,
  type Termica,
  type Termicas,
} from "../flight/termicas";

/** Cuántas nubes como mucho, las más cercanas. */
export const CUANTAS = 120;
/** Bolas por nube. */
const BOLAS = 6;
/** Hasta dónde se buscan, m: más allá, la bruma ya se las come. */
export const HASTA = 14000;

/** Un número de 0 a 1 que sale siempre igual de la nube y la bola. */
function azar(x: number, z: number, k: number): number {
  const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * **Lo que mide una nube**: su grosor, de la base a la cima, y su ancho, m.
 *
 * El grosor es lo que la térmica pasa de la base, más lo que sigue subiendo
 * el aire ya saturado, que es más ligero que el de alrededor: un cúmulo
 * *humilis* de unos cientos de metros si la térmica apenas llega, y un
 * *mediocris* de kilómetro si llega con fuerza. El ancho, el de la térmica a
 * esa altura más lo que se abre la nube.
 */
export function medidasDelCumulo(
  t: Termica,
  base: number,
): { grosor: number; ancho: number } {
  const pasa = t.suelo + t.techo - base;
  const grosor = Math.max(120, Math.min(1400, 150 + 1.5 * pasa));
  const r2 = radioDeLaTermica(Math.min(0.9, Math.max(0.1, (base - t.suelo) / t.techo)), t.techo);
  return { grosor, ancho: Math.max(300, 2.5 * r2 * t.anchura + 0.6 * grosor) };
}

export class Cumulos {
  readonly malla: InstancedMesh;
  /** La base común, m sobre el mar: lo que el sombreador aplasta. */
  private readonly base = { value: 0 };
  private termicas: Termicas | null = null;
  private baseM: number | null = null;
  private readonly ultimo = new Vector3(Number.NaN, 0, Number.NaN);
  private readonly cerca: Termica[] = [];
  private readonly matriz = new Matrix4();
  private readonly sitio = new Vector3();
  private readonly escala = new Vector3();
  private readonly giro = new Quaternion();

  constructor() {
    const material = new MeshLambertMaterial({ color: new Color(0xffffff) });
    material.onBeforeCompile = (programa) => {
      programa.uniforms.baseDeLosCumulos = this.base;
      programa.vertexShader = programa.vertexShader
        .replace("void main() {", "uniform float baseDeLosCumulos;\nvoid main() {")
        .replace(
          "#include <project_vertex>",
          /* glsl */ `
          vec4 mvPosition = vec4( transformed, 1.0 );
          #ifdef USE_INSTANCING
            mvPosition = instanceMatrix * mvPosition;
          #endif
          mvPosition = modelMatrix * mvPosition;
          // La base plana: lo de debajo del nivel de condensación, a él.
          mvPosition.y = max( mvPosition.y, baseDeLosCumulos );
          mvPosition = viewMatrix * mvPosition;
          #include <curvatura_vertex>
          gl_Position = projectionMatrix * mvPosition;
          `,
        );
    };
    this.malla = new InstancedMesh(new IcosahedronGeometry(1, 1), material, CUANTAS * BOLAS);
    this.malla.count = 0;
    this.malla.frustumCulled = false;
    this.malla.name = "cumulos";
  }

  /**
   * **Las térmicas del día y la base de sus nubes**, m sobre el mar; `null`
   * si no se sabe o no hay. Se llama cuando cambia la hora o el parte.
   */
  poner(termicas: Termicas | null, base: number | null): void {
    this.termicas = termicas;
    this.baseM = base;
    this.base.value = base ?? 0;
    this.ultimo.set(Number.NaN, 0, Number.NaN);
    this.malla.count = 0;
  }

  /** La base de las nubes, m sobre el mar, o `null`. Para el banco. */
  get baseDeLasNubes(): number | null {
    return this.baseM;
  }

  /** Cuántas nubes hay puestas ahora. Para el banco. */
  get puestas(): number {
    return this.malla.count / BOLAS;
  }

  /** Las térmicas con nube que hay ahora alrededor del ojo. Para el banco. */
  get conNube(): readonly Termica[] {
    return this.cerca;
  }

  /** Cada fotograma: solo hace algo si el ojo se ha movido una casilla. */
  paso(ojo: Vector3): void {
    const t = this.termicas;
    const base = this.baseM;
    if (!t || base === null) {
      this.malla.count = 0;
      return;
    }
    if (Math.hypot(ojo.x - this.ultimo.x, ojo.z - this.ultimo.z) < CELDA) return;
    this.ultimo.copy(ojo);
    t.alrededor(ojo.x, ojo.z, HASTA, this.cerca);
    let n = 0;
    for (let i = 0; i < this.cerca.length; i++) {
      const c = this.cerca[i]!;
      if (haceCumulo(c, base)) this.cerca[n++] = c;
    }
    this.cerca.length = n;
    this.cerca.sort(
      (a, b) => (a.x - ojo.x) ** 2 + (a.z - ojo.z) ** 2 - ((b.x - ojo.x) ** 2 + (b.z - ojo.z) ** 2),
    );
    if (this.cerca.length > CUANTAS) this.cerca.length = CUANTAS;
    let k = 0;
    for (const c of this.cerca) {
      const { grosor, ancho } = medidasDelCumulo(c, base);
      for (let b = 0; b < BOLAS; b++) {
        // La primera, la del centro y la más alta; las demás alrededor y más bajas.
        const lejos = b === 0 ? 0 : 0.22 + 0.18 * azar(c.x, c.z, b);
        const angulo = (b / BOLAS) * Math.PI * 2 + azar(c.x, c.z, b + 10);
        const alto = b === 0 ? 0.55 : 0.25 + 0.2 * azar(c.x, c.z, b + 20);
        this.sitio.set(
          c.x + Math.cos(angulo) * lejos * ancho,
          base + alto * grosor,
          c.z + Math.sin(angulo) * lejos * ancho,
        );
        const ancha = ancho * (b === 0 ? 0.42 : 0.26 + 0.08 * azar(c.x, c.z, b + 30));
        this.escala.set(ancha, grosor * (b === 0 ? 0.48 : 0.32), ancha);
        this.matriz.compose(this.sitio, this.giro, this.escala);
        this.malla.setMatrixAt(k++, this.matriz);
      }
    }
    this.malla.count = k;
    this.malla.instanceMatrix.needsUpdate = true;
  }
}

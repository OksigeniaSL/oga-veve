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
 *
 * ## Y dentro, blanco
 *
 * Nunca volumétrico: **entrar en una nube funde a blanco**, y esa es la
 * lección del #35. Cuánto se está dentro sale de las mismas bolas que se
 * pintan —`bolasDelCumulo`, una sola cuenta para las dos cosas— y de la misma
 * base aplastada, y entra en el `enLaNube` del cielo junto a la capa del
 * parte y la tormenta. Ver `cuantoDentro`.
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
  nivelDeCondensacion,
  radioDeLaTermica,
  type Termica,
  type Termicas,
} from "../flight/termicas";
import { capaDeMezcla } from "../flight/turbulencia";
import type { Meteo } from "./meteo";
import { SE_VE_DENTRO } from "./capa-de-nubes";

/** Cuántas nubes como mucho, las más cercanas. */
export const CUANTAS = 120;

/**
 * **Las nubes más cercanas, con más caras.** Una bola de cúmulo mide cientos
 * de metros: con las ochenta caras del icosaedro de detalle 1, cada una sale
 * de doscientos, y al acercarse a una nube se veía un poliedro de caras
 * planas. Las doce más cercanas al ojo van en otra malla con quinientas caras
 * por bola (detalle 4), y las demás, que se ven pequeñas, con las ochenta de
 * siempre. Con el detalle alto en las ciento veinte, el banco de rendimiento
 * daba de 45.000 a 128.000 triángulos más y medio milisegundo de tarjeta de
 * media con el cielo en BKN; así son unos treinta mil. Ver la enmienda H250
 * del ADR 0011.
 */
export const CERCANAS = 12;
/** Bolas por nube. */
export const BOLAS = 6;
/** Hasta dónde se buscan, m: más allá, la bruma ya se las come. */
export const HASTA = 14000;

/** Un número de 0 a 1 que sale siempre igual de la nube y la bola. */
function azar(x: number, z: number, k: number): number {
  const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * **De punta a punta, una nube mide 1,35 veces su `ancho`**, de media: lo que
 * llegan sus seis bolas (`bolasDelCumulo`), contado sobre cuatrocientas
 * nubes. Y **en planta tapa 0,98 veces su `ancho` al cuadrado**: la unión de
 * los círculos de sus bolas vista desde arriba, en las mismas nubes.
 */
const DIAMETRO_POR_ANCHO = 1.35;
const PLANTA_POR_ANCHO2 = 0.98;

/**
 * **Lo que mide una nube**: su grosor, de la base a la cima, y su ancho, m.
 *
 * El grosor es lo que la térmica pasa de la base, más lo que sigue subiendo
 * el aire ya saturado, que es más ligero que el de alrededor: un cúmulo
 * *humilis* de unos cientos de metros si la térmica apenas llega, y un
 * *mediocris* de kilómetro si llega con fuerza.
 *
 * **El ancho**, de la térmica que la alimenta: el diámetro de la columna en la
 * base (`2·r2` de Allen, con su anchura), y nunca más estrecha que alta. Es
 * lo que dice el *Atlas Internacional de Nubes* de la OMM de las dos especies
 * de buen tiempo: el *humilis*, «de solo una pequeña extensión vertical y, en
 * general, como aplastado», más ancho que alto; el *mediocris*, «de extensión
 * vertical moderada», que aquí se dibuja tan ancho como alto (eso último es
 * una aproximación: el Atlas no da la proporción). Hasta la H245 era el de la
 * térmica por dos y medio más seis décimas del grosor: nubes de más de un
 * kilómetro sobre térmicas de trescientos metros, una por casilla de 671, y
 * el cielo tapado.
 */
export function medidasDelCumulo(
  t: Termica,
  base: number,
): { grosor: number; ancho: number } {
  const pasa = t.suelo + t.techo - base;
  const grosor = Math.max(120, Math.min(1400, 150 + 1.5 * pasa));
  const r2 = radioDeLaTermica(Math.min(0.9, Math.max(0.1, (base - t.suelo) / t.techo)), t.techo);
  return { grosor, ancho: Math.max(2 * r2 * t.anchura, grosor) / DIAMETRO_POR_ANCHO };
}

/**
 * **Cuánto tapa en planta cada cantidad del parte**, de 0 a 1.
 *
 * Las octas del METAR —`FEW` una o dos, `SCT` tres o cuatro, `BKN` de cinco
 * a siete, Anexo 3 de la OACI, apéndice 3, 4.5.4.3— las cuenta alguien desde
 * el suelo mirando el cielo entero, y cerca del horizonte ve los lados de las
 * nubes además de sus bases: cuenta más de lo que tapan vistas desde arriba
 * (NASA, *Clouds and cloud cover*, 1971; Kassianov, Long y Ovtchinnikov,
 * *J. Appl. Meteor.* 44, 2005). Sin una cifra de ese exceso para cada caso,
 * en planta se toma **el extremo bajo** de cada cantidad: lo que tapa como
 * mucho visto desde arriba un cielo que desde el suelo se cuenta así.
 */
export const EN_PLANTA = { FEW: 1 / 8, SCT: 3 / 8, BKN: 5 / 8, OVC: 1 } as const;

/**
 * **La nube que importa para las operaciones** empieza por debajo de 1500 m
 * (5000 ft) sobre el campo, o de la altitud mínima de sector más alta si es
 * mayor (OACI, Anexo 3, apéndice 3): es la que callan `CAVOK` y `NSC`.
 */
export const NUBE_QUE_IMPORTA = 1500;

/**
 * **Los cúmulos que dice el parte**: la base, m sobre el aeropuerto, y lo que
 * tapan en planta. `null` si dice que no hay —`NCD`, `SKC`, `CLR`, o la capa
 * más baja cubierta, que no deja ver cúmulos debajo ni sol que los haga—, y
 * `undefined` si no hay parte que lo diga.
 *
 * **`CAVOK` y `NSC` solo callan la nube que importa**: la de base por debajo
 * de 1500 m sobre el campo o de la altitud mínima de sector más alta, la
 * mayor de las dos (OACI, Anexo 3, apéndice 3). Por encima puede haber
 * cúmulos, y una tarde seca de verano los tiene: si la temperatura y el rocío
 * condensan por encima de ese suelo, salen ahí. El parte no dice cuánto
 * tapan, así que tapan lo menos que es una capa, `FEW`. Por debajo, o sin
 * rocío con que contarlo, ninguno: las térmicas son azules y suben igual.
 * `librar` es ese suelo de la MSA, m sobre el aeropuerto; sin carta, solo
 * cuentan los 1500 m.
 *
 * La capa es la primera que encuentra el aire que sube: la más baja **de las
 * que pueden ser la base de una térmica**. Con la temperatura y el rocío del
 * parte, una capa por debajo de la mitad del nivel al que condensa el aire de
 * abajo (`nivelDeCondensacion`) no es su cúmulo: es el jirón de niebla o de
 * estrato de un `FEW002`. Más cerca sí lo es, porque el rocío de la estación
 * no es el de toda la capa que sube, y la base medida manda sobre la
 * calculada: el `FEW040` de una tarde a 31/18, con la cuenta en 1625 m, va a
 * sus 1219. Con una capa cubierta antes de llegar, ninguno.
 */
export function cumulosDelParte(
  meteo: Meteo | null | undefined,
  librar = 0,
): { base: number; cobertura: number } | null | undefined {
  if (!meteo?.capas) return undefined;
  const condensa =
    meteo.rocio !== undefined ? nivelDeCondensacion(meteo.temp, meteo.rocio, null) : null;
  if (meteo.sinNubeBaja) {
    if (!meteo.puedeHaberEncima || condensa === null) return null;
    return condensa >= Math.max(NUBE_QUE_IMPORTA, librar)
      ? { base: condensa, cobertura: EN_PLANTA.FEW }
      : null;
  }
  for (const capa of meteo.capas) {
    if (capa.cantidad === "OVC") return null;
    if (condensa !== null && capa.baseM < condensa / 2) continue;
    return { base: capa.baseM, cobertura: EN_PLANTA[capa.cantidad] };
  }
  return null;
}

/**
 * **Si una térmica que llega a la base lleva su cúmulo** con esta cobertura
 * en planta: con la probabilidad que hace que, de media, las nubes tapen esa
 * fracción si todas las casillas tuvieran térmica —con las del agua y las que
 * no llegan, menos—, y siempre la misma para la misma térmica. Lo que no
 * lleva nube es una térmica azul, que sube igual.
 */
export function llevaCumulo(t: Termica, base: number | null, cobertura: number): boolean {
  if (base === null || !haceCumulo(t, base)) return false;
  if (cobertura >= 1) return true;
  if (!(cobertura > 0)) return false;
  const { ancho } = medidasDelCumulo(t, base);
  return azar(t.x, t.z, 50) < (cobertura * CELDA * CELDA) / (PLANTA_POR_ANCHO2 * ancho * ancho);
}

/** Lo que guarda cada bola en `bolasDelCumulo`: x, y, z, semieje horizontal y vertical. */
const POR_BOLA = 5;

/**
 * **Las bolas de la nube de una térmica**, en `salida` desde `desde`: por cada
 * una, su centro y sus dos semiejes, m. Es la única cuenta de la forma: la
 * usan el dibujo (`Cumulos.paso`) y lo de estar dentro (`distanciaAlCumulo`),
 * y así la nube que se nota es la misma que se ve.
 */
export function bolasDelCumulo(c: Termica, base: number, salida: Float64Array, desde = 0): void {
  const { grosor, ancho } = medidasDelCumulo(c, base);
  for (let b = 0; b < BOLAS; b++) {
    // La primera, la del centro y la más alta; las demás alrededor y más bajas.
    const lejos = b === 0 ? 0 : 0.22 + 0.18 * azar(c.x, c.z, b);
    const angulo = (b / BOLAS) * Math.PI * 2 + azar(c.x, c.z, b + 10);
    /*
     * **Y todas bajan hasta la base**, para que el sombreador las aplaste
     * contra ella y la nube entera tenga **la base plana**: es la altura a la
     * que condensa el aire que sube, la misma bajo toda la nube, y lo primero
     * que se aprende a leer de un cúmulo. Hasta aquí la del centro se quedaba
     * a siete centésimas del grosor por encima de ella, y de las de alrededor
     * la mitad no llegaba: desde abajo se veían bolas sueltas con el fondo
     * redondo, como palomitas. La cima no cambia (`CIMA`): la del centro
     * acaba donde acababa, a 1,03 veces el grosor.
     */
    const alto = b === 0 ? 0.5 : 0.2 + 0.1 * azar(c.x, c.z, b + 20);
    const k = desde + b * POR_BOLA;
    salida[k] = c.x + Math.cos(angulo) * lejos * ancho;
    salida[k + 1] = base + alto * grosor;
    salida[k + 2] = c.z + Math.sin(angulo) * lejos * ancho;
    salida[k + 3] = ancho * (b === 0 ? 0.42 : 0.26 + 0.08 * azar(c.x, c.z, b + 30));
    salida[k + 4] = grosor * (b === 0 ? 0.53 : 0.32);
  }
}

/**
 * **Lo más lejos que llega una nube del eje de su térmica**, m, con la capa
 * más alta que da el calor: la bola de fuera más lejos, `0,4` del ancho, más
 * su propio radio, `0,34`; y el ancho más grande, el de la térmica más ancha
 * de la capa más alta o el del grosor más grande.
 * Es hasta dónde hay que mirar casillas para saber si un punto está en una.
 */
const ALCANCE = (() => {
  const zi = 1.1 * capaDeMezcla(1);
  const ancho = Math.max(2 * radioDeLaTermica(0.9, zi) * 1.2, 1400) / DIAMETRO_POR_ANCHO;
  return 0.74 * ancho;
})();

/** Lo más alta que llega una nube sobre su base, m: la bola del centro del grosor más grande. */
const CIMA = (0.5 + 0.53) * 1400;

/**
 * **El borde de la nube**, m: lo que tarda en fundirse a blanco al entrar.
 *
 * Por fuera de la forma y no a caballo: al cruzarla, la bola deja de pintarse
 * —desde dentro no se ven sus caras—, y si el blanco no estuviera ya entero
 * ahí se vería el paisaje de golpe, un agujero. Cincuenta metros son un
 * segundo de avioneta: el jirón del borde de un cúmulo, que de cerca no tiene
 * una cara dura.
 */
export const BORDE_DEL_CUMULO = 50;

/**
 * **A cuánto está un punto de la nube de una térmica**, m, negativa dentro.
 *
 * La nube es la unión de sus bolas —elipsoides— cortada por la base plana,
 * que es lo que hace el sombreador. La distancia a cada elipsoide es la
 * aproximada de Íñigo Quílez (`k0·(k0 − 1)/k1`), que da el signo exacto y
 * cerca del borde la distancia de verdad, que es donde hace falta.
 */
export function distanciaAlCumulo(
  bolas: Float64Array,
  desde: number,
  base: number,
  x: number,
  y: number,
  z: number,
): number {
  let d = Infinity;
  for (let b = 0; b < BOLAS; b++) {
    const k = desde + b * POR_BOLA;
    const a = bolas[k + 3]!;
    const v = bolas[k + 4]!;
    const px = x - bolas[k]!;
    const py = y - bolas[k + 1]!;
    const pz = z - bolas[k + 2]!;
    const k0 = Math.sqrt((px / a) ** 2 + (py / v) ** 2 + (pz / a) ** 2);
    const k1 = Math.sqrt((px / (a * a)) ** 2 + (py / (v * v)) ** 2 + (pz / (a * a)) ** 2);
    const esta = k1 > 0 ? (k0 * (k0 - 1)) / k1 : -Math.min(a, v);
    if (esta < d) d = esta;
  }
  // Y lo de debajo de la base no es nube: el sombreador lo aplasta contra ella.
  return Math.max(d, base - y);
}

/** De la distancia a la nube, cuánto se está dentro, de 0 a 1. Ver `BORDE_DEL_CUMULO`. */
export function cuantoDentroDelCumulo(distancia: number): number {
  if (!(distancia < BORDE_DEL_CUMULO)) return 0;
  if (distancia <= 0) return 1;
  const t = 1 - distancia / BORDE_DEL_CUMULO;
  return t * t * (3 - 2 * t);
}

export class Cumulos {
  /** Las nubes lejanas, de la `CERCANAS`-ésima en adelante, con ochenta caras por bola. */
  readonly malla: InstancedMesh;
  /** Las `CERCANAS` más cercanas al ojo, con quinientas caras por bola. */
  readonly mallaCerca: InstancedMesh;
  /** La base común, m sobre el mar: lo que el sombreador aplasta. */
  private readonly base = { value: 0 };
  private termicas: Termicas | null = null;
  private baseM: number | null = null;
  /** Lo que tapan en planta, de 0 a 1. Ver `llevaCumulo`. */
  private cobertura = 0;
  private readonly ultimo = new Vector3(Number.NaN, 0, Number.NaN);
  private readonly cerca: Termica[] = [];
  private readonly matriz = new Matrix4();
  private readonly sitio = new Vector3();
  private readonly escala = new Vector3();
  private readonly giro = new Quaternion();
  /** Las bolas de una nube, para medir y para pintar. Ver `bolasDelCumulo`. */
  private readonly bolas = new Float64Array(BOLAS * POR_BOLA);
  /** Las térmicas de las casillas de alrededor de lo que se mide. Ver `cuantoDentro`. */
  private readonly alLado: Termica[] = [];
  /** Si la última medida cayó dentro de una nube, no en su borde. Ver `cuantoDentro`. */
  private dentro = false;
  /** Las nubes a menos de `SE_VE_DENTRO` de la última medida. Ver `paso`. */
  private readonly aLaVista: Termica[] = [];
  /** Las nubes que no se pintan porque el ojo está dentro de la nube: su sitio en `cerca`. */
  private ocultas: number[] = [];
  private nuevas: number[] = [];
  /** Cuánto está el ojo dentro de un cúmulo, de 0 a 1. Ver `paso`. */
  private enElOjoAhora = 0;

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
    this.mallaCerca = new InstancedMesh(new IcosahedronGeometry(1, 4), material, CERCANAS * BOLAS);
    this.mallaCerca.count = 0;
    this.mallaCerca.frustumCulled = false;
    this.mallaCerca.name = "cumulos-cerca";
  }

  /**
   * **Las térmicas del día, la base de sus nubes**, m sobre el mar —`null`
   * si no se sabe o no hay—, **y lo que tapan en planta**, de 0 a 1: lo que
   * dice el parte, ver `cumulosDelParte`. Se llama cuando cambia la hora o el
   * parte.
   */
  poner(termicas: Termicas | null, base: number | null, cobertura: number): void {
    this.termicas = termicas;
    this.baseM = base;
    this.cobertura = cobertura;
    this.base.value = base ?? 0;
    this.ultimo.set(Number.NaN, 0, Number.NaN);
    this.malla.count = 0;
    this.mallaCerca.count = 0;
    this.ocultas.length = 0;
    this.enElOjoAhora = 0;
  }

  /** La base de las nubes, m sobre el mar, o `null`. Para el banco. */
  get baseDeLasNubes(): number | null {
    return this.baseM;
  }

  /** Cuántas nubes hay puestas ahora. Para el banco. */
  get puestas(): number {
    return (this.mallaCerca.count + this.malla.count) / BOLAS;
  }

  /**
   * La matriz de la bola `i` —la `i % BOLAS` de la nube `⌊i / BOLAS⌋` de las
   * puestas, de la más cercana a la más lejana—, de la malla que la lleva.
   * Para las pruebas.
   */
  matrizDeBola(i: number, salida: Matrix4): Matrix4 {
    const nube = Math.floor(i / BOLAS);
    if (nube < CERCANAS) this.mallaCerca.getMatrixAt(i, salida);
    else this.malla.getMatrixAt(i - CERCANAS * BOLAS, salida);
    return salida;
  }

  /** Las térmicas con nube que hay ahora alrededor del ojo. Para el banco. */
  get conNube(): readonly Termica[] {
    return this.cerca;
  }

  /** Si esta térmica lleva su cúmulo hoy. Para el banco. Ver `llevaCumulo`. */
  llevaNube(t: Termica): boolean {
    return llevaCumulo(t, this.baseM, this.cobertura);
  }

  /** Lo que tapan en planta, de 0 a 1. Para el banco. */
  get loQueTapan(): number {
    return this.cobertura;
  }

  /** Cuánto está el ojo dentro de un cúmulo, de 0 a 1, del último `paso`. Para el cielo. */
  get enElOjo(): number {
    return this.enElOjoAhora;
  }

  /**
   * **Cuánto se está dentro de un cúmulo** en un punto, de 0 a 1: uno dentro
   * de la forma que se pinta, nada a `BORDE_DEL_CUMULO` de ella y suave entre
   * medias. Lo usan el cielo, con el ojo, y la turbulencia, con el avión.
   *
   * Barato: fuera de la franja de alturas de las nubes no mira nada, y dentro
   * de ella solo las térmicas de las casillas que pueden llegar al punto —ver
   * `ALCANCE`—, no las ciento veinte que se pintan.
   */
  cuantoDentro(x: number, y: number, z: number): number {
    this.dentro = false;
    this.aLaVista.length = 0;
    const t = this.termicas;
    const base = this.baseM;
    if (!t || base === null) return 0;
    if (y < base - BORDE_DEL_CUMULO || y > base + CIMA + BORDE_DEL_CUMULO) return 0;
    t.alrededor(x, z, ALCANCE + SE_VE_DENTRO, this.alLado);
    let d = Infinity;
    for (const c of this.alLado) {
      if (!llevaCumulo(c, base, this.cobertura)) continue;
      bolasDelCumulo(c, base, this.bolas);
      const esta = distanciaAlCumulo(this.bolas, 0, base, x, y, z);
      if (esta < SE_VE_DENTRO) this.aLaVista.push(c);
      if (esta < d) d = esta;
    }
    this.dentro = d < 0;
    return cuantoDentroDelCumulo(d);
  }

  /**
   * **Cada fotograma**: recoloca las nubes si el ojo se ha movido una
   * casilla, mide cuánto está dentro de una y, si lo está, deja de pintar las
   * que tiene cerca.
   *
   * Desde dentro de una bola no se ven sus caras, pero sí las de las otras
   * bolas de la misma nube —y las de la de al lado, que en una tarde de
   * cúmulos se tocan—, a veinte metros y sin niebla que las vele: manchas
   * blancas y grises en medio del blanco. Con el ojo dentro de una nube, las
   * que están a menos de lo que se ve dentro (`SE_VE_DENTRO`) no se pintan;
   * más allá, la niebla de la nube ya las tapa. Como el blanco es entero en
   * el borde de la nube —ver `BORDE_DEL_CUMULO`—, ni el quitarlas ni el
   * volverlas a poner al salir se ven.
   */
  paso(ojo: Vector3): void {
    const t = this.termicas;
    const base = this.baseM;
    if (!t || base === null) {
      this.malla.count = 0;
      this.mallaCerca.count = 0;
      this.enElOjoAhora = 0;
      return;
    }
    if (!(Math.hypot(ojo.x - this.ultimo.x, ojo.z - this.ultimo.z) < CELDA)) this.recolocar(ojo, t, base);
    this.enElOjoAhora = this.cuantoDentro(ojo.x, ojo.y, ojo.z);
    const nuevas = this.nuevas;
    nuevas.length = 0;
    if (this.dentro)
      for (const c of this.aLaVista) {
        const i = this.cerca.indexOf(c);
        if (i >= 0) nuevas.push(i);
      }
    let cambia = false;
    for (const i of this.ocultas)
      if (!nuevas.includes(i)) {
        this.ponerNube(i, base, true);
        cambia = true;
      }
    for (const i of nuevas)
      if (!this.ocultas.includes(i)) {
        this.ponerNube(i, base, false);
        cambia = true;
      }
    if (!cambia) return;
    this.nuevas = this.ocultas;
    this.ocultas = nuevas;
    this.malla.instanceMatrix.needsUpdate = true;
    this.mallaCerca.instanceMatrix.needsUpdate = true;
  }

  /** Las nubes alrededor del ojo, las más cercanas, todas a la vista. */
  private recolocar(ojo: Vector3, t: Termicas, base: number): void {
    this.ultimo.copy(ojo);
    t.alrededor(ojo.x, ojo.z, HASTA, this.cerca);
    let n = 0;
    for (let i = 0; i < this.cerca.length; i++) {
      const c = this.cerca[i]!;
      if (llevaCumulo(c, base, this.cobertura)) this.cerca[n++] = c;
    }
    this.cerca.length = n;
    this.cerca.sort(
      (a, b) => (a.x - ojo.x) ** 2 + (a.z - ojo.z) ** 2 - ((b.x - ojo.x) ** 2 + (b.z - ojo.z) ** 2),
    );
    if (this.cerca.length > CUANTAS) this.cerca.length = CUANTAS;
    for (let i = 0; i < this.cerca.length; i++) this.ponerNube(i, base, true);
    this.ocultas.length = 0;
    this.mallaCerca.count = Math.min(this.cerca.length, CERCANAS) * BOLAS;
    this.malla.count = Math.max(0, this.cerca.length - CERCANAS) * BOLAS;
    this.malla.instanceMatrix.needsUpdate = true;
    this.mallaCerca.instanceMatrix.needsUpdate = true;
  }

  /** Las bolas de la nube `i` de `cerca`, en su sitio o a escala cero. */
  private ponerNube(i: number, base: number, aLaVista: boolean): void {
    const c = this.cerca[i];
    if (!c) return;
    bolasDelCumulo(c, base, this.bolas);
    for (let b = 0; b < BOLAS; b++) {
      const k = b * POR_BOLA;
      this.sitio.set(this.bolas[k]!, this.bolas[k + 1]!, this.bolas[k + 2]!);
      const ancha = aLaVista ? this.bolas[k + 3]! : 0;
      this.escala.set(ancha, aLaVista ? this.bolas[k + 4]! : 0, ancha);
      this.matriz.compose(this.sitio, this.giro, this.escala);
      // Las más cercanas, en la malla de más caras: ver `CERCANAS`.
      if (i < CERCANAS) this.mallaCerca.setMatrixAt(i * BOLAS + b, this.matriz);
      else this.malla.setMatrixAt((i - CERCANAS) * BOLAS + b, this.matriz);
    }
  }
}

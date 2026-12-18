/**
 * **El arco de agua** (#143): dos camiones de bomberos del aeropuerto, uno a
 * cada lado de la calle de rodaje, con el monitor del techo disparando el agua
 * en arco por encima, y el avión pasando por debajo hacia su puesto. Cuándo
 * sale lo decide `flight/arco-de-agua.ts`; aquí, dónde va y cómo se ve.
 *
 * ## Cómo se hace de verdad
 *
 * - **Los camiones, fuera de la zona libre de la calle.** El procedimiento del
 *   aeropuerto de Tampa para los saludos de agua (S343.02, revisado el 20 de
 *   abril de 2022) pide medir y marcar dónde va cada camión «in relation to the
 *   appropriate distance from the Taxiway or Taxilane centerline, based on the
 *   Aircraft's Design Group (ADG) and corresponding Object Free Area (OFA)
 *   requirements», y volver a medirlo el día del saludo antes de que llegue el
 *   avión. Esa zona libre la da la FAA por envergadura (AC 150/5300-13, tabla
 *   de la calle de rodaje): 89 pies de ancho para el grupo I, 131 para el II,
 *   186 para el III —un A320 o un 737—, 259 para el IV, 320 para el V y 386
 *   para el VI. Ver `mitadDeLaZonaLibre`. No es manía: en 2014 el ala de un 787
 *   de Japan Airlines dio contra la torreta de un camión puesto demasiado cerca
 *   durante un saludo.
 * - **Uno a cada lado, mirando a la calle**, y por eso en número par: la
 *   Wikipedia inglesa («Water salute») lo describe así, «an even number of
 *   airport crash tender fire-fighting vehicles will arrange themselves
 *   perpendicularly along the sides of a taxiway or apron», con los chorros
 *   que se juntan arriba. Donde la categoría de bomberos da un solo camión
 *   (de la 1 a la 5, `camionesDeLaCategoria`), el arco lo hace él solo desde
 *   el lado más apartado de la pista, que también se ve en aeródromos
 *   pequeños.
 * - **El agua cruza alta y se encuentra arriba.** Un monitor de techo de un
 *   Panther de Rosenbauer tira entre ochenta metros (el de 6000 l/min a 10
 *   bar de los primeros, *Commercial Motor*, 21 de mayo de 1992) y cien (el de
 *   9000 l/min de ahora, en las fichas de Rosenbauer). Aquí cada chorro va de
 *   su monitor al otro lado de la calle, un recorrido de sesenta a ochenta
 *   metros, con el punto más alto encima del eje y por encima de la cola del
 *   avión (`altoDelArco`): por debajo pasa, despacio, y no se moja más que de
 *   la llovizna que cae.
 * - **Solo a los que llegan**, y con los camiones ya puestos cuando el avión
 *   llega: también del procedimiento de Tampa.
 *
 * ## Lo que cuesta
 *
 * **Un dibujo más**, y solo mientras está puesto: los chorros son puntos que
 * se mueven en el sombreador, sin tocarlos desde la CPU en cada fotograma —su
 * sitio en la parábola es la hora módulo lo que tarda el agua en cruzar—. Los
 * camiones son los de `world/bomberos.ts`, que ya estaban. Escondido, no se
 * dibuja ni se mira.
 */

import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  NormalBlending,
  Points,
  ShaderMaterial,
  Vector3,
} from "three";
import { LARGO_DEL_CAMION, monitorDe, type Puesto } from "./bomberos";

type Punto = readonly [number, number];

/** La pista, para no poner el arco encima. */
export interface PistaDelArco {
  readonly x: number;
  readonly z: number;
  /** Grados. */
  readonly heading: number;
  readonly width: number;
  readonly length: number;
}

/** Dónde va el arco: el punto del eje de la calle, hacia dónde se rueda y los camiones. */
export interface SitioDelArco {
  readonly x: number;
  readonly z: number;
  /** Hacia dónde rueda el avión al pasar, radianes. */
  readonly rumbo: number;
  readonly camiones: readonly Puesto[];
}

/**
 * **La mitad del ancho de la zona libre de objetos de la calle**, m, por la
 * envergadura del avión: la de la FAA por grupo de diseño (ver la cabecera).
 * Los límites de envergadura de cada grupo, en pies: 49, 79, 118, 171 y 214.
 */
export function mitadDeLaZonaLibre(envergadura: number): number {
  const PIE = 0.3048;
  const grupos: readonly (readonly [number, number])[] = [
    [49, 89],
    [79, 131],
    [118, 186],
    [171, 259],
    [214, 320],
  ];
  for (const [hasta, ancho] of grupos) if (envergadura < hasta * PIE) return (ancho / 2) * PIE;
  return (386 / 2) * PIE;
}

/**
 * **A qué altura se encuentra el agua**, m sobre la calle: por encima de la
 * cola con holgura, y nunca por debajo de quince. La cola de un avión de
 * línea mide un tercio de su envergadura, poco más o menos (un A320, 11,8 m
 * con 35,8 de envergadura; un 747, 19,4 con 64,4), y el agua pasa ocho metros
 * por encima.
 */
export function altoDelArco(envergadura: number): number {
  return Math.max(15, envergadura * 0.33 + 8);
}

/** Lo más cerca del puesto que se pone, m de raya: ahí el avión ya está girando para entrar. */
const LEJOS_DEL_PUESTO = 90;
/** Y lo más cerca de la pista, m de raya desde donde empieza: que se vea venir. */
const LEJOS_DE_LA_SALIDA = 120;
/** Cuánta calle recta hace falta a cada lado del arco, m. */
const RECTA = 35;
/** El tope de lo que se tuerce la calle en ese trecho para darlo por recto. */
const TUERCE = (10 * Math.PI) / 180;

/** El punto de la raya a `d` metros de su principio. */
function enLaRaya(ruta: readonly Punto[], acumulado: readonly number[], d: number): { x: number; z: number } {
  let i = 1;
  while (i < ruta.length - 1 && acumulado[i]! < d) i++;
  const a = ruta[i - 1]!;
  const b = ruta[i]!;
  const largo = acumulado[i]! - acumulado[i - 1]!;
  const t = largo > 0 ? Math.max(0, Math.min(1, (d - acumulado[i - 1]!) / largo)) : 0;
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t };
}

/** El rumbo de ir de `a` a `b`, radianes, con el norte en la Z negativa. */
const rumboDe = (a: { x: number; z: number }, b: { x: number; z: number }): number =>
  Math.atan2(b.x - a.x, -(b.z - a.z));

const diferencia = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** Si un punto cae en la pista o a su lado, con margen: ahí no va un camión. */
function enLaPista(p: { x: number; z: number }, pista: PistaDelArco): boolean {
  const h = (pista.heading * Math.PI) / 180;
  const dx = p.x - pista.x;
  const dz = p.z - pista.z;
  const along = dx * Math.sin(h) - dz * Math.cos(h);
  const cross = dx * Math.cos(h) + dz * Math.sin(h);
  return Math.abs(cross) < pista.width / 2 + 40 && Math.abs(along) < pista.length / 2 + 60;
}

/** Lo lejos que queda un punto del eje de la pista, m. */
function alEjeDeLaPista(p: { x: number; z: number }, pista: PistaDelArco): number {
  const h = (pista.heading * Math.PI) / 180;
  return Math.abs((p.x - pista.x) * Math.cos(h) + (p.z - pista.z) * Math.sin(h));
}

/**
 * **Los camiones del arco**, a un lado y a otro del punto `centro` de la
 * calle por la que se rueda con `rumbo`: fuera de la zona libre, con el morro
 * en su borde y mirando al eje. Con uno solo, el del lado más lejos de la
 * pista; sin pista que mirar, el de la derecha.
 */
export function camionesDelArco(
  centro: { readonly x: number; readonly z: number },
  rumbo: number,
  envergadura: number,
  cuantos: number,
  suelo: (x: number, z: number) => number,
  pista?: PistaDelArco,
): readonly Puesto[] {
  // A la derecha de quien rueda, como en `juntoALaPista`.
  const tx = Math.cos(rumbo);
  const tz = Math.sin(rumbo);
  const lado = mitadDeLaZonaLibre(envergadura) + 1 + LARGO_DEL_CAMION / 2;
  const puesto = (signo: number): Puesto => {
    const x = centro.x + tx * lado * signo;
    const z = centro.z + tz * lado * signo;
    return { x, y: suelo(x, z), z, rumbo: Math.atan2(centro.x - x, -(centro.z - z)) };
  };
  const derecha = puesto(1);
  const izquierda = puesto(-1);
  if (cuantos >= 2) return [derecha, izquierda];
  if (cuantos <= 0) return [];
  if (!pista) return [derecha];
  return [alEjeDeLaPista(derecha, pista) >= alEjeDeLaPista(izquierda, pista) ? derecha : izquierda];
}

/**
 * **Dónde va el arco en la raya que lleva al puesto**: lo más cerca del puesto
 * que se pueda, en un tramo recto de calle, lejos de la pista y dejando ver
 * venir el agua. `ruta` es la raya en los ejes del mundo, del avión al puesto.
 * `null` si no hay sitio: una raya corta o toda en curva.
 */
export function sitioEnLaRaya(
  ruta: readonly Punto[],
  envergadura: number,
  cuantos: number,
  suelo: (x: number, z: number) => number,
  pista?: PistaDelArco,
): SitioDelArco | null {
  if (ruta.length < 2 || cuantos <= 0) return null;
  const acumulado = [0];
  for (let i = 1; i < ruta.length; i++)
    acumulado.push(acumulado[i - 1]! + Math.hypot(ruta[i]![0] - ruta[i - 1]![0], ruta[i]![1] - ruta[i - 1]![1]));
  const total = acumulado[acumulado.length - 1]!;
  for (let d = total - LEJOS_DEL_PUESTO; d >= LEJOS_DE_LA_SALIDA; d -= 5) {
    const antes = enLaRaya(ruta, acumulado, d - RECTA);
    const aqui = enLaRaya(ruta, acumulado, d);
    const despues = enLaRaya(ruta, acumulado, d + RECTA);
    const r1 = rumboDe(antes, aqui);
    const r2 = rumboDe(aqui, despues);
    // Recto de verdad: sin quiebro y sin un zigzag que lo acorte.
    if (diferencia(r1, r2) > TUERCE) continue;
    if (Math.hypot(despues.x - antes.x, despues.z - antes.z) < 2 * RECTA * 0.98) continue;
    if (pista && enLaPista(aqui, pista)) continue;
    const rumbo = rumboDe(antes, despues);
    const camiones = camionesDelArco(aqui, rumbo, envergadura, cuantos, suelo, pista);
    if (pista && camiones.some((c) => enLaPista(c, pista))) continue;
    return { x: aqui.x, z: aqui.z, rumbo, camiones };
  }
  return null;
}

/** Un chorro: de dónde sale, dónde cae y cuánto sube sobre la recta que los une. */
export interface Chorro {
  readonly de: { readonly x: number; readonly y: number; readonly z: number };
  readonly a: { readonly x: number; readonly y: number; readonly z: number };
  readonly sube: number;
}

/**
 * **Los chorros del arco**: cada uno sale del monitor de su camión, cruza por
 * encima del eje a `altoDelArco` y cae al otro lado, donde está el otro
 * camión. Con dos, los dos chorros se cruzan en lo alto y se ve un arco solo,
 * que es como se ve de verdad.
 */
export function chorrosDelArco(
  sitio: SitioDelArco,
  envergadura: number,
  suelo: (x: number, z: number) => number,
): readonly Chorro[] {
  const arriba = suelo(sitio.x, sitio.z) + altoDelArco(envergadura);
  return sitio.camiones.map((c) => {
    const de = monitorDe(c);
    const ax = 2 * sitio.x - de.x;
    const az = 2 * sitio.z - de.z;
    const a = { x: ax, y: suelo(ax, az), z: az };
    // En la mitad del recorrido, encima del eje: la recta pasa por la media.
    return { de, a, sube: arriba - (de.y + a.y) / 2 };
  });
}

/** Cuántos puntos lleva cada chorro. */
export const PUNTOS_POR_CHORRO = 2400;
/** Lo que tarda el agua en ir de punta a punta, s: lo de un tiro de ochenta metros. */
const VUELO = 3.2;

const VERTICE = /* glsl */ `
attribute float aFase;
attribute float aChorro;
attribute vec3 aAzar;
uniform float uTiempo;
uniform vec3 uDe0;
uniform vec3 uA0;
uniform float uSube0;
uniform vec3 uDe1;
uniform vec3 uA1;
uniform float uSube1;
uniform float uFrente;
uniform float uCola;
uniform float uPx;
uniform float uChorros;
varying float vAlfa;
void main() {
  float s = fract(aFase + uTiempo / ${VUELO.toFixed(1)});
  bool uno = aChorro > 0.5;
  vec3 de = uno ? uDe1 : uDe0;
  vec3 a = uno ? uA1 : uA0;
  float sube = uno ? uSube1 : uSube0;
  vec3 p = mix(de, a, s);
  p.y += 4.0 * sube * s * (1.0 - s);
  // El chorro sale de la boca como una cuerda y se abre al caer.
  float abre = 0.08 + 1.7 * s * s;
  p += aAzar * abre;
  // Y lo que se suelta del chorro cae un poco más que él: la llovizna de debajo.
  p.y -= max(aAzar.y, 0.0) * 5.0 * s * s;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  // Llega el frente al abrir y se va la cola al cerrar.
  float hay = step(s, uFrente) * step(uCola, s) * step(aChorro + 0.5, uChorros);
  float tam = mix(0.28, 0.95, s);
  // Lo que no está, con tamaño cero: ni se rasteriza.
  gl_PointSize = hay * clamp(tam * uPx / max(-mv.z, 0.1), 1.0, 32.0);
  /*
   * El chorro, blanco y prieto en la subida; al bajar se deshace en llovizna,
   * que casi no se ve. Si llegara al suelo entero, al lado del otro camión
   * haría una nube que parece humo, y un camión de bomberos echando humo no
   * es lo que se quiere enseñar.
   */
  vAlfa = hay * smoothstep(0.0, 0.02, s) * (1.0 - smoothstep(0.6, 0.9, s)) * mix(0.95, 0.5, s);
}
`;

const FRAGMENTO = /* glsl */ `
uniform vec3 uColor;
uniform float uLuz;
varying float vAlfa;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = dot(c, c) * 4.0;
  if (r > 1.0) discard;
  gl_FragColor = vec4(uColor * uLuz, vAlfa * (1.0 - r));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** El agua del arco, con sus camiones aparte (`Bomberos`). */
export class ArcoDeAgua {
  readonly grupo = new Group();
  private readonly material: ShaderMaterial;
  private reloj = 0;
  /** Desde cuándo está abierto o cerrado, s del reloj del arco. */
  private abierto: number | null = null;
  private cerrado: number | null = null;

  constructor() {
    this.grupo.name = "arco-de-agua";
    this.grupo.visible = false;
    const n = PUNTOS_POR_CHORRO * 2;
    const fase = new Float32Array(n);
    const chorro = new Float32Array(n);
    const azar = new Float32Array(n * 3);
    // Siempre el mismo reparto: el agua no cambia de una vez a otra.
    let semilla = 143;
    const rnd = (): number => {
      semilla = (semilla * 16807) % 2147483647;
      return semilla / 2147483647;
    };
    for (let i = 0; i < n; i++) {
      fase[i] = rnd();
      chorro[i] = i < PUNTOS_POR_CHORRO ? 0 : 1;
      // Un reparto casi normal: el agua va en el centro del chorro y se deshilacha por fuera.
      azar[i * 3] = (rnd() + rnd() + rnd() - 1.5) / 1.5;
      azar[i * 3 + 1] = (rnd() + rnd() + rnd() - 1.5) / 1.5;
      azar[i * 3 + 2] = (rnd() + rnd() + rnd() - 1.5) / 1.5;
    }
    const geo = new BufferGeometry();
    // La posición la pone el sombreador; esto solo da el número de puntos.
    geo.setAttribute("position", new Float32BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute("aFase", new Float32BufferAttribute(fase, 1));
    geo.setAttribute("aChorro", new Float32BufferAttribute(chorro, 1));
    geo.setAttribute("aAzar", new Float32BufferAttribute(azar, 3));
    this.material = new ShaderMaterial({
      vertexShader: VERTICE,
      fragmentShader: FRAGMENTO,
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      uniforms: {
        uTiempo: { value: 0 },
        uDe0: { value: new Vector3() },
        uA0: { value: new Vector3() },
        uSube0: { value: 0 },
        uDe1: { value: new Vector3() },
        uA1: { value: new Vector3() },
        uSube1: { value: 0 },
        uFrente: { value: 0 },
        uCola: { value: 0 },
        uPx: { value: 400 },
        uChorros: { value: 2 },
        uColor: { value: new Color(0xf3f8fc) },
        uLuz: { value: 1 },
      },
    });
    const puntos = new Points(geo, this.material);
    puntos.name = "arco-de-agua";
    // Los puntos se mueven en el sombreador: la caja de la geometría no dice nada.
    puntos.frustumCulled = false;
    this.grupo.add(puntos);
  }

  /** Si está puesto: los chorros colocados, corra el agua o no. */
  get puesto(): boolean {
    return this.grupo.visible;
  }

  /** Si el agua corre ahora. */
  get corriendo(): boolean {
    return this.grupo.visible && this.abierto !== null && this.cerrado === null;
  }

  /** Los chorros en su sitio, todavía sin agua. */
  poner(chorros: readonly Chorro[]): void {
    const u = this.material.uniforms;
    const [c0, c1] = [chorros[0], chorros[1] ?? null];
    if (!c0) return this.quitar();
    u.uDe0!.value.set(c0.de.x, c0.de.y, c0.de.z);
    u.uA0!.value.set(c0.a.x, c0.a.y, c0.a.z);
    u.uSube0!.value = c0.sube;
    // Con un camión solo, el segundo chorro no se dibuja (`uChorros`).
    u.uChorros!.value = c1 ? 2 : 1;
    const otro = c1 ?? c0;
    u.uDe1!.value.set(otro.de.x, otro.de.y, otro.de.z);
    u.uA1!.value.set(otro.a.x, otro.a.y, otro.a.z);
    u.uSube1!.value = otro.sube;
    this.abierto = null;
    this.cerrado = null;
    u.uFrente!.value = 0;
    u.uCola!.value = 0;
    this.grupo.visible = true;
  }

  /** Que corra el agua: el frente sale del monitor y llega al otro lado en lo que tarda. */
  abrir(): void {
    if (!this.grupo.visible || this.corriendo) return;
    this.abierto = this.reloj;
    this.cerrado = null;
  }

  /** Que deje de correr: la cola sale de la boca y el último agua cae. */
  cerrar(): void {
    if (!this.corriendo) return;
    this.cerrado = this.reloj;
  }

  quitar(): void {
    this.grupo.visible = false;
    this.abierto = null;
    this.cerrado = null;
  }

  /**
   * El paso: la hora del agua y por dónde van el frente y la cola. `px` son
   * los píxeles que mide un metro a un metro de la cámara —el alto del lienzo
   * por la escala vertical de la proyección, a la mitad—, para que una gota
   * mida lo mismo en un teléfono que en un portátil. Y `sol`, la altura del
   * sol (la `y` de su dirección): el agua no da luz, la recibe, y de noche no
   * puede verse blanca.
   */
  paso(dt: number, px: number, sol: number): void {
    if (!this.grupo.visible) return;
    this.reloj += dt;
    const u = this.material.uniforms;
    u.uLuz!.value = Math.min(1, Math.max(0.22, 0.3 + sol * 3));
    u.uTiempo!.value = this.reloj % 3600;
    u.uPx!.value = px;
    u.uFrente!.value = this.abierto === null ? 0 : Math.min(1, (this.reloj - this.abierto) / VUELO);
    u.uCola!.value = this.cerrado === null ? 0 : Math.min(1.01, (this.reloj - this.cerrado) / VUELO);
  }
}

/**
 * **El aire de las gafas de física**: los torbellinos de punta y las líneas
 * del aire que baja detrás del ala (#40, tercera parte).
 *
 * Como las flechas, no calcula nada: recibe lo que el modelo ya contó —la
 * estela de este avión ahora (`torbellinosDelAvion`) y el ángulo inducido del
 * paso (`Fuerzas.aireQueBaja`)— y lo coloca. Y no rehace ninguna malla: las
 * dos están hechas una vez, como una lista de puntos sin sitio (a lo largo, en
 * qué hebra, alrededor del tubo), y **el sombreador** las dobla en cada imagen
 * con media docena de números. Cambiar de velocidad o de peso es cambiar esos
 * números, sin subir nada a la tarjeta. Cuatro dibujos en total: cada malla
 * con su contorno oscuro, como las flechas, para que se lea sobre el cielo y
 * sobre el campo.
 *
 * Todo va en **los ejes del aire**, puestos en el ala: x hacia el ala
 * derecha, y hacia arriba del avión y z hacia atrás **por donde se va el
 * aire**, que con ángulo de ataque no es el eje del avión sino la línea de la
 * cuña. Detrás del ala es por donde se va el aire, y por ahí se va la estela.
 *
 * ## Lo que se mueve, y a qué velocidad
 *
 * Las rayitas que corren por las líneas y por las hebras de los torbellinos
 * son aire: se van hacia atrás a la velocidad del avión por el aire y, en el
 * torbellino, giran lo que gira el aire en el borde del núcleo. No es una
 * animación aparte: una hebra de humo soltada en la punta haría eso. Lo único
 * que se elige es cada cuánto se suelta una rayita (`CADA`), como quien suelta
 * humo a golpes.
 */

import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  FrontSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
  type IUniform,
  type Side,
} from "three";
import { NUCLEO_DIBUJADO, type Torbellinos } from "../flight/gafas-de-fisica";

/**
 * El aire que baja, celeste como la sustentación, que es su otra mitad; los
 * torbellinos, del mismo aire pero más claros, casi el blanco con el que se
 * ven de verdad en las puntas un día húmedo, para que no se confundan con las
 * líneas. El contorno, el negro de la pantalla de la cabina.
 */
const COLOR_DEL_AIRE = 0x6fcff5;
const COLOR_DEL_TORBELLINO = 0xd2f1fc;
const CONTORNO = 0x0b0d10;

/** Cada cuánto se suelta una rayita de aire, s. A sesenta imágenes, siete por rayita. */
export const CADA = 0.12;

/**
 * Lo largo de la estela dibujada, en envergaduras: detrás se apaga. La de
 * verdad dura minutos; ésta se apaga antes de llegar a la cámara de detrás, que
 * va a 1,6 envergaduras, para que no le pase por delante.
 */
const LARGO_DE_LA_ESTELA = 1.4;
/** Lo que tarda en enrollarse la hoja de la punta hasta su sitio, en envergaduras (la e de una exponencial). */
const SE_ENROLLA_EN = 0.12;
/** Las hebras de humo de cada torbellino: dos, una enfrente de la otra. */
const HEBRAS = 2;
/** Los tramos a lo largo y los lados del tubo. */
const TRAMOS_DEL_TORBELLINO = 120;
const TRAMOS_DE_LA_LINEA = 40;
const LADOS = 6;
/** El grueso de las hebras y de su contorno, en envergaduras: finas al lado de las flechas. */
const GRUESO = 0.0035;
const GRUESO_DEL_CONTORNO = 0.006;

/**
 * Por dónde pasan las líneas del aire que baja, en semienvergaduras desde el
 * centro: dos en cada ala, por dentro de los torbellinos —que están a π/8 de
 * la envergadura, 0,785 semienvergaduras— y fuera del fuselaje.
 */
const ESTACIONES = [0.3, 0.62];
/** Cuánto empiezan delante del ala y cuánto siguen detrás, en envergaduras. */
const DELANTE = 0.35;
const DETRAS = 0.9;

type Uniformes = Record<string, IUniform<number>>;

function uniformes(nombres: readonly string[]): Uniformes {
  const u: Uniformes = {};
  for (const n of nombres) u[n] = { value: 0 };
  return u;
}

/**
 * **Las hebras de los dos torbellinos**: por cada punto, a lo largo (0 en el
 * ala, 1 al final), alrededor del tubo, en qué ángulo se soltó la hebra y de
 * qué lado (+1 el ala derecha).
 */
function hebrasDeLosTorbellinos(): BufferGeometry {
  const filas = TRAMOS_DEL_TORBELLINO + 1;
  const n = 2 * HEBRAS * filas * LADOS;
  const hebra = new Float32Array(n * 4);
  const indices: number[] = [];
  let v = 0;
  for (const lado of [1, -1])
    for (let h = 0; h < HEBRAS; h++) {
      const empieza = v;
      for (let i = 0; i < filas; i++)
        for (let j = 0; j < LADOS; j++, v++)
          hebra.set([i / TRAMOS_DEL_TORBELLINO, (2 * Math.PI * j) / LADOS, (2 * Math.PI * h) / HEBRAS, lado], v * 4);
      tubo(indices, empieza, TRAMOS_DEL_TORBELLINO);
    }
  return geometria(hebra, indices);
}

/** **Las líneas del aire que baja**: a lo largo, alrededor del tubo y por dónde pasan, m (a escala en el sombreador). */
function lineasDelAire(): BufferGeometry {
  const filas = TRAMOS_DE_LA_LINEA + 1;
  const estaciones = ESTACIONES.flatMap((e) => [e, -e]);
  const hebra = new Float32Array(estaciones.length * filas * LADOS * 4);
  const indices: number[] = [];
  let v = 0;
  for (const e of estaciones) {
    const empieza = v;
    for (let i = 0; i < filas; i++)
      for (let j = 0; j < LADOS; j++, v++)
        hebra.set([i / TRAMOS_DE_LA_LINEA, (2 * Math.PI * j) / LADOS, e, 0], v * 4);
    tubo(indices, empieza, TRAMOS_DE_LA_LINEA);
  }
  return geometria(hebra, indices);
}

function tubo(indices: number[], empieza: number, tramos: number): void {
  for (let i = 0; i < tramos; i++)
    for (let j = 0; j < LADOS; j++) {
      const a = empieza + i * LADOS + j;
      const b = empieza + i * LADOS + ((j + 1) % LADOS);
      const c = a + LADOS;
      const d = b + LADOS;
      indices.push(a, c, b, b, c, d);
    }
}

function geometria(hebra: Float32Array, indices: number[]): BufferGeometry {
  const g = new BufferGeometry();
  // Sin sitio: lo pone el sombreador. Three pide una posición, y sirve de cero.
  g.setAttribute("position", new BufferAttribute(new Float32Array((hebra.length / 4) * 3), 3));
  g.setAttribute("aHebra", new BufferAttribute(hebra, 4));
  g.setIndex(indices);
  return g;
}

/*
 * La rayita: el aire que pasa por un punto a `z` metros detrás del ala se
 * soltó hace `z/V` segundos; la fase es cuántas rayitas se han soltado desde
 * entonces, y la mitad de cada vuelta va encendida. Entre rayitas, la hebra
 * se queda a media luz, que se vea por dónde va el aire.
 */
const RAYITA = `
  float rayita = smoothstep(0.4, 0.52, fract(vSuelta)) * (1.0 - smoothstep(0.86, 0.98, fract(vSuelta)));
  diffuseColor.a *= vAlfa * mix(0.38, 1.0, rayita);
`;

/** Los torbellinos: la hélice de cada hebra alrededor de su eje, que va de la punta a la separación de la cuenta. */
const VERTICE_DEL_TORBELLINO = `
  float z = aHebra.x * uLargo;
  float enrollado = 1.0 - exp(-z / uSeEnrolla);
  float lado = aHebra.w;
  float th = aHebra.z + lado * uEnrollado * z;
  vec3 radial = vec3(cos(th), sin(th), 0.0);
  vec3 transformed = vec3(lado * (uPunta - (uPunta - uSeparada) * enrollado), -uBajada * z, z)
    + (uRadio * enrollado) * radial
    + uGrueso * (cos(aHebra.y) * radial + sin(aHebra.y) * vec3(0.0, 0.0, 1.0));
  vSuelta = uFase - z / uTramo + aHebra.z / 6.2831853;
  vAlfa = smoothstep(0.0, 0.03, aHebra.x) * (1.0 - smoothstep(0.4, 1.0, aHebra.x));
`;

/** Las líneas: derechas delante del ala, y detrás, dobladas hacia abajo en una cuerda y luego rectas. */
const VERTICE_DE_LA_LINEA = `
  float z = mix(-uDelante, uDetras, aHebra.x);
  float zp = max(z, 0.0);
  float y = zp < uCuerda ? -uCaida * zp * zp / (2.0 * uCuerda) : -uCaida * (zp - 0.5 * uCuerda);
  vec3 transformed = vec3(aHebra.z * uPunta + uGrueso * cos(aHebra.y), y + uGrueso * sin(aHebra.y), z);
  vSuelta = uFase - z / uTramo;
  vAlfa = smoothstep(0.0, 0.15, aHebra.x) * (1.0 - smoothstep(0.65, 1.0, aHebra.x));
`;

function material(
  color: number,
  side: Side,
  comunes: Uniformes,
  grueso: IUniform<number>,
  vertice: string,
  llave: string,
): MeshBasicMaterial {
  const m = new MeshBasicMaterial({ color, side, transparent: true, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    for (const [n, u] of Object.entries(comunes)) sh.uniforms[n] = u;
    sh.uniforms.uGrueso = grueso;
    const declaradas = Object.keys(comunes)
      .map((n) => `uniform float ${n};`)
      .join("\n");
    sh.vertexShader = sh.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         attribute vec4 aHebra;
         ${declaradas}
         uniform float uGrueso;
         varying float vAlfa;
         varying float vSuelta;`,
      )
      .replace("#include <begin_vertex>", vertice);
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         varying float vAlfa;
         varying float vSuelta;`,
      )
      .replace("#include <alphatest_fragment>", `${RAYITA}\n#include <alphatest_fragment>`);
  };
  // `onBeforeCompile` no entra en la llave de la caché de programas.
  m.customProgramCacheKey = () => llave;
  return m;
}

/** Una malla con su contorno: el contorno, por detrás y más gordo, primero. */
function conContorno(geo: BufferGeometry, comunes: Uniformes, vertice: string, llave: string, tinta: number) {
  const grueso = { value: 0 };
  const gruesoDelContorno = { value: 0 };
  const contorno = new Mesh(geo, material(CONTORNO, BackSide, comunes, gruesoDelContorno, vertice, `${llave}-contorno`));
  const color = new Mesh(geo, material(tinta, FrontSide, comunes, grueso, vertice, llave));
  // Debajo de las flechas (20 y 21), que siguen leyéndose encima.
  contorno.renderOrder = 18;
  color.renderOrder = 19;
  for (const m of [contorno, color]) m.frustumCulled = false;
  const grupo = new Group();
  grupo.add(contorno, color);
  return { grupo, grueso, gruesoDelContorno };
}

const EJE_X = new Vector3(1, 0, 0);

export class AireDeLasGafas {
  readonly grupo = new Group();
  /** Lo que lee el sombreador de los torbellinos. Público para las pruebas. */
  readonly delTorbellino = uniformes([
    "uLargo",
    "uSeEnrolla",
    "uPunta",
    "uSeparada",
    "uRadio",
    "uEnrollado",
    "uBajada",
    "uFase",
    "uTramo",
  ]);
  /** Y el de las líneas: `uCaida` es la tangente del ángulo del aire que baja. */
  readonly deLaLinea = uniformes(["uDelante", "uDetras", "uCuerda", "uCaida", "uPunta", "uFase", "uTramo"]);
  private readonly torbellinos: ReturnType<typeof conContorno>;
  private readonly lineas: ReturnType<typeof conContorno>;
  private readonly geoTorbellinos = hebrasDeLosTorbellinos();
  private readonly geoLineas = lineasDelAire();
  private readonly enElAla = new Vector3();
  private readonly cuna = new Quaternion();

  constructor() {
    this.torbellinos = conContorno(
      this.geoTorbellinos,
      this.delTorbellino,
      VERTICE_DEL_TORBELLINO,
      "gafas-torbellino-1",
      COLOR_DEL_TORBELLINO,
    );
    this.lineas = conContorno(this.geoLineas, this.deLaLinea, VERTICE_DE_LA_LINEA, "gafas-aire-que-baja-1", COLOR_DEL_AIRE);
    this.grupo.add(this.torbellinos.grupo, this.lineas.grupo);
    this.grupo.visible = false;
    this.grupo.name = "gafas-aire";
  }

  /**
   * Lo pone en el ala del avión que está en `desde` con la orientación
   * `orientacion`, girado el ángulo de ataque `alpha` para que la estela se
   * vaya por donde se va el aire. `aireQueBaja` es el ángulo del paso, rad,
   * o `null` si el peldaño no lo enseña; `torbellinos`, los de este avión
   * ahora, o `null` si no deja estela o el peldaño no los enseña. `velocidad`,
   * la del avión por el aire, m/s, y `reloj`, s.
   */
  poner(
    desde: Vector3,
    orientacion: Quaternion,
    avion: { readonly wingSpan: number; readonly chord: number; readonly alturaDelAla: number },
    alpha: number,
    velocidad: number,
    reloj: number,
    aireQueBaja: number | null,
    torbellinos: Torbellinos | null,
  ): void {
    if (aireQueBaja === null && torbellinos === null) {
      this.esconder();
      return;
    }
    const b = avion.wingSpan;
    this.grupo.visible = true;
    this.grupo.position.copy(desde).add(this.enElAla.set(0, avion.alturaDelAla, 0).applyQuaternion(orientacion));
    // El eje z del grupo, hacia atrás por donde se va el aire: el del avión girado −α sobre el ala.
    this.grupo.quaternion.copy(orientacion).multiply(this.cuna.setFromAxisAngle(EJE_X, -alpha));
    const tramo = Math.max(1, velocidad) * CADA;
    const fase = (reloj / CADA) % 1;

    this.lineas.grupo.visible = aireQueBaja !== null;
    if (aireQueBaja !== null) {
      const l = this.deLaLinea;
      l.uDelante!.value = DELANTE * b;
      l.uDetras!.value = DETRAS * b;
      l.uCuerda!.value = avion.chord;
      l.uCaida!.value = Math.tan(aireQueBaja);
      l.uPunta!.value = b / 2;
      l.uFase!.value = fase;
      l.uTramo!.value = tramo;
      this.lineas.grueso.value = GRUESO * b;
      this.lineas.gruesoDelContorno.value = GRUESO_DEL_CONTORNO * b;
    }

    this.torbellinos.grupo.visible = torbellinos !== null;
    if (torbellinos !== null) {
      const t = this.delTorbellino;
      t.uLargo!.value = LARGO_DE_LA_ESTELA * b;
      t.uSeEnrolla!.value = SE_ENROLLA_EN * b;
      t.uPunta!.value = b / 2;
      t.uSeparada!.value = torbellinos.separacion / 2;
      t.uRadio!.value = torbellinos.nucleo * NUCLEO_DIBUJADO;
      t.uEnrollado!.value = torbellinos.enrollado;
      t.uBajada!.value = torbellinos.bajada;
      t.uFase!.value = fase;
      t.uTramo!.value = tramo;
      this.torbellinos.grueso.value = GRUESO * b;
      this.torbellinos.gruesoDelContorno.value = GRUESO_DEL_CONTORNO * b;
    }
  }

  esconder(): void {
    this.grupo.visible = false;
  }

  dispose(): void {
    this.geoTorbellinos.dispose();
    this.geoLineas.dispose();
    this.grupo.traverse((o) => {
      if (o instanceof Mesh) (o.material as MeshBasicMaterial).dispose();
    });
  }
}

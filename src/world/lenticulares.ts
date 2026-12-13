/**
 * **Las nubes de la onda de montaña**: las lenticulares, lisas, de borde
 * nítido y quietas encima de las crestas de la onda mientras el viento pasa a
 * través de ellas. Son las que busca el piloto de vuelo a vela para encontrar
 * la onda (#35, H254), y la que se ve desde toda Tenerife encima del Teide,
 * el «sombrero».
 *
 * ## Dónde se forma
 *
 * Donde el aire que la onda sube llega a saturarse. La línea de corriente que
 * venía a la altura `z₀` sube `η` (`OndasDeMontana.desplazamiento`), y el aire
 * que sube se enfría por la adiabática seca mientras su punto de rocío baja
 * mucho menos: la diferencia entre los dos se cierra a unos 8 K por
 * kilómetro, **125 m de subida por cada grado** que el aire tenía de
 * diferencia entre temperatura y rocío. Es la misma cuenta del nivel de
 * condensación de las térmicas (`nivelDeCondensacion`). Así que hay nube donde
 * `η ≥ 125 · (T − Td)` del aire de esa capa: en las crestas de la onda, y no
 * en sus valles, donde el aire ha bajado y se ha secado.
 *
 * ## La humedad de arriba, del parte
 *
 * El parte da la temperatura y el rocío **en el suelo**, y eso dice cuánta
 * agua lleva el aire de abajo hasta la base de sus cúmulos, que ya están
 * (`world/cumulos.ts`); del aire de encima no dice nada. Lo que sí dice del
 * aire de arriba son **sus capas de nubes**: cada `FEW`, `SCT` o `BKN` es
 * aire que a esa altura llega a saturarse en parte del cielo. Es, además,
 * como se ven las lenticulares en un parte de verdad: una capa más, con su
 * base, y en los partes de Estados Unidos con `ACSL` en las observaciones
 * (FAA-H-8083-28, *Aviation Weather Handbook*).
 *
 * Cuánta humedad tiene la capa sale de cuánto tapa, con la relación entre la
 * nube que hay en una caja y la humedad media de la caja de los modelos de
 * tiempo (Sundqvist, Berge y Kristjánsson, *Mon. Wea. Rev.* 117, 1989; la
 * resume Tompkins, *The parametrization of cloud cover*, ECMWF, 2005):
 * `C = 1 − √((1 − HR)/(1 − HRc))`, vuelta del revés. Con `FEW`, `SCT` y
 * `BKN` en planta (`EN_PLANTA`) y `HRc` = 0,85, la de 700 hPa, la capa tiene
 * de media el 88, el 94 y el 98 %, y a cero grados hay que subirla 210, 110 y
 * 40 m para que sature. El día de sombrero del 28-11-2017, el sondeo de
 * Güímar daba a la altura de la cima el 83 % y 2,6 K entre la temperatura y
 * el rocío, 325 m de subida, con el viento de 253° a 21 m/s.
 *
 * Y lo dicen los dos manuales de la FAA: la onda puede estar entera sin una
 * nube, y si hay nube depende de la humedad a cada altura (FAA-H-8083-13B,
 * p. 9-20; FAA-H-8083-28, 16.2.7 y A.2.1.1).
 *
 * ## El aire que llega
 *
 * Lejos del monte la línea de corriente no ha subido: es el aire que llega,
 * con la humedad que dice el parte. En la rejilla de la onda, que da la vuelta
 * por el borde, ahí queda algo —la isla, sus vecinas y sus imágenes al otro
 * lado del borde, en las ondulaciones más largas, lo que peor sale en la
 * prueba de Queney de `ondas.test.ts`—, así que se mide como la mediana de lo
 * mirado, que es casi todo mar, y se quita. Medido con el sombrero del Teide
 * (`scripts/ver-lenticulares.mjs`): sin quitarla, el aire sobre el mar salía
 * subido de 100 a 300 m a 3666 m, y había una nube de casi cien kilómetros
 * encima del mar.
 *
 * **Qué capas cuentan**: las que no son la de los cúmulos (`cumulosDelParte`),
 * que es aire de la capa de mezcla y ya tiene su nube; y no la `OVC`, que es
 * el cielo tapado de la capa del parte. Un parte sin capas por encima —seco,
 * o con `CAVOK` y `NSC`, que callan lo de arriba— no da ninguna: sin humedad
 * que se sepa, no se inventa una nube.
 *
 * ## Cómo es
 *
 * Una lente por nube, blanca y con la luz del sol de la escena, como los
 * cúmulos, y algo de la del cielo para que la panza sea gris y no negra:
 * opaca, lisa y con el borde nítido —«en forma de lente o de almendra, a
 * menudo muy alargada y con el contorno bien definido», el *Atlas
 * Internacional de Nubes* de la OMM—. Alargada a lo largo de la cresta, con
 * el grosor de la capa húmeda que sube, y quieta: la onda está quieta
 * respecto al suelo, así que la nube también, y el aire pasa a través de ella
 * (FAA-H-8083-28, A.2.1.1). Una mancha más ancha de ocho kilómetros va en
 * varias lentes, una por cuadro. Con varias capas húmedas, varias lentes una
 * encima de otra, la «pila de platos».
 *
 * ## Lo que cuesta
 *
 * Se buscan **una vez por campo de la onda**, cuando se acaba de hacer, en
 * una rejilla de un kilómetro y 120 de lado alrededor de su centro, a trozos
 * de una altura de la capa por fotograma: medido en Node, unos 2,2 ms cada
 * trozo y 7 ms una capa entera (la primera vez, sin compilar, 6,5 el primer
 * trozo). En cada fotograma, solo cuánto está el ojo dentro de una, como con
 * los cúmulos. Dibujadas, treinta y dos lentes como mucho de 1280 triángulos,
 * en una llamada.
 */

import {
  Color,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector2,
  Vector3,
} from "three";
import type { Meteo } from "./meteo";
import { cumulosDelParte, EN_PLANTA } from "./cumulos";

/**
 * **Lo que hay que subir el aire por cada grado de diferencia entre su
 * temperatura y su rocío** para saturarlo, m/K: lo que se cierra esa
 * diferencia al subir, 9,8 − 1,8 = 8 K/km. La misma de `nivelDeCondensacion`.
 */
export const SUBIDA_POR_GRADO = 125;

/**
 * **La humedad relativa a la que empieza a haber nube** en una caja de un
 * modelo de tiempo, `HRc` de Sundqvist y otros (1989): la de 700 hPa, a la
 * altura de la cima del Teide, de Liu y otros (*Geosci. Model Dev.* 14,
 * 2021, ec. 3), que la ponen en 0,95 en el suelo, 0,85 a 700 hPa y 0,99 a
 * 200 hPa. Ver la cabecera.
 */
export const HUMEDAD_CRITICA = 0.85;

/**
 * **El grosor de la capa húmeda** alrededor de la base que da el parte, m: el
 * de un altocúmulo lenticular, que según el *Atlas Internacional de Nubes* de
 * la OMM (2.5.2.4.3) «no suele pasar de 200 m», aunque el orográfico puede
 * ser mucho más grueso.
 */
export const GROSOR_DE_LA_CAPA = 200;

/** Cuántas lentes como mucho: las más grandes. */
export const CUANTAS_LENTICULARES = 32;
/** El lado de lo que se dibuja como una lente, m: más ancha, la mancha va en varias. */
const TESELA = 8000;
/** Hasta dónde se buscan desde el centro de la onda, m, y cada cuánto. */
const RADIO_DE_BUSQUEDA = 60000;
const PASO_DE_BUSQUEDA = 1000;
/** A cuántas alturas dentro de la capa húmeda se mira. */
const SUBNIVELES = 3;
/** Lo menos que mide una lente de grosor, de lado a lado, m. */
const GROSOR_MINIMO = 120;

/**
 * **La humedad media de una capa con esta nube**, de 0 a 1: la relación de
 * Sundqvist, `C = 1 − √((1 − HR)/(1 − HRc))`, despejada.
 */
export function humedadDeLaCapa(cobertura: number): number {
  const c = Math.min(1, Math.max(0, cobertura));
  return 1 - (1 - HUMEDAD_CRITICA) * (1 - c) * (1 - c);
}

/**
 * **La diferencia entre la temperatura y el rocío**, K, del aire a `t` °C y
 * con esta humedad relativa: la fórmula de Magnus con los coeficientes de
 * Alduchov y Eskridge (*J. Appl. Meteor.* 35, 1996).
 */
export function depresionDelRocio(t: number, humedad: number): number {
  if (!(humedad < 1)) return 0;
  const a = 17.625;
  const b = 243.04;
  const g = Math.log(Math.max(1e-3, humedad)) + (a * t) / (b + t);
  return t - (b * g) / (a - g);
}

/** Una capa de aire húmedo: entre qué alturas, m sobre el agua, y cuánto hay que subirla para que sature. */
export interface CapaHumeda {
  readonly abajo: number;
  readonly arriba: number;
  /** m. */
  readonly subida: number;
}

/**
 * **Las capas húmedas que dice el parte**, m sobre el agua. Ver «La humedad
 * de arriba, del parte» y «Qué capas cuentan» en la cabecera.
 *
 * `cota` es la del campo sobre el agua, para pasar las bases del parte a
 * alturas; `temperaturaA`, la del aire del día a cada altura sobre el agua,
 * °C; `librar`, lo de `cumulosDelParte`.
 */
export function capasHumedasDelParte(
  meteo: Meteo | null | undefined,
  cota: number,
  temperaturaA: (altura: number) => number,
  librar = 0,
): CapaHumeda[] {
  if (!meteo?.capas) return [];
  const deLosCumulos = cumulosDelParte(meteo, librar);
  const capas: CapaHumeda[] = [];
  for (const capa of meteo.capas) {
    if (capa.cantidad === "OVC") continue;
    if (deLosCumulos && capa.baseM === deLosCumulos.base) continue;
    const base = cota + capa.baseM;
    const humedad = humedadDeLaCapa(EN_PLANTA[capa.cantidad]);
    capas.push({
      abajo: base - GROSOR_DE_LA_CAPA / 2,
      arriba: base + GROSOR_DE_LA_CAPA / 2,
      subida: SUBIDA_POR_GRADO * depresionDelRocio(temperaturaA(base), humedad),
    });
  }
  return capas;
}

/** Una lenticular: su centro, m (y sobre el agua), sus tres semiejes y hacia dónde va la cresta. */
export interface Lenticular {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** A lo largo de la cresta, m. */
  readonly largo: number;
  /** A lo largo del viento, m. */
  readonly ancho: number;
  /** De arriba abajo, m. */
  readonly grosor: number;
  /** El ángulo del eje largo, de +X hacia −Z, rad. */
  readonly giro: number;
  /** Cuánto pasa la subida de la que satura en lo más alto de la cresta, m. Para el banco. */
  readonly sobra: number;
}

/**
 * **Las lenticulares de un campo de la onda**: donde el aire de cada capa
 * húmeda sube, sobre el aire que llega, lo que lo satura. `subeLaLinea` es
 * `desplazamiento` de la onda, m, a cada altura sobre el agua. Cada mancha de la rejilla donde satura es
 * una nube; su sitio, su tamaño y su giro salen de los momentos de la mancha,
 * y su altura, de donde quedan el aire de abajo y el de arriba de la capa
 * después de subir.
 */
export function buscarLenticulares(
  subeLaLinea: (x: number, z: number, altura: number) => number,
  centro: { readonly x: number; readonly z: number },
  capas: readonly CapaHumeda[],
  radio = RADIO_DE_BUSQUEDA,
  paso = PASO_DE_BUSQUEDA,
): Lenticular[] {
  const busca = buscandoLenticulares(subeLaLinea, centro, capas, radio, paso);
  for (;;) {
    const r = busca.next();
    if (r.done) return r.value;
  }
}

/**
 * **Lo mismo, a trozos**: se para después de cada altura de cada capa, unos
 * pocos milisegundos, para repartirla entre fotogramas como la onda.
 */
export function* buscandoLenticulares(
  subeLaLinea: (x: number, z: number, altura: number) => number,
  centro: { readonly x: number; readonly z: number },
  capas: readonly CapaHumeda[],
  radio = RADIO_DE_BUSQUEDA,
  paso = PASO_DE_BUSQUEDA,
): Generator<void, Lenticular[]> {
  const lado = 2 * Math.round(radio / paso) + 1;
  const celdas = lado * lado;
  const x0 = centro.x - Math.floor(lado / 2) * paso;
  const z0 = centro.z - Math.floor(lado / 2) * paso;
  const sobra = new Float32Array(celdas);
  const alto = new Float32Array(celdas);
  const bajo = new Float32Array(celdas);
  const marca = new Int32Array(celdas);
  const cola = new Int32Array(celdas);
  const etas = new Float32Array(celdas);
  const orden = new Float32Array(celdas);
  const todas: Lenticular[] = [];
  /** Una lente con las celdas `lista[desde..hasta)`: su sitio, sus ejes y su giro, de sus momentos. */
  const lente = (lista: ArrayLike<number>, desde: number, hasta: number): void => {
    let n = 0;
    let sx = 0;
    let sz = 0;
    let sxx = 0;
    let szz = 0;
    let sxz = 0;
    let arriba = -Infinity;
    let abajo = Infinity;
    let mas = 0;
    for (let p = desde; p < hasta; p++) {
      const q = lista[p]!;
      const i = q % lado;
      const j = (q - i) / lado;
      n++;
      sx += i;
      sz += j;
      sxx += i * i;
      szz += j * j;
      sxz += i * j;
      arriba = Math.max(arriba, alto[q]!);
      abajo = Math.min(abajo, bajo[q]!);
      mas = Math.max(mas, sobra[q]!);
    }
    const mx = sx / n;
    const mz = sz / n;
    const cxx = sxx / n - mx * mx;
    const czz = szz / n - mz * mz;
    const cxz = sxz / n - mx * mz;
    // Los ejes: para una elipse llena, la varianza es el semieje al cuadrado entre cuatro.
    const media = (cxx + czz) / 2;
    const raiz = Math.sqrt(Math.max(0, ((cxx - czz) / 2) ** 2 + cxz * cxz));
    const l1 = media + raiz;
    const l2 = Math.max(0, media - raiz);
    const angulo = 0.5 * Math.atan2(2 * cxz, cxx - czz);
    todas.push({
      x: x0 + mx * paso,
      z: z0 + mz * paso,
      y: (arriba + abajo) / 2,
      largo: (2 * Math.sqrt(l1) + 0.5) * paso,
      ancho: (2 * Math.sqrt(l2) + 0.5) * paso,
      grosor: Math.max(GROSOR_MINIMO, arriba - abajo) / 2,
      giro: -angulo,
      sobra: mas,
    });
  };
  for (const capa of capas) {
    sobra.fill(-Infinity);
    alto.fill(-Infinity);
    bajo.fill(Infinity);
    marca.fill(0);
    for (let k = 0; k < SUBNIVELES; k++) {
      const h = capa.abajo + ((k + 0.5) / SUBNIVELES) * (capa.arriba - capa.abajo);
      for (let j = 0; j < lado; j++) {
        const z = z0 + j * paso;
        for (let i = 0; i < lado; i++) etas[j * lado + i] = subeLaLinea(x0 + i * paso, z, h);
      }
      /*
       * **El aire que llega, de referencia**: lejos del monte la línea de
       * corriente no ha subido, y la mayor parte de lo que se mira es mar sin
       * monte debajo. Ver «El aire que llega» en la cabecera.
       */
      orden.set(etas);
      orden.sort();
      const fondo = orden[orden.length >> 1]!;
      for (let j = 0; j < lado; j++) {
        for (let i = 0; i < lado; i++) {
          const q = j * lado + i;
          const eta = etas[q]! - fondo;
          const s = eta - capa.subida;
          if (!(s > 0)) continue;
          if (s > sobra[q]!) sobra[q] = s;
          if (h + eta > alto[q]!) alto[q] = h + eta;
          if (h + eta < bajo[q]!) bajo[q] = h + eta;
        }
      }
      yield;
    }
    // Cada mancha, por relleno de cuatro vecinos.
    let etiqueta = 0;
    for (let q0 = 0; q0 < celdas; q0++) {
      if (!(sobra[q0]! > 0) || marca[q0]) continue;
      etiqueta++;
      let fin = 0;
      cola[fin++] = q0;
      marca[q0] = etiqueta;
      for (let p = 0; p < fin; p++) {
        const q = cola[p]!;
        const i = q % lado;
        const j = (q - i) / lado;
        const vecinos = [i > 0 ? q - 1 : -1, i < lado - 1 ? q + 1 : -1, j > 0 ? q - lado : -1, j < lado - 1 ? q + lado : -1];
        for (const v of vecinos) {
          if (v < 0 || marca[v] || !(sobra[v]! > 0)) continue;
          marca[v] = etiqueta;
          cola[fin++] = v;
        }
      }
      if (fin < 2) continue;
      /*
       * **Una mancha más ancha que una lente se dibuja en lentes**, una por
       * cuadro de `TESELA`: el *Atlas Internacional de Nubes* de la OMM dice
       * del altocúmulo lenticular que es «una sola pieza, en general lisa» o
       * «elementos pequeños, muy juntos» (2.3.4.2.2). Una lente de cuarenta
       * kilómetros encima de media isla no se reconoce como lenticular.
       */
      let iMin = lado;
      let iMax = 0;
      let jMin = lado;
      let jMax = 0;
      for (let p = 0; p < fin; p++) {
        const q = cola[p]!;
        const i = q % lado;
        const j = (q - i) / lado;
        iMin = Math.min(iMin, i);
        iMax = Math.max(iMax, i);
        jMin = Math.min(jMin, j);
        jMax = Math.max(jMax, j);
      }
      const t = Math.max(2, Math.round(TESELA / paso));
      if (iMax - iMin < t && jMax - jMin < t) {
        lente(cola, 0, fin);
        continue;
      }
      const grupos = new Map<number, number[]>();
      for (let p = 0; p < fin; p++) {
        const q = cola[p]!;
        const i = q % lado;
        const j = (q - i) / lado;
        const k = Math.floor((j - jMin) / t) * lado + Math.floor((i - iMin) / t);
        const g = grupos.get(k);
        if (g) g.push(q);
        else grupos.set(k, [q]);
      }
      for (const g of grupos.values()) if (g.length >= 2) lente(g, 0, g.length);
    }
  }
  todas.sort((a, b) => b.largo * b.ancho - a.largo * a.ancho);
  return todas.slice(0, CUANTAS_LENTICULARES);
}

/**
 * **La lente**: de perfil, `(1 − r²)^¾` por arriba y un poco más plana por
 * abajo, con el borde afilado pero no de canto: mil doscientas ochenta caras.
 * Se estira en cada nube con sus tres semiejes.
 */
function geometriaDeLaLente(): LatheGeometry {
  const puntos: Vector2[] = [];
  const pasos = 10;
  const perfil = (r: number): number => Math.pow(Math.max(0, 1 - r * r), 0.75);
  // De abajo arriba, para que las caras miren afuera; de −1 a 1, con el borde a −0,2.
  for (let k = 0; k <= pasos; k++) {
    const r = Math.sin(((k / pasos) * Math.PI) / 2);
    puntos.push(new Vector2(r, -0.2 - 0.8 * perfil(r)));
  }
  for (let k = pasos - 1; k >= 0; k--) {
    const r = Math.sin(((k / pasos) * Math.PI) / 2);
    puntos.push(new Vector2(r, -0.2 + 1.2 * perfil(r)));
  }
  return new LatheGeometry(puntos, 32);
}

export class Lenticulares {
  readonly malla: InstancedMesh;
  /** Las de ahora. */
  lista: readonly Lenticular[] = [];
  /** Cuánto está el ojo dentro de una, de 0 a 1. Ver `paso`. */
  enElOjo = 0;
  private readonly matriz = new Matrix4();
  private readonly sitio = new Vector3();
  private readonly escala = new Vector3();
  private readonly giro = new Quaternion();
  private readonly arriba = new Vector3(0, 1, 0);
  /** El nivel del agua en la escena, m. */
  private nivel = 0;

  constructor() {
    /*
     * Con algo de luz propia, la del cielo que la rodea: vista desde debajo
     * una lenticular es «blanca, o blanca y gris» (OMM), no la panza negra
     * que deja la luz del sol sola en una lente tan plana.
     */
    const material = new MeshLambertMaterial({ color: new Color(0xffffff), emissive: new Color(0x5a6470) });
    this.malla = new InstancedMesh(geometriaDeLaLente(), material, CUANTAS_LENTICULARES);
    this.malla.count = 0;
    this.malla.frustumCulled = false;
    this.malla.name = "lenticulares";
  }

  /** Pone estas, con `nivel` el del agua en la escena. Se llama una vez por campo de la onda. */
  poner(lista: readonly Lenticular[], nivel: number): void {
    this.lista = lista;
    const malla = this.malla;
    let k = 0;
    for (const l of lista) {
      if (k >= CUANTAS_LENTICULARES) break;
      this.sitio.set(l.x, l.y + nivel, l.z);
      this.giro.setFromAxisAngle(this.arriba, l.giro);
      this.escala.set(l.largo, l.grosor, l.ancho);
      this.matriz.compose(this.sitio, this.giro, this.escala);
      malla.setMatrixAt(k++, this.matriz);
    }
    malla.count = k;
    malla.instanceMatrix.needsUpdate = true;
    this.nivel = nivel;
  }

  /**
   * **Cuánto está el ojo dentro de una**, de 0 a 1: entra en el mismo blanco
   * que los cúmulos y la capa. Cada fotograma, con las treinta y dos como mucho.
   */
  paso(ojo: { readonly x: number; readonly y: number; readonly z: number }): void {
    let dentro = 0;
    for (const l of this.lista) {
      const dx = ojo.x - l.x;
      const dz = ojo.z - l.z;
      const c = Math.cos(l.giro);
      const s = Math.sin(l.giro);
      // En los ejes de la lente: +X a lo largo de la cresta.
      const a = (dx * c - dz * s) / l.largo;
      const b = (dx * s + dz * c) / l.ancho;
      const y = (ojo.y - this.nivel - l.y) / l.grosor;
      const d = a * a + b * b + y * y;
      if (d < 1) dentro = Math.max(dentro, Math.min(1, (1 - d) / 0.2));
    }
    this.enElOjo = dentro;
  }
}

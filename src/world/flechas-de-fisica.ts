/**
 * **Las flechas de las gafas de física**, sobre el avión y desde fuera (#40).
 *
 * No calculan nada: reciben las fuerzas del modelo ya puestas a escala
 * (`flechasDelAvion` en `flight/gafas-de-fisica.ts`) y las colocan. Cuatro
 * flechas de dos piezas —el palo y la punta— con su contorno oscuro, para que
 * se lean igual sobre el cielo que sobre el campo: dieciséis mallas de material
 * plano, sin luz ni sombra, que cuestan lo que cuesta nada.
 *
 * Se dibujan **por encima del avión** (sin prueba de profundidad): salen del
 * centro de gravedad, que está dentro del fuselaje, y el peso tapado por el ala
 * alta no se vería. Y en la pasada de lo transparente, aunque sean opacas: es la
 * última, y así no les pinta encima ni el disco de la hélice ni una nube.
 *
 * Los colores no son ninguno de los que ya significan algo en la cabina (ni el
 * verde, ni el ámbar, ni el rojo, ni el magenta): la sustentación, celeste, del
 * aire; el peso, tierra; el empuje, blanco, y la resistencia, gris.
 */

import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
  type Material,
} from "three";
import { ARCO_DE_DENTRO, ARCO_HASTA, type ArcosDelCabeceo, type Flecha } from "../flight/gafas-de-fisica";

export type NombreDeFuerza = "sustentacion" | "peso" | "empuje" | "resistencia";

const COLORES: Readonly<Record<NombreDeFuerza, number>> = {
  sustentacion: 0x6fcff5,
  peso: 0xc98d52,
  empuje: 0xf2f5f7,
  resistencia: 0xa3abb4,
};

/** El contorno, el negro de la pantalla de la cabina. */
const CONTORNO = 0x0b0d10;

/** Por debajo de esto, m, la flecha no se dibuja: un punto no es una fuerza. */
const MINIMA = 0.05;

const ARRIBA = new Vector3(0, 1, 0);

class UnaFlecha {
  readonly grupo = new Group();
  private readonly palo: Mesh;
  private readonly punta: Mesh;
  private readonly paloBorde: Mesh;
  private readonly puntaBorde: Mesh;

  constructor(color: number, paloGeo: CylinderGeometry, puntaGeo: ConeGeometry, borde: Material) {
    const material = new MeshBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true });
    this.palo = new Mesh(paloGeo, material);
    this.punta = new Mesh(puntaGeo, material);
    this.paloBorde = new Mesh(paloGeo, borde);
    this.puntaBorde = new Mesh(puntaGeo, borde);
    // El contorno primero y el color encima: sin profundidad, manda el orden.
    for (const m of [this.paloBorde, this.puntaBorde]) m.renderOrder = 20;
    for (const m of [this.palo, this.punta]) m.renderOrder = 21;
    for (const m of [this.paloBorde, this.puntaBorde, this.palo, this.punta]) {
      m.frustumCulled = false;
      this.grupo.add(m);
    }
  }

  /** La pone de `largo` metros hacia `hacia` (unitario), con el palo de `grosor` de radio. */
  poner(hacia: Vector3, largo: number, grosor: number): void {
    if (!(largo > MINIMA)) {
      this.grupo.visible = false;
      return;
    }
    this.grupo.visible = true;
    this.grupo.quaternion.setFromUnitVectors(ARRIBA, hacia);
    /*
     * Una flecha corta, más fina: a escala de verdad la resistencia de la
     * avioneta en crucero mide la décima parte del peso, y con el grosor de las
     * largas era una bola en el centro de gravedad, no una flecha.
     */
    grosor = Math.min(grosor, largo / 7);
    const cabeza = Math.min(largo * 0.4, grosor * 5);
    const cuerpo = largo - cabeza;
    const borde = grosor * 0.35;
    this.palo.scale.set(grosor, cuerpo, grosor);
    this.paloBorde.scale.set(grosor + borde, cuerpo, grosor + borde);
    this.punta.position.y = cuerpo;
    this.puntaBorde.position.y = cuerpo - borde;
    this.punta.scale.set(grosor * 2.4, cabeza, grosor * 2.4);
    this.puntaBorde.scale.set(grosor * 2.4 + borde * 1.6, cabeza + borde * 2.2, grosor * 2.4 + borde * 1.6);
  }

  esconder(): void {
    this.grupo.visible = false;
  }
}

/*
 * ── Los arcos de los pares (#40, segunda parte) ──
 *
 * Un par no empuja hacia ningún sitio: hace girar. Se dibuja como se dibuja en
 * cualquier libro, con una flecha curva alrededor del eje sobre el que gira; el
 * de cabeceo, alrededor del eje de las alas y en el plano de simetría, así que
 * se lee de costado y desde detrás se ve de canto, como el ángulo de la cuña.
 *
 * Lo que mide el arco cambia en cada imagen y la malla no se rehace: el tubo
 * está hecho entero, de `ARCO_HASTA` grados, con los índices tramo a tramo, y
 * se corta con `drawRange`. Cambiar eso es cambiar dos números, sin subir nada
 * a la tarjeta.
 */

/** Cuántos tramos lleva el arco entero, y cuántos lados el tubo. */
const TRAMOS = 72;
const LADOS = 6;
/** El grueso del tubo y de su contorno, y lo que mide la punta, en veces el radio del arco. */
const TUBO = 0.045;
const TUBO_BORDE = 0.07;
const PUNTA_LARGO = 0.3;
const PUNTA_ANCHO = 0.12;
/** Por debajo de estos grados el arco no se dibuja: un par que no se ve no se dibuja. */
const ARCO_MINIMO = 2;

/**
 * **Un punto del arco de radio uno**, en el plano de simetría (x = 0): empieza
 * en el morro, (0, 0, −1), y con φ gira como gira el morro hacia arriba, hacia
 * el techo y luego hacia la cola. Es el giro positivo sobre el eje de las alas
 * (+x), el mismo sentido que el par positivo del modelo.
 */
function puntoDelArco(fi: number, out: Vector3): Vector3 {
  return out.set(0, Math.sin(fi), -Math.cos(fi));
}

/**
 * **El tubo del arco entero**, de `ARCO_HASTA` grados y radio uno, con los
 * índices tramo a tramo para cortarlo con `drawRange` y los triángulos con la
 * cara hacia fuera.
 */
function tuboDelArco(grueso: number): BufferGeometry {
  const total = (ARCO_HASTA * Math.PI) / 180;
  const pos = new Float32Array((TRAMOS + 1) * LADOS * 3);
  const c = new Vector3();
  const x = new Vector3(1, 0, 0);
  const p = new Vector3();
  for (let i = 0; i <= TRAMOS; i++) {
    puntoDelArco((total * i) / TRAMOS, c);
    for (let j = 0; j < LADOS; j++) {
      const th = (2 * Math.PI * j) / LADOS;
      p.copy(x).multiplyScalar(Math.cos(th) * grueso).addScaledVector(c, 1 + Math.sin(th) * grueso);
      pos.set([p.x, p.y, p.z], (i * LADOS + j) * 3);
    }
  }
  const indices: number[] = [];
  for (let i = 0; i < TRAMOS; i++)
    for (let j = 0; j < LADOS; j++) {
      const a = i * LADOS + j;
      const b = i * LADOS + ((j + 1) % LADOS);
      const cc = (i + 1) * LADOS + j;
      const d = (i + 1) * LADOS + ((j + 1) % LADOS);
      indices.push(a, b, cc, b, d, cc);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setIndex(indices);
  return g;
}

/** Cuántos índices tiene cada tramo del tubo. */
const INDICES_POR_TRAMO = LADOS * 6;

class UnArco {
  readonly grupo = new Group();
  private readonly tubo: Mesh;
  private readonly tuboBorde: Mesh;
  private readonly punta: Mesh;
  private readonly puntaBorde: Mesh;
  private readonly fin = new Vector3();
  private readonly tangente = new Vector3();

  constructor(
    color: number,
    tubo: BufferGeometry,
    tuboBorde: BufferGeometry,
    puntaGeo: ConeGeometry,
    borde: Material,
  ) {
    const material = new MeshBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true });
    // Los tubos son de cada arco, que cada uno se corta por su sitio.
    this.tubo = new Mesh(tubo.clone(), material);
    this.tuboBorde = new Mesh(tuboBorde.clone(), borde);
    this.punta = new Mesh(puntaGeo, material);
    this.puntaBorde = new Mesh(puntaGeo, borde);
    for (const m of [this.tuboBorde, this.puntaBorde]) m.renderOrder = 20;
    for (const m of [this.tubo, this.punta]) m.renderOrder = 21;
    for (const m of [this.tuboBorde, this.tubo, this.puntaBorde, this.punta]) {
      m.frustumCulled = false;
      this.grupo.add(m);
    }
  }

  /**
   * Lo pone de `grados` con signo —positivo, morro arriba— y de `radio` m. El
   * de morro abajo es el mismo arco dado la vuelta: girado media vuelta sobre
   * el eje vertical empieza en la cola y gira hacia el morro por arriba.
   */
  poner(grados: number, radio: number): void {
    const g = Math.abs(grados);
    if (!(g >= ARCO_MINIMO) || !(radio > 0)) {
      this.grupo.visible = false;
      return;
    }
    this.grupo.visible = true;
    this.grupo.scale.setScalar(radio);
    this.grupo.rotation.set(0, grados < 0 ? Math.PI : 0, 0);
    const total = (Math.min(g, ARCO_HASTA) * Math.PI) / 180;
    // La punta se come el final del arco; si el arco es más corto que ella, se queda la punta sola y más corta.
    const largo = Math.min(PUNTA_LARGO, total * 0.8);
    const tubo = Math.max(0, total - largo);
    const tramos = Math.round((tubo / ((ARCO_HASTA * Math.PI) / 180)) * TRAMOS);
    this.tubo.geometry.setDrawRange(0, tramos * INDICES_POR_TRAMO);
    this.tuboBorde.geometry.setDrawRange(0, tramos * INDICES_POR_TRAMO);
    const fi = (tramos / TRAMOS) * ((ARCO_HASTA * Math.PI) / 180);
    puntoDelArco(fi, this.fin);
    // La tangente, hacia donde crece φ.
    this.tangente.set(0, Math.cos(fi), Math.sin(fi));
    const ancho = PUNTA_ANCHO * (largo / PUNTA_LARGO) ** 0.5;
    const borde = TUBO_BORDE - TUBO;
    for (const [m, extra] of [
      [this.punta, 0],
      [this.puntaBorde, borde],
    ] as const) {
      m.position.copy(this.fin).addScaledVector(this.tangente, -extra);
      m.quaternion.setFromUnitVectors(ARRIBA, this.tangente);
      m.scale.set(ancho + extra * 1.6, largo + extra * 2.2, ancho + extra * 1.6);
    }
  }

  esconder(): void {
    this.grupo.visible = false;
  }

  dispose(): void {
    this.tubo.geometry.dispose();
    this.tuboBorde.geometry.dispose();
  }
}

/** Lo que se le da cada fotograma: las fuerzas ya a escala. Ver `flechasDelAvion`. */
export interface FuerzasAEscala {
  readonly sustentacion: Flecha;
  readonly resistencia: Flecha;
  readonly empuje: Flecha;
  /** El largo del peso, m, hacia abajo del mundo. */
  readonly peso: number;
}

/*
 * Los colores de los arcos, de los que ya llevan las flechas: el del timón,
 * blanco como el empuje —son los dos mandos de quien vuela, el gas y la
 * palanca—; el del resto del avión, celeste como la sustentación, que es el
 * aire sobre el ala y la cola el que lo pone.
 */
const COLOR_DEL_TIMON = COLORES.empuje;
const COLOR_DEL_RESTO = COLORES.sustentacion;

export class FlechasDeFisica {
  readonly grupo = new Group();
  private readonly flechas: Readonly<Record<NombreDeFuerza, UnaFlecha>>;
  /** Los arcos de cabeceo, girados con el avión. Ver `poner`. */
  private readonly arcos = new Group();
  private readonly arcoDelTimon: UnArco;
  private readonly arcoDelResto: UnArco;
  private readonly tuboGeo: BufferGeometry;
  private readonly tuboBordeGeo: BufferGeometry;
  private readonly paloGeo: CylinderGeometry;
  private readonly puntaGeo: ConeGeometry;
  private readonly borde: MeshBasicMaterial;
  private readonly v = new Vector3();

  constructor() {
    // De base en el cero y hacia arriba, de uno de alto y de radio: se escalan.
    this.paloGeo = new CylinderGeometry(1, 1, 1, 10, 1);
    this.paloGeo.translate(0, 0.5, 0);
    this.puntaGeo = new ConeGeometry(1, 1, 12, 1);
    this.puntaGeo.translate(0, 0.5, 0);
    this.borde = new MeshBasicMaterial({
      color: CONTORNO,
      side: BackSide,
      depthTest: false,
      depthWrite: false,
      transparent: true,
    });
    const una = (n: NombreDeFuerza): UnaFlecha => {
      const f = new UnaFlecha(COLORES[n], this.paloGeo, this.puntaGeo, this.borde);
      this.grupo.add(f.grupo);
      return f;
    };
    this.flechas = {
      sustentacion: una("sustentacion"),
      peso: una("peso"),
      empuje: una("empuje"),
      resistencia: una("resistencia"),
    };
    this.tuboGeo = tuboDelArco(TUBO);
    this.tuboBordeGeo = tuboDelArco(TUBO_BORDE);
    this.arcoDelTimon = new UnArco(COLOR_DEL_TIMON, this.tuboGeo, this.tuboBordeGeo, this.puntaGeo, this.borde);
    this.arcoDelResto = new UnArco(COLOR_DEL_RESTO, this.tuboGeo, this.tuboBordeGeo, this.puntaGeo, this.borde);
    this.arcos.add(this.arcoDelTimon.grupo, this.arcoDelResto.grupo);
    this.arcos.visible = false;
    this.grupo.add(this.arcos);
    this.grupo.visible = false;
    this.grupo.name = "gafas-de-fisica";
  }

  /**
   * Las pone saliendo de `desde`, con el avión girado `orientacion`: las de los
   * ejes del avión giran con él y el peso va hacia abajo del mundo. `cuantas`
   * es lo que enseña el peldaño (`fuerzasALaVista`).
   */
  poner(
    desde: Vector3,
    orientacion: Quaternion,
    f: FuerzasAEscala,
    grosor: number,
    cuantas: 2 | 4,
    arcos: ArcosDelCabeceo | null = null,
  ): void {
    this.grupo.visible = true;
    this.grupo.position.copy(desde);
    if (arcos === null) this.arcos.visible = false;
    else {
      this.arcos.visible = true;
      this.arcos.quaternion.copy(orientacion);
      this.arcoDelTimon.poner(arcos.timon, arcos.radio);
      this.arcoDelResto.poner(arcos.resto, arcos.radio * ARCO_DE_DENTRO);
    }
    const enElMundo = (n: "sustentacion" | "empuje" | "resistencia", e: Flecha): void => {
      const v = this.v.set(e.x, e.y, e.z).applyQuaternion(orientacion);
      const largo = v.length();
      if (largo > 0) v.divideScalar(largo);
      this.flechas[n].poner(v, largo, grosor);
    };
    enElMundo("sustentacion", f.sustentacion);
    this.flechas.peso.poner(this.v.set(0, -1, 0), f.peso, grosor);
    if (cuantas === 4) {
      enElMundo("empuje", f.empuje);
      enElMundo("resistencia", f.resistencia);
    } else {
      this.flechas.empuje.esconder();
      this.flechas.resistencia.esconder();
    }
  }

  esconder(): void {
    this.grupo.visible = false;
  }

  dispose(): void {
    this.arcoDelTimon.dispose();
    this.arcoDelResto.dispose();
    this.tuboGeo.dispose();
    this.tuboBordeGeo.dispose();
    this.paloGeo.dispose();
    this.puntaGeo.dispose();
    this.borde.dispose();
    this.grupo.traverse((o) => {
      if (o instanceof Mesh && o.material !== this.borde) (o.material as Material).dispose();
    });
  }
}

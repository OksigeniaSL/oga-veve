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
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
  type Material,
} from "three";
import type { Flecha } from "../flight/gafas-de-fisica";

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

/** Lo que se le da cada fotograma: las fuerzas ya a escala. Ver `flechasDelAvion`. */
export interface FuerzasAEscala {
  readonly sustentacion: Flecha;
  readonly resistencia: Flecha;
  readonly empuje: Flecha;
  /** El largo del peso, m, hacia abajo del mundo. */
  readonly peso: number;
}

export class FlechasDeFisica {
  readonly grupo = new Group();
  private readonly flechas: Readonly<Record<NombreDeFuerza, UnaFlecha>>;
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
  ): void {
    this.grupo.visible = true;
    this.grupo.position.copy(desde);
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
    this.paloGeo.dispose();
    this.puntaGeo.dispose();
    this.borde.dispose();
    this.grupo.traverse((o) => {
      if (o instanceof Mesh && o.material !== this.borde) (o.material as Material).dispose();
    });
  }
}

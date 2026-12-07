/**
 * **La placa de la matrícula, atornillada al panel de la cabina.**
 *
 * Todo avión lleva su matrícula en una placa delante de quien vuela: es lo
 * que se lee para decirla por radio. Aquí solo iba pintada fuera, en el
 * fuselaje, que desde el asiento no se ve, y la torre llamaba «Zulu Echo
 * Juliett Juliett» sin nada en la cabina con qué compararlo. Contado jugando:
 * «¿cómo sé que soy yo?».
 *
 * Es la misma placa que la del cuadro plano —ver `placaDeMatricula` en
 * `ui/tablero.ts`—: chapa clara, dos tornillos y letra negra grabada. Una
 * forma que se reconoce antes de saber leerla, y que es la misma en la
 * lámpara de la torre y en la tira de la radio.
 *
 * ## Dónde va
 *
 * Debajo de los instrumentos, a la izquierda, que es donde la llevan muchos
 * aviones y donde en los seis modelos queda panel libre. Los modelos no traen
 * un sitio marcado para ella, así que se busca: la caja que ocupan relojes y
 * pantallas —los materiales `reloj_…` y `g1000_display`, que son el contrato
 * con los guiones de Blender— dice dónde acaban los instrumentos, y un rayo
 * desde los ojos del piloto hasta ese punto dice **dónde está la superficie
 * del panel** de verdad y hacia dónde mira. Poniéndola a ojo, un panel
 * inclinado se la tragaba o la dejaba flotando.
 *
 * Y se alumbra como la chapa del panel: de día con la luz que rebota dentro,
 * de noche con el rojo. Ver `luz-de-cabina.ts`, que la reconoce por su
 * material, `placa`.
 */

import {
  Box3,
  CanvasTexture,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Raycaster,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type Camera,
  type Material,
} from "three";
import type { RadioDeHablar } from "../flight/radio-de-hablar";
import type { Transpondedor } from "../flight/transpondedor";

/** El lienzo de la placa: cuatro de ancho por uno de alto, como la del cuadro. */
const ANCHO = 512;
const ALTO = 128;

/** Lo que mide la placa de verdad, m: como las que llevan los aviones. */
const LARGO_MINIMO = 0.075;
const LARGO_MAXIMO = 0.12;

/** Lo que se separa del panel hacia los ojos, m: lo justo para no parpadear. */
const DESPEGUE = 0.003;

/** Pinta la placa en un lienzo. Aparte, para poder comprobarla sin three. */
export function pintarPlaca(g: CanvasRenderingContext2D, matricula: string): void {
  const chapa = g.createLinearGradient(0, 0, 0, ALTO);
  chapa.addColorStop(0, "#e4e6e1");
  chapa.addColorStop(1, "#c3c7c0");
  g.fillStyle = chapa;
  g.fillRect(0, 0, ANCHO, ALTO);
  // El filo, para que se lea como una pieza puesta y no como una pegatina.
  g.strokeStyle = "rgba(0, 0, 0, 0.55)";
  g.lineWidth = 6;
  g.strokeRect(3, 3, ANCHO - 6, ALTO - 6);
  // Los dos tornillos.
  g.fillStyle = "#858a84";
  for (const x of [28, ANCHO - 28]) {
    g.beginPath();
    g.arc(x, ALTO / 2, 9, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = "#141816";
  g.font = `700 78px ui-monospace, "SFMono-Regular", Menlo, monospace`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(matricula, ANCHO / 2, ALTO / 2 + 4);
}

/** Los instrumentos del panel: donde acaban dice dónde va la placa. */
function esInstrumento(m: Mesh): boolean {
  const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as
    | Material
    | undefined;
  const nombre = mat?.name ?? "";
  return nombre === "g1000_display" || nombre.startsWith("reloj_");
}

export interface PlacaDeCabina {
  readonly malla: Mesh;
  dispose(): void;
}

/** Dónde va una chapa en el panel: el punto, hacia dónde mira y lo que mide. */
interface SitioEnElPanel {
  readonly donde: Vector3;
  readonly normal: Vector3;
  readonly largo: number;
  readonly alto: number;
}

/**
 * **Dónde atornillar una chapa** de ancho `proporcion` veces su alto: debajo
 * de los instrumentos, por `lado`, o donde no la tape nada. Ver la cabecera.
 */
function sitioEnElPanel(
  raiz: Object3D,
  grupo: Object3D,
  ojo: { readonly x: number; readonly y: number; readonly z: number } | undefined,
  proporcion: number,
  lado: "izquierda" | "derecha",
): SitioEnElPanel | null {
  if (!ojo || typeof document === "undefined") return null;
  grupo.updateWorldMatrix(true, true);
  const caja = new Box3();
  const mallas: Mesh[] = [];
  raiz.traverse((o) => {
    const m = o as Mesh;
    if (m.isMesh) mallas.push(m);
    if (!m.isMesh || !esInstrumento(m)) return;
    const suya = new Box3().setFromObject(m);
    for (const x of [suya.min.x, suya.max.x])
      for (const y of [suya.min.y, suya.max.y])
        for (const z of [suya.min.z, suya.max.z])
          caja.expandByPoint(grupo.worldToLocal(new Vector3(x, y, z)));
  });
  if (caja.isEmpty()) return null;

  const largo = Math.min(
    LARGO_MAXIMO * (proporcion / 4),
    Math.max(LARGO_MINIMO, (caja.max.x - caja.min.x) * 0.16 * (proporcion / 4)),
  );
  const alto = largo / proporcion;
  const ojos = grupo.localToWorld(new Vector3(ojo.x, ojo.y, ojo.z));
  const rayo = new Raycaster();

  /*
   * Tres sitios, por orden: debajo a la izquierda, debajo a la derecha y
   * encima a la izquierda. Vale el primero en el que el rayo desde los ojos
   * da en el panel **cerca de donde se apuntó**: si da en algo de delante —el
   * volante, una palanca—, ese sitio está tapado y se prueba el siguiente.
   */
  const medio = (caja.min.z + caja.max.z) / 2;
  const izquierda = caja.min.x + largo / 2 + 0.01;
  const derecha = caja.max.x - largo / 2 - 0.01;
  const debajo = caja.min.y - alto;
  const encima = caja.max.y + alto;
  const sitios =
    lado === "izquierda"
      ? [
          new Vector3(izquierda, debajo, medio),
          new Vector3(derecha, debajo, medio),
          new Vector3(izquierda, encima, medio),
        ]
      : [
          new Vector3(derecha, debajo, medio),
          new Vector3(derecha, encima, medio),
          new Vector3((izquierda + derecha) / 2, debajo, medio),
        ];
  let donde: Vector3 | null = null;
  let normal: Vector3 | null = null;
  for (const sitio of sitios) {
    const apunto = grupo.localToWorld(sitio.clone());
    rayo.set(ojos, apunto.clone().sub(ojos).normalize());
    const tocado = rayo.intersectObjects(mallas, false)[0];
    if (!tocado?.face) continue;
    // Tapado: lo primero que se ve está lejos del panel.
    if (tocado.point.distanceTo(apunto) > largo * 1.2) continue;
    const n = tocado.face.normal
      .clone()
      .transformDirection(tocado.object.matrixWorld);
    // La cara que mira a los ojos, no la de detrás.
    if (n.dot(ojos.clone().sub(tocado.point)) < 0) n.negate();
    donde = tocado.point.clone();
    normal = n;
    break;
  }
  // Sin panel donde apoyarla, mirando a los ojos debajo de los instrumentos.
  if (!donde || !normal) {
    donde = grupo.localToWorld(sitios[0]!.clone());
    normal = ojos.clone().sub(donde).normalize();
  }
  return { donde, normal, largo, alto };
}

/**
 * **Cuelga una chapa** de `raiz` en su sitio del panel, mirando a los ojos.
 * Puesta en el mundo y pasada a las coordenadas de `raiz`, que puede llevar
 * escala y media vuelta: `applyMatrix4` las deshace las dos.
 */
function colgar(
  raiz: Object3D,
  grupo: Object3D,
  sitio: SitioEnElPanel,
  material: Material,
  nombre: string,
): Mesh {
  const malla = new Mesh(new PlaneGeometry(sitio.largo, sitio.alto), material);
  malla.name = nombre;
  const colocada = new Object3D();
  colocada.position.copy(sitio.donde.clone().addScaledVector(sitio.normal, DESPEGUE));
  colocada.up.copy(new Vector3(0, 1, 0).transformDirection(grupo.matrixWorld));
  colocada.lookAt(colocada.position.clone().add(sitio.normal));
  colocada.updateMatrixWorld(true);
  raiz.updateWorldMatrix(true, false);
  malla.applyMatrix4(
    raiz.matrixWorld.clone().invert().multiply(colocada.matrixWorld),
  );
  raiz.add(malla);
  return malla;
}

/**
 * Atornilla la placa al panel de un modelo ya colocado.
 *
 * `grupo` es el de la aeronave, donde +X es la derecha del piloto, +Y arriba y
 * el morro va hacia −Z —ver `encenderPantallas`—; `ojo`, dónde tiene los ojos
 * el piloto en ese mismo grupo. La placa se cuelga de `raiz`, que es lo que
 * recorre la luz de la cabina.
 *
 * Devuelve `null` si el modelo no tiene instrumentos o no hay ojos que mirar:
 * el avión de cajas no tiene panel.
 */
export function atornillarPlaca(
  raiz: Object3D,
  grupo: Object3D,
  ojo: { readonly x: number; readonly y: number; readonly z: number } | undefined,
  matricula: string,
): PlacaDeCabina | null {
  const sitio = sitioEnElPanel(raiz, grupo, ojo, 4, "izquierda");
  if (!sitio) return null;
  const lienzo = document.createElement("canvas");
  lienzo.width = ANCHO;
  lienzo.height = ALTO;
  const g = lienzo.getContext("2d");
  if (!g) return null;
  pintarPlaca(g, matricula);
  const textura = new CanvasTexture(lienzo);
  // Color de lienzo: sin esto el negro de las letras sale gris.
  textura.colorSpace = SRGBColorSpace;
  textura.minFilter = LinearFilter;
  textura.anisotropy = 4;
  const material = new MeshStandardMaterial({
    name: "placa",
    map: textura,
    // Y la luz propia pasa por el mismo dibujo, para que las letras sigan
    // negras cuando `luz-de-cabina` la alumbra de día o la tiñe de rojo.
    emissiveMap: textura,
    roughness: 0.55,
    metalness: 0.2,
  });
  const malla = colgar(raiz, grupo, sitio, material, "placa-matricula");
  return {
    malla,
    dispose() {
      textura.dispose();
      material.dispose();
      malla.geometry.dispose();
    },
  };
}

// ── La radio de hablar, al lado ─────────────────────────────────────────

/** El lienzo de la ventanilla de la radio de hablar: tres de ancho por uno de alto. */
const ANCHO_COM = 480;
const ALTO_COM = 160;
/**
 * **Y el del transpondedor, a su izquierda en la misma chapa**: uno y medio
 * de ancho. La chapa entera es la suma, así que la COM sale del mismo tamaño
 * que antes y la chapa crece hacia la izquierda.
 */
const ANCHO_XPDR = 240;
const ANCHO_CHAPA = ANCHO_XPDR + ANCHO_COM;

/**
 * **Pinta la ventanilla de la radio de hablar**: «COM», la activa en verde y
 * grande, que es la que se oye, y la de reserva en blanco con su «STBY» y la
 * flecha doble del cambio en medio. Los colores son los de la barra de radios
 * de un G1000, la activa en verde y la reserva en blanco. Aparte, para poder
 * comprobarla sin three. Ver `flight/radio-de-hablar.ts`.
 */
export function pintarRadioDeHablar(g: CanvasRenderingContext2D, r: RadioDeHablar): void {
  g.fillStyle = "#14181b";
  g.fillRect(0, 0, ANCHO_COM, ALTO_COM);
  g.strokeStyle = "#4a5056";
  g.lineWidth = 8;
  g.strokeRect(4, 4, ANCHO_COM - 8, ALTO_COM - 8);
  // El botón de cambio, en relieve entre las dos (H192): debajo de las cifras, que no tape ninguna.
  g.fillStyle = "#2c3237";
  g.fillRect(246, 72, 56, 72);
  g.strokeStyle = "#7a828a";
  g.lineWidth = 3;
  g.strokeRect(246, 72, 56, 72);
  g.textBaseline = "middle";
  g.font = `700 34px ui-monospace, "SFMono-Regular", Menlo, monospace`;
  g.textAlign = "left";
  g.fillStyle = "#c8ccc6";
  g.fillText("COM", 22, 42);
  g.fillText("STBY", 300, 42);
  g.font = `700 64px ui-monospace, "SFMono-Regular", Menlo, monospace`;
  g.fillStyle = "#3ee07a";
  g.fillText(r.activa ?? "", 22, 108);
  g.font = `700 46px ui-monospace, "SFMono-Regular", Menlo, monospace`;
  g.fillStyle = "#f1f3ee";
  g.fillText(r.reserva ?? "", 300, 108);
  // Y la flecha doble del botón.
  g.strokeStyle = "#c8ccc6";
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(258, 92);
  g.lineTo(290, 92);
  g.lineTo(282, 84);
  g.moveTo(290, 124);
  g.lineTo(258, 124);
  g.lineTo(266, 132);
  g.stroke();
}

/**
 * **Pinta la ventanilla del transpondedor**: «XPDR» y el modo arriba, y las
 * cuatro cifras grandes en blanco; con el 7600 o el 7700 puestos, la caja y
 * las cifras en ámbar, como en el cuadro plano (ver `transpondedor` en
 * `ui/tablero.ts`). Sin transpondedor que enseñar, la caja oscura y vacía.
 */
export function pintarTranspondedor(g: CanvasRenderingContext2D, x: Transpondedor | null): void {
  const ambar = x?.especial === true;
  g.fillStyle = ambar ? "#2a2110" : "#14181b";
  g.fillRect(0, 0, ANCHO_XPDR, ALTO_COM);
  g.strokeStyle = ambar ? "#f2a516" : "#4a5056";
  g.lineWidth = ambar ? 12 : 8;
  g.strokeRect(6, 6, ANCHO_XPDR - 12, ALTO_COM - 12);
  if (!x) return;
  g.textBaseline = "middle";
  g.font = `700 34px ui-monospace, "SFMono-Regular", Menlo, monospace`;
  g.fillStyle = "#c8ccc6";
  g.textAlign = "left";
  g.fillText("XPDR", 22, 42);
  g.textAlign = "right";
  g.fillText(x.modo, ANCHO_XPDR - 22, 42);
  g.textAlign = "left";
  g.font = `700 64px ui-monospace, "SFMono-Regular", Menlo, monospace`;
  g.fillStyle = ambar ? "#ffb627" : "#f1f3ee";
  g.fillText(x.codigo, 22, 108);
}

export interface RadioDeHablarEnCabina {
  readonly malla: Mesh;
  /** La pone como esté la radio; sin cambios, no repinta. `null` la esconde. */
  poner(r: RadioDeHablar | null): void;
  /** Y el transpondedor, en la misma chapa; sin cambios, no repinta. */
  ponerTranspondedor(x: Transpondedor | null): void;
  /**
   * **Si este punto de la pantalla cae en la COM**, que es el botón de cambio
   * (H192): la ventanilla entera, que con el dedo el botón solo no se acierta.
   * El transpondedor, a su izquierda, no. `x` e `y` de −1 a 1, como los quiere
   * el trazador de rayos. Ver `pulsarElMando` en `game.ts`.
   */
  tocada(x: number, y: number, camara: Camera): boolean;
  dispose(): void;
}

/**
 * **La radio de hablar en el panel de la cabina en 3D**, debajo de los
 * instrumentos a la derecha: la placa va a la izquierda. Es la misma
 * ventanilla que la del cuadro plano —ver `radioDeHablar` en `ui/tablero.ts`—
 * con la misma activa y la misma reserva, que salen de un solo sitio en
 * `Game.laRadioDeHablar`. Se alumbra sola, como una pantalla: no pasa por
 * `luz-de-cabina`. Devuelve `null` donde no hay panel.
 */
export function atornillarRadioDeHablar(
  raiz: Object3D,
  grupo: Object3D,
  ojo: { readonly x: number; readonly y: number; readonly z: number } | undefined,
): RadioDeHablarEnCabina | null {
  const sitio = sitioEnElPanel(raiz, grupo, ojo, ANCHO_CHAPA / ALTO_COM, "derecha");
  if (!sitio) return null;
  const lienzo = document.createElement("canvas");
  lienzo.width = ANCHO_CHAPA;
  lienzo.height = ALTO_COM;
  const g = lienzo.getContext("2d");
  if (!g) return null;
  const textura = new CanvasTexture(lienzo);
  // Color de lienzo: sin esto el negro sale gris.
  textura.colorSpace = SRGBColorSpace;
  textura.minFilter = LinearFilter;
  textura.anisotropy = 4;
  const material = new MeshBasicMaterial({ name: "radio-de-hablar", map: textura, toneMapped: false });
  const malla = colgar(raiz, grupo, sitio, material, "radio-de-hablar");
  let puesta = "";
  let com: RadioDeHablar | null = null;
  let xpdr: Transpondedor | null = null;
  malla.visible = false;
  /*
   * Las dos en un lienzo: se repinta cuando cambia cualquiera, y se ve si hay
   * alguna. Sin frecuencias publicadas, la COM queda oscura y el transpondedor
   * sigue, que es del avión y no del campo.
   */
  const pintar = (): void => {
    const clave = `${com ? `${com.activa}|${com.reserva}` : ""}#${xpdr ? `${xpdr.codigo}|${xpdr.modo}` : ""}`;
    if (clave === puesta) return;
    puesta = clave;
    malla.visible = com !== null || xpdr !== null;
    if (!malla.visible) return;
    pintarTranspondedor(g, xpdr);
    g.save();
    g.translate(ANCHO_XPDR, 0);
    if (com) pintarRadioDeHablar(g, com);
    else {
      g.fillStyle = "#14181b";
      g.fillRect(0, 0, ANCHO_COM, ALTO_COM);
    }
    g.restore();
    textura.needsUpdate = true;
  };
  const rayo = new Raycaster();
  const punto = new Vector2();
  return {
    malla,
    poner(r) {
      com = r;
      pintar();
    },
    ponerTranspondedor(x) {
      xpdr = x;
      pintar();
    },
    tocada(x, y, camara) {
      if (!malla.visible || !com) return false;
      punto.set(x, y);
      rayo.setFromCamera(punto, camara);
      const uv = rayo.intersectObject(malla, false)[0]?.uv;
      // La COM es lo de la derecha del transpondedor, en el mismo lienzo.
      return !!uv && uv.x >= ANCHO_XPDR / ANCHO_CHAPA;
    },
    dispose() {
      textura.dispose();
      material.dispose();
      malla.geometry.dispose();
    },
  };
}

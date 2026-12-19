/**
 * **Los ejes del mando, asignados moviéndolos**: la parte de la pantalla de
 * teclas que solo sale con un mando o un joystick puesto. Ver
 * `flight/asignacion-de-ejes.ts` y el issue #22.
 *
 * Cuatro fichas, una por mando de vuelo: inclinar las alas, subir y bajar el
 * morro, el timón y el gas. Cada una es **un dibujo que se toca**: el mando
 * que hay que mover —la palanca de espaldas, la palanca de lado, los pedales,
 * la palanca de gases— y al lado lo que hace en el avión. Quieta, el dibujo
 * sigue al eje de verdad, así que basta con mover algo para ver qué mueve;
 * tocada, el dibujo hace el gesto que se espera y se queda con el eje que más
 * se mueva, de cualquier aparato. Si va al revés, las flechas de al lado le
 * dan la vuelta y se ve al momento. Sin leer: el texto acompaña.
 *
 * **Sin un mando puesto no sale**: un mando que no manda sobre nada no se
 * enseña, como la vibración de los ajustes.
 *
 * **La curva y la zona muerta**, en los ejes con centro y asignados: debajo
 * de la ficha, el dibujo de cómo responde el eje —lo que da la palanca contra
 * lo que llega al avión— con el punto donde está la palanca ahora, que se
 * mueve con ella. Tocar el dibujo lo pasa de lineal a suave en el centro, y
 * se ve la raya doblarse; los dos botones de al lado ensanchan o estrechan la
 * franja del centro donde no pasa nada. Sin leer: el punto que se queda quieto
 * en la franja dice lo que es una zona muerta mejor que su nombre.
 *
 * **Los botones**, debajo: un dibujo por acción —los flaps con su flecha, el
 * freno, el ojo de la cámara, el compensador con su flecha y volver a
 * empezar—, que se toca y se queda con el botón que se apriete. Y se encienden
 * cuando se aprieta el botón que los hace, asignado o de su reparto: basta
 * apretar algo para ver qué hace.
 *
 * Con el panel abierto el vuelo está parado, así que esto lleva su propio
 * bucle, y solo mientras el panel está abierto: en vuelo no cuesta nada.
 */

import type { FormaDeHelicoptero } from "./dibujos-del-helicoptero";
import {
  BOTONES_DE_VUELO,
  EJES_DE_VUELO,
  EscuchaDeBoton,
  EscuchaDeEje,
  aFabrica,
  asignar,
  asignarBoton,
  guardarAsignaciones,
  invertir,
  leerAsignaciones,
  otraZona,
  ponerRespuesta,
  tieneAlgo,
  tieneCentro,
  ZONAS_MUERTAS,
  type BotonDeVuelo,
  type Curva,
  type EjeAsignado,
  type EjeDeVuelo,
  type TablaDeEjes,
} from "../flight/asignacion-de-ejes";
import {
  JuntaDeMandos,
  crudoDelEje,
  queAparato,
  respuestaDelEje,
  zonaDeFabrica,
  type LecturaDelMando,
  type MandoConectado,
} from "../flight/mandos-fisicos";
import type { Propulsion } from "../flight/aircraft";
import { t, type TranslationKey } from "../i18n";
import { OJO, dibujoDelMotor } from "./pictogramas";
import { DIBUJOS } from "./senal";
import { ejesOcupados } from "./mando";

/** Lo que mira esta parte del navegador: los mandos puestos. */
export type LeerMandos = () => readonly MandoConectado[];

export const mandosDelNavegador: LeerMandos = () =>
  Array.from(navigator.getGamepads?.() ?? []).filter(
    (p): p is Gamepad => p !== null && p.connected,
  ) as readonly MandoConectado[];

/** El nombre del aparato sin el número USB, que no le dice nada a nadie. */
export function nombreCorto(id: string): string {
  const corto = id
    .replace(/\((?:standard gamepad\s*)?vendor:[^)]*\)/i, "")
    .replace(/\(standard gamepad\)/i, "")
    .replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, "")
    .trim();
  return corto || id;
}

const escapar = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const FLECHA_DOBLE = `
  <path class="ejes__flecha" d="M9 15 Q24 1 39 15" />
  <path class="ejes__punta" d="M5.6 17.4 L8.2 10.6 L12.6 15.6 Z M42.4 17.4 L39.8 10.6 L35.4 15.6 Z" />`;

const BASE = `<rect x="8" y="39" width="32" height="6" rx="2" />`;

/**
 * Los dibujos de cada ficha, en un lienzo de 80 × 48: el mando a la izquierda
 * y lo que hace en el avión a la derecha. Lo que se mueve va en
 * `.ejes__mueve` y lo que responde en `.ejes__efecto`; los dos siguen al eje
 * con `--v` y hacen el gesto mientras se escucha. Ver la hoja.
 */
function dibujo(que: EjeDeVuelo, motor: Propulsion, forma: FormaDeHelicoptero | null): string {
  if (que === "alabeo")
    return `
      ${FLECHA_DOBLE}${BASE}
      <g class="ejes__mueve">
        <rect x="22.6" y="18" width="2.8" height="22" />
        <rect x="18" y="7" width="12" height="14" rx="5" />
      </g>
      <g class="ejes__efecto">
        <rect x="53" y="23" width="26" height="2.6" rx="1.3" />
        <circle cx="66" cy="24.3" r="3.6" />
        <rect x="64.9" y="13.5" width="2.2" height="9" rx="1" />
      </g>`;
  if (que === "cabeceo")
    return `
      ${FLECHA_DOBLE}${BASE}
      <g class="ejes__mueve">
        <rect x="22.6" y="18" width="2.8" height="22" />
        <rect x="18.5" y="7" width="10" height="14" rx="4.5" />
        <rect x="28" y="11.5" width="3.4" height="4.4" rx="1.2" />
      </g>
      <g class="ejes__efecto">
        <path d="M53 26 L74 23.4 Q79 24.2 74 27 L56 28.4 Z" />
        <path d="M53 26 L52.6 18.6 L56.6 25.6 Z" />
        <rect x="62" y="24.6" width="6" height="2.4" rx="1" />
      </g>`;
  if (que === "timon")
    return `
      <path class="ejes__flecha" d="M10 6 H38" />
      <path class="ejes__punta" d="M6.4 6 L11.4 2.4 V9.6 Z M41.6 6 L36.6 2.4 V9.6 Z" />
      <rect class="ejes__pedal-i" x="9" y="15" width="12" height="26" rx="4" />
      <rect class="ejes__pedal-d" x="27" y="15" width="12" height="26" rx="4" />
      <g class="ejes__efecto">
        <rect x="64.7" y="11" width="2.6" height="26" rx="1.3" />
        <rect x="53" y="20" width="26" height="3" rx="1.5" />
        <rect x="59.5" y="33" width="13" height="2.4" rx="1.2" />
      </g>`;
  if (que === "freno")
    return `
      <path class="ejes__flecha" d="M33 9 Q41 18 37 29" />
      <path class="ejes__punta" d="M34.2 32.6 L33.6 25.6 L40 28 Z" />
      ${BASE}
      <g class="ejes__mueve">
        <rect x="17" y="11" width="13" height="29" rx="4.5" />
      </g>
      <g class="ejes__efecto">${DIBUJOS.freno.replace("<svg ", '<svg x="52" y="10" width="28" height="28" ')}</g>`;
  return `
      ${FLECHA_DOBLE}
      <path d="M8 45 V40 Q24 30 40 40 V45 Z" />
      <g class="ejes__mueve">
        <rect x="22.6" y="16" width="2.8" height="24" />
        <rect x="16" y="10" width="16" height="8" rx="3" />
      </g>
      <g class="ejes__efecto">${dibujoDelMotor(motor, 66, 24, motor === "chorro" ? 10 : 12, forma)}</g>`;
}

/** El nombre de cada mando de vuelo, con los del helicóptero. */
function nombreDe(que: EjeDeVuelo, motor: Propulsion): TranslationKey {
  if (motor === "rotor" && que === "gas") return "ejes.colectivo";
  if (motor === "rotor" && que === "timon") return "ejes.pedales";
  return `ejes.${que}` as TranslationKey;
}

/**
 * **Qué aparato es, dibujado**, para saber de quién es cada «como venía» sin
 * leer su nombre: el mando de consola, unos pedales, un cuadrante de gases o
 * un joystick. Un joystick que el juego no conoce se lee con el reparto de
 * consola, pero no es un mando de consola: se dibuja por lo que declara.
 */
function dibujoDelAparato(m: MandoConectado): string {
  const que = queAparato(m);
  if (que === "pedales")
    return `<svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3.5" y="3" width="7" height="18" rx="3" /><rect x="13.5" y="3" width="7" height="18" rx="3" /></svg>`;
  if (que === "cuadrante")
    return `<svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2 22 V18 Q12 12 22 18 V22 Z" /><rect x="5" y="5" width="2" height="12" rx="1" />
      <rect x="11" y="3" width="2" height="13" rx="1" /><rect x="17" y="6" width="2" height="11" rx="1" />
      <rect x="3.6" y="3.6" width="4.8" height="3.4" rx="1.2" /><rect x="9.6" y="1.6" width="4.8" height="3.4" rx="1.2" />
      <rect x="15.6" y="4.6" width="4.8" height="3.4" rx="1.2" /></svg>`;
  return m.mapping === "standard" ? DIBUJOS["mando-consola"] : DIBUJOS["mando-joystick"];
}

/** Las flechas que se cruzan: dar la vuelta. */
const AL_REVES = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 8 H17 M13.5 4.5 L17.4 8 L13.5 11.5 M20 16 H7 M10.5 12.5 L6.6 16 L10.5 19.5"
          fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"
          stroke-linejoin="round" />
  </svg>`;

/** Volver a como venía: la flecha que da la vuelta entera. */
const COMO_VENIA = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5.5 12 A6.5 6.5 0 1 0 8 6.9" fill="none" stroke="currentColor"
          stroke-width="2.2" stroke-linecap="round" />
    <path d="M4.2 3.6 L9.4 6.4 L5 10.4 Z" />
  </svg>`;

/** Cuánto tiene que cambiar un eje para volver a dibujarlo. */
const SE_NOTA = 0.004;

/** Los que van de 0 a 1 —el gas, el freno— y no tienen centro en su raya. */
const deCeroAUno = (que: EjeDeVuelo): boolean => !tieneCentro(que);

/**
 * **El dibujo de la respuesta**, en un lienzo de 48 × 48 con el centro en
 * medio: a la derecha la palanca, arriba lo que llega al avión. La franja del
 * centro es la zona muerta, y la raya, la curva.
 */
const LADO = 20;
const aX = (x: number): string => (24 + LADO * x).toFixed(2);
const aY = (y: number): string => (24 - LADO * y).toFixed(2);

function dibujoDeLaRespuesta(zona: number, curva: Curva): string {
  let raya = "";
  for (let i = 0; i <= 80; i++) {
    const x = -1 + i / 40;
    raya += `${i ? "L" : "M"}${aX(x)} ${aY(respuestaDelEje(x, zona, curva))} `;
  }
  const franja =
    zona > 0
      ? `<rect class="ejes__franja" x="${aX(-zona)}" y="3" width="${(2 * LADO * zona).toFixed(2)}" height="42" />`
      : "";
  return `
    <svg class="ejes__grafica" viewBox="0 0 48 48" aria-hidden="true">
      <rect class="ejes__marco" x="3" y="3" width="42" height="42" rx="5" />
      ${franja}
      <path class="ejes__cruz" d="M4 24 H44 M24 4 V44" />
      <path class="ejes__curva-raya" d="${raya.trim()}" />
      <circle class="ejes__ahora" cx="24" cy="24" r="3.4" />
    </svg>`;
}

/** Ensanchar o estrechar la franja del centro: las flechas hacia fuera o hacia dentro. */
const ZONA_MAS = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="8" y="5" width="8" height="14" rx="1.5" opacity="0.45" />
    <path d="M1.5 12 L6 8.2 V15.8 Z M22.5 12 L18 8.2 V15.8 Z" />
  </svg>`;
const ZONA_MENOS = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="10.6" y="5" width="2.8" height="14" rx="1" opacity="0.45" />
    <path d="M9.4 12 L4.4 8.2 V15.8 Z M14.6 12 L19.6 8.2 V15.8 Z" />
  </svg>`;

/** La flecha de arriba o de abajo que acompaña a los flaps y al compensador. */
const conFlecha = (dibujo: string, arriba: boolean): string => `
  <span class="ejes__boton-par">${dibujo}<svg class="ejes__boton-flecha" viewBox="0 0 12 24" aria-hidden="true">
    <path d="${arriba ? "M6 3 L11 10 H7.6 V21 H4.4 V10 H1 Z" : "M6 21 L11 14 H7.6 V3 H4.4 V14 H1 Z"}" />
  </svg></span>`;

/** Volver a empezar: el avión dentro de la flecha que da la vuelta. */
const OTRA_VEZ = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M19.5 12 A7.5 7.5 0 1 1 16.4 5.9" fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round" />
    <path d="M14.2 2.4 L19.8 5.2 L15.4 9.4 Z" />
    <path d="M12 7.6 12.7 10.8 16.4 11.6v1l-3.7-.5L12 16.6l-.7-4.5-3.7.5v-1l3.7-.8Z" />
  </svg>`;

/** El dibujo de cada botón. */
function dibujoDelBoton(que: BotonDeVuelo): string {
  if (que === "flapsArriba") return conFlecha(DIBUJOS.flaps, true);
  if (que === "flapsAbajo") return conFlecha(DIBUJOS.flaps, false);
  if (que === "trimArriba") return conFlecha(DIBUJOS.compensador, true);
  if (que === "trimAbajo") return conFlecha(DIBUJOS.compensador, false);
  if (que === "frenos") return DIBUJOS.freno;
  if (que === "camara") return OJO;
  return OTRA_VEZ;
}

/** El nombre de cada botón: los de las teclas, que hacen lo mismo. */
const NOMBRE_DEL_BOTON: Record<BotonDeVuelo, TranslationKey> = {
  flapsArriba: "ejes.flapsArriba",
  flapsAbajo: "ejes.flapsAbajo",
  frenos: "tecla.brakes",
  camara: "tecla.camera",
  trimArriba: "tecla.trimUp",
  trimAbajo: "tecla.trimDown",
  reiniciar: "tecla.reset",
};

/** Qué dice la lectura de cada botón: para encender su ficha al apretarlo. */
const CAMPO_DEL_BOTON: Record<BotonDeVuelo, keyof LecturaDelMando> = {
  flapsArriba: "flapsArriba",
  flapsAbajo: "flapsAbajo",
  frenos: "brakes",
  camara: "camara",
  trimArriba: "trimArriba",
  trimAbajo: "trimAbajo",
  reiniciar: "reiniciar",
};

/** Lo que se sabe de una ficha de eje ya pintada, para moverla sin buscarla. */
interface FichaPintada {
  readonly el: HTMLElement;
  v: number;
  /** El punto de la gráfica y de dónde sale, si el eje está asignado y tiene centro. */
  readonly punto: SVGCircleElement | null;
  readonly de: { readonly index: number; readonly e: EjeAsignado; readonly zona: number } | null;
  x: number;
}

export class EjesDelMando {
  private escucha: { que: EjeDeVuelo; oido: EscuchaDeEje } | null = null;
  private escuchaBoton: { que: BotonDeVuelo; oido: EscuchaDeBoton } | null = null;
  /** El que se acaba de asignar: luce un momento, que se vea que se quedó. */
  private recien: EjeDeVuelo | BotonDeVuelo | null = null;
  private readonly junta = new JuntaDeMandos();
  /** Qué mandos había la última vez que se pintó. */
  private firma = "";
  private cuadro: number | null = null;
  private fichas: Partial<Record<EjeDeVuelo, FichaPintada>> = {};
  private botones: Partial<Record<BotonDeVuelo, { el: HTMLElement; apretado: boolean }>> = {};

  /**
   * @param raiz donde se pinta: la caja de la pantalla de teclas
   * @param repintar vuelve a pintar la pantalla entera, que es quien decide si sale
   * @param mandos de dónde se leen; el navegador, salvo en las pruebas
   */
  constructor(
    private readonly raiz: HTMLElement,
    private readonly repintar: () => void,
    private readonly mandos: LeerMandos = mandosDelNavegador,
  ) {}

  /** Si hay algún mando puesto: sin él, esta parte no sale. */
  hayMando(): boolean {
    return this.mandos().length > 0;
  }

  get escuchando(): boolean {
    return this.escucha !== null || this.escuchaBoton !== null;
  }

  /** La parte entera, o nada si no hay mando. */
  html(simple: boolean, motor: Propulsion, forma: FormaDeHelicoptero | null = null): string {
    const pads = this.mandos();
    this.firma = firmaDe(pads);
    if (!pads.length) return "";
    const tabla = leerAsignaciones();
    const fichas = EJES_DE_VUELO.map((que) => this.ficha(que, pads, tabla, simple, motor, forma)).join("");
    const aparatos = pads
      .map((p) => {
        const nombre = escapar(nombreCorto(p.id));
        const dibujo = dibujoDelAparato(p);
        const algo = tieneAlgo(tabla[p.id]);
        return `
          <div class="ejes__aparato">
            <span class="ejes__aparato-dibujo">${dibujo}</span>
            ${simple ? "" : `<span class="ejes__aparato-nombre">${nombre}</span>`}
            ${
              algo
                ? `<button class="ejes__fabrica" type="button" data-ejes-fabrica="${p.index}"
                           aria-label="${escapar(t("ejes.fabricaDe", { aparato: nombreCorto(p.id) }))}">
                     ${COMO_VENIA}${simple ? "" : `<span>${t("ejes.fabrica")}</span>`}
                   </button>`
                : ""
            }
          </div>`;
      })
      .join("");
    const botones = BOTONES_DE_VUELO.map((que) => this.fichaDeBoton(que, pads, tabla, simple)).join("");
    return `
      <section class="ejes" aria-labelledby="ejes-titulo">
        <h3 id="ejes-titulo" class="ejes__titulo${simple ? " ejes__titulo--oculto" : ""}">${t("ejes.titulo")}</h3>
        ${simple ? "" : `<p class="teclas__pista">${t("ejes.pista")}</p>`}
        <div class="ejes__fichas">${fichas}</div>
        <h3 id="ejes-botones" class="ejes__titulo ejes__titulo--botones${simple ? " ejes__titulo--oculto" : ""}">${t("ejes.botones")}</h3>
        ${simple ? "" : `<p class="teclas__pista">${t("ejes.pistaBotones")}</p>`}
        <div class="ejes__botones" role="group" aria-labelledby="ejes-botones">${botones}</div>
        <div class="ejes__aparatos">${aparatos}</div>
      </section>`;
  }

  private fichaDeBoton(
    que: BotonDeVuelo,
    pads: readonly MandoConectado[],
    tabla: TablaDeEjes,
    simple: boolean,
  ): string {
    const nombre = t(NOMBRE_DEL_BOTON[que]);
    const de = pads.find((p) => tabla[p.id]?.botones?.[que] !== undefined);
    const n = de ? tabla[de.id]!.botones![que]! : null;
    const escuchando = this.escuchaBoton?.que === que;
    const dice = escuchando
      ? t("ejes.botonEscucha")
      : de && n !== null
        ? t("ejes.botonDe", { n: n + 1, aparato: nombreCorto(de.id) })
        : t("ejes.botonSolo");
    const clases = [
      "ejes__boton-ficha",
      escuchando ? "ejes__ficha--escuchando" : "",
      this.recien === que ? "ejes__ficha--recien" : "",
    ]
      .filter(Boolean)
      .join(" ");
    return `
      <div class="${clases}" data-ejes-boton-ficha="${que}"
           data-estado="${escuchando ? "escuchando" : de ? "asignado" : "solo"}">
        <button class="ejes__boton" type="button" data-ejes-boton="${que}"
                aria-label="${escapar(t("ejes.botonAsignar", { que: nombre }))}">
          <span class="ejes__boton-dibujo">${dibujoDelBoton(que)}</span>
        </button>
        ${simple ? "" : `<span class="ejes__nombre" aria-hidden="true">${escapar(nombre)}</span>`}
        <span class="ejes__de${simple ? " ejes__de--oculto" : ""}" aria-live="polite">${escapar(dice)}</span>
      </div>`;
  }

  /**
   * La fila de la respuesta de un eje con centro asignado: el dibujo que se
   * toca para la curva, y los dos botones de la zona muerta.
   */
  private respuesta(que: EjeDeVuelo, de: MandoConectado, e: EjeAsignado, nombre: string): string {
    const fabrica = zonaDeFabrica(de);
    const zona = e.zona ?? fabrica;
    const curva = e.curva ?? "lineal";
    const pct = String(Math.round(zona * 100));
    const minima = zona <= ZONAS_MUERTAS[0]!;
    const maxima = zona >= ZONAS_MUERTAS[ZONAS_MUERTAS.length - 1]!;
    return `
      <div class="ejes__respuesta">
        <button class="ejes__curva" type="button" data-ejes-curva="${que}" data-ejes-de="${de.index}"
                aria-pressed="${curva === "suave"}" aria-label="${escapar(t("ejes.curva", { que: nombre }))}">
          ${dibujoDeLaRespuesta(zona, curva)}
        </button>
        <button class="ejes__zona" type="button" data-ejes-zona="menos" data-ejes-eje="${que}"
                data-ejes-de="${de.index}" ${minima ? "disabled" : ""}
                aria-label="${escapar(t("ejes.zonaMenos", { que: nombre, zona: pct }))}">${ZONA_MENOS}</button>
        <button class="ejes__zona" type="button" data-ejes-zona="mas" data-ejes-eje="${que}"
                data-ejes-de="${de.index}" ${maxima ? "disabled" : ""}
                aria-label="${escapar(t("ejes.zonaMas", { que: nombre, zona: pct }))}">${ZONA_MAS}</button>
      </div>`;
  }

  private ficha(
    que: EjeDeVuelo,
    pads: readonly MandoConectado[],
    tabla: TablaDeEjes,
    simple: boolean,
    motor: Propulsion,
    forma: FormaDeHelicoptero | null,
  ): string {
    const nombre = t(nombreDe(que, motor));
    // De qué aparato sale, de los puestos: el primero que lo tenga asignado.
    const de = pads.find((p) => tabla[p.id]?.[que] !== undefined);
    const asignado = de ? tabla[de.id]![que]! : null;
    const escuchando = this.escucha?.que === que;
    const estado = escuchando ? "escuchando" : asignado ? "asignado" : "solo";
    const dice = escuchando
      ? t("ejes.escucha")
      : asignado && de
        ? t(asignado.gatillo ? "ejes.gatillo" : "ejes.de", { n: asignado.eje + 1, aparato: nombreCorto(de.id) })
        : t("ejes.solo");
    const clases = [
      "ejes__ficha",
      `ejes__ficha--${que}`,
      escuchando ? "ejes__ficha--escuchando" : "",
      this.recien === que ? "ejes__ficha--recien" : "",
    ]
      .filter(Boolean)
      .join(" ");
    return `
      <div class="${clases}" data-ejes-ficha="${que}" data-estado="${estado}">
        <button class="ejes__asignar" type="button" data-ejes-asignar="${que}"
                aria-label="${escapar(t("ejes.asignar", { que: nombre }))}">
          <svg class="ejes__dibujo" viewBox="0 0 80 48" aria-hidden="true">${dibujo(que, motor, forma)}</svg>
          <span class="ejes__via${deCeroAUno(que) ? " ejes__via--gas" : ""}"><span class="ejes__punto"></span></span>
        </button>
        ${
          asignado && de
            ? `<button class="ejes__invertir" type="button" data-ejes-invertir="${que}"
                       data-ejes-de="${de.index}" aria-pressed="${asignado.invertido}"
                       aria-label="${escapar(t("ejes.alReves", { que: nombre }))}">${AL_REVES}</button>`
            : ""
        }
        ${asignado && de && tieneCentro(que) ? this.respuesta(que, de, asignado, nombre) : ""}
        ${simple ? "" : `<span class="ejes__nombre" aria-hidden="true">${escapar(nombre)}</span>`}
        <span class="ejes__de${simple ? " ejes__de--oculto" : ""}" aria-live="polite">${escapar(dice)}</span>
      </div>`;
  }

  /** Después de pintar: dónde está cada ficha, para moverla sin buscarla. */
  trasPintar(): void {
    this.fichas = {};
    this.botones = {};
    const tabla = leerAsignaciones();
    const pads = this.mandos();
    for (const que of EJES_DE_VUELO) {
      const el = this.raiz.querySelector<HTMLElement>(`[data-ejes-ficha="${que}"]`);
      if (!el) continue;
      const punto = el.querySelector<SVGCircleElement>(".ejes__ahora");
      const pad = punto ? pads.find((p) => tabla[p.id]?.[que] !== undefined) : undefined;
      const e = pad ? tabla[pad.id]![que]! : null;
      this.fichas[que] = {
        el,
        v: Number.NaN,
        punto,
        de: pad && e ? { index: pad.index, e, zona: e.zona ?? zonaDeFabrica(pad) } : null,
        x: Number.NaN,
      };
    }
    for (const que of BOTONES_DE_VUELO) {
      const el = this.raiz.querySelector<HTMLElement>(`[data-ejes-boton-ficha="${que}"]`);
      if (el) this.botones[que] = { el, apretado: false };
    }
  }

  /** Un toque dentro de la pantalla. Devuelve si era suyo. */
  tocar(objetivo: HTMLElement): boolean {
    const asignar = objetivo.dataset.ejesAsignar as EjeDeVuelo | undefined;
    if (asignar) {
      if (this.escucha?.que === asignar) this.dejarDeEscuchar();
      else this.escuchar(asignar);
      return true;
    }
    const boton = objetivo.dataset.ejesBoton as BotonDeVuelo | undefined;
    if (boton) {
      if (this.escuchaBoton?.que === boton) this.dejarDeEscuchar();
      else this.escucharBoton(boton);
      return true;
    }
    const curva = objetivo.dataset.ejesCurva as EjeDeVuelo | undefined;
    if (curva) {
      const pad = this.mandos().find((p) => String(p.index) === objetivo.dataset.ejesDe);
      const e = pad ? leerAsignaciones()[pad.id]?.[curva] : undefined;
      if (pad && e)
        guardarAsignaciones(
          ponerRespuesta(leerAsignaciones(), pad.id, curva, { curva: e.curva === "suave" ? "lineal" : "suave" }),
        );
      this.repintarConFoco(`[data-ejes-curva="${curva}"]`);
      return true;
    }
    const zona = objetivo.dataset.ejesZona;
    const deZona = objetivo.dataset.ejesEje as EjeDeVuelo | undefined;
    if (zona && deZona) {
      const pad = this.mandos().find((p) => String(p.index) === objetivo.dataset.ejesDe);
      const e = pad ? leerAsignaciones()[pad.id]?.[deZona] : undefined;
      if (pad && e) {
        const fabrica = zonaDeFabrica(pad);
        const nueva = otraZona(e.zona ?? fabrica, zona === "mas");
        // La de fábrica no se guarda: así se lee como antes de tocarla.
        guardarAsignaciones(
          ponerRespuesta(leerAsignaciones(), pad.id, deZona, { zona: nueva === fabrica ? null : nueva }),
        );
      }
      // Si se llegó al extremo, el botón se apaga: el foco pasa al otro.
      this.repintarConFoco(
        `[data-ejes-zona="${zona}"][data-ejes-eje="${deZona}"]:not([disabled])`,
        `[data-ejes-zona][data-ejes-eje="${deZona}"]:not([disabled])`,
      );
      return true;
    }
    const alReves = objetivo.dataset.ejesInvertir as EjeDeVuelo | undefined;
    if (alReves) {
      const pad = this.mandos().find((p) => String(p.index) === objetivo.dataset.ejesDe);
      if (pad) guardarAsignaciones(invertir(leerAsignaciones(), pad.id, alReves));
      this.repintarConFoco(`[data-ejes-invertir="${alReves}"]`);
      return true;
    }
    const fabrica = objetivo.dataset.ejesFabrica;
    if (fabrica !== undefined) {
      const pad = this.mandos().find((p) => String(p.index) === fabrica);
      if (pad) guardarAsignaciones(aFabrica(leerAsignaciones(), pad.id));
      this.recien = null;
      this.repintarConFoco(`[data-ejes-asignar="alabeo"]`);
      return true;
    }
    return false;
  }

  private escuchar(que: EjeDeVuelo): void {
    this.escuchaBoton = null;
    this.escucha = { que, oido: new EscuchaDeEje(performance.now() / 1000) };
    this.recien = null;
    // Mientras se escucha, la palanca del mando de consola no recorre el panel.
    ejesOcupados(true);
    this.repintarConFoco(`[data-ejes-asignar="${que}"]`);
  }

  /**
   * Escuchar qué botón se aprieta. Mientras tanto el mando no recorre el
   * panel: su A y su B son botones que se pueden asignar, y no tocan ni
   * cierran nada.
   */
  private escucharBoton(que: BotonDeVuelo): void {
    this.escucha = null;
    this.escuchaBoton = { que, oido: new EscuchaDeBoton(performance.now() / 1000) };
    this.recien = null;
    ejesOcupados(true);
    this.repintarConFoco(`[data-ejes-boton="${que}"]`);
  }

  /** Deja de escuchar sin asignar nada: Escape, otro toque o el plazo. */
  dejarDeEscuchar(): void {
    if (this.escuchaBoton) {
      const que = this.escuchaBoton.que;
      this.escuchaBoton = null;
      ejesOcupados(false);
      this.repintarConFoco(`[data-ejes-boton="${que}"]`);
      return;
    }
    if (!this.escucha) return;
    const que = this.escucha.que;
    this.escucha = null;
    ejesOcupados(false);
    this.repintarConFoco(`[data-ejes-asignar="${que}"]`);
  }

  private repintarConFoco(selector: string, siNo?: string): void {
    this.repintar();
    (this.raiz.querySelector<HTMLElement>(selector) ?? (siNo ? this.raiz.querySelector<HTMLElement>(siNo) : null))?.focus();
  }

  /** Empieza a mirar los mandos, con el panel abierto. */
  arrancar(): void {
    if (this.cuadro !== null) return;
    const paso = (ms: number): void => {
      this.cuadro = requestAnimationFrame(paso);
      this.mirar(ms / 1000);
    };
    this.cuadro = requestAnimationFrame(paso);
  }

  /** Y deja de mirarlos al cerrarse. */
  parar(): void {
    if (this.cuadro !== null) cancelAnimationFrame(this.cuadro);
    this.cuadro = null;
    this.escucha = null;
    this.escuchaBoton = null;
    this.recien = null;
    ejesOcupados(false);
  }

  /** Un fotograma: si cambian los mandos se repinta; si no, se mueven los dibujos. */
  mirar(ahora: number): void {
    const pads = this.mandos();
    if (firmaDe(pads) !== this.firma) {
      if (!pads.length) {
        this.escucha = null;
        this.escuchaBoton = null;
      }
      ejesOcupados(this.escuchando);
      this.repintar();
      return;
    }
    if (!pads.length) return;
    if (this.escucha) {
      const r = this.escucha.oido.mirar(pads, ahora);
      if (r === "nada") return this.dejarDeEscuchar();
      if (r) {
        const que = this.escucha.que;
        guardarAsignaciones(
          asignar(leerAsignaciones(), r.id, que, r.eje, pads.map((p) => p.id), {
            gatillo: r.gatillo,
            desde: r.desde,
          }),
        );
        this.escucha = null;
        this.recien = que;
        ejesOcupados(false);
        this.repintarConFoco(`[data-ejes-asignar="${que}"]`);
        return;
      }
    }
    if (this.escuchaBoton) {
      const r = this.escuchaBoton.oido.mirar(pads, ahora);
      if (r === "nada") return this.dejarDeEscuchar();
      if (r) {
        const que = this.escuchaBoton.que;
        guardarAsignaciones(asignarBoton(leerAsignaciones(), r.id, que, r.boton));
        this.escuchaBoton = null;
        this.recien = que;
        ejesOcupados(false);
        this.repintarConFoco(`[data-ejes-boton="${que}"]`);
        return;
      }
      // Escuchando un botón, los que se aprietan no encienden su ficha: se
      // está eligiendo, no usando.
    }
    this.junta.ponerAsignaciones(leerAsignaciones());
    const l = this.junta.leer(pads).lectura;
    if (!l) return;
    this.mover("alabeo", l.roll);
    this.mover("cabeceo", l.pitch);
    this.mover("timon", l.rudder);
    this.mover("gas", l.throttle ?? 0);
    this.mover("freno", this.frenoDe(pads, l));
    for (const que of EJES_DE_VUELO) this.moverElPunto(que, pads);
    if (!this.escuchaBoton) for (const que of BOTONES_DE_VUELO) this.encender(que, l[CAMPO_DEL_BOTON[que]] === true);
  }

  /** El freno, de 0 a 1: lo que se pisa del asignado, o lo que dice la lectura. */
  private frenoDe(pads: readonly MandoConectado[], l: LecturaDelMando): number {
    const f = this.fichas.freno;
    const pad = f?.de ? pads.find((p) => p.index === f.de!.index) : undefined;
    if (f?.de && pad) {
      const v = (1 + crudoDelEje(pad, "freno", f.de.e, queAparato(pad))) / 2;
      return Math.max(0, Math.min(1, v));
    }
    return l.brakes ? 1 : 0;
  }

  private mover(que: EjeDeVuelo, v: number): void {
    const f = this.fichas[que];
    if (!f || Math.abs(f.v - v) < SE_NOTA) return;
    f.v = v;
    f.el.style.setProperty("--v", v.toFixed(3));
  }

  /** El punto de la gráfica: dónde está la palanca, y lo que llega al avión. */
  private moverElPunto(que: EjeDeVuelo, pads: readonly MandoConectado[]): void {
    const f = this.fichas[que];
    if (!f?.punto || !f.de) return;
    const pad = pads.find((p) => p.index === f.de!.index);
    if (!pad) return;
    const x = Math.max(-1, Math.min(1, crudoDelEje(pad, que, f.de.e, queAparato(pad))));
    if (Math.abs(f.x - x) < SE_NOTA) return;
    f.x = x;
    f.punto.setAttribute("cx", aX(x));
    f.punto.setAttribute("cy", aY(respuestaDelEje(x, f.de.zona, f.de.e.curva)));
  }

  /** Enciende la ficha del botón mientras se aprieta lo que la hace. */
  private encender(que: BotonDeVuelo, si: boolean): void {
    const b = this.botones[que];
    if (!b || b.apretado === si) return;
    b.apretado = si;
    b.el.classList.toggle("ejes__boton-ficha--apretado", si);
  }
}

const firmaDe = (pads: readonly MandoConectado[]): string =>
  pads.map((p) => `${p.index}:${p.id}`).join("|");

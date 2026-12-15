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
 * Con el panel abierto el vuelo está parado, así que esto lleva su propio
 * bucle, y solo mientras el panel está abierto: en vuelo no cuesta nada.
 */

import {
  EJES_DE_VUELO,
  EscuchaDeEje,
  aFabrica,
  asignar,
  guardarAsignaciones,
  invertir,
  leerAsignaciones,
  tieneAlgo,
  type EjeDeVuelo,
  type TablaDeEjes,
} from "../flight/asignacion-de-ejes";
import { JuntaDeMandos, queAparato, type MandoConectado } from "../flight/mandos-fisicos";
import type { Propulsion } from "../flight/aircraft";
import { t, type TranslationKey } from "../i18n";
import { dibujoDelMotor } from "./pictogramas";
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
function dibujo(que: EjeDeVuelo, motor: Propulsion): string {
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
  return `
      ${FLECHA_DOBLE}
      <path d="M8 45 V40 Q24 30 40 40 V45 Z" />
      <g class="ejes__mueve">
        <rect x="22.6" y="16" width="2.8" height="24" />
        <rect x="16" y="10" width="16" height="8" rx="3" />
      </g>
      <g class="ejes__efecto">${dibujoDelMotor(motor, 66, 24, motor === "chorro" ? 10 : 12)}</g>`;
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

export class EjesDelMando {
  private escucha: { que: EjeDeVuelo; oido: EscuchaDeEje } | null = null;
  /** El que se acaba de asignar: luce un momento, que se vea que se quedó. */
  private recien: EjeDeVuelo | null = null;
  private readonly junta = new JuntaDeMandos();
  /** Qué mandos había la última vez que se pintó. */
  private firma = "";
  private cuadro: number | null = null;
  private fichas: Partial<Record<EjeDeVuelo, { el: HTMLElement; v: number }>> = {};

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
    return this.escucha !== null;
  }

  /** La parte entera, o nada si no hay mando. */
  html(simple: boolean, motor: Propulsion): string {
    const pads = this.mandos();
    this.firma = firmaDe(pads);
    if (!pads.length) return "";
    const tabla = leerAsignaciones();
    const fichas = EJES_DE_VUELO.map((que) => this.ficha(que, pads, tabla, simple, motor)).join("");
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
    return `
      <section class="ejes" aria-labelledby="ejes-titulo">
        <h3 id="ejes-titulo" class="ejes__titulo${simple ? " ejes__titulo--oculto" : ""}">${t("ejes.titulo")}</h3>
        ${simple ? "" : `<p class="teclas__pista">${t("ejes.pista")}</p>`}
        <div class="ejes__fichas">${fichas}</div>
        <div class="ejes__aparatos">${aparatos}</div>
      </section>`;
  }

  private ficha(
    que: EjeDeVuelo,
    pads: readonly MandoConectado[],
    tabla: TablaDeEjes,
    simple: boolean,
    motor: Propulsion,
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
        ? t("ejes.de", { n: asignado.eje + 1, aparato: nombreCorto(de.id) })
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
          <svg class="ejes__dibujo" viewBox="0 0 80 48" aria-hidden="true">${dibujo(que, motor)}</svg>
          <span class="ejes__via${que === "gas" ? " ejes__via--gas" : ""}"><span class="ejes__punto"></span></span>
        </button>
        ${
          asignado && de
            ? `<button class="ejes__invertir" type="button" data-ejes-invertir="${que}"
                       data-ejes-de="${de.index}" aria-pressed="${asignado.invertido}"
                       aria-label="${escapar(t("ejes.alReves", { que: nombre }))}">${AL_REVES}</button>`
            : ""
        }
        ${simple ? "" : `<span class="ejes__nombre" aria-hidden="true">${escapar(nombre)}</span>`}
        <span class="ejes__de${simple ? " ejes__de--oculto" : ""}" aria-live="polite">${escapar(dice)}</span>
      </div>`;
  }

  /** Después de pintar: dónde está cada ficha, para moverla sin buscarla. */
  trasPintar(): void {
    this.fichas = {};
    for (const que of EJES_DE_VUELO) {
      const el = this.raiz.querySelector<HTMLElement>(`[data-ejes-ficha="${que}"]`);
      if (el) this.fichas[que] = { el, v: Number.NaN };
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
    this.escucha = { que, oido: new EscuchaDeEje(performance.now() / 1000) };
    this.recien = null;
    // Mientras se escucha, la palanca del mando de consola no recorre el panel.
    ejesOcupados(true);
    this.repintarConFoco(`[data-ejes-asignar="${que}"]`);
  }

  /** Deja de escuchar sin asignar nada: Escape, otro toque o el plazo. */
  dejarDeEscuchar(): void {
    if (!this.escucha) return;
    const que = this.escucha.que;
    this.escucha = null;
    ejesOcupados(false);
    this.repintarConFoco(`[data-ejes-asignar="${que}"]`);
  }

  private repintarConFoco(selector: string): void {
    this.repintar();
    this.raiz.querySelector<HTMLElement>(selector)?.focus();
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
    this.recien = null;
    ejesOcupados(false);
  }

  /** Un fotograma: si cambian los mandos se repinta; si no, se mueven los dibujos. */
  mirar(ahora: number): void {
    const pads = this.mandos();
    if (firmaDe(pads) !== this.firma) {
      if (!pads.length) this.escucha = null;
      ejesOcupados(this.escucha !== null);
      this.repintar();
      return;
    }
    if (!pads.length) return;
    if (this.escucha) {
      const r = this.escucha.oido.mirar(pads, ahora);
      if (r === "nada") return this.dejarDeEscuchar();
      if (r) {
        const que = this.escucha.que;
        guardarAsignaciones(asignar(leerAsignaciones(), r.id, que, r.eje, pads.map((p) => p.id)));
        this.escucha = null;
        this.recien = que;
        ejesOcupados(false);
        this.repintarConFoco(`[data-ejes-asignar="${que}"]`);
        return;
      }
    }
    this.junta.ponerAsignaciones(leerAsignaciones());
    const l = this.junta.leer(pads).lectura;
    if (!l) return;
    this.mover("alabeo", l.roll);
    this.mover("cabeceo", l.pitch);
    this.mover("timon", l.rudder);
    this.mover("gas", l.throttle ?? 0);
  }

  private mover(que: EjeDeVuelo, v: number): void {
    const f = this.fichas[que];
    if (!f || Math.abs(f.v - v) < SE_NOTA) return;
    f.v = v;
    f.el.style.setProperty("--v", v.toFixed(3));
  }
}

const firmaDe = (pads: readonly MandoConectado[]): string =>
  pads.map((p) => `${p.index}:${p.id}`).join("|");

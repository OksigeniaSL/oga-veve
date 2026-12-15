/**
 * La pantalla de teclas.
 *
 * Hace dos cosas y la segunda importa más que la primera.
 *
 * La primera es dejar cambiar las teclas, porque de fábrica las flechas y el
 * motor caen todos en la mitad derecha del teclado y hay que volar con las
 * dos manos amontonadas. En una cabina de verdad una mano lleva el mando y la
 * otra el motor, cada una en su lado.
 *
 * La segunda es que **es la lista de lo que existe**. Quien lo probó llevaba
 * semanas sin saber que la B frenaba, y no por despiste: no había forma de
 * enterarse. Un mando que no se anuncia no existe. Por eso esta pantalla
 * enseña todas las acciones aunque nadie vaya a cambiar ninguna, y por eso
 * dice qué hace cada una con palabras y no solo la tecla.
 */

import {
  ACCIONES,
  ORDEN,
  nombreDeTecla,
  type Accion,
  type Keymap,
} from "../flight/keymap";
import { t, type TranslationKey } from "../i18n";
import type { Propulsion } from "../flight/aircraft";
import { Panel } from "./panel";
import { armarPanel } from "./concha";
import { botonDeNoExplicar } from "./no-volver-a-explicar";
import { motorMas, motorMenos } from "./pictogramas";
import { DIBUJOS } from "./senal";
import { FRENO_DEL_HELICOPTERO } from "./dibujos-del-helicoptero";
import { EjesDelMando } from "./ejes-del-mando";

/*
 * Los dibujos de las teclas. En SVG y no emoji: un emoji se ve distinto en
 * cada sistema y aquí lo que importa es que la flecha de subir sea siempre
 * la misma flecha.
 */
const flecha = (d: string): string =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" /></svg>`;

const FLECHA_ARR = flecha("M12 4 L20 14 H15 V21 H9 V14 H4 Z");
const FLECHA_ABA = flecha("M12 21 L4 11 H9 V4 H15 V11 H20 Z");
const FLECHA_IZQ = flecha("M3 12 L13 4 V9 H21 V15 H13 V20 Z");
const FLECHA_DER = flecha("M21 12 L11 20 V15 H3 V9 H11 V4 Z");

/**
 * Las cuatro flechas, para quien dibuja teclas fuera de esta pantalla: el modo
 * inicio enseña las mismas, que una flecha de subir que cambia de pinta según
 * dónde se mire ya no es la misma flecha. Ver `ui/inicio.ts`.
 */
export const FLECHAS = {
  arriba: FLECHA_ARR,
  abajo: FLECHA_ABA,
  izquierda: FLECHA_IZQ,
  derecha: FLECHA_DER,
} as const;

/*
 * El motor con su flecha vive en `pictogramas.ts`, que es de donde lo sacan
 * también los botones del motor del HUD. Estaban dibujados dos veces y solo
 * uno de los dos llevaba flecha: la del HUD eran dos hélices del mismo dibujo
 * en dos tamaños, y no se distinguían. Y es hélice o reactor según el avión:
 * ver `setMotor`.
 */

/*
 * **El freno es el avión y la barra, no la mano.** La mano es «alto» —la dice
 * el señalero y la dice la tarjeta de esperar—, y el botón de frenar del HUD
 * ya se había cambiado a este dibujo por eso mismo. Aquí seguía la mano: la
 * misma acción con dos dibujos según dónde se mirara.
 */
const FRENO = DIBUJOS.freno;

/** La llave de contacto, la misma que la tarjeta de «arrancá el motor». */
const LLAVE = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="8" cy="8" r="4.6" />
    <circle cx="8" cy="8" r="1.7" fill="rgba(0,0,0,.55)" />
    <path d="M11 9.6 L20.5 19.1 L18.4 21.2 L16.6 19.4 L15.2 20.8 L13.4 19 L14.8 17.6 L12.9 15.7
             L11.5 17.1 L9.7 15.3 L11.1 13.9 L9.2 12 Z" />
  </svg>
`;

/**
 * El ojo: cambiar el punto de vista.
 *
 * Un ojo y no una cámara. Una cámara es un aparato y hay que saber para qué
 * sirve; un ojo es desde dónde se mira, que es literalmente lo que hace esta
 * tecla — persecución, cabina, ala. Y quien juega no lee, así que el dibujo es
 * la explicación entera.
 */
export const OJO = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 5.4c-4.6 0-8.2 3.3-9.6 6.6 1.4 3.3 5 6.6 9.6 6.6s8.2-3.3
             9.6-6.6C20.2 8.7 16.6 5.4 12 5.4Z" />
    <circle cx="12" cy="12" r="3.4" fill="rgba(0,0,0,.55)" />
  </svg>
`;

/**
 * Qué dibujo lleva cada mando en el teclado pintado. Solo los que un niño
 * necesita: nada de flaps, ni de idioma, ni de créditos.
 *
 * **Y el motor, que faltaba.** Es la primera tecla que se pulsa en toda la
 * partida —la tarjeta lo pide antes que nada— y era la única que no salía
 * marcada: el juego decía «pulsá la I» y en el mapa de teclas la I estaba
 * apagada como cualquier otra letra.
 */
const GLIFOS: Partial<Record<Accion, string>> = {
  engine: LLAVE,
  pitchUp: FLECHA_ARR,
  pitchDown: FLECHA_ABA,
  rollLeft: FLECHA_IZQ,
  rollRight: FLECHA_DER,
  brakes: FRENO,
  /*
   * **Y el punto de vista, que faltaba.** La tecla existe desde hace tiempo y
   * cicla tres cámaras —persecución, cabina, ala—, pero en el teclado dibujado
   * salía apagada como cualquier letra sin función. Es la tercera vez que pasa
   * lo mismo: antes fue el motor y después el gas. Un mando que no se anuncia
   * no existe, y la vista desde la cabina es de las cosas que más se piden.
   */
  camera: OJO,
};

/**
 * Los mandos que en el helicóptero se llaman de otra manera: el gas es el
 * colectivo y el timón, los pedales del rotor de cola.
 */
const NOMBRE_EN_EL_HELICOPTERO: Partial<Record<Accion, TranslationKey>> = {
  throttleUp: "tecla.colectivoArriba",
  throttleDown: "tecla.colectivoAbajo",
  yawLeft: "tecla.pedalIzquierdo",
  yawRight: "tecla.pedalDerecho",
};

/**
 * El teclado, dibujado entero y con las filas escalonadas como el de verdad.
 *
 * Entero a propósito, y esto es lo importante: **el niño mira la pantalla,
 * la compara con el teclado que tiene delante y encuentra la tecla por dónde
 * está**, no por cómo se llama. Siete teclas sueltas no sirven para eso — hay
 * que ver el conjunto para poder situarse en él.
 *
 * Las teclas sin función salen apagadas, y ahí siguen: quitarlas rompería la
 * comparación, que es justo lo único que esta pantalla tiene que conseguir.
 *
 * Cada tecla se nombra por su código físico. Es lo correcto aquí: lo que se
 * está enseñando es **una posición**.
 */
const FILAS: ReadonlyArray<{ sangria: number; teclas: readonly string[] }> = [
  {
    sangria: 0,
    teclas: [
      "Digit1",
      "Digit2",
      "Digit3",
      "Digit4",
      "Digit5",
      "Digit6",
      "Digit7",
      "Digit8",
      "Digit9",
      "Digit0",
      "Minus",
      "Equal",
    ],
  },
  {
    sangria: 0.5,
    teclas: [
      "KeyQ",
      "KeyW",
      "KeyE",
      "KeyR",
      "KeyT",
      "KeyY",
      "KeyU",
      "KeyI",
      "KeyO",
      "KeyP",
    ],
  },
  {
    sangria: 0.8,
    teclas: [
      "KeyA",
      "KeyS",
      "KeyD",
      "KeyF",
      "KeyG",
      "KeyH",
      "KeyJ",
      "KeyK",
      "KeyL",
    ],
  },
  {
    sangria: 1.2,
    teclas: ["KeyZ", "KeyX", "KeyC", "KeyV", "KeyB", "KeyN", "KeyM"],
  },
];

export class KeyScreen {
  /** Sin letras: teclado dibujado. Con letras: la tabla de siempre. */
  private simple = false;

  /**
   * Qué mueve la palanca de hoy: el gas lleva su hélice o su fan, y el
   * colectivo del helicóptero, el helicóptero. Ver `glifoDe`.
   */
  private motor: Propulsion = "helice";
  setMotor(motor: Propulsion): void {
    if (motor === this.motor) return;
    this.motor = motor;
    if (!this.root.hidden) this.render();
  }

  /**
   * El dibujo de cada mando, con el aparato de hoy.
   *
   * **Y en el helicóptero, los pedales.** En un avión de los peldaños de abajo
   * el timón va solo y no se anuncia; en el helicóptero, parado en el aire, los
   * pedales son lo único que lo hace girar —la palanca lo mueve de lado—, así
   * que sin ellos no hay forma de encararlo hacia donde se quiere ir.
   */
  private glifoDe(accion: Accion | null): string | undefined {
    if (accion === null) return undefined;
    const helicoptero = this.motor === "rotor";
    if (accion === "throttleUp") return motorMas(this.motor);
    if (accion === "throttleDown") return motorMenos(this.motor);
    if (helicoptero && accion === "brakes")
      return `<svg viewBox="0 0 24 24" aria-hidden="true">${FRENO_DEL_HELICOPTERO}</svg>`;
    if (helicoptero && accion === "yawLeft") return DIBUJOS["pie-izquierdo"];
    if (helicoptero && accion === "yawRight") return DIBUJOS["pie-derecho"];
    return GLIFOS[accion];
  }

  /** El nombre de cada mando en la tabla, con el de los mandos del helicóptero. */
  private nombreDe(accion: Accion): TranslationKey {
    if (this.motor === "rotor") {
      const suyo = NOMBRE_EN_EL_HELICOPTERO[accion];
      if (suyo) return suyo;
    }
    return ACCIONES[accion].label;
  }

  /**
   * Si en el peldaño de hoy el toque de flecha mueve el compensador. En el
   * del dibujo no —ver `compensadorVivo` en `flight/input.ts`—, y enseñar
   * ahí un mando que no hace nada sería enseñar que los mandos son adorno.
   */
  private compensador = true;
  setCompensador(vivo: boolean): void {
    if (vivo === this.compensador) return;
    this.compensador = vivo;
    if (!this.root.hidden) this.render();
  }

  /** Teclas pulsadas ahora mismo, para encender su dibujo. */
  private readonly pulsadas = new Set<string>();

  /**
   * **Lo que pasa al abrirse y al cerrarse, que lo decide el juego**: la
   * explicación en voz, si toca, y si se ofrece «no volver a explicar». Es
   * de las pantallas que salen de golpe —la primera vez que hay teclado se
   * abre sola— y se explican como todas: ver `flight/explicacion-al-abrir.ts`.
   */
  alAbrir: (() => { readonly ofrecerQuitarla: boolean; readonly conLetras: boolean }) | null = null;
  alNoExplicar: (() => void) | null = null;
  alCerrar: (() => void) | null = null;
  private noExplicar: { readonly conLetras: boolean } | null = null;

  private readonly root: HTMLElement;
  private readonly keymap: Keymap;
  /**
   * El foco no se sale del panel, y vuelve a su sitio al cerrar.
   *
   * Sin Escape: aquí Escape cancela la captura de una tecla antes que cerrar,
   * y esa decisión es de esta pantalla. Ver `ui/panel.ts`.
   */
  private readonly panel: Panel;

  /** Qué acción está esperando una tecla nueva, si alguna. */
  private capturando: Accion | null = null;

  /**
   * **Los ejes del mando, asignados moviéndolos**, que solo salen con un mando
   * puesto. Ver `ui/ejes-del-mando.ts`.
   */
  private readonly ejes: EjesDelMando;

  constructor(root: HTMLElement, keymap: Keymap) {
    this.root = root;
    this.keymap = keymap;
    this.panel = new Panel(root, () => this.hide(), false);
    this.root.hidden = true;
    this.ejes = new EjesDelMando(root, () => {
      if (!this.root.hidden) this.render();
    });

    this.root.addEventListener("click", (event) => {
      const bruto = event.target as HTMLElement;
      if (bruto === this.root) return this.hide();
      // Del elemento que recibió el clic se sube al botón: si dentro hay un
      // dibujo, el clic llega al dibujo y no al botón, y no pasaba nada.
      const target = bruto.closest<HTMLElement>("button") ?? bruto;
      const accion = target.dataset.accion as Accion | undefined;
      if (target.classList.contains("no-explicar")) {
        this.alNoExplicar?.();
        this.noExplicar = null;
        target.remove();
        // El foco no se queda en el aire: pasa a cerrar, que es lo que queda.
        this.root.querySelector<HTMLElement>('[data-accion="cerrar"]')?.focus();
        return;
      }
      if (this.ejes.tocar(target)) return;
      if (accion) this.capture(accion);
      if (target.dataset.todo === "restaurar") {
        this.keymap.restoreAll();
        this.capturando = null;
        this.render();
      }
      if (target.dataset.mano) {
        this.keymap.setMano(target.dataset.mano as "izquierda" | "derecha");
        this.render();
      }
      // Y el mismo atributo muerto que tenía el cuaderno: el botón se dibuja
      // con `data-accion="cerrar"` desde que los paneles tienen anatomía
      // común. Ver `cuaderno.ts` y `concha.ts`.
      if (target.closest?.('[data-accion="cerrar"]')) this.hide();
    });

    // La captura se hace aquí y en fase de captura, para llegar antes que el
    // juego: mientras se espera una tecla, esa tecla no debe volar el avión.
    window.addEventListener("keydown", this.onKeyDown, true);
    window.addEventListener("keyup", this.onKeyUp, true);
  }

  private onKeyUp = (event: KeyboardEvent): void => {
    if (this.pulsadas.delete(event.code) || this.pulsadas.delete(event.key))
      this.paintPressed();
  };

  private onKeyDown = (event: KeyboardEvent): void => {
    if (this.root.hidden) return;

    // En la cara de dibujos, la tecla se enciende. Es todo el tutorial: se
    // aprieta algo y algo responde.
    if (this.simple && !this.capturando) {
      this.pulsadas.add(event.code);
      if (event.key.length === 1) this.pulsadas.add(event.key);
      this.paintPressed();
    }

    if (event.key === "Escape") {
      event.stopPropagation();
      // Escuchando un eje, Escape lo deja estar, como a una tecla.
      if (this.ejes.escuchando) {
        this.ejes.dejarDeEscuchar();
      } else if (this.capturando) {
        this.capturando = null;
        this.render();
      } else {
        this.hide();
      }
      return;
    }

    if (!this.capturando) return;

    event.preventDefault();
    event.stopPropagation();
    // Se guarda el carácter cuando la tecla lo tiene y el código cuando no.
    // Es lo que hace que una tecla asignada en un teclado español siga
    // significando lo mismo, en vez de nombrar una posición del americano.
    const tecla = event.key.length === 1 ? event.key : event.code;
    this.keymap.assign(this.capturando, tecla);
    this.capturando = null;
    this.render();
  };

  /**
   * Qué cara enseña.
   *
   * En los peldaños sin letras, un teclado dibujado con las teclas que
   * importan y su dibujo encima; se encienden al pulsarlas de verdad, que es
   * la única manera de aprenderse un mando a los cuatro años: probándolo y
   * viendo que responde. En los peldaños con letras, la tabla completa, que
   * es lo que quiere quien viene a reasignar teclas.
   *
   * Se me olvidó la regla 2 del AGENTS.md al hacer esta pantalla y salió una
   * tabla de diecinueve filas de texto delante de una niña que no lee.
   */
  setSimple(simple: boolean): void {
    this.simple = simple;
    if (!this.root.hidden) this.render();
  }

  get visible(): boolean {
    return !this.root.hidden;
  }

  toggle(): void {
    if (this.root.hidden) this.show();
    else this.hide();
  }

  show(): void {
    // Se pinta **antes** de enseñarlo: el encierro lleva el foco al primer
    // mando de dentro, y si todavía no hay nada dentro no hay a dónde
    // llevarlo.
    const vez = this.alAbrir?.() ?? null;
    this.noExplicar = vez?.ofrecerQuitarla ? { conLetras: vez.conLetras } : null;
    this.render();
    this.panel.abrir();
    // Con el panel abierto se miran los mandos: si se enchufa uno, sale.
    this.ejes.arrancar();
    /*
     * El encierro lleva el foco a lo primero de dentro, y lo primero ahora es
     * «no volver a explicar», arriba: un Enter de más dejaría la pantalla muda
     * para siempre. El foco va a donde iba antes de que existiera.
     */
    if (document.activeElement?.classList.contains("no-explicar")) {
      const otro = [...this.root.querySelectorAll<HTMLElement>("button, input, [tabindex]")].find(
        (e) => !e.classList.contains("no-explicar") && e.tabIndex >= 0,
      );
      otro?.focus();
    }
  }

  hide(): void {
    const abierta = !this.root.hidden;
    this.capturando = null;
    this.ejes.parar();
    this.panel.cerrar();
    // Quien cierra ya no está mirando: la explicación, si sonaba, se calla.
    if (abierta) this.alCerrar?.();
  }

  private capture(accion: Accion): void {
    this.capturando = accion;
    this.render();
  }

  /** Enciende las teclas dibujadas que están pulsadas ahora mismo. */
  private paintPressed(): void {
    // Se guarda la acción en el atributo y las teclas se consultan al mapa.
    // Antes iban serializadas en el propio atributo con un separador que no
    // sobrevive a pasar por HTML, así que nunca coincidía ninguna y las
    // teclas no se encendían jamás. Y de paso esto no se queda desfasado
    // cuando alguien cambia una tecla.
    for (const cap of this.root.querySelectorAll<HTMLElement>("[data-cap]")) {
      cap.classList.toggle(
        "tecla--pulsada",
        this.pulsadas.has(cap.dataset.cap!),
      );
    }
  }

  /** Una tecla del teclado dibujado, encendida si tiene función. */
  private cap(code: string, extra = ""): string {
    // **Se encienden las dos, la de cada mano.** Antes solo se encendía una,
    // por no plantar la pregunta «¿en qué quedamos?» en pantalla. Pero es que
    // no hay dos respuestas: el gas se mueve con «+/−» y con «X/Z» desde
    // siempre, y esta pantalla existe para compararla con el teclado de
    // verdad. Enseñar la mitad de lo que funciona es lo que confunde.
    const accion = this.keymap.isAnnounced(code)
      ? this.keymap.actionFor(code)
      : null;
    const glifo = this.glifoDe(accion);
    const clases = ["tecla", extra, glifo ? "tecla--activa" : ""]
      .filter(Boolean)
      .join(" ");
    return `
      <div class="${clases}" data-cap="${code}">
        ${glifo ?? ""}
        <span class="tecla__letra">${nombreDeTecla(code)}</span>
      </div>
    `;
  }

  /**
   * **El teclado dibujado sale siempre, y la tabla va debajo.**
   *
   * Estaba al revés: el dibujo solo para los peldaños que no leen y, para todos
   * los demás, una tabla de dieciséis filas de texto. O sea que casi nadie veía
   * el dibujo, y quien lo vio se lo dijo así: «no me puedo creer que en lugar de
   * mejorar la imagen del teclado hayas vuelto a esto».
   *
   * Y tenía razón por partida doble. Un teclado dibujado no es una versión
   * simplificada para niños: **es la única forma de encontrar una tecla por
   * dónde está en vez de por cómo se llama**, y eso sirve igual a los cuarenta
   * años. La tabla no sobra —hay que poder cambiar una tecla— pero es una
   * pantalla de ajustes, no una explicación.
   */
  private render(): void {
    const teclado = this.mapaDeTeclas();
    const tabla = this.simple ? "" : this.tablaDeCambios();
    this.root.innerHTML = armarPanel({
      titulo: t("teclas.title"),
      panel: "keys",
      clase: "creditos__panel teclado",
      acciones: [
        ...(this.simple
          ? []
          : [{ dice: t("teclas.restore"), como: "restaurar" }]),
        { dice: t("teclas.close"), como: "cerrar", principal: true },
      ],
      cuerpo: `
        ${teclado}
        ${this.compensador ? this.toqueDeFlecha() : ""}
        ${this.conMando()}
        ${this.ejes.html(this.simple, this.motor)}
        ${tabla}
      `,
    });
    this.ejes.trasPintar();
    if (this.noExplicar)
      this.root
        .querySelector(".concha__cabecera")
        ?.insertAdjacentHTML(
          "beforeend",
          botonDeNoExplicar(this.noExplicar.conLetras, "teclado__no-explicar"),
        );
    this.paintPressed();
  }

  /**
   * **El toque corto de la flecha**, dibujado: la flecha tocada una vez y la
   * aguja del TRIM que sube un diente y se queda.
   *
   * Es un mando que no se descubre solo —la flecha siempre fue palanca y
   * nada más—, y un mando que no se anuncia no existe. El dibujo es la
   * explicación para quien no lee: la tecla, un golpecito, y el mismo
   * indicador que sale en el vuelo con la aguja movida. La frase va debajo
   * para quien sí lee. Ver `flight/palanca-de-teclado.ts`.
   */
  private toqueDeFlecha(): string {
    return `
      <div class="teclas__toque">
        <svg class="teclas__toque-dibujo" viewBox="0 0 120 44" aria-hidden="true">
          <rect x="4" y="6" width="32" height="32" rx="6" class="teclas__toque-tecla" />
          <path d="M20 13 L28 24 H23 V31 H17 V24 H12 Z" class="teclas__toque-flecha" />
          <circle cx="47" cy="22" r="3" class="teclas__toque-golpe" />
          <path d="M58 22 H76 M71 17 L76 22 L71 27" class="teclas__toque-lleva" />
          <line x1="98" y1="6" x2="98" y2="38" class="teclas__toque-via" />
          <line x1="93" y1="22" x2="103" y2="22" class="teclas__toque-centro" />
          <rect x="91" y="15" width="14" height="3.5" rx="1.5" class="teclas__toque-aguja" />
          <path d="M112 16 L116 11 L120 16" class="teclas__toque-paso" />
        </svg>
        <span class="teclas__toque-rotulo">TRIM</span>
        ${
          this.simple
            ? ""
            : `<p class="teclas__pista">${t("teclas.toque")}</p>`
        }
      </div>
    `;
  }

  /**
   * **Y que se puede jugar con mando o con joystick**, que no lo decía nadie.
   *
   * El mando de consola funcionaba desde hace tiempo y el joystick de vuelo
   * se lee con su reparto —ver `flight/mandos-fisicos.ts`—, pero un mando que
   * no se anuncia no existe. Dibujado, para quien no lee: un mando y un
   * joystick, que es lo que hay que enchufar. La frase, para quien lee.
   */
  private conMando(): string {
    return `
      <div class="teclas__toque teclas__mando">
        <svg class="teclas__toque-dibujo" viewBox="0 0 120 44" aria-hidden="true">
          <path class="teclas__toque-tecla"
                d="M10 14 Q10 9 17 9 H43 Q50 9 50 14 L54 31 Q55 37 49 37 Q45 37 42 31 H18
                   Q15 37 11 37 Q5 37 6 31 Z" />
          <circle cx="21" cy="18" r="4" class="teclas__toque-flecha" />
          <circle cx="37" cy="25" r="4" class="teclas__toque-flecha" />
          <circle cx="42" cy="15" r="1.8" class="teclas__toque-golpe" />
          <rect x="82" y="34" width="34" height="7" rx="3" class="teclas__toque-tecla" />
          <path d="M99 34 V16" class="teclas__toque-via" />
          <rect x="93" y="5" width="12" height="13" rx="4" class="teclas__toque-tecla" />
          <circle cx="99" cy="9" r="1.8" class="teclas__toque-golpe" />
        </svg>
        <span class="teclas__toque-rotulo"></span>
        ${this.simple ? "" : `<p class="teclas__pista">${t(this.motor === "rotor" ? "teclas.mandoHelicoptero" : "teclas.mando")}</p>`}
      </div>
    `;
  }

  /** La tabla de cambiar teclas. Ajustes, no explicación: va debajo y discreta. */
  private tablaDeCambios(): string {
    const filas = ORDEN.map((accion) => {
      const esperando = this.capturando === accion;
      const teclas = this.keymap
        .keys(accion)
        .map(nombreDeTecla)
        // Sin repetidos: las dos mayúsculas o los dos controles se ven como
        // una sola tecla, que es como los ve quien está mirando el teclado.
        .filter((nombre, i, todas) => todas.indexOf(nombre) === i)
        // Cada tecla en su elemento, y el hueco lo pone la hoja: unidas con
        // puntos medios eran una huella de hecho con IA. El espacio de en
        // medio no se ve en la caja flexible y el lector de pantalla lo oye.
        .map((nombre) => `<span>${nombre}</span>`)
        .join(" ");
      return `
        <tr>
          <th scope="row">${t(this.nombreDe(accion))}</th>
          <td>
            <button class="teclas__tecla${esperando ? " teclas__tecla--esperando" : ""}"
                    type="button" data-accion="${accion}">
              ${esperando ? t("teclas.pulsa") : `<span class="teclas__varias">${teclas}</span>`}
            </button>
          </td>
        </tr>
      `;
    }).join("");

    return `
      <details class="teclas__cambiar">
        <summary>${t("teclas.cambiar")}</summary>
        <p class="teclas__pista">${t("teclas.hint")}</p>
        <table class="teclas__tabla"><tbody>${filas}</tbody></table>
      </details>
    `;
  }

  /**
   * La cara para quien no lee: teclas dibujadas, sin una sola palabra.
   *
   * Se enseñan las dos teclas de cada mando —la de la izquierda y la de la
   * derecha—, porque enseñar solo una obliga a elegir por quien juega, y el
   * motivo de todo esto era justamente que cada mano tenga su lado.
   */
  /** El teclado dibujado: el mapa, con la mano y los mandos encima. */
  private mapaDeTeclas(): string {
    const filas = FILAS.map(
      ({ sangria, teclas }) =>
        `<div class="fila" style="padding-left:${sangria * 2.6}em">${teclas.map((k) => this.cap(k)).join("")}</div>`,
    ).join("");

    // La barra espaciadora y el bloque de flechas, que en un teclado de
    // verdad están aparte y son lo primero que un niño reconoce.
    const abajo = `
      <div class="fila fila--abajo">
        <div class="teclado__espacio">${this.cap("Space", "ancha")}</div>
        <div class="teclado__flechas">
          <div class="fila">${this.cap("ArrowUp")}</div>
          <div class="fila">${this.cap("ArrowLeft")}${this.cap("ArrowDown")}${this.cap("ArrowRight")}</div>
        </div>
      </div>
    `;

    return `
        <!--
          Con qué mano se lleva el motor. Va arriba y con dibujos de mano
          porque es lo primero que hay que decidir y no hace falta leer para
          entenderlo: se toca la mano con la que se maneja.
        -->
        <div class="mano" role="group" aria-label="${t("teclas.mano")}">
          ${["izquierda", "derecha"]
            .map(
              (m) => `
            <button class="mano__opcion" type="button" data-mano="${m}"
                    aria-pressed="${this.keymap.mano === m}" aria-label="${t(
                      m === "izquierda" ? "teclas.zurda" : "teclas.diestra",
                    )}">
              <svg viewBox="0 0 24 24" aria-hidden="true"
                   style="transform:scaleX(${m === "izquierda" ? -1 : 1})">
                <path d="M8 21 v-6.4 l-2.6-2.6 a1.5 1.5 0 0 1 2.1-2.1 L9.4 12.4 V4.4
                         a1.4 1.4 0 0 1 2.8 0 v5.4 V3.8 a1.4 1.4 0 0 1 2.8 0 V9.8
                         V5 a1.4 1.4 0 0 1 2.8 0 V14.6 A6.4 6.4 0 0 1 11.6 21 Z" />
              </svg>
            </button>`,
            )
            .join("")}
        </div>
        <div class="teclado__mapa">${filas}${abajo}</div>
    `;
  }
}

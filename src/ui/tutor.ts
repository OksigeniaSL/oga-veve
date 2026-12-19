/**
 * Tutor de despegue: una sola cosa que hacer, en cada momento.
 *
 * Existe porque el primer adulto que probó el juego no supo despegar. Si no
 * lo saca alguien que sabe lo que es un acelerador, no lo va a sacar una
 * niña de cinco años, y el público empieza ahí.
 *
 * No es un tutorial con pantallas ni con texto que haya que leer: es un
 * cartel grande que mira el estado del avión y dibuja **la tecla que hay que
 * pulsar ahora**, con su forma y su nombre, para que se pueda comparar con
 * el teclado de verdad y encontrarla. La palabra de debajo es un extra para
 * quien ya lee, no el mensaje. Ver AGENTS.md, regla 2.
 *
 * La primera versión usaba glifos sueltos y el del acelerador (⇧) se leía
 * igual que la flecha de tirar (↑): dos pasos seguidos con la misma forma.
 * De ahí que ahora se dibuje la tecla entera, ancha o cuadrada, que es como
 * se distinguen en el teclado.
 *
 * **Y las frases no nombran teclas.** Decían «dale motor con el más» y «bajá
 * el motor con el menos», con la tecla escrita a mano dentro del texto. En
 * cuanto el dibujo pasó a salir del mapa —y a enseñar la que de verdad usa
 * quien juega— las dos cosas se contradecían: el cartel dibujaba la Z y
 * debajo ponía «con el menos».
 *
 * No se arregla metiendo el nombre de la tecla en la frase. Se arregla
 * quitándolo: **la tecla ya está dibujada encima, y las palabras solo tienen
 * que decir qué pasa.** Menos texto, imposible de contradecir, y una cosa
 * menos que traducir a tres idiomas.
 *
 * En táctil las teclas no sirven de nada, así que se enseña el mando de la
 * pantalla y el gesto. La tablet es el aparato que más va a usarse.
 *
 * Se apaga solo en cuanto el avión está en el aire, y vuelve a aparecer si
 * se reinicia el vuelo.
 */

import type { FlightState } from "../flight/model";
import { nombreDeTecla, type Accion } from "../flight/keymap";
import { t, type TranslationKey } from "../i18n";
import type { Propulsion } from "../flight/aircraft";
import { escribir, esconder } from "./si-cambia";
import { DIBUJOS } from "./senal";
import { motorMas, motorMenos } from "./pictogramas";
import { type FormaDeHelicoptero, frenoDelHelicoptero, helicopteroVolando } from "./dibujos-del-helicoptero";

/*
 * **Los dibujos del tutor son los del resto del juego, no caracteres.**
 *
 * Eran glifos de texto —⏱, ✋, ✦, ⤳, ⇡—, y dos de ellos son emoji: cada
 * sistema los pinta a su manera, en color o no, y en algunas tabletas no los
 * pinta. Pero lo peor era que **no eran los dibujos del juego**: el freno se
 * pedía con una mano cuando el botón de frenar lleva el avión y la barra, y el
 * gas con una flecha suelta cuando sus botones llevan el motor con su flecha.
 * Un dibujo por significado: el que se ve aquí es el que se busca en pantalla.
 */
const DIBUJO_DEL_TUTOR = {
  masMotor: (motor: Propulsion, forma: FormaDeHelicoptero | null) => motorMas(motor, forma),
  menosMotor: (motor: Propulsion, forma: FormaDeHelicoptero | null) => motorMenos(motor, forma),
  acelerar: () => DIBUJOS.motor,
  tirar: () => DIBUJOS.tirar,
  // Y con el aparato que se vuela, con su forma: ver `ui/dibujos-del-helicoptero.ts`.
  volando: (_motor: Propulsion, forma: FormaDeHelicoptero | null) =>
    forma ? helicopteroVolando(forma) : DIBUJOS.ala,
  frenar: (_motor: Propulsion, forma: FormaDeHelicoptero | null) =>
    forma ? `<svg viewBox="0 0 24 24" aria-hidden="true">${frenoDelHelicoptero(forma)}</svg>` : DIBUJOS.freno,
  salir: () => DIBUJOS.salida,
} as const;
type DibujoDelTutor = keyof typeof DIBUJO_DEL_TUTOR;

/**
 * **La aguja y la Vr del avión que se vuela**, m/s: cuándo se pide tirar y cuánto
 * le falta a la barra de correr.
 *
 * Era una Vr fija de treinta metros por segundo, de ningún manual y contra la
 * verdadera: en la avioneta pedía tirar dos metros por segundo después de que el
 * avión ya pudiera irse, y en el JAZ 90, con su Vr en 66, a menos de la mitad.
 * Ahora es la Vr de la ficha —la misma de la flecha de tirar y de «rotate»— y la
 * indicada con el aire del día, que es contra la que se lee toda V de un manual
 * (enmienda H38e del ADR 0019). Ver `indicadaDe` en `flight/atmosphere.ts`.
 */
export interface AgujaDelTutor {
  readonly indicada: number;
  readonly vr: number;
}

type Step =
  | "colectivo"
  | "throttle"
  | "speed"
  | "pull"
  | "flying"
  | "slow"
  | "frenar"
  | "salir"
  | "done";

/** Por encima de este gas no se puede bajar para aterrizar. */
const APPROACH_THROTTLE = 0.45;

/**
 * Y por debajo de esta altura sobre el terreno no se pide aflojar, m.
 *
 * **Aflojar el motor pegado al suelo es estrellarse.** El consejo miraba solo
 * la distancia al umbral, así que volando bajo por el valle —a veinte metros
 * de una ladera que sube— el cartel pedía quitar gas sin parar, y obedecerlo
 * era tocar la loma: «me pide insistentemente que baje el motor, pero si lo
 * bajo, caigo y me la pego contra el suelo». Y a la vez el aviso de terreno
 * pedía subir: dos carteles del mismo juego diciendo lo contrario.
 *
 * Sesenta metros es la misma altura desde la que empieza a contar el circuito
 * y desde la que se puede mandar al aire: por debajo de eso ya no se está
 * decidiendo nada, se está volando rasante.
 */
const ALTO_PARA_AFLOJAR = 60;

/**
 * Y con cuánto gas se entiende que lo que hay no es una carrera de frenada.
 *
 * Nadie frena con medio motor puesto. Ver `pasoQueToca`.
 */
const GAS_DE_DESPEGUE = 0.5;

/**
 * Por debajo de esta velocidad se ha acabado la carrera de aterrizaje, m/s.
 *
 * Doce metros por segundo son cuarenta y tres por hora: velocidad de rodaje.
 * A partir de ahí lo que toca ya no es frenar, es buscar la salida.
 */
const RODAJE = 12;

interface StepView {
  /**
   * Qué se dibuja. Si es una acción, **la tecla sale del mapa de teclas** y
   * no de aquí: el tutor dibujaba `+` y `−` fijos, así que en cuanto alguien
   * reasignaba una tecla el cartel enseñaba una que ya no hacía nada, y
   * tampoco sabía de las nuevas del lado izquierdo. Un tutor que miente es
   * peor que no tener tutor.
   */
  cue:
    | { kind: "action"; accion: Accion }
    | { kind: "key"; label: string; wide?: boolean }
    | { kind: "dibujo"; dibujo: DibujoDelTutor };
  /** Lo mismo, para quien juega con el dedo. */
  touchCue:
    | { kind: "key"; label: string; wide?: boolean }
    | { kind: "dibujo"; dibujo: DibujoDelTutor };
  key: TranslationKey;
  /**
   * Lo que marca la barra, de 0 a 1, o `null` si este paso no lleva barra.
   *
   * **Es la magnitud, no lo hecho.** Los dos se parecen mientras hay que subir
   * algo y se separan en cuanto hay que bajarlo: el paso de aflojar el motor
   * marcaba «uno menos el gas», así que al obedecer —al bajar la potencia— la
   * barra se **llenaba**. Se pide reducir y la respuesta correcta hace crecer
   * la barra: exactamente al revés de lo que dice el gesto.
   *
   * Ahora la barra es el mando: sube cuando sube el gas y baja cuando baja, y
   * lo que se mueve es la marca de dónde hay que llegar.
   */
  progress: (state: FlightState, throttle: number, aguja: AgujaDelTutor) => number | null;
  /** Dónde está el listón, de 0 a 1, para pintarlo en la barra. */
  objetivo?: (state: FlightState, throttle: number) => number | null;
}

const STEPS: Record<Exclude<Step, "done">, StepView> = {
  /*
   * **El despegue del helicóptero es un paso**: subir el colectivo. No hay
   * carrera, ni velocidad que esperar, ni tirar de la palanca: con más paso en
   * las palas, el helicóptero sube. La barra es ese paso frente al que lo
   * sostiene en el aire, que el juego le da en lugar del gas: se llena hasta
   * que despega. Ver `pasoParaDespegar` en `flight/fdm-helicoptero.ts`.
   */
  colectivo: {
    cue: { kind: "action", accion: "throttleUp" },
    touchCue: { kind: "dibujo", dibujo: "masMotor" },
    key: "tutor.colectivo",
    progress: (_state, paso) => paso,
  },
  throttle: {
    cue: { kind: "action", accion: "throttleUp" },
    touchCue: { kind: "dibujo", dibujo: "masMotor" },
    key: "tutor.throttle",
    progress: (_state, throttle) => throttle,
  },
  speed: {
    cue: { kind: "dibujo", dibujo: "acelerar" },
    touchCue: { kind: "dibujo", dibujo: "acelerar" },
    key: "tutor.speed",
    progress: (_state, _throttle, aguja) => Math.min(1, aguja.indicada / aguja.vr),
  },
  pull: {
    cue: { kind: "action", accion: "pitchUp" },
    touchCue: { kind: "dibujo", dibujo: "tirar" },
    key: "tutor.pull",
    progress: () => null,
  },
  flying: {
    cue: { kind: "dibujo", dibujo: "volando" },
    touchCue: { kind: "dibujo", dibujo: "volando" },
    key: "tutor.flying",
    progress: () => null,
  },
  // Volver a la pista era el paso que faltaba: el tutor enseñaba a despegar
  // y se callaba justo cuando empieza lo difícil. Sin bajar el gas no hay
  // forma de perder velocidad para posarse, y eso no lo adivina nadie.
  slow: {
    cue: { kind: "action", accion: "throttleDown" },
    touchCue: { kind: "dibujo", dibujo: "menosMotor" },
    key: "tutor.slow",
    progress: (_state, throttle) => throttle,
    objetivo: () => APPROACH_THROTTLE,
  },
  /*
   * ── Y después de tocar ─────────────────────────────────────────────────
   *
   * Aquí el tutor se callaba. Enseñaba a despegar, enseñaba a bajar el gas
   * para aproximar, y en cuanto las ruedas tocaban decía «listo» y se
   * apagaba — justo cuando quedan por hacer las tres cosas que nadie adivina:
   * frenar, salir de la pista y llegar al puesto.
   *
   * «No tengo control de velocidad en tierra, no sé dónde tengo que ir.
   * Aterricé a toda la velocidad de la avioneta.»
   *
   * Un vuelo termina cuando el avión está parado en su sitio, no cuando toca
   * el suelo.
   */
  frenar: {
    cue: { kind: "action", accion: "brakes" },
    touchCue: { kind: "dibujo", dibujo: "frenar" },
    key: "tutor.frenar",
    // La barra baja según se frena: de la velocidad de toma a la de rodaje.
    progress: (state) => Math.max(0, Math.min(1, state.airspeed / 45)),
  },
  salir: {
    // La raya verde ya está en el suelo y ya lleva a la salida: lo único que
    // falta es decir que se siga, y eso es un dibujo, no una tecla.
    cue: { kind: "dibujo", dibujo: "salir" },
    touchCue: { kind: "dibujo", dibujo: "salir" },
    key: "tutor.salir",
    progress: () => null,
  },
};

export class Tutor {
  private root: HTMLElement | null = null;
  private cue: HTMLElement | null = null;
  private liston: HTMLElement | null = null;

  /** De dónde sale la tecla que se dibuja. Ver `renderCue`. */
  private teclaDe: ((accion: Accion) => string) | null = null;

  /**
   * Qué mueve la palanca de hoy: decide el dibujo del motor, y con el rotor,
   * los pasos —ver `pasoQueToca`—.
   */
  private motor: Propulsion = "helice";
  /** La forma del helicóptero de hoy, o `null`: ver `ui/dibujos-del-helicoptero.ts`. */
  private forma: FormaDeHelicoptero | null = null;
  setMotor(motor: Propulsion, forma: FormaDeHelicoptero | null): void {
    this.motor = motor;
    this.forma = forma;
  }

  /** Lo último que se pintó en la tarjeta, para no rehacerla en cada fotograma. */
  private cuePintado = "";

  /** Se le da al montar el juego. */
  setKeySource(teclaDe: (accion: Accion) => string): void {
    this.teclaDe = teclaDe;
  }
  private label: HTMLElement | null = null;
  private bar: HTMLElement | null = null;
  private fill: HTMLElement | null = null;

  private step: Step = "throttle";
  private celebrating = 0;
  /** Una vez se ha volado, el guion de despegue no vuelve a aparecer. */
  private hasFlown = false;

  /** Devuelve el marcado, para que el HUD lo inserte con el resto. */
  static markup(): string {
    return `
      <div class="tutor" data-hud="tutor" hidden>
        <div class="tutor__pista" data-hud="tutor-cue" aria-hidden="true"></div>
        <div class="tutor__texto" data-hud="tutor-text"></div>
        <div class="tutor__barra" data-hud="tutor-bar">
          <div data-hud="tutor-fill"></div>
          <div class="tutor__liston" data-hud="tutor-liston" hidden></div>
        </div>
      </div>
    `;
  }

  /** Se llama después de cada repintado del HUD. */
  bind(root: HTMLElement): void {
    this.root = root.querySelector('[data-hud="tutor"]');
    this.cue = root.querySelector('[data-hud="tutor-cue"]');
    this.cuePintado = "";
    this.label = root.querySelector('[data-hud="tutor-text"]');
    this.bar = root.querySelector('[data-hud="tutor-bar"]');
    this.fill = root.querySelector('[data-hud="tutor-fill"]');
    this.liston = root.querySelector('[data-hud="tutor-liston"]');
  }

  /**
   * Si la tarjeta se ve ahora: mientras el tutor enseña una tecla, las teclas
   * que tocan en vuelo se apartan. Ver `ui/teclas-que-tocan.ts`.
   */
  get visible(): boolean {
    return !!this.root && !this.root.hidden;
  }

  /** Vuelve al principio: al reiniciar el vuelo hay que volver a explicar. */
  reset(): void {
    this.step = "throttle";
    this.celebrating = 0;
    this.hasFlown = false;
  }

  /** @param enFinal si el avión viene en final de verdad. Ver `Mirada`. */
  /**
   * Callar mientras manda otro.
   *
   * El tutor se escribió cuando el juego empezaba alineado en la cabecera y su
   * único trabajo era enseñar a despegar. Con el vuelo completo hay un segundo
   * narrador —el plan, que dice «seguí la raya verde» y «pará en la doble
   * raya»— y dos voces dando instrucciones a la vez a alguien de cuatro años
   * es peor que ninguna. Mientras se rueda manda el plan; el tutor vuelve en
   * cuanto el avión está alineado y toca despegar.
   */
  private callado = false;

  silenciar(callado: boolean): void {
    this.callado = callado;
    if (callado) esconder(this.root, true);
  }

  update(
    state: FlightState,
    throttle: number,
    dt: number,
    enFinal: boolean,
    /** La indicada de ahora y la Vr del avión. Ver `AgujaDelTutor`. */
    aguja: AgujaDelTutor,
    /**
     * Si hay una raya verde pintada en el suelo a la que seguir.
     *
     * Hace falta porque el último consejo del tutor es «seguí la raya y salí
     * de la pista», y eso **no siempre se puede hacer**: los escenarios
     * inventados —el Valle de la Cordillera, el Chaco— son una pista en medio
     * del campo, sin calles de rodaje, sin plataforma y sin puesto. Ahí no hay
     * raya ni hay salida, y el cartel pedía las dos cosas: «¿qué raya? ¿y por
     * dónde salgo de esta pista si no hay nada fuera de pista?».
     *
     * También vale para el momento justo después de tocar en un aeropuerto de
     * verdad, antes de que el plan haya trazado la vuelta: mejor callado un
     * segundo que señalando algo que todavía no está.
     */
    hayRaya = true,
    /**
     * Cómo va la velocidad frente a su marca en la final, si alguien la
     * juzga: la misma que mira la instructora de la bajada. Ver
     * `Mirada.velocidad`.
     */
    velocidad: "lento" | "bien" | "rapido" | null = null,
  ): void {
    if (!this.root) return;
    // Esto va en cada imagen: lo que no cambia no se escribe. Ver `ui/si-cambia.ts`.
    if (this.callado) {
      esconder(this.root, true);
      return;
    }

    this.step = this.nextStep(state, throttle, dt, enFinal, aguja, hayRaya, velocidad);

    if (this.step === "done" || state.crashed) {
      esconder(this.root, true);
      return;
    }

    const view = STEPS[this.step];
    esconder(this.root, false);

    if (this.cue) {
      const cue = renderCue(
        isTouch() ? view.touchCue : view.cue,
        this.teclaDe,
        this.motor,
        this.forma,
      );
      // Solo si cambia: con un SVG dentro, rehacerlo sesenta veces por
      // segundo es tirar el DOM y la animación de respirar con él.
      if (cue !== this.cuePintado) {
        this.cue.innerHTML = cue;
        this.cuePintado = cue;
      }
    }
    escribir(this.label, t(view.key));

    const progress = view.progress(state, throttle, aguja);
    esconder(this.bar, progress === null);
    if (this.fill && progress !== null) {
      this.fill.style.width = `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%`;
    }
    // Y el listón, que es lo que convierte «baja el gas» en «baja hasta aquí».
    const meta = view.objetivo?.(state, throttle) ?? null;
    if (this.liston) {
      esconder(this.liston, meta === null || progress === null);
      if (meta !== null) {
        this.liston.style.left = `${Math.round(Math.min(1, Math.max(0, meta)) * 100)}%`;
      }
    }
  }

  /**
   * Qué toca ahora. El orden no es un guion cerrado: se deduce del estado,
   * así que si alguien acelera, frena y vuelve a acelerar, el cartel le
   * sigue en vez de quedarse colgado en un paso.
   */
  private nextStep(
    state: FlightState,
    throttle: number,
    dt: number,
    enFinal: boolean,
    aguja: AgujaDelTutor,
    hayRaya: boolean,
    velocidad: "lento" | "bien" | "rapido" | null,
  ): Step {
    const salida = pasoQueToca(
      {
        paso: this.step,
        celebrando: this.celebrating,
        haVolado: this.hasFlown,
      },
      { state, throttle, dt, hayRaya, enFinal, velocidad, helicoptero: this.motor === "rotor", ...aguja },
    );
    this.celebrating = salida.celebrando;
    this.hasFlown = salida.haVolado;
    return salida.paso;
  }
}

function renderCue(
  cue: StepView["cue"],
  teclaDe: ((accion: Accion) => string) | null,
  motor: Propulsion = "helice",
  forma: FormaDeHelicoptero | null = null,
): string {
  if (cue.kind === "dibujo")
    return `<span class="tutor__glifo">${DIBUJO_DEL_TUTOR[cue.dibujo](motor, forma)}</span>`;

  if (cue.kind === "action") {
    // **Una sola tecla, y la que usa quien está jugando.** Se probó a
    // enseñar las dos —la de cada mano— separadas por una «o», y salió mal:
    // dos teclas juntas se leen como una pareja, «esta sube y esta baja»,
    // cuando en realidad son dos maneras de hacer lo mismo. Con cuatro años
    // eso no lo arregla una «o» pequeña.
    const tecla = teclaDe?.(cue.accion) ?? "";
    return tecla
      ? `<span class="tutor__tecla">${nombreDeTecla(tecla)}</span>`
      : "";
  }

  const wide = cue.wide ? " tutor__tecla--ancha" : "";
  return `<span class="tutor__tecla${wide}">${cue.label}</span>`;
}

/**
 * Dedo o ratón. Se consulta en cada fotograma en vez de una sola vez porque
 * un portátil con pantalla táctil puede cambiar de uno a otro sin recargar.
 */
function isTouch(): boolean {
  return window.matchMedia?.("(pointer: coarse)").matches ?? false;
}

/** Lo que el tutor recuerda de un paso al siguiente. */
export interface Memoria {
  readonly paso: Step;
  /** Cuánto le queda de celebrar el primer despegue, s. */
  readonly celebrando: number;
  /** Si ya se ha volado en este vuelo. */
  readonly haVolado: boolean;
}

/** Lo que el tutor mira del mundo para decidir. */
export interface Mirada extends AgujaDelTutor {
  readonly state: FlightState;
  readonly throttle: number;
  readonly dt: number;
  /** Si hay raya verde a la que seguir. Ver `Tutor.update`. */
  readonly hayRaya: boolean;
  /**
   * Si el avión viene **de verdad** en final: dentro del embudo de la pista.
   *
   * «Cerca del umbral y acercándose» no lo distingue, y por eso está aquí lo
   * mismo que ya usaban los mínimos y la orden de irse al aire: en el viento
   * en cola de un circuito se vuela hacia el umbral con la pista a mil metros
   * por el costado, y dando una vuelta por el valle se pasa cerca sin tener
   * ninguna intención de aterrizar. Ver `enElEmbudoDeFinal`.
   */
  readonly enFinal: boolean;
  /**
   * **Cómo va la velocidad frente a su marca**, si se juzga: `null` si no.
   *
   * El cartel de «bajá el motor» miraba solo la palanca —por encima de
   * cuatro décimas, a quitar—, y en un reactor eso es el gas de una final
   * bien volada. Así salía «bajá el motor» mientras la instructora pedía «un
   * poquito más de gas»: dos consejos contrarios a la vez, y uno de ellos
   * escrito en grande. Ahora solo se pide quitar gas si sobra velocidad, que
   * es lo mismo que mira ella. Ver `flight/consejo-de-la-bajada.ts`.
   */
  readonly velocidad?: "lento" | "bien" | "rapido" | null;
  /**
   * **Si es un helicóptero**, que no corre por la pista: despega subiendo el
   * colectivo, se posa donde estaba y no hay carrera que frenar ni pista de
   * la que salir. Pedirle «frená» al posarse era cosa de avión.
   */
  readonly helicoptero?: boolean;
}

/**
 * Qué consejo toca ahora.
 *
 * **Aparte de la clase y sin tocar el DOM**, que es la regla de la casa para
 * las máquinas de estados pequeñas: el orden no es un guion cerrado, se deduce
 * del estado, y eso se comprueba con pruebas y no volando a mano veinte veces.
 * Lo que la clase hace con el resultado —dibujar una tecla, una barra o
 * esconderse— es otra cosa.
 */
export function pasoQueToca(
  antes: Memoria,
  mirada: Mirada,
): { paso: Step; celebrando: number; haVolado: boolean } {
  const { state, throttle, dt, hayRaya, enFinal } = mirada;
  let { celebrando, haVolado } = antes;

  if (antes.paso === "flying") {
    celebrando -= dt;
    return { paso: celebrando > 0 ? "flying" : "done", celebrando, haVolado };
  }

  if (state.onGround && mirada.helicoptero) {
    // Posado tras volar, ya está; si no, a subir el colectivo.
    return { paso: haVolado ? "done" : "colectivo", celebrando, haVolado };
  }

  if (state.onGround) {
    /*
     * **Con el motor puesto, en el suelo, lo que hay es un despegue.**
     *
     * Volar y volver a despegar es lo normal en este juego: se aterriza, se
     * frena, y se vuelve a salir sin pasar por el hangar. Pero «ya ha volado»
     * se quedaba puesto para siempre, así que la segunda carrera de despegue
     * entraba por la rama del aterrizaje y el cartel pedía **frenar** con la
     * pista entera por delante: «¿por qué me pide que frene?».
     *
     * No hace falta preguntarle a nadie qué quiere hacer: nadie frena con
     * medio motor puesto. Con el gas arriba y las ruedas en el suelo, esto
     * empieza otra vez por el principio.
     */
    if (haVolado && throttle >= GAS_DE_DESPEGUE) haVolado = false;
    if (haVolado) {
      // La carrera de aterrizaje: frenar hasta rodaje, y luego salir.
      if (state.groundSpeed > RODAJE)
        return { paso: "frenar", celebrando, haVolado };
      /*
       * Ya despacio, lo que falta es dejar la pista libre. Fuera de ella el
       * tutor calla: la raya verde sigue guiando y no hace falta un cartel.
       *
       * **Y si no hay raya, tampoco hay nada que decir.** En los escenarios
       * inventados —una pista en medio del campo, sin calles de rodaje, sin
       * plataforma y sin puesto— el vuelo se acaba parado en la pista, y pedir
       * que se salga de ella es pedir lo imposible: «¿qué raya? ¿y por dónde
       * salgo de esta pista si no hay nada fuera de pista?».
       */
      return {
        paso: state.onRunway && hayRaya ? "salir" : "done",
        celebrando,
        haVolado,
      };
    }
    /*
     * El orden importa: con velocidad de rotación alcanzada, lo que toca es
     * tirar aunque no se haya llegado al gas máximo. Al revés, el cartel
     * seguía pidiendo motor a ciento treinta por hora, con el avión ya listo
     * para volar, y contradecía a la pista que se veía por delante.
     */
    if (mirada.indicada >= mirada.vr)
      return { paso: "pull", celebrando, haVolado };
    if (throttle < 0.85) return { paso: "throttle", celebrando, haVolado };
    return { paso: "speed", celebrando, haVolado };
  }

  if (!haVolado) {
    haVolado = true;
    celebrando = 2.6;
    return { paso: "flying", celebrando, haVolado };
  }
  // El helicóptero, ya en el aire, no tiene más pasos: ver `Mirada.helicoptero`.
  if (mirada.helicoptero) return { paso: "done", celebrando, haVolado };

  /*
   * En el aire y **de verdad** viniendo a aterrizar: dentro del embudo de
   * final y con altura de sobra sobre lo que haya debajo. Las dos condiciones
   * son de la misma queja: el consejo miraba solo la distancia al umbral, así
   * que salía dando una vuelta por el valle y pedía quitar gas a veinte metros
   * de una ladera.
   */
  const sobra = mirada.velocidad === undefined || mirada.velocidad === null
    ? true
    : mirada.velocidad === "rapido";
  if (
    enFinal &&
    sobra &&
    throttle > APPROACH_THROTTLE &&
    state.heightAboveGround > ALTO_PARA_AFLOJAR
  )
    return { paso: "slow", celebrando, haVolado };
  return { paso: "done", celebrando, haVolado };
}

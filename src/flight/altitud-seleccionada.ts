/**
 * **La ventanilla ALT del automático, y el avisador que la vigila.**
 *
 * Contado jugando: «no sé a qué altitud debo volar, ¿me lo dicen los
 * instrumentos? ¿La carta?». El plan tenía su crucero —ver `cruceroDelPlan`
 * en `ruta.ts`— y lo usaba para el punto de descenso, pero no lo enseñaba en
 * ningún sitio: lo decía una vez la comandante, y ya. Y el automático, al
 * engancharlo, se quedaba en la altura de ese instante, así que subir a
 * donde tocaba era cosa de hacerlo a mano. Y luego: «si la comandante dice
 * que vamos a ir a diez mil pies y yo subo hasta doce mil, bajar me costó».
 *
 * En un avión de verdad esto tiene un sitio, y es el que se enseña aquí: **la
 * ventanilla de altitud del panel del automático**. Es un número que se gira
 * con una rueda; se pone ahí la altura que da el control, el automático sube
 * o baja hasta ella y se queda, y una caja del avión —el avisador de
 * altitud— pita al acercarse y al desviarse. Lo que se quiere, en magenta; lo
 * que se tiene, en blanco.
 *
 * ## Quién la lleva
 *
 * La llevan el turbohélice y los dos reactores: un panel de automático con
 * preselector de altitud es de serie en cualquier avión de pasaje de turbina.
 * Las avionetas del juego llevan relojes redondos y no tienen dónde ponerla,
 * y **lo que el avión no lleva no se inventa**: ahí el automático sigue
 * sosteniendo la altura que llevaba al engancharlo, que es lo que hace un
 * automático sin preselector. Ver `llevaVentanillaDeAltitud`.
 *
 * ## Y a qué se apunta en cada clase, con su fuente
 *
 * Enrique, de El Hierro a La Gomera con el JAZ 60: «no supe en ningún momento
 * a qué altura debía llegar ni si la velocidad era mucha o poca». Cada avión
 * enseña la altitud y la velocidad que tocan **con lo que lleva de verdad**, y
 * un avión no puede enseñar un instrumento que no tiene:
 *
 * - **Las avionetas** (la clase del 172, del fumigador y del bimotor de
 *   escuela): anemómetro y altímetro de aguja, con sus arcos de color y sin
 *   marcadores —FAA, *Pilot's Handbook of Aeronautical Knowledge*,
 *   FAA-H-8083-25C, cap. 8, «Airspeed Indicator» y sus marcas—. La altitud y
 *   la velocidad de cada tramo las lleva la hoja de navegación del vuelo —el
 *   mismo manual, cap. 16, «Flight Planning», con su columna de altitud y de
 *   velocidad— y las dice la instructora. Aquí no hay ventanilla ni marca: lo
 *   dice ella.
 * - **El turbohélice** (la clase del Beech 1900D): pantallas de actitud y de
 *   rumbo, director de vuelo con preselector y avisador de altitud, y
 *   **marcadores** en el anemómetro que la tripulación pone en cada tramo —los
 *   *bugs*—. Es lo que lleva su cabina Collins de serie; el automático, el
 *   APS-65, era opción. El manual del 1900D que lo diría con su página no es
 *   público: la referencia queda **por verificar** contra su POH, sección 7.
 *   Aquí, la ventanilla ALT con su bug y la marca rosa de la cinta.
 * - **Los reactores**: la velocidad y la altitud **seleccionadas** en la
 *   pantalla de vuelo, en magenta, encima de cada cinta y como marca en ella
 *   —Boeing, *737 FCOM*, «Flight Instruments, Displays — PFD»; Airbus, *A320
 *   FCOM*, «PFD — Speed Scale / Altitude Scale», el objetivo de velocidad y
 *   el de altitud—.
 *
 * Y por peldaño: el dibujo en los cuatro —la raya y la marca rosa, también en
 * los pictogramas de los pequeños, ver `ObjetivoDeLosPictos` en
 * `ui/pictogramas.ts`—, una palabra en la tarjeta del paso desde Tukã y la
 * cifra desde Taguató. Ver `flight/escalera.ts`.
 *
 * ## El avisador, con los números de Boeing
 *
 * - **Acercándose**: a novecientos pies de la seleccionada suena un tono y se
 *   resalta la ventanilla, hasta que quedan trescientos. Es el «ya casi»: el
 *   momento de mirar que el avión va a nivelar donde tiene que nivelar.
 * - **Desviándose**: ya en ella, si el avión se aparta más de trescientos pies,
 *   tono otra vez y la ventanilla en ámbar. Es el «te estás yendo».
 *
 * Son los del avisador de altitud del 737 y del 747 (FCOM, *Flight
 * Instruments — Altitude Alerting*). Y se rearman **con la ventanilla**, que
 * es lo que cambia de verdad: una altura nueva es un aviso nuevo; el reloj no
 * rearma nada. Ver la memoria del proyecto sobre los avisos.
 *
 * Sin three.js ni DOM: se comprueba sin volar.
 */

import type { AircraftConfig } from "./aircraft";

/** Un pie, en metros. */
export const PIE = 0.3048;

/**
 * Lo que mueve un toque de la rueda, en pies: **mil**, al siguiente millar.
 *
 * Es el modo de mil pies de la rueda de altitud de un FCU de Airbus, que va de
 * millar en millar redondeando: de 4300, un toque arriba son 5000 y uno abajo
 * 4000. Las alturas que da un control son millares —y los niveles también—, y
 * con toques de cien pies pasar de seis mil a once mil eran cincuenta.
 */
export const PASO_DE_LA_RUEDA = 1000;

/**
 * Si este avión lleva ventanilla de altitud en su panel. Ver la cabecera.
 *
 * **El helicóptero de agujas, no**: el UH-1H no lleva automático que sostenga
 * una altura pedida, y su cuadro de esferas no tiene dónde ponerla. Su
 * turboeje suena de prestado a turbohélice, y por el motor la llevaba.
 */
export function llevaVentanillaDeAltitud(a: Pick<AircraftConfig, "sound" | "helicoptero">): boolean {
  if (a.helicoptero?.relojes) return false;
  return a.sound.engine === "turboprop" || a.sound.engine === "turbofan";
}

/**
 * Hasta dónde gira la ventanilla, en pies: la altura de crucero del avión.
 *
 * El panel de un avión de verdad deja poner cincuenta mil pies; lo que no deja
 * es llegar. Aquí el automático sostiene la altura con el morro y la velocidad
 * con el gas, y pedirle una altura que el avión no alcanza es pedirle que
 * pierda velocidad hasta la pérdida. Así que la rueda para donde para el avión.
 */
export function topeDeLaVentanilla(a: Pick<AircraftConfig, "alturaDeCrucero">): number {
  return Math.floor(a.alturaDeCrucero / PIE / PASO_DE_LA_RUEDA) * PASO_DE_LA_RUEDA;
}

/**
 * La ventanilla girada `pasos` toques, en pies: al millar siguiente en el
 * sentido del giro, sin pasar de cero ni del tope.
 */
export function girarLaVentanilla(pies: number, pasos: number, tope: number): number {
  let v = pies;
  const n = Math.abs(Math.trunc(pasos));
  for (let i = 0; i < n; i++) {
    v =
      pasos > 0
        ? Math.floor(v / PASO_DE_LA_RUEDA + 1e-6) * PASO_DE_LA_RUEDA + PASO_DE_LA_RUEDA
        : Math.ceil(v / PASO_DE_LA_RUEDA - 1e-6) * PASO_DE_LA_RUEDA - PASO_DE_LA_RUEDA;
  }
  return Math.max(0, Math.min(tope, v));
}

/** A qué altura, en pies redondos de cien, se deja la ventanilla puesta en `metros`. */
export function aLaVentanilla(metros: number): number {
  return Math.round(metros / PIE / 100) * 100;
}

/**
 * **La altitud de la frustrada**, en pies del altímetro: la del punto de
 * final al millar de arriba, y nunca menos de mil quinientos pies sobre el
 * campo, que es como sale en la mayoría de las cartas de estas islas y de
 * Paraguay. La de cada carta no la tiene el juego.
 */
export function altitudDeLaFrustrada(delFinal: number, campo: number, tope: number): number {
  const pies = Math.ceil((Math.max(delFinal, campo + 1500) + 1) / 1000) * 1000;
  return Math.min(pies, tope);
}

/** Lo que decide qué lleva la ventanilla en la final. */
export interface VentanillaEnLaFinal {
  /** Si en este peldaño se leen las cifras de la cabina. Ver `Canales.cifra`. */
  readonly conCifras: boolean;
  /**
   * Si el automático va puesto en su modo de aproximación —el `G/S` escrito
   * en el FMA— en un avión cuya pantalla lo enseña.
   */
  readonly enAproximacion: boolean;
  /** La altitud del punto de final, pies del altímetro. */
  readonly delFinal: number;
  /** La del campo, pies del altímetro. */
  readonly campo: number;
  /** Hasta dónde gira la ventanilla. Ver `topeDeLaVentanilla`. */
  readonly tope: number;
}

/**
 * **La ventanilla en la final**: la altitud de la frustrada, o `null` si se
 * queda como está —en la del punto de final, que es la última que se puso—.
 *
 * En una cabina de verdad se pone la de la frustrada **con la senda
 * capturada**: la bajada la manda el `G/S` del automático, y la ventanilla
 * queda lista por si hay que irse. Así que aquí, solo con ese modo puesto y
 * escrito en el FMA. Sin él, un número más alto en magenta encima de quien
 * baja a la pista dice «subí», que es lo que leyó Enrique en Gando: «cuando
 * me dice 2100 ahora me sube a 3000 si estoy llegando a la pista».
 *
 * **Y en los dos peldaños de abajo, nunca**: ahí no se leen cifras, y la
 * frase que explicaba el cambio —«por si hay que subir»— no está grabada.
 * Lo que no cambia no hay que explicarlo. Ver `PENDIENTE-VOCES-final.md`.
 */
export function ventanillaEnLaFinal(d: VentanillaEnLaFinal): number | null {
  if (!d.conCifras || !d.enAproximacion) return null;
  return altitudDeLaFrustrada(d.delFinal, d.campo, d.tope);
}

/** A cuántos pies de la seleccionada avisa acercándose. */
export const AVISA_AL_ACERCARSE = 900;
/** Y a cuántos se da por llegada, y por desviada una vez en ella. */
export const SE_DESVIA = 300;
/**
 * Lo que tiene que volver para dejar de estar desviada, en pies: doscientos.
 *
 * Sin este hueco, un avión que baila en los trescientos por un bache pitaría
 * cada vez que la aguja cruza la raya. Entrar y salir por el mismo número es
 * lo que hace temblar un aviso.
 */
export const VUELVE_A_SU_SITIO = 200;

/** Lo que dice el avisador: nada, «ya casi» o «te estás yendo». */
export type Alerta = "nada" | "cerca" | "fuera";

/** Lo que devuelve un paso del avisador. */
export interface PasoDelAvisador {
  readonly alerta: Alerta;
  /** Si suena el tono **ahora**: al entrar en «cerca» o en «fuera». */
  readonly tono: boolean;
}

/**
 * **El avisador de altitud**, como la caja de un avión de línea.
 *
 * Se le da en cada paso la altitud que marca el altímetro y la de la
 * ventanilla —`null` si no hay ninguna, o en tierra—, y dice qué enseña y si
 * suena. El tono suena **una vez** al entrar en cada estado, y lo de acercarse,
 * una vez por ventanilla: si el avión se aleja y vuelve, ya se sabía.
 */
export class AvisadorDeAltitud {
  private seleccion: number | null = null;
  private enElla = false;
  private yaDijoCerca = false;
  private estado: Alerta = "nada";

  paso(pies: number, seleccion: number | null): PasoDelAvisador {
    if (seleccion !== this.seleccion) {
      this.seleccion = seleccion;
      this.enElla = false;
      this.yaDijoCerca = false;
      this.estado = "nada";
    }
    if (seleccion === null) return { alerta: "nada", tono: false };
    const lejos = Math.abs(pies - seleccion);
    if (this.estado === "fuera") {
      if (lejos > VUELVE_A_SU_SITIO) return { alerta: "fuera", tono: false };
      this.estado = "nada";
      return { alerta: "nada", tono: false };
    }
    if (lejos <= SE_DESVIA) {
      this.enElla = true;
      this.estado = "nada";
      return { alerta: "nada", tono: false };
    }
    if (this.enElla) {
      this.estado = "fuera";
      return { alerta: "fuera", tono: true };
    }
    if (lejos <= AVISA_AL_ACERCARSE) {
      const tono = !this.yaDijoCerca;
      this.yaDijoCerca = true;
      this.estado = "cerca";
      return { alerta: "cerca", tono };
    }
    this.estado = "nada";
    return { alerta: "nada", tono: false };
  }
}

/**
 * **El mando que tiembla**: el bataneo de la pérdida mientras dura y el toque
 * de las ruedas al tocar tierra, con su fuerza, en los mandos que vibran.
 *
 * Es el tacto, que en un avión de verdad avisa antes que nada: el ala que se
 * desprende sacude la palanca —el bataneo— y una toma se nota en el asiento
 * antes de oírse. Un canal más y nunca el único —la pérdida tiene su dibujo,
 * su luz y su sonido, y la toma el suyo—, y con calma: cuánto tiembla en cada
 * peldaño lo dice `temblorDe` en `escalera.ts`, como el resto de avisos.
 *
 * ## Dónde se puede
 *
 * Con la Gamepad API, `gamepad.vibrationActuator.playEffect("dual-rumble",
 * …)`, que mueve los dos motores de un mando de consola: el fuerte, grave, y
 * el débil, agudo. Lo tienen Chrome y Edge (desde la 68) y Safari (desde la
 * 16.4). **Firefox no**: no trae `vibrationActuator`, y su `hapticActuators`
 * va detrás de una preferencia que viene apagada, así que en el Firefox 98 de
 * la pizarra no tiembla nada y no pasa nada. Y en Chrome, solo los mandos que
 * vibran lo dan —los de consola—: en Windows, por su código, solo los que
 * conoce (`raw_input_gamepad_device_win.cc` de Chromium); un joystick o unos
 * pedales no traen motores, y se quedan quietos.
 *
 * Cada efecto nuevo sustituye al que está sonando, así que el bataneo seguido
 * se renueva un poco antes de que acabe el anterior.
 */

import { temblorDe, type Peldano } from "./escalera";

/** Una sacudida: los dos motores de 0 a 1, y cuánto dura, ms. */
export interface Sacudida {
  readonly fuerte: number;
  readonly debil: number;
  readonly ms: number;
}

/** Lo que hace falta de `GamepadHapticActuator`, para poder probarlo. */
export interface Vibrador {
  playEffect(
    tipo: "dual-rumble",
    p: {
      readonly duration: number;
      readonly startDelay: number;
      readonly strongMagnitude: number;
      readonly weakMagnitude: number;
    },
  ): Promise<unknown>;
  readonly effects?: readonly string[];
  readonly type?: string;
}

/**
 * **Si el mando vibra**, y con qué. Chrome da `vibrationActuator` nulo en un
 * mando sin motores; los nuevos dicen además qué efectos saben hacer, y los
 * de antes y Safari, un solo tipo.
 */
export function vibradorDe(pad: unknown): Vibrador | null {
  const v = (pad as { readonly vibrationActuator?: Partial<Vibrador> | null } | null)
    ?.vibrationActuator;
  if (!v || typeof v.playEffect !== "function") return null;
  if (Array.isArray(v.effects)) return v.effects.includes("dual-rumble") ? (v as Vibrador) : null;
  return v.type === undefined || v.type === "dual-rumble" ? (v as Vibrador) : null;
}

/**
 * **Pide la sacudida a cada mando que vibra**, si el ajuste lo deja. Devuelve
 * a cuántos se la ha pedido. Un mando que se desconecta a mitad rechaza la
 * promesa, y eso no es un error de nadie.
 */
export function pedirSacudida(
  pads: readonly unknown[],
  s: Sacudida,
  encendida: boolean,
): number {
  if (!encendida || s.ms <= 0) return 0;
  let pedidas = 0;
  for (const pad of pads) {
    const v = vibradorDe(pad);
    if (!v) continue;
    try {
      v.playEffect("dual-rumble", {
        duration: s.ms,
        startDelay: 0,
        strongMagnitude: s.fuerte,
        weakMagnitude: s.debil,
      }).catch(() => undefined);
      pedidas++;
    } catch {
      // Uno que no entiende lo pedido no tiembla, y el vuelo sigue.
    }
  }
  return pedidas;
}

/**
 * Una toma dura, m/s de bajada al tocar: diez pies por segundo, que es donde
 * los fabricantes de aviones de línea mandan revisar el tren. Ahí el toque
 * tiembla entero; una toma suave, apenas.
 */
export const TOMA_DURA = 3.05;

/** Lo que vibra de una toma suavísima, para que se note que se ha tocado. */
const TOQUE_MINIMO = 0.15;

/** Lo que el juego le cuenta en cada paso. */
export interface LoQueSeSiente {
  /** Si el ala está en pérdida: el mismo `stalled` que pone el bataneo en el audio. */
  readonly enPerdida: boolean;
  /** La bajada al tocar tierra en este paso, m/s, o `null` si no se ha tocado. */
  readonly toque: number | null;
  readonly peldano: Peldano;
}

/**
 * **Cuándo tiembla y cuánto.** Una función del reloj de pared y no del de la
 * simulación: la vibración dura lo que dura, aunque el vuelo vaya a ×4.
 */
export class Vibracion {
  /** Cuándo toca el siguiente golpe del bataneo, ms; `null` fuera de la pérdida. */
  private siguiente: number | null = null;

  paso(ahora: number, s: LoQueSeSiente): Sacudida | null {
    const t = temblorDe(s.peldano);
    if (s.toque !== null) {
      const k = Math.max(TOQUE_MINIMO, Math.min(1, s.toque / TOMA_DURA));
      // El toque tapa al bataneo, que vuelve en cuanto acabe.
      if (this.siguiente !== null) this.siguiente = ahora + t.toque;
      return {
        fuerte: t.tope * k,
        debil: t.tope * k * 0.6,
        ms: Math.round(t.toque * (0.4 + 0.6 * k)),
      };
    }
    if (!s.enPerdida) {
      this.siguiente = null;
      return null;
    }
    if (this.siguiente !== null && ahora < this.siguiente) return null;
    // Seguido: se renueva antes de que se acabe, que no quede un hueco.
    const seguido = t.pausa === 0;
    this.siguiente = ahora + (seguido ? t.golpe * 0.8 : t.golpe + t.pausa);
    // El bataneo es un traqueteo: más el motor agudo que el grave.
    return { fuerte: t.tope * 0.5, debil: t.tope, ms: t.golpe };
  }
}

/**
 * **Cómo suena un helicóptero**, en cuentas: qué late, a qué ritmo y cuánto.
 *
 * Lo que se oye de un helicóptero, y por qué:
 *
 * - **El golpe de las palas**: cada vez que pasa una pala, el aire da un golpe.
 *   Los golpes por segundo son las palas por las vueltas: las cuatro del Super
 *   Puma a 265 rpm dan unos dieciocho, y las dos del UH-1H a 324, 10,8. Ninguno
 *   se oye como nota y ninguno se puede contar: es el «flap-flap» que se reconoce
 *   desde lejos, más lento y más ancho en el de dos palas. Aquí es un soplido que
 *   late a ese ritmo, más marcado cuanto más empuja el rotor y, sobre todo,
 *   **bajando**, cuando las palas cortan la estela de la que va delante: ver
 *   `estelaEnCuerdas`.
 * - **El rotor de cola**, más rápido y más pequeño: una nota grave y zumbona.
 * - **Las turbinas**, el silbido agudo que sube al arrancar y con la potencia:
 *   ver `silbidoDeLasTurbinas`.
 *
 * Todo sale de las vueltas del rotor, así que al arrancar se oye el golpe ir
 * cogiendo ritmo, y al quedarse sin potencia, perderlo. Es la primera pista de
 * que las vueltas caen, antes que la aguja: ningún canto es el único canal.
 *
 * Y todo sale de la ficha de cada helicóptero —palas, vueltas, radio y cuerda
 * del rotor, palas y vueltas del de cola, cuántos motores y cuánta potencia— y
 * del estado del modelo de vuelo: aquí no hay ningún número de un aparato. Lo
 * que no es medida, y se dice dónde, es la mezcla: cuánto pesa cada cosa.
 *
 * Esto es solo la cuenta; lo que suena lo monta `audio.ts`.
 */

import type { EstadoDelRotor, FichaDeHelicoptero } from "../flight/helicoptero";
import { GRAVITY } from "../flight/atmosphere";

export interface LoQueSuenaElRotor {
  /** Los golpes de las palas por segundo. */
  readonly golpesHz: number;
  /** Cuánto se marca cada golpe, de 0 (soplido liso) a 1 (golpe seco). */
  readonly golpe: number;
  /** Lo fuerte del rotor, de 0 a 1. */
  readonly rotor: number;
  /** La nota del rotor de cola, Hz, y lo fuerte. */
  readonly colaHz: number;
  readonly cola: number;
  /** El silbido de las turbinas, Hz, y lo fuerte. */
  readonly turbinaHz: number;
  readonly turbina: number;
}

/** Lo que pasa en el vuelo y cambia el sonido. */
export interface ParaElRotor {
  /** kg. */
  readonly masa: number;
}

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/**
 * **Lo lejos del disco que pasa la estela**, en cuerdas de pala: lo que baja
 * —o sube— el torbellino de la punta de una pala mientras cruza el disco de
 * delante atrás, que es donde lo encuentran las que vienen detrás.
 *
 * El golpe que hace reconocible a un helicóptero que se acerca a posarse es la
 * **interacción pala-torbellino** (BVI): la pala corta el torbellino que dejó la
 * de delante y su carga cambia de golpe. Pasa cuando la estela se queda en el
 * plano del disco, y eso es cuando el aire que lo atraviesa se anula: lo que
 * echa el rotor hacia abajo lo compensa el que entra por debajo al bajar. Lo
 * cuentan Yamauchi y otros con el S-76 medido en vuelo desde el YO-3A de la NASA
 * y en el túnel de 80 por 120 pies de Ames (*Flight Measurements of
 * Blade-Vortex Interaction Noise Including Comparisons with Full-Scale Wind
 * Tunnel Data*, 49.º Foro de la AHS, 1993, NASA Ames; apartado «Parametric
 * Effects»): al echar atrás el plano de las puntas, «achieved by increasing
 * descent rate, the likelihood of the blades intersecting with older vortices
 * becomes more probable, since the rotor wake begins to move upward through the
 * rotor». Y dicen que es lo mismo que se vio con un rotor de dos palas a escala
 * real y en maqueta: el UH-1H y su maqueta a 1/7 (Schmitz, Boxwell, Lewy y
 * Dahan, *Model- to Full-Scale Comparisons of Helicopter Blade-Vortex
 * Interaction Noise*, Journal of the AHS, 29 (2), 1984).
 *
 * Aquí, con el aire que cruza el disco, λ (`flujo`), y el avance, μ, del modelo
 * de vuelo: la estela tarda 2R/(μΩR) en cruzar el disco y en ese rato se separa
 * de él λΩR por segundo, o sea 2R·λ/μ. Con λ en cero, pasa por el disco. Sin
 * avance la estela no cruza el disco, cae por debajo, y esto no la cuenta: lo
 * de bajar en vertical es el anillo turbillonario, y es otra cosa.
 *
 * **La cuerda como vara es supuesta**: la velocidad que induce un torbellino cae
 * con la distancia, y lo que cambia la carga de la pala es ella comparada con lo
 * ancha que es la pala. No se ha encontrado una medida que diga a cuántas
 * cuerdas deja de oírse; con una, la cuenta sale en `golpeDeLaEstela`.
 */
export function estelaEnCuerdas(f: FichaDeHelicoptero, r: Pick<EstadoDelRotor, "flujo" | "avance">): number {
  return (2 * f.rotor.radio * Math.abs(r.flujo)) / (Math.max(1e-3, r.avance) * f.rotor.cuerda);
}

/**
 * **Cuánto golpea la estela**, de 0 a 1: entero con la estela en el disco, y a
 * la mitad a una cuerda de él. Cae con el cuadrado de la distancia, que es la
 * forma de la velocidad que induce un torbellino con su núcleo: supuesta, como
 * la vara.
 */
export function golpeDeLaEstela(f: FichaDeHelicoptero, r: Pick<EstadoDelRotor, "flujo" | "avance">): number {
  const z = estelaEnCuerdas(f, r);
  return 1 / (1 + z * z);
}

/**
 * **Lo fuerte que silban las turbinas, y a qué**, del arranque y la potencia de
 * la ficha.
 *
 * El silbido de un turboeje es el del compresor del generador de gas: el paso
 * de sus álabes, que va con sus vueltas (f = N·B, las vueltas por los álabes).
 * Sube al arrancar y sube con la potencia, que es lo que pide más vueltas al
 * generador; la turbina libre que mueve el rotor gira siempre igual, como la
 * hélice de un turbohélice (ver `receta-del-motor.ts`).
 *
 * **El tono no es una medida**, es el carácter común de los turboejes del juego:
 * el número de álabes del primer escalón y las vueltas del generador de gas no
 * se publican en abierto ni del Makila 1A1 del Super Puma ni del T53-L-13 del
 * UH-1H. Lo que sí es de cada uno sale de su ficha:
 *
 * - **la potencia**: la que dan, contra la de despegue de todos sus motores. En
 *   el UH-1H la transmisión no deja pasar más de 1.100 de los 1.400 shp del T53
 *   (`motores.tope`), así que su silbido no llega a lo alto: la transmisión manda
 *   antes que el motor;
 * - **cuántos son**: dos turbinas que no van en fase suman su potencia sonora, no
 *   su amplitud, así que una sola suena √2 veces más baja que dos. La mezcla se
 *   ajustó con las dos del Super Puma, y con ellas queda como estaba.
 */
export function silbidoDeLasTurbinas(
  f: FichaDeHelicoptero,
  r: Pick<EstadoDelRotor, "arranque" | "potenciaMotores">,
): { readonly hz: number; readonly fuerza: number } {
  const despegue = f.motores.cuantos * f.motores.potencia;
  const potencia = clamp(r.potenciaMotores / despegue, 0, 1.2);
  const arranque = clamp(r.arranque, 0, 1);
  const hz = 900 + 1600 * arranque + 900 * potencia;
  const fuerza = clamp((0.25 * arranque + 0.35 * potencia) * Math.sqrt(f.motores.cuantos / 2), 0, 1);
  return { hz, fuerza };
}

export function sonidoDelRotor(f: FichaDeHelicoptero, r: EstadoDelRotor, vuelo: ParaElRotor): LoQueSuenaElRotor {
  const vueltasPorSegundo = r.vueltas / (2 * Math.PI);
  const golpesHz = f.rotor.palas * vueltasPorSegundo;
  const empuja = clamp(r.empuje / (vuelo.masa * GRAVITY), 0, 1.5);
  /*
   * El golpe: el de cada pala con su carga, que crece con lo que empuja el rotor
   * —en un viraje cerrado empuja más que el peso—, y encima el de la estela.
   * Los pesos son de mezcla, no de medida.
   */
  const golpe = clamp(0.3 + 0.35 * empuja + 0.35 * golpeDeLaEstela(f, r), 0, 1);
  const giro = clamp(r.vueltasPorUno, 0, 1.2);
  const rotor = clamp(giro * giro * (0.35 + 0.45 * Math.min(1, empuja)), 0, 1);
  const vueltasCola = (f.cola.vueltas * r.vueltas) / f.rotor.vueltas;
  const colaHz = (f.cola.palas * vueltasCola) / (2 * Math.PI);
  const cola = clamp(giro * giro * 0.5, 0, 1);
  const silbido = silbidoDeLasTurbinas(f, r);
  return { golpesHz, golpe, rotor, colaHz, cola, turbinaHz: silbido.hz, turbina: silbido.fuerza };
}

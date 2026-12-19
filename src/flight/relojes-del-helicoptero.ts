/**
 * **Lo que marcan los relojes de un helicóptero de agujas**: el doble
 * tacómetro, el torquímetro, la temperatura de los gases de escape y el
 * generador de gas. Sin dibujo: las cuentas, como `vms.ts` para el de
 * pantallas. Las escalas, con sus arcos, las pone `relojesDelRotorDe` en
 * `ui/cuadro.ts`; aquí está lo que marca cada aguja con el rotor y el motor
 * como están. Es el cuadro del UH-1H (#199, enmienda H290 del ADR 0026).
 *
 * ## Lo que lleva un UH-1H, y por qué es otro cuadro
 *
 * El Super Puma resume los tres límites del motor en una aguja, el FLI. El
 * UH-1H es de antes y los enseña por separado, cada uno en su reloj, y quien
 * vuela mira los tres:
 *
 * - **el doble tacómetro**: en una sola esfera, la aguja larga de la turbina
 *   libre (ENGINE, en cientos de rpm) y la corta del rotor (ROTOR, en decenas).
 *   Van una encima de otra mientras el motor mueve el rotor; al cortarlo se
 *   separan, la del motor cae y la del rotor sigue. «Synchronization of the
 *   ENGINE and ROTOR needles indicates normal operation»;
 * - **el torquímetro**, en libras por pulgada cuadrada: lo que se le pide a la
 *   transmisión, que en el UH-1H aguanta menos que el motor;
 * - **la EGT**, en grados: el límite del motor con calor o en altura;
 * - **el N1**, el generador de gas, en tanto por ciento.
 *
 * ## De dónde sale cada aguja
 *
 * El modelo de vuelo no lleva ni el N1 ni la temperatura: lleva el par y la
 * potencia que dan y pueden dar los motores con el aire de ahora (ver
 * `EstadoDelRotor` en `helicoptero.ts`). Así que:
 *
 * - **el rotor y la turbina**, de las vueltas del modelo y de la misma cuenta
 *   de la VMS, que casa la turbina al rotor mientras lo mueve (`lecturaDeLaVms`);
 * - **el par**, tal cual: el cien por cien del modelo es el tope de la
 *   transmisión, y el tope es la raya del torquímetro;
 * - **el N1 y la EGT**, de lo que da el motor frente a lo que podría dar con
 *   este aire **sin el tope de la caja**: a nivel del mar el UH-1H llega a la
 *   raya del par con el motor lejos de su temperatura, y en altura es al revés.
 *   Entre el ralentí y la raya, en línea recta: **supuesto**, sin una curva del
 *   T53 a mano. Los extremos sí son del manual.
 */

import type { EstadoDelRotor, FichaDeHelicoptero } from "./helicoptero";
import { lecturaDeLaVms } from "./vms";

/**
 * **Las marcas del manual**, las que van serigrafiadas en los relojes. Cada
 * ficha dice de dónde salen las suyas. Lo que no está aquí —el fondo de cada
 * esfera, cada cuánto una cifra— es dibujo y lo decide `ui/cuadro.ts`.
 */
export interface MarcasDeLosRelojes {
  /** Las vueltas de la turbina libre con el rotor en las nominales, rpm. */
  readonly turbina: number;
  /** La raya del torquímetro, PSI: el tope de la transmisión. */
  readonly par: number;
  /** La temperatura de los gases de escape, °C. */
  readonly egt: {
    /** El arco verde, lo de seguido. */
    readonly verde: readonly [number, number];
    /** El ámbar, lo que se admite un rato. */
    readonly ambar: readonly [number, number];
    /** La raya roja. */
    readonly raya: number;
  };
  /** El generador de gas, %: el ralentí y la raya roja. */
  readonly n1: { readonly ralenti: number; readonly raya: number };
}

/** Lo que marca cada reloj. */
export interface LecturaDeLosRelojes {
  /** La turbina libre, rpm: la aguja larga del doble tacómetro. */
  readonly motor: number;
  /** El rotor, rpm: la corta. */
  readonly rotor: number;
  /** El torquímetro, PSI. */
  readonly par: number;
  /** La temperatura de los gases de escape, °C. */
  readonly egt: number;
  /** El generador de gas, %. */
  readonly n1: number;
}

const entre = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Las vueltas nominales del rotor de esta ficha, rpm. */
export function vueltasNominales(f: FichaDeHelicoptero): number {
  return (f.rotor.vueltas * 60) / (2 * Math.PI);
}

/**
 * **Lo que marcan los relojes** con el rotor y el motor como están, o `null`
 * si este helicóptero no lleva relojes.
 *
 * @param oat la temperatura de fuera, °C: la de un motor parado.
 */
export function lecturaDeLosRelojes(
  f: FichaDeHelicoptero,
  r: EstadoDelRotor,
  oat: number,
): LecturaDeLosRelojes | null {
  const m = f.relojes;
  if (!m) return null;
  const vms = lecturaDeLaVms(f, r, oat);
  const rotor = (vms.nr / 100) * vueltasNominales(f);
  // La turbina, casada al rotor o no: la misma cuenta que la VMS.
  const motor = ((vms.motores[0]?.nf ?? 0) / 100) * m.turbina;
  const par = Math.max(0, r.par) * m.par;
  const encendido = entre((r.arranque - 0.5) / 0.5, 0, 1);
  const puede = r.potenciaDelMotor ?? r.potenciaDelAire;
  const delMotor = puede > 1 ? entre(r.potenciaMotores / puede, 0, 1.05) : 0;
  /*
   * Al arrancar, el arrancador lleva el generador de gas hasta el ralentí y
   * la temperatura sube desde la de fuera: la misma forma que el NG y la T4 de
   * la VMS, con los extremos de este manual.
   */
  const arrancando = entre(r.arranque / 0.5, 0, 1);
  const n1 =
    encendido > 0
      ? m.n1.ralenti + (m.n1.raya - m.n1.ralenti) * delMotor
      : m.n1.ralenti * arrancando;
  const caliente = entre((r.arranque - 0.2) / 0.3, 0, 1);
  const egt =
    encendido > 0
      ? m.egt.verde[0] + (m.egt.raya - m.egt.verde[0]) * delMotor
      : oat + (m.egt.verde[0] - oat) * caliente;
  return { motor, rotor, par, egt, n1 };
}

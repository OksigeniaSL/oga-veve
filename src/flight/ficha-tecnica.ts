/**
 * **La ficha técnica de cada avión**, la de la tarjeta.
 *
 * Pedida así: «ficha técnica con letra molona: envergadura, largo, peso
 * máximo, crucero, alcance, techo, motores, plazas y Vref. Datos reales de su
 * clase». Y con la regla de siempre: **ni una cifra inventada**.
 *
 * ## De dónde sale cada número
 *
 * De dos sitios, y cada uno dice el suyo:
 *
 * - **Lo que el juego ya vuela** sale de la ficha del avión, `aircraft.ts`,
 *   y no se copia: la envergadura, el crucero, la Vref y los motores son los
 *   mismos números con los que vuela el modelo de vuelo. Si un día cambian
 *   allí, cambian aquí.
 * - **Lo que el juego no necesita para volar** —el largo, el peso máximo al
 *   despegue, el alcance, el techo y las plazas— es de **su avión de
 *   referencia**, el que ya nombra cada ficha: el Cessna 172R para el JAZ 20,
 *   el Ag Cat para el JAZ 25, el Seneca II para el JAZ 40, el Twin Otter para
 *   el JAZ 50, el Beech 1900D para el JAZ 60, el Embraer 170 para el JAZ 90, el
 *   787-9 para el JAZ 110 y el 747-100 para el JAZ 120. Cada número lleva al
 *   lado de dónde se leyó.
 *
 * Lo que no se ha podido leer en una fuente se queda en `null` y **no sale en
 * la tarjeta**. Es preferible una fila menos a una cifra que alguien aprenda y
 * tenga que desaprender.
 *
 * Todo en unidades SI, como el resto del modelo; la tarjeta lo pasa a nudos,
 * pies y millas al pintarlo.
 */

import type { AircraftConfig } from "./aircraft";

/** Lo que se sabe de la clase de un avión y no está en su ficha de vuelo. */
export interface DeSuClase {
  /** El avión de verdad del que salen estos números. Para el comentario y la prueba. */
  readonly referencia: string;
  /** Largo, m, o `null` si no se ha leído o el modelo no se le parece. */
  readonly largo: number | null;
  /** Peso máximo al despegue, kg. */
  readonly mtow: number | null;
  /**
   * **Peso máximo al aterrizar, kg, en los que lo tienen por debajo del de
   * despegue.** Sin él, el mismo: el avión que puede despegar con un peso puede
   * aterrizar con él. Ver `flight/toma-pesada.ts` y el ADR 0019, enmienda H178.
   */
  readonly mlw?: number;
  /**
   * **Si su tren se calcula con la norma de transporte**, CS 25 o 14 CFR 25:
   * diez pies por segundo al peso de aterrizaje y seis al de despegue
   * (25.473 (a)(2) y (a)(3)). La de las avionetas y los de cercanías, la 23,
   * no tiene ese segundo punto. Ver `pesosDeLaToma`.
   */
  readonly deTransporte?: boolean;
  /** **Si puede vaciar combustible en vuelo**, con su sistema de vaciado. */
  readonly vaciado?: boolean;
  /** Alcance, m. */
  readonly alcance: number | null;
  /** Techo de servicio, m. */
  readonly techo: number | null;
  /** Plazas, contando a quien pilota. */
  readonly plazas: number | null;
}

const PIE = 0.3048;
const LIBRA = 0.45359237;
const MILLA = 1852;
const NUDO = 1852 / 3600;

/**
 * Por avión, con su fuente al lado. Ver la cabecera.
 *
 * El largo es **el del avión de referencia**, y `ficha-tecnica.test.ts`
 * comprueba que el modelo que se dibuja no se aparta de él más de un doce por
 * ciento: si alguien estira un fuselaje en Blender, la ficha y el dibujo
 * dejarían de decir lo mismo.
 */
export const DE_SU_CLASE: Readonly<Record<string, DeSuClase>> = {
  "jaz-20": {
    // Manual de vuelo del 172R (Cessna, 1996, rev. 7): «Performance -
    // Specifications» y la figura 1-1.
    referencia: "Cessna 172R",
    // 27 ft 2 in.
    largo: 8.28,
    // 2.450 lb: la masa del modelo de vuelo es la de este peso.
    mtow: Math.round(2450 * LIBRA),
    // 687 NM al 60 % de potencia a 10.000 ft, con 45 minutos de reserva.
    alcance: 687 * MILLA,
    techo: 13500 * PIE,
    // Quien pilota y tres más.
    plazas: 4,
  },
  "jaz-25": {
    // Manual del piloto del G-164A (Grumman American, 1977) y la aceptación
    // de tipo de Nueva Zelanda sobre la ficha FAA 1A16.
    referencia: "Grumman G-164A Ag Cat",
    /*
     * **Sin largo**, y a propósito. El del Ag Cat son 7,42 m y el biplano que
     * se dibuja mide 9,2: un cuarto más. La revisión de las fichas ya lo dejó
     * escrito —«el biplano se dibuja con un 50 % más de ala de la que
     * vuela»—, y hasta que el modelo y su clase digan lo mismo, la tarjeta no
     * enseña un largo que no es el del avión que se ve.
     */
    largo: null,
    // 4.500 lb.
    mtow: Math.round(4500 * LIBRA),
    // 242 NM con 80 galones al 75 % a nivel del mar; el manual avisa de que
    // es sin reserva, que es como trabaja un fumigador: de campo a campo.
    alcance: 242 * MILLA,
    techo: null,
    // Una: un fumigador lleva la tolva donde otro llevaría pasaje.
    plazas: 1,
  },
  "jaz-40": {
    // Ficha de tipo FAA A7SO, hoja II.
    referencia: "Piper PA-34-200T Seneca II",
    // El largo del Seneca II no se ha podido leer en una fuente: sin largo.
    largo: null,
    // 4.570 lb.
    mtow: Math.round(4570 * LIBRA),
    // 4.342 lb al aterrizar, «all weight in excess of 4000 lb. must be fuel»
    // (A7SO, rev. 21, hoja II, «Maximum Weight»). Es el 95 % de la 23.473 (b):
    // norma de avionetas, sin toma pesada. Ver `flight/toma-pesada.ts`.
    mlw: Math.round(4342 * LIBRA),
    alcance: null,
    techo: 25000 * PIE,
    // Seis: la cabina con los asientos enfrentados de la A7SO, la de la ficha.
    plazas: 6,
  },
  "jaz-50": {
    // Hoja de tipo EASA.IM.A.575 (número 6, 2026) y la ficha del Classic 300-G
    // de De Havilland Canada (julio de 2023), que es la Serie 400.
    referencia: "DHC-6 Twin Otter Series 400",
    // 51 ft 9 in, con el morro largo (A.III.4).
    largo: 15.77,
    // 12.500 lb (A.III.12).
    mtow: 5670,
    // 12.300 lb al aterrizar (EASA.IM.A.575, número 6, «Maximum Weights»).
    mlw: 5579,
    // 803 NM con 1.030 kg de carga, los depósitos de serie, a 10.000 ft y con
    // 45 minutos de reserva (300-G, 2023).
    alcance: 803 * MILLA,
    // 25.000 ft, la altitud máxima de operación (A.III.10).
    techo: 25000 * PIE,
    // Diecinueve de pasaje (A.III.18) y dos en cabina, aunque se puede volar
    // con uno (A.III.17).
    plazas: 21,
  },
  "jaz-60": {
    /*
     * Del 1900D entero desde el 13-11-2026 (ADR 0027). Era de dos aviones: la
     * cola en T y el largo, del 1900D, y el peso y el ala, del Twin Otter.
     */
    referencia: "Beechcraft 1900D",
    // 57 ft 10 in, en la vista en tres planos del TAR 98/07 de la CAA de
    // Nueva Zelanda.
    largo: 17.63,
    // 17.120 lb (FSF, *Accident Prevention*, mayo de 2004; TAR 98/07). Eran
    // las 12.500 lb del Twin Otter.
    mtow: Math.round(17120 * LIBRA),
    // 16.765 lb al aterrizar (FAA, A24CE, rev. 121, modelo 1900D, «Maximum
    // Weight»), la misma de la FSF que ya citaba su ficha.
    mlw: Math.round(16765 * LIBRA),
    // Sin cifra leída en su fuente: la de Raytheon con diecinueve de pasaje no
    // se ha podido abrir.
    alcance: null,
    // 25.000 ft, la altitud máxima de operación del 1900D (TAR 98/07).
    techo: 25000 * PIE,
    // Diecinueve de pasaje y dos en cabina.
    plazas: 21,
  },
  "jaz-90": {
    // Manual de aeropuertos APM-170 de Embraer y ficha de tipo EASA A.135.
    referencia: "Embraer 170 LR",
    // 29,90 m.
    largo: 29.9,
    mtow: 37200,
    /*
     * 32.800 kg al aterrizar, el del LR (EASA, IM.A.001, número 13, sección 1,
     * 14, «Maximum Certified Masses»); los 33.300 de esa tabla son de los que
     * llevan los boletines SB 170-00-0003 o 0016. Los 73.413 lb con que se
     * cuenta su categoría de aproximación, en `aircraft.ts`, son esos, de la
     * fila «IGW» de la FAA. Transporte, sin vaciado de combustible.
     */
    mlw: 32800,
    deTransporte: true,
    // 2.150 NM con alternativo a 100 NM y las reservas de siempre.
    alcance: 2150 * MILLA,
    // 41.000 ft, la altitud máxima de la ficha EASA.
    techo: 41000 * PIE,
    // Setenta y ocho de pasaje y dos en cabina.
    plazas: 80,
  },
  "jaz-110": {
    // Boeing, D6-58333 rev. Q, y ficha de tipo EASA IM.A.115, edición 30.
    referencia: "Boeing 787-9",
    // 206 ft 1 in hasta la punta del estabilizador (2.2.2); el tubo, 62,00.
    largo: 62.81,
    // 561.500 lb, en la hoja de tipo. Boeing da además una versión de 259.228 kg
    // desde su rev. Q, que esa edición no recoge.
    mtow: 254692,
    // 425.000 lb al aterrizar (EASA.IM.A.115, número 30, p. 37). Transporte,
    // con vaciado de combustible.
    mlw: Math.round(425000 * LIBRA),
    deTransporte: true,
    vaciado: true,
    /*
     * Unas 7.600 NM, leídas a ojo en la gráfica de 3.2.2: 254 t al soltar frenos y
     * 158 t sin combustible, las 290 personas y el avión vacío de su clase. Mach
     * 0,85, viento en calma.
     */
    alcance: 7600 * MILLA,
    // 43.100 ft, la altitud máxima de la hoja de tipo.
    techo: 43100 * PIE,
    // Doscientos noventa de pasaje en dos clases (2.1.2) y los dos de cabina.
    plazas: 292,
  },
  "jaz-120": {
    // Láminas «747-100 Characteristics» de Boeing y ficha FAA A20WE.
    referencia: "Boeing 747-100",
    // 231 ft 10 in de punta a punta; el fuselaje solo son 225 ft 2 in.
    largo: 70.66,
    // 735.000 lb, el mayor de los suyos.
    mtow: Math.round(735000 * LIBRA),
    // 564.000 lb al aterrizar, en la misma fila que los 735.000 de despegue
    // (D6-58326, 2.1.1, p. 13; se puede pedir con 585.000). Transporte, con
    // vaciado de combustible.
    mlw: Math.round(564000 * LIBRA),
    deTransporte: true,
    vaciado: true,
    // 6.100 millas terrestres: 5.300 NM.
    alcance: 5300 * MILLA,
    // El techo de servicio del 100 no se ha podido leer en una fuente.
    techo: null,
    // Cuatrocientos cincuenta y dos de pasaje en dos clases, y los tres de
    // cabina: piloto, copiloto y mecánico de a bordo.
    plazas: 455,
  },
  "super-puma": {
    // La hoja del certificado de tipo de la EASA, R.002, la de toda la
    // familia AS 332: ver `flight/super-puma.ts`.
    referencia: "Airbus Helicopters AS 332 Super Puma",
    largo: null,
    // 8.600 kg (TCDS R.002, III.12).
    mtow: 8600,
    alcance: null,
    techo: null,
    // Las plazas dependen de cómo se monte la cabina —rescate, transporte,
    // camillas—, y la hoja de tipo no da una sola cifra.
    plazas: null,
  },
  /*
   * **El UH-1H**, todavía solo en desarrollo (`?avion=uh-1h`): su ficha de
   * vuelo es `flight/uh-1h.ts`, con los informes de la NASA.
   */
  "uh-1h": {
    referencia: "Bell UH-1H",
    // El plano de Bell da 12,84 m de fuselaje (H288), pero no un largo total
    // leído en una fuente primaria: sin largo.
    largo: null,
    // 9.500 lb (CR-3144, fig. V-3, p. 218): la masa del modelo de vuelo.
    mtow: 4309,
    alcance: null,
    techo: null,
    // De uno a cuatro de tripulación y de once a catorce de tropa, o seis
    // camillas (Jane's 1987-88, p. 365): depende de cómo se monte.
    plazas: null,
  },
};

/** La clase de motor, para el dibujo y el rótulo. */
export type ClaseDeMotor = "piston" | "radial" | "turbohelice" | "turbofan" | "turboeje";

/** La ficha entera, en SI. `null` es «no se sabe con fuente»: no se enseña. */
export interface FichaTecnica {
  readonly envergadura: number;
  readonly largo: number | null;
  readonly mtow: number | null;
  /** Crucero, m/s de verdadera: el del modelo de vuelo. */
  readonly crucero: number;
  readonly alcance: number | null;
  readonly techo: number | null;
  readonly motores: { readonly cuantos: number; readonly clase: ClaseDeMotor };
  readonly plazas: number | null;
  /** Vref, m/s: la del modelo de vuelo. */
  readonly vref: number;
  readonly referencia: string | null;
  /**
   * **Si es un helicóptero.** Su «envergadura» es el diámetro del rotor, y en
   * lugar de la Vref —no cruza ningún umbral a una velocidad: se posa
   * parado— lleva su VNE, la que no se pasa nunca. Ver `datosDeLaFicha`.
   */
  readonly helicoptero: boolean;
  /** La VNE, m/s, solo en el helicóptero. */
  readonly vne: number | null;
}

function claseDe(a: AircraftConfig): ClaseDeMotor {
  // Un helicóptero suena de prestado a turbohélice, pero lleva turboejes.
  if (a.helicoptero) return "turboeje";
  switch (a.sound.engine) {
    case "turbofan":
      return "turbofan";
    case "turboprop":
      return "turbohelice";
    case "radial":
      return "radial";
    default:
      return "piston";
  }
}

/**
 * La ficha de un avión: lo que vuela, de su ficha de vuelo; lo demás, de su
 * clase. Un avión sin clase anotada enseña solo lo que vuela.
 */
export function fichaTecnicaDe(a: AircraftConfig): FichaTecnica {
  const clase = DE_SU_CLASE[a.id];
  return {
    envergadura: a.wingSpan,
    largo: clase?.largo ?? null,
    mtow: clase?.mtow ?? null,
    crucero: a.cruiseSpeed,
    alcance: clase?.alcance ?? null,
    techo: clase?.techo ?? null,
    motores: { cuantos: a.motores, clase: claseDe(a) },
    plazas: clase?.plazas ?? null,
    vref: a.approachSpeed,
    referencia: clase?.referencia ?? null,
    helicoptero: !!a.helicoptero,
    vne: a.helicoptero ? a.vmoKt * NUDO : null,
  };
}

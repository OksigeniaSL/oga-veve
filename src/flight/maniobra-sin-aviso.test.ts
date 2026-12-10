/**
 * **Virar sin que suene el avisador, como pide la norma**: la tabla de la
 * 14 CFR 25.143(h), avión por avión, con el modelo.
 *
 * | Configuración | Velocidad | Alabeo sin aviso |
 * |---|---|---|
 * | Despegue, un motor parado | V2 | 30° |
 * | Despegue, todos los motores | V2 + XX, la de subida inicial | 40° |
 * | En ruta, limpio | VFTO | 40° |
 * | Aterrizaje | Vref | 40° |
 *
 * En la sesión de simulador con el motor parado pasada V1 (JAZ 90, Taguató
 * Ruvichá) el banco oyó «stall, stall» a 314 m, a la V2 justa y con 1,13 g de
 * racha: la V2 del E170 era 1,13 veces su pérdida, el suelo de la norma, y con
 * el avisador al 1,07 sonaba virando a 26°. Un avión de verdad no avisa ahí,
 * porque la V2 no puede bajar de la velocidad que da estos treinta grados
 * (14 CFR 25.107 c 3), ni la Vref de la que da los cuarenta (25.125 b 2 ii C).
 *
 * Cada fila, con el umbral al que el modelo pone su avisador con esos flaps
 * —leído del modelo después de un paso— y la curva de sustentación del modelo
 * en ese peldaño: cuánto se puede inclinar nivelado a esa velocidad antes de
 * llegar a él. A la masa de la ficha y a un quince por ciento menos y más,
 * porque la Vr y la Vmc no bajan con el peso y la pérdida sí.
 *
 * Los de transporte de la flota son los que vuelan con V2: el turbohélice de
 * cercanías, el de ala alta y los tres reactores. El 1900D y el Twin Otter no
 * son de la parte 25 —la norma no se lo pide— y se prueban igual, porque
 * despegan con V2 en el juego y les toca la misma lección.
 */

import { describe, expect, it } from "vitest";
import { AIRCRAFT, conMasa, masaDe, vrefDelDia, type AircraftConfig } from "./aircraft";
import { GRAVITY, SEA_LEVEL_DENSITY } from "./atmosphere";
import { type AssistLayers } from "./assists";
import { anguloDeAviso } from "./avisos-de-actitud";
import { CoefficientFlightModel, liftCoefficient } from "./fdm";
import {
  flapsDeDespegue,
  masAllaDeLaPerdida,
  muescaDeAterrizaje,
  muescasDeLaPalanca,
  sustentacionDeLosFlaps,
} from "./flaps";
import { neutralControls } from "./model";
import { TAGUATO, TAGUATO_RUVICHA, TUKA } from "./tiers";
import {
  ALABEO_SIN_AVISO,
  conUnMotor,
  minimaConFlaps,
  subidaInicialConTodos,
} from "./velocidades-de-despegue";

const enGrados = (r: number): number => (r * 180) / Math.PI;
const NUDO = 0.514444;

const PELDANOS: readonly (readonly [string, AssistLayers])[] = [
  ["Tukã", TUKA.assists],
  ["Taguató", TAGUATO.assists],
  ["Taguató Ruvichá", TAGUATO_RUVICHA.assists],
];

const DE_TRANSPORTE = AIRCRAFT.filter(
  (a) => a.motoresA.length > 1 && a.sound.engine !== "piston",
);

/**
 * **Cuánto se inclina nivelado a `ias` antes de que suene el avisador**, rad,
 * con estos flaps y en este peldaño.
 */
function alabeoHastaElAviso(
  a: AircraftConfig,
  capas: AssistLayers,
  flaps: number,
  ias: number,
): number {
  const modelo = new CoefficientFlightModel({ aircraft: a, ground: () => -1e4, assist: capas });
  const s = modelo.state;
  s.onGround = false;
  s.position.set(0, 1000, 0);
  s.velocity.set(0, 0, -ias);
  modelo.step(1 / 60, { ...neutralControls(), flaps, tren: 0, throttle: 0.6 });
  const umbral = s.stallWarningAlpha;
  const perdida = masAllaDeLaPerdida(a, flaps, 1 + 0.45 * capas.stallProtection);
  // Que el umbral leído es el de estos flaps, y no el de otros a medio llegar.
  expect(umbral, `${a.id}: umbral del avisador`).toBeCloseTo(
    anguloDeAviso(perdida, a.aero, sustentacionDeLosFlaps(a, flaps)),
    6,
  );
  const clDelAviso =
    liftCoefficient(umbral, a.aero, perdida) + sustentacionDeLosFlaps(a, flaps);
  const q = 0.5 * SEA_LEVEL_DENSITY * ias * ias;
  const carga = (clDelAviso * q * a.wingArea) / (masaDe(a) * GRAVITY);
  return carga <= 1 ? 0 : Math.acos(1 / carga);
}

const FILAS: readonly {
  readonly nombre: string;
  readonly alabeo: number;
  readonly flaps: (a: AircraftConfig) => number;
  readonly velocidad: (a: AircraftConfig) => number;
}[] = [
  {
    nombre: "a su V2, con los flaps de despegue",
    alabeo: ALABEO_SIN_AVISO.v2,
    flaps: flapsDeDespegue,
    velocidad: (a) => conUnMotor(a).velocidad,
  },
  {
    nombre: "a la de subida inicial con todos, con los flaps de despegue",
    alabeo: ALABEO_SIN_AVISO.subidaConTodos,
    flaps: flapsDeDespegue,
    velocidad: subidaInicialConTodos,
  },
  {
    /*
     * El juego no tiene VFTO con su nombre: la limpia más lenta que da por
     * buena es la de maniobra sin flaps (`minimaConFlaps`), la del punto verde
     * del E-Jet, y es la que hace sus veces.
     */
    nombre: "limpio, a la más lenta que da por buena",
    alabeo: ALABEO_SIN_AVISO.enRuta,
    flaps: () => 0,
    velocidad: (a) => minimaConFlaps(a, 0),
  },
  {
    nombre: "a su Vref, con los de aterrizar",
    alabeo: ALABEO_SIN_AVISO.vref,
    flaps: (a) => (a.llevaFlaps ? (muescasDeLaPalanca(a)[muescaDeAterrizaje(a)] ?? 1) : 0),
    velocidad: vrefDelDia,
  },
];

describe("la tabla de la 14 CFR 25.143(h): virar sin que suene el avisador", () => {
  it("los de transporte son los cinco que despegan con V2", () => {
    expect(DE_TRANSPORTE.map((a) => a.id).sort()).toEqual(
      ["jaz-110", "jaz-120", "jaz-50", "jaz-60", "jaz-90"],
    );
  });

  for (const ficha of DE_TRANSPORTE)
    for (const fila of FILAS)
      for (const [peldano, capas] of PELDANOS)
        it(`${ficha.id} en ${peldano}: ${enGrados(fila.alabeo).toFixed(0)}° ${fila.nombre}`, () => {
          for (const veces of [0.85, 1, 1.15]) {
            const a = conMasa(ficha, ficha.mass * veces);
            const flaps = fila.flaps(a);
            const v = fila.velocidad(a);
            const alabeo = alabeoHastaElAviso(a, capas, flaps, v);
            /*
             * Donde la velocidad sale justo de esta cuenta —la V2 del E170—,
             * el alabeo es el de la norma con el redondeo de la máquina: una
             * millonésima de grado de holgura, que no es margen de nada.
             */
            expect(
              enGrados(alabeo),
              `${a.id} a ${(v / NUDO).toFixed(1)} kt con ${Math.round(veces * 100)} % de su masa`,
            ).toBeGreaterThanOrEqual(enGrados(fila.alabeo) - 1e-6);
          }
        });
});

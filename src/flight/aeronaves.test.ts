/**
 * Todo lo que se vuela, y dónde: los aviones donde cabe su pista y los
 * helicópteros donde tienen su helipuerto. **Cada aparato va solo donde puede
 * ir**, y eso no puede depender de por qué camino se llega —el hangar, la
 * dirección o la tecla de cambiar—: por eso hay una sola regla.
 */
import { describe, expect, it } from "vitest";
import { AIRCRAFT, aircraftById } from "./aircraft";
import { AERONAVES, aeronavePorId, laQueSeVuelaEn, seVuelaEn } from "./aeronaves";
import { modeloPorId } from "./flota";
import {
  ESCENARIO_DEL_HELICOPTERO,
  esHelicoptero,
  llevaFrenos,
  SUPER_PUMA_EN_EL_JUEGO,
} from "./helicoptero-en-el-juego";
import { UH_1H_EN_EL_JUEGO } from "./uh-1h-en-el-juego";
import { SCENARIOS, TENERIFE_NORTE } from "../world/scenarios";

const HELICOPTERO = SUPER_PUMA_EN_EL_JUEGO;
const CHAHA = UH_1H_EN_EL_JUEGO;

describe("las aeronaves", () => {
  it("son los aviones y los dos helicópteros, de pequeño a grande", () => {
    expect(AERONAVES).toHaveLength(AIRCRAFT.length + 2);
    expect(AERONAVES.filter(esHelicoptero)).toEqual([CHAHA, HELICOPTERO]);
    const numeros = AERONAVES.map((a) => modeloPorId(a.id)!.numero);
    expect(numeros).toEqual([...numeros].sort((a, b) => a - b));
    // El JAZ 70 entre el JAZ 60 y el JAZ 90, como en la flota.
    const i = AERONAVES.indexOf(HELICOPTERO);
    expect(AERONAVES[i - 1]?.id).toBe("jaz-60");
    expect(AERONAVES[i + 1]?.id).toBe("jaz-90");
    // Y el JAZ 45 entre el JAZ 40 y el JAZ 50 (H299).
    const j = AERONAVES.indexOf(CHAHA);
    expect(AERONAVES[j - 1]?.id).toBe("jaz-40");
    expect(AERONAVES[j + 1]?.id).toBe("jaz-50");
  });

  it("se encuentran por su identificador, también los helicópteros", () => {
    expect(aeronavePorId("uh-1h")).toBe(CHAHA);
    expect(aeronavePorId("super-puma")).toBe(HELICOPTERO);
    expect(aeronavePorId("jaz-20")).toBe(aircraftById("jaz-20"));
    expect(aeronavePorId("oga-172")).toBeUndefined();
    expect(aeronavePorId(null)).toBeUndefined();
  });
});

describe("dónde se vuela cada una", () => {
  it("el helicóptero, solo en Tenerife Norte, que es donde tiene su helipuerto", () => {
    expect(ESCENARIO_DEL_HELICOPTERO).toBe(TENERIFE_NORTE.id);
    expect(TENERIFE_NORTE.aerodrome?.helipuertosAMano?.puntos.length ?? 0).toBeGreaterThan(0);
    for (const e of SCENARIOS) expect(seVuelaEn(HELICOPTERO, e), e.id).toBe(e.id === TENERIFE_NORTE.id);
  });

  /*
   * **Y el Chahã, en el mismo sitio y con la misma regla** (H299): su ficha
   * no dice nada que lo cambie —pesa la mitad, no trae techo, y su alcance da
   * de sobra para la vuelta al campo—. Pedido fuera, como el otro.
   */
  it("el Chahã, igual: solo en Tenerife Norte, y fuera se vuela el avión de antes", () => {
    for (const e of SCENARIOS) expect(seVuelaEn(CHAHA, e), e.id).toBe(e.id === TENERIFE_NORTE.id);
    const fuera = SCENARIOS.find((e) => e.id !== TENERIFE_NORTE.id && e.aerodrome)!;
    expect(laQueSeVuelaEn(CHAHA, TENERIFE_NORTE)).toBe(CHAHA);
    expect(laQueSeVuelaEn(CHAHA, fuera, aircraftById("jaz-20")).id).toBe("jaz-20");
    expect(CHAHA.mass).toBeLessThan(HELICOPTERO.mass);
  });

  it("y los aviones donde cabe su pista, como siempre", () => {
    const valle = SCENARIOS.find((e) => e.id === "valle-cordillera")!;
    expect(seVuelaEn(aircraftById("jaz-20"), valle)).toBe(true);
    expect(seVuelaEn(aircraftById("jaz-120"), valle)).toBe(false);
  });

  /*
   * **El helicóptero pedido fuera de su campo**: con el perfil de otro día o
   * con `?escenario=` en la dirección. Se vuela el avión que se tenía —si
   * cabe—, y si no, el mayor que quepa: nunca el helicóptero donde no está.
   */
  it("pedido fuera de su campo, se vuela el avión de antes, o el mayor que quepa", () => {
    const fuera = SCENARIOS.find((e) => e.id !== TENERIFE_NORTE.id && e.aerodrome)!;
    expect(laQueSeVuelaEn(HELICOPTERO, TENERIFE_NORTE)).toBe(HELICOPTERO);
    const queda = laQueSeVuelaEn(HELICOPTERO, fuera, aircraftById("jaz-20"));
    expect(queda).not.toBe(HELICOPTERO);
    expect(seVuelaEn(queda, fuera)).toBe(true);
    expect(laQueSeVuelaEn(HELICOPTERO, fuera, aircraftById("jaz-20")).id).toBe("jaz-20");
  });
});

/*
 * **Y frenos, solo quien tiene ruedas** (H299). El Chahã se posa en patines:
 * con la tarjeta BRK y el botón del freno, el HUD le ofrecía un mando que no
 * tiene y que el modelo de vuelo no escucha.
 */
describe("los frenos", () => {
  it("los llevan los aviones y el Kirikiri'i, y no el Chahã, que va en patines", () => {
    for (const a of AIRCRAFT) expect(llevaFrenos(a), a.id).toBe(true);
    expect(llevaFrenos(HELICOPTERO)).toBe(true);
    expect(llevaFrenos(CHAHA)).toBe(false);
  });
});

/**
 * **Lo que marcan los relojes del UH-1H**, sin pantalla: de un estado del
 * rotor hecho a mano y del modelo de vuelo en estacionario y en crucero. Ver
 * `relojes-del-helicoptero.ts` y la enmienda H290 del ADR 0026.
 */

import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import {
  ModeloDeHelicoptero,
  mandosNeutros,
  type EstadoDelRotor,
} from "./helicoptero";
import { lecturaDeLosRelojes, vueltasNominales } from "./relojes-del-helicoptero";
import { SUPER_PUMA } from "./super-puma";
import { UH_1H } from "./uh-1h";

const HP = 745.7;
const NUDO = 1852 / 3600;
const DT = 1 / 120;

/** Un estado del rotor con lo que miran los relojes, y lo demás a cero. */
function estado(parte: Partial<EstadoDelRotor>): EstadoDelRotor {
  return {
    vueltas: UH_1H.rotor.vueltas,
    vueltasPorUno: 1,
    potenciaMotores: 0,
    par: 0,
    potenciaDisponible: 1100 * HP,
    potenciaDelAire: 1100 * HP,
    potenciaDelMotor: 1400 * HP,
    potenciaRotores: 0,
    empuje: 0,
    empujeCola: 0,
    a1: 0,
    b1: 0,
    inducida: 0,
    flujo: 0,
    avance: 0,
    arranque: 1,
    frenoDelRotor: false,
    ...parte,
  };
}

/** Volado en el modelo, con la estabilización de estacionario del juego, al nivel del mar. */
function volar(nudos: number) {
  const h = new ModeloDeHelicoptero(UH_1H, () => -20_000);
  h.ponerMasa(3629);
  h.ponerEstabilizacion("estacionario");
  h.reset({ position: new Vector3(0, 0, 0), heading: 0, airspeed: nudos * NUDO, rotorEnMarcha: true });
  const m = mandosNeutros();
  m.colectivo = 0.5;
  m.cabeceo = (-nudos * NUDO) / 70;
  for (let t = 0; t < 40; t += DT) {
    h.step(DT, m);
    h.state.position.y = 0;
  }
  return lecturaDeLosRelojes(UH_1H, h.rotor(), 15)!;
}

describe("los relojes del helicóptero de agujas", () => {
  it("los lleva el UH-1H, con las marcas de su manual, y el Super Puma no", () => {
    expect(UH_1H.relojes).toEqual({
      turbina: 6600,
      par: 50,
      egt: { verde: [400, 610], ambar: [610, 625], raya: 625 },
      n1: { ralenti: 70, raya: 101.5 },
    });
    expect(SUPER_PUMA.relojes).toBeUndefined();
    expect(lecturaDeLosRelojes(SUPER_PUMA, estado({}), 15)).toBeNull();
  });

  it("con el motor moviendo el rotor, las dos agujas del tacómetro van juntas: 6.600 y 324", () => {
    expect(vueltasNominales(UH_1H)).toBeCloseTo(324, 6);
    const l = lecturaDeLosRelojes(UH_1H, estado({}), 15)!;
    expect(l.rotor).toBeCloseTo(324, 6);
    expect(l.motor).toBeCloseTo(6600, 6);
  });

  it("al parar el motor se separan: la turbina cae y el rotor sigue", () => {
    const l = lecturaDeLosRelojes(UH_1H, estado({ arranque: 0.3, vueltasPorUno: 0.98 }), 15)!;
    expect(l.motor).toBe(0);
    expect(l.rotor).toBeCloseTo(0.98 * 324, 6);
  });

  it("el par es el del modelo contra la raya: el tope de la transmisión son 50 psi", () => {
    expect(lecturaDeLosRelojes(UH_1H, estado({ par: 1 }), 15)!.par).toBeCloseTo(50, 6);
    expect(lecturaDeLosRelojes(UH_1H, estado({ par: 0.6 }), 15)!.par).toBeCloseTo(30, 6);
  });

  it("el N1 y la EGT van del ralentí a la raya con lo que da el motor, sin el tope de la caja", () => {
    const ralenti = lecturaDeLosRelojes(UH_1H, estado({ potenciaMotores: 0 }), 15)!;
    expect(ralenti.n1).toBeCloseTo(70, 6);
    expect(ralenti.egt).toBeCloseTo(400, 6);
    // A tope de la transmisión al nivel del mar, el motor da 1.100 de 1.400: lejos de su raya.
    const alTope = lecturaDeLosRelojes(UH_1H, estado({ potenciaMotores: 1100 * HP, par: 1 }), 15)!;
    expect(alTope.par).toBeCloseTo(50, 6);
    expect(alTope.n1).toBeCloseTo(70 + 31.5 * (1100 / 1400), 6);
    expect(alTope.egt).toBeLessThan(610);
    // En altura el motor da menos que el tope, y ahí llega a su raya antes que el par.
    const arriba = lecturaDeLosRelojes(
      UH_1H,
      estado({ potenciaMotores: 1000 * HP, potenciaDelMotor: 1000 * HP, potenciaDelAire: 1000 * HP, par: 0.91 }),
      -5,
    )!;
    expect(arriba.n1).toBeCloseTo(101.5, 6);
    expect(arriba.egt).toBeCloseTo(625, 6);
    expect(arriba.par).toBeLessThan(50);
  });

  it("parado, en frío: nada gira y el escape está a la temperatura de fuera", () => {
    const l = lecturaDeLosRelojes(UH_1H, estado({ arranque: 0, vueltasPorUno: 0, vueltas: 0 }), 22)!;
    expect(l).toEqual({ motor: 0, rotor: 0, par: 0, egt: 22, n1: 0 });
  });

  it("en el modelo: en estacionario y a 80 kt, en el verde de todo y con menos par en crucero", () => {
    const quieto = volar(0);
    const crucero = volar(80);
    for (const l of [quieto, crucero]) {
      expect(l.rotor).toBeGreaterThan(314);
      expect(l.rotor).toBeLessThan(324.5);
      expect(Math.abs(l.motor / l.rotor - 6600 / 324)).toBeLessThan(1e-6);
      expect(l.par).toBeGreaterThan(15);
      expect(l.par).toBeLessThan(50);
      expect(l.egt).toBeGreaterThan(400);
      expect(l.egt).toBeLessThan(610);
      expect(l.n1).toBeGreaterThan(70);
      expect(l.n1).toBeLessThan(101.5);
    }
    // Hacia delante el rotor pide menos que parado: sale de la estela.
    expect(crucero.par).toBeLessThan(quieto.par);
    expect(crucero.egt).toBeLessThan(quieto.egt);
  });
});

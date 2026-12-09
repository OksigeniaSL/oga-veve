/**
 * **La pendiente de la pista, en la pista que hace falta para despegar** (H171,
 * #91, ADR 0019).
 *
 * Tres cosas que tienen que decir lo mismo: la regla de cada clase en
 * `pistaNecesariaHoy`, la pendiente de cada pista sacada de las cotas de sus
 * umbrales (`pendienteAlDespegar`, contra la de su AIP) y el avión que rueda
 * por ella, que cuesta arriba tiene que tardar más en llegar a la Vr.
 */

import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { AIRCRAFT, type AircraftConfig } from "./aircraft";
import {
  carreraHastaVr,
  DIA_DE_TABLAS,
  factorDeLaCuesta,
  margenDeSuClase,
  pistaNecesariaHoy,
  porQueHoyMasPista,
} from "./carrera";
import { CoefficientFlightModel } from "./fdm";
import { neutralControls } from "./model";
import { palancaParaRodar } from "./apoyo";
import { flapsDeDespegue } from "./flaps";
import { SCENARIOS, type Scenario } from "../world/scenarios";
import { pendienteAlDespegar } from "../world/pendiente-de-la-pista";
import { cabeceraEnUso } from "../world/cabecera-en-uso";

const ficha = (id: string): AircraftConfig => {
  const a = AIRCRAFT.find((x) => x.id === id);
  if (!a) throw new Error(id);
  return a;
};

/** El escenario con el rumbo de salida por esta cabecera. */
function porLa(id: string, cabecera: string): Scenario {
  const esc = SCENARIOS.find((s) => s.id === id);
  if (!esc?.aerodrome) throw new Error(id);
  const u = esc.aerodrome.runways[0]!.thresholds[cabecera];
  if (!u) throw new Error(cabecera);
  const rumbo = { ...esc, runway: { ...esc.runway, heading: u.headingTrue ?? esc.runway.heading } };
  expect(cabeceraEnUso(rumbo)).toBe(cabecera);
  return rumbo;
}

describe("la regla de cada clase", () => {
  /*
   * Clase B: un 5 % más por cada 1 % cuesta arriba y nada menos cuesta abajo
   * (CAP 698, sección 2, SEP1, 1.1 d). Al menos ese 5 % en las tres de la
   * clase; en el 172R la física pide algo más (un 6 %), y manda la física.
   */
  it.each(["jaz-20", "jaz-25", "jaz-40"])(
    "%s pide un 5 % más por cada 1 % cuesta arriba, y cuesta abajo lo mismo que en llano",
    (id) => {
      const a = ficha(id);
      expect(margenDeSuClase(a).fuente).toBe("escuela");
      const llana = pistaNecesariaHoy(a, DIA_DE_TABLAS);
      const arriba = pistaNecesariaHoy(a, { ...DIA_DE_TABLAS, pendiente: 0.01 });
      const abajo = pistaNecesariaHoy(a, { ...DIA_DE_TABLAS, pendiente: -0.01 });
      expect(factorDeLaCuesta(0.01)).toBeCloseTo(1.05, 12);
      expect(factorDeLaCuesta(-0.02)).toBe(1);
      expect(arriba).toBeGreaterThanOrEqual(llana * 1.05 - 0.01);
      expect(arriba).toBeLessThan(llana * 1.08);
      expect(abajo).toBe(llana);
    },
  );

  /*
   * Clase A: la física, en los dos sentidos, como la da su manual con el
   * gradiente efectivo (14 CFR 25.105 d 2). En un reactor el exceso de empuje
   * en la carrera es de un cuarto de g o menos, así que el 1 % de g que tira la
   * cuesta se nota en un 4 % de pista o más.
   */
  it("el de línea pide más cuesta arriba y menos cuesta abajo, por la física", () => {
    const a = ficha("jaz-90");
    expect(margenDeSuClase(a).fuente).toBe("certificacion");
    const llana = pistaNecesariaHoy(a, DIA_DE_TABLAS);
    const arriba = pistaNecesariaHoy(a, { ...DIA_DE_TABLAS, pendiente: 0.01 });
    const abajo = pistaNecesariaHoy(a, { ...DIA_DE_TABLAS, pendiente: -0.01 });
    expect(arriba / llana).toBeGreaterThan(1.03);
    expect(arriba / llana).toBeLessThan(1.15);
    expect(abajo / llana).toBeLessThan(0.97);
  });

  /*
   * En el 747 con la masa de su ficha manda la parada desde la V1. Iba en
   * llano (enmienda H171); desde la H229 lleva la cuesta, y la mueve poco,
   * porque cuesta arriba se acelera peor y se para mejor: más cuesta arriba y
   * menos cuesta abajo. Ver `pendiente-en-la-toma.test.ts`.
   */
  it("y donde manda la parada desde la V1, la cuesta la mueve poco y en su sentido", () => {
    const a = ficha("jaz-120");
    const llana = pistaNecesariaHoy(a, DIA_DE_TABLAS);
    expect(pistaNecesariaHoy(a, { ...DIA_DE_TABLAS, pendiente: 0.01 })).toBeGreaterThanOrEqual(llana);
    expect(pistaNecesariaHoy(a, { ...DIA_DE_TABLAS, pendiente: -0.01 })).toBeLessThanOrEqual(llana);
  });

  it("la carrera hasta la Vr cuesta arriba es más larga, y en llano la de siempre al bit", () => {
    for (const a of AIRCRAFT) {
      const llana = carreraHastaVr(a);
      expect(carreraHastaVr(a, "asfalto", 1.225, 0, 0)).toBe(llana);
      expect(carreraHastaVr(a, "asfalto", 1.225, 0, 0.01)).toBeGreaterThan(llana);
      expect(carreraHastaVr(a, "asfalto", 1.225, 0, -0.01)).toBeLessThan(llana);
    }
  });

  it("si lo que alarga la cuenta es la cuesta, el porqué es la cuesta", () => {
    const a = ficha("jaz-20");
    expect(porQueHoyMasPista(a, { ...DIA_DE_TABLAS, pendiente: 0.025 })).toBe("cuesta");
    expect(porQueHoyMasPista(a, { ...DIA_DE_TABLAS, pendiente: 0.005 })).toBeNull();
  });
});

describe("la pendiente de cada pista, contra su AIP", () => {
  /*
   * Los Rodeos, AD 2-GCXO-6: THR 12 a 628,6 m y THR 30 a 611,6 m, 3.171 m
   * entre ellos: −0,536 % saliendo por la 12. Guaraní, AD 2.2-12 de la DINAC:
   * THR 05 a 258 m y THR 23 a 236 m en 3.389 m, −0,65 % por la 05.
   */
  it.each([
    ["tenerife-norte", "12", -0.536],
    ["tenerife-norte", "30", +0.536],
    ["guarani", "05", -0.649],
    ["guarani", "23", +0.649],
  ])("%s por la %s: %f %%", (id, cabecera, aip) => {
    const p = pendienteAlDespegar(porLa(id, cabecera)) * 100;
    expect(Math.abs(p - aip)).toBeLessThan(0.02);
  });

  it("la misma pista pide más saliendo cuesta arriba que cuesta abajo", () => {
    const a = ficha("jaz-90");
    const dia = (cabecera: string) => ({
      ...DIA_DE_TABLAS,
      pendiente: pendienteAlDespegar(porLa("tenerife-norte", cabecera)),
    });
    expect(pistaNecesariaHoy(a, dia("30"))).toBeGreaterThan(pistaNecesariaHoy(a, dia("12")));
  });
});

/*
 * **Y el avión del juego la nota.** El modelo de coeficientes corre su carrera
 * sobre un suelo inclinado: cuesta arriba tarda más metros en llegar a la Vr,
 * cuesta abajo menos, y lo que se alarga es lo que dice la cuenta. Sin la
 * cuesta en `resolveGround` las tres carreras salían iguales.
 */
function hastaVr(a: AircraftConfig, pendiente: number): number {
  // Rumbo cero es hacia la Z negativa: el suelo sube hacia allí con la pendiente.
  const m = new CoefficientFlightModel({ aircraft: a, ground: (_x, z) => -pendiente * z, assist: 0 });
  m.reset({ position: new Vector3(0, a.gearHeight, 0), heading: 0, airspeed: 0 });
  const dt = 1 / 120;
  let recorrido = 0;
  for (let k = 0; k < 120 / dt; k++) {
    const antes = m.state.position.clone();
    const v = m.state.airspeed;
    if (v >= a.rotationSpeed) return recorrido;
    const cabeceo = Math.asin(new Vector3(0, 0, -1).applyQuaternion(m.state.orientation).y);
    m.step(dt, {
      ...neutralControls(),
      engineOn: true,
      throttle: 1,
      flaps: flapsDeDespegue(a),
      elevator: palancaParaRodar(a, v, cabeceo, m.state.pitchRate),
    });
    recorrido += Math.hypot(m.state.position.x - antes.x, m.state.position.z - antes.z);
  }
  return Infinity;
}

describe("el avión que rueda por la cuesta", () => {
  it.each(["jaz-20", "jaz-90"])("%s tarda más en llegar a la Vr cuesta arriba, lo que dice la cuenta", (id) => {
    const a = ficha(id);
    const llana = hastaVr(a, 0);
    const arriba = hastaVr(a, 0.01);
    const abajo = hastaVr(a, -0.01);
    const cuenta = carreraHastaVr(a, "asfalto", 1.225, 0, 0.01) / carreraHastaVr(a);
    expect(arriba).toBeGreaterThan(llana * 1.02);
    expect(abajo).toBeLessThan(llana * 0.98);
    // Lo que se alarga el avión, al punto y medio de lo que se alarga la cuenta.
    expect(Math.abs(arriba / llana - cuenta)).toBeLessThan(0.015);
  });

  it("parado y sin frenos en un 1 %, no se va", () => {
    const a = ficha("jaz-90");
    const m = new CoefficientFlightModel({ aircraft: a, ground: (_x, z) => -0.01 * z, assist: 0 });
    m.reset({ position: new Vector3(0, a.gearHeight, 0), heading: 0, airspeed: 0 });
    for (let k = 0; k < 600; k++) m.step(1 / 120, { ...neutralControls(), engineOn: false, throttle: 0 });
    expect(Math.hypot(m.state.position.x, m.state.position.z)).toBeLessThan(0.05);
  });
});

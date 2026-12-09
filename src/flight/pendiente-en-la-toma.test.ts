/**
 * **La pendiente de la pista en la toma y en la parada desde la V1** (H229,
 * #91, ADR 0019).
 *
 * Lo mismo que la H171 hizo con el despegue, con las otras dos distancias:
 *
 * - **La parada desde la V1**, en los de línea, por la física y en los dos
 *   sentidos: la distancia de acelerar y parar es de los datos de despegue,
 *   que llevan «effective runway gradients» (14 CFR y CS 25.105 d 2).
 * - **La toma**: en los de línea, la física, que es lo que da la tabla de la
 *   toma de su manual con su corrección por pendiente; en la avioneta y el
 *   bimotor de pistón, la regla de su clase —un 5 % más por cada 1 % cuesta
 *   abajo y nada menos cuesta arriba—, y nunca menos que la física.
 * - **La pendiente de la toma**, del umbral al final de su LDA, contra el AIP.
 * - **Y el avión, que la nota frenando**, en los dos modelos de vuelo.
 */

import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { AIRCRAFT, type AircraftConfig } from "./aircraft";
import {
  acelerarYPararDeSuNorma,
  DIA_DE_TABLAS,
  distanciaDeAterrizaje,
  distanciaDeAterrizajeDeSuClase,
  enPlaneoDesdeElUmbral,
  factorDeLaCuestaAlAterrizar,
  pistaNecesariaHoy,
  pistaParaAterrizar,
  pistaQueNecesita,
  rodaduraDeFrenada,
  velocidadDeToma,
} from "./carrera";
import { esDeLinea } from "./velocidades-en-tierra";
import { velocidadesDeDespegue } from "./velocidades-de-despegue";
import { ArcadeFlightModel } from "./arcade";
import { CoefficientFlightModel } from "./fdm";
import { neutralControls, type ControlInputs } from "./model";
import { SCENARIOS, type Scenario } from "../world/scenarios";
import { pendienteAlAterrizar } from "../world/pendiente-de-la-pista";
import { cabeceraEnUso } from "../world/cabecera-en-uso";

const RHO = 1.225;

const ficha = (id: string): AircraftConfig => {
  const a = AIRCRAFT.find((x) => x.id === id);
  if (!a) throw new Error(id);
  return a;
};

/** El escenario con el rumbo por esta cabecera. */
function porLa(id: string, cabecera: string): Scenario {
  const esc = SCENARIOS.find((s) => s.id === id);
  if (!esc?.aerodrome) throw new Error(id);
  const u = esc.aerodrome.runways[0]!.thresholds[cabecera];
  if (!u) throw new Error(cabecera);
  const rumbo = { ...esc, runway: { ...esc.runway, heading: u.headingTrue ?? esc.runway.heading } };
  expect(cabeceraEnUso(rumbo)).toBe(cabecera);
  return rumbo;
}

describe("la parada desde la V1, con la pendiente", () => {
  /*
   * Cuesta arriba se llega a la V1 más tarde y se para antes; cuesta abajo, al
   * revés. Las dos mitades casi se comen, y en los reactores gana la carrera:
   * la parada del 747 con la masa de su ficha pide 1.876 m en llano, unos 15 m
   * más con un 1 % cuesta arriba y unos 12 menos cuesta abajo.
   */
  it.each(["jaz-50", "jaz-60", "jaz-90", "jaz-110", "jaz-120"])(
    "%s: acelerar y parar se mueve con la cuesta, y en llano sale la de siempre",
    (id) => {
      const a = ficha(id);
      const llana = acelerarYPararDeSuNorma(a, RHO);
      expect(llana).toBeGreaterThan(0);
      expect(acelerarYPararDeSuNorma(a, RHO, 0)).toBe(llana);
      const arriba = acelerarYPararDeSuNorma(a, RHO, 0.01);
      const abajo = acelerarYPararDeSuNorma(a, RHO, -0.01);
      expect(arriba).toBeGreaterThan(llana + 1.5);
      expect(abajo).toBeLessThan(llana - 1);
      // Poco: las dos mitades casi se comen. Menos de un 2 % por cada 1 %.
      expect(arriba / llana).toBeLessThan(1.02);
      expect(abajo / llana).toBeGreaterThan(0.98);
    },
  );

  it("donde manda la parada, la pista de hoy la lleva: el 747 en Los Rodeos por la 30 y por la 12", () => {
    const a = ficha("jaz-120");
    const llana = pistaNecesariaHoy(a, DIA_DE_TABLAS);
    expect(llana).toBe(acelerarYPararDeSuNorma(a, RHO));
    const p30 = pistaNecesariaHoy(a, { ...DIA_DE_TABLAS, pendiente: 0.0053 });
    const p12 = pistaNecesariaHoy(a, { ...DIA_DE_TABLAS, pendiente: -0.0053 });
    expect(p30 - llana).toBeGreaterThan(4);
    expect(llana - p12).toBeGreaterThan(4);
  });

  /*
   * La V1 es la más rápida desde la que se para en lo que queda. Con 1.400 m
   * por delante el 747 no tiene V1 —su Vmc no cabe—, pero la más rápida desde
   * la que pararía sí se mueve: más alta donde se para en menos, cuesta abajo.
   */
  it("la V1 más rápida que cabe parar se mueve con la pendiente de lo que queda", () => {
    for (const [id, pista] of [
      ["jaz-90", 1000],
      ["jaz-120", 1400],
    ] as const) {
      const a = ficha(id);
      const v = (p: number) => velocidadesDeDespegue(a, pista, RHO, 0, p).v1Maxima;
      expect(v(0)).toBe(velocidadesDeDespegue(a, pista, RHO).v1Maxima);
      expect(v(-0.0053)).toBeGreaterThan(v(0) + 0.05);
      expect(v(0.0053)).toBeLessThan(v(0) - 0.05);
    }
  });
});

describe("la toma, con la pendiente", () => {
  /*
   * En el aire, la pista que baja se escapa por debajo de la senda: desde los
   * cincuenta pies del umbral, por tres grados y con la 12 de Los Rodeos
   * (−0,53 %), de 291 a 324 m.
   */
  it("el aire desde el umbral, por la senda y la pista que baja", () => {
    const a = ficha("jaz-90");
    expect(enPlaneoDesdeElUmbral(a)).toBeCloseTo(290.8, 0);
    expect(enPlaneoDesdeElUmbral(a, -0.0053)).toBeCloseTo(323.5, 0);
    expect(enPlaneoDesdeElUmbral(a, 0.0053)).toBeLessThan(enPlaneoDesdeElUmbral(a));
  });

  /*
   * La FAA, con la Flight Safety Foundation: «each 1 percent of downhill
   * runway slope increases the landing distance by 10 percent» (AC 91-79A,
   * cambio 2, apéndice 1, 2 g, p. 5). Es una cifra de bolsillo, para toda la
   * flota a la vez; la física de cada avión, entre un 8 % y un 17 %.
   */
  it.each(AIRCRAFT.filter((a) => a.id.startsWith("jaz-")).map((a) => a.id))(
    "%s: un uno por ciento cuesta abajo alarga la toma cerca del diez por ciento de la FAA, y cuesta arriba la acorta",
    (id) => {
      const a = ficha(id);
      const llana = distanciaDeAterrizaje(a);
      expect(distanciaDeAterrizaje(a, "asfalto", 0)).toBe(llana);
      const abajo = distanciaDeAterrizaje(a, "asfalto", -0.01) / llana;
      const arriba = distanciaDeAterrizaje(a, "asfalto", 0.01) / llana;
      expect(abajo).toBeGreaterThan(1.07);
      expect(abajo).toBeLessThan(1.18);
      expect(arriba).toBeLessThan(0.96);
    },
  );

  /*
   * La regla de la clase B: un 5 % más por cada 1 % cuesta abajo, nada menos
   * cuesta arriba. Y nunca menos que la física cuesta abajo, que en las tres
   * pide más que la regla.
   */
  it.each(["jaz-20", "jaz-25", "jaz-40"])("%s: la regla de su clase en la toma", (id) => {
    const a = ficha(id);
    expect(esDeLinea(a)).toBe(false);
    expect(factorDeLaCuestaAlAterrizar(-0.01)).toBeCloseTo(1.05, 12);
    expect(factorDeLaCuestaAlAterrizar(0.02)).toBe(1);
    const llana = distanciaDeAterrizaje(a);
    expect(distanciaDeAterrizajeDeSuClase(a, "asfalto", 0.01)).toBe(llana);
    expect(distanciaDeAterrizajeDeSuClase(a, "asfalto", -0.01)).toBeGreaterThanOrEqual(llana * 1.05);
    expect(distanciaDeAterrizajeDeSuClase(a, "asfalto", -0.01)).toBe(
      Math.max(llana * 1.05, distanciaDeAterrizaje(a, "asfalto", -0.01)),
    );
  });

  /*
   * El de línea cuenta como los datos de toma de su manual: la física, salvo el
   * aire cuesta arriba, que no se acorta: «No credit should be taken for an
   * uphill runway slope» (FAA, AC 25-32, 8.2.7, p. 12). Cuesta arriba gana solo
   * lo que se frena mejor.
   */
  it("el de línea, por la física, sin crédito en el aire cuesta arriba; y en llano, qué avión cabe no cambia", () => {
    const a = ficha("jaz-90");
    const llana = distanciaDeAterrizaje(a);
    expect(distanciaDeAterrizajeDeSuClase(a)).toBe(llana);
    expect(distanciaDeAterrizajeDeSuClase(a, "asfalto", -0.01)).toBe(distanciaDeAterrizaje(a, "asfalto", -0.01));
    const arriba = distanciaDeAterrizajeDeSuClase(a, "asfalto", 0.01);
    const sinCredito =
      distanciaDeAterrizaje(a, "asfalto", 0.01) - enPlaneoDesdeElUmbral(a, 0.01) + enPlaneoDesdeElUmbral(a);
    expect(arriba).toBeCloseTo(sinCredito, 6);
    expect(arriba).toBeGreaterThan(distanciaDeAterrizaje(a, "asfalto", 0.01) + 40);
    expect(arriba).toBeLessThan(llana);
    for (const b of AIRCRAFT) {
      expect(pistaParaAterrizar(b)).toBe(pistaQueNecesita(b).aterrizar);
      expect(pistaParaAterrizar(b, "asfalto", -0.0053)).toBeGreaterThan(pistaParaAterrizar(b));
    }
  });

  /*
   * La rodadura sola, contra un manual de la familia del JAZ 60, que es un
   * Beech 1900D: el del U-21G, un King Air del ejército de EE. UU., «Distance
   * decreases approximately 4% per 1% uphill gradient. Distance increases
   * approximately 4% per 1% downhill gradient» (TM 55-1510-215-10, 7-62 e,
   * p. 7-120).
   */
  it("la rodadura del JAZ 60 se mueve un 4 % por cada 1 %, como la del manual de su familia", () => {
    const a = ficha("jaz-60");
    const llana = rodaduraDeFrenada(a);
    const abajo = rodaduraDeFrenada(a, "asfalto", { pendiente: -0.01 }) / llana - 1;
    const arriba = 1 - rodaduraDeFrenada(a, "asfalto", { pendiente: 0.01 }) / llana;
    expect(abajo).toBeGreaterThan(0.03);
    expect(abajo).toBeLessThan(0.05);
    expect(arriba).toBeGreaterThan(0.03);
    expect(arriba).toBeLessThan(0.05);
  });

  it("el autofreno aprieta lo que pide la cuesta: con el suyo la rodadura casi no cambia", () => {
    const a = ficha("jaz-90");
    const llana = rodaduraDeFrenada(a, "asfalto", { autofreno: "lo" });
    const abajo = rodaduraDeFrenada(a, "asfalto", { autofreno: "lo", pendiente: -0.0053 });
    expect(Math.abs(abajo / llana - 1)).toBeLessThan(0.01);
    // Con el pie a fondo no hay quien compense: cuesta abajo, más.
    expect(rodaduraDeFrenada(a, "asfalto", { pendiente: -0.0053 })).toBeGreaterThan(rodaduraDeFrenada(a) * 1.008);
  });
});

describe("la pendiente de la toma, contra el AIP", () => {
  /*
   * Del umbral al final de la LDA, con las cotas del 12.1 Perfil del AIP. En
   * Fuerteventura (AD 2-GCFV-6 y -7): por la 01, del umbral a 11,3 m a la punta
   * norte a 23,08 m en los 2.406 m de su LDA, +0,49 %; por la 19, del umbral a
   * 25,4 m a la punta sur a 7,31 m en 2.940 m, −0,62 %. La de despegue por la 19
   * es otra, −0,49 %, porque la TORA es otro trozo de pista. Los Rodeos (AD
   * 2-GCXO-6), sin nada desplazado, la misma que al despegar.
   */
  it.each([
    ["fuerteventura", "01", (23.08 - 11.3) / 2406],
    ["fuerteventura", "19", (7.31 - 25.4) / 2940],
    ["tenerife-norte", "12", (611.6 - 628.6) / 3171],
    ["tenerife-norte", "30", (628.6 - 611.6) / 3171],
  ] as const)("%s por la %s", (id, cabecera, aip) => {
    const p = pendienteAlAterrizar(porLa(id, cabecera));
    expect(Math.abs(p - aip) * 100).toBeLessThan(0.02);
  });
});

/*
 * **Y el avión la nota frenando.** Se posa a la velocidad de toma con el freno
 * a fondo sobre un suelo inclinado y se miden los metros hasta parar: cuesta
 * abajo más, cuesta arriba menos, y lo que se alarga es lo que dice la cuenta.
 * El modelo de coeficientes la nota con fuerzas desde la H171; el sencillo
 * frenaba igual en cualquier cuesta.
 */
function frenar(a: AircraftConfig, pendiente: number, sencillo: boolean): number {
  // Rumbo cero es hacia la Z negativa: el suelo sube hacia allí con la pendiente.
  const suelo = (_x: number, z: number) => -pendiente * z;
  const m = sencillo
    ? new ArcadeFlightModel({ aircraft: a, ground: suelo })
    : new CoefficientFlightModel({ aircraft: a, ground: suelo, assist: 0 });
  const desde = velocidadDeToma(a);
  m.reset({ position: new Vector3(0, 0, 0), heading: 0, airspeed: desde });
  const s = m.state;
  s.onGround = true;
  s.position.y = a.gearHeight;
  m.setOnRunway(true);
  const c: ControlInputs = {
    ...neutralControls(),
    throttle: 0,
    flaps: 1,
    brakes: 1,
    frenosDeTierra: a.frenosDeTierra ? 1 : 0,
  };
  const dt = 1 / 60;
  let metros = 0;
  let v = desde;
  for (let t = 0; v > 0.5 && t < 240; t += dt) {
    const antes = s.position.clone();
    m.step(dt, c);
    metros += Math.hypot(s.position.x - antes.x, s.position.z - antes.z);
    v = Math.hypot(s.velocity.x, s.velocity.z);
  }
  return metros;
}

describe("el avión que frena en la cuesta", () => {
  it.each([
    ["jaz-20", true],
    ["jaz-90", true],
    ["jaz-20", false],
    ["jaz-90", false],
  ] as const)("%s, modelo sencillo %s: cuesta abajo para más lejos, lo que dice la cuenta", (id, sencillo) => {
    const a = ficha(id);
    const llana = frenar(a, 0, sencillo);
    const abajo = frenar(a, -0.01, sencillo);
    const arriba = frenar(a, 0.01, sencillo);
    const cuenta = rodaduraDeFrenada(a, "asfalto", { pendiente: -0.01 }) / rodaduraDeFrenada(a);
    expect(abajo).toBeGreaterThan(llana * 1.015);
    expect(arriba).toBeLessThan(llana * 0.985);
    expect(Math.abs(abajo / llana - cuenta)).toBeLessThan(0.015);
  });
});

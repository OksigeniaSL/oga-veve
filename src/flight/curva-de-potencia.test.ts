/**
 * **La curva de potencia lee el modelo, no lo imita** (#40).
 *
 * La regla dura del issue, en la tercera pieza de las gafas: cada punto de la
 * curva es la resistencia del modelo a esa velocidad por la velocidad; volando
 * nivelado de verdad, el modelo frena lo que dice la curva; el fondo cae donde
 * lo pone el manual del avión que copia el JAZ 20; con flaps sube; y el punto
 * es el avión, el empuje del último paso por su velocidad.
 */

import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { AIRCRAFT, PYKASU, type AircraftConfig } from "./aircraft";
import { GRAVITY, airDensity, indicatedAirspeed } from "./atmosphere";
import {
  ALTO_DE_LA_CURVA,
  ANCHO_DE_LA_CURVA,
  alturaDelTramo,
  dondeVaElPunto,
  enElDibujo,
  trazosDeLaCurva,
  curvaDePotencia,
  ejesDeLaCurva,
  hayQueRecontar,
  potenciaDelAvion,
  puntoDeLaCurva,
  type LoQueMueveLaCurva,
} from "./curva-de-potencia";
import { CoefficientFlightModel, empujeLleno, empujeQueSostiene } from "./fdm";
import { neutralControls } from "./model";
import { TAGUATO_RUVICHA } from "./tiers";

const AVIONES = AIRCRAFT.filter((a) => !a.helicoptero);
const DT = 1 / 60;
const NUDO = 0.514444;

function limpio(a: AircraftConfig, altura = 0): LoQueMueveLaCurva {
  return {
    altura,
    peso: a.mass * GRAVITY,
    flaps: 0,
    tren: a.trenRetractil ? 0 : 1,
    aerofrenos: 0,
    motores: 1,
  };
}

/** El avión colocado nivelado a esa verdadera, sin ayudas, con el gas que lo sostiene. */
function nivelado(a: AircraftConfig, altura: number, verdadera: number) {
  const m = new CoefficientFlightModel({ aircraft: a, ground: () => -1e4, assist: TAGUATO_RUVICHA.assists });
  m.reset({ position: new Vector3(0, altura, 0), heading: 0, airspeed: verdadera, equilibrado: true });
  const c = { ...neutralControls(), tren: a.trenRetractil ? 0 : 1, engineOn: true };
  c.trim = m.timonDeEquilibrio(0);
  c.throttle = Math.min(1, m.gasPara(verdadera, c));
  return { m, c };
}

describe("la curva de potencia", () => {
  it("cada punto es la resistencia del modelo a esa velocidad por la velocidad, y el empuje a fondo por ella", () => {
    for (const a of AVIONES)
      for (const altura of [0, 1500, 3000])
        for (const flaps of [0, 1]) {
          const m = { ...limpio(a, altura), flaps };
          const c = curvaDePotencia(a, m, a.vmoKt * NUDO);
          for (const p of c.puntos) {
            const rho = airDensity(altura);
            // La indicada pasa a verdadera como el anemómetro.
            expect(indicatedAirspeed(p.verdadera, altura), a.id).toBeCloseTo(p.indicada, 9);
            const resistencia = empujeQueSostiene(a, {
              altura,
              verdadera: p.verdadera,
              flaps,
              tren: m.tren,
              aerofrenos: 0,
              pendiente: 0,
            });
            expect(p.necesaria / (resistencia * p.verdadera), a.id).toBeCloseTo(1, 12);
            expect(p.disponible / (empujeLleno(a, rho, p.verdadera) * p.verdadera), a.id).toBeCloseTo(1, 12);
          }
        }
  });

  it("volando nivelado de verdad, el modelo frena lo que dice la curva", () => {
    let probados = 0;
    for (const a of AVIONES) {
      const altura = 1000;
      const c = curvaDePotencia(a, limpio(a, altura), a.vmoKt * NUDO);
      // Por encima del fondo y por debajo, que el segundo régimen también es del modelo.
      for (const veces of [1.25, 1.6]) {
        const indicada = c.fondo.indicada * veces > a.vmoKt * NUDO * 0.9 ? c.fondo.indicada * 1.1 : c.fondo.indicada * veces;
        const p = puntoDeLaCurva(a, limpio(a, altura), indicada);
        if (p.disponible < p.necesaria * 1.02) continue;
        const { m, c: mandos } = nivelado(a, altura, p.verdadera);
        for (let i = 0; i < 3 / DT; i++) m.step(DT, mandos);
        const f = m.fuerzas();
        const v = m.state.airspeed;
        // Lo que frena el modelo en el paso, por su velocidad, contra la curva a esa velocidad.
        const curva = puntoDeLaCurva(a, { ...limpio(a, m.state.position.y), peso: f.peso }, indicatedAirspeed(v, m.state.position.y));
        expect(Math.abs(m.state.verticalSpeed), `${a.id} nivelado`).toBeLessThan(1.5);
        expect((f.resistencia * v) / curva.necesaria, `${a.id} a ${veces} el fondo`).toBeGreaterThan(0.97);
        expect((f.resistencia * v) / curva.necesaria, `${a.id} a ${veces} el fondo`).toBeLessThan(1.03);
        probados++;
      }
    }
    expect(probados).toBeGreaterThanOrEqual(AVIONES.length);
  });

  it("en el JAZ 20, lo que más sobra cae en la Vy de su manual, y el fondo, entre la pérdida y ella", () => {
    // Al nivel del mar, con su peso y limpio: como da el manual sus velocidades.
    const c = curvaDePotencia(PYKASU, limpio(PYKASU), PYKASU.vmoKt * NUDO);
    const perdida = c.puntos[0]!.indicada / NUDO;
    const fondo = c.fondo.indicada / NUDO;
    const vy = c.sobraMas.indicada / NUDO;
    /*
     * La Vy del 172R al nivel del mar, 79 KIAS (manual de vuelo, sección 4,
     * «Best Rate of Climb»): es donde más le sobra al motor sobre lo que pide
     * volar nivelado, y sale de estas dos curvas.
     */
    expect(Math.abs(vy - 79)).toBeLessThan(2);
    /*
     * El manual no publica la de máxima autonomía. Con la polar parabólica del
     * modelo cae a 1,14 veces la pérdida, en 56 KIAS: por encima de la
     * pérdida —hay segundo régimen— y por debajo de la Vy, como en cualquier
     * avioneta.
     */
    expect(fondo).toBeGreaterThan(perdida * 1.08);
    expect(fondo).toBeLessThan(perdida * 1.25);
    expect(Math.abs(fondo - 56)).toBeLessThan(2);
    // Y a la pérdida pide más que en el fondo: el segundo régimen, aunque en la avioneta es suave.
    expect(c.puntos[0]!.necesaria).toBeGreaterThan(c.fondo.necesaria * 1.02);
  });

  it("con flaps y con el tren fuera, la curva sube", () => {
    for (const a of AVIONES) {
      const base = limpio(a, 500);
      const sin = curvaDePotencia(a, base, a.vmoKt * NUDO);
      const v = sin.fondo.indicada * 1.3;
      const conFlaps = puntoDeLaCurva(a, { ...base, flaps: 1 }, v);
      const sinFlaps = puntoDeLaCurva(a, base, v);
      if (a.muescasDeFlaps.length > 1) expect(conFlaps.necesaria, a.id).toBeGreaterThan(sinFlaps.necesaria);
      if (a.trenRetractil)
        expect(puntoDeLaCurva(a, { ...base, tren: 1 }, v).necesaria, a.id).toBeGreaterThan(sinFlaps.necesaria);
      // Y por debajo del fondo, en el que lo tiene, ir más despacio pide más motor: el segundo régimen.
      const lento = sin.puntos.filter((p) => p.indicada < sin.fondo.indicada);
      for (let i = 1; i < lento.length; i++)
        expect(lento[i]!.necesaria, a.id).toBeLessThan(lento[i - 1]!.necesaria);
    }
  });

  it("el punto es el avión: el empuje del último paso por su velocidad", () => {
    for (const a of AVIONES) {
      const { m, c } = nivelado(a, 1000, a.rotationSpeed * 1.6);
      for (let i = 0; i < 60; i++) m.step(DT, { ...c, throttle: 1 });
      const f = m.fuerzas();
      expect(potenciaDelAvion(f.empuje, m.state.airspeed), a.id).toBe(f.empuje * m.state.airspeed);
      // Con el gas a fondo y todos los motores, en la que da a fondo o debajo, mientras gira el motor.
      const p = puntoDeLaCurva(a, { ...limpio(a, m.state.position.y), peso: f.peso }, indicatedAirspeed(m.state.airspeed, m.state.position.y));
      expect(f.motores, a.id).toBe(1);
      expect(potenciaDelAvion(f.empuje, m.state.airspeed) / p.disponible, a.id).toBeLessThan(1.0001);
    }
  });

  it("dibujada con ejes fijos: con flaps sube en la tarjeta, y el punto del avión nivelado cae en ella", () => {
    const ejes = ejesDeLaCurva(PYKASU);
    // Los ejes van de la pérdida con todos los flaps a la más alta nivelado, sin pasar de la VMO.
    expect(ejes.desde).toBeLessThan(curvaDePotencia(PYKASU, { ...limpio(PYKASU), flaps: 1 }, ejes.hasta).puntos[0]!.indicada);
    expect(ejes.hasta).toBeLessThanOrEqual(PYKASU.vmoKt * NUDO);
    const v = 70 * NUDO;
    const sin = enElDibujo(ejes, v, puntoDeLaCurva(PYKASU, limpio(PYKASU), v).necesaria);
    const con = enElDibujo(ejes, v, puntoDeLaCurva(PYKASU, { ...limpio(PYKASU), flaps: 1 }, v).necesaria);
    // Más arriba es menos y: con flaps, la curva sube en la tarjeta, varios píxeles.
    expect(sin.y - con.y).toBeGreaterThan(3);
    const trazos = trazosDeLaCurva(curvaDePotencia(PYKASU, limpio(PYKASU), ejes.hasta), ejes);
    expect(trazos.necesaria.startsWith("M")).toBe(true);
    expect(trazos.fondo).toBeGreaterThan(0);
    expect(trazos.fondo).toBeLessThan(ANCHO_DE_LA_CURVA / 2);
    // El avión nivelado a 90 nudos: su punto, a menos de un píxel y medio de la curva dibujada.
    const altura = 1000;
    const { m, c } = nivelado(PYKASU, altura, 90 * NUDO * 1.05);
    for (let i = 0; i < 20 / DT; i++) m.step(DT, c);
    const f = m.fuerzas();
    const indicada = indicatedAirspeed(m.state.airspeed, m.state.position.y);
    const punto = dondeVaElPunto(ejes, indicada, potenciaDelAvion(f.empuje, m.state.airspeed));
    const curva = enElDibujo(ejes, indicada, puntoDeLaCurva(PYKASU, { ...limpio(PYKASU, m.state.position.y), peso: f.peso }, indicada).necesaria);
    expect(Math.abs(m.state.verticalSpeed)).toBeLessThan(0.5);
    expect(Math.abs(punto.y - curva.y)).toBeLessThan(1.5);
    // Y lo que se sale del dibujo se queda en el borde.
    expect(dondeVaElPunto(ejes, ejes.hasta * 2, ejes.potencia * 2)).toEqual({ x: ANCHO_DE_LA_CURVA, y: 0 });
    expect(dondeVaElPunto(ejes, 0, 0)).toEqual({ x: 0, y: ALTO_DE_LA_CURVA });
  });

  it("se vuelve a contar cuando cambia lo que la mueve, y no en cada imagen", () => {
    const a = limpio(PYKASU, 1000);
    expect(hayQueRecontar(null, a)).toBe(true);
    expect(hayQueRecontar(a, { ...a, altura: 1010 })).toBe(false);
    expect(hayQueRecontar(a, { ...a, altura: 1200 })).toBe(true);
    expect(hayQueRecontar(a, { ...a, flaps: 0.33 })).toBe(true);
    expect(hayQueRecontar(a, { ...a, tren: 0.5 })).toBe(true);
    expect(hayQueRecontar(a, { ...a, peso: a.peso * 0.995 })).toBe(false);
    expect(hayQueRecontar(a, { ...a, peso: a.peso * 0.98 })).toBe(true);
    expect(hayQueRecontar(a, { ...a, motores: 0.5 })).toBe(true);
    expect(alturaDelTramo(1010)).toBe(975);
  });
});

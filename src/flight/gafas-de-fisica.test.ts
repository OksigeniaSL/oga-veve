/**
 * **Las gafas de física leen el modelo, no lo imitan** (#40).
 *
 * Lo que se fija aquí es la regla dura del issue: la cuña sale del ángulo de
 * ataque que el modelo acaba de usar, con los umbrales de la pérdida de la
 * ficha, y las flechas son las fuerzas que el modelo acaba de sumar, a escala
 * del peso. Volando nivelado la sustentación iguala al peso; tirando, crece lo
 * que crece la carga; y con el morro arriba y lento, la cuña está roja antes de
 * que suene el avisador.
 */

import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { AIRCRAFT } from "./aircraft";
import { ArcadeFlightModel } from "./arcade";
import { anguloDeAviso } from "./avisos-de-actitud";
import { fuerzasALaVista, momentosALaVista, PELDANOS } from "./escalera";
import { CoefficientFlightModel } from "./fdm";
import { anguloDePerdida, sustentacionDeLosFlaps } from "./flaps";
import {
  ARCO_HASTA,
  arcosDelCabeceo,
  colorDeLaCuna,
  CUNA_HASTA,
  giroDeLaCuna,
  flechasDelAvion,
  MARGEN_DE_LA_FINAL,
  MARGEN_ROJO,
  umbralesDeLaCuna,
  VUELTA_EN_CUERDAS,
} from "./gafas-de-fisica";
import { neutralControls, type FlightModel } from "./model";
import { TAGUATO, TAGUATO_RUVICHA, TUKA } from "./tiers";
import { bankAngleOf } from "../ui/actitud";

const AVIONES = AIRCRAFT.filter((a) => !a.helicoptero);
const DT = 1 / 60;

function volando(a: (typeof AVIONES)[number], assist: typeof TUKA.assists, velocidad: number) {
  const m = new CoefficientFlightModel({ aircraft: a, ground: () => -1e4, assist });
  m.reset({ position: new Vector3(0, 1000, 0), heading: 0, airspeed: velocidad, equilibrado: true });
  const c = { ...neutralControls(), tren: a.trenRetractil ? 0 : 1, engineOn: true };
  c.trim = m.timonDeEquilibrio(0);
  c.throttle = Math.min(1, m.gasPara(velocidad, c));
  return { m, c };
}

describe("la cuña del ángulo de ataque", () => {
  it("cambia de color con la pérdida de la ficha y sus flaps, antes del avisador", () => {
    for (const a of AVIONES)
      for (const flaps of [0, 0.5, 1]) {
        const u = umbralesDeLaCuna(a, flaps);
        const perdida = anguloDePerdida(a, flaps);
        const conFlaps = sustentacionDeLosFlaps(a, flaps);
        const clMax = a.aero.cl0 + a.aero.clAlpha * perdida + conFlaps;
        const parte = (alpha: number): number => (a.aero.cl0 + a.aero.clAlpha * alpha + conFlaps) / clMax;
        expect(u.perdida, a.id).toBe(perdida);
        // Lo que se le pide al ala a 1,3 y a 1,1 veces la velocidad de pérdida.
        expect(parte(u.ambar), a.id).toBeCloseTo(1 / MARGEN_DE_LA_FINAL ** 2, 9);
        expect(parte(u.rojo), a.id).toBeCloseTo(1 / MARGEN_ROJO ** 2, 9);
        // Y en orden: ámbar, rojo, el avisador del avión sin red y la pérdida.
        const aviso = anguloDeAviso(perdida, a.aero, conFlaps);
        expect(u.ambar, a.id).toBeLessThan(u.rojo);
        expect(u.rojo, `${a.id} con flaps ${flaps}`).toBeLessThan(aviso);
        expect(aviso, a.id).toBeLessThan(perdida);
        // El color, justo en los umbrales.
        expect(colorDeLaCuna(u.ambar - 1e-6, u)).toBe("normal");
        expect(colorDeLaCuna(u.ambar, u)).toBe("precaucion");
        expect(colorDeLaCuna(u.rojo - 1e-6, u)).toBe("precaucion");
        expect(colorDeLaCuna(u.rojo, u)).toBe("limite");
        // Empujando no se acerca a ninguna pérdida de la que avise nadie.
        expect(colorDeLaCuna(-perdida, u)).toBe("normal");
      }
  });

  it("sale del ángulo de ataque del modelo, y se dibuja con ese ángulo", () => {
    for (const a of AVIONES) {
      const { m, c } = volando(a, TAGUATO.assists, a.rotationSpeed * 1.5);
      for (let i = 0; i < 60; i++) m.step(DT, { ...c, elevator: 0.3 });
      // La cuña lleva el que publica el estado, el de después del paso; las
      // fuerzas, el del aire con el que se sumaron. Es el mismo paso: no se
      // separan ni una décima de grado.
      const alpha = m.state.alpha;
      expect(alpha, a.id).toBeGreaterThan(0);
      expect(Math.abs(m.fuerzas().alpha - alpha), a.id).toBeLessThan(0.0017);
      // Dibujada con el ángulo de verdad, sin agrandar, hasta donde cabe.
      expect(giroDeLaCuna(alpha), a.id).toBeCloseTo((alpha * 180) / Math.PI, 9);
      expect(giroDeLaCuna(1)).toBe(CUNA_HASTA);
      expect(giroDeLaCuna(-1)).toBe(-CUNA_HASTA);
    }
  });

  it("con el morro arriba y lento, está roja antes de que suene el avisador", () => {
    let sonaron = 0;
    for (const [peldano, assist] of [
      ["Tukã", TUKA.assists],
      ["Taguató", TAGUATO.assists],
      ["Taguató Ruvichá", TAGUATO_RUVICHA.assists],
    ] as const)
      for (const a of AVIONES) {
        const { m, c } = volando(a, assist, a.rotationSpeed * 1.4);
        c.throttle = 0;
        let roja: number | null = null;
        let aviso: number | null = null;
        // Tirando poco a poco y sin gas: el avión se frena y el ala sube de ángulo.
        for (let i = 0; i < 40 / DT && aviso === null; i++) {
          m.step(DT, { ...c, elevator: Math.min(1, (i * DT) / 20) });
          const f = m.fuerzas();
          if (roja === null && colorDeLaCuna(m.state.alpha, umbralesDeLaCuna(a, f.flaps)) === "limite")
            roja = i;
          if (m.state.stallWarning) aviso = i;
        }
        if (aviso === null) continue;
        sonaron++;
        expect(roja, `${a.id} en ${peldano}: roja`).not.toBeNull();
        expect(roja!, `${a.id} en ${peldano}: roja antes del avisador`).toBeLessThan(aviso);
      }
    // Que no sea una prueba vacía: sin red, el avisador suena en toda la flota.
    expect(sonaron).toBeGreaterThanOrEqual(AVIONES.length);
  });
});

describe("las fuerzas", () => {
  it("volando recto y nivelado, la sustentación es el peso", () => {
    for (const a of AVIONES) {
      const { m, c } = volando(a, TAGUATO.assists, a.rotationSpeed * 1.6);
      for (let i = 0; i < 5 / DT; i++) m.step(DT, c);
      expect(Math.abs(m.state.verticalSpeed), `${a.id}: nivelado`).toBeLessThan(1);
      const f = m.fuerzas();
      expect(f.sustentacion / f.peso, a.id).toBeGreaterThan(0.95);
      expect(f.sustentacion / f.peso, a.id).toBeLessThan(1.03);
      // Y dibujadas, la flecha del aire mide lo que la del peso.
      const flechas = flechasDelAvion(f, 10);
      expect(Math.hypot(flechas.sustentacion.y, flechas.sustentacion.z) / flechas.peso, a.id).toBeCloseTo(
        f.sustentacion / f.peso,
        9,
      );
    }
  });

  it("son las del modelo a escala: tirando, crecen lo que crece la carga", () => {
    for (const a of AVIONES) {
      const { m, c } = volando(a, TAGUATO_RUVICHA.assists, a.rotationSpeed * 1.8);
      for (let i = 0; i < 1.5 / DT; i++) m.step(DT, { ...c, elevator: 0.35 });
      const f = m.fuerzas();
      const flechas = flechasDelAvion(f, 7);
      expect(flechas.peso).toBeCloseTo(7, 9);
      // Lo que empujan hacia el techo del avión, en pesos, es el factor de carga del modelo.
      expect((flechas.sustentacion.y + flechas.resistencia.y) / flechas.peso, a.id).toBeCloseTo(
        m.state.loadFactor,
        9,
      );
      expect(m.state.loadFactor, a.id).toBeGreaterThan(1.1);
      expect(f.sustentacion, a.id).toBeGreaterThan(f.peso);
      // El empuje, por el eje y hacia el morro, a la misma escala.
      expect(flechas.empuje.z, a.id).toBeCloseTo((-f.empuje * 7) / f.peso, 9);
      // Y la resistencia, a favor del aire: hacia la cola e inclinada el ángulo de ataque.
      expect(Math.atan2(flechas.resistencia.y, flechas.resistencia.z), a.id).toBeCloseTo(f.alpha, 9);
    }
  });

  it("en un viraje nivelado la sustentación crece: el peso entre el coseno del alabeo", () => {
    const objetivo = (30 * Math.PI) / 180;
    for (const a of AVIONES) {
      const { m, c } = volando(a, TAGUATO.assists, a.rotationSpeed * 1.8);
      // Quien vuela: alabea hasta treinta grados y tira lo que haga falta para no bajar.
      let tiron = 0;
      for (let t = 0; t < 20; t += DT) {
        const s = m.state;
        const fi = bankAngleOf(s.orientation);
        const aileron = Math.max(-1, Math.min(1, 2 * (objetivo - fi) - 0.8 * s.rollRate));
        tiron += DT * 0.04 * -s.verticalSpeed;
        const elevator = Math.max(-1, Math.min(1, tiron - 0.03 * s.verticalSpeed));
        m.step(DT, { ...c, aileron, elevator });
      }
      const s = m.state;
      const fi = bankAngleOf(s.orientation);
      expect(Math.abs(fi - objetivo), `${a.id}: alabeo`).toBeLessThan(0.05);
      expect(Math.abs(s.verticalSpeed), `${a.id}: nivelado`).toBeLessThan(1);
      const f = m.fuerzas();
      const pesos = f.sustentacion / f.peso;
      expect(pesos, a.id).toBeGreaterThan(1 / Math.cos(fi) - 0.06);
      expect(pesos, a.id).toBeLessThan(1 / Math.cos(fi) + 0.04);
      const flechas = flechasDelAvion(f, 10);
      expect(Math.hypot(flechas.sustentacion.y, flechas.sustentacion.z) / flechas.peso, a.id).toBeCloseTo(pesos, 9);
    }
  });

  it("las da solo el modelo que las calcula", () => {
    const sencillo: FlightModel = new ArcadeFlightModel({ aircraft: AVIONES[0]!, ground: () => 0 });
    expect(sencillo.fuerzas).toBeUndefined();
  });

  it("dos en los peldaños de abajo y cuatro en los de arriba", () => {
    expect(fuerzasALaVista("dibujo")).toBe(2);
    expect(fuerzasALaVista("palabra")).toBe(2);
    expect(fuerzasALaVista("cifra")).toBe(4);
    expect(fuerzasALaVista("cabina")).toBe(4);
  });
});

describe("los pares de cabeceo", () => {
  it("el par dibujado es el que mueve el morro en el modelo", () => {
    for (const a of AVIONES) {
      const { m, c } = volando(a, TAGUATO_RUVICHA.assists, a.rotationSpeed * 1.6);
      // Un paso de integración, uno solo: lo que cambia el giro del morro es el par entre la inercia.
      const antes = m.state.pitchRate;
      const h = 1 / 240;
      m.step(h, { ...c, elevator: 0.2 });
      const f = m.fuerzas();
      const yy = m.inerciasAhora().yy;
      // Recién colocado no gira de lado ni de alabeo: el término cruzado de Euler es cero.
      expect(m.state.pitchRate - antes, a.id).toBeCloseTo((h * f.cabeceo) / yy, 9);
      expect(f.cabeceo, `${a.id}: tirando, morro arriba`).toBeGreaterThan(0);
    }
  });

  it("el del timón es el término del timón: lo que cambia el par al moverlo", () => {
    for (const a of AVIONES) {
      const uno = volando(a, TAGUATO_RUVICHA.assists, a.rotationSpeed * 1.6);
      const otro = volando(a, TAGUATO_RUVICHA.assists, a.rotationSpeed * 1.6);
      uno.m.step(1 / 240, { ...uno.c, elevator: 0 });
      otro.m.step(1 / 240, { ...otro.c, elevator: 0.25 });
      const f1 = uno.m.fuerzas();
      const f2 = otro.m.fuerzas();
      // El mismo avión en el mismo aire: lo único que cambia del par es lo del timón.
      expect(f2.cabeceo - f1.cabeceo, a.id).toBeCloseTo(f2.cabeceoDelTimon - f1.cabeceoDelTimon, 6);
      expect(f2.cabeceoDelTimon - f1.cabeceoDelTimon, a.id).toBeGreaterThan(0);
    }
  });

  it("compensado y nivelado, los dos arcos se anulan; tirando, puede el del timón", () => {
    for (const a of AVIONES) {
      const { m, c } = volando(a, TAGUATO_RUVICHA.assists, a.rotationSpeed * 1.6);
      for (let i = 0; i < 5 / DT; i++) m.step(DT, c);
      const quieto = arcosDelCabeceo(m.fuerzas(), 3, a.chord);
      // Cada uno se ve (el timón sostiene algo) y juntos casi no suman nada.
      expect(Math.abs(quieto.timon), a.id).toBeGreaterThan(2);
      expect(Math.abs(quieto.timon + quieto.resto), a.id).toBeLessThan(Math.abs(quieto.timon) * 0.1);
      expect(Math.sign(quieto.timon), a.id).toBe(-Math.sign(quieto.resto));
      m.step(1 / 240, { ...c, elevator: 0.5 });
      const f = m.fuerzas();
      const tirando = arcosDelCabeceo(f, 3, a.chord);
      expect(tirando.timon + tirando.resto, a.id).toBeGreaterThan(0);
      // A escala del peso a un cuarto de cuerda: una vuelta entera, ese par; con su tope.
      const esperado = Math.min(ARCO_HASTA, (360 * f.cabeceoDelTimon) / (f.peso * a.chord * VUELTA_EN_CUERDAS));
      expect(tirando.timon, a.id).toBeCloseTo(Math.max(-ARCO_HASTA, esperado), 9);
      expect(tirando.radio).toBe(3);
    }
  });

  it("solo en el peldaño de cabina", () => {
    expect(PELDANOS.filter(momentosALaVista)).toEqual(["cabina"]);
  });
});

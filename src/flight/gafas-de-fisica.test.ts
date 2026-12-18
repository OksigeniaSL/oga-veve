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

import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { AIRCRAFT, masaDe } from "./aircraft";
import { airDensity } from "./atmosphere";
import { alivioDeLaInducida, anguloInducido } from "./efecto-suelo";
import {
  circulacionDeLaEstela,
  giroDelTorbellino,
  nucleoDelTorbellino,
  separacionDeTorbellinos,
} from "./estela";
import { ArcadeFlightModel } from "./arcade";
import { anguloDeAviso } from "./avisos-de-actitud";
import {
  aireQueBajaALaVista,
  fuerzasALaVista,
  momentosALaVista,
  PELDANOS,
  torbellinosALaVista,
} from "./escalera";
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
  aireQueBajaDelPaso,
  NUCLEO_DIBUJADO,
  torbellinosDelAvion,
  umbralesDeLaCuna,
  VUELTA_EN_CUERDAS,
} from "./gafas-de-fisica";
import { AireDeLasGafas, CADA } from "../world/aire-de-las-gafas";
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

/*
 * ── El aire (#40, tercera parte) ──
 *
 * Los torbellinos que se dibujan son la estela del modelo con este avión, y
 * las líneas que bajan llevan el ángulo inducido del paso. Se mira la cuenta
 * y se mira además lo que le llega al sombreador, que es lo que se ve.
 */
describe("los torbellinos de punta", () => {
  const G = 9.80665;

  it("su fuerza es la circulación de la estela del modelo, con la masa del paso, la velocidad y el ala", () => {
    for (const a of AVIONES) {
      const v = a.rotationSpeed * 1.6;
      const { m, c } = volando(a, TAGUATO.assists, v);
      for (let i = 0; i < 2 / DT; i++) m.step(DT, c);
      const f = m.fuerzas();
      const s = m.state;
      const t = torbellinosDelAvion(f.peso / G, s.airspeed, a.wingSpan, s.heightAboveGround);
      expect(t, a.id).not.toBeNull();
      // La de la estela, y escrita a mano: Γ0 = m·g / (ρ·V·b0), con ρ la de abajo y b0 = π/4·b.
      expect(t!.gamma, a.id).toBe(circulacionDeLaEstela(masaDe(a), s.airspeed, a.wingSpan));
      expect(t!.gamma, a.id).toBeCloseTo((masaDe(a) * G) / (1.225 * s.airspeed * ((Math.PI / 4) * a.wingSpan)), 9);
      expect(t!.separacion, a.id).toBe(separacionDeTorbellinos(a.wingSpan));
      // El giro, el de Lamb-Oseen en el borde del núcleo; lo enrollado, ese giro entre la velocidad.
      const rc = nucleoDelTorbellino(a.wingSpan);
      expect(t!.giro, a.id).toBeCloseTo(giroDelTorbellino(t!.gamma, rc, rc) / rc, 9);
      expect(t!.enrollado, a.id).toBeCloseTo(t!.giro / s.airspeed, 12);
      // Y bajan lo que baja el par: w0 = Γ0/(2π·b0), por metro de estela.
      expect(t!.bajada, a.id).toBeCloseTo(t!.gamma / (2 * Math.PI * t!.separacion) / s.airspeed, 12);
    }
  });

  it("es más fuerte lento y pesado", () => {
    for (const a of AVIONES) {
      const b = a.wingSpan;
      const rapido = torbellinosDelAvion(masaDe(a), a.rotationSpeed * 2, b, 300)!;
      const lento = torbellinosDelAvion(masaDe(a), a.rotationSpeed * 1.2, b, 300)!;
      const pesado = torbellinosDelAvion(masaDe(a) * 1.3, a.rotationSpeed * 2, b, 300)!;
      expect(lento.gamma / rapido.gamma, a.id).toBeCloseTo(2 / 1.2, 9);
      expect(pesado.gamma / rapido.gamma, a.id).toBeCloseTo(1.3, 9);
      // Despacio se enrolla más por metro por dos lados: gira más y se va más despacio.
      expect(lento.enrollado / rapido.enrollado, a.id).toBeCloseTo((2 / 1.2) ** 2, 9);
      expect(pesado.giro, a.id).toBeGreaterThan(rapido.giro);
    }
  });

  it("en el suelo o casi parado no hay: la misma raya que la estela de los demás", () => {
    const a = AVIONES[0]!;
    expect(torbellinosDelAvion(masaDe(a), 40, a.wingSpan, 4.9)).toBeNull();
    expect(torbellinosDelAvion(masaDe(a), 15, a.wingSpan, 300)).toBeNull();
    expect(torbellinosDelAvion(masaDe(a), 40, a.wingSpan, 5)).not.toBeNull();
  });

  it("lo que dibuja el sombreador es eso: la separación de la cuenta, el núcleo y lo enrollado", () => {
    const a = AVIONES.find((x) => x.id === "jaz-90") ?? AVIONES[0]!;
    const t = torbellinosDelAvion(masaDe(a), 70, a.wingSpan, 300)!;
    const aire = new AireDeLasGafas();
    aire.poner(new Vector3(), new Quaternion(), a, 0.05, 70, 12.3, null, t);
    const u = aire.delTorbellino;
    expect(u.uSeparada!.value * 2).toBe(separacionDeTorbellinos(a.wingSpan));
    expect(u.uPunta!.value * 2).toBe(a.wingSpan);
    expect(u.uEnrollado!.value).toBe(t.enrollado);
    expect(u.uBajada!.value).toBe(t.bajada);
    expect(u.uRadio!.value).toBe(nucleoDelTorbellino(a.wingSpan) * NUCLEO_DIBUJADO);
    // El aire se va hacia atrás a la velocidad del avión: una rayita cada `CADA` segundos.
    expect(u.uTramo!.value).toBeCloseTo(70 * CADA, 12);
    // Sin estela, sin torbellinos.
    aire.poner(new Vector3(), new Quaternion(), a, 0.05, 70, 12.3, null, null);
    expect(aire.grupo.visible).toBe(false);
    aire.dispose();
  });

  it("desde el peldaño de las cifras, con la resistencia", () => {
    expect(PELDANOS.filter(torbellinosALaVista)).toEqual(PELDANOS.filter((p) => fuerzasALaVista(p) === 4));
    expect(PELDANOS.filter(torbellinosALaVista)).toEqual(["cifra", "cabina"]);
  });
});

describe("el aire que baja detrás del ala", () => {
  it("baja con el ángulo inducido del paso: el C_L que sostiene, entre π por el alargamiento", () => {
    for (const a of AVIONES) {
      const { m, c } = volando(a, TAGUATO.assists, a.rotationSpeed * 1.6);
      for (let i = 0; i < 2 / DT; i++) m.step(DT, c);
      const f = m.fuerzas();
      const s = m.state;
      // A mil metros no hay suelo que lo frene: el C_L es la sustentación entre la presión y el ala.
      const q = 0.5 * airDensity(s.position.y, m.aireDelDia()) * s.airspeed * s.airspeed;
      const cl = f.sustentacion / (q * a.wingArea);
      const alargamiento = (a.wingSpan * a.wingSpan) / a.wingArea;
      expect(f.aireQueBaja, a.id).toBeCloseTo(cl / (Math.PI * alargamiento), 6);
      expect(f.aireQueBaja, a.id).toBeCloseTo(anguloInducido(cl, alargamiento), 6);
      expect(f.aireQueBaja, a.id).toBeGreaterThan(0);
    }
  });

  it("despacio baja más que deprisa, y con el suelo cerca, menos", () => {
    for (const a of AVIONES) {
      const deprisa = volando(a, TAGUATO.assists, a.rotationSpeed * 2);
      const despacio = volando(a, TAGUATO.assists, a.rotationSpeed * 1.25);
      for (let i = 0; i < 2 / DT; i++) {
        deprisa.m.step(DT, deprisa.c);
        despacio.m.step(DT, despacio.c);
      }
      expect(despacio.m.fuerzas().aireQueBaja, a.id).toBeGreaterThan(deprisa.m.fuerzas().aireQueBaja * 1.5);
      /*
       * Con el ala a un cuarto de envergadura de un suelo llano, un solo paso:
       * el aire baja lo que daría su C_L, por lo que le deja el suelo, 1 − σ.
       */
      const v = a.rotationSpeed * 1.25;
      const cerca = new CoefficientFlightModel({ aircraft: a, ground: () => 0, assist: TAGUATO.assists });
      const alto = a.wingSpan / 4 - a.alturaDelAla;
      cerca.reset({ position: new Vector3(0, alto, 0), heading: 0, airspeed: v, equilibrado: true });
      cerca.step(1 / 240, despacio.c);
      const f = cerca.fuerzas();
      const q = 0.5 * airDensity(alto, cerca.aireDelDia()) * cerca.state.airspeed ** 2;
      const alargamiento = (a.wingSpan * a.wingSpan) / a.wingArea;
      const sigma = alivioDeLaInducida(a.wingSpan / 4, a.wingSpan);
      expect(sigma, a.id).toBeGreaterThan(0.2);
      expect(f.aireQueBaja, a.id).toBeCloseTo(
        anguloInducido(f.sustentacion / (q * a.wingArea), alargamiento) * (1 - sigma),
        3,
      );
    }
  });

  it("lo que dibuja el sombreador es ese ángulo, sin agrandarlo", () => {
    const a = AVIONES[0]!;
    const { m, c } = volando(a, TAGUATO.assists, a.rotationSpeed * 1.3);
    for (let i = 0; i < 2 / DT; i++) m.step(DT, c);
    const f = m.fuerzas();
    const aire = new AireDeLasGafas();
    aire.poner(new Vector3(), new Quaternion(), a, m.state.alpha, m.state.airspeed, 3, f.aireQueBaja, null);
    expect(Math.atan(aire.deLaLinea.uCaida!.value)).toBeCloseTo(f.aireQueBaja, 12);
    expect(aire.grupo.visible).toBe(true);
    aire.dispose();
  });

  it("sin aire que pase por el ala no hay líneas, aunque el coeficiente valga algo", () => {
    const a = AVIONES[0]!;
    const { m, c } = volando(a, TAGUATO.assists, a.rotationSpeed * 1.3);
    m.step(DT, c);
    const f = m.fuerzas();
    expect(aireQueBajaDelPaso(f, m.state.airspeed)).toBe(f.aireQueBaja);
    expect(aireQueBajaDelPaso({ ...f, aireQueBaja: 0.01 }, 0)).toBeNull();
    expect(aireQueBajaDelPaso({ ...f, aireQueBaja: 0.01 }, 0.4)).toBeNull();
    // Parado con viento sí: el aire pasa y el ala lo tuerce.
    expect(aireQueBajaDelPaso({ ...f, aireQueBaja: 0.01 }, 10)).toBe(0.01);
  });

  it("en todos los peldaños: es la otra mitad de la flecha de la sustentación", () => {
    expect(PELDANOS.filter(aireQueBajaALaVista)).toEqual(PELDANOS);
  });
});

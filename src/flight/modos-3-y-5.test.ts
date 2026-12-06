/**
 * **Los modos 3 y 5 del avisador de terreno**, en cada avión que los lleva,
 * con lo que los dispara en el documento de su caja, y en ningún otro sitio.
 *
 * El 3, *don't sink*: la pérdida de altura después de despegar que avisa a
 * cada altura —5,4 + 0,092 × altura, en pies— entre los límites de su caja. El
 * 5, *glideslope*: 1,3 puntos por debajo de la senda del ILS bajo 1.000 ft,
 * suave, y 2 puntos bajo 300 ft, fuerte y cada tres segundos. Y callados en el
 * avión sin avisador o sin fuente, por encima de su altura, sin ILS, en el
 * suelo, subiendo y en configuración de aterrizar. Las fuentes, en cada ficha
 * y en el ADR 0027, enmienda H175.
 */

import { describe, expect, it } from "vitest";
import { AIRCRAFT, aircraftById, type AircraftConfig } from "./aircraft";
import {
  enElFuerte,
  enElSuave,
  ModosTresYCinco,
  MODO_3_DEL_MK_V,
  MODO_3_DEL_MK_VI,
  perdidaQueAvisa,
  REPITE_EL_FUERTE,
  type CantoDeLosModos,
  type Lectura,
  type ModosDelAvisador,
} from "./modos-3-y-5";
import { claveDeCabina, esDeUnaCaja, ESPERAN_SU_TOMA, loDiceElAvion } from "../audio/cabina";
import { canalesDe, cantaLaCabina, laInstructoraLoExplica, PELDANOS } from "./escalera";
import { prioridadDe } from "../audio/maquina";
import manifiesto from "../../data/voces/cabina/manifiesto.json";

const PIE = 0.3048;
const DT = 0.1;

/** Lo que mira la caja, con todo en su sitio para un despegue: tren arriba, flaps de despegar. */
function lectura(l: Partial<Lectura> & { readonly pies: number }): Lectura {
  return {
    enTierra: false,
    radioAltura: l.pies * PIE,
    altitud: l.pies * PIE,
    vertical: 0,
    indicadaKt: 160,
    trenAbajo: false,
    flapsDeAterrizar: false,
    puntosBajoLaSenda: null,
    puntosDelLocalizador: null,
    dt: DT,
    reloj: 0,
    ...l,
  };
}

/**
 * **Un despegue**: del suelo hasta `cima` pies subiendo a dos mil por minuto, y
 * luego bajando a `bajando` pies por minuto hasta `hasta` pies. Devuelve los
 * cantos con la altura a la que sonaron.
 */
function despegarYBajar(
  modos: ModosDelAvisador,
  cima: number,
  bajando: number,
  hasta: number,
  extra: Partial<Lectura> = {},
): { canto: CantoDeLosModos; pies: number; perdida: number }[] {
  const caja = new ModosTresYCinco(modos);
  const oidos: { canto: CantoDeLosModos; pies: number; perdida: number }[] = [];
  let reloj = 0;
  caja.paso(lectura({ pies: 0, enTierra: true, reloj }));
  let pies = 0;
  while (pies < cima) {
    pies = Math.min(cima, pies + (2000 / 60) * DT);
    reloj += DT;
    const c = caja.paso(lectura({ pies, vertical: (2000 / 60) * PIE, reloj, ...extra }));
    if (c) oidos.push({ canto: c, pies, perdida: 0 });
  }
  while (pies > hasta) {
    pies -= (bajando / 60) * DT;
    reloj += DT;
    const c = caja.paso(lectura({ pies, vertical: -(bajando / 60) * PIE, reloj, ...extra }));
    if (c) oidos.push({ canto: c, pies, perdida: cima - pies });
  }
  return oidos;
}

const CON_LOS_DOS = AIRCRAFT.filter((a) => a.modosDelAvisador?.modo3);
const CON_EL_CINCO = AIRCRAFT.filter((a) => a.modosDelAvisador?.modo5);

describe("qué avión lleva cada modo", () => {
  it("el Twin Otter, el E170 y el 747 llevan los dos; el 1900D y el 787, ninguno, con su porqué en la ficha", () => {
    expect(aircraftById("jaz-50").modosDelAvisador).toEqual({ modo3: MODO_3_DEL_MK_VI, modo5: true });
    expect(aircraftById("jaz-90").modosDelAvisador).toEqual({ modo3: MODO_3_DEL_MK_V, modo5: true });
    expect(aircraftById("jaz-120").modosDelAvisador).toEqual({ modo3: MODO_3_DEL_MK_V, modo5: true });
    expect(aircraftById("jaz-60").modosDelAvisador).toEqual({ modo3: null, modo5: false });
    expect(aircraftById("jaz-110").modosDelAvisador).toEqual({ modo3: null, modo5: false });
  });

  it("solo los lleva quien tiene avisador de terreno", () => {
    for (const a of AIRCRAFT) {
      const m = a.modosDelAvisador;
      if (m && (m.modo3 || m.modo5)) expect(a.avisosHablados, a.id).toBe(true);
    }
  });

  it("los cantos son de una caja, y los dice solo el avión cuya caja los lleva", () => {
    const dontSink = claveDeCabina("don't sink");
    const suave = claveDeCabina("glideslope");
    const fuerte = claveDeCabina("glideslope, glideslope");
    expect([dontSink, suave, fuerte]).toEqual(["cabina.dontSink", "cabina.glideslope", "cabina.glideslopeGlideslope"]);
    for (const c of [dontSink!, suave!, fuerte!]) expect(esDeUnaCaja(c), c).toBe(true);
    for (const a of AIRCRAFT) {
      expect(loDiceElAvion(dontSink!, a), a.id).toBe(!!a.modosDelAvisador?.modo3);
      expect(loDiceElAvion(suave!, a), a.id).toBe(a.modosDelAvisador?.modo5 === true);
      expect(loDiceElAvion(fuerte!, a), a.id).toBe(a.modosDelAvisador?.modo5 === true);
    }
    expect(loDiceElAvion(dontSink!, aircraftById("jaz-20"))).toBe(false);
  });

  it("suenan con su voz de máquina en los cuatro peldaños, y la instructora explica detrás en los tres de abajo", () => {
    for (const p of PELDANOS) {
      expect(cantaLaCabina(p, "maquina")).toBe(true);
      expect(laInstructoraLoExplica(p)).toBe(!canalesDe(p).cabina);
    }
  });

  it("están grabados, y mandan en su orden de la caja: detrás del sink rate y delante del alabeo", () => {
    // Grabados al juntar la H175: ya no esperan su toma, y el pack los lleva.
    const recetas = Object.keys((manifiesto as { recetas: Record<string, unknown> }).recetas);
    for (const c of ["cabina.dontSink", "cabina.glideslope", "cabina.glideslopeGlideslope"]) {
      expect(ESPERAN_SU_TOMA.has(c), c).toBe(false);
      expect(recetas, c).toContain(c);
    }
    expect(prioridadDe("cabina.sinkRate")).toBeGreaterThan(prioridadDe("cabina.dontSink"));
    expect(prioridadDe("cabina.dontSink")).toBeGreaterThan(prioridadDe("cabina.glideslopeGlideslope"));
    expect(prioridadDe("cabina.glideslopeGlideslope")).toBeGreaterThan(prioridadDe("cabina.glideslope"));
    expect(prioridadDe("cabina.glideslope")).toBeGreaterThan(prioridadDe("cabina.bankAngle"));
  });
});

describe("el modo 3, don't sink", () => {
  it("la recta de la gráfica: unos cinco pies abajo y 143 a 1.500 ft", () => {
    expect(perdidaQueAvisa(MODO_3_DEL_MK_V, 0)).toBeCloseTo(5.4, 5);
    expect(perdidaQueAvisa(MODO_3_DEL_MK_V, 1500)).toBeCloseTo(143.4, 1);
    // El MK VI suma cinco por encima de setecientos.
    expect(perdidaQueAvisa(MODO_3_DEL_MK_VI, 800) - perdidaQueAvisa(MODO_3_DEL_MK_V, 800)).toBeCloseTo(5, 5);
  });

  for (const a of CON_LOS_DOS) {
    it(`${a.id}: suena al perder lo que su caja pide a esa altura, no antes`, () => {
      const m = a.modosDelAvisador!;
      const oidos = despegarYBajar(m, 600, 600, 100);
      const primero = oidos.find((o) => o.canto === "don't sink");
      expect(primero, a.id).toBeDefined();
      // La pérdida al sonar es la de su recta a esa altura, con un paso de margen.
      const pide = perdidaQueAvisa(m.modo3!, primero!.pies);
      expect(primero!.perdida).toBeGreaterThan(pide);
      expect(primero!.perdida).toBeLessThan(pide + (600 / 60) * DT + 1);
      // Y solo «don't sink»: el modo 5 no tiene senda que mirar.
      expect(oidos.every((o) => o.canto === "don't sink")).toBe(true);
    });
  }

  it("se repite solo si la pérdida sigue creciendo, un 20 % de la altura cada vez", () => {
    // A 650 ft y 160 kt la caja sigue en su fase de despegue: su suelo no pasa de 500 ft.
    const oidos = despegarYBajar({ modo3: MODO_3_DEL_MK_V, modo5: false }, 650, 1000, 200);
    expect(oidos.length).toBeGreaterThanOrEqual(2);
    expect(oidos.length).toBeLessThan(8);
  });

  it("no suena por encima de su techo, ni con la caja fuera de su fase de despegue", () => {
    // Una caja que no mira por encima de 400 ft: bajando de 600 calla hasta pasar por debajo.
    const bajito = {
      ...MODO_3_DEL_MK_V,
      hastaPies: 400,
      techoDelDespegue: { lentoKt: 190, lentoPies: 5000, rapidoKt: 250, rapidoPies: 5000 },
    };
    expect(despegarYBajar({ modo3: bajito, modo5: false }, 600, 600, 420)).toEqual([]);
    const debajo = despegarYBajar({ modo3: bajito, modo5: false }, 600, 600, 300);
    expect(debajo[0]?.pies).toBeLessThan(400);
    // Y pasado el techo del 4A, la caja ya no está despegando.
    const caja = new ModosTresYCinco({ modo3: MODO_3_DEL_MK_V, modo5: false });
    caja.paso(lectura({ pies: 0, enTierra: true }));
    for (let t = 0; t < 120; t += DT) caja.paso(lectura({ pies: 1200, vertical: 0 }));
    expect(caja.enLaFaseDeDespegue).toBe(false);
  });

  it("no suena en el suelo, subiendo, ni con el tren y los flaps de aterrizar", () => {
    const caja = new ModosTresYCinco({ modo3: MODO_3_DEL_MK_V, modo5: false });
    caja.paso(lectura({ pies: 0, enTierra: true }));
    for (let t = 0; t < 30; t += DT) expect(caja.paso(lectura({ pies: 0, enTierra: true, vertical: -5 }))).toBeNull();
    expect(despegarYBajar({ modo3: MODO_3_DEL_MK_V, modo5: false }, 600, 600, 100, { trenAbajo: true, flapsDeAterrizar: true })).toEqual([]);
    // Subiendo todo el rato, nada.
    const sube = new ModosTresYCinco({ modo3: MODO_3_DEL_MK_V, modo5: false });
    sube.paso(lectura({ pies: 0, enTierra: true }));
    for (let p = 0; p < 1000; p += 3) expect(sube.paso(lectura({ pies: p, vertical: 5 }))).toBeNull();
  });

  it("el avión puesto en el aire, en la final, no acaba de despegar", () => {
    const caja = new ModosTresYCinco({ modo3: MODO_3_DEL_MK_V, modo5: false });
    let pies = 1000;
    while (pies > 300) {
      pies -= (800 / 60) * DT;
      expect(caja.paso(lectura({ pies, vertical: -(800 / 60) * PIE }))).toBeNull();
    }
  });

  it("vuelve a mirar en una frustrada desde abajo de 245 ft", () => {
    const caja = new ModosTresYCinco({ modo3: MODO_3_DEL_MK_V, modo5: false });
    // Llega en el aire, en configuración de aterrizar, y baja a 150 ft.
    let pies = 600;
    const aterrizar = { trenAbajo: true, flapsDeAterrizar: true };
    while (pies > 150) {
      pies -= 1;
      caja.paso(lectura({ pies, vertical: -3, ...aterrizar }));
    }
    expect(caja.enLaFaseDeDespegue).toBe(true);
    // Se va al aire, recoge flaps, y vuelve a bajar.
    while (pies < 400) {
      pies += 2;
      caja.paso(lectura({ pies, vertical: 8, trenAbajo: true }));
    }
    const oidos: CantoDeLosModos[] = [];
    while (pies > 200) {
      pies -= 1;
      const c = caja.paso(lectura({ pies, vertical: -3, trenAbajo: true }));
      if (c) oidos.push(c);
    }
    expect(oidos[0]).toBe("don't sink");
  });
});

describe("el modo 5, glideslope", () => {
  it("los bordes de la caja: 1,3 puntos bajo 1.000 ft, 2 puntos bajo 300, y más puntos bajo 150", () => {
    expect(enElSuave(900, 1.4, -700)).toBe(true);
    expect(enElSuave(900, 1.2, -700)).toBe(false);
    expect(enElSuave(1100, 2, -700)).toBe(false);
    // Bajando poco, el techo baja a 500 ft.
    expect(enElSuave(700, 1.5, 0)).toBe(false);
    expect(enElSuave(450, 1.5, 0)).toBe(true);
    // Abajo hace falta más: a 100 ft, 2 puntos (243 − 71,43 × 2 = 100).
    expect(enElSuave(100, 1.9, -700)).toBe(false);
    expect(enElSuave(100, 2.1, -700)).toBe(true);
    expect(enElSuave(25, 4, -700)).toBe(false);
    expect(enElFuerte(250, 2.1)).toBe(true);
    expect(enElFuerte(350, 3)).toBe(false);
    expect(enElFuerte(250, 1.9)).toBe(false);
  });

  /** Una final con ILS, de 1.500 ft al suelo, con `puntos(pies)` por debajo de la senda. */
  function final(
    modos: ModosDelAvisador,
    puntos: (pies: number) => number | null,
    extra: Partial<Lectura> = {},
  ): { canto: CantoDeLosModos; pies: number; reloj: number }[] {
    const caja = new ModosTresYCinco(modos);
    const oidos: { canto: CantoDeLosModos; pies: number; reloj: number }[] = [];
    let pies = 1500;
    let reloj = 0;
    while (pies > 40) {
      pies -= (750 / 60) * DT;
      reloj += DT;
      const c = caja.paso(
        lectura({
          pies,
          vertical: -(750 / 60) * PIE,
          trenAbajo: true,
          flapsDeAterrizar: true,
          puntosBajoLaSenda: puntos(pies),
          puntosDelLocalizador: 0.2,
          reloj,
          ...extra,
        }),
      );
      if (c) oidos.push({ canto: c, pies, reloj });
    }
    return oidos;
  }

  for (const a of CON_EL_CINCO) {
    it(`${a.id}: suave al pasar de 1,3 puntos por debajo de 1.000 ft, y fuerte cada tres segundos al pasar de 2 bajo 300`, () => {
      const oidos = final(a.modosDelAvisador!, (pies) => (pies > 1100 ? 0 : pies > 600 ? 1.5 : 2.5));
      const suave = oidos.find((o) => o.canto === "glideslope");
      expect(suave?.pies, a.id).toBeLessThan(1000);
      expect(suave!.pies).toBeGreaterThan(950);
      const fuertes = oidos.filter((o) => o.canto === "glideslope, glideslope");
      expect(fuertes.length).toBeGreaterThanOrEqual(2);
      expect(fuertes[0]!.pies).toBeLessThan(300);
      for (let i = 1; i < fuertes.length; i++)
        expect(fuertes[i]!.reloj - fuertes[i - 1]!.reloj).toBeGreaterThanOrEqual(REPITE_EL_FUERTE - DT / 2);
    });
  }

  it("en la senda no dice nada, ni un punto por debajo", () => {
    expect(final({ modo3: MODO_3_DEL_MK_V, modo5: true }, () => 1)).toEqual([]);
  });

  it("sin ILS no hay modo 5: ni con el avión muy bajo", () => {
    expect(final({ modo3: MODO_3_DEL_MK_V, modo5: true }, () => null)).toEqual([]);
  });

  it("ni con el tren arriba, ni con el localizador lejos por encima de 500 ft, ni en el avión que no lo lleva", () => {
    expect(final({ modo3: null, modo5: true }, () => 2.5, { trenAbajo: false })).toEqual([]);
    const lejos = final({ modo3: null, modo5: true }, () => 2.5, { puntosDelLocalizador: 2.5 });
    expect(lejos.every((o) => o.pies < 500)).toBe(true);
    expect(final({ modo3: MODO_3_DEL_MK_V, modo5: false }, () => 2.5)).toEqual([]);
  });

  it("ni en el suelo", () => {
    const caja = new ModosTresYCinco({ modo3: null, modo5: true });
    for (let t = 0; t < 10; t += DT)
      expect(caja.paso(lectura({ pies: 0, enTierra: true, trenAbajo: true, puntosBajoLaSenda: 3 }))).toBeNull();
  });

  it("una aguja que tiembla en el borde no lo pone a cada momento", () => {
    const oidos = final({ modo3: null, modo5: true }, (pies) => 1.3 + 0.05 * Math.sin(pies));
    expect(oidos.filter((o) => o.canto === "glideslope").length).toBeLessThanOrEqual(1);
  });
});

describe("las fichas que no lo llevan", () => {
  it("ninguno suena en el avión sin avisador de terreno", () => {
    const sin = AIRCRAFT.filter((a: AircraftConfig) => !a.avisosHablados);
    expect(sin.length).toBeGreaterThan(0);
    for (const a of sin) expect(a.modosDelAvisador, a.id).toBeUndefined();
  });
});

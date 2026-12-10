/**
 * **El modo 7 del avisador, la cortante de viento**: el factor F de Bowles con
 * su media de un kilómetro, el umbral de la FAA, las alturas de la caja del
 * E170, quién lo lleva, de qué caja es su canto y el motivo de irse al aire que
 * no espera a los mínimos. Ver `modo-7.ts`, `microrrafaga.ts` y el ADR 0027,
 * enmienda H244.
 */
import { describe, expect, it } from "vitest";
import { AIRCRAFT, aircraftById } from "./aircraft";
import {
  factorF,
  HASTA_PIES,
  ModoSiete,
  SE_QUITA_POR_DEBAJO,
  TRAMO,
  UMBRAL_DEL_AVISO,
  vientoDeCola,
  type LecturaDelModo7,
} from "./modo-7";
import { DE_LA_PRACTICA, vientoDeLaMicrorrafaga, type Microrrafaga } from "./microrrafaga";
import { ALTURA_DE_DECISION, porQueNoSeSigue, type Aproximacion } from "./minimos";
import { claveDeCabina, DEL_MODO_7, esDeUnaCaja, ESPERAN_SU_TOMA, loDiceElAvion } from "../audio/cabina";
import { prioridadDe } from "../audio/maquina";
import manifiesto from "../../data/voces/cabina/manifiesto.json";

const PIE = 0.3048;
const DT = 1 / 60;
const V = 70;

/** Una lectura con el aire quieto, a 500 ft. */
const quieto = (extra: Partial<LecturaDelModo7> = {}): LecturaDelModo7 => ({
  enTierra: false,
  radioAltura: 500 * PIE,
  vientoDeCola: 0,
  subeElAire: 0,
  velocidad: V,
  respectoAlSuelo: V,
  dt: DT,
  ...extra,
});

/**
 * **Una final de tres grados que cruza la microrrafaga de la práctica**, con su
 * centro a `centro` m del umbral: lo que canta la caja, con la distancia y la
 * altura, y el F medio más alto. `quita` resta lo que la caja no mira.
 */
function cruzar(centro: number, opciones: { quitaLaDescendente?: boolean } = {}) {
  const m: Microrrafaga = { ...DE_LA_PRACTICA, x: 0, z: 0, suelo: 0 };
  const caja = new ModoSiete();
  const oidos: { lejos: number; pies: number }[] = [];
  let peor = -Infinity;
  // El avión va por el eje x hacia +x; el umbral está en x = centro.
  for (let x = centro - 12000; x < centro - 300; ) {
    const h = (centro - x) * Math.tan((3 * Math.PI) / 180) + 15;
    const w = vientoDeLaMicrorrafaga(m, x, h, 0);
    const suelo = V + w.x;
    const canto = caja.paso(
      quieto({
        radioAltura: h,
        vientoDeCola: vientoDeCola(w.x, w.z, suelo, 0),
        subeElAire: opciones.quitaLaDescendente ? 0 : w.y,
        respectoAlSuelo: suelo,
      }),
    );
    if (canto) oidos.push({ lejos: centro - x, pies: h / PIE });
    if (caja.media !== null) peor = Math.max(peor, caja.media);
    x += suelo * DT;
  }
  return { oidos, peor };
}

describe("el factor F (Proctor, Hinton y Bowles, NASA, 2000)", () => {
  it("es lo que el aire quita de pendiente: el viento de cola que crece y la descendente", () => {
    expect(factorF(0.98, 0, 70)).toBeCloseTo(0.1, 2);
    expect(factorF(0, -7, 70)).toBeCloseTo(0.1, 6);
    expect(factorF(-0.98, 7, 70)).toBeCloseTo(-0.2, 2);
  });

  it("el viento de cola es la parte del viento que va hacia donde va el avión", () => {
    expect(vientoDeCola(10, 0, 70, 0)).toBeCloseTo(10, 9);
    expect(vientoDeCola(-10, 0, 70, 0)).toBeCloseTo(-10, 9);
    expect(vientoDeCola(0, 10, 70, 0)).toBeCloseTo(0, 9);
  });
});

describe("cuándo avisa la caja", () => {
  it("con el aire quieto o un viento que no cambia, nunca", () => {
    const caja = new ModoSiete();
    for (let i = 0; i < 60 * 120; i++) expect(caja.paso(quieto({ vientoDeCola: -8 }))).toBeNull();
    expect(caja.media).toBeCloseTo(0, 9);
  });

  it("la final que cruza el reventón de la práctica: un aviso, entre 10 y 1.500 ft, antes del centro", () => {
    const { oidos, peor } = cruzar(3000);
    expect(oidos).toHaveLength(1);
    const [o] = oidos;
    expect(o!.pies).toBeGreaterThan(10);
    expect(o!.pies).toBeLessThan(HASTA_PIES);
    // Antes de llegar al centro, que está a 3 km del umbral.
    expect(o!.lejos).toBeGreaterThan(3000);
    expect(peor).toBeGreaterThan(UMBRAL_DEL_AVISO);
    expect(peor).toBeLessThan(0.2);
  });

  it("la descendente cuenta: sin ella, el aviso llega más tarde", () => {
    const con = cruzar(3000).oidos[0]!;
    const sin = cruzar(3000, { quitaLaDescendente: true }).oidos[0];
    expect(sin === undefined || sin.lejos < con.lejos).toBe(true);
  });

  it("es la media de un kilómetro: un bache que va y viene, por fuerte que sea, no avisa", () => {
    const caja = new ModoSiete();
    let x = 0;
    for (let i = 0; i < 60 * 120; i++) {
      // Siete metros por segundo arriba y abajo cada trescientos metros: F de un instante de ±1.
      const cola = 7 * Math.sin((2 * Math.PI * x) / 300);
      const sube = 3 * Math.cos((2 * Math.PI * x) / 300);
      expect(caja.paso(quieto({ vientoDeCola: cola, subeElAire: sube }))).toBeNull();
      x += V * DT;
    }
    expect(Math.abs(caja.media!)).toBeLessThan(0.05);
  });

  it("no avisa hasta tener un kilómetro de aire, ni por encima de 1.500 ft, ni por debajo de 10, ni en tierra", () => {
    // Una descendente de 0,2: el doble del umbral.
    const fuerte = { subeElAire: -0.2 * V };
    const alto = new ModoSiete();
    for (let i = 0; i < 60 * 60; i++) expect(alto.paso(quieto({ ...fuerte, radioAltura: 1600 * PIE }))).toBeNull();
    const bajo = new ModoSiete();
    for (let i = 0; i < 60 * 60; i++) expect(bajo.paso(quieto({ ...fuerte, radioAltura: 8 * PIE }))).toBeNull();
    const enTierra = new ModoSiete();
    for (let i = 0; i < 60 * 60; i++) expect(enTierra.paso(quieto({ ...fuerte, enTierra: true }))).toBeNull();
    const caja = new ModoSiete();
    const pasos = Math.floor(TRAMO / (V * DT));
    let primero = -1;
    for (let i = 0; i < pasos + 30 && primero < 0; i++) if (caja.paso(quieto(fuerte))) primero = i;
    expect(primero).toBeGreaterThanOrEqual(pasos - 2);
  });

  it("se queda puesto mientras el F siga por encima de 0,1, y vuelve a avisar solo si vuelve a pasar de 0,13", () => {
    const caja = new ModoSiete();
    let avisos = 0;
    const volar = (f: number, segundos: number) => {
      for (let i = 0; i < 60 * segundos; i++) if (caja.paso(quieto({ subeElAire: -f * V }))) avisos++;
    };
    volar(0.15, 20);
    expect(avisos).toBe(1);
    volar(0.11, 30);
    expect(caja.puestoAhora).toBe(true);
    expect(avisos).toBe(1);
    volar(0.05, 30);
    expect(caja.puestoAhora).toBe(false);
    volar(0.15, 30);
    expect(avisos).toBe(2);
    expect(SE_QUITA_POR_DEBAJO).toBeLessThan(UMBRAL_DEL_AVISO);
  });
});

describe("quién lo lleva, y su canto", () => {
  it("el E170, que lo trae en su EGPWS (Regli, p. 1-57); ningún otro de la flota, sin fuente que lo diga", () => {
    expect(aircraftById("jaz-90").modo7DelAvisador).toBe(true);
    for (const a of AIRCRAFT.filter((x) => x.id !== "jaz-90")) expect(a.modo7DelAvisador, a.id).toBeUndefined();
  });

  it("es de una caja, y solo lo dice el avión cuya caja lo lleva", () => {
    const k = claveDeCabina("windshear, windshear, windshear");
    expect(k).toBe("cabina.windshear");
    expect(esDeUnaCaja(k!)).toBe(true);
    expect(DEL_MODO_7.has(k!)).toBe(true);
    for (const a of AIRCRAFT) expect(loDiceElAvion(k!, a), a.id).toBe(a.id === "jaz-90");
  });

  it("tiene su toma: está en el pack y ya no espera; y manda sobre el terreno y por debajo de la pérdida", () => {
    const recetas = Object.keys((manifiesto as { recetas: Record<string, unknown> }).recetas);
    expect(ESPERAN_SU_TOMA.has("cabina.windshear")).toBe(false);
    expect(recetas).toContain("cabina.windshear");
    expect(prioridadDe("cabina.windshear")).toBeGreaterThan(prioridadDe("cabina.terrainPullUp"));
    expect(prioridadDe("cabina.windshear")).toBeLessThan(prioridadDe("cabina.stall"));
  });
});

describe("el motivo de irse al aire", () => {
  const bien: Aproximacion = { velocidad: 70, referencia: 70, vertical: -3.5, delEje: 0, torcido: 0 };

  it("con el aviso puesto, la cortante es el motivo, antes que todo lo demás", () => {
    expect(porQueNoSeSigue({ ...bien, cortante: true })).toBe("cortante");
    // Ni dentro de la nube a los mínimos manda otra cosa.
    expect(porQueNoSeSigue({ ...bien, cortante: true }, ALTURA_DE_DECISION / 2)).toBe("cortante");
    expect(porQueNoSeSigue({ ...bien, velocidad: 40, cortante: true })).toBe("cortante");
  });

  it("sin él, lo de siempre", () => {
    expect(porQueNoSeSigue(bien)).toBeNull();
    expect(porQueNoSeSigue({ ...bien, cortante: false })).toBeNull();
    expect(porQueNoSeSigue(bien, ALTURA_DE_DECISION / 2)).toBe("sinPista");
  });
});

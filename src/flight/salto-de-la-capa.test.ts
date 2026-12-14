/**
 * **El salto de la capa de abajo, en el meneo** (#35, H262): el salto de una
 * dimensión solo cuenta donde el diagrama de regímenes en tres dimensiones lo
 * pone (Esler, Rump y Johnson, *J. Fluid Mech.* 574, 2007, con Schär y Smith,
 * 1993a); sacude con la energía turbulenta de Rotunno y Bryan (*J. Atmos.
 * Sci.* 75, 2018) donde está, y no fuera; no cuenta dos veces con la mecánica,
 * el camino ni el rotor; y sin inversión —Paraguay— todo queda como estaba.
 * Y las lentes que la cuenta lineal ponía en la capa que rodea la isla con
 * treinta nudos, casi en crítico. Ver «El bloqueo de la capa de abajo» en
 * `ondas.ts`.
 */
import { describe, expect, it } from "vitest";
import * as O from "./ondas";
import { causasDe, constanciaDe, cuantoSeMueve, nivelDe, type Aire } from "./turbulencia";

const KT = 0.514444;
/** El salto de la temperatura potencial que da esta gravedad reducida, K: `g' = g·Δθ/θ₀`. */
const conGReducida = (gp: number): number => (gp * 295) / 9.80665;
/** La inversión de diciembre en Güímar: ver `inversionDelDia`. */
const DICIEMBRE: O.Inversion = { base: 1379, grosor: 235, salto: 5.5 };
/** Una isla como Tenerife: una meseta de 2500 m, con la falda hasta el mar a unos veinte kilómetros. */
const meseta = (x: number, z: number): number => 2500 * Math.exp(-(((x * x + z * z) / (15000 * 15000)) ** 2));

describe("el salto en tres dimensiones, por el diagrama de regímenes", () => {
  it("con F pequeño y el monte bajo, ninguno: el de 600 m de San Vicente no hace estela, y el de 1000 sí salta", () => {
    // Smith y otros (1997), 7a.1: g' = 0,26 m/s², la capa de 1500 m y 6,5 m/s; con h = 600 m «no wake was formed».
    const capa = O.capaDeAbajo({ base: 1500, grosor: 200, salto: conGReducida(0.26) }, 6.5);
    expect(capa.froude).toBeCloseTo(0.33, 2);
    // Una dimensión pondría el salto desde 0,34 de la capa; el diagrama, entre 0,4 y 0,67.
    expect(capa.critica / 1500).toBeCloseTo(0.338, 2);
    expect(capa.saltaDesde / 1500).toBeGreaterThan(0.4);
    expect(capa.saltaDesde / 1500).toBeLessThan(0.67);
    expect(O.saltoHidraulico(capa, 600, 0)).toBeNull();
    expect(O.saltoHidraulico(capa, 1000, 0)).not.toBeNull();
  });

  it("con el alisio de diciembre y veinte nudos salta desde 214 m, no desde los 120 de una dimensión", () => {
    const capa = O.capaDeAbajo(DICIEMBRE, 20 * KT);
    // Γ₋ = −1,22: M = ((1 − F)/1,22)^{3/2}.
    expect(capa.saltaDesde).toBeCloseTo(1379 * ((1 - capa.froude) / 1.22) ** 1.5, 6);
    expect(capa.saltaDesde).toBeGreaterThan(200);
    expect(capa.saltaDesde).toBeLessThan(230);
    // Una loma de 180 m la capa la rodea o la cruza subcrítica; la de 656 m de la falda de Anaga, salta.
    expect(O.saltoHidraulico(capa, 180, 0)).toBeNull();
    expect(O.saltoHidraulico(capa, 656, 344)).not.toBeNull();
  });

  it("casi en crítico salta casi cualquier relieve, y con F muy pequeño nunca antes que en una dimensión", () => {
    expect(O.capaDeAbajo(DICIEMBRE, 30 * KT).saltaDesde).toBeLessThan(10);
    const flojo = O.capaDeAbajo(DICIEMBRE, 2 * KT);
    expect(flojo.saltaDesde).toBeGreaterThanOrEqual(flojo.critica);
  });
});

describe("lo que sacude el salto", () => {
  it("con el salto de Rotunno y Bryan (2018), el viento medio y la energía turbulenta de su fig. 7", () => {
    // U = 5 m/s, la capa de 1500 m, g' = 0,34 m/s² y el monte de mil metros: F = 0,22 y M = 0,67.
    const capa = O.capaDeAbajo({ base: 1500, grosor: 200, salto: conGReducida(0.34) }, 5);
    const s = O.saltoHidraulico(capa, 1000, 0)!;
    // «⟨u⟩ ≈ 10 m s⁻¹» y «the layer-average tke ≈ 10 m² s⁻²».
    const medio = (2 * s.caudal) / (s.alto + s.conjugada);
    expect(medio).toBeGreaterThan(7);
    expect(medio).toBeLessThan(11);
    const { sigma, largo } = O.sacudeElSalto(s);
    expect(1.5 * sigma * sigma).toBeGreaterThan(5);
    expect(1.5 * sigma * sigma).toBeLessThan(12);
    // Un salto estable: 6,2 veces la capa de después.
    expect(s.froude).toBeGreaterThan(4.5);
    expect(largo).toBeCloseTo(6.2 * s.conjugada, 6);
  });

  it("el ondulado, sin rodillo, no sacude; el débil, a medias y con cuatro veces la capa de largo", () => {
    expect(O.sacudeElSalto({ alto: 900, froude: 1.5, conjugada: 1000, caudal: 9000 }).sigma).toBe(0);
    const debil = O.sacudeElSalto({ alto: 500, froude: 2.1, conjugada: 1250, caudal: 9000 });
    const entero = Math.sqrt((2 / 3) * 0.1) * ((2 * 9000) / 1750);
    expect(debil.sigma).toBeCloseTo(entero / 2, 6);
    expect(debil.largo).toBeCloseTo(4 * 1250, 6);
  });

  describe("alrededor de la meseta, con el alisio de diciembre y veinte nudos", () => {
    const isla = new O.OndasDeMontana(meseta);
    isla.calcularYa(0, 0, 20 * KT, 0, 0.0102, DICIEMBRE);
    const j = isla.saltoMasFuerte;
    /** Lo que sacude a `sobre` metros del suelo, cada 500 m en la rejilla de 60 km alrededor. */
    const donde = (sobre: number): { x: number; z: number; s: number }[] => {
      const p: { x: number; z: number; s: number }[] = [];
      for (let x = -60000; x <= 60000; x += 500)
        for (let z = -60000; z <= 60000; z += 500) {
          const s = isla.salto(x, z, meseta(x, z) + sobre, sobre);
          if (s > 0) p.push({ x, z, s });
        }
      return p;
    };
    let medido: { x: number; z: number; s: number }[] | null = null;
    const abajo = (): { x: number; z: number; s: number }[] => (medido ??= donde(100));

    it("sacude a sotavento de la falda que la capa cruza en crítico, y no a barlovento ni sobre la meseta", () => {
      expect(j.froude).toBeGreaterThan(1.7);
      expect(j.sacude).toBeGreaterThan(0);
      expect(abajo().length).toBeGreaterThan(0);
      // Lo más fuerte es lo del salto más alto, o menos.
      expect(Math.max(...abajo().map((p) => p.s))).toBeGreaterThan(0.5 * j.sacude);
      // Nada delante de la isla: el viento va hacia +x.
      expect(abajo().filter((p) => p.x < -5000)).toHaveLength(0);
      // Ni donde el suelo llega a la base de la inversión.
      expect(abajo().filter((p) => meseta(p.x, p.z) >= DICIEMBRE.base)).toHaveLength(0);
      // Y lo moderado o más fuerte, a más de diez kilómetros de la cima por sotavento.
      for (const p of abajo().filter((q) => nivelDe(q.s) !== "ligera" && nivelDe(q.s) !== "nada"))
        expect(Math.hypot(p.x, p.z)).toBeGreaterThan(10000);
    });

    it("entero del suelo a la base de la inversión, y a cero en su techo", () => {
      const p = abajo().reduce((a, b) => (b.s > a.s ? b : a));
      const suelo = meseta(p.x, p.z);
      expect(isla.salto(p.x, p.z, suelo + 30, 30)).toBe(p.s);
      expect(isla.salto(p.x, p.z, DICIEMBRE.base - 1, DICIEMBRE.base - 1 - suelo)).toBe(p.s);
      expect(isla.salto(p.x, p.z, DICIEMBRE.base + DICIEMBRE.grosor / 2, 1)).toBeLessThan(p.s);
      expect(isla.salto(p.x, p.z, DICIEMBRE.base + DICIEMBRE.grosor + 1, 1)).toBe(0);
    });
  });

  it("sin inversión, como en Paraguay, ningún salto en ningún sitio, y la onda número a número la de antes", () => {
    const o = new O.OndasDeMontana(meseta);
    o.calcularYa(0, 0, 20 * KT, 0, 0.0102, null);
    expect(o.capa).toBeNull();
    expect(o.saltoMasFuerte.sacude).toBe(0);
    for (let x = -60000; x <= 60000; x += 1500)
      for (let z = -60000; z <= 60000; z += 1500) expect(o.salto(x, z, meseta(x, z) + 100, 100)).toBe(0);
    // Con el monte de las pruebas de `ondas.test.ts` y diez metros por segundo, lo medido en el árbol de la H256.
    const monte = (x: number, z: number): number => 2000 * Math.exp(-(x * x + z * z) / (10000 * 10000));
    const m = new O.OndasDeMontana(monte);
    m.calcularYa(0, 0, 10, 0, 0.0109, null);
    expect(m.vertical(5000, 0, 3000)).toBe(1.6522208822185487);
    expect(m.desplazamiento(30000, 0, 4500)).toBe(5.3757283999693755);
  });
});

describe("el salto en el meneo", () => {
  const CALMA: Aire = { sobreElSuelo: 200, vientoKt: 20, baseDeNubes: null, altura: 800, rugosidad: 0.5 };
  const NUCLEO = 2.2;

  it("sin salto, número a número lo de antes", () => {
    // Medidos en el árbol de la H261.
    expect(cuantoSeMueve(CALMA)).toBe(1.7172562599851044);
    expect(cuantoSeMueve({ ...CALMA, salto: 0 })).toBe(1.7172562599851044);
    const otro: Aire = {
      sobreElSuelo: 400,
      vientoKt: 30,
      baseDeNubes: 1500,
      altura: 1400,
      rugosidad: 0.1,
      camino: 1.2,
      calor: 0.6,
      dentroDeNube: 0.3,
    };
    expect(cuantoSeMueve(otro)).toBe(2.3100378400166597);
    expect(constanciaDe(causasDe(otro))).toBe(0.47222402159221505);
    const conRotor: Aire = { sobreElSuelo: 50, vientoKt: 12, rachaKt: 25, baseDeNubes: null, altura: 300, tormenta: 0.4, rotor: 2.1 };
    expect(cuantoSeMueve(conRotor)).toBe(2.4186773244895647);
    expect(constanciaDe(causasDe(conRotor))).toBe(0.7494671874127257);
  });

  it("dentro sacude lo suyo, sin sumarse a la mecánica ni al camino: lo del más fuerte", () => {
    const conCamino: Aire = { ...CALMA, sobreElSuelo: 400, camino: 1.0 };
    const c = causasDe(conCamino);
    const antes = Math.hypot(c.mecanica, c.camino);
    // Más flojo que ellas, no añade nada.
    expect(cuantoSeMueve({ ...conCamino, salto: 0.8 * antes })).toBeCloseTo(cuantoSeMueve(conCamino), 9);
    // Más fuerte, deja el total en el suyo.
    expect(cuantoSeMueve({ ...conCamino, salto: NUCLEO })).toBeCloseTo(NUCLEO, 6);
    expect(nivelDe(cuantoSeMueve({ ...conCamino, salto: NUCLEO }))).toBe("severa");
  });

  it("ni al rotor: con los dos, lo del más fuerte, no la suma", () => {
    expect(cuantoSeMueve({ ...CALMA, rotor: 2.6, salto: NUCLEO })).toBeCloseTo(2.6, 6);
    expect(cuantoSeMueve({ ...CALMA, rotor: 2.0, salto: NUCLEO })).toBeCloseTo(NUCLEO, 6);
    // La térmica, que es otra cosa, sí se suma en cuadratura.
    const conCalor: Aire = { ...CALMA, calor: 1, sobreElSuelo: 500, salto: NUCLEO };
    expect(cuantoSeMueve(conCalor)).toBeCloseTo(Math.hypot(NUCLEO, causasDe(conCalor).termica), 6);
  });

  it("y continua: «a statistically stationary turbulent motion»", () => {
    expect(constanciaDe({ mecanica: 0, termica: 0, nube: 0, tormenta: 0, camino: 0, salto: 2 })).toBeCloseTo(0.85, 9);
  });
});

describe("la capa que rodea la isla casi en crítico no hace lentes", () => {
  // Treinta nudos con la inversión de diciembre: F = 0,97.
  const TREINTA = 30 * KT;

  it("a los lados de la isla, hasta donde llega la capa somera de lado, `1/√(1 − F²)` veces la semianchura", () => {
    const isla = new O.OndasDeMontana(meseta);
    isla.calcularYa(0, 0, TREINTA, 0, 0.0102, DICIEMBRE);
    for (const [x, z] of [
      [0, 40000],
      [0, -50000],
      [-10000, 40000],
      [10000, -40000],
    ] as const) {
      // La capa sí sube ahí —la que rodea la isla—, pero no es una onda.
      expect(Math.abs(isla.desplazamiento(x, z, DICIEMBRE.base))).toBeLessThan(1);
    }
    expect(isla.subidaDeLaInversion(0, 40000, DICIEMBRE.base)).toBeGreaterThan(20);
    // A sotavento, la onda sigue.
    expect(Math.abs(isla.desplazamiento(40000, 0, DICIEMBRE.base))).toBeGreaterThan(50);
  });

  it("una punta de costa de cincuenta metros detrás no hace onda delante de la isla: lo que sube es la capa amontonada", () => {
    const conPunta = (x: number, z: number): number =>
      meseta(x, z) + 50 * Math.exp(-((x + 45000) ** 2 + z * z) / (3000 * 3000));
    const o = new O.OndasDeMontana(conPunta);
    o.calcularYa(0, 0, TREINTA, 0, 0.0102, DICIEMBRE);
    for (const x of [-41000, -38000, -34000]) {
      expect(Math.abs(o.desplazamiento(x, 0, DICIEMBRE.base))).toBeLessThan(1);
      expect(o.subidaDeLaInversion(x, 0, DICIEMBRE.base)).toBeGreaterThan(100);
    }
  });
});

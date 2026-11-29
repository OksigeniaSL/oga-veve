/**
 * **Las inercias con lo que lleva**: el combustible desde las alas y la carga
 * desde el fuselaje, y las de cada ficha, de su clase.
 *
 * Con cualquier masa, el modelo volaba con las inercias de la ficha: el 747
 * ligero llegaba a su Vref con un 8 % menos de presión y la misma inercia de
 * cabeceo, y movía el morro un 8 % más despacio (H117). Y el JAZ 90 tenía un
 * tercio de la inercia de cabeceo de los de su tamaño. ADR 0019, enmienda H118.
 */
import { describe, expect, it } from "vitest";
import { AIRCRAFT, aircraftById, inerciasDelDia } from "./aircraft";
import { CoefficientFlightModel } from "./fdm";

const LIBRA = 0.45359237;
const SLUG_PIE2 = 1.3558179;

/** El largo de cada reactor, m: fichas de Embraer y de Boeing. */
const LARGO: Record<string, number> = { "jaz-90": 29.9, "jaz-110": 62.81, "jaz-120": 70.66 };

/** Los radios de giro adimensionales de Roskam: `2r/b`, `2r/L` y `2r/((b+L)/2)`. */
function radios(id: string) {
  const a = aircraftById(id);
  const b = a.wingSpan;
  const L = LARGO[id]!;
  const r = (I: number) => Math.sqrt(I / a.mass);
  return {
    x: (2 * r(a.inertia.xx)) / b,
    y: (2 * r(a.inertia.yy)) / L,
    z: (2 * r(a.inertia.zz)) / ((b + L) / 2),
  };
}

describe("las inercias de cada reactor, de su clase", () => {
  /*
   * Entre el Fokker 100 cargado (0,246 / 0,381 / 0,467) y el 747 de la CR-2144
   * (0,286 / 0,360 / 0,464), con un margen. El JAZ 90 tenía 0,219 / 0,212 /
   * 0,288: el morro de un avión de la mitad de largo.
   */
  it.each(["jaz-90", "jaz-110", "jaz-120"])("el %s gira con los radios de un reactor de transporte", (id) => {
    const R = radios(id);
    expect(R.x).toBeGreaterThan(0.23);
    expect(R.x).toBeLessThan(0.3);
    expect(R.y).toBeGreaterThan(0.34);
    expect(R.y).toBeLessThan(0.4);
    expect(R.z).toBeGreaterThan(0.44);
    expect(R.z).toBeLessThan(0.49);
  });
});

describe("el combustible mueve las inercias desde las alas", () => {
  it("el 747 con el combustible de su otro peso tiene las inercias de la CR-2144", () => {
    // 636.600 lb: 18,2, 33,1 y 49,7 millones de slug·ft² (p. 212, figura IX-1).
    const a = aircraftById("jaz-120");
    const I = inerciasDelDia(a, 636600 * LIBRA);
    expect(I.xx / (18.2e6 * SLUG_PIE2)).toBeCloseTo(1, 2);
    expect(I.yy / (33.1e6 * SLUG_PIE2)).toBeCloseTo(1, 2);
    expect(I.zz / (49.7e6 * SLUG_PIE2)).toBeCloseTo(1, 2);
  });

  it("con la masa de la ficha, las de la ficha, en todos", () => {
    for (const a of AIRCRAFT) expect(inerciasDelDia(a, a.mass)).toEqual(a.inertia);
  });

  /*
   * Por cada 1 % de masa en combustible, cuánto se mueve cada inercia. El 747,
   * con 37,5° de flecha, mueve el cabeceo 0,66; el JAZ 90, con el ala del
   * Fokker 100, casi nada: copiarle los del 747 era darle un morro que no tiene.
   */
  function porCiento(id: string) {
    const a = aircraftById(id);
    const dm = 0.01 * a.mass;
    const I = inerciasDelDia(a, a.mass + dm);
    return {
      x: (I.xx / a.inertia.xx - 1) * 100,
      y: (I.yy / a.inertia.yy - 1) * 100,
      z: (I.zz / a.inertia.zz - 1) * 100,
    };
  }

  it("el 747: 2,55 de alabeo, 0,66 de cabeceo y 1,19 de guiñada", () => {
    const c = porCiento("jaz-120");
    expect(c.x).toBeCloseTo(2.55, 1);
    expect(c.y).toBeCloseTo(0.66, 1);
    expect(c.z).toBeCloseTo(1.19, 1);
  });

  it("el JAZ 90: mucho alabeo y casi nada de cabeceo", () => {
    const c = porCiento("jaz-90");
    expect(c.x).toBeGreaterThan(1.5);
    expect(c.y).toBeLessThan(0.1);
    expect(c.z).toBeGreaterThan(0.4);
  });

  it("y los que no lo llevan escrito no lo mueven", () => {
    for (const a of AIRCRAFT) {
      if (a.inerciaDelCombustible) continue;
      expect(inerciasDelDia(a, a.mass * 0.9)).toEqual(a.inertia);
    }
  });
});

describe("la carga mueve lo suyo, por el fuselaje", () => {
  it("dos toneladas menos de pasaje no son dos toneladas menos de combustible", () => {
    const a = aircraftById("jaz-90");
    const enLaFicha = a.mass - a.masaSinCombustible;
    const sinPasaje = inerciasDelDia(a, a.mass - 2000, enLaFicha);
    const sinCombustible = inerciasDelDia(a, a.mass - 2000, enLaFicha - 2000);
    // El pasaje quita cabeceo; el combustible, alabeo.
    expect(a.inertia.yy - sinPasaje.yy).toBeCloseTo(2000 * a.inerciaDeLaCarga!.yy, 0);
    expect(a.inertia.yy - sinPasaje.yy).toBeGreaterThan(5 * (a.inertia.yy - sinCombustible.yy));
    expect(a.inertia.xx - sinCombustible.xx).toBeGreaterThan(10 * (a.inertia.xx - sinPasaje.xx));
    // Y sin decir el combustible, lo que falta es combustible.
    expect(inerciasDelDia(a, a.mass - 2000)).toEqual(sinCombustible);
  });
});

describe("el modelo vuela con las inercias de lo que lleva", () => {
  const nuevo = (id: string) =>
    new CoefficientFlightModel({ aircraft: aircraftById(id), ground: () => 0, assist: 0 });

  it("el 747 con la reserva, 235,7 t: un 20 % menos de alabeo y un 5 % de cabeceo", () => {
    const a = aircraftById("jaz-120");
    const m = nuevo("jaz-120");
    m.ponerMasa(235700);
    const I = m.inerciasAhora();
    expect(I.xx / a.inertia.xx).toBeCloseTo(0.799, 2);
    expect(I.yy / a.inertia.yy).toBeCloseTo(0.948, 2);
    expect(I.zz / a.inertia.zz).toBeCloseTo(0.906, 2);
    // Diciendo el combustible, con la carga de la ficha: lo mismo.
    const n = nuevo("jaz-120");
    n.ponerMasa(235700, 235700 - a.masaSinCombustible);
    expect(n.inerciasAhora()).toEqual(I);
  });

  it("y con la masa de la ficha, la ficha", () => {
    const a = aircraftById("jaz-90");
    const m = nuevo("jaz-90");
    m.ponerMasa(a.mass - 3000);
    m.ponerMasa(a.mass);
    expect(m.inerciasAhora()).toBe(a.inertia);
  });

  /*
   * Lo que se nota: la misma palanca a la Vref del día acelera el morro con
   * `q/Iyy`, y q va con la masa. El ligero se quedaba en 0,92 de la ficha; con
   * su combustible fuera, 0,97.
   */
  it("el morro del 747 ligero responde casi como el de la ficha", () => {
    const a = aircraftById("jaz-120");
    const m = nuevo("jaz-120");
    m.ponerMasa(235700);
    const morro = (235700 / a.mass) * (a.inertia.yy / m.inerciasAhora().yy);
    expect(morro).toBeGreaterThan(0.96);
    expect(morro).toBeLessThan(1);
  });
});

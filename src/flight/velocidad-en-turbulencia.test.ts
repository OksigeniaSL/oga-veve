import { describe, expect, it } from "vitest";
import {
  AIRCRAFT,
  ARAI,
  ARASUNU,
  conMasa,
  JAZ_50,
  MAINUMBY,
  MEDIDOS,
  PANAMBI,
  PYKASU,
  TIJERETA,
  YVAGA,
} from "./aircraft";
import { SUPER_PUMA_EN_EL_JUEGO } from "./helicoptero-en-el-juego";
import {
  marcaEnTurbulencia,
  velocidadEnTurbulencia,
  type AhoraConTurbulencia,
} from "./velocidad-en-turbulencia";
import fuenteDeLasFichas from "./aircraft.ts?raw";
import fuenteDelJuego from "../game.ts?raw";

const LIBRA = 0.45359237;
const PIE = 0.3048;

/** La indicada de turbulencia de `a` con esta masa y a esta altitud, kt. */
function kt(a: typeof PYKASU, masa: number, pies = 5000): number | null {
  return velocidadEnTurbulencia(conMasa(a, masa), pies * PIE)?.kt ?? null;
}

describe("la velocidad de turbulencia de cada avión, con su fuente", () => {
  it("la llevan en la ficha todos, aunque sea para decir que no se sabe", () => {
    for (const a of MEDIDOS) expect(a.enTurbulencia, a.id).not.toBeUndefined();
  });

  it("cada ficha dice al lado de dónde sale la suya, o por qué no la lleva", () => {
    const lineas = fuenteDeLasFichas.split("\n");
    const donde = lineas
      .map((l, i) => (l.startsWith("  enTurbulencia: ") && !l.includes("Velocidad") ? i : -1))
      .filter((i) => i >= 0);
    expect(donde.length).toBe(AIRCRAFT.length);
    for (const i of donde) {
      // El comentario seguido, sin sus asteriscos: una frase puede partirse entre dos líneas.
      const antes = lineas
        .slice(Math.max(0, i - 10), i)
        .map((l) => l.replace(/^\s*(\/\*+|\*\/|\*|\/\/)\s?/, ""))
        .join(" ");
      if (lineas[i]!.includes("null")) expect(antes, lineas[i]).toMatch(/Sin fuente no se pide/);
      else expect(antes, lineas[i]).toMatch(/p\. \d/);
    }
  });

  it("JAZ 20: la VA del 172R, por la tabla de su manual (99, 92 y 82 nudos)", () => {
    expect(kt(PYKASU, 2450 * LIBRA)).toBeCloseTo(99, 5);
    expect(kt(PYKASU, 2000 * LIBRA)).toBeCloseTo(92, 5);
    expect(kt(PYKASU, 1600 * LIBRA)).toBeCloseTo(82, 5);
    // A la masa de la ficha, entre las dos de arriba.
    expect(Math.round(kt(PYKASU, PYKASU.mass)!)).toBe(99);
    expect(PYKASU.enTurbulencia?.enLaPlaca).toBe(true);
    expect(PYKASU.enTurbulencia?.cual).toBe("maniobra");
  });

  it("los de una sola cifra la dan a su masa máxima, y por debajo baja con la raíz del peso", () => {
    expect(kt(PANAMBI, 4570 * LIBRA)).toBeCloseTo(122, 5);
    expect(kt(JAZ_50, 5670)).toBeCloseTo(132, 5);
    expect(kt(ARASUNU, 17120 * LIBRA)).toBeCloseTo(178, 5);
    const ligero = 0.8 * 17120 * LIBRA;
    expect(kt(ARASUNU, ligero)).toBeCloseTo(178 * Math.sqrt(0.8), 5);
    for (const a of [PANAMBI, JAZ_50, ARASUNU]) {
      expect(a.enTurbulencia?.cual, a.id).toBe("maniobra");
      expect(a.enTurbulencia?.enLaPlaca, a.id).toBe(false);
    }
  });

  it("con menos peso, nunca más rápido", () => {
    for (const a of [PYKASU, PANAMBI, JAZ_50, ARASUNU]) {
      let antes = Infinity;
      for (let f = 1; f >= 0.6; f -= 0.05) {
        const v = kt(a, a.mass * f)!;
        expect(v, `${a.id} al ${f}`).toBeLessThanOrEqual(antes + 1e-9);
        antes = v;
      }
    }
  });

  it("JAZ 90: la de los E-Jets, 250 bajo FL100 y 270 o Mach 0,76 arriba, sin peso", () => {
    expect(kt(ARAI, ARAI.mass, 5000)).toBe(250);
    expect(kt(ARAI, ARAI.mass * 0.8, 5000)).toBe(250);
    expect(kt(ARAI, ARAI.mass, 15000)).toBe(270);
    const arriba = velocidadEnTurbulencia(ARAI, 37000 * PIE)!;
    expect(arriba.mach).toBe(0.76);
    expect(arriba.kt).toBeLessThan(270);
    expect(ARAI.enTurbulencia?.cual).toBe("penetracion");
  });

  it("JAZ 110: Mach 0,84 donde manda el Mach, y abajo nada", () => {
    const arriba = velocidadEnTurbulencia(TIJERETA, 39000 * PIE)!;
    expect(arriba.mach).toBe(0.84);
    expect(velocidadEnTurbulencia(TIJERETA, 10000 * PIE)).toBeNull();
  });

  it("sin fuente no hay: el Ag Cat, el 747-100 y el helicóptero", () => {
    for (const a of [MAINUMBY, YVAGA, SUPER_PUMA_EN_EL_JUEGO]) {
      expect(a.enTurbulencia, a.id).toBeNull();
      expect(velocidadEnTurbulencia(a, 5000 * PIE), a.id).toBeNull();
    }
  });
});

describe("la marca pasa a la de turbulencia con turbulencia de verdad, y no sin ella", () => {
  const va = velocidadEnTurbulencia(PYKASU, 5000 * PIE);
  const crucero: AhoraConTurbulencia = {
    intensidad: "moderada",
    sacude: true,
    enElAire: true,
    tramo: "crucero",
    marcaKt: 110,
  };

  it("en una moderada que sacude, en crucero, la pide", () => {
    expect(marcaEnTurbulencia(va, crucero)?.kt).toBeCloseTo(98.6, 0);
    expect(marcaEnTurbulencia(va, { ...crucero, intensidad: "fuerte" })).not.toBeNull();
    expect(marcaEnTurbulencia(va, { ...crucero, tramo: "subida" })).not.toBeNull();
  });

  it("sin turbulencia, con la ligera o donde no sacude, no", () => {
    expect(marcaEnTurbulencia(va, { ...crucero, intensidad: null })).toBeNull();
    expect(marcaEnTurbulencia(va, { ...crucero, intensidad: "ligera" })).toBeNull();
    expect(marcaEnTurbulencia(va, { ...crucero, sacude: false })).toBeNull();
    expect(marcaEnTurbulencia(va, { ...crucero, enElAire: false })).toBeNull();
  });

  it("en el juego: la marca sale de aquí, y la instructora la pide en lugar de los baches", () => {
    const cuerpo = (nombre: string): string => {
      const i = fuenteDelJuego.indexOf(`  private ${nombre}(`);
      expect(i, nombre).toBeGreaterThan(0);
      return fuenteDelJuego.slice(i, fuenteDelJuego.indexOf("\n  }\n", i));
    };
    expect(cuerpo("laVelocidadQueToca")).toMatch(/marcaEnTurbulencia\(\s*velocidadEnTurbulencia\(/);
    const baches = cuerpo("hablarDeLosBaches");
    // Con pasaje y sin él; y sin él, antes de la frase de siempre.
    expect(baches.match(/pedirLaVelocidadEnTurbulencia\(movimiento\)/g)?.length).toBe(2);
    expect(baches.indexOf("if (this.pedirLaVelocidadEnTurbulencia(movimiento))")).toBeLessThan(
      baches.indexOf('unaForma("vuelo.baches")'),
    );
    const pide = cuerpo("pedirLaVelocidadEnTurbulencia");
    expect(pide).toMatch(/zona === this\.velocidadPedidaEn/);
    expect(pide).toMatch(/"vuelo\.turbulencia\.despacio"/);
    expect(pide).toMatch(/cifraDeLaVelocidad\(kt\)/);
  });

  it("llegando no, ni si ya se va más despacio, ni en el avión que no la tiene", () => {
    for (const tramo of ["descenso", "terminal", "aproximacion", "final"] as const)
      expect(marcaEnTurbulencia(va, { ...crucero, tramo }), tramo).toBeNull();
    expect(marcaEnTurbulencia(va, { ...crucero, marcaKt: 100 })).toBeNull();
    expect(marcaEnTurbulencia(null, crucero)).toBeNull();
  });
});

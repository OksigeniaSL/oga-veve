/**
 * **Con la ruta, el banco cruza antes de que la torre de allí te vea en final**
 * (H218). Ver `cruce-de-la-ruta.mjs`.
 *
 * La primera mitad mide la cuenta contra la del juego, `enLaFinal` de
 * `Seguimiento`, que es la que pone a la torre a mirarte en final. La segunda
 * vuela la llegada de Fuerteventura —su punto de final a unos catorce
 * kilómetros— con lo que miraba el banco y con lo de ahora, y mira que el
 * banco lee esto antes de cruzar.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MILLA, Seguimiento, rutaDe } from "../src/flight/ruta";
import { CRUZA_ANTES_DE_LA_FINAL, faltaParaLaFinalDelPlan } from "./cruce-de-la-ruta.mjs";

const banco = readFileSync(new URL("./verificar-vuelo-entero.mjs", import.meta.url), "utf8");

/** Un punto del plan, a `norte` millas al norte del de salida, sobre el eje. */
const f = (nombre, norte, papel, este = 0) => ({
  nombre,
  x: este * MILLA,
  z: -norte * MILLA,
  papel,
  minima: null,
});

/**
 * Una llegada como la de Fuerteventura por la RNP 01: de Lanzarote al sur, un
 * punto de ruta, el inicial, el de final a 7,3 millas del umbral y el umbral.
 * Aquí, todo hacia el norte para que se lea.
 */
const LLEGADA = [
  f("GCRR", 0, "despegue"),
  f("RUTA", 10, "ruta", 4),
  f("IAF", 20, "iaf"),
  f("FAF", 22.7, "faf"),
  f("RW01", 30, "umbral"),
];

/** Lo que lee el juego de dónde va el avión: solo cuenta dónde está. */
const lectura = (x, z) => ({ x, z, altitud: 600, vertical: 0, aire: 85, enTierra: false, viento: null });

describe("cuánto le falta al plan para entrar en su tramo final (H218)", () => {
  it("es la cuenta de `enLaFinal`: dentro, justo cuando el juego dice que estás en final", () => {
    const plan = new Seguimiento();
    plan.poner(rutaDe(LLEGADA, 0));
    // Por la ruta, de cien en cien metros, con el punto al que se va como lo lleva el juego.
    let vistas = 0;
    for (let norte = 0.5; norte < 29.9; norte += 0.05) {
      const x = norte < 10 ? (4 * norte) / 10 : norte < 20 ? 4 - (4 * (norte - 10)) / 10 : 0;
      const z = -norte * MILLA;
      const l = lectura(x * MILLA, z);
      plan.paso(l);
      const falta = faltaParaLaFinalDelPlan({ fijos: plan.plan.fijos, activo: plan.indice }, l.x, l.z);
      // A un metro del borde las dos cuentas pueden caer a lados distintos por redondeo.
      if (Math.abs(falta) < 1) continue;
      expect(falta <= 0, `a ${norte.toFixed(2)} NM`).toBe(plan.enLaFinal(l));
      vistas++;
    }
    expect(vistas).toBeGreaterThan(500);
  });

  it("y sin punto de final, cinco millas y media del umbral", () => {
    const sinFaf = [f("A", 0, "despegue"), f("B", 10, "ruta"), f("RW", 30, "umbral")];
    const falta = faltaParaLaFinalDelPlan({ fijos: sinFaf, activo: 2 }, 0, -20 * MILLA);
    expect(falta).toBeCloseTo(10 * MILLA - 5.5 * MILLA, 6);
    expect(faltaParaLaFinalDelPlan(null, 0, 0)).toBe(Infinity);
  });
});

describe("y el banco cruza antes de que la torre de allí te vea en final (H218)", () => {
  /*
   * Lo que miraba el banco: a dos kilómetros del punto de diez, o bajando a once
   * del umbral. En la recta de la final de Fuerteventura cruzaba a doce, con la
   * torre mirándote en final desde las 7,8 millas (14,4 km).
   */
  const umbral = { x: 0, z: -30 * MILLA };
  const alUmbral = (z) => Math.abs(z - umbral.z);
  const cruzabaAntes = (z) => alUmbral(z) - 10000 < 2000 || alUmbral(z) < 11000;
  const cruzaAhora = (z, activo) =>
    cruzabaAntes(z) ||
    faltaParaLaFinalDelPlan({ fijos: LLEGADA, activo }, 0, z) < CRUZA_ANTES_DE_LA_FINAL;

  /** Dónde cruza, en metros del umbral, acercándose por el eje desde el punto inicial. */
  const dondeCruza = (cruza) => {
    for (let norte = 20; norte < 30; norte += 0.01) {
      const z = -norte * MILLA;
      if (cruza(z, norte < 22.7 ? 3 : 4)) return alUmbral(z);
    }
    return null;
  };

  it("antes cruzaba ya dentro de la final del plan, y ahora un kilómetro antes", () => {
    const finalDelPlan = (30 - 22.7 + 0.5) * MILLA;
    const antes = dondeCruza(cruzabaAntes);
    const ahora = dondeCruza(cruzaAhora);
    expect(antes).toBeLessThan(finalDelPlan);
    expect(ahora).toBeGreaterThan(finalDelPlan);
    expect(ahora - finalDelPlan).toBeLessThanOrEqual(CRUZA_ANTES_DE_LA_FINAL + 20);
  });

  it("y la etapa ruta del banco lo mira, con la cuenta del módulo", () => {
    const i = banco.indexOf('etapa = "ruta";');
    expect(i).toBeGreaterThan(0);
    const j = banco.indexOf('etapa = "cruzar";', i);
    expect(j).toBeGreaterThan(i);
    const ruta = banco.slice(i, j);
    expect(ruta).toMatch(/globalThis\.__faltaParaLaFinalDelPlan\(plan, s\.position\.x, s\.position\.z\)/);
    expect(ruta).toMatch(/finalDelPlan < globalThis\.__cruzaAntesDeLaFinal/);
    expect(banco).toContain("globalThis.__faltaParaLaFinalDelPlan = ${faltaParaLaFinalDelPlan.toString()}");
    expect(banco).toContain("globalThis.__cruzaAntesDeLaFinal = ${CRUZA_ANTES_DE_LA_FINAL}");
    // Y lo que va al navegador no toca nada de fuera de la función.
    const suelta = new Function(`return ${faltaParaLaFinalDelPlan.toString()}`)();
    expect(suelta({ fijos: LLEGADA, activo: 4 }, 0, -20 * MILLA)).toBeCloseTo(
      faltaParaLaFinalDelPlan({ fijos: LLEGADA, activo: 4 }, 0, -20 * MILLA),
      9,
    );
  });
});

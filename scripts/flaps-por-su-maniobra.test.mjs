/**
 * **Los flaps hasta el viento en cola, por la de maniobra de cada muesca**
 * (H132). Ver `flaps-por-su-maniobra.mjs`.
 *
 * Con `OGA_TOMA_LARGA`, el JAZ 90 se fue al aire en Los Rodeos y en el
 * circuito de después viró al viento cruzado limpio, a 146–156 nudos indicados: el ala en el
 * avisador, «stall, stall» cuatro veces, de 287 a 102 m sobre la pista en
 * veinte segundos y contra la ladera. El piloto del banco pedía cero flaps
 * hasta el viento en cola a cualquier velocidad, y su velocidad de circuito es
 * la de maniobra con flaps. Aquí, con la ficha: lo que aguanta el ala con lo
 * que pide la regla, y con el ala limpia que se pedía.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { aircraftById, MEDIDOS } from "../src/flight/aircraft";
import { airDensity, SEA_LEVEL_DENSITY } from "../src/flight/atmosphere";
import { muescasDeLaPalanca } from "../src/flight/flaps";
import { maniobraCon, perdidaCon } from "../src/flight/velocidades-de-despegue";
import { muescaPorSuManiobra } from "./flaps-por-su-maniobra.mjs";

const NUDO = 0.514444;
/** La del banco: ver `HOLGURA_AL_SACARLOS` en `verificar-vuelo-entero.mjs`. */
const HOLGURA = 5 * NUDO;
/**
 * **Lo que se le pide al ala en el circuito**: un viraje de treinta grados —el
 * tope del banco en la base y la final—, 1,155 g, con un tercio de propina
 * para la racha. Es lo que da 1,3 veces la pérdida: 1,69 g hasta perder.
 */
const CARGA_DEL_VIRAJE = 1 / Math.cos((30 * Math.PI) / 180);
const CARGA_PEDIDA = CARGA_DEL_VIRAJE * 1.3;

/** Las de maniobra de cada muesca de su palanca, indicadas, m/s, como se las da la sonda al banco. */
const maniobrasDe = (a) => muescasDeLaPalanca(a).map((f) => maniobraCon(a, f));
/** Lo que aguanta el ala hasta perder a esta indicada con esta muesca, en g. */
const cargaHastaPerder = (a, indicada, k) => (indicada / perdidaCon(a, muescasDeLaPalanca(a)[k])) ** 2;
/** La que pide la regla, partiendo de la muesca que se lleva. */
const pide = (a, indicada, lleva) =>
  muescaPorSuManiobra({ indicada, maniobras: maniobrasDe(a), lleva, holgura: HOLGURA });

describe("los flaps hasta el viento en cola, por su maniobra", () => {
  const jaz90 = aircraftById("jaz-90");

  it("el JAZ 90 a lo que voló el viento cruzado tras irse al aire, 146–162 nudos: con flaps, y con ala de sobra", () => {
    for (let kt = 146; kt <= 162; kt += 2) {
      const v = kt * NUDO;
      const k = pide(jaz90, v, 0);
      expect(k, `${kt} kt`).toBeGreaterThanOrEqual(1);
      expect(cargaHastaPerder(jaz90, v, k), `${kt} kt`).toBeGreaterThanOrEqual(CARGA_PEDIDA);
    }
  });

  it("y limpio, como lo volaba, el ala no da: a 147 nudos pierde antes de un viraje de treinta grados con su racha", () => {
    expect(cargaHastaPerder(jaz90, 147 * NUDO, 0)).toBeLessThan(1.2);
  });

  it("limpio solo a su de maniobra limpia: se saca la primera cinco nudos por debajo y se recoge a ella", () => {
    const limpia = maniobraCon(jaz90, 0);
    expect(pide(jaz90, limpia + 0.1, 1)).toBe(0);
    expect(pide(jaz90, limpia - 0.1, 1)).toBe(1);
    expect(pide(jaz90, limpia - 0.1, 0)).toBe(0);
    expect(pide(jaz90, limpia - HOLGURA - 0.1, 0)).toBe(1);
  });

  it("y más despacio, la que toque: nunca por debajo de la de maniobra de lo que se lleva, menos la holgura", () => {
    for (let kt = 120; kt <= 220; kt += 1) {
      const v = kt * NUDO;
      for (const lleva of [0, 1, 2]) {
        const k = pide(jaz90, v, lleva);
        const m = maniobrasDe(jaz90);
        if (k < m.length - 1) expect(v, `${kt} kt desde ${lleva}`).toBeGreaterThanOrEqual(m[k] - HOLGURA);
      }
    }
  });

  /*
   * Y en cada avión de la flota con flaps, a su velocidad de circuito en la
   * altura del de Los Rodeos —la ficha la da en verdadera; el ala, en
   * indicada—: lo que pide la regla aguanta el viraje.
   */
  it.each(MEDIDOS.filter((a) => a.llevaFlaps && muescasDeLaPalanca(a).length >= 2).map((a) => [a.id, a]))(
    "%s: a su velocidad de circuito, los flaps que pide aguantan el viraje",
    (_id, a) => {
      const indicada = a.velocidadDeCircuito * Math.sqrt(airDensity(632 + 300) / SEA_LEVEL_DENSITY);
      // Con la holgura, se vuela hasta cinco nudos por debajo de la de maniobra: un quinto de propina, no un tercio.
      expect(cargaHastaPerder(a, indicada, pide(a, indicada, 0))).toBeGreaterThanOrEqual(CARGA_DEL_VIRAJE * 1.2);
    },
  );

  /*
   * **Y es la que vuela el banco**: la mete en la página, y `configurar` la
   * pide hasta el viento en cola, donde antes pedía cero.
   */
  it("y el piloto del vuelo entero la usa hasta el viento en cola", () => {
    const banco = readFileSync(new URL("./verificar-vuelo-entero.mjs", import.meta.url), "utf8");
    expect(banco).toContain("globalThis.__muescaPorSuManiobra = ${muescaPorSuManiobra.toString()}");
    // Con el tope de lo que pide el circuito en ese sitio (H133): ver `el-circuito-de-su-manual.test.mjs`.
    expect(banco).toMatch(/: tramo < 3 && !enFinal\s*\? Math\.min\(MUESCAS_DE_LA_PALANCA\[aqui\.tope\] \?\? 1, flapsPorSuManiobra\(kt\)\)\s*: 0;/);
    expect(banco).toContain("globalThis.__muescaPorSuManiobra({");
  });
});

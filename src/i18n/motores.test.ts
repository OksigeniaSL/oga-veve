/**
 * **«Arrancá los motores» en los aviones de más de uno.** Ver `motores.ts`.
 */
import { describe, expect, it } from "vitest";
import { conSusMotores } from "./motores";
import { t, type TranslationKey } from "./index";
import { EN } from "./en";
import { GUG } from "./gug";
import { aircraftById } from "../flight/aircraft";
import { anunciaLaFase } from "../audio/boca";

describe("arrancar y apagar los motores que lleva el avión", () => {
  it("con uno, el motor; con dos o con cuatro, los motores", () => {
    expect(t(conSusMotores("vuelo.estacionado", 1))).toBe("Arrancá el motor");
    expect(t(conSusMotores("vuelo.estacionado", 2))).toBe("Arrancá los motores");
    expect(t(conSusMotores("vuelo.enPuesto", 4))).toBe("Llegaste. Apagá los motores");
    expect(t(conSusMotores("vuelo.cortaMotores", 2))).toBe("Te hace la seña de cortar: apagá los motores");
  });

  it("y el JAZ 90 lleva dos", () => {
    const jaz90 = aircraftById("jaz-90");
    expect(jaz90.motoresA.length).toBe(2);
    expect(t(conSusMotores("vuelo.estacionado", jaz90.motoresA.length))).toBe("Arrancá los motores");
  });

  it("y la del plural cuenta la fase como la de siempre: espera su turno y la retira el cambio de fase", () => {
    expect(anunciaLaFase(conSusMotores("vuelo.estacionado", 2))).toBe(true);
    expect(anunciaLaFase(conSusMotores("vuelo.enPuesto", 4))).toBe(true);
  });

  it("las frases que no son de la llave no cambian", () => {
    expect(conSusMotores("vuelo.arrancando", 2)).toBe("vuelo.arrancando");
    expect(conSusMotores("vuelo.remolqueArranca", 2)).toBe("vuelo.remolqueArranca");
  });

  it("en inglés también", () => {
    const enIngles = (k: TranslationKey) => EN[k] !== undefined;
    expect(EN[conSusMotores("vuelo.estacionado", 2, enIngles)]).toBe("Start the engines");
    expect(EN[conSusMotores("vuelo.enPuesto", 2, enIngles)]).toBe("You made it. Shut the engines down");
  });

  it("y en guaraní, sin la del plural, su frase de siempre y no la castellana", () => {
    const enGuarani = (k: TranslationKey) => GUG[k] !== undefined;
    expect(conSusMotores("vuelo.estacionado", 2, enGuarani)).toBe("vuelo.estacionado");
    expect(GUG["vuelo.estacionado"]).toBeDefined();
  });
});

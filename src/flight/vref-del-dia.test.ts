/**
 * **La Vref con la masa del día** (ADR 0027, enmienda H114).
 *
 * La Vref es 1,23 veces la pérdida de un g con los flaps de aterrizar a la
 * masa de aterrizaje de ese vuelo (CS 25.125), y va con la raíz de la masa.
 * El modelo de vuelo ya sostenía el ala con la masa de ahora; la Vref que se
 * pedía era la de la ficha. Aquí: que la de hoy salga de la masa que lleva el
 * avión, que la usen la escalera, las mínimas y la recogida de los flaps, que
 * el juego la pida en todo lo que se vuela, y que la categoría no se mueva.
 */
import { describe, expect, it } from "vitest";
import {
  ARAI,
  categoriaDeAproximacion,
  conMasa,
  vrefDeSuCategoria,
  vrefDelDia,
  YVAGA,
  TIJERETA,
  PYKASU,
} from "./aircraft";
import { vrefKt, maniobraLimpiaKt } from "./escalera-de-velocidades";
import { minimaConFlaps, minimaDelAutomatico } from "./velocidades-de-despegue";
import { muescaDeAterrizaje, muescasDeLaPalanca } from "./flaps";
import { comoSeRecogen, RECOGE_SOBRE_LA_VREF } from "./flaps-de-despegue";
import juego from "../game.ts?raw";
import sondas from "../dev/sondas.ts?raw";

const NUDO = 0.514444;

describe("la Vref de hoy sale de la masa que lleva el avión", () => {
  it("con la ficha, la de la ficha, sin tocar una coma", () => {
    for (const a of [ARAI, TIJERETA, YVAGA, PYKASU]) expect(vrefDelDia(a)).toBe(a.approachSpeed);
  });

  it("con la raíz de la masa: el E170 vacío con su reserva, a 99 nudos; a su máximo al despegue, a 131", () => {
    expect(vrefDelDia(conMasa(ARAI, 21132)) / NUDO).toBeCloseTo(98.8, 1);
    expect(vrefDelDia(conMasa(ARAI, 37200)) / NUDO).toBeCloseTo(131.1, 1);
    // El 747 a su máximo al despegue, de vuelta enseguida: 162, y no los 142 de la ficha.
    expect(vrefDelDia(conMasa(YVAGA, 333390)) / NUDO).toBeCloseTo(162.1, 1);
  });

  it("y la categoría no se mueve con la carga: es la del tipo a su máximo al aterrizar", () => {
    for (const a of [ARAI, TIJERETA, YVAGA]) {
      const ligero = conMasa(a, a.masaSinCombustible);
      expect(vrefDeSuCategoria(ligero)).toBe(vrefDeSuCategoria(a));
      expect(categoriaDeAproximacion(ligero)).toBe(categoriaDeAproximacion(a));
    }
    expect(categoriaDeAproximacion(conMasa(ARAI, 21132))).toBe("C");
  });
});

describe("y la usan las cuentas que dicen a qué se vuela", () => {
  const ligero = conMasa(ARAI, 21132);

  it("la escalera: la Vref en nudos y la maniobra limpia que cuelga de ella", () => {
    expect(vrefKt(ligero)).toBeCloseTo(98.8, 1);
    expect(maniobraLimpiaKt(ligero)).toBeCloseTo(98.8 + 80, 0);
    expect(vrefKt(ARAI)).toBeCloseTo(117.7, 1);
  });

  it("la mínima con los flaps de aterrizar es la Vref de hoy, y la del automático baja con ella", () => {
    const deAterrizar = muescasDeLaPalanca(ARAI)[muescaDeAterrizaje(ARAI)] ?? 1;
    expect(minimaConFlaps(ligero, deAterrizar)).toBeCloseTo(vrefDelDia(ligero), 6);
    expect(minimaConFlaps(ligero, deAterrizar)).toBeLessThan(ARAI.approachSpeed - 9);
    expect(minimaDelAutomatico(ligero, 1)).toBeLessThan(minimaDelAutomatico(ARAI, 1));
  });

  it("el reactor que sale pesado recoge los flaps sobre su Vref, no sobre la de la ficha", () => {
    const pesado = conMasa(YVAGA, 333390);
    expect(comoSeRecogen(pesado, true).kt).toBe(Math.round(162.1 + RECOGE_SOBRE_LA_VREF));
    expect(comoSeRecogen(YVAGA, true).kt).toBe(142 + RECOGE_SOBRE_LA_VREF);
  });
});

describe("el juego vuela la Vref de ahora", () => {
  it("ninguna velocidad que se vuela lee ya la Vref de la ficha: solo el helicóptero, que no cruza umbral", () => {
    const deLaFicha = juego.split("this.aircraft.approachSpeed").length - 1;
    expect(deLaFicha).toBe(2);
    expect(juego).not.toContain("vrefKt(this.aircraft)");
    expect(juego).not.toContain("velocidadQueToca(this.aircraft,");
    expect(juego).not.toContain("maniobraLimpiaKt(this.aircraft)");
  });

  it("y en el modelo sencillo y en el helicóptero, la de la ficha", () => {
    const i = juego.indexOf("  avionDeLaVref(): AircraftConfig {");
    expect(i).toBeGreaterThan(0);
    const cuerpo = juego.slice(i, juego.indexOf("\n  }\n", i));
    expect(cuerpo).toContain('this.tier.model === "simple" || this.aircraft.helicoptero');
    expect(cuerpo).toContain("return this.avionConPeso();");
  });

  it("la lee el piloto del banco y la mira la puerta", () => {
    expect(sondas).toContain("aproximacion: juego.vrefDeAhora(),");
    expect(sondas).toContain("vref: juego.vrefDeAhora(),");
    expect(juego).toContain("vrefDeAhora: () => this.vrefDeAhora(),");
  });
});

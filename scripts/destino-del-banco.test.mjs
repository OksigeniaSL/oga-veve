/**
 * **El destino que se le pide al banco tiene que ser de este vuelo** (H209).
 *
 * Lo que contesta la sonda `destinosDelVuelo` se arma aquí con las mismas
 * piezas con las que lo arma el juego al arrancar —la ruta de la salida, lo
 * que cabe con ese avión y los vecinos que se montan, como en `main.ts`—, sin
 * copiar ninguna lista. Ver `destino-del-banco.mjs`.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { destinoQueNoVale } from "./destino-del-banco.mjs";
import { aircraftById } from "../src/flight/aircraft";
import { destinosParaEsteAvion } from "../src/flight/cabe";
import { destinosDe, SCENARIOS } from "../src/world/scenarios";
import { vecinosQueSeMontan } from "../src/world/vecinos-del-vuelo";

/** Lo que contestaría la sonda en un vuelo de `salida` con `avion`, pidiendo `pedido`. */
function loQueContestaElJuego(salida, avion, pedido) {
  const casa = SCENARIOS.find((e) => e.id === salida);
  const deLaRuta = destinosDe(casa);
  const todos = deLaRuta.map((id) => SCENARIOS.find((e) => e.id === id)).filter(Boolean);
  const alcanzables = destinosParaEsteAvion(aircraftById(avion), todos);
  return {
    salida,
    campos: vecinosQueSeMontan(casa, alcanzables, pedido).map((e) => e.id),
    deLaRuta: [...deLaRuta],
    noCaben: todos.filter((e) => !alcanzables.includes(e)).map((e) => e.id),
  };
}

describe("el destino que se le pide al banco tiene que ser de este vuelo (H209)", () => {
  it("de Los Rodeos a Lanzarote no se vuela, y se dice a dónde sí", () => {
    const delJuego = loQueContestaElJuego("tenerife-norte", "jaz-90", "lanzarote");
    expect(delJuego.deLaRuta).not.toContain("lanzarote");
    const motivo = destinoQueNoVale("lanzarote", delJuego, {
      avion: "jaz-90",
      tomaria: "tenerife-sur",
    });
    expect(motivo).toMatch(/«lanzarote» no es destino de tenerife-norte/);
    expect(motivo).toMatch(/se va a: .*tenerife-sur/);
    expect(motivo).toMatch(/volaría a tenerife-sur sin decirlo/);
    expect(motivo).toMatch(/no se vuela/);
  });

  it("y a Tenerife Sur, que sí es de este vuelo, se vuela", () => {
    const delJuego = loQueContestaElJuego("tenerife-norte", "jaz-90", "tenerife-sur");
    expect(destinoQueNoVale("tenerife-sur", delJuego, { avion: "jaz-90" })).toBeNull();
    // Ni el de Lanzarote a Fuerteventura con el JAZ 60, el de la ronda.
    const deLanzarote = loQueContestaElJuego("lanzarote", "jaz-60", "fuerteventura");
    expect(destinoQueNoVale("fuerteventura", deLanzarote, { avion: "jaz-60" })).toBeNull();
  });

  it("un destino de la ruta en el que el avión no cabe tampoco se vuela, y se dice por qué", () => {
    const delJuego = loQueContestaElJuego("tenerife-norte", "jaz-120", "la-gomera");
    expect(delJuego.noCaben).toContain("la-gomera");
    const motivo = destinoQueNoVale("la-gomera", delJuego, { avion: "jaz-120" });
    expect(motivo).toMatch(/es destino de tenerife-norte, pero con el jaz-120 no cabe/);
    expect(motivo).not.toMatch(/se va a: .*la-gomera/);
  });

  it("sin ningún campo montado, no se va a ninguno", () => {
    const motivo = destinoQueNoVale("tenerife-sur", {
      salida: "tenerife-norte",
      campos: [],
      deLaRuta: ["tenerife-sur"],
      noCaben: [],
    });
    expect(motivo).toMatch(/no es un campo de este vuelo/);
    expect(motivo).toMatch(/no se va a ningún otro campo/);
  });

  it("y el banco lo pregunta al juego antes de volar, y sale sin volar", () => {
    const banco = readFileSync(new URL("./verificar-vuelo-entero.mjs", import.meta.url), "utf8");
    const pregunta = banco.indexOf("globalThis.__oga?.destinosDelVuelo?.()");
    const decide = banco.indexOf("destinoQueNoVale(DESTINO, delJuego");
    const vuela = banco.indexOf("await page.evaluate(async ([vecesPedidas, destino");
    expect(pregunta).toBeGreaterThan(0);
    expect(decide).toBeGreaterThan(pregunta);
    expect(vuela).toBeGreaterThan(decide);
    expect(banco.slice(decide, vuela)).toMatch(/process\.exit\(2\)/);
  });
});

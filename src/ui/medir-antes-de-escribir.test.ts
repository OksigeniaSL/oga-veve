import { describe, expect, it } from "vitest";
import hud from "./hud.ts?raw";
import hoja from "../style.css?raw";

/*
 * **La barra del HUD se mide entera antes de escribir nada** (#198).
 *
 * Cada medida detrás de una escritura en la hoja le hace al navegador rehacer
 * la maquetación del HUD: tres veces por salto, de 10 a 13 ms cada una a ×4.
 * Medir todo y escribir después solo vale si lo medido no lee lo escrito; eso
 * también se mira aquí, contra la hoja.
 */
const cuerpo = (() => {
  const i = hud.indexOf("  private medirLaBarra(): void {");
  return hud.slice(i, hud.indexOf("\n  }\n", i));
})();
const trozo = (desde: string, hasta: string): string => {
  const i = cuerpo.indexOf(desde);
  return cuerpo.slice(i, cuerpo.indexOf(hasta, i));
};

describe("medir la barra", () => {
  it("mide sin escribir y escribe sin medir", () => {
    const medir = trozo("const medir = () => {", "const escribirTodo");
    const escribir = trozo("const escribirTodo", "escribirTodo(medir());");
    expect(medir).toContain("getBoundingClientRect");
    expect(medir).not.toContain("setProperty");
    expect(medir).not.toContain("removeProperty");
    expect(escribir).toContain("setProperty");
    expect(escribir).not.toContain("getBoundingClientRect");
    expect(escribir).not.toContain("getComputedStyle");
  });

  it("al empezar y cada vez que algo cambia de tamaño, de una vez", () => {
    expect(cuerpo.match(/escribirTodo\(medir\(\)\);/g)).toHaveLength(2);
  });

  it("y nada de lo que se mide lee lo que se escribe", () => {
    const escritas = [
      "--alto-de-la-barra",
      "--columna-ancho",
      "--columna-izquierda",
      "--columna-abajo",
      "--vistas-abajo",
      "--vistas-derecha",
      "--vistas-bajan",
    ];
    const reglas = hoja.replace(/\/\*[\s\S]*?\*\//g, "").match(/[^{}]+\{[^{}]*\}/g) ?? [];
    /*
     * Y las que salen de ellas: el HUD se arma variables propias con lo medido
     * (`--franja`, `--lee-izquierda`, `--debajo-del-rincon`…), y una regla que
     * lea una de esas también depende de lo escrito.
     */
    const dependen = new Set(escritas);
    for (let antes = -1; antes !== dependen.size; ) {
      antes = dependen.size;
      for (const r of reglas)
        for (const [, nombre, valor] of r.matchAll(/(--[\w-]+)\s*:([^;}]*)/g))
          if ([...dependen].some((v) => valor?.includes(`var(${v}`))) dependen.add(nombre ?? "");
    }
    expect(dependen.size).toBeGreaterThan(escritas.length);
    // Cada regla de la hoja cuyo selector nombra algo de lo que se mide.
    const medidos = /\.hud__arriba|\.hud__derecha|\.hud__vistas|\.antes\b/;
    const leen = reglas.filter((r) => {
      const selector = r.slice(0, r.indexOf("{"));
      return medidos.test(selector) && [...dependen].some((v) => r.includes(`var(${v}`));
    });
    expect(reglas.filter((r) => medidos.test(r.slice(0, r.indexOf("{")))).length).toBeGreaterThan(10);
    expect(leen).toEqual([]);
  });
});

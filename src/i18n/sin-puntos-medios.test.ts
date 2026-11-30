/**
 * **Sin datos unidos con puntos medios.** «Pilar · Ñeembucú», «pide 1200 m ·
 * hay 900 m»: unir datos con « · » es una de las huellas de hecho con IA de la
 * norma común de Oksigenia (hq, `shared/forma-de-trabajar.md`, 29-11-2026), y
 * el DESIGN.md no pide ninguna. Cada dato va en su elemento, con el hueco
 * puesto por la hoja, o la frase se dice como se diría: «Pilar, Ñeembucú».
 *
 * Mira el texto de producto que se lee en pantalla, en castellano y en
 * inglés. El guaraní no: no se toca, y el nombre de Yvytu Rape aún lo lleva
 * (`ui/nombre-del-campo.ts` lo entiende igual). Los comentarios del
 * diccionario son texto de desarrollo y no cuentan, porque aquí se miran los
 * valores.
 */
import { describe, expect, it } from "vitest";
import { partesDelNombre, nombreCorto } from "../ui/nombre-del-campo";
import { EN } from "./en";
import { ES_PY } from "./es-PY";
import { GUG } from "./gug";

/** Un punto medio con aire a los dos lados: el que une dos datos. */
const UNE = /\S\s+·\s+\S/u;

/**
 * Lo que el DESIGN.md permitiría unido así. Nada: si algún día hace falta, se
 * apunta aquí con el sitio del DESIGN.md que lo pide.
 */
const PERMITIDAS: ReadonlySet<string> = new Set();

const unidas = (diccionario: Readonly<Record<string, string | undefined>>): string[] =>
  Object.entries(diccionario)
    .filter(([clave, valor]) => !PERMITIDAS.has(clave) && UNE.test(valor ?? ""))
    .map(([clave, valor]) => `${clave}: ${valor ?? ""}`);

describe("sin datos unidos con puntos medios", () => {
  it("la regla de medir ve lo que tiene que ver", () => {
    // Una regla que no ve nada da siempre verde.
    expect(UNE.test("Pilar · Ñeembucú")).toBe(true);
    expect(UNE.test("pide {pide} m · hay {hay} m")).toBe(true);
    expect(UNE.test("Pilar, Ñeembucú")).toBe(false);
    // El punto de la tabla del morse no une nada.
    expect(UNE.test("·–")).toBe(false);
  });

  it("en castellano", () => {
    expect(unidas(ES_PY)).toEqual([]);
  });

  it("en inglés", () => {
    expect(unidas(EN)).toEqual([]);
  });

  it("y el nombre de un campo se parte por la coma, y por el punto medio que el guaraní aún lleva", () => {
    expect(partesDelNombre(ES_PY["scenario.pilar.name"])).toEqual({
      nombre: "Pilar",
      sitio: "Ñeembucú",
    });
    expect(nombreCorto(EN["scenario.estigarribia.name"] ?? "")).toBe("Mariscal Estigarribia");
    expect(nombreCorto(ES_PY["scenario.tenerife.name"])).toBe("Tenerife Norte");
    const enGuarani = GUG["scenario.yvytu.name"];
    expect(enGuarani).toBeDefined();
    expect(partesDelNombre(enGuarani ?? "")).toEqual({ nombre: "Yvytu Rape", sitio: "Granja Óga" });
  });
});

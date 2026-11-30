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
 * valores. Y lo que llega a la pantalla sin pasar por el diccionario: los
 * datos del AIP de la ficha y de la carta, la pantalla de motores, el rótulo
 * del ILS y el ATIS. Lo que no llega —trazas del banco, la consola, los
 * medidores de rendimiento— no cuenta.
 */
import { describe, expect, it } from "vitest";
import { ARAI, JAZ_50 } from "../flight/aircraft";
import { ilsDeLaCabecera, rotuloDelIls } from "../flight/ils-con-agujas";
import { listaDelMotor } from "../flight/practica";
import { partesDelNombre, nombreCorto } from "../ui/nombre-del-campo";
import { APROXIMACIONES } from "../world/aproximaciones-publicadas";
import { RADIO } from "../world/frecuencias-publicadas";
import { atisEnGrupos, leerMetar } from "../world/meteo";
import { RADIOAYUDAS } from "../world/radioayudas-publicadas";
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

  /*
   * **Y lo que llega a la pantalla desde los datos**, que no pasa por el
   * diccionario: las fuentes del AIP y el título de la carta de
   * aproximación, que salen en la ficha de un campo y en la carta; la
   * pantalla de motores de un motor parado; el rótulo del ILS de la tarjeta;
   * y el ATIS del destino de la tira de la radio. Cada pieza va en su
   * elemento, así que ninguna puede llevar dentro un punto medio que una.
   */
  it("en las fuentes del AIP y en la carta de aproximación", () => {
    const unidas: string[] = [];
    const mirar = (donde: string, piezas: readonly string[]): void => {
      for (const p of piezas) if (UNE.test(p)) unidas.push(`${donde}: ${p}`);
    };
    for (const [oaci, porCabecera] of Object.entries(APROXIMACIONES))
      for (const [cabecera, c] of Object.entries(porCabecera)) mirar(`${oaci} ${cabecera}`, [...c.carta, ...c.fuente]);
    for (const [oaci, r] of Object.entries(RADIOAYUDAS)) mirar(`${oaci} radioayudas`, [...r.fuente, r.sinNinguna ?? ""]);
    for (const [oaci, r] of Object.entries(RADIO)) mirar(`${oaci} radio`, r.fuente);
    expect(unidas).toEqual([]);
  });

  it("en la pantalla de motores, en el rótulo del ILS y en el ATIS", () => {
    const motores = [
      ...listaDelMotor(JAZ_50, 0, true),
      ...listaDelMotor(JAZ_50, 1, false),
      ...listaDelMotor(ARAI, 0, true),
      ...listaDelMotor(ARAI, 1, false),
    ];
    // Que la regla tenga algo que mirar: el mando y su posición, aparte.
    expect(motores.some((m) => m.texto === "THR LEVER 1" && m.posicion === "IDLE")).toBe(true);
    expect(motores.some((m) => m.texto === "COND LEVER 2" && m.posicion === "FUEL OFF")).toBe(true);
    for (const m of motores) {
      expect(m.texto).not.toContain("·");
      expect(m.posicion ?? "").not.toContain("·");
    }
    const ifv = ilsDeLaCabecera("GCFV", "01");
    expect(ifv).not.toBeNull();
    expect(rotuloDelIls(ifv!)).not.toContain("·");
    const atis = atisEnGrupos("SGAS", "02", leerMetar("SGAS 272100Z 00000KT 4000 -RA 30/25 Q1003")!);
    expect(atis.length).toBeGreaterThan(5);
    for (const g of atis) expect(g).not.toContain("·");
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

import { describe, expect, it } from "vitest";
import creditos from "../../CREDITOS.md?raw";
import { cualTrueno, ficheroDelTrueno, TRUENOS, velocidadDelTrueno, volumenDelTrueno } from "./truenos";

/*
 * El tamaño de cada fichero, con el `fs` de Node pedido en marcha: importarlo
 * metería sus tipos en el programa entero. Ver `compilacion.test.ts`.
 */
const nodo = (
  globalThis as unknown as { process: { getBuiltinModule(nombre: string): unknown; cwd(): string } }
).process;
const { statSync } = nodo.getBuiltinModule("node:fs") as { statSync(ruta: string): { size: number } };

/*
 * Los truenos grabados (#66): cuál suena con cada fuerza, lo fuerte, que no
 * se repitan iguales, que están los seis ficheros y que cada uno está en los
 * créditos con su procedencia.
 */
describe("los truenos grabados", () => {
  it("el de cerca chasca, el de en medio golpea y el de lejos retumba", () => {
    expect(cualTrueno(1)).toBe("cerca");
    expect(cualTrueno(0.7)).toBe("cerca");
    expect(cualTrueno(0.5)).toBe("medio");
    expect(cualTrueno(0.2)).toBe("lejos");
    expect(cualTrueno(0)).toBe("lejos");
    // Lo que no es un número no rompe nada: el de lejos.
    expect(cualTrueno(Number.NaN)).toBe("lejos");
    expect(cualTrueno(7)).toBe("cerca");
  });

  it("con la subida del sintetizado y su ajuste, sin pasar del de antes en el pico", () => {
    // El sintetizado: 0,5 + 0,5·fuerza. El grabado, la mitad y su ajuste.
    expect(volumenDelTrueno(1)).toBeCloseTo(0.5 * 0.39);
    expect(volumenDelTrueno(0.5)).toBeCloseTo(0.5 * 0.75 * 0.66);
    expect(volumenDelTrueno(0)).toBeCloseTo(0.5 * 0.5 * 0.38);
    // Y el de lejos, por debajo del de cerca.
    expect(volumenDelTrueno(0.2)).toBeLessThan(volumenDelTrueno(1));
  });

  it("ninguno sale igual: hasta un ocho por ciento más grave o más agudo", () => {
    expect(velocidadDelTrueno(0)).toBeCloseTo(0.92);
    expect(velocidadDelTrueno(1)).toBeCloseTo(1.08);
    expect(velocidadDelTrueno(0.5)).toBeCloseTo(1);
  });

  it("los tres, en Opus y en AAC, y pequeños", () => {
    let total = 0;
    for (const t of TRUENOS)
      for (const f of ["opus", "aac"] as const) {
        const url = ficheroDelTrueno(t, f);
        expect(url, `${t} en ${f}`).toBeTruthy();
        const kb = statSync(`${nodo.cwd()}/src/assets/truenos/${t}.${f === "opus" ? "ogg" : "m4a"}`).size / 1024;
        expect(kb).toBeLessThan(45);
        if (f === "opus") total += kb;
      }
    // Lo que pedía #66: unos setenta kilobytes los tres.
    expect(total).toBeLessThan(75);
  });

  it("y cada uno, en los créditos con su autor, su licencia y de dónde se bajó", () => {
    const ruidos = creditos.slice(creditos.indexOf("## Los ruidos"), creditos.indexOf("## Los iconos"));
    for (const t of TRUENOS) expect(ruidos).toContain(`src/assets/truenos/${t}.ogg`);
    for (const fuente of ["Storm_thunderbolts.ogg", "Rain_and_thunder.ogg", "Tonitrus.ogg"])
      expect(ruidos).toContain(fuente);
    expect(ruidos).toMatch(/dominio público/i);
  });
});

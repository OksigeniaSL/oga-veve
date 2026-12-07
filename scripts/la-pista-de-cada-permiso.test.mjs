/**
 * **La pista de cada permiso, campo a campo** (H190): lo que cuenta el banco
 * del vuelo entero en «la pista que es tuya no la tiene nadie más». Ver
 * `la-pista-de-cada-permiso.mjs`.
 */
import { describe, expect, it } from "vitest";
import { libroDePermisos } from "./la-pista-de-cada-permiso.mjs";

/** Tus letras, como las dice la torre. */
const YO = "fonetico.zulu-fonetico.papa-fonetico.alfa-fonetico.romeo-fonetico.sierra";
const ECHO = "fonetico.echo-fonetico.charlie-fonetico.golf-fonetico.papa-fonetico.golf";
const KILO = "fonetico.echo-fonetico.charlie-fonetico.kilo-fonetico.yankee-fonetico.alfa";

describe("la pista de cada permiso, campo a campo", () => {
  /*
   * De Lanzarote a Fuerteventura en Taguató con el JAZ 60 y `OGA_RUTA` (c121):
   * el «cleared to land» a otro en Lanzarote a los 393,6 s, y el tuyo en
   * Fuerteventura a los 1692,5 s. El tráfico de Lanzarote se quitó al cambiar
   * de campo sin que se le oyera aterrizar.
   */
  it("el permiso de otro en el campo de salida no choca con el tuyo en el de llegada", () => {
    const l = libroDePermisos();
    l.campo("lanzarote");
    l.oir(`393.6s torre.canario.clearedLand@${ECHO}-cifra.0-cifra.3`, "lanzarote", false);
    l.campo("fuerteventura");
    expect(l.conLaTuya(`1692.5s torre.canario.aterrizar@${YO}-cifra.es.1-cifra.es.9`, "fuerteventura")).toEqual([]);
    expect(l.conLaTuya(`1699.8s torre.canario.clearedLand@${YO}-cifra.1-cifra.9`, "fuerteventura")).toEqual([]);
  });

  it("pero en el mismo campo, sin «go around» de por medio, sí", () => {
    const l = libroDePermisos();
    l.campo("gran-canaria");
    l.oir(`100.0s torre.canario.clearedLand.L@${ECHO}-cifra.0-cifra.3`, "gran-canaria", false);
    expect(l.conLaTuya(`110.0s torre.canario.clearedLand.L@${YO}-cifra.0-cifra.3`, "gran-canaria")).toEqual([
      `100.0s torre.canario.clearedLand.L@${ECHO}-cifra.0-cifra.3`,
    ]);
  });

  it("y la ida al aire o la pista libre del otro se la quitan", () => {
    const l = libroDePermisos();
    l.campo("tenerife-norte");
    l.oir(`100.0s torre.canario.clearedLand@${ECHO}-cifra.3-cifra.0`, "tenerife-norte", false);
    l.oir(`104.0s torre.canario.goAround@${ECHO}`, "tenerife-norte", false);
    l.oir(`105.0s torre.canario.lineUpWait@${KILO}-cifra.3-cifra.0`, "tenerife-norte", false);
    l.oir(`130.0s otro.canario.pistaLibre@${KILO}`, "tenerife-norte", false);
    expect(l.conLaTuya(`140.0s torre.canario.clearedLand@${YO}-cifra.3-cifra.0`, "tenerife-norte")).toEqual([]);
  });

  it("y lo que se le quita a uno en otro campo no le quita la pista al de aquí", () => {
    const l = libroDePermisos();
    l.oir(`100.0s torre.canario.clearedLand@${ECHO}-cifra.3-cifra.0`, "tenerife-norte", false);
    l.oir(`101.0s torre.canario.goAround@${ECHO}`, "gran-canaria", false);
    expect(l.conLaTuya(`110.0s torre.canario.clearedLand@${YO}-cifra.3-cifra.0`, "tenerife-norte")).toHaveLength(1);
  });

  it("lo tuyo no se apunta como de otro", () => {
    const l = libroDePermisos();
    l.oir(`100.0s torre.clearedLand@${YO}-cifra.0-cifra.2`, "pettirossi", true);
    expect(l.conLaTuya(`110.0s torre.clearedLand@${YO}-cifra.0-cifra.2`, "pettirossi")).toEqual([]);
  });

  /*
   * El caso que originó la comprobación, en Pettirossi y en Gando: tu «cleared
   * to land» y seis segundos después un «line up and wait» a otro. Lo mira el
   * banco con `mismaPista` entre la tuya y la del otro.
   */
  it("en Pettirossi, el «line up and wait» a otro detrás de tu «cleared to land» es tu pista", () => {
    const l = libroDePermisos();
    const tuya = l.pistaDe(`200.0s torre.clearedLand@${YO}-cifra.0-cifra.2`, "pettirossi");
    const suya = l.pistaDe(`206.0s torre.lineUpWait@${ECHO}-cifra.0-cifra.2`, "pettirossi");
    expect(l.mismaPista(tuya, suya)).toBe(true);
  });

  it("las paralelas son dos pistas, y la 03L y la 21R son la misma", () => {
    const l = libroDePermisos();
    const de = (f) => l.pistaDe(f, "gran-canaria");
    const l03 = de(`1.0s torre.canario.clearedLand.L@${ECHO}-cifra.0-cifra.3`);
    const r03 = de(`1.0s torre.canario.clearedLand.R@${KILO}-cifra.0-cifra.3`);
    const r21 = de(`1.0s torre.canario.lineUpWait.R@${KILO}-cifra.2-cifra.1`);
    const castellano = de(`1.0s torre.canario.aterrizar.L@${YO}-cifra.es.0-cifra.es.3`);
    expect(l.mismaPista(l03, r03)).toBe(false);
    expect(l.mismaPista(l03, r21)).toBe(true);
    expect(l.mismaPista(castellano, l03)).toBe(true);
    expect(l.mismaPista(castellano, r03)).toBe(false);
  });

  it("y sin lado en una de las dos, se da por la misma: no se afloja", () => {
    const l = libroDePermisos();
    const sinLado = l.pistaDe(`1.0s torre.canario.clearedLand@${ECHO}`, "gran-canaria");
    const conLado = l.pistaDe(`1.0s torre.canario.clearedLand.R@${YO}-cifra.0-cifra.3`, "gran-canaria");
    expect(l.mismaPista(sinLado, conLado)).toBe(true);
    // Pero en otro campo, no.
    expect(l.mismaPista(sinLado, l.pistaDe(`1.0s torre.canario.clearedLand@${YO}`, "tenerife-norte"))).toBe(false);
  });

  it("y al volver a un campo, su frecuencia empieza de cero, como en el juego", () => {
    const l = libroDePermisos();
    l.campo("lanzarote");
    l.oir(`100.0s torre.canario.clearedLand@${ECHO}-cifra.0-cifra.3`, "lanzarote", false);
    l.campo("fuerteventura");
    l.campo("lanzarote");
    expect(l.conLaTuya(`900.0s torre.canario.clearedLand@${YO}-cifra.0-cifra.3`, "lanzarote")).toEqual([]);
  });

  it("y quedarse en el mismo campo no olvida nada", () => {
    const l = libroDePermisos();
    l.campo("lanzarote");
    l.oir(`100.0s torre.canario.clearedLand@${ECHO}-cifra.0-cifra.3`, "lanzarote", false);
    l.campo("lanzarote");
    expect(l.conLaTuya(`110.0s torre.canario.clearedLand@${YO}-cifra.0-cifra.3`, "lanzarote")).toHaveLength(1);
  });

  it("va a la página como texto: no usa nada de fuera de la función", () => {
    const enLaPagina = new Function(`return (${libroDePermisos.toString()})();`)();
    enLaPagina.oir(`1.0s torre.clearedLand@${ECHO}`, "pettirossi", false);
    expect(enLaPagina.conLaTuya(`2.0s torre.aterrizar@${YO}`, "pettirossi")).toHaveLength(1);
  });
});

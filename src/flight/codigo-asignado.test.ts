/**
 * **El código que asigna el control en la autorización** (H186, #83 y #93):
 * va en el «cleared to» de los vuelos de línea, no es de los reservados, se
 * colaciona con el distintivo al final y el transpondedor lo marca rueda a
 * rueda; el 7600 y el 7700 mandan encima mientras duran y, al acabar, vuelve
 * el asignado y no el de conspicuidad. Las fuentes, en la cabecera de
 * `transpondedor.ts` y en el ADR 0014, enmienda H186.
 */
import { describe, expect, it } from "vitest";
import juego from "../game.ts?raw";
import guion from "../../scripts/frases-para-grabar.mjs?raw";
import { CODIGO_SIN_RADIO } from "./fallo-de-radio";
import {
  autorizacionConCodigo,
  CADA_RUEDA,
  CODIGO_DE_EMERGENCIA,
  codigoAsignado,
  codigoDelVuelo,
  codigoMarcando,
  COLACION_DE_LA_AUTORIZACION,
  elTranspondedor,
  PIEZA_SQUAWK,
  RESERVADOS,
  squawkEnRadio,
} from "./transpondedor";

/** El cuerpo de un método de `game.ts`, de su firma a la llave que lo cierra. */
function cuerpoDe(firma: RegExp): string {
  const m = firma.exec(juego);
  if (!m) return "";
  let hondo = 0;
  const desde = juego.indexOf("{", m.index + m[0].length - 1);
  for (let i = desde; i < juego.length; i++) {
    if (juego[i] === "{") hondo++;
    else if (juego[i] === "}" && --hondo === 0) return juego.slice(desde, i + 1);
  }
  return "";
}

/** Muchas semillas distintas, como indicativos y tramos distintos. */
const SEMILLAS = Array.from({ length: 400 }, (_, i) => `ZPA${i}|tenerife-norte>la-palma${i % 7}`);

describe("el código que asigna el control", () => {
  it("en Paraguay, de la serie doméstica del AIP: 1401-1477 y 1601-1677 (ENR 1.6-2, 2.1)", () => {
    for (const s of SEMILLAS) {
      const c = codigoAsignado("py", false, s);
      const n = parseInt(c, 8);
      expect((n > 0o1400 && n <= 0o1477) || (n > 0o1600 && n <= 0o1677), c).toBe(true);
    }
  });

  it("y a otro país, de la internacional: 5401-5477 y 7101-7177", () => {
    for (const s of SEMILLAS) {
      const n = parseInt(codigoAsignado("py", true, s), 8);
      expect((n > 0o5400 && n <= 0o5477) || (n > 0o7100 && n <= 0o7177)).toBe(true);
    }
  });

  it("en España, sin serie publicada, del 3001 al 6777, lejos de los bloques de los reservados", () => {
    for (const pais of ["es", "inventado"] as const)
      for (const s of SEMILLAS) {
        const c = codigoAsignado(pais, false, s);
        expect(["3", "4", "5", "6"], c).toContain(c[0]);
      }
  });

  it("ninguno es reservado ni acaba en 00, y todos son cuatro cifras del 0 al 7", () => {
    for (const r of ["7500", "7600", "7700", "2000", "7000", "1200", "0000"]) expect(RESERVADOS.has(r)).toBe(true);
    for (const pais of ["es", "py", "inventado"] as const)
      for (const internacional of [false, true])
        for (const s of SEMILLAS) {
          const c = codigoAsignado(pais, internacional, s);
          expect(c).toMatch(/^[0-7]{4}$/);
          expect(c.endsWith("00"), c).toBe(false);
          expect(RESERVADOS.has(c), c).toBe(false);
        }
  });

  it("el mismo vuelo, el mismo código; vuelos distintos, códigos distintos", () => {
    expect(codigoAsignado("es", false, "ZPARS|tenerife-norte>la-palma")).toBe(
      codigoAsignado("es", false, "ZPARS|tenerife-norte>la-palma"),
    );
    expect(new Set(SEMILLAS.map((s) => codigoAsignado("es", false, s))).size).toBeGreaterThan(100);
  });
});

describe("dicho en la autorización y colacionado", () => {
  it("«squawk» y las cuatro cifras una a una, con las piezas que ya tiene cada voz", () => {
    expect(squawkEnRadio("4521")).toEqual({
      escrito: "squawk 4521",
      dicho: "squawk four five two one",
      piezas: `${PIEZA_SQUAWK} cifra.4 cifra.5 cifra.2 cifra.1`,
    });
    expect(squawkEnRadio("4581")).toBeNull();
    expect(squawkEnRadio("452")).toBeNull();
  });

  it("el código detrás del límite, y la colación con la autorización, el código y el distintivo al final", () => {
    const letras = { c1: "fonetico.zulu", c2: "fonetico.papa" };
    const a = autorizacionConCodigo(
      "Zulu Papa, cleared to La Palma",
      { dicho: "La Palma", pieza: "destino.la-palma" },
      "4521",
      "Zulu Papa",
      letras,
    )!;
    expect(a.texto).toBe("Zulu Papa, cleared to La Palma, squawk 4521");
    expect(a.dicho).toBe("Zulu Papa, cleared to La Palma, squawk four five two one");
    expect(a.colacion.texto).toBe("Cleared to La Palma, squawk 4521, Zulu Papa");
    expect(a.colacion.dicho).toBe("cleared to La Palma, squawk four five two one, Zulu Papa");
    expect(a.colacion.relleno).toEqual({ destino: "destino.la-palma", squawk: a.squawk, ...letras });
  });

  it("en el juego: solo en el «cleared to» de los de línea, y la tira escribe las dos", () => {
    const ruta = cuerpoDe(/private autorizarLaRuta\(\): void /);
    expect(ruta).toMatch(/conCifras && conPasaje\(this\.aircraft\.mass\)\) this\.autorizarConSuCodigo\(destino\)/);
    const cuerpo = cuerpoDe(/private autorizarConSuCodigo\(destino: DestinoEnRadio\): void /);
    expect(cuerpo).toContain('this.deTorre("torre.clearedTo", yo, destino)');
    expect(cuerpo).toContain("this.hud.radio(a.texto, undefined, true);");
    expect(cuerpo).toContain("this.hud.radio(a.colacion.texto, undefined, true);");
    expect(cuerpo).toContain("this.quienVuela.decir(a.colacion.dicho, COLACION_DE_LA_AUTORIZACION");
    expect(cuerpo).toContain("this.ponerElCodigo(codigo);");
  });

  it("las piezas nuevas esperan su toma al final del guion: «squawk» en las tres voces y la colación", () => {
    const desde = guion.indexOf("const DE_LA_AUTORIZACION_CON_SU_CODIGO");
    expect(desde).toBeGreaterThan(guion.indexOf("const DE_LA_BAJADA"));
    const tramo = guion.slice(desde);
    for (const voz of ["torre", "torre-canarias", "comandante"]) expect(tramo).toContain(`["${voz}", PIEZA_SQUAWK`);
    expect(tramo).toContain('"piloto.solo.clearedTo"');
    // Y la receta que las monta, escrita en su cabecera para ponerla al grabar.
    expect(guion).toContain(`"${COLACION_DE_LA_AUTORIZACION}":`);
  });
});

describe("el transpondedor lo pone, y vuelve a él", () => {
  it("el asignado es el código del vuelo, en España y en Paraguay, con torre o sin ella", () => {
    for (const pais of ["es", "py", "inventado"] as const)
      for (const controlado of [true, false]) expect(codigoDelVuelo(pais, controlado, "4521")).toBe("4521");
  });

  it("se marca rueda a rueda desde el 2000, como el 7600", () => {
    expect(codigoMarcando("2000", "4521", 0)).toBe("4000");
    expect(codigoMarcando("2000", "4521", CADA_RUEDA)).toBe("4500");
    expect(codigoMarcando("2000", "4521", 2 * CADA_RUEDA)).toBe("4520");
    expect(codigoMarcando("2000", "4521", 3 * CADA_RUEDA)).toBe("4521");
    const puesto = { codigo: "4521", desde: 10, antes: "2000" };
    expect(elTranspondedor("4521", puesto, 20, "STBY")).toEqual({ codigo: "4521", modo: "STBY", especial: false });
  });

  it("el 7600 y el 7700 mandan encima mientras duran, y al acabar vuelve el asignado, no el de conspicuidad", () => {
    for (const especial of [CODIGO_SIN_RADIO, CODIGO_DE_EMERGENCIA]) {
      const encima = { codigo: especial, desde: 100, antes: "4521" };
      expect(elTranspondedor("4521", encima, 110, "ALT")).toMatchObject({ codigo: especial, especial: true });
      // Al acabar: el del vuelo, marcado desde el especial.
      const vuelve = { codigo: codigoDelVuelo("es", true, "4521"), desde: 200, antes: especial };
      expect(elTranspondedor("4521", vuelve, 210, "ALT")).toEqual({ codigo: "4521", modo: "ALT", especial: false });
    }
  });

  it("en el juego: el código del vuelo lleva el asignado, y al quitar un especial vuelve a él rueda a rueda", () => {
    expect(cuerpoDe(/private elCodigoDelVuelo\(\): string /)).toContain("this.codigoDelControl");
    expect(cuerpoDe(/private quitarElCodigo\(codigo: string\): void /)).toContain(
      "this.ponerElCodigo(this.elCodigoDelVuelo());",
    );
    expect(cuerpoDe(/private devolverLaRadio\(\): void /)).toContain("this.quitarElCodigo(CODIGO_SIN_RADIO);");
    expect(cuerpoDe(/private empezarUnVueloNuevo\(\): void /)).toContain("this.codigoDelControl = null;");
  });
});

/**
 * La comprobación del banco del vuelo entero que mira si lo que la torre te da
 * se oyó, y si la instructora explica una autorización que no sonó. Ver
 * `torre-perdida.mjs`.
 */
import { describe, expect, it } from "vitest";
import { laTorreDelVuelo, miIndicativo } from "./torre-perdida.mjs";

const ZP = "fonetico.zulu-fonetico.papa-fonetico.alfa-fonetico.romeo-fonetico.sierra";
const EC = "fonetico.echo-fonetico.charlie-fonetico.oscar-fonetico.kilo-fonetico.foxtrot";
const sin = (clave) => String(clave).replace(/@.*$/, "");
// El relleno de la bajada, con sus espacios, como lo apunta la boca.
const BAJADA = `torre.canario.descendTo@${ZP}-altura.miles.2 altura.cientos.5 altura.feet-reglaje.qnh cifra.1 cifra.0 cifra.1 cifra.3`;

/*
 * Lo que apuntó la boca en la medida de la H201 —Lanzarote a Fuerteventura con
 * el JAZ 60 y la ruta, a ×4—: la bajada de la torre echada de la cola a los
 * 459,1 s y el QNH contado a los 466,5 s.
 */
const DE_FUERTEVENTURA = {
  caducadas: [
    { t: 494.1, clave: "comandante.descenso@x", hablaba: "vuelo.porque.adsbConCifras", sonaron: [], espero: 35, aguantaba: 30000 },
  ],
  descartes: [
    `11.7s piloto.colacionAutorizacion@destino.fuerteventura-${ZP}: caducó esperando`,
    `459.1s piloto.colacionBajada@altura.miles.2 altura.cientos.5-${ZP}: no cabía en la cola`,
    `459.1s ${BAJADA}: no cabía en la cola`,
    `712.7s torre.canario.clearedLand@${ZP}-viento: ya no es verdad`,
  ],
  habladas: [
    `0.0s vuelo.nuestroAvion@${ZP}`,
    `6.2s torre.canario.destino@${ZP}-destino.fuerteventura`,
    `124.0s torre.canario.goAround@${EC}`,
    `291.2s torre.canario.relevo@${ZP}-cifra.1`,
    "299.0s vuelo.radio.comCambiada",
    "466.5s vuelo.radio.bajadaConQnh",
    `509.2s torre.canario.clearedApproach@${ZP}-rnp`,
  ],
};

describe("lo que la torre te da, y si se oyó", () => {
  it("con lo que apuntó la boca en Fuerteventura, la bajada es un fallo, y el QNH que la explicaba también", () => {
    const torre = laTorreDelVuelo(DE_FUERTEVENTURA);
    expect(torre.yo).toBe(ZP);
    expect(torre.sinSitio.map((d) => sin(d.clave))).toEqual(["torre.canario.descendTo"]);
    expect(torre.porReloj).toEqual([]);
    // El permiso de aterrizar que se retiró al dejar la final tiene su motivo.
    expect(torre.conMotivo.map((d) => sin(d.clave))).toEqual(["torre.canario.clearedLand"]);
    expect(torre.sinLoQueExplica).toEqual([
      { t: 466.5, clave: "vuelo.radio.bajadaConQnh", torre: BAJADA },
    ]);
  });

  it("por reloj también, y lo de otro avión o lo informativo no cuenta", () => {
    const torre = laTorreDelVuelo({
      caducadas: [
        { t: 324.9, clave: `torre.canario.climbTo@${ZP}-altura`, hablaba: "vuelo.radio.comCambiada", sonaron: [], espero: 14.1, aguantaba: 12000 },
        { t: 251.4, clave: `torre.canario.pirep.ligera@${ZP}`, hablaba: "nadie", sonaron: [], espero: 12.1, aguantaba: 12000 },
        { t: 130, clave: `torre.canario.lineUpWait@${EC}`, hablaba: "nadie", sonaron: [], espero: 12.1, aguantaba: 12000 },
      ],
      descartes: [],
      habladas: [`0.0s vuelo.nuestroAvion@${ZP}`, `318.2s torre.canario.subir@${ZP}`, "324.9s vuelo.otraAlturaDeLaTorre"],
    });
    expect(torre.porReloj.map((c) => sin(c.clave))).toEqual(["torre.canario.climbTo"]);
    // La altura se oyó en castellano: la instructora explica algo que sonó.
    expect(torre.sinLoQueExplica).toEqual([]);
  });

  it("con el arreglo: oída la bajada antes de su QNH, y sin voz de la torre no se le pide nada a la explicación", () => {
    const oida = laTorreDelVuelo({
      caducadas: [],
      descartes: [],
      habladas: [`0.0s vuelo.nuestroAvion@${ZP}`, `460.0s ${BAJADA}`, "481.0s vuelo.radio.bajadaConQnh"],
    });
    expect(oida.sinSitio).toEqual([]);
    expect(oida.sinLoQueExplica).toEqual([]);
    // Sin voz, la autorización está en la tira: lo que se explica es eso.
    const sinVoz = laTorreDelVuelo({ habladas: ["481.0s vuelo.radio.bajadaConQnh"] });
    expect(sinVoz.sinLoQueExplica).toEqual([]);
  });

  it("el indicativo sale de la matrícula que dice la instructora", () => {
    expect(miIndicativo([`0.0s vuelo.nuestroAvion@${ZP}`])).toBe(ZP);
    expect(miIndicativo([])).toBeNull();
  });
});

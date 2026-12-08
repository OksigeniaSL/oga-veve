/**
 * La comprobación del banco del vuelo entero que mira si la colación de quien
 * vuela se oyó. Ver `colaciones-perdidas.mjs`.
 */
import { describe, expect, it } from "vitest";
import { colacionesDelVuelo, sinRelleno } from "./colaciones-perdidas.mjs";

/*
 * Lo que apuntó la boca en la medida de la H201 —Lanzarote a Fuerteventura con
 * el JAZ 60 y la ruta, a ×4—: cinco colaciones pedidas y ninguna oída.
 */
const ZP = "fonetico.zulu-fonetico.papa-fonetico.alfa-fonetico.romeo-fonetico.sierra";
const DE_FUERTEVENTURA = {
  caducadas: [
    { t: 11.7, clave: `piloto.colacionAutorizacion@destino.fuerteventura-squawk-${ZP}`, hablaba: "vuelo.nuestroAvion@zp", sonaron: ["torre.canario.destino@zp"], espero: 8.7, aguantaba: 4000 },
    { t: 299, clave: `piloto.colacion@cifra.1 cifra.2 cifra.9-${ZP}`, hablaba: "nadie", sonaron: ["torre.canario.relevo@zp"], espero: 8.5, aguantaba: 4000 },
    { t: 494.1, clave: "comandante.descenso@x", hablaba: "vuelo.porque.adsbConCifras", sonaron: [], espero: 35, aguantaba: 30000 },
    { t: 517.2, clave: `piloto.colacionAproximacion@rnp-${ZP}`, hablaba: "torre.canario.clearedApproach@zp", sonaron: ["torre.canario.clearedApproach@zp"], espero: 8.1, aguantaba: 4000 },
    { t: 675.2, clave: `piloto.colacion@cifra.1 cifra.1 cifra.8-${ZP}`, hablaba: "vuelo.comoSeAterriza.helice", sonaron: [], espero: 5.3, aguantaba: 4000 },
    { t: 689, clave: "vuelo.pediFlaps", hablaba: "torre.canario.relevo@zp", sonaron: [], espero: 8.3, aguantaba: 4000 },
  ],
  descartes: [
    `11.7s piloto.colacionAutorizacion@destino.fuerteventura-squawk-${ZP}: caducó esperando`,
    `459.1s piloto.colacionBajada@altura-qnh-${ZP}: no cabía en la cola`,
    `459.1s torre.canario.descendTo@${ZP}-altura-qnh: no cabía en la cola`,
    `712.7s torre.canario.clearedLand@${ZP}: ya no es verdad`,
  ],
  habladas: [`6.2s torre.canario.destino@${ZP}`, `291.2s torre.canario.relevo@${ZP}`, "299.0s vuelo.radio.comCambiada"],
};

describe("la colación de quien vuela, y si se oyó", () => {
  it("con lo que apuntó la boca en Fuerteventura, las cinco son un fallo", () => {
    const col = colacionesDelVuelo(DE_FUERTEVENTURA);
    expect(col.oidas).toEqual([]);
    expect(col.porReloj.map((c) => sinRelleno(c.clave))).toEqual([
      "piloto.colacionAutorizacion",
      "piloto.colacion",
      "piloto.colacionAproximacion",
      "piloto.colacion",
    ]);
    expect(col.sinSitio.map((d) => sinRelleno(d.clave))).toEqual(["piloto.colacionBajada"]);
    // Ni el anuncio de la comandante ni el «bajá los flaps» son colaciones.
    expect(col.conMotivo).toEqual([]);
  });

  it("y con el arreglo: oídas, y las que se cayeron con un motivo de los buenos no fallan", () => {
    const col = colacionesDelVuelo({
      caducadas: [],
      descartes: [
        `459.1s torre.canario.descendTo@${ZP}: no cabía en la cola`,
        `459.1s piloto.colacionBajada@altura-qnh-${ZP}: no sonó lo que colaciona`,
        `720.0s piloto.colacionAproximacion@rnp-${ZP}: ya no es verdad`,
      ],
      habladas: [`19.8s piloto.colacionAutorizacion@destino.fuerteventura-${ZP}`, `300.0s piloto.colacion@cifra.1-${ZP}`],
    });
    expect(col.oidas.map((h) => sinRelleno(h.replace(/^[\d.]+s /, "")))).toEqual([
      "piloto.colacionAutorizacion",
      "piloto.colacion",
    ]);
    expect(col.porReloj).toEqual([]);
    expect(col.sinSitio).toEqual([]);
    expect(col.conMotivo.map((d) => `${sinRelleno(d.clave)}: ${d.porque}`)).toEqual([
      "piloto.colacionBajada: no sonó lo que colaciona",
      "piloto.colacionAproximacion: ya no es verdad",
    ]);
  });

  it("las cuatro claves, y nada más del piloto", () => {
    const col = colacionesDelVuelo({
      habladas: [
        "1.0s piloto.colacion",
        "2.0s piloto.colacionAutorizacion@x",
        "3.0s piloto.colacionBajada@x",
        "4.0s piloto.colacionAproximacion@x",
        "5.0s piloto.solo.decimal",
        "6.0s piloto.colacionDeOtraCosa@x",
      ],
    });
    expect(col.oidas).toHaveLength(4);
  });

  /*
   * La clave lleva espacios en su relleno, y con ellos el descarte no se leía:
   * la colación de la bajada que no cupo en la cola de la H201 no salía (H205).
   */
  it("y lee el descarte con los espacios del relleno", () => {
    const col = colacionesDelVuelo({
      descartes: [
        "459.1s piloto.colacionBajada@altura.miles.2 altura.cientos.5 altura.feet-reglaje.qnh cifra.1-zp: no cabía en la cola",
      ],
    });
    expect(col.sinSitio.map((d) => sinRelleno(d.clave))).toEqual(["piloto.colacionBajada"]);
  });
});

/**
 * La comprobación del banco del vuelo entero que cruza los pasos que la
 * cadena da por hablados con lo que se oyó. Ver `pasos-hablados.mjs`.
 */
import { describe, expect, it } from "vitest";
import { pasosSinOir } from "./pasos-hablados.mjs";

/*
 * Lanzarote a Fuerteventura con el JAZ 60 en Taguató, la ronda del 08-12-2026:
 * los pasos tal como los apuntó la cadena, y lo que dijo la instructora en el
 * vuelo entero, tal como lo oyó el banco. La cota, el frenar y la senda no están.
 */
const CONSEJOS_DE_FUERTEVENTURA = [
  "paso subida: subir (140 kt) → la torre",
  "paso crucero: crucero (215 kt) → vuelo.paso.crucero",
  "paso descenso: bajar (215 kt) → vuelo.paso.bajarConAutomatico",
  "paso cota: cota (215 kt) → vuelo.paso.cotaAlMar",
  "paso velocidad:terminal:llegada: frenar (155 kt) → vuelo.paso.frenarGas",
  "paso flaps:1: flaps (130 kt) → vuelo.paso.flaps1",
  "consejo frenar (rapido, marca, final) → vuelo.pediFlaps",
  "paso final: senda (110 kt) → vuelo.paso.senda",
];
const OIDAS_EN_FUERTEVENTURA = [
  "vuelo.nuestroAvion",
  "vuelo.rodando",
  "explica.gs-rodaje.presenta",
  "vuelo.flapsParaDespegar",
  "vuelo.esperando",
  "vuelo.flapsDeDespeguePuestos",
  "vuelo.compensadorParaDespegar",
  "vuelo.compensadorDeDespeguePuesto",
  "vuelo.remontar",
  "vuelo.alineando",
  "vuelo.despegando",
  "vuelo.comprometido",
  "vuelo.rotar",
  "vuelo.enVueloDestino",
  "vuelo.meteElTren",
  "explica.td.presenta",
  "vuelo.trafico.detras",
  "vuelo.porque.nudos",
  "vuelo.aire.frio",
  "vuelo.tonoDeAltitudCerca",
  "vuelo.aire.bolsa",
  "vuelo.paso.crucero",
  "vuelo.aire.cruceroConCifras",
  "vuelo.paso.bajarConAutomatico",
  "vuelo.aire.oidos",
  "vuelo.porque.esterilConCifras",
  "vuelo.inicioDeLaAproximacion",
  "vuelo.porque.satelitesConCifras",
  "vuelo.porque.rampaConCifras",
  "vuelo.altitudDeTransicion",
  "vuelo.paso.flaps1",
  "vuelo.comoSeAterriza.helice",
  "vuelo.pediFlaps",
  "explica.senda.presenta",
  "vuelo.aves.porQueSubir",
  "vuelo.final",
  "vuelo.minimos",
  "vuelo.yaPodesTocar",
  "vuelo.narizYQuitaElGas",
  "vuelo.aterrizado",
  "vuelo.abandonando",
  "gafas.ganadas",
  "explica.sello.veve.texto",
  "explica.sello.nanduti.texto",
  "vuelo.aPlataforma",
  "vuelo.flapsArribaAlSalir",
  "vuelo.despues.luces",
  "vuelo.despues.transpondedor",
  "explica.sello.chipa-volandera.texto",
  "senalero.frenos",
  "vuelo.cortaMotores.varios",
];

describe("los pasos que la cadena da por hablados", () => {
  it("con la traza de Fuerteventura, la cota y el frenar salen sin oírse y sin motivo", () => {
    const pasos = pasosSinOir({ consejos: CONSEJOS_DE_FUERTEVENTURA, oidas: OIDAS_EN_FUERTEVENTURA });
    expect(pasos.filter((p) => p.estado === "perdido").map((p) => p.clave)).toEqual([
      "vuelo.paso.cotaAlMar",
      "vuelo.paso.frenarGas",
      // Y la senda, que tampoco sonó: «explica.senda.presenta» es otra frase.
      "vuelo.paso.senda",
    ]);
    // Lo que no habla no cuenta: «la torre», «el cuadro», «cabina».
    expect(pasos.some((p) => p.escalon === "subida")).toBe(false);
    // Ni los consejos, que no son pasos.
    expect(pasos.some((p) => p.clave === "vuelo.pediFlaps")).toBe(false);
  });

  it("con lo que apunta el juego, lo que le pasó a cada voz manda sobre lo oído", () => {
    const pasosHablados = [
      { escalon: "cota", clave: "vuelo.paso.cotaAlMar", que: "pide", t: 966, altura: 4540 },
      { escalon: "cota", clave: "vuelo.paso.cotaAlMar", que: "se-cae", porque: "caducó esperando", t: 975, altura: 4470 },
      {
        escalon: "velocidad:terminal:llegada",
        clave: "vuelo.paso.frenarGas",
        que: "pide",
        t: 1178,
        altura: 2925,
      },
      {
        escalon: "velocidad:terminal:llegada",
        clave: "vuelo.paso.frenarGas",
        que: "se-cae",
        porque: "ya no es verdad",
        t: 1190,
        altura: 2850,
      },
      { escalon: "flaps:1", clave: "vuelo.paso.flaps1", que: "pide", t: 1594, altura: 1233 },
      { escalon: "flaps:1", clave: "vuelo.paso.flaps1", que: "suena", t: 1594, altura: 1233 },
    ];
    const pasos = pasosSinOir({
      consejos: CONSEJOS_DE_FUERTEVENTURA.slice(3, 6),
      oidas: [],
      pasosHablados,
    });
    expect(pasos.map((p) => [p.clave, p.estado, p.porque])).toEqual([
      // Caducar esperando turno no es un motivo: lo que dice un paso vale hasta el siguiente.
      ["vuelo.paso.cotaAlMar", "perdido", "se-cae: caducó esperando"],
      ["vuelo.paso.frenarGas", "motivo", "ya no es verdad"],
      ["vuelo.paso.flaps1", "oido", undefined],
    ]);
  });

  it("un paso pedido que no dejó rastro de lo que le pasó, perdido", () => {
    const pasos = pasosSinOir({
      consejos: ["paso cota: cota (215 kt) → vuelo.paso.cotaAlMar"],
      oidas: [],
      pasosHablados: [{ escalon: "cota", clave: "vuelo.paso.cotaAlMar", que: "pide", t: 966, altura: 4540 }],
    });
    expect(pasos).toEqual([
      expect.objectContaining({ estado: "perdido", porque: "sin rastro" }),
    ]);
  });
});

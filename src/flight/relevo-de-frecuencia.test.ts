/**
 * El relevo con la frecuencia de su AIP, dicha como manda el Anexo 10, y quien
 * vuela que la colaciona en el peldaño que toca (H174).
 */

import { describe, expect, it } from "vitest";
import {
  COLACION,
  DECIMAL,
  colacionDelRelevo,
  frecuenciaDelRelevo,
  frecuenciaEnRadio,
  relevoEnFraseologia,
} from "./relevo-de-frecuencia";
import { RADIO } from "../world/frecuencias-publicadas";
import { recetaDe, type Manifiesto } from "../audio/banco-de-voz";
import fuenteDelJuego from "../game.ts?raw";
import frases from "../../docs/voces/frases.json";

const cifra = (f: ReturnType<typeof frecuenciaDelRelevo>) => f?.cifra ?? null;

describe("la frecuencia de cada relevo, la de su AIP", () => {
  it("salida y aproximación, el APP del AD 2.18 de su campo", () => {
    // AD 2-GCXO-9: Tenerife Norte APP 124.800; AD 2-GCLA-8: Canarias APP 126.100.
    expect(cifra(frecuenciaDelRelevo("salida", { salida: "GCXO", aqui: "GCXO" }))).toBe("124.800");
    expect(cifra(frecuenciaDelRelevo("aproximacion", { salida: "GCXO", aqui: "GCLA" }))).toBe("126.100");
    // AD 2.1-7: Asunción Aproximación 119.7; AD 2.2-8: Guaraní Aproximación 119.3, la primaria.
    expect(cifra(frecuenciaDelRelevo("salida", { salida: "SGAS", aqui: "SGAS" }))).toBe("119.7");
    expect(cifra(frecuenciaDelRelevo("aproximacion", { salida: "SGAS", aqui: "SGES" }))).toBe("119.3");
    // La de salida es la del campo de salida, aunque el montado sea otro.
    expect(cifra(frecuenciaDelRelevo("salida", { salida: "GCTS", aqui: "GCXO" }))).toBe("127.700");
  });

  it("torre, la del campo al que se llega, la misma que rotula la carta", () => {
    expect(cifra(frecuenciaDelRelevo("torre", { salida: "GCXO", aqui: "GCLA" }))).toBe("118.900");
    expect(cifra(frecuenciaDelRelevo("torre", { salida: "SGES", aqui: "SGAS" }))).toBe("118.1");
    // Los Rodeos solo publica una de torre y viene marcada «Secundaria»: es ésa.
    expect(cifra(frecuenciaDelRelevo("torre", { salida: "GCLA", aqui: "GCXO" }))).toBe("118.700");
    expect(cifra(frecuenciaDelRelevo("torre", { salida: "GCLP", aqui: "GCFV" }))).toBe("118.475");
  });

  it("control: el ACC Asunción en Paraguay; en Canarias el AIP no dice el sector, y va sin cifra", () => {
    // SGAS AD 2.1-7: «ACC Asunción Control 128.4 MHZ ER».
    expect(cifra(frecuenciaDelRelevo("control", { salida: "SGES", aqui: "SGES" }))).toBe("128.4");
    expect(frecuenciaDelRelevo("control", { salida: "GCXO", aqui: "GCXO" })).toBeNull();
    expect(frecuenciaDelRelevo("control", { salida: "LEMD", aqui: "LEMD" })).toBeNull();
  });

  it("sin frecuencia publicada, sin cifra", () => {
    // Encarnación no publica APP; Concepción contesta como AFIS; Ayolas no publica nada.
    expect(frecuenciaDelRelevo("aproximacion", { salida: "SGAS", aqui: "SGEN" })).toBeNull();
    expect(frecuenciaDelRelevo("torre", { salida: "SGAS", aqui: "SGCO" })).toBeNull();
    expect(frecuenciaDelRelevo("torre", { salida: "SGAS", aqui: "SGAY" })).toBeNull();
    expect(frecuenciaDelRelevo("salida", { salida: null, aqui: null })).toBeNull();
    expect(frecuenciaDelRelevo("tierra", { salida: "GCXO", aqui: "GCXO" })).toBeNull();
  });

  it("y cada una que sale está publicada en su campo, con su fuente", () => {
    for (const oaci of Object.keys(RADIO))
      for (const ahora of ["salida", "aproximacion", "torre", "control"] as const) {
        const f = frecuenciaDelRelevo(ahora, { salida: oaci, aqui: oaci });
        if (!f) continue;
        const todas = Object.values(RADIO).flatMap((r) =>
          r.servicios.flatMap((s) => s.frecuencias.map((x) => x.cifra)),
        );
        expect(todas, `${oaci} ${ahora}`).toContain(f.cifra);
        expect(f.fuente.length, `${oaci} ${ahora}`).toBeGreaterThan(0);
      }
  });
});

describe("la frecuencia dicha cifra a cifra (Anexo 10, vol. II, 5.2.1.7.3.4; SERA.14035)", () => {
  const torre = DECIMAL.torre;

  it("con canales de 8,33 kHz, las seis cifras salvo quinta y sexta cero", () => {
    expect(frecuenciaEnRadio({ cifra: "124.800", seisCifras: true }, torre)).toEqual({
      dicho: "one two four decimal eight",
      piezas: `cifra.1 cifra.2 cifra.4 ${torre} cifra.8`,
    });
    expect(frecuenciaEnRadio({ cifra: "125.350", seisCifras: true }, torre)?.dicho).toBe(
      "one two five decimal three five zero",
    );
    expect(frecuenciaEnRadio({ cifra: "118.475", seisCifras: true }, torre)?.dicho).toBe(
      "one one eight decimal four seven five",
    );
    expect(frecuenciaEnRadio({ cifra: "118.705", seisCifras: true }, torre)?.dicho).toBe(
      "one one eight decimal seven zero five",
    );
    // Los ejemplos del Anexo: 118,000 y 118,005.
    expect(frecuenciaEnRadio({ cifra: "118.000", seisCifras: true }, torre)?.dicho).toBe(
      "one one eight decimal zero",
    );
    expect(frecuenciaEnRadio({ cifra: "118.005", seisCifras: true }, torre)?.dicho).toBe(
      "one one eight decimal zero zero five",
    );
  });

  it("con todos a 25 kHz, cinco, y cuatro si la quinta y la sexta son cero; el 9 es «niner»", () => {
    expect(frecuenciaEnRadio({ cifra: "119.7", seisCifras: false }, torre)).toEqual({
      dicho: "one one niner decimal seven",
      piezas: `cifra.1 cifra.1 cifra.9 ${torre} cifra.7`,
    });
    expect(frecuenciaEnRadio({ cifra: "118.025", seisCifras: false }, torre)?.dicho).toBe(
      "one one eight decimal zero two",
    );
  });

  it("España con seis, Paraguay con cinco: lo decide el país del campo", () => {
    expect(frecuenciaDelRelevo("aproximacion", { salida: "GCXO", aqui: "GCHI" })?.seisCifras).toBe(true);
    expect(frecuenciaDelRelevo("salida", { salida: "SGAS", aqui: "SGAS" })?.seisCifras).toBe(false);
    expect(frecuenciaDelRelevo("control", { salida: "SGAS", aqui: "SGAS" })?.seisCifras).toBe(false);
  });

  it("y se monta con la receta del relevo y su hueco que puede ir vacío", () => {
    const manifiesto = {
      recetas: {
        "torre.contactDeparture": [
          "{c1}", "{c2}", "{c3}", "{c4}", "{c5}", "torre.solo.contactDeparture", "{frecuencia?}",
        ],
      },
      piezas: Object.fromEntries(
        [
          "fonetico.echo", "fonetico.charlie", "fonetico.juliett", "fonetico.alfa", "fonetico.zulu",
          "torre.solo.contactDeparture", torre, ...Array.from({ length: 10 }, (_, i) => `cifra.${i}`),
        ].map((p) => [p, { ms: 400 }]),
      ),
    } as unknown as Manifiesto;
    const letras = {
      c1: "fonetico.echo", c2: "fonetico.charlie", c3: "fonetico.juliett", c4: "fonetico.alfa", c5: "fonetico.zulu",
    };
    const f = frecuenciaEnRadio({ cifra: "124.800", seisCifras: true }, torre)!;
    expect(recetaDe(manifiesto, "torre.contactDeparture", { ...letras, frecuencia: f.piezas })?.slice(5)).toEqual([
      "torre.solo.contactDeparture", "cifra.1", "cifra.2", "cifra.4", torre, "cifra.8",
    ]);
    // Sin frecuencia publicada, la misma receta sin cifra: lo que ya está grabado.
    expect(recetaDe(manifiesto, "torre.contactDeparture", letras)?.slice(5)).toEqual([
      "torre.solo.contactDeparture",
    ]);
  });
});

describe("quien vuela colaciona", () => {
  const letras = { c1: "fonetico.echo", c2: "fonetico.charlie", c3: "fonetico.juliett", c4: "fonetico.alfa", c5: "fonetico.zulu" };
  const yo = "Echo Charlie Juliett Alfa Zulu";

  it("la frecuencia nueva y el distintivo al final (R10 5.2.1.9.2.2; SERA.8015(e)(1)(iii))", () => {
    const f = frecuenciaDelRelevo("salida", { salida: "GCXO", aqui: "GCXO" });
    const c = colacionDelRelevo(f, yo, letras);
    expect(c.texto).toBe(`124.800, ${yo}`);
    expect(c.dicho).toBe(`one two four decimal eight, ${yo}`);
    expect(c.relleno).toEqual({
      ...letras,
      frecuencia: `cifra.1 cifra.2 cifra.4 ${DECIMAL.quienVuela} cifra.8`,
    });
  });

  it("sin cifra que colacionar, acusa recibo con su distintivo (SERA.14075(a)(1))", () => {
    const c = colacionDelRelevo(null, yo, letras);
    expect(c).toEqual({ texto: yo, dicho: yo, relleno: letras });
  });

  it("solo desde el peldaño que habla en fraseología: Taguató y cabina, no los dos de abajo", () => {
    expect(relevoEnFraseologia("numeric")).toBe(true);
    expect(relevoEnFraseologia("full")).toBe(true);
    expect(relevoEnFraseologia("pictorial")).toBe(false);
    expect(relevoEnFraseologia("none")).toBe(false);
  });

  it("el juego lo pide así: la torre con su cifra y quien vuela detrás, por su boca", () => {
    const relevo = fuenteDelJuego.slice(fuenteDelJuego.indexOf("private relevoDeFrecuencia("));
    const cuerpo = relevo.slice(0, relevo.indexOf("\n  }\n"));
    // De Taguató para arriba, el relevo con su cifra; abajo, la instructora en casa.
    expect(cuerpo).toMatch(/if \(relevoEnFraseologia\(this\.tier\.instruments\)\) \{\s*this\.relevoConSuCifra\(/);
    expect(cuerpo).toContain('"vuelo.radio.otraFrecuencia"');
    const conCifra = fuenteDelJuego.slice(fuenteDelJuego.indexOf("private relevoConSuCifra("));
    const suyo = conCifra.slice(0, conCifra.indexOf("\n  }\n"));
    expect(suyo).toContain("frecuenciaDelRelevo(ahora");
    // Primero la torre y luego la colación, por la boca de quien vuela.
    expect(suyo.indexOf("this.torre.decir(")).toBeGreaterThan(0);
    expect(suyo.indexOf("this.quienVuela.decir(")).toBeGreaterThan(suyo.lastIndexOf("this.torre.decir("));
    expect(suyo).toContain("this.quienVuela.decir(colacion.dicho, COLACION");
    // Y sin radio, quien vuela tampoco colaciona: se calla con la torre.
    const sinRadio = fuenteDelJuego.slice(fuenteDelJuego.indexOf("private seCallaLaRadio("));
    expect(sinRadio.slice(0, sinRadio.indexOf("\n  }\n"))).toContain("this.quienVuela.callaSalvo = () => false");
  });

  it("y sus piezas y las DECIMAL de las torres están en la lista de grabar", () => {
    const filas = frases as { id: string; voz: string }[];
    const hay = (voz: string, id: string) => filas.some((f) => f.voz === voz && f.id === id);
    expect(hay("torre", DECIMAL.torre)).toBe(true);
    expect(hay("torre-canarias", DECIMAL["torre-canarias"])).toBe(true);
    expect(hay("comandante", DECIMAL.quienVuela)).toBe(true);
    for (let i = 0; i < 10; i++) expect(hay("comandante", `cifra.${i}`), `cifra.${i}`).toBe(true);
    for (const l of ["alfa", "echo", "juliett", "xray", "zulu"])
      expect(hay("comandante", `fonetico.${l}`), l).toBe(true);
    expect(COLACION).toBe("piloto.colacion");
  });
});

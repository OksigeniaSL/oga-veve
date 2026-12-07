/**
 * **Cada relevo dice el distintivo de su AIP** (H180).
 *
 * Al dejar la zona de la torre se oía «contact departure» en todos los campos,
 * y en Canarias no hay ninguna dependencia con ese distintivo: la salida de
 * cada campo es su aproximación, con el suyo en la columna «Call sign» de su
 * AD 2.18. Los distintivos van **copiados aquí de su AIP** y no importados,
 * para que una copia mal hecha en el código no se dé la razón a sí misma.
 */
import { describe, expect, it } from "vitest";
import frases from "../../docs/voces/frases.json";
import manifiestoTorre from "../../data/voces/torre/manifiesto.json";
import manifiestoCanarias from "../../data/voces/torre-canarias/manifiesto.json";
import type { Dependencia } from "./dependencia";
import {
  RELEVO,
  comoSeDiceElRelevo,
  distintivoDelRelevo,
  loQueDiceElRelevo,
  piezaDelDistintivo,
  relevoQueSobra,
  sitioDelDistintivo,
} from "./relevo-de-frecuencia";
import { hablaDe } from "../i18n/habla";
import { RADIO } from "../world/frecuencias-publicadas";
import { destinosDe, oaciDe, SCENARIOS } from "../world/scenarios";

/**
 * La aproximación y la torre de cada campo, del AD 2.18 de su AIP, dichas en
 * inglés: el sitio tal cual lo imprime y el servicio en inglés, como el ENR 2.1
 * de España, «Tenerife Norte Aproximación // Approach». `null`, sin APP.
 */
const DEL_AIP: Record<string, { app: string | null; twr: string }> = {
  // AD 2-GCXO-9; ENR 2.1-13 y 2.1-71.
  GCXO: { app: "Tenerife Norte approach", twr: "Tenerife Norte tower" },
  // AD 2-GCTS-9 y 2-GCTS-10.
  GCTS: { app: "Tenerife Sur approach", twr: "Tenerife Sur tower" },
  // AD 2-GCLP-14; ENR 2.1-68, «Gran Canaria Aproximación».
  GCLP: { app: "Gran Canaria approach", twr: "Gran Canaria tower" },
  // AD 2-GCRR-9, AD 2-GCFV-9, AD 2-GCLA-8 y AD 2-GCHI-8: «Canarias APP».
  GCRR: { app: "Canarias approach", twr: "Lanzarote tower" },
  GCFV: { app: "Canarias approach", twr: "Fuerteventura tower" },
  GCLA: { app: "Canarias approach", twr: "La Palma tower" },
  GCHI: { app: "Canarias approach", twr: "Hierro tower" },
  // AD 2-LEMD-15 y 2-LEMD-16; AD 2-LECU/LEVS-8, sin APP.
  LEMD: { app: "Madrid approach", twr: "Barajas tower" },
  LECU: { app: null, twr: "Cuatro Vientos tower" },
  // AIP Paraguay: SGAS AD 2.1-18, SGES AD 2.2-18 y SGEN AD 2.5-17, sin APP.
  SGAS: { app: "Asunción approach", twr: "Asunción tower" },
  SGES: { app: "Guaraní approach", twr: "Guaraní tower" },
  SGEN: { app: null, twr: "Encarnación tower" },
};

const DEPENDENCIAS: readonly Dependencia[] = ["tierra", "torre", "salida", "tma", "control", "aproximacion"];

describe("cada relevo, con el distintivo de su AIP (H180)", () => {
  it("la salida, la aproximación y la torre de cada campo dicen el de su AD 2.18", () => {
    for (const [oaci, { app, twr }] of Object.entries(DEL_AIP)) {
      expect(loQueDiceElRelevo("salida", oaci), oaci).toBe(app ? `contact ${app}` : "contact departure");
      expect(loQueDiceElRelevo("aproximacion", oaci), oaci).toBe(app ? `contact ${app}` : "contact approach");
      expect(loQueDiceElRelevo("torre", oaci), oaci).toBe(`contact ${twr}`);
    }
  });

  it("en Canarias no sale nunca «departure», ni en ninguna dependencia ni en ningún campo con torre", () => {
    // La Gomera, AFIS sin APP, también: su salida es la de Tenerife Sur (H182).
    const canarios = SCENARIOS.map(oaciDe).filter((o): o is string => /^GC/.test(o ?? ""));
    expect(new Set(canarios).size).toBeGreaterThanOrEqual(8);
    for (const oaci of canarios)
      for (const d of DEPENDENCIAS) expect(loQueDiceElRelevo(d, oaci), `${oaci} ${d}`).not.toMatch(/departure/i);
  });

  it("en cada ruta del juego, la salida es la del campo de salida y la llegada, la del de llegada", () => {
    let tramos = 0;
    for (const salida of SCENARIOS) {
      const de = oaciDe(salida);
      if (!de || !DEL_AIP[de]?.app || salida.pais === "inventado") continue;
      for (const id of destinosDe(salida)) {
        const a = oaciDe(SCENARIOS.find((e) => e.id === id) ?? salida);
        if (!a || !DEL_AIP[a]) continue;
        tramos++;
        expect(loQueDiceElRelevo("salida", de)).toBe(`contact ${DEL_AIP[de]!.app}`);
        expect(loQueDiceElRelevo("torre", a)).toBe(`contact ${DEL_AIP[a]!.twr}`);
      }
    }
    expect(tramos).toBeGreaterThanOrEqual(15);
  });

  it("en ruta, el de su TMA o su ACC, como en H179", () => {
    expect(loQueDiceElRelevo("tma", "GCXO")).toBe("contact Canarias approach");
    expect(loQueDiceElRelevo("control", "SGES")).toBe("contact Asunción control");
    expect(loQueDiceElRelevo("control", "LEMD")).toBe("contact Madrid control");
  });

  it("un AFIS no tiene distintivo de torre sino de información (H182), y un campo sin AIP, ninguno", () => {
    for (const oaci of ["GCGM", "SGCO", "SGME", "SGPJ", "SGPI"])
      expect(distintivoDelRelevo("torre", oaci), oaci).toMatch(/ information$/);
    expect(distintivoDelRelevo("torre", "SGAY")).toBeNull();
    expect(distintivoDelRelevo("salida", null)).toBeNull();
    expect(loQueDiceElRelevo("torre", null)).toBe("contact tower");
  });

  it("el sitio sale del AD 2.18 tal cual, también el que la DINAC escribe en mayúsculas", () => {
    expect(sitioDelDistintivo("Tenerife Norte APP")).toBe("Tenerife Norte");
    expect(sitioDelDistintivo("Asunción Aproximación")).toBe("Asunción");
    expect(sitioDelDistintivo("ENCARNACIÓN TWR")).toBe("Encarnación");
    expect(sitioDelDistintivo("Asunción Control")).toBe("Asunción");
  });
});

describe("el relevo que no dice nada no se da", () => {
  it("a la misma dependencia sin frecuencia nueva sobra; con otra, o a otra dependencia, no", () => {
    const laPalma = { dice: "contact Canarias approach", cifra: "126.100" };
    expect(relevoQueSobra(laPalma, { dice: "contact Canarias approach", cifra: null })).toBe(true);
    expect(relevoQueSobra(laPalma, { dice: "contact Canarias approach", cifra: "126.100" })).toBe(true);
    expect(relevoQueSobra(laPalma, { dice: "contact Canarias approach", cifra: "129.300" })).toBe(false);
    expect(relevoQueSobra({ dice: "contact Canarias approach", cifra: null }, laPalma)).toBe(false);
    expect(relevoQueSobra({ dice: "contact Tenerife Norte approach", cifra: "124.800" }, { dice: "contact Canarias approach", cifra: null })).toBe(false);
    expect(relevoQueSobra(null, laPalma)).toBe(false);
  });
});

describe("y se dice con piezas, una por distintivo", () => {
  const torre = manifiestoTorre as { piezas: Record<string, unknown> };
  const canarias = manifiestoCanarias as { piezas: Record<string, unknown> };
  const porGrabar = frases as { id: string; voz: string; texto: string }[];

  it("cada distintivo que se puede decir tiene su pieza grabada o en la lista de grabar, con su voz y su texto", () => {
    const oacis = new Set([...Object.keys(RADIO), ...SCENARIOS.map(oaciDe).filter((o): o is string => !!o)]);
    for (const oaci of oacis)
      for (const d of DEPENDENCIAS) {
        const distintivo = distintivoDelRelevo(d, oaci);
        if (!distintivo) continue;
        const habla = hablaDe(oaci);
        const voz = habla === "canario" ? "torre-canarias" : "torre";
        const pieza = piezaDelDistintivo(distintivo, habla);
        const grabada = (habla === "canario" ? canarias : torre).piezas[pieza] !== undefined;
        const fila = porGrabar.find((f) => f.id === pieza && f.voz === voz);
        expect(grabada || fila !== undefined, `${oaci} ${d}: ${pieza}`).toBe(true);
        if (fila) expect(fila.texto, pieza).toBe(`contact ${distintivo}`);
      }
  });

  it("«contact Canarias approach» y «contact Asunción control» ya estaban grabadas: no se graban otra vez", () => {
    expect(piezaDelDistintivo("Canarias approach", "canario")).toBe("torre.canario.solo.contactTma");
    expect(piezaDelDistintivo("Asunción control", "paraguayo")).toBe("torre.solo.contactControl");
    expect(piezaDelDistintivo("Tenerife Norte approach", "canario")).toBe(
      "torre.canario.solo.contact.tenerifeNorteApproach",
    );
  });

  it("la receta lleva el distintivo en su hueco, y la de antes solo si dice lo mismo", () => {
    const letras = { c1: "a", c2: "b", c3: "c", c4: "d", c5: "e" };
    const salida = comoSeDiceElRelevo("salida", "GCXO", "canario", letras);
    expect(salida.map((c) => c.clave)).toEqual(["torre.canario.relevo"]);
    expect(salida[0]!.relleno.dependencia).toBe("torre.canario.solo.contact.tenerifeNorteApproach");
    expect(comoSeDiceElRelevo("tma", "GCXO", "canario", letras).map((c) => c.clave)).toEqual([
      "torre.canario.relevo",
      "torre.canario.contactTma",
    ]);
    expect(comoSeDiceElRelevo("control", "SGAS", "paraguayo", letras).map((c) => c.clave)).toEqual([
      RELEVO,
      "torre.contactControl",
    ]);
    // Al llegar a La Palma, «Canarias approach» con la pieza de la ruta, que ya está grabada.
    expect(comoSeDiceElRelevo("aproximacion", "GCLA", "canario", letras).map((c) => c.clave)).toEqual([
      "torre.canario.relevo",
      "torre.canario.contactTma",
    ]);
    expect(comoSeDiceElRelevo("salida", "SGEN", "paraguayo", letras).map((c) => c.clave)).toEqual([
      "torre.contactDeparture",
    ]);
  });
});

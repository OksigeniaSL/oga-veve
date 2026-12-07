/**
 * **El relevo a un campo con AFIS y desde él** (H182): llegando, el control
 * que lleva el vuelo pasa al avión a la frecuencia del AFIS con su distintivo;
 * saliendo, el AFIS lo pasa a la aproximación o al control que toque; y la
 * radio de hablar pone la nueva en la activa, como en los demás relevos.
 *
 * Los distintivos y las frecuencias van **copiados aquí de su AIP** y no
 * importados, para que la prueba falle si alguien los cambia sin mirar:
 *
 * - La Gomera: AD 2-GCGM-7 (09-JUL-26), «La Gomera Información», 118.375; y su
 *   carta de área, AD 2-GCGM ARR/DEP 1.1 (WEF 11-JUN-26), con Tenerife Sur APP
 *   127.700.
 * - Mariscal, Pedro Juan, Concepción y Pilar: su AD 2.18, AMDT AIRAC 02/2026.
 * - «Information» es el sufijo del servicio de información de vuelo: DINAC R10,
 *   vol. II, 5.2.1.7.1.2.
 */
import { describe, expect, it } from "vitest";
import juego from "../game.ts?raw";
import { dependenciaDe, type DondeEscucha } from "./dependencia";
import {
  afisSinAproximacion,
  colacionDelRelevo,
  comoSeDiceElRelevo,
  frecuenciaDelRelevo,
  loQueDiceElRelevo,
  piezaDelDistintivo,
} from "./relevo-de-frecuencia";
import { alRelevo, radioAlSalir } from "./radio-de-hablar";

const AFIS: Record<string, { dice: string; cifra: string; pieza: string }> = {
  GCGM: {
    dice: "contact La Gomera information",
    cifra: "118.375",
    pieza: "torre.canario.solo.contact.laGomeraInformation",
  },
  SGME: { dice: "contact Mariscal information", cifra: "118.8", pieza: "torre.solo.contact.mariscalInformation" },
  SGPJ: { dice: "contact Pedro Juan information", cifra: "120.5", pieza: "torre.solo.contact.pedroJuanInformation" },
  SGCO: { dice: "contact Concepción information", cifra: "118.4", pieza: "torre.solo.contact.concepcionInformation" },
  SGPI: { dice: "contact Pilar information", cifra: "122.0", pieza: "torre.solo.contact.pilarInformation" },
};

const LETRAS = { c1: "a", c2: "b", c3: "c", c4: "d", c5: "e" };

/** Cerca de un campo, en el aire, sin ser el de salida. */
function cercaDe(oaci: string, extra: Partial<DondeEscucha> = {}): DondeEscucha {
  return {
    fase: "crucero",
    enTierra: false,
    millas: 20,
    pies: 3000,
    esElDeSalida: false,
    esElDeLlegada: true,
    oaci,
    altitud: 3000,
    millasA: () => 200,
    ...extra,
  };
}

describe("llegar a cada AFIS da su relevo, con su distintivo y su frecuencia (H182)", () => {
  for (const [oaci, { dice, cifra, pieza }] of Object.entries(AFIS)) {
    it(`${oaci}: «${dice} ${cifra}», y la radio la pone`, () => {
      expect(loQueDiceElRelevo("torre", oaci)).toBe(dice);
      const f = frecuenciaDelRelevo("torre", { salida: "GCXO", aqui: oaci });
      expect(f?.cifra).toBe(cifra);
      // La receta del relevo con el distintivo en su hueco, una pieza por distintivo.
      const habla = oaci.startsWith("GC") ? "canario" : "paraguayo";
      const como = comoSeDiceElRelevo("torre", oaci, habla, LETRAS);
      expect(como[0]!.clave).toBe(habla === "canario" ? "torre.canario.relevo" : "torre.relevo");
      expect(como[0]!.relleno.dependencia).toBe(pieza);
      expect(piezaDelDistintivo(dice.replace(/^contact /, ""), habla)).toBe(pieza);
      // Quien vuela colaciona la frecuencia y su distintivo, como en los demás.
      expect(colacionDelRelevo(f, "Echo Charlie", LETRAS).texto).toBe(`${cifra}, Echo Charlie`);
      // Y la radio de hablar la pasa a la activa, con la de antes en la reserva.
      const antes = radioAlSalir("124.800", null);
      expect(alRelevo(antes, f!.cifra)).toEqual({ activa: cifra, reserva: "124.800" });
    });
  }
});

describe("cerca de un AFIS, la aproximación que lo sirve, o ninguna", () => {
  it("La Gomera no tiene APP, y la sirve la de Tenerife Sur, la de su carta de área", () => {
    expect(afisSinAproximacion("GCGM")).toBe(false);
    expect(dependenciaDe(cercaDe("GCGM"), "tma")).toBe("aproximacion");
    expect(loQueDiceElRelevo("aproximacion", "GCGM")).toBe("contact Tenerife Sur approach");
    expect(frecuenciaDelRelevo("aproximacion", { salida: "GCXO", aqui: "GCGM" })?.cifra).toBe("127.700");
  });

  it("los de Paraguay no tienen ninguna: cerca de ellos se sigue con Asunción Control", () => {
    for (const oaci of ["SGME", "SGPJ", "SGCO", "SGPI"]) {
      expect(afisSinAproximacion(oaci), oaci).toBe(true);
      expect(dependenciaDe(cercaDe(oaci, { sinAproximacion: true }), "control"), oaci).toBe("control");
    }
  });

  it("un campo con torre y sin APP sigue como en la H180", () => {
    expect(afisSinAproximacion("SGEN")).toBe(false);
    expect(afisSinAproximacion("LECU")).toBe(false);
  });
});

describe("salir de un AFIS da el relevo a lo que toque", () => {
  it("de La Gomera, a Tenerife Sur approach en la 127.700", () => {
    expect(loQueDiceElRelevo("salida", "GCGM")).toBe("contact Tenerife Sur approach");
    expect(frecuenciaDelRelevo("salida", { salida: "GCGM", aqui: "GCGM" })?.cifra).toBe("127.700");
    expect(comoSeDiceElRelevo("salida", "GCGM", "canario", LETRAS)[0]!.relleno.dependencia).toBe(
      "torre.canario.solo.contact.tenerifeSurApproach",
    );
  });

  it("de uno de Paraguay, a Asunción Control en la 128.4", () => {
    for (const oaci of ["SGME", "SGPJ", "SGCO", "SGPI"]) {
      const saliendo = cercaDe(oaci, { esElDeSalida: true, sinAproximacion: true });
      const ahora = dependenciaDe(saliendo, "torre");
      expect(ahora, oaci).toBe("control");
      expect(loQueDiceElRelevo(ahora, oaci), oaci).toBe("contact Asunción control");
      expect(frecuenciaDelRelevo(ahora, { salida: oaci, aqui: oaci })?.cifra, oaci).toBe("128.4");
    }
  });
});

describe("donde el AIP no publica frecuencia ni distintivo, no hay relevo", () => {
  it("Ayolas, solo en el AD 3, y Yvytu Rape, en ningún AIP", () => {
    for (const oaci of ["SGAY", "YVYTU"]) {
      expect(frecuenciaDelRelevo("torre", { salida: "SGAS", aqui: oaci }), oaci).toBeNull();
      expect(afisSinAproximacion(oaci), oaci).toBe(false);
    }
  });
});

describe("y en el juego", () => {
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

  it("un AFIS ya no calla el relevo en fraseología, y en los dos de abajo tiene sus frases (H183)", () => {
    const relevo = cuerpoDe(/private relevoDeFrecuencia\(/);
    const fraseologia = relevo.indexOf("this.relevoConSuCifra(");
    expect(fraseologia).toBeGreaterThan(0);
    const antes = relevo.slice(0, fraseologia);
    expect(antes).not.toMatch(/esAfis\(/);
    expect(relevo.slice(fraseologia)).not.toMatch(/if \(esAfis\(campo\)\) return;/);
    expect(relevo.slice(fraseologia)).toContain("relevoEnCasa(antes, ahora, esAfis(campo))");
  });

  it("la dependencia sabe si el campo montado es un AFIS sin aproximación", () => {
    const dep = cuerpoDe(/private laDependenciaDeAhora\(\): Dependencia /);
    expect(dep).toMatch(/sinAproximacion: afisSinAproximacion\(/);
  });
});

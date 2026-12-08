/**
 * La cabina estéril y los nudos (#95): que cada porqué se cuente una vez,
 * donde toca y en su peldaño, y que no vuelva.
 */

import { describe, expect, it } from "vitest";
import fuenteDelJuego from "../game.ts?raw";
import { EN } from "../i18n/en";
import { ES_PY } from "../i18n/es-PY";
import { PELDANOS, type Peldano } from "./escalera";
import { DIEZ_MIL_PIES } from "./lo-que-se-ve";
import {
  claveDelPorque,
  PorquesDeCabina,
  seCuentaEn,
  sigueValiendo,
  YA_EN_LA_FINAL,
  type LecturaDelPorque,
  type Porque,
} from "./porques-de-cabina";

const PIE = 0.3048;

/**
 * Un vuelo de ida, paso a paso: sube a su crucero, cruza un rato, empieza a
 * bajar hacia el destino y toma. Devuelve lo que tocó, con su altitud y si ya
 * se bajaba.
 */
function volar(
  porques: PorquesDeCabina,
  o: { crucero: number; conPasaje: boolean; unidadesDelAire: boolean },
): { que: Porque; altitud: number; bajando: boolean }[] {
  const oidos: { que: Porque; altitud: number; bajando: boolean }[] = [];
  const dt = 0.5;
  let h = 0;
  let fase: "rueda" | "sube" | "cruza" | "baja" | "tierra" = "rueda";
  let reloj = 0;
  while (fase !== "tierra") {
    reloj += dt;
    if (fase === "rueda" && reloj > 60) fase = "sube";
    else if (fase === "sube") {
      h = Math.min(o.crucero, h + 10 * dt);
      if (h >= o.crucero) fase = "cruza";
    } else if (fase === "cruza" && reloj > 60 + o.crucero / 10 + 600) fase = "baja";
    else if (fase === "baja") {
      h = Math.max(0, h - 8 * dt);
      if (h <= 0) fase = "tierra";
    }
    const l: LecturaDelPorque = {
      enTierra: fase === "rueda" || fase === "tierra",
      altitud: h,
      sobreElCampo: h,
      conPasaje: o.conPasaje,
      bajandoAlDestino: fase === "baja",
      // Las millas del destino salen en cuanto hay plan: también en el suelo.
      unidadesDelAire: o.unidadesDelAire,
      // Subiendo y bajando, cabina estéril; en crucero, no.
      enFaseDeTrabajo: fase !== "cruza",
    };
    const toca = porques.paso(l);
    if (toca) oidos.push({ que: toca, altitud: h, bajando: fase === "baja" });
  }
  return oidos;
}

describe("la cabina estéril, contada una vez", () => {
  it("en un salto por debajo de diez mil pies, al empezar a bajar", () => {
    const p = new PorquesDeCabina();
    const oidos = volar(p, { crucero: 4000 * PIE, conPasaje: true, unidadesDelAire: false });
    const esteril = oidos.filter((o) => o.que === "esteril");
    expect(esteril).toHaveLength(1);
    expect(esteril[0]!.bajando).toBe(true);
    // Al empezar a bajar: con el crucero todavía encima, no en la final.
    expect(esteril[0]!.altitud).toBeGreaterThan(4000 * PIE - 50);
  });

  it("en un reactor, al pasar los diez mil pies bajando, no arriba del todo", () => {
    const p = new PorquesDeCabina();
    const oidos = volar(p, { crucero: 35000 * PIE, conPasaje: true, unidadesDelAire: false });
    const esteril = oidos.filter((o) => o.que === "esteril");
    expect(esteril).toHaveLength(1);
    expect(esteril[0]!.bajando).toBe(true);
    expect(esteril[0]!.altitud).toBeLessThan(DIEZ_MIL_PIES);
    expect(esteril[0]!.altitud).toBeGreaterThan(DIEZ_MIL_PIES - 50);
  });

  it("y no vuelve en el vuelo siguiente de la misma sesión", () => {
    const p = new PorquesDeCabina();
    volar(p, { crucero: 4000 * PIE, conPasaje: true, unidadesDelAire: false });
    const otra = volar(p, { crucero: 4000 * PIE, conPasaje: true, unidadesDelAire: false });
    expect(otra.filter((o) => o.que === "esteril")).toEqual([]);
    expect(p.yaDicho("esteril")).toBe(true);
  });

  it("sin pasaje no hay comandante que se calle: no se cuenta", () => {
    const p = new PorquesDeCabina();
    const oidos = volar(p, { crucero: 4000 * PIE, conPasaje: false, unidadesDelAire: false });
    expect(oidos.filter((o) => o.que === "esteril")).toEqual([]);
  });

  it("lo que no llegó a contarse vuelve a poder tocar", () => {
    const p = new PorquesDeCabina();
    volar(p, { crucero: 4000 * PIE, conPasaje: true, unidadesDelAire: false });
    p.noSeConto("esteril");
    const otra = volar(p, { crucero: 4000 * PIE, conPasaje: true, unidadesDelAire: false });
    expect(otra.filter((o) => o.que === "esteril")).toHaveLength(1);
  });

  it("en la final ya no vale: ahí se habla de aterrizar", () => {
    const l: LecturaDelPorque = {
      enTierra: false,
      altitud: YA_EN_LA_FINAL - 10,
      sobreElCampo: YA_EN_LA_FINAL - 10,
      conPasaje: true,
      bajandoAlDestino: true,
      unidadesDelAire: true,
      enFaseDeTrabajo: false,
    };
    expect(sigueValiendo("esteril", l)).toBe(false);
    expect(sigueValiendo("nudos", l)).toBe(false);
    expect(sigueValiendo("esteril", { ...l, altitud: 1000, sobreElCampo: 1000 })).toBe(true);
    // Y los nudos, fuera de la cabina estéril: la que manda es ella.
    expect(sigueValiendo("nudos", { ...l, altitud: 1000, sobreElCampo: 1000 })).toBe(true);
    expect(
      sigueValiendo("nudos", { ...l, altitud: 1000, sobreElCampo: 1000, enFaseDeTrabajo: true }),
    ).toBe(false);
  });
});

describe("el porqué de los nudos, contado una vez", () => {
  it("la primera vez que hay millas a la vista, ya en crucero y no subiendo", () => {
    const p = new PorquesDeCabina();
    const oidos = volar(p, { crucero: 4000 * PIE, conPasaje: false, unidadesDelAire: true });
    const nudos = oidos.filter((o) => o.que === "nudos");
    expect(nudos).toHaveLength(1);
    // Recién despegado no: es la cabina estéril, y ahí no se explican millas.
    expect(nudos[0]!.altitud).toBe(4000 * PIE);
    expect(nudos[0]!.bajando).toBe(false);
    expect(volar(p, { crucero: 4000 * PIE, conPasaje: false, unidadesDelAire: true })).toEqual([]);
  });

  it("sin millas ni nudos a la vista, nada", () => {
    const p = new PorquesDeCabina();
    const oidos = volar(p, { crucero: 4000 * PIE, conPasaje: false, unidadesDelAire: false });
    expect(oidos).toEqual([]);
  });

  it("con las dos cosas en el mismo vuelo, cada una en su momento y una vez", () => {
    const p = new PorquesDeCabina();
    const oidos = volar(p, { crucero: 4000 * PIE, conPasaje: true, unidadesDelAire: true });
    expect(oidos.map((o) => o.que)).toEqual(["nudos", "esteril"]);
  });
});

describe("cada porqué, en su peldaño", () => {
  const donde = (q: Porque): Peldano[] => PELDANOS.filter((p) => seCuentaEn(q, p));

  it("la cabina estéril, en los tres donde explica la instructora", () => {
    expect(donde("esteril")).toEqual(["dibujo", "palabra", "cifra"]);
  });

  it("los nudos, solo en el que da cifras y todavía explica", () => {
    expect(donde("nudos")).toEqual(["cifra"]);
  });

  it("la de la cabina estéril lleva su cifra desde el peldaño que lee números", () => {
    expect(claveDelPorque("esteril", "dibujo")).toBe("vuelo.porque.esteril");
    expect(claveDelPorque("esteril", "palabra")).toBe("vuelo.porque.esteril");
    expect(claveDelPorque("esteril", "cifra")).toBe("vuelo.porque.esterilConCifras");
    expect(claveDelPorque("nudos", "cifra")).toBe("vuelo.porque.nudos");
  });

  it("y cada frase tiene su texto en castellano y en inglés", () => {
    for (const clave of [
      "vuelo.porque.esteril",
      "vuelo.porque.esterilConCifras",
      "vuelo.porque.nudos",
    ] as const) {
      expect(ES_PY[clave], clave).toBeTruthy();
      expect(EN[clave], clave).toBeTruthy();
    }
    // Lo que se cuenta es lo de verdad: diez mil pies, y 1.852 m la milla.
    expect(ES_PY["vuelo.porque.esterilConCifras"]).toMatch(/diez mil pies/);
    expect(ES_PY["vuelo.porque.nudos"]).toMatch(/mil ochocientos cincuenta y dos metros/);
    expect(ES_PY["vuelo.porque.nudos"]).toMatch(/una milla por hora/);
  });
});

describe("y el juego los cuenta", () => {
  it("con su hueco, en su peldaño y con lo que hay a la vista", () => {
    // Una regla que nadie llama no cuenta nada: el juego la tiene que pedir.
    expect(fuenteDelJuego).toMatch(/this\.porquesDeCabina\.paso\(/);
    expect(fuenteDelJuego).toMatch(/seCuentaEn\(toca, peldano\)/);
    expect(fuenteDelJuego).toMatch(/this\.hud\.unidadesDelAire/);
    expect(fuenteDelJuego).toMatch(/enFaseDeTrabajo: enFaseDeTrabajo\(this\.momentoDeMirar\(\)\),\n {4}\};/);
    expect(fuenteDelJuego).toMatch(/bajandoAlDestino: this\.megafonia\.bajandoAlDestino/);
  });

  /*
   * H215: la radio para ti calla la charla —ver `mandaSobreLaCharla` en
   * `audio/boca.ts`—, y el porqué cortado vuelve a esperar su hueco, una vez.
   */
  it("y el que corta la radio se cuenta entero más tarde, una vez", () => {
    const p = new PorquesDeCabina();
    expect(p.seCorto("nudos")).toBe(true);
    expect(p.seCorto("nudos")).toBe(false);
    expect(p.seCorto("adsb")).toBe(true);
    expect(fuenteDelJuego).toMatch(
      /que !== "cortada" \|\| !this\.porquesDeCabina\.seCorto\(porque\)\) return;\n\s+this\.porquesPorContar\.push\(\{ porque, desde: this\.relojDeCabina \}\);/,
    );
    expect(fuenteDelJuego).toMatch(
      /que !== "cortada" \|\| !this\.leccionesDelAire\.seCorto\(leccion\)\) return;\n\s+this\.leccionesPorContar\.push\(\{ leccion, desde: this\.relojDeCabina \}\);/,
    );
  });
});

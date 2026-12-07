/**
 * Los platos distintos de los pilotos (#95, H193): que la instructora lo
 * cuente una vez, en un vuelo con servicio y no sin él, en sus peldaños, y
 * nunca dentro de la cabina estéril.
 */

import { describe, expect, it } from "vitest";
import fuenteDelJuego from "../game.ts?raw";
import { EN } from "../i18n/en";
import { ES_PY } from "../i18n/es-PY";
import { PELDANOS } from "./escalera";
import {
  CON_EL_SERVICIO_EN_MARCHA,
  claveDelPorque,
  PorquesDeCabina,
  seCuentaEn,
  sigueValiendo,
  type LecturaDelPorque,
  type Porque,
} from "./porques-de-cabina";

const PIE = 0.3048;

/** Lo que se oyó, con cuánto hacía del servicio y en qué momento del vuelo. */
interface Oido {
  readonly que: Porque;
  readonly desdeElServicio: number | null;
  readonly bajando: boolean;
  readonly enFaseDeTrabajo: boolean;
}

/**
 * Un salto entre islas paso a paso: rueda, sube, cruza diez minutos, baja y
 * toma. Con `servicio`, la tripulación lo anuncia a esos segundos de crucero;
 * sin él —un avión sin tripulación de cabina—, nunca. Con `esterilEnCrucero`
 * el crucero entero es cabina estéril, como uno pegado a un campo.
 */
function volar(
  porques: PorquesDeCabina,
  o: { servicio: number | null; esterilEnCrucero?: boolean },
): Oido[] {
  const oidos: Oido[] = [];
  const crucero = 12000 * PIE;
  const dt = 0.5;
  let h = 0;
  let fase: "rueda" | "sube" | "cruza" | "baja" | "tierra" = "rueda";
  let reloj = 0;
  let enCrucero = 0;
  let desdeElServicio: number | null = null;
  while (fase !== "tierra") {
    reloj += dt;
    if (fase === "rueda" && reloj > 60) fase = "sube";
    else if (fase === "sube") {
      h = Math.min(crucero, h + 10 * dt);
      if (h >= crucero) fase = "cruza";
    } else if (fase === "cruza") {
      enCrucero += dt;
      if (enCrucero > 600) fase = "baja";
    } else if (fase === "baja") {
      h = Math.max(0, h - 8 * dt);
      if (h <= 0) fase = "tierra";
    }
    if (desdeElServicio !== null) desdeElServicio += dt;
    else if (o.servicio !== null && fase === "cruza" && enCrucero >= o.servicio)
      desdeElServicio = 0;
    const enFaseDeTrabajo = fase !== "cruza" || !!o.esterilEnCrucero;
    const l: LecturaDelPorque = {
      enTierra: fase === "rueda" || fase === "tierra",
      altitud: h,
      sobreElCampo: h,
      conPasaje: true,
      bajandoAlDestino: fase === "baja",
      unidadesDelAire: false,
      desdeElServicio,
      enFaseDeTrabajo,
    };
    const toca = porques.paso(l);
    if (toca)
      oidos.push({ que: toca, desdeElServicio, bajando: fase === "baja", enFaseDeTrabajo });
  }
  return oidos;
}

const platos = (oidos: readonly Oido[]): Oido[] => oidos.filter((o) => o.que === "platos");

describe("los platos distintos, contados una vez", () => {
  it("en un vuelo con servicio, con el servicio ya en el pasillo y en crucero", () => {
    const p = new PorquesDeCabina();
    const oidos = platos(volar(p, { servicio: 30 }));
    expect(oidos).toHaveLength(1);
    // No encima del anuncio del servicio: cuando ya va por el pasillo.
    expect(oidos[0]!.desdeElServicio).toBeGreaterThanOrEqual(CON_EL_SERVICIO_EN_MARCHA);
    expect(oidos[0]!.desdeElServicio).toBeLessThan(CON_EL_SERVICIO_EN_MARCHA + 1);
    expect(oidos[0]!.bajando).toBe(false);
    expect(oidos[0]!.enFaseDeTrabajo).toBe(false);
  });

  it("sin servicio —sin tripulación de cabina— no se cuenta", () => {
    const p = new PorquesDeCabina();
    expect(platos(volar(p, { servicio: null }))).toEqual([]);
    expect(p.yaDicho("platos")).toBe(false);
  });

  it("y no vuelve en el vuelo siguiente de la misma sesión", () => {
    const p = new PorquesDeCabina();
    volar(p, { servicio: 30 });
    expect(platos(volar(p, { servicio: 30 }))).toEqual([]);
    expect(p.yaDicho("platos")).toBe(true);
  });

  it("lo que no llegó a contarse vuelve a poder tocar", () => {
    const p = new PorquesDeCabina();
    volar(p, { servicio: 30 });
    p.noSeConto("platos");
    expect(platos(volar(p, { servicio: 30 }))).toHaveLength(1);
  });
});

describe("y nunca en la cabina estéril", () => {
  it("con el crucero entero en fase de trabajo, no se cuenta en todo el vuelo", () => {
    const p = new PorquesDeCabina();
    const oidos = volar(p, { servicio: 30, esterilEnCrucero: true });
    expect(platos(oidos)).toEqual([]);
    // Y la cabina estéril sigue contándose al bajar, ella sola.
    expect(oidos.map((o) => o.que)).toEqual(["esteril"]);
  });

  it("con el servicio tarde, si ya se baja, tampoco: el momento pasó", () => {
    const p = new PorquesDeCabina();
    // Diez minutos de crucero: anunciado a los 9 min 30 s, no llega al minuto y medio.
    expect(platos(volar(p, { servicio: 570 }))).toEqual([]);
  });

  it("lo que mira es la fase de trabajo, la bajada y el servicio en marcha", () => {
    const l: LecturaDelPorque = {
      enTierra: false,
      altitud: 3000,
      sobreElCampo: 3000,
      conPasaje: true,
      bajandoAlDestino: false,
      unidadesDelAire: false,
      desdeElServicio: CON_EL_SERVICIO_EN_MARCHA,
      enFaseDeTrabajo: false,
    };
    expect(sigueValiendo("platos", l)).toBe(true);
    expect(sigueValiendo("platos", { ...l, enFaseDeTrabajo: true })).toBe(false);
    expect(sigueValiendo("platos", { ...l, bajandoAlDestino: true })).toBe(false);
    expect(
      sigueValiendo("platos", { ...l, desdeElServicio: CON_EL_SERVICIO_EN_MARCHA - 1 }),
    ).toBe(false);
    expect(sigueValiendo("platos", { ...l, desdeElServicio: null })).toBe(false);
    expect(sigueValiendo("platos", { ...l, enTierra: true })).toBe(false);
  });

  it("con la cabina estéril en el mismo vuelo, cada una en su momento y una vez", () => {
    const p = new PorquesDeCabina();
    const oidos = volar(p, { servicio: 30 });
    expect(oidos.map((o) => o.que)).toEqual(["platos", "esteril"]);
  });
});

describe("en sus peldaños, y con su frase", () => {
  it("en los tres donde explica la instructora; en el de cabina, no", () => {
    expect(PELDANOS.filter((p) => seCuentaEn("platos", p))).toEqual([
      "dibujo",
      "palabra",
      "cifra",
    ]);
    for (const p of PELDANOS) expect(claveDelPorque("platos", p)).toBe("vuelo.porque.platos");
  });

  it("con su texto en castellano y en inglés, y la idea entera en una frase", () => {
    expect(ES_PY["vuelo.porque.platos"]).toBeTruthy();
    expect(EN["vuelo.porque.platos"]).toBeTruthy();
    expect(ES_PY["vuelo.porque.platos"]).toMatch(/nunca falle todo a la vez/);
    expect(ES_PY["vuelo.porque.platos"]).toMatch(/plato distinto/);
    // Sin «mandar» por enviar: es norma común.
    expect(ES_PY["vuelo.porque.platos"]).not.toMatch(/\bmand/i);
  });

  it("y el juego lo pide con el servicio de este vuelo y con su dibujo", () => {
    expect(fuenteDelJuego).toMatch(
      /desdeElServicio: this\.megafonia\.desdeQueSeDijo\("tripulacion\.servicio"\)/,
    );
    expect(fuenteDelJuego).toMatch(/this\.hud\.senal\.mostrar\("platos"/);
  });
});

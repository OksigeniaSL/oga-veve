/**
 * Los dos porqués de la bajada (#93): cómo sabe el avión dónde están los
 * puntos de la ruta, y por qué se empieza a bajar tan lejos. Que se cuenten
 * una vez, en la bajada, en sus peldaños, con el vuelo callado un rato largo y
 * no encima de nadie, y que no se cuenten cuando dejan de ser verdad.
 *
 * Y lo que piden: que la bajada de Lanzarote a Fuerteventura y la de Tenerife
 * Norte a La Gomera no se queden más de doscientos segundos sin una voz.
 */

import { describe, expect, it } from "vitest";
import fuenteDelJuego from "../game.ts?raw";
import banco from "../../scripts/verificar-vuelo-entero.mjs?raw";
import { EN_APROXIMACION } from "../audio/megafonia";
import { Huecos } from "../audio/turnos";
import { EN } from "../i18n/en";
import { ES_PY } from "../i18n/es-PY";
import { PELDANOS, type Peldano } from "./escalera";
import { NOMBRA } from "./lo-que-se-nombra";
import {
  claveDelPorque,
  LEJOS_DE_LA_PISTA,
  PorquesDeCabina,
  RATO_CALLADO,
  seCuentaEn,
  sigueValiendo,
  YA_EN_LA_FINAL,
  type LecturaDelPorque,
  type Porque,
} from "./porques-de-cabina";

/** Una voz: cuándo empieza y cuándo acaba, s. */
type Voz = readonly [number, number];

/**
 * **Una bajada medida**, paso a paso: las voces que ya suenan, la altitud del
 * avión y la del campo. Los porqués que tocan se dicen en cuanto tocan y
 * duran `dura` segundos, como hace el juego con el hueco ya abierto. Devuelve
 * lo que tocó y el silencio más largo de la bajada.
 */
function bajar(
  porques: PorquesDeCabina,
  o: {
    voces: readonly Voz[];
    alturas: readonly (readonly [number, number])[];
    campo: number;
    desde: number;
    hasta: number;
    rutaPorSatelite?: boolean;
    conPasaje?: boolean;
    dura?: number;
  },
): { dichos: { que: Porque; t: number; callado: number; altitud: number }[]; masLargo: number } {
  const dt = 0.5;
  const dura = o.dura ?? 12;
  const voces: Voz[] = [...o.voces];
  const dichos: { que: Porque; t: number; callado: number; altitud: number }[] = [];
  const altitudA = (t: number): number => {
    const a = o.alturas;
    for (let i = 1; i < a.length; i++) {
      const [t0, h0] = a[i - 1]!;
      const [t1, h1] = a[i]!;
      if (t <= t1) return h0 + ((h1 - h0) * Math.max(0, t - t0)) / (t1 - t0);
    }
    return a[a.length - 1]![1];
  };
  let callado = 0;
  for (let t = o.desde; t <= o.hasta; t += dt) {
    const habla = voces.some(([a, b]) => t >= a && t < b);
    callado = habla ? 0 : callado + dt;
    const altitud = altitudA(t);
    const l: LecturaDelPorque = {
      enTierra: false,
      altitud,
      sobreElCampo: altitud - o.campo,
      conPasaje: o.conPasaje ?? true,
      bajandoAlDestino: true,
      unidadesDelAire: true,
      enFaseDeTrabajo: true,
      rutaPorSatelite: o.rutaPorSatelite ?? true,
      callado,
    };
    const toca = porques.paso(l);
    if (toca === "satelites" || toca === "rampa") {
      dichos.push({ que: toca, t, callado, altitud });
      voces.push([t, t + dura]);
    }
  }
  // El silencio más largo entre voces, dentro de la bajada.
  const orden = [...voces].filter(([a, b]) => b > o.desde && a < o.hasta).sort((x, y) => x[0] - y[0]);
  let masLargo = 0;
  let fin = o.desde;
  for (const [a, b] of orden) {
    masLargo = Math.max(masLargo, a - fin);
    fin = Math.max(fin, b);
  }
  masLargo = Math.max(masLargo, o.hasta - fin);
  return { dichos, masLargo };
}

/**
 * **De Lanzarote a Fuerteventura**, JAZ 60 en Taguato con el trayecto entero:
 * las voces de la bajada como las midió el banco de la H197, del punto de
 * descenso (971 s) a la altitud de transición (1496 s), con el inicio de la
 * aproximación ya grabado detrás de la cabina estéril. Eran 314 s callados
 * desde los 1183 s.
 */
const FUERTEVENTURA = {
  voces: [
    [971, 980], // vuelo.paso.bajarConAutomatico
    [980, 1000], // comandante.descenso
    [1006, 1016], // vuelo.aire.oidos
    [1080, 1088], // la torre: cleared RNP approach
    [1167, 1183], // vuelo.porque.esterilConCifras
    [1183, 1196], // vuelo.inicioDeLaAproximacion, al pasar SOTAD
    [1496, 1505], // vuelo.altitudDeTransicion
  ] as const,
  alturas: [
    [971, 4546],
    [1167, 3047],
    [1208, 2800],
    [1261, 2838],
    [1344, 2628],
    [1496, 1828],
  ] as const,
  campo: 25,
  desde: 971,
  hasta: 1496,
};

/**
 * **De Tenerife Norte a La Gomera**, el mismo avión y el mismo peldaño: la
 * bajada que midió el banco de la H183, del punto de descenso (1050 s) a la
 * torre de La Gomera (1600 s). Eran 168 s y 273 s callados.
 */
const LA_GOMERA = {
  voces: [
    [1050, 1059], // vuelo.paso.bajarConAutomatico
    [1059, 1083], // comandante.descenso
    [1083, 1098], // vuelo.aire.oidos
    [1098, 1152], // el tráfico, la ventanilla, el TCAS y lo que explica
    [1320, 1326], // vuelo.paso.frenarGas
    [1600, 1610], // la torre de La Gomera
  ] as const,
  alturas: [
    [1050, 4965],
    [1152, 4229],
    [1286, 3183],
    [1431, 2172],
    [1513, 1691],
    [1600, 1218],
  ] as const,
  campo: 220,
  desde: 1050,
  hasta: 1600,
};

describe("los dos porqués de la bajada", () => {
  it("se cuentan una vez cada uno, en la bajada y con el vuelo callado un rato largo", () => {
    const p = new PorquesDeCabina();
    const { dichos } = bajar(p, FUERTEVENTURA);
    expect(dichos.map((d) => d.que)).toEqual(["satelites", "rampa"]);
    for (const d of dichos) expect(d.callado).toBeGreaterThanOrEqual(RATO_CALLADO);
    // Y en el vuelo siguiente de la misma sesión, ya no.
    expect(bajar(p, FUERTEVENTURA).dichos).toEqual([]);
    expect(p.yaDicho("satelites")).toBe(true);
    expect(p.yaDicho("rampa")).toBe(true);
  });

  it("parten el silencio de la bajada a Fuerteventura: ninguno de más de doscientos segundos", () => {
    const { masLargo, dichos } = bajar(new PorquesDeCabina(), FUERTEVENTURA);
    expect(masLargo).toBeLessThanOrEqual(200);
    // Caen dentro del tramo callado, no pegados a la cabina estéril.
    expect(dichos[0]!.t).toBeGreaterThan(1196 + RATO_CALLADO - 1);
    expect(dichos[1]!.t).toBeLessThan(1496);
  });

  it("y el de la bajada a La Gomera", () => {
    const { masLargo, dichos } = bajar(new PorquesDeCabina(), LA_GOMERA);
    expect(dichos.map((d) => d.que)).toEqual(["satelites", "rampa"]);
    expect(masLargo).toBeLessThanOrEqual(200);
  });

  it("no encima de otra voz: si nunca se calla el rato largo, no se cuentan", () => {
    const voces: Voz[] = [];
    for (let t = 971; t < 1496; t += RATO_CALLADO - 10) voces.push([t, t + 8]);
    const { dichos } = bajar(new PorquesDeCabina(), { ...FUERTEVENTURA, voces });
    expect(dichos).toEqual([]);
  });

  it("la cabina estéril va primero: si tocan a la vez, la cuenta ella", () => {
    const p = new PorquesDeCabina();
    const l: LecturaDelPorque = {
      enTierra: false,
      altitud: 2500,
      sobreElCampo: 2475,
      conPasaje: true,
      bajandoAlDestino: true,
      unidadesDelAire: true,
      enFaseDeTrabajo: true,
      rutaPorSatelite: true,
      callado: RATO_CALLADO,
    };
    expect(p.paso(l)).toBe("esteril");
    expect(p.paso(l)).toBe("satelites");
    expect(p.paso(l)).toBe("rampa");
    expect(p.paso(l)).toBeNull();
  });

  it("subiendo o en crucero no tocan, por mucho que se calle", () => {
    const p = new PorquesDeCabina();
    const l: LecturaDelPorque = {
      enTierra: false,
      altitud: 4500,
      sobreElCampo: 4480,
      conPasaje: false,
      bajandoAlDestino: false,
      unidadesDelAire: false,
      enFaseDeTrabajo: false,
      rutaPorSatelite: true,
      callado: 10 * RATO_CALLADO,
    };
    expect(p.paso(l)).toBeNull();
  });
});

describe("y dejan de ser verdad", () => {
  const bajando: LecturaDelPorque = {
    enTierra: false,
    altitud: 2500,
    sobreElCampo: 2475,
    conPasaje: true,
    bajandoAlDestino: true,
    unidadesDelAire: true,
    enFaseDeTrabajo: true,
    rutaPorSatelite: true,
  };

  it("lo de los satélites, sin plan en el mapa o sin GPS", () => {
    expect(sigueValiendo("satelites", bajando)).toBe(true);
    expect(sigueValiendo("satelites", { ...bajando, rutaPorSatelite: false })).toBe(false);
    expect(sigueValiendo("satelites", { ...bajando, rutaPorSatelite: undefined })).toBe(false);
  });

  it("lo de bajar tan lejos, ya cerca de la pista", () => {
    expect(sigueValiendo("rampa", bajando)).toBe(true);
    const cerca = { ...bajando, altitud: LEJOS_DE_LA_PISTA - 10, sobreElCampo: LEJOS_DE_LA_PISTA - 10 };
    expect(sigueValiendo("rampa", cerca)).toBe(false);
    // Y donde la megafonía ya prepara la cabina para aterrizar: la misma raya.
    expect(LEJOS_DE_LA_PISTA).toBe(EN_APROXIMACION);
  });

  it("los dos, sin bajar al destino, en la final y en tierra", () => {
    for (const p of ["satelites", "rampa"] as const) {
      expect(sigueValiendo(p, { ...bajando, bajandoAlDestino: false }), p).toBe(false);
      expect(
        sigueValiendo(p, { ...bajando, altitud: YA_EN_LA_FINAL - 10, sobreElCampo: YA_EN_LA_FINAL - 10 }),
        p,
      ).toBe(false);
      expect(sigueValiendo(p, { ...bajando, enTierra: true }), p).toBe(false);
    }
  });

  it("y lo que tocaba y deja de ser verdad, no se cuenta: vuelve a poder tocar", () => {
    const p = new PorquesDeCabina();
    expect(p.paso({ ...bajando, callado: RATO_CALLADO })).toBe("esteril");
    expect(p.paso({ ...bajando, callado: RATO_CALLADO })).toBe("satelites");
    // El juego lo ve dejar de valer mientras espera, y lo devuelve.
    expect(sigueValiendo("satelites", { ...bajando, rutaPorSatelite: false })).toBe(false);
    p.noSeConto("satelites");
    expect(p.yaDicho("satelites")).toBe(false);
  });
});

describe("en sus peldaños y con lo que se ve", () => {
  const donde = (q: Porque): Peldano[] => PELDANOS.filter((p) => seCuentaEn(q, p));

  it("en los tres donde explica la instructora", () => {
    expect(donde("satelites")).toEqual(["dibujo", "palabra", "cifra"]);
    expect(donde("rampa")).toEqual(["dibujo", "palabra", "cifra"]);
  });

  it("con su cifra en el que lee números, y sin ella abajo", () => {
    expect(claveDelPorque("satelites", "dibujo")).toBe("vuelo.porque.satelites");
    expect(claveDelPorque("satelites", "palabra")).toBe("vuelo.porque.satelites");
    expect(claveDelPorque("satelites", "cifra")).toBe("vuelo.porque.satelitesConCifras");
    expect(claveDelPorque("rampa", "dibujo")).toBe("vuelo.porque.rampa");
    expect(claveDelPorque("rampa", "palabra")).toBe("vuelo.porque.rampa");
    expect(claveDelPorque("rampa", "cifra")).toBe("vuelo.porque.rampaConCifras");
  });

  it("cada frase con su texto en castellano y en inglés, y lo que cuenta es lo de verdad", () => {
    for (const clave of [
      "vuelo.porque.satelites",
      "vuelo.porque.satelitesConCifras",
      "vuelo.porque.rampa",
      "vuelo.porque.rampaConCifras",
    ] as const) {
      expect(ES_PY[clave], clave).toBeTruthy();
      expect(EN[clave], clave).toBeTruthy();
      expect(ES_PY[clave], clave).not.toMatch(/\bmand(?:ar|ale|o|a)\b/i);
    }
    // FCTM del 737, pág. 4.20: tres millas por cada mil pies, y diez mil a treinta millas.
    expect(ES_PY["vuelo.porque.rampaConCifras"]).toMatch(/tres millas por cada mil pies/);
    expect(ES_PY["vuelo.porque.rampaConCifras"]).toMatch(/treinta millas.*diez mil pies/);
    // IFH de la FAA, pág. 9-26: cuatro satélites como poco.
    expect(ES_PY["vuelo.porque.satelitesConCifras"]).toMatch(/cuatro satélites/);
    // Abajo, sin números: lo que se ve.
    for (const clave of ["vuelo.porque.satelites", "vuelo.porque.rampa"] as const)
      expect(ES_PY[clave], clave).not.toMatch(/\d|\b(?:mil|millas?|pies|cuatro|tres|treinta)\b/);
  });
});

describe("y el juego los cuenta", () => {
  it("con el callado de los huecos, la ruta del plan y el GPS", () => {
    expect(fuenteDelJuego).toMatch(/callado: this\.huecos\.callado,/);
    expect(fuenteDelJuego).toMatch(
      /rutaPorSatelite: this\.navegacion\.plan !== null && this\.hud\.mapa\.dondeSeQuedo === null,/,
    );
    // Lo dice la instructora, no la comandante: ella sigue en la cabina estéril.
    // Y si la corta la radio, lo vuelve a contar ella (H215): ver `seCorto`.
    expect(fuenteDelJuego).toMatch(
      /this\.instructor\.decir\(t\(clave\), clave, "baja", undefined, \(que\) => \{\n\s+if \(que !== "cortada" \|\| !this\.porquesDeCabina\.seCorto\(porque\)\) return;/,
    );
    // Y la rampa, con su dibujo: el del punto de descenso.
    expect(fuenteDelJuego).toMatch(/this\.hud\.senal\.mostrar\("descenso", cuenta, null/);
  });

  it("lo de los satélites nombra la carta: espera a tenerla a la vista, y se señala", () => {
    expect(NOMBRA["vuelo.porque.satelites"]).toEqual(["carta"]);
    expect(NOMBRA["vuelo.porque.satelitesConCifras"]).toEqual(["carta"]);
    // La rampa no nombra nada de la pantalla: se dice siempre.
    expect(NOMBRA["vuelo.porque.rampa"]).toBeUndefined();
    expect(NOMBRA["vuelo.porque.rampaConCifras"]).toBeUndefined();
    expect(fuenteDelJuego).toMatch(
      /!nombraLoQueNoSeVe\(claveDelPorque\(p\.porque, peldano\), this\.seVe\)/,
    );
  });

  it("el rato callado es la mitad del tope de silencio del banco", () => {
    const tope = /const SILENCIO_MAXIMO = Number\(process\.env\.OGA_SILENCIO \?\? (\d+)\);/.exec(banco);
    expect(tope).not.toBeNull();
    expect(RATO_CALLADO).toBe(Number(tope![1]) / 2);
  });

  it("y los huecos saben cuánto lleva callado el vuelo", () => {
    const h = new Huecos();
    for (let i = 0; i < 20; i++) h.paso(0.5, { alguienHabla: false, megafoniaHabla: false });
    expect(h.callado).toBe(10);
    h.paso(0.5, { alguienHabla: true, megafoniaHabla: false });
    expect(h.callado).toBe(0);
    h.paso(0.5, { alguienHabla: false, megafoniaHabla: false });
    h.usar();
    expect(h.callado).toBe(0);
  });
});

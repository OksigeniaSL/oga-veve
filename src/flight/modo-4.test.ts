/**
 * **El modo 4 del avisador de terreno**, en cada avión que lo lleva, con los
 * sobres de la guía de su caja, y en ningún otro sitio.
 *
 * El 4A, con el tren arriba: *too low gear* por debajo de 500 ft a menos de
 * 190 kt, y *too low terrain* en rampa hasta 1.000 ft a 250 kt. El 4B, con el
 * tren abajo y sin los flaps de aterrizar: *too low flaps* por debajo de 245
 * ft a menos de 159 kt, y *too low terrain* en rampa desde ahí. El 4C, en la
 * fase de despegue: *too low terrain* al bajar hasta el suelo que deja la
 * subida. Se repite al entrar un 20 % más, nunca por el reloj, y manda sobre
 * el *sink rate*, el 3 y el 5. Las fuentes, en `modo-4.ts`, en cada ficha y en
 * el ADR 0027, enmienda H226.
 */

import { describe, expect, it } from "vitest";
import { AIRCRAFT, aircraftById } from "./aircraft";
import {
  bordeDelSobre,
  type CantoDelModo4,
  type LecturaDelModo4,
  ModoCuatro,
  MODO_4_DEL_MK_V,
  sesgoDelModo4,
  sobreDelModo4,
} from "./modo-4";
import { MODO_3_DEL_MK_V, ModosTresYCinco, type Lectura } from "./modos-3-y-5";
import { claveDeCabina, DEL_MODO_4, esDeUnaCaja, ESPERAN_SU_TOMA, loDiceElAvion } from "../audio/cabina";
import { canalesDe, cantaLaCabina, laInstructoraLoExplica, PELDANOS } from "./escalera";
import { prioridadDe } from "../audio/maquina";
import manifiesto from "../../data/voces/cabina/manifiesto.json";

const PIE = 0.3048;
const DT = 0.1;

/** Lo que mira el sobre, en crucero o aproximación: tren y flaps arriba, a 160 kt. */
function c(pies: number, extra: Partial<Parameters<typeof sobreDelModo4>[1]> = {}) {
  return sobreDelModo4(MODO_4_DEL_MK_V, {
    pies,
    indicadaKt: 160,
    trenAbajo: false,
    flapsDeAterrizar: false,
    enLaFaseDeDespegue: false,
    sueloDelDespegue: 0,
    ...extra,
  })?.canto ?? null;
}

/** Una lectura de la caja a esta altura, fuera de la fase de despegue. */
function lectura(pies: number, extra: Partial<LecturaDelModo4> = {}): LecturaDelModo4 {
  return {
    enTierra: false,
    radioAltura: pies * PIE,
    indicadaKt: 160,
    trenAbajo: false,
    flapsDeAterrizar: false,
    enLaFaseDeDespegue: false,
    sueloDelDespegue: 0,
    ...extra,
  };
}

/** Baja de `desde` a `hasta` pies a mil por minuto, y devuelve lo que cantó con su altura. */
function bajar(caja: ModoCuatro, desde: number, hasta: number, extra: Partial<LecturaDelModo4> = {}) {
  const oidos: { canto: CantoDelModo4; pies: number }[] = [];
  for (let pies = desde; pies > hasta; pies -= (1000 / 60) * DT) {
    const canto = caja.paso(lectura(pies, extra));
    if (canto) oidos.push({ canto, pies });
  }
  return oidos;
}

describe("qué avión lleva el modo 4", () => {
  it("el E170 y el 747, con los sobres del MK V; ni el Twin Otter, ni el 1900D, ni el 787, ni los de pistón", () => {
    expect(aircraftById("jaz-90").modo4DelAvisador).toBe(MODO_4_DEL_MK_V);
    expect(aircraftById("jaz-120").modo4DelAvisador).toBe(MODO_4_DEL_MK_V);
    for (const id of ["jaz-20", "jaz-25", "jaz-40", "jaz-50", "jaz-60", "jaz-110"])
      expect(aircraftById(id).modo4DelAvisador, id).toBeUndefined();
  });

  it("solo lo lleva quien tiene avisador que habla y el modo 3, que es quien lleva la fase de despegue", () => {
    for (const a of AIRCRAFT.filter((x) => x.modo4DelAvisador)) {
      expect(a.avisosHablados, a.id).toBe(true);
      expect(a.modosDelAvisador?.modo3, a.id).toBeTruthy();
      expect(a.helicoptero, a.id).toBeFalsy();
    }
  });

  it("el 4A es el mismo borde con el que la caja da el despegue por acabado", () => {
    expect(MODO_4_DEL_MK_V.a).toBe(MODO_3_DEL_MK_V.techoDelDespegue);
  });
});

describe("los sobres de la guía del MK V (060-4241-000, pp. 15-18)", () => {
  it("4A, tren arriba: too low gear por debajo de 500 ft a menos de 190 kt", () => {
    expect(c(499, { indicadaKt: 180 })).toBe("too low gear");
    expect(c(501, { indicadaKt: 180 })).toBeNull();
    expect(c(100, { indicadaKt: 120 })).toBe("too low gear");
  });

  it("4A, más deprisa: too low terrain, con el borde de 500 ft a 190 kt a 1.000 ft a 250 kt", () => {
    expect(bordeDelSobre(MODO_4_DEL_MK_V.a, 190)).toBe(500);
    expect(bordeDelSobre(MODO_4_DEL_MK_V.a, 220)).toBe(750);
    expect(bordeDelSobre(MODO_4_DEL_MK_V.a, 300)).toBe(1000);
    expect(c(740, { indicadaKt: 220 })).toBe("too low terrain");
    expect(c(760, { indicadaKt: 220 })).toBeNull();
    expect(c(990, { indicadaKt: 260 })).toBe("too low terrain");
    expect(c(1010, { indicadaKt: 260 })).toBeNull();
  });

  it("4B, tren abajo y sin los flaps de aterrizar: too low flaps por debajo de 245 ft a menos de 159 kt", () => {
    const b = { trenAbajo: true, indicadaKt: 140 };
    expect(c(244, b)).toBe("too low flaps");
    expect(c(246, b)).toBeNull();
    // Con el tren abajo, los 500 ft del 4A ya no avisan.
    expect(c(400, b)).toBeNull();
  });

  it("4B, más deprisa: too low terrain, de 245 ft a 159 kt a 1.000 ft a 250 kt", () => {
    expect(bordeDelSobre(MODO_4_DEL_MK_V.b, 159)).toBe(245);
    expect(bordeDelSobre(MODO_4_DEL_MK_V.b, 250)).toBe(1000);
    const borde = bordeDelSobre(MODO_4_DEL_MK_V.b, 200);
    expect(c(borde - 5, { trenAbajo: true, indicadaKt: 200 })).toBe("too low terrain");
    expect(c(borde + 5, { trenAbajo: true, indicadaKt: 200 })).toBeNull();
  });

  it("con el tren arriba y los flaps de aterrizar, el sobre del 4B y la voz del tren (la especificación, 6.2.4.1)", () => {
    const f = { flapsDeAterrizar: true, indicadaKt: 140 };
    expect(c(240, f)).toBe("too low gear");
    expect(c(300, f)).toBeNull();
  });

  it("puesto para aterrizar, ni a cien pies; y por debajo de 30 ft, nunca", () => {
    const listo = { trenAbajo: true, flapsDeAterrizar: true };
    for (const kt of [120, 180, 260]) expect(c(100, { ...listo, indicadaKt: kt }), `${kt} kt`).toBeNull();
    expect(c(29, { indicadaKt: 150 })).toBeNull();
    expect(c(31, { indicadaKt: 150 })).toBe("too low gear");
  });

  it("4C, en la fase de despegue: too low terrain al bajar hasta el suelo, con el tope del 4A", () => {
    const d = { enLaFaseDeDespegue: true, sueloDelDespegue: 300, indicadaKt: 160 };
    expect(c(290, d)).toBe("too low terrain");
    expect(c(310, d)).toBeNull();
    // En la fase de despegue no hay too low gear: el tren se mete al subir.
    expect(c(400, { ...d, sueloDelDespegue: 0 })).toBeNull();
    // El suelo no pasa de 500 ft a menos de 190 kt.
    expect(c(520, { ...d, sueloDelDespegue: 700 })).toBeNull();
    expect(c(480, { ...d, sueloDelDespegue: 700 })).toBe("too low terrain");
    // Y con el tren y los flaps de aterrizar —la frustrada recién empezada— no mira.
    expect(c(290, { ...d, trenAbajo: true, flapsDeAterrizar: true })).toBeNull();
  });
});

describe("cuándo canta y cuándo repite", () => {
  it("una vez al entrar, y otra por cada 20 % más dentro (p. 16)", () => {
    expect(sesgoDelModo4(490, 500, 0.2)).toBe(0.2);
    expect(sesgoDelModo4(390, 500, 0.2)).toBe(0.4);
    const oidos = bajar(new ModoCuatro(MODO_4_DEL_MK_V), 700, 40, { indicadaKt: 150 });
    expect(oidos.map((o) => o.canto)).toEqual(Array(oidos.length).fill("too low gear"));
    // A 500, 400, 300, 200 y 100 ft: cinco, y ninguno por debajo de 30.
    expect(oidos.map((o) => Math.round(o.pies / 100) * 100)).toEqual([500, 400, 300, 200, 100]);
  });

  it("el reloj no lo repite: nivelado dentro del sobre, una vez y basta", () => {
    const caja = new ModoCuatro(MODO_4_DEL_MK_V);
    let veces = 0;
    for (let i = 0; i < 6000; i++) if (caja.paso(lectura(450, { indicadaKt: 150 }))) veces++;
    expect(veces).toBe(1);
    expect(caja.puestoAhora).toBe("too low gear");
  });

  it("el radioaltímetro que tiembla en el borde no lo repite; salir de verdad y volver, sí", () => {
    const caja = new ModoCuatro(MODO_4_DEL_MK_V);
    let veces = 0;
    for (let i = 0; i < 600; i++) {
      const pies = 500 + 40 * Math.sin(i / 5);
      if (caja.paso(lectura(pies, { indicadaKt: 150 }))) veces++;
    }
    expect(veces).toBe(1);
    // Subir hasta salir con su margen lo quita, y volver a bajar lo vuelve a poner.
    expect(caja.paso(lectura(620, { indicadaKt: 150 }))).toBeNull();
    expect(caja.puestoAhora).toBeNull();
    expect(caja.paso(lectura(480, { indicadaKt: 150 }))).toBe("too low gear");
  });

  it("sacar el tren lo calla, y con el tren abajo y sin flaps avisa de los flaps más abajo", () => {
    const caja = new ModoCuatro(MODO_4_DEL_MK_V);
    expect(caja.paso(lectura(450, { indicadaKt: 150 }))).toBe("too low gear");
    expect(caja.paso(lectura(440, { indicadaKt: 150, trenAbajo: true }))).toBeNull();
    expect(caja.puestoAhora).toBeNull();
    const oidos = bajar(caja, 440, 200, { indicadaKt: 150, trenAbajo: true });
    expect(oidos[0]?.canto).toBe("too low flaps");
    expect(oidos[0]!.pies).toBeLessThan(245);
    expect(oidos[0]!.pies).toBeGreaterThan(243);
    // Y con los flaps de aterrizar, nada.
    expect(caja.paso(lectura(190, { indicadaKt: 150, trenAbajo: true, flapsDeAterrizar: true }))).toBeNull();
  });

  it("en el suelo se calla y se olvida", () => {
    const caja = new ModoCuatro(MODO_4_DEL_MK_V);
    expect(caja.paso(lectura(450, { indicadaKt: 150 }))).toBe("too low gear");
    expect(caja.paso(lectura(0, { enTierra: true }))).toBeNull();
    expect(caja.puestoAhora).toBeNull();
  });
});

describe("el 4C con la caja de los modos 3 y 5, que es la misma", () => {
  /** Un despegue hasta `cima` pies y una bajada, con el tren arriba y flaps de despegar. */
  function despegarYBajar(cima: number, hasta: number) {
    const tres = new ModosTresYCinco({ modo3: MODO_3_DEL_MK_V, modo5: false });
    const cuatro = new ModoCuatro(MODO_4_DEL_MK_V);
    const oidos: { de: string; pies: number }[] = [];
    let reloj = 0;
    const paso = (pies: number, vertical: number, enTierra = false) => {
      reloj += DT;
      const l: Lectura = {
        enTierra,
        radioAltura: pies * PIE,
        altitud: pies * PIE,
        vertical,
        indicadaKt: 160,
        trenAbajo: false,
        flapsDeAterrizar: false,
        puntosBajoLaSenda: null,
        puntosDelLocalizador: null,
        dt: DT,
        reloj,
      };
      const t = tres.paso(l);
      const c4 = cuatro.paso({
        ...l,
        enLaFaseDeDespegue: tres.enLaFaseDeDespegue,
        sueloDelDespegue: tres.sueloDelDespegue,
      });
      if (c4) oidos.push({ de: c4, pies });
      else if (t) oidos.push({ de: t, pies });
    };
    paso(0, 0, true);
    let pies = 0;
    while (pies < cima) paso((pies = Math.min(cima, pies + (1500 / 60) * DT)), (1500 / 60) * PIE);
    while (pies > hasta) paso((pies -= (1500 / 60) * DT), -(1500 / 60) * PIE);
    return { oidos, despegue: tres.enLaFaseDeDespegue, suelo: tres.sueloDelDespegue };
  }

  it("subir hasta 400 ft y volver a bajar: don't sink primero y too low terrain al cruzar el suelo", () => {
    const { oidos, despegue, suelo } = despegarYBajar(400, 100);
    expect(despegue).toBe(true);
    expect(suelo).toBeGreaterThan(150);
    expect(oidos[0]?.de).toBe("don't sink");
    const terreno = oidos.find((o) => o.de === "too low terrain");
    expect(terreno, JSON.stringify(oidos)).toBeDefined();
    expect(terreno!.pies).toBeLessThan(suelo + 1);
    expect(terreno!.pies).toBeGreaterThan(suelo - 20);
  });

  it("un despegue que sube sin parar no oye nada del 4", () => {
    const { oidos } = despegarYBajar(2000, 1999);
    expect(oidos.filter((o) => o.de.startsWith("too low"))).toEqual([]);
  });
});

describe("sus cantos", () => {
  const cantos = ["too low terrain", "too low gear", "too low flaps"] as const;

  it("son de una caja, y los dice solo el avión cuya caja lleva el modo 4", () => {
    const claves = cantos.map((x) => claveDeCabina(x));
    expect(claves).toEqual(["cabina.tooLowTerrain", "cabina.tooLowGear", "cabina.tooLowFlaps"]);
    for (const k of claves) {
      expect(esDeUnaCaja(k!), k!).toBe(true);
      expect(DEL_MODO_4.has(k!), k!).toBe(true);
      for (const a of AIRCRAFT) expect(loDiceElAvion(k!, a), `${k} ${a.id}`).toBe(!!a.modo4DelAvisador);
    }
  });

  it("suenan con la voz de la máquina en los cuatro peldaños, y la instructora explica detrás en los tres de abajo", () => {
    for (const p of PELDANOS) {
      expect(cantaLaCabina(p, "maquina")).toBe(true);
      expect(laInstructoraLoExplica(p)).toBe(!canalesDe(p).cabina);
    }
  });

  it("esperan su toma: están en la lista de grabar y todavía no en el pack", () => {
    const recetas = Object.keys((manifiesto as { recetas: Record<string, unknown> }).recetas);
    for (const k of DEL_MODO_4) {
      expect(ESPERAN_SU_TOMA.has(k), k).toBe(true);
      expect(recetas, k).not.toContain(k);
    }
  });

  it("mandan en el orden de la caja (p. 40): por debajo de los mínimos, por encima del sink rate, del 3 y del 5", () => {
    expect(prioridadDe("cabina.minimums")).toBeGreaterThan(prioridadDe("cabina.tooLowTerrain"));
    expect(prioridadDe("cabina.tooLowTerrain")).toBeGreaterThan(prioridadDe("cabina.tooLowGear"));
    expect(prioridadDe("cabina.tooLowGear")).toBeGreaterThan(prioridadDe("cabina.tooLowFlaps"));
    expect(prioridadDe("cabina.tooLowFlaps")).toBeGreaterThan(prioridadDe("cabina.sinkRate"));
    expect(prioridadDe("cabina.sinkRate")).toBeGreaterThan(prioridadDe("cabina.dontSink"));
    expect(prioridadDe("cabina.dontSink")).toBeGreaterThan(prioridadDe("cabina.glideslope"));
  });
});

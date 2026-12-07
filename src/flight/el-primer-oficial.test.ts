/**
 * El primer oficial que dice que no (#95, H196): a la puerta de los quinientos
 * pies sin estabilizar, en el peldaño de cabina y en el avión de dos pilotos,
 * quien vigila dice «go around» una vez, y otra a los mínimos si no hubo
 * respuesta; en el de un piloto no lo dice nadie; abajo sigue la instructora;
 * y la frustrada de después se reconoce.
 *
 * Se vuela la final de la 12 de Los Rodeos sin navegador, con la aproximación
 * de verdad (`LaAproximacion`) y el mismo cableado que pone `game.ts`, que se
 * comprueba al final leyendo su fuente.
 */

import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import fuenteDelJuego from "../game.ts?raw";
import { ARAI, PYKASU, TIJERETA, YVAGA, type AircraftConfig } from "./aircraft";
import { LaAproximacion } from "./la-aproximacion";
import { Frustrada } from "./frustrada";
import { PELDANOS, type Peldano } from "./escalera";
import type { FlightState } from "./model";
import {
  ElPrimerOficial,
  llevaPrimerOficial,
  quienProponeIrse,
  type LlamadaDelPrimerOficial,
} from "./el-primer-oficial";
import { Reparto } from "../hechos";
import type { Vaca } from "../world/vaca";
import { TENERIFE_NORTE } from "../world/scenarios";
import { campoDeCasa, distanciaAlUmbral, umbralEnUso } from "../world/campo-del-vuelo";
import { CLAVE_DE_CABINA, claveDeCabina, loDiceElAvion } from "../audio/cabina";
import { ES_PY } from "../i18n/es-PY";
import { EN } from "../i18n/en";

const LOS_RODEOS = campoDeCasa(TENERIFE_NORTE);
const COTA = 630;

/** Un avión en la final, a `d` metros del umbral y `alto` sobre la pista. */
function enFinal(d: number, alto: number, vertical: number, airspeed: number): FlightState {
  const [ux, uz] = umbralEnUso(LOS_RODEOS);
  const h = (LOS_RODEOS.pista.heading * Math.PI) / 180;
  return {
    position: new Vector3(ux - Math.sin(h) * d, COTA + alto, uz + Math.cos(h) * d),
    heading: h,
    airspeed,
    verticalSpeed: vertical,
    heightAboveGround: alto,
    onGround: false,
  } as unknown as FlightState;
}

interface Oido {
  /** Lo que dijo el primer oficial, con la altura en pies. */
  readonly primerOficial: { readonly llamada: LlamadaDelPrimerOficial; readonly pies: number }[];
  /** Lo que propuso la instructora. */
  readonly instructora: string[];
  /** Si se reconoció una frustrada, y si fue tras su aviso. */
  readonly frustradas: boolean[];
}

/**
 * Una final de seiscientos pies a la toma, con `rapidez` veces la de
 * aproximación, cableada como en `game.ts`. Con `irseDesde`, a esa altura se
 * mete gas y se sube. Con `maquinaHasta`, la caja canta hasta esa altura por
 * debajo de la puerta.
 */
function volar(
  avion: AircraftConfig,
  peldano: Peldano,
  o: { rapidez: number; irseDesde?: number; maquinaHasta?: number },
): Oido {
  const hechos = new Reparto();
  const oido: Oido = { primerOficial: [], instructora: [], frustradas: [] };
  const po = new ElPrimerOficial();
  const frustrada = new Frustrada();
  hechos.on("proponenIrseAlAire", ({ motivo }) => {
    const quien = quienProponeIrse(peldano, avion, motivo);
    if (quien === "instructora") oido.instructora.push(motivo);
    else po.alaPuerta(quien);
  });
  hechos.on("minimos", () => po.aLosMinimos(peldano === "cabina"));
  let s = enFinal(3300, 190, -4, avion.approachSpeed);
  const aproximacion = new LaAproximacion({
    avion: () => avion,
    hechos,
    vaca: { quitar: () => {} } as unknown as Vaca,
    campoDeAhora: () => ({
      pista: LOS_RODEOS.pista,
      cota: COTA,
      alUmbral: distanciaAlUmbral(LOS_RODEOS, s.position.x, s.position.z),
      senda: null,
    }),
  });
  aproximacion.ordenes = "nunca";
  const v = avion.approachSpeed * o.rapidez;
  let alto = 190;
  let subiendo = false;
  for (let i = 0; i < 400 && alto > 15; i++) {
    if (o.irseDesde !== undefined && alto <= o.irseDesde) subiendo = true;
    const vertical = subiendo ? 6 : -4;
    alto += vertical * 0.5;
    if (subiendo && alto > 200) break;
    const d = alto / Math.tan((3 * Math.PI) / 180);
    s = enFinal(d, alto, vertical, v);
    aproximacion.paso({
      estado: s,
      acercandose: !subiendo,
      circuito: null,
      faseDeAhora: "final",
      techoDeNubes: null,
      terrenoDicho: null,
      vueloTerminado: false,
      enLaPuerta: { kt: v * 1.943844, puntos: 0, configurado: true, vertical: -4 },
    });
    const llamada = po.paso({
      altoSobreLaPista: alto,
      enElSuelo: false,
      vertical,
      suenaLaMaquina: o.maquinaHasta !== undefined && alto > o.maquinaHasta && alto < 153,
      pasadaLaPista: false,
    });
    if (llamada) oido.primerOficial.push({ llamada, pies: Math.round(alto / 0.3048) });
    if (
      frustrada.paso({ enFinal: true, sobreElSuelo: alto, vertical, enElSuelo: false })
    )
      oido.frustradas.push(po.seFue());
  }
  return oido;
}

describe("quién lleva primer oficial", () => {
  it("los reactores de dos pilotos con procedimiento leído, y no la avioneta", () => {
    expect(llevaPrimerOficial(ARAI)).toBe(true);
    expect(llevaPrimerOficial(YVAGA)).toBe(true);
    expect(llevaPrimerOficial(TIJERETA)).toBe(true);
    expect(llevaPrimerOficial(PYKASU)).toBe(false);
  });

  it("y dice la frase grabada de la orden, que ese avión canta", () => {
    expect(claveDeCabina("go around")).toBe("cabina.goAroundOrder");
    expect(CLAVE_DE_CABINA["go around"]).toBe("cabina.goAroundOrder");
    expect(loDiceElAvion("cabina.goAroundOrder", ARAI)).toBe(true);
  });
});

describe("el primer oficial a la puerta, en el peldaño de cabina", () => {
  it("rápido a la puerta: lo dice una vez allí y otra a los mínimos, y no más", () => {
    const oido = volar(ARAI, "cabina", { rapidez: 1.5 });
    expect(oido.instructora).toEqual([]);
    expect(oido.primerOficial.map((p) => p.llamada)).toEqual(["primera", "segunda"]);
    // La primera, a la puerta de los quinientos pies; la segunda, a los doscientos.
    expect(oido.primerOficial[0]!.pies).toBeLessThanOrEqual(500);
    expect(oido.primerOficial[0]!.pies).toBeGreaterThan(450);
    expect(oido.primerOficial[1]!.pies).toBeLessThanOrEqual(200);
    expect(oido.primerOficial[1]!.pies).toBeGreaterThan(150);
  });

  it("lo mismo en los de Boeing", () => {
    for (const avion of [YVAGA, TIJERETA]) {
      const oido = volar(avion, "cabina", { rapidez: 1.5 });
      expect(oido.primerOficial.map((p) => p.llamada)).toEqual(["primera", "segunda"]);
    }
  });

  it("estabilizada, no dice nada", () => {
    const oido = volar(ARAI, "cabina", { rapidez: 1 });
    expect(oido.primerOficial).toEqual([]);
    expect(oido.instructora).toEqual([]);
  });

  it("con la máquina cantando, espera a que acabe", () => {
    const oido = volar(ARAI, "cabina", { rapidez: 1.5, maquinaHasta: 130 });
    expect(oido.primerOficial[0]!.llamada).toBe("primera");
    expect(oido.primerOficial[0]!.pies).toBeLessThanOrEqual(Math.round(130 / 0.3048));
  });

  it("si quien vuela se va tras la primera, no hay segunda, y se le reconoce", () => {
    const oido = volar(ARAI, "cabina", { rapidez: 1.5, irseDesde: 120 });
    expect(oido.primerOficial.map((p) => p.llamada)).toEqual(["primera"]);
    expect(oido.frustradas).toEqual([true]);
  });

  it("tocar tierra o pasar la pista sin tocarla acaba la aproximación: irse después no es escucharle", () => {
    for (const fin of [
      { enElSuelo: true, pasadaLaPista: false },
      { enElSuelo: false, pasadaLaPista: true },
    ]) {
      const po = new ElPrimerOficial();
      po.alaPuerta("primerOficial");
      const bajando = { altoSobreLaPista: 150, enElSuelo: false, vertical: -4, suenaLaMaquina: false, pasadaLaPista: false };
      expect(po.paso(bajando)).toBe("primera");
      po.paso({ ...bajando, altoSobreLaPista: 3, vertical: -1, ...fin });
      expect(po.atento).toBe(false);
      expect(po.seFue()).toBe(false);
    }
  });

  it("y una frustrada sin su aviso es una frustrada de siempre", () => {
    const oido = volar(ARAI, "cabina", { rapidez: 1, irseDesde: 100 });
    expect(oido.primerOficial).toEqual([]);
    expect(oido.frustradas).toEqual([false]);
  });
});

describe("donde no hay primer oficial, o no le toca", () => {
  it("en el avión de un piloto, en el peldaño de cabina, no lo dice nadie", () => {
    const oido = volar(PYKASU, "cabina", { rapidez: 1.5 });
    expect(oido.primerOficial).toEqual([]);
    expect(oido.instructora).toEqual([]);
  });

  it("en los peldaños de abajo lo propone la instructora, y el primer oficial calla", () => {
    for (const peldano of PELDANOS.filter((p) => p !== "cabina")) {
      for (const avion of [ARAI, PYKASU]) {
        const oido = volar(avion, peldano, { rapidez: 1.5 });
        expect(oido.instructora).toEqual(["rapido"]);
        expect(oido.primerOficial).toEqual([]);
      }
    }
  });

  it("lo de los mínimos sin ver la pista y lo de la torre no es suyo", () => {
    expect(quienProponeIrse("cabina", ARAI, "sinPista")).toBe("nadie");
    expect(quienProponeIrse("cabina", ARAI, "salidaTapada")).toBe("nadie");
    expect(quienProponeIrse("cabina", ARAI, "cayendo")).toBe("primerOficial");
    expect(quienProponeIrse("cifra", ARAI, "cayendo")).toBe("instructora");
  });
});

describe("el cableado en el juego", () => {
  it("el peldaño de cabina ya no se calla a la puerta: se lo pasa al primer oficial", () => {
    expect(fuenteDelJuego).toContain("quienProponeIrse(this.tier.avisos, this.aircraft, motivo)");
    expect(fuenteDelJuego).toContain("this.primerOficial.alaPuerta(quien)");
    expect(fuenteDelJuego).toContain('this.primerOficial.aLosMinimos(this.tier.avisos === "cabina")');
    // La segunda, urgente: con el peso de una orden, la boca la tiraba por repetida.
    expect(fuenteDelJuego).toContain(
      'this.cantarLoGrabado("go around", undefined, llamada === "segunda" ? "urgente" : "mando")',
    );
    expect(fuenteDelJuego).not.toContain('if (this.tier.avisos === "cabina") return;\n      const clave: TranslationKey');
  });

  it("y la frustrada de después de su aviso lo reconoce en su tarjeta", () => {
    expect(fuenteDelJuego).toMatch(
      /this\.primerOficial\.seFue\(\)\s*\?\s*this\.avisoCon\("primerOficial\.escuchado"/,
    );
  });

  it("con sus rótulos en los dos idiomas, sin «mandar»", () => {
    for (const k of ["primerOficial.alAire", "primerOficial.otraVez", "primerOficial.escuchado"] as const) {
      expect(ES_PY[k]).toBeTruthy();
      expect(EN[k]).toBeTruthy();
      expect(ES_PY[k]).not.toMatch(/mand[aá]/i);
    }
    expect(ES_PY["primerOficial.alAire"]).toContain("go around");
    expect(EN["primerOficial.alAire"]).toContain("go around");
  });
});

/**
 * **El tráfico que el banco sienta en un puesto** (H152, ADR 0027): la palanca para ver en el navegador lo que solo
 * se había visto en las pruebas, la avioneta y el bimotor saliendo de cada puesto de la GA 1 de Los Rodeos y
 * llegando al AG1, y el reactor empujado del G2 de Tenerife Sur mientras quien juega vuelve al J1. Sin ella, el
 * juego elige el puesto que menos se rueda y nunca se ve más que uno.
 */
import { describe, expect, it } from "vitest";
import type { Aerodrome } from "./aerodrome";
import { conSuAerodromo, SCENARIOS } from "./scenarios";
import { sueloDelTrafico, type EnElPlano } from "./suelo-del-trafico";
import { crearTrafico, TIPOS, type TipoDeTrafico } from "./trafico";
import { RETENIDO } from "../flight/radio";

const QUIEN = "EC-BCO";
const PASO = 0.5;

const campo = async (id: string) => {
  const esc = await conSuAerodromo(SCENARIOS.find((e) => e.id === id)!);
  const aero = esc.aerodrome as Aerodrome;
  const cota = aero.elevationM ?? 0;
  const suelo = sueloDelTrafico(aero, esc.runway, aero.runways[0]?.widthM ?? 45)!;
  const puesto = (ref: string): EnElPlano => {
    const p = aero.parkingPositions!.find((q) => q.ref === ref)!;
    return { x: p.xy[0], z: -p.xy[1] };
  };
  const enCual = (q: EnElPlano | null | undefined) =>
    q ? aero.parkingPositions!.find((p) => Math.hypot(p.xy[0] - q.x, p.xy[1] + q.z) < 6)?.ref : undefined;
  const montar = (tipos: TipoDeTrafico[]) =>
    crearTrafico(esc.runway, cota, "ala-alta", "izquierda", 1, undefined, {
      tipos,
      quienJuega: () => null,
      tierra: () => ({ suelo, alto: () => cota }),
    });
  return { puesto, enCual, montar };
};

describe("el tráfico que el banco sienta en un puesto (H152)", async () => {
  const rodeos = await campo("tenerife-norte");
  const GENERAL = [TIPOS.avioneta, TIPOS.bimotor];

  it("de la GA 1 de Los Rodeos sale del puesto que se le pide y con el tipo que se le pide, esperando en él hasta que se le saca", () => {
    for (const ref of ["AG1", "AG2", "AG3"])
      for (const tipo of ["avioneta", "bimotor"] as const) {
        const caso = `${ref} ${tipo}`;
        const trafico = rodeos.montar(GENERAL);
        expect(trafico.paraElBanco(QUIEN, tipo, rodeos.puesto(ref)), caso).toBe(true);
        trafico.anuncia(QUIEN, RETENIDO);
        const donde = () => trafico.quienes().find((q) => q.matricula === QUIEN);
        const q0 = donde()!;
        expect(q0.tipo, caso).toBe(tipo);
        expect(rodeos.enCual(trafico.porDentro().find((q) => q.matricula === QUIEN)?.puesto), caso).toBe(ref);
        // Sentado, no se va ni se le olvida: lo que el banco tarde en sacarle.
        for (let t = 0; t < 600; t += PASO) trafico.paso(PASO);
        const q1 = donde();
        expect(q1, `${caso}: sigue ahí`).toBeDefined();
        expect(Math.hypot(q1!.x - q0.x, q1!.z - q0.z), caso).toBeLessThan(0.5);
        trafico.anuncia(QUIEN, "otro.rodando");
        for (let t = 0; t < 60; t += PASO) trafico.paso(PASO);
        const q2 = donde()!;
        expect(Math.hypot(q2.x - q0.x, q2.z - q0.z), `${caso}: sale`).toBeGreaterThan(30);
      }
  });

  it("y la gemela: llega al puesto que se le pide, el AG1, y sin pedirlo al AG2, que es al que menos se rueda (H149)", () => {
    for (const [pedido, llega] of [["AG1", "AG1"], [null, "AG2"]] as const) {
      const trafico = rodeos.montar([TIPOS.bimotor]);
      if (pedido) expect(trafico.paraElBanco(QUIEN, "bimotor", rodeos.puesto(pedido))).toBe(true);
      trafico.anuncia(QUIEN, "otro.enCola", true);
      let ultimo: { x: number; z: number } | undefined;
      for (let t = 0; t < 900; t += PASO) {
        trafico.paso(PASO);
        const q = trafico.quienes().find((x) => x.matricula === QUIEN);
        if (!q) break;
        ultimo = { x: q.x, z: q.z };
      }
      expect(rodeos.enCual(ultimo), `pedido ${pedido}`).toBe(llega);
    }
  });

  it("un tipo que no vuela en ese campo no se sienta", () => {
    expect(rodeos.montar(GENERAL).paraElBanco(QUIEN, "reactor", rodeos.puesto("AG1"))).toBe(false);
  });

  it("en Tenerife Sur, el reactor sentado en el G2 espera enganchado al tractor y empuja al sacarle", async () => {
    const sur = await campo("tenerife-sur");
    const trafico = sur.montar([TIPOS.reactor]);
    expect(trafico.paraElBanco(QUIEN, "reactor", sur.puesto("G2"))).toBe(true);
    trafico.anuncia(QUIEN, RETENIDO);
    expect(sur.enCual(trafico.porDentro().find((q) => q.matricula === QUIEN)?.puesto)).toBe("G2");
    for (let t = 0; t < 120; t += PASO) trafico.paso(PASO);
    expect(trafico.tramosQueTienen().some((x) => x.matricula === QUIEN && x.empuja), "no empuja sin sacarle").toBe(false);
    trafico.anuncia(QUIEN, "otro.rodando");
    let empujo = false;
    for (let t = 0; t < 120 && !empujo; t += PASO) {
      trafico.paso(PASO);
      empujo = trafico.tramosQueTienen().some((x) => x.matricula === QUIEN && x.empuja);
    }
    expect(empujo, "empuja").toBe(true);
  });
});

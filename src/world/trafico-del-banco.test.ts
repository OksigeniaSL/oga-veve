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
import { MORRO_DEL_TRAFICO } from "./rueda-de-morro";
import { separacionEnTierra } from "./plan-de-vuelo";
import { AIRCRAFT } from "../flight/aircraft";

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
  return { puesto, enCual, montar, esc, cota, suelo, aero };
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

  /*
   * **Y lo que se vio con ella en el navegador**: el que espera para salir del AG1, el AG2 y el AG3 tenía la rueda de
   * morro a seis metros y medio de la parada, por delante, y miraba al 139, al 137 y al 255. Sale hacia delante sin dar
   * la vuelta, y se le quitaba lo de la rueda por delante como al que la da. Ver `detrasDeLaRueda`.
   */
  it("el que espera para salir del AG1, el AG2 y el AG3 tiene la rueda de morro en la parada y mira como aparca", () => {
    const APARCA = { AG1: 115, AG2: 134, AG3: 224 } as const;
    for (const ref of ["AG1", "AG2", "AG3"] as const)
      for (const tipo of ["avioneta", "bimotor"] as const) {
        const caso = `${ref} ${tipo}`;
        const trafico = rodeos.montar(GENERAL);
        trafico.paraElBanco(QUIEN, tipo, rodeos.puesto(ref));
        trafico.anuncia(QUIEN, RETENIDO);
        trafico.paso(0.1);
        const q = trafico.quienes().find((x) => x.matricula === QUIEN)!;
        const r = (q.rumbo * Math.PI) / 180;
        const rueda = MORRO_DEL_TRAFICO[tipo].rueda;
        const morro = { x: q.x + Math.sin(r) * rueda, z: q.z - Math.cos(r) * rueda };
        const p = rodeos.puesto(ref);
        expect(Math.abs(((q.rumbo - APARCA[ref] + 540) % 360) - 180), `${caso}: al ${q.rumbo.toFixed(0)}`).toBeLessThan(3);
        expect(Math.hypot(morro.x - p.x, morro.z - p.z), `${caso}: la rueda de morro`).toBeLessThan(0.5);
        const suyo = trafico.porDentro().find((x) => x.matricula === QUIEN)!.puesto!;
        expect(Math.hypot(suyo.x - p.x, suyo.z - p.z), `${caso}: su puesto`).toBeLessThan(0.5);
      }
  });

  /*
   * Sin pedirlo, al que menos se rueda: era el AG2 (H149), y desde que la GA 2 se le da al llegar, de día y si se deja
   * remolcar, es el AG7, hasta la parada de la W, y el tractor la mete de espaldas (H162).
   */
  it("y la gemela: llega al puesto que se le pide, el AG1, y sin pedirlo al que menos se rueda, el AG7 (H149, H162)", () => {
    for (const [pedido, llega] of [["AG1", "AG1"], [null, "AG7"]] as const) {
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

  /*
   * **Y sentado al lado de quien juega, sigue sentado.** En el navegador, la avioneta sentada en el AG2 con quien juega
   * en el AG3 desaparecía a los treinta segundos: cedía el paso a su raya, y con la paciencia acabada se retiraba.
   */
  it("sentado al lado de quien juega, sigue esperando en su puesto lo que tarde el banco", () => {
    const [x, z] = [rodeos.puesto("AG3").x, rodeos.puesto("AG3").z];
    // Y su raya por delante, la de salir del AG3: por su vuelta y por la raya del AG3 hacia la Y, a ocho metros de la del AG2.
    const ag3 = rodeos.aero.parkingPositions!.find((p) => p.ref === "AG3")!;
    const porDondeVa = [...ag3.aip!.vueltaDeSalida!.raya, ...[...ag3.entrada!].reverse()].map(([px, py]) => ({ x: px, z: -py }));
    const tu = { alUmbral: null, enLaPista: false, enTierra: { x, z, separacion: 20, porDondeVa, esperandoLaPista: false, ruta: porDondeVa } };
    for (const ref of ["AG1", "AG2"]) {
      const trafico = crearTrafico(rodeos.esc.runway, rodeos.cota, "ala-alta", "izquierda", 1, undefined, {
        tipos: GENERAL,
        quienJuega: () => tu,
        tierra: () => ({ suelo: rodeos.suelo, alto: () => rodeos.cota, tuPuesto: { x, z, semiala: 5.5 } }),
      });
      trafico.paraElBanco(QUIEN, "avioneta", rodeos.puesto(ref));
      trafico.anuncia(QUIEN, RETENIDO);
      const q0 = trafico.quienes().find((q) => q.matricula === QUIEN)!;
      for (let t = 0; t < 300; t += PASO) trafico.paso(PASO);
      const q1 = trafico.quienes().find((q) => q.matricula === QUIEN);
      expect(q1, `${ref}: sigue ahí`).toBeDefined();
      expect(Math.hypot(q1!.x - q0.x, q1!.z - q0.z), ref).toBeLessThan(0.5);
    }
  });

  /*
   * **Y el que retiene la torre de verdad, igual.** Quieto en su puesto con la marca de `RETENIDO` quiere rodar, y cerca de
   * tu raya `cedeA` le paraba: con la paciencia contigo acabada, la red del que se queda parado por ti le retiraba a los
   * treinta segundos. Parado por su tope no cede a nadie: espera a que le den la salida.
   */
  it("el que retiene la torre en su puesto, cerca de tu raya, espera a que le suelten y no se retira", () => {
    const [x, z] = [rodeos.puesto("AG3").x, rodeos.puesto("AG3").z];
    const ag3 = rodeos.aero.parkingPositions!.find((p) => p.ref === "AG3")!;
    const porDondeVa = [...ag3.aip!.vueltaDeSalida!.raya, ...[...ag3.entrada!].reverse()].map(([px, py]) => ({ x: px, z: -py }));
    const tu = { alUmbral: null, enLaPista: false, enTierra: { x, z, separacion: 20, porDondeVa, esperandoLaPista: false, ruta: porDondeVa } };
    const trafico = crearTrafico(rodeos.esc.runway, rodeos.cota, "ala-alta", "izquierda", 1, undefined, {
      tipos: [TIPOS.avioneta],
      quienJuega: () => tu,
      tierra: () => ({ suelo: rodeos.suelo, alto: () => rodeos.cota, tuPuesto: { x, z, semiala: 5.5 } }),
    });
    trafico.anuncia(QUIEN, RETENIDO);
    const q0 = trafico.quienes().find((q) => q.matricula === QUIEN)!;
    expect(rodeos.enCual(trafico.porDentro().find((q) => q.matricula === QUIEN)?.puesto)).toBe("AG1");
    let seFue: number | null = null;
    for (let t = 0; t < 120 && seFue === null; t += PASO) {
      trafico.paso(PASO);
      if (!trafico.quienes().some((q) => q.matricula === QUIEN)) seFue = t;
    }
    expect(seFue, "se retira").toBeNull();
    const q1 = trafico.quienes().find((q) => q.matricula === QUIEN)!;
    expect(Math.hypot(q1.x - q0.x, q1.z - q0.z)).toBeLessThan(0.5);
    expect(trafico.porDentro().find((q) => q.matricula === QUIEN)!.cedido, "no cuenta como cedido").toBe(0);
  });

  /*
   * **Y con quien juega aparcado en el AG1, la avioneta del AG2 y del AG3 pasa por la boca de la Y.** Se paraba a treinta
   * metros de él, cediéndole el paso con la semiala del reactor, y a los treinta segundos la red la retiraba. Parado, su
   * avión es un obstáculo quieto: basta con que no se toquen las alas de los dos.
   */
  it("con quien juega aparcado en el AG1, la avioneta del AG2 y del AG3 sale por la boca de la Y sin pararse por él", () => {
    const ag1 = rodeos.aero.parkingPositions!.find((p) => p.ref === "AG1")!;
    const boca = { x: ag1.entrada![0]![0], z: -ag1.entrada![0]![1] };
    const { x, z } = rodeos.puesto("AG1");
    const jaz20 = AIRCRAFT.find((a) => a.id === "jaz-20")!;
    const enTierra = { x, z, separacion: separacionEnTierra(jaz20.wingSpan), semiala: jaz20.wingSpan / 2, porDondeVa: [], esperandoLaPista: false, ruta: [] };
    const tu = { alUmbral: null, enLaPista: false, enTierra };
    for (const ref of ["AG2", "AG3"]) {
      const trafico = crearTrafico(rodeos.esc.runway, rodeos.cota, "ala-alta", "izquierda", 1, undefined, {
        tipos: [TIPOS.avioneta],
        quienJuega: () => tu,
        tierra: () => ({ suelo: rodeos.suelo, alto: () => rodeos.cota, tuPuesto: { x, z, semiala: jaz20.wingSpan / 2 } }),
      });
      trafico.paraElBanco(QUIEN, "avioneta", rodeos.puesto(ref));
      trafico.anuncia(QUIEN, RETENIDO);
      trafico.anuncia(QUIEN, "otro.rodando");
      let cerca = Infinity;
      let cerDeTi = Infinity;
      for (let t = 0; t < 150; t += PASO) {
        trafico.paso(PASO);
        const q = trafico.quienes().find((q) => q.matricula === QUIEN);
        if (!q) break;
        cerca = Math.min(cerca, Math.hypot(q.x - boca.x, q.z - boca.z));
        cerDeTi = Math.min(cerDeTi, Math.hypot(q.x - x, q.z - z));
      }
      expect(cerca, `${ref}: pasa por la boca de la Y`).toBeLessThan(3);
      // Y sin tocarse las alas: las dos semialas y tres metros entre puntas.
      expect(cerDeTi, ref).toBeGreaterThan(jaz20.wingSpan / 2 + TIPOS.avioneta.envergadura / 2 + 3);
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

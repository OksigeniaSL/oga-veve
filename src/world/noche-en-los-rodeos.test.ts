/**
 * **La noche en la aviación general de Los Rodeos** (ADR 0025, enmienda H154). AD 2-GCXO (AMDT 413/26, 26-NOV-26):
 * la GA 2 está «restricted from sunset to sunrise» (casilla 20.1.4), y quien vuela VFR de noche tiene que estar en la
 * plataforma comercial antes de que anochezca y, si llega de noche, aparca en ella con el sígame (22.5). De día, todo
 * como estaba; entre la puesta y la noche, sin la GA 2; de noche, ni la GA 1 ni la GA 2: el 17 y el 19, los de la
 * plataforma comercial de los que una avioneta sale por sus medios.
 */
import { describe, expect, it } from "vitest";
import { AIRCRAFT } from "../flight/aircraft";
import { vaALaPasarela } from "../flight/velocidades-en-tierra";
import type { Aerodrome, Punto } from "./aerodrome";
import { PlanDeVuelo } from "./plan-de-vuelo";
import { abiertoConElSol, SOL_DE_NOCHE, SOL_EN_EL_HORIZONTE, tramoDelSol } from "./puestos-del-aip";
import { conSuAerodromo, SCENARIOS } from "./scenarios";
import { sueloDelTrafico, type EnElPlano } from "./suelo-del-trafico";
import { pasarelaDelTrafico, pistaQuePideConSuMargen, TIPOS } from "./trafico";

const delCampo = async (id: string) => {
  for (const e of SCENARIOS) {
    const c = await conSuAerodromo(e);
    if (c.aerodrome?.id === id) return c;
  }
  throw new Error(id);
};
type Campo = Awaited<ReturnType<typeof delCampo>>;
const avion = (id: string) => AIRCRAFT.find((a) => a.id === id)!;
const cabeceras = (c: Campo) => [c.runway.heading, (c.runway.heading + 180) % 360];
/** El plan de quien juega con el sol a `sol` grados; `null`, sin hora, que es de día. */
const planDe = (c: Campo, id: string, rumbo: number, sol: number | null) => {
  const plan = new PlanDeVuelo(c.aerodrome!, { ...c.runway, heading: rumbo }, () => 600, avion(id));
  plan.deContacto = vaALaPasarela(avion(id));
  plan.alturaDelSol = () => sol;
  return plan;
};
const puestoDeSalida = (c: Campo, plan: PlanDeVuelo) => {
  const [x, z] = plan.arranque()!;
  return c.aerodrome!.parkingPositions!.find((p) => Math.hypot(p.xy[0] - x, p.xy[1] + z) < 1)?.ref;
};
const puestoDe = (a: Aerodrome, q: EnElPlano) => a.parkingPositions!.find((p) => Math.hypot(p.xy[0] - q.x, p.xy[1] + q.z) < 2)?.ref ?? undefined;
type ConLlegada = { puestoDeLlegada(p: Punto, f: boolean): { ref: string | null; xy: Punto } | null };

const GA_1 = ["AG1", "AG2", "AG3"];
const GA_2 = ["AG4", "AG5", "AG6", "AG7"];
const AG = [...GA_1, ...GA_2];
/** Los de la plataforma comercial de los que se sale por sus medios: el 17 y el 19, por la F, y desde la H164 los ocho del 28 al 38. */
const COMERCIAL = ["17", "19", "28", "30", "32", "34", "35", "36", "37", "38"];
const AVIONETAS = ["jaz-20", "jaz-25", "jaz-40"];

/** El sol de cada tramo, grados: de día, entre la puesta y la noche, y de noche. */
const DE_DIA = 20;
const AL_PONERSE = -3;
const DE_NOCHE = -20;

describe("Los Rodeos, la aviación general de noche (H154)", async () => {
  const campo = await delCampo("GCXO");
  const aero = campo.aerodrome!;
  const puesto = (ref: string) => aero.parkingPositions!.find((p) => p.ref === ref)!;

  it("la ficha dice cuándo cierra cada uno, con la casilla 20.1.4 y la 22.5 de su fuente", () => {
    for (const ref of GA_1) expect(puesto(ref).aip?.cierra, ref).toBe("alAnochecer");
    for (const ref of GA_2) expect(puesto(ref).aip?.cierra, ref).toBe("alPonerseElSol");
    for (const p of aero.parkingPositions!) if (!AG.includes(p.ref ?? "")) expect(p.aip?.cierra, p.ref ?? "").toBeUndefined();
    expect(aero.aipPuestos?.deNoche).toMatch(/20\.1\.4.*from sunset to sunrise.*22\.5/);
  });

  it("la puesta del sol con el borde de arriba en el horizonte, y la noche con el sol a seis grados por debajo", () => {
    expect(SOL_EN_EL_HORIZONTE).toBeCloseTo(-0.833, 3);
    expect(SOL_DE_NOCHE).toBe(-6);
    const ga1 = puesto("AG1").aip;
    const ga2 = puesto("AG4").aip;
    expect([0, -0.5, -1, -5.9, -6.1].map((s) => abiertoConElSol(ga2, s))).toEqual([true, true, false, false, false]);
    expect([0, -0.5, -1, -5.9, -6.1].map((s) => abiertoConElSol(ga1, s))).toEqual([true, true, true, true, false]);
    expect(abiertoConElSol(ga2, null)).toBe(true);
    expect([null, 10, -0.5, -1, -5.9, -6.1].map(tramoDelSol)).toEqual([2, 2, 2, 1, 1, 0]);
  });

  it("de día, quien juega sale como estaba: el JAZ 20 y el JAZ 40 por la 30 de la GA 2, y si no, del AG1", () => {
    for (const sol of [null, DE_DIA])
      for (const id of AVIONETAS)
        for (const rumbo of cabeceras(campo)) {
          const plan = planDe(campo, id, rumbo, sol);
          expect(plan.reiniciar()).toBe(true);
          const ref = puestoDeSalida(campo, plan);
          const caso = `${id} ${rumbo.toFixed(0)} con el sol a ${sol}`;
          expect(AG, caso).toContain(ref);
          if (id === "jaz-25" || Math.cos((rumbo * Math.PI) / 180) > 0 === Math.cos((campo.runway.heading * Math.PI) / 180) > 0)
            expect(ref, caso).toBe("AG1");
        }
  });

  it("al ponerse el sol, quien juega no sale de la GA 2: del AG1 por las dos cabeceras", () => {
    for (const id of AVIONETAS)
      for (const rumbo of cabeceras(campo)) {
        const plan = planDe(campo, id, rumbo, AL_PONERSE);
        expect(plan.reiniciar()).toBe(true);
        expect(puestoDeSalida(campo, plan), `${id} ${rumbo.toFixed(0)}`).toBe("AG1");
      }
  });

  it("de noche, quien juega con la avioneta sale de la plataforma comercial, del 17 o del 19, y llega a ella desde cualquier doble raya", () => {
    for (const id of AVIONETAS)
      for (const rumbo of cabeceras(campo)) {
        const caso = `${id} ${rumbo.toFixed(0)}`;
        const plan = planDe(campo, id, rumbo, DE_NOCHE);
        expect(plan.reiniciar(), caso).toBe(true);
        expect(COMERCIAL, caso).toContain(puestoDeSalida(campo, plan));
        const llegadas = aero.holdingPositions.map((h) => (plan as unknown as ConLlegada).puestoDeLlegada(h.xy, false)?.ref);
        expect(llegadas.length, caso).toBeGreaterThan(0);
        for (const ref of llegadas) expect(COMERCIAL, caso).toContain(ref);
      }
  });

  it("y entre la puesta y la noche llega a la GA 1, nunca a la GA 2", () => {
    for (const id of AVIONETAS)
      for (const rumbo of cabeceras(campo)) {
        const plan = planDe(campo, id, rumbo, AL_PONERSE);
        plan.reiniciar();
        for (const h of aero.holdingPositions) {
          const ref = (plan as unknown as ConLlegada).puestoDeLlegada(h.xy, false)?.ref ?? "";
          expect(GA_2, `${id} ${rumbo.toFixed(0)} desde ${h.xy}`).not.toContain(ref);
        }
      }
  });

  it("el mismo plan cambia de puestos si cae la noche, y los guarda por tramo", () => {
    let sol: number | null = DE_DIA;
    const plan = planDe(campo, "jaz-20", campo.runway.heading, null);
    plan.alturaDelSol = () => sol;
    plan.reiniciar();
    const llega = (h: Punto) => (plan as unknown as ConLlegada).puestoDeLlegada(h, false)?.ref;
    const h = aero.holdingPositions[0]!.xy;
    // De día, desde esta doble raya, a la GA 2, que es lo que menos se rueda, parando en la W (H159).
    const deDia = llega(h);
    expect(GA_2).toContain(deDia);
    sol = DE_NOCHE;
    expect(COMERCIAL).toContain(llega(h));
    sol = DE_DIA;
    expect(llega(h)).toBe(deDia);
  });

  it("los turbohélices y los reactores de quien juega, de noche como de día, saliendo y llegando", () => {
    for (const a of AIRCRAFT.filter((x) => !AVIONETAS.includes(x.id) && !x.helicoptero))
      for (const rumbo of cabeceras(campo)) {
        const dia = planDe(campo, a.id, rumbo, DE_DIA);
        const noche = planDe(campo, a.id, rumbo, DE_NOCHE);
        dia.reiniciar();
        noche.reiniciar();
        expect(puestoDeSalida(campo, noche), `${a.id} ${rumbo.toFixed(0)}`).toBe(puestoDeSalida(campo, dia));
        const llegadas = (plan: PlanDeVuelo) => aero.holdingPositions.map((h) => (plan as unknown as ConLlegada).puestoDeLlegada(h.xy, false)?.ref);
        expect(llegadas(noche), `${a.id} ${rumbo.toFixed(0)}, llegando`).toEqual(llegadas(dia));
      }
  });

  it("el tráfico: la avioneta y el bimotor, de noche, salen del 17 o del 19 y llegan a ellos; al ponerse el sol, la GA 1; los demás, igual", () => {
    for (const heading of cabeceras(campo)) {
      const suelos = new Map(
        [DE_DIA, AL_PONERSE, DE_NOCHE].map((sol) => [sol, sueloDelTrafico(aero, { ...campo.runway, heading }, aero.runways[0]?.widthM ?? 45, undefined, () => sol)!]),
      );
      for (const t of Object.values(TIPOS)) {
        const pas = pasarelaDelTrafico(t);
        const de = new Map<number, string | undefined>();
        const a = new Map<number, (string | undefined)[]>();
        for (const [sol, suelo] of suelos) {
          const sale = suelo.salida(undefined, undefined, pistaQuePideConSuMargen(t), pas, undefined, undefined, t.envergadura)!;
          de.set(sol, puestoDe(aero, sale.camino[0]!));
          const llegadas: (string | undefined)[] = [];
          for (let d = t.toca + t.frena; d < 3000; d += 300) {
            const llega = suelo.llegada(d, undefined, undefined, pas, undefined, undefined, t.envergadura);
            if (llega) llegadas.push(puestoDe(aero, llega.camino.at(-1)!));
          }
          a.set(sol, llegadas);
        }
        const caso = `${t.id} ${heading.toFixed(0)}`;
        expect(a.get(DE_NOCHE)!.length, caso).toBeGreaterThan(0);
        if (t.envergadura < 15) {
          expect(GA_1, caso).toContain(de.get(DE_DIA));
          expect(GA_1, caso).toContain(de.get(AL_PONERSE));
          expect(COMERCIAL, caso).toContain(de.get(DE_NOCHE));
          for (const r of a.get(AL_PONERSE)!) expect(GA_1, caso).toContain(r);
          for (const r of a.get(DE_NOCHE)!) expect(COMERCIAL, caso).toContain(r);
        } else {
          expect(de.get(DE_NOCHE), caso).toBe(de.get(DE_DIA));
          expect(a.get(DE_NOCHE), caso).toEqual(a.get(DE_DIA));
        }
      }
    }
  });

  it("de noche, con el 17 y el 19 cogidos, la avioneta del tráfico tampoco va a la aviación general", () => {
    const suelo = sueloDelTrafico(aero, campo.runway, aero.runways[0]?.widthM ?? 45, undefined, () => DE_NOCHE)!;
    const t = TIPOS.avioneta;
    const ocupados = COMERCIAL.map((ref) => ({ x: puesto(ref).xy[0], z: -puesto(ref).xy[1], semiala: t.envergadura / 2 }));
    const otra = suelo.salida(undefined, undefined, pistaQuePideConSuMargen(t), undefined, { semiala: t.envergadura / 2, ocupados }, undefined, t.envergadura)!;
    expect(AG).not.toContain(puestoDe(aero, otra.camino[0]!));
  });
});

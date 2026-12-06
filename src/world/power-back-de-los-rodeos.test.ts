/**
 * **El power-back de los turbohélices en Los Rodeos** (ADR 0025, enmienda H165): de los «R» con la observación (1) de
 * la PDC 1.3 —«Push-back exit (Power-back prior clearance)»— un turbohélice de hasta un AT72 sale marcha atrás con sus
 * hélices, con la petición y el permiso en el momento (AD 2-GCXO, casilla 20.1.2 B y H), hasta el eje de la calle
 * (20.1.2 D). Va por la misma trayectoria que el tractor, sin tractor ni nadie enchufado al avión.
 */
import { describe, expect, it } from "vitest";
import { AIRCRAFT } from "../flight/aircraft";
import PDC from "../../data/aerodromes/aip/gcxo.pdc.json";
import { type Punto } from "./aerodrome";
import { PlanDeVuelo } from "./plan-de-vuelo";
import { delAipEn, salePorPotencia } from "./puestos-del-aip";
import { edificiosDePasarela, empujeDesdeElPuesto, entradaDelPuesto, Remolque, sacaBienPorSuRaya, salePorSuRayaConPotencia, type PuntoXZ } from "./remolque";
import { pavimentoDibujado, type Ruta } from "./rodaje";
import { conLaRuedaEn, morroDe, ruedaDeMorroEn } from "./rueda-de-morro";
import { empujaSobrePavimento } from "./ruedas-en-el-empuje";
import { conSuAerodromo, SCENARIOS } from "./scenarios";

const avion = (id: string) => AIRCRAFT.find((a) => a.id === id)!;
const campos = await Promise.all(SCENARIOS.map((e) => conSuAerodromo(e)));
const campo = campos.find((c) => c.aerodrome?.id === "GCXO")!;
const aero = campo.aerodrome!;
const cabeceras = [campo.runway.heading, (campo.runway.heading + 180) % 360];
const rutaDe = (plan: PlanDeVuelo) => (plan as unknown as { ruta: Ruta }).ruta;
const conMotor = (id: string) => ({ motor: avion(id).sound.engine, envergadura: avion(id).wingSpan });

/** Lo que dista un punto del mundo del eje más cercano de una de estas calles, m. */
const alEjeDe = (p: PuntoXZ, refs: readonly string[]): number => {
  let d = Infinity;
  for (const t of aero.taxiways ?? []) {
    if (!t.ref || !refs.includes(t.ref) || t.soloPintada) continue;
    for (let i = 1; i < t.path.length; i++) {
      const [a, b] = [t.path[i - 1]!, t.path[i]!];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const k = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (-p.z - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      d = Math.min(d, Math.hypot(a[0] + dx * k - p.x, a[1] + dy * k + p.z));
    }
  }
  return d;
};

/** El power-back de un puesto, como lo hace el juego (`prepararElRemolque`); `null` si de ahí no sale así. */
function powerBackDe(id: string, rumbo: number, ref: string) {
  const a = avion(id);
  const plan = new PlanDeVuelo(aero, { ...campo.runway, heading: rumbo }, () => 600, a);
  plan.deContacto = false;
  plan.puestoPedido = ref;
  if (!plan.reiniciar()) return null;
  const [x, z] = plan.arranque()!;
  const entrada = entradaDelPuesto(aero, x, z);
  if (!plan.porPotenciaDe([x, -z]) || !salePorSuRayaConPotencia(delAipEn(aero, x, z), entrada)) return null;
  const raya = plan.rutaVisible().map(([px, pz]) => ({ x: px, z: pz }));
  const morro = morroDe(a);
  const e = empujeDesdeElPuesto({ x, z }, edificiosDePasarela(aero), raya, entrada, a.batalla, (r) => conLaRuedaEn({ x, z }, r, morro));
  return e?.empuje ? { ...e, empuje: e.empuje, raya, plan, puesto: { x, z } } : null;
}

/** Los de AT72, «R» y con la (1): del 15, el 16, el 20 y el 21 se sale a la R; del 29, el 31 y el 33, a la Z (PDC 1.3, (4)). */
const A_LA_R = ["15", "16", "20", "21"];
const A_LA_Z = ["29", "31", "33"];

describe("el power-back de Los Rodeos", () => {
  it("la ficha lo trae en los «R» con la (1), con su fuente, y solo en Los Rodeos", () => {
    const conLaUno = (PDC.puestos as { ref: string; salida: string; obs: string | null }[])
      .filter((p) => p.salida === "R" && (p.obs ?? "").includes("(1)"))
      .map((p) => p.ref);
    const enLaFicha = aero.parkingPositions!.filter((p) => p.aip?.porPotencia).map((p) => p.ref!);
    expect(enLaFicha.length).toBe(16);
    for (const ref of enLaFicha) expect(conLaUno, ref).toContain(ref);
    // Ni el 17 ni el 19, «A»; ni los «A-R» del 28 al 37, que salen hacia delante; ni la aviación general.
    for (const ref of ["17", "19", "28", "34", "35", "38", "AG1"]) expect(enLaFicha, ref).not.toContain(ref);
    expect(aero.aipPuestos?.porPotencia?.hasta).toBe("AT72");
    expect(aero.aipPuestos?.porPotencia?.fuente).toMatch(/Power-back prior clearance/);
    expect(aero.aipPuestos?.porPotencia?.fuente).toMatch(/20\.1\.2/);
    for (const c of campos) if (c.aerodrome && c.aerodrome.id !== "GCXO") expect(c.aerodrome.aipPuestos?.porPotencia, c.aerodrome.id).toBeUndefined();
  });

  it("lo hacen los dos turbohélices de quien juega, y no los reactores ni los de pistón; ni en un «A»", () => {
    const quince = delAipEn(aero, ...((p) => [p.xy[0], -p.xy[1]] as const)(aero.parkingPositions!.find((p) => p.ref === "15")!));
    const diecinueve = delAipEn(aero, ...((p) => [p.xy[0], -p.xy[1]] as const)(aero.parkingPositions!.find((p) => p.ref === "19")!));
    for (const id of ["jaz-50", "jaz-60"]) {
      expect(salePorPotencia(aero, quince, conMotor(id)), id).toBe(true);
      expect(salePorPotencia(aero, diecinueve, conMotor(id)), id).toBe(false);
    }
    for (const id of ["jaz-20", "jaz-40", "jaz-90", "jaz-110", "jaz-120"]) expect(salePorPotencia(aero, quince, conMotor(id)), id).toBe(false);
    // Uno más grande que un AT72, por escrito y con antelación (20.1.2 H): aquí no.
    expect(salePorPotencia(aero, quince, { motor: "turboprop", envergadura: 30 })).toBe(false);
    expect(salePorPotencia(aero, quince, { motor: "turboprop", envergadura: 27.05 })).toBe(true);
  });

  it.each([...A_LA_R.map((r) => [r, "R"] as const), ...A_LA_Z.map((r) => [r, "Z"] as const)])(
    "del %s, marcha atrás por su raya hasta el eje de la %s, sin sacar una rueda del pavimento, y la ruta sigue de ahí",
    (ref, calle) => {
      const pavimento = pavimentoDibujado(aero);
      for (const id of ["jaz-50", "jaz-60"])
        for (const rumbo of cabeceras) {
          const pb = powerBackDe(id, rumbo, ref);
          const que = `${id} ${rumbo.toFixed(0)} ${ref}`;
          expect(pb, que).not.toBeNull();
          const { empuje, raya } = pb!;
          expect(sacaBienPorSuRaya(pb!, raya), que).toBe(true);
          expect(empujaSobrePavimento(avion(id), empuje.poses, pavimento), que).toBe(true);
          const fin = empuje.poses.at(-1)!;
          // Hasta el eje de la calle (20.1.2 D): el centro y la rueda de morro, a menos de metro y medio.
          expect(alEjeDe(fin, [calle]), que).toBeLessThan(1.5);
          expect(alEjeDe(ruedaDeMorroEn(fin, fin.rumbo, morroDe(avion(id))), [calle]), que).toBeLessThan(1.5);
          // De espaldas: lo primero que hace es irse hacia la cola, alejándose de la parada.
          const p0 = empuje.poses[0]!;
          const p5 = empuje.poses.find((q) => Math.hypot(q.x - p0.x, q.z - p0.z) > 5)!;
          const haciaDelante = { x: Math.sin(p0.rumbo), z: -Math.cos(p0.rumbo) };
          expect((p5.x - p0.x) * haciaDelante.x + (p5.z - p0.z) * haciaDelante.z, que).toBeLessThan(0);
          // Y la ruta empieza en el puesto y va por su calle: no sale hacia delante por la F.
          expect(rutaDe(pb!.plan).letras[0], que).toBe(calle);
        }
    },
  );

  it("sin tractor: no hay cable, la rueda de morro no sube, y al parar se frena y ya es de sus pilotos", () => {
    const pb = powerBackDe("jaz-50", cabeceras[0]!, "15")!;
    const r = new Remolque(pb.empuje, { batalla: avion("jaz-50").batalla, envergadura: avion("jaz-50").wingSpan, sinVilo: true });
    r.porPotencia = true;
    expect(r.fase).toBe("enganchado");
    expect(r.conCable).toBe(false);
    r.empezar();
    const fases = new Set<string>();
    for (let t = 0; t < 600 && !r.libre; t += 0.1) {
      r.paso(0.1);
      fases.add(r.fase);
      expect(r.conCable).toBe(false);
      expect(r.ruedaEnVilo).toBe(0);
    }
    expect(r.libre).toBe(true);
    expect([...fases]).toEqual(["empujando", "frenado", "libre"]);
    const fin = pb.empuje.poses.at(-1)!;
    expect(Math.hypot(r.avion.x - fin.x, r.avion.z - fin.z)).toBeLessThan(0.05);
  });

  it("y de un «R» que no es de AT72 ni de los que la llevan, como antes: el JAZ 50 del 19, hacia delante por la F", () => {
    const plan = new PlanDeVuelo(aero, { ...campo.runway, heading: cabeceras[1]! }, () => 600, avion("jaz-50"));
    plan.deContacto = false;
    plan.puestoPedido = "19";
    expect(plan.reiniciar()).toBe(true);
    const [x, z] = plan.arranque()!;
    expect(plan.porPotenciaDe([x, -z])).toBe(false);
    expect(rutaDe(plan).letras[0]).toBe("F");
    const p: Punto = [x, -z];
    expect(aero.parkingPositions!.find((q) => Math.hypot(q.xy[0] - p[0], q.xy[1] - p[1]) < 1)?.ref).toBe("19");
  });
});

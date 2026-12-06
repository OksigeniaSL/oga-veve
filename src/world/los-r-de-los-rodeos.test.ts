/**
 * **El 13 de Los Rodeos, en su punto publicado** (ADR 0025, enmienda H167). Estaba a 11 m de él, con la raya vieja de
 * OpenStreetMap, que la ortofoto enseña con el «12» de la numeración de antes, y de él no se salía en power-back: ni quien
 * juega ni el tráfico, que no lo cogía. Ahora está en su punto, con la raya de la carta (PDC 1.1), recta y perpendicular a
 * la R desde su eje (`DE_SU_RUMBO` en `scripts/puestos-del-aip.mjs`); el puesto sin nombre del final de la raya vieja, que
 * el AIP no publica, está fuera; y de él se sale marcha atrás hasta el eje de la R (AD 2-GCXO, casilla 20.1.2 D).
 */
import { describe, expect, it } from "vitest";
import { AIRCRAFT } from "../flight/aircraft";
import PDC from "../../data/aerodromes/aip/gcxo.pdc.json";
import { PlanDeVuelo } from "./plan-de-vuelo";
import { delAipEn } from "./puestos-del-aip";
import { edificiosDePasarela, empujeDesdeElPuesto, entradaDelPuesto, sacaBienPorSuRaya, salePorSuRayaConPotencia, type PuntoXZ } from "./remolque";
import { pavimentoDibujado, type Ruta } from "./rodaje";
import { conLaRuedaEn, MORRO_DEL_TRAFICO, morroDe, ruedaDeMorroEn } from "./rueda-de-morro";
import { empujaSobrePavimento } from "./ruedas-en-el-empuje";
import { conSuAerodromo, SCENARIOS } from "./scenarios";
import { sueloDelTrafico, type SalidaDelPuesto } from "./suelo-del-trafico";
import { pistaQuePideConSuMargen, potenciaDelTrafico, TIPOS } from "./trafico";

const campos = await Promise.all(SCENARIOS.map((e) => conSuAerodromo(e)));
const campo = campos.find((c) => c.aerodrome?.id === "GCXO")!;
const aero = campo.aerodrome!;
const [doce, treinta] = [campo.runway.heading, (campo.runway.heading + 180) % 360] as const;
const avion = (id: string) => AIRCRAFT.find((a) => a.id === id)!;
const rutaDe = (plan: PlanDeVuelo) => (plan as unknown as { ruta: Ruta }).ruta;
const puesto = (ref: string) => aero.parkingPositions!.find((p) => p.ref === ref)!;

/** El punto publicado de la PDC 1.2, en los metros de la ficha, como lo proyecta la receta. */
const publicado = (ref: string): [number, number] => {
  const p = (PDC.puestos as { ref: string; lat: number; lon: number }[]).find((q) => q.ref === ref)!;
  const R = 6371008;
  const k = Math.cos((aero.origin.lat * Math.PI) / 180);
  return [(R * (p.lon - aero.origin.lon) * Math.PI * k) / 180, (R * (p.lat - aero.origin.lat) * Math.PI) / 180];
};

/** Lo que dista un punto del mundo del eje de una de estas calles (no de una raya solo pintada), m. */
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

/** El power-back de quien juega desde un puesto, como lo hace el juego (`prepararElRemolque`); `null` si de ahí no sale así. */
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
  const e = empujeDesdeElPuesto({ x, z }, edificiosDePasarela(aero), raya, entrada, a.batalla, (r) => conLaRuedaEn({ x, z }, r, morroDe(a)));
  return e?.empuje ? { ...e, empuje: e.empuje, raya, plan } : null;
}

/** Las salidas del turbohélice del tráfico, ocupando uno tras otro el puesto que coge. */
function salidasDelTrafico(rumbo: number): { readonly ref: string; readonly sale: SalidaDelPuesto }[] {
  const turbo = TIPOS.turbohelice;
  const suelo = sueloDelTrafico(aero, { ...campo.runway, heading: rumbo }, 45)!;
  const ocupados: { x: number; z: number; semiala: number }[] = [];
  const hechas: { ref: string; sale: SalidaDelPuesto }[] = [];
  for (let k = 0; k < 16; k++) {
    const sale = suelo.salida(
      undefined,
      undefined,
      pistaQuePideConSuMargen(turbo),
      undefined,
      ocupados.length ? { semiala: turbo.envergadura / 2, ocupados } : undefined,
      MORRO_DEL_TRAFICO.turbohelice,
      turbo.envergadura,
      undefined,
      potenciaDelTrafico(turbo),
    );
    const p0 = sale?.empuje?.trayectoria.poses[0];
    const rueda: PuntoXZ | undefined = p0 ? ruedaDeMorroEn(p0, p0.rumbo, MORRO_DEL_TRAFICO.turbohelice) : sale?.camino[0];
    const p = rueda && aero.parkingPositions!.find((q) => Math.hypot(q.xy[0] - rueda.x, q.xy[1] + rueda.z) < 15);
    if (!sale || !p?.ref) break;
    hechas.push({ ref: p.ref, sale });
    ocupados.push({ x: p.xy[0], z: -p.xy[1], semiala: turbo.envergadura / 2 });
  }
  return hechas;
}

const CON_SU_RUMBO = [["13", "R", 20.7]] as const;

describe("el 13, en su punto publicado y con la recta de su rumbo desde su calle", () => {
  it.each(CON_SU_RUMBO)("el %s, desde la %s al %s", (ref, calle, rumbo) => {
    const p = puesto(ref);
    const [px, py] = publicado(ref);
    expect(Math.hypot(p.xy[0] - px, p.xy[1] - py), ref).toBeLessThan(0.1);
    expect(p.aip?.lejos, ref).toBeUndefined();
    const linea = p.entrada!;
    expect(linea.length, ref).toBe(2);
    expect(linea[1], ref).toEqual(p.xy);
    const [a, b] = [linea[0]!, linea[1]!];
    const suRumbo = ((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI + 360) % 360;
    expect(Math.abs(suRumbo - rumbo), ref).toBeLessThan(0.2);
    expect(alEjeDe({ x: a[0], z: -a[1] }, [calle]), ref).toBeLessThan(0.2);
    // Y su raya cuenta como publicada: se entra y se sale por ella.
    expect(entradaDelPuesto(aero, p.xy[0], -p.xy[1])?.publicada, ref).toBe(true);
  });

  it("con su fuente, y sin el puesto sin nombre de OpenStreetMap que el AIP no publica", () => {
    expect(aero.aipPuestos?.deSuRumbo).toMatch(/PDC 1\.1/);
    expect(aero.aipPuestos?.deSuRumbo).toMatch(/PNOA/);
    expect(aero.aipPuestos?.noPublicados).toMatch(/PDC 1\.2/);
    const cerca = aero.parkingPositions!.filter((p) => Math.hypot(p.xy[0] + 315.3, p.xy[1] - 398.9) < 6);
    expect(cerca.map((p) => p.ref)).toEqual([]);
  });
});

describe("la marcha atrás de quien juega, hasta el eje de su calle", () => {
  const pavimento = pavimentoDibujado(aero);
  const casos = [
    ["13", doce, "R"],
    ["13", treinta, "R"],
  ] as const;
  it.each(casos)("del %s por el %s, de espaldas por su raya hasta la %s, sin pisar fuera", (ref, rumbo, calle) => {
    for (const id of ["jaz-50", "jaz-60"]) {
      const que = `${id} ${ref} ${rumbo.toFixed(0)}`;
      const pb = powerBackDe(id, rumbo, ref);
      expect(pb, que).not.toBeNull();
      expect(sacaBienPorSuRaya(pb!, pb!.raya), que).toBe(true);
      expect(empujaSobrePavimento(avion(id), pb!.empuje.poses, pavimento), que).toBe(true);
      const fin = pb!.empuje.poses.at(-1)!;
      expect(alEjeDe(fin, [calle]), que).toBeLessThan(1.5);
      expect(alEjeDe(ruedaDeMorroEn(fin, fin.rumbo, morroDe(avion(id))), [calle]), que).toBeLessThan(1.5);
      expect(rutaDe(pb!.plan).letras[0], que).toBe(calle);
    }
  });
});

describe("el turbohélice del tráfico", () => {
  it("coge el 13 por la 30 y sale de él en power-back hasta el eje de la R", () => {
    const hechas = salidasDelTrafico(treinta);
    const trece = hechas.find((h) => h.ref === "13");
    expect(trece).toBeDefined();
    expect(trece!.sale.porPotencia).toBe(true);
    expect(alEjeDe(trece!.sale.empuje!.trayectoria.poses.at(-1)!, ["R"])).toBeLessThan(1.5);
  });
});

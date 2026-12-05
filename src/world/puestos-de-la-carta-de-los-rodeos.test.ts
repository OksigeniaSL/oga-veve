/**
 * **Los Rodeos, del 28 al 38** (ADR 0025, enmienda H164): la PDC 1.2 los publica, en la punta oeste de la plataforma
 * comercial, y OpenStreetMap no los trae. Ocho son de salida autónoma: del 28 al 34 se aparca mirando a la R y se sale
 * por sus medios a ella (AD 2-GCXO, casilla 20.1.2 C; PDC 1.3, nota (5)), y del 35 al 38, mirando a la Z, y se sale a
 * ella y por ella al Z1 (C y F; nota (6)). El 29, el 31 y el 33 son «R». Cada pareja que no se usa a la vez está en una
 * sola recta, a quince metros: el mismo sitio aparcado de las dos maneras.
 */
import { describe, expect, it } from "vitest";
import { AIRCRAFT } from "../flight/aircraft";
import { vaALaPasarela } from "../flight/velocidades-en-tierra";
import PDC from "../../data/aerodromes/aip/gcxo.pdc.json";
import { enElPavimentoDe, type Punto } from "./aerodrome";
import { PlanDeVuelo } from "./plan-de-vuelo";
import { incompatiblesCon, nuncaALaVezCon } from "./puestos-del-aip";
import type { Ruta } from "./rodaje";
import { conSuAerodromo, SCENARIOS } from "./scenarios";

const delCampo = async (id: string) => {
  for (const e of SCENARIOS) {
    const c = await conSuAerodromo(e);
    if (c.aerodrome?.id === id) return c;
  }
  throw new Error(id);
};
type Campo = Awaited<ReturnType<typeof delCampo>>;
const avion = (id: string) => AIRCRAFT.find((a) => a.id === id)!;
const planDe = (c: Campo, id: string, rumbo: number) => {
  const plan = new PlanDeVuelo(c.aerodrome!, { ...c.runway, heading: rumbo }, () => 600, avion(id));
  plan.deContacto = vaALaPasarela(avion(id));
  return plan;
};
const rutaDe = (plan: PlanDeVuelo) => (plan as unknown as { ruta: Ruta }).ruta;
const puestoDeSalida = (c: Campo, plan: PlanDeVuelo) => {
  const [x, z] = plan.arranque()!;
  return c.aerodrome!.parkingPositions!.find((p) => Math.hypot(p.xy[0] - x, p.xy[1] + z) < 1)?.ref;
};
const rumboEntre = (a: Punto, b: Punto) => (((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI) % 360 + 360) % 360;
const diferencia = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
/** Los metros de una línea que caen fuera de lo que dice `dentro`, de medio en medio. */
const fueraDe = (linea: readonly Punto[], dentro: (p: Punto) => boolean): number => {
  let fuera = 0;
  for (let i = 1; i < linea.length; i++) {
    const [a, b] = [linea[i - 1]!, linea[i]!];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let s = 0; s < d; s += 0.5) if (!dentro([a[0] + ((b[0] - a[0]) * s) / d, a[1] + ((b[1] - a[1]) * s) / d])) fuera += 0.5;
  }
  return fuera;
};
/** Lo más cerca que pasa una línea de un punto, m. */
const loMasCerca = (linea: readonly Punto[], p: Punto): number => {
  let d = Infinity;
  for (let i = 1; i < linea.length; i++) {
    const [a, b] = [linea[i - 1]!, linea[i]!];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const l2 = dx * dx + dy * dy;
    const k = l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
    d = Math.min(d, Math.hypot(a[0] + dx * k - p[0], a[1] + dy * k - p[1]));
  }
  return d;
};
const largo = (linea: readonly Punto[]) => linea.slice(1).reduce((m, q, i) => m + Math.hypot(q[0] - linea[i]![0], q[1] - linea[i]![1]), 0);

const A_LA_R = ["28", "30", "32", "34"];
const A_LA_Z = ["35", "36", "37", "38"];
const DE_RETROCESO = ["29", "31", "33"];

describe("Los Rodeos, del 28 al 38", async () => {
  const campo = await delCampo("GCXO");
  const aero = campo.aerodrome!;
  const pavimento = enElPavimentoDe(aero);
  const puesto = (ref: string) => aero.parkingPositions!.find((p) => p.ref === ref)!;
  const Z1 = aero.holdingPositions.find((h) => h.ref === "Z1")!.xy;
  const [la12, la30] = [campo.runway.heading, (campo.runway.heading + 180) % 360];

  it("la ficha los trae en su punto publicado, con su salida, su mayor avión, su rumbo y su línea desde la calle por la que se entra", () => {
    const k = Math.cos((aero.origin.lat * Math.PI) / 180);
    for (const ref of [...A_LA_R, ...A_LA_Z, ...DE_RETROCESO]) {
      const p = puesto(ref);
      const a = PDC.puestos.find((q) => q.ref === ref)!;
      expect(p, ref).toBeDefined();
      const publicado: Punto = [
        (6371008 * (a.lon - aero.origin.lon) * Math.PI * k) / 180,
        (6371008 * (a.lat - aero.origin.lat) * Math.PI) / 180,
      ];
      expect(Math.hypot(p.xy[0] - publicado[0], p.xy[1] - publicado[1]), ref).toBeLessThan(0.1);
      expect([p.aip!.salida, p.aip!.max, p.aip!.contacto, p.aip!.carta, p.aip!.uso], ref).toEqual([a.salida, a.max, false, "AD 2-GCXO PDC 1.2", undefined]);
      const [sale, entra, rumbo] = A_LA_R.includes(ref) ? ["R", "Z", 200] : A_LA_Z.includes(ref) ? ["Z", "R", 20] : ["Z", "Z", 20];
      expect([p.aip!.salePor, p.aip!.llegaPor, p.aip!.aparcadoAl], ref).toEqual([[sale], { norte: [entra], sur: [entra] }, rumbo]);
      // La línea, de la calle por la que se entra a la parada, al rumbo al que se aparca, y sobre la losa.
      const linea = p.entrada!;
      expect(linea.at(-1), ref).toEqual(p.xy);
      const calles = aero.taxiways.filter((t) => t.ref === entra);
      expect(Math.min(...calles.map((t) => loMasCerca(t.path, linea[0]!))), ref).toBeLessThan(0.5);
      expect(diferencia(rumboEntre(linea[0]!, linea.at(-1)!), rumbo), ref).toBeLessThan(1);
      expect(fueraDe(linea, pavimento), ref).toBe(0);
    }
    const { parejas } = aero.aipPuestos!.incompatibles!;
    for (const [a, b] of [["28", "35"], ["30", "36"], ["32", "37"], ["34", "38"]] as const) {
      expect(parejas, `${a} ${b}`).toContainEqual([a, b]);
      // En una sola recta, perpendicular a la R, a quince metros.
      const [pa, pb] = [puesto(a).xy, puesto(b).xy];
      expect(Math.hypot(pb[0] - pa[0], pb[1] - pa[1])).toBeCloseTo(15.4, 0);
      expect(diferencia(rumboEntre(pa, pb), 20)).toBeLessThan(1);
    }
    const { puestos: autonomos, fuente } = aero.aipPuestos!.porSusMedios!;
    expect(autonomos).toEqual(["17", "19", ...A_LA_R, ...A_LA_Z]);
    expect(fuente).toMatch(/PDC 1\.3, observaciones \(5\) y \(6\)/);
    expect(aero.aipPuestos!.rodaje).toMatch(/casilla 20\.1\.2 \(AMDT 413\/26, 26-NOV-26\), C, F .*G .*casilla 20\.1\.3, E .*G/);
  });

  it.each(["jaz-50", "jaz-60"])("el %s sale por la 12 del 34, hacia delante a la R por sus medios y sin pisar fuera; por la 30, del 19 por la F", (id) => {
    const plan = planDe(campo, id, la12);
    expect(plan.reiniciar()).toBe(true);
    expect(puestoDeSalida(campo, plan)).toBe("34");
    const ruta = rutaDe(plan);
    expect(ruta.letras[0]).toBe("R");
    // Recto hacia delante, como aparca, hasta el eje de la R.
    expect(diferencia(rumboEntre(ruta.puntos[0]!, ruta.puntos[1]!), 200)).toBeLessThan(5);
    expect(fueraDe(ruta.puntos, pavimento)).toBe(0);
    // Del 19, por la F y la R hasta la R4, eran 329 m.
    expect(largo(ruta.puntos)).toBeLessThan(200);
    const porLa30 = planDe(campo, id, la30);
    expect(porLa30.reiniciar()).toBe(true);
    expect(puestoDeSalida(campo, porLa30)).toBe("19");
    expect(rutaDe(porLa30).letras[0]).toBe("F");
  });

  it("cada pareja no se usa a la vez, ni se maniobra a la vez: lo que miran el tráfico (H106) y quien juega al llegar", () => {
    for (const [a, b] of [["28", "35"], ["30", "36"], ["32", "37"], ["34", "38"]] as const) {
      const [pa, pb] = [puesto(a).xy, puesto(b).xy];
      expect(incompatiblesCon(aero, pa[0], -pa[1]), a).toEqual([pb]);
      expect(incompatiblesCon(aero, pb[0], -pb[1]), b).toEqual([pa]);
      expect(nuncaALaVezCon(aero, pa[0], -pa[1]), a).toContainEqual(pb);
    }
  });

  it.each(A_LA_Z)("del %s se sale hacia delante a la Z, por ella hasta el Z1, sin pisar fuera", (ref) => {
    const plan = planDe(campo, "jaz-50", la12);
    plan.puestoPedido = ref;
    expect(plan.reiniciar()).toBe(true);
    expect(puestoDeSalida(campo, plan)).toBe(ref);
    const ruta = rutaDe(plan);
    expect(ruta.letras[0]).toBe("Z");
    expect(diferencia(rumboEntre(ruta.puntos[0]!, ruta.puntos[1]!), 20)).toBeLessThan(5);
    expect(loMasCerca(ruta.puntos, Z1)).toBeLessThan(10);
    expect(fueraDe(ruta.puntos, pavimento)).toBe(0);
  });
});

/**
 * **La GA 2 de Los Rodeos, con el remolque hasta el eje de la W** (ADR 0025, enmienda H153). «The exit from the parking
 * positions of the General Aviation 2 (APN GA 2) apron shall be carried out by towing to the centre line of TWY W» (AD
 * 2-GCXO, casilla 20.1.2 J); del AG4 al AG7, PA34, y la W no deja pasar hacia ellos de 12 m de envergadura (20.1.4).
 * En la ortofoto las avionetas están metidas de espaldas, con el morro hacia la calle: el tractor las saca hacia delante.
 */
import { describe, expect, it } from "vitest";
import { AIRCRAFT } from "../flight/aircraft";
import { vaALaPasarela } from "../flight/velocidades-en-tierra";
import type { Punto } from "./aerodrome";
import { PlanDeVuelo } from "./plan-de-vuelo";
import { admite, deAviacionGeneral, rumboDeSuVuelta } from "./puestos-del-aip";
import { Remolque, vector } from "./remolque";
import { GIRO_CON_TRACTOR, remolqueDesdeSuCalle, remolqueHastaSuCalle } from "./remolque-hasta-la-calle";
import { pavimentoDibujado, type Ruta } from "./rodaje";
import { morroDe, ruedaDeMorroEn } from "./rueda-de-morro";
import { empujaSobrePavimento } from "./ruedas-en-el-empuje";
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
const cabeceras = (c: Campo) => [c.runway.heading, (c.runway.heading + 180) % 360];
const planDe = (c: Campo, id: string, rumbo: number) => {
  const plan = new PlanDeVuelo(c.aerodrome!, { ...c.runway, heading: rumbo }, () => 600, avion(id));
  plan.deContacto = vaALaPasarela(avion(id));
  return plan;
};
const rutaDe = (plan: PlanDeVuelo) => (plan as unknown as { ruta: Ruta }).ruta;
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
const grados = (r: number) => (((r * 180) / Math.PI) % 360 + 360) % 360;
const entre = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

const GA_2 = ["AG4", "AG5", "AG6", "AG7"];
/** Como aparca cada uno en la foto: el AG4 y el AG5 con su avioneta encima, el AG6 y el AG7 por su T. */
const DE_LA_FOTO: Readonly<Record<string, number>> = { AG4: 109, AG5: 103, AG6: 17, AG7: 20 };

describe("Los Rodeos, la GA 2 con el remolque hasta la W (H153)", async () => {
  const campo = await delCampo("GCXO");
  const aero = campo.aerodrome!;
  const puesto = (ref: string) => aero.parkingPositions!.find((p) => p.ref === ref)!;
  /** El eje de la W, los trozos de OpenStreetMap. */
  const ejeDeLaW = aero.taxiways.filter((t) => t.ref === "W" && !t.soloPintada).map((t) => t.path);
  const aLaW = (p: Punto) => Math.min(...ejeDeLaW.map((l) => loMasCerca(l, p)));

  it("la ficha: del AG4 al AG7 con tractor hasta la W, saliendo por ella, mirando como en la foto y solo para salir", () => {
    for (const ref of GA_2) {
      const p = puesto(ref);
      expect([p.aip!.conTractorHasta, p.aip!.salePor, p.aip!.llegaPor, p.entrada], ref).toEqual(["W", ["W"], undefined, undefined]);
      expect(p.aip!.aparcadoAl, ref).toBe(DE_LA_FOTO[ref]);
      expect(grados(rumboDeSuVuelta(aero, p.xy)!), ref).toBeCloseTo(DE_LA_FOTO[ref]!, 6);
      expect([deAviacionGeneral(p.aip), deAviacionGeneral(p.aip, true)], ref).toEqual([false, true]);
    }
    // Admiten el JAZ 20 y el JAZ 40, de 11 y 11,9 m; el JAZ 25, de 12,5, no, que tampoco pasa por la W (20.1.4).
    expect(["jaz-20", "jaz-25", "jaz-40"].map((id) => admite(puesto("AG4").aip, avion(id).wingSpan))).toEqual([true, false, true]);
  });

  it.each(["jaz-20", "jaz-40"])("el %s: el tractor lo saca de cada puesto hacia delante hasta el eje de la W, sin pisar fuera", (id) => {
    const a = avion(id);
    const morro = morroDe(a);
    const pavimento = pavimentoDibujado(aero);
    for (const ref of GA_2) {
      const p = puesto(ref);
      // Con las ruedas sobre el pavimento, como lo pide el juego (H160).
      const r = remolqueHastaSuCalle(aero, { x: p.xy[0], z: -p.xy[1] }, a.batalla, morro, (q) => empujaSobrePavimento(a, q, pavimento));
      expect(r, ref).not.toBeNull();
      const { empuje, calle } = r!;
      expect([calle, empuje.haciaDelante], ref).toEqual(["W", true]);
      // Empieza con la rueda de morro en el punto del puesto, mirando como en la foto.
      const p0 = empuje.poses[0]!;
      const rueda = ruedaDeMorroEn(p0, p0.rumbo, morro);
      expect(Math.hypot(rueda.x - p.xy[0], rueda.z + p.xy[1]), ref).toBeLessThan(0.01);
      expect(entre(grados(p0.rumbo), DE_LA_FOTO[ref]!), ref).toBeLessThan(0.5);
      // Siempre hacia delante.
      for (let i = 1; i < empuje.poses.length; i++) {
        const [q, s] = [empuje.poses[i - 1]!, empuje.poses[i]!];
        const v = vector(q.rumbo);
        expect((s.x - q.x) * v.x + (s.z - q.z) * v.z, `${ref} ${i}`).toBeGreaterThan(0);
      }
      // Y acaba en el eje de la W, a medio metro como mucho, mirando hacia el este, que es por donde sigue a la R.
      const fin = empuje.poses.at(-1)!;
      expect(aLaW([fin.x, -fin.z]), ref).toBeLessThan(0.5);
      expect(entre(grados(fin.rumbo), 100), ref).toBeLessThan(20);
      // Al menos lo que hay del centro en el puesto al eje de la W: desde la H160 suelta en el punto más cercano que cabe.
      expect(empuje.largo, ref).toBeGreaterThan(aLaW([p0.x, -p0.z]));
      expect(empuje.largo, ref).toBeLessThan(60);
      // Ninguna rueda fuera del pavimento dibujado, en todo el remolque.
      expect(empujaSobrePavimento(a, empuje.poses, pavimento), ref).toBe(true);
    }
  });

  /*
   * **Y con la rueda de morro como mucho a 30°** (H160), el límite con vehículo del 172R, como la llegada de espaldas
   * (H158). La salida usaba la cuenta de la vuelta a la raya, con la rueda hasta 70°: del AG4 torcía de 109 a 151 en los
   * tres primeros metros. Se mide en el tren principal, que es donde está el radio: lo que gira el rumbo por cada metro
   * que anda, por la batalla, es la tangente del ángulo de la rueda de morro.
   */
  it.each(["jaz-20", "jaz-40"])("el %s, de los cuatro puestos de la GA 2 a la W con la rueda de morro como mucho a 30°", (id) => {
    const a = avion(id);
    const morro = morroDe(a);
    const pavimento = pavimentoDibujado(aero);
    const atras = morro.rueda - a.batalla;
    for (const ref of GA_2) {
      const p = puesto(ref);
      const r = remolqueHastaSuCalle(aero, { x: p.xy[0], z: -p.xy[1] }, a.batalla, morro, (q) => empujaSobrePavimento(a, q, pavimento))!;
      expect(r, ref).not.toBeNull();
      let mas = 0;
      for (let i = 1; i < r.empuje.poses.length; i++) {
        const [q, s] = [r.empuje.poses[i - 1]!, r.empuje.poses[i]!];
        const [vq, vs] = [vector(q.rumbo), vector(s.rumbo)];
        const anda = Math.hypot(s.x + vs.x * atras - q.x - vq.x * atras, s.z + vs.z * atras - q.z - vq.z * atras);
        if (anda < 1e-6) continue;
        const gira = entre(grados(q.rumbo), grados(s.rumbo)) * (Math.PI / 180);
        mas = Math.max(mas, Math.atan((gira / anda) * a.batalla));
      }
      expect(mas * (180 / Math.PI), ref).toBeLessThan(30.3);
      expect(empujaSobrePavimento(a, r.empuje.poses, pavimento), ref).toBe(true);
    }
  });

  it("la persona de tierra anda hacia el morro, y el tractor va delante del avión", () => {
    const a = avion("jaz-20");
    const p = puesto("AG4");
    const r = remolqueHastaSuCalle(aero, { x: p.xy[0], z: -p.xy[1] }, a.batalla, morroDe(a))!;
    const remolque = new Remolque(r.empuje, { batalla: a.batalla, envergadura: a.wingSpan, rueda: morroDe(a).rueda });
    remolque.empezar();
    for (let t = 0; t < 10; t += 0.1) remolque.paso(0.1);
    expect(remolque.fase).toBe("empujando");
    const av = remolque.avion;
    expect(entre(grados(remolque.persona.rumbo), grados(av.rumbo))).toBeLessThan(1);
    const v = vector(av.rumbo);
    expect((remolque.tractor.x - av.x) * v.x + (remolque.tractor.z - av.z) * v.z).toBeGreaterThan(0);
  });

  it("el plan da la GA 2 para salir al JAZ 20 y al JAZ 40 si es lo que menos se rueda, y nunca al JAZ 25; la ruta, por la W", () => {
    const vistos: string[] = [];
    for (const id of ["jaz-20", "jaz-25", "jaz-40"])
      for (const rumbo of cabeceras(campo)) {
        const plan = planDe(campo, id, rumbo);
        expect(plan.reiniciar()).toBe(true);
        const [x, z] = plan.arranque()!;
        const ref = aero.parkingPositions!.find((q) => Math.hypot(q.xy[0] - x, q.xy[1] + z) < 1)?.ref ?? "?";
        const caso = `${id} ${rumbo.toFixed(0)} ${ref}`;
        vistos.push(caso);
        if (!GA_2.includes(ref)) continue;
        expect(id, caso).not.toBe("jaz-25");
        const ruta = rutaDe(plan);
        expect(ruta.letras[0], caso).toBe("W");
        // Y al arrancar mira como en la foto.
        expect(grados(plan.rumboEnSuVuelta()!), caso).toBeCloseTo(DE_LA_FOTO[ref]!, 6);
      }
    console.log(vistos.join("\n"));
    expect(vistos.some((c) => GA_2.some((g) => c.endsWith(g)))).toBe(true);
  });

  /*
   * **La llegada, metido de espaldas desde la W** (H158). Quien llega por la W mira al oeste y no puede dar la media
   * vuelta en ella (20.1.4): para en su eje frente al puesto y el tractor lo empuja hasta la parada, con la rueda de morro
   * como mucho a 30° (Cessna 172R, con vehículo) y sin sacar ninguna rueda del pavimento.
   */
  it.each(["jaz-20", "jaz-40"])("el %s, llegando: para en el eje de la W mirando al oeste y el tractor lo mete de espaldas hasta la parada", (id) => {
    const a = avion(id);
    const morro = morroDe(a);
    const pavimento = pavimentoDibujado(aero);
    const tope = Math.tan(GIRO_CON_TRACTOR) / a.batalla;
    for (const ref of GA_2) {
      const p = puesto(ref);
      const r = remolqueDesdeSuCalle(aero, { x: p.xy[0], z: -p.xy[1] }, a, morro, pavimento);
      expect(r, ref).not.toBeNull();
      const { empuje, parada, calle } = r!;
      expect([calle, empuje.haciaDelante], ref).toEqual(["W", undefined]);
      // Para en el eje de la W, mirando al oeste, que es como se llega por ella.
      expect(aLaW([parada.x, -parada.z]), ref).toBeLessThan(0.1);
      expect(entre(grados(parada.rumbo), 285), ref).toBeLessThan(15);
      const p0 = empuje.poses[0]!;
      expect(Math.hypot(p0.x - parada.x, p0.z - parada.z), ref).toBeLessThan(0.05);
      expect(entre(grados(p0.rumbo), grados(parada.rumbo)), ref).toBeLessThan(0.5);
      // Siempre hacia atrás, y con la rueda de morro sin pasar de 30°.
      for (let i = 1; i < empuje.poses.length; i++) {
        const [q, s] = [empuje.poses[i - 1]!, empuje.poses[i]!];
        const v = vector(q.rumbo);
        expect((s.x - q.x) * v.x + (s.z - q.z) * v.z, `${ref} ${i}`).toBeLessThan(0);
        const l = Math.hypot(s.x - q.x, s.z - q.z);
        expect(Math.abs(entre(grados(q.rumbo), grados(s.rumbo))) * (Math.PI / 180), `${ref} ${i}`).toBeLessThanOrEqual(tope * l * 1.01 + 1e-9);
      }
      // Y acaba con la rueda de morro en el punto del puesto, mirando como en la foto.
      const fin = empuje.poses.at(-1)!;
      const rueda = ruedaDeMorroEn(fin, fin.rumbo, morro);
      expect(Math.hypot(rueda.x - p.xy[0], rueda.z + p.xy[1]), ref).toBeLessThan(0.05);
      expect(entre(grados(fin.rumbo), DE_LA_FOTO[ref]!), ref).toBeLessThan(0.5);
      // La media vuelta en el AG4 y el AG5, de la cola al oeste; un cuarto en el AG6 y el AG7, de la cola al sur.
      const giro = Math.abs((empuje.giro * 180) / Math.PI);
      if (ref === "AG4" || ref === "AG5") expect(giro, ref).toBeGreaterThan(160);
      else expect(giro, ref).toBeLessThan(110);
      expect(empuje.largo, ref).toBeGreaterThan(15);
      expect(empuje.largo, ref).toBeLessThan(40);
      expect(empujaSobrePavimento(a, empuje.poses, pavimento), ref).toBe(true);
    }
  });
});

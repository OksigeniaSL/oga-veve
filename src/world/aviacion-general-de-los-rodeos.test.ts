/**
 * **La aviación general de Los Rodeos** (ADR 0025, enmienda H105): del AG1 al AG7, que publica AD 2-GCXO PDC 1.2
 * (WEF 06-AUG-26) y OpenStreetMap no trae, en la ficha y en su punto. La GA 1, del AG1 al AG3, se deja por sus
 * medios por la Y; la GA 2, del AG4 al AG7, remolcado hasta el eje de la W (casilla 20.1.2, I y J): de ella sale quien
 * juega con el JAZ 20 y el JAZ 40 por la 30, remolcado (H153, `remolque-hasta-la-calle.test.ts`), y no llega nadie. Las
 * avionetas del tráfico salen de la GA 1 y llegan a ella, y no del 19, que es de AT72 y se queda para los turbohélices. Y la raya del AG1 es la pintada, que da la vuelta
 * alrededor de la parada: se entra por ella, se aparca mirando a la salida y se sale hacia delante (H149).
 */
import { describe, expect, it } from "vitest";
import { AIRCRAFT } from "../flight/aircraft";
import { vaALaPasarela } from "../flight/velocidades-en-tierra";
import pdc from "../../data/aerodromes/aip/gcxo.pdc.json";
import { enElPavimentoDe, llevaRotulo, type Aerodrome, type Punto } from "./aerodrome";
import { PlanDeVuelo } from "./plan-de-vuelo";
import { admite, deAviacionGeneral } from "./puestos-del-aip";
import { construirGrafo, type Ruta } from "./rodaje";
import { MORRO_DEL_TRAFICO, morroDe, ruedaDeMorroEn } from "./rueda-de-morro";
import { enEjesDePista } from "./rumbo";
import { conSuAerodromo, SCENARIOS } from "./scenarios";
import { sueloDelTrafico, type EnElPlano } from "./suelo-del-trafico";
import { pasarelaDelTrafico, pistaQuePideConSuMargen, porElCamino, TIPOS } from "./trafico";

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
const puestoDeSalida = (c: Campo, plan: PlanDeVuelo) => {
  const [x, z] = plan.arranque()!;
  return c.aerodrome!.parkingPositions!.find((p) => Math.hypot(p.xy[0] - x, p.xy[1] + z) < 1)?.ref;
};
const puestoDe = (a: Aerodrome, q: EnElPlano) => a.parkingPositions!.find((p) => Math.hypot(p.xy[0] - q.x, p.xy[1] + q.z) < 2)?.ref;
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
const alPlano = (camino: readonly EnElPlano[]): Punto[] => camino.map((q) => [q.x, -q.z]);

const GA_1 = ["AG1", "AG2", "AG3"];
/** Con el sol tres grados por debajo del horizonte: la GA 2 ya cerrada, la GA 1 abierta (H154). */
const AL_PONERSE = -3;
const GA_2 = ["AG4", "AG5", "AG6", "AG7"];
const AG = [...GA_1, ...GA_2];

describe("Los Rodeos, la aviación general", async () => {
  const campo = await delCampo("GCXO");
  const aero = campo.aerodrome!;
  const puesto = (ref: string) => aero.parkingPositions!.find((p) => p.ref === ref)!;
  const pavimento = enElPavimentoDe(aero);
  /** Donde la Y llega a la losa de la GA 1, que es donde acaba la Y de OpenStreetMap y empiezan las rayas. */
  const bocaDeLaY: Punto = [-1192.7, 634.1];

  it("la ficha trae del AG1 al AG7 en su punto publicado, con su mayor avión y su fuente; la GA 1 por la Y, la GA 2 con tractor hasta la W", () => {
    const R = 6371008;
    const k = Math.cos((aero.origin.lat * Math.PI) / 180);
    for (const ref of AG) {
      const a = pdc.puestos.find((q) => q.ref === ref)!;
      const p = puesto(ref);
      const publicado: Punto = [(R * (a.lon - aero.origin.lon) * Math.PI * k) / 180, (R * (a.lat - aero.origin.lat) * Math.PI) / 180];
      expect(Math.hypot(p.xy[0] - publicado[0], p.xy[1] - publicado[1]), ref).toBeLessThan(0.15);
      expect([p.aip!.salida, p.aip!.max, p.aip!.uso, p.aip!.contacto], ref).toEqual(["A", a.max, "general", false]);
    }
    expect(GA_1.map((ref) => puesto(ref).aip!.max)).toEqual(["CN35", "G150", "G150"]);
    expect(GA_2.map((ref) => puesto(ref).aip!.max)).toEqual(["PA34", "PA34", "PA34", "PA34"]);
    expect(aero.aipPuestos!.general).toMatch(/PDC 1\.2 \(WEF 06-AUG-26\).*PDC 1\.1 \(WEF 29-OCT-26\).*casilla 20\.1\.2 \(AMDT 413\/26, 26-NOV-26\)/);
    expect(aero.aipPuestos!.callesDePlataforma).toEqual(["F", "Y", "W"]);
    const trozos = (ref: string) => aero.taxiways.filter((t) => t.ref === ref);
    // De OpenStreetMap, tres trozos de la Y y cuatro de la W; y la raya de cada uno de la GA 1, solo pintada.
    expect([trozos("Y").filter((t) => !t.soloPintada).length, trozos("W").length]).toEqual([3, 4]);
    const rayas = trozos("Y").filter((t) => t.soloPintada);
    expect(rayas.map((t) => t.path.at(-1))).toEqual(GA_1.map((ref) => puesto(ref).xy));
    for (const t of rayas) expect(t.fuente).toMatch(/PDC 1\.1 \(WEF 29-OCT-26\), APN GA 1/);
    for (const ref of GA_1) {
      const p = puesto(ref);
      expect([p.aip!.salePor, p.aip!.llegaPor, p.aip!.conTractorHasta], ref).toEqual([["Y"], { norte: ["Y"], sur: ["Y"] }, undefined]);
      // La raya nace en la Y y acaba en la parada, sobre la losa.
      expect(Math.min(...trozos("Y").filter((t) => !t.soloPintada).map((t) => loMasCerca(t.path, p.entrada![0]!))), ref).toBeLessThan(0.5);
      expect(p.entrada!.at(-1), ref).toEqual(p.xy);
      expect(fueraDe(p.entrada!, pavimento), ref).toBe(0);
      expect(deAviacionGeneral(p.aip), ref).toBe(true);
    }
    for (const ref of GA_2) {
      const p = puesto(ref);
      // Por la W, que es por donde la saca el tractor (H153); sin raya, que no se entra de frente.
      expect([p.aip!.conTractorHasta, p.aip!.salePor, p.entrada], ref).toEqual(["W", ["W"], undefined]);
      expect(deAviacionGeneral(p.aip), ref).toBe(false);
    }
  });

  it.each(["jaz-20", "jaz-25", "jaz-40"])("el %s sale de la GA 1 por la Y y sin pisar fuera; por la 30, si cabe en la GA 2, de ella por la W (H153)", (id) => {
    for (const rumbo of cabeceras(campo)) {
      const caso = `${id} ${rumbo.toFixed(0)}`;
      const plan = planDe(campo, id, rumbo);
      expect(plan.reiniciar()).toBe(true);
      const ruta = rutaDe(plan);
      // Por la 30, del AG7, que es el que menos se rueda, y remolcado hasta la W; el JAZ 25, de 12,5 m, no cabe en la GA 2.
      if (id !== "jaz-25" && Math.cos(((rumbo - 291) * Math.PI) / 180) > 0.9) {
        expect(puestoDeSalida(campo, plan), caso).toBe("AG7");
        expect(ruta.letras[0], caso).toBe("W");
        expect(fueraDe(ruta.puntos, pavimento), caso).toBe(0);
        continue;
      }
      expect(GA_1, caso).toContain(puestoDeSalida(campo, plan));
      expect(ruta.letras[0], caso).toBe("Y");
      expect(loMasCerca(ruta.puntos, bocaDeLaY), caso).toBeLessThan(5);
      expect(fueraDe(ruta.puntos, pavimento), caso).toBe(0);
    }
  });

  // Por la 12, desde la H164, del 34, que es de salida autónoma a la R: ver `puestos-de-la-carta-de-los-rodeos.test.ts`.
  it("los turbohélices de quien juega no van a la aviación general: del 34 por la 12 y del 19 por la 30", () => {
    for (const id of ["jaz-50", "jaz-60"])
      for (const rumbo of cabeceras(campo)) {
        const plan = planDe(campo, id, rumbo);
        expect(plan.reiniciar()).toBe(true);
        expect(puestoDeSalida(campo, plan), `${id} ${rumbo.toFixed(0)}`).toBe(rumbo === cabeceras(campo)[0] ? "34" : "19");
      }
  });

  it("quien juega llega a un AG solo si es avioneta y el AG la admite; a la GA 2, solo el JAZ 20 y el JAZ 40 (H159)", () => {
    for (const a of AIRCRAFT)
      for (const rumbo of cabeceras(campo)) {
        const plan = planDe(campo, a.id, rumbo);
        plan.reiniciar();
        const suyo = plan as unknown as { puestoDeLlegada(p: Punto, f: boolean): { ref: string | null; xy: Punto } | null };
        for (const h of aero.holdingPositions) {
          const p = suyo.puestoDeLlegada(h.xy, false);
          if (!p?.ref || !AG.includes(p.ref)) continue;
          const caso = `${a.id} ${rumbo.toFixed(0)} desde ${h.xy} a ${p.ref}`;
          // A la GA 2 se llega parando en la W y el tractor te mete de espaldas: ver `llegada-a-la-ga-2.test.ts`.
          if (GA_2.includes(p.ref)) expect(["jaz-20", "jaz-40"], caso).toContain(a.id);
          else expect(GA_1, caso).toContain(p.ref);
          expect(admite(puesto(p.ref).aip, a.wingSpan), caso).toBe(true);
          expect(a.wingSpan, caso).toBeLessThan(15);
        }
      }
  });

  it("la avioneta y el bimotor del tráfico salen de la GA 1 por la Y y llegan a ella; el turbohélice y el reactor, a ningún AG", () => {
    for (const heading of cabeceras(campo)) {
      const suelo = sueloDelTrafico(aero, { ...campo.runway, heading }, aero.runways[0]?.widthM ?? 45)!;
      for (const t of Object.values(TIPOS)) {
        const caso = `${t.id} ${heading.toFixed(0)}`;
        const pas = pasarelaDelTrafico(t);
        const sale = suelo.salida(undefined, undefined, pistaQuePideConSuMargen(t), pas, undefined, undefined, t.envergadura)!;
        const de = puestoDe(aero, sale.camino[0]!);
        const llegadas: string[] = [];
        for (let d = t.toca + t.frena; d < 3000; d += 150) {
          const llega = suelo.llegada(d, undefined, undefined, pas, undefined, undefined, t.envergadura);
          if (!llega) continue;
          const a = puestoDe(aero, llega.camino.at(-1)!);
          if (a) llegadas.push(a);
          if (a && GA_1.includes(a)) expect(loMasCerca(alPlano(llega.camino), bocaDeLaY), `${caso} a ${d} m`).toBeLessThan(5);
        }
        for (const a of [de, ...llegadas]) if (a && AG.includes(a)) expect(admite(puesto(a).aip, t.envergadura), `${caso} ${a}`).toBe(true);
        if (t.envergadura < 15) {
          expect(GA_1, caso).toContain(de);
          expect(loMasCerca(alPlano(sale.camino), bocaDeLaY), caso).toBeLessThan(5);
          expect(fueraDe(alPlano(sale.camino.slice(0, 12)), pavimento), caso).toBe(0);
          expect(llegadas.length, caso).toBeGreaterThan(0);
          for (const a of llegadas) expect(GA_1, caso).toContain(a);
        } else for (const a of [de, ...llegadas]) expect(AG, `${caso} ${a}`).not.toContain(a);
      }
    }
  });

  it("la raya de los puestos no lleva rótulo de calle: ninguna Y pintada en la losa de la GA 1", () => {
    const y = aero.taxiways.filter((t) => t.ref === "Y");
    expect(y.filter((t) => t.soloPintada).map(llevaRotulo)).toEqual([false, false, false]);
    expect(y.filter((t) => !t.soloPintada).map(llevaRotulo)).toEqual([true, true, true]);
  });

  it("con la GA 1 cogida, la avioneta del tráfico no se va a la GA 2", () => {
    const suelo = sueloDelTrafico(aero, campo.runway, aero.runways[0]?.widthM ?? 45)!;
    const t = TIPOS.avioneta;
    const ocupados = GA_1.map((ref) => ({ x: puesto(ref).xy[0], z: -puesto(ref).xy[1], semiala: t.envergadura / 2 }));
    const otra = suelo.salida(undefined, undefined, pistaQuePideConSuMargen(t), undefined, { semiala: t.envergadura / 2, ocupados }, undefined, t.envergadura)!;
    expect(AG).not.toContain(puestoDe(aero, otra.camino[0]!));
  });

  /*
   * **La vuelta del AG1** (H149): la raya pintada en la losa se aparta de la Y hacia el oeste-noroeste, da una vuelta
   * entera a la derecha de 7,9 m de radio y deja el avión mirando a la salida, al 115. Se entra por ella y se sale
   * hacia delante. Hasta aquí la raya iba por el camino corto, se aparcaba al 342 y se salía dando la vuelta.
   */
  const RUMBO_EN_EL_AG1 = 115;
  const CENTRO_DE_LA_VUELTA: Punto = [-1212.2, 656.6];
  const rumboDe = (a: Punto, b: Punto) => ((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI + 360) % 360;
  const entre = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
  /** Hacia dónde va una línea en sus primeros metros, de su primer punto al primero que queda a más de tres. */
  const sale = (linea: readonly Punto[]) => rumboDe(linea[0]!, linea.find((p) => Math.hypot(p[0] - linea[0]![0], p[1] - linea[0]![1]) > 3)!);

  /**
   * Se aterriza por `rumbo` y se rueda la raya de vuelta a lo que pide el plan, con el centro sobre ella, hasta que se
   * da por llegado, como en `parar-en-el-puesto.test.ts`. Con el puesto, el rumbo al parar y la última raya.
   */
  const rodarHastaElPuesto = (c: Campo, id: string, rumbo: number, sol: number | null = null) => {
    const pista = { ...c.runway, heading: rumbo };
    const plan = new PlanDeVuelo(c.aerodrome!, pista, () => 0, avion(id));
    plan.alturaDelSol = () => sol;
    plan.reiniciar();
    const h = (rumbo * Math.PI) / 180;
    const enElEje = (along: number) => ({ x: pista.x + Math.sin(h) * along, z: pista.z - Math.cos(h) * along });
    const estado = (x: number, z: number, r: number, v: number, alto: number) => {
      const e = enEjesDePista(x, z, pista.x, pista.z, pista.heading);
      const enPista = Math.abs(e.across) < pista.width / 2 && Math.abs(e.along) < pista.length / 2;
      const velocity = { x: Math.sin(r) * v, y: 0, z: -Math.cos(r) * v };
      return { position: { x, y: alto, z }, velocity, heading: r, airspeed: v, groundSpeed: v, verticalSpeed: 0, yawRate: 0, onGround: alto < 1, onRunway: enPista && alto < 1 } as never;
    };
    const lejos = enElEje(-pista.length / 2 - 3000);
    for (let t = 0; t < 20; t += 0.1) plan.paso(estado(lejos.x, lejos.z, h, 60, 400), 400, true, 0.1);
    const toma = enElEje(-pista.length / 2 + 300);
    let p: [number, number] = [toma.x, toma.z];
    let r = h;
    let v = 30;
    let fase = "";
    let raya: readonly (readonly [number, number])[] = [];
    for (let t = 0; t < 900; t += 0.1) {
      const ruta = plan.rutaVisible();
      if (ruta.length > 1) raya = ruta;
      const vista = plan.paso(estado(p[0], p[1], r, v, 0), 0, true, 0.1);
      fase = vista.fase;
      if (fase === "en-puesto") break;
      v = Math.min(v + 0.1, Math.max(0, vista.velocidadSugerida));
      const meta = plan.avanceEnLaRuta + v * 0.1;
      let anda = 0;
      for (let i = 0; i < ruta.length - 1; i++) {
        const [q, s] = [ruta[i]!, ruta[i + 1]!];
        const largo = Math.hypot(s[0] - q[0], s[1] - q[1]);
        if (anda + largo >= meta || i === ruta.length - 2) {
          const u = largo > 0 ? Math.min(1, (meta - anda) / largo) : 0;
          p = [q[0] + (s[0] - q[0]) * u, q[1] + (s[1] - q[1]) * u];
          if (largo > 0.5) r = Math.atan2(s[0] - q[0], -(s[1] - q[1]));
          break;
        }
        anda += largo;
      }
    }
    const rueda = ruedaDeMorroEn({ x: p[0], z: p[1] }, r, morroDe(avion(id)));
    return {
      plan,
      fase,
      puesto: puestoDe(c.aerodrome!, rueda),
      rumbo: ((r * 180) / Math.PI + 360) % 360,
      raya: raya.map((q): Punto => [q[0], -q[1]]),
      rueda: [rueda.x, -rueda.z] as Punto,
    };
  };

  it("la raya del AG1 es la pintada: da la vuelta y acaba mirando a la salida, y se pinta tal cual (H149)", () => {
    const ag1 = puesto("AG1");
    const e = ag1.entrada!;
    expect(entre(rumboDe(e.at(-2)!, e.at(-1)!), RUMBO_EN_EL_AG1)).toBeLessThan(3);
    // La vuelta, medida en la ortofoto: el centro y el radio, con un punto cada quince grados.
    const enLaVuelta = e.filter((p) => Math.abs(Math.hypot(p[0] - CENTRO_DE_LA_VUELTA[0], p[1] - CENTRO_DE_LA_VUELTA[1]) - 7.9) < 0.3);
    expect(enLaVuelta.length).toBeGreaterThanOrEqual(12);
    expect(ag1.aip!.daLaVuelta).toBe(true);
    // La del AG2 y la del AG3 acaban con el avión mirando hacia dentro: sus vueltas pintadas son de salir.
    expect(["AG2", "AG3"].map((ref) => puesto(ref).aip!.daLaVuelta)).toEqual([undefined, undefined]);
    const raya = aero.taxiways.find((t) => t.soloPintada && t.path.at(-1)!.join() === ag1.xy.join())!;
    expect([raya.talCual, raya.path]).toEqual([true, e]);
  });

  it("quien juega llega al AG1 por la vuelta y para mirando a la salida; y de ahí sale hacia delante (H149)", () => {
    for (const rumbo of cabeceras(campo)) {
      const caso = rumbo.toFixed(0);
      /*
       * Con el sol ya puesto, que de día el JAZ 20 llega a la GA 2, que se rueda menos, parando en la W (H159): con la GA 2
       * cerrada (H154), al AG1, que es lo que se mira aquí.
       */
      const r = rodarHastaElPuesto(campo, "jaz-20", rumbo, AL_PONERSE);
      expect([r.fase, r.puesto], caso).toEqual(["en-puesto", "AG1"]);
      expect(entre(r.rumbo, RUMBO_EN_EL_AG1), `${caso}: para al ${r.rumbo.toFixed(0)}`).toBeLessThan(5);
      // Por la vuelta: por arriba de ella y por la esquina de la parada, que el alisado se comía.
      expect(loMasCerca(r.raya, [-1212.2, 664.5]), caso).toBeLessThan(0.5);
      expect(loMasCerca(r.raya, [-1204.2, 656.4]), caso).toBeLessThan(0.5);
      expect(fueraDe(r.raya.slice(-40), pavimento), caso).toBe(0);
      // Y desde donde paró, hacia delante: hasta aquí, media vuelta en el puesto.
      expect(r.plan.reiniciarDesde(r.rueda), caso).toBe(true);
      const sigue = rutaDe(r.plan).puntos;
      expect(entre(sale(sigue), r.rumbo), `${caso}: sale al ${sale(sigue).toFixed(0)}`).toBeLessThan(60);
      expect(fueraDe(sigue, pavimento), caso).toBe(0);
    }
  });

  it("al arrancar en el AG1, el avión mira como lo deja la raya y sale hacia delante (H149)", () => {
    for (const id of ["jaz-20", "jaz-25", "jaz-40"])
      for (const rumbo of cabeceras(campo)) {
        const caso = `${id} ${rumbo.toFixed(0)}`;
        const plan = planDe(campo, id, rumbo);
        expect(plan.reiniciar(), caso).toBe(true);
        // Por la 30, el JAZ 20 y el JAZ 40 salen de la GA 2 (H153): aquí se les pone en el AG1.
        if (GA_2.includes(puestoDeSalida(campo, plan) ?? "")) {
          plan.puestoPedido = "AG1";
          expect(plan.reiniciar(), caso).toBe(true);
        }
        expect(puestoDeSalida(campo, plan), caso).toBe("AG1");
        const morro = ((plan.rumboEnSuVuelta()! * 180) / Math.PI + 360) % 360;
        expect(entre(morro, RUMBO_EN_EL_AG1), caso).toBeLessThan(3);
        expect(entre(sale(rutaDe(plan).puntos), morro), caso).toBeLessThan(60);
      }
  });

  it("el tráfico que espera en el AG1 para salir mira como lo deja la raya, y el que llega se queda así (H149)", () => {
    // Su dibujo mira hacia donde rueda: el rumbo de su camino donde está (`porElCamino`, en `colocar` de `trafico.ts`).
    const conAltura = (c: readonly EnElPlano[]) => c.map((q) => ({ x: q.x, y: 0, z: q.z }));
    const grados = (r: number) => ((r * 180) / Math.PI + 360) % 360;
    // Con el AG2 y el AG3 cogidos, sale del AG1 y llega a él por las dos cabeceras.
    for (const heading of cabeceras(campo)) {
      const suelo = sueloDelTrafico(aero, { ...campo.runway, heading }, aero.runways[0]?.widthM ?? 45)!;
      for (const t of [TIPOS.avioneta, TIPOS.bimotor]) {
        const caso = `${t.id} ${heading.toFixed(0)}`;
        const pas = pasarelaDelTrafico(t);
        const semiala = t.envergadura / 2;
        const deOtros = { semiala, ocupados: ["AG2", "AG3"].map((ref) => ({ x: puesto(ref).xy[0], z: -puesto(ref).xy[1], semiala })) };
        const desde = suelo.salida(undefined, undefined, pistaQuePideConSuMargen(t), pas, deOtros, undefined, t.envergadura)!;
        expect(puestoDe(aero, desde.camino[0]!), caso).toBe("AG1");
        const alSalir = grados(porElCamino(conAltura(desde.camino), 0)!.rumbo);
        expect(entre(alSalir, RUMBO_EN_EL_AG1), `${caso}: espera al ${alSalir.toFixed(0)}`).toBeLessThan(3);
        expect(fueraDe(alPlano(desde.camino.slice(0, 12)), pavimento), caso).toBe(0);
        const llega = suelo.llegada(t.toca + t.frena + 200, undefined, undefined, pas, deOtros, undefined, t.envergadura)!;
        expect(puestoDe(aero, llega.camino.at(-1)!), caso).toBe("AG1");
        const aparcado = grados(porElCamino(conAltura(llega.camino), Infinity)!.rumbo);
        expect(entre(aparcado, RUMBO_EN_EL_AG1), `${caso}: se queda al ${aparcado.toFixed(0)}`).toBeLessThan(3);
      }
    }
  });

  it("el tráfico sale del AG1 hacia delante y, con el AG2 cogido, llega a él por la vuelta (H149)", () => {
    const ag2 = puesto("AG2");
    for (const heading of cabeceras(campo)) {
      const suelo = sueloDelTrafico(aero, { ...campo.runway, heading }, aero.runways[0]?.widthM ?? 45)!;
      for (const t of [TIPOS.avioneta, TIPOS.bimotor]) {
        const caso = `${t.id} ${heading.toFixed(0)}`;
        const pas = pasarelaDelTrafico(t);
        const desde = suelo.salida(undefined, undefined, pistaQuePideConSuMargen(t), pas, undefined, undefined, t.envergadura)!;
        if (puestoDe(aero, desde.camino[0]!) === "AG1") expect(entre(sale(alPlano(desde.camino)), RUMBO_EN_EL_AG1), caso).toBeLessThan(60);
        const deOtros = { semiala: t.envergadura / 2, ocupados: [{ x: ag2.xy[0], z: -ag2.xy[1], semiala: t.envergadura / 2 }] };
        const llega = suelo.llegada(t.toca + t.frena + 200, undefined, undefined, pas, deOtros, undefined, t.envergadura)!;
        const camino = alPlano(llega.camino);
        expect(puestoDe(aero, llega.camino.at(-1)!), caso).toBe("AG1");
        expect(entre(rumboDe(camino.at(-2)!, camino.at(-1)!), RUMBO_EN_EL_AG1), caso).toBeLessThan(5);
        expect(loMasCerca(camino, [-1212.2, 664.5]), caso).toBeLessThan(0.5);
      }
    }
  });

  /*
   * **La salida del AG2 y del AG3** (H150): aparcan mirando hacia dentro de la losa, al 134 y al 224, y su salida está
   * pintada, medida en la ortofoto PNOA. La del AG2 sigue recta 4,5 m más allá de la parada, da la vuelta a la izquierda por un
   * círculo de 7,80 m de radio y acaba en una flecha al 315; la del AG3 sale de debajo del morro, da la vuelta a la derecha por
   * uno de 7,46 m y acaba en una flecha al 046. Siguiendo la flecha se vuelve a la raya de entrada del AG3, y por ella a la Y.
   * Hasta aquí se salía de los dos por su raya de llegada del revés, con media vuelta en el puesto.
   */
  const SU_VUELTA = {
    AG2: { aparca: 134, centro: [-1158.08, 623.34] as Punto, radio: 7.8, lejos: [-1150.28, 623.34] as Punto, arriba: [-1158.08, 631.14] as Punto, flecha: [-1166.6, 637.6] as Punto },
    AG3: { aparca: 224, centro: [-1132.98, 614.63] as Punto, radio: 7.46, lejos: [-1140.41, 615.28] as Punto, arriba: [-1132.33, 622.06] as Punto, flecha: [-1125.9, 626.8] as Punto },
  } as const;
  /** Lo más cerrado que da a la rueda de morro el bimotor del tráfico, un Baron 58: 4,72 m (su POH, «ground turning clearance»; H145). */
  const RUEDA_DE_MORRO_DEL_BARON = 4.72;
  /** Lo más que se aparta un camino de un punto de él a la ida, m, como en la vuelta del AG1. */
  const POR_ENCIMA = 0.5;

  it("el AG2 y el AG3 traen su vuelta de salida, la pintada, y cabe: más abierta que lo que da el bimotor, y sobre la losa (H150)", () => {
    for (const ref of ["AG2", "AG3"] as const) {
      const p = puesto(ref);
      const v = p.aip!.vueltaDeSalida!;
      const s = SU_VUELTA[ref];
      expect(v.raya[0], ref).toEqual(p.xy);
      expect(entre(rumboDe(p.entrada!.at(-2)!, p.entrada!.at(-1)!), s.aparca), ref).toBeLessThan(1);
      const enElCirculo = v.raya.filter((q) => Math.abs(Math.hypot(q[0] - s.centro[0], q[1] - s.centro[1]) - s.radio) < 0.3);
      expect(enElCirculo.length, ref).toBeGreaterThanOrEqual(10);
      expect(s.radio, ref).toBeGreaterThan(RUEDA_DE_MORRO_DEL_BARON);
      expect(v.raya.at(-1), ref).toEqual(s.flecha);
      // Vuelve a la raya de entrada del AG3, la que va a la boca de la Y.
      expect(loMasCerca(puesto("AG3").entrada!, v.vuelveA), ref).toBeLessThan(0.1);
      // Y por donde apunta la flecha.
      const [a, b] = [v.raya.at(-2)!, v.raya.at(-1)!];
      const deTraves = Math.abs((v.vuelveA[0] - a[0]) * (b[1] - a[1]) - (v.vuelveA[1] - a[1]) * (b[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
      expect(deTraves, ref).toBeLessThan(0.2);
      expect(fueraDe([...v.raya, v.vuelveA], pavimento), ref).toBe(0);
    }
    expect(puesto("AG1").aip!.vueltaDeSalida).toBeUndefined();
    // Y la curva de la raya del AG3 hacia su parada es la pintada, que la de antes cortaba hasta 3,3 m por dentro: tres puntos
    // de la foto, medidos desde el centro de la curva.
    for (const q of [[-1121.62, 633.25], [-1119.11, 630.21], [-1118.52, 626.35]] as Punto[])
      expect(loMasCerca(puesto("AG3").entrada!, q), `${q}`).toBeLessThan(0.5);
  });

  it("el tráfico sale del AG2 y del AG3 por su vuelta, hacia delante y mirando como aparca, y vuelve por la raya de entrada a la Y (H150)", () => {
    const conAltura = (c: readonly EnElPlano[]) => c.map((q) => ({ x: q.x, y: 0, z: q.z }));
    const grados = (r: number) => ((r * 180) / Math.PI + 360) % 360;
    for (const ref of ["AG2", "AG3"] as const) {
      const s = SU_VUELTA[ref];
      const v = puesto(ref).aip!.vueltaDeSalida!;
      const otros = GA_1.filter((r) => r !== ref);
      for (const heading of cabeceras(campo)) {
        const suelo = sueloDelTrafico(aero, { ...campo.runway, heading }, aero.runways[0]?.widthM ?? 45)!;
        for (const t of [TIPOS.avioneta, TIPOS.bimotor]) {
          const caso = `${ref} ${t.id} ${heading.toFixed(0)}`;
          const semiala = t.envergadura / 2;
          const deOtros = { semiala, ocupados: otros.map((r) => ({ x: puesto(r).xy[0], z: -puesto(r).xy[1], semiala })) };
          const sale = suelo.salida(undefined, undefined, pistaQuePideConSuMargen(t), pasarelaDelTrafico(t), deOtros, undefined, t.envergadura)!;
          const camino = alPlano(sale.camino);
          expect(puestoDe(aero, sale.camino[0]!), caso).toBe(ref);
          const alSalir = grados(porElCamino(conAltura(sale.camino), 0)!.rumbo);
          expect(entre(alSalir, s.aparca), `${caso}: espera al ${alSalir.toFixed(0)}`).toBeLessThan(3);
          for (const q of [s.lejos, s.arriba, s.flecha, v.vuelveA]) expect(loMasCerca(camino, q), `${caso} por ${q}`).toBeLessThan(POR_ENCIMA);
          expect(loMasCerca(camino, bocaDeLaY), caso).toBeLessThan(5);
          // Y no por su raya de llegada del revés: por la mitad de ella no pasa.
          const e = puesto(ref).entrada!;
          const mitad: Punto = [(e.at(-2)![0] + e.at(-1)![0]) / 2, (e.at(-2)![1] + e.at(-1)![1]) / 2];
          expect(loMasCerca(camino, mitad), caso).toBeGreaterThan(3);
          const hastaLaBoca = camino.slice(0, camino.findIndex((q) => Math.hypot(q[0] - bocaDeLaY[0], q[1] - bocaDeLaY[1]) < 1) + 1);
          expect(fueraDe(hastaLaBoca, pavimento), caso).toBe(0);
        }
      }
    }
  });

  it("el tráfico sale del AG2 y del AG3 con la rueda de morro encima de su vuelta pintada, y el centro por dentro (H155)", () => {
    // El camino es lo que pisa el centro; la raya la sigue la rueda de morro, a su distancia por delante y mirando
    // como va el camino, que es como lo pone el juego (`porElCamino`).
    const conAltura = (c: readonly EnElPlano[]) => c.map((q) => ({ x: q.x, y: 0, z: q.z }));
    for (const ref of ["AG2", "AG3"] as const) {
      const v = puesto(ref).aip!.vueltaDeSalida!;
      const otros = GA_1.filter((r) => r !== ref);
      for (const heading of cabeceras(campo)) {
        const suelo = sueloDelTrafico(aero, { ...campo.runway, heading }, aero.runways[0]?.widthM ?? 45)!;
        for (const t of [TIPOS.avioneta, TIPOS.bimotor]) {
          const caso = `${ref} ${t.id} ${heading.toFixed(0)}`;
          const morro = MORRO_DEL_TRAFICO[t.id as "avioneta" | "bimotor"];
          const semiala = t.envergadura / 2;
          const deOtros = { semiala, ocupados: otros.map((r) => ({ x: puesto(r).xy[0], z: -puesto(r).xy[1], semiala })) };
          const sale = suelo.salida(undefined, undefined, pistaQuePideConSuMargen(t), pasarelaDelTrafico(t), deOtros, morro, t.envergadura)!;
          const camino = conAltura(sale.camino);
          const ruedas: Punto[] = [];
          for (let s = 0; s < 120; s += 0.1) {
            const p = porElCamino(camino, s)!;
            const r = ruedaDeMorroEn(p.sitio, p.rumbo, morro);
            ruedas.push([r.x, -r.z]);
          }
          // Sale con la rueda de morro en la parada, y de ahí por encima de cada punto de lo pintado.
          expect(Math.hypot(ruedas[0]![0] - puesto(ref).xy[0], ruedas[0]![1] - puesto(ref).xy[1]), caso).toBeLessThan(0.1);
          const peor = Math.max(...v.raya.map((q) => loMasCerca(ruedas, q)));
          expect(peor, `${caso}: lo más lejos de su vuelta, ${peor.toFixed(2)} m`).toBeLessThan(POR_ENCIMA);
          // Y el centro, por dentro de la vuelta: a la distancia de la rueda, no encima de la raya.
          const s = SU_VUELTA[ref];
          expect(Math.hypot(s.lejos[0] - s.centro[0], s.lejos[1] - s.centro[1]) - loMasCerca(alPlano(sale.camino), s.centro), caso).toBeGreaterThan(0.3);
          // Y lo que cuenta en metros más allá, donde de verdad está: la doble raya, encima del camino.
          const espera = porElCamino(camino, sale.espera)!.sitio;
          expect(loMasCerca(alPlano(sale.camino), [espera.x, -espera.z]), caso).toBeLessThan(0.01);
          expect(fueraDe(alPlano(sale.camino).slice(0, 200), pavimento), caso).toBe(0);
        }
      }
    }
  });

  it("quien juega, si sale del AG2 o del AG3, mira como aparca y sale por su vuelta, tal cual; y si se recalcula por ella, sigue por ella (H150)", () => {
    for (const ref of ["AG2", "AG3"] as const) {
      const s = SU_VUELTA[ref];
      const v = puesto(ref).aip!.vueltaDeSalida!;
      for (const rumbo of cabeceras(campo)) {
        const caso = `${ref} ${rumbo.toFixed(0)}`;
        const plan = planDe(campo, "jaz-20", rumbo);
        expect(plan.reiniciar(), caso).toBe(true);
        expect(plan.reiniciarDesde(puesto(ref).xy), caso).toBe(true);
        const morro = ((plan.rumboEnSuVuelta()! * 180) / Math.PI + 360) % 360;
        expect(entre(morro, s.aparca), caso).toBeLessThan(3);
        const ruta = rutaDe(plan);
        expect(entre(sale(ruta.puntos), morro), caso).toBeLessThan(60);
        // Lo pintado, tal cual, hasta la flecha.
        expect(ruta.puntos.slice(0, v.raya.length), caso).toEqual(v.raya);
        expect([ruta.exactaDesde, ruta.exactaHasta], caso).toEqual([1, v.raya.length - 1]);
        const pinta = plan.rutaVisible().map((q): Punto => [q[0], -q[1]]);
        for (const q of [s.lejos, s.arriba, s.flecha]) expect(loMasCerca(pinta, q), `${caso} por ${q}`).toBeLessThan(POR_ENCIMA);
        expect(loMasCerca(ruta.puntos, bocaDeLaY), caso).toBeLessThan(5);
        expect(fueraDe(pinta.slice(0, 40), pavimento), caso).toBe(0);
        // Recalculando desde la mitad de la vuelta, sigue por lo que queda de ella y no vuelve al puesto.
        const privado = plan as unknown as { ultimaPos: Punto; aLaEsperaDesdeAqui(meta: Punto): Ruta | null };
        privado.ultimaPos = [s.lejos[0] + 0.8, s.lejos[1]];
        const sigue = privado.aLaEsperaDesdeAqui(ruta.puntos.at(-1)!)!;
        expect(loMasCerca(sigue.puntos.slice(0, 2), s.lejos), caso).toBeLessThan(1);
        expect(loMasCerca(sigue.puntos, s.arriba), caso).toBeLessThan(POR_ENCIMA);
        expect(loMasCerca(sigue.puntos, puesto(ref).xy), caso).toBeGreaterThan(3);
      }
    }
  });

  it("la Y, con lo de la casilla 20.1.4: 26 m de envergadura hasta el AG1 y 17 m en el resto, la raya del AG2 y la del AG3 (H150)", () => {
    // Cuáles de los tramos de la Y se encarecen a un avión de esta envergadura, por el puesto al que acaban o del que salen.
    const estrechos = (envergadura: number) => {
      const y = construirGrafo(aero, envergadura / 2).tramos.filter((t) => t.ref === "Y");
      const de = (ref: string) => y.filter((t) => [t.puntos[0]!, t.puntos.at(-1)!].some((q) => q.join() === puesto(ref).xy.join()));
      return { ...Object.fromEntries(GA_1.map((ref) => [ref, de(ref).map((t) => !!t.estrecho)])), todos: y.every((t) => t.estrecho) };
    };
    expect(estrechos(16)).toEqual({ AG1: [false], AG2: [false], AG3: [false], todos: false });
    expect(estrechos(18)).toEqual({ AG1: [false], AG2: [true], AG3: [true], todos: false });
    expect(estrechos(27).todos).toBe(true);
  });

  it("la W, con lo de la casilla 20.1.4: 12 m de envergadura hacia la GA 2, y el resto de la W sin eso (H155)", () => {
    // El ramal de la W que acaba en la GA 2, en (−1083,1, 610,9), y los demás tramos de la W.
    const fin: Punto = [-1083.1, 610.9];
    const estrechos = (envergadura: number) => {
      const w = construirGrafo(aero, envergadura / 2).tramos.filter((t) => t.ref === "W");
      const haciaLaGa2 = w.filter((t) => [t.puntos[0]!, t.puntos.at(-1)!].some((q) => Math.hypot(q[0] - fin[0], q[1] - fin[1]) < 0.5));
      return { haciaLaGa2: haciaLaGa2.map((t) => !!t.estrecho), otros: w.filter((t) => !haciaLaGa2.includes(t)).some((t) => t.estrecho) };
    };
    expect(estrechos(avion("jaz-20").wingSpan)).toEqual({ haciaLaGa2: [false], otros: false });
    expect(estrechos(avion("jaz-40").wingSpan)).toEqual({ haciaLaGa2: [false], otros: false });
    expect(estrechos(avion("jaz-25").wingSpan)).toEqual({ haciaLaGa2: [true], otros: false });
    expect(aero.restriccionesDeRodaje!.find((r) => r.masDeM === 12)!.fuente).toContain("MAX WINGSPAN 12 m for access to General Aviation parking stands AG4 to AG7");
  });
});

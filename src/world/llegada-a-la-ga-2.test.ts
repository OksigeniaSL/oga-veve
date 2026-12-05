/**
 * **La llegada a la GA 2 de Los Rodeos** (ADR 0025, enmienda H159). Se rueda por la W hacia el oeste, se para en su eje
 * frente al puesto, se apaga, y el tractor lo mete de espaldas hasta la parada (H155, H158). El plan la da al llegar, de
 * día y a las avionetas que caben, con la regla de siempre —al que menos se rueda—, y la raya acaba en el punto de la W
 * en el que para la rueda de morro, no en el puesto. Hasta la H158 se llegaba siempre al AG1.
 */
import { describe, expect, it } from "vitest";
import { AIRCRAFT } from "../flight/aircraft";
import { vaALaPasarela } from "../flight/velocidades-en-tierra";
import type { Punto } from "./aerodrome";
import { PlanDeVuelo } from "./plan-de-vuelo";
import { vector, type Pose } from "./remolque";
import { GIRO_CON_TRACTOR, remolqueDesdeSuCalle, remolqueHastaSuCalle } from "./remolque-hasta-la-calle";
import { puestoEn } from "./puestos-del-aip";
import juego from "../game.ts?raw";
import { pavimentoDibujado } from "./rodaje";
import { morroDe, ruedaDeMorroEn } from "./rueda-de-morro";
import { empujaSobrePavimento } from "./ruedas-en-el-empuje";
import { enEjesDePista } from "./rumbo";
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
/** El plan de quien juega con el sol a `sol` grados; `null`, sin hora, que es de día. */
const planDe = (c: Campo, id: string, rumbo: number, sol: number | null = null) => {
  const plan = new PlanDeVuelo(c.aerodrome!, { ...c.runway, heading: rumbo }, () => 600, avion(id));
  plan.deContacto = vaALaPasarela(avion(id));
  plan.alturaDelSol = () => sol;
  return plan;
};
type ConLlegada = { puestoDeLlegada(p: Punto, f: boolean): { ref: string | null; xy: Punto } | null };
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
const grados = (r: number) => (((r * 180) / Math.PI) % 360 + 360) % 360;
/** El cuerpo de un método de `game.ts`, de su firma a la llave que lo cierra: el juego no se monta sin el navegador. */
const cuerpoDe = (firma: RegExp): string => {
  const m = firma.exec(juego);
  if (!m) return "";
  let hondo = 0;
  const desde = juego.indexOf("{", m.index + m[0].length - 1);
  for (let i = desde; i < juego.length; i++) {
    if (juego[i] === "{") hondo++;
    else if (juego[i] === "}" && --hondo === 0) return juego.slice(desde, i + 1);
  }
  return "";
};
const entre = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

const GA_1 = ["AG1", "AG2", "AG3"];
const GA_2 = ["AG4", "AG5", "AG6", "AG7"];
/** Como aparca cada uno en la foto. */
const DE_LA_FOTO: Readonly<Record<string, number>> = { AG4: 109, AG5: 103, AG6: 17, AG7: 20 };
/** Con el sol tres grados por debajo del horizonte: la GA 2 ya cerrada, la GA 1 abierta (H154). */
const AL_PONERSE = -3;

describe("Los Rodeos, la llegada a la GA 2 de espaldas desde la W (H159)", async () => {
  const campo = await delCampo("GCXO");
  const aero = campo.aerodrome!;
  const puesto = (ref: string) => aero.parkingPositions!.find((p) => p.ref === ref)!;
  const pavimento = pavimentoDibujado(aero);
  const ejeDeLaW = aero.taxiways.filter((t) => t.ref === "W" && !t.soloPintada).map((t) => t.path);
  const aLaW = (p: Punto) => Math.min(...ejeDeLaW.map((l) => loMasCerca(l, p)));

  /**
   * Se aterriza por `rumbo` y se rueda la raya de vuelta a lo que pide el plan, con el centro sobre ella, hasta que se
   * da por llegado, como en `aviacion-general-de-los-rodeos.test.ts`.
   */
  const rodarHastaElPuesto = (id: string, rumbo: number) => {
    const pista = { ...campo.runway, heading: rumbo };
    const plan = new PlanDeVuelo(aero, pista, () => 0, avion(id));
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
    return { plan, fase, centro: { x: p[0], z: p[1], rumbo: r } as Pose, raya: raya.map((q): Punto => [q[0], -q[1]]) };
  };

  it("el plan da la GA 2 al llegar al JAZ 20 y al JAZ 40 si es lo que menos se rueda, nunca al JAZ 25, y de noche no", () => {
    const vistos: string[] = [];
    for (const id of ["jaz-20", "jaz-25", "jaz-40"])
      for (const rumbo of cabeceras(campo)) {
        const deDia = planDe(campo, id, rumbo);
        const alPonerse = planDe(campo, id, rumbo, AL_PONERSE);
        deDia.reiniciar();
        alPonerse.reiniciar();
        for (const h of aero.holdingPositions) {
          const ref = (deDia as unknown as ConLlegada).puestoDeLlegada(h.xy, false)?.ref ?? "?";
          const caso = `${id} ${rumbo.toFixed(0)} desde ${h.xy.map((n) => n.toFixed(0))} al ${ref}`;
          vistos.push(caso);
          if (GA_2.includes(ref)) expect(id, caso).not.toBe("jaz-25");
          // Y con el sol puesto, la GA 2 cerrada: a la GA 1, como antes.
          const deTarde = (alPonerse as unknown as ConLlegada).puestoDeLlegada(h.xy, false)?.ref ?? "?";
          expect(GA_2, `${caso}, al ponerse el sol al ${deTarde}`).not.toContain(deTarde);
        }
      }
    console.log(vistos.join("\n"));
    // Por las dos cabeceras, el JAZ 20 llega a la GA 2 desde alguna doble raya: es lo que menos se rueda desde casi todas.
    for (const rumbo of cabeceras(campo)) {
      const caso = `jaz-20 ${rumbo.toFixed(0)}`;
      expect(vistos.some((c) => c.startsWith(caso) && GA_2.some((g) => c.endsWith(g))), caso).toBe(true);
    }
  });

  it.each(["jaz-20", "jaz-40"])(
    "el %s rueda hasta el eje de la W, para en él mirando al oeste, y el tractor lo mete de espaldas desde donde paró",
    (id) => {
      const a = avion(id);
      const morro = morroDe(a);
      const tope = Math.tan(GIRO_CON_TRACTOR) / a.batalla;
      for (const rumbo of cabeceras(campo)) {
        const caso = `${id} ${rumbo.toFixed(0)}`;
        const r = rodarHastaElPuesto(id, rumbo);
        expect(r.fase, caso).toBe("en-puesto");
        const llegada = r.plan.llegadaConTractor;
        expect(llegada, caso).not.toBeNull();
        const ref = aero.parkingPositions!.find((q) => q.xy[0] === llegada!.puesto[0] && q.xy[1] === llegada!.puesto[1])?.ref ?? "?";
        // Al que menos se rueda: el AG7, que entra en su raya desde el codo de la W (H158).
        expect(ref, caso).toBe("AG7");
        // La raya acaba en la W, en el punto de la rueda de morro, y no entra en la GA 2; toda sobre el pavimento.
        expect(Math.hypot(r.raya.at(-1)![0] - llegada!.meta[0], r.raya.at(-1)![1] - llegada!.meta[1]), caso).toBeLessThan(0.5);
        expect(aLaW(llegada!.meta), caso).toBeLessThan(2);
        expect(aLaW([llegada!.parada.x, -llegada!.parada.z]), caso).toBeLessThan(0.1);
        expect(fueraDe(r.raya.slice(-40), pavimento), caso).toBe(0);
        // Para con la rueda de morro en su punto y mirando al oeste, por la W.
        const rueda = ruedaDeMorroEn(r.centro, r.centro.rumbo, morro);
        expect(Math.hypot(rueda.x - llegada!.meta[0], rueda.z + llegada!.meta[1]), caso).toBeLessThan(3);
        expect(entre(grados(r.centro.rumbo), 289), caso).toBeLessThan(20);
        // Y desde ahí, el tractor: siempre hacia atrás, a 30° de rueda de morro, hasta el punto del puesto, sin pisar fuera.
        const p = puesto(ref);
        const empujado = remolqueDesdeSuCalle(aero, { x: p.xy[0], z: -p.xy[1] }, a, morro, pavimento, r.centro);
        expect(empujado, caso).not.toBeNull();
        const { empuje } = empujado!;
        expect(empuje.alPuesto, caso).toBe(true);
        expect(Math.hypot(empuje.poses[0]!.x - r.centro.x, empuje.poses[0]!.z - r.centro.z), caso).toBeLessThan(0.05);
        for (let i = 1; i < empuje.poses.length; i++) {
          const [q, s] = [empuje.poses[i - 1]!, empuje.poses[i]!];
          const v = vector(q.rumbo);
          expect((s.x - q.x) * v.x + (s.z - q.z) * v.z, `${caso} ${i}`).toBeLessThan(0);
          const l = Math.hypot(s.x - q.x, s.z - q.z);
          expect(entre(grados(q.rumbo), grados(s.rumbo)) * (Math.PI / 180), `${caso} ${i}`).toBeLessThanOrEqual(tope * l * 1.01 + 1e-9);
        }
        const fin = empuje.poses.at(-1)!;
        const enElPuesto = ruedaDeMorroEn(fin, fin.rumbo, morro);
        expect(Math.hypot(enElPuesto.x - p.xy[0], enElPuesto.z + p.xy[1]), caso).toBeLessThan(0.05);
        expect(entre(grados(fin.rumbo), DE_LA_FOTO[ref]!), caso).toBeLessThan(0.5);
        expect(empujaSobrePavimento(a, empuje.poses, pavimento), caso).toBe(true);
      }
    },
  );

  /*
   * **Y el tramo siguiente, desde ahí, sale remolcado hasta la W** (H160), como al empezar el vuelo (H153): «by towing to
   * the centre line of TWY W» (20.1.2 J). La salida remolcada solo se preparaba al empezar, y desde el puesto al que se
   * llegó la llave arrancaba y se salía rodando. Aquí se hace lo que hace el juego al dar la llave con el vuelo terminado
   * (`salirRemolcadoDeDondeSeLlego`): el puesto de la rueda de morro, el tramo nuevo desde él (`empezarOtroTramo`) y el
   * remolque hacia delante (`prepararElRemolque`). `game.ts` no se monta sin el navegador: de él se mira su texto.
   */
  it.each(["jaz-20", "jaz-40"])("el %s, metido de espaldas en el AG7: el tramo siguiente sale de ahí remolcado hasta la W", (id) => {
    const a = avion(id);
    const morro = morroDe(a);
    for (const rumbo of cabeceras(campo)) {
      const caso = `${id} ${rumbo.toFixed(0)}`;
      const r = rodarHastaElPuesto(id, rumbo);
      const llegada = r.plan.llegadaConTractor!;
      expect(llegada, caso).not.toBeNull();
      const p = aero.parkingPositions!.find((q) => q.xy[0] === llegada.puesto[0] && q.xy[1] === llegada.puesto[1])!;
      const fin = remolqueDesdeSuCalle(aero, { x: p.xy[0], z: -p.xy[1] }, a, morro, pavimento, r.centro)!.empuje.poses.at(-1)!;
      // Al dar la llave: el puesto de la rueda de morro, que se deja con tractor hasta la W.
      const rueda = ruedaDeMorroEn(fin, fin.rumbo, morro);
      const suyo = puestoEn(aero, rueda.x, rueda.z);
      expect(suyo?.aip?.conTractorHasta, caso).toBe("W");
      // El tramo nuevo sale de ese puesto.
      expect(r.plan.reiniciarDesde(suyo!.xy), caso).toBe(true);
      const [x, z] = r.plan.arranque()!;
      expect(Math.hypot(x - suyo!.xy[0], z + suyo!.xy[1]), caso).toBeLessThan(0.01);
      // Y el tractor lo saca hacia delante desde donde lo dejó el de la llegada hasta el eje de la W, sin pisar fuera.
      const sale = remolqueHastaSuCalle(aero, { x: suyo!.xy[0], z: -suyo!.xy[1] }, a.batalla, morro, (q) => empujaSobrePavimento(a, q, pavimento));
      expect(sale, caso).not.toBeNull();
      expect(sale!.empuje.haciaDelante, caso).toBe(true);
      expect(Math.hypot(sale!.empuje.poses[0]!.x - fin.x, sale!.empuje.poses[0]!.z - fin.z), caso).toBeLessThan(0.05);
      const suelta = sale!.empuje.poses.at(-1)!;
      expect(aLaW([suelta.x, -suelta.z]), caso).toBeLessThan(0.5);
    }
    // Y es lo que hace la llave: antes de arrancar, con el tractor de la llegada ya acabado, se guarda, se abre el tramo
    // desde el puesto y se engancha el de la salida, con su tarjeta y su baliza.
    const llave = cuerpoDe(/\n {2}private toggleEngine\(\): void \{/);
    expect(llave.indexOf("this.salirRemolcadoDeDondeSeLlego()"), "la llave").toBeGreaterThan(-1);
    expect(llave.indexOf("this.salirRemolcadoDeDondeSeLlego()")).toBeLessThan(llave.indexOf("this.arrancarOParar("));
    const sale = cuerpoDe(/\n {2}private salirRemolcadoDeDondeSeLlego\(\): boolean \{/);
    expect(sale).toMatch(/arrancarAbreOtroTramo\(/);
    expect(sale).toMatch(/puesto\?\.aip\?\.conTractorHasta/);
    expect(sale).toMatch(/r\.empuje\.alPuesto && r\.acabado/);
    const quita = sale.indexOf("this.quitarElRemolque()");
    const abre = sale.indexOf("this.empezarOtroTramo(puesto.xy)");
    const engancha = sale.indexOf("this.prepararElRemolque(");
    expect([quita > -1, abre > quita, engancha > abre]).toEqual([true, true, true]);
    /*
     * Y para llegar a la GA 2 habiendo salido de ella: el tractor de la salida (H153), ya suelto, seguía en `remolque` todo
     * el vuelo, y al apagar en la W no se enganchaba el de la llegada. Visto en el vuelo entero con `OGA_PUESTO=AG4`.
     */
    const llega = cuerpoDe(/\n {2}private engancharALaLlegada\(\): void \{/);
    expect(llega).toMatch(/\(this\.remolque && !this\.remolque\.libre\)/);
    const guarda = llega.indexOf("this.quitarElRemolque()");
    expect([guarda > -1, llega.indexOf("this.engancharElTractor(") > guarda]).toEqual([true, true]);
  });

  it("el JAZ 25, de 12,5 m, no cabe por la W: llega a la GA 1 o a otro, nunca parando en la W", () => {
    for (const rumbo of cabeceras(campo)) {
      const r = rodarHastaElPuesto("jaz-25", rumbo);
      expect(r.plan.llegadaConTractor, rumbo.toFixed(0)).toBeNull();
      expect(GA_2.some((g) => Math.hypot(puesto(g).xy[0] - r.raya.at(-1)![0], puesto(g).xy[1] - r.raya.at(-1)![1]) < 30), rumbo.toFixed(0)).toBe(false);
    }
  });

  it("con el sol puesto y la GA 2 cerrada, el JAZ 20 vuelve a la GA 1 por las dos cabeceras", () => {
    for (const rumbo of cabeceras(campo)) {
      const plan = planDe(campo, "jaz-20", rumbo, AL_PONERSE);
      plan.reiniciar();
      const refs = aero.holdingPositions.map((h) => (plan as unknown as ConLlegada).puestoDeLlegada(h.xy, false)?.ref ?? "?");
      for (const ref of refs) expect(GA_1, rumbo.toFixed(0)).toContain(ref);
      expect(plan.llegadaConTractor, rumbo.toFixed(0)).toBeNull();
    }
  });
});

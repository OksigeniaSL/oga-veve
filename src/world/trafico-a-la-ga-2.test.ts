/**
 * **El tráfico llega a la GA 2 de Los Rodeos, para en la W y el tractor lo mete de espaldas** (ADR 0025, enmienda H162),
 * como quien juega desde la H159. De día, la avioneta y el bimotor, que se dejan remolcar: ruedan hasta la parada en el
 * eje de la W frente al puesto, apagan, y el tractor de cuna los empuja hasta él (`remolqueDesdeSuCalle`). Y la W es de
 * una sola mano: el que llega no entra en ella mientras la tiene otro.
 */
import { describe, expect, it } from "vitest";
import { aLaPolilinea, type Aerodrome, type Punto } from "./aerodrome";
import { conSuAerodromo, SCENARIOS } from "./scenarios";
import { pavimentoDibujado } from "./rodaje";
import { MORRO_DEL_TRAFICO } from "./rueda-de-morro";
import { sueloDelTrafico, type EnElPlano } from "./suelo-del-trafico";
import { crearTrafico, remolcadaDelTrafico, TIPOS, type EnTierra } from "./trafico";
import { RETENIDO } from "../flight/radio";

const QUIEN = "EC-BCO";
const OTRA = "EC-DAO";
const PASO = 0.1;

describe("Los Rodeos, el tráfico llegando a la GA 2 (H162)", async () => {
  const esc = await conSuAerodromo(SCENARIOS.find((e) => e.id === "tenerife-norte")!);
  const aero = esc.aerodrome as Aerodrome;
  const cota = aero.elevationM ?? 0;
  const ga2 = aero.parkingPositions!.filter((p) => p.aip?.conTractorHasta === "W");
  const puesto = (ref: string) => aero.parkingPositions!.find((p) => p.ref === ref)!;
  /** El eje de la W de verdad, sin las rayas solo pintadas. */
  const w = aero.taxiways.filter((t) => t.ref === "W" && !t.soloPintada).map((t) => t.path);
  const aLaW = (p: EnElPlano): number => Math.min(...w.map((l) => aLaPolilinea([p.x, -p.z], l)));
  /** En la W, con el centro a menos de su medio ancho (12 m) de su eje. */
  const enLaW = (p: EnElPlano): boolean => aLaW(p) < 6;
  const pavimento = pavimentoDibujado(aero);
  const rueda = (q: { x: number; z: number; rumbo: number }, tipo: "avioneta" | "bimotor") => {
    const d = MORRO_DEL_TRAFICO[tipo].rueda;
    return { x: q.x + Math.sin(q.rumbo) * d, z: q.z - Math.cos(q.rumbo) * d };
  };
  const delPunto = (p: { x: number; z: number }, ref: string) => Math.hypot(p.x - puesto(ref).xy[0], p.z + puesto(ref).xy[1]);
  const giro = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

  it("de día, la avioneta y el bimotor llegan a la GA 2: hasta la parada de la W, y de ahí de espaldas a su puesto", () => {
    for (const cabecera of [esc.runway.heading, (esc.runway.heading + 180) % 360])
      for (const tipo of ["avioneta", "bimotor"] as const) {
        const caso = `por el ${Math.round(cabecera)}, ${tipo}`;
        const t = TIPOS[tipo];
        const morro = MORRO_DEL_TRAFICO[tipo];
        const suelo = sueloDelTrafico(aero, { ...esc.runway, heading: cabecera }, aero.runways[0]?.widthM ?? 45, 6, () => 40)!;
        const r = suelo.llegada(t.toca + t.frena, undefined, undefined, undefined, undefined, morro, t.envergadura, remolcadaDelTrafico(t))!;
        expect(r.conTractor, caso).toBeDefined();
        const { empuje, parada, enLaCalle } = r.conTractor!;
        // Acaba con la rueda de morro en el punto de un puesto de la GA 2, mirando como aparca.
        const fin = empuje.poses.at(-1)!;
        const suyo = ga2.find((p) => delPunto(rueda(fin, tipo), p.ref!) < 0.5);
        expect(suyo, caso).toBeDefined();
        expect(giro((fin.rumbo * 180) / Math.PI, suyo!.aip!.aparcadoAl!), caso).toBeLessThan(1);
        const ultimo = r.camino.at(-1)!;
        expect(Math.hypot(ultimo.x - fin.x, ultimo.z - fin.z), caso).toBeLessThan(0.5);
        // Para en el eje de la W, mirando hacia donde venía, y ahí empieza el empuje.
        const p0 = empuje.poses[0]!;
        expect(aLaW(rueda(p0, tipo)), caso).toBeLessThan(0.5);
        let s = 0;
        let k = 1;
        for (; k < r.camino.length && s + Math.hypot(r.camino[k]!.x - r.camino[k - 1]!.x, r.camino[k]!.z - r.camino[k - 1]!.z) <= parada + 0.01; k++)
          s += Math.hypot(r.camino[k]!.x - r.camino[k - 1]!.x, r.camino[k]!.z - r.camino[k - 1]!.z);
        const enLaParada = r.camino[k - 1]!;
        expect(Math.hypot(enLaParada.x - p0.x, enLaParada.z - p0.z), caso).toBeLessThan(0.5);
        expect(enLaCalle, caso).toBeLessThan(parada);
        // Siempre hacia atrás, y con las tres ruedas en el pavimento desde la W.
        expect(empuje.alPuesto, caso).toBe(true);
        for (let i = 1; i < empuje.poses.length; i++) {
          const [a, b] = [empuje.poses[i - 1]!, empuje.poses[i]!];
          expect((b.x - a.x) * Math.sin(a.rumbo) - (b.z - a.z) * Math.cos(a.rumbo), caso).toBeLessThanOrEqual(1e-6);
        }
        const via = remolcadaDelTrafico(t)!.mediaVia;
        for (const q of empuje.poses.slice(0, -1)) {
          const n = { x: Math.sin(q.rumbo), z: -Math.cos(q.rumbo) };
          const atras = morro.rueda - remolcadaDelTrafico(t)!.batalla;
          const ruedas: Punto[] = [
            [q.x + n.x * morro.rueda, -(q.z + n.z * morro.rueda)],
            [q.x + n.x * atras - n.z * via, -(q.z + n.z * atras + n.x * via)],
            [q.x + n.x * atras + n.z * via, -(q.z + n.z * atras - n.x * via)],
          ];
          for (const p of ruedas) {
            const cerca = [p, ...[0, 1, 2, 3, 4, 5, 6, 7].map((j) => [p[0] + Math.cos((j * Math.PI) / 4) * 0.5, p[1] + Math.sin((j * Math.PI) / 4) * 0.5] as Punto)];
            expect(cerca.some(pavimento), `${caso}: rueda fuera en (${p[0].toFixed(1)}, ${p[1].toFixed(1)})`).toBe(true);
          }
        }
        // De noche, no: la GA 2 cierra al ponerse el sol (H154).
        const deNoche = sueloDelTrafico(aero, { ...esc.runway, heading: cabecera }, aero.runways[0]?.widthM ?? 45, 6, () => -10)!;
        const n = deNoche.llegada(t.toca + t.frena, undefined, undefined, undefined, undefined, morro, t.envergadura, remolcadaDelTrafico(t))!;
        expect(n.conTractor, `${caso}, de noche`).toBeUndefined();
      }
    // Y el turbohélice, que no se deja remolcar, nunca.
    const turbo = TIPOS.turbohelice;
    const suelo = sueloDelTrafico(aero, esc.runway, aero.runways[0]?.widthM ?? 45, 6, () => 40)!;
    const r = suelo.llegada(turbo.toca + turbo.frena, undefined, undefined, undefined, undefined, MORRO_DEL_TRAFICO.turbohelice, turbo.envergadura, remolcadaDelTrafico(turbo));
    expect(r?.conTractor).toBeUndefined();
  });

  /** El tráfico de Los Rodeos con quien juega donde diga `tu`, que puede cambiar a mitad. */
  const montar = (tu: () => EnTierra, tuPuesto: EnElPlano) => {
    const suelo = sueloDelTrafico(aero, esc.runway, aero.runways[0]?.widthM ?? 45, 6, () => 40)!;
    return crearTrafico(esc.runway, cota, "ala-alta", "izquierda", 1, undefined, {
      tipos: [TIPOS.avioneta],
      quienJuega: () => ({ alUmbral: null, enLaPista: false, enTierra: tu() }),
      tierra: () => ({ suelo, alto: () => cota, tuPuesto: { ...tuPuesto, semiala: 5.5 } }),
    });
  };
  const enEl = (ref: string): EnElPlano => ({ x: puesto(ref).xy[0], z: -puesto(ref).xy[1] });
  const parado = (p: EnElPlano): EnTierra => ({ ...p, separacion: 12, porDondeVa: [], esperandoLaPista: false });

  it("en el juego: para en la W, quieta y apagada, el tractor la mete de espaldas en el AG7 y queda aparcada", () => {
    const trafico = montar(() => parado(enEl("AG1")), enEl("AG1"));
    trafico.anuncia(QUIEN, "otro.enCola", true);
    let enganchada: { x: number; z: number; rumbo: number } | null = null;
    let antes: { x: number; z: number; rumbo: number; conTractor: boolean } | null = null;
    let haciaDelante = 0;
    let haciaAtras = 0;
    let suelta: { x: number; z: number; rumbo: number } | null = null;
    let seMueveSuelta = 0;
    for (let t = 0; t < 700; t += PASO) {
      trafico.paso(PASO);
      const q = trafico.quienes().find((x) => x.matricula === QUIEN);
      const d = trafico.porDentro().find((x) => x.matricula === QUIEN);
      if (!q || !d) break;
      const aqui = { x: q.x, z: q.z, rumbo: (q.rumbo * Math.PI) / 180 };
      if (d.conTractor && !enganchada) enganchada = aqui;
      if (antes?.conTractor) {
        const avance = (q.x - antes.x) * Math.sin(antes.rumbo) - (q.z - antes.z) * Math.cos(antes.rumbo);
        if (avance > 0) haciaDelante += avance;
        else haciaAtras -= avance;
      }
      if (enganchada && !d.conTractor) {
        suelta ??= aqui;
        seMueveSuelta = Math.max(seMueveSuelta, Math.hypot(q.x - suelta.x, q.z - suelta.z));
      }
      antes = { ...aqui, conTractor: d.conTractor };
    }
    expect(enganchada, "se le engancha el tractor").not.toBeNull();
    // Enganchada en la parada de la W: la rueda de morro en su eje, mirando al oeste, hacia donde venía.
    expect(aLaW(rueda(enganchada!, "avioneta"))).toBeLessThan(0.5);
    expect(giro((enganchada!.rumbo * 180) / Math.PI, 289)).toBeLessThan(10);
    // De espaldas, y nada hacia delante.
    expect(haciaAtras).toBeGreaterThan(20);
    expect(haciaDelante).toBeLessThan(0.3);
    // Y la deja en el AG7, con la rueda de morro en su punto y mirando como aparca; ahí se queda.
    expect(suelta).not.toBeNull();
    expect(delPunto(rueda(suelta!, "avioneta"), "AG7")).toBeLessThan(0.5);
    expect(giro((suelta!.rumbo * 180) / Math.PI, puesto("AG7").aip!.aparcadoAl!)).toBeLessThan(3);
    expect(seMueveSuelta).toBeLessThan(0.05);
  });

  it("y el puesto que tiene es el AG7 desde que se le traza: otra que llega no va a él", () => {
    const trafico = montar(() => parado(enEl("AG1")), enEl("AG1"));
    trafico.anuncia(QUIEN, "otro.enCola", true);
    trafico.paso(PASO);
    const suyo = trafico.porDentro().find((x) => x.matricula === QUIEN)!.puesto!;
    expect(delPunto(suyo, "AG7")).toBeLessThan(0.5);
    trafico.anuncia(OTRA, "otro.enCola", true);
    trafico.paso(PASO);
    const otro = trafico.porDentro().find((x) => x.matricula === OTRA)!.puesto!;
    expect(delPunto(otro, "AG7")).toBeGreaterThan(5);
  });

  /*
   * **La W, de una sola mano.** Con quien juega parado en ella, la que llega espera fuera, y entra cuando se va; y con
   * una saliendo de la GA 2, la que sale espera en su puesto a que la que llega deje la W. Nadie se queda quieto y suelto
   * en la W más que lo que tarda el tractor en llegarle.
   */
  it("la W es de una sola mano: con quien juega en ella, la que llega espera fuera y entra cuando se va", () => {
    let tu = parado({ x: -1064.1, z: -604.3 });
    const trafico = montar(() => tu, enEl("AG5"));
    trafico.anuncia(QUIEN, "otro.enCola", true);
    let dentroContigo = 0;
    let aparcada = false;
    for (let t = 0; t < 900 && !aparcada; t += PASO) {
      if (t >= 450) tu = parado(enEl("AG1"));
      trafico.paso(PASO);
      const q = trafico.quienes().find((x) => x.matricula === QUIEN);
      if (!q) break;
      if (t < 450 && enLaW(q)) dentroContigo += PASO;
      if (delPunto(rueda({ x: q.x, z: q.z, rumbo: (q.rumbo * Math.PI) / 180 }, "avioneta"), "AG7") < 0.5) aparcada = true;
    }
    expect(dentroContigo, "en la W contigo en ella").toBe(0);
    expect(aparcada, "entra cuando te vas, y aparca").toBe(true);
  });

  it("y con una saliendo de la GA 2: la que sale espera en su puesto, y nunca hay dos en la W", () => {
    for (const sacarEn of [150, 200, 230]) {
      const trafico = montar(() => parado(enEl("AG1")), enEl("AG1"));
      trafico.paraElBanco(OTRA, "avioneta", enEl("AG4"));
      trafico.anuncia(OTRA, RETENIDO);
      trafico.anuncia(QUIEN, "otro.enCola", true);
      let dosEnLaW = 0;
      let quietaSueltaEnLaW = 0;
      const quieta = new Map<string, { x: number; z: number; desde: number }>();
      let aparcada = false;
      let rueda100 = false;
      for (let t = 0; t < 700; t += PASO) {
        if (Math.abs(t - sacarEn) < PASO / 2) trafico.anuncia(OTRA, "otro.rodando");
        trafico.paso(PASO);
        const q = trafico.quienes().find((x) => x.matricula === QUIEN);
        const o = trafico.quienes().find((x) => x.matricula === OTRA);
        const dq = trafico.porDentro().find((x) => x.matricula === QUIEN);
        const dor = trafico.porDentro().find((x) => x.matricula === OTRA);
        if (q && o && enLaW(q) && enLaW(o)) dosEnLaW += PASO;
        if (q && delPunto(rueda({ x: q.x, z: q.z, rumbo: (q.rumbo * Math.PI) / 180 }, "avioneta"), "AG7") < 0.5) aparcada = true;
        if (dor && dor.recorrido > 100) rueda100 = true;
        for (const [x, d] of [[q, dq], [o, dor]] as const) {
          if (!x || !d) continue;
          const antes = quieta.get(x.matricula);
          if (d.conTractor || !enLaW(x)) quieta.delete(x.matricula);
          else if (!antes || Math.hypot(x.x - antes.x, x.z - antes.z) > 0.05) quieta.set(x.matricula, { x: x.x, z: x.z, desde: t });
          else quietaSueltaEnLaW = Math.max(quietaSueltaEnLaW, t - antes.desde);
        }
      }
      const caso = `sacada a los ${sacarEn} s`;
      expect(dosEnLaW, caso).toBe(0);
      expect(aparcada, caso).toBe(true);
      expect(rueda100, caso).toBe(true);
      // Suelta en la W, quieta solo su rato de poner en marcha (`PONE_EN_MARCHA`), con margen.
      expect(quietaSueltaEnLaW, caso).toBeLessThan(15);
    }
  });
});

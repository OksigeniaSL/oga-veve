/**
 * **El tráfico sale de la GA 2 de Los Rodeos remolcado hasta el eje de la W** (ADR 0025, enmienda H157), como quien juega
 * desde la H153: «by towing to the centre line of TWY W» (AD 2-GCXO, casilla 20.1.2 J). La avioneta y el bimotor esperan
 * en su puesto con el tractor de cuna delante, el tractor los lleva hacia delante hasta la W, y de ahí
 * ruedan por sus medios. «Rodando a la cabecera» lo dicen al echar a andar, no al engancharlos. Para llegar, la GA 2 no
 * se da. Ver `remolcadaHastaSuCalle` en `suelo-del-trafico.ts` y `remolcandoHastaSuCalle` en `trafico.ts`.
 */
import { describe, expect, it } from "vitest";
import { EMPIEZA_A_RODAR, RETENIDO } from "../flight/radio";
import { enElPavimentoDe, type Aerodrome, type Punto } from "./aerodrome";
import { tractorPara, vector } from "./remolque";
import { pavimentoDibujado } from "./rodaje";
import { MORRO_DEL_TRAFICO, ruedaDeMorroEn } from "./rueda-de-morro";
import { AL_BORDE_DEL_PAVIMENTO } from "./ruedas-en-el-empuje";
import { conSuAerodromo, SCENARIOS } from "./scenarios";
import { sueloDelTrafico, type EnElPlano } from "./suelo-del-trafico";
import { crearTrafico, pistaQuePideConSuMargen, PONE_EN_MARCHA, remolcadaDelTrafico, TIPOS } from "./trafico";

const GA_2 = ["AG4", "AG5", "AG6", "AG7"];
const GRADO = Math.PI / 180;
const entre = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

describe("Los Rodeos, el tráfico saliendo de la GA 2 (H157)", async () => {
  const esc = await conSuAerodromo(SCENARIOS.find((e) => e.id === "tenerife-norte")!);
  const aero = esc.aerodrome as Aerodrome;
  const cota = aero.elevationM ?? 0;
  const ancho = aero.runways[0]?.widthM ?? 45;
  const puesto = (ref: string) => aero.parkingPositions!.find((p) => p.ref === ref)!;
  const enElMundo = (ref: string): EnElPlano => ({ x: puesto(ref).xy[0], z: -puesto(ref).xy[1] });
  const refDe = (q: EnElPlano) => aero.parkingPositions!.find((p) => Math.hypot(p.xy[0] - q.x, p.xy[1] + q.z) < 1)?.ref;
  const cabeceras = [esc.runway.heading, (esc.runway.heading + 180) % 360];
  const dibujado = pavimentoDibujado(aero);
  const pisa = (p: EnElPlano): boolean => {
    if (dibujado([p.x, -p.z])) return true;
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      if (dibujado([p.x + Math.cos(a) * AL_BORDE_DEL_PAVIMENTO, -p.z + Math.sin(a) * AL_BORDE_DEL_PAVIMENTO])) return true;
    }
    return false;
  };
  const pavimento = enElPavimentoDe(aero);
  /** El eje de la W de verdad, sin las rayas solo pintadas. */
  const w = aero.taxiways.filter((t) => t.ref === "W" && !t.soloPintada);
  const aLaW = (p: EnElPlano): number => {
    let d = Infinity;
    for (const t of w)
      for (let i = 1; i < t.path.length; i++) {
        const [a, b] = [t.path[i - 1]!, t.path[i]!];
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const l2 = dx * dx + dy * dy;
        const k = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (-p.z - a[1]) * dy) / l2)) : 0;
        d = Math.min(d, Math.hypot(a[0] + dx * k - p.x, a[1] + dy * k + p.z));
      }
    return d;
  };

  it("la avioneta y el bimotor, sentados en cada puesto de la GA 2: el remolque hacia delante hasta la W, sin pisar fuera, y de ahí por sus medios", () => {
    for (const heading of cabeceras) {
      const suelo = sueloDelTrafico(aero, { ...esc.runway, heading }, ancho)!;
      for (const t of [TIPOS.avioneta, TIPOS.bimotor]) {
        const morro = MORRO_DEL_TRAFICO[t.id];
        const remolcada = remolcadaDelTrafico(t)!;
        for (const ref of GA_2) {
          const caso = `${t.id} ${ref} por el ${heading.toFixed(0)}`;
          const deOtros = { semiala: t.envergadura / 2, ocupados: [], soloEn: enElMundo(ref) };
          const sale = suelo.salida(undefined, undefined, pistaQuePideConSuMargen(t), undefined, deOtros, morro, t.envergadura, remolcada)!;
          expect(sale?.empuje, caso).toBeTruthy();
          const { trayectoria, hasta } = sale.empuje!;
          const poses = trayectoria.poses;
          expect(trayectoria.haciaDelante, caso).toBe(true);
          // La rueda de morro en el punto del puesto, mirando como aparca, y el camino empieza en su centro.
          const p0 = poses[0]!;
          expect(refDe(ruedaDeMorroEn(p0, p0.rumbo, morro)), caso).toBe(ref);
          expect(entre(p0.rumbo / GRADO, puesto(ref).aip!.aparcadoAl!), caso).toBeLessThan(0.5);
          expect(Math.hypot(sale.camino[0]!.x - p0.x, sale.camino[0]!.z - p0.z), caso).toBeLessThan(0.01);
          // Siempre hacia delante, y con las tres ruedas sobre el pavimento dibujado desde que se mueve.
          for (let i = 1; i < poses.length; i++) {
            const [a, b] = [poses[i - 1]!, poses[i]!];
            const d = Math.hypot(b.x - a.x, b.z - a.z);
            if (d > 1e-6) expect(((b.x - a.x) * Math.sin(a.rumbo) - (b.z - a.z) * Math.cos(a.rumbo)) / d, caso).toBeGreaterThan(0.95);
            const n = vector(b.rumbo);
            const lado = { x: -n.z, z: n.x };
            const atras = morro.rueda - remolcada.batalla;
            const v = remolcada.mediaVia;
            const ruedas = [
              { x: b.x + n.x * morro.rueda, z: b.z + n.z * morro.rueda },
              { x: b.x + n.x * atras + lado.x * v, z: b.z + n.z * atras + lado.z * v },
              { x: b.x + n.x * atras - lado.x * v, z: b.z + n.z * atras - lado.z * v },
            ];
            for (const r of ruedas) expect(pisa(r), `${caso}, a ${i}`).toBe(true);
          }
          // Acaba sobre el eje de la W, y el camino pasa por ahí a los metros del remolque.
          const fin = poses.at(-1)!;
          expect(aLaW(fin), caso).toBeLessThan(0.5);
          let metros = 0;
          let i = 0;
          while (i < sale.camino.length - 1 && metros < hasta - 1e-6) {
            metros += Math.hypot(sale.camino[i + 1]!.x - sale.camino[i]!.x, sale.camino[i + 1]!.z - sale.camino[i]!.z);
            i++;
          }
          expect(Math.hypot(sale.camino[i]!.x - fin.x, sale.camino[i]!.z - fin.z), caso).toBeLessThan(0.01);
          // Suelto, sigue hacia donde mira, por el pavimento, y la doble raya queda más allá.
          const sigue = sale.camino.slice(i).find((q) => Math.hypot(q.x - fin.x, q.z - fin.z) > 2)!;
          const adelante = vector(fin.rumbo);
          expect(((sigue.x - fin.x) * adelante.x + (sigue.z - fin.z) * adelante.z) / Math.hypot(sigue.x - fin.x, sigue.z - fin.z), caso).toBeGreaterThan(0.7);
          expect(sale.espera, caso).toBeGreaterThan(hasta);
          let fuera = 0;
          for (let k = i + 1; k < sale.camino.length && k < i + 40; k++) {
            const [a, b] = [sale.camino[k - 1]!, sale.camino[k]!];
            const d = Math.hypot(b.x - a.x, b.z - a.z);
            for (let s = 0; s < d; s += 0.5) if (!pavimento([a.x + ((b.x - a.x) * s) / d, -(a.z + ((b.z - a.z) * s) / d)] as Punto)) fuera += 0.5;
          }
          expect(fuera, caso).toBe(0);
        }
      }
    }
  });

  /*
   * **Con la rueda de morro como mucho a 30°** (H160), como quien juega: el límite con vehículo del 172R. El remolque
   * usaba la cuenta de la vuelta a la raya, con la rueda hasta 70°. Se mide en el tren principal: lo que gira el rumbo
   * por metro que anda, por la batalla, es la tangente del ángulo de la rueda de morro.
   */
  it("la avioneta y el bimotor, de cada puesto de la GA 2 a la W con la rueda de morro como mucho a 30°", () => {
    for (const heading of cabeceras) {
      const suelo = sueloDelTrafico(aero, { ...esc.runway, heading }, ancho)!;
      for (const t of [TIPOS.avioneta, TIPOS.bimotor]) {
        const morro = MORRO_DEL_TRAFICO[t.id];
        const remolcada = remolcadaDelTrafico(t)!;
        const atras = morro.rueda - remolcada.batalla;
        for (const ref of GA_2) {
          const caso = `${t.id} ${ref} por el ${heading.toFixed(0)}`;
          const deOtros = { semiala: t.envergadura / 2, ocupados: [], soloEn: enElMundo(ref) };
          const sale = suelo.salida(undefined, undefined, pistaQuePideConSuMargen(t), undefined, deOtros, morro, t.envergadura, remolcada)!;
          const poses = sale.empuje!.trayectoria.poses;
          let mas = 0;
          for (let i = 1; i < poses.length; i++) {
            const [a, b] = [poses[i - 1]!, poses[i]!];
            const [va, vb] = [vector(a.rumbo), vector(b.rumbo)];
            const anda = Math.hypot(b.x + vb.x * atras - a.x - va.x * atras, b.z + vb.z * atras - a.z - va.z * atras);
            if (anda > 1e-6) mas = Math.max(mas, Math.atan((entre(a.rumbo / GRADO, b.rumbo / GRADO) * GRADO * remolcada.batalla) / anda));
          }
          expect(mas / GRADO, caso).toBeLessThan(30.3);
        }
      }
    }
  });

  it("de día la GA 2 entra en la lista para salir de quien se deja remolcar, y nunca en la de llegar; de noche, cerrada", () => {
    const salidas: string[] = [];
    for (const heading of cabeceras)
      for (const sol of [null, -10]) {
        const suelo = sueloDelTrafico(aero, { ...esc.runway, heading }, ancho, 6, () => sol)!;
        for (const t of Object.values(TIPOS)) {
          const caso = `${t.id} por el ${heading.toFixed(0)}, sol ${sol}`;
          const morro = MORRO_DEL_TRAFICO[t.id];
          // Con la GA 1 cogida, para que la GA 2 se vea si está en la lista.
          const ocupados = ["AG1", "AG2", "AG3"].map((r) => ({ ...enElMundo(r), semiala: t.envergadura / 2 }));
          for (const deOtros of [undefined, { semiala: t.envergadura / 2, ocupados }]) {
            const sale = suelo.salida(undefined, undefined, pistaQuePideConSuMargen(t), undefined, deOtros, morro, t.envergadura, remolcadaDelTrafico(t));
            const de = sale && refDe(sale.empuje ? ruedaDeMorroEn(sale.camino[0]!, sale.empuje.trayectoria.poses[0]!.rumbo, morro) : sale.camino[0]!);
            if (de && GA_2.includes(de)) {
              salidas.push(caso);
              expect(t.envergadura, caso).toBeLessThanOrEqual(12);
              expect(sol, caso).toBeNull();
              expect(sale!.empuje?.trayectoria.haciaDelante, caso).toBe(true);
            }
          }
          for (let d = t.toca + t.frena; d < 3000; d += 300) {
            const llega = suelo.llegada(d, undefined, undefined, undefined, undefined, morro, t.envergadura);
            const fin = llega?.camino.at(-1);
            const a = fin && aero.parkingPositions!.find((p) => Math.hypot(p.xy[0] - fin.x, p.xy[1] + fin.z) < 6)?.ref;
            expect(GA_2, `${caso}, llegando a ${d} m`).not.toContain(a);
          }
        }
      }
    // De día, con la GA 1 cogida, la avioneta y el bimotor salen de la GA 2 por las dos cabeceras.
    expect(salidas.length).toBeGreaterThanOrEqual(4);
  });

  it("el de línea no se deja remolcar: solo la avioneta y el bimotor, con el tractor de cuna", () => {
    expect(remolcadaDelTrafico(TIPOS.reactor)).toBeUndefined();
    expect(remolcadaDelTrafico(TIPOS.turbohelice)).toBeUndefined();
    // El tractor que da su batalla es el eléctrico de cuna de la vuelta a la raya, de tres metros por uno y medio.
    for (const t of [TIPOS.avioneta, TIPOS.bimotor]) expect(tractorPara(remolcadaDelTrafico(t)!.batalla), t.id).toEqual({ largo: 3, ancho: 1.5, alto: 1.3 });
  });

  it("en el juego: aparece en su puesto con el tractor, que la lleva hacia delante hasta la W, y «rodando» lo dice suelta y arrancada", () => {
    const suelo = sueloDelTrafico(aero, { ...esc.runway, heading: cabeceras[1]! }, ancho)!;
    for (const ref of ["AG4", "AG7"]) {
      const trafico = crearTrafico({ ...esc.runway, heading: cabeceras[1]! }, cota, "ala-alta", "izquierda", 1, undefined, {
        tipos: [TIPOS.avioneta],
        tierra: () => ({ suelo, alto: () => cota }),
      });
      const QUIEN = "EC-JZA";
      expect(trafico.paraElBanco(QUIEN, "avioneta", enElMundo(ref))).toBe(true);
      const donde = () => trafico.quienes().find((q) => q.matricula === QUIEN);
      const tractor = () => trafico.grupo.children.find((o) => o.name === "remolque");
      // Cuando le toca «rodando», todavía no: aparece en su puesto, enganchado, y la llamada espera.
      expect(donde(), ref).toBeUndefined();
      expect(trafico.todaviaNo(QUIEN, EMPIEZA_A_RODAR), ref).toBe(true);
      const inicio = donde()!;
      expect(inicio, ref).toBeTruthy();
      const morro = MORRO_DEL_TRAFICO.avioneta;
      expect(refDe(ruedaDeMorroEn(inicio, inicio.rumbo * GRADO, morro)), ref).toBe(ref);
      expect(entre(inicio.rumbo, puesto(ref).aip!.aparcadoAl!), ref).toBeLessThan(0.5);
      // Con el tractor ya enganchado, delante de la rueda de morro.
      const n0 = vector(inicio.rumbo * GRADO);
      const tr0 = tractor()!;
      expect(tr0, ref).toBeTruthy();
      expect((tr0.children[0]!.position.x - inicio.x) * n0.x + (tr0.children[0]!.position.z - inicio.z) * n0.z, ref).toBeGreaterThan(morro.rueda);
      let haciaDelante = 0;
      let deCulo = 0;
      let conTractor = 0;
      let callada = 0;
      let suelta: { x: number; z: number; rumbo: number } | null = null;
      let antes = inicio;
      // Y suelta, el rato de poner en marcha (H158): sin tractor, todavía callada y quieta donde la dejó.
      let sinTractor = 0;
      let dondeLaDeja: { x: number; z: number } | null = null;
      let seMueve = 0;
      for (let t = 0; t < 200; t += 0.1) {
        trafico.paso(0.1);
        const q = donde()!;
        const espera = trafico.todaviaNo(QUIEN, EMPIEZA_A_RODAR);
        if (tractor()) {
          conTractor += 0.1;
          if (espera) callada += 0.1;
          const m = vector((antes.rumbo * Math.PI) / 180);
          const avance = (q.x - antes.x) * m.x + (q.z - antes.z) * m.z;
          if (avance > 1e-4) haciaDelante += avance;
          else if (avance < -1e-3) deCulo -= avance;
        } else if (conTractor > 0 && !espera) {
          suelta = { x: q.x, z: q.z, rumbo: q.rumbo };
          break;
        } else if (conTractor > 0) {
          sinTractor += 0.1;
          dondeLaDeja ??= { x: q.x, z: q.z };
          seMueve = Math.max(seMueve, Math.hypot(q.x - dondeLaDeja.x, q.z - dondeLaDeja.z));
        }
        antes = q;
      }
      expect(sinTractor, `${ref}: el rato de poner en marcha, suelta`).toBeGreaterThan(PONE_EN_MARCHA - 0.3);
      expect(sinTractor, ref).toBeLessThan(PONE_EN_MARCHA + 0.3);
      expect(seMueve, `${ref}: quieta mientras arranca`).toBeLessThan(0.05);
      expect(conTractor, ref).toBeGreaterThan(20);
      expect(callada, `${ref}: callada mientras la remolcan`).toBeCloseTo(conTractor, 0);
      // Al menos lo que hay de su centro en el puesto al eje de la W: desde la H160 suelta en el punto más cercano que cabe.
      expect(haciaDelante, ref).toBeGreaterThan(aLaW(inicio) - 0.5);
      expect(deCulo, ref).toBeLessThan(0.5);
      expect(suelta, ref).toBeTruthy();
      expect(aLaW(suelta!), ref).toBeLessThan(0.5);
      // Y la llamada la saca a rodar por sus medios, desde donde la dejó el tractor.
      trafico.anuncia(QUIEN, EMPIEZA_A_RODAR);
      let rodado = 0;
      antes = donde()!;
      expect(Math.hypot(antes.x - suelta!.x, antes.z - suelta!.z), ref).toBeLessThan(0.5);
      for (let t = 0; t < 20; t += 0.1) {
        trafico.paso(0.1);
        const q = donde()!;
        const m = vector((antes.rumbo * Math.PI) / 180);
        rodado += (q.x - antes.x) * m.x + (q.z - antes.z) * m.z;
        antes = q;
      }
      expect(tractor(), ref).toBeUndefined();
      expect(rodado, ref).toBeGreaterThan(10);
      trafico.dispose();
    }
  });

  /*
   * **Retenida por la torre ya fuera de su puesto, espera donde está** (H160). El banco del navegador de la tanda 62, del
   * AG4 a tiempo real: la torre la retenía —«hold position», con uno que venía a aterrizar— mientras el tractor la llevaba
   * o ya suelta en la W, y esa marca es la de quien espera en su puesto, con el tope en él. Al soltarla, o al decir su
   * llamada, volvía de golpe a su puesto sin tractor, y la respuesta de la torre le enganchaba otro allí. Se hace aquí lo
   * que hace el banco (sentarla con `RETENIDO` y sacarla con «rodando») y lo que hace el turno (`RETENIDO` cuando la llamada
   * se dice «en su puesto»), en los dos momentos.
   */
  it("retenida mientras el tractor la lleva, o ya suelta en la W: espera en la W, no vuelve a su puesto ni se le engancha otro tractor", () => {
    const suelo = sueloDelTrafico(aero, { ...esc.runway, heading: cabeceras[0]! }, ancho)!;
    for (const ref of ["AG4", "AG7"])
      for (const cuando of ["remolcándola", "suelta"] as const) {
        const caso = `${ref}, retenida ${cuando}`;
        const trafico = crearTrafico({ ...esc.runway, heading: cabeceras[0]! }, cota, "ala-alta", "izquierda", 1, undefined, {
          tipos: [TIPOS.avioneta],
          tierra: () => ({ suelo, alto: () => cota }),
        });
        const QUIEN = "EC-JZB";
        expect(trafico.paraElBanco(QUIEN, "avioneta", enElMundo(ref))).toBe(true);
        trafico.anuncia(QUIEN, RETENIDO);
        trafico.anuncia(QUIEN, "otro.rodando");
        const donde = () => trafico.quienes().find((q) => q.matricula === QUIEN)!;
        const tractor = () => trafico.grupo.children.find((o) => o.name === "remolque");
        const enSuPuesto = () => {
          const q = donde();
          return Math.hypot(ruedaDeMorroEn(q, q.rumbo * GRADO, MORRO_DEL_TRAFICO.avioneta).x - enElMundo(ref).x, ruedaDeMorroEn(q, q.rumbo * GRADO, MORRO_DEL_TRAFICO.avioneta).z - enElMundo(ref).z);
        };
        let retenida = false;
        let conTractor = 0;
        let suelta: { x: number; z: number } | null = null;
        let tractoresDespues = 0;
        let lejos = Infinity;
        // A fotogramas de sesenta por segundo, como en el juego: la torre contesta en el fotograma en que llama.
        const dt = 1 / 60;
        for (let t = 0; t < 240; t += dt) {
          trafico.paso(dt);
          const q = donde();
          expect(q, caso).toBeTruthy();
          if (tractor()) {
            conTractor += dt;
            if (suelta) tractoresDespues++;
            // Ya fuera de su puesto, con el tractor tirando: la torre la retiene.
            if (cuando === "remolcándola" && !retenida && enSuPuesto() > 5) {
              trafico.anuncia(QUIEN, RETENIDO);
              retenida = true;
            }
          } else if (conTractor > 0) {
            suelta ??= { x: q.x, z: q.z };
            lejos = Math.min(lejos, enSuPuesto());
            // Arrancada, llama para rodar «en su puesto» y la torre le contesta que espere: dos veces `RETENIDO`.
            if (cuando === "suelta" && !retenida && !trafico.todaviaNo(QUIEN, EMPIEZA_A_RODAR)) {
              trafico.anuncia(QUIEN, RETENIDO);
              retenida = true;
            } else if (retenida && t > 200) trafico.anuncia(QUIEN, RETENIDO);
          }
        }
        expect(retenida, caso).toBe(true);
        expect(suelta, `${caso}: el tractor la suelta`).toBeTruthy();
        expect(aLaW(suelta!), `${caso}: la suelta en la W`).toBeLessThan(0.5);
        // La rueda de morro, de su puesto, al menos lo que hay del puesto al eje de la W.
        expect(lejos, `${caso}: no vuelve a su puesto`).toBeGreaterThan(aLaW(enElMundo(ref)) - 1);
        expect(tractoresDespues, `${caso}: ni le enganchan otro tractor`).toBe(0);
        const q = donde();
        expect(Math.hypot(q.x - suelta!.x, q.z - suelta!.z), `${caso}: espera donde la soltaron`).toBeLessThan(0.5);
        // Y cuando la sueltan, «rodando», rueda desde ahí.
        trafico.anuncia(QUIEN, EMPIEZA_A_RODAR);
        for (let t = 0; t < 20; t += 0.1) trafico.paso(0.1);
        const r = donde();
        expect(Math.hypot(r.x - suelta!.x, r.z - suelta!.z), `${caso}: rueda`).toBeGreaterThan(10);
        expect(tractor(), caso).toBeUndefined();
        trafico.dispose();
      }
  });
});

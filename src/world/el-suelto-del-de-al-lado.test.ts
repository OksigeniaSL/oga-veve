/**
 * **El tráfico que llega a un puesto de pareja espera también al reactor ya suelto del de al lado** (H156, ADR 0025).
 *
 * En Tenerife Sur no se maniobra a la vez en el J1 y el G2, ni en el G10 y el H37 («Simultaneous arrival/departure
 * manoeuvres from adjacent stands (…) are incompatible», AD 2-GCTS, casilla 20.3.2.1). Quien juega espera en la
 * calle al empuje del de al lado y, ya suelto, a que se aleje ciento cincuenta metros (H148). El tráfico que llega
 * esperaba solo al empuje (H98): en cuanto el tractor soltaba, entraba con el reactor todavía delante de su puesto.
 *
 * Aquí, con la palanca del banco (H152): un reactor sentado en un puesto y sacado a varias horas, y otro que llega
 * al de al lado. Lo que le queda de camino al que llega se mide por su propia traza, hasta donde acaba parado.
 */
import { describe, expect, it } from "vitest";
import type { Aerodrome } from "./aerodrome";
import { TIEMPO_DE_CASA } from "./meteo";
import { ENTRANDO_EN_SU_PUESTO, ESPERA_AL_DE_AL_LADO } from "./puestos-del-aip";
import { conSuAerodromo, conViento, SCENARIOS } from "./scenarios";
import { sueloDelTrafico } from "./suelo-del-trafico";
import { crearTrafico, TIPOS } from "./trafico";
import { RETENIDO } from "../flight/radio";

const PASO = 0.25;
const SALE = "EC-AAS";
const LLEGA = "EC-BBL";

interface Vuelta {
  /** Si acaba parado en su puesto, con la rueda de morro en él. */
  readonly enSuPuesto: boolean;
  /** Cuándo llega, s. */
  readonly llega: number | null;
  /** Lo que estuvo parado en la calle antes de los metros de entrar, s. */
  readonly parado: number;
  /** Lo más cerca del otro mientras entra, en los metros de entrar, con el otro empujado o suelto saliendo, m. */
  readonly conElOtroSaliendo: number;
  /** Si el otro llegó a empujar, y cuándo le soltó el tractor. */
  readonly suelto: number | null;
  readonly retirados: readonly string[];
}

const campo = async (viento: number) => {
  const sur = SCENARIOS.find((e) => e.id === "tenerife-sur")!;
  const esc = await conSuAerodromo(conViento(sur, { ...TIEMPO_DE_CASA, vientoDe: viento, vientoKt: 12 }));
  const aero = esc.aerodrome as Aerodrome;
  const cota = aero.elevationM ?? 0;
  const suelo = sueloDelTrafico(aero, esc.runway, aero.runways[0]?.widthM ?? 45)!;
  const puesto = (ref: string) => {
    const p = aero.parkingPositions!.find((q) => q.ref === ref)!;
    return { x: p.xy[0], z: -p.xy[1] };
  };
  /** Uno llega a `llega`; si hay `sale`, otro sentado en él al que se saca a los `saca` s. */
  const vuelta = (llega: string, sale: string | null, saca: number): Vuelta => {
    const t = crearTrafico(esc.runway, cota, "ala-alta", "izquierda", 1, undefined, {
      tipos: [TIPOS.reactor],
      quienJuega: () => null,
      tierra: () => ({ suelo, alto: () => cota }),
    });
    if (sale) {
      t.paraElBanco(SALE, "reactor", puesto(sale));
      t.anuncia(SALE, RETENIDO);
    }
    t.paraElBanco(LLEGA, "reactor", puesto(llega));
    t.anuncia(LLEGA, "otro.final", true);
    const traza: { s: number; x: number; z: number; otro: "empuja" | "saliendo" | null; d: number }[] = [];
    const retirados: string[] = [];
    let sacado = false;
    let despega = false;
    let suelto: number | null = null;
    let antes: string | null = null;
    for (let s = 0; s < 1300; s += PASO) {
      if (sale && !sacado && s >= saca) {
        sacado = true;
        t.anuncia(SALE, "otro.rodando");
      }
      if (sacado && !despega && t.dibujado(SALE) && !t.todaviaNo(SALE, "torre.clearedTakeoff")) {
        despega = true;
        t.anuncia(SALE, "torre.clearedTakeoff");
      }
      t.paso(PASO);
      const dentro = t.porDentro();
      const b = dentro.find((q) => q.matricula === LLEGA);
      const a = dentro.find((q) => q.matricula === SALE);
      if (sale && !a && sacado && !despega) retirados.push(`el que sale, a los ${s} s`);
      const tramo = t.tramosQueTienen().find((x) => x.matricula === SALE);
      const otro = tramo?.empuja ? "empuja" : tramo?.saliendo ? "saliendo" : null;
      if (antes === "empuja" && otro !== "empuja") suelto = s;
      antes = otro;
      const pos = t.quienes();
      const pb = pos.find((q) => q.matricula === LLEGA);
      const pa = pos.find((q) => q.matricula === SALE);
      if (b?.camino === "llegada" && pb)
        traza.push({ s, x: pb.x, z: pb.z, otro, d: pa ? Math.hypot(pb.x - pa.x, pb.z - pa.z) : Infinity });
      if (!b && s > 60 && (!sale || !a || despega)) break;
    }
    t.dispose();
    // Lo que le queda de camino, por su propia traza, hasta donde acaba parado.
    const queda = traza.map(() => 0);
    for (let k = traza.length - 2; k >= 0; k--)
      queda[k] = queda[k + 1]! + Math.hypot(traza[k]!.x - traza[k + 1]!.x, traza[k]!.z - traza[k + 1]!.z);
    const fin = traza[traza.length - 1];
    const p = puesto(llega);
    // El centro, por detrás de la rueda de morro, que es la que está en el punto del puesto.
    const enSuPuesto = !!fin && Math.hypot(fin.x - p.x, fin.z - p.z) < 16;
    const entra = traza.findIndex((_, k) => queda[k]! < ENTRANDO_EN_SU_PUESTO - 1);
    let parado = 0;
    for (let k = entra - 1; k > 0; k--) {
      if (Math.hypot(traza[k]!.x - traza[k - 1]!.x, traza[k]!.z - traza[k - 1]!.z) > 0.01) break;
      parado += PASO;
    }
    // Mientras entra: ya parado en su puesto, que empujen al de al lado es lo que toca.
    let conElOtroSaliendo = Infinity;
    for (let k = Math.max(0, entra); k < traza.length && queda[k]! > 0.5; k++)
      if (traza[k]!.otro) conElOtroSaliendo = Math.min(conElOtroSaliendo, traza[k]!.d);
    return {
      enSuPuesto,
      llega: traza.find((_, k) => queda[k]! < 0.5)?.s ?? null,
      parado,
      conElOtroSaliendo,
      suelto,
      retirados,
    };
  };
  return { vuelta };
};

describe("el tráfico que llega a un puesto de pareja espera también al reactor ya suelto del de al lado (H156)", async () => {
  const por07 = await campo(69);

  for (const [llega, sale, desde] of [
    ["J1", "G2", 170],
    ["G10", "H37", 243.5],
  ] as const)
    it(`por la 07, al ${llega} con el del ${sale}: espera en la calle al empuje y al suelto, y entra cuando se ha alejado`, () => {
      const solo = por07.vuelta(llega, null, 0);
      expect(solo.enSuPuesto).toBe(true);
      let esperaronAlSuelto = 0;
      // Con el empuje empezando ya con él rodando hacia su puesto, y acabando con él parado esperándolo.
      for (let saca = desde; saca <= desde + 70; saca += 10) {
        const v = por07.vuelta(llega, sale, saca);
        const dice = JSON.stringify({ saca, ...v });
        // Que le empujaron y le soltaron: si no, no es el caso.
        expect(v.suelto, dice).not.toBeNull();
        // No entra en los metros de entrar con el otro empujado ni con él suelto delante de su puesto.
        expect(v.conElOtroSaliendo, dice).toBe(Infinity);
        // Y llega, y nadie se retira.
        expect(v.enSuPuesto, dice).toBe(true);
        expect(v.retirados, dice).toEqual([]);
        // Esperar al suelto es esperar de más: lo que tarda en alejarse, no la red.
        expect(v.llega! - solo.llega!, dice).toBeLessThan(ESPERA_AL_DE_AL_LADO);
        if (v.parado > 0 && v.llega! > v.suelto! + 5) esperaronAlSuelto++;
      }
      expect(esperaronAlSuelto).toBeGreaterThan(3);
    });

  /*
   * Por la 25 el del G2 sale hacia el este por la calle por la que llega el otro al J1, y el del H37 por la que llega el
   * otro al G10. Esperando en la calle, al soltarle el tractor uno de los dos estaba en el camino del otro: el que llegaba
   * entraba con el suelto delante, a 42 m. Ahora no se empuja con él viniendo por esa calle: entra él, y luego se empuja.
   */
  const por25 = await campo(249);
  for (const [llega, sale, desde] of [
    ["J1", "G2", 170],
    ["G10", "H37", 239],
  ] as const)
    it(`por la 25, al ${llega} con el del ${sale}, que sale por la calle por la que llega: entra él primero, y luego se empuja`, () => {
      const solo = por25.vuelta(llega, null, 0);
      expect(solo.enSuPuesto).toBe(true);
      for (let saca = desde; saca <= desde + 70; saca += 10) {
        const v = por25.vuelta(llega, sale, saca);
        const dice = JSON.stringify({ saca, ...v });
        expect(v.conElOtroSaliendo, dice).toBe(Infinity);
        expect(v.enSuPuesto, dice).toBe(true);
        expect(v.retirados, dice).toEqual([]);
        // Ni se queda mirando al otro: llega como si no hubiera nadie, y al otro le sueltan después.
        expect(v.llega! - solo.llega!, dice).toBeLessThan(5);
        expect(v.suelto, dice).not.toBeNull();
        expect(v.suelto!, dice).toBeGreaterThan(v.llega!);
      }
    });
});

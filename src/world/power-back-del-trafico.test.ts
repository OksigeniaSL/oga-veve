/**
 * **El power-back del tráfico en Los Rodeos y quien lo guía** (ADR 0025, enmienda H166): el turbohélice del tráfico, la
 * clase del ATR 72, sale de los «R» con la observación (1) de la PDC 1.3 marcha atrás con sus hélices, sin tractor, por
 * su raya hasta el eje de la calle (AD 2-GCXO, casilla 20.1.2 D), pidiéndolo por la radio y con el permiso de la torre
 * (20.1.2 B y H). Aparecía en el puesto ya dado la vuelta y salía hacia delante. Y en el power-back un señalero se queda
 * fuera, delante y a la izquierda, y lo guía con la seña de marcha atrás (OACI, Anexo 2, apéndice 1, nota 1 y seña 13).
 */
import { describe, expect, it } from "vitest";
import { CON_SALUDO, EMPIEZA_A_RODAR, PIDE_EL_POWER_BACK, PIDE_EL_POWER_BACK_CON_SALUDO } from "../flight/radio";
import MANIFIESTO from "../../data/voces/otro/manifiesto.json";
import { ES_PY } from "../i18n/es-PY";
import { delAipEn } from "./puestos-del-aip";
import { type PuntoXZ } from "./remolque";
import { MORRO_DEL_TRAFICO, ruedaDeMorroEn } from "./rueda-de-morro";
import { conSuAerodromo, SCENARIOS } from "./scenarios";
import { AL_LADO_DEL_POWER_BACK, Senalero } from "./senalero";
import { sueloDelTrafico, type SalidaDelPuesto } from "./suelo-del-trafico";
import { pistaQuePideConSuMargen, potenciaDelTrafico, TIPOS } from "./trafico";

const campos = await Promise.all(SCENARIOS.map((e) => conSuAerodromo(e)));
const campo = campos.find((c) => c.aerodrome?.id === "GCXO")!;
const aero = campo.aerodrome!;
const cabeceras = [campo.runway.heading, (campo.runway.heading + 180) % 360];
const turbo = TIPOS.turbohelice;

/** Lo que dista un punto del mundo del eje más cercano de una calle de verdad (no de una raya solo pintada), m. */
const alEje = (p: PuntoXZ): number => {
  let d = Infinity;
  for (const t of aero.taxiways ?? []) {
    if (!t.ref || t.soloPintada) continue;
    for (let i = 1; i < t.path.length; i++) {
      const [a, b] = [t.path[i - 1]!, t.path[i]!];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const k = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (-p.z - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      d = Math.min(d, Math.hypot(a[0] + dx * k - p.x, a[1] + dy * k + p.z));
    }
  }
  return d;
};

/**
 * El puesto del que sale: el más cercano a la rueda de morro al empezar, que es la que está en la parada. En power-back, la
 * del principio de la trayectoria; hacia delante, el camino empieza con el centro unos metros por delante de ella.
 */
const puestoDe = (sale: SalidaDelPuesto) => {
  const p0 = sale.empuje?.trayectoria.poses[0];
  const rueda: PuntoXZ = p0 ? ruedaDeMorroEn(p0, p0.rumbo, MORRO_DEL_TRAFICO.turbohelice) : sale.camino[0]!;
  let mejor: NonNullable<typeof aero.parkingPositions>[number] | null = null;
  let cerca = 15;
  for (const q of aero.parkingPositions ?? []) {
    const d = Math.hypot(q.xy[0] - rueda.x, q.xy[1] + rueda.z);
    if (d < cerca) {
      cerca = d;
      mejor = q;
    }
  }
  return mejor;
};

/** Las salidas del turbohélice, ocupando uno tras otro el puesto que coge, como el tráfico de un día lleno. */
function salidas(rumbo: number, cuantas = 16): { readonly ref: string; readonly sale: SalidaDelPuesto }[] {
  const suelo = sueloDelTrafico(aero, { ...campo.runway, heading: rumbo }, 45)!;
  const ocupados: { x: number; z: number; semiala: number }[] = [];
  const hechas: { ref: string; sale: SalidaDelPuesto }[] = [];
  for (let k = 0; k < cuantas; k++) {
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
    const p = sale && puestoDe(sale);
    if (!sale || !p?.ref) break;
    hechas.push({ ref: p.ref, sale });
    ocupados.push({ x: p.xy[0], z: -p.xy[1], semiala: turbo.envergadura / 2 });
  }
  return hechas;
}

const porCabecera = cabeceras.map((rumbo) => ({ rumbo, hechas: salidas(rumbo) }));

describe("el turbohélice del tráfico, de un «R» de Los Rodeos, sale en power-back", () => {
  it("solo el turbohélice: ni el reactor, ni el bimotor ni la avioneta", () => {
    expect(potenciaDelTrafico(turbo)).toBeDefined();
    for (const id of ["reactor", "bimotor", "avioneta"] as const) expect(potenciaDelTrafico(TIPOS[id])).toBeUndefined();
  });

  it("de todos los «R» que coge por las dos cabeceras, marcha atrás y sin aparecer dado la vuelta", () => {
    let rs = 0;
    for (const { rumbo, hechas } of porCabecera)
      for (const { ref, sale } of hechas) {
        const aip = aero.parkingPositions!.find((p) => p.ref === ref)?.aip;
        if (aip?.salida !== "R") continue;
        rs++;
        expect(sale.porPotencia, `${ref} por el ${rumbo.toFixed(0)}`).toBe(true);
        expect(sale.empuje, `${ref} por el ${rumbo.toFixed(0)}`).toBeDefined();
        expect(sale.comoAparca, `${ref} por el ${rumbo.toFixed(0)}`).toBeFalsy();
      }
    // Por la 12 coge los cuatro de delante y luego los «R»; por la 30, casi solo «R».
    expect(rs).toBeGreaterThanOrEqual(16);
  });

  // Hasta la H167 el 13 estaba lejos de su punto publicado, sin raya publicada ni power-back, y no se cogía. Ahora sí:
  // ver `los-r-de-los-rodeos.test.ts`.
  it("y del 13, por la 30, también en power-back", () => {
    const trece = porCabecera.flatMap((c) => c.hechas).filter((h) => h.ref === "13");
    expect(trece.length).toBeGreaterThan(0);
    for (const { sale } of trece) expect(sale.porPotencia).toBe(true);
  });

  it("del 15, el 16, el 20, el 21, el 29, el 31 y el 33, hasta el eje de su calle, a menos de metro y medio", () => {
    const vistos = new Set<string>();
    for (const { rumbo, hechas } of porCabecera)
      for (const { ref, sale } of hechas) {
        if (!["15", "16", "20", "21", "29", "31", "33"].includes(ref)) continue;
        vistos.add(ref);
        const fin = sale.empuje!.trayectoria.poses.at(-1)!;
        expect(alEje(fin), `${ref} por el ${rumbo.toFixed(0)}`).toBeLessThan(1.5);
        // Y no cruza la plataforma de espaldas: lo del de quien juega, de 58 a 80 m.
        expect(sale.empuje!.trayectoria.largo, `${ref} por el ${rumbo.toFixed(0)}`).toBeLessThan(90);
      }
    expect([...vistos].sort()).toEqual(["15", "16", "20", "21", "29", "31", "33"]);
  });

  it("y la ruta empieza donde acaba la marcha atrás, que son los primeros metros del camino", () => {
    for (const { hechas } of porCabecera)
      for (const { sale } of hechas) {
        if (!sale.porPotencia) continue;
        const e = sale.empuje!;
        const fin = e.trayectoria.poses.at(-1)!;
        const enElCamino = sale.camino.some((q) => Math.hypot(q.x - fin.x, q.z - fin.z) < 0.05);
        expect(enElCamino).toBe(true);
        expect(e.hasta).toBeLessThan(sale.espera);
      }
  });

  it("en la ficha, de esos puestos se sale en power-back", () => {
    for (const { hechas } of porCabecera)
      for (const { sale } of hechas) {
        if (!sale.porPotencia) continue;
        const p = puestoDe(sale)!;
        expect(delAipEn(aero, p.xy[0], -p.xy[1])?.porPotencia).toBe(true);
      }
  });
});

describe("lo pide por la radio y la torre se lo da", () => {
  it("con su frase, grabada, en lugar de la de rodar", () => {
    expect(PIDE_EL_POWER_BACK).not.toBe(EMPIEZA_A_RODAR);
    expect(PIDE_EL_POWER_BACK_CON_SALUDO).not.toBe(CON_SALUDO);
    const textos = ES_PY as Record<string, string>;
    expect(textos[PIDE_EL_POWER_BACK]).toBe("{indicativo}, solicito power-back");
    expect(textos[PIDE_EL_POWER_BACK_CON_SALUDO]).toBe("Buenos días, {indicativo}, solicito power-back");
    const manifiesto = MANIFIESTO as unknown as { piezas: Record<string, unknown>; recetas: Record<string, string[]> };
    expect(manifiesto.recetas[PIDE_EL_POWER_BACK]?.at(-1)).toBe("otro.solo.powerBack");
    expect(manifiesto.recetas[PIDE_EL_POWER_BACK_CON_SALUDO]?.[0]).toBe("otro.solo.buenosDias");
    expect(manifiesto.piezas["otro.solo.powerBack"]).toBeDefined();
  });
});

describe("el señalero guía el power-back", () => {
  it("delante del avión y a su izquierda, mirándole, con la seña de marcha atrás y el alto", () => {
    const s = new Senalero();
    // Un avión aparcado mirando al norte (−z): el señalero, por delante (más al norte) y a su izquierda (al oeste).
    s.colocar([0, 0], [0, 10], () => 0, AL_LADO_DEL_POWER_BACK);
    s.guiar(null);
    expect(s.grupo.visible).toBe(true);
    expect(s.grupo.position.z).toBeCloseTo(-AL_LADO_DEL_POWER_BACK.delante, 5);
    expect(s.grupo.position.x).toBeCloseTo(-AL_LADO_DEL_POWER_BACK.aUnLado, 5);
    expect(s.paso(0.1, { x: 0, z: 0, velocidad: 0, enElSuelo: true }, false)).toBeNull();
    s.guiar("atras");
    expect(s.paso(0.1, { x: 0, z: 0, velocidad: 1, enElSuelo: true }, false)).toBe("atras");
    s.guiar("alto");
    expect(s.paso(0.1, { x: 0, z: 0, velocidad: 0, enElSuelo: true }, false)).toBe("alto");
    expect(s.guiaUnPowerBack).toBe(true);
    // Colocado para una llegada, deja de guiar.
    s.colocar([0, 0], [0, 10], () => 0);
    expect(s.guiaUnPowerBack).toBe(false);
  });
});

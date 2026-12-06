/**
 * **La dependencia de ruta de cada vuelo del juego es la de su AIP** (H179).
 *
 * Entre islas se oía «contact Canarias control», y nadie lo diría: el TMA de
 * Canarias cubre todas las islas desde 1000 ft sobre el terreno hasta FL460, y
 * su dependencia se llama «Canarias Aproximación // Approach» (AIP España,
 * ENR 2.1-12 y 2.1-13, AIRAC AMDT 11/26). En Paraguay el control sí existe,
 * pero empieza al salir del TMA de Asunción: un círculo de 50 NM alrededor del
 * VAS hasta FL195 (AIP Paraguay, SGAS AD 2.1-17, página AD 2.1-7).
 *
 * Los límites van **copiados aquí de su AIP** y no importados, para que una
 * copia mal hecha en el código no se dé la razón a sí misma. Se vuela cada
 * ruta del juego en línea recta, de campo a campo, a cada altura entre la del
 * circuito y el techo del plan (`HASTA`), cambiando de campo montado a mitad
 * de camino como el juego.
 */
import { describe, expect, it } from "vitest";
import { dependenciaDe, type Dependencia, type DondeEscucha } from "./dependencia";
import { HASTA } from "./nivel-de-crucero";
import { frecuenciaDelRelevo, loQueDiceElRelevo, piezaDelRelevo } from "./relevo-de-frecuencia";
import { destinosDe, oaciDe, SCENARIOS, type Scenario } from "../world/scenarios";

/** ENR 2.1-13: el techo del TMA Canarias, FL460. */
const TECHO_CANARIAS = 46000;
/** SGAS AD 2.1-17: 50 NM alrededor del VAS, hasta FL195. */
const RADIO_ASUNCION = 50;
const TECHO_ASUNCION = 19500;
/** Del DVOR/DME VAS (S25°14’39’’ W057°31’19’’) al punto de referencia de Pettirossi, NM, con margen. */
const VAS_AL_CAMPO = 0.5;

const RADIO_TIERRA = 3440.065;
function millasEntre(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const r = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * r) / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 2 * RADIO_TIERRA * Math.asin(Math.sqrt(h));
}

interface Tramo {
  readonly salida: Scenario;
  readonly llegada: Scenario;
}

const por = (id: string) => SCENARIOS.find((e) => e.id === id);
const TRAMOS: Tramo[] = SCENARIOS.flatMap((salida) =>
  !salida.aerodrome || salida.pais === "inventado"
    ? []
    : destinosDe(salida).flatMap((id) => {
        const llegada = por(id);
        return llegada?.aerodrome ? [{ salida, llegada }] : [];
      }),
);

/** Las alturas a las que se mira cada punto: del circuito al techo del plan, pies sobre el mar. */
const ALTURAS = [3000, 5500, 9500, 14000, 17000, 19000, 21000, 24000, HASTA];

interface Punto {
  readonly dependencia: Dependencia;
  readonly oaci: string;
  readonly aSalida: number;
  readonly aLlegada: number;
  readonly altitud: number;
  readonly dice: string;
}

/** Cada punto del tramo, cuatro por milla, con lo que diría el relevo. */
function volar(t: Tramo, altitud: number): Punto[] {
  const a = t.salida.aerodrome!.origin;
  const b = t.llegada.aerodrome!.origin;
  const total = millasEntre(a, b);
  const pasos = Math.ceil(total * 4);
  const puntos: Punto[] = [];
  let antes: Dependencia | null = "torre";
  for (let i = 0; i <= pasos; i++) {
    const f = i / pasos;
    const p = { lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + (b.lon - a.lon) * f };
    const aSalida = millasEntre(p, a);
    const aLlegada = millasEntre(p, b);
    const montado = aSalida <= aLlegada ? t.salida : t.llegada;
    const oaci = oaciDe(montado)!;
    const cota = (montado.aerodrome!.elevationM ?? 0) / 0.3048;
    const d: DondeEscucha = {
      fase: "en-vuelo",
      enTierra: false,
      esElDeLlegada: montado === t.llegada,
      millas: montado === t.salida ? aSalida : aLlegada,
      pies: altitud - cota,
      esElDeSalida: montado === t.salida,
      oaci,
      altitud,
      millasA: (otro) => {
        const campo = [t.salida, t.llegada].find((e) => oaciDe(e) === otro);
        return campo ? millasEntre(p, campo.aerodrome!.origin) : null;
      },
    };
    const dependencia = dependenciaDe(d, antes);
    antes = dependencia;
    puntos.push({ dependencia, oaci, aSalida, aLlegada, altitud, dice: loQueDiceElRelevo(dependencia, oaci) });
  }
  return puntos;
}

const enCanarias = (t: Tramo) => /^GC/.test(oaciDe(t.salida) ?? "");
const enParaguay = (t: Tramo) => /^SG/.test(oaciDe(t.salida) ?? "");
const nombre = (t: Tramo, altitud: number) => `${t.salida.id} → ${t.llegada.id} a ${altitud} ft`;

describe("la dependencia de ruta de cada vuelo, la de su AIP (H179)", () => {
  it("hay tramos de los dos países, y en Canarias alguno con ruta lejos de los dos campos", () => {
    expect(TRAMOS.filter(enCanarias).length).toBeGreaterThan(10);
    expect(TRAMOS.filter(enParaguay).length).toBeGreaterThan(10);
    expect(
      TRAMOS.filter(enCanarias).some((t) => volar(t, 14000).some((p) => p.aSalida > 30 && p.aLlegada > 30)),
    ).toBe(true);
  });

  it("entre islas no se pasa nunca a «Canarias control»: en ruta, Canarias Approach", () => {
    for (const t of TRAMOS.filter(enCanarias))
      for (const altitud of ALTURAS) {
        expect(altitud).toBeLessThanOrEqual(TECHO_CANARIAS);
        for (const p of volar(t, altitud)) {
          expect(p.dependencia, nombre(t, altitud)).not.toBe("control");
          expect(p.dice, nombre(t, altitud)).not.toMatch(/control/i);
          if (p.aSalida > 30 && p.aLlegada > 30) {
            expect(p.dependencia, nombre(t, altitud)).toBe("tma");
            expect(p.dice).toBe("contact Canarias approach");
          }
        }
      }
  });

  it("y sin cifra: el ENR 2.1 da cuatro frecuencias a Canarias Aproximación sin decir el sector", () => {
    for (const oaci of ["GCXO", "GCTS", "GCLP", "GCRR", "GCFV", "GCLA", "GCHI", "GCGM"])
      expect(frecuenciaDelRelevo("tma", { salida: oaci, aqui: oaci }), oaci).toBeNull();
    expect(piezaDelRelevo("tma")).toBe("contactTma");
  });

  it("en Paraguay, Asunción Approach dentro de su TMA y Asunción Control al salir de él", () => {
    let vistoControl = false;
    for (const t of TRAMOS.filter(enParaguay))
      for (const altitud of ALTURAS)
        for (const p of volar(t, altitud)) {
          expect(p.dependencia, nombre(t, altitud)).not.toBe("tma");
          if (p.dependencia === "torre") continue;
          const aAsuncion =
            oaciDe(t.salida) === "SGAS" ? p.aSalida : oaciDe(t.llegada) === "SGAS" ? p.aLlegada : null;
          // El círculo es del VAS, a 0,28 NM del campo, y el juego lo centra en el campo.
          if (aAsuncion === null || Math.abs(aAsuncion - RADIO_ASUNCION) < VAS_AL_CAMPO) continue;
          const dentro = aAsuncion <= RADIO_ASUNCION && altitud <= TECHO_ASUNCION;
          if (dentro) expect(["salida", "aproximacion"], nombre(t, altitud)).toContain(p.dependencia);
          else if (p.oaci === "SGAS" || (p.aSalida > 30 && p.aLlegada > 30)) {
            expect(p.dependencia, `${nombre(t, altitud)} a ${aAsuncion.toFixed(1)} NM`).toBe("control");
            expect(p.dice).toBe("contact Asunción control");
            vistoControl = true;
          }
        }
    expect(vistoControl).toBe(true);
  });

  it("a FL250 sobre Asunción ya es el control: el TMA acaba en FL195, no a las treinta millas", () => {
    const d: DondeEscucha = {
      fase: "en-vuelo",
      enTierra: false,
      millas: 20,
      pies: 25000 - 292,
      esElDeSalida: true,
      oaci: "SGAS",
      altitud: 25000,
    };
    expect(dependenciaDe(d, "salida")).toBe("control");
    expect(dependenciaDe({ ...d, pies: 15000, altitud: 15292, millas: 45 }, "salida")).toBe("salida");
    expect(dependenciaDe({ ...d, pies: 15000, altitud: 15292, millas: 55 }, "salida")).toBe("control");
  });

  it("un campo que se pasa cerca camino de otro no da aproximación: se sigue con la de ruta", () => {
    // De Los Rodeos a La Palma, por fuera de La Gomera: a veinticinco millas de ella y a cuarenta de las dos puntas.
    const d: DondeEscucha = {
      fase: "en-vuelo",
      enTierra: false,
      millas: 25,
      pies: 16000,
      esElDeSalida: false,
      esElDeLlegada: false,
      oaci: "GCGM",
      altitud: 16000,
    };
    expect(dependenciaDe(d, "tma")).toBe("tma");
    expect(dependenciaDe({ ...d, esElDeLlegada: true }, "tma")).toBe("aproximacion");
    // Y en Paraguay, el control.
    expect(dependenciaDe({ ...d, oaci: "SGOG" }, "control")).toBe("control");
  });
});

/**
 * Sangre para Concepción (#29), el traslado con reloj: acaba en un campo del
 * juego que Asunción trae como destino, va derecho, lleva la nevera como carga
 * frágil sin imponer la mano suave, el frío sale del plan con el alternativo
 * que el juego le pone, y lo que dice cuenta la prioridad sin prometer lo que
 * el control no garantiza.
 */
import { describe, expect, it } from "vitest";
import {
  CONCEPCION_DESDE_ASUNCION,
  MISSIONS,
  SANGRE_A_CONCEPCION,
  missionsFor,
} from "./missions";
import { SCENARIOS, destinosDe, scenarioById, vecesLejosDe } from "../world/scenarios";
import { camposDeLaRuta, tramosDelPlan } from "../flight/alterno";
import { vecinosQueSeMontan } from "../world/vecinos-del-vuelo";
import { AIRCRAFT } from "../flight/aircraft";
import { destinosParaEsteAvion } from "../flight/cabe";
import { tiempoDelPlan } from "../flight/combustible";
import { objectiveTarget } from "../missions/types";
import { FrioDeLaNevera } from "../missions/nevera";
import { ES_PY } from "../i18n/es-PY";
import { EN } from "../i18n/en";

describe("Sangre para Concepción", () => {
  const m = SANGRE_A_CONCEPCION;
  const salida = scenarioById(m.scenario);
  const destino = scenarioById(m.destino!);
  const montados = vecinosQueSeMontan(salida, destinosDe(salida).map((id) => scenarioById(id)), destino.id);
  const campos = camposDeLaRuta(salida, montados);
  const concepcion = campos.find((c) => c.id === destino.id)!;

  it("está en la lista y se ofrece en Asunción", () => {
    expect(MISSIONS).toContain(m);
    expect(missionsFor("pettirossi").map((x) => x.id)).toContain("sangre-a-concepcion");
  });

  it("acaba en Concepción, un campo del juego que Asunción trae como destino y que se monta con el vuelo", () => {
    expect(SCENARIOS).toContain(destino);
    expect(destinosDe(salida)).toContain(destino.id);
    expect(montados.map((s) => s.id)).toContain(destino.id);
    const ultimo = m.objectives[m.objectives.length - 1]!;
    expect(ultimo.kind).toBe("land");
    if (ultimo.kind !== "land") return;
    expect(Math.hypot(ultimo.sitio!.x - concepcion.x, ultimo.sitio!.z - concepcion.z)).toBeLessThan(5);
  });

  it("y el círculo donde se aterriza abarca la pista entera", () => {
    const origen = { x: concepcion.x - destino.runway.x, z: concepcion.z - destino.runway.z };
    for (const umbral of Object.values(destino.aerodrome!.runways[0]!.thresholds)) {
      const xy = (umbral as unknown as { xy: readonly [number, number] | null } | null)?.xy;
      expect(xy).toBeTruthy();
      if (!xy) continue;
      const d = Math.hypot(
        origen.x + xy[0] - CONCEPCION_DESDE_ASUNCION.x,
        origen.z - xy[1] - CONCEPCION_DESDE_ASUNCION.z,
      );
      expect(d).toBeLessThan(CONCEPCION_DESDE_ASUNCION.radius);
    }
  });

  it("todos sus puntos caen dentro de su mundo", () => {
    const medio = (salida.size * vecesLejosDe(salida)) / 2;
    for (const o of m.objectives) {
      const p = objectiveTarget(o);
      if (!p) continue;
      expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeLessThan(medio - 9000);
    }
  });

  it("la urgencia es la ruta directa: despegar y aterrizar en Concepción, sin puntos por el camino", () => {
    expect(m.objectives.map((o) => o.kind)).toEqual(["takeoff", "land"]);
  });

  it("lleva la nevera como carga frágil, y la mano suave no la impone", () => {
    expect(m.carga).toBe("nevera");
    for (const o of m.objectives) if (o.kind === "land") expect(o.gentle).toBeUndefined();
  });

  it("el alternativo de Concepción es Pedro Juan Caballero, a unos 185 km, como dice la misión", () => {
    const t = tramosDelPlan(campos[0]!, concepcion, campos);
    expect(t.alterno?.id).toBe("pedro-juan");
    expect(t.alDestino / 1000).toBeCloseTo(200, -1);
    expect(t.alAlterno / 1000).toBeCloseTo(185, -1);
  });

  it("con cada avión que cabe en Concepción, el frío del plan cubre el vuelo, una frustrada y el desvío", () => {
    const t = tramosDelPlan(campos[0]!, concepcion, campos);
    const caben = AIRCRAFT.filter((a) => !a.helicoptero && destinosParaEsteAvion(a, [destino]).length > 0);
    expect(caben.length).toBeGreaterThan(0);
    for (const a of caben) {
      const frio = new FrioDeLaNevera(tiempoDelPlan(a, t));
      const vuelo = 10 * 60 + t.alDestino / a.cruiseSpeed + 15 * 60 + t.alAlterno / a.cruiseSpeed;
      expect(frio.paso(vuelo), a.id).not.toBe("sinFrio");
      expect(frio.copos, a.id).toBeGreaterThanOrEqual(1);
    }
  });

  it("tiene sus frases en los dos idiomas, y la prioridad se cuenta sin prometerla", () => {
    const claves = [
      m.nameKey,
      m.presenta?.instructora,
      m.presenta?.tripulacion,
      m.presenta?.corta,
      m.cierra?.instructora,
      m.cierra?.tripulacion,
      m.cierra?.corta,
      ...m.objectives.flatMap((o) => [o.rotulo, o.dice?.instructora, o.dice?.tripulacion, o.dice?.corta]),
    ].filter((k): k is NonNullable<typeof k> => k !== undefined);
    for (const k of claves) {
      expect(ES_PY[k], k).toBeTruthy();
      expect((EN as Record<string, string>)[k], k).toBeTruthy();
    }
    // El estado del plan de vuelo, dicho por su nombre en los dos registros.
    expect(ES_PY["mission.sangre.presenta"]).toContain("HOSP");
    expect(ES_PY["mission.sangre.tripulacion.presenta"]).toContain("HOSP");
    // HOSP no garantiza la prioridad: la voz no dice que el control nos deje pasar.
    expect(ES_PY["mission.sangre.presenta"]).not.toMatch(/deja pasar|primero/);
    for (const k of claves) expect(ES_PY[k], k).not.toMatch(/\bmand[aá]r?(le)?\b/i);
  });
});

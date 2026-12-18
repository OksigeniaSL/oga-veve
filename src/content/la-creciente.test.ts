/**
 * «La creciente» (#29): sus puntos están dentro de su mundo, acaba en un campo
 * del juego que su escenario trae como destino, y los puntos son los medidos.
 */
import { describe, expect, it } from "vitest";
import { LA_CRECIENTE, missionsFor, MISSIONS } from "./missions";
import { SCENARIOS, destinosDe, scenarioById, vecesLejosDe } from "../world/scenarios";
import { dondeCae } from "../world/entre-aerodromos";
import { objectiveTarget } from "../missions/types";
import { RIOS } from "../ui/rios";

describe("La creciente, de Asunción a Pilar", () => {
  const salida = scenarioById(LA_CRECIENTE.scenario);
  const destino = scenarioById(LA_CRECIENTE.destino!);

  it("está en la lista y se ofrece en Asunción", () => {
    expect(MISSIONS).toContain(LA_CRECIENTE);
    expect(missionsFor("pettirossi").map((m) => m.id)).toContain("la-creciente");
  });

  it("lleva la radio, que es la carga frágil", () => {
    expect(LA_CRECIENTE.carga).toBe("radio");
  });

  it("acaba en un campo del juego que su escenario trae como destino", () => {
    expect(SCENARIOS).toContain(destino);
    expect(destinosDe(salida)).toContain(destino.id);
    const ultimo = LA_CRECIENTE.objectives[LA_CRECIENTE.objectives.length - 1]!;
    expect(ultimo.kind).toBe("land");
    if (ultimo.kind !== "land") return;
    const pilar = dondeCae(salida.aerodrome!.origin, destino.aerodrome!.origin);
    expect(Math.hypot(ultimo.sitio!.x - pilar.x, ultimo.sitio!.z - pilar.z)).toBeLessThan(5);
  });

  it("y el círculo donde se aterriza abarca la pista entera", () => {
    const ultimo = LA_CRECIENTE.objectives[LA_CRECIENTE.objectives.length - 1]!;
    if (ultimo.kind !== "land" || !ultimo.sitio) throw new Error("sin sitio");
    for (const umbral of Object.values(destino.aerodrome!.runways[0]!.thresholds)) {
      const xy = (umbral as unknown as { xy: readonly [number, number] | null } | null)?.xy;
      expect(xy).toBeTruthy();
      if (!xy) continue;
      expect(Math.hypot(xy[0], xy[1])).toBeLessThan(ultimo.sitio.radius);
    }
  });

  it("todos sus puntos caen dentro de su mundo", () => {
    const medio = (salida.size * vecesLejosDe(salida)) / 2;
    for (const o of LA_CRECIENTE.objectives) {
      const p = objectiveTarget(o);
      if (!p) continue;
      expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeLessThan(medio - 9000);
    }
  });

  it("el punto del río está sobre la línea del río Paraguay que dibuja el plano", () => {
    const rio = LA_CRECIENTE.objectives.find((o) => o.kind === "reach");
    if (rio?.kind !== "reach") throw new Error("sin punto del río");
    const origen = salida.aerodrome!.origin;
    const cerca = Math.min(
      ...RIOS.py.flatMap((linea) =>
        linea.map(([lon, lat]) => {
          const p = dondeCae(origen, { lat, lon });
          return Math.hypot(p.x - rio.x, p.z - rio.z);
        }),
      ),
    );
    expect(cerca).toBeLessThan(50);
  });
});

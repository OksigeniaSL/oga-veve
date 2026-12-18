/**
 * El traslado de Concepción a Asunción (#29): acaba en un campo del juego que
 * su escenario trae como destino, sus puntos caen dentro de su mundo, el del
 * río está sobre la línea del río Paraguay del plano y no obliga a desviarse
 * del camino recto, y la suavidad no la castiga la misión.
 */
import { describe, expect, it } from "vitest";
import {
  ASUNCION_DESDE_CONCEPCION,
  MISSIONS,
  RIO_ANTES_DE_ASUNCION,
  TRASLADO_A_ASUNCION,
  missionsFor,
} from "./missions";
import { SCENARIOS, destinosDe, scenarioById, vecesLejosDe } from "../world/scenarios";
import { camposDeLaRuta } from "../flight/alterno";
import { dondeCae } from "../world/entre-aerodromos";
import { objectiveTarget } from "../missions/types";
import { RIOS } from "../ui/rios";

describe("El traslado, de Concepción a Asunción", () => {
  const salida = scenarioById(TRASLADO_A_ASUNCION.scenario);
  const destino = scenarioById(TRASLADO_A_ASUNCION.destino!);
  const campos = camposDeLaRuta(salida, [destino]);
  const asuncion = campos.find((c) => c.id === destino.id)!;

  it("está en la lista y se ofrece en Concepción", () => {
    expect(MISSIONS).toContain(TRASLADO_A_ASUNCION);
    expect(missionsFor("concepcion").map((m) => m.id)).toContain("traslado-a-asuncion");
  });

  it("acaba en Asunción, un campo del juego que Concepción trae como destino", () => {
    expect(SCENARIOS).toContain(destino);
    expect(destinosDe(salida)).toContain(destino.id);
    const ultimo = TRASLADO_A_ASUNCION.objectives[TRASLADO_A_ASUNCION.objectives.length - 1]!;
    expect(ultimo.kind).toBe("land");
    if (ultimo.kind !== "land") return;
    expect(Math.hypot(ultimo.sitio!.x - asuncion.x, ultimo.sitio!.z - asuncion.z)).toBeLessThan(5);
  });

  it("y el círculo donde se aterriza abarca la pista entera", () => {
    const origen = { x: asuncion.x - destino.runway.x, z: asuncion.z - destino.runway.z };
    for (const umbral of Object.values(destino.aerodrome!.runways[0]!.thresholds)) {
      const xy = (umbral as unknown as { xy: readonly [number, number] | null } | null)?.xy;
      expect(xy).toBeTruthy();
      if (!xy) continue;
      const d = Math.hypot(
        origen.x + xy[0] - ASUNCION_DESDE_CONCEPCION.x,
        origen.z - xy[1] - ASUNCION_DESDE_CONCEPCION.z,
      );
      expect(d).toBeLessThan(ASUNCION_DESDE_CONCEPCION.radius);
    }
  });

  it("todos sus puntos caen dentro de su mundo", () => {
    const medio = (salida.size * vecesLejosDe(salida)) / 2;
    for (const o of TRASLADO_A_ASUNCION.objectives) {
      const p = objectiveTarget(o);
      if (!p) continue;
      expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeLessThan(medio - 9000);
    }
  });

  it("el punto del río está sobre la línea del río Paraguay que dibuja el plano", () => {
    const origen = salida.aerodrome!.origin;
    const cerca = Math.min(
      ...RIOS.py.flatMap((linea) =>
        linea.map(([lon, lat]) => {
          const p = dondeCae(origen, { lat, lon });
          return Math.hypot(p.x - RIO_ANTES_DE_ASUNCION.x, p.z - RIO_ANTES_DE_ASUNCION.z);
        }),
      ),
    );
    expect(cerca).toBeLessThan(50);
  });

  it("y la urgencia es el camino recto: el río queda en la línea, sin desvío", () => {
    // Distancia del punto a la recta de Concepción a Asunción, dentro del radio del punto.
    const casa = campos[0]!;
    const dx = asuncion.x - casa.x;
    const dz = asuncion.z - casa.z;
    const fuera = Math.abs(dx * (RIO_ANTES_DE_ASUNCION.z - casa.z) - dz * (RIO_ANTES_DE_ASUNCION.x - casa.x)) / Math.hypot(dx, dz);
    const rio = TRASLADO_A_ASUNCION.objectives.find((o) => o.kind === "reach");
    if (rio?.kind !== "reach") throw new Error("sin punto del río");
    expect(fuera).toBeLessThan(rio.radius);
  });

  it("y la mano suave no la impone: aterrizar no pide una velocidad de toma", () => {
    for (const o of TRASLADO_A_ASUNCION.objectives)
      if (o.kind === "land") expect(o.gentle).toBeUndefined();
    expect(TRASLADO_A_ASUNCION.carga).toBeUndefined();
  });
});

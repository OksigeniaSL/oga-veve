/**
 * «La niebla» (#29): el destino cerrado y el alternativo son campos del juego
 * que su escenario trae, el alternativo es el mismo que el juego escribe en el
 * plan, sus puntos caen dentro de su mundo, y **desviarse cumple la misión**:
 * aterrizar en el cerrado no se pide.
 */
import { describe, expect, it } from "vitest";
import { Quaternion, Vector3 } from "three";
import {
  AYOLAS_DESDE_ASUNCION,
  ENCARNACION_DESDE_ASUNCION,
  LA_NIEBLA,
  MISSIONS,
  missionsFor,
} from "./missions";
import { SCENARIOS, destinosDe, scenarioById, vecesLejosDe } from "../world/scenarios";
import { camposDeLaRuta, elAlterno } from "../flight/alterno";
import { MINIMOS } from "../flight/parte-de-salida";
import { leerMetar } from "../world/meteo";
import { MissionRunner } from "../missions/runner";
import { camposDeLaMision, objectiveTarget } from "../missions/types";
import { cuantoDentroDelBanco } from "../world/banco-de-niebla";
import type { FlightState } from "../flight/model";
import { AIRCRAFT } from "../flight/aircraft";
import { destinosParaEsteAvion } from "../flight/cabe";
import { misionesDe } from "../ui/hangar";
import fuenteDelJuego from "../game.ts?raw";

function estado(partial: Partial<FlightState>): FlightState {
  return {
    position: new Vector3(),
    velocity: new Vector3(),
    orientation: new Quaternion(),
    rollRate: 0,
    pitchRate: 0,
    yawRate: 0,
    airspeed: 0,
    groundSpeed: 0,
    alpha: 0,
    beta: 0,
    heightAboveGround: 0,
    onRunway: true,
    verticalSpeed: 0,
    loadFactor: 1,
    heading: 0,
    onGround: true,
    stalled: false,
    stallWarning: false,
    stallWarningAlpha: Math.PI,
    crashed: false,
    secondsToImpact: Number.POSITIVE_INFINITY,
    touchdownSinkRate: 0,
    ...partial,
  };
}

const en = (x: number, z: number, mas: Partial<FlightState> = {}): FlightState =>
  estado({ position: new Vector3(x, 0, z), ...mas });

/** Despega de Asunción y llega encima de Encarnación, por encima de la manta. */
function hastaEncarnacion(r: MissionRunner): void {
  r.update(en(0, 0, { onGround: false, heightAboveGround: 100 }), { dt: 0.1 });
  r.update(
    en(ENCARNACION_DESDE_ASUNCION.x, ENCARNACION_DESDE_ASUNCION.z - 7000, {
      onGround: false,
      heightAboveGround: 900,
    }),
    { dt: 0.1 },
  );
}

describe("La niebla, de Asunción a Encarnación y a Ayolas", () => {
  const salida = scenarioById(LA_NIEBLA.scenario);
  const destino = scenarioById(LA_NIEBLA.destino!);
  const alterno = scenarioById(LA_NIEBLA.alterno!);
  const campos = camposDeLaRuta(
    salida,
    destinosDe(salida).map((id) => scenarioById(id)),
  );
  const campo = (id: string) => campos.find((c) => c.id === id)!;

  it("está en la lista y se ofrece en Asunción", () => {
    expect(MISSIONS).toContain(LA_NIEBLA);
    expect(missionsFor("pettirossi").map((m) => m.id)).toContain("la-niebla");
  });

  it("el destino y el alternativo son campos del juego que Asunción trae", () => {
    expect(SCENARIOS).toContain(destino);
    expect(SCENARIOS).toContain(alterno);
    expect(destinosDe(salida)).toContain(destino.id);
    expect(destinosDe(salida)).toContain(alterno.id);
    expect(camposDeLaMision(LA_NIEBLA)).toEqual(["encarnacion", "ayolas"]);
  });

  it("y el alternativo es el que el juego escribe en el plan para Encarnación", () => {
    expect(elAlterno(campo("encarnacion"), campos)?.id).toBe(LA_NIEBLA.alterno);
  });

  it("el punto de Encarnación es su pista, y el sitio de Ayolas abarca la suya entera", () => {
    const e = campo("encarnacion");
    expect(Math.hypot(ENCARNACION_DESDE_ASUNCION.x - e.x, ENCARNACION_DESDE_ASUNCION.z - e.z)).toBeLessThan(5);
    const a = campo("ayolas");
    expect(Math.hypot(AYOLAS_DESDE_ASUNCION.x - a.x, AYOLAS_DESDE_ASUNCION.z - a.z)).toBeLessThan(5);
    // Los umbrales van desde el origen del aeródromo, en este y norte; el mundo tiene el sur en +z.
    const origen = { x: a.x - alterno.runway.x, z: a.z - alterno.runway.z };
    for (const umbral of Object.values(alterno.aerodrome!.runways[0]!.thresholds)) {
      const xy = (umbral as unknown as { xy: readonly [number, number] | null } | null)?.xy;
      expect(xy).toBeTruthy();
      if (!xy) continue;
      const d = Math.hypot(origen.x + xy[0] - AYOLAS_DESDE_ASUNCION.x, origen.z - xy[1] - AYOLAS_DESDE_ASUNCION.z);
      expect(d).toBeLessThan(AYOLAS_DESDE_ASUNCION.radius);
    }
  });

  it("todos sus puntos caen dentro de su mundo", () => {
    const medio = (salida.size * vecesLejosDe(salida)) / 2;
    for (const o of LA_NIEBLA.objectives) {
      const p = objectiveTarget(o);
      if (!p) continue;
      expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeLessThan(medio - 9000);
    }
  });

  it("el parte la cierra para cualquier avión del juego, y es un METAR que se lee", () => {
    const parte = leerMetar(LA_NIEBLA.niebla!.metar);
    expect(parte).not.toBeNull();
    for (const minimos of Object.values(MINIMOS)) {
      expect(parte!.visibilidadM).toBeLessThan(minimos.visibilidad);
      expect(parte!.techoM!).toBeLessThan(minimos.techo);
    }
  });

  it("la manta tapa la pista, se ve antes de darse por llegado y no llega a Ayolas", () => {
    const n = LA_NIEBLA.niebla!;
    const llegar = LA_NIEBLA.objectives.find((o) => o.kind === "reach");
    if (llegar?.kind !== "reach") throw new Error("sin punto de Encarnación");
    expect(llegar.radius).toBeLessThan(n.radio);
    const banco = { ...ENCARNACION_DESDE_ASUNCION, suelo: 0, radio: n.radio, techo: n.techo };
    expect(cuantoDentroDelBanco(banco, banco.x, 10, banco.z)).toBe(1);
    expect(cuantoDentroDelBanco(banco, banco.x, n.techo + 1, banco.z)).toBe(0);
    expect(cuantoDentroDelBanco(banco, AYOLAS_DESDE_ASUNCION.x, 10, AYOLAS_DESDE_ASUNCION.z)).toBe(0);
  });

  it("aterrizar en Encarnación, la cerrada, no se pide: no cumple nada", () => {
    const r = new MissionRunner();
    r.start(LA_NIEBLA);
    hastaEncarnacion(r);
    expect(r.current?.kind).toBe("land");
    // Posado y parado en plena pista de Encarnación.
    const ahi = r.update(en(ENCARNACION_DESDE_ASUNCION.x, ENCARNACION_DESDE_ASUNCION.z), { dt: 0.1 });
    expect(ahi.completed).toBe(false);
    expect(r.finished).toBe(false);
  });

  it("desviarse a Ayolas y posarse allí la cumple, y el aterrizaje es el del alternativo", () => {
    const r = new MissionRunner();
    r.start(LA_NIEBLA);
    hastaEncarnacion(r);
    const ultimo = r.current;
    expect(ultimo?.kind === "land" && ultimo.enElAlterno).toBe(true);
    r.update(en(AYOLAS_DESDE_ASUNCION.x, AYOLAS_DESDE_ASUNCION.z - 3000, { onGround: false, heightAboveGround: 200 }), { dt: 0.1 });
    const fin = r.update(en(AYOLAS_DESDE_ASUNCION.x, AYOLAS_DESDE_ASUNCION.z + 400), { dt: 0.1 });
    expect(fin).toEqual({ completed: true, finished: true });
  });

  it("y se felicita como irse al aire: el cierre lleva el dibujo de la frustrada", () => {
    expect(LA_NIEBLA.cierra?.dibujo).toBe("frustrada");
  });

  it("solo se ofrece a un avión que cabe en Encarnación y también en Ayolas", () => {
    const cabe = (a: (typeof AIRCRAFT)[number], id: string) =>
      destinosParaEsteAvion(a, [scenarioById(id)]).length > 0;
    // Hay aviones que caben en Encarnación y no en Ayolas: con ellos se desviaría a una pista corta.
    expect(AIRCRAFT.some((a) => cabe(a, "encarnacion") && !cabe(a, "ayolas"))).toBe(true);
    for (const a of AIRCRAFT) {
      const ofrecida = misionesDe(salida, a).some((m) => m.id === LA_NIEBLA.id);
      expect(ofrecida, a.id).toBe(cabe(a, "encarnacion") && cabe(a, "ayolas"));
    }
  });

  it("el juego se desvía al empezar el aterrizaje del alternativo y le pone al destino el parte de la niebla", () => {
    // La lógica vive en `game.ts`, que no se monta sin navegador: se mira que esté enganchada.
    expect(fuenteDelJuego).toMatch(/enElAlterno\) this\.desviarAlAlternoDeLaMision\(\)/);
    expect(fuenteDelJuego).toMatch(/this\.desvioId = m\.alterno === this\.destinoId \? null : m\.alterno/);
    expect(fuenteDelJuego).toMatch(/leerMetar\(m\.niebla\.metar\)/);
    expect(fuenteDelJuego).toMatch(/this\.nieblaEnElOjo\(\)/);
  });
});

/**
 * **«Nos vamos al aire» después de tocar, en los peldaños donde el juego lleva el gas en tierra.**
 *
 * En Guyrami y en Tukã el tope de rodaje es un trinquete en la carrera de
 * aterrizaje: no deja añadir velocidad. Y con la toma larga, todavía a tiempo,
 * el juego propone irse al aire, que es justo añadirla. Con los modelos de
 * verdad de cada peldaño —el sencillo del JAZ 20 en Guyrami, el de
 * coeficientes del JAZ 90 en Tukã— y el gas a fondo, desde el 85 % de la
 * velocidad de aproximación. Ver `limitarElRodaje` en `tope-de-rodaje.ts`.
 */
import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { ArcadeFlightModel } from "./arcade";
import { CoefficientFlightModel } from "./fdm";
import { ARAI, PYKASU, type AircraftConfig } from "./aircraft";
import { neutralControls, type FlightModel } from "./model";
import { limitarElRodaje } from "./tope-de-rodaje";
import { GUYRAMI, TUKA, type Tier } from "./tiers";

function enLaCarrera(): never {
  return {
    mirandoLaPista: false,
    fase: "aterrizado",
    clave: "",
    icono: "",
    luzVerde: false,
    letra: null,
    velocidadSugerida: 8,
    rapido: false,
    restante: 300,
    saltoLaLuz: false,
    leccionHecha: false,
    fuera: false,
    cambio: false,
    velocidadMaxima: 25,
  } as never;
}

const CASOS: readonly [string, Tier, AircraftConfig, () => FlightModel][] = [
  ["el JAZ 20 en Guyrami", GUYRAMI, PYKASU, () => new ArcadeFlightModel({ aircraft: PYKASU, ground: () => 0 })],
  [
    "el JAZ 90 en Tukã",
    TUKA,
    ARAI,
    () => new CoefficientFlightModel({ aircraft: ARAI, ground: () => 0, assist: 0 }),
  ],
];

/** Cinco segundos rodando con el gas a fondo y el tope puesto: la velocidad del final y el último techo. */
function aFondo(m: FlightModel, tier: Tier, desde: number, nosVamos: boolean) {
  m.reset({ position: new Vector3(0, 0, 0), heading: 0, airspeed: desde } as never);
  let techo = Infinity;
  for (let i = 0; i < 250; i++) {
    const mandos = { ...neutralControls(), throttle: 1, engineOn: true };
    techo = limitarElRodaje(m.state, mandos, (v, d) => m.gasParaRodar(v, d), tier, enLaCarrera(), techo, nosVamos);
    m.step(0.02, mandos);
  }
  return { velocidad: m.state.groundSpeed, techo };
}

describe("irse al aire después de tocar, con el tope de rodaje puesto", () => {
  for (const [nombre, tier, avion, modelo] of CASOS) {
    const desde = 0.85 * avion.approachSpeed;

    it(`${nombre}: propuesta la ida al aire, el gas a fondo acelera`, () => {
      const { velocidad, techo } = aFondo(modelo(), tier, desde, true);
      expect(velocidad).toBeGreaterThan(desde + 2);
      expect(techo).toBe(Infinity);
    });

    it(`${nombre}: sin propuesta, la carrera sigue sin coger velocidad, que es el camino a casa`, () => {
      const { velocidad } = aFondo(modelo(), tier, desde, false);
      expect(velocidad).toBeLessThanOrEqual(desde + 0.05);
    });
  }
});

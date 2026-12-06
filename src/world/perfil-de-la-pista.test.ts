/**
 * **La cota de la punta y la del umbral, donde las pone su AIP** (H172, #91,
 * ADR 0019).
 *
 * Con umbral desplazado, la punta de la pista y el umbral son dos puntos con
 * dos cotas. El mundo ponía la del umbral en la punta: en Fuerteventura, el
 * umbral de la 01 quedaba a 14,7 m en vez de a 11,3, y la pendiente de la
 * cuenta salía +0,34 % en vez del +0,46 % del AIP. Aquí se mira el suelo que
 * pisa el avión (`Terrain.cotaDeLaPista`, el mismo perfil con el que se aplana
 * y se dibuja el asfalto) y la pendiente de la cuenta.
 */

import { describe, expect, it } from "vitest";
import { SCENARIOS, conSuAerodromo, type Scenario } from "./scenarios";
import { Terrain } from "./terrain";
import { pendienteAlDespegar } from "./pendiente-de-la-pista";
import { cabeceraEnUso } from "./cabecera-en-uso";
import { cotaEnElPerfil, nudosDelPerfil } from "./perfil-de-la-pista";

const fs = (
  globalThis as unknown as {
    process: { getBuiltinModule(nombre: string): unknown };
  }
).process.getBuiltinModule("node:fs") as {
  readFileSync(ruta: string): Uint8Array;
  existsSync(ruta: string): boolean;
};

function relieve(id: string): Scenario["relieve"] {
  const ruta = `data/terrain/${id}.bin`;
  if (!fs.existsSync(ruta)) return undefined;
  const b = fs.readFileSync(ruta);
  const datos = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  return { datos, resolucion: Math.round(Math.sqrt(datos.length)) };
}

async function escenario(id: string): Promise<Scenario> {
  const esc = SCENARIOS.find((s) => s.id === id);
  if (!esc) throw new Error(id);
  const con = await conSuAerodromo(esc);
  if (!con.aerodrome) throw new Error(id);
  return con;
}

/** El escenario con el rumbo de salida por esta cabecera. */
async function porLa(id: string, cabecera: string): Promise<Scenario> {
  const esc = await escenario(id);
  const u = esc.aerodrome!.runways[0]!.thresholds[cabecera];
  if (!u) throw new Error(cabecera);
  const rumbo = { ...esc, runway: { ...esc.runway, heading: u.headingTrue ?? esc.runway.heading } };
  expect(cabeceraEnUso(rumbo)).toBe(cabecera);
  return rumbo;
}

/** La punta y el umbral de una cabecera, en el mundo (la Y del fichero es la Z negativa). */
function puntaYUmbral(esc: Scenario, cabecera: string) {
  const pista = esc.aerodrome!.runways[0]!;
  const u = pista.thresholds[cabecera]!;
  const otro = Object.values(pista.thresholds).find((v) => v && v !== u)!;
  const [px, py] = u.xy!;
  const [ox, oy] = otro.xy!;
  const largo = Math.hypot(ox - px, oy - py);
  const k = u.displacedM / largo;
  return {
    punta: { x: px, z: -py },
    umbral: { x: px + (ox - px) * k, z: -(py + (oy - py) * k) },
  };
}

describe("la cota de la punta y la del umbral, donde las pone su AIP", () => {
  /*
   * ENAIRE, AD 2.12 (la cota del umbral) y 12.1 Perfil (la de la punta):
   * Fuerteventura AD 2-GCFV-6 y -7; Lanzarote AD 2-GCRR-6; La Palma AD 2-GCLA-5
   * y -6.
   */
  it.each([
    ["fuerteventura", "01", 11.3, 7.31],
    ["fuerteventura", "19", 25.4, 23.08],
    ["lanzarote", "03", 5.6, 5.43],
    ["la-palma", "18", 20.3, 19.83],
    ["la-palma", "36", 31.7, 30.76],
  ])("%s, cabecera %s: umbral a %f m y punta a %f m", async (id, cabecera, umbral, punta) => {
    const esc = await escenario(id);
    const terreno = new Terrain({ ...esc, relieve: relieve(esc.id) ?? esc.relieve });
    const p = puntaYUmbral(esc, cabecera);
    expect(terreno.cotaDeLaPista(p.umbral.x, p.umbral.z)).toBeCloseTo(umbral, 1);
    expect(terreno.cotaDeLaPista(p.punta.x, p.punta.z)).toBeCloseTo(punta, 1);
  });

  /*
   * Las cuatro de Barajas, AD 2-LEMD-7 y -9, en el perfil con el que se dibuja
   * cada una (solo la primera aplana el terreno).
   */
  it.each([
    ["18R/36L", "18R", 606.9, 609.0],
    ["18L/36R", "18L", 585.9, 584.92],
    ["14R/32L", "32L", 589.1, 581.9],
    ["14L/32R", "32R", 574.8, 571.94],
  ])("Barajas %s, cabecera %s: umbral a %f m y punta a %f m", async (ref, cabecera, umbral, punta) => {
    const esc = await escenario("barajas");
    const pista = esc.aerodrome!.runways.find((r) => r.ref === ref)!;
    const u = pista.thresholds[cabecera]!;
    const otro = Object.values(pista.thresholds).find((v) => v && v !== u)!;
    const nudos = nudosDelPerfil(u, otro);
    const largo = Math.hypot(otro.xy![0] - u.xy![0], otro.xy![1] - u.xy![1]);
    expect(cotaEnElPerfil(nudos, u.displacedM / largo)).toBeCloseTo(umbral, 6);
    expect(cotaEnElPerfil(nudos, 0)).toBeCloseTo(punta, 6);
  });

  it("sin nada desplazado, la cuenta de antes al bit", () => {
    const a = { xy: [0, 0] as const, elevM: 628.5, displacedM: 0 };
    const b = { xy: [1477.9, -562.1] as const, elevM: 611.7, displacedM: 0 };
    const nudos = nudosDelPerfil(a, b);
    for (const t of [0, 0.1, 0.37, 0.5, 0.999, 1]) {
      expect(cotaEnElPerfil(nudos, t)).toBe(a.elevM + (b.elevM - a.elevM) * t);
    }
  });
});

describe("la pendiente de la cuenta, la de su AIP", () => {
  /*
   * Media sobre la TORA (AD 2.13), de la punta por la que se sale:
   * - Fuerteventura 01, de 7,31 a 23,08 m en 3.406: +0,463 %; la 19, de 23,08
   *   a 11,25 m (el umbral de la 01) en sus 2.404 de TORA: −0,492 %.
   * - El Hierro, AD 2-GCHI-5: de 21,63 a 31,51 m en 1.250 por la 16, +0,790 %
   *   (con los pies del AD 2.12, 71 y 103 ft, +0,780 %).
   * - Encarnación, DINAC AD 2.5-12: 616 y 653 ft en 2.000 m, +0,564 % por la 02.
   * - Lanzarote, AD 2-GCRR-6: de 5,43 a 14,69 m en 2.400 por la 03, +0,386 %;
   *   por la 21, de 14,69 al umbral 03 (5,57) en 2.310, −0,395 %.
   * - La Palma, AD 2-GCLA-6: por la 18, de 19,83 al umbral 36 (31,69) en 2.110,
   *   +0,562 %; por la 36, de 30,76 al umbral 18 (20,28) en 2.200, −0,476 %.
   */
  it.each([
    ["fuerteventura", "01", +0.463],
    ["fuerteventura", "19", -0.492],
    ["el-hierro", "16", +0.79],
    ["el-hierro", "34", -0.79],
    ["encarnacion", "02", +0.564],
    ["encarnacion", "20", -0.564],
    ["lanzarote", "03", +0.386],
    ["lanzarote", "21", -0.395],
    ["la-palma", "18", +0.562],
    ["la-palma", "36", -0.476],
  ])("%s por la %s: %f %%", async (id, cabecera, aip) => {
    const p = pendienteAlDespegar(await porLa(id, cabecera)) * 100;
    expect(Math.abs(p - aip)).toBeLessThan(0.02);
  });
});

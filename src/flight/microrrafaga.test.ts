/**
 * **El reventón de la tormenta, contra su modelo**: el de Oseguera y Bowles
 * (NASA TM-100632, 1988). Que el viento hacia fuera llegue a su máximo donde
 * dice el informe y con lo que dice, que vaya a cero en el suelo y en el eje,
 * que cumpla la continuidad, y que quien lo cruza encuentre viento de cara,
 * descendente y viento de cola, por ese orden. Ver `microrrafaga.ts`.
 */
import { describe, expect, it } from "vitest";
import {
  DE_LA_PRACTICA,
  escalasDe,
  maximoHaciaFuera,
  RADIO_DEL_MAXIMO,
  vientoDeLaMicrorrafaga,
  type Microrrafaga,
} from "./microrrafaga";

const M: Microrrafaga = { ...DE_LA_PRACTICA, x: 0, z: 0, suelo: 0 };

/** Lo que sopla hacia fuera a esta distancia del centro y esta altura, por el eje +x. */
const haciaFuera = (r: number, h: number): number => vientoDeLaMicrorrafaga(M, r, h, 0).x;
const sube = (r: number, h: number): number => vientoDeLaMicrorrafaga(M, r, h, 0).y;

describe("el campo de Oseguera y Bowles", () => {
  it("las escalas salen de las dos proporciones del TASS: z_m/z* = 0,22 y z*/ε = 12,5", () => {
    const { zEstrella, epsilon, lambda } = escalasDe(M);
    expect(M.alturaDelMaximo / zEstrella).toBeCloseTo(0.22, 6);
    expect(zEstrella / epsilon).toBeCloseTo(12.5, 6);
    expect(0.2357 * lambda * M.radio).toBeCloseTo(M.vientoMaximo, 6);
  });

  it("el viento hacia fuera más fuerte está a 1,1212 radios y a la altura del máximo, y vale lo pedido", () => {
    let mejor = { u: 0, r: 0, h: 0 };
    for (let r = 200; r <= 3000; r += 5)
      for (let h = 10; h <= 400; h += 1) {
        const u = haciaFuera(r, h);
        if (u > mejor.u) mejor = { u, r, h };
      }
    expect(mejor.u).toBeCloseTo(M.vientoMaximo, 2);
    expect(mejor.r / M.radio).toBeCloseTo(RADIO_DEL_MAXIMO, 2);
    expect(Math.abs(mejor.h - M.alturaDelMaximo)).toBeLessThanOrEqual(2);
    expect(maximoHaciaFuera(M)).toBeCloseTo(M.vientoMaximo, 6);
  });

  it("coincide con su fórmula en un punto: a un radio y a la altura del máximo", () => {
    const { lambda, zEstrella, epsilon } = escalasDe(M);
    const h = M.alturaDelMaximo;
    const forma = Math.exp(-h / zEstrella) - Math.exp(-h / epsilon);
    expect(haciaFuera(M.radio, h)).toBeCloseTo(((lambda * M.radio) / 2) * (1 - Math.exp(-1)) * forma, 9);
    const integral = zEstrella * (1 - Math.exp(-h / zEstrella)) - epsilon * (1 - Math.exp(-h / epsilon));
    expect(sube(M.radio, h)).toBeCloseTo(-lambda * Math.exp(-1) * integral, 9);
  });

  it("en el suelo no sopla nada, y en el eje no hay viento hacia fuera", () => {
    expect(vientoDeLaMicrorrafaga(M, 800, 0, 300)).toEqual({ x: 0, y: 0, z: 0 });
    expect(Math.abs(haciaFuera(0, 150))).toBeLessThan(1e-9);
    expect(Math.abs(haciaFuera(0.5, 150))).toBeLessThan(0.05);
  });

  it("la descendente es más fuerte en el centro, crece con la altura y no pasa de 0,92·λ·z*", () => {
    expect(sube(0, 150)).toBeLessThan(sube(500, 150));
    expect(sube(0, 300)).toBeLessThan(sube(0, 150));
    const { lambda, zEstrella } = escalasDe(M);
    expect(-sube(0, 5000)).toBeLessThanOrEqual(0.92 * lambda * zEstrella + 1e-9);
    expect(-sube(0, 5000)).toBeGreaterThan(0.9 * 0.92 * lambda * zEstrella);
    // Por debajo de los 6.000 ft/min que el AIM da como lo más fuerte que se ha visto.
    expect(-sube(0, 5000)).toBeLessThan((6000 * 0.3048) / 60);
  });

  it("cumple la continuidad: lo que se abre hacia fuera es lo que baja", () => {
    const d = 0.5;
    for (const [r, h] of [
      [300, 50],
      [900, 120],
      [1500, 250],
      [2500, 80],
    ] as const) {
      const div =
        ((r + d) * haciaFuera(r + d, h) - (r - d) * haciaFuera(r - d, h)) / (2 * d) / r +
        (sube(r, h + d) - sube(r, h - d)) / (2 * d);
      expect(Math.abs(div), `r ${r}, h ${h}`).toBeLessThan(1e-6);
    }
  });

  it("es igual hacia todos lados, y se mueve con su centro y su suelo", () => {
    const otro: Microrrafaga = { ...M, x: 5000, z: -3000, suelo: 600 };
    const a = vientoDeLaMicrorrafaga(M, 0, 120, 900);
    const b = vientoDeLaMicrorrafaga(otro, 5000, 720, -3000 + 900);
    expect(b.x).toBeCloseTo(a.x, 9);
    expect(b.y).toBeCloseTo(a.y, 9);
    expect(b.z).toBeCloseTo(a.z, 9);
    expect(a.z).toBeCloseTo(haciaFuera(900, 120), 9);
  });

  it("quien la cruza bajando por una senda encuentra viento de cara, después la descendente y después viento de cola", () => {
    // Por el eje x, de −4 km a +3 km, hacia +x, a la altura de una senda de 3° que toca a 3 km del centro.
    const visto: { cola: number; sube: number; x: number }[] = [];
    for (let x = -4000; x <= 2500; x += 50) {
      const h = (3000 - x) * Math.tan((3 * Math.PI) / 180) + 15;
      const v = vientoDeLaMicrorrafaga(M, x, h, 0);
      visto.push({ cola: v.x, sube: v.y, x });
    }
    const cara = visto.reduce((a, b) => (b.cola < a.cola ? b : a));
    const cola = visto.reduce((a, b) => (b.cola > a.cola ? b : a));
    const baja = visto.reduce((a, b) => (b.sube < a.sube ? b : a));
    expect(cara.x).toBeLessThan(baja.x);
    expect(baja.x).toBeLessThan(cola.x);
    expect(-cara.cola).toBeGreaterThan(8);
    expect(cola.cola).toBeGreaterThan(10);
    expect(baja.sube).toBeLessThan(-3);
  });
});

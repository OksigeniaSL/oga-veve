/**
 * La luz de la Luna, comprobada contra el modelo con el que la cuentan los
 * observatorios: Krisciunas y Schaefer (1991), *PASP* 103, 1033. Las cifras
 * esperadas son las de su artículo —0,031 bujías-pie con luna llena, la ley
 * de su fase— y las de Kasten y Young (1989) para el aire.
 */

import { describe, expect, it } from "vitest";
import {
  anguloDeFase,
  cieloOscuro,
  laLunaSale,
  loQueDejaVerLaLuna,
  LUZ_DE_LA_LUNA_LLENA,
  luzDeLaLuna,
  luzDeLaLunaEnElJuego,
  luzFueraDelAire,
  masaDeAire,
} from "./luz-de-la-luna";

describe("la luz que llega de la Luna", () => {
  it("la fase: llena es α = 0, los cuartos 90, nueva 180", () => {
    expect(anguloDeFase(1)).toBeCloseTo(0, 6);
    expect(anguloDeFase(0.5)).toBeCloseTo(90, 6);
    expect(anguloDeFase(0)).toBeCloseTo(180, 6);
  });

  it("con luna llena, unas tres décimas de lux fuera del aire", () => {
    // Krisciunas y Schaefer (1991), ec. 20: 10^(−0,4·3,84) = 0,0291 bujías-pie.
    expect(luzFueraDelAire(0)).toBeCloseTo(0.0291 * 10.764, 3);
    expect(luzFueraDelAire(0)).toBeGreaterThan(0.25);
    expect(luzFueraDelAire(0)).toBeLessThan(0.35);
  });

  it("y frente al sol de mediodía, cuatrocientas mil veces menos", () => {
    // El Sol a −26,74 y la luna llena a −12,74 de magnitud: catorce magnitudes.
    const sol = luzFueraDelAire(0) * Math.pow(10, 0.4 * 14);
    expect(sol).toBeGreaterThan(80_000);
    expect(sol).toBeLessThan(150_000);
  });

  it("en los cuartos, once veces menos que llena; casi nada con luna nueva", () => {
    const llena = luzFueraDelAire(0);
    // 10^(−0,4·(0,026·90 + 4·10⁻⁹·90⁴)) = 0,091.
    expect(luzFueraDelAire(90) / llena).toBeCloseTo(0.091, 3);
    expect(luzFueraDelAire(180) / llena).toBeLessThan(0.001);
    // Y siempre a menos con la fase.
    let antes = Infinity;
    for (let a = 0; a <= 180; a += 5) {
      expect(luzFueraDelAire(a)).toBeLessThan(antes);
      antes = luzFueraDelAire(a);
    }
  });

  it("la masa de aire: una en el cenit, dos a treinta grados, treinta y ocho en el horizonte", () => {
    expect(masaDeAire(90)).toBeCloseTo(1, 2);
    expect(masaDeAire(30)).toBeCloseTo(1.995, 2);
    expect(masaDeAire(0)).toBeGreaterThan(37);
    expect(masaDeAire(0)).toBeLessThan(39);
  });

  it("en el suelo: el aire se come una parte, y bajo el horizonte no llega nada", () => {
    expect(luzDeLaLuna(1, 90) / luzFueraDelAire(0)).toBeCloseTo(Math.pow(10, -0.4 * 0.172), 3);
    expect(luzDeLaLuna(1, 30) / luzDeLaLuna(1, 90)).toBeCloseTo(Math.pow(10, -0.4 * 0.172 * 0.995), 2);
    expect(luzDeLaLuna(1, 1) / luzDeLaLuna(1, 90)).toBeLessThan(0.05);
    expect(luzDeLaLuna(1, -1)).toBe(0);
    expect(luzDeLaLuna(1, -20)).toBe(0);
  });

  it("y al salir, sin salto", () => {
    expect(laLunaSale(-0.5)).toBe(0);
    expect(laLunaSale(2)).toBe(1);
    let antes = 0;
    for (let h = -0.5; h <= 2; h += 0.05) {
      expect(laLunaSale(h) - antes).toBeLessThan(0.05);
      antes = laLunaSale(h);
    }
  });
});

describe("la luz de la Luna en el juego", () => {
  it("la luna llena en el cenit es la que está puesta, y muy por debajo del sol de mediodía", () => {
    expect(luzDeLaLunaEnElJuego(1, 90)).toBeCloseTo(LUZ_DE_LA_LUNA_LLENA, 6);
    expect(LUZ_DE_LA_LUNA_LLENA).toBeLessThan(3.1 / 4);
  });

  it("con la fase: un cuarto se ve algo menos de la mitad de claro; la nueva, casi nada", () => {
    const llena = luzDeLaLunaEnElJuego(1, 50);
    // (0,091)^(1/3) = 0,45: el exponente de Stevens.
    expect(luzDeLaLunaEnElJuego(0.5, 50) / llena).toBeCloseTo(0.45, 2);
    expect(luzDeLaLunaEnElJuego(0.02, 50) / llena).toBeLessThan(0.15);
  });

  it("con la altura: más alta, más luz; bajo el horizonte, ninguna", () => {
    let antes = 0;
    for (let h = 0; h <= 90; h += 5) {
      const l = luzDeLaLunaEnElJuego(1, h);
      expect(l).toBeGreaterThan(antes);
      antes = l;
    }
    expect(luzDeLaLunaEnElJuego(1, -2)).toBe(0);
  });
});

describe("lo que la Luna deja ver del cielo", () => {
  it("el cielo oscuro, más claro hacia el horizonte", () => {
    expect(cieloOscuro(0)).toBeCloseTo(79, 6);
    expect(cieloOscuro(70)).toBeGreaterThan(cieloOscuro(0));
  });

  it("con luna llena alta, una mancha tenue lejos de ella se queda en menos de un décimo", () => {
    // La Luna a 30° de altura y la mancha a 45°, a 90° de ella.
    expect(loQueDejaVerLaLuna(1, 90, 45, 60)).toBeLessThan(0.12);
    expect(loQueDejaVerLaLuna(1, 90, 45, 60)).toBeGreaterThan(0.02);
  });

  it("con un cuarto, la mitad; con una creciente fina, casi todo; sin Luna, todo", () => {
    expect(loQueDejaVerLaLuna(0.5, 90, 45, 60)).toBeGreaterThan(0.35);
    expect(loQueDejaVerLaLuna(0.5, 90, 45, 60)).toBeLessThan(0.7);
    expect(loQueDejaVerLaLuna(0.1, 90, 45, 60)).toBeGreaterThan(0.85);
    expect(loQueDejaVerLaLuna(1, 90, 45, 100)).toBe(1);
  });

  it("más cerca de la Luna, menos", () => {
    expect(loQueDejaVerLaLuna(1, 20, 45, 60)).toBeLessThan(loQueDejaVerLaLuna(1, 90, 45, 60));
  });
});

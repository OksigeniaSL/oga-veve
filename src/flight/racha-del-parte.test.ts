import { describe, expect, it } from "vitest";
import { tiempoEntreCampos, type Meteo } from "../world/meteo";
import { Rafagas } from "./rafagas";
import { CAMPO_ABIERTO, causasDe, constanciaDe, cuantoSeMueve, type Aire } from "./turbulencia";

/*
 * La racha del parte llega a las ráfagas: con `27030G45KT`, a diez metros,
 * la más fuerte de las medias de tres segundos de cada diez minutos —que es
 * como la mide el parte— sale a cuarenta y cinco nudos, y no a los cuarenta
 * de la cuenta de la rugosidad. Ver `mecanica` y `PICO_DE_LA_RACHA` en
 * `turbulencia.ts`.
 */

const KT = 0.514444;

/** La racha de cada rato de diez minutos a diez metros, nudos: la mediana. */
function rachaDeDiezMinutos(aire: Aire, ratos = 30, semilla = 7): number {
  const sigma = cuantoSeMueve(aire);
  const constancia = constanciaDe(causasDe(aire));
  const r = new Rafagas(semilla);
  const U = aire.vientoKt * KT;
  const dt = 1 / 60;
  const tres = Math.round(3 / dt);
  // De cara al viento del oeste: la longitudinal va a lo largo del viento.
  const momento = {
    sigma,
    constancia,
    sobreElSuelo: 10,
    enTierra: true,
    velocidad: U,
    densidad: 1.2,
    envergadura: 11,
    cuerda: 1.5,
    rumbo: Math.PI / 2,
  };
  for (let i = 0; i < 600 / dt; i++) r.paso(dt, momento);
  const rachas: number[] = [];
  for (let k = 0; k < ratos; k++) {
    const cola: number[] = [];
    let suma = 0;
    let mas = 0;
    for (let i = 0; i < 600 / dt; i++) {
      const v = U + r.paso(dt, momento).x;
      cola.push(v);
      suma += v;
      if (cola.length > tres) suma -= cola.shift()!;
      if (cola.length === tres) mas = Math.max(mas, suma / tres);
    }
    rachas.push(mas / KT);
  }
  rachas.sort((a, b) => a - b);
  return rachas[rachas.length >> 1]!;
}

const aDiezMetros = (vientoKt: number, otros: Partial<Aire> = {}): Aire => ({
  sobreElSuelo: 10,
  vientoKt,
  baseDeNubes: null,
  altura: 10,
  rugosidad: CAMPO_ABIERTO,
  ...otros,
});

describe("la racha del parte, en las ráfagas", () => {
  it("con 27030G45KT, la racha de diez minutos a diez metros es la del parte", () => {
    // Sin la racha, la de la cuenta de la rugosidad: unos cuarenta.
    const sin = rachaDeDiezMinutos(aDiezMetros(30));
    expect(sin).toBeLessThan(42);
    expect(rachaDeDiezMinutos(aDiezMetros(30, { rachaKt: 45 }))).toBeGreaterThan(43.5);
    expect(rachaDeDiezMinutos(aDiezMetros(30, { rachaKt: 45 }))).toBeLessThan(46.5);
  }, 60000);

  it("y con viento flojo y racha de diez más, también", () => {
    const racha = rachaDeDiezMinutos(aDiezMetros(12, { rachaKt: 22 }));
    expect(racha).toBeGreaterThan(20.5);
    expect(racha).toBeLessThan(23.5);
  }, 60000);

  it("sin racha en el parte, la cuenta de siempre", () => {
    const aire = aDiezMetros(30);
    expect(cuantoSeMueve({ ...aire, rachaKt: 30 })).toBe(cuantoSeMueve(aire));
    expect(cuantoSeMueve({ ...aire, rachaKt: 0 })).toBe(cuantoSeMueve(aire));
  });

  it("si la cuenta ya da más que la racha del parte, se queda la cuenta", () => {
    const rugoso = aDiezMetros(30, { rugosidad: 0.1 });
    expect(cuantoSeMueve({ ...rugoso, rachaKt: 40 })).toBe(cuantoSeMueve(rugoso));
    expect(cuantoSeMueve({ ...rugoso, rachaKt: 55 })).toBeGreaterThan(cuantoSeMueve(rugoso));
  });

  it("la racha es del viento que roza el suelo: a mil metros ya no está", () => {
    const alto = aDiezMetros(30, { sobreElSuelo: 1000, altura: 1000, rachaKt: 45 });
    expect(causasDe(alto).mecanica).toBe(0);
  });

  it("entre un campo con rachas y otro sin ellas, la mitad de lo que el primero pone encima", () => {
    const parte = (vientoKt: number, rachaKt?: number): Meteo =>
      ({ vientoDe: 270, vientoKt, ...(rachaKt ? { rachaKt } : {}), qnh: 1013, temp: 15 }) as Meteo;
    const A = { x: 0, z: 0, meteo: parte(30, 45) };
    const B = { x: 200000, z: 0, meteo: parte(30) };
    const enA = tiempoEntreCampos([A, B], 0, 0);
    expect(enA.rachaKt! - enA.vientoKt).toBeGreaterThan(14);
    const enMedio = tiempoEntreCampos([A, B], 100000, 0);
    expect(enMedio.rachaKt! - enMedio.vientoKt).toBeCloseTo(7.5, 1);
    expect(tiempoEntreCampos([B], 0, 0).rachaKt).toBeNull();
  });
});

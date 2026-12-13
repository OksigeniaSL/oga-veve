/**
 * **Las nubes de la onda** (#35, H254): con aire húmedo a la altura de la
 * cresta de la onda, una lenticular encima de la cresta y ninguna en el valle;
 * con aire seco, ninguna; sin estabilidad, que es sin onda, ninguna; y la
 * humedad de arriba, de las capas del parte.
 */
import { describe, expect, it } from "vitest";
import { frecuenciaDeFlotabilidad } from "../flight/atmosphere";
import { OndasDeMontana } from "../flight/ondas";
import { leerMetar } from "./meteo";
import {
  buscarLenticulares,
  capasHumedasDelParte,
  depresionDelRocio,
  humedadDeLaCapa,
  type CapaHumeda,
  type Lenticular,
} from "./lenticulares";

/** Un monte ancho y redondo como el del Teide: dos kilómetros de alto y diez de radio. */
const monte = (x: number, z: number): number => 2000 * Math.exp(-(x * x + z * z) / 1e8);
/** Del oeste al este, diez metros por segundo. */
const U = 10;
const N = frecuenciaDeFlotabilidad(3000);
const ALTO = 3000;

const conOnda = (n: number): OndasDeMontana => {
  const o = new OndasDeMontana(monte);
  o.calcularYa(0, 0, U, 0, n);
  return o;
};
const buscar = (o: OndasDeMontana, capas: readonly CapaHumeda[]): Lenticular[] =>
  buscarLenticulares((x, z, h) => o.desplazamiento(x, z, h), o.centro, capas);
/** Si el punto `(x, z)` cae dentro de la lente, vista en planta. */
const tapa = (l: Lenticular, x: number, z: number): boolean => {
  const c = Math.cos(l.giro);
  const s = Math.sin(l.giro);
  const a = ((x - l.x) * c - (z - l.z) * s) / l.largo;
  const b = ((x - l.x) * s + (z - l.z) * c) / l.ancho;
  return a * a + b * b < 1;
};
/** Una capa húmeda de quinientos metros a la altura de la cresta, que satura con 150 m de subida. */
const HUMEDA: CapaHumeda = { abajo: ALTO - 250, arriba: ALTO + 250, subida: 150 };

describe("dónde se forma la nube de la onda", () => {
  const onda = conOnda(N);
  // A lo largo del viento por la cima, a tres mil metros: la cresta y el valle de la onda a sotavento.
  const linea = Array.from({ length: 31 }, (_, i) => i * 1000);
  const eta = linea.map((x) => onda.desplazamiento(x, 0, ALTO));
  const cresta = linea[eta.indexOf(Math.max(...eta.slice(6)), 6)]!;
  const valle = linea[eta.indexOf(Math.min(...eta.slice(0, 9)))]!;

  it("la onda tiene a sotavento un valle, donde el aire baja, y detrás una cresta, donde sube", () => {
    expect(onda.desplazamiento(valle, 0, ALTO)).toBeLessThan(-300);
    expect(onda.desplazamiento(cresta, 0, ALTO)).toBeGreaterThan(200);
    expect(cresta).toBeGreaterThan(valle);
  });

  it("con aire húmedo a la altura de la cresta, una nube encima de la cresta y ninguna en el valle", () => {
    const nubes = buscar(onda, [HUMEDA]);
    const encima = nubes.filter((l) => tapa(l, cresta, 0));
    expect(encima.length).toBe(1);
    const l = encima[0]!;
    expect(Math.abs(l.x - cresta)).toBeLessThan(2000);
    expect(Math.abs(l.z)).toBeLessThan(1500);
    // Más arriba que la capa de la que sale: es el aire subido.
    expect(l.y).toBeGreaterThan(ALTO);
    // Alargada a lo largo de la cresta, de norte a sur, y no a lo largo del viento.
    expect(l.largo).toBeGreaterThan(l.ancho);
    expect(Math.abs(Math.cos(l.giro))).toBeLessThan(0.3);
    expect(nubes.some((n) => tapa(n, valle, 0))).toBe(false);
  });

  it("con aire seco, ninguna: lo que la onda sube no llega a saturarlo", () => {
    const seca: CapaHumeda = { ...HUMEDA, subida: 125 * 15 };
    expect(buscar(onda, [seca])).toEqual([]);
    expect(buscar(onda, [])).toEqual([]);
  });

  it("sin estabilidad no hay onda, y sin onda, ninguna", () => {
    expect(buscar(conOnda(0), [HUMEDA])).toEqual([]);
  });

  it("con dos capas húmedas, dos lentes una encima de otra", () => {
    const arriba: CapaHumeda = { abajo: ALTO + 1250, arriba: ALTO + 1750, subida: 150 };
    const nubes = buscar(onda, [HUMEDA, arriba]);
    const capas = new Set(nubes.map((l) => (l.y > ALTO + 1000 ? "arriba" : "abajo")));
    expect(capas.size).toBe(2);
  });
});

describe("la humedad de arriba, de las capas del parte", () => {
  const temperatura = (h: number): number => 15 - 0.0065 * h;

  it("cuanto más tapa la capa, más húmeda y menos hay que subirla", () => {
    expect(humedadDeLaCapa(1 / 8)).toBeCloseTo(0.885, 3);
    expect(humedadDeLaCapa(3 / 8)).toBeCloseTo(0.941, 3);
    expect(humedadDeLaCapa(5 / 8)).toBeCloseTo(0.979, 3);
    // Con 85 % a cero grados, 2,2 grados entre la temperatura y el rocío.
    expect(depresionDelRocio(0, 0.85)).toBeCloseTo(2.22, 2);
    expect(depresionDelRocio(0, 1)).toBe(0);
  });

  it("un parte con una capa alta da una capa húmeda a su altura; la de los cúmulos y los secos, ninguna", () => {
    const humedo = leerMetar("METAR GCXN 131200Z 25030KT 9999 FEW030 SCT110 14/09 Q1012");
    const capas = capasHumedasDelParte(humedo, 632, temperatura);
    // FEW030 es la de los cúmulos; SCT110, a 3353 m sobre el campo, es la de arriba.
    expect(capas.length).toBe(1);
    expect(capas[0]!.abajo).toBeLessThan(632 + 3353);
    expect(capas[0]!.arriba).toBeGreaterThan(632 + 3353);
    // A −11 °C, con el 94 % de SCT: un grado escaso, unos cien metros.
    expect(capas[0]!.subida).toBeGreaterThan(80);
    expect(capas[0]!.subida).toBeLessThan(120);
    for (const seco of [
      "METAR GCXN 131200Z 25030KT CAVOK 14/09 Q1012",
      "METAR GCXN 131200Z 25030KT 9999 SCT045 27/16 Q1018",
      "METAR GCXN 131200Z 25030KT 9999 NSC 14/02 Q1012",
    ])
      expect(capasHumedasDelParte(leerMetar(seco), 632, temperatura), seco).toEqual([]);
    expect(capasHumedasDelParte(null, 632, temperatura)).toEqual([]);
  });
});

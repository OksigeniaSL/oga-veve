/**
 * El frío de la nevera (#29): el reloj del traslado urgente se ve en copos que
 * se van de a uno, avisa una sola vez cuando se va cada uno, se para al
 * entregar y, cargado como el combustible, deja sitio a una frustrada y a un
 * desvío.
 */
import { describe, expect, it } from "vitest";
import { COPOS, FrioDeLaNevera } from "./nevera";
import { RESERVA_SEGUNDOS, tiempoDelPlan } from "../flight/combustible";

/** Pasa `segundos` en pasos de un sexagésimo, como el bucle del juego, y apunta lo que diga. */
function pasar(frio: FrioDeLaNevera, segundos: number): string[] {
  const dicho: string[] = [];
  for (let t = 0; t < segundos; t += 1 / 60) {
    const pasa = frio.paso(1 / 60);
    if (pasa) dicho.push(pasa);
  }
  return dicho;
}

describe("el frío de la nevera", () => {
  it("sale con los tres copos y los minutos enteros del plan", () => {
    const frio = new FrioDeLaNevera(90 * 60);
    expect(frio.copos).toBe(COPOS);
    expect(frio.minutos).toBe(90);
  });

  it("se va un copo cada tercio, y lo dice una vez por copo", () => {
    const frio = new FrioDeLaNevera(90 * 60);
    expect(pasar(frio, 29 * 60)).toEqual([]);
    expect(frio.copos).toBe(3);
    expect(pasar(frio, 2 * 60)).toEqual(["copo"]);
    expect(frio.copos).toBe(2);
    expect(pasar(frio, 30 * 60)).toEqual(["copo"]);
    expect(frio.copos).toBe(1);
  });

  it("el último copo se va solo cuando no queda nada, y eso es «sin frío»", () => {
    const frio = new FrioDeLaNevera(60);
    expect(pasar(frio, 59.5)).toEqual(["copo", "copo"]);
    expect(frio.copos).toBe(1);
    expect(pasar(frio, 1)).toEqual(["sinFrio"]);
    expect(frio.copos).toBe(0);
    // Y no lo repite: el frío no vuelve.
    expect(pasar(frio, 60)).toEqual([]);
  });

  it("al entregar se para: en tierra, con la sangre en la ambulancia, ya no se calienta", () => {
    const frio = new FrioDeLaNevera(60 * 60);
    frio.paso(10 * 60);
    frio.parar();
    pasar(frio, 120 * 60);
    expect(frio.minutos).toBe(50);
  });

  it("sin tiempo del mundo no pasa nada: con el juego en pausa, el frío no se va", () => {
    const frio = new FrioDeLaNevera(60);
    expect(frio.paso(0)).toBeNull();
    expect(frio.paso(Number.NaN)).toBeNull();
    expect(frio.queda).toBe(60);
  });
});

describe("cargado como el combustible, el reloj no empuja a lo inseguro", () => {
  // Asunción a Concepción y de Concepción a Pedro Juan, medidos en el juego: ver `sangre-a-concepcion.test.ts`.
  const tramos = { alDestino: 200_157, alAlterno: 185_131 };
  // Los tres aviones que caben en Concepción, a su crucero en m/s.
  for (const [id, cruiseSpeed] of [
    ["jaz-20", 60],
    ["jaz-25", 55],
    ["jaz-40", 97],
  ] as const) {
    it(`${id}: el vuelo, una frustrada y el desvío al alternativo caben, y aún queda frío`, () => {
      const aguanta = tiempoDelPlan({ cruiseSpeed }, tramos);
      const frio = new FrioDeLaNevera(aguanta);
      // Rodar y salir, el viaje a crucero, la frustrada con otra vuelta y el desvío entero.
      const vuelo = 10 * 60 + tramos.alDestino / cruiseSpeed + 15 * 60 + tramos.alAlterno / cruiseSpeed;
      expect(pasar(frio, vuelo)).not.toContain("sinFrio");
      expect(frio.copos).toBeGreaterThanOrEqual(1);
      // Y lo que sobra es más que una reserva de las de la ley: hay sitio para lo imprevisto.
      expect(frio.queda).toBeGreaterThan(RESERVA_SEGUNDOS);
    });

    it(`${id}: el vuelo derecho y sin demoras llega con dos copos o más`, () => {
      const frio = new FrioDeLaNevera(tiempoDelPlan({ cruiseSpeed }, tramos));
      pasar(frio, 15 * 60 + tramos.alDestino / cruiseSpeed);
      expect(frio.copos).toBeGreaterThanOrEqual(2);
    });

    it(`${id}: lo que no cabe es quedarse dos horas parado en tierra antes de salir`, () => {
      const aguanta = tiempoDelPlan({ cruiseSpeed }, tramos);
      const vuelo = 15 * 60 + tramos.alDestino / cruiseSpeed;
      // El frío alcanza para el vuelo con el alternativo, la maniobra y la reserva: lo de más, no.
      expect(aguanta - vuelo).toBeLessThan(2 * 3600);
    });
  }
});

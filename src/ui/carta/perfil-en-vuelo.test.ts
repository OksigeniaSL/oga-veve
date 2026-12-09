/**
 * El perfil de la carta en el plano en vuelo (#72, H224): que el avión cae
 * en el dibujo donde dice la carta, que las millas son las del umbral de la
 * carta, que la raya de los mínimos es la de su categoría y en servicio, y que
 * no se escribe ninguna cifra que no traiga la carta.
 */

import { describe, expect, it } from "vitest";
import { AIRCRAFT, categoriaDeAproximacion } from "../../flight/aircraft";
import { APROXIMACIONES, gradosDeLaCarta, type CartaDeAproximacion } from "../../world/aproximaciones-publicadas";
import { dondeCae } from "../../world/entre-aerodromos";
import { SCENARIOS as SIN_COMPLETAR, conSuAerodromo, oaciDe } from "../../world/scenarios";
import { PERFIL, escalaDelPerfil, perfilEnSvg } from "./carta-de-aproximacion";
import {
  avionEnElPerfil,
  millasAlPunto,
  minimosDelAvion,
  minimosEnHtml,
  perfilEnVueloEnSvg,
  rayaDeMinimos,
  sitiosDelPerfil,
} from "./perfil-en-vuelo";

const SCENARIOS = await Promise.all(SIN_COMPLETAR.map(conSuAerodromo));
const carta = (oaci: string, cab: string): CartaDeAproximacion => APROXIMACIONES[oaci]![cab]!;
const todas = Object.entries(APROXIMACIONES).flatMap(([oaci, por]) => Object.entries(por).map(([cab, c]) => ({ oaci, cab, c })));

/** Las cifras que se leen en un trozo de HTML o SVG, sin las de los atributos. */
const cifrasEscritas = (html: string): number[] =>
  (html.replace(/<[^>]*>/g, " ").match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
const cifrasDe = (algo: unknown): Set<number> => new Set((JSON.stringify(algo).match(/\d+(?:\.\d+)?/g) ?? []).map(Number));

describe("el perfil de la carta en el plano en vuelo", () => {
  it("pone el avión donde la carta pone sus puntos: en el FAF de la 01 de Fuerteventura, a 7,4 NM y 2500 ft", () => {
    const c = carta("GCFV", "01");
    const e = escalaDelPerfil(c);
    const a = avionEnElPerfil(e, 7.4, 2500);
    expect(a.x).toBeCloseTo(e.x(7.4), 6);
    expect(a.y).toBeCloseTo(e.y(2500), 6);
    expect(a.masLejos || a.masAlto).toBe(false);
    // En el umbral y en el suelo, el pie del dibujo a la derecha.
    const abajo = avionEnElPerfil(e, 0, c.perfil.cotaPies);
    expect(abajo.y).toBeCloseTo(PERFIL.suelo, 6);
    expect(abajo.x).toBeCloseTo(e.x(0), 6);
  });

  it("más lejos que el intermedio, en el borde con su flecha; más alto que la carta, arriba con la suya", () => {
    const e = escalaDelPerfil(carta("GCFV", "01"));
    const lejos = avionEnElPerfil(e, 30, 9000);
    expect(lejos.masLejos).toBe(true);
    expect(lejos.masAlto).toBe(true);
    expect(lejos.x).toBeLessThan(e.x(e.lejos));
    expect(lejos.y).toBeCloseTo(PERFIL.arriba, 6);
    // Nunca por debajo del suelo del dibujo.
    expect(avionEnElPerfil(e, 3, -200).y).toBeCloseTo(PERFIL.suelo, 6);
  });

  it("las millas son las de la carta: en el FAF de cada directa salen sus millas al umbral", () => {
    for (const { oaci, cab, c } of todas) {
      if (c.final === "circuito") continue;
      const origen = SCENARIOS.find((e) => oaciDe(e) === oaci)?.aerodrome?.origin;
      if (!origen) continue;
      const desplazamiento = { x: 1000, z: -2000 };
      const s = sitiosDelPerfil(c, origen, desplazamiento);
      const faf = c.perfil.puntos.find((p) => (p.rotulo === "FAF" || p.rotulo === "FAP") && p.lat && p.lon);
      if (!faf?.lat || !faf.lon) continue;
      const { x, z } = dondeCae(origen, { lat: gradosDeLaCarta(faf.lat), lon: gradosDeLaCarta(faf.lon) });
      const m = millasAlPunto({ x: x + desplazamiento.x, z: z + desplazamiento.z }, s);
      expect(Math.abs(m - faf.millas), `${oaci} ${cab}: ${m.toFixed(2)} NM contra ${faf.millas}`).toBeLessThan(0.15);
      // Pasado el umbral, cero: el perfil acaba ahí.
      const otroLado = { x: 2 * s.hasta.x - (x + desplazamiento.x), z: 2 * s.hasta.z - (z + desplazamiento.z) };
      expect(millasAlPunto(otroLado, s), `${oaci} ${cab}, pasado el umbral`).toBe(0);
    }
  });

  it("raya la OCA de la categoría del avión, la primera directa en servicio y, si no hay, la de circuito", () => {
    // Fuerteventura 01: LNAV, la primera de su tabla, con la misma OCA para todas.
    expect(rayaDeMinimos(carta("GCFV", "01"), "A")).toEqual({ tipo: "LNAV", oca: 840, och: 810, fuera: null });
    expect(rayaDeMinimos(carta("GCFV", "01"), "C")?.oca).toBe(840);
    // Los Rodeos 12, «LPV ONLY» con la LPV fuera por el SUP 159/26: la de circuito.
    expect(rayaDeMinimos(carta("GCXO", "12"), "A")).toEqual({ tipo: "CIRCLING", oca: 2920, och: 850, fuera: null });
    expect(minimosDelAvion(carta("GCXO", "12"), "A")[0]).toMatchObject({ tipo: "LPV", fuera: "SUP 159/26" });
    // Pedro Juan Caballero no tiene mínimos para la D en su línea directa: no se raya ninguna directa.
    const pj = rayaDeMinimos(carta("SGPJ", "03"), "D");
    expect(pj === null || pj.tipo.startsWith("CIRCLING")).toBe(true);
    // Un helicóptero, sin columna en estas cartas: sin raya y sin fila de mínimos.
    expect(rayaDeMinimos(carta("GCFV", "01"), "H")).toBeNull();
    expect(minimosEnHtml(carta("GCFV", "01"), "H")).toBe("");
    // Y la categoría que se pasa es la del avión: el JAZ 90 es de la C.
    expect(categoriaDeAproximacion(AIRCRAFT.find((a) => a.id === "jaz-90")!)).toBe("C");
  });

  it("es la carta de la ficha con la raya y el avión encima, y no escribe ni una cifra que no traiga su carta", () => {
    for (const { oaci, cab, c } of todas) {
      const svg = perfilEnVueloEnSvg(c, "A");
      // Lo de la carta, tal cual: el perfil de la ficha entero está dentro.
      expect(svg.startsWith(perfilEnSvg(c).replace(/<\/svg>$/, "")), `${oaci} ${cab}`).toBe(true);
      expect(svg, `${oaci} ${cab}`).toContain('data-toca="avion"');
      const deLaCarta = cifrasDe({ p: c.perfil, f: c.frustrada.pies, m: c.minimos, n: c.notas });
      for (const n of cifrasEscritas(svg)) expect(deLaCarta.has(n), `${oaci} ${cab} perfil en vuelo: ${n}`).toBe(true);
      for (const n of cifrasEscritas(minimosEnHtml(c, "A")))
        expect(deLaCarta.has(n), `${oaci} ${cab} mínimos en vuelo: ${n}`).toBe(true);
    }
  });
});

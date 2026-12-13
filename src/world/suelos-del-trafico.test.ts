/**
 * El suelo del tráfico, uno por aeródromo y pista en uso (ADR 0028, enmienda H263).
 *
 * Lo que se prueba es lo que permite prepararlo antes de cambiar de campo: que
 * montar el tráfico otra vez del mismo campo con la misma pista **no lo vuelve a
 * armar** —se armaba en cada montaje, y su primera pregunta costaba 50 ms con
 * la CPU ×4 en el fotograma en que se llegaba a La Gomera—, y que lo guardado
 * contesta lo mismo que uno recién armado.
 */
import { describe, expect, it } from "vitest";
import type { Aerodrome } from "./aerodrome";
import { SCENARIOS } from "./scenarios";
import { sueloDelTrafico } from "./suelo-del-trafico";
import { SuelosDelTrafico, anchoDeLaPistaEnUso } from "./suelos-del-trafico";

const campo = (id: string) => {
  const esc = SCENARIOS.find((e) => e.id === id)!;
  return { aero: esc.aerodrome as Aerodrome, pista: esc.runway };
};

describe("el suelo del tráfico, guardado", () => {
  it("la misma pista, aunque sea otro objeto, no lo vuelve a armar", () => {
    const { aero, pista } = campo("la-gomera");
    const suelos = new SuelosDelTrafico();
    const ancho = anchoDeLaPistaEnUso(aero, pista);
    const uno = suelos.de(aero, { ...pista }, ancho);
    // Lo que hace el juego al montar el tráfico: otro objeto, con la senda de más.
    const otro = suelos.de(aero, { ...pista, senda: 0.05 } as typeof pista, ancho);
    expect(uno).not.toBeNull();
    expect(otro).toBe(uno);
    expect(suelos.armados).toBe(1);
  });

  it("con otra cabecera, otro ancho u otro aeródromo, otro suelo", () => {
    const { aero, pista } = campo("la-gomera");
    const suelos = new SuelosDelTrafico();
    const a = suelos.de(aero, pista, 30);
    expect(suelos.de(aero, { ...pista, heading: (pista.heading + 180) % 360 }, 30)).not.toBe(a);
    expect(suelos.de(aero, pista, 45)).not.toBe(a);
    const hierro = campo("el-hierro");
    expect(suelos.de(hierro.aero, hierro.pista, 30)).not.toBe(a);
    expect(suelos.armados).toBe(4);
  });

  it("un campo sin calles tampoco se vuelve a mirar", () => {
    const suelos = new SuelosDelTrafico();
    const { pista } = campo("la-gomera");
    const sinCalles = { ...(campo("la-gomera").aero), taxiways: [] } as Aerodrome;
    expect(suelos.de(sinCalles, pista, 30)).toBeNull();
    expect(suelos.de(sinCalles, pista, 30)).toBeNull();
    expect(suelos.armados).toBe(1);
  });

  for (const id of ["la-gomera", "el-hierro", "tenerife-norte"])
    it(`${id}: lo guardado contesta lo mismo que uno recién armado`, () => {
      const { aero, pista } = campo(id);
      const ancho = anchoDeLaPistaEnUso(aero, pista);
      const suelos = new SuelosDelTrafico();
      for (const giro of [0, 180]) {
        const p = { ...pista, heading: (pista.heading + giro) % 360 };
        const nuevo = sueloDelTrafico(aero, p, ancho);
        // La primera vez se arma y se pregunta; la segunda, guardado.
        suelos.de(aero, p, ancho)?.unaSolaCalle();
        const guardado = suelos.de(aero, { ...p }, ancho);
        expect(guardado?.unaSolaCalle()).toBe(nuevo?.unaSolaCalle());
        expect(guardado?.salida()?.camino).toEqual(nuevo?.salida()?.camino);
      }
      expect(suelos.armados).toBe(2);
    });
});

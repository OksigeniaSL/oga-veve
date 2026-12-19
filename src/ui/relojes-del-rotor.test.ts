/**
 * **El cuadro del UH-1H**: de qué familia es, qué relojes lleva, sus arcos y
 * que caben en su columna. Lo que marca cada aguja con el vuelo lo mira
 * `flight/relojes-del-helicoptero.test.ts`. Ver la enmienda H290 del ADR 0026.
 */

import { describe, expect, it } from "vitest";
import { ARASUNU } from "../flight/aircraft";
import { llevaVentanillaDeAltitud } from "../flight/altitud-seleccionada";
import { SUPER_PUMA_EN_EL_JUEGO } from "../flight/helicoptero-en-el-juego";
import { UH_1H_EN_EL_JUEGO } from "../flight/uh-1h-en-el-juego";
import { anguloEn, cuadroDe, enLaEscala, instrumentosDe, type Escala } from "./cuadro";
import { BANDA, cajaDe, familiaDe, LETRAS_DESDE, CIFRAS_DESDE } from "./familia";
import { columnaDelRotor, repartoDeLaColumna, tacometroDobleSvg } from "./relojes-del-rotor";
import { CuadroDelTelefono } from "./cuadro-telefono";
import { retratoDe } from "./retratos";
import { Tablero } from "./tablero";

const UH = UH_1H_EN_EL_JUEGO;
const c = cuadroDe(UH);
const r = c.relojesDelRotor!;

/** Una fracción del recorrido de la escala, en su unidad. */
const en = (e: Escala, valor: number) => enLaEscala(e, valor);
/** Los arcos de una escala, en su unidad y redondeados, para leerlos. */
const arcos = (e: Escala) =>
  e.arcos.map((a) => [a.color, Math.round(a.desde * e.max * 10) / 10, Math.round(a.hasta * e.max * 10) / 10]);

describe("el cuadro del UH-1H", () => {
  it("es de esferas, como el de una avioneta: lleva agujas; el Super Puma sigue con sus pantallas", () => {
    expect(familiaDe(UH)).toBe("esferas");
    expect(c.familia).toBe("esferas");
    expect(familiaDe(SUPER_PUMA_EN_EL_JUEGO)).toBe("helicoptero");
    expect(cuadroDe(SUPER_PUMA_EN_EL_JUEGO).relojesDelRotor).toBeNull();
    expect(cuadroDe(ARASUNU).relojesDelRotor).toBeNull();
  });

  it("lleva los seis de vuelo, el doble tacómetro, el par, la EGT, el N1 y el depósito", () => {
    expect(instrumentosDe(UH)).toEqual(["asi", "ai", "alt", "tc", "dg", "vsi", "rotor", "par", "egt", "n1", "fuel"]);
    expect(r.motor.rotulo).toBe("ENGINE");
    expect(r.rotor.rotulo).toBe("ROTOR");
    expect(r.par.rotulo).toBe("TORQUE");
    expect(r.par.unidad).toBe("PSI");
    expect(r.egt.rotulo).toBe("EXH TEMP");
    expect(r.n1.rotulo).toBe("N1");
  });

  it("el doble tacómetro: las 6.600 de la turbina caen donde las 324 del rotor", () => {
    expect(anguloEn(r.motor.barrido, en(r.motor, 6600))).toBeCloseTo(anguloEn(r.rotor.barrido, en(r.rotor, 324)), 6);
    // La turbina, en cientos: el 66 son 6.600.
    expect(r.motor.marcas.filter((m) => m.cifra).map((m) => m.cifra)).toEqual(["0", "10", "20", "30", "40", "50", "60", "70"]);
    // El rotor, en decenas.
    expect(r.rotor.marcas.filter((m) => m.cifra).map((m) => m.cifra)).toEqual(["0", "10", "20", "30"]);
  });

  it("el rotor: verde con motor, ámbar lo que solo se admite sin él, y una raya en cada límite", () => {
    expect(arcos(r.rotor)).toEqual([
      ["ambar", 294, 314],
      ["verde", 314, 324],
      ["ambar", 324, 339],
    ]);
    expect(r.rotor.raya! * r.rotor.max).toBeCloseTo(339, 6);
    expect(r.rotor.rayaDeAbajo! * r.rotor.max).toBeCloseTo(294, 6);
    // La turbina, verde donde la lleva el regulador, y la raya en su tope.
    expect(arcos(r.motor)).toEqual([["verde", 6396.3, 6600]]);
    expect(r.motor.raya! * r.motor.max).toBeCloseTo(6600, 6);
  });

  it("el par en psi con su raya en 50, la EGT con sus tres marcas y el N1 con la suya", () => {
    expect(arcos(r.par)).toEqual([["verde", 0, 50]]);
    expect(r.par.raya! * r.par.max).toBeCloseTo(50, 6);
    expect(arcos(r.egt)).toEqual([
      ["verde", 400, 610],
      ["ambar", 610, 625],
    ]);
    expect(r.egt.raya! * r.egt.max).toBeCloseTo(625, 6);
    expect(arcos(r.n1)).toEqual([["verde", 70, 101.5]]);
    expect(r.n1.raya! * r.n1.max).toBeCloseTo(101.5, 6);
    // Con sitio por encima de cada raya para la aguja que se pase.
    for (const e of [r.motor, r.par, r.egt, r.n1]) expect(e.raya!).toBeLessThan(1);
  });

  it("no lleva ventanilla ALT: el UH-1H no tiene automático, y en el teléfono no salen sus teclas", () => {
    expect(llevaVentanillaDeAltitud(UH)).toBe(false);
    expect(llevaVentanillaDeAltitud(SUPER_PUMA_EN_EL_JUEGO)).toBe(true);
  });

  it("en el teléfono lleva la losa del rotor, que pone grande su columna de relojes", () => {
    const tel = new CuadroDelTelefono();
    const html = tel.markup(UH, 3);
    expect(html).toContain('data-tel="rotor"');
    expect(html).toMatch(/tel__losa--rotor"\s+data-tel-grande="motor"/);
    // Sin ventanilla, no hay teclas de altitud.
    expect(html).not.toContain(`class="tel__tecla"`);
    expect(new CuadroDelTelefono().markup(SUPER_PUMA_EN_EL_JUEGO, 3)).not.toContain('data-tel="rotor"');
    expect(new CuadroDelTelefono().markup(ARASUNU, 3)).not.toContain('data-tel="rotor"');
  });

  it("en el cuadro plano: la columna de sus relojes, y en la placa su retrato, el del hangar", () => {
    const html = new Tablero().markup(UH, 3);
    expect(html).toContain('data-familia="esferas"');
    expect(html).toContain('data-dial="tacometro"');
    // El de su huella, como los aviones (H299); la silueta provisional se fue con él.
    expect(html).toMatch(/class="tablero__retrato"/);
    expect(html).toContain(retratoDe("uh-1h"));
    expect(html).toMatch(/uh-1h-[0-9a-f]{8}\.webp/);
    expect(html).not.toContain("tablero__silueta");
  });

  it("el anemómetro, sin los arcos de un ala: solo la raya de la que no se pasa", () => {
    expect(c.anemometro.arcos).toEqual([]);
    expect(c.anemometro.raya! * c.anemometro.max).toBeCloseTo(UH.vmoKt, 6);
    // El Super Puma, el de siempre.
    expect(cuadroDe(SUPER_PUMA_EN_EL_JUEGO).anemometro.arcos.length).toBeGreaterThan(0);
  });

  it("la columna cabe en su caja, con las glosas, y lleva sus cinco agujas", () => {
    const caja = cajaDe("esferas", "motor");
    const { tacometro, pequenos, glosa } = repartoDeLaColumna(caja.ancho, BANDA.alto);
    for (const d of [tacometro, ...pequenos]) {
      expect(d.x - d.radio).toBeGreaterThanOrEqual(0);
      expect(d.x + d.radio).toBeLessThanOrEqual(caja.ancho);
      expect(d.y - d.radio).toBeGreaterThanOrEqual(0);
      expect(d.y + d.radio + glosa).toBeLessThanOrEqual(BANDA.alto);
    }
    // El doble tacómetro, el más grande: es el que se mira primero.
    for (const p of pequenos) expect(p.radio).toBeLessThan(tacometro.radio);
    const svg = columnaDelRotor(caja.ancho, BANDA.alto, c);
    for (const que of ["motor", "rotor", "par", "egt", "n1"])
      expect(svg).toContain(`data-rotor-aguja="${que}"`);
    for (const que of ["par", "egt", "n1"]) expect(svg).toContain(`data-rotor-cifra="${que}"`);
    expect(svg).toContain('data-dial="tacometro"');
    expect(svg).toContain('data-dial="fuel"');
    // Sin la explicación del motor de los aviones, que habla de hélices y reactores.
    expect(svg).not.toContain('data-explica="motor"');
  });

  it("crece con la escalera como las demás esferas: cifras desde el primero, nombres y glosas desde el de las letras", () => {
    const svg = columnaDelRotor(cajaDe("esferas", "motor").ancho, BANDA.alto, c);
    for (const nombre of ["ENGINE", "ROTOR", "TORQUE", "EXH TEMP", "N1", "PSI"])
      expect(svg).toMatch(new RegExp(`data-desde="${LETRAS_DESDE}"[^>]*>${nombre}<`));
    expect(svg).toMatch(new RegExp(`data-desde="${CIFRAS_DESDE}"[^>]*>60<`));
    expect(svg).toMatch(new RegExp(`data-desde="${LETRAS_DESDE}" class="esfera__glosa"`));
    // El tacómetro no lleva lectura, como el de verdad: las dos agujas son la lectura.
    expect(tacometroDobleSvg(r, { x: 0, y: 0, radio: 50 })).not.toContain("esfera__lectura");
  });
});

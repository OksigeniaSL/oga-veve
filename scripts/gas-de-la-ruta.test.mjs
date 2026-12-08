/**
 * **En la ruta, con los gases del juego puestos, el banco no toca el gas** (H211).
 *
 * De Los Rodeos a Tenerife Sur con el JAZ 90 y la ruta (`OGA_RUTA=1`), el
 * banco voló todo el trayecto a 2700 ft con el plan a 9000, y lo contaba como
 * un crucero callado de 314 s. Medido en el navegador: el automático en
 * `FLCH SPD`, la ventanilla en 6000 y luego 9000, y el gas entre 0,08 y 0,19
 * a 178 nudos con 250 pedidos. La etapa `ruta` escribía el gas a cada vuelta
 * —el de subir del circuito, `gasParaSubir`—, `pilotar` lo copiaba en el
 * avión en cada fotograma, y los gases del juego corrigen desde donde está la
 * palanca, con su servo: no salían del gas del banco. Sin empuje para
 * acelerar, el morro de `FLCH SPD` no deja subir.
 *
 * La primera mitad lo mide con los gases del juego (`gasDeLosAutomaticos`, sin
 * copiarlo): con la palanca reescrita a cada paso no salen de ella, y sueltos
 * llegan al gas de subida en unos segundos. La segunda mira que la etapa
 * `ruta` del banco no escribe el gas cuando lo llevan ellos, y que `pilotar`,
 * que copia los mandos del banco en el avión a cada fotograma, deja entonces
 * el que ha puesto el servo.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  GAS_DE_SUBIDA,
  RITMO_DEL_SERVO,
  gasDeLosAutomaticos,
  memoriaDeGasesNueva,
} from "../src/flight/gases-automaticos";

const NUDO = 0.514444;
const banco = readFileSync(new URL("./verificar-vuelo-entero.mjs", import.meta.url), "utf8");

/** Un trozo del texto del banco, de `desde` hasta `hasta` incluido. */
function trozo(texto, desde, hasta) {
  const i = texto.indexOf(desde);
  expect(i, `no está en el banco: ${desde}`).toBeGreaterThan(0);
  const j = texto.indexOf(hasta, i);
  expect(j, `no acaba: ${hasta}`).toBeGreaterThan(i);
  return texto.slice(i, j + hasta.length);
}

/**
 * Veinte segundos de `THR` subiendo de 2700 a 6000 ft, a 178 nudos y
 * nivelado, como en el banco. Con `delBanco`, la palanca vuelve a ese gas
 * antes de cada paso, que es lo que hacía la etapa `ruta`.
 */
function veinteSegundos(delBanco) {
  const m = memoriaDeGasesNueva();
  const dt = 1 / 60;
  let gas = delBanco ?? 0.19;
  for (let k = 0; k < 20 / dt; k++) {
    if (delBanco !== null) gas = delBanco;
    gas = gasDeLosAutomaticos(
      {
        velocidad: 178 * NUDO,
        gas,
        vertical: 0,
        verdadera: 190 * NUDO,
        subidaPedida: 12.5,
        empujeAFondo: 2 * 120000,
        masa: 70000,
      },
      "THR",
      250 * NUDO,
      dt,
      m,
    );
  }
  return gas;
}

describe("en la ruta, con los gases del juego puestos, el banco no toca el gas (H211)", () => {
  it("con la palanca reescrita a cada paso, los gases no salen del gas del banco", () => {
    const conElBanco = veinteSegundos(0.19);
    expect(conElBanco).toBeLessThanOrEqual(0.19 + RITMO_DEL_SERVO / 60 + 1e-9);
    // Y sueltos, en esos veinte segundos llegan al gas de subida.
    expect(veinteSegundos(null)).toBeCloseTo(GAS_DE_SUBIDA, 2);
  });

  it("y la etapa ruta del banco solo escribe el gas si no lo llevan los gases del juego", () => {
    const ruta = trozo(banco, '} else if (etapa === "ruta") {', "const u = o.puntoDeFinalDe(0, destino);");
    const escrituras = [...ruta.matchAll(/^(.*)c\.throttle = /gm)].map((m) => m[1]);
    expect(escrituras.length).toBeGreaterThan(0);
    for (const antes of escrituras) expect(antes).toMatch(/if \(!gasDeLosGasesEnLaRuta\) $/);
    const regla = trozo(banco, "  const losGasesLlevanElGas = (j) =>", ";\n");
    expect(regla).toMatch(/o\.pilotoAutomatico\?\.\(\) === true/);
    expect(regla).toMatch(/j\.gasesPuestos === true/);
  });

  it("y pilotar, que copia los mandos del banco en el avión a cada fotograma, deja el gas del juego", () => {
    const gancho = trozo(banco, "  o.pilotar((mandos) => {", "volarLaSenda(mandos);");
    const copia = gancho.indexOf("Object.assign(mandos, c);");
    const deja = gancho.indexOf('if (gasDeLosGasesEnLaRuta && etapa === "ruta") mandos.throttle = gasDelJuego;');
    expect(copia).toBeGreaterThan(0);
    expect(deja).toBeGreaterThan(copia);
    expect(gancho.slice(0, copia)).toMatch(/const gasDelJuego = mandos\.throttle;/);
    const ruta = trozo(banco, '} else if (etapa === "ruta") {', "const u = o.puntoDeFinalDe(0, destino);");
    expect(ruta).toMatch(/gasDeLosGasesEnLaRuta = losGasesLlevanElGas\(j\);/);
  });

  it("y gasesPuestos es el nombre que tiene en el juego", () => {
    const juego = readFileSync(new URL("../src/game.ts", import.meta.url), "utf8");
    expect(juego).toMatch(/private gasesPuestos\b|gasesPuestos = /);
  });
});

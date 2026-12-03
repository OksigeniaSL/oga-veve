/**
 * **Sin su mapa fino, el de su horizonte** (H151).
 *
 * Si la descarga del relieve fino falla, el campo se montaba con el relieve
 * inventado de `generarHeightfield`: lomas puntiagudas en mitad de una isla de
 * verdad, dentro del hueco que el horizonte deja para el mapa fino. Se vio en
 * el banco `scripts/ver-la-isla-entera.mjs` con `OGA_SIN=tenerife-norte.bin`.
 * Ver `relieveDesdeElHorizonte`.
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import { conRelieve, descomprimir } from "./relieve";
import { SCENARIOS } from "./scenarios";

const fs = () =>
  (
    globalThis as unknown as {
      process: { getBuiltinModule(nombre: string): unknown };
    }
  ).process.getBuiltinModule("node:fs") as {
    readFileSync(ruta: string): Uint8Array;
  };

/** Los bytes de un fichero del repositorio, por la ruta con la que lo pide el juego. */
const delDisco = (url: string): ArrayBuffer => {
  const b = fs().readFileSync(`.${new URL(url, "http://x").pathname}`);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};

const rodeos = SCENARIOS.find((e) => e.id === "tenerife-norte")!;

describe("un campo sin su mapa fino", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lo saca de su horizonte, y es la isla de verdad y no una inventada", async () => {
    // El servidor no da el fino a tiempo; el del horizonte, sí.
    vi.stubGlobal("fetch", async (url: string) =>
      url.includes("/tenerife-norte.bin")
        ? new Response(null, { status: 504 })
        : new Response(delDisco(url)),
    );
    const esc = await conRelieve(rodeos);
    expect(esc.relieveLejano).toBeDefined();
    expect(esc.relieve).toBeDefined();
    const n = rodeos.segments + 1;
    expect(esc.relieve!.resolucion).toBe(n);

    // Contra el fino de verdad, nudo a nudo: más liso, y la misma isla.
    const fino = new Int16Array(await descomprimir(delDisco("/data/terrain/tenerife-norte.bin")));
    expect(fino.length).toBe(n * n);
    let suma = 0;
    let cuantos = 0;
    let altoFino = -Infinity;
    let altoSacado = -Infinity;
    for (let i = 0; i < n * n; i++) {
      const sacado = esc.relieve!.datos[i]!;
      altoFino = Math.max(altoFino, fino[i]!);
      altoSacado = Math.max(altoSacado, sacado);
      if (fino[i]! <= 2) continue;
      suma += Math.abs(sacado - fino[i]!);
      cuantos++;
    }
    // Trescientos metros por muestra en la Dorsal y en Anaga: decenas de
    // metros de media, no los cientos de unas lomas inventadas.
    expect(suma / cuantos).toBeLessThan(40);
    expect(Math.abs(altoSacado - altoFino) / altoFino).toBeLessThan(0.15);
  });
});

/**
 * La ruta trazada con el dedo en la carta (#72, H194): que el rumbo y la
 * distancia de una línea entre dos campos del juego sean los que da la cuenta
 * a mano con la regla, el transportador y la declinación; que un toque no
 * trace; y que las cifras salgan solo en sus peldaños.
 *
 * La cuenta a mano es la del PHAK (cap. 16): el rumbo verdadero, contra el
 * meridiano del punto medio (p. 16-5); el magnético, restando la declinación
 * este y sumando la oeste (p. 16-7 y 16-8); y la distancia, en minutos de
 * latitud, que son una milla cada uno (BIPM, SI 8.ª ed., p. 124 y 127).
 */

import { describe, expect, it } from "vitest";
import { EN } from "../../i18n/en";
import { hayTexto, t } from "../../i18n";
import { PELDANOS } from "../../flight/escalera";
import { declinacion } from "./declinacion";
import { DIANA } from "./tocar-la-carta";
import {
  campoCercano,
  esTrazo,
  fraseDeLaTraza,
  loQueSeVeDeLaTraza,
  medirLaRuta,
  rayitasDe,
  rumboEscrito,
  UMBRAL_DEL_TRAZO,
} from "./trazar-la-ruta";

const fs = (
  globalThis as unknown as {
    process: { getBuiltinModule(id: string): unknown };
  }
).process.getBuiltinModule("node:fs") as {
  readFileSync(ruta: string, cod: string): string;
};

/** El origen de un aeródromo extraído, el mismo con el que se pinta en la carta. */
const origen = (oaci: string): { lat: number; lon: number } =>
  (JSON.parse(fs.readFileSync(`data/aerodromes/${oaci}.aero.json`, "utf8")) as { origin: { lat: number; lon: number } })
    .origin;

/** El 7 de diciembre de 2026, para que la declinación no cambie con el reloj de quien pasa la prueba. */
const ANO = 2026.93;

describe("el rumbo y la distancia de una línea, contra la cuenta a mano", () => {
  it("de Los Rodeos a La Palma: 277° verdaderos, 4° W, 280° magnéticos y 75 NM", () => {
    /*
     * A mano. GCXO 28,4828 N 16,3417 W; GCLA 28,6265 N 17,7556 W.
     * Latitud media 28,555°, su coseno 0,8784.
     * Norte: +0,1437° = +8,6'. Este: −1,4139° × 0,8784 = −1,2420° = −74,5'.
     * Verdadero: atan2(−74,5; 8,6) = 276,6°. Distancia: √(74,5² + 8,6²) = 75,0'.
     * Declinación en el punto medio, 28,55 N 17,05 W, en 2026,93: 3,7° W.
     * Oeste se suma: 276,6 + 3,7 = 280,3 → 280°.
     */
    const m = medirLaRuta(origen("gcxo"), origen("gcla"), ANO);
    expect(m.verdadero).toBeCloseTo(276.6, 1);
    expect(m.declinacion).toBeLessThan(-3.5);
    expect(m.declinacion).toBeGreaterThan(-4);
    expect(m.magnetico).toBe(280);
    expect(m.millas).toBe(75);
    expect(rumboEscrito(m.magnetico)).toBe("280°");
  });

  it("de Pettirossi a Encarnación: 143° verdaderos, 16° W, 159° magnéticos y 150 NM", () => {
    /*
     * A mano. SGAS 25,2402 S 57,5192 W; SGEN 27,2275 S 55,8376 W.
     * Latitud media −26,234°, su coseno 0,8970.
     * Norte: −1,9874° = −119,2'. Este: +1,6816° × 0,8970 = +1,5085° = +90,5'.
     * Verdadero: atan2(90,5; −119,2) = 142,8°. Distancia: √(119,2² + 90,5²) = 149,7'.
     * Declinación en el punto medio, 26,23 S 56,68 W, en 2026,93: 15,9° W.
     * 142,8 + 15,9 = 158,7 → 159°. Con la de la salida, 15,7° W, saldría 158°:
     * el PHAK pide la isógona más cercana a la ruta (p. 16-20), no la del campo.
     */
    const sgas = origen("sgas");
    const sgen = origen("sgen");
    const m = medirLaRuta(sgas, sgen, ANO);
    expect(m.verdadero).toBeCloseTo(142.8, 1);
    // La del punto medio exacto, no la de la salida.
    expect(m.declinacion).toBeCloseTo(declinacion((sgas.lat + sgen.lat) / 2, (sgas.lon + sgen.lon) / 2, ANO), 9);
    expect(Math.abs(m.declinacion - declinacion(sgas.lat, sgas.lon, ANO))).toBeGreaterThan(0.1);
    expect(m.declinacion).toBeCloseTo(-15.9, 1);
    expect(m.magnetico).toBe(159);
    expect(m.millas).toBe(150);
  });

  it("un grado de latitud son sesenta millas, y el norte se escribe 360", () => {
    const m = medirLaRuta({ lat: -26, lon: -57 }, { lat: -25, lon: -57 }, ANO);
    expect(m.verdadero).toBeCloseTo(0, 6);
    expect(m.millas).toBe(60);
    // Con la declinación al oeste el magnético queda al este del norte, y nunca «000°».
    const n = medirLaRuta({ lat: 28, lon: -15 }, { lat: 29, lon: -15.07 }, ANO);
    expect(n.magnetico).toBeGreaterThan(0);
    expect(rumboEscrito(n.magnetico)).toMatch(/^\d{3}°$/);
    expect(rumboEscrito(5)).toBe("005°");
  });

  it("la vuelta es la recíproca: 180° más, con la misma distancia (PHAK p. 16-5)", () => {
    const ida = medirLaRuta(origen("gcfv"), origen("gcrr"), ANO);
    const vuelta = medirLaRuta(origen("gcrr"), origen("gcfv"), ANO);
    expect((vuelta.verdadero - ida.verdadero + 360) % 360).toBeCloseTo(180, 6);
    expect(vuelta.millas).toBe(ida.millas);
    // A mano, de Fuerteventura a Lanzarote: 24,7° verdaderos y 32,6'.
    expect(ida.verdadero).toBeCloseTo(24.7, 1);
    expect(ida.millas).toBe(33);
  });

  it("una rayita cada diez millas, sin la del final", () => {
    expect(rayitasDe(75.06)).toHaveLength(7);
    expect(rayitasDe(9)).toHaveLength(0);
    expect(rayitasDe(20.2)).toHaveLength(1);
    expect(rayitasDe(75.06)[0]).toBeCloseTo(10 / 75.06, 9);
  });
});

describe("el trazo no se confunde con el toque", () => {
  it("un dedo que tiembla unos píxeles toca; uno que arrastra, traza", () => {
    expect(esTrazo(0, 0)).toBe(false);
    expect(esTrazo(3, 4)).toBe(false);
    expect(esTrazo(0, UMBRAL_DEL_TRAZO - 1)).toBe(false);
    expect(esTrazo(0, UMBRAL_DEL_TRAZO)).toBe(true);
    expect(esTrazo(-40, 25)).toBe(true);
    // Y el umbral no es tan grande que una línea corta no se pueda trazar: menos que los 22 px de media diana.
    expect(UMBRAL_DEL_TRAZO).toBeLessThan(DIANA);
  });

  it("el extremo se engancha al centro del campo a menos de media diana, y no más lejos", () => {
    const campos = [
      { id: "a", fx: 0.5, fy: 0.5 },
      { id: "b", fx: 0.8, fy: 0.2 },
    ];
    // Lienzo de 400 × 200: 20 px a la derecha de «a» se engancha; 23, no.
    expect(campoCercano(0.5 + 20 / 400, 0.5, campos, 400, 200)?.id).toBe("a");
    expect(campoCercano(0.5 + 23 / 400, 0.5, campos, 400, 200)).toBeNull();
    expect(campoCercano(0.8, 0.2 + 10 / 200, campos, 400, 200)?.id).toBe("b");
  });
});

describe("lo que se ve de la línea en cada peldaño", () => {
  it("la línea y sus rayitas en los cuatro; las cifras, solo desde Taguato", () => {
    expect(PELDANOS.map((p) => loQueSeVeDeLaTraza(p).rayitas)).toEqual([true, true, true, true]);
    expect(PELDANOS.map((p) => loQueSeVeDeLaTraza(p).cifras)).toEqual([false, false, true, true]);
  });

  it("la instructora lo cuenta en los tres de abajo, y con cifras solo donde las hay", () => {
    expect(PELDANOS.map(fraseDeLaTraza)).toEqual([
      "carta.traza.dibujo",
      "carta.traza.dibujo",
      "carta.traza.cifras",
      null,
    ]);
    // La de los peldaños sin cifras no dice un número: se oye sin leer y sin contar.
    expect(t("carta.traza.dibujo")).not.toMatch(/\d/);
  });

  it("sus frases, en castellano y en inglés, y en la lista de grabar con la voz de la instructora", () => {
    const frases = JSON.parse(fs.readFileSync("docs/voces/frases.json", "utf8")) as { id: string; voz: string; texto: string }[];
    for (const clave of ["carta.traza.dibujo", "carta.traza.cifras"] as const) {
      expect(hayTexto(clave), clave).toBe(true);
      expect(EN[clave], clave).toBeTruthy();
      const fila = frases.find((f) => f.id === clave);
      expect(fila, `${clave}: no está en frases.json`).toBeDefined();
      expect(fila?.voz).toBe("instructor");
      expect(fila?.texto).toBe(t(clave));
    }
    expect(hayTexto("carta.traza.borrar")).toBe(true);
    expect(EN["carta.traza.borrar"]).toBeTruthy();
  });
});

/**
 * **La puerta de la final estabilizada y la ida al aire del banco.**
 *
 * Con aire movido el piloto del banco llegaba a la puerta bajando a cinco o
 * seis metros por segundo y tocaba igual. Aquí: lo que cuenta como fallo, que
 * se va al aire con cualquiera de ellos, que no se va si la final empezó por
 * debajo de la puerta y que se queda en la tercera.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  FRUSTRADAS_POR_LA_PUERTA,
  fallosDeLaPuerta,
  seVaPorLaPuerta,
} from "./la-puerta-estabilizada.mjs";

/** Una puerta bien pasada: el JAZ 90 a su Vref más diez, en la senda y en el eje. */
const buena = {
  nudos: 128,
  vref: 118,
  flaps: 1,
  tren: 1,
  senda: 1.2,
  tolSenda: 5,
  eje: 3,
  tolEje: 45,
  rumbo: 1.4,
  baja: 3.6,
};
const reactor = { llevaFlaps: true, trenRetractil: true };

describe("la puerta de la final estabilizada", () => {
  it("bien pasada, sin fallos", () => {
    expect(fallosDeLaPuerta(buena, reactor)).toEqual([]);
  });

  it("de la Vref a la Vref más veinte, las dos puntas dentro", () => {
    expect(fallosDeLaPuerta({ ...buena, nudos: 118 }, reactor)).toEqual([]);
    expect(fallosDeLaPuerta({ ...buena, nudos: 138 }, reactor)).toEqual([]);
    expect(fallosDeLaPuerta({ ...buena, nudos: 117 }, reactor)).toEqual(["117 kt con Vref 118"]);
    // Lo de Gran Canaria con 03018G30KT: 144 de media con la Vref en 118.
    expect(fallosDeLaPuerta({ ...buena, nudos: 144 }, reactor)).toEqual(["144 kt con Vref 118"]);
  });

  it("mil pies por minuto como mucho, que son 5,08 m/s", () => {
    expect(fallosDeLaPuerta({ ...buena, baja: 5.08 }, reactor)).toEqual([]);
    // Lo de Los Rodeos con la capa de abajo saltando: 5,1 y 6,5.
    expect(fallosDeLaPuerta({ ...buena, baja: 5.1 }, reactor)).toEqual(["bajando a 5.1 m/s de media"]);
  });

  it("configurado, en la senda, en el eje y derecho", () => {
    expect(fallosDeLaPuerta({ ...buena, flaps: 0.66 }, reactor)).toEqual(["flaps 0.66"]);
    expect(fallosDeLaPuerta({ ...buena, tren: 0 }, reactor)).toEqual(["sin tren"]);
    expect(fallosDeLaPuerta({ ...buena, senda: -6 }, reactor)).toEqual(["-6 m de la senda (±5)"]);
    expect(fallosDeLaPuerta({ ...buena, eje: 50 }, reactor)).toEqual(["50 m del eje (±45)"]);
    expect(fallosDeLaPuerta({ ...buena, rumbo: 8.8 }, reactor)).toEqual(["8.8° cruzado"]);
  });

  it("sin flaps ni tren que sacar, no se le piden", () => {
    expect(fallosDeLaPuerta({ ...buena, flaps: 0, tren: 1 }, {})).toEqual([]);
    expect(fallosDeLaPuerta({ ...buena, tren: 0 }, { llevaFlaps: true })).toEqual([]);
  });
});

describe("la ida al aire del banco en la puerta", () => {
  it("se va con cualquier fallo, y sin fallos no", () => {
    expect(seVaPorLaPuerta({ fallos: [], empezoPorDebajo: false, yaSeFue: 0 })).toBe(false);
    expect(seVaPorLaPuerta({ fallos: ["bajando a 6.5 m/s de media"], empezoPorDebajo: false, yaSeFue: 0 })).toBe(
      true,
    );
  });

  it("no se va si la final empezó por debajo: aún sale del viraje desde la base", () => {
    expect(seVaPorLaPuerta({ fallos: ["12° cruzado"], empezoPorDebajo: true, yaSeFue: 0 })).toBe(false);
  });

  it("dos veces como mucho, y en la tercera se queda", () => {
    const f = { fallos: ["144 kt con Vref 118"], empezoPorDebajo: false };
    expect(seVaPorLaPuerta({ ...f, yaSeFue: 1 })).toBe(true);
    expect(seVaPorLaPuerta({ ...f, yaSeFue: FRUSTRADAS_POR_LA_PUERTA })).toBe(false);
  });

  it("viaja a la página como texto, sin nada de fuera", () => {
    const enLaPagina = new Function(`return ${seVaPorLaPuerta.toString()}`)();
    expect(enLaPagina({ fallos: ["x"], empezoPorDebajo: false, yaSeFue: 1 })).toBe(true);
    expect(enLaPagina({ fallos: ["x"], empezoPorDebajo: false, yaSeFue: 2 })).toBe(false);
    const fallos = new Function(`return ${fallosDeLaPuerta.toString()}`)();
    expect(fallos({ ...buena, baja: 6.5 }, reactor)).toEqual(["bajando a 6.5 m/s de media"]);
  });

  it("el banco la usa: decide en la puerta y lo dice en la comprobación", () => {
    const banco = readFileSync(new URL("./verificar-vuelo-entero.mjs", import.meta.url), "utf8");
    expect(banco).toContain("globalThis.__seVaPorLaPuerta({");
    expect(banco).toContain("fallosDeLaPuerta(p, vuelo.avion ?? {})");
    // Y el rumbo de la puerta es de media, como la velocidad y lo que baja.
    expect(banco).toMatch(/rumbo: \+\(\s*\(Math\.abs\(rumboReciente\.reduce/);
  });
});

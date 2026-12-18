/**
 * Cuándo sale el arco de agua (#143): las tres razones, leídas de lo guardado,
 * una vez cada una; y en un campo sin bomberos, ninguna.
 */

import { describe, expect, it } from "vitest";

import { camionesDeLaCategoria } from "../world/bomberos";
import { BOMBEROS, bomberosDe } from "../world/bomberos-publicados";
import {
  apuntarLaToma,
  BARRAS_DE_COMANDANTE,
  HORAS_DE_JUBILARSE,
  motivoDelArco,
  NADA_DEL_ARCO,
  quienLoCuenta,
  seJubila,
  type LoDelArco,
  type TomaDelArco,
} from "./arco-de-agua";

const HORA = 3600;

/** Una toma en un campo con bomberos, con pocas horas y una barra. */
const toma = (cambio: Partial<TomaDelArco> = {}): TomaDelArco => ({
  tipo: "jaz-90",
  salida: "gran-canaria",
  llegada: "tenerife-norte",
  segundos: 3 * HORA,
  barras: 1,
  hayBomberos: true,
  ...cambio,
});

/** Varias tomas seguidas: lo que sale en cada una y lo que queda guardado. */
function volar(tomas: readonly TomaDelArco[], desde: LoDelArco = NADA_DEL_ARCO) {
  let lo = desde;
  const salen = tomas.map((t) => {
    const m = motivoDelArco(lo, t);
    lo = apuntarLaToma(lo, t);
    return m;
  });
  return { salen, lo };
}

describe("el primer vuelo con un tipo", () => {
  it("la primera toma con un avión lo trae, y la segunda no", () => {
    const { salen } = volar([toma(), toma({ salida: "tenerife-norte" })]);
    expect(salen).toEqual(["tipo", null]);
  });

  it("otro tipo, otra vez", () => {
    const { salen } = volar([toma(), toma({ tipo: "jaz-120" }), toma()]);
    expect(salen).toEqual(["tipo", "tipo", null]);
  });

  it("en un campo sin bomberos no sale, y el tipo ya no es nuevo", () => {
    const { salen } = volar([
      toma({ hayBomberos: false, salida: "concepcion", llegada: "concepcion" }),
      toma({ salida: "concepcion", llegada: "pettirossi" }),
    ]);
    // La segunda ya no es la primera con ese avión: es una ruta nueva.
    expect(salen).toEqual([null, "ruta"]);
  });
});

describe("la primera vez de una ruta", () => {
  it("un destino nuevo con ese avión, una vez", () => {
    const primero = apuntarLaToma(NADA_DEL_ARCO, toma());
    const { salen } = volar(
      [
        toma({ llegada: "lanzarote" }),
        toma({ llegada: "lanzarote" }),
        toma({ salida: "lanzarote", llegada: "gran-canaria" }),
      ],
      primero,
    );
    expect(salen).toEqual(["ruta", null, "ruta"]);
  });

  it("el mismo destino con otro avión es otra ruta, pero sale por el tipo", () => {
    const { salen, lo } = volar([toma(), toma({ tipo: "jaz-60" })]);
    expect(salen).toEqual(["tipo", "tipo"]);
    // Y queda apuntada: la próxima con el JAZ 60 a Los Rodeos ya no es nueva.
    expect(motivoDelArco(lo, toma({ tipo: "jaz-60" }))).toBeNull();
  });

  it("dar vueltas en el mismo campo no es una ruta", () => {
    const primero = apuntarLaToma(NADA_DEL_ARCO, toma());
    const circuito = toma({ salida: "tenerife-norte", llegada: "tenerife-norte" });
    expect(motivoDelArco(primero, circuito)).toBeNull();
    expect(apuntarLaToma(primero, circuito).rutas).toEqual(primero.rutas);
  });

  it("sin saber de dónde salió, tampoco", () => {
    const primero = apuntarLaToma(NADA_DEL_ARCO, toma());
    expect(motivoDelArco(primero, toma({ salida: "", llegada: "lanzarote" }))).toBeNull();
  });
});

describe("el último aterrizaje de un comandante que se jubila", () => {
  const veterano = apuntarLaToma(NADA_DEL_ARCO, toma());
  const conHoras = (horas: number, barras = BARRAS_DE_COMANDANTE): TomaDelArco =>
    toma({ salida: "tenerife-norte", segundos: horas * HORA, barras });

  it("a las ciento cincuenta horas, con las cuatro barras", () => {
    expect(HORAS_DE_JUBILARSE).toBe(150);
    expect(motivoDelArco(veterano, conHoras(149.99))).toBeNull();
    expect(motivoDelArco(veterano, conHoras(150))).toBe("jubilacion");
  });

  it("sin las cuatro barras no se jubila un comandante", () => {
    expect(seJubila(200 * HORA, 3)).toBe(false);
    expect(motivoDelArco(veterano, conHoras(200, 3))).toBeNull();
  });

  it("una vez, y no se repite", () => {
    const { salen } = volar([conHoras(150), conHoras(151), conHoras(300)], veterano);
    expect(salen).toEqual(["jubilacion", null, null]);
  });

  it("espera a un campo con bomberos, que es donde lo despiden", () => {
    const { salen } = volar(
      [
        toma({ salida: "tenerife-norte", llegada: "concepcion", segundos: 150 * HORA, barras: 4, hayBomberos: false }),
        toma({ salida: "concepcion", llegada: "pettirossi", segundos: 151 * HORA, barras: 4 }),
      ],
      veterano,
    );
    expect(salen).toEqual([null, "jubilacion"]);
  });

  it("le gana al tipo y a la ruta si coinciden, y lo demás se apunta igual", () => {
    const { salen, lo } = volar([toma({ tipo: "jaz-120", llegada: "lanzarote", segundos: 150 * HORA, barras: 4 })]);
    expect(salen).toEqual(["jubilacion"]);
    expect(lo.tipos).toContain("jaz-120");
    expect(lo.rutas).toContain("jaz-120>lanzarote");
    expect(lo.jubilado).toBe(true);
  });
});

describe("en un campo sin bomberos no sale", () => {
  it("los campos sin servicio del AIP no tienen camión que haga el arco", () => {
    const sinServicio = Object.keys(BOMBEROS).filter((oaci) => camionesDeLaCategoria(bomberosDe(oaci) ?? 0) === 0);
    // Concepción, Pilar, Mariscal Estigarribia, Ayolas y la granja.
    expect(sinServicio.sort()).toEqual(["SGAY", "SGCO", "SGME", "SGOG", "SGPI"]);
    // Y ahí no sale ni con todo a favor: tipo nuevo, ruta nueva y horas de sobra.
    expect(motivoDelArco(NADA_DEL_ARCO, toma({ hayBomberos: false, segundos: 500 * HORA, barras: 4 }))).toBeNull();
  });
});

describe("quién lo cuenta", () => {
  it("con pasaje, la comandante por la megafonía, en los cuatro peldaños", () => {
    expect(quienLoCuenta("tipo", true, false)).toEqual({ quien: "comandante", clave: "arco.comandante.tipo" });
    expect(quienLoCuenta("jubilacion", true, true)?.quien).toBe("comandante");
  });

  it("sin pasaje, la instructora abajo; en el peldaño de cabina, nadie", () => {
    expect(quienLoCuenta("ruta", false, true)).toEqual({ quien: "instructora", clave: "arco.instructora.ruta" });
    expect(quienLoCuenta("ruta", false, false)).toBeNull();
  });
});

/**
 * El indicativo del otro avión: que cambie, y que sea de donde dice ser.
 *
 * Estaba escrito a mano en las cinco frases de la radio —«Zulu Papa Alfa Bravo
 * Charlie»—, así que en cada vuelo y en cada aeropuerto era el mismo avión. Se
 * vio jugando: «hay unas pocas frases y en cada vuelo dice lo mismo».
 *
 * Y de propina, ZP- es la matrícula de Paraguay: en Tenerife te acompañaba
 * siempre un avión paraguayo.
 */

import { describe, expect, it } from "vitest";
import { AIRCRAFT } from "./aircraft";
import { AERONAVES } from "./aeronaves";
import { modeloPorId } from "./flota";
import torre from "../../data/voces/torre/manifiesto.json";
import torreCanarias from "../../data/voces/torre-canarias/manifiesto.json";
import instructora from "../../data/voces/instructor/manifiesto.json";
import { recetaDe, type Manifiesto } from "../audio/banco-de-voz";
import {
  calleDicha,
  calleEnPiezas,
  FONETICO,
  matriculaDe,
  metrosDichos,
  metrosEnPiezas,
  pistaEnPiezas,
  prefijoDe,
  rellenoDe,
  sortearIndicativo,
  vientoEnPiezas,
} from "./matricula";

/** Un azar de mentira, para que lo que monta se pueda comprobar. */
const fijo = (...xs: number[]) => {
  let i = 0;
  return () => xs[i++ % xs.length]!;
};

describe("la matrícula es la del país del aeródromo", () => {
  it("en Paraguay, ZP", () => {
    expect(prefijoDe("SGAS")).toBe("ZP");
    expect(prefijoDe("SGES")).toBe("ZP");
  });

  it("y en España, EC, tanto en Canarias como en la península", () => {
    expect(prefijoDe("GCXO")).toBe("EC");
    expect(prefijoDe("GCLP")).toBe("EC");
    expect(prefijoDe("LECU")).toBe("EC");
  });

  /*
   * Un campo inventado —Yvytu Rape no tiene indicativo OACI— es del país del
   * juego. Es la misma regla que usa `hablaDe` y por el mismo motivo.
   */
  it("y un campo sin indicativo es del país del juego", () => {
    expect(prefijoDe(null)).toBe("ZP");
    expect(prefijoDe(undefined)).toBe("ZP");
    expect(prefijoDe("")).toBe("ZP");
  });
});

describe("el indicativo se monta letra a letra", () => {
  it("empieza por el prefijo del país, dicho en alfabeto", () => {
    const i = sortearIndicativo("SGAS", fijo(0));
    expect(i.letras.slice(0, 2)).toEqual(["zulu", "papa"]);
    expect(i.dicho.startsWith("Zulu Papa ")).toBe(true);
    expect(i.matricula.startsWith("ZP-")).toBe(true);
  });

  it("y en Canarias empieza por Echo Charlie", () => {
    const i = sortearIndicativo("GCXO", fijo(0));
    expect(i.letras.slice(0, 2)).toEqual(["echo", "charlie"]);
    expect(i.matricula.startsWith("EC-")).toBe(true);
  });

  it("y son cinco letras, como una matrícula de verdad", () => {
    const i = sortearIndicativo("SGAS", fijo(0.1, 0.5, 0.9));
    expect(i.letras).toHaveLength(5);
    expect(i.matricula).toMatch(/^[A-Z]{2}-[A-Z]{3}$/);
    expect(i.dicho.split(" ").filter(Boolean)).toHaveLength(5);
  });

  /*
   * Y **cambia**, que es de lo que iba todo esto. Con el azar de verdad, cien
   * sorteos no pueden dar uno solo.
   */
  it("y cambia de un vuelo a otro", () => {
    const vistos = new Set<string>();
    for (let n = 0; n < 100; n++)
      vistos.add(sortearIndicativo("SGAS").matricula);
    expect(vistos.size).toBeGreaterThan(20);
  });

  /*
   * El relleno es lo que hace que veintiséis piezas de una sílaba cubran todos
   * los indicativos posibles. Los nombres de los huecos tienen que ser los
   * mismos que use la receta del pack de voz.
   */
  it("y el relleno nombra las cinco piezas del alfabeto", () => {
    const i = sortearIndicativo("GCXO", fijo(0));
    const r = rellenoDe(i);
    expect(Object.keys(r)).toEqual(["c1", "c2", "c3", "c4", "c5"]);
    expect(r.c1).toBe("fonetico.echo");
    expect(r.c2).toBe("fonetico.charlie");
    for (const pieza of Object.values(r))
      expect(pieza.startsWith("fonetico.")).toBe(true);
  });

  it("y el alfabeto está entero y sin repetidos", () => {
    expect(FONETICO).toHaveLength(26);
    expect(new Set(FONETICO).size).toBe(26);
  });
});

/**
 * Y **tu** avión, que no se sortea: lleva su matrícula pintada.
 *
 * «Al menos una matrícula para cada avión.» Es lo que hace que la radio deje de
 * ser ruido de fondo: cuando dicen tu nombre, te están hablando a vos.
 */
describe("la matrícula de tu avión", () => {
  it("es fija y del país de la flota", () => {
    for (const a of AERONAVES) {
      const i = matriculaDe(a.id);
      expect(i.matricula).toMatch(/^ZP-[A-Z]{3}$/);
      expect(i.letras).toHaveLength(5);
      expect(i.letras.slice(0, 2)).toEqual(["zulu", "papa"]);
    }
  });

  it("y cada avión tiene la suya, sin repetir", () => {
    const todas = AERONAVES.map((a) => matriculaDe(a.id).matricula);
    expect(new Set(todas).size).toBe(AERONAVES.length);
  });

  /*
   * Y **no cambia al cruzar una frontera**, que es como funciona una matrícula
   * de verdad: en Tenerife te llaman «Zulu Papa…» y está bien.
   */
  it("y no cambia por volar en Canarias", () => {
    expect(matriculaDe("jaz-120", "GCXO").matricula).toBe(
      matriculaDe("jaz-120", "SGAS").matricula,
    );
  });

  it("y el Yvága es el ZP-YVA", () => {
    const i = matriculaDe("jaz-120");
    expect(i.matricula).toBe("ZP-YVA");
    expect(i.dicho).toBe("Zulu Papa Yankee Victor Alfa");
  });

  /*
   * **Y sus tres letras son de su nombre**, en orden: es la regla de la tabla,
   * y la que no miraba nadie. Un avión que llega a la flota sin su fila en
   * `MATRICULAS` no rompía nada —salía el «ZP-AAA» del sorteo, que pasa por
   * matrícula del país— y así estuvo el UH-1H en desarrollo (enmienda H299
   * del ADR 0026).
   */
  it("y sus tres letras salen de su nombre de la flota, en orden", () => {
    const letras = (s: string): string =>
      s
        .normalize("NFD")
        .replace(/[^A-Za-z]/g, "")
        .toUpperCase();
    for (const a of AERONAVES) {
      const nombre = letras(modeloPorId(a.id)!.nombre);
      let desde = 0;
      for (const c of matriculaDe(a.id).matricula.slice(3)) {
        const i = nombre.indexOf(c, desde);
        expect(i, `${a.id}: ${matriculaDe(a.id).matricula} no sale de ${nombre}`).toBeGreaterThanOrEqual(0);
        desde = i + 1;
      }
    }
  });

  it("y el Chahã, el helicóptero de relojes, es el ZP-CHA", () => {
    const i = matriculaDe("uh-1h", "GCXO");
    expect(i.matricula).toBe("ZP-CHA");
    expect(i.dicho).toBe("Zulu Papa Charlie Hotel Alfa");
  });
});

/**
 * El número de pista, que es lo primero que un piloto lee en su vida.
 */
describe("la pista, dicha por radio", () => {
  it("se dice cifra a cifra, como está pintada", () => {
    const p = pistaEnPiezas("03");
    expect(p?.dicho).toBe("zero three");
    expect(p?.relleno).toEqual({ r1: "cifra.0", r2: "cifra.3" });
    expect(p?.sufijo).toBe("");
  });

  it("y una de una cifra lleva su cero delante", () => {
    expect(pistaEnPiezas("7")?.dicho).toBe("zero seven");
  });

  /*
   * Y «niner», que por una radio con ruido «nine» y «five» se confunden —y en
   * alemán *nein* es que no—. Es de las cosas que suenan a capricho hasta que
   * se sabe por qué.
   */
  it("y el nueve se dice niner", () => {
    expect(pistaEnPiezas("09")?.dicho).toBe("zero niner");
  });

  /*
   * Y el lado, donde hay paralelas: en Gran Canaria, decir «zero three» a secas
   * es no decir cuál de las dos.
   */
  it("y donde hay dos paralelas, de qué lado", () => {
    const p = pistaEnPiezas("03L");
    expect(p?.dicho).toBe("zero three left");
    expect(p?.sufijo).toBe(".L");
    expect(pistaEnPiezas("21R")?.dicho).toBe("two one right");
  });

  it("y lo que no es un número de pista no se inventa", () => {
    expect(pistaEnPiezas(null)).toBe(null);
    expect(pistaEnPiezas("")).toBe(null);
    expect(pistaEnPiezas("ABC")).toBe(null);
  });
});

/*
 * **El viento de la autorización**, como lo da una torre: cifra a cifra, en
 * magnéticos, a la decena, y «calm» cuando no hay.
 */
describe("el viento de la torre", () => {
  it("en magnéticos y a la decena: 050 verdadero con trece al oeste es 060", () => {
    const v = vientoEnPiezas(50, 12, 13);
    expect(v.dicho).toBe("wind zero six zero degrees, one two knots");
    expect(v.relleno.split(" ")).toEqual([
      "viento.wind",
      "cifra.0",
      "cifra.6",
      "cifra.0",
      "viento.degrees",
      "cifra.1",
      "cifra.2",
      "viento.knots",
    ]);
  });

  it("el norte es 360, no 000", () => {
    expect(vientoEnPiezas(358, 8, 0).dicho).toBe(
      "wind three six zero degrees, eight knots",
    );
  });

  it("y el nueve es «niner», como en toda radio", () => {
    expect(vientoEnPiezas(90, 9, 0).dicho).toBe(
      "wind zero niner zero degrees, niner knots",
    );
  });

  it("sin viento, «wind calm»", () => {
    const v = vientoEnPiezas(null, 0, 13);
    expect(v.dicho).toBe("wind calm");
    expect(v.relleno).toBe("viento.wind viento.calm");
  });

  it("y sin dirección fija, «variable» y la fuerza", () => {
    expect(vientoEnPiezas(null, 3, 0).dicho).toBe(
      "wind variable, three knots",
    );
  });

  it("y con las piezas grabadas en las dos torres, que se llaman igual", () => {
    // Cada pieza del relleno tiene que estar en el pack de las dos torres:
    // el hueco no sabe qué torre habla.
    for (const pack of [torre, torreCanarias]) {
      const hay = new Set(Object.keys(pack.piezas));
      for (const v of [
        vientoEnPiezas(40, 15, 4),
        vientoEnPiezas(null, 0, 0),
        vientoEnPiezas(null, 3, 0),
      ])
        for (const p of v.relleno.split(" "))
          expect(hay.has(p), `${pack.voz}: ${p}`).toBe(true);
    }
  });
});

/*
 * **Y la instructora la presenta al empezar**: «Nuestro avión es Zulu Papa
 * Alfa Romeo India. Así nos llama la torre». Con las letras en su voz, para
 * los seis aviones: una matrícula que no se monta la diría la voz del
 * navegador, que es otra persona. Ver `presentarLaMatricula` en `game.ts`.
 */
describe("nuestra matrícula, dicha por la instructora", () => {
  it("se monta grabada para los seis aviones", () => {
    for (const a of AIRCRAFT) {
      const yo = matriculaDe(a.id);
      expect(
        recetaDe(instructora as Manifiesto, "vuelo.nuestroAvion", rellenoDe(yo)),
        `${a.id} ${yo.matricula}`,
      ).not.toBeNull();
    }
  });

  it("y con cualquier matrícula sorteada, también", () => {
    for (let i = 0; i < 26; i++) {
      const yo = sortearIndicativo("GCXO", fijo(i / 26, ((i * 7) % 26) / 26));
      expect(
        recetaDe(instructora as Manifiesto, "vuelo.nuestroAvion", rellenoDe(yo)),
        yo.matricula,
      ).not.toBeNull();
    }
  });
});

describe("la intersección y la pista que queda, como las dice la torre", () => {
  it("nombra la calle con el alfabeto y las cifras una a una", () => {
    expect(calleDicha("A")).toBe("Alfa");
    expect(calleDicha("E-2")).toBe("Echo two");
    expect(calleDicha("b9")).toBe("Bravo niner");
    expect(calleDicha(null)).toBeNull();
    expect(calleDicha("  ")).toBeNull();
  });

  it("redondea a la baja a la centena y dice los miles y los cientos", () => {
    expect(metrosDichos(1234)).toBe("one thousand two hundred");
    expect(metrosDichos(2948)).toBe("two thousand niner hundred");
    expect(metrosDichos(3000)).toBe("three thousand");
    expect(metrosDichos(807)).toBe("eight hundred");
  });

  it("y lo mismo en piezas de la torre, para su hueco", () => {
    expect(calleEnPiezas("E-2")).toBe("fonetico.echo cifra.2");
    expect(calleEnPiezas("b9")).toBe("fonetico.bravo cifra.9");
    expect(calleEnPiezas(null)).toBeNull();
    expect(metrosEnPiezas(2948)).toBe("cifra.2 metros.thousand cifra.9 metros.hundred");
    expect(metrosEnPiezas(3000)).toBe("cifra.3 metros.thousand");
    expect(metrosEnPiezas(807)).toBe("cifra.8 metros.hundred");
    expect(metrosEnPiezas(40)).toBeNull();
  });

  /*
   * **Y las recetas montan con esos huecos**, en las dos torres. Las piezas
   * nuevas todavía no están grabadas, así que el manifiesto se hace aquí con
   * las piezas que nombran las recetas: lo que se comprueba es que los huecos
   * se llaman como los rellena el juego —`{calle}`, `{metros}`, la pista y la
   * matrícula— y que la frase sale en el orden de la fraseología.
   */
  it("y las recetas de la torre montan la oferta y la TORA con esos huecos", () => {
    const fs = (
      globalThis as unknown as { process: { getBuiltinModule(n: string): unknown } }
    ).process.getBuiltinModule("node:fs") as { readFileSync(r: string, c: string): string };
    for (const [voz, k] of [
      ["torre", "torre"],
      ["torre-canarias", "torre.canario"],
    ] as const) {
      const recetas = JSON.parse(fs.readFileSync(`crudo/${voz}/recetas.json`, "utf8")) as Record<
        string,
        string[]
      >;
      const piezas: Record<string, { ms: number }> = {};
      for (const r of Object.values(recetas))
        for (const p of r) if (!p.startsWith("{")) piezas[p] = { ms: 100 };
      for (const p of [
        ...FONETICO.map((l) => `fonetico.${l}`),
        ...Array.from({ length: 10 }, (_, i) => `cifra.${i}`),
        "metros.thousand",
        "metros.hundred",
      ])
        piezas[p] = { ms: 100 };
      const m: Manifiesto = { version: 1, voz, idioma: "en", piezas, recetas };
      const pista = pistaEnPiezas("19")!;
      const relleno = {
        ...rellenoDe(sortearIndicativo("SGAS", fijo(0))),
        ...pista.relleno,
        calle: calleEnPiezas("A")!,
        metros: metrosEnPiezas(2948)!,
      };
      expect(recetaDe(m, `${k}.ofreceInterseccion`, relleno)?.slice(5)).toEqual([
        `${k}.solo.adviseAbleToDepart`,
        "cifra.1",
        "cifra.9",
        `${k}.solo.intersection`,
        "fonetico.alfa",
      ]);
      expect(recetaDe(m, `${k}.tora`, relleno)?.slice(5)).toEqual([
        `${k}.solo.toraRunway`,
        "cifra.1",
        "cifra.9",
        `${k}.solo.fromIntersection`,
        "fonetico.alfa",
        "cifra.2",
        "metros.thousand",
        "cifra.9",
        "metros.hundred",
        `${k}.solo.metres`,
      ]);
      expect(recetaDe(m, `${k}.tora.L`, relleno)).toContain("lado.left");
    }
  });
});

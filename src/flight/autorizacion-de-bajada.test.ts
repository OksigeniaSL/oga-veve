/**
 * **La bajada no se queda callada** (H184): al empezar a bajar hacia el
 * destino, el control da la autorización de descenso con la altitud del punto
 * de final y el QNH del destino, quien vuela la colaciona con su distintivo al
 * final, y al pasar la altitud de transición la instructora lo cuenta en
 * Taguató. En ese orden y cada cosa por su voz.
 *
 * Lo que se comprueba va **copiado aquí de su fuente** y no importado:
 *
 * - El QNH en la primera autorización por debajo del nivel de transición:
 *   SERA.8015(eb)(3). Redondeado al hectopascal de abajo: AIP España, ENR
 *   1.7-1 (AMDT 413/26); DINAC R11, apéndice 9, 6.3 f) 2).
 * - Cifra a cifra, «QNH uno cero uno cero», y la altitud en millares y
 *   centenas, «tres mil cuatro cientos»: DINAC R10, vol. II, 5.2.1.4.1.1.
 * - La colación de reglajes e instrucciones de nivel: SERA.8015(e)(1)(iii);
 *   DINAC R11, 3.7.3.1 c); lo colacionado primero y el distintivo al final,
 *   R10, 5.2.1.9.2.2.
 * - La altitud de transición: 6000 ft en Canarias (ENR 1.7-1; AD 2.17 de
 *   GCLA, AD 2-GCLA-8) y 3000 ft en Paraguay (SGAS AD 2.1-17).
 */
import { describe, expect, it } from "vitest";
import juego from "../game.ts?raw";
import { comoSeDiceAqui, hablaDe } from "../i18n/habla";
import { ES_PY } from "../i18n/es-PY";
import { EN } from "../i18n/en";
import { TIEMPO_DE_CASA } from "../world/meteo";
import { scenarioById } from "../world/scenarios";
import { altitudDeTransicion } from "./autorizacion-de-altitud";
import {
  AUTORIZACION_DE_BAJADA,
  BajadaHablada,
  COLACION_DE_BAJADA,
  altitudEnPies,
  autorizacionDeBajada,
  piesAutorizados,
  qnhEnRadio,
} from "./autorizacion-de-bajada";
import { relevoEnFraseologia } from "./relevo-de-frecuencia";

/** Node, que las pruebas corren en él: el proyecto no lleva sus tipos. Como en `ui/ilustraciones.test.ts`. */
const { readFileSync } = (
  globalThis as unknown as {
    process: { getBuiltinModule(nombre: string): unknown };
  }
).process.getBuiltinModule("node:fs") as { readFileSync(ruta: string, cod: string): string };

const LETRAS = { c1: "fonetico.zulu", c2: "fonetico.papa", c3: "fonetico.alfa", c4: "fonetico.romeo", c5: "fonetico.sierra" };
const YO = "Zulu Papa Alfa Romeo Sierra";
const PIE = 0.3048;

describe("la altitud y el QNH, como se dicen por radio", () => {
  it("la altitud en millares y centenas, con «feet» detrás", () => {
    expect(altitudEnPies(2100)).toEqual({
      dicho: "two thousand one hundred feet",
      piezas: "altura.miles.2 altura.cientos.1 altura.feet",
    });
    expect(altitudEnPies(6000)?.dicho).toBe("six thousand feet");
    expect(altitudEnPies(3400)?.dicho).toBe("three thousand four hundred feet");
    expect(altitudEnPies(800)?.dicho).toBe("eight hundred feet");
    expect(altitudEnPies(9900)?.dicho).toBe("niner thousand niner hundred feet");
  });

  it("un número que no se puede montar con lo grabado no se dice", () => {
    expect(altitudEnPies(2150)).toBeNull();
    expect(altitudEnPies(10000)).toBeNull();
    expect(altitudEnPies(0)).toBeNull();
  });

  it("el QNH redondeado al hectopascal de abajo y cifra a cifra", () => {
    expect(qnhEnRadio(1018.7)).toEqual({
      cifra: "1018",
      dicho: "QNH one zero one eight",
      piezas: "reglaje.qnh cifra.1 cifra.0 cifra.1 cifra.8",
    });
    expect(qnhEnRadio(998.2)?.dicho).toBe("QNH niner niner eight");
    expect(qnhEnRadio(Number.NaN)).toBeNull();
  });

  it("la altitud autorizada es la del punto de final, subida al centenar como la ventanilla", () => {
    expect(piesAutorizados(610, PIE)).toBe(2100);
    expect(piesAutorizados(1828.8, PIE)).toBe(6000);
  });
});

describe("en una bajada de un trayecto del juego, de Los Rodeos a La Palma (H184)", () => {
  const laPalma = scenarioById("la-palma");
  // El parte del destino, o el de casa si no lo tiene, como en el juego.
  const qnh = (laPalma.meteo ?? TIEMPO_DE_CASA).qnh;
  const transicion = altitudDeTransicion("GCLA");

  /** Lo que se dice en la bajada, en orden y con su voz, volándola de FL150 a la final. */
  function bajar(peldano: "numeric" | "pictorial"): { voz: string; dice: string }[] {
    const dicho: { voz: string; dice: string }[] = [];
    const bajada = new BajadaHablada();
    const plan = {};
    // El punto de descenso.
    if (bajada.alPuntoDeDescenso(plan) && relevoEnFraseologia(peldano)) {
      const a = autorizacionDeBajada(piesAutorizados(640, PIE), qnh, YO, LETRAS);
      if (a) {
        bajada.autorizar();
        dicho.push({ voz: comoSeDiceAqui(AUTORIZACION_DE_BAJADA, hablaDe(laPalma.aerodrome?.id)), dice: a.dicho });
        dicho.push({ voz: COLACION_DE_BAJADA, dice: a.colacion.dicho });
      }
    }
    // La bajada, de 15 000 ft a 2 100 ft, y otro T/D del mismo plan por el camino.
    for (let pies = 15000; pies >= 2100; pies -= 50) {
      if (pies === 9000) expect(bajada.alPuntoDeDescenso(plan)).toBe(false);
      if (bajada.paso({ pies, transicion, bajando: true }) === "transicion")
        dicho.push({ voz: "instructor", dice: `transición a ${pies} ft` });
    }
    return dicho;
  }

  it("de Taguató para arriba: la autorización con su QNH por la torre de Canarias, la colación y la transición, en ese orden", () => {
    const dicho = bajar("numeric");
    expect(dicho.map((d) => d.voz)).toEqual(["torre.canario.descendTo", "piloto.colacionBajada", "instructor"]);
    const q = qnhEnRadio(qnh)!;
    expect(dicho[0]!.dice).toBe(`${YO}, descend to altitude two thousand one hundred feet, ${q.dicho}`);
    // Lo colacionado primero y el distintivo al final.
    expect(dicho[1]!.dice).toBe(`descend to altitude two thousand one hundred feet, ${q.dicho}, ${YO}`);
    // Y la transición, al cruzar los 6000 ft bajando, una sola vez.
    expect(dicho[2]!.dice).toBe("transición a 6000 ft");
  });

  it("en los dos de abajo no hay autorización por radio, ni transición que contar", () => {
    expect(bajar("pictorial")).toEqual([]);
  });

  it("la tira lleva la altitud y el QNH escritos con cifras, y el relleno, sus piezas", () => {
    const a = autorizacionDeBajada(2100, 1018.4, YO, LETRAS)!;
    expect(a.texto).toBe(`${YO}, descend to altitude 2100 feet, QNH 1018`);
    expect(a.colacion.texto).toBe(`Descend to altitude 2100 feet, QNH 1018, ${YO}`);
    expect(a.relleno).toMatchObject({ ...LETRAS, altura: "altura.miles.2 altura.cientos.1 altura.feet" });
    expect(a.colacion.relleno.qnh).toBe("reglaje.qnh cifra.1 cifra.0 cifra.1 cifra.8");
  });

  it("sin haber dado la autorización no se cuenta la transición, y un plan nuevo es otra bajada", () => {
    const b = new BajadaHablada();
    expect(b.alPuntoDeDescenso({})).toBe(true);
    expect(b.paso({ pies: 7000, transicion: 6000, bajando: true })).toBeNull();
    expect(b.paso({ pies: 5000, transicion: 6000, bajando: true })).toBeNull();
    const otro = {};
    expect(b.alPuntoDeDescenso(otro)).toBe(true);
    b.autorizar();
    // Empezar ya por debajo no es pasarla.
    expect(b.paso({ pies: 5000, transicion: 6000, bajando: true })).toBeNull();
    expect(b.paso({ pies: 2500, transicion: 3000, bajando: true })).toBeNull();
  });
});

describe("y en el juego", () => {
  /** El cuerpo de un método de `game.ts`, de su firma a la llave que lo cierra. */
  function cuerpoDe(firma: RegExp): string {
    const m = firma.exec(juego);
    if (!m) return "";
    let hondo = 0;
    const desde = juego.indexOf("{", m.index + m[0].length - 1);
    for (let i = desde; i < juego.length; i++) {
      if (juego[i] === "{") hondo++;
      else if (juego[i] === "}" && --hondo === 0) return juego.slice(desde, i + 1);
    }
    return "";
  }

  it("el punto de descenso da la autorización, detrás de poner la ventanilla", () => {
    const td = juego.slice(juego.indexOf('this.hechos.on("puntoDeDescenso"'));
    const ventanilla = td.indexOf("this.ponerLaVentanillaParaBajar();");
    expect(ventanilla).toBeGreaterThan(0);
    expect(td.indexOf("this.autorizarLaBajada();")).toBeGreaterThan(ventanilla);
  });

  it("la autorización la dice la torre, la colación quien vuela y la explicación la instructora, en ese orden", () => {
    const a = cuerpoDe(/private autorizarLaBajada\(\): void /);
    expect(a).toMatch(/relevoEnFraseologia\(this\.tier\.instruments\)/);
    const torre = a.indexOf("this.torre.decir(");
    const colacion = a.indexOf("this.quienVuela.decir(");
    const instructora = a.indexOf("this.decirLoGrabado(");
    expect(torre).toBeGreaterThan(0);
    expect(colacion).toBeGreaterThan(torre);
    expect(instructora).toBeGreaterThan(colacion);
    // Las tres, solo con su grabación: las dos de la radio, y la de la instructora con lo que nombra a la vista.
    expect(a.match(/this\.instructor\.vozDe\(/g)?.length).toBe(2);
  });

  it("la transición la vigila cada paso de la ventanilla, y la cuenta la instructora en el peldaño de las cifras", () => {
    expect(cuerpoDe(/private atenderALaVentanilla\(\): void /)).toContain("this.vigilarLaTransicion(pies);");
    const t = cuerpoDe(/private vigilarLaTransicion\(pies: number\): void /);
    expect(t).toMatch(/canalesDe\(this\.tier\.avisos\)\.cifra/);
    expect(t).toMatch(/laInstructoraLoExplica\(this\.tier\.avisos\)/);
    expect(t).toContain('this.decirLoGrabado("vuelo.altitudDeTransicion")');
  });

  it("lo de la instructora tiene su texto en castellano y en inglés, y las piezas nuevas están en la lista de grabar", () => {
    for (const k of ["vuelo.radio.bajadaConQnh", "vuelo.altitudDeTransicion"] as const) {
      expect(ES_PY[k]).toMatch(/QNH/);
      expect(EN[k]).toMatch(/QNH/);
    }
    const lista = readFileSync("scripts/frases-para-grabar.mjs", "utf8");
    for (const id of [
      "torre.solo.descendToAltitude",
      "torre.canario.solo.descendToAltitude",
      "piloto.solo.descendToAltitude",
      "altura.miles.",
      "altura.cientos.",
      '"altura.feet"',
      '"reglaje.qnh"',
    ])
      expect(lista).toContain(id);
  });
});

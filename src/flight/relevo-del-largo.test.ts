/**
 * **El relevo de los pilotos en el vuelo largo** (#95, H208): pasa donde es verdad,
 * una vez, con sus palabras y con una sola voz, y en ningún otro vuelo.
 *
 * Desde el asiento de Ara la cabina de mando no se ve ni se oye, y los relevos de la
 * noche caen bajo la siesta. El que queda a la vista es el último: la comandante, que
 * aterriza, vuelve de la litera a su asiento antes de bajar. Lo cuenta Idaira en
 * persona en la mañana del capítulo 3, con la lámina de la litera. Ver el ADR 0023,
 * «Nota H208».
 */

import { describe, expect, it } from "vitest";
import fuenteDelJuego from "../game.ts?raw";
import { EN } from "../i18n/en";
import { ES_PY } from "../i18n/es-PY";
import type { Linea } from "./conversacion";
import { GUION_LLEGADA_A_ASUNCION, SE_DESAYUNA_A } from "./guion-llegada-a-asuncion";
import { GUION_NOCHE_DE_MADRID } from "./guion-noche-de-madrid";
import { GUION_NOCHE_SOBRE_EL_MAR } from "./guion-noche-sobre-el-mar";
import { GUION_TENERIFE_LA_PALMA } from "./guion-tenerife-la-palma";
import { MotorDelPasaje, type DelVueloLargo, type GuionDelPasaje, type LecturaDelPasaje } from "./motor-del-pasaje";
import { horarioDelDia, perfilDelVuelo } from "./ruta-larga";

const RELEVO = [
  "inicio.ara.pasaje.largo.relevoPregunta",
  "inicio.tripulacion.pasaje.cerca.largo.relevoVolvio",
  "inicio.tripulacion.pasaje.cerca.largo.relevoRepaso",
  "inicio.tripulacion.pasaje.cerca.largo.relevoMandos",
  "inicio.tripulacion.pasaje.cerca.largo.relevoPorque",
] as const;

const EN_CRUCERO: LecturaDelPasaje = {
  tramo: "crucero",
  enTramo: 10,
  motor: true,
  enTierra: false,
  porElSuelo: 230,
  altura: 12000,
  altitud: 12192,
  vertical: 0,
  autorizado: false,
  flaps: 0,
  nubes: null,
  enNube: 0,
  cabina: 0,
  faltaParaTocar: 400_000,
  hastaLaBajada: 480,
};

const HOY: DelVueloLargo = {
  temporada: "invierno",
  conSolAlDesayunar: true,
  sol: 17,
  solPorMiVentanilla: true,
  recorrido: 8_789_000,
  entraLaLlegada: 38_400,
  anuncioDeLaBajada: () => ({ clave: "comandante.largo.anuncio", texto: "…", relleno: {} }),
};

/** El capítulo 3 desde que se despierta hasta el anuncio de la comandante, con lo que se dice y la lámina de cada frase. */
function laMañana(): { readonly dichas: readonly { readonly l: Linea; readonly tapa: string | null }[] } {
  const dichas: { l: Linea; tapa: string | null }[] = [];
  let e: MotorDelPasaje<string, string> | null = null;
  e = new MotorDelPasaje<string, string>(
    {
      decir: (l, alAcabar) => {
        dichas.push({ l, tapa: e?.tapaDeAhora ?? null });
        alAcabar(0);
      },
      callar: () => {},
    },
    GUION_LLEGADA_A_ASUNCION as unknown as GuionDelPasaje<string, string>,
  );
  const l = { ...EN_CRUCERO, largo: HOY };
  for (let i = 0; i < 3000 && !e.dicho("anuncio"); i++) e.paso(0.1, l);
  return { dichas };
}

/** Todas las frases que puede decir un guion de pasaje, con y sin lo que depende del vuelo. */
function clavesDe(g: GuionDelPasaje<string, string>): string[] {
  const e = new MotorDelPasaje<string, string>({ decir: () => {}, callar: () => {} }, g);
  const l = { ...EN_CRUCERO, largo: HOY };
  return [...g.momentos, ...g.charlas].flatMap((m) => [...m.lineas, ...(m.segun?.(l, e) ?? [])]).map((x) => x.clave);
}

describe("el vuelo largo pide el relevo: con dos pilotos no se puede", () => {
  /*
   * Lo que limita la ley con dos pilotos y lo que da con tres y litera, en horas, para una
   * presentación a las 22:45 de Madrid. DINAC R 121, 121.1925, tablas A y C; FAA, 14 CFR
   * 117.11(a) y tabla C; EASA, ORO.FTL.205(b)(1) y CS FTL.1.205(c)(2)(i).
   */
  const CON_DOS = { dinacVuelo: 8, faaVuelo: 8, easaServicio: 11 };
  const CON_TRES_Y_LITERA = { dinacVuelo: 13, dinacServicio: 15, faaVuelo: 13, faaServicio: 15, easaServicio: 16 };
  /** El servicio empieza una hora antes de salir y acaba media hora después de parar: DINAC R 121, 121.1910 (23). */
  const ANTES = 1;
  const DESPUES = 0.5;

  for (const mes of ["01", "07"])
    it(`ni en ${mes === "01" ? "invierno" : "verano"} de Europa`, () => {
      const h = horarioDelDia(new Date(`2026-${mes}-15T12:00:00Z`));
      const calzos = (h.llegada.getTime() - h.salida.getTime()) / 3_600_000;
      const servicio = ANTES + calzos + DESPUES;
      // El tiempo de vuelo de la ley es de calzos a calzos.
      expect(calzos).toBeGreaterThan(Math.max(CON_DOS.dinacVuelo, CON_DOS.faaVuelo));
      expect(servicio).toBeGreaterThan(CON_DOS.easaServicio);
      expect(calzos).toBeLessThanOrEqual(Math.min(CON_TRES_Y_LITERA.dinacVuelo, CON_TRES_Y_LITERA.faaVuelo));
      expect(servicio).toBeLessThanOrEqual(
        Math.min(CON_TRES_Y_LITERA.dinacServicio, CON_TRES_Y_LITERA.faaServicio, CON_TRES_Y_LITERA.easaServicio),
      );
    });
});

describe("el relevo de antes de bajar, en el capítulo 3", () => {
  it("se cuenta una vez, después del desfase y antes de abrir la ventanilla y del anuncio de la comandante", () => {
    const claves = laMañana().dichas.map((d) => d.l.clave);
    for (const c of RELEVO) expect(claves.filter((x) => x === c), c).toHaveLength(1);
    const desde = claves.indexOf(RELEVO[0]);
    expect(claves.slice(desde, desde + RELEVO.length)).toEqual([...RELEVO]);
    expect(desde).toBeGreaterThan(claves.indexOf("inicio.tripulacion.pasaje.derlis.desfase"));
    expect(claves.at(-1)).toBe("comandante.largo.anuncio");
    expect(claves.indexOf("inicio.ara.pasaje.largo.deDia")).toBeGreaterThan(desde + RELEVO.length - 1);
  });

  it("con la lámina de la litera, la de una cama arriba y dos volando, que ya está precargada", () => {
    const delRelevo = laMañana().dichas.filter((d) => (RELEVO as readonly string[]).includes(d.l.clave));
    expect(delRelevo.map((d) => d.tapa)).toEqual(RELEVO.map(() => "litera"));
    expect(GUION_LLEGADA_A_ASUNCION.apertura?.laminas).toContain("litera");
  });

  it("y cae donde es verdad: después del desayuno y antes de empezar a bajar", () => {
    for (const mes of ["01", "07"]) {
      const p = perfilDelVuelo(horarioDelDia(new Date(`2026-${mes}-15T12:00:00Z`)));
      const bajada = p.tramos.find((t) => t.fase === "bajada")!.desde;
      // La FAA le da a quien aterriza dos horas seguidas en la segunda mitad (117.17(c)(1)): caben entre la mitad y el desayuno.
      expect(SE_DESAYUNA_A - 2 * 3600, mes).toBeGreaterThan(p.enElAire / 2);
      expect(bajada, mes).toBeGreaterThan(SE_DESAYUNA_A);
    }
  });

  it("un suceso, una voz: Ara pregunta e Idaira lo cuenta en persona, sin megafonía y sin la comandante", () => {
    const delRelevo = laMañana().dichas.filter((d) => (RELEVO as readonly string[]).includes(d.l.clave)).map((d) => d.l);
    expect(delRelevo.map((l) => l.quien)).toEqual(["ara", "tripulacion", "tripulacion", "tripulacion", "tripulacion"]);
    expect(delRelevo.filter((l) => l.megafonia)).toEqual([]);
    // Idaira es la de en persona: las suyas llevan `.cerca.`, no las de Derlis ni las del altavoz.
    for (const l of delRelevo.slice(1)) expect(l.clave).toContain(".cerca.largo.");
  });

  it("con sus palabras: el traspaso en inglés, sin traducir, y el repaso de lo que se le cuenta a quien entra", () => {
    for (const dic of [ES_PY, EN] as readonly Record<string, string>[]) {
      expect(dic["inicio.tripulacion.pasaje.cerca.largo.relevoMandos"]).toMatch(/You have control.*I have control/);
    }
    // GM3 ORO.GEN.110(f): el combustible, la navegación y el tiempo de destino.
    expect(ES_PY["inicio.tripulacion.pasaje.cerca.largo.relevoRepaso"]).toMatch(/altura.*rumbo.*combustible.*tiempo en Asunción/);
    expect(EN["inicio.tripulacion.pasaje.cerca.largo.relevoRepaso"]).toMatch(/altitude.*heading.*fuel.*weather in Asunción/);
  });

  it("el porqué se cuenta y no se finge: nadie se duerme a los mandos ni se equivoca", () => {
    const textos = RELEVO.flatMap((c) => [ES_PY[c], EN[c]]);
    for (const t of textos) {
      expect(t).not.toMatch(/se durmió volando|se equivoc|error|falló|asleep at|mistake|failed/i);
      // Ni «mandar» por enviar, ni nada que asuste.
      expect(t).not.toMatch(/\bmand(?:ar|ó|a)\b|peligro|danger|¡cuidado/i);
    }
    expect(ES_PY["inicio.tripulacion.pasaje.cerca.largo.relevoPorque"]).toMatch(/turnan.*sueño.*más despacio.*ley/);
  });
});

describe("y en ningún otro vuelo", () => {
  it("ni en el vuelo corto ni en los otros dos capítulos del largo", () => {
    for (const g of [GUION_TENERIFE_LA_PALMA, GUION_NOCHE_DE_MADRID, GUION_NOCHE_SOBRE_EL_MAR] as unknown as GuionDelPasaje<string, string>[])
      for (const c of clavesDe(g)) expect(c).not.toMatch(/relevo/);
  });

  it("ni lo pide el juego por fuera de la escena: solo lo dice el guion del capítulo 3", () => {
    expect(fuenteDelJuego).not.toMatch(/largo\.relevo/);
  });
});

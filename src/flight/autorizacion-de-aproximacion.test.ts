/**
 * **La autorización de aproximación, entre la bajada y la torre** (H188): en
 * la bajada de cada trayecto del juego, detrás de la autorización de bajada y
 * antes del relevo a la torre, el control autoriza la aproximación de la
 * pista de llegada, y quien vuela la colaciona con su distintivo al final.
 *
 * Lo que se comprueba va **copiado aquí de su fuente** y no importado:
 *
 * - La frase: «CLEARED (type of approach) APPROACH [RUNWAY (number)]», RD
 *   1180/2018, anexo V, 1.3.2 f).
 * - Después de la de bajada: RCA 4.3.12.1, en la redacción del RD 1180/2018.
 *   Antes del primer punto, con margen: SERA.8015(a)(3).
 * - La pista se colaciona: SERA.8015(e)(1)(ii) y (iii); DINAC R 11, 3.7.3.1
 *   c). El distintivo al final: DINAC R10, vol. II, 5.2.1.9.2.2.
 * - Las cartas: índice del AD 2 de ENAIRE de 26-NOV-26 (AIRAC 11/26 y AMDT
 *   413/26), y los SUP 155/26 a 159/26 que dejan sin servicio los mínimos
 *   LPV de Canarias.
 */
import { describe, expect, it } from "vitest";
import juego from "../game.ts?raw";
import { SCENARIOS, conViento, destinosDe, oaciDe, type Scenario } from "../world/scenarios";
import { campoDeCasa, campoVecino, umbralEnUso, type CampoEnElMundo } from "../world/campo-del-vuelo";
import { dondeCae } from "../world/entre-aerodromos";
import { desplazarAerodromo } from "../world/aerodromo-desplazado";
import { rutaDelTramo, type DelJuego } from "../world/ruta-del-tramo";
import { cabeceraEnUso } from "../world/terrain";
import { procedimientosDe } from "../world/procedimientos";
import type { Meteo } from "../world/meteo";
import {
  ANTES_DEL_PRIMER_PUNTO,
  aproximacionEnRadio,
  aproximacionQueSeAutoriza,
  autorizacionDeAproximacion,
  cabeceraDelPlan,
  primerPuntoDeLaAproximacion,
  tipoYPista,
  tocaAutorizarLaAproximacion,
} from "./autorizacion-de-aproximacion";
import { ZONA_DE_LA_TORRE } from "./dependencia";

/** Node, que las pruebas corren en él: el proyecto no lleva sus tipos. Como en `ui/ilustraciones.test.ts`. */
const { readFileSync } = (
  globalThis as unknown as {
    process: { getBuiltinModule(nombre: string): unknown };
  }
).process.getBuiltinModule("node:fs") as { readFileSync(ruta: string, cod: string): string };

const LETRAS = { c1: "fonetico.echo", c2: "fonetico.charlie", c3: "fonetico.juliett", c4: "fonetico.alfa", c5: "fonetico.zulu" };
const YO = "Echo Charlie Juliett Alfa Zulu";
const MILLA = 1852;

describe("la aproximación que se autoriza, como la nombra su carta", () => {
  it("el tipo y la pista del título, sin lo de entre paréntesis", () => {
    expect(tipoYPista("ILS Z RWY 30")).toEqual({ tipo: "ILS Z", pista: "30" });
    expect(tipoYPista("RWY 03 ILS")).toEqual({ tipo: "ILS", pista: "03" });
    expect(tipoYPista("RNP RWY 01")).toEqual({ tipo: "RNP", pista: "01" });
    expect(tipoYPista("RNP RWY 21 y VPT 1 (maniobra visual a la 21)")).toEqual({ tipo: "RNP", pista: "21" });
    expect(tipoYPista("RNP A (en circuito a la 18)")).toEqual({ tipo: "RNP A", pista: null });
    expect(tipoYPista("RNP Z RWY 02")).toEqual({ tipo: "RNP Z", pista: "02" });
  });

  it("donde la del juego es una LPV ONLY sin servicio, la ILS Z de esa pista, o la RNP Y en La Palma", () => {
    const fila = (oaci: string, cab: string) => {
      const a = aproximacionQueSeAutoriza(oaci, cab);
      return a && `${a.tipo} ${a.pista ?? "-"} ${a.carta[0]}`;
    };
    expect(fila("GCXO", "30")).toBe("ILS Z 30 AD 2-GCXO IAC 8");
    expect(fila("GCXO", "12")).toBe("ILS Z 12 AD 2-GCXO IAC 3");
    expect(fila("GCTS", "07")).toBe("ILS Z 07 AD 2-GCTS IAC 3");
    expect(fila("GCTS", "25")).toBe("ILS Z 25 AD 2-GCTS IAC 9");
    expect(fila("GCLP", "03L")).toBe("ILS Z 03L AD 2-GCLP IAC 2");
    expect(fila("GCLP", "21R")).toBe("ILS Z 21R AD 2-GCLP IAC 15");
    expect(fila("GCRR", "03")).toBe("ILS 03 AD 2-GCRR IAC 3");
    expect(fila("GCLA", "36")).toBe("RNP Y 36 AD 2-GCLA IAC 2");
  });

  it("donde la del juego está en servicio, esa misma", () => {
    expect(aproximacionQueSeAutoriza("GCFV", "01")?.carta).toEqual(["AD 2-GCFV IAC 8", "RNP RWY 01"]);
    expect(aproximacionQueSeAutoriza("GCFV", "19")?.carta).toEqual(["AD 2-GCFV IAC 16", "RNP RWY 19"]);
    expect(aproximacionQueSeAutoriza("GCRR", "21")?.tipo).toBe("RNP");
    expect(aproximacionQueSeAutoriza("GCLA", "18")).toMatchObject({ tipo: "RNP A", pista: null });
    expect(aproximacionQueSeAutoriza("SGAS", "20")).toMatchObject({ tipo: "RNP Z", pista: "20" });
  });

  it("donde el juego hace una final calculada no hay ninguna que autorizar: La Gomera y El Hierro", () => {
    for (const cab of ["09", "27"]) expect(aproximacionQueSeAutoriza("GCGM", cab)).toBeNull();
    for (const cab of ["16", "34"]) expect(aproximacionQueSeAutoriza("GCHI", cab)).toBeNull();
  });

  it("cada LPV ONLY del juego tiene la suya, y lleva su SUP en la carta", () => {
    for (const oaci of ["GCXO", "GCTS", "GCLP", "GCRR", "GCFV", "GCLA"])
      for (const [cab, a] of Object.entries(procedimientosDe(oaci)!.aproximaciones))
        if (/LPV ONLY/.test(a.carta[1])) expect(aproximacionQueSeAutoriza(oaci, cab), `${oaci} ${cab}`).not.toBeNull();
  });
});

describe("cómo se dice", () => {
  it("la letra con el alfabeto, la pista cifra a cifra y el lado si hay paralelas", () => {
    expect(aproximacionEnRadio({ tipo: "ILS Z", pista: "30" }, "torre.canario.solo.runway")).toEqual({
      dicho: "ILS Zulu approach runway three zero",
      piezas: "aproximacion.ils fonetico.zulu aproximacion.approach torre.canario.solo.runway cifra.3 cifra.0",
    });
    expect(aproximacionEnRadio({ tipo: "ILS Z", pista: "21R" }, "piloto.solo.runway")?.piezas).toBe(
      "aproximacion.ils fonetico.zulu aproximacion.approach piloto.solo.runway cifra.2 cifra.1 lado.right",
    );
    expect(aproximacionEnRadio({ tipo: "RNP A", pista: null }, "torre.solo.runway")?.dicho).toBe("RNP Alfa approach");
  });

  it("un tipo sin pieza grabada se escribe, pero no se monta", () => {
    expect(aproximacionEnRadio({ tipo: "NDB", pista: "19" }, "torre.solo.runway")).toBeNull();
    const a = autorizacionDeAproximacion({ tipo: "NDB", pista: "19", carta: ["x", "NDB RWY 19"], fuente: [] }, YO, LETRAS, "torre");
    expect(a.texto).toBe(`${YO}, cleared NDB approach runway 19`);
    expect(a.relleno).toBeNull();
  });

  it("la tira con las cifras, lo dicho con el indicativo delante, y la colación con él detrás", () => {
    const a = autorizacionDeAproximacion(aproximacionQueSeAutoriza("GCXO", "30")!, YO, LETRAS, "torre-canarias");
    expect(a.texto).toBe(`${YO}, cleared ILS Z approach runway 30`);
    expect(a.dicho).toBe(`${YO}, cleared ILS Zulu approach runway three zero`);
    expect(a.relleno).toMatchObject({ ...LETRAS, aproximacion: expect.stringContaining("torre.canario.solo.runway") });
    expect(a.colacion.texto).toBe(`Cleared ILS Z approach runway 30, ${YO}`);
    expect(a.colacion.dicho).toBe(`cleared ILS Zulu approach runway three zero, ${YO}`);
    expect(a.colacion.relleno?.aproximacion).toContain("piloto.solo.runway");
  });
});

/** Un viento de cara a esa cabecera: es lo que hace que se opere por ella. Como en `final-por-el-eje.test.ts`. */
function vientoPara(e: Scenario, cabecera: string): Meteo | null {
  const pista = e.aerodrome?.runways[0];
  const u = pista?.thresholds[cabecera];
  const otro = pista && Object.values(pista.thresholds).find((v) => v?.xy && v !== u);
  if (!u?.xy || !otro?.xy) return null;
  const rumbo = ((Math.atan2(otro.xy[0] - u.xy[0], otro.xy[1] - u.xy[1]) * 180) / Math.PI + 360) % 360;
  return { vientoDe: rumbo, vientoKt: 25, qnh: 1013, temp: 15, techoM: null, visibilidadM: 10000 } as Meteo;
}

const cabecerasDe = (e: Scenario): string[] =>
  Object.entries(e.aerodrome?.runways[0]?.thresholds ?? {})
    .filter(([, u]) => u?.xy)
    .map(([n]) => n);

const juegoEn = (origen: Scenario): DelJuego => ({
  origen: origen.aerodrome!.origin,
  enElAire: null,
  cotaDePista: () => 0,
  cota: null,
  techo: 10000,
});

/** Lo que mide un paso de la bajada, m. */
const PASO = 50;
/** Lo que se baja por milla de ruta en una senda de tres grados, ft: así baja el plan. */
const PIES_POR_MILLA = Math.tan((3 * Math.PI) / 180) * (MILLA / 0.3048);
/** Desde dónde se baja: un punto de descenso de línea, a treinta y cinco millas del umbral. */
const DESCENSO = 35 * MILLA;

/**
 * **Lo que se dice bajando por ese plan**, en orden: la bajada en el punto de
 * descenso, la aproximación cuando toca, y la torre al entrar en su zona, que
 * es a diez millas del campo y por debajo de cuatro mil pies sobre él
 * (`ZONA_DE_LA_TORRE`). La altura es la de la senda de tres grados por la
 * ruta: de Concepción a Asunción por la 02 se pasa a menos de diez millas del
 * campo camino de VURDO, pero alto, y ahí todavía no se habla con la torre.
 */
function loQueSeDice(salida: CampoEnElMundo, llegada: CampoEnElMundo, origen: Scenario): string[] {
  const r = rutaDelTramo(salida, llegada, juegoEn(origen));
  const [ux, uz] = umbralEnUso(llegada);
  const dicho: string[] = [];
  let bajada = false;
  let aproximacion = false;
  let indice = 1;
  for (let hecho = 0; hecho <= r.total; hecho += PASO) {
    while (indice < r.fijos.length - 1 && r.acumulado[indice]! <= hecho) indice++;
    const restante = r.total - hecho;
    // Dónde está, por el tramo.
    const a = r.fijos[indice - 1]!;
    const b = r.fijos[indice]!;
    const largo = r.acumulado[indice]! - r.acumulado[indice - 1]!;
    const f = largo > 0 ? (hecho - r.acumulado[indice - 1]!) / largo : 1;
    const x = a.x + (b.x - a.x) * f;
    const z = a.z + (b.z - a.z) * f;
    const pies = (restante / MILLA) * PIES_POR_MILLA;
    if (Math.hypot(x - ux, z - uz) <= ZONA_DE_LA_TORRE.millas * MILLA && pies <= ZONA_DE_LA_TORRE.pies) {
      dicho.push("torre");
      break;
    }
    if (!bajada && restante <= DESCENSO) {
      bajada = true;
      dicho.push("bajada");
    }
    if (bajada && !aproximacion && tocaAutorizarLaAproximacion({ ...r, indice, restante })) {
      aproximacion = true;
      const ap = aproximacionQueSeAutoriza(oaciDe(llegada.escenario), cabeceraDelPlan(r.fijos));
      if (ap) {
        const dice = autorizacionDeAproximacion(ap, YO, LETRAS, "torre");
        dicho.push(dice.texto, dice.colacion.texto);
      }
    }
  }
  return dicho;
}

const conAeropuerto = SCENARIOS.filter((e) => e.aerodrome);
const tramos: { casa: Scenario; vecino: Scenario }[] = [];
for (const casa of conAeropuerto)
  for (const id of destinosDe(casa)) {
    const vecino = conAeropuerto.find((e) => e.id === id);
    if (vecino) tramos.push({ casa, vecino });
  }

describe("en la bajada de cada trayecto del juego, por cada cabecera de llegada", () => {
  it("hay trayectos de los dos países, y los dos del banco", () => {
    expect(tramos.length).toBeGreaterThan(40);
    expect(tramos.some((t) => t.casa.id === "lanzarote" && t.vecino.id === "fuerteventura")).toBe(true);
    expect(tramos.some((t) => t.casa.id === "tenerife-norte" && t.vecino.id === "la-gomera")).toBe(true);
  });

  const casos: { nombre: string; salida: () => CampoEnElMundo; llegada: () => CampoEnElMundo; casa: Scenario; oaci: string; cab: string }[] = [];
  for (const { casa, vecino } of tramos) {
    const d = dondeCae(casa.aerodrome!.origin, vecino.aerodrome!.origin);
    const corrido = desplazarAerodromo(vecino.aerodrome!, d.x, d.z);
    for (const cab of cabecerasDe(vecino))
      casos.push({
        nombre: `${oaciDe(casa)} → ${oaciDe(vecino)} ${cab}`,
        salida: () => campoDeCasa(casa),
        llegada: () => campoVecino(vecino, d, corrido, vientoPara(vecino, cab)),
        casa,
        oaci: oaciDe(vecino)!,
        cab,
      });
    for (const cab of cabecerasDe(casa))
      casos.push({
        nombre: `${oaciDe(vecino)} → ${oaciDe(casa)} ${cab}, de vuelta`,
        salida: () => campoVecino(vecino, d, corrido, null),
        llegada: () => campoDeCasa(conViento(casa, vientoPara(casa, cab)!)),
        casa,
        oaci: oaciDe(casa)!,
        cab,
      });
  }

  for (const c of casos) {
    it(c.nombre, () => {
      const llegada = c.llegada();
      expect(cabeceraEnUso(llegada.escenario)).toBe(c.cab);
      const dicho = loQueSeDice(c.salida(), llegada, c.casa);
      const ap = aproximacionQueSeAutoriza(c.oaci, c.cab);
      if (!ap) {
        // Sin aproximación publicada en el juego: la bajada y la torre, nada entre medias.
        expect(dicho).toEqual(["bajada", "torre"]);
        return;
      }
      const escrito = `cleared ${ap.tipo} approach${ap.pista ? ` runway ${ap.pista}` : ""}`;
      expect(dicho, dicho.join(" | ")).toEqual([
        "bajada",
        `${YO}, ${escrito}`,
        `${escrito.charAt(0).toUpperCase()}${escrito.slice(1)}, ${YO}`,
        "torre",
      ]);
      // La pista que se autoriza es la de llegada, salvo la de circuito, que no la nombra.
      if (ap.pista) expect(ap.pista).toBe(c.cab);
    });
  }
});

describe("cuándo toca", () => {
  const fijo = (nombre: string, papel: string, x: number, calculado = false) =>
    ({ nombre, papel, x, z: 0, minima: null, ...(calculado ? { calculado } : {}) }) as never;
  const fijos = [fijo("RW12", "despegue", 0), fijo("RUTA", "ruta", 40 * MILLA), fijo("BUNIX", "if", 60 * MILLA), fijo("XO69E", "faf", 66 * MILLA), fijo("RW30", "umbral", 73 * MILLA)];
  const acumulado = [0, 40 * MILLA, 60 * MILLA, 66 * MILLA, 73 * MILLA];
  const total = 73 * MILLA;

  it("a diez millas del primer punto de la aproximación, por la ruta; antes no", () => {
    expect(ANTES_DEL_PRIMER_PUNTO).toBe(10 * MILLA);
    expect(primerPuntoDeLaAproximacion(fijos)).toBe(2);
    expect(cabeceraDelPlan(fijos)).toBe("30");
    // A once millas de BUNIX: trece más del IF al umbral son veinticuatro.
    expect(tocaAutorizarLaAproximacion({ fijos, acumulado, total, indice: 2, restante: 24 * MILLA })).toBe(false);
    expect(tocaAutorizarLaAproximacion({ fijos, acumulado, total, indice: 2, restante: 23 * MILLA })).toBe(true);
    // Pasado el IF, también: mejor tarde que nunca, mientras no se esté en la torre.
    expect(tocaAutorizarLaAproximacion({ fijos, acumulado, total, indice: 3, restante: 6 * MILLA })).toBe(true);
  });

  it("con una final calculada, nunca", () => {
    const calculada = [fijo("RW12", "despegue", 0), fijo("FAF", "faf", 60 * MILLA, true), fijo("RW30", "umbral", 73 * MILLA)];
    expect(primerPuntoDeLaAproximacion(calculada)).toBeNull();
    expect(tocaAutorizarLaAproximacion({ fijos: calculada, acumulado: [0, 60 * MILLA, 73 * MILLA], total, indice: 2, restante: MILLA })).toBe(false);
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

  it("cada paso de la ventanilla la mira, detrás de la transición", () => {
    const v = cuerpoDe(/private atenderALaVentanilla\(\): void /);
    const transicion = v.indexOf("this.vigilarLaTransicion(pies);");
    expect(transicion).toBeGreaterThan(0);
    expect(v.indexOf("this.autorizarLaAproximacion();")).toBeGreaterThan(transicion);
  });

  it("solo detrás de la de bajada, nunca en la torre, de Taguató para arriba, y una vez por plan", () => {
    const a = cuerpoDe(/private autorizarLaAproximacion\(\): void /);
    expect(a).toContain("this.bajadaHablada.conAutorizacion");
    expect(a).toMatch(/this\.dependencia === "torre"/);
    expect(a).toMatch(/relevoEnFraseologia\(this\.tier\.instruments\)/);
    expect(a).toContain("this.aproximacionAutorizadaDe = plan;");
    // La dice la torre y la colaciona quien vuela, en ese orden y cada una solo con su grabación.
    const torre = a.indexOf("this.torre.decir(");
    const colacion = a.indexOf("this.quienVuela.decir(");
    expect(torre).toBeGreaterThan(0);
    expect(colacion).toBeGreaterThan(torre);
    expect(a.match(/this\.instructor\.vozDe\(/g)?.length).toBe(2);
    // Y un vuelo nuevo la olvida.
    expect(juego).toMatch(/this\.bajadaHablada\.reiniciar\(\);\s*this\.bajadaContada = false;\s*this\.aproximacionAutorizadaDe = null;/);
  });

  it("las piezas nuevas están al final de la lista de grabar, con sus recetas escritas", () => {
    const lista = readFileSync("scripts/frases-para-grabar.mjs", "utf8");
    for (const id of [
      '"torre.solo.cleared"',
      '"torre.canario.solo.cleared"',
      '"piloto.solo.cleared"',
      '"piloto.solo.runway"',
      '"aproximacion.ils"',
      '"aproximacion.rnp"',
      '"aproximacion.approach"',
      "torre.clearedApproach",
      "torre.canario.clearedApproach",
      "piloto.colacionAproximacion",
    ])
      expect(lista, id).toContain(id);
  });
});

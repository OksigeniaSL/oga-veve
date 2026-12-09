/**
 * **La toma larga que ya está hecha se frena, si cabe** (H223). Ver
 * `laTomaLargaSeFrena` en `al-aire-por-larga.mjs`.
 *
 * El caso es el de la ronda c140, de Lanzarote a Fuerteventura con el JAZ 60:
 * una racha lo dejó flotando, pasó el final de la zona de toma de la 01
 * (622,5 m) con las ruedas a dos metros y a 97 nudos, y el banco se fue al
 * aire. Su frustrada pidió el morro abajo para ganar la velocidad que le
 * faltaba, tocó un segundo después con el gas a fondo y se salió de la pista
 * rodando a 125 nudos. Aquí se mira la decisión con esos números, con la ley
 * de la frustrada y la frenada del juego, y que el banco la pregunta antes de
 * irse.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { aircraftById, vrefDelDia } from "../src/flight/aircraft";
import { rodaduraDeFrenada, velocidadDeToma } from "../src/flight/carrera";
import { MARGEN_PARA_PARAR } from "../src/flight/toma-larga";
import { maniobraCon } from "../src/flight/velocidades-de-despegue";
import { alAirePorLarga, laTomaLargaSeFrena } from "./al-aire-por-larga.mjs";
import { LEY_DEL_REACTOR, palancaDeLaFrustrada } from "./la-frustrada.mjs";

const banco = readFileSync(new URL("./verificar-vuelo-entero.mjs", import.meta.url), "utf8");

const GRADO = Math.PI / 180;
const NUDO = 0.514444;
/** Lo que el banco vuela por encima de la de maniobra en la frustrada, m/s: `MARGEN_DE_LA_FRUSTRADA`. */
const MARGEN_DE_LA_FRUSTRADA = 2.5;

/**
 * La actitud a la que lleva el morro la frustrada del banco, rad, como la
 * cuenta `aLoQueVaLaIda`: su ley, dejada correr diez segundos de una vez.
 */
function aLoQueVaLaIda({ cabeceo, alfa, avisador, nudos, minima, ley }) {
  return palancaDeLaFrustrada({
    cabeceo,
    ritmo: 0,
    alfa,
    avisador,
    indicada: nudos * NUDO,
    minima,
    referencia: cabeceo,
    acumulado: 0,
    palanca: 0,
    dt: 10,
    ley,
  }).referencia;
}

const JAZ_60 = aircraftById("jaz-60");
const JAZ_90 = aircraftById("jaz-90");
/** La frenada de la ficha, como la da la sonda del avión: desde `tomaA`, m. */
const frenada = (a) => ({ frenadaEn: rodaduraDeFrenada(a), tomaA: velocidadDeToma(a) });

/**
 * **La 01 de Fuerteventura en c140**, pasado el final de la zona: 2.414 m para
 * aterrizar y unos 630 recorridos; 97 nudos de cabina con 17 de cara, unos 42
 * m/s por el suelo; las ruedas a dos metros, el ala a 5,6° con el avisador en
 * 11,3 y el morro a unos cinco grados. La ida al aire recoge una muesca, de
 * 1,00 a 0,50: la velocidad de su frustrada es la de maniobra con 0,50 y el
 * margen.
 */
const C140 = {
  ruedas: 2,
  pasado: 630,
  zona: 622.5,
  queda: 2414 - 630,
  porElSuelo: 42,
  nudos: 97,
  cabeceo: 5 * GRADO,
  alfa: 5.6 * GRADO,
  avisador: 11.3 * GRADO,
};
const minimaDelJaz60 = maniobraCon(JAZ_60, 0.5) + MARGEN_DE_LA_FRUSTRADA;

describe("la toma larga que ya está hecha se frena, si cabe (H223)", () => {
  it("el JAZ 60 de c140: la regla de la zona lo manda al aire, pero su ida baja el morro y con lo que queda se para", () => {
    // La regla de la H108 sigue diciendo que es larga.
    expect(alAirePorLarga(C140)).toBe(true);
    const ida = aLoQueVaLaIda({ ...C140, minima: minimaDelJaz60 });
    // Le faltan más de 12 m/s: la ley lleva el morro por debajo del horizonte.
    expect(minimaDelJaz60 - C140.nudos * NUDO).toBeGreaterThan(12);
    expect(ida).toBeLessThan(-10 * GRADO);
    expect(laTomaLargaSeFrena({ cabeceo: C140.cabeceo, alQueVaLaIda: ida, queda: C140.queda, porElSuelo: C140.porElSuelo, ...frenada(JAZ_60) })).toBe(true);
  });

  it("y si con lo que queda no se para, al aire igual", () => {
    const { frenadaEn, tomaA } = frenada(JAZ_60);
    const paraParar = frenadaEn * (C140.porElSuelo / tomaA) ** 2;
    const ida = aLoQueVaLaIda({ ...C140, minima: minimaDelJaz60 });
    const con = (queda) =>
      laTomaLargaSeFrena({ cabeceo: C140.cabeceo, alQueVaLaIda: ida, queda, porElSuelo: C140.porElSuelo, frenadaEn, tomaA });
    expect(con(paraParar * MARGEN_PARA_PARAR + 1)).toBe(true);
    expect(con(paraParar * MARGEN_PARA_PARAR - 1)).toBe(false);
    // Y sin la frenada de la ficha no se queda nunca: como antes.
    expect(laTomaLargaSeFrena({ cabeceo: C140.cabeceo, alQueVaLaIda: ida, queda: 5000, porElSuelo: 40, frenadaEn: undefined, tomaA: undefined })).toBe(false);
  });

  it("y si la ida sube, al aire, como en la H108: el JAZ 60 flotando rápido y un reactor a su Vref", () => {
    // El JAZ 60 a 130 nudos: le sobra velocidad, la ley sube el morro.
    const rapido = aLoQueVaLaIda({ ...C140, nudos: 130, minima: minimaDelJaz60 });
    expect(rapido).toBeGreaterThan(C140.cabeceo);
    expect(laTomaLargaSeFrena({ cabeceo: C140.cabeceo, alQueVaLaIda: rapido, queda: C140.queda, porElSuelo: 55, ...frenada(JAZ_60) })).toBe(false);
    // El JAZ 90 tres nudos por debajo de su aproximación: la de su FCTM sube hacia quince grados.
    const reactor = aLoQueVaLaIda({
      cabeceo: 4 * GRADO,
      alfa: 6 * GRADO,
      avisador: 12 * GRADO,
      nudos: vrefDelDia(JAZ_90) / NUDO - 3,
      minima: vrefDelDia(JAZ_90),
      ley: LEY_DEL_REACTOR,
    });
    expect(reactor).toBeGreaterThan(10 * GRADO);
    expect(laTomaLargaSeFrena({ cabeceo: 4 * GRADO, alQueVaLaIda: reactor, queda: 1800, porElSuelo: 60, ...frenada(JAZ_90) })).toBe(false);
  });

  it("la frenada de la cuenta, `v²/2a` desde la de la ficha, no se queda corta contra la del juego desde la velocidad de ahora", () => {
    for (const a of [JAZ_60, JAZ_90]) {
      const { frenadaEn, tomaA } = frenada(a);
      for (const f of [0.7, 0.85]) {
        const v = tomaA * f;
        const delJuego = rodaduraDeFrenada(a, "asfalto", { desde: v });
        const cuenta = frenadaEn * f * f;
        expect(cuenta * MARGEN_PARA_PARAR).toBeGreaterThan(delJuego);
      }
    }
  });

  it("y el margen es el del juego, y la página lo recibe como texto", () => {
    expect(laTomaLargaSeFrena.toString()).toContain(`const MARGEN_PARA_PARAR = ${MARGEN_PARA_PARAR};`);
    const comoTexto = new Function(`return (${laTomaLargaSeFrena.toString()})`)();
    expect(comoTexto({ cabeceo: 0.08, alQueVaLaIda: -0.2, queda: 1800, porElSuelo: 42, frenadaEn: 900, tomaA: 50 })).toBe(true);
  });

  it("el banco lo pregunta antes de irse por la toma larga, con la actitud de su frustrada, y lo decidido se queda", () => {
    expect(banco).toContain("globalThis.__laTomaLargaSeFrena = ${laTomaLargaSeFrena.toString()}");
    const i = banco.indexOf("const seVa = globalThis.__alAirePorLarga(");
    const j = banco.indexOf("globalThis.__laTomaLargaSeFrena(", i);
    const k = banco.indexOf("frustradasPorLaToma++", i);
    expect(i).toBeGreaterThan(0);
    expect(j).toBeGreaterThan(i);
    expect(k).toBeGreaterThan(j);
    // Y no se pregunta otra vez en la misma toma, ni en la larga a propósito.
    expect(banco.slice(i - 400, j)).toContain("!seQuedaEnLaToma");
    expect(banco.slice(i, j)).toContain("!forzandoLaLarga()");
    expect(banco.slice(j, k)).toContain("seQuedaEnLaToma = true");
    // La actitud, con la ley del banco y la velocidad de su frustrada.
    const ida = banco.slice(banco.indexOf("const aLoQueVaLaIda = (s) => {"), banco.indexOf("const aLoQueVaLaIda = (s) => {") + 1200);
    expect(ida).toContain("globalThis.__palancaDeLaFrustrada(");
    expect(ida).toContain("deManiobraCon(flaps) + MARGEN_DE_LA_FRUSTRADA");
    expect(ida).toContain("FRUSTRA_COMO_REACTOR ? suyas.aproximacion");
  });
});

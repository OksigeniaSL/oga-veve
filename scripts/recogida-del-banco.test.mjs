/**
 * **La toma del piloto del vuelo entero, contra la del juego** (H108).
 *
 * El JAZ 110 en La Palma tocó a 560 m del umbral: el banco le dio la zona por
 * buena —la suya acababa en 600— y el juego la toma por larga —la suya, en
 * 500—, sin gafas. Y el JAZ 90 en Gran Canaria, con 025/20, tocó a 10,1 m del
 * eje. Aquí: que la zona del banco sea la del juego, que su piloto se vaya al
 * aire cuando el juego lo propondría, y la recogida del banco **tal cual está
 * escrita** —leída del fichero, con su mano de la final— volada con el modelo,
 * el automático, las rachas y el suelo del juego en Los Rodeos, Gran Canaria
 * y La Palma. Lo de antes es el mismo texto sin el arreglo.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { aircraftById } from "../src/flight/aircraft";
import { finDeLaZonaDeToma, TomaLarga } from "../src/flight/toma-larga";
import { aguantaHastaPasarLaZona, alAirePorLarga } from "./al-aire-por-larga.mjs";
import {
  elAireDe,
  laManoDelBanco,
  laRecogidaDelBanco,
  mesa,
  textoDelBanco,
  zonaDeAntesDeH130,
} from "./mesa-de-la-recogida.mjs";
import { pideAlPuntoDeToma } from "./recogida-del-reactor.mjs";

/**
 * **Cada paso de la ley, con la recogida de antes de H129 y de H131.** Esta prueba mide lo
 * que cambió cada paso —la zona (H108), el morro del que flota (H111), los
 * treinta pies (H113), el aguante (H116)— con todo lo demás quieto, y sus
 * umbrales se midieron con la recogida de entonces. H129 cambió lo demás: la
 * carga con lo que tarda el morro y el amortiguador con lo que le falta, que
 * mejoran también la recogida «de antes» de cada paso —en la de los treinta
 * pies, el 787 en La Palma pasa de 4 a 1 duras con la de antes y de 4 a 3 con
 * la del manual—, y la comparación dejaba de medir el paso. Así que aquí se
 * vuelan sin lo de H129, como la ley de H124 vuela el automático de antes; lo
 * de H129 tiene su prueba, `recogida-con-el-morro-pesado.test.mjs`.
 */
const SIN_EL_MORRO = "            tardaElMorro,\n";
const SIN_AMORTIGUAR = "Math.min(recogida.porAngulo * 1.2, faltaDeAmortiguar)";
/*
 * Y sin el sostener de H131 en los grandes —sin empujar por debajo de la palanca de
 * la senda, y el morro donde estaba por los dos lados y con el triple de mano—,
 * por lo mismo:
 * mejora también la recogida «de antes» de cada paso, y en la de los treinta
 * pies la peor de la de antes bajaba de 4,5 m/s. Lo que vuela el banco con todo
 * se mide abajo, «y lo que vuela el banco ahora».
 */
const CON_EL_SUELO = `recogida.sostenBase = recogida.morroQueTarda
          ? Math.max(sostenida, recogida.palanca + picado - (recogida.picadoDeLaPalanca ?? 0))
          : sostenida;`;
const POR_LOS_DOS_LADOS = `(recogida.morroQueTarda
                ? 3 * (recogida.porAngulo ?? 0) * (recogida.sostenMorro - morro)
                : (recogida.porAngulo ?? 0) * Math.max(0, recogida.sostenMorro - morro)),`;
const delBanco = textoDelBanco();
if (!delBanco.includes(SIN_EL_MORRO) || !delBanco.includes(SIN_AMORTIGUAR))
  throw new Error("el banco ya no dice lo de H129 como lo quita esta prueba");
if (!delBanco.includes(CON_EL_SUELO) || !delBanco.includes(POR_LOS_DOS_LADOS))
  throw new Error("el banco ya no dice lo de H131 como lo quita esta prueba");
const SIN_H131 = (texto) =>
  texto
    .replace(CON_EL_SUELO, "recogida.sostenBase = sostenida;")
    .replace(POR_LOS_DOS_LADOS, "(recogida.porAngulo ?? 0) * Math.max(0, recogida.sostenMorro - morro),");
/*
 * Y sin lo de H141: lo que tarda el morro con lo que se amortigua solo, y el tope
 * del ángulo de los grandes por la envergadura. Con lo de H141 el tope de los
 * grandes iba por lo que tarda el morro, y los pasos que vuelan «antes de H113»
 * con `RECOGIDA_DEL_MANUAL` apagado lo llevaban igual en el 787 y el 747: la de
 * los treinta pies, la de H108 en La Palma y la del eje dejaban de medir su paso.
 */
const CON_LA_MANO = "amortigua: Math.max(1, amortigua ?? 0), porAngulo: recogida.porAngulo })";
const POR_LO_QUE_TARDA = "recogida.morroQueTarda = tardaElMorro > 0 ? tardaElMorro > 1.2 : RECOGIDA_DEL_MANUAL;";
if (!delBanco.includes(CON_LA_MANO) || !delBanco.includes(POR_LO_QUE_TARDA))
  throw new Error("el banco ya no dice lo de H141 como lo quita esta prueba");
const SIN_H141 = (texto) =>
  texto
    .replace(CON_LA_MANO, "amortigua, porAngulo: recogida.porAngulo })")
    .replace(POR_LO_QUE_TARDA, "recogida.morroQueTarda = RECOGIDA_DEL_MANUAL;");
const banco = SIN_H141(SIN_H131(delBanco.replace(SIN_EL_MORRO, "").replace(SIN_AMORTIGUAR, "0")));
/** El banco de antes de H108: el punto de toma sin la zona y la mirada de la final al recoger. */
const deAntes = banco
  .replace("          zona: recogida.zona,\n", "")
  .replace("const MIRADA_AL_RECOGER = 120;", "const MIRADA_AL_RECOGER = 0;");

/**
 * Sin lo de H113: los reactores grandes recogen a tres segundos y pico de
 * senda, con el perfil desde la senda y el tope del ángulo del equilibrio. Ver
 * `RECOGIDA_DEL_MANUAL` en el banco.
 */
const LA_DEL_MANUAL = "const RECOGIDA_DEL_MANUAL = RECOGIDA_DE_REACTOR && (suyas.envergadura ?? 0) > 30;";
const deH111 = banco.replace(LA_DEL_MANUAL, "const RECOGIDA_DEL_MANUAL = false;");
/**
 * Sin lo de H111, y por eso sin lo de H113, que vino después: al que flota, el
 * suelo del morro le sigue pidiendo los dos grados de la recogida. Ver
 * `morroQueFaltaAlPunto`.
 */
const deH108 = deH111.replace("flota: falta < 0,", "flota: false,");
/*
 * **Y el que no recoge a la de su manual, con el banco entero** (H143). Sin
 * H129, H131 ni H141 cada paso se mide con la recogida de entonces, y al JAZ 90
 * de morro ligero eso casi no le cambiaba nada: con la mano su morro tardaba
 * 0,90 s, y lo de H131 y H141 es para el que tarda más de 1,2. Con las inercias
 * de su clase tarda 2,75, y la recogida de entonces no lo vuela: en la toma
 * larga a propósito, con el aguante, tocaba dentro de la zona 6 veces de 20 en
 * Los Rodeos y 8 en Gran Canaria, la peor a 7,0 m/s; con el banco entero,
 * ninguna, y la peor a 2,0. Lo que vuela el banco es lo entero, y en él se
 * mide su paso. Los grandes, sin lo de H129, H131 y H141, como antes.
 */
const entero = {
  banco: delBanco,
  deAntes: delBanco
    .replace("          zona: recogida.zona,\n", "")
    .replace("const MIRADA_AL_RECOGER = 120;", "const MIRADA_AL_RECOGER = 0;"),
  deH108: delBanco
    .replace(LA_DEL_MANUAL, "const RECOGIDA_DEL_MANUAL = false;")
    .replace("flota: falta < 0,", "flota: false,"),
};
const conSuBanco = (avion, texto, delEntero) =>
  (aircraftById(avion)?.wingSpan ?? Infinity) <= 30 ? delEntero : texto;
/**
 * **La 36 de La Palma —2.058 m para aterrizar— baja un 0,5 %**, de 31,0 m en su
 * umbral desplazado a 20,6 en el de la 18 (H111): sus dos cabeceras están a
 * 31,7 y 20,3 m en `gcla.aero.json`, que es lo que pisa el juego
 * (`cotaDeLaPista`). La mesa la tenía subiendo tres metros, de 30 a 33, y el
 * 787 que en ella tocaba a 431 m tocaba en el navegador a 484: la pista se le
 * iba por debajo 2,4 m en la recogida. La 03L de Gran Canaria baja un 0,4 %.
 */
const LA_PALMA = { cabecera: 31.0, otraPunta: 20.6, largo: 2058, grados: 22 };
const GRAN_CANARIA = { cabecera: 24, otraPunta: 11.6, largo: 3100, grados: 23 };
/** Los vientos de los bancos: 035/10 contra la 36, 025/20 contra la 03L y el alisio de casa en Los Rodeos. */
const CAMPOS = {
  "La Palma": { campo: LA_PALMA, vientoDesde: 35, viento: 10 },
  "Gran Canaria": { campo: GRAN_CANARIA, vientoDesde: 2, viento: 20 },
  "Los Rodeos": {},
};
const FINALES = 100;

/*
 * **La zona con la que se midieron estas pruebas** (H130). De H108 a H126 la
 * zona del juego era el punto de visada y doscientos metros sin pasar del
 * tercio: 500 m en La Palma, 600 en Los Rodeos y Gran Canaria. Desde H130
 * acaba con su pintura, en 622,5 y 922,5, y con ella cambian las dos cosas que
 * la mesa hace con la zona: contar las largas y poner el punto de toma de los
 * reactores ciento cincuenta metros antes de su final. Las pruebas que miden
 * la mano del banco —cuánto flota, cuánto golpea— con márgenes afinados con la
 * zona de entonces la piden aquí, para seguir midiendo lo suyo; las que miden
 * la zona, la del juego. Con la del juego, cuatro dejaban de pasar sin que la
 * mano cambiara: ver el ADR 0027, enmienda H130.
 */
const ANTES_DE_H130 = { zonaDeToma: zonaDeAntesDeH130 };
/*
 * Así siguen tres: la de H108 en La Palma, la ley de los treinta pies (H113) y,
 * con sus vuelos, la del automático del juego (H126). Miden un paso de la
 * historia con todo lo demás como estaba —el automático, la recogida sin H129
 * ni H131, y la zona—: con la de ahora el punto de toma de los reactores pasa
 * en La Palma de 350 m a 457, y con la recogida de entonces el 747 de la
 * semilla 46 sostiene con el morro cayendo hasta tocar a 3,50 m/s, donde con la
 * zona de entonces flotaba hasta los 882 m (ADR 0027, H131). Eso es lo que
 * arregló H131 en el banco, y lo que el banco vuela ahora, con la zona del
 * juego, lo mira «y lo que vuela el banco ahora» (H131). La toma larga a
 * propósito ya va con la del juego.
 */

function vuela(
  texto,
  avion,
  donde,
  { tomaLarga = false, finales = FINALES, enElAire, automaticoDeAntes, zonaDeToma } = {},
) {
  return mesa(
    {
      ...CAMPOS[donde],
      avion,
      recogida: laRecogidaDelBanco(texto, { tomaLarga }),
      mano: laManoDelBanco(texto, avion),
      ...(enElAire ? { enElAire } : {}),
      ...(automaticoDeAntes ? { automaticoDeAntes } : {}),
      ...(zonaDeToma ? { zonaDeToma } : {}),
    },
    finales,
  );
}
const abiertas = (m) => m.r.filter((x) => Math.abs(x.eje) > 9).length;

describe("la zona de toma del banco es la del juego", () => {
  it("la lee del juego y no tiene otra", () => {
    expect(banco).toContain('server.ssrLoadModule("/src/flight/toma-larga.ts")');
    expect(banco).toContain(
      "const hasta = finDeLaZonaDeToma(lda, vuelo.pistaEntreUmbrales || lda, vuelo.pistaOrigenDeLaSenda ?? null);",
    );
    expect(banco).not.toContain("Math.min(600, lda / 3)");
    // Y la página, la misma: la del punto de toma y la de irse al aire.
    expect(banco).toContain('await import("/src/flight/toma-larga.ts")');
  });

  /*
   * H108: el JAZ 110 tocó a 560 m en La Palma, el juego lo dio por largo —su
   * zona, la visada y doscientos, acababa en 500— y el banco por bueno, con
   * su tercio sin pasar de 600. Desde H130 la zona acaba donde acaba su
   * pintura, la última barra del par de 600 m: esa toma cae dentro, para el
   * juego y para el banco, que es lo que se sigue mirando aquí.
   */
  it("y en La Palma acaba con su pintura, a 622,5 m: los 560 del JAZ 110, dentro para los dos", () => {
    expect(finDeLaZonaDeToma(2116)).toBe(622.5);
    expect(finDeLaZonaDeToma(2058)).toBe(622.5);
    expect(560 > finDeLaZonaDeToma(2116)).toBe(false);
  });
});

describe("el banco se va al aire por toma larga cuando el juego lo propondría", () => {
  it("con la misma regla que `TomaLarga`, volando", () => {
    for (const ruedas of [0.5, 5, 14.9, 15.1, 40])
      for (const pasado of [300, 499, 501, 560, 622, 623, 900])
        for (const queda of [300, 401, 1500]) {
          const juego = new TomaLarga().paso({
            enFinal: true,
            enElSuelo: false,
            enLaPista: false,
            sobreLaPista: ruedas,
            pasado,
            queda,
            paraAterrizar: 2116,
            porElSuelo: 70,
            aproximacion: 74,
            reversa: false,
            paraParar: () => 0,
          });
          const zona = finDeLaZonaDeToma(2116);
          expect(alAirePorLarga({ ruedas, pasado, zona, queda })).toBe(juego === "largo");
        }
  });

  it("y la página lo recibe como texto: no toca nada de fuera", () => {
    const comoTexto = new Function(`return (${alAirePorLarga.toString()})`)();
    expect(comoTexto({ ruedas: 1.5, pasado: 560, zona: 500, queda: 1500 })).toBe(true);
  });
});

describe("el punto de toma de un reactor, dentro de la zona del juego", () => {
  const enLaPalma = { pide: -1.2, ruedas: 2, pasado: 300, porElSuelo: 73, caida: 4, altura: 13 };

  // Con una zona que acaba en 500 m, la de La Palma hasta H130: el punto, ciento cincuenta antes.
  it("ciento cincuenta metros antes de acabar la zona: con 500, a 350 m", () => {
    // A 300 m quedan cincuenta hasta el punto, menos de un segundo: pide bajar.
    expect(pideAlPuntoDeToma({ ...enLaPalma, zona: 500 })).toBeLessThan(-1.2);
    // Sin la zona, el punto de antes, a 457 m: el perfil manda todavía.
    expect(pideAlPuntoDeToma(enLaPalma)).toBeNull();
  });

  it("y en una pista de 2.400 m o más, casi el de antes: 450 m en vez de 457", () => {
    for (const pasado of [100, 200, 300, 400, 500])
      for (const ruedas of [0.5, 2, 6]) {
        const antes = pideAlPuntoDeToma({ ...enLaPalma, pasado, ruedas });
        const ahora = pideAlPuntoDeToma({ ...enLaPalma, pasado, ruedas, zona: 600 });
        expect(ahora === null, `${pasado} m, ${ruedas} m de ruedas`).toBe(antes === null);
        if (antes !== null) expect(ahora).toBeCloseTo(antes, 0);
      }
  });

  it("y la toma larga a propósito del banco pide su punto sin el tope de los 1.500 pies", () => {
    // En Los Rodeos, a 480 m y a un metro: con el tope, el punto (457) ya pasó y pide bajar; con el de la larga, a
    // cincuenta del final de la zona (550), todavía no. Con la zona más lejos, como se hacía, el tope lo dejaba igual.
    const aqui = { ...enLaPalma, pasado: 480, ruedas: 1 };
    expect(pideAlPuntoDeToma({ ...aqui, zona: 600 })).toBeLessThan(-1.2);
    expect(pideAlPuntoDeToma({ ...aqui, zona: 800 })).toBeLessThan(-1.2);
    expect(pideAlPuntoDeToma({ ...aqui, zona: 600, punto: 550 })).toBeNull();
    // Y en La Palma da lo que daba la zona cien metros más allá: 450.
    for (const pasado of [300, 400, 440])
      expect(pideAlPuntoDeToma({ ...enLaPalma, pasado, zona: 500, punto: 450 })).toBe(
        pideAlPuntoDeToma({ ...enLaPalma, pasado, zona: 600 }),
      );
  });

  it("y el banco se lo pide así, con el punto y la zona de siempre", () => {
    expect(banco).toMatch(/zona: recogida\.zona,\s*\.\.\.\(forzandoLaLarga\(\) \? \{ punto: recogida\.zona - TOMA_LARGA_ANTES_DEL_FIN \} : \{\}\)/);
  });
});

describe("la mesa vuela lo que vuela el banco (H111)", () => {
  it("la pista de La Palma, la del juego: baja por la 36 lo que bajan sus cabeceras", () => {
    const gcla = JSON.parse(readFileSync("data/aerodromes/gcla.aero.json", "utf8"));
    const { 18: norte, 36: sur } = gcla.runways[0].thresholds;
    const entre = Math.hypot(norte.xy[0] - sur.xy[0], norte.xy[1] - sur.xy[1]);
    const delJuego = (norte.elevM - sur.elevM) / entre;
    const deLaMesa = (LA_PALMA.otraPunta - LA_PALMA.cabecera) / LA_PALMA.largo;
    // Un 0,5 % hacia abajo, y no un 0,15 % hacia arriba.
    expect(delJuego).toBeLessThan(-0.004);
    expect(deLaMesa).toBeCloseTo(delJuego, 3);
  });

  it("y con el punto de toma del reactor: no se lo traga el `catch` de la recogida", () => {
    // Con la mesa de antes, `forzandoLaLarga` (H109) no estaba, y el punto no mandaba en ninguna.
    expect(vuela(banco, "jaz-110", "La Palma").sinElPunto).toBe(0);
  });
});

describe("con el modelo del juego, la recogida del banco", () => {
  it("el JAZ 110 en La Palma flota menos con el punto en la zona (H108), y menos aún si no se le aguanta (H111)", () => {
    /*
     * Con la zona de entonces, 500 m, porque mide un paso de la historia con la
     * regla de entonces: cuánto flotaba el 787 en La Palma antes y después de
     * poner el punto dentro de esa zona. Con la de ahora, 622,5, el punto queda
     * a 457 y las de H108 pasan siete de cien: ya no se ve lo que flotaba.
     */
    const conH108 = vuela(deH108, "jaz-110", "La Palma", ANTES_DE_H130);
    /*
     * Lo de H111, contra el banco de justo antes: sobre el de ahora, el 787
     * recoge a treinta pies (H113) y lo que flotaba ya no flota así, con H111
     * o sin él (34 largas de cien sin H111). Ver abajo.
     */
    const ahora = vuela(deH111, "jaz-110", "La Palma", ANTES_DE_H130);
    /*
     * Medido con la pista que baja: de 45 a 31 pasadas de los 500 m en cien
     * finales, y 4 duras las dos. Sin el punto en la zona ni la mirada corta
     * (`deAntes`) salen 33: en la pista de verdad, H108 sola flotaba más.
     */
    expect(conH108.largas).toBeGreaterThanOrEqual(40);
    expect(ahora.largas).toBeLessThanOrEqual(conH108.largas - 10);
    expect(ahora.duras).toBeLessThanOrEqual(conH108.duras + 1);
  });

  it("y ningún reactor toca a más de nueve metros del eje tantas veces como antes, ni más duro", () => {
    let antesAbiertas = 0;
    let ahoraAbiertas = 0;
    let antesDuras = 0;
    let ahoraDuras = 0;
    for (const avion of ["jaz-90", "jaz-110", "jaz-120"])
      for (const donde of Object.keys(CAMPOS)) {
        if (donde === "La Palma" && avion !== "jaz-110") continue;
        const antes = vuela(conSuBanco(avion, deAntes, entero.deAntes), avion, donde);
        // Y lo de H111 y H113, contra el banco de antes de los dos: el morro del que flota.
        const conH108 = vuela(conSuBanco(avion, deH108, entero.deH108), avion, donde);
        const ahora = vuela(conSuBanco(avion, banco, entero.banco), avion, donde);
        antesAbiertas += abiertas(antes);
        ahoraAbiertas += abiertas(ahora);
        antesDuras += conH108.duras;
        ahoraDuras += ahora.duras;
        // Y nada a peor en ninguno: ni más largas ni más duras que dos de más.
        expect(ahora.largas, `${avion} en ${donde}`).toBeLessThanOrEqual(conH108.largas);
        expect(ahora.duras, `${avion} en ${donde}`).toBeLessThanOrEqual(conH108.duras + 2);
      }
    // Medido: de 14 a 6 de setecientas finales.
    expect(antesAbiertas).toBeGreaterThanOrEqual(12);
    expect(ahoraAbiertas).toBeLessThanOrEqual(8);
    expect(ahoraDuras).toBeLessThanOrEqual(antesDuras + 2);
  });
});

describe("la recogida de los reactores grandes, a la altura de su manual (H113)", () => {
  const mediana = (v) => [...v].sort((x, y) => x - y)[Math.floor(v.length / 2)];
  const desde = (m) => mediana(m.r.filter((x) => x.empezo).map((x) => x.empezo.ruedas));

  it("el banco de antes es de verdad el de antes", () => {
    expect(banco).toContain(LA_DEL_MANUAL);
    expect(deH111).not.toBe(banco);
  });

  /*
   * **La ley de recogida y el automático, cada uno en su prueba** (H124). La de
   * los treinta pies comparaba la recogida del manual con la de antes con el
   * automático que tuviera el juego, y pedía a la del manual un 40 % de ventaja
   * en duras: con un automático mejor mejoran las dos recogidas, y la ventaja
   * medida con el lazo de antes ya no se cumplía aunque la del manual tocara más
   * suave que nunca (H123). Una prueba mide una cosa: la primera, la ley, con
   * todo lo demás quieto —el automático con el que se afinó, puesto a
   * propósito—; la segunda, el automático, con la recogida que vuela el juego.
   *
   * Las tres vuelan **el mismo aire**: el de lo de antes entero —la recogida de
   * antes y el automático de antes—, grabado final a final (H123; ver
   * `elAireDe`). Cada una en su aire, lo que se medía era también el reparto de
   * las rachas: con el lazo de antes y su amortiguador movido un cuarto de
   * punto, el 787 en La Palma pasaba de 30 a 31 largas (H121).
   */
  // Y la zona con la que se afinaron sus márgenes (H130): con la de ahora, la peor de las dos leyes, 3,50 m/s.
  const DE_ANTES = { automaticoDeAntes: true, ...ANTES_DE_H130 };
  const casos = new Map();
  function elCaso(avion, donde) {
    const cual = `${avion} en ${donde}`;
    if (!casos.has(cual)) {
      const enElAire = elAireDe(
        { ...CAMPOS[donde], avion, recogida: laRecogidaDelBanco(deH111), mano: laManoDelBanco(deH111, avion), ...DE_ANTES },
        FINALES,
      );
      const ya = {};
      casos.set(cual, {
        cual,
        // La recogida de antes, con el automático de antes.
        leyDeAntes: () => (ya.a ??= vuela(deH111, avion, donde, { enElAire, ...DE_ANTES })),
        // La del manual, con el automático de antes.
        leyDeAhora: () => (ya.b ??= vuela(banco, avion, donde, { enElAire, ...DE_ANTES })),
        // La del manual, con el automático del juego.
        conElDelJuego: () => (ya.c ??= vuela(banco, avion, donde, { enElAire, ...ANTES_DE_H130 })),
      });
    }
    return casos.get(cual);
  }
  const todos = () => ["jaz-110", "jaz-120"].flatMap((avion) => Object.keys(CAMPOS).map((donde) => elCaso(avion, donde)));

  it("el 787 y el 747 empiezan a recoger a treinta pies y tocan menos duro, sin pasarse más de la zona", () => {
    /*
     * **La ley**, con el automático con el que se afinó (H113): el de antes del
     * amortiguador de H120 (`automaticoDeAntes`), en las dos recogidas.
     */
    let durasAntes = 0;
    let durasAhora = 0;
    let largasAntes = 0;
    let largasAhora = 0;
    let peorAntes = 0;
    let peorAhora = 0;
    let alAviso = -Infinity;
    for (const c of todos()) {
      const antes = c.leyDeAntes();
      const ahora = c.leyDeAhora();
      // Recogía a 12,7–13,3 m de mediana, 42–44 ft; ahora, a 9,1–9,7, los treinta pies.
      expect(desde(antes), c.cual).toBeGreaterThan(12);
      expect(desde(ahora), c.cual).toBeLessThan(10);
      // Y en ninguno a peor: ni más duras ni más largas.
      expect(ahora.duras, c.cual).toBeLessThanOrEqual(antes.duras);
      expect(ahora.largas, c.cual).toBeLessThanOrEqual(antes.largas);
      durasAntes += antes.duras;
      durasAhora += ahora.duras;
      largasAntes += antes.largas;
      largasAhora += ahora.largas;
      peorAntes = Math.max(peorAntes, antes.laMasDura);
      peorAhora = Math.max(peorAhora, ahora.laMasDura);
      alAviso = Math.max(alAviso, ahora.alAviso);
    }
    /*
     * Medido, cien finales de cada caso y el mismo aire: las duras, de 62 a 32;
     * las largas, de 101 a 85; la peor, de 4,75 a 2,99 m/s. Y el ala, como poco
     * a 3,5° del avisador.
     */
    expect(durasAhora).toBeLessThanOrEqual(durasAntes * 0.6);
    expect(largasAhora).toBeLessThan(largasAntes);
    expect(peorAntes).toBeGreaterThan(4.5);
    expect(peorAhora).toBeLessThan(3.2);
    expect(alAviso).toBeLessThan((-2 * Math.PI) / 180);
  });

  /*
   * **Lo que varía la resta cuando nada va a peor** (H126). La segunda prueba
   * cuenta, en cien finales, las duras, las largas y la peor con un automático
   * menos las del otro. Con el mismo aire, el lazo del juego mueve casi todas
   * las finales unas décimas arriba o abajo, y la cuenta cambia con las que
   * estaban en el borde: de un bloque de cien semillas a otro esa resta va y
   * viene aunque de media no vaya a peor. El margen de cada casilla es lo que
   * va y viene: **dos desviaciones típicas de la resta en cien semillas**,
   * medidas con cuatro mil finales de cada caso —las de la prueba y tres mil
   * novecientas más, volando lo mismo que aquí— en bloques de cien semillas
   * sorteadas, y escritas redondeadas hacia abajo. En el 747 salen de cuatro
   * a cinco duras —el amortiguador le mueve las cien finales, y tiene muchas
   * cerca de los 2 m/s—; en el 787, una. Volando otros cien en vez de la 1 a
   * la 100, con estos márgenes pasaría entera en 32 de los cuarenta bloques de
   * la mesa, y con el de H124, en 5: son dieciocho casillas con dos
   * desviaciones cada una (ADR 0019, H126).
   *
   * Lo que medía H124 —el amortiguador movido un cuarto de punto, que con el
   * mismo aire no mueve casi ninguna final— era el margen de una medida en la
   * que no cambia nada: cero duras, una larga y una centésima. Subiendo las
   * finales no se encuentra con éste: el cuarto de punto sigue sin mover
   * finales, y lo que va y viene la resta de un lazo que las mueve todas crece
   * en número con la raíz de las finales.
   *
   * Medido con el amortiguador de H120. Un lazo que mueva las finales más que
   * éste tiene que volver a medirlo.
   */
  const MARGEN = {
    "jaz-110 en La Palma": { duras: 1.2, largas: 3.1, peor: 0.08 },
    "jaz-110 en Gran Canaria": { duras: 1.0, largas: 1.3, peor: 0.13 },
    "jaz-110 en Los Rodeos": { duras: 1.1, largas: 1.9, peor: 0.22 },
    "jaz-120 en La Palma": { duras: 4.5, largas: 7.6, peor: 0.6 },
    "jaz-120 en Gran Canaria": { duras: 4.6, largas: 4.4, peor: 0.75 },
    "jaz-120 en Los Rodeos": { duras: 5.4, largas: 6.6, peor: 0.79 },
  };

  it("y el automático del juego no deja peor la recogida que vuela, con el mismo aire", () => {
    for (const c of todos()) {
      const antes = c.leyDeAhora();
      const ahora = c.conElDelJuego();
      const margen = MARGEN[c.cual];
      expect(margen, c.cual).toBeDefined();
      expect(ahora.duras, c.cual).toBeLessThanOrEqual(antes.duras + margen.duras);
      expect(ahora.largas, c.cual).toBeLessThanOrEqual(antes.largas + margen.largas);
      expect(ahora.laMasDura, c.cual).toBeLessThanOrEqual(antes.laMasDura + margen.peor);
    }
  });

  /*
   * **Y lo que vuela el banco ahora** (H131): la recogida entera —la del manual,
   * lo de H129 y el sostener de H131—, con el automático del juego y la zona
   * del juego. Las de arriba miden un paso con todo lo demás como estaba, y con
   * la zona de antes; esta mira lo que sale de todo junto con la zona que pinta
   * el juego, con el mismo umbral que la ley de los treinta pies. Y con el
   * sostener de antes, en el mismo aire, se pasa. Medido, cien finales de cada
   * caso: la peor, de 3,32 m/s —el 747 en Los Rodeos— a 2,95; las duras del 747,
   * de 4 a 1 en Los Rodeos y de 2 a 0 en Gran Canaria, y las del 787, igual
   * (ADR 0027, H131).
   */
  it("y lo que vuela el banco ahora, con la zona del juego: el 787 y el 747 tocan por debajo de 3,2 m/s", () => {
    const sinH131 = SIN_H131(delBanco);
    let peorAntes = 0;
    let peorAhora = 0;
    for (const avion of ["jaz-110", "jaz-120"])
      for (const donde of Object.keys(CAMPOS)) {
        const enElAire = elAireDe(
          { ...CAMPOS[donde], avion, recogida: laRecogidaDelBanco(sinH131), mano: laManoDelBanco(sinH131, avion) },
          FINALES,
        );
        const antes = vuela(sinH131, avion, donde, { enElAire });
        const ahora = vuela(delBanco, avion, donde, { enElAire });
        peorAntes = Math.max(peorAntes, antes.laMasDura);
        peorAhora = Math.max(peorAhora, ahora.laMasDura);
      }
    expect(peorAntes).toBeGreaterThan(3.2);
    expect(peorAhora).toBeLessThan(3.2);
  });

  it("y el JAZ 90 recoge como recogía", () => {
    for (const donde of Object.keys(CAMPOS)) {
      const antes = vuela(deH111, "jaz-90", donde);
      const ahora = vuela(banco, "jaz-90", donde);
      expect(ahora.r.map((x) => [x.metros, x.caida])).toEqual(antes.r.map((x) => [x.metros, x.caida]));
    }
  });
});

/*
 * **La toma larga a propósito del banco, aguantada a un metro hasta pasar la
 * zona** (H116). Con `OGA_TOMA_LARGA` el JAZ 90 tocó cuatro veces dentro de la
 * zona de Los Rodeos —512, 518, 581 y 527 m, con la zona acabando en 600—: el
 * punto de toma solo le quita el empujón al que flota. Lo de antes es el mismo
 * texto sin el aguante.
 */
describe("la toma larga a propósito del banco se pasa la zona en el aire (H116)", () => {
  const AGUANTE = "forzandoLaLarga() && !RECOGIDA_DEL_MANUAL\n        ? globalThis.__aguantaHastaPasarLaZona";
  const sinAguante = banco.replace(AGUANTE, "false\n        ? globalThis.__aguantaHastaPasarLaZona");
  const TOMAS = 20;
  /*
   * Con la zona del juego (H131). Con la senda cien metros más allá del punto
   * de siempre, que se afinó con la zona de antes de H130, el JAZ 90 en Los
   * Rodeos tenía que aguantarse a un metro hasta los 922,5 m y tocaba dentro
   * once de veinte. Ahora la senda apunta a 250 m del final de la zona: ver
   * `TOMA_LARGA_SENDA_ANTES_DEL_FIN`.
   */
  const zonaDe = (donde) => finDeLaZonaDeToma((CAMPOS[donde].campo ?? { largo: 3168 }).largo);

  it("el aguante pide no bajar del metro, y pasada la zona no pide nada", () => {
    const pide = -1.5;
    // Lejos del suelo, lo del perfil; a un metro, no bajar; por debajo, subir.
    expect(aguantaHastaPasarLaZona({ pide, ruedas: 8, pasado: 100, zona: 600 })).toBe(pide);
    expect(aguantaHastaPasarLaZona({ pide, ruedas: 1, pasado: 400, zona: 600 })).toBe(0);
    expect(aguantaHastaPasarLaZona({ pide, ruedas: 0.4, pasado: 400, zona: 600 })).toBeGreaterThan(0);
    expect(aguantaHastaPasarLaZona({ pide: 0.5, ruedas: 2, pasado: 400, zona: 600 })).toBe(0.5);
    expect(aguantaHastaPasarLaZona({ pide, ruedas: 1, pasado: 601, zona: 600 })).toBeNull();
    // Y como texto, que es como lo recibe la página.
    const comoTexto = new Function(`return (${aguantaHastaPasarLaZona.toString()})`)();
    expect(comoTexto({ pide, ruedas: 1, pasado: 400, zona: 600 })).toBe(0);
  });

  it("y el banco lo pide solo en la toma larga a propósito, y no en los que recogen a la de su manual", () => {
    expect(banco).toContain(AGUANTE);
    expect(sinAguante).not.toBe(banco);
  });

  it("la senda de la toma larga apunta con la zona del juego, y la de siempre no se mueve", () => {
    expect(banco).toContain(
      "? Math.max(deSiempre, zonaDeTomaDeAhora() - TOMA_LARGA_SENDA_ANTES_DEL_FIN)",
    );
    const larga = laRecogidaDelBanco(banco, { tomaLarga: true });
    const deSiempre = laRecogidaDelBanco(banco);
    // Los Rodeos y Gran Canaria, con la zona en 922,5; La Palma, en 622,5.
    expect(larga.puntoDeLaSenda(250, finDeLaZonaDeToma(3168))).toBe(672.5);
    expect(larga.puntoDeLaSenda(250, finDeLaZonaDeToma(3100))).toBe(672.5);
    expect(larga.puntoDeLaSenda(250, finDeLaZonaDeToma(2058))).toBe(372.5);
    // Y en una pista corta, nunca antes del punto de siempre.
    expect(larga.puntoDeLaSenda(180, finDeLaZonaDeToma(900))).toBe(180);
    expect(deSiempre.puntoDeLaSenda(250, finDeLaZonaDeToma(3168))).toBe(250);
  });

  it("el JAZ 90 en Los Rodeos y en Gran Canaria no toca dentro de la zona, y sin el aguante casi siempre", () => {
    // Con su banco entero (H143): ver `conSuBanco`.
    const suyo = conSuBanco("jaz-90", banco, entero.banco);
    const suyoSinAguante = suyo.replace(AGUANTE, "false\n        ? globalThis.__aguantaHastaPasarLaZona");
    for (const donde of ["Los Rodeos", "Gran Canaria"]) {
      const zona = zonaDe(donde);
      const ahora = vuela(suyo, "jaz-90", donde, { tomaLarga: true, finales: TOMAS });
      const antes = vuela(suyoSinAguante, "jaz-90", donde, { tomaLarga: true, finales: TOMAS });
      const dentro = (m) => m.r.filter((x) => x.metros <= zona).length;
      /*
       * Medido, veinte finales con las rachas del juego y la zona del juego
       * (H131): sin el aguante, 19 y 18 dentro, de 727 a 895 m; con él, ninguna
       * en Los Rodeos y una en Gran Canaria, a 894 m, y las demás pasan el final
       * de la zona con las ruedas a 1,8 y 2,2 m de mediana.
       */
      expect(dentro(antes), donde).toBeGreaterThanOrEqual(TOMAS - 3);
      expect(dentro(ahora), donde).toBeLessThanOrEqual(3);
      const alFin = ahora.r.map((x) => x.alFinDeLaZona).filter((x) => x !== null);
      const mediana = [...alFin].sort((x, y) => x - y)[Math.floor(alFin.length / 2)];
      expect(mediana, donde).toBeLessThan(2.5);
      // Y sin tirarlo al suelo: la que se posa pasada la zona —el banco se va al aire antes— no pasa de 2,5 m/s.
      expect(Math.max(...ahora.r.map((x) => x.caida)), donde).toBeLessThan(2.8);
    }
  });

  it("y el 787 en La Palma y el 747 en Los Rodeos vuelan su toma larga como antes", () => {
    for (const [avion, donde] of [
      ["jaz-110", "La Palma"],
      ["jaz-120", "Los Rodeos"],
    ]) {
      const ahora = vuela(banco, avion, donde, { tomaLarga: true, finales: TOMAS });
      const antes = vuela(sinAguante, avion, donde, { tomaLarga: true, finales: TOMAS });
      expect(ahora.r.map((x) => [x.metros, x.caida]), `${avion} en ${donde}`).toEqual(
        antes.r.map((x) => [x.metros, x.caida]),
      );
    }
  });
});

/**
 * Que no sobre ninguna grabación de torre.
 *
 * La torre tenía siete frases grabadas y decía dos. Las otras cinco solo
 * aparecían en el guion que las generó: en `src/` no las nombraba nada, así
 * que viajaban en el pack a cada tablet para no sonar nunca. Es exactamente el
 * mismo agujero que tuvieron los cantos de cabina, y se tapa con la misma
 * prueba.
 */

import { describe, expect, it } from "vitest";
import manifiesto from "../../data/voces/torre/manifiesto.json";
import canarias from "../../data/voces/torre-canarias/manifiesto.json";
import { recetaDe, type Manifiesto } from "./banco-de-voz";
import {
  CLAVE_DE_TORRE,
  claveDeTorre,
  DICE_UN_AFIS,
  EN_UN_AFIS,
  enUnAfis,
  ESPERAN_SU_TOMA,
  NOMBRA_LA_PISTA,
  PISTA_DETRAS,
} from "./torre";
import { informacionEnPiezas } from "../flight/informacion-de-trafico";
import fuenteDelJuego from "../game.ts?raw";
import frases from "../../docs/voces/frases.json";
import { pistaEnCastellano, pistaEnPiezas } from "../flight/matricula";

describe("lo que dice la torre", () => {
  const grabadas = Object.keys(
    (manifiesto as { recetas: Record<string, unknown> }).recetas,
  );

  /*
   * Las de la lámpara —«autorizado a despegar», «mantenga fuera de pista»—
   * no van en esta tabla: las pide `luzDeTorre` por su clave del
   * diccionario, porque son la fraseología en castellano y no la inglesa de
   * la tabla. Ver `i18n/habla.ts`.
   */
  const DE_LA_LAMPARA = new Set([
    "torre.verde",
    "torre.roja",
    // Y los destellos de quien remonta, «regreso por pista» (H41i).
    "torre.regreso",
    // Y los de quien entra detrás del que aterriza, la condicional (H115). Ver `decirLaCondicional`.
    "torre.detras",
    // Y «continúe aproximación», que también se pide por su clave (H96). Ver `decirQueSigas`.
    "torre.continue",
    "torre.aterrizar",
    // Y la roja en el aire, la orden de irse al aire. Ver `luzDeTorre`.
    "torre.alAire",
    // Y a dónde se va, con su límite. Ver `autorizarLaRuta`.
    "torre.destino",
    /*
     * Y la información de tráfico, que tampoco es una orden de la tabla: la
     * pide `informarDelTrafico` por su clave, con la hora, las millas y la
     * altura en sus huecos. Ver `informacionEnPiezas`.
     */
    "torre.trafico",
    /*
     * Y el aviso de aves en la final, igual: lo pide `avisarDeLasAves` por su
     * clave, con la altura en su hueco. Ver `flight/aviso-de-aves.ts`.
     */
    "torre.aves",
    /*
     * Y lo que dice un AFIS en castellano, que es la lámpara dicha por quien
     * informa: lo pide `luzDeTorre` por su clave. Ver `Aerodrome.afis`.
     */
    "torre.afisLibre",
    "torre.afisLibreEnFinal",
    "torre.afisOcupada",
    "torre.afisSinTrafico",
    "torre.afisTraficoAterriza",
    "torre.afisTraficoDespega",
    /*
     * Y la autorización de altitud, en casa y en fraseología: la pide
     * `autorizarAltura` por su clave, con la altura en su hueco. Ver
     * `flight/autorizacion-de-altitud.ts`.
     */
    "torre.subir",
    "torre.climbTo",
    /*
     * Y lo que se pide por su clave, con tu matrícula en sus huecos: la prisa
     * por dejar la pista en castellano —la de fraseología está en la tabla— y
     * lo que se dice a quien aterrizó con la orden de irse al aire. Ver
     * `meterPrisaParaSalir` y `aterrizoContraLaOrden` en `game.ts`. Remontar
     * la pista ya está en la tabla: se le dice también al tráfico.
     */
    "torre.acelereAbandono",
    "torre.landedWithoutClearance",
    "torre.aterrizoSinPermiso",
    /*
     * Y el relevo de frecuencia, con tu matrícula delante: lo pide
     * `relevoDeFrecuencia` por su clave al cambiar de dependencia. Entran aquí
     * antes de grabarse para que, el día que se graben, la prueba no pida
     * tocar nada. Ver `flight/dependencia.ts`.
     */
    "torre.contactDeparture",
    "torre.contactControl",
    "torre.contactApproach",
    "torre.contactTower",
    // Y el relevo con su distintivo en el hueco (H180): ver `comoSeDiceElRelevo`.
    "torre.relevo",
    // Y la autorización de bajada con su altitud y su QNH (H184): ver `autorizacion-de-bajada.ts`.
    "torre.descendTo",
    // Y la autorización de aproximación (H188), antes de grabarse: ver `autorizacion-de-aproximacion.ts`.
    "torre.clearedApproach",
    /*
     * Y la salida desde la intersección —la oferta y la pista que queda—,
     * con la pista, la calle y los metros en sus huecos: las pide
     * `contarPorDondeSeSale`. Y el aviso de turbulencia de otro avión,
     * retransmitido con tu matrícula y su altura: lo pide `contarElPirep`.
     */
    "torre.ofreceInterseccion",
    "torre.tora",
    "torre.pirep.ligera",
    "torre.pirep.moderada",
    "torre.pirep.fuerte",
  ]);

  /*
   * Y **las piezas sueltas no son frases**: el alfabeto, las cifras, los lados
   * y los trozos de orden existen para rellenar huecos, no para pedirse por su
   * nombre. Se reconocen porque su receta es ella misma, que es lo que les deja
   * puesto el horneado. Ver `recetaDe` y `flight/matricula.ts`.
   */
  const recetas = (manifiesto as { recetas: Record<string, string[]> }).recetas;
  const esRelleno = (c: string) =>
    recetas[c]?.length === 1 && recetas[c]?.[0] === c;

  /*
   * Y las variantes por lado —`.L`, `.C`, `.R`— son la misma orden dicha en un
   * aeropuerto con pistas paralelas: en Gran Canaria, «zero three» a secas es
   * no decir cuál de las dos. Las elige `porRadio` a partir de la cabecera en
   * uso, no la tabla.
   */
  const sinLado = (c: string) => c.replace(/\.[LCR]$/, "");

  it("cada grabación de torre la pide alguien", () => {
    const apuntadas = new Set([
      ...Object.values(CLAVE_DE_TORRE),
      // Y lo de un AFIS en fraseología, que se pide por su clave.
      ...Object.keys(DICE_UN_AFIS),
    ]);
    expect(
      grabadas.filter(
        (c) =>
          !apuntadas.has(sinLado(c)) &&
          !DE_LA_LAMPARA.has(sinLado(c)) &&
          !esRelleno(c),
      ),
    ).toEqual([]);
  });

  it("y la tabla no apunta a grabaciones que no existen", () => {
    const hay = new Set(grabadas);
    expect(
      Object.values(CLAVE_DE_TORRE).filter((c) => !hay.has(c) && !ESPERAN_SU_TOMA.has(c)),
    ).toEqual([]);
  });

  /*
   * **Y las que esperan su toma, la esperan de verdad**, en las dos voces: en
   * cuanto se graban salen de `ESPERAN_SU_TOMA`, que es una excepción y no un
   * cajón.
   */
  it("y lo que espera su toma no está grabado en ninguna de las dos torres", () => {
    const deCanarias = new Set(
      Object.keys((canarias as { recetas: Record<string, unknown> }).recetas),
    );
    // Las de la tabla, y las de la lámpara, que se piden por su clave.
    const apuntadas = new Set([...Object.values(CLAVE_DE_TORRE), ...DE_LA_LAMPARA]);
    for (const c of ESPERAN_SU_TOMA) {
      expect(apuntadas.has(c), c).toBe(true);
      expect(grabadas, `${c} ya tiene toma: sácala de ESPERAN_SU_TOMA`).not.toContain(c);
      const suya = c.replace("torre.", "torre.canario.");
      expect(deCanarias.has(suya), `${suya} ya tiene toma`).toBe(false);
    }
  });

  /*
   * Y **cada una de las que nombran la pista tiene sus tres lados**. Si falta
   * uno, en el aeropuerto que lo use la frase no se monta y la dice la voz del
   * navegador, que suena a otra cosa y nadie se entera de por qué.
   */
  it("y las que nombran la pista tienen su versión de cada lado", () => {
    for (const cual of [
      "clearedTakeoff",
      "clearedLand",
      "lineUpWait",
      // Y las de quien viene por la otra punta. Ver `la-otra-cabecera.ts`.
      "pistaEnUso",
      "goAroundEnUso",
    ]) {
      for (const lado of ["L", "C", "R"]) {
        expect(grabadas).toContain(`torre.${cual}.${lado}`);
      }
    }
  });

  /*
   * La otra punta y el socorro: la pista en uso no es «runway occupied», y la
   * respuesta a un MAYDAY se pide tal cual se escribe en la tira de la radio.
   */
  it("la pista en uso, irse por ella y el MAYDAY tienen su grabación", () => {
    expect(claveDeTorre("runway in use")).toBe("torre.pistaEnUso");
    expect(claveDeTorre("go around, runway in use")).toBe("torre.goAroundEnUso");
    expect(claveDeTorre("roger MAYDAY")).toBe("torre.mayday");
    expect(grabadas).toContain("torre.mayday");
    // Y la pista en uso se dice detrás, que es como se informa.
    expect(PISTA_DETRAS.has("torre.pistaEnUso")).toBe(true);
    expect(PISTA_DETRAS.has("torre.clearedLand")).toBe(false);
  });

  it("reconoce la llamada tal y como la pide el juego", () => {
    expect(claveDeTorre("cleared for take-off")).toBe("torre.clearedTakeoff");
    expect(claveDeTorre("cleared to land")).toBe("torre.clearedLand");
  });

  it("y con punto al final, que es como se escribe una orden", () => {
    expect(claveDeTorre("Cleared for take-off.")).toBe("torre.clearedTakeoff");
  });

  it("lo que no está grabado se queda sin clave", () => {
    expect(claveDeTorre("cleared for the approach")).toBe(null);
    expect(claveDeTorre("")).toBe(null);
  });
  /*
   * **Y lo que la torre les da a los demás también está grabado**, que se
   * dice sin el viento: el viento te lo da a ti. Con el hueco del viento
   * obligatorio, sus «cleared for take-off» y «cleared to land» no se
   * montaban nunca: los decía la voz del navegador y, donde no la hay, no
   * sonaban. Se oía el «line up and wait» de otro, nunca su despegue, y
   * detrás tu «cleared to land» con él, para quien escucha, todavía en el eje.
   */
  it("las autorizaciones a los demás se montan sin viento, en las dos voces", () => {
    const aOtro = {
      c1: "fonetico.echo",
      c2: "fonetico.charlie",
      c3: "fonetico.kilo",
      c4: "fonetico.lima",
      c5: "fonetico.mike",
      r1: "cifra.1",
      r2: "cifra.2",
    };
    for (const [m, habla] of [
      [manifiesto, ""],
      [canarias, "canario."],
    ] as const)
      for (const orden of ["clearedTakeoff", "clearedLand", "lineUpWait"])
        for (const lado of ["", ".L"])
          expect(
            recetaDe(m as Manifiesto, `torre.${habla}${orden}${lado}`, aOtro),
            `${habla}${orden}${lado}`,
          ).not.toBeNull();
  });

  /*
   * **La información de tráfico está grabada, en las dos torres**, para
   * cualquier hora, distancia y altura que pueda salir. Se decía con la voz
   * del navegador, y en Brave para Linux esa voz es muda: de Taguató para
   * arriba, el tráfico no se oía.
   */
  it("la información de tráfico se monta con cualquier cifra, en las dos voces", () => {
    const yo = {
      c1: "fonetico.zulu",
      c2: "fonetico.papa",
      c3: "fonetico.alfa",
      c4: "fonetico.romeo",
      c5: "fonetico.india",
    };
    const PIE = 0.3048;
    for (const [m, clave] of [
      [manifiesto, "torre.trafico"],
      [canarias, "torre.canario.trafico"],
    ] as const)
      for (let hora = 1; hora <= 12; hora++)
        for (const millas of [0.2, 1, 2.6, 4, 5.9, 6.4])
          for (const pies of [-1250, -900, -310, 0, 120, 305, 640, 1000, 1200]) {
            const piezas = recetaDe(m as Manifiesto, clave, {
              ...yo,
              ...informacionEnPiezas({
                hora,
                distancia: millas * 1852,
                relativa: pies * PIE,
              }),
            });
            expect(piezas, `${clave} ${hora} h ${millas} NM ${pies} ft`).not.toBeNull();
          }
  });

  it("y «vacate next available», a quien se pasó la salida, también", () => {
    expect(claveDeTorre("vacate next available")).toBe("torre.vacateNext");
    const yo = {
      c1: "fonetico.echo",
      c2: "fonetico.charlie",
      c3: "fonetico.alfa",
      c4: "fonetico.romeo",
      c5: "fonetico.sierra",
    };
    expect(recetaDe(manifiesto as Manifiesto, "torre.vacateNext", yo)).not.toBeNull();
    expect(
      recetaDe(canarias as Manifiesto, "torre.canario.vacateNext", yo),
    ).not.toBeNull();
  });
});

/**
 * **Un AFIS no autoriza: informa.** Donde contesta uno, lo que la frecuencia
 * pide como orden de torre se dice como lo diría quien informa, y lo que un
 * AFIS no dice no se dice. Ver `EN_UN_AFIS`.
 */
describe("lo que dice un AFIS", () => {
  const recetas = (manifiesto as { recetas: Record<string, string[]> }).recetas;
  const deCanarias = (canarias as { recetas: Record<string, string[]> }).recetas;
  const aOtro = {
    c1: "fonetico.echo",
    c2: "fonetico.charlie",
    c3: "fonetico.kilo",
    c4: "fonetico.lima",
    c5: "fonetico.mike",
    r1: "cifra.0",
    r2: "cifra.2",
  };

  it("ninguna orden se queda en autorización", () => {
    for (const orden of [
      "torre.clearedTakeoff",
      "torre.clearedLand",
      "torre.holdShort",
      "torre.goAround",
    ]) {
      const dice = enUnAfis(orden);
      expect(dice, orden).not.toBeNull();
      expect(dice, orden).not.toMatch(/cleared|holdShort|lineUp|goAround/);
    }
  });

  it("y lo que no dice, no lo dice", () => {
    expect(enUnAfis("torre.vacateNext")).toBeNull();
    expect(enUnAfis("torre.clearedTo")).toBeNull();
    // Lo que es información se dice igual.
    expect(enUnAfis("torre.pistaEnUso")).toBe("torre.pistaEnUso");
    expect(enUnAfis("torre.mayday")).toBe("torre.mayday");
  });

  /*
   * **Y a nadie le hace esperar en el eje.** «Line up and wait» se decía
   * «runway free», el despegue de ese avión se callaba, y ese «runway free»
   * se quedaba oído sin que nada lo anulara: en La Gomera sonaba después tu
   * «pista libre», con la pista libre para dos. Entrar al eje se hace callado,
   * y su «runway free» suena al salir, que se la da y se la quita a la vez.
   */
  it("entrar al eje no se dice, y el despegue sí, siempre", () => {
    expect(enUnAfis("torre.lineUpWait")).toBeNull();
    expect(enUnAfis("torre.clearedTakeoff")).toBe("torre.afisFreeTakeoff");
  });

  it("todo lo que dice está grabado, en las dos voces y con su pista", () => {
    const dice = new Set([
      ...Object.keys(DICE_UN_AFIS),
      ...Object.values(EN_UN_AFIS).filter((c): c is string => !!c),
    ]);
    for (const c of dice) {
      expect(NOMBRA_LA_PISTA.has(c), `${c} nombra la pista`).toBe(true);
      expect(recetaDe(manifiesto as Manifiesto, c, aOtro), c).not.toBeNull();
      const suya = c.replace("torre.", "torre.canario.");
      expect(recetaDe(canarias as Manifiesto, suya, aOtro), suya).not.toBeNull();
    }
    for (const c of [
      "torre.afisLibre",
      "torre.afisLibreEnFinal",
      "torre.afisOcupada",
      "torre.afisSinTrafico",
      "torre.afisTraficoAterriza",
      "torre.afisTraficoDespega",
    ]) {
      expect(recetas[c], c).toBeDefined();
      expect(deCanarias[c.replace("torre.", "torre.canario.")], c).toBeDefined();
    }
  });
});

/**
 * **La verde nombra la pista, en castellano.** La torre de casa autorizaba
 * sin decir por dónde —«podés entrar», «podés aterrizar»— y la fraseología de
 * verdad la nombra: «pista dos cero, autorizado a aterrizar», y lo mismo al
 * despegar. Se monta por piezas, como la matrícula y las cifras del inglés:
 * diez cifras en castellano dicen cualquier pista, y el lado va en la clave.
 * Ver `pistaEnCastellano` en `flight/matricula.ts`.
 */
describe("la verde nombra la pista, en castellano", () => {
  const yo = {
    c1: "fonetico.zulu",
    c2: "fonetico.papa",
    c3: "fonetico.alfa",
    c4: "fonetico.romeo",
    c5: "fonetico.india",
  };

  it("las cifras de aquí, y el número como está pintado", () => {
    expect(pistaEnCastellano("20")).toEqual({
      relleno: { p1: "cifra.es.2", p2: "cifra.es.0" },
      sufijo: "",
      dicho: "dos cero",
      escrito: "20",
    });
    expect(pistaEnCastellano("3L")).toEqual({
      relleno: { p1: "cifra.es.0", p2: "cifra.es.3" },
      sufijo: ".L",
      dicho: "cero tres izquierda",
      escrito: "03L",
    });
    expect(pistaEnCastellano("cualquiera")).toBeNull();
  });

  it("y se monta entera en las dos voces, para despegar y aterrizar, con cada lado", () => {
    for (const cabecera of ["20", "03L", "21R", "12C"]) {
      const pista = pistaEnCastellano(cabecera)!;
      for (const [m, habla] of [
        [manifiesto, ""],
        [canarias, "canario."],
      ] as const)
        for (const orden of ["verde", "aterrizar"]) {
          const clave = `torre.${habla}${orden}${pista.sufijo}`;
          const piezas = recetaDe(m as Manifiesto, clave, { ...yo, ...pista.relleno });
          expect(piezas, clave).not.toBeNull();
          // Con la pista, sus dos cifras, y detrás la autorización.
          const texto = piezas!.join(" ");
          expect(texto, clave).toContain(`solo.pista ${pista.relleno.p1} ${pista.relleno.p2}`);
          expect(texto, clave).toMatch(
            orden === "verde" ? /autorizadoDespegar$/ : /autorizadoParaAterrizar$/,
          );
        }
    }
  });

  it("y la roja también, detrás de la orden: «mantenga fuera de pista dos cero»", () => {
    for (const cabecera of ["20", "03L", "21R", "12C"]) {
      const pista = pistaEnCastellano(cabecera)!;
      for (const [m, habla] of [
        [manifiesto, ""],
        [canarias, "canario."],
      ] as const) {
        const clave = `torre.${habla}roja${pista.sufijo}`;
        const piezas = recetaDe(m as Manifiesto, clave, { ...yo, ...pista.relleno });
        expect(piezas, clave).not.toBeNull();
        expect(piezas!.join(" "), clave).toContain(
          `solo.mantengaFuera ${pista.relleno.p1} ${pista.relleno.p2}`,
        );
      }
    }
  });
});

/**
 * **Los destellos de quien remonta, «regreso por pista», esperan su toma**
 * (H41i). La frase es la misma en las dos fuentes —DINAC R 4444, 12.3.4.7 p;
 * RD 1180/2018, anexo V, 1.4.8 p— y cada torre la dice con su voz. Hasta que
 * se grabe, la lámpara a destellos calla en castellano: lo que se mira es que
 * llegue a grabarse y que el juego no la pida sin su toma.
 */
describe("los destellos de quien remonta, grabados", () => {
  it("su pieza está en la lista de grabar, con cada torre", () => {
    const lista = frases as { id: string; voz: string; texto: string }[];
    const de = (id: string) => lista.find((f) => f.id === id);
    expect(de("torre.solo.regresoPorPista")).toMatchObject({
      voz: "torre",
      texto: "regreso por pista",
    });
    expect(de("torre.canario.solo.regresoPorPista")).toMatchObject({
      voz: "torre-canarias",
      texto: "regreso por pista",
    });
    // Grabada el 21-11-2026: ya no espera, y cada torre la arma con el indicativo y la pista.
    expect(ESPERAN_SU_TOMA.has("torre.regreso")).toBe(false);
    const yo = {
      c1: "fonetico.echo",
      c2: "fonetico.charlie",
      c3: "fonetico.alfa",
      c4: "fonetico.romeo",
      c5: "fonetico.sierra",
      ...pistaEnCastellano("34")?.relleno,
    };
    for (const lado of ["", ".L", ".R", ".C"]) {
      expect(recetaDe(manifiesto as Manifiesto, `torre.regreso${lado}`, yo), `torre.regreso${lado}`).not.toBeNull();
      expect(
        recetaDe(canarias as Manifiesto, `torre.canario.regreso${lado}`, yo),
        `torre.canario.regreso${lado}`,
      ).not.toBeNull();
    }
  });

  it("y la lámpara la pide solo si su toma está en el pack", () => {
    expect(fuenteDelJuego).toMatch(
      /"torre\.regreso",[\s\S]{0,400}if \(!this\.instructor\.vozDe\(suya, conQue\)\)/,
    );
  });
});

/**
 * **La condicional detrás del que aterriza, grabada** (H115): en castellano,
 * «detrás del tránsito que aterriza, alinee y espere pista dos cero, detrás»
 * —«alinee y mantenga» y «tráfico» en Canarias—, y en fraseología «behind the
 * landing traffic, line up and wait runway two zero, behind», con cada torre y
 * cada lado. Y el juego no la pide sin su toma.
 */
describe("la condicional detrás del que aterriza, grabada", () => {
  const yo = {
    c1: "fonetico.zulu",
    c2: "fonetico.papa",
    c3: "fonetico.alfa",
    c4: "fonetico.bravo",
    c5: "fonetico.charlie",
  };
  it("se monta entera en las dos voces, en castellano y en fraseología, con cada lado", () => {
    const es = { ...yo, ...pistaEnCastellano("20")?.relleno };
    const en = { ...yo, ...pistaEnPiezas("20")?.relleno };
    for (const lado of ["", ".L", ".R", ".C"]) {
      for (const [m, pre] of [
        [manifiesto, "torre"],
        [canarias, "torre.canario"],
      ] as const) {
        const castellano = recetaDe(m as Manifiesto, `${pre}.detras${lado}`, es);
        expect(castellano, `${pre}.detras${lado}`).not.toBeNull();
        expect(castellano!.at(-1), `${pre}.detras${lado}`).toBe(`${pre}.solo.detras`);
        const radio = recetaDe(m as Manifiesto, `${pre}.lineUpBehind${lado}`, en);
        expect(radio, `${pre}.lineUpBehind${lado}`).not.toBeNull();
        expect(radio!.at(-1), `${pre}.lineUpBehind${lado}`).toBe(`${pre}.solo.behind`);
      }
    }
    expect(ESPERAN_SU_TOMA.has("torre.lineUpBehind")).toBe(false);
    expect(claveDeTorre("behind the landing traffic, line up and wait")).toBe("torre.lineUpBehind");
    expect(enUnAfis("torre.lineUpBehind"), "un AFIS no la da").toBeNull();
    expect(NOMBRA_LA_PISTA.has("torre.lineUpBehind")).toBe(true);
  });

  it("y la lámpara la pide solo si su toma está en el pack", () => {
    expect(fuenteDelJuego).toMatch(
      /"torre\.detras",[\s\S]{0,400}if \(!this\.instructor\.vozDe\(suya, conQue\)\)/,
    );
  });
});

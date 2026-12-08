/**
 * **La lista interrumpida, y cómo se retoma** (H206, #95).
 *
 * Se monta el punto de espera como lo lee `Game.atenderALosFlapsDelDespegue`:
 * las dos líneas de la lista y la interrupción, con una boca de juguete que
 * dice cada frase lo que dura. Quien juega no toca nada, salvo donde se dice.
 */
import { describe, expect, it } from "vitest";
import fuenteDelJuego from "../game.ts?raw";
import hojaDeEstilo from "../style.css?raw";
import fuenteDeLaSenal from "../ui/senal.ts?raw";
import {
  ListaDeAntesDeDespegar,
  PACIENCIA_EN_LA_ESPERA,
  leTocaAlCompensador,
  type AntesDeDespegar,
} from "./flaps-de-despegue";
import {
  DURA_LA_LLAMADA,
  LLAMA_TRAS_PEDIRLA,
  ListaInterrumpida,
  RESPIRO,
  type LineaDeLaLista,
} from "./lista-interrumpida";
import type { Peldano } from "./escalera";

/** Lo que dura cada voz, s: las de la lista, de sus grabaciones; las nuevas, a ojo. */
const DURA: Record<string, number> = {
  "flaps:pide": 3.9,
  "flaps:losPone": 4.1,
  "compensador:pide": 5.7,
  "compensador:losPone": 5,
  "flaps:retoma": 3.9,
  "compensador:retoma": 5.7,
  explica: 9.5,
  cabina: 2,
  torre: 4,
};

interface Escena {
  readonly peldano: Peldano;
  readonly conTripulacion: boolean;
  /** A los cuántos segundos de parar pone quien juega los flaps, si los pone. */
  readonly ponLosFlapsA?: number;
  /** A los cuántos segundos de parar habla la torre, si habla. */
  readonly torreA?: number;
  /** La interrupción de la sesión: la misma entre salidas, como en `Game`. */
  readonly interrupcion?: ListaInterrumpida;
}

interface Suceso {
  readonly t: number;
  readonly que: string;
}

/**
 * Parado en la espera sesenta segundos. Devuelve lo que pasó, en orden, y
 * cuándo quedaron puestos los flaps.
 */
function enLaEspera(e: Escena): {
  sucesos: Suceso[];
  flapsA: number | null;
  interrupcion: ListaInterrumpida;
} {
  const flaps = new ListaDeAntesDeDespegar();
  const compensador = new ListaDeAntesDeDespegar();
  const interrupcion = e.interrupcion ?? new ListaInterrumpida();
  // Una salida nueva, como al volar: la explicación de la sesión se queda.
  interrupcion.paso({
    enTierra: false,
    pendiente: null,
    otraVoz: false,
    hablando: false,
    conTripulacion: e.conTripulacion,
    peldano: e.peldano,
    dt: 0.05,
  });
  const sucesos: Suceso[] = [];
  let flapsPuestos = false;
  let compensadorPuesto = false;
  let flapsA: number | null = null;
  /** Quién habla y hasta cuándo. */
  let instructoraHasta = 0;
  let otraHasta = 0;
  const dt = 0.05;
  for (let t = dt; t <= 60; t += dt) {
    if (e.ponLosFlapsA !== undefined && !flapsPuestos && t >= e.ponLosFlapsA) {
      flapsPuestos = true;
      flapsA = t;
      sucesos.push({ t, que: "quien juega pone los flaps" });
    }
    if (e.torreA !== undefined && t >= e.torreA && t < e.torreA + dt) {
      otraHasta = t + DURA.torre!;
      sucesos.push({ t, que: "habla la torre" });
    }
    const otraVoz = t < otraHasta;
    const hablando = t < instructoraHasta || otraVoz;
    const pendiente: LineaDeLaLista | null =
      flaps.yaPedida && !flapsPuestos
        ? "flaps"
        : compensador.yaPedida && !compensadorPuesto
          ? "compensador"
          : null;
    const r = interrupcion.paso({
      enTierra: true,
      pendiente,
      otraVoz,
      hablando,
      conTripulacion: e.conTripulacion,
      peldano: e.peldano,
      dt,
    });
    if (r?.que === "llama") {
      otraHasta = t + DURA.cabina!;
      sucesos.push({ t, que: "llama la tripulación" });
    } else if (r?.que === "retoma") {
      (r.linea === "flaps" ? flaps : compensador).retomar();
      instructoraHasta = t + (r.explica ? DURA.explica! : DURA[`${r.linea}:retoma`]!);
      sucesos.push({ t, que: `retoma ${r.linea}${r.explica ? " y lo explica" : ""}` });
    }
    const enPausa = interrupcion.enCurso;
    const l = {
      fase: "esperando" as const,
      enTierra: true,
      porElSuelo: 0,
      hablando: hablando || enPausa,
      peldano: e.peldano,
      dt,
    };
    const f: AntesDeDespegar | null = flaps.paso({ ...l, puestos: flapsPuestos });
    if (f) {
      if (f === "losPone") {
        flapsPuestos = true;
        flapsA = t;
      }
      instructoraHasta = t + DURA[`flaps:${f}`]!;
      sucesos.push({ t, que: `flaps: ${f}` });
    }
    if (leTocaAlCompensador(flaps, { conFlaps: true, flapsPuestos })) {
      const c = compensador.paso({
        ...l,
        hablando: l.hablando || t < instructoraHasta,
        puestos: compensadorPuesto,
      });
      if (c) {
        if (c === "losPone") compensadorPuesto = true;
        instructoraHasta = t + DURA[`compensador:${c}`]!;
        sucesos.push({ t, que: `compensador: ${c}` });
      }
    }
  }
  return { sucesos, flapsA, interrupcion };
}

const ques = (s: readonly Suceso[]): string[] => s.map((x) => x.que);
const cuando = (s: readonly Suceso[], que: string): number => {
  const x = s.find((y) => y.que === que);
  if (!x) throw new Error(`no pasó: ${que} (${ques(s).join(" · ")})`);
  return x.t;
};

describe("la tripulación llama a mitad de la lista", () => {
  it("con la línea de los flaps pedida y sin hacer, y al callar la lista", () => {
    const { sucesos } = enLaEspera({ peldano: "palabra", conTripulacion: true });
    const pide = cuando(sucesos, "flaps: pide");
    const llama = cuando(sucesos, "llama la tripulación");
    // Detrás de la voz que pide la línea, en el primer hueco: a mitad de la lista.
    expect(llama).toBeGreaterThanOrEqual(pide + DURA["flaps:pide"]! + LLAMA_TRAS_PEDIRLA - 0.06);
    expect(llama).toBeLessThan(pide + DURA["flaps:pide"]! + LLAMA_TRAS_PEDIRLA + 0.2);
  });

  it("mientras dura, la lista no pide ni pone nada; al acabar empieza otra vez y se para en lo que falta", () => {
    const { sucesos, flapsA } = enLaEspera({ peldano: "palabra", conTripulacion: true });
    const llama = cuando(sucesos, "llama la tripulación");
    const retoma = cuando(sucesos, "retoma flaps y lo explica");
    expect(retoma).toBeGreaterThanOrEqual(llama + Math.max(DURA_LA_LLAMADA, DURA.cabina! + RESPIRO) - 0.06);
    // Nada de la lista entre la llamada y la vuelta: ni la instructora los pone.
    const entre = sucesos.filter((s) => s.t > llama && s.t < retoma);
    expect(ques(entre)).toEqual([]);
    // Y la línea retomada tiene su paciencia entera: ella los pone después.
    expect(flapsA).not.toBeNull();
    expect(flapsA!).toBeGreaterThanOrEqual(retoma + PACIENCIA_EN_LA_ESPERA);
    // Detrás, la línea siguiente, como siempre.
    expect(ques(sucesos).slice(-2)).toEqual(["compensador: pide", "compensador: losPone"]);
  });

  it("si quien juega la hace mientras llaman, no hay nada que retomar", () => {
    const pide = cuando(enLaEspera({ peldano: "palabra", conTripulacion: true }).sucesos, "flaps: pide");
    const llama = pide + DURA["flaps:pide"]! + LLAMA_TRAS_PEDIRLA + 0.1;
    const { sucesos, interrupcion } = enLaEspera({
      peldano: "palabra",
      conTripulacion: true,
      ponLosFlapsA: llama + 1,
    });
    expect(ques(sucesos)).toContain("llama la tripulación");
    expect(ques(sucesos).some((q) => q.startsWith("retoma"))).toBe(false);
    expect(interrupcion.hechos).toEqual(["llama", "sinNadaQueRetomar"]);
  });

  it("y quien ya la tenía hecha no se queda sin la llamada: llega en la línea siguiente", () => {
    const { sucesos } = enLaEspera({ peldano: "palabra", conTripulacion: true, ponLosFlapsA: 1 });
    expect(ques(sucesos)).toContain("llama la tripulación");
    expect(ques(sucesos)).toContain("retoma compensador y lo explica");
  });
});

describe("se retoma desde arriba: «If interrupted, restart from the beginning» (AC 120-71B)", () => {
  const paso = (
    i: ListaInterrumpida,
    pendiente: LineaDeLaLista | null,
    otraVoz: boolean,
    segundos: number,
  ) => {
    let r = null;
    for (let t = 0; t < segundos; t += 0.05)
      r =
        i.paso({
          enTierra: true,
          pendiente,
          otraVoz,
          hablando: otraVoz,
          conTripulacion: false,
          peldano: "cabina",
          dt: 0.05,
        }) ?? r;
    return r;
  };

  it("se para en lo primero que falte, aunque no sea la línea que se leía", () => {
    const i = new ListaInterrumpida();
    // Interrumpida en la del compensador; mientras tanto, la palanca de flaps se movió.
    expect(paso(i, "compensador", true, 2)).toBeNull();
    expect(i.enCurso).toBe(true);
    expect(paso(i, "flaps", false, RESPIRO + 0.2)).toEqual({ que: "retoma", linea: "flaps", explica: false });
  });
});

describe("se explica una vez por sesión, y donde la instructora explica", () => {
  it("la segunda salida se retoma sola, sin explicarlo", () => {
    const sesion = new ListaInterrumpida();
    const primera = enLaEspera({ peldano: "dibujo", conTripulacion: true, interrupcion: sesion });
    expect(ques(primera.sucesos)).toContain("retoma flaps y lo explica");
    const segunda = enLaEspera({ peldano: "dibujo", conTripulacion: true, interrupcion: sesion });
    expect(ques(segunda.sucesos)).toContain("llama la tripulación");
    expect(ques(segunda.sucesos)).toContain("retoma flaps");
    expect(ques(segunda.sucesos)).not.toContain("retoma flaps y lo explica");
  });

  it("en el de cabina la lista es de quien vuela: se retoma, y no lo explica nadie", () => {
    const { sucesos } = enLaEspera({ peldano: "cabina", conTripulacion: true });
    expect(ques(sucesos)).toContain("llama la tripulación");
    expect(ques(sucesos)).toContain("retoma flaps");
    expect(ques(sucesos).some((q) => q.endsWith("lo explica"))).toBe(false);
  });

  it("y lo que no sonó, sin su grabación, vuelve a poder explicarse", () => {
    const sesion = new ListaInterrumpida();
    enLaEspera({ peldano: "cifra", conTripulacion: true, interrupcion: sesion });
    expect(sesion.yaExplicada).toBe(true);
    sesion.noSeExplico();
    const otra = enLaEspera({ peldano: "cifra", conTripulacion: true, interrupcion: sesion });
    expect(ques(otra.sucesos)).toContain("retoma flaps y lo explica");
  });
});

describe("lo que interrumpe es lo que pasa en ese avión", () => {
  it("sin tripulación de cabina y sin nadie que hable, nadie interrumpe", () => {
    const { sucesos, interrupcion } = enLaEspera({ peldano: "palabra", conTripulacion: false });
    expect(ques(sucesos)).toEqual([
      "flaps: pide",
      "flaps: losPone",
      "compensador: pide",
      "compensador: losPone",
    ]);
    expect(interrupcion.hechos).toEqual([]);
  });

  it("sin tripulación, la torre que habla a mitad de la lista la interrumpe igual", () => {
    const pide = cuando(enLaEspera({ peldano: "palabra", conTripulacion: false }).sucesos, "flaps: pide");
    const torreA = pide + DURA["flaps:pide"]! + 0.5;
    const { sucesos } = enLaEspera({ peldano: "palabra", conTripulacion: false, torreA });
    expect(ques(sucesos)).not.toContain("llama la tripulación");
    const retoma = cuando(sucesos, "retoma flaps y lo explica");
    expect(retoma).toBeGreaterThanOrEqual(torreA + DURA.torre! + RESPIRO - 0.06);
  });

  it("una interrupción por salida: la que viene detrás no retoma otra vez", () => {
    const pide = cuando(enLaEspera({ peldano: "cabina", conTripulacion: true }).sucesos, "flaps: pide");
    // La torre habla después de la vuelta a la línea, con los flaps todavía a medias.
    const { sucesos } = enLaEspera({ peldano: "cabina", conTripulacion: true, torreA: pide + 14 });
    expect(ques(sucesos)).toContain("habla la torre");
    expect(ques(sucesos).filter((q) => q.startsWith("retoma"))).toHaveLength(1);
  });
});

describe("en el juego", () => {
  const cuerpo = (() => {
    const i = fuenteDelJuego.indexOf("private atenderALosFlapsDelDespegue(");
    return fuenteDelJuego.slice(i, fuenteDelJuego.indexOf("\n  }\n", i));
  })();

  it("solo donde quien juega lee la lista: ni de pasaje ni con la mano de Jazlyn", () => {
    const sale = cuerpo.indexOf("if (this.dePasaje || this.manoDeJazlyn) return;");
    expect(sale).toBeGreaterThan(0);
    expect(cuerpo.indexOf("this.listaInterrumpida.paso(")).toBeGreaterThan(sale);
  });

  it("mientras dura, las dos líneas esperan", () => {
    expect(cuerpo).toMatch(/antesDeDespegar\.paso\(\{[^}]*hablando: lectura\.hablando \|\| enPausa/);
    expect(cuerpo).toMatch(
      /compensadorAntesDeDespegar\.paso\(\{[\s\S]*?hablando: lectura\.hablando \|\| this\.instructor\.hablando \|\| enPausa/,
    );
  });

  it("la línea retomada sale marcada, y la marca se ve sin leer", () => {
    expect(fuenteDelJuego.match(/pendiente: retomada !== undefined/g)).toHaveLength(2);
    expect(fuenteDeLaSenal).toContain('classList.toggle("senal--pendiente", opciones.pendiente === true)');
    expect(hojaDeEstilo).toMatch(/\.senal--pendiente \{\s*border-left: 10px solid var\(--ocre\);/);
  });

  it("la llamada se ve y se oye: el interfono, su nota y su voz", () => {
    const i = fuenteDelJuego.indexOf("private llamaLaTripulacion(");
    const llama = fuenteDelJuego.slice(i, fuenteDelJuego.indexOf("\n  }\n", i));
    expect(llama).toContain('"interfono"');
    expect(llama).toContain('this.avisar("llamadaACabina")');
    expect(llama).toContain('this.decirLaTripulacion("tripulacion.cabinaAsegurada")');
  });
});

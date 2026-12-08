/**
 * **Ver lo que esperabas ver** (H216, #95): llegando a un campo que hoy opera
 * por la otra punta, la pista de hoy se ve, la cuenta una vez la instructora
 * en los tres peldaños de abajo, y en el de cabina no habla nadie más.
 */
import { describe, expect, it } from "vitest";
import fuenteDelJuego from "../game.ts?raw";
import { conViento, GRAN_CANARIA, TENERIFE_NORTE } from "../world/scenarios";
import { TIEMPO_DE_CASA, type Meteo } from "../world/meteo";
import { cabeceraEnUso } from "../world/cabecera-en-uso";
import { DIBUJOS } from "../ui/senal";
import { hayTexto } from "../i18n";
import { laInstructoraLoExplica, PELDANOS } from "./escalera";
import { SE_DICE_DESDE } from "./la-otra-cabecera";
import {
  hoyNoEsLaDeSiempre,
  LaPistaDeHoy,
  PARTE_DEL_CAMINO,
  SE_CUENTA_DESDE,
  type LlegandoA,
} from "./la-pista-de-hoy";

const viento = (de: number, kt: number): Meteo => ({ ...TIEMPO_DE_CASA, vientoDe: de, vientoKt: kt });

describe("la pista de hoy y la de siempre", () => {
  it("con poco viento, Los Rodeos opera por su preferente, y no hay nada que contar", () => {
    const hoy = conViento(TENERIFE_NORTE, viento(290, 3));
    expect(cabeceraEnUso(hoy)).toBe("12");
    expect(hoyNoEsLaDeSiempre(hoy)).toBeNull();
  });

  it("con viento del oeste de verdad opera por la 30, y la de siempre sigue siendo la 12", () => {
    const hoy = conViento(TENERIFE_NORTE, viento(290, 12));
    expect(cabeceraEnUso(hoy)).toBe("30");
    expect(hoy.cabeceraDeSiempre).toBe("12");
    expect(hoyNoEsLaDeSiempre(hoy)).toEqual({ hoy: "30", deSiempre: "12" });
  });

  it("y la de siempre no se pierde si al campo le llega otro parte", () => {
    const hoy = conViento(conViento(TENERIFE_NORTE, viento(290, 12)), viento(290, 14));
    expect(hoyNoEsLaDeSiempre(hoy)).toEqual({ hoy: "30", deSiempre: "12" });
  });

  it("vale para cualquier campo, no solo para Los Rodeos", () => {
    const deSiempre = cabeceraEnUso(GRAN_CANARIA)!;
    const alReves = (GRAN_CANARIA.runway.heading + 180) % 360;
    const hoy = conViento(GRAN_CANARIA, viento(Math.round(alReves), 15));
    const pista = hoyNoEsLaDeSiempre(hoy);
    expect(pista?.deSiempre).toBe(deSiempre);
    expect(pista?.hoy).not.toBe(deSiempre);
  });
});

describe("cuándo se cuenta", () => {
  const otra = { hoy: "30", deSiempre: "12" } as const;
  const llegando = (falta: number, cambia: Partial<LlegandoA> = {}): LlegandoA => ({
    campo: "tenerife-norte",
    salida: "la-palma",
    pista: otra,
    falta,
    camino: 200000,
    enTierra: false,
    ...cambia,
  });

  it("en el punto del ATIS, una vez por campo", () => {
    const l = new LaPistaDeHoy();
    expect(l.paso(llegando(SE_CUENTA_DESDE + 500))).toBeNull();
    expect(l.paso(llegando(SE_CUENTA_DESDE - 500))).toEqual(otra);
    expect(l.paso(llegando(SE_CUENTA_DESDE - 1500))).toBeNull();
    expect(l.paso(llegando(20000))).toBeNull();
  });

  it("en una ruta corta, un poco pasada la mitad del camino", () => {
    const l = new LaPistaDeHoy();
    const camino = 40000;
    expect(l.paso(llegando(camino * PARTE_DEL_CAMINO + 100, { camino }))).toBeNull();
    expect(l.paso(llegando(camino * PARTE_DEL_CAMINO - 100, { camino }))).toEqual(otra);
  });

  it("si hoy es la de siempre, o no se va a otro campo, nada", () => {
    const l = new LaPistaDeHoy();
    expect(l.paso(llegando(30000, { pista: null }))).toBeNull();
    expect(l.paso(llegando(30000, { campo: null }))).toBeNull();
    // Volver al de salida: ahí ya se despegó por la de hoy.
    expect(l.paso(llegando(30000, { campo: "la-palma" }))).toBeNull();
    expect(l.paso(llegando(30000, { enTierra: true }))).toBeNull();
  });

  it("y tarde no: dentro de los diez kilómetros habla la torre, y ya no se cuenta", () => {
    const l = new LaPistaDeHoy();
    expect(l.paso(llegando(SE_DICE_DESDE - 1000))).toBeNull();
    expect(l.paso(llegando(SE_DICE_DESDE + 5000))).toBeNull();
  });

  it("otro vuelo vuelve a contarlo", () => {
    const l = new LaPistaDeHoy();
    expect(l.paso(llegando(30000))).toEqual(otra);
    l.reiniciar();
    expect(l.paso(llegando(30000))).toEqual(otra);
  });

  it("y a otro campo distinto en el mismo vuelo, también", () => {
    const l = new LaPistaDeHoy();
    expect(l.paso(llegando(30000))).toEqual(otra);
    expect(l.paso(llegando(30000, { campo: "gran-canaria" }))).toEqual(otra);
  });
});

describe("en el juego", () => {
  const cuerpo = (() => {
    const i = fuenteDelJuego.indexOf("private contarLaPistaDeHoy(): void {");
    expect(i).toBeGreaterThan(0);
    return fuenteDelJuego.slice(i, fuenteDelJuego.indexOf("\n  }\n", i));
  })();

  it("se mira cada vez que se mira el ATIS", () => {
    expect(fuenteDelJuego).toMatch(/this\.darElAtis\(\);\s*this\.contarLaPistaDeHoy\(\);/);
  });

  it("el dibujo, en los cuatro peldaños; la palabra y la frase con cifras, según la escalera", () => {
    expect(DIBUJOS["pista-de-hoy"]).toContain("<path");
    expect(cuerpo).toContain('this.hud.senal.mostrar("pista-de-hoy"');
    expect(cuerpo).toContain('t("palabra.pistaDeHoy")');
    expect(cuerpo).toContain('t("vuelo.pistaDeHoyConCifras"');
    for (const clave of ["vuelo.pistaDeHoy", "palabra.pistaDeHoy", "vuelo.pistaDeHoyConCifras"])
      expect(hayTexto(clave), clave).toBe(true);
  });

  it("la voz es la de la instructora, una vez y solo en los tres de abajo: en el de cabina, la torre y la colación", () => {
    expect(cuerpo).toContain('this.explicarUnaVez("vuelo.pistaDeHoy")');
    // Ni la torre ni nadie más dice nada nuevo aquí: un suceso, una voz.
    expect(cuerpo).not.toMatch(/this\.(?:torre|quienVuela|porRadio|instructor)\b/);
    expect(PELDANOS.filter((p) => laInstructoraLoExplica(p))).toEqual(["dibujo", "palabra", "cifra"]);
    const unaVez = fuenteDelJuego.slice(
      fuenteDelJuego.indexOf("private explicarUnaVez("),
      fuenteDelJuego.indexOf("private explicarUnaVez(") + 300,
    );
    expect(unaVez).toContain("laInstructoraLoExplica(this.tier.avisos)");
  });

  it("ni de pasaje ni con la mano de Jazlyn, donde la llegada no es de quien juega", () => {
    expect(cuerpo).toMatch(/if \(this\.dePasaje \|\| this\.manoDeJazlyn\) return;/);
  });

  it("y otro vuelo la vuelve a mirar", () => {
    expect(fuenteDelJuego).toMatch(/this\.laOtraCabecera\.reiniciar\(\);\s*this\.laPistaDeHoy\.reiniciar\(\);/);
  });
});

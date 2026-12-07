/**
 * **El transpondedor, con su código a la vista** (H185, #83): el código del
 * vuelo según el país y el campo de salida, el 7600 al callarse la radio y el
 * 7700 al declarar la emergencia, marcados rueda a rueda, y la ventanilla
 * desde Taguató en el cuadro plano y en la cabina. Las fuentes, en la cabecera
 * de `transpondedor.ts` y en el ADR 0014, enmienda H185.
 */
import { describe, expect, it } from "vitest";
import juego from "../game.ts?raw";
import { AIRCRAFT } from "./aircraft";
import { CODIGO_SIN_RADIO, hayLampara } from "./fallo-de-radio";
import {
  CADA_RUEDA,
  CODIGO_DE_EMERGENCIA,
  codigoDelVuelo,
  codigoMarcando,
  elTranspondedor,
  esDeEmergencia,
  modoDelTranspondedor,
  seVeElTranspondedor,
  SIN_ASIGNAR,
  SIN_CONTROL,
} from "./transpondedor";
import { oaciDe, SCENARIOS } from "../world/scenarios";
import { Tablero, transpondedor } from "../ui/tablero";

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

describe("el código del vuelo, si nadie asigna otro", () => {
  it("en España, el 2000 con control y el 7000 sin él (SERA.13005 b); AIP, ENR 1.6-6, 2.1)", () => {
    expect(codigoDelVuelo("es", true)).toBe("2000");
    expect(codigoDelVuelo("es", false)).toBe("7000");
  });

  it("en Paraguay, el 2000 siempre, con torre o sin ella (AIP, ENR 1.6-2, 2)", () => {
    expect(codigoDelVuelo("py", true)).toBe("2000");
    expect(codigoDelVuelo("py", false)).toBe("2000");
    expect(codigoDelVuelo("inventado", false)).toBe(SIN_ASIGNAR);
  });

  it("campo a campo: Los Rodeos y Asunción, 2000; La Gomera, con AFIS, 7000; Concepción, con AFIS, 2000", () => {
    const de = (oaci: string): string => {
      const e = SCENARIOS.find((s) => oaciDe(s) === oaci);
      if (!e) throw new Error(oaci);
      return codigoDelVuelo(e.pais, hayLampara(e.aerodrome));
    };
    expect(de("GCXO")).toBe(SIN_ASIGNAR);
    expect(de("SGAS")).toBe(SIN_ASIGNAR);
    expect(de("GCGM")).toBe(SIN_CONTROL);
    expect(de("SGCO")).toBe(SIN_ASIGNAR);
  });

  it("y ningún escenario sale con un código de emergencia", () => {
    for (const e of SCENARIOS)
      expect(esDeEmergencia(codigoDelVuelo(e.pais, hayLampara(e.aerodrome))), e.id).toBe(false);
  });
});

describe("los de emergencia, marcados rueda a rueda", () => {
  it("del 2000 al 7600 pasa por el 7000, una rueda cada CADA_RUEDA", () => {
    expect(codigoMarcando("2000", CODIGO_SIN_RADIO, -1)).toBe("2000");
    expect(codigoMarcando("2000", CODIGO_SIN_RADIO, 0)).toBe("7000");
    expect(codigoMarcando("2000", CODIGO_SIN_RADIO, CADA_RUEDA)).toBe("7600");
    expect(codigoMarcando("2000", CODIGO_SIN_RADIO, 10)).toBe("7600");
    expect(codigoMarcando("7000", CODIGO_DE_EMERGENCIA, CADA_RUEDA)).toBe("7700");
  });

  it("puesto, la ventanilla va en ámbar; con el del vuelo, no", () => {
    expect(elTranspondedor("2000", null, 5, "ALT")).toEqual({ codigo: "2000", modo: "ALT", especial: false });
    const puesto = { codigo: CODIGO_DE_EMERGENCIA, desde: 10, antes: "2000" };
    expect(elTranspondedor("2000", puesto, 10, "ALT")).toMatchObject({ codigo: "7000", especial: false });
    expect(elTranspondedor("2000", puesto, 20, "ALT")).toMatchObject({ codigo: "7700", especial: true });
    expect(esDeEmergencia("7600")).toBe(true);
    expect(esDeEmergencia("7000")).toBe(false);
  });

  it("el modo: en espera en tierra antes de despegar y tras la lista; en ALT en el aire", () => {
    expect(modoDelTranspondedor(false, false, false)).toBe("STBY");
    expect(modoDelTranspondedor(true, true, false)).toBe("ALT");
    expect(modoDelTranspondedor(false, true, false)).toBe("ALT");
    expect(modoDelTranspondedor(false, true, true)).toBe("STBY");
  });
});

describe("cableado en el juego", () => {
  it("el 7600 se pone al callarse la radio, y se quita al volver", () => {
    expect(cuerpoDe(/private seCallaLaRadio\(\): void /)).toContain("this.ponerElCodigo(CODIGO_SIN_RADIO);");
    // Y al volver, el del vuelo otra vez: el asignado si lo hay (H186). Ver `codigo-asignado.test.ts`.
    expect(cuerpoDe(/private devolverLaRadio\(\): void /)).toContain("this.quitarElCodigo(CODIGO_SIN_RADIO);");
  });

  it("el 7700 se pone con la llamada del MAYDAY y del PAN PAN, que lo dicen en la tira", () => {
    for (const firma of [/private declararMayday\(/, /private declararPanPan\(/]) {
      const cuerpo = cuerpoDe(firma);
      expect(cuerpo).toContain("squawking 7700");
      expect(cuerpo).toContain("this.ponerElCodigo(CODIGO_DE_EMERGENCIA);");
    }
  });

  it("un vuelo nuevo vuelve al código del vuelo", () => {
    expect(cuerpoDe(/private empezarUnVueloNuevo\(\): void /)).toContain("this.codigoPuesto = null;");
  });

  it("el cuadro plano y la cabina en 3D enseñan el mismo, que sale de un solo sitio", () => {
    expect(juego).toMatch(/const xpdr = this\.elTranspondedor\(\);/);
    expect(juego).toMatch(/this\.aircraftMesh\.radioDeHablar\?\.ponerTranspondedor\(xpdr\)/);
    expect(juego).toMatch(/\n\s+xpdr,\n/);
  });
});

describe("la ventanilla, desde Taguató", () => {
  it("se ve en el peldaño que da cifras y en el de cabina, no abajo", () => {
    expect(seVeElTranspondedor("simple")).toBe(false);
    expect(seVeElTranspondedor("basic")).toBe(false);
    expect(seVeElTranspondedor("numeric")).toBe(true);
    expect(seVeElTranspondedor("full")).toBe(true);
  });

  it("cada avión de la flota la lleva en el cuadro, con «XPDR», el código y el modo", () => {
    const ventanilla = transpondedor();
    expect(ventanilla).toContain('data-desde="3"');
    expect(ventanilla).toContain(">XPDR<");
    expect(ventanilla).toContain('data-xpdr="codigo"');
    expect(ventanilla).toContain('data-xpdr="modo"');
    for (const a of AIRCRAFT) expect(new Tablero().markup(a, 3), a.id).toContain('data-hud="transpondedor"');
  });
});

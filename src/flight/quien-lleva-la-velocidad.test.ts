/**
 * **Perderse en los modos** (H207, issue #95): el cambio de modo que se lee.
 *
 * Que la velocidad pase del motor al morro se ve en el FMA, con su recuadro
 * y su glosa; se explica una vez por vuelo, en los peldaños de abajo y no en
 * el de cabina; y solo en los aviones que llevan gases automáticos.
 */
import { describe, expect, it } from "vitest";
import juego from "../game.ts?raw";
import { AERONAVES, aeronavePorId } from "./aeronaves";
import { llevaGasesAutomaticos, llevaPilotoAutomatico } from "./gases-automaticos";
import {
  cambioDeMano,
  claveDelCambioDeMano,
  quienLlevaLaVelocidad,
  type LosModos,
} from "./quien-lleva-la-velocidad";
import { laInstructoraLoExplica, PELDANOS } from "./escalera";
import { LoQueCambia } from "./lo-que-cambia";
import { valeMientrasSeaVerdad, yaNoEsVerdad, type LoQuePasa } from "../audio/boca";
import { ES_PY } from "../i18n/es-PY";
import { EN } from "../i18n/en";
import {
  CABEN_EN_UN_RENGLON,
  glosaDeLosGases,
  glosaDelModo,
  partirLaGlosa,
} from "../ui/glosas-del-fma";
import { Tablero } from "../ui/tablero";
import { claseDeRecogida, rotuloDeLosGases, rotuloDelModo } from "./recogida";

const en = (vertical: LosModos["vertical"], gases: LosModos["gases"]): LosModos => ({
  vertical,
  gases,
});

describe("quién lleva la velocidad", () => {
  it("con SPD el motor, con THR o IDLE el morro, sin gases quien vuela", () => {
    expect(quienLlevaLaVelocidad(en("ALT", "SPD"))).toBe("motor");
    expect(quienLlevaLaVelocidad(en("VNAV PTH", "SPD"))).toBe("motor");
    expect(quienLlevaLaVelocidad(en("FLCH SPD", "THR"))).toBe("morro");
    expect(quienLlevaLaVelocidad(en("FLCH SPD", "IDLE"))).toBe("morro");
    expect(quienLlevaLaVelocidad(en("V/S", null))).toBe("piloto");
  });
});

describe("el cambio de mano", () => {
  it("de la altura a cambiar de nivel: la velocidad pasa al morro, subiendo o bajando", () => {
    expect(cambioDeMano(en("ALT", "SPD"), en("FLCH SPD", "THR"))).toBe("sube");
    expect(cambioDeMano(en("ALT", "SPD"), en("FLCH SPD", "IDLE"))).toBe("baja");
    // Por la senda del plan, los gases llevan la velocidad: una ventanilla
    // por encima la cambia de mano y sube (lo del Asiana 214).
    expect(cambioDeMano(en("VNAV PTH", "SPD"), en("FLCH SPD", "THR"))).toBe("sube");
  });

  it("darse la vuelta sin soltarla también es un cambio que leer", () => {
    expect(cambioDeMano(en("FLCH SPD", "THR"), en("FLCH SPD", "IDLE"))).toBe("baja");
    expect(cambioDeMano(en("FLCH SPD", "IDLE"), en("FLCH SPD", "THR"))).toBe("sube");
  });

  it("lo que no es un cambio de mano no se lee", () => {
    // El mismo modo otra vez.
    expect(cambioDeMano(en("FLCH SPD", "THR"), en("FLCH SPD", "THR"))).toBeNull();
    // Al capturar, la velocidad vuelve al motor: eso no sorprende.
    expect(cambioDeMano(en("FLCH SPD", "THR"), en("ALT", "SPD"))).toBeNull();
    // Recién puesto: lo cuenta quien lo pone.
    expect(cambioDeMano(null, en("FLCH SPD", "THR"))).toBeNull();
    // Sin gases automáticos no hay cambio de mano.
    expect(cambioDeMano(en("ALT", "SPD"), null)).toBeNull();
  });

  it("la instructora lee el FMA si se ve, y señala la palanca si no", () => {
    expect(claveDelCambioDeMano("sube", true)).toBe("vuelo.modo.flchSube");
    expect(claveDelCambioDeMano("sube", false)).toBe("vuelo.modo.flchSube.sinVer");
    expect(claveDelCambioDeMano("baja", true)).toBe("vuelo.modo.flchBaja");
    expect(claveDelCambioDeMano("baja", false)).toBe("vuelo.modo.flchBaja.sinVer");
    for (const c of ["sube", "baja"] as const)
      for (const fma of [true, false]) {
        const k = claveDelCambioDeMano(c, fma);
        expect(ES_PY[k], k).toBeTruthy();
        expect(EN[k], k).toBeTruthy();
        // El rótulo no se traduce: «FLCH» tal cual, en los dos idiomas.
        if (fma) {
          expect(ES_PY[k]).toContain("FLCH");
          expect(EN[k]).toContain("FLCH");
        }
        // Castellano paraguayo, sin «mandar».
        expect(ES_PY[k]).not.toMatch(/mand[aá]/i);
      }
  });
});

describe("se explica una vez, en sus peldaños, y solo en los aviones que lo tienen", () => {
  const leer = juego.slice(juego.indexOf("private leerElCambioDeModo("));
  const cuerpo = leer.slice(0, leer.indexOf("\n  }\n"));

  it("la explica `explicarUnaVez`: en los tres peldaños de abajo y no en el de cabina", () => {
    expect(cuerpo).toMatch(/this\.explicarUnaVez\(clave\)/);
    expect(juego).toMatch(
      /private explicarUnaVez\([^)]*\)[^{]*\{\s*if \(!laInstructoraLoExplica\(this\.tier\.avisos\) \|\| this\.explicadoEnEsteVuelo\.has\(clave\)\)/,
    );
    expect(PELDANOS.filter((p) => laInstructoraLoExplica(p))).toEqual(["dibujo", "palabra", "cifra"]);
    expect(laInstructoraLoExplica("cabina")).toBe(false);
  });

  it("una vez por vuelo cada sentido, se diga con el FMA o con la palanca", () => {
    expect(cuerpo).toMatch(/if \(this\.explicadoEnEsteVuelo\.has\(hermana\)\) return;/);
    expect(cuerpo).toMatch(/this\.explicadoEnEsteVuelo\.add\(hermana\)/);
  });

  it("con un ejercicio en el aire no se explica, pero el cambio se sigue viendo", () => {
    const calla = cuerpo.indexOf("this.loQueCalla.lasExplicaciones");
    expect(calla).toBeGreaterThan(cuerpo.indexOf("latirQuienLlevaElGas"));
    expect(calla).toBeLessThan(cuerpo.indexOf("explicarUnaVez"));
  });

  it("puesto sobre un cambio de nivel se lee, salvo si al ponerlo se cuenta la palanca", () => {
    const poner = juego.slice(juego.indexOf("const gasesContadosAntes"));
    expect(poner.slice(0, 900)).toMatch(
      /if \(puesto && this\.gasesPuestos\)\s*this\.modosLeidos =\s*!gasesContadosAntes && this\.explicadoEnEsteVuelo\.has\("vuelo\.gasesAutomaticos"\)\s*\? null\s*: \{ vertical: "ALT", gases: "SPD" \};/,
    );
  });

  it("se lee el cambio solo con gases automáticos puestos", () => {
    expect(juego).toMatch(
      /const modos: LosModos \| null = gases === null \? null : \{ vertical: this\.modoVertical, gases \};/,
    );
    expect(juego).toMatch(/const gases: ModoDeGases \| null = !this\.gasesPuestos\s*\? null/);
  });

  it("los gases automáticos, solo en los reactores; el automático sin ellos, en las hélices", () => {
    const conGases = AERONAVES.filter((a) => llevaGasesAutomaticos(a)).map((a) => a.id);
    expect(conGases.sort()).toEqual(["jaz-110", "jaz-120", "jaz-90"]);
    for (const id of ["jaz-20", "jaz-40", "jaz-50", "jaz-60"]) {
      const a = aeronavePorId(id)!;
      expect(llevaPilotoAutomatico(a), id).toBe(true);
      expect(llevaGasesAutomaticos(a), id).toBe(false);
    }
    expect(llevaPilotoAutomatico(aeronavePorId("jaz-25")!)).toBe(false);
  });
});

describe("el cambio se ve en el FMA", () => {
  it("las dos columnas que cambian se recuadran, y suena el tono si no lo hizo la mano", () => {
    const l = new LoQueCambia();
    const fma = (gases: string, vertical: string) => ({ gases, lateral: "HDG HOLD", vertical });
    const lectura = { spd: null, alt: 9000, altPorLaMano: false, fmaPorLaMano: false, dt: 0.1 };
    l.paso({ ...lectura, fma: fma("SPD", "ALT") });
    l.paso({ ...lectura, fma: fma("SPD", "ALT") });
    const c = l.paso({ ...lectura, fma: fma("IDLE", "FLCH SPD") });
    expect([...c.nuevos].sort()).toEqual(["fma-gases", "fma-vertical"]);
    expect(c.suena).toBe(true);
  });

  /*
   * **Con las letras del JAZ 90, que son las de un E-Jet** (H210). El banco
   * del navegador no veía nunca el recuadro, y era esto: cambiaba la
   * ventanilla con el avión ya en FLCH, y darse la vuelta dentro de FLCH no
   * cambia ni una letra del FMA de un E-Jet —`SPDE` subiendo y bajando, el
   * «speed on elevator»—. La palanca sí late, porque el empuje se va de un
   * tope al otro; recuadro no hay, porque no hay modo nuevo. El cambio que sí
   * se recuadra es el que deja ALT.
   */
  it("en el E-Jet, dejar ALT recuadra las dos columnas; darse la vuelta en FLCH, ninguna", () => {
    const clase = claseDeRecogida(aeronavePorId("jaz-90")!);
    const fma = (gases: "velocidad" | "empuje" | "ralenti", vertical: "ALT" | "FLCH SPD") => ({
      gases: rotuloDeLosGases(clase, gases),
      lateral: rotuloDelModo(clase, "HDG HOLD"),
      vertical: rotuloDelModo(clase, vertical),
    });
    const lectura = { spd: null, alt: 9000, altPorLaMano: false, fmaPorLaMano: false, dt: 0.1 };

    const nivelado = new LoQueCambia();
    nivelado.paso({ ...lectura, fma: fma("velocidad", "ALT") });
    nivelado.paso({ ...lectura, fma: fma("velocidad", "ALT") });
    const deja = nivelado.paso({ ...lectura, alt: 6000, fma: fma("ralenti", "FLCH SPD") });
    expect([...deja.nuevos].sort()).toEqual(["alt", "fma-gases", "fma-vertical"]);
    expect(fma("velocidad", "ALT")).toEqual({ gases: "SPDT", lateral: "HDG", vertical: "ALT" });

    const subiendo = new LoQueCambia();
    subiendo.paso({ ...lectura, fma: fma("empuje", "FLCH SPD") });
    subiendo.paso({ ...lectura, fma: fma("empuje", "FLCH SPD") });
    const vuelta = subiendo.paso({ ...lectura, alt: 6000, fma: fma("ralenti", "FLCH SPD") });
    expect(fma("empuje", "FLCH SPD")).toEqual(fma("ralenti", "FLCH SPD"));
    expect(vuelta.nuevos).toEqual(["alt"]);
    // Y la mano de la velocidad no cambia, pero el empuje sí: eso es lo que late.
    expect(cambioDeMano(en("FLCH SPD", "THR"), en("FLCH SPD", "IDLE"))).toBe("baja");
  });

  it("cada modo lleva su glosa, corta, en los dos idiomas", () => {
    const claves = [
      ...(["velocidad", "empuje", "ralenti", "recogida"] as const).map(glosaDeLosGases),
      ...(["HDG HOLD", "HDG SEL", "LOC", "ALT", "V/S", "FLCH SPD", "VNAV PTH", "G/S"] as const).map(
        glosaDelModo,
      ),
    ];
    for (const k of claves) {
      expect(ES_PY[k], k).toBeTruthy();
      expect(EN[k], k).toBeTruthy();
      // Cabe en un tercio de la franja: veinte letras.
      expect(ES_PY[k].length, k).toBeLessThanOrEqual(20);
      expect(EN[k]!.length, k).toBeLessThanOrEqual(20);
    }
    // Y en uno o dos renglones, sin pisar la columna de al lado.
    for (const k of claves)
      for (const texto of [ES_PY[k], EN[k]!]) {
        const [uno, dos] = partirLaGlosa(texto);
        expect(uno.length, texto).toBeLessThanOrEqual(CABEN_EN_UN_RENGLON);
        expect(dos.length, texto).toBeLessThanOrEqual(CABEN_EN_UN_RENGLON);
        expect([uno, dos].filter(Boolean).join(" "), texto).toBe(texto);
      }
    // La pareja que hay que saber leer: el motor o la nariz a la marca.
    expect(ES_PY[glosaDeLosGases("velocidad")]).toMatch(/motor/);
    expect(ES_PY[glosaDelModo("FLCH SPD")]).toMatch(/nariz/);
  });

  it("la glosa va debajo de la pantalla de vuelo, en el peldaño de las letras y no en el de cabina", () => {
    for (const id of ["jaz-90", "jaz-120", "jaz-110"]) {
      const cuadro = new Tablero().markup(aeronavePorId(id)!, 3);
      // Fuera del dibujo, que escala, y en el orden de las columnas (H212).
      const fila = cuadro.slice(cuadro.indexOf("</svg>"));
      expect(fila, id).toMatch(
        /data-hud="fma-glosas"[\s\S]*data-fma-glosa="gases"[\s\S]*data-fma-glosa="lateral"[\s\S]*data-fma-glosa="vertical"/,
      );
      expect(cuadro.slice(0, cuadro.indexOf("</svg>")), id).not.toMatch(/data-fma-glosa/);
      // El rótulo se queda en el FMA.
      expect(cuadro, id).toMatch(/data-fma="vertical"/);
      // En el de cabina, el FMA de un avión de verdad: sin glosas.
      expect(new Tablero().markup(aeronavePorId(id)!, 4), id).not.toMatch(/data-fma-glosa/);
    }
    // Las hélices no llevan FMA, ni glosa.
    expect(new Tablero().markup(aeronavePorId("jaz-60")!, 3)).not.toMatch(/data-fma-glosa/);
  });
});

describe("lo que dice la instructora vale mientras sea verdad", () => {
  const pasa = (velocidadConElMorro: LoQuePasa["velocidadConElMorro"]): LoQuePasa => ({
    enTierra: false,
    automatico: true,
    gasDelAvion: false,
    fase: "crucero",
    consejoPendiente: false,
    velocidadConElMorro,
  });

  it("espera sin reloj, y se cae al capturar o al darse la vuelta", () => {
    for (const k of [
      "vuelo.modo.flchSube",
      "vuelo.modo.flchSube.sinVer",
      "vuelo.modo.flchBaja",
      "vuelo.modo.flchBaja.sinVer",
    ])
      expect(valeMientrasSeaVerdad(k), k).toBe(true);
    expect(yaNoEsVerdad("vuelo.modo.flchSube", pasa("sube"))).toBe(false);
    expect(yaNoEsVerdad("vuelo.modo.flchSube", pasa(null))).toBe(true);
    expect(yaNoEsVerdad("vuelo.modo.flchSube", pasa("baja"))).toBe(true);
    expect(yaNoEsVerdad("vuelo.modo.flchBaja.sinVer", pasa("baja"))).toBe(false);
    expect(yaNoEsVerdad("vuelo.modo.flchBaja.sinVer", pasa(null))).toBe(true);
  });
});

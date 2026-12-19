/**
 * **Cada helicóptero dice y dibuja lo suyo, de su ficha** (enmienda H295 del
 * ADR 0026, #199). El UH-1H se montó sobre el Super Puma y heredaba lo que
 * este cuenta de sí mismo con las cifras escritas a mano: cuatro palas a 265
 * vueltas en la tarjeta, «se pararon los motores» con un solo T53, el crucero
 * de 136 kt por encima de su raya roja, «helicóptero grande de rescate», sus
 * dibujos con cuatro palas y ruedas y, al par, la frase del bimotor que pierde
 * un motor. Cada prueba mira los dos, y que el Super Puma sigue igual.
 */
import { afterAll, describe, expect, it, vi } from "vitest";
import type { AircraftConfig } from "../flight/aircraft";
import { DE_SU_CLASE, fichaTecnicaDe } from "../flight/ficha-tecnica";
import type { FichaDeHelicoptero } from "../flight/helicoptero";
import { SUPER_PUMA_EN_EL_JUEGO } from "../flight/helicoptero-en-el-juego";
import { fraseDelMorroQueSeVa, presentacionDeLaLeccion } from "../flight/lecciones-del-rotor";
import { SUPER_PUMA } from "../flight/super-puma";
import { UH_1H } from "../flight/uh-1h";
import { UH_1H_EN_EL_JUEGO } from "../flight/uh-1h-en-el-juego";
import { setLocale, t, type TranslationKey } from "../i18n";
import { EN } from "../i18n/en";
import { ES_PY } from "../i18n/es-PY";
import { conSusMotores } from "../i18n/motores";
import { cuadroDe } from "./cuadro";
import {
  formaDe,
  formaDelAparato,
  helicopteroDeEspaldas,
  helicopteroDePerfil,
  helicopteroDesdeArriba,
  palasDeRotor,
} from "./dibujos-del-helicoptero";
import { explicaDelDial } from "./esfera-svg";
import { explicacionDe as delRegistro } from "./explicaciones";
import { ponerLasDeSerie } from "./explicaciones-de-serie";
import { explicacionDe, VOCES_DE_SUS_PIEZAS } from "./explicaciones-del-avion";
import { Pictogramas, motorMas } from "./pictogramas";
import { dibujoDelEjercicio } from "./hangar";
import { columnaDelRotor } from "./relojes-del-rotor";
import { retratoDe } from "./retratos";
import { Tablero } from "./tablero";

const LOS_DOS: readonly (readonly [string, AircraftConfig, FichaDeHelicoptero])[] = [
  ["Super Puma", SUPER_PUMA_EN_EL_JUEGO, SUPER_PUMA],
  ["UH-1H", UH_1H_EN_EL_JUEGO, UH_1H],
];

const rpm = (f: FichaDeHelicoptero) => Math.round((f.rotor.vueltas * 60) / (2 * Math.PI));

/** Un número de cien a novecientos noventa y nueve, en femenino, como lo dice la instructora. */
function enLetraEs(n: number): string {
  const CIENTOS = ["", "ciento", "doscientas", "trescientas", "cuatrocientas", "quinientas"];
  const DECENAS = ["", "", "veinte", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta"];
  const UNIDADES = ["", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"];
  const c = Math.floor(n / 100);
  const d = Math.floor((n % 100) / 10);
  const u = n % 10;
  const resto = d === 2 && u > 0 ? `veinti${UNIDADES[u]}` : u ? `${DECENAS[d]} y ${UNIDADES[u]}` : DECENAS[d];
  return `${CIENTOS[c]} ${resto}`.trim();
}

/** Y en inglés. */
function enLetraEn(n: number): string {
  const UNIDADES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
  const DECENAS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy"];
  const c = Math.floor(n / 100);
  const d = Math.floor((n % 100) / 10);
  const u = n % 10;
  return `${UNIDADES[c]} hundred and ${DECENAS[d]}${u ? `-${UNIDADES[u]}` : ""}`;
}

describe("la tarjeta: sus rotores, de su ficha", () => {
  it("el UH-1H es de dos palas a 324 vueltas, con el de cola de dos palas a la izquierda; el Super Puma, el de siempre", () => {
    expect([UH_1H.rotor.palas, rpm(UH_1H), UH_1H.cola.palas, UH_1H.cola.lado]).toEqual([2, 324, 2, "izquierda"]);
    expect([SUPER_PUMA.rotor.palas, rpm(SUPER_PUMA), SUPER_PUMA.cola.palas, SUPER_PUMA.cola.lado]).toEqual([
      4,
      265,
      5,
      "derecha",
    ]);
  });

  it("lo que se lee lleva las cifras de su ficha, en los dos idiomas", () => {
    // `setLocale` le pone el idioma a la página, y aquí no hay página.
    vi.stubGlobal("document", { documentElement: {} });
    try {
      setLocale("es-PY");
      const sp = explicacionDe("rotor", SUPER_PUMA_EN_EL_JUEGO);
      // El Super Puma dice lo mismo que antes, letra por letra.
      expect(t(sp.texto, sp.valores)).toBe(
        "Rotor principal. Sus cuatro palas son alas que giran, 265 vueltas por minuto, y miden 15,6 metros de punta a punta. Sostienen al helicóptero en el aire, y si el rotor se inclina, el helicóptero va para ese lado.",
      );
      const spCola = explicacionDe("rotor-de-cola", SUPER_PUMA_EN_EL_JUEGO);
      expect(t(spCola.texto, spCola.valores)).toContain("Rotor de cola, con cinco palas, en el costado derecho de la cola.");

      const uh = explicacionDe("rotor", UH_1H_EN_EL_JUEGO);
      expect(t(uh.texto, uh.valores)).toContain("Sus dos palas son alas que giran, 324 vueltas por minuto, y miden 14,6 metros");
      const uhCola = explicacionDe("rotor-de-cola", UH_1H_EN_EL_JUEGO);
      expect(t(uhCola.texto, uhCola.valores)).toContain("Rotor de cola, con dos palas, en el costado izquierdo de la cola.");

      setLocale("en");
      const uhEn = explicacionDe("rotor", UH_1H_EN_EL_JUEGO);
      expect(t(uhEn.texto, uhEn.valores)).toContain("Its two blades are wings that spin, 324 turns a minute, and they measure 14.6 metres");
      const colaEn = explicacionDe("rotor-de-cola", UH_1H_EN_EL_JUEGO);
      expect(t(colaEn.texto, colaEn.valores)).toContain("with two blades, on the left side of the tail");
    } finally {
      setLocale("es-PY");
    }
  });
  afterAll(() => vi.unstubAllGlobals());

  it("y lo que se oye, una frase grabada por aparato, dice lo de su ficha y no lo de otro", () => {
    for (const [nombre, a, f] of LOS_DOS) {
      const voces = VOCES_DE_SUS_PIEZAS[f.id];
      expect(voces, nombre).toBeDefined();
      const rotor = explicacionDe("rotor", a);
      const cola = explicacionDe("rotor-de-cola", a);
      expect(rotor.voz, nombre).toBe(voces!.rotor);
      expect(cola.voz, nombre).toBe(voces!.rotorDeCola);
      expect(rotor.muda, nombre).toBeUndefined();
      const palas = ES_PY[`tarjeta.cuantas.${f.rotor.palas}` as TranslationKey];
      expect(ES_PY[rotor.voz], nombre).toContain(`${palas} palas`);
      expect(ES_PY[rotor.voz], nombre).toContain(`${enLetraEs(rpm(f))} vueltas`);
      expect(EN[rotor.voz], nombre).toContain(`${enLetraEn(rpm(f))} turns`);
      const lado = ES_PY[`tarjeta.lado.${f.cola.lado}`];
      expect(ES_PY[cola.voz], nombre).toContain(`en el costado ${lado}`);
      expect(EN[cola.voz], nombre).toContain(`on the ${EN[`tarjeta.lado.${f.cola.lado}`]} side`);
    }
  });

  it("un helicóptero sin su frase grabada no habla al tocar el punto: antes callado que con las cifras de otro", () => {
    const otro: AircraftConfig = {
      ...UH_1H_EN_EL_JUEGO,
      helicoptero: { ...UH_1H, id: "otro" },
    };
    const e = explicacionDe("rotor", otro);
    expect(e.muda).toBe(true);
    expect(e.valores?.palas).toBe("dos");
  });

  it("y el dibujo del punto lleva sus palas", () => {
    const brazos = (svg: string) => (svg.match(/ L[\d.]+ [\d.]+/g) ?? []).length;
    expect(brazos(explicacionDe("rotor", SUPER_PUMA_EN_EL_JUEGO).dibujo)).toBe(4);
    expect(brazos(explicacionDe("rotor", UH_1H_EN_EL_JUEGO).dibujo)).toBe(2);
    const deCola = (svg: string) => (svg.match(/M34 20 l/g) ?? []).length;
    expect(deCola(explicacionDe("rotor-de-cola", SUPER_PUMA_EN_EL_JUEGO).dibujo)).toBe(5);
    expect(deCola(explicacionDe("rotor-de-cola", UH_1H_EN_EL_JUEGO).dibujo)).toBe(2);
  });
});

describe("la ficha técnica y la descripción", () => {
  it("el crucero del UH-1H, 127 mph de Jane's, por debajo de su raya roja; el del Super Puma, el de Airbus", () => {
    const kt = (ms: number) => ms / (1852 / 3600);
    const uh = fichaTecnicaDe(UH_1H_EN_EL_JUEGO);
    expect(Math.round(kt(uh.crucero))).toBe(110);
    expect(uh.crucero).toBeLessThan(uh.vne!);
    expect(Math.round(kt(fichaTecnicaDe(SUPER_PUMA_EN_EL_JUEGO).crucero))).toBe(136);
  });

  it("su clase, con su peso de Bell", () => {
    expect(DE_SU_CLASE["uh-1h"]?.referencia).toBe("Bell UH-1H");
    expect(fichaTecnicaDe(UH_1H_EN_EL_JUEGO).mtow).toBe(UH_1H.masaMaxima);
  });

  it("utilitario y de un motor, no el «grande de rescate» del Super Puma", () => {
    expect(UH_1H_EN_EL_JUEGO.descriptionKey).not.toBe(SUPER_PUMA_EN_EL_JUEGO.descriptionKey);
    expect(ES_PY[UH_1H_EN_EL_JUEGO.descriptionKey as TranslationKey]).toMatch(/utilitario, de un solo motor/);
    expect(EN[UH_1H_EN_EL_JUEGO.descriptionKey as TranslationKey]).toMatch(/Single-engine utility helicopter/);
  });
});

describe("lo que cuenta motores, con los que lleva", () => {
  it("la autorrotación del UH-1H dice «el motor», y la del Super Puma, «los motores»", () => {
    for (const k of [
      "ejercicio.autorrotacion.antes",
      "ejercicio.autorrotacion.ahora",
      "ejercicio.autorrotacion.ahoraTuyo",
    ] as const) {
      const uno = conSusMotores(k, UH_1H_EN_EL_JUEGO.motores);
      const dos = conSusMotores(k, SUPER_PUMA_EN_EL_JUEGO.motores);
      expect(dos).toBe(k);
      expect(ES_PY[dos]).toMatch(/los motores/);
      expect(ES_PY[uno]).not.toMatch(/motores/);
      expect(ES_PY[uno]).toMatch(/el motor/);
      expect(EN[uno]).toMatch(/The engine|the engine will stop/);
    }
  });

  it("y ningún texto de helicóptero con un motor habla de motores en plural", () => {
    const deHelicoptero = Object.keys(ES_PY).filter((k) => /^ejercicio\.(?:autorrotacion|estacionario|par|efecto-suelo)\./.test(k));
    for (const k of deHelicoptero) {
      const queSuena = conSusMotores(k as TranslationKey, 1);
      expect(ES_PY[queSuena], queSuena).not.toMatch(/\bmotores\b/);
    }
  });
});

describe("las lecciones del rotor, con lo de cada aparato", () => {
  it("el morro que se va: a la izquierda con el pie derecho, y a la derecha con el izquierdo, sin la frase del bimotor", () => {
    expect(ES_PY[fraseDelMorroQueSeVa("izquierda")]).toMatch(/a la izquierda\. Pisá el pedal derecho/);
    expect(ES_PY[fraseDelMorroQueSeVa("derecha")]).toMatch(/a la derecha\. Pisá el pedal izquierdo/);
    expect(ES_PY[fraseDelMorroQueSeVa("derecha")]).not.toMatch(/avión/);
  });

  it("el efecto suelo se mira en la aguja de su cuadro: el FLI de la VMS, o el par de las agujas", () => {
    expect(presentacionDeLaLeccion("efecto-suelo", SUPER_PUMA, true)).toBe("ejercicio.efecto-suelo.antes");
    expect(presentacionDeLaLeccion("efecto-suelo", UH_1H, true)).toBe("ejercicio.efecto-suelo.antesPar");
    expect(ES_PY["ejercicio.efecto-suelo.antesPar"]).toMatch(/aguja del par/);
    // Lo demás no cambia.
    expect(presentacionDeLaLeccion("estacionario", UH_1H, false)).toBe("ejercicio.estacionario.antesTuyo");
    expect(presentacionDeLaLeccion("par", UH_1H, true)).toBe("ejercicio.par.antes");
  });
});

describe("los dibujos, con su forma", () => {
  const uh = formaDe(UH_1H);
  const sp = formaDe(SUPER_PUMA);

  it("la forma sale de la ficha: palas, patines o ruedas, y hacia dónde gira", () => {
    expect(uh).toEqual({ palas: 2, patines: true, sentido: -1 });
    expect(sp).toEqual({ palas: 4, patines: false, sentido: 1 });
    expect(formaDelAparato(UH_1H_EN_EL_JUEGO)).toEqual(uh);
    expect(formaDelAparato({ helicoptero: undefined })).toBeNull();
  });

  it("de perfil, patines o ruedas", () => {
    expect(helicopteroDePerfil(8, 8, 8, sp).match(/<circle/g)?.length).toBe(2);
    expect(helicopteroDePerfil(8, 8, 8, uh)).not.toContain("<circle");
    expect(helicopteroDePerfil(8, 8, 8, uh)).toContain("Q16.5 12.6");
  });

  it("desde arriba, sus palas: el aspa de cuatro, una raya de dos", () => {
    const palas = (svg: string) => (svg.match(/<rect x="11.2"/g) ?? []).length;
    expect(palas(helicopteroDesdeArriba(sp))).toBe(2);
    expect(helicopteroDesdeArriba(sp)).toContain('rotate(45 12 10.2)');
    expect(helicopteroDesdeArriba(sp)).toContain('rotate(-45 12 10.2)');
    expect(palas(helicopteroDesdeArriba(uh))).toBe(1);
  });

  it("los pictogramas: de espaldas con patines y el rotor que gira con sus palas", () => {
    expect(helicopteroDeEspaldas(uh)).not.toBe(helicopteroDeEspaldas(sp));
    expect((palasDeRotor(17, 17, 16, 4).match(/<rect/g) ?? []).length).toBe(2);
    expect((palasDeRotor(17, 17, 16, 2).match(/<rect/g) ?? []).length).toBe(1);
    const markup = Pictogramas.markup("rotor", uh);
    expect(markup).toContain(helicopteroDeEspaldas(uh).trim().slice(0, 40));
    expect(markup).not.toContain(helicopteroDeEspaldas(sp).trim());
    // Sin su forma, un helicóptero no se pinta con la de otro: falla.
    expect(() => Pictogramas.markup("rotor", null)).toThrow();
    expect(() => motorMas("rotor", null)).toThrow();
  });

  it("el hangar: los ejercicios del helicóptero, con sus patines y sus palas, y el par hacia su lado", () => {
    for (const id of ["autorrotacion", "estacionario", "efecto-suelo"] as const) {
      expect(dibujoDelEjercicio(id, uh), id).toContain("Q16.5 12.6");
      expect(dibujoDelEjercicio(id, sp), id).not.toContain("Q16.5 12.6");
    }
    const parUh = dibujoDelEjercicio("par", uh);
    const parSp = dibujoDelEjercicio("par", sp);
    expect((parUh.match(/<rect x="11.2"/g) ?? []).length).toBe(1);
    expect((parSp.match(/<rect x="11.2"/g) ?? []).length).toBe(2);
    // El UH-1H se va a la derecha: la flecha, en espejo; y el pie, el izquierdo.
    expect(parUh).toContain("scale(-1 1)");
    expect(parSp).not.toContain("scale(-1 1)");
    expect(parUh).not.toBe(parSp);
  });

  /*
   * **La placa del cuadro lleva su retrato**, el del hangar, con sus patines
   * fotografiados del `.glb` (H299). Mientras estuvo en desarrollo llevaba
   * una silueta de patines dibujada; con el retrato se fue.
   */
  it("la placa del cuadro, con su retrato, el de su modelo", () => {
    const html = new Tablero().markup(UH_1H_EN_EL_JUEGO, 3);
    expect(html).toContain(retratoDe("uh-1h"));
    expect(html).not.toContain("tablero__silueta");
  });

  it("la losa del rotor del teléfono, con la suya", () => {
    expect(cuadroDe(UH_1H_EN_EL_JUEGO).relojesDelRotor?.forma).toEqual(uh);
  });
});

describe("sus relojes se explican al tocarlos", () => {
  it("cada reloj de la columna lleva la suya, de helicóptero, y el depósito la de siempre", () => {
    const svg = columnaDelRotor(300, 400, cuadroDe(UH_1H_EN_EL_JUEGO));
    for (const id of ["rotor-tacometro", "rotor-par", "rotor-egt", "rotor-n1", "combustible"])
      expect(svg, id).toContain(`data-explica="${id}"`);
    expect(svg).not.toContain('data-explica="motor"');
    expect(explicaDelDial("motor-0")).toBe("motor");
  });

  it("y están en el registro, con su rótulo de cabina, su palabra y su texto en los dos idiomas", () => {
    ponerLasDeSerie();
    for (const id of ["rotor-tacometro", "rotor-par", "rotor-egt", "rotor-n1"]) {
      const e = delRegistro(id);
      expect(e, id).toBeDefined();
      expect(e!.rotulo, id).toBeTruthy();
      for (const k of [e!.corta, e!.texto]) {
        expect(ES_PY[k], k).toBeTruthy();
        expect(EN[k], k).toBeTruthy();
      }
    }
    expect(ES_PY["explica.rotor-par.texto"]).toMatch(/caja de la transmisión/);
    expect(ES_PY["explica.rotor-tacometro.texto"]).toMatch(/se separan/);
  });
});

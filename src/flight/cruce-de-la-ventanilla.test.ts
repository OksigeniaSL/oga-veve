/**
 * La altitud que pone uno y comprueba el otro (H232, #81): en el peldaño de
 * cabina y en el avión de dos pilotos la pone el primer oficial y la anuncia
 * con la forma del FCTM —«flight level one one zero set»—, quien juega la
 * comprueba tocando la ventanilla, y si la gira a otra, el primer oficial le
 * dice la autorizada, una vez. Abajo la pone la instructora, y en Taguató
 * cuenta el porqué hasta que se sabe. Sin castigo: nada se bloquea.
 *
 * Y al final, que `game.ts`, el cuadro y la boca están cableados así, leyendo
 * su fuente, como la prueba del primer oficial.
 */

import { describe, expect, it } from "vitest";
import fuenteDelJuego from "../game.ts?raw";
import fuenteDelHud from "../ui/hud.ts?raw";
import fuenteDelTablero from "../ui/tablero.ts?raw";
import fuenteDelTelefono from "../ui/cuadro-telefono.ts?raw";
import { ARAI, PYKASU, TIJERETA, YVAGA } from "./aircraft";
import { PELDANOS } from "./escalera";
import {
  ANUNCIO_DE_LA_ALTITUD,
  CruceDeLaVentanilla,
  MANO_QUIETA,
  RECORDATORIO_DE_LA_ALTITUD,
  YA_SE_SABE,
  anuncioDeLaAltitud,
  PIEZAS_DE_LA_ALTITUD,
  quienPoneLaVentanilla,
  recordatorioDeLaAltitud,
  seComprueba,
} from "./cruce-de-la-ventanilla";
import { TRANSICION_CANARIAS, TRANSICION_PARAGUAY } from "./autorizacion-de-altitud";
import { explicaA, valeMientrasSeaVerdad, yaNoEsVerdad, type LoQuePasa } from "../audio/boca";
import { suenaSinInstructora } from "./sin-instructora";
import { ES_PY } from "../i18n/es-PY";
import { EN } from "../i18n/en";

describe("quién pone la altitud de la torre", () => {
  it("arriba, en el avión de dos pilotos, el primer oficial; en el de uno, quien vuela", () => {
    for (const avion of [ARAI, YVAGA, TIJERETA])
      expect(quienPoneLaVentanilla("cabina", avion), avion.name).toBe("primerOficial");
    expect(quienPoneLaVentanilla("cabina", PYKASU)).toBe("quienVuela");
  });

  it("abajo, la instructora, en cualquier avión", () => {
    for (const p of PELDANOS.filter((p) => p !== "cabina"))
      for (const avion of [ARAI, PYKASU]) expect(quienPoneLaVentanilla(p, avion)).toBe("instructora");
  });

  it("se comprueba lo del primer oficial, y lo de la instructora solo donde se lee la cifra", () => {
    expect(seComprueba("cabina", "primerOficial")).toBe(true);
    expect(seComprueba("cifra", "instructora")).toBe(true);
    expect(seComprueba("palabra", "instructora")).toBe(false);
    expect(seComprueba("dibujo", "instructora")).toBe(false);
    // Lo que pone quien vuela solo no lo comprueba nadie: no hay otro.
    expect(seComprueba("cabina", "quienVuela")).toBe(false);
  });
});

describe("lo que dice el primer oficial", () => {
  it("el anuncio, con la forma del FCTM: lo que se pone, el valor y «set»", () => {
    expect(anuncioDeLaAltitud(11000, TRANSICION_CANARIAS)).toEqual({
      dicho: "flight level one one zero set",
      relleno: { altura: "altura.nivel cifra.1 cifra.1 cifra.0" },
    });
    expect(anuncioDeLaAltitud(6000, TRANSICION_CANARIAS)).toEqual({
      dicho: "altitude six thousand set",
      relleno: { altura: "altura.altitude altura.miles.6" },
    });
    expect(anuncioDeLaAltitud(3000, TRANSICION_PARAGUAY)?.dicho).toBe("altitude three thousand set");
    expect(anuncioDeLaAltitud(19000, TRANSICION_PARAGUAY)?.dicho).toBe("flight level one niner zero set");
  });

  it("y el recordatorio, la autorizada tal cual", () => {
    expect(recordatorioDeLaAltitud(11000, TRANSICION_CANARIAS)).toEqual({
      dicho: "we are cleared to flight level one one zero",
      relleno: { altura: "altura.nivel cifra.1 cifra.1 cifra.0" },
    });
    expect(recordatorioDeLaAltitud(6000, TRANSICION_CANARIAS)?.dicho).toBe("we are cleared to six thousand");
  });

  it("un número que no se puede montar con lo grabado no se dice", () => {
    expect(anuncioDeLaAltitud(2500, TRANSICION_CANARIAS)).toBeNull();
    expect(anuncioDeLaAltitud(1000, TRANSICION_CANARIAS)).toBeNull();
    expect(recordatorioDeLaAltitud(7000, 8000)).toBeNull();
  });
});

describe("la ventanilla que pone uno y comprueba el otro", () => {
  it("late hasta que se toca, y tocarla otra vez no cuenta dos", () => {
    const c = new CruceDeLaVentanilla();
    expect(c.pendiente).toBe(false);
    expect(c.tocar()).toBe(false);
    c.poner(6000, "primerOficial", true);
    expect(c.pendiente).toBe(true);
    expect(c.tocar()).toBe(true);
    expect(c.pendiente).toBe(false);
    expect(c.tocar()).toBe(false);
    expect(c.vecesComprobada).toBe(1);
  });

  it("sin comprobarla no pasa nada: el aro se apaga con la bajada y nada se recuerda", () => {
    const c = new CruceDeLaVentanilla();
    c.poner(11000, "primerOficial", true);
    expect(c.paso({ ventanilla: 11000, desdeLaMano: 60 })).toBeNull();
    c.olvidar();
    expect(c.pendiente).toBe(false);
    expect(c.autorizada).toBeNull();
  });

  it("girada a otra y quieta, el primer oficial la recuerda una vez; la autorización siguiente lo rearma", () => {
    const c = new CruceDeLaVentanilla();
    c.poner(11000, "primerOficial", true);
    c.girar();
    expect(c.pendiente).toBe(false);
    // Con la mano todavía en la rueda, no: a medio camino marca cualquier cosa.
    expect(c.paso({ ventanilla: 12000, desdeLaMano: MANO_QUIETA / 2 })).toBeNull();
    expect(c.paso({ ventanilla: 12000, desdeLaMano: MANO_QUIETA })).toBe(11000);
    // Una vez: el reloj no la rearma.
    expect(c.paso({ ventanilla: 12000, desdeLaMano: 600 })).toBeNull();
    c.poner(17000, "primerOficial", true);
    c.girar();
    expect(c.paso({ ventanilla: 16000, desdeLaMano: MANO_QUIETA })).toBe(17000);
  });

  it("girada y dejada en la buena no se recuerda nada", () => {
    const c = new CruceDeLaVentanilla();
    c.poner(11000, "primerOficial", true);
    c.girar();
    expect(c.paso({ ventanilla: 11000, desdeLaMano: MANO_QUIETA })).toBeNull();
    expect(c.paso({ ventanilla: 11000, desdeLaMano: 600 })).toBeNull();
  });

  it("lo que pone la instructora no lo recuerda nadie: abajo no hay primer oficial", () => {
    const c = new CruceDeLaVentanilla();
    c.poner(6000, "instructora", true);
    c.girar();
    expect(c.paso({ ventanilla: 9000, desdeLaMano: 60 })).toBeNull();
  });

  it("la instructora lo cuenta una vez por vuelo, y deja de contarlo cuando se sabe", () => {
    const c = new CruceDeLaVentanilla();
    expect(c.tocaExplicar).toBe(true);
    c.contada();
    expect(c.tocaExplicar).toBe(false);
    c.nuevoVuelo();
    expect(c.tocaExplicar).toBe(true);
    for (let i = 0; i < YA_SE_SABE; i++) {
      c.poner(6000 + i * 1000, "instructora", true);
      c.tocar();
    }
    c.nuevoVuelo();
    expect(c.tocaExplicar).toBe(false);
  });
});

describe("y el cableado", () => {
  const cuerpo = (fuente: string, firma: string): string => {
    const i = fuente.indexOf(firma);
    expect(i, firma).toBeGreaterThan(-1);
    return fuente.slice(i, fuente.indexOf("\n  }\n", i));
  };

  it("la altura de la torre: arriba la pone el primer oficial; abajo la instructora, y lo cuenta", () => {
    const autorizar = cuerpo(fuenteDelJuego, "private autorizarAltura(pies: number): void {");
    expect(autorizar).toContain("quienPoneLaVentanilla(this.tier.avisos, this.aircraft)");
    expect(autorizar).toContain("this.queLaPongaElPrimerOficial(pies, transicion)");
    expect(autorizar).toContain('this.decirLoGrabado("vuelo.cruce.comprobala", "normal", (que) => {');
    // Contado cuando suena, no cuando se pide (H236): si se retira sin sonar, se cuenta en el siguiente.
    expect(autorizar).toContain('if (que === "empieza" || que === "no-suena") this.cruceDeLaAltitud.contada();');
    const pone = cuerpo(fuenteDelJuego, "private queLaPongaElPrimerOficial(");
    expect(pone).toContain('this.cruceDeLaAltitud.poner(puesta, "primerOficial", true)');
    expect(pone).toContain("this.instructor.vozDe(ANUNCIO_DE_LA_ALTITUD, a.relleno)");
    const recuerda = cuerpo(fuenteDelJuego, "private recordarLaAltitud(): void {");
    expect(recuerda).toContain("RECORDATORIO_DE_LA_ALTITUD");
  });

  it("la rueda y el dedo: girarla la mira, tocarla la comprueba", () => {
    expect(cuerpo(fuenteDelJuego, "girarLaVentanillaAlt(pasos: number): void {")).toContain(
      "this.cruceDeLaAltitud.girar()",
    );
    expect(cuerpo(fuenteDelJuego, "tocarLaVentanillaAlt(): void {")).toContain("this.cruceDeLaAltitud.tocar()");
    expect(fuenteDelJuego).toContain("this.hud.onTocarLaVentanilla(() => this.tocarLaVentanillaAlt())");
    expect(fuenteDelHud).toMatch(/else if \(zona\.hasAttribute\("data-mcp-alt"\)\) this\.tocarLaVentanillaHandler\?\.\(\)/);
    expect(fuenteDelTablero).toContain('classList.toggle("cr__sel--comprobar", !!v?.porComprobar)');
    // En el teléfono la cifra pedida va en la losa de la altitud: tocarla es mirarla.
    expect(fuenteDelHud).toContain('if (losa.classList.contains("tel__losa--alt")) this.tocarLaVentanillaHandler?.();');
    expect(fuenteDelTelefono).toContain('classList.toggle("tel__sel--comprobar", !!v?.porComprobar');
  });

  it("el porqué de comprobarla vale mientras esté por comprobar (H236)", () => {
    const retirar = cuerpo(fuenteDelJuego, "private retirarLoQueYaNoEsVerdad(");
    expect(retirar).toContain("ventanillaPorComprobar: this.cruceDeLaAltitud.pendiente,");
  });

  it("la comprobación es de la subida: al bajar se olvida", () => {
    const paso = cuerpo(fuenteDelJuego, "private atenderALaVentanilla(): void {");
    expect(paso).toContain("if (enLaSalida) this.recordarLaAltitud();");
    expect(paso).toContain("else this.cruceDeLaAltitud.olvidar();");
  });

  it("el anuncio va detrás de la altura de la torre y espera mientras sea verdad", () => {
    expect(explicaA(ANUNCIO_DE_LA_ALTITUD, "torre.canario.climbTo@zp-altura.nivel cifra.1")).toBe(true);
    expect(explicaA("vuelo.cruce.comprobala", "torre.subir@zp")).toBe(true);
    for (const k of [ANUNCIO_DE_LA_ALTITUD, RECORDATORIO_DE_LA_ALTITUD, "vuelo.cruce.comprobala"])
      expect(valeMientrasSeaVerdad(k), k).toBe(true);
    const subiendo: LoQuePasa = {
      enTierra: false,
      automatico: true,
      gasDelAvion: true,
      fase: "subida",
      consejoPendiente: false,
    };
    expect(yaNoEsVerdad(ANUNCIO_DE_LA_ALTITUD, subiendo)).toBe(false);
    expect(yaNoEsVerdad(ANUNCIO_DE_LA_ALTITUD, { ...subiendo, suceso: "otraAltura" })).toBe(true);
    expect(yaNoEsVerdad(RECORDATORIO_DE_LA_ALTITUD, { ...subiendo, suceso: "bajar" })).toBe(true);
  });

  it("y el primer oficial habla también sin instructora: no es consejo", () => {
    expect(suenaSinInstructora(ANUNCIO_DE_LA_ALTITUD)).toBe(true);
    expect(suenaSinInstructora(RECORDATORIO_DE_LA_ALTITUD)).toBe(true);
  });

  it("con su texto, en voseo y en inglés", () => {
    for (const k of ["primerOficial.altitudPuesta", "primerOficial.otraAltitud", "vuelo.cruce.comprobala"] as const) {
      expect(ES_PY[k], k).toBeTruthy();
      expect(EN[k], k).toBeTruthy();
    }
    expect(ES_PY["primerOficial.altitudPuesta"]).toContain("Tocá");
    expect(ES_PY["vuelo.cruce.comprobala"]).toContain("tocá");
    expect(ES_PY["primerOficial.altitudPuesta"]).toContain("{dicho}");
  });

  it("el relleno de la altitud solo usa piezas de su lista, que son las que llevan receta en la cabina", () => {
    const usadas = new Set<string>();
    for (const t of [TRANSICION_CANARIAS, TRANSICION_PARAGUAY])
      for (const pies of [2000, 3000, 4000, 5000, 6000, 7000, 11000, 16000, 24000, 35000, 41000])
        for (const d of [anuncioDeLaAltitud(pies, t), recordatorioDeLaAltitud(pies, t)])
          for (const p of (d?.relleno.altura ?? "").split(" ").filter(Boolean)) usadas.add(p);
    expect(usadas.size).toBeGreaterThan(0);
    expect([...usadas].filter((p) => !PIEZAS_DE_LA_ALTITUD.includes(p))).toEqual([]);
  });
});

/**
 * **El aviso de sobrevelocidad**, en cada avión que lo lleva, como suena en
 * el suyo, y fuera el «too fast» que no dice ninguno.
 *
 * Se comprueba que suena donde su manual dice y nada más: al pasar de la Vmo
 * o del Mmo en el avión que tiene fuente, de los flaps y el tren solo en la
 * caja que los mira, y en ningún otro sitio —por debajo, en el avión que no
 * lo lleva—. Y que el juego ya no canta «too fast» con la voz de cabina, ni
 * en vuelo ni al tocar rápido. Las fuentes, en cada ficha y en el ADR 0027,
 * enmienda H176.
 */

import { describe, expect, it } from "vitest";
import fuenteDelJuego from "../game.ts?raw";
import { AIRCRAFT, avisosDeABordo, type AircraftConfig } from "./aircraft";
import {
  explicacionDeLaSobrevelocidad,
  porQueSuenaLaSobrevelocidad,
  type LoQueMiraLaSobrevelocidad,
  type LoQueSeDiceAlPasarse,
} from "./aviso-de-sobrevelocidad";
import { vfeEn } from "./limites";
import { CLAXON, curvaDelClaxon, golpesDelClaxon } from "../audio/tonos-de-aviso";
import { ES_PY } from "../i18n/es-PY";
import { EN } from "../i18n/en";

const porId = (id: string): AircraftConfig => {
  const a = AIRCRAFT.find((x) => x.id === id);
  if (!a) throw new Error(`no está ${id}`);
  return a;
};

/**
 * **Lo que lleva cada uno**, según su manual: cómo suena, y si mira los flaps
 * y el tren; `null` el que no lo lleva o no se sabe cómo suena.
 */
const LO_QUE_LLEVA: Readonly<Record<string, { suena: string; flaps: boolean; tren: boolean } | null>> = {
  "jaz-20": null,
  "jaz-25": null,
  "jaz-40": null,
  "jaz-50": null,
  "jaz-60": null,
  "jaz-90": null,
  "jaz-110": null,
  "jaz-120": { suena: "claxon", flaps: false, tren: false },
};

/** Los de turbina, a los que la norma se lo pide: su ficha lo dice, puesto o con su `null`. */
const DE_TURBINA = ["jaz-50", "jaz-60", "jaz-90", "jaz-110", "jaz-120"];

/** Volando limpio a una indicada y un Mach. */
const limpio = (indicadaKt: number, mach = 0.3): LoQueMiraLaSobrevelocidad => ({
  indicadaKt,
  mach,
  flaps: 0,
  tren: 0,
});

describe("el aviso de sobrevelocidad", () => {
  it("cada avión lleva lo de su manual, y los ocho están en la tabla", () => {
    expect(AIRCRAFT.map((a) => a.id).sort()).toEqual(Object.keys(LO_QUE_LLEVA).sort());
    for (const a of AIRCRAFT) {
      const suyo = avisosDeABordo(a).sobrevelocidad;
      const debe = LO_QUE_LLEVA[a.id];
      if (debe === null) expect(suyo, a.id).toBeNull();
      else expect(suyo, a.id).toEqual(debe);
    }
  });

  it("los de turbina lo dicen en su ficha, puesto o no: un null escrito, no olvidado", () => {
    for (const id of DE_TURBINA) {
      const a = porId(id);
      expect(a.avisosDeABordo && "sobrevelocidad" in a.avisosDeABordo, id).toBe(true);
    }
  });

  it("los de pistón no llevan ninguno: ni la avioneta, ni el fumigador, ni el bimotor", () => {
    for (const id of ["jaz-20", "jaz-25", "jaz-40"]) expect(avisosDeABordo(porId(id)).sobrevelocidad, id).toBeNull();
  });

  it("suena al pasar la Vmo y se calla por debajo, en cada avión que lo lleva", () => {
    for (const a of AIRCRAFT) {
      const aviso = avisosDeABordo(a).sobrevelocidad;
      if (!aviso) continue;
      expect(porQueSuenaLaSobrevelocidad(aviso, a, limpio(a.vmoKt + 1)), a.id).toBe("vmo");
      expect(porQueSuenaLaSobrevelocidad(aviso, a, limpio(a.vmoKt - 1)), a.id).toBeNull();
      expect(porQueSuenaLaSobrevelocidad(aviso, a, limpio(a.vmoKt)), a.id).toBeNull();
    }
  });

  it("y al pasar el Mmo, aunque la indicada vaya por debajo de la Vmo", () => {
    for (const a of AIRCRAFT) {
      const aviso = avisosDeABordo(a).sobrevelocidad;
      if (!aviso) continue;
      expect(porQueSuenaLaSobrevelocidad(aviso, a, limpio(a.vmoKt - 60, a.mmo + 0.005)), a.id).toBe("mmo");
      expect(porQueSuenaLaSobrevelocidad(aviso, a, limpio(a.vmoKt - 60, a.mmo - 0.005)), a.id).toBeNull();
    }
  });

  it("de los flaps y el tren, solo la caja que los mira", () => {
    for (const a of AIRCRAFT) {
      const aviso = avisosDeABordo(a).sobrevelocidad;
      if (!aviso) continue;
      const vfe = vfeEn(a.vfePorMuesca, 1);
      const conFlaps = porQueSuenaLaSobrevelocidad(aviso, a, { indicadaKt: vfe + 5, mach: 0.3, flaps: 1, tren: 0 });
      expect(conFlaps, a.id).toBe(aviso.flaps ? "flaps" : null);
      const conTren = porQueSuenaLaSobrevelocidad(aviso, a, {
        indicadaKt: a.vleKt + 5,
        mach: 0.3,
        flaps: 0,
        tren: 1,
      });
      expect(conTren, a.id).toBe(aviso.tren && a.vleKt + 5 <= a.vmoKt ? "tren" : null);
    }
  });

  it("y una caja que mira los flaps y el tren, con una ficha de prueba: suena con lo que se pasa, y no con lo recogido", () => {
    const a = porId("jaz-120");
    const todo = { suena: "claxon" as const, flaps: true, tren: true };
    const vfe = vfeEn(a.vfePorMuesca, 1);
    expect(porQueSuenaLaSobrevelocidad(todo, a, { indicadaKt: vfe + 1, mach: 0.3, flaps: 1, tren: 0 })).toBe("flaps");
    expect(porQueSuenaLaSobrevelocidad(todo, a, { indicadaKt: vfe - 1, mach: 0.3, flaps: 1, tren: 0 })).toBeNull();
    expect(porQueSuenaLaSobrevelocidad(todo, a, { indicadaKt: a.vleKt + 1, mach: 0.3, flaps: 0, tren: 1 })).toBe("tren");
    expect(porQueSuenaLaSobrevelocidad(todo, a, { indicadaKt: a.vleKt + 1, mach: 0.3, flaps: 0, tren: 0 })).toBeNull();
    // Y la Vmo manda sobre lo sacado: es lo que se pasa del avión entero.
    expect(porQueSuenaLaSobrevelocidad(todo, a, { indicadaKt: a.vmoKt + 1, mach: 0.3, flaps: 1, tren: 1 })).toBe("vmo");
  });

  it("en el que no lo lleva no suena nunca, ni al doble de su Vmo", () => {
    for (const a of AIRCRAFT) {
      if (avisosDeABordo(a).sobrevelocidad) continue;
      expect(porQueSuenaLaSobrevelocidad(null, a, limpio(a.vmoKt * 2, a.mmo + 0.2)), a.id).toBeNull();
      expect(
        porQueSuenaLaSobrevelocidad(avisosDeABordo(a).sobrevelocidad, a, { indicadaKt: 999, mach: 2, flaps: 1, tren: 1 }),
        a.id,
      ).toBeNull();
    }
  });

  it("el claxon es el medido: golpes de 35 ms con 25 de silencio, diecisiete por segundo, en los 2,4 kHz", () => {
    expect(CLAXON.pulso).toBe(0.035);
    expect(CLAXON.hueco).toBe(0.025);
    expect(CLAXON.banda).toBe(2400);
    expect(golpesDelClaxon()).toBeCloseTo(16.67, 1);
    // La curva deja abierto el 35/60 del triángulo, en pulsos que suben y bajan.
    const curva = curvaDelClaxon(6001);
    const abiertos = curva.filter((v) => v > 0).length / curva.length;
    expect(abiertos).toBeCloseTo(35 / 60, 2);
    expect(curva[0]).toBe(0);
    expect(curva[curva.length - 1]).toBeCloseTo(1, 6);
  });

  it("lo que dice la instructora detrás existe en los dos idiomas, para cada cosa que se dice al pasarse", () => {
    const claves: LoQueSeDiceAlPasarse[] = [
      "vuelo.sobrevelocidad",
      "vuelo.sobrevelocidadAire",
      "vuelo.planeoRapido",
      "vuelo.flapsPasados",
      "vuelo.trenPasado",
    ];
    for (const c of claves) {
      const explica = explicacionDeLaSobrevelocidad(c);
      expect(explica).toBe(`${c}.suena`);
      expect(ES_PY[explica], explica).toMatch(/^Eso que suena es el avión: /);
      expect(EN[explica], explica).toMatch(/^That sound is the airplane: /);
    }
  });
});

describe("y el «too fast» que no dice ningún avión", () => {
  it("el juego ya no lo canta: ni al pasarse de la Vmo ni al tocar rápido", () => {
    expect(fuenteDelJuego).not.toMatch(/["'`]too fast["'`]/);
  });

  it("al pasarse, el avión con aviso suena por su vía y la instructora explica detrás, solo abajo", () => {
    const i = fuenteDelJuego.indexOf("private atenderALaSobrevelocidad(");
    const j = fuenteDelJuego.indexOf("private oirLaSobrevelocidad(");
    expect(i).toBeGreaterThan(0);
    expect(j).toBeGreaterThan(i);
    const aviso = fuenteDelJuego.slice(i, j);
    expect(aviso).not.toContain("this.cantar(");
    expect(aviso).toContain("laInstructoraLoExplica(this.tier.avisos)");
    expect(aviso).toContain("explicacionDeLaSobrevelocidad(clave)");
    // Y el sonido, en cada paso, con lo que mira la caja.
    expect(fuenteDelJuego).toContain("this.audio.ponerAvisoDeSobrevelocidad(");
  });

  it("la toma rápida la dice la instructora", () => {
    const i = fuenteDelJuego.indexOf('if (veredicto === "rapido") {');
    expect(i).toBeGreaterThan(0);
    expect(fuenteDelJuego.slice(i, i + 300)).toContain('this.instructor.decir(t(dicho), dicho)');
  });
});

/**
 * **La bocina del tren**, en cada avión que lo mete, como suena en el suyo.
 *
 * Todo avión de tren retráctil lleva un aviso que suena si el tren no está
 * abajo y trabado y el avión se pone para aterrizar, y lo lleva porque se
 * olvida. Aquí se comprueba que suena donde su manual dice y nada más: con su
 * disparo en el avión que tiene fuente, y en ningún otro sitio —tren abajo,
 * en el suelo, tren fijo, avión sin fuente—. Las fuentes, en cada ficha y en
 * el ADR 0027, enmienda H170.
 */

import { describe, expect, it } from "vitest";
import { AIRCRAFT, ARAI, avisosDeABordo, PANAMBI, YVAGA } from "./aircraft";
import {
  explicacionDeLaBocina,
  porQueSuenaLaBocina,
  suenaLaBocinaDelTren,
  type BocinaDelTren,
  type LoQueMiraLaBocina,
} from "./tren";
import { BOCINA_DEL_TREN, pitidosPorSegundo } from "../audio/tonos-de-aviso";
import {
  claveDeCabina,
  esDeUnaCaja,
  ESPERAN_SU_TOMA,
  loDiceElAvion,
  VOZ_DEL_TREN,
} from "../audio/cabina";
import manifiesto from "../../data/voces/cabina/manifiesto.json";

/** Bajando a una pista con poco gas y el tren arriba: lo que la dispara en el Seneca. */
const SIN_TREN_Y_SIN_GAS: LoQueMiraLaBocina = {
  donde: 0,
  morro: 0,
  gas: 0.1,
  flaps: 0,
  alto: 150,
  enElAire: true,
};

const porId = (id: string) => {
  const a = AIRCRAFT.find((x) => x.id === id);
  if (!a) throw new Error(`no está ${id}`);
  return a;
};

/** Los cinco aviones de tren retráctil de la flota. */
const RETRACTILES = ["jaz-40", "jaz-60", "jaz-90", "jaz-110", "jaz-120"];

describe("la bocina del tren", () => {
  it("los cinco son los de tren retráctil, y los de tren fijo no la llevan", () => {
    const deAla = AIRCRAFT.filter((a) => !a.helicoptero);
    expect(deAla.filter((a) => a.trenRetractil).map((a) => a.id).sort()).toEqual([...RETRACTILES].sort());
    for (const a of deAla.filter((x) => !x.trenRetractil))
      expect(avisosDeABordo(a).bocinaDelTren, a.id).toBeNull();
  });

  it("cada uno de los cinco la dice en su ficha, puesta o no: un null escrito, no olvidado", () => {
    for (const id of RETRACTILES) {
      const a = porId(id);
      expect(a.avisosDeABordo && "bocinaDelTren" in a.avisosDeABordo, id).toBe(true);
    }
  });

  it("el JAZ 40, la de su manual: por debajo de 14 de sus 40 pulgadas, 90 pitidos por minuto", () => {
    const b = avisosDeABordo(PANAMBI).bocinaDelTren;
    expect(b).not.toBeNull();
    expect(b?.gasPorDebajoDe).toBeCloseTo(0.35, 6);
    expect(b?.pitidosPorMinuto).toBe(90);
    // Su manual no nombra ni flaps ni altura.
    expect(b?.flapsDesde).toBeNull();
    expect(b?.gasPorDebajoDeLaAltura).toBeNull();
    expect(b?.suena).toBe("bocina");
  });

  it("el JAZ 90, la voz del E170: flaps de aterrizar, o por debajo de 700 ft con las palancas por debajo de 45°", () => {
    const b = avisosDeABordo(ARAI).bocinaDelTren;
    expect(b?.suena).toBe("voz");
    expect(b?.pitidosPorMinuto).toBeNull();
    // Los de aterrizar son la última muesca de la palanca.
    expect(b?.flapsDesde).toBe(1);
    // 45° en un recorrido de 22° (ralentí) a 82° (máximo).
    expect(b?.gasPorDebajoDe).toBeCloseTo(23 / 60, 6);
    expect(b?.gasPorDebajoDeLaAltura).toBeCloseTo(213.36, 2);
  });

  it("los que no tienen fuente de cómo suena o qué la dispara no la llevan", () => {
    for (const id of ["jaz-60", "jaz-110"])
      expect(avisosDeABordo(porId(id)).bocinaDelTren, id).toBeNull();
  });

  /*
   * **El JAZ 120, la del 747 del manual de Pan Am**: «A steady horn is sounded
   * when the gear is not down and locked and any thrust lever is retarded to
   * idle with flaps at 1°, 5°, 10°, or 20° or the gear is not down and locked
   * with flaps at 25° or 30°, thrust levers in any position» (NASA, RP-1055,
   * 1980, p. 8).
   */
  const b747 = avisosDeABordo(YVAGA).bocinaDelTren;

  it("el JAZ 120, la seguida del 747: sin pitidos, y una bocina y no una voz", () => {
    expect(b747?.suena).toBe("bocina");
    expect(b747?.pitidosPorMinuto).toBeNull();
    expect(b747?.gasPorDebajoDeLaAltura).toBeNull();
  });

  it("en el 747, al ralentí con flaps de 5 o de 20 suena, y con los flaps arriba no", () => {
    const alRalenti = { ...SIN_TREN_Y_SIN_GAS, gas: 0, alto: 3000 };
    expect(porQueSuenaLaBocina(b747, { ...alRalenti, flaps: 1 / 3 })).toBe("gas");
    expect(porQueSuenaLaBocina(b747, { ...alRalenti, flaps: 2 / 3 })).toBe("gas");
    // Bajando en crucero al ralentí y con los flaps arriba: nada.
    expect(porQueSuenaLaBocina(b747, { ...alRalenti, flaps: 0 })).toBeNull();
    // Y con motor, con los de 5 o 20, tampoco.
    expect(porQueSuenaLaBocina(b747, { ...alRalenti, flaps: 2 / 3, gas: 0.3 })).toBeNull();
  });

  it("y con los de aterrizar, con cualquier gas; con el tren abajo o en el suelo, nunca", () => {
    expect(porQueSuenaLaBocina(b747, { ...SIN_TREN_Y_SIN_GAS, flaps: 1, gas: 0.9, alto: 3000 })).toBe("flaps");
    expect(porQueSuenaLaBocina(b747, { ...SIN_TREN_Y_SIN_GAS, donde: 1, morro: 1, flaps: 1, gas: 0 })).toBeNull();
    expect(porQueSuenaLaBocina(b747, { ...SIN_TREN_Y_SIN_GAS, flaps: 1, alto: 0, enElAire: false })).toBeNull();
  });

  it("y la instructora cuenta lo que la disparó: poco motor, o los flaps de aterrizar", () => {
    if (!b747) throw new Error("sin bocina");
    expect(explicacionDeLaBocina(b747, "gas")).toBe("vuelo.bocinaDelTren");
    expect(explicacionDeLaBocina(b747, "gas", false)).toBe("vuelo.bocinaDelTren.lejos");
    expect(explicacionDeLaBocina(b747, "flaps")).toBe("vuelo.bocinaDelTren.flaps");
  });

  const e170 = avisosDeABordo(ARAI).bocinaDelTren;

  it("en el E170, con los flaps de aterrizar suena con cualquier gas y a cualquier altura", () => {
    expect(porQueSuenaLaBocina(e170, { ...SIN_TREN_Y_SIN_GAS, flaps: 1, gas: 0.9, alto: 3000 })).toBe("flaps");
    // Con la muesca de antes, no.
    expect(porQueSuenaLaBocina(e170, { ...SIN_TREN_Y_SIN_GAS, flaps: 2 / 3, gas: 0.9, alto: 3000 })).toBeNull();
  });

  it("y con poco gas, solo por debajo de 700 ft", () => {
    expect(porQueSuenaLaBocina(e170, { ...SIN_TREN_Y_SIN_GAS, flaps: 2 / 3, gas: 0.3, alto: 150 })).toBe("gas");
    expect(porQueSuenaLaBocina(e170, { ...SIN_TREN_Y_SIN_GAS, flaps: 2 / 3, gas: 0.3, alto: 400 })).toBeNull();
    expect(porQueSuenaLaBocina(e170, { ...SIN_TREN_Y_SIN_GAS, flaps: 2 / 3, gas: 0.4, alto: 150 })).toBeNull();
  });

  it("y en el E170 tampoco suena con el tren abajo ni en el suelo", () => {
    expect(porQueSuenaLaBocina(e170, { ...SIN_TREN_Y_SIN_GAS, donde: 1, morro: 1, flaps: 1 })).toBeNull();
    expect(porQueSuenaLaBocina(e170, { ...SIN_TREN_Y_SIN_GAS, flaps: 1, alto: 0, enElAire: false })).toBeNull();
  });

  it("la instructora dice lo que la disparó en cada avión", () => {
    const seneca = avisosDeABordo(PANAMBI).bocinaDelTren;
    if (!seneca || !e170) throw new Error("sin bocina");
    expect(explicacionDeLaBocina(seneca, "gas")).toBe("vuelo.bocinaDelTren");
    expect(explicacionDeLaBocina(e170, "gas")).toBe("vuelo.bocinaDelTren.cercaDelSuelo");
    expect(explicacionDeLaBocina(e170, "flaps")).toBe("vuelo.bocinaDelTren.flaps");
  });

  it("lejos de la final, la del de pistón no pide el tren sino un poco de motor", () => {
    const seneca = avisosDeABordo(PANAMBI).bocinaDelTren;
    if (!seneca || !e170) throw new Error("sin bocina");
    // Bajando en crucero con poco gas: sacar el tren ahí sería sacarlo a una velocidad que no aguanta.
    expect(explicacionDeLaBocina(seneca, "gas", false)).toBe("vuelo.bocinaDelTren.lejos");
    expect(explicacionDeLaBocina(seneca, "gas", true)).toBe("vuelo.bocinaDelTren");
    // La del E170 ya solo mira el gas cerca del suelo, y los flaps de aterrizar son aterrizar.
    expect(explicacionDeLaBocina(e170, "gas", false)).toBe("vuelo.bocinaDelTren.cercaDelSuelo");
    expect(explicacionDeLaBocina(e170, "flaps", false)).toBe("vuelo.bocinaDelTren.flaps");
  });

  it("la voz del tren es de una caja, la dice solo el E170 y tiene su toma", () => {
    expect(claveDeCabina("landing gear")).toBe(VOZ_DEL_TREN);
    expect(esDeUnaCaja(VOZ_DEL_TREN)).toBe(true);
    expect(ESPERAN_SU_TOMA.has(VOZ_DEL_TREN)).toBe(false);
    expect(Object.keys((manifiesto as { recetas: Record<string, unknown> }).recetas)).toContain(VOZ_DEL_TREN);
    for (const a of AIRCRAFT) expect(loDiceElAvion(VOZ_DEL_TREN, a), a.id).toBe(a.id === "jaz-90");
  });

  it("suena en cada avión que la lleva con lo que la dispara su manual", () => {
    const conBocina = AIRCRAFT.filter((a) => avisosDeABordo(a).bocinaDelTren !== null);
    expect(conBocina.length).toBeGreaterThan(0);
    for (const a of conBocina) {
      const b = avisosDeABordo(a).bocinaDelTren;
      // Y con los flaps fuera de arriba en el que solo mira el gas con ellos, el 747.
      const flaps = b?.gasSoloConFlaps ? 1 / 3 : 0;
      expect(
        suenaLaBocinaDelTren(b, { ...SIN_TREN_Y_SIN_GAS, gas: (b?.gasPorDebajoDe ?? 0) - 0.01, flaps }),
        a.id,
      ).toBe(true);
    }
  });

  it("y en los demás no suena nunca, ni con el tren arriba y el gas al mínimo", () => {
    for (const a of AIRCRAFT.filter((x) => avisosDeABordo(x).bocinaDelTren === null))
      expect(suenaLaBocinaDelTren(avisosDeABordo(a).bocinaDelTren, { ...SIN_TREN_Y_SIN_GAS, gas: 0 }), a.id).toBe(
        false,
      );
  });

  const seneca = avisosDeABordo(PANAMBI).bocinaDelTren;

  it("con el tren abajo y trabado no suena, con el gas que sea", () => {
    for (const gas of [0, 0.1, 0.34, 1])
      expect(suenaLaBocinaDelTren(seneca, { ...SIN_TREN_Y_SIN_GAS, donde: 1, morro: 1, gas })).toBe(false);
  });

  it("en el suelo no suena: con el tren abajo nunca, y la palanca no sube con el peso encima", () => {
    expect(suenaLaBocinaDelTren(seneca, { ...SIN_TREN_Y_SIN_GAS, donde: 1, morro: 1, alto: 0, enElAire: false })).toBe(
      false,
    );
    expect(suenaLaBocinaDelTren(seneca, { ...SIN_TREN_Y_SIN_GAS, alto: 0, enElAire: false })).toBe(false);
  });

  it("al meter el tren en la subida no suena: el gas va arriba, y su manual solo mira el gas", () => {
    // Saliendo con el tren a medio camino y la potencia de subir.
    expect(suenaLaBocinaDelTren(seneca, { ...SIN_TREN_Y_SIN_GAS, donde: 0.5, morro: 0.5, gas: 0.85 })).toBe(false);
    expect(suenaLaBocinaDelTren(seneca, { ...SIN_TREN_Y_SIN_GAS, donde: 0, morro: 0, gas: 0.6 })).toBe(false);
  });

  it("suena hasta que el tren traba o se mete gas, que es como se calla en su manual", () => {
    // Saliendo, sin trabar: suena.
    expect(suenaLaBocinaDelTren(seneca, { ...SIN_TREN_Y_SIN_GAS, donde: 0.9, morro: 0.9 })).toBe(true);
    // Y con gas, se calla.
    expect(suenaLaBocinaDelTren(seneca, { ...SIN_TREN_Y_SIN_GAS, gas: 0.36 })).toBe(false);
  });

  it("con la rueda de morro en su pozo, suena aunque las principales estén abajo", () => {
    expect(suenaLaBocinaDelTren(seneca, { ...SIN_TREN_Y_SIN_GAS, donde: 1, morro: 0 })).toBe(true);
  });

  it("sin bocina en la ficha no suena nada", () => {
    expect(suenaLaBocinaDelTren(null, { ...SIN_TREN_Y_SIN_GAS, gas: 0 })).toBe(false);
  });

  it("la de un reactor, cuando tenga ficha: los flaps de aterrizaje siempre, y el gas solo por debajo de su altura", () => {
    const deReactor: BocinaDelTren = {
      gasPorDebajoDe: 0.2,
      gasPorDebajoDeLaAltura: 700 * 0.3048,
      gasSoloConFlaps: false,
      flapsDesde: 0.8,
      suena: "bocina",
      pitidosPorMinuto: 60,
    };
    // Con los flaps de aterrizaje y el gas puesto, a cualquier altura.
    expect(suenaLaBocinaDelTren(deReactor, { ...SIN_TREN_Y_SIN_GAS, flaps: 1, gas: 0.7, alto: 1500 })).toBe(true);
    // Con poco gas pero alto, no.
    expect(suenaLaBocinaDelTren(deReactor, { ...SIN_TREN_Y_SIN_GAS, gas: 0.1, alto: 400 })).toBe(false);
    // Y con poco gas por debajo de su altura, sí.
    expect(suenaLaBocinaDelTren(deReactor, { ...SIN_TREN_Y_SIN_GAS, gas: 0.1, alto: 150 })).toBe(true);
  });

  it("pita a su ritmo y no suena como la de pérdida", () => {
    expect(pitidosPorSegundo(90)).toBeCloseTo(1.5, 6);
    // La de pérdida es una cuadrada de 800 Hz (`audio.ts`): ésta, otra nota.
    expect(BOCINA_DEL_TREN.nota).not.toBe(800);
  });
});

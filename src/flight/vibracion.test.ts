/**
 * El mando que tiembla. Ver `flight/vibracion.ts` y `temblorDe` en
 * `flight/escalera.ts`.
 */

import { describe, expect, it } from "vitest";
import { PELDANOS, temblorDe } from "./escalera";
import { TOMA_DURA, Vibracion, pedirSacudida, vibradorDe } from "./vibracion";

/** Un mando con motores, que apunta lo que se le pide. */
function conMotores(effects?: readonly string[]) {
  const pedidas: { duration: number; strongMagnitude: number; weakMagnitude: number }[] = [];
  return {
    pedidas,
    pad: {
      id: "Xbox Wireless Controller",
      vibrationActuator: {
        ...(effects ? { effects } : { type: "dual-rumble" }),
        playEffect: (_tipo: string, p: (typeof pedidas)[number]) => {
          pedidas.push(p);
          return Promise.resolve("complete");
        },
      },
    },
  };
}

const SACUDIDA = { fuerte: 0.5, debil: 0.5, ms: 100 };

describe("a quién se le pide", () => {
  it("al mando que vibra, sí", () => {
    const m = conMotores();
    expect(pedirSacudida([m.pad], SACUDIDA, true)).toBe(1);
    expect(m.pedidas).toHaveLength(1);
    // Y a uno de Chrome nuevo, que dice la lista de lo que sabe hacer.
    const nuevo = conMotores(["dual-rumble", "trigger-rumble"]);
    expect(pedirSacudida([nuevo.pad], SACUDIDA, true)).toBe(1);
  });

  it("a uno sin motores, no: Chrome le pone el actuador a null, y Firefox ni lo tiene", () => {
    expect(pedirSacudida([{ id: "Pedales", vibrationActuator: null }], SACUDIDA, true)).toBe(0);
    expect(pedirSacudida([{ id: "Firefox 98", hapticActuators: [] }], SACUDIDA, true)).toBe(0);
    expect(vibradorDe(conMotores(["trigger-rumble"]).pad)).toBeNull();
    expect(vibradorDe(null)).toBeNull();
  });

  it("con el ajuste apagado, a ninguno", () => {
    const m = conMotores();
    expect(pedirSacudida([m.pad], SACUDIDA, false)).toBe(0);
    expect(m.pedidas).toHaveLength(0);
  });

  it("y uno que se desconecta a mitad, y rechaza, no rompe nada", async () => {
    const pad = {
      vibrationActuator: { type: "dual-rumble", playEffect: () => Promise.reject(new Error("ido")) },
    };
    expect(pedirSacudida([pad], SACUDIDA, true)).toBe(1);
    await new Promise((r) => setTimeout(r, 0));
  });
});

describe("el bataneo de la pérdida, mientras dura", () => {
  it("abajo, golpecitos sueltos; arriba, seguido", () => {
    for (const [peldano, seguido] of [
      ["dibujo", false],
      ["cabina", true],
    ] as const) {
      const v = new Vibracion();
      const golpes: number[] = [];
      for (let t = 0; t <= 2000; t += 16) {
        const s = v.paso(t, { enPerdida: true, toque: null, peldano });
        if (s) golpes.push(t);
      }
      const tt = temblorDe(peldano);
      // Lo que se cubre de los dos segundos con las sacudidas pedidas.
      const cubierto = (golpes.length * tt.golpe) / 2000;
      if (seguido) expect(cubierto).toBeGreaterThanOrEqual(1);
      else expect(cubierto).toBeLessThan(0.5);
    }
  });

  it("y se acaba al salir de la pérdida; al volver a entrar, golpea enseguida", () => {
    const v = new Vibracion();
    expect(v.paso(0, { enPerdida: true, toque: null, peldano: "cifra" })).not.toBeNull();
    expect(v.paso(100, { enPerdida: false, toque: null, peldano: "cifra" })).toBeNull();
    expect(v.paso(5000, { enPerdida: false, toque: null, peldano: "cifra" })).toBeNull();
    expect(v.paso(5016, { enPerdida: true, toque: null, peldano: "cifra" })).not.toBeNull();
  });

  it("suave abajo, entero arriba: cada peldaño tiembla igual o más que el de debajo", () => {
    const topes = PELDANOS.map((p) => temblorDe(p).tope);
    for (let i = 1; i < topes.length; i++) expect(topes[i]).toBeGreaterThanOrEqual(topes[i - 1]!);
    expect(topes[topes.length - 1]).toBe(1);
    for (const p of PELDANOS) expect(temblorDe(p).tope).toBeLessThanOrEqual(1);
  });
});

describe("el toque de las ruedas, con su fuerza", () => {
  const toque = (caida: number, peldano: "dibujo" | "cabina" = "cabina") =>
    new Vibracion().paso(0, { enPerdida: false, toque: caida, peldano })!;

  it("una toma dura tiembla más y más rato que una suave", () => {
    expect(toque(TOMA_DURA).fuerte).toBeCloseTo(1, 6);
    expect(toque(0.5).fuerte).toBeLessThan(0.3);
    expect(toque(TOMA_DURA).ms).toBeGreaterThan(toque(0.5).ms);
  });

  it("pero hasta la más suave se nota, y nada pasa de uno", () => {
    expect(toque(0).fuerte).toBeGreaterThan(0);
    expect(toque(20).fuerte).toBeLessThanOrEqual(1);
  });

  it("y abajo, la misma toma, más suave y más corta", () => {
    expect(toque(TOMA_DURA, "dibujo").fuerte).toBeLessThan(toque(TOMA_DURA, "cabina").fuerte);
    expect(toque(TOMA_DURA, "dibujo").ms).toBeLessThan(toque(TOMA_DURA, "cabina").ms);
  });
});

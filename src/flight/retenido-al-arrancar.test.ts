import { describe, expect, it } from "vitest";
import { MARGEN_PARA_CAMBIAR, RetenidoAlArrancar, type LoQueVeAlArrancar } from "./retenido-al-arrancar";

const QUIETO_DETRAS: LoQueVeAlArrancar = {
  fase: "arrancando",
  conElTractor: false,
  detras: true,
  sugerida: 0,
  porElSuelo: 0,
};
const CON_CAMINO: LoQueVeAlArrancar = { ...QUIETO_DETRAS, detras: false, sugerida: 3 };

/** Pasos de una décima durante `s` segundos; lo que devolvió cada uno, sin los nulos. */
function durante(r: RetenidoAlArrancar, s: number, v: LoQueVeAlArrancar): string[] {
  const dijo: string[] = [];
  for (let t = 0; t < s - 1e-9; t += 0.1) {
    const c = r.paso(0.1, v);
    if (c) dijo.push(c);
  }
  return dijo;
}

describe("arrancado y parado detrás del de delante", () => {
  it("al entrar en la fase ya parado detrás, la tarjeta es la de rodar desde el principio", () => {
    const r = new RetenidoAlArrancar();
    expect(r.paso(0.1, QUIETO_DETRAS)).toBeNull();
    expect(r.retenido).toBe(true);
  });

  it("al entrar con camino, la de arrancar", () => {
    const r = new RetenidoAlArrancar();
    r.paso(0.1, CON_CAMINO);
    expect(r.retenido).toBe(false);
  });

  it("se abre el camino: vuelve la de arrancar, pasado el margen y una vez", () => {
    const r = new RetenidoAlArrancar();
    r.paso(0.1, QUIETO_DETRAS);
    expect(durante(r, MARGEN_PARA_CAMBIAR - 0.3, CON_CAMINO)).toEqual([]);
    expect(r.retenido).toBe(true);
    expect(durante(r, 5, CON_CAMINO)).toEqual(["suelto"]);
    expect(r.retenido).toBe(false);
  });

  it("y si el de delante avanza a tirones, no parpadea", () => {
    const r = new RetenidoAlArrancar();
    r.paso(0.1, QUIETO_DETRAS);
    const dijo: string[] = [];
    for (let i = 0; i < 20; i++) {
      dijo.push(...durante(r, 1, CON_CAMINO), ...durante(r, 1, QUIETO_DETRAS));
    }
    expect(dijo).toEqual([]);
    expect(r.retenido).toBe(true);
  });

  it("parado de nuevo detrás de otro, otra vez la de rodar", () => {
    const r = new RetenidoAlArrancar();
    r.paso(0.1, CON_CAMINO);
    expect(durante(r, 3, QUIETO_DETRAS)).toEqual(["parado"]);
  });

  it("parado sin nadie delante no es estar retenido: es no haber soltado el freno", () => {
    const r = new RetenidoAlArrancar();
    r.paso(0.1, { ...QUIETO_DETRAS, detras: false });
    expect(r.retenido).toBe(false);
  });

  it("ni rodando ya, aunque el plan pida parar", () => {
    const r = new RetenidoAlArrancar();
    r.paso(0.1, { ...QUIETO_DETRAS, porElSuelo: 2 });
    expect(r.retenido).toBe(false);
  });

  it("con el tractor llevando la salida, ni se mira; y fuera de la fase se olvida", () => {
    const r = new RetenidoAlArrancar();
    r.paso(0.1, { ...QUIETO_DETRAS, conElTractor: true });
    expect(r.retenido).toBe(false);
    r.paso(0.1, QUIETO_DETRAS);
    expect(r.retenido).toBe(true);
    r.paso(0.1, { ...QUIETO_DETRAS, fase: "rodando" });
    expect(r.retenido).toBe(false);
  });
});

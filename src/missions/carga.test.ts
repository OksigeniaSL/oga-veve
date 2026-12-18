/**
 * La carga frágil: que su estado salga de lo que le pasa al vuelo —la toma y
 * los tirones— y de nada más. Ver `carga.ts`.
 */
import { describe, expect, it } from "vitest";
import { CargaFragil, TIRON, TOMA_DURA, TOMA_FIRME, TOMA_SUAVE } from "./carga";

type Paso = { onGround: boolean; touchdownSinkRate: number; loadFactor: number; crashed: boolean };
const enElAire = (g = 1): Paso => ({ onGround: false, touchdownSinkRate: 0, loadFactor: g, crashed: false });
const enTierra = (caida: number): Paso => ({ onGround: true, touchdownSinkRate: caida, loadFactor: 1, crashed: false });

/** Un vuelo entero: despega, vuela con estos g y toca con esta caída. */
function volar(caida: number, gs: readonly number[] = [1, 1, 1]): CargaFragil {
  const carga = new CargaFragil("radio");
  carga.paso(enTierra(0));
  for (const g of gs) carga.paso(enElAire(g));
  carga.paso(enTierra(caida));
  carga.paso(enTierra(caida));
  return carga;
}

describe("la carga frágil", () => {
  it("sale entera, y en tierra antes de volar no le pasa nada", () => {
    const carga = new CargaFragil("radio");
    expect(carga.paso(enTierra(5))).toBeNull();
    expect(carga.estado).toBe("entera");
  });

  it("una toma suave la deja entera y la celebra", () => {
    const carga = volar(0.6);
    expect(carga.estado).toBe("entera");
    expect(carga.celebra).toBe(true);
  });

  it("una toma normal la deja entera, sin celebrar", () => {
    const carga = volar((TOMA_SUAVE + TOMA_FIRME) / 2);
    expect(carga.estado).toBe("entera");
    expect(carga.celebra).toBe(false);
  });

  it("una toma firme la golpea, y una dura la rompe", () => {
    expect(volar(2.6).estado).toBe("golpeada");
    expect(volar(TOMA_DURA + 0.5).estado).toBe("rota");
  });

  it("la toma se cuenta una vez, no en cada fotograma posado", () => {
    const carga = new CargaFragil("radio");
    carga.paso(enElAire());
    expect(carga.paso(enTierra(2.6))).toBe("golpe");
    expect(carga.paso(enTierra(2.6))).toBeNull();
    expect(carga.estado).toBe("golpeada");
  });

  it("un vuelo tranquilo no la toca, ni un viraje de cuarenta y cinco grados", () => {
    const viraje = 1 / Math.cos((45 * Math.PI) / 180);
    const carga = volar(1.5, [1, 1.05, 0.95, viraje, viraje, 1]);
    expect(carga.estado).toBe("entera");
  });

  it("un vuelo movido la golpea, y tres tirones la rompen", () => {
    const uno = volar(1.5, [1, 1 + TIRON + 0.1, 1]);
    expect(uno.estado).toBe("golpeada");
    const tres = volar(1.5, [1, 1.7, 1, 0.3, 1, 1.8, 1]);
    expect(tres.estado).toBe("rota");
  });

  it("un tirón que dura varios fotogramas es un tirón, no uno por fotograma", () => {
    const carga = volar(1.5, [1, 1.7, 1.75, 1.8, 1.7, 1.6, 1]);
    expect(carga.estado).toBe("golpeada");
  });

  it("vuelve a contar cuando el avión se asienta, no cuando pasa un rato", () => {
    const carga = new CargaFragil("radio");
    carga.paso(enElAire());
    expect(carga.paso(enElAire(1.7))).toBe("golpe");
    // Sigue sacudido, sin asentarse: no cuenta otro.
    expect(carga.paso(enElAire(1.4))).toBeNull();
    expect(carga.paso(enElAire(1.7))).toBeNull();
    carga.paso(enElAire(1.05));
    expect(carga.paso(enElAire(1.7))).toBe("golpe");
  });

  it("después de un golpe, una toma suave se celebra igual pero no la arregla", () => {
    const carga = volar(0.5, [1, 1.7, 1]);
    expect(carga.estado).toBe("golpeada");
    expect(carga.celebra).toBe(true);
  });

  it("y «llegó como nueva» solo se cuenta si llega como nueva", () => {
    const entera = new CargaFragil("radio");
    entera.paso(enTierra(0));
    entera.paso(enElAire());
    expect(entera.paso(enTierra(0.5))).toBe("suave");
    const golpeada = new CargaFragil("radio");
    golpeada.paso(enTierra(0));
    golpeada.paso(enElAire(1.7));
    golpeada.paso(enElAire(1));
    expect(golpeada.paso(enTierra(0.5))).toBeNull();
    expect(golpeada.celebra).toBe(true);
  });

  it("rota se queda rota, y reiniciar la deja como salió", () => {
    const carga = volar(4);
    expect(carga.paso(enElAire(1.8))).toBeNull();
    expect(carga.estado).toBe("rota");
    expect(carga.celebra).toBe(false);
    carga.reiniciar();
    expect(carga.estado).toBe("entera");
  });
});

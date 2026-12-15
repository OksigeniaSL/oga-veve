/**
 * La parte de la pantalla de teclas que asigna los ejes del mando, sin
 * navegador: lo que pinta y lo que hace con un toque y unos mandos de mentira.
 * Lo que se ve, con el dedo y en cada pantalla, lo mira `npm run carteles`
 * (`OGA_SOLO=ejes`). Ver `ui/ejes-del-mando.ts`.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { EjesDelMando, nombreCorto } from "./ejes-del-mando";
import { leerAsignaciones } from "../flight/asignacion-de-ejes";
import type { MandoConectado } from "../flight/mandos-fisicos";
import { olvidar } from "../datos/guardado";

const memoria = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => memoria.get(k) ?? null,
  setItem: (k: string, v: string) => void memoria.set(k, String(v)),
  removeItem: (k: string) => void memoria.delete(k),
  clear: () => memoria.clear(),
  key: (i: number) => [...memoria.keys()][i] ?? null,
  get length() {
    return memoria.size;
  },
} satisfies Storage);

beforeEach(() => {
  memoria.clear();
  olvidar();
});

const PALANCA = "Logitech Extreme 3D (Vendor: 046d Product: c215)";
const PEDALES = "06a3-0763-Saitek Pro Flight Rudder Pedals";

const suelto = { pressed: false, value: 0 };
const mando = (index: number, id: string, ejes: number[]): MandoConectado => ({
  index,
  id,
  mapping: "",
  axes: ejes,
  buttons: Array.from({ length: 12 }, () => suelto),
});

/** Una caja sin nada dentro: lo que se pinta se mira en el HTML. */
const caja = { querySelector: () => null } as unknown as HTMLElement;
const boton = (datos: Record<string, string>): HTMLElement =>
  ({ dataset: datos }) as unknown as HTMLElement;

describe("los ejes del mando en la pantalla de teclas", () => {
  it("sin un mando puesto no sale nada: no se enseña lo que no manda sobre nada", () => {
    const ejes = new EjesDelMando(caja, () => {}, () => []);
    expect(ejes.hayMando()).toBe(false);
    expect(ejes.html(false, "helice")).toBe("");
  });

  it("con uno, las cuatro fichas, cada una un botón con su dibujo", () => {
    const ejes = new EjesDelMando(caja, () => {}, () => [mando(0, PALANCA, [0, 0, 0, 1])]);
    const html = ejes.html(false, "helice");
    for (const que of ["alabeo", "cabeceo", "timon", "gas"]) {
      expect(html).toContain(`data-ejes-asignar="${que}"`);
      expect(html).toContain(`ejes__ficha--${que}`);
    }
    // Sin nada asignado, ni flechas de dar la vuelta ni «como venía».
    expect(html).not.toContain("data-ejes-invertir");
    expect(html).not.toContain("data-ejes-fabrica");
  });

  it("en el peldaño sin letras, lo escrito queda solo para el lector de pantalla", () => {
    const ejes = new EjesDelMando(caja, () => {}, () => [mando(0, PALANCA, [0, 0, 0, 1])]);
    const html = ejes.html(true, "helice");
    expect(html).toContain("ejes__titulo--oculto");
    expect(html).not.toContain("teclas__pista");
    expect(html).not.toContain("ejes__aparato-nombre");
    expect(html.match(/ejes__de ejes__de--oculto/g)).toHaveLength(4);
    expect(html).not.toContain("ejes__nombre");
    // Con letras, cada ficha dice qué mando es.
    expect(ejes.html(false, "helice").match(/class="ejes__nombre"/g)).toHaveLength(4);
  });

  it("tocar el gas escucha, y se queda el eje que más se movió, de cualquier aparato", () => {
    const pads = [mando(0, PALANCA, [0, 0, 0, 1]), mando(1, PEDALES, [-1, -1, 0])];
    const repintar = vi.fn();
    const ejes = new EjesDelMando(caja, repintar, () => pads);
    ejes.html(false, "helice");
    expect(ejes.tocar(boton({ ejesAsignar: "gas" }))).toBe(true);
    expect(ejes.escuchando).toBe(true);
    expect(ejes.html(false, "helice")).toMatch(/ejes__ficha--gas ejes__ficha--escuchando/);
    // La palanca de gases a fondo y la otra palanca temblando.
    const t0 = performance.now() / 1000;
    for (let i = 1; i <= 50; i++) {
      pads[0] = mando(0, PALANCA, [0.07 * Math.sin(i), 0.05, 0, Math.max(-1, 1 - i / 6)]);
      ejes.mirar(t0 + i / 60);
    }
    expect(ejes.escuchando).toBe(false);
    expect(leerAsignaciones()[PALANCA]).toEqual({ gas: { eje: 3, invertido: false } });
    // Y ya lleva sus flechas, de qué eje sale y el «como venía» de su aparato.
    const html = ejes.html(false, "helice");
    expect(html).toContain('data-ejes-invertir="gas"');
    expect(html).toContain("Eje 4 de Logitech Extreme 3D");
    expect(html).toContain('data-ejes-fabrica="0"');
    expect(html).not.toContain('data-ejes-fabrica="1"');
  });

  it("las flechas le dan la vuelta, y «como venía» lo deja sin asignar", () => {
    const pads = [mando(0, PALANCA, [0, 0, 0, 1])];
    const ejes = new EjesDelMando(caja, () => {}, () => pads);
    ejes.html(false, "helice");
    ejes.tocar(boton({ ejesAsignar: "alabeo" }));
    const t0 = performance.now() / 1000;
    for (let i = 1; i <= 50; i++) {
      pads[0] = mando(0, PALANCA, [Math.min(1, i / 8), 0, 0, 1]);
      ejes.mirar(t0 + i / 60);
    }
    expect(leerAsignaciones()[PALANCA]?.alabeo?.eje).toBe(0);
    ejes.tocar(boton({ ejesInvertir: "alabeo", ejesDe: "0" }));
    expect(leerAsignaciones()[PALANCA]?.alabeo?.invertido).toBe(true);
    expect(ejes.html(false, "helice")).toContain('aria-pressed="true"');
    ejes.tocar(boton({ ejesFabrica: "0" }));
    expect(leerAsignaciones()[PALANCA]).toBeUndefined();
  });

  it("tocar otra vez, o el plazo sin gesto, lo deja estar sin asignar nada", () => {
    const pads = [mando(0, PALANCA, [0, 0, 0, 1])];
    const ejes = new EjesDelMando(caja, () => {}, () => pads);
    ejes.html(false, "helice");
    ejes.tocar(boton({ ejesAsignar: "timon" }));
    ejes.tocar(boton({ ejesAsignar: "timon" }));
    expect(ejes.escuchando).toBe(false);
    ejes.tocar(boton({ ejesAsignar: "timon" }));
    ejes.mirar(performance.now() / 1000 + 60);
    expect(ejes.escuchando).toBe(false);
    expect(leerAsignaciones()).toEqual({});
  });

  it("si se enchufa o se quita un mando con la pantalla abierta, se vuelve a pintar", () => {
    let pads: MandoConectado[] = [];
    const repintar = vi.fn();
    const ejes = new EjesDelMando(caja, repintar, () => pads);
    ejes.html(false, "helice");
    ejes.mirar(1);
    expect(repintar).not.toHaveBeenCalled();
    pads = [mando(0, PALANCA, [0, 0, 0, 1])];
    ejes.mirar(2);
    expect(repintar).toHaveBeenCalledTimes(1);
  });

  it("el nombre del aparato, sin su número USB", () => {
    expect(nombreCorto(PALANCA)).toBe("Logitech Extreme 3D");
    expect(nombreCorto(PEDALES)).toBe("Saitek Pro Flight Rudder Pedals");
    expect(nombreCorto("Xbox 360 Controller (XInput STANDARD GAMEPAD)")).toBe(
      "Xbox 360 Controller (XInput STANDARD GAMEPAD)",
    );
    expect(nombreCorto("Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)")).toBe(
      "Wireless Controller",
    );
  });
});

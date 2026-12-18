/**
 * La parte de la pantalla de teclas que asigna los ejes del mando, sin
 * navegador: lo que pinta y lo que hace con un toque y unos mandos de mentira.
 * Lo que se ve, con el dedo y en cada pantalla, lo mira `npm run carteles`
 * (`OGA_SOLO=ejes`). Ver `ui/ejes-del-mando.ts`.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { EjesDelMando, nombreCorto } from "./ejes-del-mando";
import { BOTONES_DE_VUELO, asignar, guardarAsignaciones, leerAsignaciones } from "../flight/asignacion-de-ejes";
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
const mando = (
  index: number,
  id: string,
  ejes: number[],
  botones: Record<number, number> = {},
  mapping = "",
): MandoConectado => ({
  index,
  id,
  mapping,
  axes: ejes,
  buttons: Array.from({ length: 12 }, (_, i) => {
    const v = botones[i];
    return v === undefined ? suelto : { pressed: v > 0.12, value: v };
  }),
});

const CONSOLA = "Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)";

/** Un elemento que se deja poner atributos y clases, para el punto y las fichas. */
function elemento() {
  const atributos = new Map<string, string>();
  const clases = new Set<string>();
  return {
    atributos,
    clases,
    style: { setProperty: () => {} },
    setAttribute: (k: string, v: string) => void atributos.set(k, v),
    classList: { toggle: (c: string, si: boolean) => void (si ? clases.add(c) : clases.delete(c)) },
    querySelector: () => null as unknown,
  };
}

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

  it("con uno, las cinco fichas, cada una un botón con su dibujo", () => {
    const ejes = new EjesDelMando(caja, () => {}, () => [mando(0, PALANCA, [0, 0, 0, 1])]);
    const html = ejes.html(false, "helice");
    for (const que of ["alabeo", "cabeceo", "timon", "gas", "freno"]) {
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
    // Cinco ejes y siete botones.
    expect(html.match(/ejes__de ejes__de--oculto/g)).toHaveLength(12);
    expect(html).not.toContain("ejes__nombre");
    expect(html).not.toContain("teclas__pista");
    // Con letras, cada ficha dice qué mando es.
    expect(ejes.html(false, "helice").match(/class="ejes__nombre"/g)).toHaveLength(12);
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

  it("asignado, un eje con centro lleva el dibujo de su respuesta; el gas y el freno no", () => {
    guardarAsignaciones(asignar(asignar({}, PALANCA, "alabeo", 0), PALANCA, "gas", 3));
    const ejes = new EjesDelMando(caja, () => {}, () => [mando(0, PALANCA, [0, 0, 0, 1])]);
    const html = ejes.html(true, "helice");
    expect(html).toContain('data-ejes-curva="alabeo"');
    expect(html).not.toContain('data-ejes-curva="gas"');
    expect(html).not.toContain('data-ejes-curva="cabeceo"');
    // Con la zona del joystick, 0,04: una franja de 1,6 de ancho en el dibujo.
    expect(html).toMatch(/ejes__franja" x="23\.20"[^>]*width="1\.60"/);
    // Sin letras, ni una a la vista: el nombre y la zona van en la etiqueta.
    expect(html).toContain("menos zona muerta (ahora 4 %)");
  });

  it("tocar el dibujo la pasa a suave y vuelve; los botones de al lado mueven la zona", () => {
    guardarAsignaciones(asignar({}, PALANCA, "timon", 2));
    const ejes = new EjesDelMando(caja, () => {}, () => [mando(0, PALANCA, [0, 0, 0, 1])]);
    ejes.html(false, "helice");
    const raya = (h: string) => h.match(/ejes__curva-raya" d="([^"]+)"/)![1];
    const recta = raya(ejes.html(false, "helice"));
    ejes.tocar(boton({ ejesCurva: "timon", ejesDe: "0" }));
    expect(leerAsignaciones()[PALANCA]?.timon?.curva).toBe("suave");
    const html = ejes.html(false, "helice");
    expect(html).toContain('data-ejes-curva="timon" data-ejes-de="0"\n                aria-pressed="true"');
    expect(raya(html)).not.toBe(recta);
    ejes.tocar(boton({ ejesCurva: "timon", ejesDe: "0" }));
    expect(leerAsignaciones()[PALANCA]?.timon).toEqual({ eje: 2, invertido: false });
    // Más zona: de la de fábrica a la siguiente; y de vuelta, sin nada guardado.
    ejes.tocar(boton({ ejesZona: "mas", ejesEje: "timon", ejesDe: "0" }));
    expect(leerAsignaciones()[PALANCA]?.timon?.zona).toBe(0.08);
    ejes.tocar(boton({ ejesZona: "menos", ejesEje: "timon", ejesDe: "0" }));
    expect(leerAsignaciones()[PALANCA]?.timon).toEqual({ eje: 2, invertido: false });
    // Hasta el cero, y ahí el botón de menos se apaga.
    for (let i = 0; i < 5; i++) ejes.tocar(boton({ ejesZona: "menos", ejesEje: "timon", ejesDe: "0" }));
    expect(leerAsignaciones()[PALANCA]?.timon?.zona).toBe(0);
    expect(ejes.html(false, "helice")).toMatch(/data-ejes-zona="menos"[^>]*disabled/);
  });

  it("el punto del dibujo sigue a la palanca, y la franja lo deja en el centro", () => {
    guardarAsignaciones(asignar({}, PALANCA, "alabeo", 0));
    const pads = [mando(0, PALANCA, [0.5, 0, 0, 1])];
    const punto = elemento();
    const ficha = { ...elemento(), querySelector: (q: string) => (q === ".ejes__ahora" ? punto : null) };
    const raiz = {
      querySelector: (q: string) => (q === '[data-ejes-ficha="alabeo"]' ? ficha : null),
    } as unknown as HTMLElement;
    const ejes = new EjesDelMando(raiz, () => {}, () => pads);
    ejes.html(false, "helice");
    ejes.trasPintar();
    ejes.mirar(1);
    // Media palanca a la derecha: medio lado del dibujo a la derecha, y casi medio arriba.
    expect(Number(punto.atributos.get("cx"))).toBeCloseTo(34, 1);
    expect(Number(punto.atributos.get("cy"))).toBeLessThan(15);
    pads[0] = mando(0, PALANCA, [0.03, 0, 0, 1]);
    ejes.mirar(2);
    // Dentro de la franja: se mueve de lado, pero no sube.
    expect(Number(punto.atributos.get("cy"))).toBe(24);
    expect(Number(punto.atributos.get("cx"))).toBeGreaterThan(24);
  });

  it("los botones: tocar escucha, se queda el que se aprieta y lo guarda por aparato", () => {
    const pads = [mando(0, PALANCA, [0, 0, 0, 1]), mando(1, PEDALES, [-1, -1, 0])];
    const ejes = new EjesDelMando(caja, () => {}, () => pads);
    const html = ejes.html(false, "helice");
    for (const que of BOTONES_DE_VUELO) expect(html).toContain(`data-ejes-boton="${que}"`);
    ejes.tocar(boton({ ejesBoton: "camara" }));
    expect(ejes.escuchando).toBe(true);
    expect(ejes.html(false, "helice")).toContain("Apretalo ahora…");
    const t0 = performance.now() / 1000;
    ejes.mirar(t0);
    pads[1] = mando(1, PEDALES, [-1, -1, 0], { 4: 1 });
    ejes.mirar(t0 + 0.1);
    expect(ejes.escuchando).toBe(false);
    expect(leerAsignaciones()[PEDALES]).toEqual({ botones: { camara: 4 } });
    expect(ejes.html(false, "helice")).toContain("Botón 5 de Saitek Pro Flight Rudder Pedals");
  });

  it("y la ficha de un botón se enciende mientras se aprieta lo que la hace", () => {
    const pads = [mando(0, CONSOLA, [0, 0, 0, 0], {}, "standard")];
    const fichas = new Map<string, ReturnType<typeof elemento>>();
    const raiz = {
      querySelector: (q: string) => {
        const m = q.match(/data-ejes-boton-ficha="(\w+)"/);
        if (!m) return null;
        if (!fichas.has(m[1]!)) fichas.set(m[1]!, elemento());
        return fichas.get(m[1]!);
      },
    } as unknown as HTMLElement;
    const ejes = new EjesDelMando(raiz, () => {}, () => pads);
    ejes.html(true, "helice");
    ejes.trasPintar();
    // LB, los flaps arriba de su reparto.
    pads[0] = mando(0, CONSOLA, [0, 0, 0, 0], { 4: 1 }, "standard");
    ejes.mirar(1);
    expect(fichas.get("flapsArriba")!.clases.has("ejes__boton-ficha--apretado")).toBe(true);
    expect(fichas.get("camara")!.clases.has("ejes__boton-ficha--apretado")).toBe(false);
    pads[0] = mando(0, CONSOLA, [0, 0, 0, 0], {}, "standard");
    ejes.mirar(2);
    expect(fichas.get("flapsArriba")!.clases.has("ejes__boton-ficha--apretado")).toBe(false);
  });

  it("el gatillo, apretado poco a poco, se queda como eje del gas", () => {
    const pads = [mando(0, CONSOLA, [0, 0, 0, 0], {}, "standard")];
    const ejes = new EjesDelMando(caja, () => {}, () => pads);
    ejes.html(false, "helice");
    ejes.tocar(boton({ ejesAsignar: "gas" }));
    const t0 = performance.now() / 1000;
    for (let i = 0; i <= 50 && ejes.escuchando; i++) {
      pads[0] = mando(0, CONSOLA, [0.02, 0, 0, 0], { 6: Math.min(1, i / 10) }, "standard");
      ejes.mirar(t0 + i / 60);
    }
    expect(leerAsignaciones()[CONSOLA]).toEqual({ gas: { eje: 6, invertido: false, gatillo: true } });
    expect(ejes.html(false, "helice")).toContain("Gatillo 7 de Xbox Wireless Controller");
  });
});

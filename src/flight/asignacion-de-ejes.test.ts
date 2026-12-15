/**
 * La asignación de los ejes moviéndolos: «mové el eje que quieras para el
 * gas», y se queda el que más se movió. Ver `flight/asignacion-de-ejes.ts`.
 *
 * Con mandos de mentira, como `mandos-juntos.test.ts`: qué eje es cuál en
 * pedales y cuadrantes no tiene fuente, así que los ejes van en sitios
 * distintos en cada prueba y lo que se mira es que el juego le haga caso a
 * quien juega.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AJUSTE_EJES,
  DURA_EL_GESTO,
  ESPERA_UN_GESTO,
  EscuchaDeEje,
  aFabrica,
  asignar,
  guardarAsignaciones,
  invertir,
  leerAsignaciones,
  leerTabla,
  type TablaDeEjes,
} from "./asignacion-de-ejes";
import { JuntaDeMandos, QUIETO, leerMando, type MandoConectado } from "./mandos-fisicos";
import { escribirYa, leerAjuste, olvidar } from "../datos/guardado";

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

const suelto = { pressed: false, value: 0 };

function mando(index: number, id: string, ejes: number[], mapping = ""): MandoConectado {
  return { index, id, mapping, axes: ejes, buttons: Array.from({ length: 17 }, () => suelto) };
}

const PEDALES = "06a3-0763-Saitek Pro Flight Rudder Pedals";
const CUADRANTE = "Saitek Pro Flight Quadrant (Vendor: 06a3 Product: 0c2d)";
const PALANCA = "Logitech Extreme 3D (Vendor: 046d Product: c215)";
const HOTAS = "T.Flight Hotas X (Vendor: 044f Product: b108)";

/** Escucha una serie de lecturas, una cada sesenta avo de segundo. */
function escuchar(lecturas: MandoConectado[][]) {
  const oido = new EscuchaDeEje(0);
  let t = 0;
  for (const l of lecturas) {
    const r = oido.mirar(l, t);
    if (r) return { r, t };
    t += 1 / 60;
  }
  return { r: null, t };
}

/** Un gesto: de `desde` a `hasta` en `n` lecturas, y quieto ahí otras tantas. */
const gesto = (desde: number, hasta: number, n = 12): number[] => [
  ...Array.from({ length: n }, (_, i) => desde + ((hasta - desde) * (i + 1)) / n),
  ...Array.from({ length: n * 3 }, () => hasta),
];

describe("escuchar: se queda el eje que más se movió", () => {
  it("de cualquier aparato, y no otro con ruido", () => {
    // La palanca tiembla y su giro se tuerce algo; en los pedales se pisa el timón.
    const timon = gesto(0, 0.9);
    const lecturas = timon.map((v, i) => [
      mando(0, PALANCA, [0.07 * Math.sin(i), -0.06 * Math.cos(i), 0.3 * Math.min(1, i / 10), 0]),
      mando(1, PEDALES, [-1, -1 + 0.04 * Math.sin(i * 3), v]),
    ]);
    const { r } = escuchar(lecturas);
    expect(r).toMatchObject({ index: 1, id: PEDALES, eje: 2 });
  });

  it("el gesto entero, no el que cruzó antes: en diagonal gana el que más se fue", () => {
    // El alabeo empieza antes pero se queda en 0,6; el cabeceo llega a 1.
    const lecturas = Array.from({ length: 60 }, (_, i) => [
      mando(0, PALANCA, [Math.min(0.6, i * 0.2), Math.min(1, i * 0.06), 0, 0]),
    ]);
    const { r, t } = escuchar(lecturas);
    expect(r).toMatchObject({ eje: 1 });
    // Y no decide antes de que acabe el gesto.
    expect(t).toBeGreaterThanOrEqual(DURA_EL_GESTO);
  });

  it("la palanca de gases que descansa atrás cuenta todo su recorrido", () => {
    const lecturas = gesto(1, -1).map((v) => [mando(0, CUADRANTE, [1, v, 1])]);
    expect(escuchar(lecturas).r).toMatchObject({ eje: 1 });
  });

  it("la seta en un solo eje no es un eje: no se la queda aunque salte más", () => {
    // Chrome en Windows: la seta suelta en 1,28 y apretada en −1.
    const lecturas = gesto(0, 0.7).map((v, i) => [
      mando(0, HOTAS, [0, 0, 0, 0, 0, v, 1, 0, 0, i > 3 ? -1 : 1.28]),
    ]);
    expect(escuchar(lecturas).r).toMatchObject({ eje: 5 });
  });

  it("sin que nadie mueva nada, ni ruido, al rato lo deja estar", () => {
    const oido = new EscuchaDeEje(0);
    const quieto = [mando(0, PALANCA, [0.05, -0.04, 0.1, 0])];
    expect(oido.mirar(quieto, 1)).toBeNull();
    expect(oido.mirar([mando(0, PALANCA, [0.12, -0.1, 0.2, 0])], ESPERA_UN_GESTO - 1)).toBeNull();
    expect(oido.mirar(quieto, ESPERA_UN_GESTO)).toBe("nada");
  });
});

describe("guardarlo por aparato, en el perfil", () => {
  it("se guarda y se lee por el nombre de cada aparato, y no se mezclan", () => {
    let tabla: TablaDeEjes = {};
    tabla = asignar(tabla, PEDALES, "timon", 2);
    tabla = asignar(tabla, CUADRANTE, "gas", 1);
    guardarAsignaciones(tabla);
    escribirYa();
    // Otra partida: lo que hay en el almacén, y nada más.
    olvidar();
    expect(JSON.parse(memoria.get("oga-veve:guardado")!).perfiles[0].ajustes[AJUSTE_EJES]).toBeTruthy();
    const leida = leerAsignaciones();
    expect(leida[PEDALES]).toEqual({ timon: { eje: 2, invertido: false } });
    expect(leida[CUADRANTE]).toEqual({ gas: { eje: 1, invertido: false } });
    expect(leida[PALANCA]).toBeUndefined();
  });

  it("lo que no se entiende se ignora, y se juega igual", () => {
    expect(leerTabla("basura")).toEqual({});
    expect(leerTabla({ x: { gas: { eje: -1 } }, y: { timon: { eje: 2.5 } }, z: 3 })).toEqual({});
    expect(leerTabla({ [PEDALES]: { timon: { eje: 2, invertido: "sí" }, otra: 1 } })).toEqual({
      [PEDALES]: { timon: { eje: 2, invertido: false } },
    });
  });

  it("un eje hace una sola cosa, y un mando sale de un solo aparato de los puestos", () => {
    let tabla = asignar({}, PALANCA, "gas", 3);
    // El mismo eje para el timón: deja de ser el gas.
    tabla = asignar(tabla, PALANCA, "timon", 3);
    expect(tabla[PALANCA]).toEqual({ timon: { eje: 3, invertido: false } });
    // El timón en los pedales, con la palanca puesta: la palanca lo suelta.
    tabla = asignar(tabla, PEDALES, "timon", 2, [PALANCA, PEDALES]);
    expect(tabla[PALANCA]).toBeUndefined();
    // Pero el de un aparato que no está puesto se queda: es el de otro sitio.
    tabla = asignar(tabla, CUADRANTE, "gas", 0);
    tabla = asignar(tabla, PALANCA, "gas", 2, [PALANCA, PEDALES]);
    expect(tabla[CUADRANTE]?.gas?.eje).toBe(0);
  });
});

describe("lo asignado manda sobre lo reconocido", () => {
  it("el gas del cuadrante es la palanca asignada, aunque se mueva otra", () => {
    const junta = new JuntaDeMandos();
    junta.ponerAsignaciones(asignar({}, CUADRANTE, "gas", 2));
    let l = null;
    for (let i = 0; i < QUIETO + 1; i++) l = junta.leer([mando(0, CUADRANTE, [1, 1, 1])]).lectura;
    expect(l?.throttle).toBeCloseTo(0, 6);
    // Sin asignar, la que se mueve la última se quedaría el gas. Asignada la
    // tercera, mover la primera no da gas, y mover la tercera sí.
    expect(junta.leer([mando(0, CUADRANTE, [-1, 1, 1])]).lectura?.throttle).toBeCloseTo(0, 6);
    expect(junta.leer([mando(0, CUADRANTE, [-1, 1, 0])]).lectura?.throttle).toBeCloseTo(0.5, 6);
  });

  it("el timón asignado en los pedales: el giro del mango ya no se lo quita", () => {
    const quietos = (giro: number, pedal: number): MandoConectado[] => [
      mando(0, HOTAS, [0, 0, 1, giro, 0, 0, 0]),
      mando(1, PEDALES, [-1, pedal, -1]),
    ];
    const sin = new JuntaDeMandos();
    for (let i = 0; i < QUIETO + 1; i++) sin.leer(quietos(0, 0));
    // Sin asignar, el giro le quita el timón a los pedales, que es lo de antes.
    expect(sin.leer(quietos(0.9, 0)).lectura?.rudder).toBeGreaterThan(0.8);

    const con = new JuntaDeMandos();
    con.ponerAsignaciones(asignar({}, PEDALES, "timon", 1));
    for (let i = 0; i < QUIETO + 1; i++) con.leer(quietos(0, 0));
    expect(con.leer(quietos(0.9, 0)).lectura?.rudder).toBe(0);
    expect(con.leer(quietos(0.9, 0.6)).lectura?.rudder).toBeGreaterThan(0.5);
  });

  it("un eje que se reconoció como freno y se asigna al timón deja de frenar", () => {
    // Pedales enchufados con el timón pisado a fondo: parece un freno.
    const junta = new JuntaDeMandos();
    for (let i = 0; i < QUIETO + 1; i++) junta.leer([mando(0, PEDALES, [-1, 1, -1])]);
    expect(junta.leer([mando(0, PEDALES, [-1, 0, -1])]).lectura?.brakes).toBe(true);
    // Quien juega lo asigna moviéndolo: ya es el timón, y no frena.
    junta.ponerAsignaciones(asignar({}, PEDALES, "timon", 1));
    const l = junta.leer([mando(0, PEDALES, [-1, 0.5, -1])]).lectura;
    expect(l?.brakes).toBe(false);
    expect(l?.rudder).toBeGreaterThan(0.4);
  });

  it("un aparato sin nada asignado se lee como antes", () => {
    const m = mando(0, PALANCA, [0.5, -0.5, 0.3, 0]);
    const tabla = asignar({}, PEDALES, "timon", 1);
    expect(leerMando(m, undefined, undefined, tabla[PALANCA])).toEqual(leerMando(m));
  });
});

describe("invertir y volver a fábrica", () => {
  it("invertir le da la vuelta al eje asignado, y otra vez lo deja como estaba", () => {
    const m = mando(0, PEDALES, [-1, 0.6, -1]);
    let tabla = asignar({}, PEDALES, "timon", 1);
    const derecho = leerMando(m, undefined, undefined, tabla[PEDALES]).rudder;
    expect(derecho).toBeGreaterThan(0.5);
    tabla = invertir(tabla, PEDALES, "timon");
    expect(leerMando(m, undefined, undefined, tabla[PEDALES]).rudder).toBeCloseTo(-derecho, 9);
    tabla = invertir(tabla, PEDALES, "timon");
    expect(leerMando(m, undefined, undefined, tabla[PEDALES]).rudder).toBeCloseTo(derecho, 9);
    // Y el gas: a fondo adelante es todo el gas, al revés es nada.
    const gas = asignar({}, CUADRANTE, "gas", 0);
    const adelante = mando(0, CUADRANTE, [-1, 1, 1]);
    expect(leerMando(adelante, undefined, undefined, gas[CUADRANTE]).throttle).toBeCloseTo(1, 9);
    expect(
      leerMando(adelante, undefined, undefined, invertir(gas, CUADRANTE, "gas")[CUADRANTE]).throttle,
    ).toBeCloseTo(0, 9);
  });

  it("sin nada asignado no hay nada que invertir", () => {
    const tabla = asignar({}, PEDALES, "timon", 1);
    expect(invertir(tabla, PEDALES, "gas")).toBe(tabla);
    expect(invertir(tabla, CUADRANTE, "timon")).toBe(tabla);
  });

  it("volver a fábrica deja el aparato como se leía antes, y solo ese", () => {
    const quietos = [mando(0, CUADRANTE, [1, 1, 1]), mando(1, PEDALES, [-1, 0, -1])];
    const movidos = [mando(0, CUADRANTE, [0, 1, 1]), mando(1, PEDALES, [-1, 0.7, -1])];
    let tabla = asignar({}, CUADRANTE, "gas", 2);
    tabla = asignar(tabla, PEDALES, "timon", 1);
    tabla = aFabrica(tabla, CUADRANTE);
    expect(tabla[CUADRANTE]).toBeUndefined();
    expect(tabla[PEDALES]).toBeDefined();
    guardarAsignaciones(tabla);
    expect(leerAjuste(AJUSTE_EJES)).toEqual({ [PEDALES]: { timon: { eje: 1, invertido: false } } });

    // Una junta que vuela un rato con lo asignado y vuelve a fábrica lee
    // igual que una que nunca tuvo nada.
    const deFabrica = new JuntaDeMandos();
    const vuelta = new JuntaDeMandos();
    vuelta.ponerAsignaciones(asignar(tabla, CUADRANTE, "gas", 2));
    for (let i = 0; i < QUIETO + 1; i++) vuelta.leer(movidos);
    expect(vuelta.leer(movidos).lectura?.throttle).toBeCloseTo(0, 6);
    vuelta.ponerAsignaciones(aFabrica(tabla, PEDALES));
    deFabrica.leer(quietos);
    for (let i = 0; i < QUIETO + 1; i++) {
      deFabrica.leer(quietos);
      vuelta.leer(quietos);
    }
    const a = vuelta.leer(movidos);
    expect(a).toEqual(deFabrica.leer(movidos));
    expect(a.lectura?.throttle).toBeCloseTo(0.5, 6);
    expect(a.lectura?.rudder).toBeGreaterThan(0.6);
  });
});

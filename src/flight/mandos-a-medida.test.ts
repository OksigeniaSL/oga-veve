/**
 * Los mandos a la medida de quien juega: la curva y la zona muerta por eje,
 * los botones asignados, los gatillos como eje y la palanca de dos aparatos.
 * Ver `flight/asignacion-de-ejes.ts` y `flight/mandos-fisicos.ts`, y el #22.
 *
 * Con mandos de mentira, como `asignacion-de-ejes.test.ts`.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BOTONES_DE_VUELO,
  ESPERA_UN_GESTO,
  EscuchaDeBoton,
  EscuchaDeEje,
  ZONAS_MUERTAS,
  asignar,
  asignarBoton,
  guardarAsignaciones,
  invertir,
  leerAsignaciones,
  leerTabla,
  otraZona,
  ponerRespuesta,
  type BotonDeVuelo,
  type TablaDeEjes,
} from "./asignacion-de-ejes";
import {
  JuntaDeMandos,
  SUAVIDAD,
  ZONA_MUERTA,
  ZONA_MUERTA_DEL_JOYSTICK,
  aplicarZonaMuerta,
  crudoDelEje,
  leerMando,
  respuestaDelEje,
  type MandoConectado,
} from "./mandos-fisicos";
import { escribirYa, olvidar } from "../datos/guardado";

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
const apretado = { pressed: true, value: 1 };

function mando(
  index: number,
  id: string,
  ejes: number[],
  apretados: number[] = [],
  mapping = "",
  valores: Record<number, number> = {},
): MandoConectado {
  return {
    index,
    id,
    mapping,
    axes: ejes,
    buttons: Array.from({ length: 17 }, (_, i) => {
      const v = valores[i];
      if (v !== undefined) return { pressed: v > 0.12, value: v };
      return apretados.includes(i) ? apretado : suelto;
    }),
  };
}

const PALANCA = "Logitech Extreme 3D (Vendor: 046d Product: c215)";
const OTRA_PALANCA = "Thrustmaster T.16000M (Vendor: 044f Product: b10a)";
const PEDALES = "06a3-0763-Saitek Pro Flight Rudder Pedals";
const CONSOLA = "Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)";

describe("la respuesta del eje: zona muerta y curva", () => {
  it("lineal, en sus bordes: nada hasta la zona, desde ahí sube, a fondo es todo", () => {
    for (const zona of ZONAS_MUERTAS) {
      expect(respuestaDelEje(0, zona)).toBe(0);
      if (zona > 0) {
        expect(respuestaDelEje(zona * 0.99, zona)).toBe(0);
        expect(respuestaDelEje(-zona * 0.99, zona)).toBe(0);
      }
      expect(respuestaDelEje(zona + 1e-3, zona)).toBeGreaterThan(0);
      expect(respuestaDelEje(zona + 1e-3, zona)).toBeLessThan(0.01);
      expect(respuestaDelEje(1, zona)).toBe(1);
      expect(respuestaDelEje(-1, zona)).toBe(-1);
      // Y un eje que se pasa del tope no da más que todo.
      expect(respuestaDelEje(1.2, zona)).toBe(1);
    }
  });

  it("la suave: continua, siempre creciente, llega a 1 y en el centro es más plana", () => {
    for (const zona of [0, ZONA_MUERTA_DEL_JOYSTICK, ZONA_MUERTA]) {
      let antes = respuestaDelEje(-1, zona, "suave");
      expect(antes).toBe(-1);
      let saltoMayor = 0;
      for (let i = 1; i <= 4000; i++) {
        const x = -1 + i / 2000;
        const y = respuestaDelEje(x, zona, "suave");
        expect(y).toBeGreaterThanOrEqual(antes);
        saltoMayor = Math.max(saltoMayor, y - antes);
        antes = y;
      }
      // Continua: su pendiente más fuerte, a fondo, es (1 + 2·SUAVIDAD)/(1 − zona),
      // así que en pasos de medio milésimo ningún salto pasa de ahí.
      expect(saltoMayor).toBeLessThan(((1 + 2 * SUAVIDAD) / (1 - zona)) * (1 / 2000) * 1.01);
      expect(respuestaDelEje(1, zona, "suave")).toBeCloseTo(1, 12);
      // Más plana en el centro: a media palanca da bastante menos que la lineal…
      const media = zona + (1 - zona) / 2;
      expect(respuestaDelEje(media, zona, "suave")).toBeLessThan(0.6 * respuestaDelEje(media, zona));
      // …y su pendiente al salir de la zona es la de `SUAVIDAD`.
      const h = 1e-4;
      const pendiente = (respuestaDelEje(zona + 2 * h, zona, "suave") - respuestaDelEje(zona + h, zona, "suave")) / h;
      expect(pendiente).toBeCloseTo((1 - SUAVIDAD) / (1 - zona), 3);
      // Y es la misma a los dos lados.
      expect(respuestaDelEje(-0.7, zona, "suave")).toBe(-respuestaDelEje(0.7, zona, "suave"));
    }
  });
});

describe("sin tocar nada, igual que antes, bit a bit", () => {
  /** Lo asignado tal como se leía antes de poder elegir zona y curva. */
  const comoAntes = (v: number, zona: number): number => aplicarZonaMuerta(v, zona);

  it("un eje asignado sin zona ni curva sale exactamente lo de antes", () => {
    const tabla: TablaDeEjes = {
      [PALANCA]: { alabeo: { eje: 0, invertido: false }, cabeceo: { eje: 1, invertido: true }, timon: { eje: 3, invertido: false } },
      [CONSOLA]: { alabeo: { eje: 0, invertido: false }, timon: { eje: 2, invertido: false } },
    };
    for (let i = 0; i <= 400; i++) {
      const v = -1 + i / 200 + 1e-7 * Math.sin(i);
      const j = leerMando(mando(0, PALANCA, [v, -v * 0.7, 0, v * 0.3]), undefined, undefined, tabla[PALANCA]);
      expect(j.roll).toBe(comoAntes(v, ZONA_MUERTA_DEL_JOYSTICK));
      expect(j.pitch).toBe(comoAntes(-1 * (-v * 0.7), ZONA_MUERTA_DEL_JOYSTICK));
      expect(j.rudder).toBe(comoAntes(v * 0.3, ZONA_MUERTA_DEL_JOYSTICK));
      const c = leerMando(mando(0, CONSOLA, [v, 0, -v, 0], [], "standard"), undefined, undefined, tabla[CONSOLA]);
      expect(c.roll).toBe(comoAntes(v, ZONA_MUERTA));
      expect(c.rudder).toBe(comoAntes(-v, ZONA_MUERTA));
    }
  });

  it("lo guardado antes se lee igual, sin claves nuevas", () => {
    const antes = { [PALANCA]: { alabeo: { eje: 0, invertido: false }, gas: { eje: 2, invertido: true } } };
    expect(leerTabla(JSON.parse(JSON.stringify(antes)))).toEqual(antes);
    expect(JSON.stringify(leerTabla(antes))).toBe(JSON.stringify(antes));
  });

  it("y volver a lineal y a la zona de fábrica lo deja como estaba", () => {
    const t0 = asignar({}, PALANCA, "alabeo", 0);
    const t1 = ponerRespuesta(ponerRespuesta(t0, PALANCA, "alabeo", { zona: 0.2 }), PALANCA, "alabeo", { curva: "suave" });
    expect(t1[PALANCA]?.alabeo).toEqual({ eje: 0, invertido: false, zona: 0.2, curva: "suave" });
    const t2 = ponerRespuesta(t1, PALANCA, "alabeo", { zona: null, curva: "lineal" });
    expect(JSON.stringify(t2)).toBe(JSON.stringify(t0));
    // Dar la vuelta no le quita lo elegido.
    expect(invertir(t1, PALANCA, "alabeo")[PALANCA]?.alabeo).toEqual({ eje: 0, invertido: true, zona: 0.2, curva: "suave" });
  });

  it("y la zona y la curva se usan: con 0,2 y suave, la palanca responde distinto", () => {
    const tabla = ponerRespuesta(
      ponerRespuesta(asignar({}, PALANCA, "alabeo", 0), PALANCA, "alabeo", { zona: 0.2 }),
      PALANCA,
      "alabeo",
      { curva: "suave" },
    );
    const leer = (v: number) => leerMando(mando(0, PALANCA, [v, 0, 0, 0]), undefined, undefined, tabla[PALANCA]).roll;
    expect(leer(0.15)).toBe(0);
    expect(leer(0.6)).toBe(respuestaDelEje(0.6, 0.2, "suave"));
    expect(leer(-1)).toBe(-1);
  });

  it("las zonas se recorren de una en una y se quedan en los extremos", () => {
    expect(otraZona(ZONA_MUERTA_DEL_JOYSTICK, true)).toBe(0.08);
    expect(otraZona(ZONA_MUERTA, false)).toBe(0.08);
    expect(otraZona(0, false)).toBe(0);
    expect(otraZona(0.3, true)).toBe(0.3);
    expect(otraZona(0.05, false)).toBe(0.04);
  });
});

/** Qué campo de la lectura enciende cada botón asignable. */
const CAMPO: Record<BotonDeVuelo, "flapsArriba" | "flapsAbajo" | "brakes" | "camara" | "trimArriba" | "trimAbajo" | "reiniciar"> = {
  flapsArriba: "flapsArriba",
  flapsAbajo: "flapsAbajo",
  frenos: "brakes",
  camara: "camara",
  trimArriba: "trimArriba",
  trimAbajo: "trimAbajo",
  reiniciar: "reiniciar",
};

describe("los botones asignados", () => {
  it("cada uno hace lo suyo, y solo lo suyo; el mismo botón sin asignar, nada", () => {
    for (const que of BOTONES_DE_VUELO) {
      const tabla = asignarBoton({}, PEDALES, que, 2);
      const l = leerMando(mando(0, PEDALES, [-1, -1, 0], [2]), undefined, undefined, tabla[PEDALES]);
      for (const otro of BOTONES_DE_VUELO) expect(l[CAMPO[otro]], `${que} → ${otro}`).toBe(otro === que);
      // Suelto, nada.
      const s = leerMando(mando(0, PEDALES, [-1, -1, 0]), undefined, undefined, tabla[PEDALES]);
      expect(s[CAMPO[que]]).toBe(false);
    }
    // Sin asignar, el botón de unos pedales no hace nada.
    const nada = leerMando(mando(0, PEDALES, [-1, -1, 0], [2]));
    for (const otro of BOTONES_DE_VUELO) expect(nada[CAMPO[otro]]).toBe(false);
  });

  it("un botón asignado deja de hacer lo de su reparto, y los demás siguen", () => {
    // LB es flaps arriba en un mando de consola; puesto de cámara, ya no.
    const tabla = asignarBoton({}, CONSOLA, "camara", 4);
    const l = leerMando(mando(0, CONSOLA, [0, 0, 0, 0], [4, 5], "standard"), undefined, undefined, tabla[CONSOLA]);
    expect(l.camara).toBe(true);
    expect(l.flapsArriba).toBe(false);
    expect(l.flapsAbajo).toBe(true);
  });

  it("un botón hace una sola cosa: asignarlo a otra acción se la quita a la primera", () => {
    let tabla = asignarBoton({}, PALANCA, "camara", 3);
    tabla = asignarBoton(tabla, PALANCA, "reiniciar", 3);
    expect(tabla[PALANCA]?.botones).toEqual({ reiniciar: 3 });
  });

  it("de todos los aparatos a la vez: el freno de uno y la cámara de otro", () => {
    let tabla = asignarBoton({}, PEDALES, "frenos", 0);
    tabla = asignarBoton(tabla, PALANCA, "camara", 6);
    const junta = new JuntaDeMandos();
    junta.ponerAsignaciones(tabla);
    const l = junta.leer([mando(0, PALANCA, [0, 0, 0, 0], [6]), mando(1, PEDALES, [-1, -1, 0], [0])]).lectura!;
    expect(l.brakes).toBe(true);
    expect(l.camara).toBe(true);
    expect(l.reiniciar).toBe(false);
  });

  it("se escucha el primero que se aprieta; uno que ya estaba apretado tiene que soltarse antes", () => {
    const oido = new EscuchaDeBoton(0);
    // El A con el que se tocó la ficha sigue apretado: no cuenta.
    expect(oido.mirar([mando(0, CONSOLA, [0, 0, 0, 0], [0], "standard")], 0.1)).toBeNull();
    expect(oido.mirar([mando(0, CONSOLA, [0, 0, 0, 0], [0], "standard"), mando(1, PEDALES, [-1, -1, 0], [])], 0.2)).toBeNull();
    expect(oido.mirar([mando(0, CONSOLA, [0, 0, 0, 0], [0], "standard"), mando(1, PEDALES, [-1, -1, 0], [3])], 0.3)).toEqual({
      index: 1,
      id: PEDALES,
      boton: 3,
    });
    const otro = new EscuchaDeBoton(0);
    otro.mirar([mando(0, CONSOLA, [0, 0, 0, 0], [0], "standard")], 0.1);
    otro.mirar([mando(0, CONSOLA, [0, 0, 0, 0], [], "standard")], 0.2);
    expect(otro.mirar([mando(0, CONSOLA, [0, 0, 0, 0], [0], "standard")], 0.3)).toMatchObject({ boton: 0 });
    // Y sin que nadie apriete nada, al rato lo deja estar.
    const quieto = new EscuchaDeBoton(0);
    expect(quieto.mirar([mando(0, PALANCA, [0, 0, 0, 0])], ESPERA_UN_GESTO)).toBe("nada");
  });
});

describe("los gatillos, como eje", () => {
  /** Apretar el gatillo `i` poco a poco, como un dedo, mientras otro botón salta de golpe. */
  function apretarGatillo(i: number) {
    const oido = new EscuchaDeEje(0);
    let r = null;
    for (let k = 0; k <= 60 && !r; k++) {
      const valor = Math.min(1, k / 12);
      const otros = k > 2 ? [3] : [];
      const x = mando(0, CONSOLA, [0.03, -0.02, 0, 0], otros, "standard", { [i]: valor });
      const v = oido.mirar([x], k / 60);
      if (v && v !== "nada") r = v;
    }
    return r;
  }

  it("se escucha el gatillo que se aprieta, y no un botón que salta de golpe", () => {
    expect(apretarGatillo(6)).toMatchObject({ eje: 6, gatillo: true, desde: -1 });
    // Un botón solo, de 0 a 1 de golpe, no es un eje.
    const oido = new EscuchaDeEje(0);
    let r: unknown = null;
    for (let k = 0; k < 60 && !r; k++) r = oido.mirar([mando(0, CONSOLA, [0, 0, 0, 0], k > 2 ? [3] : [], "standard")], k / 60);
    expect(r).toBeNull();
  });

  it("el gatillo izquierdo de gas: da el gas que se aprieta, y ya no frena", () => {
    const tabla = asignar({}, CONSOLA, "gas", 6, [CONSOLA], { gatillo: true, desde: -1 });
    expect(tabla[CONSOLA]?.gas).toEqual({ eje: 6, invertido: false, gatillo: true });
    const a = (v: number) => leerMando(mando(0, CONSOLA, [0, 0, 0, 0], [], "standard", { 6: v }), undefined, undefined, tabla[CONSOLA]);
    expect(a(0).throttle).toBe(0);
    expect(a(0.25).throttle).toBeCloseTo(0.25, 12);
    expect(a(1).throttle).toBe(1);
    expect(a(1).brakes).toBe(false);
    // Sin asignar, el mismo gatillo frena.
    expect(leerMando(mando(0, CONSOLA, [0, 0, 0, 0], [], "standard", { 6: 1 })).brakes).toBe(true);
  });

  it("el gatillo derecho de freno: frena apretado y ya no da gas", () => {
    const tabla = asignar({}, CONSOLA, "freno", 7, [CONSOLA], { gatillo: true, desde: -1 });
    const a = (v: number) => leerMando(mando(0, CONSOLA, [0, 0, 0, 0], [], "standard", { 7: v }), undefined, undefined, tabla[CONSOLA]);
    expect(a(0).brakes).toBe(false);
    expect(a(0.3).brakes).toBe(false);
    expect(a(0.8).brakes).toBe(true);
    expect(a(0.8).throttle).toBeUndefined();
    // La pantalla pinta el gatillo de suelto (−1) a apretado (1).
    const m = mando(0, CONSOLA, [0, 0, 0, 0], [], "standard", { 7: 0.5 });
    expect(crudoDelEje(m, "freno", tabla[CONSOLA]!.freno!, "consola")).toBe(0);
  });

  it("un gatillo puesto de eje deja de ser botón, y al revés", () => {
    let tabla = asignarBoton({}, CONSOLA, "frenos", 6);
    tabla = asignar(tabla, CONSOLA, "gas", 6, [CONSOLA], { gatillo: true });
    expect(tabla[CONSOLA]?.botones).toBeUndefined();
    tabla = asignarBoton(tabla, CONSOLA, "frenos", 6);
    expect(tabla[CONSOLA]?.gas).toBeUndefined();
  });

  it("el freno de pie que descansa a tope: suelto no frena, pisado sí", () => {
    // Se escuchó desde +1, que es donde descansa suelto.
    const tabla = asignar({}, PEDALES, "freno", 1, [PEDALES], { desde: 1 });
    const p = (v: number) => leerMando(mando(0, PEDALES, [-1, v, 0]), undefined, undefined, tabla[PEDALES]);
    expect(p(1).brakes).toBe(false);
    expect(p(-0.9).brakes).toBe(true);
  });
});

describe("la palanca de dos aparatos: el alabeo de uno y el cabeceo de otro", () => {
  it("conviven: mover uno no le quita al otro lo suyo", () => {
    let tabla = asignar({}, PALANCA, "alabeo", 0, [PALANCA, OTRA_PALANCA]);
    tabla = asignar(tabla, OTRA_PALANCA, "cabeceo", 1, [PALANCA, OTRA_PALANCA]);
    const junta = new JuntaDeMandos();
    junta.ponerAsignaciones(tabla);
    // Cada palanca se mueve entera, como se mueve una palanca: la mano no va recta.
    const a = (x: number, y: number) => mando(0, PALANCA, [x, y, 0, 0]);
    const b = (x: number, y: number) => mando(1, OTRA_PALANCA, [x, y, 0, 0]);
    junta.leer([a(0, 0), b(0, 0)]);
    let l = junta.leer([a(0.6, 0.5), b(0, 0)]).lectura!;
    expect(l.roll).toBeCloseTo(aplicarZonaMuerta(0.6, ZONA_MUERTA_DEL_JOYSTICK), 12);
    expect(l.pitch).toBe(0);
    // Se mueve la otra: el cabeceo es suyo, y el alabeo sigue siendo de la primera.
    l = junta.leer([a(0.6, 0.5), b(-0.7, 0.8)]).lectura!;
    expect(l.roll).toBeCloseTo(aplicarZonaMuerta(0.6, ZONA_MUERTA_DEL_JOYSTICK), 12);
    expect(l.pitch).toBeCloseTo(aplicarZonaMuerta(0.8, ZONA_MUERTA_DEL_JOYSTICK), 12);
    // Y las dos a la vez, cada una lo suyo.
    for (let k = 0; k < 20; k++) {
      const x = Math.sin(k / 3);
      const y = Math.cos(k / 4);
      l = junta.leer([a(x, -y), b(-x, y)]).lectura!;
      expect(l.roll).toBe(aplicarZonaMuerta(x, ZONA_MUERTA_DEL_JOYSTICK));
      expect(l.pitch).toBe(aplicarZonaMuerta(y, ZONA_MUERTA_DEL_JOYSTICK));
    }
    expect(l.da.alabeo && l.da.cabeceo).toBe(true);
  });

  it("sin asignar, la palanca que se mueve sigue quedándose con las dos cosas", () => {
    const junta = new JuntaDeMandos();
    const a = (x: number, y: number) => mando(0, PALANCA, [x, y, 0, 0]);
    const b = (x: number, y: number) => mando(1, OTRA_PALANCA, [x, y, 0, 0]);
    junta.leer([a(0, 0), b(0, 0)]);
    junta.leer([a(0.5, 0.5), b(0, 0)]);
    // La segunda se mueve solo de cabeceo: se queda con la palanca entera. Es
    // un joystick que el juego no conoce, leído con el reparto de consola:
    // arriba es morro arriba.
    const l = junta.leer([a(0.5, 0.5), b(0, -0.8)]).lectura!;
    expect(l.roll).toBe(0);
    expect(l.pitch).toBeGreaterThan(0.7);
  });
});

describe("guardado y leído por aparato", () => {
  it("zona, curva, gatillos y botones, cada aparato lo suyo", () => {
    let tabla = asignar({}, PALANCA, "alabeo", 0);
    tabla = ponerRespuesta(tabla, PALANCA, "alabeo", { zona: 0.08, curva: "suave" });
    tabla = asignarBoton(tabla, PALANCA, "camara", 2);
    tabla = asignar(tabla, CONSOLA, "gas", 7, [], { gatillo: true });
    tabla = asignarBoton(tabla, CONSOLA, "reiniciar", 8);
    tabla = asignarBoton(tabla, PEDALES, "frenos", 1);
    guardarAsignaciones(tabla);
    escribirYa();
    // Otra partida: lo que hay en el almacén, y nada más.
    olvidar();
    const leida = leerAsignaciones();
    expect(leida[PALANCA]).toEqual({ alabeo: { eje: 0, invertido: false, zona: 0.08, curva: "suave" }, botones: { camara: 2 } });
    expect(leida[CONSOLA]).toEqual({ gas: { eje: 7, invertido: false, gatillo: true }, botones: { reiniciar: 8 } });
    expect(leida[PEDALES]).toEqual({ botones: { frenos: 1 } });
  });

  it("lo que no se entiende se ignora: una zona de más, una curva que no existe, un botón negativo", () => {
    const t = leerTabla({
      [PALANCA]: {
        alabeo: { eje: 0, invertido: false, zona: 0.9, curva: "rara" },
        gas: { eje: 2, invertido: false, zona: 0.1, curva: "suave" },
        botones: { camara: -1, frenos: 3, volar: 2 },
      },
    });
    // El gas no tiene centro: ni zona ni curva.
    expect(t[PALANCA]).toEqual({ alabeo: { eje: 0, invertido: false }, gas: { eje: 2, invertido: false }, botones: { frenos: 3 } });
  });
});

/**
 * Todos los mandos a la vez: la palanca, el cuadrante de gases y los pedales,
 * juntos en una lectura. Ver `JuntaDeMandos` en `flight/mandos-fisicos.ts`.
 *
 * Los pedales y el cuadrante se prueban con mandos de mentira que dicen lo que
 * dirían los de verdad: sus números USB salen de la lista pública `usb.ids`,
 * pero **qué eje es cuál no tiene fuente**, y por eso no se supone aquí: los
 * ejes se ponen en sitios distintos en cada prueba y el juego tiene que
 * reconocerlos por cómo se quedan. Ver la cabecera de `mandos-fisicos.ts`.
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import { InputManager } from "./input";
import {
  ComoSeQuedan,
  JuntaDeMandos,
  QUIETO,
  leerMando,
  queAparato,
  type MandoConectado,
} from "./mandos-fisicos";

const suelto = { pressed: false, value: 0 };
const apretado = { pressed: true, value: 1 };

function mando(
  index: number,
  id: string,
  ejes: number[],
  apretados: number[] = [],
  mapping = "",
): MandoConectado {
  return {
    index,
    id,
    mapping,
    axes: ejes,
    buttons: Array.from({ length: 17 }, (_, i) => (apretados.includes(i) ? apretado : suelto)),
  };
}

// Como los nombra Chrome en Windows y Firefox en Linux.
const TFRP = "T.Flight Rudder Pedals (Vendor: 044f Product: b678)";
const SAITEK_PEDALES = "06a3-0763-Saitek Pro Flight Rudder Pedals";
const CUADRANTE = "Saitek Pro Flight Quadrant (Vendor: 06a3 Product: 0c2d)";
const PALANCA = "Logitech Extreme 3D (Vendor: 046d Product: c215)";
const HOTAS = "T.Flight Hotas X (Vendor: 044f Product: b108)";

/** Lee la junta `veces` seguidas con los mismos mandos: lo que tarda en aprender. */
function leerVeces(junta: JuntaDeMandos, mandos: MandoConectado[], veces = QUIETO + 1) {
  let ultima = junta.leer(mandos);
  for (let i = 1; i < veces; i++) ultima = junta.leer(mandos);
  return ultima;
}

describe("quién es quién: pedales y cuadrantes", () => {
  it("por su número USB, con la lista pública delante", () => {
    expect(queAparato({ id: TFRP, mapping: "" })).toBe("pedales");
    expect(queAparato({ id: "044f-b679-Thrustmaster T-Rudder", mapping: "" })).toBe("pedales");
    expect(queAparato({ id: SAITEK_PEDALES, mapping: "" })).toBe("pedales");
    expect(queAparato({ id: CUADRANTE, mapping: "" })).toBe("cuadrante");
    expect(queAparato({ id: "TWCS Throttle (Vendor: 044f Product: b687)", mapping: "" })).toBe(
      "cuadrante",
    );
  });

  it("o por lo que dice su nombre", () => {
    expect(queAparato({ id: "MFG Crosswind Rudder Pedals", mapping: "" })).toBe("pedales");
    expect(queAparato({ id: "Throttle - HOTAS Warthog", mapping: "" })).toBe("cuadrante");
  });

  it("pero un volante con pedales, un joystick con gas o un mando estándar no", () => {
    expect(queAparato({ id: "Logitech Racing Wheel and Pedals", mapping: "" })).toBe("consola");
    expect(queAparato({ id: "WingMan Extreme Joystick with Throttle", mapping: "" })).toBe(
      "consola",
    );
    expect(queAparato({ id: "Rudder Pedals Gamepad", mapping: "standard" })).toBe("consola");
    expect(queAparato({ id: PALANCA, mapping: "" })).toBe("consola");
  });
});

describe("los pedales, reconocidos por cómo se quedan", () => {
  it("en Chrome de Windows: seis ejes, tres que no existen y siempre a cero", () => {
    const reposo = new ComoSeQuedan();
    // Los frenos a tope y el timón en el centro; Z, Rx y Ry no existen.
    const quietos = mando(0, TFRP, [-1, -1, 0, 0, 0, 0]);
    for (let i = 0; i < QUIETO + 1; i++) leerMando(quietos, undefined, reposo);
    expect([...reposo.frenos.keys()].sort()).toEqual([0, 1]);
    // Quieto, el timón no se sabe: en el centro hay cuatro ejes.
    expect(reposo.timon).toBeNull();
    // Se pisa el derecho: el que se mueve es el timón, y no frena.
    const derecha = leerMando(mando(0, TFRP, [-1, -1, 0, 0, 0, 0.8]), undefined, reposo);
    expect(reposo.timon).toBe(5);
    expect(derecha.rudder).toBeGreaterThan(0.7);
    expect(derecha.brakes).toBe(false);
    expect(derecha.aparato).toBe("pedales");
  });

  it("en Linux: tres ejes juntos, los frenos y el timón donde caigan", () => {
    const reposo = new ComoSeQuedan();
    // Aquí el timón en el medio, para que nada dependa del orden.
    const quietos = mando(0, SAITEK_PEDALES, [-1, 0, 1]);
    for (let i = 0; i < QUIETO + 1; i++) leerMando(quietos, undefined, reposo);
    expect(reposo.frenos.get(0)).toBe(-1);
    expect(reposo.frenos.get(2)).toBe(1);
    const derecha = leerMando(mando(0, SAITEK_PEDALES, [-1, 0.7, 1]), undefined, reposo);
    expect(reposo.timon).toBe(1);
    expect(derecha.rudder).toBeGreaterThan(0.6);
    expect(derecha.brakes).toBe(false);
    // Un freno pisado a fondo frena; rozado, no.
    expect(leerMando(mando(0, SAITEK_PEDALES, [1, 0, 1]), undefined, reposo).brakes).toBe(true);
    expect(leerMando(mando(0, SAITEK_PEDALES, [-0.8, 0, 1]), undefined, reposo).brakes).toBe(false);
    expect(leerMando(mando(0, SAITEK_PEDALES, [-1, 0, -0.5]), undefined, reposo).brakes).toBe(true);
  });

  it("y antes de saber cuál es cuál, ni giran ni frenan: no se adivina", () => {
    const l = leerMando(mando(0, SAITEK_PEDALES, [-1, 0.9, 1]));
    expect(l.rudder).toBe(0);
    expect(l.brakes).toBe(false);
    expect(l.roll).toBe(0);
    expect(l.pitch).toBe(0);
  });
});

describe("el cuadrante: el gas es la palanca que se movió la última", () => {
  it("las palancas son las que se quedan lejos del centro; el gas, la primera de ellas", () => {
    const junta = new JuntaDeMandos();
    // Tres palancas atrás, al ralentí (+1 si delante es −1).
    let l = leerVeces(junta, [mando(0, CUADRANTE, [1, 1, 1])]).lectura;
    expect(l?.throttle).toBeCloseTo(0, 6);
    // La segunda, a medio gas: se queda con el gas.
    l = junta.leer([mando(0, CUADRANTE, [1, 0, 1])]).lectura;
    expect(l?.throttle).toBeCloseTo(0.5, 6);
    // Y la tercera, a fondo: ahora es ésa.
    l = junta.leer([mando(0, CUADRANTE, [1, 0, -1])]).lectura;
    expect(l?.throttle).toBeCloseTo(1, 6);
    // El cuadrante no da palanca ni timón.
    expect(l?.roll).toBe(0);
    expect(l?.rudder).toBe(0);
  });
});

describe("los tres a la vez", () => {
  // Palanca de consola en el 0, cuadrante en el 1, pedales en el 2.
  const quietos = (): MandoConectado[] => [
    mando(0, PALANCA, [0, 0, 0, 0]),
    mando(1, CUADRANTE, [1, 1, 1]),
    mando(2, SAITEK_PEDALES, [-1, -1, 0]),
  ];

  it("la palanca de uno, el gas de otro y el timón y los frenos de los pedales", () => {
    const junta = new JuntaDeMandos();
    const primera = junta.leer(quietos());
    // Aparecen los tres; la instructora lo cuenta una vez por clase de mando.
    expect([...primera.aparecen].sort()).toEqual(["consola", "joystick"]);
    leerVeces(junta, quietos());
    const juntos = junta.leer([
      mando(0, PALANCA, [0.6, -0.7, 0, 0]),
      mando(1, CUADRANTE, [-1, 1, 1]),
      mando(2, SAITEK_PEDALES, [-1, 0.5, 0]),
    ]).lectura;
    expect(juntos?.roll).toBeGreaterThan(0.5);
    expect(juntos?.pitch).toBeGreaterThan(0.6);
    expect(juntos?.throttle).toBeCloseTo(1, 6);
    // Los pedales: el freno derecho, pisado a medias, frena.
    expect(juntos?.brakes).toBe(true);
    // Y el timón, de los pedales en cuanto se pisan.
    const timon = junta.leer([
      mando(0, PALANCA, [0.6, -0.7, 0, 0]),
      mando(1, CUADRANTE, [-1, 1, 1]),
      mando(2, SAITEK_PEDALES, [-1, -1, 0.6]),
    ]).lectura;
    expect(timon?.rudder).toBeGreaterThan(0.5);
    expect(timon?.brakes).toBe(false);
  });

  it("y si se desconectan los pedales a mitad, el timón vuelve a quien lo dé", () => {
    const junta = new JuntaDeMandos();
    leerVeces(junta, quietos());
    junta.leer([mando(0, PALANCA, [0, 0, 0, 0]), mando(1, CUADRANTE, [1, 1, 1]), mando(2, SAITEK_PEDALES, [-1, -1, 0.6])]);
    // Sin los pedales: la palanca de consola da timón en su eje 2.
    const sin = junta.leer([mando(0, PALANCA, [0, 0, -0.9, 0]), mando(1, CUADRANTE, [1, 1, 1])]);
    expect(sin.lectura?.rudder).toBeLessThan(-0.8);
    expect(sin.lectura?.throttle).toBeCloseTo(0, 6);
    // Y si vuelven, empiezan de cero: aprenden otra vez, y no frenan entretanto.
    const vuelven = junta.leer([
      mando(0, PALANCA, [0, 0, -0.9, 0]),
      mando(1, CUADRANTE, [1, 1, 1]),
      mando(2, SAITEK_PEDALES, [1, 1, 0]),
    ]);
    expect(vuelven.lectura?.brakes).toBe(false);
    expect(vuelven.aparecen).toEqual([]);
  });

  it("sin ningún mando, nada; y al volver uno, se cuenta otra vez", () => {
    const junta = new JuntaDeMandos();
    junta.leer([mando(0, HOTAS, [0, 0, 0, 0, 0, 0, 1, 0, 0, 1.28])]);
    expect(junta.leer([]).lectura).toBeNull();
    expect(junta.leer([mando(0, HOTAS, [0, 0, 0, 0, 0, 0, 1, 0, 0, 1.28])]).aparecen).toEqual([
      "joystick",
    ]);
  });
});

describe("dos palancas: manda la que se está usando", () => {
  it("la que se mueve se queda con el alabeo y el cabeceo, y la otra quieta no se lo quita", () => {
    const junta = new JuntaDeMandos();
    const a = (x: number) => mando(0, "Xbox Wireless Controller", [x, 0, 0, 0], [], "standard");
    const b = (x: number) => mando(1, PALANCA, [x, 0, 0, 0]);
    junta.leer([a(0), b(0)]);
    // De salida, la primera.
    expect(junta.leer([a(0.5), b(0)]).lectura?.roll).toBeGreaterThan(0.3);
    // Se mueve la segunda: es suya.
    expect(junta.leer([a(0.5), b(-0.8)]).lectura?.roll).toBeLessThan(-0.7);
    // La primera sigue donde estaba: no se lo quita.
    expect(junta.leer([a(0.5), b(-0.8)]).lectura?.roll).toBeLessThan(-0.7);
    // Y en cuanto se mueve, vuelve a ser suya.
    expect(junta.leer([a(-0.6), b(-0.8)]).lectura?.roll).toBeLessThan(-0.4);
    expect(junta.leer([a(0.9), b(-0.8)]).lectura?.roll).toBeGreaterThan(0.8);
  });

  it("el timón es de quien lo movió, no del aparato que se usa: el giro del HOTAS no se lo quita a los pedales al alabear", () => {
    const junta = new JuntaDeMandos();
    const hotas = (roll: number, giro: number) =>
      mando(0, HOTAS, [roll, 0, 0, 0, 0, giro, 1, 0, 0, 1.28]);
    const pedales = (timon: number) => mando(1, SAITEK_PEDALES, [-1, -1, timon]);
    leerVeces(junta, [hotas(0, 0), pedales(0)]);
    // Se pisa el pedal derecho: el timón es de los pedales.
    expect(junta.leer([hotas(0, 0), pedales(0.7)]).lectura?.rudder).toBeGreaterThan(0.6);
    // Se alabea con la palanca sin torcer el mango: el timón sigue en los pedales.
    const alabeando = junta.leer([hotas(-0.9, 0), pedales(0.7)]).lectura;
    expect(alabeando?.roll).toBeLessThan(-0.8);
    expect(alabeando?.rudder).toBeGreaterThan(0.6);
  });

  it("unos pedales que se enchufan se quedan con el timón: no hay que pisar a fondo para quitárselo a la palanca", () => {
    const junta = new JuntaDeMandos();
    const palanca = mando(0, PALANCA, [0, 0, 0, 0]);
    leerVeces(junta, [palanca], 5);
    leerVeces(junta, [palanca, mando(1, SAITEK_PEDALES, [-1, -1, 0])]);
    // Un toque suave del pedal, menos de lo que hace falta para quitarle un mando a otro.
    const suave = junta.leer([palanca, mando(1, SAITEK_PEDALES, [-1, -1, 0.15])]).lectura;
    expect(suave?.rudder).toBeGreaterThan(0.1);
  });

  it("los botones, de cualquiera: el gatillo de uno frena aunque la palanca sea del otro", () => {
    const junta = new JuntaDeMandos();
    const l = junta.leer([
      mando(0, "Xbox Wireless Controller", [0, 0, 0, 0], [], "standard"),
      mando(1, HOTAS, [0, 0, 0, 0, 0, 0, 1, 0, 0, 1.28], [0, 6]),
    ]).lectura;
    expect(l?.brakes).toBe(true);
    expect(l?.tren).toBe(true);
  });

  it("el gatillo de gas de la consola, al soltarlo, deja el gas donde estaba", () => {
    const junta = new JuntaDeMandos();
    const consola = (gatillo: number) => ({
      ...mando(0, "Xbox Wireless Controller", [0, 0, 0, 0], [], "standard"),
      buttons: Array.from({ length: 17 }, (_, i) =>
        i === 7 ? { pressed: gatillo > 0.1, value: gatillo } : suelto,
      ),
    });
    junta.leer([consola(0)]);
    expect(junta.leer([consola(0.6)]).lectura?.throttle).toBeCloseTo(0.6, 6);
    expect(junta.leer([consola(0)]).lectura?.throttle).toBeUndefined();
  });
});

describe("del navegador al control del juego", () => {
  /*
   * El camino entero, con `navigator.getGamepads` de mentira: lo que fallaba
   * era `readGamepad`, que cogía el primero. Con la palanca en el 0, los
   * pedales no llegaban al timón ni el cuadrante al gas.
   */
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function conMandos(pads: () => readonly unknown[]): InputManager {
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal("navigator", { getGamepads: () => pads().map((p) => ({ connected: true, ...(p as object) })) });
    return new InputManager({ querySelector: () => null } as unknown as HTMLElement, {} as never);
  }

  it("la palanca, el gas del cuadrante y el timón de los pedales llegan los tres", () => {
    let timon = 0;
    let gas = 1;
    const input = conMandos(() => [
      mando(0, PALANCA, [0.6, 0, 0, 0]),
      mando(1, CUADRANTE, [gas, 1, 1]),
      mando(2, SAITEK_PEDALES, [-1, -1, timon]),
    ]);
    for (let i = 0; i < QUIETO + 2; i++) input.update(1 / 60);
    timon = 0.8;
    gas = -1;
    input.update(1 / 60);
    expect(input.pide.alabeo).toBeGreaterThan(0.5);
    expect(input.pide.timon).toBeGreaterThan(0.7);
    expect(input.controls.throttle).toBeCloseTo(1, 6);
    expect(input.ultimoMando).toBe("joystick");
  });

  it("la vibración se pide al mando que vibra, no a los pedales, y nada con el ajuste apagado", () => {
    const pedidas: string[] = [];
    const conMotores = {
      ...mando(0, "Xbox Wireless Controller", [0, 0, 0, 0], [], "standard"),
      vibrationActuator: {
        type: "dual-rumble",
        playEffect: () => {
          pedidas.push("consola");
          return Promise.resolve("complete");
        },
      },
    };
    const pedales = { ...mando(1, SAITEK_PEDALES, [-1, -1, 0]), vibrationActuator: null };
    const input = conMandos(() => [conMotores, pedales]);
    input.update(1 / 60);
    expect(input.hayMandoQueVibra()).toBe(true);
    input.vibrar({ fuerte: 0.5, debil: 0.5, ms: 100 });
    expect(pedidas).toEqual(["consola"]);
    input.ponerVibracion(false);
    input.vibrar({ fuerte: 0.5, debil: 0.5, ms: 100 });
    expect(pedidas).toEqual(["consola"]);
  });

  it("y sin mando que vibre, la fila del ajuste no tiene a quién mandar", () => {
    const input = conMandos(() => [mando(0, SAITEK_PEDALES, [-1, -1, 0])]);
    input.update(1 / 60);
    expect(input.hayMandoQueVibra()).toBe(false);
  });
});

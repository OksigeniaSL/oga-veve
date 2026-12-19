/**
 * **La toma por encima del peso máximo de aterrizaje** (#90, H178).
 *
 * Cuatro cosas: el peso máximo al aterrizar de cada avión que lo tiene por
 * debajo del de despegue, con su fuente en la ficha; el juez de la toma, más
 * estricto por encima de ese peso —de diez pies por segundo a seis, como pide
 * la 25.473— y el de siempre por debajo; el ejercicio, solo donde la toma
 * pesada existe; y su orden, del aviso de cabina a la vuelta.
 */
import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { AIRCRAFT, ARAI, ARASUNU, conMasa, JAZ_50, PANAMBI, PYKASU, TIJERETA, YVAGA } from "./aircraft";
import { ArcadeFlightModel } from "./arcade";
import { DURO_DE_TRANSPORTE, LandingWatcher, type Aterrizaje } from "./aterrizaje";
import { ejercicioPorId, ejerciciosPara } from "./ejercicios";
import { CoefficientFlightModel } from "./fdm";
import { DE_SU_CLASE } from "./ficha-tecnica";
import { cargaDelRegreso, masaSinCombustibleDeLaHoja } from "./hoja-de-carga";
import { Practica, type Lectura, type Suceso } from "./practica";
import { DURO_AL_PESO_DE_DESPEGUE, duroConElPeso, esTomaPesada, pesosDeLaToma, puedeVaciar } from "./toma-pesada";

const LIBRA = 0.45359237;
const PIE = 0.3048;

describe("el peso máximo al aterrizar de cada avión", () => {
  it("el de los que lo tienen por debajo del de despegue, con la cifra de su fuente", () => {
    const mlw = Object.fromEntries(Object.entries(DE_SU_CLASE).map(([id, c]) => [id, c.mlw ?? null]));
    expect(mlw).toEqual({
      "jaz-20": null,
      "jaz-25": null,
      "jaz-40": Math.round(4342 * LIBRA),
      "jaz-50": 5579,
      "jaz-60": Math.round(16765 * LIBRA),
      "jaz-90": 32800,
      "jaz-110": Math.round(425000 * LIBRA),
      "jaz-120": Math.round(564000 * LIBRA),
      "super-puma": null,
      // Con su clase desde la H295; el CR-3144 da un solo peso máximo, el de despegue.
      "uh-1h": null,
    });
    for (const [id, c] of Object.entries(DE_SU_CLASE))
      if (c.mlw !== undefined) expect(c.mlw, id).toBeLessThan(c.mtow!);
  });

  it("solo los de transporte tienen toma pesada; los de la norma 23, no", () => {
    expect(AIRCRAFT.filter((a) => pesosDeLaToma(a.id) !== null).map((a) => a.id)).toEqual([
      "jaz-90",
      "jaz-110",
      "jaz-120",
    ]);
    for (const a of [PYKASU, PANAMBI, JAZ_50, ARASUNU]) expect(pesosDeLaToma(a.id), a.id).toBeNull();
  });

  it("y vacían combustible el 787 y el 747; el E170 no", () => {
    expect(puedeVaciar(TIJERETA.id)).toBe(true);
    expect(puedeVaciar(YVAGA.id)).toBe(true);
    expect(puedeVaciar(ARAI.id)).toBe(false);
    expect(puedeVaciar(ARASUNU.id)).toBe(false);
  });
});

describe("el juez de la toma con el peso", () => {
  const e170 = pesosDeLaToma(ARAI.id)!;

  it("hasta el peso máximo al aterrizar, diez pies por segundo, como siempre", () => {
    expect(duroConElPeso(25000, e170)).toBe(DURO_DE_TRANSPORTE);
    expect(duroConElPeso(e170.aterrizaje, e170)).toBe(DURO_DE_TRANSPORTE);
    expect(esTomaPesada(e170.aterrizaje, e170)).toBe(false);
  });

  it("al de despegue, seis; en medio, la recta; y no baja de seis", () => {
    expect(duroConElPeso(e170.despegue, e170) / PIE).toBeCloseTo(6, 6);
    expect(duroConElPeso((e170.aterrizaje + e170.despegue) / 2, e170) / PIE).toBeCloseTo(8, 6);
    expect(duroConElPeso(e170.despegue + 5000, e170)).toBe(DURO_AL_PESO_DE_DESPEGUE);
    expect(esTomaPesada(e170.aterrizaje + 1, e170)).toBe(true);
  });

  it("sin toma pesada, el de siempre a cualquier peso", () => {
    expect(duroConElPeso(1e6, null)).toBe(DURO_DE_TRANSPORTE);
    expect(duroConElPeso(1e6, pesosDeLaToma(ARASUNU.id))).toBe(DURO_DE_TRANSPORTE);
  });

  it("lo pregunta el modelo con recogida, con la masa de ahora", () => {
    const m = new CoefficientFlightModel({ aircraft: ARAI, ground: () => 0 });
    m.reset({ position: new Vector3(0, 300, 0), heading: 0, airspeed: ARAI.approachSpeed });
    expect(m.limiteDeDuro()).toBe(DURO_DE_TRANSPORTE);
    m.ponerMasa(e170.despegue);
    expect(m.limiteDeDuro() / PIE).toBeCloseTo(6, 6);
    m.ponerMasa(e170.aterrizaje - 500);
    expect(m.limiteDeDuro()).toBe(DURO_DE_TRANSPORTE);
  });

  it("y el de los pequeños, sin recogida, sigue con el suyo", () => {
    const m = new ArcadeFlightModel({ aircraft: conMasa(ARAI, e170.despegue), ground: () => 0 });
    expect(m.limiteDeDuro()).toBe(6);
  });

  it("ocho pies por segundo: firme con el avión ligero, dura con el pesado", () => {
    const tocar = (duro: number): Aterrizaje => {
      const w = new LandingWatcher();
      w.update(false, 60, 0, false, true, 62, 4);
      w.update(true, 60, 8 * PIE, false, true, 62, 0.1, Infinity, true, false, false, duro);
      return w.update(true, 50, 0, false, true, 62, 2.5, Infinity, true, false, false, duro);
    };
    expect(tocar(duroConElPeso(30000, e170))).toBe("firme");
    expect(tocar(duroConElPeso(e170.despegue - 300, e170))).toBe("duro");
  });
});

describe("el ejercicio del regreso pesado", () => {
  it("de Taguató para arriba, y solo con los de toma pesada", () => {
    for (const peldano of ["taguato", "taguato-ruvicha"] as const)
      for (const a of AIRCRAFT) {
        const ofrece = ejerciciosPara(peldano, a).some((e) => e.id === "regreso-pesado");
        expect(ofrece, `${peldano} ${a.id}`).toBe(pesosDeLaToma(a.id) !== null);
      }
    for (const peldano of ["guyrami", "tuka"] as const)
      for (const a of AIRCRAFT)
        expect(ejerciciosPara(peldano, a).some((e) => e.id === "regreso-pesado"), `${peldano} ${a.id}`).toBe(false);
  });

  it("sale con la hoja llena: hasta su peso máximo al despegue, por encima del de aterrizar", () => {
    for (const a of [ARAI, TIJERETA, YVAGA]) {
      const c = cargaDelRegreso(a);
      const despegue = masaSinCombustibleDeLaHoja(a, c.pasajeros) + c.combustible;
      const p = pesosDeLaToma(a.id)!;
      expect(despegue, a.id).toBeCloseTo(p.despegue, 0);
      expect(despegue, a.id).toBeGreaterThan(p.aterrizaje);
    }
    expect(cargaDelRegreso(ARAI).pasajeros).toBe(78);
  });

  const SUBIENDO: Lectura = {
    enElSuelo: false,
    corriendo: false,
    enPista: false,
    indicada: 80,
    sobreElCampo: 250,
    vertical: 5,
    parado: false,
    percance: false,
    enFinal: false,
    tren: "dentro",
  };
  const durante = (p: Practica, l: Lectura, segundos: number): Suceso[] => {
    const todo: Suceso[] = [];
    for (let i = 0; i < segundos * 10; i++) todo.push(...p.paso(l, 0.1));
    return todo;
  };

  it("en su orden: el aviso de cabina, PAN PAN, por qué suave, la toma, y parado, la vuelta", () => {
    const p = new Practica(ejercicioPorId("regreso-pesado")!, ARAI, { v1: 70, vr: 75 });
    const todo: Suceso[] = [];
    todo.push(...durante(p, { ...SUBIENDO, enElSuelo: true, corriendo: true, sobreElCampo: 0, vertical: 0, enPista: true }, 1));
    todo.push(...durante(p, { ...SUBIENDO, sobreElCampo: 100 }, 2));
    expect(todo.map((s) => s.que)).toEqual(["presentar"]);
    todo.push(...durante(p, SUBIENDO, 30));
    todo.push(...durante(p, { ...SUBIENDO, vertical: -4, enFinal: true }, 5));
    todo.push(...durante(p, { ...SUBIENDO, enElSuelo: true, enPista: true, sobreElCampo: 0, vertical: 0 }, 2));
    todo.push(...durante(p, { ...SUBIENDO, enElSuelo: true, enPista: true, sobreElCampo: 0, vertical: 0, parado: true }, 1));
    expect(todo.map((s) => s.que)).toEqual(["presentar", "fallo", "declarar", "pesado", "bomberos", "toma", "cerrar"]);
    expect(todo.find((s) => s.que === "fallo")).toMatchObject({ averia: "pasajero", motor: null });
    // Alguien a bordo necesita ayuda y el avión está bien: urgencia, no socorro.
    expect(todo.find((s) => s.que === "declarar")).toEqual({ que: "declarar", socorro: "panpan" });
    expect(todo.at(-1)).toEqual({ que: "cerrar", como: "vuelta" });
    expect(p.declaradaYa).toBe(true);
  });
});

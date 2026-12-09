/**
 * **El guion de la sesión de simulador** (#90, ADR 0014, enmienda H238): qué
 * guiones caben en cada avión, que la semilla lo repite, que las averías van
 * una detrás de otra y nunca a la vez, y que el tiempo se puede volar.
 */

import { describe, expect, it } from "vitest";
import { AIRCRAFT, ARAI, PANAMBI, YVAGA } from "./aircraft";
import { ejercicioPorId } from "./ejercicios";
import { conSuGuion, elegirGuion, GUIONES, guionesPara, tiempoDelGuion, TRAS_EL_AVISO } from "./guion-del-simulador";
import { limitesDe, parteDe } from "./parte-de-salida";
import { ALTURA_PARA_ASEGURAR, Practica, type Lectura, type Suceso } from "./practica";
import type { Meteo } from "../world/meteo";

const SUBIENDO: Lectura = {
  enElSuelo: false,
  corriendo: false,
  enPista: false,
  indicada: 140,
  sobreElCampo: 250,
  vertical: 5,
  parado: false,
  percance: false,
  enFinal: false,
  tren: "dentro",
};
const EN_TIERRA: Lectura = { ...SUBIENDO, enElSuelo: true, enPista: true, sobreElCampo: 0, vertical: 0 };

const durante = (p: Practica, l: Lectura, segundos: number): Suceso[] => {
  const todo: Suceso[] = [];
  for (let i = 0; i < segundos * 10; i++) todo.push(...p.paso(l, 0.1));
  return todo;
};

/** Subiendo con altura, paso a paso, hasta que se avisa a la torre del ave. */
const hastaLaTorre = (p: Practica, todo: Suceso[]): void => {
  for (let i = 0; i < 600 && !todo.some((s) => s.que === "volver"); i++)
    todo.push(...p.paso({ ...SUBIENDO, sobreElCampo: ALTURA_PARA_ASEGURAR + 10 }, 0.1));
};

const guionPuesto = (id: string, avion = ARAI): Practica => {
  const guion = GUIONES.find((g) => g.id === id)!;
  return new Practica(conSuGuion(ejercicioPorId("simulador")!, guion), avion, { v1: 70, vr: 75 }, () => 0.2);
};

describe("el guion de la sesión de simulador", () => {
  it("cada guion, solo en el avión que tiene sus averías; y el de dos, en los de transporte", () => {
    for (const a of AIRCRAFT) {
      const ids = guionesPara(a).map((g) => g.id);
      if (a.motores < 2) expect(ids, a.id).toEqual([]);
      else expect(ids, a.id).toContain("abortado");
    }
    expect(guionesPara(ARAI).map((g) => g.id)).toContain("parabrisas-y-motor");
    expect(guionesPara(YVAGA).map((g) => g.id)).toContain("parabrisas-y-motor");
    // El bimotor de pistón: ni V1 ni el cristal ensayado.
    expect(guionesPara(PANAMBI).map((g) => g.id)).toEqual(["abortado", "motor-en-la-subida"]);
    // Dos averías como mucho: la fuente pide un complejo por bloque, y sencillo.
    for (const g of GUIONES) expect(g.averias.length).toBeLessThanOrEqual(2);
  });

  it("la misma semilla da el mismo guion, y el pedido manda si cabe", () => {
    for (let s = 0; s < 20; s++) expect(elegirGuion(ARAI, s)).toBe(elegirGuion(ARAI, s));
    const vistos = new Set(Array.from({ length: 8 }, (_, s) => elegirGuion(ARAI, s)?.id));
    expect(vistos.size).toBe(guionesPara(ARAI).length);
    expect(elegirGuion(ARAI, 3, "parabrisas-y-motor")?.id).toBe("parabrisas-y-motor");
    // Pedido uno que no le cabe, se sortea entre los suyos.
    expect(elegirGuion(PANAMBI, 0, "parabrisas-y-motor")?.id).not.toBe("parabrisas-y-motor");
    expect(conSuGuion(ejercicioPorId("simulador")!, null)).toBe(ejercicioPorId("simulador"));
  });

  it("el parabrisas y después el motor: de a uno, nunca a la vez, y el motor de vuelta y antes de la final", () => {
    const p = guionPuesto("parabrisas-y-motor");
    expect(p.averia.que).toBe("parabrisas");
    const todo: Suceso[] = [];
    todo.push(...durante(p, { ...EN_TIERRA, corriendo: true }, 1));
    todo.push(...durante(p, { ...SUBIENDO, sobreElCampo: 50 }, 2));
    hastaLaTorre(p, todo);
    expect(todo.map((s) => s.que)).toEqual(["presentar", "fallo", "lista", "volver"]);
    expect(p.motorParado).toBeNull();
    // Hasta que pasa su rato desde el aviso a la torre, nada más.
    const hasta = durante(p, SUBIENDO, TRAS_EL_AVISO - 1);
    expect(hasta).toEqual([]);
    const motor = durante(p, SUBIENDO, 2);
    expect(motor).toHaveLength(1);
    expect(motor[0]).toMatchObject({ que: "fallo", averia: "motor", parar: false, enElSuelo: false });
    expect(p.averia.que).toBe("motor");
    expect(p.eslabonDelGuion).toBe(1);
    expect(p.motorParado).not.toBeNull();
    // El cristal sigue rajado aunque ya falle otra cosa.
    expect(p.parabrisasRajado).toBe(true);
    // Y el motor, con su procedimiento entero: asegurar y declarar, uno detrás de otro.
    const despues = durante(p, SUBIENDO, 20);
    expect(despues.map((s) => s.que)).toEqual(["asegurar", "declarar"]);
    expect(despues[1]).toMatchObject({ que: "declarar", socorro: "mayday" });
    const toma = [...durante(p, { ...SUBIENDO, vertical: -4, enFinal: true }, 5), ...durante(p, { ...EN_TIERRA, parado: true }, 2)];
    expect(toma.map((s) => s.que)).toEqual(["bomberos", "cerrar"]);
    expect(p.cierre).toBe("vuelta");
  });

  it("ningún paso trae dos fallos a la vez", () => {
    const p = guionPuesto("parabrisas-y-motor");
    const lecturas: Lectura[] = [
      { ...EN_TIERRA, corriendo: true },
      { ...SUBIENDO, sobreElCampo: 50 },
      { ...SUBIENDO, sobreElCampo: 200 },
    ];
    for (const l of lecturas)
      for (let i = 0; i < 1200; i++) {
        const s = p.paso(l, 0.1);
        expect(s.filter((x) => x.que === "fallo").length).toBeLessThanOrEqual(1);
        // Y el motor no llega en el mismo paso que lo que dice la torre del ave.
        if (s.some((x) => x.que === "fallo" && x.averia === "motor")) expect(s).toHaveLength(1);
      }
    expect(p.eslabonDelGuion).toBe(1);
  });

  it("si ya está en la final cuando le tocaría, el motor no falla: se acaba con lo que hubo", () => {
    const p = guionPuesto("parabrisas-y-motor");
    durante(p, { ...EN_TIERRA, corriendo: true }, 1);
    durante(p, { ...SUBIENDO, sobreElCampo: 50 }, 2);
    hastaLaTorre(p, []);
    const final = durante(p, { ...SUBIENDO, vertical: -4, enFinal: true }, TRAS_EL_AVISO + 10);
    expect(final.some((s) => s.que === "fallo")).toBe(false);
    const fin = durante(p, { ...EN_TIERRA, parado: true }, 2);
    expect(fin.map((s) => s.que)).toEqual(["cerrar"]);
    expect(p.cierre).toBe("vuelta");
    expect(p.eslabonDelGuion).toBe(0);
  });

  it("un guion de una sola avería y parar a tiempo: se acaba ahí, y está bien", () => {
    const p = guionPuesto("abortado");
    const todo = [
      ...durante(p, { ...EN_TIERRA, corriendo: true, indicada: 60 }, 1),
      ...durante(p, { ...EN_TIERRA, indicada: 20 }, 2),
      ...durante(p, { ...EN_TIERRA, indicada: 0, parado: true }, 2),
    ];
    expect(todo.map((s) => s.que)).toEqual(["presentar", "fallo", "bomberos", "cerrar"]);
    expect(p.cierre).toBe("parado");
  });

  it("al repetir, el mismo guion desde el principio", () => {
    const p = guionPuesto("parabrisas-y-motor");
    durante(p, { ...EN_TIERRA, corriendo: true }, 1);
    durante(p, { ...SUBIENDO, sobreElCampo: 200 }, 60);
    expect(p.eslabonDelGuion).toBe(1);
    p.reiniciar();
    expect(p.eslabonDelGuion).toBe(0);
    expect(p.averia.que).toBe("parabrisas");
    expect(p.parabrisasRajado).toBe(false);
  });

  it("el tiempo del guion se puede volar en cada avión: dentro de sus mínimos y de su cruzado", () => {
    const sitios: Meteo[] = [
      { vientoDe: 40, vientoKt: 18, qnh: 1018, temp: 22, techoM: 900, visibilidadM: 10000, lluvia: "nada", fuerzaDeLluvia: 0, fuente: "defecto" },
      { vientoDe: 0, vientoKt: 6, qnh: 1012, temp: 28, techoM: null, visibilidadM: 10000, lluvia: "nada", fuerzaDeLluvia: 0, fuente: "defecto" },
      { vientoDe: null, vientoKt: 0, qnh: 1013, temp: 20, techoM: null, visibilidadM: 10000, lluvia: "nada", fuerzaDeLluvia: 0, fuente: "defecto" },
    ];
    for (const a of AIRCRAFT.filter((x) => x.motores > 1))
      for (const deCasa of sitios)
        for (const rumbo of [120, 30, 90]) {
          const limites = limitesDe(a);
          const m = tiempoDelGuion(deCasa, limites, rumbo);
          const parte = parteDe({ oaci: "XXXX", pista: null, rumbo, meteo: m }, "salida", limites);
          const yaCruzaba = parteDe({ oaci: "XXXX", pista: null, rumbo, meteo: deCasa }, "salida", limites).pasa;
          if (!yaCruzaba.includes("cruzado")) expect(parte.pasa, `${a.id} ${rumbo}`).toEqual([]);
          expect(m.techoM).not.toBeNull();
          expect(m.lluvia).toBe("llovizna");
          // Rachas solo si las rachas suben algo y no pasan del ochenta por ciento.
          if (m.rachaKt !== undefined) {
            expect(m.rachaKt).toBeGreaterThan(m.vientoKt);
            expect(parte.cruzadoKt).toBeLessThanOrEqual(limites.cruzadoKt * 0.8 + 1e-9);
          }
        }
  });
});

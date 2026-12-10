/**
 * **Un ave contra el parabrisas** (#90, ADR 0014, enmienda H227): dónde se
 * ofrece, el orden del procedimiento y la marca del cristal.
 */

import { describe, expect, it } from "vitest";
import { AIRCRAFT, ARAI } from "./aircraft";
import { ejercicioPorId, ejerciciosPara, esAvisado } from "./ejercicios";
import { DE_SU_CLASE } from "./ficha-tecnica";
import { ALTURA_PARA_ASEGURAR, ANTES_DE_LA_LISTA, Practica, type Lectura, type Suceso } from "./practica";
import { crearAveEnElParabrisas, GOLPE, grietaEnEstrella, LADO, PLANO, rayasDeLaMancha } from "../world/ave-en-el-parabrisas";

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

/** Un azar que se repite: la misma grieta cada vez. */
const semilla = (n: number) => (): number => {
  n = (n * 16807) % 2147483647;
  return n / 2147483647;
};

describe("el ejercicio del ave contra el parabrisas", () => {
  it("de Taguató para arriba, y solo en los de transporte, que son los que lo ensayan", () => {
    const ofrecidos: string[] = [];
    for (const peldano of ["taguato", "taguato-ruvicha"] as const)
      for (const a of AIRCRAFT) {
        const ofrece = ejerciciosPara(peldano, a).some((e) => e.id === "parabrisas");
        expect(ofrece, `${peldano} ${a.id}`).toBe(DE_SU_CLASE[a.id]?.deTransporte === true);
        if (ofrece && peldano === "taguato") ofrecidos.push(a.id);
      }
    for (const peldano of ["guyrami", "tuka"] as const)
      for (const a of AIRCRAFT)
        expect(ejerciciosPara(peldano, a).some((e) => e.id === "parabrisas"), `${peldano} ${a.id}`).toBe(false);
    // La avioneta no: su parabrisas no tiene ese ensayo.
    expect(ofrecidos).not.toContain("jaz-20");
    expect(ofrecidos).toContain("jaz-90");
  });

  it("se cuenta antes de empezar, y llega subiendo cerca del campo", () => {
    const e = ejercicioPorId("parabrisas")!;
    expect(esAvisado(e)).toBe(true);
    expect(e.leccion).toBe("vuelta");
    const cuando = e.averias[0]!.cuando;
    expect(cuando.en).toBe("subida");
    // Por debajo de los quinientos pies, donde son la mayoría (FCTM del 737 NG, p. 8.19).
    if (cuando.en === "subida") expect(cuando.metros).toBeLessThan(500 * 0.3048);
  });

  it("en su orden: el golpe, la raja mirada con altura, el aviso a la torre y la vuelta; sin declarar", () => {
    const p = new Practica(ejercicioPorId("parabrisas")!, ARAI, { v1: 70, vr: 75 });
    const todo: Suceso[] = [];
    todo.push(...durante(p, { ...SUBIENDO, enElSuelo: true, corriendo: true, sobreElCampo: 0, vertical: 0, enPista: true }, 1));
    todo.push(...durante(p, { ...SUBIENDO, sobreElCampo: 50 }, 2));
    expect(todo.map((s) => s.que)).toEqual(["presentar"]);
    // El golpe a cien metros; y por debajo de los cuatrocientos pies, se vuela y nada más.
    todo.push(...durante(p, { ...SUBIENDO, sobreElCampo: ALTURA_PARA_ASEGURAR - 2 }, ANTES_DE_LA_LISTA + 6));
    expect(todo.map((s) => s.que)).toEqual(["presentar", "fallo"]);
    expect(todo.find((s) => s.que === "fallo")).toMatchObject({ averia: "parabrisas", motor: null });
    expect(p.motorParado).toBeNull();
    // Con altura y el avión sujeto, la raja; y después, la torre.
    todo.push(...durante(p, SUBIENDO, 30));
    todo.push(...durante(p, { ...SUBIENDO, vertical: -4, enFinal: true }, 5));
    todo.push(...durante(p, { ...SUBIENDO, enElSuelo: true, enPista: true, sobreElCampo: 0, vertical: 0 }, 2));
    todo.push(...durante(p, { ...SUBIENDO, enElSuelo: true, enPista: true, sobreElCampo: 0, vertical: 0, parado: true }, 1));
    expect(todo.map((s) => s.que)).toEqual(["presentar", "fallo", "lista", "volver", "cerrar"]);
    expect(todo.at(-1)).toEqual({ que: "cerrar", como: "vuelta" });
    // El avión vuela igual y el cristal aguanta: ni MAYDAY ni PAN PAN, ni bomberos.
    expect(p.declaradaYa).toBe(false);
    expect(p.listaDelParabrisasHecha).toBe(true);
    // Y cuándo, en el reloj del juego, que es lo que mira el banco: no antes de su plazo.
    expect(p.segundosHastaLaLista).toBeGreaterThanOrEqual(ANTES_DE_LA_LISTA);
  });

  it("con el avión ladeado, la raja espera a que vaya sujeto", () => {
    const p = new Practica(ejercicioPorId("parabrisas")!, ARAI, { v1: 70, vr: 75 });
    durante(p, { ...SUBIENDO, enElSuelo: true, corriendo: true, sobreElCampo: 0, vertical: 0, enPista: true }, 1);
    const ladeado = durante(p, { ...SUBIENDO, alabeo: 0.6 }, ANTES_DE_LA_LISTA + 4);
    expect(ladeado.map((s) => s.que)).toEqual(["fallo"]);
    expect(durante(p, { ...SUBIENDO, alabeo: 0.1 }, 1).map((s) => s.que)).toEqual(["lista"]);
  });

  it("un vuelo nuevo vuelve a empezar", () => {
    const p = new Practica(ejercicioPorId("parabrisas")!, ARAI, { v1: 70, vr: 75 });
    durante(p, { ...SUBIENDO, enElSuelo: true, corriendo: true, sobreElCampo: 0, vertical: 0, enPista: true }, 1);
    durante(p, SUBIENDO, 40);
    expect(p.listaDelParabrisasHecha).toBe(true);
    p.reiniciar();
    expect(p.fase).toBe("armada");
    expect(p.segundosHastaLaLista).toBeNull();
    expect(p.listaDelParabrisasHecha).toBe(false);
  });
});

describe("la marca del ave en el cristal", () => {
  it("la grieta sale del golpe en estrella y no se sale de su cuadrado", () => {
    const { rayos, arcos } = grietaEnEstrella(semilla(7));
    expect(rayos.length).toBeGreaterThanOrEqual(18);
    // La mitad de los tramos empiezan en el golpe.
    expect(rayos.filter((r) => r.x0 === 0 && r.y0 === 0).length).toBe(rayos.length / 2);
    for (const t of [...rayos, ...arcos])
      for (const v of [t.x0, t.y0, t.x1, t.y1]) expect(Math.abs(v)).toBeLessThan(0.5);
    // Hacia todos los lados: hay rayos arriba, abajo, a la izquierda y a la derecha.
    const fin = rayos.filter((r) => r.x0 === 0 && r.y0 === 0);
    expect(fin.some((r) => r.y1 > 0.08)).toBe(true);
    expect(fin.some((r) => r.y1 < -0.08)).toBe(true);
    expect(fin.some((r) => r.x1 > 0.08)).toBe(true);
    expect(fin.some((r) => r.x1 < -0.08)).toBe(true);
  });

  it("la mancha se la lleva el aire hacia arriba, como el agua", () => {
    for (const r of rayasDeLaMancha(semilla(3))) {
      expect(r.y1).toBeGreaterThan(r.y0 + 0.1);
      expect(Math.abs(r.x1)).toBeLessThan(0.5);
      expect(r.y1).toBeLessThan(0.5);
    }
  });

  it("delante de quien vuela, fuera de por donde se ve la pista y sin taparle el cristal entero", () => {
    const grados = (m: number): number => (Math.atan2(m, PLANO) * 180) / Math.PI;
    // A la derecha del morro, sin llegar al montante de en medio, que va a unos treinta grados.
    expect(grados(GOLPE.x)).toBeGreaterThan(8);
    expect(grados(GOLPE.x) + grados(LADO / 2)).toBeLessThan(30);
    // Y lo de delante, libre: el borde de la marca no llega a la línea del morro, que es por donde se ve la pista.
    expect(grados(GOLPE.x) - grados(LADO / 2)).toBeGreaterThan(0);
    // Cerca de la altura del morro, por encima de la visera.
    expect(grados(GOLPE.y)).toBeGreaterThan(-6);
    expect(grados(GOLPE.y)).toBeLessThan(2);
    // Unos veinte grados de lado: un trozo, no el cristal.
    expect(grados(LADO / 2) * 2).toBeGreaterThan(15);
    expect(grados(LADO / 2) * 2).toBeLessThan(25);
  });

  it("solo se ve desde dentro, puesta, y atada al avión", () => {
    const m = crearAveEnElParabrisas(semilla(1));
    m.paso({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, true);
    expect(m.grupo.visible).toBe(false);
    m.poner();
    expect(m.puesta).toBe(true);
    // Sin `document` no hay lienzo que pintar, y no se enseña un cuadrado vacío.
    m.paso({ x: 1, y: 2, z: 3 }, { x: 0, y: 0, z: 0, w: 1 }, true);
    expect(m.grupo.visible).toBe(typeof document !== "undefined");
    m.paso({ x: 1, y: 2, z: 3 }, { x: 0, y: 0, z: 0, w: 1 }, false);
    expect(m.grupo.visible).toBe(false);
    m.quitar();
    expect(m.puesta).toBe(false);
    m.dispose();
  });
});

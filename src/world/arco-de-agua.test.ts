/**
 * Dónde va el arco de agua (#143): los camiones respecto a la calle —fuera de
 * su zona libre, uno a cada lado y mirando al eje—, el sitio en la raya del
 * puesto y la altura a la que se encuentra el agua.
 */

import { describe, expect, it } from "vitest";

import { LARGO_DEL_CAMION, monitorDe } from "./bomberos";
import {
  altoDelArco,
  camionesDelArco,
  chorrosDelArco,
  mitadDeLaZonaLibre,
  sitioEnLaRaya,
  type PistaDelArco,
} from "./arco-de-agua";

const llano = (): number => 0;
const PIE = 0.3048;

/** Lo que un punto queda a la derecha (+) o a la izquierda (−) del eje que va con `rumbo` por `c`. */
const deLado = (p: { x: number; z: number }, c: { x: number; z: number }, rumbo: number): number =>
  (p.x - c.x) * Math.cos(rumbo) + (p.z - c.z) * Math.sin(rumbo);
/** Y cuánto por delante. */
const porDelante = (p: { x: number; z: number }, c: { x: number; z: number }, rumbo: number): number =>
  (p.x - c.x) * Math.sin(rumbo) - (p.z - c.z) * Math.cos(rumbo);

describe("la zona libre de la calle, la de la FAA por grupo de diseño", () => {
  it("la mitad de 89, 131, 186, 259, 320 y 386 pies", () => {
    expect(mitadDeLaZonaLibre(11)).toBeCloseTo(44.5 * PIE, 3); // una avioneta, grupo I
    expect(mitadDeLaZonaLibre(17.6)).toBeCloseTo(65.5 * PIE, 3); // un King Air, grupo II
    expect(mitadDeLaZonaLibre(35.8)).toBeCloseTo(93 * PIE, 3); // un A320, grupo III
    expect(mitadDeLaZonaLibre(47.6)).toBeCloseTo(129.5 * PIE, 3); // un 767, grupo IV
    expect(mitadDeLaZonaLibre(64.4)).toBeCloseTo(160 * PIE, 3); // un 747, grupo V
    expect(mitadDeLaZonaLibre(79.8)).toBeCloseTo(193 * PIE, 3); // un A380, grupo VI
  });

  it("siempre más que media envergadura: el ala no toca el camión", () => {
    for (const env of [8, 11, 14.9, 15, 20, 23.9, 30, 35.9, 40, 51.9, 60, 64.9, 70, 79.9])
      expect(mitadDeLaZonaLibre(env)).toBeGreaterThan(env / 2 + 5);
  });
});

describe("los camiones, respecto a la calle", () => {
  const centro = { x: 100, z: -200 };
  const rumbo = (60 * Math.PI) / 180;

  it("dos: uno a cada lado, fuera de la zona libre y mirando al eje", () => {
    const env = 35.8;
    const [a, b] = camionesDelArco(centro, rumbo, env, 2, llano);
    expect(a && b).toBeTruthy();
    const ladoA = deLado(a!, centro, rumbo);
    const ladoB = deLado(b!, centro, rumbo);
    expect(Math.sign(ladoA)).toBe(-Math.sign(ladoB));
    for (const c of [a!, b!]) {
      // A la altura del arco, ni delante ni detrás.
      expect(Math.abs(porDelante(c, centro, rumbo))).toBeLessThan(1e-6);
      // El morro, que es lo más cerca del eje, fuera de la zona libre.
      const morro = Math.abs(deLado(c, centro, rumbo)) - LARGO_DEL_CAMION / 2;
      expect(morro).toBeGreaterThan(mitadDeLaZonaLibre(env));
      expect(morro).toBeLessThan(mitadDeLaZonaLibre(env) + 3);
      // Mirando al eje: el morro apunta al centro.
      const haciaElCentro = Math.atan2(centro.x - c.x, -(centro.z - c.z));
      expect(Math.abs(Math.sin(c.rumbo - haciaElCentro))).toBeLessThan(1e-9);
      expect(Math.cos(c.rumbo - haciaElCentro)).toBeGreaterThan(0);
    }
  });

  it("uno solo, donde la categoría da uno: en el lado más lejos de la pista", () => {
    // La pista corre paralela a la calle, a ciento ochenta metros a su izquierda.
    const pista: PistaDelArco = {
      x: centro.x - Math.cos(rumbo) * 180,
      z: centro.z - Math.sin(rumbo) * 180,
      heading: 60,
      width: 45,
      length: 3000,
    };
    const [solo, ...mas] = camionesDelArco(centro, rumbo, 27, 1, llano, pista);
    expect(mas).toEqual([]);
    expect(deLado(solo!, centro, rumbo)).toBeGreaterThan(0);
  });

  it("ninguno donde no hay bomberos", () => {
    expect(camionesDelArco(centro, rumbo, 27, 0, llano)).toEqual([]);
  });
});

describe("el agua", () => {
  it("se encuentra arriba, encima del eje y por encima de la cola", () => {
    for (const env of [11, 27, 35.8, 64.4]) {
      const centro = { x: 0, z: 0 };
      const sitio = { ...centro, rumbo: 0, camiones: camionesDelArco(centro, 0, env, 2, llano) };
      const chorros = chorrosDelArco(sitio, env, llano);
      expect(chorros).toHaveLength(2);
      for (const c of chorros) {
        // A mitad del recorrido, sobre el eje de la calle.
        const mitad = { x: (c.de.x + c.a.x) / 2, z: (c.de.z + c.a.z) / 2 };
        expect(Math.hypot(mitad.x, mitad.z)).toBeLessThan(1e-6);
        expect((c.de.y + c.a.y) / 2 + c.sube).toBeCloseTo(altoDelArco(env), 6);
        // Y la cola de un avión de línea mide un tercio de su envergadura: ocho metros de holgura.
        expect(altoDelArco(env)).toBeGreaterThanOrEqual(env / 3 + 7.5);
        // Del monitor del techo, y al otro lado: un tiro que da un monitor de techo.
        const tiro = Math.hypot(c.a.x - c.de.x, c.a.z - c.de.z);
        expect(tiro).toBeGreaterThan(2 * mitadDeLaZonaLibre(env));
        expect(tiro).toBeLessThan(140);
      }
      // Los dos chorros se cruzan: cada uno cae donde sale el otro.
      expect(Math.hypot(chorros[0]!.a.x - chorros[1]!.de.x, chorros[0]!.a.z - chorros[1]!.de.z)).toBeLessThan(1e-6);
    }
  });

  it("sale del monitor del techo del camión", () => {
    const [c] = camionesDelArco({ x: 0, z: 0 }, 0, 30, 1, llano);
    const sitio = { x: 0, z: 0, rumbo: 0, camiones: [c!] };
    const [chorro] = chorrosDelArco(sitio, 30, llano);
    expect(chorro!.de).toEqual(monitorDe(c!));
    expect(chorro!.de.y).toBeGreaterThan(3.5);
  });
});

describe("el sitio en la raya del puesto", () => {
  // Una raya en L: cuatrocientos metros al este por la calle y cien al norte hasta el puesto.
  const raya: [number, number][] = [];
  for (let x = 0; x <= 400; x += 20) raya.push([x, 0]);
  for (let z = -20; z >= -100; z -= 20) raya.push([400, z]);

  it("en el tramo recto, lo más cerca del puesto, sin entrar en la curva", () => {
    const sitio = sitioEnLaRaya(raya, 35.8, 2, llano);
    expect(sitio).not.toBeNull();
    // En la calle este-oeste, con el avión rodando al este.
    expect(sitio!.z).toBeCloseTo(0, 6);
    expect(Math.sin(sitio!.rumbo)).toBeCloseTo(1, 6);
    // Con treinta y cinco metros rectos por delante antes de la esquina.
    expect(sitio!.x).toBeLessThanOrEqual(400 - 35);
    expect(sitio!.x).toBeGreaterThan(300);
    expect(sitio!.camiones).toHaveLength(2);
  });

  it("y no encima de la pista ni con un camión en ella", () => {
    // La pista, cruzando la calle en x = 340.
    const pista: PistaDelArco = { x: 340, z: 0, heading: 0, width: 45, length: 3000 };
    const sitio = sitioEnLaRaya(raya, 35.8, 2, llano, pista);
    expect(sitio).not.toBeNull();
    expect(Math.abs(sitio!.x - 340)).toBeGreaterThanOrEqual(45 / 2 + 40);
    for (const c of sitio!.camiones) expect(Math.abs(c.x - 340)).toBeGreaterThanOrEqual(45 / 2 + 40);
  });

  it("ninguno en una raya corta o toda en curva", () => {
    expect(sitioEnLaRaya([[0, 0], [150, 0]], 35.8, 2, llano)).toBeNull();
    const curva: [number, number][] = [];
    for (let a = 0; a <= Math.PI * 1.5; a += Math.PI / 60) curva.push([120 * Math.cos(a), 120 * Math.sin(a)]);
    expect(sitioEnLaRaya(curva, 35.8, 2, llano)).toBeNull();
  });

  it("ni sin camiones", () => {
    expect(sitioEnLaRaya(raya, 35.8, 0, llano)).toBeNull();
  });
});

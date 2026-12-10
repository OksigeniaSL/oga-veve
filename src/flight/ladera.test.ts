/**
 * **El aire de la ladera** (#35): el viento sube por barlovento y baja por
 * sotavento como dice la teoría lineal del flujo sobre una colina, se apaga
 * con la altura, y sin relieve no hay nada; y las brisas suben por la ladera
 * con sol, bajan de noche y se callan cuando el parte sopla.
 */
import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { aircraftById } from "./aircraft";
import { CoefficientFlightModel } from "./fdm";
import { neutralControls } from "./model";
import { TAGUATO } from "./tiers";
import { bankAngleOf } from "../ui/actitud";
import { FRANJA_DEL_BORDE, Terrain } from "../world/terrain";
import { VALLE_CORDILLERA, type Scenario } from "../world/scenarios";
import {
  AireDeLaLadera,
  ANILLOS_DEL_ALISADO,
  BRISA_DE_DIA,
  BRISA_DE_NOCHE,
  brisaDeLadera,
  CHORRO_DE_DIA,
  CHORRO_DE_NOCHE,
  formaDePrandtl,
  frioDelSuelo,
  PENDIENTE_MAXIMA,
  pendienteAlisada,
  subidaDeLadera,
} from "./ladera";

/** La cresta de Agnesi, norte-sur, de 300 m de alto y un kilómetro de semianchura. */
const H = 300;
const A = 1000;
const cresta = (x: number): number => (H * A * A) / (x * x + A * A);
/** Del oeste al este, diez metros por segundo: de cara a la ladera oeste. */
const U = 10;

/**
 * La solución analítica: el desplazamiento de las líneas de corriente es la
 * misma cresta, ensanchada en `z` y rebajada en `a/(a + z)`, y la subida es
 * `U·∂η/∂x`.
 */
function analitica(x: number, z: number): number {
  const b = A + z;
  return U * ((-2 * H * A * b * x) / (x * x + b * b) ** 2);
}

function subidaAqui(x: number, alto: number): number {
  const g = pendienteAlisada((px) => cresta(px), x, 0, alto, { x: 0, z: 0 });
  return subidaDeLadera(g, U, 0);
}

describe("el viento de ladera", () => {
  it("da la solución de la teoría lineal sobre la cresta de Agnesi", () => {
    for (const z of [20, 100, 300, 1000])
      for (const x of [-1000, -577, -300, 300, 577, 1000]) {
        const w = subidaAqui(x, z);
        const ref = analitica(x, z);
        expect(Math.abs(w - ref)).toBeLessThan(0.05 * Math.abs(ref) + 0.03);
      }
  });

  it("sube por barlovento, baja por sotavento y no sube encima de la cresta", () => {
    expect(subidaAqui(-600, 100)).toBeGreaterThan(1.5);
    expect(subidaAqui(600, 100)).toBeLessThan(-1.5);
    expect(Math.abs(subidaAqui(0, 100))).toBeLessThan(0.01);
  });

  it("se apaga con la altura como (a/(a + z))², y lo más fuerte se aleja hacia barlovento", () => {
    const maximo = (z: number): { w: number; x: number } => {
      let mejor = { w: 0, x: 0 };
      for (let x = -4000; x <= 0; x += 25) {
        const w = subidaAqui(x, z);
        if (w > mejor.w) mejor = { w, x };
      }
      return mejor;
    };
    const abajo = maximo(50);
    // La pendiente más fuerte de la cresta, (3√3/8)·H/a, por el viento.
    const enElSuelo = ((3 * Math.sqrt(3)) / 8) * (H / A) * U;
    for (const z of [50, 500, 1000, 2000]) {
      const m = maximo(z);
      expect(m.w / (enElSuelo * (A / (A + z)) ** 2)).toBeGreaterThan(0.93);
      expect(m.w / (enElSuelo * (A / (A + z)) ** 2)).toBeLessThan(1.07);
      // El máximo está a (a + z)/√3 por delante de la cresta. Arriba la curva
      // es tan plana que su sitio no se puede leer con veinticinco metros de paso.
      if (z <= 1000) expect(Math.abs(m.x + (A + z) / Math.sqrt(3))).toBeLessThan(0.1 * (A + z));
    }
    expect(maximo(3000).w).toBeLessThan(0.1 * abajo.w);
  });

  it("se apaga con la distancia a la ladera", () => {
    expect(subidaAqui(-8000, 100)).toBeLessThan(0.05 * subidaAqui(-600, 100));
  });

  it("sin relieve, sin viento o con el viento a lo largo de la cresta, nada", () => {
    const llano = pendienteAlisada(() => 640, 123, 456, 200, { x: 0, z: 0 });
    expect(subidaDeLadera(llano, U, 3)).toBe(0);
    const g = pendienteAlisada((x) => cresta(x), -600, 0, 100, { x: 0, z: 0 });
    expect(subidaDeLadera(g, 0, 0)).toBe(0);
    expect(Math.abs(subidaDeLadera(g, 0, U))).toBeLessThan(1e-9);
  });

  it("en una pendiente uniforme da la pendiente, y no más de lo que se cree la cuenta lineal", () => {
    const suave = pendienteAlisada((x, z) => 0.1 * x + 0.05 * z, 10, 20, 250, { x: 0, z: 0 });
    // La cola de más allá de cuarenta alturas no se reparte: el 96 %.
    expect(suave.x).toBeCloseTo(0.1 * 0.963, 3);
    expect(suave.z).toBeCloseTo(0.05 * 0.963, 3);
    const pesos = ANILLOS_DEL_ALISADO.reduce((s, a) => s + a.peso, 0);
    expect(pesos).toBeCloseTo(0.963, 3);
    // Un acantilado de 45°: la subida se queda en la de tres décimas.
    const acantilado = pendienteAlisada((x) => x, 0, 0, 100, { x: 0, z: 0 });
    expect(subidaDeLadera(acantilado, U, 0)).toBeCloseTo(PENDIENTE_MAXIMA * U, 6);
    expect(subidaDeLadera(acantilado, -U, 0)).toBeCloseTo(-PENDIENTE_MAXIMA * U, 6);
  });

  it("no recorre el relieve en cada fotograma: una vez por cuarto de escala", () => {
    const aire = new AireDeLaLadera((x) => cresta(x));
    const dt = 1 / 60;
    let fotogramas = 0;
    let peorDesvio = 0;
    // Un minuto recto hacia la cresta a 70 m/s y 300 m sobre el suelo.
    for (let x = -5000; x < -800; x += 70 * dt) {
      const w = aire.paso(x, 0, 300, false, U, 0, U, 0, 0).y;
      peorDesvio = Math.max(peorDesvio, Math.abs(w - subidaAqui(x, 300)));
      fotogramas++;
    }
    // A 300 m se recalcula cada 75 m: 56 cotas cada 64 fotogramas.
    expect(aire.cotasPedidas / fotogramas).toBeLessThan(1);
    expect(peorDesvio).toBeLessThan(0.1);
  });

  it("en tierra no sopla", () => {
    const aire = new AireDeLaLadera((x) => cresta(x));
    const a = aire.paso(-600, 0, 0.5, true, U, 0, U, 0, 0);
    expect(a.x === 0 && a.y === 0 && a.z === 0).toBe(true);
  });
});

describe("la avioneta a lo largo de la cresta", () => {
  const avion = aircraftById("jaz-20");
  if (!avion) throw new Error("no está el JAZ 20");
  const DT = 1 / 60;

  /**
   * Un minuto recto hacia el norte, a lo largo de la cresta, a `x` metros de
   * ella y a 450 m sobre el mar, con el viento del oeste: lo que gana de
   * altura de energía por segundo. Solo la vertical de la ladera entra en el
   * modelo, para que la deriva no la saque de su cara. Compensada y con la
   * palanca suelta: un lazo de velocidad con la profundidad, el de la prueba
   * de las térmicas, en recta hacía crecer la fugoide hasta el suelo.
   */
  function volar(x: number, conLadera: boolean): number {
    const m = new CoefficientFlightModel({ aircraft: avion!, ground: (px) => cresta(px), assist: TAGUATO.assists });
    const v = avion!.approachSpeed;
    m.reset({ position: new Vector3(x, 450, 0), heading: 0, airspeed: v, equilibrado: true });
    const aire = new AireDeLaLadera((px) => cresta(px));
    const c = neutralControls();
    c.throttle = Math.min(1, m.gasPara(v));
    const energia = (): number => m.state.position.y + m.state.airspeed ** 2 / (2 * 9.81);
    let alabeoAntes = 0;
    let alEmpezar = 0;
    for (let i = 0, t = 0; t < 70; i++, t += DT) {
      const s = m.state;
      const sube = conLadera
        ? aire.paso(s.position.x, s.position.z, s.heightAboveGround, s.onGround, U, 0, U, 0, 0).y
        : 0;
      m.ponerRacha(0, sube, 0, 0);
      const alabeo = bankAngleOf(s.orientation);
      const ritmo = i === 0 ? 0 : (alabeo - alabeoAntes) / DT;
      alabeoAntes = alabeo;
      c.aileron = Math.max(-1, Math.min(1, -alabeo * 2 - ritmo * 0.6));
      m.step(DT, c);
      if (t >= 10 && t < 10 + DT) alEmpezar = energia();
    }
    return (energia() - alEmpezar) / 60;
  }

  it("por barlovento sube y por sotavento baja, con los mismos mandos", () => {
    const quieto = volar(-600, false);
    const barlovento = volar(-600, true);
    const sotavento = volar(600, true);
    // A doscientos metros del suelo la ladera sube y baja 1,3 m/s: el avión se lleva casi todo.
    expect(barlovento - quieto).toBeGreaterThan(0.8);
    expect(sotavento - quieto).toBeLessThan(-0.8);
  });
});

describe("la costura entre el mapa fino y el de fuera", () => {
  /*
   * Un llano a 500 m en el mapa fino y el horizonte cien metros más alto: el
   * escalón de la costura, sin monte ninguno. Medido en el juego sobre
   * tierra, de 29 a 141 m en cuatro metros. La ladera lee el suelo tal cual,
   * y el suelo ya llega fundido al borde: ver `Terrain.fundirElBorde`.
   */
  const MITAD = VALLE_CORDILLERA.size / 2;
  const escalon: Scenario = {
    ...VALLE_CORDILLERA,
    relieve: { datos: Int16Array.from([500, 500, 500, 500]), resolucion: 2 },
    relieveLejano: { datos: Int16Array.from([600, 600, 600, 600]), resolucion: 2 },
    vecesLejos: 6,
  };
  const suelo = new Terrain(escalon);
  const cota = (x: number, z: number): number => suelo.sampleHeight(x, z);
  const subeCon = (c: (x: number, z: number) => number, alto: number): number =>
    subidaDeLadera(pendienteAlisada(c, MITAD, 0, alto, { x: 0, z: 0 }), U, 0);

  it("con los dos mapas tal cual, el escalón haría subir el aire donde no hay monte", () => {
    // Lo que veía el término antes: casi el tope a 150 m sobre la costura.
    const sinFundir = (x: number, z: number): number => (Math.max(Math.abs(x), Math.abs(z)) <= MITAD ? 500 : 600);
    expect(subeCon(sinFundir, 150)).toBeGreaterThan(2);
  });

  it("con el suelo fundido junto al borde, el escalón se reparte y la ladera casi no lo ve", () => {
    for (const alto of [40, 150, 300]) {
      // Cien metros en dos kilómetros: como mucho 1,5·100/2000 de pendiente.
      expect(Math.abs(subeCon(cota, alto))).toBeLessThan((1.5 * 100 * U) / FRANJA_DEL_BORDE + 0.01);
      expect(Math.abs(subeCon(cota, alto))).toBeLessThan(0.8);
    }
  });
});

/** Una ladera de 10° que sube hacia el norte (−Z), con calma. */
const DIEZ_GRADOS = { x: 0, z: -Math.tan((10 * Math.PI) / 180) };

describe("las brisas de ladera", () => {
  it("de día sube por la ladera y de noche baja, con la fuerza y el chorro de libro", () => {
    const dia = brisaDeLadera(DIEZ_GRADOS, CHORRO_DE_DIA, 1, 0, 0, { x: 0, y: 0, z: 0 });
    expect(dia.y).toBeGreaterThan(0);
    expect(dia.z).toBeLessThan(0);
    // A lo largo de la ladera, la de Zardi y Whiteman: 3 m/s en su chorro.
    expect(Math.hypot(dia.x, dia.y, dia.z)).toBeCloseTo(BRISA_DE_DIA, 6);
    const noche = brisaDeLadera(DIEZ_GRADOS, CHORRO_DE_NOCHE, 0, 1, 0, { x: 0, y: 0, z: 0 });
    expect(noche.y).toBeLessThan(0);
    expect(noche.z).toBeGreaterThan(0);
    expect(Math.hypot(noche.x, noche.y, noche.z)).toBeCloseTo(BRISA_DE_NOCHE, 6);
    // Lo vertical es el seno de la ladera: medio metro por segundo de día.
    expect(dia.y).toBeCloseTo(BRISA_DE_DIA * Math.sin((10 * Math.PI) / 180), 6);
  });

  it("cambia de sentido con la hora: el calor de la tarde y el frío de la madrugada", () => {
    expect(frioDelSuelo(14, 0, false)).toBe(0);
    expect(frioDelSuelo(1, 0, false)).toBe(1);
    expect(frioDelSuelo(1, 1, false)).toBeCloseTo(0.25, 6);
    expect(frioDelSuelo(1, 0, true)).toBe(0);
    expect(frioDelSuelo(19.75, 0, false)).toBeCloseTo(0.5, 6);
    expect(frioDelSuelo(8, 0, false)).toBe(0);
  });

  it("es un chorro pegado a la ladera: nada en el suelo ni por encima de su capa", () => {
    expect(formaDePrandtl(0, CHORRO_DE_DIA)).toBe(0);
    expect(formaDePrandtl(CHORRO_DE_DIA, CHORRO_DE_DIA)).toBeCloseTo(1, 9);
    expect(formaDePrandtl(4 * CHORRO_DE_DIA, CHORRO_DE_DIA)).toBe(0);
    expect(formaDePrandtl(4 * CHORRO_DE_NOCHE, CHORRO_DE_NOCHE)).toBe(0);
    const arriba = brisaDeLadera(DIEZ_GRADOS, 200, 1, 0, 0, { x: 0, y: 0, z: 0 });
    expect(arriba.x === 0 && arriba.y === 0 && arriba.z === 0).toBe(true);
  });

  it("se calla cuando el viento del parte manda, y en el llano no hay", () => {
    const con = (parte: number) =>
      brisaDeLadera(DIEZ_GRADOS, CHORRO_DE_DIA, 1, 0, parte, { x: 0, y: 0, z: 0 }).y;
    expect(con(0.5)).toBeCloseTo(con(0), 9);
    expect(con(2)).toBeCloseTo(con(0) / 2, 9);
    expect(con(3)).toBe(0);
    expect(con(10)).toBe(0);
    const llano = brisaDeLadera({ x: 0.01, z: 0 }, CHORRO_DE_DIA, 1, 0, 0, { x: 0, y: 0, z: 0 });
    expect(llano.y).toBe(0);
  });

  it("el paso suma la brisa solo dentro de su capa y con calma", () => {
    const ladera = (_x: number, z: number) => -z * Math.tan((10 * Math.PI) / 180);
    const aire = new AireDeLaLadera(ladera);
    const dentro = aire.paso(0, 0, CHORRO_DE_DIA, false, 0, 0, 0, 1, 0);
    expect(dentro.y).toBeGreaterThan(0.4);
    const antes = aire.cotasPedidas;
    const fuera = aire.paso(0, 0, 400, false, 0, 0, 0, 1, 0);
    expect(fuera.y).toBe(0);
    expect(aire.cotasPedidas).toBe(antes);
  });
});

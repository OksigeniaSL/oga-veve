/**
 * **La toma larga, propuesta a tiempo** (punto 206 de la lista). Ver
 * `toma-larga.ts`.
 */
import { describe, expect, it } from "vitest";
import {
  ALTURA_DE_LA_RECOGIDA,
  MARGEN_PARA_PARAR,
  TomaLarga,
  VELOCIDAD_PARA_IRSE,
  LARGO_DE_LA_BARRA,
  LARGO_DEL_PUNTO_DE_VISADA,
  PASO_DE_LA_ZONA,
  finDeLaZonaDeToma,
  frenarSeCalla,
  marcasDeLaZonaDeToma,
  paresDeLaZonaDeToma,
  puntoDeVisada,
  type EnLaToma,
} from "./toma-larga";
import { Frustrada } from "./frustrada";
import { rodaduraDeFrenada } from "./carrera";
import { YVAGA } from "./aircraft";

/**
 * Los Rodeos: 3.400 m de pista, sin umbral desplazado. Su zona de toma acaba
 * con el par de 900 m y su barra, a 922,5: «pasada la zona» es de mil para
 * allá, y «dentro», a 450.
 */
const LARGO = 3400;
const VREF = YVAGA.approachSpeed;
const paraParar = (v: number) => rodaduraDeFrenada(YVAGA, "asfalto", { desde: v });

/** Un instante de la toma a `pasado` metros del umbral. */
function en(pasado: number, cambios: Partial<EnLaToma> = {}): EnLaToma {
  return {
    enFinal: true,
    enElSuelo: false,
    enLaPista: false,
    sobreLaPista: 10,
    pasado,
    queda: LARGO - pasado,
    paraAterrizar: LARGO,
    porElSuelo: VREF,
    aproximacion: VREF,
    reversa: false,
    paraParar,
    ...cambios,
  };
}

describe("la zona de toma", () => {
  it("el punto de visada del Anexo 14, por lo que mide la pista", () => {
    expect(puntoDeVisada(700)).toBe(150);
    expect(puntoDeVisada(1000)).toBe(250);
    expect(puntoDeVisada(2000)).toBe(300);
    expect(puntoDeVisada(3400)).toBe(400);
  });

  /*
   * La tabla de 5.2.6.3, con los bordes de cada fila: «de 900 a 1 200 m
   * exclusive» es que 1.200 ya es de la fila siguiente.
   */
  it("los pares de su tabla, por lo que mide la pista", () => {
    for (const [mide, pares] of [
      [600, 1],
      [899, 1],
      [900, 2],
      [1199, 2],
      [1200, 3],
      [1499, 3],
      [1500, 4],
      [2399, 4],
      [2400, 6],
      [3400, 6],
    ] as const)
      expect(paresDeLaZonaDeToma(mide), `${mide} m`).toBe(pares);
  });

  /*
   * Dónde caen, fila a fila: cada ciento cincuenta metros desde el umbral, y
   * sin el que cae a cincuenta o menos del punto de visada. La de 2.400 o más
   * es la figura 5-5: el de 450 se lo come el punto de 400, y acaba en 900.
   */
  it("y dónde se pintan: cada 150 m, sin los que caen encima del punto de visada", () => {
    expect(marcasDeLaZonaDeToma(700)).toEqual([]);
    expect(marcasDeLaZonaDeToma(850)).toEqual([150]);
    expect(marcasDeLaZonaDeToma(1000)).toEqual([150]);
    expect(marcasDeLaZonaDeToma(1250)).toEqual([150, 450]);
    expect(marcasDeLaZonaDeToma(2058)).toEqual([150, 450, 600]);
    expect(marcasDeLaZonaDeToma(3400)).toEqual([150, 300, 600, 750, 900]);
    for (let mide = 400; mide <= 4500; mide += 25) {
      const visada = puntoDeVisada(mide);
      for (const d of marcasDeLaZonaDeToma(mide)) {
        expect(Math.abs(d - visada), `${mide} m, par a ${d}`).toBeGreaterThan(50);
        expect(d % PASO_DE_LA_ZONA).toBe(0);
      }
    }
  });

  it("con umbral desplazado enfrente, los pares se cuentan entre umbrales", () => {
    // Fuerteventura por la 01: 2.406 m para aterrizar, 1.940 hasta el umbral
    // de la 19. El punto de visada va por la distancia de aterrizaje.
    expect(marcasDeLaZonaDeToma(2406, 1940)).toEqual([150, 300, 600]);
    expect(marcasDeLaZonaDeToma(2406)).toEqual([150, 300, 600, 750, 900]);
  });

  /*
   * Antes, el punto de visada y doscientos metros sin pasar del tercio (la AC
   * 91-79A, cancelada): en La Palma acababa en 500 m con la pintura hasta 600
   * y pico. Ahora acaba donde acaba la última marca: la última barra, o el
   * punto de visada si el último par se quitó por caer encima de él.
   */
  it("acaba donde acaba su pintura, y sin tope en el tercio", () => {
    expect(finDeLaZonaDeToma(3400)).toBe(900 + LARGO_DE_LA_BARRA);
    expect(finDeLaZonaDeToma(2058)).toBe(600 + LARGO_DE_LA_BARRA);
    expect(finDeLaZonaDeToma(1250)).toBe(450 + LARGO_DE_LA_BARRA);
    // Las cortas: el último par se queda antes del punto de visada, o no hay.
    expect(finDeLaZonaDeToma(1000)).toBe(250 + LARGO_DEL_PUNTO_DE_VISADA);
    expect(finDeLaZonaDeToma(700)).toBe(150 + LARGO_DEL_PUNTO_DE_VISADA);
    // Y nunca antes del final del punto de visada ni de la última barra.
    for (let mide = 400; mide <= 4500; mide += 25) {
      const fin = finDeLaZonaDeToma(mide);
      expect(fin).toBeGreaterThanOrEqual(puntoDeVisada(mide) + LARGO_DEL_PUNTO_DE_VISADA);
      const ultima = marcasDeLaZonaDeToma(mide).at(-1);
      if (ultima !== undefined) expect(fin).toBeGreaterThanOrEqual(ultima + LARGO_DE_LA_BARRA);
    }
  });
});

describe("la instructora propone irse, a tiempo", () => {
  it("flotando pasada la zona, antes de tocar", () => {
    const t = new TomaLarga();
    expect(t.paso(en(300, { sobreLaPista: 12 }))).toBeNull();
    expect(t.paso(en(950, { sobreLaPista: ALTURA_DE_LA_RECOGIDA + 5 }))).toBeNull();
    expect(t.paso(en(1000, { sobreLaPista: 8 }))).toBe("largo");
    // Una vez por toma.
    expect(t.paso(en(1100, { sobreLaPista: 5 }))).toBeNull();
  });

  it("tocando pasada la zona, en el instante de tocar", () => {
    const t = new TomaLarga();
    const suelo = { enElSuelo: true, enLaPista: true, sobreLaPista: 0 };
    expect(t.paso(en(1200, suelo))).toBe("largo");
    expect(t.propuestaAbierta).toBe(true);
    expect(t.idaTrasTocar).toBe(true);
  });

  it("y tocando dentro de la zona, nada: es una toma buena", () => {
    const t = new TomaLarga();
    const suelo = { enElSuelo: true, enLaPista: true, sobreLaPista: 0 };
    expect(t.paso(en(450, suelo))).toBeNull();
    expect(t.idaTrasTocar).toBe(false);
    // Y rodando con pista de sobra para parar, tampoco.
    expect(t.paso(en(1200, { ...suelo, porElSuelo: VREF * 0.9 }))).toBeNull();
  });

  it("rodando sin pista para parar, mientras todavía se puede subir", () => {
    const t = new TomaLarga();
    const suelo = { enElSuelo: true, enLaPista: true, sobreLaPista: 0 };
    expect(t.paso(en(450, suelo))).toBeNull();
    // Tocó bien, pero sigue deprisa y la pista se acaba antes de lo que frena.
    const v = VREF * 0.95;
    const queda = paraParar(v) * MARGEN_PARA_PARAR * 0.9;
    expect(t.paso(en(LARGO - queda, { ...suelo, porElSuelo: v, queda }))).toBe("noPara");
    expect(t.idaTrasTocar).toBe(true);
  });

  it("con la reversa puesta ya no: la toma se termina parando", () => {
    const t = new TomaLarga();
    const suelo = { enElSuelo: true, enLaPista: true, sobreLaPista: 0 };
    t.paso(en(450, { ...suelo, reversa: true }));
    expect(t.paso(en(2800, { ...suelo, porElSuelo: VREF * 0.95, queda: 600 }))).toBeNull();
    expect(t.idaTrasTocar).toBe(false);
  });

  it("y tan despacio que ya no vuela, tampoco: ahí se frena", () => {
    const t = new TomaLarga();
    const suelo = { enElSuelo: true, enLaPista: true, sobreLaPista: 0 };
    expect(t.paso(en(1200, { ...suelo, porElSuelo: VREF * 0.5 }))).toBeNull();
  });
});

describe("y si se va, se felicita como cualquier frustrada", () => {
  /** Toca largo, mete gas y sube: el detector de frustradas lo cuenta. */
  it("irse al aire después de una toma larga cuenta como frustrada", () => {
    const toma = new TomaLarga();
    const f = new Frustrada();
    // Bajando por la final.
    for (let h = 60; h > 0; h -= 2)
      f.paso({ enFinal: true, sobreElSuelo: h, vertical: -3, enElSuelo: false });
    // Toca largo.
    toma.paso(en(1200, { enElSuelo: true, enLaPista: true, sobreLaPista: 0 }));
    expect(f.paso({ enFinal: true, sobreElSuelo: 0, vertical: 0, enElSuelo: true, idaTrasTocar: toma.idaTrasTocar })).toBe(false);
    // Y sube.
    let contada = false;
    for (let h = 1; h < 60 && !contada; h += 2)
      contada = f.paso({ enFinal: true, sobreElSuelo: h, vertical: 4, enElSuelo: false });
    expect(contada).toBe(true);
  });

  it("y un rebote de una toma buena sigue sin contar", () => {
    const toma = new TomaLarga();
    const f = new Frustrada();
    for (let h = 60; h > 0; h -= 2)
      f.paso({ enFinal: true, sobreElSuelo: h, vertical: -3, enElSuelo: false });
    toma.paso(en(450, { enElSuelo: true, enLaPista: true, sobreLaPista: 0 }));
    f.paso({ enFinal: true, sobreElSuelo: 0, vertical: 0, enElSuelo: true, idaTrasTocar: toma.idaTrasTocar });
    let contada = false;
    for (let h = 1; h < 60 && !contada; h += 2)
      contada = f.paso({ enFinal: true, sobreElSuelo: h, vertical: 4, enElSuelo: false });
    expect(contada).toBe(false);
  });
});

describe("«frená» se calla mientras se puede ir", () => {
  /*
   * El 787 del banco en La Palma: flotando pasada la zona, «así no, nos vamos
   * al aire»; mete gas, roza la pista a 535 m y la fase «aterrizado» decía
   * «frená» un segundo después. Aquí, el mismo camino con Los Rodeos, pasada
   * su zona, que acaba a 922,5 m.
   */
  const suelo = { enElSuelo: true, enLaPista: true, sobreLaPista: 0 };

  it("propuesta en el aire y tocando con velocidad: se calla, salvo en cabina", () => {
    const t = new TomaLarga();
    expect(frenarSeCalla(t, "palabra")).toBe(false);
    expect(t.paso(en(1000, { sobreLaPista: 2 }))).toBe("largo");
    expect(t.paso(en(1035, suelo))).toBeNull();
    expect(frenarSeCalla(t, "dibujo")).toBe(true);
    expect(frenarSeCalla(t, "palabra")).toBe(true);
    expect(frenarSeCalla(t, "cifra")).toBe(true);
    // En cabina no se propone nada: decide quien vuela, y «frená» se dice.
    expect(frenarSeCalla(t, "cabina")).toBe(false);
  });

  it("y si se acaba parando, vuelve en cuanto ya no se puede ir", () => {
    const t = new TomaLarga();
    t.paso(en(1000, { sobreLaPista: 2 }));
    t.paso(en(1035, { ...suelo, porElSuelo: VREF }));
    expect(frenarSeCalla(t, "palabra")).toBe(true);
    t.paso(en(1200, { ...suelo, porElSuelo: VREF * VELOCIDAD_PARA_IRSE * 0.95 }));
    expect(frenarSeCalla(t, "palabra")).toBe(false);
    // Y con la reversa puesta, igual: la toma se termina parando.
    const r = new TomaLarga();
    r.paso(en(1000, { sobreLaPista: 2 }));
    r.paso(en(1035, { ...suelo, reversa: true }));
    expect(frenarSeCalla(r, "palabra")).toBe(false);
  });

  it("y en una toma buena no se calla nada", () => {
    const t = new TomaLarga();
    t.paso(en(450, suelo));
    expect(frenarSeCalla(t, "palabra")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import fuenteDelJuego from "../game.ts?raw";
import { cualTrueno } from "../audio/truenos";
import { PELDANOS } from "../flight/escalera";
import { AIRE_ESTANDAR, velocidadDelSonido } from "../flight/atmosphere";
import {
  ALCANCE_DEL_TRUENO,
  CORTE_DEL_RAYO,
  CuentaDelTrueno,
  distanciaDelRayo,
  LO_QUE_DURA_EL_TRUENO,
  fuerzaDelTrueno,
  retrasoDelTrueno,
  seOyeElTrueno,
  truenoDelRayo,
  TruenosEnCamino,
} from "./trueno-del-rayo";

/*
 * El trueno de cada rayo (#179): lo lejos que cae, cuál suena, cuándo llega y
 * hasta dónde se oye. Las cifras de la distancia son las de la tabla 9 de
 * López y Holle (1999), en las tormentas pequeñas y medianas.
 */
describe("lo lejos que cae un rayo", () => {
  const km = (azar: number): number => distanciaDelRayo(azar) / 1000;

  it("cae con los percentiles de López y Holle, dentro de lo que midieron", () => {
    // Tampa, noroeste y noreste de Colorado: lo menos y lo más de cada percentil.
    const medido: [number, number, number][] = [
      [0.25, 2.1, 2.2],
      [0.5, 3.8, 4.6],
      [0.75, 7.0, 8.2],
      [0.95, 12.7, 13.6],
    ];
    for (const [p, menos, mas] of medido) {
      expect(km(p), `percentil ${p * 100}`).toBeGreaterThanOrEqual(menos - 0.05);
      expect(km(p), `percentil ${p * 100}`).toBeLessThanOrEqual(mas + 0.05);
    }
    // Y el ajuste que dice el comentario: 2,2, 4,2, 7,6 y 12,8 km.
    expect(km(0.25)).toBeCloseTo(2.2, 1);
    expect(km(0.5)).toBeCloseTo(4.2, 1);
    expect(km(0.75)).toBeCloseTo(7.6, 1);
    expect(km(0.95)).toBeCloseTo(12.8, 1);
  });

  it("la mayoría cerca y unos pocos lejos, y ninguno más allá del corte", () => {
    expect(distanciaDelRayo(1)).toBeCloseTo(CORTE_DEL_RAYO, -1);
    expect(distanciaDelRayo(0)).toBeGreaterThan(0);
    expect(distanciaDelRayo(0)).toBeLessThan(10);
    let antes = 0;
    for (let a = 0; a <= 1.0001; a += 0.01) {
      const d = distanciaDelRayo(a);
      expect(d).toBeGreaterThanOrEqual(antes);
      expect(d).toBeLessThanOrEqual(CORTE_DEL_RAYO + 1);
      antes = d;
    }
    // Lo que no es un número no rompe nada: la mediana.
    expect(km(Number.NaN)).toBeCloseTo(km(0.5), 6);
  });

  it("y con el azar de verdad, la mitad a menos de cuatro kilómetros y medio", () => {
    let semilla = 7;
    const azar = (): number => {
      semilla = (semilla * 16807) % 2147483647;
      return semilla / 2147483647;
    };
    const n = 4000;
    let cerca = 0;
    for (let i = 0; i < n; i++) if (distanciaDelRayo(azar()) < 4500) cerca++;
    expect(cerca / n).toBeGreaterThan(0.45);
    expect(cerca / n).toBeLessThan(0.6);
  });
});

describe("cuál suena y lo fuerte", () => {
  it("encima pega entero y donde ya no se oye, nada", () => {
    expect(fuerzaDelTrueno(0)).toBe(1);
    expect(fuerzaDelTrueno(500)).toBe(1);
    expect(fuerzaDelTrueno(ALCANCE_DEL_TRUENO)).toBeCloseTo(0, 6);
    expect(fuerzaDelTrueno(Number.NaN)).toBe(0);
  });

  it("baja con la distancia, y el chasquido es de cerca y el retumbo de lejos", () => {
    let antes = 2;
    for (let d = 0; d <= ALCANCE_DEL_TRUENO; d += 250) {
      const f = fuerzaDelTrueno(d);
      expect(f).toBeLessThanOrEqual(antes);
      antes = f;
    }
    // A tercios: el chasquido hasta 1,7 km y el retumbo desde 5,8.
    expect(cualTrueno(fuerzaDelTrueno(1000))).toBe("cerca");
    expect(cualTrueno(fuerzaDelTrueno(1650))).toBe("cerca");
    expect(cualTrueno(fuerzaDelTrueno(1800))).toBe("medio");
    expect(cualTrueno(fuerzaDelTrueno(4000))).toBe("medio");
    expect(cualTrueno(fuerzaDelTrueno(5700))).toBe("medio");
    expect(cualTrueno(fuerzaDelTrueno(6000))).toBe("lejos");
    expect(cualTrueno(fuerzaDelTrueno(12000))).toBe("lejos");
  });

  it("en una tormenta hay de los tres, y no todos iguales como con la fuerza de la lluvia", () => {
    const cuantos = { cerca: 0, medio: 0, lejos: 0 };
    for (let a = 0.005; a < 1; a += 0.01) cuantos[cualTrueno(fuerzaDelTrueno(distanciaDelRayo(a)))]++;
    expect(cuantos.cerca).toBeGreaterThan(10);
    expect(cuantos.medio).toBeGreaterThan(30);
    expect(cuantos.lejos).toBeGreaterThan(20);
  });
});

describe("cuándo llega", () => {
  const c = 340;

  it("en los dos peldaños de arriba, la distancia entre la velocidad del sonido", () => {
    for (const p of ["cifra", "cabina"] as const) {
      expect(retrasoDelTrueno(3400, c, p)).toBeCloseTo(10, 6);
      expect(retrasoDelTrueno(0, c, p)).toBe(0);
      // Unos tres segundos por kilómetro, con el aire estándar al nivel del mar.
      expect(retrasoDelTrueno(1000, velocidadDelSonido(0, AIRE_ESTANDAR), p)).toBeCloseTo(2.94, 2);
    }
  });

  it("y en los dos de abajo, con el destello", () => {
    for (const p of ["dibujo", "palabra"] as const) {
      expect(retrasoDelTrueno(3400, c, p)).toBe(0);
      expect(retrasoDelTrueno(15000, c, p)).toBe(0);
    }
  });

  it("con el aire de ese momento: más deprisa con calor, más despacio arriba", () => {
    const abajo = velocidadDelSonido(0, AIRE_ESTANDAR);
    const arriba = velocidadDelSonido(3000, AIRE_ESTANDAR);
    expect(retrasoDelTrueno(5000, arriba, "cifra")).toBeGreaterThan(retrasoDelTrueno(5000, abajo, "cifra"));
    // Sin una velocidad que valga, la del aire estándar: nunca infinito ni negativo.
    expect(retrasoDelTrueno(3403, 0, "cabina")).toBeCloseTo(10, 1);
    expect(retrasoDelTrueno(3403, Number.NaN, "cabina")).toBeCloseTo(10, 1);
  });
});

describe("hasta dónde se oye", () => {
  it("más allá de veinte kilómetros no suena, en ningún peldaño", () => {
    for (const p of PELDANOS) {
      expect(truenoDelRayo(ALCANCE_DEL_TRUENO + 1, 340, p)).toBeNull();
      expect(truenoDelRayo(40000, 340, p)).toBeNull();
      expect(truenoDelRayo(ALCANCE_DEL_TRUENO, 340, p)).not.toBeNull();
    }
    expect(seOyeElTrueno(Number.POSITIVE_INFINITY)).toBe(false);
    expect(seOyeElTrueno(-1)).toBe(false);
  });

  it("y los de la tormenta que llueve encima se oyen todos: caen dentro de los quince", () => {
    expect(CORTE_DEL_RAYO).toBeLessThan(ALCANCE_DEL_TRUENO);
    for (let a = 0; a <= 1; a += 0.05) expect(seOyeElTrueno(distanciaDelRayo(a))).toBe(true);
  });
});

describe("el rayo que toca el avión", () => {
  it("suena entero y a la vez, en los cuatro peldaños", () => {
    for (const p of PELDANOS) expect(truenoDelRayo(0, 340, p)).toEqual({ fuerza: 1, retraso: 0 });
  });
});

describe("los truenos que van por el aire", () => {
  it("suenan cuando llegan, y no antes", () => {
    const camino = new TruenosEnCamino();
    camino.sale({ fuerza: 0.5, retraso: 10 });
    expect(camino.paso(4)).toEqual([]);
    expect(camino.paso(5.9)).toEqual([]);
    expect(camino.enCamino).toBe(1);
    expect(camino.paso(0.2)).toEqual([0.5]);
    expect(camino.enCamino).toBe(0);
    expect(camino.paso(1)).toEqual([]);
  });

  it("con la pausa no avanzan", () => {
    const camino = new TruenosEnCamino();
    camino.sale({ fuerza: 0.3, retraso: 1 });
    for (let i = 0; i < 100; i++) expect(camino.paso(0)).toEqual([]);
    expect(camino.paso(-5)).toEqual([]);
    expect(camino.paso(1)).toEqual([0.3]);
  });

  it("varios a la vez, en el orden en que llegan aunque salieran al revés", () => {
    const camino = new TruenosEnCamino();
    camino.sale({ fuerza: 0.1, retraso: 30 });
    camino.sale({ fuerza: 0.9, retraso: 2 });
    camino.sale({ fuerza: 0.4, retraso: 2.5 });
    expect(camino.paso(3)).toEqual([0.9, 0.4]);
    expect(camino.paso(30)).toEqual([0.1]);
  });

  it("y un vuelo nuevo se los lleva", () => {
    const camino = new TruenosEnCamino();
    camino.sale({ fuerza: 0.2, retraso: 20 });
    camino.reiniciar();
    expect(camino.paso(60)).toEqual([]);
  });
});

/*
 * El trueno que llega tarde se cuenta (#179): la instructora dice por qué
 * llegó después y cómo se sabe lo lejos que cayó, detrás del trueno y no
 * encima.
 */
describe("la cuenta del trueno", () => {
  it("cuando acaba el trueno, no mientras suena", () => {
    const cuenta = new CuentaDelTrueno();
    expect(cuenta.paso(0.02, 1)).toBe(false);
    expect(cuenta.paso(LO_QUE_DURA_EL_TRUENO - 0.1, 0)).toBe(false);
    expect(cuenta.paso(0.2, 0)).toBe(true);
    expect(cuenta.paso(60, 0)).toBe(false);
  });

  it("sin trueno no hay nada que contar", () => {
    const cuenta = new CuentaDelTrueno();
    for (let i = 0; i < 100; i++) expect(cuenta.paso(1, 0)).toBe(false);
  });

  it("si llega otro mientras espera, espera a que acabe ese", () => {
    const cuenta = new CuentaDelTrueno();
    cuenta.paso(0.02, 1);
    expect(cuenta.paso(4, 0)).toBe(false);
    expect(cuenta.paso(0.02, 1)).toBe(false);
    expect(cuenta.paso(LO_QUE_DURA_EL_TRUENO - 0.1, 0)).toBe(false);
    expect(cuenta.paso(0.2, 0)).toBe(true);
  });

  it("y con truenos sin parar, a los quince segundos del primero", () => {
    const cuenta = new CuentaDelTrueno();
    let dijo = -1;
    for (let i = 0; i < 40 && dijo < 0; i++) {
      // Uno cada dos segundos y medio, como en una tormenta fuerte.
      const llega = i % 5 === 0 ? 1 : 0;
      if (cuenta.paso(0.5, llega)) dijo = i * 0.5;
    }
    expect(dijo).toBeGreaterThan(LO_QUE_DURA_EL_TRUENO);
    expect(dijo).toBeLessThanOrEqual(15.5);
  });

  it("con la pausa no avanza, y un vuelo nuevo la olvida", () => {
    const cuenta = new CuentaDelTrueno();
    cuenta.paso(0.02, 1);
    for (let i = 0; i < 100; i++) expect(cuenta.paso(0, 0)).toBe(false);
    expect(cuenta.paso(-30, 0)).toBe(false);
    cuenta.reiniciar();
    expect(cuenta.paso(60, 0)).toBe(false);
  });
});

/*
 * Y el juego los usa: la fuerza de la lluvia ya no elige el trueno, sale de
 * la distancia con el peldaño de los avisos y el aire de ahora, y el rayo que
 * toca el avión va a cero.
 */
describe("en el juego", () => {
  it("el trueno de la lluvia sale de su distancia, no de la fuerza de la lluvia", () => {
    expect(fuenteDelJuego).not.toContain("this.audio.trueno(this.lloviendo.fuerza)");
    expect(fuenteDelJuego).toContain("this.saleUnTrueno(distanciaDelRayo(Math.random()))");
    expect(fuenteDelJuego).toMatch(
      /truenoDelRayo\(\s*distancia,\s*velocidadDelSonido\(s\.position\.y, this\.flight\.aireDelDia\(\)\),\s*this\.tier\.avisos,\s*\)/,
    );
  });

  it("el que toca el avión, a cero; y los que van por el aire llegan y se van con el vuelo", () => {
    expect(fuenteDelJuego).toContain("this.saleUnTrueno(0);");
    expect(fuenteDelJuego).toContain("this.truenosEnCamino.paso(dt)");
    expect(fuenteDelJuego).toContain("this.truenosEnCamino.reiniciar();");
  });

  it("y el que llega tarde lo cuenta la instructora, una vez por vuelo", () => {
    expect(fuenteDelJuego).toContain(
      'if (this.cuentaDelTrueno.paso(dt, llegan.length)) this.explicarUnaVez("vuelo.trueno.contar");',
    );
    expect(fuenteDelJuego).toContain("this.cuentaDelTrueno.reiniciar();");
  });
});

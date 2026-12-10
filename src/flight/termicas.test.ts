/**
 * **Las térmicas suben** (#35): dentro, el aire sube como dice el modelo de
 * Allen (NASA/TM-2006-213475); fuera, en el anillo, baja; ninguna en el mar ni
 * de noche; las mismas en el mismo vuelo; y la avioneta que vira dentro sube
 * más que la que vira fuera.
 */
import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { aircraftById } from "./aircraft";
import { CoefficientFlightModel } from "./fdm";
import { neutralControls } from "./model";
import { TAGUATO } from "./tiers";
import { bankAngleOf } from "../ui/actitud";
import { calorDelSuelo } from "./turbulencia";
import {
  CELDA,
  haceCumulo,
  nivelDeCondensacion,
  radioDeLaTermica,
  subidaDeAllen,
  Termicas,
  type Termica,
} from "./termicas";

const LLANO = { esAgua: () => false, suelo: () => 0 };
/** La media, sin perturbar: la térmica de la que hablan las ecuaciones. */
const MEDIA = { fuerza: 1, anchura: 1, techo: 2000 };

describe("el modelo de Allen", () => {
  it("da el caso de comprobación del informe: r2 de 79,4 m y 2,74 m/s en el eje", () => {
    // Allen, sección VI: w* 2,56 m/s, zi 1401 m, z 280 m: «r2 … yielded 79.4 m».
    expect(radioDeLaTermica(280 / 1401, 1401)).toBeCloseTo(79.4, 1);
    // Ec. (11): w̄ = 2,56·0,2^⅓·(1 − 0,22) = 1,168; ec. (13) y (15) con
    // r1/r2 = 0,227: el pico, 3·w̄·(1 − 0,227)/(1 − 0,227³) = 2,74.
    expect(subidaDeAllen({ fuerza: 1, anchura: 1, techo: 1401 }, 0, 280, 2.56)).toBeCloseTo(2.74, 2);
  });

  it("la casilla de una térmica sale de Lenschow: una cada 670 m con la capa de la tarde", () => {
    // Ec. (20) con r2 a 0,4·zi: X·Y/N = zi·r2/0,6.
    expect(CELDA).toBeGreaterThan(660);
    expect(CELDA).toBeLessThan(680);
  });

  it("la tarde de verano sube de 2 a 3 m/s en el núcleo, como cuentan el #35 y el manual de la FAA", () => {
    const t = new Termicas(1, LLANO, 1);
    expect(t.wEstrella).toBeGreaterThan(2.4);
    for (const alto of [300, 500, 800]) {
      const w = subidaDeAllen(MEDIA, 0, alto, t.wEstrella);
      expect(w).toBeGreaterThan(2);
      expect(w).toBeLessThan(3.2);
    }
    // Nada pegado al suelo y nada a nueve décimas de la capa: ec. (11).
    expect(subidaDeAllen(MEDIA, 0, 0, t.wEstrella)).toBe(0);
    expect(subidaDeAllen(MEDIA, 0, 1850, t.wEstrella)).toBe(0);
  });

  it("se ensancha al subir: «thermals expand as they rise» (FAA-H-8083-13A, cap. 9)", () => {
    const ancho = (alto: number): number => {
      const eje = subidaDeAllen(MEDIA, 0, alto, 2.5);
      let r = 0;
      while (subidaDeAllen(MEDIA, r, alto, 2.5) > eje / 2) r += 1;
      return 2 * r;
    };
    expect(ancho(1000)).toBeGreaterThan(ancho(200));
    // Diámetro de 500 a 1000 pies a media altura, como dice el manual.
    expect(ancho(600) / 0.3048).toBeGreaterThan(300);
    expect(ancho(600) / 0.3048).toBeLessThan(1000);
  });

  it("fuera, en el anillo, el aire baja a todas las alturas de la columna", () => {
    for (const alto of [200, 600, 1100, 1500]) {
      const r2 = radioDeLaTermica(alto / MEDIA.techo, MEDIA.techo);
      expect(subidaDeAllen(MEDIA, 1.5 * r2, alto, 2.5)).toBeLessThan(0);
    }
    // Y en la mitad de arriba de la capa, el toroide baja más que el aire de alrededor.
    const r2 = radioDeLaTermica(0.7, 2000);
    expect(subidaDeAllen(MEDIA, 1.5 * r2, 1400, 2.5)).toBeLessThan(
      subidaDeAllen(MEDIA, 3 * r2, 1400, 2.5),
    );
  });
});

describe("dónde están", () => {
  it("ninguna sobre el mar: todas salen de tierra, y sobre el agua abierta no sube nada", () => {
    // El mar al oeste de x = 0.
    const t = new Termicas(1, { esAgua: (x) => x < 0, suelo: () => 0 }, 3);
    const lista: Termica[] = [];
    t.alrededor(0, 0, 8000, lista);
    expect(lista.length).toBeGreaterThan(20);
    for (const termica of lista) expect(termica.x).toBeGreaterThanOrEqual(0);
    for (let z = -3000; z <= 3000; z += 250)
      expect(t.vertical(-4000, z, 500)).toBe(0);
    const todoMar = new Termicas(1, { esAgua: () => true, suelo: () => 0 }, 3);
    expect(todoMar.alrededor(0, 0, 8000, lista)).toBe(0);
  });

  it("ninguna de noche: sin sol el suelo no calienta", () => {
    const calor = calorDelSuelo(23, 30, 0, false);
    expect(calor).toBe(0);
    const t = new Termicas(calor, LLANO, 3);
    expect(t.hay).toBe(false);
    expect(t.vertical(100, 100, 500)).toBe(0);
  });

  it("las mismas en el mismo vuelo, se pregunte en el orden que se pregunte", () => {
    const a = new Termicas(0.8, LLANO, 42);
    const b = new Termicas(0.8, LLANO, 42);
    const la: Termica[] = [];
    const lb: Termica[] = [];
    a.alrededor(2000, -1000, 5000, la);
    // La otra, preguntada antes por otro sitio y punto a punto.
    for (let i = 0; i < 200; i++) b.vertical(i * 37, -i * 53, 400);
    b.alrededor(2000, -1000, 5000, lb);
    expect(lb).toEqual(la);
    for (let i = 0; i < 50; i++) {
      const x = 1000 + i * 41;
      const z = -800 + i * 29;
      expect(a.vertical(x, z, 600)).toBe(a.vertical(x, z, 600));
      expect(b.vertical(x, z, 600)).toBe(a.vertical(x, z, 600));
    }
    // Y con otro calor —otra hora— en los mismos sitios.
    const tarde = new Termicas(1, LLANO, 42);
    const lt: Termica[] = [];
    tarde.alrededor(2000, -1000, 5000, lt);
    expect(lt.map((t) => [t.x, t.z])).toEqual(la.map((t) => [t.x, t.z]));
  });

  it("una recta cruza las de Lenschow: N·zi/L = 1,2 (Allen, ec. 19)", () => {
    const t = new Termicas(1, LLANO, 9);
    const largo = 200000;
    const cuentas: number[] = [];
    // Ocho rectas, cada una por un sitio distinto de su fila de casillas.
    for (let k = 0; k < 8; k++) {
      const z = 1234 + (k * CELDA) / 8 + k * 3 * CELDA;
      const cruzadas = new Set<Termica>();
      for (let x = 0; x < largo; x += 5) {
        const c = t.cercana(x, z);
        if (c && c.distancia < radioDeLaTermica(0.4, c.termica.techo) * c.termica.anchura)
          cruzadas.add(c.termica);
      }
      cuentas.push((cruzadas.size * t.capa) / largo);
    }
    const media = cuentas.reduce((a, b) => a + b, 0) / cuentas.length;
    // Medido: 1,09 con esta semilla.
    expect(media).toBeGreaterThan(0.95);
    expect(media).toBeLessThan(1.4);
  });
});

describe("el cúmulo", () => {
  it("el nivel de condensación: 125 m por grado entre temperatura y rocío, y sin rocío la base del parte", () => {
    expect(nivelDeCondensacion(30, 20, null)).toBe(1250);
    expect(nivelDeCondensacion(28, undefined, 1500)).toBe(1500);
    expect(nivelDeCondensacion(28, undefined, null)).toBeNull();
  });

  it("se enciende sobre la térmica que llega a la base, y no sobre la que se queda corta", () => {
    const t = new Termicas(1, LLANO, 5);
    const lista: Termica[] = [];
    t.alrededor(0, 0, 6000, lista);
    const base = 1900;
    const con = lista.filter((x) => haceCumulo(x, base));
    const sin = lista.filter((x) => !haceCumulo(x, base));
    expect(con.length).toBeGreaterThan(0);
    expect(sin.length).toBeGreaterThan(0);
    for (const x of con) expect(x.techo).toBeGreaterThan(base);
    // Las que llegan son las que más suben.
    const media = (l: Termica[]): number => l.reduce((s, x) => s + x.fuerza, 0) / l.length;
    expect(media(con)).toBeGreaterThan(media(sin));
    // Sin nivel no hay cúmulo.
    expect(lista.some((x) => haceCumulo(x, null))).toBe(false);
  });
});

/**
 * **La mesa**: la avioneta con el modelo completo, virando a cuarenta y cinco
 * grados a su velocidad de aproximación —la palanca sujeta la velocidad, los
 * alerones el alabeo—, encima de la misma térmica en tres sitios: con el eje
 * en el centro del círculo, a medio kilómetro y sin térmica. Lo que se mira es
 * lo que gana en dos minutos de **altura de energía**, `h + V²/2g`, que no
 * depende de si el piloto se lo cobra en altura o en velocidad.
 *
 * Y el alabeo no es por capricho: a ciento diez metros de radio la avioneta
 * se queda dentro de una térmica de Allen, que a ochocientos metros mide unos
 * ciento cincuenta. Con los veinticinco grados del automático el círculo se
 * va a casi un kilómetro y la térmica se cruza en vez de aprovecharse — que
 * es lo que aprende quien vuela un velero: para subir en una térmica hay que
 * virar cerrado y despacio.
 */
describe("la avioneta virando dentro de una térmica", () => {
  const avion = aircraftById("jaz-20");
  if (!avion) throw new Error("no está el JAZ 20");
  const DT = 1 / 60;
  const ALTO = 800;
  const ALABEO = (45 * Math.PI) / 180;
  const tarde = new Termicas(1, LLANO, 1);

  function virar(centro: { x: number; z: number } | null): { sube: number; centro: Vector3; radio: number } {
    const m = new CoefficientFlightModel({ aircraft: avion!, ground: () => 0, assist: TAGUATO.assists });
    const v = avion!.approachSpeed;
    m.reset({ position: new Vector3(0, ALTO, 0), heading: 0, airspeed: v, equilibrado: true });
    const c = neutralControls();
    c.throttle = Math.min(1, m.gasPara(v) * 1.25);
    const posiciones: Vector3[] = [];
    let energiaAlEntrar = 0;
    let alabeoAntes = 0;
    let acumulado = 0;
    // La más fuerte y ancha del día: la que un piloto de velero elegiría.
    const termica = { fuerza: 1.3, anchura: 1.2, techo: tarde.capa };
    const energia = (): number => m.state.position.y + m.state.airspeed ** 2 / (2 * 9.81);
    for (let i = 0, t = 0; t < 150; i++, t += DT) {
      const s = m.state;
      const r = centro ? Math.hypot(s.position.x - centro.x, s.position.z - centro.z) : Infinity;
      const sube = centro ? subidaDeAllen(termica, r, s.heightAboveGround, tarde.wEstrella) : 0;
      m.ponerRacha(0, sube, 0, 0);
      const alabeo = bankAngleOf(s.orientation);
      const ritmo = i === 0 ? 0 : (alabeo - alabeoAntes) / DT;
      alabeoAntes = alabeo;
      c.aileron = Math.max(-1, Math.min(1, (ALABEO - alabeo) * 2 - ritmo * 0.6));
      acumulado = Math.max(-1, Math.min(1, acumulado + (s.airspeed - v) * 0.02 * DT));
      c.elevator = Math.max(-1, Math.min(1, acumulado + (s.airspeed - v) * 0.05 - s.pitchRate * 0.5));
      m.step(DT, c);
      if (t >= 30 && t < 30 + DT) energiaAlEntrar = energia();
      if (t >= 30) posiciones.push(m.state.position.clone());
    }
    const medio = posiciones.reduce((a, p) => a.add(p), new Vector3()).multiplyScalar(1 / posiciones.length);
    const radio =
      posiciones.reduce((a, p) => a + Math.hypot(p.x - medio.x, p.z - medio.z), 0) / posiciones.length;
    return { sube: (energia() - energiaAlEntrar) / 120, centro: medio, radio };
  }

  it("sube más dentro que en aire quieto, y fuera, en el aire que baja, menos", () => {
    const quieto = virar(null);
    // El círculo cabe en la térmica: si no, la mesa no mide lo que dice.
    expect(quieto.radio).toBeLessThan(140);
    const dentro = virar({ x: quieto.centro.x, z: quieto.centro.z });
    const fuera = virar({ x: quieto.centro.x + 500, z: quieto.centro.z });
    // Medido: −1,18 m/s en aire quieto, −0,08 dentro y −1,32 fuera.
    expect(dentro.sube - quieto.sube).toBeGreaterThan(0.8);
    expect(fuera.sube).toBeLessThan(quieto.sube - 0.05);
    expect(dentro.sube).toBeGreaterThan(fuera.sube + 0.8);
  });
});

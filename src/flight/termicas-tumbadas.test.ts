/**
 * **La térmica que se tumba con el viento, y la que nace y se apaga** (#35,
 * H252): con viento, el eje a cada altura está corrido a sotavento lo que el
 * viento llevó a la burbuja mientras subía, y el cúmulo va encima de lo alto
 * de su columna corrida; cada sitio está en su punto de la vida a la hora del
 * juego, y la misma hora da el mismo estado. Sin viento ni reloj, lo de antes.
 */
import { describe, expect, it } from "vitest";
import { Matrix4, Vector3 } from "three";
import { perfilDeViento } from "./fdm";
import {
  subidaDeAllen,
  type Termica,
  Termicas,
  VIDA_DE_LA_TERMICA,
  vidaDeLaTermica,
} from "./termicas";
import { Cumulos, EN_PLANTA, medidasDelCumulo } from "../world/cumulos";
import { Bandadas, type Bandada } from "../world/bandadas";
import { ESPECIES } from "../world/aves";

const LLANO = { esAgua: () => false, suelo: () => 0 };
/** Veinte nudos hacia el este, +X: el aire va a donde sopla. */
const VEINTE_NUDOS = 20 * 0.514444;

/** Las térmicas de alrededor de un punto, por el sitio de su suelo. */
function deAlrededor(t: Termicas, x = 0, z = 0, radio = 4000): Termica[] {
  const lista: Termica[] = [];
  t.alrededor(x, z, radio, lista);
  return lista;
}

/**
 * **Lo que dice la cuenta**, sin la tabla que se prueba: `U·∫ perfil(z)/w_eje(z) dz`
 * a pasos de un milímetro de capa, con la subida de Allen **en el eje** de esa
 * térmica —el aire que sube por el eje es el que lo dobla—, y el viento de
 * cada altura de `perfilDeViento`.
 */
function corridoALaCuenta(t: Termica, alto: number, wEstrella: number, viento: number): number {
  const n = 400000;
  let s = 0;
  for (let k = 0; k < n; k++) {
    const z = ((k + 0.5) / n) * alto;
    s += perfilDeViento(z) / subidaDeAllen(t, 0, z, wEstrella);
  }
  return viento * s * (alto / n);
}

describe("la térmica que se tumba con el viento (H252)", () => {
  it("sin viento, la columna sigue vertical y nada cambia", () => {
    const antes = new Termicas(1, LLANO, 7);
    const ahora = new Termicas(1, LLANO, 7);
    ahora.ponerViento(0, 0);
    for (const t of deAlrededor(ahora)) {
      for (const alto of [50, 500, 1000, 1700]) expect(ahora.eje(t, alto)).toEqual([t.x, t.z]);
    }
    for (let k = 0; k < 60; k++) {
      const x = -3000 + k * 101;
      const z = 2500 - k * 83;
      for (const alto of [100, 700, 1400])
        expect(ahora.vertical(x, z, alto)).toBe(antes.vertical(x, z, alto));
    }
    const a: Termica[] = [];
    const b: Termica[] = [];
    antes.alrededor(0, 0, 5000, a);
    ahora.alrededor(0, 0, 5000, b, 900);
    expect(b).toEqual(a);
  });

  it("con viento, el eje a media capa está corrido a sotavento lo que dice la cuenta", () => {
    const t = new Termicas(1, LLANO, 7);
    t.ponerViento(VEINTE_NUDOS, 0);
    const lista = deAlrededor(t);
    expect(lista.length).toBeGreaterThan(10);
    for (const c of lista.slice(0, 6)) {
      const alto = c.techo / 2;
      const [x, z] = t.eje(c, alto);
      const cuenta = corridoALaCuenta(c, alto, t.wEstrella, VEINTE_NUDOS);
      // A sotavento, al este, y nada de lado.
      expect(z).toBe(c.z);
      expect(x - c.x).toBeGreaterThan(0);
      expect((x - c.x) / cuenta).toBeCloseTo(1, 2);
    }
    // Con la media de la tarde, cuatro kilómetros y medio a media capa: casi cinco a uno.
    const media = { ...lista[0]!, fuerza: 1, anchura: 1, techo: t.capa };
    expect(t.eje(media, t.capa / 2)[0] - media.x).toBeGreaterThan(4400);
    expect(t.eje(media, t.capa / 2)[0] - media.x).toBeLessThan(4800);
  });

  it("con viento, sube el aire en el eje corrido y no encima de su suelo", () => {
    const t = new Termicas(1, LLANO, 7);
    t.ponerViento(VEINTE_NUDOS, 0);
    const c = deAlrededor(t).find((x) => x.fuerza > 1)!;
    const alto = 500;
    const [x, z] = t.eje(c, alto);
    // Lo de Allen en el eje, sin reloj: la térmica en su mejor momento.
    expect(t.vertical(x, z, alto)).toBeCloseTo(subidaDeAllen(c, 0, alto, t.wEstrella), 6);
    expect(t.vertical(x, z, alto)).toBeGreaterThan(1.5);
    // Encima de su suelo, a esa altura, ya no es su eje: se ha ido a sotavento.
    const cerca = t.cercana(c.x, c.z, alto)!;
    expect(cerca.termica === c && cerca.distancia < 100).toBe(false);
  });

  it("la franja guardada del avión da lo mismo que buscarla cada vez", () => {
    const seguida = new Termicas(1, LLANO, 7);
    seguida.ponerViento(VEINTE_NUDOS, -0.4 * VEINTE_NUDOS);
    seguida.ponerReloj(16 * 3600);
    // Un avión que vuela y sube: cada paso, a un metro y pico, y la otra sin guardar nada.
    for (let k = 0; k < 3000; k++) {
      const x = k * 1.7;
      const z = -k * 0.9;
      const alto = 150 + k * 0.4;
      const suelta = new Termicas(1, LLANO, 7);
      suelta.ponerViento(VEINTE_NUDOS, -0.4 * VEINTE_NUDOS);
      suelta.ponerReloj(16 * 3600);
      expect(seguida.vertical(x, z, alto)).toBe(suelta.vertical(x, z, alto));
    }
  });

  it("el cúmulo está encima de lo alto de su columna corrida, y lo que funde a blanco es ahí", () => {
    const base = 1300;
    const t = new Termicas(1, LLANO, 7);
    t.ponerViento(VEINTE_NUDOS, 0);
    const nubes = new Cumulos();
    nubes.poner(t, base, 1);
    const c = deAlrededor(t).find((x) => x.suelo + x.techo > base + 300)!;
    const [x, z] = t.eje(c, base - c.suelo);
    const [nx, nz] = nubes.nubeDe(c);
    expect(nx).toBe(x);
    expect(nz).toBe(z);
    expect(x - c.x).toBeGreaterThan(3000);
    // Dentro, encima de la columna corrida; encima de su suelo, nada de esta nube.
    expect(nubes.cuantoDentro(x, base + 100, z)).toBe(1);
    // Y la que se pinta, ahí: la bola del centro de la más cercana al ojo.
    nubes.paso(new Vector3(x, base - 400, z));
    const p = new Vector3().setFromMatrixPosition(nubes.matrizDeBola(0, new Matrix4()));
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(1);
    expect(nubes.puestas).toBeGreaterThan(0);
  });
});

describe("la térmica que nace, vive y se apaga (H252)", () => {
  it("la vida es un seno de medio periodo de quince minutos, y en el mismo sitio nace la siguiente", () => {
    expect(VIDA_DE_LA_TERMICA).toBe(900);
    const t = { fase: 0.2 };
    expect(vidaDeLaTermica(t, 0.3 * 900)).toBeCloseTo(1, 9);
    expect(vidaDeLaTermica(t, 0.8 * 900 - 1e-6)).toBeCloseTo(0, 5);
    expect(vidaDeLaTermica(t, 1.3 * 900)).toBeCloseTo(1, 9);
  });

  it("la misma térmica, a dos horas que dan dos fases distintas, en dos estados; a la misma hora, en el mismo", () => {
    const t = new Termicas(1, LLANO, 7);
    t.ponerViento(VEINTE_NUDOS, 0);
    const c = deAlrededor(t).find((x) => x.fuerza > 1)!;
    const alto = 400;
    const [x, z] = t.eje(c, alto);
    // La hora en que el aire de esa altura salió del suelo con la térmica en su mejor momento.
    const pico = (h: number): number => {
      t.ponerReloj(h);
      return t.vida(c, alto);
    };
    let mejor = 16 * 3600;
    for (let h = 16 * 3600; h < 16 * 3600 + 900; h += 1) if (pico(h) > pico(mejor)) mejor = h;
    t.ponerReloj(mejor);
    const enSuMejor = t.vertical(x, z, alto);
    expect(enSuMejor).toBeGreaterThan(1.5);
    t.ponerReloj(mejor + 0.45 * VIDA_DE_LA_TERMICA);
    const apagandose = t.vertical(x, z, alto);
    expect(apagandose).toBeLessThan(0.2 * enSuMejor);
    // Otro vuelo, a la misma hora: las mismas térmicas, en el mismo estado.
    const otra = new Termicas(1, LLANO, 7);
    otra.ponerViento(VEINTE_NUDOS, 0);
    otra.ponerReloj(mejor + 0.45 * VIDA_DE_LA_TERMICA);
    for (let k = 0; k < 40; k++) {
      const px = x - 1500 + k * 77;
      const pz = z + 900 - k * 51;
      expect(otra.vertical(px, pz, alto)).toBe(t.vertical(px, pz, alto));
    }
  });

  it("el cúmulo crece y se deshace con su térmica, y meterse en uno que se deshace funde a blanco lo que le queda", () => {
    const base = 1300;
    const t = new Termicas(1, LLANO, 7);
    t.ponerViento(VEINTE_NUDOS, 0);
    // Con lo que tapa un FEW, para que lo que se mide sea esta nube y no la de al lado, que con todas se tocan.
    const nubes = new Cumulos();
    nubes.poner(t, base, EN_PLANTA.FEW);
    const c = deAlrededor(t, 0, 0, 8000).find((x) => x.suelo + x.techo > base + 300 && nubes.llevaNube(x))!;
    const alto = base - c.suelo;
    const [x, z] = t.eje(c, alto);
    let mejor = 16 * 3600;
    const vida = (h: number): number => {
      t.ponerReloj(h);
      return t.vida(c, alto);
    };
    for (let h = 16 * 3600; h < 16 * 3600 + 900; h += 1) if (vida(h) > vida(mejor)) mejor = h;
    // En su mejor momento, entera.
    t.ponerReloj(mejor);
    expect(nubes.nubeDe(c)[2]).toBeCloseTo(1, 4);
    // Deshaciéndose: a la misma altura ya no hay nube, y en lo que le queda, abajo, sí.
    const grosor = medidasDelCumulo(c, base).grosor;
    expect(nubes.cuantoDentro(x, base + 0.9 * grosor, z)).toBe(1);
    t.ponerReloj(mejor + 0.4 * VIDA_DE_LA_TERMICA);
    const queda = nubes.nubeDe(c)[2]!;
    expect(queda).toBeGreaterThan(0.2);
    expect(queda).toBeLessThan(0.4);
    expect(nubes.cuantoDentro(x, base + 0.9 * grosor, z)).toBe(0);
    expect(nubes.cuantoDentro(x, base + 20, z)).toBe(1);
    // Deshecha del todo, nada: ni el borde que funde.
    t.ponerReloj(mejor + 0.5 * VIDA_DE_LA_TERMICA - 0.01);
    expect(nubes.cuantoDentro(x, base + 100, z)).toBe(0);
  });

  it("ninguna nace en el mar ni de noche, con viento y con reloj, como antes", () => {
    const mar = (x: number): boolean => x < 0;
    const t = new Termicas(1, { esAgua: (x) => mar(x), suelo: () => 0 }, 3);
    t.ponerViento(-VEINTE_NUDOS, 0);
    t.ponerReloj(15 * 3600);
    const lista: Termica[] = [];
    t.alrededor(0, 0, 8000, lista);
    expect(lista.length).toBeGreaterThan(0);
    for (const c of lista) expect(mar(c.x)).toBe(false);
    // Las de tierra, corridas hacia el mar con el viento de tierra: su suelo sigue en tierra.
    t.alrededor(-3000, 0, 2000, lista, 600);
    for (const c of lista) expect(mar(c.x)).toBe(false);
    const noche = new Termicas(0, LLANO, 3);
    noche.ponerViento(VEINTE_NUDOS, 0);
    noche.ponerReloj(2 * 3600);
    for (let k = 0; k < 30; k++) expect(noche.vertical(k * 97, -k * 61, 500)).toBe(0);
  });
});

describe("las aves de térmica, en la columna corrida y solo en las que suben (H252)", () => {
  const buitre = ESPECIES.find((e) => e.forma === "termica")!;
  function corro(t: Termica): Bandada {
    return {
      id: "corro",
      campo: "x",
      especie: buitre,
      cuantas: 8,
      x: t.x,
      z: t.z,
      radioLargo: 300,
      radioCorto: 300,
      giro: 0,
      altura: 600,
      suelo: t.suelo,
      sentido: 1,
      semilla: 0.4,
      fuente: t,
    };
  }

  it("cada ave gira en la columna a su altura, y sin la térmica subiendo no hay corro", () => {
    const t = new Termicas(1, LLANO, 7);
    t.ponerViento(VEINTE_NUDOS, 0);
    const c = deAlrededor(t).find((x) => x.fuerza > 1)!;
    const aves = new Bandadas(() => 0);
    aves.ponerColumnas((tt, alto, s) => t.columna(tt, alto, s));
    const b = corro(c);
    const salida: Parameters<Bandadas["aves"]>[2] = [];
    let mejor = 16 * 3600;
    const sube = (h: number): number => {
      t.ponerReloj(h);
      return aves.hayCorro(b) ? t.vida(c, 400) : -1;
    };
    for (let h = 16 * 3600; h < 16 * 3600 + 900; h += 1) if (sube(h) > sube(mejor)) mejor = h;
    t.ponerReloj(mejor);
    expect(aves.hayCorro(b)).toBe(true);
    // Busca un instante del corro en que suben dentro de la térmica.
    let visto = 0;
    for (let s = 0; s < 600 && visto < 3; s += 7) {
      const n = aves.aves(b, s, salida);
      for (let i = 0; i < n; i++) {
        const a = salida[i]!;
        const [ex, ez] = t.eje(c, a.y - c.suelo);
        // A su altura, cerca de su eje corrido —el radio del corro—, que no está encima del suelo de la térmica.
        if (Math.hypot(a.x - ex, a.z - ez) < 120) {
          visto++;
          expect(Math.hypot(a.x - c.x, a.z - c.z)).toBeGreaterThan(500);
        }
      }
    }
    expect(visto).toBeGreaterThan(0);
    // Apagándose, sin corro.
    t.ponerReloj(mejor + 0.47 * VIDA_DE_LA_TERMICA);
    expect(aves.hayCorro(b)).toBe(false);
    expect(aves.aves(b, 0, salida)).toBe(0);
  });
});

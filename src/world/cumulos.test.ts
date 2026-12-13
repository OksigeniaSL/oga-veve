import { Matrix4, Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { type Termica, Termicas } from "../flight/termicas";
import {
  BOLAS,
  BORDE_DEL_CUMULO,
  CERCANAS,
  bolasDelCumulo,
  Cumulos,
  cuantoDentroDelCumulo,
  cumulosDelParte,
  EN_PLANTA,
  llevaCumulo,
} from "./cumulos";
import { leerMetar } from "./meteo";
import { msaMasAlta } from "./aproximaciones-publicadas";

/**
 * Unas térmicas con las que se elige cuáles hay: la clase de verdad pone una
 * por casilla y en casi todas sale nube, y así no se puede decir «aquí no hay
 * ninguna» sin medirlo con lo mismo que se prueba.
 */
function termicasDe(lista: readonly Termica[]): Termicas {
  return {
    hay: lista.length > 0,
    alrededor(x: number, z: number, radio: number, salida: Termica[]): number {
      salida.length = 0;
      for (const t of lista) if ((t.x - x) ** 2 + (t.z - z) ** 2 <= radio * radio) salida.push(t);
      return salida.length;
    },
    // Sin viento ni reloj: la columna recta y en su mejor momento, como la de verdad sin ellos.
    hora: null,
    columna(t: Termica, _alto: number, salida: number[]): void {
      salida[0] = t.x;
      salida[1] = t.z;
      salida[2] = 1;
    },
  } as unknown as Termicas;
}

/** Una térmica fuerte, de las que hacen el cúmulo más gordo. */
function termica(x: number, z: number): Termica {
  return { x, z, suelo: 0, fuerza: 1.2, anchura: 1, techo: 2000 };
}

const BASE = 1000;

/** Las bolas de una térmica, como objetos, para mirarlas sin la cuenta que se prueba. */
function bolas(t: Termica): { x: number; y: number; z: number; a: number; v: number }[] {
  const b = new Float64Array(BOLAS * 5);
  bolasDelCumulo(t, BASE, b);
  return Array.from({ length: BOLAS }, (_, i) => ({
    x: b[i * 5]!,
    y: b[i * 5 + 1]!,
    z: b[i * 5 + 2]!,
    a: b[i * 5 + 3]!,
    v: b[i * 5 + 4]!,
  }));
}

/** Si un punto cae dentro de un elipsoide de bola, sin aplastar. */
function dentroDeLaBola(
  b: { x: number; y: number; z: number; a: number; v: number },
  x: number,
  y: number,
  z: number,
): boolean {
  return ((x - b.x) / b.a) ** 2 + ((y - b.y) / b.v) ** 2 + ((z - b.z) / b.a) ** 2 < 1;
}

function puestos(lista: readonly Termica[], base: number | null = BASE): Cumulos {
  const c = new Cumulos();
  c.poner(termicasDe(lista), base, 1);
  return c;
}

describe("dentro de un cúmulo, blanco (H245)", () => {
  const t = termica(0, 0);
  const [centro] = bolas(t);
  const nubes = puestos([t]);

  it("dentro de la bola del centro, del todo", () => {
    expect(nubes.cuantoDentro(centro!.x, centro!.y, centro!.z)).toBe(1);
    // Y en cualquier otra bola, también: es una nube, no la del centro.
    for (const b of bolas(t)) expect(nubes.cuantoDentro(b.x, b.y, b.z)).toBe(1);
  });

  it("fuera, nada: al lado a la misma altura, y por encima de la cima", () => {
    expect(nubes.cuantoDentro(3000, centro!.y, 0)).toBe(0);
    expect(nubes.cuantoDentro(0, centro!.y + centro!.v + BORDE_DEL_CUMULO + 1, 0)).toBe(0);
  });

  it("en el borde, suave: a medio borde de la cima, a medias, y entero al cruzarla", () => {
    const cima = centro!.y + centro!.v;
    const medio = nubes.cuantoDentro(0, cima + BORDE_DEL_CUMULO / 2, 0);
    expect(medio).toBeGreaterThan(0.4);
    expect(medio).toBeLessThan(0.6);
    expect(nubes.cuantoDentro(0, cima - 1, 0)).toBe(1);
    // Y va subiendo a medida que se acerca: no hay un salto en medio.
    let antes = 0;
    for (let d = BORDE_DEL_CUMULO; d >= 0; d -= 5) {
      const ahora = nubes.cuantoDentro(0, cima + d, 0);
      expect(ahora).toBeGreaterThanOrEqual(antes);
      expect(ahora - antes).toBeLessThan(0.2);
      antes = ahora;
    }
  });

  it("bajo la base aplastada no hay nube, aunque la bola sin aplastar llegue", () => {
    // La bola que más baja: su parte de debajo de la base es la que se aplasta.
    const baja = bolas(t).reduce((a, b) => (b.y - b.v < a.y - a.v ? b : a));
    const y = BASE - BORDE_DEL_CUMULO - 5;
    expect(baja.y - baja.v).toBeLessThan(y);
    expect(dentroDeLaBola(baja, baja.x, y, baja.z)).toBe(true);
    expect(nubes.cuantoDentro(baja.x, y, baja.z)).toBe(0);
    // Y justo encima de la base, dentro del todo.
    expect(nubes.cuantoDentro(baja.x, BASE + 1, baja.z)).toBe(1);
  });

  it("la base es plana: todas las bolas bajan hasta ella, y justo encima de la base se está dentro bajo cada una", () => {
    // Térmicas de todos los tamaños y en muchos sitios: la forma sale del azar de cada sitio.
    for (let i = 0; i < 200; i++) {
      const t: Termica = { x: i * 977, z: i * 613, suelo: 0, fuerza: 0.4 + (i % 9) * 0.1, anchura: 0.6 + (i % 5) * 0.15, techo: 1100 + (i % 7) * 150 };
      const n = puestos([t]);
      for (const b of bolas(t)) {
        expect(b.y - b.v, `bola de la térmica ${i}`).toBeLessThan(BASE);
        expect(n.cuantoDentro(b.x, BASE + 1, b.z), `bajo la bola de la térmica ${i}`).toBe(1);
      }
    }
  });

  it("sin cúmulos, nada: sin térmicas, sin base o con la base por encima de lo que suben", () => {
    expect(new Cumulos().cuantoDentro(0, centro!.y, 0)).toBe(0);
    expect(puestos([t], null).cuantoDentro(0, centro!.y, 0)).toBe(0);
    expect(puestos([]).cuantoDentro(0, centro!.y, 0)).toBe(0);
    expect(puestos([t], 2500).cuantoDentro(0, 2600, 0)).toBe(0);
  });

  it("el borde va de cero a uno sin saltos", () => {
    expect(cuantoDentroDelCumulo(BORDE_DEL_CUMULO)).toBe(0);
    expect(cuantoDentroDelCumulo(Infinity)).toBe(0);
    expect(cuantoDentroDelCumulo(0)).toBe(1);
    expect(cuantoDentroDelCumulo(-500)).toBe(1);
  });
});

describe("lo que se nota es lo que se pinta (H245)", () => {
  it("las bolas de la malla son las de la cuenta de estar dentro", () => {
    const t = termica(0, 0);
    const nubes = puestos([t]);
    nubes.paso(new Vector3(5000, 0, 0));
    expect(nubes.puestas).toBe(1);
    const m = new Matrix4();
    const sitio = new Vector3();
    const escala = new Vector3();
    bolas(t).forEach((b, i) => {
      nubes.matrizDeBola(i, m);
      m.decompose(sitio, new Quaternion(), escala);
      expect(sitio.x).toBeCloseTo(b.x, 3);
      expect(sitio.y).toBeCloseTo(b.y, 3);
      expect(sitio.z).toBeCloseTo(b.z, 3);
      expect(escala.x).toBeCloseTo(b.a, 3);
      expect(escala.y).toBeCloseTo(b.v, 3);
    });
  });

  it("las más cercanas, en la malla de más caras, y de la más cercana a la más lejana (H250)", () => {
    // Quince nubes en fila, a setecientos metros una de otra —todas a menos de lo que se mira—, y el ojo junto a la primera.
    const fila = Array.from({ length: 15 }, (_, i) => termica(i * 700, 0));
    const nubes = puestos(fila);
    nubes.paso(new Vector3(-500, 0, 0));
    expect(nubes.puestas).toBe(15);
    expect(nubes.mallaCerca.count).toBe(CERCANAS * BOLAS);
    expect(nubes.malla.count).toBe((15 - CERCANAS) * BOLAS);
    // Las de cerca, con más caras que las de lejos.
    const vertices = (m: { geometry: { getAttribute(n: string): { count: number } } }) => m.geometry.getAttribute("position").count;
    expect(vertices(nubes.mallaCerca)).toBeGreaterThan(4 * vertices(nubes.malla));
    // Y cada bola donde le toca, en la malla que le toca: la última cercana y la primera lejana.
    const m = new Matrix4();
    const sitio = new Vector3();
    for (const n of [CERCANAS - 1, CERCANAS]) {
      const b = bolas(fila[n]!)[0]!;
      nubes.matrizDeBola(n * BOLAS, m).decompose(sitio, new Quaternion(), new Vector3());
      expect(sitio.x, `nube ${n}`).toBeCloseTo(b.x, 3);
    }
  });

  it("con el ojo dentro, el cielo sabe que está en la nube y esa nube no se pinta; al salir, vuelve", () => {
    const t = termica(0, 0);
    const otra = termica(4000, 0);
    const nubes = puestos([t, otra]);
    const [centro] = bolas(t);
    const escala = new Vector3();
    const m = new Matrix4();
    const escalaDe = (i: number): number => {
      nubes.matrizDeBola(i, m);
      m.decompose(new Vector3(), new Quaternion(), escala);
      return escala.x;
    };

    nubes.paso(new Vector3(centro!.x, centro!.y, centro!.z));
    expect(nubes.enElOjo).toBe(1);
    expect(nubes.puestas).toBe(2);
    // La nube del ojo, la más cercana, es la primera: sus seis bolas, a cero.
    for (let b = 0; b < BOLAS; b++) expect(escalaDe(b)).toBe(0);
    // Y la otra, a la vista.
    for (let b = 0; b < BOLAS; b++) expect(escalaDe(BOLAS + b)).toBeGreaterThan(100);

    // Sale por arriba, sin moverse una casilla: vuelve a pintarse.
    nubes.paso(new Vector3(centro!.x, centro!.y + 3000, centro!.z));
    expect(nubes.enElOjo).toBe(0);
    for (let b = 0; b < BOLAS; b++) expect(escalaDe(b)).toBeGreaterThan(100);
  });

  it("dentro de una nube, la de al lado que se toca con ella tampoco se pinta: sus caras quedarían a la vista", () => {
    const t = termica(0, 0);
    const pegada = termica(700, 0);
    const lejos = termica(6000, 0);
    const nubes = puestos([t, pegada, lejos]);
    const [centro] = bolas(t);
    const m = new Matrix4();
    const escala = new Vector3();
    const escalaDe = (i: number): number => {
      nubes.matrizDeBola(i, m);
      m.decompose(new Vector3(), new Quaternion(), escala);
      return escala.x;
    };
    // La de al lado llega a menos de doscientos metros del ojo: es la que se vería.
    const deLaPegada = bolas(pegada);
    const ojo = new Vector3(centro!.x, centro!.y, centro!.z);
    const cerca = deLaPegada.some((b) => Math.hypot(b.x - ojo.x, (b.y - ojo.y) * (b.a / b.v), b.z - ojo.z) < b.a + 200);
    expect(cerca).toBe(true);

    nubes.paso(ojo);
    expect(nubes.enElOjo).toBe(1);
    for (let b = 0; b < 2 * BOLAS; b++) expect(escalaDe(b)).toBe(0);
    for (let b = 2 * BOLAS; b < 3 * BOLAS; b++) expect(escalaDe(b)).toBeGreaterThan(100);

    // Fuera, por debajo de la base, todas a la vista otra vez.
    nubes.paso(new Vector3(centro!.x, BASE - 300, centro!.z));
    expect(nubes.enElOjo).toBe(0);
    for (let b = 0; b < 3 * BOLAS; b++) expect(escalaDe(b)).toBeGreaterThan(100);
  });

  it("con las térmicas de verdad, una nube encima de la térmica y nada lejos de todas", () => {
    const termicas = new Termicas(1, { esAgua: () => false, suelo: () => 0 }, 7);
    const nubes = new Cumulos();
    nubes.poner(termicas, 1900, 1);
    const cerca: Termica[] = [];
    termicas.alrededor(0, 0, 5000, cerca);
    const conNube = cerca.filter((c) => c.suelo + c.techo > 1900);
    expect(conNube.length).toBeGreaterThan(0);
    const c = conNube[0]!;
    const b = new Float64Array(BOLAS * 5);
    bolasDelCumulo(c, 1900, b);
    expect(nubes.cuantoDentro(b[0]!, b[1]!, b[2]!)).toBe(1);
    // A la altura de la nube, en el aire de debajo de la base: nada.
    expect(nubes.cuantoDentro(c.x, 1700, c.z)).toBe(0);
  });
});

/**
 * **Lo que tapan en planta**, de 0 a 1: los círculos de las bolas de las
 * nubes que hay, vistos desde arriba, en un cuadrado de `lado` m cada `paso`
 * m. Sin pasar por `cuantoDentro`: es otra forma de contar lo mismo.
 */
function tapadoEnPlanta(termicas: Termicas, base: number, cobertura: number, lado = 8000, paso = 40): number {
  const n = Math.round(lado / paso);
  const tapado = new Uint8Array(n * n);
  const cerca: Termica[] = [];
  termicas.alrededor(lado / 2, lado / 2, lado, cerca);
  const b = new Float64Array(BOLAS * 5);
  for (const c of cerca) {
    if (!llevaCumulo(c, base, cobertura)) continue;
    bolasDelCumulo(c, base, b);
    for (let k = 0; k < BOLAS; k++) {
      const x = b[k * 5]!;
      const z = b[k * 5 + 2]!;
      const r = b[k * 5 + 3]!;
      for (let i = Math.max(0, Math.floor((x - r) / paso)); i <= Math.min(n - 1, Math.floor((x + r) / paso)); i++)
        for (let j = Math.max(0, Math.floor((z - r) / paso)); j <= Math.min(n - 1, Math.floor((z + r) / paso)); j++)
          if (((i + 0.5) * paso - x) ** 2 + ((j + 0.5) * paso - z) ** 2 < r * r) tapado[i * n + j] = 1;
    }
  }
  return tapado.reduce((s, v) => s + v, 0) / (n * n);
}

describe("el campo de cúmulos tapa lo que dice el parte (H245)", () => {
  // La tarde más caliente sobre tierra llana: todas las térmicas llegan a la base.
  const termicas = new Termicas(1, { esAgua: () => false, suelo: () => 0 }, 7);
  const BASE_DEL_DIA = 1375;

  it("FEW tapa en planta como mucho sus dos octas, y algo", () => {
    const few = tapadoEnPlanta(termicas, BASE_DEL_DIA, EN_PLANTA.FEW);
    expect(few).toBeGreaterThan(0.03);
    expect(few).toBeLessThanOrEqual(2 / 8);
  });

  it("SCT tapa más que FEW, y como mucho sus cuatro octas", () => {
    const few = tapadoEnPlanta(termicas, BASE_DEL_DIA, EN_PLANTA.FEW);
    const sct = tapadoEnPlanta(termicas, BASE_DEL_DIA, EN_PLANTA.SCT);
    expect(sct).toBeGreaterThan(few * 1.5);
    expect(sct).toBeLessThanOrEqual(4 / 8);
  });

  it("con CAVOK o NSC, por encima de lo que callan: 1500 m o la MSA más alta, con lo menos que es una capa", () => {
    // 31/10: el aire condensa a 2625 m sobre el campo, por encima de los 1500 que calla el CAVOK.
    for (const cielo of ["CAVOK", "9999 NSC"]) {
      const seco = leerMetar(`METAR SGAS 101400Z 18012KT ${cielo} 31/10 Q1012`);
      expect(cumulosDelParte(seco), cielo).toEqual({ base: 2625, cobertura: EN_PLANTA.FEW });
      // Con una MSA más alta que eso, tampoco: lo que callan llega hasta ella.
      expect(cumulosDelParte(seco, 3000), cielo).toBeNull();
    }
    // Con la de Los Rodeos, 14.500 ft sobre un campo a 632 m, ninguno.
    expect(msaMasAlta("GCXO")).toBe(14500);
    expect(
      cumulosDelParte(leerMetar("METAR GCXO 101400Z 36008KT CAVOK 31/10 Q1018"), 14500 * 0.3048 - 632),
    ).toBeNull();
    expect(msaMasAlta("ZZZZ")).toBeNull();
    // NCD, SKC y CLR no dejan nada, ni arriba.
    for (const cielo of ["9999 NCD", "9999 SKC", "9999 CLR"])
      expect(cumulosDelParte(leerMetar(`METAR SGAS 101400Z 18012KT ${cielo} 31/10 Q1012`)), cielo).toBeNull();
  });

  it("con CAVOK, ninguna, aunque el rocío diera condensación por debajo de lo que calla: térmicas azules", () => {
    const parte = cumulosDelParte(leerMetar("METAR GCXO 101400Z 36008KT CAVOK 27/16 Q1018"));
    expect(parte).toBeNull();
    expect(tapadoEnPlanta(termicas, BASE_DEL_DIA, parte?.cobertura ?? 0)).toBe(0);
    const nubes = new Cumulos();
    nubes.poner(termicas, BASE_DEL_DIA, parte?.cobertura ?? 0);
    nubes.paso(new Vector3(0, 1700, 0));
    expect(nubes.puestas).toBe(0);
  });

  it("el parte dice la base y lo que tapa: la capa más baja que no cubre", () => {
    expect(cumulosDelParte(leerMetar("METAR GCXO 101400Z 36008KT 9999 FEW045 SCT080 27/16 Q1018"))).toEqual({
      base: 1372,
      cobertura: EN_PLANTA.FEW,
    });
    expect(cumulosDelParte(leerMetar("METAR SGAS 101400Z 18012KT 9999 SCT035 31/18 Q1012"))?.cobertura).toBe(
      EN_PLANTA.SCT,
    );
    // Cubierto por debajo: ni sol que haga el cúmulo ni forma de verlo.
    expect(cumulosDelParte(leerMetar("METAR SGAS 101400Z 18012KT 9999 OVC010 22/18 Q1012"))).toBeNull();
    // Un jirón muy por debajo de donde condensa la térmica no es su cúmulo: el de encima, sí.
    // Y la base medida manda sobre la calculada cuando están cerca: FEW040 con 31/18, a 1219 m.
    expect(cumulosDelParte(leerMetar("METAR SGAS 101400Z 18012KT 9999 FEW040 31/18 Q1012"))?.base).toBe(1219);
    expect(
      cumulosDelParte(leerMetar("METAR GCXO 011930Z 29014KT 9999 FEW002 BKN010 21/18 Q1021")),
    ).toEqual({ base: 305, cobertura: EN_PLANTA.BKN });
    // Sin parte, no lo dice: lo decide lo que ya había. Ver `ponerLasTermicas` en `game.ts`.
    expect(cumulosDelParte(undefined)).toBeUndefined();
  });
});

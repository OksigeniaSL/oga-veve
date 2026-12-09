import { describe, expect, it } from "vitest";
import type { BufferGeometry, Mesh } from "three";
import { AguaDeLasLagunas, laminaDeLasLagunas, type Laguna } from "./lagunas";
import { conSuAerodromo, SCENARIOS, type Scenario } from "./scenarios";
import { Terrain } from "./terrain";
import { sueloEn } from "./superficie";
import { percanceEnElAgua } from "../flight/percance";

/*
 * **Los ríos con cuesta** (H220, ADR 0032). Lo que corre y baja no puede ser
 * una lámina plana, así que la enmienda H204 los dejó fuera y el mundo los
 * daba por tierra. Aquí se mira que un río con una cota por vértice es agua
 * a la cota de su cauce en cada punto, que esa cota baja aguas abajo, que la
 * orilla de fuera no es agua, y que lo que se pisa es la lámina que se ve.
 */

/** La altura de la lámina dibujada sobre (x, z), interpolada, o `null`. */
function alturaDeLaLamina(geo: BufferGeometry, x: number, z: number): number | null {
  const p = geo.getAttribute("position");
  for (let i = 0; i < p.count; i += 3) {
    const ax = p.getX(i);
    const az = p.getZ(i);
    const e1x = p.getX(i + 1) - ax;
    const e1z = p.getZ(i + 1) - az;
    const e2x = p.getX(i + 2) - ax;
    const e2z = p.getZ(i + 2) - az;
    const det = e1x * e2z - e2x * e1z;
    if (det === 0) continue;
    const u = ((x - ax) * e2z - e2x * (z - az)) / det;
    const v = (e1x * (z - az) - (x - ax) * e1z) / det;
    if (u < -1e-9 || v < -1e-9 || u + v > 1 + 1e-9) continue;
    return p.getY(i) + u * (p.getY(i + 1) - p.getY(i)) + v * (p.getY(i + 2) - p.getY(i));
  }
  return null;
}

describe("un río con cuesta, sin mapas", () => {
  /*
   * Un kilómetro de río, de treinta metros de ancho, que baja de cien metros
   * a ochenta de oeste a este: un vértice cada cuarenta metros en cada
   * orilla, como los deja el extractor, y cada uno a la cota de su tramo.
   */
  const norte: number[] = [];
  const sur: number[] = [];
  for (let x = 0; x <= 1000; x += 40) {
    norte.push(x, -15);
    sur.push(x, 15);
  }
  const vertices = [...norte];
  for (let i = sur.length - 2; i >= 0; i -= 2) vertices.push(sur[i]!, sur[i + 1]!);
  const cotaDelCauce = (x: number): number => 100 - (20 * x) / 1000;
  const cotas: number[] = [];
  for (let i = 0; i < vertices.length; i += 2) cotas.push(cotaDelCauce(vertices[i]!));
  // `cota` es la de arriba: la lámina plana de antes, que no bajaba.
  const rio: Laguna = { de: "río", cota: 100, exterior: vertices, islas: [], cotas };
  const balsa: Laguna = { de: "balsa", cota: 30, exterior: [2000, 0, 2040, 0, 2040, 40, 2000, 40], islas: [] };

  it("dentro es agua a la cota del cauce en ese punto, y baja aguas abajo", () => {
    const agua = new AguaDeLasLagunas([rio, balsa]);
    for (const x of [20, 333, 500, 777, 980]) {
      expect(agua.cotaEn(x, 0), `en x = ${x}`).toBeCloseTo(cotaDelCauce(x), 6);
      expect(agua.cotaEn(x, 12), `junto a la orilla sur, en x = ${x}`).toBeCloseTo(cotaDelCauce(x), 6);
    }
    expect(agua.cotaEn(100, 0)! - agua.cotaEn(900, 0)!).toBeCloseTo(16, 6);
    // Y la balsa de al lado sigue plana, a la suya.
    expect(agua.cotaEn(2020, 20)).toBe(30);
  });

  it("la orilla de fuera no es agua", () => {
    const agua = new AguaDeLasLagunas([rio, balsa]);
    for (const x of [20, 500, 980]) {
      expect(agua.cotaEn(x, 17)).toBeNull();
      expect(agua.cotaEn(x, -17)).toBeNull();
    }
    expect(agua.cotaEn(-3, 0)).toBeNull();
    expect(agua.cotaEn(1003, 0)).toBeNull();
  });

  it("lo que se pisa es la lámina que se ve, también donde baja", () => {
    const agua = new AguaDeLasLagunas([rio]);
    const geo = laminaDeLasLagunas([rio]);
    for (let x = 5; x < 1000; x += 37)
      for (const z of [-13, -4, 0, 9, 14]) expect(alturaDeLaLamina(geo, x, z)).toBeCloseTo(agua.cotaEn(x, z)!, 4);
    expect(alturaDeLaLamina(geo, 500, 20)).toBeNull();
  });
});

const fs = (
  globalThis as unknown as { process: { getBuiltinModule(n: string): unknown } }
).process.getBuiltinModule("node:fs") as { readFileSync(ruta: string, codificacion?: string): Uint8Array | string };

function lagunasDe(id: string): Laguna[] {
  return (JSON.parse(fs.readFileSync(`data/terrain/lagunas/${id}.json`, "utf8") as string) as { lagunas: Laguna[] })
    .lagunas;
}

async function mundo(id: string, conLagunas: boolean): Promise<{ t: Terrain; s: Scenario }> {
  const base = await conSuAerodromo(SCENARIOS.find((e) => e.id === id)!);
  const b = fs.readFileSync(`data/terrain/${id}.bin`) as Uint8Array;
  const datos = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const s: Scenario = {
    ...base,
    relieve: { datos, resolucion: Math.round(Math.sqrt(datos.length)) },
    ...(conLagunas ? { lagunas: lagunasDe(id) } : {}),
  };
  return { t: new Terrain(s), s };
}

const pares = (plano: readonly number[]): [number, number][] => {
  const p: [number, number][] = [];
  for (let i = 0; i < plano.length; i += 2) p.push([plano[i]!, plano[i + 1]!]);
  return p;
};

function dentro(anillo: readonly [number, number][], x: number, z: number): boolean {
  let si = false;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [xa, za] = anillo[i]!;
    const [xb, zb] = anillo[j]!;
    if (za > z !== zb > z && x < ((xb - xa) * (z - za)) / (zb - za) + xa) si = !si;
  }
  return si;
}

function aLaOrilla(anillo: readonly [number, number][], x: number, z: number): number {
  let d = Infinity;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [ax, az] = anillo[j]!;
    const [bx, bz] = anillo[i]!;
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return d;
}

/** El punto del río más lejos de su orilla a menos de cuarenta metros de un vértice. */
function enMedioDelCauce(orilla: readonly [number, number][], [vx, vz]: readonly [number, number]): { x: number; z: number } {
  let mejor = { x: vx, z: vz, d: -1 };
  for (let z = vz - 40; z <= vz + 40; z += 0.5)
    for (let x = vx - 40; x <= vx + 40; x += 0.5) {
      if (!dentro(orilla, x, z)) continue;
      const d = aLaOrilla(orilla, x, z);
      if (d > mejor.d) mejor = { x, z, d };
    }
  return mejor;
}

describe("un río con cuesta, con el relieve de verdad", () => {
  /*
   * El arroyo más empinado de los de Pedro Juan Caballero: tres kilómetros
   * entre el monte, de unos seis metros de ancho, que baja casi ciento
   * setenta. Antes de la H220 no era agua en ningún sitio.
   */
  it("un arroyo de Pedro Juan es agua a la cota de su cauce, arriba y abajo, y su orilla de fuera no", async () => {
    const rio = lagunasDe("pedro-juan").find((l) => l.de === "way/1309045889")!;
    expect(rio.cotas?.length).toBe(rio.exterior.length / 2);
    const orilla = pares(rio.exterior);
    const cotas = rio.cotas!;
    const arriba = enMedioDelCauce(orilla, orilla[cotas.indexOf(Math.max(...cotas))]!);
    const abajo = enMedioDelCauce(orilla, orilla[cotas.indexOf(Math.min(...cotas))]!);

    const antes = await mundo("pedro-juan", false);
    const { t, s } = await mundo("pedro-juan", true);
    const agua = new AguaDeLasLagunas(lagunasDe("pedro-juan"));
    const malla = t.group.getObjectByName("lago:lagunas") as Mesh;
    for (const [nombre, p] of [["arriba", arriba], ["abajo", abajo]] as const) {
      // Lo que pasaba: el mundo no lo sabía agua.
      expect(antes.t.esAgua(p.x, p.z), nombre).toBe(false);
      expect(t.esAgua(p.x, p.z), nombre).toBe(true);
      const cota = agua.cotaEn(p.x, p.z)!;
      // A la cota del cauce: la del relieve en ese tramo, no la de otro.
      const relieve = antes.t.sampleSurface(p.x, p.z);
      expect(Math.abs(cota - relieve), `${nombre}: lámina ${cota}, relieve ${relieve}`).toBeLessThan(3);
      // Se pisa a la lámina, o al suelo si asoma por encima, como en una laguna.
      expect(t.sampleSurface(p.x, p.z)).toBeCloseTo(Math.max(cota, relieve), 6);
      // Y la lámina dibujada pasa por ese mismo punto, a esa misma altura.
      expect(alturaDeLaLamina(malla.geometry, p.x, p.z)).toBeCloseTo(cota, 2);
      // Posarse en él es el percance del agua.
      const superficie = sueloEn(s, p.x, p.z).superficie;
      expect(superficie).toBe("campo");
      expect(percanceEnElAgua({ agua: true, enElSuelo: true, enLaPista: false, superficie, flotadores: false })).toBe(true);
    }
    // Baja aguas abajo, y lo que baja el relieve.
    expect(agua.cotaEn(arriba.x, arriba.z)! - agua.cotaEn(abajo.x, abajo.z)!).toBeGreaterThan(120);

    // A quince metros de la orilla, por fuera, tierra.
    let fuera = 0;
    for (let k = 0; k < orilla.length; k += 3) {
      const [ax, az] = orilla[k]!;
      const [bx, bz] = orilla[(k + 1) % orilla.length]!;
      const largo = Math.hypot(bx - ax, bz - az) || 1;
      let nx = (bz - az) / largo;
      let nz = -(bx - ax) / largo;
      const mx = (ax + bx) / 2;
      const mz = (az + bz) / 2;
      if (dentro(orilla, mx + nx * 0.5, mz + nz * 0.5)) {
        nx = -nx;
        nz = -nz;
      }
      const x = mx + nx * 15;
      const z = mz + nz * 15;
      if (dentro(orilla, x, z) || aLaOrilla(orilla, x, z) < 14) continue;
      fuera++;
      expect(t.esAgua(x, z), `fuera del lado ${k}`).toBe(false);
      expect(alturaDeLaLamina(malla.geometry, x, z), `lámina fuera del lado ${k}`).toBeNull();
    }
    expect(fuera).toBeGreaterThan(30);
  });
});

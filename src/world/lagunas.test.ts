import { describe, expect, it } from "vitest";
import type { Mesh } from "three";
import { AguaDeLasLagunas, laminaDeLasLagunas, type Laguna } from "./lagunas";
import { conSuAerodromo, SCENARIOS, type Scenario } from "./scenarios";
import { Terrain } from "./terrain";
import { sueloEn } from "./superficie";
import { percanceEnElAgua } from "../flight/percance";
import { enEjesDePista } from "./rumbo";

/*
 * **Las lagunas de OpenStreetMap** (H204, ADR 0032). Se veían en la
 * fotografía y la física no las sabía: posarse en una era aterrizar en un
 * potrero. Aquí se mira, con el relieve y las lagunas de verdad, que de un
 * mismo contorno salen el agua que se pisa y la lámina que se ve, que la
 * orilla de fuera y las islas son tierra, y que fuera de las lagunas el
 * mundo sabe lo mismo que sabía.
 */

const fs = (
  globalThis as unknown as { process: { getBuiltinModule(n: string): unknown } }
).process.getBuiltinModule("node:fs") as {
  readFileSync(ruta: string, codificacion?: string): Uint8Array | string;
  existsSync(ruta: string): boolean;
};

function relieve(id: string): Scenario["relieve"] {
  const b = fs.readFileSync(`data/terrain/${id}.bin`) as Uint8Array;
  const datos = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  return { datos, resolucion: Math.round(Math.sqrt(datos.length)) };
}

function lagunasDe(id: string): Laguna[] {
  return (JSON.parse(fs.readFileSync(`data/terrain/lagunas/${id}.json`, "utf8") as string) as { lagunas: Laguna[] })
    .lagunas;
}

async function mundo(id: string, conLagunas: boolean): Promise<{ t: Terrain; s: Scenario }> {
  const base = await conSuAerodromo(SCENARIOS.find((e) => e.id === id)!);
  const s: Scenario = {
    ...base,
    relieve: relieve(id),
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

/** El punto de dentro de un anillo más lejos de su orilla. */
function elMasAdentro(anillo: readonly [number, number][]): { x: number; z: number; d: number } {
  const xs = anillo.map((p) => p[0]);
  const zs = anillo.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  let mejor = { x: 0, z: 0, d: -1 };
  for (let z = z0; z <= z1; z += 4)
    for (let x = x0; x <= x1; x += 4) {
      if (!dentro(anillo, x, z)) continue;
      const d = aLaOrilla(anillo, x, z);
      if (d > mejor.d) mejor = { x, z, d };
    }
  return mejor;
}

/** Si la malla tiene un triángulo sobre (x, z), y a qué altura. */
function laminaEn(malla: Mesh, x: number, z: number): number | null {
  const p = malla.geometry.getAttribute("position");
  for (let i = 0; i < p.count; i += 3) {
    const ax = p.getX(i);
    const az = p.getZ(i);
    const bx = p.getX(i + 1);
    const bz = p.getZ(i + 1);
    const cx = p.getX(i + 2);
    const cz = p.getZ(i + 2);
    const d1 = (x - bx) * (az - bz) - (ax - bx) * (z - bz);
    const d2 = (x - cx) * (bz - cz) - (bx - cx) * (z - cz);
    const d3 = (x - ax) * (cz - az) - (cx - ax) * (z - az);
    const neg = d1 < 0 || d2 < 0 || d3 < 0;
    const pos = d1 > 0 || d2 > 0 || d3 > 0;
    if (!(neg && pos)) return p.getY(i);
  }
  return null;
}

describe("las lagunas de OpenStreetMap, con el relieve de verdad", () => {
  it("la laguna Pytã, junto a Silvio Pettirossi, es agua y se ve; su orilla de fuera, no", async () => {
    const pyta = lagunasDe("pettirossi").find((l) => l.de === "way/276975548")!;
    expect(pyta.nombre).toBe("laguna Pytã");
    const orilla = pares(pyta.exterior);
    const c = elMasAdentro(orilla);
    expect(c.d).toBeGreaterThan(60);

    // Lo que pasaba: el mundo no la sabía agua.
    const antes = await mundo("pettirossi", false);
    expect(antes.t.esAgua(c.x, c.z)).toBe(false);

    const { t, s } = await mundo("pettirossi", true);
    expect(t.esAgua(c.x, c.z)).toBe(true);
    // Se pisa a la cota de su lámina, o al suelo si asoma por encima: como el mar.
    expect(t.sampleSurface(c.x, c.z)).toBeCloseTo(Math.max(pyta.cota, antes.t.sampleSurface(c.x, c.z)), 6);
    // Y la lámina dibujada está sobre ese mismo punto, a esa misma cota.
    const malla = t.group.getObjectByName("lago:lagunas") as Mesh;
    expect(malla).toBeTruthy();
    expect(laminaEn(malla, c.x, c.z)).toBeCloseTo(pyta.cota, 3);

    // Posarse en ella es el percance del agua: es campo, no pista ni pavimento.
    const superficie = sueloEn(s, c.x, c.z).superficie;
    expect(superficie).toBe("campo");
    const alli = { agua: t.esAgua(c.x, c.z), enElSuelo: true, enLaPista: false, superficie };
    expect(percanceEnElAgua({ ...alli, flotadores: false })).toBe(true);
    expect(percanceEnElAgua({ ...alli, flotadores: true })).toBe(false);

    // A quince metros de la orilla, por fuera, tierra, y sin lámina.
    let fuera = 0;
    for (let k = 0; k < orilla.length; k++) {
      const [ax, az] = orilla[k]!;
      const [bx, bz] = orilla[(k + 1) % orilla.length]!;
      const mx = (ax + bx) / 2;
      const mz = (az + bz) / 2;
      const largo = Math.hypot(bx - ax, bz - az) || 1;
      // La normal del lado, hacia fuera de la laguna.
      let nx = (bz - az) / largo;
      let nz = -(bx - ax) / largo;
      if (dentro(orilla, mx + nx * 2, mz + nz * 2)) {
        nx = -nx;
        nz = -nz;
      }
      const x = mx + nx * 15;
      const z = mz + nz * 15;
      if (dentro(orilla, x, z) || aLaOrilla(orilla, x, z) < 14) continue;
      fuera++;
      expect(t.esAgua(x, z), `fuera del lado ${k}`).toBe(false);
      expect(laminaEn(malla, x, z), `lámina fuera del lado ${k}`).toBeNull();
    }
    expect(fuera).toBeGreaterThan(10);
  });

  it("la isla de un embalse, al sur de la pista de Asunción, es tierra", async () => {
    const embalse = lagunasDe("pettirossi").find((l) => l.de === "relation/2319634")!;
    expect(embalse.islas.length).toBe(1);
    const isla = elMasAdentro(pares(embalse.islas[0]!));
    const agua = (() => {
      // El agua: el punto de dentro del contorno más lejos de la orilla y de la isla.
      const orilla = pares(embalse.exterior);
      const islaP = pares(embalse.islas[0]!);
      let mejor = { x: 0, z: 0, d: -1 };
      for (const [x0, z0] of orilla)
        for (let k = 1; k < 20; k++) {
          const x = x0 + ((isla.x - x0) * k) / 20;
          const z = z0 + ((isla.z - z0) * k) / 20;
          if (!dentro(orilla, x, z) || dentro(islaP, x, z)) continue;
          const d = Math.min(aLaOrilla(orilla, x, z), aLaOrilla(islaP, x, z));
          if (d > mejor.d) mejor = { x, z, d };
        }
      return mejor;
    })();
    const { t } = await mundo("pettirossi", true);
    expect(t.esAgua(agua.x, agua.z)).toBe(true);
    expect(t.esAgua(isla.x, isla.z)).toBe(false);
    const malla = t.group.getObjectByName("lago:lagunas") as Mesh;
    expect(laminaEn(malla, isla.x, isla.z)).toBeNull();
    expect(laminaEn(malla, agua.x, agua.z)).toBeCloseTo(embalse.cota, 3);
  });

  it("y fuera de las lagunas no cambia nada: ni el agua ni el suelo de vuelo", async () => {
    const con = (await mundo("pettirossi", true)).t;
    const sin = (await mundo("pettirossi", false)).t;
    const agua = new AguaDeLasLagunas(lagunasDe("pettirossi"));
    let mirados = 0;
    let enLagunas = 0;
    const cambios: string[] = [];
    for (let x = -11000; x <= 11000; x += 50)
      for (let z = -11000; z <= 11000; z += 50) {
        if (agua.cotaEn(x, z) !== null) {
          enLagunas++;
          continue;
        }
        mirados++;
        if (con.esAgua(x, z) !== sin.esAgua(x, z) || con.sampleSurface(x, z) !== sin.sampleSurface(x, z))
          cambios.push(`${x}, ${z}`);
      }
    expect(mirados).toBeGreaterThan(190000);
    expect(enLagunas).toBeGreaterThan(500);
    expect(cambios).toEqual([]);
  });

  /*
   * Y la pista con su franja: en las lagunas de todos los escenarios que las
   * traen, ninguna la pisa. Si un día OpenStreetMap pone una balsa encima, el
   * percance no saltaría —la franja nunca es campo—, pero la lámina se
   * dibujaría sobre el asfalto.
   */
  for (const id of ["pettirossi", "barajas", "gran-canaria", "tenerife-norte", "cuatro-vientos", "la-gomera", "guarani"])
    it(`${id}: ninguna laguna pisa la franja de la pista`, async () => {
      if (!fs.existsSync(`data/terrain/lagunas/${id}.json`)) return;
      const s = await conSuAerodromo(SCENARIOS.find((e) => e.id === id)!);
      const agua = new AguaDeLasLagunas(lagunasDe(id));
      const r = s.runway;
      const h = (r.heading * Math.PI) / 180;
      const pisadas: string[] = [];
      for (let a = -r.length / 2 - 60; a <= r.length / 2 + 60; a += 5)
        for (let cruz = -r.width; cruz <= r.width; cruz += r.width / 4) {
          const x = r.x + Math.sin(h) * a + Math.cos(h) * cruz;
          const z = r.z - Math.cos(h) * a + Math.sin(h) * cruz;
          const ejes = enEjesDePista(x, z, r.x, r.z, r.heading);
          if (Math.abs(ejes.along) > r.length / 2 + 60 || Math.abs(ejes.across) > r.width) continue;
          if (agua.cotaEn(x, z) !== null) pisadas.push(`${a}, ${cruz}`);
        }
      expect(pisadas).toEqual([]);
    });
});

describe("el agua de las lagunas, sin mapas", () => {
  // Un cuadrado de cien metros con una isla de veinte en medio.
  const cuadrado: Laguna = {
    de: "prueba",
    cota: 12,
    exterior: [0, 0, 100, 0, 100, 100, 0, 100],
    islas: [[40, 40, 60, 40, 60, 60, 40, 60]],
  };
  const otra: Laguna = { de: "otra", cota: 30, exterior: [500, 500, 520, 500, 520, 520, 500, 520], islas: [] };

  it("dentro, la cota; en la isla y fuera, nada", () => {
    const agua = new AguaDeLasLagunas([cuadrado, otra]);
    expect(agua.cotaEn(10, 10)).toBe(12);
    expect(agua.cotaEn(90, 50)).toBe(12);
    expect(agua.cotaEn(50, 50)).toBeNull();
    expect(agua.cotaEn(-1, 50)).toBeNull();
    expect(agua.cotaEn(101, 50)).toBeNull();
    expect(agua.cotaEn(510, 510)).toBe(30);
    expect(agua.cotaEn(300, 300)).toBeNull();
    expect(new AguaDeLasLagunas([]).cotaEn(0, 0)).toBeNull();
  });

  it("la lámina tapa el agua y deja la isla, toda hacia arriba y a su cota", () => {
    const geo = laminaDeLasLagunas([cuadrado]);
    const p = geo.getAttribute("position");
    let superficie = 0;
    for (let i = 0; i < p.count; i += 3) {
      const cruz =
        (p.getX(i + 1) - p.getX(i)) * (p.getZ(i + 2) - p.getZ(i)) -
        (p.getZ(i + 1) - p.getZ(i)) * (p.getX(i + 2) - p.getX(i));
      // Hacia arriba con la Z al sur: el sentido de las agujas vistas desde arriba.
      expect(cruz).toBeLessThan(0);
      superficie += -cruz / 2;
      expect(p.getY(i)).toBe(12);
    }
    expect(superficie).toBeCloseTo(100 * 100 - 20 * 20, 6);
  });
});

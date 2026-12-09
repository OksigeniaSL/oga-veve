import { describe, expect, it } from "vitest";
import type { BufferGeometry } from "three";
import { AguaDeLasLagunas, laminaDeLasLagunas, type Laguna } from "./lagunas";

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

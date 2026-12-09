/**
 * **Las palas que tocan la pista** (#90, H233): la que toca queda abajo y
 * doblada hacia atrás; las demás, el buje y la geometría de fuera, como
 * estaban. Ver `palas-dobladas.ts`.
 */
import { describe, expect, it } from "vitest";
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from "three";
import { DOBLA_DESDE, doblarLasPalas, rumbosDeLasPalas } from "./palas-dobladas";

/** Una hélice de dos palas de un metro, como las del dibujo: buje en el centro y palas por el eje Y. */
function helice(giro: number): { eje: Group; palas: Mesh[] } {
  const eje = new Group();
  const palas = [1, -1].map((lado, i) => {
    const g = new BoxGeometry(0.1, 1, 0.02, 1, 10, 1);
    g.translate(0, lado * 0.5, 0);
    const m = new Mesh(g, new MeshBasicMaterial());
    m.name = `pala-${i + 1}`;
    eje.add(m);
    return m;
  });
  const buje = new Mesh(new BoxGeometry(0.2, 0.2, 0.2), new MeshBasicMaterial());
  buje.name = "buje";
  eje.add(buje);
  eje.rotation.z = giro;
  eje.updateWorldMatrix(true, true);
  return { eje, palas };
}

/** Los vértices de una malla, en el mundo. */
function enElMundo(m: Mesh): Vector3[] {
  m.updateWorldMatrix(true, false);
  const pos = m.geometry.getAttribute("position");
  const salida: Vector3[] = [];
  for (let i = 0; i < pos.count; i++) salida.push(new Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld));
  return salida;
}

describe("las palas que tocan la pista", () => {
  it("la que toca queda abajo y doblada hacia la cola; la otra, entera", () => {
    // Casi de canto: la pala de abajo es la segunda, a 80° de la vertical.
    const { eje, palas } = helice(1.4);
    const otraAntes = palas[0]!.geometry;
    const deshacer = doblarLasPalas([eje]);
    // Girada lo justo: menos de media vuelta de pala.
    expect(Math.abs(eje.rotation.z - 1.4)).toBeLessThanOrEqual(Math.PI / 2 + 1e-9);
    const abajo = enElMundo(palas[1]!);
    const punta = abajo.reduce((a, b) => (b.y < a.y ? b : a));
    // Abajo de verdad: la punta sale por debajo del buje y no hacia un lado.
    expect(Math.abs(punta.x)).toBeLessThan(0.06);
    // Y doblada: no llega al metro hacia abajo y se va hacia atrás, a la cola (Z positiva).
    expect(punta.y).toBeGreaterThan(-0.9);
    expect(punta.y).toBeLessThan(-DOBLA_DESDE);
    expect(Math.max(...abajo.map((p) => p.z))).toBeGreaterThan(0.3);
    // La de arriba, la misma geometría y sin tocar.
    expect(palas[0]!.geometry).toBe(otraAntes);
    // Y deshecho, la doblada vuelve a ser la de antes.
    deshacer();
    const entera = enElMundo(palas[1]!);
    expect(Math.min(...entera.map((p) => p.y))).toBeLessThan(-0.99);
    expect(Math.max(...entera.map((p) => Math.abs(p.z)))).toBeLessThan(0.02);
  });

  it("y con las dos palas en una sola malla, como en el dibujo, dobla solo la de abajo", () => {
    const eje = new Group();
    const g = new BoxGeometry(0.1, 2, 0.02, 1, 20, 1);
    const malla = new Mesh(g, new MeshBasicMaterial());
    malla.name = "helice-izquierda-palas";
    eje.add(malla);
    eje.rotation.z = -0.3;
    eje.updateWorldMatrix(true, true);
    const deshacer = doblarLasPalas([eje]);
    const puntos = enElMundo(malla);
    // La de arriba sigue llegando al metro, recta; la de abajo, no, y se va a la cola.
    expect(Math.max(...puntos.map((p) => p.y))).toBeGreaterThan(0.99);
    expect(Math.min(...puntos.map((p) => p.y))).toBeGreaterThan(-0.9);
    expect(Math.max(...puntos.filter((p) => p.y > 0).map((p) => Math.abs(p.z)))).toBeLessThan(0.02);
    expect(Math.max(...puntos.map((p) => p.z))).toBeGreaterThan(0.3);
    deshacer();
    expect(malla.geometry).toBe(g);
  });

  it("cuenta las palas por sus puntas: dos, o tres", () => {
    const de = (n: number) =>
      Array.from({ length: n * 10 }, (_, i) => {
        const a = (Math.floor(i / 10) * 2 * Math.PI) / n + 0.1 + (i % 10) * 0.002;
        return { x: Math.cos(a), y: Math.sin(a) };
      });
    expect(rumbosDeLasPalas(de(2))).toHaveLength(2);
    expect(rumbosDeLasPalas(de(3))).toHaveLength(3);
  });

  it("sin palas con nombre, no toca nada", () => {
    const eje = new Group();
    const m = new Mesh(new BoxGeometry(0.1, 1, 0.1), new MeshBasicMaterial());
    m.name = "buje";
    eje.add(m);
    const antes = m.geometry;
    doblarLasPalas([eje])();
    expect(m.geometry).toBe(antes);
    expect(eje.rotation.z).toBe(0);
  });
});

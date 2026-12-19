/**
 * **El UH-1H por fuera**, preguntado al modelo de verdad: el `.glb` que sale de
 * `modelos/jaz-uh-1h.py`, contra su ficha de vuelo (`flight/uh-1h.ts`).
 *
 * Lo que se mira es lo que se rompe sin que se vea, porque el guion y la ficha
 * están en dos lenguajes: que el rotor esté donde la ficha pone el buje y gire
 * hacia donde ella dice, que el de cola vaya a la izquierda y que los patines
 * apoyen donde apoya el modelo de vuelo. Ya está en el hangar, como JAZ 45
 * Chahã (#199, H299): esto es lo que asegura que lo que se ve y lo que vuela
 * sean el mismo aparato.
 */
import { describe, expect, it } from "vitest";
import { Box3, Vector3, type Object3D } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { UH_1H } from "../flight/uh-1h";
import { rotoresDelModelo } from "./rotor-del-helicoptero";

const fs = (
  globalThis as unknown as {
    process: { getBuiltinModule(nombre: string): unknown };
  }
).process.getBuiltinModule("node:fs") as {
  readFileSync(ruta: string): Uint8Array;
};

async function huey(): Promise<Object3D> {
  const b = fs.readFileSync("public/assets/aeronaves/uh-1h.glb");
  const datos = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  const modelo = await new GLTFLoader().parseAsync(datos as ArrayBuffer, "");
  modelo.scene.updateMatrixWorld(true);
  return modelo.scene;
}

function donde(raiz: Object3D, nombre: string): Vector3 {
  const o = raiz.getObjectByName(nombre);
  expect(o, nombre).toBeTruthy();
  return o!.getWorldPosition(new Vector3());
}

/** El centro de una pieza, en los ejes del modelo. */
function centroDe(raiz: Object3D, nombre: string): Vector3 {
  const o = raiz.getObjectByName(nombre);
  expect(o, nombre).toBeTruthy();
  raiz.updateMatrixWorld(true);
  return new Box3().setFromObject(o!).getCenter(new Vector3());
}

describe("el modelo del UH-1H", () => {
  it("lleva el buje del rotor donde lo pone la ficha, y el de cola a la izquierda", async () => {
    const raiz = await huey();
    // El origen es el centro de gravedad, como en la ficha: la Z hacia la cola.
    const buje = donde(raiz, "rotor-principal");
    expect(buje.y).toBeCloseTo(UH_1H.rotor.alturaDelBuje, 2);
    expect(-buje.z).toBeCloseTo(UH_1H.rotor.bujeAdelante, 2);
    const cola = donde(raiz, "rotor-de-cola");
    expect(cola.z).toBeCloseTo(UH_1H.cola.brazo, 2);
    expect(cola.y).toBeCloseTo(UH_1H.cola.altura, 2);
    // BL −15,16 (CR-3144, p. 214): a la izquierda, que es la X negativa.
    expect(cola.x).toBeCloseTo(-15.16 * 0.0254, 2);
  });

  it("apoya los patines donde apoya el modelo de vuelo", async () => {
    const raiz = await huey();
    const caja = new Box3().setFromObject(raiz.getObjectByName("patines")!);
    // Los puntos de apoyo de la ficha llevan la Z hacia abajo.
    const suelo = -UH_1H.ruedas[0]!.z;
    expect(caja.min.y).toBeCloseTo(suelo, 2);
    // De patín a patín, los 2,6 m de la ficha.
    expect(caja.max.x - caja.min.x).toBeGreaterThan(2.6);
    expect(caja.max.x - caja.min.x).toBeLessThan(2.75);
  });

  it("gira el rotor al revés que las agujas del reloj visto desde arriba, con la barra", async () => {
    const raiz = await huey();
    const rotores = rotoresDelModelo(raiz, UH_1H);
    expect(rotores).toBeTruthy();
    const buje = donde(raiz, "rotor-principal");
    const antes = centroDe(raiz, "rotor-principal-pala-1").sub(buje);
    // La barra estabilizadora, en ángulo recto con las palas: parada, las palas
    // van a los costados y la barra, de morro a cola.
    const cabeza = new Box3().setFromObject(raiz.getObjectByName("rotor-principal-buje")!).getSize(new Vector3());
    expect(cabeza.z).toBeGreaterThan(2.8);
    expect(cabeza.x).toBeLessThan(1);
    // Despacio, mientras se ven las palas: el eje gira de verdad.
    for (let i = 0; i < 4; i++) rotores!.avanzar(0.05, 0.1 * UH_1H.rotor.vueltas);
    raiz.updateMatrixWorld(true);
    const despues = centroDe(raiz, "rotor-principal-pala-1").sub(buje);
    // Con la Y arriba, un giro antihorario visto desde arriba tiene el producto
    // vectorial hacia arriba.
    expect(new Vector3().crossVectors(antes, despues).y).toBeGreaterThan(0);
    // La barra estabilizadora gira con la cabeza: es parte de ella.
    let o = raiz.getObjectByName("rotor-principal-buje")!.parent;
    while (o && o.name !== "rotor-principal") o = o.parent;
    expect(o?.name).toBe("rotor-principal");
  });

  it("trae dos palas en cada rotor, del diámetro de la ficha", async () => {
    const raiz = await huey();
    for (const [eje, f] of [
      ["rotor-principal", UH_1H.rotor],
      ["rotor-de-cola", UH_1H.cola],
    ] as const) {
      const palas: Object3D[] = [];
      const conPuntas: Object3D[] = [];
      raiz.getObjectByName(eje)!.traverse((x) => {
        if (/pala-\d$/.test(x.name)) palas.push(x);
        if (/pala-\d(-punta)?$/.test(x.name)) conPuntas.push(x);
      });
      expect(palas.length, eje).toBe(f.palas);
      // Con las puntas, que en el principal van aparte para el aro del disco.
      const caja = new Box3();
      for (const p of conPuntas) caja.expandByObject(p);
      const tam = caja.getSize(new Vector3());
      expect(Math.max(tam.x, tam.y, tam.z), eje).toBeCloseTo(2 * f.radio, 1);
    }
  });
});

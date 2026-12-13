/**
 * El bucle del juego: un fotograma por refresco, se pare desde donde se pare.
 * Ver `bucle.ts`.
 */
import { describe, expect, it } from "vitest";
// El bucle de three.js tal cual, para que la razón de tener uno propio quede probada.
// @ts-expect-error: three no publica los tipos de `src/`; es su código, sin más.
import { WebGLAnimation } from "three/src/renderers/webgl/WebGLAnimation.js";
import { Bucle } from "./bucle";
import juego from "./game.ts?raw";

/**
 * Un navegador de mentira: los refrescos pedidos esperan en una cola, y
 * `refrescar` los corre todos, como un refresco de pantalla, y cuenta cuántas
 * veces se llamó cada función en él.
 */
function pantalla(): {
  pedir: (cb: () => void) => number;
  cancelar: (id: number) => void;
  refrescar: () => number;
} {
  let siguiente = 1;
  let cola = new Map<number, () => void>();
  return {
    pedir: (cb) => {
      const id = siguiente++;
      cola.set(id, cb);
      return id;
    },
    cancelar: (id) => {
      cola.delete(id);
    },
    refrescar: () => {
      const ahora = cola;
      cola = new Map();
      const veces = new Map<() => void, number>();
      let max = 0;
      for (const cb of ahora.values()) {
        const n = (veces.get(cb) ?? 0) + 1;
        veces.set(cb, n);
        max = Math.max(max, n);
        cb();
      }
      return max;
    },
  };
}

describe("el bucle del juego", () => {
  it("el de three.js, parado desde dentro del fotograma y vuelto a arrancar, deja dos cadenas", () => {
    const p = pantalla();
    const animacion = WebGLAnimation();
    animacion.setContext({ requestAnimationFrame: p.pedir, cancelAnimationFrame: p.cancelar });
    let fotogramas = 0;
    let pararDentro = false;
    animacion.setAnimationLoop(() => {
      fotogramas++;
      if (pararDentro) {
        pararDentro = false;
        animacion.stop();
      }
    });
    animacion.start();
    p.refrescar();
    pararDentro = true;
    p.refrescar();
    animacion.start();
    fotogramas = 0;
    p.refrescar();
    // Así lo hace three.js 0.180: si un día deja de pasar, este bucle propio sobra.
    expect(fotogramas).toBe(2);
  });

  it("parado desde dentro del fotograma y vuelto a arrancar, sigue con un fotograma por refresco", () => {
    const p = pantalla();
    let fotogramas = 0;
    let pararDentro = false;
    const bucle = new Bucle(
      () => {
        fotogramas++;
        if (pararDentro) {
          pararDentro = false;
          bucle.parar();
        }
      },
      p.pedir,
      p.cancelar,
    );
    bucle.arrancar();
    p.refrescar();
    pararDentro = true;
    p.refrescar();
    // Parado: el refresco siguiente no hace nada.
    fotogramas = 0;
    p.refrescar();
    expect(fotogramas).toBe(0);
    expect(bucle.enMarcha).toBe(false);
    bucle.arrancar();
    for (let i = 0; i < 5; i++) expect(p.refrescar()).toBe(1);
    expect(fotogramas).toBe(5);
  });

  it("parado y arrancado en el mismo fotograma, o arrancado dos veces, sigue siendo uno", () => {
    const p = pantalla();
    let fotogramas = 0;
    let vuelta = false;
    const bucle = new Bucle(
      () => {
        fotogramas++;
        if (vuelta) {
          vuelta = false;
          bucle.parar();
          bucle.arrancar();
          bucle.arrancar();
        }
      },
      p.pedir,
      p.cancelar,
    );
    bucle.arrancar();
    bucle.arrancar();
    expect(p.refrescar()).toBe(1);
    vuelta = true;
    p.refrescar();
    fotogramas = 0;
    for (let i = 0; i < 3; i++) expect(p.refrescar()).toBe(1);
    expect(fotogramas).toBe(3);
  });

  it("parado desde fuera, entre dos refrescos, no vuelve a llamar", () => {
    const p = pantalla();
    let fotogramas = 0;
    const bucle = new Bucle(() => fotogramas++, p.pedir, p.cancelar);
    bucle.arrancar();
    p.refrescar();
    bucle.parar();
    p.refrescar();
    expect(fotogramas).toBe(1);
  });

  it("si el fotograma revienta, no pide otro", () => {
    const p = pantalla();
    let fotogramas = 0;
    const bucle = new Bucle(
      () => {
        fotogramas++;
        throw new Error("roto");
      },
      p.pedir,
      p.cancelar,
    );
    bucle.arrancar();
    expect(() => p.refrescar()).toThrow("roto");
    p.refrescar();
    expect(fotogramas).toBe(1);
  });

  it("el juego no usa el bucle de three.js", () => {
    expect(juego).not.toMatch(/\.setAnimationLoop\(/);
  });
});

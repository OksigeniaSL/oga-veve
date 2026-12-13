import { describe, expect, it } from "vitest";

/*
 * Todo material transparente de doble cara del juego va en una pasada.
 * Ver `UNA_PASADA` en `una-pasada.ts`: por qué, y por qué aquí no se pierde
 * nada.
 */
const FUENTES = import.meta.glob(["../**/*.ts", "!../**/*.test.ts"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** Cada `new …Material({ … })` del texto, con su cuerpo entero. */
function materiales(texto: string): string[] {
  const hallados: string[] = [];
  const inicio = /new \w*Material\(\{/g;
  for (let m = inicio.exec(texto); m; m = inicio.exec(texto)) {
    let hondo = 0;
    let i = m.index + m[0].length - 1;
    for (; i < texto.length; i++) {
      if (texto[i] === "{") hondo++;
      else if (texto[i] === "}" && --hondo === 0) break;
    }
    hallados.push(texto.slice(m.index, i + 1));
  }
  return hallados;
}

const transparenteDeDosCaras = (cuerpo: string): boolean =>
  /transparent: true\b/.test(cuerpo) && /side: DoubleSide\b/.test(cuerpo);

describe("lo transparente de doble cara, en una pasada", () => {
  it("el buscador ve un material así, y ve que le falta", () => {
    const [uno] = materiales(
      "const m = new MeshBasicMaterial({ color, ...(a ? { map: a } : { opacity: 0.6 }), transparent: true, side: DoubleSide });",
    );
    expect(uno).toMatch(/opacity: 0\.6 \}\), transparent: true, side: DoubleSide \}$/);
    expect(transparenteDeDosCaras(uno!)).toBe(true);
    expect(uno).not.toMatch(/UNA_PASADA/);
  });

  it("todos los del juego llevan UNA_PASADA", () => {
    const sinElla: string[] = [];
    let vistos = 0;
    for (const [fichero, texto] of Object.entries(FUENTES)) {
      for (const cuerpo of materiales(texto)) {
        if (!transparenteDeDosCaras(cuerpo)) continue;
        vistos++;
        if (!/\.\.\.UNA_PASADA\b/.test(cuerpo)) sinElla.push(`${fichero}: ${cuerpo.slice(0, 80)}`);
      }
    }
    // Los diecisiete de hoy: si el buscador deja de verlos, la prueba no prueba nada.
    expect(vistos).toBeGreaterThanOrEqual(17);
    expect(sinElla).toEqual([]);
  });
});

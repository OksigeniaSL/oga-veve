/**
 * **La radio de hablar, cableada en `Game`** (H181): el relevo la cambia, la
 * carta la prepara, y el cuadro plano y la cabina en 3D enseñan la misma.
 *
 * `game.ts` no se puede montar sin el navegador, así que se mira su texto,
 * como en `torre-de-cada-vuelo.test.ts`. Lo que hace cada paso con las cifras
 * del AIP lo prueba `flight/radio-de-hablar.test.ts`.
 */
import { describe, expect, it } from "vitest";
import juego from "./game.ts?raw";

/** El cuerpo de un método de `game.ts`, de su firma a la llave que lo cierra. */
function cuerpoDe(firma: RegExp): string {
  const m = firma.exec(juego);
  if (!m) return "";
  let hondo = 0;
  const desde = juego.indexOf("{", m.index + m[0].length - 1);
  for (let i = desde; i < juego.length; i++) {
    if (juego[i] === "{") hondo++;
    else if (juego[i] === "}" && --hondo === 0) return juego.slice(desde, i + 1);
  }
  return "";
}

describe("la radio de hablar en el juego", () => {
  it("el relevo con su cifra la pasa a la radio, en el mismo sitio que `sintonizado`", () => {
    const relevo = cuerpoDe(/private relevoConSuCifra\(/);
    expect(relevo).toContain("this.sintonizado = nueva;");
    expect(relevo).toMatch(/this\.radioDeHablar = alRelevo\(/);
  });

  it("tocar una frecuencia de hablar en la carta la pone en la reserva", () => {
    const i = juego.indexOf("ponerRadioDeLaCarta({");
    const gancho = juego.slice(i, juego.indexOf("});", i));
    expect(gancho).not.toContain('f.radio !== "com" &&');
    expect(gancho).toContain("alTocarLaCarta(");
  });

  it("el cuadro plano y la cabina en 3D enseñan la misma, que sale de un solo sitio", () => {
    expect(juego).toMatch(/const com = this\.laRadioDeHablar\(\);/);
    expect(juego).toMatch(/this\.aircraftMesh\.radioDeHablar\?\.poner\(com\)/);
    expect(juego).toMatch(/\n\s+com,\n/);
  });

  it("cada vuelo nuevo la vuelve a poner con su sitio, desde `radioDeCero` (H183)", () => {
    const nuevo = cuerpoDe(/private empezarUnVueloNuevo\(\): void /);
    expect(nuevo).toContain("this.radioDeCero();");
    expect(cuerpoDe(/private radioDeCero\(\): void /)).toContain("this.radioDeHablar = SIN_SINTONIZAR;");
  });
});

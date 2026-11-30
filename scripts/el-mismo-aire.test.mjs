/**
 * **La mesa de la recogida, con el mismo aire** (H121). Ver la cabecera de
 * `vuelaLaFinal` en `mesa-de-la-recogida.mjs`.
 *
 * Con la misma semilla no se vuela el mismo aire: la racha se reparte por el
 * camino recorrido y la altura, y dos finales que se separan un palmo se cruzan
 * con rachas distintas. La semilla 80 del 747 en Los Rodeos tocaba a 0,82 m/s
 * con el automático de antes de H120 y a 4,01 con el de H120, y la racha justo
 * antes de recoger era 0,16 m/s en una y 1,20 en la otra; con la racha de la
 * primera repetida en la segunda, 1,09. Para ver eso hace falta que repetir la
 * racha de una final dé esa misma final, al milímetro.
 */
import { describe, expect, it } from "vitest";
import { laManoDelBanco, laRecogidaDelBanco, textoDelBanco, vuelaLaFinal } from "./mesa-de-la-recogida.mjs";

const banco = textoDelBanco();
const final = (avion, semilla, extra = {}) =>
  vuelaLaFinal({
    avion,
    semilla,
    recogida: laRecogidaDelBanco(banco),
    mano: laManoDelBanco(banco, avion),
    ...extra,
  });

describe("la mesa de la recogida, con el mismo aire", () => {
  it("repetir la racha de una final da la misma final", () => {
    for (const [avion, semilla] of [["jaz-90", 3], ["jaz-120", 80]]) {
      const grabadas = [];
      const viva = final(avion, semilla, { grabarRachas: grabadas });
      const repetida = final(avion, semilla, { rachasDadas: grabadas });
      expect(repetida.caida, `${avion}, semilla ${semilla}`).toBe(viva.caida);
      expect(repetida.metros, `${avion}, semilla ${semilla}`).toBe(viva.metros);
    }
  });

  it("y la semilla no pone nada más que el aire: con la racha de la 80, la 3 es la 80", () => {
    const grabadas = [];
    const ochenta = final("jaz-120", 80, { grabarRachas: grabadas });
    const conSuAire = final("jaz-120", 3, { rachasDadas: grabadas });
    expect(conSuAire.caida).toBe(ochenta.caida);
    expect(final("jaz-120", 3).caida).not.toBe(ochenta.caida);
  });
});

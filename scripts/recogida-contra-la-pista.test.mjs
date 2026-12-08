/**
 * **En una pista que sube, la recogida del banco acaba contra la pista** (H202).
 *
 * El JAZ 60 de Lanzarote a Fuerteventura tocaba la 01 a 0,88, 1,24, 1,26, 2,13
 * y 2,56 m/s en cinco vuelos enteros con el mismo viento, y la comprobación
 * «y se toca con recogida, a uno o dos metros por segundo» salía en rojo una de
 * cada dos veces. La 01 sube un 0,72 % desde el umbral (el perfil de su AIP,
 * H172), y el perfil de `recoger` acababa en tocar a 1,2 **de variómetro**, que
 * era como apuntaba el juego la toma antes de H63. Desde entonces la apunta
 * contra el suelo (`caidaContraElSuelo`), y en una pista que sube eso es más.
 * Aquí se vuela la recogida del banco **tal cual está escrita** con el modelo,
 * el automático, las rachas y el suelo del juego, en esa pista, llana y en una
 * que baja; lo de antes es el mismo texto con el final del perfil de antes.
 */
import { describe, expect, it } from "vitest";
import { laManoDelBanco, laRecogidaDelBanco, mesa, textoDelBanco } from "./mesa-de-la-recogida.mjs";

const delBanco = textoDelBanco();
const AHORA = "const alSuelo = Math.max(0.3, ritmoAlTocar + Math.min(0, pistaBaja));";
if (!delBanco.includes(AHORA)) throw new Error("el banco ya no acaba el perfil como lo cambia esta prueba");
/** El final del perfil de antes: 1,2 de variómetro, con lo que sube o baja la pista. */
const deAntes = delBanco.replace(AHORA, "const alSuelo = Math.max(0.3, ritmoAlTocar + pistaBaja);");

/**
 * **La 01 de Fuerteventura**: 11,3 m en el umbral, desplazado mil metros de la
 * punta sur, y 25,4 en el de la 19, 1.947,7 m más allá (`gcfv.aero.json` y
 * `world/perfil-de-la-pista.ts`): sube un 0,724 %. La mesa la lleva recta con
 * esa cuesta por los 2.414 m que hay para aterrizar; se toca en los primeros
 * cuatrocientos. Con el viento de los bancos, 030/18: 28° a la derecha de su
 * rumbo, 002.
 */
const FUERTEVENTURA = {
  campo: { cabecera: 11.3, otraPunta: 11.3 + (14.1 / 1947.7) * 2414, largo: 2414, grados: 22 },
  vientoDesde: 28,
  viento: 18,
};

function vuela(texto, donde, { avion = "jaz-60", sigma, finales, llana = false }) {
  return mesa(
    {
      ...donde,
      avion,
      recogida: laRecogidaDelBanco(texto),
      mano: laManoDelBanco(texto, avion),
      sigma,
      llana,
    },
    finales,
  );
}

describe("en una pista que sube, la recogida del banco acaba contra la pista (H202)", () => {
  it("en aire quieto, en la 01 de Fuerteventura se toca como en la misma pista llana", () => {
    const sube = vuela(delBanco, FUERTEVENTURA, { sigma: 0, finales: 1 });
    const llana = vuela(delBanco, FUERTEVENTURA, { sigma: 0, finales: 1, llana: true });
    expect(Math.abs(sube.laMasDura - llana.laMasDura)).toBeLessThan(0.1);
    expect(sube.laMasDura).toBeLessThan(1.45);
    // Y lo de antes, no: 1,61 en la que sube, por 1,29 en la llana.
    const subeAntes = vuela(deAntes, FUERTEVENTURA, { sigma: 0, finales: 1 });
    expect(subeAntes.laMasDura).toBeGreaterThan(1.5);
  });

  it("y con las rachas, el JAZ 60 en Fuerteventura toca más suave y pasa de dos menos veces", () => {
    const ahora = vuela(delBanco, FUERTEVENTURA, { sigma: 1.05, finales: 100 });
    const antes = vuela(deAntes, FUERTEVENTURA, { sigma: 1.05, finales: 100 });
    // Medido: de 12 duras de cien a 7, y la mediana de 1,55 a 1,29.
    expect(ahora.duras).toBeLessThanOrEqual(8);
    expect(ahora.caidaMediana).toBeLessThan(1.4);
    expect(antes.duras).toBeGreaterThan(ahora.duras);
    expect(antes.caidaMediana).toBeGreaterThan(1.45);
    // Y sin quedarse largo por ello: 3 y 4 de cien, las que una racha que sube deja flotando.
    expect(ahora.largas).toBeLessThanOrEqual(antes.largas + 1);
  });

  it("y en una que baja, como antes: Los Rodeos, con el JAZ 60 y con el JAZ 20", () => {
    for (const avion of ["jaz-60", "jaz-20"]) {
      const ahora = vuela(delBanco, {}, { avion, sigma: 1.05, finales: 30 });
      const antes = vuela(deAntes, {}, { avion, sigma: 1.05, finales: 30 });
      expect(ahora.r.map((x) => [x.metros, x.caida])).toEqual(antes.r.map((x) => [x.metros, x.caida]));
    }
  });
});

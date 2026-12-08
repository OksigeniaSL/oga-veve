import { describe, expect, it } from "vitest";
import { Color } from "three";
import {
  ATMOSFERA,
  colorDelSol,
  hexDelSol,
  SOL_DE_REFERENCIA,
  transmitancia,
} from "./luz-del-sol";
import { momentoDe, SOL_RASANTE, solDeLaCupula } from "./sky";

/** Un color hexadecimal sRGB, en lineal, como lo lee `Color.setHex`. */
const lineal = (hex: number): [number, number, number] => {
  const c = new Color(hex);
  return [c.r, c.g, c.b];
};

describe("el color del sol, de lo que deja pasar el aire", () => {
  it("con el sol en vertical, la cuenta cerrada de una atmósfera plana", () => {
    /*
     * Mirando al cenit el camino es recto hacia arriba y cada término se
     * integra a mano: Rayleigh por su escala de altura, Mie por la suya y el
     * ozono por el área de su tienda —ancho por máximo—. Si la integral por
     * pasos se tuerce, esto lo dice sin depender de ella.
     */
    const a = ATMOSFERA;
    const arriba = transmitancia(1, 0);
    for (let k = 0; k < 3; k++) {
      const esperado = Math.exp(
        -(
          a.rayleigh[k]! * a.escalaRayleigh +
          a.mie * a.escalaMie +
          a.ozono[k]! * a.anchoDelOzono
        ),
      );
      expect(arriba[k]).toBeCloseTo(esperado, 3);
    }
  });

  it("pegado al horizonte cruza unas treinta y cinco veces más aire", () => {
    /*
     * La masa de aire rasante de una atmósfera esférica con ocho kilómetros
     * de escala es √(πR/2H) ≈ 35 —la función de Chapman—, no el infinito de
     * una Tierra plana. El azul es casi todo Rayleigh, así que su profundidad
     * óptica rasante entre la de vertical tiene que caer por ahí.
     */
    const vertical = -Math.log(transmitancia(1, 0)[2]);
    const rasante = -Math.log(transmitancia(0, 0)[2]);
    expect(rasante / vertical).toBeGreaterThan(30);
    expect(rasante / vertical).toBeLessThan(42);
  });

  it("a la altura de referencia es el sol que se eligió, y en el cenit apenas más blanco", () => {
    expect(hexDelSol(SOL_DE_REFERENCIA.altura)).toBe(SOL_DE_REFERENCIA.color);
    const cenit = colorDelSol(90);
    const ref = lineal(SOL_DE_REFERENCIA.color);
    expect(cenit[2]).toBeGreaterThanOrEqual(ref[2]);
    expect(cenit[2] - ref[2]).toBeLessThan(0.05);
  });

  it("al bajar el sol pierde azul antes que verde, y verde antes que rojo", () => {
    let antes = colorDelSol(90);
    for (const altura of [60, 34, 20, 12, 8, 5, 2, 1, 0]) {
      const c = colorDelSol(altura);
      expect(c[0]).toBe(1);
      expect(c[1]).toBeLessThan(antes[1]);
      expect(c[2]).toBeLessThan(antes[2]);
      expect(c[2] / c[1]).toBeLessThan(antes[2] / antes[1] + 1e-9);
      antes = c;
    }
    // Pegado al horizonte es casi solo rojo.
    const puesta = colorDelSol(0);
    expect(puesta[1]).toBeLessThan(0.15);
    expect(puesta[2]).toBeLessThan(0.01);
  });

  it("y el juego lo usa: el color del sol de cada hora es el de la transmitancia", () => {
    /*
     * La prueba que no pasaba con las paletas a mano: a media tarde, con el
     * sol a treinta y cuatro grados, la recta entre los doce y los sesenta
     * daba un sol de #ffe7c3, todavía el de las cinco y media; el aire lo da
     * de #ffefd5. Y a dos grados la paleta daba un naranja claro donde llega
     * casi solo rojo.
     */
    for (const altura of [0.5, 2, 5, 12, 20, 34, 45, 60, 75]) {
      const delJuego = lineal(momentoDe(altura).sol);
      const delAire = colorDelSol(altura);
      for (let k = 0; k < 3; k++) expect(delJuego[k]).toBeCloseTo(delAire[k]!, 2);
    }
  });

  it("y la cúpula no cruza dos veces el aire rasante", () => {
    /*
     * El disco y su halo se enrojecen en la cúpula con `aireRasante` en los
     * últimos tres grados sobre el horizonte que se ve. El color que recibe
     * es el del aire contado hasta el borde de esa franja: por encima, el de
     * la luz; por debajo, quieto en el del borde.
     */
    const borde = (SOL_RASANTE.ancho * 180) / Math.PI;
    for (const altura of [5, 12, 34, 60]) expect(solDeLaCupula(altura)).toBe(momentoDe(altura).sol);
    for (const altura of [0, 1, 2]) expect(solDeLaCupula(altura)).toBe(hexDelSol(borde));
    // Y al asomar tampoco salta.
    const debajo = lineal(solDeLaCupula(-0.01));
    const encima = lineal(solDeLaCupula(0));
    for (let k = 0; k < 3; k++) expect(debajo[k]).toBeCloseTo(encima[k]!, 2);
  });

  it("y al asomar no salta: del crepúsculo al sol sin escalón", () => {
    const justoDebajo = lineal(momentoDe(-0.01).sol);
    const justoEncima = lineal(momentoDe(0).sol);
    for (let k = 0; k < 3; k++) expect(justoDebajo[k]).toBeCloseTo(justoEncima[k]!, 2);
    // Y la noche sigue siendo la de la paleta.
    expect(momentoDe(-18).sol).toBe(0x2a3a55);
    expect(momentoDe(-30).sol).toBe(0x2a3a55);
  });
});

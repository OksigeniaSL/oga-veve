import { describe, expect, it } from "vitest";
import juego from "../game.ts?raw";
import { ROCE } from "./percance";

/*
 * **Un choque en tierra se mide por lo que el avión se mueve sobre el suelo.**
 *
 * `ROCE` es el listón por debajo del cual arrimarse no es chocar. En tierra y
 * con viento, la velocidad indicada no es la del avión: parado y de cara a
 * `30015G28KT`, la avioneta lleva de 8 a 14 m/s por el aire sin moverse. El
 * edificio y los árboles ya miraban la del suelo; el coche del sígame miraba
 * la indicada, y con aire movido bastaba quedarse parado detrás de él.
 */
describe("el roce en tierra", () => {
  it("el coche del sígame se atropella por la velocidad sobre el suelo", () => {
    const i = juego.indexOf('this.sufrirPercance("coche")');
    expect(i).toBeGreaterThan(0);
    const antes = juego.slice(juego.lastIndexOf("if (coche && s.onGround", i), i);
    expect(antes).toContain("s.groundSpeed > ROCE");
    expect(antes).not.toContain("airspeed");
  });

  it("ningún percance contra ROCE se mira por el aire: tampoco el de pasarse del final de la pista", () => {
    expect(juego).not.toMatch(/airspeed\s*>\s*ROCE/);
    expect(ROCE).toBe(5);
  });
});

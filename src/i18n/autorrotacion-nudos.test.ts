/**
 * **Los nudos que dice la instructora en la autorrotación son los de la ficha
 * del helicóptero que se vuela** (enmienda H296 del ADR 0026, #199).
 *
 * La frase de «es tuyo» lleva la velocidad del planeo dicha en voz alta, y la
 * frase se elige por el número de motores, no por el aparato. Con un solo
 * monomotor, el UH-1H, la de un motor decía «setenta nudos», que es la del
 * Super Puma, y el UH-1H planea a sesenta. Esta prueba ata el número dicho a
 * la ficha: un monomotor nuevo que planee a otra velocidad la pone en rojo, y
 * entonces toca una frase por aparato.
 */
import { describe, expect, it } from "vitest";
import { SUPER_PUMA } from "../flight/super-puma";
import { UH_1H } from "../flight/uh-1h";
import { NUDO } from "../flight/limites";
import { conSusMotores } from "./motores";
import { ES_PY } from "./es-PY";
import { EN } from "./en";

const EN_ESPANOL: Readonly<Record<number, string>> = { 50: "cincuenta", 60: "sesenta", 70: "setenta", 80: "ochenta" };
const EN_INGLES: Readonly<Record<number, string>> = { 50: "fifty", 60: "sixty", 70: "seventy", 80: "eighty" };

describe("la autorrotación dice los nudos de su ficha", () => {
  for (const ficha of [SUPER_PUMA, UH_1H]) {
    it(`${ficha.id}: la frase de «es tuyo» dice su velocidad de planeo`, () => {
      const nudos = Math.round(ficha.autorrotacion.velocidad / NUDO);
      const clave = conSusMotores("ejercicio.autorrotacion.ahoraTuyo", ficha.motores.cuantos, () => true);
      const es = (ES_PY as Record<string, string>)[clave];
      const en = (EN as Record<string, string>)[clave];
      expect(EN_ESPANOL[nudos], `sin palabra para ${nudos} nudos`).toBeDefined();
      expect(es).toContain(`${EN_ESPANOL[nudos]} nudos`);
      expect(en).toContain(`${EN_INGLES[nudos]} knots`);
    });
  }
});

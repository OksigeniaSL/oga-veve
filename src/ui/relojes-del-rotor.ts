/**
 * **La columna de motor de un helicóptero de agujas**, la del UH-1H: el doble
 * tacómetro arriba, y debajo el torquímetro, la temperatura de escape, el
 * generador de gas y el depósito. Va en la caja `motor` de la familia de
 * esferas, donde la avioneta lleva su tacómetro, y el resto del cuadro —los
 * seis de vuelo y la placa— es el de cualquier avión de esferas.
 *
 * Las escalas no se deciden aquí: salen de `relojesDelRotorDe` en `cuadro.ts`,
 * con las marcas del manual de la ficha. Y lo que marca cada aguja, de
 * `lecturaDeLosRelojes` en `flight/relojes-del-helicoptero.ts`.
 *
 * **Crece con la escalera como las demás esferas**, sin una regla propia: las
 * cifras de las escalas y las lecturas desde `CIFRAS_DESDE`, y los rótulos,
 * sus unidades y las glosas traducidas desde `LETRAS_DESDE` (`familia.ts`). En
 * los peldaños de abajo lo que se lee es la aguja sobre su arco: en el doble
 * tacómetro, las dos agujas juntas en el verde.
 */

import { t, type TranslationKey } from "../i18n";
import { MEDIDAS, type Cuadro, type Escala, type RelojesDelRotor } from "./cuadro";
import { CARA, agujaSvg, escalaSvg, esferaSvg, relojSvg } from "./esfera-svg";
import { MARCA_ROTULO, marca } from "./familia";

/** Las agujas que se mueven, por su `data-rotor-aguja`. */
export type AgujaDelRotor = "motor" | "rotor" | "par" | "egt" | "n1";

/** Lo que encoge la escala del rotor dentro del tacómetro: a la mitad. */
const DENTRO = 0.5;

/**
 * La aguja corta y ancha del rotor: llega a su escala, la de dentro, y por
 * debajo de la larga de la turbina se sigue viendo cuando van juntas.
 */
function agujaDelRotorSvg(): string {
  const l = MEDIDAS.aguja * DENTRO * CARA;
  return `<path class="esfera__aguja" d="M50 50 L46.4 ${50 - l * 0.7} L50 ${50 - l} L53.6 ${50 - l * 0.7} Z" />`;
}

/** Una aguja que gira sobre el eje, para escribirle solo `rotate(grados)`. */
function aguja(que: AgujaDelRotor, dibujo: string): string {
  return `<g transform="translate(50 50)"><g data-rotor-aguja="${que}"><g transform="translate(-50 -50)">${dibujo}</g></g></g>`;
}

/**
 * **El doble tacómetro**: la escala de la turbina por fuera, en cientos de rpm,
 * y la del rotor por dentro, en decenas, con la aguja larga de la turbina
 * encima de la corta del rotor. Sin lectura, como el de verdad: lo que se lee
 * es si las dos agujas van juntas y en el verde.
 *
 * Los nombres van abajo, en el hueco del barrido, de dentro a fuera: ROTOR y
 * su unidad junto a la escala de dentro, la de la turbina y su ENGINE junto al
 * borde.
 */
export function tacometroDobleSvg(
  r: RelojesDelRotor,
  donde: { x: number; y: number; radio: number },
): string {
  const texto = (y: number, s: string, clase: string) =>
    `<text x="50" y="${y}" ${marca(s)} class="${clase}">${s}</text>`;
  const cara = `
    ${escalaSvg(r.motor)}
    <g class="esfera__dentro">${escalaSvg(r.rotor, { encoge: DENTRO })}</g>
    ${texto(66, r.rotor.rotulo, "esfera__unidad")}
    ${r.rotor.unidad ? texto(73, r.rotor.unidad, "esfera__unidad") : ""}
    ${r.motor.unidad ? texto(80.5, r.motor.unidad, "esfera__unidad") : ""}`;
  const encima = aguja("rotor", agujaDelRotorSvg()) + aguja("motor", agujaSvg(MEDIDAS.aguja));
  return esferaSvg("tacometro", r.motor.rotulo, cara, encima, donde);
}

/** La glosa de debajo de un reloj, traducida: el rótulo no se traduce, ella sí. */
function glosa(x: number, y: number, clave: TranslationKey): string {
  return `<text x="${x}" y="${y}" ${MARCA_ROTULO} class="esfera__glosa">${t(clave)}</text>`;
}

/**
 * **Dónde va cada reloj** en la columna, en sus unidades: el tacómetro grande
 * arriba y cuatro pequeños en dos filas, con la glosa debajo de cada uno.
 * Aparte del dibujo para que la prueba mire que caben.
 */
export function repartoDeLaColumna(
  ancho: number,
  alto: number,
): {
  readonly tacometro: { x: number; y: number; radio: number };
  readonly pequenos: readonly { x: number; y: number; radio: number }[];
  /** Lo que baja la glosa desde el pie de su reloj. */
  readonly glosa: number;
} {
  const glosa = 11;
  const radio = Math.min(ancho / 2 - 68, 72);
  const tacometro = { x: ancho / 2, y: 8 + radio, radio };
  const arriba = tacometro.y + radio + glosa + 8;
  // Dos filas de dos que quepan a lo alto, con su glosa, y a lo ancho.
  const r2 = Math.min((alto - arriba - 2 * (glosa + 6)) / 4, (ancho - 3 * 18) / 4);
  const hueco = (ancho - 4 * r2) / 3;
  const pequenos = [0, 1].flatMap((fila) =>
    [0, 1].map((col) => ({
      x: hueco + r2 + col * (2 * r2 + hueco),
      y: arriba + r2 + fila * (2 * r2 + glosa + 6),
      radio: r2,
    })),
  );
  return { tacometro, pequenos, glosa };
}

/**
 * Un reloj de motor del helicóptero, con su aguja y su lectura.
 *
 * **Sin la explicación del motor de los aviones**, que habla de hélices y de
 * reactores: no va con un `data-dial` que empiece por `motor`, y la columna no
 * lleva `data-explica`. **Cada reloj lleva la suya**, de helicóptero: el doble
 * tacómetro, el par, la EGT y el N1 (`explicaDelDial` en `esfera-svg.ts`,
 * enmienda H295); el depósito, la de siempre.
 */
function pequeno(que: AgujaDelRotor | "fuel", e: Escala, donde: { x: number; y: number; radio: number }): string {
  return que === "fuel"
    ? relojSvg("fuel", e, e.rotulo, "data-fuel-aguja", "data-fuel-cifra", donde)
    : relojSvg(que, e, e.rotulo, `data-rotor-aguja="${que}"`, `data-rotor-cifra="${que}"`, donde);
}

/**
 * **La columna entera**, en el sitio de la de la avioneta. Sin la barra del
 * gas: en un helicóptero el gas lo lleva el regulador, y lo que mueve quien
 * vuela es el colectivo, que ya tiene su medidor en el HUD.
 */
export function columnaDelRotor(ancho: number, alto: number, c: Cuadro): string {
  const r = c.relojesDelRotor;
  if (!r) return "";
  const { tacometro, pequenos, glosa: baja } = repartoDeLaColumna(ancho, alto);
  const cuales: readonly [AgujaDelRotor | "fuel", Escala, TranslationKey][] = [
    ["par", r.par, "cuadro.glosa.par"],
    ["egt", r.egt, "cuadro.glosa.egt"],
    ["n1", r.n1, "cuadro.glosa.n1"],
    ["fuel", c.combustible, "cuadro.glosa.fuel"],
  ];
  const relojes = cuales
    .map(([que, e, clave], k) => {
      const donde = pequenos[k]!;
      return pequeno(que, e, donde) + glosa(donde.x, donde.y + donde.radio + baja, clave);
    })
    .join("");
  return `
    <rect data-fondo="motor" width="${ancho}" height="${alto}" rx="4" class="cr__franja" />
    ${tacometroDobleSvg(r, tacometro)}
    ${glosa(tacometro.x, tacometro.y + tacometro.radio + baja, "cuadro.glosa.rotor")}
    ${relojes}
  `;
}

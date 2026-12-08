/**
 * **La glosa de cada modo del FMA** (H207): lo que va en pequeño debajo del
 * rótulo, traducido. El rótulo no se traduce —es la regla 3: `FLCH SPD` se
 * lee igual en toda cabina—, y la glosa dice en dos palabras qué hace esa
 * mano, que es lo que hay que saber leer para no perderse en los modos.
 *
 * Las de la energía van en pareja a propósito: con `SPD` el **motor** va a la
 * marca rosa; con `FLCH SPD`, la **nariz**. Es la diferencia que el piloto del
 * Asiana 214 no tenía clara (NTSB, AAR-14/01, p. xii). Ver
 * `flight/quien-lleva-la-velocidad.ts`.
 */

import type { QueHacenLosGases } from "../flight/recogida";
import type { ModoLateral, ModoVertical } from "../flight/piloto-automatico";
import type { TranslationKey } from "../i18n";

/** La glosa de lo que hacen los gases. */
export function glosaDeLosGases(que: QueHacenLosGases): TranslationKey {
  switch (que) {
    case "velocidad":
      return "hud.fma.velocidad";
    case "empuje":
      return "hud.fma.empuje";
    case "ralenti":
    case "recogida":
      return "hud.fma.ralenti";
  }
}

/** La glosa de un modo del automático, lateral o vertical. */
export function glosaDelModo(modo: ModoLateral | ModoVertical): TranslationKey {
  switch (modo) {
    case "HDG HOLD":
      return "hud.fma.rumboFijo";
    case "HDG SEL":
      return "hud.fma.rumboMarcado";
    case "LOC":
      return "hud.fma.eje";
    case "ALT":
      return "hud.fma.alturaFija";
    case "V/S":
      return "hud.fma.ritmo";
    case "FLCH SPD":
      return "hud.fma.nariz";
    case "VNAV PTH":
      return "hud.fma.senda";
    case "G/S":
      return "hud.fma.sendaDeLaPista";
  }
}

/**
 * **Cuántas letras caben en un renglón de glosa**: unos sesenta y cinco
 * píxeles a once de la condensada de cabina, que es lo que mide como poco
 * cada celda de la fila de las glosas (H212). Ver `.fma-glosas` en la hoja.
 */
export const CABEN_EN_UN_RENGLON = 13;

/**
 * **La glosa en uno o dos renglones**: entera si cabe, y si no, partida por el
 * espacio más cercano a la mitad. Una glosa que pisa la columna de al lado se
 * lee como si fuera de otro modo.
 */
export function partirLaGlosa(texto: string, caben = CABEN_EN_UN_RENGLON): [string, string] {
  if (texto.length <= caben) return [texto, ""];
  const mitad = texto.length / 2;
  let corte = -1;
  for (let i = 0; i < texto.length; i++)
    if (texto[i] === " " && (corte < 0 || Math.abs(i - mitad) < Math.abs(corte - mitad))) corte = i;
  if (corte < 0) return [texto, ""];
  return [texto.slice(0, corte), texto.slice(corte + 1)];
}

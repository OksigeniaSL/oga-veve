/**
 * **Las fotos de los miradores**: qué se ha ganado, guardado en el perfil.
 *
 * Una foto se gana una vez, mirando el sitio desde donde se entiende —ver
 * `missions/mirador.ts`—, y va al álbum del cuaderno con su hueco, como los
 * sellos. Lo mismo que ellos: ganada es para siempre, y lo que falta es un
 * hueco, no un tachón. Ver `ui/fotos-del-album.ts`.
 *
 * Todo queda en el navegador, en el progreso del perfil. Sin datos de nadie:
 * la regla 7.
 */

import { leerProgreso, ponerProgreso } from "../datos/guardado";
import type { FotoDeMirador } from "../missions/mirador";

/**
 * **Las fotos, en el orden del álbum**: las de los gigantes de agua, que son
 * las de la represa y los saltos, y la de la misión jesuítica.
 */
export const FOTOS: readonly FotoDeMirador[] = ["itaipu", "monday", "trinidad"];

const GANADAS = "fotos.ganadas";

const esFoto = (x: unknown): x is FotoDeMirador =>
  typeof x === "string" && (FOTOS as readonly string[]).includes(x);

/**
 * Las ganadas, en el orden en que se ganaron, una vez cada una. Aguanta un
 * guardado viejo o editado a mano: lo que no se reconoce no sale.
 */
export function leerFotos(): readonly FotoDeMirador[] {
  const d = leerProgreso(GANADAS);
  return Array.isArray(d) ? [...new Set(d.filter(esFoto))] : [];
}

/** Ganar una foto. Devuelve `true` solo la primera vez. */
export function ganarFoto(id: FotoDeMirador): boolean {
  const ya = leerFotos();
  if (ya.includes(id)) return false;
  ponerProgreso(GANADAS, [...ya, id]);
  return true;
}

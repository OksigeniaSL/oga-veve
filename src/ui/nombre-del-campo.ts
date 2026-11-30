/**
 * **El nombre de un campo y su sitio**, por separado: «Pedro Juan Caballero»
 * y «Amambay».
 *
 * En el texto de producto van juntos y con una coma, como se escribe un sitio
 * («Pilar, Ñeembucú»). Llevaron un punto medio, «Pilar · Ñeembucú», que es una
 * de las huellas de hecho con IA (hq, `shared/forma-de-trabajar.md`). El
 * guaraní no se toca y alguno lo sigue llevando, así que el corte entiende las
 * dos formas: la vieja de `gug.ts` sigue sirviendo.
 *
 * Solo para nombres de campo: ninguno lleva otra coma dentro.
 */

const CORTE = /, | · /;

export interface PartesDelNombre {
  /** Lo que cabe en una barra o en un sello: «Pedro Juan Caballero». */
  readonly nombre: string;
  /** El sitio, si lo lleva: «Amambay». Vacío si no. */
  readonly sitio: string;
}

export function partesDelNombre(entero: string): PartesDelNombre {
  const corte = CORTE.exec(entero);
  if (!corte) return { nombre: entero, sitio: "" };
  return {
    nombre: entero.slice(0, corte.index),
    sitio: entero.slice(corte.index + corte[0].length),
  };
}

/** El nombre sin su sitio. */
export const nombreCorto = (entero: string): string => partesDelNombre(entero).nombre;

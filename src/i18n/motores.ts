/**
 * **Arrancar y apagar «los motores» en los aviones de más de uno.**
 *
 * La tarjeta del puesto decía «Arrancá el motor» en el JAZ 90, que lleva dos,
 * mientras la persona de tierra decía «ya pueden arrancar los motores»: dos
 * voces contando el mismo avión de dos maneras. Lo mismo al llegar, con
 * «apagá el motor» y la seña de cortar motores. Lo que se arranca y se apaga
 * son los motores que lleva ese avión.
 *
 * Solo estas frases, las de la llave. «Bajá el motor» y compañía hablan de la
 * palanca del gas, que en la cabina de un bimotor también se mueve de una vez.
 *
 * Y si el idioma activo no trae la del plural, se queda con su frase de
 * siempre antes que caer al castellano: el guaraní no marca el número en
 * «motor», y «Emyandy motor» vale para uno y para cuatro.
 */
import { hayTextoEnEsteIdioma, type TranslationKey } from "./index";

const CON_VARIOS: Partial<Record<TranslationKey, TranslationKey>> = {
  "vuelo.estacionado": "vuelo.estacionado.varios",
  "vuelo.enPuesto": "vuelo.enPuesto.varios",
  "vuelo.cortaMotores": "vuelo.cortaMotores.varios",
};

/*
 * **Y al revés: las que nacieron en plural**, las de la autorrotación, que se
 * escribieron con el Super Puma y sus dos Makila. El UH-1H lleva un solo T53,
 * y «se pararon los motores» no es verdad en él (enmienda H295 del ADR 0026).
 */
const CON_UNO: Partial<Record<TranslationKey, TranslationKey>> = {
  "ejercicio.autorrotacion.antes": "ejercicio.autorrotacion.antesUnMotor",
  "ejercicio.autorrotacion.ahora": "ejercicio.autorrotacion.ahoraUnMotor",
  "ejercicio.autorrotacion.ahoraTuyo": "ejercicio.autorrotacion.ahoraTuyoUnMotor",
};

/**
 * La clave de esa frase para un avión con `motores` motores, o la misma
 * clave si no tiene variante. `hay` pregunta si el idioma activo la trae.
 */
export function conSusMotores<K extends string>(
  clave: K,
  motores: number,
  hay: (k: TranslationKey) => boolean = hayTextoEnEsteIdioma,
): K | TranslationKey {
  const otra = (motores < 2 ? CON_UNO : CON_VARIOS)[clave as TranslationKey];
  if (!otra || !hay(otra)) return clave;
  return otra;
}

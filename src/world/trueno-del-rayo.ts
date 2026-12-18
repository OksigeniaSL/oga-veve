/**
 * **El trueno de cada rayo**: lo lejos que cae el rayo, cuál de los truenos
 * suena, lo fuerte y cuándo llega (#179).
 *
 * El rayo de la lluvia de tormenta no tenía sitio: era un sorteo
 * —`tocaRelampago` en `lluvia.ts`— y su trueno sonaba con la fuerza de la
 * lluvia, así que con una tormenta fuerte todos chascaban como si cayeran al
 * lado y con una floja todos retumbaban como si cayeran lejos. Una tormenta de
 * verdad tiene de los dos. Ahora cada rayo cae a una distancia, y todo lo
 * demás sale de ella.
 *
 * ## Lo lejos que cae
 *
 * La ley es la de López y Holle (1999), *The distance between successive
 * lightning flashes*, NOAA Technical Memorandum ERL NSSL-105: con la red de
 * detección de rayos de Estados Unidos, a qué distancia cae a tierra cada
 * rayo del anterior de la misma tormenta. Es la medida que vale aquí, y el
 * propio informe la plantea así: lo que importa a quien está debajo es lo
 * probable que sea que el siguiente rayo, de cualquier parte de la tormenta,
 * caiga del anterior a la distancia a la que está esa persona. Quien vuela
 * con la tormenta lloviéndole encima está donde caen sus rayos, así que lo
 * lejos que cae el siguiente del anterior es lo lejos que cae de él.
 *
 * La distribución que miden es «casi lognormal», con la mayoría cerca y unos
 * pocos lejos; cuentan como de la misma tormenta los que caen a menos de
 * quince kilómetros del anterior. Su tabla 9, en las tormentas pequeñas y
 * medianas (Tampa, el noroeste y el noreste de Colorado; 1.252 pares), da los
 * percentiles 25, 50, 75 y 95 entre 2,1 y 2,2 km, entre 3,8 y 4,6, entre 7,0 y
 * 8,2 y entre 12,7 y 13,6. Aquí es **una lognormal cortada a quince
 * kilómetros**, la de su criterio, con mediana 5,6 km y dispersión 1,14 en el
 * logaritmo antes del corte: ajustada por mínimos cuadrados en el logaritmo a
 * las tres regiones, pesadas por sus pares, da 2,2, 4,2, 7,6 y 12,8 km. La
 * tormenta de Oklahoma del mismo informe, con la mitad a más de nueve
 * kilómetros, se deja fuera: es un sistema de mesoescala, y la tormenta del
 * parte es una tormenta.
 *
 * ## Hasta dónde se oye
 *
 * Veinte kilómetros. El Met Office: «rarely heard more than 20 km away»; el
 * servicio meteorológico de Canadá: «as far away as 20 km»; el de Australia,
 * de ordinario hasta quince y, en una noche quieta, hasta veinticinco; el de
 * Estados Unidos, unas diez millas. Más allá, el rayo se ve y no suena. Los
 * de la lluvia, cortados a quince, se oyen siempre; el que no se oye es el de
 * otra tormenta, como el del ejercicio visto desde su margen.
 *
 * ## Cuál suena, y lo fuerte
 *
 * Con la fuerza de siempre (`cualTrueno` y `volumenDelTrueno` en
 * `audio/truenos.ts`), que ahora sale de la distancia: uno encima, a menos de
 * medio kilómetro, y cero donde ya no se oye, **en logaritmo**, que es como
 * baja el nivel de un sonido que se abre al alejarse (veinte decibelios cada
 * vez que se multiplica la distancia por diez). A tercios, el chasquido llega
 * hasta 1,7 km y el retumbo empieza a 5,8, que es lo que dicen los servicios
 * meteorológicos: el chasquido seco, cuando el rayo ha pasado cerca; el
 * retumbo, cuando ha caído a unas millas.
 *
 * ## Cuándo llega
 *
 * El sonido tarda la distancia entre su velocidad, unos tres segundos por
 * kilómetro, con la velocidad del aire de ese momento y a la altura del
 * avión: el trueno empieza a oírse desde el trozo del rayo más cercano, y con
 * el avión debajo de la nube ese trozo está a su misma altura. Pero solo en
 * los peldaños en que el trueno llega tarde; en los de abajo suena con el
 * destello. El porqué, en `elTruenoLlegaTarde` (`flight/escalera.ts`).
 *
 * El rayo que toca el avión, a cero: suena con el fogonazo en los cuatro.
 *
 * Este módulo no suena ni dibuja, y el azar entra de fuera: así se prueba sin
 * navegador.
 */

import { elTruenoLlegaTarde, type Peldano } from "../flight/escalera";

/** La mediana de la lognormal antes del corte, m. */
export const MEDIANA_DEL_RAYO = 5600;
/** Su dispersión, en el logaritmo natural. */
export const DISPERSION_DEL_RAYO = 1.14;
/** Hasta dónde caen los rayos de la misma tormenta, m: el criterio del informe. */
export const CORTE_DEL_RAYO = 15000;
/** Hasta dónde se oye un trueno, m. */
export const ALCANCE_DEL_TRUENO = 20000;
/** A menos de esto, el trueno pega con toda su fuerza, m. */
export const ENCIMA = 500;
/** La velocidad del sonido al nivel del mar en la atmósfera estándar, m/s: si no llega otra. */
const SONIDO_ESTANDAR = 340.3;

const entre = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));

/**
 * La función de error, con la aproximación de Abramowitz y Stegun (7.1.26):
 * menos de dos diezmillonésimas de error, que es mucho más de lo que pide un
 * trueno.
 */
function erf(x: number): number {
  const s = Math.sign(x);
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-a * a);
  return s * y;
}

/** La normal acumulada. */
const normal = (z: number): number => 0.5 * (1 + erf(z / Math.SQRT2));

/**
 * **Lo lejos que cae un rayo** de quien vuela bajo la tormenta, m, para un
 * azar de cero a uno: la inversa de la lognormal cortada.
 *
 * Por bisección y no con una fórmula cerrada de la inversa: se hace una vez
 * por rayo, unas pocas veces por minuto, y así no hay una segunda
 * aproximación que probar.
 */
export function distanciaDelRayo(azar: number): number {
  const a = Number.isFinite(azar) ? entre(azar, 0, 1) : 0.5;
  const mu = Math.log(MEDIANA_DEL_RAYO);
  const corte = (Math.log(CORTE_DEL_RAYO) - mu) / DISPERSION_DEL_RAYO;
  const busca = a * normal(corte);
  let bajo = -8;
  let alto = corte;
  for (let i = 0; i < 60; i++) {
    const medio = (bajo + alto) / 2;
    if (normal(medio) < busca) bajo = medio;
    else alto = medio;
  }
  return Math.exp(mu + DISPERSION_DEL_RAYO * ((bajo + alto) / 2));
}

/** Si el trueno de un rayo que cae a esa distancia, m, llega a oírse. */
export function seOyeElTrueno(distancia: number): boolean {
  return Number.isFinite(distancia) && distancia >= 0 && distancia <= ALCANCE_DEL_TRUENO;
}

/**
 * **La fuerza del trueno** por lo lejos que cae, de cero a uno: la que piden
 * `cualTrueno` y `volumenDelTrueno`.
 */
export function fuerzaDelTrueno(distancia: number): number {
  if (!Number.isFinite(distancia)) return 0;
  if (distancia <= ENCIMA) return 1;
  return entre(Math.log(ALCANCE_DEL_TRUENO / distancia) / Math.log(ALCANCE_DEL_TRUENO / ENCIMA), 0, 1);
}

/**
 * **Lo que tarda en llegar**, s: la distancia entre la velocidad del sonido
 * en los peldaños en que el trueno llega tarde, y cero en los otros.
 */
export function retrasoDelTrueno(distancia: number, sonido: number, peldano: Peldano): number {
  if (!elTruenoLlegaTarde(peldano)) return 0;
  const c = Number.isFinite(sonido) && sonido > 0 ? sonido : SONIDO_ESTANDAR;
  return Math.max(0, Number.isFinite(distancia) ? distancia : 0) / c;
}

/** Un trueno que ya ha salido: con qué fuerza suena y cuánto tarda, s. */
export interface TruenoQueSale {
  readonly fuerza: number;
  readonly retraso: number;
}

/**
 * **El trueno de un rayo** que cae a `distancia` m, con el sonido a `sonido`
 * m/s, en ese peldaño; o `null` si cae más allá de donde se oye.
 */
export function truenoDelRayo(
  distancia: number,
  sonido: number,
  peldano: Peldano,
): TruenoQueSale | null {
  if (!seOyeElTrueno(distancia)) return null;
  return {
    fuerza: fuerzaDelTrueno(distancia),
    retraso: retrasoDelTrueno(distancia, sonido, peldano),
  };
}

/**
 * Los que pueden ir a la vez por el aire: a veinte kilómetros un trueno tarda
 * un minuto, y en una tormenta fuerte cae un rayo cada dos segundos y medio.
 * Con más, el más viejo se pierde.
 */
const EN_CAMINO_COMO_MUCHO = 32;

/**
 * **Los truenos que van por el aire**: salen con su rayo y suenan cuando
 * llegan. Por el tiempo del juego y no por el reloj del audio, para que se
 * pare con la pausa y se pueda probar sin navegador.
 */
export class TruenosEnCamino {
  private readonly cola: { falta: number; fuerza: number }[] = [];

  /** Un trueno que acaba de salir. */
  sale(trueno: TruenoQueSale): void {
    if (this.cola.length >= EN_CAMINO_COMO_MUCHO) this.cola.shift();
    this.cola.push({ falta: trueno.retraso, fuerza: trueno.fuerza });
  }

  /** Los que llegan en este paso, por su fuerza, en el orden en que llegan. */
  paso(dt: number): number[] {
    if (this.cola.length === 0) return [];
    const avanza = dt > 0 ? dt : 0;
    const llegan: { falta: number; fuerza: number }[] = [];
    for (let i = this.cola.length - 1; i >= 0; i--) {
      const t = this.cola[i];
      if (!t) continue;
      t.falta -= avanza;
      if (t.falta <= 0) {
        llegan.push(t);
        this.cola.splice(i, 1);
      }
    }
    return llegan.sort((a, b) => a.falta - b.falta).map((t) => t.fuerza);
  }

  /** Cuántos van por el aire. */
  get enCamino(): number {
    return this.cola.length;
  }

  /** Vuelo nuevo: los que iban por el aire eran de otro cielo. */
  reiniciar(): void {
    this.cola.length = 0;
  }
}

/**
 * **Lo que dura un trueno grabado**, s: las tres tomas de `assets/truenos/`
 * duran seis segundos.
 */
export const LO_QUE_DURA_EL_TRUENO = 6;

/**
 * **Lo más que se espera al silencio**, s desde el primer trueno: en una
 * tormenta fuerte cae un rayo cada dos segundos y medio, y esperando a que
 * se callen todos no se contaría nunca. A los quince segundos, «¿oíste el
 * trueno?» todavía habla del que se oyó.
 */
const ESPERA_COMO_MUCHO = 15;

/**
 * **Cuándo se cuenta el trueno que llegó tarde.** En el peldaño de los números
 * el trueno llega segundos después del destello —ver `elTruenoLlegaTarde`—, y
 * esa espera solo enseña algo si alguien dice qué es: que el sonido va mucho
 * más despacio que la luz y que contando los segundos se sabe lo lejos que
 * cayó. Lo dice la instructora, una vez por vuelo, **detrás** del trueno y no
 * encima: el ambiente se agacha cuando habla alguien, y taparía justo lo que
 * se quiere contar. Así que espera a que acabe el último que haya llegado,
 * con un tope por si no paran.
 *
 * Por el tiempo del juego, como los truenos: con la pausa no avanza.
 */
export class CuentaDelTrueno {
  private desdeElPrimero: number | null = null;
  private silencio = 0;

  /**
   * Un paso con los truenos con retraso que han llegado en él; `true` en el
   * paso en que toca contarlo. Después de decir que sí, vuelve a esperar al
   * siguiente: quien decide que sea una vez por vuelo es quien lo dice.
   */
  paso(dt: number, llegan: number): boolean {
    const avanza = dt > 0 ? dt : 0;
    if (this.desdeElPrimero === null) {
      if (llegan > 0) this.desdeElPrimero = this.silencio = 0;
      return false;
    }
    this.desdeElPrimero += avanza;
    this.silencio = llegan > 0 ? 0 : this.silencio + avanza;
    if (this.silencio < LO_QUE_DURA_EL_TRUENO && this.desdeElPrimero < ESPERA_COMO_MUCHO)
      return false;
    this.reiniciar();
    return true;
  }

  /** Vuelo nuevo: el trueno que se iba a contar era de otro cielo. */
  reiniciar(): void {
    this.desdeElPrimero = null;
    this.silencio = 0;
  }
}

/**
 * **El reventón de la tormenta**: la microrráfaga, el chorro de aire frío que
 * baja de un cumulonimbo, choca con el suelo y se abre hacia todos lados.
 *
 * Quien la cruza en una final se encuentra, por este orden, **viento de cara
 * que crece** —el avión sube y se acelera solo—, después **la descendente** en
 * el centro y al salir **viento de cola**: la indicada se cae y el avión se
 * hunde, justo cuando más cerca del suelo va. Es lo que tiró el vuelo 191 de
 * Delta en Dallas en 1985, y por eso existen el aviso de cortante y la
 * maniobra de escape.
 *
 * ## El modelo, y de dónde sale
 *
 * Es el de Oseguera y Bowles (*A Simple, Analytic 3-Dimensional Downburst
 * Model Based on Boundary Layer Stagnation Flow*, NASA TM-100632, 1988), hecho
 * para los simuladores de la NASA que estudiaron cómo escapar de una: un flujo
 * de punto de remanso axisimétrico, ajustado a los perfiles del modelo
 * meteorológico TASS y a los datos de campo de JAWS y NIMROD, que cumple la
 * continuidad. Con `r` la distancia al centro y `z` la altura sobre el suelo:
 *
 * - **la horizontal, hacia fuera**: `u = (λR²/2r)·(1 − e^{−(r/R)²})·(e^{−z/z*} − e^{−z/ε})`
 *   (su ecuación 5);
 * - **la vertical, hacia abajo**, la que sale de integrar la continuidad:
 *   `w = −λ·e^{−(r/R)²}·[z*(1 − e^{−z/z*}) − ε(1 − e^{−z/ε})]`.
 *
 * Y las cuatro cosas que la fijan, que son las del informe: el radio de la
 * columna `R`, el viento horizontal más fuerte, la altura a la que sopla y la
 * hondura del chorro. Del TASS salen dos proporciones fijas, `z_m/z* = 0,22` y
 * `z* / ε = 12,5`, y con ellas el máximo hacia fuera está en `r = 1,1212·R` y
 * vale `0,2357·λ·R` (p. 4). De ahí `λ`.
 *
 * ## La de la práctica
 *
 * Un kilómetro de radio de columna, doce metros por segundo de viento hacia
 * fuera —veintitrés nudos: de cara al entrar y de cola al salir, cuarenta y
 * seis de diferencia— a unos cien metros del suelo. Es de las que el AIM describe
 * como típicas: la columna que baja «typically less than 1 mile in diameter»,
 * la salida «approximately 2½ miles in diameter», vientos «as strong as 45
 * knots» y descendentes «as strong as 6,000 feet per minute» (FAA, AIM,
 * capítulo 7, sección 1, *Microbursts*; leído en una copia de faraim.org, donde
 * es el 7-1-24). Esta se queda por debajo de esos topes: es una que
 * un reactor con los motores a fondo puede atravesar subiendo, que es lo que
 * se practica. Ver `DE_LA_PRACTICA`.
 *
 * ## Lo que se simplifica
 *
 * - **Quieta en el tiempo**, como en el informe («frozen in time»): una de
 *   verdad sopla cada vez más fuerte los cinco primeros minutos y rara vez
 *   dura más de quince desde que toca el suelo (el mismo AIM): más de lo que
 *   dura una final.
 * - **Por encima de la hondura del chorro**, la descendente sigue creciendo
 *   hacia su tope, `0,92·λ·z*`, que con la de la práctica son unos veintiún
 *   metros por segundo, cuatro mil doscientos pies por minuto: dentro de lo
 *   que el AIM da como posible. Solo se vuela por ahí si se le pasa por
 *   encima del centro, que es justo lo que no se hace.
 *
 * Sin three.js, sin audio y sin DOM: se prueba sola.
 */

/** Las dos proporciones del TASS (Oseguera y Bowles, p. 4). */
export const ZM_SOBRE_ZESTRELLA = 0.22;
export const ZESTRELLA_SOBRE_EPSILON = 12.5;
/** Dónde sopla más hacia fuera, en radios de la columna, y cuánto, en `λR` (p. 4). */
export const RADIO_DEL_MAXIMO = 1.1212;
export const MAXIMO_EN_LAMBDA_R = 0.2357;

/** Una microrráfaga: dónde está y cómo es. Metros y m/s. */
export interface Microrrafaga {
  /** El centro de la columna, en coordenadas del mundo. */
  readonly x: number;
  readonly z: number;
  /** La cota del suelo debajo, m: las alturas del modelo son sobre el suelo. */
  readonly suelo: number;
  /** El radio de la columna que baja, `R`, m. */
  readonly radio: number;
  /** El viento hacia fuera más fuerte, m/s. */
  readonly vientoMaximo: number;
  /** La altura a la que sopla ese máximo, `z_m`, m. */
  readonly alturaDelMaximo: number;
}

/**
 * **La de la práctica**, sin sitio: un kilómetro de columna, doce metros por
 * segundo hacia fuera a cien metros. Ver la cabecera. Cruzada por una senda de
 * tres grados a setenta metros por segundo, su factor F medio en un kilómetro
 * llega a 0,18: por encima del umbral del aviso, 0,13, y al alcance de lo que
 * sube un bimotor de reacción a fondo, que pasa de 0,2 (ver `modo-7.ts`).
 */
export const DE_LA_PRACTICA: Omit<Microrrafaga, "x" | "z" | "suelo"> = {
  radio: 1000,
  vientoMaximo: 12,
  alturaDelMaximo: 99,
};

/**
 * **Dónde va el centro en la práctica**, m antes del umbral en uso, por la
 * prolongación de la pista. A tres kilómetros, una senda de tres grados pasa
 * por el centro a unos 170 m, y la caja del E170 avisa a unos 3,1 km del
 * umbral y 175 m de alto (`modo-7.test.ts`): por encima de los quinientos pies
 * de la puerta y lejos de los mínimos, que es justo lo que se practica, irse
 * sin esperarlos. Y lo bastante cerca de la pista para que se vea como lo que
 * es: la tormenta que está sobre el campo.
 */
export const DEL_UMBRAL_EN_LA_PRACTICA = 3000;

/** Las escalas del modelo que salen de las cuatro de la ficha. */
export function escalasDe(m: Pick<Microrrafaga, "radio" | "vientoMaximo" | "alturaDelMaximo">): {
  readonly lambda: number;
  readonly zEstrella: number;
  readonly epsilon: number;
} {
  const zEstrella = m.alturaDelMaximo / ZM_SOBRE_ZESTRELLA;
  return {
    lambda: m.vientoMaximo / (MAXIMO_EN_LAMBDA_R * m.radio),
    zEstrella,
    epsilon: zEstrella / ZESTRELLA_SOBRE_EPSILON,
  };
}

/** El viento de la microrráfaga en un punto, m/s en ejes del mundo; `y` hacia arriba. */
export interface VientoDeLaMicrorrafaga {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

const CALMA: VientoDeLaMicrorrafaga = { x: 0, y: 0, z: 0 };

/**
 * **El viento de la microrráfaga aquí**: `x` y `z` del mundo, y `altura`, la
 * cota, m. En el suelo y por debajo, nada: el modelo va a cero en el suelo,
 * que es su punto de remanso.
 *
 * `suelo`, la cota del suelo de debajo si se sabe: el chorro se abre sobre el
 * suelo que pisa, y en un campo en ladera no es el mismo en toda la final.
 */
export function vientoDeLaMicrorrafaga(
  m: Microrrafaga,
  x: number,
  altura: number,
  z: number,
  suelo = m.suelo,
): VientoDeLaMicrorrafaga {
  const h = altura - suelo;
  if (h <= 0) return CALMA;
  const { lambda, zEstrella, epsilon } = escalasDe(m);
  const dx = x - m.x;
  const dz = z - m.z;
  const r = Math.hypot(dx, dz);
  const R = m.radio;
  const forma = Math.exp(-h / zEstrella) - Math.exp(-h / epsilon);
  const campana = Math.exp(-(r * r) / (R * R));
  // La vertical: la integral de la forma, de cero a h. Ver la cabecera.
  const integral = zEstrella * (1 - Math.exp(-h / zEstrella)) - epsilon * (1 - Math.exp(-h / epsilon));
  const y = -lambda * campana * integral;
  /*
   * En el eje la horizontal es cero; cerca, `u ≈ λ·r·forma/2`, que es el
   * límite de la fórmula: se usa por debajo de un metro para no dividir por
   * casi nada.
   */
  if (r < 1) return { x: (lambda / 2) * forma * dx, y, z: (lambda / 2) * forma * dz };
  const u = ((lambda * R * R) / (2 * r)) * (1 - campana) * forma;
  return { x: (u * dx) / r, y, z: (u * dz) / r };
}

/** El viento hacia fuera más fuerte de esta microrráfaga, m/s, por el modelo: para las pruebas. */
export function maximoHaciaFuera(m: Pick<Microrrafaga, "radio" | "vientoMaximo" | "alturaDelMaximo">): number {
  const { lambda } = escalasDe(m);
  return MAXIMO_EN_LAMBDA_R * lambda * m.radio;
}

/**
 * **La luz de la Luna**: cuánto alumbra el suelo y cuánto aclara el cielo,
 * con su fase y su altura.
 *
 * La Luna salía en su fase y no alumbraba nada (#179): con luna llena el campo
 * de noche estaba tan negro como con luna nueva. Y de verdad no es así. Con
 * luna llena se ven los caminos, los montes y el agua; con luna nueva, nada.
 *
 * ## Las cuentas, y de dónde salen
 *
 * Todas de **Krisciunas y Schaefer (1991)**, «A model of the brightness of
 * moonlight», *PASP* 103, 1033-1039, el modelo con el que los observatorios
 * calculan cuánto les estorba la Luna:
 *
 * - **La luz que llega de la Luna**, fuera del aire y a su distancia media, con
 *   el ángulo de fase α —0 con luna llena, 90 en los cuartos, 180 con luna
 *   nueva—: `I* = 10^(−0,4·(3,84 + 0,026·|α| + 4·10⁻⁹·α⁴))` bujías-pie (su
 *   ecuación 20). Con luna llena son 0,031 bujías-pie, **0,31 lux**. El Sol
 *   da cien mil: la Luna llena alumbra cuatrocientas mil veces menos. En un
 *   cuarto, once veces menos que llena, y no la mitad: la luna llena brilla
 *   de más porque desde la Tierra no se le ven las sombras.
 * - **Lo que se come el aire** de esa luz, con la extinción en V de 0,172
 *   magnitudes por masa de aire. La masa de aire de la luz directa, con la
 *   fórmula de Kasten y Young (1989), que vale hasta el horizonte —allí son
 *   treinta y ocho masas—; la de Krisciunas y Schaefer, para el cielo que
 *   aclara, que es la de su modelo.
 * - **Cuánto aclara el cielo** en una dirección a ρ grados de la Luna, en
 *   nanolamberts (sus ecuaciones 15 a 21), frente al cielo oscuro de 79 nL en
 *   el cenit (su ecuación 2).
 *
 * ## Y cómo se lleva al juego
 *
 * En la escala del sol la luz de la Luna sería cero: el juego dibuja la noche
 * **con el ojo hecho a la oscuridad**, que es como se ve, y la luna llena se
 * mide contra esa noche y no contra el día. Su nivel —`LUZ_DE_LA_LUNA_LLENA`—
 * está puesto mirando con la tarjeta del portátil, como los colores de la
 * noche; lo que no se pone a ojo es **la proporción** entre fases y alturas,
 * que sale de las cuentas de arriba. Y esa proporción, con el exponente de
 * Stevens para la claridad de una superficie vista a oscuras, un tercio
 * (S. S. Stevens, «To honor Fechner and repeal his law», *Science* 133,
 * 1961): un cuarto de luna, con once veces menos luz, se ve algo menos de la
 * mitad de claro que la llena, que es lo que cuenta quien camina de noche por
 * el campo.
 *
 * La geometría no se comprime: una ladera de cara a la Luna y otra de
 * espaldas se ven con la diferencia que tienen. Eso lo hace la luz
 * direccional del juego por su cuenta.
 */

import { GRADO } from "./cielo-de-noche";

/** Bujías-pie a lux. */
const LUX_POR_BUJIA_PIE = 10.764;

/** La extinción en V, magnitudes por masa de aire. Krisciunas y Schaefer (1991). */
export const EXTINCION_V = 0.172;

/** El cielo oscuro en el cenit, nanolamberts. Krisciunas y Schaefer (1991), ec. 2. */
export const CIELO_OSCURO_EN_EL_CENIT = 79;

/**
 * **El ángulo de fase** α en grados por la fracción alumbrada del disco: la
 * elongación ψ sale de `fase = (1 − cos ψ)/2`, y α es lo que le falta a ψ
 * para 180. La Luna está tan cerca que la diferencia con la cuenta exacta es
 * una décima de grado.
 */
export function anguloDeFase(fase: number): number {
  const f = Math.max(0, Math.min(1, fase));
  return 180 - Math.acos(1 - 2 * f) / GRADO;
}

/**
 * **La luz de la Luna fuera del aire**, en lux sobre una superficie que la
 * mira de frente, con el ángulo de fase α en grados. Krisciunas y Schaefer
 * (1991), ec. 20.
 */
export function luzFueraDelAire(alfa: number): number {
  const a = Math.abs(alfa);
  return Math.pow(10, -0.4 * (3.84 + 0.026 * a + 4e-9 * a ** 4)) * LUX_POR_BUJIA_PIE;
}

/**
 * La masa de aire de la luz directa con el astro a `altura` grados: Kasten y
 * Young (1989), «Revised optical air mass tables and approximation formula»,
 * *Applied Optics* 28, 4735. Uno en el cenit y treinta y ocho en el horizonte.
 */
export function masaDeAire(altura: number): number {
  const h = Math.max(0, altura);
  return 1 / (Math.sin(h * GRADO) + 0.50572 * Math.pow(h + 6.07995, -1.6364));
}

/**
 * La masa de aire del modelo de Krisciunas y Schaefer (1991), ec. 3, con la
 * distancia al cenit en grados. Solo para el cielo que aclara la Luna: es con
 * la que está ajustado su modelo.
 */
export function masaDeAireDelCielo(zenit: number): number {
  const s = Math.sin(Math.min(90, Math.max(0, zenit)) * GRADO);
  return 1 / Math.sqrt(1 - 0.96 * s * s);
}

/**
 * **Cuánto ha salido la Luna**, de 0 a 1: nada medio grado por debajo del
 * horizonte —medio disco y la refracción— y entera a dos grados por encima,
 * suave. Para que su luz no se encienda de golpe al asomar.
 */
export function laLunaSale(altura: number): number {
  const t = Math.max(0, Math.min(1, (altura + 0.5) / 2.5));
  return t * t * (3 - 2 * t);
}

/**
 * **La luz de la Luna en el suelo**, en lux sobre una superficie que la mira
 * de frente, con su fase —de 0 a 1, ver `iluminada` en `cielo-de-noche.ts`— y
 * su altura en grados. Con la Luna bajo el horizonte, cero; y al salir y al
 * ponerse, por el aire rasante, casi nada.
 */
export function luzDeLaLuna(fase: number, altura: number): number {
  if (altura <= -0.5) return 0;
  return (
    luzFueraDelAire(anguloDeFase(fase)) *
    Math.pow(10, -0.4 * EXTINCION_V * masaDeAire(altura)) *
    laLunaSale(altura)
  );
}

/** La luna llena en el cenit, en lux: la referencia de la escala del juego. */
export const LUX_DE_LA_LLENA_EN_EL_CENIT = luzDeLaLuna(1, 90);

/**
 * **Cuánto alumbra la luna llena en el cenit en el juego**: la intensidad de
 * la luz direccional. Puesto mirando con la tarjeta del portátil, de noche en
 * Asunción: el campo se distingue —los caminos, las manchas de monte, el
 * río— y sigue siendo de noche. El sol de mediodía es 3,1.
 */
export const LUZ_DE_LA_LUNA_LLENA = 0.55;

/** El exponente de Stevens para la claridad de una superficie a oscuras. */
export const EXPONENTE_DE_STEVENS = 1 / 3;

/**
 * **La luz de la Luna en el juego**, la intensidad de la luz direccional, con
 * su fase y su altura. Ver la cabecera.
 */
export function luzDeLaLunaEnElJuego(fase: number, altura: number): number {
  const lux = luzDeLaLuna(fase, altura);
  if (lux <= 0) return 0;
  return LUZ_DE_LA_LUNA_LLENA * Math.pow(lux / LUX_DE_LA_LLENA_EN_EL_CENIT, EXPONENTE_DE_STEVENS);
}

/**
 * **Cuánto aclara la Luna el cielo** en una dirección, en nanolamberts:
 * Krisciunas y Schaefer (1991), ecs. 15 a 21. `rho` es la distancia en el
 * cielo entre esa dirección y la Luna; `zenit`, la de esa dirección al cenit;
 * `zenitDeLaLuna`, la de la Luna; todo en grados. La dispersión de Rayleigh
 * —el primer término— más la de los aerosoles, que se amontona alrededor de
 * la Luna.
 */
export function cieloQueAclaraLaLuna(
  fase: number,
  rho: number,
  zenit: number,
  zenitDeLaLuna: number,
): number {
  if (zenitDeLaLuna >= 90.5 || zenit >= 90) return 0;
  const r = Math.max(rho, 1);
  const cos = Math.cos(r * GRADO);
  const dispersion = Math.pow(10, 5.36) * (1.06 + cos * cos) + Math.pow(10, 6.15 - r / 40);
  const fuera = luzFueraDelAire(anguloDeFase(fase)) / LUX_POR_BUJIA_PIE;
  return (
    dispersion *
    fuera *
    Math.pow(10, -0.4 * EXTINCION_V * masaDeAireDelCielo(zenitDeLaLuna)) *
    (1 - Math.pow(10, -0.4 * EXTINCION_V * masaDeAireDelCielo(zenit))) *
    // Y al ponerse, sin salto: la Vía Láctea no se enciende de golpe.
    laLunaSale(90 - zenitDeLaLuna)
  );
}

/**
 * El cielo oscuro, sin Luna, a `zenit` grados del cenit, en nanolamberts:
 * más claro hacia el horizonte, porque se mira a través de más aire que
 * brilla. Krisciunas y Schaefer (1991), ec. 2.
 */
export function cieloOscuro(zenit: number): number {
  const X = masaDeAireDelCielo(zenit);
  return CIELO_OSCURO_EN_EL_CENIT * Math.pow(10, -0.4 * EXTINCION_V * (X - 1)) * X;
}

/**
 * **Lo que deja ver la Luna**, de 0 a 1: el contraste de una mancha tenue del
 * cielo —la Vía Láctea, las Nubes de Magallanes— con la Luna, frente al que
 * tiene sin ella. Una mancha que se ve el doble de clara que el cielo oscuro
 * se queda en nada cuando el cielo de alrededor es veinte veces más claro: no
 * se ha ido, la tapa el cielo. Es por lo que se miran sin Luna.
 */
export function loQueDejaVerLaLuna(
  fase: number,
  rho: number,
  zenit: number,
  zenitDeLaLuna: number,
): number {
  const oscuro = cieloOscuro(zenit);
  return oscuro / (oscuro + cieloQueAclaraLaLuna(fase, rho, zenit, zenitDeLaLuna));
}

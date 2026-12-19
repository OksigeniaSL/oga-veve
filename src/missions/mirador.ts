/**
 * **El mirador**: desde dónde se entiende lo que se mira.
 *
 * Una represa vista desde el lago es un muro que asoma del agua; vista desde
 * el río, por debajo y algo por encima de su cresta, es el lago arriba, el
 * río abajo y la pared en medio, que es justo lo que hay que entender. Unos
 * saltos vistos desde aguas arriba son un río que se acaba; desde el cañón,
 * son el agua cayendo por el escalón de roca. Y una misión jesuítica vista de
 * lado es un muro de piedra; desde arriba es la plaza, la iglesia y las
 * tiras de casas, que es como se trazó. Ver el issue #87: **se enseña lo que
 * se ve y por qué es así, y si no se puede señalar por la ventanilla, no
 * entra**.
 *
 * Así que la foto no se gana tocando un botón en cualquier parte: se gana
 * **poniéndose donde se ve**. Tres cosas que se miden con lo que el juego ya
 * sabe —dónde está el avión y hacia dónde va—, y una cuarta que es de cajón:
 *
 * - **la distancia en planta**, entre un cerca y un lejos: a cuarenta
 *   kilómetros la represa es un píxel, y encima de ella no se ve la pared;
 * - **la altura sobre el sitio**, entre un bajo y un alto: por debajo de la
 *   cresta no se ve el lago, y a tres mil metros no se ve el agua caer;
 * - **el lado**, si importa: el arco de rumbos, del sitio al avión, desde el
 *   que se ve la cara que enseña;
 * - y **que se vea desde el asiento**: por el parabrisas, delante y poco por
 *   debajo del horizonte, que más abajo lo tapa el morro; o por la ventanilla
 *   de un lado, que deja mirar bastante más hacia abajo. Detrás no se ve, y
 *   debajo del avión tampoco. La primera versión daba la foto con el sitio
 *   en cualquier parte por delante, y el banco lo enseñó: en la cabina, en el
 *   momento de la foto, los saltos y Trinidad estaban tapados por el morro.
 *   Por eso a Trinidad se la fotografía como se fotografía algo desde un
 *   avión: dando la vuelta a su alrededor, por la ventanilla.
 *
 * Es lógica pura, como el runner: se prueba sin navegador.
 */

import { rumboHacia } from "../world/rumbo";

/**
 * **Las fotos que se ganan en un mirador**, una por sitio. El `id` es lo que
 * se guarda en el perfil, así que no se cambia nunca. Ver `flight/fotos.ts`.
 */
export type FotoDeMirador = "itaipu" | "monday" | "trinidad";

export interface Mirador {
  /** El sitio que se mira, en el mundo de la misión: donde se dibuja su modelo. */
  readonly x: number;
  readonly z: number;
  /** Su cota, m sobre el mar: la altura se cuenta desde ella. */
  readonly cota: number;
  /** La distancia en planta, m, entre la que se ve. */
  readonly cerca: number;
  readonly lejos: number;
  /** La altura sobre la cota del sitio, m, entre la que se ve. */
  readonly bajo: number;
  readonly alto: number;
  /**
   * **El lado**: el rumbo verdadero del sitio al avión, en grados, y cuánto se
   * abre a cada lado. Sin él, de cualquier lado: lo que se ve desde arriba.
   */
  readonly lado?: { readonly rumbo: number; readonly abre: number };
  /** La foto que se gana. */
  readonly foto: FotoDeMirador;
}

/**
 * **Por el parabrisas**: hasta cuántos grados del morro, a cada lado, y hasta
 * cuántos por debajo del horizonte. Medido en la cabina de la avioneta del
 * juego con `scripts/ver-miradores.mjs`: la presa de Itaipú, siete grados y
 * medio por debajo del horizonte, asoma justo por encima del capó; más abajo,
 * el capó y el panel la tapan.
 */
export const POR_EL_PARABRISAS = { lado: 35, abajo: 8 } as const;

/**
 * **Por la ventanilla**: de ahí hasta poco más del través, y hasta cincuenta
 * grados hacia abajo, que es como se mira algo desde un avión, con el ala
 * levantada o por debajo de ella. Más atrás, de espaldas.
 */
export const POR_LA_VENTANILLA = { lado: 110, abajo: 50 } as const;

/** Por qué no se ve, si no se ve. Es lo que un banco o una prueba quieren saber. */
export type PorQueNoSeVe = "lejos" | "cerca" | "bajo" | "alto" | "debajo" | "lado" | "de-espaldas";

const GRADOS = 180 / Math.PI;

/** La diferencia entre dos rumbos en grados, de 0 a 180. */
function entreRumbos(a: number, b: number): number {
  const d = (((a - b) % 360) + 540) % 360 - 180;
  return Math.abs(d);
}

/**
 * **Si desde aquí se ve** lo que el mirador enseña. `rumbo` es el del avión,
 * en radianes y como lo da el modelo de vuelo: cero al norte y creciendo al
 * este. Devuelve `null` si se ve, o lo primero que falla.
 */
export function porQueNoSeVe(
  m: Mirador,
  donde: { readonly x: number; readonly y: number; readonly z: number },
  rumbo: number,
): PorQueNoSeVe | null {
  const dx = donde.x - m.x;
  const dz = donde.z - m.z;
  const enPlanta = Math.hypot(dx, dz);
  if (enPlanta > m.lejos) return "lejos";
  if (enPlanta < m.cerca) return "cerca";
  const altura = donde.y - m.cota;
  if (altura < m.bajo) return "bajo";
  if (altura > m.alto) return "alto";
  // Cuántos grados por debajo del horizonte queda el sitio.
  const hundido = Math.atan2(altura, enPlanta) * GRADOS;
  if (hundido > POR_LA_VENTANILLA.abajo) return "debajo";
  if (m.lado) {
    const desdeElSitio = rumboHacia(m.x, m.z, donde.x, donde.z) * GRADOS;
    if (entreRumbos(desdeElSitio, m.lado.rumbo) > m.lado.abre) return "lado";
  }
  const delMorro = entreRumbos(rumboHacia(donde.x, donde.z, m.x, m.z) * GRADOS, rumbo * GRADOS);
  if (delMorro > POR_LA_VENTANILLA.lado) return "de-espaldas";
  if (delMorro <= POR_EL_PARABRISAS.lado && hundido > POR_EL_PARABRISAS.abajo) return "debajo";
  return null;
}

/** Si desde aquí se ve. Ver `porQueNoSeVe`. */
export function seVeDesde(
  m: Mirador,
  donde: { readonly x: number; readonly y: number; readonly z: number },
  rumbo: number,
): boolean {
  return porQueNoSeVe(m, donde, rumbo) === null;
}

/**
 * **El punto al que se va**: el centro del mirador, en su lado y a media
 * distancia. Es lo que señalan la aguja y el plano; sin lado, el sitio mismo,
 * al que se le da la vuelta.
 */
export function puntoDelMirador(m: Mirador): { x: number; z: number } {
  if (!m.lado) return { x: m.x, z: m.z };
  const d = (m.cerca + m.lejos) / 2;
  const r = m.lado.rumbo / GRADOS;
  return { x: m.x + d * Math.sin(r), z: m.z - d * Math.cos(r) };
}

/**
 * **La pista sin palabras**, cuando lo único que falta es la altura: ya se
 * está a la distancia buena, pero por encima o por debajo de donde se ve. La
 * tarjeta de la cámara con la flecha que toca, en los cuatro peldaños; lo
 * demás —ir al sitio, el lado— ya lo dicen la aguja y la voz. Ver
 * `avisarDelMirador` en `game.ts`.
 */
export function pistaDelMirador(por: PorQueNoSeVe | null): "foto-mas-bajo" | "foto-mas-alto" | null {
  if (por === "alto") return "foto-mas-bajo";
  if (por === "bajo") return "foto-mas-alto";
  return null;
}

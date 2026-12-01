/**
 * **La toma larga**: si no se toca en la zona de toma, al aire (punto 206 de
 * la lista).
 *
 * Con el JAZ 120 y teclado, en una final sin estabilizar: se posó tarde, no
 * le dio la pista y se salió por el final. Nadie le propuso irse. Lo que se
 * decía en una toma así era lo de siempre —el veredicto, «frená» y, al
 * final, el percance de pasarse la pista—: el juego dejaba llegar al final
 * del asfalto sin que nadie dijera que había otra salida, que es la buena.
 *
 * ## Lo real
 *
 * - **Se toca en la zona de toma, o se va al aire.** La zona de toma es «la
 *   parte de la pista, situada después del umbral, destinada a que los aviones
 *   que aterrizan hagan el primer contacto con la pista» (OACI, Anexo 14, vol.
 *   I, cap. 1), y se ve: la pintan sus pares de barras, cada ciento cincuenta
 *   metros desde el umbral, tantos como pide lo que mide la pista —uno por
 *   debajo de 900 m, dos hasta 1.200, tres hasta 1.500, cuatro hasta 2.400 y
 *   seis de ahí para arriba—, y sin los que caen a cincuenta metros o menos
 *   del punto de visada, que ocupa su sitio (5.2.6.3 y 5.2.6.4, y la figura
 *   5-5, que en una pista de 2.400 m o más acaba en el par de 900). Así que
 *   aquí **la zona acaba donde acaba su pintura**: la última marca que se pinta
 *   para esa cabecera, par o punto de visada. De 195 m en una pista de menos
 *   de 800 a 922,5 en una de 2.400 o más. Ver `marcasDeLaZonaDeToma`.
 * - **Sin tope en el tercio.** Lo ponía la AC 91-79A de la FAA —de 500 a
 *   3.000 ft pasado el umbral, sin pasar del primer tercio—, pero está
 *   cancelada desde 2023, y la que la sustituye, la 91-79B, no define una
 *   zona: habla del punto de toma que supone la distancia de aterrizaje del
 *   manual y de irse al aire si no se consigue (3.9 y 5.2.4). El Anexo 14
 *   tampoco pone tercio: lo que mide la pista ya lo cuenta la tabla de los
 *   pares. Y que con lo que queda se pare lo mira aparte `noPara`, con la
 *   frenada de cada avión.
 * - **Y también después de tocar**, mientras haya velocidad, pista y no se
 *   hayan puesto las reversas: el FCTM del 737 lo llama *go-around after
 *   touchdown*, y una vez puesta la reversa la toma se termina parando.
 * - **Y si con lo que queda no se para**, lo mismo: con freno a fondo y lo
 *   que lleve, la cuenta de `rodaduraDeFrenada` en `carrera.ts`.
 *
 * La fuente, con su página: el Anexo 14 tal como lo transpone la Orden
 * FOM/2086/2011 (BOE núm. 178, 26-07-2011, BOE-A-2011-12867): la definición,
 * en el capítulo 1; la tabla del punto de visada, pág. 83785 (5-10); los pares,
 * 83785-83786 (5-10 y 5-11), y la figura 5-5, 83787. Ver el ADR 0027,
 * enmienda H130.
 *
 * ## En el juego
 *
 * En los peldaños de abajo la instructora lo propone **a tiempo y en calma**
 * —«así no, nos vamos al aire y lo volvemos a intentar»—, una vez por toma:
 * flotando pasada la zona, al tocar pasada la zona, o rodando sin pista para
 * parar mientras todavía se puede subir. Y si se hace, se felicita como
 * cualquier frustrada: ver `idaTrasTocar`, que es lo que deja al detector de
 * frustradas contar la que sale después de tocar. Renunciar es ganar.
 *
 * Función de estado sin pantalla ni voz: `Game` le dice dónde está el avión y
 * pone la tarjeta. Unidades del modelo: metros y m/s.
 */

import type { Peldano } from "./escalera";

/** Por qué se propone irse al aire en la toma. */
export type PorQueIrseEnLaToma = "largo" | "noPara";

/**
 * **El punto de visada**, m del umbral de aterrizaje a donde **empieza** la
 * señal: en el origen de la senda del PAPI si la cabecera lo tiene, y si no, a
 * la distancia de su tabla según lo que mide la pista para aterrizar (OACI,
 * Anexo 14, vol. I, 5.2.5.4 y su tabla, que es la 5-1 en la edición que
 * transpone la Orden FOM/2086/2011; el número cambia de una edición a otra,
 * la tabla no).
 *
 * 5.2.5.4 lo dice así: la señal comenzará a la distancia de la tabla,
 * «excepto que, en una pista con sistema visual indicador de pendiente de
 * aproximación, el comienzo de la señal coincidirá con el origen de la
 * pendiente de aproximación visual». Es lo que hace que el sitio al que se
 * apunta en el suelo y el de las luces que dan la senda sean el mismo: en El
 * Hierro el PAPI está a 133 m del umbral de la 16, y el punto de visada a
 * trescientos enseñaba a apuntar a un sitio y a bajar por la senda de otro.
 * `origenDeLaSenda` es el de `origenDeLaSendaVisual` en `world/sitio-del-papi.ts`,
 * el mismo que dibuja el PAPI.
 */
export function puntoDeVisada(
  paraAterrizar: number,
  origenDeLaSenda: number | null = null,
): number {
  if (origenDeLaSenda !== null) return origenDeLaSenda;
  if (paraAterrizar < 800) return 150;
  if (paraAterrizar < 1200) return 250;
  if (paraAterrizar < 2400) return 300;
  return 400;
}

/**
 * **Lo que mide a lo largo la señal del punto de visada**, m. La tabla pide
 * de 30 a 45 en las pistas de menos de 1.200 m y de 45 a 60 en las demás:
 * cuarenta y cinco es el único largo que vale en todas.
 */
export const LARGO_DEL_PUNTO_DE_VISADA = 45;

/**
 * **Lo que mide a lo largo cada barra de la zona de toma**, m: la
 * configuración A, de 22,5 por 3 como mínimo (5.2.6.4).
 */
export const LARGO_DE_LA_BARRA = 22.5;

/** Lo que separa un par de barras del siguiente, desde el umbral, m (5.2.6.4). */
export const PASO_DE_LA_ZONA = 150;

/**
 * A esto o menos del punto de visada, un par de barras se come con él y no
 * se pinta, m (5.2.6.4: los pares «que coincidan con una señal de punto de
 * visada o estén situados a 50 m o menos de ésta»). Medido **de borde a
 * borde**, lo que queda de pista sin pintar entre una señal y la otra.
 *
 * Con el punto de visada a la distancia de su tabla daba lo mismo medirlo del
 * principio de una señal al de la otra, y así se contaba. Con el punto en el
 * PAPI deja de dar lo mismo: en la 32L de Barajas, con el PAPI a 391 m, el par
 * de 450 está a 59 m de principio a principio y a 14 de borde a borde, casi
 * pegado a la señal. Eso es lo que la regla quita.
 */
const JUNTO_AL_PUNTO = 50;

/** Lo que queda sin pintar entre un par que empieza en `d` y el punto de visada, m; negativo si se pisan. */
function entreElParYElPunto(d: number, visada: number): number {
  return Math.max(d - (visada + LARGO_DEL_PUNTO_DE_VISADA), visada - (d + LARGO_DE_LA_BARRA));
}

/**
 * **Cuántos pares de barras lleva la zona de toma**, por lo que mide la pista
 * (OACI, Anexo 14, vol. I, 5.2.6.3). Se cuentan antes de quitar los que caen
 * encima del punto de visada: en una de 2.400 m o más son seis, y se pintan
 * cinco.
 */
export function paresDeLaZonaDeToma(mide: number): number {
  if (mide < 900) return 1;
  if (mide < 1200) return 2;
  if (mide < 1500) return 3;
  if (mide < 2400) return 4;
  return 6;
}

/**
 * **Dónde empieza cada par de barras de la zona de toma** que se pinta, m del
 * umbral de aterrizaje, de cerca a lejos.
 *
 * El número de pares va por la distancia de aterrizaje y, cuando la zona se
 * pinta en los dos sentidos —aquí, en todas las pistas—, **por la distancia
 * entre umbrales** (5.2.6.3): con un umbral desplazado enfrente, es la que
 * cabe sin que las de una cabecera se metan en las de la otra. El punto de
 * visada, en cambio, va por la distancia de aterrizaje (5.2.5.4), o por el
 * PAPI si lo hay. Por eso son dos números; sin desplazados, el mismo. Los
 * pares siguen cada ciento cincuenta metros desde el umbral con el punto de
 * visada donde quede, y se quitan los que caen a cincuenta o menos de él.
 */
export function marcasDeLaZonaDeToma(
  paraAterrizar: number,
  entreUmbrales: number = paraAterrizar,
  origenDeLaSenda: number | null = null,
): number[] {
  const visada = puntoDeVisada(paraAterrizar, origenDeLaSenda);
  const pares = paresDeLaZonaDeToma(Math.min(paraAterrizar, entreUmbrales));
  const marcas: number[] = [];
  for (let k = 1; k <= pares; k++) {
    const d = k * PASO_DE_LA_ZONA;
    if (entreElParYElPunto(d, visada) > JUNTO_AL_PUNTO) marcas.push(d);
  }
  return marcas;
}

/**
 * **Dónde acaba la zona de toma**, m del umbral de aterrizaje: donde acaba su
 * pintura, que es el final de la última marca que se pinta para esa cabecera
 * —un par de barras, o el punto de visada si el último par se quitó por caer
 * encima de él—. Tocar sobre la última barra todavía es tocar en la zona.
 */
export function finDeLaZonaDeToma(
  paraAterrizar: number,
  entreUmbrales: number = paraAterrizar,
  origenDeLaSenda: number | null = null,
): number {
  const ultima = marcasDeLaZonaDeToma(paraAterrizar, entreUmbrales, origenDeLaSenda).at(-1);
  return Math.max(
    puntoDeVisada(paraAterrizar, origenDeLaSenda) + LARGO_DEL_PUNTO_DE_VISADA,
    ultima === undefined ? 0 : ultima + LARGO_DE_LA_BARRA,
  );
}

/**
 * **La altura de la recogida**, m sobre la pista: los cincuenta pies a los
 * que se cruza el umbral. Por debajo, flotando pasada la zona, ya es una toma
 * larga.
 */
export const ALTURA_DE_LA_RECOGIDA = 15;

/**
 * **Hasta qué velocidad sobre el suelo vale irse después de tocar**, en
 * fracción de la de aproximación. Por encima, el avión vuelve a volar en
 * cuanto se le mete gas; por debajo, ya es una carrera de despegue nueva.
 */
export const VELOCIDAD_PARA_IRSE = 0.8;

/** Y la pista que tiene que quedar por delante para irse, m. */
export const PISTA_PARA_IRSE = 400;

/**
 * **Lo que se deja de más al mirar si se para**: la cuenta es la del freno a
 * fondo, y de verdad no se frena así desde el primer metro.
 */
export const MARGEN_PARA_PARAR = 1.15;

/** Lo que mira la toma larga, cada paso. */
export interface EnLaToma {
  /** Si se viene a aterrizar en esta pista: volando su final. */
  readonly enFinal: boolean;
  readonly enElSuelo: boolean;
  /** Si las ruedas están en la pista. */
  readonly enLaPista: boolean;
  /** Altura sobre la pista, m. */
  readonly sobreLaPista: number;
  /** Lo recorrido pasado el umbral de aterrizaje, m: negativo antes de él. */
  readonly pasado: number;
  /** La pista que queda por delante, m. */
  readonly queda: number;
  /** Lo que mide la pista para aterrizar, del umbral de aterrizaje al final, m. */
  readonly paraAterrizar: number;
  /**
   * Del umbral de aterrizaje al de enfrente, m: con él se cuentan los pares
   * de la zona de toma. Sin él, la distancia de aterrizaje. Ver
   * `marcasDeLaZonaDeToma`.
   */
  readonly entreUmbrales?: number;
  /**
   * Del umbral de aterrizaje al origen de la senda de su PAPI, m, o `null` si
   * la cabecera no tiene: ahí empieza el punto de visada. Ver `puntoDeVisada`.
   */
  readonly origenDeLaSenda?: number | null;
  /** Velocidad sobre el suelo, m/s. */
  readonly porElSuelo: number;
  /** La de aproximación del avión, m/s. */
  readonly aproximacion: number;
  /** Si la reversa está puesta. */
  readonly reversa: boolean;
  /**
   * Lo que hace falta para parar desde esta velocidad con todo, m. Solo se
   * pregunta rodando por la pista. Ver `rodaduraDeFrenada` en `carrera.ts`.
   */
  readonly paraParar: (desde: number) => number;
}

/** Lejos de la pista y por encima de esto, ya es otra aproximación, m. */
const OTRA_APROXIMACION = 100;

export class TomaLarga {
  private tocado = false;
  /** Si tocó pasada la zona de toma. */
  private largo = false;
  private conReversa = false;
  private propuesta = false;
  /** Si todavía se puede ir uno al aire después de tocar. */
  private sePuede = false;

  /**
   * Un paso. Devuelve por qué proponer irse al aire **en el instante en que
   * toca proponerlo**, una vez por toma, o `null`.
   */
  paso(e: EnLaToma): PorQueIrseEnLaToma | null {
    if (!e.enElSuelo) {
      // Arriba otra vez y lejos de la pista: otra aproximación, otra toma.
      if (!e.enFinal && e.sobreLaPista > OTRA_APROXIMACION) this.reiniciar();
      if (
        e.enFinal &&
        !this.tocado &&
        !this.propuesta &&
        e.sobreLaPista < ALTURA_DE_LA_RECOGIDA &&
        e.pasado > finDeLaZonaDeToma(e.paraAterrizar, e.entreUmbrales, e.origenDeLaSenda) &&
        e.queda > PISTA_PARA_IRSE
      ) {
        this.propuesta = true;
        return "largo";
      }
      return null;
    }
    if (!e.enLaPista) {
      this.sePuede = false;
      return null;
    }
    if (!this.tocado) {
      this.tocado = true;
      this.largo = e.pasado > finDeLaZonaDeToma(e.paraAterrizar, e.entreUmbrales, e.origenDeLaSenda);
    }
    if (e.reversa) this.conReversa = true;
    this.sePuede =
      !this.conReversa &&
      e.porElSuelo > VELOCIDAD_PARA_IRSE * e.aproximacion &&
      e.queda > PISTA_PARA_IRSE;
    if (this.propuesta || !this.sePuede) return null;
    if (this.largo) {
      this.propuesta = true;
      return "largo";
    }
    if (e.queda < e.paraParar(e.porElSuelo) * MARGEN_PARA_PARAR) {
      this.propuesta = true;
      return "noPara";
    }
    return null;
  }

  /**
   * **Si irse al aire ahora, después de tocar, es una frustrada**: se tocó
   * largo o se propuso irse, y todavía se puede —sin reversa, con velocidad
   * y con pista—. Es lo que deja al detector de frustradas contar la que sale
   * después de tocar; un rebote sin más sigue sin contar. Ver `Frustrada`.
   */
  get idaTrasTocar(): boolean {
    return this.tocado && this.sePuede && (this.propuesta || this.largo);
  }

  /**
   * Si se propuso irse y todavía se puede: mientras tanto no se pide frenar,
   * que serían dos cosas contrarias a la vez.
   */
  get propuestaAbierta(): boolean {
    return this.propuesta && this.sePuede;
  }

  /**
   * **Si en esta toma ya se propuso irse**, se pueda todavía o no: entonces el
   * veredicto de toma larga no se vuelve a decir, que ya se dijo lo bueno.
   * Ver `checkLanding` en `game.ts`.
   */
  get yaPropuesta(): boolean {
    return this.propuesta;
  }

  /** Otro vuelo u otra aproximación. */
  reiniciar(): void {
    this.tocado = false;
    this.largo = false;
    this.conReversa = false;
    this.propuesta = false;
    this.sePuede = false;
  }
}

/**
 * **Si «frená» se calla por la toma larga**: con la frustrada propuesta y
 * todavía a tiempo, «frená» y «nos vamos al aire» serían dos órdenes
 * contrarias. En el peldaño de cabina no se propone nada —decide quien vuela,
 * como en la puerta de los quinientos— y «frená» no se calla.
 *
 * Lo dicen dos sitios, y el cerrojo lo tenía solo uno: la tarjeta del freno
 * se callaba, pero la fase «aterrizado» se anunciaba con su «frená». El 787
 * del banco en La Palma se pasó la zona, se fue al aire, rozó la pista a 535
 * m con los motores a fondo y oyó «frená» un segundo después de «así no, nos
 * vamos al aire». Por eso la regla vive aquí, una vez, y la miran los dos
 * en `game.ts`: la tarjeta del freno y el anuncio de la fase.
 */
export function frenarSeCalla(
  toma: Pick<TomaLarga, "propuestaAbierta">,
  avisos: Peldano,
): boolean {
  return toma.propuestaAbierta && avisos !== "cabina";
}

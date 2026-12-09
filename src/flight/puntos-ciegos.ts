/**
 * **El hilo que ata los instrumentos** (#83, H221): cada uno tiene algo que
 * no ve, y otra pieza lo tapa.
 *
 * El #83 lo cuenta así: «El radar no ve el aire claro → por eso el cinturón.
 * El anticolisión no ve el suelo → por eso el aviso de terreno. El aviso de
 * terreno no ve el otro avión → por eso el anticolisión. Y ninguno ve una
 * cubierta de pitot puesta → por eso alguien da una vuelta al avión antes de
 * subir. […] un sistema donde cada pieza tapa el agujero de la anterior.»
 *
 * Las cuatro piezas ya estaban en el juego, y dos de los puntos ciegos solo en
 * el código: el TCAS no da maniobras pegado al suelo y se calla mientras avisa
 * el terreno (`flight/tcas.ts`), y el avisador de terreno solo mira cotas
 * (`flight/terreno-delante.ts`). Lo que faltaba era decirlo, y aquí se decide
 * **con qué avión** y **después de qué**; cuándo se cuenta es un porqué más de
 * `porques-de-cabina.ts`.
 *
 * ## Solo con los aparatos que lleva el avión
 *
 * Contar que el TCAS no ve el suelo en una avioneta que no lleva TCAS es
 * enseñar un aparato que no está. Así que se cuenta solo en el avión que lleva
 * los tres: el radar meteorológico, el TCAS y el avisador de terreno que
 * habla. En la flota son los cinco de turbina, JAZ 50, 60, 90, 110 y 120; la
 * vuelta al avión la tienen todos.
 *
 * Lo de lo real es lo de cada ficha: el TCAS, `AircraftConfig.tcas`; el
 * avisador, `avisosHablados` (TAWS de clase A en todo avión de turbina con
 * seis asientos de pasaje o más, 14 CFR 135.154); el radar, los de turbina,
 * `llevaRadarMeteorologico`.
 *
 * ## Y cuando dos piezas ya han trabajado en el mismo vuelo
 *
 * Una lección sobre cómo encajan unas piezas se entiende cuando las piezas ya
 * han hecho algo: si no, son cuatro nombres. Cuenta **lo que pasó en el
 * vuelo, no lo que estaba en pantalla**: en el teléfono la carta no está a la
 * vista —el cuadro son cuatro losas— y contar por la pantalla dejaba sin hilo
 * a quien más juega así. Medido el 09-12 en un teléfono de 915 por 412, el
 * mismo vuelo que en la tablet lo contaba a los 294 s no lo contaba nunca.
 * Ahora la tablet y el teléfono dan lo mismo en el mismo vuelo:
 *
 * - **`trafico`**: el TCAS tiene a otro avión a su alcance, en el aire.
 * - **`terreno`**: el avisador tiene relieve que vigilar a su alcance: alguna
 *   cota a menos de dos mil pies por debajo del avión, que es lo que pinta de
 *   color en su pantalla (`colorDelRelieve`). Sobre el mar o muy alto no hay
 *   nada que vigilar.
 * - **`ecos`**: el radar tiene una célula por delante, a su alcance. Solo las
 *   hay si el parte trae tormenta; con buen tiempo el radar no ve nada.
 * - **`vuelta`**: la funda quitada a mano en la vuelta al avión de este vuelo,
 *   la del pitot o la de las sondas. La que quita la instructora al arrancar
 *   no cuenta: esa no la vio nadie.
 *
 * Con dos basta: el porqué las ata a ellas y a las demás.
 *
 * Sin three.js ni audio, para comprobarlo sin navegador.
 */

import type { AircraftConfig } from "./aircraft";
import { colorDelRelieve } from "./terreno-delante";

/** Las piezas de la cadena que pueden trabajar en un vuelo. */
export type PiezaDelHilo = "trafico" | "terreno" | "ecos" | "vuelta";

/**
 * **Hasta dónde mira cada pieza para contar**, m: cuarenta kilómetros, unas
 * veintidós millas, lo que abarca la carta con su rango de veinte (`RANGOS`
 * en `ui/carta.ts`). El radar y el avisador ven más lejos; con esto cuenta lo
 * que tendrían delante a la escala con que se vuela un salto entre islas.
 */
export const AL_ALCANCE = 40000;

/** Cuántas cotas se catan por lado para saber si el avisador tiene relieve que vigilar. */
const CATAS = 9;

/**
 * **Si el avisador de terreno tiene relieve que vigilar**: alguna cota a su
 * alcance que pintaría de color, a menos de dos mil pies por debajo del avión
 * o por encima. Cata una rejilla de nueve por nueve dentro del círculo, la
 * misma cuenta de color que su pantalla y sin mirarla. El mar —cota cero o
 * sin cota— no cuenta, como no lo pinta.
 */
export function hayRelieveQueVigilar(
  cota: (x: number, z: number) => number | null,
  x: number,
  z: number,
  /** Altitud del avión, m. */
  altitud: number,
  alcance = AL_ALCANCE,
): boolean {
  const paso = (2 * alcance) / (CATAS - 1);
  for (let i = 0; i < CATAS; i++)
    for (let j = 0; j < CATAS; j++) {
      const dx = -alcance + i * paso;
      const dz = -alcance + j * paso;
      if (dx * dx + dz * dz > alcance * alcance) continue;
      const c = cota(x + dx, z + dz);
      if (c === null || c < 1) continue;
      if (colorDelRelieve(c - altitud, false) !== null) return true;
    }
  return false;
}

/** **Cuántas piezas vistas hacen falta** en el vuelo para contar el hilo. */
export const PIEZAS_PARA_EL_HILO = 2;

/**
 * **Si lleva radar meteorológico**: los de turbina, que son los de cabina de
 * pantallas. Con ella se reparten también los ejercicios de la tormenta
 * (`conRadarMeteorologico` en `ejercicios.ts`): una sola regla para los dos.
 */
export function llevaRadarMeteorologico(a: Pick<AircraftConfig, "sound">): boolean {
  return a.sound.engine === "turboprop" || a.sound.engine === "turbofan";
}

/**
 * **Si el avión lleva los tres aparatos del hilo**: el radar, el TCAS y el
 * avisador de terreno. Sin uno de ellos el hilo nombraría lo que no está.
 * El helicóptero toma el sonido de un turbohélice, y por eso el radar solo no
 * basta: no lleva ni TCAS ni avisador.
 */
export function llevaLosTres(a: Pick<AircraftConfig, "sound" | "tcas" | "avisosHablados">): boolean {
  return llevaRadarMeteorologico(a) && a.tcas !== null && a.avisosHablados;
}

/**
 * Lo que pasa en el vuelo en cada paso, sin mirar la pantalla: lo mismo en
 * la tablet que en el teléfono.
 */
export interface LoQuePasa {
  readonly enTierra: boolean;
  /** Si el TCAS tiene a otro avión a su alcance. */
  readonly traficoAlAlcance: boolean;
  /** Si el avisador tiene relieve que vigilar. Ver `hayRelieveQueVigilar`. */
  readonly relieveQueVigilar: boolean;
  /** Si el radar tiene una célula por delante, a su alcance. */
  readonly ecosDelante: boolean;
  /** Si quien juega quitó la funda en la vuelta al avión de este vuelo. */
  readonly fundaQuitada: boolean;
}

/** **Las piezas que han trabajado en un vuelo.** Se olvidan con el vuelo. */
export class PiezasVistas {
  private readonly vistas = new Set<PiezaDelHilo>();

  /** Cuántas van vistas en este vuelo. */
  get cuantas(): number {
    return this.vistas.size;
  }

  /** Si esta ya se vio en este vuelo. */
  vista(p: PiezaDelHilo): boolean {
    return this.vistas.has(p);
  }

  /** Lo que pasa en este paso. */
  paso(v: LoQuePasa): void {
    if (v.fundaQuitada) this.vistas.add("vuelta");
    if (v.enTierra) return;
    if (v.traficoAlAlcance) this.vistas.add("trafico");
    if (v.relieveQueVigilar) this.vistas.add("terreno");
    if (v.ecosDelante) this.vistas.add("ecos");
  }

  /** Vuelo nuevo. */
  olvidar(): void {
    this.vistas.clear();
  }
}

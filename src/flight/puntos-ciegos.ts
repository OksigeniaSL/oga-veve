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
 * ## Y cuando ya se han visto dos piezas en el mismo vuelo
 *
 * Una lección sobre cómo encajan unas piezas se entiende cuando las piezas ya
 * se han visto: si no, son cuatro nombres. Cuentan las que el juego enseña
 * sin pedir nada:
 *
 * - **`trafico`**: un rombo del TCAS en la carta, en el aire y a la vista.
 * - **`relieve`**: el relieve que pinta el avisador de terreno en la carta,
 *   en el aire y a la vista. Es su dibujo de lo que ve.
 * - **`ecos`**: los ecos del radar, en el aire y con la carta a la vista. Solo
 *   salen si el parte trae tormenta; con buen tiempo el radar no pinta nada.
 * - **`vuelta`**: la funda quitada a mano en la vuelta al avión de este vuelo,
 *   la del pitot o la de las sondas. La que quita la instructora al arrancar
 *   no cuenta: esa no se ha visto.
 *
 * Con dos basta: el porqué las ata a ellas y a las demás.
 *
 * Sin three.js ni audio, para comprobarlo sin navegador.
 */

import type { AircraftConfig } from "./aircraft";

/** Las piezas de la cadena que se pueden ver en un vuelo. */
export type PiezaDelHilo = "trafico" | "relieve" | "ecos" | "vuelta";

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

/** Lo que el juego le da a cada paso para saber qué pieza se está viendo. */
export interface LoQueSeVe {
  readonly enTierra: boolean;
  /** Si la carta está a la vista: el cuadro o la pantalla de la cabina. */
  readonly cartaALaVista: boolean;
  /** Si hay un rombo del TCAS en la carta, a la vista. */
  readonly rombo: boolean;
  /** Si la carta pinta relieve del avisador. */
  readonly relieve: boolean;
  /** Si el radar pinta algún eco. */
  readonly ecos: boolean;
  /** Si quien juega quitó la funda en la vuelta al avión de este vuelo. */
  readonly fundaQuitada: boolean;
}

/** **Las piezas vistas en un vuelo.** Se olvidan con el vuelo. */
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

  /** Lo que se ve en este paso. */
  paso(v: LoQueSeVe): void {
    if (v.fundaQuitada) this.vistas.add("vuelta");
    if (v.enTierra) return;
    if (v.rombo) this.vistas.add("trafico");
    if (!v.cartaALaVista) return;
    if (v.relieve) this.vistas.add("relieve");
    if (v.ecos) this.vistas.add("ecos");
  }

  /** Vuelo nuevo. */
  olvidar(): void {
    this.vistas.clear();
  }
}

/**
 * **El primer oficial que dice que no**: el «go around» de quien vigila, a la
 * puerta de los quinientos pies, cuando la aproximación no está estabilizada
 * (#95).
 *
 * En los peldaños de abajo lo propone la instructora —ver `mirarLaPuerta` en
 * `la-aproximacion.ts`—, y en el de cabina no lo decía nadie. Es justo donde
 * en un avión de dos pilotos lo diría el que no vuela: el piloto que vigila
 * tiene la obligación de decirlo, y quien vuela, la de escuchar. Es la lección
 * del United 173 (NTSB AAR-79-07, 1979): el mecánico de a bordo y el primer
 * oficial veían que se acababa el combustible y no consiguieron que el
 * comandante lo entendiera; de ahí salió el CRM.
 *
 * ## Qué dice, y por qué esas palabras
 *
 * **«Go around»**, en inglés y con la toma que ya está grabada para la orden
 * (`cabina.goAroundOrder`, la voz «cabina», la de quien vuela a tu lado).
 * Boeing pone la puerta y el «immediate go-around» (FCTM del 737 NG, p. 5.4)
 * pero no escribe qué dice quien vigila en ella: «any significant deviation
 * […] should be announced». La frase la pone la autoridad: la FAA, en la
 * SAFO 10005 (2010), pide que cualquiera de los dos pilotos pueda decir «go
 * around» y que la respuesta sea irse ya, y la EASA la hace suya (SIB
 * 2010-18). Nació de un E170: en Cleveland, en 2007, quien vigilaba dijo
 * «let's go» y el que volaba siguió; el NTSB escribió que esa frase no era la
 * del procedimiento y sonó a duda (AAR-08/01, p. 54). «Unstable» o «not
 * stabilized» son de cada compañía, y lo que no es de todas no se enseña.
 *
 * ## Una vez, y la segunda solo si no hubo respuesta
 *
 * La FAA escribe dos llamadas: si quien vuela no responde a dos seguidas,
 * quien vigila toma los mandos (AC 120-71B, §6.6.2). Tomar los mandos aquí no
 * entra, así que se queda en las dos llamadas. La primera, a la puerta. La
 * segunda **no la rearma un reloj**: la rearma lo siguiente que pasa en la
 * aproximación, que es llegar a los mínimos bajando todavía, sin haberse ido.
 * Y no hay tercera.
 *
 * **Responder es irse.** La respuesta a un «go around» es la frustrada (SAFO
 * 10005), y si se va, se felicita como cualquier otra, con la idea de los
 * galones: escuchar al segundo es parte de responder del avión. Si se sigue,
 * no pasa nada nuevo: lo que ya pasa con una aproximación mal estabilizada,
 * que pone la física.
 *
 * ## Con quién no se pisa
 *
 * Con la instructora no: en los peldaños de abajo lo propone ella y él no
 * está. Con la máquina tampoco: la puerta cae justo donde el radioaltímetro
 * canta «five hundred», y los mínimos donde canta «minimums». Quien vigila
 * habla **detrás** de la caja, como en una cabina de verdad, así que lo que
 * tiene que decir espera a que la máquina acabe; y si mientras tanto se deja
 * de bajar o se toca tierra, ya no se dice.
 *
 * Sin three.js ni audio, para comprobarlo sin navegador.
 */

import type { AircraftConfig } from "./aircraft";
import { laInstructoraLoExplica, type Peldano } from "./escalera";
import { PUERTA_ESTABILIZADA } from "./minimos";
import type { MotivoDeIrse } from "../hechos";

/** Quién propone irse al aire cuando la aproximación no viene bien. */
export type QuienProponeIrse = "instructora" | "primerOficial" | "nadie";

/** La primera llamada o la segunda. */
export type LlamadaDelPrimerOficial = "primera" | "segunda";

/**
 * **Si este avión lleva primer oficial con procedimiento leído.**
 *
 * Es la familia del procedimiento de su fabricante —ver `cantosDeLaCarrera`
 * en `aircraft.ts`—: el JAZ 90, de la clase del E170, y los dos de Boeing. Los
 * de hélice no tienen familia aquí, y en una avioneta no hay nadie al lado
 * que vigile: está la instructora.
 */
export function llevaPrimerOficial(
  avion: Pick<AircraftConfig, "cantosDeLaCarrera">,
): boolean {
  return avion.cantosDeLaCarrera !== null;
}

/**
 * Si el motivo es de la puerta de los quinientos pies: no estar estabilizada.
 * Lo de los mínimos sin ver la pista lo canta quien vuela (Boeing, FCTM, p.
 * 1.21: «PF: GO AROUND»), y lo del que tapa la salida es de la torre.
 */
export function esDeLaPuerta(motivo: MotivoDeIrse): boolean {
  return motivo !== "sinPista" && motivo !== "salidaTapada";
}

/**
 * **Quién propone irse** en este peldaño, en este avión y por este motivo.
 *
 * Abajo, la instructora, como hasta ahora. Arriba, el primer oficial si lo hay
 * y es lo de la puerta; si no, nadie: la decisión es de quien vuela, y lo que
 * suena es lo del avión.
 */
export function quienProponeIrse(
  peldano: Peldano,
  avion: Pick<AircraftConfig, "cantosDeLaCarrera">,
  motivo: MotivoDeIrse,
): QuienProponeIrse {
  if (laInstructoraLoExplica(peldano)) return "instructora";
  return llevaPrimerOficial(avion) && esDeLaPuerta(motivo) ? "primerOficial" : "nadie";
}

/** Lo que hace falta mirar en cada paso para saber si ya puede hablar. */
export interface MomentoDelPrimerOficial {
  /** Altura sobre la pista, m. Por encima de la puerta con margen es otra aproximación. */
  readonly altoSobreLaPista: number;
  readonly enElSuelo: boolean;
  /** Velocidad vertical, m/s. Si ya no baja, se está yendo: no hace falta. */
  readonly vertical: number;
  /** Si suena una caja del avión: se habla detrás. */
  readonly suenaLaMaquina: boolean;
  /** Si ya se pasó el final de la pista sin tocarla: esa aproximación se acabó. */
  readonly pasadaLaPista: boolean;
}

/**
 * **El que vigila**: cuándo dice «go around», una aproximación cada vez.
 *
 * No habla: dice qué llamada toca en este paso, y el juego la canta.
 */
export class ElPrimerOficial {
  /** Las llamadas dichas en esta aproximación. */
  private dichas = 0;
  /** La que espera a que la máquina acabe. */
  private porDecir: LlamadaDelPrimerOficial | null = null;

  /** Si tiene algo dicho o por decir en esta aproximación: si no, no hay nada que mirar. */
  get atento(): boolean {
    return this.dichas > 0 || this.porDecir !== null;
  }

  /** A la puerta, sin estabilizar: la primera, si no se dijo ya. */
  alaPuerta(quien: QuienProponeIrse): void {
    if (quien !== "primerOficial" || this.dichas > 0 || this.porDecir) return;
    this.porDecir = "primera";
  }

  /**
   * A los mínimos, bajando: la segunda, si la primera se dijo y no hubo
   * respuesta. Que se esté bajando a los mínimos en la misma aproximación ya
   * dice que no se fue: irse lo olvida todo. Ver `seFue`.
   */
  aLosMinimos(cabina: boolean): void {
    if (!cabina || this.dichas !== 1 || this.porDecir) return;
    this.porDecir = "segunda";
  }

  /** Un paso: qué llamada dice ahora, o `null`. */
  paso(m: MomentoDelPrimerOficial): LlamadaDelPrimerOficial | null {
    /*
     * **Lo dicho es de esta aproximación, y se acaba con ella**: subiendo otra
     * vez por encima de la puerta con margen, como la puerta; tocando tierra,
     * que ya no es irse; o pasando el final de la pista sin tocarla. Medido en
     * el banco: el que siguió flotó la pista entera, subió sobre el valle de
     * detrás y la frustrada de un minuto después decía que le había escuchado.
     */
    if (m.altoSobreLaPista > PUERTA_ESTABILIZADA + 100 || m.enElSuelo || m.pasadaLaPista)
      this.olvidar();
    const toca = this.porDecir;
    if (!toca) return null;
    // Ya no baja: se está yendo, y lo que iba a decir ya no hace falta.
    if (m.vertical >= 0) {
      this.porDecir = null;
      return null;
    }
    if (m.suenaLaMaquina) return null;
    this.porDecir = null;
    this.dichas++;
    return toca;
  }

  /**
   * **Se fue al aire**: devuelve si fue después de que él lo dijera. Lo de
   * esta aproximación se olvida, que la siguiente empieza de cero.
   */
  seFue(): boolean {
    const escuchado = this.dichas > 0;
    this.olvidar();
    return escuchado;
  }

  /** Tocar tierra o empezar otro vuelo: lo dicho era de la aproximación de antes. */
  olvidar(): void {
    this.dichas = 0;
    this.porDecir = null;
  }
}

/**
 * **Qué tarjeta vuelve cuando la pantalla se queda en blanco en tierra.**
 *
 * Las órdenes que esperan a que alguien haga algo se ponen con `Infinity`,
 * pero eso solo las protege de su propio reloj: un aviso de paso las tapa,
 * dura sus segundos y al apagarse deja la pantalla en blanco. Por eso el
 * juego, si la ve apagada, vuelve a poner lo que toca **ahora**, sin saber
 * quién se la llevó. Ver `SE_QUEDAN` en `vuelo.ts`.
 *
 * Con el tractor enganchado y los motores en marcha, la fase —«arrancando»—
 * se calla y la tarjeta es la del tractor: el tractor mientras empuja y el
 * pasador cuando la persona de tierra lo enseña, dos minutos y medio en el
 * 787 de La Palma. El tractor solo pone su tarjeta cuando cambia lo que hace,
 * así que si un aviso de paso se la lleva, nadie más la devuelve.
 *
 * No era el silencio de la ronda de la tanda 34, que se atribuyó a esto: la
 * traza del banco lo dejó después, ya suelto el avión, con la tarjeta de
 * «arrancando» caducada y el avión quieto detrás de otro de su fila. Eso se
 * arregló en `SE_QUEDAN`. Esto tapa el otro agujero, que no se ha visto.
 */
import { SE_QUEDAN, type Fase } from "./vuelo";

/** Lo que se cuenta del remolque de quien juega. Ver `atenderAlRemolque` en `game.ts`. */
export type LoDelRemolque =
  | ""
  | "sin-baliza"
  | "enganchado"
  /** El tractor de la llegada a la GA 2 viene rodando a engancharse, con la baliza encendida (H163). */
  | "viene"
  | "pedido"
  | "sin-motores"
  | "con-motores"
  | "saludo"
  /** El power-back, con los motores en marcha, por pedir; y pedido, hasta que el avión para (H165). */
  | "marcha-atras"
  | "marcha-atras-pedida"
  | "libre";

/**
 * El dibujo que pone el tractor y se queda esperando mientras lleva la
 * salida, o `null` si lo que toca lo cuenta la tarjeta de la fase.
 */
export function laDelTractor(lo: LoDelRemolque): "remolque" | "pasador" | "marcha-atras" | null {
  if (lo === "marcha-atras" || lo === "marcha-atras-pedida") return "marcha-atras";
  return lo === "con-motores" ? "remolque" : lo === "saludo" ? "pasador" : null;
}

/**
 * Qué se devuelve con la pantalla en blanco: la tarjeta de la fase, la del
 * tractor si es él quien lleva la salida, o nada si la fase es de paso.
 */
export function queSeRepone(
  fase: Fase,
  elRemolqueLlevaLaSalida: boolean,
  loDelRemolque: LoDelRemolque,
): "la-fase" | "remolque" | "pasador" | "marcha-atras" | null {
  if (elRemolqueLlevaLaSalida) return laDelTractor(loDelRemolque);
  return SE_QUEDAN.has(fase) ? "la-fase" : null;
}

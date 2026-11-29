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
 * pasador cuando la persona de tierra lo enseña. «Arrancando» no está en
 * `SE_QUEDAN` porque sin tractor dura lo que tarda el motor en coger
 * vueltas; con él dura el empuje entero, dos minutos y medio en el 787 de La
 * Palma. Y ahí nadie la devolvía, porque el tractor solo pone su tarjeta
 * cuando cambia lo que hace: en la ronda de la tanda 34, veinticinco segundos
 * sin tarjeta hasta que se soltó el avión.
 */
import { SE_QUEDAN, type Fase } from "./vuelo";

/** Lo que se cuenta del remolque de quien juega. Ver `atenderAlRemolque` en `game.ts`. */
export type LoDelRemolque =
  | ""
  | "sin-baliza"
  | "enganchado"
  | "pedido"
  | "sin-motores"
  | "con-motores"
  | "saludo"
  | "libre";

/**
 * El dibujo que pone el tractor y se queda esperando mientras lleva la
 * salida, o `null` si lo que toca lo cuenta la tarjeta de la fase.
 */
export function laDelTractor(lo: LoDelRemolque): "remolque" | "pasador" | null {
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
): "la-fase" | "remolque" | "pasador" | null {
  if (elRemolqueLlevaLaSalida) return laDelTractor(loDelRemolque);
  return SE_QUEDAN.has(fase) ? "la-fase" : null;
}

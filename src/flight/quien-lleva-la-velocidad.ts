/**
 * **Quién lleva la velocidad**, según el FMA, y el cambio de modo que hay que
 * saber leer: el que se la quita al motor y se la da al morro (H207, issue
 * #95, «perderse en los modos»).
 *
 * ## Por qué este cambio y no otro
 *
 * El modo que más confunde en un reactor es el que cambia de mano la
 * velocidad. Con los gases en `SPD` la sostiene el motor: la palanca va y
 * viene sola hasta la marca rosa, y eso es lo que la instructora enseña al
 * poner el automático. En `FLCH SPD` no: los gases se quedan fijos —`THR`, el
 * empuje de subida, o `IDLE`, el ralentí— y la velocidad la lleva el morro.
 * Y el modo va hacia la altura de la ventanilla, esté arriba o abajo: si está
 * arriba, sube, aunque se viniera bajando.
 *
 * Es el Asiana 214 (NTSB, AAR-14/01, p. xi y xii): el piloto eligió FLCH SPD
 * para bajar más deprisa, el avión empezó a subir porque estaba por debajo
 * de la altura seleccionada, y el piloto «had an inaccurate understanding of
 * how the Boeing 777 A/P and A/T systems interact to control airspeed in
 * FLCH SPD mode». La AC 120-71B (6.9.2, p. 6-7) lo dice en general: el FMA es
 * la fuente de «who is doing what», y tras cada cambio se mira.
 *
 * ## Lo que hace este módulo
 *
 * Nada que se vea ni que suene: dice quién lleva la velocidad con unos modos,
 * y si entre dos lecturas del FMA la velocidad acaba de pasar al morro, y
 * hacia dónde. Lo pinta el cuadro y lo cuenta la instructora: ver
 * `Game.leerElCambioDeModo`. Solo en los aviones con gases automáticos: en los
 * demás la velocidad es siempre de quien lleva la palanca y no hay cambio de
 * mano que leer.
 */

import type { ModoDeGases } from "./gases-automaticos";
import type { ModoVertical } from "./piloto-automatico";

/** Lo que escribe el FMA de las dos manos que llevan la energía. */
export interface LosModos {
  readonly vertical: ModoVertical;
  /** Los gases, o `null` si son de quien vuela. */
  readonly gases: ModoDeGases | null;
}

/** Quién sostiene la velocidad: el motor, el morro o quien lleva la palanca. */
export type QuienLlevaLaVelocidad = "motor" | "morro" | "piloto";

/**
 * **Quién lleva la velocidad con estos modos.** Con `SPD`, el motor; con
 * `THR` o `IDLE` el empuje está fijo y la lleva el morro (el «speed on
 * elevator» del AAR-14/01, p. 27); sin gases, quien lleva la palanca.
 */
export function quienLlevaLaVelocidad(m: LosModos): QuienLlevaLaVelocidad {
  if (m.gases === "SPD") return "motor";
  if (m.gases === "THR" || m.gases === "IDLE") return "morro";
  return "piloto";
}

/** Hacia dónde va el cambio de nivel con el empuje fijo. */
export type CambioDeMano = "sube" | "baja";

/**
 * **Si la velocidad acaba de pasar al morro**, y hacia dónde: `sube` con el
 * empuje de subida, `baja` con el ralentí. `null` si no.
 *
 * Cuenta también darse la vuelta sin soltarla —subiendo con `THR`, la
 * ventanilla girada por debajo, y los gases al ralentí—, que es justo el
 * cambio que no se espera. Y no cuenta lo que no es un cambio: el automático
 * recién puesto (`antes` en `null`), que ya cuenta quien lo pone, ni el mismo
 * modo leído otra vez.
 */
export function cambioDeMano(antes: LosModos | null, ahora: LosModos | null): CambioDeMano | null {
  if (!antes || !ahora) return null;
  if (quienLlevaLaVelocidad(ahora) !== "morro") return null;
  if (antes.gases === ahora.gases) return null;
  return ahora.gases === "THR" ? "sube" : "baja";
}

/**
 * **Lo que dice la instructora del cambio**: con el FMA a la vista, la que
 * lo lee —«arriba dice FLCH»—; sin él, la que señala la palanca, que se ve
 * siempre. Ver `vuelo.modo.*` en `i18n/es-PY.ts`.
 */
export function claveDelCambioDeMano(
  cambio: CambioDeMano,
  seLeeElFma: boolean,
): "vuelo.modo.flchSube" | "vuelo.modo.flchSube.sinVer" | "vuelo.modo.flchBaja" | "vuelo.modo.flchBaja.sinVer" {
  if (cambio === "sube") return seLeeElFma ? "vuelo.modo.flchSube" : "vuelo.modo.flchSube.sinVer";
  return seLeeElFma ? "vuelo.modo.flchBaja" : "vuelo.modo.flchBaja.sinVer";
}

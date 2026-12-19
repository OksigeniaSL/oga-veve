/**
 * **El UH-1H en el juego, solo en desarrollo**: lo que hace falta para verlo
 * con `?avion=uh-1h` en el servidor de desarrollo, en el helipuerto del
 * Super Puma, con su modelo en 3D y su rotor girando (enmienda H288 del ADR
 * 0026, #199).
 *
 * **No es su sitio en el juego.** No está en `AERONAVES`, no se ofrece en el
 * hangar y en la versión publicada la dirección no lo lanza (ver «Lo que queda»
 * en la enmienda H292). Lo de aquí es el Super Puma del juego con lo que el UH-1H tiene de
 * distinto por fuera —la ficha del rotor, el peso, el tamaño y los patines—, para
 * mirar el modelo con la luz y la tarjeta del juego. **Suena a UH-1H**, porque
 * el sonido del rotor sale de la ficha que vuela (`audio/rotor.ts`, enmienda
 * H289): sus dos palas, su rotor de cola y su T53. **Y lleva su cuadro de
 * relojes**, el de esferas con su doble tacómetro, su par en psi, su EGT y su N1,
 * porque la ficha trae sus marcas (enmienda H290; ver `ui/relojes-del-rotor.ts`).
 * **Y su cabina por dentro**, con esos relojes encendidos en el panel, sus
 * asientos y sus mandos (enmienda H294; ver `modelos/jaz-uh-1h.py`). Lo demás
 * —los avisos y las velocidades— sigue siendo el del Super Puma hasta que tenga
 * lo suyo.
 */

import type { AircraftConfig } from "./aircraft";
import { SUPER_PUMA_EN_EL_JUEGO } from "./helicoptero-en-el-juego";
import { UH_1H } from "./uh-1h";

/** Lo que gasta cada vatio contado como empuje: el de `helicoptero-en-el-juego.ts`. */
const NEWTON_POR_VATIO = 0.36 / 1000 / 0.05;

const [delanteIzquierdo, , detrasIzquierdo] = UH_1H.ruedas;

export const UH_1H_EN_DESARROLLO: AircraftConfig = {
  ...SUPER_PUMA_EN_EL_JUEGO,
  // El de la ficha, `uh-1h`, que es el nombre del `.glb`.
  id: UH_1H.id,
  name: "UH-1H",
  mass: UH_1H.masaMaxima,
  // Supuesto, sin fuente a mano: unos 640 kg de combustible. Solo sirve para
  // que no vuele vacío mientras no tenga su hoja de carga.
  masaSinCombustible: UH_1H.masaMaxima - 640,
  // El «ala» es el rotor, para la cámara de fuera, la sombra y las luces.
  wingSpan: 2 * UH_1H.rotor.radio,
  maxThrust: UH_1H.motores.cuantos * UH_1H.motores.potencia * NEWTON_POR_VATIO,
  /*
   * La raya roja de su anemómetro, 124 kt, del apartado 5.1.4 de la copia del
   * manual de vuelo de DCS, que dice sacar sus marcas del TM 55-1520-210-10:
   * «The indicator is red lined at 124 knots». Sin ella se quedaba la del
   * Super Puma, 167 kt, y el cuadro de relojes pintaba la raya donde este no
   * llega. Sin tren que sacar: la misma para los patines.
   */
  vmoKt: 124,
  vleKt: 124,
  motores: UH_1H.motores.cuantos,
  motoresA: [0],
  // Patines: del morro a la parte de atrás del patín, de la ficha.
  batalla: delanteIzquierdo!.x - detrasIzquierdo!.x,
  gearHeight: delanteIzquierdo!.z,
  mainWheelsAft: -detrasIzquierdo!.x,
  trenRetractil: false,
  meteElTrenA: null,
  tardaElTren: null,
  appearance: { ...SUPER_PUMA_EN_EL_JUEGO.appearance, blades: UH_1H.rotor.palas },
  helicoptero: UH_1H,
};

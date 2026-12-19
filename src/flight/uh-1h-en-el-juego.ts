/**
 * **El JAZ 45 Chahã**, el helicóptero de relojes de la flota, como aeronave del
 * juego. Su clase es la del UH-1H: la ficha de verdad es la del rotor, `UH_1H`
 * (`uh-1h.ts`), y lo de aquí es lo que el juego pregunta a cualquier aeronave,
 * contestado como lo haría él. Lo que no es suyo ni de un helicóptero cualquiera
 * sale del JAZ 70 Kirikiri'i, que es de donde parte (`helicoptero-en-el-juego.ts`).
 *
 * Nació en desarrollo, con `?avion=uh-1h`, y entró por partes (#199, enmiendas
 * del ADR 0026): el modelo en 3D (H288), el sonido de dos palas y su T53
 * (H289), el cuadro de relojes (H290), la cabina por dentro con esos relojes
 * encendidos (H294), lo que dice y dibuja de sí mismo (H295) y sus velocidades
 * y ayudas (H296). **Ya está en el hangar** (H299), en el mismo sitio y con las
 * mismas reglas que el Kirikiri'i: solo en Tenerife Norte, donde está el
 * helipuerto. Ver `seVuelaEn` en `aeronaves.ts`.
 */

import type { AircraftConfig } from "./aircraft";
import { nombreEnteroDe } from "./flota";
import { SUPER_PUMA_EN_EL_JUEGO } from "./helicoptero-en-el-juego";
import { UH_1H } from "./uh-1h";

/** Lo que gasta cada vatio contado como empuje: el de `helicoptero-en-el-juego.ts`. */
const NEWTON_POR_VATIO = 0.36 / 1000 / 0.05;
/** El nudo, m/s: el de `helicoptero-en-el-juego.ts`. */
const NUDO = 0.514444;

const [delanteIzquierdo, , detrasIzquierdo] = UH_1H.ruedas;

export const UH_1H_EN_EL_JUEGO: AircraftConfig = {
  ...SUPER_PUMA_EN_EL_JUEGO,
  // El de la ficha, `uh-1h`, que es el nombre del `.glb`.
  id: UH_1H.id,
  // El de la flota, «JAZ 45 Chahã»: el UH-1H es su clase. Ver `flota.ts`.
  name: nombreEnteroDe(UH_1H.id),
  /*
   * **Utilitario, no de rescate**: «a single turbine general purpose utility
   * helicopter» (CR-3144, p. 213), para tropa, camillas o carga (Jane's All the
   * World's Aircraft 1987-88, p. 365). Sin esto decía «Helicóptero grande de
   * rescate», que es el Super Puma.
   */
  descriptionKey: "aircraft.uh1h.description",
  /*
   * **El crucero, el de su ficha**: 127 millas por hora, 110 kt (Jane's, ver
   * `velocidades` en `uh-1h.ts`). Sin él se quedaba el del Super Puma, 136 kt,
   * por encima de su raya roja de 124.
   */
  cruiseSpeed: UH_1H.velocidades.crucero,
  mass: UH_1H.masaMaxima,
  // Supuesto, sin fuente a mano: unos 640 kg de combustible. Solo sirve para
  // que no vuele vacío mientras no tenga su hoja de carga.
  masaSinCombustible: UH_1H.masaMaxima - 640,
  // El «ala» es el rotor, para la cámara de fuera, la sombra y las luces.
  wingSpan: 2 * UH_1H.rotor.radio,
  maxThrust: UH_1H.motores.cuantos * UH_1H.motores.potencia * NEWTON_POR_VATIO,
  /*
   * La raya roja de su anemómetro, 124 kt, la VNE de su ficha (DCS, 5.1.4).
   * Sin ella se quedaba la del Super Puma, 167 kt, y el cuadro de relojes
   * pintaba la raya donde este no llega. Sin tren que sacar: la misma para los
   * patines.
   */
  vmoKt: UH_1H.velocidades.vne / NUDO,
  vleKt: UH_1H.velocidades.vne / NUDO,
  // Las de llegar a un helipuerto y del circuito, de su ficha (DCS, 9.5).
  approachSpeed: UH_1H.velocidades.aproximacion,
  velocidadDeCircuito: UH_1H.velocidades.circuito,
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

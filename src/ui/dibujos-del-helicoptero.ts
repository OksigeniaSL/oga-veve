/**
 * **Los dibujos del helicóptero**: los mismos significados que los del avión,
 * con el aparato que se vuela.
 *
 * Enrique, con el Super Puma en pantalla: «¿qué sentido tiene dibujar un avión
 * en los cuadros de mandos o la línea de entrada de aterrizaje si es un
 * helicóptero?». Ninguno. El dibujo de un mando es el dibujo de lo que se
 * mueve, y lo que se mueve aquí es un helicóptero. Cada dibujo de avión que
 * sale volándolo tiene aquí su pareja, con la misma idea y el mismo encaje
 * —el freno es la barra delante del aparato, el aire es el aparato visto
 * desde arriba—, para que lo aprendido con uno sirva con el otro.
 *
 * Tres vistas, las de un libro: **de perfil** para la palanca del colectivo,
 * que hace subir y bajar; **desde arriba** para lo que se mira en planta —el
 * freno, la palanca de la pantalla, el «ya estás volando»—; y **de espaldas**
 * para los pictogramas, que miran como la cámara de persecución. Los tres
 * cuartos no: a este tamaño y sin sombreado no se lee nada.
 *
 * Y el hueco de la ventanilla y del buje, en negro translúcido y no en un
 * color: así funciona igual sobre la tecla naranja, sobre el botón oscuro y
 * sobre el botón rojo del freno.
 *
 * **Cada uno con su forma, la de su ficha**: cuántas palas lleva el rotor y si
 * se posa en ruedas o en patines. Se dibujaron con el Super Puma, de cuatro
 * palas y con ruedas, y el UH-1H, de dos y con patines, salía igual en el
 * hangar, el tutor, los pictogramas y la placa (enmienda H295 del ADR 0026).
 * Por eso ninguno lleva la forma escrita: se la pide a quien lo pinta, que la
 * saca de la ficha con `formaDe`.
 */

import type { AircraftConfig } from "../flight/aircraft";
import type { FichaDeHelicoptero } from "../flight/helicoptero";

/** Lo que hace distinto el dibujo de un helicóptero y el de otro. */
export interface FormaDeHelicoptero {
  /** Las palas del rotor principal. */
  readonly palas: number;
  /** Si se posa en patines; si no, en ruedas. */
  readonly patines: boolean;
  /**
   * Hacia dónde gira el rotor visto desde arriba, el de la ficha: dice hacia
   * dónde se va el morro al subir el colectivo —al revés— y qué pie lo para.
   */
  readonly sentido: 1 | -1;
}

/** La forma de este helicóptero, de su ficha. */
export function formaDe(f: Pick<FichaDeHelicoptero, "rotor" | "ruedas">): FormaDeHelicoptero {
  return { palas: f.rotor.palas, patines: f.ruedas.some((r) => r.patin === true), sentido: f.rotor.sentido };
}

/** La de este aparato, o `null` si no es un helicóptero. */
export function formaDelAparato(a: Pick<AircraftConfig, "helicoptero">): FormaDeHelicoptero | null {
  return a.helicoptero ? formaDe(a.helicoptero) : null;
}


/** El hueco: un oscurecido del mismo color, que vale sobre cualquier fondo. */
const HUECO = 'fill="rgba(0,0,0,.45)"';

/**
 * **De perfil, con el morro a la derecha**, como los aviones de perfil del
 * juego. En una caja de 17 × 14: el rotor arriba, el mástil, la cabina con su
 * ventanilla, el botalón y la deriva, y debajo lo que lleva: dos ruedas, o el
 * patín con sus dos patas y la punta levantada hacia delante.
 */
const PERFIL = `
  <rect x="0.6" y="0.8" width="16.2" height="1.5" rx="0.75" />
  <rect x="9" y="1.6" width="1.3" height="3" />
  <path d="M6.4 4.4 H12.2 C14.8 4.4 16.6 6.4 16.6 8.4 C16.6 10 15.4 11 13.6 11 H7.6 C6.6 11 6 10.2 6 9.2 Z" />
  <path d="M6.8 5.2 L1.6 5.6 L1.6 7.2 L7 8.6 Z" />
  <path d="M0.4 2.8 H2.2 L2.6 7.4 H0.8 Z" />
  <path d="M12.6 5.6 h1.2 c1.1 0 1.9 .8 2.1 2 h-3.3 Z" ${HUECO} />`;
const RUEDAS_DE_PERFIL = `
  <circle cx="8.6" cy="12.6" r="1.2" />
  <circle cx="14.4" cy="12.6" r="1.2" />`;
const PATIN_DE_PERFIL = `
  <rect x="8" y="10.6" width="0.9" height="2.2" />
  <rect x="13.4" y="10.6" width="0.9" height="2.2" />
  <path d="M5.6 12.6 H15.6 Q16.5 12.6 16.8 11.6 L17.5 11.8 Q17.1 13.7 15.6 13.7 H5.6 Z" />`;
const PERFIL_CENTRO_X = 8.6;
const PERFIL_CENTRO_Y = 7.3;
const PERFIL_MEDIO_ANCHO = 8.2;

/** El helicóptero de perfil, centrado en (cx, cy) y con ese medio ancho. */
export function helicopteroDePerfil(
  cx: number,
  cy: number,
  medioAncho: number,
  forma: FormaDeHelicoptero,
): string {
  const s = medioAncho / PERFIL_MEDIO_ANCHO;
  const x = cx - PERFIL_CENTRO_X * s;
  const y = cy - PERFIL_CENTRO_Y * s;
  return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${s.toFixed(3)})">${PERFIL}${
    forma.patines ? PATIN_DE_PERFIL : RUEDAS_DE_PERFIL
  }</g>`;
}

/**
 * **Las palas desde arriba**, paradas y repartidas: cuatro en aspa, dos en una
 * sola raya cruzada. Si son pares, de punta a punta por el buje; si no, cada
 * una desde el buje.
 */
function palasDesdeArriba(palas: number): string {
  const pala = (angulo: number, entera: boolean) =>
    entera
      ? `<rect x="11.2" y="-0.55" width="1.6" height="21.5" rx="0.8" transform="rotate(${angulo} 12 10.2)" />`
      : `<rect x="11.2" y="-0.55" width="1.6" height="11.55" rx="0.8" transform="rotate(${angulo} 12 10.2)" />`;
  const pares = palas % 2 === 0;
  const cuantas = pares ? palas / 2 : palas;
  return Array.from({ length: cuantas }, (_, k) => pala(45 - (k * 360) / palas, pares)).join("\n  ");
}

/**
 * **Desde arriba, con el morro hacia arriba**, en una caja de 24 × 24: las
 * palas, la cabina, el botalón y el estabilizador de cola. Las palas paradas y
 * no el disco: un aro con una cabina dentro se lee como una diana, y el aspa
 * es lo que un niño dibuja cuando dibuja un helicóptero. Todo relleno y nada en
 * trazo: los botones pintan el relleno de su color, y unas palas en trazo
 * salían negras sobre el botón rojo del freno.
 */
function planta(forma: FormaDeHelicoptero): string {
  return `
  ${palasDesdeArriba(forma.palas)}
  <ellipse cx="12" cy="10.6" rx="3.1" ry="5.2" />
  <path d="M11.3 14.6 h1.4 L12.5 21.2 h-1 Z" />
  <path d="M9.4 20.6 h5.2 v1.5 h-5.2 Z" />
  <circle cx="12" cy="10.2" r="1.3" ${HUECO} />`;
}

/** El helicóptero desde arriba, para un lienzo de 24 × 24. */
export const helicopteroDesdeArriba = planta;

const icono = (cuerpo: string): string =>
  `<svg viewBox="0 0 24 24" aria-hidden="true">${cuerpo}</svg>`;

/** **Ya estás volando**: el helicóptero desde arriba, como el ala del avión. */
export const helicopteroVolando = (forma: FormaDeHelicoptero): string => icono(planta(forma));

/**
 * **El freno**: la barra gorda y el helicóptero que va hacia ella, el mismo
 * encaje que el avión y la barra de `FRENO` en `ui/senal.ts`. El Super Puma
 * lleva frenos en las ruedas, y en tierra se usan igual.
 */
export const frenoDelHelicoptero = (forma: FormaDeHelicoptero): string => `
  <rect x="2.4" y="1.4" width="19.2" height="3" rx="1.5" />
  <g transform="translate(2.4 5.8) scale(0.8)">${planta(forma)}</g>`;

/**
 * **El botón de la tarjeta**: el helicóptero desde arriba entre las dos
 * flechas de girarlo, como el avión del botón de los aviones.
 */
export const helicopteroDeLaTarjeta = (forma: FormaDeHelicoptero): string => `
  <g transform="translate(6.6 5.6) scale(0.45)">${planta(forma)}</g>
  <path d="M4.2 9.4 A8.6 8.6 0 0 1 19.6 8 M19.8 14.6 A8.6 8.6 0 0 1 4.4 16"
        fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />`;

/**
 * **De espaldas**, para los pictogramas: el rotor, el mástil, el fuselaje y
 * debajo, las dos ruedas o los dos patines con sus patas abiertas. Va en trazo,
 * como el avioncito de espaldas, y del mismo ancho —dieciséis—, así que cae en
 * el mismo sitio de cada tarjeta.
 */
export const helicopteroDeEspaldas = (forma: FormaDeHelicoptero): string =>
  forma.patines
    ? `
  <path d="M0.8 3.6 h14.4 M8 3.6 v2.4 M6.4 10.6 L4.6 13 M9.6 10.6 L11.4 13 M3.4 13.3 h2.4 M10.2 13.3 h2.4" />
  <path d="M8 8.2 v2.2" style="stroke-width: 4.8" />`
    : `
  <path d="M0.8 3.6 h14.4 M8 3.6 v2.4 M5.4 13 v0.3 M10.6 13 v0.3" />
  <path d="M8 8.2 v2.2" style="stroke-width: 4.8" />`;

/**
 * **El rotor visto desde arriba**, para el pictograma que gira: sus palas
 * largas y estrechas, que es lo que lo distingue de una hélice, más ancha y
 * corta. Gira con las vueltas del rotor y no con el colectivo: en un
 * helicóptero el rotor va siempre a las mismas. Cuántas, las de la ficha.
 */
export function palasDeRotor(cx: number, cy: number, r: number, palas: number): string {
  const a = r * 0.13;
  const pares = palas % 2 === 0;
  const cuantas = pares ? palas / 2 : palas;
  return Array.from({ length: cuantas }, (_, k) => {
    const angulo = (k * 360) / palas;
    const alto = pares ? 2 * r : r;
    return `
    <rect x="${(cx - a / 2).toFixed(2)}" y="${cy - r}" width="${a.toFixed(2)}" height="${alto}" rx="${(a / 2).toFixed(2)}"${
      angulo ? ` transform="rotate(${angulo} ${cx} ${cy})"` : ""
    } />`;
  }).join("");
}

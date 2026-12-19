/**
 * **El dibujo de la carga frágil**: lo que se lleva, tal como está.
 *
 * Es el canal que no necesita leer: una radio entera con su antena derecha;
 * golpeada, ladeada y con la antena doblada; rota, con la caja partida y el
 * altavoz tachado. Y cuando la toma fue suave, suena: le salen las ondas. Se
 * distinguen de un vistazo y desde lejos, que es lo que pide una tablet
 * apoyada en las rodillas de alguien de cuatro años.
 *
 * SVG en línea y no una imagen: son cuatro trazos, y así toma el color del
 * HUD y no pide un fichero más.
 */

import type { EstadoDeLaCarga, QueSeLleva } from "../missions/carga";

const RADIO_ENTERA = `
  <line x1="27" y1="13" x2="35" y2="3" class="carga__antena"/>
  <rect x="6" y="13" width="30" height="20" rx="3" class="carga__caja"/>
  <circle cx="15" cy="23" r="5" class="carga__altavoz"/>
  <rect x="24" y="18" width="8" height="3" rx="1" class="carga__dial"/>
  <circle cx="26" cy="27" r="1.6" class="carga__boton"/>
  <circle cx="31" cy="27" r="1.6" class="carga__boton"/>`;

const RADIO_GOLPEADA = `
  <g transform="rotate(-10 21 23)">
    <polyline points="27,13 30,7 36,6" class="carga__antena"/>
    <rect x="6" y="13" width="30" height="20" rx="3" class="carga__caja"/>
    <circle cx="15" cy="23" r="5" class="carga__altavoz"/>
    <rect x="24" y="18" width="8" height="3" rx="1" class="carga__dial"/>
    <path d="M30 33 L28 29 L31 27" class="carga__grieta"/>
  </g>`;

const RADIO_ROTA = `
  <g transform="rotate(-18 21 25)">
    <polyline points="27,13 29,9" class="carga__antena"/>
    <line x1="31" y1="8" x2="36" y2="6" class="carga__antena"/>
    <path d="M6 16 Q6 13 9 13 L20 13 L17 20 L22 26 L19 33 L9 33 Q6 33 6 30 Z" class="carga__caja"/>
    <path d="M22 14 L33 13 Q36 13 36 16 L36 30 Q36 33 33 34 L23 34 L26 26 L21 20 Z" class="carga__caja"/>
    <line x1="11" y1="20" x2="17" y2="26" class="carga__tacha"/>
    <line x1="17" y1="20" x2="11" y2="26" class="carga__tacha"/>
  </g>`;

/** Las ondas de la radio que suena: la toma fue suave. */
const ONDAS = `
  <path d="M40 17 Q43 23 40 29" class="carga__onda"/>
  <path d="M44 14 Q48 23 44 32" class="carga__onda"/>`;

/*
 * **La nevera del traslado urgente**: una caja de las de llevar frío, con su
 * tapa, su asa y la gota de la sangre donada en el frente —la del cartel de
 * donar sangre, no la cruz, que es un emblema protegido y no un dibujo—.
 * Golpeada, ladeada y con la tapa abollada; rota, rajada de arriba abajo, como
 * la caja de la radio. Lo de dentro no se dibuja nunca: lo que se golpea es la
 * nevera.
 */
const GOTA = `<path d="M21 20 Q17.5 25 17.5 27 A3.5 3.5 0 0 0 24.5 27 Q24.5 25 21 20 Z" class="carga__gota"/>`;

const NEVERA_ENTERA = `
  <path d="M16 11 V8 H26 V11" class="carga__antena"/>
  <rect x="4" y="11" width="34" height="6" rx="2" class="carga__caja"/>
  <rect x="6" y="17" width="30" height="16" rx="2.5" class="carga__caja"/>
  ${GOTA}`;

const NEVERA_GOLPEADA = `
  <g transform="rotate(-10 21 23)">
    <path d="M16 11 V8 H26 V11" class="carga__antena"/>
    <path d="M6 11 H17 L20 14 L23 11 H36 Q38 11 38 13 V15 Q38 17 36 17 H6 Q4 17 4 15 V13 Q4 11 6 11 Z" class="carga__caja"/>
    <rect x="6" y="17" width="30" height="16" rx="2.5" class="carga__caja"/>
    ${GOTA}
    <path d="M33 33 L31 29 L34 27" class="carga__grieta"/>
  </g>`;

const NEVERA_ROTA = `
  <g transform="rotate(-14 21 25)">
    <path d="M14 9 V6 H24 V9" class="carga__antena"/>
    <rect x="3" y="9" width="34" height="6" rx="2" transform="rotate(-8 20 12)" class="carga__caja"/>
    <path d="M6 20 Q6 17 9 17 L20 17 L17 23 L22 28 L19 33 L9 33 Q6 33 6 30 Z" class="carga__caja"/>
    <path d="M22 17 L33 17 Q36 17 36 20 L36 30 Q36 33 33 33 L23 33 L26 28 L21 23 Z" class="carga__caja"/>
  </g>`;

/** El brillo de la nevera que llega como nueva: la toma fue suave. */
const BRILLO = `
  <path d="M3 4 V8 M1 6 H5" class="carga__onda"/>
  <path d="M40 4 V8 M38 6 H42" class="carga__onda"/>`;

/**
 * **Un copo de nieve**, el frío que le queda a la nevera. El que ya se fue
 * queda como un punto apagado en su sitio: se ven los tres huecos, y cuántos
 * siguen llenos se cuenta sin saber contar.
 */
function copo(y: number, lleno: boolean): string {
  if (!lleno) return `<circle cx="48" cy="${y}" r="1.4" class="carga__copo-ido"/>`;
  return `<path d="M48 ${y - 4} V${y + 4} M44.5 ${y - 2} L51.5 ${y + 2} M44.5 ${y + 2} L51.5 ${y - 2}" class="carga__copo"/>`;
}

/**
 * El dibujo de lo que se lleva. `copos`, solo con la nevera: cuántos de los
 * tres le quedan, que es el reloj del traslado. Ver `missions/nevera.ts`.
 */
export function dibujoDeLaCarga(
  que: QueSeLleva,
  estado: EstadoDeLaCarga,
  celebra: boolean,
  copos?: number,
): string {
  if (que === "nevera") {
    const cuerpo = estado === "rota" ? NEVERA_ROTA : estado === "golpeada" ? NEVERA_GOLPEADA : NEVERA_ENTERA;
    const n = copos ?? 3;
    const frio = [7, 19, 31].map((y, i) => copo(y, i >= 3 - n)).join("");
    return `<svg viewBox="0 0 54 38" width="54" height="38" aria-hidden="true">${cuerpo}${celebra ? BRILLO : ""}${frio}</svg>`;
  }
  const cuerpo = estado === "rota" ? RADIO_ROTA : estado === "golpeada" ? RADIO_GOLPEADA : RADIO_ENTERA;
  return `<svg viewBox="0 0 50 38" width="50" height="38" aria-hidden="true">${cuerpo}${celebra ? ONDAS : ""}</svg>`;
}

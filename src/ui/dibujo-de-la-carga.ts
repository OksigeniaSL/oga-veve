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

export function dibujoDeLaCarga(que: QueSeLleva, estado: EstadoDeLaCarga, celebra: boolean): string {
  // Hoy solo se lleva la radio; con otra carga, otro dibujo aquí.
  void que;
  const cuerpo = estado === "rota" ? RADIO_ROTA : estado === "golpeada" ? RADIO_GOLPEADA : RADIO_ENTERA;
  return `<svg viewBox="0 0 50 38" width="50" height="38" aria-hidden="true">${cuerpo}${celebra ? ONDAS : ""}</svg>`;
}

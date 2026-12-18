/**
 * **Las fotos de los miradores**: su dibujo, su sitio en el álbum y su
 * explicación.
 *
 * Qué se gana y dónde lo dicen `missions/mirador.ts` y `flight/fotos.ts`;
 * esto lo dibuja.
 *
 * ## Una foto que enseña lo que se vio
 *
 * Cada foto es **lo que se ve desde el mirador**, dibujado como un libro y no
 * como una captura: con lo que se enseña puesto delante y nada que lo tape.
 * Una captura de la pantalla dependería de la hora, de las nubes, de la
 * cabina y de la tarjeta gráfica, y no siempre enseñaría lo que la
 * instructora acaba de contar; el dibujo sí, y pesa de 1,4 a 3,7 KB sin comprimir.
 *
 * - **Itaipú, desde el río**: el lago arriba, la pared con sus tubos, la
 *   central al pie y el río abajo. Lo que se enseña es el desnivel —el lago
 *   está más de cien metros por encima del río— y que el agua baja por los
 *   tubos hasta las turbinas, que están abajo.
 * - **El Monday, desde el cañón**: el río arriba, la capa de basalto del
 *   borde, el agua cayendo en tres saltos —son tres los principales— y el
 *   pozo con la bruma, entre las paredes de roca en capas.
 * - **Trinidad, desde arriba**: la plaza en medio con su cruz, la iglesia
 *   grande en un lado y las tiras de casas en los otros tres. Es el trazado
 *   de todas las reducciones, y solo se lee desde arriba.
 *
 * Con el marco de una foto de las de antes, el borde de abajo más ancho:
 * así se distingue de un sello sin leer. Todo en `currentColor`, como los
 * sellos: sale con la tinta del álbum, la crema de la tarjeta de señal y el
 * ocre de las explicaciones.
 *
 * Esto no toca el DOM: devuelve SVG y HTML, que se prueban sin navegador.
 */

import type { FotoDeMirador } from "../missions/mirador";
import { FOTOS } from "../flight/fotos";
import { t, type TranslationKey } from "../i18n";
import { explicacionDe, registrarExplicacion } from "./explicaciones";
import { LLENO, TINTE, trazo } from "./album";

/** El marco: la foto de las de antes, con el borde de abajo más ancho. */
const MARCO = `<rect ${trazo(1.6)} x="4" y="3" width="40" height="42" rx="1.6" />
  <path ${trazo(0.8)} d="M7 6 H41 V36 H7 Z" />`;

/** Unas olas, para el agua quieta. */
const olas = (x: number, y: number, n: number): string =>
  `<path ${trazo(0.8)} d="M${x} ${y}${" q1.4 -0.9 2.8 0 t2.8 0".repeat(n)}" />`;

/** Lo de dentro de cada foto, en la ventana de 7–41 × 6–36. */
const DENTRO: Readonly<Record<FotoDeMirador, () => string>> = {
  /*
   * Itaipú desde el río, por encima de la cresta: el lago arriba, la cresta,
   * la pared con sus tubos, la central al pie y el río abajo, más estrecho.
   */
  itaipu: () => `
    <path ${TINTE} d="M7 6 H41 V13.6 H7 Z" />
    ${olas(9.5, 9.6, 2)}${olas(25, 11.2, 2)}
    <path ${trazo(2)} d="M7 14 H41" />
    <path ${trazo(1.1)} d="M8.5 14.6 L9.5 26.4 M39.5 14.6 L38.5 26.4" />
    ${[12, 15, 18, 21, 24, 27, 30, 33, 36]
      .map((x) => `<path ${trazo(0.9)} d="M${x} 15.6 V25.6" />`)
      .join("")}
    <rect ${LLENO} x="9" y="26" width="30" height="3.2" rx="0.4" />
    <path ${TINTE} d="M13 29.2 H35 L40.5 36 H7.5 Z" />
    ${olas(15, 32.6, 3)}`,
  /*
   * Los saltos del Monday desde el cañón: el río arriba, el borde de basalto,
   * tres caídas, las paredes en capas y el pozo con la bruma.
   */
  monday: () => `
    <path ${TINTE} d="M7 6 H41 V15.2 H7 Z" />
    <path ${trazo(0.8)} d="M11 9 h5 M21 11.4 h6 M31 8.6 h5" />
    <path ${LLENO} d="M7 15.2 H41 V17.6 H7 Z" />
    <path ${TINTE} d="M7 17.6 H12.2 V31 H7 Z M35.8 17.6 H41 V31 H35.8 Z M18.6 17.6 H20.4 V31 H18.6 Z M27.6 17.6 H29.4 V31 H27.6 Z" />
    <path ${trazo(0.7)} d="M7 21.6 H12.2 M7 25.8 H12.2 M35.8 21.6 H41 M35.8 25.8 H41 M18.6 23.4 H20.4 M27.6 23.4 H29.4" />
    ${[
      [13, 18],
      [21.2, 26.8],
      [30.2, 35],
    ]
      .map(([a, b]) =>
        [0, 0.5, 1]
          .map((f) => {
            const x = a! + (b! - a!) * f;
            return `<path ${trazo(1)} d="M${x.toFixed(1)} 18 Q${(x + 0.5).toFixed(1)} 24.5 ${x.toFixed(1)} 30.6" />`;
          })
          .join(""),
      )
      .join("")}
    <path ${TINTE} d="M7 31 H41 V36 H7 Z" />
    ${[11, 15.5, 20, 24.5, 29, 33.5, 38]
      .map((x, i) => `<circle ${trazo(0.8)} cx="${x}" cy="${i % 2 ? 31.2 : 30.4}" r="1.5" />`)
      .join("")}
    ${olas(10, 34.2, 4)}`,
  /*
   * Trinidad desde arriba, con el norte arriba: la plaza con la cruz en medio,
   * las tiras de casas en tres lados y la iglesia grande en el cuarto.
   */
  trinidad: () => `
    <rect ${TINTE} x="14" y="11" width="20" height="15" />
    <path ${trazo(1.1)} d="M24 15.4 V21.6 M21.8 17.4 H26.2" />
    <path ${trazo(1)} d="M12.4 7.4 H22.6 V9.6 H12.4 Z M25.4 7.4 H35.6 V9.6 H25.4 Z
                         M9.8 11 H12.2 V17.6 H9.8 Z M9.8 19.4 H12.2 V26 H9.8 Z
                         M35.8 11 H38.2 V17.6 H35.8 Z M35.8 19.4 H38.2 V26 H35.8 Z" />
    <path ${trazo(0.6)} stroke-dasharray="0.8 0.9" d="M12.4 10.3 H35.6 M13 11.6 V26 M35 11.6 V26" />
    <rect ${LLENO} x="16.5" y="27.6" width="15" height="6.6" rx="0.4" />
    <path ${LLENO} d="M21.6 27.6 V26.4 H26.4 V27.6 Z" />`,
};

/**
 * **La foto**, en SVG: el marco y lo que se vio dentro.
 */
export function dibujoDeLaFoto(id: FotoDeMirador, clase = ""): string {
  return `<svg class="foto-del-mirador ${clase}" viewBox="0 0 48 48" aria-hidden="true" data-foto="${id}">
    ${MARCO}
    <g>${DENTRO[id]()}</g>
  </svg>`;
}

/**
 * **Para la foto, más abajo o más arriba**: el marco de la foto con la cámara
 * dentro y la flecha de lo que falta. Es la pista sin palabras de cuando ya se
 * está a la distancia buena pero no a la altura: ver `pistaDelMirador`. La
 * cámara es la misma de la lista de la misión, y la flecha, la de siempre.
 */
function paraLaFoto(hacia: "baja" | "sube"): string {
  const flecha =
    hacia === "baja"
      ? `<path ${trazo(2.4)} d="M34 9 V29" /><path ${LLENO} d="M34 34 L29.6 27.4 H38.4 Z" />`
      : `<path ${trazo(2.4)} d="M34 33 V13" /><path ${LLENO} d="M34 8 L29.6 14.6 H38.4 Z" />`;
  return `<svg class="foto-del-mirador" viewBox="0 0 48 48" aria-hidden="true" data-para-la-foto="${hacia}">
    ${MARCO}
    <path ${LLENO} fill-rule="evenodd" d="M9 16.4 a1.4 1.4 0 0 1 1.4 -1.4 H13.4 L14.8 12.8 H19.2 L20.6 15 H23.6 a1.4 1.4 0 0 1 1.4 1.4 V26 a1.4 1.4 0 0 1 -1.4 1.4 H10.4 A1.4 1.4 0 0 1 9 26 Z
      M17 16.6 a4.2 4.2 0 1 0 0.01 0 Z M17 18.6 a2.2 2.2 0 1 1 -0.01 0 Z" />
    ${flecha}
  </svg>`;
}

/**
 * **Las fotos para la tarjeta de señal**, con su nombre de tarjeta: así se ven
 * al ganarlas, mientras la instructora cuenta lo que se ve. Ver `DIBUJOS` en
 * `senal.ts`.
 */
export const DIBUJOS_DE_LAS_FOTOS = {
  "foto-itaipu": dibujoDeLaFoto("itaipu"),
  "foto-monday": dibujoDeLaFoto("monday"),
  "foto-trinidad": dibujoDeLaFoto("trinidad"),
  "foto-mas-bajo": paraLaFoto("baja"),
  "foto-mas-alto": paraLaFoto("sube"),
} as const satisfies Readonly<Record<`foto-${FotoDeMirador | "mas-bajo" | "mas-alto"}`, string>>;

/** El nombre de la foto: «Itaipú», «Saltos del Monday». */
export const nombreDeLaFoto = (id: FotoDeMirador): string =>
  t(`explica.foto.${id}.corta` as TranslationKey);

/**
 * **Lo que se dice al tocarla en el álbum**: lo mismo que se dijo al ganarla,
 * con la misma voz. Así se graba una vez.
 */
export const claveDeLaFoto = (id: FotoDeMirador): TranslationKey =>
  `explica.foto.${id}.texto` as TranslationKey;

/** Cada foto, en el registro de las explicaciones: se abre tocándola en el álbum. */
export function ponerLasFotosEnLasExplicaciones(): void {
  for (const id of FOTOS) {
    if (explicacionDe(`foto.${id}`)) continue;
    registrarExplicacion({
      id: `foto.${id}`,
      dibujo: { svg: dibujoDeLaFoto(id, "ex-trazo") },
      corta: `explica.foto.${id}.corta` as TranslationKey,
      texto: claveDeLaFoto(id),
    });
  }
}

/** El hueco de una foto que falta: el marco a trazos, y nada dentro. */
export const HUECO_DE_FOTO = `<svg class="album__vacio" viewBox="0 0 48 48" aria-hidden="true">
  <rect x="4" y="3" width="40" height="42" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3.4 3" />
</svg>`;

/**
 * **La fila de las fotos del álbum**: las tres, en su orden, las ganadas con
 * su foto —que se toca para oír lo que se ve— y las que faltan con su hueco.
 * Sin ninguna, nada: una fila de huecos solo diría lo que falta.
 */
export function filaDeFotos(ganadas: readonly FotoDeMirador[], conNombres: boolean): string {
  if (!ganadas.length) return "";
  const sitios = FOTOS.map((id) => {
    if (!ganadas.includes(id))
      return `<li class="album__sitio album__sitio--hueco" aria-hidden="true">${HUECO_DE_FOTO}</li>`;
    const nombre = nombreDeLaFoto(id);
    return `<li class="album__sitio">
      <button type="button" class="album__sello album__foto" data-foto="${id}" aria-label="${nombre}">
        ${dibujoDeLaFoto(id)}
        ${conNombres ? `<span class="album__nombre">${nombre}</span>` : ""}
      </button>
    </li>`;
  }).join("");
  return `<ul class="album__tramo album__tramo--fotos" role="group"
              aria-label="${t("cuaderno.fotos")}: ${ganadas.length} / ${FOTOS.length}">${sitios}</ul>`;
}

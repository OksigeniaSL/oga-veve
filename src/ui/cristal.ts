/**
 * Las pantallas de cristal: el cuadro de los aviones que llevan cristal.
 *
 * Un turbohélice de línea y un reactor no llevan esferas, y fingir que sí es
 * enseñar una cabina que no existe. Lo que llevan son cintas: **ventanas sobre
 * una magnitud que fluye**. El puntero no se mueve nunca; lo que pasa por
 * delante es el mundo. Esa es la diferencia entera entre un instrumento vivo y
 * una cifra que salta, y es la razón de que aquí no haya ni un número suelto.
 *
 * Tres pantallas y lo que lleva cada una:
 *
 * - **Actitud** — cinta de velocidad, horizonte, cinta de altitud, variómetro
 *   y la referencia de rumbo. Los seis instrumentos clásicos, en las mismas
 *   posiciones relativas que en la avioneta pero como regiones de una pantalla
 *   en vez de como esferas. Ese parecido **es** el hallazgo del juego: quien
 *   aprendió a leer una avioneta sabe leer un Boeing.
 * - **Navegación** — la rosa de rumbo completa, la ruta en magenta y el viento
 *   en cian. Solo en los de línea; el de cristal lleva la rosa dentro de la de
 *   actitud, porque **una sola referencia de rumbo por avión**.
 * - **Motores** — la firma de cada avión. Dos agujas en el mediano y cuatro en
 *   el grande, que es al 747 lo que la joroba al fuselaje.
 *
 * Las cintas se dibujan **una sola vez, enteras**, y luego se desplazan. No se
 * vuelven a generar en cada imagen: además de costar, redondear el dibujo en
 * cada cuadro es justo lo que hace temblar una cinta en reposo, y la calma
 * también es información.
 */

import { CIFRAS_DE_AVISO_DESDE } from "../flight/escalera";
import { COLUMNAS_DEL_FMA } from "../flight/lo-que-cambia";
import type { AircraftConfig } from "../flight/aircraft";
import { PALETA } from "./paleta";
import { QUIETA_LA_ALTITUD, marcasDeCinta, rodillo } from "./cinta";
import {
  marca,
  MARCA_CIFRA,
  MARCA_CON_SU_APARATO,
  MARCA_HASTA_LETRAS,
  MARCA_ROTULO,
} from "./familia";
import { surtidorSvg } from "./surtidor";
import {
  bandasDeVelocidad,
  rotuloDeMotor,
  type Cuadro,
  type Escala,
} from "./cuadro";
import { relojSvg } from "./esfera-svg";
import { radioEnLaRosaSvg } from "./radio-en-la-rosa";
import { ANCLA_DE_ACTITUD, patasDe } from "./familia";

/** Píxeles por nudo en la cinta de velocidad. */
export const POR_NUDO = 4;
/** Píxeles por pie en la de altitud. */
export const POR_PIE = 0.5;
/** Píxeles por grado en la de rumbo. */
export const POR_GRADO = 3;
/**
 * **La cinta de altitud se graba a trozos**: cuántas ventanas de alto mide
 * cada trozo.
 *
 * Se grababa entera, de −1000 a 50 000 pies, para que no se acabara nunca:
 * quinientas rayas y doscientos cincuenta números en un grupo que se desplaza
 * en cada imagen, cuando por la ventana se ven ochocientos pies. Era la mitad
 * de las piezas del cuadro de cristal, y en el teléfono con el cuadro abierto
 * repintarlas se comía el fotograma.
 *
 * Ahora se graba el trozo que rodea la altitud, y cuando el avión se acerca a
 * su borde se graba otro centrado donde está —ver `hayQueMoverElTrozo`—. Las
 * marcas siguen en su sitio de siempre dentro de la cinta, así que la cinta se
 * desplaza igual que antes y tampoco se acaba nunca: lo único que cambia es
 * cuánta hay grabada.
 */
export const TROZO_DE_CINTA = 3;
/** De cuánto en cuánto está grabado el tambor de la altitud. */
export const PASO_DE_TAMBOR = 20;

/**
 * Un número que no se repite, para los recortes.
 *
 * Un `id` de SVG vale para **todo el documento**, así que dos cuadros en la
 * misma página comparten recorte: el segundo se recorta con la caja del
 * primero y sale mal sin que nada falle. En el juego solo hay un cuadro a la
 * vez y por eso no se notaba, pero la página que los enseña los seis a la vez
 * —`scripts/ver-cuadros.html`— los tiene todos juntos, y ahí sí.
 */
let cuenta = 0;
function nuevoNombre(): string {
  return `cr${++cuenta}`;
}

const ANCHO_CINTA = 84;
const ANCHO_VSI = 22;
const ALTO_RUMBO = 44;

/** El hueco de actitud de una pantalla de horizonte de este ancho. */
export function huecoDeActitud(ancho: number): { x: number; ancho: number } {
  const x = ANCHO_CINTA + 8;
  return { x, ancho: ancho - ANCHO_CINTA * 2 - ANCHO_VSI - 16 };
}

// ── La pantalla de actitud ────────────────────────────────────────────

/**
 * @param rosa si la referencia de rumbo va aquí como rosa completa (cristal)
 *             o como cinta al pie (línea, que lleva la rosa en la de
 *             navegación).
 */
export function pantallaDeActitud(
  ancho: number,
  alto: number,
  c: Cuadro,
  opciones: { rosa: boolean; mach: boolean; fma?: boolean; helicoptero?: boolean },
): string {
  const yo = nuevoNombre();
  const act = huecoDeActitud(ancho);
  const altoAct = opciones.rosa ? alto - 26 : alto - ALTO_RUMBO;
  const xAlt = ancho - ANCHO_VSI - ANCHO_CINTA;
  return `
    <rect data-fondo="pfd" width="${ancho}" height="${alto}" rx="6" fill="${PALETA.pantalla}" />
    ${horizonte(act.x, 0, act.ancho, altoAct, yo)}
    ${cintaDeVelocidad(0, 0, ANCHO_CINTA, altoAct, c, yo)}
    ${cintaDeAltitud(xAlt, 0, ANCHO_CINTA, altoAct, yo, !!opciones.helicoptero)}
    ${variometro(ancho - ANCHO_VSI, 0, ANCHO_VSI, altoAct, c)}
    ${
      opciones.rosa
        ? (() => {
            /*
             * La rosa vive **dentro** de la región de actitud, en su tercio de
             * abajo, como la de un cristal de verdad. Colocada a ojo se salía
             * de la pantalla por abajo y quedaba flotando sobre las cintas, que
             * es de las cosas que el reparto no ve: seguía cuadrando.
             */
            const rr = Math.min(act.ancho / 2 - 10, 82);
            return rosaDeRumbo(
              act.x + act.ancho / 2,
              altoAct - rr - 10,
              rr,
              true,
              opciones.helicoptero,
            );
          })()
        : cintaDeRumbo(act.x, alto - ALTO_RUMBO, act.ancho, ALTO_RUMBO, yo)
    }
    ${opciones.mach ? `<text data-cristal="mach" x="${ANCHO_CINTA / 2}" y="${alto - 8}" data-desde="4" class="cr__aux" text-anchor="middle"></text>` : ""}
    <text data-cristal="gs" x="${xAlt + ANCHO_CINTA / 2}" y="${alto - 8}" ${MARCA_ROTULO} class="cr__aux" text-anchor="middle"></text>
    ${radioaltimetro(act.x + act.ancho / 2, altoAct - 30, !!opciones.helicoptero)}
    ${minimos(act.x + act.ancho - 8, opciones.fma ? 64 : 20)}
    ${escalaDeLaSenda(act.x + act.ancho - 13, altoAct * ANCLA_DE_ACTITUD, altoAct * 0.085)}
    ${opciones.fma ? fma(act.x, act.ancho) : ""}
  `;
}

/**
 * **Los mínimos puestos**: «BARO» y la altitud de decisión, arriba a la
 * derecha del horizonte, que es donde los pone la pantalla de vuelo de un
 * avión de línea.
 *
 * Es una **altitud**, no una altura: la cota del umbral más los doscientos
 * pies de la altura de decisión, la que se lee en el altímetro con el QNH
 * puesto. Esa es la cuenta que se enseña —lo que marca el altímetro menos la
 * cota es lo alto que vas sobre la pista— y la que hace falta para leer una
 * carta de aproximación de verdad. Verde puesta, ámbar al llegar a ella, como
 * el «minimums» de la máquina, que suena a la vez. Con las letras, desde el
 * tercer peldaño: un número solo no dice qué es. Lo escribe el tablero; ver
 * `Tablero.minimos`.
 */
function minimos(x: number, y: number): string {
  return `
    <g data-cristal="minimos" ${MARCA_ROTULO} visibility="hidden">
      <text x="${x}" y="${y}" class="cr__minimos cr__minimos--rotulo" text-anchor="end">BARO</text>
      <text data-cristal="minimos-cifra" x="${x}" y="${y + 17}" class="cr__minimos" text-anchor="end"></text>
    </g>
  `;
}

/**
 * **La escala de la senda**: dónde está la senda de bajada respecto al avión.
 *
 * Cuatro puntos y una raya en medio, al borde derecho del horizonte y a la
 * altura del avioncito, que es donde la pone una pantalla de vuelo de verdad;
 * y un rombo magenta que es **la senda**: yendo alto queda por debajo de la
 * raya, y se baja hasta que el rombo quede en el medio. Es la frase de la
 * instructora —«hasta que el rombo quede en el medio»— dibujada.
 *
 * Bajando por el plan es el desvío del ordenador de vuelo, `VDEV`; en la final,
 * la senda de la pista, `G/S`. Los dos rótulos en inglés de cabina y desde el
 * peldaño de las letras; los puntos y el rombo, desde el primero, que son un
 * dibujo. Solo en el avión que lo lleva: ver `equipoDeSenda` en
 * `flight/perfil-vertical.ts`. La colocan `Tablero.senda` y la pantalla de la
 * cabina con la misma cuenta.
 */
function escalaDeLaSenda(x: number, cy: number, paso: number): string {
  const puntos = [-2, -1, 1, 2]
    .map((k) => `<circle cx="0" cy="${k * paso}" r="3.2" class="cr__senda-punto" />`)
    .join("");
  return `
    <g data-cristal="senda" data-explica="senda" data-nombra="rombo" transform="translate(${x} ${cy})" visibility="hidden">
      <rect x="-8" y="${-2.7 * paso}" width="16" height="${5.4 * paso}" rx="4" class="cr__senda-fondo" />
      ${puntos}
      <line x1="-7" y1="0" x2="7" y2="0" class="cr__senda-medio" />
      <g data-cristal="senda-rombo" data-paso="${paso}">
        <path class="cr__senda-rombo" d="M0 -7 L5.5 0 L0 7 L-5.5 0 Z" />
      </g>
      <text data-cristal="senda-rotulo" x="0" y="${-2.7 * paso - 5}" ${MARCA_ROTULO}
            class="cr__rotulo cr__rotulo--menudo" text-anchor="middle"></text>
    </g>
  `;
}

/**
 * **El FMA**: la franja de arriba de la pantalla de vuelo de un avión de
 * línea, que dice **qué hace cada mano del automático**. Tres columnas, con
 * las palabras de la cabina de cada clase: los gases (`SPD`, `THR`, `IDLE`
 * en la de Boeing; `SPDT`, `SPDE`, `RETD` en la de un E-Jet), el lateral
 * (`HDG HOLD` o `HDG`, `LOC`) y el vertical (`ALT`, `V/S` o `VS`, `FLCH SPD`
 * o `FLCH`…); y debajo, en medio, `A/P` si el automático está puesto. Ver
 * `rotuloDeLosGases` y `rotuloDelModo` en `flight/recogida.ts`.
 *
 * Es la respuesta a «¿quién lleva el avión?», que es la pregunta que no se
 * podía contestar cuando el gas bombeaba solo. Son palabras de instrumento y
 * no se traducen —como IAS o ALT—, y salen con las letras, desde el tercer
 * peldaño: abajo no hace falta entenderlas para volar, y el botón del
 * automático ya dice si está puesto. Las escribe el tablero; ver
 * `Tablero.fma`.
 *
 * **Y cada una con su glosa** (H207), traducida —«nariz a la marca» bajo
 * `FLCH SPD`, «motor al mínimo» bajo `IDLE`—, que es la regla 3: el rótulo no
 * se traduce, la glosa sí. Iba aquí dentro, debajo de cada rótulo, y a
 * tamaño de dibujo salía de seis píxeles en la tablet y de cinco en el
 * teléfono: no se leía. Ahora va fuera del dibujo, debajo de la pantalla de
 * vuelo y en letra de pantalla (H212), y la franja tiene su alto de siempre en
 * todos los peldaños. Ver `glosasDelFma` en `ui/tablero.ts`.
 */
function fma(x: number, ancho: number): string {
  const tercio = ancho / 3;
  const col = (i: number) => x + tercio * i + tercio / 2;
  return `
    <g data-cristal="fma" ${MARCA_ROTULO}>
      <rect x="${x}" y="0" width="${ancho}" height="34" class="cr__fma-fondo" />
      <line x1="${x + tercio}" y1="3" x2="${x + tercio}" y2="19" class="cr__fma-raya" />
      <line x1="${x + 2 * tercio}" y1="3" x2="${x + 2 * tercio}" y2="19" class="cr__fma-raya" />
      <text data-fma="gases" x="${col(0)}" y="15" class="cr__fma" text-anchor="middle"></text>
      <text data-fma="lateral" x="${col(1)}" y="15" class="cr__fma" text-anchor="middle"></text>
      <text data-fma="vertical" x="${col(2)}" y="15" class="cr__fma" text-anchor="middle"></text>
      <text data-fma="piloto" x="${x + ancho / 2}" y="30" class="cr__fma cr__fma--piloto"
            text-anchor="middle"></text>
      <!--
        Y el recuadro del modo nuevo, sus diez segundos, como el FMA de Boeing
        y de Airbus. Lo enciende Tablero.resaltar; ver flight/lo-que-cambia.ts.
      -->
      ${COLUMNAS_DEL_FMA.map(
        (col, i) =>
          `<rect data-fma-caja="${col}" x="${x + tercio * i + 2}" y="2" width="${tercio - 4}"
                 height="18" rx="1.5" class="cr__fma-caja" visibility="hidden" />`,
      ).join("")}
    </g>
  `;
}

/**
 * **Las dos flechas de una marca que cambia**, la de subir y la de bajar,
 * escondidas: el tablero enciende la que toca mientras dura el resalte. Una
 * punta con su rabo, magenta como la marca, centrada en `cx` y en la altura
 * de la marca. Ver `Tablero.resaltar` y `flight/lo-que-cambia.ts`.
 *
 * **Y en el lado de la cinta donde no hay cifras.** Iba pegada a la marca, a
 * diecinueve unidades del borde, y ahí empiezan los números de la cinta de
 * altitud: «la flecha magenta pisa un poco los números». Y no un poco por
 * casualidad, sino siempre — la altura que se pide es un millar redondo y
 * los millares van rotulados, así que la flecha caía justo encima de su
 * propio número. Lo mismo en la de velocidad, por el otro lado. Va en la
 * misma fila que la marca y en la franja libre de la cinta.
 */
function flechasDeLaMarca(que: "spd" | "alt", cx: number): string {
  const sube = `M${cx} -9 l5.5 6 h-3.3 v6 h-4.4 v-6 h-3.3 Z`;
  const baja = `M${cx} 9 l5.5 -6 h-3.3 v-6 h-4.4 v6 h-3.3 Z`;
  return `
    <path data-flecha="${que}-sube" class="cr__flecha" d="${sube}" visibility="hidden" />
    <path data-flecha="${que}-baja" class="cr__flecha" d="${baja}" visibility="hidden" />`;
}

/**
 * El radioaltímetro: **cuánto hay hasta el suelo**, no hasta el mar.
 *
 * Aparece por debajo de dos mil quinientos pies y desaparece por encima, que es
 * como funciona el de verdad: mientras sobra altura no dice nada, y en cuanto
 * empieza a faltar es el único número que se mira. La diferencia con el
 * altímetro de al lado es la lección entera —uno mide sobre el mar y el otro
 * sobre lo que tenés debajo— y en un sitio como La Palma o El Hierro esa
 * diferencia son seiscientos metros de montaña.
 *
 * Y se pone ámbar en los últimos doscientos pies: ahí ya no es un dato, es un
 * aviso.
 */
function radioaltimetro(cx: number, y: number, helicoptero = false): string {
  /*
   * **En el helicóptero, en grande y desde el segundo peldaño**, con su
   * aparato: al posarse es lo que se mira, y un helicóptero se posa en
   * cualquier sitio, no a la cota de una pista. En los aviones sale con las
   * cifras del peldaño de cabina. Y mientras no se lee «RA», en su sitio va
   * el dibujo de lo que mide: el helicóptero, la flecha y el suelo.
   */
  if (helicoptero)
    return `
    <g data-cristal="radio" ${MARCA_CON_SU_APARATO} visibility="hidden">
      <text x="${cx}" y="${y - 2}" class="cr__radio cr__radio--grande" text-anchor="middle"></text>
      <text x="${cx}" y="${y + 13}" ${MARCA_ROTULO} class="cr__rotulo cr__rotulo--menudo"
            text-anchor="middle">RA</text>
      <svg ${MARCA_HASTA_LETRAS} x="${cx - 12}" y="${y}" width="24" height="24" viewBox="0 0 24 24">
        ${DIBUJO_DE_LA_RADIOALTURA}
      </svg>
    </g>
  `;
  return `
    <g data-cristal="radio" data-desde="4" visibility="hidden">
      <text x="${cx}" y="${y}" class="cr__radio" text-anchor="middle"></text>
      <text x="${cx}" y="${y + 13}" ${MARCA_ROTULO} class="cr__rotulo cr__rotulo--menudo"
            text-anchor="middle">RA</text>
    </g>
  `;
}

/**
 * **Lo que mide la radioaltura, dibujado**: el helicóptero, la flecha hasta el
 * suelo y el suelo. Ocupa el sitio de «RA» mientras no se lee.
 */
/*
 * En datos y aparte del SVG porque lo pintan dos: este cuadro y la pantalla de
 * vuelo de la cabina en 3D, en su lienzo. Ver `world/pantallas-cabina.ts`.
 */
export const RADIOALTURA_DIBUJADA = {
  trazo: "M4 2.5 H20 M12 2.5 V5 M17 8.5 H22.5 M11 12 V19.5 M8.6 17 L11 19.8 L13.4 17 M2.5 22 H21.5",
  cuerpo: { cx: 11, cy: 8.5, rx: 6, ry: 3.4 },
} as const;

const DIBUJO_DE_LA_RADIOALTURA = `
  <path class="cr__radio-dibujo" d="${RADIOALTURA_DIBUJADA.trazo}" />
  <ellipse class="cr__radio-dibujo-cuerpo" cx="${RADIOALTURA_DIBUJADA.cuerpo.cx}" cy="${RADIOALTURA_DIBUJADA.cuerpo.cy}" rx="${RADIOALTURA_DIBUJADA.cuerpo.rx}" ry="${RADIOALTURA_DIBUJADA.cuerpo.ry}" />`;

/**
 * El horizonte.
 *
 * Colores planos y un filo de luz de un píxel, nunca un degradado: un
 * degradado de cielo bandea feo a doce imágenes por segundo. Y el avioncito va
 * en amarillo porque tiene que leerse sobre el cielo **y** sobre la tierra, que
 * es exactamente por lo que los de verdad son amarillos.
 *
 * Es el instrumento más directo de la cabina: responde al momento. Meterle
 * retardo o un temblor decorativo sería enseñar mal.
 */
function horizonte(
  x: number,
  y: number,
  w: number,
  h: number,
  yo: string,
): string {
  const cx = w / 2;
  const cy = h * ANCLA_DE_ACTITUD;
  const porGrado = h / 46;
  let escala = "";
  for (let g = -30; g <= 30; g += 5) {
    if (g === 0) continue;
    const largo = g % 10 === 0 ? 34 : 17;
    escala += `<line x1="${cx - largo}" y1="${-g * porGrado}" x2="${cx + largo}" y2="${-g * porGrado}" class="cr__paso" />`;
    if (g % 10 === 0) {
      escala += `<text x="${cx - largo - 6}" y="${-g * porGrado + 4}" ${MARCA_CIFRA} class="cr__paso-cifra" text-anchor="end">${Math.abs(g)}</text>`;
      escala += `<text x="${cx + largo + 6}" y="${-g * porGrado + 4}" ${MARCA_CIFRA} class="cr__paso-cifra">${Math.abs(g)}</text>`;
    }
  }
  let arco = "";
  for (const g of [-60, -45, -30, -20, -10, 10, 20, 30, 45, 60]) {
    const a = (g * Math.PI) / 180;
    const r1 = Math.abs(g) % 30 === 0 || Math.abs(g) === 45 ? 12 : 7;
    const r = cx * 0.82;
    arco += `<line x1="${cx + Math.sin(a) * r}" y1="${cy - Math.cos(a) * r}" x2="${cx + Math.sin(a) * (r + r1)}" y2="${cy - Math.cos(a) * (r + r1)}" class="cr__alabeo" />`;
  }
  return `
    <g data-explica="actitud" data-explica-fondo transform="translate(${x} ${y})">
      <clipPath id="${yo}-act"><rect width="${w}" height="${h}" rx="4" /></clipPath>
      <g clip-path="url(#${yo}-act)">
        <g data-cristal="disco" data-cx="${cx}" data-cy="${cy}" data-porgrado="${porGrado}"
             transform="translate(0 ${cy})">
          <rect x="${-w}" y="${-h * 2}" width="${w * 3}" height="${h * 2}" fill="${PALETA.cielo}" />
          <rect x="${-w}" y="0" width="${w * 3}" height="${h * 2}" fill="${PALETA.tierra}" />
          <line x1="${-w}" y1="0" x2="${w * 2}" y2="0" class="cr__horizonte" />
          ${escala}
        </g>
        ${arco}
        <path class="cr__flecha-alabeo" d="M${cx} ${cy - cx * 0.8} l-7 -12 l14 0 Z" />
        <g data-cristal="deslizamiento" data-ampl="${cx * 0.4}" transform="translate(0 0)">
          <path class="cr__deslizamiento" d="M${cx - 8} ${cy - cx * 0.8 + 4} l16 0 l3 7 l-22 0 Z" />
        </g>
      </g>
      <path class="cr__simbolo" d="M${cx - 44} ${cy} l24 0 l0 10 M${cx + 44} ${cy} l-24 0 l0 10 M${cx - 4} ${cy} l8 0" />
      <rect data-cristal="perdida" width="${w}" height="${h}" rx="4" class="cr__alerta" visibility="hidden" />
    </g>
  `;
}

/** La cinta de velocidad, con los arcos de este avión metidos en el borde. */
function cintaDeVelocidad(
  x: number,
  y: number,
  w: number,
  h: number,
  c: Cuadro,
  yo: string,
): string {
  const tope = c.asiMax + 40;
  const marcas = marcasDeCinta({
    valor: tope / 2,
    paso: 10,
    rotulaCada: 2,
    porUnidad: POR_NUDO,
    alto: tope * POR_NUDO * 2,
    minimo: c.asiMin,
  });
  const tira = marcas
    .map((m) => {
      const yy = -m.valor * POR_NUDO;
      const largo = m.rotula ? 12 : 7;
      return (
        `<line x1="${w - largo}" y1="${yy}" x2="${w}" y2="${yy}" class="cr__marca" />` +
        (m.rotula
          ? `<text x="${w - 16}" y="${yy + 5}" ${MARCA_CIFRA} class="cr__cifra" text-anchor="end">${m.valor}</text>`
          : "")
      );
    })
    .join("");
  /*
   * Las bandas de color de la ficha, como franja vertical en el borde de
   * dentro. Son las velocidades **de este avión** —dónde empieza a volar y
   * dónde deja de ser buena idea—, no un adorno repetido de un avión a otro.
   */
  /*
   * El blanco de los flaps va **por dentro** del verde, como en la esfera:
   * los dos se solapan —de la pérdida limpia a la de flaps— y puestos en la
   * misma franja uno tapaba al otro.
   */
  const banda = (
    desde: number,
    hasta: number,
    clase: string,
  ) => `<rect x="${clase.endsWith("blanco") ? w - 10 : w - 5}" y="${-hasta * c.asiMax * POR_NUDO}"
      width="${clase.endsWith("blanco") ? 4 : 5}"
      height="${(hasta - desde) * c.asiMax * POR_NUDO}" class="${clase}" />`;
  return `
    <!--
      Sin data-explica-fondo: la cinta lleva su velocímetro por dentro, y en
      el teléfono la pantalla grande es la única puerta para verlo. Ver
      «instrumentos con figura» en ui/tocar-para-explicar.ts.
    -->
    <g data-explica="velocidad" transform="translate(${x} ${y})">
      <rect width="${w}" height="${h}" rx="3" class="cr__ventana" />
      <clipPath id="${yo}-ias"><rect width="${w}" height="${h}" /></clipPath>
      <g clip-path="url(#${yo}-ias)">
        <g data-tira="ias" data-medio="${h / 2}" data-porunidad="${POR_NUDO}"
             transform="translate(0 ${h / 2})">
          ${bandasDeVelocidad(c)
            .map((b) => banda(b.desde, b.hasta, `cr__banda cr__banda--${b.color}`))
            .join("")}
          <!--
            La banda del tope de lo que se lleva sacado: roja y negra, como la
            de una cinta de verdad, desde la placa de los flaps o del tren
            hacia arriba. La coloca el tablero en cada imagen. Ver topeKt.
          -->
          <g data-tope="ias" visibility="hidden">
            <line x1="${w - 2.5}" y1="0" x2="${w - 2.5}" y2="${-tope * POR_NUDO}" class="cr__tope cr__tope--rojo" />
            <line x1="${w - 2.5}" y1="0" x2="${w - 2.5}" y2="${-tope * POR_NUDO}" class="cr__tope cr__tope--negro" />
          </g>
          ${tira}
          <g data-bug="v1" data-desde="4">${bug(w)}</g>
          <g data-bug="vr" data-desde="4">${bug(w)}</g>
          <g data-bug="vref" data-desde="4">${bug(w)}</g>
          <!--
            **La velocidad que toca**, la de la escalera de velocidades: la
            muesca magenta de la cinta, la misma forma que la de la altitud
            pedida en la otra cinta, y en los cuatro peldaños —es un dibujo, y
            dice «aquí» sin leer nada—. La coloca el tablero; ver
            flight/escalera-de-velocidades.ts.
          -->
          <g data-bug="spd" data-nombra="marca" visibility="hidden">
            <path class="cr__bug" d="M${w} -7 l-9 0 l0 4 l4 3 l-4 3 l0 4 l9 0 Z" />
            <!--
              Y al cambiar de peldaño, una flecha al lado que dice hacia dónde
              se fue la marca: el dibujo del cambio, que se lee sin cifras.
              Ver Tablero.resaltar.
            -->
            ${flechasDeLaMarca("spd", 12)}
          </g>
        </g>
        <rect data-tendencia="ias" data-medio="${h / 2}" data-porunidad="${POR_NUDO}"
              x="${w - 3}" y="${h / 2}" width="3" height="0" class="cr__tendencia" />
      </g>
      ${punteroDeCinta(w, h, true)}
      ${lectura(w, h, "ias")}
      ${rotuloDeCinta(w, h, "IAS", "KT")}
      <!--
        Y su cifra encima de la cinta, en magenta, como la altitud pedida en la
        de al lado: los nudos, o el Mach cuando arriba manda el Mach. Ver
        Tablero.bugs.
      -->
      <g data-cristal="spd-sel-caja" visibility="hidden">
        <rect x="3" y="15" width="${w - 6}" height="19" rx="2" class="cr__sel-caja" />
        <text data-cristal="spd-sel" x="${w - 7}" y="30" ${MARCA_CIFRA}
              class="cr__sel-cifra" text-anchor="end"></text>
      </g>
    </g>
  `;
}

/**
 * El rótulo de una cinta: qué instrumento es y en qué unidad va.
 *
 * **No estaba, y se notó a la primera pregunta.** Las esferas llevan IAS y ALT
 * desde siempre; las pantallas de cristal no llevaban nada, así que no había de
 * dónde deducir la unidad. Preguntado jugando, delante de un 2020 en la cinta
 * de altitud: «¿Tenerife está a 2020? ¿Esos son pies o metros?».
 *
 * Eran pies —Tenerife Norte está a 632,8 m, que son 2076— y la pregunta era
 * buena: el número solo no lo dice.
 *
 * El rótulo va en inglés aeronáutico y no se traduce nunca, que es la regla 3:
 * IAS y ALT son los mismos en toda cabina del mundo y quien juegue aquí se los
 * va a encontrar tal cual. Lo que se añade es **la unidad debajo**, en pequeño,
 * que es la glosa que sí se puede leer sin haber volado nunca.
 *
 * Y va arriba y abajo de la ventana y no en medio: en medio está la cifra, que
 * es lo que hay que poder leer de un vistazo.
 */
function rotuloDeCinta(
  w: number,
  h: number,
  que: string,
  unidad: string,
): string {
  return `
    <text x="${w / 2}" y="11" ${MARCA_ROTULO}
          class="cr__rotulo cr__rotulo--menudo" text-anchor="middle">${que}</text>
    <text x="${w / 2}" y="${h - 4}" ${MARCA_ROTULO}
          class="cr__rotulo cr__rotulo--menudo" text-anchor="middle">${unidad}</text>`;
}

/** Un bug de velocidad: una escuadra magenta pegada al borde de dentro. */
function bug(w: number): string {
  return `<path class="cr__bug" d="M${w} -7 l7 0 l0 14 l-7 0 Z" />`;
}

/**
 * El puntero de una cinta: **la línea de fe**, fija en el centro.
 *
 * En el peldaño de arriba queda escondido detrás de la caja de la cifra, y en
 * el primero es lo único que hay. Y con eso basta para volar: la aguja no dice
 * cuánto, dice **dónde** —en el verde o fuera de él—, que es exactamente lo que
 * se le pide a alguien de cuatro años. Un arco de color y algo que lo señala es
 * el instrumento más viejo que existe.
 */
function punteroDeCinta(w: number, h: number, haciaDentro: boolean): string {
  const x = haciaDentro ? w : 0;
  const s = haciaDentro ? -1 : 1;
  return `<path class="cr__fe-cinta" d="M${x} ${h / 2} l${s * 11} -7 l0 14 Z" />`;
}

/** La caja del valor de ahora: fija en el centro, con filete blanco. */
function lectura(w: number, h: number, que: string): string {
  /*
   * La caja lleva marca porque es **lo que parpadea** cuando la velocidad se
   * sale de sitio. Parpadea el marco, jamás los dígitos: el número tiene que
   * poder leerse siempre, y un número que parpadea es un número que la mitad
   * del tiempo no está.
   */
  return `
    <path data-alerta="${que}" ${MARCA_CIFRA} class="cr__caja" d="M0 ${h / 2 - 18} l${w} 0 l0 36 l${-w} 0 Z" />
    <text data-cristal="${que}" x="${w - 8}" y="${h / 2 + 9}" ${MARCA_CIFRA} class="cr__valor" text-anchor="end"></text>
  `;
}

/**
 * La cinta de altitud, con el tambor de los últimos dígitos.
 *
 * Los dos últimos ruedan en vez de saltar, como el de un altímetro de tambor
 * de verdad. Una cifra que salta es invisible para la atención de un niño; una
 * que rueda la captura.
 */
function cintaDeAltitud(
  x: number,
  y: number,
  w: number,
  h: number,
  yo: string,
  helicoptero = false,
): string {
  const tambor = [-1, 0, 1]
    .map(
      (k) =>
        `<text data-tambor-cifra="${k + 1}" x="${w - 4}" y="${h / 2 + 9 + k * 26}" ${MARCA_CIFRA} class="cr__valor" text-anchor="end"></text>`,
    )
    .join("");
  return `
    <!-- Sin data-explica-fondo, como la de la velocidad: lleva su altímetro por dentro. -->
    <g data-explica="altitud" data-nombra="altimetro" transform="translate(${x} ${y})">
      <rect width="${w}" height="${h}" rx="3" class="cr__ventana" />
      <clipPath id="${yo}-alt"><rect width="${w}" height="${h}" /></clipPath>
      <clipPath id="${yo}-tambor"><rect x="${w - 34}" y="${h / 2 - 16}" width="34" height="32" /></clipPath>
      <pattern id="${yo}-suelo" width="5" height="5" patternUnits="userSpaceOnUse"
               patternTransform="rotate(45)">
        <rect width="1.6" height="5" class="cr__suelo-raya" />
      </pattern>
      <g clip-path="url(#${yo}-alt)">
        <g data-tira="alt" data-medio="${h / 2}" data-porunidad="${POR_PIE}"
             transform="translate(0 ${h / 2})">
          <g data-trozo="alt" data-base="0">${marcasDeAltitud(0, h)}</g>
          <!--
            **La pista vive a su cota**, con el suelo rayado debajo: la marca
            de la altitud de aterrizaje de la pantalla de vuelo de un Boeing.
            Vivía en el cero, que es el mar, y Los Rodeos está a 2.073 pies:
            quien bajaba mirando la cinta llegaba al suelo con la pista todavía
            por debajo. La coloca el tablero; ver Tablero.cotaDeLaPista.
          -->
          <g data-cristal="pista-cinta" data-porunidad="${POR_PIE}" transform="translate(0 0)">
            <rect x="2" y="1" width="${w - 18}" height="${h}" fill="url(#${yo}-suelo)" />
            ${
              /*
               * **Y en el helicóptero, el helipuerto**: el aro con la H, a la
               * cota del suelo al que se va, sobre la raya del suelo. Un
               * helicóptero no aterriza en una pista; se posa en su sitio, y
               * lo que la cinta tiene que decir es a qué altura está ese sitio.
               * Ver Game.cotaParaLaCinta.
               */
              helicoptero
                ? `<path class="cr__suelo-cinta" d="M2 0 L${w - 18} 0" />
            ${helipuerto(w - 30, -11, 9)}`
                : `<path class="cr__pista" d="M2 -1 l${w - 20} 0 l0 2 l${-(w - 20)} 0 Z" />`
            }
          </g>
        </g>
        <rect data-tendencia="alt" data-medio="${h / 2}" data-porunidad="${POR_PIE}"
              x="0" y="${h / 2}" width="3" height="0" class="cr__tendencia" />
        <!--
          **La altura de la ventanilla ALT, en la cinta**: el bug magenta en el
          borde de dentro, que viaja a su sitio y se queda aparcado en el borde
          si la altura queda fuera de la ventana, como en cualquier pantalla de
          vuelo. Y en el primer peldaño, en vez del bug, **una raya de lado a
          lado**: «hasta aquí», que se entiende sin leer. La coloca el tablero;
          ver Tablero.ventanillaAlt.
        -->
        <g data-bug="alt-sel" data-nombra="raya" data-medio="${h / 2}" data-alto="${h}" data-porunidad="${POR_PIE}"
           visibility="hidden" transform="translate(0 ${h / 2})">
          <path data-desde="2" class="cr__bug" d="M0 -7 l9 0 l0 4 l-4 3 l4 3 l0 4 l-9 0 Z" />
          <path data-hasta="1" class="cr__raya-sel" d="M0 0 L${w} 0" />
          ${flechasDeLaMarca("alt", w - 12)}
        </g>
      </g>
      ${punteroDeCinta(w, h, false)}
      <path ${MARCA_CIFRA} class="cr__caja" d="M0 ${h / 2 - 18} l${w} 0 l0 36 l${-w} 0 Z" />
      <text data-cristal="alt" x="${w - 36}" y="${h / 2 + 9}" ${MARCA_CIFRA} class="cr__valor" text-anchor="end"></text>
      <g clip-path="url(#${yo}-tambor)"><g data-tambor="alt" data-paso="26">${tambor}</g></g>
      ${rotuloDeCinta(w, h, "ALT", "FT")}
      <!--
        **Y arriba, la altura de la ventanilla en cifras**, en magenta, que es
        donde la pone una pantalla de vuelo de línea. Es la caja que avisa: se
        resalta en blanco al acercarse y se pone ámbar al irse. Ver
        flight/altitud-seleccionada.ts.
      -->
      <g data-cristal="alt-sel-caja" data-nombra="raya" class="cr__sel" visibility="hidden">
        <rect x="3" y="15" width="${w - 6}" height="19" rx="2" class="cr__sel-caja" />
        <text data-cristal="alt-sel" x="${w - 7}" y="30" ${MARCA_CIFRA}
              class="cr__sel-cifra" text-anchor="end"></text>
      </g>
      <!--
        **Y quién la sostiene**, si no la sostiene quien vuela: la mano de la
        instructora con la nivelada de los peldaños de abajo —una ayuda del
        peldaño, no del avión—, o el avión sobre su raya con el automático.
        Debajo de la caja de la ventanilla, en pequeño: «se estabilizó solo»
        se vio jugando sin saber por qué. Ver Tablero.ventanillaAlt.
      -->
      <g data-cristal="alt-quien" visibility="hidden" transform="translate(4 38)">
        <rect width="16" height="16" rx="3" class="cr__quien-fondo" />
        <path data-quien="ayuda" class="cr__quien" transform="translate(1 0) scale(0.6)"
              d="M8 20 v-6 l-2.4-2.4 a1.4 1.4 0 0 1 2-2 L9.4 11.2 V4.6 a1.3 1.3 0 0 1 2.6 0 v5 v-5.6 a1.3 1.3 0 0 1 2.6 0 V10 v-4.4 a1.3 1.3 0 0 1 2.6 0 V14 a6 6 0 0 1-6 6 Z" />
        <path data-quien="automatico" class="cr__quien" transform="translate(1 1) scale(0.58)"
              d="M12 4 13.4 11 21 12.6v1.6l-7.6-1.2L12 20l-1.4-6.2L3 14.2v-1.6L10.6 11Z M3 21h18v1.6H3Z" />
      </g>
      <!--
        **La ventanilla de presión, debajo de la cinta.**

        Es donde va en cualquier pantalla de vuelo del mundo, y es la
        información que a esta cabina le faltaba: un altímetro no mide altura,
        mide presión, y traduce suponiendo un día concreto. Cuál es ese día lo
        dice este número.

        En ámbar cuando no es el del sitio, y **no se castiga**: el
        instrumento sigue funcionando y mintiendo, que es exactamente lo que
        hace uno de verdad. Ver flight/altimetro.ts.

        **Desde el peldaño de las letras, entera**: «QNH 1013» lleva una
        palabra, y el número solo no dice nada —nunca un número solo—. Iba con
        la marca de las cifras y salía en el primer peldaño, el de quien no lee.
      -->
      <text data-cristal="qnh" x="${w / 2}" y="${h - 6}" ${MARCA_ROTULO}
            class="cr__qnh" text-anchor="middle"></text>
      <!--
        **Y la cota de la pista a la que se va, en grande**: el dibujo de una
        pista y su cifra, en pies como la cinta, encima de la ventanilla de
        presión. Lo que marca el altímetro menos esto es lo que queda por
        bajar. En los cuatro peldaños: el dibujo dice qué es esa cifra. Ver
        Game.cotaParaLaCinta.
      -->
      <g data-cristal="cota-pista" data-nombra="cota" visibility="hidden">
        <rect x="2" y="${h - 44}" width="${w - 4}" height="22" rx="3" class="cr__cota-caja" />
        ${
          helicoptero
            ? helipuerto(13.5, h - 33, 7.5)
            : `<path class="cr__cota-dibujo" d="M5 ${h - 25} L11 ${h - 41} L16 ${h - 41} L22 ${h - 25} Z" />
        <path class="cr__cota-eje" d="M13.5 ${h - 39} L13.5 ${h - 27}" />`
        }
        <text data-cristal="cota-pista-cifra" x="${w - 6}" y="${h - 27}" ${MARCA_CIFRA}
              class="cr__cota-cifra" text-anchor="end"></text>
      </g>
    </g>
  `;
}

/**
 * **El helipuerto**: el aro con la H, dibujado y no escrito. La H de un
 * helipuerto es una señal pintada en el suelo, no una letra que se lea, y así
 * la ve también quien todavía no lee.
 */
function helipuerto(cx: number, cy: number, r: number): string {
  return `<circle class="cr__helipuerto" cx="${cx}" cy="${cy}" r="${r}" />
            <path class="cr__helipuerto-h" d="${trazoDeLaH(cx, cy, r)}" />`;
}

/**
 * La H del helipuerto, como trazo: la pinta este cuadro y la cinta de altitud
 * de la cabina en 3D, que la dibuja con el mismo trazo en su lienzo.
 */
export function trazoDeLaH(cx: number, cy: number, r: number): string {
  const a = r * 0.4;
  const b = r * 0.55;
  return `M${cx - a} ${cy - b} V${cy + b} M${cx + a} ${cy - b} V${cy + b} M${cx - a} ${cy} H${cx + a}`;
}

/**
 * Las marcas del trozo de cinta de altitud centrado en `centro`, para una
 * ventana de `alto`. Ver `TROZO_DE_CINTA`.
 */
export function marcasDeAltitud(centro: number, alto: number): string {
  return marcasDeCinta({
    valor: centro,
    paso: 100,
    rotulaCada: 2,
    porUnidad: POR_PIE,
    alto: alto * TROZO_DE_CINTA,
    minimo: -1000,
  })
    .map((m) => {
      const yy = -m.valor * POR_PIE;
      const largo = m.rotula ? 12 : 7;
      return (
        `<line x1="0" y1="${yy}" x2="${largo}" y2="${yy}" class="cr__marca" />` +
        (m.rotula
          ? `<text x="${largo + 4}" y="${yy + 5}" ${MARCA_CIFRA} class="cr__cifra">${m.valor}</text>`
          : "")
      );
    })
    .join("");
}

/**
 * Si el trozo grabado alrededor de `base` ya no llega para enseñar `valor`
 * en una ventana de `alto`.
 *
 * El trozo cubre una ventana y media por cada lado de su centro, y la
 * ventana, media por cada lado del valor: se cambia de trozo **con un cuarto
 * de ventana de margen**, antes de que asome el borde.
 */
export function hayQueMoverElTrozo(
  valor: number,
  base: number,
  alto: number,
): boolean {
  const margen = (alto * (TROZO_DE_CINTA - 1)) / 2 - alto / 4;
  return Math.abs(valor - base) * POR_PIE > margen;
}

/**
 * **Dónde cae un tramo de ritmos en el variómetro**: de qué alto a qué alto,
 * en las unidades de quien pinta, con `medio` el cero y `ampl` lo que mide
 * medio variómetro. Lo que se sale se recorta al tope, que es donde acaba la
 * escala. Lo usan el cuadro plano y el lienzo de la cabina: la franja del RA
 * tiene que caer en el mismo sitio en los dos. Ver `Franja` en
 * `flight/tcas.ts`.
 */
export function franjaEnElVariometro(
  tramo: readonly [number, number],
  vsiMax: number,
  medio: number,
  ampl: number,
): [number, number] {
  const y = (fpm: number) => medio - Math.max(-1, Math.min(1, fpm / vsiMax)) * ampl;
  const a = y(tramo[1]);
  const b = y(tramo[0]);
  return [Math.min(a, b), Math.max(a, b)];
}

/** Cuántos tramos rojos caben a la vez en el variómetro. Ver `Franja`. */
export const TRAMOS_ROJOS = 2;

/** El variómetro: una franja al borde de la cinta de altitud. */
function variometro(
  x: number,
  y: number,
  w: number,
  h: number,
  c: Cuadro,
): string {
  let marcas = "";
  for (let i = -2; i <= 2; i++) {
    const yy = h / 2 - (i / 2) * (h / 2 - 10);
    marcas += `<line x1="0" y1="${yy}" x2="${i % 2 === 0 ? 8 : 5}" y2="${yy}" class="cr__marca" />`;
  }
  return `
    <g data-explica="variometro" data-explica-fondo transform="translate(${x} ${y})">
      <rect width="${w}" height="${h}" rx="3" class="cr__ventana" />
      ${marcas}
      <text x="${w / 2}" y="11" ${MARCA_ROTULO} class="cr__rotulo cr__rotulo--menudo" text-anchor="middle">VS</text>
      <text x="${w / 2}" y="${h - 4}" ${MARCA_CIFRA} class="cr__rotulo cr__rotulo--menudo" text-anchor="middle">${Math.round(c.vsiMax / 1000)}</text>
      <!--
        **La marca del ritmo**: a cuántos pies por minuto hay que bajar para
        seguir la senda con la velocidad sobre el suelo de ahora —los
        setecientos de una final a ciento treinta y cinco nudos—. Magenta,
        que es lo que se quiere, y con la misma escala que la aguja: se baja
        hasta que la aguja llegue a ella. Es el ritmo requerido de las
        pantallas de vuelo con perfil vertical. Ver Tablero.senda.
      -->
      <!--
        **La franja del RA**: rojo lo que no se puede volar y verde a donde
        llevar la aguja, pegadas al borde de dentro y debajo de la aguja,
        mientras el TCAS pide maniobra. Ver Tablero.franjaDelRa y flight/tcas.ts.
      -->
      <g data-cristal="vsi-ra" data-ampl="${h / 2 - 10}" data-max="${c.vsiMax}"
         data-medio="${h / 2}" visibility="hidden">
        ${Array.from(
          { length: TRAMOS_ROJOS },
          (_, i) =>
            `<rect data-cristal="vsi-rojo-${i}" class="cr__ra-rojo" x="${w - 7}" width="7" y="0" height="0" />`,
        ).join("")}
        <rect data-cristal="vsi-verde" class="cr__ra-verde" x="${w - 7}" width="7" y="0" height="0" />
      </g>
      <g data-cristal="vsi-objetivo" data-nombra="ritmo" data-ampl="${h / 2 - 10}" data-max="${c.vsiMax}"
         visibility="hidden">
        <path class="cr__bug" d="M0 ${h / 2 - 5} l8 5 l-8 5 Z" />
      </g>
      <g data-cristal="vsi" data-ampl="${h / 2 - 10}" data-max="${c.vsiMax}">
        <path class="cr__aguja-vsi" d="M0 ${h / 2} l${w} 0" />
      </g>
    </g>
  `;
}

/** La cinta de rumbo al pie del horizonte: treinta y cinco grados a cada lado. */
function cintaDeRumbo(
  x: number,
  y: number,
  w: number,
  h: number,
  yo: string,
): string {
  let tira = "";
  for (let g = 0; g <= 720; g += 5) {
    const xx = g * POR_GRADO;
    const larga = g % 10 === 0;
    tira += `<line x1="${xx}" y1="0" x2="${xx}" y2="${larga ? 9 : 5}" class="cr__marca" />`;
    if (g % 30 === 0) {
      tira += `<text x="${xx}" y="${h - 10}" ${MARCA_CIFRA} class="cr__cifra" text-anchor="middle">${((g % 360) / 10).toFixed(0).padStart(2, "0")}</text>`;
    }
  }
  return `
    <g data-explica="rumbo" data-explica-fondo transform="translate(${x} ${y})">
      <rect width="${w}" height="${h}" rx="3" class="cr__ventana" />
      <clipPath id="${yo}-hdg"><rect width="${w}" height="${h}" /></clipPath>
      <g clip-path="url(#${yo}-hdg)">
        <g data-tira="hdg" data-medio="${w / 2}" data-porunidad="${POR_GRADO}"
             transform="translate(${w / 2} 0)">
          ${tira}
          <g data-bug="hdg"><path class="cr__bug" d="M-7 0 l14 0 l0 7 l-7 -5 l-7 5 Z" /></g>
        </g>
      </g>
      <path ${MARCA_CIFRA} class="cr__caja" d="M${w / 2 - 26} 0 l52 0 l0 20 l-52 0 Z" />
      <text data-cristal="hdg" x="${w / 2}" y="${15}" ${MARCA_CIFRA} class="cr__valor" text-anchor="middle"></text>
      <path class="cr__fe" d="M${w / 2} 0 l0 ${h}" />
    </g>
  `;
}

/**
 * El mundo debajo de la rosa: la pista, el eje de entrada y los otros aviones.
 *
 * **Estaba solo en las pantallas de la cabina.** Se hizo mirando una captura
 * de cabina y ahí se quedó, mientras el cuadro plano —el que se ve desde
 * fuera, que es desde donde se vuela la mayor parte del tiempo— seguía con la
 * brújula sobre el fondo vacío. Dicho al llegar a Lanzarote: «no veo la
 * pista». Es el mismo error de siempre, arreglar la superficie que uno tiene
 * delante; ver `familia.ts` y el porqué de que las reglas vivan fuera.
 *
 * Aquí se dibuja el hueco con sus piezas quietas, y `Tablero.carta` las mueve.
 * Las cuentas son las de `ui/carta.ts`, las mismas que usa la cabina: el
 * dibujo puede ser distinto —SVG y lienzo— pero **dónde va cada cosa, no**.
 *
 * Va **encima de la rosa y debajo del avión**. Puesta debajo de la rosa —que
 * es donde parece que debe ir, porque el mapa es el fondo— no se veía nada: el
 * disco de la rosa es opaco y se la comía entera. En el lienzo de la cabina no
 * pasaba porque allí el disco va al treinta y cinco por ciento, y ése es
 * exactamente el tipo de diferencia que hace que dos superficies que deberían
 * enseñar lo mismo enseñen cosas distintas.
 */
function carta(cx: number, cy: number, r: number): string {
  const recorte = nuevoNombre();
  // Un recorte al círculo de la rosa: una pista que asome por fuera deja de
  // ser una carta y pasa a ser una mancha.
  /*
   * **Cada tráfico, con las piezas de un símbolo de TCAS**: el rombo —hueco o
   * lleno—, el círculo del aviso, el cuadrado rojo de la maniobra, la altura
   * relativa y la flecha de si sube o baja. Todas quietas; `Tablero.laCarta` enciende las que tocan.
   * Son las formas de la figura 2 del folleto de la FAA, que son las de
   * cualquier cabina: quien las aprenda aquí las va a reconocer allí.
   *
   * La altura lleva la marca de cifra, como el resto de números de la carta:
   * «+05» se lee como un número antes de saber leer. Ver `esCifra`.
   */
  const rombos = Array.from(
    { length: CUANTOS_OTROS },
    (_, i) => `
      <g data-carta="otro-${i}" data-explica="tcas" data-nombra="trafico" class="cr__trafico" visibility="hidden">
        <path data-tcas="rombo" class="cr__rombo" d="M0 -6 L6 0 L0 6 L-6 0 Z" />
        <circle data-tcas="circulo" class="cr__ta" r="5.5" visibility="hidden" />
        <rect data-tcas="cuadrado" class="cr__ra" x="-5.5" y="-5.5" width="11" height="11"
              visibility="hidden" />
        <text data-tcas="altura" x="0" y="-10" ${MARCA_CIFRA}
              class="cr__tcas-altura" text-anchor="middle"></text>
        <path data-tcas="flecha" class="cr__tcas-flecha" visibility="hidden"
              d="M10 5 L10 -4 M7 -1 L10 -5 L13 -1" />
      </g>`,
  ).join("");
  const fijos = Array.from(
    { length: CUANTOS_FIJOS },
    (_, i) => `
      <g data-carta="fijo-${i}" class="cr__fijo" visibility="hidden">
        <path d="M0 -6 L1.9 -1.9 L6 0 L1.9 1.9 L0 6 L-1.9 1.9 L-6 0 L-1.9 -1.9 Z" />
        <text data-carta="fijo-nombre" x="8" y="13" ${MARCA_ROTULO}
              class="cr__fijo-nombre"></text>
        <!-- Y en el umbral, su cota: «ELEV 108 FT». Ver cotaEscrita en ui/carta.ts. -->
        <text data-carta="fijo-cota" x="8" y="25" ${MARCA_ROTULO}
              class="cr__fijo-nombre cr__fijo-cota"></text>
      </g>`,
  ).join("");
  return `
    <!--
      **El recorte, en el sitio del grupo y no en el de la pantalla.**

      Un recorte se aplica en el espacio del elemento que lo usa, y ese
      grupo ya va trasladado al centro de la rosa: con el círculo escrito en
      coordenadas de pantalla acababa al doble de distancia, o sea fuera, y
      recortaba la carta **entera**. Se veía como si no se dibujara nada, que
      es la peor forma de fallar: todo correcto en el árbol y negro en la
      pantalla.
    -->
    <clipPath id="${recorte}"><circle cx="0" cy="0" r="${r}" /></clipPath>
    <g data-carta="grupo" data-radio="${r}" transform="translate(${cx} ${cy})" clip-path="url(#${recorte})">
      <!-- El relieve del avisador de terreno, el fondo de todo. Ver relieveEnLaCarta en ui/carta.ts. -->
      <g data-carta="relieve" shape-rendering="crispEdges"></g>
      <!--
        El radar meteorológico, debajo de todo lo demás: la tormenta es el
        fondo sobre el que se decide, y la pista y los tráficos tienen que
        verse encima. Un radar que tapa la pista deja de ser un instrumento de
        decidir. Ver flight/tormentas.ts.
      -->
      <g data-carta="radar"></g>
      <!--
        Las zonas prohibidas, restringidas y peligrosas: el contorno con su
        rayado por dentro y su nombre, como en la carta (H222). Encima del
        radar y debajo de la pista, el plan y los tráficos.
      -->
      <g data-carta="zonas"></g>
      <line data-carta="eje" class="cr__eje" visibility="hidden" />
      <line data-carta="pista" class="cr__pista" visibility="hidden" />
      <!--
        **El plan de vuelo**: la línea magenta de punto en punto, cada punto
        con la estrella de cuatro puntas de las cartas y su nombre, y el
        círculo del punto de descenso con su «T/D». Debajo de los tráficos,
        que son los que avisan. Las piezas están quietas; las coloca
        Tablero.laCarta con las cuentas de ui/carta.ts.
      -->
      <path data-carta="plan" class="cr__plan" visibility="hidden" d="M0 0" />
      <!--
        **Y su rótulo, que se lea.** Iba en letra de once, la de los nombres
        de los puntos, y a tamaño real era una mancha verde al lado del
        círculo: «no se lee». Más grande, en negrita y con un filo oscuro que
        lo despega de la línea magenta que suele tener debajo.
      -->
      <g data-carta="td" data-explica="td" class="cr__td" visibility="hidden">
        <circle r="7" />
        <path d="M-4 -2.2 h3.4 l4.6 4.6" />
        <text x="11" y="-8" ${MARCA_ROTULO} class="cr__td-rotulo">T/D</text>
      </g>
      <!--
        Y el **T/C**, donde se acaba de subir: el mismo círculo verde con la
        raya hacia arriba. Solo lo lleva la pantalla de navegación de los
        reactores, que es la que lo pinta de verdad. Ver puntoDeSubida en flight/ruta.ts.
      -->
      <!--
        **El arco verde**: dónde se llega a la altitud de la ventanilla con el
        ritmo de ahora, el «altitude range arc» de la pantalla de navegación de
        Boeing. Delante del avión y en verde. Si cae antes de la pista, se llega
        abajo con sitio; si cae después, no da. Lo coloca Tablero.laCarta.
      -->
      <path data-carta="arco" data-explica="arco" class="cr__arco-altitud" visibility="hidden" d="M0 0" />
      <g data-carta="tc" data-explica="tc" class="cr__td" visibility="hidden">
        <circle r="7" />
        <path d="M-4 2.2 h3.4 l4.6 -4.6" />
        <text x="11" y="-8" ${MARCA_ROTULO} class="cr__td-rotulo">T/C</text>
      </g>
      ${fijos}
      ${rombos}
      <!--
        **El aeropuerto de destino.**

        Un círculo con una barra dentro, que es el símbolo de aeródromo de
        cualquier carta del mundo: el círculo es el campo y la barra, la pista.
        Quien lo aprenda aquí lo va a reconocer en una carta de verdad, que es
        la prueba de la regla 4.

        Y cuando todavía cae fuera del alcance de la carta, el mismo símbolo se
        pega al borde con una punta de flecha: el sitio no se ve, pero se sabe
        por dónde cae. Ver Dibujo.destino en ui/carta.ts.
      -->
      <!--
        **El alternativo, debajo del destino y en cian.**

        El mismo símbolo de aeródromo —es un aeródromo— en el color de lo
        que está preparado y no activo, y con su indicativo al lado. Va antes
        que el destino para que, si los dos caen juntos en el borde, el que se
        vea entero sea el destino.
      -->
      <g data-carta="alterno" class="cr__alterno" visibility="hidden">
        <circle cx="0" cy="0" r="6" />
        <line x1="-3.8" y1="0" x2="3.8" y2="0" />
        <!-- A la izquierda del símbolo, y el del destino a la derecha: los
             dos suelen caer juntos en el borde, y con los dos rótulos del
             mismo lado se montaban uno encima del otro. -->
        <text data-carta="alterno-oaci" x="-9" y="4" ${MARCA_ROTULO}
              class="cr__oaci cr__oaci--alterno" text-anchor="end"></text>
      </g>
      <!--
        Y el destino lleva al lado su indicativo, que es como se rotula un
        aeródromo en una carta de verdad: con sus cuatro letras.
      -->
      <g data-carta="destino" class="cr__destino" visibility="hidden">
        <circle cx="0" cy="0" r="7" />
        <line x1="-4.5" y1="0" x2="4.5" y2="0" />
        <path data-carta="destino-punta" d="M0 -13 L5 -7 L-5 -7 Z"
              visibility="hidden" />
        <text data-carta="destino-oaci" x="10" y="4" ${MARCA_ROTULO}
              class="cr__oaci"></text>
      </g>
    </g>
    <!--
      La cifra del rango lleva «NM» pegado, así que es rótulo y no cifra: lo
      que hay que saber leer para entenderla es la palabra. Misma regla que
      «2.3 NM» y «GS 108»; ver esCifra en familia.ts. En el primer peldaño los
      anillos se quedan sin número, que es lo que toca — ahí la carta son
      formas y la pista es la barra blanca.
    -->
    <text data-cristal="rango" x="${cx + r - 4}" y="${cy + r + 14}"
          ${MARCA_ROTULO} class="cr__rotulo cr__rotulo--menudo" text-anchor="end"></text>
    <!--
      Y las millas que faltan para el destino, en la esquina de enfrente del
      rango. Con «NM» pegado, que es lo que la hace legible: el rótulo es la
      palabra, no la cifra.
    -->
    <text data-cristal="millas-destino" x="${cx - r + 4}" y="${cy + r + 14}"
          ${MARCA_ROTULO} class="cr__rotulo cr__rotulo--menudo"></text>
    <!--
      **TA ONLY**, en la esquina de abajo a la izquierda y en cian, que es
      donde y como lo escribe la pantalla de navegación de un avión de línea
      cuando el TCAS está en ese modo: en el punto de espera, antes de pasarlo
      a TA/RA al entrar en la pista. Ver flight/tcas.ts.
    -->
    <text data-carta="solo-ta" data-explica="tcas" x="${cx - r + 4}" y="${cy + r}" ${MARCA_ROTULO}
          class="cr__rotulo cr__rotulo--menudo cr__solo-ta" visibility="hidden">TA ONLY</text>
    <!--
      Y en tierra, la GS de rodar en la esquina, debajo del viento: del tamaño
      de los rótulos de esa esquina y fuera de la rosa. Ver rodajeEnTierra.
    -->
    ${rodajeEnTierra(10, 30)}`;
}

/**
 * **La velocidad sobre el suelo, en tierra: el dibujo de rodar, la barra con
 * su marca y, desde que se leen números, la cifra.**
 *
 * «La velocidad en la pista debería marcarla también el cuadro, en lugar de
 * ponerme velocidades y altitudes que no necesito usar.» Rodando, un piloto
 * mira la GS de la pantalla de navegación: la cinta de velocidad no sirve en
 * tierra —la de un Airbus empieza en treinta nudos— y en la pantalla de vuelo
 * no hay marca de rodaje. Y la escribe arriba a la izquierda, en pequeño:
 * «GS 15», que es donde va aquí.
 *
 * Iba en una caja de ciento treinta por sesenta, con la barra gorda en medio,
 * y pisaba la rosa: «¿qué es esa barra verde en el radar? Eso es nuevo», y
 * «se ve brusca ahí; tapa un trocito de la circunferencia del radar». Ahora es
 * una fila del alto de los rótulos de la esquina, sin caja, y con lo que le
 * faltaba para entenderse sola:
 *
 * - **El dibujo de rodar**: el avión con sus ruedas en el suelo. Dice «esto es
 *   de rodar» sin leer, y se va al despegar con la barra entera.
 * - **La marca magenta** —el color de lo que se quiere, como la marca de la
 *   cinta— de hasta dónde llenarla: la velocidad que toca en el tramo, que
 *   baja antes de una curva y cambia en la boca de la salida. Ver
 *   `barraDeRodaje` en `flight/velocidades-en-tierra.ts`.
 * - **El color**: verde a lo que toca, ámbar si se llega rápido a una curva o
 *   a la salida. Es el mismo veredicto que la raya del suelo y que «frená».
 *
 * Y crece con la escalera, como todo aviso: el dibujo y la barra en los cuatro
 * peldaños, y la cifra con su «GS» desde el tercero, que es donde entran los
 * números. Ver `flight/escalera.ts`. La pone y la quita `Tablero.rodaje`.
 *
 * Lleva un nombre estable, `data-explica="gs-rodaje"`, para quien le ponga
 * su explicación al tocarla.
 */
export const ANCHO_DEL_RODAJE = 150;
export const ALTO_DEL_RODAJE = 20;

/** Desde qué peldaño lleva la GS su cifra. Ver `flight/escalera.ts`. */
const CIFRA_DE_RODAJE_DESDE = CIFRAS_DE_AVISO_DESDE;

/**
 * **El avión en el suelo, de lado**: el fuselaje con su deriva, las dos patas
 * y las ruedas pisando la raya del suelo. En una caja de 24 por 20, y en
 * datos y no en SVG para que la pantalla de la cabina, que pinta en lienzo,
 * dibuje el mismo: ver `pintarRodaje` en `world/pantallas-cabina.ts`.
 */
export const RODAR = {
  /** El fuselaje y la deriva, relleno. */
  cuerpo: "M1.5 4.5 h3 l2.6 4.6 h11.4 q3.6 0 3.6 2 q0 1.8 -3.6 1.8 h-15.4 z",
  /** Las patas y el suelo, en trazo. */
  trazos: "M8.5 13 v3 M17.5 13 v3 M0 19.2 h24",
  /** Las ruedas: centro y radio. */
  ruedas: [
    [8.5, 16.6],
    [17.5, 16.6],
  ] as const,
  radio: 1.8,
} as const;

const DIBUJO_DE_RODAR = `
  <path d="${RODAR.cuerpo}" />
  <path d="${RODAR.trazos}" class="cr__rodaje-pata" />
  ${RODAR.ruedas.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="${RODAR.radio}" />`).join("")}`;

export function rodajeEnTierra(
  x: number,
  y: number,
  ancho: number = ANCHO_DEL_RODAJE,
): string {
  const alto = ALTO_DEL_RODAJE;
  /*
   * **Dos barras, y se ve una**: con la cifra, detrás de ella; sin la cifra
   * —los dos peldaños de abajo—, desde el dibujo, que ahí es todo lo que hay
   * que mirar. Fina las dos: es un instrumento de esquina, no un cartel.
   */
  const grueso = 6;
  const barra = (x0: number, cuando: string) => {
    const largo = ancho - x0;
    return `
      <g transform="translate(${x0} ${(alto - grueso) / 2})" ${cuando}>
        <rect width="${largo}" height="${grueso}" rx="3" class="cr__rodaje-carril" />
        <rect data-cristal="rodaje-relleno" data-ancho="${largo}" width="0"
              height="${grueso}" rx="3" class="cr__rodaje-relleno" />
        <g data-cristal="rodaje-marca" data-ancho="${largo}">
          <rect x="-1.25" y="-4" width="2.5" height="${grueso + 8}" class="cr__rodaje-marca" />
          <path d="M-4 -7 h8 l-4 4 z" class="cr__rodaje-marca" />
        </g>
      </g>`;
  };
  return `
    <g data-cristal="rodaje" data-explica="gs-rodaje" transform="translate(${x} ${y})"
       visibility="hidden">
      <g class="cr__rodaje-dibujo">${DIBUJO_DE_RODAR}</g>
      <text x="30" y="15" ${MARCA_ROTULO} class="cr__rotulo">GS</text>
      <text data-cristal="rodaje-cifra" x="78" y="16"
            data-desde="${CIFRA_DE_RODAJE_DESDE}" class="cr__rodaje-cifra"
            text-anchor="end"></text>
      ${barra(86, `data-desde="${CIFRA_DE_RODAJE_DESDE}"`)}
      ${barra(32, `data-hasta="${CIFRA_DE_RODAJE_DESDE - 1}"`)}
    </g>`;
}

/**
 * Cuántos tráficos caben en la carta.
 *
 * Ocho, y no los cuatro de la radio: la carta ya no enseña a los que hablan
 * por la frecuencia, sino a los que ve el TCAS —los del circuito, los de la
 * ruta y el turbohélice que se cruza—. Y van ordenados por lo que importan,
 * así que si sobran se quedan fuera los que menos. Ver `Dibujo.otros`.
 */
export const CUANTOS_OTROS = 8;

/**
 * Cuántos puntos del plan caben en la carta.
 *
 * Diez: una salida de dos, una aproximación de cuatro y el umbral son siete,
 * y lo que no quepa es lo más lejano, que a esa distancia está fuera del
 * disco. Ver `Dibujo.ruta`.
 */
export const CUANTOS_FIJOS = 10;

/**
 * La rosa de rumbo. Gira la carta, no el avión: lo que se mueve es el mundo.
 *
 * @param conAvion si lleva el avioncito fijo en el centro (la del horizonte) o
 *                 no (la de navegación, que lo lleva abajo).
 * @param helicoptero si lo que va en el centro es un helicóptero: ver `SIMBOLO`.
 */
export function rosaDeRumbo(
  cx: number,
  cy: number,
  r: number,
  conAvion: boolean,
  helicoptero = false,
): string {
  let carta = `<circle cx="0" cy="0" r="${r}" class="cr__rosa" />`;
  for (let g = 0; g < 360; g += 5) {
    const a = (g * Math.PI) / 180;
    const larga = g % 10 === 0;
    const r1 = r - (larga ? 10 : 6);
    carta += `<line x1="${Math.sin(a) * r1}" y1="${-Math.cos(a) * r1}" x2="${Math.sin(a) * r}" y2="${-Math.cos(a) * r}" class="cr__marca" />`;
    if (g % 30 === 0) {
      const letra =
        g === 0
          ? "N"
          : g === 90
            ? "E"
            : g === 180
              ? "S"
              : g === 270
                ? "W"
                : String(g / 10);
      /*
       * **Y cada cifra de canto, mirando hacia fuera**, como en la rosa de
       * cualquier pantalla de navegación o de un HSI: la de arriba —la que se
       * lee contra la línea de fe— siempre derecha. Iban todas con la misma
       * inclinación, la del norte, así que volando al sur la de arriba salía
       * cabeza abajo: en la final de La Palma, «S», «12» y «21» del revés.
       */
      const lx = Math.sin(a) * (r - 22);
      const ly = -Math.cos(a) * (r - 22);
      carta += `<text x="${lx}" y="${ly + 5}" transform="rotate(${g} ${lx} ${ly})" ${marca(letra)} class="cr__cifra" text-anchor="middle">${letra}</text>`;
    }
  }
  return `
    <g ${conAvion ? 'data-explica="rumbo" data-explica-fondo ' : ""}transform="translate(${cx} ${cy})">
      <circle cx="0" cy="0" r="${r + 3}" class="cr__rosa-caja" />
      <g data-cristal="rosa" data-radio="${r}">${carta}
        <g data-bug="rosa"><path class="cr__bug" d="M0 ${-r} l-6 -9 l12 0 Z" /></g>
      </g>
      <path class="cr__fe" d="M0 ${-r - 4} l0 10" />
      ${conAvion ? `<path class="cr__simbolo" d="${helicoptero ? SIMBOLO.helicoptero : SIMBOLO.avion}" />` : ""}
      ${conAvion ? GPS_EN_EL_HSI : ""}
    </g>
  `;
}

/**
 * **Lo que el G1000 escribe del GPS junto al avioncito del HSI**: «LOI» sin
 * integridad y «DR» sin posición, en ámbar, arriba a la derecha del avión
 * (G1000 *Pilot's Guide*, tabla 2-3 y «Dead Reckoning»). Solo en la rosa del
 * horizonte, que es el HSI del de cristal; nace escondido y lo enciende
 * `Tablero.elGps`. Ver `anuncioDelGps` en `flight/gps-con-apagones.ts`.
 */
const GPS_EN_EL_HSI = `<text data-cristal="gps-hsi" x="14" y="-9" ${MARCA_ROTULO} class="cr__gps" visibility="hidden"></text>`;

// ── La pantalla de navegación ─────────────────────────────────────────

/** Lo que mide la barra de lo que falta del tramo, px. */
export const BARRA_DEL_TRAMO = 64;

/**
 * **Lo que va fijo en el centro de la rosa: el propio aparato visto desde arriba.**
 * Un avión, o un helicóptero —el disco del rotor, el fuselaje y el rotor de cola—,
 * como en la pantalla de cualquier helicóptero. Con el Super Puma salía un avioncito
 * («¿qué sentido tiene dibujar un avión en los cuadros de mandos si es un
 * helicóptero?»).
 */
export const SIMBOLO = {
  avion: "M0 -12 l0 24 M-10 4 l20 0 M-5 12 l10 0",
  helicoptero: "M-9 -3 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M0 -9 l0 21 M-3.5 12 l7 0",
} as const;

/** La rosa grande, la ruta en magenta y el viento en cian. */
export function pantallaDeNavegacion(ancho: number, alto: number, helicoptero = false): string {
  const cx = ancho / 2;
  const cy = alto * 0.54;
  /*
   * La rosa cabe **entera**, con su corona de cifras dentro de la pantalla.
   * Puesta a ojo se salía por abajo y pisaba la chapa del avión, que es la
   * clase de cosa que solo se ve mirando: el reparto seguía cuadrando.
   */
  const r = Math.min(ancho / 2 - 34, cy - 30, alto - cy - 30);
  let arcos = "";
  for (const f of [0.5, 0.75]) {
    arcos += `<circle cx="${cx}" cy="${cy}" r="${r * f}" class="cr__arco-rango" />`;
  }
  return `
    <rect data-fondo="nd" data-explica="carta" data-explica-fondo data-nombra="carta" width="${ancho}" height="${alto}" rx="6" fill="${PALETA.pantalla}" />
    ${arcos}
    ${rosaDeRumbo(cx, cy, r, false, helicoptero)}
    ${carta(cx, cy, r)}
    <g data-cristal="ruta" transform="translate(${cx} ${cy})">
      <path class="cr__ruta" d="M0 0 l0 0" />
    </g>
    <path class="cr__simbolo" transform="translate(${cx} ${cy}) scale(1.15)"
          d="${helicoptero ? SIMBOLO.helicoptero : SIMBOLO.avion}" />
    <!--
      **«DR» encima del avioncito**, en ámbar, como lo escribe el G1000 sin
      posición del GPS: el mapa sigue, y el avión que se ve es una estima. Lo
      enciende Tablero.elGps; ver anuncioDelGps en flight/gps-con-apagones.ts.
    -->
    <text data-cristal="gps-carta" x="${cx}" y="${cy + 5}" ${MARCA_ROTULO}
          class="cr__gps cr__gps--carta" text-anchor="middle" visibility="hidden">DR</text>
    <!--
      **La radio, encima de la carta**: la aguja del ADF y el CDI del VOR
      sobre la rosa, como en la pantalla de navegación de verdad, y la NAV y
      el ADF en las esquinas de abajo. Ver ui/radio-en-la-rosa.ts.
    -->
    ${radioEnLaRosaSvg(cx, cy, r, ancho)}
    <text data-cristal="nd-rumbo" x="${cx}" y="22" ${MARCA_CIFRA} class="cr__valor" text-anchor="middle"></text>
    <text x="${cx}" y="36" ${MARCA_ROTULO} class="cr__rotulo" text-anchor="middle">HDG</text>
    <text data-cristal="viento" x="12" y="22" ${MARCA_CIFRA} class="cr__aux"></text>
    <text data-cristal="distancia" x="${ancho - 12}" y="22" ${MARCA_ROTULO} class="cr__aux" text-anchor="end"></text>
    <!--
      Y debajo, **la hora de llegada al punto**, como la escribe una pantalla
      de navegación de línea: «1432.5z», en tiempo universal. Solo en el
      peldaño de cabina, que es donde se vuela con la cabina de verdad.
    -->
    <text data-cristal="eta" x="${ancho - 12}" y="38" data-desde="4" class="cr__aux cr__eta" text-anchor="end"></text>
    <!--
      **Y el nivel del plan**, que no se veía en ningún sitio: «no sé a qué
      altitud debo volar, ¿me lo dicen los instrumentos? ¿La carta?». En
      magenta, que es lo que se quiere, con su «CRZ» como en el ordenador de
      vuelo. Ver cruceroDelPlan en flight/ruta.ts.
    -->
    <text data-cristal="crz" x="${ancho - 12}" y="54" ${MARCA_ROTULO} class="cr__crz" text-anchor="end"></text>
    <!--
      **La cifra del anillo de en medio**: la mitad del rango, junto al
      anillo, como la escribe una pantalla de navegación. Es la que dice que
      la carta cambió de escala sin leer «NM»: el anillo es el dibujo y el
      número lo acompaña. Ver rangoConMemoria en ui/carta.ts.
    -->
    <text data-carta="anillo" x="${cx - r * 0.5 + 4}" y="${cy - 4}" ${MARCA_CIFRA}
          class="cr__anillo"></text>
    <!--
      **Y lo que falta del tramo, sin leer**: la estrella del punto al que se
      va y una barra magenta que se vacía según se llega a él y se llena al
      pasarlo. Es lo que dice que el punto se acerca en los peldaños que no
      leen sus millas. Ver Dibujo.ruta.falta en ui/carta.ts.
    -->
    <g data-carta="falta" class="cr__falta" visibility="hidden"
       transform="translate(${ancho - 12 - BARRA_DEL_TRAMO - 16} 66)">
      <rect width="${BARRA_DEL_TRAMO}" height="7" rx="3.5" class="cr__falta-carril" />
      <rect data-carta="falta-relleno" data-ancho="${BARRA_DEL_TRAMO}" width="0"
            height="7" rx="3.5" class="cr__falta-relleno" />
      <path transform="translate(${BARRA_DEL_TRAMO + 10} 3.5)"
            d="M0 -6 L1.9 -1.9 L6 0 L1.9 1.9 L0 6 L-1.9 1.9 L-6 0 L-1.9 -1.9 Z" />
    </g>
  `;
}

/**
 * El depósito: cuánto queda y dónde empieza la reserva.
 *
 * Pedido jugando —«se echa de menos un indicador de combustible»— y es el
 * único instrumento del cuadro que cuenta hacia atrás, así que se dibuja como
 * lo que es: **un depósito que se vacía**. La barra se acorta, y eso se
 * entiende a los cuatro años sin una palabra encima, que es la regla de la
 * casa.
 *
 * Lo que enseña no es «queda poco»: es **la reserva**. La franja ámbar del
 * fondo está pintada donde empiezan los cuarenta y cinco minutos de ley, y no
 * se mueve. Ver bajar la barra hacia una raya que estaba ahí desde el
 * principio es la lección entera —se decide antes, con margen— y es lo
 * contrario de un aviso que salta cuando ya no hay nada que decidir.
 *
 * La franja se coloca desde fuera porque no es un porcentaje: son los kilos
 * que este avión concreto necesita para volar cuarenta y cinco minutos, y eso
 * depende de su motor. Ver `reservaEnKilos`.
 */
export function reglaDeCombustible(
  x: number,
  y: number,
  w: number,
  h: number,
): string {
  const tumbada = w > h;
  const largo = tumbada ? w : h;
  /*
   * La barra crece desde el borde por el que se vacía: por la izquierda si
   * está tumbada y **desde abajo** si está de pie. Un depósito de pie que se
   * vaciara por abajo dejando el líquido arriba no se parecería a nada.
   */
  const fondo = tumbada
    ? `<rect data-combustible="reserva" x="0" y="0" width="0" height="${h}" />`
    : `<rect data-combustible="reserva" x="0" y="${h}" width="${w}" height="0" />`;
  const barra = tumbada
    ? `<rect data-combustible="barra" x="0" y="0" width="0" height="${h}" />`
    : `<rect data-combustible="barra" x="0" y="${h}" width="${w}" height="0" />`;
  /*
   * **Y la raya, encima de todo.**
   *
   * La franja sola no basta: mientras sobre combustible la barra la tapa
   * entera, y una meta que solo se ve cuando ya llegaste no es una meta. La
   * raya se ve desde el primer segundo, sobresale un poco por los dos lados
   * —como la marca roja de un manómetro— y es la que convierte el
   * instrumento en una cuenta atrás con final escrito.
   */
  const raya = tumbada
    ? `<line data-combustible="raya" x1="0" y1="-3" x2="0" y2="${h + 3}" />`
    : `<line data-combustible="raya" x1="-3" y1="${h}" x2="${w + 3}" y2="${h}" />`;
  /*
   * **Y donde irá FUEL, el surtidor**, mientras no se lee. Sin él, en los dos
   * primeros peldaños quedaban los kilos solos al lado de la barra: «4044»
   * sin decir de qué. Ver `MARCA_HASTA_LETRAS`.
   */
  const lado = 18;
  const icono = tumbada
    ? { x: -10 - lado, y: h / 2 - lado / 2 }
    : { x: w / 2 - lado / 2, y: -lado - 6 };
  return `
    <g data-cristal="combustible" data-explica="combustible" data-largo="${largo}" data-tumbada="${tumbada ? 1 : 0}">
      <g transform="translate(${x} ${y})">
        <text x="${tumbada ? -10 : w / 2}" y="${tumbada ? h - 8 : -8}"
              ${MARCA_ROTULO} class="cr__rotulo"
              text-anchor="${tumbada ? "end" : "middle"}">FUEL</text>
        <svg ${MARCA_HASTA_LETRAS} class="cr__icono" x="${icono.x}" y="${icono.y}"
             width="${lado}" height="${lado}" viewBox="0 0 24 24">${surtidorSvg()}</svg>
        <rect width="${w}" height="${h}" rx="2" class="cr__ventana" />
        <g class="cr__reserva">${fondo}</g>
        <g class="cr__deposito">${barra}</g>
        <g class="cr__reserva-raya">${raya}</g>
        <!--
          La cifra y la unidad por separado, como en la cabina: la cifra es la
          medida y sale desde el primer peldaño; «KG» es una palabra y espera a
          las letras. Juntas, el primer peldaño enseñaba una palabra en inglés.
        -->
        <text data-combustible="cifra"
              x="${tumbada ? w - 24 : w / 2}" y="${tumbada ? -6 : h + 16}"
              ${MARCA_CIFRA} class="cr__aux"
              text-anchor="${tumbada ? "end" : "middle"}"></text>
        <text x="${tumbada ? w : w / 2}" y="${tumbada ? -6 : h + 30}"
              ${MARCA_ROTULO} class="cr__rotulo"
              text-anchor="${tumbada ? "end" : "middle"}">KG</text>
      </g>
    </g>
  `;
}

// ── La pantalla de motores ────────────────────────────────────────────

/**
 * El EICAS: una aguja por motor, los flaps y el tren.
 *
 * **Los instrumentos de motor tienen que ser aburridos.** Verdes y quietos el
 * noventa y nueve por ciento del tiempo; solo hablan cuando algo se sale de
 * rango. Esa quietud es lo que separa una cabina de línea de una máquina
 * recreativa, y es la razón de que aquí no parpadee nada porque sí.
 */
export function pantallaDeMotores(
  ancho: number,
  alto: number,
  c: Cuadro,
  a: AircraftConfig,
): string {
  const n = c.motores;
  /*
   * Las agujas ocupan la pantalla, y no una franja arriba con medio EICAS en
   * negro debajo. **Esto es la firma del avión**: cuatro columnas de N1 es al
   * grande lo que la joroba al fuselaje, y con cuatro agujas de estampilla no
   * se le nota nada.
   */
  const hueco = ancho - 24;
  const paso = hueco / n;
  const r = Math.min(paso / 2 - 5, 66);
  const cy = 34 + r;
  let diales = "";
  for (let i = 0; i < n; i++) {
    diales += dialDeMotor(12 + paso * (i + 0.5), cy, r, i);
  }
  /*
   * Los flaps ocupan el ancho de abajo en vez de una columna estrecha a un
   * lado: así las agujas se quedan con la pantalla entera —que es lo que hace
   * que cuatro columnas de N1 se vean como cuatro columnas de N1— y la regla
   * se lee del tirón, como la palanca que representa.
   */
  const patas = patasDe(a);
  const yTren = alto - 26;
  return `
    <rect data-fondo="eicas" data-explica="motor" data-explica-fondo width="${ancho}" height="${alto}" rx="6" fill="${PALETA.pantalla}" />
    <text x="${ancho / 2}" y="20" ${MARCA_ROTULO} class="cr__rotulo" text-anchor="middle">${c.rotulo}</text>
    ${diales}
    ${mandoDeMotor(12, cy + r + 46, hueco, n)}
    ${aireYCabina(ancho, cy + r + 68)}
    ${reglaDeCombustible(40, alto - 156, ancho - 80, 16)}
    ${c.flaps.length > 1 ? reglaDeFlaps(40, alto - 96, ancho - 80, 26, c.flaps) : ""}
    ${lucesDeTren(14, yTren, patas)}
  `;
}

/**
 * **La temperatura de fuera y la altura de la cabina**, debajo del mando.
 *
 * Las llevaba el EICAS de la cabina —«no veo temperatura exterior, ni
 * presurización de cabina»— y el del cuadro plano no: el mismo avión con dos
 * pantallas de motores distintas. Los rótulos en inglés de cabina, como en la
 * de dentro. Ver `pintarMotores` en `world/pantallas-cabina.ts`.
 */
function aireYCabina(ancho: number, y: number): string {
  return `
    <text x="${ancho * 0.28}" y="${y}" ${MARCA_ROTULO} class="cr__rotulo" text-anchor="end">OAT</text>
    <text data-cristal="oat" x="${ancho * 0.31}" y="${y}" ${MARCA_ROTULO} class="cr__aire"></text>
    <g data-explica="presurizacion">
    <text x="${ancho * 0.72}" y="${y}" ${MARCA_ROTULO} class="cr__rotulo" text-anchor="end">CAB ALT</text>
    <!--
      La altura de la cabina, **con su rótulo y no antes**: salía desde el
      primer peldaño por ser una cifra, y en Guyrami era un «2050» suelto en
      mitad del EICAS que no decía de qué era. La temperatura ya esperaba a
      las letras; ésta, igual. Nunca un número solo.
    -->
    <text data-cristal="cabina" x="${ancho * 0.75}" y="${y}" ${MARCA_ROTULO} class="cr__aire"></text>
    </g>
  `;
}

/**
 * Lo que se le ha **pedido** a cada motor, debajo de lo que está **dando**.
 *
 * Es la lección entera de un reactor en una fila de barras: el mando se mueve
 * al momento y la aguja tarda tres segundos en alcanzarlo. Quien juega lo ve
 * —barra magenta arriba, aguja blanca persiguiéndola— y aprende sin que nadie
 * se lo diga que un avión pesado se vuela adelantándose. En magenta porque en
 * este juego magenta es siempre «lo que quiero».
 */
function mandoDeMotor(x: number, y: number, ancho: number, n: number): string {
  const paso = ancho / n;
  const anchoBarra = Math.min(paso - 18, 74);
  let barras = "";
  for (let i = 0; i < n; i++) {
    const bx = paso * (i + 0.5) - anchoBarra / 2;
    barras += `
      <rect x="${bx}" y="0" width="${anchoBarra}" height="10" rx="2" class="cr__ventana" />
      <rect data-mando-motor="${i}" data-ancho="${anchoBarra}"
            x="${bx}" y="0" width="0" height="10" rx="2" class="cr__mando" />`;
  }
  return `
    <g transform="translate(${x} ${y})">
      <text x="${ancho / 2}" y="-8" ${MARCA_ROTULO} class="cr__rotulo cr__rotulo--menudo"
            text-anchor="middle">MANDO</text>
      ${barras}
    </g>
  `;
}

/**
 * Un dial de motor: arco de doscientos cuarenta grados, aguja blanca, la marca
 * roja del límite, la banda ámbar del último tramo y el bug magenta de la
 * referencia. Debajo, la cifra.
 */
function dialDeMotor(cx: number, cy: number, r: number, i: number): string {
  const RECORRIDO = 240;
  const INICIO = -120;
  const punto = (f: number, rr: number) => {
    const a = ((INICIO + f * RECORRIDO) * Math.PI) / 180;
    return `${cx + Math.sin(a) * rr} ${cy - Math.cos(a) * rr}`;
  };
  const arco = (desde: number, hasta: number, clase: string, rr: number) =>
    `<path class="${clase}" d="M${punto(desde, rr)} A${rr} ${rr} 0 ${(hasta - desde) * RECORRIDO > 180 ? 1 : 0} 1 ${punto(hasta, rr)}" />`;
  let marcas = "";
  for (let k = 0; k <= 10; k++) {
    const rr = k % 5 === 0 ? r - 10 : r - 6;
    marcas += `<line x1="${punto(k / 10, rr).split(" ")[0]}" y1="${punto(k / 10, rr).split(" ")[1]}" x2="${punto(k / 10, r).split(" ")[0]}" y2="${punto(k / 10, r).split(" ")[1]}" class="cr__marca" />`;
  }
  return `
    <g data-motor="${i}">
      <circle cx="${cx}" cy="${cy}" r="${r}" class="cr__dial" />
      ${arco(0, 0.95, "cr__arco cr__arco--verde", r - 3)}
      ${arco(0.95, 1, "cr__arco cr__arco--ambar", r - 3)}
      ${marcas}
      <line class="cr__limite" x1="${punto(1, r - 12).split(" ")[0]}" y1="${punto(1, r - 12).split(" ")[1]}" x2="${punto(1, r + 2).split(" ")[0]}" y2="${punto(1, r + 2).split(" ")[1]}" />
      <g transform="translate(${cx} ${cy})"><g data-motor-bug="${i}"><path class="cr__bug" d="M0 ${-r - 2} l-4 -7 l8 0 Z" /></g></g>
      <g transform="translate(${cx} ${cy})">
        <g data-motor-aguja="${i}">
          <path class="cr__aguja" d="M0 0 L-2.5 ${-r * 0.72} L0 ${-r * 0.82} L2.5 ${-r * 0.72} Z" />
        </g>
      </g>
      <circle cx="${cx}" cy="${cy}" r="3" class="cr__buje" />
      <text data-motor-cifra="${i}" x="${cx}" y="${cy + r + 18}" ${MARCA_CIFRA} class="cr__valor" text-anchor="middle"></text>
      <text x="${cx}" y="${cy + 4}" ${MARCA_CIFRA} class="cr__rotulo" text-anchor="middle">${i + 1}</text>
      ${marcaDeReversa(i, cx, cy + r * 0.84, Math.min(CUERPO_DE_REV, r * 0.3), MARCA_CON_SU_APARATO)}
    </g>
  `;
}

/** El cuerpo de la marca REV donde cabe entero. */
const CUERPO_DE_REV = 18;

/**
 * **La marca REV de un motor**, en su instrumento: apagada, ámbar mientras su
 * pieza se mueve y verde fuera del todo. Es por motor porque lo es en un avión
 * de verdad: con uno parado, la suya no se abre y se ve en cuál.
 */
function marcaDeReversa(
  i: number,
  x: number,
  y: number,
  cuerpo: number,
  desde: string,
): string {
  return `<text data-motor-reversa="${i}" x="${x}" y="${y}" style="font-size:${cuerpo}px"
          ${desde} class="cr__reversa" text-anchor="middle" visibility="hidden">REV</text>`;
}

/**
 * La regla de flaps, con sus detentes y su puntero.
 *
 * En vertical donde hay una columna libre, en horizontal donde hay ancho. Es
 * la misma regla: las muescas de su palanca —cuatro en casi toda la flota,
 * tres en el 1900D— y un puntero que se para en ellas, igual que
 * la palanca de verdad — que no es un mando continuo, es una palanca con
 * topes, y eso se aprende viéndolo.
 *
 * Rotulada con los grados de **este** avión —ver `Cuadro.flaps`—, y con el
 * puntero donde están los flaps y no donde está la palanca: se le ve ir de
 * una muesca a la siguiente mientras salen. Ver `flight/flaps.ts`.
 */
export function reglaDeFlaps(
  x: number,
  y: number,
  w: number,
  h: number,
  grados: readonly number[] = [0, 10, 20, 30],
): string {
  const tumbada = w > h;
  const largo = tumbada ? w : h;
  const ultima = Math.max(1, grados.length - 1);
  /*
   * **Cada muesca donde cae de verdad**, en proporción a sus grados: el
   * veinticinco del bimotor más cerca del cuarenta que del diez. Iban
   * repartidas a partes iguales, y el reloj de la cabina las ponía en otro
   * sitio. Es la escala de `escalaDeFlaps`, la misma en las dos vistas.
   */
  const tope = grados[ultima] || 1;
  let detentes = "";
  for (let k = 0; k <= ultima; k++) {
    const cifra = grados[k] ?? k * 10;
    const d = (cifra / tope) * largo;
    detentes += tumbada
      ? `<line x1="${d}" y1="0" x2="${d}" y2="${h}" class="cr__marca" />` +
        `<text x="${d}" y="${h + 15}" ${MARCA_CIFRA} class="cr__rotulo" text-anchor="middle">${cifra}</text>`
      : `<line x1="0" y1="${d}" x2="${w}" y2="${d}" class="cr__marca" />` +
        `<text x="${w + 5}" y="${d + 4}" ${MARCA_CIFRA} class="cr__rotulo">${cifra}</text>`;
  }
  return `
    <g data-explica="flaps" transform="translate(${x} ${y})">
      <text x="${tumbada ? -10 : w / 2}" y="${tumbada ? h - 8 : -8}"
            ${MARCA_ROTULO} class="cr__rotulo" text-anchor="${tumbada ? "end" : "middle"}">FLAP</text>
      <rect width="${w}" height="${h}" rx="2" class="cr__ventana" />
      ${detentes}
      <g data-cristal="flaps" data-largo="${largo}" data-tumbada="${tumbada ? 1 : 0}">
        <path class="cr__puntero" d="${
          tumbada ? `M0 ${-4} l-6 -9 l12 0 Z` : "M-4 0 l-9 -6 l0 12 Z"
        }" />
      </g>
    </g>
  `;
}

/**
 * Las luces del tren. **Verde solo cuando está abajo y trabado.**
 *
 * Tres estados y no dos, y el de en medio es el que enseña: dentro, moviéndose
 * y fuera. Un tren tarda diez segundos en salir, y una luz verde con el tren a
 * medio camino es la clase de mentira que en un avión de verdad se paga cara.
 * Ver `flight/tren.ts`.
 *
 * Tres luces en toda la flota y **cinco en el grande**: un 747 tiene cinco
 * patas, y quien las cuente va a sonreír. Ese detalle no enseña a volar,
 * enseña a mirar, que es lo anterior.
 */
export function lucesDeTren(x: number, y: number, patas: number): string {
  // Sin patas que meter no hay luces, ni la palabra GEAR sola. Ver `patasDe`.
  if (patas <= 0) return "";
  /*
   * **Ruedas, y no cuadraditos.**
   *
   * Eran tres rectángulos de dieciséis por dieciséis en una esquina, con la
   * palabra «GEAR» al lado y esa palabra solo desde el tercer peldaño. O sea
   * que en los dos peldaños de abajo el indicador del tren era **tres
   * cuadrados grises sin nombre**, y lo que pasó fue exactamente lo que tenía
   * que pasar: «¿en qué parte del panel veo que se está poniendo o quitando?».
   *
   * Una rueda con su llanta se reconoce sin saber leer, que es la regla de
   * toda la casa para el primer peldaño. Y más grandes: esto es una de las
   * tres cosas que hay que mirar antes de tocar el suelo, no un detalle.
   */
  const R = 11;
  const PASO = R * 2 + 8;
  let luces = "";
  for (let k = 0; k < patas; k++) {
    const cx = k * PASO + R;
    // Cada rueda en su grupo: se enciende la suya, que es lo que dice su
    // pata y no el tren entero. Ver `lucesDeLasPatas` en `flight/tren.ts`.
    luces +=
      `<g data-pata="${k}">` +
      `<circle cx="${cx}" cy="${R}" r="${R}" class="cr__tren" />` +
      // El hueco de la llanta: es lo que la vuelve una rueda y no un punto.
      `<circle cx="${cx}" cy="${R}" r="${R * 0.42}" class="cr__tren-buje" /></g>`;
  }
  return `<g data-cristal="tren" data-explica="tren" transform="translate(${x} ${y})">${luces}
    <text x="${patas * PASO + 4}" y="${R + 5}" ${MARCA_ROTULO} class="cr__rotulo">GEAR</text></g>`;
}

/**
 * La columna de motor de los de pistón: **los mismos relojes que la cabina**.
 *
 * El tacómetro de cada motor, el indicador de combustible y el de flaps, con
 * la escala de `cuadro.ts` y dibujados como los de dentro —ver `relojSvg`—.
 * Aquí había un tanto por ciento donde dentro había vueltas, una regla de
 * flaps donde dentro había una esfera y un depósito que dentro no existía:
 * «los paneles de los aviones no coinciden en diferentes vistas».
 *
 * En el bimotor van dos tacómetros lado a lado y **la posición es la
 * etiqueta** — el de la izquierda es el motor izquierdo—, que es la forma de
 * rotular que entiende alguien que no lee.
 *
 * Y debajo de los tacómetros, la barra del mando, que no es un instrumento: es
 * dónde está la palanca, que en la cabina se ve y aquí no.
 */
export function columnaDeMotor(ancho: number, alto: number, c: Cuadro): string {
  const n = c.motores;
  const paso = ancho / n;
  const r = Math.min(paso / 2 - 10, 92);
  const cy = 14 + r;
  let diales = "";
  for (let i = 0; i < n; i++) {
    diales += relojSvg(
      `motor-${i}`,
      c.motor,
      rotuloDeMotor(c, i),
      `data-motor-aguja="${i}"`,
      `data-motor-cifra="${i}"`,
      { x: paso * (i + 0.5), y: cy, radio: r },
    );
  }
  const yMando = cy + r + 30;
  /*
   * Los de abajo, en fila: el depósito y, si los lleva, los flaps. Del tamaño
   * que quepa a lo ancho, y centrados en lo que queda de alto.
   */
  const abajo: Array<[string, Escala, string]> = [
    ["fuel", c.combustible, c.combustible.rotulo],
    ...(c.escalaDeFlaps
      ? [["flaps", c.escalaDeFlaps, c.escalaDeFlaps.rotulo] as [string, Escala, string]]
      : []),
  ];
  const y0 = yMando + 20;
  const r2 = Math.min(
    (ancho - 16 * (abajo.length + 1)) / (2 * abajo.length),
    (alto - y0 - 8) / 2,
    62,
  );
  const cy2 = y0 + (alto - y0) / 2;
  const hueco = (ancho - abajo.length * 2 * r2) / (abajo.length + 1);
  const relojes = abajo
    .map(([que, e, nombre], k) =>
      relojSvg(que, e, nombre, `data-${que}-aguja`, `data-${que}-cifra`, {
        x: hueco + r2 + k * (2 * r2 + hueco),
        y: cy2,
        radio: r2,
      }),
    )
    .join("");
  return `
    <rect data-fondo="motor" data-explica="motor" data-explica-fondo width="${ancho}" height="${alto}" rx="4" class="cr__franja" />
    ${diales}
    ${mandoDeMotor(16, yMando, ancho - 32, n)}
    ${relojes}
  `;
}

/**
 * La franja de motor del de cristal: dos barras de par en vez de diales.
 *
 * Un turbohélice se vuela con el par, no con las vueltas —su hélice gira a
 * revoluciones constantes y lo que cambia es la fuerza con la que muerde—, y
 * por eso lo que lleva al lado del mapa es una pareja de barras.
 */
export function franjaDeMotor(
  ancho: number,
  alto: number,
  c: Cuadro,
  a: AircraftConfig,
): string {
  const n = c.motores;
  const anchoBarra = 22;
  const paso = ancho / (n + 1);
  const altoBarra = alto * 0.5;
  let barras = "";
  for (let i = 0; i < n; i++) {
    const bx = paso * (i + 0.5) + (paso - anchoBarra) / 4;
    barras += `
      <g data-motor="${i}">
        <rect x="${bx}" y="24" width="${anchoBarra}" height="${altoBarra}" rx="2" class="cr__ventana" />
        <rect x="${bx}" y="${24 + altoBarra}" width="${anchoBarra}" height="0"
              data-motor-barra="${i}" data-suelo="${24 + altoBarra}" data-alto="${altoBarra}"
              class="cr__barra" />
        <rect x="${bx}" y="24" width="${anchoBarra}" height="${altoBarra * 0.05}" class="cr__arco--ambar" />
        ${marcaDeReversa(i, bx + anchoBarra / 2, 24 + altoBarra * 0.05 + 15, 15, MARCA_CIFRA)}
        <text data-motor-cifra="${i}" x="${bx + anchoBarra / 2}" y="${24 + altoBarra + 18}"
              ${MARCA_CIFRA} class="cr__valor" text-anchor="middle"></text>
      </g>`;
  }
  return `
    <rect data-fondo="motor" data-explica="motor" data-explica-fondo width="${ancho}" height="${alto}" rx="4" class="cr__franja" />
    <text x="${ancho / 2}" y="16" ${MARCA_ROTULO} class="cr__rotulo" text-anchor="middle">${c.rotulo}</text>
    ${barras}
    ${c.flaps.length > 1 ? reglaDeFlaps(16, 24 + altoBarra + 46, 22, alto - (24 + altoBarra + 46) - 34, c.flaps) : ""}
    ${reglaDeCombustible(78, 24 + altoBarra + 46, 22, alto - (24 + altoBarra + 46) - 56)}
    ${lucesDeTren(12, alto - 24, patasDe(a))}
  `;
}

/**
 * Dónde se planta el tambor de la altitud. Lo usa el actualizador.
 *
 * `fpm` es lo que sube o baja: un tambor solo rueda si la altitud se mueve.
 * Sin eso, el avión parado enseñaba dos medias cifras cortadas para siempre.
 * Ver `rodillo`.
 */
export function tamborDeAltitud(
  pies: number,
  fpm = 0,
): {
  centro: number;
  fraccion: number;
} {
  return rodillo(pies, PASO_DE_TAMBOR, Math.abs(fpm) >= QUIETA_LA_ALTITUD);
}

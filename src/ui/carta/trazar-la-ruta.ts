/**
 * **La ruta trazada con el dedo** (#72): arrastrar en la carta del país desde
 * un aeródromo y soltar en otro pinta la línea, y el rumbo y la distancia
 * salen solos.
 *
 * Es la primera navegación que se aprende, antes de salir: con regla y
 * transportador sobre la carta. El PHAK lo cuenta así (cap. 16, p. 16-5 y
 * 16-18): la línea va del centro del aeródromo de salida al centro del de
 * llegada; el rumbo verdadero se mide contra el meridiano **del punto medio**,
 * porque los meridianos se juntan hacia el polo; el magnético sale de restarle
 * la declinación de la isógona más cercana a la ruta (p. 16-7 y 16-20: este,
 * se resta; oeste, se suma); y la distancia, en millas, con la escala de la
 * carta o con los minutos de latitud, que son una milla cada uno.
 *
 * ## Por peldaños
 *
 * La línea y sus rayitas, una cada diez millas como la escala de una regla, en
 * los cuatro: más rayitas, más lejos, y eso se ve sin leer. El rumbo en tres
 * cifras y las millas, desde el calco de las cifras (Taguato), en la tinta de
 * rumbo y distancia de la carta. Y la instructora cuenta una vez qué ha salido
 * en los tres peldaños donde explica. Ver `loQueSeVeDeLaTraza`.
 *
 * ## Sin robarle el gesto a nadie
 *
 * Un toque sigue siendo un toque: abre la ficha del campo. Solo un arrastre de
 * más de `UMBRAL_DEL_TRAZO` píxeles traza, y el clic que el navegador da al
 * soltar el ratón se lo traga el lápiz. Se empieza en un aeródromo, como la
 * línea del PHAK, y por eso solo los aeródromos llevan `touch-action: none`:
 * el dedo que empieza en el papel sigue rodando la página. Se borra con la
 * goma que sale junto a la línea, y una línea nueva quita la anterior.
 *
 * ## Lo que no es
 *
 * No es un plan de vuelo: el avión no la sigue, no lleva viento ni deriva y no
 * se guarda. Es lápiz sobre papel, y se va con la página.
 */

import { canalesDe, laInstructoraLoExplica, type Peldano, PELDANOS } from "../../flight/escalera";
import { t, type TranslationKey } from "../../i18n";
import { anoDecimal, declinacion } from "./declinacion";
import { REGIONES, LINEAS, type IdRegion } from "./estilo";
import { proyeccionDe } from "./region";
import { DIANA } from "./tocar-la-carta";

/** Radio terrestre medio, m: el de la carta del país y el de `entre-aerodromos.ts`. */
const R = 6371008;
/** Una milla náutica, en metros (BIPM, SI 8.ª ed., p. 127). */
const MILLA = 1852;
const RAD = Math.PI / 180;

/**
 * **Cuánto tiene que moverse el dedo para que sea un trazo**, en píxeles de
 * pantalla. Por debajo es un toque que tiembla: un dedo de cuatro años se
 * corre unos píxeles al tocar, y eso no puede dibujar una línea de nada.
 */
export const UMBRAL_DEL_TRAZO = 14;

/** Cada cuántas millas lleva la línea una rayita, como la escala de una regla. */
export const MILLAS_POR_RAYITA = 10;

export interface Punto {
  readonly lat: number;
  readonly lon: number;
}

/** Lo que sale de medir una línea en la carta. */
export interface Medida {
  /** El rumbo verdadero, en grados de 0 a 360, medido en el meridiano del punto medio. */
  readonly verdadero: number;
  /** La declinación en el punto medio, en grados: positiva al este. */
  readonly declinacion: number;
  /** El rumbo magnético, en grados enteros de 1 a 360: el norte es 360 y no 000. */
  readonly magnetico: number;
  /** La distancia por el círculo máximo, en millas sin decimales. */
  readonly millas: number;
  /** Y en millas con sus decimales, para las rayitas. */
  readonly millasExactas: number;
}

/**
 * **Mide una línea de la carta**: el rumbo verdadero en el meridiano del punto
 * medio, el magnético con la declinación de allí y del año dado, y la
 * distancia en millas.
 *
 * El rumbo es el de la carta del país: este y norte en grados, con el este
 * encogido al coseno de la latitud media. En un tramo de cien o doscientas
 * millas es el rumbo de loxodrómica, y es el que da el transportador puesto
 * en el meridiano del medio.
 */
export function medirLaRuta(desde: Punto, hasta: Punto, ano: number): Medida {
  const latMedia = (desde.lat + hasta.lat) / 2;
  const este = (hasta.lon - desde.lon) * Math.cos(latMedia * RAD);
  const norte = hasta.lat - desde.lat;
  const verdadero = (((Math.atan2(este, norte) / RAD) % 360) + 360) % 360;
  // El círculo máximo, con el haversine: en las millas de un tramo corto es lo mismo que la regla.
  const a =
    Math.sin(((hasta.lat - desde.lat) * RAD) / 2) ** 2 +
    Math.cos(desde.lat * RAD) * Math.cos(hasta.lat * RAD) * Math.sin(((hasta.lon - desde.lon) * RAD) / 2) ** 2;
  const millasExactas = (2 * R * Math.asin(Math.min(1, Math.sqrt(a)))) / MILLA;
  const dec = declinacion(latMedia, (desde.lon + hasta.lon) / 2, ano);
  const magnetico = Math.round((((verdadero - dec) % 360) + 360) % 360) || 360;
  return { verdadero, declinacion: dec, magnetico, millas: Math.round(millasExactas), millasExactas };
}

/** El rumbo como se escribe en una carta: tres cifras y el grado, «005°». */
export const rumboEscrito = (grados: number): string => `${String(grados).padStart(3, "0")}°`;

/** Si lo que se movió el dedo, en píxeles de pantalla, es un trazo y no un toque. */
export const esTrazo = (dx: number, dy: number): boolean => Math.hypot(dx, dy) >= UMBRAL_DEL_TRAZO;

/**
 * Dónde van las rayitas, en fracción de la línea: una cada diez millas, sin la
 * del final. Una línea de 75 millas lleva siete.
 */
export function rayitasDe(millasExactas: number): number[] {
  const salen: number[] = [];
  for (let m = MILLAS_POR_RAYITA; m < millasExactas - 0.5; m += MILLAS_POR_RAYITA) salen.push(m / millasExactas);
  return salen;
}

/** Lo que enseña la línea trazada en un peldaño. */
export interface LoQueSeVe {
  /** La línea y sus rayitas, que se leen sin leer. */
  readonly rayitas: boolean;
  /** El rumbo en tres cifras y las millas. */
  readonly cifras: boolean;
  /** Si la instructora cuenta una vez qué ha salido. */
  readonly explica: boolean;
}

export function loQueSeVeDeLaTraza(peldano: Peldano): LoQueSeVe {
  return { rayitas: true, cifras: canalesDe(peldano).cifra, explica: laInstructoraLoExplica(peldano) };
}

/** La frase de la instructora al trazar, o `null` en el peldaño donde ya no explica. */
export function fraseDeLaTraza(peldano: Peldano): TranslationKey | null {
  const lo = loQueSeVeDeLaTraza(peldano);
  if (!lo.explica) return null;
  return lo.cifras ? "carta.traza.cifras" : "carta.traza.dibujo";
}

/** Un aeródromo de la carta, en fracción del lienzo. */
interface CampoEnLaCarta {
  readonly id: string;
  readonly fx: number;
  readonly fy: number;
}

/** Los aeródromos de la carta, donde los puso `mapaDelPais`: su `left` y su `top` en porcentaje. */
function camposDe(pais: Element): CampoEnLaCarta[] {
  return [...pais.querySelectorAll<HTMLElement>(".pais__campo")].map((c) => ({
    id: c.getAttribute("data-ficha") ?? "",
    fx: parseFloat(c.style.left) / 100,
    fy: parseFloat(c.style.top) / 100,
  }));
}

/**
 * **El aeródromo al que se engancha un extremo**, o `null`: el más cercano a
 * menos de media diana, 22 px. La línea del PHAK acaba en el centro del campo, y
 * un dedo no acierta en el centro de un símbolo de dieciocho píxeles.
 */
export function campoCercano<C extends { readonly fx: number; readonly fy: number }>(
  fx: number,
  fy: number,
  campos: readonly C[],
  anchoPx: number,
  altoPx: number,
): C | null {
  let mejor: C | null = null;
  let cerca = DIANA;
  for (const c of campos) {
    const d = Math.hypot((c.fx - fx) * anchoPx, (c.fy - fy) * altoPx);
    if (d <= cerca) {
      cerca = d;
      mejor = c;
    }
  }
  return mejor;
}

const SVG = "http://www.w3.org/2000/svg";

/** La goma de borrar, de perfil: el cuerpo y la punta gastada. */
const GOMA = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4.5 15.5 13.8 6.2a2 2 0 0 1 2.8 0l3.2 3.2a2 2 0 0 1 0 2.8L12 20H8.2Z" /><path d="M9 11 15 17M8.2 20H20" /></svg>`;

/** Una línea a medio trazar o trazada, con lo que hace falta para medirla. */
interface Traza {
  readonly pais: HTMLElement;
  readonly lienzo: HTMLElement;
  readonly region: IdRegion;
  readonly peldano: Peldano;
  readonly desde: CampoEnLaCarta;
  readonly puntero: number;
  readonly x0: number;
  readonly y0: number;
  trazando: boolean;
  hasta: { fx: number; fy: number; campo: string | null };
}

/** Lo que pasa al soltar una línea: el ruido y la voz los pone quien tiene el sonido. */
export interface AlTrazar {
  (medida: Medida, peldano: Peldano, de: string, a: string | null): void;
}

/** Quita la línea de una carta, con sus cifras y su goma, y vuelve a enseñar las cifras impresas que tapaba. */
export function borrarLaTraza(pais: ParentNode): void {
  for (const el of pais.querySelectorAll(".pais__traza, .pais__cifra-traza, .pais__goma")) el.remove();
  for (const el of pais.querySelectorAll(".pais__cifra-ruta--tapada")) el.classList.remove("pais__cifra-ruta--tapada");
  for (const el of pais.querySelectorAll(".pais__letra--bajo-la-goma")) el.classList.remove("pais__letra--bajo-la-goma");
}

/** Del punto de la página a la fracción del lienzo. */
function enFraccion(lienzo: HTMLElement, x: number, y: number): { fx: number; fy: number } {
  const r = lienzo.getBoundingClientRect();
  return {
    fx: Math.min(1, Math.max(0, (x - r.left) / Math.max(1, r.width))),
    fy: Math.min(1, Math.max(0, (y - r.top) / Math.max(1, r.height))),
  };
}

/** De la fracción del lienzo al mundo. */
function enElMundo(region: IdRegion, fx: number, fy: number): Punto {
  const p = proyeccionDe(region);
  const [lon, lat] = p.lonLat([fx * p.ancho, fy * p.alto]);
  return { lat, lon };
}

/**
 * **Pinta la línea**: su orla de papel, el magenta encima y, si ya se soltó,
 * las rayitas cada diez millas, las cifras del peldaño y la goma.
 */
function pintar(traza: Traza, medida: Medida | null): void {
  const { lienzo, region, peldano, desde, hasta } = traza;
  borrarLaTraza(lienzo);
  const p = proyeccionDe(region);
  const r = lienzo.getBoundingClientRect();
  const anchoPx = Math.max(1, r.width);
  const altoPx = Math.max(1, r.height);
  const x1 = desde.fx * p.ancho;
  const y1 = desde.fy * p.alto;
  const x2 = hasta.fx * p.ancho;
  const y2 = hasta.fy * p.alto;
  const pequenos = peldano === "dibujo";
  const grosor = pequenos ? LINEAS.rutaPequenos : LINEAS.ruta;
  const svg = lienzo.ownerDocument.createElementNS(SVG, "svg");
  svg.setAttribute("class", "pais__traza");
  svg.setAttribute("viewBox", `0 0 ${p.ancho} ${p.alto}`);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  const linea = `x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"`;
  // En píxeles de pantalla: el papel no se estira igual a lo ancho que a lo alto si no cuadra al céntimo.
  const dxPx = (hasta.fx - desde.fx) * anchoPx;
  const dyPx = (hasta.fy - desde.fy) * altoPx;
  const largoPx = Math.max(1, Math.hypot(dxPx, dyPx));
  // La normal, hacia arriba de la pantalla: ahí van las cifras, y la goma al otro lado.
  let nx = -dyPx / largoPx;
  let ny = dxPx / largoPx;
  if (ny > 0 || (ny === 0 && nx > 0)) {
    nx = -nx;
    ny = -ny;
  }
  let rayitas = "";
  /*
   * Una cada diez millas siempre, que es lo que se cuenta; pero si caen a
   * menos de 14 px —una ruta larga en la carta pequeña del teléfono— van más
   * cortas y finas, que juntas y gruesas eran una cremallera.
   */
  const apretadas = !!medida && (largoPx * MILLAS_POR_RAYITA) / medida.millasExactas < 14;
  const grosorRayita = apretadas ? 1.6 : 3;
  if (medida) {
    const media = apretadas ? 4 : pequenos ? 8 : 6;
    rayitas = rayitasDe(medida.millasExactas)
      .map((f) => {
        const cx = (desde.fx + (hasta.fx - desde.fx) * f) * anchoPx;
        const cy = (desde.fy + (hasta.fy - desde.fy) * f) * altoPx;
        const a = [(cx + nx * media) / anchoPx, (cy + ny * media) / altoPx];
        const b = [(cx - nx * media) / anchoPx, (cy - ny * media) / altoPx];
        return `M${a[0]! * p.ancho} ${a[1]! * p.alto}L${b[0]! * p.ancho} ${b[1]! * p.alto}`;
      })
      .join("");
  }
  svg.innerHTML =
    `<line class="pais__traza-orla" ${linea} style="stroke-width: ${grosor + 2 * LINEAS.rutaOrla + 1}px" />` +
    (rayitas ? `<path class="pais__traza-orla" d="${rayitas}" style="stroke-width: ${grosorRayita + 2 * LINEAS.rutaOrla}px" />` : "") +
    `<line class="pais__traza-linea" ${linea} style="stroke-width: ${grosor + 1}px" />` +
    (rayitas ? `<path class="pais__traza-linea" d="${rayitas}" style="stroke-width: ${grosorRayita}px" />` : "");
  lienzo.appendChild(svg);
  if (!medida) return;
  const mx = ((desde.fx + hasta.fx) / 2) * anchoPx;
  const my = ((desde.fy + hasta.fy) / 2) * altoPx;
  const donde = (d: number): string =>
    `left: ${(((mx + nx * d) / anchoPx) * 100).toFixed(2)}%; top: ${(((my + ny * d) / altoPx) * 100).toFixed(2)}%`;
  const doc = lienzo.ownerDocument;
  if (loQueSeVeDeLaTraza(peldano).cifras) {
    const cifras = doc.createElement("span");
    cifras.className = "pais__letra pais__numeros pais__cifra-traza";
    cifras.setAttribute("style", donde(18));
    cifras.innerHTML = `<span>${rumboEscrito(medida.magnetico)}</span> <span>${medida.millas} NM</span>`;
    lienzo.appendChild(cifras);
    /*
     * **Y las cifras impresas que quedarían debajo, fuera mientras tanto.**
     * Trazada encima de una ruta impresa, la línea dice lo mismo que ella
     * —la misma cuenta, ver `rumboYMillas` en `mapa-del-pais.ts`—, y las dos
     * etiquetas una encima de otra no se leían. Vuelven con la goma.
     */
    const suya = cifras.getBoundingClientRect();
    for (const impresa of lienzo.querySelectorAll<HTMLElement>(".pais__cifra-ruta")) {
      const r = impresa.getBoundingClientRect();
      const pisa = !(r.right < suya.left || suya.right < r.left || r.bottom < suya.top || suya.bottom < r.top);
      if (pisa && r.width > 0) impresa.classList.add("pais__cifra-ruta--tapada");
    }
  }
  const goma = doc.createElement("button");
  goma.type = "button";
  goma.tabIndex = -1;
  goma.className = "pais__goma";
  goma.setAttribute("data-borrar-traza", "");
  /*
   * **La goma, donde menos tape.** Debajo de la línea por el medio tapaba en
   * el teléfono el símbolo de Pilar y la cifra de otra ruta; y con los cuatro
   * sitios de entonces —debajo, encima, pasado el final y antes del principio—
   * en la carta pequeña del Paraguay los cuatro pisaban algo, y ganaba el que
   * pisaba menos cosas aunque tapara la elevación de Concepción. Ahora se
   * prueba en cinco puntos a lo largo de la línea, por los dos lados y a
   * cuatro distancias; y cuenta cuánto tapa cada sitio, en píxeles. Primero lo que se
   * lee —rótulos, nombres, cotas, cifras de las rutas y de la retícula, la
   * leyenda y el descargo—, que una letra medio tapada no se lee; y solo
   * después los símbolos y la rosa, que se reconocen aunque asome la goma.
   * Gana el que menos tapa y cabe en la carta; a igualdad, el primero.
   */
  const ux = dxPx / largoPx;
  const uy = dyPx / largoPx;
  const conCifras = loQueSeVeDeLaTraza(peldano).cifras;
  const debajo = 30;
  const encima = conCifras ? 54 : 30;
  const sitios: [number, number][] = [];
  for (const lejos of [0, 16, 32, 48])
    for (const f of [0.5, 0.3, 0.7, 0.15, 0.85]) {
      const cx = (desde.fx + (hasta.fx - desde.fx) * f) * anchoPx;
      const cy = (desde.fy + (hasta.fy - desde.fy) * f) * altoPx;
      sitios.push([cx - nx * (debajo + lejos), cy - ny * (debajo + lejos)]);
      sitios.push([cx + nx * (encima + lejos), cy + ny * (encima + lejos)]);
    }
  sitios.splice(2, 0, [hasta.fx * anchoPx + ux * 36, hasta.fy * altoPx + uy * 36], [desde.fx * anchoPx - ux * 36, desde.fy * altoPx - uy * 36]);
  const cajas = (sel: string): DOMRect[] => [...lienzo.querySelectorAll<HTMLElement>(sel)].map((el) => el.getBoundingClientRect());
  const letras = cajas(".pais__letra:not(.pais__letra--fuera):not(.pais__cifra-ruta--tapada):not(.pais__cifra-traza)");
  const simbolos = cajas(".pais__campo, .pais__rosa");
  // Las cifras de la propia línea no las tapa nunca: son lo que se ha pedido.
  const propias = lienzo.querySelector(".pais__cifra-traza")?.getBoundingClientRect() ?? null;
  /** Lo que una letra tapada pesa más que un símbolo: más que todo lo que cabe debajo de la goma. */
  const LETRA = 44 * 44;
  const pisa = ([x, y]: [number, number]): number => {
    if (x < 22 || y < 22 || x > anchoPx - 22 || y > altoPx - 22) return Infinity;
    const l = r.left + x - 22;
    const t = r.top + y - 22;
    const tapa = (c: DOMRect): number =>
      Math.max(0, Math.min(c.right, l + 44) - Math.max(c.left, l)) * Math.max(0, Math.min(c.bottom, t + 44) - Math.max(c.top, t));
    if (propias && tapa(propias) > 0) return Infinity;
    return letras.reduce((suma, c) => suma + tapa(c) * LETRA, 0) + simbolos.reduce((suma, c) => suma + tapa(c), 0);
  };
  let mejor = sitios[0]!;
  let menos = pisa(mejor);
  for (const sitio of sitios.slice(1)) {
    if (menos === 0) break;
    const n = pisa(sitio);
    if (n < menos) {
      mejor = sitio;
      menos = n;
    }
  }
  /*
   * **Y si no hay sitio sin letra**, la letra que quedaría debajo se aparta
   * mientras está la goma, como las cifras impresas debajo de las de la línea:
   * medio tapada no se lee, y sigue en la ficha del campo. En el teléfono
   * tumbado la carta del Paraguay mide 231 × 244 y junto a la línea de
   * Pettirossi a Encarnación no queda un hueco de 44 px sin un rótulo; la goma
   * tapaba la mitad del de Pilar. Vuelve con la goma.
   */
  if (menos >= LETRA) {
    const cx = r.left + mejor[0];
    const cy = r.top + mejor[1];
    for (const el of lienzo.querySelectorAll<HTMLElement>(".pais__letra:not(.pais__letra--fuera):not(.pais__cifra-traza)")) {
      const c = el.getBoundingClientRect();
      // La goma es redonda: lo que roza la esquina de su caja no queda debajo.
      const lejos = Math.hypot(Math.max(c.left - cx, 0, cx - c.right), Math.max(c.top - cy, 0, cy - c.bottom));
      if (c.width > 0 && lejos < 22) el.classList.add("pais__letra--bajo-la-goma");
    }
  }
  goma.setAttribute(
    "style",
    `left: ${((mejor[0] / anchoPx) * 100).toFixed(2)}%; top: ${((mejor[1] / altoPx) * 100).toFixed(2)}%`,
  );
  goma.title = t("carta.traza.borrar");
  goma.innerHTML = GOMA;
  lienzo.appendChild(goma);
}

/**
 * **Engancha el lápiz a una raíz** que lleva o llevará cartas del país: todo
 * por delegación, así que vale aunque la carta se repinte. `alTrazar` se llama
 * al soltar una línea entera, para el ruido y la voz.
 */
export function engancharElLapiz(raiz: HTMLElement, alTrazar: AlTrazar): void {
  let traza: Traza | null = null;
  /*
   * **El clic que llega con un trazo no abre nada.** Con el ratón llega al
   * soltar; con el dedo, en el teléfono, llega también, y no siempre después
   * del `pointerup` ni enseguida. Así que se traga cualquier clic en la carta
   * mientras se traza y el primero después, hasta que empieza otro gesto.
   */
  let tragar = false;
  /*
   * **La goma borra al levantar el dedo, no al clic.** El banco lo vio en
   * Guyrami: a la goma le llegaban el `pointerdown` y el `pointerup` del dedo
   * y el navegador no daba el clic. El clic queda para quien la pulse sin
   * puntero.
   */
  let gomaPulsada: number | null = null;
  const borrarDesde = (goma: Element): void => {
    const pais = goma.closest<HTMLElement>(".pais");
    if (!pais) return;
    borrarLaTraza(pais);
    delete pais.dataset.traza;
  };

  raiz.addEventListener("pointerdown", (e) => {
    // Un gesto nuevo: el clic que se iba a tragar era del de antes, y este no se lo traga.
    tragar = false;
    gomaPulsada = (e.target as Element | null)?.closest?.("[data-borrar-traza]") ? e.pointerId : null;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const campo = (e.target as Element | null)?.closest?.(".pais__campo");
    const pais = campo?.closest<HTMLElement>(".pais");
    const lienzo = pais?.querySelector<HTMLElement>(".pais__lienzo");
    const region = pais?.getAttribute("data-region") as IdRegion | null | undefined;
    if (!campo || !pais || !lienzo || !region || !(region in REGIONES)) return;
    const peldano = (pais.getAttribute("data-peldano") as Peldano | null) ?? "dibujo";
    const desde = camposDe(pais).find((c) => c.id === campo.getAttribute("data-ficha"));
    if (!desde) return;
    traza = {
      pais,
      lienzo,
      region,
      peldano: PELDANOS.includes(peldano) ? peldano : "dibujo",
      desde,
      puntero: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      trazando: false,
      hasta: { fx: desde.fx, fy: desde.fy, campo: desde.id },
    };
  });

  raiz.addEventListener("pointermove", (e) => {
    const tr = traza;
    if (!tr || e.pointerId !== tr.puntero) return;
    if (!tr.trazando) {
      if (!esTrazo(e.clientX - tr.x0, e.clientY - tr.y0)) return;
      tr.trazando = true;
      // Desde aquí el dedo es del lápiz: lo que se mueva fuera de la carta sigue trazando.
      try {
        tr.lienzo.setPointerCapture(e.pointerId);
      } catch {
        // Sin captura se traza igual mientras el dedo siga encima.
      }
    }
    e.preventDefault();
    const r = tr.lienzo.getBoundingClientRect();
    const f = enFraccion(tr.lienzo, e.clientX, e.clientY);
    const cerca = campoCercano(f.fx, f.fy, camposDe(tr.pais), r.width, r.height);
    tr.hasta = cerca ? { fx: cerca.fx, fy: cerca.fy, campo: cerca.id } : { ...f, campo: null };
    pintar(tr, null);
  });

  const soltar = (e: PointerEvent, vale: boolean): void => {
    const tr = traza;
    if (!tr || e.pointerId !== tr.puntero) return;
    traza = null;
    if (!tr.trazando) return;
    // El clic que da el ratón al soltar no abre la ficha del campo donde acaba la línea.
    tragar = true;
    const r = tr.lienzo.getBoundingClientRect();
    const largo = Math.hypot((tr.hasta.fx - tr.desde.fx) * r.width, (tr.hasta.fy - tr.desde.fy) * r.height);
    if (!vale || tr.hasta.campo === tr.desde.id || largo < UMBRAL_DEL_TRAZO) {
      borrarLaTraza(tr.lienzo);
      return;
    }
    const medida = medirLaRuta(
      enElMundo(tr.region, tr.desde.fx, tr.desde.fy),
      enElMundo(tr.region, tr.hasta.fx, tr.hasta.fy),
      anoDecimal(new Date()),
    );
    pintar(tr, medida);
    tr.pais.dataset.traza = `${tr.desde.id}>${tr.hasta.campo ?? ""}`;
    alTrazar(medida, tr.peldano, tr.desde.id, tr.hasta.campo);
  };
  raiz.addEventListener("pointerup", (e) => {
    const goma = (e.target as Element | null)?.closest?.("[data-borrar-traza]");
    if (goma && gomaPulsada === e.pointerId) {
      gomaPulsada = null;
      // Y el clic que llegue detrás, si llega, ya no encuentra nada que abrir.
      tragar = true;
      borrarDesde(goma);
      return;
    }
    soltar(e, true);
  });
  raiz.addEventListener("pointercancel", (e) => soltar(e, false));

  raiz.addEventListener(
    "click",
    (e) => {
      const goma = (e.target as Element | null)?.closest?.("[data-borrar-traza]");
      if (goma) {
        e.stopPropagation();
        e.preventDefault();
        borrarDesde(goma);
        return;
      }
      if ((tragar || traza?.trazando) && (e.target as Element | null)?.closest?.(".pais")) {
        tragar = false;
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
}


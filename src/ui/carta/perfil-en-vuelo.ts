/**
 * **El perfil vertical en vuelo** (#72): debajo del plano, en el calco de la
 * radio, el perfil de la carta de aproximación de la pista a la que se va, y
 * el avión moviéndose por él.
 *
 * Es el mismo dibujo que la carta de la ficha del campo (`perfilEnSvg`, con su
 * misma escala): los puntos con su rótulo y su nombre, sus altitudes con la
 * altura entre paréntesis, sus millas al umbral, la senda con su ángulo y su
 * RDH, la cota del umbral y la frustrada. Encima lleva dos cosas que la carta
 * de papel no puede llevar y que una cabina con ordenador de vuelo sí enseña
 * en su perfil:
 *
 * - **la raya de los mínimos**: la OCA de la categoría del avión, la de la
 *   primera línea de mínimos de la carta que esté en servicio, rotulada con
 *   su tipo y su cifra como en la tabla —«LNAV 840 (810)»—. La carta no
 *   publica DA ni MDA: lo que se raya es la OCA, con ese nombre;
 * - **el avión**: a las millas del umbral a las que está y a la altitud que
 *   marca su altímetro, con su reglaje. Más lejos que el primer punto de la
 *   carta, se queda en el borde con su flecha; más alto que la carta, arriba
 *   con la suya. Y las millas de verdad, escritas en la cabeza.
 *
 * Debajo, los mínimos de su categoría, línea a línea y en el orden de la
 * carta, con los fuera de servicio tachados como en la tabla.
 *
 * **Nada se repinta cada fotograma.** El dibujo se monta una vez por carta;
 * cada fotograma solo cambia el `transform` del avión, y solo si se ha movido
 * de verdad, y la cifra de las millas cuando cambia su décima.
 */

import type { CategoriaDeAproximacion } from "../../flight/aircraft";
import { dondeCae, type Sitio } from "../../world/entre-aerodromos";
import {
  gradosDeLaCarta,
  type CartaDeAproximacion,
  type Categoria,
} from "../../world/aproximaciones-publicadas";
import { PERFIL, escalaDelPerfil, perfilEnSvg, piezasEnHtml, supDeLaLpv, type EscalaDelPerfil } from "./carta-de-aproximacion";
import { atributosDe } from "./tocar-la-carta";
import { t } from "../../i18n";

const MILLA = 1852;

const r1 = (n: number): string => (Math.round(n * 10) / 10).toString();

/** Una línea de mínimos de la categoría del avión, como la imprime la tabla. */
export interface MinimoDelAvion {
  readonly tipo: string;
  readonly oca: number;
  readonly och: number;
  /** El suplemento que la deja fuera de servicio, «SUP 159/26», o `null`. */
  readonly fuera: string | null;
}

const esDeCircuito = (tipo: string): boolean => tipo.startsWith("CIRCLING");

/**
 * **Los mínimos de la categoría del avión**, línea a línea y en el orden de la
 * carta. Las líneas sin cifra para su categoría («N.A», o sin columna) no
 * salen: con ese avión no se puede. Un helicóptero (H) o la categoría E, que
 * no tienen columna en estas cartas, no tienen ninguna.
 */
export function minimosDelAvion(c: CartaDeAproximacion, suya: CategoriaDeAproximacion | null): MinimoDelAvion[] {
  if (suya === null || suya === "E" || suya === "H") return [];
  const sup = supDeLaLpv(c);
  return c.minimos.flatMap((m) => {
    const o = m.porCategoria[suya as Categoria];
    return o ? [{ tipo: m.tipo, oca: o.oca, och: o.och, fuera: sup && m.tipo === "LPV" ? sup : null }] : [];
  });
}

/**
 * **La línea que se raya en el perfil**: la primera directa en servicio; si
 * no hay —las «LPV ONLY» de Canarias, con sus LPV fuera por suplemento, o
 * una carta solo en circuito—, la de circuito, que la carta sigue
 * imprimiendo y el suplemento no toca.
 */
export function rayaDeMinimos(c: CartaDeAproximacion, suya: CategoriaDeAproximacion | null): MinimoDelAvion | null {
  const todas = minimosDelAvion(c, suya).filter((m) => !m.fuera);
  return todas.find((m) => !esDeCircuito(m.tipo)) ?? todas[0] ?? null;
}

/** Dónde va el avión en el dibujo, y si se ha salido por la izquierda o por arriba. */
export interface AvionEnElPerfil {
  readonly x: number;
  readonly y: number;
  readonly masLejos: boolean;
  readonly masAlto: boolean;
}

/**
 * **El avión en el perfil**: a sus millas y a su altitud, con la escala de la
 * carta. Más lejos que su primer punto, en el borde izquierdo; más alto que
 * lo más alto que imprime, arriba; y nunca por debajo de la cota, que es el
 * suelo del dibujo.
 */
export function avionEnElPerfil(e: EscalaDelPerfil, millas: number, pies: number): AvionEnElPerfil {
  const masLejos = millas > e.lejos;
  const masAlto = pies > e.alto;
  const x = masLejos ? PERFIL.izq + 6 : e.x(Math.max(0, millas));
  const y = e.y(Math.min(Math.max(pies, e.cota), e.alto));
  return { x, y, masLejos, masAlto };
}

/** Los dos sitios del perfil en el mundo: el punto al que se miden las millas, y hacia dónde queda la final. */
export interface SitiosDelPerfil {
  readonly hasta: { readonly x: number; readonly z: number };
  /** Un punto de la final con coordenadas, hacia fuera del umbral; `null` si la carta no da ninguno. */
  readonly fuera: { readonly x: number; readonly z: number } | null;
}

/**
 * **Los sitios de la carta en este mundo**: el umbral —o el punto de
 * frustrada en una de circuito— y el punto de la final más cercano con
 * coordenadas, puestos con el mismo `dondeCae` que la planta de la carta y
 * corridos al mundo de este vuelo con el desplazamiento de su campo.
 */
export function sitiosDelPerfil(
  c: CartaDeAproximacion,
  origen: Sitio,
  desplazamiento: { readonly x: number; readonly z: number },
): SitiosDelPerfil {
  const enElMundo = (lat: string, lon: string) => {
    const { x, z } = dondeCae(origen, { lat: gradosDeLaCarta(lat), lon: gradosDeLaCarta(lon) });
    return { x: x + desplazamiento.x, z: z + desplazamiento.z };
  };
  const conSitio = c.perfil.puntos.filter((p) => p.lat && p.lon && p.millas > 0).sort((a, b) => a.millas - b.millas)[0];
  return {
    hasta: enElMundo(c.perfil.hasta.lat, c.perfil.hasta.lon),
    fuera: conSitio?.lat && conSitio.lon ? enElMundo(conSitio.lat, conSitio.lon) : null,
  };
}

/**
 * **Las millas al punto de la carta**: las de la escala del perfil, que se
 * miden en horizontal hasta el umbral. Pasado el umbral —ya sobre la pista,
 * o subiendo en la frustrada—, cero: el perfil acaba ahí.
 */
export function millasAlPunto(avion: { readonly x: number; readonly z: number }, s: SitiosDelPerfil): number {
  const dx = avion.x - s.hasta.x;
  const dz = avion.z - s.hasta.z;
  if (s.fuera) {
    const fx = s.fuera.x - s.hasta.x;
    const fz = s.fuera.z - s.hasta.z;
    if (dx * fx + dz * fz < 0) return 0;
  }
  return Math.hypot(dx, dz) / MILLA;
}

/**
 * El avión de perfil, de la misma tinta que el de la planta, con su halo de
 * papel y el morro a la derecha, hacia la pista; doce unidades de largo.
 */
const AVION_DE_PERFIL =
  "M-7 -1.2 L4.5 -1.2 Q8 -1 8 0.4 Q8 1.8 4.5 1.8 L-6 1.8 Z M-7 -1.2 L-8.4 -6.2 L-5.6 -6.2 L-3 -1.2 Z M-2.2 1 L2.6 1 L-0.8 4.6 L-2.6 4.6 Z";

/**
 * Cuánto se agranda el avión sobre su trazado: a doce unidades, en el
 * teléfono medía doce píxeles y se perdía entre las rayas de los puntos.
 */
const TAMANO_DEL_AVION = 1.4;

/**
 * **El dibujo del perfil en vuelo**: el de la carta, con la raya de los
 * mínimos y el avión encima. El avión empieza en el umbral; lo mueve
 * `PerfilEnVuelo.mover`.
 */
export function perfilEnVueloEnSvg(c: CartaDeAproximacion, suya: CategoriaDeAproximacion | null): string {
  const raya = rayaDeMinimos(c, suya);
  return perfilEnSvg(c, (e) => {
    const partes: string[] = [];
    if (raya) {
      const y = r1(e.y(raya.oca));
      partes.push(
        `<g class="perfil-vuelo__oca" ${atributosDe("oca", `OCA (OCH) ${raya.tipo} ${raya.oca} (${raya.och})`)}>`,
        `<line x1="${PERFIL.izq}" y1="${y}" x2="${r1(e.x(0))}" y2="${y}" />`,
        `<text x="${PERFIL.izq + 2}" y="${r1(e.y(raya.oca) - 3)}">${raya.tipo} ${raya.oca} <tspan class="iac-perfil__hgt">(${raya.och})</tspan></text>`,
        `</g>`,
      );
    }
    partes.push(
      `<g class="perfil-vuelo__avion" ${atributosDe("avion")} transform="translate(${r1(e.x(0))} ${r1(e.y(e.cota))})">`,
      // Una diana de tacto que no se ve: el avión mide doce unidades, y el dedo no.
      `<circle class="perfil-vuelo__diana" r="11" />`,
      `<path class="perfil-vuelo__flecha perfil-vuelo__flecha--lejos" d="M-14 -4 L-19 0 L-14 4" />`,
      `<path class="perfil-vuelo__flecha perfil-vuelo__flecha--alto" d="M-4 -11 L0 -16 L4 -11" />`,
      `<g class="perfil-vuelo__giro" transform="scale(${TAMANO_DEL_AVION})"><path class="perfil-vuelo__halo" d="${AVION_DE_PERFIL}" /><path class="perfil-vuelo__cuerpo" d="${AVION_DE_PERFIL}" /></g>`,
      `</g>`,
    );
    return partes.join("");
  });
}

/** Los mínimos del avión, debajo del perfil, como una fila de la tabla. */
export function minimosEnHtml(c: CartaDeAproximacion, suya: CategoriaDeAproximacion | null): string {
  const lineas = minimosDelAvion(c, suya);
  if (!lineas.length) return "";
  const celdas = lineas.map(
    (m) =>
      `<span class="perfil-vuelo__min${m.fuera ? " perfil-vuelo__min--fuera" : ""}"><b>${m.tipo}</b> ${m.oca} <small>(${m.och})</small>${m.fuera ? ` <small>U/S</small>` : ""}</span>`,
  );
  return `<div class="perfil-vuelo__mins" ${atributosDe("oca", `OCA (OCH) CAT ${suya}`)}><b class="perfil-vuelo__cat">OCA (OCH) CAT ${suya}</b>${celdas.join("")}</div>`;
}

/**
 * **El perfil del plano**, con su vida: se monta con una carta y se mueve con
 * el avión. No sabe del juego: le dan la carta, la categoría y, cada
 * fotograma, las millas y los pies.
 */
export class PerfilEnVuelo {
  private caja: HTMLElement | null = null;
  private avion: SVGGElement | null = null;
  private giro: SVGGElement | null = null;
  private cifra: HTMLElement | null = null;
  private escala: EscalaDelPerfil | null = null;
  private clave = "";
  private puesto = "";
  private escrito = "";
  private clases = "";
  private ultimas = Number.NaN;
  private haciaLaPista = true;
  /** Lo que se mide hasta el umbral: «THR», o «MAPt» en una de circuito. */
  private hasta = "THR";

  enganchar(caja: HTMLElement | null): void {
    this.caja = caja;
    this.clave = "";
  }

  /** Si tiene una carta puesta. */
  get hay(): boolean {
    return this.escala !== null;
  }

  /** Lo que se ve ahora, para el banco: dónde va el avión en el dibujo y qué dicen las millas. */
  get lectura(): { readonly transform: string; readonly millas: string; readonly clases: string } | null {
    return this.escala ? { transform: this.puesto, millas: this.escrito, clases: this.clases } : null;
  }

  /**
   * Pone la carta, o la quita con `null`. Solo rehace el dibujo si cambia la
   * carta o la categoría: se llama cuando cambia el destino o la cabecera.
   */
  poner(c: CartaDeAproximacion | null, suya: CategoriaDeAproximacion | null, oaci: string): void {
    const clave = c ? `${oaci}:${c.carta[0]}:${suya ?? ""}` : "";
    if (clave === this.clave) return;
    this.clave = clave;
    this.escala = c ? escalaDelPerfil(c) : null;
    this.puesto = this.escrito = this.clases = "";
    this.ultimas = Number.NaN;
    const caja = this.caja;
    if (!caja) return;
    if (!c) {
      caja.innerHTML = "";
      this.avion = this.giro = null;
      this.cifra = null;
      return;
    }
    this.hasta = c.final === "circuito" ? "MAPt" : "THR";
    caja.setAttribute("aria-label", `${t("carta.iac")} ${oaci} ${c.carta[1]}`);
    caja.innerHTML = `
      <div class="perfil-vuelo__cabeza">
        <b>${piezasEnHtml([oaci, c.carta[1]])}</b>
        <span class="perfil-vuelo__millas" data-perfil="millas"></span>
      </div>
      <div class="iac__perfil perfil-vuelo__dibujo">${perfilEnVueloEnSvg(c, suya)}</div>
      ${minimosEnHtml(c, suya)}`;
    this.avion = caja.querySelector<SVGGElement>(".perfil-vuelo__avion");
    this.giro = caja.querySelector<SVGGElement>(".perfil-vuelo__giro");
    this.cifra = caja.querySelector<HTMLElement>('[data-perfil="millas"]');
  }

  /**
   * **Mueve el avión.** Cada fotograma, y casi siempre no toca nada: el
   * `transform` cambia si el avión se ha movido una décima de unidad del
   * dibujo, y la cifra si ha cambiado su décima de milla.
   */
  mover(millas: number, pies: number): void {
    const e = this.escala;
    if (!e || !this.avion) return;
    // Hacia dónde va: alejándose del umbral —la frustrada, o un circuito—, el morro a la izquierda.
    if (Number.isFinite(this.ultimas)) {
      const paso = millas - this.ultimas;
      if (paso < -0.01) this.haciaLaPista = true;
      else if (paso > 0.01) this.haciaLaPista = false;
    }
    if (!Number.isFinite(this.ultimas) || Math.abs(millas - this.ultimas) > 0.01) this.ultimas = millas;
    const a = avionEnElPerfil(e, millas, pies);
    const puesto = `translate(${r1(a.x)} ${r1(a.y)})`;
    if (puesto !== this.puesto) {
      this.puesto = puesto;
      this.avion.setAttribute("transform", puesto);
    }
    const clases = `${a.masLejos ? "l" : ""}${a.masAlto ? "a" : ""}${this.haciaLaPista ? "" : "v"}`;
    if (clases !== this.clases) {
      this.clases = clases;
      this.avion.classList.toggle("perfil-vuelo__avion--lejos", a.masLejos);
      this.avion.classList.toggle("perfil-vuelo__avion--alto", a.masAlto);
      this.giro?.setAttribute("transform", `scale(${this.haciaLaPista ? "" : "-"}${TAMANO_DEL_AVION} ${TAMANO_DEL_AVION})`);
    }
    const escrito = `${this.hasta} ${millas.toFixed(1)} NM`;
    if (escrito !== this.escrito && this.cifra) {
      this.escrito = escrito;
      this.cifra.textContent = escrito;
    }
  }
}

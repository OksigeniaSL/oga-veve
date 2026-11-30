/**
 * Pantalla de créditos.
 *
 * No es un trámite: es donde consta que esto es gratis para la educación
 * paraguaya, y esa promesa tiene que estar donde la vea cualquiera que abra
 * el juego, no solo en un fichero del repositorio. Ver LICENSE-CONTENIDO.md.
 */

import { t } from "../i18n";
import { Panel } from "./panel";
import { armarPanel, CERRAR } from "./concha";
import { pieDeOksigenia } from "./pie-de-oksigenia";

/** «Luz verde», de Granja Óga, publicada el 18-10-2026. */
export const CANCION = "https://youtu.be/nxC1d03iqyw";

export class CreditsScreen {
  private readonly root: HTMLElement;
  /**
   * El encierro: el foco no se sale y Escape cierra desde donde sea.
   *
   * Lleva también lo de devolver el foco a donde estaba. Ver `ui/panel.ts`,
   * que existe porque esto estaba escrito tres veces y mal las tres.
   */
  private readonly panel: Panel;

  constructor(root: HTMLElement, flightModelName: string) {
    this.root = root;
    root.innerHTML = armarPanel({
      titulo: t("credits.title"),
      panel: "credits",
      clase: "creditos__panel",
      acciones: [CERRAR()],
      cuerpo: `
        <!-- El nombre y debajo lo que es, sin una raya que los una. -->
        <p><strong>Óga Veve</strong><br />${t("app.tagline")}</p>
        <p>${t("credits.madeBy")}</p>
        <p class="creditos__destacado">${t("credits.educational")}</p>
        <!--
          **La canción del simulador**, que nació de él: su letra son frases
          del instructor y las luces que enseña el juego. Un enlace y no un
          vídeo incrustado, porque un reproductor de fuera dentro del juego
          trae sus cookies y su seguimiento, y aquí no entra ninguno —regla
          séptima de AGENTS.md—. Quien lo toca sale a YouTube sabiéndolo.
        -->
        <p>${t("credits.cancion")}
          <a href="${CANCION}" target="_blank" rel="noopener noreferrer">${t("credits.cancionEnlace")}</a></p>
        <p>${t("credits.terrain")}</p>
        <!--
          Y la del IGN, que es igual de obligatoria: los escenarios españoles
          vuelan sobre el MDT05 del PNOA-LiDAR y su licencia pide atribución.
          Ver scripts/ign-a-relieve.mjs y CREDITOS.md.
        -->
        <p>${t("credits.terrainEs")}</p>
        <!--
          Y la de Copernicus EMS, que da el cono de Tajogaite: sus condiciones
          piden citar la fuente a quien lo usa. Ver el ADR 0022.
        -->
        <p>${t("credits.terrainEms")}</p>
        <!--
          **Y las cuatro que faltaban.** OpenStreetMap, la ortofoto del PNOA,
          la de EOX sobre datos Sentinel y el modelo de la avioneta se cargan
          en el juego de verdad, y las cuatro licencias piden atribución **a
          quien lo usa**. Estaban anotadas en CREDITOS.md y en ningún sitio
          más, que es el error más fácil de cometer aquí porque por dentro
          parece hecho: un fichero del repositorio no lo abre nadie que juegue.
        -->
        <p>${t("credits.osm")}</p>
        <p>${t("credits.ortoEs")}</p>
        <p>${t("credits.ortoPy")}</p>
        <p>${t("credits.carta")}</p>
        <p>${t("credits.engine", { model: flightModelName })}</p>
        <p>${t("credits.licence")}</p>
        <!--
          La dedicatoria va la última y separada, porque no es un crédito de
          procedencia: es la única línea de esta pantalla que no está aquí
          por obligación legal.
        -->
        <p class="creditos__dedicatoria">${t("credits.dedication")}</p>
        <!--
          **Y debajo, el pie de Oksigenia**: la firma, el correo, el sello y
          las redes, como en el pie de todas sus webs. Debajo de la dedicatoria
          y no antes porque no es un crédito más, es el pie del panel; y aquí,
          en los créditos, porque es la pantalla de los mayores: por la portada
          y por el vuelo pasa un chico de cuatro años tocando, y a ese no se le
          pone delante un enlace que se lo lleva fuera del juego.
        -->
        ${pieDeOksigenia()}
      `,
    });
    this.panel = new Panel(root, () => this.hide());
    // El de cerrar es el mismo en todos los paneles desde que hay concha.
    root
      .querySelector('[data-accion="cerrar"]')
      ?.addEventListener("click", () => this.hide());
    root.addEventListener("click", (event) => {
      if (event.target === root) this.hide();
    });

    // Escape y el tabulador los lleva el encierro, y los lleva en `window`:
    // colgados de esta caja solo funcionaban mientras el foco siguiera dentro,
    // que era justo lo que fallaba. Criterios 2.1.2 y 2.4.3.
  }

  get visible(): boolean {
    return !this.root.hidden;
  }

  toggle(): void {
    if (this.root.hidden) this.show();
    else this.hide();
  }

  /**
   * Abre y **lleva el foco dentro**. Sin esto, quien navega con teclado abría
   * un diálogo modal y seguía tabulando por detrás, sobre el juego, sin
   * enterarse de que había algo abierto.
   */
  show(): void {
    this.panel.abrir();
  }

  hide(): void {
    this.panel.cerrar();
  }
}

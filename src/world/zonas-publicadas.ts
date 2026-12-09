/**
 * **Las zonas prohibidas, restringidas y peligrosas**, como las publica el
 * ENR 5.1 del AIP de su país (H222, issue #93).
 *
 * Una carta de verdad las lleva todas, y quien aprenda a volar aquí se las va a
 * encontrar el primer día que abra una: un contorno con un rayado por dentro,
 * su designación y sus dos límites. El Teide, que es donde empezó la regla de
 * las tres eses, es una de ellas: el parque nacional es la GCR151 y no se
 * sobrevuela por debajo del FL220.
 *
 * ## De dónde sale cada cosa
 *
 * - **Canarias**: AIP España, ENR 5.1 (ENAIRE, bajado el 09-12-2026), con su
 *   página en cada zona. No hay ninguna zona prohibida (GCP) en Canarias.
 *   Quedan fuera la GCR173 (Islas Salvajes, a 30° N, lejos de todo vuelo del
 *   juego) y la GCD79 (Canasur, entrenamiento militar mar adentro, cuyo
 *   contorno sigue en otra página que no se ha comprobado entera).
 * - **Paraguay**: el ENR 5.1 existe (GEN 0.4: páginas 5.1-1 a 5.1-3, del 04 NOV
 *   2021), pero no viene en el paquete de enmienda que hay bajado y la web de
 *   la DINAC no respondía al hacer esto. **No se pone ninguna**: una zona
 *   dibujada sin su fuente enseñaría un sitio que no existe.
 *
 * ## Los límites, tal cual
 *
 * Cada límite va como lo escribe el AIP —«FL220», «6500 ft ALT», «SFC»— y en
 * pies sobre el mar para las cuentas. «SFC» es el suelo: cero, porque por
 * debajo del suelo no se vuela. «UNL», sin techo.
 *
 * ## El horario
 *
 * Las de los parques son permanentes. Las peligrosas se activan por NOTAM, y
 * el juego no tiene NOTAM: se pintan siempre, como las pinta la carta, y se
 * cuentan como lo que son, sitios donde a veces hay tiro.
 */

import type { Sitio } from "./entre-aerodromos";

/** P, R o D: la letra que va en la designación (Anexo 11, 2.33.3 b). */
export type ClaseDeZona = "P" | "R" | "D";

/** Un límite vertical, escrito como en el AIP y en pies sobre el mar. */
export interface LimiteDeZona {
  readonly escrito: string;
  /** Pies sobre el mar; 0 el suelo y `Infinity` sin techo. */
  readonly pies: number;
}

export interface ZonaPublicada {
  /** La designación: «GCR151». */
  readonly id: string;
  /** El sector, cuando la zona tiene varios: «A». */
  readonly sector: string | null;
  readonly nombre: string;
  readonly clase: ClaseDeZona;
  /** El contorno, en grados, sin repetir el primero al final. */
  readonly contorno: readonly Sitio[];
  readonly superior: LimiteDeZona;
  readonly inferior: LimiteDeZona;
  /**
   * **Si el AIP prohíbe el sobrevuelo**: los parques nacionales, «prohibido el
   * sobrevuelo, excepto aeronaves de estado». Las de calidad del cielo del IAC
   * piden su autorización y las peligrosas, saber si están activas: a esas no
   * se les dice nada a quien entra, porque el control de verdad tampoco.
   */
  readonly sinSobrevuelo: boolean;
  /** La fuente: documento, página y fecha de la página. */
  readonly fuente: string;
}

/** «282048N 0162849W» en grados. Se escribe como en el AIP para poder cotejarlo. */
export function gradosDe(par: string): Sitio {
  const m = /^(\d{2})(\d{2})(\d{2})([NS]) (\d{3})(\d{2})(\d{2})([EW])$/.exec(par.trim());
  if (!m) throw new Error(`Coordenada mal escrita: ${par}`);
  const lat = Number(m[1]) + Number(m[2]) / 60 + Number(m[3]) / 3600;
  const lon = Number(m[5]) + Number(m[6]) / 60 + Number(m[7]) / 3600;
  return { lat: m[4] === "S" ? -lat : lat, lon: m[8] === "W" ? -lon : lon };
}

/** Un límite: «FL220», «6500 ft ALT», «SFC» o «UNL». */
export function limiteDe(escrito: string): LimiteDeZona {
  if (escrito === "SFC") return { escrito, pies: 0 };
  if (escrito === "UNL") return { escrito, pies: Infinity };
  const fl = /^FL(\d{3})$/.exec(escrito);
  if (fl) return { escrito, pies: Number(fl[1]) * 100 };
  const alt = /^(\d+) ft ALT$/.exec(escrito);
  if (alt) return { escrito, pies: Number(alt[1]) };
  throw new Error(`Límite mal escrito: ${escrito}`);
}

const R_TIERRA = 6371008;
const MILLA = 1852;

/**
 * Un círculo como contorno: cuarenta y ocho lados, que a cuarenta millas son
 * cinco millas de cuerda y se ven redondos en la carta y en la pantalla.
 */
function circulo(centro: string, millas: number): Sitio[] {
  const c = gradosDe(centro);
  const k = Math.cos((c.lat * Math.PI) / 180);
  const r = (millas * MILLA) / R_TIERRA * (180 / Math.PI);
  const puntos: Sitio[] = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * 2 * Math.PI;
    puntos.push({ lat: c.lat + r * Math.cos(a), lon: c.lon + (r * Math.sin(a)) / k });
  }
  return puntos;
}

/** Un polígono del AIP, quitando el último punto, que repite el primero. */
function poligono(...pares: string[]): Sitio[] {
  const p = pares.map(gradosDe);
  const a = p[0]!;
  const b = p[p.length - 1]!;
  if (p.length > 3 && a.lat === b.lat && a.lon === b.lon) p.pop();
  return p;
}

const ENR = "AIP España, ENR 5.1";

function zona(
  id: string,
  nombre: string,
  contorno: Sitio[],
  superior: string,
  inferior: string,
  pagina: string,
  sinSobrevuelo: boolean,
  sector: string | null = null,
): ZonaPublicada {
  const clase = id[2] as ClaseDeZona;
  return {
    id,
    sector,
    nombre,
    clase,
    contorno,
    superior: limiteDe(superior),
    inferior: limiteDe(inferior),
    sinSobrevuelo,
    fuente: `${ENR}-${pagina}`,
  };
}

/** Las zonas, por su ENR 5.1. Ver la cabecera. */
export const ZONAS_PUBLICADAS: readonly ZonaPublicada[] = [
  // ── Restringidas: los parques nacionales, «prohibido el sobrevuelo» ──
  zona("GCR151", "P.N. TEIDE", poligono(
    "282048N 0162849W", "281708N 0162925W", "281119N 0163526W", "281057N 0164039W",
    "281626N 0164450W", "281925N 0163808W", "282048N 0162849W",
  ), "FL220", "SFC", "11, WEF 02-OCT-25", true),
  zona("GCR148", "P.N. CALDERA DE TABURIENTE", poligono(
    "284546N 0175324W", "284556N 0175123W", "284434N 0175000W", "284052N 0174955W",
    "284037N 0175333W", "284311N 0175434W", "284546N 0175324W",
  ), "FL180", "SFC", "10, WEF 02-OCT-25", true),
  zona("GCR149", "P.N. GARAJONAY", poligono(
    "280943N 0171909W", "280956N 0171425W", "280741N 0171051W", "280512N 0171336W",
    "280554N 0171602W", "280943N 0171909W",
  ), "6500 ft ALT", "SFC", "10, WEF 02-OCT-25", true),
  zona("GCR150", "P.N. TIMANFAYA", poligono(
    "290354N 0134639W", "290004N 0134223W", "285835N 0134606W", "285910N 0135024W",
    "290224N 0134908W", "290354N 0134639W",
  ), "3500 ft ALT", "SFC", "11, WEF 02-OCT-25", true),

  // ── Restringidas: la calidad del cielo de los observatorios del IAC ──
  zona("GCR174", "IZAÑA", circulo("281800N 0163035W", 9.14), "FL210", "FL070", "15, WEF 02-OCT-25", false, "A"),
  zona("GCR174", "IZAÑA", circulo("281800N 0163035W", 12.0), "FL340", "FL210", "15, WEF 02-OCT-25", false, "B"),
  zona("GCR174", "IZAÑA", circulo("281800N 0163035W", 20.2), "UNL", "FL340", "15, WEF 02-OCT-25", false, "C"),
  zona("GCR175", "ROQUE DE LOS MUCHACHOS", circulo("284534N 0175234W", 15.8), "FL210", "FL070", "15, WEF 02-OCT-25", false, "A"),
  zona("GCR175", "ROQUE DE LOS MUCHACHOS", circulo("284534N 0175234W", 21.0), "FL340", "FL210", "15, WEF 02-OCT-25", false, "B"),
  zona("GCR175", "ROQUE DE LOS MUCHACHOS", circulo("284534N 0175234W", 38.2), "UNL", "FL340", "15, WEF 02-OCT-25", false, "C"),

  // ── Peligrosas: tiro, con actividad por NOTAM ──
  zona("GCD23", "MORISCOS", poligono(
    "282530N 0161625W", "281900N 0161005W", "281740N 0161515W", "282530N 0161625W",
  ), "6000 ft ALT", "SFC", "20, WEF 07-AUG-25", false),
  zona("GCD29", "S. ANDRÉS", poligono(
    "283000N 0161015W", "283100N 0160600W", "282600N 0160505W", "283000N 0161015W",
  ), "6000 ft ALT", "SFC", "21, WEF 19-MAR-26", false),
  zona("GCD74", "EL SOCORRO", poligono(
    "282106N 0162300W", "281600N 0162300W", "281520N 0161500W", "282020N 0161500W",
    "282106N 0162300W",
  ), "FL330", "SFC", "26, WEF 07-AUG-25", false),
  zona("GCD3", "PÁJARA", poligono(
    "282050N 0141300W", "282050N 0140920W", "281520N 0140920W", "281420N 0141300W",
    "282050N 0141300W",
  ), "6500 ft ALT", "SFC", "17, WEF 07-AUG-25", false),
  zona("GCD15", "MONTAÑA BERMEJA", poligono(
    "285800N 0134936W", "285800N 0134736W", "285712N 0134736W", "285712N 0134936W",
    "285800N 0134936W",
  ), "FL100", "SFC", "18, WEF 07-AUG-25", false),
  zona("GCD20", "BRIDA", poligono(
    "273000N 0160000W", "273000N 0153000W", "272000N 0153000W", "272000N 0160000W",
    "273000N 0160000W",
  ), "4000 ft ALT", "SFC", "19, WEF 07-AUG-25", false, "A"),
  zona("GCD20", "BRIDA", poligono(
    "272000N 0155007W", "264923N 0160917W", "264309N 0160740W", "263501N 0154201W",
    "271955N 0153645W", "272000N 0155007W",
  ), "FL280", "SFC", "19, WEF 07-AUG-25", false, "B"),
  zona("GCD51", "PANTERA", poligono(
    "275550N 0152144W", "275944N 0151640W", "275213N 0151620W", "275550N 0152144W",
  ), "4000 ft ALT", "SFC", "23, WEF 07-AUG-25", false),
  zona("GCD53", "GACELA", poligono(
    "281008N 0152422W", "281639N 0151927W", "281639N 0153138W", "281008N 0152422W",
  ), "FL320", "SFC", "24, WEF 07-AUG-25", false),
  zona("GCD54", "JIRAFA", poligono(
    "281008N 0152510W", "281218N 0151906W", "280530N 0152008W", "280939N 0152510W",
    "281008N 0152510W",
  ), "4000 ft ALT", "SFC", "24, WEF 07-AUG-25", false),
  zona("GCD75", "LA ISLETA", poligono(
    "280930N 0152400W", "280930N 0152600W", "281100N 0152600W", "281100N 0152400W",
    "280930N 0152400W",
  ), "6500 ft ALT", "SFC", "26, WEF 07-AUG-25", false),
];

/** El rótulo de la carta: la designación con su sector, y encima el techo sobre el suelo. */
export function rotuloDe(z: ZonaPublicada): { nombre: string; limites: string } {
  return {
    nombre: z.sector ? `${z.id} ${z.sector}` : z.id,
    limites: `${z.superior.escrito}/${z.inferior.escrito}`,
  };
}

/** Un punto en metros desde `o`: este y norte, la misma cuenta que `dondeCae`. */
function enMetros(o: Sitio, p: Sitio): { e: number; n: number } {
  const k = Math.cos((((o.lat + p.lat) / 2) * Math.PI) / 180);
  return {
    e: (R_TIERRA * (p.lon - o.lon) * Math.PI * k) / 180,
    n: (R_TIERRA * (p.lat - o.lat) * Math.PI) / 180,
  };
}

/** Si un sitio cae dentro del contorno de la zona (en planta, sin mirar la altura). */
export function dentroDelContorno(z: ZonaPublicada, p: Sitio): boolean {
  let dentro = false;
  const c = z.contorno;
  for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
    const a = c[i]!;
    const b = c[j]!;
    if (a.lat > p.lat !== b.lat > p.lat && p.lon < ((b.lon - a.lon) * (p.lat - a.lat)) / (b.lat - a.lat) + a.lon)
      dentro = !dentro;
  }
  return dentro;
}

/** Millas del sitio al borde de la zona, en planta. Cero si está dentro. */
export function millasAlBorde(z: ZonaPublicada, p: Sitio): number {
  if (dentroDelContorno(z, p)) return 0;
  let mejor = Infinity;
  const c = z.contorno;
  for (let i = 0; i < c.length; i++) {
    const a = enMetros(p, c[i]!);
    const b = enMetros(p, c[(i + 1) % c.length]!);
    const dx = b.e - a.e;
    const dy = b.n - a.n;
    const l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.max(0, Math.min(1, -(a.e * dx + a.n * dy) / l2)) : 0;
    mejor = Math.min(mejor, Math.hypot(a.e + t * dx, a.n + t * dy));
  }
  return mejor / MILLA;
}

/** Si unos pies sobre el mar caen entre los dos límites de la zona. */
export function entreSusLimites(z: ZonaPublicada, pies: number): boolean {
  return pies >= z.inferior.pies && pies <= z.superior.pies;
}

/**
 * **Hasta dónde se miran las zonas**, millas desde el campo del escenario: las
 * cuarenta del rango más abierto de la pantalla de navegación, más el lado de
 * la isla. Más lejos no caben ni en la carta ni en el cielo que se dibuja.
 */
export const ZONAS_A_LA_VISTA = 60;

/** Las zonas con algún punto a menos de `millas` del sitio. */
export function zonasCerca(p: Sitio, millas: number): ZonaPublicada[] {
  return ZONAS_PUBLICADAS.filter((z) => millasAlBorde(z, p) <= millas);
}

/**
 * **A cuántas millas del borde se cuenta una zona**: dos, que a la velocidad de
 * una avioneta es un minuto y en un reactor algo menos. Lo bastante lejos para
 * rodearla con un viraje tranquilo, y lo bastante cerca para que se vea en la
 * ventana lo que se cuenta.
 */
export const ZONA_CERCA = 2;

/** Dónde cae en grados un punto del mundo de `o`: la vuelta de `dondeCae`. */
export function sitioDe(o: Sitio, x: number, z: number): Sitio {
  const lat = o.lat - (z / R_TIERRA) * (180 / Math.PI);
  const k = Math.cos((((o.lat + lat) / 2) * Math.PI) / 180);
  return { lat, lon: o.lon + (x / (R_TIERRA * k)) * (180 / Math.PI) };
}

/**
 * **La zona de sobrevuelo prohibido que se está a punto de pisar**, o en la que
 * ya se está: a menos de `millas` del borde y entre sus límites; la más
 * cercana. Es lo que mira la instructora.
 *
 * Las de calidad del cielo del IAC no cuentan: se cruzan con la autorización
 * que el AIP manda pedir al IAC, y el tráfico que llega a La Palma pasa por la
 * de Roque de los Muchachos en cada bajada. Contarla en cada vuelo enseñaría
 * que cada llegada a La Palma se mete donde no debe, y eso no es verdad.
 *
 * Las peligrosas tampoco: se activan por NOTAM, el juego no tiene NOTAM, y la
 * GCD23 queda junto a la final de la 30 de Los Rodeos. Contarla en cada
 * llegada sería un aviso de algo que casi nunca está activo.
 */
export function zonaDelante(p: Sitio, pies: number, millas: number): { zona: ZonaPublicada; dentro: boolean } | null {
  let mejor: { zona: ZonaPublicada; dentro: boolean; d: number } | null = null;
  for (const z of ZONAS_PUBLICADAS) {
    if (!z.sinSobrevuelo || !entreSusLimites(z, pies)) continue;
    const d = millasAlBorde(z, p);
    if (d > millas) continue;
    if (!mejor || d < mejor.d) mejor = { zona: z, dentro: d === 0, d };
  }
  return mejor ? { zona: mejor.zona, dentro: mejor.dentro } : null;
}

/**
 * El relieve medido: de dónde sale y cómo se carga.
 *
 * Sale de **Copernicus DEM GLO-30**, que se puede usar comercialmente y gratis
 * con atribución obligatoria. Ver `docs/adr/0005-que-se-puede-comprar.md` y el
 * extractor en `scripts/copernicus-a-relieve.mjs`.
 *
 * Se carga aparte del paquete principal por dos razones. Son trescientos
 * kilobytes por escenario y solo los usan los que tienen aeródromo real; y el
 * terreno se construye de forma síncrona, así que pedirle al constructor del
 * juego que espere una descarga habría teñido de asíncrono medio motor. Se
 * pide antes, se pasa hecho.
 *
 * Vive aquí y no en `main.ts` porque lo necesitan dos: el juego y las
 * herramientas de comprobación. Cuando estaba solo en el arranque, el
 * comprobador de escenarios seguía mirando el relieve generado y decía que
 * Asunción tenía el once por ciento bajo el agua **después** de haberlo
 * arreglado.
 */

import { vecesLejosDe, type Scenario } from "./scenarios";
import { conPlazo, PLAZO_DE_DATO } from "../datos/con-plazo";
import { cargarParches } from "./parches-de-relieve";
import { cargarLagos } from "./lagos";
import { cargarLagunas } from "./lagunas";
import { descomprimirGzip } from "../navegador-viejo";
import { enLosDosTriangulos } from "./terrain";

/**
 * Con `import.meta.glob` y no con una URL construida a mano.
 *
 * Así Vite emite el fichero al empaquetar y le pone su huella. Una ruta
 * relativa a `import.meta.url` funciona en desarrollo y desaparece en
 * producción, que es la clase de fallo que solo se ve una vez desplegado.
 */
const RELIEVES = import.meta.glob("../../data/terrain/*.bin", {
  query: "?url",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** ¿Hay relieve medido para este escenario? */
export function hayRelieve(id: string): boolean {
  return Object.keys(RELIEVES).some((k) => k.endsWith(`/${id}.bin`));
}

/**
 * Carga el relieve de un escenario, o `undefined` si no hay o si falla.
 *
 * Que falle no puede dejar a nadie sin volar: sin mapa se juega con el relieve
 * generado, que es lo que había antes y sigue funcionando.
 */
export async function cargarRelieve(id: string): Promise<Scenario["relieve"]> {
  const ruta = Object.entries(RELIEVES).find(([k]) =>
    k.endsWith(`/${id}.bin`),
  )?.[1];
  if (!ruta) return undefined;
  try {
    // Con plazo: sin él, una petición que se queda a medias para el arranque
    // entero y en silencio. Ver `datos/con-plazo.ts`.
    const res = await conPlazo(fetch(ruta), PLAZO_DE_DATO, `el relieve de ${id}`);
    if (!res?.ok) return undefined;
    const datos = new Int16Array(await descomprimir(await res.arrayBuffer()));
    const resolucion = Math.round(Math.sqrt(datos.length));
    return resolucion * resolucion === datos.length
      ? { datos, resolucion }
      : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Los bytes del relieve, descomprimidos si vienen en gzip.
 *
 * Al empaquetar se comprimen —ver `relievesComprimidos` en `vite.config.ts`—
 * y en desarrollo llegan en crudo, así que se mira la cabecera. No se puede
 * confundir: `1f 8b` leído como el primer entero sería una cota de -29 921 m.
 *
 * Sin `DecompressionStream` (Firefox antes del 113, el de una pizarra con
 * Android 8) se lanzaba, y quien llama se quedaba con el relieve generado: un
 * Teide inventado. Ahora lo descomprime `desgzip`, a mano y más despacio.
 */
export async function descomprimir(bytes: ArrayBuffer): Promise<ArrayBuffer> {
  const v = new Uint8Array(bytes, 0, Math.min(2, bytes.byteLength));
  if (v[0] !== 0x1f || v[1] !== 0x8b) return bytes;
  return descomprimirGzip(bytes);
}

/**
 * **El mapa fino sacado del horizonte, cuando el suyo no llega.**
 *
 * Que la descarga del relieve fino falle no puede dejar a nadie sin volar, y
 * por eso `cargarRelieve` devuelve `undefined` y el campo se monta igual. Lo
 * que se montaba era el relieve **inventado** de `generarHeightfield`: en una
 * isla de verdad, dieciocho kilómetros de lomas puntiagudas en el sitio del
 * aeropuerto, metidas en el hueco que el horizonte deja para el mapa fino
 * —ver `huecosDelHorizonte` en `terrain.ts`—. Se vio en el banco de H151
 * cortando la descarga del de Los Rodeos.
 *
 * El horizonte del mismo campo cubre ese cuadrado con el relieve de verdad, a
 * trescientos metros por muestra y en el mismo marco, así que se saca de ahí:
 * cada nudo del mapa fino con la cota que dibujaría la malla del horizonte en
 * ese punto, repartida en sus dos triángulos. Más liso que el fino, y real; y
 * en el borde del hueco casa con el horizonte, que es el mismo dato.
 */
export function relieveDesdeElHorizonte(
  escenario: Pick<Scenario, "size" | "segments" | "vecesLejos">,
  lejano: NonNullable<Scenario["relieveLejano"]>,
): NonNullable<Scenario["relieve"]> {
  const n = escenario.segments + 1;
  const paso = escenario.size / escenario.segments;
  const lado = escenario.size * vecesLejosDe(escenario);
  const m = lejano.resolucion;
  const pasoLejos = lado / (m - 1);
  const ultima = m - 1;
  const h = (col: number, fila: number): number =>
    lejano.datos[Math.min(ultima, Math.max(0, fila)) * m + Math.min(ultima, Math.max(0, col))]!;
  const datos = new Int16Array(n * n);
  for (let fila = 0; fila < n; fila++) {
    const gz = (-escenario.size / 2 + fila * paso + lado / 2) / pasoLejos;
    const f = Math.min(ultima - 1, Math.max(0, Math.floor(gz)));
    for (let col = 0; col < n; col++) {
      const gx = (-escenario.size / 2 + col * paso + lado / 2) / pasoLejos;
      const c = Math.min(ultima - 1, Math.max(0, Math.floor(gx)));
      datos[fila * n + col] = Math.round(enLosDosTriangulos(h, c, f, gx - c, gz - f));
    }
  }
  return { datos, resolucion: n };
}

/**
 * El escenario con sus dos relieves puestos, si los tiene.
 *
 * Los dos se piden a la vez y no uno detrás de otro: son dos ficheros de
 * trescientos y pico kilobytes que no dependen entre sí, y encadenarlos era
 * duplicar la espera del arranque sin ningún motivo.
 */
export async function conRelieve(
  escenario: Scenario,
  /**
   * Si es el mundo en el que se vuela, y no un vecino: solo ese dibuja el
   * horizonte, y con él los parches de relieve fino y los lagos que caen en
   * él. Un vecino los bajaría para nada. Ver `MundoVecino`.
   */
  deCasa = false,
): Promise<Scenario> {
  const dentro = deCasa ? cuadradoDelHorizonte(escenario) : null;
  const [relieve, relieveLejano, parches, lagos, lagunas] = await Promise.all([
    cargarRelieve(escenario.id),
    cargarRelieve(`${escenario.id}-lejos`),
    dentro
      ? cargarParches(
          (f) => dentro(f),
          descomprimir,
          (url) => conPlazo(fetch(url), PLAZO_DE_DATO, `el parche ${url}`),
        )
      : Promise.resolve([]),
    dentro ? cargarLagos(dentro) : Promise.resolve([]),
    /*
     * Las lagunas, también en un vecino: van en su mapa fino, que es donde
     * se posa quien vuela hasta él, y su terreno es el que contesta si allí
     * hay agua. Ver `MundoVecino.agua`.
     */
    cargarLagunas(escenario.id, (url) => conPlazo(fetch(url), PLAZO_DE_DATO, `las lagunas de ${escenario.id}`)),
  ]);
  if (!relieve && !relieveLejano) return escenario;
  // Sin su mapa fino, el de su horizonte: ver `relieveDesdeElHorizonte`.
  const fino = relieve ?? (relieveLejano ? relieveDesdeElHorizonte(escenario, relieveLejano) : undefined);
  return {
    ...escenario,
    ...(fino ? { relieve: fino } : {}),
    ...(relieveLejano ? { relieveLejano } : {}),
    // Sin horizonte no hay dónde ponerlos.
    ...(relieveLejano && parches.length ? { parches } : {}),
    ...(relieveLejano && lagos.length ? { lagos } : {}),
    // Solo con el mapa fino medido: sus cotas son las de ese mapa.
    ...(relieve && lagunas.length ? { lagunas } : {}),
  };
}

/**
 * Si un recuadro en grados toca el mapa del horizonte de un escenario, con la
 * proyección de sus mapas. `null` si no tiene aeródromo con coordenadas.
 */
function cuadradoDelHorizonte(
  escenario: Scenario,
): ((c: { sur: number; norte: number; oeste: number; este: number }) => boolean) | null {
  const o = escenario.aerodrome?.origin;
  if (!o) return null;
  const mitad = (escenario.size * vecesLejosDe(escenario)) / 2;
  const R = 6371008;
  const dLat = (mitad / (R * Math.PI)) * 180;
  const dLon = dLat / Math.cos((o.lat * Math.PI) / 180);
  return (c) =>
    c.norte > o.lat - dLat && c.sur < o.lat + dLat && c.este > o.lon - dLon && c.oeste < o.lon + dLon;
}

/**
 * **Las medidas del HUD, escritas en quien las lee y no en su raíz** (#198, ADR
 * 0028, enmienda H297).
 *
 * El HUD se mide a sí mismo —lo que baja la barra, lo que ocupa el rincón, dónde
 * empieza la columna de mandos— y deja lo medido en variables de CSS para que la
 * hoja coloque lo demás. Se escribían en la raíz, `.hud`, y una variable que
 * cambia en un elemento obliga al navegador a rehacer el estilo de todo lo que
 * cuelga de él antes de que nadie vuelva a medir: en la raíz son los 1.219
 * elementos del HUD, de 9 a 15 ms a ×4 cada vez; en el rincón, 0,2 (H293). Al
 * saltar se escriben lo de la barra y `--arriba-alto` uno detrás de otro, con una
 * medida entre medias, y eran dos pasadas enteras.
 *
 * Así que cada medida se escribe **solo en las cajas que la leen**, y las cuentas
 * que la hoja hacía con ellas en la raíz —`--aparte-arriba`, `--franja`,
 * `--lee-izquierda`, `--lee-derecha`, `--debajo-del-rincon`— se hacen en esas
 * mismas cajas. Quién lee qué está aquí y en ningún otro sitio:
 * `medidas-del-hud.test.ts` lo saca de la hoja y falla si no coincide.
 */

/** El subtítulo de la instructora y el aviso, dentro de su franja de abajo. */
const SUBTITULO = '.hud__abajo > [data-hud="hint"]';
const AVISO = ".hud__abajo > .aviso-hud";

/**
 * Quién lee cada medida, contando las cuentas de la hoja que salen de ella.
 * El cuadro de instrumentos y la columna de mandos, que son de lo más grande
 * del HUD, solo reciben la suya.
 */
export const LECTORES = {
  "--alto-de-la-barra": [".rincon", ".tutor", ".torre", SUBTITULO, AVISO, ".mapa"],
  "--columna-ancho": [".rincon", ".cuadro"],
  "--columna-izquierda": [".torre", SUBTITULO, AVISO],
  "--columna-abajo": [".rincon", ".tutor", ".torre", SUBTITULO, AVISO],
  "--vistas-derecha": [".torre", SUBTITULO, AVISO],
  "--vistas-bajan": [".torre", SUBTITULO],
  "--arriba-alto": [".rincon", ".tutor", ".torre", SUBTITULO, AVISO, ".llamada"],
  "--rincon-alto": [".hud__derecha", ".tutor", ".torre", SUBTITULO],
  "--rincon-alto-mandos": [".hud__derecha"],
  "--rincon-izquierda": [".torre", SUBTITULO],
  "--rincon-derecha": [".torre", SUBTITULO],
  "--subtitulo-alto": [".tutor", ".torre", AVISO],
  "--torre-alto": [".rincon", ".tutor", SUBTITULO, AVISO],
  "--panel-alto": [".tutor", SUBTITULO, AVISO],
} as const satisfies Record<string, readonly string[]>;

export type Medida = keyof typeof LECTORES;

const TODOS = [...new Set(Object.values(LECTORES).flat())].join(", ");

/**
 * Lo último escrito en cada HUD, para dárselo a un lector que nazca después:
 * la elección de la llamada se pone y se quita sola. Ver `ponerLasMedidas`.
 */
const escritas = new WeakMap<HTMLElement, Map<Medida, string | null>>();

/**
 * Escribe de una vez las medidas en los lectores de `raiz`; `null` la quita.
 *
 * Escribir lo mismo que ya había no cuesta nada: el navegador no da por
 * cambiado un estilo en línea que se queda igual.
 */
export function escribirMedidas(
  raiz: HTMLElement,
  medidas: Partial<Record<Medida, string | null>>,
): void {
  const guardadas = escritas.get(raiz) ?? new Map<Medida, string | null>();
  escritas.set(raiz, guardadas);
  const lista = Object.entries(medidas) as [Medida, string | null][];
  for (const [nombre, valor] of lista) guardadas.set(nombre, valor);
  for (const el of raiz.querySelectorAll<HTMLElement>(TODOS)) escribirEn(el, lista);
}

/** Una medida sola. Ver `escribirMedidas`. */
export function escribirMedida(raiz: HTMLElement, nombre: Medida, valor: string | null): void {
  escribirMedidas(raiz, { [nombre]: valor });
}

/**
 * Lo medido hasta ahora, a un lector que se acaba de poner en `raiz`: lo
 * que ya estaba lo recibió al escribirse, y él no estaba.
 */
export function ponerLasMedidas(raiz: HTMLElement, el: HTMLElement): void {
  const guardadas = escritas.get(raiz);
  if (guardadas) escribirEn(el, [...guardadas]);
}

function escribirEn(el: HTMLElement, lista: readonly (readonly [Medida, string | null])[]): void {
  for (const [nombre, valor] of lista) {
    if (!LECTORES[nombre].some((s) => el.matches(s))) continue;
    if (valor === null) el.style.removeProperty(nombre);
    else el.style.setProperty(nombre, valor);
  }
}

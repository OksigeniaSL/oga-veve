/**
 * **Cuándo sale el arco de agua** (#143): los bomberos del aeropuerto, uno a
 * cada lado de la calle de rodaje, disparando el agua en arco por encima, y el
 * avión pasando por debajo hacia su puesto.
 *
 * Es una costumbre de verdad, y alegre: el *water salute*. Se hace a un avión
 * que llega, nunca a uno que sale —el procedimiento del aeropuerto de Tampa,
 * S343.02, solo lo considera «for arriving aircraft»—, y por pocas razones,
 * las que recoge la Wikipedia inglesa en «Water salute»: el primer vuelo de
 * una compañía o de un tipo de avión a un aeropuerto, la inauguración de una
 * ruta y la jubilación de un comandante, de un controlador o de alguien del
 * aeropuerto. No es una medalla: es una bienvenida o una despedida.
 *
 * ## Las tres razones, leídas de lo guardado
 *
 * Nada de sorteos: sale cuando pasa algo que el juego ya sabe, y una vez por
 * motivo.
 *
 * - **El primer vuelo con un tipo de avión**: la primera vez que se aterriza
 *   en la pista con él, en un aeródromo con bomberos o sin ellos. En uno sin
 *   servicio no hay arco —no hay quien lo haga— y el tipo ya no es nuevo.
 * - **La primera vez de una ruta**: un destino nuevo con ese avión, viniendo
 *   de otro campo. Dar vueltas en el mismo campo no es una ruta.
 * - **El último aterrizaje de un comandante que se jubila**: el primero en la
 *   pista con `HORAS_DE_JUBILARSE` horas en el cuaderno y las cuatro barras.
 *   Este espera a un campo con bomberos, porque el último vuelo de un
 *   comandante se planea para acabar en casa, donde lo despiden los suyos.
 *
 * Si coinciden dos en la misma toma, sale un arco, por la que más pesa: la
 * jubilación, luego el tipo y luego la ruta. Lo demás se apunta igual.
 *
 * ## Por qué ciento cincuenta horas
 *
 * Un comandante de línea se jubila con unas veinte mil, y el juego no cuenta
 * así: aquí se es piloto con tres aterrizajes. Lo que manda es el sitio de la
 * cifra en el cuaderno. La hazaña más grande de horas que da el álbum es
 * **cien horas** (`CIEN_HORAS`, el sello de comandante), y la jubilación va
 * después: ciento cincuenta, la mitad más. Con media hora de aire al día es
 * casi un año entero volando, que es raro, y se llega sin trucos. Y pide las
 * cuatro barras, porque lo que se despide es un comandante.
 *
 * Todo queda en el progreso del perfil, sin datos de nadie: qué tipos han
 * tocado pista, qué destinos con cada uno y si ya hubo despedida.
 */

import { leerProgreso, ponerProgreso } from "../datos/guardado";

/** Por qué sale. El orden es el de prioridad: ver la cabecera. */
export type MotivoDelArco = "jubilacion" | "tipo" | "ruta";

/** Las horas con las que se jubila un comandante en este juego. Ver la cabecera. */
export const HORAS_DE_JUBILARSE = 150;

/** Las barras de un comandante: las que tiene que llevar quien se jubila. */
export const BARRAS_DE_COMANDANTE = 4;

/** Lo que se guarda. */
export interface LoDelArco {
  /** Los tipos con los que ya se ha aterrizado en la pista, por su `id`. */
  readonly tipos: readonly string[];
  /** Los destinos de ruta ya hechos con cada tipo: `tipo>destino`. */
  readonly rutas: readonly string[];
  /** Si ya hubo despedida. */
  readonly jubilado: boolean;
}

export const NADA_DEL_ARCO: LoDelArco = { tipos: [], rutas: [], jubilado: false };

/** Una toma que cuenta, con lo que hace falta para decidir. */
export interface TomaDelArco {
  /** El tipo de avión, por su `id`. */
  readonly tipo: string;
  /** De qué campo salió, por el `id` de su escenario; vacío si no se sabe. */
  readonly salida: string;
  /** Y en cuál ha tocado. */
  readonly llegada: string;
  /** Las horas del cuaderno, en segundos, contando las de este vuelo. */
  readonly segundos: number;
  /** Las barras del grado de ahora. */
  readonly barras: number;
  /** Si en este campo hay bomberos que puedan hacer el arco. */
  readonly hayBomberos: boolean;
}

const deRuta = (tipo: string, destino: string): string => `${tipo}>${destino}`;

/** Si esta toma es la de una ruta: de un campo a otro. */
const esRuta = (t: TomaDelArco): boolean => !!t.salida && t.salida !== t.llegada;

/** Si quien aterriza ya se jubila con esta toma. */
export function seJubila(segundos: number, barras: number): boolean {
  return segundos >= HORAS_DE_JUBILARSE * 3600 && barras >= BARRAS_DE_COMANDANTE;
}

/**
 * **Por qué sale el arco en esta toma**, o `null` si no sale. Solo mira: lo
 * que se apunta lo dice `apuntarLaToma`.
 */
export function motivoDelArco(antes: LoDelArco, toma: TomaDelArco): MotivoDelArco | null {
  if (!toma.hayBomberos) return null;
  if (!antes.jubilado && seJubila(toma.segundos, toma.barras)) return "jubilacion";
  if (!antes.tipos.includes(toma.tipo)) return "tipo";
  if (esRuta(toma) && !antes.rutas.includes(deRuta(toma.tipo, toma.llegada))) return "ruta";
  return null;
}

/**
 * **Y lo que queda apuntado después de esta toma**, salga o no salga el arco:
 * el tipo ya ha tocado pista y el destino ya está hecho con él. La despedida
 * se apunta solo cuando se hace, que es cuando hay bomberos para hacerla.
 */
export function apuntarLaToma(antes: LoDelArco, toma: TomaDelArco): LoDelArco {
  const motivo = motivoDelArco(antes, toma);
  const ruta = deRuta(toma.tipo, toma.llegada);
  return {
    tipos: antes.tipos.includes(toma.tipo) ? antes.tipos : [...antes.tipos, toma.tipo],
    rutas: !esRuta(toma) || antes.rutas.includes(ruta) ? antes.rutas : [...antes.rutas, ruta],
    jubilado: antes.jubilado || motivo === "jubilacion",
  };
}

/** Dónde vive, dentro del progreso del perfil. */
const LLAVE = "arcoDeAgua";

const textos = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string"))] : [];

/**
 * Lo guardado. **Y aguanta lo que sea**, como el cuaderno: lo que no se
 * entiende vale como nada hecho, y se vuela igual.
 */
export function leerLoDelArco(): LoDelArco {
  try {
    const d = leerProgreso(LLAVE) as Partial<Record<keyof LoDelArco, unknown>> | undefined;
    if (!d || typeof d !== "object") return NADA_DEL_ARCO;
    return { tipos: textos(d.tipos), rutas: textos(d.rutas), jubilado: d.jubilado === true };
  } catch {
    return NADA_DEL_ARCO;
  }
}

/** Y lo guarda. */
export function guardarLoDelArco(lo: LoDelArco): void {
  ponerProgreso(LLAVE, lo);
}

/**
 * **Quién lo cuenta, y con qué frase.** Con pasaje, la comandante por la
 * megafonía, en los cuatro peldaños: es lo que haría quien manda el avión con
 * la gente mirando por la ventanilla. Sin pasaje, la instructora en los tres
 * peldaños de abajo; en el de cabina, nadie: el arco se cuenta solo. La torre
 * no lo dice, que en la frecuencia del juego cada frase lleva la matrícula y
 * sus piezas, y esto es una costumbre del aeropuerto, no una autorización.
 */
export function quienLoCuenta(
  motivo: MotivoDelArco,
  conPasaje: boolean,
  explicaLaInstructora: boolean,
): { readonly quien: "comandante" | "instructora"; readonly clave: string } | null {
  if (conPasaje) return { quien: "comandante", clave: `arco.comandante.${motivo}` };
  if (explicaLaInstructora) return { quien: "instructora", clave: `arco.instructora.${motivo}` };
  return null;
}

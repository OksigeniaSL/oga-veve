/**
 * **La curva de potencia viva**, la tercera pieza de las gafas de física (#40).
 *
 * Dos curvas y un punto, para este avión, a esta altura, con este peso y con
 * lo que lleve fuera:
 *
 * - **la potencia que hace falta para volar nivelado** a cada velocidad: la
 *   resistencia del modelo a esa velocidad por la velocidad. Tiene forma de U.
 *   Por la derecha sube porque el aire frena más cuanto más deprisa; por la
 *   izquierda sube porque, despacio, el ala tiene que ir con más ángulo para
 *   sostener el mismo peso, y ese ángulo frena (la inducida). El fondo es la
 *   velocidad que menos motor pide, y por debajo de él ir más despacio pide
 *   **más** motor, no menos: el segundo régimen, «detrás de la curva», donde
 *   tirar del morro para no bajar frena el avión y lo hunde más;
 * - **la que da el motor a fondo**: el empuje con el gas entero a esa
 *   velocidad, por la velocidad;
 * - y **el punto, que es el avión**: su velocidad indicada y la potencia que
 *   está dando ahora el motor, el empuje del último paso por la velocidad
 *   verdadera. Nivelado y quieto cae encima de la curva; por encima de ella
 *   sobra motor y el avión sube o acelera, y por debajo falta y baja o frena.
 *
 * **Nada de esto es una fórmula aparte.** La regla del issue manda: la
 * resistencia sale de `empujeQueSostiene` y el empuje a fondo de `empujeLleno`,
 * que son las cuentas del modelo (`flight/fdm.ts`) —las mismas con las que
 * `gasPara` busca el gas de una velocidad y el paso mueve el avión—. Si un día
 * cambian, la curva cambia con ellas sin tocar este fichero.
 *
 * Lo que no cuenta, y por qué: es la potencia **para volar recto y
 * nivelado**, con el peso entero en el ala. Virando, el ala carga más y frena
 * más, y el avión que vira nivelado se ve por encima de la curva: es lo que
 * pasa. Y la parte que frena el pie (`resistenciaDelTimon`) y la del ala ya
 * en pérdida tampoco entran: nivelado y con el pie quieto no las hay.
 */

import { conMasa, type AircraftConfig } from "./aircraft";
import { AIRE_ESTANDAR, type Aire, GRAVITY, SEA_LEVEL_DENSITY, airDensity } from "./atmosphere";
import { empujeLleno, empujeQueSostiene } from "./fdm";
import { perdidaCon } from "./velocidades-de-despegue";

const NUDO = 0.514444;

/** Lo que mueve la curva: si cambia, se vuelve a contar. */
export interface LoQueMueveLaCurva {
  /** La altura, m. */
  readonly altura: number;
  readonly aire?: Aire;
  /** Lo que pesa el avión, N: el del último paso. */
  readonly peso: number;
  readonly flaps: number;
  readonly tren: number;
  readonly aerofrenos: number;
  /** La parte del empuje a fondo de los motores en marcha. Ver `Fuerzas.motores`. */
  readonly motores: number;
}

/** Un punto de la curva. Las velocidades en m/s y las potencias en W. */
export interface PuntoDeLaCurva {
  readonly indicada: number;
  readonly verdadera: number;
  /** La que hace falta para volar nivelado a esa velocidad. */
  readonly necesaria: number;
  /** La que da el motor a fondo a esa velocidad. */
  readonly disponible: number;
}

export interface CurvaDePotencia {
  /** De la pérdida con esos flaps hacia arriba, en indicada creciente. */
  readonly puntos: readonly PuntoDeLaCurva[];
  /** **El fondo**: la velocidad que menos motor pide para volar nivelado. */
  readonly fondo: PuntoDeLaCurva;
  /** Y donde más le sobra al motor: la de subir más deprisa, la Vy. */
  readonly sobraMas: PuntoDeLaCurva;
}

/**
 * **Un punto de la curva**, a esa indicada, con las cuentas del modelo.
 *
 * La indicada pasa a verdadera con la densidad de esa altura, que es como la
 * pasa el anemómetro (`indicatedAirspeed`): la U es la misma en indicada a
 * cualquier altura, pero la potencia que pide crece con la verdadera, y por eso
 * arriba la curva sube.
 */
export function puntoDeLaCurva(
  ficha: AircraftConfig,
  m: LoQueMueveLaCurva,
  indicada: number,
): PuntoDeLaCurva {
  return puntoCon(conMasa(ficha, m.peso / GRAVITY), m, indicada);
}

/** Lo mismo con el avión ya con su masa, que la curva lo pide doscientas veces. */
function puntoCon(avion: AircraftConfig, m: LoQueMueveLaCurva, indicada: number): PuntoDeLaCurva {
  const aire = m.aire ?? AIRE_ESTANDAR;
  const rho = airDensity(m.altura, aire);
  const verdadera = indicada * Math.sqrt(SEA_LEVEL_DENSITY / rho);
  const resistencia = empujeQueSostiene(avion, {
    altura: m.altura,
    verdadera,
    aire,
    flaps: m.flaps,
    tren: m.tren,
    aerofrenos: m.aerofrenos,
    pendiente: 0,
  });
  const aFondo = empujeLleno(avion, rho, verdadera) * m.motores;
  return { indicada, verdadera, necesaria: resistencia * verdadera, disponible: aFondo * verdadera };
}

/** Cuántos puntos lleva la curva dibujada: más no se ven en una tarjeta de 150 px. */
export const PUNTOS_DE_LA_CURVA = 40;

/**
 * **La curva de este avión con esto**, desde la pérdida con esos flaps hasta
 * `hasta` (indicada, m/s).
 *
 * Empieza en la pérdida porque por debajo no hay vuelo nivelado: el ala no da
 * lo que pesa el avión a ningún ángulo. Es lo que hace `gasPara`, que más
 * despacio que la pérdida pide el gas de la pérdida.
 *
 * El fondo y la Vy se buscan con un paso más fino que el del dibujo, para que
 * la cifra no salte de un punto al siguiente.
 */
export function curvaDePotencia(
  ficha: AircraftConfig,
  m: LoQueMueveLaCurva,
  hasta: number,
  puntos = PUNTOS_DE_LA_CURVA,
): CurvaDePotencia {
  const avion = conMasa(ficha, m.peso / GRAVITY);
  const desde = perdidaCon(avion, m.flaps);
  const tope = Math.max(desde * 1.2, hasta);
  const lista: PuntoDeLaCurva[] = [];
  for (let i = 0; i < puntos; i++)
    lista.push(puntoCon(avion, m, desde + ((tope - desde) * i) / (puntos - 1)));
  let fondo = lista[0]!;
  let sobraMas = lista[0]!;
  const fino = 4 * puntos;
  for (let i = 0; i <= fino; i++) {
    const p = puntoCon(avion, m, desde + ((tope - desde) * i) / fino);
    if (p.necesaria < fondo.necesaria) fondo = p;
    if (p.disponible - p.necesaria > sobraMas.disponible - sobraMas.necesaria) sobraMas = p;
  }
  return { puntos: lista, fondo, sobraMas };
}

/**
 * **Los ejes del dibujo, fijos para cada avión**: de la pérdida con todos los
 * flaps a la velocidad más alta que alcanza nivelado y limpio al nivel del
 * mar —sin pasar de su VMO—, y de cero a lo que da el motor a fondo ahí.
 *
 * Fijos a propósito: si la escala se ajustara a cada curva, sacar los flaps no
 * movería nada en la pantalla, y lo que se enseña es justo que la curva sube.
 * Con la masa de la ficha y el aire de las tablas; lo que cambie el día se ve
 * moverse dentro de estos ejes.
 */
export interface EjesDeLaCurva {
  /** Indicadas, m/s. */
  readonly desde: number;
  readonly hasta: number;
  /** Potencia, W: lo que mide el eje de arriba abajo. */
  readonly potencia: number;
}

export function ejesDeLaCurva(ficha: AircraftConfig): EjesDeLaCurva {
  // Con todos los flaps, en el avión que los lleva.
  const todos = ficha.muescasDeFlaps.length > 1 ? 1 : 0;
  const limpio: LoQueMueveLaCurva = {
    altura: 0,
    peso: ficha.mass * GRAVITY,
    flaps: 0,
    tren: ficha.trenRetractil ? 0 : 1,
    aerofrenos: 0,
    motores: 1,
  };
  const desde = perdidaCon(ficha, todos) * 0.95;
  const vmo = ficha.vmoKt * NUDO;
  // La más alta nivelado: donde la que da a fondo deja de llegar a la que pide.
  let hasta = vmo;
  for (let v = perdidaCon(ficha, 0) * 1.3; v < vmo; v += 0.5) {
    const p = puntoDeLaCurva(ficha, limpio, v);
    if (p.disponible < p.necesaria) {
      hasta = v * 1.05;
      break;
    }
  }
  hasta = Math.min(vmo, hasta);
  let potencia = 0;
  let fondo = Infinity;
  for (let i = 0; i <= 40; i++) {
    const p = puntoDeLaCurva(ficha, limpio, desde + ((hasta - desde) * i) / 40);
    potencia = Math.max(potencia, p.disponible);
    if (p.indicada >= perdidaCon(ficha, 0)) fondo = Math.min(fondo, p.necesaria);
  }
  /*
   * Hasta lo que da a fondo, pero no más de cinco veces el fondo limpio: en
   * una avioneta el motor da tres veces lo que pide el fondo y cabe todo; en un
   * reactor da diez o doce, y con esa escala la U se quedaba en una raya pegada
   * al eje. Lo que pasa de ahí se sale por arriba, que es lo que es.
   */
  return { desde, hasta, potencia: Math.min(potencia, 5 * fondo) * 1.15 };
}

/** Lo que mide el dibujo de la curva, px. Ver `.curva__dibujo` en `style.css`. */
export const ANCHO_DE_LA_CURVA = 150;
export const ALTO_DE_LA_CURVA = 64;

/** Dónde cae en el dibujo una indicada y una potencia: x a la derecha e y hacia abajo, px, sin recortar. */
export function enElDibujo(e: EjesDeLaCurva, indicada: number, potencia: number): { x: number; y: number } {
  return {
    x: ((indicada - e.desde) / (e.hasta - e.desde)) * ANCHO_DE_LA_CURVA,
    y: ALTO_DE_LA_CURVA * (1 - potencia / e.potencia),
  };
}

/**
 * **Las dos curvas como trazos de SVG** y dónde cae el fondo, px. Se cortan
 * en el borde de arriba: lo que pasa de él se sale del dibujo (el SVG recorta).
 */
export function trazosDeLaCurva(
  c: CurvaDePotencia,
  e: EjesDeLaCurva,
): { readonly necesaria: string; readonly disponible: string; readonly fondo: number } {
  const trazo = (cual: "necesaria" | "disponible"): string => {
    let d = "";
    for (const p of c.puntos) {
      const { x, y } = enElDibujo(e, p.indicada, p[cual]);
      // Por encima del borde, recortado a un poco fuera: el trazo sale del dibujo y no vuelve.
      d += `${d === "" ? "M" : "L"}${x.toFixed(1)} ${Math.max(-4, y).toFixed(1)}`;
    }
    return d;
  };
  return {
    necesaria: trazo("necesaria"),
    disponible: trazo("disponible"),
    fondo: enElDibujo(e, c.fondo.indicada, c.fondo.necesaria).x,
  };
}

/** **Dónde va el punto del avión**, px, dentro del dibujo: lo que se sale se queda en el borde. */
export function dondeVaElPunto(e: EjesDeLaCurva, indicada: number, potencia: number): { x: number; y: number } {
  const p = enElDibujo(e, indicada, potencia);
  return {
    x: Math.max(0, Math.min(ANCHO_DE_LA_CURVA, p.x)),
    y: Math.max(0, Math.min(ALTO_DE_LA_CURVA, p.y)),
  };
}

/**
 * **La potencia que da el motor ahora**, W: el empuje del último paso, sin lo
 * que frenan los motores parados, por la velocidad verdadera. Es el punto del
 * avión en la curva; con el motor frenando más de lo que empuja, cero, que en
 * este eje no hay nada por debajo.
 */
export function potenciaDelAvion(empuje: number, verdadera: number): number {
  return Math.max(0, empuje) * Math.max(0, verdadera);
}

/**
 * **Cuándo se vuelve a contar la curva**: cuando cambia lo que la mueve lo
 * bastante como para verse. La altura, a tramos de 150 m —a esa diferencia la
 * curva se mueve un dos por ciento, lo que es un píxel en la tarjeta—; el peso,
 * por cada uno por ciento; los flaps, el tren y los aerofrenos mientras se
 * mueven, y los motores cuando uno se para o arranca.
 */
export const TRAMO_DE_ALTURA = 150;

/**
 * **Y no más de cuatro veces por segundo**, ms entre una y otra: mientras salen
 * los flaps la curva cambia sin parar, y reescribir los trazos del SVG en cada
 * imagen es justo lo que la primera parte aprendió que no cabe. Cuando paran,
 * la última se cuenta igual, porque lo que la movió sigue distinto.
 */
export const RECUENTO_CADA = 250;

export function hayQueRecontar(antes: LoQueMueveLaCurva | null, ahora: LoQueMueveLaCurva): boolean {
  if (antes === null) return true;
  return (
    Math.floor(antes.altura / TRAMO_DE_ALTURA) !== Math.floor(ahora.altura / TRAMO_DE_ALTURA) ||
    Math.abs(ahora.peso - antes.peso) > 0.01 * antes.peso ||
    Math.abs(ahora.flaps - antes.flaps) > 0.01 ||
    Math.abs(ahora.tren - antes.tren) > 0.02 ||
    Math.abs(ahora.aerofrenos - antes.aerofrenos) > 0.02 ||
    Math.abs(ahora.motores - antes.motores) > 0.01 ||
    // El aire del día se reparte entre campos y cambia poco a poco: un grado o un hectopascal.
    Math.abs((ahora.aire?.desviacion ?? 0) - (antes.aire?.desviacion ?? 0)) > 1 ||
    Math.abs((ahora.aire?.qnh ?? 1013.25) - (antes.aire?.qnh ?? 1013.25)) > 1
  );
}

/**
 * **La altura con la que se cuenta**: la del medio del tramo, para que la
 * curva no dependa de en qué metro del tramo se haya cruzado el borde.
 */
export function alturaDelTramo(altura: number): number {
  return (Math.floor(altura / TRAMO_DE_ALTURA) + 0.5) * TRAMO_DE_ALTURA;
}

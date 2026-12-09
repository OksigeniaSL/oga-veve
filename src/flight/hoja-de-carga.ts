/**
 * **La hoja de carga**: antes de volar se decide qué se lleva, y no cabe todo.
 *
 * El avión ya pesaba lo que lleva y adelgazaba al quemar, y la carga de cada
 * vuelo ya salía de su destino (ADR 0019). Pero la gente iba puesta: la masa
 * sin combustible era la de la ficha, la misma en todos los vuelos, y por eso
 * no había nada que decidir. De verdad se decide, y es la decisión que más se
 * repite en la aviación pequeña: **un 172 con cuatro adultos no llena los
 * depósitos**, y un turbohélice de diecinueve plazas lleno no llega lejos.
 *
 * Esta hoja tiene tres renglones y una suma:
 *
 * - **El avión vacío con su tripulación**, de su manual: `CARGA_DE_SU_TIPO`.
 * - **La gente**, que es lo que se elige: cada pasajero con la masa estándar de
 *   un adulto en Europa, 84 kg con su equipaje de mano (Reglamento (UE)
 *   965/2012, CAT.POL.MAB.100, tabla 1), y en los de línea con su maleta de
 *   bodega, 11 kg (la de un vuelo nacional, tabla 4).
 * - **El combustible**: el de su plan —el tramo, el alternativo, la maniobra y
 *   la reserva, `cargaParaElPlan`—, o los depósitos llenos.
 * - **La suma contra el peso máximo al despegue de su manual**, el de
 *   `ficha-tecnica.ts`. Si se pasa, no se sale: se quita gente o se elige un
 *   destino más cerca, que pide menos combustible.
 *
 * Y de la suma sale **la pista de hoy**, con el aire del día y la cota del
 * campo: `pistaNecesariaHoy`, la misma cuenta que usa el vuelo, contra la TORA
 * del campo. Es la barra del hangar.
 *
 * El centrado —dónde va el peso, no cuánto— no entra aquí: es otra hoja,
 * `centrado.ts`. De aquí solo le llega dónde se sienta cada uno, `reparto`.
 *
 * El avión del que no se ha podido leer la masa en vacío en una fuente de
 * primera mano —el Ag Cat— no lleva renglón de gente: vuelan con la carga de su ficha, y su hoja solo deja elegir el
 * combustible. Es preferible no dejar elegir a hacerlo con una cifra
 * inventada, o con una de tres revistas que no dicen lo mismo.
 */

import type { AircraftConfig } from "./aircraft";
import { loQueCabe } from "./combustible";
import { DE_SU_CLASE } from "./ficha-tecnica";
import { pistaNecesariaHoy } from "./carrera";
import { aireDelParte, airDensity } from "./atmosphere";
import type { Superficie } from "../world/superficie";
import type { Reparto } from "./centrado";

/** Lo que pesa cada cosa de la hoja en este tipo, con su fuente al lado. */
export interface CargaDeSuTipo {
  /**
   * **El avión vacío con su tripulación**, kg: el peso en vacío de su manual
   * más quien va en cabina, a la misma masa por persona que el pasaje.
   */
  readonly vacio: number;
  /** Los asientos de pasaje: los que quedan detrás de la tripulación. */
  readonly plazas: number;
  /** Lo que pesa cada pasajero con lo que lleva, kg. */
  readonly porPersona: number;
  /**
   * **La carga de bodega de su ficha**, kg, la que no es equipaje de nadie: el
   * correo y las mercancías de un avión de línea grande. La hoja no la elige
   * —es otra decisión, de otro despacho—, pero pesa.
   */
  readonly bodega?: number;
}

/** La masa estándar de un adulto con su equipaje de mano, kg: CAT.POL.MAB.100, tabla 1. */
export const ADULTO = 84;
/** Y su maleta de bodega en un vuelo nacional, kg: CAT.POL.MAB.100, tabla 4. */
export const MALETA = 11;

const LIBRA = 0.45359237;

/**
 * Por avión, con su fuente. Solo los que tienen la masa en vacío leída.
 *
 * Los cuatro primeros salen de cifras que el propio juego ya citaba en su
 * ficha (`aircraft.ts`); aquí se reparten en avión y gente en vez de ir
 * sumados. El 747, del manual de aeropuertos de Boeing (H38c), y el 787, de
 * una revisión anterior del suyo. El Seneca II, de la pesada de fábrica de su
 * manual (H235), la misma de su centrado.
 */
export const CARGA_DE_SU_TIPO: Readonly<Record<string, CargaDeSuTipo>> = {
  /*
   * El 172R: 1.639 lb de peso en vacío estándar en su manual de vuelo (Cessna,
   * 1996, rev. 7) y quien pilota. Tres plazas detrás de ella, sin maleta: el
   * 172 lleva el equipaje en el asiento de atrás o en su hueco de 120 lb, y
   * aquí la gente va con lo puesto.
   */
  "jaz-20": { vacio: Math.round(1639 * LIBRA) + ADULTO, plazas: 3, porPersona: ADULTO },
  /*
   * El Seneca II: 3.112,8 lb vacío, la pesada de fábrica del 34-7870066 en la
   * figura 6-5 de su manual (Piper, report VB-1140, 1980), con su brazo, que
   * es la que usa su hoja de centrado (`centrado.ts`). Y quien pilota. Cinco
   * plazas detrás: el de al lado y dos filas de dos (VB-850, figura 6-11).
   * Sin maleta en la cuenta de cada uno, como en el 172: el Seneca lleva el
   * equipaje en sus dos bodegas de 100 lb, y eso se pone en la de centrado.
   *
   * Con su ficha, 1.814 kg sin combustible, caben tres: es lo que lleva quien
   * no toca la hoja. Con cinco pasaría de sus 4.000 lb sin combustible
   * (VB-850, p. 2-4): un Seneca equipado no llena la cabina.
   */
  "jaz-40": { vacio: Math.round(3112.8 * LIBRA) + ADULTO, plazas: 5, porPersona: ADULTO },
  /*
   * El Twin Otter -400: 3.377 kg vacío y equipado (Viking, 2018) y dos de
   * cabina. Diecinueve de pasaje (EASA.IM.A.575, A.III.18), con su maleta.
   */
  "jaz-50": { vacio: 3377 + 2 * (ADULTO + MALETA), plazas: 19, porPersona: ADULTO + MALETA },
  /*
   * El 1900D: 10.874 lb vacío (hoja de especificaciones de Raytheon) y dos de
   * cabina. Diecinueve de pasaje, con su maleta.
   */
  "jaz-60": {
    vacio: Math.round(10874 * LIBRA) + 2 * (ADULTO + MALETA),
    plazas: 19,
    porPersona: ADULTO + MALETA,
  },
  /*
   * El Embraer 170 LR: 20.700 kg en orden de operaciones, tripulación
   * incluida (APM-170, tabla 2.1). Setenta y ocho de pasaje, con su maleta.
   */
  "jaz-90": { vacio: 20700, plazas: 78, porPersona: ADULTO + MALETA },
  /*
   * El 747-100: 358.000 lb de peso operativo en vacío, el de los JT9D-3A, con
   * su tripulación (manual de aeropuertos de Boeing, D6-58326, 2.1.1).
   * Cuatrocientos cincuenta y dos de pasaje en dos clases, con su maleta. Y su
   * ficha es la de un chárter lleno con bodega: lo que le queda de su masa sin
   * combustible con los 452 a bordo, unas 26 t, va en la bodega y no se elige.
   */
  /*
   * El 787-9: 284.000 lb, 128.850 kg, de peso operativo en vacío, con su
   * tripulación (Boeing, D6-58333, rev. L, diciembre de 2015, 2.1.2). Es el
   * estimado de Boeing para la configuración de dos clases que dibuja, y
   * Boeing avisa de que cada avión pesa lo suyo; las revisiones desde la M
   * (2018) ya no lo dan. Doscientos noventa de pasaje en esas dos clases, con
   * su maleta, y en la bodega lo que le queda de su ficha con los 290 a bordo,
   * 18,6 t: la misma masa sin combustible de siempre.
   */
  "jaz-110": {
    vacio: 128850,
    plazas: 290,
    porPersona: ADULTO + MALETA,
    bodega: 175000 - 128850 - 290 * (ADULTO + MALETA),
  },
  "jaz-120": {
    vacio: Math.round(358000 * LIBRA),
    plazas: 452,
    porPersona: ADULTO + MALETA,
    bodega: 231600 - Math.round(358000 * LIBRA) - 452 * (ADULTO + MALETA),
  },
};

/** Lo que se elige en la hoja. */
export interface Hoja {
  /** Cuántos pasajeros van, de 0 a las plazas de su tipo. */
  readonly pasajeros: number;
  /** Si se llenan los depósitos en vez de cargar lo del plan. */
  readonly llenos: boolean;
  /**
   * **Dónde se sienta cada uno y qué va en cada bodega**, si no es lo de
   * siempre —la gente llenando las filas de delante a atrás, sin bodega—.
   * Solo cuenta en el avión con hoja de centrado. Ver `centrado.ts`.
   */
  readonly reparto?: Reparto;
}

/** El renglón de gente de este avión, o `null` si su masa en vacío no se ha leído. */
export function cargaDeSuTipo(a: AircraftConfig): CargaDeSuTipo | null {
  return CARGA_DE_SU_TIPO[a.id] ?? null;
}

/**
 * **Los pasajeros que lleva su ficha**: los que caben en su masa sin
 * combustible, redondeando hacia abajo. Es con lo que se abre la hoja, para
 * que quien no la toque vuele lo de siempre o un poco menos, nunca más: lo
 * que cabía con la ficha sigue cabiendo.
 */
export function pasajerosDeSuFicha(a: AircraftConfig): number {
  const t = cargaDeSuTipo(a);
  if (!t) return 0;
  const n = Math.floor((a.masaSinCombustible - t.vacio - (t.bodega ?? 0)) / t.porPersona);
  return Math.max(0, Math.min(t.plazas, n));
}

/** La hoja con la que se abre: la gente de su ficha y el combustible de su plan. */
export function hojaDeSuFicha(a: AircraftConfig): Hoja {
  return { pasajeros: pasajerosDeSuFicha(a), llenos: false };
}

/**
 * **Lo que pesa sin combustible con esta gente**, kg, y con lo que se haya
 * puesto en las bodegas del reparto (`Hoja.reparto`). Sin renglón de gente, la
 * masa sin combustible de su ficha.
 */
export function masaSinCombustibleDeLaHoja(
  a: AircraftConfig,
  pasajeros: number,
  reparto?: Reparto,
): number {
  const t = cargaDeSuTipo(a);
  if (!t) return a.masaSinCombustible;
  const n = Math.max(0, Math.min(t.plazas, Math.round(pasajeros)));
  const enBodega = (reparto?.bodegas ?? []).reduce((s, kg) => s + Math.max(0, kg), 0);
  return t.vacio + (t.bodega ?? 0) + n * t.porPersona + enBodega;
}

/** El peso máximo al despegue de su manual, kg, o `null` si no se ha leído. */
export function pesoMaximo(a: AircraftConfig): number | null {
  return DE_SU_CLASE[a.id]?.mtow ?? null;
}

/** Con qué sale el avión del ejercicio del regreso pesado. */
export interface CargaDelRegreso {
  /** Los pasajeros: todos los asientos, o los de su ficha si no tiene renglón de gente. */
  readonly pasajeros: number;
  /** El combustible, kg. */
  readonly combustible: number;
}

/**
 * **La hoja llena**: todos los asientos ocupados y combustible hasta el peso
 * máximo al despegue, o hasta llenar los depósitos si cabe antes. Es como sale
 * un avión que va lejos y lleno, y por eso pesa más de lo que puede aterrizar.
 * Sin renglón de gente, su carga de siempre (`masaSinCombustible`).
 * Ver `flight/toma-pesada.ts`.
 */
export function cargaDelRegreso(a: AircraftConfig): CargaDelRegreso {
  const t = cargaDeSuTipo(a);
  const pasajeros = t ? t.plazas : 0;
  const sinCombustible = masaSinCombustibleDeLaHoja(a, pasajeros);
  const tope = DE_SU_CLASE[a.id]?.mtow ?? a.mass;
  return { pasajeros, combustible: Math.max(0, Math.min(loQueCabe(a), tope - sinCombustible)) };
}

/** Lo que dice la báscula. */
export interface Pesada {
  /** El avión con su gente, kg. */
  readonly sinCombustible: number;
  /** Lo que va en los depósitos, kg. */
  readonly combustible: number;
  /** La suma: lo que pesa al soltar frenos, kg. */
  readonly despegue: number;
  /** El peso máximo al despegue de su manual, kg. */
  readonly maximo: number | null;
  /** Si cabe: si la suma no pasa del máximo. */
  readonly cabe: boolean;
  /** Los kilos que sobran, si no cabe; cero si cabe. */
  readonly deMas: number;
  /**
   * **Cuántos pasajeros hay que dejar en tierra** para que quepa, con el
   * combustible elegido; `null` si ni sin nadie cabe —entonces es el
   * combustible: un destino más cerca—, o si este avión no tiene renglón de
   * gente.
   */
  readonly quitar: number | null;
  /**
   * **Si llega con la reserva**: si lo que pide el plan cabe en los depósitos.
   * Si no cabe, ni llenándolos se sale con el combustible legal, y ni la gente
   * ni los tanques lo arreglan: solo un destino más cerca.
   */
  readonly llega: boolean;
  /** Lo que pide el plan, kg, sin ningún tope: el tramo, el alternativo, la maniobra y la reserva. */
  readonly pide: number;
}

/**
 * **Pesa la hoja**: el avión con su gente más el combustible, contra su máximo.
 *
 * `delPlan` es lo que pide el plan de su destino **sin topes** —ni el del
 * peso ni el del depósito, `combustibleDelPlan`—: si con esta gente no cabe, o
 * si no cabe en los depósitos, es justo lo que la hoja tiene que enseñar, y no
 * lo que tiene que esconder recortando lo que se carga.
 *
 * Lo segundo es el JAZ 40 de Pettirossi a Mariscal Estigarribia: con su
 * alternativo, su plan pide más de lo que le cabe, y salía con los depósitos a
 * tope y sin la reserva del alternativo, como si nada. Un piloto de verdad no
 * sale sin el combustible legal: elige un destino más cerca.
 */
export function pesar(a: AircraftConfig, hoja: Hoja, delPlan: number): Pesada {
  const sinCombustible = masaSinCombustibleDeLaHoja(a, hoja.pasajeros, hoja.reparto);
  const combustible = hoja.llenos ? loQueCabe(a) : Math.min(loQueCabe(a), delPlan);
  const despegue = sinCombustible + combustible;
  const maximo = pesoMaximo(a);
  const deMas = maximo === null ? 0 : Math.max(0, despegue - maximo);
  const t = cargaDeSuTipo(a);
  let quitar: number | null = null;
  if (deMas > 0 && t) {
    const n = Math.ceil(deMas / t.porPersona);
    quitar = n <= Math.round(hoja.pasajeros) ? n : null;
  } else if (deMas === 0) quitar = 0;
  // Medio kilo de holgura: el plan y el depósito se cuentan por separado y redondeados.
  const llega = delPlan <= loQueCabe(a) + 0.5;
  return {
    sinCombustible,
    combustible,
    despegue,
    maximo,
    cabe: deMas === 0,
    deMas,
    quitar,
    llega,
    pide: delPlan,
  };
}

/** El aire y el suelo del campo de salida, para la cuenta de la pista de hoy. */
export interface AireDelCampo {
  /** La temperatura del parte, °C. */
  readonly temp: number;
  /** El QNH del parte, hPa. */
  readonly qnh: number;
  /** La cota del campo, m. */
  readonly cota: number;
  readonly superficie: Superficie;
  /** El viento de frente en la cabecera, m/s; en calma, cero. */
  readonly vientoDeFrente?: number;
  /**
   * La pendiente de la pista por la cabecera en uso, en fracción: positiva
   * cuesta arriba. Ver `pendienteAlDespegar` en `world/pendiente-de-la-pista.ts`.
   */
  readonly pendiente?: number;
  /** La cabecera en uso, como se escribe en la pista: «30». */
  readonly cabecera?: string | null;
}

/**
 * **La pista que hace falta hoy con este peso**, m: la de `pistaNecesariaHoy`
 * —la distancia de despegue con el margen de su clase y, en los de línea,
 * nunca menos que parar desde la V1—, con el aire del parte en la cota del
 * campo. Es la misma cuenta que hace el vuelo, y por eso lo que la barra dice
 * en el hangar es lo que el avión hace en la pista.
 */
export function pistaDeHoy(a: AircraftConfig, masa: number, aire: AireDelCampo): number {
  return pistaNecesariaHoy(a, {
    densidad: airDensity(aire.cota, aireDelParte(aire.temp, aire.cota, aire.qnh)),
    vientoDeFrente: aire.vientoDeFrente ?? 0,
    superficie: aire.superficie,
    masa,
    pendiente: aire.pendiente ?? 0,
  });
}

/**
 * **Lo que añade cada cosa del día a la pista de hoy**, m, con su signo: las
 * cuentas completas del #91 en el peldaño de cabina. Se suma de una en una,
 * desde la pista de las tablas —nivel del mar, día estándar, en calma y en
 * llano, con el peso y el suelo de hoy—: primero la altura del campo con su
 * día estándar, luego el calor del parte, el viento y la cuesta. Así las
 * cuatro suman exactamente lo que va de las tablas a la barra.
 */
export interface LoQueAnadeElDia {
  readonly tablas: number;
  readonly altura: number;
  readonly calor: number;
  readonly viento: number;
  readonly cuesta: number;
}

export function loQueAnadeElDia(a: AircraftConfig, masa: number, aire: AireDelCampo): LoQueAnadeElDia {
  const estandar = 15 - 0.0065 * aire.cota;
  const tablas = pistaDeHoy(a, masa, {
    ...aire,
    cota: 0,
    temp: 15,
    qnh: 1013.25,
    vientoDeFrente: 0,
    pendiente: 0,
  });
  const alto = pistaDeHoy(a, masa, { ...aire, temp: estandar, vientoDeFrente: 0, pendiente: 0 });
  const caliente = pistaDeHoy(a, masa, { ...aire, vientoDeFrente: 0, pendiente: 0 });
  const conViento = pistaDeHoy(a, masa, { ...aire, pendiente: 0 });
  const hoy = pistaDeHoy(a, masa, aire);
  return {
    tablas,
    altura: alto - tablas,
    calor: caliente - alto,
    viento: conViento - caliente,
    cuesta: hoy - conViento,
  };
}

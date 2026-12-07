/**
 * **Con quién se habla por la radio ahora**: la dependencia del control en
 * cuya frecuencia se está.
 *
 * A veinticuatro mil pies, camino de otra isla, se oía «Buenos días, Zulu Papa
 * Kilo Bravo Whiskey, rodando a la cabecera»: el tráfico del aeropuerto de
 * salida seguía hablando en la cabina como si se estuviera en su plataforma.
 * No hay radio que haga eso. Un vuelo de verdad va pasando de una frecuencia a
 * otra, y al cambiar la de antes **deja de oírse**:
 *
 *     tierra → torre → salida → ruta → aproximación → torre → tierra
 *
 * - **Tierra** mientras se rueda por la plataforma y las calles.
 * - **Torre** desde el punto de espera hasta que se deja la zona del
 *   aeródromo subiendo, y otra vez al entrar en ella bajando: es la que da la
 *   pista, y la del circuito.
 * - **Salida**, ya fuera de la zona y cerca todavía del campo de salida.
 * - **En ruta**, la que diga el AIP del sitio: la aproximación del TMA si se
 *   vuela dentro de uno que cubre la ruta (`"tma"`), y el **control** solo
 *   donde se sale de él. Ver «La dependencia de ruta».
 * - **Aproximación**, otra vez cerca, ya del campo al que se va.
 *
 * Este juego junta tierra y torre en una sola frecuencia —la del campo, con
 * su torre y sus aviones—, que es como funciona de verdad en los aeródromos
 * pequeños, y la simplificación es de presentación: lo que se oye en las dos
 * es lo mismo, el tráfico del campo. Lo que no hace es seguir oyéndola fuera
 * de la zona. Salida, control y aproximación no tienen tráfico propio que se
 * oiga: fuera de la zona del campo la radio de los demás calla, y lo que se
 * dice es **el relevo**, «contact Tenerife Norte approach» al salir de Los
 * Rodeos y «contact La Palma tower» al llegar a La Palma, con la voz de la
 * torre del sitio y el distintivo y la frecuencia que publica su AIP.
 * Ver `Game.relevoDeFrecuencia` y `flight/relevo-de-frecuencia.ts`.
 *
 * ## Dónde acaba la zona de la torre
 *
 * La de una zona de control de aeródromo pequeña, que es lo que vuela este
 * juego: **diez millas y cuatro mil pies** sobre el campo. Cabe el circuito
 * más grande de la flota —el del reactor, el triple del de la avioneta— y la
 * final entera de una llegada, que empieza a seis. Para salir hay que pasar
 * de once millas o de cuatro mil quinientos pies: así, quien vuela justo por
 * el borde no salta de frecuencia sesenta veces por segundo. Lo que lo cambia
 * es moverse de verdad, no un número que tiembla.
 *
 * ## La dependencia de ruta (H179)
 *
 * Lejos de los dos campos se oía siempre «contact Canarias control», y entre
 * islas eso no lo dice nadie: el TMA de Canarias cubre todas las islas desde
 * 1000 ft sobre el terreno —o 1650 ft sobre el mar, lo que sea más alto— hasta
 * FL460, y su dependencia es el ACC de Canarias con el distintivo «Canarias
 * Aproximación // Approach» (AIP España, ENR 2.1-12 y 2.1-13, AIRAC AMDT
 * 11/26). El juego vuela entre FL030 y FL240, así que un vuelo entre islas va
 * de punta a punta dentro del TMA y en ruta le habla **Canarias Approach**.
 *
 * Quién lleva cada sitio lo dice `TMAS`, con su fuente:
 *
 * - **Un TMA que cubre la ruta entera** (`radio: null`), el de Canarias: a más
 *   de `CERCA_DEL_CAMPO` de los dos campos se habla con su aproximación, y
 *   cerca de cada uno, con la de ese campo, que es la que publica su AD 2.18.
 * - **Un TMA alrededor de un campo** (`radio`), el de Asunción: un círculo de
 *   50 NM alrededor del DVOR/DME VAS, de 1000 ft sobre el terreno a FL195,
 *   con el distintivo «Asunción Aproximación» (AIP Paraguay, SGAS AD 2.1-17,
 *   página AD 2.1-7). Dentro se habla con salida o con aproximación, y el
 *   control empieza al salir de él por el lado o por arriba, no a las treinta
 *   millas. El VAS está a 0,3 NM del punto de referencia del campo, y el
 *   círculo se centra en el campo: a cincuenta millas no se nota.
 * - **Fuera de todo TMA, el control**: Asunción Control en Paraguay, con la
 *   «128.4 MHZ ER» del SGAS AD 2.1-7; Canarias Control y Madrid Control en
 *   España, sin cifra. Ver `ACC`.
 *
 * Lo que se mira es la altitud sobre el mar y no el nivel de vuelo, que se
 * mide con la presión estándar: en un día de 1013 son lo mismo, y la
 * diferencia de otro día no lleva a ningún vuelo del juego de un lado a otro
 * de un techo, que van muy por debajo de FL460 o pasan FL195 subiendo.
 *
 * Sin three.js ni DOM: se comprueba sin volar.
 */

/** Las dependencias del control, en el orden en que se recorren. */
export type Dependencia =
  | "tierra"
  | "torre"
  | "salida"
  /** En ruta dentro de un TMA que la cubre: su aproximación. Ver `TMAS`. */
  | "tma"
  /** En ruta fuera de todo TMA: el ACC. Ver `ACC`. */
  | "control"
  | "aproximacion";

/** Un área de control terminal (TMA), como la publica su AIP. */
export interface Tma {
  readonly nombre: string;
  /**
   * El sitio del distintivo de su dependencia, que va delante de
   * «approach»: «Canarias» es «Canarias Approach».
   */
  readonly distintivo: string;
  /** Los campos que tiene debajo, por su indicativo OACI. */
  readonly campos: readonly string[];
  /**
   * Un círculo de tantas millas alrededor de un campo, o `null` si cubre
   * todo lo que vuela el juego entre sus campos.
   */
  readonly radio: { readonly centro: string; readonly millas: number } | null;
  /** Su límite superior, en pies sobre el mar. */
  readonly techoPies: number;
  /**
   * La frecuencia de ruta, si su AIP dice cuál es para la zona; `null` si
   * publica varias sin decir de qué sector es cada una.
   */
  readonly frecuencia: string | null;
  readonly fuente: readonly string[];
}

/** Los TMA que pisan las rutas del juego. Ver la cabecera. */
export const TMAS: readonly Tma[] = [
  {
    nombre: "TMA Canarias",
    distintivo: "Canarias",
    campos: ["GCXO", "GCTS", "GCLP", "GCRR", "GCFV", "GCLA", "GCHI", "GCGM"],
    radio: null,
    techoPies: 46000,
    // ENR 2.1-67 y 2.1-68: 125.350, 126.100, 128.600 y 129.300, sin sector.
    frecuencia: null,
    fuente: ["AIP España, ENAIRE", "ENR 2.1-12", "ENR 2.1-13", "ENR 2.1-67", "ENR 2.1-68", "AIRAC AMDT 11/26"],
  },
  {
    nombre: "TMA Asunción",
    distintivo: "Asunción",
    campos: ["SGAS"],
    radio: { centro: "SGAS", millas: 50 },
    techoPies: 19500,
    // La de su APP, la misma de la salida y la aproximación de Pettirossi.
    frecuencia: "119.7",
    fuente: ["AIP Paraguay, DINAC", "SGAS AD 2.1-17", "AD 2.1-7", "07 AUG 2025"],
  },
];

/** El control en ruta de cada país, por el principio del indicativo OACI. */
export const ACC: readonly { readonly prefijo: string; readonly distintivo: string; readonly fuente: string }[] = [
  { prefijo: "GC", distintivo: "Canarias", fuente: "AIP España, ENR 2.1-4, AIRAC AMDT 11/26" },
  { prefijo: "LE", distintivo: "Madrid", fuente: "AIP España, ENR 2.1-5, AIRAC AMDT 11/26" },
  { prefijo: "SG", distintivo: "Asunción", fuente: "AIP Paraguay, SGAS AD 2.1-7, 07 AUG 2025" },
];

/** El distintivo del control en ruta donde está este campo: «Canarias», «Asunción». */
export function accDe(oaci: string | null): string | null {
  const o = oaci?.toUpperCase() ?? "";
  return ACC.find((a) => o.startsWith(a.prefijo))?.distintivo ?? null;
}

/** El TMA que cubre la ruta entera alrededor de este campo, si lo hay. */
export function tmaDeRutaDe(oaci: string | null): Tma | null {
  const o = oaci?.toUpperCase() ?? "";
  return TMAS.find((t) => t.radio === null && t.campos.includes(o)) ?? null;
}

/** La zona de la torre: hasta dónde, en millas, y hasta qué altura, en pies. */
export const ZONA_DE_LA_TORRE = { millas: 10, pies: 4000 } as const;

/** Y lo que hay que pasar para dejarla. Ver la cabecera. */
export const SALIR_DE_LA_ZONA = { millas: 11, pies: 4500 } as const;

/** Hasta dónde se habla con salida o con aproximación, millas. */
export const CERCA_DEL_CAMPO = 30;

/**
 * Las fases en tierra que son de la torre: del punto de espera a dejar la
 * pista. El resto de las de tierra son de rodar.
 */
const DE_LA_TORRE_EN_TIERRA: ReadonlySet<string> = new Set([
  "esperando",
  "autorizado",
  "back-taxi",
  "alineando",
  "despegando",
  "comprometido",
  "aterrizado",
  "percance",
]);

/** Dónde está quien escucha, respecto al campo cuya frecuencia se oye. */
export interface DondeEscucha {
  readonly fase: string;
  readonly enTierra: boolean;
  /** Millas al campo montado: el de ahora. */
  readonly millas: number;
  /** Pies sobre su pista. */
  readonly pies: number;
  /** Si ese campo es del que se salió en este tramo. */
  readonly esElDeSalida: boolean;
  /**
   * El indicativo OACI del campo montado. Sin él no se sabe en qué TMA se
   * está, y la ruta es del control, como antes de H179.
   */
  readonly oaci?: string | null;
  /** Pies sobre el mar, para los techos de los TMA. Sin ella, `pies`. */
  readonly altitud?: number;
  /** Millas a otro campo del vuelo, por su OACI: el centro de un TMA. */
  readonly millasA?: (oaci: string) => number | null;
  /**
   * Si ese campo es al que se va. Uno que solo se pasa cerca camino de otro
   * no tiene aproximación que dé relevo: se sigue con la de ruta. Sin el
   * dato, sí, como antes.
   */
  readonly esElDeLlegada?: boolean;
  /**
   * Si ese campo no tiene aproximación que dé relevo: un AFIS sin APP en su
   * AD 2.18 ni carta que diga cuál lo sirve, como Pilar o Mariscal (H182).
   * Cerca de él no hay salida ni aproximación: se sigue con la de ruta hasta
   * la frecuencia del AFIS. Ver `afisSinAproximacion` en
   * `flight/relevo-de-frecuencia.ts`.
   */
  readonly sinAproximacion?: boolean;
}

/** El TMA en el que se está, si se está en alguno. Ver la cabecera. */
export function tmaDondeSeEsta(d: DondeEscucha): Tma | null {
  const aqui = d.oaci?.toUpperCase() ?? null;
  const altitud = d.altitud ?? d.pies;
  for (const t of TMAS) {
    if (altitud > t.techoPies) continue;
    if (t.radio === null) {
      if (aqui && t.campos.includes(aqui)) return t;
      continue;
    }
    const millas = aqui === t.radio.centro ? d.millas : (d.millasA?.(t.radio.centro) ?? null);
    if (millas !== null && millas <= t.radio.millas) return t;
  }
  return null;
}

/** La dependencia con la que se habla ahora. `antes`, la de hace un momento. */
export function dependenciaDe(
  d: DondeEscucha,
  antes: Dependencia | null = null,
): Dependencia {
  if (d.enTierra) return DE_LA_TORRE_EN_TIERRA.has(d.fase) ? "torre" : "tierra";
  const estaba = antes === "torre" || antes === "tierra";
  const borde = estaba ? SALIR_DE_LA_ZONA : ZONA_DE_LA_TORRE;
  if (d.millas <= borde.millas && d.pies <= borde.pies) return "torre";
  const tma = tmaDondeSeEsta(d);
  // Dentro de un TMA de un campo se habla con su aproximación hasta su borde;
  // fuera de él, el suyo ya no cuenta: a treinta millas y a FL250 es el control.
  const aqui = d.oaci?.toUpperCase() ?? null;
  const delCampo = aqui !== null && TMAS.some((t) => t.radio?.centro === aqui);
  const cerca = tma?.radio ? true : !delCampo && d.millas <= CERCA_DEL_CAMPO;
  // De Los Rodeos a La Palma se pasa a menos de treinta millas de La Gomera,
  // que un rato es el campo más cercano: eso no es llegar a ella.
  const deEsteVuelo = d.esElDeSalida || d.esElDeLlegada !== false;
  if (cerca && deEsteVuelo && !d.sinAproximacion) return d.esElDeSalida ? "salida" : "aproximacion";
  return tma ? "tma" : "control";
}

/** Si en esa dependencia se oye la frecuencia del campo: su tráfico y su torre. */
export function seOyeElCampo(d: Dependencia): boolean {
  return d === "tierra" || d === "torre";
}

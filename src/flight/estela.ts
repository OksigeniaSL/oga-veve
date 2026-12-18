/**
 * La estela: **la turbulencia que dejamos los aviones.**
 *
 * No es del aire, es del avión de delante. Un ala que sostiene un avión empuja
 * aire hacia abajo, y en las puntas ese aire se enrolla en dos torbellinos que
 * giran en sentidos contrarios, **bajan despacio y duran minutos**. Es por lo
 * que hay separación entre aviones, y por lo que la separación es mayor detrás
 * de uno grande: el torbellino crece con el peso y se hace más fuerte cuanto
 * más despacio va quien lo deja —o sea despegando y aterrizando—. Ver #82.
 *
 * Lo que se enseña con esto es real y se puede hacer: **la estela se evita
 * pasando por encima de la trayectoria del grande**, porque baja y no sube. Es
 * la regla de siempre para despegar o aterrizar detrás de un pesado.
 *
 * ## La cuenta
 *
 * La de todos los libros de estelas (Gerz, Holzäpfel y Darracq, *Commercial
 * aircraft wake vortices*, Progress in Aerospace Sciences 38, 2002):
 *
 * - Circulación inicial `Γ0 = m·g / (ρ·V·b0)`, con `b0 = π/4·b` la separación
 *   entre los dos torbellinos de un ala de carga elíptica.
 * - Bajan a `w0 = Γ0 / (2π·b0)`, el uno arrastrando al otro. Un reactor de
 *   pasillo único en aproximación, a metro y medio largo por segundo: los
 *   trescientos pies por minuto de los manuales.
 * - Y se apagan: enteros hasta dos veces su tiempo propio `t0 = b0/w0` y a
 *   cero a las seis, que es el orden de lo que se mide con aire tranquilo —un
 *   par de minutos detrás de un avión de línea—.
 * - Se los lleva el viento, y a ras de suelo dejan de bajar.
 *
 * Cada torbellino es de Lamb-Oseen, con el núcleo en un cinco por ciento de la
 * envergadura: fuera de él la velocidad cae con la distancia, y dentro, a cero
 * en el centro.
 */

import { GRAVITY } from "./atmosphere";

/** Densidad para la circulación, kg/m³. A la altura a la que importa, la de abajo. */
const RHO = 1.225;

/** Cada cuánto se apunta por dónde va quien deja estela, s. */
const APUNTA_CADA = 1;

/** Y cuánto se guarda: más allá la estela ya no existe. */
const DURA_COMO_MUCHO = 180;

/** El núcleo de cada torbellino, como fracción de la envergadura. */
const NUCLEO = 0.05;

/**
 * **La separación entre los dos torbellinos de un ala**, m: `b0 = π/4·b`, la
 * de un ala de carga elíptica.
 *
 * Se exporta porque es también **la cuenta de la formación en V**. Por fuera
 * de cada torbellino el aire sube, y el ave que va detrás se pone justo ahí:
 * con su centro a `b0` del de la de delante, su torbellino de dentro cae
 * encima del de fuera de la otra y su ala entera va en el aire que sube. Es la
 * misma física que obliga a un avión a apartarse de la estela, usada al revés.
 * Ver `world/aves.ts`.
 */
export function separacionDeTorbellinos(envergadura: number): number {
  return (Math.PI / 4) * envergadura;
}

/**
 * **La circulación inicial de los torbellinos**, m²/s: `Γ0 = m·g / (ρ·V·b0)`.
 *
 * Se exporta porque es también lo que dibujan las gafas de física detrás de
 * las puntas del avión que se vuela (#40): la misma cuenta, con su peso, su
 * velocidad y su ala, y no una parecida. Más fuerte cuanto más pesa y cuanto
 * más despacio va, que es por lo que se separan los aviones al despegar detrás
 * de uno grande. Ver `torbellinosDelAvion` en `gafas-de-fisica.ts`.
 */
export function circulacionDeLaEstela(masa: number, velocidad: number, envergadura: number): number {
  return (masa * GRAVITY) / (RHO * velocidad * separacionDeTorbellinos(envergadura));
}

/**
 * **Si un avión deja estela**: a cinco metros del suelo o más y a más de
 * quince metros por segundo. En el suelo no hay sustentación que enrollar.
 */
export function dejaEstela(sobreElSuelo: number, velocidad: number): boolean {
  return sobreElSuelo >= 5 && velocidad > 15;
}

/** **El núcleo de cada torbellino**, m: el radio de Lamb-Oseen, un cinco por ciento de la envergadura. */
export function nucleoDelTorbellino(envergadura: number): number {
  return NUCLEO * envergadura;
}

/**
 * **Lo deprisa que da vueltas el aire a `r` metros del centro de un
 * torbellino**, m/s: el de Lamb-Oseen, `Γ/(2πr)·(1 − e^(−1,2526·r²/rc²))`.
 * Fuera del núcleo cae con la distancia; dentro, a cero en el centro, y lo
 * más deprisa, casi en el borde del núcleo. Es la cuenta con la que
 * `subidaDelPar` suma los dos.
 */
export function giroDelTorbellino(gamma: number, r: number, nucleo: number): number {
  if (!(r > 0)) return 0;
  return (gamma * (1 - Math.exp((-1.2526 * r * r) / (nucleo * nucleo)))) / (2 * Math.PI * r);
}

/**
 * **El peso y el ala de cada clase de avión que vuela por ahí**, para su
 * estela. Por el tipo del tráfico del circuito y por la silueta del de la ruta.
 *
 * De las fichas públicas de un avión de cada clase, con el peso de ir
 * aterrizando o despegando, que es cuando la estela importa: un 172, un Baron,
 * un Twin Otter, un ATR 72, un A320, un reactor privado mediano y un 747.
 */
export const DE_CLASE: Readonly<
  Record<string, { readonly masa: number; readonly envergadura: number }>
> = {
  avioneta: { masa: 1100, envergadura: 11 },
  "ala-alta": { masa: 1100, envergadura: 11 },
  biplano: { masa: 1500, envergadura: 12.5 },
  bimotor: { masa: 2500, envergadura: 11.5 },
  turbohelice: { masa: 21000, envergadura: 27 },
  // En la ruta, la silueta de ala baja y dos motores es el turbohélice regional.
  "bimotor-ala-baja": { masa: 21000, envergadura: 27 },
  // El Twin Otter a su peso máximo al aterrizar: 5.579 kg y 19,81 m (EASA.IM.A.575).
  "bimotor-ala-alta": { masa: 5579, envergadura: 19.81 },
  "cola-en-t": { masa: 12000, envergadura: 16 },
  reactor: { masa: 64000, envergadura: 34 },
  "bimotor-ancho": { masa: 192776, envergadura: 60 },
  cuatrimotor: { masa: 285000, envergadura: 60 },
};

/**
 * **Las categorías de estela de la OACI**, por la masa máxima certificada al
 * despegue (Doc 4444, 4.9.1): pesada desde 136 toneladas, ligera hasta siete,
 * y media entre las dos. Es lo que decide cuánto se separa una salida de la de
 * delante. Ver `separacionDeSalida`.
 */
export type CategoriaDeEstela = "ligera" | "media" | "pesada";

/** Por encima de esto, pesada, kg. */
const PESADA_DESDE = 136000;
/** Y hasta esto, ligera, kg. */
const LIGERA_HASTA = 7000;

/**
 * La categoría de un avión por su masa, kg. De la flota se mira la de su
 * ficha, que en todos queda lejos de la raya de su categoría.
 */
export function categoriaDeEstela(masa: number): CategoriaDeEstela {
  if (masa >= PESADA_DESDE) return "pesada";
  return masa > LIGERA_HASTA ? "media" : "ligera";
}

/**
 * **Lo que espera una salida detrás de otra por su estela**, s.
 *
 * Dos minutos para una ligera o una media detrás de una pesada, y para una
 * ligera detrás de una media, saliendo de la misma pista (Doc 4444, 5.8.3.1).
 * Contados desde que el de delante se va al aire, que es cuando empieza a
 * dejarla. Entre iguales, o el grande detrás del pequeño, nada por estela: lo
 * que separa es que el de delante haya dejado la pista.
 */
export const DOS_MINUTOS_DE_ESTELA = 120;

export function separacionDeSalida(
  delante: CategoriaDeEstela,
  detras: CategoriaDeEstela,
): number {
  if (delante === "pesada" && detras !== "pesada") return DOS_MINUTOS_DE_ESTELA;
  if (delante === "media" && detras === "ligera") return DOS_MINUTOS_DE_ESTELA;
  return 0;
}

/** Quien deja estela: un avión con su peso y su ala. */
export interface QuienVuela {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Masa, kg. */
  readonly masa: number;
  /** Envergadura, m. */
  readonly envergadura: number;
  /** Altura sobre el suelo, m. En el suelo no hay sustentación ni estela. */
  readonly sobreElSuelo: number;
}

/** Un trozo de estela: dónde se hizo, cuándo, con qué fuerza y hacia dónde. */
interface Trozo {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly t: number;
  /** Circulación inicial, m²/s. */
  readonly gamma: number;
  /** Separación entre los dos torbellinos, m. */
  readonly b0: number;
  /** Hacia dónde iba, vector unitario en horizontal. */
  readonly haciaX: number;
  readonly haciaZ: number;
  /** El suelo debajo, m sobre el mar: ahí dejan de bajar. */
  readonly suelo: number;
}

/**
 * Cuánta circulación queda a esta edad, como fracción de la inicial, y cuánto
 * ha bajado ya el par, m.
 */
export function edadDeLaEstela(
  gamma0: number,
  b0: number,
  edad: number,
): { queda: number; bajado: number } {
  const w0 = gamma0 / (2 * Math.PI * b0);
  const t0 = b0 / Math.max(1e-3, w0);
  const a = 2 * t0;
  const fin = 6 * t0;
  if (edad <= a) return { queda: 1, bajado: w0 * Math.max(0, edad) };
  if (edad >= fin) return { queda: 0, bajado: w0 * (a + (fin - a) / 2) };
  const f = (edad - a) / (fin - a);
  // La bajada es la integral de la velocidad, que cae con la circulación.
  return { queda: 1 - f, bajado: w0 * (a + (edad - a) * (1 - f / 2)) };
}

/** Lo que llega de la estela al avión: bache vertical, m/s, y alabeo, rad/s. */
export interface EnLaEstela {
  /** Hacia arriba, m/s. */
  readonly vertical: number;
  /**
   * La ráfaga de alabeo, con el convenio de `rachaEn`: la variación a lo ancho
   * de la ráfaga vertical **hacia abajo**, rad/s.
   */
  readonly alabeo: number;
}

const NADA: EnLaEstela = { vertical: 0, alabeo: 0 };

export class Estelas {
  private readonly trozos = new Map<string, Trozo[]>();
  private readonly antes = new Map<string, { x: number; z: number; t: number }>();

  /** Vuelo nuevo: sin estelas. */
  vaciar(): void {
    this.trozos.clear();
    this.antes.clear();
  }

  /**
   * Apunta por dónde va cada uno. `suelo` da la cota del terreno.
   *
   * Una vez por segundo y por avión: la estela de un segundo son setenta metros
   * de trayectoria, y entre dos trozos se busca el más cercano.
   */
  anotar(
    ahora: number,
    quienes: readonly QuienVuela[],
    suelo: (x: number, z: number) => number,
  ): void {
    const vistos = new Set<string>();
    for (const q of quienes) {
      vistos.add(q.id);
      const antes = this.antes.get(q.id);
      if (antes && ahora - antes.t < APUNTA_CADA) continue;
      this.antes.set(q.id, { x: q.x, z: q.z, t: ahora });
      if (!antes) continue;
      const dt = ahora - antes.t;
      const dx = q.x - antes.x;
      const dz = q.z - antes.z;
      const v = Math.hypot(dx, dz) / Math.max(dt, 1e-3);
      if (!dejaEstela(q.sobreElSuelo, v) || dt > 5) continue;
      const b0 = separacionDeTorbellinos(q.envergadura);
      const lista = this.trozos.get(q.id) ?? [];
      lista.push({
        x: q.x,
        y: q.y,
        z: q.z,
        t: ahora,
        gamma: circulacionDeLaEstela(q.masa, v, q.envergadura),
        b0,
        haciaX: dx / (v * dt),
        haciaZ: dz / (v * dt),
        suelo: suelo(q.x, q.z),
      });
      while (lista.length && ahora - lista[0]!.t > DURA_COMO_MUCHO) lista.shift();
      this.trozos.set(q.id, lista);
    }
    // Quien ya no está sigue dejando su estela hasta que se apague.
    for (const [id, lista] of this.trozos) {
      if (vistos.has(id)) continue;
      while (lista.length && ahora - lista[0]!.t > DURA_COMO_MUCHO) lista.shift();
      if (!lista.length) this.trozos.delete(id);
    }
  }

  /**
   * Lo que le hace la estela a un avión que pasa por aquí.
   *
   * `vientoX`/`vientoZ` es el viento que se la lleva, m/s; `envergadura` y
   * `rumbo` —radianes, cero al norte—, los del avión que la cruza, para el
   * alabeo: siguiendo al grande por su misma senda, las dos puntas caen en
   * sitios distintos del par y el avión rueda; cruzándola de través, las dos
   * caen en el mismo y lo que se lleva es el bache.
   */
  aqui(
    ahora: number,
    x: number,
    y: number,
    z: number,
    envergadura: number,
    rumbo: number,
    vientoX: number,
    vientoZ: number,
  ): EnLaEstela {
    const derechaX = Math.cos(rumbo);
    const derechaZ = Math.sin(rumbo);
    let vertical = 0;
    let alabeo = 0;
    for (const lista of this.trozos.values())
      for (const trozo of lista) {
        const edad = ahora - trozo.t;
        const { queda, bajado } = edadDeLaEstela(trozo.gamma, trozo.b0, edad);
        if (queda <= 0) continue;
        const cx = trozo.x + vientoX * edad;
        const cz = trozo.z + vientoZ * edad;
        const cy = Math.max(trozo.y - bajado, trozo.suelo + trozo.b0 / 2);
        // A lo largo de su trayectoria: solo cuenta el trozo que se está
        // cruzando, el de este segundo de su vuelo.
        const rx = x - cx;
        const rz = z - cz;
        const largo = rx * trozo.haciaX + rz * trozo.haciaZ;
        if (Math.abs(largo) > 40) continue;
        // Y de lado, mirando hacia donde iba: derecha positiva.
        const lado = rx * -trozo.haciaZ + rz * trozo.haciaX;
        const alto = y - cy;
        if (Math.abs(lado) > trozo.b0 * 3 || Math.abs(alto) > trozo.b0 * 3)
          continue;
        const gamma = trozo.gamma * queda;
        const nucleo = nucleoDelTorbellino(trozo.b0 / (Math.PI / 4));
        const w = (l: number): number =>
          subidaDelPar(l, alto, gamma, trozo.b0, nucleo);
        const medio = Math.max(1, envergadura) / 2;
        vertical += w(lado);
        // Cuánto de su ala cae a lo ancho de la estela: uno siguiéndola, cero
        // cruzándola de través, menos uno yendo al revés.
        const aLoAncho =
          derechaX * -trozo.haciaZ + derechaZ * trozo.haciaX;
        alabeo +=
          -(w(lado + medio * aLoAncho) - w(lado - medio * aLoAncho)) /
          (2 * medio);
      }
    if (vertical === 0 && alabeo === 0) return NADA;
    return { vertical, alabeo };
  }

  /** Cuántos trozos vivos hay. Para los bancos. */
  get cuantos(): number {
    let n = 0;
    for (const l of this.trozos.values()) n += l.length;
    return n;
  }
}

/**
 * La velocidad vertical que induce el par de torbellinos en un punto, m/s,
 * hacia arriba. `lado` es la distancia al eje de la estela —derecha
 * positiva— y `alto`, la altura sobre el par.
 *
 * Entre los dos el aire baja y por fuera sube, que es la forma de la
 * estela: por eso cruzarla de lado es un vaivén de alabeo y entrar por el eje,
 * un hundimiento.
 */
export function subidaDelPar(
  lado: number,
  alto: number,
  gamma: number,
  b0: number,
  nucleo: number,
): number {
  const uno = (dy: number, signo: number): number => {
    const r2 = dy * dy + alto * alto;
    if (r2 < 1e-6) return 0;
    // El giro a esa distancia, por la parte de él que es vertical: dy/r.
    const r = Math.sqrt(r2);
    return (signo * giroDelTorbellino(gamma, r, nucleo) * dy) / r;
  };
  // El de la derecha, en +b0/2: baja por dentro y sube por fuera.
  return uno(lado - b0 / 2, 1) + uno(lado + b0 / 2, -1);
}

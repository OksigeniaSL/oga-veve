/**
 * **Por dónde rueda el tráfico dibujado**: por las calles del aeródromo, no
 * por la hierba.
 *
 * El otro avión se posaba, frenaba y «salía por el costado»: un punto a
 * cuarenta y cinco metros del eje, en diagonal y campo a través. Y el que iba a
 * despegar esperaba en otro punto inventado, en la hierba junto a la cabecera.
 * Se vio jugando en Silvio Pettirossi, dos veces: «vino esta avioneta por el
 * jardín», y después de volver a empezar, la misma avioneta **parada en la
 * hierba** a la izquierda del punto de espera, con la mano roja encendida.
 *
 * Un aeródromo se señaliza como uno de verdad y se usa como uno de verdad: el
 * que aterriza sale de la pista por una calle de salida y rueda por las calles
 * hasta la plataforma, y el que sale rueda desde la plataforma hasta un punto
 * de espera **pintado en una calle**. El grafo de calles es el mismo que usa
 * la raya verde de quien juega —ver `rodaje.ts`—, así que por construcción es
 * asfalto.
 *
 * Esto no sabe de three.js ni de la radio: devuelve caminos en coordenadas del
 * mundo y ya está. Quien los recorre es `trafico.ts`.
 */

import { abiertoConElSol, admite, aproarDe, cumpleElAproar, deAviacionGeneral, delAipEn, dePorSusMedios, incompatiblesCon, llegaPorDe, nuncaALaVezCon, puestoEn, rumboDeSuVuelta, saleDeFrente, saleDeSuVuelta, salePorPotencia, seSaleEmpujado, tienePasarela, tramoDelSol, valeParaElEmpuje, vueltaDeSalida } from "./puestos-del-aip";
import { aLaPolilinea, enElPavimentoDe, type Aerodrome, type Punto } from "./aerodrome";
import {
  edificiosDePasarela,
  empujeDesdeElPuesto,
  entradaDelPuesto,
  esDeContacto,
  rayaDeLado,
  rumboDeLaPintada,
  rumboEnElPuesto,
  sacaBienPorSuRaya,
  saleConRemolque,
  salePorSuRayaConPotencia,
  vector,
  type Empuje,
} from "./remolque";
import { conLaRuedaEn, MORRO_DEL_TRAFICO, ruedaDeMorroEn, type MorroDelAvion } from "./rueda-de-morro";
import {
  construirGrafo,
  grafoPorSusCalles,
  pasandoElCruce,
  porLaPrimeraPuerta,
  precedidaDe,
  puestosEnElPavimento,
  rodajeEntre,
  rodajesDesde,
  pavimentoDibujado,
  type Grafo,
  type Ocupados,
  type Ruta,
  type Tramo,
} from "./rodaje";
import {
  porDondeVieneElTractor,
  remolqueDesdeSuCalle,
  remolqueHastaSuCalle,
  tractorSinPisarANadie,
  type RemolqueDesdeLaCalle,
} from "./remolque-hasta-la-calle";
import { AL_BORDE_DEL_PAVIMENTO } from "./ruedas-en-el-empuje";
import { delante, enEjesDePista } from "./rumbo";
import { anchoDeLaCalleEn, DELANTE_DE_QUIEN_RUEDA, pistaDesdeLaBoca } from "./plan-de-vuelo";
import { GIRO_DE_MORRO } from "../flight/fdm";
import { desplazadoDe } from "./umbral-desplazado";
import { umbralPublicado } from "./umbrales-publicados";
import {
  cabeceraPorRumbo,
  calleDeLaBoca,
  desdeLaInterseccion,
} from "./salidas-por-interseccion";

/** Un punto del mundo en el plano. */
export interface EnElPlano {
  readonly x: number;
  readonly z: number;
}

/** La pista en uso, en coordenadas del mundo y con su cabecera. */
export interface PistaEnUso {
  readonly x: number;
  readonly z: number;
  readonly heading: number;
  readonly length: number;
  readonly desplazado?: number;
}

/**
 * Unos sitios del mundo por los que no se quiere pasar, y a cuánto de ellos.
 * Es `Ocupados` de `rodaje.ts` en los ejes del mundo.
 */
export interface OcupadosEnElMundo {
  readonly puntos: readonly EnElPlano[];
  readonly radio: number;
}

/** Lo que el tráfico necesita del suelo de este aeródromo. */
export interface SueloDelTrafico {
  /**
   * Para el que aterriza: la calle por la que sale y el camino hasta su
   * puesto, empezando **sobre el eje** en la boca de la salida. `pista` son
   * los metros de ese camino hasta pasar la doble raya de la salida: a partir
   * de ahí ya la ha dejado libre. Ver `DOBLE_RAYA`.
   *
   * `desdeElUmbral` es dónde puede ya salir, contado desde el umbral de
   * aterrizar: lo que tarda su tipo en frenar hasta velocidad de rodaje.
   */
  llegada(
    desdeElUmbral: number,
    evitar?: readonly EnElPlano[],
    /**
     * Por dónde no pasar si hay otra: tu avión y la raya por la que vas. Ver
     * `OCUPADA_CUESTA`.
     */
    ocupados?: OcupadosEnElMundo,
    /**
     * **Si embarca por pasarela**, la batalla del avión: entonces va a un puesto
     * de contacto, si el campo tiene alguno para su largo, y entra en él por su
     * raya, con el morro al edificio. Ver `alPuestoPorSuRaya`.
     */
    pasarela?: PasarelaDelTrafico,
    /** Los puestos que ya tienen otros aviones del tráfico. Ver `PuestosDeOtros`. */
    deOtros?: PuestosDeOtros,
    /**
     * **Dónde va su rueda de morro**, que es la que para en el punto del puesto
     * (#191): el camino acaba con ella ahí, y no con el centro. Sin ella, el
     * centro, como antes. Ver `conLaRuedaAlFinal`.
     */
    morro?: Pick<MorroDelAvion, "rueda">,
    /** Y su envergadura, m: donde la carta separa la aviación general, a cuál de las dos va (H85). Ver `puestosPara`. */
    ala?: number,
    /**
     * **Si se deja remolcar** (H162): entonces también llega a la GA 2 de Los Rodeos, parando en el eje de la W para que
     * el tractor la meta de espaldas. Ver `RemolcadaDelTrafico` y `LlegadaConTractor`.
     */
    remolcada?: RemolcadaDelTrafico,
  ): {
    /** Metros desde el umbral de aterrizar hasta la boca de la salida. */
    readonly boca: number;
    readonly camino: readonly EnElPlano[];
    readonly pista: number;
    /** Si acaba en un puesto al que se entra de espaldas con el tractor (H162). */
    readonly conTractor?: LlegadaConTractor;
  } | null;
  /**
   * Para el que sale: del puesto a la doble raya de una calle que entra en la
   * pista, y de ahí al eje. `espera` son los metros hasta la doble raya y
   * `eje`, hasta el punto del eje donde se alinea.
   */
  salida(
    evitar?: readonly EnElPlano[],
    /**
     * Por dónde va a rodar quien juega: la doble raya del que sale no puede
     * caer encima. Ver `PASA_A_TU_LADO`.
     */
    porDondeVas?: readonly EnElPlano[],
    /**
     * La pista que tiene que quedarle por delante para despegar, m: la de su
     * tipo con el margen de su clase. Sin ella, cualquiera de las bocas de
     * `BOCAS_DE_SALIDA`. Ver `pistaQuePideConSuMargen` en `trafico.ts`.
     */
    pistaQueNecesita?: number,
    /**
     * **Si embarca por pasarela**, la batalla del avión: entonces sale de un
     * puesto de contacto, si el campo tiene alguno para su largo, y de ahí sale
     * empujado por un tractor, de espaldas, hasta la calle. Ver `empujado`.
     */
    pasarela?: PasarelaDelTrafico,
    /** Los puestos que ya tienen otros aviones del tráfico. Ver `PuestosDeOtros`. */
    deOtros?: PuestosDeOtros,
    /** Y su rueda de morro: el camino empieza con ella en el punto del puesto. Ver `desdeLaRueda`. */
    morro?: Pick<MorroDelAvion, "rueda">,
    /** Y su envergadura: ver `llegada`. */
    ala?: number,
    /**
     * **Si se deja remolcar hasta una calle** (H157): entonces también sale de la GA 2 de Los Rodeos, con el tractor
     * hasta el eje de la W. Ver `RemolcadaDelTrafico`.
     */
    remolcada?: RemolcadaDelTrafico,
    /**
     * **Si sale en power-back de los «R» que lo dejan** (H166): el turbohélice hasta el AT72, con la batalla y el morro
     * de su dibujo. Entonces, de uno de esos puestos sale marcha atrás con sus hélices por la trayectoria del empuje, y
     * sin tractor. Ver `conPotencia`.
     */
    potencia?: PasarelaDelTrafico,
  ): SalidaDelPuesto | null;
  /**
   * **Si entre la plataforma y la pista no hay más que una calle**: todo lo
   * que va de un puesto a la pista pasa por la doble raya del que sale, y no
   * hay por dónde rodearle.
   *
   * Es Encarnación, La Gomera y Pedro Juan Caballero, y no se pone a mano: se
   * mide con el mismo buscador que traza la raya verde. Se pone al que sale
   * esperando en su doble raya y se busca ruta de cada salida de pista a cada
   * puesto rodeándole; si ninguna puede, la calle es una. Ahí la raya verde
   * no puede rodear a nadie, y lo que hace la torre es no mover dos aviones a
   * la vez por ella. Ver `Momento.calleOcupada` en `flight/radio.ts`.
   */
  unaSolaCalle(): boolean;
  /**
   * **Si ahí se está en una calle hasta la que se remolca de un puesto** (H162): la W de Los Rodeos, que es de una sola
   * mano y solo lleva a la GA 2. Con `conSusPuestos`, también en uno de los puestos que se dejan con tractor hasta ella.
   * Ver `LlegadaConTractor`.
   */
  enLaCalleDelTractor?(donde: EnElPlano, conSusPuestos?: boolean): boolean;
  /**
   * **Por dónde viene el tractor que mete de espaldas en el puesto que hay ahí** (H163), y lo que mira que su camino hasta
   * la rueda de morro vale: por el pavimento y sin pasar por encima de nadie aparcado. `null` si no viene, y entonces
   * aparece enganchado. Ver `porDondeVieneElTractor` y `tractorSinPisarANadie`.
   */
  tractorQueViene?(puesto: EnElPlano): { readonly desde: readonly EnElPlano[]; readonly vale: (camino: readonly EnElPlano[]) => boolean } | null;
  /**
   * **Los puestos en los que no se maniobra mientras se maniobra en el que hay ahí** (H97), en el mundo.
   * Ver `nuncaALaVezCon` en `puestos-del-aip.ts`.
   */
  nuncaALaVezCon(puesto: EnElPlano): readonly EnElPlano[];
  /**
   * **Los puestos que no se usan a la vez que el que hay ahí** (H106), en el mundo: con un avión en uno, el otro no se
   * coge. Ver `incompatiblesCon` en `puestos-del-aip.ts`.
   */
  incompatiblesCon(puesto: EnElPlano): readonly EnElPlano[];
  /**
   * **El ancho de la calle que pasa por ahí**, m, en el mundo: el de los datos, o el que se dibuja si no lo
   * traen. Es lo que mira el que se aparta de tu calle para saber si cabe dando la vuelta (H144). Ver
   * `anchoDeLaCalleEn` en `plan-de-vuelo.ts`.
   */
  anchoDeLaCalle?(donde: EnElPlano): number;
}

/**
 * **Los puestos que ya son de otro**, y la semiala de quien busca uno. En un
 * aeropuerto cada puesto es de un avión: el que sale lo tiene hasta que lo deja
 * y el que llega, desde que se le asigna. Y uno al lado vale si las alas no se
 * tocan, con el margen de un puesto (`MARGEN_EN_EL_PUESTO`). Ver
 * `puestosDelTrafico` en `trafico.ts`.
 */
export interface PuestosDeOtros {
  readonly semiala: number;
  /** Ya mirando: para la vuelta sin ellos si con ellos no queda ninguno. */
  readonly conTodos?: boolean;
  readonly ocupados: readonly { readonly x: number; readonly z: number; readonly semiala: number }[];
  /**
   * **Solo ese puesto, para el banco** (H152): el que se sienta a mano en uno concreto para mirarlo salir o llegar.
   * Sin él, el juego elige como siempre. Ver `paraElBanco` en `trafico.ts`.
   */
  readonly soloEn?: EnElPlano;
}

/**
 * **Lo que se deja entre las puntas de las alas de dos aviones en puestos de al
 * lado**, m: el de la clave C en un puesto (OACI, Anexo 14, 3.13.6), que es la
 * del mayor del tráfico.
 */
export const MARGEN_EN_EL_PUESTO = 4.5;

/** Si un puesto queda libre de los de otros, con sus alas y su margen. */
export function puestoLibre(x: number, z: number, deOtros: PuestosDeOtros | undefined): boolean {
  if (!deOtros) return true;
  return deOtros.ocupados.every(
    (o) => Math.hypot(o.x - x, o.z - z) >= deOtros.semiala + o.semiala + MARGEN_EN_EL_PUESTO,
  );
}

/** Sin los puestos de los demás, pero con el del banco si lo hay (H152): ver `PuestosDeOtros.soloEn`. */
const sinLosDemas = (deOtros: PuestosDeOtros): PuestosDeOtros | undefined =>
  deOtros.soloEn ? { semiala: deOtros.semiala, ocupados: [], soloEn: deOtros.soloEn } : undefined;

/**
 * **Si alguno de estos puestos ya es de otro** (H106): los incompatibles con el que se mira, contra los de otros
 * del tráfico y el tuyo, que se tienen desde que se asignan. Uno está en un puesto si su rueda de morro queda a
 * menos de lo que separa a dos puestos (`OTRO_PUESTO`).
 */
export function conUnoOcupado(sitios: readonly EnElPlano[], deOtros: PuestosDeOtros | undefined): boolean {
  if (!deOtros || !sitios.length) return false;
  return sitios.some((s) => deOtros.ocupados.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < OTRO_PUESTO));
}

/**
 * **La llegada a un puesto en el que el tractor mete al avión de espaldas desde una calle** (H162): la GA 2 de Los
 * Rodeos, como quien juega desde la H159. El camino de `llegada` rueda hasta la parada en el eje de la W, con la rueda de
 * morro donde la pone `remolqueDesdeSuCalle`, y sigue por el empuje hasta el puesto, para que el puesto que ocupa sea el
 * suyo. `parada` son los metros del camino hasta donde para, y `enLaCalle`, hasta donde entra en esa calle: la W es de
 * una sola mano, y ahí espera si la tiene otro.
 */
export interface LlegadaConTractor {
  readonly empuje: Empuje;
  readonly parada: number;
  readonly enLaCalle: number;
}

/**
 * **La avioneta del tráfico que sale remolcada hasta una calle** (H157): de la GA 2 de Los Rodeos, del AG4 al AG7, con el
 * tractor de cuna hacia delante hasta el eje de la W (`remolqueHastaSuCalle`), como quien juega desde la H153. La batalla
 * es la de su dibujo (`CUERPO_DEL_TRAFICO`), que es la que gira en el remolque, y la media vía de sus principales sirve
 * para mirar que ninguna rueda pisa fuera del pavimento. Ver `trafico.ts`, `remolcadaDelTrafico`.
 */
export interface RemolcadaDelTrafico {
  readonly batalla: number;
  readonly mediaVia: number;
}

/**
 * **El avión del tráfico que embarca por pasarela**: la batalla con que se le
 * empuja y su morro, que dice si un puesto es de contacto. Ver
 * `pasarelaDelTrafico` en `trafico.ts`.
 */
export interface PasarelaDelTrafico {
  readonly batalla: number;
  /** Sin él, el del reactor del tráfico, que es el que embarca por pasarela. */
  readonly morro?: MorroDelAvion;
}

/**
 * **El camino de llegada, con la rueda de morro en el punto del puesto**: el que
 * lo sigue es el centro del avión, así que acaba `morro.rueda` metros antes, por
 * su raya. Si el camino no da para tanto, como estaba.
 */
export function conLaRuedaAlFinal(camino: EnElPlano[], morro: Pick<MorroDelAvion, "rueda"> | undefined): EnElPlano[] {
  if (!morro || morro.rueda <= 0 || camino.length < 2) return camino;
  let falta = morro.rueda;
  for (let i = camino.length - 1; i > 0; i--) {
    const a = camino[i - 1]!;
    const b = camino[i]!;
    const l = dist(a, b);
    if (l > falta + 0.5) {
      const k = (l - falta) / l;
      return [...camino.slice(0, i), { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }];
    }
    falta -= l;
    if (falta <= 0) return camino.slice(0, i);
  }
  return camino;
}

/**
 * **La salida de frente, desde el sitio del que llegó a ese puesto**: el punto es
 * donde para la rueda de morro entrando (#191), y el avión ocupa desde ahí hacia la
 * calle. Mirando hacia donde sale, su centro queda `morro.rueda` metros camino
 * adelante: el mismo hueco, dado la vuelta. Con la rueda en el punto y mirando
 * hacia fuera, la cola se metía por detrás del puesto, donde no hay sitio. Los
 * metros de menos se restan de la espera, del eje y del remonte.
 */
function desdeLaRueda(s: SalidaDelPuesto, morro: Pick<MorroDelAvion, "rueda"> | undefined): SalidaDelPuesto {
  if (!morro || morro.rueda <= 0 || s.empuje || s.camino.length < 2) return s;
  const d = morro.rueda;
  // Lo que quede de camino tiene que llegar más allá de la doble raya.
  if (s.espera <= d + 1) return s;
  let falta = d;
  for (let i = 1; i < s.camino.length; i++) {
    const a = s.camino[i - 1]!;
    const b = s.camino[i]!;
    const l = dist(a, b);
    if (l > falta) {
      const k = falta / l;
      const desde = { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
      return {
        ...s,
        camino: [desde, ...s.camino.slice(i)],
        espera: s.espera - d,
        eje: s.eje - d,
        ...(s.remonte ? { remonte: { entra: s.remonte.entra - d, vira: s.remonte.vira - d } } : {}),
      };
    }
    falta -= l;
  }
  return s;
}

/** Una ruta entre un puesto y un punto del grafo, y la lista de la que salió el puesto. Ver `rutaConPuesto`. */
interface RutaConPuesto {
  readonly puntos: Punto[];
  readonly largo: number;
  readonly ocupada: boolean;
  /** Si acaba en la última calle de asfalto y no en el puesto. */
  readonly recortado: boolean;
  /** Si es a uno de los que mejor no: ver `Candidatos`. */
  readonly alQueMejorNo: boolean;
  readonly lista: readonly Punto[];
}

/** Entre qué puestos se elige; si son los de contacto; y a cuáles mejor no, si hay otro a mano. */
interface Candidatos {
  readonly lista: readonly Punto[];
  readonly deContacto: boolean;
  readonly mejorNo?: ((xy: Punto) => boolean) | undefined;
}

/**
 * **Lo más largo que va marcha atrás el tráfico en power-back**, m (H166): lo del 12, el 14 y el 22 de Los Rodeos, que
 * con su raya hasta la R van de 145 a 162 m, como el de quien juega. Más es cruzar la plataforma de espaldas.
 */
const LARGO_DEL_POWER_BACK = 170;

/** **Hasta dónde puede acabar recortada la ruta de un puesto**, m: la de un nudo de al lado (H166). */
const RECORTADO_HASTA = 15;

/** **La salida de un puesto**, del puesto a la doble raya, al eje y alineado. */
export interface SalidaDelPuesto {
  readonly camino: readonly EnElPlano[];
  readonly espera: number;
  readonly eje: number;
  /**
   * **Los metros de pista que remonta** antes de dar la media vuelta y
   * alinearse: cero si entra y despega desde ahí. Ver `remontando`.
   */
  readonly remonta: number;
  /**
   * **Y dónde, en metros de `camino`**, si remonta: `entra`, donde pisa el
   * eje de la pista, y `vira`, donde se acaba la recta y empieza la media
   * vuelta. Es lo que hace falta para rodar la recta a su paso y la vuelta
   * al suyo. Ver `alRemontar` en `trafico.ts`.
   */
  readonly remonte?: { readonly entra: number; readonly vira: number };
  /**
   * **Si sale empujado**: el empuje del tractor, y hasta qué metro de `camino`
   * llega. Los primeros metros del camino son el empuje, de espaldas; desde
   * ahí rueda hacia delante. Ver `empujado`.
   */
  readonly empuje?: { readonly trayectoria: Empuje; readonly hasta: number };
  /**
   * **Si sale hacia delante mirando como aparcó** (H152): el AG1, el AG2 y el AG3 de Los Rodeos, cuya raya pintada da
   * la vuelta o sigue por delante. La rueda de morro está en la parada y el centro detrás; en los demás puestos de
   * frente el avión ha dado la vuelta y el puesto le queda detrás. Ver `detrasDeLaRueda`.
   */
  readonly comoAparca?: boolean;
  /**
   * **Si el empuje es un power-back** (H166): el turbohélice sale marcha atrás con sus hélices por esa trayectoria, sin
   * tractor. Ver `conPotencia`.
   */
  readonly porPotencia?: boolean;
}

/**
 * **El que sale hacia delante sin dar la vuelta, con la rueda de morro en la parada** (H152): el camino empieza en el
 * punto del puesto mirando como aparca, y el centro va `rueda` metros por detrás. `desdeLaRueda` le quitaba esos metros
 * por delante, como al que ha dado la vuelta en el puesto, y el que esperaba en el AG3 de Los Rodeos tenía la rueda de
 * morro a seis metros de la parada y miraba al 255 en vez de al 224.
 *
 * **Y la raya la sigue la rueda de morro, no el centro** (H155): el camino es lo que pisa el centro, y con el centro
 * encima de la vuelta pintada del AG2 y del AG3 la rueda de morro, tres metros por delante, se salía de ella por fuera
 * casi dos metros en el navegador. Ver `trasLaRueda`.
 */
function detrasDeLaRueda(s: SalidaDelPuesto, morro: Pick<MorroDelAvion, "rueda"> | undefined): SalidaDelPuesto {
  const p = s.camino[0];
  const hacia = s.camino.find((q) => p && dist(p, q) > 0.3);
  if (!morro || morro.rueda <= 0 || !p || !hacia) return { ...s, comoAparca: true };
  const d = morro.rueda;
  const l = dist(p, hacia);
  const atras = { x: p.x - ((hacia.x - p.x) / l) * d, z: p.z - ((hacia.z - p.z) / l) * d };
  const tras = trasLaRueda(s.camino, atras, d);
  // Lo que se acorta o se alarga el camino en lo que cambia, para lo que se cuenta en sus metros más allá.
  const mas = tras && tras.hasta - d < s.espera ? tras.largo - tras.hasta : null;
  const camino = tras && mas !== null ? tras.camino : [atras, ...s.camino];
  const k = d + (mas ?? 0);
  return {
    ...s,
    camino,
    espera: s.espera + k,
    eje: s.eje + k,
    ...(s.remonte ? { remonte: { entra: s.remonte.entra + k, vira: s.remonte.vira + k } } : {}),
    comoAparca: true,
  };
}

/** De cuánto en cuánto avanza la rueda de morro por su raya en `trasLaRueda`, m. */
const PASO_DE_LA_RUEDA = 0.25;

/**
 * **El camino del centro de un avión cuya rueda de morro va por `raya`**, empezando con el centro en `centro`, a
 * `rueda` metros por detrás de ella (H155). Es lo que hace un avión de verdad siguiendo una raya pintada: la rueda de
 * morro va encima, y el centro, que va siempre hacia ella, recorta las curvas por dentro. Lo que hay en la losa para
 * seguir con el morro es la raya; quien juega la rueda así, tal cual (`exactaDesde` y `exactaHasta`, H150).
 *
 * Se sigue hasta que la rueda lleva tres veces su distancia por un tramo recto: ahí el centro ya ha vuelto a la raya
 * (se aparta de ella como e^(−s/rueda)), y el resto es el camino de siempre, desde ese punto. `largo`, lo que mide el
 * camino nuevo hasta él; `hasta`, lo que medía el de antes, con el centro encima de la raya. `null` si no llega a un
 * tramo así en lo que se mira, que es lo pintado de un puesto y un poco más.
 */
function trasLaRueda(
  raya: readonly EnElPlano[],
  centro: EnElPlano,
  rueda: number,
): { camino: EnElPlano[]; largo: number; hasta: number } | null {
  const camino: EnElPlano[] = [centro];
  let c = centro;
  let s = 0;
  let largoNuevo = 0;
  for (let i = 1; i < raya.length && s < 250; i++) {
    const [a, b] = [raya[i - 1]!, raya[i]!];
    const l = dist(a, b);
    if (l < 1e-6) continue;
    for (let t = PASO_DE_LA_RUEDA; t <= l + 1e-9; t += PASO_DE_LA_RUEDA) {
      const n = { x: a.x + ((b.x - a.x) * t) / l, z: a.z + ((b.z - a.z) * t) / l };
      const m = dist(c, n);
      if (m < 1e-6) continue;
      const nuevo = { x: n.x - ((n.x - c.x) / m) * rueda, z: n.z - ((n.z - c.z) / m) * rueda };
      largoNuevo += dist(c, nuevo);
      c = nuevo;
      camino.push(c);
      // En un tramo recto, a tres ruedas de su principio: el centro, en la raya, `rueda` por detrás.
      if (t >= 3 * rueda) {
        const enLaRaya = { x: n.x - ((b.x - a.x) / l) * rueda, z: n.z - ((b.z - a.z) / l) * rueda };
        largoNuevo += dist(c, enLaRaya);
        camino[camino.length - 1] = enLaRaya;
        // El de antes: el centro, de `centro` a la raya, `rueda`, y por ella hasta aquí.
        return { camino: [...camino, ...raya.slice(i)], largo: largoNuevo, hasta: s + t };
      }
    }
    s += l;
  }
  return null;
}

/**
 * Lo que se aparta del eje la doble raya de un punto de espera, m.
 *
 * Cuarenta más media pista, como `FUERA_DE_LA_PISTA` en el plan de tierra: es
 * la distancia de un punto de espera de clave C (OACI, Anexo 14, tabla 3-2,
 * noventa metros para una pista de aproximación de precisión; setenta y cinco
 * para visual), recortada a lo que dibujan nuestras calles cortas.
 */
const DOBLE_RAYA = 40;

/**
 * **Los metros en el eje del puesto con los que se entra en él**, por su raya:
 * lo que un avión de línea rueda recto siguiendo la línea de entrada antes de
 * pararse con el morro a la pasarela.
 */
const EN_SU_RAYA = 25;

/** Cada cuánto se apunta un punto del empuje en el camino, m. */
const PASO_DEL_EMPUJE = 4;

/**
 * **Lo que rueda recto al soltarse el tractor**, m, antes de torcer hacia la
 * raya, si la raya le queda de lado: no se tuerce en el sitio.
 */
const RECTO_AL_SOLTARSE = 12;

/** Cuánto hace falta apartarse del eje para estar fuera de la pista, m. */
const FUERA_DEL_EJE = 8;

/**
 * Lo más que puede girar una salida contra el sentido de la carrera, grados.
 * Igual que en el plan de tierra: una salida se toma hacia donde se va.
 */
const GIRO_DE_SALIDA = 100;

/** Metros de calle que se miran para saber hacia dónde sale. */
const PRIMER_TRAMO = 40;

/** Cada cuánto se mira que el camino vaya por asfalto, m. */
const MUESTRA = 5;

/**
 * **A cuánto del puesto puede acabar el camino y seguir siendo en el puesto**, m:
 * más es que se recortó al asfalto y se queda en la calle. Ver `rutaEntre`.
 */
const HASTA_EL_PUESTO = 2;

/**
 * **De cuántos en cuántos puestos se busca**, de los más cercanos a los más
 * lejanos, y **cuántas tandas** como mucho mientras solo salgan recortados.
 * Ver `rutaEntre`.
 */
const POR_TANDA = 8;
const TANDAS = 3;

/**
 * Lo que se le perdona al camino fuera del asfalto dibujado, m: los ejes de
 * OpenStreetMap se unen en los cruces con un par de metros de juego.
 */
const HOLGURA_DEL_PAVIMENTO = 6;

/**
 * Lo que cuesta, en metros de pista, cada metro que se rueda **por la pista
 * después de la boca** o hacia atrás: el doble, porque es pista ocupada a paso
 * de calle en vez de a velocidad de carrera.
 */
const VOLVER_CUESTA = 2;

/**
 * **Lo que cuesta una salida que pasa por encima de ti**, m: más que cualquier
 * otra que no lo haga. Aterrizando, el tráfico salía por la calle en la que
 * esperabas tú y se quedaba plantado entre tu doble raya y la pista, sin poder
 * pasar ni dejarte pasar: lo que dice una torre es «siga hasta la próxima».
 * Si no hay otra, por ésa, y espera a que pases. Ver `cedeA` en `trafico.ts`.
 */
const OCUPADA_CUESTA = 1e5;

/** Y lo que cuesta una salida que obliga a torcer más de noventa grados, m. */
const TORCER_CUESTA = 150;

/** De cuántas bocas, desde la cabecera, se prueba a salir. */
const BOCAS_DE_SALIDA = 6;

/**
 * Lo más que puede rodar por la propia pista para llegar a su boca de
 * salida, m: más que eso es que ha entrado por otra.
 */
const RODANDO_HASTA_LA_BOCA = 80;

/**
 * Lo que se aparta el tráfico de quien juega al elegir puesto: ni aparca en el
 * suyo ni sale de uno pegado a él, m. Una envergadura larga de las de la flota
 * y su margen. En su doble raya sí espera, en la fila: ver `salida`.
 */
const APARTE_DE_TI = 80;

/**
 * Lo que se aparta la doble raya del tráfico de la raya verde de quien juega,
 * m: las dos semialas —la del reactor del tráfico y la del JAZ 120— y el
 * margen de ala de la clave C. Menos que eso, al pasar por su lado las alas
 * se tocan; es lo que se vio en Los Rodeos, con la raya verde llevando al
 * avión de quien juega contra uno que esperaba en su doble raya.
 */
export const PASA_A_TU_LADO = 17 + 18 + 7.5;

/**
 * **Lo que mide la fila de salida**, m, contado hacia atrás desde tu doble
 * raya: lo que ocupan en la calle el que espera en ella y el de detrás. Ahí el
 * tráfico no se aparta de tu raya: se pone en la cola. Ver `salida`.
 */
const FILA_DE_SALIDA = 120;

/**
 * **Hasta dónde una entrada sigue siendo la de la cabecera**, m desde el
 * principio de la pista: la misma que `EN_LA_CABECERA` en el plan de tierra.
 * Entrando ahí se tiene la pista entera, o casi, y no es una intersección:
 * la regla del AIP de las intersecciones no la mira.
 */
const EN_LA_CABECERA = 150;

/**
 * **Lo más detrás del umbral que puede estar la boca de la cabecera**, m.
 *
 * En Los Rodeos la E-1 llega al asfalto treinta y siete metros antes del
 * umbral de la 12, y la E-5 noventa y cuatro pasado el de la 30, sobre la
 * prolongación pavimentada de la pista. Las bocas se buscaban solo entre los
 * dos umbrales, así que **las dos cabeceras se quedaban sin entrada** y el
 * reactor del tráfico salía por la E3, a media pista. Detrás del umbral de
 * salida y sobre el asfalto de la pista, una calle es la entrada de la
 * cabecera: se entra y se rueda hasta el umbral.
 */
const DETRAS_DEL_UMBRAL = 200;

/** Desde dónde es de letra de clave B, m (OACI, Anexo 14, tabla 1-1): por debajo, una avioneta. Ver `suyosPorAla`. */
const ALA_DE_LETRA_B = 15;

/**
 * Lo que separa a dos puestos que no son el mismo, m, como en `candidatosPara`.
 */
const OTRO_PUESTO = 5;

/** Lo más que puede acabar el camino lejos de la parada de la W, m (H162): la rueda de morro va a la meta y el centro, detrás. */
const PARADA_EN_LA_CALLE = 1.5;

/** A cuánto de su eje se está ya en una calle, m (H162). */
const EN_SU_EJE = 4;

/**
 * Los puestos que no caen encima de quien juega; si no queda ninguno, los que
 * al menos no son el suyo, y si ni eso, todos. Por escalones, del más apartado
 * al que menos: `rutaConPuesto` baja al siguiente si en uno no hay camino.
 *
 * El segundo escalón es de una plataforma pequeña y llena: en Encarnación los
 * cuatro puestos caen a menos de `APARTE_DE_TI` del tuyo, y con otro del
 * tráfico en el único que deja sitio a tus alas, el que llegaba cogía el más
 * cercano, que era el tuyo: aparcaba dentro de tu avión.
 *
 * **Y se baja de escalón también si en el primero no hay por dónde salir.** En El
 * Hierro los nueve puestos caen en ochenta metros, y contigo en el 2 solo
 * quedaba fuera de ellos el 3A, del que no sale camino por el asfalto: el
 * turbohélice que esperaba para salir se quedaba sin puesto y sin camino, con
 * los otros siete a mano.
 */
function lejosDe(
  puestos: readonly Punto[],
  evitar: readonly EnElPlano[] | undefined,
): readonly (readonly Punto[])[] {
  if (!evitar?.length) return [puestos];
  const aMas = (d: number) =>
    puestos.filter((p) => evitar.every((e) => Math.hypot(p[0] - e.x, -p[1] - e.z) > d));
  const libres = aMas(APARTE_DE_TI);
  const otros = aMas(OTRO_PUESTO).filter((p) => !libres.includes(p));
  // El tuyo, solo si no hay otro: con uno libre que no tiene camino, no se aparca encima de ti.
  return libres.length || otros.length ? [libres, otros].filter((l) => l.length) : [puestos];
}

/** Por dónde no pasar, en los ejes de la ficha. */
const enLaFicha = (ocupados: OcupadosEnElMundo | undefined): { puntos: Punto[]; radio: number } | undefined =>
  ocupados?.puntos.length ? { puntos: ocupados.puntos.map((e): Punto => [e.x, -e.z]), radio: ocupados.radio } : undefined;

/** Si un camino pasa por encima de alguno. */
const pasaPor = (puntos: readonly Punto[], porDondeNo: { puntos: Punto[]; radio: number } | undefined): boolean =>
  !!porDondeNo && porDondeNo.puntos.some((q) => aLaPolilinea(q, puntos) < porDondeNo.radio);

/**
 * De cuántos puestos, de los que menos se rueda, se mira lo que se rueda por las calles que publica el AIP:
 * los de quien juega. Ver `alQueMenosSeRueda`.
 */
const MIRA_POR_LAS_SUYAS = 12;

/** Del plano del fichero (la y al norte) al del mundo (la z al sur). */
const alMundo = (p: Punto): EnElPlano => ({ x: p[0], z: -p[1] });

/**
 * El suelo del tráfico de este aeródromo, o `null` si no tiene calles con las
 * que rodar —un campo inventado o uno de hierba sin calles—: entonces el
 * tráfico hace lo de antes.
 *
 * `semiala` es la media envergadura del tráfico: con ella el grafo encarece
 * los callejones por los que no cabe, igual que para quien juega.
 */
export function sueloDelTrafico(
  aero: Aerodrome,
  pista: PistaEnUso,
  ancho: number,
  semiala = 6,
  /**
   * **La altura del sol ahora, grados** (H154): de noche no se sale ni se llega a un puesto que cierra por la tarde
   * (`abiertoConElSol`). Sin ella, de día. Ver `suyosPorAla`.
   */
  alturaDelSol?: () => number | null,
): SueloDelTrafico | null {
  if (!aero.taxiways?.length) return null;
  const grafo = construirGrafo(aero, semiala);
  if (!grafo.nudos.length) return null;

  const mitad = pista.length / 2;
  const [fx, fz] = delante(pista.heading);
  const ejes = (p: EnElPlano) =>
    enEjesDePista(p.x, p.z, pista.x, pista.z, pista.heading);
  /** El umbral de aterrizar, contado desde el centro hacia atrás. */
  const umbral = -mitad + desplazadoDe(pista);
  const enElEje = (along: number): EnElPlano => ({
    x: pista.x + fx * along,
    z: pista.z + fz * along,
  });

  /** Nudos sobre el asfalto de la pista con alguna calle colgando. */
  const bocas: { nudo: number; along: number; calles: Tramo[] }[] = [];
  grafo.nudos.forEach((n, i) => {
    const { along, across } = ejes(alMundo(n));
    if (Math.abs(across) > ancho / 2) return;
    if (Math.abs(along) > mitad + 5) return;
    const calles = (grafo.desde[i] ?? [])
      .map((t) => grafo.tramos[t]!)
      .filter((t) => !t.pista);
    if (calles.length) bocas.push({ nudo: i, along, calles });
  });
  if (!bocas.length) return null;

  /*
   * **Y las del que sale**, que son las mismas más las de detrás del umbral
   * de salida que caen sobre el asfalto de la pista. Ver `DETRAS_DEL_UMBRAL`.
   */
  const bocasDeSalida = [...bocas];
  grafo.nudos.forEach((n, i) => {
    const { along, across } = ejes(alMundo(n));
    if (Math.abs(across) > ancho / 2) return;
    if (along >= -mitad - 5 || along < -mitad - DETRAS_DEL_UMBRAL) return;
    const tramos = (grafo.desde[i] ?? []).map((t) => grafo.tramos[t]!);
    const calles = tramos.filter((t) => !t.pista);
    if (calles.length && tramos.some((t) => t.pista)) bocasDeSalida.push({ nudo: i, along, calles });
  });

  /*
   * **La cabecera por la que se sale, y lo que dice su AIP.** La TORA es la
   * publicada si la hay —en Fuerteventura por la 19 se pierden los mil metros
   * del final— y, si no, la pista entera.
   */
  const cabecera = cabeceraPorRumbo(aero, pista.heading);
  const toraDeLaCabecera = umbralPublicado(aero.id, cabecera)?.tora ?? pista.length;
  /**
   * **La pista que se tiene por delante al soltar frenos entrando por esa
   * boca**, m, por la calle `ruta` —en coordenadas de fichero, acabando en la
   * boca— y con un avión que gira con `radio`. Cero si el AIP no deja salir
   * desde ahí: desde ahí se entra a remontar, no a despegar. Ver
   * `desdeLaInterseccion`.
   *
   * **Con la cuenta de quien juega** (H41g): la TORA que se publica desde esa
   * boca, menos lo que se come alinearse siguiendo la calle, de
   * `pistaDesdeLaBoca` en `plan-de-vuelo.ts`. Aquí se contaba la TORA del AIP
   * o la pista desde el nudo, sin restar nada: en la C de El Hierro por la
   * 34, 725 m donde quien juega, con el mismo avión, tiene 720 al soltar
   * frenos. Con un día que pidiera 722, el tráfico salía desde la calle y a
   * quien juega la torre le decía remontar.
   *
   * Y nunca más que la TORA que publica la cabecera, que es la que manda al
   * final de la pista: en Fuerteventura por la 19 se pierden mil metros.
   */
  const pistaDesde = (
    boca: { nudo: number; along: number },
    ruta: readonly Punto[],
    radio: number,
  ): number => {
    const aip =
      boca.along + mitad <= EN_LA_CABECERA
        ? null
        : desdeLaInterseccion(aero, cabecera, calleDeLaBoca(grafo, boca.nudo));
    if (aip && !aip.permitida) return 0;
    const desdeAhi = pistaDesdeLaBoca(
      { ...pista, width: ancho },
      boca.along,
      ruta,
      radio,
      (p) => anchoDeLaCalleEn(aero, p),
      aip?.tora ?? null,
    );
    return Math.min(desdeAhi.alSoltarFrenos, toraDeLaCabecera - desdeAhi.alinearse);
  };
  /**
   * **Si la calle llega a la pista mirando a la cabecera** (H41g), lejos de
   * ella: desde esa boca no se despega sin rodar por la pista hacia atrás, y
   * eso es remontar, aunque la pista de por delante bastara. Es la regla de
   * quien juega desde la H41e, con el mismo coseno: ver `bocaDeEntrada` en
   * `plan-de-vuelo.ts`. Sin ella, por el chaflán de la C de El Hierro que
   * mira a la cabecera el tráfico salía desde la calle, y quien juega, con el
   * mismo avión y la misma boca, remontaba.
   */
  const llegaAlReves = (boca: { along: number }, ruta: readonly Punto[]): boolean => {
    if (boca.along + mitad <= EN_LA_CABECERA) return false;
    const n = ruta.length;
    const a = ruta[Math.max(0, n - 4)]!;
    const b = ruta[n - 1]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // Hacia delante en el fichero es (fx, −fz): la y es la z cambiada.
    return l >= 1 && ((b[0] - a[0]) * fx - (b[1] - a[1]) * fz) / l <= -0.2;
  };
  /** Un punto de la pista, a `along` del centro y `lado` metros a la derecha del eje. */
  const enLaPista = (along: number, lado: number): EnElPlano => ({
    x: pista.x + fx * along - fz * lado,
    z: pista.z + fz * along + fx * lado,
  });
  /**
   * **La media vuelta del que remonta**, al principio de la pista: de lo que
   * queda de eje de espaldas al despegue a alineado sobre él, mirando hacia
   * donde se despega.
   *
   * Se rueda por el eje hasta cerca del final, se abre a un lado y se da la
   * vuelta en el ancho de la pista, y se vuelve al eje: es lo que hace un
   * avión de verdad donde no hay apartadero, y lo que manda el AIP de La
   * Palma —«must accomplish back-track at the end of the runway»—. El radio
   * es lo que cabe con las ruedas dentro, sin pasar de veinte metros, que es
   * lo que gira un reactor regional con la rueda de morro.
   */
  const mediaVuelta = (): { puntos: EnElPlano[]; alineado: number } => {
    const r = Math.max(8, Math.min(20, ancho / 2 - 3));
    const centro = -mitad + r + 2;
    const puntos: EnElPlano[] = [enLaPista(centro + 2 * r, 0)];
    for (let k = 0; k <= 8; k++) {
      const a = (k * Math.PI) / 8;
      puntos.push(enLaPista(centro - r * Math.sin(a), -r * Math.cos(a)));
    }
    puntos.push(enLaPista(centro + 2 * r, 0));
    return { puntos, alineado: centro + 2 * r + 10 };
  };

  // Solo los que tienen asfalto debajo, con la misma regla que el avión de quien juega. Ver `puestosEnElPavimento`.
  const enElPavimento = puestosEnElPavimento(aero.parkingPositions ?? [], aero, grafo);
  // Y de los que se dejan con tractor hasta una calle (H105, `conTractorHasta`), ninguno: esos son solo para salir.
  const delPavimento = enElPavimento.filter((p) => !p.aip?.conTractorHasta);
  /*
   * **Los de la GA 2 de Los Rodeos, solo para salir y solo a quien se deja remolcar** (H157): «by towing to the centre
   * line of TWY W» (AD 2-GCXO, casilla 20.1.2 J). Para llegar no se dan: al que llega habría que pararlo en la W y
   * meterlo de espaldas, y eso no está. Ver `remolcablesPara`.
   */
  const conTractor = enElPavimento.filter((p) => !!p.aip?.conTractorHasta);
  type DelPavimento = (typeof enElPavimento)[number];
  /** El pavimento dibujado, el que pisan las ruedas: se pide la primera vez que hace falta. */
  let pavimento: ((p: Punto) => boolean) | null = null;
  const pisa = (p: EnElPlano): boolean => {
    pavimento ??= pavimentoDibujado(aero);
    if (pavimento([p.x, -p.z])) return true;
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      if (pavimento([p.x + Math.cos(a) * AL_BORDE_DEL_PAVIMENTO, -p.z + Math.sin(a) * AL_BORDE_DEL_PAVIMENTO])) return true;
    }
    return false;
  };
  /**
   * **El remolque desde ese puesto hasta su calle**, con la batalla y la rueda de morro de quien se deja remolcar, o
   * `null` si no lo hay o alguna rueda pisa fuera del pavimento desde que se mueve: la de morro y las dos principales,
   * como `fueraDelPavimento` para quien juega. Uno por puesto y avión.
   */
  const remolques = new Map<string, Empuje | null>();
  /** Sus tres ruedas con el centro en `q`: la de morro y las dos principales. */
  const ruedasDe = (q: { x: number; z: number; rumbo: number }, remolcada: RemolcadaDelTrafico, morro: Pick<MorroDelAvion, "rueda">): EnElPlano[] => {
    const n = { x: Math.sin(q.rumbo), z: -Math.cos(q.rumbo) };
    const lado = { x: -n.z, z: n.x };
    const atras = morro.rueda - remolcada.batalla;
    const v = remolcada.mediaVia;
    return [
      { x: q.x + n.x * morro.rueda, z: q.z + n.z * morro.rueda },
      { x: q.x + n.x * atras + lado.x * v, z: q.z + n.z * atras + lado.z * v },
      { x: q.x + n.x * atras - lado.x * v, z: q.z + n.z * atras - lado.z * v },
    ];
  };
  const remolqueDe = (xy: Punto, remolcada: RemolcadaDelTrafico, morro: Pick<MorroDelAvion, "rueda">): Empuje | null => {
    const clave = `${xy[0]},${xy[1]}|${remolcada.batalla}|${remolcada.mediaVia}|${morro.rueda}`;
    let hecho = remolques.get(clave);
    if (hecho === undefined) {
      const sobreElPavimento = (poses: readonly { x: number; z: number; rumbo: number }[]) =>
        poses.slice(1).every((q) => ruedasDe(q, remolcada, morro).every(pisa));
      const r = remolqueHastaSuCalle(aero, alMundo(xy), remolcada.batalla, morro, sobreElPavimento);
      remolques.set(clave, (hecho = r ? r.empuje : null));
    }
    return hecho;
  };
  /** **Los de la GA 2 a los que cabe y de los que se le puede remolcar** (H157): los que lo admiten, con su remolque. */
  const remolcablesPara = (
    ala: number | undefined,
    remolcada: RemolcadaDelTrafico | undefined,
    morro: Pick<MorroDelAvion, "rueda"> | undefined,
  ): readonly DelPavimento[] =>
    !remolcada || ala === undefined
      ? []
      : conTractor.filter((p) => admite(p.aip, ala) && deAviacionGeneral(p.aip, true) && !!remolqueDe(p.xy, remolcada, morro ?? { rueda: 0 }));
  /**
   * **Y de espaldas desde su calle hasta ese puesto, llegando** (H162): `remolqueDesdeSuCalle` con la batalla de su dibujo
   * y sus tres ruedas sobre el pavimento dibujado desde la calle, como el de quien juega (H159). Menos en el puesto, como
   * el de salir: ahí está aparcado, y el punto lo da el AIP. Uno por puesto y avión.
   */
  const remolquesDeLlegada = new Map<string, RemolqueDesdeLaCalle | null>();
  const remolqueDeLlegada = (xy: Punto, remolcada: RemolcadaDelTrafico, morro: Pick<MorroDelAvion, "rueda">): RemolqueDesdeLaCalle | null => {
    const clave = `${xy[0]},${xy[1]}|${remolcada.batalla}|${remolcada.mediaVia}|${morro.rueda}`;
    let hecho = remolquesDeLlegada.get(clave);
    if (hecho === undefined) {
      const sobreElPavimento = (poses: readonly { x: number; z: number; rumbo: number }[]) =>
        poses.slice(0, -1).every((q) => ruedasDe(q, remolcada, morro).every(pisa));
      hecho = remolqueDesdeSuCalle(aero, alMundo(xy), { batalla: remolcada.batalla, sobreElPavimento }, morro);
      remolquesDeLlegada.set(clave, hecho);
    }
    return hecho;
  };
  /** **Los de la GA 2 a los que cabe y en los que se le puede meter de espaldas** (H162), para llegar. */
  const remolcablesParaLlegar = (
    ala: number | undefined,
    remolcada: RemolcadaDelTrafico | undefined,
    morro: Pick<MorroDelAvion, "rueda"> | undefined,
  ): readonly DelPavimento[] =>
    !remolcada || ala === undefined
      ? []
      : conTractor.filter((p) => admite(p.aip, ala) && deAviacionGeneral(p.aip, true) && !!remolqueDeLlegada(p.xy, remolcada, morro ?? { rueda: 0 }));
  const puestos = delPavimento.map((p) => p.xy);
  /**
   * **Los que no han cerrado a esta hora** (H154, `abiertoConElSol`), por el tramo del día: de día, todos. Son los de
   * reserva cuando los suyos están cogidos: de noche, en Los Rodeos, la avioneta no se va a la GA 1 por eso.
   */
  const abiertosPorTramo = new Map<number, readonly Punto[]>();
  const abiertosAhora = (): readonly Punto[] => {
    const sol = alturaDelSol?.() ?? null;
    const tramo = tramoDelSol(sol);
    if (tramo === 2) return puestos;
    let hecho = abiertosPorTramo.get(tramo);
    if (!hecho) abiertosPorTramo.set(tramo, (hecho = delPavimento.filter((p) => abiertoConElSol(p.aip, sol)).map((p) => p.xy)));
    return hecho;
  };
  /*
   * **Los que el AIP no desmiente como de contacto con salida empujada** (H60f): sin
   * envergadura, que la del tráfico no se sabe aquí; lo que sí se sabe es que de un puesto
   * «A», o de uno que la carta no da por de pasarela, no sale nadie con tractor. Y de contacto, los
   * del plan de quien juega: ver `esDeContacto`.
   */
  const conPasarelaEnElAip = new Map(delPavimento.filter((p) => valeParaElEmpuje(p.aip, 0)).map((p) => [p.xy, p.aip] as const));
  /** Y los que admiten un avión: de los sin pasarela se sale empujado igual, si la carta los da así (H87). */
  const queAdmiten = new Map(delPavimento.filter((p) => admite(p.aip, 0)).map((p) => [p.xy, p.aip] as const));
  // Los de un campo que embarca por pasarela: en otro no hay puesto de contacto. Ver `edificiosDePasarela`.
  const edificios = edificiosDePasarela(aero);
  /**
   * **Los puestos de contacto para un avión de esta batalla**, o todos si el
   * campo no tiene ninguno: un avión que embarca por pasarela va a la terminal,
   * como en el plan de quien juega (`PlanDeVuelo.deContacto`). Se miran una vez
   * por batalla.
   */
  const deContacto = new Map<string, readonly Punto[]>();
  /**
   * **Y donde la carta da una plataforma de aviación general** (H85): las avionetas, a ella, y los
   * demás a la otra, cada uno a un puesto que lo admita. Sin esto, en Fuerteventura el turbohélice, de
   * veintisiete metros de ala, salía del 60, que es de quince.
   */
  const hayGeneral = delPavimento.some((p) => p.aip?.uso === "general");
  /*
   * Y la avioneta y el bimotor, donde no la da y la ficha trae de qué puestos se sale sin tractor, a esos
   * (H97): en La Palma salían del 7, que es de retroceso, por sus medios. **Y el turbohélice** (H146), que en el
   * tráfico embarca a pie y sale sin tractor (`pasarelaDelTrafico`): salía del 5 y del 16, que son «R», y el
   * power-back, en La Palma, se pide por escrito (AD 2-GCLA, casilla 20.1.3.1). Lo que lo tumbó dos veces no era
   * él sino el coche del sígame, que no se paraba antes del que se le cruzaba: ver `paradaDelSigueme` en
   * `plan-de-vuelo.ts`. Aquí solo llega quien no lleva pasarela: ver `puestosPara`.
   */
  const hayPorSusMedios = !hayGeneral && !!aero.aipPuestos?.porSusMedios;
  /*
   * **Y de noche, sin los que cierran por la tarde** (H154): en Los Rodeos, la GA 2 al ponerse el sol (casilla
   * 20.1.4) y la GA 1 al anochecer, que de noche se sale de la plataforma comercial y se llega a ella (22.5). Con la
   * aviación general cerrada, la avioneta y el bimotor, a los de salir por sus medios, el 17 y el 19, como antes de la
   * H105. Lo elegido se guarda por el tramo del día (`tramoDelSol`).
   */
  const porAla = new Map<string, readonly Punto[]>();
  /*
   * **Y para salir, los de la GA 2 a quien se deja remolcar** (H157, `remolcables`), de día: cierran al ponerse el sol
   * (H154), como para quien juega.
   */
  const suyosPorAla = (ala: number | undefined, remolcables: readonly DelPavimento[] = []): readonly Punto[] => {
    if (ala === undefined || (!hayGeneral && !hayPorSusMedios)) return puestos;
    const sol = alturaDelSol?.() ?? null;
    const clave = `${ala}|${tramoDelSol(sol)}|${remolcables.map((p) => p.xy.join(",")).join(";")}`;
    let lista = porAla.get(clave);
    if (!lista) {
      const todos = remolcables.length ? [...delPavimento, ...remolcables] : delPavimento;
      const abiertos = todos.filter((p) => abiertoConElSol(p.aip, sol));
      const cerrados = abiertos.length < todos.length;
      const generales = abiertos.filter((p) => admite(p.aip, ala) && deAviacionGeneral(p.aip, remolcables.includes(p)));
      const suyos = !hayGeneral
        ? dePorSusMedios(aero, delPavimento, ala)
        : ala >= ALA_DE_LETRA_B
          ? delPavimento.filter((p) => admite(p.aip, ala) && p.aip?.uso === undefined)
          : generales.length || !cerrados
            ? generales
            : dePorSusMedios(aero, abiertos, ala);
      porAla.set(clave, (lista = suyos.length ? suyos.map((p) => p.xy) : abiertosAhora()));
    }
    return lista;
  };
  /**
   * **Y donde no la da, la avioneta y el bimotor, mejor a uno de la carta que no sea de pasarela** (H95). La
   * Palma no publica dónde aparca la aviación general, y salían del 5 y llegaban a él, con la pasarela al
   * lado; en Los Rodeos, al 13 y al 25. Entre los que tienen a mano (`POR_TANDA`): si todos son de pasarela,
   * como en la T4 de Barajas, a uno de ellos, como antes. El turbohélice embarca a pie, y puede ser en
   * un puesto que la tenga: como estaba.
   */
  const hayConPasarela = delPavimento.some((p) => tienePasarela(p.aip) === true);
  const deLaFicha = new Map(delPavimento.map((p) => [p.xy, p] as const));
  const mejorNoDe = (pasarela: PasarelaDelTrafico | undefined, ala: number | undefined): Candidatos["mejorNo"] =>
    !pasarela && ala !== undefined && ala < ALA_DE_LETRA_B && !hayGeneral && hayConPasarela
      ? (xy) => {
          const aip = deLaFicha.get(xy)?.aip;
          return !aip?.carta || !admite(aip, ala) || tienePasarela(aip) === true;
        }
      : undefined;
  const puestosPara = (pasarela: PasarelaDelTrafico | undefined, ala?: number, remolcables?: readonly DelPavimento[]): readonly Punto[] => {
    if (!pasarela) return suyosPorAla(ala, remolcables);
    const clave = `${pasarela.batalla}|${ala ?? 0}`;
    const hecho = deContacto.get(clave);
    if (hecho) return hecho;
    const morro = pasarela.morro ?? MORRO_DEL_TRAFICO.reactor;
    const suyos = puestos.filter(
      (xy) =>
        conPasarelaEnElAip.has(xy) &&
        admite(conPasarelaEnElAip.get(xy), ala ?? 0) &&
        esDeContacto(xy[0], -xy[1], edificios, morro, conPasarelaEnElAip.get(xy), entradaDelPuesto(aero, xy[0], -xy[1])),
    );
    const lista = suyos.length ? suyos : puestos;
    deContacto.set(clave, lista);
    return lista;
  };
  /** Los incompatibles de cada puesto (H106), en el mundo: se miran una vez. */
  const incompatibles = new Map<Punto, readonly EnElPlano[]>();
  const incompatiblesDe = (xy: Punto): readonly EnElPlano[] => {
    let hecho = incompatibles.get(xy);
    if (!hecho) incompatibles.set(xy, (hecho = incompatiblesCon(aero, xy[0], -xy[1]).map(alMundo)));
    return hecho;
  };
  /**
   * **Entre qué puestos elige**: los suyos —los de contacto si embarca por
   * pasarela— que no son de otro avión del tráfico; si todos lo son, cualquiera
   * libre; si ni así, uno que al menos no sea el mismo que el de otro. Dos aviones
   * en el mismo puesto se metían el uno dentro del otro.
   */
  const candidatosPara = (
    pasarela: PasarelaDelTrafico | undefined,
    deOtros: PuestosDeOtros | undefined,
    ala?: number,
    /** Los de la GA 2, si sale y se deja remolcar (H157): ver `remolcablesPara`. */
    remolcables: readonly DelPavimento[] = [],
  ): Candidatos => {
    const suyos = puestosPara(pasarela, ala, remolcables);
    const mejorNo = mejorNoDe(pasarela, ala);
    const deContactoDeVerdad = !!pasarela && suyos !== puestos;
    // El del banco, si lo hay y está en la ficha; de contacto si lo es para este avión.
    const soloEn = deOtros?.soloEn;
    const ese = soloEn ? [...puestos, ...remolcables.map((p) => p.xy)].filter((xy) => Math.hypot(xy[0] - soloEn.x, -xy[1] - soloEn.z) < OTRO_PUESTO) : [];
    if (ese.length) return { lista: ese, deContacto: deContactoDeVerdad && ese.every((xy) => suyos.includes(xy)), mejorNo };
    if (!deOtros?.ocupados.length) return { lista: suyos, deContacto: deContactoDeVerdad, mejorNo };
    /*
     * **Y ni uno que la tabla no deja usar a la vez que uno ocupado** (H106): antes uno compatible de los que no son
     * suyos que uno suyo junto a otro. Si ni así, como antes, sin mirarlo: un puesto hace falta.
     */
    const libre = (xy: Punto) => puestoLibre(xy[0], -xy[1], deOtros);
    const compatible = (xy: Punto) => libre(xy) && !conUnoOcupado(incompatiblesDe(xy), deOtros);
    for (const vale of [compatible, libre]) {
      const libres = suyos.filter(vale);
      if (libres.length) return { lista: libres, deContacto: deContactoDeVerdad, mejorNo };
      const otros = abiertosAhora().filter(vale);
      if (otros.length) return { lista: otros, deContacto: false, mejorNo };
    }
    const distintos = abiertosAhora().filter((xy) => deOtros.ocupados.every((o) => Math.hypot(o.x - xy[0], o.z + xy[1]) > OTRO_PUESTO));
    return { lista: distintos.length ? distintos : abiertosAhora(), deContacto: false, mejorNo };
  };

  /**
   * Si el camino empieza o acaba en un puesto del que se sale empujado para ese avión: uno de contacto, o
   * uno sin pasarela que la carta da de salida con tractor (H87). Al que se entra por su raya y se sale de
   * espaldas. Ver `saleConRemolque`.
   */
  const enUnPuestoDeEmpuje = (p: EnElPlano, pasarela: PasarelaDelTrafico): boolean => {
    const xy = puestos.find((q) => queAdmiten.has(q) && Math.hypot(q[0] - p.x, -q[1] - p.z) < 1);
    return (
      !!xy &&
      saleConRemolque(
        true,
        p.x,
        p.z,
        edificios,
        pasarela.morro ?? MORRO_DEL_TRAFICO.reactor,
        queAdmiten.get(xy),
        entradaDelPuesto(aero, p.x, p.z),
      )
    );
  };

  /**
   * **Y entra en él por su raya**, con el morro al edificio: los últimos metros,
   * en el eje del puesto, que es como entra uno de verdad siguiendo la línea de
   * entrada y al señalero. El buscador remataba en recta desde el último nudo, y
   * el avión se quedaba mirando hacia donde viniera. Ver `rumboEnElPuesto`.
   */
  const alPuestoPorSuRaya = (camino: EnElPlano[], pasarela: PasarelaDelTrafico): EnElPlano[] => {
    const fin = camino[camino.length - 1];
    if (!fin || camino.length < 3 || !enUnPuestoDeEmpuje(fin, pasarela)) return camino;
    // Por su raya pintada, si la tiene (H60b): es la que sigue quien entra.
    const rumbo = rumboEnElPuesto(fin.x, fin.z, edificios, [...camino].reverse(), entradaDelPuesto(aero, fin.x, fin.z));
    if (rumbo === null) return camino;
    const v = vector(rumbo);
    const entra = { x: fin.x - v.x * EN_SU_RAYA, z: fin.z - v.z * EN_SU_RAYA };
    // Lo que caía en esos últimos metros se lo salta: se entra por la raya.
    const antes = camino.slice(0, -1).filter((p, i) => i === 0 || dist(p, fin) > EN_SU_RAYA + 2);
    return [...antes, entra, fin];
  };

  /**
   * **Si de este puesto sale en power-back** (H166): un «R» de Los Rodeos con la observación (1) y su raya publicada,
   * y un avión de envergadura hasta el AT72. Quién lo pide ya lo ha dicho al traer `potencia`: el turbohélice. Ver
   * `salePorPotencia` y `salePorSuRayaConPotencia`.
   */
  const conPotencia = (p: EnElPlano, ala: number | undefined): boolean => {
    const aip = delAipEn(aero, p.x, p.z);
    return (
      salePorPotencia(aero, aip, { motor: "turboprop", envergadura: ala ?? Infinity }) &&
      salePorSuRayaConPotencia(aip, entradaDelPuesto(aero, p.x, p.z))
    );
  };

  /**
   * **Cómo aparca el tráfico en su puesto de contacto y cómo lo saca el tractor**: sobre su
   * raya pintada, siempre, y con el empuje corto. Ver `empujeDesdeElPuesto`.
   */
  const empujeDelTrafico = (p0: EnElPlano, raya: readonly EnElPlano[], pasarela: PasarelaDelTrafico, hastaLaCalle = false) => {
    const morro = pasarela.morro ?? MORRO_DEL_TRAFICO.reactor;
    const centroCon = (r: number) => conLaRuedaEn(p0, r, morro);
    const entrada = entradaDelPuesto(aero, p0.x, p0.z);
    /*
     * **El power-back, hasta el eje de la calle** (H166): «the push-back and power exit manoeuvres (…) shall be carried
     * out up to the centre line of corresponding TWY» (AD 2-GCXO, casilla 20.1.2 D). Es la trayectoria del de quien
     * juega, por su raya pintada hasta la calle; si su raya no lo saca bien, la corta del tráfico.
     */
    if (hastaLaCalle) {
      const largo = empujeDesdeElPuesto(p0, edificios, raya, entrada, pasarela.batalla, centroCon);
      if (largo?.empuje && largo.empuje.largo <= LARGO_DEL_POWER_BACK && sacaBienPorSuRaya(largo, raya)) return largo;
    }
    return empujeDesdeElPuesto(p0, edificios, raya, entrada, pasarela.batalla, centroCon, {
      porLaPlataforma: false,
      siempreLaPintada: true,
    });
  };

  /**
   * **Si de ese camino se sale empujado con la raya de lado** (H60f, ADR 0025): de un puesto de
   * contacto, con el avión como lo aparca el tráfico, la raya sale a más de cincuenta grados de
   * su cola (`rayaDeLado`). Es la regla del plan de quien juega (`saleMal` en
   * `plan-de-vuelo.ts`), y el tráfico no la tenía: en Los Rodeos, desde que el AIP le quitó el
   * 17, el reactor se iba al 14, cuya raya sale hacia el oeste a lo largo de la fachada; el
   * tractor no tenía calle por detrás y lo giraba ciento tres grados casi en el sitio, con la
   * rueda de morro al tope de los setenta, en un empuje de dieciocho metros. Eso no es un
   * empuje: es lo que el plan ya no hace con quien juega.
   */
  const saleDeLado = (raya: readonly EnElPlano[], pasarela: PasarelaDelTrafico): boolean => {
    const p0 = raya[0];
    if (!p0 || !enUnPuestoDeEmpuje(p0, pasarela)) return false;
    const enElSuyo = empujeDelTrafico(p0, raya, pasarela);
    return !!enElSuyo?.empuje && rayaDeLado(enElSuyo.rumbo, raya);
  };

  /**
   * **Y de un puesto de contacto se sale empujado.** El avión está con el morro
   * al edificio; el tractor lo saca de espaldas por la raya del puesto hasta la
   * calle, girándolo —`trayectoriaDelEmpuje`, la misma que para quien juega—, y
   * desde ahí rueda hacia delante y vuelve a la raya por delante del cruce. Los
   * metros del empuje van al principio del camino, así que todo lo que reserva
   * el camino por delante —los tramos, ceder el paso— ve también por dónde va
   * a pasar empujado. Si no hay por dónde, sale como antes.
   */
  const empujado = (s: SalidaDelPuesto, pasarela: PasarelaDelTrafico, yaVisto = false): SalidaDelPuesto => {
    const camino = s.camino;
    const p0 = camino[0];
    if (!p0 || (!yaVisto && !enUnPuestoDeEmpuje(p0, pasarela))) return s;
    const acum: number[] = [0];
    for (let i = 1; i < camino.length; i++) acum.push(acum[i - 1]! + dist(camino[i - 1]!, camino[i]!));
    let k = 1;
    while (k < camino.length - 1 && acum[k]! < s.espera) k++;
    const raya = camino.slice(0, k + 1);
    /*
     * **Sin el empuje largo por la plataforma** —ver `RECTA_DE_LA_PLATAFORMA` en
     * `remolque.ts`—: lo que reserva el camino todavía no espera a que quepa un
     * empuje que acaba en la calle. Con él, en Los Rodeos por la 12, llegando tú en
     * el JAZ 110 detrás del sígame, el reactor que salía empujado a los cuarenta
     * segundos se te quedaba de frente 34 s, con el coche del sígame metido en él
     * (`de-frente-en-la-calle.test.ts`). Hasta que la torre no deje empujar hasta
     * una calle por la que viene alguien, el tráfico sale con el empuje corto.
     */
    /*
     * Con la rueda de morro en el punto del puesto (#191) y el morro al edificio: el
     * centro, que es lo que se empuja, por detrás. Ver `world/rueda-de-morro.ts`.
     */
    /*
     * Y sobre su raya pintada, si la tiene, siempre (H60b): entró por ella, y de donde
     * aparcó sale. El tractor lo saca de espaldas por su prolongación hasta la raya del
     * camino, si la encuentra. Ver `empujeDesdeElPuesto`.
     */
    const trayectoria = empujeDelTrafico(p0, raya, pasarela, yaVisto)?.empuje;
    if (!trayectoria) return s;
    const fin = trayectoria.poses[trayectoria.poses.length - 1]!;
    const adelante = vector(fin.rumbo);
    // Dónde cae el cruce en el camino, m: lo más cerca de él.
    let enElCruce = 0;
    let cerca = Infinity;
    for (let i = 0; i < camino.length; i++) {
      const d = dist(camino[i]!, trayectoria.cruce);
      if (d < cerca) {
        cerca = d;
        enElCruce = acum[i]!;
      }
    }
    /*
     * Vuelve a la raya por el primer punto pasado el cruce que le queda por
     * delante del morro; si la raya sigue de lado —un puesto que da de frente a
     * una calle—, por el primero pasado el cruce, rodando antes unos metros
     * rectos para no torcer en el sitio.
     */
    const delante = (p: EnElPlano) => (p.x - fin.x) * adelante.x + (p.z - fin.z) * adelante.z;
    let j = -1;
    for (let i = 1; i < camino.length && acum[i]! <= s.espera; i++)
      if (acum[i]! > enElCruce + 1 && delante(camino[i]!) > 12) {
        j = i;
        break;
      }
    if (j < 0)
      for (let i = 1; i < camino.length && acum[i]! <= s.espera; i++)
        if (acum[i]! > enElCruce + 1) {
          j = i;
          break;
        }
    if (j < 0) return s;
    const empuje: EnElPlano[] = [];
    let ultimo: EnElPlano | null = null;
    for (const p of trayectoria.poses)
      if (!ultimo || dist(ultimo, p) >= PASO_DEL_EMPUJE) {
        ultimo = { x: p.x, z: p.z };
        empuje.push(ultimo);
      }
    if (dist(ultimo!, fin) > 0.01) empuje.push({ x: fin.x, z: fin.z });
    const hasta = largo(empuje);
    const hacia = camino[j]!;
    const tuerce = Math.acos(
      Math.max(-1, Math.min(1, delante(hacia) / Math.max(1e-6, dist(fin, hacia)))),
    );
    const recto =
      tuerce > Math.PI / 6 ? [{ x: fin.x + adelante.x * RECTO_AL_SOLTARSE, z: fin.z + adelante.z * RECTO_AL_SOLTARSE }] : [];
    const nuevo = [...empuje, ...recto, ...camino.slice(j)];
    const delta = hasta + largo([fin, ...recto, hacia]) - acum[j]!;
    return {
      camino: nuevo,
      espera: s.espera + delta,
      eje: s.eje + delta,
      remonta: s.remonta,
      ...(s.remonte ? { remonte: { entra: s.remonte.entra + delta, vira: s.remonte.vira + delta } } : {}),
      empuje: { trayectoria, hasta },
    };
  };

  /** La ruta de salida de un puesto, por la primera puerta de la plataforma si el AIP lo manda (H95): ver `porLaPrimeraPuerta`. */
  const porSuPuerta = (
    suGrafo: Grafo,
    desde: Punto,
    hasta: Punto,
    maxSalto: number,
    ocupados?: Ocupados,
    opciones?: Parameters<typeof rodajeEntre>[5],
    margen?: number,
  ): Ruta | null => {
    const trazar = (g: Grafo) => [rodajeEntre(g, desde, hasta, maxSalto, ocupados, opciones)];
    return porLaPrimeraPuerta(suGrafo, trazar(suGrafo), aero.aipPuestos?.primeraPuerta, trazar, margen)[0] ?? null;
  };

  /** Si todo el camino va por asfalto: calle, pista o plataforma. Con cajas, que se pregunta cada cinco metros de cada camino. */
  const enElAsfalto = enElPavimentoDe(aero, HOLGURA_DEL_PAVIMENTO);
  const porElAsfalto = (puntos: readonly Punto[]): boolean => {
    for (let i = 1; i < puntos.length; i++) {
      const a = puntos[i - 1]!;
      const b = puntos[i]!;
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let s = 0; s <= d; s += MUESTRA) {
        const t = d > 0 ? s / d : 0;
        const q: Punto = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        if (!enElAsfalto(q)) return false;
      }
    }
    return true;
  };

  /**
   * Una ruta entre un puesto y un punto del grafo, **por asfalto**, de los
   * puestos más cercanos: la más corta que no cruce hierba. El buscador
   * remata en línea recta del último nudo al puesto, y los puestos están en
   * la plataforma, no en las calles: ese remate vale si cae en la plataforma
   * y no vale si cruza el campo.
   */
  const rutaConPuesto = (
    punto: Punto,
    hacia: "puesto" | "punto",
    evitar: readonly EnElPlano[] | undefined,
    ocupados?: OcupadosEnElMundo,
    candidatos: Candidatos = { lista: puestos, deContacto: false },
    deOtros?: PuestosDeOtros,
    /** Si la ruta sirve para lo que se busca: ver `valeParaSalir`. Sin ella, cualquiera. */
    vale?: (puntos: readonly Punto[]) => boolean,
  ): RutaConPuesto | null => {
    const porDondeNo = enLaFicha(ocupados);
    for (const escalon of lejosDe(candidatos.lista, evitar)) {
      const hecha = rutaEntre(punto, hacia, escalon, porDondeNo, candidatos, deOtros, vale);
      if (hecha) return { ...hecha, lista: escalon };
    }
    return null;
  };

  /**
   * **Y de un puesto ya elegido, el que queda más cerca rodando** (H95): entre los suyos —la misma lista—
   * que en línea recta están a menos de lo que se rueda hasta él, que son los únicos que pueden ganarle. Se
   * elegía entre los ocho más cercanos en línea recta, y los de enfrente de la salida pueden estar al otro
   * lado de la plataforma; y se medía por lo corto y se iba por las calles que publica la casilla 20: en
   * Fuerteventura, el turbohélice que deja la 01 por la E6 iba al 35B, que le queda enfrente y al que se
   * llega por la L1 y la A1, 989 m.
   *
   * Ni por encima de nadie, ni recortado, ni de los que mejor no, si el elegido no lo era; y de los de
   * contacto, solo los que tienen su raya, que es por donde se entra y por donde saca el tractor: en Gran
   * Canaria, no al N11.
   */
  const alQueMenosSeRueda = (
    punto: Punto,
    elegida: RutaConPuesto,
    ocupados: OcupadosEnElMundo | undefined,
    { deContacto, mejorNo }: Candidatos,
    deOtros: PuestosDeOtros | undefined,
  ): RutaConPuesto => {
    const porDondeNo = enLaFicha(ocupados);
    let mejor: RutaConPuesto = porLasDeLlegar(elegida, porDondeNo);
    const cerca = elegida.lista.filter(
      (xy) =>
        Math.hypot(xy[0] - punto[0], xy[1] - punto[1]) < mejor.largo &&
        (!deContacto || !!entradaDelPuesto(aero, xy[0], -xy[1])) &&
        (elegida.alQueMejorNo || !mejorNo?.(xy)),
    );
    const rutas = rodajesDesde(grafo, punto, cerca, 400, porDondeNo);
    const porLargo = rutas
      .map((r, k) => ({ r, xy: cerca[k]! }))
      .filter((q): q is { r: Ruta; xy: Punto } => !!q.r && (elegida.ocupada || !q.r.ocupada))
      .sort((p, q) => p.r.largo - q.r.largo);
    let miradas = 0;
    for (const { r, xy } of porLargo) {
      const publicada = miradas < MIRA_POR_LAS_SUYAS ? publicadaHasta(punto, xy) : null;
      // El que las publica y por ellas no se llega por asfalto, o queda ya lejos, no es más cerca.
      if (publicada === null) continue;
      if (publicada) {
        miradas++;
        if (publicada.largo < mejor.largo && puestoLibre(xy[0], -xy[1], deOtros) && (elegida.ocupada || !pasaPor(publicada.puntos, porDondeNo)))
          mejor = { ...elegida, puntos: [...publicada.puntos], largo: publicada.largo, recortado: false };
        continue;
      }
      if (r.largo >= mejor.largo) continue;
      const puntos = hastaElPuesto(r, "puesto", deContacto);
      const extremo = puntos?.at(-1);
      if (!puntos || !extremo || !puestoLibre(extremo[0], -extremo[1], deOtros)) continue;
      if (!elegida.recortado && Math.hypot(extremo[0] - xy[0], extremo[1] - xy[1]) > HASTA_EL_PUESTO) continue;
      mejor = { ...elegida, puntos, largo: r.largo, ocupada: !!r.ocupada };
    }
    return mejor;
  };

  /**
   * **La mejor ruta entre `punto` y los puestos de `lista`**, de ocho en ocho y
   * de los más cercanos a los más lejanos. Ver `rutaConPuesto`.
   *
   * Si los ocho más cercanos solo dan un camino recortado —que acaba en el
   * último nudo de asfalto, en una calle, y no en el puesto: ver `mejorEntre`—,
   * se miran los ocho siguientes, y los otros ocho, por si alguno se alcanza
   * entero. Mirando solo los ocho, en Los Rodeos el turbohélice que aterrizaba
   * aparcaba al final del ramal de la entrada de la plataforma, a 137 m del
   * 13, que es por donde se llega a todos los puestos de ese lado y por donde
   * pasaba tu raya, a cuatro metros de su centro: te quedabas detrás de él
   * hasta que lo retiraban. Si ninguno de los veinticuatro se alcanza entero,
   * el recortado de los ocho primeros, como antes.
   */
  const rutaEntre = (
    punto: Punto,
    hacia: "puesto" | "punto",
    lista: readonly Punto[],
    porDondeNo: { puntos: Punto[]; radio: number } | undefined,
    candidatos: Candidatos,
    deOtros: PuestosDeOtros | undefined,
    vale: ((puntos: readonly Punto[]) => boolean) | undefined,
  ): Omit<RutaConPuesto, "lista"> | null => {
    const porCercania = [...lista].sort(
      (a, b) =>
        Math.hypot(a[0] - punto[0], a[1] - punto[1]) -
        Math.hypot(b[0] - punto[0], b[1] - punto[1]),
    );
    const primera = mejorEntre(punto, hacia, porCercania.slice(0, POR_TANDA), porDondeNo, candidatos, deOtros, vale);
    if (!primera || !primera.recortado) return primera;
    for (let desde = POR_TANDA; desde < Math.min(porCercania.length, POR_TANDA * TANDAS); desde += POR_TANDA) {
      const otra = mejorEntre(punto, hacia, porCercania.slice(desde, desde + POR_TANDA), porDondeNo, candidatos, deOtros, vale);
      if (otra && !otra.recortado && (!otra.ocupada || primera.ocupada)) return otra;
    }
    return primera;
  };

  /**
   * La ruta hasta el puesto, o desde él, por asfalto; `null` si ni quitándole el remate lo va.
   *
   * Si el remate hasta el puesto cruza campo —hay aeródromos con los
   * puestos dibujados lejos de toda calle y fuera de la plataforma
   * dibujada—, se acaba donde acaba el asfalto: en la última calle de la
   * plataforma, que es donde se le ve aparcar de lejos.
   *
   * Menos el remate a un puesto de contacto: está pegado a la terminal, en la
   * plataforma, aunque los datos no dibujen el asfalto hasta la fachada —en
   * Barajas no llega—. Si lo demás va por asfalto, el puesto se queda: de ahí
   * se sale empujado y ahí se llega con el morro a la pasarela.
   */
  const hastaElPuesto = (r: Ruta, hacia: "puesto" | "punto", deContacto: boolean): Punto[] | null => {
    const sinRemate = hacia === "puesto" ? r.puntos.slice(0, -1) : r.puntos.slice(1);
    return deContacto && sinRemate.length >= 2 && porElAsfalto(sinRemate)
      ? [...r.puntos]
      : recortarAlAsfalto([...r.puntos], hacia, porElAsfalto);
  };

  /**
   * La mejor ruta entre `punto` y los puestos de `cerca`: la que no pasa por
   * encima de nadie, de ésas la que llega entera al puesto, de ésas la de uno
   * que no sea de los que mejor no (`Candidatos.mejorNo`), y la más corta.
   */
  const mejorEntre = (
    punto: Punto,
    hacia: "puesto" | "punto",
    cerca: readonly Punto[],
    porDondeNo: { puntos: Punto[]; radio: number } | undefined,
    candidatos: Candidatos,
    deOtros: PuestosDeOtros | undefined,
    vale: ((puntos: readonly Punto[]) => boolean) | undefined,
  ): Omit<RutaConPuesto, "lista"> | null => {
    let mejor: Omit<RutaConPuesto, "lista"> | null = null;
    /*
     * Hacia los puestos, de una vez: el buscador corre una vez por origen y
     * cada destino es solo su último trozo. Uno por puesto eran ocho búsquedas
     * por boca, y en Gando volver a elegir la salida al tomar tierra costaba
     * noventa milisegundos —cinco fotogramas— con tu raya que rodear.
     */
    const rutas =
      hacia === "puesto"
        ? rodajesDesde(grafo, punto, cerca, 400, porDondeNo)
        : cerca.map((xy) => porSuPuerta(grafo, xy, punto, 400, porDondeNo));
    for (let k = 0; k < cerca.length; k++) {
      const r = rutas[k];
      if (!r) continue;
      const ocupada = !!r.ocupada;
      // La que no pasa por encima de nadie; y una entera, más larga, gana a una recortada.
      if (mejor && (ocupada && !mejor.ocupada)) continue;
      const alQueMejorNo = !!candidatos.mejorNo?.(cerca[k]!);
      if (mejor && ocupada === mejor.ocupada && !mejor.recortado && (alQueMejorNo || !mejor.alQueMejorNo) && r.largo >= mejor.largo) continue;
      const puntos = hastaElPuesto(r, hacia, candidatos.deContacto);
      if (!puntos) continue;
      /*
       * Y donde acaba de verdad, libre de los demás: recortado al asfalto, el camino
       * acaba en el último nudo de la plataforma, y ahí dos puestos distintos se
       * quedaban en el mismo sitio.
       */
      const extremo = hacia === "puesto" ? puntos[puntos.length - 1]! : puntos[0]!;
      if (!puestoLibre(extremo[0], -extremo[1], deOtros)) continue;
      if (vale && !vale(puntos)) continue;
      /*
       * **Y mejor uno al que se llega entero que uno recortado.** Recortado, el
       * avión se queda en el último nudo de asfalto, que es una calle: en Los
       * Rodeos, el turbohélice que salía esperaba su turno a sesenta metros del
       * puesto, en la entrada de la plataforma por la que se llega a todos los
       * de ese lado, con tu raya a dos metros de su centro. Tú no podías pasar,
       * él salía hacia ti por la misma calle, y a los treinta segundos frente a
       * frente se le retiraba (`PACIENCIA_CON_QUIEN_JUEGA` en `trafico.ts`).
       */
      const xy = cerca[k]!;
      const recortado = Math.hypot(extremo[0] - xy[0], extremo[1] - xy[1]) > HASTA_EL_PUESTO;
      if (mejor && ocupada === mejor.ocupada) {
        if (recortado && !mejor.recortado) continue;
        if (recortado === mejor.recortado) {
          if (alQueMejorNo && !mejor.alQueMejorNo) continue;
          if (alQueMejorNo === mejor.alQueMejorNo && r.largo >= mejor.largo) continue;
        }
      }
      mejor = { puntos, largo: r.largo, ocupada, recortado, alQueMejorNo };
    }
    return mejor;
  };

  /** Las calles de la plataforma, y el grafo con las de una ruta publicada: ver `grafoPorSusCalles` (H85). */
  const callesDePlataforma = aero.aipPuestos?.callesDePlataforma ?? [];
  const porEllas = (suyas: readonly string[]): Grafo => grafoPorSusCalles(grafo, suyas, new Set(callesDePlataforma));

  /**
   * **De una boca al puesto, por las calles que publica la casilla 20 del AIP y por su raya pintada** (H85),
   * como quien juega (`grafoDeLlegada` y `llegaEn` en `plan-de-vuelo.ts`): `undefined` si no las publica, y
   * `null` si por ellas no va por asfalto. Una vez por cada boca y cada puesto, que se preguntan una y otra
   * vez, al elegir la salida y al tomar tierra.
   */
  const publicadaHasta = (desde: Punto, fin: Punto): Ruta | null | undefined => {
    const aip = delAipEn(aero, fin[0], -fin[1]);
    const suyas = llegaPorDe(aip, pista.heading);
    const entrada = puestoEn(aero, fin[0], -fin[1])?.entrada;
    const [a, b] = [entrada?.at(-2), entrada?.at(-1)];
    if (!suyas || !entrada || !a || !b) return undefined;
    const clave = `${desde[0]},${desde[1]}|${fin[0]},${fin[1]}`;
    let hecha = publicadas.get(clave);
    if (hecha === undefined) {
      let mide = 0;
      for (let i = 1; i < entrada.length; i++) mide += Math.hypot(entrada[i]![0] - entrada[i - 1]![0], entrada[i]![1] - entrada[i - 1]![1]);
      /*
       * Y si su raya no da en la calle por detrás, enganchado a la última que nombra (H103), como quien juega
       * (`llegaEn`): la del 19 de Los Rodeos sale de la punta de la F y se curva hasta la parada, y sin esto se
       * llegaba a él por la R, recto entre el 15 y el 16.
       */
      const ultima = suyas.at(-1);
      const r = rodajeEntre(porEllas(aip?.salePor ? [...suyas, aip.salePor[0]!] : suyas), desde, fin, 400, undefined, {
        desdeLaCalle: true,
        llegaPorSuRaya: { haciaAtras: [a[0] - b[0], a[1] - b[1]], mide },
        ...(ultima ? { llegaEn: (t: Tramo) => t.ref === ultima } : {}),
      });
      publicadas.set(clave, (hecha = r && porElAsfalto(r.puntos) ? r : null));
    }
    return hecha;
  };
  const publicadas = new Map<string, Ruta | null>();
  /**
   * La ruta por las publicadas, con lo que mide; la misma si no las hay, si no valen o si por ellas pasa por
   * encima de alguien y por esta no. Ver `publicadaHasta`.
   */
  const porLasDeLlegar = (ruta: RutaConPuesto, porDondeNo: { puntos: Punto[]; radio: number } | undefined): RutaConPuesto => {
    const suya = publicadaHasta(ruta.puntos[0]!, ruta.puntos[ruta.puntos.length - 1]!);
    if (!suya || (!ruta.ocupada && pasaPor(suya.puntos, porDondeNo))) return ruta;
    return { ...ruta, puntos: [...suya.puntos], largo: suya.largo };
  };

  /**
   * **Si el camino acaba en la parada de la W de un puesto de la GA 2** (H162): el camino sigue de ahí por el empuje del
   * tractor, de espaldas, hasta el puesto, y se dice dónde para y dónde entra en la W. El centro acaba en la parada, con
   * la rueda de morro en la meta (`conLaRuedaAlFinal`); el último punto se pone en ella, que el empuje sale de ahí.
   */
  const deEspaldasAlPuesto = (
    camino: readonly EnElPlano[],
    deLaMeta: ReadonlyMap<Punto, { readonly xy: Punto; readonly remolque: RemolqueDesdeLaCalle }>,
  ): { camino: EnElPlano[]; llegada: LlegadaConTractor } | null => {
    const fin = camino[camino.length - 1];
    if (!fin) return null;
    let suyo: { readonly xy: Punto; readonly remolque: RemolqueDesdeLaCalle } | null = null;
    for (const m of deLaMeta.values()) if (!suyo && dist(fin, m.remolque.parada) < PARADA_EN_LA_CALLE) suyo = m;
    if (!suyo) return null;
    const { empuje, parada, calle } = suyo.remolque;
    const hastaLaParada = [...camino.slice(0, -1), { x: parada.x, z: parada.z }];
    // Del empuje, un punto cada metro: el rumbo lo pone el tractor, no el camino (`colocar` en `trafico.ts`).
    const empujado: EnElPlano[] = [];
    let ultimo: EnElPlano = hastaLaParada[hastaLaParada.length - 1]!;
    const final = empuje.poses[empuje.poses.length - 1]!;
    for (const q of empuje.poses.slice(1))
      if (dist(ultimo, q) >= 1 || q === final) empujado.push((ultimo = { x: q.x, z: q.z }));
    // Y dónde entra en la W: el primer punto, desde la parada hacia atrás, que ya está en su eje.
    const ejes = (aero.taxiways ?? []).filter((t) => t.ref === calle && !t.soloPintada).map((t) => t.path);
    const enSuEje = (p: EnElPlano) => ejes.some((l) => aLaPolilinea([p.x, -p.z], l) < EN_SU_EJE);
    let entra = hastaLaParada.length - 1;
    while (entra > 0 && enSuEje(hastaLaParada[entra - 1]!)) entra--;
    return {
      camino: [...hastaLaParada, ...empujado],
      llegada: { empuje, parada: largo(hastaLaParada), enLaCalle: largo(hastaLaParada.slice(0, entra + 1)) },
    };
  };

  let unaSola: boolean | undefined;
  let ejesDelTractor: { readonly eje: readonly Punto[]; readonly mitad: number }[] | undefined;
  const suelo: SueloDelTrafico = {
    llegada(desdeElUmbral, evitar, ocupados, pasarela, deOtros, morro, ala, remolcada) {
      /*
       * Con los puestos de los demás, si queda alguno libre; si no, como antes, que
       * un avión sin camino no puede aterrizar. Ver `PuestosDeOtros`.
       */
      if (deOtros?.ocupados.length && !deOtros.conTodos)
        return (
          suelo.llegada(desdeElUmbral, evitar, ocupados, pasarela, { ...deOtros, conTodos: true }, morro, ala, remolcada) ??
          suelo.llegada(desdeElUmbral, evitar, ocupados, pasarela, sinLosDemas(deOtros), morro, ala, remolcada)
        );

      /*
       * **La salida que antes deja la pista libre**, no la primera que hay.
       *
       * Se cogía la primera boca por delante de donde ya rueda despacio, y hay
       * bocas que no llevan a ninguna parte útil: en Guaraní la primera sale
       * a una calle que vuelve a la pista, y el avión rodaba setecientos
       * metros más por el asfalto antes de dejarlo —minuto y medio de roja
       * para quien esperaba—. Se mira cuánto le queda de pista a cada una,
       * contando lo que rueda hasta la boca y lo que sigue pisándola después,
       * y gana la que menos. Hacia delante mejor que hacia atrás, que dar la
       * vuelta en la pista es lo último que se hace; pero se hace —en El
       * Hierro la única calle está en medio—.
       */
      const puede = umbral + desdeElUmbral;
      const hastaLa = (along: number): number =>
        along >= puede ? along - puede : (puede - along) * VOLVER_CUESTA;
      /*
       * De la que menos cuesta llegar a la que más: lo que cuesta llegar a una
       * boca es lo menos que puede costar salir por ella, así que en cuanto
       * una sale bien las de detrás ya no se miran. Es lo que deja volver a
       * elegir al tomar tierra sin que se note: ver `rehacerLaLlegada` en
       * `trafico.ts`.
       */
      const enOrden = [...bocas].sort((a, b) => hastaLa(a.along) - hastaLa(b.along));
      /*
       * **Y los de la GA 2, si se deja remolcar** (H162), de día: a ellos se rueda hasta donde para la rueda de morro en
       * la W, que es la meta en la lista, como en el plan de quien juega (`metaDeLlegada`). Del AG4 al AG6 esa parada es
       * la misma, el final de la W: el puesto se lleva aparte (`deLaMeta`).
       */
      const remolcables = pasarela || !remolcada ? [] : remolcablesParaLlegar(ala, remolcada, morro);
      const deLosPuestos = candidatosPara(pasarela, deOtros, ala, remolcables);
      const deLaMeta = new Map<Punto, { readonly xy: Punto; readonly remolque: RemolqueDesdeLaCalle }>();
      const candidatos: Candidatos = !remolcables.length
        ? deLosPuestos
        : {
            ...deLosPuestos,
            lista: deLosPuestos.lista.map((xy) => {
              const suyo = remolcables.find((p) => p.xy === xy);
              const remolque = suyo && remolcada ? remolqueDeLlegada(suyo.xy, remolcada, morro ?? { rueda: 0 }) : null;
              if (!remolque) return xy;
              const rueda = ruedaDeMorroEn(remolque.parada, remolque.parada.rumbo, morro ?? { rueda: 0 });
              const meta: Punto = [rueda.x, -rueda.z];
              deLaMeta.set(meta, { xy, remolque });
              return meta;
            }),
          };
      const porDondeNo = enLaFicha(ocupados);
      type Boca = (typeof bocas)[number];
      /** Lo que cuesta salir por esa boca con esa ruta hasta el puesto, o `null` si no vale. */
      const porEsta = (
        boca: Boca,
        hecha: { readonly puntos: readonly Punto[]; readonly ocupada: boolean },
      ): { boca: Boca; coste: number; camino: EnElPlano[]; pista: number } | null => {
        const derecho = [enElEje(boca.along), ...hecha.puntos.map(alMundo)];
        // Y con la rueda de morro en el punto del puesto, no el centro. Ver `conLaRuedaAlFinal`.
        const camino = conLaRuedaAlFinal(pasarela ? alPuestoPorSuRaya(derecho, pasarela) : derecho, morro);
        const enLaPista = hastaSalir(camino, ejes, ancho);
        // Y la deja de verdad: un camino que se queda en la pista, o que
        // vuelve a ella para acabar encima, no vale.
        const fin = ejes(camino[camino.length - 1]!);
        const acabaFuera =
          Math.abs(fin.across) > ancho / 2 + FUERA_DEL_EJE ||
          Math.abs(fin.along) > mitad;
        if (enLaPista >= largo(camino) - 1 || !acabaFuera) return null;
        /*
         * Ni la cruza después de haberla dejado: ya ha dicho «pista libre», y
         * volver a pisarla camino del puesto es meterse en una pista que la
         * torre le está dando a otro —quizá a ti—.
         */
        if (pisaLaPista(camino, enLaPista + 1, Infinity, ejes, ancho, mitad))
          return null;
        const haciaDelante = boca.calles.some((t) =>
          saleHacia(t, grafo.nudos[boca.nudo]!, pista.heading),
        );
        const coste =
          hastaLa(boca.along) +
          enLaPista * VOLVER_CUESTA +
          (haciaDelante ? 0 : TORCER_CUESTA) +
          (hecha.ocupada ? OCUPADA_CUESTA : 0);
        /*
         * **Y la pista queda libre al pasar la doble raya de la salida**, no
         * al asomar las ruedas fuera del asfalto. Se daba por libre a ocho
         * metros del borde, y a esa distancia un turbohélice de veintisiete
         * metros de envergadura todavía tiene media ala sobre la pista: en La
         * Gomera se oía «pista libre» con el otro rodando a mil noventa metros
         * del umbral, a veintitantos del eje. «Pista libre» es haber pasado el
         * punto de espera de la calle, el mismo que respeta quien va a entrar;
         * si el camino no llega tan lejos, cuando acaba. Ver `DOBLE_RAYA`.
         */
        const libre = Math.max(
          enLaPista,
          hastaSalir(camino, ejes, ancho, DOBLE_RAYA),
        );
        return { boca, coste, camino, pista: libre };
      };
      let mejor: (NonNullable<ReturnType<typeof porEsta>> & { readonly hecha: RutaConPuesto }) | null = null;
      for (const boca of enOrden) {
        if (mejor && hastaLa(boca.along) >= mejor.coste) continue;
        const hecha = rutaConPuesto(grafo.nudos[boca.nudo]!, "puesto", evitar, ocupados, candidatos, deOtros);
        const suya = hecha && porEsta(boca, porLasDeLlegar(hecha, porDondeNo));
        if (hecha && suya && (!mejor || suya.coste < mejor.coste)) mejor = { ...suya, hecha };
      }
      if (!mejor) return null;
      /*
       * **Y por la salida elegida, al puesto al que menos se rueda** (H95), y no al más cercano de los
       * ocho de enfrente. Aparte y una vez: mirarlos todos por cada boca, en Barajas, son trescientos por
       * treinta. La pista queda libre igual de pronto, o se queda el de antes.
       */
      const { boca, hecha } = mejor;
      const suya = porEsta(boca, alQueMenosSeRueda(grafo.nudos[boca.nudo]!, hecha, ocupados, candidatos, deOtros));
      const { camino, pista: libre } = suya && suya.coste <= mejor.coste + 1 && suya.pista <= mejor.pista + 1 ? suya : mejor;
      const conTractor = deLaMeta.size ? deEspaldasAlPuesto(camino, deLaMeta) : null;
      if (conTractor) return { boca: boca.along - umbral, camino: conTractor.camino, pista: libre, conTractor: conTractor.llegada };
      return { boca: boca.along - umbral, camino, pista: libre };
    },

    salida(evitar, porDondeVas, pistaQueNecesita = 0, pasarela, deOtros, morro, ala, remolcada, potencia) {
      if (deOtros?.ocupados.length && !deOtros.conTodos)
        return (
          suelo.salida(evitar, porDondeVas, pistaQueNecesita, pasarela, { ...deOtros, conTodos: true }, morro, ala, remolcada, potencia) ??
          suelo.salida(evitar, porDondeVas, pistaQueNecesita, pasarela, sinLosDemas(deOtros), morro, ala, remolcada, potencia)
        );
      // Los de la GA 2, si se deja remolcar (H157).
      const remolcables = pasarela ? [] : remolcablesPara(ala, remolcada, morro);
      /*
       * **Con la rueda de morro en el punto del puesto** (#191): empujado, el centro va
       * por detrás con el morro al edificio —ver `empujado`—; de frente, por detrás y
       * mirando hacia donde sale. Ver `desdeLaRueda`.
       */
      const conSuRueda = (h: SalidaDelPuesto): SalidaDelPuesto => {
        // El remolcado ya empieza con la rueda de morro en el punto del puesto (H157): ver `remolcadaHastaSuCalle`.
        if (h.empuje) return h;
        const p0 = h.camino[0];
        /*
         * **O el turbohélice en power-back** (H166): de un «R» con la observación (1), marcha atrás con sus hélices por
         * la trayectoria del empuje del tráfico, y sin tractor. Aparecía ya dado la vuelta y salía hacia delante, que
         * no lo hace nadie. Si su raya no lo saca, como antes.
         */
        if (!pasarela && potencia && p0 && conPotencia(p0, ala)) {
          const atras = empujado(h, potencia, true);
          if (atras.empuje) return { ...atras, porPotencia: true };
        }
        // Y el que sale hacia delante sin dar la vuelta, con el centro detrás de la parada (H152).
        if (!pasarela && p0 && rumboDeSuVuelta(aero, [p0.x, -p0.z]) !== null) return detrasDeLaRueda(h, morro);
        return desdeLaRueda(pasarela ? empujado(h, pasarela) : h, morro);
      };
      /*
       * Por la boca más cerca de la cabecera de salida —la que deja más pista
       * por delante—: del puesto a la boca por las calles, y en el camino, la
       * doble raya donde la calle ya está a la distancia de un punto de
       * espera. Es la cuenta que usa el plan de tierra para quien juega.
       *
       * **Y en tu misma doble raya, si es la suya: detrás de ti, en la cola.**
       * Aquí se apartaba de tu doble raya a la boca siguiente, y la siguiente
       * queda más lejos de la cabecera: en Guaraní, con la paralela, el
       * reactor salía del puesto hacia la otra punta de la pista mientras tú
       * ibas a la cabecera. «Si los aviones deben ir hacia la cabecera X, ¿por
       * qué este rueda a la cabecera contraria?» Un aeropuerto de verdad no
       * reparte a los que salen por puntos de espera distintos para que no se
       * junten: los pone en fila en el mismo, y el que llega detrás espera.
       * Ahora el tráfico ve a quien juega —ver `cedeA` en `trafico.ts`— y la
       * fila se hace sola, también contigo delante.
       *
       * **Y nunca con menos pista de la que necesita su tipo**, ni desde una
       * intersección que su AIP no deja. Una boca a mitad de pista es una
       * salida por intersección: en Los Rodeos solo desde la E-2 por la 12 y
       * la E-4 por la 30, y un reactor no sale con mil quinientos metros por
       * delante cuando pide dos mil. Ver `pistaDesde`.
       *
       * Lo único que se sigue evitando es esperar **encima de la calle por la
       * que vas a pasar** camino de otra doble raya: eso no es una fila, es un
       * tapón. El final de tu raya —tu doble raya y lo que hay justo antes—
       * es la fila, y ahí sí se espera.
       */
      void evitar;
      const deCabecera = [...bocasDeSalida].sort((a, b) => a.along - b.along);
      const fin = porDondeVas?.[porDondeVas.length - 1];
      const deTuCalle = (porDondeVas ?? []).filter(
        (e) => !fin || dist(e, fin) > PASA_A_TU_LADO + FILA_DE_SALIDA,
      );
      /*
       * Por orden de pista por delante: la primera que se puede rodar y le da
       * su pista. **Y si ninguna se la da, remonta**: entra por la que más
       * cerca queda de la cabecera de las que se pueden rodar, rueda por la
       * pista hasta su principio y da la vuelta allí. Era lo que el tráfico no
       * sabía hacer, y salía desde donde entrara con la pista que quedase: el
       * turbohélice de La Gomera con cuatrocientos metros por la 09, cuando
       * pide mil doscientos; el reactor de La Palma desde media pista, donde
       * el AIP no deja salir por intersección a nadie. Ningún avión despega
       * con menos pista de la que necesita.
       */
      /**
       * Si de esa ruta se llega a la doble raya por su calle y sin pisar la pista; y, si sale
       * empujado, sin la raya de lado (`saleDeLado`), salvo que ningún puesto la dé de otra
       * manera: entonces, como antes, que un avión sin salida no despega.
       */
      const valeParaSalir =
        (deLadoTambien: boolean) =>
        (puntos: readonly Punto[]): boolean => {
          const h = cortarEnLaRaya(puntos.map(alMundo), ejes, ancho, mitad);
          return (
            !!h &&
            !pisaLaPista(h.hastaLaRaya, 0, Infinity, ejes, ancho, mitad) &&
            (deLadoTambien || !pasarela || !saleDeLado(h.hastaLaRaya, pasarela))
          );
        };
      /**
       * **Y empujado, hacia el APROAR de su puesto** (H76), la misma regla que el plan de quien
       * juega (`rutasHaciaElAproar` en `plan-de-vuelo.ts`): si la carta lo publica, la ruta sale
       * de espaldas por la raya pintada y por la calle hacia él, y el empuje, el corto del
       * tráfico, acaba con el morro a ese lado. Si no hay ruta así, `null`: la de siempre.
       */
      /**
       * Y de frente, por las calles que publica la casilla 20 para su puesto (H85); de la segunda línea de
       * Tenerife Sur, por delante y hacia el umbral en uso (H95, `saleDeFrente`); y del AG1 de Los Rodeos, hacia delante
       * a la Y, que su raya da la vuelta y deja el avión mirando a ella (H149, `saleDeSuVuelta`). Y del AG2 y del AG3, por
       * su vuelta de salida pintada, hacia delante, y de donde vuelve a la raya de entrada, por ella a la Y (H150,
       * `vueltaDeSalida`), con lo mismo que el plan de quien juega. `null` si no, o si no vale.
       */
      const porLasDeSalir = (puntos: readonly Punto[]): Punto[] | null => {
        const puesto = puntos[0]!;
        const destino = puntos[puntos.length - 1]!;
        const salePor = delAipEn(aero, puesto[0], -puesto[1])?.salePor;
        if (!salePor || !callesDePlataforma.length) return null;
        const suyo = porEllas(salePor);
        const vuelta = vueltaDeSalida(aero, puesto);
        const porSuVuelta = vuelta && porSuPuerta(suyo, vuelta.vuelveA, destino, 400, undefined, { sentido: [vuelta.sentido] }, DELANTE_DE_QUIEN_RUEDA);
        const deFrente = saleDeFrente(aero, puesto, pista.heading) ?? saleDeSuVuelta(aero, puesto);
        const r =
          (vuelta && porSuVuelta ? precedidaDe(vuelta.puntos, salePor[0]!, vuelta.pintadaHasta, porSuVuelta) : null) ??
          (deFrente && porSuPuerta(suyo, puesto, destino, 400, undefined, deFrente, DELANTE_DE_QUIEN_RUEDA)) ??
          porSuPuerta(suyo, puesto, destino, 400, undefined, { saleEn: (t) => t.ref === salePor[0] });
        // Y del que da la vuelta, con el morro como lo deja la raya (H149).
        const comoSuRaya = rumboDeSuVuelta(aero, puesto);
        const puntosDeSalir = r && comoSuRaya !== null ? arrancandoComoSuRaya(r.puntos, comoSuRaya) : r?.puntos;
        return puntosDeSalir && porElAsfalto(puntosDeSalir) && valeParaSalir(true)(puntosDeSalir) ? [...puntosDeSalir] : null;
      };
      /**
       * **Y de la GA 2, remolcada hasta el eje de la W** (H157): el remolque de `remolqueHastaSuCalle`, hacia delante y
       * con el motor parado, y desde donde suelta el tractor, por sus medios por las calles que publica la casilla 20
       * (`salePor`), hacia donde mira. `undefined` si el puesto no es de esos; `null` si lo es y no hay por dónde.
       */
      const remolcadaHastaSuCalle = (
        puntos: readonly Punto[],
      ): { readonly puntos: Punto[]; readonly empuje: NonNullable<SalidaDelPuesto["empuje"]> } | null | undefined => {
        const puesto = puntos[0]!;
        const destino = puntos[puntos.length - 1]!;
        const suyo = remolcables.find((p) => Math.hypot(p.xy[0] - puesto[0], p.xy[1] - puesto[1]) < 0.5);
        if (!suyo || !remolcada) return undefined;
        const calle = suyo.aip!.conTractorHasta!;
        const trayectoria = remolqueDe(suyo.xy, remolcada, morro ?? { rueda: 0 });
        const fin = trayectoria?.poses.at(-1);
        if (!trayectoria || !fin) return null;
        const desde: Punto = [fin.x, -fin.z];
        const r = porSuPuerta(porEllas(suyo.aip?.salePor ?? [calle]), desde, destino, 400, undefined, {
          sentido: [[Math.sin(fin.rumbo), Math.cos(fin.rumbo)]],
          saleEn: (t) => t.ref === calle,
        });
        if (!r || !porElAsfalto(r.puntos)) return null;
        // El remolque, en el camino, de punto en punto, como el empuje (`empujado`).
        const tramo: EnElPlano[] = [];
        let ultimo: EnElPlano | null = null;
        for (const q of trayectoria.poses)
          if (!ultimo || dist(ultimo, q) >= PASO_DEL_EMPUJE) {
            ultimo = { x: q.x, z: q.z };
            tramo.push(ultimo);
          }
        if (dist(ultimo!, fin) > 0.01) tramo.push({ x: fin.x, z: fin.z });
        const hasta = largo(tramo);
        const resto = r.puntos.filter((q, i) => i > 0 || Math.hypot(q[0] - desde[0], q[1] - desde[1]) > 0.01);
        const todo = [...tramo.map((q): Punto => [q.x, -q.z]), ...resto];
        return valeParaSalir(true)(todo) ? { puntos: todo, empuje: { trayectoria, hasta } } : null;
      };
      /**
       * **Y el turbohélice no sale de un «R» del que no puede salir en power-back** (H166): no lleva tractor, y de uno así
       * aparecía dado la vuelta. Era el 13 de Los Rodeos, a 11 m de su punto publicado y sin raya publicada (`lejos`), que
       * por la 30 era el primero que cogía; desde la H167 está en su punto, con la raya de la carta, y sale de él así. Si no
       * queda otro, como antes.
       */
      const deEmpuje = (p: EnElPlano): boolean => {
        const aip = delAipEn(aero, p.x, p.z);
        return !!aip?.porPotencia && seSaleEmpujado(aip);
      };
      // Y los que lo dejan pero de los que no sale la trayectoria, vistos al probar (abajo).
      const noSalen: EnElPlano[] = [];
      const queSalenSinTractor = (c: Candidatos): Candidatos => {
        if (!potencia || pasarela) return c;
        /*
         * Ni uno que el AIP no publica, en el campo que da el power-back: en Los Rodeos, el de OpenStreetMap sin nombre
         * que quedaba entre el 12 y el 13, que con el 13 fuera era el primero que cogía por la 30, y salía igual. La H167
         * lo quitó de la ficha (`NO_PUBLICADOS` en `scripts/puestos-del-aip.mjs`); la regla sigue para el que venga.
         */
        const publica = !!aero.aipPuestos?.porPotencia;
        const lista = c.lista.filter((xy) => {
          const p = { x: xy[0], z: -xy[1] };
          if (publica && !delAipEn(aero, p.x, p.z)?.carta) return false;
          return (!deEmpuje(p) || conPotencia(p, ala)) && !noSalen.some((q) => dist(q, p) < 1);
        });
        return lista.length ? { ...c, lista } : c;
      };
      /**
       * **Y en power-back, de espaldas por su raya pintada** (H166): la ruta sale del puesto hacia atrás por la raya, como
       * la de quien juega (`saleDeEspaldas` en `plan-de-vuelo.ts`), y el power-back acaba donde ella encuentra la calle.
       * Con la ruta de salir hacia delante, la prolongación de la raya la encontraba lejos: del 29 por la 12, a 181 m, al
       * otro lado de la Z. `null` si el puesto no es de esos o no hay ruta así.
       */
      const deEspaldasConPotencia = (puntos: readonly Punto[]): Punto[] | null => {
        const puesto = puntos[0]!;
        const destino = puntos[puntos.length - 1]!;
        const p0 = alMundo(puesto);
        if (!potencia || !conPotencia(p0, ala)) return null;
        const pintada = rumboDeLaPintada(p0.x, p0.z, edificios, entradaDelPuesto(aero, p0.x, p0.z));
        if (pintada === null) return null;
        const deEspaldas: Punto = [-Math.sin(pintada), -Math.cos(pintada)];
        const salePor = delAipEn(aero, p0.x, p0.z)?.salePor;
        const suGrafo = salePor ? porEllas(salePor) : grafo;
        const ruta = porSuPuerta(suGrafo, puesto, destino, 220, undefined, { deEspaldas });
        if (!ruta) return null;
        const [pasando] = pasandoElCruce(suGrafo, [destino], [ruta], deEspaldas, undefined, undefined);
        for (const r of [pasando, ruta]) if (r && porElAsfalto(r.puntos) && valeParaSalir(true)(r.puntos)) return [...r.puntos];
        return null;
      };
      const haciaSuAproar = (puntos: readonly Punto[], pasarela: PasarelaDelTrafico): Punto[] | null => {
        const puesto = puntos[0]!;
        const destino = puntos[puntos.length - 1]!;
        const p0 = alMundo(puesto);
        const aproar = aproarDe(delAipEn(aero, p0.x, p0.z), pista.heading);
        if (!aproar || !enUnPuestoDeEmpuje(p0, pasarela)) return null;
        const acabaHaciaEl = (linea: readonly Punto[]): boolean => {
          const h = cortarEnLaRaya(linea.map(alMundo), ejes, ancho, mitad);
          const fin = h && empujeDelTrafico(p0, h.hastaLaRaya, pasarela)?.empuje?.poses.at(-1);
          return !!fin && cumpleElAproar(fin.rumbo, aproar);
        };
        // Por las calles que publica la casilla 20, si las publica (H85).
        const salePor = delAipEn(aero, p0.x, p0.z)?.salePor;
        const suGrafo = salePor ? porEllas(salePor) : grafo;
        const porLasSuyas = salePor
          ? (r: Ruta): boolean =>
              r.letras.includes(salePor[salePor.length - 1]!) && !r.letras.some((l) => callesDePlataforma.includes(l) && !salePor.includes(l))
          : undefined;
        if (!porLasSuyas && acabaHaciaEl(puntos)) return null;
        const pintada = rumboDeLaPintada(p0.x, p0.z, edificios, entradaDelPuesto(aero, p0.x, p0.z));
        if (pintada === null) return null;
        const sentido = aproar.map((r): Punto => [Math.sin(r), Math.cos(r)]);
        const deEspaldas: Punto = [-Math.sin(pintada), -Math.cos(pintada)];
        for (const [soloPorLasSuyas, enLaPrimera] of porLasSuyas
          ? ([[true, true], [true, false], [false, true], [false, false]] as const)
          : ([[false, true], [false, false]] as const)) {
          const ruta = porSuPuerta(suGrafo, puesto, destino, 220, undefined, { deEspaldas, sentido, enLaPrimera });
          if (!ruta) continue;
          /*
           * **Y empujando un poco más, si así se llega a un ramal que queda antes del cruce** (H79,
           * `pasandoElCruce`): la ruta empieza donde acaba el empuje. Es lo que hace el tractor en
           * el T2 de Lanzarote para salir por la C.
           */
          const [pasando] = pasandoElCruce(suGrafo, [destino], [ruta], deEspaldas, undefined, porLasSuyas);
          for (const r of [pasando, ruta])
            if (r && (!soloPorLasSuyas || porLasSuyas!(r)) && valeParaSalir(false)(r.puntos) && acabaHaciaEl(r.puntos)) return [...r.puntos];
        }
        return null;
      };
      /*
       * El radio de giro de este avión, para lo que se come alinearse: el de
       * su batalla si sale de pasarela, como `radioDeGiro` en `flight/cabe.ts`.
       * Los demás giran más cerrado que lo que redondea la raya, así que con
       * cero la cuenta da lo mismo. Ver `pistaDesde`.
       */
      const radio = pasarela ? pasarela.batalla / Math.tan(GIRO_DE_MORRO) : 0;
      const buscar = (deLadoTambien: boolean): SalidaDelPuesto | null => {
        let deReserva: ReturnType<SueloDelTrafico["salida"]> = null;
        let remonte: ReturnType<SueloDelTrafico["salida"]> = null;
        let remonteEncima: ReturnType<SueloDelTrafico["salida"]> = null;
        for (let i = 0; i < deCabecera.length; i++) {
          /*
           * **De las primeras bocas desde la cabecera; y si ninguna sirve, de las demás**,
           * remontando más pista. En El Hierro, por la 34, del grupo del 3 no se llega
           * a ninguna de las seis primeras sin pisar la pista —la ruta más corta va por
           * las rayas de rodaje pintadas sobre ella—, y sí a la C y a la D, más arriba,
           * por la línea de entrada de su grupo: se entra por ahí y se remonta, que es
           * lo que se hace en un campo sin calle paralela, y lo que publica su AIP, con
           * salida autónoma de todos sus puestos (AD 2-GCHI PDC 1-2). Sin esto, de esos
           * puestos no salía nadie, ni del 2A por la 34 ni del 1 por la 16.
           */
          if (i >= BOCAS_DE_SALIDA && (deReserva || remonte || remonteEncima)) break;
          const boca = deCabecera[i]!;
          const nudo = grafo.nudos[boca.nudo]!;
          /*
           * **Y de un puesto del que se llega a la doble raya por la calle**, sin pisar la
           * pista: se mira al elegir el puesto, no después. Se elegía el más cercano a la
           * boca y luego se veía si valía; en El Hierro, contigo en el 2, el único puesto
           * apartado de ti era el 3A, que sale a la pista por encima de ella, y el
           * turbohélice que esperaba para salir se quedaba sin camino —`despega: 0`— con
           * siete puestos más a mano. Ver `lejosDe`.
           */
          const masCorta = rutaConPuesto(
            nudo,
            "punto",
            evitar,
            undefined,
            queSalenSinTractor(candidatosPara(pasarela, deOtros, ala, remolcables)),
            deOtros,
            valeParaSalir(deLadoTambien),
          )?.puntos;
          if (!masCorta) continue;
          // De la GA 2, remolcada hasta la W (H157); si no hay por dónde, por esta boca no.
          const remolcado = remolcables.length ? remolcadaHastaSuCalle(masCorta) : undefined;
          if (remolcado === null) continue;
          const conRemolque = remolcado ? { empuje: remolcado.empuje } : {};
          // Del puesto elegido, hacia su APROAR, si la carta lo da (H76).
          const ruta =
            remolcado?.puntos ??
            ((pasarela ? haciaSuAproar(masCorta, pasarela) : (deEspaldasConPotencia(masCorta) ?? porLasDeSalir(masCorta))) || masCorta);
          /*
           * Si da su pista se mira ya con la calle por la que se llega, que es la
           * que decide cuánto se come alinearse: ver `pistaDesde`.
           */
          const daSuPista =
            !llegaAlReves(boca, ruta) && pistaDesde(boca, ruta, radio) >= pistaQueNecesita;
          if (!daSuPista && remonte) continue;
          const hecha = cortarEnLaRaya(ruta.map(alMundo), ejes, ancho, mitad);
          if (!hecha) continue;
          // Y hasta la raya no pisa la pista: sin permiso no se entra.
          if (pisaLaPista(hecha.hastaLaRaya, 0, Infinity, ejes, ancho, mitad))
            continue;
          const entrada = enElEje(boca.along);
          // De la raya a la pista, por lo que queda de calle, no en diagonal.
          const hastaElEje = [...hecha.resto, entrada];
          const espera = largo(hecha.hastaLaRaya);
          const raya = hecha.hastaLaRaya[hecha.hastaLaRaya.length - 1]!;
          const encimaDeTuCalle = deTuCalle.some((e) => dist(raya, e) <= PASA_A_TU_LADO);
          if (daSuPista) {
            // Y ya en el eje, unos metros hacia donde se despega: alineado; y
            // entrando por detrás del umbral, en el umbral.
            const alineado = enElEje(Math.max(boca.along + 30, -mitad + 5));
            const camino = [...hecha.hastaLaRaya, ...hastaElEje.slice(1), alineado];
            const salida = {
              camino,
              espera,
              eje: espera + largo(hastaElEje) + dist(entrada, alineado),
              remonta: 0,
              ...conRemolque,
            };
            if (!encimaDeTuCalle) return salida;
            deReserva ??= salida;
            continue;
          }
          const vuelta = mediaVuelta();
          const alineado = enElEje(vuelta.alineado);
          const porLaPista = [entrada, ...vuelta.puntos, alineado];
          const entra = espera + largo(hastaElEje);
          const salida = {
            camino: [...hecha.hastaLaRaya, ...hastaElEje.slice(1), ...vuelta.puntos, alineado],
            espera,
            eje: entra + largo(porLaPista),
            remonta: Math.max(0, boca.along - (vuelta.alineado - 10)),
            remonte: { entra, vira: entra + dist(entrada, vuelta.puntos[0]!) },
            ...conRemolque,
          };
          if (!encimaDeTuCalle) remonte = salida;
          else remonteEncima ??= salida;
        }
        return deReserva ?? remonte ?? remonteEncima;
      };
      /*
       * Y si del «R» que cogió no le sale el power-back (H166) —la ruta de ese puesto no da la trayectoria—, otra vez sin
       * él, unas pocas: de ahí no tiene cómo salir sin tractor.
       */
      /*
       * Y el puesto es el de la ficha más cercano: la ruta de uno puede acabar recortada en el nudo de al lado, y del 12 por
       * la 30 acababa entre el 12 y el 13, a 10 m del suyo.
       */
      const elPuesto = (p: EnElPlano): EnElPlano | null => {
        let mejor: EnElPlano | null = null;
        for (const xy of puestos) {
          const q = { x: xy[0], z: -xy[1] };
          if (dist(q, p) < RECORTADO_HASTA && (!mejor || dist(q, p) < dist(mejor, p))) mejor = q;
        }
        return mejor;
      };
      let hecha = buscar(false) ?? buscar(true);
      for (let otra = 0; otra < 4 && hecha && potencia && !pasarela; otra++) {
        const p0 = hecha.camino[0] && elPuesto(hecha.camino[0]);
        if (!p0 || !deEmpuje(p0) || conSuRueda(hecha).porPotencia) break;
        noSalen.push(p0);
        hecha = buscar(false) ?? buscar(true) ?? hecha;
      }
      return hecha ? conSuRueda(hecha) : hecha;
    },

    nuncaALaVezCon(puesto) {
      return nuncaALaVezCon(aero, puesto.x, puesto.z).map(alMundo);
    },
    tractorQueViene(donde) {
      const p = puestoEn(aero, donde.x, donde.z);
      if (!p) return null;
      const puesto = alMundo(p.xy);
      const desde = porDondeVieneElTractor(aero, puesto);
      pavimento ??= pavimentoDibujado(aero);
      const enElSuelo = pavimento;
      return desde ? { desde, vale: (camino) => tractorSinPisarANadie(aero, camino, puesto, enElSuelo) } : null;
    },
    enLaCalleDelTractor(donde, conSusPuestos = false) {
      if (conSusPuestos && conTractor.some((p) => Math.hypot(p.xy[0] - donde.x, -p.xy[1] - donde.z) < OTRO_PUESTO)) return true;
      ejesDelTractor ??= (aero.taxiways ?? [])
        .filter((t) => !t.soloPintada && conTractor.some((p) => p.aip?.conTractorHasta === t.ref))
        .map((t) => ({ eje: t.path, mitad: anchoDeLaCalleEn(aero, t.path[0]!) / 2 }));
      return ejesDelTractor.some((e) => aLaPolilinea([donde.x, -donde.z], e.eje) < e.mitad);
    },
    incompatiblesCon(puesto) {
      return incompatiblesCon(aero, puesto.x, puesto.z).map(alMundo);
    },
    anchoDeLaCalle(donde) {
      return anchoDeLaCalleEn(aero, [donde.x, -donde.z]);
    },

    unaSolaCalle() {
      if (unaSola !== undefined) return unaSola;
      unaSola = false;
      const sale = suelo.salida();
      if (!sale) return unaSola;
      const raya = aLosMetros(sale.camino, sale.espera);
      const parado: Punto = [raya.x, -raya.z];
      const ocupados = { puntos: [parado], radio: PASA_A_TU_LADO };
      let alguna = false;
      for (const boca of bocas)
        for (const xy of puestos) {
          // Un puesto al lado de la doble raya no dice nada de la calle.
          if (Math.hypot(xy[0] - parado[0], xy[1] - parado[1]) < PASA_A_TU_LADO)
            continue;
          const ruta = rodajeEntre(grafo, grafo.nudos[boca.nudo]!, xy, 400, ocupados);
          if (!ruta) continue;
          alguna = true;
          if (!ruta.ocupada) return unaSola;
        }
      unaSola = alguna;
      return unaSola;
    },
  };
  return suelo;
}

/** El punto de un camino a tantos metros de su principio. */
function aLosMetros(camino: readonly EnElPlano[], metros: number): EnElPlano {
  let recorrido = 0;
  for (let i = 1; i < camino.length; i++) {
    const a = camino[i - 1]!;
    const b = camino[i]!;
    const d = dist(a, b);
    if (recorrido + d >= metros) {
      const t = d > 0 ? (metros - recorrido) / d : 0;
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
    }
    recorrido += d;
  }
  return camino[camino.length - 1]!;
}

/**
 * Quita del lado del puesto los puntos que cruzan campo, hasta dos: el remate
 * recto al puesto y, como mucho, el del nudo de antes. Si ni así va por
 * asfalto, `null`.
 */
function recortarAlAsfalto(
  puntos: Punto[],
  hacia: "puesto" | "punto",
  porElAsfalto: (p: readonly Punto[]) => boolean,
): Punto[] | null {
  for (let quitados = 0; quitados <= 2 && puntos.length >= 2; quitados++) {
    if (porElAsfalto(puntos)) return puntos;
    if (hacia === "puesto") puntos.pop();
    else puntos.shift();
  }
  return null;
}

/**
 * El camino hasta la doble raya: se recorre la ruta desde la pista hacia
 * atrás hasta el primer punto a la distancia de un punto de espera, y ahí se
 * corta. `null` si la ruta llega a la pista por encima de ella —desde otra
 * boca, rodando por el asfalto— y no por su calle.
 */
function cortarEnLaRaya(
  ruta: readonly EnElPlano[],
  ejes: (p: EnElPlano) => { along: number; across: number },
  ancho: number,
  mitad: number,
): { hastaLaRaya: EnElPlano[]; resto: EnElPlano[] } | null {
  /*
   * **Por el eje**, que es por donde va la pista en el grafo, y no «cerca de
   * la pista»: una salida rápida se aparta del eje en un ángulo tan cerrado
   * que su raya pasa cien metros dentro de la franja. En Los Rodeos la E-2,
   * la que el AIP deja para salir por la 12, se daba por «rodar por la pista
   * desde otra boca» y no valía nunca.
   */
  const sobreLaPista = (p: EnElPlano): boolean => {
    const e = ejes(p);
    return Math.abs(e.across) < FUERA_DEL_EJE && Math.abs(e.along) <= mitad;
  };
  const aparte = ancho / 2 + DOBLE_RAYA;
  let porLaPista = 0;
  for (let i = ruta.length - 1; i > 0; i--) {
    const b = ruta[i]!;
    const a = ruta[i - 1]!;
    const da = Math.abs(ejes(a).across);
    const db = Math.abs(ejes(b).across);
    if (da >= aparte) {
      const t = da > db ? Math.max(0, Math.min(1, (da - aparte) / (da - db))) : 0;
      const raya = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
      return {
        hastaLaRaya: [...ruta.slice(0, i), raya],
        resto: [raya, ...ruta.slice(i)],
      };
    }
    // Rodando por la pista desde otra boca no se llega a la raya de ésta.
    if (sobreLaPista(a) && sobreLaPista(b)) porLaPista += dist(a, b);
    if (porLaPista > RODANDO_HASTA_LA_BOCA) return null;
  }
  return null;
}

/** Lo que tuerce, rad, y lo que anda, m, cada paso de `arrancandoComoSuRaya`: un radio de siete metros. */
const GIRO_AL_ARRANCAR = (12 * Math.PI) / 180;
const PASO_AL_ARRANCAR = 1.5;
/** Lo que anda como aparca antes de torcer a un punto que tiene encima, m: ver `arrancandoComoSuRaya`. */
const COMO_APARCA = 0.5;

/**
 * **De la parada, con el morro como lo deja la raya, y torciendo hacia el primer tramo** (H149): el tráfico mira hacia
 * donde rueda (`porElCamino` en `trafico.ts`), así que la avioneta que espera en el AG1 de Los Rodeos miraba al 163 de su
 * recta a la boca de la Y, y no al 115 de la raya pintada, que es como aparca. Ahora sale de la parada al 115 y tuerce
 * doce grados cada metro y medio hasta encarar el punto siguiente, que la avioneta y el bimotor dan de sobra. En los ejes
 * de la ficha; `rumbo`, del norte a la derecha.
 */
function arrancandoComoSuRaya(puntos: readonly Punto[], rumbo: number): Punto[] {
  const siguiente = puntos[1];
  if (!siguiente) return [...puntos];
  const salida: Punto[] = [puntos[0]!];
  let [x, y] = puntos[0]!;
  /*
   * Y si el punto siguiente está tan cerca que no da para torcer hacia él (H150): medio metro como aparca, y de ahí a él.
   * La vuelta de salida del AG3 sale de debajo del morro al 252, a cuatro metros, y el bimotor aparca al 224: sin esto,
   * esperaba mirando al 252.
   */
  if (Math.hypot(siguiente[0] - x, siguiente[1] - y) <= 3 * PASO_AL_ARRANCAR) {
    const va = Math.atan2(siguiente[0] - x, siguiente[1] - y);
    if (Math.abs(Math.atan2(Math.sin(va - rumbo), Math.cos(va - rumbo))) <= GIRO_AL_ARRANCAR / 4) return [...puntos];
    return [puntos[0]!, [x + Math.sin(rumbo) * COMO_APARCA, y + Math.cos(rumbo) * COMO_APARCA], ...puntos.slice(1)];
  }
  let h = rumbo;
  for (let k = 0; k < 15 && Math.hypot(siguiente[0] - x, siguiente[1] - y) > 3 * PASO_AL_ARRANCAR; k++) {
    x += Math.sin(h) * PASO_AL_ARRANCAR;
    y += Math.cos(h) * PASO_AL_ARRANCAR;
    salida.push([x, y]);
    const hacia = Math.atan2(siguiente[0] - x, siguiente[1] - y);
    const falta = Math.atan2(Math.sin(hacia - h), Math.cos(hacia - h));
    if (Math.abs(falta) <= GIRO_AL_ARRANCAR) break;
    h += Math.sign(falta) * GIRO_AL_ARRANCAR;
  }
  return [...salida, ...puntos.slice(1)];
}

/** Si una calle sale de ese nudo hacia donde va la carrera, o casi. */
function saleHacia(tramo: Tramo, nudo: Punto, rumbo: number): boolean {
  const pts = tramo.puntos;
  if (pts.length < 2) return false;
  const desdeElPrincipio =
    Math.hypot(pts[0]![0] - nudo[0], pts[0]![1] - nudo[1]) <
    Math.hypot(
      pts[pts.length - 1]![0] - nudo[0],
      pts[pts.length - 1]![1] - nudo[1],
    );
  const orden = desdeElPrincipio ? pts : [...pts].reverse();
  let lejos = orden[orden.length - 1]!;
  for (const q of orden) {
    if (Math.hypot(q[0] - nudo[0], q[1] - nudo[1]) >= PRIMER_TRAMO) {
      lejos = q;
      break;
    }
  }
  const dx = lejos[0] - nudo[0];
  const dy = lejos[1] - nudo[1];
  const l = Math.hypot(dx, dy);
  if (l < 1) return false;
  const h = (rumbo * Math.PI) / 180;
  // Hacia delante en el fichero es (sen h, cos h): la y apunta al norte.
  const coseno = (dx * Math.sin(h) + dy * Math.cos(h)) / l;
  return coseno >= Math.cos((GIRO_DE_SALIDA * Math.PI) / 180);
}

/** Si entre esos metros del camino algún punto cae sobre la pista. */
function pisaLaPista(
  camino: readonly EnElPlano[],
  desde: number,
  hasta: number,
  ejes: (p: EnElPlano) => { along: number; across: number },
  ancho: number,
  mitad: number,
): boolean {
  let recorrido = 0;
  for (let i = 1; i < camino.length; i++) {
    const a = camino[i - 1]!;
    const b = camino[i]!;
    const d = dist(a, b);
    for (let s = 0; s <= d; s += MUESTRA) {
      const m = recorrido + s;
      if (m < desde || m > hasta) continue;
      const t = d > 0 ? s / d : 0;
      const e = ejes({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
      if (Math.abs(e.across) < ancho / 2 && Math.abs(e.along) < mitad) return true;
    }
    recorrido += d;
  }
  return false;
}

/** Metros de camino hasta el primer punto que queda fuera de la pista. */
function hastaSalir(
  camino: readonly EnElPlano[],
  ejes: (p: EnElPlano) => { along: number; across: number },
  ancho: number,
  /** Cuánto más allá del borde, m: fuera del asfalto, o pasada la doble raya. */
  pasado = FUERA_DEL_EJE,
): number {
  let recorrido = 0;
  for (let i = 1; i < camino.length; i++) {
    const a = camino[i - 1]!;
    const b = camino[i]!;
    const d = dist(a, b);
    const da = Math.abs(ejes(a).across);
    const db = Math.abs(ejes(b).across);
    const limite = ancho / 2 + pasado;
    if (db >= limite) {
      const t = db > da ? Math.max(0, Math.min(1, (limite - da) / (db - da))) : 1;
      return recorrido + d * t;
    }
    recorrido += d;
  }
  return recorrido;
}

function dist(a: EnElPlano, b: EnElPlano): number {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

function largo(camino: readonly EnElPlano[]): number {
  let total = 0;
  for (let i = 1; i < camino.length; i++)
    total += dist(camino[i - 1]!, camino[i]!);
  return total;
}

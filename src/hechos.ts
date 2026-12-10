/**
 * Los hechos del vuelo, y quién se entera de cada uno.
 *
 * ## Por qué existe
 *
 * En este juego casi nada pasa en un solo sitio. Cuando alguien renuncia a un
 * aterrizaje y se va al aire pasan **cuatro cosas**: sale su dibujo en la
 * pantalla, suena el sonido de haber ganado algo, se apunta en el cuaderno y
 * el instructor lo dice. Las cuatro estaban escritas seguidas, a mano, dentro
 * del método que decide que ha habido frustrada — así que ese método tiene que
 * saber de pantalla, de sonido, de cuaderno y de voz para hacer una sola cosa:
 * darse cuenta.
 *
 * Con dos o tres hechos eso se lleva. Con misiones que miran las tomas, con
 * logros que miran todo y con celebraciones, cada hecho nuevo obliga a tocar
 * el bucle y `Game` deja de ser un ensamblador para ser un dios. Es lo que
 * avisa #30, y lo que efectivamente pasó: de 318 líneas a casi seis mil.
 *
 * Aquí quien decide **cuenta lo que ha pasado** y se acabó su trabajo. Quien
 * tenga algo que hacer con eso se apunta por su cuenta.
 *
 * ## La regla dura
 *
 * **Un hecho es algo que ya ha pasado, nunca una orden.** «Se frustró el
 * aterrizaje» es un hecho; «celebra la frustrada» es una orden disfrazada, y
 * eso es exactamente lo que convierte un bus en un enredo: en cuanto un hecho
 * manda, el orden en que se apuntaron los oyentes empieza a importar, y
 * entonces hay que leerlos todos para entender uno.
 *
 * Por eso los nombres van en pasado y sin verbo de mando, y por eso el bucle
 * del juego **sigue siendo llamadas directas**: esto es para lo transversal,
 * no para lo que tiene que ocurrir en un orden.
 *
 * ## Lo que no es
 *
 * No hay prioridades, ni cancelación, ni hechos que devuelvan nada, ni cola
 * diferida: un `emit` llama a los suyos y vuelve. Todo eso hace falta el día
 * que haga falta, y hoy no: hay un avión y un terreno quieto.
 */

/**
 * Lo que puede pasar, y lo que se cuenta de cada cosa.
 *
 * Se añaden de uno en uno y con lo justo: un hecho con datos que nadie mira
 * es una promesa de mantenerlos al día para nada.
 */
import type { MotivoDeLaPuerta } from "./flight/minimos";

export interface Hechos {
  /**
   * Se ha renunciado a un aterrizaje y el avión se ha ido al aire.
   *
   * `mandada` dice si lo pidió la torre o fue decisión de quien vuela. Las dos
   * se celebran igual —renunciar es ganar— pero el cuaderno y las misiones
   * pueden querer distinguirlas, y el dato ya está ahí cuando ocurre.
   */
  frustrada: { readonly mandada: boolean };
  /**
   * Te has pasado del puesto de estacionamiento.
   *
   * No se castiga —aquí no se castiga nada— pero suena, sale con prioridad de
   * urgencia y lo dice la voz. Una sola vez por pasada: se rearma al volver a
   * acercarse.
   */
  teLoPasaste: Record<string, never>;
  /**
   * El señalero ha cambiado de gesto: `gesto` es el que hace ahora.
   *
   * Al señalero de verdad no se le ve bien desde la cabina, así que su gesto
   * se repite en la tarjeta. Y cuando lo que pide es parar —«alto» o
   * «despacio»— la tarjeta lleva además **la tecla del freno**, porque el
   * señalero dice qué hay que hacer y no cómo.
   */
  gestoDelSenalero: { readonly gesto: string };
  /**
   * Se ha cruzado la altura de decisión con la pista a la vista.
   *
   * Doscientos pies. Es el momento en el que se decide, y pasado ese momento
   * ya no se decide: por eso se cuenta, aunque no haya nada que corregir.
   */
  minimos: Record<string, never>;
  /**
   * Se ha entrado en un tramo nuevo del circuito de tráfico.
   *
   * Subida, cruzado, en cola o base. Es una indicación y no una alarma, y eso
   * importa: el aviso de terreno manda sobre ella mientras dura.
   */
  tramoDeCircuito: { readonly tramo: string };
  /**
   * Te habían dicho que ibas alto o bajo, y lo has arreglado.
   *
   * **Solo después de un aviso.** Ésa es toda la regla que impide que se
   * vuelva un premio de máquina: no se felicita por cruzar un aro, se felicita
   * por **haber corregido** — te lo dijeron, lo hiciste, y alguien lo nota. Si
   * venías bien desde el principio, esto no salta y no tiene por qué.
   */
  loCorregiste: Record<string, never>;
  /**
   * Te acabas de ganar las gafas de sol.
   *
   * Una vez en la vida del perfil, con el primer aterrizaje que cuenta. Es el
   * único hecho de esta lista que no informa de nada del vuelo: informa de que
   * a quien vuela le acaba de pasar algo. Ver `flight/gafas.ts` y #2.
   */
  ganasteLasGafas: Record<string, never>;
  /**
   * Se ha llegado al punto de descenso del plan de vuelo: a partir de aquí
   * toca bajar. Ver `flight/ruta.ts`.
   *
   * Una vez por plan, y solo si de verdad había que bajar: quien ya empezó
   * por su cuenta no pasa por aquí. Lo escuchan el aviso de cabina, la
   * instructora y el piloto automático, y quien quiera anunciarlo por la
   * megafonía; ver `Game.alEmpezarElDescenso`.
   */
  puntoDeDescenso: {
    /** El campo al que se va, por su identificador. */
    readonly destino: string;
    readonly oaci: string | null;
    /** Lo que faltaba por la ruta al llegar al punto, m. */
    readonly restante: number;
    /** La altitud de la que se empieza a bajar, m. */
    readonly desde: number;
  };
  /**
   * El PAPI ha cambiado de lectura: `blancas` luces de `unidades`, cuatro en
   * un PAPI y dos en un APAPI.
   *
   * Más de la mitad es venir alto, menos es venir bajo, la mitad es la senda:
   * dos de cuatro, una de dos. Sin `unidades`, cuatro.
   */
  papi: { readonly blancas: number; readonly unidades?: 2 | 4 };
  /**
   * Te han mandado irte al aire, y por qué. Solo lo manda quien puede
   * mandarlo, y por lo que es suyo:
   *
   * - `pistaOcupada`: la torre. Hay algo abajo, y en un campo sin torre ese
   *   algo es una vaca en la zona de toma.
   * - `otraCabecera`: se viene por la punta que no está en uso. `motivo` dice
   *   si además el viento de cola pasa del límite. Ver
   *   `flight/la-otra-cabecera.ts`.
   * - `salidaTapada`: la torre. Uno que va a salir espera en tu salida de la
   *   pista y no se iría a tiempo. Ver `flight/salida-tapada.ts`.
   *
   * Ir alto, bajo o rápido no es orden de nadie: lo propone la instructora.
   * Ver `proponenIrseAlAire` y `PorQueMandaron` en `flight/minimos.ts`.
   */
  mandaronIrseAlAire: {
    readonly porque: "pistaOcupada" | "otraCabecera" | "salidaTapada";
    readonly motivo?: string;
  };
  /**
   * **La instructora propone irse al aire**, con calma: a los quinientos
   * pies la aproximación no está estabilizada, o a los mínimos no se ve la
   * pista. No es una orden: quien vuela decide, y si se va, se felicita. Ver
   * `mirarLaPuerta` en `flight/la-aproximacion.ts`.
   */
  proponenIrseAlAire: { readonly motivo: MotivoDeIrse };
  /**
   * La torre ha levantado la orden de irse al aire: la pista vuelve a ser
   * tuya.
   *
   * `porque` es el de la orden que se levanta, que decide qué se dice: la de
   * la pista ocupada se levanta yéndose al aire, y ahí no se autoriza a
   * aterrizar. Ver `alLevantarLaOrden` en `flight/turno-de-pista.ts`.
   */
  pistaLibreOtraVez: {
    readonly porque: "pistaOcupada" | "otraCabecera" | "salidaTapada" | null;
  };
}

/**
 * Por qué propone la instructora irse al aire: lo que falla en la puerta de
 * los quinientos pies, la pista que no se ve a los mínimos, o, donde contesta
 * un AFIS, uno que va a salir esperando en la calle por la que dejaríamos la
 * pista. Ver `flight/salida-tapada.ts`. Y la cortante de viento, que no espera
 * a ninguna altura: el avión la avisa y se sube. Ver `flight/modo-7.ts`.
 */
export type MotivoDeIrse = MotivoDeLaPuerta | "sinPista" | "salidaTapada" | "cortante";

/** Quien escucha un hecho. No devuelve nada: enterarse no contesta. */
type Oyente<T> = (datos: T) => void;

/**
 * El reparto de hechos.
 *
 * Tipado por la tabla de arriba, así que `emit("frustrda", …)` no compila y
 * `on("frustrada", (d) => d.mandada)` sabe que `mandada` es un booleano sin
 * que nadie lo escriba dos veces.
 */
export class Reparto {
  private readonly oyentes = new Map<keyof Hechos, Oyente<never>[]>();

  /** Apuntarse a un hecho. Devuelve cómo darse de baja. */
  on<K extends keyof Hechos>(que: K, oyente: Oyente<Hechos[K]>): () => void {
    const lista = this.oyentes.get(que) ?? [];
    lista.push(oyente as Oyente<never>);
    this.oyentes.set(que, lista);
    return () => {
      const i = lista.indexOf(oyente as Oyente<never>);
      if (i >= 0) lista.splice(i, 1);
    };
  }

  /**
   * Contar que ha pasado algo.
   *
   * Se recorre **una copia** de la lista: un oyente que se da de baja a sí
   * mismo al enterarse —que es lo normal en una celebración que pasa una vez—
   * se saltaría al siguiente si se recorriera la lista viva. Es el mismo
   * cuidado que ya se tomó en `flight/agenda.ts` y por la misma razón.
   */
  emit<K extends keyof Hechos>(que: K, datos: Hechos[K]): void {
    const lista = this.oyentes.get(que);
    if (!lista?.length) return;
    for (const oyente of [...lista]) (oyente as Oyente<Hechos[K]>)(datos);
  }

  /** Cuántos escuchan un hecho. Para poder comprobarlo desde fuera. */
  cuantosEscuchan(que: keyof Hechos): number {
    return this.oyentes.get(que)?.length ?? 0;
  }
}

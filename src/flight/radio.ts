/**
 * La frecuencia: **los otros que están ahí fuera, y la torre contestándoles**.
 *
 * Un aeropuerto donde la radio está muerta es un decorado. Pero una radio con
 * un solo avión que hace siempre lo mismo también acaba siéndolo, y se oyó
 * jugando: «hay unas pocas frases y en cada vuelo dice lo mismo: charlie,
 * papa, zulú… viento de cola». El diagnóstico era exacto. Había **un** avión,
 * con **un** guion de cuatro llamadas, dichas siempre en el mismo orden.
 *
 * Lo que hace que una frecuencia suene a frecuencia son tres cosas, y ninguna
 * es tener más frases sueltas:
 *
 * 1. **Hay más de uno.** Dos aviones con su propia matrícula, cada uno en un
 *    punto distinto de su propio vuelo, turnándose el canal. Oís a uno rodar
 *    mientras el otro va en final, que es lo que pasa de verdad.
 * 2. **Alguien contesta.** Una radio en la que todos anuncian y nadie
 *    responde es una megafonía. Cuando la torre dice una matrícula que no es
 *    la tuya y otro le contesta, el mundo tiene gente dentro — y cuando dice
 *    la tuya, **te está hablando a vos**, que es lo que hace que valga la pena
 *    escuchar.
 * 3. **No todos hacen lo mismo.** Uno sale, otro llega, a otro lo paran en el
 *    punto de espera, y a otro lo mandan al aire porque la pista está ocupada.
 *
 * ## Y sale a coste cero de grabación
 *
 * Esa es la parte bonita del asunto. Las frases de la torre **ya estaban
 * grabadas con un hueco para el indicativo** —se hicieron así para poder
 * llamar al jugador por su matrícula—, y un hueco no sabe de quién es: la
 * misma grabación que dice «Zulu Papa Yankee Victor Alfa, runway zero three,
 * cleared for take-off» dice cualquier otra matrícula sin tocar nada. O sea
 * que la torre podía llevar todo este tiempo hablando con los demás y lo único
 * que faltaba era pedírselo. Ver `audio/torre.ts` y `flight/matricula.ts`.
 *
 * ## Y se calla cuando hay que callarse
 *
 * Tres reglas, y las tres por el mismo motivo: **la radio es ambiente y el
 * instructor es la lección**. Si hablan a la vez, la que se pierde es la que
 * hacía falta.
 *
 * - Nunca en final ni en la toma. Ahí quien habla es el instructor y quien
 *   escucha tiene las manos ocupadas.
 * - Nunca encima del instructor.
 * - Nunca dos a la vez, y con un silencio decente entre transmisiones. Una
 *   frecuencia en la que se pisan no es realismo, es ruido.
 *
 * Y «buenos días» solo de día, que decirlo a las ocho de la tarde es de las
 * cosas que un chico nota antes que nadie.
 */

import { sortearIndicativo, type Indicativo } from "./matricula";

/** Quién habla: otro avión de la frecuencia, o la torre. */
export type Voz = "otro" | "torre";

/** Un paso del guion: quién dice qué, y si viene pegado a lo anterior. */
export interface Paso {
  readonly voz: Voz;
  readonly clave: string;
  /**
   * Si es una **respuesta** y por tanto llega en segundos, no en minutos.
   *
   * Es el detalle que separa una conversación de dos monólogos. Una torre que
   * contesta cuarenta segundos después no está contestando: está diciendo otra
   * cosa por su cuenta, y se nota aunque nadie sepa decir por qué.
   */
  readonly seguido?: boolean;
}

/**
 * Lo que hace cada uno de los que están en la frecuencia.
 *
 * Son vuelos enteros contados por radio, no frases sueltas barajadas: sueltas
 * serían ruido; en orden son un avión. Y usan **solo lo que ya está grabado**,
 * que es lo que permitió hacer esto sin pisar el estudio.
 */
export const GUIONES = {
  /** Uno que sale sin esperar a nadie: rueda, le paran, le autorizan. */
  sale: [
    { voz: "otro", clave: "otro.rodando" },
    { voz: "torre", clave: "torre.holdShort", seguido: true },
    { voz: "torre", clave: "torre.clearedTakeoff" },
  ],
  /**
   * Y uno al que **le toca esperar**, que es la lección entera de la radio:
   * la pista es de todos y hay turnos. Entra en el eje, se queda ahí, y hasta
   * que no despega el de delante no le autorizan.
   */
  espera: [
    { voz: "otro", clave: "otro.rodando" },
    { voz: "torre", clave: "torre.holdShort", seguido: true },
    { voz: "torre", clave: "torre.lineUpWait" },
    { voz: "torre", clave: "torre.clearedTakeoff" },
  ],
  /**
   * Uno que llega: viento en cola, final, autorizado, y deja la pista.
   *
   * **El permiso llega en final, no en el viento en cola.** Estaba al revés
   * —«cleared to land» nada más cantar el viento en cola— y eso ataba la pista
   * desde tres o cuatro kilómetros antes de la base: quien esperaba en la roja
   * se comía el viento en cola entero, la base, la final, la carrera y la
   * salida del otro, hasta tres minutos y medio medidos con cuatrocientas
   * frecuencias sorteadas, y en seis de cada diez llegadas al punto de espera.
   * «Me tiene esperando por ese avión un buen rato. ¿Me dejará salir?»
   *
   * Una torre de verdad autoriza a aterrizar en final —en la base como muy
   * pronto— y con alguien en el viento en cola te deja salir antes. Así la
   * roja dura lo que tarda en bajar el que ya está en final y en dejar la
   * pista, que es lo que se ve desde el punto de espera.
   */
  llega: [
    { voz: "otro", clave: "otro.enCola" },
    { voz: "otro", clave: "otro.final" },
    { voz: "torre", clave: "torre.clearedLand", seguido: true },
    { voz: "otro", clave: "otro.pistaLibre" },
  ],
  /**
   * Y uno al que mandan al aire con la pista ocupada.
   *
   * Está aquí porque es **lo mismo que el juego te hace a vos** cuando te
   * manda una frustrada, y oírselo hacer a otro antes de que te pase a vos
   * vale más que cualquier explicación: no es un castigo, es lo normal.
   */
  frustrada: [
    { voz: "otro", clave: "otro.enCola" },
    { voz: "otro", clave: "otro.final" },
    { voz: "torre", clave: "torre.goAround", seguido: true },
    { voz: "otro", clave: "otro.enCola" },
    // Y la segunda vez, igual que la primera: el permiso, en final.
    { voz: "otro", clave: "otro.final" },
    { voz: "torre", clave: "torre.clearedLand", seguido: true },
    { voz: "otro", clave: "otro.pistaLibre" },
  ],
} satisfies Record<string, readonly Paso[]>;

export type Guion = keyof typeof GUIONES;

/** Los guiones, en el orden en que se sortean. */
export const CUALES = Object.keys(GUIONES) as Guion[];

/**
 * Y **el saludo no es una llamada: es cómo se dice la primera.**
 *
 * Estaba en la lista como una más, así que de noche —que no se saluda— se
 * saltaba **la llamada entera** y el otro avión no anunciaba que salía. Ahora
 * la primera llamada de quien sale es siempre «rodando a la cabecera», y de
 * día se dice con los buenos días delante: es la misma frase con una pieza
 * más. Ver la receta en `crudo/otro/recetas.json`.
 */
export const CON_SALUDO = "otro.buenosDias";
const SE_SALUDA_EN = "otro.rodando";

/**
 * **La llamada con la que uno sale de su puesto a rodar.** Con la calle
 * ocupada no se dice —ver `Momento.calleOcupada`—: quien iba a decirla espera
 * en su puesto sin perder el turno, igual que quien espera la pista.
 */
export const EMPIEZA_A_RODAR = SE_SALUDA_EN;

/**
 * **Y la del que sale en power-back**, en su lugar (H166): «{indicativo}, solicito power-back», con los buenos días
 * delante de día. La dice el turbohélice que sale marcha atrás de un «R» de Los Rodeos, y la torre le contesta
 * «power-back approved». Ver `pedirElPowerBack` en `flight/turno-de-pista.ts`.
 */
export const PIDE_EL_POWER_BACK = "otro.powerBack";
export const PIDE_EL_POWER_BACK_CON_SALUDO = "otro.buenosDiasPowerBack";

/**
 * **Lo que se le dice al que la torre no deja salir de su puesto**: «hold
 * position», y el porqué detrás, que siempre es uno que aterriza. Ver
 * `Momento.retenidos`.
 *
 * El retenido no llamaba: esperaba callado en su puesto, y la frecuencia
 * enmudecía justo cuando la torre estaba haciendo algo. Ahora llama como
 * siempre —su «rodando»— y se le contesta que espere, una vez por retención,
 * sin pasar de paso en su guion: suelto, vuelve a llamar y sigue. Se dice
 * como orden de torre y se traduce al decirlo: un AFIS no retiene a nadie, le
 * da la pista en uso y el tráfico que aterriza, y quien vuela espera. Ver
 * `EN_UN_AFIS` en `audio/torre.ts`.
 *
 * **Solo con su voz**: sin nada grabado que sea verdad, ni llama ni se le
 * contesta, como antes. Ver `sabeRetener`.
 */
export const RETENIDO = "torre.holdPosition";

/**
 * Si un avión **está en la calle**: salió de su puesto a rodar —su «rodando»
 * ya se dijo— y todavía no ha entrado en la pista. Es el que espera en la
 * doble raya, o va hacia ella.
 */
export function enLaCalle(guion: Guion, paso: number): boolean {
  const pasos = GUIONES[guion];
  for (let i = Math.min(paso, pasos.length) - 1; i >= 0; i--) {
    const clave = pasos[i]!.clave;
    if (clave === "torre.lineUpWait" || clave === "torre.clearedTakeoff")
      return false;
    if (clave === EMPIEZA_A_RODAR) return true;
  }
  return false;
}

/** Lo que la frecuencia mira del vuelo para saber si puede hablar. */
export interface Momento {
  /** La fase del juego. En final y en la toma, la radio calla. */
  readonly fase: string;
  /** Si hay luz. «Buenos días» de noche no. */
  readonly deDia: boolean;
  /** Si el instructor está diciendo algo ahora mismo. */
  readonly instructorHablando: boolean;
  /**
   * **Si alguien tiene el canal**: hablando, o esperando turno para hablar.
   *
   * Una radio es de uno en uno, y quien quiere transmitir espera a que el
   * otro suelte el pulsador. La frecuencia pedía su frase aunque la boca
   * estuviera llena, la frase se ponía a la cola detrás de la torre, caducaba
   * sin sonar —en Los Rodeos, un «cleared to land» a otro— y la frecuencia la
   * daba por dicha: lo que se oía y lo que pasaba dejaban de ser lo mismo.
   * Ahora se espera, sin perder el turno, a que el canal esté libre. Ver
   * `libre` en `audio/boca.ts`.
   */
  readonly canalOcupado?: boolean;
  /**
   * Si estás **esperando a que te den la pista**: parado en el punto de espera
   * con la lámpara roja, o en final detrás de uno que aterriza antes que vos.
   *
   * Entonces hablan los que la ocupan, aunque la fase sea de las que callan.
   * Lo que se espera es justo lo que ellos van a decir —«pista libre», «go
   * around»—, y con la frecuencia callada no lo decía nadie: el que tenía la
   * pista no la soltaba nunca mientras esperabas, y la torre acababa
   * mandándolo al aire para dártela a vos. Ver `ocupanLaPista`.
   */
  readonly esperandoLaPista?: boolean;
  /**
   * Si **la única calle del campo es tuya ahora**, y en qué sentido: saliendo
   * —rodás por ella hacia la pista o esperás en su doble raya— o volviendo
   * —llegás a la pista por la que la vas a dejar, o ya la estás dejando—.
   *
   * En un campo de una sola calle —Encarnación, La Gomera, Pedro Juan
   * Caballero— la raya verde no puede rodear a nadie: todo lo que va de la
   * plataforma a la pista pasa por el mismo sitio. Lo que hace una torre ahí
   * es no mover dos aviones a la vez por la calle: el que va a salir espera en
   * su puesto hasta que la dejes, y saliendo vos, el que llega no se mete en
   * final —detrás vendría rodando de frente por la misma calle—. Ver
   * `EMPIEZA_A_RODAR`, `enLaCalle` y `USAN_LA_CALLE` en
   * `flight/turno-de-pista.ts`.
   */
  readonly calleOcupada?: "saliendo" | "volviendo" | null;
  /**
   * **Los que salen antes que vos**, en orden, mientras esperás en la doble
   * raya: los que ya esperaban listos en la suya cuando llegaste. Lo sabe el
   * dibujo; ver `delanteEnLaSalida` en `world/trafico.ts`.
   *
   * La torre te daba la salida a vos por delante de ellos, siempre: con la
   * fase de esperar callada, al que esperaba su «cleared for take-off» no se
   * le podía decir, y la pista libre era tuya. En Tenerife Sur, con el JAZ 60
   * en el punto de espera B y dos aviones por salir: «nada, me dejaron salir
   * a mí antes». Las salidas se autorizan en el orden en que están listas
   * (Doc 4444, 7.9), así que al primero de la fila se le da la suya en cuanto
   * se puede, sin la espera de una llamada cualquiera, y habla aunque la fase
   * calle, como el de la única calle. Ver `update`.
   */
  readonly delanteEnLaFila?: readonly string[];
  /**
   * **Los que la torre no deja moverse todavía**: el que va a salir y no
   * rueda porque su doble raya está en la calle por la que deja la pista uno
   * que aterriza, y el que va a llegar y no entra en el circuito porque esa
   * calle la tiene uno que sale. Esperan sin perder el turno, como quien
   * espera la pista, y lo que no sea eso lo dicen los demás. Lo decide
   * `retenidos` en `flight/turno-de-pista.ts`, con su red.
   */
  readonly retenidos?: ReadonlySet<string>;
}

/** Lo que se oye: quién, qué, y de quién es la matrícula que se nombra. */
export interface Transmision {
  readonly voz: Voz;
  readonly clave: string;
  /** A quién nombra la frase. En una respuesta es el avión, no la torre. */
  readonly de: Indicativo;
  /**
   * Si esto **contesta** a lo anterior o abre un asunto nuevo.
   *
   * Lo dice el guion y sale hacia fuera porque es lo que hay que poder
   * comprobar: una respuesta llega en segundos y una llamada nueva en
   * decenas, y esa diferencia es toda la diferencia entre una conversación y
   * dos monólogos que casualmente se turnan.
   */
  readonly respuesta: boolean;
  /**
   * Si esta orden **le quita a alguien una pista que se le dio de viva voz**:
   * al alineado, la salida; al autorizado a aterrizar, que se vaya al aire.
   *
   * Es la que no puede faltar cuando la pista pasa a ser tuya. Un «cleared to
   * land» a otro, oído y nunca anulado, seguido del tuyo por la misma pista,
   * es la torre dándosela a dos. Ver `laQueSeDice`.
   */
  readonly quitaPermiso?: boolean;
  /**
   * Si se dice **esperando en su puesto**: la llamada del retenido y lo que
   * le contesta la torre. El dibujo lo pone en su puesto y ahí lo deja, no en
   * la marca de su llamada, que lo sacaría a rodar. Ver `RETENIDO`.
   */
  readonly enSuPuesto?: boolean;
}

/**
 * Las fases en las que no se habla por encima de nadie.
 *
 * Estaban las cuatro de abajo y **faltaban las dos del despegue**, que es donde
 * más se nota: alineado y rodando por la pista es cuando hablan a la vez la
 * instructora —«ya no se puede seguir, volá»—, la comandante, los cantos de
 * cabina y el otro avión deletreando su matrícula. Contado jugando: «todos a
 * la vez, como el camarote de los Hermanos Marx pero en versión aeronave».
 *
 * Y no es solo ruido: es que **ahí no se atiende una radio**. Entre alinearse
 * y tener las ruedas en el aire, un piloto no contesta ni escucha charla; la
 * frecuencia existe, pero lo que se hace es volar el avión. Callarla en esos
 * dos momentos no le quita nada al juego y le devuelve el momento entero a
 * quien está despegando.
 *
 * `comprometido` ya estaba —pasada la V1— y `despegando` es lo de antes: la
 * carrera. Que una estuviera y la otra no era lo que dejaba entrar la charla
 * justo en la mitad ruidosa.
 */
export const CALLADAS: ReadonlySet<string> = new Set([
  /*
   * **Y en el punto de espera, que es cuando la torre habla contigo.** Ahí
   * se dicen cuatro cosas en diez segundos —la lámpara roja y su «hold
   * short», la verde y su autorización—, y si el otro avión llamaba en ese
   * momento la cola se llenaba y lo que se caía era **tu autorización de
   * despegue**: medido en La Palma jugando a velocidad normal, «cleared for
   * take-off» caducó esperando detrás de la charla. La frecuencia puede
   * esperar diez segundos; tu permiso no.
   */
  "esperando",
  "autorizado",
  "alineando",
  "despegando",
  "comprometido",
  "final",
  "aterrizado",
  "percance",
]);

/**
 * Las fases en las que la pista es **tuya**: te la han dado o la estás usando.
 *
 * Desde que te autorizan a entrar hasta que despegas, y desde que te
 * autorizan a aterrizar hasta que la dejas libre. Mientras tanto la torre no
 * se la da a nadie más, que es lo único que una torre no hace nunca: en una
 * final corta a Los Rodeos, con tu «cleared to land» ya dicho, autorizaba a
 * otro a despegar; y con tu avión rodando por la pista, a otro a entrar en
 * ella. La radio es ambiente, pero **lo que cuenta tiene que poder pasar**.
 *
 * Y no dársela a nadie es la mitad. La otra es **quitársela antes a quien la
 * tuviera**, que es lo que hace una torre antes de dártela: ver
 * `despejarLaPista`. Seis de estas ocho fases ya callaban la frecuencia
 * entera —ver `CALLADAS`—, así que callar no bastaba: el que estaba alineado
 * seguía en el eje durante toda tu toma, porque la orden que lo sacaba de ahí
 * era justo una de las que no se podían decir.
 */
export const PISTA_TUYA: ReadonlySet<string> = new Set([
  "autorizado",
  "alineando",
  "back-taxi",
  "despegando",
  "comprometido",
  "final",
  "aterrizado",
  "abandonando",
]);

/** Las órdenes de la torre que le dan la pista a alguien. */
export const DAN_LA_PISTA: ReadonlySet<string> = new Set([
  "torre.lineUpWait",
  "torre.clearedTakeoff",
  "torre.clearedLand",
]);

/**
 * Las que además la **sujetan**: dicha una, ese avión tiene la pista hasta
 * que la suelta. El que entra en el eje la tiene hasta que despega; el que
 * está autorizado a aterrizar, hasta que la deja libre.
 *
 * «Cleared for take-off» da la pista y no la sujeta: el que la recibe sale
 * del eje a velocidad de vuelo —ver `caminosDe` en `world/trafico.ts`— y en
 * unos segundos ya no está en ella.
 */
const LA_SUJETAN: ReadonlySet<string> = new Set([
  "torre.lineUpWait",
  "torre.clearedLand",
]);

/** Las llamadas de quien viene a aterrizar antes de su permiso. */
const LLAMADAS_DE_LLEGADA: ReadonlySet<string> = new Set(["otro.enCola", "otro.final"]);

/** Y lo que la suelta: despegar, irse al aire o salir de ella. */
const LA_SUELTAN: ReadonlySet<string> = new Set([
  "torre.clearedTakeoff",
  "torre.goAround",
  "otro.pistaLibre",
]);

/**
 * Con qué orden tiene la pista un avión que va por `paso` de su `guion`, o
 * `null` si no la tiene: la última que la sujetó sin nada detrás que la
 * soltara.
 */
export function laPistaQueTiene(guion: Guion, paso: number): string | null {
  const pasos = GUIONES[guion];
  for (let i = Math.min(paso, pasos.length) - 1; i >= 0; i--) {
    const clave = pasos[i]!.clave;
    if (LA_SUELTAN.has(clave)) return null;
    if (LA_SUJETAN.has(clave)) return clave;
  }
  return null;
}

/**
 * Con qué **ocupa** la pista un avión: la que tiene —ver `laPistaQueTiene`—
 * o, si no tiene permiso, `otro.final` si ha cantado final sin él y viene
 * hacia ella. `null` si ni una cosa ni la otra.
 *
 * «Tener la pista» contaba solo autorizaciones, y el que viene en final sin
 * ninguna también va a usarla: el de la frustrada canta «en final» y espera
 * su «go around». Con la pista pasando a ser tuya justo entonces, la torre no
 * le decía nada —la frecuencia calla en final— y seguía bajando delante de ti
 * hasta once metros sobre tu pista. Medido en Gando con el JAZ 20.
 */
export function laPistaQueOcupa(guion: Guion, paso: number): string | null {
  const tiene = laPistaQueTiene(guion, paso);
  if (tiene) return tiene;
  const pasos = GUIONES[guion];
  for (let i = Math.min(paso, pasos.length) - 1; i >= 0; i--) {
    const clave = pasos[i]!.clave;
    if (LA_SUELTAN.has(clave)) return null;
    if (clave === "otro.final") return clave;
  }
  return null;
}

/**
 * Si un avión **va delante en final con su permiso**: autorizado a aterrizar
 * y con su «en final» ya cantado después.
 *
 * Es al único al que no se le quita la pista para dártela. Llegando detrás
 * de él, una torre de verdad no manda al aire al que ya está a punto de
 * tocar: te deja de número dos, aterriza él, y te autoriza cuando la deja
 * libre. Ver `quitarleLaPistaALosDemas` en `game.ts`.
 */
export function vaDelanteEnFinal(guion: Guion, paso: number): boolean {
  /*
   * Con el permiso dado en final —ver `GUIONES.llega`— tenerlo ya dice que
   * cantó final antes. Se mira igual que se cantó, por si un guion lo diera
   * alguna vez en otro orden.
   */
  if (laPistaQueTiene(guion, paso) !== "torre.clearedLand") return false;
  const pasos = GUIONES[guion];
  let conPermiso = false;
  for (let i = Math.min(paso, pasos.length) - 1; i >= 0; i--) {
    const clave = pasos[i]!.clave;
    if (clave === "torre.clearedLand") conPermiso = true;
    if (clave === "otro.final" && conPermiso) return true;
    if (LA_SUELTAN.has(clave)) return false;
  }
  return false;
}

/**
 * Si un avión **viene a aterrizar**: ha cantado viento en cola o final y
 * todavía no ha soltado la pista —ni se fue al aire ni la dejó libre—, con
 * permiso o sin él. Es el que se ve volando el circuito hacia la pista.
 */
function vieneAAterrizar(guion: Guion, paso: number): boolean {
  const pasos = GUIONES[guion];
  for (let i = Math.min(paso, pasos.length) - 1; i >= 0; i--) {
    const clave = pasos[i]!.clave;
    if (LA_SUELTAN.has(clave)) return false;
    if (clave === "otro.enCola" || clave === "otro.final") return true;
  }
  return false;
}

/**
 * Lo que la torre le dice a quien ocupa la pista para quitársela: al que
 * espera en el eje, que despegue; al que viene a aterrizar, con permiso o
 * cantando final sin él, que se vaya al aire. Son las dos cosas que hace una
 * torre de verdad, y las dos están grabadas.
 */
export const PARA_QUITARSELA: Readonly<Record<string, string>> = {
  "torre.lineUpWait": "torre.clearedTakeoff",
  "torre.clearedLand": "torre.goAround",
  "otro.final": "torre.goAround",
};

/**
 * De lo que se le dice a los que tenían la pista, **cuál se dice en voz alta**.
 *
 * Una, y **la que anula un permiso que se oyó**: si la torre le dijo a otro
 * «cleared to land» o «line up and wait», eso sonó, y tu autorización por la
 * misma pista no puede sonar sin que antes suene lo que lo anula. Con la boca
 * ocupada esto no se decía, y se oía «Echo Charlie Golf Papa Golf, cleared to
 * land» y después el tuyo, sin nada entre medias. Permisos a la vez solo
 * puede haber uno —la frecuencia no le da la pista a nadie mientras la tiene
 * otro—, así que la que anula es como mucho una.
 *
 * Si no la hay, la del que está en el eje, y si no, la primera. Las demás
 * pasan igual —el avión se va al aire y se ve— pero calladas, como pasa todo
 * lo de la frecuencia en final. Con dos dichas delante, tu «cleared to land»
 * esperaba dieciséis segundos y caducaba sin sonar: medido entrando en final
 * en Gando con uno alineado y otro autorizado a la vez.
 */
export function laQueSeDice(dichas: readonly Transmision[]): Transmision | null {
  return (
    dichas.find((d) => d.quitaPermiso) ??
    dichas.find((d) => d.clave === "torre.clearedTakeoff") ??
    dichas[0] ??
    null
  );
}

/** Cuántos comparten la frecuencia. */
export const CUANTOS = 2;

/** Segundos hasta la primera frase, y entre una llamada y la siguiente. */
export const ESPERA_PRIMERA = 12;
export const ESPERA_MINIMA = 35;
export const ESPERA_MAXIMA = 75;
/** Lo que tarda en contestar quien contesta. Segundos, no decenas. */
export const RESPUESTA_MINIMA = 2.5;
export const RESPUESTA_MAXIMA = 5;
/** Y el silencio largo cuando uno termina su vuelo y se va otro en su sitio. */
export const ESPERA_ENTRE_VUELOS = 150;
/**
 * El hueco mínimo entre dos transmisiones **de cualquiera**.
 *
 * Sin esto, dos aviones con los relojes cerca sueltan sus frases en el mismo
 * segundo y lo que se oye no es una frecuencia concurrida: es un atasco. En
 * una radio de verdad se espera a que el otro suelte el pulsador.
 */
export const HUECO_DEL_CANAL = 4;

/** Cuántas veces se vuelve a sortear una matrícula que ya está sonando. */
const INTENTOS = 8;

interface EnLaFrecuencia {
  indicativo: Indicativo;
  guion: Guion;
  paso: number;
  falta: number;
  /** Si todavía no ha dicho nada: es quien puede dar los buenos días. */
  estrena: boolean;
  /**
   * Si la torre le retiene en su puesto: ya llamó y espera que le contesten,
   * o ya oyó que espere. Ver `RETENIDO`.
   */
  retenido?: "llamo" | "oyo";
}

export class Frecuencia {
  private readonly azar: () => number;
  private aviones: EnLaFrecuencia[] = [];
  /** Lo que queda de silencio obligatorio en el canal. */
  private canal = 0;
  /** Lo último que se oyó, para que la pantalla lo pueda enseñar. */
  private dicho: Transmision | null = null;
  private aerodromo: string | null = null;

  constructor(azar: () => number = Math.random, aerodromo?: string | null) {
    this.azar = azar;
    this.reiniciar(aerodromo ?? null);
  }

  /** Lo último que se dijo en la frecuencia, o `null` si todavía nada. */
  get ultima(): Transmision | null {
    return this.dicho;
  }

  /** Quiénes están hoy en la frecuencia. */
  get quienes(): readonly Indicativo[] {
    return this.aviones.map((a) => a.indicativo);
  }

  /** Y sus matrículas escritas, que es lo que mira el banco de pruebas. */
  get matriculas(): readonly string[] {
    return this.aviones.map((a) => a.indicativo.matricula);
  }

  /** Quién tiene la pista ahora mismo, y con qué orden. Ver `laPistaQueTiene`. */
  get conLaPista(): readonly { matricula: string; orden: string }[] {
    return this.aviones.flatMap((a) => {
      const orden = laPistaQueTiene(a.guion, a.paso);
      return orden ? [{ matricula: a.indicativo.matricula, orden }] : [];
    });
  }

  /**
   * Quién **ocupa** la pista: la tiene, o viene en final sin permiso. Ver
   * `laPistaQueOcupa`.
   *
   * Es lo que mira la torre antes de ponerte la lámpara en verde en el punto
   * de espera. La verde no miraba la frecuencia: con otro autorizado a
   * aterrizar —a veces ya en final corta—, la torre lo mandaba al aire para
   * dártela a vos, cuando lo que hace una torre de verdad es dejarte en la
   * roja y que aterrice el que viene. Es la lección del guion de la espera.
   */
  get ocupanLaPista(): readonly { matricula: string; orden: string }[] {
    return this.aviones.flatMap((a) => {
      const orden = laPistaQueOcupa(a.guion, a.paso);
      return orden ? [{ matricula: a.indicativo.matricula, orden }] : [];
    });
  }

  /** Si alguien ocupa la pista, sin hacer la lista. Ver `ocupanLaPista`. */
  get pistaOcupada(): boolean {
    return this.aviones.some((a) => laPistaQueOcupa(a.guion, a.paso) !== null);
  }

  /** Si alguien de la frecuencia está en la calle. Ver `enLaCalle`. */
  get alguienEnLaCalle(): boolean {
    return this.aviones.some((a) => enLaCalle(a.guion, a.paso));
  }

  /**
   * Si alguien de la frecuencia **viene a aterrizar**: cantó viento en cola o
   * final y todavía no soltó la pista. Es el tráfico que un AFIS da a quien
   * espera para salir aunque todavía no ocupe la pista —el del viento en cola
   * también cuenta—, y sin él diría «sin tráfico conocido» con uno en el
   * circuito. Ver `vieneAAterrizar` y `traficoConocido` en
   * `flight/turno-de-pista.ts`.
   */
  get alguienViene(): boolean {
    return this.aviones.some((a) => vieneAAterrizar(a.guion, a.paso));
  }

  /**
   * La matrícula del que **va delante en final con su permiso**, o `null`.
   *
   * El permiso lo sabe la frecuencia, que es quien lo dio; **dónde está lo
   * sabe el dibujo**, y es `delante`: si el avión dibujado de esa matrícula
   * vuela la final por delante de ti. Esto se decidía solo por el guion —con
   * su «en final» cantado—, y la marca de esa frase caía en la base, justo
   * donde gira a final quien vuela el circuito del juego: la torre te dejaba
   * de número dos detrás de un avión que se veía a tu lado o detrás, y te
   * mandaba al aire en la decisión para dejarle aterrizar a él.
   *
   * Sin dibujo que mirar, lo dice el guion: ver `vaDelanteEnFinal`.
   */
  vaDelante(delante?: (matricula: string) => boolean): string | null {
    for (const a of this.aviones) {
      if (laPistaQueTiene(a.guion, a.paso) !== "torre.clearedLand") continue;
      const matricula = a.indicativo.matricula;
      if (delante ? delante(matricula) : vaDelanteEnFinal(a.guion, a.paso))
        return matricula;
    }
    return null;
  }

  /**
   * **Los que van por la mitad de su vuelo**: ya dijeron algo y no lo han
   * terminado. Son los que tienen que estar en el mundo, porque la radio ya
   * los nombró. Ver `retirar`.
   */
  get aMedias(): readonly string[] {
    return this.aviones
      .filter((a) => a.paso > 0)
      .map((a) => a.indicativo.matricula);
  }

  /**
   * **Ese avión ya no está en el mundo: su vuelo se acaba también aquí.**
   *
   * La frecuencia y el dibujo llevaban la cuenta cada uno por su lado, y el
   * dibujo no le decía a la frecuencia cuándo retiraba a alguien —el que se
   * cansa de esperar en la doble raya, el que se queda quieto en la pista—.
   * La frecuencia seguía con él: la torre te dejaba en la roja por un avión
   * «en la pista» que no estaba, y minutos después le daba la salida y
   * aparecía de la nada a mitad de pista, ya corriendo. Y en el Chaco el AFIS
   * daba «tráfico aterrizando» por uno que nadie veía llegar.
   *
   * Ahora quien no está en el mundo no está en la radio: se va, como el que
   * termina su vuelo, y en su sitio llegará otro con otra matrícula. Ver
   * `aMedias` y `oir` en `flight/turno-de-pista.ts`.
   */
  retirar(matricula: string): void {
    const a = this.aviones.find((x) => x.indicativo.matricula === matricula);
    if (!a) return;
    Object.assign(a, this.nuevo(), { falta: ESPERA_ENTRE_VUELOS });
  }

  /**
   * **El que viene a aterrizar, con su matrícula**, si hay alguno: para poder
   * decir por quién se espera y comprobar que está en el mundo. Ver
   * `alguienViene` y `porQueEsperasDe` en `flight/turno-de-pista.ts`.
   */
  quienViene(): string | null {
    return (
      this.aviones.find((a) => vieneAAterrizar(a.guion, a.paso))?.indicativo
        .matricula ?? null
    );
  }

  /**
   * **Si ese avión va a salir**: ya rueda hacia la pista —su «rodando» se
   * dijo— y todavía no le han dado la salida ni la pista. Es el que puede
   * estar delante de vos en la fila. Ver `salenAntes` en
   * `flight/turno-de-pista.ts`.
   */
  vaASalir(matricula: string): boolean {
    const a = this.aviones.find((x) => x.indicativo.matricula === matricula);
    return !!a && enLaCalle(a.guion, a.paso);
  }

  /**
   * **Para el banco** (H152): uno que todavía no ha dicho nada, apartado para que el banco le siente en un puesto;
   * calla hasta que se le saque a rodar o se le traiga con su matrícula. Ver `OGA_TRAFICO_EN_PUESTO` en
   * `scripts/verificar-vuelo-entero.mjs`.
   */
  apartarParaElBanco(): string | null {
    const a = this.callado();
    if (!a) return null;
    a.falta = Infinity;
    return a.indicativo.matricula;
  }

  /** El que no ha dicho nada: el de esa matrícula, o el primero que no se ha apartado para el banco. */
  private callado(matricula?: string): EnLaFrecuencia | undefined {
    return this.aviones.find((x) =>
      x.paso === 0 && (matricula ? x.indicativo.matricula === matricula : x.falta !== Infinity),
    );
  }

  /**
   * **Para el banco: uno que todavía no ha dicho nada sale a rodar ya**, con
   * el guion de quien sale y sin esperar su turno. Devuelve su matrícula, o
   * `null` si todos van por la mitad de su vuelo. Es lo que deja ver la fila
   * de salida en un vuelo entero sin esperar a que el sorteo la dé: ver
   * `OGA_FILA_DE_SALIDA` en `scripts/verificar-vuelo-entero.mjs`.
   */
  sacarARodar(matricula?: string): string | null {
    const a = this.callado(matricula);
    if (!a) return null;
    a.guion = "sale";
    a.falta = 0;
    return a.indicativo.matricula;
  }

  /**
   * **Para el banco: uno que todavía no ha dicho nada viene a aterrizar ya**
   * (H116), con el guion de quien llega y sin esperar su turno: canta su
   * viento en cola en cuanto el canal le deja, y desde ahí es un vuelo como
   * cualquiera. Devuelve su matrícula, o `null` si todos van por la mitad de
   * su vuelo. Es lo que deja ver la condicional detrás del que aterriza en un
   * vuelo entero: ver `OGA_LLEGA_AL_ESPERAR` en
   * `scripts/verificar-vuelo-entero.mjs`.
   *
   * Desde su viento en cola y no desde la final: en la doble raya la
   * frecuencia calla —ver `CALLADAS`— y uno que no hubiera llamado antes no
   * llamaría, y quien aparece en final sin haber llamado no está en el mundo
   * (`retirar`). El banco lo trae a su hora durante el rodaje.
   */
  traerAAterrizar(matricula?: string): string | null {
    const a = this.callado(matricula);
    if (!a) return null;
    a.guion = "llega";
    a.falta = 0;
    return a.indicativo.matricula;
  }

  /**
   * **Lo que va a decir ese avión cuando le toque**, y si es lo primero de su
   * vuelo: antes de eso no está en el mundo. `null` si no está en la
   * frecuencia. Ver `retenidos` en `flight/turno-de-pista.ts`.
   */
  loQueToca(matricula: string): { clave: string; primera: boolean } | null {
    const a = this.aviones.find((x) => x.indicativo.matricula === matricula);
    const paso = a ? GUIONES[a.guion][a.paso] : undefined;
    return a && paso ? { clave: paso.clave, primera: a.paso === 0 } : null;
  }

  /** El indicativo de ese avión, si está en la frecuencia. */
  indicativoDe(matricula: string): Indicativo | null {
    return this.aviones.find((x) => x.indicativo.matricula === matricula)?.indicativo ?? null;
  }

  /** El que está en la calle, si hay alguno. Ver `enLaCalle`. */
  quienEstaEnLaCalle(): string | null {
    return (
      this.aviones.find((a) => enLaCalle(a.guion, a.paso))?.indicativo
        .matricula ?? null
    );
  }

  /** Si ese avión tiene todavía la pista. Ver `laPistaQueTiene`. */
  laTiene(matricula: string): boolean {
    const a = this.aviones.find((x) => x.indicativo.matricula === matricula);
    return !!a && laPistaQueTiene(a.guion, a.paso) !== null;
  }

  /**
   * Si ese avión **está autorizado a aterrizar**. Es lo que decide si el
   * dibujado puede tocar la pista o tiene que irse al aire al llegar a la
   * altura de decisión. Ver `anuncia` en `world/trafico.ts`.
   */
  puedeAterrizar(matricula: string): boolean {
    const a = this.aviones.find((x) => x.indicativo.matricula === matricula);
    return !!a && laPistaQueTiene(a.guion, a.paso) === "torre.clearedLand";
  }

  /**
   * **Si el avión dibujado de esa matrícula todavía no está donde dice esa
   * llamada.** Lo pone el juego, que es quien lo dibuja; sin nadie dibujado,
   * cada uno está donde diga. Ver `todaviaNo` en `world/trafico.ts`.
   *
   * «Pista libre» se decía a su hora de radio, y el avión dibujado la cantaba
   * al tocar tierra y se quedaba minuto y medio rodando por el asfalto que
   * acababa de dejar libre. Con la torre esperando a esa frase para ponerte
   * en verde, entrabas a una pista con otro avión encima. Y «en final» se
   * decía con el avión todavía en la base. Ahora quien las dice espera a
   * estar donde dicen, y no pierde el turno: habla en cuanto llega.
   *
   * Con `retenido`, si la torre no le deja salir todavía: la avioneta de la GA 2 de Los Rodeos se queda entonces en
   * su puesto, sin tractor que la saque (H161). Ver `remolcandoHastaSuCalle` en `world/trafico.ts`.
   */
  todaviaNo: (matricula: string, clave: string, retenido?: boolean) => boolean = () => false;

  /**
   * **Si el avión dibujado de esa matrícula remonta la pista para salir**: no
   * le da su pista ninguna entrada y entra por la más cercana a la cabecera,
   * rueda por ella y da la media vuelta. Lo pone el juego, que es quien lo
   * dibuja; sin nadie dibujado, nadie remonta. Ver `remonta` en
   * `world/trafico.ts`.
   *
   * Lo que cambia es el guion: el que remonta no sale con un «cleared for
   * take-off» en su doble raya, porque desde ahí no se despega. Se le da la
   * pista para remontarla —en la frecuencia es la orden que la sujeta, la del
   * guion de la espera, y se le dice «backtrack runway»— y la salida cuando
   * se ha dado la vuelta. Ver `update`.
   */
  remonta: (matricula: string) => boolean = () => false;

  /**
   * **Si la torre de aquí tiene con qué decirle a uno que espere en su
   * puesto**: con su voz grabada, que sin ella no se dice. Lo pone el juego,
   * que es quien sabe qué hay grabado; sin eso, no. Ver `RETENIDO`.
   */
  sabeRetener: (matricula: string) => boolean = () => false;

  /**
   * **Te van a dar la pista: antes se le quita a quien la tenga.**
   *
   * Lo llama el juego en cuanto la pista pasa a ser tuya, y **antes** de que
   * la torre te la dé a vos, que es el orden en que lo haría una torre de
   * verdad: «Echo Charlie Kilo, cleared for take-off» y después tu «cleared
   * to land». Al revés sería autorizarte a aterrizar con otro plantado en el
   * eje, que es de lo poco que en una torre no se hace nunca.
   *
   * Hacía falta porque `PISTA_TUYA` solo impedía **darla**: el que ya la
   * tenía se quedaba con ella. Con 400 frecuencias sorteadas y un aterrizaje
   * encima, en 132 había un avión alineado en el eje durante toda la toma y
   * en 268 uno autorizado a aterrizar seguía cantando su final; al que venía
   * detrás no lo mandaba al aire nadie.
   *
   * Devuelve lo que la torre les dice, en orden; quien pregunta lo dibuja
   * todo y dice como mucho una. Ver `laQueSeDice`.
   *
   * **Y a quien la ocupa, no solo a quien la tiene.** El que canta final sin
   * permiso también va a tu pista, y se le dice lo que su guion ya esperaba:
   * que se vaya al aire. Ver `laPistaQueOcupa`.
   *
   * `respetar` es la matrícula del que va delante en final con su permiso,
   * si lo hay: a ése no se le quita, aterriza él primero. Ver `vaDelante`.
   */
  despejarLaPista(
    respetar: string | null = null,
    /**
     * **Y la calle, si es la única.** El que espera en su doble raya está en
     * el sitio por el que vas a dejar la pista, y en un campo de una sola
     * calle no hay por dónde rodearle. La torre hace lo que se hace con una
     * salida y una llegada: despega él antes de que llegues. Ver
     * `Momento.calleOcupada`.
     *
     * **O los de esa lista**: los que esperan en una doble raya que está en
     * tu salida de la pista, en un campo con más calles. Ver `enTuSalida` en
     * `world/trafico.ts`.
     */
    laCalle: boolean | readonly string[] = false,
  ): Transmision[] {
    const dichas: Transmision[] = [];
    for (const a of this.aviones) {
      if (a.indicativo.matricula === respetar) continue;
      const ocupa = laPistaQueOcupa(a.guion, a.paso);
      const deLaCalle =
        laCalle === true ||
        (Array.isArray(laCalle) && laCalle.includes(a.indicativo.matricula));
      const enCalle = !ocupa && deLaCalle && enLaCalle(a.guion, a.paso);
      const clave = ocupa
        ? PARA_QUITARSELA[ocupa]
        : enCalle
          ? "torre.clearedTakeoff"
          : undefined;
      if (!clave) continue;
      dichas.push({
        voz: "torre",
        clave,
        de: a.indicativo,
        respuesta: false,
        // Al de la calle no se le anula nada: se le da la salida.
        quitaPermiso: !!ocupa && ocupa !== "otro.final",
      });
      a.estrena = false;
      if (clave === "torre.clearedTakeoff") {
        /*
         * Lo que le tocaba después del eje era justo esto, así que se da por
         * dicho y sigue su guion: despega, y en su sitio llega otro.
         */
        const i = GUIONES[a.guion].findIndex(
          (p, j) => j >= a.paso && p.clave === clave,
        );
        if (i >= 0) a.paso = i;
      } else {
        /*
         * Y al que se va al aire le queda lo mismo que al del guion de la
         * frustrada a partir de ahí: vuelve al viento en cola, pide otra vez,
         * y aterriza cuando la pista ya no es tuya.
         */
        a.guion = "frustrada";
        a.paso = GUIONES.frustrada.findIndex((p) => p.clave === clave);
      }
      this.avanzar(a);
    }
    const ultima = dichas[dichas.length - 1];
    if (ultima) {
      this.canal = HUECO_DEL_CANAL;
      this.dicho = ultima;
    }
    return dichas;
  }

  /**
   * **Uno que venía a aterrizar sin permiso llegó a la altura de decisión, y
   * se fue al aire.** Lo dice el juego, que es quien lo ve: ver `paso` en
   * `world/trafico.ts`.
   *
   * Sin permiso no se toca la pista, y eso es lo único que el avión dibujado
   * no sabía: volaba el circuito entero y se posaba, autorizado o no. Con la
   * pista tuya la frecuencia no autoriza a nadie, así que el que había cantado
   * viento en cola se quedaba esperando su «cleared to land» y su avión bajaba
   * igual, delante o detrás de ti, hasta veintitrés metros sobre tu pista.
   *
   * Aquí se apunta lo que ha pasado: desde ahora va por la frustrada, con la
   * vuelta al circuito por delante, y **no** se le dice después un «go
   * around» a destiempo ni un «cleared to land» que ya no vale. Si la
   * frecuencia puede hablar ahora mismo, la torre se lo dice —es lo que haría
   * con la pista ocupada, y está grabado—; si no, pasa callado, como todo lo
   * de la frecuencia en final, y se ve.
   */
  seFueAlAire(matricula: string, m: Momento): Transmision | null {
    const a = this.aviones.find((x) => x.indicativo.matricula === matricula);
    if (!a || !vieneAAterrizar(a.guion, a.paso)) return null;
    const tenia = laPistaQueTiene(a.guion, a.paso);
    /*
     * **Y el que la tenía, también**: autorizado a aterrizar, y con la pista
     * ocupada al llegar a la decisión —uno que todavía corre su despegue,
     * otro que no la ha dejado—. Con permiso o sin él, con la pista ocupada
     * no se toca: la torre lo manda al aire. Ver `pistaOcupadaPorOtro` en
     * `world/trafico.ts`.
     *
     * Y eso se dice **siempre**, también con el canal ocupado o contigo en final:
     * su «cleared to land» se oyó, y lo que lo anula tiene que oírse antes que
     * cualquier permiso a otro por la misma pista. Va con `quitaPermiso`, que
     * es lo que hace que se diga en `mando`. Ver `laQueSeDice`.
     */
    if (tenia && tenia !== "torre.clearedLand") return null;
    a.guion = "frustrada";
    a.paso = GUIONES.frustrada.findIndex((p) => p.clave === "torre.goAround");
    a.estrena = false;
    this.avanzar(a);
    if (
      !tenia &&
      (this.canal > 0 ||
        m.instructorHablando ||
        m.canalOcupado ||
        CALLADAS.has(m.fase))
    )
      return null;
    const dice: Transmision = {
      voz: "torre",
      clave: "torre.goAround",
      de: a.indicativo,
      respuesta: false,
      ...(tenia ? { quitaPermiso: true } : {}),
    };
    this.canal = HUECO_DEL_CANAL;
    this.dicho = dice;
    return dice;
  }

  /**
   * **Uno que viene a aterrizar llegó a la altura de decisión sin haber oído
   * su permiso, con la pista libre en el dibujo: ¿se le da ahora?**
   *
   * Lo que pasaba antes era irse al aire siempre, y casi siempre sin razón:
   * su «cleared to land» espera hueco en la frecuencia, y entre la final y la
   * decisión hay de quince a cuarenta segundos; con quien juega hablando con
   * la torre en el punto de espera, o la instructora contando algo, no lo
   * encontraba. Y la frustrada del guion, después, dejaba su segunda vuelta
   * sin poder cantar viento en cola en la roja, así que volvía a bajar sin
   * permiso y se iba otra vez: una pasada tras otra sobre la pista libre.
   * «Va en línea de pista, estabilizado, pero sigue volando.»
   *
   * Una torre de verdad, con la pista libre y nadie con ella, autoriza tarde
   * —«late landing clearance»— y el avión aterriza. Aquí igual: si nadie más
   * tiene la pista, la pista no es tuya y su guion espera un permiso sin una
   * orden de irse por medio, se le da. Se dice si la frecuencia puede hablar
   * ahora, como `seFueAlAire`; si no, se da callado —lo que no se oye es la
   * frase, el permiso sí está, y la lámpara de quien espera sigue en rojo
   * hasta que deje la pista—. `null` es que no: se va al aire.
   *
   * `pistaTuya` es si la pista es de quien juega: ver `laPistaEsTuya` en
   * `flight/turno-de-pista.ts`.
   */
  autorizarAlLlegar(
    matricula: string,
    m: Momento,
    pistaTuya: boolean,
  ): Transmision | "callado" | null {
    if (pistaTuya) return null;
    const a = this.aviones.find((x) => x.indicativo.matricula === matricula);
    if (!a) return null;
    if (this.aviones.some((b) => b !== a && laPistaQueTiene(b.guion, b.paso) !== null))
      return null;
    /*
     * El permiso que le toca, y entre medias solo sus propias llamadas de
     * llegada sin decir: viento en cola o final. Una orden de irse al aire
     * del guion por delante es una frustrada que la torre quiere, y se hace.
     */
    const pasos = GUIONES[a.guion];
    let i = a.paso;
    while (i < pasos.length && LLAMADAS_DE_LLEGADA.has(pasos[i]!.clave)) i++;
    /*
     * Menos si la de irse al aire espera porque quien juega sube por delante: la
     * torre no le sube por encima, y con la pista libre aterriza. Ver `todaviaNo`
     * en `world/trafico.ts`.
     */
    if (pasos[i]?.clave === "torre.goAround" && this.todaviaNo(matricula, "torre.goAround")) {
      a.guion = "llega";
      i = GUIONES.llega.findIndex((p) => p.clave === "torre.clearedLand");
    } else if (pasos[i]?.clave !== "torre.clearedLand") return null;
    a.paso = i;
    a.estrena = false;
    this.avanzar(a);
    if (
      this.canal > 0 ||
      m.instructorHablando ||
      m.canalOcupado ||
      (CALLADAS.has(m.fase) && !m.esperandoLaPista)
    )
      return "callado";
    const dice: Transmision = {
      voz: "torre",
      clave: "torre.clearedLand",
      de: a.indicativo,
      respuesta: false,
    };
    this.canal = HUECO_DEL_CANAL;
    this.dicho = dice;
    return dice;
  }

  /**
   * **Uno que aterrizó y ya dejó la pista, sin haber cantado todavía «pista
   * libre»**: se da por dicho. La torre le ve fuera, y con quien juega por
   * debajo de la decisión no espera a su llamada para darle el permiso. Ver
   * `paso` en `flight/turno-de-pista.ts`.
   */
  dejoLaPista(matricula: string): void {
    const a = this.aviones.find((x) => x.indicativo.matricula === matricula);
    if (a && GUIONES[a.guion][a.paso]?.clave === "otro.pistaLibre") this.avanzar(a);
  }

  /**
   * Vuelve a empezar, con el prefijo de matrícula del aeródromo de hoy.
   *
   * Los indicativos se sortean por vuelo: en Tenerife los otros son EC- y en
   * Asunción ZP-, porque un avión que anda por ahí es de ahí. El tuyo no se
   * sortea nunca — ése lo lleva pintado. Ver `matriculaDe`.
   */
  reiniciar(aerodromo: string | null | undefined = this.aerodromo): void {
    this.aerodromo = aerodromo ?? null;
    this.canal = 0;
    this.dicho = null;
    /*
     * Escalonados a propósito: si los dos arrancan con la misma espera, el
     * primer minuto de cada vuelo suena igual que el anterior, que es
     * exactamente la queja de la que sale todo esto.
     */
    this.aviones = [];
    for (let i = 0; i < CUANTOS; i++) {
      this.aviones.push({
        ...this.nuevo(),
        falta: ESPERA_PRIMERA + i * (ESPERA_MINIMA / 2 + this.azar() * 20),
      });
    }
  }

  /**
   * Pasa el tiempo y devuelve qué se oye ahora, o `null`.
   *
   * Cuando toca hablar pero el momento no es bueno **no se pierde el turno**:
   * se espera. Una frase que se salta deja el relato cojo, y el relato es lo
   * único que hace que esto suene a otros aviones y no a un altavoz.
   */
  update(dt: number, m: Momento): Transmision | null {
    this.canal -= dt;
    for (const a of this.aviones) {
      a.falta -= dt;
      // Suelto, lo que oyó deja de valer: ver `RETENIDO`.
      if (a.retenido === "oyo" && !m.retenidos?.has(a.indicativo.matricula))
        a.retenido = undefined;
    }
    if (this.canal > 0) return null;
    if (m.instructorHablando || m.canalOcupado) return null;
    /*
     * **Y esperando la pista, hablan los que la ocupan.** Solo ellos: lo que
     * se espera es lo suyo, y el resto de la frecuencia sigue callada, que la
     * fase lo pide igual. Ver `Momento.esperandoLaPista`.
     */
    const soloLosDeLaPista = CALLADAS.has(m.fase);
    if (soloLosDeLaPista && !m.esperandoLaPista) return null;

    /*
     * Habla el que lleva más rato esperando, no el primero de la lista. Con lo
     * segundo, el avión de arriba se come el canal siempre que los dos estén
     * listos y el de abajo no llega a decir nunca la suya.
     */
    /*
     * **Y la pista que es tuya no se le da a nadie.** Quien espera una de esas
     * órdenes sigue esperando —no pierde el turno, igual que arriba— y
     * mientras tanto puede hablar el otro. Ver `PISTA_TUYA`.
     *
     * Esto solo se nota en las dos fases de la pista que no están calladas:
     * el back-taxi y el rato de dejarla libre. En las otras seis ya no habla
     * nadie.
     *
     * **Y la que tiene otro de la frecuencia, tampoco.** Es la misma regla
     * entre ellos: con dos aviones sorteados, en 338 de 400 frecuencias de
     * veinte minutos había un rato con dos a la vez en la pista —los dos
     * alineados en el mismo eje, o uno en el eje y otro autorizado a
     * aterrizar encima—. El que la tiene sigue su guion y la suelta; el otro
     * espera, que es la lección del guion de la espera.
     */
    const pistaTuya = PISTA_TUYA.has(m.fase);
    let quien: EnLaFrecuencia | null = null;
    for (const a of this.aviones) {
      /*
       * **Y el que remonta, por el guion de la espera.** Su «cleared for
       * take-off» le llegaba en la doble raya y soltaba la pista en la
       * frecuencia mientras él la remontaba a paso de calle, uno o dos
       * minutos. Lo de verdad es darle la pista para remontarla —«backtrack
       * runway», que la sujeta como «line up and wait»— y la salida cuando
       * se ha dado la vuelta. Los dos guiones son el mismo hasta ahí, así que
       * se cambia sin mover el paso. Ver `remonta`.
       */
      if (
        a.guion === "sale" &&
        GUIONES.sale[a.paso]?.clave === "torre.clearedTakeoff" &&
        GUIONES.espera[a.paso]?.clave === "torre.lineUpWait" &&
        this.remonta(a.indicativo.matricula)
      )
        a.guion = "espera";
      const toca = GUIONES[a.guion][a.paso]!.clave;
      /*
       * **Y con la única calle, el que está en ella sale sin hacerse
       * esperar.** Saliendo vos por la misma calle, su doble raya es la tuya:
       * la torre le da la pista en cuanto el canal está libre, sin el minuto
       * de espera de cualquier otra llamada, para que cuando llegues ya se
       * haya ido. Sigue sin dársela si la tiene otro. Ver `enLaCalle`.
       */
      const deLaCalle = !!m.calleOcupada && enLaCalle(a.guion, a.paso);
      // El primero de la fila de salida, por delante de vos: ver `delanteEnLaFila`.
      const primeroDeLaFila = m.delanteEnLaFila?.[0] === a.indicativo.matricula;
      /*
       * **Y el que espera alineado, con vos detrás, sale en cuanto puede.**
       * Su «line up and wait» se le dio por algo —uno que aterriza, la estela
       * de otro—, y eso lo mira `todaviaNo`; lo que no tiene sentido es que,
       * resuelto, se quede en el eje lo que tarda una llamada cualquiera,
       * hasta setenta y cinco segundos, con la fila esperando. Medido en
       * Tenerife Sur: de su autorización a irse al aire, hasta cien segundos.
       */
      const alineadoConFila =
        !!m.esperandoLaPista &&
        toca === "torre.clearedTakeoff" &&
        laPistaQueTiene(a.guion, a.paso) === "torre.lineUpWait";
      const apura =
        (deLaCalle && m.calleOcupada === "saliendo" && DAN_LA_PISTA.has(toca)) ||
        (primeroDeLaFila && DAN_LA_PISTA.has(toca)) ||
        alineadoConFila;
      if (a.falta > 0 && !apura) continue;
      /*
       * **Y en el punto de espera, también el que va a cantar final.** Con el
       * permiso dado en final —ver `GUIONES.llega`— la pista la ocupa quien
       * canta final, y si en la roja solo hablaban los que ya la ocupaban,
       * el que venía por la base no la cantaba nunca: seguía sin permiso, se
       * iba al aire en la altura de decisión y quien esperaba no le veía
       * aterrizar. Lo que se espera en la roja es justo eso.
       */
      const cantaFinal =
        m.fase === "esperando" &&
        toca === "otro.final" &&
        vieneAAterrizar(a.guion, a.paso);
      /*
       * **Y saliendo vos por la única calle, habla también el que está en
       * ella**, que es por quien esperás en la doble raya: el que llegó antes
       * a la calle sale antes. Ver `pistaDeOtros` en
       * `flight/turno-de-pista.ts`. Volviendo, en final, se le da la salida al
       * darte la pista: ver `despejarLaPista`.
       */
      if (
        soloLosDeLaPista &&
        !laPistaQueOcupa(a.guion, a.paso) &&
        !cantaFinal &&
        !(deLaCalle && m.calleOcupada === "saliendo") &&
        !primeroDeLaFila
      )
        continue;
      /*
       * **Ni sale nadie a rodar por una calle que usás vos.** Espera en su
       * puesto sin perder el turno, y rueda en cuanto la dejes. Ver
       * `Momento.calleOcupada`.
       */
      if (m.calleOcupada && toca === EMPIEZA_A_RODAR) continue;
      /*
       * **Ni rueda hacia una doble raya que está en la salida de uno que
       * aterriza, ni entra en el circuito uno que saldría por la doble raya
       * de otro que rueda.** Ver `Momento.retenidos`.
       *
       * Y el que iba a salir, si hay con qué decírselo, llama y oye que
       * espere, una vez por retención: ver `RETENIDO`. Lo que oyó deja de
       * valer al soltarle, y entonces llama otra vez, ya para rodar.
       */
      const retenido = !!m.retenidos?.has(a.indicativo.matricula);
      if (
        retenido &&
        a.retenido !== "llamo" &&
        (toca !== EMPIEZA_A_RODAR ||
          a.retenido === "oyo" ||
          !this.sabeRetener(a.indicativo.matricula))
      )
        continue;
      /*
       * **Y saliendo vos, nadie canta final.** El que aterriza deja la pista
       * por la única calle y rueda por ella hasta su puesto, o sea de frente
       * contra vos. Sigue su circuito y, sin permiso, se va al aire en la
       * decisión y da otra vuelta; aterriza cuando hayas entrado en la pista.
       */
      if (m.calleOcupada === "saliendo" && toca === "otro.final") continue;
      // «Pista libre» fuera de la pista, y «en final» en final. Ver `todaviaNo`.
      if (this.todaviaNo(a.indicativo.matricula, toca, retenido)) continue;
      if (
        DAN_LA_PISTA.has(toca) &&
        (pistaTuya ||
          this.aviones.some(
            (b) => b !== a && laPistaQueTiene(b.guion, b.paso) !== null,
          ))
      )
        continue;
      /*
       * **Ni se canta final a una pista que es tuya.** Con el permiso dado
       * en final, cantarla es ya ocuparla —ver `laPistaQueOcupa`—, y eso es lo
       * que la torre no deja mientras la tienes: rodando por ella o dejándola
       * libre. El que viene sigue su circuito, y si llega a la decisión sin
       * permiso se va al aire, que es lo que se hace con la pista ocupada.
       */
      if (toca === "otro.final" && pistaTuya) continue;
      /*
       * **Y con alguien esperando en la roja, uno aterriza y sale él.** Dos
       * que cantan final uno detrás de otro con la pista ocupada dejaban la
       * roja encendida el aterrizaje de los dos: cerca de tres minutos
       * medidos en Tenerife Sur. Una torre con alguien en el punto de espera
       * mete la salida entre las dos llegadas; el segundo sigue su circuito
       * y, si llega a la decisión sin permiso, se va al aire.
       */
      if (
        toca === "otro.final" &&
        m.esperandoLaPista &&
        this.aviones.some(
          (b) => b !== a && laPistaQueOcupa(b.guion, b.paso) !== null,
        )
      )
        continue;
      if (!quien || a.falta < quien.falta) quien = a;
    }
    if (!quien) return null;
    if (quien.retenido === "llamo" || m.retenidos?.has(quien.indicativo.matricula))
      return this.retener(quien, m);

    const paso = GUIONES[quien.guion][quien.paso]!;
    /*
     * Y «buenos días» solo de día, y solo de quien abre la frecuencia. No se
     * salta la llamada —eso dejaba al otro avión sin anunciar que salía
     * durante toda la noche—: se dice la misma frase sin el saludo delante.
     */
    const clave =
      paso.clave === SE_SALUDA_EN && m.deDia && quien.estrena
        ? CON_SALUDO
        : paso.clave;
    const dice: Transmision = {
      voz: paso.voz,
      clave,
      de: quien.indicativo,
      respuesta: paso.seguido === true,
    };
    quien.estrena = false;
    this.avanzar(quien);
    this.canal = HUECO_DEL_CANAL;
    this.dicho = dice;
    return dice;
  }

  /**
   * **El que la torre no deja salir de su puesto: su llamada, y lo que se le
   * contesta.** Sin pasar de paso: su «rodando» sigue siendo lo que le toca,
   * y lo dirá otra vez cuando le suelten. Ver `RETENIDO`.
   */
  private retener(a: EnLaFrecuencia, m: Momento): Transmision {
    let dice: Transmision;
    if (a.retenido === "llamo") {
      dice = { voz: "torre", clave: RETENIDO, de: a.indicativo, respuesta: true, enSuPuesto: true };
      a.retenido = "oyo";
      // Y se le deja estar: lo suyo vuelve cuando le suelten, no antes.
      a.falta = ESPERA_MINIMA + this.azar() * (ESPERA_MAXIMA - ESPERA_MINIMA);
    } else {
      const paso = GUIONES[a.guion][a.paso]!;
      const clave =
        paso.clave === SE_SALUDA_EN && m.deDia && a.estrena ? CON_SALUDO : paso.clave;
      dice = { voz: paso.voz, clave, de: a.indicativo, respuesta: false, enSuPuesto: true };
      a.estrena = false;
      a.retenido = "llamo";
      a.falta = RESPUESTA_MINIMA + this.azar() * (RESPUESTA_MAXIMA - RESPUESTA_MINIMA);
    }
    this.canal = HUECO_DEL_CANAL;
    this.dicho = dice;
    return dice;
  }

  /** Pasa al siguiente paso, o empieza otro vuelo con otra matrícula. */
  private avanzar(a: EnLaFrecuencia): void {
    const guion = GUIONES[a.guion];
    a.paso += 1;
    if (a.paso >= guion.length) {
      /*
       * Se acabó su vuelo: se va y en su sitio aparece otro, con otra
       * matrícula y otro asunto. Reciclar el mismo indicativo es lo que hacía
       * que la frecuencia sonara a un bucle en vez de a un aeropuerto.
       */
      Object.assign(a, this.nuevo(), { falta: ESPERA_ENTRE_VUELOS });
      return;
    }
    const siguiente = guion[a.paso]!;
    a.falta = siguiente.seguido
      ? RESPUESTA_MINIMA + this.azar() * (RESPUESTA_MAXIMA - RESPUESTA_MINIMA)
      : ESPERA_MINIMA + this.azar() * (ESPERA_MAXIMA - ESPERA_MINIMA);
  }

  /**
   * Un recién llegado a la frecuencia: matrícula nueva y asunto nuevo.
   *
   * Y **una matrícula que no esté ya sonando**. Dos aviones con el mismo
   * indicativo en la misma frecuencia no es un detalle estético: es la única
   * cosa que de verdad no puede pasar en una radio, porque una instrucción
   * deja de saberse para quién es. Con tres letras libres el choque es raro,
   * pero raro no es nunca y esto cuesta tres intentos.
   */
  private nuevo(): EnLaFrecuencia {
    const puestas = new Set(this.aviones?.map((a) => a.indicativo.matricula));
    let indicativo = sortearIndicativo(this.aerodromo, this.azar);
    for (let i = 0; i < INTENTOS && puestas.has(indicativo.matricula); i++) {
      indicativo = sortearIndicativo(this.aerodromo, this.azar);
    }
    return {
      indicativo,
      guion: CUALES[Math.floor(this.azar() * CUALES.length)] ?? "sale",
      paso: 0,
      falta: 0,
      estrena: true,
      retenido: undefined,
    };
  }
}

/**
 * La megafonía de cabina: la comandante Jazlyn.
 *
 * Pedido así: «voz del piloto saludando o indicando cosas —"señores pasajeros
 * estamos iniciando la maniobra", "tripulación, armar rampas y crosscheck"—…
 * Si hace falta la voz de alguien que haga de capitán o comandante, será una
 * mujer y, obviamente, se llamará **Jazlyn**».
 *
 * ## Solo donde hay pasaje
 *
 * Del turbohélice para arriba. Una avioneta de escuela no lleva megafonía ni
 * tiene a quién hablarle, y eso es justo lo que enseña la escalera de la flota:
 * **cambiar de avión cambia el oficio**. En el Pykasu se vuela; en el Yvága se
 * lleva gente, y se nota antes de despegar.
 *
 * ## Qué decide que hable
 *
 * La fase del vuelo, y nada más. Cada anuncio tiene su momento, y el momento
 * pasa una vez: quien está rodando oye la bienvenida; quien acaba de recibir la
 * luz verde oye el crosscheck; quien llega arriba oye lo del cinturón. Si el
 * momento se fue —se despegó sin oír la bienvenida porque había otra cosa
 * sonando— **no se dice después**: un anuncio de bienvenida con el avión en el
 * aire no es un anuncio, es un error.
 *
 * ## Y nunca por encima de la instructora
 *
 * Es la regla de la casa y aquí importa más que en ningún sitio: la megafonía
 * es ambiente y la instructora es la lección. Si está hablando, Jazlyn espera
 * su turno, detrás de ella. Lo reparte la boca, que es un solo turno para
 * todos con su orden escrito en `audio/turnos.ts`.
 *
 * ## El guion de cualquier vuelo de línea
 *
 * Pedido porque «forma parte de la vida de volar» y «así también volar se
 * hace más entretenido». Es el mismo en todos los vuelos de pasaje del mundo,
 * y por eso se aprende sin proponérselo:
 *
 * 1. En el puesto, con las puertas cerradas: armar toboganes.
 * 2. Justo detrás, en el puesto o ya rodando: la bienvenida, con el destino,
 *    cuánto dura, a qué altura y qué tiempo hace allá. Nunca la misma dos
 *    vuelos seguidos: ver `audio/bienvenidas.ts`.
 * 3. Autorizados: tripulación, sentados para el despegue.
 * 4. Arriba y asentados: se apaga el cartel del cinturón.
 * 5. Y poco después, **la tripulación anuncia el servicio**. En un crucero
 *    largo, además, la comandante cuenta algo —el punto del vuelo, un saludo
 *    a los chicos, una curiosidad—, poco y a su momento: eso no va aquí sino
 *    en `audio/momentos-de-crucero.ts`, que lo reparte por los huecos.
 * 6. Al empezar a bajar, la comandante: cuánto falta, qué cielo y qué
 *    temperatura hay allí. Y se enciende el cartel.
 * 7. A la vez, la tripulación: cinturones, respaldos y mesitas.
 * 8. Ya en la aproximación: tripulación, prepararse para el aterrizaje. Y sin
 *    tripulación de cabina, la comandante al pasaje: cinturón, respaldo y
 *    mesita, que eso no se queda sin decir. Ver `SIN_LA_TRIPULACION`.
 * 9. Y al llegar, la despedida con el nombre del sitio.
 * 10. Ya fuera de la pista, rodando, **la tripulación**: bienvenidos, sigan
 *     sentados con el cinturón hasta que el avión pare y se apague la señal,
 *     ya pueden usar el teléfono y cuidado al abrir los compartimentos. Ver
 *     `audio/anuncio-tras-la-toma.ts`.
 *
 * ## Y la tripulación de cabina solo donde la hay
 *
 * Con pasaje no basta. Un turbohélice de diecinueve plazas vuela **sin
 * auxiliares**, que es lo que dice la ley en Europa y en América: la
 * tripulación de cabina es obligatoria a partir de veinte plazas. Así que en
 * el JAZ 60 la comandante habla al pasaje y nadie arma toboganes ni pasa con
 * el carrito, porque no hay quién; en el JAZ 90 y el JAZ 120, sí. Ver
 * `conTripulacion`.
 *
 * ## Y en los momentos tranquilos
 *
 * La megafonía va en el mismo turno que la radio —ver `MEGAFONIA` en
 * `boca.ts` y el orden de `turnos.ts`—: una vez que habla no la pisa nadie,
 * y ella tampoco pisa a nadie. En un avión de verdad existe la **cabina
 * estéril**: por debajo de diez mil pies, en el despegue y en la llegada, nadie
 * habla con los pilotos de nada que no sea el vuelo. Aquí eso lo cuidan el
 * guion —lo nuevo va en crucero y en la bajada, antes de la final, que es
 * donde lo pone cualquier comandante— y el turno de la boca.
 *
 * **Y ya no espera aquí a que no hable nadie.** Lo hacía cuando era otra boca
 * y se solapaba con todo; con el turno de la boca, esperar además aquí era
 * esperar dos veces, y en un aeropuerto con la frecuencia llena el momento se
 * pasaba sin hueco: en Pettirossi y en Los Rodeos, sin crosscheck ni
 * bienvenida. Ahora pide su turno en su momento y la boca la pone donde le
 * toca; lo que no puede es empezar un anuncio con otro sonando o esperando.
 */

import type { Fase } from "../flight/vuelo";

/** Lo que puede decir, en el orden en que pasa un vuelo. */
export const ANUNCIOS = [
  "comandante.crosscheck",
  "comandante.bienvenida",
  "comandante.despegue",
  "comandante.crucero",
  "tripulacion.servicio",
  "comandante.descenso",
  "tripulacion.cinturones",
  "comandante.aproximacion",
  "comandante.cinturones",
  "comandante.llegada",
  "tripulacion.llegada",
] as const;

export type Anuncio = (typeof ANUNCIOS)[number];

/**
 * Los que no existen sin tripulación de cabina: los que se le dicen a ella y
 * los que dice ella. Sin auxiliares a bordo, «tripulación, sentados para el
 * despegue» no se lo dice nadie a nadie.
 */
const DE_LA_TRIPULACION: ReadonlySet<Anuncio> = new Set<Anuncio>([
  "comandante.crosscheck",
  "comandante.despegue",
  "tripulacion.servicio",
  "tripulacion.cinturones",
  "comandante.aproximacion",
  "tripulacion.llegada",
]);

/**
 * **Y los que dice la comandante porque no hay tripulación de cabina.** Lo
 * que en un avión con auxiliares le toca a ellos —que el pasaje se prepare
 * para aterrizar— en uno de diecinueve plazas lo hace quien va en la cabina
 * de mando, por la megafonía: alguien tiene que decirlo, y la seguridad no
 * se queda sin decir porque no haya quién pase por el pasillo.
 */
const SIN_LA_TRIPULACION: ReadonlySet<Anuncio> = new Set<Anuncio>(["comandante.cinturones"]);

/**
 * En qué fase toca cada uno.
 *
 * No es una lista de momentos bonitos: es lo que de verdad se dice en un vuelo
 * y cuándo. El crosscheck va con la autorización —es el aviso de que esto va en
 * serio— y el de sentarse, con la alineación.
 */
/**
 * ── **Y la fase no basta para el del cinturón** ──
 *
 * «¿Cómo dice la comandante que ya estamos arriba y pueden soltarse el
 * cinturón si todavía estoy empezando a levantar el avión en la pista?»
 *
 * Exacto: la fase `en-vuelo` empieza **en el instante en que las ruedas dejan
 * el asfalto**, así que el anuncio de crucero salía a veinte metros de altura
 * con el avión todavía rotando. Eso no lo dice nadie en ningún avión.
 *
 * El del cinturón no es un anuncio de fase, es un anuncio de **condiciones**:
 * se dice cuando el avión está arriba y ha dejado de subir. Las dos cosas, y
 * no una — a mitad de una subida fuerte tampoco se suelta nadie el cinturón.
 */
/*
 * **Y cada anuncio tiene más de una fase buena, que es lo que faltaba.**
 *
 * Había una sola por anuncio, y eso se rompe en cuanto una lección no pasa por
 * ella. «Dar una vuelta» arranca **en la pista** —ver `lecciones.ts`— así que
 * las fases `rodando`, `autorizado` y `alineando` no ocurren nunca, y con
 * ellas se caían tres de los seis anuncios. Contado jugando, y con razón:
 * «hace tiempo que no oigo a la comandante, ¿ya dejó la compañía?».
 *
 * Así que cada anuncio lleva **las fases en las que todavía viene a cuento**,
 * en orden. La bienvenida se da rodando, y quien empieza en la pista la oye
 * antes de soltar frenos; el crosscheck, al recibir la autorización o ya
 * alineado. Lo que no se hace es decirlo fuera de tiempo: no hay bienvenida
 * después de despegar.
 */
/*
 * **Y en el orden en que pasa de verdad, que no era éste.**
 *
 * «Armar rampas y verificación cruzada» estaba puesto con la autorización de
 * despegue, y ahí no lo dice nadie: en un avión de verdad eso se canta con
 * las puertas ya cerradas, **antes de empujar y antes de arrancar motores** —
 * es lo que arma los toboganes de evacuación para que salgan solos si hace
 * falta, y por eso se hace parado en el puesto y no rodando—.
 *
 * Contado jugando, tres veces y en tres aeropuertos: «la comandante le dice a
 * la tripulación que armen rampas y verificación cruzada cuando ya salí y
 * estoy en rodadura con permiso para salir, eso se dice antes de arrancar
 * motores»; «pero si ya saqué el avión del hangar, es absurdo».
 *
 * Así que la secuencia queda como es: los toboganes en el puesto, la
 * bienvenida rodando, y «sentados para el despegue» con la autorización —que
 * es cuando la tripulación se sienta de verdad—.
 *
 * Y el que no cabe, no se dice: una lección que empieza en la pista no tiene
 * puesto ni puertas que cerrar, así que ahí no hay crosscheck. Es la misma
 * regla que ya gobierna la bienvenida: no se dice fuera de tiempo.
 */
/*
 * **Y antes de arrancar, no después.** Quedaba el puesto con el motor en
 * marcha —la fase `arrancando`— como momento bueno, y en la cola de la boca el
 * anuncio esperaba a que bajara su grabación o a que acabara la instructora
 * con «arrancá el motor»: salía con los motores ya en marcha, y Enrique lo
 * oyó así. En un avión de verdad va con las puertas cerradas, **antes del
 * remolque y del arranque**: es el puesto con el motor parado. Con pasaje y
 * un puesto de contacto, el tractor no echa a andar hasta que se ha oído —ver
 * `world/remolque.ts`—, y los motores, que se arrancan empujando, tampoco: la
 * fase sigue siendo `estacionado`. Si el motor se arranca antes de que suene, se
 * le pasó el momento y no se dice: ver `VALE_MIENTRAS`. Y para que suene a
 * tiempo, se pide en cuanto se puede —ver `ESPERA_DE`— y la instructora espera
 * a que acabe para decir «arrancá el motor»: ver `Game.decirLaFase`.
 */
/*
 * **Y el descenso ya no va en la final.** «Empezamos a bajar» sonaba al
 * entrar en final, que es justo donde no lo dice nadie: ahí se está a un
 * minuto de la pista, con la instructora hablando y la cabina estéril. Lo de
 * la bajada va en su sitio —el punto en que se empieza a bajar, dentro de
 * `en-vuelo`— y a la final no llega nada nuevo de la megafonía.
 */
/*
 * **Y la bienvenida, en el puesto, detrás de los toboganes.** Se daba
 * rodando, y en un rodaje corto —un puesto pegado a la cabecera, la cola de
 * la frecuencia por delante— se quedaba sin hueco. Una comandante de verdad
 * la da también con las puertas recién cerradas, antes de rodar, y Enrique
 * lo pidió así: «en el puesto, justo después del crosscheck, para que suene
 * siempre aunque el rodaje sea corto». En el puesto va detrás de los
 * toboganes porque los anuncios van de uno en uno y en su orden; y la
 * instructora no la espera: «arrancá el motor» va delante, que pesa más en la
 * boca, y la bienvenida suena mientras se arranca. Quien empieza en la pista,
 * la oye allí, como siempre.
 */
const CUANDO: Record<Anuncio, readonly Fase[]> = {
  "comandante.crosscheck": ["estacionado"],
  "comandante.bienvenida": ["estacionado", "arrancando", "rodando", "esperando", "alineando"],
  "comandante.despegue": ["autorizado", "alineando", "despegando"],
  "comandante.crucero": ["en-vuelo"],
  "tripulacion.servicio": ["en-vuelo"],
  "comandante.descenso": ["en-vuelo"],
  "tripulacion.cinturones": ["en-vuelo"],
  "comandante.aproximacion": ["en-vuelo"],
  "comandante.cinturones": ["en-vuelo"],
  "comandante.llegada": ["abandonando", "a-plataforma"],
  /*
   * **Y lo de la tripulación, con la pista ya libre.** No antes: en la carrera
   * y saliendo todavía de la pista el avión está frenando y girando, y nadie
   * se levanta a por el micrófono; y en el puesto ya no, que allí se apaga la
   * señal y lo que toca es abrir puertas. Es lo que se oye en cualquier avión
   * de línea rodando hacia la terminal. Ver `audio/anuncio-tras-la-toma.ts`.
   */
  "tripulacion.llegada": ["a-plataforma"],
};

/**
 * **Si a un anuncio pedido se le pasó el momento** esperando su voz o su
 * turno: los de tierra tienen sus fases, y fuera de ellas no se dicen.
 *
 * Hace falta desde que lo pedido espera a su grabación —ver `estaLista` en
 * `audio/instructor-grabado.ts`—: el crosscheck pedido en el puesto puede
 * estar esperando cuando el avión ya rueda, y «armar toboganes» rodando es
 * justo lo que no se dice —«eso se dice antes de arrancar motores»—. Se
 * retira de la cola y ya está. Se reconoce por la clave, con sus formas y su
 * relleno detrás.
 */
export function seLePasoElMomento(clave: string | undefined, fase: Fase): boolean {
  if (!clave) return false;
  const base = clave.replace(/[@~].*$/, "");
  for (const [a, vale] of Object.entries(VALE_MIENTRAS))
    if (base === a || base.startsWith(a)) return !vale.includes(fase);
  return false;
}

/**
 * **El anuncio de la bajada, mientras se baje hacia el campo** (H201):
 * «empezamos a bajar hacia…, faltan quince minutos, allí hace…» sigue siendo
 * verdad hasta la aproximación, así que espera su hueco sin reloj y lo retira
 * que se le pase, ver `seLePasoLaBajada`.
 *
 * Con los treinta segundos de un anuncio se caía. Desde que lo que explica la
 * instructora espera mientras sea verdad —ver `valeMientrasSeaVerdad` en
 * `audio/boca.ts`—, al empezar a bajar suenan seguidos el QNH de la torre, el
 * paso de bajar y la cota de la pista. En Fuerteventura a ×4 el anuncio esperó
 * 35 s detrás de los tres y caducó: el cartel del cinturón se encendió sin
 * que nadie dijera por qué.
 */
export function anunciaLaBajada(clave: string | undefined): boolean {
  return !!clave && /^comandante\.descenso(?:[@~]|$)/.test(clave);
}

/**
 * Y cuándo deja de ser verdad: fuera del vuelo —en tierra, o ya en la
 * carrera— o en la aproximación, por debajo de `EN_APROXIMACION` sobre el
 * campo, que es donde toca el anuncio siguiente.
 */
export function seLePasoLaBajada(fase: Fase, sobreElCampo: number): boolean {
  return fase !== "en-vuelo" || sobreElCampo < EN_APROXIMACION;
}

/**
 * **Si este anuncio tiene su momento**, el de `VALE_MIENTRAS`: lo que lo
 * retira es que se le pase, no un reloj. Vale para la llamada que va delante,
 * que pide turno y puede esperar detrás de una autorización entera —ver
 * `atenderALasLlamadas` en `game.ts`—, y para la voz del anuncio, que espera
 * en la boca sin los treinta segundos de `CADUCA_LA_MEGAFONIA`: cada
 * fotograma la retira de la cola que se le pase el momento, ver
 * `seLePasoElMomento`.
 *
 * La voz tenía el reloj y la llamada no. Desde que las colaciones suenan
 * (H203), la bienvenida esperaba 34,6 s detrás de la matrícula, la ruta, su
 * colación, el rodaje y los pedales, y caducaba: de Lanzarote a Fuerteventura
 * con el JAZ 60, Jazlyn sin bienvenida. Y el «prepárense para aterrizar» de la
 * comandante se cayó a los 30,2 s detrás del segundo relevo y su colación.
 */
export function tieneSuMomento(clave: string): boolean {
  const base = clave.replace(/[@~].*$/, "");
  return Object.keys(VALE_MIENTRAS).some((a) => base === a || base.startsWith(a));
}

/**
 * **Hasta cuándo vale cada anuncio de tierra que ya se pidió**, que en algunos
 * es un poco más que su momento de pedirse: la bienvenida, hasta despegar. El
 * crosscheck, no: vale mientras el motor siga parado en el puesto, que es
 * cuando se arman los toboganes de verdad —con las puertas cerradas, antes
 * del remolque y del arranque—. Pedido en el puesto y esperando su grabación,
 * si mientras tanto se arranca, se retira. Lo que espera en la cola tiene
 * además su tope de reloj, ver `CADUCA_LA_MEGAFONIA` en `turnos.ts`: no se
 * dice con el avión ya lejos.
 */
const VALE_MIENTRAS: Readonly<Record<string, readonly Fase[]>> = {
  "comandante.crosscheck": ["estacionado"],
  "comandante.bienvenida": [
    "estacionado",
    "arrancando",
    "rodando",
    "esperando",
    "autorizado",
    "back-taxi",
    "alineando",
  ],
  /*
   * **Y lo que cuenta en un crucero largo, solo en crucero.** Pedido en su
   * hueco, si mientras espera turno el avión entra en final, se retira; lo de
   * empezar a bajar, que pasa dentro de `en-vuelo`, lo retira el juego. Ver
   * `esUnMomentoDeCrucero` en `audio/momentos-de-crucero.ts`.
   */
  "comandante.mitad": ["en-vuelo"],
  "comandante.chicos": ["en-vuelo"],
  "comandante.curiosidad": ["en-vuelo"],
  /*
   * **Y el de sentarse vale también remontando la pista.** Donde se sale con
   * back-taxi —Pettirossi—, entre la verde y la alineación se rueda por la
   * propia pista, y eso es la misma ventana: ya se está en la pista y lo
   * siguiente es despegar. Sin esto, el anuncio que esperaba turno detrás de
   * la torre se retiraba al entrar en ella, y no se volvía a pedir.
   */
  "comandante.despegue": ["autorizado", "back-taxi", "alineando", "despegando"],
  /*
   * **Y el de después de aterrizar, mientras se ruede de vuelta.** Pedido y
   * esperando su llamada o su turno, si el rodaje pasa otra vez pegado a la
   * pista —una calle paralela, un cruce— sigue valiendo, porque se sigue
   * rodando a la terminal. Lo que no vale es volver a la carrera: quien ha
   * aterrizado y vuelve a despegar no oye «sigan sentados hasta que el avión
   * se detenga», ni tampoco quien ya llegó al puesto. Las dos hablas, porque
   * la clave del anuncio lleva el habla dentro.
   */
  "tripulacion.llegada": ["abandonando", "a-plataforma"],
  "tripulacion.canario.llegada": ["abandonando", "a-plataforma"],
  /*
   * **Y los de prepararse para aterrizar, mientras se vuela hacia el campo**:
   * los cinturones de la tripulación detrás del anuncio de la bajada, y el
   * «prepararse para el aterrizaje», a la tripulación o al pasaje. En la final
   * ya no: allí la palabra es de la instructora, y lo que no sonó antes se
   * retira. El de la bajada lleva además su altura, ver `anunciaLaBajada`.
   */
  "tripulacion.cinturones": ["en-vuelo"],
  "tripulacion.canario.cinturones": ["en-vuelo"],
  "comandante.aproximacion": ["en-vuelo"],
  "comandante.cinturones": ["en-vuelo"],
};

/**
 * Cuánto se espera dentro de la fase antes de hablar, en segundos.
 *
 * Un anuncio pegado al cambio de fase pisa a la instructora, que es la que dice
 * lo que hay que hacer justo en ese instante. Cuatro segundos después, la orden
 * ya se oyó y la megafonía suena a lo que es: alguien hablándole al pasaje
 * mientras tú vuelas.
 */
const ESPERA = 4;

/**
 * **Y los que no pueden esperar tanto**, s. El crosscheck se dice con las
 * puertas cerradas, y las puertas ya están cerradas al empezar el vuelo en el
 * puesto: cuatro segundos son los que tarda quien juega en arrancar, y
 * arrancado ya no toca. Uno, que es lo que tarda la comandante en coger el
 * micrófono.
 */
const ESPERA_DE: Partial<Record<Anuncio, number>> = {
  "comandante.crosscheck": 1,
};

/**
 * Y cuánto dura el momento. Pasado esto, ese anuncio ya no toca.
 *
 * Veinticinco segundos: lo que dura una fase corta. Si no se pudo decir en ese
 * rato —porque estaba hablando la instructora— es que ya no venía a cuento.
 */
const SE_PASA = 25;

/**
 * **Menos los de crucero, que tienen todo el crucero.**
 *
 * Veinticinco segundos es lo que dura una fase de tierra. El servicio y la
 * bajada no van pegados a un instante: el servicio se anuncia cuando la
 * cabina está tranquila, y en un crucero con la radio hablando eso puede
 * tardar. Lo que no se hace es anunciarlo después de empezar a bajar, y eso
 * lo guardan sus condiciones, no el reloj.
 */
const VENTANA: Partial<Record<Anuncio, number>> = {
  /*
   * **Y la bienvenida, todo el rodaje.** Con veinticinco segundos se perdía en
   * los aeropuertos con la frecuencia llena: el crosscheck por delante, la
   * autorización de la ruta, la instructora contando la fase… y el momento se
   * pasaba sin hueco. Se da rodando, y el rodaje dura lo que dura.
   */
  "comandante.bienvenida": 120,
  /*
   * **Y el de soltar el cinturón, todo el crucero.** Espera a que el aire esté
   * quieto —ver `aireMovido`— y eso llega cuando llega, a veces con la radio
   * hablando o la comandante contando otra cosa. Con veinticinco segundos se
   * perdía, y el cartel se quedaba puesto el resto del vuelo sin que nadie
   * lo soltara: medido de El Hierro a La Gomera, listo a los 26 km detrás de
   * una moderada y sin decirse nunca. Lo que lo deja de hacer verdad lo
   * guardan sus condiciones: empezar a bajar, una turbulencia por delante.
   */
  "comandante.crucero": 120,
  "tripulacion.servicio": 120,
  "comandante.descenso": 60,
  "tripulacion.cinturones": 40,
  "comandante.aproximacion": 60,
  "comandante.cinturones": 60,
  /*
   * **Y el de después de aterrizar, el rodaje de vuelta.** Al salir de la
   * pista coinciden la torre con el rodaje, la instructora y la lista de
   * después del aterrizaje, y con veinticinco segundos el anuncio se quedaba
   * sin hueco. Hasta llegar al puesto sigue siendo verdad; llegado, se pasó.
   */
  "tripulacion.llegada": 90,
};

/**
 * Cuánto después del cartel apagado se anuncia el servicio, en segundos.
 *
 * Veinte: el tiempo de que la tripulación se levante y prepare el carrito.
 * Pegado a la frase de la comandante sonaría a que se pisan.
 */
export const ANTES_DEL_SERVICIO = 20;

/**
 * Cuánto se tiene que llevar bajando, en segundos, para que sea un descenso.
 *
 * Doce, y con al menos `YA_EMPEZO_A_BAJAR` metros perdidos: una bajada que
 * dura eso es una decisión, y un bache de medio minuto no lo es. Es el
 * momento real en que el piloto empieza a bajar, visto desde fuera.
 */
export const BAJANDO_SEGUIDO = 12;

/**
 * Y a qué ritmo cuenta como bajar, en m/s: trescientos pies por minuto. Por
 * debajo de eso es el vaivén de cualquier crucero.
 */
export const BAJA = 1.5;

/**
 * Con cuánto perdido ya no hace falta esperar: cuatrocientos metros por
 * debajo de lo más alto es un descenso lo mida quien lo mida.
 */
export const BAJO_DE_VERDAD = 400;

/**
 * A qué altura sobre el campo empieza la aproximación, en metros.
 *
 * Mil, unos tres mil pies: es la altura a la que se empieza una aproximación
 * de verdad, y queda bien por encima de la final —trescientos—, que es donde
 * la instructora tiene la palabra. «Tripulación, prepararse para el
 * aterrizaje» se dice aquí y no allí.
 */
export const EN_APROXIMACION = 1000;

/**
 * Y cuánto después del aviso de los cinturones, en segundos: que la tripulación haya
 * tenido tiempo de pasar por el pasillo antes de que la manden sentarse.
 */
export const ANTES_DE_LA_APROXIMACION = 20;

/**
 * A qué altura sobre el campo se apaga el cartel del cinturón, en metros.
 *
 * Cuatrocientos. En un avión de verdad son diez mil pies y aquí eso sería no
 * decirlo nunca: el circuito de tráfico entero se vuela a doscientos
 * cincuenta. Cuatrocientos es **por encima del circuito** —o sea, ya no estás
 * dando vueltas al campo, te has ido— y se alcanza en cualquier vuelo que
 * vaya a alguna parte.
 *
 * Y en un circuito de toques y despegues no se dice, que es lo correcto: ahí
 * el cinturón no se suelta nadie.
 */
export const ARRIBA_DEL_TODO = 400;

/**
 * Y cuánto puede estar subiendo para considerarse asentado, en m/s.
 *
 * Dos y medio, que son unos quinientos pies por minuto: por encima de eso el
 * avión sigue subiendo de verdad y el cartel no se apaga. Es la misma banda
 * muerta que usa el variómetro para decidir si la altitud se mueve.
 */
export const YA_NO_SUBE = 2.5;

/**
 * Cuántos metros por debajo de lo más alto del vuelo cuentan como «ya baja».
 *
 * Ciento cincuenta. Por debajo de eso es la oscilación normal de un avión en
 * crucero —nadie mantiene el nivel al metro— y por encima ya es un descenso
 * que alguien decidió.
 */
export const YA_EMPEZO_A_BAJAR = 150;

/**
 * **Cerca del crucero del plan**, m: lo que se puede estar por debajo de él
 * para contar como arriba. Ciento cincuenta, la misma banda que separa el
 * vaivén del crucero de un descenso.
 */
export const CERCA_DEL_CRUCERO = 150;

/**
 * **O nivelado un buen rato**, s, por debajo del plan: quien decide quedarse
 * más abajo también está arriba. Un minuto; una subida lenta no se queda
 * quieta tanto.
 */
export const NIVELADO_UN_RATO = 60;

/** Lo que la megafonía mira del vuelo para saber si le toca hablar. */
export interface Momento {
  readonly fase: Fase;
  /** Si este avión lleva pasaje. Ver `conPasaje`. */
  readonly conPasaje: boolean;
  /**
   * Si además lleva tripulación de cabina. Ver `conTripulacion`. Sin ella
   * no hay servicio, ni toboganes, ni nadie a quien mandar sentarse.
   */
  readonly conTripulacion?: boolean;
  /**
   * Si la propia megafonía está sonando **o esperando turno**: la comandante
   * señalando un monte, la tripulación a media frase o un anuncio en la cola.
   * Los anuncios van de uno en uno y en orden. Lo demás —la instructora, la
   * torre— ya no la calla aquí: ver «Y en los momentos tranquilos» arriba.
   */
  readonly megafoniaHablando?: boolean;
  /**
   * Si el cartel del cinturón está encendido. El servicio no se anuncia con
   * el cartel puesto: con turbulencia, la tripulación se queda sentada.
   */
  readonly cartelPuesto?: boolean;
  /**
   * **Si hay una turbulencia anunciada que todavía no ha pasado.** Con ella
   * por delante no se dice «ya pueden soltarse el cinturón»: salía diez
   * segundos después de anunciarla. Se dice al pasar, que es cuando es verdad.
   * Ver `turbulencia-del-vuelo.ts`.
   */
  readonly turbulenciaPorPasar?: boolean;
  /**
   * **Si el aire se está moviendo ahora**, con la banda muerta del cartel:
   * ver `sacudiendoAhora` en `flight/cinturon.ts`. Con baches no se dice «ya
   * pueden soltarse el cinturón».
   *
   * Lo dijo en la base del mar de nubes, de El Hierro a La Gomera con el JAZ
   * 60, y el avión cruzó la capa entera subiendo con baches de ±0,24 g y el
   * pasaje suelto: «cuando hay turbulencias no se enciende la luz del cinturón
   * y no dice nada». Una comandante de verdad apaga el cartel en aire quieto,
   * por encima de las nubes, no dentro. Sin el dato, quieto.
   */
  readonly aireMovido?: boolean;
  /** A qué altura se va sobre el aeródromo, en metros. */
  readonly sobreElCampo: number;
  /** Y cuánto se sube o se baja, en metros por segundo. */
  readonly vertical: number;
  /**
   * Cuántos metros se ha bajado ya desde lo más alto de este vuelo.
   *
   * Sirve para una cosa sola y hace falta: **saber si el vuelo ya empezó a
   * bajar**. La fase no lo dice —en una ruta entre dos aeropuertos el descenso
   * entero ocurre dentro de `en-vuelo`— y la velocidad vertical tampoco, porque
   * un descenso suave pasa por cero muchas veces.
   *
   * Sin esto, la comandante decía «ya estamos arriba, pueden soltarse el
   * cinturón» **bajando hacia el destino**: «no es el momento de quitarse el
   * cinturón, es el momento de ponérselo».
   */
  readonly desdeLoMasAlto: number;
  /**
   * **Cuánto falta para el crucero del plan**, m —positivo por debajo—, o
   * `null` sin plan. Ver `arribaYAsentado`.
   */
  readonly faltaParaElCrucero?: number | null;
}

/**
 * Si se está arriba y asentado: la condición del cartel apagado.
 *
 * Ver `ARRIBA_DEL_TODO`, `YA_NO_SUBE` y `YA_EMPEZO_A_BAJAR`.
 */
function arribaYAsentado(m: Momento, nivelado: number): boolean {
  /*
   * **Y con plan, arriba es en su crucero.** Subiendo despacio —menos de
   * quinientos pies por minuto— la vertical pasaba por debajo de la banda y
   * «ya estamos arriba, pueden soltarse el cinturón» salía a mitad de la
   * subida: medido de El Hierro a La Gomera con el JAZ 60, a 670 m con el
   * plan en 1.219. Se dice al llegar a su nivel, o nivelado un rato si quien
   * vuela decide quedarse más abajo.
   */
  const enSuNivel =
    m.faltaParaElCrucero === undefined ||
    m.faltaParaElCrucero === null ||
    m.faltaParaElCrucero < CERCA_DEL_CRUCERO ||
    nivelado >= NIVELADO_UN_RATO;
  return (
    enSuNivel &&
    m.sobreElCampo >= ARRIBA_DEL_TODO &&
    Math.abs(m.vertical) < YA_NO_SUBE &&
    /*
     * **Y que el vuelo no haya empezado a bajar.**
     *
     * Este anuncio es del final de la subida, no de cualquier momento
     * nivelado. En una ruta entre dos aeropuertos el descenso entero pasa
     * dentro de la misma fase y con la vertical cruzando el cero cada poco,
     * así que sin mirar cuánto se ha bajado ya desde lo más alto, la frase
     * salía **descendiendo hacia el destino** — justo cuando el cinturón se
     * pone, no se quita. Ver `YA_EMPEZO_A_BAJAR`.
     */
    m.desdeLoMasAlto < YA_EMPEZO_A_BAJAR
  );
}

export class Megafonia {
  /** Lo ya dicho en este vuelo: cada anuncio se dice una vez. */
  private readonly dichos = new Set<Anuncio>();
  /** En qué fase se está y cuánto lleva. */
  private fase: Fase | null = null;
  private desde = 0;
  /** Desde cuándo cada anuncio cumple sus condiciones. Ver `paso`. */
  private readonly listoDesde = new Map<Anuncio, number>();
  /**
   * Cuánto hace que se dijo cada anuncio, en segundos de juego.
   *
   * Hace falta para lo que va **detrás** de otro: el servicio, un rato
   * después de apagarse el cartel; la aproximación, un rato después de los
   * cinturones. Pegados suenan a que se pisan.
   */
  private readonly haceQue = new Map<Anuncio, number>();
  /** Si este vuelo llegó a estar arriba y asentado. Ver `seDanLasCondiciones`. */
  private estuvoArriba = false;
  /** Cuántos segundos seguidos lleva bajando. Ver `BAJANDO_SEGUIDO`. */
  private bajando = 0;
  /** Y cuántos lleva nivelado. Ver `NIVELADO_UN_RATO`. */
  private nivelado = 0;
  /** Si llegó a estar arriba en su nivel: ver `estuvoArribaDeVerdad`. */
  private arribaDeVerdad = false;
  /** Si ya empezó el descenso, lo haya visto esto o lo haya dicho el plan. */
  private descensoEmpezado = false;

  /** Vuelo nuevo: se olvida de todo. */
  reiniciar(): void {
    this.dichos.clear();
    this.listoDesde.clear();
    this.haceQue.clear();
    this.fase = null;
    this.desde = 0;
    this.estuvoArriba = false;
    this.bajando = 0;
    this.nivelado = 0;
    this.arribaDeVerdad = false;
    this.descensoEmpezado = false;
  }

  /**
   * **El punto de empezar a bajar, dicho desde fuera.**
   *
   * El descenso se ve aquí mirando el avión —salir de crucero y bajar de forma
   * sostenida—, que es el momento real en que el piloto empieza a bajar. Pero
   * una comandante de verdad no espera a notarlo: lo tiene calculado en el
   * plan, es el T/D —*top of descent*— y el anuncio se hace ahí. Cuando el
   * juego sepa calcularlo (`alEmpezarElDescenso`, ver #72), lo avisa por aquí
   * y el guion sigue igual, solo que a su hora exacta.
   *
   * Solo cuenta si el vuelo llegó a estar arriba: un T/D en mitad de la subida
   * de un salto corto no es un descenso que anunciar.
   */
  empezarElDescenso(): void {
    this.descensoEmpezado = true;
  }

  /**
   * **Una toma nueva**: las ruedas acaban de tocar viniendo del aire.
   *
   * El anuncio de la tripulación al dejar la pista es de cada toma, no de cada
   * vuelo: quien aterriza, sale, vuelve a la pista y despega otra vez sin
   * pasar por el puesto tiene otra llegada por delante, y en ella se vuelve a
   * decir. Lo rearma algo que pasa —tocar—, no un reloj.
   */
  private otraToma(): void {
    this.dichos.delete("tripulacion.llegada");
    this.listoDesde.delete("tripulacion.llegada");
    this.haceQue.delete("tripulacion.llegada");
  }

  /** Si ese anuncio ya se dijo en este vuelo. */
  yaDicho(anuncio: Anuncio): boolean {
    return this.dichos.has(anuncio);
  }

  /**
   * Segundos de juego desde que se dijo ese anuncio en este vuelo, o `null`
   * si no se ha dicho. Para lo que va detrás del servicio fuera de la
   * megafonía: ver `CON_EL_SERVICIO_EN_MARCHA` en `flight/porques-de-cabina.ts`.
   */
  desdeQueSeDijo(anuncio: Anuncio): number | null {
    return this.haceQue.get(anuncio) ?? null;
  }

  /**
   * **Si se llegó arriba**, al crucero del plan o nivelado un rato, y todavía
   * no se baja: lo que pide el anuncio del cartel apagado, sin el cartel. Para
   * lo que se cuenta en crucero cuando el cartel no se apaga. Ver
   * `contarLaVidaDeCabina` en `game.ts`.
   */
  get estuvoArribaDeVerdad(): boolean {
    return this.arribaDeVerdad && !this.descensoEmpezado;
  }

  /** Si ya se empezó a bajar hacia el destino. Para el juego y los bancos. */
  get bajandoAlDestino(): boolean {
    return this.descensoEmpezado && this.estuvoArriba;
  }

  /**
   * Si este anuncio, además de su fase, pide condiciones.
   *
   * Los de tierra no piden nada más que su fase. Los del aire son de
   * **condiciones**: el cartel se apaga arriba y asentado, el servicio va
   * detrás de él, el descenso cuando de verdad se baja, y cada aviso de la
   * bajada detrás del anterior. Es el orden de un vuelo de verdad, y aquí no
   * puede salir de otro modo.
   */
  private seDanLasCondiciones(anuncio: Anuncio, m: Momento): boolean {
    switch (anuncio) {
      case "comandante.crucero":
        return (
          arribaYAsentado(m, this.nivelado) &&
          !this.descensoEmpezado &&
          !m.turbulenciaPorPasar &&
          !m.aireMovido
        );
      case "tripulacion.servicio":
        return (
          this.hace("comandante.crucero") >= ANTES_DEL_SERVICIO &&
          !m.cartelPuesto &&
          !m.turbulenciaPorPasar &&
          !this.descensoEmpezado &&
          m.sobreElCampo >= ARRIBA_DEL_TODO
        );
      case "comandante.descenso":
        return this.bajandoAlDestino;
      case "tripulacion.cinturones":
        return this.dichos.has("comandante.descenso");
      case "comandante.aproximacion":
        return (
          this.hace("tripulacion.cinturones") >= ANTES_DE_LA_APROXIMACION &&
          m.sobreElCampo < EN_APROXIMACION
        );
      /*
       * Sin auxiliares, la comandante, con lo mismo que ellos: detrás de la
       * bajada y al empezar la aproximación, por encima de la final.
       */
      case "comandante.cinturones":
        return (
          this.hace("comandante.descenso") >= ANTES_DE_LA_APROXIMACION &&
          m.sobreElCampo < EN_APROXIMACION
        );
      /*
       * Con la señal encendida, que es lo que el anuncio pide respetar: si
       * quien vuela la apagó a mano rodando, «sigan sentados hasta que se
       * apague» ya no es verdad y no se dice.
       */
      case "tripulacion.llegada":
        return m.cartelPuesto ?? true;
      default:
        return true;
    }
  }

  /** Segundos desde que se dijo, o `-Infinity` si no se ha dicho. */
  private hace(anuncio: Anuncio): number {
    return this.haceQue.get(anuncio) ?? -Infinity;
  }

  /**
   * Mira si el vuelo ya baja de verdad hacia el destino.
   *
   * Dos maneras, y cualquiera vale: llevar `BAJANDO_SEGUIDO` segundos bajando
   * con `YA_EMPEZO_A_BAJAR` metros perdidos, o haber perdido `BAJO_DE_VERDAD`
   * de golpe. Subir de verdad pone el reloj a cero; el vaivén del crucero, que
   * cruza el cero cada poco, ni suma ni resta.
   */
  private mirarSiBaja(dt: number, m: Momento): void {
    this.nivelado = Math.abs(m.vertical) < BAJA ? this.nivelado + dt : 0;
    /*
     * Para saber si después se baja basta con haber estado arriba un momento,
     * llegara o no a su nivel: un salto que sube y baja sin nivelar también
     * tiene su «empezamos a bajar».
     */
    if (arribaYAsentado(m, Infinity)) this.estuvoArriba = true;
    if (arribaYAsentado(m, this.nivelado)) this.arribaDeVerdad = true;
    if (m.vertical < -BAJA) this.bajando += dt;
    else if (m.vertical > YA_NO_SUBE) this.bajando = 0;
    if (!this.estuvoArriba) return;
    if (
      (m.desdeLoMasAlto >= YA_EMPEZO_A_BAJAR &&
        this.bajando >= BAJANDO_SEGUIDO) ||
      m.desdeLoMasAlto >= BAJO_DE_VERDAD
    )
      this.descensoEmpezado = true;
  }

  /**
   * Un paso. Devuelve la clave que toca decir, o `null`.
   *
   * Se llama cada fotograma y contesta `null` casi siempre, que es lo propio de
   * una megafonía: en un vuelo entero habla diez veces.
   */
  paso(dt: number, m: Momento): Anuncio | null {
    if (m.fase !== this.fase) {
      if (m.fase === "aterrizado" && (this.fase === "final" || this.fase === "en-vuelo"))
        this.otraToma();
      this.fase = m.fase;
      this.desde = 0;
    }
    this.desde += dt;
    for (const [a, s] of this.haceQue) this.haceQue.set(a, s + dt);
    this.mirarSiBaja(dt, m);
    if (!m.conPasaje) return null;
    /*
     * **Un anuncio detrás de otro**, nunca dos pedidos a la vez. El resto del
     * turno lo lleva la boca. Ver la cabecera.
     */
    const hayQueCallar = !!m.megafoniaHablando;
    for (const anuncio of ANUNCIOS) {
      if (this.dichos.has(anuncio)) continue;
      if (DE_LA_TRIPULACION.has(anuncio) && !m.conTripulacion) continue;
      if (SIN_LA_TRIPULACION.has(anuncio) && m.conTripulacion) continue;
      if (!CUANDO[anuncio].includes(m.fase)) continue;
      if (!this.seDanLasCondiciones(anuncio, m)) continue;
      /*
       * **Y la ventana se cuenta desde que se puede decir, no desde la fase.**
       *
       * El del cinturón pide altura y calma, y eso llega cuando llega: medido
       * desde el cambio de fase, los veinticinco segundos se agotaban durante
       * la subida y el anuncio no salía nunca. Un anuncio con condiciones
       * tiene su propio reloj, que arranca el día que las cumple.
       *
       * Y el reloj se pone en marcha **aunque la instructora esté hablando**:
       * el momento pasa igual. Si no se pudo decir mientras duraba, es que ya
       * no venía a cuento — que es justo lo que este módulo prometía y lo que
       * se rompía apuntando la hora solo cuando había silencio.
       */
      /*
       * **Y el reloj cuenta el tiempo con las condiciones puestas, no el de
       * pared.**
       *
       * Antes se apuntaba el instante en que se cumplieron por primera vez y
       * se comparaba con el reloj de la fase. En una subida con el avión
       * nivelando un momento y volviendo a subir, la ventana de veinticinco
       * segundos se agotaba **mientras las condiciones no se cumplían**, y el
       * anuncio de crucero no salía jamás. Es la misma lección que ya está
       * escrita en otro sitio de esta casa: un reloj que corre cuando no pasa
       * nada no mide nada.
       */
      const llevaba = this.listoDesde.get(anuncio) ?? 0;
      const espera = llevaba + dt;
      this.listoDesde.set(anuncio, espera);
      if (hayQueCallar) return null;
      const desde = ESPERA_DE[anuncio] ?? ESPERA;
      if (espera < desde || espera > desde + (VENTANA[anuncio] ?? SE_PASA))
        continue;
      this.dichos.add(anuncio);
      this.haceQue.set(anuncio, 0);
      return anuncio;
    }
    return null;
  }
}

/**
 * Si este avión lleva pasaje, y por tanto megafonía.
 *
 * Por el número de plazas de su ficha no, que no lo tiene: por lo que es. Del
 * turbohélice para arriba hay cabina de pasaje; del bimotor para abajo, no.
 * Se mira el peso porque es el dato que de verdad lo separa —cinco toneladas
 * largas— y no una lista de identificadores que habría que mantener a mano.
 */
export function conPasaje(masaKg: number): boolean {
  return masaKg >= 5000;
}

/**
 * Si además lleva **tripulación de cabina**: auxiliares que arman toboganes,
 * pasan con el agua y piden abrocharse los cinturones.
 *
 * Por la misma raya que la ley: hasta diecinueve plazas un avión de pasaje
 * vuela sin auxiliares, y a partir de veinte los lleva obligatoriamente —en
 * Europa y en América, que es la regla de los dos sitios del juego—. Y esa
 * raya de plazas es también una raya de peso: la categoría de cercanías, la de
 * los turbohélices de diecinueve plazas, acaba en los 8 618 kg de despegue.
 * Por encima ya es un avión de transporte con más de veinte asientos.
 *
 * Deja el JAZ 60 —diecinueve plazas, cinco toneladas y media— con pasaje y sin
 * auxiliar, que es exactamente lo que es.
 */
export function conTripulacion(masaKg: number): boolean {
  return masaKg > 8618;
}

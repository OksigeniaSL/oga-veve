/**
 * Quién tiene la palabra.
 *
 * En este juego hablan dos: el instructor —`audio/instructor.ts`— y los
 * cantos de cabina —`audio/voz.ts`—. Los dos usan el mismo `speechSynthesis`
 * del navegador y **los dos llamaban a `cancel()` antes de abrir la boca**, así
 * que cualquier frase cortaba a la anterior por la mitad, viniera de donde
 * viniera y dijera lo que dijera.
 *
 * Lo dijo quien lo juega: «a veces se mezcla “¡Subí!” con “Vas muy bajo”, o en
 * V1 te avisa y enseguida dice lo siguiente y el audio se medio corta para dar
 * paso al otro». Las dos cosas son la misma: V1 y rotar son dos cantos
 * separados por un segundo, y el segundo se llevaba por delante al primero.
 *
 * ## La regla
 *
 * Una sola, y es la de cualquiera que sepa hablar con alguien:
 *
 * - **Si no hay nadie hablando**, se habla.
 * - **Si lo que llega es más urgente**, corta. Un aviso de terreno interrumpe
 *   lo que haga falta: para eso es un aviso de terreno.
 * - **Si no lo es, espera su turno.** Una plaza y nada más: si mientras espera
 *   llega otra, la nueva sustituye a la que aguardaba, porque lo último que ha
 *   pasado es lo que hay que contar.
 *
 * ## La cadencia: ni repetirse, ni atropellarse, ni contradecirse
 *
 * Lo de arriba impide que dos voces suenen a la vez, y no basta. Jugando:
 *
 * > «Cada vez que pulso P para cambiar de modelo: "Arrancá…", "Arrancá…",
 * > "Arrancá el motor", eso suena raro, con una vez que lo diga, bien. Lo mismo
 * > "Seguí la raya verde", "seguí la raya verde", "seguí la raya verde"… debe
 * > tener menos repeticiones. Lo mismo al aterrizar, era una locura: "Salí de
 * > la pista, viene otro", "Más despacio", "Salí de la pista, viene otro", "Más
 * > despacio"… O salgo de la pista o me doy prisa para salir.»
 *
 * Tres reglas más, y las tres son de conversación y no de sonido:
 *
 * - **Ni repetirse.** Una frase no se vuelve a decir hasta que pase su tiempo:
 *   `NO_REPETIR`. Antes eran diez segundos y se medían **por texto y por
 *   hablante**, así que cambiar de aeronave —que rehace el estado del vuelo—
 *   volvía a soltar «arrancá el motor» cada vez.
 * - **Ni atropellarse.** Entre una frase y la siguiente hay un silencio
 *   —`SILENCIO`—, porque dos frases pegadas no se entienden como dos cosas: se
 *   entienden como una parrafada. Lo urgente no espera, que para eso es urgente.
 * - **Ni contradecirse.** Hay pares que no pueden ir seguidos porque dicen lo
 *   contrario: si acaba de sonar «salí de la pista, que viene otro», «más
 *   despacio» no se dice. Ver `RIÑEN`.
 *
 * ## Y lo que espera demasiado no se dice
 *
 * `CADUCA` son cuatro segundos. Un aviso de vuelo habla del avión **ahora**, y
 * cuatro segundos después el avión está en otro sitio: «vas bajo para la
 * pista» dicho cuando ya has corregido no es tarde, es mentira. Una cola que
 * lo suelta todo es peor que cortar.
 *
 * **Salvo lo que la torre autoriza**, que no caduca igual. Una autorización no
 * describe un instante: describe un permiso, y un permiso sigue siendo verdad
 * mientras nadie lo retire. «Cleared for take-off» dicho ocho segundos tarde
 * sigue siendo la autorización de despegar; «cien pies» dicho ocho segundos
 * tarde es una mentira sobre dónde estás. Son dos clases de frase y tenían el
 * mismo reloj. Ver `CADUCA_LA_ORDEN`.
 *
 * **Y la tuya no caduca nunca.** Doce segundos seguían siendo un reloj, y un
 * permiso no deja de valer porque pase un rato: deja de valer cuando alguien
 * lo retira. Con la boca llena, «cleared to land» caducaba esperando —en
 * Lanzarote con el JAZ 20—, la luz ya estaba verde y nadie lo había dicho. Lo
 * que la torre te da o te manda a ti, y lo que le quita la pista a otro para
 * dártela, espera lo que haga falta y se dice en cuanto se pueda; lo retira
 * solo quien sabe que ya no es verdad. Ver `noSePierde` en `audio/torre.ts`.
 *
 * ## Esto no sabe hablar
 *
 * No construye frases ni elige voces: recibe una función que habla y la llama
 * cuando toca. Es lo que permite que el instructor siga eligiendo su acento y
 * su timbre y los cantos de cabina el suyo, sin que este fichero sepa que
 * existe `SpeechSynthesisUtterance`.
 */

import {
  claseEnVuelo,
  esElAvisoDeAves,
  esLaInformacionDeTrafico,
  esTuFraseologiaDeAterrizar,
  noSePierde,
} from "./torre";
import {
  CADUCA_LA_MEGAFONIA,
  cierraElVuelo,
  esDeLaMegafonia,
  esperaComoLaMegafonia,
  explicaUnMando,
  pesoDe,
} from "./turnos";
import { esUnaLlamada } from "./tonos-de-cabina";
import { anunciaLaBajada, tieneSuMomento } from "./megafonia";
import { GUION, guionAfis, guionSinTorre, type Fase } from "../flight/vuelo";

/**
 * Cuánto manda lo que se va a decir.
 *
 * Tres escalones, y el de en medio es casi todo: los cantos de cabina, los
 * avisos de aro, las fases del vuelo.
 *
 * - `baja`: los elogios y la charla de la frecuencia. Que te digan «bien» no
 *   puede pisar nada, y que otro avión salude, tampoco.
 * - `normal`: lo que enseña.
 * - `mando`: **lo que te ordena la torre**. Ver abajo.
 * - `urgente`: el suelo, la pista ocupada, la frustrada. Lo que no puede
 *   esperar a que termine una frase.
 *
 * ## Por qué hay un escalón para la torre
 *
 * Porque en una frecuencia de verdad una instrucción de control manda sobre
 * cualquier comentario, y aquí no mandaba: la autorización iba en `normal`,
 * como «más despacio» y «venís un poco alto», y al final de un vuelo hay
 * tres de ésas por segundo. Medido en el barrido, en El Hierro:
 *
 *     torre.canario.verde: no cabía en la cola
 *     torre.canario.roja: caducó esperando
 *     torre.canario.holdShort: no cabía en la cola
 *     torre.canario.lineUpWait: no cabía en la cola
 *
 * La torre abrió la boca cinco veces en un vuelo entero y se oyó **una**.
 *
 * `mando` **no corta**: cortar sigue siendo cosa de `urgente` y de nadie más,
 * que para eso se quitó esa potestad al resto. Lo único que hace es no
 * dejarse echar de la cola por un comentario. Con una salvedad, la de una
 * cabina de verdad: la radio para ti calla la charla de la instructora, que
 * se cuenta más tarde (H215, ver `mandaSobreLaCharla`).
 *
 * **Y lo que pesa cada una en la cola está en `audio/turnos.ts`**, con la
 * megafonía en su sitio: la regla de turnos de todas las voces, en un solo
 * sitio. Ver `pesoDe`.
 */
export type Urgencia = "baja" | "normal" | "mando" | "urgente";

/** Lo que espera más de esto ya no se dice. Ver la cabecera. */
export const CADUCA = 4000;

/**
 * Y lo que la torre autoriza aguanta el triple. Ver la cabecera.
 *
 * Doce segundos. Salió de medir: en Guaraní, que es el campo con más tráfico
 * del juego, la secuencia de salida entera —esperá, alineá, autorizado—
 * llegaba a la boca en cinco segundos y se caía por caducidad antes de que la
 * frase anterior terminara. Lo que se veía era una torre muda en el
 * aeropuerto más ocupado, que es exactamente al revés.
 */
export const CADUCA_LA_ORDEN = 12000;

/**
 * Cuánto aguanta esperando esta frase, según lo que sea.
 *
 * Lo decide la clave y no quien la pide, por el mismo motivo por el que la
 * escalera decide por el texto y no por quien escribe: es lo único que se
 * puede aplicar igual en los tres sitios que hablan.
 *
 * **Y lo que la torre te da o te manda a ti no caduca nunca.** Ver
 * `noSePierde` en `audio/torre.ts`: una autorización que no se pudo decir se
 * dice en cuanto se pueda, y solo deja de esperar cuando alguien que sabe que
 * ya no vale la retira —la luz que cambia, la final que se deja—.
 *
 * **Ni lo que cierra el vuelo**, por lo mismo: ver `cierraElVuelo` en
 * `audio/turnos.ts`. Las señas del señalero duran dos segundos y medio y el
 * anuncio de la tripulación al llegar, más de diez: con el reloj de un aviso,
 * lo que contaban caducaba detrás de ella. Lo que se queda viejo lo retira
 * quien lo sabe.
 */
export function cuantoAguanta(
  clave: string | undefined,
  urgencia: Urgencia = "normal",
): number {
  if (
    noSePierde(clave, urgencia) ||
    /*
     * La llamada de cabina, lo que su anuncio: la retira el juego cuando se
     * le pasa el momento o su reloj. Ver `atenderALasLlamadas` en `game.ts`.
     */
    esUnaLlamada(clave) ||
    cierraElVuelo(clave) ||
    anunciaLaFase(clave) ||
    anunciaElPuntoDeDescenso(clave) ||
    esUnPasoDeLaCadena(clave) ||
    valeMientrasSeaVerdad(clave) ||
    // Y el anuncio de la bajada, hasta la aproximación: ver `anunciaLaBajada`.
    anunciaLaBajada(clave) ||
    // Y el anuncio que tiene su momento, lo que dure: ver `tieneSuMomento`.
    (!!clave && esDeLaMegafonia(clave) && tieneSuMomento(clave)) ||
    esElAvisoDeAves(clave) ||
    esDeLaListaDeDespegue(clave) ||
    esLaInformacionDeTrafico(clave) ||
    esDelDescenso(clave) ||
    cuentaPorDondeSeSale(clave, urgencia) ||
    valeHastaElPasoSiguiente(clave)
  )
    return Infinity;
  return clave?.startsWith("torre.") ||
    explicaLaEspera(clave) ||
    explicaLaOtraPunta(clave) ||
    cuentaElPirep(clave) ||
    esDeLaTormenta(clave)
    ? CADUCA_LA_ORDEN
    : // Un anuncio espera su hueco más que un aviso: ver `CADUCA_LA_MEGAFONIA`.
      esDeLaMegafonia(clave)
      ? CADUCA_LA_MEGAFONIA
      : CADUCA;
}

/**
 * **La charla de la instructora** (H215): los porqués de cabina —la cabina
 * estéril, los nudos, los platos, el ADS-B y los dos de la bajada, ver
 * `flight/porques-de-cabina.ts`— y lo que el aire enseña por el camino —ver
 * `flight/lecciones-del-aire.ts`—. Son lecciones de crucero: duran de siete a
 * diecisiete segundos, se piden en `baja` y siguen valiendo un rato después,
 * así que se pueden contar más tarde.
 *
 * Las presentaciones de lo que aparece en pantalla (`explica.*`) no: duran
 * de tres a seis segundos y hablan de lo que se ve en ese momento.
 */
export function esLaCharla(clave: string | null | undefined): boolean {
  return !!clave && /^vuelo\.(?:porque|aire)\./.test(clave);
}

/**
 * **Lo que manda sobre la charla** (H215): la radio para ti —lo que la torre
 * te dice a ti, que nunca va en `baja`— y la información de tráfico, la de la
 * torre y la de la instructora en los peldaños de abajo. En una cabina,
 * cuando la radio llama, se deja de hablar y se escucha; y quien enseña corta
 * la lección para señalar al otro avión.
 *
 * Medido en las trazas de la semana: la información de tráfico esperó detrás
 * del porqué de los nudos, de diecisiete segundos, y el banco del vuelo entero
 * la dio por no dicha a los doce; el relevo caducó detrás del mismo porqué a
 * ×1; la bajada esperó detrás del del ADS-B y la aproximación detrás de la
 * lección de los oídos. Lo que la torre dice a los demás va en `baja` y no
 * corta nada.
 *
 * **Y lo que explica el tono del avisador de altitud**, que va justo detrás de
 * la máquina y tiene los cuatro segundos de un aviso: en el banco del arreglo,
 * el tono sonó con el porqué de los nudos contándose otra vez, la explicación
 * caducó esperando y el tono se quedó sin contar. Quien enseña para la
 * lección para decir qué ha sonado: así se aprende a oírlo con calma.
 */
export function mandaSobreLaCharla(clave: string | undefined, urgencia: Urgencia): boolean {
  if (!clave || urgencia === "baja") return false;
  return (
    clave.startsWith("torre.") ||
    esLaInformacionDeTrafico(clave) ||
    /^vuelo\.tonoDeAltitud(?:Cerca|Fuera)$/.test(clave)
  );
}

/**
 * **Las líneas de la lista de antes de despegar**: pedir los flaps y el
 * compensador, o decir que los puso la instructora. Esperan lo que haga
 * falta y las retira el juego cuando dejan de valer —al correr por la pista o
 * en el aire; la que pide, al estar puesto lo que pide—. Ver
 * `atenderALosFlapsDelDespegue` en `game.ts`.
 *
 * Con los cuatro segundos de un aviso se caían detrás de la torre: medido en
 * el banco del vuelo entero (H29m, H29n), «vuelo.flapsDeDespeguePuestos» y
 * «vuelo.compensadorDeDespeguePuesto» caducaban detrás de la verde y de su
 * «cleared for take-off», y quien jugaba despegaba sin saber que los llevaba
 * puestos. La torre espera a la lista —ver `laListaEstaLeida`—, pero quien
 * entra en la pista sin pararse en la espera los oye ponerse con la torre
 * hablando, y eso sigue siendo verdad hasta que se corre.
 *
 * Y la vuelta a la línea que quedó a medias tras una interrupción, con su
 * explicación (H206): es una línea más. Ver `flight/lista-interrumpida.ts`.
 */
export function esDeLaListaDeDespegue(clave: string | undefined): boolean {
  return (
    !!clave &&
    /^vuelo\.(?:flapsParaDespegar|flapsDeDespeguePuestos|compensadorParaDespegar|compensadorDeDespeguePuesto|listaRetomada)(?:~\d+)?$/.test(
      clave,
    )
  );
}

/**
 * **El descenso de emergencia, que es un procedimiento y no un comentario**:
 * qué se hace, por qué la máscara primero, la megafonía y el «ya se respira».
 * Espera lo que haga falta, y lo retira quien sabe que dejó de valer.
 *
 * Con los cuatro segundos de un aviso se caía en los aeropuertos con la
 * frecuencia llena: medido en Pettirossi con el JAZ 90, el «ya se respira» de
 * la llegada caducaba detrás de la torre y de un aviso de tráfico, y el
 * ejercicio acababa sin que nadie dijera que había acabado. Lo que se dice
 * sigue siendo verdad un rato —se sigue abajo, se sigue sin aire arriba—, y
 * las frases van de una en una: ver `decirLoQueQueda` en `game.ts`.
 *
 * **Y los doce segundos de una orden tampoco bastaban**, porque delante va lo
 * que no se puede pisar. Medido en Pettirossi con el JAZ 90 en Taguató: la
 * instructora con la cabina sin aire, nueve segundos; la respuesta de la torre
 * al MAYDAY, cinco; y el anuncio de las máscaras de la tripulación, que es
 * megafonía y no lo pisa nadie, dieciséis. Detrás de todo eso,
 * «comandante.descensoDeEmergencia: caducó esperando» y
 * «vuelo.primeroLaTuya.segundos: caducó esperando»: el ejercicio se quedaba
 * sin su lección, que es ponerse la máscara antes de ayudar a nadie. Nada de
 * eso deja de ser verdad mientras se baja: lo retira `game.ts` al llegar a
 * donde se respira —lo de la instructora— y al acabar o perderse el
 * ejercicio —todo—. Ver `retirarLoDelDescenso`.
 */
export function esDelDescenso(clave: string | undefined): boolean {
  return !!clave && DEL_DESCENSO.test(clave);
}

const DEL_DESCENSO =
  /^(?:vuelo\.(?:cabinaSinPresion(?:ConTren)?|primeroLaTuya\.\w+|yaSeRespira)|comandante\.(?:descensoDeEmergencia|mascaras|alturaSegura|yaSeRespira)|tripulacion\.(?:canario\.)?mascaras)$/;

/**
 * **Un paso de un ejercicio que vale hasta el paso siguiente**: «la pista
 * queda de ese lado», «virá ahora», «ahora la senda, que está arriba», «las
 * dos agujas en cruz». Aguanta lo que dura el paso, no un reloj.
 *
 * Tenía los cuatro segundos de un aviso, y cada paso llega cuando la radio
 * del campo tiene más que decir: medido en el banco del ILS con el bimotor y
 * **a reloj normal** —no era el reloj por cuatro del banco, como sospechaba
 * H26j—, «ejercicio.ils.enElLocalizador: caducó esperando» a los 106 s,
 * detrás de la torre pasando a la frecuencia y del tráfico. Y es justo la
 * frase que dice qué hacer ahora: «ahora la senda: seguí nivelado». Lo que
 * cuenta un paso sigue siendo verdad hasta el paso siguiente, así que espera
 * lo que haga falta, y lo retira el ejercicio al pedir el siguiente o al
 * cerrarse, que es quien sabe que ya no vale. Ver `decirDelEjercicio` en
 * `game.ts` y el ADR 0030, enmienda H26k.
 *
 * **Y los de la carga suelta**, que no son de radio pero son lo mismo: «ahora
 * suave, con velocidad de sobra, a la pista más cercana» vale desde que la
 * maleta llega al fondo hasta tocar tierra, y «iba amarrada, por eso no se
 * movió», hasta el cierre. Con los cuatro segundos de un aviso caducaban
 * detrás de lo que dice el vuelo al subir —recoger los flaps, «ya estamos
 * volando», ir rápido—, y mientras estaban sin grabar no se veía: se callaban
 * en la puerta y el banco las daba por pedidas. Grabadas, «caducó esperando»
 * en las dos tiradas, y el ejercicio se quedaba sin cómo se sigue ni por qué
 * se amarra (ADR 0033, enmienda H67).
 *
 * **Y los del tren de nariz que no sale**, por lo mismo: «andá más despacio»
 * vale hasta que la compañera tira de la perilla, y «la nariz arriba todo lo
 * que aguante», hasta el cierre. Se piden en la final, cuando más habla la
 * torre (ADR 0014, enmienda H70).
 *
 * **Y los del fallo de radio**: lo que dice cada luz de la lámpara vale
 * mientras esa luz siga encendida, y la luz siguiente es el paso siguiente
 * (ADR 0014, enmienda H71).
 *
 * **Y los del reventón en la carrera**: «el tren lo dejamos afuera» vale hasta
 * la toma, y la toma, hasta parar. Menos la del golpe, que pide el pie en el
 * instante y con el avión en el aire ya no toca (ADR 0014, enmienda H74).
 *
 * **Y los del reventón al tomar**: el freno vale hasta que se pide parar, y
 * parar, hasta quedarse quieto. Menos la del golpe, por lo mismo (H84).
 *
 * **Y los del ave en el motor**: lo que se cuenta de cada paso de su palanca
 * vale hasta el siguiente. Menos la del golpe, por lo mismo (H77).
 *
 * No lo es todo ejercicio: lo del altímetro es una explicación que se cuenta
 * entera y en su orden —ver `porDecirDelAltimetro` en `game.ts`—, y lo que
 * pide un instante, como el pie de un motor parado, deja de ser verdad antes
 * de que nadie lo retire.
 */
export function valeHastaElPasoSiguiente(clave: string | undefined): boolean {
  return !!clave && DE_UN_PASO_QUE_DURA.test(clave);
}

/**
 * **La presentación de un ejercicio**, con su variante si la tiene —la del
 * cuatrimotor, la de la palanca de verdad, la del campo sin radar—: no es un
 * paso, sino lo que los abre, así que un paso nuevo no la retira. Ver
 * `decirDelEjercicio` en `game.ts`.
 */
export function esLaPresentacion(clave: string | undefined): boolean {
  return !!clave && /^ejercicio\.[\w-]+\.antes(?:[A-Z]\w*)?$/.test(clave);
}

const DE_UN_PASO_QUE_DURA =
  /^ejercicio\.(?:(?:aguja|radial|interceptar|cruce|ils|carga|morro|tren-de-morro|radio|fallo-de-radio)\.|reventon\.(?!izquierda|derecha)|reventon-al-tomar\.|rueda\.(?!izquierda|derecha)|ave\.(?!izquierdo|derecho)|pesado\.)/;

/**
 * **El ejercicio de la tormenta**, que tampoco es un comentario: qué es, por
 * qué no se entra, lo de dentro y el rayo que no hace nada. Aguanta lo que
 * una orden de la torre.
 *
 * Con los cuatro segundos de un aviso se perdía la explicación entera. Medido
 * con las tomas grabadas en el banco de la tormenta: la presentación dura
 * once segundos, la explicación se pedía detrás y «ejercicio.tormenta.radar:
 * caducó esperando» en cuanto la torre tomaba la palabra con el desvío. Y
 * llegan de una en una —ver `decirDeLaTormenta` en `game.ts`—, así que no
 * llenan la cola.
 */
export function esDeLaTormenta(clave: string | undefined): boolean {
  return !!clave && clave.startsWith("ejercicio.tormenta.");
}

/**
 * **La turbulencia que avisó otro avión por radio**, el PIREP: el otro avión
 * contándolo en la frecuencia, la torre retransmitiéndotelo y la instructora
 * explicando lo que se oyó. Aguanta lo que una orden.
 *
 * Tenía los cuatro segundos de un aviso, y un PIREP no describe un instante:
 * describe un trozo de cielo por delante, que sigue ahí minuto y medio
 * después —ver `AVISA_ANTES` en `flight/turbulencia-del-vuelo.ts`—. Se pide
 * en crucero, que es cuando la torre te pasa de nivel y el tráfico te cuenta
 * quién va arriba, y caducaba esperando detrás de ellos: de Los Rodeos a
 * Gando con el JAZ 90, «otro.pirep.moderada: caducó esperando», y la
 * comandante anunciaba un aviso «de un avión que va adelante» que nadie había
 * oído. Y el anuncio va detrás de la radio: ver `contarElPirep` en `game.ts`.
 */
export function cuentaElPirep(clave: string | undefined): boolean {
  return !!clave && DEL_PIREP.test(clave);
}

const DEL_PIREP =
  /^(?:(?:otro|torre)\.(?:[a-z]+\.)?pirep\.(?:ligera|moderada|fuerte)|vuelo\.pirep)(?:[@~]|$)/;

/**
 * **La instructora en el punto de descenso**: «empezamos a bajar». Aguanta lo
 * que dura el paso, no un reloj, como lo que cuenta una fase.
 *
 * El 154 de la lista pedía comprobar que sonaba en Guyrami, y no sonaba.
 * Medido con `verificar-escalones` de Tenerife Norte a Tenerife Sur con el JAZ
 * 90: el T/D llegó mientras la comandante señalaba el Teide por la megafonía,
 * que no la pisa nadie, y «vuelo.empezamosABajar: caducó esperando» a los
 * cuatro segundos de un aviso. El punto de descenso no es un instante: sigue
 * siendo verdad mientras se baja hacia el destino. Así que espera lo que haga
 * falta, pasa delante del anuncio de la bajada —la instructora va antes que la
 * megafonía, ver `audio/turnos.ts`—, y lo retira quien sabe que ya no vale: el
 * paso siguiente de la cadena que habla, o el cambio de fase. Ver
 * `decirElPaso` y `anunciarLaFase` en `game.ts`.
 */
export function anunciaElPuntoDeDescenso(clave: string | undefined): boolean {
  return !!clave && DEL_PUNTO_DE_DESCENSO.test(clave);
}

const DEL_PUNTO_DE_DESCENSO = /^vuelo\.(?:empezamosABajar|paso\.bajar(?:ConAutomatico)?)(?:~\d+)?$/;

/**
 * **Lo que dice un paso de la cadena del «¿y ahora qué?»**: «bajá el motor»,
 * «la pista está casi al nivel del mar», «sacá un punto de flaps», «seguí la
 * senda». Aguanta lo que dura su paso, no un reloj, como el punto de
 * descenso, que fue el primero (H200).
 *
 * Tenían los cuatro segundos de un aviso, y cada paso llega justo cuando pasa
 * algo más: de Lanzarote a Fuerteventura con el JAZ 60, la cota se pedía
 * segundos después del «empezamos a bajar» y esperaba detrás de él, y el
 * frenar del área terminal se pedía al pasar SOTAD, en el mismo instante que
 * el inicio de la aproximación. Las dos caducaban esperando, la cadena las
 * daba por dichas y la lista de descartes, con tope de doscientas, ya no las
 * tenía al acabar el vuelo: tres rondas buscando la causa en otro sitio. Lo
 * que pide un paso sigue siendo verdad hasta el paso siguiente, así que espera
 * lo que haga falta, sin pisar a nadie, y lo retira la cadena cuando pasa al
 * siguiente y lo dice. Ver `decirElPaso` en `game.ts`.
 *
 * Menos «el gas ahora es tuyo», que se llama como un paso y no lo es: lo dice
 * el gas de la final al soltarse.
 */
export function esUnPasoDeLaCadena(clave: string | undefined): boolean {
  return !!clave && DE_LA_CADENA.test(clave);
}

const DE_LA_CADENA = /^vuelo\.paso\.(?!gasTuyo\b)[a-zA-Z]/;

/**
 * **La cota de la pista**, que la cadena cuenta detrás del punto de descenso:
 * es un dato, no un paso que deje atrás a otro, así que ni retira ni la
 * retiran. Sigue siendo verdad hasta tocar. Ver `decirElPaso` en `game.ts`.
 */
export function esLaCotaDeLaPista(clave: string | undefined): boolean {
  return !!clave && /^vuelo\.paso\.cota(?:AlMar|EnAlto)\b/.test(clave);
}

/**
 * **Lo que explica la instructora y sigue siendo verdad un rato** (H201): lo
 * que acaba de sonar —el «autopilot disconnect» de la máquina, el «climb to»
 * o el relevo de la torre—, un consejo de la bajada mientras dure lo que
 * corrige, y un dato que dura su situación —los pedales en tierra, el gas que
 * ahora es tuyo, el inicio de la aproximación—. Espera lo que haga falta, sin
 * pisar a nadie, y lo retira quien sabe que dejó de ser verdad: ver
 * `yaNoEsVerdad`, que lo dice para cada una.
 *
 * Tenían los cuatro segundos de un aviso, y cada una se pide justo cuando
 * habla otro, porque explica lo que otro acaba de decir: la explicación del
 * «autopilot disconnect» se pide al acabar la máquina, en la final, con la
 * torre dando la pista y su viento; la de la subida, con el «climb to»; los
 * pedales, con la matrícula sonando al empezar a rodar. Caducaban esperando
 * en casi todas las trazas de la semana —«vuelo.pilotoSuelto», en cinco
 * vuelos; «tutor.pedales», en seis del JAZ 20 en Tenerife Norte, a los
 * 6,2 s—, y lo que se pide una vez por vuelo se daba por explicado sin
 * sonar. Es lo que la H200 arregló en los pasos de la cadena, en las demás.
 *
 * No todo: lo que es de un instante sigue con su reloj. «¡Eso es!» dicho diez
 * segundos tarde ya no felicita nada, y «bajá los flaps» de la banda de
 * velocidad no lleva cuenta de si sigue haciendo falta.
 */
export function valeMientrasSeaVerdad(clave: string | undefined): boolean {
  return !!clave && (MIENTRAS_SEA_VERDAD.test(clave) || esUnaColacion(clave));
}

/**
 * **La colación de quien vuela** (H203): lo que contesta a la torre cuando le
 * da la ruta y el código, un relevo, la bajada o la aproximación. Es la
 * respuesta obligatoria a lo que da la torre, y si no suena la torre habla
 * sola y no se aprende que se contesta.
 *
 * No sonaba nunca. Se pide en el mismo fotograma que la frase de la torre que
 * colaciona, y tenía el reloj de un aviso, cuatro segundos contados desde ahí;
 * y lo que dura la torre ya pasa de cuatro: de Lanzarote a Fuerteventura con el
 * JAZ 60, la ruta y su código 8,1 s, un relevo de 7,8 a 9, la bajada 10,4 y la
 * aproximación 9,1. En las dos medidas de ese vuelo con todas las voces
 * volcadas, cero de cinco: caducaban al acabar la torre, o antes de que
 * empezara si la torre esperaba detrás de otra. A tiempo real igual, que la voz
 * de la torre dura lo mismo.
 *
 * Así que es de las que valen mientras sean verdad, con una regla más: va
 * **detrás de lo que colaciona** (`LO_QUE_COLACIONA`). No suena mientras su
 * frase de la torre espera turno, se cae con ella si ella se cae, y no se pide
 * si la torre no la ha dicho ni la va a decir: una colación de algo que no se
 * oyó es contestarle a nadie. No ocupa plaza en la cola —es el final del
 * intercambio que ya ocupa la de la torre—, así que no echa a nadie. Lo que
 * la retira está en `yaNoEsVerdad`.
 */
export function esUnaColacion(clave: string | undefined): boolean {
  return !!clave && frase(clave) in LO_QUE_COLACIONA;
}

/**
 * **Qué frase de la torre colaciona cada colación.** Las claves de la torre
 * van con su habla delante (`torre.canario.clearedTo`), y el relevo se dice de
 * dos formas: con el distintivo de su AIP (`torre.relevo`) o con la pieza de
 * siempre (`torre.contactTma`, `torre.contactTower`…). Ver
 * `comoSeDiceElRelevo` en `flight/relevo-de-frecuencia.ts`; la prueba de la
 * boca las pasa todas por aquí.
 */
const LO_QUE_COLACIONA: Readonly<Record<string, RegExp>> = {
  "piloto.colacionAutorizacion": /^torre\.(?:[a-z]+\.)?clearedTo(?:[~@]|$)/,
  "piloto.colacion": /^torre\.(?:[a-z]+\.)?(?:relevo|contact[A-Z][a-zA-Z]*)(?:[~@]|$)/,
  "piloto.colacionBajada": /^torre\.(?:[a-z]+\.)?descendTo(?:[~@]|$)/,
  "piloto.colacionAproximacion": /^torre\.(?:[a-z]+\.)?clearedApproach(?:[~@]|$)/,
};

/** Si `torre` es la frase que colaciona `colacion`. Ver `esUnaColacion`. */
export function colacionaA(colacion: string | undefined, torre: string | null | undefined): boolean {
  if (!colacion || !torre) return false;
  return LO_QUE_COLACIONA[frase(colacion)]?.test(torre) ?? false;
}

/** Por qué se cae una colación que no tiene a quién contestar. Ver `esUnaColacion`. */
export const SIN_LO_QUE_COLACIONA = "no sonó lo que colaciona";

/**
 * **Lo que explica la instructora de una autorización de la torre** (H205):
 * el QNH de la bajada, la radio de hablar después del relevo y la altura que
 * da la torre. Va detrás de lo que explica, como la colación: no suena
 * mientras su frase de la torre espera turno, y si esa frase se cae, se cae
 * con ella, con el motivo «no sonó lo que explica» y el de la torre entre
 * paréntesis.
 *
 * De Lanzarote a Fuerteventura con el JAZ 60 a ×4, la bajada de la torre se
 * echó de una cola llena y la instructora contó a los siete segundos el QNH
 * de esa bajada, que nadie había oído. Contar algo que no sonó es explicarle
 * a quien juega una cosa que no le ha pasado.
 *
 * A diferencia de la colación, sí se pide sin su frase de la torre: si la
 * torre no tiene voz, la autorización está escrita en la tira y en los
 * instrumentos, y eso es lo que se explica. Ver `explicaA`.
 */
export function explicaUnaAutorizacion(clave: string | undefined): boolean {
  return !!clave && frase(clave) in LO_QUE_EXPLICA;
}

const LA_ALTURA = /^torre\.(?:[a-z]+\.)?(?:subir|climbTo)(?:[~@]|$)/;

/** Qué frase de la torre explica cada explicación. Ver `explicaUnaAutorizacion`. */
const LO_QUE_EXPLICA: Readonly<Record<string, RegExp>> = {
  "vuelo.radio.bajadaConQnh": /^torre\.(?:[a-z]+\.)?descendTo(?:[~@]|$)/,
  "vuelo.radio.comCambiada": /^torre\.(?:[a-z]+\.)?(?:relevo|contact[A-Z][a-zA-Z]*)(?:[~@]|$)/,
  "vuelo.alturaDeLaTorre": LA_ALTURA,
  "vuelo.alturaDeLaTorreRaya": LA_ALTURA,
  "vuelo.alturaDeLaTorreYMarca": LA_ALTURA,
  "vuelo.alturaDeLaTorreRayaYMarca": LA_ALTURA,
  "vuelo.otraAlturaDeLaTorre": LA_ALTURA,
  /*
   * Y lo que va con ella cuando la pone otro (H232): el anuncio del primer
   * oficial, «flight level one one zero set», y abajo el porqué de
   * comprobarla. Detrás de la altura que se oyó, o de nada si no se oyó. Ver
   * `flight/cruce-de-la-ventanilla.ts`.
   */
  "cabina.altitudSet": LA_ALTURA,
  "vuelo.cruce.comprobala": LA_ALTURA,
};

/** Si `torre` es la frase de la torre que explica `explicacion`. Ver `explicaUnaAutorizacion`. */
export function explicaA(explicacion: string | undefined, torre: string | null | undefined): boolean {
  if (!explicacion || !torre) return false;
  return LO_QUE_EXPLICA[frase(explicacion)]?.test(torre) ?? false;
}

/** Por qué se cae una explicación cuya autorización no sonó. Ver `explicaUnaAutorizacion`. */
export const SIN_LO_QUE_EXPLICA = "no sonó lo que explica";

/**
 * Si `clave` va detrás de la frase de la torre `torre`: la colación de lo que
 * colaciona y la explicación de lo que explica. Ver `esUnaColacion` y
 * `explicaUnaAutorizacion`.
 */
export function vaDetrasDe(clave: string | undefined, torre: string | null | undefined): boolean {
  return colacionaA(clave, torre) || explicaA(clave, torre);
}

const MIENTRAS_SEA_VERDAD =
  /^(?:torre\.(?:[a-z]+\.)?(?:subir|climbTo|descendTo|clearedApproach|relevo|contact[A-Z][a-zA-Z]*)|vuelo\.(?:pilotoSuelto|automaticoParaAterrizar|alturaDeLaTorre(?:Raya)?(?:YMarca)?|otraAlturaDeLaTorre|radio\.(?:comCambiada|bajadaConQnh)|altitudDeTransicion|inicioDeLaAproximacion|paso\.gasTuyo(?:\.sinVer)?|consejo\.\w+|modo\.flch(?:Sube|Baja)(?:\.sinVer)?|cruce\.comprobala)|cabina\.(?:altitudSet|clearedTo)|tutor\.pedales)(?:[~@]|$)/;

/** Lo de antes de la arroba y la variante: la frase, sin sus piezas. */
function frase(clave: string): string {
  return clave.replace(/[~@].*$/, "");
}

/**
 * **Lo que pasa ahora**, lo justo para saber si una de `valeMientrasSeaVerdad`
 * sigue siéndolo. Lo pone `game.ts` en cada fotograma; los sucesos —una
 * altura nueva de la torre, el paso de bajar, el relevo, la frustrada— se
 * pasan cuando ocurren.
 */
export interface LoQuePasa {
  readonly enTierra: boolean;
  /** El piloto automático puesto. */
  readonly automatico: boolean;
  /** El gas de la final lo lleva el avión. Ver `gasDeLaFinal` en `game.ts`. */
  readonly gasDelAvion: boolean;
  /** La fase del vuelo. */
  readonly fase: string;
  /**
   * El consejo de la bajada que se dijo sigue esperando lo que pidió: ni
   * arreglado ni el avión ya corrigiéndolo. Ver `pendiente` en
   * `flight/consejo-de-la-bajada.ts`.
   */
  readonly consejoPendiente: boolean;
  /**
   * Si la velocidad la lleva el morro con el empuje fijo, y hacia dónde va:
   * `FLCH SPD` con `THR` o con `IDLE`. `null` si no. Ver
   * `flight/quien-lleva-la-velocidad.ts`.
   */
  readonly velocidadConElMorro?: "sube" | "baja" | null;
  /**
   * Si la ventanilla que puso otro sigue esperando que quien juega la
   * compruebe (H232). `undefined` si no se sabe. Ver
   * `flight/cruce-de-la-ventanilla.ts`.
   */
  readonly ventanillaPorComprobar?: boolean;
  /** Y lo que acaba de pasar, si es un suceso. */
  readonly suceso?: "frustrada" | "otraAltura" | "bajar" | "relevo";
}

/**
 * **Si una de las que valen mientras sean verdad ya no lo es** (H201). Una
 * regla por frase, escrita con su porqué, en un solo sitio:
 *
 * - **El automático que se soltó**: hasta volver a ponerlo o tocar. El de
 *   «para aterrizar a mano», también al irse al aire.
 * - **La altura que dio la torre**: hasta que da otra, hasta empezar a bajar
 *   o hasta tocar. Dice «subimos hasta ahí». Y lo mismo lo que dice de ella
 *   quien la pone (H232): el anuncio del primer oficial, su recordatorio y el
 *   porqué de comprobarla.
 * - **El relevo**: hasta el relevo siguiente, también en tierra. **El QNH de
 *   la bajada y la altitud de transición**: hasta tocar.
 * - **El inicio de la aproximación**: hasta la final, la frustrada o tocar.
 * - **Los pedales**: «en tierra, con ellos se dobla»; en el aire, ya no.
 * - **El gas que ahora es tuyo**: hasta que vuelva a llevarlo el avión, la
 *   frustrada o tocar.
 * - **La velocidad que pasa al morro** (H207): mientras el automático siga
 *   cambiando de nivel con el empuje fijo, hacia el mismo lado.
 * - **Un consejo de la bajada**: mientras el consejero siga esperando lo que
 *   pidió, en el aire y sin irse al aire. Si se arregló, o el avión ya lo
 *   está corrigiendo, o el consejero pasó a otro, decirlo es contar el
 *   pasado. Lo sabe el consejero, no un reloj.
 * - **La colación de quien vuela** (H203): la del relevo, hasta el relevo
 *   siguiente; la de la ruta, hasta irse al aire; la de la bajada y la de la
 *   aproximación, hasta tocar o la frustrada. Y además se cae con su frase de
 *   la torre: ver `esUnaColacion`.
 * - **Lo que la torre te da en vuelo** (H205): el relevo, hasta el relevo
 *   siguiente; la bajada y la aproximación, hasta la final, la frustrada o
 *   tocar; la altura, como lo que explica de ella la instructora. Ver
 *   `teLoDaEnVuelo` en `audio/torre.ts`. Y lo que explica la instructora de
 *   una de ellas se cae con ella: ver `explicaUnaAutorizacion`.
 */
export function yaNoEsVerdad(clave: string | undefined, s: LoQuePasa): boolean {
  if (!clave || !valeMientrasSeaVerdad(clave)) return false;
  const f = frase(clave);
  /*
   * **La colación** (H203). La del relevo, hasta el relevo siguiente, que
   * también pasa en tierra; la de la ruta y su código, hasta irse al aire, que
   * es de antes de rodar como lo que colaciona (`esDeAntesDeRodar` en
   * `audio/torre.ts`); la de la bajada y la de la aproximación, hasta tocar o
   * irse al aire. Y cualquiera, hasta que la torre dé otra de su clase: ver
   * `pedir`.
   */
  /*
   * **Lo que la torre te da en vuelo** (H205). El relevo, hasta el relevo
   * siguiente, que también pasa en tierra; la bajada y la aproximación, hasta
   * la final, la frustrada o tocar; la altura, con lo que explica la
   * instructora, abajo. Y cualquiera, hasta que la torre dé otra de su clase:
   * ver `pedir`.
   */
  const clase = claseEnVuelo(f);
  if (clase === "relevo") return s.suceso === "relevo";
  if (clase === "descendTo" || clase === "clearedApproach")
    return s.enTierra || s.suceso === "frustrada" || s.fase === "final";
  if (f === "piloto.colacion") return s.suceso === "relevo";
  if (f === "piloto.colacionAutorizacion") return !s.enTierra;
  if (esUnaColacion(f)) return s.enTierra || s.suceso === "frustrada";
  if (f === "tutor.pedales") return !s.enTierra;
  /*
   * El relevo puede pasar en tierra —de rodadura a torre, antes de entrar—,
   * así que tocar no lo retira: lo deja atrás el relevo siguiente.
   */
  if (f === "vuelo.radio.comCambiada") return s.suceso === "relevo";
  if (s.enTierra) return true;
  switch (f) {
    case "vuelo.pilotoSuelto":
      return s.automatico;
    case "vuelo.automaticoParaAterrizar":
      return s.automatico || s.suceso === "frustrada";
    case "vuelo.radio.bajadaConQnh":
    case "vuelo.altitudDeTransicion":
      return false;
    case "vuelo.inicioDeLaAproximacion":
      return s.fase === "final" || s.suceso === "frustrada";
    case "vuelo.paso.gasTuyo":
    case "vuelo.paso.gasTuyo.sinVer":
      return s.gasDelAvion || s.suceso === "frustrada";
    /*
     * **El cambio de modo** (H207): «la velocidad la lleva la nariz» vale
     * mientras el automático siga cambiando de nivel con el empuje fijo, y
     * hacia el mismo lado. Al capturar la altura, o dándose la vuelta, ya
     * cuenta otra cosa.
     */
    case "vuelo.modo.flchSube":
    case "vuelo.modo.flchSube.sinVer":
      return s.velocidadConElMorro !== "sube";
    case "vuelo.modo.flchBaja":
    case "vuelo.modo.flchBaja.sinVer":
      return s.velocidadConElMorro !== "baja";
  }
  if (f.startsWith("vuelo.consejo."))
    return !s.consejoPendiente || s.suceso === "frustrada";
  /*
   * **Y el porqué de comprobar la ventanilla, mientras esté por comprobar**
   * (H236). Va detrás de las dos capas de la torre y de lo que la instructora
   * cuenta de la altura con su velocidad: con sus grabaciones, unos veinte
   * segundos. En ese rato se puede tocar la ventanilla, que late, o girarla,
   * que es mirarla; y «tocá la ventanilla» dicho a quien ya la tocó es contar
   * el pasado. Lo sabe la ventanilla, no un reloj; y no contado, se cuenta en
   * el escalón siguiente (ver `contada` en `flight/cruce-de-la-ventanilla.ts`).
   */
  if (f === "vuelo.cruce.comprobala" && s.ventanillaPorComprobar === false) return true;
  /*
   * La altura que dio la torre: lo que dice la instructora, en sus cinco
   * frases, y la torre que la da, en sus dos capas —«suba a…» y «climb to»—.
   */
  return s.suceso === "otraAltura" || s.suceso === "bajar" || s.fase === "final";
}

/** Las claves de la tarjeta del tractor. Ver `esLaTarjetaDelTractor`. */
const DEL_TRACTOR = /^vuelo\.remolque(?:Baliza|Arranca|HaciaDelante|DeEspaldas)?(?:~\d+)?$/;

/**
 * **La instructora contando la fase en la que se entra**: «estás en final,
 * seguí los aros». Aguanta lo que dura la fase, no un reloj.
 *
 * Tenía los cuatro segundos de un aviso, y al entrar en final la torre te da
 * la pista en ese mismo instante —la lámpara y, de Taguató para arriba, su
 * fraseología con el viento—: la fase esperaba detrás y caducaba sin sonar.
 * Camino de Tenerife Sur con el JAZ 90, «vuelo.final: caducó esperando». Lo
 * que dice sigue siendo verdad mientras dure la fase, así que espera lo que
 * haga falta y se dice cuando la torre acaba; y al cambiar de fase la retira
 * quien la pidió, que es quien sabe que ya no vale. Ver `anunciarLaFase` en
 * `game.ts`.
 *
 * Y la tarjeta del tractor, que va en vez de la de la fase: ver
 * `esLaTarjetaDelTractor`.
 */
export function anunciaLaFase(clave: string | undefined): boolean {
  return !!clave && (DE_LA_FASE.has(clave.replace(/~\d+$/, "")) || esLaTarjetaDelTractor(clave));
}

/**
 * **La tarjeta del tractor** (H214): la baliza, pedirlo, «nos lleva para
 * atrás, arrancá los motores», y en la GA 2 de Los Rodeos, hacia delante a la
 * calle y de espaldas a su puesto. Va en vez de la de la fase con el tractor
 * enganchado y su voz se pide igual (`tarjetaDelRemolque` en `game.ts`), así
 * que vale lo mismo: mientras sea esa la tarjeta, sin reloj. La retira el
 * juego cuando la tarjeta cambia (`retirarLaVozDelTractorQueYaNoSeVe`).
 *
 * Tenían los cuatro segundos de un aviso, porque sus claves no salen de las
 * tablas del guion, y se caían detrás de la torre: llegando a la GA 2 con el
 * JAZ 20, «vuelo.remolqueDeEspaldas» detrás del «cleared for take-off» de otro
 * avión (dos veces, el 06-12 y el 08-12); saliendo de Los Rodeos con el
 * JAZ 90, «vuelo.remolque» detrás del destino de la torre, y
 * «vuelo.remolqueArranca» detrás del destino y la ruta, 11,5 s esperando.
 */
export function esLaTarjetaDelTractor(clave: string | undefined): boolean {
  return !!clave && DEL_TRACTOR.test(clave);
}

/**
 * Si `clave` es la voz de una tarjeta del tractor que ya no va: `laQueVa` es la
 * clave de la tarjeta del tractor de ahora, o `null` si no hay ninguna. Ver
 * `esLaTarjetaDelTractor`.
 */
export function yaNoVaLaTarjetaDelTractor(clave: string | undefined, laQueVa: string | null): boolean {
  return esLaTarjetaDelTractor(clave) && clave!.replace(/~\d+$/, "") !== laQueVa;
}

/**
 * Las claves con que se cuenta cada fase, en los tres guiones —torre, AFIS y
 * sin torre—, y las dos del vuelo que cambian según a dónde se vaya. Salen de
 * las tablas de `flight/vuelo.ts`, no de una lista escrita aquí.
 */
const DE_LA_FASE: ReadonlySet<string> = (() => {
  const claves = new Set<string>([
    "vuelo.enVueloAterrizando",
    "vuelo.enVueloDestino",
  ]);
  for (const fase of Object.keys(GUION) as Fase[]) {
    claves.add(GUION[fase].clave);
    claves.add(guionAfis(fase).clave);
    for (const conBici of [true, false])
      for (const enCasa of [true, false])
        claves.add(guionSinTorre(fase, conBici, enCasa).clave);
  }
  /*
   * Y las mismas con «los motores», en los aviones de más de uno: «Arrancá
   * los motores» cuenta la fase igual que «Arrancá el motor». Sin ellas en la
   * lista caducaban a los segundos de un aviso y no las retiraba el cambio de
   * fase. El sufijo es el de `CON_VARIOS` en `i18n/motores.ts`; aquí va
   * escrito para no traer los diccionarios a la boca.
   */
  for (const k of [...claves]) claves.add(`${k}.varios`);
  return claves;
})();

/**
 * **Por dónde se sale, contado antes de entrar**: la oferta de la torre de
 * salir desde la intersección y lo que le sigue —la pista que queda, o
 * remontar— y lo que cuenta la instructora en los peldaños de abajo. Rodando
 * hacia el punto de espera desde H29m, en la roja si rodando no calló la
 * frecuencia, y remontar con la verde. Ver `contarPorDondeSeSale` en
 * `game.ts`.
 *
 * Espera lo que haga falta y lo retira el juego al empezar la carrera, que es
 * cuando deja de ser verdad. Con los doce segundos de una orden no sonaba
 * nunca: se pedía con la autorización de despegar, detrás de la verde en
 * castellano y del «cleared for take-off» con su viento, dieciocho segundos
 * de boca. En Los Rodeos con el JAZ 90 en Taguató, «torre.canario.ofreceInterseccion:
 * caducó esperando» en las tres tiradas de H29d, y detrás sonaba «TORA runway
 * one two, from intersection Echo two», la respuesta a una pregunta que nadie
 * había oído. Y «vuelo.desdeLaInterseccion», con los cuatro de un aviso,
 * también se caía siempre detrás de la verde.
 *
 * **Solo lo tuyo**: «backtrack» es también lo que oye otro avión de la
 * frecuencia que remonta, y eso va en `baja` y caduca como la charla. Ver
 * `AL_QUE_REMONTA` en `audio/torre.ts`.
 */
export function cuentaPorDondeSeSale(
  clave: string | undefined,
  urgencia: Urgencia = "normal",
): boolean {
  return (
    !!clave &&
    urgencia !== "baja" &&
    (/^vuelo\.(?:desdeLaInterseccion|remontar(?:UnTrecho)?)(?:\.[a-z]+)?(?:~\d+)?$/.test(clave) ||
      /^torre\.(?:[a-z]+\.)?(?:ofreceInterseccion|tora|backtrack)(?:\.[LCR])?(?:@|$)/.test(clave))
  );
}

/**
 * **La instructora contando por qué no se entra por esa punta**, que también
 * aguanta lo que la orden a la que acompaña.
 *
 * Es el mismo caso que `explicaLaEspera`: se pide justo detrás de la orden de
 * la torre —la lámpara y, de Taguató para arriba, «go around, runway in use»,
 * que es una receta de ocho piezas—, y con los cuatro segundos de un aviso
 * caducaba siempre esperando. Medido en el banco de la otra cabecera: en
 * Taguató la orden sonaba y el porqué, el viento, no se oía nunca. Ver
 * `flight/la-otra-cabecera.ts`.
 *
 * **Y la felicitación de irse al aire, que llega justo detrás.** Se sube
 * cuarenta metros en unos segundos, y para entonces la orden y su porqué
 * todavía están sonando: con el reloj corto caducaba, y la frustrada se
 * obedecía en silencio. Renunciar es ganar, y se dice.
 *
 * **Y el porqué de la pista ocupada**, por lo mismo: va detrás del «motor y
 * al aire» de la torre, que corta y dura lo suyo. Llegando a Gando con un
 * avión en la pista, la orden sonaba y «Pista ocupada. Subí y volvé por el
 * circuito» caducaba esperando: en Guyrami se quedaba sin el porqué.
 */
export function explicaLaOtraPunta(clave: string | undefined): boolean {
  return (
    !!clave &&
    /^vuelo\.(?:laOtraPunta|alAireOtraPunta|alAireVientoDeCola|frustrada|mandanFrustrar)(?:~\d+)?$/.test(
      clave,
    )
  );
}

/**
 * **Lo que le suelta la pista a otro**, dicho en la frecuencia: su «pista
 * libre», su «cleared for take-off», su «go around». Va en `baja`, que es
 * como va todo lo de los demás.
 *
 * ## Y esto no se tira nunca
 *
 * La frecuencia da por hecho lo que pide decir en cuanto lo pide: al pedir
 * «pista libre», la pista queda libre para ella, y la torre ya te la puede
 * dar. Y esta boca tira frases —caducan a los cuatro segundos, se caen de la
 * cola, las barre un aviso urgente—, así que lo que se oía podía ser esto,
 * medido en Pettirossi con el volcado de voces:
 *
 *     171,6 s  torre.clearedLand  a ZP-CHH
 *     248,0 s  otro.pistaLibre    de ZP-CHH: caducó esperando
 *     254,2 s  torre.clearedLand  a ti
 *
 * O sea, la torre dándole la misma pista a dos, de viva voz: «cleared to
 * land» a otro, nunca anulado, y después el tuyo. Lo que pasó y lo que se oyó
 * dejaron de ser lo mismo por una frase que se cayó.
 *
 * Una frase que suelta la pista **sigue siendo verdad** hasta que suena —la
 * pista sigue libre, el otro sigue despegando—, así que no caduca, no se cae
 * de la cola y no la barre nada. Y lo tuyo espera a que suene: ver
 * `esperaAlguna` y `paso` en `flight/turno-de-pista.ts`.
 */
export function sueltaLaPista(
  clave: string | undefined,
  urgencia: string,
): boolean {
  return !!clave && urgencia === "baja" && SUELTA_LA_PISTA.test(clave);
}

const SUELTA_LA_PISTA =
  /^(?:otro\.(?:[a-z]+\.)?pistaLibre|torre\.(?:[a-z]+\.)?(?:clearedTakeoff|goAround)(?:\.[LCR])?)(?:@|$)/;

/**
 * **La instructora contando por qué se espera en la roja**, que aguanta lo
 * que la orden a la que acompaña.
 *
 * No describe un instante, describe la roja: sigue siendo verdad mientras la
 * luz no cambie, y al cambiar se retira —ver `alCambiarLaLuz` en
 * `flight/turno-de-pista.ts`—. Con el reloj de los avisos no se oía nunca: se
 * pide al encenderse la roja, justo detrás de la propia orden de la torre, y
 * en Pettirossi caducaba mientras sonaban la orden y el «final» del que
 * venía. La espera de tres minutos volvía a quedarse sin explicar.
 *
 * **Y los dos porqués que llegaron después, la fila y la estela**, que son
 * de la roja igual que éstos. Se quedaron con el reloj de un aviso y les
 * pasaba lo mismo, con una vuelta más: detrás de la roja y del «número dos
 * para la salida» caducaban siempre, y al no oírse se volvían a pedir con
 * su número delante. En el banco de Los Rodeos con el JAZ 90 y Guyrami la
 * torre dijo «número dos» tres veces y la instructora no contó nunca por qué
 * se esperaba. Ver `vigilarQueSeOyoElPorque` en `game.ts`.
 */
export function explicaLaEspera(clave: string | undefined): boolean {
  return (
    !!clave &&
    /^vuelo\.(?:esperaQue(?:Aterrice|Despegue)|esperaTurnoDeSalida|esperaLaEstela)(?:~\d+)?$/.test(
      clave,
    )
  );
}

/**
 * Cuántas frases pueden esperar turno a la vez.
 *
 * Tres. Había **una**, y entre dos de igual peso ganaba la última: en una
 * carrera de despegue, Vr le quitaba el sitio a V1 y salía una de las dos sin
 * que se supiera cuál. Medido en el banco, el detector dispara las dos y de la
 * boca no sale ninguna.
 *
 * Y tres se quedaron cortas en cuanto la torre habló de verdad. Un cambio de
 * la lámpara son **dos frases** —lo que hay que hacer, y cómo se llama eso en
 * una radio— así que dos cambios seguidos son cuatro, y en una salida los dos
 * cambios van pegados: esperá, y treinta segundos después autorizado. Con tres
 * plazas la cuarta se echaba a sí misma, y la que se caía era siempre la
 * última: **el «cleared for take-off» no se oyó en Guaraní en ningún vuelo**.
 * La cola tiene que poder sostener un intercambio entero.
 *
 * Cuatro siguen siendo las que caben en el hueco que deja una frase antes de
 * que la siguiente deje de describir lo que pasa —para eso está `CADUCA`, que
 * sigue tirando a los cuatro segundos todo lo que no sea una autorización— y
 * bastante menos de las que harían falta para que esto sonara a parrafada.
 */
const PLAZAS_DE_ESPERA = 4;

/** Lo que espera en la cola, lo justo para saber si se puede echar. */
interface QuienEspera {
  readonly clave?: string;
  readonly urgencia: Urgencia;
  readonly lista?: () => boolean;
}

/**
 * **Si ocupa una de las `PLAZAS_DE_ESPERA`.** Lo que espera a su voz no ocupa
 * plaza: todavía no compite por hablar.
 *
 * Ni la llamada de cabina (H29j): es el principio de un anuncio que ya ocupa
 * la suya al pedir la voz, y un tono de segundo y medio. Contándola, en la
 * verde echaba de la cola lo de la instructora. Ver `pedirLaLlamada`.
 *
 * Ni la colación (H203): es el final del intercambio que ya ocupa la plaza de
 * su frase de la torre, y pidiéndose detrás echaba de la cola a quien
 * esperaba. Ver `esUnaColacion`.
 */
function ocupaPlaza(c: QuienEspera): boolean {
  return !c.lista && !esUnaLlamada(c.clave) && !esUnaColacion(c.clave);
}

/**
 * **Por qué no se echa esta de una cola llena**, o `null` si se puede echar.
 * Las razones en un solo sitio: con ellas elige `encolar` a quién echa, y
 * `echadas` apunta lo que había en la cola (H213).
 */
function porQueNoSeEcha(a: QuienEspera): string | null {
  if (a.lista) return "espera su voz";
  // Y lo que suelta la pista: si no queda otra, la cola crece una plaza. Ver `sueltaLaPista`.
  if (sueltaLaPista(a.clave, a.urgencia)) return "suelta la pista";
  // Ni lo que la torre te da o te manda: ver `noSePierde`.
  if (noSePierde(a.clave, a.urgencia)) return "no se pierde";
  /*
   * **Ni un anuncio de la megafonía**, por lo mismo que no lo barre un
   * urgente: no describe un instante, y lo tira su propio reloj si espera
   * demasiado. Con el peso más bajo de lo que se dice, era siempre el que
   * sobraba: aterrizando en Los Rodeos con el JAZ 90, la fase de aterrizado,
   * la de salir de la pista y los flaps llenaban la cola y «comandante.llegada:
   * no cabía en la cola» — Jazlyn sin despedida. Va de uno en uno —ver
   * `megafoniaHablando` en `game.ts`—, así que la cola crece como mucho en uno.
   */
  if (esperaComoLaMegafonia(a.clave)) return "megafonía";
  /*
   * **Ni lo que cierra el vuelo**: el señalero, apagar el motor, «¡vuelo
   * terminado!», la lista de después del aterrizaje, el «bien hecho» de un
   * ejercicio. Pasan pegados al final, y con la cola llena se caía el último
   * que llegaba —«vuelo.apagado: no cabía en la cola»—. Lo que se cae es lo que
   * menos importa: lo de los demás, y de lo de la instructora, lo que explica
   * un mando. Ver `turnos.ts`.
   */
  if (cierraElVuelo(a.clave)) return "cierra el vuelo";
  /*
   * **Ni lo que cuenta un paso de un ejercicio**: ya no caduca esperando —ver
   * `valeHastaElPasoSiguiente`—, y tampoco lo echa de la cola un comentario del
   * vuelo. En el regreso pesado, con las frases grabadas, la presentación aún
   * sonaba al despegar y «en vuelo» y los flaps llenaban la cola: el aviso del
   * pasajero, que llegaba el último con el mismo peso, se caía tres veces
   * seguidas —«ejercicio.pesado.malestar: no cabía en la cola»— y el ejercicio
   * se quedaba sin su porqué (06-12-2026, el banco de la ronda de las tandas 78
   * a 82). Cada ejercicio dice sus pasos de uno en uno —ver `FrasesEnFila`—,
   * así que la cola crece como mucho en uno.
   */
  if (valeHastaElPasoSiguiente(a.clave)) return "paso de un ejercicio";
  /*
   * Ni lo de un paso de la cadena, por lo mismo: ver `esUnPasoDeLaCadena`. Y el
   * «empezamos a bajar» que dice el paso de bajar cuando la marca no se ve, que
   * tampoco caduca desde el 154 y un comentario lo echaba: a ×4,
   * «vuelo.paso.bajarConAutomatico: no cabía en la cola» (H200).
   */
  if (esUnPasoDeLaCadena(a.clave) || anunciaElPuntoDeDescenso(a.clave)) return "paso de la cadena";
  /*
   * Ni lo que vale mientras sea verdad, por lo mismo (H201). Cada una espera de
   * una en una —un consejo nuevo retira el anterior, una altura nueva la de
   * antes—, así que la cola crece poco. Menos los pedales, que son una lección
   * y no lo que pasa ahora: en una cola llena es lo primero suyo que se cae, a
   * propósito. Ver `explicaUnMando`.
   */
  if (valeMientrasSeaVerdad(a.clave) && !explicaUnMando(a.clave)) return "vale mientras sea verdad";
  /*
   * **Ni la información de tráfico que te dan a ti** (H213): es seguridad, y
   * vale mientras el otro siga ahí. Desde que dejó de caducar era lo único
   * que se podía echar de una cola llena de lo que ya no se echa, y quien la
   * pide la vuelve a pedir en el paso siguiente si se cae: en la final de
   * Fuerteventura con el JAZ 60 a ×4 se echó en cada fotograma durante tres
   * segundos —ciento ochenta descartes, que llenaron la lista— y el rombo
   * lleno se quedó sin una palabra. Va de una en una —ver `pendiente` en
   * `flight/informacion-de-trafico.ts`—, así que la cola crece como mucho en
   * una. Lo que la retira es que deje de ser verdad: ver `revisar`.
   */
  if (esLaInformacionDeTrafico(a.clave) && a.urgencia !== "baja") return "información de tráfico";
  return null;
}

/*
 * **Aquí vivía la cuenta de la toma, y ya no.** Había una regla para que sus
 * números se sustituyeran en la cola en vez de esperar, y no bastaba: aun
 * sustituyéndose, el número esperaba detrás de la torre y salía tarde —«un
 * buen rato después me dice 100 sin que cuadre»—. La cuenta es de una caja
 * del avión y no pide turno: tiene su propia vía en `audio/maquina.ts`, y a
 * esta boca solo llegan personas.
 */

/**
 * El silencio entre una frase y la siguiente, ms.
 *
 * Ocho décimas. Es lo que separa dos frases de una parrafada, y es también lo
 * que hace que la segunda se entienda como **otra cosa** y no como el final de
 * la primera: «tirá para arriba» pegado a «muy bien, estás en el aire» no
 * suena a dos momentos del despegue, suena a un locutor leyendo.
 */
export const SILENCIO = 800;

/**
 * Cuánto tarda una frase en poder repetirse, ms.
 *
 * Veinticinco segundos. Eran diez, y diez es poco para lo que se dice mientras
 * se rueda: el trayecto del puesto a la cabecera son dos minutos, y con diez
 * segundos «seguí la raya verde» cabía doce veces.
 *
 * No vale para lo urgente —el suelo, la pista ocupada—, que se repite todas las
 * veces que haga falta mientras el peligro siga ahí.
 */
export const NO_REPETIR = 25000;

/**
 * Y cuánto dura la contradicción entre dos frases que riñen, ms.
 *
 * Diez segundos: lo que dura la situación de la que hablaban las dos.
 */
export const RIÑEN = 10000;

/**
 * Lo que habla, visto desde aquí.
 *
 * Recibe `listo` y tiene que llamarlo cuando la frase termine o se corte. Es
 * todo lo que la boca necesita saber, y por eso esto se puede probar sin
 * navegador: quien habla es una función que avisa cuando acaba.
 */
/**
 * Lo que hace hablar a alguien, y **cómo se le hace callar**.
 *
 * Devuelve la forma de cortar lo que acaba de empezar a decir, o nada si no
 * hay nada que cortar. Eso segundo es lo que faltaba y es todo el fallo del
 * camarote: la boca daba la palabra al siguiente **sin decirle al anterior que
 * se callara**.
 *
 * Y no se veía leyendo una boca sola, porque cada una sí se calla a sí misma
 * antes de empezar. El problema es que en este juego hay cuatro —el
 * instructor, la torre, el otro avión y la comandante—, cada una con su propio
 * audio sonando: cuando la torre cortaba a la comandante, la torre se callaba
 * a sí misma (que no estaba diciendo nada) y la comandante seguía hablando.
 * Al despegar coinciden las cuatro, y lo que se oye es exactamente eso: «como
 * el camarote de los Hermanos Marx, pero en versión aeronave».
 */
export type Hablar = (
  /**
   * Avisa de que acabó. Con `noSono`, que le tocó y no tenía con qué sonar:
   * ver `noHablo`.
   */
  listo: (noSono?: boolean) => void,
) => (() => void) | void;

/**
 * Lo que una frase puede pedir además de la palabra. Todo opcional.
 */
export interface AlPedir {
  /**
   * **Si su voz ya puede sonar**: la grabación bajada y el audio
   * desbloqueado. Mientras diga que no, la frase espera en la cola —se ve
   * esperando, se puede retirar— pero no le toca, y no cuenta para su
   * caducidad: el reloj de lo que aguanta empieza cuando está lista. Ver
   * `estaLista` en `audio/instructor-grabado.ts`.
   */
  readonly lista?: () => boolean;
  /** Y hasta cuánto se le espera, ms. Pasado eso, le toca como esté. */
  readonly tope?: number;
  /**
   * **Y si se cae sin sonar**, por qué: caducó, no cabía, ya no era verdad…
   * Lo necesita quien da algo por dicho solo cuando suena —tu permiso para
   * aterrizar—. Ver `alSonarElPermiso` en `game.ts`.
   */
  readonly alCaer?: (porque: string) => void;
}

/**
 * Lo que puede pasar entre retirar una frase y pedirla otra vez dicha con lo
 * de ahora para que herede su turno, ms: lo que tarda en hacerse en el mismo
 * paso. Ver `retirar`.
 */
const EN_EL_ACTO = 50;

/** Por qué se cae lo que no es de quien tiene la boca reservada. Ver `reservar`. */
const RESERVADA = "la boca es de la escena";

/** Cada cuánto se mira si una frase que esperaba a su voz ya está lista, ms. */
const MIRAR_SI_ESTA_LISTA = 200;

/** El reloj, aparte para poder probar la caducidad sin esperar. */
export interface Reloj {
  ahora(): number;
  /** Corta lo que se esté diciendo. */
  cancelar(): void;
  /**
   * Hace algo dentro de un rato. Para el silencio entre frases.
   *
   * Va aquí y no con un `setTimeout` suelto por el mismo motivo que `ahora`:
   * así esto se prueba sin esperar ochocientos milisegundos por cada caso.
   */
  esperar?(ms: number, hacer: () => void): void;
}

/**
 * Los pares que no pueden ir seguidos porque dicen lo contrario.
 *
 * No es una lista de frases que suenan mal juntas: es una lista de **órdenes
 * incompatibles**. Si acabo de decirte que salgas de la pista porque viene
 * otro, no puedo pedirte a continuación que vayas más despacio — «o salgo de
 * la pista o me doy prisa para salir».
 *
 * Manda la primera: la que ya se dijo gana, y la otra se calla mientras dure la
 * situación. Ver `RIÑEN`.
 */
export const NO_A_LA_VEZ: readonly (readonly [string, string])[] = [
  ["vuelo.abandonando", "vuelo.despacio"],
  ["vuelo.abandonando", "vuelo.alto"],
  // Frenar y correr tampoco.
  ["vuelo.aterrizado", "vuelo.despacio"],
  // Y mandar subir de urgencia no casa con un elogio de vuelo tranquilo.
  ["vuelo.terrenoSube", "vuelo.enVuelo"],
  ["vuelo.mandanFrustrar", "vuelo.final"],
  /*
   * **Y un mismo suceso lo canta una sola voz.**
   *
   * Lo peor que se oye no es una frase de más: es **la misma cosa dicha dos
   * veces con registros opuestos**. La de terreno dice «subí» agobiada y, un
   * segundo después, el aro o el PAPI dicen «venís un poco bajo, subí suave»
   * tan tranquilos. Contado jugando: «eso no pega ni con pegamento».
   *
   * Manda la primera, que es la que sabe por qué. Las otras se callan mientras
   * dure la situación.
   */
  ["vuelo.terrenoSube", "vuelo.aroBajo"],
  ["vuelo.terrenoSube", "vuelo.papiBajo"],
  ["vuelo.terrenoBajo", "vuelo.aroBajo"],
  ["vuelo.terrenoBajo", "vuelo.papiBajo"],
  ["vuelo.terrenoDelante", "vuelo.aroBajo"],
  ["vuelo.terrenoDelante", "vuelo.papiBajo"],
  // Y en una frustrada, lo que hay que hacer es irse: que la senda diga que
  // venías bajo ya no describe nada.
  ["vuelo.mandanFrustrar", "vuelo.papiBajo"],
  ["vuelo.mandanFrustrar", "vuelo.aroBajo"],
  /*
   * **Y en la final, lento y rápido no van seguidos.** Entre los dos umbrales
   * hay casi treinta puntos de velocidad y un avión no los cruza en diez
   * segundos; si alguna vez sale uno detrás del otro es que algo mide mal, y
   * quien lo oye se queda sin saber qué hacer: «le meto gas y "bajás muy
   * rápido"». Manda el que se dijo primero. Ver `bandaDeVelocidad`.
   */
  ["vuelo.lentoYBajo", "vuelo.rapido"],
  ["vuelo.lentoYBajo", "vuelo.pediFlaps"],
  // Y bajar de golpe después de «metéle gas»: el gas ya es lo que lo corta, y
  // «levantá la nariz» encima es otra orden para lo mismo.
  ["vuelo.lentoYBajo", "vuelo.bajasRapido"],
  /*
   * **Y los consejos de la bajada, con su contrario.** Quien decide no darlos
   * seguidos sin que el avión haya respondido es el consejero —ver
   * `flight/consejo-de-la-bajada.ts`—; esto es la red de debajo, por si dos
   * llegan a la cola a la vez. Más gas contra menos gas o contra lo que frena,
   * y la nariz arriba contra la nariz abajo; con las grabadas que los dicen
   * mientras las nuevas no tienen voz.
   */
  ["vuelo.consejo.masGas", "vuelo.consejo.menosGas"],
  ["vuelo.consejo.masGas", "tutor.slow"],
  ["vuelo.lentoYBajo", "vuelo.consejo.menosGas"],
  ["vuelo.lentoYBajo", "tutor.slow"],
  ["vuelo.consejo.masGas", "vuelo.consejo.aerofrenos"],
  ["vuelo.consejo.masGas", "vuelo.pediFlaps"],
  ["vuelo.consejo.masGas", "vuelo.bajasRapido"],
  ["vuelo.consejo.masGas", "vuelo.consejo.narizArribaRitmo"],
  ["vuelo.consejo.masGas", "vuelo.consejo.narizArribaSuave"],
  ["vuelo.lentoYBajo", "vuelo.consejo.narizArribaRitmo"],
  ["vuelo.lentoYBajo", "vuelo.consejo.narizArribaSuave"],
  ["vuelo.consejo.narizArribaPapi", "vuelo.consejo.narizAbajoPapi"],
  ["vuelo.consejo.narizArribaApapi", "vuelo.consejo.narizAbajoApapi"],
  ["vuelo.consejo.narizArribaSenda", "vuelo.consejo.narizAbajoSenda"],
];

/**
 * **Lo que cambia la situación, y por eso no lo calla lo que se dijo antes.**
 *
 * En `NO_A_LA_VEZ` manda la primera, y con la orden de irse al aire eso solo
 * vale en un sentido: dada, detrás no suena «estás en final» ni «venís bajo».
 * Al revés no: la orden llega porque algo cambió —alguien entró en la pista—,
 * y un «final» de hace seis segundos no la hace mentira. En Gando, la torre
 * dijo «motor y al aire» y el porqué de la instructora se calló por reñir con
 * su propio «final».
 */
const CAMBIA_LA_SITUACION = /^vuelo\.mandanFrustrar(?:~\d+)?$/;

/** Con quién riñe esta clave, si riñe con alguien. */
function riñenCon(clave: string): readonly string[] {
  const otras: string[] = [];
  for (const [a, b] of NO_A_LA_VEZ) {
    if (a === clave) otras.push(b);
    if (b === clave) otras.push(a);
  }
  return otras;
}

export class Boca {
  private hablandoAhora: Urgencia | null = null;
  /**
   * Lo que espera turno. **Tres plazas, no una.**
   *
   * Había una sola, y entre dos de igual peso ganaba la última. En una carrera
   * de despegue eso se traduce en algo muy concreto: V1 llega, se pone a
   * esperar, y un segundo después **Vr le quita el sitio**. Sale una de las dos
   * y nunca se sabe cuál. Medido en el banco: el detector dispara los dos
   * —`v1:true vr:true`— y de la boca no sale ninguno.
   *
   * Y esas dos no son charla: son cantos atados a un instante. «Ya no puedo
   * parar y todavía no vuelo» son los dos segundos que ese peldaño existe para
   * enseñar, y perder uno es perder la mitad de la lección. Se oyó jugando: «al
   * despegar no me avisa del V1 ni VR ni nada».
   *
   * Tres y no más, y cada una con su caducidad: la regla de no pisarse no se
   * toca, lo que se quita es **tirar** lo que no cabe. Una frase que esperó
   * demasiado se cae sola —ver `CADUCA`—, que es lo que impide que esto se
   * convierta en una parrafada a destiempo.
   */
  private readonly cola: {
    hacer: Hablar;
    urgencia: Urgencia;
    desde: number;
    clave?: string;
    /** Mientras esté puesto, la frase espera a su voz. Ver `AlPedir.lista`. */
    lista?: () => boolean;
    /** Hasta cuándo se le espera la voz. */
    hasta?: number;
    /**
     * Cuándo se pidió, que no cambia: `desde` vuelve a empezar cuando la voz
     * está lista, para su caducidad. Ver `esperaALoDeAntes`.
     */
    pedida?: number;
    alCaer?: (porque: string) => void;
    /** Quién hablaba al pedirla, para leer en la traza por qué esperó. Ver `caducadas`. */
    detras?: string;
  }[] = [];
  /** Cuándo se dijo cada cosa por última vez. Ver `NO_REPETIR` y `RIÑEN`. */
  private readonly dichas = new Map<string, number>();
  /** Hasta cuándo hay que callar para no atropellar la frase anterior. */
  private calladaHasta = 0;
  /**
   * Qué frase es la que está sonando.
   *
   * Hace falta porque `listo` puede llegar tarde —de una frase que ya se
   * cortó— y atenderlo entonces arrancaría la siguiente encima de la que está
   * hablando. Un número que sube es todo lo que hace falta para distinguirlas.
   */
  private cual = 0;

  constructor(private readonly reloj: Reloj) {}

  /** ¿Hay alguien hablando ahora mismo? */
  /** Cuántas frases esperan turno. Para poder comprobarlo sin oír nada. */
  get cuantasEsperan(): number {
    return this.cola.length;
  }

  get ocupada(): boolean {
    return this.hablandoAhora !== null;
  }

  /**
   * Quién habla y qué espera turno, sin el relleno, para leer en un banco
   * detrás de quién calla algo (H213).
   */
  get comoEsta(): string {
    const sin = (c: string | null | undefined): string => (c ?? "sin clave").split("@")[0]!;
    return `habla ${this.claveHablando ? sin(this.claveHablando) : "nadie"}; esperan: ${this.cola.map((c) => sin(c.clave)).join(", ") || "nadie"}`;
  }

  /**
   * **Si el canal está libre**: nadie hablando, nadie esperando turno y el
   * silencio de la frase anterior ya cumplido. Lo que se pida ahora suena ya.
   *
   * Es lo que mira quien habla por su cuenta —la frecuencia de los demás—
   * antes de abrir la boca. Una radio es de uno en uno: el que quiere
   * transmitir espera a que el otro suelte el pulsador, y no se pone a la
   * cola. Poniéndose a la cola, lo que decía el otro avión esperaba detrás de
   * la torre, caducaba sin sonar y la frecuencia lo daba por dicho: en Los
   * Rodeos, camino de Tenerife Sur, se cayeron así un «cleared to land» a
   * otro, la información de tráfico y la fase de final, todas por «caducó
   * esperando».
   *
   * **Y no vale para lo que es para ti.** La información de tráfico también
   * esperaba aquí, y en una final con todos en el mismo turno la boca no se
   * queda libre nunca: el del circuito, en tu final y sin una palabra. Lo
   * tuyo pide turno y espera mientras sea verdad. Ver
   * `esLaInformacionDeTrafico` en `audio/torre.ts`.
   */
  get libre(): boolean {
    return (
      this.hablandoAhora === null &&
      /*
       * Lo que todavía espera a su voz no ocupa la frecuencia: mientras baja
       * su grabación, quien tenga algo que decir lo dice. Ver `AlPedir.lista`.
       */
      this.cola.every((c) => c.lista) &&
      this.reloj.ahora() >= this.calladaHasta
    );
  }

  /**
   * Si esta frase **sigue esperando turno**: pedida, sin empezar a sonar y
   * sin tirar todavía. Lo pregunta quien necesita que una frase suene antes
   * que otra sin pedirlas a la vez: ver `despejeSinDecir` en `game.ts`.
   */
  espera(clave: string): boolean {
    return this.cola.some((c) => c.clave === clave);
  }

  /** Si alguna de las que esperan turno es de esta clase. Ver `sueltaLaPista`. */
  esperaAlguna(
    de: (clave: string | undefined, urgencia: Urgencia) => boolean,
  ): boolean {
    return this.cola.some((c) => de(c.clave, c.urgencia));
  }

  /**
   * Pide la palabra. `hacer` es lo que habla, y se llama cuando le toque.
   *
   * Puede no llamarse nunca: si llega otra cosa mientras espera, o si pasa
   * demasiado tiempo. Es lo correcto — ver la cabecera.
   */
  pedir(urgencia: Urgencia, hacer: Hablar, clave?: string, al: AlPedir = {}): void {
    /*
     * **Y si la boca es de una escena, lo que no es de ella no pide turno**,
     * pese lo que pese: ni espera, ni corta. Ver `reservar`.
     */
    if (this.reservadaPara && !this.reservadaPara(clave)) {
      this.apuntarDescarte(clave, RESERVADA);
      al.alCaer?.(RESERVADA);
      return;
    }
    /*
     * **Y la colación, detrás de lo que colaciona** (H203): si su frase de la
     * torre ni suena ni espera turno —no tenía voz, se repetía, se cayó—, no
     * hay a quién contestar. Y una nueva deja atrás la que esperaba de su
     * clase, que la torre dio otra. Ver `esUnaColacion`.
     */
    if (clave && esUnaColacion(clave)) {
      if (!this.estaLoQueColaciona(clave)) {
        this.apuntarDescarte(clave, SIN_LO_QUE_COLACIONA);
        al.alCaer?.(SIN_LO_QUE_COLACIONA);
        return;
      }
      const suya = frase(clave);
      this.retirar((c) => !!c && esUnaColacion(c) && frase(c) === suya);
    }
    /*
     * **Y lo que la torre te da en vuelo deja atrás lo de su clase que
     * esperaba** (H205): ya no caduca, así que una bajada nueva no puede
     * sonar detrás de la vieja. Con ella se caen su colación y su
     * explicación. Ver `teLoDaEnVuelo` en `audio/torre.ts`.
     */
    const clase = urgencia === "baja" ? null : claseEnVuelo(clave);
    if (clase) this.retirar((c, u) => u !== "baja" && claseEnVuelo(c) === clase);
    const ahora = this.reloj.ahora();
    const urgente = urgencia === "urgente";
    /*
     * Desde cuándo espera, para el orden de la cola: ahora, o el turno que le
     * pasó lo que se retiró para pedirla otra vez. Ver `retirar`.
     */
    const hereda = this.turnoQuePasa;
    this.turnoQuePasa = null;
    const desde =
      hereda && ahora - hereda.cuando < EN_EL_ACTO && hereda.a(clave)
        ? hereda.desde
        : ahora;

    /*
     * **Ni repetirse ni contradecirse**, y las dos comprobaciones van antes de
     * mirar si hay alguien hablando: una frase que no toca decir no toca
     * decirla ni aunque haya silencio. Ver la cabecera.
     */
    if (clave && !urgente) {
      const porQueNo = this.noTocaDecirla(clave, ahora, urgencia);
      if (porQueNo) {
        this.apuntarDescarte(clave, porQueNo);
        al.alCaer?.(porQueNo);
        return;
      }
    }

    /*
     * **Y si su voz todavía no puede sonar, espera a que pueda**, en la cola
     * y sin que le toque. Es el crosscheck de Jazlyn: se pedía en el puesto
     * antes de que su grabación hubiera bajado, se le pasaba a la voz del
     * navegador —muda en Brave para Linux— y se daba por dicho. Ver
     * `AlPedir.lista`.
     */
    if (al.lista && !al.lista()) {
      this.cola.push({
        hacer,
        urgencia,
        desde: ahora,
        pedida: desde,
        clave,
        lista: al.lista,
        hasta: ahora + (al.tope ?? Infinity),
        alCaer: al.alCaer,
        detras: this.claveHablando ?? undefined,
      });
      this.mirarSiEstanListas();
      return;
    }

    if (!this.ocupada) {
      /*
       * **Y el silencio entre frases.** Si la anterior acaba de terminar, esta
       * espera su hueco en vez de pegarse a ella. Lo urgente no espera.
       */
      const falta = this.calladaHasta - ahora;
      if (!urgente && falta > 0 && this.reloj.esperar) {
        this.encolar({ hacer, urgencia, desde, clave, alCaer: al.alCaer });
        this.reloj.esperar(falta, () => this.soltarLoQueEspera());
        return;
      }
      /*
       * **Y si alguien esperaba turno, no se le cuela quien acaba de llegar.**
       *
       * Con la boca libre y el silencio cumplido, esto arrancaba lo recién
       * pedido sin mirar la cola. Y la cola puede tener algo: lo que esperaba a
       * que acabara la frase anterior se suelta con un temporizador, y con el
       * juego cargado ese temporizador puede llegar detrás del fotograma que
       * pide la frase nueva. Pasó aterrizando en Los Rodeos, en el volcado de
       * voces del banco: «frená», pedida al tocar tierra detrás de «quitá el
       * gas», caducó esperando mientras sonaba «salí por la siguiente», que se
       * había pedido después. Con la cola en orden, ese es el único camino
       * por el que una frase posterior del mismo peso adelanta a una anterior.
       *
       * Se mete en la cola con los demás y habla quien toque: el de más peso,
       * y entre iguales el que llegó antes.
       */
      if (!urgente && this.cola.length) {
        this.encolar({ hacer, urgencia, desde, clave, alCaer: al.alCaer });
        this.soltarLoQueEspera();
        return;
      }
      this.arrancar(urgencia, hacer, clave);
      return;
    }
    /*
     * **Y solo lo urgente corta. Lo demás espera a que termine la frase.**
     *
     * Esto decía «más urgente que quien habla», con tres pesos: baja, normal y
     * urgente. Y la comandante habla en baja —es megafonía, no tiene prisa—
     * mientras la instructora, la torre y el otro tráfico hablan en normal. O
     * sea que **por diseño cualquiera la cortaba a media frase**, y con una
     * frase larga eso pasa siempre.
     *
     * Contado jugando, aterrizando en La Gomera:
     *
     *     Comandante: «Bienvenidos a La Gomera, aquí la gent…»
     *     Voz inglesa: «eco charlie, charlie…»
     *
     * «No, eso no puede ser. Se solapan… la española ni tiempo, se le
     * interrumpe. Y la instructora es la que más interrumpe.»
     *
     * Una frase cortada es peor que no decirla: quien la oye se queda con
     * media información y con la sensación de que nadie manda. Y la regla ya
     * estaba escrita en este mismo fichero —lo urgente son el terreno, la
     * pista ocupada y la frustrada, y poco más—; lo que no estaba era
     * aplicada. Ahora cortar es potestad de lo urgente y de nadie más; el
     * resto espera su turno, que para eso hay cola.
     *
     * Y un urgente no corta a otro urgente: dos avisos de ese peso en el mismo
     * segundo son dos cosas graves, y la primera merece acabarse.
     */
    if (urgente && this.hablandoAhora !== "urgente") {
      /*
       * Lo urgente corta. El que estaba hablando no vuelve — lo suyo era menos
       * importante que esto, y repetirlo después sería contar el pasado.
       */
      // Lo urgente corta y **vacía la cola**: lo que esperaba era menos
      // importante que esto y ya no describe lo que está pasando. Menos lo
      // que suelta la pista, que sigue siendo verdad —ver `sueltaLaPista`—,
      // y lo que la torre te da o te manda, que tampoco deja de serlo porque
      // suene un aviso: ver `noSePierde` en `audio/torre.ts`.
      for (let i = this.cola.length - 1; i >= 0; i--) {
        const c = this.cola[i]!;
        if (sueltaLaPista(c.clave, c.urgencia)) continue;
        if (noSePierde(c.clave, c.urgencia)) continue;
        /*
         * Ni un anuncio de la megafonía, que tampoco describe un instante:
         * el servicio o la bajada siguen siendo verdad después de un aviso.
         * Lo tira su propio reloj si espera demasiado. Ver `turnos.ts`.
         */
        if (esperaComoLaMegafonia(c.clave)) continue;
        // Ni lo que cierra el vuelo: ver `cierraElVuelo` en `turnos.ts`.
        if (cierraElVuelo(c.clave)) continue;
        /*
         * Ni la colación (H203): lo que colaciona ya se dio, y contestarlo
         * sigue tocando después del aviso. Si lo barrido es su frase de la
         * torre, se cae con ella: ver `tirar`.
         */
        if (esUnaColacion(c.clave)) continue;
        this.tirar(i, "la barrió un urgente");
      }
      this.reloj.cancelar();
      this.arrancar(urgencia, hacer, clave);
      return;
    }
    /*
     * **Y la radio para ti manda sobre la charla** (H215). Un porqué o una
     * lección del aire es algo que puede contarse más tarde; la información
     * de tráfico, la bajada o el relevo son ahora. Detrás de un porqué de
     * diecisiete segundos, la información de un avión que acababa de
     * acercarse esperaba entera, y el banco la daba por no dicha a los doce.
     *
     * No es un urgente: no vacía la cola ni barre nada. Calla a la
     * instructora, entra en la cola con los demás y habla quien toque, que
     * con su peso es la radio. Lo cortado no se da por dicho —se vuelve a
     * pedir entero cuando haya hueco, ver `contarLosPorques` en `game.ts`—, y
     * a la máquina, a la megafonía y a lo urgente no los corta: solo a la
     * charla. Ver `esLaCharla` y `mandaSobreLaCharla`.
     */
    if (
      this.hablandoAhora === "baja" &&
      esLaCharla(this.claveHablando) &&
      mandaSobreLaCharla(clave, urgencia)
    ) {
      this.encolar({ hacer, urgencia, desde, clave, alCaer: al.alCaer });
      this.callarLaCharla();
      return;
    }
    /*
     * Y si no, a esperar. **Una plaza, y la gana la más importante**; entre dos
     * iguales, la última, que es lo que está pasando ahora.
     *
     * Era siempre la última sin mirar nada más, y con eso una charla de la
     * radio —«Zulu Papa Alfa Bravo Charlie, en final»— le quitaba el sitio a la
     * autorización de la torre, que es de las pocas frases que hay que oír sí o
     * sí. Medido en el banco: la torre decía dos frases en un vuelo y pasó a
     * decir una.
     */
    this.encolar({ hacer, urgencia, desde, clave, alCaer: al.alCaer });
  }

  /**
   * **Quita una frase de la cola sin decirla**, apuntando por qué y
   * avisando a quien la pidió si quería saberlo. Ver `AlPedir.alCaer`.
   */
  private tirar(i: number, porque: string): void {
    const [c] = this.cola.splice(i, 1);
    if (!c) return;
    this.apuntarDescarte(c.clave, porque);
    c.alCaer?.(porque);
    /*
     * **Y con la frase de la torre se cae su colación**, si no le queda otra
     * igual a la que contestar (H203). Va siempre detrás en la cola —no se
     * pide sin ella—, así que quien recorre la cola hacia atrás no pierde el
     * sitio. Ver `esUnaColacion`.
     */
    /*
     * Y lo mismo lo que explica de ella la instructora (H205): ver
     * `explicaUnaAutorizacion`.
     */
    if (!c.clave?.startsWith("torre.")) return;
    const huerfanas = this.cola.filter(
      (d) => vaDetrasDe(d.clave, c.clave) && !this.estaLoQueColaciona(d.clave!),
    );
    for (const d of huerfanas) {
      const j = this.cola.indexOf(d);
      const sin = esUnaColacion(d.clave) ? SIN_LO_QUE_COLACIONA : SIN_LO_QUE_EXPLICA;
      if (j >= 0) this.tirar(j, `${sin} (${porque})`);
    }
  }

  /**
   * Si la frase de la torre que va delante de `detras` —lo que colaciona o lo
   * que explica— suena ahora o espera turno.
   */
  private estaLoQueColaciona(detras: string): boolean {
    return (
      vaDetrasDe(detras, this.claveHablando) ||
      this.cola.some((c) => vaDetrasDe(detras, c.clave))
    );
  }

  /**
   * Si es una colación, o una explicación de una autorización, cuya frase de
   * la torre todavía espera turno. Ver `esUnaColacion` y `explicaUnaAutorizacion`.
   */
  private esperaALoQueColaciona(a: (typeof this.cola)[number]): boolean {
    return this.cola.some((c) => c !== a && vaDetrasDe(a.clave, c.clave));
  }

  /**
   * **Si es la fraseología de tu permiso de aterrizar y espera turno una
   * información de tráfico para ti, ya con su voz** (H218): el «cleared to
   * land» va detrás de ella.
   *
   * La lámpara y su castellano son el permiso; el «cleared to land» que va
   * detrás repite lo mismo en el idioma de la radio, y es la lección. Se
   * pedían juntos, así que una información de tráfico que llegaba mientras
   * sonaba la lámpara esperaba a que acabaran los dos: de Lanzarote a
   * Fuerteventura con el JAZ 60, el del circuito entró en el radio con el
   * «autorizado para aterrizar» empezando y se nombró dieciocho segundos
   * después, detrás del viento. El tráfico de la final no espera a una
   * repetición: «information on essential local traffic known to the
   * controller shall be transmitted without delay to departing and arriving
   * aircraft concerned» (OACI, Doc 4444, 16.ª ed., 6.2.1, y su nota 1 cuenta
   * el del área de la aproximación final).
   *
   * Lo que suena no se corta, y la lámpara sigue delante por su turno: esto
   * solo deja pasar la información antes del inglés que todavía espera. Y
   * la información que espera su grabación no lo detiene, que mientras baja
   * no ocupa la frecuencia. Ver `esTuFraseologiaDeAterrizar` en `torre.ts`.
   */
  private esperaALaInformacion(a: (typeof this.cola)[number]): boolean {
    if (!esTuFraseologiaDeAterrizar(a.clave, a.urgencia)) return false;
    return this.cola.some(
      (c) => c !== a && !c.lista && c.urgencia !== "baja" && esLaInformacionDeTrafico(c.clave),
    );
  }

  /** Si hay programada una mirada a lo que espera a su voz. */
  private mirando = false;

  /**
   * **Mira dentro de un rato si lo que esperaba a su voz ya puede sonar**, y
   * sigue mirando mientras quede algo esperando. Sin reloj —en las pruebas
   * que no lo dan— no se mira solo: se mira al pedir o al acabar una frase.
   */
  private mirarSiEstanListas(): void {
    if (this.mirando || !this.reloj.esperar) return;
    this.mirando = true;
    this.reloj.esperar(MIRAR_SI_ESTA_LISTA, () => {
      this.mirando = false;
      this.yaTienenSuVoz();
      // Sin pisar a nadie ni saltarse el silencio de la frase anterior.
      if (!this.ocupada && this.reloj.ahora() >= this.calladaHasta)
        this.soltarLoQueEspera();
      // Salvo a la charla, si lo que ya tiene su voz es la radio para ti (H215).
      else this.callarLaCharla();
      if (this.cola.some((c) => c.lista)) this.mirarSiEstanListas();
    });
  }

  /**
   * **Y mira ya, sin esperar al reloj**, cuando quien la espera sabe que su voz
   * acaba de quedar lista: una toma que se descodifica al pedirla tarda unos
   * milisegundos, y esperar a la mirada siguiente le sumaba hasta doscientos.
   * Ver `estaLista` en `audio/instructor-grabado.ts`. Hace lo mismo que la
   * mirada del reloj: sin pisar a nadie ni saltarse el silencio de la frase
   * anterior.
   */
  mirarYa(): void {
    if (!this.cola.some((c) => c.lista)) return;
    this.yaTienenSuVoz();
    if (!this.ocupada && this.reloj.ahora() >= this.calladaHasta) this.soltarLoQueEspera();
    else this.callarLaCharla();
  }

  /**
   * **Lo que ya tiene su voz deja de esperarla en ese momento**, hable quien
   * hable: entra en la cola como si acabara de llegar y su reloj de caducidad
   * empieza ahí. Lo que tardó en bajar su grabación no es tiempo que haya
   * pasado para lo que dice, pero lo que espera después, con su voz ya lista,
   * sí.
   *
   * Se hacía solo al buscar la siguiente, que es al callarse la boca, y eso
   * daba igual mientras esperar a la voz era cosa del arranque. Con el pack
   * descodificado al pedir (H251) casi toda frase pasa por aquí unos
   * milisegundos, y la que se pedía con la boca hablando se quedaba
   * «esperando a su voz» hasta que la boca callaba: su reloj volvía a empezar
   * entonces, lo viejo ya no caducaba y no ocupaba la frecuencia. En el banco
   * del cruce, `vuelo.enVueloDestino` y `vuelo.modo.flchSube.sinVer`, pedidas
   * antes de la autorización, sonaban después de la torre, entre su altura y
   * la instructora que la pone: dos fallos de dos, y ninguno sin la H251.
   *
   * Así que `lista` se pregunta en cada mirada, también con la boca hablando,
   * y quien la da tiene que aguantar que se le pregunte mucho: ver el aviso
   * por pieza de `estaLista`.
   */
  private yaTienenSuVoz(): void {
    const ahora = this.reloj.ahora();
    for (const c of this.cola) {
      if (!c.lista) continue;
      if (c.lista() || ahora >= (c.hasta ?? Infinity)) {
        c.lista = undefined;
        c.desde = ahora;
      }
    }
  }

  /**
   * **Calla la charla para que hable la radio para ti que espera** (H215), y
   * apunta el corte. Si no habla la charla o no espera la radio, nada. Ver
   * `mandaSobreLaCharla`.
   */
  private callarLaCharla(): void {
    if (this.hablandoAhora !== "baja" || !esLaCharla(this.claveHablando)) return;
    const radio = this.cola.find(
      (c) => (!c.lista || c.lista()) && mandaSobreLaCharla(c.clave, c.urgencia),
    );
    if (!radio) return;
    const siguiente = this.siguienteViva();
    if (!siguiente) return;
    const cortada = this.claveHablando!;
    this.cortadas.push({ t: this.reloj.ahora(), clave: cortada, por: radio.clave ?? "sin clave" });
    this.reloj.cancelar();
    this.arrancar(siguiente.urgencia, siguiente.hacer, siguiente.clave);
    // Lo cortado no se dio por dicho: pedido otra vez entero, suena.
    this.dichas.delete(cortada);
  }

  /**
   * Mete una frase en la cola de espera, por peso y sin pasar de tres.
   *
   * Cuando no cabe se cae **la menos importante**, y entre iguales **la más
   * nueva**: una cola es una cola.
   *
   * ## Y esto estaba al revés
   *
   * Se caía la más vieja, con este argumento: «la que más cerca está de dejar
   * de describir lo que pasa». El argumento es bueno y ya lo cumple otro:
   * `CADUCA` tira a los cuatro segundos lo que dejó de ser verdad. Con eso
   * puesto, tirar además la más vieja es tirar dos veces por el mismo motivo
   * — y lo que se tira es siempre lo primero que pasó.
   *
   * Y lo primero que pasa, al final de un vuelo, es la torre. Medido en el
   * barrido, cinco escenarios fallando la misma prueba y siempre por lo
   * mismo: `torre.clearedTakeoff: no cabía en la cola`, `torre.clearedLand:
   * no cabía en la cola`. La autorización entraba en la cola, se ponía a
   * esperar, y el tercer «más despacio» la echaba.
   *
   * Con la cola en orden de llegada, la autorización se dice y lo que se cae
   * es el comentario de más — que es lo que pasa en una frecuencia de verdad:
   * quien llega tarde espera, y si ya no viene a cuento, no lo dice.
   */
  private encolar(esta: (typeof this.cola)[number]): void {
    esta.pedida ??= esta.desde;
    esta.detras ??= this.claveHablando ?? undefined;
    this.cola.push(esta);
    // Ver `ocupaPlaza`.
    if (this.cola.filter(ocupaPlaza).length <= PLAZAS_DE_ESPERA) return;
    // Se echa la que menos importa de las que se pueden echar; si no hay ninguna, la cola crece. Ver `porQueNoSeEcha`.
    let peor = -1;
    for (let i = 0; i < this.cola.length; i++) {
      const a = this.cola[i]!;
      if (porQueNoSeEcha(a)) continue;
      if (peor < 0) {
        peor = i;
        continue;
      }
      const b = this.cola[peor]!;
      const pa = pesoDe(a.clave, a.urgencia);
      const pb = pesoDe(b.clave, b.urgencia);
      if (
        pa < pb ||
        /*
         * Y **mayor o igual**, no mayor: dos frases pedidas en el mismo
         * milisegundo tienen el mismo `desde`, y con la comparación estricta
         * ganaba la primera de la lista — o sea, otra vez la más vieja. Con
         * el igual incluido gana la última, que es la que acaba de llegar.
         */
        (pa === pb && a.desde >= b.desde)
      )
        peor = i;
    }
    this.apuntarLaEchada(peor < 0 ? null : this.cola[peor]!, esta);
    if (peor < 0) return;
    this.tirar(peor, "no cabía en la cola");
  }

  /**
   * **Lo que se echó de una cola llena, con lo que había dentro** (H213), sin
   * tope: qué se echó, quién hablaba y cada una de las que esperaban con por
   * qué no se echaba. Los descartes dicen qué se cayó y no qué lo empujó: la
   * información de tráfico de la torre se echó de la cola en la final de
   * Fuerteventura a ×4 y la traza no decía qué la llenaba. Y cuando no hay a
   * quién echar y la cola crece, también, con «nadie»: es lo que dice si la
   * cola llena todavía tiene a quién echar. Seguidas iguales —lo mismo echado
   * con la misma cola, que es lo que pasa cuando quien la pidió la vuelve a
   * pedir en el fotograma siguiente— van en una con su cuenta.
   */
  readonly echadas: {
    readonly t: number;
    readonly clave: string;
    readonly hablaba: string;
    readonly cola: readonly string[];
    veces: number;
  }[] = [];

  /**
   * **La charla que cortó la radio** (H215), sin tope: qué se cortó, cuándo
   * (ms del reloj de la boca) y lo que entró. Ver `mandaSobreLaCharla`.
   */
  readonly cortadas: { readonly t: number; readonly clave: string; readonly por: string }[] = [];

  private apuntarLaEchada(
    c: (typeof this.cola)[number] | null,
    llega: (typeof this.cola)[number],
  ): void {
    const ahora = this.reloj.ahora();
    const cero = this.primera ?? ahora;
    const cola = this.cola.map(
      (a) =>
        `${a === c ? "→ " : a === llega ? "+ " : ""}${a.clave ?? "sin clave"} [${a.urgencia}, ${porQueNoSeEcha(a) ?? (ocupaPlaza(a) ? "se puede echar" : "no ocupa plaza")}]`,
    );
    const hablaba = this.claveHablando ?? "nadie";
    const clave = c ? (c.clave ?? "sin clave") : "nadie: la cola crece";
    const ultima = this.echadas[this.echadas.length - 1];
    if (
      ultima &&
      ultima.clave === clave &&
      ultima.hablaba === hablaba &&
      ultima.cola.join("|") === cola.join("|")
    ) {
      ultima.veces++;
      return;
    }
    this.echadas.push({
      t: +((ahora - cero) / 1000).toFixed(1),
      clave,
      hablaba,
      cola,
      veces: 1,
    });
  }

  /** La siguiente que toca decir, o `undefined` si no queda ninguna viva. */
  private siguienteViva(): (typeof this.cola)[number] | undefined {
    const ahora = this.reloj.ahora();
    /*
     * **Lo que esperaba a su voz, primero**: si ya puede sonar —o se le acabó
     * la espera—, entra en la cola como si acabara de llegar. Su reloj de
     * caducidad empieza ahora: lo que tardó en bajar su grabación no es
     * tiempo que haya pasado para lo que dice. Ver `AlPedir.lista` y
     * `yaTienenSuVoz`, que lo hace también en cuanto la tiene.
     */
    this.yaTienenSuVoz();
    /*
     * Lo caducado no se dice: contar el pasado es peor que callarse.
     *
     * **Primero se juntan y después se tiran**, no tirando mientras se
     * recorre: quien pidió una frase se entera de que se cae —`alCaer`— y
     * puede pedir otra o retirar las suyas en ese momento, y la cola encoge
     * debajo del índice. Pasó en el banco del radar con el JAZ 60: «Cannot
     * read properties of undefined (reading 'lista')» (17-10-2026).
     */
    const caducadas = this.cola.filter(
      (c) =>
        !c.lista &&
        !sueltaLaPista(c.clave, c.urgencia) &&
        ahora - c.desde > cuantoAguanta(c.clave, c.urgencia),
    );
    for (const c of caducadas) {
      const i = this.cola.indexOf(c);
      if (i < 0) continue;
      this.apuntarLaCaducada(c, ahora);
      this.tirar(i, "caducó esperando");
    }
    let mejor = -1;
    for (let i = 0; i < this.cola.length; i++) {
      const a = this.cola[i]!;
      if (a.lista) continue;
      // Ni la llamada de cabina con algo de antes por decir: ver `esperaALoDeAntes`.
      if (this.esperaALoDeAntes(a)) continue;
      // Ni la colación con su frase de la torre todavía esperando: ver `esUnaColacion`.
      if (this.esperaALoQueColaciona(a)) continue;
      // Ni el «cleared to land» con la información de tráfico para ti esperando: ver `esperaALaInformacion`.
      if (this.esperaALaInformacion(a)) continue;
      if (mejor < 0) {
        mejor = i;
        continue;
      }
      const b = this.cola[mejor]!;
      const pa = pesoDe(a.clave, a.urgencia);
      const pb = pesoDe(b.clave, b.urgencia);
      // Manda el peso; entre iguales, la que llegó antes: se dicen en orden.
      if (pa > pb || (pa === pb && a.desde < b.desde)) mejor = i;
    }
    if (mejor < 0) return undefined;
    return this.cola.splice(mejor, 1)[0];
  }

  /**
   * **Si esta es una llamada de cabina que tiene que esperar a lo que se pidió
   * antes que ella** (H29k): lo que pesa lo mismo o más, también lo que
   * todavía espera su grabación.
   *
   * Lo que espera a su voz no ocupa la frecuencia —ver `libre`—, y para una
   * frase cualquiera está bien: mientras baja, quien tiene algo que decir lo
   * dice, y lo que esperaba suena después con su reloj de caducidad recién
   * puesto. Una frase pasa delante de otra y le cuesta un turno.
   *
   * La llamada le cuesta dos: el tono con su respiro y la voz que va detrás,
   * que no espera a nadie —ver `PESO_TRAS_SU_LLAMADA` en `turnos.ts`—. Cinco
   * o seis segundos, más que los cuatro de un aviso. Medido en Los Rodeos con
   * el JAZ 90 (H29j): «Nuestro avión es…» se pidió al empezar y esperaba su
   * grabación, la llamada del crosscheck se pidió un segundo después con la
   * suya bajada, cogió la boca y su voz detrás, y a los 6,1 s «vuelo.
   * nuestroAvion: caducó esperando»: la torre llamaba a la matrícula sin que
   * nadie hubiera dicho cuál era.
   *
   * Así que la llamada guarda la cola por orden de llegada: no coge la boca
   * mientras haya algo pedido antes que ella con su peso o más, esté listo o
   * esperando su voz, y por eso cuenta `pedida` y no `desde`, que vuelve a
   * empezar cuando la voz está lista. La espera tiene salida: lo de antes
   * suena, caduca, se retira o se le acaba su tope —`ESPERA_A_SU_VOZ`—. Lo
   * que se pide después con más peso —tu autorización, lo urgente— sigue
   * pasando delante, que eso no es adelantarse a nadie.
   */
  private esperaALoDeAntes(a: (typeof this.cola)[number]): boolean {
    if (!esUnaLlamada(a.clave)) return false;
    const suPeso = pesoDe(a.clave, a.urgencia);
    const cuando = a.pedida ?? a.desde;
    return this.cola.some(
      (c) =>
        c !== a &&
        (c.pedida ?? c.desde) < cuando &&
        pesoDe(c.clave, c.urgencia) >= suPeso,
    );
  }

  /**
   * Lo que se descartó y por qué, para los bancos.
   *
   * Esta boca **tira frases en silencio**, y tiene razones buenas para hacerlo
   * —no repetirse, no contradecirse, no contar el pasado—. Pero una frase que
   * desaparece sin rastro es imposible de perseguir desde fuera: costó media
   * tarde averiguar por dónde se perdía el canto de V1, y la respuesta estaba
   * aquí todo el rato.
   */
  readonly descartadas: string[] = [];

  /**
   * Y lo que **sí** se dijo, en orden y con su instante.
   *
   * El gemelo de `descartadas`, y hace la misma falta. Con las dos listas se
   * puede leer una conversación entera desde fuera —qué sonó, cuándo, y qué
   * se cayó entre medias— que es la única forma de perseguir un
   * amontonamiento de voces: oyéndolo no se distingue «se dijeron cuatro
   * cosas seguidas» de «se dijeron dos y se perdieron otras dos».
   */
  readonly habladas: { t: number; clave: string }[] = [];

  /**
   * **Lo que se cayó por reloj, sin tope** (H201): qué, quién hablaba al
   * pedirla, qué sonó mientras esperaba, cuánto esperó y cuánto aguantaba,
   * con la hora de `descartadas`. Los descartes guardan los doscientos
   * últimos y no dicen detrás de quién: la explicación del «autopilot
   * disconnect» caducaba en la final de cinco vuelos y solo se sabía la hora
   * a la que se cayó. Lo lee el banco del vuelo entero: lo que vale mientras
   * sea verdad no se puede caer por reloj. Son pocas por vuelo.
   */
  readonly caducadas: {
    readonly t: number;
    readonly clave: string;
    readonly hablaba: string;
    readonly sonaron: readonly string[];
    readonly espero: number;
    readonly aguantaba: number;
  }[] = [];

  /** La hora de la primera frase, que no se mueve aunque `habladas` tenga tope. */
  private primera: number | null = null;

  /** Quién habla ahora, para `caducadas`. */
  private claveHablando: string | null = null;

  private apuntarLaCaducada(c: (typeof this.cola)[number], ahora: number): void {
    const cero = this.primera ?? ahora;
    const pedida = c.pedida ?? c.desde;
    this.caducadas.push({
      t: +((ahora - cero) / 1000).toFixed(1),
      clave: c.clave ?? "sin clave",
      hablaba: c.detras ?? "nadie",
      sonaron: this.habladas.filter((h) => h.t >= pedida).map((h) => h.clave),
      espero: +((ahora - pedida) / 1000).toFixed(1),
      aguantaba: cuantoAguanta(c.clave, c.urgencia),
    });
  }

  /**
   * Cuántas se han dicho en total, también las que ya se cayeron de
   * `habladas` por arriba.
   *
   * La lista tiene tope, y en un vuelo largo se llena: a partir de ahí su
   * largo no cambia, y quien miraba «lo nuevo» por el largo ya no veía nada
   * nuevo. Con el total se sabe cuántas de las últimas son nuevas.
   */
  cuantasHabladas = 0;

  /**
   * **Y lo que se cae antes de llegar a la boca**, en la misma lista: una
   * llamada de cabina que pierde su momento esperando un hueco no pasa nunca
   * por la cola, y sin esto se caía sin dejar rastro. Ver `atenderALasLlamadas`
   * en `game.ts`.
   */
  apuntarLoQueSeCayoFuera(clave: string, porque: string): void {
    this.apuntarDescarte(clave, porque);
  }

  private apuntarDescarte(clave: string | undefined, porque: string): void {
    /*
     * **Con la hora**, que es lo que faltaba para poder leerlo.
     *
     * Una lista de descartes sin reloj dice qué se cayó y no dice nada de por
     * qué: tres frases de torre perdidas pueden ser tres momentos distintos
     * del vuelo o una ráfaga de medio segundo, y son dos averías que no se
     * parecen en nada. Puesta la hora al lado de `habladas`, que ya la lleva,
     * la cola se lee como lo que es — una conversación.
     */
    const cero = this.habladas[0]?.t ?? this.reloj.ahora();
    const t = ((this.reloj.ahora() - cero) / 1000).toFixed(1);
    this.descartadas.push(`${t}s ${clave ?? "sin clave"}: ${porque}`);
    if (this.descartadas.length > 200) this.descartadas.shift();
  }

  /** Suelta lo que esperaba el silencio, si sigue teniendo sentido. */
  private soltarLoQueEspera(): void {
    if (this.ocupada) return;
    const siguiente = this.siguienteViva();
    if (!siguiente) return;
    this.arrancar(siguiente.urgencia, siguiente.hacer, siguiente.clave);
  }

  /**
   * Se calla y se olvida de lo que esperaba. Al reiniciar el vuelo.
   *
   * **Y no olvida lo que ya dijo**: eso es memoria de la conversación, no de la
   * frase que estaba sonando. Borrarla aquí era la mitad del «arrancá,
   * arrancá, arrancá» — cambiar de aeronave llama a `callar` y con ello se
   * perdía la cuenta de lo que se acababa de decir. Para olvidarlo del todo
   * está `empezarDeCero`, que es lo que llama un vuelo nuevo.
   */
  callar(): void {
    this.cola.length = 0;
    this.hablandoAhora = null;
    this.claveHablando = null;
    this.cual++;
    this.reloj.cancelar();
  }

  /**
   * Por qué una frase **no toca** decirse ahora, o `null` si toca.
   *
   * Es la regla de no repetirse y no contradecirse, en un solo sitio. Estaba
   * escrita dentro de `pedir` y hacía falta también fuera: ver `anotarSinVoz`.
   * Dos copias de la misma regla es como un día una dice una cosa y la otra
   * otra.
   */
  private noTocaDecirla(
    clave: string,
    ahora: number,
    urgencia: Urgencia = "normal",
  ): string | null {
    const dicha = this.dichas.get(clave);
    /*
     * **Lo que la torre te da o te manda sí se repite**: no es un aviso que
     * cansa, es una orden, y la lámpara solo la pide cuando cambia. Tu
     * permiso de aterrizar dado otra vez en la final nueva, a los veinte
     * segundos de la frustrada, se caía por «repetida» con la luz ya verde.
     * Ver `noSePierde`.
     */
    if (dicha !== undefined && ahora - dicha < NO_REPETIR && !noSePierde(clave, urgencia))
      return "repetida";
    if (CAMBIA_LA_SITUACION.test(clave)) return null;
    for (const otra of riñenCon(clave)) {
      const cuando = this.dichas.get(otra);
      if (cuando !== undefined && ahora - cuando < RIÑEN) return `riñe con ${otra}`;
    }
    return null;
  }

  /**
   * **Apunta una frase que no va a sonar, con las mismas reglas que si sonara.**
   *
   * Cuando no hay voz —ni grabada ni del navegador— la boca no pide la palabra,
   * y eso está bien: pedirla para no decir nada bloquearía lo que viene detrás.
   * Pero el historial sí la apuntaba como dicha, **y sin pasar por la regla de
   * no repetirse**. Así el banco —que corre sin voces— contaba «despacio» nueve
   * veces donde con voz habrían sonado una o dos, y daba un rojo que no era
   * del juego. Medido en Tenerife Sur, en tiradas seguidas: un rojo distinto
   * cada vez, y uno de ellos era este.
   *
   * Devuelve si toca decirla. Si toca, la da por dicha —igual que `arrancar`—
   * para que la siguiente repetición se caiga igual que se caería con voz.
   */
  anotarSinVoz(urgencia: Urgencia, clave?: string): boolean {
    if (!clave) return true;
    const ahora = this.reloj.ahora();
    if (urgencia !== "urgente") {
      const porQueNo = this.noTocaDecirla(clave, ahora, urgencia);
      if (porQueNo) {
        this.apuntarDescarte(clave, porQueNo);
        return false;
      }
    }
    this.dichas.set(clave, ahora);
    return true;
  }

  /**
   * **Quita de la cola lo que ya no es verdad**, sin tocar lo que suena.
   *
   * `CADUCA` tira lo que esperó demasiado, y eso mide el reloj; esto tira lo
   * que dejó de ser verdad aunque acabe de llegar, que es otra cosa y la sabe
   * quien pide. Lo pide la lámpara de la torre: un «hold short» que todavía
   * espera turno cuando la luz ya se ha puesto verde no es tarde, es lo
   * contrario de lo que pasa. Y mientras esperaba, empujaba hacia atrás la
   * autorización nueva hasta que caducaba. Ver `luzDeTorre` en `game.ts`.
   *
   * **Y lo que se retira para pedirse otra vez dicho con lo de ahora conserva
   * su turno**, si se dice a quién pasa: `pasaSuTurnoA` dice qué tiene que ser
   * lo siguiente que se pida para heredarlo. Es la información de tráfico,
   * que se vuelve a pedir cuando el otro cambia de hora o de millas: se
   * retiraba y se volvía a pedir al final de lo que manda, y en el circuito
   * de Los Rodeos «subí» y «climb to» se le colaron delante —dieciocho
   * segundos de un rombo lleno sin una palabra—. Dicha con lo de ahora es la
   * misma información, y su sitio en la cola es el que tenía. Ver `revisar`
   * en `flight/informacion-de-trafico.ts`.
   */
  retirar(
    sobra: (clave: string | undefined, urgencia: Urgencia) => boolean,
    al: { readonly pasaSuTurnoA?: (clave: string | undefined) => boolean } = {},
  ): void {
    for (let i = this.cola.length - 1; i >= 0; i--) {
      const esta = this.cola[i]!;
      if (!sobra(esta.clave, esta.urgencia)) continue;
      if (al.pasaSuTurnoA)
        this.turnoQuePasa = {
          desde: Math.min(esta.desde, this.turnoQuePasa?.desde ?? Infinity),
          a: al.pasaSuTurnoA,
          cuando: this.reloj.ahora(),
        };
      this.tirar(i, "ya no es verdad");
    }
  }

  /**
   * El turno de lo que se retiró para volver a pedirse, si lo hay: lo hereda
   * lo siguiente que se pida, si es lo que se dijo y se pide en el acto —la
   * frase de ahora puede no llegar a pedirse, si no tiene con qué sonar—; si
   * no, se pierde. Ver `retirar`.
   */
  private turnoQuePasa: {
    readonly desde: number;
    readonly a: (clave: string | undefined) => boolean;
    readonly cuando: number;
  } | null = null;

  /**
   * **De quién es la boca, si es de alguien**: lo que no pase esto no pide
   * turno. `null` la devuelve a todos.
   *
   * Es para el modo inicio, que es una conversación —Jazlyn y Ara, lado a
   * lado— y no un aviso: Enrique lo probó y «las radios de otros pilotos
   * cortan la conversación». En una cabina con alguien aprendiendo, una
   * frase a medias es peor que ninguna, y una radio colándose entre la
   * pregunta y la respuesta parte la escena en dos. La radio de ese vuelo ya
   * está callada en su raíz —ver `oirLaRadio` en `game.ts`—; esto es la red
   * de debajo para cualquier otra voz que se pudiera colar —la megafonía,
   * los cantos de cabina, lo urgente—, y va aquí, en la puerta de la boca,
   * porque es el único sitio por el que pasan todas.
   *
   * Lo que ya esperaba turno y no es de quien reserva, se cae: con la boca
   * reservada no le iba a tocar. Lo que suena, acaba: no se corta a nadie.
   * La máquina no pasa por aquí —`audio/maquina.ts`—, y es a propósito: en
   * un avión que la lleva suena encima de quien sea, y el de la escena no la
   * lleva.
   */
  reservar(para: ((clave: string | undefined) => boolean) | null): void {
    this.reservadaPara = para;
    if (!para) return;
    for (let i = this.cola.length - 1; i >= 0; i--)
      if (!para(this.cola[i]!.clave)) this.tirar(i, RESERVADA);
  }

  private reservadaPara: ((clave: string | undefined) => boolean) | null = null;

  /**
   * **Esta frase ya se puede volver a decir.** No repetirse es para lo que dice el juego
   * por su cuenta, que cansa. Un cuento de la consola lo pide quien lo toca, las veces que
   * quiera, y el que cortó la megafonía vuelve a empezar: con la regla de siempre, antes
   * de veinticinco segundos se caía sin sonar. Ver `flight/consola-del-asiento.ts`.
   */
  olvidarQueSeDijo(clave: string): void {
    this.dichas.delete(clave);
  }

  /** Vuelo nuevo: se olvida hasta lo que ya había dicho. */
  empezarDeCero(): void {
    this.callar();
    this.dichas.clear();
    this.calladaHasta = 0;
  }

  private arrancar(urgencia: Urgencia, hacer: Hablar, clave?: string): void {
    /*
     * **Y antes de nada, que se calle quien estuviera hablando.**
     *
     * Va aquí y no en cada boca porque el que habla no sabe quién es el otro
     * —ni tiene por qué—: quien sabe quién tiene la palabra es esto.
     */
    this.callarAlQueHabla();
    this.hablandoAhora = urgencia;
    this.claveHablando = clave ?? "sin clave";
    const cuando = this.reloj.ahora();
    this.primera ??= cuando;
    if (clave) this.dichas.set(clave, cuando);
    this.habladas.push({ t: cuando, clave: clave ?? "sin clave" });
    this.cuantasHabladas++;
    if (this.habladas.length > 300) this.habladas.shift();
    const mia = ++this.cual;
    let enElActo = true;
    let callada = false;
    this.callaAhora =
      hacer((noSono) => {
        if (mia !== this.cual) return;
        if (noSono && enElActo) callada = true;
        else this.acabo();
      }) ?? null;
    enElActo = false;
    if (callada) this.noHablo();
  }

  /**
   * **Lo que no tenía con qué sonar no ha sonado.**
   *
   * Una frase que, al tocarle, resulta no tener con qué sonar —ni grabación
   * ni voz del navegador— lo avisa al acabar, en el acto. Se trata igual que
   * `anotarSinVoz`: cuenta para no repetirse, pero no está en lo que se oyó y
   * no deja silencio detrás, que no hubo frase que separar.
   */
  private noHablo(): void {
    this.habladas.pop();
    this.cuantasHabladas--;
    this.hablandoAhora = null;
    this.claveHablando = null;
    this.callaAhora = null;
    if (!this.cola.length) return;
    if (this.reloj.esperar) {
      this.reloj.esperar(0, () => this.soltarLoQueEspera());
      return;
    }
    this.soltarLoQueEspera();
  }

  /** Cómo callar a quien tiene la palabra ahora mismo, si alguien la tiene. */
  private callaAhora: (() => void) | null = null;

  private callarAlQueHabla(): void {
    const callar = this.callaAhora;
    this.callaAhora = null;
    callar?.();
  }

  private acabo(): void {
    this.hablandoAhora = null;
    this.claveHablando = null;
    this.callaAhora = null;
    this.calladaHasta = this.reloj.ahora() + SILENCIO;
    if (!this.cola.length) return;
    /*
     * Y la siguiente también respeta el silencio: encadenar dos frases sin
     * hueco era justo lo que sonaba a parrafada. Si no hay temporizador —en las
     * pruebas que no lo dan— se dice como antes, seguida.
     */
    if (this.reloj.esperar) {
      this.reloj.esperar(SILENCIO, () => this.soltarLoQueEspera());
      return;
    }
    const siguiente = this.siguienteViva();
    if (siguiente)
      this.arrancar(siguiente.urgencia, siguiente.hacer, siguiente.clave);
  }
}

/**
 * La boca del navegador: una sola para todo el juego.
 *
 * Una y no dos, y ese es el punto entero: `speechSynthesis` es un recurso
 * único del navegador, así que dos módulos hablando por su cuenta se pisan
 * siempre, por mucho cuidado que ponga cada uno por separado.
 */
export const BOCA = new Boca({
  ahora: () => Date.now(),
  esperar: (ms, hacer) => void setTimeout(hacer, ms),
  cancelar() {
    try {
      globalThis.speechSynthesis?.cancel();
    } catch {
      // Sin voz se juega igual.
    }
  },
});

/**
 * **Y la megafonía de cabina, que ya no es otra boca: es la misma.**
 *
 * Fue otra, con este argumento, que es verdad en un avión: la comandante
 * habla al pasaje por los altavoces del techo y la torre entra por los
 * auriculares, y las dos vías se solapan. Y se oía así: «todo el vuelo en
 * silencio y cuando hablan lo hacen todos juntos» —Jazlyn contando el Teide
 * con la instructora encima, la azafata con el agua y el maní de la granja y
 * la radio encima—. Lo resolvió quien juega, sabiendo lo de las dos vías: «en
 * el juego, para lo poco que hablan, que la megafonía no la pise nadie».
 *
 * Así que la megafonía pide la palabra en el mismo turno que todos, con su
 * sitio en el orden de `audio/turnos.ts`: no corta a nadie, y una vez que habla
 * nadie le habla encima salvo lo urgente. Se queda el nombre para que se lea
 * quién habla por dónde.
 */
export const MEGAFONIA = BOCA;

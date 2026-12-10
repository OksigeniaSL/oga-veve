/**
 * **Volar sin instructora**: lo que sigue sonando, y quién puede elegirlo.
 *
 * Lo pidió Enrique volando el JAZ 90: «estar escuchando a la instructora
 * diciendo "bajá el motor" es un medio coñazo a veces. El juego podría tener
 * "modo instructor" y "modo autónomo", pero que ya tengas que tener algunos
 * galones para desactivarlo o activarlo, y que pregunte si está desactivado al
 * principio».
 *
 * La primera mitad de ese mensaje —que lo que cambia se vea y se oiga en su
 * sitio del cuadro— vive en `lo-que-cambia.ts`. Esta es la segunda.
 *
 * ## Callar no es quitar la seguridad
 *
 * Sin instructora, ella **deja de corregir y de aconsejar**: ni «un poquito
 * menos de gas», ni «los primeros flaps», ni «seguí la raya verde», ni los
 * elogios ni las curiosidades. Pero no se va del avión: lo que no se puede
 * dejar de oír lo sigue diciendo. Es la regla de las tres eses de AGENTS.md
 * llevada a una lista: **Seguridad, Seguridad, Seguridad**, y a partir de ahí
 * todo lo demás es aprendizaje — y el aprendizaje es lo que se calla.
 *
 * La máquina del avión (la cuenta del radioaltímetro, *terrain*, *stall*,
 * *traffic*) y la torre **no pasan por aquí**: hablan por su propia vía y
 * siguen exactamente igual. Ver `audio/maquina.ts` y `Game.torre`.
 *
 * ## Una lista, y no un filtro que adivine
 *
 * Lo que sigue sonando está escrito clave a clave en `SEGURIDAD` y en
 * `CANTOS_QUE_SIGUEN`. Todo lo que no esté ahí se calla. Al revés —una lista de
 * lo que se calla— cada frase nueva de consejo sonaría sin querer en el modo
 * que existe precisamente para no oírlas; así, una frase nueva de seguridad
 * que no se apunte aquí se calla, y eso lo caza `sin-instructora.test.ts`
 * antes que nadie.
 *
 * Y no se deduce del texto, del prefijo ni de la urgencia: «Pista ocupada.
 * Subí y volvé por el circuito» y «Subí suave» empiezan igual y no son lo
 * mismo. La única regla mecánica es la de las variantes de una misma frase —
 * `~2`, `+cayendo`—, que son la misma frase grabada de otra manera. Ver
 * `claveBase`.
 *
 * ## Y se gana: el grado de comandante
 *
 * «Los galones no son mando, son responsabilidad» (AGENTS.md). En este
 * cuaderno, comandante es el grado que **responde por el avión y por todos los
 * que van a bordo**, y es también el primero que pide una frustrada: la regla
 * número uno de la casa, la más difícil de aceptar y la que salva vidas. Quien
 * ha renunciado a un aterrizaje que iba mal ya sabe cuidarse, y eso —no saber
 * mandar— es lo que hace falta para volar sin nadie al lado diciendo qué toca.
 *
 * Piloto no basta: tres aterrizajes y ninguna frustrada es haber aprendido a
 * bajar, no a decidir no bajar. Y esperar a instructora sería pedir veinticinco
 * aterrizajes para algo que no es enseñar a otros. Ver `REQUISITOS` en
 * `cuaderno.ts`.
 *
 * Este módulo no habla ni dibuja: dice qué suena y quién puede elegir.
 */

import { leerAjuste, ponerAjuste } from "../datos/guardado";
import {
  GRADOS,
  grado,
  REQUISITOS,
  type Cuaderno,
  type Grado,
  type Requisito,
} from "./cuaderno";

/** El grado que abre el interruptor. Ver la cabecera. */
export const GRADO_PARA_VOLAR_SIN_INSTRUCTORA: Grado = "comandante";

/**
 * **Lo que la instructora sigue diciendo sin instructora**, por familias.
 *
 * Cada familia es una de las que pide el encargo —terreno, pérdida, tráfico,
 * una orden de la torre que no se está cumpliendo, la frustrada que hace
 * falta— más las emergencias, que son las mismas cosas en grande.
 */
const EL_SUELO = [
  // El suelo se acerca, con caja o sin ella: detrás de *terrain* o en su lugar.
  "vuelo.terrenoBajo",
  "vuelo.terrenoSube",
  // Y lo que ve por delante el avisador, detrás de *caution terrain*.
  "vuelo.terrenoDelante",
  // Un edificio delante: por ahí no se pasa.
  "vuelo.bulto",
] as const;

const LA_ENERGIA = [
  // Pérdida: la nariz abajo. Lo que cuenta lo que acaba de decir *stall*.
  "vuelo.perdida",
  // Lento y bajo, detrás de *airspeed low*: el camino a la pérdida.
  "vuelo.lentoYBajo",
  // Hundiéndose de golpe cerca del suelo, detrás de *sink rate*.
  "vuelo.bajasRapido",
  /*
   * Y los consejos de la bajada que dicen lo mismo con su objetivo, detrás de
   * las mismas dos cajas: lento, detrás de *airspeed low*, y hundiéndose,
   * detrás de *sink rate*. Sustituyen a las dos de arriba en cuanto están
   * grabados, y sin apuntarlos aquí esa explicación se callaría. Ver `cantoDe`
   * en `consejo-de-la-bajada.ts`.
   */
  "vuelo.consejo.masGas",
  "vuelo.consejo.narizAbajoMarca",
  "vuelo.consejo.narizArribaRitmo",
  "vuelo.consejo.narizArribaSuave",
  "vuelo.consejo.masGasSuave",
  // Demasiado inclinado, detrás de *bank angle*.
  "vuelo.muyInclinado",
  // El automático que se suelta solo: desde ese instante vuela la mano.
  "vuelo.pilotoSuelto",
  // Y el que se suelta a propósito para aterrizar, que dice lo mismo.
  "vuelo.automaticoParaAterrizar",
  // Y el autofreno que suelta el pie: desde ahí frena quien vuela.
  "vuelo.autofrenoSuelto",
] as const;

const EL_TRAFICO = [
  // Detrás del *traffic, traffic*: dónde mirar.
  "vuelo.trafico.delante",
  "vuelo.trafico.izquierda",
  "vuelo.trafico.derecha",
  "vuelo.trafico.detras",
  // La información de tráfico donde no la da la torre: dónde está el otro.
  "vuelo.otroAvion.delante.arriba",
  "vuelo.otroAvion.delante.nivel",
  "vuelo.otroAvion.delante.abajo",
  "vuelo.otroAvion.derecha.arriba",
  "vuelo.otroAvion.derecha.nivel",
  "vuelo.otroAvion.derecha.abajo",
  "vuelo.otroAvion.izquierda.arriba",
  "vuelo.otroAvion.izquierda.nivel",
  "vuelo.otroAvion.izquierda.abajo",
  "vuelo.otroAvion.detras.arriba",
  "vuelo.otroAvion.detras.nivel",
  "vuelo.otroAvion.detras.abajo",
  // Por qué no se entra: hay otro en la pista o llegando a ella.
  "vuelo.esperaQueAterrice",
  "vuelo.esperaQueDespegue",
  // O sale antes el que llegó antes, o el que salió deja remolinos.
  "vuelo.esperaTurnoDeSalida",
  "vuelo.esperaLaEstela",
  // Salir de la pista **porque viene otro**. Sin otro detrás, es consejo.
  "vuelo.abandonando",
  // Pájaros en la final: si se ve uno de frente, subir.
  "vuelo.aves.porQueSubir",
] as const;

const LA_TORRE = [
  // La torre manda irse y no se está cumpliendo, o se bajó contra su orden.
  "vuelo.mandanFrustrar",
  // La misma orden con el permiso ya oído: en su lugar, con su porqué.
  "vuelo.permisoAnulado",
  "vuelo.sinPermisoEnLosMinimos",
  "vuelo.aterrizasteContraLaOrden",
  // Se entró en la pista con la roja.
  "vuelo.sinPermiso",
  /*
   * **Y donde no hay torre, lo que diría la torre.** «La torre sigue igual»,
   * y en un campo sin torre o con AFIS la que cuenta si la pista está libre
   * es ella: sin estas frases, allí el modo sin instructora dejaría mudo lo
   * único que hace de torre.
   */
  "vuelo.esperandoMirando",
  "vuelo.esperandoAfis",
  "vuelo.autorizadoSinTorre",
  "vuelo.autorizadoAfis",
  "vuelo.puedeAterrizarSinTorre",
  "vuelo.puedeAterrizarAfis",
  "vuelo.puedeVolverSinTorre",
] as const;

const LA_FRUSTRADA = [
  // A los mínimos: ¿se ve la pista? Si no, al aire.
  "vuelo.minimos",
  // La aproximación que no viene bien: irse y volver a intentarlo.
  "vuelo.noEstabilizada",
  "vuelo.proponeIrse",
  "vuelo.proponeIrseSinPista",
  "vuelo.tomaLarga",
  "vuelo.tomaLargaSinPista",
  // Por la cabecera que no es, o con viento de cola.
  "vuelo.laOtraPunta",
  "vuelo.alAireOtraPunta",
  "vuelo.alAireVientoDeCola",
  // Sin tren a punto de tocar: el percance que más fácil se evita.
  "vuelo.sacaElTren",
  // Y lo mismo dicho detrás de la bocina del tren, en el avión que la lleva.
  "vuelo.bocinaDelTren",
  "vuelo.bocinaDelTren.cercaDelSuelo",
  "vuelo.bocinaDelTren.flaps",
  // Y detrás de *don't sink* y de *glideslope*: el suelo, después de despegar y bajo la senda.
  "vuelo.dontSink",
  "vuelo.glideslope",
  // Y detrás de su modo 4: cerca del suelo sin el tren, sin los flaps o sin estar aterrizando.
  "vuelo.tooLowGear",
  "vuelo.tooLowFlaps",
  "vuelo.tooLowTerrain",
  /*
   * **Y el «¡bien hecho!» de después.** Es un elogio, y los elogios se callan;
   * este no. Renunciar es ganar (AGENTS.md), y si el modo sin instructora
   * dejara mudo justo el aplauso a la frustrada enseñaría lo contrario de lo
   * que este juego quiere enseñar: que irse al aire es lo que se hace sin que
   * nadie lo celebre.
   */
  "vuelo.frustrada",
] as const;

const LAS_EMERGENCIAS = [
  "vuelo.sinMotor",
  "vuelo.planeoLento",
  "vuelo.planeoRapido",
  /*
   * Y lo mismo dicho detrás del claxon de sobrevelocidad, en el avión que lo
   * lleva. El «bajá el motor» de pasarse con motor, en cambio, es consejo y
   * se calla también como explicación: el claxon sigue sonando, que es del
   * avión.
   */
  "vuelo.planeoRapido.suena",
  "vuelo.sinCombustible",
  "vuelo.reserva",
  // La reserva llegando al destino: el mismo aviso, aterrizando aquí.
  "vuelo.reservaAqui",
  "vuelo.cabinaSinPresion",
  "vuelo.cabinaSinPresionConTren",
  "vuelo.primeroLaTuya.segundos",
  "vuelo.primeroLaTuya.minuto",
  "vuelo.primeroLaTuya.minutos",
  // El final de la bajada de emergencia: aquí se nivela.
  "vuelo.yaSeRespira",
  "vuelo.tormenta",
] as const;

/**
 * **Y los ejercicios de emergencia**, que son las emergencias de arriba
 * practicadas: lo que va a pasar antes de que pase —nunca por sorpresa—, lo
 * que se hace cuando pasa —parar, seguir, el pie del lado bueno, la velocidad
 * de un motor, el motor asegurado— y el cierre, que nunca es un reproche y
 * enseña la decisión: parar antes de V1 es ganar, seguir después también.
 *
 * Lo que no está es lo que explica sin que haga falta para volar: los
 * bomberos que se ven esperando y por qué se avisa a la torre. Ver
 * `flight/ejercicios.ts`.
 */
const LOS_EJERCICIOS = [
  "ejercicio.planeo.antes",
  "ejercicio.antes-de-v1.antes",
  "ejercicio.despues-de-v1.antes",
  "ejercicio.despues-de-v1.antesCuatro",
  "ejercicio.en-la-carrera.antes",
  "ejercicio.tren-arriba.antes",
  "ejercicio.un-motor.antes",
  "ejercicio.un-motor.antesCuatro",
  "ejercicio.simulador.antes",
  "ejercicio.despresurizacion.antes",
  "ejercicio.paramos",
  "ejercicio.paramosConElTren",
  "ejercicio.seguimos",
  "ejercicio.enVuelo",
  "ejercicio.enVueloCuatro",
  "ejercicio.pieDerecho",
  "ejercicio.pieIzquierdo",
  "ejercicio.velocidad",
  "ejercicio.velocidadCuatro",
  "ejercicio.bandera",
  "ejercicio.banderaSola",
  "ejercicio.cortar",
  "ejercicio.bien",
  "ejercicio.bienParado",
  "ejercicio.paradoTrasV1",
  "ejercicio.paradoTrasV1Cuatro",
  "ejercicio.seguidoAntesDeV1",
  "ejercicio.seguidoConElTrenFuera",
  "ejercicio.bienDespresurizacion",
  "ejercicio.otraVez",
  // Y la carga suelta: qué va a pasar, empujar y compensar, cómo se sigue y el cierre. Ver `flight/carga-suelta.ts`.
  "ejercicio.carga.antes",
  "ejercicio.carga.suelta",
  "ejercicio.carga.despacio",
  "ejercicio.carga.amarrada",
  "ejercicio.carga.bien",
  // El tren de nariz que no sale (H70): presentación, los tres pasos y el cierre.
  "ejercicio.tren-de-morro.antes",
  "ejercicio.morro.noSale",
  "ejercicio.morro.emergencia",
  "ejercicio.morro.tampoco",
  "ejercicio.morro.bien",
  // Y lo de la H233: el «recycle», el corte antes de tocar y las palas.
  "ejercicio.morro.recycle",
  "ejercicio.morro.corta",
  "ejercicio.morro.palas",
  // El reventón en la carrera (H74): presentación, los pasos y los dos cierres.
  "ejercicio.reventon.antes",
  "ejercicio.reventon.izquierda",
  "ejercicio.reventon.derecha",
  "ejercicio.reventon.tren",
  "ejercicio.reventon.sacalo",
  "ejercicio.reventon.toma",
  "ejercicio.reventon.bien",
  "ejercicio.reventon.bienParado",
  // El reventón al tomar (H84): presentación, los pasos y los dos cierres.
  "ejercicio.reventon-al-tomar.antes",
  "ejercicio.rueda.izquierda",
  "ejercicio.rueda.derecha",
  "ejercicio.rueda.freno",
  "ejercicio.rueda.para",
  "ejercicio.rueda.rodando",
  "ejercicio.rueda.bien",
  "ejercicio.rueda.bienFuera",
  // El ave en el motor (H77): presentación, los pasos y los dos cierres.
  "ejercicio.ave.antes",
  "ejercicio.ave.izquierdo",
  "ejercicio.ave.derecho",
  "ejercicio.ave.petardeo",
  "ejercicio.ave.palanca",
  "ejercicio.ave.adelante",
  "ejercicio.ave.aguanta",
  "ejercicio.ave.noAguanta",
  "ejercicio.ave.bien",
  "ejercicio.ave.bienParado",
  // El fallo de radio (H71): presentación, la radio callada, cada luz, las alas y los dos cierres.
  // Al final, las tres que cambian donde la torre no tiene radar (H91).
  "ejercicio.fallo-de-radio.antes",
  "ejercicio.radio.callada",
  "ejercicio.radio.destellos",
  "ejercicio.radio.destellosDeNoche",
  "ejercicio.radio.alas",
  "ejercicio.radio.roja",
  "ejercicio.radio.verde",
  "ejercicio.radio.bien",
  "ejercicio.radio.bienSinLaVerde",
  "ejercicio.fallo-de-radio.antesSinRadar",
  "ejercicio.radio.calladaSinRadar",
  "ejercicio.radio.bienSinRadar",
  /*
   * Y la tormenta, entera: es un ejercicio que se elige, y lo que dice —qué
   * es, por qué no se entra, que un rayo no hace nada— es el ejercicio mismo.
   * Ver `flight/practica-de-tormenta.ts`.
   */
  "ejercicio.tormenta.antes",
  "ejercicio.tormenta.porQue",
  "ejercicio.tormenta.radar",
  "ejercicio.tormenta.avisamos",
  "ejercicio.tormenta.masDerecha",
  "ejercicio.tormenta.masIzquierda",
  "ejercicio.tormenta.asiVa",
  "ejercicio.tormenta.rayoLejos",
  "ejercicio.tormenta.adentro",
  "ejercicio.tormenta.rayoEnElAvion",
  "ejercicio.tormenta.salimos",
  "ejercicio.tormenta.bien",
  "ejercicio.tormenta.bienCerca",
] as const;

export const SEGURIDAD: ReadonlySet<string> = new Set<string>([
  ...EL_SUELO,
  ...LA_ENERGIA,
  ...EL_TRAFICO,
  ...LA_TORRE,
  ...LA_FRUSTRADA,
  ...LAS_EMERGENCIAS,
  ...LOS_EJERCICIOS,
]);

/**
 * **Y los cantos de cabina que pasan por su boca**, en el peldaño de cabina.
 *
 * Allí lo de la tripulación —*V one*, *rotate*, *gear up*— se canta en inglés
 * por la boca de la instructora, porque lo dice quien va sentado al lado. No
 * son consejo: son los cantos del avión, y el encargo dice que siguen igual.
 *
 * Los que **no** están son los que en el peldaño de cabina hacen de consejo,
 * en inglés: *too fast*, *slow down*, *airspeed*, *too high, come down* —el
 * «bajá el motor» que motivó todo esto, dicho en otro idioma— y los que
 * narran un percance, *off the runway* y *we have a problem*. La cuenta del
 * radioaltímetro tampoco: no pasa nunca por aquí, la canta la máquina.
 */
export const CANTOS_QUE_SIGUEN: ReadonlySet<string> = new Set<string>([
  "cabina.v1",
  "cabina.vr",
  "cabina.positiveRate",
  "cabina.gearUp",
  "cabina.gearDown",
  "cabina.minimums",
  "cabina.goAroundOrder",
  "cabina.goAround",
  "cabina.terrainPullUp",
  "cabina.cautionTerrain",
  "cabina.terrainAheadPullUp",
  "cabina.tooLow",
  "cabina.tooLowClimb",
  "cabina.obstacleAhead",
  "cabina.sinkRate",
  "cabina.bankAngle",
  "cabina.stall",
  "cabina.airspeedLow",
  "cabina.traffic",
  "cabina.autopilotDisconnect",
  "cabina.cabin",
  // Y los de un motor que falla en el despegue: son de una emergencia.
  "cabina.engineFailure",
  "cabina.stop",
  // Y los ochenta nudos de la carrera de despegue, y los de la de aterrizaje,
  // como V1 y rotate.
  "cabina.eightyKnots",
  "cabina.speedbrakesUp",
  "cabina.speedbrakesNotUp",
  "cabina.reversersNormal",
  "cabina.sixtyKnots",
  /*
   * Y lo que dice el primer oficial de la ventanilla de altitud (H232): la
   * pone y la anuncia, y si quien vuela la gira a otra, se lo dice. No es
   * consejo: es la comprobación cruzada de dos pilotos. Ver
   * `flight/cruce-de-la-ventanilla.ts`.
   */
  "cabina.altitudSet",
  "cabina.clearedTo",
]);

/**
 * **La frase de la que es variante una clave.**
 *
 * `vuelo.noEstabilizada~2+cayendo` es la segunda manera de decir
 * «vuelo.noEstabilizada» con el motivo «cayendo» detrás: la misma frase,
 * grabada de otra forma para no repetirse. Se decide por la de base. Ver
 * `variantes.ts` y `motivos.ts` en `audio/`.
 */
export function claveBase(clave: string): string {
  return clave.split("+")[0]!.split("~")[0]!;
}

/**
 * **Si esta frase suena con la instructora quitada.**
 *
 * Sin clave, no: una frase compuesta en caliente no está en ninguna lista y
 * no se puede saber qué es. Hoy ninguna de seguridad va sin clave —las de
 * tráfico, terreno y torre llevan todas la suya—, y si un día alguna la
 * pierde, se nota aquí y no en un vuelo.
 */
export function suenaSinInstructora(clave: string | undefined): boolean {
  if (!clave) return false;
  const base = claveBase(clave);
  return SEGURIDAD.has(base) || CANTOS_QUE_SIGUEN.has(base);
}

/** El requisito del grado que abre el interruptor. */
const REQUISITO: Requisito = REQUISITOS.find(
  (r) => r.grado === GRADO_PARA_VOLAR_SIN_INSTRUCTORA,
)!;

/** Si este cuaderno ya llega al grado que abre el interruptor. */
export function puedeVolarSinInstructora(c: Cuaderno): boolean {
  return (
    GRADOS.indexOf(grado(c)) >= GRADOS.indexOf(GRADO_PARA_VOLAR_SIN_INSTRUCTORA)
  );
}

/**
 * **Lo que falta para abrir el candado**, o `null` si ya está abierto.
 *
 * En cosas que se pueden hacer esta tarde —«te faltan dos aterrizajes»— y no
 * en un porcentaje, igual que `loQueFalta` en `cuaderno.ts`. No se usa esa
 * porque mira el grado siguiente, y a quien es aprendiz le faltan dos: lo que
 * le interesa a quien mira el candado es lo que falta para **este**.
 */
export function loQueFaltaParaVolarSinInstructora(
  c: Cuaderno,
): Omit<Requisito, "grado"> | null {
  if (puedeVolarSinInstructora(c)) return null;
  return {
    aterrizajes: Math.max(0, REQUISITO.aterrizajes - c.aterrizajes),
    aerodromos: Math.max(0, REQUISITO.aerodromos - c.aerodromos.length),
    frustradas: Math.max(0, REQUISITO.frustradas - c.frustradas),
  };
}

/** Dónde vive, entre los ajustes del perfil. Nada sale del aparato. */
const AJUSTE = "sinInstructora";

/**
 * **Si se vuela sin instructora**: lo pedido y lo ganado, las dos cosas.
 *
 * El ajuste solo vale si el grado está: un guardado traído de otro perfil, o
 * escrito a mano, no puede dejar a nadie sin instructora antes de tiempo. Es
 * el mismo cuidado que `leerGafas` con unas gafas puestas y no ganadas.
 */
export function leerSinInstructora(c: Cuaderno): boolean {
  try {
    return puedeVolarSinInstructora(c) && leerAjuste(AJUSTE) === true;
  } catch {
    return false;
  }
}

/** Y lo guarda en el perfil, como el resto de los ajustes. */
export function guardarSinInstructora(sin: boolean): void {
  ponerAjuste(AJUSTE, sin);
}

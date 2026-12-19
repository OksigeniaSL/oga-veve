/**
 * La lista de lo que hay que grabar, sacada del propio juego.
 *
 * El juego habla con la voz del navegador —«speechSynthesis»— y suena a robot.
 * Está así desde el primer día y con una salida preparada: `Instructor` es una
 * interfaz, y el resto del juego pide «decí esto» sin saber quién contesta. El
 * día que existan las grabaciones se escribe otra implementación y se cambia
 * una línea.
 *
 * Este guion prepara ese día: recorre los diccionarios y escribe la lista de
 * frases con su identificador, para grabarlas —o sintetizarlas— y devolverlas
 * como ficheros que el juego pueda buscar por nombre.
 *
 * ## Qué hace falta grabar, y qué no
 *
 * - **El instructor** habla en castellano paraguayo y es lo que sustituye al
 *   texto en el peldaño que no lee. Es lo primero y lo más importante.
 * - **La cabina** habla en inglés aeronáutico y son cantos cortos: *terrain,
 *   pull up*, *one hundred*, *V1*. No se traducen jamás, así que se graban una
 *   vez y valen para los tres idiomas.
 * - **La torre** es la misma lista de la cabina pero pasada por radio, y por
 *   eso va aparte: lo que la hace creíble no es la voz, es el filtro.
 * - **El guaraní no se sintetiza.** No hay voz de guaraní en ningún sintetizador
 *   y una voz castellana leyendo guaraní escrito suena a burla. Esas frases
 *   esperan a una persona que lo hable. Ver #6.
 *
 * Uso: `node scripts/frases-para-grabar.mjs [carpeta]`
 */

import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const SALIDA = process.argv[2] ?? "docs/voces";

/*
 * **La comandante siempre distinta**: las bienvenidas nuevas —el saludo de
 * cada hora, el de la gracia, la frase del destino con su detalle y el
 * cierre— y lo que cuenta en un crucero largo. Sus claves empiezan por
 * `comandante.` y el grupo de la megafonía se las llevaría en medio, así que
 * se apartan de él y van **al final de la lista**, por lo mismo que las
 * escenas del inicio: no se renumera lo ya grabado. Ver
 * `src/audio/bienvenidas.ts`, `src/audio/momentos-de-crucero.ts` y
 * `PENDIENTE-VOCES-comandante-viva.md`.
 */
const DE_LA_COMANDANTE_VIVA =
  /^comandante\.(?:bienvenida\.(?:saludo|gracia|a|detalle|cierre)\.|mitad\.|chicos\.|curiosidad\.)/;
/** Y la del vuelo largo, que va en `DEL_VUELO_LARGO`. Mismo motivo: lo ya grabado no se renumera. */
const DE_LA_COMANDANTE_DEL_LARGO = /^comandante\.largo\./;

/*
 * **Y la moderada dicha a quien la oye**: la de «sigan sentados», para el
 * pasaje que ya va sentado, y las que no nombran a la tripulación, para el
 * avión que no la lleva. Sus claves empiezan por `comandante.turbulencia.` y
 * metidas en su grupo renumerarían las ya grabadas: van al final de la lista
 * de la comandante. Ver `clavesDelAnuncio` en `src/audio/anuncio-de-turbulencia.ts`.
 */
const DE_LA_TURBULENCIA_A_QUIEN_LA_OYE =
  /^comandante\.turbulencia\.(?:sentados\..+|.+\.sinTripulacion)$/;

/*
 * **Y el vuelo vivo** (26-10-2026): lo que dice la comandante —y, en la
 * avioneta, la instructora— para llenar un vuelo normal de lo que pasa de
 * verdad, y la invitación al vuelo siguiente. Va **al final de cada voz**,
 * por lo mismo que lo de arriba: lo ya grabado no se renumera. Ver
 * `src/flight/siguiente-vuelo.ts` e `invitarAlSiguiente` en `src/game.ts`.
 */
const DEL_VUELO_VIVO = /^(?:comandante\.sigue\.|seguir\.|comandante\.cinturones$)/;

/*
 * **Y los destellos de quien remonta** (20-11-2026, H41i): «regreso por pista»
 * y su número, con las dos voces de torre. La frase entera es una receta —la
 * matrícula, la pieza y las cifras— y lo que se graba es la pieza, que va al
 * final de la lista de cada torre en `DEL_REGRESO_POR_PISTA`: lo ya grabado no
 * se renumera. Las claves del diccionario se apartan de sus grupos por lo
 * mismo, aunque con su hueco no se grabarían. Ver `torre.regreso` en
 * `src/i18n/es-PY.ts`.
 */
const DEL_REGRESO = /^torre\.(?:canario\.)?regreso$/;
/**
 * Y las formas nuevas de frases que ya tenían su grabación: la de `i18n` se
 * queda donde estaba y las otras van al final, con las del vuelo vivo.
 */
const VARIANTES_AL_FINAL = new Set(["comandante.crucero"]);

/**
 * Qué grupos de claves habla el instructor.
 *
 * No es todo el diccionario: los créditos, los nombres de las teclas y los
 * rótulos del hangar se leen, no se oyen. Lo que se graba es **lo que se dice
 * mientras se vuela**, que es lo que alguien de cuatro años no puede leer.
 */
const HABLADOS = [
  [
    "vuelo",
    "instructor",
    "lo que toca hacer ahora, en vuelo y en tierra",
    /*
     * Menos la orden de irse al aire sin permiso a los mínimos, que la torre
     * ya no da: a los mínimos el permiso llega a la vista. La clave se queda
     * en el diccionario y no la pide nadie, así que grabarla sería pagar por
     * una frase muda. Ni el rótulo de la tarjeta del interfono, que se lee
     * y no se dice: lo que suena es la tripulación (H206).
     */
    /^vuelo\.sinPermisoEnLosMinimos$|^vuelo\.tocaste(?:Largo|Duro)(?:Facil)?$|^vuelo\.(?:alturaDeLaTorre(?:Raya)?YMarca|paso\.cruceroSolo(?:\.sinVer|ConAutomatico)?|comoSeAterriza\.\w+)$|^vuelo\.(?:apapiBien|consejo\.\w+Apapi)$|^vuelo\.perdido(?:SinAutomatico|\.volvemos)?$|^vuelo\.tractorALaRaya(?:\.tarjeta)?$|^vuelo\.(?:flapsParaDespegar|flapsDeDespeguePuestos|recogeLosFlaps|losFlapsLosSubiYo|avisoDeConfiguracion)$|^vuelo\.(?:compensadorParaDespegar|compensadorDeDespeguePuesto|avisoDeConfiguracionCompensador)$|^vuelo\.terrInhibit\.\w+$|^vuelo\.anillo$|^vuelo\.rotorBajo(?:\.toma)?$|^vuelo\.altitudMaxima$|^vuelo\.sinRemontar(?:NoAlcanza)?$|^vuelo\.sinAutorizacion$|^vuelo\.(?:estacionado|enPuesto|cortaMotores)\.varios$|^vuelo\.remolque(?:HaciaDelante|DeEspaldas)$|^vuelo\.porque\.|^vuelo\.inicioDeLaAproximacion$|^vuelo\.llamaLaTripulacion$|^vuelo\.listaRetomada$|^vuelo\.pistaDeHoy$|^vuelo\.decidido(?:Antes|Cumplido)$|^vuelo\.modo\.|^vuelo\.zonaRestringida(?:ConCifras)?$|^vuelo\.dentroDeZona$|^vuelo\.tooLow(?:Gear|Flaps|Terrain)$|^vuelo\.windshear$|^vuelo\.trueno\.contar$|^vuelo\.ladoVerde\.|^vuelo\.carga\.|^vuelo\.nevera\.|^vuelo\.autoinfo\.|^vuelo\.cruce\./,
  ],
  ["circuito", "instructor", "los cuatro tramos del circuito de tráfico"],
  /*
   * Y qué quiere decir cada seña del señalero, detrás de la seña y en los
   * peldaños de abajo. Ver el oyente de `gestoDelSenalero` en `src/game.ts`.
   */
  ["senalero", "instructor", "lo que dice cada seña del señalero"],
  ["percance", "instructor", "lo que salió mal, en la pantalla de fin"],
  /*
   * Menos la explicación del final, que es nueva y va al final de la lista:
   * ver `DE_LAS_PANTALLAS_QUE_SE_EXPLICAN`.
   */
  ["fin", "instructor", "el reconocimiento al terminar", /^fin\.explica\./],
  ["grado", "instructor", "los cuatro grados del cuaderno"],
  // La palabra corta de cada parte se lee en la hoja y no se dice.
  ["galon", "instructor", "lo que marca la hoja de la instructora en cada vuelo", /\.corta$/],
  ["tutor", "instructor", "los consejos de los primeros minutos"],
  /*
   * **Y por qué no se puede bajar así**, que es la mitad que faltaba.
   *
   * La orden de irse al aire se decía sin decir el motivo: la tarjeta lo
   * llevaba —«Vas muy despacio. Venís mal para bajar…»— y la voz no, porque
   * estos seis no estaban grabados. A los cuatro años la voz **es** el canal, y
   * una orden sin motivo no enseña nada: enseña a obedecer.
   */
  ["motivo", "instructor", "por qué no se puede bajar así"],
  /*
   * **Y los ejercicios de emergencia**: la presentación antes, lo que se hace
   * durante y el cierre. Sin ellos, en el navegador de Enrique —sin voces del
   * sistema— el ejercicio sería mudo justo en lo que más importa, que es la
   * calma. Ver `src/flight/ejercicios.ts`.
   */
  [
    "ejercicio",
    "instructor",
    "los ejercicios de emergencia: antes, durante y después",
    // La tormenta, la autorrotación y las lecciones del helicóptero van al final de la lista: ver
    // `DE_LA_TORMENTA`, `DE_LA_AUTORROTACION` y `DE_LAS_LECCIONES_DEL_ROTOR`. Y lo que
    // «Se apaga el GPS» escribe delante de su frase, que se lee: ver `atenderAlGps`.
    // Y la carga suelta, que es nueva: ver `DE_LA_CARGA_SUELTA`. Y el tren de nariz: `DEL_TREN_DE_NARIZ`.
    // Y el fallo de radio: `DEL_FALLO_DE_RADIO`. Y el ave en el motor: `DEL_AVE`. Y el reventón al tomar: `DE_LA_RUEDA`.
    // Y el ave contra el parabrisas: `DEL_PARABRISAS`. Y el amerizaje: `DEL_AMERIZAJE`. Y el guion del simulador: `DEL_GUION_DEL_SIMULADOR`.
    // Y la cortante de viento en la final: `DE_LA_CORTANTE`.
    /^ejercicio\.(?:tormenta|autorrotacion|estacionario|par|efecto-suelo|carga|morro|tren-de-morro|radio|fallo-de-radio|reventon|reventon-al-tomar|rueda|ave|parabrisas|amerizaje|cortante)\.|^ejercicio\.gps\.integOk$|^ejercicio\.simulador\.(?:conTiempo|bienDos)$/,
  ],
  // Menos la de Teno, que es nueva y va al final: ver `DE_LA_MISION_DE_TENO`.
  ["mission", "instructor", "las misiones", /^mission\.(?:teno|creciente|niebla|traslado|gigantes|jesuiticas|sangre)\.|^mission\.foto$/],
  /*
   * Aquí estaba «la cuenta de la toma, en casa»: la instructora contando en
   * metros en los aviones sin radioaltímetro. Esa cuenta no existe en ninguna
   * cabina y se quitó con sus tomas; la cuenta es de la caja, en pies. Ver
   * `flight/avisos-de-altura.ts`.
   */
  /*
   * **Y lo que explican los paneles.**
   *
   * Estaban fuera con el argumento de que «se leen, no se oyen», y vale para
   * los créditos y los rótulos del hangar — pero no para el esquema del ala,
   * que es una explicación y **la explicación es el panel**. Quien tiene
   * cuatro años abre esa pantalla, ve el aire azul chupando por arriba y no
   * puede leer por qué. Cuatro frases de las que cambian según dónde esté el
   * tirador, que es justo lo que un instructor diría mirando por encima del
   * hombro.
   */
  ["ala.dice", "instructor", "lo que explica el esquema del ala"],
  /*
   * **Y lo que explica tocar una pieza del cuadro**, con el rincón de las
   * curiosidades del vuelo y lo que la instructora presenta la primera vez.
   * Por lo mismo que el ala: la explicación es la ventana, y a los cuatro años
   * la ventana se oye. Las palabras cortas y los nombres de los botones se
   * leen y no se graban. Ver `src/ui/explicaciones.ts`.
   */
  [
    "explica",
    "instructor",
    "lo que explica tocar una pieza del cuadro",
    /*
     * La palabra corta y los nombres de los botones se leen, no se dicen. Y
     * los sellos, el PAPI y los diales de la VMS van al final de la lista: ver
     * `DE_LOS_SELLOS`, `DE_LOS_INSTRUMENTOS` y `DE_LA_VMS`.
     */
    /\.corta$|^explica\.(oir|curiosidades)$|^explica\.sello\.|^explica\.foto\.|^explica\.a?papi\.|^explica\.(?:fli|rotor)\.|^explica\.rotor-[\w-]+\./,
  ],
  /*
   * **Y lo que se cuenta antes de volar y al tocar el avión**: cada sitio de
   * la vuelta al avión, por qué hoy mejor no salir y cada punto de la tarjeta
   * del avión. Se piden con la clave montada —`vuelta.${cosa}.voz`,
   * `parte.propone.${motivo}`—, y el lector de `.decir(` de más abajo no ve
   * una clave a medio escribir: se quedaban fuera de la lista sin decir nada.
   * El nombre y el globo de cada sitio de la vuelta se leen y no se dicen.
   */
  [
    "vuelta",
    "instructor",
    "la vuelta al avión antes de volar",
    /\.(nombre|globo)$|^vuelta\.(titulo|abrir|volver|seguir|lista)$/,
  ],
  ["parte.propone", "instructor", "por qué hoy mejor no salir, con el parte"],
  [
    "tarjeta.voz",
    "instructor",
    "lo que explica cada punto de la tarjeta del avión",
    // Lo de cada avión va al final: ver `DE_CADA_AVION`, `DEL_HELICOPTERO` y `DEL_UH_1H`.
    /^tarjeta\.voz\.(?:lucesPuntas|motorTurbo|rotor|plato|rotorDeCola|trenHelicoptero)$|^tarjeta\.voz\.(?:rotor|rotorDeCola)\./,
  ],
  /*
   * **La torre de Canarias va primero, y por eso el grupo más concreto gana.**
   *
   * Sus claves son `torre.canario.*` y empiezan por `torre.`, así que el grupo
   * de abajo se las llevaría con la voz paraguaya si el orden no importara.
   * Importa: gana el primero que reclame una clave. Ver `i18n/habla.ts`, que es
   * quien decide qué campos hablan así —todo lo que empieza por `GC`—.
   */
  /*
   * **Y lo que se ve por la ventanilla**, que antes no se grababa: era una
   * plantilla con el nombre en un hueco y la decía la voz del navegador —«muy
   * robótica, sin emoción»—. Ahora es una frase por sitio, escrita a mano. La
   * de la instructora va primero por lo mismo que la torre canaria: sus claves
   * empiezan también por `ventanilla.` y gana el primero que reclame una. Ver
   * `src/audio/ventanilla.ts`.
   */
  [
    "ventanilla.vos",
    "instructor",
    "lo que se ve por la ventanilla, dicho al lado en la avioneta",
  ],
  [
    "ventanilla",
    "comandante",
    "lo que se ve por la ventanilla, por la megafonía",
  ],
  [
    "comandante",
    "comandante",
    "la megafonía de cabina, para el pasaje",
    // Menos lo nuevo de la comandante, que va al final. Ver `DE_LA_COMANDANTE_VIVA`,
    // `DE_LA_TURBULENCIA_A_QUIEN_LA_OYE` y `DEL_VUELO_VIVO`.
    new RegExp(
      `${DE_LA_COMANDANTE_VIVA.source}|${DE_LA_TURBULENCIA_A_QUIEN_LA_OYE.source}|${DEL_VUELO_VIVO.source}|${DE_LA_COMANDANTE_DEL_LARGO.source}`,
    ),
  ],
  /*
   * **Y la tripulación de cabina**, con el habla del sitio como la torre: la
   * de Canarias va primero por lo mismo que allí, porque sus claves empiezan
   * también por `tripulacion.` y gana el primero que reclame una. Ver
   * `audio/servicio-a-bordo.ts`.
   */
  [
    "tripulacion.canario",
    "tripulacion-canarias",
    "la tripulación de cabina de Canarias, por megafonía",
  ],
  ["tripulacion", "tripulacion", "la tripulación de cabina, por megafonía"],
  // Menos los destellos de quien remonta, que van al final: ver `DEL_REGRESO`.
  ["torre.canario", "torre-canarias", "la torre de Canarias, que no vosea", DEL_REGRESO],
  ["torre", "torre", "la lámpara de la torre, dicha en casa", DEL_REGRESO],
  ["otro", "otro", "el otro avión de la frecuencia"],
  /*
   * **Y la persona de tierra**, por el cable del interfono, con el habla del
   * sitio como la torre y la tripulación: Celso en Asunción, Airam en las
   * islas. La de Canarias va primero por lo mismo que allí. Solo en el peldaño
   * de cabina, que es donde la instructora ya no cuenta el remolque. Ver
   * `hablaLaTierra` en `src/game.ts` y el ADR 0025.
   */
  ["tierra.canario", "tierra-canarias", "la persona de tierra en Canarias, por el interfono"],
  ["tierra", "tierra", "la persona de tierra, por el interfono"],
];

/**
 * Y los cantos de cabina, que no están en el diccionario porque no se traducen.
 *
 * Viven escritos en `game.ts` y en `avisos-de-altura.ts`; aquí se listan con
 * su identificador para que las grabaciones vuelvan con nombre. Son la mitad
 * del juego que suena a avión.
 */
const CABINA = [
  ["cabina.v1", "V one", "el punto de no retorno del despegue"],
  /*
   * «Rotate», y no «Vr».
   *
   * Es lo que se canta de verdad en una cabina: V1 se dice porque es un
   * número y una decisión, y la siguiente no se dice como número sino como
   * orden, porque es una acción — «rotate» es literalmente «levantá el
   * morro». Decir «Vr» en voz alta no lo dice nadie.
   */
  ["cabina.vr", "rotate", "la velocidad de rotación: tirar"],
  [
    "cabina.terrainPullUp",
    "terrain, pull up",
    "aviso de terreno, el más urgente",
  ],
  /*
   * **Y los dos del avisador que mira delante** (FLTA), que no son el de
   * debajo: la precaución, unos cuarenta o sesenta segundos antes de la
   * ladera, y el aviso, unos veinte o treinta. «Too low» es otro modo del
   * avisador y enseñaría otra cosa. Ver `flight/terreno-delante.ts`.
   */
  [
    "cabina.cautionTerrain",
    "caution terrain, caution terrain",
    "el avisador de terreno ve una ladera por delante: precaución",
  ],
  [
    "cabina.terrainAheadPullUp",
    "terrain ahead, pull up",
    "el avisador de terreno ve una ladera por delante: aviso",
  ],
  ["cabina.tooLow", "too low", "vas bajo sobre el terreno"],
  ["cabina.tooFast", "too fast", "veredicto de toma rápida"],
  ["cabina.offTheRunway", "off the runway", "tomaste fuera de la pista"],
  ["cabina.airspeed", "airspeed", "vas rápido en el aire"],
  /*
   * **Las tres que el juego ya dice y todavía no están tomadas.**
   *
   * Los tres estados los calcula el avión desde hace tiempo y los tres tienen
   * su luz en el panel; lo que no había era voz. Quien mira la pantalla se
   * enteraba y quien depende del sonido, no — un canal menos, y en los avisos
   * que más importan.
   *
   * Van aquí y **no** en `CLAVE_DE_CABINA` todavía, que es donde estaba el
   * círculo: aquella tabla tiene que cuadrar con el manifiesto en las dos
   * direcciones —una clave sin grabación apunta a un audio que no existe— así
   * que una frase nueva entra allí **con su toma**. Y esta lista es la que
   * dice qué tomar. Primero se piden aquí, luego se graban, y entonces se
   * apuntan allí.
   *
   * Hasta entonces el juego las dice con la voz del navegador, que es lo que
   * hay, y con su luz y su texto al lado.
   */
  /*
   * **Los tres cientos de en medio de la cuenta de altura.**
   *
   * Pedidos jugando: «se echa de menos un indicador de voz indicando la
   * aproximación y la distancia a tierra: five hundred, four hundred… fifty,
   * forty». Faltaban los tres de en medio, y `avisos-de-altura.ts` no podía
   * pedirlos: una cuenta en la que tres números los dice otra voz suena peor
   * que una cuenta corta.
   */
  ["cabina.fourHundred", "four hundred", "cuenta de altura en la toma"],
  ["cabina.threeHundred", "three hundred", "cuenta de altura en la toma"],
  ["cabina.twoHundred", "two hundred", "cuenta de altura en la toma"],
  /*
   * **Y los dos que miran cómo se vuela, no dónde se está.**
   *
   * «Sink rate» es bajar más deprisa de lo que esa altura aguanta; «bank
   * angle», ir demasiado inclinado. Los dos los calcula el avión desde
   * siempre y ninguno se decía. Ver `flight/avisos-de-actitud.ts`.
   */
  /*
   * **El tren, que el juego ya pedía en voz alta sin tener la toma.**
   *
   * `game.ts` canta «gear up» y «gear down» desde hace tiempo —ver
   * `avisaDelTren`— y como no estaban aquí, salían por el sintetizador del
   * navegador en mitad de una cabina que suena grabada. Es la misma avería que
   * ya tuvo `minimums`, por tercera vez.
   *
   * Y «positive rate» delante, que es la que las ata: en un avión de verdad se
   * canta al ver la subida asentada, y la respuesta es meter el tren. Sin
   * ella, «gear up» llega suelta.
   */
  ["cabina.positiveRate", "positive rate", "el avión sube de verdad: tren adentro"],
  ["cabina.gearUp", "gear up", "meté el tren"],
  ["cabina.gearDown", "gear down", "sacá el tren"],
  ["cabina.sinkRate", "sink rate", "bajás muy rápido para lo bajo que estás"],
  ["cabina.bankAngle", "bank angle", "el avión va demasiado inclinado"],
  ["cabina.stall", "stall, stall", "el ala dejó de sustentar"],
  /*
   * **El aviso de tráfico del TCAS**, tal cual lo dice cualquier cabina con
   * TCAS I o II: dos veces la palabra y nada más. Es precaución y no alarma,
   * así que va con la misma voz plana que el resto y sin prisa. Ver
   * `src/flight/tcas.ts`.
   */
  ["cabina.traffic", "traffic, traffic", "otro avión cerca: mirá dónde dice la pantalla"],
  /*
   * **Y la maniobra del TCAS II, el RA**, con las palabras de la versión 7.1:
   * las cuatro órdenes y el final. La misma voz plana que «traffic, traffic»:
   * una caja que pide algo, no una alarma. No van en `CLAVE_DE_CABINA`: se
   * piden por la orden del TCAS y solo con la toma puesta. Ver `VOZ_DEL_RA`
   * en `src/audio/cabina.ts` y `src/flight/tcas.ts`.
   */
  ["cabina.climbClimb", "climb, climb", "el TCAS pide subir para apartarse del otro"],
  ["cabina.descendDescend", "descend, descend", "el TCAS pide bajar para apartarse del otro"],
  [
    "cabina.monitorVerticalSpeed",
    "monitor vertical speed",
    "el TCAS pide no cambiar el ritmo: fuera de lo rojo del variómetro",
  ],
  ["cabina.levelOff", "level off, level off", "el TCAS pide dejar de subir o de bajar"],
  ["cabina.clearOfConflict", "clear of conflict", "el otro ya se aleja: se acabó la maniobra"],
  /*
   * **Y el RA completo**, con las palabras de la tabla 4 del folleto de la FAA
   * para la versión 7.1: cruzar la altura del otro, mantener lo que se lleva,
   * reforzar e invertir. Las de cruzar y las de invertir se dicen dos veces,
   * como las dice la caja; el «NOW» de la inversión, con su golpe, pero
   * escrito en minúsculas: en mayúsculas una voz inglesa puede deletrearlo,
   * que es lo que pasó con TORA. Ver
   * `reforzarOInvertir` en `src/flight/tcas.ts` y
   * `PENDIENTE-VOCES-cabina-2.md`.
   */
  [
    "cabina.climbCrossingClimb",
    "climb, crossing climb; climb, crossing climb",
    "el TCAS pide subir pasando por la altura del otro",
  ],
  [
    "cabina.descendCrossingDescend",
    "descend, crossing descend; descend, crossing descend",
    "el TCAS pide bajar pasando por la altura del otro",
  ],
  [
    "cabina.maintainVerticalSpeed",
    "maintain vertical speed, maintain",
    "el TCAS pide no aflojar: seguir subiendo o bajando como se va",
  ],
  [
    "cabina.maintainCrossingMaintain",
    "maintain vertical speed, crossing maintain",
    "el TCAS pide no aflojar, pasando por la altura del otro",
  ],
  ["cabina.increaseClimb", "increase climb, increase climb", "el TCAS pide subir más rápido"],
  [
    "cabina.increaseDescent",
    "increase descent, increase descent",
    "el TCAS pide bajar más rápido",
  ],
  [
    "cabina.climbClimbNow",
    "climb, climb now; climb, climb now",
    "el TCAS cambia la orden: ahora, subir, y ya",
  ],
  [
    "cabina.descendDescendNow",
    "descend, descend now; descend, descend now",
    "el TCAS cambia la orden: ahora, bajar, y ya",
  ],
  [
    "cabina.autopilotDisconnect",
    "autopilot disconnect",
    "el piloto automático se soltó y los mandos son tuyos otra vez",
  ],
  /*
   * **Y la del automático de los E-Jets**, que no dice «disconnect»: «auto-pilot,
   * auto-pilot» en el registrador del ERJ-170 de Shuttle America (NTSB,
   * AAR-08/01). Ver `VOZ_DEL_AUTOMATICO_DE_EMBRAER`.
   */
  [
    "cabina.autopilot",
    "autopilot, autopilot",
    "el piloto automático de un E-Jet se soltó y los mandos son tuyos otra vez",
  ],
  ["cabina.minimums", "minimums", "la altura de decisión: o la ves, o te vas"],
  /*
   * **El aviso de altitud de cabina**, con la palabra de la caja de Embraer:
   * «cabin», con la cabina por encima de diez mil pies. Solo en el avión que
   * lo dice con voz. Ver `src/flight/despresurizacion.ts`.
   */
  ["cabina.cabin", "cabin", "la cabina pasó de diez mil pies: se fue el aire"],
  ["cabina.slowDown", "slow down", "vas rápido en el suelo"],
  [
    "cabina.tooHighComeDown",
    "too high, come down",
    "te pasaste el aro por arriba",
  ],
  ["cabina.tooLowClimb", "too low, climb", "te pasaste el aro por abajo"],
  ["cabina.obstacleAhead", "obstacle ahead", "hay un edificio delante"],
  [
    "cabina.goAround",
    "going around. good decision",
    "te fuiste al aire: bien hecho",
  ],
  ["cabina.weHaveAProblem", "we have a problem", "se rompió el avión"],
  /*
   * **La orden de irse al aire, que no tenía toma.** La de arriba, con el
   * elogio detrás, es la de **después**; ésta es la de antes, seca, la que
   * se oye cuando el juego manda frustrar. Estaban las dos pidiendo la misma
   * grabación. Ver `CLAVE_DE_CABINA` en `src/audio/cabina.ts`.
   */
  ["cabina.goAroundOrder", "go around", "la orden de irse al aire"],
  /*
   * **Los de un motor que falla en el despegue**, que son de la tripulación:
   * quien lo ve lo canta, y antes de V1 se manda parar. Ver `fallaElMotor` en
   * `src/game.ts` y el ADR 0014.
   */
  ["cabina.engineFailure", "engine failure", "un motor se ha parado"],
  ["cabina.stop", "stop", "antes de V1: se para el despegue"],
  /*
   * **Y la carrera de aterrizaje**, lo que canta quien vigila al tocar en el
   * procedimiento normal de Boeing, *Landing Roll* (FCOM del 747-400,
   * NP.21.53): los aerofrenos arriba o no y los sesenta nudos, en el JAZ 120.
   * «Reversers normal» está grabada y no la canta nadie: el 747-400 mira las
   * reversas sin cantarlas. El JAZ 90 no canta ninguno: el SOPM de Embraer no
   * los lleva. Ver
   * `contarLaCarrera` en `src/game.ts` y `CANTOS_DE_LA_CARRERA` en
   * `src/audio/cabina.ts`. Aquí estaban los de Airbus, y en la flota no hay
   * ningún Airbus.
   */
  ["cabina.speedbrakesUp", "speedbrakes up", "al tocar: los aerofrenos, arriba"],
  ["cabina.speedbrakesNotUp", "speedbrakes not up", "al tocar: los aerofrenos no subieron"],
  ["cabina.reversersNormal", "reversers normal", "al tocar: las reversas, abiertas y en verde"],
  ["cabina.sixtyKnots", "sixty knots", "en la carrera: el anemómetro pasa por sesenta nudos"],
  // Y el aviso de velocidad baja, que el juego pedía sin toma.
  ["cabina.airspeedLow", "airspeed low", "vas lento para la configuración"],
  /*
   * **La cuenta del radioaltímetro, entera.** Los dos de arriba —el radar que
   * empieza a ver el suelo y los mil— se tomaron cuando la cuenta pasó a ser
   * de la caja y dejó de tener sentido recortarla. Y se fue «five», el cinco
   * de la cuenta en metros, que ningún radioaltímetro canta.
   */
  [
    "cabina.twentyFiveHundred",
    "twenty five hundred",
    "cuenta de la toma: el radar empieza a ver el suelo",
  ],
  ["cabina.oneThousand", "one thousand", "cuenta de la toma, en pies"],
  ["cabina.fiveHundred", "five hundred", "cuenta de la toma, en pies"],
  ["cabina.oneHundred", "one hundred", "cuenta de la toma, en pies"],
  ["cabina.fifty", "fifty", "cuenta de la toma, en pies"],
  ["cabina.forty", "forty", "cuenta de la toma, en pies"],
  ["cabina.thirty", "thirty", "cuenta de la toma, en pies"],
  ["cabina.twenty", "twenty", "cuenta de la toma, en pies"],
  ["cabina.ten", "ten", "cuenta de la toma, en pies"],
  /*
   * Al final y no junto a «gear down», para no renumerar el guion. Es la voz
   * del aviso del tren del E170: tren sin trabar con los flaps de aterrizar, o
   * con poco motor cerca del suelo (H170, ADR 0027).
   */
  ["cabina.landingGear", "landing gear", "el avión avisa que vas a aterrizar con el tren arriba"],
  /*
   * Los modos 3 y 5 del avisador de terreno (H175, ADR 0027): perder altura
   * después de despegar, e ir por debajo de la senda del ILS. El suave se graba
   * a volumen normal y el juego lo baja a la mitad.
   */
  ["cabina.dontSink", "don't sink, don't sink", "el avión avisa que perdés altura recién despegado"],
  ["cabina.glideslope", "glideslope", "el avión avisa que vas por debajo de la senda del ILS"],
  ["cabina.glideslopeGlideslope", "glideslope, glideslope", "el avión avisa que vas muy por debajo de la senda del ILS"],
];

/**
 * Y lo que dice la torre, que es lo mismo pasado por radio.
 *
 * Va aparte porque **lo que hace creíble una radio no es la voz, es el
 * filtro**: banda estrecha, un poco de saturación y el clic del final. Se
 * graba limpio y el efecto se pone después, así que estas frases se pueden
 * sacar de la misma sesión.
 */
/*
 * **Y éstas ya no se graban enteras: se montan.**
 *
 * Estaban aquí como cinco frases sueltas, de cuando la torre no sabía tu
 * matrícula. Ahora cada una es una receta —las letras de tu indicativo, el
 * número de pista y la orden— así que grabarlas enteras es pagar por un
 * fichero que además **tapa al montaje**: el pack busca por clave y encuentra
 * el churro antes que la receta. Lo que se graba son sus piezas, que están más
 * abajo en `TORRE_SOLO`. Ver `recetaDe` en `src/audio/banco-de-voz.ts`.
 */
const TORRE = [];

/**
 * El alfabeto aeronáutico, una sílaba por pieza.
 *
 * Es lo que convierte cinco frases en infinitas: con veintiséis piezas se monta
 * **cualquier** indicativo, y así el otro avión de la frecuencia deja de
 * llamarse siempre Zulu Papa Alfa Bravo Charlie. Se oyó jugando: «hay unas
 * pocas frases y en cada vuelo dice lo mismo».
 *
 * Y es exactamente lo que hace un GPS con el nombre de la calle. El mecanismo
 * de huecos —`{c1}`, `{c2}`…— llevaba construido y probado desde el principio
 * sin que lo usara nadie. Ver `recetaDe` en `src/audio/banco-de-voz.ts` y
 * `src/flight/matricula.ts`.
 *
 * **En castellano, no en inglés.** Quien lo dice es un piloto de la frecuencia
 * en Asunción o en Tenerife, no una torre internacional: dice «Alfa, Bravo,
 * Charlie» con su boca, que es lo que se oye en una radio de VFR local. Lo que
 * sí va en inglés es la fraseología de la torre, y eso ya está arriba.
 */
const FONETICO = [
  "Alfa",
  "Bravo",
  "Charlie",
  "Delta",
  "Echo",
  "Foxtrot",
  "Golf",
  "Hotel",
  "India",
  "Juliett",
  "Kilo",
  "Lima",
  "Mike",
  "November",
  "Oscar",
  "Papa",
  "Quebec",
  "Romeo",
  "Sierra",
  "Tango",
  "Uniform",
  "Victor",
  "Whiskey",
  "X-ray",
  "Yankee",
  "Zulu",
];

/**
 * Y las cifras, que en radio no se dicen como en la calle.
 *
 * «Niner» y no «nine», porque por una radio con ruido «nine» y «five» se
 * confunden y en alemán *nein* significa que no. Es de las cosas que suenan a
 * capricho hasta que se sabe por qué, y entonces ya no se olvidan. Con diez
 * piezas se dice el número de cualquier pista del mundo.
 */
const CIFRAS = [
  ["zero", "0"],
  ["one", "1"],
  ["two", "2"],
  ["three", "3"],
  ["four", "4"],
  ["five", "5"],
  ["six", "6"],
  ["seven", "7"],
  ["eight", "8"],
  ["niner", "9"],
];

/**
 * Lo que dice la torre **sin el indicativo ni el número de pista**.
 *
 * Igual que con el otro avión: pegados dentro de la grabación no se pueden
 * cambiar, y una torre que nunca te llama por tu nombre no es una torre, es un
 * altavoz. Separados, la receta los monta.
 */
const TORRE_SOLO = [
  ["torre.solo.runway", "runway", "antes del número de pista"],
  /*
   * Y el lado, para los aeropuertos con dos pistas paralelas: Gran Canaria
   * tiene la 03L y la 03R, y decir «zero three» a secas allí es no decir cuál.
   */
  ["lado.left", "left", "pista izquierda, donde hay dos paralelas"],
  ["lado.right", "right", "pista derecha"],
  ["lado.center", "center", "y la del medio, si algún día hay tres"],
  ["torre.solo.clearedTakeoff", "cleared for take-off", "el permiso"],
  ["torre.solo.clearedLand", "cleared to land", "el de llegada"],
  [
    "torre.solo.goAround",
    "go around, runway occupied",
    "la pista está ocupada",
  ],
  ["torre.solo.holdShort", "hold short of the runway", "pará en la doble raya"],
  /*
   * **Y con tu número en la fila de salida, o con la estela del que salió.**
   * La secuencia es información y no una autorización (Doc 4444, 12.3.4.14 b),
   * y «caution wake turbulence» es la expresión de la OACI (12.3.4.19 e). Ver
   * `elPorqueEnRadio` en `src/game.ts`.
   */
  [
    "torre.solo.holdShortNumberTwo",
    "hold short of the runway, number two for departure",
    "pará en la doble raya: sale uno antes que vos",
  ],
  [
    "torre.solo.holdShortNumberThree",
    "hold short of the runway, number three for departure",
    "pará en la doble raya: salen dos antes que vos",
  ],
  [
    "torre.solo.holdShortWake",
    "hold short of the runway, caution wake turbulence",
    "pará en la doble raya: el que salió deja estela",
  ],
  /*
   * **Y a quien se pasó la salida**: abandone por la próxima disponible. La
   * raya ya se rehacía sola por la siguiente; faltaba que la torre lo dijera
   * como se dice. Ver `decirSalPorLaSiguiente` en `src/game.ts`.
   */
  [
    "torre.solo.vacateNext",
    "vacate next available",
    "te pasaste la salida: dejá la pista por la próxima",
  ],
  /*
   * **Y a quien se queda parado en la pista** después de oír que había que
   * dejarla: la prisa, una vez por toma (Doc 4444, 12.3.4.24). Ver
   * `meterPrisaParaSalir` en `src/game.ts`.
   */
  [
    "torre.solo.expediteVacating",
    "expedite vacating",
    "parado en la pista después de oír que había que dejarla: con prisa",
  ],
  /*
   * **Y a quien aterrizó con la orden de irse al aire puesta**: que llame a la
   * torre por teléfono al llegar. Ver `aterrizoContraLaOrden` en `src/game.ts`.
   */
  [
    "torre.solo.landedWithoutClearance",
    "landed without clearance, call the tower by telephone on arrival",
    "aterrizó con la orden de irse al aire: que llame a la torre",
  ],
  /*
   * **Y el porqué de la espera**, detrás de la orden: la información de
   * tráfico que da una torre de verdad a quien deja en el punto de espera.
   * Ver `porQueEsperas` en `src/flight/turno-de-pista.ts`.
   */
  ["torre.solo.landingTraffic", "landing traffic", "se espera: uno viene a aterrizar"],
  ["torre.solo.departingTraffic", "departing traffic", "se espera: uno sale antes"],
  /*
   * **Y dar paso a uno que viene de frente por tu calle**, con quién detrás:
   * «give way to departing traffic», con la pieza de arriba. Ver
   * `decirQueDasPaso` en `src/game.ts` y `PENDIENTE-VOCES-rodaje-trafico.md`.
   */
  [
    "torre.solo.giveWay",
    "give way to",
    "dale paso al que viene de frente por tu calle; detrás, quién",
  ],
  ["torre.solo.lineUpWait", "line up and wait", "entrá y esperá en el eje"],
  /*
   * **Y al que la torre no deja salir de su puesto** mientras aterriza uno que
   * dejará la pista por su doble raya: «hold position», con el porqué detrás
   * —«landing traffic», que ya está—. Doc 4444, fraseología de rodaje; el
   * párrafo, por verificar. Ver `RETENIDO` en `src/flight/radio.ts` y
   * `PENDIENTE-VOCES-torre-trafico.md`.
   */
  [
    "torre.solo.holdPosition",
    "hold position",
    "esperá en tu puesto: uno aterriza y va a dejar la pista por tu doble raya; detrás, el porqué",
  ],
  /*
   * **Y a ti, una vuelta para esperar**, cuando el que va a salir tapa tu
   * salida de la pista y no se iría antes de que llegues: «orbit», con el
   * lado detrás —«left», «right», que ya están— y el porqué —«departing
   * traffic», también—. Doc 4444, 12.3.4, demorar aeronaves: «ORBIT (RIGHT,
   * or LEFT)»; el párrafo, por verificar. Ver `src/flight/salida-tapada.ts` y
   * `PENDIENTE-VOCES-torre-alarga.md`.
   */
  [
    "torre.solo.orbit",
    "orbit",
    "date una vuelta entera para esperar; detrás, hacia qué lado y el porqué",
  ],
  /*
   * El principio de la autorización; el límite —el campo— va en un hueco,
   * porque cambia con cada ruta. Ver `DESTINOS_EN_RADIO` más abajo.
   */
  ["torre.solo.clearedTo", "cleared to", "la autorización, antes del destino"],
  /*
   * **Y la autorización de altitud**: «climb to» y la altura detrás, que va en
   * un hueco. Ver `ALTURA` más abajo y `src/flight/autorizacion-de-altitud.ts`.
   */
  ["torre.solo.climbTo", "climb to", "la autorización de altitud, antes de la altura"],
  /*
   * **Y las de la otra punta y el socorro.** «Runway in use» va delante del
   * número de la pista en uso; «go around» a secas, delante de él, para
   * mandar al aire a quien viene por la otra cabecera —la pista no está
   * ocupada, así que «runway occupied» sería mentir—; y «roger, Mayday» es la
   * torre contestando a quien se quedó sin motor. Ver
   * `src/flight/la-otra-cabecera.ts` y `src/flight/sin-motor.ts`.
   */
  ["torre.solo.runwayInUse", "runway in use", "la pista en uso, antes de su número"],
  /*
   * Y remontar la pista (Doc 4444, 12.3.4.7 p), con su número detrás, en los
   * campos sin calle hasta la cabecera. Ver `contarPorDondeSeSale`.
   */
  ["torre.solo.backtrackRunway", "backtrack runway", "remontar la pista, antes de su número"],
  /*
   * **Y la salida desde la intersección**: la torre la ofrece —«advise able to
   * depart from runway one niner, intersection Alfa»— y, si la cuenta le da a
   * quien vuela, le da la pista que queda —«TORA runway one niner, from
   * intersection Alfa, two thousand niner hundred metres»— (AMC1 SERA.14001,
   * apéndice 1, 1.4.10 o y p; Doc 4444, 12.3.4.7 n a p). La calle va en un
   * hueco con el alfabeto y las cifras, y los metros con `METROS_EN_RADIO`.
   * Ver `contarPorDondeSeSale` en `src/game.ts`.
   */
  [
    "torre.solo.adviseAbleToDepart",
    "advise able to depart from runway",
    "la torre ofrece salir desde la intersección; detrás, la pista",
  ],
  ["torre.solo.intersection", "intersection", "detrás de la pista, antes del nombre de la calle"],
  [
    "torre.solo.toraRunway",
    "TORA runway",
    "la pista que queda desde la intersección, antes de su número",
  ],
  ["torre.solo.fromIntersection", "from intersection", "detrás de la pista, antes de la calle"],
  ["torre.solo.metres", "metres", "detrás de la pista que queda, en metros"],
  ["torre.solo.goAroundSolo", "go around", "al aire, sin más: el porqué va detrás"],
  /*
   * **Y el aviso de turbulencia de otro avión, retransmitido** a quien viene
   * detrás: «caution, moderate turbulence reported at flight level one two
   * zero by preceding traffic». La altura va en un hueco, con las piezas de
   * `ALTURA`. Los grados son los tres de la OACI; «fuerte» en el juego es la
   * severa. Ver `contarElPirep` en `src/game.ts`.
   */
  [
    "torre.solo.pirep.ligera",
    "caution, light turbulence reported at",
    "otro avión avisó de turbulencia ligera; detrás, la altura",
  ],
  [
    "torre.solo.pirep.moderada",
    "caution, moderate turbulence reported at",
    "otro avión avisó de turbulencia moderada; detrás, la altura",
  ],
  [
    "torre.solo.pirep.fuerte",
    "caution, severe turbulence reported at",
    "otro avión avisó de turbulencia fuerte; detrás, la altura",
  ],
  ["torre.solo.pirep.porDelante", "by preceding traffic", "quién avisó: el que va delante"],
  ["torre.solo.rogerMayday", "roger, Mayday", "la torre oyó la llamada de socorro"],
  // Y la de urgencia, que es la del cuatrimotor con un motor parado.
  ["torre.solo.rogerPanPan", "roger, Pan Pan", "la torre oyó la llamada de urgencia"],
  /*
   * **Y el relevo de frecuencia**: a quien sale de la zona de la torre se le
   * pasa a salida, de salida a control, de control a aproximación y de ahí
   * otra vez a la torre del campo al que se llega. «Contact» y la dependencia,
   * con tu indicativo delante, que va en la receta. La frecuencia de su AIP
   * va detrás, en el hueco `{frecuencia?}`, con las cifras de la torre y su
   * pieza DECIMAL: ver `DEL_RELEVO_CON_SU_CIFRA`, al final. Ver
   * `relevoDeFrecuencia` en `src/game.ts`.
   */
  ["torre.solo.contactDeparture", "contact departure", "dejás la zona de la torre: te habla salida"],
  ["torre.solo.contactControl", "contact Asunción control", "lejos del campo: te habla el control en ruta"],
  ["torre.solo.contactApproach", "contact approach", "cerca del campo al que vas: te habla aproximación"],
  ["torre.solo.contactTower", "contact tower", "entrás en la zona de la torre: te habla ella otra vez"],
  /*
   * Y la de «minimum fuel», que no es una emergencia: la torre lo ha oído y
   * dice si espera demora. Ver `declararCombustibleMinimo` en `src/game.ts`.
   */
  [
    "torre.solo.minimumFuel",
    "roger, minimum fuel, no delay expected",
    "la torre oyó «minimum fuel»: sin demora",
  ],
  /*
   * **Y el permiso para salir empujado del puesto de contacto** (Doc 4444,
   * 12.3.4.7: «pushback approved»), con la puesta en marcha, que es como se da
   * cuando se piden las dos a la vez. Tu indicativo delante, en la receta. Ver
   * `atenderAlRemolque` en `src/game.ts` y el ADR 0025.
   */
  [
    "torre.solo.pushback",
    "pushback and start-up approved",
    "pediste el tractor: te dejan salir empujado y arrancar",
  ],
  /*
   * **Y el del power-back** (H165): el turbohélice que sale marcha atrás con sus hélices de un «R» de Los Rodeos, con
   * los motores ya en marcha. Lo da Tenerife Norte GMC «in real time» (AD 2-GCXO, casilla 20.1.2 B y H). Tu indicativo
   * delante, en la receta. Ver `autorizarElEmpuje` en `src/game.ts`.
   */
  [
    "torre.solo.powerBack",
    "power-back approved",
    "pediste la marcha atrás: te dejan salir para atrás con las hélices",
  ],
  /*
   * **Y lo que dice un AFIS**, que informa y no autoriza: la pista libre u
   * ocupada detrás de su número, y «no reported traffic» detrás de la pista
   * en uso. Ver `DICE_UN_AFIS` en `src/audio/torre.ts`.
   */
  /*
   * **Y las aves en la final**: «caution» y el motivo, que es como da la OACI
   * la información esencial de aeródromo, y la altura detrás, que es una
   * pieza de la información de tráfico —`trafico.pies.*`—. Ver `avisoDeLaTorre`
   * en `src/flight/aviso-de-aves.ts`.
   */
  [
    "torre.solo.birdsOnFinal",
    "caution, flock of birds on final",
    "aves en la final; detrás, a cuántos pies",
  ],
  ["torre.solo.free", "free", "un AFIS: la pista, libre; detrás de su número"],
  ["torre.solo.occupied", "occupied", "un AFIS: la pista, ocupada; detrás de su número"],
  [
    "torre.solo.noReportedTraffic",
    "no reported traffic",
    "un AFIS: sin tráfico conocido, detrás de la pista en uso",
  ],
];

const METROS_EN_RADIO = [
  /*
   * **Y los metros de la pista que queda**, «two thousand niner hundred»: la
   * cifra de la torre y estas dos palabras. Van en un hueco, así que se
   * llaman igual en las dos torres, como el viento. Ver `metrosEnPiezas` en
   * `src/flight/matricula.ts`.
   */
  ["metros.thousand", "thousand", "los miles de la pista que queda, detrás de su cifra"],
  ["metros.hundred", "hundred", "los cientos de la pista que queda, detrás de su cifra"],
];

/**
 * **Y el viento, que va en toda autorización de pista.**
 *
 * Una torre de verdad lo da al autorizar a despegar y a aterrizar —«wind zero
 * five zero degrees, one two knots, runway zero five, cleared to land»—, y
 * las cifras ya estaban grabadas: faltaban las palabras de alrededor. Se
 * llaman igual en las dos torres, como las cifras y el lado, porque van en un
 * hueco y el hueco no sabe qué torre habla. Ver `vientoEnPiezas` en
 * `src/flight/matricula.ts`.
 */
const VIENTO = [
  ["viento.wind", "wind", "el viento, antes de la dirección"],
  ["viento.degrees", "degrees", "detrás de la dirección del viento"],
  ["viento.knots", "knots", "detrás de la fuerza del viento"],
  ["viento.calm", "calm", "sin viento: «wind calm»"],
  ["viento.variable", "variable", "viento sin dirección fija"],
];

/**
 * **Y las alturas de la autorización de altitud**, para las dos torres.
 *
 * Por encima de la transición, «flight level» y las tres cifras, que ya están
 * grabadas —con «niner»—; por debajo, los millares en pies, que son pocos: de
 * dos a seis mil, hasta la transición más alta de las dos, la de Canarias. Los
 * millares salen del propio juego. Ver `alturaEnRadio`.
 */
const autorizacion = readFileSync("src/flight/autorizacion-de-altitud.ts", "utf8");
const MILES_EN_PIES = (() => {
  const m = /MILES_EN_PIES\s*=\s*\[([^\]]*)\]/.exec(autorizacion);
  if (!m) throw new Error("no encuentro MILES_EN_PIES");
  return m[1].split(",").map((x) => Number(x.trim())).filter(Number.isFinite);
})();
const MILES_EN_INGLES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "niner"];
const ALTURA = [
  ["altura.nivel", "flight level", "delante de las tres cifras de un nivel"],
  ...MILES_EN_PIES.map((n) => [
    `altura.pies.${n}`,
    `${MILES_EN_INGLES[n]} thousand feet`,
    "una altitud por debajo de la transición",
  ]),
];

/** Y la pieza de cada letra, que es como se llama su fichero. */
const piezaFonetica = (letra) =>
  `fonetico.${letra.toLowerCase().replace("-", "")}`;

/**
 * Los cinco mensajes del otro avión **sin el indicativo delante**.
 *
 * El indicativo estaba pegado dentro de cada una de las cinco grabaciones, así
 * que no había forma de cambiarlo. Separado, la receta lo monta: las letras que
 * toquen y después el mensaje. Y «buenos días» lleva el indicativo detrás, que
 * es como se saluda por radio.
 */
/**
 * **La información de tráfico, en piezas**, para las dos torres.
 *
 * «Traffic, two o'clock, three miles, one thousand feet above»: se decía con
 * el texto montado y sin receta, así que la decía la voz del navegador —y en
 * Brave para Linux, nadie—. Aquí van las piezas que la montan: la palabra, las
 * doce horas del reloj, las millas de una a seis —hasta donde mira el TCAS— y
 * los pies de trescientos a mil doscientos, que es la banda en la que se
 * avisa. Ver `informacionEnPiezas` en `src/flight/informacion-de-trafico.ts`.
 *
 * Sin el habla en el nombre, como el viento: cada torre tiene su pack y las
 * dos graban `trafico.*` con el mismo nombre. Y las horas enteras, «two
 * o'clock», y no la cifra suelta: una hora del reloj no se dice cifra a
 * cifra. Los pies sí van como una altitud, con «niner».
 */
const HORAS = [
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
];
const MILLAS = ["one mile", "two miles", "three miles", "four miles", "five miles", "six miles"];
const CIENTOS = [
  [3, "three hundred feet"],
  [4, "four hundred feet"],
  [5, "five hundred feet"],
  [6, "six hundred feet"],
  [7, "seven hundred feet"],
  [8, "eight hundred feet"],
  [9, "niner hundred feet"],
  [10, "one thousand feet"],
  [11, "one thousand one hundred feet"],
  [12, "one thousand two hundred feet"],
];
const TRAFICO = [
  ["trafico.traffic", "traffic", "información de tráfico: empieza así"],
  ...HORAS.map((h, i) => [
    `trafico.hora.${i + 1}`,
    `${h} o'clock`,
    "dónde está el otro, en la hora del reloj",
  ]),
  ...MILLAS.map((m, i) => [`trafico.millas.${i + 1}`, m, "a qué distancia"]),
  ...CIENTOS.map(([n, pies]) => [`trafico.pies.${n}`, pies, "cuánto más alto o más bajo"]),
  ["trafico.above", "above", "va por encima"],
  ["trafico.below", "below", "va por debajo"],
  ["trafico.sameLevel", "same level", "va a tu misma altura"],
];

/**
 * **Y la instructora presenta nuestra matrícula al empezar**: «Nuestro avión
 * es Zulu Papa Alfa Romeo India. Así nos llama la torre». Se monta con las
 * letras del alfabeto en su voz —las de la torre están en inglés y por radio,
 * y esto lo dice ella sentada al lado— y dos trozos alrededor. Ver
 * `presentarLaMatricula` en `src/game.ts`.
 */
const INSTRUCTOR_SOLO = [
  ["matricula.nuestroAvion", "Nuestro avión es", "al empezar, antes de las letras de la matrícula"],
  ["matricula.asiNosLlama", "Así nos llama la torre.", "y detrás de las letras"],
];

const OTRO_SOLO = [
  ["otro.solo.buenosDias", "Buenos días,", "el saludo, antes del indicativo"],
  ["otro.solo.rodando", "rodando a la cabecera", "sale del puesto"],
  ["otro.solo.enCola", "viento en cola", "entra en el circuito"],
  ["otro.solo.final", "en final", "ya viene a la pista"],
  ["otro.solo.pistaLibre", "pista libre", "y la deja"],
  ["otro.solo.powerBack", "solicito power-back", "pide salir marcha atrás con sus hélices, en Los Rodeos (H166)"],
];

/*
 * **Y el aviso de turbulencia del otro avión, en inglés**: «for your
 * information, moderate turbulence at flight level one two zero», que es como
 * se dice en cualquier frecuencia del mundo. Detrás va la altura, y para ella
 * el otro avión necesita las piezas de `ALTURA` y las cifras, que hasta ahora
 * solo tenían las torres. Ver `contarElPirep` en `src/game.ts`.
 */
const OTRO_EN_INGLES = [
  [
    "otro.solo.pirep.ligera",
    "for your information, light turbulence at",
    "avisa de turbulencia ligera; detrás, la altura",
  ],
  [
    "otro.solo.pirep.moderada",
    "for your information, moderate turbulence at",
    "avisa de turbulencia moderada; detrás, la altura",
  ],
  [
    "otro.solo.pirep.fuerte",
    "for your information, severe turbulence at",
    "avisa de turbulencia fuerte; detrás, la altura",
  ],
];

/*
 * **El otro avión ya no vive aquí.**
 *
 * Sus cinco frases estaban escritas en este guion, y eso duró hasta que el
 * juego empezó a decirlas de verdad: entonces había dos copias del mismo
 * texto y una de ellas —la de aquí— seguía diciendo «viento en cola para la
 * uno cinco» cuando la del juego ya no nombraba ninguna pista. Ahora salen
 * del diccionario, como las del instructor, y no hay dos.
 *
 * Ver `otro.*` en `src/i18n/es-PY.ts` y `src/flight/radio.ts`.
 */

const claves = (ruta) => {
  const s = readFileSync(ruta, "utf8");
  const salida = new Map();
  /*
   * **Y el guion cuenta como parte de la clave.**
   *
   * Esto decía `[\w.]+`, y `\w` no incluye el guion: toda clave con guion se
   * caía de la lista **sin decir nada**. El día que la comandante tuvo una
   * llegada por aeródromo se llevó por delante a diez de los diecisiete
   * —`la-palma`, `el-hierro`, `la-gomera`, `tenerife-norte`…— y el recuento
   * seguía dando un número creíble, que es lo que lo hace peligroso: se paga
   * una tanda de estudio a la que le faltan diez frases y no se nota hasta que
   * el juego aterriza en La Palma y calla.
   */
  for (const m of s.matchAll(/"([\w.-]+)":\s*\n?\s*"((?:[^"\\]|\\.)*)"/g)) {
    salida.set(m[1], m[2]);
  }
  return salida;
};

const es = claves("src/i18n/es-PY.ts");

/**
 * Las otras formas de decir cada cosa, leídas de `src/audio/variantes.ts`.
 *
 * Se saca del fuente con una expresión regular en vez de importarlo porque
 * este guion corre en Node a pelo y aquello es TypeScript. La forma del
 * fichero es una tabla de literales, así que basta.
 */
const variantes = (() => {
  const fuente = readFileSync("src/audio/variantes.ts", "utf8");
  const cuerpo = fuente.slice(
    fuente.indexOf("VARIANTES:"),
    fuente.indexOf("export function cuantasFormas"),
  );
  const salida = new Map();
  for (const m of cuerpo.matchAll(/"([\w.-]+)":\s*\[([\s\S]*?)\]/g)) {
    const textos = [...m[2].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((x) => x[1]);
    if (textos.length) salida.set(m[1], textos);
  }
  return salida;
})();

mkdirSync(SALIDA, { recursive: true });

let filas = [];
/** Las claves que ya tienen voz asignada. Ver el bucle. */
const yaPuestas = new Set();
let total = 0;
for (const [grupo, voz, para, salvo] of HABLADOS) {
  for (const [k, v] of es) {
    // Lo del grupo que se lee y no se dice, si el grupo lo aparta.
    if (salvo?.test(k)) continue;
    /*
     * El grupo se compara por **el principio de la clave**, no solo por el
     * primer trozo. `vuelo` coge todo `vuelo.*` como siempre, y `ala.dice`
     * coge las cuatro explicaciones del esquema del ala sin arrastrar sus
     * rótulos —«Ángulo del ala», «Velocidad»—, que son etiquetas de mando y
     * no algo que nadie diga en voz alta.
     */
    if (k !== grupo && !k.startsWith(`${grupo}.`)) continue;
    // Y una clave la graba **una sola voz**: gana el grupo más concreto, que
    // es el que va antes en la tabla. Sin esto, la torre canaria se grabaría
    // dos veces, una con cada voz, y el pack no sabría cuál poner.
    if (yaPuestas.has(k)) continue;
    yaPuestas.add(k);
    filas.push({ id: k, voz, idioma: "es-PY", texto: v, para });
    total += v.length;
    /*
     * **Y las otras formas de decirlo**, si esta frase tiene.
     *
     * Salen de `src/audio/variantes.ts`, que es donde se escriben, para que
     * añadir una variante sea escribirla y volver a grabar — sin una segunda
     * lista que se quede vieja. La primera forma es la de `i18n` y se llama
     * como la clave; las demás llevan su número.
     */
    for (const [n, otra] of (variantes.get(k) ?? []).entries()) {
      if (VARIANTES_AL_FINAL.has(k)) break;
      filas.push({
        id: `${k}~${n + 2}`,
        voz,
        idioma: "es-PY",
        texto: otra,
        para: `${para} · otra forma de decirlo`,
      });
      total += otra.length;
    }
  }
}
for (const [id, texto, para] of CABINA) {
  filas.push({ id, voz: "cabina", idioma: "en", texto, para });
  total += texto.length;
}
for (const [id, texto, para] of TORRE) {
  filas.push({ id, voz: "torre", idioma: "en", texto, para });
  total += texto.length;
}
for (const letra of FONETICO) {
  filas.push({
    id: piezaFonetica(letra),
    voz: "otro",
    idioma: "es",
    texto: letra,
    para: "una letra del indicativo",
  });
  total += letra.length;
}
for (const [id, texto, para] of INSTRUCTOR_SOLO) {
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}
for (const letra of FONETICO) {
  filas.push({
    id: piezaFonetica(letra),
    voz: "instructor",
    idioma: "es-PY",
    texto: letra,
    para: "una letra de nuestra matrícula, dicha al empezar",
  });
  total += letra.length;
}
for (const [id, texto, para] of OTRO_SOLO) {
  filas.push({ id, voz: "otro", idioma: "es", texto, para });
  total += texto.length;
}
for (const [id, texto, para] of [...OTRO_EN_INGLES, ...ALTURA]) {
  filas.push({ id, voz: "otro", idioma: "en", texto, para: `${para}, en el aviso de turbulencia` });
  total += texto.length;
}
for (const [palabra, cifra] of CIFRAS) {
  filas.push({
    id: `cifra.${cifra}`,
    voz: "otro",
    idioma: "en",
    texto: palabra,
    para: "una cifra del nivel, en el aviso de turbulencia",
  });
  total += palabra.length;
}
/*
 * **Y la torre también monta.** El alfabeto y las cifras, para poder llamar a
 * cada uno por su matrícula y nombrar la pista en uso. Es inglés aeronáutico y
 * se dice igual en Tenerife que en Asunción, así que lo graba **una** voz y
 * vale para los dos campos. Ver `i18n/habla.ts`.
 */
for (const letra of FONETICO) {
  filas.push({
    id: piezaFonetica(letra),
    voz: "torre",
    idioma: "en",
    texto: letra,
    para: "una letra de la matrícula",
  });
  total += letra.length;
}
for (const [palabra, cifra] of CIFRAS) {
  filas.push({
    id: `cifra.${cifra}`,
    voz: "torre",
    idioma: "en",
    texto: palabra,
    para: "una cifra del número de pista",
  });
  total += palabra.length;
}
for (const [id, texto, para] of [
  ...TORRE_SOLO,
  ...VIENTO,
  ...METROS_EN_RADIO,
  ...TRAFICO,
  ...ALTURA,
]) {
  filas.push({ id, voz: "torre", idioma: "en", texto, para });
  total += texto.length;
}
/*
 * **Y la lámpara verde nombra la pista, como la fraseología de verdad**:
 * «pista dos cero, autorizado a despegar» en tierra, y en el aire, que en las
 * señales de luz de verdad es otra cosa, «autorizado para aterrizar». Decía
 * «podés entrar» y «podés aterrizar» sin decir por dónde. Va troceada como
 * las demás de la lámpara —la matrícula y la pista las pone la receta—, en
 * las dos voces de torre, con sus cifras en castellano: las de la radio en
 * inglés son otras. Ver `pistaEnCastellano` en `src/flight/matricula.ts`.
 *
 * **Y la roja, también en fraseología**: «mantenga fuera de pista» y sus
 * cifras detrás. Decía «esperá acá». Las palabras son las mismas en las dos
 * torres: salen del Doc 4444 en español, que publican igual la DINAC y
 * España. Ver `torre.roja` en `src/i18n/es-PY.ts`.
 */
const EN_EL_AIRE =
  "la lámpara verde con el avión en el aire: autorizado para aterrizar";
const EN_TIERRA = "la lámpara verde en el punto de espera: autorizado a despegar";
const DE_LA_PISTA = "la pista que nombra la verde, antes de su número";
const EN_ESPERA =
  "la lámpara roja en el punto de espera: no entrar; detrás, las cifras de la pista";
const AL_AIRE = "la lámpara roja en el aire: la orden de irse al aire";
const CIFRAS_EN_CASTELLANO = [
  "cero",
  "uno",
  "dos",
  "tres",
  "cuatro",
  "cinco",
  "seis",
  "siete",
  "ocho",
  "nueve",
];
const LADOS_EN_CASTELLANO = ["izquierda", "derecha", "central"];
/*
 * Y la de a dónde se va, antes de rodar: la autorización con su límite,
 * «autorizado a» y el campo en un hueco. Ver `autorizarLaRuta` en
 * `src/game.ts`.
 */
const A_DONDE = "a dónde se va, antes de rodar; el campo va detrás";
/*
 * Y lo que dice un AFIS en castellano, en los cuatro peldaños y en las dos
 * voces: no autoriza, informa. Sin voseo que cambiar, así que las mismas
 * palabras en las dos. Ver `luzDeTorre` en `src/game.ts`.
 */
const DE_UN_AFIS = [
  ["afisLibre", "pista libre", "un AFIS: la pista está libre, y decidís vos"],
  ["afisOcupada", "pista ocupada", "un AFIS: hay alguien en la pista"],
  ["afisSinTrafico", "sin tráfico conocido", "un AFIS: no sabe de nadie más"],
  ["afisTraficoAterriza", "tráfico aterrizando", "un AFIS: viene uno a aterrizar"],
  ["afisTraficoDespega", "tráfico despegando", "un AFIS: sale uno antes"],
];
const LAMPARA_SOLO = [
  ...["torre", "torre-canarias"].flatMap((voz) => {
    const solo = voz === "torre" ? "torre.solo" : "torre.canario.solo";
    return [
      [voz, `${solo}.pista`, "pista", DE_LA_PISTA],
      [voz, `${solo}.autorizadoDespegar`, "autorizado a despegar", EN_TIERRA],
      [voz, `${solo}.autorizadoParaAterrizar`, "autorizado para aterrizar", EN_EL_AIRE],
      [voz, `${solo}.mantengaFuera`, "mantenga fuera de pista", EN_ESPERA],
      /*
       * Y lo que se dice después de aterrizar, en castellano como la lámpara:
       * la prisa por dejar la pista (RD 1180/2018, 1.4.21 c) y a quien bajó
       * contra la orden de irse al aire. La matrícula va delante, en la receta.
       */
      [
        voz,
        `${solo}.acelereAbandono`,
        "acelere abandono de pista",
        "parado en la pista después de oír que había que dejarla: con prisa",
      ],
      [
        voz,
        `${solo}.aterrizoSinPermiso`,
        "aterrizó sin autorización; llame a la torre por teléfono a su llegada",
        "aterrizó con la orden de irse al aire: que llame a la torre",
      ],
      [voz, `${solo}.autorizadoA`, "autorizado a", A_DONDE],
      // Y la orden de irse al aire, que cambia de palabras con el reglamento:
      // «ida al aire» en Paraguay, «motor y al aire» en España.
      voz === "torre"
        ? [voz, `${solo}.idaAlAire`, "ida al aire", AL_AIRE]
        : [voz, `${solo}.motorYAlAire`, "motor y al aire", AL_AIRE],
      ...CIFRAS_EN_CASTELLANO.map((c, n) => [
        voz,
        `cifra.es.${n}`,
        c,
        "una cifra de la pista, en castellano",
      ]),
      ...LADOS_EN_CASTELLANO.map((l) => [
        voz,
        `lado.es.${l}`,
        l,
        "el lado de la pista, donde hay dos paralelas",
      ]),
    ];
  }),
  ...DE_UN_AFIS.flatMap(([id, texto, para]) => [
    ["torre", `torre.solo.${id}`, texto, para],
    ["torre-canarias", `torre.canario.solo.${id}`, texto, para],
  ]),
];
for (const [voz, id, texto, para] of LAMPARA_SOLO) {
  filas.push({ id, voz, idioma: "es", texto, para });
  total += texto.length;
}

/*
 * **Y el nombre de cada destino, dicho por la torre que lo nombra.**
 *
 * Salen de las claves `lugar.*` del diccionario, que es donde se escriben,
 * y los graba solo la torre desde la que se puede ir allí: a Lanzarote se
 * va desde Canarias y a Encarnación desde Paraguay, así que grabar los doce
 * con las dos voces sería pagar por nombres que nadie va a pedir. La regla
 * es la de `hablaDe`: los campos canarios son los que tienen un indicativo
 * `GC`, y aquí se escriben por su `id` porque este guion no lee los
 * aeródromos.
 */
const CANARIOS = new Set([
  "tenerife-norte",
  "tenerife-sur",
  "gran-canaria",
  "lanzarote",
  "fuerteventura",
  "la-palma",
  "el-hierro",
  "la-gomera",
]);
for (const [k, v] of es) {
  if (!k.startsWith("lugar.")) continue;
  const id = k.slice("lugar.".length);
  filas.push({
    id: `destino.${id}`,
    voz: CANARIOS.has(id) ? "torre-canarias" : "torre",
    idioma: "es",
    texto: v,
    para: "el destino, en la autorización de la torre",
  });
  total += v.length;
}

/*
 * **Y la torre de Canarias dice lo mismo, con su voz.**
 *
 * Aquí había un agujero que se oía y nadie había medido: en Tenerife la
 * lámpara la dice la voz canaria —«Puedes entrar»— y un segundo después la
 * radio dice «cleared for take-off» con la voz de torre general. La misma
 * torre, dos personas. Se oyó jugando: «voz de hombre primero y luego de
 * mujer».
 *
 * El inglés aeronáutico se dice igual en Tenerife que en Asunción, sí — pero
 * **no lo dice la misma persona**, y eso es lo que se nota. Así que la torre
 * canaria graba su juego entero: su alfabeto, sus cifras y sus cinco órdenes.
 * Cuarenta y cuatro piezas para que una torre suene a una torre.
 */
for (const letra of FONETICO) {
  filas.push({
    id: piezaFonetica(letra),
    voz: "torre-canarias",
    idioma: "en",
    texto: letra,
    para: "una letra de la matrícula, dicha en Canarias",
  });
  total += letra.length;
}
for (const [palabra, cifra] of CIFRAS) {
  filas.push({
    id: `cifra.${cifra}`,
    voz: "torre-canarias",
    idioma: "en",
    texto: palabra,
    para: "una cifra del número de pista, dicha en Canarias",
  });
  total += palabra.length;
}
/*
 * **Lo que la torre canaria dice con otras palabras.** El aviso de aves lo da
 * sin «flock of»: su pieza se grabó más corta el día que la cuenta de voces se
 * quedó sin saldo, y las dos formas dan la misma información —«caution» y el
 * motivo—. Si se regraba, se iguala aquí y en `CUIDADO_AVES_EN_FINAL`, en
 * `src/flight/aviso-de-aves.ts`.
 */
const EN_CANARIAS_SE_DICE = {
  "torre.solo.birdsOnFinal": "caution, birds on final",
  // Y el control en ruta de allí, que es el de Canarias.
  "torre.solo.contactControl": "contact Canarias control",
};
for (const [id, texto, para] of [
  ...TORRE_SOLO,
  ...VIENTO,
  ...METROS_EN_RADIO,
  ...TRAFICO,
  ...ALTURA,
]) {
  const suyo = EN_CANARIAS_SE_DICE[id] ?? texto;
  filas.push({
    // Las claves llevan el habla en medio para no pisarse con las de casa.
    // Ver `comoSeDiceAqui` en `i18n/habla.ts`.
    id: id.startsWith("torre.") ? id.replace("torre.", "torre.canario.") : id,
    voz: "torre-canarias",
    idioma: "en",
    texto: suyo,
    para: `${para}, en Canarias`,
  });
  total += suyo.length;
}

/*
 * **Y los trozos con número de la comandante**: cuánto dura el vuelo, a qué
 * altura se va, cuánto falta y cuántos grados hay allí.
 *
 * Cambian con cada vuelo, así que se montan —ver
 * `src/audio/partes-de-la-comandante.ts`—; pero cada trozo es **una frase
 * entera con su número dentro**, y no el número suelto, porque un «diez»
 * pegado en mitad de una frase de megafonía se nota al instante. La plantilla
 * sale del diccionario —`comandante.minutos`: «Vamos a aterrizar en unos {n}
 * minutos.»— y aquí se rellena con el número **en letras**, que es como se
 * lee sin tropezar. Los números que existen salen del propio juego, así que
 * no hay una segunda lista que se quede vieja.
 */
const partes = readFileSync("src/audio/partes-de-la-comandante.ts", "utf8");
const niveles = readFileSync("src/flight/nivel-de-crucero.ts", "utf8");
const numeroDe = (fuente, nombre) => {
  const m = new RegExp(`export const ${nombre}\\s*=\\s*(-?\\d+)`).exec(fuente);
  if (!m) throw new Error(`no encuentro ${nombre}`);
  return Number(m[1]);
};
const MINUTOS = (() => {
  const m = /MINUTOS_QUE_SE_DICEN\s*=\s*\[([^\]]*)\]/.exec(partes);
  if (!m) throw new Error("no encuentro MINUTOS_QUE_SE_DICEN");
  return m[1].split(",").map((x) => Number(x.trim())).filter(Number.isFinite);
})();
const PRIMER_NIVEL = numeroDe(partes, "PRIMER_NIVEL");
const ULTIMO_NIVEL = numeroDe(niveles, "HASTA") / 1000;
const MAS_FRIO = numeroDe(partes, "MAS_FRIO");
const MAS_CALOR = numeroDe(partes, "MAS_CALOR");

/**
 * Un número en letras, delante de un nombre masculino —minutos, grados, mil
 * pies—: «un grado», «veintiún minutos», «treinta y un mil». Hasta noventa y
 * nueve, que es lo que hace falta.
 */
const UNIDADES = [
  "cero", "un", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho",
  "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis",
  "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiún", "veintidós",
  "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete",
  "veintiocho", "veintinueve",
];
const DECENAS = { 3: "treinta", 4: "cuarenta", 5: "cincuenta", 6: "sesenta",
  7: "setenta", 8: "ochenta", 9: "noventa" };
function enLetras(n) {
  if (n < 30) return UNIDADES[n];
  const d = DECENAS[Math.floor(n / 10)];
  const u = n % 10;
  return u === 0 ? d : `${d} y ${UNIDADES[u]}`;
}

/** La plantilla con el número puesto, y el singular arreglado. */
const conNumero = (plantilla, n) =>
  plantilla.replace("{n}", enLetras(n)).replace(/\bun grados\b/, "un grado");

const CON_NUMERO = [
  ["comandante.minutos", "comandante.minutos", MINUTOS, "cuánto falta para aterrizar, al empezar a bajar"],
  ["comandante.previsto.vuelo", "comandante.previsto.vuelo", MINUTOS, "cuánto dura el vuelo, detrás de la bienvenida"],
  [
    "comandante.previsto.nivel",
    "comandante.previsto.nivel",
    Array.from({ length: ULTIMO_NIVEL - PRIMER_NIVEL + 1 }, (_, i) => PRIMER_NIVEL + i),
    "a qué altura se va, detrás de la bienvenida",
  ],
  [
    "comandante.temperatura",
    "comandante.temperatura",
    Array.from({ length: MAS_CALOR + 1 }, (_, i) => i),
    "la temperatura del destino, al empezar a bajar",
  ],
  [
    "comandante.temperaturaBajoCero",
    "comandante.temperatura.menos",
    Array.from({ length: -MAS_FRIO }, (_, i) => i + 1),
    "la temperatura del destino, bajo cero",
  ],
];
for (const [plantilla, prefijo, numeros, para] of CON_NUMERO) {
  const texto = es.get(plantilla);
  if (!texto) throw new Error(`falta la plantilla ${plantilla} en es-PY`);
  for (const n of numeros) {
    const conSuNumero = conNumero(texto, n);
    filas.push({
      // Las de bajo cero van pegadas a su número —`menos3`— y las demás con
      // un punto delante, que es como las pide el juego. Ver `piezaDeGrados`.
      id: prefijo.endsWith(".menos") ? `${prefijo}${n}` : `${prefijo}.${n}`,
      voz: "comandante",
      idioma: "es-PY",
      texto: conSuNumero,
      para,
    });
    total += conSuNumero.length;
  }
}

/*
 * **Y el número de la marca rosa, en la voz de la instructora**: «Son
 * trescientos noventa kilómetros por hora.», detrás del paso de velocidad del
 * peldaño de las cifras. Una frase entera por cifra, como los trozos de la
 * comandante, y solo las cifras que el juego puede pedir: salen de
 * `KMH_QUE_SE_DICEN`, que la prueba de `src/flight/velocidad-dicha.test.ts`
 * saca de la escalera de los seis aviones. Ver `decirElPaso` en `src/game.ts`.
 */
const velocidades = readFileSync("src/flight/velocidad-dicha.ts", "utf8");
const KMH = (() => {
  const m = /KMH_QUE_SE_DICEN\s*=\s*\[([^\]]*)\]/.exec(velocidades);
  if (!m) throw new Error("no encuentro KMH_QUE_SE_DICEN");
  // Y las que esperan su toma, que para eso esta es la lista de lo que hay que grabar.
  const esperan = /KMH_QUE_ESPERAN_SU_TOMA\s*=\s*\[([^\]]*)\]/.exec(velocidades);
  return [m[1], esperan?.[1] ?? ""]
    .flatMap((l) => l.split(","))
    .map((x) => Number(x.trim()))
    .filter((n) => n > 0);
})();
/** Las centenas, en masculino: «doscientos kilómetros». */
const CENTENAS = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos",
  "seiscientos", "setecientos", "ochocientos", "novecientos"];
/** Un número hasta novecientos noventa y nueve, en letras y en masculino. */
function enLetrasConCientos(n) {
  if (n < 100) return enLetras(n);
  if (n === 100) return "cien";
  const resto = n % 100;
  const centena = CENTENAS[Math.floor(n / 100)];
  return resto === 0 ? centena : `${centena} ${enLetras(resto)}`;
}
{
  const plantilla = es.get("vuelo.paso.velocidad");
  if (!plantilla) throw new Error("falta la plantilla vuelo.paso.velocidad en es-PY");
  for (const n of KMH) {
    const texto = plantilla.replace("{n}", enLetrasConCientos(n));
    filas.push({
      id: `vuelo.paso.velocidad.${n}`,
      voz: "instructor",
      idioma: "es-PY",
      texto,
      para: "el número de la marca rosa, detrás del paso de velocidad, en Taguató",
    });
    total += texto.length;
  }
}

/*
 * **Y la autorización de altitud en castellano**: «ascienda a tres mil pies»,
 * «suba a…» en Canarias. Una frase entera por millar, como los niveles de la
 * comandante, y en la voz de cada torre; pero solo **hasta la transición de
 * esa torre**, que por encima ya no se dice en pies sino en nivel —y el
 * principio del nivel, «ascienda a nivel de vuelo», se graba solo, por venir
 * del diccionario sin hueco—. Los millares y las transiciones salen del
 * propio juego: ver `alturaEnCastellano` en
 * `src/flight/autorizacion-de-altitud.ts`.
 */
for (const [voz, plantilla, transicion] of [
  ["torre", "torre.solo.subir", numeroDe(autorizacion, "TRANSICION_PARAGUAY")],
  ["torre-canarias", "torre.canario.solo.subir", numeroDe(autorizacion, "TRANSICION_CANARIAS")],
]) {
  const texto = es.get(plantilla);
  if (!texto) throw new Error(`falta la plantilla ${plantilla} en es-PY`);
  for (const n of MILES_EN_PIES.filter((m) => m * 1000 <= transicion)) {
    const conSuNumero = conNumero(texto, n);
    filas.push({
      id: `${plantilla}.${n}`,
      voz,
      idioma: "es",
      texto: conSuNumero,
      para: "la altura que autoriza el control, en pies por debajo de la transición",
    });
    total += conSuNumero.length;
  }
}

/*
 * **Y lo que el juego dice sin estar en ningún grupo.**
 *
 * La lista se hacía solo por familias —`vuelo.*` la instructora, `torre.*` la
 * torre— y por tablas escritas aquí, así que una clave de otra familia que
 * acababa en una boca no la grababa nadie: la lámpara decía «¡Al aire!» con
 * la palabra de la tarjeta, `palabra.alAire`, y donde el navegador no tiene
 * voz la orden de irse al aire no sonaba. Y nada lo decía.
 *
 * Así que se mira el propio juego: cada `.decir(` del código, las claves que
 * lleva escritas y las de las variables que le llegan —la declaración más
 * cercana, tres saltos como mucho—. Lo que llega así y no está en la lista se
 * añade con la voz de quien lo dice; lo que lleva hueco tiene que tener
 * receta, y si no, se avisa. Las `palabra.*` que se pasan a `avisoCon` o a
 * `rotulo` son el rótulo corto de la tarjeta, no algo que se diga.
 */
const QUIEN_DICE = { instructor: "instructor", torre: "torre", otroAvion: "otro" };
/*
 * Las que se montan de otras piezas. Una receta que es ella misma
 * —`gafas.ganadas` → `gafas.ganadas`— es una grabación, y esa sí va en la
 * lista.
 */
const montadas = new Set(
  readdirSync("crudo").flatMap((v) => {
    const donde = join("crudo", v, "recetas.json");
    if (!existsSync(donde)) return [];
    return Object.entries(JSON.parse(readFileSync(donde, "utf8")))
      .filter(([clave, piezas]) => piezas.length !== 1 || piezas[0] !== clave)
      .map(([clave]) => clave);
  }),
);
const fuentes = [];
(function recorrer(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) {
      if (!["i18n", "dev"].includes(n)) recorrer(p);
    } else if (p.endsWith(".ts") && !p.endsWith(".test.ts")) fuentes.push(p);
  }
})("src");
/** Dónde se cierra lo que se abre en `desde`, contando paréntesis. */
const cierre = (s, desde) => {
  let i = desde;
  for (let prof = 1; i < s.length && prof > 0; i++) {
    if ("([{".includes(s[i])) prof++;
    else if (")]}".includes(s[i])) prof--;
  }
  return i;
};
/** Las claves del diccionario escritas en un trozo, sin los rótulos cortos. */
const clavesEn = (trozo) => {
  let limpio = trozo;
  for (const m of trozo.matchAll(/\b(?:avisoCon|rotuloCompuesto|rotulo)\(/g)) {
    const dentro = trozo.slice(m.index, cierre(trozo, m.index + m[0].length));
    limpio = limpio.replace(dentro, dentro.replace(/"palabra\.[\w.-]+"/g, '""'));
  }
  return [...limpio.matchAll(/"([\w.-]+)"/g)].map((m) => m[1]).filter((k) => es.has(k));
};
const dichas = new Map();
for (const f of fuentes) {
  const s = readFileSync(f, "utf8");
  for (const m of s.matchAll(/(\w+)\.decir\(/g)) {
    const voz = QUIEN_DICE[m[1]] ?? null;
    const cola = [[s.slice(m.index, cierre(s, m.index + m[0].length)), m.index, 0]];
    const vistas = new Set();
    while (cola.length) {
      const [trozo, pos, salto] = cola.shift();
      for (const k of clavesEn(trozo)) if (!dichas.has(k)) dichas.set(k, { voz, f });
      if (salto >= 3) continue;
      for (const [, id] of trozo.matchAll(/(?<![\w."'`])([a-zA-Z_]\w*)(?![\w"'`(])/g)) {
        if (vistas.has(id)) continue;
        vistas.add(id);
        const desde = Math.max(0, pos - 20000);
        const decl = [
          ...s.slice(desde, pos).matchAll(new RegExp(`(?:const|let)\\s+${id}(?:\\s*:[^=;]+)?\\s*=`, "g")),
        ].at(-1);
        if (!decl) continue;
        const ini = desde + decl.index + decl[0].length;
        let fin = ini;
        for (let prof = 0; fin < s.length; fin++) {
          if ("([{".includes(s[fin])) prof++;
          else if (")]}".includes(s[fin])) prof--;
          else if (s[fin] === ";" && prof <= 0) break;
        }
        cola.push([s.slice(ini, fin), ini, salto + 1]);
      }
    }
  }
}
const yaEnLista = new Set(filas.map((f) => f.id));
const sinGrupo = [];
for (const [clave, { voz, f }] of dichas) {
  if (yaEnLista.has(clave) || montadas.has(clave)) continue;
  const texto = es.get(clave);
  if (texto.includes("{") || !voz) {
    console.log(`\n  ¡Ojo! ${clave} se dice (${f}) y no tiene ${voz ? "receta" : "voz conocida"}.`);
    continue;
  }
  // La torre de Canarias tiene su voz. Ver `comoSeDiceAqui`.
  const suya = voz === "torre" && clave.includes(".canario.") ? "torre-canarias" : voz;
  filas.push({ id: clave, voz: suya, idioma: "es-PY", texto, para: `se dice en ${f}` });
  total += texto.length;
  sinGrupo.push(clave);
}
if (sinGrupo.length)
  console.log(`\n  ${sinGrupo.length} se dicen sin estar en ningún grupo: ${sinGrupo.join(", ")}`);

/*
 * **Y el modo inicio: Jazlyn le enseña a volar a Ara.** Jazlyn con la voz de
 * la comandante, pero hablándole a Ara, en el asiento de al lado —en el juego
 * suena sin megafonía—; Ara, con una voz propia, blanca, que no dice si es
 * niño o niña. Van **al final de la lista** a propósito: los guiones van
 * numerados para casar lo que vuelve del estudio, y metidas en medio
 * renumerarían trescientas frases de la comandante ya grabadas. Ver
 * `src/flight/inicio.ts` y `PENDIENTE-VOCES-inicio.md`.
 */
/*
 * **Y la segunda escena, aterrizar con Jazlyn**, detrás de la primera por lo
 * mismo: lo ya grabado no se renumera. Las mismas dos voces, con sus claves
 * `inicio.*.aterrizar.*`. Ver `src/flight/inicio-aterrizar.ts` y
 * `PENDIENTE-VOCES-inicio-2.md`.
 */
/*
 * **Y la tercera, el primer vuelo de pasaje de Ara**, detrás de las dos, por
 * lo mismo. Tres voces: Ara, en voz baja junto a la ventanilla; la
 * comandante, por la megafonía desde la cabina de mando, y la tripulación de
 * cabina de Canarias, que el vuelo es de Los Rodeos a La Palma y la
 * tripulación habla como se habla donde tiene su base —ver
 * `hablaDeLaTripulacion` en `src/game.ts`—. Claves `inicio.*.pasaje.*`. Ver
 * `src/flight/inicio-pasaje.ts` y `PENDIENTE-VOCES-inicio-3.md`.
 */
const DE_OTRA_ESCENA = /^inicio\.(?:mama|ara)\.(?:aterrizar|pasaje)\./;
const DEL_INICIO = [
  ["inicio.mama.", "comandante", "el modo inicio: Jazlyn le enseña a volar a Ara, a su lado", DE_OTRA_ESCENA],
  ["inicio.ara.", "ara", "el modo inicio: Ara pregunta", DE_OTRA_ESCENA],
  ["inicio.mama.aterrizar.", "comandante", "el modo inicio, aterrizar: Jazlyn le enseña a aterrizar a Ara, a su lado"],
  ["inicio.ara.aterrizar.", "ara", "el modo inicio, aterrizar: Ara pregunta"],
  ["inicio.ara.pasaje.", "ara", "el modo inicio, de pasaje: Ara, en voz baja junto a la ventanilla"],
  ["inicio.mama.pasaje.", "comandante", "el modo inicio, de pasaje: la comandante Jazlyn, por la megafonía"],
  ["inicio.tripulacion.pasaje.", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulación de cabina de Canarias, por la megafonía", /\.cerca\./],
  /*
   * **Y la tripulante en persona** (18-10-2026): la misma voz, pero al lado
   * del asiento de Ara y sin altavoz —se lo pone o no el juego—, con el tú de
   * Canarias y la calidez de quien le cuenta algo a un niño que vuela por
   * primera vez. Detrás de todo lo de la tripulación, que lo grabado no se
   * renumera. Ver `esDeCerca` en `src/flight/inicio-pasaje.ts`.
   */
  ["inicio.tripulacion.pasaje.cerca.", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante, en persona junto al asiento de Ara"],
];
/*
 * **Y lo que se ve, cuando pasa** (18-10-2026): lo que cuenta la escena de
 * pasaje al meterse el avión en la nube y menearse, al salir por debajo de
 * las nubes y la primera vez que se nombra el Teide. Son de las tres voces de
 * la escena, pero van **al final de cada una**, aparte: metidas en su grupo,
 * las de la comandante renumerarían a «Jazlyn siempre distinta», que va
 * detrás y ya está grabada. Ver `src/flight/inicio-pasaje.ts`.
 */
const DE_LO_QUE_SE_VE = [
  ["inicio.ara.pasaje.meneo", "ara", "el modo inicio, de pasaje: Ara nota el meneo dentro de la nube"],
  ["inicio.ara.pasaje.meneoBien", "ara", "el modo inicio, de pasaje: Ara, con calma ante el meneo"],
  ["inicio.ara.pasaje.bajoLasNubes", "ara", "el modo inicio, de pasaje: Ara, al salir por debajo de las nubes"],
  ["inicio.ara.pasaje.techo", "ara", "el modo inicio, de pasaje: Ara cuenta la base de las nubes"],
  ["inicio.ara.pasaje.marDeNubes", "ara", "el modo inicio, de pasaje: Ara, por encima del mar de nubes"],
  ["inicio.ara.pasaje.sigueLaNube", "ara", "el modo inicio, de pasaje: Ara, con calma dentro de la nube, bajando"],
  ["inicio.mama.pasaje.meneo", "comandante", "el modo inicio, de pasaje: la comandante explica el meneo dentro de la nube"],
  ["inicio.mama.pasaje.teide", "comandante", "el modo inicio, de pasaje: la comandante presenta el Teide"],
  ["inicio.tripulacion.pasaje.cerca.techo", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante explica la base y el techo de las nubes"],
  ["inicio.tripulacion.pasaje.cerca.techoHoy", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante dice la base de hoy y lo que falta hasta el mar"],
  ["inicio.tripulacion.pasaje.cerca.visibilidad", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante explica la visibilidad"],
];
/*
 * **Y la siesta de Ara** (punto 304), por lo mismo y detrás: arriba y sin
 * nada que contar, Ara bosteza y se duerme; se despierta antes de lo que hay
 * que oír, y para bajar despierta a Ara la tripulante en persona —sin chispa,
 * como todo lo que dice cara a cara—. Ver `puedeDormirse` en
 * `src/flight/inicio-pasaje.ts`.
 */
const DE_LA_SIESTA = [
  ["inicio.ara.pasaje.dormirse", "ara", "el modo inicio, de pasaje: Ara bosteza y se duerme un ratito, arriba"],
  ["inicio.ara.pasaje.despertarse", "ara", "el modo inicio, de pasaje: Ara se despierta, y el avión siguió su camino"],
  ["inicio.tripulacion.pasaje.cerca.despertar", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante despierta a Ara para bajar, por el cinturón y los oídos"],
];
/*
 * **Y lo que se oye cambiar** (puntos 284 y 297), por lo mismo y detrás: los
 * motores en cada tramo —el gas de subida, el ralentí para bajar y el empuje
 * que sube con el tren—, que Ara nota cuando suenan y explica la comandante
 * en el primer rato tranquilo; y el plop de los oídos de la subida, que
 * explica la tripulante en persona —sin chispa, como todo lo que dice cara a
 * cara—, y al bajar Ara ya sabe que es al revés. Ver las charlas `menosGas` y
 * `masGas` y los momentos `bajada`, `tcpNubes` y `oidos` en
 * `src/flight/inicio-pasaje.ts`.
 */
const DE_LO_QUE_SE_OYE = [
  ["inicio.ara.pasaje.menosGas", "ara", "el modo inicio, de pasaje: Ara nota el gas de subida, poco después de despegar"],
  ["inicio.ara.pasaje.ralenti", "ara", "el modo inicio, de pasaje: Ara nota los motores al ralentí, al empezar a bajar"],
  ["inicio.ara.pasaje.oidosAlReves", "ara", "el modo inicio, de pasaje: Ara, con los oídos tapados al bajar, sabiendo que es al revés que al subir"],
  ["inicio.ara.pasaje.masGas", "ara", "el modo inicio, de pasaje: Ara nota los motores que suben con el tren fuera"],
  ["inicio.mama.pasaje.menosGas", "comandante", "el modo inicio, de pasaje: la comandante explica el gas de subida, pasados los diez mil pies"],
  ["inicio.mama.pasaje.masGas", "comandante", "el modo inicio, de pasaje: la comandante explica, ya en tierra, por qué los motores subieron antes de tocar"],
  ["inicio.tripulacion.pasaje.cerca.plop1", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante explica el plop de los oídos al subir"],
  ["inicio.tripulacion.pasaje.cerca.plop2", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante, tragar o bostezar para igualar la presión"],
];
/*
 * **Y la llegada a La Palma** (puntos 300 y 303), por lo mismo y detrás: la
 * vuelta en la pista, que Ara nota al girar y explica la comandante al dejarla
 * libre; los que se levantan antes de tiempo, con Ara en su asiento hasta que
 * se apaga la luz; y lo que sabe hacer la tripulante —sin chispa, como todo lo
 * que dice cara a cara—. Ver las charlas `vueltaEnPista`, `porQueLaVuelta` y
 * `tcpOficio` y los momentos `seLevantan`, `suelto` y `gracias` en
 * `src/flight/inicio-pasaje.ts`.
 */
const DE_LA_LLEGADA = [
  ["inicio.ara.pasaje.vueltaEnPista", "ara", "el modo inicio, de pasaje: Ara nota que el avión da la vuelta en la punta de la pista"],
  ["inicio.ara.pasaje.seLevantan", "ara", "el modo inicio, de pasaje: Ara oye a los que se sueltan el cinturón antes de tiempo"],
  ["inicio.ara.pasaje.luzApagada", "ara", "el modo inicio, de pasaje: Ara se suelta el cinturón con el ding, cuando se apaga la luz"],
  ["inicio.ara.pasaje.uniforme", "ara", "el modo inicio, de pasaje: Ara entiende para qué es el uniforme de la tripulante"],
  ["inicio.mama.pasaje.vueltaEnPista", "comandante", "el modo inicio, de pasaje: la comandante explica la vuelta en la pista, ya fuera de ella"],
  ["inicio.mama.pasaje.permisoDeVuelta", "comandante", "el modo inicio, de pasaje: la comandante, el permiso de la torre para ir por la pista al revés"],
  ["inicio.tripulacion.pasaje.cerca.gracias", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante agradece a Ara que esperara a que se apagara la luz"],
  ["inicio.tripulacion.pasaje.cerca.maleteros", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante, cuidado con los compartimentos de arriba"],
  ["inicio.tripulacion.pasaje.cerca.seria", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante explica su cara seria al aterrizar"],
  ["inicio.tripulacion.pasaje.cerca.oficio1", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante cuenta lo que sabe hacer: primeros auxilios y el desfibrilador"],
  ["inicio.tripulacion.pasaje.cerca.oficio2", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante cuenta lo que sabe hacer: fuego, evacuación y chalecos"],
];
/*
 * **Y el baño de Ara** (punto 293), por lo mismo y detrás de todo: la luz
 * manda, y cuando se apaga, se puede. Ara cuenta en el embarque que fue antes
 * de subir; rodando, con la luz encendida, la tripulante le dice que le
 * acompaña cuando se apague; arriba va de verdad y vuelve abrochándose, y
 * bajando ella lo recuerda; o, sin rato, Ara espera a aterrizar. Lo de la
 * tripulante, sin chispa. Ver `puedeIrAlBano` en `src/flight/inicio-pasaje.ts`.
 */
const DEL_BANO = [
  ["inicio.ara.pasaje.banoAntes", "ara", "el modo inicio, de pasaje: Ara cuenta en el embarque que fue al baño antes de subir"],
  ["inicio.ara.pasaje.banoVuelta", "ara", "el modo inicio, de pasaje: Ara vuelve del baño, con la luz apagada, y se abrocha otra vez"],
  ["inicio.ara.pasaje.banoEspero", "ara", "el modo inicio, de pasaje: Ara, sin rato con la luz apagada, espera a aterrizar sin drama"],
  ["inicio.tripulacion.pasaje.cerca.banoLuz", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante, con la luz encendida: cuando se apague, acompaña a Ara"],
  ["inicio.tripulacion.pasaje.cerca.banoAhora", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante viene a por Ara en cuanto se apaga la luz"],
  ["inicio.tripulacion.pasaje.cerca.banoATiempo", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante, bajando con la luz encendida: Ara fue justo a tiempo"],
];
/*
 * **Y lo que se pregunta después de la demostración** (puntos 312 y 313), por
 * lo mismo y detrás de todo: si hay que ponerse ya la máscara y si se sale por
 * la ventanilla del ala, que Ara pregunta en la revisión y contesta la
 * tripulante en persona —sin chispa, como todo lo que dice cara a cara—; y por
 * qué se sale hacia el este, que cuenta la comandante rodando. Ver el momento
 * `revision` y `bienvenida` en `src/flight/inicio-pasaje.ts`.
 */
const DE_LA_DEMOSTRACION = [
  ["inicio.ara.pasaje.mascaraAhora", "ara", "el modo inicio, de pasaje: Ara pregunta, después de la demostración, si hay que ponerse ya la máscara"],
  ["inicio.ara.pasaje.salidaAla", "ara", "el modo inicio, de pasaje: Ara pregunta si se sale por la ventanilla, sobre el ala"],
  ["inicio.mama.pasaje.viento", "comandante", "el modo inicio, de pasaje: la comandante, rodando, por qué se sale hacia el este con el viento de hoy"],
  ["inicio.tripulacion.pasaje.cerca.mascaraAhora", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante, con calma: las máscaras y el chaleco son por si acaso"],
  ["inicio.tripulacion.pasaje.cerca.salidaAla", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante, muchos aviones llevan salidas sobre el ala, y este no"],
];
/**
 * **Y la luz verde del kit** (punto 304, 19-10-2026): el tercer juego, en el
 * que quien juega es la torre de La Palma. Lo dice Ara, de vos; al final, que
 * lo grabado no se renumera. Ver `src/flight/luz-verde.ts`.
 */
const DE_LA_LUZ_VERDE = [
  ["inicio.ara.pasaje.kit.luz.radio", "ara", "el modo inicio, de pasaje, luz verde: Ara cuenta el plan B: lo normal es la radio, y la linterna es por si se rompe"],
  ["inicio.ara.pasaje.kit.luz.empezar", "ara", "el modo inicio, de pasaje, luz verde: Ara explica qué hacer en la torre: verde para aterrizar, roja para esperar"],
  ["inicio.ara.pasaje.kit.luz.alas", "ara", "el modo inicio, de pasaje, luz verde: Ara ve que el avión alabea para contestar a la luz"],
  ["inicio.ara.pasaje.kit.luz.sinAlas", "ara", "el modo inicio, de pasaje, luz verde: Ara cuenta que en base y en final no se alabea"],
  ["inicio.ara.pasaje.kit.luz.roja", "ara", "el modo inicio, de pasaje, luz verde: Ara celebra la roja: otra vuelta, esperar su turno"],
  ["inicio.ara.pasaje.kit.luz.alAire", "ara", "el modo inicio, de pasaje, luz verde: Ara celebra el al aire solo, con la pista ocupada, con la frase de la canción"],
  ["inicio.ara.pasaje.kit.luz.conRadio", "ara", "el modo inicio, de pasaje, luz verde: Ara señala el avión con la radio bien, que aterriza sin linterna"],
  ["inicio.ara.pasaje.kit.luz.fin", "ara", "el modo inicio, de pasaje, luz verde: Ara celebra que aterrizaron todos"],
  ["inicio.ara.pasaje.kit.luz.destellosRojos", "ara", "el modo inicio, de pasaje, luz verde: Ara cuenta los destellos rojos, con el camión en la pista"],
  ["inicio.ara.pasaje.kit.luz.destellosVerdes", "ara", "el modo inicio, de pasaje, luz verde: Ara cuenta los destellos verdes, al irse el camión"],
  ["inicio.ara.pasaje.kit.luz.noche", "ara", "el modo inicio, de pasaje, luz verde: Ara cuenta que de noche se contesta con los faros"],
];
/**
 * **Y lo que se reconoce al llegar, y la música** (punto 314, 24-10-2026): la
 * ladera de Villa de Mazo, que Ara cuenta en la final cuando se ve por su
 * cristal y nombra la comandante en tierra; y por qué ponen música al bajar,
 * que Ara pregunta y contesta la tripulante en persona —sin chispa, como todo
 * lo que dice cara a cara—. Al final, que lo grabado no se renumera. Ver las
 * charlas `mazo`, `queEsMazo` y `musica` en `src/flight/inicio-pasaje.ts`.
 */
const DE_LO_QUE_SE_RECONOCE = [
  ["inicio.ara.pasaje.mazo", "ara", "el modo inicio, de pasaje: Ara, en la final, ve la ladera de Mazo por su ventanilla"],
  ["inicio.ara.pasaje.mazoBici", "ara", "el modo inicio, de pasaje: Ara imagina a la gente que sube por la ladera"],
  ["inicio.ara.pasaje.musica", "ara", "el modo inicio, de pasaje: Ara pregunta por qué ponen música al bajar"],
  ["inicio.mama.pasaje.mazo", "comandante", "el modo inicio, de pasaje: la comandante, ya en tierra, nombra el pueblo de la ladera: Villa de Mazo"],
  ["inicio.tripulacion.pasaje.cerca.musica", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante, por qué ponen música al bajar"],
];
/**
 * **Y Armá tu avión** (puntos 289, 290 y 304, 24-10-2026): el juego del kit
 * que arma un avión de la flota por nivel. Lo dice Ara, de vos: el
 * estabilizador, las luces de navegación y lo que enseña cada avión al
 * despegar; el primero, con lo que ya estaba grabado. Al final, que lo
 * grabado no se renumera. Ver `src/flight/kit-de-viaje.ts`.
 */
const DE_ARMA_TU_AVION = [
  ["inicio.ara.pasaje.kit.avion.estabilizador", "ara", "el modo inicio, de pasaje, armá tu avión: Ara cuenta que el estabilizador es un ala chiquita que sube y baja la nariz"],
  ["inicio.ara.pasaje.kit.avion.luces", "ara", "el modo inicio, de pasaje, armá tu avión: Ara dice dónde va cada luz de navegación"],
  ["inicio.ara.pasaje.kit.avion.noche", "ara", "el modo inicio, de pasaje, armá tu avión: Ara, de noche, para qué sirven las luces"],
  ["inicio.ara.pasaje.kit.avion.biplano", "ara", "el modo inicio, de pasaje, armá tu avión: Ara, al despegar el biplano"],
  ["inicio.ara.pasaje.kit.avion.bimotor", "ara", "el modo inicio, de pasaje, armá tu avión: Ara, al despegar el bimotor"],
  ["inicio.ara.pasaje.kit.avion.colaEnT", "ara", "el modo inicio, de pasaje, armá tu avión: Ara, al despegar el de la cola en T"],
  ["inicio.ara.pasaje.kit.avion.reactor", "ara", "el modo inicio, de pasaje, armá tu avión: Ara, al despegar el reactor, como el suyo"],
  ["inicio.ara.pasaje.kit.avion.cuatrimotor", "ara", "el modo inicio, de pasaje, armá tu avión: Ara, al despegar el cuatrimotor"],
];
/**
 * **Y la ventanilla viva** (19-10-2026): se toca lo que se ve por la
 * ventanilla y te lo cuentan. Ara invita una vez a tocar y dice lo suyo del
 * motor, de La Gomera y del mar; lo demás que se dice al tocar ya está
 * grabado —las frases de Ara de la escena y las charlas de la tripulante—.
 * Al final, que lo grabado no se renumera. Ver `src/flight/lo-que-se-toca.ts`.
 */
/**
 * **Y el Tujuju en «Armá tu avión»** (15-11-2026): lo que dice Ara al
 * despegar el bimotor de ala alta, el JAZ 50. Es de `DE_ARMA_TU_AVION`, pero
 * metida ahí renumeraría todo lo de Ara que va detrás y ya está grabado: va
 * al final de todo. Ver `src/flight/kit-de-viaje.ts`.
 */
const DEL_TUJUJU = [
  ["inicio.ara.pasaje.kit.avion.bimotorAlaAlta", "ara", "el modo inicio, de pasaje, armá tu avión: Ara, al despegar el bimotor de ala alta y patas fijas"],
];
const DE_LA_VENTANILLA_VIVA = [
  ["inicio.ara.pasaje.toque.invita", "ara", "el modo inicio, de pasaje: Ara invita a tocar lo que se ve por la ventanilla, una vez"],
  ["inicio.ara.pasaje.toque.motor", "ara", "el modo inicio, de pasaje: Ara toca el motor por la ventanilla y cuenta lo que hace"],
  ["inicio.ara.pasaje.toque.gomera", "ara", "el modo inicio, de pasaje: Ara toca La Gomera por la ventanilla, la del silbo"],
  ["inicio.ara.pasaje.toque.mar", "ara", "el modo inicio, de pasaje: Ara toca el mar por la ventanilla"],
];
/**
 * **Y la demostración con gracia, de vez en cuando, y el silbo de otras islas**
 * (puntos 294 y 288, 24-10-2026): las frases de la entrada y la despedida de
 * cada forma con gracia de la demostración, por la megafonía —con chispa,
 * como todo lo del inicio que no es cara a cara—, y lo que Ara pregunta del
 * silbo y contesta la tripulante en persona, sin chispa. Las instrucciones de
 * la demostración no cambian: la gracia va solo en el adorno. Al final, que
 * lo grabado no se renumera. Ver `src/flight/demostracion-con-gracia.ts` y la
 * charla `tcpSilbo` en `src/flight/inicio-pasaje.ts`.
 */
const DE_LA_GRACIA_Y_EL_SILBO = [
  ["inicio.tripulacion.pasaje.demo.gracia.ventanilla.entrada", "tripulacion-canarias", "el modo inicio, de pasaje: la demostración con gracia, la entrada: el paisaje puede esperar"],
  ["inicio.tripulacion.pasaje.demo.gracia.ventanilla.despedida", "tripulacion-canarias", "el modo inicio, de pasaje: la demostración con gracia, la despedida: el paisaje seguía ahí"],
  ["inicio.tripulacion.pasaje.demo.gracia.examen.entrada", "tripulacion-canarias", "el modo inicio, de pasaje: la demostración con gracia, la entrada: la tripulación hasta tiene examen cada año"],
  ["inicio.tripulacion.pasaje.demo.gracia.examen.despedida", "tripulacion-canarias", "el modo inicio, de pasaje: la demostración con gracia, la despedida: la tarjeta lo cuenta otra vez, sin examen"],
  ["inicio.tripulacion.pasaje.demo.gracia.primeraVez.entrada", "tripulacion-canarias", "el modo inicio, de pasaje: la demostración con gracia, la entrada: con cariño a quien vuela por primera vez"],
  ["inicio.tripulacion.pasaje.demo.gracia.primeraVez.despedida", "tripulacion-canarias", "el modo inicio, de pasaje: la demostración con gracia, la despedida: quien vuela por primera vez ya lo sabe"],
  ["inicio.ara.pasaje.silboOtras", "ara", "el modo inicio, de pasaje: Ara pregunta si en otras islas también se habla silbando"],
  ["inicio.tripulacion.pasaje.cerca.silbo", "tripulacion-canarias", "el modo inicio, de pasaje: la tripulante, el silbo también en El Hierro, Tenerife y Gran Canaria; hoy, sobre todo en La Gomera"],
];
/**
 * **Y el toque en tierra** (puntos 296 y 299, 24-10-2026): los aerofrenos que
 * Ara ve subir en el ala al tocar y cuenta rodando, y los dos veredictos de
 * la instructora que faltaban —tocar largo y tocar duro—, sin percance y con
 * calma. Al final de cada voz, que lo grabado no se renumera: las de la
 * instructora salen de su grupo `vuelo` por lo mismo. Ver las charlas
 * `aerofrenos` y `aerofrenosPorque` en `src/flight/inicio-pasaje.ts` y
 * `Aterrizaje` en `src/flight/aterrizaje.ts`.
 */
const DEL_TOQUE = [
  ["inicio.ara.pasaje.aerofrenos", "ara", "el modo inicio, de pasaje: Ara, rodando, recuerda las tapas que se levantaron en el ala al tocar"],
  ["inicio.ara.pasaje.aerofrenosPorque", "ara", "el modo inicio, de pasaje: Ara cuenta para qué se levantan los aerofrenos"],
  ["inicio.ara.pasaje.golpecito", "ara", "el modo inicio, de pasaje: Ara, rodando, cuenta que el golpecito de una toma firme es a propósito"],
  ["vuelo.tocasteLargo", "instructor", "el veredicto de la toma: se tocó pasada la zona de toma"],
  ["vuelo.tocasteDuro", "instructor", "el veredicto de la toma: se tocó con más de diez pies por segundo"],
  ["vuelo.tocasteLargoFacil", "instructor", "el veredicto de la toma, en los peldaños de abajo: se aterrizó, pero lejos de las rayas"],
  ["vuelo.tocasteDuroFacil", "instructor", "el veredicto de la toma, en los peldaños de abajo: se aterrizó, pero con un golpe fuerte"],
];
/**
 * **Y los caminos de Mazo** (punto 314, 24-10-2026): con la anisotropía de las
 * ortofotos ya se distinguen en la final, y Ara los cuenta detrás de las
 * fincas. Al final, que lo grabado no se renumera. Ver la charla `mazo` en
 * `src/flight/inicio-pasaje.ts`.
 */
const DE_LOS_CAMINOS = [
  ["inicio.ara.pasaje.mazoCaminos", "ara", "el modo inicio, de pasaje: Ara, en la final, ve los caminos que suben entre las fincas de Mazo"],
];
/**
 * **Y lo que toca hacer, dicho a tiempo** (26-10-2026, El Hierro–La Gomera con
 * el JAZ 60): la velocidad con la altura que da la torre, el avión que se
 * queda solo al llegar arriba y cómo se aterriza, contado antes de la final.
 * Al final, que lo grabado no se renumera. La de la torre, en Taguató, lleva
 * detrás la cifra: su receta es `[clave, "{velocidad?}"]`, como los pasos de
 * velocidad. Ver `autorizarAltura`, `niveladaPorContar` y
 * `contarComoSeAterriza` en `src/game.ts`.
 */
const DE_LO_QUE_TOCA = [
  ["vuelo.alturaDeLaTorreRayaYMarca", "instructor", "la primera altura de la torre, en Guyrami: hasta la raya, y la velocidad en la marca"],
  ["vuelo.alturaDeLaTorreYMarca", "instructor", "la primera altura de la torre: la ventanilla, y la velocidad en la marca; en Taguató, con la cifra detrás"],
  ["vuelo.paso.cruceroSolo", "instructor", "al llegar arriba con la nivelada de los peldaños de abajo: el avión se queda solo, y el gas de crucero"],
  ["vuelo.paso.cruceroSolo.sinVer", "instructor", "lo mismo, sin la marca del motor a la vista"],
  ["vuelo.paso.cruceroSoloConAutomatico", "instructor", "lo mismo, y se ofrece el piloto automático"],
  ["vuelo.comoSeAterriza.facil", "instructor", "antes de la final, en Guyrami y Tukã: cómo se aterriza, en sencillo"],
  ["vuelo.comoSeAterriza.helice", "instructor", "antes de la final, en Taguató, en un avión de hélice"],
  ["vuelo.comoSeAterriza.cables", "instructor", "antes de la final, en Taguató, en el reactor de cables"],
  ["vuelo.comoSeAterriza.electricos", "instructor", "antes de la final, en Taguató, en el reactor de mandos eléctricos"],
];
/**
 * **Y los instrumentos por dentro** (27-10-2026): el PAPI, que se abre tocando
 * su tarjeta en la final, con su figura. Las palabras de las figuras se leen y
 * no se graban. Al final, que lo grabado no se renumera. Ver
 * `src/ui/figuras/`.
 */
const DE_LOS_INSTRUMENTOS = [
  ["explica.papi.texto", "instructor", "lo que explica tocar la tarjeta del PAPI en la final, con la figura de sus luces"],
];
/**
 * **Y cada avión, como es ese avión** (27-10-2026): la tarjeta del JAZ 90,
 * que lleva la blanca en el borde de salida de cada punta y no en la cola, y
 * la del JAZ 40, con sus motores de turbo y sus hélices contrarrotativas. Al
 * final, que lo grabado no se renumera. Ver `lucesDe` y `explicacionDe` en
 * `src/ui/explicaciones-del-avion.ts`.
 */
const DE_CADA_AVION = [
  ["tarjeta.voz.lucesPuntas", "instructor", "lo que explica el punto de las luces en la tarjeta del avión que lleva la blanca en las puntas"],
  ["tarjeta.voz.motorTurbo", "instructor", "lo que explica el punto del motor en la tarjeta del bimotor de pistón: turbo y hélices contrarrotativas"],
];
/**
 * **Y lo que se cuenta del vuelo largo** (T4, 1-11-2026): el tercer capítulo. Al
 * final de cada voz, que lo grabado no se renumera. Derlis es la voz de `tripulacion`,
 * la del Paraguay, y aquí habla en persona: sin la chispa, como Idaira cara a cara. La
 * comandante monta su anuncio con esto y con los minutos, el cielo y los grados de
 * siempre: ver `comandante.largo.anuncio` y `anuncioDeLaBajadaDelVueloLargo`.
 */
const DEL_VUELO_LARGO = [
  ["inicio.ara.pasaje.largo.meDormi", "ara", "el vuelo largo: Ara despierta y pregunta dónde está"],
  ["inicio.tripulacion.pasaje.cerca.largo.mapa", "tripulacion-canarias", "el vuelo largo: Idaira enseña el mapa en la pantalla del respaldo"],
  ["inicio.ara.pasaje.largo.mapa", "ara", "el vuelo largo: Ara ve en el mapa que cruzó el mar durmiendo"],
  ["inicio.tripulacion.pasaje.derlis.desayuno", "tripulacion", "el vuelo largo: Derlis, en persona, trae el desayuno con la chipa de casa"],
  ["inicio.ara.pasaje.largo.chipa", "ara", "el vuelo largo: Ara huele la chipa"],
  ["inicio.ara.pasaje.largo.nariz", "ara", "el vuelo largo: a Ara se le secan la nariz y los ojos"],
  ["inicio.tripulacion.pasaje.derlis.agua", "tripulacion", "el vuelo largo: Derlis, en persona: el aire seco y un vasito cuando haya sed"],
  ["inicio.ara.pasaje.largo.huso", "ara", "el vuelo largo: Ara nota la diferencia de hora con Madrid"],
  ["inicio.tripulacion.pasaje.cerca.largo.huso", "tripulacion-canarias", "el vuelo largo: Idaira explica el huso: la Tierra gira y cada sitio pone el reloj con su sol"],
  ["inicio.tripulacion.pasaje.cerca.largo.husoInvierno", "tripulacion-canarias", "el vuelo largo: Idaira, cuatro horas de diferencia, en invierno de Europa"],
  ["inicio.tripulacion.pasaje.cerca.largo.husoVerano", "tripulacion-canarias", "el vuelo largo: Idaira, cinco horas de diferencia, en verano de Europa"],
  ["inicio.tripulacion.pasaje.cerca.largo.ecuador1", "tripulacion-canarias", "el vuelo largo: Idaira, mientras dormías cruzamos el ecuador"],
  ["inicio.ara.pasaje.largo.ecuador", "ara", "el vuelo largo: Ara pregunta cómo es del otro lado del ecuador"],
  ["inicio.tripulacion.pasaje.cerca.largo.ecuador2", "tripulacion-canarias", "el vuelo largo: Idaira, las estaciones al revés, la Polar y la Cruz del Sur"],
  ["inicio.tripulacion.pasaje.derlis.piernas", "tripulacion", "el vuelo largo: Derlis, en persona: mover pies y piernas sin levantarse"],
  ["inicio.tripulacion.pasaje.derlis.desfase", "tripulacion", "el vuelo largo: Derlis, en persona: el reloj del cuerpo y cómo se pone en hora"],
  ["inicio.ara.pasaje.largo.deDia", "ara", "el vuelo largo: se abre la ventanilla, y ya es de día"],
  ["inicio.ara.pasaje.largo.amanece", "ara", "el vuelo largo: por la ventanilla está saliendo el sol"],
  ["inicio.ara.pasaje.largo.deNoche", "ara", "el vuelo largo: se abre la ventanilla, y todavía es de noche"],
  ["comandante.largo.bajada", "comandante", "el vuelo largo: unos cuarenta minutos antes de tocar, falta poco para bajar; con la hora, los minutos, el cielo y los grados detrás"],
  ["comandante.largo.hora.0545", "comandante", "el vuelo largo: la hora de Asunción en el anuncio de la bajada, en verano de Europa"],
  ["comandante.largo.hora.0645", "comandante", "el vuelo largo: la hora de Asunción en el anuncio de la bajada, en invierno de Europa"],
  ["inicio.tripulacion.pasaje.cerca.largo.oidos", "tripulacion-canarias", "el vuelo largo: Idaira, tragar, bostezar o masticar al bajar"],
  ["inicio.ara.pasaje.largo.rio", "ara", "el vuelo largo: Ara ve el río Paraguay por su ventanilla, con luz"],
  ["inicio.ara.pasaje.largo.chaco", "ara", "el vuelo largo: Ara ve el Chaco al otro lado del río"],
  ["inicio.ara.pasaje.largo.asuncion", "ara", "el vuelo largo: Ara ve Asunción y su bahía"],
  ["inicio.ara.pasaje.largo.asuncionNoche", "ara", "el vuelo largo: Ara ve las luces de Asunción, de noche"],
  ["comandante.largo.llegada.verano", "comandante", "el vuelo largo: la hora al llegar, las 06:25, en verano de Europa"],
  ["comandante.largo.llegada.invierno", "comandante", "el vuelo largo: la hora al llegar, las 07:30, en invierno de Europa"],
  ["inicio.ara.pasaje.largo.llegamos", "ara", "el vuelo largo: Ara llega a Asunción"],
  ["inicio.tripulacion.pasaje.cerca.largo.consolaBoton", "tripulacion-canarias", "el vuelo largo: Idaira le enseña el botón de la pantalla del asiento"],
  ["inicio.ara.pasaje.largo.consolaAbre", "ara", "el vuelo largo: Ara abre su pantalla por primera vez y dice lo que hay"],
  ["inicio.tripulacion.pasaje.cerca.largo.consolaRecoge", "tripulacion-canarias", "el vuelo largo: a los diez mil pies, Idaira pide guardar la pantalla"],
  ["inicio.tripulacion.pasaje.derlis.cena", "tripulacion", "la noche: Derlis trae la cena de los niños, la primera, de la granja"],
  ["inicio.ara.pasaje.largo.cena", "ara", "la noche: Ara huele la cena y pregunta si se cocina arriba"],
  ["inicio.tripulacion.pasaje.cerca.largo.hornos", "tripulacion-canarias", "la noche: Idaira, se cocina en tierra y arriba se calienta"],
  ["inicio.tripulacion.pasaje.cerca.largo.cierres", "tripulacion-canarias", "la noche: Idaira, la cocina trabada con cierres: la tripulación es seguridad"],
  ["inicio.tripulacion.pasaje.derlis.aguaCena", "tripulacion", "la noche: Derlis, un vasito cuando haya sed; nunca que el avión deshidrata"],
  ["inicio.tripulacion.pasaje.derlis.piernasCena", "tripulacion", "la noche: Derlis, mover pies y piernas sin levantarse"],
  ["inicio.ara.pasaje.largo.noche", "ara", "la noche: se abre la ventanilla, de noche y con estrellas"],
  ["inicio.ara.pasaje.largo.tenerife", "ara", "la noche: Ara ve Tenerife por su cristal, si se ve"],
  ["inicio.tripulacion.pasaje.cerca.largo.hierroEncima", "tripulacion-canarias", "la noche: Idaira, bajito, en la pantalla del asiento: justo encima de El Hierro"],
  ["inicio.ara.pasaje.largo.hierroNoSeVe", "ara", "la noche: Ara no ve El Hierro por su cristal, y lo dice"],
  ["inicio.tripulacion.pasaje.cerca.largo.hierroDebajo", "tripulacion-canarias", "la noche: Idaira, lo de abajo no se ve desde el asiento; lo enseña el mapa"],
  ["inicio.tripulacion.pasaje.cerca.largo.meridiano", "tripulacion-canarias", "la noche: Idaira, bajito, el meridiano de El Hierro"],
  ["inicio.tripulacion.pasaje.cerca.largo.greenwich", "tripulacion-canarias", "la noche: Idaira, bajito, luego se pasó a Greenwich"],
  ["inicio.tripulacion.pasaje.cerca.largo.consolaRecogeLuces", "tripulacion-canarias", "la noche: Idaira pide guardar la pantalla al bajar las luces"],
  ["comandante.largo.luces", "comandante", "la noche: la comandante baja las luces, sin más: a esta hora, la megafonía calla"],
  ["inicio.tripulacion.pasaje.cerca.largo.antifaz", "tripulacion-canarias", "la noche: Idaira, el antifaz y la manta; sin pastillas"],
  ["inicio.tripulacion.pasaje.cerca.largo.cinturonManta", "tripulacion-canarias", "la noche: Idaira, el cinturón por encima de la manta"],
  ["inicio.ara.pasaje.largo.cinturonArriba", "ara", "la noche: Ara con el cinturón por encima de la manta"],
  ["inicio.ara.pasaje.largo.medioDespertar", "ara", "la noche, en el ecuador: Ara se despierta a medias con el ding y pregunta, bajito y con sueño"],
  ["inicio.tripulacion.pasaje.cerca.largo.nubesAltas", "tripulacion-canarias", "la noche, en el ecuador: Idaira, sentada y atada, bajito y sin dramatizar: las nubes de tormenta son las más altas"],
  ["inicio.tripulacion.pasaje.cerca.largo.nubesCinturon", "tripulacion-canarias", "la noche, en el ecuador: Idaira, bajito: el radar y las rodean; en el asiento, el cinturón siempre puesto"],
  ["inicio.ara.pasaje.largo.sigoDurmiendo", "ara", "la noche, en el ecuador: Ara se vuelve a dormir, con mucho sueño"],
  ["inicio.ara.pasaje.kit.elegirConLaCruz", "ara", "la pantalla del asiento: Ara dice los tres juegos al abrirlos"],
  ["inicio.ara.pasaje.kit.cruz.explica", "ara", "la Cruz del Sur: Ara dice adónde mira este cielo, que no es el de la ventanilla"],
  ["inicio.ara.pasaje.kit.cruz.empezar", "ara", "la Cruz del Sur: Ara dice qué hacer: tocar las cuatro estrellas, en cualquier orden"],
  ["inicio.ara.pasaje.kit.cruz.punteros", "ara", "la Cruz del Sur, desde Taguato: Ara señala los dos punteros de Centauro"],
  ["inicio.ara.pasaje.kit.cruz.encendida", "ara", "la Cruz del Sur: Ara celebra la Cruz encendida"],
  ["inicio.ara.pasaje.kit.cruz.sur", "ara", "la Cruz del Sur: Ara cuenta cómo se encuentra el sur, mientras se dibuja la línea"],
  ["inicio.ara.pasaje.kit.cruz.navegantes", "ara", "la Cruz del Sur, desde Taguato: los navegantes y la bandera de Brasil"],
  // El primer capítulo, «La noche de Madrid».
  ["inicio.ara.pasaje.largo.embarque", "ara", "la noche de Madrid: embarcando, Ara ve los dos pasillos y a Idaira, la de su otro viaje, ayudando a un señor"],
  ["inicio.ara.pasaje.largo.nocheDeMadrid", "ara", "la noche de Madrid: se abre la ventanilla en el puesto, de noche, camino de casa"],
  ["comandante.largo.bienvenida", "comandante", "la noche de Madrid: puertas cerradas, la bienvenida de la comandante"],
  ["comandante.largo.vueloVerano", "comandante", "la noche de Madrid: once horas y cuarto de vuelo, once mil metros, algo de viento de cara y llegada a las 06:25, en verano de Europa; con la lámina del viento de arriba"],
  ["comandante.largo.vueloInvierno", "comandante", "la noche de Madrid: once horas y cuarto de vuelo, once mil metros, algo de viento de cara y llegada a las 07:30, en invierno de Europa; con la lámina del viento de arriba"],
  ["comandante.largo.tresPilotos", "comandante", "la noche de Madrid: hoy van tres pilotos y se turnan en las camas de encima de la cabina; descansando, sigue siendo la responsable; con la lámina de la litera"],
  ["inicio.tripulacion.pasaje.demo.salidasLargo", "tripulacion-canarias", "la noche de Madrid: las ocho salidas del JAZ 110, cuatro por lado, y las luces del suelo de los dos pasillos"],
  ["inicio.ara.pasaje.largo.lucesVerdes", "ara", "la noche de Madrid: rodando, Ara ve la fila verde del eje de las calles"],
  ["inicio.tripulacion.pasaje.cerca.largo.lucesVerdes", "tripulacion-canarias", "la noche de Madrid: Idaira, la fila verde marca el medio de la calle, y de noche la siguen los pilotos"],
  ["comandante.largo.cinturon", "comandante", "la noche de Madrid: subiendo, la comandante apaga la luz del cinturón; sentados, abrochado"],
  ["inicio.ara.pasaje.largo.madrid", "ara", "la noche de Madrid: Ara ve Madrid encendida por su cristal, si se ve"],
  ["inicio.ara.pasaje.largo.vientoPregunta", "ara", "la noche de Madrid: con la luz del cinturón apagada, Ara le pregunta a Idaira por el viento de cara"],
  ["inicio.tripulacion.pasaje.cerca.largo.vientoRios", "tripulacion-canarias", "la noche de Madrid: Idaira, de pie y en persona, un poco más arriba corren ríos de viento rapidísimo"],
  ["inicio.tripulacion.pasaje.cerca.largo.vientoBarco", "tripulacion-canarias", "la noche de Madrid: Idaira, como un barco en un río; por eso la vuelta dura unos tres cuartos de hora menos"],
];
/*
 * **El relevo de antes de bajar** (H208, #95), con la lámina de la litera: es del
 * vuelo largo, pero metido en su lista renumeraría lo ya grabado de Ara y de
 * Idaira. Va detrás de todo. Ver `src/flight/guion-llegada-a-asuncion.ts`.
 */
const DEL_RELEVO = [
  ["inicio.ara.pasaje.largo.relevoPregunta", "ara", "la mañana del vuelo largo, con la lámina de la litera: Ara pregunta si mamá durmió"],
  ["inicio.tripulacion.pasaje.cerca.largo.relevoVolvio", "tripulacion-canarias", "la mañana del vuelo largo: Idaira, la comandante durmió arriba, en la litera, y ya volvió a su asiento para aterrizar"],
  ["inicio.tripulacion.pasaje.cerca.largo.relevoRepaso", "tripulacion-canarias", "la mañana del vuelo largo: Idaira, el otro piloto le contó la altura, el rumbo, el combustible y el tiempo en Asunción"],
  ["inicio.tripulacion.pasaje.cerca.largo.relevoMandos", "tripulacion-canarias", "la mañana del vuelo largo: Idaira, el traspaso de los mandos; «You have control» y «I have control», en inglés y con calma"],
  ["inicio.tripulacion.pasaje.cerca.largo.relevoPorque", "tripulacion-canarias", "la mañana del vuelo largo: Idaira, se turnan porque con sueño se piensa más despacio, y una ley lo pide"],
];
const LO_QUE_SE_VE = new Set(
  [...DEL_VUELO_LARGO, ...DEL_RELEVO, ...DE_LO_QUE_SE_VE, ...DE_LA_SIESTA, ...DE_LO_QUE_SE_OYE, ...DE_LA_LLEGADA, ...DEL_BANO, ...DE_LA_DEMOSTRACION, ...DE_LA_LUZ_VERDE, ...DE_LO_QUE_SE_RECONOCE, ...DE_ARMA_TU_AVION, ...DE_LA_VENTANILLA_VIVA, ...DE_LA_GRACIA_Y_EL_SILBO, ...DEL_TOQUE, ...DE_LOS_CAMINOS, ...DE_LO_QUE_TOCA, ...DE_LOS_INSTRUMENTOS, ...DEL_TUJUJU].map(
    ([k]) => k,
  ),
);
for (const [prefijo, voz, para, salvo] of DEL_INICIO) {
  for (const [k, v] of es) {
    if (!k.startsWith(prefijo) || salvo?.test(k) || LO_QUE_SE_VE.has(k) || filas.some((f) => f.id === k)) continue;
    filas.push({ id: k, voz, idioma: "es-PY", texto: v, para });
    total += v.length;
  }
}

/*
 * **Y los sellos con nombre del cuaderno**, los del issue #25: lo que dice la
 * instructora al ganar cada uno y al tocarlo en el álbum, que es la misma
 * frase. Sus claves empiezan por `explica.`, pero van aquí, **al final**, y
 * no con las explicaciones: metidas en medio renumerarían las frases de la
 * instructora ya grabadas, por lo mismo que las escenas del inicio. El nombre
 * de cada sello se lee y no se dice. Ver `src/flight/sellos.ts` y
 * `PENDIENTE-VOCES-sellos.md`.
 */
const DE_LOS_SELLOS = /^explica\.sello\.[\w-]+\.texto$/;
/** Los sellos que llegaron después de grabar los del issue: van al final. Ver `DE_LOS_SELLOS_NUEVOS`. */
const SELLOS_NUEVOS = new Set(["explica.sello.teno.texto"]);
for (const [k, v] of es) {
  if (!DE_LOS_SELLOS.test(k) || SELLOS_NUEVOS.has(k) || filas.some((f) => f.id === k)) continue;
  filas.push({
    id: k,
    voz: "instructor",
    idioma: "es-PY",
    texto: v,
    para: "los sellos del cuaderno: al ganarlos y al tocarlos en el álbum",
  });
  total += v.length;
}

/*
 * **Y la comandante siempre distinta**, detrás de los sellos, por lo mismo:
 * lo ya grabado no se renumera. Con la voz de Jazlyn y con chispa, como todo
 * lo suyo. Ver `DE_LA_COMANDANTE_VIVA`.
 */
for (const [k, v] of es) {
  if (!DE_LA_COMANDANTE_VIVA.test(k) || filas.some((f) => f.id === k)) continue;
  filas.push({
    id: k,
    voz: "comandante",
    idioma: "es-PY",
    texto: v,
    para: k.startsWith("comandante.bienvenida.")
      ? "la bienvenida de la comandante, en una de sus formas: se monta con el plan y el tiempo de allá"
      : "lo que cuenta la comandante en un crucero largo",
  });
  total += v.length;
}
/*
 * **Y el ejercicio de la tormenta**, también al final y por lo mismo que los
 * sellos: sus claves empiezan por `ejercicio.` y, metidas con las de los
 * ejercicios de emergencia, renumerarían las frases de la instructora ya
 * grabadas. Todas van en calma, como cualquier `ejercicio.` —ver el bucle de
 * más abajo—, y las que cuentan el rayo y lo que sacude, además, en
 * `EN_CALMA_COMO_SE_ESCRIBE`, que es donde se busca.
 *
 * Y la respuesta del control al desvío, en las dos torres: la pieza de
 * «deviation right of route approved, advise clear of weather», que va detrás
 * de la matrícula en la receta `torre.desvioDerecha` —y la de la izquierda—.
 * Ver `src/flight/practica-de-tormenta.ts`, `avisarDelRodeo` en
 * `src/game.ts` y `PENDIENTE-VOCES-tormenta.md`.
 */
const DE_LA_TORMENTA = /^ejercicio\.tormenta\./;
for (const [k, v] of es) {
  if (!DE_LA_TORMENTA.test(k) || filas.some((f) => f.id === k)) continue;
  filas.push({
    id: k,
    voz: "instructor",
    idioma: "es-PY",
    texto: v,
    para: "el ejercicio de la tormenta: rodearla, lo de dentro y el rayo",
  });
  total += v.length;
}
const DESVIO_POR_LA_TORMENTA = [
  [
    "torre.solo.desvioDerecha",
    "deviation right of route approved, advise clear of weather",
    "el control aprueba el desvío por la derecha de la tormenta",
  ],
  [
    "torre.solo.desvioIzquierda",
    "deviation left of route approved, advise clear of weather",
    "el control aprueba el desvío por la izquierda de la tormenta",
  ],
];
for (const [id, texto, para] of DESVIO_POR_LA_TORMENTA) {
  for (const voz of ["torre", "torre-canarias"]) {
    filas.push({
      id: voz === "torre" ? id : id.replace("torre.", "torre.canario."),
      voz,
      idioma: "en",
      texto,
      para,
    });
    total += texto.length;
  }
}
// Y lo que se ve, cuando pasa, la siesta, lo que se oye cambiar, la llegada, el baño, lo de la demostración, la luz verde, lo que se reconoce al llegar, armá tu avión, la ventanilla viva, la gracia y el silbo, el toque en tierra y los caminos de Mazo: al final de cada voz. Ver `DE_LO_QUE_SE_VE`, `DE_LA_SIESTA`, `DE_LO_QUE_SE_OYE`, `DE_LA_LLEGADA`, `DEL_BANO`, `DE_LA_DEMOSTRACION`, `DE_LA_LUZ_VERDE`, `DE_LO_QUE_SE_RECONOCE`, `DE_ARMA_TU_AVION`, `DE_LA_VENTANILLA_VIVA`, `DE_LA_GRACIA_Y_EL_SILBO`, `DEL_TOQUE` y `DE_LOS_CAMINOS`.
for (const [id, voz, para] of [...DE_LO_QUE_SE_VE, ...DE_LA_SIESTA, ...DE_LO_QUE_SE_OYE, ...DE_LA_LLEGADA, ...DEL_BANO, ...DE_LA_DEMOSTRACION, ...DE_LA_LUZ_VERDE, ...DE_LO_QUE_SE_RECONOCE, ...DE_ARMA_TU_AVION, ...DE_LA_VENTANILLA_VIVA, ...DE_LA_GRACIA_Y_EL_SILBO, ...DEL_TOQUE, ...DE_LOS_CAMINOS, ...DE_LO_QUE_TOCA, ...DE_LOS_INSTRUMENTOS]) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz, idioma: "es-PY", texto, para });
  total += texto.length;
}
/*
 * **Y la moderada dicha a quien la oye**, al final de todo lo de la comandante,
 * por lo mismo: lo ya grabado no se renumera. Ver `DE_LA_TURBULENCIA_A_QUIEN_LA_OYE`.
 */
for (const [k, v] of es) {
  if (!DE_LA_TURBULENCIA_A_QUIEN_LA_OYE.test(k) || filas.some((f) => f.id === k)) continue;
  filas.push({
    id: k,
    voz: "comandante",
    idioma: "es-PY",
    texto: v,
    para: k.includes(".sentados.")
      ? "el anuncio de la turbulencia moderada con el pasaje ya sentado"
      : "el anuncio de la turbulencia moderada en el avión sin tripulación de cabina",
  });
  total += v.length;
}

/*
 * **Y el vuelo vivo**, detrás de todo: ver `DEL_VUELO_VIVO`. La comandante,
 * por la megafonía; la instructora, al lado, en la avioneta.
 */
for (const [k, v] of es) {
  if (!DEL_VUELO_VIVO.test(k) || filas.some((f) => f.id === k)) continue;
  const deLaComandante = k.startsWith("comandante.");
  filas.push({
    id: k,
    voz: deLaComandante ? "comandante" : "instructor",
    idioma: "es-PY",
    texto: v,
    para: k.startsWith("comandante.sigue.") || k.startsWith("seguir.")
      ? "el vuelo siguiente: adónde se puede seguir volando desde aquí, al acabar"
      : "el vuelo normal, contado como en uno de verdad",
  });
  total += v.length;
}
/*
 * Y los niveles de los saltos cortos, tres y cuatro mil pies, con la
 * plantilla de los demás: ver `NIVELES_BAJOS` en
 * `src/audio/partes-de-la-comandante.ts`.
 */
{
  const plantilla = es.get("comandante.previsto.nivel");
  for (const n of [3, 4]) {
    const id = `comandante.previsto.nivel.${n}`;
    if (filas.some((f) => f.id === id)) continue;
    const texto = conNumero(plantilla, n);
    filas.push({ id, voz: "comandante", idioma: "es-PY", texto, para: "a qué altura se va, detrás de la bienvenida: los saltos cortos" });
    total += texto.length;
  }
}
for (const k of VARIANTES_AL_FINAL) {
  for (const [n, otra] of (variantes.get(k) ?? []).entries()) {
    const id = `${k}~${n + 2}`;
    if (filas.some((f) => f.id === id)) continue;
    filas.push({
      id,
      voz: "comandante",
      idioma: "es-PY",
      texto: otra,
      para: "la megafonía de cabina, para el pasaje · otra forma de decirlo",
    });
    total += otra.length;
  }
}

/*
 * **Y lo de cada avión**, detrás del vuelo vivo, que ya está grabado: ver
 * `DE_CADA_AVION`.
 */
for (const [id, voz, para] of DE_CADA_AVION) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz, idioma: "es-PY", texto, para });
  total += texto.length;
}

/*
 * **Y la tarjeta del tiempo, explicada** (31-10-2026): lo que dice la
 * instructora al abrirse —qué es, qué pasa hoy acá o donde vamos, y qué se
 * puede elegir—, en piezas que se montan con la receta `parte.explica`, y lo
 * que dice cada botón de la decisión al señalarlo. Las claves se montan en el
 * juego, así que el lector de `.decir(` no las ve: van escritas aquí, al final
 * de la instructora, que lo grabado no se renumera. La receta va a
 * `crudo/instructor/recetas.json` al grabarlas:
 * `"parte.explica": ["parte.explica.miramos", "{porque}", "{eleccion?}"]`.
 * Ver `src/flight/explicacion-del-parte.ts`.
 */
const DE_LA_TARJETA_DEL_TIEMPO = [
  ["parte.explica.miramos", "la tarjeta del tiempo al abrirse: qué es"],
  ...["tormenta", "visibilidad", "techo", "visibilidadYTecho", "cruzado", "pista"].map((m) => [
    `parte.explica.aca.${m}`,
    "la tarjeta del tiempo al abrirse: qué pasa hoy en el campo de salida, en sencillo",
  ]),
  ...["tormenta", "visibilidad", "techo", "visibilidadYTecho", "cruzado"].map((m) => [
    `parte.explica.alla.${m}`,
    "la tarjeta del tiempo al abrirse: qué pasa hoy en el campo de llegada, en sencillo",
  ]),
  ["parte.explica.elegis", "la tarjeta del tiempo al abrirse, en Guyrami y Tukã: las tres cosas que se pueden hacer"],
  ["parte.explica.tambienSalir", "la tarjeta del tiempo al abrirse, desde Taguato: detrás del porqué, que salir igual también se puede"],
  ["parte.explica.bien", "la tarjeta del tiempo abierta a mano un día bueno"],
  ["parte.senala.quedarse", "la tarjeta del tiempo: qué hace el botón de quedarse, al señalarlo"],
  ["parte.senala.esperar", "la tarjeta del tiempo: qué hace el botón de esperar, al señalarlo"],
  ["parte.senala.salirIgual", "la tarjeta del tiempo: qué hace el botón de salir igual, al señalarlo"],
];
for (const [id, para] of DE_LA_TARJETA_DEL_TIEMPO) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}

/*
 * **Y la pantalla de las teclas y el final del vuelo, explicados al abrirse**
 * (31-10-2026), como la tarjeta del tiempo: una frase por tramo para las
 * teclas, y para el final las piezas que van detrás del reconocimiento ya
 * grabado —«¡Buen vuelo!»—, montadas con la receta `fin.explica`. Al final de
 * la instructora, que lo grabado no se renumera. La receta va a
 * `crudo/instructor/recetas.json` al grabarlas:
 * `"fin.explica": ["{nivel}", "{hoja?}", "{como}"]`. Ver
 * `src/flight/explicacion-al-abrir.ts`.
 */
const DE_LAS_PANTALLAS_QUE_SE_EXPLICAN = [
  ["teclas.explica.abajo", "la pantalla de las teclas al abrirse, en Guyrami y Tukã: las del dibujo se encienden"],
  ["teclas.explica.arriba", "la pantalla de las teclas al abrirse, desde Taguato: qué hace cada una y dónde se cambian"],
  ["fin.explica.hoja", "el final del vuelo, detrás del reconocimiento: qué es la hoja, si hay algún visto"],
  ["fin.explica.abajo", "el final del vuelo, en Guyrami y Tukã: la raya del plano y la flecha de volver a volar"],
  ["fin.explica.arriba", "el final del vuelo, desde Taguato: la raya del plano y el botón «Otro vuelo»"],
];
for (const [id, para] of DE_LAS_PANTALLAS_QUE_SE_EXPLICAN) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}

/*
 * **Y fuera lo que no se graba: lo que se monta.**
 *
 * Las frases con hueco —«{indicativo}, en final»— no son frases: son recetas.
 * Lo que se graba son sus piezas, que ya están en la lista por su cuenta. Si se
 * quedan aquí, el día que alguien pida grabar esa voz se gasta saldo en que
 * alguien lea en voz alta «llave indicativo coma en final», y encima ese
 * fichero tapa a la receta: el pack busca por clave y encuentra el churro antes
 * que el montaje. Se cuela solo, porque salen del diccionario y el diccionario
 * las tiene con hueco.
 */
const conHueco = filas.filter((f) => f.texto.includes("{"));
if (conHueco.length) {
  filas = filas.filter((f) => !f.texto.includes("{"));
  console.log(
    `\n  ${conHueco.length} no se graban, se montan: ` +
      conHueco.map((f) => f.id).join(", "),
  );
}

/*
 * **Y las que se graban en calma, con cómo se graban.**
 *
 * Dos avisos de la instructora salieron gritados —el de terreno y el de sacar
 * el tren— y estuvieron meses apartados en `A_VOCES`, cayendo en la voz del
 * navegador, que en Brave para Linux es muda: el aviso de terreno, sin voz. La
 * toma gritada no es un defecto del texto sino de la lectura: una orden de dos
 * palabras con punto en medio es justo lo que un sintetizador lee como alarma.
 *
 * Así que la receta de la toma se escribe aquí y viaja con la frase, para que
 * el día que se rehaga salga igual: `dicho` es lo que se le da a leer —las
 * mismas palabras que la tarjeta, con la puntuación de quien lo dice sin
 * levantar la voz— y `ajustes` los de la voz, estables y sin exagerar. Firme,
 * no alarmada: la calma es la forma que tiene la seguridad de funcionar.
 */
const AJUSTES_EN_CALMA = {
  stability: 0.85,
  similarity_boost: 0.75,
  style: 0,
  use_speaker_boost: false,
  speed: 0.95,
};
/*
 * **Y las explicaciones de los avisos de las cajas, también.** Suenan justo
 * detrás de la máquina —*terrain*, *sink rate*— y son la otra mitad de la
 * lección: la primera alarma de avión que se oye, y detrás alguien que no se
 * asusta. Leídas como alarma, enseñarían lo contrario. Ver
 * `flight/escalera.ts`.
 */
const EN_CALMA = {
  "vuelo.terrenoSube": "El suelo está cerca: subí.",
  "vuelo.terrenoBajo": "Vas muy bajo: subí un poco.",
  "vuelo.bajasRapido": "Bajás muy de golpe: levantá un poco la nariz.",
  "vuelo.muyInclinado": "Estás muy inclinado: enderezá las alas.",
  "vuelo.quitaElGas": "Quitá el gas.",
  "vuelo.sacaElTren": "Sacá el tren.",
  // Y el tono del avisador de altitud, contado detrás de la caja.
  "vuelo.tonoDeAltitudCerca":
    "Ese tono avisa que ya casi llegamos a la altura de la ventanilla. Ahí se nivela.",
  "vuelo.tonoDeAltitudFuera":
    "Ese tono avisa que nos fuimos de la altura de la ventanilla. Volvé despacito.",
  /*
   * **Y la cabina sin aire, entera**: la explicación detrás de la caja, el
   * porqué de la máscara, la megafonía y el final. Es la emergencia que más
   * miedo da en las películas, y lo que se oye aquí tiene que ser gente que
   * sabe lo que hace y no se acelera. Ver `src/flight/despresurizacion.ts`.
   */
  "vuelo.cabinaSinPresion":
    "Se fue la presión de la cabina. Con calma: primero la máscara, y bajamos rápido a donde se respira. Gas al mínimo, aerofrenos afuera y nariz abajo.",
  "vuelo.cabinaSinPresionConTren":
    "Se fue la presión de la cabina. Con calma: primero la máscara, y bajamos rápido a donde se respira. Gas al mínimo, tren afuera y nariz abajo.",
  "vuelo.primeroLaTuya.segundos":
    "Cayeron las máscaras. Primero la tuya, porque a esta altura, sin oxígeno, quedan unos segundos para pensar bien: medio minuto o menos. Con la tuya puesta, ya podés ayudar.",
  "vuelo.primeroLaTuya.minuto":
    "Cayeron las máscaras. Primero la tuya, porque a esta altura, sin oxígeno, queda más o menos un minuto para pensar bien. Con la tuya puesta, ya podés ayudar.",
  "vuelo.primeroLaTuya.minutos":
    "Cayeron las máscaras. Primero la tuya, porque a esta altura, sin oxígeno, quedan unos pocos minutos para pensar bien. Con la tuya puesta, ya podés ayudar.",
  "comandante.descensoDeEmergencia": "Tripulación, descenso de emergencia.",
  "comandante.mascaras":
    "Señores pasajeros, les habla la comandante. Pónganse la máscara de oxígeno sobre la nariz y la boca: primero la suya, y después ayuden a los demás. Vamos a bajar rápido a una altura donde se respira bien.",
  "tripulacion.mascaras":
    "Señoras y señores: tiren de la máscara hacia ustedes, pónganla sobre la nariz y la boca y respiren normal. Primero la suya, y después ayuden a los demás. Vamos a bajar a una altura donde se respira bien.",
  "tripulacion.canario.mascaras":
    "Señoras y señores: tiren de la mascarilla hacia ustedes, colóquensela sobre la nariz y la boca y respiren con normalidad. Pónganse primero la suya y luego ayuden a quien lo necesite. Vamos a bajar a una altura donde se respira bien.",
  // Y lo que explica detrás de la torre cuando hay aves en la final.
  "vuelo.aves.porQueSubir":
    "La torre avisa que hay pájaros en la final. Si ves alguno de frente, subí un poquito: cuando se asustan, los pájaros se tiran para abajo.",
};
for (const f of filas) {
  const dicho = EN_CALMA[f.id];
  if (!dicho) continue;
  f.dicho = dicho;
  f.ajustes = AJUSTES_EN_CALMA;
}
/*
 * **Y las que ya se escriben con las palabras de la calma**, que solo piden
 * los ajustes y un punto al final si no lo llevan. Van aparte para no copiar
 * aquí su texto entero, que se quedaría viejo el día que cambie el del
 * diccionario.
 */
const EN_CALMA_COMO_SE_ESCRIBE = new Set([
  /*
   * Los consejos de la bajada que suenan detrás de una caja —*airspeed low*
   * con lo lento, *sink rate* con lo que se hunde—: son la explicación de la
   * alarma, como `vuelo.bajasRapido`, a la que sustituyen. Ver `cantoDe` en
   * `src/flight/consejo-de-la-bajada.ts`.
   */
  "vuelo.consejo.masGas",
  "vuelo.consejo.narizAbajoMarca",
  "vuelo.consejo.narizArribaRitmo",
  "vuelo.consejo.narizArribaSuave",
  "vuelo.consejo.masGasSuave",
  // Detrás de *caution terrain*, como la de debajo detrás de *too low*.
  "vuelo.terrenoDelante",
  /*
   * Y la maniobra del TCAS explicada detrás de su caja: la primera orden de
   * un TCAS que se oye tiene que tener detrás a alguien que no se acelera.
   * Ver `Game.ordenDelTcas`.
   */
  "vuelo.ra.sube",
  "vuelo.ra.baja",
  "vuelo.ra.nivela",
  "vuelo.ra.vigila",
  "vuelo.ra.libre",
  // Y las del RA completo: cruzar, mantener, reforzar e invertir.
  "vuelo.ra.cruzaSube",
  "vuelo.ra.cruzaBaja",
  "vuelo.ra.mantiene",
  "vuelo.ra.mantieneCruzando",
  "vuelo.ra.subeMas",
  "vuelo.ra.bajaMas",
  "vuelo.ra.ahoraSube",
  "vuelo.ra.ahoraBaja",
  // El pitot tapado: parar en la carrera, el aplauso y volar sin anemómetro.
  "pitot.noMarca",
  "pitot.abortado",
  "pitot.enElAire",
  /*
   * Y las explicaciones que cuentan una alarma o la cabina sin aire, que las
   * demás de la ventana van con chispa: el TCAS cita su *traffic, traffic*, y
   * leído como alarma enseñaría lo contrario.
   */
  "explica.tcas.ra",
  "explica.avisos.texto",
  "explica.mascaras.texto",
  /*
   * Y las de ahora que cuentan algo que no puede sonar a alarma: lo que va
   * detrás del «autopilot disconnect» al soltarlo para aterrizar, el permiso
   * que la torre quita con la pista ocupada —irse al aire no es una
   * emergencia—, la reserva y el combustible mínimo, y los frenos que no
   * salieron al tocar.
   */
  "vuelo.automaticoParaAterrizar",
  "vuelo.permisoAnulado",
  "vuelo.reservaAqui",
  "vuelo.reservaMinimo",
  "vuelo.sinFrenosDeTierra",
  /*
   * Y la turbulencia de grado fuerte, que la comandante cuenta firme y no
   * alarmada: la calma es la forma que tiene la seguridad de funcionar. Las
   * demás de la turbulencia van con chispa, como todo lo suyo. Ver
   * `src/audio/anuncio-de-turbulencia.ts`.
   */
  "comandante.turbulencia.fuerte",
  "comandante.turbulencia.ahora.fuerte",
  "comandante.turbulencia.otraVez.fuerte",
  /*
   * Y en el ejercicio de la tormenta, lo que cuenta el rayo y lo que sacude:
   * para muchos, el primer rayo y la primera turbulencia que oyen contar. Ya
   * irían en calma por ser `ejercicio.`; aquí, para que se encuentren.
   */
  "ejercicio.tormenta.rayoLejos",
  "ejercicio.tormenta.adentro",
  "ejercicio.tormenta.rayoEnElAvion",
  "ejercicio.tormenta.salimos",
]);
for (const f of filas) {
  if (!EN_CALMA_COMO_SE_ESCRIBE.has(f.id)) continue;
  if (!/[.!?]$/.test(f.texto)) f.dicho = `${f.texto}.`;
  f.ajustes = AJUSTES_EN_CALMA;
}
/*
 * **Y todo lo de los ejercicios de emergencia, en calma.** Es el marco entero
 * del #90: la calma es el contenido, y la primera vez que alguien oiga que se
 * ha parado un motor tiene que oírlo de alguien que no se asusta. «V1» se lee
 * «ve uno», que es como lo dice en castellano quien vuela; escrito, el
 * sintetizador lo deletrea. Ver `src/flight/ejercicios.ts`.
 */
for (const f of filas) {
  if (!f.id.startsWith("ejercicio.")) continue;
  const texto = f.texto.replaceAll("V1", "ve uno");
  f.dicho = /[.!?]$/.test(texto) ? texto : `${texto}.`;
  f.ajustes = AJUSTES_EN_CALMA;
}

/*
 * **Y las que se escriben de un modo y se leen de otro.** «En V» es una letra
 * suelta, y una letra suelta la lee cada voz a su manera —«uve» en Madrid—.
 * En Paraguay se dice «ve», y así se le da a leer. Ver `vuelo.aves.enUve`.
 */
const ASI_SE_LEE = {
  "vuelo.aves.enUve":
    "¡Mirá, pájaros volando en ve! Cada uno va en el aire que sube junto a la punta del ala del de adelante. Los aviones hacemos al revés: ese remolino lo esquivamos.",
  /*
   * Y la TORA, que por radio se dice como palabra —«tora»— y no letra a
   * letra: escrita en mayúsculas, una voz inglesa la deletrea.
   */
  "torre.solo.toraRunway": "Tora runway",
  "torre.canario.solo.toraRunway": "Tora runway",
};
for (const f of filas) {
  const dicho = ASI_SE_LEE[f.id];
  if (dicho) f.dicho = dicho;
}
/*
 * **Y los rótulos de cabina, como se dicen en una cabina.** Las explicaciones
 * los nombran —IAS, HDG, T/D, TCAS— y una voz castellana los deletrea en
 * castellano, «i, a, ese», o los lee como palabra. No se traducen nunca: se
 * dicen letra a letra en inglés o como los dice quien vuela —«ti-di», «en
 * uan», *heading*—, que es lo que se va a oír el día que se suba a uno. Y los
 * números del TCAS, como se leen en la pantalla: «más diez», «menos cero
 * cinco». El texto escrito no cambia: esto es solo lo que se le da a leer.
 */
const SIGLAS = [
  ["TCAS STBY", "ti-cas standby"],
  ["TA ONLY", "ti-ei only"],
  ["CAB ALT", "cab alt"],
  ["TCAS", "ti-cas"],
  ["IAS", "ai-ei-es"],
  ["HDG", "heading"],
  ["ALT", "alt"],
  ["V/S", "vi-es"],
  ["T/D", "ti-di"],
  ["T/C", "ti-si"],
  ["GS", "yi-es"],
  ["N1", "en uan"],
  // Los del helicóptero, letra a letra en inglés, como se dicen en su cabina.
  ["FLI", "ef-el-ai"],
  ["NR", "en-ar"],
  ["NF", "en-ef"],
  ["NG", "en-yi"],
  ["RPM", "ar-pi-em"],
  ["ZP", "zeta pe"],
];
const NUMEROS_QUE_SE_LEEN = [
  ["+10", "más diez"],
  ["−05", "menos cero cinco"],
  ["la pista 03", "la pista cero tres"],
];
const conSiglas = (texto) => {
  let dicho = texto;
  for (const [sigla, asi] of SIGLAS)
    dicho = dicho.replace(
      new RegExp(`(?<![\\w/])${sigla.replace("/", "\\/")}(?![\\w/])`, "g"),
      asi,
    );
  for (const [escrito, asi] of NUMEROS_QUE_SE_LEEN) dicho = dicho.replaceAll(escrito, asi);
  return dicho;
};
for (const f of filas) {
  if (!f.id.startsWith("explica.") && f.id !== "vuelo.despues.transpondedor") continue;
  const dicho = conSiglas(f.dicho ?? f.texto);
  if (dicho !== (f.dicho ?? f.texto)) f.dicho = dicho;
}

/*
 * **Y las de la ventanilla, al revés: con chispa.**
 *
 * Es lo contrario de un aviso. La comandante está contando algo bonito, con
 * desparpajo, y la referencia es el servicio a bordo con el maní de la granja,
 * no la señal de cinturones. Con los ajustes de la voz, que son los de una
 * megafonía seria, salía plano: «una azafata que no ha dormido bien».
 *
 * Menos estabilidad es más entonación —la voz sube y baja como quien cuenta
 * algo—, y el estilo es lo que ElevenLabs llama exagerar el de la voz: a
 * cuarenta y cinco sale con gracia sin pasarse a locutora de feria. El
 * refuerzo del hablante mantiene que siga siendo Jazlyn. Las de la
 * instructora igual: lo que cuenta es lo mismo y se cuenta con las mismas
 * ganas.
 */
// Y el vuelo largo, de lo último que hay en cada voz: lo ya grabado no se renumera.
for (const [id, voz, para] of DEL_VUELO_LARGO) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz, idioma: "es-PY", texto, para });
  total += texto.length;
}
/*
 * **Y las piezas del helicóptero** (11-11-2026): lo que cuenta la instructora
 * al tocar el rotor, el plato oscilante y el rotor de cola en la tarjeta del
 * Super Puma. Detrás de todo, que lo grabado no se renumera. Ver
 * `piezasDelHelicoptero` en `src/world/puntos-del-avion.ts`.
 */
const DEL_HELICOPTERO = [
  ["tarjeta.voz.rotor", "lo que explica el punto del rotor principal en la tarjeta del Super Puma"],
  ["tarjeta.voz.plato", "lo que explica el punto del plato oscilante en la tarjeta del Super Puma"],
  ["tarjeta.voz.rotorDeCola", "lo que explica el punto del rotor de cola en la tarjeta del Super Puma"],
  ["tarjeta.voz.trenHelicoptero", "lo que explica el punto del tren en la tarjeta del Super Puma, que se recoge"],
];
for (const [id, para] of DEL_HELICOPTERO) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}
/*
 * **Y el APAPI** (12-11-2026): las dos luces de la 21 de Pedro Juan
 * Caballero, que en la senda son una blanca y una roja y no dos y dos. La
 * tarjeta de la senda, los cuatro consejos que apuntan a sus luces y lo que
 * explica tocar la tarjeta. Detrás de todo, que lo grabado no se renumera.
 * Ver `apapi` en `src/world/sendas-publicadas.ts`.
 */
const DEL_APAPI = [
  ["vuelo.apapiBien", "en la final con APAPI, en la senda: una roja y una blanca"],
  ["vuelo.consejo.narizAbajoApapi", "consejo de la final con APAPI: un poco alto, la nariz abajo hasta ver una de cada"],
  ["vuelo.consejo.narizArribaApapi", "consejo de la final con APAPI: un poco bajo, la nariz arriba hasta ver una de cada"],
  ["vuelo.consejo.masGasApapi", "consejo de la final con APAPI en el avión de cables: bajo, un toque de gas"],
  ["vuelo.consejo.menosGasApapi", "consejo de la final con APAPI en el avión de cables: alto, menos gas"],
  ["explica.apapi.texto", "lo que explica tocar la tarjeta del APAPI en la final"],
];
for (const [id, para] of DEL_APAPI) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}
/*
 * **Y la misión de Teno con el Super Puma** (12-11-2026): lo que cuenta la
 * instructora en cada paso, en los tres peldaños de abajo, y lo que dice la
 * tripulación en el de cabina. La tripulación, con la voz de Airam
 * (`tierra-canarias`): un tripulante del batallón de helicópteros de Los
 * Rodeos es de allí y habla por el interfono, que es lo que ya hace Airam con
 * el tractor; y en un helicóptero no hay tractor que empujar, así que no se
 * pisan. Detrás de todo, que lo grabado no se renumera. Las palabras cortas de
 * la tarjeta se leen y no se graban. Ver `TENO` en `src/content/missions.ts`.
 */
const DE_LA_MISION_DE_TENO = [
  ["presenta", "al empezar: qué pasó en Punta de Teno en 2016"],
  ["ir", "al despegar de Los Rodeos: por dónde se va a Teno"],
  ["posarse", "llegando a Teno: posarse en el llano junto al faro"],
  ["suben", "posado junto al faro: la tripulación ayuda a subir"],
  ["porDelante", "a mitad de la subida: por delante, nunca por la cola"],
  ["despegar", "ya a bordo: despegar de Teno"],
  ["garachico", "en el aire: al puerto de Garachico"],
  ["bajan", "posado en Garachico: la gente baja"],
  ["cierre", "al acabar: lo que pasó de verdad"],
];
for (const [paso, para] of DE_LA_MISION_DE_TENO) {
  for (const [id, voz, quien] of [
    [`mission.teno.${paso}`, "instructor", "la instructora"],
    [`mission.teno.tripulacion.${paso}`, "tierra-canarias", "la tripulación, en el peldaño de cabina"],
  ]) {
    const texto = es.get(id);
    if (!texto || filas.some((f) => f.id === id)) continue;
    filas.push({ id, voz, idioma: "es-PY", texto, para: `misión de Teno, ${quien}: ${para}` });
    total += texto.length;
  }
}
/*
 * **Y el sello de Teno** (12-11-2026), el del final de la misión del
 * helicóptero: lo que dice la instructora al ganarlo y al tocarlo en el
 * álbum. Es del grupo de los sellos, pero esos ya están grabados y metido con
 * ellos renumeraría los que van detrás: va al final, detrás de la misión que
 * lo da. Ver `SELLOS` en `src/flight/sellos.ts`.
 */
const DE_LOS_SELLOS_NUEVOS = [
  ["explica.sello.teno.texto", "los sellos del cuaderno: el de Teno, al acabar la misión y al tocarlo en el álbum"],
];
for (const [id, para] of DE_LOS_SELLOS_NUEVOS) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}
/*
 * **Y los dos diales de la VMS del helicóptero** (12-11-2026): lo que cuenta
 * la instructora al tocar el FLI y el reloj del rotor en el cuadro del Super
 * Puma. Son del grupo de las explicaciones, pero metidas con ellas
 * renumerarían las ya grabadas: van detrás de todo. Ver `FLI` y `ROTOR` en
 * `src/ui/explicaciones-de-serie.ts`.
 */
const DE_LA_VMS = [
  ["explica.fli.texto", "lo que explica tocar el FLI en la pantalla de motores del helicóptero"],
  ["explica.rotor.texto", "lo que explica tocar el reloj del rotor en la pantalla de motores del helicóptero"],
];
for (const [id, para] of DE_LA_VMS) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  // Con los rótulos como se dicen en cabina —«ef-el-ai», «en-ar»—, que el
  // repaso de `SIGLAS` de más arriba ya pasó cuando estas llegan.
  const dicho = conSiglas(texto);
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para, ...(dicho !== texto ? { dicho } : {}) });
  total += texto.length;
}
/*
 * **Y cada lío, con su arreglo de un toque** (15-11-2026): quien se pierde
 * lejos o mar adentro, al que la instructora señala la flecha de casa, y quien
 * se queda parado en la hierba, al que le señala el tractor. Son del
 * grupo `vuelo`, pero metidas con él renumerarían las ya grabadas: van detrás
 * de todo. Ver `flight/perdido.ts` y `world/vuelta-a-la-raya.ts`.
 */
const DE_LOS_LIOS = [
  ["vuelo.perdido", "lejos del campo o mar adentro, en el avión con automático: tocá la flecha de casa, que brilla"],
  ["vuelo.perdidoSinAutomatico", "lo mismo en el avión sin automático: se vira a mano hasta que la flecha apunte arriba"],
  ["vuelo.perdido.volvemos", "al tocar la flecha de casa: el automático ya gira hacia el campo"],
  ["vuelo.tractorALaRaya", "parado en la hierba, fuera de la raya: tocá el tractor, que late, y te lleva a la raya"],
];
for (const [id, para] of DE_LOS_LIOS) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}
for (const [id, voz, para] of DEL_TUJUJU) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz, idioma: "es-PY", texto, para });
  total += texto.length;
}
/*
 * **Y los flaps del despegue** (16-11-2026): la lista de antes de despegar,
 * la instructora que los pone o los sube en los peldaños de abajo, lo que
 * explica detrás del aviso de configuración y la orden «flaps up» del peldaño
 * de cabina. Son del grupo `vuelo` y de la cabina, pero metidas con ellos
 * renumerarían las ya grabadas: van detrás de todo. Ver
 * `src/flight/flaps-de-despegue.ts` y el ADR 0027, enmienda H14a.
 */
const DE_LOS_FLAPS_DEL_DESPEGUE = [
  ["vuelo.flapsParaDespegar", "en el punto de espera: la lista de antes de despegar pide los flaps de despegue, una muesca"],
  ["vuelo.flapsDeDespeguePuestos", "en los peldaños de abajo, si no se pusieron: los pone la instructora y lo dice"],
  ["vuelo.recogeLosFlaps", "tras despegar, a su altura y su velocidad: subí los flaps"],
  ["vuelo.losFlapsLosSubiYo", "en los peldaños de abajo, si no se subieron: los sube la instructora y lo dice"],
  ["vuelo.avisoDeConfiguracion", "detrás del aviso de configuración de despegue, en los peldaños de abajo: qué sonó y qué se hace"],
];
for (const [id, para] of DE_LOS_FLAPS_DEL_DESPEGUE) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}
/*
 * **Y el TERR INHIBIT del Tujuju** (16-11-2026): la instructora cuenta por qué
 * quien va al lado apaga la mirada de delante del avisador de terreno al llegar
 * a la granja, y que la vuelve a encender lejos de ella. Detrás de todo, por lo
 * mismo que las de arriba. Ver `src/flight/inhibir-terreno.ts` y el ADR 0027,
 * enmienda H14d.
 */
const DEL_TERR_INHIBIT = [
  ["vuelo.terrInhibit.apagado", "llegando a una pista que no está en la base del avisador de terreno: quien va al lado lo inhibe"],
  ["vuelo.terrInhibit.prendido", "lejos ya de esa pista: quien va al lado lo vuelve a encender"],
];
for (const [id, para] of DEL_TERR_INHIBIT) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}
if (!filas.some((f) => f.id === "cabina.flapsUp")) {
  filas.push({
    id: "cabina.flapsUp",
    voz: "cabina",
    idioma: "en",
    texto: "flaps up",
    para: "tras despegar, a su altura y su velocidad: la orden de recoger los flaps",
  });
  total += "flaps up".length;
}
/*
 * **Y los ochenta nudos de la carrera de despegue** (20-11-2026), que canta
 * quien vigila en el E-Jet: «EIGHTY KNOTS» cuando el avión «accelerates past
 * 80 KIAS» (SOPM-1755 de Embraer, rev. 19, 3-15-01). Solo el JAZ 90: de los
 * demás no se ha leído el canto en su manual. Detrás de todo, como «flaps up»,
 * para no renumerar las ya grabadas. Ver `CANTOS_DEL_DESPEGUE` en
 * `src/audio/cabina.ts` y el ADR 0014, enmienda H44a.
 */
if (!filas.some((f) => f.id === "cabina.eightyKnots")) {
  filas.push({
    id: "cabina.eightyKnots",
    voz: "cabina",
    idioma: "en",
    texto: "eighty knots",
    para: "en la carrera de despegue: el anemómetro pasa por ochenta nudos",
  });
  total += "eighty knots".length;
}
/*
 * **Y el anillo turbillonario del helicóptero** (16-11-2026): la instructora
 * cuenta, con calma, que el rotor se hunde en su propio viento, que subir el
 * colectivo no saca y que se sale hacia delante. Del grupo `vuelo`, pero metida
 * con ellas renumeraría las ya grabadas: va detrás de todo. Ver
 * `src/flight/helicoptero.ts` (`zonaDelAnillo`) y el ADR 0026, enmienda H16b.
 */
const DEL_ANILLO = [
  ["vuelo.anillo", "en el helicóptero, al entrar en el anillo turbillonario, en los peldaños de abajo: qué pasa y cómo se sale"],
];
for (const [id, para] of DEL_ANILLO) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}
/*
 * **Y la autorrotación del helicóptero** (16-11-2026, #110): la presentación, lo
 * que pasa al pararse los motores y en la recogida —con la ayuda en Tukã, a
 * mano en Taguató— y el cierre; y lo que cuenta la instructora detrás del aviso
 * de vueltas bajas del rotor. Detrás de todo, también del anillo, por lo mismo que las de arriba, y
 * en calma como todo ejercicio. Ver `src/flight/ejercicios.ts` y el ADR 0026.
 */
const DE_LA_AUTORROTACION = [
  ["ejercicio.autorrotacion.antes", "el ejercicio de la autorrotación, antes de empezar"],
  ["ejercicio.autorrotacion.ahora", "al pararse los motores, en Tukã: la ayuda lleva el colectivo"],
  ["ejercicio.autorrotacion.ahoraTuyo", "al pararse los motores, en Taguató: colectivo abajo y la nariz"],
  ["ejercicio.autorrotacion.recogida", "a cien pies, en Tukã: la ayuda levanta la nariz"],
  ["ejercicio.autorrotacion.recogidaTuya", "a cien pies, en Taguató: levantá la nariz, nivelá y colectivo arriba"],
  ["ejercicio.autorrotacion.bien", "el cierre de la autorrotación"],
  ["vuelo.rotorBajo", "detrás del aviso de vueltas bajas del rotor, en el aire: colectivo abajo"],
  ["vuelo.rotorBajo.toma", "detrás del aviso de vueltas bajas del rotor, en la toma sin motor: es lo normal"],
];
for (const [id, para] of DE_LA_AUTORROTACION) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}
/*
 * **Y las lecciones del ala rotatoria** (16-11-2026, #113): quedarse quieto, el
 * par y el efecto suelo, cada una con su presentación, lo que se dice por el
 * camino en los peldaños de abajo y su celebración. La cuarta, la autorrotación,
 * es la de arriba. Detrás de todo, por lo mismo que las de arriba, y en calma
 * como todo ejercicio. Ver `src/flight/lecciones-del-rotor.ts` y el ADR 0026,
 * enmienda H17a.
 */
const DE_LAS_LECCIONES_DEL_ROTOR = [
  ["ejercicio.estacionario.antes", "quedarse quieto, antes de empezar, con la ayuda del colectivo (Guyrami y Tukã)"],
  ["ejercicio.estacionario.antesTuyo", "quedarse quieto, antes de empezar, con la palanca de verdad (Taguató)"],
  ["ejercicio.estacionario.asi", "quedarse quieto: al pararse en estacionario, la primera vez"],
  ["ejercicio.estacionario.bien", "quedarse quieto: diez segundos sin moverse del sitio, y se celebra"],
  ["ejercicio.par.antes", "el par, antes de empezar"],
  ["ejercicio.par.pedales", "el par: quieto en estacionario, los pedales pasan a quien vuela"],
  ["ejercicio.par.seVa", "el par: el morro se fue a la izquierda al subir el colectivo; pie derecho"],
  ["ejercicio.par.bien", "el par: subiendo con el pie que sostiene el morro, y se celebra"],
  ["ejercicio.efecto-suelo.antes", "el efecto suelo, antes de empezar: la aguja de la fuerza"],
  ["ejercicio.efecto-suelo.sube", "el efecto suelo: quieto cerca del suelo, ahora arriba"],
  ["ejercicio.efecto-suelo.baja", "el efecto suelo: quieto arriba después de abajo, ahora otra vez abajo"],
  ["ejercicio.efecto-suelo.bajaPrimero", "el efecto suelo: quieto arriba sin haber parado abajo, ahora abajo"],
  ["ejercicio.efecto-suelo.bien", "el efecto suelo: otra vez abajo, la aguja bajó, y se celebra"],
];
for (const [id, para] of DE_LAS_LECCIONES_DEL_ROTOR) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}
/*
 * **Y el compensador del despegue** (16-11-2026): la línea de la lista de
 * antes de despegar que va detrás de los flaps, la instructora que lo pone en
 * los peldaños de abajo y lo que explica detrás del aviso de configuración si
 * lo que falta es él. Del grupo `vuelo`, pero metidas con ellas renumerarían
 * las ya grabadas: van detrás de todo. Ver
 * `src/flight/compensador-de-despegue.ts` y el ADR 0027, enmienda H21a.
 */
const DEL_COMPENSADOR_DEL_DESPEGUE = [
  ["vuelo.compensadorParaDespegar", "en el punto de espera, detrás de los flaps: la lista de antes de despegar pide el compensador en su franja verde"],
  ["vuelo.compensadorDeDespeguePuesto", "en los peldaños de abajo, si no se puso: lo pone la instructora y dice por qué"],
  ["vuelo.avisoDeConfiguracionCompensador", "detrás del aviso de configuración de despegue, si lo que falta es el compensador: qué sonó y qué se hace"],
];
for (const [id, para] of DEL_COMPENSADOR_DEL_DESPEGUE) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}
const AJUSTES_CON_CHISPA = {
  stability: 0.35,
  similarity_boost: 0.8,
  style: 0.45,
  use_speaker_boost: true,
  speed: 1,
};
/*
 * **Y ninguna muy corta.** «Mirá a tu izquierda», veinte letras, volvió con
 * nueve segundos de voz; y grabada con la voz quieta, con cinco: con tan poco
 * texto el modelo sigue hablando por su cuenta. No era cosa de los ajustes
 * sino del texto, así que se alargó —«Mirá por la ventanilla, a tu
 * izquierda»— y aquí se avisa de la próxima que baje de treinta letras.
 */
/*
 * Y lo que el aire enseña por el camino, que también se cuenta con ganas: la
 * bolsa de papitas y la botella aplastada son cosas que hacen gracia, y una
 * lección dicha con voz de aviso es un sermón. Ver
 * `src/flight/lecciones-del-aire.ts`.
 */
/*
 * Y las explicaciones de la ventana —tocar una pieza del cuadro, los grados,
 * las curiosidades—, que son largas y se cuentan igual: con ganas, no al ritmo
 * de una orden de vuelo. Las que cuentan una alarma ya van en calma, y esas se
 * quedan así.
 */
/*
 * Y lo que cuenta la instructora del aviso de otro avión: que los aviones se
 * ayudan entre ellos es algo bonito, no una orden. Ver `contarElPirep` en
 * `src/game.ts`.
 */
const CON_CHISPA = (id) =>
  /*
   * Y la escena del modo inicio, entera: una madre con desparpajo enseñándole
   * a volar a Ara, y Ara preguntando con ganas. Ni una orden de vuelo ni
   * un aviso: es lo contrario de una voz quieta.
   *
   * **Menos la tripulante cuando habla en persona.** Con la chispa —poca
   * estabilidad y mucho estilo— titubeaba, se cortaba y sonaba insegura, «como
   * que no esté segura de lo que dice» (Enrique, 18-10). Por megafonía esos
   * cortecitos pasan, porque así suenan las de verdad, y la demostración se
   * queda como está; cara a cara con un niño, no. Una tripulante es una
   * profesional tranquila y segura: va con los ajustes de su voz.
   */
  (id.startsWith("inicio.") && !id.startsWith("inicio.tripulacion.pasaje.cerca.") && !id.startsWith("inicio.tripulacion.pasaje.derlis.")) ||
  id.startsWith("ventanilla.") ||
  id.startsWith("vuelo.aire.") ||
  id.startsWith("explica.") ||
  id === "vuelo.pirep";
for (const f of filas) {
  if (!CON_CHISPA(f.id) || f.ajustes) continue;
  f.ajustes = AJUSTES_CON_CHISPA;
  if (f.texto.length < 30)
    console.log(`\n  ¡Ojo! ${f.id} es muy corta para grabarla suelta: «${f.texto}»`);
}
/*
 * **Y todo lo que dice Jazlyn, no solo la ventanilla.**
 *
 * La queja era de ella entera —«conversaciones más naturales, con
 * desparpajo; NO una azafata que no ha dormido bien»— y solo se regrabó lo
 * que cuenta del paisaje. La bienvenida, el «armar toboganes y verificación
 * cruzada», el cinturón o la bajada seguían con la voz plana del 18 de
 * septiembre, y al lado de lo nuevo sonaban a otra persona. Una comandante
 * habla igual cuando saluda que cuando señala el Teide.
 */
for (const f of filas) {
  if (f.voz === "comandante" && !f.ajustes) f.ajustes = AJUSTES_CON_CHISPA;
}

/*
 * **Y la carta que se toca** (17-11-2026, #72): lo que dice la instructora al
 * tocar un elemento de la carta —la ficha del campo, el plano en vuelo y la
 * carta de aproximación—, una frase por tipo de elemento y no una por cada
 * radioayuda. Se cuentan como las explicaciones de la ventana, con ganas. Van
 * detrás de todo, por lo de siempre: lo ya grabado no se renumera. Ver
 * `TOCABLES` en `src/ui/carta/tocar-la-carta.ts`.
 *
 * Las siglas, como se dicen en cabina y no deletreadas en castellano. Van
 * aquí y no en `SIGLAS` de más arriba, que cambiaría lo que se le da a leer a
 * frases que ya están grabadas.
 */
const DE_LA_CARTA_QUE_SE_TOCA = [
  "pista", "calle", "plataforma", "aerodromo", "avion", "norte",
  "vor", "dme", "ndb", "ils",
  "twr", "atis", "app", "gnd", "afis", "frecuencia",
  "msa", "taa", "if", "faf", "mapt", "minimos", "frustrada",
];
const SIGLAS_DE_LA_CARTA = [
  ["VOR", "vor"],
  ["DME", "di-em-i"],
  ["NDB", "en-di-bi"],
  ["ILS", "ai-el-es"],
  ["MSA", "em-es-ei"],
  ["TAA", "ti-ei-ei"],
  ["ATIS", "atis"],
  ["AFIS", "afis"],
];
for (const tipo of DE_LA_CARTA_QUE_SE_TOCA) {
  const id = `carta.toca.${tipo}`;
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  let dicho = texto;
  for (const [sigla, asi] of SIGLAS_DE_LA_CARTA)
    dicho = dicho.replace(new RegExp(`(?<![\\w/])${sigla}(?![\\w/])`, "g"), asi);
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para: "lo que dice la instructora al tocar ese elemento en la carta: la ficha del campo, el plano en vuelo o la carta de aproximación",
    ...(dicho !== texto ? { dicho } : {}),
    ajustes: AJUSTES_CON_CHISPA,
  });
  total += texto.length;
}

/*
 * **Y «Seguí la aguja»** (17-11-2026, #51): el primer ejercicio de la radio
 * de navegación, el del NDB. La presentación, sintonizar, el morse que
 * identifica, la curva del perro, apuntar al viento a cada lado, el «así» y
 * la aguja que da la vuelta encima de la radio. Genéricas, sin el nombre de
 * la estación, porque valen en todo campo con NDB. Detrás de todo, y en calma
 * como todo ejercicio. Ver `src/flight/seguir-la-aguja.ts` y el ADR 0030,
 * enmienda H26b.
 */
const DE_LA_AGUJA = [
  ["ejercicio.aguja.antes", "seguí la aguja, antes de empezar: qué es la radio y qué hace la aguja del ADF"],
  ["ejercicio.aguja.sintonizar", "seguí la aguja: a los doce segundos, si el ADF sigue sin la radio del campo"],
  ["ejercicio.aguja.identificada", "seguí la aguja: detrás del morse de la radio, cuando acaba de sonar entero"],
  ["ejercicio.aguja.curva", "seguí la aguja: la estela del plano se aparta de la recta con el viento de costado"],
  ["ejercicio.aguja.alVientoDerecha", "seguí la aguja: catorce segundos después de la curva, con el viento por la derecha"],
  ["ejercicio.aguja.alVientoIzquierda", "seguí la aguja: catorce segundos después de la curva, con el viento por la izquierda"],
  ["ejercicio.aguja.asiVa", "seguí la aguja: la aguja quieta a un lado diez segundos, y se celebra"],
  ["ejercicio.aguja.bien", "seguí la aguja: la aguja da la vuelta encima de la radio, y se acaba"],
];
for (const [id, para] of DE_LA_AGUJA) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **Y «¿En qué radial estoy?»** (17-11-2026, #51): el segundo ejercicio de la
 * radio de navegación, el del VOR. La presentación, sintonizar, el morse y
 * girar el OBS, la barra centrada con FROM, el giro del avión sin que la barra
 * se mueva, la vuelta a la radio con TO y el paso por encima con la bandera.
 * Genéricas, sin el nombre del VOR ni el número del radial, porque valen en
 * todo campo con VOR. En calma, como todo ejercicio. Ver
 * `src/flight/en-que-radial-estoy.ts` y el ADR 0030, enmienda H26c.
 */
const DEL_RADIAL = [
  ["ejercicio.radial.antes", "¿en qué radial estoy?, antes de empezar: qué es un VOR y qué dice la NAV"],
  ["ejercicio.radial.sintonizar", "¿en qué radial estoy?: a los catorce segundos, si la NAV sigue sin el VOR del campo"],
  ["ejercicio.radial.identificada", "¿en qué radial estoy?: detrás del morse del VOR, y se pide girar el OBS"],
  ["ejercicio.radial.centrada", "¿en qué radial estoy?: la barra centrada con FROM, y se pide girar el avión"],
  ["ejercicio.radial.giro", "¿en qué radial estoy?: el avión giró un cuarto de vuelta y la barra casi no se movió"],
  ["ejercicio.radial.haciaLaRadio", "¿en qué radial estoy?: nueve segundos después del giro, volver a la radio con TO"],
  ["ejercicio.radial.pasada", "¿en qué radial estoy?: encima del VOR, la bandera y TO y FROM al revés, y se acaba"],
];
for (const [id, para] of DEL_RADIAL) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **Y «Interceptar un radial»** (17-11-2026, #51): el tercer ejercicio de la
 * radio de navegación, el segundo del VOR. La presentación con el OBS, la
 * barra a tope, la barra que se despega, pasarse y volver, y establecido en
 * el radial, en calma o corrigiendo el viento. Genéricas, sin el nombre del
 * VOR ni el número del radial, que va escrito en la tarjeta
 * (`ejercicio.interceptar.pedido`, que no se dice). Si se quita el VOR de la
 * NAV vale la de «¿En qué radial estoy?» tal cual. En calma, como todo
 * ejercicio. Ver `src/flight/interceptar-un-radial.ts` y el ADR 0030,
 * enmienda H26e.
 */
const DEL_CORTE = [
  ["ejercicio.interceptar.antes", "interceptar un radial, antes de empezar: el número de la tarjeta en el OBS"],
  ["ejercicio.interceptar.aTope", "interceptar un radial: el OBS en el radial pedido y la barra a tope"],
  ["ejercicio.interceptar.seMueve", "interceptar un radial: la barra se despega del tope, y se pide virar antes del centro"],
  ["ejercicio.interceptar.pasado", "interceptar un radial: la barra cruzó al otro lado, y se vuelve"],
  ["ejercicio.interceptar.establecido", "interceptar un radial: en el radial veinte segundos, en calma, y se acaba"],
  [
    "ejercicio.interceptar.establecidoAlViento",
    "interceptar un radial: en el radial veinte segundos con el morro contra el viento, y se acaba",
  ],
];
for (const [id, para] of DEL_CORTE) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **«Dos radiales que se cortan»** (#51, el cierre del peldaño del VOR): con
 * una sola NAV, el radial del VOR del campo, la otra radio, y la cruz de las
 * dos rayas en el plano, encima del avión o lejos de él si se tardó. Genéricas,
 * sin el nombre de las radios ni los números, que van escritos en la tarjeta
 * y en el plano. Si se quita la primera, vale la de «¿En qué radial estoy?»
 * («poné el VOR del campo en la NAV»), y al oír el morse de la otra, la suya
 * de identificada. En calma, como todo ejercicio. Ver
 * `src/flight/dos-radiales.ts` y el ADR 0030, enmienda H26g.
 */
const DEL_CRUCE = [
  ["ejercicio.cruce.antes", "dos radiales que se cortan, antes de empezar: las dos radios en la tarjeta y centrar la primera"],
  ["ejercicio.cruce.primera", "dos radiales que se cortan: la barra centrada con FROM en la primera, y su raya en el plano"],
  ["ejercicio.cruce.otra", "dos radiales que se cortan: poner la otra radio en la NAV, detrás de la primera o si se quita"],
  ["ejercicio.cruce.aqui", "dos radiales que se cortan: la segunda raya, y la cruz cae encima del avión"],
  ["ejercicio.cruce.tarde", "dos radiales que se cortan: la segunda raya, y la cruz cae lejos porque el avión voló entre una y otra"],
];
for (const [id, para] of DEL_CRUCE) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **«Aterrizar con las agujas»** (#51, el peldaño del ILS): el localizador
 * cortado de costado, la senda capturada desde abajo y las dos agujas en cruz
 * hasta los mínimos; ahí, la pista o la frustrada, que se felicita igual.
 * Genéricas, sin el nombre del ILS, su frecuencia ni su curso, que van
 * escritos en la tarjeta como en una carta de aproximación. En calma, como
 * todo ejercicio. Ver `src/flight/ils-con-agujas.ts` y el ADR 0030, enmienda
 * H26i.
 */
const DEL_ILS = [
  ["ejercicio.ils.antes", "aterrizar con las agujas, antes de empezar: el ILS en la NAV y qué dice cada aguja"],
  ["ejercicio.ils.sintonizar", "aterrizar con las agujas: se quitó el ILS de la NAV, volver a ponerlo"],
  ["ejercicio.ils.aTope", "aterrizar con las agujas: la aguja del localizador a tope, cortándolo de costado"],
  ["ejercicio.ils.seMueve", "aterrizar con las agujas: la aguja del localizador se despega, virar ya"],
  ["ejercicio.ils.enElLocalizador", "aterrizar con las agujas: establecido en el localizador, la senda todavía arriba"],
  ["ejercicio.ils.capturada", "aterrizar con las agujas: la senda capturada desde abajo, las dos agujas en cruz"],
  ["ejercicio.ils.pista", "aterrizar con las agujas: los mínimos con las dos agujas dentro, y la pista a la vista"],
  ["ejercicio.ils.frustrada", "aterrizar con las agujas: los mínimos con una aguja fuera, la frustrada felicitada"],
  // El cierre de la pista, en el panel del final; el de la frustrada solo se lee (H26j).
  ["ejercicio.ils.cierrePista", "aterrizar con las agujas: el panel del final, aterrizado"],
];
for (const [id, para] of DEL_ILS) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **«Apuntá al viento»** (#51, el peldaño de la deriva): el morro en un sitio
 * que se ve con el viento de costado, la raya blanca que se aparta de la
 * magenta y apuntar un poco al viento. Genéricas, sin el nombre del sitio, que
 * va escrito en la tarjeta. En calma, como todo ejercicio. El cierre solo se
 * lee. Ver `src/flight/deriva.ts` y el ADR 0031.
 */
const DE_LA_DERIVA = [
  ["ejercicio.deriva.antes", "apuntá al viento, antes de empezar: el morro al final de la raya magenta y la blanca, adonde va el avión"],
  ["ejercicio.deriva.deLado", "apuntá al viento: la raya blanca se fue de costado, apuntar un poco al viento"],
  ["ejercicio.deriva.alViento", "apuntá al viento: corregido, la raya blanca sale derecha"],
  ["ejercicio.deriva.enCalma", "apuntá al viento, en calma: el avión va adonde apunta"],
  ["ejercicio.deriva.deLargo", "apuntá al viento: se pasó de costado, volver"],
  ["ejercicio.deriva.llegaste", "apuntá al viento: encima del sitio, con el morro al viento"],
  ["ejercicio.deriva.llegasteEnCurva", "apuntá al viento: encima del sitio por la curva, sin corregir"],
  ["ejercicio.deriva.llegasteEnCalma", "apuntá al viento: encima del sitio, sin viento"],
];
for (const [id, para] of DE_LA_DERIVA) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **«Rumbo y reloj»** (#51, ADR 0031, enmienda H26n): la estima sobre el
 * Chaco. La instructora presenta el plan, cuenta el porqué del número —con
 * viento o en calma—, pide volver al rumbo, avisa del último minuto y, con el
 * reloj a cero, dice dónde quedó el pueblo. El sitio, el rumbo, el tiempo y la
 * distancia van escritos en la tarjeta y en el cronómetro. En calma, como todo
 * ejercicio. El cierre solo se lee. Ver `src/flight/estima.ts`.
 */
const DE_LA_ESTIMA = [
  ["ejercicio.estima.antes", "rumbo y reloj, antes de empezar: el rumbo de la tarjeta hasta que el reloj llegue a cero"],
  ["ejercicio.estima.porQue", "rumbo y reloj: el rumbo de la tarjeta apunta un poco al viento"],
  ["ejercicio.estima.porQueEnCalma", "rumbo y reloj, en calma: el rumbo apunta derecho al pueblo"],
  ["ejercicio.estima.fueraDeRumbo", "rumbo y reloj: el rumbo se fue más de diez grados, volver al de la tarjeta"],
  ["ejercicio.estima.unMinuto", "rumbo y reloj: falta un minuto"],
  ["ejercicio.estima.debajo", "rumbo y reloj, a cero: el pueblo justo debajo"],
  ["ejercicio.estima.izquierda", "rumbo y reloj, a cero: el pueblo a la izquierda"],
  ["ejercicio.estima.derecha", "rumbo y reloj, a cero: el pueblo a la derecha"],
  ["ejercicio.estima.delante", "rumbo y reloj, a cero: el pueblo todavía delante"],
  ["ejercicio.estima.detras", "rumbo y reloj, a cero: el pueblo ya detrás"],
];
for (const [id, para] of DE_LA_ESTIMA) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **«El altímetro miente»** (#51, ADR 0031, enmienda H26p): de alta a baja
 * presión con la ventanilla sin tocar, hacia el cerro. La instructora
 * presenta, da la presión de acá, cuenta que la aguja bajó y dice la verdad,
 * hace ver el cerro más cerca si la rueda sigue sin poner y, pasada la cima,
 * cuenta con qué margen. De dónde se viene, el QNH y los pies van escritos en
 * la tarjeta. En calma, como todo ejercicio. Los dos cierres solo se leen.
 * Ver `src/flight/el-altimetro-miente.ts`.
 */
const DEL_ALTIMETRO = [
  ["ejercicio.altimetro.antes", "el altímetro miente, antes de empezar: la presión de allá en la ventanilla, la aguja en la altura de la tarjeta"],
  ["ejercicio.altimetro.qnh", "el altímetro miente: la torre da la presión de acá, girar la rueda hasta ella"],
  ["ejercicio.altimetro.puesto", "el altímetro miente: con la rueda puesta, la aguja bajó y dice la verdad"],
  ["ejercicio.altimetro.cerca", "el altímetro miente, cerca de la cima y sin poner la rueda: el cerro está más cerca de lo que dice la aguja"],
  ["ejercicio.altimetro.pasaste", "el altímetro miente, pasada la cima con la rueda puesta"],
  ["ejercicio.altimetro.pasasteSinPoner", "el altímetro miente, pasada la cima sin poner la rueda: otra vez"],
];
for (const [id, para] of DEL_ALTIMETRO) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **Y la altitud máxima de operación** (20-11-2026): pasada a mano la altura
 * más alta que tiene aprobada el avión, la instructora lo cuenta en los tres
 * peldaños de abajo. Detrás de todo, por lo mismo que las de arriba: lo ya
 * grabado no se renumera. Ver `src/flight/altitud-maxima.ts` y el ADR 0027,
 * enmienda H37j.
 */
const DE_LA_ALTITUD_MAXIMA = [
  ["vuelo.altitudMaxima", "pasada a mano la altitud máxima de operación del avión, en los tres peldaños de abajo"],
];
for (const [id, para] of DE_LA_ALTITUD_MAXIMA) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}

/*
 * **Y quien no remonta** (20-11-2026): con «backtrack» dado, quien se alinea
 * en la boca y despega desde allí; la instructora cuenta qué dijo la torre y
 * si hoy alcanza o no, en los tres peldaños de abajo. Detrás de todo, por lo
 * mismo: lo ya grabado no se renumera. Ver `vigilarElRemonte` en
 * `src/flight/vuelo.ts` y el ADR 0029, enmienda H41f.
 */
const DEL_REMONTE = [
  ["vuelo.sinRemontar", "con «backtrack» dado, quien se alinea en la boca y la pista le alcanza igual, en los tres peldaños de abajo"],
  ["vuelo.sinRemontarNoAlcanza", "con «backtrack» dado, quien se alinea en la boca y desde allí no le alcanza la pista, en los tres peldaños de abajo"],
];
for (const [id, para] of DEL_REMONTE) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}

/*
 * **Y la lámpara a destellos de quien remonta** (20-11-2026): «regreso por
 * pista», la pieza de `torre.regreso` y `torre.canario.regreso`, con las dos
 * voces de torre; la matrícula y el número los pone la receta, como en la
 * roja. Detrás de todo, por lo mismo que las de arriba: lo ya grabado no se
 * renumera. Ver `DEL_REGRESO`, `luzDeTorre` en `src/game.ts` y el ADR 0029,
 * enmienda H41i.
 */
const DEL_REGRESO_POR_PISTA = [
  ["torre", "torre.solo.regresoPorPista"],
  ["torre-canarias", "torre.canario.solo.regresoPorPista"],
];
for (const [voz, id] of DEL_REGRESO_POR_PISTA) {
  if (filas.some((f) => f.id === id)) continue;
  const texto = "regreso por pista";
  filas.push({
    id,
    voz,
    idioma: "es",
    texto,
    para: "la lámpara a destellos verdes, a quien remonta la pista antes de despegar; detrás, las cifras de la pista",
  });
  total += texto.length;
}

/*
 * **Y la torre, a quien entra en final con la pista ocupada** (25-11-2026, H96):
 * que siga. En castellano la pieza de `torre.continue` y `torre.canario.continue`,
 * y en fraseología la de `torre.continueApproach`; la matrícula la pone la
 * receta. Con las dos voces de torre y detrás de todo, por lo mismo que las de
 * arriba. Ver `decirQueSigas` en `src/game.ts` y el ADR 0029, enmienda H96.
 */
const DEL_CONTINUE = ["torre", "torre-canarias"].flatMap((voz) => {
  const solo = voz === "torre" ? "torre.solo" : "torre.canario.solo";
  return [
    [voz, `${solo}.continueAproximacion`, "continúe aproximación", "es"],
    [voz, `${solo}.continueApproach`, "continue approach", "en"],
  ];
});
for (const [voz, id, texto, idioma] of DEL_CONTINUE) {
  if (filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz,
    idioma,
    texto,
    para: "en final con la pista todavía ocupada: seguí bajando, que el permiso llega cuando quede libre",
  });
  total += texto.length;
}

/*
 * **Y la carrera empezada sin la autorización de despegar** (21-11-2026): con
 * la pista dada, quien llega al eje ya corriendo y despega sin haber visto la
 * verde fija; la instructora cuenta dónde se espera esa autorización, en los
 * tres peldaños de abajo. Detrás de todo, por lo mismo: lo ya grabado no se
 * renumera. Ver `vigilarLaCarrera` en `src/flight/vuelo.ts` y el ADR 0029,
 * enmienda H41j.
 */
const DE_LA_CARRERA_SIN_AUTORIZACION = [
  ["vuelo.sinAutorizacion", "con la pista dada, quien empieza la carrera sin la verde fija ni su «autorizado a despegar», en los tres peldaños de abajo"],
];
for (const [id, para] of DE_LA_CARRERA_SIN_AUTORIZACION) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}

/*
 * **Y la carga suelta** (22-11-2026): la maleta sin amarrar que se va al
 * fondo de la bodega subiendo. La instructora presenta, pide empujar y
 * compensar, cuenta cómo se sigue y cierra; y si iba amarrada, lo dice. En
 * calma, como todo ejercicio. Detrás de todo: lo ya grabado no se renumera.
 * Ver `src/flight/carga-suelta.ts` y el ADR 0033, enmienda H38g.
 */
const DE_LA_CARGA_SUELTA = [
  ["ejercicio.carga.antes", "la carga suelta, antes de empezar: la maleta sin amarrar se va a correr subiendo"],
  ["ejercicio.carga.suelta", "la carga suelta: la maleta se corrió para atrás, empujar y compensar"],
  ["ejercicio.carga.despacio", "la carga suelta, con la maleta ya al fondo: suave, con velocidad de sobra y a la pista más cercana"],
  ["ejercicio.carga.amarrada", "la carga suelta, con las maletas amarradas en la hoja: no se movió nada"],
  ["ejercicio.carga.bien", "el cierre de la carga suelta, aterrizado"],
];
for (const [id, para] of DE_LA_CARGA_SUELTA) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/**
 * **El tren de nariz que no sale** (#90, H70): la presentación, la rueda que
 * no sale, la bajada de emergencia, el «tampoco» con la toma y el cierre. De
 * la instructora y en calma, como todo ejercicio, y detrás de todo: lo ya
 * grabado no se renumera. Ver el ADR 0014, enmienda H70.
 */
const DEL_TREN_DE_NARIZ = [
  ["ejercicio.tren-de-morro.antes", "el tren de nariz que no sale, antes de empezar: despegar, meter el tren y, al bajarlo, la de adelante se queda"],
  ["ejercicio.morro.noSale", "el tren de nariz: bajó el tren y la rueda de adelante no salió; más despacio para la de emergencia"],
  ["ejercicio.morro.emergencia", "el tren de nariz: la compañera tira de la perilla de emergencia"],
  ["ejercicio.morro.tampoco", "el tren de nariz: tampoco salió; se avisa y se aterriza con la nariz arriba, sin frenos"],
  ["ejercicio.morro.bien", "el cierre del tren de nariz, parado en la pista"],
];
for (const [id, para] of DEL_TREN_DE_NARIZ) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/**
 * **El fallo de radio** (#90, #83, H71): la presentación, la radio que se
 * calla con su 7600, lo que dice cada luz de la lámpara, las alas que
 * contestan y los dos cierres. De la instructora y en calma, detrás de todo.
 * Ver el ADR 0014, enmienda H71.
 */
const DEL_FALLO_DE_RADIO = [
  ["ejercicio.fallo-de-radio.antes", "el fallo de radio, antes de empezar: al subir se calla la radio, el número del transpondedor y la torre que habla con luces"],
  ["ejercicio.radio.callada", "el fallo de radio: se calló la radio; la instructora marca siete seis cero cero y se sigue el circuito mirando la torre"],
  ["ejercicio.radio.destellos", "el fallo de radio: la torre enciende la verde a destellos, de día; se contesta alabeando"],
  ["ejercicio.radio.destellosDeNoche", "el fallo de radio: la torre enciende la verde a destellos, de noche; la instructora contesta con los faros"],
  ["ejercicio.radio.alas", "el fallo de radio: las alas contestaron a los destellos"],
  ["ejercicio.radio.roja", "el fallo de radio: la torre enciende la roja fija; se cede el paso y se sigue en el circuito"],
  ["ejercicio.radio.verde", "el fallo de radio: la torre enciende la verde fija; se puede aterrizar"],
  ["ejercicio.radio.bien", "el cierre del fallo de radio, parado en la pista tras tomar con la verde"],
  ["ejercicio.radio.bienSinLaVerde", "el cierre del fallo de radio, parado en la pista sin haber visto la verde fija"],
];
for (const [id, para] of DEL_FALLO_DE_RADIO) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/**
 * **El reventón en la carrera** (#90, H74): la presentación, el golpe de cada
 * lado con su pie, el tren que se queda fuera, la toma y los dos cierres. De
 * la instructora y en calma, detrás de todo. Las dos del golpe, cortas: quedan
 * cinco segundos para rotar. Ver el ADR 0014, enmienda H74.
 */
const DEL_REVENTON = [
  ["ejercicio.reventon.antes", "el reventón en la carrera, antes de empezar: el golpe, el pie, seguir con el tren fuera y volver; y parar también vale"],
  ["ejercicio.reventon.izquierda", "el reventón: revienta una rueda de la izquierda en la carrera; pie derecho y se sigue (corta, en cinco segundos se rota)"],
  ["ejercicio.reventon.derecha", "el reventón: revienta una rueda de la derecha en la carrera; pie izquierdo y se sigue (corta, en cinco segundos se rota)"],
  ["ejercicio.reventon.tren", "el reventón: ya en el aire, el tren se queda fuera y por qué"],
  ["ejercicio.reventon.sacalo", "el reventón: si se metió el tren igual, por qué va mejor fuera"],
  ["ejercicio.reventon.toma", "el reventón: en la final, cómo se toma, con el otro pie y el freno suave"],
  ["ejercicio.reventon.bien", "el cierre del reventón, parado en la pista tras volver"],
  ["ejercicio.reventon.bienParado", "el cierre del reventón, parado en la pista sin haber despegado"],
];
for (const [id, para] of DEL_REVENTON) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/**
 * **El ave en el motor** (#90, H77): la presentación, el golpe de cada lado con
 * su pie, qué son los estallidos, la palanca de ese motor y los dos cierres. De
 * la instructora y en calma, detrás de todo. Las dos del golpe, cortas: piden
 * el pie en el instante. Ver el ADR 0014, enmienda H77.
 */
const DEL_AVE = [
  ["ejercicio.ave.antes", "el ave en el motor, antes de empezar: el golpe, los estallidos, volar primero, la palanca de ese motor y volver"],
  ["ejercicio.ave.izquierdo", "el ave: entra en el motor izquierdo, subiendo; pie derecho y se sigue (corta, el pie se pide en el instante)"],
  ["ejercicio.ave.derecho", "el ave: entra en el motor derecho, subiendo; pie izquierdo y se sigue (corta, el pie se pide en el instante)"],
  ["ejercicio.ave.petardeo", "el ave: qué son los estallidos, mientras suenan, sin susto"],
  ["ejercicio.ave.palanca", "el ave: con altura, la compañera lleva atrás la palanca de ese motor"],
  ["ejercicio.ave.adelante", "el ave: el motor se calló, y la palanca va adelante despacio"],
  ["ejercicio.ave.aguanta", "el ave: el motor aguanta, se deja ahí, se avisa y se vuelve"],
  ["ejercicio.ave.noAguanta", "el ave: vuelve a estallar, se para ese motor, se avisa y se vuelve"],
  ["ejercicio.ave.bien", "el cierre del ave con los dos motores andando, parado en la pista"],
  ["ejercicio.ave.bienParado", "el cierre del ave con ese motor parado, parado en la pista"],
];
for (const [id, para] of DEL_AVE) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/**
 * **El reventón al tomar** (#90, H84): la presentación, el golpe de cada lado
 * con su pie, el freno con la reversa, parar en la pista, qué se dice si se
 * deja rodando y los dos cierres. De la instructora y en calma, detrás de todo.
 * Las del golpe, la del freno y la de parar, cortas: piden algo en el instante.
 * Ver el ADR 0014, enmienda H84.
 */
const DE_LA_RUEDA = [
  ["ejercicio.reventon-al-tomar.antes", "el reventón al tomar, antes de empezar: el golpe al tocar, el pie, el freno con la reversa y parar en la pista"],
  ["ejercicio.rueda.izquierda", "el reventón al tomar: revienta una rueda de la izquierda al tocar; pie derecho (corta, el avión ya tira)"],
  ["ejercicio.rueda.derecha", "el reventón al tomar: revienta una rueda de la derecha al tocar; pie izquierdo (corta, el avión ya tira)"],
  ["ejercicio.rueda.freno", "el reventón al tomar: con el eje sujeto, el freno suave y parejo y la reversa (corta, se está rodando)"],
  ["ejercicio.rueda.para", "el reventón al tomar: ya despacio, se para ahí, en la pista (corta)"],
  ["ejercicio.rueda.rodando", "el reventón al tomar: si se deja la pista rodando, por qué es mejor parar, sin reproche"],
  ["ejercicio.rueda.bien", "el cierre del reventón al tomar, parado en la pista"],
  ["ejercicio.rueda.bienFuera", "el cierre del reventón al tomar, parado fuera de la pista, sin reproche"],
];
for (const [id, para] of DE_LA_RUEDA) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/**
 * **El fallo de radio donde la torre no tiene radar** (#90, H91): las tres que
 * dicen el 7600 de otra manera, porque allí no es él quien se lo dice a la
 * torre. De la instructora y en calma, detrás de todo. Ver el ADR 0014,
 * enmienda H91.
 */
const DEL_FALLO_DE_RADIO_SIN_RADAR = [
  ["ejercicio.fallo-de-radio.antesSinRadar", "el fallo de radio en un campo cuya torre no tiene radar, antes de empezar: al subir se calla la radio, el número del transpondedor y la torre, que nos ve llegar y habla con luces"],
  ["ejercicio.radio.calladaSinRadar", "el fallo de radio en un campo cuya torre no tiene radar: se calló la radio; la instructora marca siete seis cero cero, y la torre se da cuenta porque no se le contesta"],
  ["ejercicio.radio.bienSinRadar", "el cierre del fallo de radio en un campo cuya torre no tiene radar, parado en la pista tras tomar con la verde"],
];
for (const [id, para] of DEL_FALLO_DE_RADIO_SIN_RADAR) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **Y «los motores» en los aviones de más de uno** (28-11-2026): la llave del
 * puesto, la de llegar y la seña de cortar, en plural para los que llevan dos
 * o cuatro, como lo dice la persona de tierra. Con los ajustes de las de un
 * motor, que son las que sustituyen. Detrás de todo: lo ya grabado no se
 * renumera. Ver `src/i18n/motores.ts`.
 */
const DE_LOS_MOTORES = [
  ["vuelo.estacionado.varios", "lo que toca hacer ahora, en vuelo y en tierra: arrancar, en un avión de más de un motor"],
  ["vuelo.enPuesto.varios", "lo que toca hacer ahora, en vuelo y en tierra: llegar y apagar, en un avión de más de un motor"],
  ["vuelo.cortaMotores.varios", "lo que toca hacer ahora, en vuelo y en tierra: la seña de cortar, en un avión de más de un motor"],
];
for (const [id, para] of DE_LOS_MOTORES) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}

/*
 * **Y la tarjeta del tractor de la GA 2 de Los Rodeos** (05-12-2026, H163): la
 * salida hacia delante hasta la calle y la llegada de espaldas al puesto, que
 * se leían con «nos lleva a la raya» sin voz. Detrás de todo: lo ya grabado no
 * se renumera. Ver `tarjetaDelRemolque` en `src/game.ts` y el ADR 0025.
 */
const DEL_TRACTOR_DE_LA_GA_2 = [
  ["vuelo.remolqueHaciaDelante", "lo que toca hacer ahora, en vuelo y en tierra: el tractor que saca la avioneta hacia delante hasta la calle, con el motor parado"],
  ["vuelo.remolqueDeEspaldas", "lo que toca hacer ahora, en vuelo y en tierra: el tractor que mete la avioneta de espaldas en su puesto, al llegar"],
];
for (const [id, para] of DEL_TRACTOR_DE_LA_GA_2) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}

const tsv = [
  ["voz", "fichero", "idioma", "texto", "dónde suena"].join("\t"),
  ...filas.map((f) =>
    [f.voz, `${f.voz}/${f.id}.ogg`, f.idioma, f.texto, f.para].join("\t"),
  ),
].join("\n");
writeFileSync(`${SALIDA}/frases.tsv`, tsv + "\n");

/*
 * **Y la condicional, detrás del que aterriza** (29-11-2026, H115): en cuanto
 * ha pasado por delante del punto de espera, la torre deja alinearse detrás de
 * él. En castellano las piezas de `torre.detras` y `torre.canario.detras` —«…
 * alinee y espere pista» en casa, «… alinee y mantenga pista» en Canarias, y
 * «detrás» al final—, y en fraseología las de `torre.lineUpBehind`; la
 * matrícula y las cifras las pone la receta. Con las dos voces de torre y
 * detrás de todo, por lo mismo que las de arriba. Ver `decirLaCondicional` en
 * `src/game.ts` y el ADR 0027, enmienda H115.
 */
const DE_LA_CONDICIONAL = ["torre", "torre-canarias"].flatMap((voz) => {
  const solo = voz === "torre" ? "torre.solo" : "torre.canario.solo";
  const alinee =
    voz === "torre"
      ? "detrás del tránsito que aterriza, alinee y espere pista"
      : "detrás del tráfico que aterriza, alinee y mantenga pista";
  return [
    [voz, `${solo}.detrasAlinee`, alinee, "es"],
    [voz, `${solo}.detras`, "detrás", "es"],
    [voz, `${solo}.behindLineUpAndWait`, "behind the landing traffic, line up and wait runway", "en"],
    [voz, `${solo}.behind`, "behind", "en"],
  ];
});
for (const [voz, id, texto, idioma] of DE_LA_CONDICIONAL) {
  if (filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz,
    idioma,
    texto,
    para: "la condicional en el punto de espera: detrás del que aterriza, entrá y alineate, y esperá el despegue; las cifras de la pista van entre medias",
  });
  total += texto.length;
}

/*
 * **Y el relevo con su cifra, y quien vuela que lo colaciona** (06-12-2026,
 * H174): «…, contact departure one two four decimal eight» y, detrás, «one two
 * four decimal eight, Echo Charlie…». La frecuencia sale del AIP de cada campo
 * y se monta con las cifras que ya tiene cada torre y su pieza DECIMAL. La
 * colación la dice quien vuela, que no tenía voz: se graba con la de la
 * comandante, que es Jazlyn y es quien vuela, con su alfabeto y sus cifras en
 * inglés de radio. Detrás de todo, por lo mismo que las de arriba: lo ya
 * grabado no se renumera.
 *
 * Las recetas, al grabarlas:
 * - `crudo/torre/recetas.json`: a `torre.contactDeparture`, `torre.contactControl`,
 *   `torre.contactApproach` y `torre.contactTower`, `"{frecuencia?}"` al final;
 *   y lo mismo a las cuatro `torre.canario.contact*` de `crudo/torre-canarias/recetas.json`.
 * - `crudo/comandante/recetas.json`:
 *   `"piloto.colacion": ["{frecuencia?}", "{c1}", "{c2}", "{c3}", "{c4}", "{c5}"]`.
 *
 * Ver `src/flight/relevo-de-frecuencia.ts` y `relevoConSuCifra` en `src/game.ts`.
 */
const DEL_RELEVO_CON_SU_CIFRA = [
  ["torre", "torre.solo.decimal", "decimal", "la coma de la frecuencia del relevo: «contact departure one two four decimal eight»"],
  ["torre-canarias", "torre.canario.solo.decimal", "decimal", "la coma de la frecuencia del relevo, en Canarias"],
  ["comandante", "piloto.solo.decimal", "decimal", "quien vuela colaciona la frecuencia nueva: la coma"],
  ...CIFRAS.map(([palabra, cifra]) => [
    "comandante",
    `cifra.${cifra}`,
    palabra,
    "quien vuela colaciona la frecuencia nueva: una cifra",
  ]),
  ...FONETICO.map((letra) => [
    "comandante",
    piezaFonetica(letra),
    letra,
    "quien vuela colaciona: una letra de nuestro distintivo, al final",
  ]),
];
for (const [voz, id, texto, para] of DEL_RELEVO_CON_SU_CIFRA) {
  if (filas.some((f) => f.id === id && f.voz === voz)) continue;
  filas.push({ id, voz, idioma: "en", texto, para });
  total += texto.length;
}

/*
 * **Y entre islas, la aproximación de Canarias en ruta** (06-12-2026, H179). Un
 * vuelo entre islas va de punta a punta dentro del TMA de Canarias, que llega
 * hasta FL460 y cuyo distintivo es «Canarias Aproximación // Approach» (AIP
 * España, ENR 2.1-13, AIRAC AMDT 11/26): en ruta no se pasa a «Canarias
 * control». Detrás de todo, para no renumerar.
 *
 * Las recetas, al grabarla, en `crudo/torre-canarias/recetas.json`:
 * - `"torre.canario.solo.contactTma": ["torre.canario.solo.contactTma"]`;
 * - `"torre.canario.contactTma": ["{c1}", "{c2}", "{c3}", "{c4}", "{c5}",
 *   "torre.canario.solo.contactTma", "{frecuencia?}"]`.
 *
 * Ver `TMAS` en `src/flight/dependencia.ts` y `relevoConSuCifra` en `src/game.ts`.
 */
const DE_LA_RUTA_EN_EL_TMA = [
  ["torre-canarias", "torre.canario.solo.contactTma", "contact Canarias approach", "en ruta entre islas, dentro del TMA de Canarias: te habla Canarias Aproximación"],
];
for (const [voz, id, texto, para] of DE_LA_RUTA_EN_EL_TMA) {
  if (filas.some((f) => f.id === id && f.voz === voz)) continue;
  filas.push({ id, voz, idioma: "en", texto, para });
  total += texto.length;
}

/*
 * **Y cada relevo con el distintivo de su AIP** (06-12-2026, H180). Se oía
 * «contact departure» al salir de cualquier campo, y en Canarias no hay
 * ninguna dependencia con ese distintivo: la salida de cada campo es su
 * aproximación, con el suyo en el AD 2.18, «Tenerife Norte APP», «Canarias
 * APP». Un distintivo por pieza, con «contact» delante como la de la ruta, y
 * no una frase por campo: la frase la monta la receta. «Contact Canarias
 * approach» y «contact Asunción control» ya estaban grabadas. Detrás de todo,
 * para no renumerar.
 *
 * Las recetas, al grabarlas:
 * - `crudo/torre/recetas.json`: `"torre.relevo": ["{c1}", "{c2}", "{c3}",
 *   "{c4}", "{c5}", "{dependencia}", "{frecuencia?}"]`;
 * - `crudo/torre-canarias/recetas.json`: `"torre.canario.relevo"`, la misma.
 *
 * El hueco `{dependencia}` lo llena `piezaDelDistintivo`. Ver
 * `distintivoDelRelevo` en `src/flight/relevo-de-frecuencia.ts`.
 */
const DEL_RELEVO_CON_SU_DISTINTIVO = [
  ["torre-canarias", "torre.canario.solo.contact.tenerifeNorteApproach", "contact Tenerife Norte approach", "al salir de Los Rodeos o al llegar: su aproximación"],
  ["torre-canarias", "torre.canario.solo.contact.tenerifeSurApproach", "contact Tenerife Sur approach", "al salir de Tenerife Sur o al llegar: su aproximación"],
  ["torre-canarias", "torre.canario.solo.contact.granCanariaApproach", "contact Gran Canaria approach", "al salir de Gran Canaria o al llegar: su aproximación"],
  ["torre-canarias", "torre.canario.solo.contact.tenerifeNorteTower", "contact Tenerife Norte tower", "llegando a Los Rodeos: su torre"],
  ["torre-canarias", "torre.canario.solo.contact.tenerifeSurTower", "contact Tenerife Sur tower", "llegando a Tenerife Sur: su torre"],
  ["torre-canarias", "torre.canario.solo.contact.granCanariaTower", "contact Gran Canaria tower", "llegando a Gran Canaria: su torre"],
  ["torre-canarias", "torre.canario.solo.contact.lanzaroteTower", "contact Lanzarote tower", "llegando a Lanzarote: su torre"],
  ["torre-canarias", "torre.canario.solo.contact.fuerteventuraTower", "contact Fuerteventura tower", "llegando a Fuerteventura: su torre"],
  ["torre-canarias", "torre.canario.solo.contact.laPalmaTower", "contact La Palma tower", "llegando a La Palma: su torre"],
  ["torre-canarias", "torre.canario.solo.contact.hierroTower", "contact Hierro tower", "llegando a El Hierro: su torre"],
  ["torre", "torre.solo.contact.asuncionApproach", "contact Asunción approach", "al salir de Asunción o al llegar: su aproximación"],
  ["torre", "torre.solo.contact.asuncionTower", "contact Asunción tower", "llegando a Asunción: su torre"],
  ["torre", "torre.solo.contact.guaraniApproach", "contact Guaraní approach", "al salir de Guaraní o al llegar: su aproximación"],
  ["torre", "torre.solo.contact.guaraniTower", "contact Guaraní tower", "llegando a Guaraní: su torre"],
  ["torre", "torre.solo.contact.encarnacionTower", "contact Encarnación tower", "llegando a Encarnación: su torre"],
  ["torre", "torre.solo.contact.madridApproach", "contact Madrid approach", "al salir de Barajas o al llegar: su aproximación"],
  ["torre", "torre.solo.contact.madridControl", "contact Madrid control", "en la península, lejos del campo: el control en ruta"],
  ["torre", "torre.solo.contact.barajasTower", "contact Barajas tower", "llegando a Barajas: su torre"],
  ["torre", "torre.solo.contact.cuatroVientosTower", "contact Cuatro Vientos tower", "llegando a Cuatro Vientos: su torre"],
];
for (const [voz, id, texto, para] of DEL_RELEVO_CON_SU_DISTINTIVO) {
  if (filas.some((f) => f.id === id && f.voz === voz)) continue;
  filas.push({ id, voz, idioma: "en", texto, para });
  total += texto.length;
}

/*
 * **Y el relevo a un AFIS** (07-12-2026, H182). Un AFIS no controla, pero el
 * control que lleva el vuelo lo pasa a su frecuencia al llegar (DINAC R11,
 * apéndice 9, 8.3.1 a) 5)), y el servicio de información de vuelo se llama
 * «information» en inglés (DINAC R10, vol. II, 5.2.1.7.1.2). Un distintivo
 * por pieza, como las de H180, con su sitio como lo imprime su AD 2.18: «La
 * Gomera Información», «PILAR AFIS». La frase la monta la receta del relevo
 * que ya está, `torre.relevo` y `torre.canario.relevo`, con `{dependencia}` y
 * `{frecuencia?}`. Detrás de todo, para no renumerar.
 */
const DEL_RELEVO_A_UN_AFIS = [
  ["torre-canarias", "torre.canario.solo.contact.laGomeraInformation", "contact La Gomera information", "llegando a La Gomera: su AFIS"],
  ["torre", "torre.solo.contact.mariscalInformation", "contact Mariscal information", "llegando a Mariscal Estigarribia: su AFIS"],
  ["torre", "torre.solo.contact.pedroJuanInformation", "contact Pedro Juan information", "llegando a Pedro Juan Caballero: su AFIS"],
  ["torre", "torre.solo.contact.concepcionInformation", "contact Concepción information", "llegando a Concepción: su AFIS"],
  ["torre", "torre.solo.contact.pilarInformation", "contact Pilar information", "llegando a Pilar: su AFIS"],
];
for (const [voz, id, texto, para] of DEL_RELEVO_A_UN_AFIS) {
  if (filas.some((f) => f.id === id && f.voz === voz)) continue;
  filas.push({ id, voz, idioma: "en", texto, para });
  total += texto.length;
}

/*
 * **Y la autorización de descenso con su QNH, y su colación** (07-12-2026,
 * H184). Al empezar a bajar, el control: «Zulu Papa…, descend to altitude two
 * thousand one hundred feet, QNH one zero one eight»; y quien vuela la
 * colaciona con su distintivo al final. La primera altitud por debajo del
 * nivel de transición va con el QNH (SERA.8015(eb)(3)), y los reglajes y las
 * instrucciones de nivel se colacionan siempre (SERA.8015(e)(1)(iii); DINAC
 * R11, 3.7.3.1 c)). La altitud va en millares y centenas, «tres mil cuatro
 * cientos» (DINAC R10, vol. II, 5.2.1.4.1.1), así que hacen falta los nueve
 * millares, las nueve centenas y «feet» en las dos torres y en quien vuela;
 * las cifras del QNH ya las tiene cada una. Detrás de todo, para no renumerar.
 *
 * Las recetas, al grabarlas:
 * - `crudo/torre/recetas.json`: `"torre.descendTo": ["{c1}", "{c2}", "{c3}",
 *   "{c4}", "{c5}", "torre.solo.descendToAltitude", "{altura}", "{qnh}"]`;
 * - `crudo/torre-canarias/recetas.json`: `"torre.canario.descendTo"`, la misma
 *   con `torre.canario.solo.descendToAltitude`;
 * - `crudo/comandante/recetas.json`: `"piloto.colacionBajada":
 *   ["piloto.solo.descendToAltitude", "{altura}", "{qnh}", "{c1}", "{c2}",
 *   "{c3}", "{c4}", "{c5}"]`.
 *
 * Los huecos los llenan `altitudEnPies` y `qnhEnRadio`. Ver
 * `src/flight/autorizacion-de-bajada.ts` y `autorizarLaBajada` en `src/game.ts`.
 */
const MILLARES_Y_CENTENAS = (para) => [
  ...MILES_EN_INGLES.slice(1).map((palabra, i) => [`altura.miles.${i + 1}`, `${palabra} thousand`, `${para}: los millares de la altitud`]),
  ...MILES_EN_INGLES.slice(1).map((palabra, i) => [`altura.cientos.${i + 1}`, `${palabra} hundred`, `${para}: las centenas de la altitud`]),
  ["altura.feet", "feet", `${para}: detrás de la altitud`],
  ["reglaje.qnh", "QNH", `${para}: delante de las cuatro cifras del reglaje`],
];
const DE_LA_BAJADA = [
  ["torre", "torre.solo.descendToAltitude", "descend to altitude", "la autorización de descenso, antes de la altitud"],
  ["torre-canarias", "torre.canario.solo.descendToAltitude", "descend to altitude", "la autorización de descenso en Canarias, antes de la altitud"],
  ["comandante", "piloto.solo.descendToAltitude", "descend to altitude", "quien vuela colaciona la autorización de descenso"],
  ...["torre", "torre-canarias"].flatMap((voz) =>
    MILLARES_Y_CENTENAS("la autorización de descenso").map(([id, texto, para]) => [voz, id, texto, para]),
  ),
  ...MILLARES_Y_CENTENAS("quien vuela colaciona la autorización de descenso").map(([id, texto, para]) => [
    "comandante",
    id,
    texto,
    para,
  ]),
];
for (const [voz, id, texto, para] of DE_LA_BAJADA) {
  if (filas.some((f) => f.id === id && f.voz === voz)) continue;
  filas.push({ id, voz, idioma: "en", texto, para });
  total += texto.length;
}

/*
 * **Y la autorización con su código, y su colación** (07-12-2026, H186). A un
 * vuelo de línea el control le da el código en la autorización, detrás del
 * límite: «Zulu Papa…, cleared to La Palma, squawk four five two one» (SERA.8015
 * d); RD 1180/2018, anexo V, 2.3.3, «SQUAWK (code)»). Quien vuela colaciona la
 * autorización y el código, que se colacionan siempre (SERA.8015 e) 1) i) y
 * iii); DINAC R 11, 3.7.3.1 a) y c)), con su distintivo al final. Las cifras ya
 * las tiene cada voz; faltan «squawk» en las dos torres y en quien vuela, y en
 * quien vuela, «cleared to» y el nombre de cada destino, que hasta ahora solo
 * decía la torre. Detrás de todo, para no renumerar.
 *
 * Las recetas, al grabarlas:
 * - `crudo/torre/recetas.json`: a `torre.clearedTo`, `"{squawk?}"` al final;
 *   y lo mismo a `torre.canario.clearedTo` de `crudo/torre-canarias/recetas.json`;
 * - `crudo/comandante/recetas.json`: `"piloto.colacionAutorizacion":
 *   ["piloto.solo.clearedTo", "{destino}", "{squawk}", "{c1}", "{c2}", "{c3}",
 *   "{c4}", "{c5}"]`.
 *
 * El hueco `{squawk}` lo llena `squawkEnRadio`. Ver `src/flight/transpondedor.ts`
 * y `autorizarConSuCodigo` en `src/game.ts`.
 */
const PIEZA_SQUAWK = "transpondedor.squawk";
const DE_LA_AUTORIZACION_CON_SU_CODIGO = [
  ["torre", PIEZA_SQUAWK, "squawk", "la autorización con su código: «cleared to Encarnación, squawk one four two five»"],
  ["torre-canarias", PIEZA_SQUAWK, "squawk", "la autorización con su código, en Canarias: «cleared to La Palma, squawk four five two one»"],
  ["comandante", PIEZA_SQUAWK, "squawk", "quien vuela colaciona el código de la autorización"],
  ["comandante", "piloto.solo.clearedTo", "cleared to", "quien vuela colaciona la autorización, antes del destino"],
];
for (const [voz, id, texto, para] of DE_LA_AUTORIZACION_CON_SU_CODIGO) {
  if (filas.some((f) => f.id === id && f.voz === voz)) continue;
  filas.push({ id, voz, idioma: "en", texto, para });
  total += texto.length;
}
// Y cada destino con la voz de quien vuela, como lo nombra la torre (`lugar.*`).
for (const [k, v] of es) {
  if (!k.startsWith("lugar.")) continue;
  const id = `destino.${k.slice("lugar.".length)}`;
  if (filas.some((f) => f.id === id && f.voz === "comandante")) continue;
  filas.push({ id, voz: "comandante", idioma: "es", texto: v, para: "quien vuela colaciona la autorización: el destino" });
  total += v.length;
}

/*
 * **Y la autorización de aproximación, y su colación** (07-12-2026, H188).
 * Entre la bajada y el relevo a la torre, el control autoriza el procedimiento
 * de la pista de llegada: «Echo Charlie…, cleared ILS Zulu approach runway
 * three zero» (RD 1180/2018, anexo V, 1.3.2 f), «CLEARED (type of approach)
 * APPROACH [RUNWAY (number)]»), y quien vuela la colaciona con su distintivo
 * al final (SERA.8015(e)(1)(ii) y (iii); DINAC R 11, 3.7.3.1 c)). La letra del
 * procedimiento es la del alfabeto (`fonetico.*`) y la pista va cifra a cifra
 * (`cifra.*`, `lado.*`), que cada voz ya tiene o espera desde la H174; faltan
 * «cleared», los tipos, «approach», y en quien vuela, «runway» y el lado.
 * Detrás de todo, para no renumerar.
 *
 * Las recetas, al grabarlas:
 * - `crudo/torre/recetas.json`: `"torre.clearedApproach": ["{c1}", "{c2}",
 *   "{c3}", "{c4}", "{c5}", "torre.solo.cleared", "{aproximacion}"]`;
 * - `crudo/torre-canarias/recetas.json`: `"torre.canario.clearedApproach"`,
 *   la misma con `torre.canario.solo.cleared`;
 * - `crudo/comandante/recetas.json`: `"piloto.colacionAproximacion":
 *   ["piloto.solo.cleared", "{aproximacion}", "{c1}", "{c2}", "{c3}", "{c4}",
 *   "{c5}"]`.
 *
 * El hueco `{aproximacion}` lo llena `aproximacionEnRadio`, con el «runway» de
 * cada voz (`torre.solo.runway`, `torre.canario.solo.runway`, que ya están, y
 * `piloto.solo.runway`). Ver `src/flight/autorizacion-de-aproximacion.ts` y
 * `autorizarLaAproximacion` en `src/game.ts`.
 */
const DE_LA_APROXIMACION = [
  ["torre", "torre.solo.cleared", "cleared", "la autorización de aproximación, antes del tipo"],
  ["torre-canarias", "torre.canario.solo.cleared", "cleared", "la autorización de aproximación en Canarias, antes del tipo"],
  ["comandante", "piloto.solo.cleared", "cleared", "quien vuela colaciona la autorización de aproximación"],
  ...["torre", "torre-canarias", "comandante"].flatMap((voz) => [
    [voz, "aproximacion.ils", "ILS", "el tipo de aproximación: «cleared ILS Zulu approach»"],
    [voz, "aproximacion.rnp", "RNP", "el tipo de aproximación: «cleared RNP approach runway zero one»"],
    [voz, "aproximacion.approach", "approach", "detrás del tipo de aproximación y de su letra"],
  ]),
  ["comandante", "piloto.solo.runway", "runway", "quien vuela colaciona la aproximación: antes del número de pista"],
  ["comandante", "lado.left", "left", "quien vuela colaciona la pista izquierda, donde hay dos paralelas"],
  ["comandante", "lado.right", "right", "quien vuela colaciona la pista derecha"],
];
for (const [voz, id, texto, para] of DE_LA_APROXIMACION) {
  if (filas.some((f) => f.id === id && f.voz === voz)) continue;
  filas.push({ id, voz, idioma: "en", texto, para });
  total += texto.length;
}

/*
 * **Y los porqués de la instructora** (07-12-2026, H191): por qué se calla
 * la comandante al bajar —la cabina estéril— y qué es una milla náutica. Se
 * cuentan como las lecciones del aire, con ganas, y van detrás de todo para
 * no renumerar. Se piden con la clave montada —ver `claveDelPorque` en
 * `src/flight/porques-de-cabina.ts` y `contarLosPorques` en `src/game.ts`—, y
 * su receta, al grabarlas, es la propia pieza. El de los platos distintos de
 * los pilotos (H193) va detrás de los dos, por lo mismo.
 */
const DE_LOS_PORQUES = /^vuelo\.porque\./;
/** Los de la bajada (H198) van al final de todo, más abajo: lo grabado no se renumera. */
const PORQUES_DE_LA_BAJADA = /^vuelo\.porque\.(?:satelites|rampa)(?:ConCifras)?$/;
/** Y el del ADS-B (H199), detrás de los de la bajada: lo mismo. */
const PORQUE_DEL_ADS_B = /^vuelo\.porque\.adsb(?:ConCifras)?$/;
/** Y el de los puntos ciegos (H221), al final de todo: lo mismo. */
const PORQUE_DE_LOS_PUNTOS_CIEGOS = /^vuelo\.porque\.puntosCiegos$/;
for (const [k, v] of es) {
  if (
    !DE_LOS_PORQUES.test(k) ||
    PORQUES_DE_LA_BAJADA.test(k) ||
    PORQUE_DEL_ADS_B.test(k) ||
    PORQUE_DE_LOS_PUNTOS_CIEGOS.test(k) ||
    filas.some((f) => f.id === k)
  )
    continue;
  filas.push({
    id: k,
    voz: "instructor",
    idioma: "es-PY",
    texto: v,
    para:
      k === "vuelo.porque.platos"
        ? "con el servicio en el pasillo: por qué los dos pilotos no comen lo mismo"
        : "por qué se calla la comandante al bajar, y qué es una milla náutica",
    ajustes: AJUSTES_CON_CHISPA,
    // NM no se traduce, y una voz castellana lo deletrearía «ene eme»: se dice en inglés.
    ...(/\bNM\b/.test(v) ? { dicho: v.replace(/\bNM\b/g, "en-em") } : {}),
  });
  total += v.length;
}

/*
 * **Y la ruta trazada con el dedo en la carta** (07-12-2026, H194, #72): lo
 * que cuenta la instructora, una vez, al soltar la primera línea: la de las
 * rayitas en los peldaños sin cifras y la del rumbo y las millas en Taguato.
 * Detrás de todo, para no renumerar. La de la goma es un rótulo y no se dice.
 * Ver `fraseDeLaTraza` en `src/ui/carta/trazar-la-ruta.ts`.
 */
for (const id of ["carta.traza.dibujo", "carta.traza.cifras"]) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para: "al soltar la primera línea trazada con el dedo en la carta del país: qué ha salido",
    ajustes: AJUSTES_CON_CHISPA,
  });
  total += texto.length;
}

/*
 * **Y por qué nos alejamos del aeropuerto antes de llegar** (07-12-2026,
 * H197): al pasar el punto de inicio de la aproximación cuando la carta hace
 * dar la vuelta, como SOTAD en la 01 de Fuerteventura. Detrás de todo, para no
 * renumerar. Ver `contarElInicioDeLaAproximacion` en `src/game.ts`.
 */
{
  const id = "vuelo.inicioDeLaAproximacion";
  const texto = es.get(id);
  if (texto && !filas.some((f) => f.id === id)) {
    filas.push({
      id,
      voz: "instructor",
      idioma: "es-PY",
      texto,
      para: "al pasar el punto de inicio de la aproximación cuando la carta hace dar la vuelta, lejos del campo",
      ajustes: AJUSTES_CON_CHISPA,
    });
    total += texto.length;
  }
}

/*
 * **Y los dos porqués de la bajada** (08-12-2026, H198, #93): cómo sabe el
 * avión dónde están los puntos de la ruta, y por qué se empieza a bajar tan
 * lejos, con el vuelo callado un rato largo. Detrás de todo, para no
 * renumerar. Ver `RATO_CALLADO` en `src/flight/porques-de-cabina.ts`.
 */
for (const [k, v] of es) {
  if (!PORQUES_DE_LA_BAJADA.test(k) || filas.some((f) => f.id === k)) continue;
  filas.push({
    id: k,
    voz: "instructor",
    idioma: "es-PY",
    texto: v,
    para: k.startsWith("vuelo.porque.satelites")
      ? "bajando por la ruta del plan, con el vuelo callado un rato: cómo sabe el avión dónde están los puntos"
      : "bajando y todavía lejos, con el vuelo callado un rato: por qué se empieza a bajar tan lejos",
    ajustes: AJUSTES_CON_CHISPA,
  });
  total += v.length;
}

/*
 * **Y el del ADS-B** (08-12-2026, H199, #83): lo que se ve en el celular al
 * mirar aviones lo dice el avión solo. En crucero, solo en el avión que lo
 * lleva. Detrás de todo, para no renumerar. Ver `src/flight/porques-de-cabina.ts`.
 */
for (const [k, v] of es) {
  if (!PORQUE_DEL_ADS_B.test(k) || filas.some((f) => f.id === k)) continue;
  filas.push({
    id: k,
    voz: "instructor",
    idioma: "es-PY",
    texto: v,
    para: "en crucero, en un avión con ADS-B: lo que se ve en el celular al mirar aviones lo dice el avión solo",
    ajustes: AJUSTES_CON_CHISPA,
  });
  total += v.length;
}

for (const [id, voz, para] of DEL_RELEVO) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz, idioma: "es-PY", texto, para });
  total += texto.length;
}

/*
 * **Y cuatro descuidos de #95** (08-12-2026): la lista de antes de despegar
 * interrumpida a mitad (H206), la velocidad que pasa del motor al morro al
 * cambiar de modo el automático (H207), la pista de hoy, que no es la de
 * siempre (H216), y empeñarse en llegar, con el plan decidido antes (H219). Detrás de todo, para no renumerar: la
 * primera entró en medio de las de «vuelo» y movió setecientas cincuenta ya
 * grabadas. Ver `flight/lista-interrumpida.ts` y
 * `flight/quien-lleva-la-velocidad.ts`.
 */
const DE_LOS_DESCUIDOS = [
  ["vuelo.listaRetomada", "en el punto de espera, la primera vez que una llamada deja la lista de antes de despegar a medias"],
  ["vuelo.modo.flchSube", "el automático pasa a FLCH SPD para subir: la velocidad la lleva el morro, y el FMA lo dice"],
  ["vuelo.modo.flchSube.sinVer", "lo mismo, con el FMA fuera de la vista: se señala la palanca"],
  ["vuelo.modo.flchBaja", "el automático pasa a FLCH SPD para bajar: la velocidad la lleva el morro, y el FMA lo dice"],
  ["vuelo.modo.flchBaja.sinVer", "lo mismo, con el FMA fuera de la vista: se señala la palanca"],
  ["vuelo.pistaDeHoy", "llegando a otro campo que hoy opera por la otra punta, en el punto del ATIS y una vez: la pista de hoy, no la de siempre (H216)"],
  ["vuelo.decididoAntes", "llegando a un destino que hoy está por debajo de los mínimos, en el punto del ATIS y una vez: el plan se decide antes de bajar (H219)"],
  ["vuelo.decididoCumplido", "la frustrada en ese destino, sin pista a los mínimos: se cumplió lo decidido y la flecha pasa al alternativo (H219)"],
];
for (const [id, para] of DE_LOS_DESCUIDOS) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}

/*
 * **Y el hilo que ata los instrumentos** (09-12-2026, H221, #83): cada aparato
 * tiene algo que no ve, y otra pieza lo tapa. En crucero, en el avión que lleva
 * radar, TCAS y avisador de terreno, con dos piezas ya trabajando en el vuelo. Con
 * las ganas de los otros porqués, y detrás de todo para no renumerar. Ver
 * `src/flight/puntos-ciegos.ts`.
 */
for (const [k, v] of es) {
  if (!PORQUE_DE_LOS_PUNTOS_CIEGOS.test(k) || filas.some((f) => f.id === k)) continue;
  filas.push({
    id: k,
    voz: "instructor",
    idioma: "es-PY",
    texto: v,
    para: "en crucero, en un avión con radar, TCAS y avisador de terreno, con dos piezas que ya han trabajado: cada aparato tiene algo que no ve y otro lo tapa (H221)",
    ajustes: AJUSTES_CON_CHISPA,
  });
  total += v.length;
}

/*
 * **Y las zonas restringidas** (09-12-2026, H222, #93): cerca de un parque
 * nacional, y ya dentro. Detrás de los puntos ciegos, que ya estaban grabados:
 * lo grabado no se renumera. El rótulo de la tarjeta se lee y no se dice. Ver
 * `src/world/zonas-publicadas.ts`.
 */
const DE_LAS_ZONAS = [
  ["vuelo.zonaRestringida", "a dos millas de un parque nacional (zona restringida del ENR 5.1) y por debajo de su techo, una vez por vuelo (H222)"],
  ["vuelo.dentroDeZona", "ya dentro de un parque nacional: se sale por lo más corto, con calma, una vez por vuelo (H222)"],
];
for (const [id, para] of DE_LAS_ZONAS) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}

/*
 * **Y la raya de los mínimos en el perfil del plano** (09-12-2026, H224,
 * #72): lo que dice la instructora al tocar la OCA de tu avión en el perfil
 * en vuelo. Con las ganas de las demás de la carta, y detrás de las zonas,
 * que ya estaban: lo grabado no se renumera. Ver `TOCABLES` en
 * `src/ui/carta/tocar-la-carta.ts` y `src/ui/carta/perfil-en-vuelo.ts`.
 */
const DEL_PERFIL_EN_VUELO = [
  ["carta.toca.oca", "al tocar la raya de los mínimos, o su fila, en el perfil de la carta debajo del plano en vuelo: la OCA de tu avión y qué se hace al llegar a ella (H224)"],
];
for (const [id, para] of DEL_PERFIL_EN_VUELO) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para, ajustes: AJUSTES_CON_CHISPA });
  total += texto.length;
}

/*
 * **Y el modo 4 del avisador de terreno** (09-12-2026, H226, #45): la voz de la
 * caja en inglés, tal cual, y la explicación de la instructora detrás, en los
 * tres peldaños de abajo. Detrás del perfil de la carta, que ya estaba: lo
 * grabado no se renumera, y por eso tampoco van con los de cabina de arriba.
 * Ver `src/flight/modo-4.ts` y el ADR 0027, enmienda H226.
 */
const DEL_MODO_4_EN_CABINA = [
  ["cabina.tooLowTerrain", "too low terrain", "el avión avisa que vas muy cerca del suelo y no estás aterrizando"],
  ["cabina.tooLowGear", "too low gear", "el avión avisa que vas cerca del suelo con el tren arriba"],
  ["cabina.tooLowFlaps", "too low flaps", "el avión avisa que vas cerca del suelo sin los flaps de aterrizar"],
];
for (const [id, texto, para] of DEL_MODO_4_EN_CABINA) {
  if (filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "cabina", idioma: "en", texto, para });
  total += texto.length;
}
const DEL_MODO_4 = [
  ["vuelo.tooLowGear", "detrás de «too low gear», la primera vez: cerca del suelo con el tren arriba; sacarlo si se viene a aterrizar, y si no, subir (H226)"],
  ["vuelo.tooLowFlaps", "detrás de «too low flaps», la primera vez: cerca del suelo sin los flaps de aterrizar; bajarlos si se viene a aterrizar, y si no, subir (H226)"],
  ["vuelo.tooLowTerrain", "detrás de «too low terrain», la primera vez: muy cerca del suelo sin estar aterrizando; dejar de bajar y subir (H226)"],
];
for (const [id, para] of DEL_MODO_4) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para });
  total += texto.length;
}

/*
 * **Y el ave contra el parabrisas** (09-12-2026, H227, #90): la presentación,
 * el golpe, por qué aguanta, cómo se mira la raja, el aviso a la torre y el
 * cierre. De la instructora y en calma, detrás del perfil, que ya estaba: lo
 * grabado no se renumera. Ver el ADR 0014, enmienda H227.
 */
const DEL_PARABRISAS = [
  ["ejercicio.parabrisas.antes", "el ave contra el parabrisas, antes de empezar: el golpe, la mancha con la raja, que el vidrio aguanta, volar primero y volver (H227)"],
  ["ejercicio.parabrisas.golpe", "el ave contra el parabrisas: el golpe, subiendo; el vidrio aguanta, seguir volando mirando por donde se ve (H227)"],
  ["ejercicio.parabrisas.porque", "el ave contra el parabrisas: por qué aguanta, que lo ensayan con un ave; solo en los peldaños de abajo (H227)"],
  ["ejercicio.parabrisas.lapiz", "el ave contra el parabrisas: con altura, la compañera mira con un lápiz qué capa se rajó (H227)"],
  ["ejercicio.parabrisas.volver", "el ave contra el parabrisas: se avisa a la torre del ave y se vuelve, a que revisen el avión (H227)"],
  ["ejercicio.parabrisas.bien", "el cierre del ave contra el parabrisas, parado en la pista (H227)"],
];
for (const [id, para] of DEL_PARABRISAS) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **Y la autoinformación en un campo sin nadie en la radio** (09-12-2026,
 * H230, #177): «Ayolas traffic, Zulu Papa…, downwind runway one three,
 * Ayolas». Se monta con piezas, sin una frase por campo ni por pista: el nombre
 * del campo (`destino.<id>`), «traffic», las letras, lo que se dice en cada
 * momento con «runway» detrás, las cifras de la pista y el campo otra vez. En
 * el peldaño alto la dice quien vuela, con la voz de la comandante, que ya
 * tiene las letras, las cifras y los destinos; en los de abajo la instructora
 * por quien vuela, que tiene las letras y le faltan las cifras y los nombres de
 * los dos campos sin nadie. Detrás del parabrisas, que ya estaba: lo grabado
 * no se renumera. Ver `src/flight/autoinformacion.ts`.
 *
 * Las recetas, al grabarlas, con `<p>` cada uno de `alineando`, `encola`,
 * `base`, `final` y `libre`:
 * - `crudo/comandante/recetas.json`: `"autoinfo.<p>": ["{campo}",
 *   "autoinfo.solo.traffic", "{c1}", "{c2}", "{c3}", "{c4}", "{c5}",
 *   "autoinfo.solo.<p>", "{r1}", "{r2}", "{campo}"]`;
 * - `crudo/instructor/recetas.json`: `"autoinfo.instructora.<p>"`, la misma.
 *
 * Y las cuatro frases de la instructora que la explican, en calma, y que se
 * piden con `decirLoGrabado`: hasta tener receta esperan su toma en
 * `src/audio/por-grabar.test.ts`.
 */
const PIEZAS_DE_LA_AUTOINFORMACION = [
  ["autoinfo.solo.traffic", "traffic", "la autoinformación: detrás del nombre del campo, «Ayolas traffic»"],
  ["autoinfo.solo.alineando", "lining up for departure runway", "la autoinformación al alinearse para salir, antes del número de pista"],
  ["autoinfo.solo.encola", "downwind runway", "la autoinformación en el viento en cola, antes del número de pista"],
  ["autoinfo.solo.base", "base runway", "la autoinformación en la base, antes del número de pista"],
  ["autoinfo.solo.final", "final runway", "la autoinformación en final, antes del número de pista"],
  ["autoinfo.solo.libre", "clear of runway", "la autoinformación con la pista ya libre, antes del número de pista"],
];
const DE_LA_AUTOINFORMACION = [
  ...PIEZAS_DE_LA_AUTOINFORMACION.map(([id, texto, para]) => ["comandante", id, texto, `quien vuela, en el peldaño alto: ${para}`]),
  ...PIEZAS_DE_LA_AUTOINFORMACION.map(([id, texto, para]) => ["instructor", id, texto, `la instructora por quien vuela, en los de abajo: ${para}`]),
  ...CIFRAS.map(([palabra, cifra]) => [
    "instructor",
    `cifra.${cifra}`,
    palabra,
    "la instructora por quien vuela, en la autoinformación: una cifra del número de pista",
  ]),
  ["instructor", "destino.ayolas", "Ayolas", "la instructora por quien vuela, en la autoinformación: el campo, al principio y al final"],
  ["instructor", "destino.yvytu-rape", "Yvytu Rape", "la instructora por quien vuela, en la autoinformación: el campo, al principio y al final"],
];
for (const [voz, id, texto, para] of DE_LA_AUTOINFORMACION) {
  if (filas.some((f) => f.id === id && f.voz === voz)) continue;
  filas.push({ id, voz, idioma: "en", texto, para });
  total += texto.length;
}
const LA_AUTOINFORMACION_EXPLICADA = [
  ["vuelo.autoinfo.porque", "en un campo sin nadie en la radio, la primera vez de cada vuelo, detrás de la llamada que canta ella: por qué se dice dónde estamos (H230)"],
  ["vuelo.autoinfo.elegi", "en el peldaño alto, en un campo sin nadie en la radio, la primera vez que sale la tarjeta de elegir la llamada (H230)"],
  ["vuelo.autoinfo.bien", "en el peldaño alto, la primera vez que se elige la llamada que tocaba (H230)"],
  ["vuelo.autoinfo.otra", "en el peldaño alto, al elegir una llamada que no tocaba: cuál era, sin castigo, antes de que salga la buena (H230)"],
];
for (const [id, para] of LA_AUTOINFORMACION_EXPLICADA) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/**
 * **El tren de nariz, hasta el final** (#90, H233): el «recycle» de su manual,
 * el corte de batería, magnetos y combustible antes de tocar, y las palas que
 * tocan al bajar la nariz. De la instructora y en calma, detrás de todo: lo ya
 * grabado no se renumera. `ejercicio.morro.bien` cambia de texto y está en
 * `DEL_TREN_DE_NARIZ`: se regraba allí. Ver el ADR 0014, enmienda H233.
 */
const DEL_TREN_DE_NARIZ_HASTA_EL_FINAL = [
  ["ejercicio.morro.recycle", "el tren de nariz: antes de la de emergencia, la compañera sube el tren y lo vuelve a bajar (H233)"],
  ["ejercicio.morro.corta", "el tren de nariz: justo antes de tocar, la compañera corta batería, magnetos y combustible (H233)"],
  ["ejercicio.morro.palas", "el tren de nariz: al bajar la nariz, las hélices tocan la pista y se doblan, sin heridos (H233)"],
];
for (const [id, para] of DEL_TREN_DE_NARIZ_HASTA_EL_FINAL) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **Y la altitud que pone uno y comprueba el otro** (09-12-2026, H232, #81).
 * En el peldaño de cabina y en el avión de dos pilotos, tras un escalón de la
 * torre el primer oficial pone la ventanilla y lo anuncia: «altitude six
 * thousand set», «flight level one one zero set», como el «HEADING 170 SET»
 * del FCTM del 737 (p. 1.44). Y si quien vuela la gira a otra, se lo dice:
 * «we are cleared to flight level one one zero» (AC 120-71B, 5.2.2.2). Con la
 * voz «cabina», la de quien vuela a tu lado, y con piezas: la palabra de lo
 * que se pone, el nivel cifra a cifra o el millar, y «set». Detrás de todo y
 * con su propio bloque, para no renumerar lo grabado ni caer en el grupo de
 * los cantos de cabina de arriba.
 *
 * Las recetas, al grabarlas, en un `crudo/cabina/recetas.json` que hoy no
 * existe: sin él cada toma es su propia frase, y con él solo lo que nombre.
 * Así que lleva **cada toma de cabina de siempre como su propia receta**
 * —`"cabina.v1": ["cabina.v1"]`, y así las sesenta y ocho que lleva hoy
 * `data/voces/cabina/manifiesto.json`— y además:
 * - `"cabina.altitudSet": ["{altura}", "cabina.solo.set"]`;
 * - `"cabina.clearedTo": ["cabina.solo.weAreClearedTo", "{altura}"]`.
 * Las piezas de hueco (`altura.*`, `cifra.*`) no van como receta suya. El
 * hueco `{altura}` lo llenan `anuncioDeLaAltitud` y `recordatorioDeLaAltitud`.
 *
 * Y la instructora en Taguató, detrás de la altura que puso ella: el porqué de
 * mirarla entre dos, hasta que se sabe. Receta de una pieza, y hasta tenerla
 * espera su toma en `src/audio/por-grabar.test.ts`. Ver
 * `src/flight/cruce-de-la-ventanilla.ts`.
 */
const DE_LA_VENTANILLA_EN_CABINA = [
  ["cabina.solo.set", "set", "el primer oficial, detrás de la altitud que acaba de poner: «… set»"],
  ["cabina.solo.weAreClearedTo", "we are cleared to", "el primer oficial, si quien vuela gira la ventanilla a otra altitud: antes de la autorizada"],
  ["altura.altitude", "altitude", "el primer oficial, delante de los millares: «altitude six thousand set»"],
  ["altura.nivel", "flight level", "el primer oficial, delante de las tres cifras de un nivel"],
  ...CIFRAS.map(([palabra, cifra]) => [`cifra.${cifra}`, palabra, "el primer oficial: una cifra del nivel de vuelo"]),
  ...MILES_EN_PIES.map((n) => [
    `altura.miles.${n}`,
    `${MILES_EN_INGLES[n]} thousand`,
    "el primer oficial: una altitud por debajo de la transición, sin «feet»",
  ]),
];
for (const [id, texto, para] of DE_LA_VENTANILLA_EN_CABINA) {
  if (filas.some((f) => f.id === id && f.voz === "cabina")) continue;
  filas.push({ id, voz: "cabina", idioma: "en", texto, para });
  total += texto.length;
}
const LA_VENTANILLA_COMPROBADA = [
  ["vuelo.cruce.comprobala", "en Taguató, detrás de la altura de la torre que puso ella, una vez por vuelo y hasta que se sabe: el porqué de comprobarla entre dos (H232)"],
];
for (const [id, para] of LA_VENTANILLA_COMPROBADA) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **Y el amerizaje** (09-12-2026, H237, #90): la presentación, las olas, los
 * chalecos, por qué suenan los avisos del suelo y del tren, la final y uno de
 * los cuatro cierres, según cómo se tocó el agua.
 * De la instructora y en calma, al final de la lista: lo grabado no se
 * renumera. La nota de cifras del cierre se lee y no se dice. Ver el ADR 0014,
 * enmienda H237.
 */
const DEL_AMERIZAJE = [
  ["ejercicio.amerizaje.antes", "el amerizaje, antes de empezar: tocar el agua sin pista, el Hudson, preparar y bajar despacito (H237)"],
  ["ejercicio.amerizaje.olas", "el amerizaje: virar hasta ir a lo largo de las olas, aunque el viento quede de costado (H237)"],
  ["ejercicio.amerizaje.chalecos", "el amerizaje: la tripulación pone los chalecos, que se inflan al salir y nunca dentro (H237)"],
  ["ejercicio.amerizaje.avisos", "el amerizaje: detrás del primer aviso del suelo o del tren, por qué suena y que se sigue, sin subir ni sacar el tren (H237)"],
  ["ejercicio.amerizaje.final", "el amerizaje, ya abajo: alas niveladas y bajar lo más despacio posible (H237)"],
  ["ejercicio.amerizaje.bien", "el cierre del amerizaje bien hecho, ya en el agua (H237)"],
  ["ejercicio.amerizaje.alas", "el cierre del amerizaje tocado con un ala baja (H237)"],
  ["ejercicio.amerizaje.contraLasOlas", "el cierre del amerizaje tocado contra las olas (H237)"],
  ["ejercicio.amerizaje.rapido", "el cierre del amerizaje tocado bajando rápido (H237)"],
];
for (const [id, para] of DEL_AMERIZAJE) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **Y el guion de la sesión de simulador** (09-12-2026, H238, #90): la
 * presentación que cuenta el tiempo que trae, y el cierre de la que encadenó
 * dos averías. De la instructora y en calma, detrás de la ventanilla, que ya
 * estaba: lo grabado no se renumera. Ver `src/flight/guion-del-simulador.ts`.
 */
const DEL_GUION_DEL_SIMULADOR = [
  ["ejercicio.simulador.conTiempo", "la sesión de simulador con su guion, antes de empezar: el tiempo que trae, y que puede fallar más de una cosa, de a una (H238)"],
  ["ejercicio.simulador.bienDos", "el cierre de la sesión de simulador que encadenó dos averías, parado en la pista (H238)"],
];
for (const [id, para] of DEL_GUION_DEL_SIMULADOR) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **Y la cortante de viento en la final** (10-12-2026, H244, #35 y #45): la
 * voz de la caja del modo 7 del E170 —tres veces «windshear», en una toma—, la
 * explicación de la instructora detrás, en los tres peldaños de abajo, y la
 * presentación del ejercicio. Al final de la lista, detrás del guion del
 * simulador: lo grabado no se renumera. Ver `src/flight/modo-7.ts`,
 * `src/flight/microrrafaga.ts` y el ADR 0027, enmienda H244.
 */
const DE_LA_CORTANTE_EN_CABINA = [
  ["cabina.windshear", "windshear, windshear, windshear", "el avión avisa de cortante de viento: el aire le quita más subida de la que puede recuperar"],
];
for (const [id, texto, para] of DE_LA_CORTANTE_EN_CABINA) {
  if (filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "cabina", idioma: "en", texto, para });
  total += texto.length;
}
const DE_LA_CORTANTE = [
  ["vuelo.windshear", "detrás de «windshear», la primera vez: qué ha sonado y la maniobra de escape, gas a fondo y nariz arriba sin tocar el tren ni los flaps (H244)"],
  ["ejercicio.cortante.antes", "la cortante de viento en la final, antes de empezar: la tormenta junto a la pista, el aire que baja y se abre, y qué se hace si el avión avisa (H244)"],
];
for (const [id, para] of DE_LA_CORTANTE) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **Y la cuenta del trueno** (18-12-2026, #179): detrás del primer trueno que
 * llega tarde, en el único peldaño en que llega tarde y la instructora explica,
 * por qué llegó después del destello y cómo se cuentan los kilómetros. Al
 * final de la lista, por lo mismo que la cortante: lo grabado no se renumera.
 * Ver `CuentaDelTrueno` en `src/world/trueno-del-rayo.ts`.
 */
const DEL_TRUENO = [
  ["vuelo.trueno.contar", "detrás del primer trueno que llega tarde: el sonido va mucho más despacio que la luz, y contando los segundos entre el destello y el trueno se sabe lo lejos que cayó el rayo"],
];
for (const [id, para] of DEL_TRUENO) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **Y la carga frágil y «La creciente»** (18-12-2026, #29): lo que le pasa a
 * la radio, dicho una vez por vuelo por la instructora en los peldaños de
 * abajo, y la misión de Asunción a Pilar, con la instructora abajo y la voz de
 * tierra paraguaya en el peldaño de cabina, como la de Teno lleva la suya.
 * Al final, por lo mismo que el trueno: lo grabado no se renumera. Ver
 * `src/missions/carga.ts` y `LA_CRECIENTE` en `src/content/missions.ts`.
 */
const DE_LA_CARGA_FRAGIL = [
  ["vuelo.carga.suave", "la carga frágil: después de una toma suave, la radio llegó como nueva"],
  ["vuelo.carga.golpe", "la carga frágil: después del primer golpe, de una toma firme o de un tirón"],
  ["vuelo.carga.rota", "la carga frágil: cuando la radio se rompe, sin drama y con lo que se hace la próxima vez"],
];
for (const [id, para] of DE_LA_CARGA_FRAGIL) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}
const DE_LA_CRECIENTE = [
  ["presenta", "al empezar: el río creció y se llevan comida, agua y una radio a Pilar"],
  ["rio", "al despegar de Asunción: seguir el río Paraguay al sur hasta Alberdi"],
  ["pilar", "pasado Alberdi: Pilar a la vista, y tocar suave por la radio"],
  ["cierre", "al acabar: para qué sirve la radio en el Ñeembucú aislado"],
];
for (const [paso, para] of DE_LA_CRECIENTE) {
  for (const [id, voz, quien] of [
    [`mission.creciente.${paso}`, "instructor", "la instructora"],
    [`mission.creciente.tripulacion.${paso}`, "tierra", "la voz de tierra, en el peldaño de cabina"],
  ]) {
    const texto = es.get(id);
    if (!texto || filas.some((f) => f.id === id)) continue;
    filas.push({ id, voz, idioma: "es-PY", texto, para: `misión La creciente, ${quien}: ${para}` });
    total += texto.length;
  }
}

/*
 * **Y «La niebla» y el traslado a Asunción** (18-12-2026, #29): las dos
 * misiones de servicio que siguen a «La creciente», con la instructora abajo
 * y la voz de tierra en el peldaño de cabina, como ella. Al final, por lo
 * mismo: lo grabado no se renumera. Ver `LA_NIEBLA` y `TRASLADO_A_ASUNCION`
 * en `src/content/missions.ts`.
 */
const DE_LA_NIEBLA = [
  ["presenta", "al empezar: a Encarnación, y el alternativo ya pensado, Ayolas"],
  ["encarnacion", "al despegar de Asunción: rumbo a Encarnación"],
  ["ayolas", "encima de Encarnación tapada por la niebla: no se baja, se va a Ayolas; con calma, irse también es ganar"],
  ["cierre", "en Ayolas: se felicita la decisión de desviarse"],
];
const DEL_TRASLADO = [
  ["presenta", "al empezar: una persona al hospital de Asunción, con apuro y con mano suave"],
  ["rio", "al despegar de Concepción: derecho al sur, el río Paraguay a la izquierda"],
  ["asuncion", "al cruzar el río: Asunción, la ambulancia, y tocar suave"],
  ["cierre", "en Asunción: la ambulancia la lleva al hospital"],
];
for (const [mision, nombre, pasos] of [
  ["niebla", "La niebla", DE_LA_NIEBLA],
  ["traslado", "Traslado a Asunción", DEL_TRASLADO],
]) {
  for (const [paso, para] of pasos) {
    for (const [id, voz, quien] of [
      [`mission.${mision}.${paso}`, "instructor", "la instructora"],
      [`mission.${mision}.tripulacion.${paso}`, "tierra", "la voz de tierra, en el peldaño de cabina"],
    ]) {
      const texto = es.get(id);
      if (!texto || filas.some((f) => f.id === id)) continue;
      filas.push({ id, voz, idioma: "es-PY", texto, para: `misión ${nombre}, ${quien}: ${para}` });
      total += texto.length;
    }
  }
}

/*
 * **Y el lado verde y el lado seco** (18-12-2026, #87): la raya del alisio,
 * cuando desde el avión se ven a la vez la ladera verde y la seca. El porqué,
 * las dos primeras veces del perfil, y el recuerdo corto hasta la quinta; en
 * calma, que es una explicación. Al final, por lo mismo que el trueno: lo
 * grabado no se renumera. Ver `src/world/lado-verde-y-seco.ts`.
 */
const DEL_LADO_VERDE = [
  ["vuelo.ladoVerde.porque", "con las dos caras de la montaña a la vista, las dos primeras veces: por qué un lado es verde y el otro seco, el alisio que sube, se enfría y deja su agua de un lado"],
  ["vuelo.ladoVerde.otraVez", "con las dos caras a la vista, de la tercera a la quinta vez: el recuerdo corto de lo que ya se explicó"],
];
for (const [id, para] of DEL_LADO_VERDE) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **Y el arco de agua** (18-12-2026, #143): lo que se dice una vez al abrirse el
 * agua, por quien lo diría —la comandante por la megafonía con pasaje, la
 * instructora en los peldaños de abajo sin él—, por los tres motivos. Al final,
 * por lo mismo que las misiones: lo grabado no se renumera. Ver
 * `src/flight/arco-de-agua.ts`.
 */
const DEL_ARCO = [
  ["tipo", "el primer vuelo con un tipo de avión: los bomberos lo saludan al llegar"],
  ["ruta", "la primera vez de una ruta: un destino nuevo con ese avión"],
  ["jubilacion", "el último aterrizaje de un comandante que se jubila, a las 150 horas con cuatro barras"],
];
for (const [motivo, para] of DEL_ARCO) {
  for (const [id, voz, quien] of [
    [`arco.instructora.${motivo}`, "instructor", "la instructora, sin pasaje y en los peldaños de abajo"],
    [`arco.comandante.${motivo}`, "comandante", "la comandante por la megafonía, con pasaje"],
  ]) {
    const texto = es.get(id);
    if (!texto || filas.some((f) => f.id === id)) continue;
    filas.push({ id, voz, idioma: "es-PY", texto, para: `arco de agua, ${quien}: ${para}` });
    total += texto.length;
  }
}

/*
 * **Y las misiones de mirador** (18-12-2026, #87 y #29): «Gigantes de agua»,
 * desde Guaraní, y las misiones jesuíticas, desde Encarnación. La
 * instructora abajo y la voz de tierra en el peldaño de cabina, como las de
 * servicio; y lo que se ve en cada foto, que dice la instructora al sacarla
 * y otra vez al tocarla en el álbum —una grabación para las dos—. Al final,
 * por lo mismo que las demás: lo grabado no se renumera. Ver
 * `src/content/missions.ts` y `src/ui/fotos-del-album.ts`.
 */
const DE_LOS_MIRADORES = [
  ["gigantes", "Gigantes de agua", [
    ["presenta", "al empezar: dos fotos, Itaipú desde el lado del río y más alto que la pared"],
    ["monday", "con la foto de Itaipú hecha: ahora los saltos del Monday, desde el cañón y bajito"],
    ["cierre", "en tierra: las dos fotos en el álbum, y lo que enseña cada una"],
  ]],
  ["jesuiticas", "Las misiones jesuíticas", [
    ["presenta", "al empezar: a Trinidad, que se mira desde arriba"],
    ["cierre", "en tierra: la foto en el álbum, y que todas las reducciones se trazaban igual"],
  ]],
];
for (const [mision, nombre, pasos] of DE_LOS_MIRADORES) {
  for (const [paso, para] of pasos) {
    for (const [id, voz, quien] of [
      [`mission.${mision}.${paso}`, "instructor", "la instructora"],
      [`mission.${mision}.tripulacion.${paso}`, "tierra", "la voz de tierra, en el peldaño de cabina"],
    ]) {
      const texto = es.get(id);
      if (!texto || filas.some((f) => f.id === id)) continue;
      filas.push({ id, voz, idioma: "es-PY", texto, para: `misión ${nombre}, ${quien}: ${para}` });
      total += texto.length;
    }
  }
}
const DE_LAS_FOTOS = [
  ["itaipu", "la foto de Itaipú desde el río: el lago arriba, el río abajo, y el desnivel que hace la luz"],
  ["monday", "la foto de los saltos del Monday desde el cañón: el escalón de basalto, la caída y el pozo"],
  ["trinidad", "la foto de Trinidad desde arriba: la plaza, la iglesia en un lado y las casas en los otros"],
];
for (const [foto, para] of DE_LAS_FOTOS) {
  const id = `explica.foto.${foto}.texto`;
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({ id, voz: "instructor", idioma: "es-PY", texto, para: `misión de mirador, la instructora al sacar la foto y al tocarla en el álbum: ${para}` });
  total += texto.length;
}

/*
 * **Y «Sangre para Concepción»** (19-12-2026, #29): el traslado con reloj. La
 * misión, con la instructora abajo y la voz de tierra en el peldaño de cabina,
 * como las de servicio; y lo de la nevera —la toma suave, la nevera rajada y
 * el frío que se acaba—, que dice la instructora una vez y en calma en los
 * peldaños de abajo, como la radio de «La creciente». El golpe es el de
 * siempre, `vuelo.carga.golpe`, que vale para cualquier carga. Al final, por
 * lo mismo que las demás: lo grabado no se renumera. Ver
 * `SANGRE_A_CONCEPCION` en `src/content/missions.ts` y `src/missions/nevera.ts`.
 */
const DE_LA_SANGRE = [
  ["presenta", "al empezar: sangre al hospital de Concepción; HOSP en el plan, salir sin demora, ir derecho y volar suave"],
  ["concepcion", "al despegar de Asunción: derecho a Concepción por la flecha, y tocar suave por la nevera"],
  ["cierre", "en Concepción: la ambulancia lleva la sangre, y rápido no es apurarse"],
];
for (const [paso, para] of DE_LA_SANGRE) {
  for (const [id, voz, quien] of [
    [`mission.sangre.${paso}`, "instructor", "la instructora"],
    [`mission.sangre.tripulacion.${paso}`, "tierra", "la voz de tierra, en el peldaño de cabina"],
  ]) {
    const texto = es.get(id);
    if (!texto || filas.some((f) => f.id === id)) continue;
    filas.push({ id, voz, idioma: "es-PY", texto, para: `misión Sangre para Concepción, ${quien}: ${para}` });
    total += texto.length;
  }
}
const DE_LA_NEVERA = [
  ["vuelo.carga.nevera.suave", "la nevera de la sangre: después de una toma suave, llegó como nueva"],
  ["vuelo.carga.nevera.rota", "la nevera de la sangre: cuando se raja, sin drama y con lo que se hace la próxima vez"],
  ["vuelo.nevera.sinFrio", "la nevera de la sangre: cuando se le acaba el frío, sin drama; esa sangre vuelve al banco y sale otra"],
];
for (const [id, para] of DE_LA_NEVERA) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    dicho: /[.!?]$/.test(texto) ? texto : `${texto}.`,
    ajustes: AJUSTES_EN_CALMA,
  });
  total += texto.length;
}

/*
 * **Y el UH-1H, con lo suyo** (19-12-2026, H295, #199): lo que se escribió con
 * el Super Puma y en él no es verdad. La autorrotación con un solo motor, el
 * morro que se va a la derecha —su rotor gira al revés—, el efecto suelo en la
 * aguja del par de su cuadro de relojes, sus rotores en la tarjeta —dos palas a
 * 324 vueltas, el de cola a la izquierda— y lo que explica tocar sus cuatro
 * relojes de motor. Al final, por lo mismo que las demás: lo grabado no se
 * renumera. Los ejercicios, en calma como todos. Ver la enmienda H295 del ADR
 * 0026.
 */
const DEL_UH_1H = [
  ["ejercicio.autorrotacion.antesUnMotor", "la autorrotación con un solo motor, antes de empezar", true],
  ["ejercicio.autorrotacion.ahoraUnMotor", "al pararse el motor, con un solo motor, en Tukã: la ayuda lleva el colectivo", true],
  ["ejercicio.autorrotacion.ahoraTuyoUnMotor", "al pararse el motor, con un solo motor, en Taguató: colectivo abajo y la nariz", true],
  ["ejercicio.par.seVaDerecha", "el par, en el helicóptero que gira al revés: el morro se fue a la derecha; pie izquierdo", true],
  ["ejercicio.efecto-suelo.antesPar", "el efecto suelo, antes de empezar, en el cuadro de relojes: la aguja del par", true],
  ["tarjeta.voz.rotor.uh-1h", "lo que explica el punto del rotor principal en la tarjeta del UH-1H: dos palas, 324 vueltas", false],
  ["tarjeta.voz.rotorDeCola.uh-1h", "lo que explica el punto del rotor de cola en la tarjeta del UH-1H: a la izquierda", false],
  ["explica.rotor-tacometro.texto", "lo que explica tocar el doble tacómetro en el cuadro de relojes del UH-1H", false],
  ["explica.rotor-par.texto", "lo que explica tocar el torquímetro en el cuadro de relojes del UH-1H", false],
  ["explica.rotor-egt.texto", "lo que explica tocar la temperatura de escape en el cuadro de relojes del UH-1H", false],
  ["explica.rotor-n1.texto", "lo que explica tocar el N1 en el cuadro de relojes del UH-1H", false],
];
for (const [id, para, enCalma] of DEL_UH_1H) {
  const texto = es.get(id);
  if (!texto || filas.some((f) => f.id === id)) continue;
  const conPunto = /[.!?]$/.test(texto) ? texto : `${texto}.`;
  const dicho = conSiglas(conPunto);
  filas.push({
    id,
    voz: "instructor",
    idioma: "es-PY",
    texto,
    para,
    ...(dicho !== texto ? { dicho } : {}),
    ...(enCalma ? { ajustes: AJUSTES_EN_CALMA } : {}),
  });
  total += texto.length;
}

/*
 * Y un fichero por voz con **solo el texto**, una frase por línea y en el
 * orden de la tabla: es lo que se pega de una vez en el estudio, y lo que
 * vuelve son los audios en ese mismo orden.
 */
for (const voz of new Set(filas.map((f) => f.voz))) {
  const suyas = filas.filter((f) => f.voz === voz);
  writeFileSync(
    `${SALIDA}/guion-${voz}.txt`,
    suyas.map((f) => f.texto).join("\n") + "\n",
  );
  writeFileSync(
    `${SALIDA}/guion-${voz}.tsv`,
    suyas
      .map((f, i) => `${String(i + 1).padStart(3, "0")}\t${f.id}\t${f.texto}`)
      .join("\n") + "\n",
  );
}

// Y el mismo contenido como JSON, que es lo que leerá el juego para saber qué
// fichero suena con cada clave.
writeFileSync(`${SALIDA}/frases.json`, JSON.stringify(filas, null, 2) + "\n");

console.log(`\n  ${filas.length} frases · ${total} caracteres en total\n`);
const porVoz = new Map();
for (const f of filas) {
  const [n, c] = porVoz.get(f.voz) ?? [0, 0];
  porVoz.set(f.voz, [n + 1, c + f.texto.length]);
}
for (const [voz, [n, c]] of porVoz) {
  console.log(
    `  ${voz.padEnd(11)} ${String(n).padStart(4)} frases · ${String(c).padStart(5)} caracteres`,
  );
}
console.log(
  `\n  El inglés de cabina se graba una vez y vale para los tres idiomas.\n` +
    `  El guaraní no se sintetiza: espera a una persona que lo hable (#6).\n` +
    `\n  → ${SALIDA}/frases.tsv y ${SALIDA}/frases.json\n`,
);

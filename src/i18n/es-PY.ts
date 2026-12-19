/**
 * Castellano paraguayo. Es el diccionario de referencia: cualquier clave
 * nueva se añade aquí primero.
 *
 * Registro: cercano, de tuteo, sin españolismos y sin tecnicismos. Si una
 * frase no la entendería Ña Emy, se reescribe (ver AGENTS.md).
 */

export const ES_PY = {
  "pilotos.titulo": "¿Cuál es tu avión?",
  "pilotos.nuevo": "Uno nuevo",
  "pilotos.quitar": "Quitar este avión",
  "pilotos.tuyo": "Este es tu avión",
  "pilotos.bicho": "El bicho",
  "pilotos.color": "El color",
  "pilotos.listo": "A volar",
  "bicho.tero": "Tero",
  "bicho.jaguarete": "Jaguareté",
  "bicho.karumbe": "Karumbé",
  "bicho.mburucuya": "Mburucuyá",
  "color.rojo": "Rojo",
  "color.azul": "Azul",
  "color.verde": "Verde",
  "color.amarillo": "Amarillo",
  "color.violeta": "Violeta",
  "color.naranja": "Naranja",
  "ajustes.titulo": "Ajustes",
  "ajustes.listo": "Listo",
  "ajustes.movimiento": "Movimiento",
  "ajustes.movimiento.sistema": "Como el aparato",
  "ajustes.movimiento.normal": "Normal",
  "ajustes.movimiento.reducido": "Reducido",
  "ajustes.cabeceo": "Subir y bajar el morro",
  "ajustes.cabeceo.normal": "Normal",
  "ajustes.cabeceo.invertido": "Al revés",
  "ajustes.vibracion": "Vibración del mando",
  "ajustes.vibracion.si": "Con vibración",
  "ajustes.vibracion.no": "Sin vibración",
  "ajustes.unidades": "Unidades",
  "ajustes.unidades.peldano": "Las del peldaño",
  "ajustes.unidades.metrico": "km/h y metros",
  "ajustes.unidades.aeronautico": "Nudos y pies",
  "ajustes.tamano": "Tamaño de los mandos",
  "ajustes.tamano.pequeno": "Pequeño",
  "ajustes.tamano.normal": "Normal",
  "ajustes.tamano.grande": "Grande",
  "ajustes.volumen": "Sonido",
  "ajustes.volumen.normal": "Normal",
  "ajustes.volumen.bajo": "Bajito",
  "ajustes.volumen.mudo": "Sin sonido",
  "ajustes.contraste": "Contraste",
  "ajustes.contraste.normal": "Normal",
  "ajustes.contraste.alto": "Más marcado",
  "app.tagline": "Volá sobre Paraguay y Canarias",

  "hud.speed": "Velocidad",
  "luz.terreno": "SUELO",
  "luz.perdida": "PÉRDIDA",
  "luz.rapido": "RÁPIDO",
  "luz.tren": "TREN",
  "luz.combustible": "COMBUSTIBLE",
  "luz.frustrada": "AL AIRE",
  "luz.piloto": "SIN PILOTO",
  "luz.freno": "FRENO",
  // La cabina sin aire: ver `flight/despresurizacion.ts`.
  "luz.cabina": "CABINA",
  "luz.motor": "MOTOR",
  "hud.altitude": "Altura",
  "hud.heading": "Rumbo",
  "hud.throttleDown": "Menos motor",
  "hud.throttleUp": "Más motor",
  "hud.sinFoto": "Hoy no hay fotos del mundo. Volás el mundo dibujado.",
  "hud.sinVoz":
    "Este navegador no tiene voces instaladas: el instructor no puede hablar.",
  "hud.throttle": "Motor",
  "hud.colectivo": "Colectivo",
  "hud.colectivoArriba": "Subir el colectivo",
  "hud.colectivoAbajo": "Bajar el colectivo",
  "hud.vspeed": "Subida",
  "hud.rotor": "Vueltas del rotor",
  "hud.par": "Par de los motores",
  "hud.parDelMotor": "Par del motor",
  "hud.stall": "¡Pérdida! Bajá el morro",
  "hud.pullUp": "El suelo. Subí",
  "hud.runwayEnd": "¡Se acaba la pista!",
  /*
   * Las dos tomas buenas se celebran igual, y las dos dicen por qué: **en su
   * sitio**. Lo que hace bueno un aterrizaje es dónde se toca, no lo suave
   * que fue (punto 299; ver `flight/aterrizaje.ts`).
   */
  "hud.landedSoft": "¡Qué aterrizaje! Suavecito y en su sitio",
  "hud.landedFast": "¡Muy rápido! Bajá el motor antes de tocar",
  "hud.landedFirm": "¡Buen aterrizaje! Firme y en su sitio",
  "hud.landedOffRunway": "Bajaste fuera de la pista, pero bajaste",
  "hud.landedShort":
    "Bajaste antes de la barra blanca: las flechas son para rodar y despegar",
  "hud.brakes": "Frenos",
  "hud.crashed": "Se rompió algo. Volvemos a la pista…",
  "hud.crashedHelicoptero": "Se rompió algo. Volvemos al helipuerto…",
  "hud.home": "Pista",
  "hud.helipuerto": "Helipuerto",
  "hud.objective": "Objetivo",
  "sound.normal": "Sonido normal",
  "sound.bajo": "Sonido bajo",
  "sound.mudo": "Sin sonido",

  "units.kmh": "km/h",
  "units.metres": "m",
  "units.mps": "m/s",
  "units.knots": "kt",
  "units.feet": "ft",
  "units.fpm": "ft/min",

  "aircraft.pykasu.description":
    "Avioneta de escuela. Tranquila y perdonadora.",
  "aircraft.superPuma.description":
    "Helicóptero grande de rescate. Lo sostiene su rotor, y se queda quieto en el aire.",
  /*
   * **El UH-1H**, todavía solo en desarrollo: «a single turbine general
   * purpose utility helicopter» (NASA CR-3144, p. 213), que lleva tropa,
   * camillas o carga (Jane's All the World's Aircraft 1987-88, p. 365). Ver
   * `flight/uh-1h-en-desarrollo.ts`.
   */
  "aircraft.uh1h.description":
    "Helicóptero utilitario, de un solo motor: lleva gente, camillas o carga. Lo sostiene su rotor, y se queda quieto en el aire.",
  "aircraft.mainumby.description":
    "Biplano fumigador. Ágil y con mucha fuerza.",
  "aircraft.panambi.description":
    "Bimotor de ala baja. Dos motores, más rápido y con las patas guardadas.",
  "aircraft.tujuju.description":
    "Bimotor de ala alta y patas fijas. Sale y llega en pistas cortas de tierra y de pasto.",
  "aircraft.arasunu.description":
    "Turbohélice regional, cola en T. Grande, y entra en pistas cortas.",
  "aircraft.arai.description":
    "Reactor de ala en flecha. Rápido, y todo pasa más despacio.",
  "aircraft.tijereta.description":
    "Bimotor de fuselaje ancho. Dos motores enormes, para irse lejos y volver.",
  "aircraft.yvaga.description":
    "Cuatrimotor de fuselaje ancho. El grande: cuenta los motores.",

  "mission.rio.name": "Ver el río",
  "mission.rioabajo.name": "Seguir el río",
  "mission.mar.name": "Salir al mar",
  "mission.anaga.name": "A Anaga",
  "mission.cumbre.name": "A la cumbre",
  "mission.lomas.name": "A las lomas",
  "mission.first.name": "Tu primer vuelo",
  "mission.valley.name": "La vuelta al valle",
  "mission.transfer.name": "El traslado",
  "mission.started": "{name}",
  "mision.titulo": "Qué hay que hacer",
  "mision.despegar": "Despegar",
  "mision.llegar": "Llegar al punto",
  "mision.aterrizar": "Aterrizar",
  "mision.hecho": "Hecho",
  "mission.step": "¡Bien! Seguí",
  "mission.done": "¡Misión cumplida!",
  "mission.none": "Vuelo libre",

  /*
   * La misión de Teno, con el Super Puma. Lo que cuenta la instructora en los
   * tres peldaños de abajo, con su palabra corta para la tarjeta de Tukã; y lo
   * que dice la tripulación en el de cabina, con el habla de Tenerife, que no
   * vosea, y el registro de una cabina: corto y operativo. Ver `TENO` en
   * `content/missions.ts`.
   */
  "mission.teno.name": "Rescate en Teno",
  "mision.teno.ir": "Ir a Punta de Teno",
  "mision.teno.posarse": "Posarse junto al faro",
  "mision.teno.suben": "Esperar a que suba la gente",
  "mision.teno.garachico": "Posarse en el puerto de Garachico",
  "mision.teno.bajan": "Esperar a que baje la gente",
  "mision.esperar": "Esperar posado",
  "mission.teno.presenta":
    "En 2016 se hundió un pedazo de la carretera de Punta de Teno, y la gente quedó aislada junto al faro. El mar estaba muy bravo para los barcos. Vamos a buscarla en helicóptero.",
  "mission.teno.presenta.corta": "¡A Teno!",
  "mission.teno.ir":
    "Vamos al oeste, por la costa norte, hasta la punta de la isla. El Teide te queda a la izquierda.",
  "mission.teno.ir.corta": "Al oeste",
  "mission.teno.posarse":
    "Ya estamos en Punta de Teno. Bajá al llano, donde está el aro verde, y posate despacio, de cara al viento.",
  "mission.teno.posarse.corta": "Posate",
  "mission.teno.suben":
    "Ya estamos en el suelo. El rotor sigue girando, y la tripulación baja a ayudar a subir a la gente.",
  "mission.teno.suben.corta": "Suben",
  "mission.teno.porDelante":
    "La gente se acerca por delante, donde la ve el piloto, y nunca por la cola: ahí gira el rotor de cola, que casi no se ve.",
  "mission.teno.porDelante.corta": "Por delante",
  "mission.teno.despegar":
    "Ya subieron todos y la puerta está cerrada. Despegá despacio, derecho para arriba.",
  "mission.teno.despegar.corta": "¡Despegá!",
  "mission.teno.garachico":
    "Ahora vamos al puerto de Garachico, por la costa hacia el este. Posate en la explanada, de cara al viento.",
  "mission.teno.garachico.corta": "Garachico",
  "mission.teno.bajan":
    "Llegamos. La tripulación los ayuda a bajar con cuidado, por delante y lejos de la cola.",
  "mission.teno.bajan.corta": "Bajan",
  "mission.teno.cierre":
    "¡Lo hiciste! En 2016 fueron 123 personas y cinco perros, en dos Super Puma como este y otros tres helicópteros.",
  "mission.teno.cierre.corta": "¡Lo hiciste!",
  "mission.teno.tripulacion.presenta":
    "Misión de evacuación en Punta de Teno. Se hundió la carretera y hay gente aislada junto al faro; por mar no se puede. Cuando estés listo, despegamos.",
  "mission.teno.tripulacion.ir":
    "Rumbo oeste por la costa norte, Teide a la izquierda, hasta Punta de Teno.",
  "mission.teno.tripulacion.posarse":
    "Punta de Teno a la vista. Toma en el llano marcado, proa al viento.",
  "mission.teno.tripulacion.suben":
    "En tierra. Bajo a ayudar con el embarque; el rotor sigue en marcha.",
  "mission.teno.tripulacion.porDelante":
    "Embarcando por delante, a la vista del piloto. Cola despejada.",
  "mission.teno.tripulacion.despegar":
    "Todos a bordo y sentados, puerta cerrada. Listos para despegar.",
  "mission.teno.tripulacion.garachico":
    "Rumbo al puerto de Garachico. Toma en la explanada, proa al viento.",
  "mission.teno.tripulacion.bajan":
    "En tierra. Desembarco por delante y con calma; nadie hacia la cola.",
  "mission.teno.tripulacion.cierre":
    "Evacuación terminada. En 2016 fueron 123 personas y cinco perros, en dos Super Puma como este y otros tres helicópteros.",

  /*
   * La creciente, de Asunción a Pilar (#29). Lo que cuenta la instructora
   * abajo y lo que dice la tripulación en el peldaño de cabina, corto. Ver
   * `LA_CRECIENTE` en `content/missions.ts`.
   */
  "mission.creciente.name": "La creciente",
  "mision.creciente.rio": "Seguir el río hasta Alberdi",
  "mision.creciente.pilar": "Aterrizar en Pilar",
  "mission.creciente.presenta":
    "Creció el río Paraguay y en Ñeembucú el agua tapó los caminos. Llevamos comida, agua y una radio a Pilar. La radio es delicada: vamos a volar suave.",
  "mission.creciente.presenta.corta": "¡A Pilar!",
  "mission.creciente.rio":
    "Seguí el río Paraguay para el sur. Con el agua alta, el río es lo que mejor se ve desde arriba.",
  "mission.creciente.rio.corta": "El río",
  "mission.creciente.pilar":
    "Ya se ve Pilar, a orillas del río. Bajá despacio y tocá suave, que la radio va atrás.",
  "mission.creciente.pilar.corta": "Pilar",
  "mission.creciente.cierre":
    "¡Llegó la ayuda! Con la radio, la gente del Ñeembucú puede avisar qué necesita mientras el agua no baja.",
  "mission.creciente.cierre.corta": "¡Llegó!",
  "mission.creciente.tripulacion.presenta":
    "Vuelo de ayuda a Pilar: comida, agua y una radio para el Ñeembucú aislado. Carga frágil a bordo.",
  "mission.creciente.tripulacion.rio":
    "Rumbo sur siguiendo el río Paraguay, el río a la derecha, hasta Alberdi.",
  "mission.creciente.tripulacion.pilar": "Pilar a la vista. Toma suave: carga frágil.",
  "mission.creciente.tripulacion.cierre": "En Pilar. Carga entregada.",

  /*
   * La niebla, de Asunción a Encarnación y a Ayolas (#29): irse también es
   * ganar. Ver `LA_NIEBLA` en `content/missions.ts`.
   */
  "mission.niebla.name": "La niebla",
  "mision.niebla.encarnacion": "Volar a Encarnación",
  "mision.niebla.ayolas": "Aterrizar en Ayolas",
  "mission.niebla.presenta":
    "Hoy vamos a Encarnación, a orillas del Paraná. Y como en todo vuelo, ya sabemos a dónde ir si allá no se puede: a Ayolas, río abajo.",
  "mission.niebla.presenta.corta": "¡A Encarnación!",
  "mission.niebla.encarnacion": "Rumbo a Encarnación. Seguí la flecha hasta el Paraná.",
  "mission.niebla.encarnacion.corta": "Encarnación",
  "mission.niebla.ayolas":
    "Mirá abajo: la niebla tapó Encarnación y no se ve la pista. Así no se baja. Nos vamos a Ayolas, que tiene sol. Irse también es ganar.",
  "mission.niebla.ayolas.corta": "A Ayolas",
  "mission.niebla.cierre":
    "¡Muy bien decidido! Con niebla no se aterriza: se va a otra pista. Cuando se levante, Encarnación nos espera.",
  "mission.niebla.cierre.corta": "¡Bien decidido!",
  "mission.niebla.tripulacion.presenta": "Vuelo a Encarnación. Alternativo, Ayolas.",
  "mission.niebla.tripulacion.encarnacion": "Rumbo a Encarnación.",
  "mission.niebla.tripulacion.ayolas":
    "Encarnación con niebla, por debajo de mínimos. Desviamos a Ayolas.",
  "mission.niebla.tripulacion.cierre": "En Ayolas. Desvío completado.",

  /*
   * El traslado, de Concepción a Asunción (#29): rápido y suave a la vez. Ver
   * `TRASLADO_A_ASUNCION` en `content/missions.ts`.
   */
  "mission.traslado.name": "Traslado a Asunción",
  "mision.traslado.rio": "Derecho hasta el río",
  "mision.traslado.asuncion": "Aterrizar en Asunción",
  "mission.traslado.presenta":
    "Hoy llevamos a una persona de Concepción al hospital, en Asunción. Hay apuro, pero atrás va alguien que se siente mal: lo más rápido es ir derecho, y lo mejor, volar suave.",
  "mission.traslado.presenta.corta": "¡A Asunción!",
  "mission.traslado.rio":
    "Derecho al sur. El río Paraguay va a tu izquierda; cuando lo cruces, Asunción está ahí nomás.",
  "mission.traslado.rio.corta": "Al sur",
  "mission.traslado.asuncion":
    "Ahí está Asunción, y la ambulancia ya nos espera. Bajá despacio y tocá suave: atrás va una persona.",
  "mission.traslado.asuncion.corta": "Asunción",
  "mission.traslado.cierre":
    "¡Llegamos! La ambulancia ya la lleva al hospital. Rápido y suave a la vez: así se vuela un traslado.",
  "mission.traslado.cierre.corta": "¡Llegamos!",
  "mission.traslado.tripulacion.presenta":
    "Traslado sanitario a Asunción. Paciente a bordo: vuelo suave.",
  "mission.traslado.tripulacion.rio": "Directo a Asunción, el río Paraguay a la izquierda.",
  "mission.traslado.tripulacion.asuncion":
    "Asunción a la vista. Ambulancia en plataforma. Toma suave.",
  "mission.traslado.tripulacion.cierre": "En Asunción. Paciente entregado a la ambulancia.",

  /*
   * Sangre para Concepción (#29): el traslado con reloj. La urgencia se gana
   * con la prioridad, la ruta directa y sin demoras en tierra, no apurando la
   * mano. Ver `SANGRE_A_CONCEPCION` en `content/missions.ts`.
   */
  "mission.sangre.name": "Sangre para Concepción",
  "mision.sangre.concepcion": "Aterrizar en Concepción",
  "mission.sangre.presenta":
    "Hoy llevamos sangre al hospital de Concepción: alguien la necesita. En el plan de vuelo pusimos HOSP, vuelo sanitario, y así la torre sabe que vamos con apuro. Lo rápido es salir sin demora e ir derecho; la nevera tiene frío de sobra, así que volamos suave.",
  "mission.sangre.presenta.corta": "¡A Concepción!",
  "mission.sangre.concepcion":
    "Derecho a Concepción, siguiendo la flecha: ir recto es lo que más tiempo ahorra. Al llegar, bajá despacio y tocá suave: la nevera viaja tranquila.",
  "mission.sangre.concepcion.corta": "Concepción",
  "mission.sangre.cierre":
    "¡Llegamos! La ambulancia ya lleva la sangre al hospital. Rápido no es apurarse: es salir a tiempo, ir derecho y volar suave.",
  "mission.sangre.cierre.corta": "¡Llegó!",
  "mission.sangre.tripulacion.presenta":
    "Vuelo sanitario a Concepción, HOSP en el plan. Ruta directa y sin demoras en tierra.",
  "mission.sangre.tripulacion.concepcion": "Directo a Concepción. Toma suave: carga frágil.",
  "mission.sangre.tripulacion.cierre": "En Concepción. Sangre entregada a la ambulancia.",

  "mission.gigantes.name": "Gigantes de agua",
  "mision.gigantes.itaipu": "La foto de Itaipú, desde el río",
  "mision.gigantes.monday": "La foto de los saltos, desde el cañón",
  "mission.gigantes.presenta":
    "Hoy sacamos fotos de dos gigantes de agua. Primero, la represa de Itaipú: se mira desde el lado del río, un poco más alto que la pared. Seguí la flecha.",
  "mission.gigantes.presenta.corta": "¡A Itaipú!",
  "mission.gigantes.monday":
    "Ahora, los saltos del Monday, al sur. Se miran desde el lado del cañón, adonde cae el agua.",
  "mission.gigantes.monday.corta": "Al Monday",
  "mission.gigantes.cierre":
    "¡Dos gigantes de agua en tu álbum! La represa guarda el agua arriba para hacer luz, y en los saltos el agua cae sola por el escalón de piedra.",
  "mission.gigantes.cierre.corta": "¡Al álbum!",
  "mission.gigantes.tripulacion.presenta": "Vuelo de fotos: Itaipú desde aguas abajo y los saltos del Monday.",
  "mission.gigantes.tripulacion.monday": "Siguiente: saltos del Monday, desde el este.",
  "mission.gigantes.tripulacion.cierre": "En tierra. Fotos de Itaipú y del Monday, hechas.",

  "mission.jesuiticas.name": "Las misiones jesuíticas",
  "mision.jesuiticas.trinidad": "La foto de Trinidad, desde arriba",
  "mission.jesuiticas.presenta":
    "Hoy vamos a las ruinas de Trinidad, una misión jesuítica. Se mira desde arriba, porque desde arriba se entiende cómo es el pueblo. Seguí la flecha.",
  "mission.jesuiticas.presenta.corta": "¡A Trinidad!",
  "mission.jesuiticas.cierre":
    "¡Trinidad ya está en tu álbum! Las misiones se hacían todas así: la plaza en el medio, la iglesia en un lado y las casas alrededor.",
  "mission.jesuiticas.cierre.corta": "¡Al álbum!",
  "mission.jesuiticas.tripulacion.presenta": "Vuelo a Trinidad, para fotografiarla desde la vertical.",
  "mission.jesuiticas.tripulacion.cierre": "En tierra. Foto de Trinidad, hecha.",
  "mission.foto": "¡Foto!",
  "mision.mirar": "Sacar la foto",

  "scenario.guarani.name": "Guaraní, Ciudad del Este",
  "scenario.estigarribia.name": "Mariscal Estigarribia, el Chaco",
  "scenario.pedroJuan.name": "Pedro Juan Caballero, Amambay",
  "scenario.encarnacion.name": "Encarnación, el Paraná",
  "scenario.concepcion.name": "Concepción, el norte",
  "scenario.ayolas.name": "Ayolas, Yacyretá",
  "scenario.pilar.name": "Pilar, Ñeembucú",
  "scenario.valle.name": "Valle de la Cordillera",
  "scenario.pettirossi.name": "Silvio Pettirossi",
  "scenario.yvytu.name": "Yvytu Rape, Granja Óga",
  "scenario.chaco.name": "Llanura del Chaco",
  "scenario.islaYvyty.name": "Isla Yvyty",
  "scenario.tenerife.name": "Tenerife Norte",
  "scenario.laPalma.name": "La Palma",
  "scenario.tenerifeSur.name": "Tenerife Sur",
  "scenario.granCanaria.name": "Gran Canaria",
  "scenario.lanzarote.name": "Lanzarote",
  "scenario.fuerteventura.name": "Fuerteventura",
  "scenario.elHierro.name": "El Hierro",
  "scenario.laGomera.name": "La Gomera",
  "scenario.cuatroVientos.name": "Cuatro Vientos",
  "scenario.barajas.name": "Madrid-Barajas",

  "tutor.throttle": "Dale motor",
  "tutor.colectivo": "Subí el colectivo",
  "tutor.speed": "Esperá a que corra",
  "tutor.pull": "Tirá para arriba",
  "tutor.flying": "¡Estás volando!",
  "tutor.frenar": "Frená",
  "tutor.salir": "Seguí la raya y salí de la pista",
  "tutor.slow": "Bajá el motor",
  /*
   * **Los mandos, contados la primera vez que se usan**, en los tres peldaños
   * de abajo: la palanca del dedo que se queda donde se deja, el doble toque
   * que la centra, el tope de inclinación del avión protegido y el mando de
   * juego que se conecta. Sin su grabación no se piden: lo que hay mientras es
   * el dibujo y el movimiento de la palanca. Ver `explicarLosMandos` en
   * `game.ts`.
   */
  "tutor.palancaSeQueda":
    "La palanca se queda donde la dejás: el avión sigue así. Para volar derecho, tocala dos veces.",
  "tutor.dobleToque": "Muy bien: alas derechas y vuelo nivelado.",
  "tutor.inclinacionTope":
    "Más no se inclina: treinta y tres grados es el tope. Así viajan tranquilos los pasajeros.",
  "tutor.mandoConectado": "Mando conectado: podés volar con él.",
  "tutor.joystickConectado": "Joystick conectado: podés volar con él.",
  /*
   * **Y la palabra de la tarjeta del mando**, con su dibujo: el de consola o
   * el joystick. Ver `Game.mostrarElMando`.
   */
  "palabra.mando": "Mando",
  "palabra.joystick": "Joystick",
  /*
   * Y la barra alargada de abajo del teléfono, en tierra: «¿para qué es?».
   * «Se dobla» y no «la rueda de adelante», porque vale para los seis: el
   * fumigador lleva patín de cola y también dobla con los pedales. Ver
   * `contarLosPedales` en `game.ts`.
   */
  "tutor.pedales":
    "Abajo tenés los pedales del timón: en tierra, con ellos se dobla. Pisá el de la izquierda para ir a la izquierda.",
  "help.assist": "M: nivel de dificultad",
  "help.start": "Empujá el motor a tope y tirá suave cuando corra",

  "teclas.title": "Teclas",
  "teclas.cambiar": "Cambiar las teclas",
  "teclas.mano": "Con qué mano manejás el motor",
  "teclas.zurda": "Mano izquierda",
  "teclas.diestra": "Mano derecha",
  "teclas.hint":
    "Tocá una tecla para cambiarla. Escape para dejarlo como está.",
  "teclas.pulsa": "Apretá una tecla…",
  /*
   * **Lo que hace un toque corto de flecha**, que no se descubre solo. Va
   * debajo del dibujo que lo enseña, para quien ya lee. Ver
   * `flight/palanca-de-teclado.ts`. TRIM va en inglés: es lo que pone en la
   * cabina y en el indicador.
   */
  "teclas.toque":
    "En el aire, las flechas inclinan el avión y lo hacen subir o bajar despacio, y al soltarlas se queda como lo dejaste: lo sostiene el compensador, TRIM. Un toque cortito lo mueve un poquito más.",
  /*
   * **Que se puede jugar con mando o joystick.** Va debajo del dibujo del
   * mando y del joystick. Ver `conMando` en `ui/teclas.ts`.
   */
  "teclas.mando":
    "También se juega con mando o con joystick de vuelo: enchufalo y movelo. Con el joystick, la seta es el TRIM, el gatillo frena y los botones de la base mueven los flaps y el tren.",
  "teclas.mandoHelicoptero":
    "También se juega con mando o con joystick de vuelo: enchufalo y movelo. La palanca del gas del joystick es el colectivo, y el gatillo frena las ruedas.",
  "teclas.restore": "Como venía",
  /*
   * **Los ejes del mando, asignados moviéndolos.** Solo salen con un mando o
   * un joystick puesto. Ver `ui/ejes-del-mando.ts`.
   */
  "ejes.titulo": "Los ejes de tu mando",
  "ejes.pista":
    "Tocá un dibujo y mové la palanca, el pedal, el gatillo o el eje que quieras para eso: se queda el que más se movió. Si va al revés, tocá las flechas de al lado. Debajo, la curva: tocala para que sea suave en el centro, y con los botones de al lado, más o menos zona muerta.",
  "ejes.alabeo": "Inclinar las alas",
  "ejes.cabeceo": "Subir y bajar el morro",
  "ejes.timon": "Timón",
  "ejes.gas": "Gas",
  "ejes.colectivo": "Colectivo",
  "ejes.pedales": "Pedales",
  "ejes.asignar": "{que}: tocá y mové el eje que quieras",
  "ejes.escucha": "Movelo ahora…",
  "ejes.de": "Eje {n} de {aparato}",
  "ejes.solo": "Lo reconoce el juego",
  "ejes.alReves": "{que} al revés",
  "ejes.fabrica": "Como venía",
  "ejes.fabricaDe": "Dejar {aparato} como venía",
  "ejes.freno": "Frenos",
  "ejes.gatillo": "Gatillo {n} de {aparato}",
  "ejes.curva": "{que}: suave en el centro",
  "ejes.zonaMas": "{que}: más zona muerta (ahora {zona} %)",
  "ejes.zonaMenos": "{que}: menos zona muerta (ahora {zona} %)",
  "ejes.botones": "Los botones",
  "ejes.pistaBotones": "Tocá un dibujo y apretá el botón que quieras para eso, de cualquier aparato.",
  "ejes.botonAsignar": "{que}: tocá y apretá el botón que quieras",
  "ejes.botonEscucha": "Apretalo ahora…",
  "ejes.botonDe": "Botón {n} de {aparato}",
  "ejes.botonSolo": "Como viene en el mando",
  "ejes.flapsArriba": "Subir los flaps una muesca",
  "ejes.flapsAbajo": "Bajar los flaps una muesca",
  "teclas.close": "Cerrar",
  "tecla.pitchUp": "Subir el morro",
  "tecla.pitchDown": "Bajar el morro",
  /*
   * **El compensador**, que no es «subir el morro» otra vez.
   *
   * La diferencia es la que hay entre empujar una puerta y dejarla apoyada:
   * el mando vuelve al centro al soltarlo y el compensador se queda. Por eso
   * el rótulo dice «dejar» y no «subir» — es lo único que separa las dos
   * parejas de teclas cuando se ven juntas en el cuadro de mandos.
   */
  "tecla.trimUp": "Dejar el morro más arriba",
  "tecla.trimDown": "Dejar el morro más abajo",
  "tecla.cuadro": "Bajar o subir el cuadro",
  "tecla.rollLeft": "Girar a la izquierda",
  "tecla.rollRight": "Girar a la derecha",
  "tecla.yawLeft": "Timón a la izquierda",
  "tecla.yawRight": "Timón a la derecha",
  "tecla.throttleUp": "Más motor",
  "tecla.throttleDown": "Menos motor",
  "tecla.colectivoArriba": "Subir el colectivo",
  "tecla.colectivoAbajo": "Bajar el colectivo",
  "tecla.pedalIzquierdo": "Pedal izquierdo",
  "tecla.pedalDerecho": "Pedal derecho",
  "tecla.brakes": "Frenos",
  "tecla.reversa": "Reversa",
  "tecla.flaps": "Flaps",
  "tecla.tren": "Tren",
  "tecla.aerofrenos": "Aerofrenos",
  "tecla.autofreno": "Autofreno",
  "tecla.baliza": "Baliza",
  "tecla.camera": "Cambiar cámara",
  "tecla.assist": "Nivel de dificultad",
  "tecla.reset": "Volver a empezar",
  "tecla.aircraft": "Cambiar de avión",
  "tecla.mission": "Cambiar de misión",
  "tecla.destino": "Cambiar de destino",
  /*
   * Al tocar la tarjeta del destino cuando no hay otro sitio adonde ir: con
   * este avión, o desde este campo. Que no parezca que el botón no anda.
   */
  "vuelo.solo-vuelta": "Desde acá, vuelta al campo",
  "vuelo.solo-vuelta.no-cabe":
    "Con este avión, vuelta al campo. Para ir a {sitios}, elegí uno más chico en el hangar",
  "tecla.qnhUp": "Subir el reglaje del altímetro",
  "tecla.qnhDown": "Bajar el reglaje del altímetro",
  /*
   * La rueda de la ventanilla ALT del automático, en la T y la Y, que están
   * juntas como la O y la U del altímetro. Ver `flight/altitud-seleccionada.ts`.
   */
  "tecla.altUp": "Subir la altura de la ventanilla ALT",
  "tecla.altDown": "Bajar la altura de la ventanilla ALT",
  // La radio de navegación: el OBS y la estación siguiente. Ver `flight/radio-de-navegacion.ts`.
  "tecla.obsUp": "Girar el curso del VOR (OBS) a la derecha",
  "tecla.obsDown": "Girar el curso del VOR (OBS) a la izquierda",
  "tecla.navSiguiente": "Otra estación en la NAV",
  "tecla.adfSiguiente": "Otra estación en el ADF",
  // La perilla del direccional, para ponerlo con la brújula. Ver `flight/direccional.ts`.
  "tecla.dgUp": "Girar el direccional a la derecha",
  "tecla.dgDown": "Girar el direccional a la izquierda",
  "tecla.sound": "Sonido",
  "tecla.language": "Idioma",
  "tecla.credits": "Créditos",
  "tecla.keys": "Ver y cambiar las teclas",
  "tecla.pausa": "Parar el juego",
  // El interruptor de la calefacción del pitot. Ver `flight/pitot-helado.ts`.
  "tecla.pitotHeat": "Calefacción del pitot",
  "tecla.engine": "Arrancar o apagar el motor",
  "hud.engineOff": "Motor apagado",
  "hud.engineBusy": "Parate del todo y bajá el motor primero",
  "hud.engineOn": "¡Motor en marcha!",
  "credits.title": "Créditos",
  /*
   * Quién lo hace lo dice el pie de Oksigenia, al final de los créditos
   * (`ui/pie-de-oksigenia.ts`); aquí arriba queda la marca con la que sale.
   */
  "credits.madeBy": "Se publica bajo la marca Granja Óga.",
  /*
   * La firma común de los productos de Oksigenia, con su forma de la norma:
   * una coma y no un punto medio, que «A · B» es huella de hecho con IA (hq,
   * `shared/sitios-publicos.md`, cambiado el 29-11-2026).
   */
  "credits.firma": "Óga Veve, un producto de Oksigenia",
  "credits.sello": "Comprobá la seguridad de esta web",
  "credits.redes": "Oksigenia en las redes",
  "credits.red": "Oksigenia en {red}",
  "credits.educational":
    "Gratis y para siempre para todo uso sin ánimo de lucro, en cualquier país: sin registro y sin pagar nada.",
  // **Literal y sin resumir**: la licencia de Copernicus exige esta frase
  // exacta, y por eso no se traduce la parte legal.
  "credits.cancion": "La canción del simulador: «Luz verde», de Granja Óga.",
  "credits.cancionEnlace": "Escuchala en YouTube",
  "credits.terrain":
    "Relieve a partir de Copernicus DEM GLO-30. © DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved.",
  "credits.terrainEs":
    "Relieve de España a partir del MDT05 del PNOA-LiDAR © Instituto Geográfico Nacional de España, CC BY 4.0.",
  // La cita que piden las condiciones de Copernicus EMS. Ver CREDITOS.md.
  "credits.terrainEms":
    "El cono de Tajogaite, a partir del modelo de elevaciones de 2022 de la activación EMSN119. © European Union, Copernicus Emergency Management Service.",
  /*
   * **Y las cuatro que faltaban, que llevaban meses solo en CREDITOS.md.**
   *
   * Un fichero del repositorio no es «atribución visible»: quien juega no lo
   * abre nunca. Las cuatro fuentes de abajo se cargan en el juego de verdad y
   * las cuatro licencias piden que se diga **a quien lo usa**. Que estuvieran
   * anotadas y no enseñadas es el error más fácil de cometer aquí, porque por
   * dentro parece hecho.
   */
  // ODbL: pide avisar a quien usa los datos, no solo guardarlo escrito.
  "credits.osm":
    "Aeródromos, calles de rodaje, plataformas y ciudades a partir de datos de © colaboradores de OpenStreetMap, bajo licencia ODbL.",
  "credits.ortoEs":
    "Ortofoto de España: PNOA © Instituto Geográfico Nacional de España, CC BY 4.0, scne.es.",
  // La cadena que pide EOX, literal. Ver CREDITOS.md.
  "credits.ortoPy":
    "Ortofoto de Paraguay: EOxCloudless (cloudless.eox.at) de EOX IT Services GmbH — contiene datos Copernicus Sentinel modificados, 2020.",
  // La de WorldCover, literal: su CC BY la pide a quien usa la carta. Ver CREDITOS.md.
  "credits.carta":
    "Carta: relieve y fondo del mar de ETOPO 2022 (NOAA); cubierta del suelo © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium, CC BY 4.0; lluvia de CHELSA (CC0); declinación del WMM2025; letras Barlow (SIL OFL 1.1).",
  "credits.engine": "Modelo de vuelo: {model}",
  "credits.licence":
    "Código libre bajo Apache-2.0. Contenido, © Oksigenia SL.",
  "credits.dedication":
    "A Guillermo Ayala, del Parque Nacional del Teide, que lleva cuarenta años enseñando esa montaña a escolares. La regla que gobierna este juego es suya: seguridad, seguridad, seguridad — a partir de ahí, todo lo demás es aprendizaje.",
  "credits.close": "Cerrar",

  // ── El vuelo completo ──────────────────────────────────────────────────
  // Una frase por fase, y **todas en imperativo y en segunda persona**: quien
  // lee esto está haciendo algo, no consultando un manual. Cortas, porque se
  // leen de reojo y con las manos ocupadas.
  // La lámpara de la torre. El texto existe porque **un color solo no es
  // información**: quien no distinga el rojo del verde tiene que poder saberlo.
  /*
   * **Y la verde nombra la pista**, como la fraseología de verdad: «pista dos
   * cero, autorizado a despegar». Decía «podés entrar» sin decir por dónde, y
   * el número de la pista es lo que está pintado delante del morro mientras
   * se oye. Va con la matrícula, en el mismo hueco —«Zulu Papa Alfa, pista
   * dos cero»—: así cada idioma dice lo suyo detrás sin un hueco más que
   * llenar. Ver `pistaEnCastellano` y `luzDeTorre` en `game.ts`.
   */
  "torre.verde": "{indicativo}, autorizado a despegar",
  /*
   * **La torre habla como una torre, también en castellano.** Decía «esperá
   * acá», «podés volar a…» y «subí a…»: voseo de juego en boca de un
   * controlador. Lo que se oye aquí es la fraseología de verdad, la del Doc
   * 4444 de la OACI en español, que en Paraguay publica la DINAC (DINAC R
   * 4444, cap. 12) y en España el anexo V del Real Decreto 1180/2018; quien
   * cuenta en voz de casa qué ha dicho la torre es la instructora, en los
   * peldaños de abajo.
   *
   * La roja se enciende en el punto de espera, antes de la pista: «mantenga
   * fuera de pista (número)» —«hold short of runway»—, igual en las dos
   * fuentes (DINAC R 4444, 12.3.4.7 y 12.3.4.8; RD 1180/2018, 1.4.8 y 1.4.9).
   * El número lo pone `luzDeTorre` detrás, como pone el de la verde con la
   * matrícula: así cada idioma dice lo suyo sin un hueco más que llenar.
   */
  "torre.roja": "{indicativo}, mantenga fuera de pista",
  /*
   * **Y los destellos verdes de quien remonta** (H41i): la torre le deja
   * rodar la pista hacia atrás antes de despegar, «regreso por pista
   * (número)» —«backtrack runway (number)»—. Igual, letra por letra, en las
   * dos fuentes y en la edición en español del Doc 4444: DINAC R 4444,
   * 12.3.4.7 p, y RD 1180/2018, anexo V, 1.4.8 p. El número va detrás, como
   * en la roja; lo pone `luzDeTorre`. Ver `flight/luz-de-la-salida.ts`.
   */
  "torre.regreso": "{indicativo}, regreso por pista",
  /*
   * **Y los destellos de quien entra detrás del que aterriza** (H115): la
   * autorización condicional, en el orden del Doc 4444 —indicativo, condición,
   * autorización y la condición repetida—, con «alinee y espere» por «line up
   * and wait», y la pista en el hueco. Ver `torre.lineUpBehind` en
   * `audio/torre.ts` y `condicionalDetrasDe` en `flight/turno-de-pista.ts`.
   */
  "torre.detras": "{indicativo}, detrás del tránsito que aterriza, alinee y espere pista {pista}, detrás",
  /*
   * **Y a quien llega con la pista todavía ocupada** (H96): que siga, y el
   * permiso llega cuando la tenga libre. «Continúe aproximación [prepare
   * posible motor y al aire]» en el RD 1180/2018, anexo V, 1.4.16 d; «continue
   * approach» en el Doc 4444, 12.3.4.15 d.
   */
  "torre.continue": "{indicativo}, continúe aproximación",
  /* Y la verde a un avión **en el aire**, que en las señales de luz de verdad
     quiere decir otra cosa: autorizado para aterrizar. Con «para», que es
     como lo escriben las tres fuentes (Doc 4444 y DINAC R 4444, 12.3.4.16;
     RD 1180/2018, 1.4.17); «autorizado a» es el del despegue. Ver
     `luzDeTorre`. */
  "torre.aterrizar": "{indicativo}, autorizado para aterrizar",
  /*
   * Y la roja **en el aire**: la orden de irse al aire. Era la palabra de la
   * tarjeta, «¡Al aire!», dicha con la voz de la torre y sin grabar, así que
   * donde el navegador no tiene voz la orden de seguridad no sonaba. Ahora es
   * la de la fraseología: «ida al aire» (DINAC R 4444 y Doc 4444, 12.3.4.18).
   */
  "torre.alAire": "{indicativo}, ida al aire",
  /*
   * Y a quien se queda parado en la pista después de oír que había que
   * dejarla, la prisa: «acelere abandono de pista» —«expedite vacating»—, la
   * de la fraseología después del aterrizaje (RD 1180/2018, 1.4.21 c; las dos
   * salen del Doc 4444 en castellano). Una vez por toma, y solo con su
   * grabación. Ver `meterPrisaParaSalir` en `game.ts`.
   */
  "torre.acelereAbandono": "{indicativo}, acelere abandono de pista",
  /*
   * Y a quien aterrizó con la orden de irse al aire puesta, después de tocar:
   * que llame a la torre por teléfono al llegar, que es lo que se hace en
   * España y en la OACI (no hay frase del Doc 4444 para esto; en la FAA es el
   * aviso de Brasher). Ver `aterrizoContraLaOrden` en `game.ts`.
   */
  "torre.aterrizoSinPermiso":
    "{indicativo}, aterrizó sin autorización; llame a la torre por teléfono a su llegada",
  /*
   * Y a dónde se va, **antes de rodar**. En un vuelo a otro aeródromo lo
   * primero que da el control es la autorización con su límite —«cleared to
   * Tenerife Norte»—, y es lo que dice que ese vuelo va a alguna parte. En
   * castellano, «(indicativo) autorizado a» y el lugar (DINAC R 4444,
   * 12.3.2.1 b; RD 1180/2018, 1.2.1 b). `{destino}` es el nombre en radio del
   * campo: ver `lugar.*` más abajo y `audio/destino-dicho.ts`.
   */
  "torre.destino": "{indicativo}, autorizado a {destino}",
  /*
   * **La autorización de altitud, por escalones**: el control dice hasta
   * dónde subir. «Ascienda a (nivel)» en Paraguay (DINAC R 4444, 6.3.2.4.2 y
   * 12.3.1.2); por debajo de la altitud de transición en pies, con el millar
   * y la palabra MIL —«tres mil pies»—, y por encima en nivel de vuelo, cifra
   * a cifra —«nivel de vuelo uno uno cero»— (DINAC R 10, vol. II,
   * 5.2.1.4.1). `{altura}` va ya dicha así: ver `alturaEnCastellano` en
   * `flight/autorizacion-de-altitud.ts`.
   *
   * Los trozos `solo` son lo que se graba: una frase entera por millar en
   * pies, y el principio del nivel, al que siguen sus tres cifras.
   */
  "torre.subir": "{indicativo}, ascienda a {altura}",
  "torre.solo.subir": "ascienda a {n} mil pies",
  "torre.solo.subirNivel": "ascienda a nivel de vuelo",
  /*
   * ── Y la misma torre, en Canarias ──────────────────────────────────────
   *
   * **No es el acento: son las palabras.** El castellano del juego es
   * paraguayo y se vosea, y eso se queda; pero la torre no es el juego, es el
   * sitio, y en Tenerife nadie dice «podés». Grabar «podés entrar» con voz
   * canaria sería un canario imitando a un paraguayo.
   *
   * Quién habla así lo decide el indicativo OACI del aeródromo y no una lista
   * escrita a mano: todo lo que empieza por `GC` son las islas. Ver
   * `i18n/habla.ts`. «No sólo Tenerife y La Palma, si se ponen más
   * aeropuertos canarios también van.»
   *
   * Son claves aparte porque el pack de voz busca por clave: con la misma
   * clave, las dos torres sonarían con la voz que se hubiera cargado antes.
   */
  /*
   * ── **Lo que dice un AFIS**, que informa y no autoriza ──────────────────
   *
   * Donde contesta un AFIS —Pilar, Pedro Juan Caballero, Mariscal
   * Estigarribia, Concepción, La Gomera— no hay lámpara ni permiso: se dice
   * cómo está la pista y quién anda, y quien vuela decide. Van troceadas como
   * las de la lámpara, con la matrícula delante. Las dos «pista libre» se
   * dicen igual: la de final lleva otro nombre porque es la que se retira al
   * dejar la final. Ver `DICE_UN_AFIS` en `audio/torre.ts`.
   */
  "torre.afisLibre": "{indicativo}, pista libre",
  "torre.afisLibreEnFinal": "{indicativo}, pista libre",
  "torre.afisOcupada": "{indicativo}, pista ocupada",
  "torre.afisSinTrafico": "{indicativo}, sin tráfico conocido",
  "torre.afisTraficoAterriza": "{indicativo}, tráfico aterrizando",
  "torre.afisTraficoDespega": "{indicativo}, tráfico despegando",
  "torre.canario.afisLibre": "{indicativo}, pista libre",
  "torre.canario.afisLibreEnFinal": "{indicativo}, pista libre",
  "torre.canario.afisOcupada": "{indicativo}, pista ocupada",
  "torre.canario.afisSinTrafico": "{indicativo}, sin tráfico conocido",
  "torre.canario.afisTraficoAterriza": "{indicativo}, tráfico aterrizando",
  "torre.canario.afisTraficoDespega": "{indicativo}, tráfico despegando",
  "torre.canario.verde": "{indicativo}, autorizado a despegar",
  "torre.canario.roja": "{indicativo}, mantenga fuera de pista",
  "torre.canario.regreso": "{indicativo}, regreso por pista",
  // En España, «alinee y mantenga» y «tráfico». Ver `torre.detras`.
  "torre.canario.detras": "{indicativo}, detrás del tráfico que aterriza, alinee y mantenga pista {pista}, detrás",
  // RD 1180/2018, anexo V, 1.4.16 d. Ver `torre.continue`.
  "torre.canario.continue": "{indicativo}, continúe aproximación",
  "torre.canario.aterrizar": "{indicativo}, autorizado para aterrizar",
  // En España no es «ida al aire»: «motor y al aire» (RD 1180/2018, 1.4.19).
  "torre.canario.alAire": "{indicativo}, motor y al aire",
  "torre.canario.acelereAbandono": "{indicativo}, acelere abandono de pista",
  "torre.canario.aterrizoSinPermiso":
    "{indicativo}, aterrizó sin autorización; llame a la torre por teléfono a su llegada",
  "torre.canario.destino": "{indicativo}, autorizado a {destino}",
  /*
   * **La persona de tierra, por el cable del interfono**, al salir empujado del
   * puesto de contacto: al echar a andar el tractor, al parar y al soltar. Le
   * habla de ustedes a la cabina, que son dos, y por eso la frase es la misma en
   * Asunción y en las islas; cambia la voz, Celso o Airam. Solo en el peldaño
   * de cabina. Ver `hablaLaTierra` en `game.ts` y el ADR 0025.
   */
  "tierra.empujamos": "Cabina, tierra: empezamos a empujar. Ya pueden arrancar los motores.",
  "tierra.freno": "Pongan el freno de aparcamiento, por favor.",
  "tierra.suelto": "Desconecto. Miren mi señal a la izquierda.",
  "tierra.canario.empujamos": "Cabina, tierra: empezamos a empujar. Ya pueden arrancar los motores.",
  "tierra.canario.freno": "Pongan el freno de aparcamiento, por favor.",
  "tierra.canario.suelto": "Desconecto. Miren mi señal a la izquierda.",
  /*
   * **Y en España se sube con «suba»**, no con «ascienda»: es la palabra del
   * anexo V del RD 1180/2018 —«SUBA A (nivel)», 1.1.2—. Lo que cambia aquí
   * no es el acento, es el reglamento. Los niveles, cifra a cifra como en
   * todas partes (SERA.14035, al que remite el RCA en 10.5.2.1.3).
   */
  "torre.canario.subir": "{indicativo}, suba a {altura}",
  /*
   * **Y tu número en la fila de salida**, detrás de la roja: «número dos para
   * la salida». Es información de secuencia, no una autorización —se espera
   * igual a la verde—, y se da con su número como la secuencia del circuito,
   * «NUMBER … FOLLOW» (Doc 4444, 12.3.4.14 b; «NÚMERO… SIGA» en el RD
   * 1180/2018, 1.4.15 b). Va suelta, detrás de la lámpara, y solo con su
   * grabación: ver `decirLaFila` en `game.ts`.
   */
  "torre.numeroDos": "número dos para la salida",
  "torre.numeroTres": "número tres para la salida",
  "torre.canario.numeroDos": "número dos para la salida",
  "torre.canario.numeroTres": "número tres para la salida",
  /** Lo que dice el dibujo de la fila, para quien no lo ve. Ver `setLuzDeTorre` en `ui/hud.ts`. */
  "hud.filaDeSalida": "Número {numero} para la salida",
  "hud.esperaLaEstela": "Esperamos la estela del avión que salió",
  "torre.canario.solo.subir": "suba a {n} mil pies",
  "torre.canario.solo.subirNivel": "suba a nivel de vuelo",

  /*
   * ── **Cómo se nombra cada campo por radio** ─────────────────────────────
   *
   * El nombre del sitio, no el del aeropuerto entero con su ciudad: es lo que
   * dice un controlador en el límite de una autorización. Solo los que son
   * destino de alguna ruta, que son los únicos que la torre puede nombrar.
   * Cada uno se graba como pieza suelta con la voz de la torre que lo dice.
   */
  "lugar.pettirossi": "Asunción",
  "lugar.guarani": "Guaraní",
  "lugar.encarnacion": "Encarnación",
  "lugar.yvytu-rape": "Yvytu Rape",
  "lugar.concepcion": "Concepción",
  "lugar.pedro-juan": "Pedro Juan Caballero",
  "lugar.estigarribia": "Mariscal Estigarribia",
  "lugar.ayolas": "Ayolas",
  "lugar.pilar": "Pilar",
  "lugar.tenerife-norte": "Tenerife Norte",
  "lugar.tenerife-sur": "Tenerife Sur",
  "lugar.gran-canaria": "Gran Canaria",
  "lugar.lanzarote": "Lanzarote",
  "lugar.fuerteventura": "Fuerteventura",
  "lugar.la-palma": "La Palma",
  "lugar.el-hierro": "El Hierro",
  "lugar.la-gomera": "La Gomera",

  /*
   * ── La megafonía de cabina: la comandante Jazlyn ────────────────────────
   *
   * **Solo en los aviones que llevan pasaje.** Una avioneta de escuela no tiene
   * megafonía ni tiene a quién hablarle, y eso es parte de lo que enseña la
   * escalera de la flota: cambiar de avión cambia el oficio. Ver `megafonia.ts`.
   *
   * Son cortas a propósito. Un anuncio de verdad dura cuarenta segundos y eso
   * en un juego es una eternidad: se queda lo que suena a anuncio y se corta lo
   * que solo es trámite.
   *
   * Y le habla a cien personas por un altavoz, así que es la primera voz del
   * juego que **no** es cercana: eso la hace reconocible sin decir quién es.
   */
  "comandante.bienvenida":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo.",
  "comandante.crosscheck": "Tripulación, armar toboganes y verificación cruzada.",
  "comandante.despegue": "Tripulación, sentados para el despegue.",
  "comandante.crucero":
    "Ya estamos arriba. Pueden soltarse el cinturón, pero si están sentados, déjenselo puestito.",
  /*
   * Y la de los baches, que acompaña al cartel del cinturón cuando lo enciende
   * el aire. Tranquila y verdadera: el peligro de una turbulencia no es para
   * el avión, es para quien va suelto, y por eso se pide el cinturón. Ver
   * `hablarDeLosBaches` en `game.ts`.
   */
  "comandante.turbulencia":
    "Señores pasajeros, vamos a pasar por una zona con algo de movimiento. Es normal y el avión está hecho para esto. Por favor, vuelvan a su asiento y abróchense el cinturón.",
  /*
   * **Y si los baches siguen, otro nivel**, siempre pedido al control. Ver
   * `flight/nivel-tranquilo.ts`. Las dos cosas que pueden pasar, y las dos
   * con calma: arriba se va mejor, o se mueve en todas partes y es normal.
   */
  "comandante.nivelMasTranquilo":
    "Señores pasajeros, les habla la comandante. Por los baches le pedimos otro nivel a control, y subimos para ir más cómodos.",
  "comandante.bachesEnTodos":
    "Señores pasajeros, les habla la comandante. Probamos otras alturas con control, pero hay baches en todos los niveles. Es normal: sigan con el cinturón puesto.",
  /*
   * **Y la turbulencia, por su nombre y dicha de muchas maneras**, todas
   * normales, para que se aprenda que es normal: por grados, la que no se
   * veía venir, la segunda vez del vuelo, la de la tormenta, la que avisó
   * otro avión, y al pasar. Ninguna grita ni dice «peligro»; las de grado
   * fuerte se graban en calma. Cada una suena el día que tiene su grabación,
   * y hasta entonces la de arriba. Ver `audio/anuncio-de-turbulencia.ts`.
   */
  "comandante.turbulencia.ligera":
    "Señores pasajeros, les habla la comandante. Vamos a pasar por una zona de turbulencia ligera: unos baches suaves, como un camino de tierra. Es normal, y el avión está hecho para esto. Se encendió la señal del cinturón: vuelvan a su asiento y abróchenselo, por favor.",
  "comandante.turbulencia.moderada":
    "Señores pasajeros, les habla la comandante. Más adelante hay turbulencia moderada: el avión se va a mover bastante un rato. Es normal, y el avión está hecho para esto. La tripulación también se va a sentar. Vuelvan a su asiento, abróchense bien el cinturón y guarden lo que tengan en la mesita.",
  "comandante.turbulencia.fuerte":
    "Señores pasajeros, les habla la comandante. Más adelante hay turbulencia fuerte. La vamos a pasar con calma: el avión está hecho para esto y nosotros sabemos cómo llevarlo. Siéntense ya y abróchense el cinturón bien ajustado. La tripulación también se sienta. Les aviso cuando pase.",
  "comandante.turbulencia.ahora.ligera":
    "Señores pasajeros, estamos pasando por un poco de turbulencia. Es de la que no se ve en el radar: se llama turbulencia en aire claro, y es normal. Se encendió la señal: vuelvan a su asiento y abróchense el cinturón.",
  "comandante.turbulencia.ahora.moderada":
    "Señores pasajeros, les habla la comandante. Estamos pasando por turbulencia moderada que no se veía venir: no sale en el radar. Es normal y el avión está hecho para esto. Vuelvan a su asiento y abróchense bien el cinturón. La tripulación se sienta también.",
  "comandante.turbulencia.ahora.fuerte":
    "Señores pasajeros, les habla la comandante. Estamos pasando por turbulencia fuerte. Con calma: el avión está hecho para esto. Quédense sentados con el cinturón bien ajustado. Les aviso cuando pase.",
  "comandante.turbulencia.otraVez.ligera":
    "Señores pasajeros, nos toca otro poquito de turbulencia, como la de antes. Ya saben: a su asiento, cinturón puesto, y seguimos el viaje tranquilos.",
  "comandante.turbulencia.otraVez.moderada":
    "Señores pasajeros, otra vez viene turbulencia, esta vez un poco más movida. Igual que antes: todos sentados y con el cinturón bien puesto. La tripulación también se sienta.",
  "comandante.turbulencia.otraVez.fuerte":
    "Señores pasajeros, les habla otra vez la comandante. Viene un tramo de turbulencia fuerte. Lo pasamos con calma, como el anterior: siéntense ya, con el cinturón bien ajustado. Les aviso cuando pase.",
  "comandante.turbulencia.tormenta":
    "Señores pasajeros, les habla la comandante. Hoy hay tormentas en el camino. El radar nos muestra dónde están y las vamos a rodear, pero el aire va a estar movido casi todo el vuelo. La señal del cinturón se queda encendida: quédense sentados y con el cinturón puesto.",
  "comandante.turbulencia.pirep":
    "Señores pasajeros, les habla la comandante. Un avión que va adelante nos avisó por radio que más adelante hay turbulencia. Gracias a su aviso nos podemos preparar: vuelvan a su asiento y abróchense el cinturón. Los aviones nos ayudamos entre nosotros.",
  "comandante.turbulencia.paso":
    "Señores pasajeros, ya estamos tranquilos. Apagamos la señal del cinturón: pueden soltarse, pero si están sentados, déjenselo puestito.",
  "comandante.turbulencia.pasoBajando":
    "Señores pasajeros, ya pasamos la turbulencia. La señal del cinturón sigue encendida porque ya empezamos a bajar.",
  /*
   * **Y la moderada dicha a quien la oye.** Con el pasaje ya sentado —el
   * cartel puesto desde el despegue, o la bajada—, «sigan sentados» y no
   * «vuelvan a su asiento». Y en el avión sin tripulación de cabina, el JAZ
   * 60, sin nombrarla: decir que se sienta quien no va a bordo es enseñar algo
   * falso. Cada una suena con su grabación; hasta entonces, la de siempre. Ver
   * `clavesDelAnuncio` en `audio/anuncio-de-turbulencia.ts`.
   */
  "comandante.turbulencia.sentados.moderada":
    "Señores pasajeros, les habla la comandante. Más adelante hay turbulencia moderada: el avión se va a mover bastante un rato. Es normal, y el avión está hecho para esto. Sigan sentados, con el cinturón bien abrochado.",
  "comandante.turbulencia.moderada.sinTripulacion":
    "Señores pasajeros, les habla la comandante. Más adelante hay turbulencia moderada: el avión se va a mover bastante un rato. Es normal, y el avión está hecho para esto. Vuelvan a su asiento, abróchense bien el cinturón y guarden lo que tengan suelto.",
  "comandante.turbulencia.ahora.moderada.sinTripulacion":
    "Señores pasajeros, les habla la comandante. Estamos pasando por turbulencia moderada que no se veía venir: no sale en el radar. Es normal y el avión está hecho para esto. Vuelvan a su asiento y abróchense bien el cinturón.",
  "comandante.turbulencia.otraVez.moderada.sinTripulacion":
    "Señores pasajeros, otra vez viene turbulencia, esta vez un poco más movida. Igual que antes: todos sentados y con el cinturón bien puesto.",
  "comandante.cinturon.porque":
    "Un consejo de la comandante: aunque la señal del cinturón esté apagada, mientras estén sentados déjenselo puesto, flojito. A veces la turbulencia llega sin avisar, y el cinturón es lo que los deja quietitos en su asiento.",

  /*
   * ── **Y el plan, detrás de la bienvenida** ──────────────────────────────
   *
   * Lo que dice cualquier comandante antes de salir: cuánto dura el vuelo y a
   * qué altura se va. Van en trozos aparte porque cambian con cada ruta, y
   * cada trozo es una frase entera con su número dentro: `{n}` lo rellena
   * `scripts/frases-para-grabar.mjs` con el número en letras para grabarlo,
   * y el juego con cifras para leerlo. Ver `audio/partes-de-la-comandante.ts`.
   */
  "comandante.previsto.vuelo": "El vuelo va a durar unos {n} minutos.",
  "comandante.previsto.nivel": "Vamos a volar a {n} mil pies.",
  /*
   * **Y pasada la hora, en horas**, como lo dice una comandante de verdad:
   * nadie anuncia «unos noventa minutos». Escritas enteras porque no salen
   * de rellenar la plantilla. Ver `HORAS_QUE_SE_DICEN`.
   */
  "comandante.previsto.vuelo.h75": "El vuelo va a durar más o menos una hora y cuarto.",
  "comandante.previsto.vuelo.h90": "El vuelo va a durar más o menos una hora y media.",
  "comandante.previsto.vuelo.h105":
    "El vuelo va a durar más o menos una hora y cuarenta y cinco.",
  "comandante.previsto.vuelo.h120": "El vuelo va a durar más o menos dos horas.",

  /*
   * ── **El descenso, en su sitio y con lo que se cuenta** ─────────────────
   *
   * «Empezamos a bajar» sonaba al entrar en final, que es donde no lo dice
   * nadie. Va donde lo pone cualquier vuelo de línea —al empezar a bajar— y
   * con lo que dice cualquier comandante: hacia dónde, cuánto falta, qué
   * cielo y qué temperatura hay allí. Se monta con cuatro trozos: el de hacia
   * dónde, uno por destino como la bienvenida; los minutos; el cielo y los
   * grados, que salen del parte del destino. Ver `descensoPara`.
   */
  "comandante.descenso.hacia":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar.",
  "comandante.descenso.vuelta":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar para volver al aeropuerto.",
  "comandante.descenso.hacia.pettirossi":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia Asunción.",
  "comandante.descenso.hacia.guarani":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia Ciudad del Este.",
  "comandante.descenso.hacia.encarnacion":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia Encarnación.",
  "comandante.descenso.hacia.concepcion":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia Concepción.",
  "comandante.descenso.hacia.pedro-juan":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia Pedro Juan Caballero.",
  "comandante.descenso.hacia.estigarribia":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia Mariscal Estigarribia.",
  "comandante.descenso.hacia.ayolas":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia Ayolas.",
  "comandante.descenso.hacia.pilar":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia Pilar.",
  "comandante.descenso.hacia.yvytu-rape":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia Yvytu Rape, la pista de la Granja Óga.",
  "comandante.descenso.hacia.tenerife-norte":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia Tenerife Norte.",
  "comandante.descenso.hacia.tenerife-sur":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia Tenerife Sur.",
  "comandante.descenso.hacia.gran-canaria":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia Gran Canaria.",
  "comandante.descenso.hacia.lanzarote":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia Lanzarote.",
  "comandante.descenso.hacia.fuerteventura":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia Fuerteventura.",
  "comandante.descenso.hacia.la-palma":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia La Palma.",
  "comandante.descenso.hacia.el-hierro":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia El Hierro.",
  "comandante.descenso.hacia.la-gomera":
    "Señores pasajeros, les habla nuevamente la comandante. Empezamos a bajar hacia La Gomera.",
  "comandante.minutos": "Vamos a aterrizar en unos {n} minutos.",
  // Y lo mismo pasada la hora, si la bajada empieza tan lejos. Ver arriba.
  "comandante.minutos.h75": "Vamos a aterrizar en más o menos una hora y cuarto.",
  "comandante.minutos.h90": "Vamos a aterrizar en más o menos una hora y media.",
  "comandante.minutos.h105": "Vamos a aterrizar en más o menos una hora y cuarenta y cinco.",
  "comandante.minutos.h120": "Vamos a aterrizar en más o menos dos horas.",
  "comandante.cielo.despejado": "Allá el cielo está despejado.",
  "comandante.cielo.nubes": "Allá hay algunas nubes.",
  "comandante.cielo.nublado": "Allá está nublado.",
  "comandante.cielo.lluvia": "Allá está lloviendo.",
  /*
   * La tormenta se dice, porque es verdad y porque quien va sentado atrás
   * prefiere saberlo antes que descubrirlo con el primer bache. Y se dice
   * como se dice en una cabina: con lo que hay que hacer y sin drama. Las
   * voces avisan, no asustan.
   */
  "comandante.cielo.tormenta":
    "Allá hay tormenta, así que el avión se puede mover un poco: con el cinturón bien puesto, tranquilos.",
  "comandante.cielo.niebla": "Allá hay niebla.",
  "comandante.temperatura": "La temperatura es de {n} grados.",
  "comandante.temperaturaBajoCero": "La temperatura es de {n} grados bajo cero.",
  /*
   * Y ya en la aproximación, la orden a la tripulación de cabina: sentarse y
   * preparar la cabina. Por encima de la final, que en la final la palabra es
   * de la instructora. Ver `EN_APROXIMACION`.
   */
  "comandante.aproximacion": "Tripulación, prepararse para el aterrizaje.",
  /*
   * **Y sin tripulación de cabina, lo dice la comandante.** En el JAZ 60, de
   * diecinueve plazas, no viaja auxiliar: lo que en otro avión pide ella al
   * pasaje antes de aterrizar lo pide quien va en la cabina de mando, y se
   * cuenta por qué. Ver `SIN_LA_TRIPULACION` en `audio/megafonia.ts`.
   */
  "comandante.cinturones":
    "Señores pasajeros, nos preparamos para aterrizar: comprueben que tienen el cinturón bien abrochado. En este avión no viaja tripulación de cabina, así que eso se lo pido yo. Gracias.",
  /*
   * **Y la cabina sin aire**, con la frase de los procedimientos de verdad: la
   * comandante avisa a la tripulación de cabina —«atención, tripulación,
   * descenso de emergencia»— para que se siente y se ponga la máscara, y al
   * llegar abajo le dice que ya están a una altura segura. Al pasaje le habla
   * al llegar; las máscaras las cuenta la tripulación, y en el avión que no la
   * lleva, ella. Ver `flight/despresurizacion.ts`.
   */
  "comandante.descensoDeEmergencia": "Tripulación, descenso de emergencia.",
  "comandante.alturaSegura": "Tripulación, ya estamos a una altura segura.",
  "comandante.mascaras":
    "Señores pasajeros, les habla la comandante. Pónganse la máscara de oxígeno sobre la nariz y la boca: primero la suya, y después ayuden a los demás. Vamos a bajar rápido a una altura donde se respira bien.",
  "comandante.yaSeRespira":
    "Señores pasajeros, les habla la comandante. Ya estamos a una altura donde se respira bien: pueden quitarse la máscara. Vamos al aeropuerto más cercano. Gracias por la calma.",

  /*
   * ── **La tripulación de cabina** ────────────────────────────────────────
   *
   * Solo en los aviones que la llevan: del JAZ 90 para arriba. El JAZ 60, de
   * diecinueve plazas, vuela sin auxiliar, que es lo que dice la ley. Ver
   * `conTripulacion`.
   *
   * Le habla al pasaje de usted —«abróchense», «pongan»—, como cualquier
   * tripulación. Y con el acento del sitio, como la torre: en Paraguay dice
   * «derechito» y ofrece chipa; en Canarias, `tripulacion.canario.*`, dice
   * «recto» y llama plátano al plátano. Ver `audio/servicio-a-bordo.ts`.
   *
   * El servicio es **una plantilla y varios productos**, grabados enteros
   * con la misma voz: lo que cambia de un vuelo a otro es lo que se ofrece, y
   * nunca se repite seguido. Lo que se ofrece es de la granja e inventado; ni
   * una marca ajena.
   */
  "tripulacion.servicio.mango":
    "Señoras y señores, en unos minutos pasamos por el pasillo con el servicio a bordo: agua fresca, y fruta deshidratada de mango de la Granja Óga. ¡Que lo disfruten!",
  "tripulacion.servicio.pina":
    "Señoras y señores, en unos minutos pasamos por el pasillo con el servicio a bordo: agua fresca, y fruta deshidratada de piña de la Granja Óga. ¡Que lo disfruten!",
  "tripulacion.servicio.banana":
    "Señoras y señores, en unos minutos pasamos por el pasillo con el servicio a bordo: agua fresca, y fruta deshidratada de banana de la Granja Óga. ¡Que lo disfruten!",
  "tripulacion.servicio.mani":
    "Señoras y señores, en unos minutos pasamos por el pasillo con el servicio a bordo: agua fresca, y maní tostado de la Granja Óga. ¡Que lo disfruten!",
  "tripulacion.servicio.chipa":
    "Señoras y señores, en unos minutos pasamos por el pasillo con el servicio a bordo: agua fresca, y chipa de la Granja Óga. ¡Que lo disfruten!",
  "tripulacion.servicio.mbeju":
    "Señoras y señores, en unos minutos pasamos por el pasillo con el servicio a bordo: agua fresca, y mbejú de la Granja Óga. ¡Que lo disfruten!",
  "tripulacion.servicio.largo":
    "Y como el viaje es largo, también tenemos café y té calentitos.",
  "tripulacion.cinturones":
    "Señoras y señores, se encendió la señal de cinturones. Abróchense el cinturón, pongan el respaldo derechito y guarden la mesita, por favor. Muchas gracias.",
  /*
   * Y el servicio que se para por la turbulencia y sigue al pasar, detrás de
   * la comandante. Solo con su grabación. Ver `anunciarLaTurbulencia`.
   */
  "tripulacion.servicio.pausa":
    "Señoras y señores, por la turbulencia paramos un ratito el servicio y la tripulación se va a sentar. En cuanto se calme, seguimos.",
  "tripulacion.servicio.seguimos":
    "Ya se calmó: seguimos con el servicio. Muchas gracias por la paciencia.",
  "tripulacion.canario.servicio.mango":
    "Señoras y señores, en unos minutos pasamos por el pasillo con el servicio a bordo: agua, y mango deshidratado de la Granja Óga. ¡Que lo disfruten!",
  "tripulacion.canario.servicio.pina":
    "Señoras y señores, en unos minutos pasamos por el pasillo con el servicio a bordo: agua, y piña deshidratada de la Granja Óga. ¡Que lo disfruten!",
  "tripulacion.canario.servicio.banana":
    "Señoras y señores, en unos minutos pasamos por el pasillo con el servicio a bordo: agua, y plátano deshidratado de la Granja Óga. ¡Que lo disfruten!",
  "tripulacion.canario.servicio.mani":
    "Señoras y señores, en unos minutos pasamos por el pasillo con el servicio a bordo: agua, y manises tostados de la Granja Óga. ¡Que lo disfruten!",
  "tripulacion.canario.servicio.mango.paraguay":
    "Señoras y señores, en unos minutos pasamos por el pasillo con el servicio a bordo: agua, y mango deshidratado; un sabor de Paraguay, de la Granja Óga. ¡Que lo disfruten!",
  "tripulacion.canario.servicio.pina.paraguay":
    "Señoras y señores, en unos minutos pasamos por el pasillo con el servicio a bordo: agua, y piña deshidratada; un sabor de Paraguay, de la Granja Óga. ¡Que lo disfruten!",
  "tripulacion.canario.servicio.banana.paraguay":
    "Señoras y señores, en unos minutos pasamos por el pasillo con el servicio a bordo: agua, y plátano deshidratado; un sabor de Paraguay, de la Granja Óga. ¡Que lo disfruten!",
  "tripulacion.canario.servicio.mani.paraguay":
    "Señoras y señores, en unos minutos pasamos por el pasillo con el servicio a bordo: agua, y manises tostados; un sabor de Paraguay, de la Granja Óga. ¡Que lo disfruten!",
  "tripulacion.canario.servicio.largo":
    "Y como el viaje es largo, también tenemos café y té.",
  "tripulacion.canario.cinturones":
    "Señoras y señores, se ha encendido la señal de cinturones. Por favor, abróchense el cinturón, pongan el respaldo recto y recojan la mesita. Muchas gracias.",
  "tripulacion.canario.servicio.pausa":
    "Señoras y señores, debido a la turbulencia interrumpimos un momento el servicio y la tripulación va a tomar asiento. En cuanto mejore, continuamos.",
  "tripulacion.canario.servicio.seguimos":
    "Ya se ha calmado: continuamos con el servicio. Muchas gracias por su paciencia.",
  // Por el interfono a la cabina de mando, en el punto de espera (H206).
  "tripulacion.cabinaAsegurada": "Cabina asegurada para el despegue.",
  "tripulacion.canario.cabinaAsegurada": "Cabina asegurada para el despegue.",
  /*
   * **Las máscaras**, que caen solas: lo que dice cualquier tripulación, con
   * «primero la suya» dentro. Al pasaje, de usted. En Canarias, «mascarilla»,
   * que es como se llama allí.
   */
  "tripulacion.mascaras":
    "Señoras y señores: tiren de la máscara hacia ustedes, pónganla sobre la nariz y la boca y respiren normal. Primero la suya, y después ayuden a los demás. Vamos a bajar a una altura donde se respira bien.",
  "tripulacion.canario.mascaras":
    "Señoras y señores: tiren de la mascarilla hacia ustedes, colóquensela sobre la nariz y la boca y respiren con normalidad. Pónganse primero la suya y luego ayuden a quien lo necesite. Vamos a bajar a una altura donde se respira bien.",
  /*
   * **Y al dejar la pista, rodando a la terminal**, lo que dice cualquier
   * tripulación: bienvenidos, sentados y con el cinturón hasta que el avión
   * pare y se apague la señal, ya se puede usar el teléfono, cuidado con los
   * compartimentos y que no se olvide nada. Ver
   * `audio/anuncio-tras-la-toma.ts`, con las fuentes.
   *
   * Dos frases enteras: la bienvenida, una por campo —solo los campos donde
   * cabe un avión con tripulación de cabina—, y el resto, igual en todos y con
   * sus otras formas en `audio/variantes.ts`. La de reserva, con el hueco del
   * nombre, para un campo nuevo que todavía no tenga la suya.
   *
   * En Paraguay, «celulares» y «compartimientos»; en Canarias, «móviles» y
   * «compartimentos superiores», que es como se dice en cada sitio.
   */
  "tripulacion.bienvenidos": "Señoras y señores, bienvenidos a {campo}.",
  "tripulacion.bienvenidos.pettirossi": "Señoras y señores, bienvenidos a Asunción.",
  "tripulacion.bienvenidos.guarani": "Señoras y señores, bienvenidos a Ciudad del Este.",
  "tripulacion.bienvenidos.encarnacion": "Señoras y señores, bienvenidos a Encarnación.",
  "tripulacion.bienvenidos.pedro-juan":
    "Señoras y señores, bienvenidos a Pedro Juan Caballero.",
  "tripulacion.trasLaToma":
    "Les pedimos que sigan sentados, con el cinturón abrochado, hasta que el avión se detenga por completo y se apague la señal de cinturones. Ya pueden usar sus celulares. Tengan cuidado al abrir los compartimientos de arriba, porque el equipaje se pudo mover durante el vuelo. Muchas gracias.",
  "tripulacion.canario.bienvenidos": "Señoras y señores, bienvenidos a {campo}.",
  "tripulacion.canario.bienvenidos.tenerife-norte":
    "Señoras y señores, bienvenidos a Tenerife Norte.",
  "tripulacion.canario.bienvenidos.tenerife-sur":
    "Señoras y señores, bienvenidos a Tenerife Sur.",
  "tripulacion.canario.bienvenidos.gran-canaria":
    "Señoras y señores, bienvenidos a Gran Canaria.",
  "tripulacion.canario.bienvenidos.lanzarote": "Señoras y señores, bienvenidos a Lanzarote.",
  "tripulacion.canario.bienvenidos.fuerteventura":
    "Señoras y señores, bienvenidos a Fuerteventura.",
  "tripulacion.canario.bienvenidos.la-palma": "Señoras y señores, bienvenidos a La Palma.",
  "tripulacion.canario.bienvenidos.la-gomera": "Señoras y señores, bienvenidos a La Gomera.",
  "tripulacion.canario.bienvenidos.el-hierro": "Señoras y señores, bienvenidos a El Hierro.",
  "tripulacion.canario.trasLaToma":
    "Por favor, permanezcan sentados y con el cinturón abrochado hasta que el avión se detenga por completo y se apague la señal de cinturones. Ya pueden utilizar sus teléfonos móviles. Tengan cuidado al abrir los compartimentos superiores, porque el equipaje puede haberse movido durante el vuelo. Muchas gracias.",
  // Y lo que pone la tarjeta del servicio debajo de la botella, desde el
  // peldaño que lee. En Guyrami va solo el dibujo.
  "servicio.rotulo": "Servicio a bordo",

  /*
   * ── **Y la bienvenida dice a dónde se va** ──────────────────────────────
   *
   * Lo primero que cuenta una comandante de verdad, después de presentarse,
   * es el destino: es la frase que confirma a cada pasajero que se subió al
   * avión que era. La de arriba no lo decía, y el destino se elegía en el
   * hangar para que después nadie lo nombrara hasta aterrizar.
   *
   * Una grabación entera por destino, como las llegadas: el nombre del sitio
   * pegado con piezas en mitad de una frase de megafonía se nota. La de
   * arriba se queda de reserva para un destino nuevo que todavía no tenga la
   * suya. Y la vuelta al campo también se dice, porque volver al mismo sitio
   * es un plan y no la falta de uno. Ver `bienvenidaPara`.
   */
  "comandante.bienvenida.local":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo. Hoy damos una vuelta por los alrededores y volvemos acá mismo.",
  "comandante.bienvenida.pettirossi":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a Asunción.",
  "comandante.bienvenida.guarani":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a Ciudad del Este.",
  "comandante.bienvenida.encarnacion":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a Encarnación.",
  "comandante.bienvenida.concepcion":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a Concepción.",
  "comandante.bienvenida.pedro-juan":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a Pedro Juan Caballero.",
  "comandante.bienvenida.estigarribia":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a Mariscal Estigarribia.",
  "comandante.bienvenida.ayolas":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a Ayolas.",
  "comandante.bienvenida.pilar":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a Pilar.",
  "comandante.bienvenida.yvytu-rape":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a Yvytu Rape, la pista de la Granja Óga.",
  "comandante.bienvenida.tenerife-norte":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a Tenerife Norte.",
  "comandante.bienvenida.tenerife-sur":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a Tenerife Sur.",
  "comandante.bienvenida.gran-canaria":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a Gran Canaria.",
  "comandante.bienvenida.lanzarote":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a Lanzarote.",
  "comandante.bienvenida.fuerteventura":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a Fuerteventura.",
  "comandante.bienvenida.la-palma":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a La Palma.",
  "comandante.bienvenida.el-hierro":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a El Hierro.",
  "comandante.bienvenida.la-gomera":
    "Señores pasajeros, buenas, les habla la comandante Jazlyn. Bienvenidos a bordo de este vuelo a La Gomera.",

  /*
   * ── **Y la bienvenida, siempre distinta** ───────────────────────────────
   *
   * Las de arriba son la forma de siempre, y se quedan en la rueda. Éstas son
   * las otras: el saludo según la hora —desde la cabina, a los pasajeros, o a
   * los más chicos de a bordo—, con gracia, la frase del destino con un
   * detalle cierto del sitio, y el cierre. Se montan con el plan y el tiempo
   * de allá en la receta de siempre, y nunca sale la misma dos vuelos
   * seguidos. Cada una es una frase entera, para grabarla entera. Ver
   * `audio/bienvenidas.ts`.
   */
  "comandante.bienvenida.saludo.pasajeros.dias":
    "Buenos días, señores pasajeros. Les habla la comandante Jazlyn.",
  "comandante.bienvenida.saludo.pasajeros.tardes":
    "Buenas tardes, señores pasajeros. Les habla la comandante Jazlyn.",
  "comandante.bienvenida.saludo.pasajeros.noches":
    "Buenas noches, señores pasajeros. Les habla la comandante Jazlyn.",
  "comandante.bienvenida.saludo.cabina.dias":
    "Muy buenos días desde la cabina de mando: les saluda la comandante Jazlyn.",
  "comandante.bienvenida.saludo.cabina.tardes":
    "Muy buenas tardes desde la cabina de mando: les saluda la comandante Jazlyn.",
  "comandante.bienvenida.saludo.cabina.noches":
    "Muy buenas noches desde la cabina de mando: les saluda la comandante Jazlyn.",
  "comandante.bienvenida.saludo.chicos.dias":
    "Señoras y señores, y los más chicos de a bordo: ¡buenos días! Les habla la comandante Jazlyn.",
  "comandante.bienvenida.saludo.chicos.tardes":
    "Señoras y señores, y los más chicos de a bordo: ¡buenas tardes! Les habla la comandante Jazlyn.",
  "comandante.bienvenida.saludo.chicos.noches":
    "Señoras y señores, y los más chicos de a bordo: ¡buenas noches! Les habla la comandante Jazlyn.",
  "comandante.bienvenida.gracia.1":
    "Señores pasajeros, les habla la comandante Jazlyn, desde la oficina con la mejor vista de todo el avión.",
  "comandante.bienvenida.gracia.2":
    "Señores pasajeros, buenas: les habla la comandante Jazlyn. Ya revisamos todo, el avión está listo, y yo también.",
  "comandante.bienvenida.gracia.3":
    "Señores pasajeros, les habla la comandante Jazlyn. Tengo el trabajo más lindo del mundo, y hoy me toca llevarlos a ustedes.",
  "comandante.bienvenida.a.local":
    "Bienvenidos a bordo. Hoy damos una vuelta por los alrededores y volvemos acá mismo.",
  "comandante.bienvenida.a.pettirossi": "Bienvenidos a bordo de este vuelo a Asunción.",
  "comandante.bienvenida.a.guarani": "Bienvenidos a bordo de este vuelo a Ciudad del Este.",
  "comandante.bienvenida.a.encarnacion": "Bienvenidos a bordo de este vuelo a Encarnación.",
  "comandante.bienvenida.a.concepcion": "Bienvenidos a bordo de este vuelo a Concepción.",
  "comandante.bienvenida.a.pedro-juan":
    "Bienvenidos a bordo de este vuelo a Pedro Juan Caballero.",
  "comandante.bienvenida.a.estigarribia":
    "Bienvenidos a bordo de este vuelo a Mariscal Estigarribia.",
  "comandante.bienvenida.a.ayolas": "Bienvenidos a bordo de este vuelo a Ayolas.",
  "comandante.bienvenida.a.pilar": "Bienvenidos a bordo de este vuelo a Pilar.",
  "comandante.bienvenida.a.yvytu-rape":
    "Bienvenidos a bordo de este vuelo a Yvytu Rape, la pista de la Granja Óga.",
  "comandante.bienvenida.a.tenerife-norte": "Bienvenidos a bordo de este vuelo a Tenerife Norte.",
  "comandante.bienvenida.a.tenerife-sur": "Bienvenidos a bordo de este vuelo a Tenerife Sur.",
  "comandante.bienvenida.a.gran-canaria": "Bienvenidos a bordo de este vuelo a Gran Canaria.",
  "comandante.bienvenida.a.lanzarote": "Bienvenidos a bordo de este vuelo a Lanzarote.",
  "comandante.bienvenida.a.fuerteventura": "Bienvenidos a bordo de este vuelo a Fuerteventura.",
  "comandante.bienvenida.a.la-palma": "Bienvenidos a bordo de este vuelo a La Palma.",
  "comandante.bienvenida.a.el-hierro": "Bienvenidos a bordo de este vuelo a El Hierro.",
  "comandante.bienvenida.a.la-gomera": "Bienvenidos a bordo de este vuelo a La Gomera.",
  /*
   * Y con un detalle del sitio, **cierto y que se reconoce allí**: el río de
   * Asunción, la represa de Ayolas, los telescopios de La Palma, el silbo de
   * La Gomera. Uno solo y corto: es una bienvenida, no la llegada, que ya
   * cuenta lo suyo al aterrizar.
   */
  "comandante.bienvenida.detalle.local":
    "Bienvenidos a bordo. Hoy no vamos lejos: damos una vuelta para mirar todo desde arriba, y volvemos acá mismo.",
  "comandante.bienvenida.detalle.pettirossi":
    "Bienvenidos a bordo: hoy los llevamos a Asunción, la capital, a orillas del río Paraguay.",
  "comandante.bienvenida.detalle.guarani":
    "Bienvenidos a bordo: hoy los llevamos a Ciudad del Este, la segunda ciudad más grande del país.",
  "comandante.bienvenida.detalle.encarnacion":
    "Bienvenidos a bordo: hoy los llevamos a Encarnación, la capital de Itapúa, a orillas del Paraná.",
  "comandante.bienvenida.detalle.concepcion":
    "Bienvenidos a bordo: hoy los llevamos al norte, a Concepción, a orillas del río Paraguay.",
  "comandante.bienvenida.detalle.pedro-juan":
    "Bienvenidos a bordo: hoy los llevamos a Pedro Juan Caballero, en la frontera con Brasil.",
  "comandante.bienvenida.detalle.estigarribia":
    "Bienvenidos a bordo: hoy los llevamos a Mariscal Estigarribia, en pleno Chaco.",
  "comandante.bienvenida.detalle.ayolas":
    "Bienvenidos a bordo: hoy los llevamos a Ayolas, al lado de la represa de Yacyretá.",
  "comandante.bienvenida.detalle.pilar":
    "Bienvenidos a bordo: hoy los llevamos a Pilar, en el Ñeembucú, tierra de esteros.",
  "comandante.bienvenida.detalle.yvytu-rape":
    "Bienvenidos a bordo: hoy los llevamos a Yvytu Rape, la pista de pasto de la Granja Óga.",
  "comandante.bienvenida.detalle.tenerife-norte":
    "Bienvenidos a bordo: hoy los llevamos a Tenerife Norte, en La Laguna.",
  "comandante.bienvenida.detalle.tenerife-sur":
    "Bienvenidos a bordo: hoy los llevamos a Tenerife Sur, en la isla del Teide.",
  "comandante.bienvenida.detalle.gran-canaria":
    "Bienvenidos a bordo: hoy los llevamos a Gran Canaria, una isla casi redonda, con su cumbre en el medio.",
  "comandante.bienvenida.detalle.lanzarote":
    "Bienvenidos a bordo: hoy los llevamos a Lanzarote, la isla de los volcanes.",
  "comandante.bienvenida.detalle.fuerteventura":
    "Bienvenidos a bordo: hoy los llevamos a Fuerteventura, la isla más cerca de África.",
  "comandante.bienvenida.detalle.la-palma":
    "Bienvenidos a bordo: hoy los llevamos a La Palma, la isla de los telescopios.",
  "comandante.bienvenida.detalle.el-hierro":
    "Bienvenidos a bordo: hoy los llevamos a El Hierro, la isla que queda más al oeste de España.",
  "comandante.bienvenida.detalle.la-gomera":
    "Bienvenidos a bordo: hoy los llevamos a La Gomera, la isla donde se habla silbando.",
  "comandante.bienvenida.cierre.disfruten": "Relájense, pónganse cómodos y disfruten del vuelo.",
  "comandante.bienvenida.cierre.gracias":
    "Gracias por volar con nosotros, y que tengan un lindo viaje.",
  "comandante.bienvenida.cierre.acomodense": "Acomódense tranquilos, que en un ratito salimos.",

  /*
   * ── **Y lo que cuenta en un crucero largo** ─────────────────────────────
   *
   * El punto del vuelo con el último parte de allá, un saludo a los chicos y
   * chicas o a quien vuela por primera vez —sin nombres: a quien le toque—,
   * y una curiosidad verdadera. Poco y a su momento, según lo que dure el
   * tramo. Ver `audio/momentos-de-crucero.ts`.
   */
  "comandante.mitad.camino":
    "Señores pasajeros, les habla otra vez la comandante: ya vamos por la mitad del camino.",
  "comandante.mitad.viaje":
    "Señores pasajeros, les habla la comandante, para contarles cómo vamos: ya pasamos la mitad del viaje.",
  "comandante.mitad.parte": "Les paso el último parte del tiempo en destino.",
  "comandante.chicos.primeraVez":
    "Señores pasajeros, les habla la comandante. Un saludo especial para quien hoy vuela por primera vez: eso que se siente en la panza cuando el avión sube o baja es normal, y a todos nos pasó la primera vez.",
  "comandante.chicos.tripulacion":
    "Señores pasajeros, les habla la comandante. Un saludo grande a los chicos que viajan hoy: desde ahora son parte de la tripulación, y les toca vigilar el cielo por la ventanilla.",
  "comandante.chicos.aterrizar":
    "Señores pasajeros, les habla la comandante. Un saludo a los más chiquitos y a quien sube a un avión por primera vez: bienvenidos al cielo. Cuando bajemos, miren por la ventanilla cómo todo se va haciendo grande otra vez.",
  "comandante.curiosidad.alas":
    "Señores pasajeros, algo para los que van en la ventanilla: si miran el ala, la van a ver doblada un poquito hacia arriba. Es el aire que nos sostiene, empujándola. Está hecha para eso, así que tranquilos.",
  "comandante.curiosidad.rayas":
    "Señores pasajeros, un dato curioso de la comandante: las rayas blancas que dejan algunos aviones en el cielo son nubes. El vapor de agua que sale de los motores se congela con el frío, y queda dibujado ahí arriba.",
  "comandante.curiosidad.ventanilla":
    "Señores pasajeros, un secreto de las ventanillas: muchas tienen un agujerito chiquito abajo. No es una falla: así el vidrio de afuera hace toda la fuerza, y el de adentro no se empaña.",
  "comandante.curiosidad.ingles":
    "Señores pasajeros, un dato curioso de la comandante: el inglés es el idioma de la aviación. Un piloto de cualquier país puede hablar en inglés con la torre de cualquier aeropuerto internacional, y se entienden.",
  "comandante.curiosidad.llave":
    "Señores pasajeros, un secreto de la cabina: los aviones no tienen llave para arrancar, como los autos. Se arrancan con botones, siguiendo una lista, paso por paso.",
  "comandante.curiosidad.viento":
    "Señores pasajeros, ¿sabían que los aviones despegan y aterrizan de cara al viento? Con el viento de frente, el avión tiene que correr menos para que el aire lo levante, y le alcanza con menos pista.",

  /*
   * ── **Lo que se ve por la ventanilla** ──────────────────────────────────
   *
   * Lo que hace una comandante en un vuelo largo: señalar lo que se pasa por
   * debajo. Responde a una pega concreta —«durante los vuelos largos pueden
   * pasar cosas, entretener a la niña que vuela mucho rato»— y de paso enseña
   * geografía sin proponérselo, que es como se aprende.
   *
   * **Estas plantillas ya no se dicen**: eran para los nombres que traía
   * OpenStreetMap de cada escenario, y se quitaron con ellos. Lo que se dice
   * ahora está más abajo, en `ventanilla.*`, escrito a mano. `hito.unBarco` y
   * `hito.otroAvion` sí siguen: son el rótulo de la tarjeta de lo que se
   * mueve.
   *
   * Y el lado va en palabra y en flecha. La flecha es la que entiende quien
   * todavía no lee, y es la que va primero. Ver `hito()` en `ui/senal.ts`.
   */
  "hito.izquierda": "izquierda",
  "hito.derecha": "derecha",
  "hito.montana": "Miren por la ventanilla, a la {lado}: {nombre}, {altura} metros.",
  "hito.isla": "A la {lado} vamos dejando {nombre}.",
  "hito.ciudad": "Ahí abajo, a la {lado}, {nombre}.",

  /*
   * ── **Y lo mismo, pero dicho por la instructora** ───────────────────────
   *
   * Porque no todos los aviones llevan megafonía, y un Pykasu no tiene a
   * quién hablarle por un altavoz: la comandante solo existe donde hay pasaje
   * —ver `conPasaje`—. En una avioneta quien señala el paisaje es la
   * instructora, que está sentada al lado, y entonces no habla de usted a
   * cien personas: te habla **a vos**.
   *
   * Es la misma información y otro registro, y mezclarlos se nota: una
   * comandante que tutea suena a monitora y una monitora que dice «señores
   * pasajeros» suena a broma.
   */
  "hito.montana.vos": "Mirá por la ventanilla, a la {lado}: {nombre}, {altura} metros.",
  "hito.isla.vos": "A la {lado} vamos dejando {nombre}.",
  "hito.ciudad.vos": "Ahí abajo, a la {lado}, {nombre}.",
  /*
   * **Y lo que se mueve: un barco entre islas u otro avión**, solo en
   * Canarias. El barco no necesita frase propia: «Ahí abajo, a la derecha, un
   * barco» es la de los pueblos con otra cosa en el hueco, y así se dice con
   * lo que ya hay.
   *
   * El avión sí, y **solo la dice la instructora**. Señalar un avión que
   * cruza es lo que hace cualquier instructor al lado —mirar afuera es la
   * primera regla para no chocar con nadie—; una comandante no se lo anuncia
   * al pasaje, que solo sirve para asustar a quien va sentado atrás.
   */
  "hito.unBarco": "un barco",
  "hito.otroAvion": "otro avión",
  "hito.avion.vos": "Mirá, a la {lado}: otro avión.",
  /*
   * Y lo que se señala del cielo de noche, que se escribe en la tarjeta
   * desde el segundo peldaño. Lo que se dice va con las demás de la
   * ventanilla: `ventanilla.cruz-del-sur` y `ventanilla.polar`.
   */
  "hito.cruzDelSur": "Cruz del Sur",
  "hito.polar": "Estrella Polar",
  /*
   * **Lo que se ve de otro avión de noche**, escrito en su tarjeta desde el
   * tercer peldaño; en el segundo, «¡Mirá!». Es la regla de las luces de
   * navegación dicha desde el lado de quien las mira. Ver `queLucesSeLeVen`.
   */
  "luces.deFrente": "Verde a tu izquierda y roja a tu derecha: viene hacia vos",
  "luces.seAleja": "Solo la luz blanca: se está yendo",
  "luces.cruzaIzquierda": "Ves su luz roja: va hacia tu izquierda",
  "luces.cruzaDerecha": "Ves su luz verde: va hacia tu derecha",
  /*
   * ── **Lo que se ve por la ventanilla, contado a mano** ──────────────────
   *
   * Las plantillas de arriba —«Ahí abajo, a la {lado}, {nombre}»— ya no se
   * dicen: se oyeron como lo que eran, «muy robótica, sin emoción», y con
   * pueblos que ni se veían. Se quedan en el diccionario porque `gug.ts` las
   * tiene traducidas, y ese diccionario no se toca desde aquí.
   *
   * Lo que se dice ahora es esto: **una frase por sitio, escrita a mano**,
   * con algo que contar que se pueda recordar a los cuatro años, y grabada
   * entera con la voz de Jazlyn y con chispa. Delante va el lado, en frase
   * aparte y con dos formas, y la primera vez del vuelo, el saludo. Ver
   * `audio/ventanilla.ts` y `data/hitos/destacados.json`.
   *
   * **Todo lo que se cuenta es verdad**, y está comprobado: la cota del Teide,
   * los seis años de Timanfaya, el meridiano de El Hierro, la guerra que
   * terminó en Cerro Corá. Nada de «dicen que». Y cada una en su registro:
   * las de Canarias sin voseo ni paraguayismos, que la comandante habla allí
   * como se habla allí; las de Paraguay, en paraguayo. La comandante le habla
   * al pasaje de usted, así que en las suyas no hay voseo en ningún sitio.
   */
  "ventanilla.saludo": "Hola de nuevo, les habla la comandante.",
  "ventanilla.lado.izquierda": "Los que van del lado izquierdo, miren por la ventanilla.",
  "ventanilla.lado.derecha": "Los que van del lado derecho, miren por la ventanilla.",
  // Canarias.
  "ventanilla.teide":
    "Ese gigante es el Teide: tres mil setecientos quince metros, la montaña más alta de España. Y es un volcán: en invierno, hasta se pone un gorro de nieve.",
  "ventanilla.canadas":
    "A los pies del Teide está Las Cañadas: un cráter gigante, de más de diez kilómetros. Y esas rocas con formas raras son los Roques de García, talladas por el viento, la lluvia y el hielo.",
  "ventanilla.anaga":
    "Aquellas montañas verdes y arrugadas son Anaga, de lo más antiguo de Tenerife. Ahí se guarda la laurisilva, un bosque que hace millones de años cubría el sur de Europa.",
  "ventanilla.orotava":
    "Ese valle tan ancho que baja hasta el mar es el Valle de La Orotava. Se formó cuando un pedazo enorme de la isla se deslizó al océano, hace cientos de miles de años.",
  "ventanilla.gigantes":
    "Esa pared de roca que cae al mar son los Acantilados de Los Gigantes: cientos de metros cortados a pico sobre el agua. Por algo les pusieron ese nombre.",
  "ventanilla.garajonay":
    "Esa isla redondita es La Gomera, y lo verde de arriba es el Garajonay: un bosque tan húmedo que bebe agua de las nubes. Es Patrimonio de la Humanidad.",
  "ventanilla.taburiente":
    "Aquella es La Palma, la isla bonita. Arriba, en el borde de la Caldera de Taburiente, está el Roque de los Muchachos, lleno de telescopios para mirar las estrellas.",
  "ventanilla.tajogaite":
    "Esa montaña oscura es el Tajogaite, el volcán más joven de Canarias: nació en dos mil veintiuno y estuvo casi tres meses echando lava.",
  "ventanilla.hierro":
    "Aquella es El Hierro, la más pequeña de las siete islas grandes. Durante siglos, por ahí pasaba el meridiano cero: desde ahí se medía el mundo.",
  "ventanilla.nieves":
    "En lo alto de Gran Canaria está el Pico de las Nieves, casi dos mil metros. Hace siglos guardaban ahí la nieve del invierno en pozos, para tener hielo en verano.",
  "ventanilla.las-palmas":
    "Esa ciudad junto al mar es Las Palmas de Gran Canaria, la más grande de Canarias. Tiene una playa en plena ciudad, Las Canteras, con una barrera de roca que la protege de las olas.",
  "ventanilla.maspalomas":
    "Eso dorado junto al mar son las Dunas de Maspalomas: un pequeño desierto de arena que el viento va moviendo, poco a poco.",
  "ventanilla.fuerteventura":
    "Esa isla tan larga es Fuerteventura, la más antigua de Canarias: unos veinte millones de años. Tanto tiempo de viento y lluvia la dejaron así de llana, con playas enormes.",
  "ventanilla.lobos":
    "Ese islote es Lobos: se llama así por los lobos marinos, unas focas que vivían ahí. Y enfrente, las dunas blancas de Corralejo, en Fuerteventura.",
  "ventanilla.timanfaya":
    "Esas montañas rojas y negras son Timanfaya, en Lanzarote. Hace unos trescientos años, sus volcanes estuvieron seis años seguidos echando fuego, y el suelo todavía está calentito.",
  "ventanilla.barco":
    "Allá abajo va un barco, de una isla a otra: fíjense en la estela blanca que deja en el mar.",
  // Paraguay.
  "ventanilla.rio-paraguay":
    "Ese río ancho que brilla allá abajo es el río Paraguay, el que le da nombre al país. Lo parte en dos: de un lado la Región Oriental, y del otro, el Chaco.",
  "ventanilla.asuncion":
    "Esa ciudad grande a la orilla del río es Asunción, nuestra capital. La fundaron en mil quinientos treinta y siete, y le dicen Madre de Ciudades, porque de ahí salieron los que fundaron muchas otras.",
  "ventanilla.ypacarai":
    "Ese lago es el Ypacaraí, el de la canción Recuerdos de Ypacaraí, que se canta en muchísimos países del mundo.",
  "ventanilla.ypoa":
    "Aquella agua grande es el lago Ypoá, el más grande del Paraguay, rodeado de esteros llenos de aves.",
  "ventanilla.rio-parana":
    "Ese río enorme es el Paraná, el segundo más largo de Sudamérica: solamente el Amazonas le gana.",
  "ventanilla.yacyreta":
    "Aquella raya larga sobre el Paraná es la represa de Yacyretá, que compartimos con Argentina: con la fuerza del río hace luz para millones de casas.",
  "ventanilla.itaipu":
    "Allá está Itaipú, la represa que compartimos con Brasil: una de las que más energía producen en el mundo entero.",
  "ventanilla.iguazu":
    "Allá, entre Argentina y Brasil, están las Cataratas del Iguazú: casi trescientos saltos de agua. Con suerte se ve la nube de agua que levantan.",
  "ventanilla.triple-frontera":
    "Ahí, donde el Iguazú se junta con el Paraná, se tocan tres países: Paraguay, Argentina y Brasil. Le dicen la Triple Frontera.",
  "ventanilla.cerro-cora":
    "Esos cerros son Cerro Corá, un parque nacional. Ahí terminó, en mil ochocientos setenta, la guerra más grande de nuestra historia.",
  "ventanilla.chaco":
    "Eso de abajo es el Chaco: más de la mitad del país, pero con muy poca gente. Un monte inmenso donde viven yaguaretés, tatús y osos hormigueros.",
  "ventanilla.encarnacion":
    "Esa es Encarnación, la Perla del Sur, a orillas del Paraná. En verano tiene playas de río y el carnaval más famoso del país.",
  "ventanilla.trinidad":
    "Ahí están las ruinas de Trinidad, una misión jesuítica del siglo dieciocho. Es Patrimonio de la Humanidad, junto con la de Jesús, que está cerquita.",
  /*
   * El Ybytyruzú, que es lo único que se ve en una hora de Asunción a Ciudad
   * del Este o de Encarnación a Asunción: lo demás queda en la cabina estéril
   * de los dos campos. La cota, la de su cumbre.
   */
  "ventanilla.tres-kandu":
    "Esos cerros son el Ybytyruzú, y el más alto es el Tres Kandú: ochocientos cuarenta y dos metros, el punto más alto del Paraguay.",
  /*
   * **Y las dos estrellas que se enseñan de noche.** La Cruz solo se señala en
   * Paraguay y la Polar solo en Canarias —desde Paraguay está bajo el
   * horizonte toda la noche—, así que cada una va en el registro de su sitio:
   * la Cruz en paraguayo y la Polar sin voseo ni paraguayismos, como las de
   * Canarias. Las cuentas están comprobadas contra PyEphem: el palo de Gácrux
   * a Ácrux prolongado cuatro veces y media cae a menos de tres grados del
   * polo sur del cielo, y la Polar está a la altura de la latitud con menos de
   * un grado de diferencia. Ver `world/cielo-de-noche.test.ts`.
   */
  "ventanilla.cruz-del-sur":
    "Y ahora, miren el cielo: esas cuatro estrellas en cruz son la Cruz del Sur. Si alargan el palo largo unas cuatro veces y media, llegan justo al sur. ¡Así se orientaban los navegantes, mucho antes del GPS!",
  "ventanilla.polar":
    "Miren hacia el norte: esa estrella sola, ni muy alta ni muy baja, es la Estrella Polar. No es la más brillante, pero es la más útil: casi no se mueve en toda la noche y marca el norte. Y está tan alta como lejos estamos del ecuador: aquí, unos veintiocho grados.",
  /*
   * ── **Y detrás, su historia** ───────────────────────────────────────────
   *
   * Lo que se ve dice qué es; esto cuenta algo de ello que no se ve desde
   * arriba: quién vivía allí, qué pasó, por qué se llama así. Va justo
   * detrás de la frase del sitio, en su propia frase y con la misma voz —ver
   * `laHistoria` en `audio/ventanilla.ts`—, y solo para lo que se acaba de
   * señalar, que es lo que se tiene delante de los ojos.
   *
   * **Cada hecho tiene su fuente**, apuntada en `docs/historias/fuentes.md`:
   * la página de la UNESCO, del IAC o del MITECO, la Wikipedia con lo que
   * cita, o los libros —los Comentarios de Cabeza de Vaca, el viaje de
   * Schmidl, Pigafetta, Acosta—. Contado con nuestras palabras: ninguna frase
   * copiada. Y contado para quien tiene cuatro años y para quien tiene
   * catorce: sin la violencia de la conquista, sin accidentes y sin
   * estereotipos de los guaraníes ni de los antiguos canarios, que salen como
   * lo que eran: los que sembraban, los que sacaban agua de la niebla.
   *
   * Las de Canarias sin voseo ni paraguayismos, y las de Paraguay en
   * paraguayo; todas de usted, como lo demás de la comandante.
   */
  // Canarias.
  "ventanilla.historia.teide":
    "Y algo que no se ve: medido desde el fondo del mar, el Teide tiene unos siete mil quinientos metros. Es el tercer volcán más alto del mundo, después de dos de Hawái.",
  "ventanilla.historia.canadas":
    "En primavera, Las Cañadas se llenan de tajinastes rojos: torres de flores que pueden ser más altas que una persona, y que solo crecen en Canarias. Y entre las piedras, más arriba, vive la violeta del Teide.",
  "ventanilla.historia.anaga":
    "Anaga es Reserva de la Biosfera desde dos mil quince: es uno de los lugares de Europa con más plantas y animales que no viven en ninguna otra parte del mundo.",
  "ventanilla.historia.orotava":
    "En mil setecientos noventa y nueve pasó por este valle el sabio Alexander von Humboldt. Subió al Teide y se fijó en que las plantas cambian con la altura, como si la montaña tuviera pisos.",
  "ventanilla.historia.gigantes":
    "En el mar de enfrente viven todo el año los calderones, unos parientes grandes y oscuros de los delfines. Hay muy pocos sitios en el mundo donde se queden a vivir así.",
  "ventanilla.historia.garajonay":
    "Y en La Gomera se puede hablar silbando: es el silbo gomero, que cruza los barrancos de un lado a otro y se oye a kilómetros. Los niños de la isla lo aprenden en la escuela.",
  "ventanilla.historia.taburiente":
    "Para que esos telescopios vean bien, La Palma tiene una ley que cuida el cielo: las farolas alumbran hacia el suelo y no hacia arriba. Por eso allí, de noche, se ven tantísimas estrellas.",
  "ventanilla.historia.tajogaite":
    "Cuando la lava llegó al mar, la isla creció: nacieron dos trozos de tierra nueva junto a la costa, las fajanas del Tajogaite. Son más jóvenes que muchos de los niños que van a bordo.",
  "ventanilla.historia.hierro":
    "Los antiguos herreños, los bimbaches, bebían el agua de un árbol, el Garoé: sus hojas atrapaban la niebla y el agua caía gota a gota. Hasta los marineros de Magallanes oyeron hablar de él, en mil quinientos diecinueve.",
  "ventanilla.historia.nieves":
    "El centro de la isla es Patrimonio de la Humanidad. Allí, en Risco Caído, los antiguos canarios tallaron una cueva en la que el sol entra por un agujero, y su luz va cambiando de sitio en la pared con las estaciones.",
  "ventanilla.historia.las-palmas":
    "En mil cuatrocientos noventa y dos, camino de América, Cristóbal Colón paró en Gran Canaria para ponerle un timón nuevo a la Pinta, uno de sus tres barcos.",
  "ventanilla.historia.timanfaya":
    "Allí el suelo sigue tan caliente que, si echan agua en un agujero, sale disparada hacia arriba como un géiser. Y en el restaurante de la montaña asan la comida con el calor del volcán.",
  // Paraguay.
  "ventanilla.historia.rio-paraguay":
    "Fíjense en las curvas del río y en las lagunas con forma de herradura que tiene al lado: son curvas viejas. El agua se come la orilla de afuera de cada curva, hasta que un día el río corta camino y la curva se queda sola.",
  "ventanilla.historia.asuncion":
    "Cuando llegaron los primeros barcos europeos, hace casi quinientos años, los guaraníes de esta zona ya sembraban maíz, mandioca, batata y maní. Uno de aquellos viajeros escribió que en cuatro años no había comido un pan tan bueno.",
  "ventanilla.historia.ypacarai":
    "La música de esa canción la compuso un paraguayo, Demetrio Ortiz. Y la letra la escribió una poeta argentina, Zulema de Mirkin, sin haber visto nunca el lago: se inspiró en la guitarra de él.",
  "ventanilla.historia.ypoa":
    "En el Ypoá hay islas que flotan: colchones de plantas tan gruesos que hasta crecen arbolitos encima. Con los años, algunas se van pegando a la tierra firme.",
  "ventanilla.historia.yacyreta":
    "Yacyretá, en guaraní, quiere decir tierra de la luna: yasy es la luna. Así se llamaba una isla del río, y de ella tomó el nombre la represa.",
  "ventanilla.historia.itaipu":
    "Itaipú, en guaraní, quiere decir piedra que suena: así se llamaba una isla del río, cerca de donde se levantó la represa. Su primera turbina empezó a girar en mil novecientos ochenta y cuatro.",
  "ventanilla.historia.iguazu":
    "Iguazú, en guaraní, quiere decir agua grande. En mil quinientos cuarenta y dos llegó hasta ahí Álvar Núñez Cabeza de Vaca, camino de Asunción, y tuvo que cargar sus canoas a pie para rodear las cataratas.",
  "ventanilla.historia.triple-frontera":
    "En cada orilla hay un hito pintado con los colores de su bandera: celeste y blanco en Argentina, verde y amarillo en Brasil, y rojo, blanco y azul en Paraguay.",
  "ventanilla.historia.cerro-cora":
    "En los montes de Cerro Corá todavía vive el mboreví, el tapir: el animal de tierra más grande de Sudamérica, con una trompita en la nariz.",
  "ventanilla.historia.chaco":
    "En el Chaco crece el samuhú, el palo borracho: un árbol de tronco gordo como una botella, que guarda agua para los meses secos.",
  "ventanilla.historia.encarnacion":
    "Encarnación nació en mil seiscientos quince como un pueblo de las misiones, fundado por Roque González de Santa Cruz, un sacerdote nacido en Asunción. Hoy lleva su nombre el puente que la une con Posadas, en Argentina.",
  "ventanilla.historia.trinidad":
    "Dentro de su iglesia hay ángeles tallados en piedra que tocan música: arpa, órgano, trompetas y flauta. Llevan ahí más de doscientos cincuenta años.",
  "ventanilla.historia.cruz-del-sur":
    "Hace más de cuatrocientos años, el padre José de Acosta escribió que a estas cuatro estrellas las llamaban el Crucero, y que los marineros, con la del pie de la cruz, medían qué tan al sur estaban.",
  /*
   * **Y la ilustración que sale mientras se cuenta**, su texto alternativo:
   * corto y diciendo lo que se ve en el dibujo. El dibujo se entiende sin él;
   * es para quien no lo ve. La clave dice «foto» porque las primeras lo eran.
   * Ver `ui/ilustraciones-de-las-historias.ts`.
   */
  "historia.foto.teide": "El Teide en corte, con la parte que queda debajo del mar",
  "historia.foto.canadas": "Tajinastes rojos más altos que una persona, delante del Teide",
  "historia.foto.anaga": "La laurisilva de Anaga con una paloma, un mosquitero y un caracol",
  "historia.foto.orotava": "Humboldt dibujando los pisos de plantas del Teide",
  "historia.foto.gigantes": "Una familia de calderones nadando frente a los acantilados",
  "historia.foto.garajonay": "Un hombre silba en el barranco y un niño lo escucha del otro lado",
  "historia.foto.taburiente": "Telescopios bajo las estrellas y faroles que alumbran solo el suelo",
  "historia.foto.tajogaite": "La tierra nueva de lava negra del Tajogaite, entrando en el mar",
  "historia.foto.hierro": "El Garoé atrapa la niebla y su agua cae gota a gota en las pozas",
  "historia.foto.nieves": "Un rayo de sol entra por el techo de la cueva de Risco Caído",
  "historia.foto.las-palmas": "Carpinteros poniéndole un timón nuevo a la Pinta",
  "historia.foto.timanfaya": "Un chorro de vapor sale del suelo y la comida se asa con el volcán",
  "historia.foto.rio-paraguay": "El río Paraguay con sus curvas y sus lagunas en forma de herradura",
  "historia.foto.asuncion": "Un pueblo guaraní cosechando maíz, mandioca, batata y maní",
  "historia.foto.ypacarai": "Un guitarrista toca y una poeta se imagina el lago Ypacaraí",
  "historia.foto.ypoa": "Una isla flotante del Ypoá, con sus raíces colgando bajo el agua",
  "historia.foto.yacyreta": "La luna llena sobre una isla del río Paraná, de noche",
  "historia.foto.itaipu": "El agua golpeando las piedras del río, con la represa de Itaipú detrás",
  "historia.foto.iguazu": "Gente cargando canoas a pie para rodear las cataratas del Iguazú",
  "historia.foto.triple-frontera": "Los tres hitos de la Triple Frontera, con los colores de cada país",
  "historia.foto.cerro-cora": "Un mboreví, el tapir, con su cría junto a un arroyo",
  "historia.foto.chaco": "Un samuhú con su tronco de botella, un ñandú y un tatú",
  "historia.foto.encarnacion": "La orilla de Encarnación en 1615 y hoy, con el puente a Posadas",
  "historia.foto.trinidad": "Ángeles músicos tallados en la piedra roja de Trinidad",
  "historia.foto.cruz-del-sur": "Un marinero mide la Cruz del Sur con su ballestilla",
  /*
   * **Las ilustraciones**, su texto alternativo: lo que se ve, corto, para
   * quien no lo ve. Y de Ara, nada que diga si es niño o niña. Ver
   * `ui/ilustraciones.ts`.
   */
  "ilustracion.pasaje-embarque": "La cabina todavía vacía: las familias con criaturas suben primero",
  "ilustracion.pasaje-lleno": "La cabina llena, cada quien en su asiento, y Ara en la ventanilla",
  "ilustracion.pasaje-tripulante": "La tripulante le habla a Ara al lado de su asiento",
  "ilustracion.pasaje-ara-ventanilla": "Ara, con la cara contra el cristal, mirando el ala y el motor",
  "ilustracion.pasaje-comandante": "La comandante Jazlyn en su cabina, por encima de las nubes",
  "ilustracion.ara-durmiendo": "Ara duerme en la ventanilla, con la manta y el cinturón por encima",
  "ilustracion.ara-sonando": "Ara sueña, sonriendo, con un avión que vuela sobre las islas",
  "ilustracion.fuera-jaz-20": "El JAZ 20 volando sobre el río y el monte",
  "ilustracion.fuera-jaz-25": "El JAZ 25 pasando bajito sobre un cultivo",
  "ilustracion.fuera-jaz-40": "El JAZ 40 volando sobre un lago entre cerros",
  "ilustracion.fuera-jaz-60": "El JAZ 60 volando sobre los esteros",
  "ilustracion.fuera-jaz-50": "El JAZ 50 despega de la pista de pasto de la granja",
  "ilustracion.fuera-jaz-90": "El JAZ 90 volando por encima de las nubes",
  "ilustracion.fuera-jaz-120": "El JAZ 120, con sus cuatro motores, por encima de las nubes",
  "ilustracion.fuera-jaz-110": "El JAZ 110 Tijereta, de perfil, con sus dos motores bajo las alas",
  "ilustracion.fuera-super-puma": "El JAZ 70 volando junto al faro de Teno, en Tenerife",
  "ilustracion.cabina-super-puma": "Jazlyn pilota el JAZ 70; abajo, el mar y la lancha del rescate",
  "ilustracion.cabina-jaz-20": "Jazlyn a los mandos del JAZ 20, en el asiento de la izquierda",
  "ilustracion.cabina-jaz-25": "Jazlyn a los mandos del JAZ 25, el biplano de una plaza",
  "ilustracion.cabina-jaz-40": "Jazlyn a los mandos del JAZ 40, con un motor en cada ala",
  "ilustracion.cabina-jaz-60": "Jazlyn a los mandos del JAZ 60, con sus pantallas",
  "ilustracion.cabina-jaz-50": "Jazlyn a los mandos del JAZ 50, con las palancas en el techo",
  "ilustracion.cabina-jaz-90": "Jazlyn a los mandos del JAZ 90, con el Teide delante",
  "ilustracion.cabina-jaz-120": "Jazlyn a los mandos del JAZ 120, de noche y con la Cruz del Sur",
  "ilustracion.cabina-jaz-110": "La cabina del JAZ 110 de noche, con dos pasillos y pasajeros de espaldas",
  "ilustracion.retrato-jazlyn": "Jazlyn, con su gorra de comandante y sus gafas de sol",
  // Los esquemas de lo que se explica en el vuelo de pasaje, y la torre de «Luz verde» (punto 311).
  "ilustracion.mascara": "El papá se pone su máscara primero y después ayuda a la criatura",
  "ilustracion.nube": "Una nube con lupa: gotitas de agua abajo y cristalitos de hielo arriba",
  "ilustracion.ala": "El ala de costado: el aire la rodea y sale empujado hacia abajo",
  "ilustracion.motor": "El motor por adentro: casi todo el aire lo empuja el ventilador por afuera",
  "ilustracion.frio": "Escarcha en el cristal de afuera; adentro, aire calentito y una taza humeante",
  "ilustracion.oido": "Ara bosteza, y el aire sube por dentro hasta el oído y lo destapa",
  "ilustracion.alto": "El avión, más alto que el Teide, vuela por encima del mar de nubes",
  "ilustracion.meneo": "El avión dentro de la nube, con el aire que sube y baja a su alrededor",
  "ilustracion.chaleco": "El chaleco se pone en el asiento y se infla afuera, ya en el agua",
  "ilustracion.maletero": "Un señor sube su maleta al compartimento de arriba",
  "ilustracion.torre-radio": "En la torre, el controlador habla por radio con el avión que llega",
  "ilustracion.mazo": "La ladera de Mazo por la ventanilla: bancales, casitas y caminos que suben",

  /*
   * **Y lo mismo, dicho por la instructora en la avioneta**: de vos, más
   * corto y a quien tiene al lado. Es la misma información en otro registro,
   * como las plantillas de arriba, y con su propia grabación en su voz.
   */
  "ventanilla.vos.lado.izquierda": "Mirá por la ventanilla, a tu izquierda.",
  "ventanilla.vos.lado.derecha": "Mirá por la ventanilla, a tu derecha.",
  "ventanilla.vos.teide":
    "¿Ves esa montaña enorme? Es el Teide, la más alta de toda España. ¡Y es un volcán!",
  "ventanilla.vos.canadas":
    "Mirá abajo, al pie del Teide: eso es Las Cañadas, un cráter gigante. Y esas rocas raras son los Roques de García.",
  "ventanilla.vos.anaga":
    "Esas montañas verdes y arrugadas son Anaga. Ahí crece la laurisilva, un bosque que ya existía hace millones de años.",
  "ventanilla.vos.orotava":
    "Ese valle que baja al mar es La Orotava. Se formó cuando un pedazo gigante de la isla se fue al mar.",
  "ventanilla.vos.gigantes":
    "Mirá esos acantilados: son Los Gigantes. Paredes de roca que caen derechito al mar.",
  "ventanilla.vos.garajonay":
    "Esa isla es La Gomera. Lo verde de arriba es el Garajonay, un bosque que toma agua de las nubes.",
  "ventanilla.vos.taburiente":
    "Esa es La Palma. Arriba de todo, en el Roque de los Muchachos, hay telescopios gigantes para mirar las estrellas.",
  "ventanilla.vos.tajogaite":
    "¿Ves esa montaña negra? Es el Tajogaite, un volcán que nació en dos mil veintiuno. ¡Estuvo casi tres meses echando lava!",
  "ventanilla.vos.hierro":
    "Esa es El Hierro, la más chiquita de las siete islas grandes. Hace mucho, el mundo se medía desde ahí.",
  "ventanilla.vos.nieves":
    "Arriba de Gran Canaria está el Pico de las Nieves. Antes guardaban nieve ahí, en pozos, para tener hielo en verano.",
  "ventanilla.vos.las-palmas":
    "Esa es Las Palmas de Gran Canaria, la ciudad más grande de las islas. ¡Tiene la playa en medio de la ciudad!",
  "ventanilla.vos.maspalomas":
    "¿Ves eso dorado? Son las dunas de Maspalomas: un desierto chiquito al lado del mar.",
  "ventanilla.vos.fuerteventura":
    "Esa isla larga es Fuerteventura, la más viejita de todas las Canarias. ¡Tiene unos veinte millones de años!",
  "ventanilla.vos.lobos":
    "Ese islote es Lobos. Se llama así por las focas que vivían ahí: los lobos marinos.",
  "ventanilla.vos.timanfaya":
    "Esas montañas rojas y negras son Timanfaya: volcanes que estuvieron seis años echando fuego. ¡El suelo todavía está caliente!",
  "ventanilla.vos.barco":
    "Mirá allá abajo: un barco, con la raya blanca que va dejando en el agua.",
  /*
   * Y otro avión, que solo lo señala la instructora: mirar afuera es la
   * primera regla para no chocar con nadie. Ver `hito.avion.vos`, arriba.
   */
  "ventanilla.vos.avion":
    "Mirá: otro avión. Mirar afuera es lo primero que hace un piloto, para ver a los demás.",
  "ventanilla.vos.rio-paraguay":
    "Ese río es el Paraguay, el que le da el nombre a nuestro país. Del otro lado empieza el Chaco.",
  "ventanilla.vos.asuncion":
    "Esa es Asunción, la capital. Es una de las ciudades más antiguas de Sudamérica.",
  "ventanilla.vos.ypacarai":
    "Ese lago es el Ypacaraí, el de la canción. ¿La conocés?",
  "ventanilla.vos.ypoa":
    "Ese es el lago Ypoá, el más grande del Paraguay. Ahí viven un montón de pájaros.",
  "ventanilla.vos.rio-parana":
    "Ese río enorme es el Paraná. En toda Sudamérica, solo el Amazonas es más largo.",
  "ventanilla.vos.yacyreta":
    "Esa raya larga en el río es la represa de Yacyretá. Con la fuerza del agua hace luz para las casas.",
  "ventanilla.vos.itaipu":
    "Allá está Itaipú, una represa gigante. Hace luz para Paraguay y para Brasil.",
  "ventanilla.vos.iguazu":
    "Por allá están las Cataratas del Iguazú. ¡Son casi trescientos saltos de agua!",
  "ventanilla.vos.triple-frontera":
    "Ahí se juntan dos ríos y tres países: Paraguay, Argentina y Brasil.",
  "ventanilla.vos.cerro-cora":
    "Esos cerros son Cerro Corá. Ahí terminó una guerra muy grande, hace mucho, en mil ochocientos setenta.",
  "ventanilla.vos.chaco":
    "Abajo está el Chaco: un monte enorme donde viven yaguaretés, tatús y osos hormigueros.",
  "ventanilla.vos.encarnacion":
    "Esa es Encarnación. En verano tiene playas en el río y un carnaval muy famoso.",
  "ventanilla.vos.trinidad":
    "Ahí están las ruinas de Trinidad: una misión jesuítica viejísima, Patrimonio de la Humanidad.",
  "ventanilla.vos.tres-kandu":
    "Esos cerros son el Ybytyruzú. Ahí está el Tres Kandú, ¡el punto más alto de todo el Paraguay!",
  // Y las dos estrellas, de vos en los dos sitios: la instructora vosea siempre.
  "ventanilla.vos.cruz-del-sur":
    "Mirá esas cuatro estrellas en cruz: es la Cruz del Sur. Si alargás el palo largo cuatro veces y media, apuntás al sur.",
  "ventanilla.vos.polar":
    "¿Ves esa estrella sola, hacia el norte? Es la Polar. Casi no se mueve: toda la noche marca el norte.",
  /*
   * **Y detrás, su historia, de vos**: la misma que cuenta la comandante,
   * más corta y a quien va al lado. Las fuentes, en `docs/historias/fuentes.md`.
   */
  "ventanilla.vos.historia.teide":
    "¿Sabías que, medido desde el fondo del mar, el Teide tiene siete mil quinientos metros? ¡Es de los volcanes más altos del mundo!",
  "ventanilla.vos.historia.canadas":
    "En primavera, ahí salen los tajinastes rojos: torres de flores que pueden ser más altas que vos. ¡Solo crecen en Canarias!",
  "ventanilla.vos.historia.anaga":
    "En Anaga viven plantas y animalitos que no existen en ningún otro lugar del mundo. ¡Solamente ahí!",
  "ventanilla.vos.historia.orotava":
    "Por este valle pasó hace mucho un sabio, Humboldt. Subió al Teide y se dio cuenta de que las plantas cambian con la altura, como los pisos de una casa.",
  "ventanilla.vos.historia.gigantes":
    "En ese mar viven todo el año los calderones: unos primos grandotes y oscuros de los delfines.",
  "ventanilla.vos.historia.garajonay":
    "En La Gomera la gente habla silbando, de un barranco a otro: el silbo gomero. ¡Los chicos lo aprenden en la escuela!",
  "ventanilla.vos.historia.taburiente":
    "Para que los telescopios vean bien, en La Palma las farolas alumbran para abajo, no para el cielo. ¡Hay una ley para cuidar las estrellas!",
  "ventanilla.vos.historia.tajogaite":
    "Cuando la lava llegó al mar, la isla creció: ¡nacieron dos pedazos de tierra nueva junto a la costa!",
  "ventanilla.vos.historia.hierro":
    "En El Hierro había un árbol que daba agua: el Garoé. Sus hojas atrapaban la niebla, y el agua caía gota a gota.",
  "ventanilla.vos.historia.nieves":
    "Los antiguos canarios hicieron una cueva donde el sol entra por un agujero. ¡Según la época del año, la luz cae en otro lugar de la pared!",
  "ventanilla.vos.historia.las-palmas":
    "Cristóbal Colón paró en esta isla antes de cruzar a América, para arreglar el timón de uno de sus barcos, la Pinta.",
  "ventanilla.vos.historia.timanfaya":
    "En Timanfaya el suelo está tan caliente que cocinan la comida con el calor del volcán. ¡Y si echan agua en un agujero, sale disparada para arriba!",
  "ventanilla.vos.historia.rio-paraguay":
    "¿Ves esas lagunas con forma de herradura al lado del río? Son curvas viejas que el río dejó cuando cortó camino.",
  "ventanilla.vos.historia.asuncion":
    "Cuando llegaron los primeros barcos de Europa, los guaraníes de acá ya sembraban maíz, mandioca, batata y maní.",
  "ventanilla.vos.historia.ypacarai":
    "La letra de esa canción la escribió una poeta que nunca había visto el lago. ¡Se inspiró escuchando la guitarra!",
  "ventanilla.vos.historia.ypoa":
    "¡En el Ypoá hay islas que flotan! Son colchones de plantas, y encima hasta crecen arbolitos.",
  "ventanilla.vos.historia.yacyreta":
    "¿Sabés qué quiere decir Yacyretá en guaraní? Tierra de la luna: yasy es la luna.",
  "ventanilla.vos.historia.itaipu":
    "Itaipú quiere decir piedra que suena, en guaraní. Así se llamaba una isla del río.",
  "ventanilla.vos.historia.iguazu":
    "Iguazú quiere decir agua grande, en guaraní. Hace mucho, unos viajeros tuvieron que cargar sus canoas a pie para pasar las cataratas.",
  "ventanilla.vos.historia.triple-frontera":
    "En cada orilla hay una columna pintada con los colores de su bandera. ¡Tres orillas, tres banderas!",
  "ventanilla.vos.historia.cerro-cora":
    "En esos montes vive el mboreví, el tapir: ¡el animal de tierra más grande de Sudamérica, con una trompita!",
  "ventanilla.vos.historia.chaco":
    "En el Chaco hay un árbol con la panza gorda como una botella: el samuhú. ¡Guarda agua adentro para cuando no llueve!",
  "ventanilla.vos.historia.encarnacion":
    "Encarnación empezó hace más de cuatrocientos años, como un pueblo de las misiones. ¡Y un puente largo la une con Argentina!",
  "ventanilla.vos.historia.trinidad":
    "En la iglesia de Trinidad hay ángeles de piedra tocando el arpa, el órgano y la flauta. ¡Una orquesta de piedra!",
  "ventanilla.vos.historia.cruz-del-sur":
    "Hace mucho, a estas estrellas las llamaban el Crucero, y los marineros las usaban para saber qué tan al sur estaban.",
  /*
   * **Y la llegada dice dónde has llegado.**
   *
   * Era «bienvenidos, gracias por volar con nosotros» y valía igual para los
   * once campos: una llegada que no nombra el sitio no es una llegada, es una
   * despedida genérica. En un avión de verdad lo primero que dice la
   * comandante al parar es el nombre del aeropuerto, y es de las pocas frases
   * del vuelo que quien viaja escucha entera — porque le dice dónde está.
   *
   * Pedido jugando: «en cada aeropuerto se le nombra, para que se sepa dónde
   * aterrizas». Y es de las cosas que este juego puede enseñar sin proponerse
   * enseñar nada: se aterriza once veces en once sitios con nombre y los
   * nombres se quedan.
   *
   * `{campo}` sale del escenario, así que no hay una lista que mantener al
   * lado. Ver `nameKey` en `world/scenarios.ts`.
   */
  "comandante.llegada":
    "Señores pasajeros, bienvenidos a {campo}. Gracias por volar con nosotros, y que les vaya lindo.",

  /*
   * ── **Y una llegada propia de cada campo** ──────────────────────────────
   *
   * La de arriba es la de reserva: sirve, nombra el sitio y no dice nada de
   * él. Y eso era exactamente la pega — «dirá cosas distintas en cada
   * aeropuerto y no una frase siempre igual con un hueco».
   *
   * Así que cada campo tiene la suya, y cada una cuenta algo **verdadero** de
   * dónde acabás de posarte: el silbo de La Gomera, el mar de nubes de Los
   * Rodeos, la tierra negra de Lanzarote, el piloto que le da nombre a
   * Asunción. Es la regla de la casa aplicada a lo que parecía un adorno: lo
   * que se enseña es real, y quien aprenda algo aquí tiene que reconocerlo el
   * día que lo vea de verdad.
   *
   * No hay una lista que mantener al lado: la clave se arma con el `id` del
   * escenario y, si algún campo nuevo no tiene la suya, sale la de reserva.
   * Ver `oirLaRadio` en `game.ts`.
   */
  "comandante.llegada.pettirossi":
    "Señores pasajeros, bienvenidos a Asunción. Este aeropuerto lleva el nombre de Silvio Pettirossi, que fue el primer paraguayo en volar — así que están en buen sitio para aterrizar. Gracias por acompañarnos.",
  "comandante.llegada.guarani":
    "Bienvenidos a Ciudad del Este. Si miran hacia el sur, por ahí andan las cataratas y tres países que se tocan en la misma esquina. Gracias por volar con nosotros.",
  "comandante.llegada.encarnacion":
    "Señores pasajeros, estamos en Encarnación, a la orilla del Paraná. Gracias por venir — y si se quedan para el carnaval, abríguense poco.",
  "comandante.llegada.estigarribia":
    "Bienvenidos a Mariscal Estigarribia, en pleno Chaco. Acá la pista es larguísima y el horizonte también. Gracias por volar con nosotros.",
  "comandante.llegada.pedro-juan":
    "Señores pasajeros, bienvenidos a Pedro Juan Caballero, en Amambay. Acá la frontera con Brasil pasa por el medio de la calle. Gracias por acompañarnos.",
  "comandante.llegada.concepcion":
    "Señores pasajeros, bienvenidos a Concepción. Del otro lado del río Paraguay empieza el Chaco, y de acá para el norte el río es el camino. Gracias por volar con nosotros.",
  "comandante.llegada.ayolas":
    "Señores pasajeros, bienvenidos a Ayolas. A veinte kilómetros está Yacyretá, la represa que el Paraguay comparte con la Argentina sobre el Paraná. Gracias por volar con nosotros.",
  "comandante.llegada.pilar":
    "Señores pasajeros, bienvenidos a Pilar, la capital del Ñeembucú, a orillas del río Paraguay. Gracias por volar con nosotros.",
  "comandante.llegada.yvytu-rape":
    "Bienvenidos a Yvytu Rape, la pista de la Granja Óga. Acá no hay cintas ni pasillos: se baja, se estira uno y ya está en casa. Gracias por volar con nosotros.",
  "comandante.llegada.valle-cordillera":
    "Señores pasajeros, bienvenidos al Valle de la Cordillera. Miren por la ventanilla antes de bajar, que esto de verde no se cansa. Gracias por venir.",
  "comandante.llegada.chaco":
    "Bienvenidos a la Llanura del Chaco. Acá el cielo empieza en el suelo y no se acaba nunca. Gracias por volar con nosotros.",
  "comandante.llegada.tenerife-norte":
    "Señores pasajeros, bienvenidos a Tenerife Norte. Si al salir les recibe una nube, no se asusten: acá el mar de nubes llega hasta la puerta. Gracias por acompañarnos.",
  "comandante.llegada.tenerife-sur":
    "Bienvenidos a Tenerife Sur. Acá abajo casi siempre hace sol y casi siempre sopla — las dos cosas a la vez. Gracias por volar con nosotros.",
  "comandante.llegada.gran-canaria":
    "Señores pasajeros, bienvenidos a Gran Canaria. Dicen que esta isla tiene todos los climas del mundo en una tarde; ya nos contarán. Gracias por venir.",
  "comandante.llegada.lanzarote":
    "Bienvenidos a Lanzarote. Esa tierra negra que ven no es sombra: es lava, y es más joven que casi todo lo demás. Gracias por volar con nosotros.",
  "comandante.llegada.fuerteventura":
    "Señores pasajeros, bienvenidos a Fuerteventura. Acá el viento es el que manda, y por eso la arena cambia de sitio. Gracias por acompañarnos.",
  "comandante.llegada.la-palma":
    "Bienvenidos a La Palma. Acá arriba hay telescopios mirando el cielo, así que esta noche no miren la pantalla: miren para arriba. Gracias por volar con nosotros.",
  "comandante.llegada.el-hierro":
    "Señores pasajeros, bienvenidos a El Hierro. Durante siglos esta isla fue el final del mapa: desde acá, ya no había nada dibujado. Gracias por venir.",
  "comandante.llegada.la-gomera":
    "Bienvenidos a La Gomera. Acá la gente se habla de un barranco a otro silbando, y se entiende todo. Gracias por volar con nosotros.",
  "comandante.llegada.cuatro-vientos":
    "Señores pasajeros, bienvenidos a Cuatro Vientos. Este es el aeródromo más antiguo de España y todavía trabaja: no se jubila nadie acá. Gracias por acompañarnos.",

  /*
   * ── **Y el vuelo siguiente** ────────────────────────────────────────────
   *
   * Al acabar un vuelo con pasaje, la comandante cuenta adónde sigue el
   * avión, que es lo que se oye en cualquier vuelo con escala: «para los que
   * siguen viaje…». Es la invitación al vuelo siguiente —el panel del final
   * la ofrece con un toque—, y nunca una obligación. Una por destino, entera:
   * el nombre del sitio no se pega en medio de otra frase. Ver
   * `flight/siguiente-vuelo.ts` e `invitarAlSiguiente` en `game.ts`.
   */
  "comandante.sigue.pettirossi":
    "Y para los que siguen viaje: este mismo avión sale después hacia Asunción.",
  "comandante.sigue.guarani":
    "Y para los que siguen viaje: este mismo avión sale después hacia Ciudad del Este.",
  "comandante.sigue.encarnacion":
    "Y para los que siguen viaje: este mismo avión sale después hacia Encarnación.",
  "comandante.sigue.concepcion":
    "Y para los que siguen viaje: este mismo avión sale después hacia Concepción.",
  "comandante.sigue.pedro-juan":
    "Y para los que siguen viaje: este mismo avión sale después hacia Pedro Juan Caballero.",
  "comandante.sigue.estigarribia":
    "Y para los que siguen viaje: este mismo avión sale después hacia Mariscal Estigarribia.",
  "comandante.sigue.ayolas":
    "Y para los que siguen viaje: este mismo avión sale después hacia Ayolas.",
  "comandante.sigue.pilar":
    "Y para los que siguen viaje: este mismo avión sale después hacia Pilar.",
  "comandante.sigue.yvytu-rape":
    "Y para los que siguen viaje: este mismo avión sale después hacia Yvytu Rape, la pista de la Granja Óga.",
  "comandante.sigue.tenerife-norte":
    "Y para los que siguen viaje: este mismo avión sale después hacia Tenerife Norte.",
  "comandante.sigue.tenerife-sur":
    "Y para los que siguen viaje: este mismo avión sale después hacia Tenerife Sur.",
  "comandante.sigue.gran-canaria":
    "Y para los que siguen viaje: este mismo avión sale después hacia Gran Canaria.",
  "comandante.sigue.lanzarote":
    "Y para los que siguen viaje: este mismo avión sale después hacia Lanzarote.",
  "comandante.sigue.fuerteventura":
    "Y para los que siguen viaje: este mismo avión sale después hacia Fuerteventura.",
  "comandante.sigue.la-palma":
    "Y para los que siguen viaje: este mismo avión sale después hacia La Palma.",
  "comandante.sigue.el-hierro":
    "Y para los que siguen viaje: este mismo avión sale después hacia El Hierro.",
  "comandante.sigue.la-gomera":
    "Y para los que siguen viaje: este mismo avión sale después hacia La Gomera.",

  /*
   * **Y en la avioneta, la instructora**, que va sentada al lado: adónde se
   * puede seguir volando desde acá. Ver `invitarAlSiguiente` en `game.ts`.
   */
  "seguir.pettirossi": "¿Seguimos volando? Desde acá podemos ir hasta Asunción.",
  "seguir.guarani": "¿Seguimos volando? Desde acá podemos ir hasta Ciudad del Este.",
  "seguir.encarnacion": "¿Seguimos volando? Desde acá podemos ir hasta Encarnación.",
  "seguir.concepcion": "¿Seguimos volando? Desde acá podemos ir hasta Concepción.",
  "seguir.pedro-juan": "¿Seguimos volando? Desde acá podemos ir hasta Pedro Juan Caballero.",
  "seguir.estigarribia": "¿Seguimos volando? Desde acá podemos ir hasta Mariscal Estigarribia.",
  "seguir.ayolas": "¿Seguimos volando? Desde acá podemos ir hasta Ayolas.",
  "seguir.pilar": "¿Seguimos volando? Desde acá podemos ir hasta Pilar.",
  "seguir.yvytu-rape": "¿Seguimos volando? Desde acá podemos ir hasta Yvytu Rape, la pista de la Granja Óga.",
  "seguir.tenerife-norte": "¿Seguimos volando? Desde acá podemos ir hasta Tenerife Norte.",
  "seguir.tenerife-sur": "¿Seguimos volando? Desde acá podemos ir hasta Tenerife Sur.",
  "seguir.gran-canaria": "¿Seguimos volando? Desde acá podemos ir hasta Gran Canaria.",
  "seguir.lanzarote": "¿Seguimos volando? Desde acá podemos ir hasta Lanzarote.",
  "seguir.fuerteventura": "¿Seguimos volando? Desde acá podemos ir hasta Fuerteventura.",
  "seguir.la-palma": "¿Seguimos volando? Desde acá podemos ir hasta La Palma.",
  "seguir.el-hierro": "¿Seguimos volando? Desde acá podemos ir hasta El Hierro.",
  "seguir.la-gomera": "¿Seguimos volando? Desde acá podemos ir hasta La Gomera.",

  /*
   * ── El otro avión de la frecuencia ──────────────────────────────────────
   *
   * Cinco frases que no le dicen nada a quien juega y lo cambian todo: **se
   * oye a alguien más ahí fuera**. Un aeropuerto donde la radio está muerta
   * es un decorado; con esto, uno no está solo en el mundo. Todavía no hay
   * tráfico dibujado —eso es #118—, pero la radio ya no calla.
   *
   * Van con matrícula paraguaya de verdad, ZP, y con la fraseología de
   * siempre. Y **no las traduce nadie**: en Silvio Pettirossi la radio se
   * habla en castellano, y oírla en castellano mientras tu instructor te
   * habla en inglés es exactamente lo que suena en un aeropuerto de verdad.
   *
   * Sin número de pista a propósito: es una frase grabada, y decir «para la
   * uno cinco» en Tenerife Norte —que es la 12/30— sería enseñar algo falso
   * por un adorno.
   */
  /*
   * **Y se presenta con su matrícula, no con el nombre de tu avión.**
   *
   * Aquí decía «Buenos días, Óga uno siete dos», y eso está mal dos veces. Lo
   * primero, porque «Óga 172» es el nombre que este proyecto **retiró**: ciento
   * setenta y dos es el número de una avioneta de escuela que existe y cuyo
   * fabricante protege su nombre como marca, y por eso la flota se llama JAZ.
   * Ver #69 y `flight/flota.ts`. Que siguiera saliendo por la radio es
   * exactamente la fuga que aquel cambio quería tapar.
   *
   * Y lo segundo, porque en una radio **uno se presenta a sí mismo**. Las otras
   * cuatro frases de este avión ya lo hacen —«Zulu Papa Alfa Bravo Charlie,
   * rodando a la cabecera»— y el saludo era el único que nombraba a otro. Con
   * la flota en seis aviones, además, nombrar uno era nombrar el que no es.
   */
  "otro.buenosDias": "Buenos días, {indicativo}, rodando a la cabecera",
  "otro.rodando": "{indicativo}, rodando a la cabecera",
  /*
   * Y el que sale marcha atrás con sus hélices de un «R» de Los Rodeos no rueda todavía: lo pide (H166). «Power-back» va
   * tal cual, como lo publica el AIP, «Power-back previa autorización», y como lo contesta la torre.
   */
  "otro.buenosDiasPowerBack": "Buenos días, {indicativo}, solicito power-back",
  "otro.powerBack": "{indicativo}, solicito power-back",
  "otro.enCola": "{indicativo}, viento en cola",
  "otro.final": "{indicativo}, en final",
  "otro.pistaLibre": "{indicativo}, pista libre",
  /*
   * **Las palabras del segundo peldaño.** Una sola palabra, corta, y siempre
   * la misma para la misma cosa.
   *
   * A los siete años se lee una palabra de un vistazo y una frase no se lee en
   * absoluto mientras se vuela: mirar el cartel es dejar de mirar la pista. Y
   * un vocabulario corto y repetido se aprende solo — «Bajá» quiere decir lo
   * mismo viniendo alto por la senda que pasando por encima de un aro, y esa
   * es justamente la idea. Ver `flight/escalera.ts`.
   */
  /*
   * **Cómo vuela un ala.** El esquema con el tirador del ángulo de ataque.
   *
   * Es lo único de este juego que no se entiende oyéndolo, así que estas
   * frases no explican el ala: acompañan al dibujo y dicen qué está pasando
   * ahora mismo. Quien navega con lector de pantalla las oye al mover el
   * tirador, que es lo más cerca del dibujo que se puede poner. Ver
   * `ui/pantalla-ala.ts`.
   */
  "ala.titulo": "Cómo vuela un ala",
  "ala.angulo": "Ángulo del ala",
  "ala.velocidad": "Velocidad",
  "ala.sustentacion": "Lo que sube",
  "ala.resistencia": "Lo que frena",
  "ala.finura": "Sube por frena",
  "ala.peso": "Veces el peso del avión",
  "ala.dice.arriba":
    "Mirá el azul: casi toda la fuerza la hace el aire de arriba, chupando. Y mirá cómo el aire sale para abajo detrás del ala.",
  "ala.dice.arrastra":
    "Con más ángulo sube más… pero también frena mucho más. Por eso no se vuela con el morro arriba del todo.",
  "ala.dice.cerca": "Cuidado: un poco más de ángulo y el aire se suelta.",
  "ala.dice.perdida":
    "El aire se despegó del ala: mirá los remolinos, y cómo el azul ya solo queda en la puntita de adelante. Eso es la pérdida: bajá el morro y vuelve.",
  "palabra.mudo": "Sin voz",
  "palabra.bien": "¡Bien!",
  "palabra.tira": "¡Tirá!",
  "palabra.gas": "Gas",
  "palabra.subi": "Subí",
  "palabra.baja": "¡Bajá!",
  "palabra.frena": "¡Frená!",
  "palabra.toca": "¡Tocá!",
  "palabra.volve": "¡Volvé!",
  // La verde en vuelo: tu permiso para aterrizar. Ver `autorizarElAterrizaje`.
  "palabra.aterriza": "¡Aterrizá!",
  "palabra.alAire": "¡Al aire!",
  // La vuelta entera que pide la torre para que salga otro. Ver `darteUnaVuelta`.
  "palabra.vuelta": "¡Una vuelta!",
  // El regreso pesado: la tarjeta del aviso de cabina y la de la toma. Ver el ADR 0019, enmienda H178.
  "palabra.volvemos": "Volvemos",
  "palabra.suave": "Suave",
  "palabra.laPista": "¿La pista?",
  "palabra.cuidado": "¡Cuidado!",
  "palabra.mira": "¡Mirá!",
  /*
   * **Y la tarjeta del aviso de tráfico cuando entran los números**: la hora
   * del reloj y la altura, que es como da el tráfico una torre de verdad —«a
   * las dos, trescientos pies por encima»—. No se graba: lleva huecos, y lo
   * que se oye es la frase de arriba o la cabina. Ver `Game.avisarDelTrafico`.
   */
  "tcas.hora": "a las {hora}",
  "tcas.hora.1": "a la una",
  "tcas.arriba": "Tráfico {donde}, {cuanto} por encima",
  "tcas.abajo": "Tráfico {donde}, {cuanto} por debajo",
  "tcas.nivel": "Tráfico {donde}, a tu misma altura",
  /*
   * **La maniobra del TCAS, en la tarjeta**: una palabra en el peldaño de la
   * palabra y, desde el de las cifras, la frase con su número, que es el de
   * la franja verde del variómetro. Con calma y sin «¡»: es una orden, no una
   * alarma. Ver `Game.ordenDelTcas` y `flight/tcas.ts`.
   */
  "palabra.ra.sube": "Subí",
  "palabra.ra.baja": "Bajá",
  "palabra.ra.nivela": "Nivelá",
  "palabra.ra.vigila": "Así",
  "tcas.ra.sube": "Subí: {ritmo} o más, hasta la franja verde",
  "tcas.ra.baja": "Bajá: {ritmo} o más, hasta la franja verde",
  "tcas.ra.nivela": "Nivelá: la aguja del variómetro, a cero",
  "tcas.ra.vigila": "Seguí así: la aguja del variómetro, fuera de lo rojo",
  /*
   * **Y el RA completo**: cruzar su altura, mantener lo que se lleva, reforzar
   * e invertir, con las mismas reglas. Ver `Orden` en `flight/tcas.ts`.
   */
  "palabra.ra.subeMas": "Subí más",
  "palabra.ra.bajaMas": "Bajá más",
  "palabra.ra.ahoraSube": "Ahora subí",
  "palabra.ra.ahoraBaja": "Ahora bajá",
  "palabra.ra.mantiene": "Mantené",
  "tcas.ra.cruzaSube": "Subí, cruzando su altura: {ritmo} o más, hasta la franja verde",
  "tcas.ra.cruzaBaja": "Bajá, cruzando su altura: {ritmo} o más, hasta la franja verde",
  "tcas.ra.mantiene": "Mantené el ritmo: la aguja del variómetro, en la franja verde",
  "tcas.ra.mantieneCruzando":
    "Mantené el ritmo, cruzando su altura: la aguja del variómetro, en la franja verde",
  "tcas.ra.subeMas": "Subí más rápido: {ritmo} o más, hasta la franja verde",
  "tcas.ra.bajaMas": "Bajá más rápido: {ritmo} o más, hasta la franja verde",
  "tcas.ra.ahoraSube": "Ahora subí, ya: {ritmo} o más, hasta la franja verde",
  "tcas.ra.ahoraBaja": "Ahora bajá, ya: {ritmo} o más, hasta la franja verde",
  "palabra.rapido": "Muy rápido",
  "palabra.fuera": "Fuera",
  "palabra.corto": "Corto",
  "palabra.largo": "Lejos",
  "palabra.duro": "Fuerte",
  "palabra.roto": "Se rompió",
  "palabra.tractor": "Tractor",
  "palabra.marchaAtras": "Marcha atrás",
  "vuelo.estacionado": "Arrancá el motor",
  /*
   * **Y con más de un motor, los motores**: la tierra dice «ya pueden arrancar los
   * motores» y la tarjeta no puede decir «el motor». Ver `conSusMotores` en
   * `i18n/motores.ts`.
   */
  "vuelo.estacionado.varios": "Arrancá los motores",
  "vuelo.arrancando": "Soltá el freno y andá despacito",
  /*
   * **El remolque de quien juega** (ADR 0025): en un puesto de contacto, lo primero no es
   * arrancar sino pedir que te saquen; los motores, empujando; y al final, el pasador y el
   * saludo. Lo dice la instructora; el último, solo en los peldaños de abajo. Ver
   * `Game.tarjetaDelRemolque`.
   */
  // Antes que el tractor, la baliza: sin ella no empuja. Ver `flight/baliza.ts`.
  "vuelo.remolqueBaliza":
    "Prendé la baliza: avisa a los de tierra que nos vamos a mover",
  "vuelo.remolque": "Pedí el tractor: nos empuja para atrás hasta la calle",
  "vuelo.remolqueArranca":
    "El tractor nos lleva para atrás, porque desde la cabina no se ve lo que hay detrás. Mientras tanto, arrancá los motores",
  "vuelo.remolqueSuelta":
    "Mirá a la izquierda: te enseña el pasador con su cinta roja y te saluda. Sin él, la rueda de adelante vuelve a ser tuya: ya podés rodar",
  /*
   * **La vuelta a la raya** (H12c): quien se queda parado en el pasto, fuera de la raya,
   * tiene su arreglo de un toque: el tractor lo viene a buscar. Lo dice la instructora con
   * calma, una vez por suceso, y la tarjeta late. Ver `Game.atenderALaHierba`.
   */
  "vuelo.tractorALaRaya":
    "Nos quedamos en el pasto, fuera de la raya. No pasa nada: tocá el tractor, que viene a buscarnos y nos lleva a la raya verde",
  "vuelo.tractorALaRaya.tarjeta": "Tocá el tractor: nos lleva a la raya",
  /*
   * **El tractor de la GA 2 de Los Rodeos** (H163): el de la salida, que nos saca hacia delante hasta la calle con el
   * motor parado, y el de la llegada, que nos mete de espaldas desde la calle. Lo que pasa, y no «a la raya». Ver
   * `Game.tarjetaDelRemolque`.
   */
  "vuelo.remolqueHaciaDelante": "Tocá el tractor: nos lleva hasta la calle, y arrancamos cuando se va",
  "vuelo.remolqueDeEspaldas": "Tocá el tractor: nos mete de espaldas en nuestro lugar",
  /*
   * **El power-back de los turbohélices** (H165): de un puesto de Los Rodeos del que se sale para atrás, el
   * turbohélice sale con sus hélices, sin tractor, con los motores ya en marcha. La tarjeta, y lo que cuenta la
   * instructora al pedirlo en los peldaños de abajo: las palas cambian de ángulo y empujan el aire para adelante, que
   * es lo que pasa; las hélices no giran al revés. Ver `Game.atenderAlPowerBack`.
   */
  "vuelo.marchaAtras": "Pedí la marcha atrás: el avión va para atrás con sus hélices hasta la calle",
  "vuelo.marchaAtrasExplica":
    "Este avión puede ir para atrás solito: las palas de las hélices cambian de ángulo y empujan el aire para adelante. Así salimos sin tractor, despacito",
  "vuelo.rodando": "Seguí la raya verde",
  "vuelo.esperando": "Pará del todo y esperá la luz",
  /*
   * **Y por qué se espera, cuando es por alguien.** Con otro avión usando la
   * pista la luz roja puede durar tres minutos, y sin decir por qué eso es un
   * juego que se ha colgado. La torre lo dice en fraseología en los peldaños
   * de arriba —«hold short, landing traffic»—; en los de abajo lo cuenta la
   * instructora, con calma y en una línea. Ver `porQueEsperas` en
   * `flight/turno-de-pista.ts`.
   */
  "vuelo.esperaQueAterrice": "Esperamos: viene un avión a aterrizar",
  "vuelo.esperaQueDespegue": "Esperamos: primero sale el avión que está en la pista",
  /*
   * **Y en la fila de salida**, que es otro porqué: el de delante no está en
   * la pista, espera en su doble raya desde antes que vos, y sale antes. Y
   * detrás de uno grande, sus dos minutos de estela. Solo con su grabación;
   * sin ella lo cuenta la tarjeta.
   */
  "vuelo.esperaTurnoDeSalida": "Esperamos nuestro turno: primero sale el avión que llegó antes",
  "vuelo.esperaLaEstela":
    "Esperamos un poquito: el avión que salió deja remolinos en el aire",
  "vuelo.autorizado": "¡Luz verde! Entrá a la pista",
  /*
   * **Y en la pista de casa, sin torre ni lámpara**: se para y se mira antes
   * de entrar, y el permiso te lo das vos. Ver `guionSinTorre`.
   */
  "vuelo.esperandoMirando": "Pará y mirá: la manga, los animales y la pista",
  "vuelo.autorizadoSinTorre": "Todo libre: entrá a la pista",
  /*
   * **Y donde contesta un AFIS**, que informa y no da permiso: se escucha, se
   * mira y se decide. Ver `guionAfis`.
   */
  "vuelo.esperandoAfis":
    "Pará y escuchá: acá nadie te da permiso. La radio te dice si viene alguien, y decidís vos",
  "vuelo.autorizadoAfis": "La pista está libre: entrá cuando quieras",
  "vuelo.backTaxi": "Andá hasta el fondo y dá la vuelta",
  /*
   * **Y antes de entrar, por qué el lazo de la raya está al fondo**: en los
   * campos sin calle hasta la cabecera se remonta la pista. Una vez por
   * despegue, con el verde. Ver `contarPorDondeSeSale` en `game.ts`.
   */
  "vuelo.remontar": "Vamos por la pista hasta el final y damos la vuelta allá",
  /*
   * **Y con la avioneta, un trozo o nada.** El de línea remonta hasta el final;
   * la avioneta remonta solo lo que le hace falta, o sale desde la calle si la
   * pista que queda le sobra. Ver `remontaHastaLaCabecera` en
   * `flight/carrera.ts` y `contarPorDondeSeSale` en `game.ts`.
   */
  "vuelo.remontarUnTrecho":
    "Vamos un trecho por la pista y damos la vuelta: desde ahí nos sobra para despegar",
  "vuelo.desdeLaInterseccion":
    "Salimos desde acá, sin ir hasta el final: la pista que queda nos sobra",
  "vuelo.backTaxiUnTrecho": "Andá hasta la vuelta dibujada y girá ahí",
  /*
   * **Y el porqué, cuando el día lo cambia**: la misma avioneta que otro día
   * sale desde la calle, hoy remonta. Lo que lo cambia es lo que se cuenta
   * —el calor, que hace el aire más fino, o el viento de cola—, y solo cuando
   * alarga la cuenta una décima o más. Ver `porQueHoyMasPista`.
   */
  "vuelo.remontar.calor":
    "Hoy hace calor y el avión necesita más pista: vamos por la pista hasta el final y damos la vuelta allá",
  "vuelo.remontar.cola":
    "Hoy el viento viene de atrás y el avión necesita más pista: vamos por la pista hasta el final y damos la vuelta allá",
  "vuelo.remontarUnTrecho.calor":
    "Hoy hace calor y el avión necesita más pista: vamos un trecho por la pista y damos la vuelta",
  "vuelo.remontarUnTrecho.cola":
    "Hoy el viento viene de atrás y el avión necesita más pista: vamos un trecho por la pista y damos la vuelta",
  // La pista que sube por delante: el peso tira hacia atrás. Ver `porQueHoyMasPista` (H171).
  "vuelo.remontar.cuesta":
    "Por acá la pista sube y el avión necesita más pista: vamos por la pista hasta el final y damos la vuelta allá",
  "vuelo.remontarUnTrecho.cuesta":
    "Por acá la pista sube y el avión necesita más pista: vamos un trecho por la pista y damos la vuelta",
  "vuelo.alineando": "Ponete derechito en el eje",
  "vuelo.minimos": "Mirá la pista: ¿la ves?",
  "vuelo.noEstabilizada": "Así no: andate y volvé a intentarlo",
  "motivo.sinPista": "No se ve la pista",
  "motivo.lento": "Vas muy despacio",
  "motivo.cayendo": "Estás cayendo muy rápido",
  "motivo.rapido": "Vas muy rápido",
  "motivo.torcido": "Estás torcido",
  "motivo.descolocado": "Estás fuera del eje",
  "motivo.alto": "Vas alto",
  "motivo.bajo": "Vas bajo",
  "motivo.sinConfigurar": "Falta el tren o los flaps",
  /*
   * **La instructora propone irse al aire**, no lo manda: a los quinientos
   * pies la aproximación no viene bien, o a los mínimos no se ve la pista.
   * Decide quien vuela. Ver `proponenIrseAlAire` en `game.ts`.
   */
  "vuelo.proponeIrse": "Así no viene bien. Si querés, nos vamos al aire y la volvemos a intentar",
  "vuelo.proponeIrseSinPista":
    "Lo seguro es irnos al aire y volver a intentarlo",
  /*
   * Y donde contesta un AFIS, con uno que va a salir esperando en la calle
   * por la que dejaríamos la pista: el AFIS lo cuenta, no manda, y ella lo
   * propone. Lleva el porqué dentro, que la voz es el canal. Ver
   * `flight/salida-tapada.ts`.
   */
  "vuelo.proponeIrseSalidaTapada":
    "Hay un avión esperando para salir justo por donde vamos a dejar la pista. Si querés, nos vamos al aire, lo dejamos salir y volvemos con calma",
  /*
   * **El primer oficial que dice que no** (#95): en el peldaño de cabina y en el
   * avión de dos pilotos, a la puerta de los quinientos pies sin estabilizar,
   * quien vigila dice «go around» —en inglés, con la toma de la orden— y la
   * tarjeta lo escribe. La segunda, a los mínimos, si no hubo respuesta. Y si
   * quien vuela se va, la tarjeta de la frustrada lo reconoce. Son rótulos y
   * no se graban: en ese peldaño ya no explica nadie. Ver
   * `flight/el-primer-oficial.ts`.
   */
  "primerOficial.alAire": "Tu primer oficial dice «go around»",
  "primerOficial.otraVez": "Tu primer oficial lo dice otra vez: «go around»",
  /*
   * **La altitud que pone uno y comprueba el otro** (H232): la tarjeta de lo
   * que anuncia el primer oficial al poner la altitud de la torre, y la de lo
   * que dice si quien vuela la gira a otra. Ver
   * `flight/cruce-de-la-ventanilla.ts`.
   */
  "primerOficial.altitudPuesta":
    "Tu primer oficial puso la altura de la torre: «{dicho}». Tocá la ventanilla para comprobarla",
  "primerOficial.otraAltitud": "Tu primer oficial te avisa: «{dicho}». La ventanilla marca {puesta}",
  "primerOficial.escuchado":
    "¡Bien hecho! Te fuiste al aire cuando tu primer oficial lo dijo. Responder por el avión también es escuchar a quien vuela a tu lado",
  /*
   * **La toma larga**: flotando o tocando pasada la zona de toma, o sin
   * pista para parar, mientras todavía se puede subir. La instructora lo
   * propone, a tiempo y en calma. Ver `flight/toma-larga.ts`.
   */
  "vuelo.tomaLarga": "Así no: nos vamos al aire y lo volvemos a intentar",
  /*
   * **El veredicto de una toma larga y de una dura** (punto 299): sin
   * percance, dicho con calma. Firme y en su sitio es un buen aterrizaje;
   * suave y lejos, no. Ver `Aterrizaje` en `flight/aterrizaje.ts`.
   */
  "vuelo.tocasteLargo":
    "Tocaste largo, lejos de las marcas: así se come la pista. Mejor firme y en su sitio que suave y lejos",
  "vuelo.tocasteDuro": "Aterrizaje duro: ahora hay que revisar el avión. La próxima, recogé un poco más al final",
  /*
   * Y la dura con el avión pesado, con su porqué: con ese peso, el tren se
   * calcula para menos caída (CS 25.473). Ver `flight/toma-pesada.ts`.
   */
  "vuelo.tocasteDuroPesado":
    "Aterrizaje duro para este peso: con el avión tan pesado, el tren aguanta menos golpe, y ahora hay que revisarlo. La próxima, bajá más despacio al final",
  /*
   * Y en los dos peldaños de abajo, en sencillo y empezando por lo que pasó:
   * se aterrizó. Ver `loQueSeDiceDeLaToma` en `game.ts`.
   */
  "vuelo.tocasteLargoFacil":
    "¡Aterrizaste! Pero lejos de las rayas blancas grandes: la próxima, tocá cerca de ellas, que así sobra pista para frenar",
  "vuelo.tocasteDuroFacil":
    "¡Aterrizaste! Pero con un golpe fuerte: la próxima, llegá al suelo más despacito, sin empujar la nariz para abajo",
  /*
   * **Y cómo se aterriza, contado antes** (Enrique, El Hierro–La Gomera con el
   * JAZ 60: «la instructora me dijo que le metí una buena hostia al tren»):
   * una vez por tramo, antes de la final, y diciendo lo mismo que la nota de
   * después. Abajo, en sencillo; en Taguató, la recogida de cada clase de
   * avión. Ver `flight/como-se-aterriza.ts`.
   */
  "vuelo.comoSeAterriza.facil":
    "Así se aterriza: llegamos al suelo despacito, sin empujar la nariz para abajo, y tocamos cerca de las rayas blancas grandes de la pista.",
  "vuelo.comoSeAterriza.helice":
    "Así se aterriza en este avión: con la velocidad de la final, y cerca del suelo, la nariz un poquito arriba y el gas afuera, juntos. Se toca firme en las marcas grandes: mejor firme y en su sitio que suave y lejos.",
  "vuelo.comoSeAterriza.cables":
    "Así se aterriza en este avión: con la velocidad de la final, y cerca del suelo, la nariz un poquito arriba y enseguida el gas afuera. Se toca firme en las marcas grandes: mejor firme y en su sitio que suave y lejos.",
  "vuelo.comoSeAterriza.electricos":
    "Así se aterriza en este avión: con la velocidad de la final, y cuando el avión cuente thirty, la nariz un poquito arriba y el gas afuera, juntos. Se toca firme en las marcas grandes: mejor firme y en su sitio que suave y lejos.",
  "palabra.aterrizar": "Aterrizar",
  "vuelo.tomaLargaSinPista":
    "No nos da la pista para parar: nos vamos al aire y lo volvemos a intentar",
  /*
   * **Y después de aterrizar contra la orden de la torre**, una vez y detrás
   * de la torre: por qué, cuando la torre dice que te vayas, uno se va. Sin grabar:
   * ver `aterrizoContraLaOrden` en `game.ts`.
   */
  "vuelo.aterrizasteContraLaOrden":
    "La torre nos dijo que nos fuéramos al aire. Cuando la torre lo dice, uno se va: ella ve lo que nosotros desde acá no vemos",
  "vuelo.rotar": "Tirá para arriba",
  /*
   * **V1, dicho como lo dice una instructora y no como una alarma.**
   *
   * Decía «¡Ya no se puede frenar, volá!», y entre V1 y la rotación pasan dos
   * segundos: quien juega oía un grito y justo detrás un elogio tranquilo.
   * «Eso de "¡Sal ya que vamos a morir todos!" tan seguida de una sosegada y
   * tranquila "Estás en el aire, muy bien" no tiene sentido. ¿En qué quedamos,
   * estuvimos a punto de morir o todo va sobre la seda?»
   *
   * V1 no es un susto: es el momento en que ya se despega, y eso se dice con
   * calma porque **calma es la información**. El susto se lo guarda la
   * instructora para cuando de verdad lo haya.
   *
   * **Y solo donde es verdad** (H37i): en V1 en los multimotores de turbina,
   * que deciden con ella; en el bimotor de pistón, al meter el tren a 85
   * nudos, que es cuando su manual deja seguir; y en los monomotores, nunca
   * en V1, que no hay otro motor con el que seguir. Ver
   * `flight/lo-que-se-dice-al-despegar.ts`.
   */
  "vuelo.comprometido": "Ya despegamos: seguí",
  "vuelo.despegando": "Motor a fondo",
  /*
   * Y lo mismo cuando lo dice al soltar el gas en Guyrami, ya alineado: es el
   * momento de verdad de dar todo el motor. Solo con su grabación; sin ella,
   * la de arriba. Ver `decirElGasSuelto`.
   */
  "vuelo.alineadoGasAFondo": "Ya estás alineado: gas a fondo",
  "vuelo.enVuelo": "Andá a dar una vuelta",
  "vuelo.enVueloAterrizando": "Andá a la pista",
  "vuelo.enVueloDestino": "Seguí la flecha: vamos al otro aeropuerto",
  /*
   * **Perdido lejos, o mar adentro, y el arreglo de un toque.** La flecha de
   * casa late a la vez, y en el avión con automático tocarla lo hace virar
   * hacia el campo con el rumbo de la ventanilla. En el que no lo lleva se
   * vira a mano, siguiendo la flecha. Con calma: alejarse no es una
   * emergencia, es algo que se arregla. Ver `flight/perdido.ts`.
   */
  "vuelo.perdido":
    "Nos alejamos mucho del campo. Tocá la flecha de casa, la que brilla, y el automático gira el avión hacia allá",
  "vuelo.perdidoSinAutomatico":
    "Nos alejamos mucho del campo. Girá despacito hasta que la flecha de casa apunte para arriba, y así volvemos",
  "vuelo.perdido.volvemos": "¡Eso! El automático ya gira el avión hacia el campo",
  "palabra.aCasa": "¡A casa!",
  /*
   * **El lado verde y el lado seco** (#87): la raya del alisio, cuando desde
   * el avión se ven a la vez la ladera verde y la seca. El porqué, en calma y
   * en pocas palabras, las dos primeras veces; luego, el recuerdo corto; y
   * luego, solo la tarjeta. Ver `world/lado-verde-y-seco.ts`.
   */
  "vuelo.ladoVerde.porque":
    "Mirá la montaña: de un lado está verde y del otro, seca. Es por el alisio, el viento que viene del mar: choca contra la montaña, sube, se enfría y deja su agua de un lado. Al otro lado llega ya seco.",
  "vuelo.ladoVerde.otraVez":
    "Ahí está otra vez: un lado verde y el otro seco. ¿Te acordás? El alisio deja su agua de un lado de la montaña.",
  "palabra.ladoVerde": "Verde y seco",
  "hud.ladoVerde": "El lado verde y el lado seco de la montaña",
  "hud.volverAlCampo": "Volver al campo",
  "vuelo.final": "Bajá suavecito",
  /*
   * **Los avisos de las cajas del avión, explicados.** En el avión que las
   * lleva, la máquina canta *terrain* o *too low* en inglés y, en los peldaños
   * de abajo, la instructora dice esto justo detrás: qué pasa y qué se hace,
   * con calma. Por eso llevan las dos mitades —«vas muy bajo» a secas deja a
   * quien lo oye sin saber qué tocar—. Ver `flight/escalera.ts`.
   */
  "vuelo.terrenoBajo": "Vas muy bajo: subí un poco",
  "vuelo.terrenoSube": "El suelo está cerca: subí",
  // Y detrás de *caution terrain*: lo que ve por delante el avisador.
  "vuelo.terrenoDelante": "Adelante hay una montaña más alta que nosotros: subí",
  "vuelo.perdida": "Pérdida. Bajá el morro",
  /*
   * **El aviso de tráfico del TCAS, dicho en casa.** Es lo que en el peldaño
   * de arriba dice la cabina —«traffic, traffic»— y aquí lo dice la
   * instructora, que sabe por qué lado mirar. Tranquilo y sin «¡cuidado!»: un
   * aviso de tráfico no es una emergencia, es «mirá», y lo que se aprende
   * aquí es a mirar con calma. Ver `flight/tcas.ts`.
   */
  "vuelo.trafico.delante": "Mirá adelante: hay otro avión cerca",
  "vuelo.trafico.izquierda": "Mirá a tu izquierda: hay otro avión cerca",
  "vuelo.trafico.derecha": "Mirá a tu derecha: hay otro avión cerca",
  "vuelo.trafico.detras": "Hay otro avión cerca, detrás de vos",
  /*
   * **Y la maniobra, explicada detrás de la caja.** En los tres peldaños de
   * abajo, después de «climb, climb» o «level off» y nunca a la vez, la
   * instructora cuenta qué ha pedido y qué se hace, con calma: la primera vez
   * que se oye una orden de un TCAS tiene que oírse detrás a alguien que no se
   * asusta. Ver `Game.ordenDelTcas`.
   */
  "vuelo.ra.sube":
    "La caja nos pide subir para apartarnos del otro avión: subí con calma, hasta la franja verde.",
  "vuelo.ra.baja":
    "La caja nos pide bajar para apartarnos del otro avión: bajá con calma, hasta la franja verde.",
  "vuelo.ra.nivela":
    "La caja nos pide dejar de subir y de bajar: nivelá con calma, con la aguja en la franja verde.",
  "vuelo.ra.vigila":
    "La caja nos dice que así vamos bien: seguí como vas, sin llevar la aguja a lo rojo.",
  /*
   * Y las del RA completo, con la misma calma: la palabra rara que dice la
   * caja —*crossing*, *maintain*, *increase*, *NOW*— contada en casa. Esperan
   * su toma: ver `PENDIENTE-VOCES-cabina-2.md`.
   */
  "vuelo.ra.cruzaSube":
    "La caja nos pide subir y pasar por la altura del otro avión, que va a quedar abajo: subí con calma, hasta la franja verde.",
  "vuelo.ra.cruzaBaja":
    "La caja nos pide bajar y pasar por la altura del otro avión, que va a quedar arriba: bajá con calma, hasta la franja verde.",
  "vuelo.ra.mantiene":
    "La caja nos pide seguir como vamos, sin aflojar: la aguja, en la franja verde.",
  "vuelo.ra.mantieneCruzando":
    "La caja nos pide seguir como vamos, sin aflojar: vamos a pasar por la altura del otro avión. La aguja, en la franja verde.",
  "vuelo.ra.subeMas":
    "La caja nos pide subir más rápido: un poco más de nariz arriba, hasta la nueva franja verde.",
  "vuelo.ra.bajaMas":
    "La caja nos pide bajar más rápido: un poco más de nariz abajo, hasta la nueva franja verde.",
  "vuelo.ra.ahoraSube":
    "La caja cambió la orden: ahora hay que subir. Subí ya, con calma, hasta la franja verde.",
  "vuelo.ra.ahoraBaja":
    "La caja cambió la orden: ahora hay que bajar. Bajá ya, con calma, hasta la franja verde.",
  "vuelo.ra.libre": "Ya pasó: el otro avión se aleja. Volvemos con calma a la altura que teníamos.",
  /*
   * **El relevo de frecuencia, contado en casa**, en los peldaños que no leen
   * fraseología: una vez por vuelo al salir de la zona de la torre y otra al
   * volver a entrar en la del campo al que se va. Ver `relevoDeFrecuencia` en
   * `game.ts` y `flight/dependencia.ts`.
   */
  "vuelo.radio.otraFrecuencia":
    "Ya salimos de la zona del aeropuerto: ahora nos habla otro controlador, y a la torre ya no la oímos.",
  "vuelo.radio.otraVezLaTorre":
    "Ya estamos cerca: volvemos a oír a la torre, y a los aviones de este aeropuerto.",
  /*
   * Y donde contesta un AFIS, que no es una torre: quien lo atiende cuenta el
   * viento, la pista y quién vuela, y no da permisos. Ver `relevoEnCasa` en
   * `flight/relevo-de-frecuencia.ts`.
   */
  "vuelo.radio.otraFrecuenciaAfis":
    "Ya salimos de la zona del aeropuerto: ahora nos habla un controlador, y la radio del aeropuerto ya no la oímos.",
  "vuelo.radio.otraVezAfis":
    "Ya estamos cerca: oímos la radio de este aeropuerto, y a sus aviones. Acá no hay torre que dé permiso: la radio nos cuenta quién vuela, y decidimos nosotros.",
  /*
   * **Y la radio de hablar, la primera vez que la cambia un relevo**, en
   * Taguató: la nueva pasa a la activa, en verde, y la de antes queda en la
   * reserva. Ver `relevoConSuCifra` en `game.ts` y `flight/radio-de-hablar.ts`.
   */
  "vuelo.radio.comCambiada":
    "Mirá la radio, abajo a la derecha: la frecuencia nueva pasó a la verde, que es la que oímos. La de antes quedó al lado, por si hay que volver.",
  /*
   * **Y con la activa en otra** (H192), en Taguató, la primera vez de cada
   * vuelo que el controlador dice algo y no se oye: por qué, y cómo se vuelve.
   * Ver `retenerEnLaQueNoEs` en `game.ts` y `flight/radio-de-hablar.ts`.
   */
  "vuelo.radio.enOtra":
    "No oímos al controlador porque la radio está en otra frecuencia. La de antes quedó al lado: tocá el botón del medio y volvemos a ella.",
  /*
   * **Y la bajada con su QNH** (H184), en Taguató: el control autoriza bajar
   * hasta la altura de la raya y da la presión del aeropuerto, que se escribe
   * en la tira; la rueda del altímetro es de quien vuela. Una vez por vuelo,
   * detrás de la colación. Y al pasar la altitud de transición bajando, que
   * desde ahí la altura se cuenta con esa presión. Ver `autorizarLaBajada` y
   * `vigilarLaTransicion` en `game.ts`.
   */
  "vuelo.radio.bajadaConQnh":
    "El control nos deja bajar hasta la raya de la altura, y nos dio el QNH: la presión del aeropuerto al que vamos, escrita en la tira de la radio. Ponelo en la ventanilla del altímetro, con su rueda.",
  "vuelo.altitudDeTransicion":
    "Pasamos la altitud de transición: desde acá para abajo, la altura se cuenta con la presión del aeropuerto. Mirá que la ventanilla del altímetro tenga el QNH que nos dio el control.",
  /*
   * **Y qué es un rombo, la primera vez que sale uno.** No es un aviso —un
   * TCAS no avisa de quien no se acerca— sino la explicación de un dibujo
   * que aparece en la pantalla sin que nadie lo nombre: se preguntó jugando
   * si uno que se cruzaba era peligroso o no. El rombo hueco con su «+10» ya
   * lo decía, pero eso hay que saber leerlo. Ver `explicarElTrafico` en
   * `game.ts`.
   */
  "vuelo.traficoArriba":
    "Ese rombo del mapa es otro avión. Va más alto que nosotros: no nos molesta",
  "vuelo.traficoAbajo":
    "Ese rombo del mapa es otro avión. Va más bajo que nosotros: no nos molesta",
  "vuelo.traficoNivel":
    "Ese rombo del mapa es otro avión. Va a nuestra altura, pero lejos: lo vamos mirando",
  /*
   * **Y las luces de otro avión de noche**, contadas con calma la primera vez
   * del vuelo que se le ven a uno de delante. La clave la elige
   * `queLucesSeLeVen` y lo que se ve lo pinta su tarjeta; esto es lo que dice
   * la instructora, solo con su grabación. La regla entera va la primera vez
   * de la partida, delante. Ver `contarLasLucesDeNoche`.
   */
  "vuelo.lucesDeNoche.deFrente":
    "Mirá ese avión: la luz verde a tu izquierda y la roja a tu derecha. Eso quiere decir que viene hacia nosotros. Para eso llevan luces los aviones: para verse a tiempo.",
  "vuelo.lucesDeNoche.seAleja":
    "¿Ves esa luz blanca sola? Es la cola de otro avión: se está alejando de nosotros.",
  "vuelo.lucesDeNoche.cruzaIzquierda":
    "Ese avión nos enseña su luz roja: lo vemos por su lado izquierdo, y va pasando hacia tu izquierda.",
  "vuelo.lucesDeNoche.cruzaDerecha":
    "Ese avión nos enseña su luz verde: lo vemos por su lado derecho, y va pasando hacia tu derecha.",
  "vuelo.lucesDeNoche.regla":
    "De noche, todos los aviones llevan las mismas luces: roja en la punta del ala izquierda, verde en la derecha y blanca atrás. Mirándolas se sabe hacia dónde va cada uno.",
  /*
   * **La información de tráfico, dicha en casa.** Es lo que en los peldaños
   * de arriba dice la torre —«traffic, two o'clock, one thousand feet
   * above»— y aquí lo cuenta la instructora: dónde mirar y una pregunta, que
   * es lo que enseña a buscar a otro avión con los ojos. Sin «cuidado»: no es
   * un aviso, es un vecino. Y detrás no se pregunta si se ve, que desde la
   * cabina no se ve. Ver `flight/informacion-de-trafico.ts`.
   */
  "vuelo.otroAvion.delante.arriba": "Adelante y más arriba va otro avión. ¿Lo ves?",
  "vuelo.otroAvion.delante.nivel": "Adelante, a nuestra altura, va otro avión. ¿Lo ves?",
  "vuelo.otroAvion.delante.abajo": "Adelante y más abajo va otro avión. ¿Lo ves?",
  "vuelo.otroAvion.derecha.arriba": "Arriba a la derecha va otro avión. ¿Lo ves?",
  "vuelo.otroAvion.derecha.nivel": "A la derecha, a nuestra altura, va otro avión. ¿Lo ves?",
  "vuelo.otroAvion.derecha.abajo": "Abajo a la derecha va otro avión. ¿Lo ves?",
  "vuelo.otroAvion.izquierda.arriba": "Arriba a la izquierda va otro avión. ¿Lo ves?",
  "vuelo.otroAvion.izquierda.nivel": "A la izquierda, a nuestra altura, va otro avión. ¿Lo ves?",
  "vuelo.otroAvion.izquierda.abajo": "Abajo a la izquierda va otro avión. ¿Lo ves?",
  "vuelo.otroAvion.detras.arriba": "Detrás de nosotros, más arriba, va otro avión. No hace falta hacer nada",
  "vuelo.otroAvion.detras.nivel": "Detrás de nosotros, a nuestra altura, va otro avión. No hace falta hacer nada",
  "vuelo.otroAvion.detras.abajo": "Detrás de nosotros, más abajo, va otro avión. No hace falta hacer nada",
  /*
   * **Las aves en la final**, en los dos peldaños de arriba. La torre avisa
   * por radio en inglés, como lo haría una de verdad, y detrás la
   * instructora cuenta qué ha dicho y qué se hace — con calma, que no es una
   * emergencia sino una maniobra. Lo que no parece: ante un ave de frente se
   * sube, porque las aves asustadas se tiran hacia abajo. Ver
   * `flight/aviso-de-aves.ts`.
   */
  "vuelo.aves.porQueSubir":
    "La torre avisa que hay pájaros en la final. Si ves alguno de frente, subí un poquito: cuando se asustan, los pájaros se tiran para abajo",
  /*
   * **Y la uve, que es la estela al revés.** Cada ave va en el aire que sube
   * junto a la punta del ala de la de delante; los aviones, ese mismo
   * remolino, lo esquivan. Se dice una vez, la primera que se ve una. Ver
   * `mirarLasUves` en `game.ts` y `separacionDeTorbellinos` en
   * `flight/estela.ts`.
   */
  "vuelo.aves.enUve":
    "¡Mirá, pájaros volando en V! Cada uno va en el aire que sube junto a la punta del ala del de adelante. Los aviones hacemos al revés: ese remolino lo esquivamos",
  /*
   * Y lo que pone la tarjeta: cuando avisa la torre, y cuando la bandada ya
   * está de frente. No se dicen —la voz es la de la torre y la de la
   * instructora—, se leen.
   */
  "aves.enLaFinal": "Pájaros en la final",
  "aves.deFrente": "Pájaros de frente: subí un poco",
  /**
   * **«De golpe» y no «rápido».** Decía «bajás muy rápido», y justo después de
   * «venís lento: metéle gas» eso se oye como lo contrario: «le meto gas y
   * "bajás muy rápido"… ¿qué se supone que tengo que hacer?». Es el ritmo de
   * bajada, no la velocidad, y la frase lo dice. Yendo lento, lo que explica
   * el *sink rate* es la de ir lento: ver `cantarLaActitud`.
   */
  "vuelo.bajasRapido": "Bajás muy de golpe: levantá un poco la nariz",
  "vuelo.muyInclinado": "Estás muy inclinado: enderezá las alas",
  "vuelo.pilotoSuelto": "Se soltó el piloto automático",
  /*
   * **El automático y los gases, contados.** La nivelada de los peldaños de
   * abajo al llegar a la ventanilla por debajo del crucero —arriba lo cuenta
   * el paso del crucero—, los gases que van con el automático en un reactor,
   * soltarlos tocando el motor y el automático que se suelta para aterrizar a
   * mano, en vez del «se soltó» de cuando se suelta sin querer. Cada una, solo
   * con su grabación. Ver `sostenerElNivel`, `ponerPilotoAutomatico` y
   * `soltarLosGases` en `game.ts`.
   */
  "vuelo.niveladaAsistida":
    "Llegamos a la altura de la ventanilla y el avión se queda acá solo. Ahora el motor es velocidad: más motor, más rápido.",
  "vuelo.gasesAutomaticos":
    "En este avión el automático también lleva el motor: mirá cómo la palanca se mueve sola para ir a la velocidad de la marca rosa.",
  "vuelo.gasesSueltos":
    "Tocaste el motor: ahora la velocidad la llevás vos. El automático sigue con la altura.",
  "vuelo.automaticoParaAterrizar":
    "Soltamos el automático para aterrizar a mano. Seguí la senda, como venía él.",
  /*
   * **El cambio de modo que hay que leer** (H207, issue #95): el automático
   * del reactor cambia de nivel con el motor fijo, y la velocidad deja de
   * llevarla el motor y la lleva la nariz. La primera vez en el vuelo y en los
   * peldaños de abajo; con el FMA a la vista, la que lo lee, y sin él, la que
   * señala la palanca. Ver `leerElCambioDeModo` en `game.ts`.
   */
  "vuelo.modo.flchSube":
    "Cambió el modo: arriba dice FLCH. Subimos a la altura de la ventanilla con el motor fijo, y la velocidad la lleva la nariz.",
  "vuelo.modo.flchSube.sinVer":
    "El automático sube con el motor fijo: mirá la palanca, que se fue sola. La velocidad ahora la lleva la nariz.",
  "vuelo.modo.flchBaja":
    "Cambió el modo: arriba dice FLCH. Bajamos a la altura de la ventanilla con el motor al mínimo, y la velocidad la lleva la nariz.",
  "vuelo.modo.flchBaja.sinVer":
    "El automático baja con el motor al mínimo: mirá la palanca, que se fue sola. La velocidad ahora la lleva la nariz.",
  /*
   * Y la ventanilla en la final, que solo cambia con el automático bajando por
   * la senda: lo cuenta en Taguató, el único peldaño donde cambia y todavía se
   * explica. Ver `ponerLaFrustradaEnLaVentanilla`.
   */
  "vuelo.ventanillaFrustrada":
    "El automático ya baja por la senda. En la ventanilla ponemos la altura de irse al aire, por si hay que subir: bajar, lo manda la senda.",
  /*
   * Al apretar el botón en tierra. No es un error de quien juega: un piloto
   * automático de verdad no engancha con peso en las ruedas. Ver
   * `sePuedeConectar`.
   */
  "vuelo.pilotoEnTierra": "El piloto automático se conecta en el aire",
  /*
   * Al pasar por el punto de descenso del plan de vuelo. Con calma: no es un
   * aviso de que algo va mal, es la parte del viaje que toca ahora. En cabina
   * lo canta la tripulación en inglés, *top of descent*. Ver
   * `flight/ruta.ts`.
   */
  "vuelo.empezamosABajar": "Empezamos a bajar: despacito, hasta la pista",
  /*
   * **La altura de la torre, en la ventanilla.** En los peldaños de abajo la
   * pone la instructora y lo cuenta: la primera vez entero, las siguientes en
   * corto. En Guyrami no hay automático ni ventanilla que girar: hay la raya
   * de la cinta. Ver `autorizarAltura` en `game.ts`.
   */
  "vuelo.alturaDeLaTorre":
    "La torre nos dio hasta dónde subir. La puse en la ventanilla de la altura, en magenta: subimos hasta ahí y nos quedamos.",
  "vuelo.alturaDeLaTorreRaya": "La torre nos dice hasta dónde subir: hasta la raya de la altura.",
  "vuelo.otraAlturaDeLaTorre": "La torre nos deja subir otro poco. Ya puse la altura nueva.",
  /*
   * Y en Taguató, detrás, el porqué de mirarla entre dos (H232), hasta que
   * se sabe. Ver `flight/cruce-de-la-ventanilla.ts`.
   */
  "vuelo.cruce.comprobala":
    "Ahora comprobala vos: tocá la ventanilla y mirá si dice lo mismo que la torre. Uno la pone y el otro la mira: si uno se equivoca, el otro lo ve.",
  /*
   * **Y la velocidad, con la altura**, la primera vez: subir es ir a una
   * altura **a una velocidad**, y sin la segunda mitad no se sabe si se va
   * rápido o despacio. Detrás, en Taguató, la cifra: «Son {n} kilómetros por
   * hora». Solo con su grabación; sin ella, la de siempre. Ver
   * `autorizarAltura` en `game.ts`.
   */
  "vuelo.alturaDeLaTorreRayaYMarca":
    "La torre nos dice hasta dónde subir: hasta la raya de la altura. Y la velocidad en la marca rosa.",
  "vuelo.alturaDeLaTorreYMarca":
    "La torre nos dio hasta dónde subir. La puse en la ventanilla de la altura, en magenta: subimos hasta ahí con la velocidad en la marca rosa, y nos quedamos.",
  /*
   * Y el tono del avisador de altitud, contado detrás de la máquina y una sola
   * vez: ver `sonarElAvisador` en `game.ts`.
   */
  "vuelo.tonoDeAltitudCerca":
    "Ese tono avisa que ya casi llegamos a la altura de la ventanilla. Ahí se nivela.",
  "vuelo.tonoDeAltitudFuera":
    "Ese tono avisa que nos fuimos de la altura de la ventanilla. Volvé despacito.",
  /*
   * Y a tiempo, si se sube por encima del plan: «si la comandante dice que
   * vamos a ir a diez mil pies y yo subo hasta doce mil, bajar me costó».
   */
  "vuelo.masAltoQueElPlan":
    "Vamos más alto que el plan: hay más para bajar, así que vamos a empezar a bajar antes.",
  "palabra.aBajar": "A bajar",
  // Irse al aire no es fallar: es la decisión buena, y así se dice.
  "vuelo.mandanFrustrar": "Pista ocupada. Subí y volvé por el circuito",
  /*
   * **Y por qué se quita un permiso ya dado**, que a los cuatro años es lo
   * raro: «¿no me había dejado?». En lugar de la de arriba cuando el permiso se
   * había oído. Ver `mandaronIrseAlAire` en `game.ts`.
   */
  "vuelo.permisoAnulado":
    "La torre nos había dejado aterrizar, pero entró un avión en la pista. Con la pista ocupada no se aterriza: subimos y volvemos por el circuito.",
  /*
   * **Y el que va a salir tapa la calle por la que dejaríamos la pista**: la
   * torre nos pide una vuelta entera para que salga él, o, si ya no hay
   * sitio, nos manda al aire. Esperar en el aire no es un castigo: es lo que
   * se hace para que la pista sea de uno por vez. Ver
   * `flight/salida-tapada.ts`.
   */
  "vuelo.vueltaPorTuSalida":
    "La torre nos pide dar una vuelta entera: hay un avión esperando para salir justo por donde vamos a dejar la pista. Damos la vuelta, sale él, y volvemos.",
  "vuelo.vueltaHecha": "Vuelta entera. Ahora sí, volvemos a la pista.",
  "vuelo.alAirePorTuSalida":
    "Hay un avión esperando para salir justo por donde vamos a dejar la pista. Subimos, sale él, y volvemos por el circuito.",
  /*
   * Y a los mínimos sin el permiso de la torre, con la pista libre: el porqué
   * no es la pista. Ya no se dice —la torre no manda al aire por su propio
   * retraso: a los mínimos el permiso llega a la vista— y por eso no se
   * graba. Ver `HABLADOS` en `scripts/frases-para-grabar.mjs`.
   */
  /*
   * La cota de la pista de llegada, en el peldaño de los números: el número va
   * en la tarjeta; la voz lo cuenta sin él, para que valga en cualquier campo,
   * y con la carta y los mínimos, que es lo que se lee con ese número. Ver
   * `contarLaCotaDeLaPista` en `game.ts`.
   */
  "hud.cotaDeLaPista":
    "La pista a la que vamos está a {cota} sobre el mar: lo que marca el altímetro menos eso es lo alto que vas sobre ella",
  "vuelo.cotaDeLaPista":
    "Mirá la carta: al lado de la pista dice a cuánto está sobre el mar. Lo que marca el altímetro menos eso es lo alto que vamos sobre la pista, y con eso se ponen los mínimos",
  "vuelo.sinPermisoEnLosMinimos":
    "La torre no te dio permiso para aterrizar. Sin permiso no se aterriza: subí y volvé por el circuito",
  "percance.ocupada": "La pista estaba ocupada y te dijeron que no bajaras",
  "vuelo.puedeVolver": "La torre te deja volver a intentarlo",
  // Y en la pista de casa, donde no hay torre que deje nada: se ve.
  "vuelo.puedeVolverSinTorre": "La pista ya está libre: volvé a intentarlo",
  /*
   * Y tu permiso para aterrizar, en la tarjeta verde. No lo dice la
   * instructora: lo dice la torre, «podés aterrizar», y esto es lo que se lee
   * mientras tanto. Ver `autorizarElAterrizaje` en `game.ts`.
   */
  "vuelo.puedeAterrizar": "La torre te deja aterrizar",
  "vuelo.puedeAterrizarSinTorre": "Ahora sí: podés aterrizar",
  // Y donde un AFIS te dice que la pista está libre: nadie te autoriza.
  "vuelo.puedeAterrizarAfis": "La pista está libre: si venís bien, aterrizá",
  "vuelo.frustrada": "¡Bien hecho! Te fuiste al aire. Probá de nuevo",
  /*
   * **Y estos tres hablan como habla una persona.**
   *
   * Se pidió tal cual: «más natural, que me diga que baje, que estoy alto y
   * así, como diría una instructora». Así que ninguno nombra el aro — el aro es
   * el dibujo con el que el juego lo enseña, y lo que se corrige es la altura
   * **para la pista**, que es lo que se está mirando. Sus otras formas están en
   * `audio/variantes.ts`.
   */
  "vuelo.aroAlto": "Venís un poco alto. Bajá suave",
  "vuelo.aroBajo": "Venís un poco bajo. Subí suave",
  "vuelo.corregido": "¡Eso es! Así venís bien",
  "circuito.subida": "Subí derecho por el eje",
  "circuito.cruzado": "Girá a la izquierda: volvemos a la pista",
  "circuito.encola": "Volá al lado de la pista, con ella a tu izquierda",
  /*
   * **Y por la derecha, donde el campo lo publica así**: La Gomera por la 09,
   * La Palma por la 36, Tenerife Sur por la 07… siempre del lado del mar.
   * Con la frase de la izquierda, la frustrada de La Gomera mandaba girar
   * hacia la isla. La instructora las dice solo con su grabación: sin
   * ella hablan el dibujo y la raya. Ver `tramoDeCircuito` en `game.ts`.
   */
  "circuito.cruzado.derecha": "Girá a la derecha: volvemos a la pista",
  "circuito.encola.derecha": "Volá al lado de la pista, con ella a tu derecha",
  "circuito.base": "Girá otra vez y empezá a bajar: ya vamos a aterrizar",
  "vuelo.papiAlto": "Luces blancas: vas alto, bajá",
  "vuelo.lentoYBajo": "Venís lento: metéle gas",
  "vuelo.papiBajo": "Luces rojas: vas bajo, subí",
  "vuelo.papiBien": "Dos rojas y dos blancas: vas bien",
  /*
   * **Y el APAPI**, el PAPI corto de los campos chicos: dos luces, y la senda
   * es una de cada. Alto y bajo se dicen igual —luces blancas, luces rojas—.
   * Ver `apapi` en `world/sendas-publicadas.ts`.
   */
  "vuelo.apapiBien": "Una roja y una blanca: vas bien",
  /*
   * **Los consejos de la bajada y la final: la acción y el objetivo.**
   *
   * «No es que la instructora me corrija, es que no sé lo que tengo que
   * hacer.» Cada uno nombra **un solo mando** —el gas, la nariz, lo que
   * frena— y **hasta dónde**: la marca rosa de la cinta, dos blancas y dos
   * rojas del PAPI, el rombo en el medio, la marca rosa del variómetro.
   * Los decide uno solo, `flight/consejo-de-la-bajada.ts`, que espera a que el
   * avión responda antes de volver a corregir.
   *
   * Se dicen solo con su grabación; sin ella, la grabada que nombra el mismo
   * mando, y la tarjeta enseña esa misma frase. Ver `decirElConsejo` en
   * `game.ts`.
   *
   * **Y dicen dónde está lo que nombran** (272, 273): «el rombo rosa, el de al
   * lado de la altura», y no «el rombo», que en la pantalla hay varios; «las
   * cuatro luces de al lado de la pista»; «la marca rosa de la velocidad», que
   * rosas hay cuatro. Solo se dicen con eso a la vista, y la pieza late
   * mientras tanto; si no se ve, se dice su `.sinVer`, la misma acción sin el
   * «hasta». Ver `flight/lo-que-se-nombra.ts`.
   */
  "vuelo.consejo.masGas":
    "Un poquito más de gas, hasta la marca rosa de la velocidad. La nariz, quieta.",
  "vuelo.consejo.menosGas": "Un poquito menos de gas, hasta la marca rosa de la velocidad.",
  "vuelo.consejo.narizAbajoPapi":
    "Nariz un poquito abajo, hasta ver dos blancas y dos rojas en las cuatro luces de al lado de la pista.",
  "vuelo.consejo.narizArribaPapi":
    "Nariz un poquito arriba, hasta ver dos blancas y dos rojas en las cuatro luces de al lado de la pista.",
  // Y las del APAPI, que son dos luces: en la senda, una blanca y una roja.
  "vuelo.consejo.narizAbajoApapi":
    "Nariz un poquito abajo, hasta ver una blanca y una roja en las dos luces de al lado de la pista.",
  "vuelo.consejo.narizArribaApapi":
    "Nariz un poquito arriba, hasta ver una blanca y una roja en las dos luces de al lado de la pista.",
  "vuelo.consejo.masGasApapi":
    "Un poco bajo para la pista: un toque de gas, la nariz quieta, hasta ver una blanca y una roja en las dos luces de al lado de la pista.",
  "vuelo.consejo.menosGasApapi":
    "Un poco alto para la pista: un poquito menos de gas, la nariz quieta, hasta ver una blanca y una roja en las dos luces de al lado de la pista.",
  "vuelo.consejo.narizAbajoSenda":
    "Nariz un poquito abajo, hasta que el rombo rosa, el de al lado de la altura, quede en el medio.",
  "vuelo.consejo.narizArribaSenda":
    "Nariz un poquito arriba, hasta que el rombo rosa, el de al lado de la altura, quede en el medio.",
  "vuelo.consejo.narizArribaRitmo":
    "Nariz un poquito arriba: bajamos más suave, hasta la marca rosa del variómetro.",
  "vuelo.consejo.narizArribaSuave": "Nariz un poquito arriba, para bajar más suave.",
  "vuelo.consejo.aerofrenos": "Sacá un poco los aerofrenos, hasta la marca rosa de la velocidad.",
  "vuelo.consejo.aerofrenos.sinVer": "Sacá un poco los aerofrenos, para ir más despacio.",
  /*
   * **Las del perfil de la bajada** (el `VDEV`), que no son las de la pista:
   * por debajo del perfil no se sube, se baja más suave o se nivela, y por
   * encima y sin poder bajar más deprisa se sacan los aerofrenos, que es el
   * «DRAG REQUIRED» de Boeing. Y **las del avión de cables** sin gases
   * automáticos, que lleva la senda con el gas y la velocidad con el morro
   * (ADR 0017).
   */
  "vuelo.consejo.nivelarPerfil":
    "Vamos un poco por debajo del perfil: bajá más suave, o nivelá un momento, hasta que el rombo rosa, el de al lado de la altura, llegue al medio.",
  "vuelo.consejo.nivelarPerfil.sinVer":
    "Vamos un poco por debajo del perfil: bajá más suave, o nivelá un momento.",
  "vuelo.consejo.narizAbajoPerfil":
    "Vamos por encima del perfil: la nariz un poquito abajo, hasta que el rombo rosa, el de al lado de la altura, llegue al medio.",
  "vuelo.consejo.aerofrenosPerfil":
    "Vamos por encima del perfil y el avión ya baja todo lo que puede: sacá los aerofrenos, hasta que el rombo rosa, el de al lado de la altura, llegue al medio.",
  "vuelo.consejo.aerofrenosPerfil.sinVer":
    "Vamos por encima del perfil y el avión ya baja todo lo que puede: sacá los aerofrenos.",
  "vuelo.consejo.masGasPerfil":
    "Vamos un poco por debajo del perfil: un toque de gas, para bajar más suave, hasta que el rombo rosa, el de al lado de la altura, llegue al medio.",
  "vuelo.consejo.masGasPerfil.sinVer":
    "Vamos un poco por debajo del perfil: un toque de gas, para bajar más suave.",
  "vuelo.consejo.menosGasPerfil":
    "Vamos por encima del perfil: un poquito menos de gas, para bajar más, hasta que el rombo rosa, el de al lado de la altura, llegue al medio.",
  "vuelo.consejo.menosGasPerfil.sinVer":
    "Vamos por encima del perfil: un poquito menos de gas, para bajar más.",
  "vuelo.consejo.masGasPapi":
    "Un poco bajo para la pista: un toque de gas, la nariz quieta, hasta ver dos blancas y dos rojas en las cuatro luces de al lado de la pista.",
  "vuelo.consejo.masGasSenda":
    "Un poco bajo: un toque de gas, la nariz quieta, hasta que el rombo rosa, el de al lado de la altura, quede en el medio.",
  "vuelo.consejo.masGasSenda.sinVer": "Un poco bajo: un toque de gas, la nariz quieta.",
  "vuelo.consejo.menosGasPapi":
    "Un poco alto para la pista: un poquito menos de gas, la nariz quieta, hasta ver dos blancas y dos rojas en las cuatro luces de al lado de la pista.",
  "vuelo.consejo.menosGasSenda":
    "Un poco alto: un poquito menos de gas, la nariz quieta, hasta que el rombo rosa, el de al lado de la altura, quede en el medio.",
  "vuelo.consejo.menosGasSenda.sinVer":
    "Un poco alto: un poquito menos de gas, la nariz quieta.",
  "vuelo.consejo.masGasSuave": "Bajamos muy de golpe: un toque de gas, para bajar más suave.",
  "vuelo.consejo.narizAbajoMarca":
    "Vamos lentos: la nariz un pelín abajo, hasta la marca rosa de la velocidad.",
  "vuelo.consejo.narizArribaMarca":
    "Vamos rápidos: la nariz un pelín arriba, hasta la marca rosa de la velocidad.",
  "vuelo.consejo.narizArribaMarca.sinVer": "Vamos rápidos: la nariz un pelín arriba.",
  // Y su palabra corta, para el peldaño que lee una palabra: el mando y hacia dónde.
  "palabra.masGas": "Más gas",
  "palabra.menosGas": "Menos gas",
  "palabra.narizArriba": "Nariz arriba",
  "palabra.narizAbajo": "Nariz abajo",
  /*
   * **El «¿y ahora qué?»: el paso siguiente en cada escalón del vuelo**, con
   * su acción y su objetivo. «Ni sabía a qué velocidad debería ir ahora»,
   * llegando a La Palma a mil ochocientos pies. Los decide uno solo,
   * `flight/siguiente-paso.ts`: subir, acelerar o frenar a la marca nueva, el
   * crucero, bajar, nivelar, los flaps por su orden, el tren y la senda.
   *
   * Se dicen solo con su grabación; sin ella, la grabada que pide lo mismo
   * —«Bajá el motor», «Bajá los flaps para frenar», «Sacá el tren»,
   * «Empezamos a bajar»— y, si ninguna sirve, el paso se ve en la tarjeta
   * y en la cabina y la voz calla.
   *
   * Y como los consejos, **solo nombran lo que se ve**: con el cuadro
   * recogido, la marca rosa no está, y entonces va la `.sinVer`. Ver
   * `flight/lo-que-se-nombra.ts`.
   */
  "vuelo.paso.subir": "Subimos hasta la raya de la altura, a la velocidad de la marca rosa.",
  "vuelo.paso.subir.sinVer": "Ahora subimos hasta la altura que nos toca.",
  "vuelo.paso.acelerarGas":
    "Ya podemos ir más rápido: más gas, hasta la marca rosa de la velocidad.",
  "vuelo.paso.acelerarGas.sinVer": "Ya podemos ir más rápido: más gas.",
  "vuelo.paso.acelerarNariz":
    "Ya podemos ir más rápido: la nariz un poquito abajo, hasta la marca rosa de la velocidad.",
  "vuelo.paso.acelerarNariz.sinVer": "Ya podemos ir más rápido: la nariz un poquito abajo.",
  "vuelo.paso.frenarGas":
    "Ahora vamos más despacio: menos gas, hasta la marca rosa de la velocidad.",
  "vuelo.paso.frenarAerofrenos":
    "Ahora vamos más despacio: un poco de aerofrenos, hasta la marca rosa de la velocidad.",
  "vuelo.paso.frenarAerofrenos.sinVer": "Ahora vamos más despacio: un poco de aerofrenos.",
  "vuelo.paso.frenarNariz":
    "Ahora vamos más despacio: la nariz un poquito arriba, que así frenamos, hasta la marca rosa de la velocidad.",
  "vuelo.paso.frenarNariz.sinVer":
    "Ahora vamos más despacio: la nariz un poquito arriba, que así frenamos.",
  "vuelo.paso.mantener":
    "La marca rosa de la velocidad se movió, y ya vamos justo ahí: seguimos así.",
  "vuelo.paso.marcaDelAutomatico":
    "La marca rosa de la velocidad se movió: el automático lleva el motor hasta ella. Mirá cómo se mueve la palanca.",
  "vuelo.paso.marcaDelAutomatico.sinVer":
    "Cambió la velocidad que toca: el automático lleva el motor solo. Mirá cómo se mueve la palanca.",
  "vuelo.paso.crucero":
    "Ya estamos arriba: gas de crucero, hasta la marca del motor. Así vamos a la velocidad de la marca rosa.",
  "vuelo.paso.crucero.sinVer": "Ya estamos arriba: gas de crucero, hasta la marca del motor.",
  "vuelo.paso.cruceroConAutomatico":
    "Ya estamos arriba: gas de crucero, hasta la marca del motor. Y si querés, poné el piloto automático: es el botón que late.",
  "vuelo.paso.cruceroConGases":
    "Ya estamos arriba. El automático pone el gas de crucero: mirá cómo la palanca va sola a la marca del motor.",
  /*
   * **Y arriba, si el avión se queda solo a la altura**, que lo diga: es la
   * nivelada de los peldaños de abajo, una ayuda para aprender y no algo que
   * haga el avión. Sin decirlo, «se estabilizó solo» y no se sabía por qué.
   * Ver `sostenerElNivel` en `game.ts`.
   */
  "vuelo.paso.cruceroSolo":
    "Ya estamos arriba, y el avión se queda solo a esta altura: es una ayuda para aprender. Ahora gas de crucero, hasta la marca del motor.",
  "vuelo.paso.cruceroSolo.sinVer":
    "Ya estamos arriba, y el avión se queda solo a esta altura: es una ayuda para aprender. Ahora gas de crucero.",
  "vuelo.paso.cruceroSoloConAutomatico":
    "Ya estamos arriba, y el avión se queda solo a esta altura: es una ayuda para aprender. Gas de crucero, hasta la marca del motor; y si querés, poné el piloto automático: es el botón que late.",
  "vuelo.paso.bajar":
    "Empezamos a bajar: menos gas, y bajamos despacito hasta la raya de la altura.",
  "vuelo.paso.bajarConAutomatico":
    "Empezamos a bajar. El automático baja por la senda hasta la raya de la altura: vos mirá que la velocidad siga en la marca rosa.",
  "vuelo.paso.nivelar":
    "Llegamos a la raya de la altura: nos quedamos acá, nivelados, hasta que la senda nos venga a buscar.",
  "vuelo.paso.nivelar.sinVer":
    "Llegamos a la altura que toca: nos quedamos acá, nivelados, hasta que la senda nos venga a buscar.",
  "vuelo.paso.flaps1": "Los primeros flaps, una muesca, y a la marca rosa de la velocidad.",
  "vuelo.paso.flaps2": "Otra muesca de flaps, y a la marca rosa de la velocidad.",
  "vuelo.paso.flaps3": "Los flaps de aterrizar, abajo del todo, y a la marca rosa de la velocidad.",
  "vuelo.paso.tren": "Sacá el tren, que ya vamos a aterrizar.",
  "vuelo.paso.recogerAerofrenos": "Ya vamos a la marca rosa de la velocidad: aerofrenos adentro.",
  "vuelo.paso.recogerAerofrenos.sinVer":
    "Ya vamos a la velocidad que toca: aerofrenos adentro.",
  "vuelo.paso.senda":
    "Ya estamos en la final: la nariz por la senda, y la velocidad en la marca rosa.",
  "vuelo.paso.senda.sinVer": "Ya estamos en la final: la nariz por la senda.",
  /*
   * Y en la final de Guyrami, **quién lleva el gas**: el avión que lleva gases
   * automáticos los usa; en el que no, lo lleva la instructora, que es una
   * ayuda del peldaño y no del avión. Ver `sostenerLaVelocidadDeLaFinal` en
   * `game.ts`.
   */
  "vuelo.paso.sendaConGases":
    "Ya estamos en la final. El avión lleva el motor, para ir a la marca rosa de la velocidad: vos llevá la nariz por la senda.",
  "vuelo.paso.sendaConGases.sinVer":
    "Ya estamos en la final. El avión lleva el motor: vos llevá la nariz por la senda.",
  "vuelo.paso.sendaConAyuda":
    "Ya estamos en la final. Yo te llevo el motor, para ir a la marca rosa de la velocidad: vos llevá la nariz por la senda.",
  "vuelo.paso.sendaConAyuda.sinVer":
    "Ya estamos en la final. Yo te llevo el motor: vos llevá la nariz por la senda.",
  "vuelo.paso.gasTuyo": "Tocaste el motor: ahora la velocidad la llevás vos, hasta la marca rosa.",
  "vuelo.paso.gasTuyo.sinVer": "Tocaste el motor: ahora la velocidad la llevás vos.",
  /*
   * **Y el número de la marca, dicho en el peldaño de las cifras** (punto
   * 115), detrás del paso de velocidad que lo pide: una frase entera por
   * cifra, montada con su hueco como las alturas de la torre. Las cifras que
   * se graban son las que el juego puede pedir: ver
   * `flight/velocidad-dicha.ts`.
   */
  "vuelo.paso.velocidad": "Son {n} kilómetros por hora.",
  "palabra.crucero": "Crucero",
  "palabra.nivela": "Nivelá",
  "palabra.laSenda": "La senda",
  /*
   * **La cota de la pista, empezada la bajada**: «¿cuánto tengo que bajar?».
   * Sin el número, para que valga en cualquier campo: el número va debajo de
   * la cinta de altitud y en la tarjeta.
   */
  "vuelo.paso.cotaAlMar":
    "La pista a la que vamos está casi a nivel del mar: lo que marca el altímetro es casi todo lo que nos queda por bajar.",
  "vuelo.paso.cotaEnAlto":
    "La pista a la que vamos está más alta que el mar: lo que nos queda por bajar es lo que marca el altímetro menos la cifra de la pista, la de abajo de la altura.",
  "palabra.pista": "Pista",
  "palabra.asi": "Así",
  "palabra.alViento": "¡Al viento!",
  "palabra.elRumbo": "El rumbo",
  "palabra.aerofrenosAdentro": "Aerofrenos adentro",
  // Lo que dice el dibujo de quién lleva el gas, para quien no lo ve.
  "hud.gasDelAvion": "El avión lleva el motor",
  "hud.gasDeLaAyuda": "La instructora lleva el motor",
  "vuelo.bulto": "Por ahí no se pasa: hay un edificio",
  // El final del vuelo. Ninguno es un reproche: ver flight/reconocimiento.ts.
  // La fila de avioncitos de la pantalla de fin: media hora cada uno.
  /*
   * ── El menú de pausa ────────────────────────────────────────────────────
   *
   * Tres puertas y ninguna palabra obligatoria: los dibujos ya las cuentan.
   * El texto aparece solo en los peldaños que leen, como en todas partes.
   */
  "pausa.titulo": "El vuelo está parado",
  "pausa.seguir": "Seguir volando",
  "pausa.reiniciar": "Empezar de nuevo",
  "pausa.hangar": "Volver al hangar",
  "hud.pausa": "Parar el juego",
  // El botón ⏩ de la escena de pasaje: solo icono; esto es para quien no ve la pantalla.
  "hud.adelantar": "Adelantar el viaje",
  "hud.camara": "Cambiar de vista",
  "hud.gafas": "Gafas de sol",
  "hud.fisica": "Gafas de física: mirá las fuerzas que mueven el avión",
  "hud.fisica.aoa": "ángulo de ataque",
  // La curva de potencia de las gafas: la palabra sola en Tukã, la glosa entera desde Taguató.
  "hud.fisica.potencia.corta": "Motor",
  "hud.fisica.potencia": "lo que pide volar nivelado",
  "hud.fisica.potencia.aFondo": "lo que da a fondo",
  /* El tirador del cuadro de mandos. Lo pidió quien juega: «un botón para
     bajarlo o volver a mostrarlo». */
  /* El cartel de la pantalla de pie: el dibujo lo dice todo, esto acompaña.
     Ver `.gira` en style.css. */
  "hud.gira": "Girá la pantalla",
  "hud.bajarCuadro": "Bajar el tablero",
  /*
   * **La lista antes de aterrizar**, en la tarjeta: armar los aerofrenos y
   * el autofreno. Son rótulos y no se dicen todavía: la voz está pendiente
   * de grabar. Ver PENDIENTE-VOCES-aterrizaje.md y
   * `flight/palanca-de-aerofrenos.ts`.
   */
  "hud.armaAerofrenos": "Armá los aerofrenos y el autofreno",
  "hud.aerofrenosArmados": "Aerofrenos y autofreno armados: los armé yo",
  /*
   * **El TERR INHIBIT**, en la tarjeta: lo hizo quien va al lado, en los
   * peldaños de abajo, o lo pide la lista, en el de cabina. El rótulo del botón
   * no se traduce. Ver `atenderAlTerrInhibit` en `game.ts`.
   */
  "hud.terrInhibitApagado":
    "TERR INHIBIT: el avión no conoce esta pista, y le apagué el aviso de los cerros de adelante",
  "hud.terrInhibitPrendido": "Ya lejos de esa pista: el avión vuelve a avisar de los cerros de adelante",
  // El anillo turbillonario, en la tarjeta: lo que pasa y lo que se hace. Ver `vuelo.anillo`.
  "hud.anillo": "Te hundís en el viento de tu rotor: cíclico adelante y ganá velocidad",
  "hud.altitudMaxima": "Más arriba de lo que tiene aprobado este avión: bajá tranquilo un poco",
  "hud.pulsaTerrInhibit": "Esta pista no está en la base del TAWS: apretá TERR INHIBIT",
  "hud.sueltaTerrInhibit": "A más de quince millas de la pista: volvé a apretar TERR INHIBIT",
  "hud.pilotoAutomatico": "Piloto automático",
  /*
   * La glosa de cada modo del FMA, en pequeño debajo del rótulo, que no se
   * traduce (H207). Cortas: caben en un tercio de la franja. Ver
   * `ui/glosas-del-fma.ts`.
   */
  "hud.fma.velocidad": "motor a la marca",
  "hud.fma.empuje": "motor de subida",
  "hud.fma.ralenti": "motor al mínimo",
  "hud.fma.rumboFijo": "rumbo de ahora",
  "hud.fma.rumboMarcado": "rumbo marcado",
  "hud.fma.eje": "eje de la pista",
  "hud.fma.alturaFija": "altura fija",
  "hud.fma.ritmo": "sube o baja a ritmo",
  "hud.fma.nariz": "nariz a la marca",
  "hud.fma.senda": "por la senda",
  "hud.fma.sendaDeLaPista": "senda de la pista",
  /*
   * El compensador. Solo lo lee un lector de pantalla: en la pantalla hay una
   * aguja y el rótulo «TRIM», que es lo que pone en la cabina y no se
   * traduce. Ver la regla 3 de AGENTS.md.
   */
  "hud.trimArriba": "Compensador, morro arriba",
  "hud.trimAbajo": "Compensador, morro abajo",

  /*
   * El aviso de versión nueva. Corto porque es un botón pequeño en una
   * esquina, y con la flecha circular al lado, que es lo que se entiende sin
   * leer. Ver `avisarDeLaVersionNueva` en `service-worker.ts`.
   */
  "version.nueva": "Hay una versión nueva",

  /*
   * Cuando se pide cambiar de avión y no hay otro que quepa en esta pista.
   * Una tecla que no hace nada se aprieta más fuerte; ésta contesta, y lo que
   * contesta es la lección: manda la pista. Ver `cycleAircraft`.
   */
  "avion.noCabeAqui": "En esta pista no cabe otro avión",
  /*
   * Cambiar de avión es empezar un vuelo con otro, y eso se hace en tierra y
   * parado, como en cualquier aeropuerto. Ver `cycleAircraft`.
   */
  "avion.cambiarParado": "Para cambiar de avión, pará en tierra",
  "hud.mandarCinturon": "Cartel del cinturón",
  "hud.baliza": "Baliza",
  "hud.subirCuadro": "Subir el tablero",
  // El cuadro del teléfono: cada losa pone grande su pantalla, y las dos
  // teclas de la ventanilla ALT. Ver ui/cuadro-telefono.ts.
  "hud.telGrande": "Ver la pantalla en grande",
  "hud.altBajar": "Bajar la altura pedida",
  "hud.altSubir": "Subir la altura pedida",
  /*
   * El botón de los cuatro puntos que recoge los demás en el teléfono, y el
   * de la pantalla completa que va dentro. Solo los lee un lector de
   * pantalla: en la pantalla son dibujos. Ver `ui/pantalla-completa.ts`.
   */
  "hud.volumen": "Volumen",
  "hud.menu": "Más botones",
  "hud.pantallaCompleta": "Pantalla completa",
  "hud.salirPantallaCompleta": "Salir de pantalla completa",
  /*
   * En el iPhone la pantalla completa no se pide: se consigue abriendo el
   * juego desde su ícono. «Agregar a inicio» es como lo dice el iPhone en
   * español de Latinoamérica, que es lo que va a leer quien lo busque. Y el
   * «•••», porque el Safari de ahora guarda Compartir ahí, como ya decía la
   * línea de los ajustes. Ver `ui/anadir-a-inicio.ts`.
   */
  "inicio.pasos":
    "Para jugar a pantalla completa: tocá Compartir (o «•••» y Compartir) y después «Agregar a inicio».",
  "inicio.cerrar": "Cerrar",
  /*
   * **Las teclas que tocan**: la tecla que pide el paso, en un lado. No se
   * dicen: se leen, y en el peldaño que no lee queda solo el visto. Ver
   * `ui/teclas-que-tocan.ts`.
   */
  "teclas.queTocan": "La tecla que toca",
  "teclas.yaMeLoAprendi": "Ya me lo aprendí",
  "teclas.yaLaSe": "Ya la sé",
  "ajustes.teclasQueTocan": "Las teclas que ya te aprendiste no salen más.",
  "ajustes.teclasQueTocan.volver": "Volver a mostrarlas",
  "ajustes.explicacionDelParte": "La tarjeta del tiempo ya no se explica en voz.",
  "ajustes.explicacionDelParte.volver": "Volver a explicarla",
  "ajustes.explicacionDeLasTeclas": "La pantalla de las teclas ya no se explica en voz.",
  "ajustes.explicacionDeLasTeclas.volver": "Volver a explicarla",
  "ajustes.explicacionDelFinal": "El final del vuelo ya no se explica en voz.",
  "ajustes.explicacionDelFinal.volver": "Volver a explicarlo",
  "ajustes.explicacionDeLaConsola": "La pantalla del asiento ya no se explica en voz.",
  "ajustes.explicacionDeLaConsola.volver": "Volver a explicarla",
  "ajustes.explicacionDeLaCruz": "El juego de la Cruz del Sur ya no se explica en voz.",
  "ajustes.explicacionDeLaCruz.volver": "Volver a explicarlo",
  "ajustes.explicacionDelAdelanto": "El botón de adelantar el viaje ya no se explica en voz.",
  "ajustes.explicacionDelAdelanto.volver": "Volver a explicarlo",
  "ajustes.explicacionDelTractor": "La vuelta a la raya con el tractor ya no se explica en voz.",
  "ajustes.explicacionDelTractor.volver": "Volver a explicarlo",
  "ajustes.explicacionDeVolverACasa": "La flecha de casa ya no se explica en voz cuando te alejás.",
  "ajustes.explicacionDeVolverACasa.volver": "Volver a explicarla",
  "ajustes.inicio":
    "En el iPhone, el juego va a pantalla completa abierto desde su ícono: en Safari tocá Compartir (o «•••» y Compartir), elegí «Agregar a inicio» y abrilo desde ahí.",
  "gafas.ganadas": "¡Tus gafas de sol!",
  "gafas.puestas": "Gafas puestas",
  "gafas.quitadas": "Gafas quitadas",
  "fin.horas": "Lo que llevás volado",
  "fin.llegaste": "¡Llegaste! Ya estás en casa",
  "fin.bien": "¡Buen vuelo!",
  "fin.muyBien": "¡Gran vuelo!",
  "fin.otra": "Otro vuelo",
  /*
   * El botón del vuelo siguiente en el panel del final, para quien lee: el
   * mapa con la raya y el avión que sigue lo dicen sin leer. Ver
   * `ofrecerElSiguiente` en `ui/hud.ts`.
   */
  "rotulo.seguir": "Seguir a {campo}",
  "fin.redondo": "¡Vuelo redondo! No se puede hacer mejor",
  "vuelo.aterrizado": "Frená",
  "vuelo.abandonando": "Salí de la pista, que viene otro",
  /*
   * Y en la pista de casa, sin apuro: ahí no viene nadie detrás. Con quien
   * te sale a buscar, si sale. Ver `guionSinTorre`.
   */
  "vuelo.abandonandoSinPrisa": "Sin apuro: salí de la pista y volvé a casa",
  "vuelo.abandonandoConLaBici":
    "Sin apuro: salí de la pista y seguí a Jazlyn, que vino a buscarte en bici",
  // Y en una pista pública sin torre, que no es casa: Ayolas.
  "vuelo.abandonandoSinTorre": "Sin apuro: salí de la pista y andá a la plataforma",
  "vuelo.pistaLibre": "¡Pista libre! Bien hecho",
  "vuelo.aPlataforma": "Volvé a tu lugar",
  "vuelo.enPuesto": "Llegaste. Apagá el motor",
  "vuelo.enPuesto.varios": "Llegaste. Apagá los motores",
  /*
   * **La seña de cortar motores, sola.** «Llegaste» va después de apagar: en
   * el orden de la OACI primero se corta y luego se termina. Solo con su
   * grabación; sin ella, la de arriba. Ver el oyente de `gestoDelSenalero`.
   */
  "vuelo.cortaMotores": "Te hace la seña de cortar: apagá el motor",
  "vuelo.cortaMotores.varios": "Te hace la seña de cortar: apagá los motores",
  "vuelo.apagado": "¡Vuelo terminado!",
  "vuelo.fuera": "Volvé a la raya verde",
  "vuelo.roto": "Se rompió. Volvemos a empezar",
  "vuelo.rapido": "Vas muy rápido",
  "vuelo.sobrevelocidad": "Muy rápido: bajá el motor",
  "vuelo.sobrevelocidadAire": "Muy rápido para esta altura",
  /*
   * **Y los dos límites de lo que llevás sacado.**
   *
   * No son el de la estructura: un tren y unos flaps aguantan mucho menos que
   * el fuselaje, y por eso se recogen antes de acelerar. Dicen qué recoger,
   * que es lo accionable — «vas muy rápido» a secas deja a quien lo oye sin
   * saber qué tocar.
   */
  "vuelo.trenPasado": "Muy rápido con el tren fuera: metélo",
  "vuelo.flapsPasados": "Muy rápido con los flaps: recogélos",
  /*
   * **Y lo mismo, como explicación del aviso de sobrevelocidad**, detrás de
   * él y en los tres peldaños de abajo, en el avión que lo lleva: es lo que se
   * decía al pasarse, empezando por lo que es eso que suena. Ver
   * `explicacionDeLaSobrevelocidad` en `flight/aviso-de-sobrevelocidad.ts`.
   */
  "vuelo.sobrevelocidad.suena":
    "Eso que suena es el avión: te avisa que vas más rápido de lo que aguanta. Bajá el motor.",
  "vuelo.sobrevelocidadAire.suena":
    "Eso que suena es el avión: te avisa que, a esta altura, vas más rápido de lo que aguanta. Bajá el motor.",
  "vuelo.planeoRapido.suena":
    "Eso que suena es el avión: te avisa que vas más rápido de lo que aguanta. Levantá un poco la nariz.",
  "vuelo.flapsPasados.suena":
    "Eso que suena es el avión: te avisa que vas muy rápido con los flaps fuera. Recogélos.",
  "vuelo.trenPasado.suena":
    "Eso que suena es el avión: te avisa que vas muy rápido con el tren fuera. Metélo.",
  "vuelo.pediFlaps": "Bajá los flaps para frenar",
  "palabra.flaps": "Flaps",
  /*
   * **Lo que les pasa a los flaps por pasarse**, que es distinto en cada
   * avión: el reactor se protege solo y la avioneta se lleva el golpe. Ver
   * `flight/carga-de-flaps.ts`. Con calma las dos: no es una emergencia, es
   * una consecuencia.
   */
  "vuelo.alivioDeFlaps":
    "Los flaps subieron un punto solos: el avión los cuida porque vamos rápido. Bajá la velocidad y vuelven.",
  "vuelo.flapsTocados":
    "Nos pasamos de velocidad con los flaps y quedaron tocados: ya no bajan más del primer punto. En tierra los revisa el mecánico.",
  /*
   * **Y los flaps después de tocar**: arriba al dejar la pista, no en la
   * carrera. Ver `flight/despues-de-aterrizar.ts`. La lista de después del
   * aterrizaje es la del peldaño de cabina, y dice qué es de cada uno: los
   * flaps los sube quien vuela, y lo demás lo hace quien va al lado.
   */
  "vuelo.flapsEnLaCarrera":
    "Los flaps, mejor al salir de la pista: corriendo por la pista se puede tocar el tren sin querer.",
  "vuelo.flapsArribaAlSalir": "Ya salimos de la pista: ahora sí, subí los flaps.",
  "vuelo.despuesDelAterrizaje":
    "Lista de después del aterrizaje: los flaps arriba son tuyos; las luces y el transpondedor los hago yo.",
  "vuelo.alPuestoConFlaps":
    "Llegamos al puesto con los flaps fuera. No pasa nada: la próxima, subílos al dejar la pista.",
  /*
   * **Y los flaps del despegue**: la lista de antes de despegar los pide en el
   * punto de espera; en los peldaños de abajo, si no se ponen, los pone la
   * instructora y lo dice. Arriba, a su altura y su velocidad, se recogen; y si
   * se mete gas sin ellos en un avión que lo avisa, ella explica detrás qué
   * sonó. Ver `flight/flaps-de-despegue.ts`.
   */
  "vuelo.flapsParaDespegar": "Para despegar, bajá los flaps una muesca: con ellos el ala sostiene antes.",
  "vuelo.flapsDeDespeguePuestos":
    "Los flaps de despegue los puse yo: una muesca, para que el ala sostenga antes.",
  "vuelo.recogeLosFlaps": "Ya vamos altos y rápidos: subí los flaps.",
  "vuelo.losFlapsLosSubiYo": "Los flaps los subí yo: a esta velocidad el ala ya no los necesita.",
  "vuelo.avisoDeConfiguracion":
    "Eso que sonó es el avión: avisa que faltan los flaps de despegue. Bajá el motor y poné una muesca.",
  /*
   * **Y el compensador, la línea de detrás**: la franja verde es la de
   * despegue del indicador TRIM, que en tierra se pinta en él. El porqué va
   * dicho para quien no sabe qué es un compensador: soltando, el avión sigue
   * subiendo. Ver `flight/compensador-de-despegue.ts`.
   */
  "vuelo.compensadorParaDespegar":
    "Para despegar, poné el compensador en la franja verde del TRIM: así, al soltar, el avión sigue subiendo solo.",
  "vuelo.compensadorDeDespeguePuesto":
    "El compensador lo puse yo en la franja verde: así, cuando soltés, el avión sigue subiendo solo.",
  /*
   * La lista interrumpida (H206): la instructora, la primera vez que una
   * llamada deja la lista a medias; la tarjeta del interfono, sin voz.
   */
  "vuelo.listaRetomada":
    "Nos interrumpieron en medio de la lista: así se salta un paso sin querer. Por eso la lista empieza otra vez desde arriba, y lo que falta queda marcado. Y por eso, al despegar, se habla solo del vuelo.",
  "vuelo.llamaLaTripulacion": "Llama la tripulación: la cabina está asegurada.",
  "vuelo.avisoDeConfiguracionCompensador":
    "Eso que sonó es el avión: avisa que el compensador no está en la franja verde. Bajá el motor y ponelo para despegar.",
  "palabra.compensador": "Compensador",
  "palabra.llamada": "Llamada",
  /*
   * **Y la lista de después del aterrizaje, punto por punto**: lo que tiene
   * tecla lo pide la instructora y lo hace quien vuela; las luces y el
   * transpondedor los hace ella y lo dice al hacerlo. Uno detrás de otro, cada
   * uno hecho antes de pedir el siguiente. Ver `ListaDeDespuesDeAterrizar` en
   * `flight/despues-de-aterrizar.ts`.
   */
  "vuelo.despues.aerofrenos": "Los aerofrenos, adentro: bajá la palanca.",
  "vuelo.despues.luces": "Las luces las hago yo: apago las de aterrizaje y dejo la de rodaje.",
  "vuelo.despues.transpondedor": "Y el transpondedor: pongo el TCAS en espera.",
  "palabra.luces": "Luces",
  "palabra.transpondedor": "Transpondedor",
  "vuelo.meteElTren": "Metélo, el tren te frena",
  /*
   * **El aterrizaje de un reactor, contado**: la lista de los aerofrenos y el
   * autofreno —pedirla y, en los peldaños de abajo, armarlos ella—, los
   * paneles que salen al tocar o que no salen por no estar armados, la
   * reversa que ya no frena y el autofreno que se suelta con el pie. Detrás de
   * la llamada de cabina cuando la hay, nunca a la vez. Ver
   * `atenderALaListaDeAterrizaje` y `contarLaCarrera` en `game.ts`.
   */
  "vuelo.armaLosAerofrenos":
    "Antes de aterrizar, armá los aerofrenos y el autofreno: al tocar salen solos y frenamos bien",
  "vuelo.losArmeYo": "Los aerofrenos y el autofreno los armé yo, para frenar bien al tocar",
  /*
   * **Y el TERR INHIBIT, contado con calma** por quien lo pulsó, en los tres
   * peldaños de abajo: qué se apagó, por qué, y que lo de debajo sigue
   * avisando. Ver `flight/inhibir-terreno.ts`.
   */
  "vuelo.terrInhibit.apagado":
    "Esta pista el avión no la conoce, así que le apagué el aviso de los cerros de adelante. Si bajamos de más, igual nos avisa.",
  "vuelo.terrInhibit.prendido": "Ya estamos lejos de esa pista: le volví a prender al avión el aviso de los cerros.",
  /*
   * **El anillo turbillonario del helicóptero**, contado con calma en los tres
   * peldaños de abajo: qué pasa, que lo instintivo no saca, y cómo se sale. El
   * Super Puma no lleva una caja que lo avise: lo dice ella. Ver
   * `zonaDelAnillo` en `flight/helicoptero.ts` y el ADR 0026.
   */
  /*
   * La carga frágil (#29): lo que le pasa a la radio de «La creciente», dicho
   * una vez por vuelo y con calma. Ver `missions/carga.ts`.
   */
  "vuelo.carga.suave": "¡Qué toma suave! La radio llegó como nueva.",
  "vuelo.carga.golpe":
    "Ese golpe lo sintió la carga. Con la mano suave, lo que llevamos viaja tranquilo.",
  "vuelo.carga.rota":
    "La radio no aguantó tanto golpe. No pasa nada: la próxima vez, mano suave y a tocar despacio.",
  /*
   * Y la nevera de «Sangre para Concepción»: la toma suave, la nevera rajada y
   * el frío que se acaba, dichos una vez y con calma. Ver `missions/nevera.ts`.
   */
  "vuelo.carga.nevera.suave": "¡Qué toma suave! La nevera llegó como nueva.",
  "vuelo.carga.nevera.rota":
    "La nevera se rajó con tanto golpe. No pasa nada: la próxima vez, mano suave y a tocar despacio.",
  "vuelo.nevera.sinFrio":
    "La nevera se quedó sin frío. Esa sangre vuelve al banco y sale otra; la próxima vez, salimos sin demora y vamos derecho.",
  "vuelo.anillo":
    "Estás bajando dentro del viento que echa tu rotor, y así no te sostiene. Subir el colectivo no te saca: cíclico adelante, ganá velocidad, y salís.",
  /*
   * **Pasada la altitud máxima de operación**, que ninguna caja avisa: lo
   * cuenta ella, con el porqué y sin drama. Ver `flight/altitud-maxima.ts`.
   */
  "vuelo.altitudMaxima":
    "Pasamos la altura más alta que tiene aprobada este avión. Más arriba el aire es tan finito que su manual no lo deja: bajá tranquilo un poco.",
  "vuelo.salenLosFrenosDeTierra":
    "¿Viste? Al tocar se levantaron los paneles del ala: el ala deja de sostener el avión y las ruedas frenan",
  "vuelo.sinFrenosDeTierra":
    "No salieron los aerofrenos porque no estaban armados: frená con calma, que al principio las ruedas casi no cargan",
  "vuelo.quitaLaReversa": "Ya vamos despacio: quitá la reversa",
  "vuelo.autofrenoSuelto": "Pisaste el freno: el autofreno se soltó y ahora frenás vos",
  /*
   * **Y es una tormenta, no lluvia.** Solo se avisa de las células de núcleo
   * rojo —ver `seRodea`—, que son las de tormenta: la lluvia floja se cruza y
   * no se nombra. Decir «lluvia» aquí enseñaba justo lo que no es.
   */
  "vuelo.tormenta": "Hay una tormenta delante: rodeála, no la cruces",
  "palabra.tormenta": "Tormenta",
  /*
   * Los baches del aire, sin avión de pasaje: lo dice la instructora. Lo que
   * se dice es lo verdadero y lo tranquilo —es el aire, el avión está hecho
   * para esto— porque para muchos será la primera turbulencia que sientan.
   * Ver `hablarDeLosBaches` en `game.ts`.
   */
  "vuelo.baches":
    "Se mueve un poco: son baches del aire, como las olas en el agua. El avión está hecho para esto. Seguí volando con calma.",
  /*
   * **Y con turbulencia de verdad, la velocidad de turbulencia**, con su
   * porqué: más despacio, cada golpe de aire le pega menos fuerte al ala. Lo
   * dice la instructora una vez por episodio, y es lo que se dice de los
   * baches en ese episodio. A mano, «menos gas»; con los gases automáticos,
   * que la palanca baja sola. En el peldaño de las cifras va detrás su número.
   * Ver `pedirLaVelocidadEnTurbulencia` en `game.ts`.
   */
  "vuelo.turbulencia.despacio":
    "Ahora se mueve bastante: es el aire. Con el aire movido se vuela más despacio, porque así cada golpe de aire le pega menos fuerte al ala. Un poco menos de gas.",
  "vuelo.turbulencia.despacioConGases":
    "Ahora se mueve bastante: es el aire. Con el aire movido se vuela más despacio, porque así cada golpe de aire le pega menos fuerte al ala. El automático ya baja la velocidad: mirá cómo se mueve la palanca.",
  "palabra.despacio": "Más despacio",
  /*
   * Y el aviso de otro avión por radio, contado en los dos peldaños de abajo
   * detrás de la radio, que va en inglés: lo que se oyó y para qué sirve.
   * Solo con su grabación. Ver `contarElPirep` en `game.ts`.
   */
  "vuelo.pirep":
    "¿Escuchaste la radio? Otro avión avisó que más adelante se mueve. Los aviones se ayudan entre ellos: así la comandante puede avisar antes.",
  /*
   * El combustible, en sus dos escalones. El primero no es una emergencia y
   * no se escribe como tal: entrar en la reserva es el momento de decidir, y
   * decidir bien pide calma. El segundo ya no pide decidir: pide planear.
   */
  /*
   * Y la reserva ya no manda a buscar: el alternativo se eligió en tierra y
   * la flecha se va sola al campo más cercano. Lo que queda es ir, con calma.
   */
  "vuelo.reserva":
    "Entraste en la reserva. Con calma: vamos al aeropuerto más cercano, seguí la flecha",
  /*
   * Y la reserva cuando el más cercano es el destino, o ya se está llegando:
   * se aterriza aquí. Y el «minimum fuel» de Taguató, contado como lo que es:
   * no es una emergencia, es avisar de que no se puede esperar (OACI, Anexo 6,
   * parte I, 4.3.7.2.2). Ver `quemarCombustible` y `declararCombustibleMinimo`.
   */
  "vuelo.reservaAqui":
    "Entramos en la reserva, pero tenemos de sobra para llegar: aterrizamos acá.",
  "vuelo.reservaMinimo":
    "Nos queda justo, así que avisamos a la torre: combustible mínimo. No es una emergencia: es avisarle que no podemos esperar.",
  "palabra.reserva": "Combustible",
  "vuelo.sinCombustible": "Se acabó el combustible: planeá hasta la pista",
  "palabra.sinCombustible": "Sin combustible",
  /*
   * Sin motor en el aire es otro vuelo, y lo dice con calma: la frase que se
   * dice en un fallo de motor de verdad, en primera persona del plural porque
   * es de las que se hacen juntos. Ver `flight/sin-motor.ts`.
   */
  "vuelo.sinMotor":
    "No tenemos motor: bajamos la nariz, mantenemos esta velocidad y vamos a esa pista",
  "palabra.planea": "Planeá",
  /*
   * **Y el aviso de las vueltas bajas del rotor**, detrás de su sonido y en los
   * peldaños de abajo: qué sonó y qué se hace. Cerca del suelo, en la toma sin
   * motor, es lo normal: se gastan las vueltas para posarse. Ver
   * `vigilarLasVueltas` en `game.ts`.
   */
  "vuelo.rotorBajo":
    "Ese sonido avisa que el rotor gira despacio. Colectivo abajo, que el aire que sube le devuelve las vueltas",
  "vuelo.rotorBajo.toma":
    "Ese sonido avisa que el rotor gira más despacio. Ahora es lo normal: gastamos su giro para posarnos suave",
  // Y la velocidad sin motor sale de la nariz, nunca del gas: no hay gas.
  "vuelo.planeoLento": "Vamos lentos: bajá un poco la nariz",
  "vuelo.planeoRapido":
    "Vamos rápidos: levantá un poco la nariz, que así llegamos más lejos",
  /*
   * **Lo que el aire enseña por el camino** (#89), en el momento en que se ve y
   * una vez: el frío al pasar por cero grados, el aire fino al llegar al
   * crucero, y en los presurizados la cabina que sube y baja. Cortas, con
   * gracia y sin sermón. Ver `flight/lecciones-del-aire.ts`.
   */
  "vuelo.aire.frio":
    "Afuera ya hace cero grados. Cada mil metros que subimos, unos seis grados y medio menos: allá arriba hace como cincuenta bajo cero.",
  "palabra.frio": "Frío",
  "vuelo.aire.crucero":
    "Ya estamos en crucero. Acá arriba el aire es finito: el avión frena menos y gasta menos combustible. Por eso los aviones vuelan tan alto.",
  "vuelo.aire.cruceroConCifras":
    "Mirá la velocidad: el reloj marca menos de lo que vamos de verdad, porque acá arriba el aire es finito. Y con menos aire se frena menos y se gasta menos: por eso los aviones vuelan tan alto.",
  "vuelo.aire.bolsa":
    "La cabina también sube, pero despacito: ahora va como a mil quinientos metros, aunque el avión esté mucho más alto. Por eso una bolsa de papitas cerrada abajo, acá arriba se infla.",
  "vuelo.aire.oidos":
    "Empezamos a bajar, y la cabina también baja. Si se te tapan los oídos, tragá saliva o bostezá, que se destapan. Y una botella cerrada allá arriba, abajo llega aplastada.",
  /*
   * **Tres porqués que el juego ya hace y no contaba** (#95), una vez por
   * sesión: por qué la comandante se calla al bajar, qué es una milla
   * náutica y por qué los dos pilotos no comen lo mismo. Ver
   * `flight/porques-de-cabina.ts`.
   */
  "vuelo.porque.esteril":
    "¿Te diste cuenta? Ahora que bajamos, la comandante ya no cuenta cosas. Es una regla de los pilotos: cerca del suelo, en la cabina se habla solo del vuelo, para que nadie se distraiga.",
  "vuelo.porque.esterilConCifras":
    "¿Te diste cuenta? Ahora que bajamos, la comandante ya no cuenta cosas. Es la regla de la cabina estéril: por debajo de diez mil pies, unos tres mil metros, subiendo o bajando, en la cabina se habla solo del vuelo. Nació porque conversar distrae justo cuando hay más trabajo.",
  "vuelo.porque.nudos":
    "¿Viste las NM? Son millas náuticas. Si partís la vuelta a la Tierra de polo a polo en grados, y cada grado en sesenta minutos, cada minuto mide una milla: mil ochocientos cincuenta y dos metros. Por eso en las cartas de navegación un grado son sesenta millas. Y un nudo es una milla por hora.",
  "vuelo.porque.platos":
    "¿Sabías que los dos pilotos no suelen comer lo mismo? Cuando les traen la comida a la cabina, cada uno come un plato distinto: así, si una comida cae mal, no les cae mal a los dos. En un avión todo se piensa para que nunca falle todo a la vez.",
  /*
   * **Y dos de la bajada** (#93): cómo sabe el avión dónde están los puntos
   * de la ruta, y por qué se empieza a bajar tan lejos. Con el vuelo callado
   * un rato largo, una vez por sesión; con su cifra en Taguato y con lo que se
   * ve en los de abajo. Ver `flight/porques-de-cabina.ts`.
   */
  "vuelo.porque.satelites":
    "¿Ves los puntos del camino en el mapa? El avión los lleva guardados, y sabe dónde está él por los satélites. Así sigue el camino aunque afuera no se vea nada.",
  "vuelo.porque.satelitesConCifras":
    "¿Ves los puntos de la ruta en la carta? El avión lleva guardado dónde queda cada uno, y sabe dónde está él escuchando por lo menos cuatro satélites. Así sigue el camino aunque afuera no se vea nada.",
  "vuelo.porque.rampa":
    "¿Viste qué lejos de la pista empezamos a bajar? Es que bajamos por una rampa muy larga y muy suave, y para llegar abajo hace falta mucho camino.",
  "vuelo.porque.rampaConCifras":
    "¿Cuándo se empieza a bajar? Con una cuenta: tres millas por cada mil pies que hay que bajar. Por eso, a treinta millas de la pista, se va a unos diez mil pies sobre ella.",
  /*
   * **Y el ADS-B** (#83, H199): lo que se ve en el celular al mirar aviones lo
   * dice el avión solo. En crucero, una vez por sesión y solo en el avión que
   * lo lleva; con la altura, la velocidad y el «una vez por segundo» en
   * Taguato. Ver `flight/porques-de-cabina.ts`.
   */
  "vuelo.porque.adsb":
    "¿Alguna vez miraste aviones en el celular? Este avión dice solito, todo el tiempo, quién es y dónde está, y unas antenas en el suelo lo escuchan. Eso que mirás en el celular, ahora lo llevás vos.",
  "vuelo.porque.adsbConCifras":
    "¿Alguna vez miraste aviones en el celular? Este avión dice solito, una vez por segundo, quién es, dónde está, a qué altura va y a qué velocidad. Unas antenas en el suelo lo escuchan. Eso que mirás en el celular, ahora lo llevás vos.",
  /*
   * **Y el hilo que ata los instrumentos** (#83, H221): cada aparato tiene algo
   * que no ve, y otra pieza lo tapa. En crucero, una vez por sesión, solo en
   * el avión que lleva radar, TCAS y avisador de terreno, y cuando dos piezas
   * ya han trabajado en el vuelo. Sin nombres de caja: cada uno, por lo que
   * ve. Corta, unos 17 s, como el porqué más largo. Ver `flight/puntos-ciegos.ts`.
   */
  "vuelo.porque.puntosCiegos":
    "Cada aparato tiene algo que no ve, y otro lo tapa. El radar no ve el aire que sacude sin nubes: por eso el cinturón. El que ve otros aviones no ve el suelo, y al revés: van los dos. Ninguno ve la funda del pitot: por eso la vuelta al avión.",
  /*
   * **Y por qué nos alejamos del aeropuerto antes de llegar** (H197): la carta
   * de aproximación empieza lejos, y en su punto de inicio se da la vuelta. Ver
   * `flight/inicio-de-la-aproximacion.ts`.
   */
  "vuelo.inicioDeLaAproximacion":
    "Acá empieza la aproximación. Nos alejamos del aeropuerto a propósito: el camino para aterrizar empieza lejos, así llegamos a la pista derechitos y bajando de a poco. Ahora damos la vuelta hacia ella.",
  /*
   * **La cabina sin aire, y el descenso de emergencia**, como procedimiento y
   * sin drama: qué pasó, qué se hace y por qué la máscara primero, con el
   * número de la tabla. Ver `flight/despresurizacion.ts`.
   */
  "vuelo.cabinaSinPresion":
    "Se fue la presión de la cabina. Con calma: primero la máscara, y bajamos rápido a donde se respira. Gas al mínimo, aerofrenos afuera y nariz abajo.",
  "vuelo.cabinaSinPresionConTren":
    "Se fue la presión de la cabina. Con calma: primero la máscara, y bajamos rápido a donde se respira. Gas al mínimo, tren afuera y nariz abajo.",
  "palabra.mascara": "Máscara",
  "palabra.descensoDeEmergencia": "Descenso de emergencia",
  "vuelo.primeroLaTuya.segundos":
    "Cayeron las máscaras. Primero la tuya, porque a esta altura, sin oxígeno, quedan unos segundos para pensar bien: medio minuto o menos. Con la tuya puesta, ya podés ayudar.",
  "vuelo.primeroLaTuya.minuto":
    "Cayeron las máscaras. Primero la tuya, porque a esta altura, sin oxígeno, queda más o menos un minuto para pensar bien. Con la tuya puesta, ya podés ayudar.",
  "vuelo.primeroLaTuya.minutos":
    "Cayeron las máscaras. Primero la tuya, porque a esta altura, sin oxígeno, quedan unos pocos minutos para pensar bien. Con la tuya puesta, ya podés ayudar.",
  "vuelo.yaSeRespira":
    "Muy bien: acá ya se respira. Nivelamos y vamos al aeropuerto más cercano, con calma. Así lo practican los pilotos de verdad.",
  "palabra.yaSeRespira": "Ya se respira",
  // El nombre del ejercicio, para el selector de ejercicios del hangar.
  "hangar.ejercicio.despresurizacion": "Despresurización",
  /*
   * La otra cabecera: primero la pista en uso, con el porqué, y si se sigue,
   * la orden. Ver `flight/la-otra-cabecera.ts`.
   */
  "vuelo.laOtraPunta":
    "Esa no es la pista en uso: hoy el viento manda entrar por la otra punta",
  "palabra.otraPunta": "La otra punta",
  /*
   * Llegando a un campo que hoy opera por la otra punta, antes de alinearse
   * (H216): ver lo que esperabas ver. La voz, en los tres peldaños de abajo y
   * una vez; la palabra y la frase con cifras, en la tarjeta. Ver
   * `flight/la-pista-de-hoy.ts`.
   */
  "vuelo.pistaDeHoy":
    "Hoy el viento viene del otro lado: aterrizamos por la otra punta, no por la de siempre. Mirá la pista que te marcan, no la que esperás ver. Así se equivocan hasta los pilotos que saben.",
  "palabra.pistaDeHoy": "Pista de hoy",
  "vuelo.pistaDeHoyConCifras": "Hoy se aterriza por la {hoy}, no por la {deSiempre} de siempre",
  /*
   * Llegando a un destino que hoy está por debajo de los mínimos (H219):
   * empeñarse en llegar, y lo que lo cura, decidirlo antes. La voz, en los
   * tres peldaños de abajo y una vez; la palabra y la frase con cifras, en la
   * tarjeta. Y la frustrada que cumple lo decidido, que se dice como las
   * otras. Ver `flight/decidido-antes.ts`.
   */
  "vuelo.decididoAntes":
    "Allá las nubes están hoy muy bajas. Lo decidimos ahora, con calma: si a los mínimos no ves la pista, nos vamos al aire y al otro aeropuerto. Para eso cargamos combustible.",
  "palabra.decididoAntes": "Sin pista, al aire",
  "vuelo.decididoAntesConCifras": "Mínimos {minimos}: sin pista, al aire y a {alterno}",
  "vuelo.decididoCumplido":
    "¡Bien hecho! Hiciste lo que decidimos antes: sin pista, al aire. Ahora vamos al otro aeropuerto: seguí la flecha",
  /*
   * Una zona restringida delante, de sobrevuelo prohibido (H222): qué es y
   * que se rodea, una vez y en los tres peldaños de abajo; la palabra y la
   * designación con sus límites, en la tarjeta. Y si se entra, que se sale
   * con calma. Ver `mirarLasZonas` y `world/zonas-publicadas.ts`.
   */
  "vuelo.zonaRestringida":
    "Ese borde rayado es una zona restringida: un parque nacional. Por encima no se vuela. La rodeamos.",
  "palabra.zonaRestringida": "Zona restringida",
  "vuelo.zonaRestringidaConCifras": "{zona}, {limites}: rodeala",
  "vuelo.dentroDeZona":
    "Entramos en la zona restringida. No pasa nada: salimos por lo más corto, con calma.",
  /*
   * Pasarse la salida y seguir hasta la próxima: lo que dice la torre como
   * «vacate next available», contado en casa. Ver `decirSalPorLaSiguiente`.
   */
  "vuelo.salidaSiguiente":
    "Te pasaste la salida. No pasa nada: seguí por la pista hasta la próxima",
  "palabra.salidaSiguiente": "La próxima",
  /*
   * La torre dijo remontar y se despegó desde la boca (H41f): el porqué, en
   * casa y sin regañar. Con la pista que alcanza, seguir; con la que no, lo
   * que se ve es el aviso de que se acaba la pista. Ver `decirQueNoSeRemonto`.
   */
  "vuelo.sinRemontar":
    "La torre nos dijo ir primero por la pista y dar la vuelta, para tener más pista por delante. Hoy alcanza igual: seguí",
  "vuelo.sinRemontarNoAlcanza":
    "La torre nos dijo ir primero por la pista y dar la vuelta: desde acá no alcanza la pista para despegar",
  "palabra.sinRemontar": "Primero, la vuelta",
  /*
   * Y la carrera empezada sin la autorización de despegar (H41j): con la
   * pista dada, sin haber visto la verde fija ni oído su «autorizado a
   * despegar». La pista es de quien la tiene —la torre no se la da a otro—,
   * así que se sigue; lo que se cuenta es dónde se espera esa autorización.
   * Ver `decirQueNoTeAutorizaron`.
   */
  "vuelo.sinAutorizacion":
    "Salimos sin que la torre nos autorizara a despegar. Eso se espera en el eje, hasta que la luz se pone verde fija. La pista es nuestra: seguí, y la próxima, esperala",
  "palabra.sinAutorizacion": "Sin la verde",
  /*
   * Darle paso a uno que viene de frente por la calle de tu raya: la raya se
   * corta antes de esa calle y se espera ahí. Lo que diría el control de
   * tierra —«give way»—, contado en casa. Ver `decirQueDasPaso`.
   */
  "vuelo.dasPaso":
    "Paramos acá: por esa calle viene otro avión de frente, y por una calle pasa uno por vez. Lo dejamos pasar y seguimos",
  /*
   * Y si el que te corta la raya no viene de frente sino que lo sacan de su puesto con el
   * tractor, marcha atrás: la luz roja que destella es la baliza, que se enciende al pedir
   * el empuje porque los motores arrancan mientras tanto. Ver `decirQueDasPaso`.
   */
  "vuelo.dasPasoEmpujado":
    "Paramos acá: a ese avión lo saca un tractor para atrás, y su luz roja avisa que arranca los motores. Esperamos a que lo suelten",
  /*
   * «Caliente y alto», antes de despegar y solo cuando pesa: la voz lo dice
   * sin números y la tarjeta los pone. Dice **pista para despegar** y no
   * que la pista se alargue, que es lo que se entendería: lo que se alarga
   * es la carrera. Ver `flight/caliente-y-alto.ts`.
   */
  "vuelo.calor": "Hace calor: vamos a necesitar más pista para despegar",
  "calor.tarjeta":
    "Hace calor, {grados} °C: para despegar hace falta un {mas} % más de pista",
  "calor.tarjetaCabina":
    "{grados} °C, altitud de densidad {pies} ft: un {mas} % más de carrera",
  /*
   * La matrícula, presentada al empezar: la torre te llama así. Se monta con
   * las piezas del alfabeto; ver `presentarLaMatricula` en `game.ts`.
   */
  "vuelo.nuestroAvion": "Nuestro avión es {indicativo}. Así nos llama la torre",
  "vuelo.alAireOtraPunta": "Por esa punta no: andate al aire y volvé por la otra",
  "vuelo.alAireVientoDeCola":
    "Con viento de cola no frenás a tiempo: andate al aire y volvé por la otra punta",
  "vuelo.sacaElTren": "Sacá el tren",
  /*
   * La explicación de la bocina del tren, detrás de ella y en los tres peldaños
   * de abajo: es lo que antes era «sacá el tren», no un aviso más. Dice lo que
   * la disparó en ese avión: ver `explicacionDeLaBocina` en `flight/tren.ts`.
   */
  "vuelo.bocinaDelTren":
    "Eso que suena es el avión: con poco motor y el tren arriba, te avisa que vas a aterrizar sin ruedas. Sacá el tren.",
  "vuelo.bocinaDelTren.lejos":
    "Eso que suena es el avión: con poco motor y el tren arriba, te avisa por si vas a aterrizar. Si todavía no, dale un poco de motor y se calla.",
  "vuelo.bocinaDelTren.cercaDelSuelo":
    "Eso que suena es el avión: con poco motor cerca del suelo y el tren arriba, te avisa que vas a aterrizar sin ruedas. Sacá el tren.",
  "vuelo.bocinaDelTren.flaps":
    "Eso que suena es el avión: con los flaps de aterrizar y el tren arriba, te avisa que vas a aterrizar sin ruedas. Sacá el tren.",
  "vuelo.trenEnElSuelo": "Con el avión en el suelo, el tren no se mete",
  /*
   * Las explicaciones de los modos 3 y 5 del avisador de terreno, detrás de su
   * canto y en los tres peldaños de abajo: *don't sink* y *glideslope*. La del
   * 5 es la de cuando la instructora no tiene un consejo mejor que dar; ver
   * `cantarElModo` en `game.ts`.
   */
  "vuelo.dontSink":
    "Eso que sonó es el avión: avisa que estás perdiendo altura y recién despegaste. Subí, que después de despegar no se baja.",
  "vuelo.glideslope":
    "Eso que sonó es el avión: avisa que vas por debajo de la senda del ILS. Subí un poco, hasta volver a la senda.",
  /*
   * Y las de su modo 4, detrás de su canto y en los tres peldaños de abajo:
   * cerca del suelo sin el tren, sin los flaps de aterrizar, o sin estar
   * aterrizando. La caja no sabe si se viene a aterrizar: suena igual bajo y
   * sin tren lejos de cualquier pista, y ahí lo que toca es subir (guía del
   * MK V, p. 52). La frustrada la propone la instructora de la final, que sí
   * lo sabe. Ver `cantarElModo4` en `game.ts`.
   */
  "vuelo.tooLowGear":
    "Eso que sonó es el avión: avisa que vas cerca del suelo con el tren arriba. Si vamos a aterrizar, sacá el tren; si no, subí.",
  "vuelo.tooLowFlaps":
    "Eso que sonó es el avión: avisa que vas cerca del suelo sin los flaps de aterrizar. Si vamos a aterrizar, bajalos del todo; si no, subí.",
  "vuelo.tooLowTerrain":
    "Eso que sonó es el avión: avisa que vas muy cerca del suelo y no estás aterrizando. Dejá de bajar y subí un poco.",
  /*
   * **Y el del modo 7, la cortante de viento** (H244), detrás de los tres
   * «windshear» de la caja: qué ha sonado y la maniobra de escape, gas a
   * fondo y nariz arriba sin cambiar la configuración. Ver `flight/modo-7.ts`.
   */
  "vuelo.windshear":
    "Eso que sonó es el avión: avisa de una cortante de viento. Gas a fondo y nariz arriba, sin tocar el tren ni los flaps.",
  /*
   * **Y lo que se canta por la radio en un campo sin nadie en ella** (H230):
   * la llamada va en inglés, con su fraseología —ver `flight/autoinformacion.ts`—,
   * y esto es lo que la explica. En los peldaños de abajo la canta la
   * instructora por quien vuela y cuenta por qué una vez por vuelo; en el alto
   * elige quien vuela entre tres, y ella le dice si era la que tocaba, sin
   * castigo: se ve cuál era y se sigue. Ver `cantarLaPosicion` en `game.ts`.
   */
  "vuelo.autoinfo.porque":
    "Acá no hay torre, así que decimos por la radio dónde estamos, para que nos oiga quien ande cerca.",
  "vuelo.autoinfo.elegi": "Acá no hay torre: elegí qué decimos por la radio, según dónde estamos.",
  "vuelo.autoinfo.bien": "Esa era. Así nos oye quien ande cerca.",
  "vuelo.autoinfo.otra": "Era la del dibujo verde: la de donde estamos ahora.",
  // No se graban: son de la tarjeta de elegir. La frase va en inglés y esto es su glosa.
  "autoinfo.titulo": "Qué decimos por la radio",
  "autoinfo.glosa.alineando": "saliendo",
  "autoinfo.glosa.encola": "viento en cola",
  "autoinfo.glosa.base": "base",
  "autoinfo.glosa.final": "final",
  "autoinfo.glosa.libre": "pista libre",
  "palabra.tren": "Tren",
  "palabra.aerofrenos": "Aerofrenos",
  "palabra.terrInhibitApagado": "Apagado",
  "palabra.terrInhibitPrendido": "Prendido",
  "palabra.anillo": "¡Adelante!",
  "palabra.altitudMaxima": "¡Muy alto!",
  "vuelo.despacio": "Más despacio",
  // El «alto» del señalero: dice dónde se para, y la tarjeta lleva al lado la
  // tecla del freno. Sin eso, el gesto dice qué pero no cómo.
  "vuelo.alto": "Pará acá",
  /*
   * **Y qué quiere decir cada seña del señalero**, contado en los tres
   * peldaños de abajo detrás de la seña: las de la OACI (Anexo 2, apéndice
   * 1), que son las que se van a ver en cualquier plataforma del mundo. Arriba
   * la seña basta. Solo con su grabación.
   */
  "senalero.alto": "Cruzó los bastones arriba: eso es parar",
  "senalero.frenos": "Levanta la mano y cierra el puño: poné el freno",
  "senalero.calzos": "Junta los bastones arriba: ya puso los calzos en las ruedas",
  "vuelo.teLoPasaste": "Te pasaste. Frená y volvé",
  "vuelo.yaPodesTocar": "Ya podés tocar",
  /*
   * Lo único que se dice en la recogida: ahí ya no hay velocidad que
   * corregir, y llegar con gas hace flotar el avión y se come la pista. Y la
   * nariz, que es la otra mitad: quitar el gas sin recoger es tocar con toda
   * la bajada de la senda. A la altura de cada clase de avión: ver
   * `acompanarLaRecogida` y `flight/recogida.ts`.
   */
  "vuelo.quitaElGas": "Quitá el gas",
  "palabra.sinGas": "Sin gas",
  "vuelo.narizEnLaRecogida": "La nariz un poquito arriba",
  "vuelo.narizYQuitaElGas": "La nariz un poquito arriba, y quitá el gas",
  "palabra.narizYSinGas": "Nariz arriba, sin gas",
  "percance.coche": "Le pasaste por encima al coche",
  "percance.edificio": "Chocaste con un edificio",
  "percance.fuera": "Tocaste tierra fuera de la pista",
  "percance.golpe": "Llegaste dando un golpe",
  "percance.pasada": "Te pasaste del final de la pista",
  "percance.sinpermiso": "Entraste en la pista sin la luz verde",
  "percance.sintren": "Tocaste tierra sin sacar el tren",
  "percance.tren": "Se rompió el tren rodando rápido por el campo",
  "percance.agua": "Tocaste el agua, y sin flotadores no se flota",
  "percance.arbol": "Te metiste en un árbol",
  "grado.aprendiz": "Aprendiz",
  "grado.piloto": "Piloto",
  "grado.comandante": "Comandante",
  "grado.instructora": "Instructora",
  "cuaderno.title": "Mi cuaderno de vuelo",
  "cuaderno.horas": "horas",
  "cuaderno.despegues": "despegues",
  "cuaderno.aterrizajes": "aterrizajes",
  "cuaderno.frustradas": "frustradas",
  "cuaderno.aerodromos": "aeródromos",
  "cuaderno.falta": "Para {grado} te falta:",
  "cuaderno.completo": "¡Ya está todo! A seguir volando",
  "cuaderno.vuelos": "Tus vuelos",
  /*
   * Los sellos de campo, uno por aeródromo: dónde se estuvo. «Tus sellos» es
   * ahora el álbum de los sellos con nombre. Ver `ui/album.ts`.
   */
  "cuaderno.sellos": "Dónde estuviste",
  "cuaderno.album": "Tus sellos",
  "cuaderno.grados": "Los grados",
  "cuaderno.queEs": "¿Qué es esto?",
  "cuaderno.sinInstructora": "Volar sin instructora",
  "cuaderno.sinInstructoraPuesta": "Volás sin instructora porque ya sabés cuidarte.",
  "cuaderno.sinInstructoraQuitada": "La instructora vuela con vos.",
  "cuaderno.sinInstructoraFalta": "Para volar sin instructora te falta:",
  "sinInstructora.si": "Sí, sin instructora",
  "sinInstructora.no": "No, con instructora",
  "vuelo.sinInstructora.pregunta": "Hoy volás sin mí. ¿Lo querés así?",
  "vuelo.sinInstructora.si": "Dale. Si hay peligro, te aviso.",
  "vuelo.sinInstructora.no": "Bueno: hoy te acompaño.",
  // Se dice una vez y sin regañar. Lo que hay que aprender no es que el juego
  // te lo impida: es que en un aeropuerto de verdad ahí puede venir otro.
  "vuelo.sinPermiso": "Entraste sin la luz verde. La próxima, esperala",

  "hangar.pais.py": "Paraguay",
  "hangar.pais.es": "España",
  "hangar.pais.inventado": "Inventados",
  "hangar.tramos": "Aprender a volar",
  "hangar.misiones": "Ir a algún lado",
  /*
   * **De dónde se sale y a dónde se va, que son dos preguntas.** La primera
   * era «¿A dónde volamos?» y contestaba el sitio de salida; cuando entró la
   * de destino, las dos decían lo mismo con otras palabras.
   */
  "hangar.donde": "¿Desde dónde salís?",
  "hangar.adonde": "¿A dónde vas?",
  "hangar.vuelta": "Vuelta al campo",
  "hangar.combustible": "Combustible",
  "hangar.carga": "¿Qué llevás?",
  "hoja.gente": "Pasajeros",
  "hoja.plan": "Lo del vuelo",
  "hoja.llenos": "Tanques llenos",
  "hoja.ficha": "Lleva la carga de siempre: de este avión no sabemos cuánto pesa vacío.",
  "hoja.cabe": "¡Cabe!",
  "hoja.pesado": "Pesado",
  "hoja.corta": "Corta",
  "hoja.nollega": "No llega",
  "hoja.cabe.largo": "Cabe todo: no pasa del peso máximo y sobra pista.",
  "hoja.pesado.largo": "Sobran {kg}: bajá {n} pasajeros, o elegí un destino más cerca.",
  "hoja.pesado.uno": "Sobran {kg}: bajá un pasajero, o elegí un destino más cerca.",
  "hoja.pesado.combustible": "Sobran {kg}, y no es la gente: es el combustible. Elegí un destino más cerca.",
  "hoja.corta.largo": "Hoy hacen falta {pide} de pista y hay {hay}: sacá carga o combustible.",
  /*
   * Las cuentas completas del peldaño de cabina (H171): la glosa pequeña de
   * debajo de cada rótulo (ELEV, OAT, WIND, SLOPE), que no se traducen.
   */
  "hoja.dia.elev": "altura del campo",
  "hoja.dia.oat": "temperatura",
  "hoja.dia.calma": "viento en calma",
  "hoja.dia.frente": "viento de frente",
  "hoja.dia.cola": "viento de cola",
  "hoja.dia.sube": "la pista sube",
  "hoja.dia.baja": "la pista baja",
  "hoja.dia.llana": "pista llana",
  "hoja.pesado.llenos": "Con los tanques llenos sobran {kg}: cargá solo lo del vuelo.",
  "hoja.nollega.largo": "No llega con la reserva: el plan pide {pide} y en los tanques caben {cabe}. Elegí un destino más cerca.",
  "hoja.quitar": "Bajar a los que sobran",
  "hoja.mascerca": "Elegir un destino más cerca",
  "hoja.centro": "Dónde va el peso",
  "hoja.zona": "El centro de gravedad y su zona buena",
  "hoja.asiento.libre": "Asiento libre: que venga alguien acá",
  "hoja.asiento.ocupado": "Pasajero: pasarlo a la otra fila",
  "hoja.maleta.poner": "Poner una maleta en la bodega {n}",
  "hoja.maleta.sacar": "Sacar una maleta de la bodega {n}",
  // El amarre de las bodegas: las anillas y la red. Ver `flight/carga-suelta.ts`.
  "hoja.amarrar": "Amarrar las maletas con la red",
  "hoja.amarradas": "Amarradas",
  "hoja.sueltas": "Sin amarrar",
  "hoja.centro.adelante": "Pasar a alguien adelante",
  "hoja.centro.atras": "Pasar a alguien atrás",
  "hoja.centro.detras.largo": "Así no sale bien: el centro de gravedad quedó muy atrás y la nariz se levanta sola. Pasá a alguien adelante o sacá maletas de atrás.",
  "hoja.centro.delante.largo": "Así no sale bien: el centro de gravedad quedó muy adelante y cuesta levantar la nariz. Pasá a alguien atrás.",
  "hoja.bodega.largo": "La bodega {n} admite {admite} y lleva {lleva}: sacá una maleta.",
  "hoja.bodegas.largo": "Las dos bodegas juntas admiten {admite} y llevan {lleva}: sacá una maleta.",
  // No «¿Con quién?»: eso hacía que los cuatro tramos se leyeran como cuatro
  // modelos de avión, que es exactamente la confusión de la que avisa
  // `tiers.ts`. Un tramo no es una aeronave, son tus galones.
  /*
   * **Por qué este avión no se puede elegir aquí.**
   *
   * No sale en pantalla: el dibujo ya lo dice —el avión sobresaliendo por los
   * dos extremos de la pista— y quien juega no lee. Esto es para el lector de
   * pantalla, que es el único canal que le queda a quien no ve el dibujo.
   */
  "hangar.nocabe.corta": "la pista es muy corta para este avión",
  "hangar.nocabe.estrecha": "la pista es muy angosta para sus alas",
  "hangar.nocabe.no-da-la-vuelta": "no puede dar la vuelta en esta pista",
  "hangar.nocabe.bomberos": "los bomberos de este aeropuerto no alcanzan para este avión",
  /*
   * **Y la cuenta, que esta sí sale**: en la ficha de un destino al que el
   * avión no llega, debajo del dibujo, para quien lee. Lo que pide el avión y
   * lo que tiene la pista, en metros, que es como lo pone un manual de vuelo.
   */
  "hangar.nocabe.largo": "pide {pide} m, hay {hay} m",
  "hangar.nocabe.ancho": "pide {pide} m de ancho, hay {hay} m",
  /*
   * Y la de los bomberos, desde el peldaño de las cifras: la categoría del
   * aeropuerto y la más baja que acepta el avión. Ver `flight/bomberos.ts`.
   */
  "hangar.nocabe.categoria": "categoría {hay}, pide {pide}",
  // Para el lector de pantalla: tocar la ficha cambia de avión y va allí.
  "hangar.nocabe.con": "Tocá para ir con el {avion}",
  "hangar.conque": "¿Con qué volás?",
  "hangar.como": "¿Qué piloto sos?",
  "hangar.despegar": "¡Despegar!",
  "pie.hecho": "Hecho en Capiibary, Paraguay.",
  "pie.oksigenia": "Óga Veve, un producto de Oksigenia",
  "pie.codigo": "Código fuente",
  "pie.promesa": "Sin cuentas ni permisos: abrís y volás.",
  "hangar.volver": "Elegir otro sitio",
  "mapa.title": "Ver el mapa",
  "mapa.cerca": "Ver más de cerca",
  "mapa.lejos": "Ver más lejos",
  // La carta del hangar: los nombres del agua y de los países de al lado, y
  // lo poco que se escribe en la ficha de un aeródromo. Ver `ui/mapa-del-pais.ts`.
  "carta.atlantico": "Océano Atlántico",
  "carta.rioParaguay": "Río Paraguay",
  "carta.rioParana": "Río Paraná",
  "carta.rioPilcomayo": "Río Pilcomayo",
  "carta.bolivia": "Bolivia",
  "carta.brasil": "Brasil",
  "carta.argentina": "Argentina",
  "carta.enPies": "Cotas en pies",
  "carta.ir": "Volar",
  "carta.sinFrecuencia": "El AIP no publica frecuencia",
  "carta.sinAip": "No sale en ningún AIP",
  // Las radioayudas de la ficha en el calco de la radio: el AD 2.19 que dice NIL.
  "carta.sinRadioayudas": "El AIP no publica radioayudas",
  // El descargo de toda carta que no es la oficial, donde lo lleva una de verdad: al pie.
  "carta.descargo": "No apto para navegación real",
  // La glosa del botón que abre la carta de aproximación (IAC), en el calco de la radio.
  "carta.iac": "Carta de aproximación",
  // Debajo de la tabla de mínimos: de qué columna es el avión que va.
  "carta.iac.categoria": "Tu aeronave: CAT {cat}",
  /*
   * **Tocar un elemento de la carta y que diga qué es** (#72): la glosa corta
   * que va debajo del rótulo aeronáutico —que no se traduce— y la frase con
   * que lo explica la instructora, como a quien lo ve por primera vez. Una
   * por tipo de elemento, no por cada radioayuda. Ver `ui/carta/tocar-la-carta.ts`.
   */
  "carta.toca.pista.corta": "Pista",
  "carta.toca.pista":
    "Esta es la pista: el camino largo y derecho donde el avión corre para despegar, y donde vuelve a posarse cuando aterriza.",
  "carta.toca.calle.corta": "Calle de rodaje",
  "carta.toca.calle":
    "Esta es una calle de rodaje: por acá el avión anda despacito, como un auto, para ir hasta la pista y volver.",
  "carta.toca.plataforma.corta": "Plataforma",
  "carta.toca.plataforma":
    "Esta es la plataforma: donde los aviones esperan quietos mientras sube la gente y se les pone combustible.",
  "carta.toca.aerodromo.corta": "Aeródromo",
  "carta.toca.aerodromo":
    "Esto es un aeródromo: un lugar con pista, donde los aviones pueden despegar y aterrizar.",
  "carta.toca.avion.corta": "Tu avión",
  "carta.toca.avion": "Este es tu avión, y lo llevás vos.",
  "carta.toca.norte.corta": "Norte",
  "carta.toca.norte":
    "Esto marca el norte. En una carta el norte va siempre arriba: a la derecha queda el este y a la izquierda, el oeste.",
  "carta.toca.vor.corta": "Radiofaro",
  "carta.toca.vor":
    "Esto es un VOR: una antena en el suelo que envía su señal de radio para todos lados. Con ella el avión sabe de qué lado del VOR está. Si tiene un cuadrado alrededor, lleva también un DME.",
  "carta.toca.dme.corta": "Distancia",
  "carta.toca.dme":
    "Esto es un DME: una radio en el suelo que le contesta al avión y le dice a cuántas millas está de ella.",
  "carta.toca.ndb.corta": "Radiobaliza",
  "carta.toca.ndb":
    "Esto es un NDB: una radio en el suelo que suena igual para todos lados. En el avión, una aguja apunta hacia ella, y así se sabe dónde queda.",
  "carta.toca.ils.corta": "Aterrizaje por instrumentos",
  "carta.toca.ils":
    "Esto es un ILS: dos señales de radio que salen de la pista. Una dice si vas a la izquierda o a la derecha, y la otra si vas alto o bajo. Así se puede bajar hasta la pista aunque haya nubes.",
  "carta.toca.twr.corta": "Torre",
  "carta.toca.twr":
    "Esta es la frecuencia de la torre: el número que se pone en la radio para hablar con quien da permiso para despegar y para aterrizar.",
  "carta.toca.atis.corta": "Información del aeródromo",
  "carta.toca.atis":
    "Esta es la frecuencia del ATIS: una grabación que repite el viento, la pista en uso y la presión del día. Se escucha antes de llamar a la torre.",
  "carta.toca.app.corta": "Aproximación",
  "carta.toca.app":
    "Esta es la frecuencia de aproximación: el control que ordena a los aviones que llegan y que se van, cuando todavía están lejos de la pista.",
  "carta.toca.gnd.corta": "Rodadura",
  "carta.toca.gnd":
    "Esta es la frecuencia de rodadura: con ella se habla para moverse por el suelo, de la plataforma a la pista y de vuelta.",
  "carta.toca.afis.corta": "Información de vuelo",
  "carta.toca.afis":
    "Esta es la frecuencia del AFIS: alguien en el aeródromo que no da permisos, pero te cuenta el viento, la pista y quién más anda volando.",
  "carta.toca.frecuencia.corta": "Frecuencia",
  "carta.toca.frecuencia":
    "Esta es una frecuencia de radio: el número que se pone en la radio para hablar con un servicio de tierra.",
  "carta.toca.msa.corta": "Altitud mínima de sector",
  "carta.toca.msa":
    "Este círculo es la MSA: la altitud más baja a la que se puede volar cerca del aeródromo pasando por encima de todos los cerros, con margen de sobra.",
  "carta.toca.taa.corta": "Altitud de llegada",
  "carta.toca.taa":
    "Este círculo es la TAA: la altitud más baja para llegar al punto donde empieza la aproximación pasando por encima de todo, con margen de sobra.",
  "carta.toca.if.corta": "Punto intermedio",
  "carta.toca.if":
    "Este es el punto intermedio: acá el avión ya se pone en línea con la pista y se prepara para bajar.",
  "carta.toca.faf.corta": "Aproximación final",
  "carta.toca.faf":
    "Desde este punto empieza la aproximación final: el avión va derecho a la pista, bajando con suavidad.",
  "carta.toca.mapt.corta": "Punto de frustrada",
  "carta.toca.mapt":
    "Este es el punto de frustrada: si al llegar acá no ves la pista, no se baja más. Se sube y se vuelve a intentar, y eso es volar bien.",
  "carta.toca.minimos.corta": "Mínimos",
  "carta.toca.minimos":
    "Estos son los mínimos: lo más bajo que se puede llegar sin ver la pista. Cada columna es un tipo de avión, según lo rápido que llega, y la tuya va marcada.",
  // La raya de los mínimos y su fila en el perfil del plano en vuelo: los de tu avión (#72, H224).
  "carta.toca.oca.corta": "Tus mínimos",
  "carta.toca.oca":
    "Esta raya son tus mínimos: lo más bajo que podés llegar con tu avión sin ver la pista. Si llegás a ella y no la ves, subís por la frustrada, y eso es volar bien.",
  "carta.toca.frustrada.corta": "Frustrada",
  "carta.toca.frustrada":
    "Esta es la frustrada: el camino para subir otra vez si la llegada no sale bien. Está siempre preparada, y usarla es de buenos pilotos.",
  // Lo que se lee al tocar una frecuencia que el avión pone en su radio, cuando haya una que la reciba.
  "carta.toca.puesta": "Puesta en la radio",
  // La ruta trazada con el dedo en la carta del país: la instructora lo cuenta una vez (#72, H194).
  "carta.traza.dibujo":
    "Esa es tu ruta, como hecha con lápiz sobre la carta. Cada rayita es un pedazo del camino: cuantas más rayitas, más lejos queda.",
  "carta.traza.cifras":
    "Salieron solos el rumbo y la distancia. El rumbo es el magnético, el que marca la brújula, y la distancia va en millas náuticas.",
  "carta.traza.borrar": "Borrar la línea",
  "tiempo.title": "El tiempo",
  "tiempo.hora": "La hora del día",
  "tiempo.viento": "De dónde viene el viento y cuánto sopla",
  "tiempo.calma": "Sin viento",
  "tiempo.real": "El tiempo de ahora mismo",
  "tiempo.nubes": "Las nubes",
  "mundo.label": "Cómo se ve el mundo",
  "mundo.foto": "El mundo de verdad, en foto",
  "mundo.dibujado": "El mundo dibujado",
  // El modo pizarra: ver ui/pizarra.ts. Lo lee quien pone el juego en el aula.
  "pizarra.label": "Pizarra del aula",
  "pizarra.glosa": "Los botones abajo, donde llegan los chicos",
  "tiempo.despejado": "Cielo despejado",
  "tiempo.algunas": "Algunas nubes",
  "tiempo.cubierto": "Cielo cubierto",
  "hangar.aque": "¿A qué jugás?",
  "hangar.seguimos": "¿Seguimos donde lo dejaste?",
  "hangar.ajustes": "Ajustes",
  "hangar.atras": "Volver",
  "hangar.proximamente": "Próximamente",
  "hangar.reposo": "Si nadie juega, vuelve acá",
  "leccion.vuelta": "Dar una vuelta",
  "leccion.rodaje": "Rodar",
  "leccion.despegue": "Despegar",
  "leccion.aterrizaje": "Aterrizar",

  /*
   * ── **Practicar emergencias** ───────────────────────────────────────────
   *
   * Son procedimientos, no espectáculo: lo que hace un piloto de línea cada
   * seis meses en un simulador. Se eligen en el hangar y la instructora los
   * presenta antes con calma —qué va a pasar y qué se hace—, y los comenta
   * después. Nadie se hace daño: si sale mal, sale mal el ejercicio y se
   * repite. Ver `flight/ejercicios.ts` y el ADR 0014.
   *
   * Todo en plural, como `vuelo.sinMotor`: son cosas que se hacen juntos.
   */
  "hangar.emergencias": "Practicar emergencias",
  "hangar.ejercicio.planeo": "Planear sin motor",
  "hangar.ejercicio.antes-de-v1": "Motor antes de V1",
  "hangar.ejercicio.despues-de-v1": "Motor después de V1",
  // Los del bimotor de pistón, que no lleva V1: su manual decide con el tren.
  "hangar.ejercicio.en-la-carrera": "Motor en la carrera",
  "hangar.ejercicio.tren-arriba": "Motor con el tren arriba",
  "hangar.ejercicio.un-motor": "Volar con un motor parado",
  "hangar.ejercicio.simulador": "Sesión de simulador",
  "hangar.ejercicio.tormenta": "Rodear una tormenta",
  "hangar.ejercicio.estacionario": "Quedarse quieto en el aire",
  "hangar.ejercicio.par": "El par y el pedal",
  "hangar.ejercicio.efecto-suelo": "Cerca del suelo cuesta menos",
  "hangar.ejercicio.autorrotacion": "Bajar sin motor en helicóptero",
  "hangar.ejercicio.aguja": "Seguí la aguja",
  "hangar.ejercicio.radial": "¿En qué radial estoy?",
  "hangar.ejercicio.interceptar": "Salí por un radial",
  "hangar.ejercicio.cruce": "Dos radiales que se cortan",
  "hangar.ejercicio.ils": "Aterrizar con las agujas",
  "hangar.ejercicio.deriva": "Apuntá al viento",
  "hangar.ejercicio.rumbo": "Rumbo de noche",
  "hangar.ejercicio.estima": "Rumbo y reloj",
  "hangar.ejercicio.altimetro": "El altímetro miente",
  "hangar.ejercicio.brujula": "La brújula baila",
  "hangar.ejercicio.giroscopo": "Poné en hora el giróscopo",
  "hangar.ejercicio.pitot": "El pitot se hiela",
  "hangar.ejercicio.gps": "Se apaga el GPS",
  "hangar.ejercicio.cangrejo": "Aterrizar en cangrejo",
  "hangar.ejercicio.ala-baja": "Aterrizar con el ala baja",
  "hangar.ejercicio.pista-corta": "Despegar de una pista corta",
  "hangar.ejercicio.carga": "La carga suelta",
  "hangar.ejercicio.tren-de-morro": "El tren de nariz no sale",
  "hangar.ejercicio.fallo-de-radio": "Sin radio",
  "hangar.ejercicio.reventon": "Se revienta una rueda",
  "hangar.ejercicio.reventon-al-tomar": "Se revienta una rueda al tocar",
  "hangar.ejercicio.ave": "Un ave en el motor",
  "hangar.ejercicio.regreso-pesado": "Volver con el avión pesado",
  "hangar.ejercicio.parabrisas": "Un ave contra el parabrisas",
  "hangar.ejercicio.amerizaje": "Amerizar: tocar el agua sin pista",
  "hangar.ejercicio.cortante": "Cortante de viento: la tormenta en la final",
  "ejercicio.planeo.antes":
    "Hoy practicamos el planeo. En un ratito el motor se va a parar, a propósito: bajamos la nariz, sostenemos la velocidad y llegamos planeando a la pista",
  "ejercicio.antes-de-v1.antes":
    "Hoy practicamos un despegue que se para. Antes de V1 va a fallar un motor: gas atrás, frenos, y paramos en la pista. Parar a tiempo también es ganar",
  "ejercicio.despues-de-v1.antes":
    "Hoy practicamos un motor que falla pasada V1. Ahí ya no queda pista para parar: seguimos volando con el otro motor y volvemos a aterrizar",
  /*
   * **Los del bimotor de pistón**, que no lleva V1: su manual manda parar
   * con las ruedas en el suelo o el tren todavía fuera, y deja seguir solo
   * con el tren dentro y subiendo. Ver `conV1` en `flight/decide-con-v1.ts`.
   */
  "ejercicio.en-la-carrera.antes":
    "Hoy practicamos un motor que falla corriendo por la pista, ya cerca de despegar. En este avión, con las ruedas en el suelo o el tren todavía fuera, se para: los dos gases atrás, frenos y derecho por la pista. Así lo dice su manual, y parar también es ganar",
  "ejercicio.tren-arriba.antes":
    "Hoy practicamos un motor que falla subiendo, con el tren ya dentro. Ahí sí se sigue: pisás el pedal del lado del motor bueno, la nariz a la velocidad de la línea azul, y yo pongo en bandera la hélice del parado. Después volvemos a aterrizar",
  /*
   * **Y las del cuatrimotor**, al que le quedan tres: lo mismo sin «el otro».
   * Ver `CON_MAS_DE_DOS` en `game.ts`.
   */
  "ejercicio.despues-de-v1.antesCuatro":
    "Hoy practicamos un motor que falla pasada V1. Ahí ya no queda pista para parar: seguimos volando con los otros tres y volvemos a aterrizar",
  "ejercicio.un-motor.antesCuatro":
    "Hoy practicamos volar con un motor parado. En un rato vamos a parar uno, y el avión sigue volando con los otros tres: pisamos el pedal del lado bueno, sostenemos la velocidad y aterrizamos",
  "ejercicio.enVueloCuatro": "Se paró un motor. El avión sigue volando con los otros tres",
  "ejercicio.velocidadCuatro":
    "Con la nariz, sostené esta velocidad. Con un motor parado se sube más despacio, pero se sube",
  "ejercicio.paradoTrasV1Cuatro":
    "Paraste, y te alcanzó la pista. Pasada V1 lo seguro es seguir volando, que el avión vuela con los otros tres. La próxima, seguimos",
  "ejercicio.un-motor.antes":
    "Hoy practicamos volar con un motor. En un rato vamos a parar uno, y el avión sigue volando con el otro: pisamos el pedal del lado bueno, sostenemos la velocidad y aterrizamos",
  "ejercicio.simulador.antes":
    "Sesión de simulador: algo va a fallar, y no te digo qué ni cuándo. Volá el avión y hacé el procedimiento, como los pilotos de línea cada seis meses",
  /*
   * **Y la cabina sin aire**, que empieza ya arriba, en crucero: lo que pasa
   * después —el aviso, las máscaras, la bajada— lo cuentan las frases de
   * `vuelo.cabinaSinPresion` y las de las máscaras. Aquí solo qué va a pasar.
   */
  "ejercicio.despresurizacion.antes":
    "Hoy practicamos la cabina sin aire. En un ratito se va a ir la presión, a propósito: suena un aviso y caen las máscaras. Primero la máscara, y bajamos rápido hasta donde se respira. Es un procedimiento, y lo hacemos con calma",
  "palabra.practica": "Práctica",
  // Antes de V1: se para. La palabra corta es la de siempre, «¡Frená!».
  "ejercicio.paramos": "Falló un motor antes de V1: gas atrás y frenos, paramos",
  // El bimotor de pistón, que para con el tren fuera aunque ya vuele.
  "ejercicio.paramosConElTren":
    "Falló un motor con el tren todavía fuera: los dos gases atrás, derecho por la pista, y paramos",
  "ejercicio.seguimos": "Falló un motor, y ya pasamos V1: seguimos volando",
  "ejercicio.enVuelo": "Se paró un motor. El avión sigue volando con el otro",
  /*
   * **El pie del lado del motor bueno.** El avión tira hacia el parado, y se
   * sujeta pisando el otro pedal: «pie muerto, motor muerto», dicen los
   * manuales en inglés, porque el pie que no hace nada está del lado del
   * motor que no va.
   */
  "ejercicio.pieDerecho":
    "Se paró el izquierdo y el avión tira a la izquierda: pisá el pedal derecho",
  "ejercicio.pieIzquierdo":
    "Se paró el derecho y el avión tira a la derecha: pisá el pedal izquierdo",
  "palabra.pieDerecho": "Pie derecho",
  "palabra.pieIzquierdo": "Pie izquierdo",
  "ejercicio.velocidad":
    "Con la nariz, sostené esta velocidad. Con un motor se sube despacio, pero se sube",
  /*
   * **Y lo que hace la compañera con el motor parado**, según el avión: en el
   * bimotor de pistón la hélice se pone en bandera a mano y enseguida, que
   * con ella en molinete no sube; en el turbohélice ya se puso sola; en el
   * reactor no hay bandera y se le corta el combustible a los cuatrocientos
   * pies.
   */
  "ejercicio.bandera":
    "Identifico el motor parado: es el del lado del pie que no pisa. Lo verifico con su gas, y pongo su hélice en bandera: de canto al aire, frena mucho menos",
  "ejercicio.banderaSola":
    "La hélice del motor parado ya se puso sola en bandera. Le corto el combustible",
  "ejercicio.cortar":
    "Ya tenemos altura. Le corto el combustible al motor parado: queda asegurado",
  "ejercicio.declarar":
    "Avisamos a la torre con la palabra de emergencia y ponemos siete siete cero cero en el transpondedor. Así todos saben que volvemos, y nos dan prioridad",
  "ejercicio.bomberos":
    "¿Ves los camiones junto a la pista? Son los bomberos del aeropuerto. Esperan siempre que un avión vuelve con una emergencia: es lo normal",
  // Y donde su categoría da un camión solo: se cuenta el que se ve.
  "ejercicio.bomberosUno":
    "¿Ves el camión junto a la pista? Son los bomberos del aeropuerto. Esperan siempre que un avión vuelve con una emergencia: es lo normal",
  // La tarjeta de los bomberos en el peldaño de las cifras. Ver `ponerLosBomberos`.
  "palabra.bomberosCategoria": "Bomberos de categoría {n}",
  "ejercicio.bomberosFrenos":
    "Vienen los bomberos a mirar los frenos: frenar tan fuerte los calienta mucho. Es lo normal",
  // Y el cierre, que nunca es un reproche.
  "ejercicio.bien":
    "Ejercicio hecho: volaste el procedimiento como en un simulador de verdad",
  /*
   * **La autorrotación del helicóptero** (#110): el planeo del helicóptero, con
   * el mismo mensaje tranquilizador. Sin motor no se cae: el aire que sube hace
   * girar el rotor, se baja planeando y abajo se posa con su giro. En Tukã la
   * ayuda lleva el colectivo y la recogida, y la instructora cuenta lo que se
   * ve; en Taguató los lleva quien vuela, y le dice qué hacer. Ver
   * `flight/ejercicios.ts` y el ADR 0026.
   */
  "ejercicio.autorrotacion.antes":
    "Hoy practicamos la autorrotación. En un ratito se van a parar los motores, a propósito, y no nos vamos a caer: el rotor sigue girando con el aire que sube, bajamos planeando y nos posamos con su giro",
  "ejercicio.autorrotacion.ahora":
    "Ya se pararon los motores. Fijate: no nos caemos. El aire que sube hace girar el rotor, y bajamos planeando, tranquilos",
  "ejercicio.autorrotacion.ahoraTuyo":
    "Ya se pararon los motores. Colectivo abajo enseguida, para que el rotor no pierda vueltas, y la nariz para sostener setenta nudos. El aire que sube lo hace girar",
  /*
   * **Y con un solo motor**, como el UH-1H con su T53: las mismas frases en
   * singular. Las elige `conSusMotores` en `i18n/motores.ts`.
   */
  "ejercicio.autorrotacion.antesUnMotor":
    "Hoy practicamos la autorrotación. En un ratito se va a parar el motor, a propósito, y no nos vamos a caer: el rotor sigue girando con el aire que sube, bajamos planeando y nos posamos con su giro",
  "ejercicio.autorrotacion.ahoraUnMotor":
    "Ya se paró el motor. Fijate: no nos caemos. El aire que sube hace girar el rotor, y bajamos planeando, tranquilos",
  "ejercicio.autorrotacion.ahoraTuyoUnMotor":
    "Ya se paró el motor. Colectivo abajo enseguida, para que el rotor no pierda vueltas, y la nariz para sostener setenta nudos. El aire que sube lo hace girar",
  "ejercicio.autorrotacion.recogida":
    "Ya cerca del suelo levantamos la nariz: frenamos, y el rotor gira más rápido. Con ese giro nos posamos suave",
  "ejercicio.autorrotacion.recogidaTuya":
    "Cien pies: levantá la nariz para frenar. Cerca del suelo, nivelá y subí el colectivo, para posarte con el giro del rotor",
  "ejercicio.autorrotacion.bien":
    "Ejercicio hecho: sin motor, el helicóptero bajó entero. El rotor siguió girando con el aire que sube, y con su giro te posaste. Así lo practican los pilotos de helicóptero",
  "palabra.autorrotacion": "Autorrotación",
  /*
   * **Las lecciones del ala rotatoria** (#113), del manual de helicópteros de
   * la FAA: quedarse quieto, el par y el efecto suelo; la cuarta es la
   * autorrotación de arriba. Cada una con su presentación, lo que se dice por
   * el camino en los peldaños de abajo y su cierre, que celebra. Donde la
   * ayuda lleva el colectivo se dice «soltá»; con la palanca de verdad, no.
   * Ver `flight/lecciones-del-rotor.ts` y el ADR 0026, enmienda H17a.
   */
  "ejercicio.estacionario.antes":
    "Lo más difícil de un helicóptero es quedarse quieto en el aire. Subí un poquito con el colectivo, soltalo, y quedate quieto encima de la hache",
  "ejercicio.estacionario.antesTuyo":
    "Lo más difícil de un helicóptero es quedarse quieto en el aire: el rotor mueve su propio aire, y ese aire te empuja. Subí un poquito, y con toquecitos chiquitos de cíclico quedate quieto encima del sitio",
  "ejercicio.estacionario.asi": "¡Así! Quietito, encima del sitio",
  "ejercicio.estacionario.bien":
    "¡Te quedaste quieto en el aire! Es lo más difícil de volar un helicóptero, y lo lograste",
  "ejercicio.par.antes":
    "Ahora vas a sentir el par. Subí un poquito y quedate quieto, que después te doy los pedales",
  "ejercicio.par.pedales": "Los pedales son tuyos. Subí con el colectivo y mirá el morro",
  "ejercicio.par.seVa":
    "¿Viste? Más colectivo, más par, y el morro se va a la izquierda. Pisá el pedal derecho, despacito, y se queda",
  /*
   * Y en el helicóptero cuyo rotor gira al revés, como el UH-1H: el morro se va
   * a la derecha y se para con el pie izquierdo. Ver `fraseDelMorroQueSeVa` en
   * `flight/lecciones-del-rotor.ts`.
   */
  "ejercicio.par.seVaDerecha":
    "¿Viste? Más colectivo, más par, y el morro se va a la derecha. Pisá el pedal izquierdo, despacito, y se queda",
  "ejercicio.par.bien":
    "¡Eso! Más colectivo, más pie, y el rotor de cola sostiene el morro. Los pedales vuelven a la ayuda",
  "ejercicio.efecto-suelo.antes":
    "Cerca del suelo, sostenerse cuesta menos, y lo vas a ver en la aguja de la fuerza, la de la izquierda. Subí un poquito y quedate quieto cerca del suelo",
  /*
   * Y en el cuadro de agujas, sin la VMS: lo que se mira es el torquímetro,
   * debajo del doble tacómetro. Ver `presentacionDeLaLeccion`.
   */
  "ejercicio.efecto-suelo.antesPar":
    "Cerca del suelo, sostenerse cuesta menos, y lo vas a ver en la aguja del par, la que está debajo del reloj grande de las vueltas. Subí un poquito y quedate quieto cerca del suelo",
  "ejercicio.efecto-suelo.sube":
    "Mirá dónde está la aguja. Ahora subí bien alto, más que el largo del helicóptero, y quedate quieto",
  "ejercicio.efecto-suelo.baja":
    "¿Viste? Arriba la aguja subió: lejos del suelo cuesta más. Ahora bajá cerquita del suelo y quedate quieto",
  "ejercicio.efecto-suelo.bajaPrimero":
    "Mirá dónde está la aguja, acá arriba. Ahora bajá cerquita del suelo y quedate quieto",
  "ejercicio.efecto-suelo.bien":
    "¡La aguja bajó! Cerca del suelo, el aire que empuja el rotor rebota en el suelo y te ayuda a sostenerte. Es el efecto suelo",
  "palabra.quieto": "Quieto",
  "ejercicio.bienDespresurizacion":
    "Ejercicio hecho: máscara primero, abajo rápido hasta donde se respira y al aeropuerto más cercano. Así lo practican los pilotos de línea en el simulador",
  "ejercicio.bienParado":
    "Paraste a tiempo y en la pista: eso es hacerlo bien. Renunciar a tiempo también es ganar",
  "ejercicio.paradoTrasV1":
    "Paraste, y te alcanzó la pista. Pasada V1 lo seguro es seguir volando, que el avión vuela con un motor. La próxima, seguimos",
  "ejercicio.seguidoAntesDeV1":
    "Volviste bien. Antes de V1 todavía queda pista, y lo seguro es parar. La próxima, paramos",
  "ejercicio.seguidoConElTrenFuera":
    "Volviste bien. Pero en este avión, con el tren todavía fuera, lo seguro es parar: con un motor y el tren fuera apenas sube. La próxima, paramos",
  "ejercicio.otraVez":
    "El ejercicio no salió esta vez. En el simulador se repite las veces que haga falta: vamos otra vez",
  "palabra.otraVez": "Otra vez",

  /*
   * ── **El ejercicio de la tormenta** ─────────────────────────────────────
   *
   * No es una emergencia: es no entrar en una nube de tormenta. Se rodea de
   * lejos —veinte millas del rojo del radar—, por el lado del viento; si se
   * entra, se cuenta con calma qué pasa y se repite; y un rayo que toca el
   * avión no le hace nada. Las fuentes, en `flight/practica-de-tormenta.ts`.
   *
   * La presentación, lo de dentro y el final, en los cuatro peldaños; lo demás,
   * en los tres de abajo, que en el de cabina lo dicen la radio y el radar.
   * Todo en calma: ver `PENDIENTE-VOCES-tormenta.md`.
   */
  "ejercicio.tormenta.antes":
    "Hoy volamos con una tormenta. ¿Ves esa nube enorme allá adelante, alta como una torre? Es una tormenta, y a una tormenta no se entra: la vamos a rodear de lejos, con calma",
  "ejercicio.tormenta.porQue":
    "Adentro de esa nube el aire sube y baja muy fuerte, llueve mucho y puede caer granizo. Por eso no se entra. Girá a la derecha, del lado de donde viene el viento, y dejala bien lejos",
  // Con los números: nombra el radar, así que solo con la carta a la vista.
  "ejercicio.tormenta.radar":
    "En el radar se ve: el rojo y el magenta son lo más fuerte, y ahí no se entra. A una tormenta así se la deja a veinte millas, unos treinta y siete kilómetros. Girá a la derecha, del lado del viento, lejos del yunque",
  "ejercicio.tormenta.avisamos":
    "Le avisamos al control que vamos a rodear la tormenta, y prendemos el cartel del cinturón: cerca de una tormenta el aire se mueve, y con el cinturón puesto un salto no te levanta del asiento",
  "ejercicio.tormenta.masDerecha":
    "Girá un poco más a la derecha: así todavía pasamos muy cerca de la tormenta",
  "ejercicio.tormenta.masIzquierda":
    "Girá un poco más a la izquierda: así todavía pasamos muy cerca de la tormenta",
  "ejercicio.tormenta.asiVa":
    "¡Así! Con este rumbo la dejamos lejos. Seguí derecho hasta que la tormenta quede atrás",
  "ejercicio.tormenta.rayoLejos":
    "¿Viste el destello adentro de la nube? Fue un rayo. Las tormentas tienen muchos, y desde lejos no nos hacen nada. Y si algún día un rayo toca un avión, tampoco: el avión está hecho para eso",
  "ejercicio.tormenta.adentro":
    "Entramos en la tormenta: por eso se sacude, llueve fuerte y suena el granizo. Con calma: cinturón puesto, alas derechas, y seguí derecho, que es el camino más corto para salir",
  "ejercicio.tormenta.rayoEnElAvion":
    "Nos tocó un rayo, y no pasa nada. Casi toda la electricidad corre por la chapa de afuera del avión y sigue de largo: está hecho para eso. A cada avión de línea le pasa una o dos veces por año",
  "vuelo.trueno.contar":
    "¿Oíste el trueno? Llegó unos segundos después del rayo, porque el sonido es mucho más lento que la luz: tarda unos tres segundos en recorrer un kilómetro. Con el próximo rayo, contá los segundos hasta que suene el trueno y dividilos entre tres: así sabés a cuántos kilómetros cayó",
  "ejercicio.tormenta.salimos":
    "Ya salimos. Así es adentro de una tormenta: sacude, llueve fuerte y graniza. Por eso no se entra: se la rodea de lejos. Vamos otra vez, desde el principio",
  "ejercicio.tormenta.bien":
    "¡Muy bien! Rodeaste la tormenta y la dejaste bien lejos, como hacen los pilotos de verdad. Ahora, de vuelta a casa",
  "ejercicio.tormenta.bienCerca":
    "La rodeaste sin entrar: bien hecho. Pasamos un poco cerca: la próxima, más lejos todavía, que de una tormenta así se pasa a veinte millas",
  // La palabra de cada tarjeta, en el peldaño de la palabra.
  "palabra.rodeala": "Rodeala",
  "palabra.masLejos": "Más lejos",
  "palabra.rayo": "Un rayo",
  "palabra.derecho": "Derecho",
  /*
   * **«Seguí la aguja»** (#51, ADR 0030, enmienda H26b): el NDB del campo en
   * el ADF, su morse y volar hacia él. Genéricas, sin el nombre de la radio,
   * porque valen en todos los campos con NDB; el nombre lo dice su morse y lo
   * escribe la carta. Grabadas en calma, como las demás del ejercicio.
   */
  "ejercicio.aguja.antes":
    "Hoy seguimos la aguja. Allá adelante hay una radio, una antena que transmite sola, y el ADF tiene una aguja que apunta siempre hacia ella. Vamos a llegar hasta la antena sin mirar afuera, solo con la aguja",
  "ejercicio.aguja.sintonizar":
    "Primero, poné la radio del campo en el ADF: tocala en el plano, o apretá el ocho",
  "ejercicio.aguja.identificada":
    "¿Oíste los pitidos? Es su nombre en morse, el mismo que trae la carta: así sabés que es la radio que querés. Ahora girá hasta que la aguja apunte arriba, al morro, y seguila",
  "ejercicio.aguja.curva":
    "Mirá en el plano la raya que vas dejando: no es recta, se curva. El viento te empuja de costado, y la aguja te hace girar cada vez un poco más. Es la curva del perro, el que corre siempre derecho hacia su dueño",
  "ejercicio.aguja.alVientoDerecha":
    "Para ir derecho, apuntá un poco al viento: girá unos grados a la derecha, de donde viene, y dejá la aguja quieta un poco a la izquierda",
  "ejercicio.aguja.alVientoIzquierda":
    "Para ir derecho, apuntá un poco al viento: girá unos grados a la izquierda, de donde viene, y dejá la aguja quieta un poco a la derecha",
  "ejercicio.aguja.asiVa":
    "¡Así! La aguja quieta a un lado y la raya derecha: estás corrigiendo el viento, como los pilotos de verdad",
  "ejercicio.aguja.bien":
    "¡Pasamos por encima de la radio! ¿Viste? La aguja dio la vuelta y ahora apunta atrás. Llegaste guiándote solo con la aguja",
  /*
   * **«¿En qué radial estoy?»** (#51, ADR 0030, enmienda H26c): el VOR del
   * campo en la NAV, su morse, centrar la barra con FROM, girar el avión y
   * ver que la barra no se mueve, y volver a la radio con TO hasta pasarla.
   * Genéricas, sin el nombre del VOR ni el número del radial: el nombre lo
   * dice su morse, y el número se lee en el OBS. Grabadas en calma.
   */
  "ejercicio.radial.antes":
    "Hoy vamos a saber dónde estamos con la radio. Allá hay un VOR, una radio que envía un radial para cada lado, como los rayos de una rueda. La NAV te dice en cuál de esos rayos estás, apunte adonde apunte el morro",
  "ejercicio.radial.sintonizar": "Primero, poné el VOR del campo en la NAV: tocalo en el plano, o apretá el siete",
  "ejercicio.radial.identificada":
    "¿Oíste los pitidos? Es su nombre en morse, el mismo que trae el plano: es el VOR que querés. Ahora girá el OBS, con el nueve y el cero, hasta que la barra quede en el centro con FROM",
  "ejercicio.radial.centrada":
    "¡Ahí está! Con la barra en el centro y FROM, el número del OBS es tu radial: estás en ese rayo de la rueda. Ahora girá el avión un cuarto de vuelta, para cualquier lado, y mirá la barra",
  "ejercicio.radial.giro":
    "¿Viste? El morro dio un cuarto de vuelta y la barra casi no se movió: lo poquito que se mueve es lo que avanzaste, no lo que giraste. El radial dice dónde estás, no adónde mirás",
  "ejercicio.radial.haciaLaRadio":
    "Ahora vamos a la radio por tu radial. Girá el OBS media vuelta, dejándolo apretado, hasta que diga TO, y volá con la barra en el centro: si se va a un lado, girá un poco hacia ese lado",
  "ejercicio.radial.pasada":
    "¡Pasamos por encima de la radio! ¿Viste? Justo encima sale la bandera, porque ahí no sabe qué decir, y del otro lado TO y FROM se dan vuelta. Llegaste con la barra sola",
  /*
   * **«Interceptar un radial»** (#51, ADR 0030, enmienda H26e): el radial
   * pedido en el OBS, la barra a tope, cortarlo de costado, virar antes de
   * que la barra llegue al centro y quedarse en él corrigiendo el viento.
   * Genéricas: el número del radial se escribe en la tarjeta
   * (`ejercicio.interceptar.pedido`), no se dice. Grabadas en calma.
   */
  "ejercicio.interceptar.pedido": "Salí por el R-{radial} {id}",
  "ejercicio.interceptar.antes":
    "Hoy vamos a salir por un radial, como en una salida de verdad. El número está en la tarjeta: ponelo en el OBS con el nueve y el cero; si lo dejás apretado, gira solo",
  "ejercicio.interceptar.aTope":
    "La barra se fue a tope: el radial queda de ese lado. Seguí cortándolo de costado, sin apuntarle derecho, y mirá la barra",
  "ejercicio.interceptar.seMueve":
    "¡Ya se mueve! El radial está cerca. Empezá a virar ahora, de a poquito, antes de que la barra llegue al centro: el avión gira en curva, y si esperás, te pasás",
  "ejercicio.interceptar.pasado":
    "Te pasaste un poquito: la barra cruzó al otro lado. No pasa nada, volvé hacia ella de a poco. La próxima, empezá a virar un poco antes",
  "ejercicio.interceptar.establecido":
    "¡Estás en el radial! La barra quieta en el centro: así se sale por un radial, como los pilotos de verdad",
  "ejercicio.interceptar.establecidoAlViento":
    "¡Estás en el radial, con la barra quieta en el centro! Fijate en el morro: no apunta justo al número del OBS, apunta un poco contra el viento. Es lo que hace falta para que no te saque del radial",
  /*
   * **«Dos radiales que se cortan»** (#51, ADR 0030, enmienda H26g): con una
   * sola NAV, el radial del VOR del campo, el de la otra radio, y la cruz de
   * las dos rayas en el plano. Genéricas: las dos radios y los radiales
   * leídos se escriben en la tarjeta («FTV, LTE», «R-102 FTV»), no se dicen.
   * Grabadas en calma.
   */
  "ejercicio.cruce.antes":
    "Hoy vamos a saber dónde estamos solo con la radio, con dos VOR. Las dos radios están en la tarjeta. Primero, con esta: girá el OBS hasta que la barra quede en el centro con FROM",
  "ejercicio.cruce.primera":
    "Ese número es tu radial: una raya que sale de la radio, y vos estás en algún lugar de ella. Mirala en el plano. Con una sola raya, no se sabe en qué punto",
  "ejercicio.cruce.otra":
    "Para saber en qué punto, hace falta otra raya. Poné la otra radio en la NAV: tocala en el plano, o apretá el siete hasta oír su nombre",
  "ejercicio.cruce.aqui":
    "¡Ahí estás! Mirá el plano: las dos rayas se cortan justo donde está el avión. Así se sabe dónde estás sin ver nada, solo con dos radios",
  "ejercicio.cruce.tarde":
    "Mirá el plano: la cruz quedó lejos del avión. Mientras ponías y leías la segunda, el avión siguió volando, y la primera raya ya no pasaba por él. La próxima, leelas rápido, o volá hacia una de las dos radios, que así su raya no cambia",
  /*
   * **«Aterrizar con las agujas»** (#51, ADR 0030, enmienda H26i): el ILS de
   * la pista, el localizador cortado de costado, la senda capturada desde
   * abajo y las dos agujas en cruz hasta los mínimos; ahí, la pista o la
   * frustrada, que se felicita igual. Genéricas: el ILS, su frecuencia y su
   * curso se escriben en la tarjeta («ILS 01 IFV 109.50 CRS 005»), no se
   * dicen. Grabadas en calma.
   */
  "ejercicio.ils.antes":
    "Hoy bajamos hasta la pista solo con las agujas, como dentro de una nube. El ILS ya está en la NAV: una aguja dice de qué lado queda la pista, y la otra si vamos altos o bajos",
  "ejercicio.ils.sintonizar":
    "Poné el ILS de la pista en la NAV: tocalo en el plano, o apretá el siete hasta oír su nombre",
  "ejercicio.ils.aTope":
    "La aguja del localizador está a tope: la pista queda de ese lado. Seguí cortándolo así, de costado, y mirá la aguja",
  "ejercicio.ils.seMueve":
    "¡Ya se mueve! Virá ahora hacia ella, sin esperar: el localizador es cuatro veces más fino que un VOR, y se cruza enseguida",
  "ejercicio.ils.enElLocalizador":
    "Estamos en el localizador. Ahora la senda: su aguja está arriba, porque vamos por debajo. Seguí nivelado, y cuando baje al centro, empezamos a bajar",
  "ejercicio.ils.capturada":
    "¡La senda! Las dos agujas en cruz. Ahora bajamos así: si la de la senda sube, bajá menos; si baja, bajá más. Y la otra, siempre en el centro",
  "ejercicio.ils.pista":
    "¡Mínimos, y ahí está la pista! Ahora mirá afuera y aterrizá, como siempre",
  "ejercicio.ils.frustrada":
    "Mínimos, y una aguja se salió del centro: frustrada. Gas, morro arriba y a subir. Irse a tiempo también es ganar",
  /*
   * Y el cierre, en el panel del final, ya en el suelo o ya subiendo: la
   * frase de los mínimos decía «aterrizá» a quien ya había aterrizado. Las
   * dos aciertan, y la frustrada se felicita igual que la pista. La de la
   * pista la dice además la instructora; la de la frustrada solo se lee,
   * que la frustrada ya tiene su voz (`vuelo.frustrada`): un suceso, una voz.
   */
  "ejercicio.ils.cierrePista":
    "¡Aterrizaste con las agujas! Bajaste por el localizador y la senda hasta los mínimos, y ahí estaba la pista. Así se baja hasta una pista que no se ve",
  "ejercicio.ils.cierreFrustrada":
    "¡Bien decidido! Con una aguja fuera del centro, o sin ver la pista, se sube y se vuelve a probar. Así lo hacen los pilotos de verdad, y eso también es ganar",
  /*
   * **«Apuntá al viento»** (#51, ADR 0031): el morro en un sitio que se ve
   * con el viento de costado, la raya blanca del camino que se aparta de la
   * magenta, y apuntar un poco al viento. Genéricas: el nombre del sitio se
   * escribe en la tarjeta, no se dice. Cortas, para decirlas en calma.
   */
  "ejercicio.deriva.sitio": "{sitio}",
  // Sin decir si hay viento: en calma (`?viento=000/0`) también se presenta, y lo dice la raya blanca.
  "ejercicio.deriva.antes":
    "Apuntá el morro justo al final de la raya magenta, y dejalo quieto ahí. Mirá la raya blanca: va adonde va el avión",
  "ejercicio.deriva.deLado":
    "¿Viste? La raya blanca se va de costado: el viento nos empuja, aunque el morro apunte bien. Apuntá un poquito al viento",
  "ejercicio.deriva.alViento": "¡Eso! Con el morro un poquito al viento, la raya blanca sale derecha",
  "ejercicio.deriva.enCalma":
    "Hoy no hay viento: el avión va justo adonde apunta el morro, y la raya blanca sale derecha",
  "ejercicio.deriva.deLargo":
    "Pasamos de costado. No pasa nada: girá y volvé, con el morro un poquito al viento",
  "ejercicio.deriva.llegaste":
    "¡Llegamos! Fijate: el morro no apuntaba justo, apuntaba un poquito al viento. Así se llega con viento de costado",
  "ejercicio.deriva.llegasteEnCurva":
    "¡Llegamos, pero en curva! Mirá la raya blanca: se dobló. La próxima, apuntá un poquito al viento desde el principio",
  "ejercicio.deriva.llegasteEnCalma": "¡Llegamos! Sin viento, el camino va justo adonde apunta el morro",
  // El panel del final: se lee, no se dice.
  "ejercicio.deriva.cierre": "Con viento de costado, el morro va un poco al viento y el camino sale derecho",
  // La corrección en grados, de Taguató para arriba, delante de la frase.
  "ejercicio.deriva.grados": "{n}° al viento",
  /*
   * **La final con viento cruzado** (#92, H32a): el cangrejo y el ala baja.
   * Cortas, para decirlas en calma en la final, que va deprisa; la del pie,
   * la más corta de todas, porque se dice a cincuenta pies del suelo. El lado
   * del pie se dice: con el viento de la izquierda el morro va a la izquierda
   * y se endereza con el derecho.
   */
  "ejercicio.cangrejo.antes":
    "Hoy el viento viene de costado. Llevá el avión por la raya del centro, y dejá que el morro mire al viento",
  "ejercicio.cangrejo.enCangrejo": "¡Eso es el cangrejo! El morro mira al viento y el avión va derecho por la raya",
  "ejercicio.cangrejo.pieDerecho": "Ahora, pie derecho: el morro a la pista",
  "ejercicio.cangrejo.pieIzquierdo": "Ahora, pie izquierdo: el morro a la pista",
  "ejercicio.ala-baja.antes":
    "Hoy el viento viene de costado. Bajá un poquito el ala del viento, y con el pie contrario llevá el morro a la pista",
  "ejercicio.ala-baja.conElAlaBaja": "¡Eso! El ala del viento abajo y el morro en la pista: así se resbala",
  "ejercicio.ala-baja.rueda": "¡Bien! Primero la rueda del viento, y el morro en la pista",
  "ejercicio.cruzado.derecho": "¡Bien! Tocaste con el morro en la pista",
  "ejercicio.cruzado.torcido":
    "Tocaste un poco torcido, y las ruedas tiran de lado. La próxima, el morro a la pista antes de tocar",
  // Los paneles del final: se leen, no se dicen.
  "ejercicio.cangrejo.cierre":
    "Con viento de costado se baja en cangrejo, el morro al viento; justo antes de tocar, pie y el morro a la pista",
  "ejercicio.ala-baja.cierre":
    "Con viento de costado se baja con el ala del viento abajo y el pie contrario, y se toca primero con la rueda del viento",
  "ejercicio.cruzado.cierreAlAire":
    "¡Bien decidido! Con viento de costado, irse al aire y volver a probar también es aterrizar bien",
  // Los grados, de Taguato para arriba, delante de la frase.
  "ejercicio.cangrejo.grados": "{n}° al viento",
  "ejercicio.ala-baja.grados": "{n}° de ala",
  /*
   * **El despegue de pista corta** (#91, H35a): frenos, motor a tope y
   * soltar; despacio y empinado hasta pasar los árboles, y después más
   * rápido. Se habla de «despacio» y «más rápido», no de Vx y Vy: las cifras
   * salen delante de la frase desde Taguato. Las del aire, cortas, que se
   * dicen subiendo con el monte delante.
   */
  "ejercicio.pista-corta.antes":
    "Hoy salimos de una pista corta, con árboles al final. Frenos puestos y motor a tope; soltás, y en el aire, despacio y con la nariz alta hasta pasar los árboles",
  "ejercicio.pista-corta.solta": "Motor a tope. ¡Ahora, soltá los frenos!",
  "ejercicio.pista-corta.alAngulo": "¡Eso! Despacio y empinado: así se sube más en cada metro",
  "ejercicio.pista-corta.masDespacio": "Vas rápido. Un poco más de nariz: más despacio, más empinado",
  "ejercicio.pista-corta.pasaste": "¡Pasaste los árboles con margen! Ahora bajá un poquito la nariz, para subir más rápido",
  "ejercicio.pista-corta.pasasteJusto": "Pasaste muy cerca de los árboles. Ahora bajá un poquito la nariz, para subir más rápido",
  "ejercicio.pista-corta.enVy": "¡Bien! Así se sube más rápido",
  // Los paneles del final: se leen, no se dicen.
  "ejercicio.pista-corta.cierre":
    "De una pista corta: frenos, motor a tope y soltar; despacio y empinado hasta pasar los árboles, y después más rápido, que sube más deprisa",
  "ejercicio.pista-corta.cierreJusto":
    "Pasaste muy cerca de los árboles. La próxima, recién despegado, despacio y con la nariz alta hasta pasarlos: así se sube más en cada metro",
  "ejercicio.pista-corta.cierreParado":
    "¡Bien decidido! Parar en la pista cuando no da también es despegar bien",
  /*
   * **La carga suelta** (#91, H38g): subiendo, la maleta sin amarrar se va al
   * fondo de la bodega y el avión se pone cola pesada. Lo que se dice va en
   * el orden del procedimiento: el avión primero —empujar y compensar—, y
   * después suave, con velocidad de sobra y a la pista más cercana. Ver
   * `flight/carga-suelta.ts`.
   */
  "ejercicio.carga.antes":
    "Hoy practicamos la carga suelta. La maleta de la bodega va sin amarrar, y subiendo se va a correr para atrás. Empujamos la palanca, compensamos y volvemos a la pista, con calma",
  "ejercicio.carga.suelta": "Se corrió la maleta para atrás, y la nariz quiere subir. Empujá la palanca y compensá",
  "ejercicio.carga.despacio":
    "Ahora suave: sin virajes fuertes y con velocidad de sobra, lejos de la pérdida. Volvemos a la pista más cercana",
  "ejercicio.carga.amarrada": "La maleta iba amarrada, y no se movió. Por eso se amarra",
  "ejercicio.carga.bien":
    "Ejercicio hecho: con la carga corrida, palanca adelante, suave y a tierra. Por eso la carga va siempre amarrada",
  /*
   * **El tren de nariz que no sale** (#90, H70): al bajar el tren para
   * aterrizar, la rueda de adelante se queda en su hueco. En el orden de su
   * manual: primero la bajada de emergencia, y si tampoco, las ruedas de
   * atrás con la nariz arriba todo lo que aguante, y abajo despacito, sin
   * frenos. «Tren de nariz», como se dice de este lado del mar; sin cifras en
   * la voz, que las unidades cambian con el peldaño.
   */
  "ejercicio.tren-de-morro.antes":
    "Hoy practicamos el tren de nariz que no sale. Despegamos y metemos el tren. Al bajarlo para aterrizar, la rueda de adelante se va a quedar adentro: probamos la bajada de emergencia y, si tampoco sale, aterrizamos con la nariz arriba, con calma",
  "ejercicio.morro.noSale":
    "Bajó el tren, pero la rueda de adelante no salió: hay dos luces verdes y no tres, y la roja sigue prendida. Andá más despacio, que la compañera prueba la bajada de emergencia",
  "ejercicio.morro.emergencia": "La compañera tira de la perilla de emergencia, y el tren cae por su peso. Esperamos un poquito",
  /*
   * **El «recycle» de su manual** (H233): con la roja que sigue, antes de la
   * perilla se sube el tren y se vuelve a bajar (POH del Seneca III, p. 3-8).
   * Va detrás de `noSale`, que ya anuncia la de emergencia: por eso «antes».
   */
  "ejercicio.morro.recycle":
    "Antes, lo que pide su manual: la compañera sube el tren y lo vuelve a bajar. A veces, con eso sale",
  /*
   * **Justo antes de tocar, todo cortado** (H233): la lista de su toma sin
   * tren (POH del Seneca III, pp. 3-8 y 3-9). Corta, que quien vuela solo
   * vuela; y en plural de cabina, sin cifras.
   */
  "ejercicio.morro.corta":
    "La compañera corta la batería, los magnetos y el combustible. Vos, la nariz arriba",
  /*
   * **Las palas que tocan** (H233), cuando la nariz baja: se doblan y se
   * cambian, como en los informes de la TAIC y de la AAIB, sin heridos.
   */
  "ejercicio.morro.palas":
    "Las hélices tocaron la pista y se doblaron: se cambian, y nadie se lastima. Para eso cortamos todo. Sin frenos, que ya para solo",
  "ejercicio.morro.tampoco":
    "Tampoco salió. No pasa nada: avisamos a la torre y aterrizamos sobre las ruedas de atrás, con la nariz arriba todo lo que aguante. Cuando ya no aguante, la bajamos despacito, y sin frenos",
  "ejercicio.morro.bien":
    "Ejercicio hecho: subir y bajar el tren, la bajada de emergencia, todo cortado antes de tocar, y la nariz arriba todo lo que aguantó. Así sale bien casi siempre",
  /*
   * **El reventón en la carrera** (#90, H74): la presentación, el golpe con el
   * pie que se pisa —una frase corta por lado, que quedan cinco segundos para
   * rotar—, el tren que se queda afuera, qué se dice si se mete igual, la toma
   * y los dos cierres. «Conviene seguir» y no «hay que»: es lo que recomienda
   * la guía de la FAA así de rápido, y parar en la pista también vale. Ver el
   * ADR 0014, enmienda H74.
   */
  "ejercicio.reventon.antes":
    "Hoy practicamos una rueda que se revienta corriendo por la pista, casi a la velocidad de despegar. Vas a oír un golpe, y el avión va a tirar para un lado: lo sostenés en el eje con el otro pie. Así de rápido conviene seguir: dejamos el tren afuera, avisamos a la torre y volvemos con toda la pista por delante. Y si parás dentro de la pista, también está bien",
  "ejercicio.reventon.izquierda": "Se reventó una rueda de la izquierda: pie derecho, y seguimos",
  "ejercicio.reventon.derecha": "Se reventó una rueda de la derecha: pie izquierdo, y seguimos",
  "ejercicio.reventon.tren":
    "El tren lo dejamos afuera: adentro, la goma rota se puede enganchar. Con los dos motores, el avión sube bien igual. Avisamos a la torre, y volvemos",
  "ejercicio.reventon.sacalo":
    "Con una rueda rota, el tren va mejor afuera: adentro, la goma suelta se puede enganchar. Sacalo, y volvemos así",
  "ejercicio.reventon.toma":
    "Al tocar, el avión va a tirar otra vez para el lado de la rueda rota: sostené el eje con el otro pie, y frená suave y parejo, con calma",
  "ejercicio.reventon.bien":
    "Ejercicio hecho: con una rueda rota, casi a la velocidad de despegar, conviene seguir. Volviste con toda la pista por delante, y así alcanza con frenar con calma",
  "ejercicio.reventon.bienParado":
    "Paraste dentro de la pista, y parar también es ganar. Con una rueda rota se frena peor: por eso, casi a la velocidad de despegar, lo que suele convenir es seguir, y volver con toda la pista por delante",
  /*
   * **El reventón al tomar** (#90, H84): la presentación, el golpe de cada lado
   * con su pie —corta, que el avión ya tira—, el freno con la reversa, parar en
   * la pista, qué se dice si se deja rodando y los dos cierres. «Suavecito» es
   * el «no corregir de más» del #90; lo de la reversa entera y el freno con el
   * pie, del manual de Boeing (*737 NG FCTM*, p. 8.40); lo de la goma que
   * golpea, del VP-CRC, y lo de la otra rueda, de ese manual. Ver el ADR 0014,
   * enmienda H84.
   */
  "ejercicio.reventon-al-tomar.antes":
    "Hoy practicamos una rueda que se revienta al aterrizar. Damos la vuelta y, al tocar la pista, vas a oír un golpe, y el avión va a tirar para un lado. Son tres cosas: lo sostenés en el eje con el otro pie, suavecito; frenás con el pie, parejo, y con la reversa; y parás ahí, en la pista, sin apuro por salir",
  "ejercicio.rueda.izquierda": "Se reventó una rueda de la izquierda: pie derecho, suavecito",
  "ejercicio.rueda.derecha": "Se reventó una rueda de la derecha: pie izquierdo, suavecito",
  "ejercicio.rueda.freno": "Ahora frená suave y parejo, y sacá toda la reversa, que no es de las ruedas",
  "ejercicio.rueda.para": "Pará acá, en la pista. No hay apuro por salir",
  "ejercicio.rueda.rodando":
    "Con la rueda rota es mejor parar en la pista: rodando, la goma suelta golpea el avión por abajo, y la otra rueda se calienta. Pará cuando puedas, con calma",
  "ejercicio.rueda.bien":
    "Ejercicio hecho: el eje con el pie, sin corregir de más; el freno, suave y parejo; y parar en la pista, sin apuro. Ahora vienen a mirar la rueda, y la pista espera a que junten la goma",
  "ejercicio.rueda.bienFuera":
    "Ejercicio hecho: sostuviste el eje y frenaste con calma. La próxima, pará en la pista: así la goma rota no golpea más, y vienen a mirar la rueda ahí mismo",
  /*
   * **El ave en el motor** (#90, H77): la presentación, el golpe de cada lado
   * con su pie, qué son los estallidos, la palanca de ese motor —atrás,
   * adelante, y si aguanta o no— y los dos cierres. Lo de «casi nunca es
   * grave» y «primero volamos» es de la guía de la FAA para tripulaciones; lo
   * de los veinte minutos del ensayo, de 14 CFR 33.76 (c)(7). «Estallido» y no
   * «explosión»: nada explota. Ver el ADR 0014, enmienda H77.
   */
  "ejercicio.ave.antes":
    "Hoy practicamos un ave que se mete en un motor, después de despegar. Vas a oír un golpe, y después unos estallidos con un fogonazo: es el aire del motor, que por un momento se da vuelta. Suena fuerte, y casi nunca es grave. Primero volamos: el pie del otro lado, y la velocidad. Después llevamos atrás la palanca de ese motor hasta que se calle, y volvemos",
  "ejercicio.ave.izquierdo": "Entró un ave en el motor izquierdo: pie derecho, y seguimos subiendo",
  "ejercicio.ave.derecho": "Entró un ave en el motor derecho: pie izquierdo, y seguimos subiendo",
  "ejercicio.ave.petardeo":
    "Esos estallidos son el aire del motor, que se da vuelta y sale por adelante con un fogonazo. El avión sigue subiendo: sostené el pie y la velocidad, con calma",
  "ejercicio.ave.palanca":
    "Ya tenemos altura. Llevo atrás la palanca de ese motor, sin apuro, hasta que se calle",
  "ejercicio.ave.adelante":
    "Se calló. Ahora la empujo de a poquito, a ver hasta dónde aguanta",
  "ejercicio.ave.aguanta":
    "Así aguanta, y ahí la dejamos, sin pasarnos. Avisamos a la torre, y volvemos con los dos motores andando",
  "ejercicio.ave.noAguanta":
    "Volvió a estallar: la llevo atrás del todo, y paro ese motor. El avión vuela bien con el otro. Avisamos a la torre, y volvemos",
  "ejercicio.ave.bien":
    "Ejercicio hecho: primero volar, y después la palanca de ese motor. A los motores así los ensayan metiéndoles aves a toda potencia, y tienen que seguir andando veinte minutos. Por eso se vuela con calma",
  "ejercicio.ave.bienParado":
    "Ejercicio hecho: primero volar, después la palanca, y como no aguantaba, lo paramos. A los motores así los ensayan metiéndoles aves, y con la más grande lo que se les pide es que se puedan parar sin peligro. Y el avión vuela bien con el otro",
  /*
   * **El regreso con el avión pesado** (#90, H178): la presentación, el aviso
   * de cabina —un desmayo, la urgencia médica más corriente a bordo, contado
   * sin drama: ya se despertó—, por qué hay que tocar suave, con o sin vaciado
   * de combustible, cómo se toca en la final y los dos cierres. La toma, del
   * manual de Boeing (*737 NG FCTM*, pp. 6.50 y 6.51); el porqué, de la norma
   * del tren (CS 25.473). Ver `flight/toma-pesada.ts` y el ADR 0019, enmienda
   * H178.
   */
  "ejercicio.regreso-pesado.antes":
    "Hoy practicamos volver con el avión pesado. Salimos llenos, con toda la gente y combustible para ir lejos, y al rato de despegar un pasajero se va a sentir mal: volvemos. El avión va a pesar más de lo que puede pesar al aterrizar. Se puede aterrizar igual, porque primero está la seguridad, pero tocando suave",
  "ejercicio.pesado.malestar":
    "Nos llaman de la cabina: un pasajero se desmayó. Ya se despertó, pero conviene que lo vea un médico en tierra, así que volvemos. Avisamos a la torre con PAN PAN: es urgente, y el avión está bien",
  "ejercicio.pesado.pesa":
    "Salimos con combustible para ir lejos, y este avión no lo puede tirar en el aire: aterrizamos pesados. Se puede, porque primero está el pasajero, pero hay que tocar suave: con tanto peso, el tren aguanta menos golpe",
  "ejercicio.pesado.pesaConVaciado":
    "Salimos con combustible para ir lejos. Este avión lo puede tirar en el aire, pero tarda, y el pasajero no tiene que esperar: aterrizamos pesados. Se puede, porque primero está la seguridad, pero hay que tocar suave: con tanto peso, el tren aguanta menos golpe",
  "ejercicio.pesado.toma":
    "Con este peso, que no baje más rápido que de costumbre. Al final recogé como siempre y tocá en su sitio, sin quedarte flotando para buscar una toma perfecta",
  "ejercicio.pesado.bien":
    "Ejercicio hecho: volviste enseguida con el avión pesado, avisaste con PAN PAN y tocaste suave. Igual se anota en el libro del avión y lo revisan, que es lo de siempre después de una toma pesada",
  "ejercicio.pesado.bienDuro":
    "Ejercicio hecho: volver enseguida con el avión pesado era lo que había que hacer. Antes de que vuelva a volar le revisan el tren, y la próxima, más suave",
  /*
   * **El ave contra el parabrisas** (#90, H227): la presentación, el golpe,
   * por qué aguanta —abajo, la instructora; en el de cabina, no—, cómo se
   * mira qué capa se rajó, el aviso a la torre con la vuelta y el cierre. El
   * ensayo del ave, de 14 CFR 25.775 (b); el lápiz, del *737 NG Flight Crew
   * Training Manual*, p. 8.49; que la torre avisa a los demás, de la FAA (JO
   * 7110.65, 2-1-23); que después de un ave se revisa, de la p. 8.19 del
   * mismo manual. «Vidrio» y no «cristal», que es como se dice allá. Ver el ADR
   * 0014, enmienda H227.
   */
  "ejercicio.parabrisas.antes":
    "Hoy practicamos un ave que choca contra el parabrisas, al subir. Vas a oír un golpe y a ver una mancha con el vidrio rajado. Asusta, pero el vidrio aguanta: está hecho para eso. Primero volamos, mirando por donde se ve. Después miramos la raja, avisamos a la torre y volvemos",
  "ejercicio.parabrisas.golpe": "Un ave contra el parabrisas. El vidrio aguanta: seguí volando, y mirá por donde se ve",
  "ejercicio.parabrisas.porque":
    "A ese vidrio lo prueban disparándole un ave grande a toda velocidad, y no la deja pasar. Por eso seguimos con calma",
  "ejercicio.parabrisas.lapiz":
    "Ya tenemos altura, y miro la raja: le pongo la punta de un lápiz y muevo la cabeza. La raja se mueve, así que es la capa de afuera. La de adentro, que es la que aguanta, está entera",
  "ejercicio.parabrisas.volver":
    "Le aviso a la torre del ave, para que avise a los que vienen, y volvemos. Después de un ave, al avión lo revisan",
  "ejercicio.parabrisas.bien":
    "Ejercicio hecho: primero volaste, con calma, mirando por donde se veía. El vidrio aguantó, que para eso lo ensayan con aves. Ahora lo revisan, y le cambian el vidrio rajado",
  /*
   * **El amerizaje** (#90, H237): la presentación, las olas, los chalecos, la
   * final y el cierre, que es uno de cuatro según cómo se tocó. Las olas, del
   * AIM 6-3-3 («avoid the face of a swell»); trescientos pies por minuto y las
   * alas niveladas, del FCTM del 737 (p. 8.5) y del manual del 172 (3-5); el
   * chaleco inflado al salir, de los dos. El Hudson, del NTSB (AAR-10/03): salieron
   * los 155. Ver el ADR 0014, enmienda H237.
   */
  "ejercicio.amerizaje.antes":
    "Hoy practicamos amerizar: tocar el agua, sin pista. Un avión lo hizo en el río Hudson, y salieron todos. Preparamos el avión y bajamos despacito",
  "ejercicio.amerizaje.olas":
    "Contra las olas se frena de golpe. Virá hasta ir a lo largo de ellas, aunque el viento quede de costado",
  "ejercicio.amerizaje.chalecos":
    "Atrás, la tripulación les pone el chaleco a todos. Se infla al salir del avión, nunca adentro",
  "ejercicio.amerizaje.avisos":
    "Eso suena porque el avión no sabe que vamos al agua. El tren queda adentro, y seguimos bajando despacito",
  "ejercicio.amerizaje.final": "Alas bien niveladas, y bajá lo más despacio que puedas, con la nariz un poco arriba",
  "ejercicio.amerizaje.bien":
    "¡Muy bien! Alas niveladas, despacito y a lo largo de las olas: así se toca el agua. Ahora salimos, y el chaleco se infla afuera",
  "ejercicio.amerizaje.alas": "Tocamos con un ala baja. Sobre el agua, las alas van bien niveladas. Probamos otra vez",
  "ejercicio.amerizaje.contraLasOlas":
    "Tocamos contra las olas, y su cara frena de golpe. Se toca a lo largo de ellas. Probamos otra vez",
  "ejercicio.amerizaje.rapido":
    "Tocamos bajando rápido. Sobre el agua se toca lo más despacio posible. Probamos otra vez",
  /*
   * **La cortante de viento en la final** (#35, H244): la presentación, que
   * cuenta antes qué va a pasar y qué se hace. El reventón, de Oseguera y
   * Bowles (NASA TM-100632); el gas a fondo y la nariz arriba, de la
   * *Windshear Training Aid* de la FAA. Ver el ADR 0027, enmienda H244.
   */
  "ejercicio.cortante.antes":
    "Hoy aterrizamos con una tormenta cerca de la pista. Debajo, el aire baja y se abre: si el avión avisa de cortante, gas a fondo y arriba, sin dudar",
  // La nota del cierre, escrita y con cifras: no se dice.
  "ejercicio.amerizaje.nota": "Alas {alas}°, V/S {vs} ft/min, {olas}° de las olas",
  /**
   * **La sesión de simulador con su guion** (H238): la presentación cuenta el
   * tiempo que trae, que se ve, y no qué va a fallar; y el cierre de la que
   * encadenó dos averías. Ver `flight/guion-del-simulador.ts`.
   */
  "ejercicio.simulador.conTiempo":
    "Sesión de simulador, con nubes bajas, llovizna y rachas. Puede fallar más de una cosa, y no te digo qué ni cuándo. De a una: volá el avión y hacé cada procedimiento",
  "ejercicio.simulador.bienDos":
    "Sesión hecha: dos averías, una detrás de otra y con mal tiempo, y cada una con su procedimiento. Así se vuela en el simulador",
  /*
   * **El fallo de radio** (H71): la presentación, la radio que se calla con
   * su 7600, lo que dice cada luz de la lámpara, las alas que contestan y los
   * dos cierres. «Siete seis cero cero» con letras, que es como se dice un
   * código en voz alta, y la luz por su color y si parpadea: lo de cada luz
   * es lo del SERA para un avión en vuelo (apéndice 1, tabla AP 1-1), y lo de
   * contestar, su 3.1.2. Ver el ADR 0014, enmienda H71.
   */
  "ejercicio.fallo-de-radio.antes":
    "Hoy practicamos quedarnos sin radio. Al subir se va a callar, a propósito. No pasa nada: ponemos un número en el transpondedor que se lo dice a la torre, volvemos al circuito y miramos la torre, que nos va a hablar con luces",
  "ejercicio.radio.callada":
    "Se calló la radio: no oímos a la torre, y ella no nos oye. Todo bien: marco siete seis cero cero en el transpondedor, y con ese número la torre ya sabe que estamos sin radio. Seguimos el circuito, mirando la torre",
  "ejercicio.radio.destellos":
    "Mirá la torre: una luz verde que parpadea. Quiere decir que volvamos para aterrizar. Le contestamos moviendo las alas, de un lado al otro",
  "ejercicio.radio.destellosDeNoche":
    "Mirá la torre: una luz verde que parpadea. Quiere decir que volvamos para aterrizar. De noche se contesta con los faros: los prendo y los apago dos veces",
  "ejercicio.radio.alas":
    "Eso: con las alas le dijimos que la vimos. Ahora esperamos la luz verde fija para aterrizar",
  "ejercicio.radio.roja":
    "Luz roja fija: le dejamos el paso a otro avión y seguimos en el circuito. No aterrizamos: subimos, damos otra vuelta y miramos la torre",
  "ejercicio.radio.verde": "Luz verde fija: la torre nos deja aterrizar",
  "ejercicio.radio.bien":
    "¡Aterrizamos sin radio! El siete seis cero cero se lo dijo a la torre por nosotros, y la torre nos habló con su luz. Así lo hace un piloto de verdad",
  "ejercicio.radio.bienSinLaVerde":
    "Ya estamos en tierra. Sin radio, la pista es nuestra cuando la torre prende la verde fija: la próxima, la esperamos dando otra vuelta",
  /*
   * **Y donde la torre no tiene radar publicado** (H91), que es Encarnación:
   * el 7600 se marca igual, pero no es él quien se lo dice a esa torre. Se da
   * cuenta porque no se le contesta y porque nos ve volver —vigila mirando, DINAC
   * R 4444, 7.1.1.2—. No se dice que no tenga radar: el AIP no lo publica, y
   * eso no es decir que no lo haya; se dice lo que sí se sabe. Ver el ADR
   * 0014, enmienda H91.
   */
  "ejercicio.fallo-de-radio.antesSinRadar":
    "Hoy practicamos quedarnos sin radio. Al subir se va a callar, a propósito. No pasa nada: ponemos en el transpondedor el número de sin radio, volvemos al circuito y miramos la torre, que nos ve llegar y nos va a hablar con luces",
  "ejercicio.radio.calladaSinRadar":
    "Se calló la radio: no oímos a la torre, y ella no nos oye. Todo bien: marco siete seis cero cero, que sin radio se pone siempre, y lo ve quien nos tenga en su pantalla. La torre se da cuenta porque no contestamos y nos ve volver. Seguimos el circuito, mirando la torre",
  "ejercicio.radio.bienSinRadar":
    "¡Aterrizamos sin radio! La torre se dio cuenta porque no contestábamos, nos vio llegar y nos habló con su luz. Y el siete seis cero cero quedó puesto, para quien lo pudiera ver. Así lo hace un piloto de verdad",
  // La palabra de Tukã para soltar los frenos: «¡Frená!» diría lo contrario.
  "palabra.solta": "¡Soltá!",
  /*
   * **«Rumbo de noche»** (#51, peldaño 1): se sigue el río con la última luz,
   * anochece y queda el rumbo. La instructora habla de «la flecha» y «la
   * marca», que son lo que se ve en la rosa de cualquier cabina; el número
   * del rumbo se escribe en la tarjeta desde Taguató y no se dice. Cortas,
   * para decirlas en calma.
   */
  "ejercicio.rumbo.antes": "Seguí el río, que ya se puso el sol. Mirá cómo brilla el agua",
  "ejercicio.rumbo.anochece": "Ya es de noche y el río se va oscureciendo. Dejá la flecha quieta en la marca",
  "ejercicio.rumbo.seVa": "Se fue de la marca. Volvé despacito, sin apurarte",
  "ejercicio.rumbo.enLaMarca": "¡Eso! La flecha quieta en la marca",
  "ejercicio.rumbo.llegaste": "¡Llegamos! Ahí abajo sigue el río, al lado de las luces",
  "ejercicio.rumbo.llegasteAlLado": "Pasamos al costado, pero ahí está el río, al lado de las luces",
  // El rumbo pedido, de Taguató para arriba, delante de la frase.
  "ejercicio.rumbo.cifra": "Rumbo {n}",
  // Lo que se apartó el morro de media, de Taguató para arriba, al llegar.
  "ejercicio.rumbo.desvio": "±{n}° en promedio",
  // El panel del final: se lee, no se dice. Y dice lo que se apuró, que es lo único que no es de verdad.
  "ejercicio.rumbo.cierre":
    "De noche, el rumbo es el camino. De verdad, la noche tarda media hora en caer: acá la apuramos",
  /*
   * **«Rumbo y reloj»** (#51, ADR 0031, enmienda H26n): la estima sobre el
   * Chaco, rumbo tanto durante tantos minutos. Genéricas: el nombre del sitio,
   * el rumbo y el tiempo se escriben en la tarjeta y en el cronómetro, no se
   * dicen. Cortas, para decirlas en calma.
   */
  "ejercicio.estima.destino": "{sitio}",
  // El plan, escrito en la tarjeta delante de la frase: el rótulo de cabina no se traduce.
  "ejercicio.estima.plan": "HDG {rumbo} durante {tiempo}",
  "ejercicio.estima.antes":
    "Rumbo y reloj, sin mapa ni radio. Mantené el rumbo de la tarjeta hasta que el reloj llegue a cero, y ahí mirá abajo",
  "ejercicio.estima.porQue":
    "¿Viste que el rumbo no apunta derecho al pueblo? Apunta un poquito al viento, que nos empuja de costado",
  "ejercicio.estima.porQueEnCalma":
    "Hoy no hay viento, así que el rumbo apunta derecho al pueblo. Velocidad por tiempo es distancia",
  "ejercicio.estima.fueraDeRumbo": "Se nos fue el rumbo. Volvé al número de la tarjeta, y dejalo quieto ahí",
  "ejercicio.estima.unMinuto": "Falta un minuto. El rumbo quieto, y preparate para mirar abajo",
  "ejercicio.estima.debajo":
    "¡Mirá abajo! Ahí está el pueblo, justo debajo. Sin ver nada, con rumbo y reloj: así se cruzaban océanos",
  "ejercicio.estima.izquierda":
    "Mirá abajo, a tu izquierda: ahí está el pueblo. Esa distancia es lo que nos apartamos, y la próxima sale más justa",
  "ejercicio.estima.derecha":
    "Mirá abajo, a tu derecha: ahí está el pueblo. Esa distancia es lo que nos apartamos, y la próxima sale más justa",
  "ejercicio.estima.delante": "Mirá adelante: el pueblo está un poquito más allá. Volamos menos de lo que pedía la cuenta",
  "ejercicio.estima.detras": "Mirá atrás: ya pasamos el pueblo. Volamos más de lo que pedía la cuenta",
  // Lo que quedó el sitio, de Taguató para arriba, delante de la frase.
  "ejercicio.estima.lejos": "A {n} {u}",
  // El panel del final: se lee, no se dice.
  "ejercicio.estima.cierre":
    "Velocidad por tiempo es distancia: con el rumbo corregido por el viento y el reloj, se llega adonde no se ve",
  /*
   * **«El altímetro miente»** (#51, ADR 0031, enmienda H26p): de alta a baja
   * presión con la ventanilla sin tocar, hacia el cerro. Genéricas, como las
   * de la estima: de dónde se viene, el QNH y los pies se escriben en la
   * tarjeta, no se dicen. Cortas, para decirlas en calma.
   */
  "ejercicio.altimetro.plan": "Desde {de}, QNH {qnh} y ALT {alt} ft",
  "ejercicio.altimetro.antes":
    "Venimos de lejos, con la presión de allá en la ventanilla. Mantené la aguja en la altura de la tarjeta, hacia el cerro",
  "ejercicio.altimetro.qnhDeAca": "QNH {qnh}",
  "ejercicio.altimetro.qnh":
    "La torre nos da la presión de acá, que es más baja. Girá la rueda del altímetro hasta ese número",
  "ejercicio.altimetro.bajo": "La aguja bajó {n} ft",
  "ejercicio.altimetro.puesto":
    "¿Viste? La aguja bajó y ahora dice la verdad: íbamos más bajo. Subí despacito a la altura de la tarjeta",
  "ejercicio.altimetro.deVerdad": "La aguja: {dice} ft sobre el cerro. De verdad: {real} ft",
  "ejercicio.altimetro.cerca":
    "Mirá el cerro: está más cerca de lo que dice la aguja. La ventanilla todavía tiene la presión de allá",
  "ejercicio.altimetro.margen": "Sobre el cerro: {real} ft. La aguja decía {dice} ft",
  "ejercicio.altimetro.pasaste": "¡Pasamos el cerro con el margen de verdad! Con la presión de acá, la aguja no miente",
  "ejercicio.altimetro.pasasteSinPoner":
    "Pasamos el cerro más bajo de lo que decía la aguja. Probemos otra vez, con la presión de acá",
  // El panel del final: se lee, no se dice. La regla es la de toda escuela.
  "ejercicio.altimetro.cierre":
    "De alta a baja, ojo con la caja: yendo a menos presión, el altímetro marca de más. Con el QNH del sitio, dice la verdad",
  "ejercicio.altimetro.cierreSinPoner":
    "De alta a baja, ojo con la caja: con la presión de allá en la ventanilla, el altímetro marcaba de más. Otra vez, y girá la rueda",
  // El cronómetro: la glosa del rótulo HDG, en pequeño, y lo que oye un lector de pantalla.
  "cronometro.glosa": "rumbo",
  // Las glosas de los relojes del helicóptero de agujas: el rótulo no se traduce. Ver `ui/relojes-del-rotor.ts`.
  "cuadro.glosa.rotor": "vueltas del motor y del rotor",
  "cuadro.glosa.par": "fuerza del motor",
  "cuadro.glosa.egt": "calor del escape",
  "cuadro.glosa.n1": "vueltas del compresor",
  "cuadro.glosa.fuel": "combustible",
  "cronometro.etiqueta": "Rumbo {rumbo}, faltan {reloj}",
  /*
   * **«La brújula baila»** (#51, ADR 0031, enmienda H26q): un viraje al norte
   * mirando la brújula del parabrisas y el direccional del panel. La
   * instructora habla de «la brújula de arriba» y «el direccional de abajo»,
   * que es donde están desde el asiento, y de «la aguja». Se atrasa o se
   * adelanta lo dice la propia brújula: en Canarias se atrasa y en Paraguay
   * se adelanta, y las dos frases son verdad donde suenan. Cortas, para
   * decirlas en calma.
   */
  "ejercicio.brujula.antes": "Mirá la brújula de arriba y el direccional de abajo: ahora dicen lo mismo",
  "ejercicio.brujula.virar": "Virá despacito a la derecha, hasta la marca, mirando las dos",
  "ejercicio.brujula.seAtrasa": "¿Viste? La brújula se queda atrás. Virando, la brújula miente",
  "ejercicio.brujula.seAdelanta": "¿Viste? La brújula se adelanta. Virando, la brújula miente",
  "ejercicio.brujula.baila": "Ya vamos derecho y la brújula todavía baila. El direccional, quieto",
  "ejercicio.brujula.quieta": "Ahora sí: con el avión derecho y quieto, la brújula dice la verdad",
  // Si se sale de la cabina a mitad: la brújula solo se ve desde el asiento.
  "ejercicio.brujula.cabina": "La brújula está en la cabina. Volvé adentro para verla",
  // La palabra de Tukã para el viraje.
  "palabra.vira": "¡Virá!",
  // Lo que se apartó la brújula del direccional, de Taguató para arriba, delante de la frase.
  "ejercicio.brujula.cuanto": "{n}° de diferencia",
  // El panel del final: se lee, no se dice.
  "ejercicio.brujula.cierre":
    "Virando, la brújula miente y al salir baila. El direccional es un giróscopo: no siente el viraje, y por eso se vuela con él",
  /*
   * **«Poné en hora el giróscopo»** (#51, ADR 0031, enmienda H26r): derecho al
   * norte, el reloj del giróscopo apurado, el direccional que se va y la
   * perilla para ponerlo con la brújula. «La brújula de arriba» y «el
   * direccional de abajo», como en «La brújula baila». Cortas, para decirlas
   * en calma.
   */
  "ejercicio.giroscopo.antes": "Vamos derecho al norte. La brújula de arriba y el direccional de abajo dicen lo mismo",
  "ejercicio.giroscopo.apurar": "Ahora apuramos el reloj. Mirá el direccional: se va solito, despacito",
  "ejercicio.giroscopo.seFue": "El direccional se fue y la brújula no. Derecho y sin acelerar, la brújula dice la verdad",
  "ejercicio.giroscopo.ponelo": "Girá la perilla del direccional hasta que diga lo mismo que la brújula",
  "ejercicio.giroscopo.virando": "Virando no: la brújula miente. Primero derecho, y después la perilla",
  "ejercicio.giroscopo.puesto": "¡Eso! El direccional dice la verdad otra vez",
  // Cuánto se apura el reloj, en la tarjeta: de Taguató para arriba, que es donde está el ejercicio.
  "ejercicio.giroscopo.apurado": "Reloj apurado: {min} min en {s} s",
  // El panel del final: se lee, no se dice.
  "ejercicio.giroscopo.cierre":
    "El giróscopo no siente el viraje, pero se va solo. Cada quince minutos, derecho y sin acelerar, se pone con la brújula. De verdad tarda una hora o más en irse así: acá apuramos el reloj",
  // En un vuelo cualquiera, de Taguató para arriba, cuando el direccional se fue tres grados. Ver `recordarElDireccional`.
  "vuelo.giroscopo.seFue": "El direccional se fue un poquito. Derecho y sin acelerar, ponelo con la brújula",
  /*
   * **«El pitot se hiela»** (#51, ADR 0031, enmienda H26s): adentro de una
   * nube fría, con la calefacción del pitot apagada, el hielo tapa el tubo;
   * con todo el gas el avión acelera y la aguja no se mueve, y se prende la
   * calefacción. Sin drama: que la aguja mienta es la lección.
   */
  "ejercicio.pitot.antes": "Estamos adentro de una nube, y afuera hace frío. Mirá la aguja de la velocidad",
  "ejercicio.pitot.gas": "Ahora dale todo el gas, y mantené la altura",
  "ejercicio.pitot.acelera": "El avión acelera y la aguja no se mueve: se heló el pitot. Mirá la actitud y el gas",
  "ejercicio.pitot.calefaccion": "Prendé la calefacción del pitot, y esperá un ratito",
  "ejercicio.pitot.volvio": "¡Eso! Se derritió el hielo, y la aguja dice la verdad otra vez",
  "ejercicio.pitot.prevenido": "¡Muy bien! Con la calefacción prendida antes, el pitot no se hiela",
  "ejercicio.pitot.calido": "Hoy acá arriba no hace tanto frío: el pitot no se hiela. Otro día probamos",
  // Los números de la tarjeta, de Taguató para arriba, que es donde está el ejercicio.
  "ejercicio.pitot.frio": "Afuera: {n} °C",
  "ejercicio.pitot.cuanto": "De verdad {real} {u}, y la aguja marca {aguja} {u}",
  // El panel del final: se lee, no se dice.
  "ejercicio.pitot.cierre":
    "Con nube y frío, el hielo tapa el pitot y la aguja se queda quieta aunque el avión acelere. Entonces se vuela con la actitud y el gas. La calefacción del pitot se prende antes de entrar en la nube",
  /*
   * **«Se apaga el GPS»** (#51, ADR 0031, enmienda H26v): hacia el VOR de
   * casa con el GPS, un NOTAM de interferencia, el GPS que se va a mitad de
   * camino y el plano sin el avión; se llega con el plan B, el VOR que ya
   * estaba en la NAV. Sin drama: no es una emergencia, el avión vuela igual.
   */
  "ejercicio.gps.antes": "Hay un NOTAM: pueden tapar el GPS. El plan B ya está puesto: el VOR de casa en la NAV",
  "ejercicio.gps.seFue": "Se fue el GPS: el plano ya no sabe dónde estamos. El avión vuela igual",
  "ejercicio.gps.planB": "Plan B: girá el OBS hasta que la barra quede al medio con TO, y seguila",
  "ejercicio.gps.sintonizar": "Volvé a poner el VOR de casa en la NAV",
  "ejercicio.gps.centrada": "¡Eso! Con la barra al medio, vamos derecho a la radio",
  "ejercicio.gps.pasada": "¡Llegamos con la radio, y volvió el GPS! El buen piloto siempre tiene plan B",
  /*
   * **Los de cristal** (H26w): el G1000 dice «LOI» antes de irse y «DR»
   * después, y el mapa sigue a estima; el curso se gira en la ventanilla
   * CRS, que en un G1000 es la perilla CRS (su «OBS» es otra cosa, un modo del
   * GPS). Lo demás es lo mismo.
   */
  "ejercicio.gps.loi": "LOI: el GPS ya no puede asegurar dónde estamos",
  "ejercicio.gps.seFueDr": "Se fue el GPS. DR: ahora calcula dónde estamos, a estima. El avión vuela igual",
  "ejercicio.gps.planBCrs": "Plan B: girá el CRS hasta que la barra quede al medio con TO, y seguila",
  // Lo que va escrito delante de la frase en la tarjeta. Los rótulos de cabina, sin traducir.
  "ejercicio.gps.nav": "NAV {id} {mhz}",
  "ejercicio.gps.obs": "OBS {curso}",
  "ejercicio.gps.crs": "CRS {curso}",
  "ejercicio.gps.integOk": "INTEG OK",
  // El panel del final: se lee, no se dice.
  "ejercicio.gps.cierre":
    "El GPS se puede ir: una interferencia que avisa un NOTAM, pocos satélites a la vista o la antena. Lo que no depende de él sigue andando: la radio, la brújula, el direccional y el reloj. Por eso el plan B se deja puesto antes de salir",
  // Y la frase corta, con sus números, de Taguató para arriba.
  "tormenta.rotulo.rodearDerecha": "Rodeala por la derecha: a {n} {u} del rojo",
  "tormenta.rotulo.rodearIzquierda": "Rodeala por la izquierda: a {n} {u} del rojo",
  "tormenta.rotulo.masLejos": "Así pasás a {n} {u} del rojo: girá más",
  "tormenta.rotulo.asiVa": "¡Así! Pasás a {n} {u} del rojo",
  "tormenta.rotulo.rayoLejos": "Un rayo en la tormenta: de lejos no hace nada",
  "tormenta.rotulo.adentro": "Adentro: cinturón, alas derechas y seguí derecho",
  "tormenta.rotulo.rayoEnElAvion": "Un rayo tocó el avión: no pasa nada",
  "tormenta.rotulo.salimos": "Afuera. A una tormenta no se entra: otra vez",
  "tormenta.rotulo.bien": "¡Rodeada! Pasaste a {n} {u} del rojo",
  "tormenta.rotulo.bienCerca": "Rodeada a {n} {u} del rojo: la próxima, a {m} {u}",

  "tactil.palanca": "Palanca",
  "tactil.timon": "Pedales del timón",
  "tactil.motor": "Motor",
  "tactil.ciclico": "Cíclico",
  "tactil.pedales": "Pedales",
  "tactil.colectivo": "Colectivo",
  /*
   * **La hoja de la instructora**: lo que se gana en cada vuelo, una fila por
   * parte con su visto. Las claves siguen llamándose `galon` porque así se
   * guardan en la bitácora de cada aparato; lo que dicen es lo que de verdad
   * se evalúa. El nombre entero sale en el final del vuelo desde el peldaño
   * de las cifras, la palabra corta en el de la palabra, y en Guyrami solo el
   * dibujo y el visto. Ver `ui/hoja.ts`.
   */
  "galon.manga": "La hoja de la instructora",
  "galon.aproximacion": "Aproximación estabilizada",
  "galon.toma": "Aterrizaje",
  "galon.aros": "Los aros",
  "galon.velocidad": "La velocidad",
  "galon.rodaje": "El rodaje",
  "galon.frustrada": "Frustrada cuando tocaba",
  "galon.aproximacion.corta": "Senda",
  "galon.toma.corta": "Toma",
  "galon.aros.corta": "Aros",
  "galon.velocidad.corta": "Velocidad",
  "galon.rodaje.corta": "Rodaje",
  "galon.frustrada.corta": "Frustrada",
  // Lo de antes de volar, en la línea de cada vuelo del cuaderno.
  "hoja.vuelta": "Vuelta al avión, entera",
  "hoja.vueltaAMedias": "Vuelta al avión, hasta la mitad",
  "hoja.enTierra": "Hoy te quedaste en tierra: bien decidido",
  "hoja.abortado": "Despegue abortado a tiempo: bien decidido",
  // Las barras de la manga, que son el grado. Ver `ui/manga.ts`.
  "manga.grado": "La manga de tu grado: {grado}",

  /*
   * **La tarjeta del avión**: la ficha, los puntos que se tocan y lo que
   * cuenta cada uno. Los rótulos de la ficha —WINGSPAN, MTOW, VREF— no están
   * aquí porque no se traducen; lo que se traduce es la glosa de debajo. Ver
   * `ui/tarjeta-del-avion.ts` y `ui/explicaciones-del-avion.ts`.
   */
  /*
   * **Los datos de la pantalla del asiento**: ALT, GS, ETA, DTG, ETE y OAT no están
   * aquí porque no se traducen; esto es la glosa de debajo. Ver
   * `world/pantalla-del-respaldo.ts`.
   */
  "pantalla.datos.alt": "Altura sobre el mar",
  "pantalla.datos.gs": "Velocidad sobre el suelo",
  "pantalla.datos.oat": "Temperatura de afuera",
  "pantalla.datos.eta": "Llegada, hora de Asunción",
  "pantalla.datos.dtg": "Camino que falta",
  "pantalla.datos.ete": "Tiempo que falta",

  "tarjeta.abrir": "Ver el avión de cerca",
  "tarjeta.ficha.envergadura": "De punta a punta del ala",
  "tarjeta.ficha.rotor": "De punta a punta de las palas",
  "tarjeta.ficha.largo": "De la nariz a la cola",
  "tarjeta.ficha.mtow": "Lo más que puede pesar para despegar",
  "tarjeta.ficha.crucero": "A qué velocidad viaja",
  "tarjeta.ficha.alcance": "Hasta dónde llega sin volver a cargar combustible",
  "tarjeta.ficha.techo": "Lo más alto que puede subir",
  "tarjeta.ficha.motores": "Cuántos motores lleva, y de qué clase",
  "tarjeta.ficha.plazas": "Cuántas personas caben, con quien pilota",
  "tarjeta.ficha.vref": "A qué velocidad cruza el umbral para aterrizar",
  "tarjeta.ficha.vne": "La velocidad que no se pasa nunca",
  "tarjeta.motor.piston": "de pistón",
  "tarjeta.motor.radial": "radial",
  "tarjeta.motor.turbohelice": "turbohélice",
  "tarjeta.motor.turbofan": "turbofán",
  "tarjeta.motor.turboeje": "turboeje",
  "tarjeta.pieza.alerones": "Alerones",
  "tarjeta.pieza.profundidad": "Timón de profundidad",
  "tarjeta.pieza.timon": "Timón de dirección",
  "tarjeta.pieza.flaps": "Flaps",
  "tarjeta.pieza.aerofrenos": "Aerofrenos",
  "tarjeta.pieza.pitot": "Tubo pitot",
  "tarjeta.pieza.motor": "Motor",
  "tarjeta.pieza.tren": "Tren de aterrizaje",
  "tarjeta.pieza.luces": "Luces de navegación",
  "tarjeta.luz.navegacion": "Luces de navegación",
  "tarjeta.luz.baliza": "Baliza",
  "tarjeta.luz.estroboscopicas": "Destellos",
  "tarjeta.luz.aterrizaje": "Faros de aterrizaje",
  "tarjeta.tamano": "Comparar el tamaño",
  "tarjeta.tamano.colectivos": "De largo, como {n} colectivos en fila",
  "tarjeta.tamano.uno": "De largo, como un colectivo",
  "tarjeta.tamano.menos": "Más corto que un colectivo",
  "tarjeta.matricula.nombre": "Matrícula {matricula}",
  "tarjeta.pais.ZP": "Paraguay",
  "tarjeta.pais.EC": "España",
  /*
   * El nombre de los puntos que no tienen pieza propia en la tarjeta: el
   * título de su explicación cuando se abre por su id. Los demás usan el de
   * su pieza o su luz.
   */
  "tarjeta.corta.pitotMorro": "Tubos pitot",
  "tarjeta.corta.motorPiston": "Motor de pistón",
  "tarjeta.corta.motorRadial": "Motor radial",
  "tarjeta.corta.motorTurbo": "Motor con turbo",
  "tarjeta.corta.turbohelice": "Turbohélice",
  "tarjeta.corta.reactor": "Reactor",
  "tarjeta.corta.trenFijo": "Tren fijo",
  "tarjeta.corta.matricula": "Matrícula",
  "tarjeta.alerones":
    "Alerones. Cuando uno sube, el del otro lado baja: un ala sostiene más y la otra menos, y el avión se inclina para girar.",
  "tarjeta.profundidad":
    "Timón de profundidad. Sube o baja la cola, y con ella la nariz: si tirás de la palanca, la nariz sube.",
  "tarjeta.timon":
    "Timón de dirección. Lleva la cola a un lado y la nariz mira al otro. Se mueve con los pedales.",
  "tarjeta.flaps":
    "Flaps. Salen por detrás del ala y la hacen más curva y más grande: así sostiene al avión volando más despacio, para despegar y para aterrizar.",
  "tarjeta.aerofrenos":
    "Aerofrenos. Se levantan encima del ala, frenan y le quitan sustentación: para bajar sin acelerar y, al tocar la pista, para que las ruedas apoyen y frenen.",
  "tarjeta.pitot":
    "Tubo pitot. El aire entra de frente por la punta, y cuanto más rápido vuela el avión, más empuja. Así se mide la velocidad.",
  "tarjeta.pitotMorro":
    "Tubos pitot, a los dos lados de la nariz: uno para cada piloto. El aire entra de frente, y cuanto más rápido, más empuja. Así se mide la velocidad.",
  "tarjeta.motorPiston":
    "Motor y hélice. El motor hace girar la hélice; sus palas son alas chiquitas que empujan el aire hacia atrás y tiran del avión hacia adelante.",
  "tarjeta.motorTurbo":
    "Motores con turbo. Cada ala lleva uno de seis cilindros, y el turbo le mete el aire apretado: así, al subir, no pierde fuerza hasta muy arriba. Y las dos hélices giran al revés una de la otra.",
  "tarjeta.motorRadial":
    "Motor radial. Sus cilindros van en círculo, como los rayos de una estrella, y hacen girar la hélice, que tira del avión.",
  "tarjeta.turbohelice":
    "Turbohélice. Adentro lleva una turbina, como la de un reactor, pero en vez de soplar hace girar la hélice.",
  "tarjeta.reactor":
    "Reactor. Traga aire por adelante, quema combustible y lo suelta por atrás muy rápido. El que más empuja es el ventilador grande de adelante.",
  "tarjeta.tren":
    "Tren de aterrizaje. Sale para aterrizar y se guarda después de despegar: guardado, el aire pasa mejor y el avión va más rápido.",
  "tarjeta.trenFijo":
    "Tren fijo. Va siempre afuera: es más sencillo y más liviano, aunque frena un poco al avión.",
  "tarjeta.luces":
    "Luces de navegación: roja en la punta izquierda, verde en la derecha y blanca en la cola. Si de noche ves la roja y la verde juntas, ese avión viene de frente.",
  // La blanca no va en la cola en todos: ver `lucesDe` en `ui/explicaciones-del-avion.ts`.
  "tarjeta.lucesPuntas":
    "Luces de navegación: roja en la punta izquierda, verde en la derecha y, en cada punta, una blanca que mira hacia atrás. Si de noche ves la roja y la verde juntas, ese avión viene de frente.",
  "tarjeta.lucesAtras":
    "Luces de navegación: roja en la punta izquierda, verde en la derecha y blanca atrás. Si de noche ves la roja y la verde juntas, ese avión viene de frente.",
  "tarjeta.luzBaliza":
    "Baliza: la luz roja que parpadea. Se enciende antes de arrancar el motor y dice: este avión está vivo, no te acerques.",
  "tarjeta.luzEstrobos":
    "Destellos: luces blancas muy fuertes. Se encienden al entrar en la pista y en vuelo, para que los demás aviones te vean desde lejos.",
  "tarjeta.luzAterrizaje":
    "Faros de aterrizaje. Se encienden en la pista y por debajo de diez mil pies, donde hay más aviones y pájaros: así te ven.",
  "tarjeta.matricula":
    "La matrícula es la cédula del avión: no hay otro en el mundo que se llame igual. ZP quiere decir Paraguay; EC, España. Por radio se dice letra por letra.",

  /*
   * Y lo que dice la instructora al tocar cada punto: lo mismo, contado. Suena
   * en el vuelo y en el hangar, después del primer gesto. Ver
   * `audio/voz-del-hangar.ts`.
   */
  "tarjeta.voz.alerones":
    "Estos son los alerones. Cuando movés la palanca a un costado, uno sube y el otro baja, y el avión se inclina para girar.",
  "tarjeta.voz.profundidad":
    "Este es el timón de profundidad, en la cola. Si tirás de la palanca, la cola baja y la nariz sube.",
  "tarjeta.voz.timon":
    "Este es el timón de dirección. Con los pedales, la cola va para un lado y la nariz mira para el otro.",
  "tarjeta.voz.flaps":
    "Estos son los flaps. Al bajarlos, el ala se hace más curva y más grande, y sostiene al avión aunque vaya más despacio. Se usan para despegar y para aterrizar.",
  "tarjeta.voz.aerofrenos":
    "Estos son los aerofrenos. Se levantan encima del ala para frenar en el aire, y al tocar la pista, para que el avión apoye las ruedas y frene mejor.",
  "tarjeta.voz.pitot":
    "Este tubito es el pitot. El aire entra por la punta, y cuanto más rápido volás, más fuerte empuja: así sabe el avión a qué velocidad va.",
  "tarjeta.voz.pitotMorro":
    "Estos tubitos a los lados de la nariz son los pitot, uno para cada piloto. El aire entra de frente, y cuanto más rápido volás, más empuja: así se mide la velocidad.",
  "tarjeta.voz.motorPiston":
    "Acá está el motor. Hace girar la hélice, y la hélice, que tiene palas como alas chiquitas, tira del avión hacia adelante.",
  "tarjeta.voz.motorRadial":
    "Este es un motor radial: los cilindros van en círculo, como los rayos de una estrella. Hace girar la hélice, y la hélice tira del avión.",
  "tarjeta.voz.turbohelice":
    "Este es un turbohélice: adentro tiene una turbina, como la de un reactor, pero en vez de soplar, hace girar la hélice.",
  "tarjeta.voz.reactor":
    "Esto es un reactor. Traga aire por adelante, quema combustible y lo suelta por atrás muy rápido. Y el que más empuja es el ventilador grande de adelante.",
  "tarjeta.voz.tren":
    "Este es el tren de aterrizaje. Sale para aterrizar, y después de despegar se guarda adentro: así el aire pasa mejor y el avión va más rápido.",
  "tarjeta.voz.trenFijo":
    "Este tren no se guarda nunca: va siempre afuera. Es más sencillo y más liviano, aunque frena un poco al avión.",
  "tarjeta.voz.luces":
    "Estas son las luces de navegación: roja a la izquierda, verde a la derecha y blanca atrás. Si de noche ves la roja y la verde juntas, ese avión viene de frente.",
  "tarjeta.voz.motorTurbo":
    "Este avión lleva dos motores de seis cilindros, con turbo: el turbo les mete el aire apretado, y así, al subir, no pierden fuerza hasta muy arriba. Y mirá las hélices: giran al revés una de la otra.",
  "tarjeta.voz.lucesPuntas":
    "Estas son las luces de navegación: roja en la punta izquierda, verde en la derecha, y en cada punta, una blanca que mira para atrás. Si de noche ves la roja y la verde juntas, ese avión viene de frente.",
  "tarjeta.voz.luzBaliza":
    "La baliza es la luz roja que parpadea. Se enciende antes de arrancar el motor y les dice a todos: no te acerques, este avión se va a mover.",
  "tarjeta.voz.luzEstrobos":
    "Estos destellos blancos se encienden al entrar en la pista y en todo el vuelo, para que los demás aviones te vean desde lejos.",
  "tarjeta.voz.luzAterrizaje":
    "Los faros de aterrizaje se encienden para despegar, para aterrizar y siempre que volás por debajo de diez mil pies, donde hay más aviones y pájaros: así te ven.",
  "tarjeta.voz.matricula":
    "La matrícula es como la cédula del avión: no hay otro en el mundo que se llame igual. Las primeras letras dicen de qué país es: zeta pe es Paraguay, y e ce es España.",
  /*
   * **Las piezas del helicóptero**, en la tarjeta de cada helicóptero. Lo que
   * se lee lleva las cifras de su ficha —las palas, las vueltas, el diámetro y
   * de qué lado va el de cola—, que pone `explicacionDe`; lo que se oye está
   * grabado, así que va una frase por aparato, y una prueba mira que diga lo
   * de su ficha. Ver `ui/explicaciones-del-avion.ts`.
   */
  "tarjeta.pieza.rotor": "Rotor principal",
  "tarjeta.pieza.plato": "Plato oscilante",
  "tarjeta.pieza.rotor-de-cola": "Rotor de cola",
  "tarjeta.rotor":
    "Rotor principal. Sus {palas} palas son alas que giran, {vueltas} vueltas por minuto, y miden {diametro} metros de punta a punta. Sostienen al helicóptero en el aire, y si el rotor se inclina, el helicóptero va para ese lado.",
  "tarjeta.plato":
    "Plato oscilante. Está debajo del rotor y lleva los mandos a las palas: el colectivo lo sube y les da más paso a todas a la vez; el cíclico lo inclina, y cada pala toma más paso de un lado que del otro.",
  "tarjeta.rotorDeCola":
    "Rotor de cola, con {palas} palas, en el costado {lado} de la cola. El rotor grande, al girar, quiere hacer girar al helicóptero para el otro lado; el de cola empuja la cola y no lo deja. Con los pedales se le cambia el paso, y la nariz gira.",
  "tarjeta.voz.rotor":
    "Este es el rotor principal. Sus cuatro palas son alas que giran doscientas sesenta y cinco vueltas por minuto, y sostienen al helicóptero en el aire. Si el rotor se inclina, el helicóptero va para ese lado.",
  "tarjeta.voz.plato":
    "Este es el plato oscilante, debajo del rotor. Cuando subís el colectivo, el plato sube, las palas se inclinan más y empujan más aire para abajo. Cuando movés el cíclico, el plato se inclina, y el rotor se inclina con él.",
  "tarjeta.trenHelicoptero":
    "Tren de aterrizaje. Sale para posarse y se recoge después de despegar: la rueda de adelante se pliega hacia atrás y las de los costados suben a sus carenados, aunque asoman un poco. Recogido, el aire pasa mejor y el helicóptero va más rápido.",
  "tarjeta.voz.trenHelicoptero":
    "Este es el tren de aterrizaje. Sale para posarse, y después de despegar se recoge: la rueda de adelante, hacia atrás, y las de los costados, para arriba. Así el aire pasa mejor y el helicóptero va más rápido.",
  "tarjeta.voz.rotorDeCola":
    "Este es el rotor de cola, en el costado derecho. El rotor grande, al girar, empuja al helicóptero a girar para el otro lado, y el de cola lo aguanta. Con los pedales empuja más o menos, y la nariz gira.",
  // Cuántas palas, en letra, y de qué lado: lo que `explicacionDe` mete en las de arriba.
  "tarjeta.cuantas.2": "dos",
  "tarjeta.cuantas.3": "tres",
  "tarjeta.cuantas.4": "cuatro",
  "tarjeta.cuantas.5": "cinco",
  "tarjeta.cuantas.6": "seis",
  "tarjeta.cuantas.7": "siete",
  "tarjeta.lado.izquierda": "izquierdo",
  "tarjeta.lado.derecha": "derecho",
  // Las del UH-1H, con lo suyo: dos palas a 324 vueltas, y el de cola a la izquierda.
  "tarjeta.voz.rotor.uh-1h":
    "Este es el rotor principal. Sus dos palas son alas que giran trescientas veinticuatro vueltas por minuto, y sostienen al helicóptero en el aire. Si el rotor se inclina, el helicóptero va para ese lado.",
  "tarjeta.voz.rotorDeCola.uh-1h":
    "Este es el rotor de cola, en el costado izquierdo. El rotor grande, al girar, empuja al helicóptero a girar para el otro lado, y el de cola lo aguanta. Con los pedales empuja más o menos, y la nariz gira.",

  "language.label": "Idioma",
  "language.changed": "Idioma: {name}",

  /*
   * **Tocar una pieza del cuadro y que se explique** (#117, #204, #151, #154,
   * #205), y el rincón de las curiosidades del vuelo (#196). Ver
   * `ui/explicaciones-de-serie.ts`.
   *
   * La palabra corta sale desde el segundo peldaño y el texto entero desde el
   * tercero; en el primero, el dibujo y la voz. **La voz es solo la
   * grabada**: estas claves no pasan a la voz del navegador, y la que no
   * tenga su toma se calla. Lo que dicen es lo
   * real, simplificado: quien aprenda aquí qué es el T/D lo tiene que leer
   * igual en una cabina de verdad.
   */
  "explica.oir": "Escuchar otra vez",
  "explica.curiosidades": "Curiosidades del vuelo",

  "explica.velocidad.corta": "Velocidad",
  "explica.velocidad.texto":
    "IAS es la velocidad del aire que pasa por el ala, en nudos. El ala sostiene al avión solo si el aire pasa rápido: si vas muy despacio deja de sostener, y si vas muy rápido el avión sufre. Lo bueno es quedarse en el verde. Se mide con un tubito que mira para adelante: el pitot.",
  "explica.altitud.corta": "Altura",
  "explica.altitud.texto":
    "ALT es la altitud: a cuántos pies sobre el mar vas. Mil pies son unos trescientos metros. El altímetro no mira el suelo: mide cuánto pesa el aire que tenés encima, que arriba pesa menos. Por eso hay que ponerle la presión del día. La marca rosa es la altura que le pediste al avión.",
  "explica.rumbo.corta": "Rumbo",
  "explica.rumbo.texto":
    "HDG es el rumbo: para dónde apunta la nariz del avión, en grados, como en una brújula. El norte es 360, el este 90, el sur 180 y el oeste 270. Las pistas se llaman por su rumbo: la pista 03 apunta a 30 grados.",
  "explica.actitud.corta": "Horizonte",
  "explica.actitud.texto":
    "Es el horizonte artificial. Lo azul es el cielo y lo marrón, la tierra; el avioncito amarillo del medio sos vos. Si el azul baja, la nariz sube; si se inclina, estás virando. Sirve para volar derecho aunque afuera no se vea nada, dentro de una nube.",
  "explica.variometro.corta": "Sube o baja",
  "explica.variometro.texto":
    "V/S dice si el avión sube o baja, y qué tan rápido, en pies por minuto. Arriba es subir, abajo es bajar, y en el medio el avión va nivelado.",
  "explica.coordinador.corta": "Viraje",
  "explica.coordinador.texto":
    "El avioncito se inclina cuando virás, y dice qué tan rápido gira el avión. La bolita de abajo dice si el viraje va limpio: si se va para un lado, se la vuelve al medio con el pedal de ese lado.",
  "explica.motor.corta": "Motor",
  "explica.motor.texto":
    "Cuánta fuerza hace el motor. En los de hélice se mide en vueltas por minuto, RPM; en los reactores, en lo rápido que gira el ventilador de adelante, N1. Más motor es ir más rápido o subir; menos motor, ir más despacio o bajar. En un reactor la aguja tarda unos segundos en llegar a lo que pediste: un motor grande no se apura.",
  "explica.fli.corta": "La fuerza",
  "explica.fli.texto":
    "El FLI dice cuánta fuerza le queda a cada motor antes de llegar a su primer límite. Un motor de helicóptero tiene tres: el par, que es la fuerza que aguanta la caja que mueve el rotor; la temperatura de la turbina, y las vueltas del generador de gas, el NG. La aguja del 1 y la del 2 marcan el que esté más cerca. En el verde sobra fuerza; el ámbar es la potencia de despegue, que se usa solo un rato, y la raya roja es el tope.",
  "explica.rotor.corta": "El rotor",
  "explica.rotor.texto":
    "La aguja ancha y blanca son las vueltas del rotor, el NR. El regulador de los motores las sostiene casi quietas en el cien por cien, se suba o se baje el colectivo. Encima van las dos agujas finas de las turbinas de los motores, el NF, casadas con el rotor mientras lo mueven. Si el NR cae, es lo primero que hay que mirar: el rotor es lo que te sostiene, y sin vueltas no sostiene. Para que recupere, se baja el colectivo.",
  /*
   * **Y los relojes del helicóptero de agujas**, el UH-1H: el doble
   * tacómetro, el par en psi, la temperatura de escape y el N1. Las marcas son
   * las de su ficha (`relojes` en `flight/uh-1h.ts`), y se cuentan sin cifras:
   * las cifras están en la esfera. Ver `explicaDelDial` en `ui/esfera-svg.ts`.
   */
  "explica.rotor-tacometro.corta": "Las vueltas",
  "explica.rotor-tacometro.texto":
    "Este es el doble tacómetro. La aguja larga son las vueltas de la turbina del motor, y la corta, las del rotor. Mientras el motor mueve el rotor van juntas, una encima de la otra, en el verde: el regulador las sostiene ahí, se suba o se baje el colectivo. Si el motor se para, se separan: la del motor cae, y la del rotor la cuidás bajando el colectivo, porque el rotor es lo que te sostiene.",
  "explica.rotor-par.corta": "El par",
  "explica.rotor-par.texto":
    "Este es el torquímetro: cuánta fuerza le pide el rotor al motor, en libras por pulgada cuadrada, PSI. Cuanto más subís el colectivo, más pide. La raya roja es lo que aguanta la caja de la transmisión: el motor podría dar algo más, pero la caja no lo soporta. Cerca del suelo pide menos, y lejos del suelo, más.",
  "explica.rotor-egt.corta": "El calor",
  "explica.rotor-egt.texto":
    "Esta es la temperatura del escape, el aire caliente que sale de la turbina, en cientos de grados. Cuanta más fuerza le pedís al motor, más se calienta. En el verde puede ir todo el tiempo; en el ámbar, media hora como mucho; y la raya roja no se pasa.",
  "explica.rotor-n1.corta": "El compresor",
  "explica.rotor-n1.texto":
    "Este es el N1: lo rápido que gira el generador de gas, la parte de la turbina que traga el aire, lo aprieta y lo quema. En marcha y sin pedirle nada anda por el setenta por ciento; cuanta más fuerza le pide el rotor, más sube, hasta su raya roja. Las vueltas del rotor no cambian: lo que cambia es cuánto trabaja el motor.",
  "explica.flaps.corta": "Flaps",
  "explica.flaps.texto":
    "Los flaps son la parte de atrás del ala, que sale para abajo. Hacen el ala más grande y más curva, y así sostiene al avión yendo más despacio. Se sacan para despegar y para aterrizar, y en el crucero se guardan, porque también frenan.",
  "explica.tren.corta": "Ruedas",
  "explica.tren.texto":
    "Las luces del tren. Verde quiere decir rueda abajo y trabada, lista para tocar el suelo. Después de despegar las ruedas se guardan, porque afuera frenan el aire. Antes de aterrizar siempre se mira: tres verdes.",
  "explica.combustible.corta": "Combustible",
  "explica.combustible.texto":
    "Cuánto combustible queda. En casi todos los aviones va dentro de las alas. La franja ámbar es la reserva: lo que se guarda siempre por si hay que esperar o ir a otro aeropuerto. Para llegar, nunca se cuenta con la reserva.",
  "explica.presurizacion.corta": "Aire de la cabina",
  "explica.presurizacion.texto":
    "Allá arriba el aire es tan finito que no alcanza para respirar bien. Por eso el avión mete aire en la cabina y la infla un poco, como un globo: adentro es como estar en un cerro alto, a dos mil cuatrocientos metros como mucho, aunque afuera vayas a más de diez mil. CAB ALT dice a qué altura está la cabina.",
  "explica.avisos.corta": "Luces de aviso",
  "explica.avisos.texto":
    "Se encienden cuando algo pide que lo mires. Ámbar quiere decir cuidado; rojo, que hay que hacer algo ya. Y siempre en el mismo orden: primero se vuela el avión, después se mira qué pasa.",
  "explica.matricula.corta": "Matrícula",
  "explica.matricula.texto":
    "Es el nombre del avión, como la chapa de un auto. Las primeras letras dicen de qué país es: ZP es Paraguay. La torre te llama por estas letras, cada una con su palabra de radio: Zulu, Papa… Por eso va a la vista, para saber que te hablan a vos.",
  "explica.carta.corta": "Mapa",
  "explica.carta.texto":
    "Es la pantalla del mapa. El triángulo amarillo sos vos, y lo de arriba es lo que tenés adelante. La línea rosa es el camino del plan de vuelo. Los rombos son otros aviones: el TCAS solo te enseña a los que vuelan cerca de tu altura. Los que van mucho más arriba o más abajo no salen, aunque los veas por la ventanilla.",
  "explica.carta.tierra":
    "En el suelo el radar de tráfico descansa; lo que hay en la pista te lo dice la torre. Por eso la pantalla dice TCAS STBY: el equipo espera. Se pone a trabajar en el punto de espera, antes de entrar a la pista, y mientras tanto lo que rueda se mira por la ventanilla.",
  "explica.tcas.corta": "Otro avión",
  "explica.tcas.ra":
    "Cada rombo es otro avión que vuela cerca de tu altura. Hueco, anda por ahí; lleno, está cerca. Si se vuelve un círculo ámbar, el TCAS avisa —traffic, traffic— y hay que buscarlo afuera. El número son cientos de pies: +10 es mil pies más arriba, y −05, quinientos más abajo. La flechita dice si sube o baja. Y en los reactores, si el otro se acerca de verdad, se vuelve un cuadrado rojo: el TCAS te dice si subir o bajar —climb, climb—, y la franja verde del variómetro, hasta dónde.",
  "explica.arco.corta": "Arco verde",
  "explica.arco.texto":
    "Este arco verde dice dónde vas a llegar a la altura que pediste, si seguís subiendo o bajando como ahora. Si cae antes de la pista, llegás abajo con tiempo; si cae después, no te da: hay que bajar más rápido o empezar antes.",
  "explica.arco.presenta":
    "¿Ves el arco verde en el mapa? Ahí vamos a llegar a la altura que pedimos.",
  "explica.td.corta": "Empezar a bajar",
  "explica.td.texto":
    "T/D quiere decir top of descent, lo alto de la bajada: acá empezamos a bajar. Desde este círculo verde, bajando tranquilos, se llega a la pista a la altura justa.",
  "explica.td.presenta": "Mirá el círculo verde en el mapa: acá empezamos a bajar.",
  "explica.tc.corta": "Terminar de subir",
  "explica.tc.texto":
    "T/C quiere decir top of climb, lo alto de la subida: acá terminamos de subir. Desde este círculo verde el avión va nivelado, en el crucero, hasta el T/D.",
  "explica.tc.presenta": "Ese círculo verde del mapa es donde terminamos de subir.",
  "explica.senda.corta": "Senda",
  "explica.senda.texto":
    "El rombo dice dónde está la senda, la rampa invisible que baja hasta la pista. Si el rombo está abajo, vas alto: bajá un poco más. Si está arriba, vas bajo. Se vuela hacia el rombo, hasta tenerlo en el medio.",
  "explica.senda.presenta":
    "Apareció el rombo rosa de la senda, al lado de la altura. Si lo tenemos en el medio, vamos bien hacia la pista.",
  "explica.gs-rodaje.corta": "Rodar",
  "explica.gs-rodaje.texto":
    "GS es la velocidad sobre el suelo. Rodando, esta barra dice qué tan rápido vas, y la marca rosa, hasta dónde llenarla: antes de una curva baja, porque las curvas se toman despacio. Verde es que vas bien; ámbar, que tenés que frenar.",
  "explica.gs-rodaje.presenta":
    "Esta barra dice qué tan rápido rodamos. Llenala hasta la marca rosa, nada más.",
  "explica.grado-aprendiz.corta": "Aprendiz",
  "explica.grado-aprendiz.texto":
    "Aprendiz es el primer grado. Estás aprendiendo, y la instructora vuela a tu lado y te dice qué toca. Equivocarse también es aprender: cada vuelo cuenta.",
  "explica.grado-piloto.corta": "Piloto",
  "explica.grado-piloto.texto":
    "Piloto es quien ya despega y aterriza. El avión lo llevás vos, del puesto al puesto, y la instructora te ayuda cuando hace falta.",
  "explica.grado-comandante.corta": "Comandante",
  "explica.grado-comandante.texto":
    "Comandante no quiere decir que mandás: quiere decir que respondés por el avión y por todos los que van a bordo. Para llegar hay que haberse ido al aire alguna vez, porque saber cuándo no aterrizar es lo que cuida a todos. Por eso, con este grado podés volar sin instructora.",
  "explica.grado-instructora.corta": "Instructora",
  "explica.grado-instructora.texto":
    "Instructora es quien sabe tanto que puede enseñarle a otro. Responde por su avión y, además, por lo que aprende quien vuela a su lado.",
  "explica.sin-instructora.corta": "Sin instructora",
  "explica.sin-instructora.texto":
    "Volás sin instructora porque ya sabés cuidarte. Ella se queda callada y solo habla si hay peligro: el suelo cerca, otro avión, una pérdida, una orden de la torre o una frustrada que hace falta. La torre y la voz del avión siguen igual. Para elegirlo hay que ser comandante.",
  "explica.galones.corta": "Galones",
  "explica.galones.texto":
    "Las barras de la manga dicen tu grado, como en cualquier línea aérea: una, quien aprende; dos, la segunda oficial; tres, la primera oficial, que ya lleva el avión; y cuatro, la comandante. Cuatro barras no quieren decir que manda más: quieren decir que responde por todos los que van a bordo. Lo que hiciste bien en cada vuelo no va en la manga: lo marca la instructora en su hoja, con un visto.",
  "explica.hoja.corta": "La hoja de la instructora",
  "explica.hoja.texto":
    "Después de cada vuelo, la instructora completa una hoja con las partes del vuelo: la vuelta al avión, la aproximación, la toma, la frustrada si hacía falta, la velocidad y el rodaje. A cada una que hiciste bien le pone un visto. Así se evalúa en una escuela de vuelo de verdad. Lo que todavía no sale no se tacha: se practica en el próximo vuelo.",

  /*
   * **Los sellos con nombre del cuaderno**, los del issue #25: su nombre, que
   * es el título de su ventana, y lo que dice la instructora al ganarlo y al
   * tocarlo en el álbum. Los nombres en guaraní van como los escribió el
   * issue. Ver `flight/sellos.ts` y `ui/album.ts`.
   */
  "explica.sello.veve.corta": "¡Veve!",
  "explica.sello.veve.texto":
    "¡Veve! Es el sello de tu primer despegue. Veve, en guaraní, quiere decir volar.",
  "explica.sello.karumbe.corta": "Karumbe",
  "explica.sello.karumbe.texto":
    "Karumbe, la tortuga: rodaste la pista entera, despacito y por el medio. En los campos sin calle de rodaje se va así hasta la cabecera.",
  "explica.sello.mainumby.corta": "Mainumby",
  "explica.sello.mainumby.texto":
    "Mainumby, el picaflor: volaste bien despacito, sin subir ni bajar y sin llegar a la pérdida. Volar lento se practica en la escuela para conocer bien al avión.",
  "explica.sello.nanduti.corta": "Ñandutí",
  "explica.sello.nanduti.texto":
    "Ñandutí: atravesaste una nube, blanca por dentro como el encaje. Adentro no se ve nada y se vuela mirando los instrumentos; por eso se hace solo en los aviones preparados para eso.",
  "explica.sello.tajamar.corta": "La vuelta al tajamar",
  "explica.sello.tajamar.texto":
    "La vuelta al tajamar: diste una vuelta entera alrededor del agua donde toma el ganado de la granja. Dar vueltas alrededor de un punto enseña a corregir el viento.",
  "explica.sello.tres-toques.corta": "Tres toques",
  "explica.sello.tres-toques.texto":
    "Tres toques: tocaste la pista y volviste a subir tres veces seguidas, sin parar. Así se practican los aterrizajes en la escuela, uno detrás de otro.",
  "explica.sello.primer-solo.corta": "Primer Solo",
  "explica.sello.primer-solo.texto":
    "Tu primer solo: despegaste y aterrizaste sin instructora, por tu cuenta. Es el día que todo piloto recuerda para siempre.",
  "explica.sello.chipa-volandera.corta": "Chipa volandera",
  "explica.sello.chipa-volandera.texto":
    "Chipa volandera: saliste de un aeródromo y llegaste a otro. Es tu primera travesía, como la chipa que viaja de pueblo en pueblo.",
  "explica.sello.jasy.corta": "Jasy",
  "explica.sello.jasy.texto":
    "Jasy, la luna: aterrizaste de noche. De noche la pista se encuentra por sus luces, y se baja con más calma todavía.",
  "explica.sello.mbarete.corta": "Mbarete",
  "explica.sello.mbarete.texto":
    "Mbarete quiere decir fuerte. Renunciaste a tiempo, cuando algo no salía: hace falta ser fuerte para no seguir. Es lo que hacen los buenos pilotos.",
  "explica.sello.ruta-jesuitica.corta": "Ruta Jesuítica",
  "explica.sello.ruta-jesuitica.texto":
    "Ruta Jesuítica: volaste en Encarnación y en Ayolas, la tierra de las misiones jesuíticas, con sus ruinas de piedra de hace más de doscientos años.",
  "explica.sello.teno.corta": "El faro de Teno",
  "explica.sello.teno.texto":
    "El faro de Teno: fuiste a buscar a la gente que se quedó aislada junto al faro y la llevaste al puerto de Garachico, como hicieron los helicópteros del Ejército en 2016. Para eso sirve un helicóptero: se posa donde no hay pista, y a veces ni carretera.",
  "explica.foto.itaipu.corta": "Itaipú",
  "explica.foto.itaipu.texto":
    "¡Foto! Mirá: arriba está el lago, y abajo, el río. La pared los separa, y el lago queda más de cien metros más alto. Por eso hace luz: el agua cae desde el lago hasta las turbinas, al pie de la pared, y al caer las hace girar.",
  "explica.foto.monday.corta": "Saltos del Monday",
  "explica.foto.monday.texto":
    "¡Foto! El río corre sobre piedra negra y dura, el basalto, y donde la piedra hace un escalón, el agua cae unos cuarenta metros. Abajo, la fuerza del agua va cavando la roca: por eso hay un pozo hondo y un cañón.",
  "explica.foto.trinidad.corta": "Trinidad",
  "explica.foto.trinidad.texto":
    "¡Foto! Mirá desde arriba: en el medio está la plaza, grande, donde se juntaba todo el pueblo. En un lado, la iglesia, que es lo más grande; y en los otros, las casas de las familias guaraníes, en filas largas y con galerías para no mojarse cuando llovía.",
  "cuaderno.fotos": "Tus fotos",
  "explica.sello.pettirossi.corta": "La hazaña de Pettirossi",
  "explica.sello.pettirossi.texto":
    "La hazaña de Pettirossi: volaste en todos los aeródromos del Paraguay. Silvio Pettirossi fue el primer aviador paraguayo, y el aeropuerto de Asunción lleva su nombre.",
  "explica.sello.planeador.corta": "El planeador",
  "explica.sello.planeador.texto":
    "El planeador: llegaste a la pista sin motor, planeando. Es lo que se practica para el día que un motor se pare: con calma, a la velocidad de planeo y hacia la pista que se alcanza.",
  "explica.sello.manos-de-seda.corta": "Manos de seda",
  "explica.sello.manos-de-seda.texto":
    "Manos de seda: bajaste por la senda, a tu velocidad, y te posaste bien en la pista. Una aproximación así, estabilizada, es lo que más mira quien examina a un piloto.",
  "explica.sello.transchaco.corta": "Transchaco",
  "explica.sello.transchaco.texto":
    "Transchaco: volaste entre Asunción y Mariscal Estigarribia, por encima del Chaco, por donde va la ruta Transchaco. Un vuelo largo, de los que se planifican antes de salir.",
  "explica.sello.cien-horas.corta": "Cien horas",
  "explica.sello.cien-horas.texto":
    "Cien horas: tu cuaderno ya lleva cien horas de vuelo. Las horas son lo que cuenta de verdad un piloto, y estas son todas tuyas.",

  "explica.persianas.corta": "Las ventanillas",
  "explica.persianas.texto":
    "Para despegar y para aterrizar, las persianas de las ventanillas van subidas, y de noche se bajan las luces de la cabina. Así se ve afuera si pasa algo, y los ojos ya están acostumbrados a la luz de afuera si hubiera que salir. En algunos aviones nuevos, la tripulación aclara todas las ventanillas a la vez.",
  "explica.video-seguridad.corta": "Antes de despegar",
  "explica.video-seguridad.texto":
    "Antes de despegar, la tripulación enseña dónde están las salidas, cómo se abrocha el cinturón, el chaleco y las máscaras. Aunque vueles seguido, se mira siempre: cada avión es distinto, y la salida más cerca puede estar detrás tuyo.",
  "explica.mascaras.corta": "Las máscaras",
  "explica.mascaras.texto":
    "Si la cabina pierde el aire, caen máscaras del techo. Primero te ponés la tuya y después ayudás a quien está al lado, aunque sea un niño: sin aire no podrías ayudar a nadie. El oxígeno sale aunque la bolsita no se infle, y el avión baja enseguida adonde se respira bien.",
  "explica.no-fumar.corta": "No se fuma",
  "explica.no-fumar.texto":
    "En el avión no se fuma, tampoco con cigarrillo electrónico, y menos en el baño: un fuego en el aire es de lo más peligroso que hay. Por eso los baños tienen detector de humo.",
  "explica.cinturon.corta": "El cinturón",
  "explica.cinturon.texto":
    "Aunque la luz del cinturón esté apagada, sentado se lleva puesto, flojito. A veces el aire se mueve de golpe sin avisar, con el cielo despejado, y el cinturón es lo que te deja en tu asiento.",
  "explica.mesitas.corta": "Mesita y respaldo",
  "explica.mesitas.texto":
    "Para despegar y para aterrizar, la mesita guardada y el respaldo derecho. Así nadie se golpea si el avión frena fuerte, y el pasillo hasta la salida queda libre por si hubiera que salir rápido.",
  "explica.modo-avion.corta": "Modo avión",
  "explica.modo-avion.texto":
    "El celular, en modo avión. Su radio buscando señal se cuela en los auriculares de los pilotos como un zumbido, justo cuando escuchan a la torre. Y allá arriba no hay señal: el celular gasta la batería buscándola.",
  /*
   * **Los bomberos del aeropuerto**: se abre tocando el camión en la ficha de
   * un avión o de un destino que no se ofrece por eso. Enrique: «y se explica
   * de algún modo, eso se tiene que saber, yo no tenía ni idea». Las
   * categorías, del Anexo 14 de la OACI, tabla 9-1; ver `flight/bomberos.ts`.
   * Sin asustar: es seguridad que se cuida.
   */
  "explica.bomberos.corta": "Bomberos",
  "explica.bomberos.texto":
    "Cada aeropuerto tiene bomberos preparados para el avión más grande que recibe: cuanto más largo y más ancho es el avión, más agua, más espuma y más camiones hacen falta. Este avión es más grande de lo que pueden atender acá, así que no viene: si algo pasara, no habría con qué ayudarlo bien. Por eso cada aeropuerto dice su categoría, del 1 al 10, y cada avión va adonde lo pueden cuidar.",
  /*
   * **Y la curiosidad**, con el caso de verdad: La Gomera es de la categoría 5
   * (AIP de España, GCGM AD 2.6); el ATR 72 mide 27,2 m y es de la 5, y el
   * E195-E2 de Binter, 41,5 m, de la 7, que pide al menos la 6. Uno de ellos
   * se llama «La Gomera» (Diario de Avisos, diciembre de 2023) y no vuela
   * allí: a La Gomera solo va Binter, con el ATR 72. Ver
   * `world/bomberos-publicados.ts`.
   */
  "explica.bomberos-y-aviones.corta": "¿Por qué aviones chicos?",
  "explica.bomberos-y-aviones.texto":
    "A algunos aeropuertos solo van aviones chicos. Muchas veces es por la pista, y a veces por los bomberos. A La Gomera, en Canarias, Binter va con el ATR, un avión de hélice de veintisiete metros. Binter tiene también reactores de cuarenta y un metros y medio —uno hasta se llama «La Gomera»—, y no los lleva allí: los bomberos de La Gomera son de la categoría 5, preparados para aviones de hasta veintiocho metros, y esos reactores piden por lo menos la 6. Un aeropuerto se prepara para los aviones que recibe, y así cada avión va adonde lo pueden cuidar.",
  /*
   * **El PAPI**, que se abre tocando su tarjeta en la final: las cuatro luces
   * de al lado de la pista, con la figura que las enseña por dentro. Ver
   * `ui/figuras/papi.ts`.
   */
  "explica.papi.corta": "Las luces de la senda",
  "explica.papi.texto":
    "El PAPI son cuatro luces al lado de la pista. Cada una se ve blanca desde arriba y roja desde abajo. Dos blancas y dos rojas: vas por la senda. Más blancas, vas alto; más rojas, vas bajo.",
  /*
   * **Y el APAPI**, que se abre tocando su tarjeta en la final de la 21 de
   * Pedro Juan Caballero: dos luces y no cuatro. Sin la figura del PAPI, que
   * enseña cuatro.
   */
  "explica.apapi.corta": "Las dos luces de la senda",
  "explica.apapi.texto":
    "El APAPI son dos luces al lado de la pista: es el PAPI corto de los aeropuertos chicos. Cada una se ve blanca desde arriba y roja desde abajo. Una blanca y una roja: vas por la senda. Las dos blancas, vas alto; las dos rojas, vas bajo.",
  // ── Las figuras de los instrumentos por dentro. Ver `ui/figuras/` ──
  "tarjeta.porDentro": "Por dentro",
  "tarjeta.porDentro.lector": "Ver cómo funciona por dentro",
  "figura.papi.caja": "Caja",
  "figura.papi.tapa": "Tapa",
  "figura.papi.lampara": "Lámpara",
  "figura.papi.filtro": "Filtro rojo",
  "figura.papi.lente": "Lente",
  "figura.papi.escala": "Escala vertical ×9,5",
  "figura.papi.notaLente": "La lente da vuelta la luz: el rojo de arriba sale por abajo",
  "figura.papi.masDe": "más de 3°30′",
  "figura.papi.menosDe": "menos de 2°30′",
  "figura.papi.senda": "senda 3°00′",
  "figura.papi.bien": "Bien",
  "figura.papi.alto": "Alto",
  "figura.papi.bajo": "Bajo",
  "figura.papi.ariaPerfil":
    "El PAPI: cuatro luces al lado de la pista que dicen si el avión baja por la senda. Arrastrá el avión arriba y abajo para ver cómo cambian.",
  "figura.papi.ariaCabina": "Las cuatro luces vistas desde la cabina",
  "figura.papi.ariaLeyenda": "Lo que ve el piloto: más blancas, alto; dos y dos, bien; más rojas, bajo",
  "figura.papi.ariaDespiece": "Una caja del PAPI desarmada: la lámpara, la tapa, la caja, el filtro rojo y la lente",
  "figura.papi.sendaLargo": "Dos blancas y dos rojas: en la senda",
  "figura.papi.altoLargo": "Más blancas que rojas: alto",
  "figura.papi.bajoLargo": "Más rojas que blancas: bajo",
  "figura.papi.nombre": "El avión en la senda",
  "figura.velocimetro.pitot": "Pitot",
  "figura.velocimetro.toma": "Toma estática",
  "figura.velocimetro.capsula": "Cápsula",
  "figura.velocimetro.caja": "Caja",
  "figura.velocimetro.engranajes": "Engranajes",
  "figura.velocimetro.calefaccion": "Calefacción",
  "figura.velocimetro.presionEstatica": "presión estática",
  "figura.velocimetro.presionTotal1": "presión",
  "figura.velocimetro.presionTotal2": "total",
  "figura.velocimetro.gas": "Gas",
  "figura.velocimetro.hielo": "Hielo",
  "figura.velocimetro.aria":
    "El pitot y el velocímetro: el aire que entra de frente en el pitot y el aire quieto de la toma estática llegan al velocímetro; la diferencia infla la cápsula y mueve la aguja. Mové el gas para ir más rápido.",
  "figura.velocimetro.parado": "Parado",
  "figura.velocimetro.despacio": "Despacio",
  "figura.velocimetro.rapido": "Rápido",
  "figura.velocimetro.rapidisimo": "Rapidísimo",
  "figura.velocimetro.arcoBlanco": "Arco blanco: flaps",
  "figura.velocimetro.arcoVerde": "Arco verde: normal",
  "figura.velocimetro.arcoAmarillo": "Arco amarillo: cuidado",
  "figura.velocimetro.rayaRoja": "Raya roja: límite",
  "figura.velocimetro.bajoLosArcos": "Por debajo de los arcos",
  "figura.velocimetro.hieloTapa": "Hielo: tapa el pitot",
  "figura.velocimetro.nudos": "nudos",
  "figura.velocimetro.hieloBoton": "Hielo en el pitot",
  "figura.altimetro.toma": "Toma estática",
  "figura.altimetro.capsulas": "Cápsulas selladas",
  "figura.altimetro.caja": "Caja",
  "figura.altimetro.engranajes": "Engranajes",
  "figura.altimetro.pies": "pies",
  "figura.altimetro.ajuste": "Ajuste de la ventanilla",
  "figura.altimetro.aria":
    "El altímetro: el aire de afuera entra por la toma estática y rodea unas cápsulas selladas dentro de la caja; al subir, el aire pesa menos, las cápsulas se inflan y las agujas giran. Subí y bajá el avión para verlo.",
  "figura.altimetro.suelo": "Suelo",
  "figura.altimetro.bajo": "Bajo",
  "figura.altimetro.alto": "Alto",
  "figura.altimetro.altisimo": "Altísimo",
  "figura.altimetro.lee": "fina {fina}, corta {corta}, larga {larga}",
  "figura.altimetro.bien": "QNH ajustado",
  "figura.altimetro.mal": "Sin ajustar: {pies} ft",
  "figura.altimetro.marca": "el altímetro marca {pies}",
  "figura.altimetro.avion": "Altura del avión",
  "figura.altimetro.menos": "Bajar el ajuste",
  "figura.altimetro.mas": "Subir el ajuste",
  "figura.mandos.volante": "Volante",
  "figura.mandos.pedales": "Pedales",
  "figura.mandos.cables": "Cables",
  "figura.mandos.polea": "Polea",
  "figura.mandos.aleron": "Alerón",
  "figura.mandos.profundidad": "Timón de profundidad",
  "figura.mandos.direccion": "Timón de dirección",
  "figura.mandos.compensador": "Compensador",
  "figura.mandos.aria":
    "Los mandos de la avioneta: el volante y los pedales, y sus cables y poleas hasta los alerones, el timón de profundidad y el timón de dirección. Al lado, la misma avioneta volando: se inclina, sube o baja la nariz y la gira según lo que se toque.",
  "figura.mandos.recto": "Vuela recto",
  "figura.mandos.inclinado": "Sigue inclinado",
  "figura.mandos.inclDer": "Se inclina a la derecha",
  "figura.mandos.inclIzq": "Se inclina a la izquierda",
  "figura.mandos.narizArriba": "Sube la nariz",
  "figura.mandos.narizAbajo": "Baja la nariz",
  "figura.mandos.narizDer": "Nariz a la derecha",
  "figura.mandos.narizIzq": "Nariz a la izquierda",
  "figura.mandos.alabeo": "Alabeo",
  "figura.mandos.cabeceo": "Cabeceo",
  "figura.mandos.guinada": "Guiñada",
  "figura.mandos.girar": "Volante: girar",
  "figura.mandos.tirar": "Volante: tirar y empujar",
  "figura.mandos.girarDer":
    "a la derecha: el alerón derecho sube, el izquierdo baja y el avión se inclina a la derecha",
  "figura.mandos.girarIzq":
    "a la izquierda: el alerón izquierdo sube, el derecho baja y el avión se inclina a la izquierda",
  "figura.mandos.centroInclinadoDer": "al centro; el avión, inclinado {grados}° a la derecha",
  "figura.mandos.centroInclinadoIzq": "al centro; el avión, inclinado {grados}° a la izquierda",
  "figura.mandos.centroRecto": "al centro; el avión, recto",
  "figura.mandos.tirado": "tirado: el timón de profundidad sube y la nariz también",
  "figura.mandos.empujado": "empujado: el timón de profundidad baja y la nariz también",
  "figura.mandos.alCentro": "al centro",
  "figura.mandos.pedalDer": "el derecho, pisado: el timón de dirección va a la derecha y la nariz también",
  "figura.mandos.pedalIzq": "el izquierdo, pisado: el timón de dirección va a la izquierda y la nariz también",
  "figura.mandos.parejos": "parejos",
  "figura.flaps.ala": "Ala",
  "figura.flaps.flap": "Flap",
  "figura.flaps.palanca": "Palanca",
  "figura.flaps.riel": "Riel",
  "figura.flaps.masCurva": "Más curva",
  "figura.flaps.masGrande": "Más grande",
  "figura.flaps.aria":
    "Los flaps: al bajar la palanca, el flap sale por detrás del ala y baja; el ala se hace más curva y más grande, y sostiene al avión volando más despacio.",
  "figura.flaps.sinFlaps": "Sin flaps",
  "figura.flaps.conFlaps": "Con flaps:",
  "figura.flaps.conFlaps2": "vuela más despacio",
  "figura.flaps.despacio": "Lo más despacio",
  "figura.flaps.despacioNudos": "que vuela: {nudos} nudos",
  "figura.flaps.despacioMoviendo": "que vuela: …",
  "figura.flaps.despacioSinDato": "—: el manual no la da",
  "figura.flaps.palancaNombre": "Palanca de flaps",
  "figura.flaps.valor": "{grados} grados: el ala, más curva y más grande; lo más despacio que vuela, {nudos} nudos",
  "figura.flaps.valorGuardado": "0 grados: el flap, guardado; lo más despacio que vuela, {nudos} nudos",
  "figura.flaps.valorSinDato":
    "{grados} grados: el ala, más curva y más grande; lo más despacio que vuela no viene en el manual",
  "figura.piston.n1": "1 Admisión",
  "figura.piston.n2": "2 Compresión",
  "figura.piston.n3": "3 Combustión",
  "figura.piston.n4": "4 Escape",
  "figura.piston.entra": "Entra",
  "figura.piston.aprieta": "Aprieta",
  "figura.piston.empuja": "Empuja",
  "figura.piston.sale": "Sale",
  "figura.piston.aireEnfria": "Aire que enfría",
  "figura.piston.aletas": "Aletas",
  "figura.piston.biela": "Biela",
  "figura.piston.bujias": "Bujías",
  "figura.piston.bujia": "Bujía",
  "figura.piston.ciguenal": "Cigüeñal",
  "figura.piston.opuestos": "Cilindros opuestos",
  "figura.piston.cilindros": "Cilindros",
  "figura.piston.falla1": "Falla una",
  "figura.piston.falla2": "magneto",
  "figura.piston.gas": "Gas",
  "figura.piston.helice": "Hélice",
  "figura.piston.otraSigue": "La otra magneto sigue",
  "figura.piston.magnetos": "Magnetos",
  "figura.piston.mas": "Más ›",
  "figura.piston.mezcla": "Mezcla",
  "figura.piston.piston": "Pistón",
  "figura.piston.valvulaAdm": "Válvula de admisión",
  "figura.piston.valvulaEsc": "Válvula de escape",
  "figura.piston.barraVueltas": "Vueltas: motor y hélice",
  "figura.piston.aria":
    "El motor de pistones de la avioneta: un cilindro cortado hace los cuatro tiempos (admisión, compresión, combustión y escape) con sus válvulas, sus dos bujías y el pistón, que hace girar el cigüeñal; los cuatro cilindros, vistos desde arriba, opuestos de dos en dos, y el cigüeñal, que mueve la hélice directamente; el aire entra por el capó y los enfría. Con el gas, el motor y la hélice dan más vueltas.",
  "figura.piston.magneto": "Falla una magneto",
  "figura.piston.valorPoco": "poco gas: el motor y la hélice dan pocas vueltas",
  "figura.piston.valorMedio": "medio: más vueltas, del motor y de la hélice, que van juntos",
  "figura.piston.valorTodo": "todo el gas: las más vueltas, del motor y de la hélice",
  "figura.trenFijo.aceite": "Aceite",
  "figura.trenFijo.aire": "Aire",
  "figura.trenFijo.amortiguador": "Amortiguador",
  "figura.trenFijo.desdeArriba": "Desde arriba",
  "figura.trenFijo.fuerte": "Fuerte",
  "figura.trenFijo.muelle": "Muelle",
  "figura.trenFijo.orificio": "Orificio",
  "figura.trenFijo.pata": "Pata de acero",
  "figura.trenFijo.pedales": "Pedales",
  "figura.trenFijo.piston": "Pistón",
  "figura.trenFijo.ruedaMorro": "Rueda de morro",
  "figura.trenFijo.suave": "Suave",
  "figura.trenFijo.aria":
    "El tren fijo de la avioneta: las patas de acero de las ruedas principales se doblan un poco al tocar el suelo y vuelven; la rueda de morro lleva un amortiguador de aire y aceite que se acorta y frena el golpe; la rueda de morro gira con los pedales. Se toca para aterrizar suave o fuerte.",
  "figura.trenFijo.tomaSuave": "Toma suave",
  "figura.trenFijo.tomaFuerte": "Toma fuerte",
  "figura.trenFijo.quieto1": "Toca el suelo:",
  "figura.trenFijo.quieto2": "las patas se doblan y vuelven.",
  "figura.trenFijo.patas1": "Las patas de acero se doblan",
  "figura.trenFijo.patas2": "un poco y vuelven.",
  "figura.trenFijo.morro1": "El amortiguador se acorta:",
  "figura.trenFijo.morro2": "el aceite pasa y frena.",
  "figura.trenFijo.pedalDer": "el derecho, pisado: la rueda de morro gira a la derecha",
  "figura.trenFijo.pedalIzq": "el izquierdo, pisado: la rueda de morro gira a la izquierda",
  "figura.trenFijo.parejos": "parejos: la rueda de morro, recta",
  "figura.trenRetractil.abajo": "Abajo",
  "figura.trenRetractil.arriba": "Arriba",
  "figura.trenRetractil.tresVerdes1": "Tres verdes:",
  "figura.trenRetractil.tresVerdes2": "abajo y",
  "figura.trenRetractil.tresVerdes3": "trabado.",
  "figura.trenRetractil.rojo1": "Rojo en el",
  "figura.trenRetractil.rojo2": "mango: se mueve.",
  "figura.trenRetractil.porque1": "Antes de aterrizar se miran las tres verdes: cada luz dice que su pata",
  "figura.trenRetractil.porque2": "está abajo y trabada. Con una sin verde, esa pata no está segura.",
  "figura.trenRetractil.bomba": "Bomba hidráulica (motor eléctrico)",
  "figura.trenRetractil.bomba2": "Acá lo mueve una bomba de aceite con un motor eléctrico, en el ala.",
  "figura.trenRetractil.asoman": "Arriba, las ruedas se ven un poco: no se meten del todo.",
  "figura.trenRetractil.compuerta": "Compuerta",
  "figura.trenRetractil.morro": "MORRO",
  "figura.trenRetractil.izq": "IZQ.",
  "figura.trenRetractil.der": "DER.",
  "figura.trenRetractil.ruedaMorro": "Rueda de morro",
  "figura.trenRetractil.ruedas": "Ruedas",
  "figura.trenRetractil.morroAtras": "Morro: atrás",
  "figura.trenRetractil.principalAdelante": "Principal: adelante",
  "figura.trenRetractil.aria":
    "El tren retráctil del turbohélice: con la palanca de la rueda, una bomba de aceite movida por un motor eléctrico, en el ala izquierda, sube o baja las tres patas. La de morro se pliega hacia atrás, detrás de su compuerta, y las principales, de dos ruedas, hacia adelante, dentro del motor. Mientras se mueven, el mango se enciende en rojo; abajo y trabadas, se encienden tres luces verdes, una por pata.",
  "figura.trenRetractil.palanca": "Tren abajo",
  "figura.trenRetractil.estadoAbajo": "Tren abajo",
  "figura.trenRetractil.estadoArriba": "Tren arriba",
  "figura.trenRetractil.bajando": "Bajando",
  "figura.trenRetractil.subiendo": "Subiendo",
  "figura.trenRetractil.vivoAbajo": "Tres verdes: el tren está abajo y trabado",
  "figura.trenRetractil.vivoArriba": "Tren arriba: todas las luces apagadas",
  "figura.trenRetractil.vivoBajando": "El tren baja: luz roja en el mango",
  "figura.trenRetractil.vivoSubiendo": "El tren sube: luz roja en el mango",
  // El tren de los E-Jets, en la tarjeta del JAZ 90. Ver `ui/figuras/tren-e170.ts`.
  "figura.trenE170.hid": "HID. 2",
  "figura.trenE170.arriba": "Arriba",
  "figura.trenE170.abajo": "Abajo",
  "figura.trenE170.eicas1": "La EICAS muestra",
  "figura.trenE170.eicas2": "el tren mientras",
  "figura.trenE170.eicas3": "se mueve, en",
  "figura.trenE170.eicas4": "ámbar a rayas.",
  "figura.trenE170.aterrizar": "Aterrizar",
  "figura.trenE170.reversa": "Reversa",
  "figura.trenE170.frenos": "Frenos",
  "figura.trenE170.loQueFrena": "Lo que frena:",
  "figura.trenE170.aerofrenos": "Aerofrenos",
  "figura.trenE170.sistema": "Sistema hidráulico 2",
  "figura.trenE170.compuerta": "Compuerta, unida a la pata",
  "figura.trenE170.puerta": "Puerta",
  "figura.trenE170.aria":
    "El tren de los E-Jet: con la palanca, el tren de morro y los dos principales suben y bajan con el sistema hidráulico 2. La compuerta de cada pata principal va unida a ella, y arriba las ruedas quedan a la vista; el morro tiene dos compuertas que solo se abren mientras el tren se mueve. En la pantalla EICAS, recuadros ámbar a rayas mientras el tren se mueve. Al aterrizar frenan los aerofrenos, la reversa y los frenos de las ruedas.",
  "figura.trenE170.palanca": "Tren abajo",
  "figura.trenE170.vivoAbajo": "Tren abajo y trabado",
  "figura.trenE170.vivoArriba": "Tren arriba",
  "figura.trenE170.vivoBajando": "El tren baja: recuadros ámbar a rayas",
  "figura.trenE170.vivoSubiendo": "El tren sube: recuadros ámbar a rayas",
  "figura.trenE170.vivoToca": "Toca la pista: suben los aerofrenos",
  "figura.trenE170.vivoReversa": "Sale la reversa: REV verde en la EICAS; el aire del motor va hacia adelante",
  "figura.trenE170.vivoFrena": "Frenan las ruedas",
  "figura.trenE170.vivoParado": "Parado",
  "figura.luces.sNavegacion": "Navegación",
  "figura.luces.sFaro": "Baliza",
  "figura.luces.sDestellos": "Destellos",
  "figura.luces.sAterrizaje": "Aterrizaje",
  "figura.luces.sRodaje": "Rodaje",
  "figura.luces.loQueVes": "Lo que ves vos",
  "figura.luces.tu": "Vos",
  "figura.luces.aria":
    "Las luces del avión, de noche, visto desde arriba con la nariz hacia arriba: roja en la punta del ala izquierda, verde en la derecha y blanca atrás, cada una en su sector; la baliza roja y los destellos blancos, que parpadean; los faros de aterrizaje y de rodaje, adelante. Al girar el avión, otro avión que lo mira ve unas luces u otras según desde dónde lo vea.",
  "figura.luces.rumbo": "Rumbo del avión",
  "figura.luces.nav": "Luces de navegación",
  "figura.luces.beacon": "Baliza",
  "figura.luces.strobe": "Destellos",
  "figura.luces.land": "Faros de aterrizaje",
  "figura.luces.taxi": "Luz de rodaje",
  "figura.luces.palabraRoja": "Ves la roja",
  "figura.luces.palabraVerde": "Ves la verde",
  "figura.luces.palabraBlanca": "Ves la blanca",
  "figura.luces.palabraFrente": "Ves roja y verde",
  "figura.luces.palabraNinguna": "No sabés adónde va",
  "figura.luces.reglaRoja": "Ves su roja:|estás a su izquierda.|Si se cruzan a la|misma altura, lo tenés|a tu derecha: cedés vos.",
  "figura.luces.reglaVerde":
    "Ves su verde:|estás a su derecha.|Si se cruzan a la|misma altura, te tiene|a su derecha: cede él,|y vos seguís igual.",
  "figura.luces.reglaFrente": "Ves roja y verde:|viene de frente.|Los dos giran|a la derecha.",
  "figura.luces.reglaDetras": "Solo ves la blanca:|vas detrás de él.|Si lo alcanzás, cedés vos|y te apartás por|la derecha.",
  "figura.luces.reglaNinguna": "Sin luces de navegación|no se sabe adónde va.|De noche son|obligatorias.",
  "figura.luces.cuandoNav": "Navegación: de noche, del ocaso al alba,|en vuelo y en tierra.",
  "figura.luces.cuandoBeacon": "Baliza: antes de arrancar y siempre|con el motor en marcha; se apaga si molesta.",
  "figura.luces.cuandoStrobe": "Destellos: al entrar en la pista;|en el rodaje, no si encandilan.",
  "figura.luces.cuandoLand": "Aterrizaje: al despegar y al aterrizar,|y por debajo de 10.000 pies, para que te vean.",
  "figura.luces.cuandoTaxi": "Rodaje: al moverse por tierra; se apaga|al parar o al ceder el paso.",
  "figura.luces.grados": "{grados} grados",
  "figura.motor.poco": "Poco motor",
  "figura.motor.medio": "Más motor",
  "figura.motor.todo": "Todo el motor",
  "figura.motor.mas": "Más",
  "figura.motor.menos": "Menos",
  "figura.turbohelice.n1": "1 Toma de aire",
  "figura.turbohelice.n2": "2 Compresor",
  "figura.turbohelice.n3": "3 Cámara de combustión",
  "figura.turbohelice.n4": "4 Turbina del compresor",
  "figura.turbohelice.n5": "5 Turbina libre",
  "figura.turbohelice.n6": "6 Escape",
  "figura.turbohelice.aire": "Aire",
  "figura.turbohelice.caja": "Caja reductora",
  "figura.turbohelice.combustion": "Combustión",
  "figura.turbohelice.compresor": "Compresor",
  "figura.turbohelice.escape": "Escape",
  "figura.turbohelice.helice": "Hélice",
  "figura.turbohelice.turbinas": "Turbinas",
  "figura.turbohelice.barraNg": "Generador de gas: vueltas",
  "figura.turbohelice.barraNp": "Hélice: vueltas",
  "figura.turbohelice.barraPar": "Par: fuerza de giro de la hélice",
  "figura.turbohelice.aria":
    "El turbohélice, cortado: el aire entra por un anillo cerca de la parte de atrás, va hacia adelante por el compresor, da la vuelta en la cámara de combustión, donde se quema con el combustible, y vuelve hacia adelante por la turbina que mueve el compresor y por la turbina libre, que mueve la hélice con la caja reductora; sale por los dos escapes de adelante. Con la palanca de potencia, el motor gira más rápido y la hélice muerde más aire.",
  "figura.turbohelice.palanca": "Palanca de potencia",
  "figura.turbohelice.valorPoco":
    "poca potencia: el generador de gas gira despacio; la hélice, a sus vueltas, muerde poco aire",
  "figura.turbohelice.valorMedio":
    "media: el generador de gas gira más rápido; la hélice, a las mismas vueltas, muerde más aire",
  "figura.turbohelice.valorTodo":
    "toda: el generador de gas gira lo más rápido; la hélice, a las mismas vueltas, muerde todo el aire que puede",
  "figura.turbofan.n1": "1 Ventilador",
  "figura.turbofan.n2": "2 Compresor",
  "figura.turbofan.n3": "3 Cámara de combustión",
  "figura.turbofan.n4": "4 Turbinas",
  "figura.turbofan.n5": "5 Tobera",
  "figura.turbofan.ventilador": "Ventilador",
  "figura.turbofan.nucleo": "Núcleo",
  "figura.turbofan.daLaVuelta": "Aire que da la vuelta",
  "figura.turbofan.rodea": "Aire que rodea el núcleo",
  "figura.turbofan.combustion": "Combustión",
  "figura.turbofan.masEmpuja": "El que más empuja",
  "figura.turbofan.calientes": "Gases calientes",
  "figura.turbofan.barraN1": "Ventilador (N1): vueltas",
  "figura.turbofan.barraN2": "Núcleo (N2): vueltas",
  "figura.turbofan.barraEmpuje": "Empuje",
  "figura.turbofan.aria":
    "El turbofán, cortado: el aire entra por adelante y el ventilador grande lo empuja hacia atrás. La mayor parte rodea el núcleo y sale fría por atrás: es la que más empuja. El resto entra en el núcleo: compresor, cámara de combustión, turbinas y tobera, y sale caliente. Las turbinas mueven el compresor y el ventilador. Con la palanca de gases, todo gira más rápido y empuja más.",
  "figura.turbofan.palanca": "Palanca de gases",
  "figura.turbofan.valorPoco": "poco: el ventilador gira despacio y los dos chorros empujan poco",
  "figura.turbofan.valorMedio":
    "medio: el ventilador y el núcleo giran más rápido; el aire que rodea el núcleo es el que más empuja",
  "figura.turbofan.valorTodo":
    "todo: el ventilador y el núcleo giran lo más rápido y los dos chorros empujan lo más que pueden",
  /*
   * **El plato oscilante del JAZ 70 Kirikiri'i**: las piezas de Taguato, los mandos
   * de Tukã y la frase de lo que hace el helicóptero. Ver `ui/figuras/plato.ts`.
   */
  "figura.plato.aria":
    "Cómo se vuela un helicóptero: la cabeza del rotor del JAZ 70, con sus palas, el plato oscilante y sus servos, y los mandos del piloto. El colectivo sube el plato y las cuatro palas toman más paso; el cíclico lo inclina y el disco del rotor se inclina con él; los pedales mueven el rotor de cola, que aguanta el giro que el rotor le da al helicóptero. Al lado, el JAZ 70 volando.",
  "figura.plato.plato": "Plato",
  "figura.plato.platoFijo": "Plato fijo",
  "figura.plato.platoQueGira": "Plato que gira",
  "figura.plato.servo": "Servo",
  "figura.plato.varilla": "Varilla de paso",
  "figura.plato.pala": "Pala",
  "figura.plato.ciclico": "Cíclico",
  "figura.plato.colectivo": "Colectivo",
  "figura.plato.pedales": "Pedales",
  "figura.plato.camaraLenta": "A cámara lenta: de verdad da {vueltas} vueltas por segundo",
  "figura.plato.quieto": "Quieto en el aire",
  "figura.plato.sube": "Sube",
  "figura.plato.baja": "Baja",
  "figura.plato.adelante": "Va para adelante",
  "figura.plato.atras": "Va para atrás",
  "figura.plato.derecha": "Va a la derecha",
  "figura.plato.izquierda": "Va a la izquierda",
  "figura.plato.narizDer": "Gira la nariz a la derecha",
  "figura.plato.narizIzq": "Gira la nariz a la izquierda",
  "figura.plato.par": "Gira solo: pisá el pedal derecho",
  "figura.plato.parIzq": "Gira solo: pisá el pedal izquierdo",
  "figura.plato.ciclicoAdelante": "Cíclico: adelante y atrás",
  "figura.plato.ciclicoLado": "Cíclico: a los costados",
  "figura.plato.paso": "Paso: {grados}°",
  "figura.plato.pasoEntre": "Paso: de {de}° a {a}°",
  "figura.plato.narizCero": "Nariz 0°",
  "figura.plato.narizDerecha": "Nariz {grados}° a la derecha",
  "figura.plato.narizIzquierda": "Nariz {grados}° a la izquierda",
  "figura.plato.vColectivo": "{porciento} %: las cuatro palas, {grados}° de paso",
  "figura.plato.vAdelante": "adelante: el plato y el disco se inclinan hacia adelante",
  "figura.plato.vAtras": "atrás: el plato y el disco se inclinan hacia atrás",
  "figura.plato.vDerecha": "a la derecha: el disco se inclina a la derecha",
  "figura.plato.vIzquierda": "a la izquierda: el disco se inclina a la izquierda",
  "figura.plato.alCentro": "al centro",
  "figura.plato.vPedalDer": "el derecho, pisado: el rotor de cola empuja más y la nariz va a la derecha",
  "figura.plato.vPedalIzq": "el izquierdo, pisado: el rotor de cola empuja menos y la nariz va a la izquierda",
  "figura.plato.parejos": "parejos",
  // ── Antes de volar: la vuelta al avión (punto 125) y el tiempo (punto 129) ──
  "vuelta.titulo": "La vuelta al avión",
  "vuelta.abrir": "Dar la vuelta al avión",
  "vuelta.volver": "Volver",
  "vuelta.seguir": "Seguir la vuelta",
  "vuelta.lista": "Vuelta lista",
  "vuelta.empezar":
    "Antes de volar, damos la vuelta al avión. Tocá lo que brilla.",
  "vuelta.entera": "¡Vuelta lista! El avión está para volar.",
  "vuelta.pitot.nombre": "La funda del pitot",
  "vuelta.pitot.globo": "Fuera la funda: el pitot tiene que respirar.",
  "vuelta.pitot.voz":
    "Esta funda roja tapa el pitot mientras el avión está guardado. Hay que sacarla: sin ella fuera, el avión no sabe a qué velocidad va.",
  "vuelta.sondas.nombre": "Las sondas y sus fundas",
  "vuelta.sondas.globo": "Sondas sin funda y sin golpes.",
  "vuelta.sondas.voz":
    "Estas son las sondas que miden la velocidad. Se les saca la funda y se mira que estén sanas y limpias.",
  "vuelta.superficies.nombre": "Los timones de la cola",
  "vuelta.superficies.globo": "Se mueven libres, sin trabas.",
  "vuelta.superficies.voz":
    "Los timones de la cola tienen que moverse libres, sin nada que los trabe.",
  "vuelta.calzos.nombre": "La rueda y los calzos",
  "vuelta.calzos.globo": "Rueda inflada; calzos fuera.",
  "vuelta.calzos.voz":
    "Los calzos son las cuñas que no dejan rodar al avión. Se sacan, y se mira que la rueda esté bien inflada.",
  "vuelta.frenos.nombre": "Las ruedas y los frenos",
  "vuelta.frenos.globo": "El pernito del freno asoma: queda freno.",
  "vuelta.frenos.voz":
    "En cada rueda se mira la goma y el freno. Este pernito, mientras asome, dice que al freno todavía le queda.",
  "vuelta.combustible.nombre": "El combustible",
  "vuelta.combustible.globo": "Se mira por la boca del ala, y se purga: azul y sin agua.",
  "vuelta.combustible.voz":
    "Por esta boca se mira cuánto combustible hay. Y con el vasito se saca un poco de abajo: tiene que salir azul y sin agua.",
  "vuelta.aceite.nombre": "El aceite",
  "vuelta.aceite.globo": "La varilla, entre las dos rayas.",
  "vuelta.aceite.voz":
    "Con la varilla se mira el aceite del motor: tiene que llegar entre las dos rayas.",
  "vuelta.helice.nombre": "La hélice",
  "vuelta.helice.globo": "Sin mellas ni golpes.",
  "vuelta.helice.voz":
    "La hélice se mira sin tocarla de más: que no tenga mellas ni golpes. Y nunca se para uno delante de ella.",
  "vuelta.motores.nombre": "Los motores",
  "vuelta.motores.globo": "Toma y salida libres.",
  "vuelta.motores.voz":
    "Se mira la boca del motor y la salida de atrás: que no haya nada adentro, ni un pájaro ni un trapo.",
  "vuelta.puertas.nombre": "Puertas y tapas",
  "vuelta.puertas.globo": "Todo cerrado y trabado.",
  "vuelta.puertas.voz":
    "Las puertas y las tapas que no se usan tienen que estar bien cerradas antes de salir.",
  "vuelta.luces.nombre": "Las luces",
  "vuelta.luces.globo": "Roja a la izquierda, verde a la derecha: encienden.",
  "vuelta.luces.voz":
    "Se prenden las luces y se mira que anden todas: la roja a la izquierda, la verde a la derecha y la blanca atrás.",
  "pitot.noMarca": "El anemómetro no marca: gas atrás y frená, con calma.",
  "pitot.abortado":
    "¡Muy bien! Parar era lo correcto. Era la funda del pitot: volvemos al puesto a sacarla.",
  "pitot.enElAire":
    "Volamos sin anemómetro: con el horizonte y el gas, tranquilos. Damos una vuelta y aterrizamos.",
  "pitot.volver": "Volver al puesto",
  "parte.abrir": "El tiempo de hoy",
  "parte.titulo": "El tiempo de hoy",
  "parte.salida": "Salida",
  "parte.llegada": "Llegada",
  "parte.aVolar": "¡A volar!",
  "parte.meQuedo": "Hoy me quedo",
  "parte.salgoIgual": "Salgo igual",
  "parte.ganaste": "¡Hoy ganaste: decidiste bien!",
  "parte.sinMetar": "sin METAR: el tiempo típico del lugar",
  /*
   * **La propuesta, con su porqué**: no basta con «mejor no»; se dice qué
   * pasaría. Enrique: «que se explique con datos al piloto, que sepa que es
   * una negativa argumentada». Con calma, y con las dos salidas buenas:
   * quedarse o esperar.
   */
  "parte.propone.tormenta":
    "Hay tormenta encima del campo. Debajo de una tormenta el viento cambia de golpe, y a una tormenta no se entra: mejor quedarnos, o esperar a que pase.",
  "parte.propone.visibilidad":
    "Hoy se ve menos de lo mínimo para este avión. Sin ver, no podríamos volver a encontrar la pista si hiciera falta: mejor quedarnos, o esperar a que abra.",
  "parte.propone.techo":
    "Las nubes están más bajas que el mínimo de este avión. Allá arriba nos meteríamos en ellas y no veríamos la pista para volver: mejor quedarnos, o esperar a que suban.",
  "parte.propone.cruzado":
    "Hoy el viento de costado es más fuerte que el que se probó en este avión. Con más viento de costado del que se probó, no sabemos cómo se porta al tocar el suelo: mejor quedarnos, o esperar a que afloje.",
  "parte.propone.pista":
    "Hoy este avión necesita más pista de la que hay, con el margen que pide su manual. Sin margen no se sale: mejor quedarnos, o esperar a que refresque o cambie el viento.",
  /* La palabra de cada porqué, desde el segundo peldaño. */
  "parte.palabra.cruzado": "Viento de costado",
  "parte.palabra.visibilidad": "Se ve poco",
  "parte.palabra.techo": "Nubes bajas",
  "parte.palabra.tormenta": "Tormenta",
  "parte.palabra.pista": "No alcanza la pista",
  /*
   * Y las cifras, desde el tercero: lo de hoy contra lo que aguanta el avión.
   * Las unidades son las de cabina —nudos y pies— y no se traducen.
   */
  "parte.cifras.cruzado": "viento de costado hoy: {hoy}, y este avión está probado hasta {limite}",
  "parte.cifras.visibilidad": "se ve hoy: {hoy}, y este avión necesita {limite}",
  "parte.cifras.techo": "nubes hoy a {hoy}, y este avión necesita {limite}",
  "parte.cifras.tormenta": "tormenta encima del campo hoy, y con tormenta no se sale",
  "parte.cifras.pista": "pista que necesita hoy: {hoy}, y esta pista tiene {limite}",
  /* De dónde sale el límite, a la vista: no es un número inventado. */
  "parte.origen.demostrado": "demostrado en su certificación",
  "parte.origen.norma": "el mínimo que exige la norma",
  "parte.origen.visual": "el mínimo que exige la norma para volar mirando afuera",
  "parte.origen.instrumentos": "el mínimo que exige la norma para su aproximación",
  "parte.origen.manualEscuela": "su manual, con el margen de escuela",
  "parte.origen.manualCertificacion": "su manual, con el margen de su certificación",
  "parte.origen.tormenta": "a una tormenta no se entra",
  /* Esperar un rato y volver a mirar. */
  "parte.esperar": "Esperamos un rato",
  "parte.esperamos.voz": "Esperamos un rato y volvemos a mirar el parte.",
  "parte.sigueIgual": "Miramos otra vez: sigue igual",
  "parte.sigueIgual.voz":
    "Miramos otra vez y sigue igual. Podemos esperar otro rato, o quedarnos: las dos cosas están bien.",
  "parte.yaSePuede": "Miramos otra vez: ¡ya se puede!",
  "parte.yaSePuede.voz": "Miramos otra vez y ya mejoró: ahora sí podemos salir.",
  "parte.salgoIgual.voz":
    "Está bien: salimos con cuidado. Y si allá arriba no se puede, volvemos.",
  /*
   * **La explicación en voz al abrirse**, montada de piezas: qué es la
   * tarjeta, qué pasa hoy —acá o donde vamos— y qué se puede elegir. Ver
   * `flight/explicacion-del-parte.ts`. Ninguna baja de treinta letras.
   */
  "parte.explica.miramos": "Antes de salir, miramos cómo está el tiempo.",
  "parte.explica.aca.tormenta":
    "Hoy acá hay tormenta encima del campo, y con tormenta no se sale.",
  "parte.explica.aca.visibilidad": "Hoy acá se ve muy poco, menos de lo que necesita este avión.",
  "parte.explica.aca.techo": "Hoy acá las nubes están muy bajas, más de lo que aguanta este avión.",
  "parte.explica.aca.visibilidadYTecho":
    "Hoy acá se ve muy poco y las nubes están muy bajas, más de lo que aguanta este avión.",
  "parte.explica.aca.cruzado":
    "Hoy acá sopla mucho viento de costado, más del que aguanta este avión.",
  "parte.explica.aca.pista": "Hoy a este avión no le alcanza la pista para despegar con su margen.",
  "parte.explica.alla.tormenta":
    "Hoy donde vamos hay tormenta encima del campo, y con tormenta no se aterriza.",
  "parte.explica.alla.visibilidad":
    "Hoy donde vamos se ve muy poco, menos de lo que necesita este avión.",
  "parte.explica.alla.techo":
    "Hoy donde vamos las nubes están muy bajas, más de lo que aguanta este avión.",
  "parte.explica.alla.visibilidadYTecho":
    "Hoy donde vamos se ve muy poco y las nubes están muy bajas, más de lo que aguanta este avión.",
  "parte.explica.alla.cruzado":
    "Hoy donde vamos sopla mucho viento de costado, más del que aguanta este avión.",
  "parte.explica.elegis":
    "Podemos quedarnos en tierra, esperar un rato o salir igual. Vos elegís.",
  "parte.explica.tambienSalir": "Y si querés, también podés salir igual: la decisión es tuya.",
  "parte.explica.bien": "Hoy el tiempo está bien para este avión: podemos salir cuando quieras.",
  /* Lo que dice cada botón de la decisión al señalarlo, sin pulsarlo. */
  "parte.senala.quedarse": "Con este nos quedamos hoy en tierra, y eso también es ganar.",
  "parte.senala.esperar": "Con este esperamos un ratito y volvemos a mirar el tiempo.",
  "parte.senala.salirIgual": "Con este salimos igual, con cuidado, y si no se puede, volvemos.",
  /* Los dos botones de arriba de la tarjeta: se leen, no se dicen. */
  "parte.noExplicar": "No volver a explicar",
  "parte.cerrar": "Cerrar la tarjeta",
  /*
   * **La pantalla de las teclas y el final del vuelo, explicados al
   * abrirse**, como la tarjeta del tiempo: abajo en sencillo, desde Taguato
   * con lo que hace falta. El final se monta detrás de su reconocimiento
   * —«¡Buen vuelo!»—, con la receta `fin.explica`. Ver
   * `flight/explicacion-al-abrir.ts`. Ninguna baja de treinta letras.
   */
  "teclas.explica.abajo":
    "Estas son las teclas para volar. Las que tienen dibujo son las que vas a usar: apretá una y mirá cómo se ilumina.",
  "teclas.explica.arriba":
    "Estas son las teclas para volar y lo que hace cada una. Si alguna te queda incómoda, abrí «Cambiar las teclas» y elegí otra.",
  "fin.explica.hoja": "En la hoja, cada visto es algo que te salió bien.",
  "fin.explica.abajo": "La raya es por dónde volaste. Para volar otra vez, tocá la flecha redonda.",
  "fin.explica.arriba":
    "En el plano, la raya es por dónde volaste. Para volar otra vez, tocá «Otro vuelo».",
  /*
   * **El modo inicio: Jazlyn le enseña a volar a Ara.** Ara pregunta y ella
   * enseña, paso a paso, con el avión esperando en cada uno. Jazlyn con la voz
   * de la comandante, pero al lado, no por la megafonía; Ara, con la suya, que
   * no dice si es niño o niña, y lo que dice tampoco. Ver
   * `src/flight/inicio.ts`. Ninguna de las de ella baja de treinta letras: con
   * chispa, una frase muy corta se inventa lo que falta (docs/voces/LEEME.md).
   */
  "inicio.modo.nombre": "Aprendé con Jazlyn",
  "inicio.modo.mama": "Jazlyn",
  "inicio.modo.ara": "Ara",
  "inicio.modo.seguir": "Seguir volando",
  "inicio.modo.llave": "Arrancar el motor",
  "inicio.ara.hola": "Mamá, mamá, ¿hoy me enseñás a volar?",
  "inicio.mama.hola":
    "¡Hoy pilotás vos, mi amor! Yo voy acá, a tu lado. El avión te espera en cada paso, y si algo no sale, lo probamos otra vez.",
  "inicio.ara.motor": "¿Y cómo se prende el avión, mamá?",
  "inicio.mama.motor": "Primero, el motor. Apretá la llave que brilla y escuchá cómo se despierta.",
  "inicio.mama.motor.otra1": "Buscá la llavecita que se mueve, mi vida. Apretala una vez, sin miedo.",
  "inicio.mama.motor.otra2":
    "El motor se prende con la llave. Hacé como el dibujo: un toquecito, y listo.",
  "inicio.ara.motor.bien": "¡Se prendió! ¡Mirá cómo suena, mamá!",
  "inicio.mama.motor.bien": "¡Eso! Ese ruido es la hélice dando vueltas. Ya tenemos motor.",
  "inicio.ara.gas": "¿Y ahora cómo hacemos para que corra?",
  "inicio.mama.gas":
    "Con el gas. Hacé como el dibujo y dale todo el gas: así la hélice tira con todas sus fuerzas.",
  "inicio.mama.gas.otra1":
    "El gas es el motor con la flechita para arriba. Dale, empujalo hasta arriba del todo.",
  "inicio.mama.gas.otra2":
    "Mirá el dibujo que brilla: ese es el gas. Dale más, mi amor, que el avión está esperando.",
  "inicio.mama.gas.bien": "¡Muy bien! Yo te sostengo el gas. Mirá cómo corremos por la pista.",
  "inicio.ara.carrera": "¡Mamá, vamos rapidísimo! ¿Cuándo volamos?",
  "inicio.mama.carrera":
    "Todavía no. Un avión necesita mucha velocidad para que el aire lo levante. Yo te aviso.",
  "inicio.mama.despegar": "¡Ahora! Para despegar, apretá la flecha de subir.",
  "inicio.mama.despegar.otra1":
    "La flecha que apunta para arriba, la que brilla. Apretala y el avión levanta la nariz.",
  "inicio.mama.despegar.otra2": "La de subir, mi amor, la que mira al cielo. Probá otra vez, sin apuro.",
  "inicio.ara.despegar.bien": "¡Estamos volando! ¡Mirá qué chiquitito se ve todo!",
  "inicio.mama.despegar.bien":
    "¡Despegaste! Así lo hace un avión de verdad: primero corre, y después levanta la nariz.",
  "inicio.ara.izquierda": "¿Y cómo hago para doblar, mamá?",
  "inicio.mama.izquierda":
    "Los aviones no doblan como un auto: viran inclinando las alas. Apretá la flecha de la izquierda.",
  "inicio.mama.izquierda.otra1":
    "La flecha de la izquierda, mi vida, la que brilla en el dibujo. Apretala y mirá el ala.",
  "inicio.mama.izquierda.otra2":
    "Hacé como el dibujo: la flecha que va para la izquierda, y el ala de ese lado baja.",
  "inicio.mama.masRato1": "¡Así! Un poquito más: dejala apretada hasta que el ala baje bien.",
  "inicio.mama.masRato2": "Vas bien. Mantenela un ratito más, que el avión se inclina despacito.",
  "inicio.mama.izquierda.bien": "¡Eso! ¿Ves cómo baja el ala de ese lado? Así se vira.",
  "inicio.ara.derecha": "¡Ahora quiero para el otro lado!",
  "inicio.mama.derecha": "¡Dale! Ahora la flecha de la derecha, la que brilla.",
  "inicio.mama.derecha.otra1":
    "La flecha de la derecha, mi amor, la del otro lado. Apretala y mirá cómo cambia el ala.",
  "inicio.mama.derecha.otra2":
    "Hacé como el dibujo: la flecha que va para la derecha, y el avión vira para allá.",
  "inicio.mama.derecha.bien": "¡Perfecto! A la izquierda y a la derecha: ya sabés virar.",
  "inicio.ara.nivelar": "Mamá, ¿y cómo hago para ir derechito?",
  "inicio.mama.nivelar":
    "Enderezamos las alas. Hacé como el dibujo, despacito, hasta que el avión quede derecho como una mesa.",
  "inicio.mama.nivelar.otra1":
    "Despacito, mi vida, hasta que las dos alas queden iguales, como tus brazos abiertos.",
  "inicio.mama.nivelar.otra2":
    "Mirá el dibujo: un poquito para el otro lado, y soltá cuando el avión quede derecho.",
  "inicio.mama.nivelar.bien": "¡Derechito! Las alas parejas: así se vuela tranquilo.",
  "inicio.ara.fin": "¡Mamá, mamá, mirá! ¡Volé yo, sin ayuda!",
  "inicio.mama.fin":
    "¡Volaste vos, mi amor! Te ganaste tu primer sello del cuaderno. Ahora seguí volando, que el cielo es tuyo.",
  "inicio.mama.finOtra":
    "¡Qué lindo vuelo, mi amor! Tu sello de este campo ya está en el cuaderno. Ahora seguí volando, que el cielo es tuyo.",
  /*
   * **La segunda escena: Ara aprende a aterrizar con Jazlyn.** Los mismos dos
   * y el mismo tono, ya en el aire y en la final del Chaco. En el aire el
   * mundo no se para: mientras espera el gesto, el avión lo lleva su mano, y
   * si la final no da para más, lo hace ella y lo dice. Ver
   * `src/flight/inicio-aterrizar.ts`. Tampoco aquí baja nada de treinta letras.
   */
  "inicio.modo.aterrizar": "Aterrizá con Jazlyn",
  "inicio.modo.freno": "Frenar",
  "inicio.ara.aterrizar.hola": "Mamá, ¿hoy me enseñás a aterrizar?",
  "inicio.mama.aterrizar.hola":
    "¡Hoy aterrizás vos, mi amor! En el aire el avión no se puede quedar quieto, así que yo lo llevo mientras te enseño.",
  "inicio.ara.aterrizar.gas": "¿Y qué es lo primero que hacemos, mamá?",
  "inicio.mama.aterrizar.gas":
    "Vamos un poquito rápido para aterrizar. Hacé como el dibujo y dale un poquito menos de gas.",
  "inicio.mama.aterrizar.gas.otra1":
    "El gas, mi vida, un poquito para abajo: así el motor afloja y el avión va más despacio.",
  "inicio.mama.aterrizar.gas.otra2":
    "Mirá el dibujo que brilla: es el gas. Un toquecito para abajo, sin apuro.",
  "inicio.mama.aterrizar.gas.bien":
    "¡Eso! ¿Escuchás cómo se calma el motor? Ya vamos a la velocidad justa para aterrizar.",
  "inicio.mama.aterrizar.gas.yo":
    "Esta vez el gas lo bajo yo, mirá la palanca: un poquito nomás, y el motor se calma.",
  "inicio.ara.aterrizar.nariz": "¿Y cómo hacemos para bajar hasta la pista?",
  "inicio.mama.aterrizar.nariz":
    "Con la nariz. Bajala un poquito, como en el dibujo, que apunte a la pista por adentro de los aros.",
  "inicio.mama.aterrizar.nariz.otra1":
    "La nariz un poquito para abajo, mi amor, que mire la pista. El avión va por adentro de los aros.",
  "inicio.mama.aterrizar.nariz.otra2":
    "Hacé como el dibujo: un toquecito para abajo, y la nariz apunta a la pista.",
  "inicio.ara.aterrizar.nariz.bien": "¡Mamá, mirá! ¡Los aros se ponen verdes!",
  "inicio.mama.aterrizar.nariz.bien":
    "¡Porque vamos justito por el caminito! Así se baja a una pista: despacito y derecho.",
  "inicio.mama.aterrizar.nariz.yo":
    "Esta vez la nariz la bajo yo, mirá: un poquito nomás, y apunta a la pista.",
  "inicio.ara.aterrizar.aros": "Mamá, ¿y por qué hay aros en el cielo?",
  "inicio.mama.aterrizar.aros":
    "Son para aprender: dibujan el caminito para bajar a la pista. En los aeropuertos, ese caminito lo marcan unas luces al lado de la pista.",
  "inicio.ara.aterrizar.senda": "¡Mamá, la pista se hace cada vez más grande!",
  "inicio.mama.aterrizar.senda":
    "Es que ya llegamos. Cuando estemos bajito, yo saco el gas y vos levantás la nariz, suave, para posarnos.",
  "inicio.mama.aterrizar.recogida": "¡Ahora! Levantá la nariz un poquito, suave, suave.",
  "inicio.ara.aterrizar.toque": "¡Tocamos el suelo, mamá! ¡Ni se sintió!",
  "inicio.mama.aterrizar.recogida.bien":
    "¡Aterrizaste! Primero las ruedas de atrás, suavecito, como lo hace un avión de verdad.",
  "inicio.mama.aterrizar.recogida.yo":
    "¡Aterrizamos! Esta vez la nariz la levanté yo. La próxima, la levantás vos.",
  "inicio.ara.aterrizar.frenar": "¿Y ahora cómo paramos el avión, mamá?",
  "inicio.mama.aterrizar.frenar":
    "Con el freno, como en un auto. Apretá el freno del dibujo y yo te ayudo a parar.",
  "inicio.mama.aterrizar.frenar.otra1":
    "El freno, mi vida, el dibujo que brilla. Apretalo y el avión se va parando.",
  "inicio.mama.aterrizar.frenar.otra2":
    "Buscá el freno en el dibujo y apretalo una vez, sin miedo. La pista es larga.",
  "inicio.mama.aterrizar.frenar.bien":
    "¡Muy bien! Mirá cómo frenamos, despacito y por el medio de la pista.",
  "inicio.ara.aterrizar.fin": "¡Lo hicimos, mamá! ¡Aterrizamos en la pista!",
  "inicio.mama.aterrizar.fin":
    "¡Aterrizaste, mi amor! Te ganaste tu primer sello del cuaderno. Cuando quieras, volamos otra vez.",
  "inicio.mama.aterrizar.finOtra":
    "¡Qué lindo aterrizaje, mi amor! El sello de este campo ya está en tu cuaderno. Cuando quieras, volamos otra vez.",
  /*
   * **La tercera escena: el primer vuelo de pasaje de Ara**, de Los Rodeos a
   * La Palma en el JAZ 90, con Jazlyn de comandante en la cabina de mando y
   * hablando por la megafonía. Ara va en la ventanilla y habla bajito con
   * quien va a su lado: lo suyo, con voseo y con la ilusión de la primera
   * vez. Lo que contesta sus preguntas son anuncios para todo el pasaje, de
   * usted y sin paraguayismos, que el vuelo es en Canarias: la comandante no
   * le contesta a un pasajero por la megafonía. Ver
   * `src/flight/inicio-pasaje.ts`. Nada baja de treinta letras.
   */
  "inicio.modo.pasaje": "Viajá con Jazlyn",
  "inicio.modo.tripulacion": "La tripulación, por la megafonía",
  "inicio.modo.megafonia": "Jazlyn, por la megafonía",
  "inicio.modo.volver": "Volver al hangar",
  "inicio.ara.pasaje.ventanilla": "¡Me tocó la ventanilla! Desde acá se ve el ala del avión, y el motor.",
  "inicio.tripulacion.pasaje.cinturon":
    "Señoras y señores, bienvenidos a bordo. Por favor, tomen asiento y abróchense el cinturón: bajito y bien ajustado.",
  "inicio.ara.pasaje.cinturon": "¡Clic! Ya me abroché el cinturón, bajito y bien ajustado.",
  "inicio.ara.pasaje.puertas": "Cerraron la puerta del avión. ¡Ya nos vamos!",
  "inicio.ara.pasaje.motores": "¡Escuchá! Se prendieron los motores: suenan como un secador gigante.",
  "inicio.ara.pasaje.comandante": "¡Es mamá! Ella es la comandante, allá adelante en la cabina.",
  "inicio.ara.pasaje.espera": "¿Por qué paramos acá, antes de la pista?",
  "inicio.mama.pasaje.espera":
    "Señores pasajeros, enseguida despegamos. Antes de entrar en la pista, siempre esperamos el permiso de la torre de control.",
  "inicio.ara.pasaje.despegue": "¡Ahora sí que vamos a despegar! Miro bien por la ventanilla.",
  "inicio.ara.pasaje.carrera": "¡Uy, cómo empuja! Me aprieta contra el asiento, ¡y vamos rapidísimo!",
  "inicio.ara.pasaje.volando": "¡Estamos volando! Las casas y los autos se ven chiquititos.",
  "inicio.ara.pasaje.nubes": "¡Todo blanco! Estamos adentro de una nube. ¿De qué estará hecha?",
  "inicio.ara.pasaje.nubesAbajo": "¡Ya pasamos las nubes! Ahora las vemos desde arriba. ¿De qué estarán hechas?",
  /*
   * Las gotitas de una nube no flotan: caen, pero tan despacio —unos
   * centímetros por segundo— que cualquier corriente de aire las sostiene.
   * Por eso «el aire las sostiene» y no «flotan».
   */
  "inicio.mama.pasaje.nubes":
    "Señores pasajeros, les habla la comandante. Para quienes vuelan hoy por primera vez: las nubes que pasamos al subir están hechas de agua, de millones de gotitas tan chiquitas y livianas que el aire las sostiene.",
  "inicio.ara.pasaje.niebla": "¡De agua! Entonces una nube es como la niebla, pero allá arriba.",
  "inicio.ara.pasaje.servicio": "¡Nos traen algo rico para comer! Yo quiero probar un poquito.",
  "inicio.ara.pasaje.teide": "¡Lo veo! Es enorme, y la punta sale por encima de las nubes.",
  "inicio.ara.pasaje.garajonay": "¿Hablar silbando? ¡Yo también quiero aprender a silbar así!",
  "inicio.ara.pasaje.orotava": "¡Qué valle tan grande! Baja desde la montaña hasta el mar.",
  "inicio.ara.pasaje.loVeo": "¡Lo veo! Desde acá arriba se ve todo chiquitito.",
  "inicio.ara.pasaje.oidos": "Se me tapan un poco los oídos… ¿por qué será?",
  "inicio.tripulacion.pasaje.oidos":
    "Señoras y señores, si al bajar se les tapan los oídos, es normal: va cambiando la presión del aire. Tragar saliva o bostezar ayuda a destaparlos.",
  "inicio.ara.pasaje.bostezo": "¡Bostecé bien grande, y se me destaparon los oídos!",
  "inicio.ara.pasaje.isla": "¡Ya se ve la isla adonde vamos! ¡Qué montañas tan altas tiene!",
  "inicio.ara.pasaje.flaps": "¡Mirá el ala! Le está saliendo un pedazo para atrás y para abajo.",
  "inicio.ara.pasaje.toma": "¡Tocamos el suelo! ¡Y cómo rugen los motores ahora!",
  /*
   * La reversa de un reactor desvía hacia delante el aire del ventilador: el
   * ruido fuerte después de tocar es ese aire frenando. Ver `flight/reversa.ts`.
   */
  "inicio.mama.pasaje.reversa":
    "Y para quienes volaron hoy por primera vez: ese ruido fuerte de los motores al aterrizar era para frenar. Los motores echan el aire hacia adelante, y eso frena el avión.",
  "inicio.ara.pasaje.fin": "¡Llegamos a La Palma! Ahora le cuento a mamá todo lo que vi por la ventanilla.",
  /*
   * **El vuelo de pasaje, contado de verdad** (18-10-2026). Enrique, al
   * probarlo: «algo más que contar, no se escucha a la tripulación de cabina
   * dando las indicaciones de cinturón y chalecos salvavidas», y ratos largos
   * sin nada. Así que entra la demostración de seguridad, la tripulante en
   * persona —se acerca al asiento de Ara y le habla sin altavoz, con el tú de
   * Canarias—, Jazlyn contando para todos lo que se pregunta quien vuela por
   * primera vez, y Ara notando lo que pasa: el tren, el giro, las nubes otra
   * vez. Ver `src/flight/inicio-pasaje.ts` y el ADR 0020.
   *
   * La demostración, por la megafonía y en el orden de la norma europea (AMC1
   * CAT.OP.MPA.170): el cinturón, las salidas y sus luces, las máscaras, el
   * chaleco, la tarjeta y los aparatos. El chaleco «se infla al salir» es lo
   * que dicen las tripulaciones; la norma pide decir cuándo y dónde.
   */
  "inicio.tripulacion.pasaje.demo.intro":
    "Señoras y señores, les rogamos un momento de atención: les vamos a mostrar el equipo de seguridad de este avión.",
  "inicio.tripulacion.pasaje.demo.cinturon":
    "El cinturón se abrocha metiendo la hebilla hasta oír clic, se ajusta tirando de la cinta y se suelta levantando la tapa.",
  /*
   * **Las salidas del JAZ 90, las de su clase** (punto 312): el ERJ 170 lleva
   * cuatro puertas tipo I —dos delante y dos detrás— y ninguna salida sobre
   * el ala, según su hoja de tipo de EASA (IM.A.001, apartado III.21). Las
   * ventanillas de salida sobre el ala son de los más largos, como el E190.
   * Ver `docs/historias/fuentes.md`.
   */
  "inicio.tripulacion.pasaje.demo.salidas":
    "Este avión tiene cuatro salidas de emergencia: dos delante y dos detrás. Busquen la más cercana, que puede estar detrás de ustedes. Unas luces en el suelo del pasillo marcan el camino hasta ellas.",
  "inicio.tripulacion.pasaje.demo.mascaras":
    "Si la cabina perdiera presión, caerán automáticamente del techo unas mascarillas de oxígeno. Tiren de una hacia ustedes, colóquensela sobre la nariz y la boca, y respiren con normalidad. Primero la suya, y después ayuden a quien lo necesite.",
  "inicio.tripulacion.pasaje.demo.chaleco":
    "Su chaleco salvavidas está debajo del asiento, y solo se usa si el avión tuviera que posarse en el agua. Se pasa por la cabeza y se abrocha a la cintura. No lo inflen dentro del avión: se infla al salir, tirando de las anillas rojas.",
  "inicio.tripulacion.pasaje.demo.tarjeta":
    "En el bolsillo del asiento de delante tienen la tarjeta de seguridad, con todo esto en dibujos. Por favor, léanla antes del despegue.",
  "inicio.tripulacion.pasaje.demo.aparatos":
    "Y los teléfonos y aparatos electrónicos, en modo avión durante todo el vuelo. Muchas gracias por su atención.",
  "inicio.ara.pasaje.demoMascara": "¡Primero la máscara de los grandes, y después la mía! Así me pueden ayudar.",
  "inicio.ara.pasaje.demoChaleco": "Abajo de mi asiento hay un chaleco amarillo. ¡Y se infla recién afuera del avión!",
  "inicio.ara.pasaje.demoTarjeta": "¡Encontré la tarjeta en el bolsillo de adelante! Tiene dibujitos de todo.",
  /*
   * **Las filas hasta la salida** (#81): la tripulación pide contarlas detrás de
   * las salidas, y Ara las cuenta en el pasillo, una frase por respaldo, con el
   * número de su asiento en esa cabina. «Una, dos…», que lo que se cuenta son
   * filas. Ver `flight/contar-las-filas.ts`.
   */
  "inicio.tripulacion.pasaje.demo.filas":
    "Cuenten las filas que hay desde su asiento hasta la salida más cercana: si con humo no se viera nada, se llega a ella tocando los respaldos con la mano.",
  "inicio.ara.pasaje.fila.1": "Una.",
  "inicio.ara.pasaje.fila.2": "Dos.",
  "inicio.ara.pasaje.fila.3": "Tres.",
  "inicio.ara.pasaje.fila.4": "Cuatro.",
  "inicio.ara.pasaje.fila.5": "Cinco.",
  "inicio.ara.pasaje.fila.6": "Seis.",
  "inicio.ara.pasaje.fila.7": "Siete.",
  "inicio.ara.pasaje.fila.8": "Ocho.",
  "inicio.ara.pasaje.fila.9": "Nueve.",
  "inicio.ara.pasaje.fila.10": "Diez.",
  "inicio.ara.pasaje.fila.11": "Once.",
  "inicio.ara.pasaje.fila.12": "Doce.",
  "inicio.ara.pasaje.filasContadas": "¡Ya sé cuántas son! Si no se viera nada, las cuento tocando los respaldos.",
  /*
   * **La posición de seguridad**, detrás de la tarjeta, que es donde la trae
   * cualquier avión de línea (#81): cómo se sienta uno si la tripulación lo
   * pide, y para qué: que la cabeza no se sacuda y no choque con lo de
   * delante, que es el porqué de la FAA (AC 121-24E, apéndice D). Ver el ADR
   * 0020. Sin dramatizar: es lo de la tarjeta, no una emergencia.
   */
  "inicio.tripulacion.pasaje.demo.posicion":
    "La tarjeta enseña también la posición de seguridad, por si alguna vez se la pedimos: el cinturón bien ajustado y bajo, los pies en el suelo, el cuerpo hacia adelante y la cabeza contra el asiento de delante. Así la cabeza no se sacude de golpe ni choca con lo que tiene delante.",
  /*
   * **La demostración con gracia, de vez en cuando** (punto 294): una frase
   * en la entrada y otra en la despedida, nunca en las instrucciones, que son
   * las de arriba y no cambian. De usted, por la megafonía, con la gracia
   * amable de Canarias y sin ironía sobre la seguridad: el paisaje que puede
   * esperar, la tripulación que hasta se examina cada año —es verdad: ver
   * `docs/historias/fuentes.md`— y el cariño a quien vuela por primera vez.
   * Sale en uno de cada tres vuelos, y nunca dos seguidos: ver
   * `src/flight/demostracion-con-gracia.ts`.
   */
  "inicio.tripulacion.pasaje.demo.gracia.ventanilla.entrada":
    "Ya sé que por la ventanilla hay mejores vistas que nosotros, pero el paisaje no se va a ninguna parte: se lo prometo.",
  "inicio.tripulacion.pasaje.demo.gracia.ventanilla.despedida":
    "Y ahora sí, ya pueden volver a la ventanilla: el paisaje seguía ahí, como les prometí.",
  "inicio.tripulacion.pasaje.demo.gracia.examen.entrada":
    "Si ya se lo saben de memoria, repásenlo igual con nosotros: la tripulación lo repasa tanto que hasta tiene examen todos los años.",
  "inicio.tripulacion.pasaje.demo.gracia.examen.despedida":
    "Y a quien quiera repasarlo, la tarjeta del bolsillo se lo vuelve a contar, con dibujos y sin examen.",
  "inicio.tripulacion.pasaje.demo.gracia.primeraVez.entrada":
    "Hoy hay a bordo quien vuela por primera vez, así que se lo vamos a contar con todo el cariño del mundo. Y a los demás, también.",
  "inicio.tripulacion.pasaje.demo.gracia.primeraVez.despedida":
    "Y quien vuela hoy por primera vez ya sabe lo mismo que quien ha volado cien veces. ¡Buen viaje a todos!",
  /*
   * **La tripulante, en persona**: con el tú de Canarias, que es su habla, y
   * nada que diga si Ara es niño o niña. Lo de la persiana es la curiosidad
   * de siempre, `explica.persianas`, dicha a quien pregunta.
   */
  "inicio.tripulacion.pasaje.cerca.revision":
    "¡Hola! Déjame ver ese cinturón… ¡perfecto, así se lleva! Y la cortinilla, siempre subida para despegar.",
  "inicio.ara.pasaje.persiana": "¿Y por qué la persiana tiene que estar arriba para despegar?",
  /*
   * **El remolque** (ADR 0025): Ara se da cuenta de que van hacia atrás y la tripulante,
   * a su lado y de tú, le cuenta lo del tractor; y al acabar, el saludo de la persona de
   * tierra con el pasador en alto. Ver `flight/charlas-del-remolque.ts`.
   */
  "inicio.ara.pasaje.marchaAtras": "¡Eh, estamos yendo para atrás! ¿Quién nos empuja?",
  "inicio.tripulacion.pasaje.cerca.tractor":
    "Un tractor, enganchado a la rueda de delante. Desde la cabina no se ve lo que hay detrás, y para ir marcha atrás con los motores habría que soplar contra el edificio: él nos saca hasta la calle, y de ahí ya seguimos solos.",
  "inicio.ara.pasaje.saluda": "¡Ese señor nos saluda! ¿Y qué es la cinta roja que levanta?",
  "inicio.tripulacion.pasaje.cerca.pasador":
    "Es el pasador de la rueda de delante: mientras está puesto, la rueda la gira el tractor. Se lo enseña a los pilotos para que vean que ya lo quitó, y ahora sí nos podemos ir.",
  "inicio.tripulacion.pasaje.cerca.persiana":
    "Así vemos bien fuera si pasa algo. Y de noche apagamos las luces de la cabina, para que los ojos ya estén hechos a lo de fuera.",
  "inicio.ara.pasaje.tren": "¡Sonó un golpe abajo del avión! Son las ruedas, que se guardan para volar.",
  "inicio.ara.pasaje.plop": "¡Plop! Me hicieron plop los oídos, como en el ascensor de un edificio alto.",
  "inicio.ara.pasaje.giroAbajo": "¡Estamos girando! El avión se inclina, y mi ala apunta para abajo.",
  "inicio.ara.pasaje.giroArriba": "¡Estamos girando! El avión se inclina, y mi ala apunta para el cielo.",
  "inicio.ara.pasaje.bici": "Mamá dice que los aviones se inclinan para girar, como una bici en una curva.",
  "inicio.ara.pasaje.marArriba": "¡Me pego a la ventanilla para ver más! Entre las nubes, allá abajo, se ve el mar.",
  /*
   * Lo que sostiene un avión, contado de verdad (AGENTS.md, regla 4): el ala
   * inclinada empuja el aire hacia abajo y el aire la empuja hacia arriba. Y
   * Ara lo entiende con una pandorga, que se sostiene igual.
   */
  "inicio.ara.pasaje.preguntaAla": "¿Cómo puede volar un avión tan grande y tan pesado sin caerse?",
  "inicio.mama.pasaje.ala":
    "Señores pasajeros, para quienes vuelan hoy por primera vez: ¿cómo se sostiene en el aire un avión tan pesado? Las alas van un poquito inclinadas y empujan el aire hacia abajo, y el aire las empuja a ellas hacia arriba. Por eso hay que ir rápido.",
  "inicio.ara.pasaje.pandorga": "¡Como una pandorga! El viento la empuja para arriba, y sube y sube.",
  "inicio.ara.pasaje.preguntaAlto": "¿Qué tan alto y qué tan rápido estaremos volando ahora?",
  "inicio.mama.pasaje.altoRapido":
    "Y para quienes vuelan hoy por primera vez: ahora vamos más alto que la cumbre del Teide, y a más de quinientos kilómetros por hora, mucho más rápido que cualquier coche.",
  "inicio.ara.pasaje.altoRapido": "¡Más alto que el Teide! Con razón desde acá arriba las montañas parecen de juguete.",
  "inicio.tripulacion.pasaje.cerca.hola":
    "¡Hola otra vez! Aquí tienes agua y algo rico. Te vi mirando las nubes por la ventanilla: ¿es tu primer vuelo?",
  "inicio.ara.pasaje.deVerdad": "¡Sí, es mi primer vuelo! ¿Las nubes son de agua de verdad?",
  /*
   * Las nubes de cerca: las del mar de nubes son de gotitas de agua, y las de
   * muy arriba, de cristalitos de hielo (Atlas Internacional de Nubes de la
   * OMM); se ven blancas porque las gotitas desparraman todos los colores de
   * la luz del sol por igual (Met Office).
   */
  "inicio.tripulacion.pasaje.cerca.nubes1":
    "¡De verdad! Una nube son millones de gotitas de agua, tan chiquititas que no se ven una a una, y el aire las sostiene.",
  "inicio.tripulacion.pasaje.cerca.nubes2":
    "Y muy arriba, donde hace mucho frío, son cristalitos de hielo. Se ven blancas porque las gotitas desparraman toda la luz del sol.",
  "inicio.tripulacion.pasaje.cerca.nubes3":
    "Cuando las cruzamos, todo se ve blanco, el avión se mueve un poquito y a veces se moja la ventanilla. No pasa nada: el avión está hecho para eso.",
  "inicio.ara.pasaje.nubesSostiene": "¡Agua que el aire sostiene en el cielo! Ahora las miro de otra manera.",
  "inicio.tripulacion.pasaje.cerca.frio":
    "¿Sabes qué? Fuera, tan alto, hace un frío de congelador, bajo cero. Aquí dentro metemos aire de fuera y lo calentamos, para ir a gusto.",
  "inicio.ara.pasaje.frio": "¡Afuera hace frío de congelador, y acá adentro se está calentito!",
  "inicio.tripulacion.pasaje.cerca.motor1":
    "¿Ves el motor, ahí debajo del ala? Delante tiene un ventilador gigante que se traga muchísimo aire.",
  "inicio.tripulacion.pasaje.cerca.motor2":
    "Casi todo ese aire lo empuja el ventilador hacia atrás, por fuera del motor, y eso es lo que más empuja el avión. Un poco entra en el centro, se calienta con el combustible y hace girar el ventilador.",
  "inicio.ara.pasaje.secador": "¡Como un ventilador gigante que tira el aire para atrás!",
  "inicio.ara.pasaje.preguntaBajar": "¿Y cómo hace el avión para bajar? ¿Apagan los motores?",
  "inicio.mama.pasaje.bajando":
    "Señores pasajeros, para quienes vuelan hoy por primera vez: para bajar no apagamos los motores. Los dejamos suavecito, y el avión va bajando poco a poco, como por un tobogán muy largo.",
  "inicio.tripulacion.pasaje.cerca.islas1":
    "¿Sabes que las islas Canarias salieron del fondo del mar? Son volcanes que fueron creciendo, durante millones de años, hasta asomar.",
  "inicio.tripulacion.pasaje.cerca.islas2":
    "La Palma, adonde vamos, es de las más jovencitas, y tiene unas montañas altísimas.",
  "inicio.ara.pasaje.islas": "¡Islas que eran volcanes en el fondo del mar! Se lo voy a contar a todos.",
  /*
   * **El silbo, también en otras islas** (punto 288): lo que Ara pregunta
   * después de oír la historia del silbo gomero, y lo que contesta la
   * tripulante en persona. Que se silbó también en El Hierro, en Tenerife y
   * en Gran Canaria está documentado —la carta de la comunidad científica de
   * 2023 y Díaz Reyes, ULPGC, 2017—, y la UNESCO cuenta que en las demás
   * islas se fue perdiendo; donde se conserva y se enseña en la escuela es en
   * La Gomera. En La Palma solo es «muy probable», así que no se dice. Las
   * fuentes, en `docs/historias/fuentes.md`.
   */
  "inicio.ara.pasaje.silboOtras": "¿Y en las otras islas también hablan silbando, o solamente en La Gomera?",
  "inicio.tripulacion.pasaje.cerca.silbo":
    "¡No solo allí! También se silbaba en El Hierro, en Tenerife, de donde venimos, y en Gran Canaria. Pero donde más se conserva hoy es en La Gomera: allí se aprende en la escuela.",
  "inicio.tripulacion.pasaje.cerca.ruta":
    "¿Y cómo sabe el avión el camino? La comandante y el copiloto llevan el mapa en una pantalla, y hablan por radio con la torre de control.",
  "inicio.ara.pasaje.mapa": "¡Como el mapa del celular, pero para aviones! Y con la torre por radio.",
  /*
   * El PAPI, del Anexo 14 de la OACI: cuatro luces al lado de la pista; dos
   * blancas y dos rojas es la senda justa.
   */
  "inicio.tripulacion.pasaje.cerca.papi":
    "Al lado de la pista hay cuatro lucecitas. Si se ven dos blancas y dos rojas, el avión baja justo por su camino.",
  "inicio.ara.pasaje.papi": "¡Dos blancas y dos rojas! Las voy a buscar cuando vuele con mamá.",
  "inicio.ara.pasaje.sobreLaIsla": "¡Estamos pasando por arriba de la isla! Se ven las montañas y los barrancos.",
  "inicio.ara.pasaje.marQuieto": "Desde tan alto, el mar parece quietito. ¡Pero de cerca tiene olas!",
  "inicio.ara.pasaje.nubesCerca": "Cada vez estamos más bajo: ¡las nubes ya están cerquita!",
  "inicio.ara.pasaje.bano": "¿Y si tengo ganas de ir al baño? ¿Hay baño en el avión?",
  /*
   * Ya no suena (punto 293): con la luz encendida, ahora la tripulante le dice
   * a Ara que le acompaña cuando se apague, y arriba va de verdad. Se queda
   * para no renumerar el guion de la tripulación, que está grabado. Ver
   * `inicio.tripulacion.pasaje.cerca.banoLuz`.
   */
  "inicio.tripulacion.pasaje.cerca.bano":
    "¡Claro que hay! Pero ahora, con la luz del cinturón encendida, mejor esperamos a aterrizar.",
  /*
   * Los telescopios del Roque de los Muchachos, en lo alto de La Palma: el
   * Gran Telescopio Canarias, de 10,4 m, entre ellos (Ministerio de Ciencia,
   * ficha de la ICTS). Que el cielo de la isla lo protege una ley —la «Ley del
   * Cielo», 31/1988—, por verificar en el BOE.
   */
  "inicio.tripulacion.pasaje.cerca.estrellas":
    "¿Sabes qué hay arriba de todo en La Palma? Unos telescopios enormes para mirar las estrellas: el cielo de la isla es de los más limpios del mundo.",
  "inicio.ara.pasaje.estrellas": "¡Telescopios gigantes para mirar las estrellas! Quiero ver uno de cerca.",
  "inicio.ara.pasaje.islaCerca": "¡La isla ya está cerquita! Se ven las montañas, la costa y el mar.",
  "inicio.ara.pasaje.otraNube": "¡Otra vez adentro de una nube, todo blanco! Ahora ya sé que es agua.",
  "inicio.ara.pasaje.marAbajo": "¡Me pego a la ventanilla para ver más! Allá abajo está el mar, enorme y azul oscurito.",
  "inicio.tripulacion.pasaje.cerca.aterrizaje":
    "Ya vamos a aterrizar: cinturón bien abrochado, respaldo derecho y la cortinilla arriba. ¡Lo estás haciendo genial!",
  "inicio.ara.pasaje.flapsPorque": "Mamá me contó que así el ala sostiene al avión aunque vaya despacito.",
  "inicio.ara.pasaje.giroFinal": "¡Otra vuelta! Así el avión queda derechito, mirando a la pista.",
  "inicio.ara.pasaje.masDespacio": "Ahora el avión va más despacio, para prepararse a aterrizar. ¡Se nota!",
  "inicio.ara.pasaje.ruedas": "¡Otro ruido abajo! Ahora salen las ruedas, para aterrizar.",
  "inicio.ara.pasaje.miro": "Ahora me quedo mirando por la ventanilla hasta que toquemos la pista.",
  "inicio.ara.pasaje.cerquita": "¡El mar está cada vez más cerquita! Ya falta poquito para la pista.",
  "inicio.ara.pasaje.yaCasi": "¡Ya casi! Las ruedas están por tocar la pista.",
  "inicio.ara.pasaje.cinturonQuieto": "¡Todavía no me saco el cinturón! Hay que esperar a que se apague la luz.",
  "inicio.ara.pasaje.despacito": "Ahora vamos despacito por el suelo, como un auto, hasta nuestro lugar.",
  "inicio.ara.pasaje.repaso": "¡Qué lindo fue! Las nubes por dentro, el mar enorme y las islas con montañas.",
  "inicio.tripulacion.pasaje.cerca.adios":
    "¡Hasta pronto, y gracias por volar con nosotros! Ahora ya sabes un montón de cosas de los aviones.",
  /*
   * **Quién habla, para quien no ve la cara**, y lo que enseña cada dibujo de
   * la ventanita, para quien no lo ve. No se graban: son de la pantalla.
   */
  "inicio.modo.tripulante": "La tripulante de cabina, a tu lado",
  "inicio.dibujo.cinturon": "El cinturón: se abrocha hasta el clic, se ajusta y se suelta levantando la tapa.",
  "inicio.dibujo.salidas": "Las salidas del avión y las luces del pasillo que llevan hasta ellas.",
  "inicio.dibujo.mascara": "Las máscaras de oxígeno: primero se la pone quien es grande, y después ayuda.",
  "inicio.dibujo.chaleco": "El chaleco salvavidas, debajo del asiento: se infla fuera del avión.",
  "inicio.dibujo.tarjeta": "La tarjeta de seguridad, en el bolsillo del asiento de delante.",
  "inicio.dibujo.posicion": "La posición de seguridad: el cinturón ajustado, los pies en el suelo y la cabeza contra el asiento de delante.",
  "inicio.dibujo.modo-avion": "El teléfono en modo avión.",
  "inicio.dibujo.persiana": "La persiana subida para despegar: así se ve afuera.",
  "inicio.dibujo.nube": "Una nube de cerca: gotitas de agua abajo y cristalitos de hielo arriba.",
  "inicio.dibujo.ala": "El ala empuja el aire hacia abajo y el aire la empuja hacia arriba.",
  "inicio.dibujo.alto": "El avión, más alto que el Teide y más rápido que un auto.",
  "inicio.dibujo.motor": "El motor por dentro: el ventilador echa casi todo el aire para atrás.",
  "inicio.dibujo.frio": "Afuera, bajo cero; adentro, calentito.",
  "inicio.dibujo.islas": "Los volcanes que crecen desde el fondo del mar hasta ser islas.",
  "inicio.dibujo.ruta": "El camino del avión, de Tenerife a La Palma, y la torre por radio.",
  "inicio.dibujo.oido": "El oído: al bajar el aire empuja, y al tragar o bostezar se destapa.",
  "inicio.dibujo.papi": "Las cuatro luces al lado de la pista: dos blancas y dos rojas.",
  "inicio.dibujo.estrellas": "Los telescopios en lo alto de La Palma, mirando las estrellas.",
  "inicio.dibujo.meneo": "Dentro de la nube, el aire sube y baja, las alas se doblan un poco y el cinturón va puesto.",
  "inicio.dibujo.techo": "La base de las nubes, el avión justo debajo, lo que falta hasta el mar y lo lejos que se ve.",
  /*
   * **El kit de viaje** (punto 275 de la lista de Enrique): la tripulante se
   * lo trae a Ara en la bajada, que es el tramo largo, con dos juegos dentro,
   * y antes de aterrizar pide guardarlo. Lo suyo, con el tú de Canarias; lo de
   * Ara y lo de los juegos, de vos, que es Ara quien juega con quien va a su
   * lado. Lo que se dice de cada pieza es lo de verdad: el ala empuja el aire
   * hacia abajo y el aire la empuja hacia arriba (AGENTS.md, regla 4); la
   * deriva lleva el avión derecho como las plumas de una flecha y el timón
   * le mueve la nariz a los lados. Ver `src/flight/kit-de-viaje.ts` y el ADR
   * 0020.
   */
  "inicio.tripulacion.pasaje.cerca.kitAqui":
    "¡Mira lo que te traigo: tu kit de viaje, con dos juegos dentro! Siempre llevamos unos cuantos a bordo.",
  "inicio.tripulacion.pasaje.cerca.kitRato":
    "Volar es apasionante, pero los vuelos duran un ratito. Con esto, el rato hasta La Palma se te pasa volando.",
  "inicio.ara.pasaje.kitGracias": "¡Gracias! ¿Jugamos? Tocá la mochilita y elegimos uno de los juegos.",
  "inicio.ara.pasaje.kit.elegir":
    "Hay dos juegos: ser la torre del aeropuerto o armar aviones de verdad, pieza por pieza. ¿Cuál querés?",
  "inicio.ara.pasaje.kit.piezas.empezar": "¿Me ayudás a armar el avión? Agarrá cada pieza y llevala a su lugar.",
  "inicio.ara.pasaje.kit.piezas.ala": "¡El ala! Empuja el aire para abajo, y el aire la empuja para arriba: así nos sostiene.",
  "inicio.ara.pasaje.kit.piezas.motor":
    "¡El motor! Traga aire por adelante y lo echa para atrás con mucha fuerza: así el avión va para adelante.",
  "inicio.ara.pasaje.kit.piezas.cola":
    "¡La cola! Lleva al avión derechito, como las plumas de una flecha, y su timón le mueve la nariz a los costados.",
  "inicio.ara.pasaje.kit.piezas.ruedas":
    "¡Las ruedas! Son para correr por la pista y para aterrizar. Volando, se guardan adentro del avión.",
  "inicio.ara.pasaje.kit.piezas.ayuda": "¡Casi! Esa pieza va en otro lugar del avión: mirá el que brilla.",
  "inicio.ara.pasaje.kit.piezas.fin": "¡Armamos el avión entero! Con ala, motor, cola y ruedas, ya puede volar.",
  /*
   * **Armá tu avión** (puntos 289, 290 y 304): un avión de la flota por nivel.
   * Lo que se dice al despegar cada uno es lo que tiene de suyo, y es lo de
   * verdad: el estabilizador con su timón de profundidad sube y baja la nariz;
   * las luces de navegación, roja a la izquierda, verde a la derecha y blanca
   * atrás, y quien ve la roja y la verde a la vez tiene el otro avión de frente
   * (14 CFR 25.1385 y 25.1387); el biplano Ag Cat lleva rueda de cola; un
   * bimotor sigue volando con un motor; la cola en T saca el estabilizador de
   * la estela del ala y de las hélices; los motores colgados descargan el ala
   * y se alcanzan sin desmontar nada; y los trenes de muchas ruedas reparten
   * el peso sobre la pista. Ver `src/flight/kit-de-viaje.ts`.
   */
  "inicio.ara.pasaje.kit.avion.estabilizador":
    "¡El estabilizador! Es un ala más corta, atrás en la cola, y con su timón el avión sube o baja la nariz.",
  "inicio.ara.pasaje.kit.avion.luces":
    "Ahora las luces: la roja va en la punta del ala izquierda, la verde en la derecha y la blanca atrás.",
  "inicio.ara.pasaje.kit.avion.noche":
    "De noche, con las luces, otro avión sabe para dónde vamos: si ve la roja y la verde a la vez, es que vamos hacia él.",
  "inicio.ara.pasaje.kit.avion.biplano":
    "¡Un biplano! Tiene dos alas, una arriba y otra abajo, y su ruedita no va en la nariz: va en la cola.",
  "inicio.ara.pasaje.kit.avion.bimotor":
    "Este lleva un motor en cada ala. Si uno se apaga, el otro sigue empujando y el avión puede seguir volando.",
  "inicio.ara.pasaje.kit.avion.colaEnT":
    "¡La cola en T! El estabilizador va arriba de todo, lejos del aire revuelto del ala y de las hélices.",
  "inicio.ara.pasaje.kit.avion.reactor":
    "¡Como el nuestro! Los motores cuelgan debajo del ala: su peso ayuda a que el ala no se doble tanto, y se llega fácil para cuidarlos.",
  "inicio.ara.pasaje.kit.avion.bimotorAlaAlta":
    "¡Ala arriba y un motor en cada ala! Sus ruedas no se guardan nunca, y baja en pistas cortitas de tierra y de pasto.",
  "inicio.ara.pasaje.kit.avion.bimotorAncho":
    "¡Tan grande y con dos motores nomás! Son enormes, y con dos solos este avión cruza el océano.",
  "inicio.ara.pasaje.kit.avion.cuatrimotor":
    "¡Cuatro motores y un montón de ruedas! Tantas ruedas reparten el peso, para no romper la pista.",
  "inicio.tripulacion.pasaje.cerca.kitGuardar":
    "Ahora guarda el kit en el bolsillo del asiento, que vamos a aterrizar: todo bien recogido.",
  /*
   * **Lo que se ve, cuando pasa** (18-10-2026, puntos 280, 282 y 295 de la
   * lista de Enrique). Todo comprobado, y nada que diga si Ara es niño o niña.
   *
   * - **Dentro de la nube, el meneo**: el aire de dentro de la nube sube y
   *   baja, y las alas están hechas para doblarse un poco, así que se mueven;
   *   por eso se lleva el cinturón. Lo cuenta la comandante con calma, para
   *   todo el pasaje: de los baches y del cinturón se habla también subiendo.
   * - **El Teide, presentado** la primera vez que se nombra: un volcán, la
   *   montaña más alta de España, de unos 3.715 m (MITECO, Parque Nacional
   *   del Teide; ver `docs/historias/fuentes.md`).
   * - **Por debajo de las nubes**: su parte de abajo es la base, y cuando
   *   tapan más de medio cielo se llama techo —la definición de la OACI—; los
   *   números van solo cuando son los de hoy, y la visibilidad se mide en
   *   kilómetros. Lo cuenta la tripulante, en persona y con el tú de
   *   Canarias: la comandante, por debajo de los diez mil pies, solo habla
   *   del vuelo.
   */
  "inicio.ara.pasaje.meneo": "¡Uy, el avión se mueve un poquito! Y el ala sube y baja, como si saludara.",
  "inicio.mama.pasaje.meneo":
    "Señores pasajeros, les habla la comandante. Lo que notan es el aire de dentro de la nube, que sube y baja: es normal. Las alas están hechas para doblarse un poco, y por eso se mueven. Y por eso llevamos el cinturón abrochado.",
  "inicio.ara.pasaje.meneoBien": "¡Entonces es normal que se mueva! Y yo llevo el cinturón puesto, bien ajustado.",
  "inicio.mama.pasaje.teide":
    "Señores pasajeros, para quienes no lo conozcan: el Teide es el volcán de Tenerife, y con sus tres mil setecientos quince metros es la montaña más alta de España.",
  "inicio.ara.pasaje.bajoLasNubes":
    "¡Salimos por abajo de las nubes! Ahora las tenemos arriba, como un techo, y abajo se ve lejísimos.",
  "inicio.tripulacion.pasaje.cerca.techo":
    "¿Ves? La parte de abajo de las nubes se llama base. Y cuando tapan más de medio cielo, los pilotos la llaman techo.",
  "inicio.tripulacion.pasaje.cerca.techoHoy":
    "Hoy la base está a unos cinco mil pies, mil quinientos metros. Vamos justo debajo, así que hasta el mar nos falta más o menos eso.",
  "inicio.tripulacion.pasaje.cerca.visibilidad":
    "Por debajo se ve lejísimos, más de diez kilómetros: eso es la visibilidad. Para aterrizar, los pilotos tienen que ver la pista a tiempo.",
  "inicio.ara.pasaje.techo":
    "Mamá me enseñó que la parte de abajo de las nubes se llama base, ¡y que para aterrizar hay que ver la pista a tiempo!",
  "inicio.ara.pasaje.marDeNubes":
    "¡Mirá para abajo: nubes y más nubes, como un mar de algodón! Por eso le dicen mar de nubes.",
  "inicio.ara.pasaje.sigueLaNube":
    "Seguimos adentro de la nube y el avión se mueve un poquito. ¡Pero ya sé que es normal, y tengo el cinturón puesto!",
  /*
   * **La siesta de Ara** (punto 304): arriba y sin nada que contar, Ara
   * bosteza con el ruidito de los motores y se duerme un ratito; al despertar,
   * el mapa de la ruta de la ventanita enseña que el avión siguió su camino.
   * Y para bajar despierta a Ara la tripulante, por lo que es: el cinturón, y
   * que durmiendo se traga mucho menos saliva, y al bajar la presión de la
   * cabina empuja los oídos. Es el consejo de los médicos: no dormirse para
   * despegar ni para aterrizar (Mayo Clinic, «Airplane ear»). Lo de Ara, de
   * vos; lo de la tripulante, con el tú de Canarias. Nada que diga si Ara es
   * niño o niña.
   */
  "inicio.ara.pasaje.dormirse": "¡Aaah, qué sueño me da el ruidito del motor! Voy a cerrar los ojos un ratito.",
  "inicio.tripulacion.pasaje.cerca.despertar":
    "Despierta, que vamos a empezar a bajar: el cinturón bien puesto. Durmiendo se traga menos saliva, y al bajar los oídos lo notan.",
  "inicio.ara.pasaje.despertarse": "¡Uy, me dormí un ratito! Y mientras tanto, el avión siguió volando por su camino.",
  // Para quien no ve la pantalla: no se graba.
  "inicio.siesta": "Ara duerme un ratito y sueña, mientras el avión sigue su camino.",
  /*
   * **Lo que se oye cambiar, contado** (puntos 284 y 297). Los motores de un
   * reactor suenan distinto en cada tramo, y es de lo que más asusta a quien
   * vuela por primera vez: el gas de subida a los mil quinientos pies, el
   * ralentí al empezar a bajar y el empuje que sube con el tren y los flaps
   * fuera. Ara lo nota cuando pasa, y lo explica quien puede: la comandante
   * por la megafonía, pasados los diez mil pies o ya en tierra. Y el plop de
   * los oídos al subir, por la tripulante en persona cuando llega con el
   * servicio: la presión de la cabina
   * baja, el aire de dentro del oído sale, y tragar o bostezar ayuda a
   * igualarla; al bajar es al revés, el aire tiene que entrar. Ver
   * `src/flight/inicio-pasaje.ts`. Lo de Ara, de vos; lo de la tripulante, con
   * el tú de Canarias; la megafonía, de usted. Nada que diga si Ara es niño o
   * niña.
   */
  "inicio.ara.pasaje.menosGas": "¡Escuchá! Ahora los motores suenan más bajito, y seguimos subiendo igual.",
  "inicio.mama.pasaje.menosGas":
    "Para quienes vuelan hoy por primera vez: al poco de despegar quitamos un poco de gas, y los motores sonaron más bajito. Para subir no hace falta tanta fuerza como para despegar.",
  "inicio.tripulacion.pasaje.cerca.plop1":
    "Y al subir, ¿te hicieron plop los oídos? Es normal: la presión del aire de la cabina baja, y el aire que tienes dentro del oído sale.",
  "inicio.tripulacion.pasaje.cerca.plop2":
    "Eso es el plop. Si lo notas, traga saliva o bosteza: así la presión de dentro del oído se iguala con la de la cabina.",
  "inicio.ara.pasaje.ralenti": "¡Los motores suenan todavía más bajito! ¿Será que ya empezamos a bajar?",
  "inicio.ara.pasaje.oidosAlReves": "¡Ahora se me tapan un poco los oídos! Es al revés que al subir: el aire tiene que entrar.",
  "inicio.ara.pasaje.masGas": "¡Ahora los motores suenan más fuerte! ¿Para qué, si ya vamos a aterrizar?",
  "inicio.mama.pasaje.masGas":
    "Y un poco antes de tocar, los motores sonaron más fuerte: con las ruedas y los flaps fuera, el avión frena mucho, y hace falta más fuerza para no perder velocidad.",
  /*
   * **La vuelta en la pista de La Palma** (punto 300): Ara lo nota cuando el
   * avión gira en la punta, y la comandante lo explica en cuanto deja la
   * pista libre. Las salidas de La Palma están todas en la mitad sur, y por
   * delante de la C ya no hay ninguna; en la punta, el ensanche de viraje; y
   * para ir por la pista al revés hace falta permiso de la torre, que con la
   * pista ocupada no puede aterrizar nadie. AIP España, AD 2-GCLA: ver
   * `docs/historias/fuentes.md`.
   */
  "inicio.ara.pasaje.vueltaEnPista": "¡Estamos dando la vuelta en la pista! Volvemos por el mismo camino.",
  /*
   * **Los aerofrenos al tocar** (punto 296), contados por Ara en el primer rato
   * tranquilo rodando. Lo mismo que dice la instructora en los vuelos de
   * pilotar —`vuelo.salenLosFrenosDeTierra`—: el ala deja de sostener el avión
   * y las ruedas frenan.
   */
  "inicio.ara.pasaje.golpecito":
    "¿Notaste el golpecito al tocar? Es a propósito: así las ruedas agarran bien y el avión no se pasa de largo.",
  "inicio.ara.pasaje.aerofrenos":
    "¿Viste el ala cuando tocamos el suelo? Se le levantaron unas tapas por arriba: son los aerofrenos.",
  "inicio.ara.pasaje.aerofrenosPorque":
    "Mamá me contó que así el ala deja de sostener al avión: el avión se queda pegado al suelo y las ruedas frenan bien.",
  "inicio.mama.pasaje.vueltaEnPista":
    "Señores pasajeros: dimos la vuelta en la pista porque las salidas hacia la terminal nos quedaron atrás, y más adelante no hay ninguna. Al final de la pista hay un ensanche para dar la vuelta.",
  "inicio.mama.pasaje.permisoDeVuelta":
    "Para ir por la pista al revés hace falta permiso de la torre de control: mientras vamos por ella, nadie más puede aterrizar ni despegar.",
  /*
   * **Los que se levantan antes de tiempo, y lo que es la tripulación**
   * (punto 303). Parados en el puesto, alrededor se oyen hebillas y gente
   * levantándose con la luz todavía encendida; Ara lo oye y sigue en su
   * asiento —«todavía no», que ya estaba—, y se suelta con el *ding*. La
   * tripulante, ya de pie, se lo agradece y cuenta por qué: el avión podía
   * frenar de golpe y lo de arriba se pudo mover. Y su cara seria: está
   * trabajando, que lo suyo es la seguridad. Sin regañar a nadie.
   *
   * Y lo que sabe hacer, en la bajada: primeros auxilios y RCP con el
   * desfibrilador de a bordo, fuego y humo, evacuar el avión en noventa
   * segundos y los chalecos en el agua —Reglamento (UE) 1178/2011, Parte CC;
   * CS 25.803; ver `docs/historias/fuentes.md`—. Contado como lo que sabe
   * hacer, no como algo que vaya a pasar. La tripulante, con el tú de
   * Canarias y sin decir nada que diga si Ara es niño o niña.
   */
  "inicio.ara.pasaje.seLevantan": "¡Escuchá! Hay gente que ya se suelta el cinturón y se levanta.",
  "inicio.ara.pasaje.luzApagada": "¡Se apagó la luz del cinturón! Ahora sí me lo saco: ¡clic!",
  "inicio.tripulacion.pasaje.cerca.gracias":
    "¡Gracias por esperar con el cinturón hasta que se apagó la luz! Mientras el avión se mueve, todavía puede frenar de golpe.",
  "inicio.tripulacion.pasaje.cerca.maleteros":
    "Y al abrir los compartimentos de arriba hay que tener cuidado: las maletas se pudieron mover en el vuelo, y se pueden caer.",
  "inicio.tripulacion.pasaje.cerca.seria":
    "¿Y sabes por qué al aterrizar ponemos cara seria? Porque estamos trabajando, y lo primero es la seguridad. Yo también voy con el cinturón puesto hasta que el avión para: por eso lo recordamos por el altavoz.",
  "inicio.tripulacion.pasaje.cerca.oficio1":
    "¿Sabes qué? Lo más importante de mi trabajo no es traer agua: es la seguridad. Sé cuidar a alguien que se pone malo, y hasta ayudar a su corazón con el desfibrilador que llevamos a bordo.",
  "inicio.tripulacion.pasaje.cerca.oficio2":
    "Y sé apagar un fuego con la capucha para el humo puesta, sacar a todo el mundo del avión en noventa segundos y usar los chalecos en el agua. Lo practicamos todos los años.",
  "inicio.ara.pasaje.uniforme": "¡Entonces tu uniforme no es para servir: es para cuidarnos a todos!",
  /*
   * **El baño de Ara** (punto 293): la luz manda, y cuando se apaga, se puede.
   * Antes de subir, en el embarque; la pregunta, rodando, con la luz encendida
   * —`inicio.ara.pasaje.bano`, más arriba—; el viaje, arriba, con la luz
   * apagada, y bajando, que fue a tiempo; y si no hubo rato, esperar sin
   * drama. Al final del bloque, que lo grabado no se renumera. Ver
   * `puedeIrAlBano` en `flight/inicio-pasaje.ts`.
   */
  "inicio.ara.pasaje.banoAntes": "Antes de subir fui al baño: mamá dice que en los vuelos cortos casi no da tiempo.",
  "inicio.tripulacion.pasaje.cerca.banoLuz":
    "¡Claro que hay! Pero con la luz del cinturón encendida no se levanta nadie. Cuando se apague, te acompaño.",
  "inicio.tripulacion.pasaje.cerca.banoAhora":
    "Ya se apagó la luz del cinturón: ahora sí se puede ir al baño. ¡Vamos, te acompaño!",
  "inicio.ara.pasaje.banoVuelta": "¡Ya volví del baño! Y me abroché otra vez el cinturón, como dijo mamá.",
  "inicio.tripulacion.pasaje.cerca.banoATiempo":
    "¿Ves? Fuiste justo a tiempo: ahora, con la luz encendida, ya no se levanta nadie hasta aterrizar.",
  "inicio.ara.pasaje.banoEspero": "Con la luz del cinturón encendida, espero a que aterricemos. ¡Ya falta poquito!",
  /*
   * **Lo que se pregunta después de la demostración** (puntos 312 y 313), en
   * la revisión de cinturones, que es cuando la tripulante está al lado de
   * Ara: que las máscaras y el chaleco son por si acaso —no se llevan
   * puestas—, y que muchos aviones llevan salidas sobre el ala, pero este no: las suyas son las puertas.
   * Y el viento de hoy, que la comandante cuenta rodando: con el alisio del
   * nordeste, la 12 es la que lo tiene por delante.
   */
  "inicio.ara.pasaje.mascaraAhora": "¿Hay que ponerse la máscara ahora?",
  "inicio.tripulacion.pasaje.cerca.mascaraAhora":
    "No, no: solo caen si el aire de dentro del avión se escapara, y eso pasa poquísimas veces. Si no caen, no hacen falta. Te lo explicamos por si acaso, como el chaleco: ese solo se usa si el avión se posara en el agua.",
  "inicio.ara.pasaje.salidaAla": "¿Y por la ventanilla no se sale, sobre el ala?",
  "inicio.tripulacion.pasaje.cerca.salidaAla":
    "En muchos aviones, sí: tienen ventanillas de salida sobre el ala, con su letrero encima. En este, las salidas son las puertas.",
  "inicio.mama.pasaje.viento":
    "Hoy el viento viene del noreste, y los aviones despegan, siempre que pueden, con el viento por delante: así suben antes. Por eso salimos hacia el este, y luego damos la vuelta hacia La Palma.",
  /*
   * **Luz verde**, el tercer juego del kit (punto 304): quien juega es la
   * torre de La Palma. Las señales son las de SERA (Reglamento UE 923/2012,
   * apéndice 1, 3) y el Anexo 2 de la OACI, y el avión contesta como de verdad:
   * de día alabeando, salvo en base y en final; de noche, con los faros. Lo
   * primero que se dice es que la lámpara es el plan B: lo normal es la radio.
   * Y el «al aire» se celebra con la frase de la canción, «irse al aire también
   * es saber volar». Ver `src/flight/luz-verde.ts`.
   */
  "inicio.ara.pasaje.kit.luz.radio":
    "Los aviones hablan con la torre por radio. Si a uno se le rompe, la torre le habla con una linterna de colores.",
  "inicio.ara.pasaje.kit.luz.empezar":
    "Ahora la torre sos vos: tocá el avión sin radio y dale luz verde para aterrizar, o roja para que espere.",
  "inicio.ara.pasaje.kit.luz.alas": "¡Movió las alas! Así contesta el avión que vio la luz.",
  "inicio.ara.pasaje.kit.luz.sinAlas": "En la base y en la final no mueve las alas: ahí tiene que ir derechito a la pista.",
  "inicio.ara.pasaje.kit.luz.roja": "¡Luz roja! Da otra vuelta y espera su turno: esperar también es volar bien.",
  "inicio.ara.pasaje.kit.luz.alAire":
    "La pista estaba ocupada y se fue al aire solo. ¡Bien! Irse al aire también es saber volar.",
  "inicio.ara.pasaje.kit.luz.conRadio": "Ese tiene la radio bien: habla con la torre y aterriza sin linterna. Eso es lo normal.",
  "inicio.ara.pasaje.kit.luz.fin": "¡Aterrizaron todos! Con la linterna de colores, como en una torre de verdad.",
  "inicio.ara.pasaje.kit.luz.destellosRojos":
    "Hay un camión revisando la pista. Con la roja que parpadea, el avión sabe que no puede aterrizar.",
  "inicio.ara.pasaje.kit.luz.destellosVerdes":
    "Ya se fue el camión. Con la verde que parpadea, el avión sabe que puede volver para aterrizar.",
  "inicio.ara.pasaje.kit.luz.noche":
    "De noche no se ven las alas: el avión contesta apagando y encendiendo dos veces los faros.",
  /*
   * **Lo que se reconoce al llegar a La Palma** (punto 314): la ladera de
   * Villa de Mazo, por la ventanilla de Ara en la final de la 36, y su nombre
   * dicho por la comandante con la pista ya libre. Se nombran sitios, no
   * negocios. Ver la charla `mazo` en `flight/inicio-pasaje.ts`.
   *
   * Los caminitos, desde que las teselas se leen con filtro anisótropo: antes
   * la ladera, vista casi rasante, se emborronaba en una mancha y no se
   * decían. Son los de la ortofoto del PNOA. Ver `ANISOTROPIA` en
   * `world/teselas-de-ortofoto.ts`.
   */
  "inicio.ara.pasaje.mazo": "¡Ya se ven las fincas y las casitas, ahí en la ladera del monte!",
  "inicio.ara.pasaje.mazoCaminos": "¡Y se ven los caminitos que suben entre las fincas!",
  "inicio.ara.pasaje.mazoBici": "Seguro que por ahí sube gente caminando, y en bici.",
  "inicio.mama.pasaje.mazo":
    "Señores pasajeros: ese pueblo de la ladera que vieron por la izquierda al llegar es Villa de Mazo.",
  /*
   * **Por qué ponen música al bajar**: para que el rato sea tranquilo y
   * calmar los nervios, y muchas compañías eligen música de su tierra. Que
   * tape ruidos no lo dice ninguna fuente, y no se dice. Ver
   * `docs/historias/fuentes.md`.
   */
  "inicio.ara.pasaje.musica": "¡Están poniendo música! ¿Por qué ponen música cuando bajamos?",
  "inicio.tripulacion.pasaje.cerca.musica":
    "Para que el ratito de bajar sea un rato de calma, sin nervios. Y muchas compañías ponen música de su tierra: esta es de Canarias.",
  /*
   * **La ventanilla viva** (19-10-2026): se toca lo que se ve por la
   * ventanilla y te lo cuentan. Ara invita una vez y dice lo suyo de lo que
   * toca; lo demás —el Teide, la isla, Mazo, el mar de nubes, el ala— son sus
   * frases de siempre, y la tripulante cuenta las suyas. Ver
   * `flight/lo-que-se-toca.ts`. Que en La Gomera se habla silbando es el
   * silbo gomero, el de la historia de la comandante.
   */
  "inicio.ara.pasaje.toque.invita": "¡Mirá por la ventanilla! Si tocás algo con el dedo, te cuento lo que es.",
  "inicio.ara.pasaje.adelantar":
    "¿Se te hace largo? Tocá las dos flechitas, al lado de la pausa, y el viaje pasa rapidito. Cuando haya algo para ver, se para solo.",
  "inicio.ara.pasaje.toque.motor": "¡Ese es el motor! Por adelante se traga el aire, y por atrás lo tira con fuerza.",
  "inicio.ara.pasaje.toque.gomera": "¡Esa isla redondita es La Gomera! Mamá dice que ahí se puede hablar silbando.",
  "inicio.ara.pasaje.toque.mar": "¡Todo eso de abajo es el mar! Y entre isla e isla hay muchísima agua.",
  // El cuaderno de viaje: lo que es de la pantalla y no se graba, para quien no ve los dibujos.
  "inicio.viaje.titulo": "Lo que viste por la ventanilla",
  "inicio.viaje.sello.motor": "El motor",
  "inicio.viaje.sello.ala": "El ala y sus flaps",
  "inicio.viaje.sello.nubes": "El mar de nubes",
  "inicio.viaje.sello.teide": "El Teide",
  "inicio.viaje.sello.gomera": "La Gomera",
  "inicio.viaje.sello.palma": "La Palma",
  "inicio.viaje.sello.ruedas": "Las ruedas",
  "inicio.viaje.sello.mazo": "Villa de Mazo",
  // Lo que es de la pantalla y no se graba: para quien no ve los dibujos.
  "inicio.kit.nombre": "Kit de viaje",
  "inicio.kit.abrir": "Abrir el kit de viaje",
  "inicio.kit.cerrar": "Guardar el kit",
  "inicio.kit.elegir": "Volver a los juegos",
  "inicio.kit.avion": "Armá tu avión",
  "inicio.kit.pieza.ala": "El ala",
  "inicio.kit.pieza.alaArriba": "El ala de arriba",
  "inicio.kit.pieza.alaAbajo": "El ala de abajo",
  "inicio.kit.pieza.motor": "El motor",
  "inicio.kit.pieza.cola": "La cola",
  "inicio.kit.pieza.estabilizador": "El estabilizador",
  "inicio.kit.pieza.deriva": "La deriva",
  "inicio.kit.pieza.trenPrincipal": "Las ruedas grandes",
  "inicio.kit.pieza.trenMorro": "La rueda de la nariz",
  "inicio.kit.pieza.trenCola": "La ruedita de la cola",
  "inicio.kit.pieza.roja": "La luz roja",
  "inicio.kit.pieza.verde": "La luz verde",
  "inicio.kit.pieza.blanca": "La luz blanca",
  "inicio.kit.pieza.otraBlanca": "La otra luz blanca",
  "inicio.kit.pausa": "Habla la megafonía: escuchá",
  /*
   * **La consola de la pantalla del asiento**: nadie tiene que leer esto, va en los
   * dibujos; es para el lector de pantalla. Ver `src/ui/consola-del-asiento.ts`.
   */
  "consola.abrir": "Mirar mi pantalla",
  "consola.nombre": "La pantalla de mi asiento",
  "consola.ventanilla": "Volver a la ventanilla",
  "consola.pestana.mapa": "El mapa",
  "consola.pestana.juegos": "Los juegos",
  "consola.pestana.cuentos": "Los cuentos",
  "consola.pestana.cuaderno": "Mi cuaderno",
  "consola.modo.mapa": "El camino entero",
  "consola.modo.cerca": "Lo que tenemos debajo",
  "consola.modo.pelota": "La Tierra, como una pelota",
  "consola.modo.relojes": "Los relojes de Madrid y Asunción",
  "consola.modo.datos": "Los datos del vuelo",
  "consola.cuentos.atras": "Volver a los cuentos",
  "inicio.tripulacion.pasaje.cerca.largo.consolaBoton":
    "Y ese botón es la pantalla de tu asiento: con un toque se enciende, y con otro volvemos a la ventanilla.",
  "inicio.ara.pasaje.largo.consolaAbre": "¡Mirá todo lo que tiene! El mapa, los juegos, los cuentos y mi cuaderno.",
  "inicio.tripulacion.pasaje.cerca.largo.consolaRecoge":
    "Ya vamos bajando: guardamos la pantalla y a la ventanilla, que la llegada no hay que perdérsela.",
  /*
   * **La Cruz del Sur**, el juego de la consola. Lo que dice Ara se graba; lo de abajo no
   * se oye: los nombres de las estrellas, que solo lee Taguato Ruvicha, y lo que es para
   * el lector de pantalla. Ver `src/flight/cruz-del-sur.ts`.
   */
  "inicio.ara.pasaje.kit.elegirConLaCruz":
    "Hay tres juegos: ser la torre, armar aviones o encender la Cruz del Sur. ¿Cuál querés?",
  "inicio.ara.pasaje.kit.cruz.explica": "Este cielo no es el de la ventanilla: es el de Asunción, adonde vamos.",
  "inicio.ara.pasaje.kit.cruz.empezar": "Cuatro estrellas hacen una cruz. ¡Tocalas, en el orden que quieras!",
  "inicio.ara.pasaje.kit.cruz.punteros": "Esas dos del Centauro son los punteros: señalan a la Cruz. ¡Tocalas también!",
  "inicio.ara.pasaje.kit.cruz.encendida": "¡Se encendió! Esa es la Cruz del Sur, en el cielo de Asunción.",
  "inicio.ara.pasaje.kit.cruz.sur": "Alargá su brazo largo cuatro veces y media y bajá derecho hasta el horizonte: ahí está el sur.",
  "inicio.ara.pasaje.kit.cruz.navegantes":
    "Los navegantes la usaban para orientarse de noche. Y está en la bandera de Brasil, el país que cruzamos para llegar.",
  "inicio.kit.cruz": "La Cruz del Sur: tocá sus estrellas",
  "inicio.kit.cruz.dondeEs": "Este es el cielo de Asunción, adonde vamos",
  "inicio.kit.cruz.sur": "El sur",
  "inicio.kit.cruz.letraDelSur": "S",
  "inicio.kit.cruz.estrella.gacrux": "Gácrux",
  "inicio.kit.cruz.estrella.acrux": "Ácrux",
  "inicio.kit.cruz.estrella.mimosa": "Mimosa",
  "inicio.kit.cruz.estrella.delta": "Delta Crucis",
  "inicio.kit.cruz.estrella.alfa": "Alfa Centauri",
  "inicio.kit.cruz.estrella.beta": "Beta Centauri",
  "inicio.kit.luz": "Luz verde: la torre sos vos",
  "inicio.kit.luz.verde": "Luz verde fija: puede aterrizar",
  "inicio.kit.luz.roja": "Luz roja fija: que dé otra vuelta",
  "inicio.kit.luz.verde-destellos": "Destellos verdes: que vuelva para aterrizar",
  "inicio.kit.luz.roja-destellos": "Destellos rojos: que no aterrice",
  "inicio.kit.luz.conRadio": "Avión con la radio bien",
  "inicio.kit.luz.sinRadio": "Avión con la radio rota: pide luz",
  /*
   * ── **El tercer capítulo del vuelo largo: «Amanecer y llegada a Asunción»** ─
   *
   * Ara despierta sobre Brasil y llega a casa. Idaira atiende de tú, que es de
   * Canarias; Derlis, de vos, que es de acá: los dos en persona, sin altavoz, y la
   * tripulación se nota como lo que es, que se ocupa de la seguridad. Las fuentes,
   * en el ADR 0023: lo del agua y el desfase es de la OMS, *International Travel and
   * Health*, cap. 2 (el avión no deshidrata y la melatonina no se recomienda), y lo
   * del huso, de la Ley 7354/2024 del Paraguay. Ver
   * `src/flight/guion-llegada-a-asuncion.ts`.
   */
  "inicio.ara.pasaje.largo.meDormi": "¡Me dormí toda la noche! ¿Dónde estamos ahora?",
  "inicio.tripulacion.pasaje.cerca.largo.mapa":
    "Míralo en tu pantalla: ese avioncito somos nosotros. La raya seguida es lo que ya volamos, y los puntitos, lo que nos falta.",
  "inicio.ara.pasaje.largo.mapa": "¡Cruzamos todo el mar mientras yo dormía!",
  "inicio.tripulacion.pasaje.derlis.desayuno":
    "Buen día. Acá tenés tu desayuno: chipa de casa, calentita, y fruta. El cinturón, puesto mientras comés: en el asiento, siempre.",
  "inicio.ara.pasaje.largo.chipa": "¡Chipa de casa! Y cómo huele, todavía calentita.",
  "inicio.ara.pasaje.largo.nariz": "Se me secó la nariz, y me pican un poco los ojos.",
  "inicio.tripulacion.pasaje.derlis.agua":
    "Es el aire de arriba, que es muy seco. No pasa nada: un vasito de agua cuando tengas sed, y listo.",
  "inicio.ara.pasaje.largo.huso": "En Madrid ya son las diez. ¿Por qué acá es tan temprano?",
  "inicio.tripulacion.pasaje.cerca.largo.huso":
    "Porque la Tierra gira, ¿ves? El sol llega antes a Madrid y después a Asunción, y cada sitio pone el reloj con su sol.",
  "inicio.tripulacion.pasaje.cerca.largo.husoInvierno":
    "Hoy son cuatro horas de diferencia. En verano de Europa son cinco, porque España cambia la hora y Paraguay ya no.",
  "inicio.tripulacion.pasaje.cerca.largo.husoVerano":
    "Hoy son cinco horas de diferencia. En invierno de Europa son cuatro, porque España cambia la hora y Paraguay ya no.",
  "inicio.tripulacion.pasaje.cerca.largo.ecuador1":
    "Y mientras dormías cruzamos el ecuador: la raya que parte la Tierra en dos, como la cintura de una pelota.",
  "inicio.ara.pasaje.largo.ecuador": "¿Y cómo son las cosas del otro lado de la raya?",
  "inicio.tripulacion.pasaje.cerca.largo.ecuador2":
    "Las estaciones van al revés: cuando en Madrid es invierno, aquí es verano. Y en el cielo de noche se esconde la Polar y aparece la Cruz del Sur.",
  "inicio.tripulacion.pasaje.derlis.piernas":
    "Y después de tantas horas, mové los pies y las piernas sin levantarte: la punta arriba, la punta abajo, y unas vueltas con el tobillo.",
  "inicio.tripulacion.pasaje.derlis.desfase":
    "Tu cuerpo también tiene un reloj, y todavía anda con la hora de Madrid. Hoy salí al sol de la mañana, comé y dormí a la hora de acá, y en unos días se pone en hora.",
  /*
   * El relevo de antes de bajar, con la lámina de la litera (#95, H208). Lo cuenta Idaira,
   * de tú: desde el asiento la cabina de mando no se ve. El repaso es el de la EASA (GM3
   * ORO.GEN.110(f)) y el traspaso, las palabras de cualquier cabina, en inglés como los
   * rótulos. Lo del sueño, contado y sin nadie que se equivoque: es el porqué de la ley.
   */
  "inicio.ara.pasaje.largo.relevoPregunta": "¿Y mamá durmió?",
  "inicio.tripulacion.pasaje.cerca.largo.relevoVolvio": "Sí, arriba. Ya volvió a su asiento para aterrizar.",
  "inicio.tripulacion.pasaje.cerca.largo.relevoRepaso":
    "El otro piloto le contó la altura, el rumbo, el combustible y el tiempo en Asunción.",
  "inicio.tripulacion.pasaje.cerca.largo.relevoMandos": "Le pasó los mandos: «You have control». Y ella: «I have control».",
  "inicio.tripulacion.pasaje.cerca.largo.relevoPorque":
    "Se turnan porque con sueño se piensa más despacio. Y una ley lo pide.",
  "inicio.ara.pasaje.largo.deDia": "¡Ya es de día! Mirá toda esa luz allá afuera.",
  "inicio.ara.pasaje.largo.amanece": "¡Mirá por la ventanilla: está saliendo el sol!",
  "inicio.ara.pasaje.largo.deNoche": "Afuera todavía es de noche, y yo ya desayuné.",
  /*
   * La bajada, unos cuarenta minutos antes de tocar y antes de empezar a bajar de
   * verdad: se monta como la de siempre, con los minutos, el cielo y los grados ya
   * grabados. Solo son nuevas esta frase y la hora. Ver
   * `anuncioDeLaBajadaDelVueloLargo`.
   */
  "comandante.largo.bajada":
    "Señores pasajeros, les habla nuevamente la comandante. En unos minutos empezamos a bajar.",
  "comandante.largo.hora.0545": "En Asunción son las cinco y cuarenta y cinco de la mañana.",
  "comandante.largo.hora.0645": "En Asunción son las seis y cuarenta y cinco de la mañana.",
  "inicio.tripulacion.pasaje.cerca.largo.oidos":
    "Traga, bosteza o mastica algo, y verás cómo se destapan. Por eso te desperté antes de bajar.",
  "inicio.ara.pasaje.largo.rio": "¡Mirá, el río Paraguay! Qué grande, y cuántas curvas que da.",
  "inicio.ara.pasaje.largo.chaco": "Y del otro lado del río, todo plano hasta lejos: ese es el Chaco.",
  "inicio.ara.pasaje.largo.asuncion": "¡Ahí está Asunción, con su bahía! Ya casi llegamos.",
  "inicio.ara.pasaje.largo.asuncionNoche": "¡Mirá las luces de Asunción! Ya casi llegamos.",
  "comandante.largo.llegada.verano": "Aquí son las seis y veinticinco de la mañana. Que tengan un muy lindo día.",
  "comandante.largo.llegada.invierno": "Aquí son las siete y media de la mañana. Que tengan un muy lindo día.",
  "inicio.ara.pasaje.largo.llegamos": "¡Llegamos a Asunción! Crucé el océano entero.",
  /*
   * ── **El primer capítulo del vuelo largo: «La noche de Madrid»** ──────────
   *
   * El embarque, la bienvenida de la comandante con sus dos láminas, las ocho salidas, las
   * luces de las calles, Madrid de noche, la luz del cinturón y el viento de arriba, que
   * cuenta Idaira en persona. Ver `src/flight/guion-noche-de-madrid.ts`: allí están las
   * cuentas de los números de la bienvenida y por qué el viento va en persona y la litera no.
   */
  "inicio.ara.pasaje.largo.embarque":
    "¡Qué grande es este avión, tiene dos pasillos! Y ahí está Idaira, la de mi otro viaje, ayudando a un señor con su valija.",
  "inicio.ara.pasaje.largo.nocheDeMadrid": "¡Afuera ya es de noche! Y este avión nos lleva a casa, a Asunción.",
  "comandante.largo.bienvenida":
    "Señores pasajeros, buenas noches, les habla la comandante Jazlyn. Ya cerramos las puertas: bienvenidos a bordo de este vuelo a Asunción.",
  /*
   * El tiempo de vuelo y no el de calzos a calzos: 11 h 13 en verano de Europa y 11 h 18 en
   * invierno, «once horas y cuarto» las dos. La llegada, la de calzos, en hora de Asunción.
   */
  "comandante.largo.vueloVerano":
    "Vamos a volar once horas y cuarto, a unos once mil metros de altura y con algo de viento de cara. Llegamos a Asunción a las seis y veinticinco de la mañana, hora de allá.",
  "comandante.largo.vueloInvierno":
    "Vamos a volar once horas y cuarto, a unos once mil metros de altura y con algo de viento de cara. Llegamos a Asunción a las siete y media de la mañana, hora de allá.",
  // Con la lámina de la litera. Los galones: quien manda sigue respondiendo aunque descanse.
  "comandante.largo.tresPilotos":
    "Como el vuelo es largo, hoy vamos tres pilotos, y nos turnamos para descansar en unas camas que hay encima de la cabina de mando. Aunque descanse, sigo siendo la responsable del vuelo: si hace falta, me despiertan. Que tengan un buen vuelo.",
  /*
   * Las del JAZ 110, las de su clase: ocho puertas de salida, cuatro por lado, y ninguna
   * sobre el ala. Como la del JAZ 90, con su número, y con los dos pasillos de este avión.
   */
  "inicio.tripulacion.pasaje.demo.salidasLargo":
    "Este avión tiene ocho salidas de emergencia, cuatro a cada lado. Busquen la más cercana, que puede estar detrás de ustedes. Unas luces en el suelo de los pasillos marcan el camino hasta ellas.",
  "inicio.ara.pasaje.largo.lucesVerdes": "¡Mirá, en el suelo hay una fila de lucecitas verdes!",
  "inicio.tripulacion.pasaje.cerca.largo.lucesVerdes":
    "Marcan el medio de la calle por donde rueda el avión: de noche, los pilotos van siguiendo esa fila verde.",
  "inicio.ara.pasaje.largo.madrid": "¡Mirá cuántas luces allá abajo! Es Madrid, de mi lado.",
  "comandante.largo.cinturon":
    "Señores pasajeros, seguimos subiendo, pero ya apagamos la luz del cinturón. Mientras estén sentados, manténganlo abrochado, por favor.",
  /*
   * El viento de arriba, en persona y con su lámina. Sin decir de dónde sopla en cada punto
   * de la ruta, que no está comprobado. La vuelta tarda once horas de calzos a calzos, unos
   * tres cuartos de hora menos que la ida.
   */
  "inicio.ara.pasaje.largo.vientoPregunta":
    "Idaira, mamá dijo que tenemos viento de cara. ¿Acá arriba también hay viento?",
  "inicio.tripulacion.pasaje.cerca.largo.vientoRios":
    "Sí, y mucho. Un poco más arriba, donde vamos a volar, corren ríos de viento rapidísimo.",
  "inicio.tripulacion.pasaje.cerca.largo.vientoBarco":
    "El avión va en ellos como un barco en un río: a favor llegas antes, y en contra tardas más. Por eso el viaje de vuelta a Madrid dura unos tres cuartos de hora menos.",
  /*
   * ── **El segundo capítulo del vuelo largo: «La noche sobre el mar»** ──────
   *
   * La cena bajo su lámina, Tenerife si se ve, El Hierro en la pantalla del asiento y
   * las luces bajas. Idaira, de tú; Derlis y Ara, de vos; la comandante calla casi toda
   * la noche. Las fuentes, en `docs/historias/fuentes.md` y en la cabecera de
   * `src/flight/guion-noche-sobre-el-mar.ts`.
   */
  "inicio.tripulacion.pasaje.derlis.cena":
    "Los chicos cenan primero. Acá tenés la tuya: pollo con mandioca de la Granja Óga, calentito.",
  "inicio.ara.pasaje.largo.cena":
    "¡Qué rico huele! ¿Cocinan acá arriba, en el avión?",
  "inicio.tripulacion.pasaje.cerca.largo.hornos":
    "No, se cocina en tierra. Aquí arriba solo se calienta, en unos hornos pequeños.",
  "inicio.tripulacion.pasaje.cerca.largo.cierres":
    "Y en la cocina todo va trabado con cierres, y nosotros los revisamos: si el avión se mueve, nada puede salir volando.",
  "inicio.tripulacion.pasaje.derlis.aguaCena":
    "Y un vasito de agua, para cuando tengas sed: el aire de acá arriba es muy seco.",
  "inicio.tripulacion.pasaje.derlis.piernasCena":
    "Cuando termines, mové los pies y las piernas sin levantarte: la punta arriba, la punta abajo.",
  "inicio.ara.pasaje.largo.noche":
    "¡Qué oscuro está afuera! Y cuántas estrellas.",
  "inicio.ara.pasaje.largo.tenerife":
    "¡Mirá, allá lejos brillan las luces de Tenerife! De ahí salió mi primer vuelo.",
  "inicio.tripulacion.pasaje.cerca.largo.hierroEncima":
    "Mira tu pantalla: estamos justo encima de El Hierro, la isla más al oeste de Canarias.",
  "inicio.ara.pasaje.largo.hierroNoSeVe":
    "¿Encima? ¡Pero por mi ventanilla no la veo!",
  "inicio.tripulacion.pasaje.cerca.largo.hierroDebajo":
    "Claro, la tenemos justo debajo, y desde el asiento no se ve. Por eso te la enseña el mapa.",
  "inicio.tripulacion.pasaje.cerca.largo.meridiano":
    "Durante siglos, los mapas empezaban a contar desde esta isla, porque era el borde del mundo conocido.",
  "inicio.tripulacion.pasaje.cerca.largo.greenwich":
    "Luego el mundo se puso de acuerdo en contar desde Greenwich, en Inglaterra, y así sigue.",
  "inicio.tripulacion.pasaje.cerca.largo.consolaRecogeLuces":
    "Guardamos la pantalla, que vamos a bajar las luces para dormir.",
  "comandante.largo.luces":
    "Señores pasajeros, vamos a bajar las luces, que para el cuerpo ya es de noche. Sentados, el cinturón siempre puesto.",
  "inicio.tripulacion.pasaje.cerca.largo.antifaz":
    "Para dormir, aquí tienes tu antifaz y tu manta.",
  "inicio.tripulacion.pasaje.cerca.largo.cinturonManta":
    "Y el cinturón, por encima de la manta: así lo vemos sin tener que despertarte.",
  "inicio.ara.pasaje.largo.cinturonArriba":
    "¡El cinturón por arriba! Así me cuidan mientras duermo.",
  "inicio.ara.pasaje.largo.medioDespertar": "Mmm… ¿por qué sonó eso?",
  "inicio.tripulacion.pasaje.cerca.largo.nubesAltas":
    "Es el cartel del cinturón. Cerca del ecuador, las nubes de tormenta son las más altas de todas.",
  "inicio.tripulacion.pasaje.cerca.largo.nubesCinturon":
    "Los pilotos las ven en el radar y las rodean. Por eso, en el asiento, el cinturón siempre puesto.",
  "inicio.ara.pasaje.largo.sigoDurmiendo": "Entonces sigo durmiendo, con el cinturón puesto.",
  // No se graban: son de la pantalla.
  "inicio.modo.largo": "Llegá a Asunción",
  "inicio.modo.madrid": "Salí de Madrid de noche",
  "inicio.modo.noche": "Cruzá el mar de noche",
  "inicio.modo.tripulanteDerlis": "El tripulante de cabina, a tu lado",
  "inicio.dibujo.piernas": "Un pie que sube y baja la punta, sin levantarse del asiento.",
  "ilustracion.desayuno": "Ara abre los ojos con el desayuno en la mesita; por la ventanilla sale el sol",
  "ilustracion.desayuno-noche": "Ara abre los ojos con el desayuno en la mesita; afuera todavía es de noche",
  "ilustracion.huso-invierno": "La Tierra, mitad de noche: las diez en Madrid y las seis en Asunción",
  "ilustracion.huso-verano": "La Tierra, mitad de noche: las diez en Madrid y las cinco en Asunción",
  "ilustracion.ecuador": "La Tierra con el ecuador en raya roja, y el avión cruzándolo",
  "ilustracion.cena": "Ara recibe la cena del tripulante; detrás, el carrito frenado y con su cierre",
  "ilustracion.manta": "Ara con sueño, bajo la manta y con el cinturón por encima, con las luces bajas",
  "ilustracion.medio-despertar": "Ara abre los ojos a medias, con el cinturón sobre la manta y la cabina a oscuras",
  "ilustracion.embarque": "Ara en su ventanilla; la gente guarda los bolsos arriba, y afuera es de noche",
  "ilustracion.viento-de-arriba": "La Tierra con dos ríos de viento, y el avión que va de España a Paraguay",
  "ilustracion.litera": "Un piloto duerme arriba, en su cama con cortina; abajo, los otros dos vuelan",
  /*
   * **El arco de agua** (#143): lo dice una vez, al abrirse el agua, quien lo
   * diría. Con pasaje, la comandante por la megafonía; sin él, la instructora en
   * los peldaños de abajo. Una bienvenida o una despedida, no una medalla. Ver
   * `flight/arco-de-agua.ts`.
   */
  "arco.instructora.tipo":
    "¡Mirá! Los bomberos te saludan con un arco de agua: es tu primer vuelo con este avión. Pasá despacito por debajo.",
  "arco.instructora.ruta":
    "¡Mirá! Un arco de agua: es la primera vez que llegás acá con este avión. Así se recibe una ruta nueva.",
  "arco.instructora.jubilacion":
    "Un arco de agua para vos: con tantas horas de vuelo, así despiden los bomberos a un comandante que se jubila. ¡Gracias por tantos vuelos!",
  "arco.comandante.tipo":
    "Señores pasajeros, miren por la ventanilla: los bomberos del aeropuerto nos saludan con un arco de agua. Es mi primer vuelo con este avión, y así se celebra.",
  "arco.comandante.ruta":
    "Señores pasajeros, ese arco de agua es para nosotros: estrenamos ruta, y los bomberos del aeropuerto nos dan la bienvenida.",
  "arco.comandante.jubilacion":
    "Señores pasajeros, este aterrizaje es de despedida: con él cumplo las horas de toda una carrera, y los bomberos me saludan con un arco de agua, como a quien se jubila. Gracias por volar conmigo.",
} as const;

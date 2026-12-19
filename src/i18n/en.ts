/**
 * English.
 *
 * Not an afterthought for foreign visitors: aviation runs in English
 * worldwide. Someone who learns to fly here and later flies for real will
 * meet these words in a cockpit, in a chart and on the radio, so they may as
 * well meet them here first. See AGENTS.md, rule 3.
 *
 * The instrument labels on the HUD (IAS, ALT, HDG, V/S, THR) are not in this
 * file: they are the same in every language, exactly as they are in a real
 * aircraft. What this dictionary carries is the plain-words gloss underneath.
 */

import type { Dictionary } from "./index";

export const EN: Dictionary = {
  "pilotos.titulo": "Which one is your plane?",
  "pilotos.nuevo": "A new one",
  "pilotos.quitar": "Remove this plane",
  "pilotos.tuyo": "This is your plane",
  "pilotos.bicho": "The animal",
  "pilotos.color": "The colour",
  "pilotos.listo": "Let's fly",
  "bicho.tero": "Tero",
  "bicho.jaguarete": "Jaguareté",
  "bicho.karumbe": "Karumbé",
  "bicho.mburucuya": "Mburucuyá",
  "color.rojo": "Red",
  "color.azul": "Blue",
  "color.verde": "Green",
  "color.amarillo": "Yellow",
  "color.violeta": "Purple",
  "color.naranja": "Orange",
  "ajustes.titulo": "Settings",
  "ajustes.listo": "Done",
  "ajustes.movimiento": "Motion",
  "ajustes.movimiento.sistema": "Follow the device",
  "ajustes.movimiento.normal": "Normal",
  "ajustes.movimiento.reducido": "Reduced",
  "ajustes.cabeceo": "Pitch control",
  "ajustes.cabeceo.normal": "Normal",
  "ajustes.cabeceo.invertido": "Inverted",
  "ajustes.vibracion": "Controller rumble",
  "ajustes.vibracion.si": "On",
  "ajustes.vibracion.no": "Off",
  "ajustes.unidades": "Units",
  "ajustes.unidades.peldano": "The step's own",
  "ajustes.unidades.metrico": "km/h and metres",
  "ajustes.unidades.aeronautico": "Knots and feet",
  "ajustes.tamano": "Control size",
  "ajustes.tamano.pequeno": "Small",
  "ajustes.tamano.normal": "Normal",
  "ajustes.tamano.grande": "Large",
  "ajustes.volumen": "Sound",
  "ajustes.volumen.normal": "Normal",
  "ajustes.volumen.bajo": "Quiet",
  "ajustes.volumen.mudo": "Off",
  "ajustes.contraste": "Contrast",
  "ajustes.contraste.normal": "Normal",
  "ajustes.contraste.alto": "Stronger",
  "app.tagline": "Fly over Paraguay and the Canary Islands",

  "hud.speed": "Airspeed",
  "luz.terreno": "TERRAIN",
  "luz.perdida": "STALL",
  "luz.rapido": "OVERSPEED",
  "luz.tren": "GEAR",
  "luz.combustible": "FUEL LOW",
  "luz.frustrada": "GO AROUND",
  "luz.piloto": "A/P OFF",
  "luz.freno": "PARK BRK",
  "luz.cabina": "CABIN ALT",
  "luz.motor": "ENG FAIL",
  "hud.altitude": "Altitude",
  "hud.heading": "Heading",
  "hud.throttleDown": "Less power",
  "hud.throttleUp": "More power",
  "hud.sinFoto": "No world photos today. You are flying the drawn world.",
  "hud.sinVoz":
    "This browser has no speech voices installed: the instructor cannot talk.",
  "hud.throttle": "Throttle",
  "hud.colectivo": "Collective",
  "hud.colectivoArriba": "Raise the collective",
  "hud.colectivoAbajo": "Lower the collective",
  "hud.vspeed": "Vertical speed",
  "hud.rotor": "Rotor speed",
  "hud.par": "Engine torque",
  "hud.parDelMotor": "Engine torque",
  "hud.stall": "Stall! Lower the nose",
  "hud.pullUp": "Ground. Pull up",
  "hud.runwayEnd": "Runway ending",
  "hud.landedSoft": "Beautiful landing: smooth, and right on the spot",
  "hud.landedFast": "Too fast! Ease off the power before touching down",
  "hud.landedFirm": "Good landing: firm, and right on the spot",
  "hud.landedOffRunway": "You landed off the runway, but you landed",
  "hud.landedShort":
    "You touched down before the white bar: the arrows are for taxi and take-off",
  "hud.brakes": "Brakes",
  "hud.crashed": "Something broke. Back to the runway…",
  "hud.crashedHelicoptero": "Something broke. Back to the helipad…",
  "hud.home": "Runway",
  "hud.helipuerto": "Helipad",
  "hud.objective": "Objective",
  "sound.normal": "Sound on",
  "sound.bajo": "Sound low",
  "sound.mudo": "Sound off",

  "units.kmh": "km/h",
  "units.metres": "m",
  "units.mps": "m/s",
  "units.knots": "kt",
  "units.feet": "ft",
  "units.fpm": "ft/min",

  "aircraft.pykasu.description": "Trainer. Steady and forgiving.",
  "aircraft.superPuma.description":
    "Large rescue helicopter. Its rotor holds it up, and it can stay still in the air.",
  "aircraft.uh1h.description":
    "Single-engine utility helicopter: it carries people, stretchers or cargo. Its rotor holds it up, and it can stay still in the air.",
  "aircraft.mainumby.description": "Crop duster biplane. Nimble and strong.",
  "aircraft.panambi.description":
    "Low-wing twin. Two engines, faster, and the legs tuck away.",
  "aircraft.tujuju.description":
    "High-wing twin with fixed legs. It uses short dirt and grass strips.",
  "aircraft.arasunu.description":
    "Regional turboprop, T-tail. Big, and it fits short runways.",
  "aircraft.arai.description":
    "Swept-wing jet. Fast, and everything happens slower.",
  "aircraft.tijereta.description":
    "Twin-engine widebody. Two huge engines, to go far and come back.",
  "aircraft.yvaga.description":
    "Four-engine widebody. The big one: count the engines.",

  "mission.rio.name": "See the river",
  "mission.rioabajo.name": "Follow the river",
  "mission.mar.name": "Out to sea",
  "mission.anaga.name": "To Anaga",
  "mission.cumbre.name": "To the summit",
  "mission.lomas.name": "To the hills",
  "mission.first.name": "Your first flight",
  "mission.valley.name": "Around the valley",
  "mission.transfer.name": "The transfer",
  "mission.started": "{name}",
  "mision.titulo": "What to do",
  "mision.despegar": "Take off",
  "mision.llegar": "Reach the point",
  "mision.aterrizar": "Land",
  "mision.hecho": "Done",
  "mission.step": "Good! Keep going",
  "mission.done": "Mission complete!",
  "mission.none": "Free flight",

  "mission.teno.name": "Rescue at Teno",
  "mision.teno.ir": "Fly to Punta de Teno",
  "mision.teno.posarse": "Land by the lighthouse",
  "mision.teno.suben": "Wait while people board",
  "mision.teno.garachico": "Land at Garachico harbour",
  "mision.teno.bajan": "Wait while people get off",
  "mision.esperar": "Wait on the ground",
  "mission.teno.presenta":
    "In 2016 part of the Punta de Teno road collapsed, and the people there were cut off by the lighthouse. The sea was too rough for boats. Let's go and get them by helicopter.",
  "mission.teno.presenta.corta": "To Teno!",
  "mission.teno.ir":
    "Head west along the north coast, to the tip of the island. The Teide is on your left.",
  "mission.teno.ir.corta": "West",
  "mission.teno.posarse":
    "We're at Punta de Teno. Go down to the flat ground, where the green ring is, and set down gently, facing the wind.",
  "mission.teno.posarse.corta": "Land",
  "mission.teno.suben":
    "We're on the ground. The rotor keeps turning, and the crew gets out to help people board.",
  "mission.teno.suben.corta": "Boarding",
  "mission.teno.porDelante":
    "People come from the front, where the pilot can see them, and never from the tail: the tail rotor spins there and is hard to see.",
  "mission.teno.porDelante.corta": "From the front",
  "mission.teno.despegar":
    "Everyone's aboard and the door is closed. Lift off gently, straight up.",
  "mission.teno.despegar.corta": "Take off!",
  "mission.teno.garachico":
    "Now to Garachico harbour, east along the coast. Set down on the open ground, facing the wind.",
  "mission.teno.garachico.corta": "Garachico",
  "mission.teno.bajan":
    "We're here. The crew helps them off carefully, from the front and away from the tail.",
  "mission.teno.bajan.corta": "Getting off",
  "mission.teno.cierre":
    "You did it! In 2016 it was 123 people and five dogs, in two Super Pumas like this one and three other helicopters.",
  "mission.teno.cierre.corta": "You did it!",
  "mission.teno.tripulacion.presenta":
    "Evacuation at Punta de Teno. The road has collapsed and people are cut off by the lighthouse; it can't be done by sea. Ready when you are.",
  "mission.teno.tripulacion.ir":
    "Heading west along the north coast, Teide on the left, to Punta de Teno.",
  "mission.teno.tripulacion.posarse":
    "Punta de Teno in sight. Landing on the marked flat ground, into the wind.",
  "mission.teno.tripulacion.suben":
    "On the ground. Getting out to help them board; rotor stays running.",
  "mission.teno.tripulacion.porDelante":
    "Boarding from the front, in the pilot's view. Tail clear.",
  "mission.teno.tripulacion.despegar":
    "Everyone aboard and seated, door closed. Ready for take-off.",
  "mission.teno.tripulacion.garachico":
    "Heading for Garachico harbour. Land on the open ground, into the wind.",
  "mission.teno.tripulacion.bajan":
    "On the ground. Disembarking from the front, calmly; nobody near the tail.",
  "mission.teno.tripulacion.cierre":
    "Evacuation complete. In 2016 it was 123 people and five dogs, in two Super Pumas like this one and three other helicopters.",

  "mission.creciente.name": "The flood",
  "mision.creciente.rio": "Follow the river to Alberdi",
  "mision.creciente.pilar": "Land at Pilar",
  "mission.creciente.presenta":
    "The Paraguay River has risen and in Ñeembucú the water has covered the roads. We are taking food, water and a radio to Pilar. The radio is delicate: we will fly smoothly.",
  "mission.creciente.presenta.corta": "To Pilar!",
  "mission.creciente.rio":
    "Follow the Paraguay River south. With the water this high, the river is what you see best from up here.",
  "mission.creciente.rio.corta": "The river",
  "mission.creciente.pilar":
    "There is Pilar, on the riverbank. Come down slowly and touch down gently: the radio is in the back.",
  "mission.creciente.pilar.corta": "Pilar",
  "mission.creciente.cierre":
    "The help has arrived! With the radio, the people of Ñeembucú can say what they need until the water goes down.",
  "mission.creciente.cierre.corta": "Arrived!",
  "mission.creciente.tripulacion.presenta":
    "Relief flight to Pilar: food, water and a radio for flooded Ñeembucú. Fragile cargo on board.",
  "mission.creciente.tripulacion.rio":
    "Heading south along the Paraguay River, river on the right, to Alberdi.",
  "mission.creciente.tripulacion.pilar": "Pilar in sight. Gentle landing: fragile cargo.",
  "mission.creciente.tripulacion.cierre": "In Pilar. Cargo delivered.",

  "mission.niebla.name": "The fog",
  "mision.niebla.encarnacion": "Fly to Encarnación",
  "mision.niebla.ayolas": "Land at Ayolas",
  "mission.niebla.presenta":
    "Today we're flying to Encarnación, on the banks of the Paraná. And as on every flight, we already know where to go if we can't land there: Ayolas, downriver.",
  "mission.niebla.presenta.corta": "To Encarnación!",
  "mission.niebla.encarnacion": "Heading for Encarnación. Follow the arrow to the Paraná.",
  "mission.niebla.encarnacion.corta": "Encarnación",
  "mission.niebla.ayolas":
    "Look down: the fog has covered Encarnación and you can't see the runway. We don't descend like that. We're going to Ayolas, where the sun is out. Turning away is winning too.",
  "mission.niebla.ayolas.corta": "To Ayolas",
  "mission.niebla.cierre":
    "Very well decided! You don't land in fog: you go to another runway. When it lifts, Encarnación will be waiting for us.",
  "mission.niebla.cierre.corta": "Well decided!",
  "mission.niebla.tripulacion.presenta": "Flight to Encarnación. Alternate, Ayolas.",
  "mission.niebla.tripulacion.encarnacion": "Heading for Encarnación.",
  "mission.niebla.tripulacion.ayolas":
    "Encarnación in fog, below minimums. Diverting to Ayolas.",
  "mission.niebla.tripulacion.cierre": "In Ayolas. Diversion complete.",

  "mission.traslado.name": "Transfer to Asunción",
  "mision.traslado.rio": "Straight to the river",
  "mision.traslado.asuncion": "Land at Asunción",
  "mission.traslado.presenta":
    "Today we're taking someone from Concepción to the hospital in Asunción. We're in a hurry, but there's someone in the back who isn't feeling well: the fastest way is to fly straight, and the best way is to fly smoothly.",
  "mission.traslado.presenta.corta": "To Asunción!",
  "mission.traslado.rio":
    "Straight south. The Paraguay River is on your left; once you cross it, Asunción is right there.",
  "mission.traslado.rio.corta": "South",
  "mission.traslado.asuncion":
    "There's Asunción, and the ambulance is already waiting for us. Come down slowly and touch down gently: there's someone in the back.",
  "mission.traslado.asuncion.corta": "Asunción",
  "mission.traslado.cierre":
    "We made it! The ambulance is taking them to the hospital. Fast and smooth at the same time: that's how a transfer is flown.",
  "mission.traslado.cierre.corta": "We made it!",
  "mission.traslado.tripulacion.presenta":
    "Medical transfer to Asunción. Patient on board: smooth flight.",
  "mission.traslado.tripulacion.rio": "Direct to Asunción, Paraguay River on the left.",
  "mission.traslado.tripulacion.asuncion":
    "Asunción in sight. Ambulance on the apron. Gentle landing.",
  "mission.traslado.tripulacion.cierre": "In Asunción. Patient handed over to the ambulance.",

  "mission.sangre.name": "Blood for Concepción",
  "mision.sangre.concepcion": "Land at Concepción",
  "mission.sangre.presenta":
    "Today we're taking blood to the hospital in Concepción: someone needs it. Our flight plan says HOSP, a medical flight, so the tower knows we're in a hurry. Quick means leaving without delay and flying straight; the cooler has cold to spare, so we fly gently.",
  "mission.sangre.presenta.corta": "To Concepción!",
  "mission.sangre.concepcion":
    "Straight to Concepción, following the arrow: flying straight saves the most time. When we get there, come down slowly and touch down gently: the cooler travels calmly.",
  "mission.sangre.concepcion.corta": "Concepción",
  "mission.sangre.cierre":
    "We made it! The ambulance is taking the blood to the hospital. Quick doesn't mean rushing: it means leaving on time, flying straight and flying gently.",
  "mission.sangre.cierre.corta": "Delivered!",
  "mission.sangre.tripulacion.presenta":
    "Medical flight to Concepción, HOSP in the flight plan. Direct routing, no delays on the ground.",
  "mission.sangre.tripulacion.concepcion": "Direct to Concepción. Gentle landing: fragile cargo.",
  "mission.sangre.tripulacion.cierre": "In Concepción. Blood handed over to the ambulance.",

  "mission.gigantes.name": "Water giants",
  "mision.gigantes.itaipu": "Photo of Itaipú, from the river",
  "mision.gigantes.monday": "Photo of the falls, from the gorge",
  "mission.gigantes.presenta":
    "Today we take photos of two water giants. First, the Itaipú dam: you look at it from the river side, a little higher than the wall. Follow the arrow.",
  "mission.gigantes.presenta.corta": "To Itaipú!",
  "mission.gigantes.monday":
    "Now the Monday falls, to the south. You look at them from the gorge side, where the water falls.",
  "mission.gigantes.monday.corta": "To the Monday",
  "mission.gigantes.cierre":
    "Two water giants in your album! The dam keeps the water up high to make electricity, and at the falls the water drops on its own over the step of rock.",
  "mission.gigantes.cierre.corta": "Into the album!",
  "mission.gigantes.tripulacion.presenta": "Photo flight: Itaipú from downstream, then the Monday falls.",
  "mission.gigantes.tripulacion.monday": "Next: Monday falls, from the east.",
  "mission.gigantes.tripulacion.cierre": "On the ground. Itaipú and Monday photos, done.",

  "mission.jesuiticas.name": "The Jesuit missions",
  "mision.jesuiticas.trinidad": "Photo of Trinidad, from above",
  "mission.jesuiticas.presenta":
    "Today we go to the ruins of Trinidad, a Jesuit mission. You look at it from above, because from above you can see how the town was laid out. Follow the arrow.",
  "mission.jesuiticas.presenta.corta": "To Trinidad!",
  "mission.jesuiticas.cierre":
    "Trinidad is in your album now! All the missions were built the same way: the square in the middle, the church on one side and the houses around it.",
  "mission.jesuiticas.cierre.corta": "Into the album!",
  "mission.jesuiticas.tripulacion.presenta": "Flight to Trinidad, to photograph it from overhead.",
  "mission.jesuiticas.tripulacion.cierre": "On the ground. Trinidad photo, done.",
  "mission.foto": "Photo!",
  "mision.mirar": "Take the photo",

  "scenario.guarani.name": "Guaraní, Ciudad del Este",
  "scenario.estigarribia.name": "Mariscal Estigarribia, the Chaco",
  "scenario.pedroJuan.name": "Pedro Juan Caballero, Amambay",
  "scenario.encarnacion.name": "Encarnación, the Paraná",
  "scenario.concepcion.name": "Concepción, the north",
  "scenario.ayolas.name": "Ayolas, Yacyretá",
  "scenario.pilar.name": "Pilar, Ñeembucú",
  "scenario.valle.name": "Cordillera Valley",
  "scenario.pettirossi.name": "Silvio Pettirossi",
  "scenario.yvytu.name": "Yvytu Rape, Granja Óga",
  "scenario.chaco.name": "Chaco Plain",
  "scenario.islaYvyty.name": "Yvyty Island",
  "scenario.tenerife.name": "Tenerife North",
  "scenario.laPalma.name": "La Palma",
  "scenario.tenerifeSur.name": "Tenerife South",
  "scenario.granCanaria.name": "Gran Canaria",
  "scenario.lanzarote.name": "Lanzarote",
  "scenario.fuerteventura.name": "Fuerteventura",
  "scenario.elHierro.name": "El Hierro",
  "scenario.laGomera.name": "La Gomera",
  "scenario.cuatroVientos.name": "Cuatro Vientos",
  "scenario.barajas.name": "Madrid-Barajas",

  "tutor.throttle": "Add power",
  "tutor.colectivo": "Raise the collective",
  "tutor.speed": "Let her run",
  "tutor.pull": "Pull up",
  "tutor.flying": "You're flying!",
  "tutor.frenar": "Brake",
  "tutor.salir": "Follow the line off the runway",
  "tutor.slow": "Ease the power",
  "tutor.palancaSeQueda":
    "The stick stays where you leave it, and so does the plane. Tap it twice to fly straight again.",
  "tutor.dobleToque": "Wings level, flying level.",
  "tutor.inclinacionTope":
    "That's as far as it banks: thirty-three degrees. That keeps the passengers comfortable.",
  "tutor.mandoConectado": "Gamepad connected: you can fly with it.",
  "tutor.joystickConectado": "Joystick connected: you can fly with it.",
  "palabra.mando": "Gamepad",
  "palabra.joystick": "Joystick",
  "tutor.pedales":
    "Down there are the rudder pedals: on the ground, they steer the plane. Press the left one to go left.",
  "help.assist": "M: difficulty tier",
  "help.start": "Throttle all the way up, then ease back when she runs",

  "teclas.title": "Controls",
  "teclas.cambiar": "Change the keys",
  "teclas.mano": "Which hand works the throttle",
  "teclas.zurda": "Left hand",
  "teclas.diestra": "Right hand",
  "teclas.hint": "Click a key to change it. Escape leaves it alone.",
  "teclas.pulsa": "Press a key…",
  "teclas.toque":
    "In the air, the arrows bank the plane and make it climb or descend gently, and when you let go it stays as you left it: the trim, TRIM, holds it. A short tap moves it a little more.",
  "teclas.mando":
    "You can also fly with a gamepad or a flight joystick: plug it in and move it. On the joystick, the hat switch is TRIM, the trigger brakes and the buttons on the base move the flaps and the gear.",
  "teclas.mandoHelicoptero":
    "You can also fly with a gamepad or a flight joystick: plug it in and move it. The throttle lever on the joystick is the collective, and the trigger brakes the wheels.",
  "teclas.restore": "Back to default",
  "ejes.titulo": "Your controller's axes",
  "ejes.pista":
    "Tap a drawing and move the stick, pedal, trigger or axis you want for it: the one that moved the most is kept. If it goes the wrong way, tap the arrows next to it. Below, the curve: tap it to make it gentle around the centre, and use the buttons next to it for more or less dead zone.",
  "ejes.alabeo": "Tilt the wings",
  "ejes.cabeceo": "Nose up and down",
  "ejes.timon": "Rudder",
  "ejes.gas": "Throttle",
  "ejes.colectivo": "Collective",
  "ejes.pedales": "Pedals",
  "ejes.asignar": "{que}: tap and move the axis you want",
  "ejes.escucha": "Move it now…",
  "ejes.de": "Axis {n} of {aparato}",
  "ejes.solo": "Recognised by the game",
  "ejes.alReves": "{que} reversed",
  "ejes.fabrica": "Back to default",
  "ejes.fabricaDe": "Set {aparato} back to default",
  "ejes.freno": "Brakes",
  "ejes.gatillo": "Trigger {n} of {aparato}",
  "ejes.curva": "{que}: gentle around the centre",
  "ejes.zonaMas": "{que}: wider dead zone (now {zona}%)",
  "ejes.zonaMenos": "{que}: narrower dead zone (now {zona}%)",
  "ejes.botones": "Buttons",
  "ejes.pistaBotones": "Tap a drawing and press the button you want for it, on any device.",
  "ejes.botonAsignar": "{que}: tap and press the button you want",
  "ejes.botonEscucha": "Press it now…",
  "ejes.botonDe": "Button {n} of {aparato}",
  "ejes.botonSolo": "As the controller comes",
  "ejes.flapsArriba": "Flaps up one notch",
  "ejes.flapsAbajo": "Flaps down one notch",
  "teclas.close": "Close",
  "tecla.pitchUp": "Nose up",
  "tecla.pitchDown": "Nose down",
  /* Trim, which is not "nose up" again: the stick springs back, trim stays. */
  "tecla.trimUp": "Trim nose up",
  "tecla.trimDown": "Trim nose down",
  "tecla.cuadro": "Lower or raise the panel",
  "tecla.rollLeft": "Turn left",
  "tecla.rollRight": "Turn right",
  "tecla.yawLeft": "Rudder left",
  "tecla.yawRight": "Rudder right",
  "tecla.throttleUp": "More power",
  "tecla.throttleDown": "Less power",
  "tecla.colectivoArriba": "Raise the collective",
  "tecla.colectivoAbajo": "Lower the collective",
  "tecla.pedalIzquierdo": "Left pedal",
  "tecla.pedalDerecho": "Right pedal",
  "tecla.brakes": "Brakes",
  "tecla.reversa": "Reverse thrust",
  "tecla.flaps": "Flaps",
  "tecla.tren": "Gear",
  "tecla.aerofrenos": "Speed brakes",
  "tecla.autofreno": "Autobrake",
  "tecla.baliza": "Beacon",
  "tecla.camera": "Change view",
  "tecla.assist": "Difficulty tier",
  "tecla.reset": "Start again",
  "tecla.aircraft": "Change aircraft",
  "tecla.mission": "Change mission",
  "tecla.destino": "Change destination",
  "vuelo.solo-vuelta": "From here, it's a local flight",
  "vuelo.solo-vuelta.no-cabe":
    "With this aeroplane it's a local flight. To fly to {sitios}, pick a smaller one in the hangar",
  "tecla.qnhUp": "Altimeter setting up",
  "tecla.qnhDown": "Altimeter setting down",
  "tecla.altUp": "ALT window up",
  "tecla.altDown": "ALT window down",
  "tecla.obsUp": "VOR course (OBS) right",
  "tecla.obsDown": "VOR course (OBS) left",
  "tecla.navSiguiente": "Next NAV station",
  "tecla.dgUp": "Heading indicator knob right",
  "tecla.dgDown": "Heading indicator knob left",
  "tecla.adfSiguiente": "Next ADF station",
  "tecla.sound": "Sound",
  "tecla.language": "Language",
  "tecla.credits": "Credits",
  "tecla.keys": "View and change keys",
  "tecla.pausa": "Pause the game",
  "tecla.pitotHeat": "Pitot heat",
  "tecla.engine": "Start or shut down the engine",
  "hud.engineOff": "Engine off",
  "hud.engineBusy": "Come to a stop and close the throttle first",
  "hud.engineOn": "Engine running",
  "credits.title": "Credits",
  "credits.madeBy": "Published under the Granja Óga brand.",
  "credits.firma": "Óga Veve, an Oksigenia product",
  "credits.sello": "Check this site's security",
  "credits.redes": "Oksigenia on social media",
  "credits.red": "Oksigenia on {red}",
  "credits.educational":
    "Free forever for any non-profit use, in any country: no sign-up, no payment.",
  "credits.cancion": "The simulator's song: «Luz verde» (Green Light), by Granja Óga.",
  "credits.cancionEnlace": "Listen on YouTube",
  "credits.terrain":
    "Relief from Copernicus DEM GLO-30. © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved.",
  "credits.terrainEs":
    "Relief in Spain from PNOA-LiDAR MDT05 © Instituto Geográfico Nacional de España, CC BY 4.0.",
  "credits.terrainEms":
    "Tajogaite's cone from the 2022 elevation model of activation EMSN119. © European Union, Copernicus Emergency Management Service.",
  "credits.osm":
    "Aerodromes, taxiways, aprons and towns from data © OpenStreetMap contributors, under the ODbL licence.",
  "credits.ortoEs":
    "Aerial imagery of Spain: PNOA © Instituto Geográfico Nacional de España, CC BY 4.0, scne.es.",
  "credits.ortoPy":
    "Aerial imagery of Paraguay: EOxCloudless (cloudless.eox.at) by EOX IT Services GmbH — contains modified Copernicus Sentinel data, 2020.",
  "credits.carta":
    "Chart: relief and sea floor from ETOPO 2022 (NOAA); land cover © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium, CC BY 4.0; rainfall from CHELSA (CC0); magnetic variation from WMM2025; Barlow typefaces (SIL OFL 1.1).",
  "credits.engine": "Flight model: {model}",
  "credits.licence":
    "Code free under Apache-2.0. Content, © Oksigenia SL.",
  "credits.dedication":
    "For Guillermo Ayala, of Teide National Park, who has spent forty years teaching that mountain to schoolchildren. The rule this game runs on is his: safety, safety, safety — everything after that is learning.",
  "credits.close": "Close",

  "torre.verde": "{indicativo}, cleared for take-off",
  // La roja es la del punto de espera: «hold short of runway (number)», Doc
  // 4444, 12.3.4.7. Ver `torre.roja` en `es-PY.ts`.
  "torre.roja": "{indicativo}, hold short of runway",
  // Y los destellos de quien remonta: «backtrack runway (number)», Doc 4444,
  // 12.3.4.7 p. Ver `torre.regreso` en `es-PY.ts`.
  "torre.regreso": "{indicativo}, backtrack runway",
  // Y la condicional detrás del que aterriza (H115). Ver `torre.detras` en `es-PY.ts`.
  "torre.detras": "{indicativo}, behind the landing traffic, line up and wait runway {pista}, behind",
  // La torre canaria dice lo mismo en inglés: lo que cambia entre las dos es
  // el castellano y la voz. Ver `i18n/habla.ts`.
  "torre.afisLibre": "{indicativo}, runway free",
  "torre.afisLibreEnFinal": "{indicativo}, runway free",
  "torre.afisOcupada": "{indicativo}, runway occupied",
  "torre.afisSinTrafico": "{indicativo}, no reported traffic",
  "torre.afisTraficoAterriza": "{indicativo}, landing traffic",
  "torre.afisTraficoDespega": "{indicativo}, departing traffic",
  "torre.canario.afisLibre": "{indicativo}, runway free",
  "torre.canario.afisLibreEnFinal": "{indicativo}, runway free",
  "torre.canario.afisOcupada": "{indicativo}, runway occupied",
  "torre.canario.afisSinTrafico": "{indicativo}, no reported traffic",
  "torre.canario.afisTraficoAterriza": "{indicativo}, landing traffic",
  "torre.canario.afisTraficoDespega": "{indicativo}, departing traffic",
  "torre.canario.verde": "{indicativo}, cleared for take-off",
  "torre.canario.roja": "{indicativo}, hold short of runway",
  "torre.canario.regreso": "{indicativo}, backtrack runway",
  "torre.canario.detras": "{indicativo}, behind the landing traffic, line up and wait runway {pista}, behind",
  // Con la pista todavía ocupada en final: Doc 4444, 12.3.4.15 d.
  "torre.continue": "{indicativo}, continue approach",
  "torre.canario.continue": "{indicativo}, continue approach",
  "torre.aterrizar": "{indicativo}, cleared to land",
  "torre.canario.aterrizar": "{indicativo}, cleared to land",
  "torre.alAire": "{indicativo}, go around",
  "torre.acelereAbandono": "{indicativo}, expedite vacating",
  "torre.aterrizoSinPermiso":
    "{indicativo}, landed without clearance, call the tower by telephone on arrival",
  "torre.canario.alAire": "{indicativo}, go around",
  "torre.canario.acelereAbandono": "{indicativo}, expedite vacating",
  "torre.canario.aterrizoSinPermiso":
    "{indicativo}, landed without clearance, call the tower by telephone on arrival",
  // El límite de la autorización: a dónde va el vuelo. Ver `torre.destino`.
  "torre.destino": "{indicativo}, cleared to {destino}",
  "torre.canario.destino": "{indicativo}, cleared to {destino}",
  // La persona de tierra, por el interfono. Ver `tierra.empujamos` en `es-PY.ts`.
  "tierra.empujamos": "Flight deck, ground: starting the push. Cleared to start engines.",
  "tierra.freno": "Set parking brake, please.",
  "tierra.suelto": "Disconnecting. Look for my signal on the left.",
  "tierra.canario.empujamos": "Flight deck, ground: starting the push. Cleared to start engines.",
  "tierra.canario.freno": "Set parking brake, please.",
  "tierra.canario.suelto": "Disconnecting. Look for my signal on the left.",
  // La altura va ya dicha: «three thousand feet», «flight level one one zero».
  // Ver `alturaEnRadio` en `flight/autorizacion-de-altitud.ts`.
  "torre.subir": "{indicativo}, climb to {altura}",
  "torre.canario.subir": "{indicativo}, climb to {altura}",
  // Tu número en la fila de salida. Ver `torre.numeroDos` en `es-PY.ts`.
  "torre.numeroDos": "number two for departure",
  "torre.numeroTres": "number three for departure",
  "torre.canario.numeroDos": "number two for departure",
  "torre.canario.numeroTres": "number three for departure",
  "hud.filaDeSalida": "Number {numero} for departure",
  "hud.esperaLaEstela": "Waiting for the wake of the plane that just left",
  // Las palabras del segundo peldaño. Ver `flight/escalera.ts`.
  // Cómo vuela un ala. Ver `ui/pantalla-ala.ts`.
  "ala.titulo": "How a wing flies",
  "ala.angulo": "Wing angle",
  "ala.velocidad": "Speed",
  "ala.sustentacion": "What lifts",
  "ala.resistencia": "What slows",
  "ala.finura": "Lift over drag",
  "ala.peso": "Times the aeroplane's weight",
  "ala.dice.arriba":
    "Look at the blue: most of the force comes from the air on top, pulling up. And look at the air going down behind the wing.",
  "ala.dice.arrastra":
    "More angle lifts more… but it slows you down much more. That is why you do not fly nose-high.",
  "ala.dice.cerca": "Careful: a bit more angle and the air lets go.",
  "ala.dice.perdida":
    "The air came off the wing: look at the swirls, and how the blue is left only at the very front. That is the stall: lower the nose and it comes back.",
  "palabra.mudo": "No voice",
  "palabra.bien": "Good!",
  "palabra.tira": "Pull!",
  "palabra.gas": "Power",
  "palabra.subi": "Climb",
  "palabra.baja": "Down!",
  "palabra.frena": "Brake!",
  "palabra.toca": "Land!",
  "palabra.volve": "Try again!",
  "palabra.aterriza": "Land!",
  "palabra.alAire": "Go around!",
  "palabra.vuelta": "Orbit!",
  "palabra.volvemos": "Going back",
  "palabra.suave": "Gently",
  "palabra.laPista": "Runway?",
  "palabra.cuidado": "Careful!",
  "palabra.mira": "Look!",
  "tcas.hora": "at {hora} o'clock",
  "tcas.hora.1": "at one o'clock",
  "tcas.arriba": "Traffic {donde}, {cuanto} above",
  "tcas.abajo": "Traffic {donde}, {cuanto} below",
  "tcas.nivel": "Traffic {donde}, same level",
  "palabra.ra.sube": "Climb",
  "palabra.ra.baja": "Descend",
  "palabra.ra.nivela": "Level off",
  "palabra.ra.vigila": "Steady",
  "tcas.ra.sube": "Climb: {ritmo} or more, up to the green band",
  "tcas.ra.baja": "Descend: {ritmo} or more, down to the green band",
  "tcas.ra.nivela": "Level off: vertical speed needle to zero",
  "tcas.ra.vigila": "Keep it steady: vertical speed needle out of the red",
  "palabra.ra.subeMas": "Climb more",
  "palabra.ra.bajaMas": "Descend more",
  "palabra.ra.ahoraSube": "Now climb",
  "palabra.ra.ahoraBaja": "Now descend",
  "palabra.ra.mantiene": "Maintain",
  "tcas.ra.cruzaSube": "Climb, crossing its altitude: {ritmo} or more, up to the green band",
  "tcas.ra.cruzaBaja": "Descend, crossing its altitude: {ritmo} or more, down to the green band",
  "tcas.ra.mantiene": "Maintain the rate: vertical speed needle on the green band",
  "tcas.ra.mantieneCruzando":
    "Maintain the rate, crossing its altitude: vertical speed needle on the green band",
  "tcas.ra.subeMas": "Climb faster: {ritmo} or more, up to the green band",
  "tcas.ra.bajaMas": "Descend faster: {ritmo} or more, down to the green band",
  "tcas.ra.ahoraSube": "Now climb, right away: {ritmo} or more, up to the green band",
  "tcas.ra.ahoraBaja": "Now descend, right away: {ritmo} or more, down to the green band",
  "palabra.rapido": "Too fast",
  "palabra.fuera": "Off",
  "palabra.corto": "Short",
  "palabra.largo": "Far",
  "palabra.duro": "Hard",
  "palabra.roto": "Broken",
  "palabra.tractor": "Tug",
  "palabra.marchaAtras": "Power-back",
  "vuelo.estacionado": "Start the engine",
  "vuelo.estacionado.varios": "Start the engines",
  "vuelo.arrancando": "Release the brakes and roll slowly",
  "vuelo.remolqueBaliza":
    "Beacon on: it tells the ground crew we are about to move",
  "vuelo.remolque": "Ask for the tug: it pushes us back to the taxiway",
  "vuelo.remolqueArranca":
    "The tug pushes us back, because you can't see what's behind us from the cockpit. Meanwhile, start the engines",
  "vuelo.remolqueSuelta":
    "Look left: they show you the pin with its red streamer and wave. With it out, the nose wheel is yours again: you can taxi now",
  "vuelo.tractorALaRaya":
    "We ended up on the grass, off the line. No problem: tap the tug and it will come and take us back to the green line",
  "vuelo.tractorALaRaya.tarjeta": "Tap the tug: it takes us back to the line",
  "vuelo.remolqueHaciaDelante": "Tap the tug: it tows us to the taxiway, and we start up once it's gone",
  "vuelo.marchaAtras": "Ask for the power-back: the aircraft backs out to the taxiway with its propellers",
  "vuelo.marchaAtrasExplica":
    "This aircraft can back up on its own: the propeller blades change their angle and push the air forwards. So we leave without a tug, nice and slow",
  "vuelo.remolqueDeEspaldas": "Tap the tug: it pushes us back into our stand",
  "vuelo.rodando": "Follow the green line",
  "vuelo.esperando": "Stop completely and wait for the light",
  "vuelo.esperaQueAterrice": "We wait: a plane is coming in to land",
  "vuelo.esperaQueDespegue": "We wait: the plane on the runway goes first",
  "vuelo.esperaTurnoDeSalida": "We wait our turn: the plane that got here first goes first",
  "vuelo.esperaLaEstela": "We wait a little: the plane that just left leaves swirls in the air",
  "vuelo.autorizado": "Green light! Enter the runway",
  "vuelo.esperandoMirando": "Stop and look: the windsock, the animals and the runway",
  "vuelo.autorizadoSinTorre": "All clear: enter the runway",
  "vuelo.esperandoAfis":
    "Stop and listen: nobody clears you here. The radio tells you who is around, and you decide",
  "vuelo.autorizadoAfis": "The runway is free: enter when you are ready",
  "vuelo.backTaxi": "Backtrack to the far end, then turn around",
  "vuelo.remontar": "We'll taxi along the runway to the far end and turn around there",
  "vuelo.remontarUnTrecho":
    "We'll taxi back along the runway a little way and turn around: from there we have plenty to take off",
  "vuelo.desdeLaInterseccion":
    "We'll take off from here, without going to the end: the runway ahead is more than we need",
  "vuelo.backTaxiUnTrecho": "Taxi back to the drawn turn and turn around there",
  "vuelo.remontar.calor":
    "It's hot today and the plane needs more runway: we'll taxi along the runway to the far end and turn around there",
  "vuelo.remontar.cola":
    "The wind is from behind today and the plane needs more runway: we'll taxi along the runway to the far end and turn around there",
  "vuelo.remontarUnTrecho.calor":
    "It's hot today and the plane needs more runway: we'll taxi back along the runway a little way and turn around",
  "vuelo.remontarUnTrecho.cola":
    "The wind is from behind today and the plane needs more runway: we'll taxi back along the runway a little way and turn around",
  "vuelo.remontar.cuesta":
    "This way the runway goes uphill and the plane needs more runway: we'll taxi along the runway to the far end and turn around there",
  "vuelo.remontarUnTrecho.cuesta":
    "This way the runway goes uphill and the plane needs more runway: we'll taxi back along the runway a little way and turn around",
  "vuelo.alineando": "Line up on the centreline",
  "vuelo.minimos": "Look at the runway: can you see it?",
  "vuelo.noEstabilizada": "Not like this: go around and try again",
  "motivo.sinPista": "The runway is not in sight",
  "motivo.lento": "Too slow",
  "motivo.cayendo": "Coming down too fast",
  "motivo.rapido": "Too fast",
  "motivo.torcido": "Not lined up",
  "motivo.descolocado": "Off the centreline",
  "motivo.alto": "Too high",
  "motivo.bajo": "Too low",
  "motivo.sinConfigurar": "Gear or flaps not set",
  "vuelo.proponeIrse": "This one isn't coming right. If you like, we go around and try again",
  "vuelo.proponeIrseSinPista": "The safe thing is to go around and try again",
  "vuelo.proponeIrseSalidaTapada":
    "There's a plane waiting to take off right where we'd leave the runway. If you like, we go around, let it go, and come back calmly",
  "primerOficial.alAire": "Your first officer calls “go around”",
  "primerOficial.otraVez": "Your first officer calls it again: “go around”",
  "primerOficial.altitudPuesta": "Your first officer set the tower's altitude: “{dicho}”. Tap the window to check it",
  "primerOficial.otraAltitud": "Your first officer reminds you: “{dicho}”. The window shows {puesta}",
  "primerOficial.escuchado":
    "Well done! You went around when your first officer called it. Answering for the aircraft also means listening to the pilot beside you",
  "vuelo.tomaLarga": "Not like this: we go around and try again",
  "vuelo.tocasteLargo":
    "You touched down long, far from the markings: that eats up the runway. Firm and on the spot beats smooth and far",
  "vuelo.tocasteDuro": "Hard landing: now the plane has to be inspected. Next time, flare a little more at the end",
  "vuelo.tocasteDuroPesado":
    "Hard landing for this weight: with the airplane so heavy, the gear takes less of a bump, and now it has to be inspected. Next time, sink more slowly at the end",
  "vuelo.tocasteLargoFacil":
    "You landed! But far from the big white stripes: next time, touch down near them, so there's runway left to stop",
  "vuelo.tocasteDuroFacil":
    "You landed! But with a big bump: next time, reach the ground more gently, without pushing the nose down",
  "vuelo.comoSeAterriza.facil":
    "This is how we land: we reach the ground gently, without pushing the nose down, and touch down near the big white stripes on the runway.",
  "vuelo.comoSeAterriza.helice":
    "This is how we land this plane: at final approach speed, and near the ground, the nose up a little and the power off, together. Touch down firmly on the big markings: firm and on the spot beats smooth and far.",
  "vuelo.comoSeAterriza.cables":
    "This is how we land this plane: at final approach speed, and near the ground, the nose up a little and then the power off. Touch down firmly on the big markings: firm and on the spot beats smooth and far.",
  "vuelo.comoSeAterriza.electricos":
    "This is how we land this plane: at final approach speed, and when the plane counts thirty, the nose up a little and the power off, together. Touch down firmly on the big markings: firm and on the spot beats smooth and far.",
  "palabra.aterrizar": "Landing",
  "vuelo.tomaLargaSinPista": "Not enough runway to stop: we go around and try again",
  "vuelo.aterrizasteContraLaOrden":
    "The tower had sent us around. When the tower says go around, you go: it sees what we can't see from here",
  "vuelo.rotar": "Pull up and fly",
  "vuelo.comprometido": "We're flying now — keep going",
  "vuelo.despegando": "Full power",
  "vuelo.alineadoGasAFondo": "You're lined up: full power",
  "vuelo.enVuelo": "Go for a fly",
  "vuelo.enVueloAterrizando": "Head for the runway",
  "vuelo.enVueloDestino": "Follow the arrow to the next airport",
  "vuelo.perdido":
    "We've flown a long way from the airfield. Tap the home arrow, the one that's glowing, and the autopilot turns us back towards it",
  "vuelo.perdidoSinAutomatico":
    "We've flown a long way from the airfield. Turn gently until the home arrow points straight up, and that takes us back",
  "vuelo.perdido.volvemos": "That's it! The autopilot is turning us towards the airfield",
  "palabra.aCasa": "Head home!",
  "vuelo.ladoVerde.porque":
    "Look at the mountain: one side is green and the other is dry. That's the trade wind, the wind that comes from the sea: it hits the mountain, rises, cools down and leaves its water on one side. By the time it reaches the other side, it's dry.",
  "vuelo.ladoVerde.otraVez":
    "There it is again: one side green and the other dry. Remember? The trade wind leaves its water on one side of the mountain.",
  "palabra.ladoVerde": "Green and dry",
  "hud.ladoVerde": "The green side and the dry side of the mountain",
  "hud.volverAlCampo": "Turn back to the airfield",
  "vuelo.final": "Come down gently",
  "vuelo.terrenoBajo": "You are very low",
  "vuelo.terrenoSube": "Terrain. Pull up",
  "vuelo.terrenoDelante": "There is a mountain ahead, higher than us: climb",
  "vuelo.perdida": "Stall. Lower the nose",
  "vuelo.trafico.delante": "Look ahead: there's another plane nearby",
  "vuelo.trafico.izquierda": "Look to your left: there's another plane nearby",
  "vuelo.trafico.derecha": "Look to your right: there's another plane nearby",
  "vuelo.trafico.detras": "There's another plane nearby, behind you",
  "vuelo.ra.sube":
    "The box asks us to climb away from the other plane: climb gently, up to the green band.",
  "vuelo.ra.baja":
    "The box asks us to descend away from the other plane: descend gently, down to the green band.",
  "vuelo.ra.nivela":
    "The box asks us to stop climbing and descending: level off gently, with the needle on the green band.",
  "vuelo.ra.vigila":
    "The box says we're fine like this: keep going as you are, and keep the needle out of the red.",
  "vuelo.ra.cruzaSube":
    "The box asks us to climb through the other plane's altitude, and it will end up below us: climb gently, up to the green band.",
  "vuelo.ra.cruzaBaja":
    "The box asks us to descend through the other plane's altitude, and it will end up above us: descend gently, down to the green band.",
  "vuelo.ra.mantiene":
    "The box asks us to keep going as we are, without easing off: the needle on the green band.",
  "vuelo.ra.mantieneCruzando":
    "The box asks us to keep going as we are, without easing off: we'll pass through the other plane's altitude. The needle on the green band.",
  "vuelo.ra.subeMas":
    "The box asks us to climb faster: a little more nose up, up to the new green band.",
  "vuelo.ra.bajaMas":
    "The box asks us to descend faster: a little more nose down, down to the new green band.",
  "vuelo.ra.ahoraSube":
    "The box changed the order: now we need to climb. Climb now, gently, up to the green band.",
  "vuelo.ra.ahoraBaja":
    "The box changed the order: now we need to descend. Descend now, gently, down to the green band.",
  "vuelo.ra.libre": "It's over: the other plane is moving away. We gently go back to our altitude.",
  "vuelo.radio.otraFrecuencia":
    "We've left the airport's zone: another controller talks to us now, and we no longer hear the tower.",
  "vuelo.radio.otraVezLaTorre": "We're close now: we hear the tower again, and this airport's planes.",
  "vuelo.radio.otraFrecuenciaAfis":
    "We've left the airport's zone: a controller talks to us now, and we no longer hear the airport's radio.",
  "vuelo.radio.otraVezAfis":
    "We're close now: we hear this airport's radio, and its planes. There's no tower here to give permission: the radio tells us who's flying, and we decide.",
  "vuelo.radio.comCambiada":
    "Look at the radio, bottom right: the new frequency moved to the green one, the one we hear. The old one stayed next to it, in case we need to go back.",
  "vuelo.radio.enOtra":
    "We can't hear the controller because the radio is on another frequency. The old one is right next to it: tap the button in the middle and we're back on it.",
  "vuelo.radio.bajadaConQnh":
    "The controller lets us descend to the altitude line, and gave us the QNH: the pressure at the airport we're going to, written on the radio strip. Set it in the altimeter window, with its knob.",
  "vuelo.altitudDeTransicion":
    "We've passed the transition altitude: from here down, altitude is measured with the airport's pressure. Check that the altimeter window shows the QNH the controller gave us.",
  "vuelo.traficoArriba":
    "That diamond on the map is another plane. It's higher than us: it's no bother",
  "vuelo.traficoAbajo":
    "That diamond on the map is another plane. It's lower than us: it's no bother",
  "vuelo.traficoNivel":
    "That diamond on the map is another plane. It's at our height, but far away: we keep an eye on it",
  "vuelo.lucesDeNoche.deFrente":
    "Look at that plane: green light on your left, red on your right. That means it's coming towards us. That's what a plane's lights are for: to be seen in time.",
  "vuelo.lucesDeNoche.seAleja":
    "See that single white light? It's another plane's tail: it's moving away from us.",
  "vuelo.lucesDeNoche.cruzaIzquierda":
    "That plane is showing us its red light: we're seeing its left side, and it's passing towards your left.",
  "vuelo.lucesDeNoche.cruzaDerecha":
    "That plane is showing us its green light: we're seeing its right side, and it's passing towards your right.",
  "vuelo.lucesDeNoche.regla":
    "At night every plane carries the same lights: red on the left wingtip, green on the right and white at the back. Looking at them tells you where each one is going.",
  "vuelo.otroAvion.delante.arriba": "Ahead and higher there's another plane. Can you see it?",
  "vuelo.otroAvion.delante.nivel": "Ahead, at our height, there's another plane. Can you see it?",
  "vuelo.otroAvion.delante.abajo": "Ahead and lower there's another plane. Can you see it?",
  "vuelo.otroAvion.derecha.arriba": "Up on the right there's another plane. Can you see it?",
  "vuelo.otroAvion.derecha.nivel": "On the right, at our height, there's another plane. Can you see it?",
  "vuelo.otroAvion.derecha.abajo": "Down on the right there's another plane. Can you see it?",
  "vuelo.otroAvion.izquierda.arriba": "Up on the left there's another plane. Can you see it?",
  "vuelo.otroAvion.izquierda.nivel": "On the left, at our height, there's another plane. Can you see it?",
  "vuelo.otroAvion.izquierda.abajo": "Down on the left there's another plane. Can you see it?",
  "vuelo.otroAvion.detras.arriba": "Behind us and higher there's another plane. Nothing to do",
  "vuelo.otroAvion.detras.nivel": "Behind us, at our height, there's another plane. Nothing to do",
  "vuelo.otroAvion.detras.abajo": "Behind us and lower there's another plane. Nothing to do",
  "vuelo.aves.porQueSubir":
    "The tower says there are birds on final. If you see one head-on, climb a little: frightened birds dive downwards",
  "vuelo.aves.enUve":
    "Look, birds flying in a V! Each one rides the air rising beside the wingtip of the one ahead. Planes do the opposite: we keep clear of that swirl",
  "aves.enLaFinal": "Birds on final",
  "aves.deFrente": "Birds ahead: climb a little",
  "vuelo.bajasRapido": "Sink rate. Ease off",
  "vuelo.muyInclinado": "Bank angle. Level off",
  "vuelo.pilotoSuelto": "Autopilot disconnected",
  "vuelo.niveladaAsistida":
    "We reached the height in the window and the plane stays here by itself. Now power means speed: more power, faster.",
  "vuelo.gasesAutomaticos":
    "In this plane the autopilot also handles the engines: watch the lever move by itself to keep the speed of the pink mark.",
  "vuelo.gasesSueltos":
    "You moved the throttle: now the speed is yours. The autopilot still holds the height.",
  "vuelo.automaticoParaAterrizar":
    "We switch the autopilot off to land by hand. Follow the path, the way it was flying.",
  "vuelo.modo.flchSube":
    "Mode change: the top line says FLCH. We climb to the altitude window with the thrust fixed, and the nose holds the speed.",
  "vuelo.modo.flchSube.sinVer":
    "The autopilot climbs with the thrust fixed: look at the lever, it moved on its own. The nose holds the speed now.",
  "vuelo.modo.flchBaja":
    "Mode change: the top line says FLCH. We descend to the altitude window with the engines at idle, and the nose holds the speed.",
  "vuelo.modo.flchBaja.sinVer":
    "The autopilot descends with the engines at idle: look at the lever, it moved on its own. The nose holds the speed now.",
  "vuelo.ventanillaFrustrada":
    "The autopilot is on the glide path now. In the window we set the go-around altitude, in case we have to climb: the path does the descending.",
  "vuelo.pilotoEnTierra": "The autopilot engages in the air",
  "vuelo.empezamosABajar": "Top of descent: we start down now, nice and easy",
  "comandante.nivelMasTranquilo":
    "Ladies and gentlemen, this is your captain. Because of the bumps we asked air traffic control for another level, and we've climbed for a smoother ride.",
  "comandante.bachesEnTodos":
    "Ladies and gentlemen, this is your captain. We checked other levels with air traffic control, but it's bumpy at all of them. That's normal: please keep your seat belts fastened.",
  "comandante.turbulencia.ligera":
    "Ladies and gentlemen, this is your captain. We're about to go through some light turbulence: a few gentle bumps, like a dirt road. It's perfectly normal, and the aircraft is built for it. The seatbelt sign is on: please return to your seat and fasten your seatbelt.",
  "comandante.turbulencia.moderada":
    "Ladies and gentlemen, this is your captain. There's moderate turbulence ahead, so it will get quite bumpy for a while. That's normal, and the aircraft is built for it. The cabin crew will be taking their seats too. Please return to your seat, fasten your seatbelt securely and put away anything on your tray table.",
  "comandante.turbulencia.fuerte":
    "Ladies and gentlemen, this is your captain. There's strong turbulence ahead. We'll go through it calmly: the aircraft is built for this and we know how to fly it. Please be seated now and fasten your seatbelt tightly. The cabin crew will be seated too. I'll let you know when we're through it.",
  "comandante.turbulencia.ahora.ligera":
    "Ladies and gentlemen, we're going through a little turbulence. It's the kind you can't see on the radar, called clear-air turbulence, and it's normal. The seatbelt sign is on: please return to your seat and fasten your seatbelt.",
  "comandante.turbulencia.ahora.moderada":
    "Ladies and gentlemen, this is your captain. We're going through some moderate turbulence that we couldn't see coming: it doesn't show on the radar. It's normal, and the aircraft is built for it. Please return to your seat and fasten your seatbelt securely. The cabin crew will be seated too.",
  "comandante.turbulencia.ahora.fuerte":
    "Ladies and gentlemen, this is your captain. We're going through strong turbulence. Stay calm: the aircraft is built for this. Please remain seated with your seatbelt tightly fastened. I'll let you know when we're through it.",
  "comandante.turbulencia.otraVez.ligera":
    "Ladies and gentlemen, we've got a little more turbulence coming, like before. You know the drill: back to your seat, seatbelt on, and we'll carry on smoothly.",
  "comandante.turbulencia.otraVez.moderada":
    "Ladies and gentlemen, more turbulence is coming, a bit bumpier this time. Same as before: everyone seated with seatbelts securely fastened. The cabin crew will be seated too.",
  "comandante.turbulencia.otraVez.fuerte":
    "Ladies and gentlemen, it's your captain again. A stretch of strong turbulence is coming. We'll go through it calmly, like the last one: please be seated now, with your seatbelt tightly fastened. I'll let you know when we're through it.",
  "comandante.turbulencia.tormenta":
    "Ladies and gentlemen, this is your captain. There are storms along our route today. The radar shows us where they are and we'll fly around them, but the air will be bumpy for most of the flight. The seatbelt sign will stay on: please remain seated with your seatbelt fastened.",
  "comandante.turbulencia.pirep":
    "Ladies and gentlemen, this is your captain. An aircraft ahead of us has let us know by radio that there's turbulence further on. Thanks to that report we can get ready: please return to your seat and fasten your seatbelt. Pilots look out for each other.",
  "comandante.turbulencia.paso":
    "Ladies and gentlemen, we're through it and it's smooth again. We're switching off the seatbelt sign: you're free to move about, but while you're seated, please keep it fastened.",
  "comandante.turbulencia.pasoBajando":
    "Ladies and gentlemen, we're through the turbulence. The seatbelt sign stays on because we've started our descent.",
  "comandante.turbulencia.sentados.moderada":
    "Ladies and gentlemen, this is your captain. There's moderate turbulence ahead, so it will get quite bumpy for a while. That's normal, and the aircraft is built for it. Please stay seated with your seatbelt securely fastened.",
  "comandante.turbulencia.moderada.sinTripulacion":
    "Ladies and gentlemen, this is your captain. There's moderate turbulence ahead, so it will get quite bumpy for a while. That's normal, and the aircraft is built for it. Please return to your seat, fasten your seatbelt securely and put away anything loose.",
  "comandante.turbulencia.ahora.moderada.sinTripulacion":
    "Ladies and gentlemen, this is your captain. We're going through some moderate turbulence that we couldn't see coming: it doesn't show on the radar. It's normal, and the aircraft is built for it. Please return to your seat and fasten your seatbelt securely.",
  "comandante.turbulencia.otraVez.moderada.sinTripulacion":
    "Ladies and gentlemen, more turbulence is coming, a bit bumpier this time. Same as before: everyone seated with seatbelts securely fastened.",
  "comandante.cinturon.porque":
    "A tip from your captain: even when the seatbelt sign is off, keep your seatbelt loosely fastened while you're seated. Sometimes turbulence comes without warning, and your seatbelt is what keeps you safely in your seat.",

  /*
   * La bienvenida, siempre distinta, y lo que cuenta la comandante en un
   * crucero largo. La voz va grabada en castellano; esto es lo que se lee en
   * la tira. Ver `audio/bienvenidas.ts` y `audio/momentos-de-crucero.ts`.
   */
  "comandante.bienvenida.saludo.pasajeros.dias":
    "Good morning, ladies and gentlemen. This is Captain Jazlyn speaking.",
  "comandante.bienvenida.saludo.pasajeros.tardes":
    "Good afternoon, ladies and gentlemen. This is Captain Jazlyn speaking.",
  "comandante.bienvenida.saludo.pasajeros.noches":
    "Good evening, ladies and gentlemen. This is Captain Jazlyn speaking.",
  "comandante.bienvenida.saludo.cabina.dias":
    "A very good morning from the flight deck: this is Captain Jazlyn.",
  "comandante.bienvenida.saludo.cabina.tardes":
    "A very good afternoon from the flight deck: this is Captain Jazlyn.",
  "comandante.bienvenida.saludo.cabina.noches":
    "A very good evening from the flight deck: this is Captain Jazlyn.",
  "comandante.bienvenida.saludo.chicos.dias":
    "Ladies and gentlemen, and our youngest passengers: good morning! This is Captain Jazlyn speaking.",
  "comandante.bienvenida.saludo.chicos.tardes":
    "Ladies and gentlemen, and our youngest passengers: good afternoon! This is Captain Jazlyn speaking.",
  "comandante.bienvenida.saludo.chicos.noches":
    "Ladies and gentlemen, and our youngest passengers: good evening! This is Captain Jazlyn speaking.",
  "comandante.bienvenida.gracia.1":
    "Ladies and gentlemen, this is Captain Jazlyn, speaking from the office with the best view on the whole plane.",
  "comandante.bienvenida.gracia.2":
    "Ladies and gentlemen, hello: this is Captain Jazlyn. We've checked everything, the plane is ready, and so am I.",
  "comandante.bienvenida.gracia.3":
    "Ladies and gentlemen, this is Captain Jazlyn. I have the best job in the world, and today it's flying all of you.",
  "comandante.bienvenida.a.local":
    "Welcome aboard. Today we're taking a trip around the area and coming right back here.",
  "comandante.bienvenida.a.pettirossi": "Welcome aboard this flight to Asunción.",
  "comandante.bienvenida.a.guarani": "Welcome aboard this flight to Ciudad del Este.",
  "comandante.bienvenida.a.encarnacion": "Welcome aboard this flight to Encarnación.",
  "comandante.bienvenida.a.concepcion": "Welcome aboard this flight to Concepción.",
  "comandante.bienvenida.a.pedro-juan": "Welcome aboard this flight to Pedro Juan Caballero.",
  "comandante.bienvenida.a.estigarribia": "Welcome aboard this flight to Mariscal Estigarribia.",
  "comandante.bienvenida.a.ayolas": "Welcome aboard this flight to Ayolas.",
  "comandante.bienvenida.a.pilar": "Welcome aboard this flight to Pilar.",
  "comandante.bienvenida.a.yvytu-rape":
    "Welcome aboard this flight to Yvytu Rape, the Granja Óga airstrip.",
  "comandante.bienvenida.a.tenerife-norte": "Welcome aboard this flight to Tenerife North.",
  "comandante.bienvenida.a.tenerife-sur": "Welcome aboard this flight to Tenerife South.",
  "comandante.bienvenida.a.gran-canaria": "Welcome aboard this flight to Gran Canaria.",
  "comandante.bienvenida.a.lanzarote": "Welcome aboard this flight to Lanzarote.",
  "comandante.bienvenida.a.fuerteventura": "Welcome aboard this flight to Fuerteventura.",
  "comandante.bienvenida.a.la-palma": "Welcome aboard this flight to La Palma.",
  "comandante.bienvenida.a.el-hierro": "Welcome aboard this flight to El Hierro.",
  "comandante.bienvenida.a.la-gomera": "Welcome aboard this flight to La Gomera.",
  "comandante.bienvenida.detalle.local":
    "Welcome aboard. We're not going far today: a trip around to see everything from above, and then right back here.",
  "comandante.bienvenida.detalle.pettirossi":
    "Welcome aboard: today we're flying you to Asunción, the capital, on the banks of the Paraguay River.",
  "comandante.bienvenida.detalle.guarani":
    "Welcome aboard: today we're flying you to Ciudad del Este, the second-largest city in the country.",
  "comandante.bienvenida.detalle.encarnacion":
    "Welcome aboard: today we're flying you to Encarnación, the capital of Itapúa, on the banks of the Paraná.",
  "comandante.bienvenida.detalle.concepcion":
    "Welcome aboard: today we're flying you north, to Concepción, on the banks of the Paraguay River.",
  "comandante.bienvenida.detalle.pedro-juan":
    "Welcome aboard: today we're flying you to Pedro Juan Caballero, right on the border with Brazil.",
  "comandante.bienvenida.detalle.estigarribia":
    "Welcome aboard: today we're flying you to Mariscal Estigarribia, in the heart of the Chaco.",
  "comandante.bienvenida.detalle.ayolas":
    "Welcome aboard: today we're flying you to Ayolas, next to the Yacyretá dam.",
  "comandante.bienvenida.detalle.pilar":
    "Welcome aboard: today we're flying you to Pilar, in Ñeembucú, the land of wetlands.",
  "comandante.bienvenida.detalle.yvytu-rape":
    "Welcome aboard: today we're flying you to Yvytu Rape, the Granja Óga grass airstrip.",
  "comandante.bienvenida.detalle.tenerife-norte":
    "Welcome aboard: today we're flying you to Tenerife North, in La Laguna.",
  "comandante.bienvenida.detalle.tenerife-sur":
    "Welcome aboard: today we're flying you to Tenerife South, on the island of Mount Teide.",
  "comandante.bienvenida.detalle.gran-canaria":
    "Welcome aboard: today we're flying you to Gran Canaria, an almost round island with its summit in the middle.",
  "comandante.bienvenida.detalle.lanzarote":
    "Welcome aboard: today we're flying you to Lanzarote, the island of volcanoes.",
  "comandante.bienvenida.detalle.fuerteventura":
    "Welcome aboard: today we're flying you to Fuerteventura, the island closest to Africa.",
  "comandante.bienvenida.detalle.la-palma":
    "Welcome aboard: today we're flying you to La Palma, the island of telescopes.",
  "comandante.bienvenida.detalle.el-hierro":
    "Welcome aboard: today we're flying you to El Hierro, the westernmost island of Spain.",
  "comandante.bienvenida.detalle.la-gomera":
    "Welcome aboard: today we're flying you to La Gomera, the island where people talk by whistling.",
  "comandante.bienvenida.cierre.disfruten": "Sit back, get comfortable and enjoy the flight.",
  "comandante.bienvenida.cierre.gracias":
    "Thank you for flying with us, and have a lovely trip.",
  "comandante.bienvenida.cierre.acomodense": "Make yourselves comfortable: we'll be on our way shortly.",
  "comandante.mitad.camino":
    "Ladies and gentlemen, this is your captain again: we're now halfway there.",
  "comandante.mitad.viaje":
    "Ladies and gentlemen, this is your captain with a quick update: we're past the halfway point of our trip.",
  "comandante.mitad.parte": "Here's the latest weather report from our destination.",
  "comandante.chicos.primeraVez":
    "Ladies and gentlemen, this is your captain. A special hello to anyone flying for the very first time today: that feeling in your tummy when the plane goes up or down is perfectly normal, and we all felt it our first time.",
  "comandante.chicos.tripulacion":
    "Ladies and gentlemen, this is your captain. A big hello to all the kids travelling with us today: you're now part of the crew, and your job is to keep an eye on the sky through the window.",
  "comandante.chicos.aterrizar":
    "Ladies and gentlemen, this is your captain. A hello to our youngest passengers and to anyone on a plane for the first time: welcome to the sky. When we come down, look out of the window and watch everything grow big again.",
  "comandante.curiosidad.alas":
    "Ladies and gentlemen, something for those of you by the window: if you look at the wing, you'll see it bent slightly upwards. That's the air holding us up, pushing on it. It's made to do that, so don't worry.",
  "comandante.curiosidad.rayas":
    "Ladies and gentlemen, a fun fact from your captain: the white lines some planes leave in the sky are clouds. The water vapour coming out of the engines freezes in the cold, and stays drawn up there.",
  "comandante.curiosidad.ventanilla":
    "Ladies and gentlemen, a secret about the windows: many have a tiny hole near the bottom. It's not a fault: it lets the outer pane take all the pressure, and keeps the inner one from fogging up.",
  "comandante.curiosidad.ingles":
    "Ladies and gentlemen, a fun fact from your captain: English is the language of aviation. A pilot from any country can speak English with the tower at any international airport, and they understand each other.",
  "comandante.curiosidad.llave":
    "Ladies and gentlemen, a secret from the flight deck: planes don't have a key to start them, like cars do. They're started with switches, following a checklist, step by step.",
  "comandante.curiosidad.viento":
    "Ladies and gentlemen, did you know that planes take off and land into the wind? With the wind on the nose, the plane needs less speed over the ground before the air lifts it, so it needs less runway.",
  "vuelo.alturaDeLaTorre":
    "The tower gave us how high to climb. I set it in the altitude window, in magenta: we climb up to there and stay.",
  "vuelo.alturaDeLaTorreRaya":
    "The tower tells us how high to climb: up to the line on the altitude.",
  "vuelo.otraAlturaDeLaTorre": "The tower lets us climb a bit more. The new altitude is already set.",
  "vuelo.cruce.comprobala":
    "Now you check it: tap the window and see if it says the same as the tower. One sets it and the other looks at it: if one gets it wrong, the other sees it.",
  "vuelo.alturaDeLaTorreRayaYMarca":
    "The tower tells us how high to climb: up to the line on the altitude. And the speed on the pink mark.",
  "vuelo.alturaDeLaTorreYMarca":
    "The tower gave us how high to climb. I set it in the altitude window, in magenta: we climb up to there with the speed on the pink mark, and stay.",
  "vuelo.tonoDeAltitudCerca":
    "That tone means we're nearly at the ALT window altitude. That's where we level off.",
  "vuelo.tonoDeAltitudFuera":
    "That tone means we've drifted off the ALT window altitude. Ease back to it, gently.",
  "vuelo.masAltoQueElPlan":
    "We're higher than the plan: there's more to come down, so we'll start down earlier.",
  "palabra.aBajar": "Descend",
  "vuelo.mandanFrustrar": "Runway occupied: go around and rejoin the circuit",
  "vuelo.vueltaPorTuSalida":
    "The tower asks us for a full turn: a plane is waiting to take off right where we'll leave the runway. We go round, it takes off, and we come back.",
  "vuelo.vueltaHecha": "Full turn done. Now we head back to the runway.",
  "vuelo.alAirePorTuSalida":
    "A plane is waiting to take off right where we'd leave the runway. We climb, it takes off, and we come back round the circuit.",
  "vuelo.permisoAnulado":
    "The tower had cleared us to land, but a plane got onto the runway. With the runway occupied we don't land: we climb and come back round the circuit.",
  "hud.cotaDeLaPista":
    "The runway we're heading to is {cota} above sea level: what the altimeter reads minus that is how high you are above it",
  "vuelo.cotaDeLaPista":
    "Look at the chart: next to the runway it says how high it is above the sea. What the altimeter reads minus that is how high we are above the runway, and that's what the minimums are set from",
  "vuelo.sinPermisoEnLosMinimos":
    "The tower didn't clear you to land. No clearance, no landing: go around and rejoin the circuit",
  "percance.ocupada": "The runway was occupied and you were told to go around",
  "vuelo.puedeVolver": "Cleared to try again",
  "vuelo.puedeAterrizar": "The tower clears you to land",
  "vuelo.puedeVolverSinTorre": "The runway is clear again: try again",
  "vuelo.puedeAterrizarSinTorre": "Now it's fine: you can land",
  "vuelo.puedeAterrizarAfis": "The runway is free: if you're set up, land",
  "vuelo.frustrada": "Well done! You went around. Try again",
  "vuelo.aroAlto": "You are high for the runway. Come down a little",
  "vuelo.aroBajo": "You are low for the runway. Climb a little",
  "vuelo.corregido": "That is it! Right on the glide path now",
  "circuito.subida": "Climb straight ahead",
  "circuito.cruzado": "Turn left onto crosswind: we are going back to land",
  "circuito.encola": "Downwind: fly beside the runway, keeping it on your left",
  "circuito.cruzado.derecha": "Turn right onto crosswind: we are going back to land",
  "circuito.encola.derecha": "Downwind: fly beside the runway, keeping it on your right",
  "circuito.base": "Turn base and start down: we are landing now",
  "vuelo.papiAlto": "Whites: you are high, come down",
  "vuelo.lentoYBajo": "You are slow: add power",
  "vuelo.papiBajo": "Reds: you are low, climb",
  "vuelo.papiBien": "Two red, two white: on the glide path",
  "vuelo.apapiBien": "One red, one white: on the glide path",
  "vuelo.consejo.masGas":
    "A little more power, up to the pink mark on the speed. Keep the nose still.",
  "vuelo.consejo.menosGas": "A little less power, down to the pink mark on the speed.",
  "vuelo.consejo.narizAbajoPapi":
    "Nose a little down, until you see two white and two red on the four lights beside the runway.",
  "vuelo.consejo.narizArribaPapi":
    "Nose a little up, until you see two white and two red on the four lights beside the runway.",
  "vuelo.consejo.narizAbajoApapi":
    "Nose a little down, until you see one white and one red on the two lights beside the runway.",
  "vuelo.consejo.narizArribaApapi":
    "Nose a little up, until you see one white and one red on the two lights beside the runway.",
  "vuelo.consejo.masGasApapi":
    "A little low for the runway: a touch of power, nose still, until you see one white and one red on the two lights beside the runway.",
  "vuelo.consejo.menosGasApapi":
    "A little high for the runway: a little less power, nose still, until you see one white and one red on the two lights beside the runway.",
  "vuelo.consejo.narizAbajoSenda":
    "Nose a little down, until the pink diamond, the one next to the altitude, is in the middle.",
  "vuelo.consejo.narizArribaSenda":
    "Nose a little up, until the pink diamond, the one next to the altitude, is in the middle.",
  "vuelo.consejo.narizArribaRitmo":
    "Nose a little up: we come down softer, to the pink mark on the vertical speed.",
  "vuelo.consejo.narizArribaSuave": "Nose a little up, to come down softer.",
  "vuelo.consejo.aerofrenos": "A little speed brake, down to the pink mark on the speed.",
  "vuelo.consejo.aerofrenos.sinVer": "A little speed brake, to slow down.",
  "vuelo.consejo.nivelarPerfil":
    "We're a little below the profile: come down softer, or level off a moment, until the pink diamond, the one next to the altitude, reaches the middle.",
  "vuelo.consejo.nivelarPerfil.sinVer":
    "We're a little below the profile: come down softer, or level off a moment.",
  "vuelo.consejo.narizAbajoPerfil":
    "We're above the profile: nose a little down, until the pink diamond, the one next to the altitude, reaches the middle.",
  "vuelo.consejo.aerofrenosPerfil":
    "We're above the profile and the plane is already coming down as fast as it can: speed brakes out, until the pink diamond, the one next to the altitude, reaches the middle.",
  "vuelo.consejo.aerofrenosPerfil.sinVer":
    "We're above the profile and the plane is already coming down as fast as it can: speed brakes out.",
  "vuelo.consejo.masGasPerfil":
    "We're a little below the profile: a touch of power, to come down softer, until the pink diamond, the one next to the altitude, reaches the middle.",
  "vuelo.consejo.masGasPerfil.sinVer":
    "We're a little below the profile: a touch of power, to come down softer.",
  "vuelo.consejo.menosGasPerfil":
    "We're above the profile: a little less power, to come down more, until the pink diamond, the one next to the altitude, reaches the middle.",
  "vuelo.consejo.menosGasPerfil.sinVer":
    "We're above the profile: a little less power, to come down more.",
  "vuelo.consejo.masGasPapi":
    "A little low for the runway: a touch of power, nose still, until you see two white and two red on the four lights beside the runway.",
  "vuelo.consejo.masGasSenda":
    "A little low: a touch of power, nose still, until the pink diamond, the one next to the altitude, is in the middle.",
  "vuelo.consejo.masGasSenda.sinVer": "A little low: a touch of power, nose still.",
  "vuelo.consejo.menosGasPapi":
    "A little high for the runway: a little less power, nose still, until you see two white and two red on the four lights beside the runway.",
  "vuelo.consejo.menosGasSenda":
    "A little high: a little less power, nose still, until the pink diamond, the one next to the altitude, is in the middle.",
  "vuelo.consejo.menosGasSenda.sinVer": "A little high: a little less power, nose still.",
  "vuelo.consejo.masGasSuave":
    "We're coming down too steeply: a touch of power, to come down softer.",
  "vuelo.consejo.narizAbajoMarca":
    "We're slow: nose a touch down, up to the pink mark on the speed.",
  "vuelo.consejo.narizArribaMarca":
    "We're fast: nose a touch up, down to the pink mark on the speed.",
  "vuelo.consejo.narizArribaMarca.sinVer": "We're fast: nose a touch up.",
  "palabra.masGas": "More power",
  "palabra.menosGas": "Less power",
  "palabra.narizArriba": "Nose up",
  "palabra.narizAbajo": "Nose down",
  "vuelo.paso.subir": "We climb up to the height line, at the speed of the pink mark.",
  "vuelo.paso.subir.sinVer": "Now we climb up to our height.",
  "vuelo.paso.acelerarGas": "Now we can go faster: more power, up to the pink mark on the speed.",
  "vuelo.paso.acelerarGas.sinVer": "Now we can go faster: more power.",
  "vuelo.paso.acelerarNariz":
    "Now we can go faster: nose a little down, up to the pink mark on the speed.",
  "vuelo.paso.acelerarNariz.sinVer": "Now we can go faster: nose a little down.",
  "vuelo.paso.frenarGas": "Now we slow down: less power, down to the pink mark on the speed.",
  "vuelo.paso.frenarAerofrenos":
    "Now we slow down: a little speed brake, down to the pink mark on the speed.",
  "vuelo.paso.frenarAerofrenos.sinVer": "Now we slow down: a little speed brake.",
  "vuelo.paso.frenarNariz":
    "Now we slow down: nose a little up, which slows us, down to the pink mark on the speed.",
  "vuelo.paso.frenarNariz.sinVer": "Now we slow down: nose a little up, which slows us.",
  "vuelo.paso.mantener":
    "The pink mark on the speed moved, and we're right there already: we keep it like this.",
  "vuelo.paso.marcaDelAutomatico":
    "The pink mark on the speed moved: the autopilot takes the engines there. Watch the lever move.",
  "vuelo.paso.marcaDelAutomatico.sinVer":
    "Our speed changed: the autopilot handles the engines by itself. Watch the lever move.",
  "vuelo.paso.crucero":
    "We're up: cruise power, to the mark on the engine. That takes us to the speed of the pink mark.",
  "vuelo.paso.crucero.sinVer": "We're up: cruise power, to the mark on the engine.",
  "vuelo.paso.cruceroConAutomatico":
    "We're up: cruise power, to the mark on the engine. And if you like, switch on the autopilot: it's the button that's pulsing.",
  "vuelo.paso.cruceroConGases":
    "We're up. The autopilot sets cruise power: watch the lever go by itself to the engine mark.",
  "vuelo.paso.cruceroSolo":
    "We're up, and the plane stays at this height by itself: it's a help for learning. Now cruise power, to the mark on the engine.",
  "vuelo.paso.cruceroSolo.sinVer":
    "We're up, and the plane stays at this height by itself: it's a help for learning. Now cruise power.",
  "vuelo.paso.cruceroSoloConAutomatico":
    "We're up, and the plane stays at this height by itself: it's a help for learning. Cruise power, to the mark on the engine; and if you like, switch on the autopilot: it's the button that's pulsing.",
  "vuelo.paso.bajar": "We start down: less power, and we come down gently to the height line.",
  "vuelo.paso.bajarConAutomatico":
    "We start down. The autopilot follows the path down to the height line: you check the speed stays on the pink mark.",
  "vuelo.paso.nivelar":
    "We've reached the height line: we stay here, level, until the glide path comes to meet us.",
  "vuelo.paso.nivelar.sinVer":
    "We're at our height: we stay here, level, until the glide path comes to meet us.",
  "vuelo.paso.flaps1": "First flaps, one notch, and to the pink mark on the speed.",
  "vuelo.paso.flaps2": "Another notch of flaps, and to the pink mark on the speed.",
  "vuelo.paso.flaps3": "Landing flaps, all the way down, and to the pink mark on the speed.",
  "vuelo.paso.tren": "Gear down: we're about to land.",
  "vuelo.paso.recogerAerofrenos": "We're at the pink mark on the speed: speed brakes in.",
  "vuelo.paso.recogerAerofrenos.sinVer": "We're at the right speed: speed brakes in.",
  "vuelo.paso.senda": "We're on final: nose along the glide path, and the speed on the pink mark.",
  "vuelo.paso.senda.sinVer": "We're on final: nose along the glide path.",
  "vuelo.paso.sendaConGases":
    "We're on final. The plane holds the power, for the pink mark on the speed: you fly the nose along the glide path.",
  "vuelo.paso.sendaConGases.sinVer":
    "We're on final. The plane holds the power: you fly the nose along the glide path.",
  "vuelo.paso.sendaConAyuda":
    "We're on final. I'll hold the power, for the pink mark on the speed: you fly the nose along the glide path.",
  "vuelo.paso.sendaConAyuda.sinVer":
    "We're on final. I'll hold the power: you fly the nose along the glide path.",
  "vuelo.paso.gasTuyo": "You moved the throttle: now the speed is yours, to the pink mark.",
  "vuelo.paso.gasTuyo.sinVer": "You moved the throttle: now the speed is yours.",
  "vuelo.paso.velocidad": "That's {n} kilometres per hour.",
  "palabra.crucero": "Cruise",
  "palabra.nivela": "Level off",
  "palabra.laSenda": "Glide path",
  "vuelo.paso.cotaAlMar":
    "The runway we're going to is almost at sea level: what the altimeter shows is nearly all we still have to come down.",
  "vuelo.paso.cotaEnAlto":
    "The runway we're going to is higher than the sea: what we still have to come down is what the altimeter shows minus the runway's number, the one under the altitude.",
  "palabra.pista": "Runway",
  "palabra.asi": "Steady",
  "palabra.alViento": "Into the wind!",
  "palabra.elRumbo": "Heading",
  "palabra.aerofrenosAdentro": "Speed brakes in",
  "hud.gasDelAvion": "The plane holds the power",
  "hud.gasDeLaAyuda": "The instructor holds the power",
  "vuelo.bulto": "No way through: there is a building",
  "pausa.titulo": "The flight is paused",
  "pausa.seguir": "Keep flying",
  "pausa.reiniciar": "Start again",
  "pausa.hangar": "Back to the hangar",
  "hud.pausa": "Pause the game",
  "hud.adelantar": "Fast-forward the trip",
  "hud.camara": "Change view",
  "hud.gafas": "Sunglasses",
  "hud.fisica": "Physics glasses: see the forces that move the plane",
  "hud.fisica.aoa": "angle of attack",
  "hud.fisica.potencia.corta": "Power",
  "hud.fisica.potencia": "power to fly level",
  "hud.fisica.potencia.aFondo": "full throttle",
  "hud.gira": "Turn your screen sideways",
  "hud.bajarCuadro": "Lower the panel",
  "hud.armaAerofrenos": "Arm the speed brakes and autobrake",
  "hud.aerofrenosArmados": "Speed brakes and autobrake armed: I did it",
  "hud.terrInhibitApagado":
    "TERR INHIBIT: the airplane doesn't know this runway, so I switched off its warning about hills ahead",
  "hud.terrInhibitPrendido": "Far from that runway now: the airplane warns about hills ahead again",
  "hud.anillo": "Sinking into your own rotor's downwash: cyclic forward and pick up speed",
  "hud.altitudMaxima": "Above the highest altitude this airplane is approved for: ease down a little",
  "hud.pulsaTerrInhibit": "This runway isn't in the TAWS database: press TERR INHIBIT",
  "hud.sueltaTerrInhibit": "More than fifteen miles from the runway: press TERR INHIBIT again",
  "hud.pilotoAutomatico": "Autopilot",
  "hud.fma.velocidad": "thrust to the bug",
  "hud.fma.empuje": "climb thrust",
  "hud.fma.ralenti": "thrust at idle",
  "hud.fma.rumboFijo": "current heading",
  "hud.fma.rumboMarcado": "selected heading",
  "hud.fma.eje": "runway centreline",
  "hud.fma.alturaFija": "holds altitude",
  "hud.fma.ritmo": "set climb rate",
  "hud.fma.nariz": "nose to the bug",
  "hud.fma.senda": "on the path",
  "hud.fma.sendaDeLaPista": "runway glide path",
  "hud.trimArriba": "Trim, nose up",
  "hud.trimAbajo": "Trim, nose down",
  "version.nueva": "A new version is ready",
  "avion.noCabeAqui": "No other aircraft fits on this runway",
  "avion.cambiarParado": "Stop on the ground to change aircraft",
  "hud.mandarCinturon": "Seatbelt sign",
  "hud.baliza": "Beacon",
  "hud.subirCuadro": "Raise the panel",
  "hud.telGrande": "Show the screen big",
  "hud.altBajar": "Lower the selected altitude",
  "hud.altSubir": "Raise the selected altitude",
  "hud.volumen": "Volume",
  "hud.menu": "More buttons",
  "hud.pantallaCompleta": "Full screen",
  "hud.salirPantallaCompleta": "Exit full screen",
  "inicio.pasos": "To play full screen: tap Share (or “•••”, then Share), then “Add to Home Screen”.",
  "inicio.cerrar": "Close",
  "teclas.queTocan": "The key to press",
  "teclas.yaMeLoAprendi": "Got it, don't show again",
  "teclas.yaLaSe": "Got it",
  "ajustes.teclasQueTocan": "The keys you already learned are no longer shown.",
  "ajustes.teclasQueTocan.volver": "Show them again",
  "ajustes.explicacionDelParte": "The weather card is no longer explained out loud.",
  "ajustes.explicacionDelParte.volver": "Explain it again",
  "ajustes.explicacionDeLasTeclas": "The keys screen is no longer explained out loud.",
  "ajustes.explicacionDeLasTeclas.volver": "Explain it again",
  "ajustes.explicacionDelFinal": "The end-of-flight screen is no longer explained out loud.",
  "ajustes.explicacionDelFinal.volver": "Explain it again",
  "ajustes.explicacionDeLaConsola": "The seat screen is no longer explained out loud.",
  "ajustes.explicacionDeLaConsola.volver": "Explain it again",
  "ajustes.explicacionDeLaCruz": "The Southern Cross game is no longer explained out loud.",
  "ajustes.explicacionDeLaCruz.volver": "Explain it again",
  "ajustes.explicacionDelAdelanto": "The fast-forward button is no longer explained out loud.",
  "ajustes.explicacionDelAdelanto.volver": "Explain it again",
  "ajustes.explicacionDelTractor": "Being towed back to the line is no longer explained out loud.",
  "ajustes.explicacionDelTractor.volver": "Explain it again",
  "ajustes.explicacionDeVolverACasa": "The home arrow is no longer explained out loud when you fly too far.",
  "ajustes.explicacionDeVolverACasa.volver": "Explain it again",
  "ajustes.inicio":
    "On iPhone, the game runs full screen when opened from its icon: in Safari tap Share (or “•••”, then Share), choose “Add to Home Screen” and open it from there.",
  "gafas.ganadas": "Your sunglasses!",
  "gafas.puestas": "Sunglasses on",
  "gafas.quitadas": "Sunglasses off",
  "fin.horas": "Your flying time",
  "fin.llegaste": "You made it! You are home",
  "fin.bien": "Good flight!",
  "fin.muyBien": "Great flight!",
  "fin.otra": "Fly again",
  "rotulo.seguir": "Fly on to {campo}",

  // The next flight: where this aircraft goes on to. See `invitarAlSiguiente`.
  "comandante.sigue.pettirossi":
    "And for those continuing with us: this same aircraft goes on next to Asunción.",
  "comandante.sigue.guarani":
    "And for those continuing with us: this same aircraft goes on next to Ciudad del Este.",
  "comandante.sigue.encarnacion":
    "And for those continuing with us: this same aircraft goes on next to Encarnación.",
  "comandante.sigue.concepcion":
    "And for those continuing with us: this same aircraft goes on next to Concepción.",
  "comandante.sigue.pedro-juan":
    "And for those continuing with us: this same aircraft goes on next to Pedro Juan Caballero.",
  "comandante.sigue.estigarribia":
    "And for those continuing with us: this same aircraft goes on next to Mariscal Estigarribia.",
  "comandante.sigue.ayolas":
    "And for those continuing with us: this same aircraft goes on next to Ayolas.",
  "comandante.sigue.pilar":
    "And for those continuing with us: this same aircraft goes on next to Pilar.",
  "comandante.sigue.yvytu-rape":
    "And for those continuing with us: this same aircraft goes on next to Yvytu Rape, the Granja Óga airstrip.",
  "comandante.sigue.tenerife-norte":
    "And for those continuing with us: this same aircraft goes on next to Tenerife North.",
  "comandante.sigue.tenerife-sur":
    "And for those continuing with us: this same aircraft goes on next to Tenerife South.",
  "comandante.sigue.gran-canaria":
    "And for those continuing with us: this same aircraft goes on next to Gran Canaria.",
  "comandante.sigue.lanzarote":
    "And for those continuing with us: this same aircraft goes on next to Lanzarote.",
  "comandante.sigue.fuerteventura":
    "And for those continuing with us: this same aircraft goes on next to Fuerteventura.",
  "comandante.sigue.la-palma":
    "And for those continuing with us: this same aircraft goes on next to La Palma.",
  "comandante.sigue.el-hierro":
    "And for those continuing with us: this same aircraft goes on next to El Hierro.",
  "comandante.sigue.la-gomera":
    "And for those continuing with us: this same aircraft goes on next to La Gomera.",

  // And in the light aircraft, the instructor, sitting next to you.
  "seguir.pettirossi": "Shall we keep flying? From here we can go on to Asunción.",
  "seguir.guarani": "Shall we keep flying? From here we can go on to Ciudad del Este.",
  "seguir.encarnacion": "Shall we keep flying? From here we can go on to Encarnación.",
  "seguir.concepcion": "Shall we keep flying? From here we can go on to Concepción.",
  "seguir.pedro-juan": "Shall we keep flying? From here we can go on to Pedro Juan Caballero.",
  "seguir.estigarribia": "Shall we keep flying? From here we can go on to Mariscal Estigarribia.",
  "seguir.ayolas": "Shall we keep flying? From here we can go on to Ayolas.",
  "seguir.pilar": "Shall we keep flying? From here we can go on to Pilar.",
  "seguir.yvytu-rape": "Shall we keep flying? From here we can go on to Yvytu Rape, the Granja Óga airstrip.",
  "seguir.tenerife-norte": "Shall we keep flying? From here we can go on to Tenerife North.",
  "seguir.tenerife-sur": "Shall we keep flying? From here we can go on to Tenerife South.",
  "seguir.gran-canaria": "Shall we keep flying? From here we can go on to Gran Canaria.",
  "seguir.lanzarote": "Shall we keep flying? From here we can go on to Lanzarote.",
  "seguir.fuerteventura": "Shall we keep flying? From here we can go on to Fuerteventura.",
  "seguir.la-palma": "Shall we keep flying? From here we can go on to La Palma.",
  "seguir.el-hierro": "Shall we keep flying? From here we can go on to El Hierro.",
  "seguir.la-gomera": "Shall we keep flying? From here we can go on to La Gomera.",
  "fin.redondo": "A perfect flight. It does not get better",
  "vuelo.aterrizado": "Brake",
  "vuelo.abandonando": "Vacate the runway, someone is behind you",
  "vuelo.abandonandoSinPrisa": "No rush: vacate the runway and head home",
  "vuelo.abandonandoConLaBici":
    "No rush: vacate the runway and follow Jazlyn, who came to meet you on her bike",
  "vuelo.abandonandoSinTorre": "No rush: vacate the runway and taxi to the apron",
  "vuelo.pistaLibre": "Runway clear! Well done",
  "vuelo.aPlataforma": "Head back to your stand",
  "vuelo.enPuesto": "You made it. Shut the engine down",
  "vuelo.enPuesto.varios": "You made it. Shut the engines down",
  "vuelo.cortaMotores": "That's the cut-engines signal: shut the engine down",
  "vuelo.cortaMotores.varios": "That's the cut-engines signal: shut the engines down",
  "vuelo.apagado": "Flight complete!",
  "vuelo.fuera": "Back to the green line",
  "vuelo.roto": "We have a problem",
  "vuelo.rapido": "Too fast",
  "vuelo.sobrevelocidad": "Too fast: ease the power",
  "vuelo.sobrevelocidadAire": "Too fast for this altitude",
  "vuelo.trenPasado": "Too fast with the gear down: raise it",
  "vuelo.flapsPasados": "Too fast with flaps out: retract them",
  "vuelo.sobrevelocidad.suena":
    "That sound is the airplane: it's warning you that you're going faster than it can take. Ease the power.",
  "vuelo.sobrevelocidadAire.suena":
    "That sound is the airplane: it's warning you that, at this altitude, you're going faster than it can take. Ease the power.",
  "vuelo.planeoRapido.suena":
    "That sound is the airplane: it's warning you that you're going faster than it can take. Raise the nose a little.",
  "vuelo.flapsPasados.suena":
    "That sound is the airplane: it's warning you that you're too fast with the flaps out. Retract them.",
  "vuelo.trenPasado.suena":
    "That sound is the airplane: it's warning you that you're too fast with the gear down. Raise it.",
  "vuelo.pediFlaps": "Flaps down to slow",
  "vuelo.alivioDeFlaps":
    "The flaps went up one notch on their own: the aircraft protects them because we're fast. Slow down and they come back.",
  "vuelo.flapsTocados":
    "We went too fast with the flaps and they're damaged: they won't go past the first notch. The mechanic will check them on the ground.",
  "vuelo.flapsEnLaCarrera":
    "Flaps are better once off the runway: during the roll you could hit the gear lever by mistake.",
  "vuelo.flapsArribaAlSalir": "We're off the runway: now raise the flaps.",
  "vuelo.despuesDelAterrizaje":
    "After landing checklist: flaps up is yours; lights and transponder, I've got them.",
  "vuelo.alPuestoConFlaps":
    "We reached the stand with the flaps out. No problem: next time, raise them after leaving the runway.",
  "vuelo.flapsParaDespegar": "For takeoff, flaps down one notch: with them the wing lifts sooner.",
  "vuelo.flapsDeDespeguePuestos": "I set the takeoff flaps: one notch, so the wing lifts sooner.",
  "vuelo.recogeLosFlaps": "We're high and fast enough now: flaps up.",
  "vuelo.losFlapsLosSubiYo": "I raised the flaps: at this speed the wing doesn't need them any more.",
  "vuelo.avisoDeConfiguracion":
    "That sound is the airplane: it's telling us the takeoff flaps are missing. Throttle back and set one notch.",
  "vuelo.compensadorParaDespegar":
    "For takeoff, set the trim in the green band on the TRIM: then, when you let go, the plane keeps climbing.",
  "vuelo.compensadorDeDespeguePuesto":
    "I set the trim in the green band: so when you let go, the plane keeps climbing on its own.",
  "vuelo.listaRetomada":
    "We got interrupted in the middle of the checklist: that's how a step gets skipped without meaning to. That's why the checklist starts again from the top, and what's missing gets marked. And that's why, on takeoff, the cockpit only talks about the flight.",
  "vuelo.llamaLaTripulacion": "The cabin crew is calling: the cabin is secure.",
  "vuelo.avisoDeConfiguracionCompensador":
    "That sound is the airplane: it's telling us the trim isn't in the green band. Throttle back and set it for takeoff.",
  "palabra.compensador": "Trim",
  "palabra.llamada": "Call",
  "vuelo.despues.aerofrenos": "Speed brakes in: lever down.",
  "vuelo.despues.luces": "I'll do the lights: landing lights off, taxi light on.",
  "vuelo.despues.transpondedor": "And the transponder: TCAS to standby.",
  "palabra.luces": "Lights",
  "palabra.transpondedor": "Transponder",
  "palabra.flaps": "Flaps",
  "vuelo.meteElTren": "Gear up — it is slowing you down",
  "vuelo.armaLosAerofrenos":
    "Before landing, arm the speed brakes and autobrake: they come out by themselves when we touch down",
  "vuelo.losArmeYo": "I armed the speed brakes and autobrake, so we brake well when we touch down",
  "vuelo.terrInhibit.apagado":
    "The airplane doesn't know this runway, so I switched off its warning about hills ahead. If we get too low, it will still warn us.",
  "vuelo.terrInhibit.prendido": "We're far from that runway now: I switched the hill warning back on.",
  "vuelo.carga.suave": "What a gentle landing! The radio arrived like new.",
  "vuelo.carga.golpe":
    "The cargo felt that bump. With a gentle hand, what we carry travels calmly.",
  "vuelo.carga.rota":
    "The radio couldn't take so many bumps. That's all right: next time, a gentle hand and a slow touchdown.",
  "vuelo.carga.nevera.suave": "What a gentle landing! The cooler arrived like new.",
  "vuelo.carga.nevera.rota":
    "The cooler cracked with so many bumps. That's all right: next time, a gentle hand and a slow touchdown.",
  "vuelo.nevera.sinFrio":
    "The cooler has run out of cold. That blood goes back to the bank and another one goes out; next time, we leave without delay and fly straight.",
  "vuelo.anillo":
    "You're sinking into the air your own rotor pushes down, and it can't hold you there. More collective won't get you out: cyclic forward, pick up speed, and you're clear.",
  "vuelo.altitudMaxima":
    "We're above the highest altitude this airplane is approved for. Up here the air is so thin that its manual doesn't allow it: ease down a little.",
  "vuelo.salenLosFrenosDeTierra":
    "See that? The panels on the wing came up when we touched down: the wing stops holding the plane up and the wheels can brake",
  "vuelo.sinFrenosDeTierra":
    "The speed brakes didn't come out because they weren't armed: brake gently, the wheels carry almost no weight at first",
  "vuelo.quitaLaReversa": "We're slow now: stow the reversers",
  "vuelo.autofrenoSuelto": "You pressed the brakes: the autobrake let go, now you're braking",
  "vuelo.tormenta": "Storm ahead: go around it, don't fly through",
  "palabra.tormenta": "Storm",
  "vuelo.baches":
    "It's getting bumpy: that's the air, like waves on water. The plane is built for this. Keep flying, calmly.",
  "vuelo.turbulencia.despacio":
    "It's quite bumpy now: that's the air. In bumpy air we fly slower, because then each gust hits the wing less hard. A little less power.",
  "vuelo.turbulencia.despacioConGases":
    "It's quite bumpy now: that's the air. In bumpy air we fly slower, because then each gust hits the wing less hard. The autothrottle is already slowing us down: watch the lever move.",
  "palabra.despacio": "Slower",
  "vuelo.pirep":
    "Did you hear the radio? Another plane reported bumpy air ahead. Planes help each other out: that way the captain can warn everyone in advance.",
  "vuelo.reserva":
    "Into reserve fuel. Stay calm: we are going to the nearest airport, follow the arrow",
  "vuelo.reservaAqui": "We're into the reserve, but we have plenty to get there: we land here.",
  "vuelo.reservaMinimo":
    "We're getting short, so we tell the tower: minimum fuel. It's not an emergency: it tells them we can't wait.",
  "palabra.reserva": "Fuel",
  "vuelo.sinCombustible": "Out of fuel: glide to the runway",
  "palabra.sinCombustible": "No fuel",
  "vuelo.sinMotor":
    "We have no engine: nose down, hold this speed and head for that runway",
  "palabra.planea": "Glide",
  "vuelo.rotorBajo":
    "That sound means the rotor is turning slowly. Collective down: the air coming up gives it its revs back",
  "vuelo.rotorBajo.toma":
    "That sound means the rotor is turning more slowly. Right now that's normal: we use its spin to settle gently",
  "vuelo.planeoLento": "We are slow: lower the nose a little",
  "vuelo.planeoRapido": "We are fast: raise the nose a little, it takes us further",
  "vuelo.aire.frio":
    "It is zero degrees outside now. Every thousand metres we climb, about six and a half degrees colder: up high it is around fifty below zero.",
  "palabra.frio": "Cold",
  "vuelo.aire.crucero":
    "We are at cruise now. Up here the air is thin: the plane has less drag and burns less fuel. That is why planes fly so high.",
  "vuelo.aire.cruceroConCifras":
    "Look at the speed: the gauge shows less than we are really doing, because up here the air is thin. And thinner air means less drag and less fuel: that is why planes fly so high.",
  "vuelo.aire.bolsa":
    "The cabin climbs too, but slowly: it is now at about one thousand five hundred metres, even though the plane is much higher. That is why a bag of chips sealed on the ground puffs up here.",
  "vuelo.aire.oidos":
    "We are starting down, and the cabin comes down too. If your ears feel blocked, swallow or yawn and they will pop. And a bottle closed up high arrives squashed on the ground.",
  "vuelo.porque.esteril":
    "Did you notice? Now that we are going down, the captain has stopped telling us things. It is a pilots' rule: near the ground, the cockpit only talks about the flight, so nobody gets distracted.",
  "vuelo.porque.esterilConCifras":
    "Did you notice? Now that we are going down, the captain has stopped telling us things. It is the sterile cockpit rule: below ten thousand feet, about three thousand metres, climbing or descending, the cockpit only talks about the flight. It exists because chatting distracts you right when there is most work.",
  "vuelo.porque.nudos":
    "See the NM? They are nautical miles. Split the way round the Earth from pole to pole into degrees, and each degree into sixty minutes, and each minute is one mile: one thousand eight hundred and fifty-two metres. That is why on navigation charts one degree is sixty miles. And a knot is one mile per hour.",
  "vuelo.porque.platos":
    "Did you know the two pilots usually don't eat the same thing? When the meals come to the cockpit, each of them gets a different dish, so if some food is bad, it can't make both of them ill. On a plane everything is planned so that it never all fails at once.",
  "vuelo.porque.satelites":
    "See the dots along the way on the map? The plane keeps them stored, and it knows where it is from the satellites. That's how it follows the way even when you can't see anything outside.",
  "vuelo.porque.satelitesConCifras":
    "See the route's waypoints on the chart? The plane keeps each one stored, and it knows where it is by listening to at least four satellites. That's how it follows the route even when you can't see anything outside.",
  "vuelo.porque.rampa":
    "See how far from the runway we started coming down? We go down a very long, very gentle ramp, and reaching the bottom takes a lot of distance.",
  "vuelo.porque.rampaConCifras":
    "When do you start coming down? With a rule: three miles for every thousand feet you have to lose. So thirty miles from the runway, you're at about ten thousand feet above it.",
  "vuelo.porque.adsb":
    "Have you ever watched planes on a phone? This plane says all by itself, all the time, who it is and where it is, and antennas on the ground hear it. That thing you watch on the phone? Now it's you.",
  "vuelo.porque.adsbConCifras":
    "Have you ever watched planes on a phone? This plane says all by itself, once a second, who it is, where it is, how high and how fast it's going. Antennas on the ground hear it. That thing you watch on the phone? Now it's you.",
  "vuelo.porque.puntosCiegos":
    "Every instrument has something it can't see, and another covers it. Radar can't see bumpy air with no clouds: hence the seatbelt. The one that sees planes can't see the ground, and vice versa: we carry both. None sees the pitot cover: hence the walk-around.",
  "vuelo.inicioDeLaAproximacion":
    "This is where the approach begins. We flew away from the airport on purpose: the way in to land starts far out, so we reach the runway lined up and coming down gently. Now we turn back towards it.",
  "vuelo.cabinaSinPresion":
    "The cabin has lost pressure. Calmly: mask first, and we go down quickly to where we can breathe. Throttle to idle, speed brakes out and nose down.",
  "vuelo.cabinaSinPresionConTren":
    "The cabin has lost pressure. Calmly: mask first, and we go down quickly to where we can breathe. Throttle to idle, gear down and nose down.",
  "palabra.mascara": "Mask",
  "palabra.descensoDeEmergencia": "Emergency descent",
  "vuelo.primeroLaTuya.segundos":
    "The masks have dropped. Yours first, because at this altitude, without oxygen, you have only seconds to think clearly: half a minute or less. With yours on, you can help others.",
  "vuelo.primeroLaTuya.minuto":
    "The masks have dropped. Yours first, because at this altitude, without oxygen, you have about a minute to think clearly. With yours on, you can help others.",
  "vuelo.primeroLaTuya.minutos":
    "The masks have dropped. Yours first, because at this altitude, without oxygen, you have only a few minutes to think clearly. With yours on, you can help others.",
  "vuelo.yaSeRespira":
    "Well done: we can breathe here. We level off and head to the nearest airport, calmly. That is how real pilots practise it.",
  "palabra.yaSeRespira": "Breathable",
  "hangar.ejercicio.despresurizacion": "Cabin depressurization",
  "vuelo.laOtraPunta":
    "That is not the runway in use: today the wind says land from the other end",
  "palabra.otraPunta": "Other end",
  "vuelo.pistaDeHoy":
    "Today the wind comes from the other side: we land from the other end, not the usual one. Look at the runway you are given, not the one you expect to see. That is how even pilots who know make mistakes.",
  "palabra.pistaDeHoy": "Today's runway",
  "vuelo.pistaDeHoyConCifras": "Today we land on {hoy}, not on the usual {deSiempre}",
  "vuelo.decididoAntes":
    "The clouds are very low there today. We decide now, calmly: if you can't see the runway at minimums, we go around and fly to the other airport. That's what the extra fuel is for.",
  "palabra.decididoAntes": "No runway, go around",
  "vuelo.decididoAntesConCifras": "Minimums {minimos}: no runway, go around and go to {alterno}",
  "vuelo.decididoCumplido":
    "Well done! You did what we decided before: no runway, go around. Now we fly to the other airport: follow the arrow",
  "vuelo.zonaRestringida":
    "That hatched border is a restricted area: a national park. We don't fly over it. We go around.",
  "palabra.zonaRestringida": "Restricted area",
  "vuelo.zonaRestringidaConCifras": "{zona}, {limites}: go around it",
  "vuelo.dentroDeZona":
    "We're inside the restricted area. Nothing happens: we leave the shortest way, calmly.",
  "vuelo.calor": "It's hot: we'll need more runway to take off",
  "calor.tarjeta": "It's hot, {grados} °C: taking off needs {mas} % more runway",
  "calor.tarjetaCabina":
    "{grados} °C, density altitude {pies} ft: {mas} % longer takeoff run",
  "vuelo.salidaSiguiente":
    "You missed the exit. No problem: keep rolling to the next one",
  "palabra.salidaSiguiente": "Next one",
  "vuelo.sinRemontar":
    "The tower told us to roll down the runway first and turn around, to have more runway ahead. There is enough today anyway: keep going",
  "vuelo.sinRemontarNoAlcanza":
    "The tower told us to roll down the runway first and turn around: from here there is not enough runway to take off",
  "palabra.sinRemontar": "Turn around first",
  "vuelo.sinAutorizacion":
    "We started the take-off before the tower cleared us. You wait for that lined up, until the light turns steady green. The runway is ours: keep going, and next time, wait for it",
  "palabra.sinAutorizacion": "Without the green",
  "vuelo.dasPaso":
    "We stop here: another plane is coming the other way down that taxiway, and only one goes through at a time. We let it pass and carry on",
  "vuelo.dasPasoEmpujado":
    "We stop here: a tug is pushing that plane back, and its flashing red light means the engines are starting. We wait until it is let go",
  "vuelo.nuestroAvion": "Our plane is {indicativo}. That is what the tower calls us",
  "vuelo.alAireOtraPunta": "Not from that end: go around and come back to the other one",
  "vuelo.alAireVientoDeCola":
    "With a tailwind you will not stop in time: go around and come back to the other end",
  "vuelo.sacaElTren": "Gear down",
  "vuelo.bocinaDelTren":
    "That sound is the airplane: with low power and the gear up, it's warning you that you're about to land without wheels. Gear down.",
  "vuelo.bocinaDelTren.lejos":
    "That sound is the airplane: with low power and the gear up, it's warning you in case you're about to land. If you're not yet, add a little power and it stops.",
  "vuelo.bocinaDelTren.cercaDelSuelo":
    "That sound is the airplane: with low power close to the ground and the gear up, it's warning you that you're about to land without wheels. Gear down.",
  "vuelo.bocinaDelTren.flaps":
    "That sound is the airplane: with landing flaps and the gear up, it's warning you that you're about to land without wheels. Gear down.",
  "vuelo.trenEnElSuelo": "On the ground, the gear stays down",
  "vuelo.dontSink":
    "That sound is the airplane: it's warning you that you're losing height right after takeoff. Climb: after takeoff you don't go down.",
  "vuelo.glideslope":
    "That sound is the airplane: it's warning you that you're below the ILS glide path. Climb a little, until you're back on it.",
  "vuelo.tooLowGear":
    "That sound is the airplane: it's warning you that you're close to the ground with the gear up. If we're landing, gear down; if not, climb.",
  "vuelo.tooLowFlaps":
    "That sound is the airplane: it's warning you that you're close to the ground without landing flaps. If we're landing, put them all the way down; if not, climb.",
  "vuelo.tooLowTerrain":
    "That sound is the airplane: it's warning you that you're very close to the ground and you're not landing. Stop descending and climb a little.",
  "vuelo.windshear":
    "That sound is the airplane: it's warning of windshear. Full power and nose up, without touching the gear or the flaps.",
  "vuelo.autoinfo.porque":
    "There's no tower here, so we say on the radio where we are, so anyone nearby can hear us.",
  "vuelo.autoinfo.elegi": "There's no tower here: choose what we say on the radio, from where we are.",
  "vuelo.autoinfo.bien": "That's the one. That's how anyone nearby hears us.",
  "vuelo.autoinfo.otra": "It was the one with the green drawing: where we are now.",
  "autoinfo.titulo": "What we say on the radio",
  "autoinfo.glosa.alineando": "departing",
  "autoinfo.glosa.encola": "downwind",
  "autoinfo.glosa.base": "base",
  "autoinfo.glosa.final": "final",
  "autoinfo.glosa.libre": "runway vacated",
  "palabra.tren": "Gear",
  "palabra.aerofrenos": "Speed brakes",
  "palabra.terrInhibitApagado": "Off",
  "palabra.terrInhibitPrendido": "On",
  "palabra.anillo": "Forward!",
  "palabra.altitudMaxima": "Too high!",
  "vuelo.despacio": "Slow down",
  "vuelo.alto": "Stop here",
  "senalero.alto": "Wands crossed overhead: that means stop",
  "senalero.frenos": "Hand up, fist closed: set the parking brake",
  "senalero.calzos": "Wands together overhead: the chocks are in",
  "vuelo.teLoPasaste": "You went past. Brake and come back",
  "vuelo.yaPodesTocar": "You can touch down now",
  "vuelo.quitaElGas": "Throttle to idle",
  "vuelo.narizEnLaRecogida": "A little nose up",
  "vuelo.narizYQuitaElGas": "A little nose up, and throttle to idle",
  "palabra.narizYSinGas": "Nose up, idle",
  "palabra.sinGas": "Idle",
  "percance.coche": "You ran over the follow-me car",
  "percance.edificio": "You hit a building",
  "percance.fuera": "You touched down off the runway",
  "percance.golpe": "That landing was a thump",
  "percance.pasada": "You ran off the end of the runway",
  "percance.sinpermiso": "You entered the runway without clearance",
  "percance.sintren": "You touched down with the gear up",
  "percance.tren": "The gear broke rolling fast across the field",
  "percance.agua": "You touched the water, and without floats you sink",
  "percance.arbol": "You flew into a tree",
  "grado.aprendiz": "Student",
  "grado.piloto": "Pilot",
  "grado.comandante": "Captain",
  "grado.instructora": "Instructor",
  "cuaderno.title": "My logbook",
  "cuaderno.horas": "hours",
  "cuaderno.despegues": "take-offs",
  "cuaderno.aterrizajes": "landings",
  "cuaderno.frustradas": "go-arounds",
  "cuaderno.aerodromos": "airfields",
  "cuaderno.falta": "For {grado} you still need:",
  "cuaderno.completo": "That is all of them. Keep flying",
  "cuaderno.vuelos": "Your flights",
  "cuaderno.sellos": "Where you've been",
  "cuaderno.album": "Your stamps",
  "cuaderno.grados": "The ranks",
  "cuaderno.queEs": "What is this?",
  "cuaderno.sinInstructora": "Fly without the instructor",
  "cuaderno.sinInstructoraPuesta":
    "You fly without the instructor because you know how to look after yourself.",
  "cuaderno.sinInstructoraQuitada": "The instructor flies with you.",
  "cuaderno.sinInstructoraFalta": "To fly without the instructor you still need:",
  "sinInstructora.si": "Yes, without the instructor",
  "sinInstructora.no": "No, with the instructor",
  "vuelo.sinInstructora.pregunta": "Today you're flying without me. Is that how you want it?",
  "vuelo.sinInstructora.si": "Off you go. If there's any danger, I'll tell you.",
  "vuelo.sinInstructora.no": "All right: I'll fly with you today.",
  "vuelo.sinPermiso":
    "You went in without the green light. Wait for it next time",

  "hangar.pais.py": "Paraguay",
  "hangar.pais.es": "Spain",
  "hangar.pais.inventado": "Made up",
  "hangar.tramos": "Learning to fly",
  "hangar.misiones": "Going somewhere",
  "hangar.donde": "Where do you take off from?",
  "hangar.adonde": "Where are you going?",
  "hangar.vuelta": "Local flight",
  "hangar.combustible": "Fuel",
  "hangar.carga": "What are you taking?",
  "hoja.gente": "Passengers",
  "hoja.plan": "Trip fuel",
  "hoja.llenos": "Full tanks",
  "hoja.ficha": "It carries its usual load: we don't know what this plane weighs empty.",
  "hoja.cabe": "Fits!",
  "hoja.pesado": "Heavy",
  "hoja.corta": "Short",
  "hoja.nollega": "Too far",
  "hoja.cabe.largo": "Everything fits: under the maximum weight, with runway to spare.",
  "hoja.pesado.largo": "{kg} too heavy: leave {n} passengers on the ground, or pick a closer destination.",
  "hoja.pesado.uno": "{kg} too heavy: leave one passenger on the ground, or pick a closer destination.",
  "hoja.pesado.combustible": "{kg} too heavy, and it isn't the passengers: it's the fuel. Pick a closer destination.",
  "hoja.corta.largo": "Today it needs {pide} of runway and there are {hay}: take out load or fuel.",
  "hoja.dia.elev": "field elevation",
  "hoja.dia.oat": "temperature",
  "hoja.dia.calma": "calm wind",
  "hoja.dia.frente": "headwind",
  "hoja.dia.cola": "tailwind",
  "hoja.dia.sube": "runway uphill",
  "hoja.dia.baja": "runway downhill",
  "hoja.dia.llana": "level runway",
  "hoja.pesado.llenos": "With full tanks it is {kg} too heavy: load only the trip fuel.",
  "hoja.nollega.largo": "It can't make it with the reserve: the plan needs {pide} and the tanks hold {cabe}. Pick a closer destination.",
  "hoja.quitar": "Leave the extra passengers behind",
  "hoja.mascerca": "Pick a closer destination",
  "hoja.centro": "Where the weight goes",
  "hoja.zona": "The centre of gravity and its safe zone",
  "hoja.asiento.libre": "Empty seat: bring someone here",
  "hoja.asiento.ocupado": "Passenger: move them to the other row",
  "hoja.maleta.poner": "Put a bag in baggage area {n}",
  "hoja.maleta.sacar": "Take a bag out of baggage area {n}",
  "hoja.amarrar": "Tie the bags down with the net",
  "hoja.amarradas": "Tied down",
  "hoja.sueltas": "Not tied down",
  "hoja.centro.adelante": "Move someone forward",
  "hoja.centro.atras": "Move someone back",
  "hoja.centro.detras.largo": "That won't fly well: the centre of gravity is too far aft and the nose comes up on its own. Move someone forward or take bags out of the back.",
  "hoja.centro.delante.largo": "That won't fly well: the centre of gravity is too far forward and the nose is hard to lift. Move someone back.",
  "hoja.bodega.largo": "Baggage area {n} takes {admite} and has {lleva}: take a bag out.",
  "hoja.bodegas.largo": "The two baggage areas together take {admite} and have {lleva}: take a bag out.",
  "hangar.nocabe.corta": "the runway is too short for this aeroplane",
  "hangar.nocabe.estrecha": "the runway is too narrow for its wings",
  "hangar.nocabe.no-da-la-vuelta": "it cannot turn around on this runway",
  "hangar.nocabe.bomberos": "this airport's fire crew can't cover this aeroplane",
  "hangar.nocabe.largo": "needs {pide} m, has {hay} m",
  "hangar.nocabe.ancho": "needs {pide} m wide, has {hay} m",
  "hangar.nocabe.categoria": "category {hay}, needs {pide}",
  "hangar.nocabe.con": "Tap to fly there in the {avion}",
  "hangar.conque": "What are you flying?",
  "hangar.como": "Which pilot are you?",
  "hangar.despegar": "Take off!",
  "pie.hecho": "Made in Capiibary, Paraguay.",
  "pie.oksigenia": "Óga Veve, an Oksigenia product",
  "pie.codigo": "Source code",
  "pie.promesa": "No accounts, no permissions: open it and fly.",
  "hangar.volver": "Pick another place",
  "mapa.title": "See the map",
  "mapa.cerca": "Zoom in",
  "mapa.lejos": "Zoom out",
  "carta.atlantico": "Atlantic Ocean",
  "carta.rioParaguay": "Paraguay River",
  "carta.rioParana": "Paraná River",
  "carta.rioPilcomayo": "Pilcomayo River",
  "carta.bolivia": "Bolivia",
  "carta.brasil": "Brazil",
  "carta.argentina": "Argentina",
  "carta.enPies": "Elevations in feet",
  "carta.ir": "Fly",
  "carta.sinFrecuencia": "No published frequency",
  "carta.sinAip": "Not in any AIP",
  "carta.sinRadioayudas": "No published radio aids",
  "carta.descargo": "Not for real navigation",
  "carta.iac": "Approach chart",
  "carta.iac.categoria": "Your aircraft: CAT {cat}",
  "carta.toca.pista.corta": "Runway",
  "carta.toca.pista":
    "This is the runway: the long, straight strip where the plane runs to take off, and where it touches down again when it lands.",
  "carta.toca.calle.corta": "Taxiway",
  "carta.toca.calle":
    "This is a taxiway: here the plane drives slowly, like a car, to get to the runway and back.",
  "carta.toca.plataforma.corta": "Apron",
  "carta.toca.plataforma":
    "This is the apron: where planes wait while people get on board and the fuel goes in.",
  "carta.toca.aerodromo.corta": "Aerodrome",
  "carta.toca.aerodromo": "This is an aerodrome: a place with a runway, where planes can take off and land.",
  "carta.toca.avion.corta": "Your plane",
  "carta.toca.avion": "This is your plane, and you are the one flying it.",
  "carta.toca.norte.corta": "North",
  "carta.toca.norte":
    "This marks north. On a chart north is always at the top: east is to the right and west to the left.",
  "carta.toca.vor.corta": "Radio beacon",
  "carta.toca.vor":
    "This is a VOR: an antenna on the ground that sends its radio signal in every direction. With it the plane knows which side of the VOR it is on. If it has a square around it, it also has a DME.",
  "carta.toca.dme.corta": "Distance",
  "carta.toca.dme":
    "This is a DME: a radio station on the ground that answers the plane and tells it how many miles away it is.",
  "carta.toca.ndb.corta": "Radio beacon",
  "carta.toca.ndb":
    "This is an NDB: a radio station on the ground that sounds the same in every direction. In the plane, a needle points at it, so you know where it is.",
  "carta.toca.ils.corta": "Instrument landing",
  "carta.toca.ils":
    "This is an ILS: two radio signals coming from the runway. One tells you if you are left or right, the other if you are high or low. With them you can come down to the runway even through cloud.",
  "carta.toca.twr.corta": "Tower",
  "carta.toca.twr":
    "This is the tower frequency: the number you set on the radio to talk to the people who clear you to take off and to land.",
  "carta.toca.atis.corta": "Airport information",
  "carta.toca.atis":
    "This is the ATIS frequency: a recording that repeats the wind, the runway in use and today's pressure. You listen to it before you call the tower.",
  "carta.toca.app.corta": "Approach",
  "carta.toca.app":
    "This is the approach frequency: the controllers who keep order among the planes arriving and leaving, while they are still far from the runway.",
  "carta.toca.gnd.corta": "Ground",
  "carta.toca.gnd":
    "This is the ground frequency: you use it to move around on the ground, from the apron to the runway and back.",
  "carta.toca.afis.corta": "Flight information",
  "carta.toca.afis":
    "This is the AFIS frequency: someone at the aerodrome who does not give clearances, but tells you the wind, the runway and who else is flying.",
  "carta.toca.frecuencia.corta": "Frequency",
  "carta.toca.frecuencia":
    "This is a radio frequency: the number you set on the radio to talk to a service on the ground.",
  "carta.toca.msa.corta": "Minimum sector altitude",
  "carta.toca.msa":
    "This circle is the MSA: the lowest altitude you can fly near the aerodrome and still pass over every hill, with plenty to spare.",
  "carta.toca.taa.corta": "Arrival altitude",
  "carta.toca.taa":
    "This circle is the TAA: the lowest altitude to arrive at the point where the approach begins and still pass over everything, with plenty to spare.",
  "carta.toca.if.corta": "Intermediate fix",
  "carta.toca.if":
    "This is the intermediate fix: here the plane lines up with the runway and gets ready to come down.",
  "carta.toca.faf.corta": "Final approach",
  "carta.toca.faf":
    "The final approach starts at this point: the plane flies straight to the runway, coming down gently.",
  "carta.toca.mapt.corta": "Missed approach point",
  "carta.toca.mapt":
    "This is the missed approach point: if you cannot see the runway when you get here, you go no lower. You climb away and try again, and that is good flying.",
  "carta.toca.minimos.corta": "Minimums",
  "carta.toca.minimos":
    "These are the minimums: the lowest you may go without seeing the runway. Each column is a kind of plane, by how fast it comes in, and yours is marked.",
  "carta.toca.oca.corta": "Your minimums",
  "carta.toca.oca":
    "This line is your minimums: the lowest your plane may go without seeing the runway. If you reach it and cannot see the runway, you climb away on the missed approach, and that is good flying.",
  "carta.toca.frustrada.corta": "Missed approach",
  "carta.toca.frustrada":
    "This is the missed approach: the way to climb back up if the landing is not working out. It is always ready, and using it is what good pilots do.",
  "carta.toca.puesta": "Set on the radio",
  "carta.traza.dibujo":
    "That's your route, like a pencil line on the chart. Each little mark is a piece of the way: the more marks, the farther it is.",
  "carta.traza.cifras":
    "The course and the distance came out on their own. The course is magnetic, the one the compass shows, and the distance is in nautical miles.",
  "carta.traza.borrar": "Erase the line",
  "tiempo.title": "Weather",
  "tiempo.hora": "Time of day",
  "tiempo.viento": "Where the wind comes from and how hard",
  "tiempo.calma": "No wind",
  "tiempo.real": "Live weather",
  "tiempo.nubes": "Clouds",
  "mundo.label": "How the world looks",
  "mundo.foto": "The real world, in photos",
  "mundo.dibujado": "The drawn world",
  "pizarra.label": "Classroom whiteboard",
  "pizarra.glosa": "Buttons low down, where children can reach",
  "tiempo.despejado": "Clear sky",
  "tiempo.algunas": "A few clouds",
  "tiempo.cubierto": "Overcast",
  "hangar.aque": "What are you playing?",
  "hangar.seguimos": "Carry on where you left off?",
  "hangar.ajustes": "Settings",
  "hangar.atras": "Back",
  "hangar.proximamente": "Coming soon",
  "hangar.reposo": "If nobody plays, it comes back here",
  "leccion.vuelta": "Go for a ride",
  "leccion.rodaje": "Taxi",
  "leccion.despegue": "Take off",
  "leccion.aterrizaje": "Land",

  "hangar.emergencias": "Emergency practice",
  "hangar.ejercicio.planeo": "Glide with no engine",
  "hangar.ejercicio.antes-de-v1": "Engine before V1",
  "hangar.ejercicio.despues-de-v1": "Engine after V1",
  "hangar.ejercicio.en-la-carrera": "Engine on the take-off run",
  "hangar.ejercicio.tren-arriba": "Engine with the gear up",
  "hangar.ejercicio.un-motor": "Fly with an engine out",
  "hangar.ejercicio.simulador": "Simulator session",
  "hangar.ejercicio.tormenta": "Go around a storm",
  "hangar.ejercicio.estacionario": "Staying still in the air",
  "hangar.ejercicio.par": "Torque and the pedal",
  "hangar.ejercicio.efecto-suelo": "Near the ground it takes less",
  "hangar.ejercicio.autorrotacion": "Coming down without engines in a helicopter",
  "hangar.ejercicio.aguja": "Follow the needle",
  "hangar.ejercicio.radial": "Which radial am I on?",
  "hangar.ejercicio.interceptar": "Fly out on a radial",
  "hangar.ejercicio.cruce": "Where two radials cross",
  "hangar.ejercicio.ils": "Landing on the needles",
  "hangar.ejercicio.deriva": "Aim into the wind",
  "hangar.ejercicio.rumbo": "Heading at night",
  "hangar.ejercicio.estima": "Heading and clock",
  "hangar.ejercicio.altimetro": "The altimeter lies",
  "hangar.ejercicio.brujula": "The dancing compass",
  "hangar.ejercicio.giroscopo": "Set the gyro",
  "hangar.ejercicio.pitot": "The pitot freezes",
  "hangar.ejercicio.gps": "The GPS goes out",
  "hangar.ejercicio.cangrejo": "Landing in a crab",
  "hangar.ejercicio.ala-baja": "Landing wing-low",
  "hangar.ejercicio.pista-corta": "Short-field takeoff",
  "hangar.ejercicio.carga": "Loose cargo",
  "hangar.ejercicio.tren-de-morro": "Nose gear won't extend",
  "hangar.ejercicio.fallo-de-radio": "No radio",
  "hangar.ejercicio.reventon": "A tire bursts",
  "hangar.ejercicio.reventon-al-tomar": "A tire bursts at touchdown",
  "hangar.ejercicio.ave": "A bird in the engine",
  "hangar.ejercicio.parabrisas": "A bird on the windshield",
  "hangar.ejercicio.amerizaje": "Ditching: landing on water",
  "hangar.ejercicio.cortante": "Windshear: a storm on final",
  "hangar.ejercicio.regreso-pesado": "Returning heavy",
  "ejercicio.planeo.antes":
    "Today we practise gliding. In a little while the engine will stop, on purpose: we lower the nose, hold the speed and glide to the runway",
  "ejercicio.antes-de-v1.antes":
    "Today we practise a take-off that stops. Before V1 an engine will fail: throttles back, brakes, and we stop on the runway. Stopping in time is winning too",
  "ejercicio.despues-de-v1.antes":
    "Today we practise an engine failing after V1. There is no runway left to stop: we keep flying on the other engine and come back to land",
  "ejercicio.en-la-carrera.antes":
    "Today we practise an engine failing on the take-off run, just before lifting off. In this plane, with the wheels on the ground or the gear still down, we stop: both throttles back, brakes, and straight down the runway. That's what its manual says, and stopping is winning too",
  "ejercicio.tren-arriba.antes":
    "Today we practise an engine failing in the climb, with the gear already up. Then we do keep going: you push the pedal on the good engine's side, the nose for blue-line speed, and I feather the dead engine's propeller. Then we come back to land",
  "ejercicio.despues-de-v1.antesCuatro":
    "Today we practise an engine failing after V1. There is no runway left to stop: we keep flying on the other three and come back to land",
  "ejercicio.un-motor.antesCuatro":
    "Today we practise flying with an engine out. In a while we will shut one down, and the plane keeps flying on the other three: we push the pedal on the good side, hold the speed and land",
  "ejercicio.enVueloCuatro": "An engine has stopped. The plane keeps flying on the other three",
  "ejercicio.velocidadCuatro":
    "Use the nose to hold this speed. With an engine out it climbs more slowly, but it climbs",
  "ejercicio.paradoTrasV1Cuatro":
    "You stopped, and it fitted on the runway. After V1 the safe thing is to keep flying: the plane flies on the other three. Next time, we go",
  "ejercicio.un-motor.antes":
    "Today we practise flying on one engine. In a while we will shut one down, and the plane keeps flying on the other: we push the pedal on the good side, hold the speed and land",
  "ejercicio.simulador.antes":
    "Simulator session: something will fail, and I won't tell you what or when. Fly the plane and run the procedure, like airline pilots every six months",
  "ejercicio.despresurizacion.antes":
    "Today we practise losing cabin pressure. In a little while the pressure will go, on purpose: a warning sounds and the masks drop. Mask first, then we go down quickly to where we can breathe. It's a procedure, and we do it calmly",
  "palabra.practica": "Practice",
  "ejercicio.paramos": "Engine failure before V1: throttles back and brakes, we stop",
  "ejercicio.paramosConElTren":
    "Engine failure with the gear still down: both throttles back, straight down the runway, and we stop",
  "ejercicio.seguimos": "Engine failure, and we are past V1: we keep flying",
  "ejercicio.enVuelo": "An engine has stopped. The plane keeps flying on the other one",
  "ejercicio.pieDerecho":
    "The left one stopped and the plane pulls left: push the right pedal",
  "ejercicio.pieIzquierdo":
    "The right one stopped and the plane pulls right: push the left pedal",
  "palabra.pieDerecho": "Right foot",
  "palabra.pieIzquierdo": "Left foot",
  "ejercicio.velocidad":
    "Use the nose to hold this speed. On one engine it climbs slowly, but it climbs",
  "ejercicio.bandera":
    "I identify the dead engine: it's on the side of the foot that isn't pushing. I verify it with its throttle, and feather its propeller: edge-on to the air, it drags much less",
  "ejercicio.banderaSola":
    "The dead engine's propeller has feathered itself. I'm cutting its fuel",
  "ejercicio.cortar":
    "We have height now. I'm cutting the fuel to the dead engine: it is secured",
  "ejercicio.declarar":
    "We tell the tower with the emergency word and set seven seven zero zero on the transponder. Everyone knows we are coming back, and we get priority",
  "ejercicio.bomberos":
    "See the trucks by the runway? That's the airport fire service. They always wait when a plane comes back with an emergency: it's normal",
  "ejercicio.bomberosUno":
    "See the truck by the runway? That's the airport fire service. They always wait when a plane comes back with an emergency: it's normal",
  "palabra.bomberosCategoria": "Category {n} fire service",
  "ejercicio.bomberosFrenos":
    "The fire service is coming to check the brakes: braking that hard makes them very hot. It's normal",
  "ejercicio.bien":
    "Exercise done: you flew the procedure like in a real simulator",
  "ejercicio.autorrotacion.antes":
    "Today we practise autorotation. In a little while the engines will stop, on purpose, and we won't fall: the rotor keeps turning with the air coming up through it, we glide down and we settle with its spin",
  "ejercicio.autorrotacion.ahora":
    "The engines have stopped. Look: we're not falling. The air coming up turns the rotor, and we glide down, calmly",
  "ejercicio.autorrotacion.ahoraTuyo":
    "The engines have stopped. Collective down straight away, so the rotor keeps its revs, and the nose to hold seventy knots. The air coming up keeps it turning",
  "ejercicio.autorrotacion.antesUnMotor":
    "Today we practise autorotation. In a little while the engine will stop, on purpose, and we won't fall: the rotor keeps turning with the air coming up through it, we glide down and we settle with its spin",
  "ejercicio.autorrotacion.ahoraUnMotor":
    "The engine has stopped. Look: we're not falling. The air coming up turns the rotor, and we glide down, calmly",
  "ejercicio.autorrotacion.ahoraTuyoUnMotor":
    "The engine has stopped. Collective down straight away, so the rotor keeps its revs, and the nose to hold seventy knots. The air coming up keeps it turning",
  "ejercicio.autorrotacion.recogida":
    "Close to the ground we lift the nose: we slow down, and the rotor spins faster. With that spin we settle gently",
  "ejercicio.autorrotacion.recogidaTuya":
    "A hundred feet: lift the nose to slow down. Close to the ground, level off and raise the collective, to settle with the rotor's spin",
  "ejercicio.autorrotacion.bien":
    "Exercise done: without engines, the helicopter came down in one piece. The rotor kept turning with the air coming up, and you settled with its spin. That's how helicopter pilots practise it",
  "palabra.autorrotacion": "Autorotation",
  "ejercicio.estacionario.antes":
    "The hardest thing in a helicopter is staying still in the air. Go up a little with the collective, let go, and stay still over the H",
  "ejercicio.estacionario.antesTuyo":
    "The hardest thing in a helicopter is staying still in the air: the rotor moves its own air, and that air pushes you around. Go up a little, and with tiny touches of cyclic stay still over the spot",
  "ejercicio.estacionario.asi": "That's it! Nice and still, over the spot",
  "ejercicio.estacionario.bien":
    "You stayed still in the air! It's the hardest part of flying a helicopter, and you did it",
  "ejercicio.par.antes":
    "Now you're going to feel torque. Go up a little and stay still, and then I'll give you the pedals",
  "ejercicio.par.pedales": "The pedals are yours. Go up with the collective and watch the nose",
  "ejercicio.par.seVa":
    "See? More collective, more torque, and the nose swings left. Press the right pedal, gently, and it stays",
  "ejercicio.par.seVaDerecha":
    "See? More collective, more torque, and the nose swings right. Press the left pedal, gently, and it stays",
  "ejercicio.par.bien":
    "That's it! More collective, more pedal, and the tail rotor holds the nose. The pedals go back to the autopilot",
  "ejercicio.efecto-suelo.antes":
    "Near the ground it takes less to hold yourself up, and you'll see it on the power needle, the one on the left. Go up a little and stay still near the ground",
  "ejercicio.efecto-suelo.antesPar":
    "Near the ground it takes less to hold yourself up, and you'll see it on the torque needle, the one below the big rev gauge. Go up a little and stay still near the ground",
  "ejercicio.efecto-suelo.sube":
    "Look where the needle is. Now go up high, higher than the helicopter is long, and stay still",
  "ejercicio.efecto-suelo.baja":
    "See? Up high the needle went up: away from the ground it takes more. Now come down close to the ground and stay still",
  "ejercicio.efecto-suelo.bajaPrimero":
    "Look where the needle is, up here. Now come down close to the ground and stay still",
  "ejercicio.efecto-suelo.bien":
    "The needle went down! Near the ground, the air the rotor pushes bounces off the ground and helps hold you up. That's ground effect",
  "palabra.quieto": "Still",
  "ejercicio.bienDespresurizacion":
    "Exercise done: mask first, down quickly to where we can breathe, and on to the nearest airport. That's how airline pilots practise it in the simulator",
  "ejercicio.bienParado":
    "You stopped in time and on the runway: that is doing it right. Giving up in time is winning too",
  "ejercicio.paradoTrasV1":
    "You stopped, and it fitted on the runway. After V1 the safe thing is to keep flying: the plane flies on one engine. Next time, we go",
  "ejercicio.seguidoAntesDeV1":
    "Good return. Before V1 there is still runway left, and the safe thing is to stop. Next time, we stop",
  "ejercicio.seguidoConElTrenFuera":
    "Good return. But in this plane, with the gear still down, the safe thing is to stop: on one engine with the gear down it barely climbs. Next time, we stop",
  "ejercicio.otraVez":
    "The exercise didn't work out this time. In the simulator you repeat it as often as you need: let's go again",
  "palabra.otraVez": "Again",

  // ── The storm exercise: we never fly into one, and lightning is harmless ──
  "ejercicio.tormenta.antes":
    "Today we fly with a storm. See that huge cloud up ahead, tall as a tower? That's a thunderstorm, and we never fly into one: we'll go around it, far away, calmly",
  "ejercicio.tormenta.porQue":
    "Inside that cloud the air goes up and down very hard, it rains a lot and hail can fall. That's why we don't go in. Turn right, towards where the wind comes from, and keep it well away",
  "ejercicio.tormenta.radar":
    "You can see it on the radar: red and magenta are the strongest, and we never go in there. A storm like this is passed at twenty miles, about thirty-seven kilometres. Turn right, upwind, away from the anvil",
  "ejercicio.tormenta.avisamos":
    "We tell air traffic control we're going around the storm, and we switch on the seat belt sign: near a storm the air moves, and with your belt on a bump can't lift you out of your seat",
  "ejercicio.tormenta.masDerecha":
    "Turn a little more to the right: on this heading we'd still pass too close to the storm",
  "ejercicio.tormenta.masIzquierda":
    "Turn a little more to the left: on this heading we'd still pass too close to the storm",
  "ejercicio.tormenta.asiVa":
    "That's it! On this heading we stay well clear. Keep straight until the storm is behind us",
  "ejercicio.tormenta.rayoLejos":
    "Did you see the flash inside the cloud? That was lightning. Storms have lots of it, and from far away it can't hurt us. And if lightning ever hits a plane, that's fine too: planes are built for it",
  "ejercicio.tormenta.adentro":
    "We're inside the storm: that's why it's bumpy, the rain is heavy and you can hear the hail. Calmly: seat belt on, wings level, and keep straight, which is the quickest way out",
  "ejercicio.tormenta.rayoEnElAvion":
    "Lightning hit us, and nothing happens. Almost all the electricity runs along the outer skin of the plane and goes on its way: it's built for that. Every airliner gets hit about once or twice a year",
  "vuelo.trueno.contar":
    "Did you hear the thunder? It came a few seconds after the lightning, because sound is much slower than light: it takes about three seconds to travel a kilometre. With the next flash, count the seconds until the thunder and divide them by three: that's how many kilometres away it struck",
  "ejercicio.tormenta.salimos":
    "We're out. That's what it's like inside a storm: bumpy, heavy rain and hail. That's why we don't go in: we go around, far away. Let's try again, from the start",
  "ejercicio.tormenta.bien":
    "Very good! You went around the storm and kept it well away, just like real pilots do. Now, back home",
  "ejercicio.tormenta.bienCerca":
    "You went around it without going in: well done. We passed a bit close: next time, even further, because a storm like this is passed at twenty miles",
  "palabra.rodeala": "Go around it",
  "palabra.masLejos": "Further",
  "palabra.rayo": "Lightning",
  "palabra.derecho": "Straight on",

  // ── Follow the needle: the airfield's NDB on the ADF, its Morse, and home in on it ──
  "ejercicio.aguja.antes":
    "Today we follow the needle. Up ahead there's a radio beacon, an antenna that transmits on its own, and the ADF has a needle that always points at it. We'll get to the antenna without looking outside, just with the needle",
  "ejercicio.aguja.sintonizar":
    "First, put the airfield's beacon in the ADF: tap it on the map, or press eight",
  "ejercicio.aguja.identificada":
    "Did you hear the beeps? That's its name in Morse code, the same one printed on the chart: that's how you know it's the beacon you want. Now turn until the needle points up, to the nose, and follow it",
  "ejercicio.aguja.curva":
    "Look at the line you're leaving on the map: it isn't straight, it curves. The wind pushes you sideways, and the needle makes you turn a little more each time. It's the dog curve, like a dog that always runs straight at its owner",
  "ejercicio.aguja.alVientoDerecha":
    "To fly straight, point a little into the wind: turn a few degrees to the right, where it comes from, and keep the needle still a little to the left",
  "ejercicio.aguja.alVientoIzquierda":
    "To fly straight, point a little into the wind: turn a few degrees to the left, where it comes from, and keep the needle still a little to the right",
  "ejercicio.aguja.asiVa":
    "That's it! The needle steady to one side and the line straight: you're correcting for the wind, like real pilots do",
  "ejercicio.aguja.bien":
    "We've passed over the beacon! See? The needle swung round and now points behind us. You got here with the needle alone",

  // ── Which radial am I on?: the airfield's VOR on the NAV, centre the bar with FROM, turn, and fly to it ──
  "ejercicio.radial.antes":
    "Today we'll find out where we are with the radio. Out there is a VOR, a radio that sends out a radial in every direction, like the spokes of a wheel. The NAV tells you which spoke you're on, wherever the nose is pointing",
  "ejercicio.radial.sintonizar": "First, put the airfield's VOR in the NAV: tap it on the map, or press seven",
  "ejercicio.radial.identificada":
    "Did you hear the beeps? That's its name in Morse code, the same one printed on the map: it's the VOR you want. Now turn the OBS with nine and zero until the bar sits in the middle, with FROM",
  "ejercicio.radial.centrada":
    "There it is! With the bar in the middle and FROM, the OBS number is your radial: you're on that spoke of the wheel. Now turn the plane a quarter turn, either way, and watch the bar",
  "ejercicio.radial.giro":
    "See? The nose turned a quarter turn and the bar barely moved: the little it moves is how far you flew, not how much you turned. The radial says where you are, not where you're looking",
  "ejercicio.radial.haciaLaRadio":
    "Now let's go to the radio along your radial. Turn the OBS half a turn, holding it down, until it says TO, and fly with the bar in the middle: if it slides to one side, turn a little that way",
  "ejercicio.radial.pasada":
    "We passed over the radio! See? Right on top the flag comes up, because there it can't tell, and on the other side TO and FROM swap. You got here with the bar alone",

  // ── Fly out on a radial: the radial on the OBS, cut it at 45°, turn before the bar centres, hold it in the wind ──
  "ejercicio.interceptar.pedido": "Fly out on R-{radial} {id}",
  "ejercicio.interceptar.antes":
    "Today we'll fly out along a radial, like on a real departure. The number is on the card: set it on the OBS with nine and zero; hold it down and it keeps turning",
  "ejercicio.interceptar.aTope":
    "The bar has gone to the stop: the radial is on that side. Keep cutting across it at an angle, not straight at it, and watch the bar",
  "ejercicio.interceptar.seMueve":
    "It's moving! The radial is close. Start turning now, gently, before the bar reaches the middle: the plane turns in a curve, and if you wait, you'll overshoot",
  "ejercicio.interceptar.pasado":
    "You went a little past it: the bar crossed to the other side. That's fine, turn back towards it gently. Next time, start the turn a bit earlier",
  "ejercicio.interceptar.establecido":
    "You're on the radial! The bar steady in the middle: that's how you fly out on a radial, like real pilots do",
  "ejercicio.interceptar.establecidoAlViento":
    "You're on the radial, with the bar steady in the middle! Look at the nose: it doesn't point exactly at the OBS number, it points a little into the wind. That's what it takes for the wind not to push you off the radial",

  // ── Where two radials cross: one NAV, the field's VOR, then the other, and the fix where the lines cross ──
  "ejercicio.cruce.antes":
    "Today we'll find out where we are with the radio alone, using two VORs. Both stations are on the card. First, this one: turn the OBS until the bar sits in the middle with FROM",
  "ejercicio.cruce.primera":
    "That number is your radial: a line coming out of the station, and you're somewhere on it. Look at it on the map. With just one line, you can't tell which point",
  "ejercicio.cruce.otra":
    "To know which point, you need another line. Put the other station in the NAV: tap it on the map, or press seven until you hear its name",
  "ejercicio.cruce.aqui":
    "There you are! Look at the map: the two lines cross right where the plane is. That's how you know where you are without seeing anything, with just two stations",
  "ejercicio.cruce.tarde":
    "Look at the map: the fix ended up away from the plane. While you tuned and read the second one, the plane kept flying, and the first line no longer went through it. Next time, read them quickly, or fly towards one of the two stations, so its line doesn't change",

  // ── Landing on the needles: the runway's ILS, the localizer, the glideslope from below and the two needles down to minimums ──
  "ejercicio.ils.antes":
    "Today we fly down to the runway with just the needles, as if inside a cloud. The ILS is already in the NAV: one needle shows which side the runway is on, and the other whether we're high or low",
  "ejercicio.ils.sintonizar":
    "Put the runway's ILS in the NAV: tap it on the map, or press seven until you hear its name",
  "ejercicio.ils.aTope":
    "The localizer needle is at full scale: the runway is over that side. Keep cutting across like this, and watch the needle",
  "ejercicio.ils.seMueve":
    "It's moving! Turn towards it now, don't wait: the localizer is four times finer than a VOR, and you cross it in no time",
  "ejercicio.ils.enElLocalizador":
    "We're on the localizer. Now the glideslope: its needle is up, because we're below it. Stay level, and when it comes down to the middle, we start down",
  "ejercicio.ils.capturada":
    "The glideslope! Both needles crossed in the middle. Now we go down like this: if the glideslope needle goes up, descend less; if it goes down, descend more. And keep the other one centred",
  "ejercicio.ils.pista":
    "Minimums, and there's the runway! Now look outside and land, as always",
  "ejercicio.ils.frustrada":
    "Minimums, and a needle has slipped off centre: go around. Power, nose up and climb. Leaving in time is winning too",
  "ejercicio.ils.cierrePista":
    "You landed on the needles! You came down the localizer and the glideslope to minimums, and there was the runway. That's how you get down to a runway you can't see",
  "ejercicio.ils.cierreFrustrada":
    "Good call! With a needle off centre, or without the runway in sight, you climb and try again. That's what real pilots do, and that's winning too",
  "ejercicio.deriva.sitio": "{sitio}",
  "ejercicio.deriva.antes":
    "Point the nose right at the end of the magenta line, and hold it there. Watch the white line: it goes where the plane goes",
  "ejercicio.deriva.deLado":
    "See? The white line is sliding sideways: the wind is pushing us, even with the nose on target. Aim a little into the wind",
  "ejercicio.deriva.alViento": "That's it! With the nose a little into the wind, the white line runs straight",
  "ejercicio.deriva.enCalma":
    "No wind today: the plane goes right where the nose points, and the white line runs straight",
  "ejercicio.deriva.deLargo": "We went past to one side. No problem: turn back, with the nose a little into the wind",
  "ejercicio.deriva.llegaste":
    "We made it! Look: the nose wasn't pointing straight at it, it was a little into the wind. That's how you get there in a crosswind",
  "ejercicio.deriva.llegasteEnCurva":
    "We made it, but on a curve! Look at the white line: it bent. Next time, aim a little into the wind from the start",
  "ejercicio.deriva.llegasteEnCalma": "We made it! With no wind, the path goes right where the nose points",
  "ejercicio.deriva.cierre": "In a crosswind, the nose points a little into the wind and the path runs straight",
  "ejercicio.deriva.grados": "{n}° into the wind",
  "ejercicio.cangrejo.antes":
    "The wind is from the side today. Keep the plane on the centreline, and let the nose point into the wind",
  "ejercicio.cangrejo.enCangrejo": "That's the crab! The nose points into the wind and the plane flies straight down the line",
  "ejercicio.cangrejo.pieDerecho": "Now, right rudder: nose to the runway",
  "ejercicio.cangrejo.pieIzquierdo": "Now, left rudder: nose to the runway",
  "ejercicio.ala-baja.antes":
    "The wind is from the side today. Lower the upwind wing a little, and with opposite rudder keep the nose on the runway",
  "ejercicio.ala-baja.conElAlaBaja": "That's it! Upwind wing down and the nose on the runway: that's a sideslip",
  "ejercicio.ala-baja.rueda": "Well done! The upwind wheel first, and the nose on the runway",
  "ejercicio.cruzado.derecho": "Well done! You touched down with the nose on the runway",
  "ejercicio.cruzado.torcido":
    "You touched down a little crooked, and the wheels pull sideways. Next time, nose to the runway before touchdown",
  "ejercicio.cangrejo.cierre":
    "In a crosswind you come down in a crab, nose into the wind; just before touchdown, rudder and the nose to the runway",
  "ejercicio.ala-baja.cierre":
    "In a crosswind you come down with the upwind wing low and opposite rudder, and touch down on the upwind wheel first",
  "ejercicio.cruzado.cierreAlAire":
    "Good call! In a crosswind, going around and trying again is landing well too",
  "ejercicio.cangrejo.grados": "{n}° into the wind",
  "ejercicio.ala-baja.grados": "{n}° of bank",
  "ejercicio.pista-corta.antes":
    "Today we take off from a short strip, with trees at the end. Brakes on and full power; let go, and in the air, slow and nose high until we clear the trees",
  "ejercicio.pista-corta.solta": "Full power. Now, release the brakes!",
  "ejercicio.pista-corta.alAngulo": "That's it! Slow and steep: the most height for every metre",
  "ejercicio.pista-corta.masDespacio": "A bit fast. A little more nose up: slower is steeper",
  "ejercicio.pista-corta.pasaste": "Trees cleared with room to spare! Now lower the nose a little, to climb faster",
  "ejercicio.pista-corta.pasasteJusto": "That was close to the trees. Now lower the nose a little, to climb faster",
  "ejercicio.pista-corta.enVy": "Well done! That's the fastest climb",
  "ejercicio.pista-corta.cierre":
    "From a short strip: brakes, full power and let go; slow and steep until the trees are cleared, then faster, which climbs quicker",
  "ejercicio.pista-corta.cierreJusto":
    "That was close to the trees. Next time, right after lift-off, slow and nose high until they're cleared: that's the most height for every metre",
  "ejercicio.pista-corta.cierreParado":
    "Good call! Stopping on the runway when it won't work is a good takeoff too",
  "ejercicio.carga.antes":
    "Today we practise loose cargo. The bag in the baggage area isn't tied down, and on the climb it will slide aft. We push the yoke, trim, and fly back to the runway, calmly",
  "ejercicio.carga.suelta": "The bag slid aft, and the nose wants to rise. Push the yoke forward and trim",
  "ejercicio.carga.despacio":
    "Now gently: no steep turns and plenty of speed, well away from the stall. We go back to the nearest runway",
  "ejercicio.carga.amarrada": "The bag was tied down, and it didn't move. That's why we tie it down",
  "ejercicio.carga.bien":
    "Exercise done: with the cargo shifted, yoke forward, gently and down to land. That's why cargo is always tied down",
  "ejercicio.tren-de-morro.antes":
    "Today we practise a nose gear that won't come down. We take off and raise the gear. When we lower it to land, the nose wheel will stay up: we try the emergency extension and, if it still won't come, we land holding the nose up, calmly",
  "ejercicio.morro.noSale":
    "The gear came down, but not the nose wheel: two green lights, not three, and the red one stays on. Slow down, and the other pilot will try the emergency extension",
  "ejercicio.morro.emergencia": "The other pilot pulls the emergency knob, and the gear falls under its own weight. We wait a moment",
  "ejercicio.morro.recycle":
    "First, what its manual asks: the other pilot raises the gear and lowers it again. Sometimes that does it",
  "ejercicio.morro.corta": "The other pilot switches off the battery, the magnetos and the fuel. You keep the nose up",
  "ejercicio.morro.palas":
    "The propellers touched the runway and bent: they get replaced, and nobody gets hurt. That's why we switched everything off. No brakes, it stops by itself",
  "ejercicio.morro.tampoco":
    "It still didn't come. That's fine: we tell the tower and land on the main wheels, holding the nose up as long as it will stay. When it won't, we lower it gently, and no brakes",
  "ejercicio.morro.bien":
    "Exercise done: the gear up and down again, the emergency extension, everything switched off before touchdown, and the nose held up as long as it would stay. That way it almost always goes well",
  "ejercicio.reventon.antes":
    "Today we practise a tire that bursts on the runway, almost at takeoff speed. You'll hear a thump, and the airplane will pull to one side: you hold it on the centerline with the other foot. That fast, it's better to go on: we leave the gear down, tell the tower and come back with the whole runway ahead. And if you stop on the runway, that's fine too",
  "ejercicio.reventon.izquierda": "A left tire burst: right foot, and we go on",
  "ejercicio.reventon.derecha": "A right tire burst: left foot, and we go on",
  "ejercicio.reventon.tren":
    "We leave the gear down: inside, the torn rubber could catch on something. With both engines, the airplane still climbs well. We tell the tower, and go back",
  "ejercicio.reventon.sacalo":
    "With a burst tire, the gear is better down: inside, the loose rubber could catch on something. Put it down, and we go back like that",
  "ejercicio.reventon.toma":
    "When we touch down, the airplane will pull again towards the burst tire: hold the centerline with the other foot, and brake gently and evenly, calmly",
  "ejercicio.reventon.bien":
    "Exercise done: with a burst tire, almost at takeoff speed, it's better to go on. You came back with the whole runway ahead, and that way calm braking is enough",
  "ejercicio.reventon.bienParado":
    "You stopped on the runway, and stopping is winning too. With a burst tire the brakes do less: that's why, almost at takeoff speed, it's usually better to go on, and come back with the whole runway ahead",
  "ejercicio.reventon-al-tomar.antes":
    "Today we practise a tire that bursts when landing. We fly the circuit and, as we touch the runway, you'll hear a thump, and the airplane will pull to one side. Three things: you hold the centerline with the other foot, gently; you brake with your feet, evenly, and with reverse; and you stop right there, on the runway, in no hurry to leave it",
  "ejercicio.rueda.izquierda": "A left tire burst: right foot, gently",
  "ejercicio.rueda.derecha": "A right tire burst: left foot, gently",
  "ejercicio.rueda.freno": "Now brake gently and evenly, and use full reverse: it doesn't depend on the wheels",
  "ejercicio.rueda.para": "Stop here, on the runway. No hurry to leave it",
  "ejercicio.rueda.rodando":
    "With a burst tire it's better to stop on the runway: rolling, the loose rubber hits the airplane from below, and the other tire heats up. Stop when you can, calmly",
  "ejercicio.rueda.bien":
    "Exercise done: the centerline with your foot, without overcorrecting; the brakes, gentle and even; and stopping on the runway, in no hurry. Now they come to look at the tire, and the runway waits until the rubber is picked up",
  "ejercicio.rueda.bienFuera":
    "Exercise done: you held the centerline and braked calmly. Next time, stop on the runway: that way the torn rubber stops hitting, and they come to look at the tire right there",
  "ejercicio.ave.antes":
    "Today we practise a bird that goes into an engine after takeoff. You'll hear a thud, and then some bangs with a flash: it's the air in the engine, which turns around for a moment. It's loud, and it's almost never serious. First we fly: the other foot, and the speed. Then we pull that engine's lever back until it goes quiet, and we return",
  "ejercicio.ave.izquierdo": "A bird went into the left engine: right foot, and we keep climbing",
  "ejercicio.ave.derecho": "A bird went into the right engine: left foot, and we keep climbing",
  "ejercicio.ave.petardeo":
    "Those bangs are the air in the engine, which turns around and comes out the front with a flash. The airplane keeps climbing: hold the foot and the speed, calmly",
  "ejercicio.ave.palanca":
    "We have altitude now. I'm pulling that engine's lever back, no rush, until it goes quiet",
  "ejercicio.ave.adelante":
    "It went quiet. Now I push it forward little by little, to see how far it holds",
  "ejercicio.ave.aguanta":
    "It holds like this, and that's where we leave it, no further. We tell the tower, and go back with both engines running",
  "ejercicio.ave.noAguanta":
    "It banged again: I pull it all the way back, and shut that engine down. The airplane flies well on the other one. We tell the tower, and go back",
  "ejercicio.ave.bien":
    "Exercise done: first fly, and then that engine's lever. Engines like these are tested by putting birds into them at full power, and they have to keep running for twenty minutes. That's why we fly it calmly",
  "ejercicio.ave.bienParado":
    "Exercise done: first fly, then the lever, and since it wouldn't hold, we shut it down. Engines like these are tested by putting birds into them, and with the biggest one what they must do is shut down safely. And the airplane flies well on the other one",
  "ejercicio.parabrisas.antes":
    "Today we practise a bird hitting the windshield as we climb. You'll hear a thud and see a smear, with the glass cracked. It's startling, but the glass holds: it's made for that. First we fly, looking through where you can see. Then we check the crack, tell the tower and go back",
  "ejercicio.parabrisas.golpe": "A bird hit the windshield. The glass holds: keep flying, and look through where you can see",
  "ejercicio.parabrisas.porque":
    "That glass is tested by firing a big bird at it at full speed, and it doesn't let it through. That's why we carry on calmly",
  "ejercicio.parabrisas.lapiz":
    "We have altitude now, and I check the crack: I put the tip of a pencil on it and move my head. The crack moves, so it's the outer layer. The inner one, the one that holds, is intact",
  "ejercicio.parabrisas.volver":
    "I tell the tower about the bird, so they can warn those coming, and we go back. After a bird, the airplane gets checked",
  "ejercicio.parabrisas.bien":
    "Exercise done: first you flew, calmly, looking through where you could see. The glass held, which is why they test it with birds. Now they check it, and replace the cracked glass",
  "ejercicio.amerizaje.antes":
    "Today we practise ditching: landing on the water, with no runway. An airliner did it on the Hudson River, and everyone got out. We prepare the airplane and come down slowly",
  "ejercicio.amerizaje.olas":
    "Into the waves, you stop hard. Turn until you fly along them, even if the wind ends up from the side",
  "ejercicio.amerizaje.chalecos":
    "In the back, the crew puts a life vest on everyone. It is inflated when leaving the airplane, never inside",
  "ejercicio.amerizaje.avisos":
    "That sounds because the airplane doesn't know we're going to the water. The gear stays up, and we keep coming down slowly",
  "ejercicio.amerizaje.final": "Wings level, and come down as slowly as you can, with the nose a little up",
  "ejercicio.amerizaje.bien":
    "Very good! Wings level, slowly and along the waves: that's how you touch the water. Now we get out, and the life vest is inflated outside",
  "ejercicio.amerizaje.alas": "We touched with one wing low. On the water, the wings stay level. Let's try again",
  "ejercicio.amerizaje.contraLasOlas":
    "We touched against the waves, and their face stops you hard. You touch down along them. Let's try again",
  "ejercicio.amerizaje.rapido":
    "We touched coming down fast. On the water, you touch down as slowly as you can. Let's try again",
  "ejercicio.cortante.antes":
    "Today we land with a storm near the runway. Under it the air comes down and spreads out: if the airplane warns of windshear, full power and up, without hesitating",
  "ejercicio.amerizaje.nota": "Wings {alas}°, V/S {vs} ft/min, {olas}° off the waves",
  "ejercicio.simulador.conTiempo":
    "Simulator session, with low cloud, drizzle and gusts. More than one thing may fail, and I won't tell you what or when. One at a time: fly the airplane and do each procedure",
  "ejercicio.simulador.bienDos":
    "Session done: two failures, one after the other and in bad weather, each with its procedure. That's how a simulator is flown",
  "ejercicio.regreso-pesado.antes":
    "Today we practise returning with a heavy airplane. We leave full, with everyone on board and fuel to go far, and soon after takeoff a passenger will feel unwell: we turn back. The airplane will weigh more than it may weigh for landing. We can land anyway, because safety comes first, but touching down gently",
  "ejercicio.pesado.malestar":
    "The cabin is calling: a passenger fainted. He's awake again, but a doctor on the ground should see him, so we go back. We tell the tower with PAN PAN: it's urgent, and the airplane is fine",
  "ejercicio.pesado.pesa":
    "We left with fuel to go far, and this airplane can't dump it in the air: we land heavy. We can, because the passenger comes first, but we must touch down gently: with so much weight, the gear takes less of a bump",
  "ejercicio.pesado.pesaConVaciado":
    "We left with fuel to go far. This airplane can dump it in the air, but it takes time, and the passenger shouldn't wait: we land heavy. We can, because safety comes first, but we must touch down gently: with so much weight, the gear takes less of a bump",
  "ejercicio.pesado.toma":
    "With this weight, don't let it sink faster than usual. At the end, flare as always and touch down on the spot, without floating to look for a perfect landing",
  "ejercicio.pesado.bien":
    "Exercise done: you came straight back with the heavy airplane, called PAN PAN and touched down gently. It still goes in the airplane's logbook and gets checked, as always after a heavy landing",
  "ejercicio.pesado.bienDuro":
    "Exercise done: coming straight back with the heavy airplane was the right thing to do. Before it flies again they check the gear, and next time, more gently",
  "ejercicio.fallo-de-radio.antes":
    "Today we practise losing the radio. As we climb it will go quiet, on purpose. That's fine: we set a number on the transponder that tells the tower, we fly back into the circuit and watch the tower, which will talk to us with lights",
  "ejercicio.radio.callada":
    "The radio has gone quiet: we can't hear the tower, and it can't hear us. That's fine: I set seven six zero zero on the transponder, and that number tells the tower we have no radio. We stay in the circuit, watching the tower",
  "ejercicio.radio.destellos":
    "Look at the tower: a flashing green light. It means come back to land. We answer by rocking the wings, from side to side",
  "ejercicio.radio.destellosDeNoche":
    "Look at the tower: a flashing green light. It means come back to land. At night we answer with the landing lights: I switch them on and off twice",
  "ejercicio.radio.alas":
    "That's it: the wings told the tower we saw it. Now we wait for the steady green light to land",
  "ejercicio.radio.roja":
    "Steady red light: we give way to another aircraft and stay in the circuit. We don't land: we climb, go round again and watch the tower",
  "ejercicio.radio.verde": "Steady green light: the tower is clearing us to land",
  "ejercicio.radio.bien":
    "We landed without a radio! Seven six zero zero told the tower for us, and the tower spoke to us with its light. That's how a real pilot does it",
  "ejercicio.radio.bienSinLaVerde":
    "We're on the ground. Without a radio, the runway is ours when the tower shows the steady green: next time, we wait for it and go round again",
  "ejercicio.fallo-de-radio.antesSinRadar":
    "Today we practise losing the radio. As we climb it will go quiet, on purpose. That's fine: we set the no-radio number on the transponder, we fly back into the circuit and watch the tower, which sees us coming and will talk to us with lights",
  "ejercicio.radio.calladaSinRadar":
    "The radio has gone quiet: we can't hear the tower, and it can't hear us. That's fine: I set seven six zero zero, as we always do without a radio, for anyone who has us on their screen. The tower can tell because we don't answer and it sees us coming back. We stay in the circuit, watching the tower",
  "ejercicio.radio.bienSinRadar":
    "We landed without a radio! The tower could tell because we weren't answering, saw us coming, and spoke to us with its light. And seven six zero zero was there for anyone who could see it. That's how a real pilot does it",
  "palabra.solta": "Let go!",
  "ejercicio.rumbo.antes": "Follow the river: the sun has just set. Look how the water shines",
  "ejercicio.rumbo.anochece": "It's night now and the river is getting dark. Keep the arrow still on the mark",
  "ejercicio.rumbo.seVa": "Off the mark. Come back gently, no rush",
  "ejercicio.rumbo.enLaMarca": "That's it! The arrow still on the mark",
  "ejercicio.rumbo.llegaste": "We made it! There's the river below, beside the lights",
  "ejercicio.rumbo.llegasteAlLado": "We passed to one side, but there's the river, beside the lights",
  "ejercicio.rumbo.cifra": "Heading {n}",
  "ejercicio.rumbo.desvio": "±{n}° on average",
  "ejercicio.rumbo.cierre":
    "At night, the heading is the road. Really, night takes half an hour to fall: here we sped it up",
  "ejercicio.estima.destino": "{sitio}",
  "ejercicio.estima.plan": "HDG {rumbo} for {tiempo}",
  "ejercicio.estima.antes":
    "Heading and clock, no map and no radio. Hold the heading on the card until the clock reaches zero, then look down",
  "ejercicio.estima.porQue":
    "See how the heading doesn't point straight at the town? It points a little into the wind, which pushes us sideways",
  "ejercicio.estima.porQueEnCalma":
    "No wind today, so the heading points straight at the town. Speed times time is distance",
  "ejercicio.estima.fueraDeRumbo": "The heading has wandered. Go back to the number on the card, and hold it there",
  "ejercicio.estima.unMinuto": "One minute to go. Hold the heading, and get ready to look down",
  "ejercicio.estima.debajo":
    "Look down! There's the town, right below us. Without seeing a thing, with heading and clock: that's how oceans were crossed",
  "ejercicio.estima.izquierda":
    "Look down, to your left: there's the town. That gap is how far we drifted, and next time it'll be closer",
  "ejercicio.estima.derecha":
    "Look down, to your right: there's the town. That gap is how far we drifted, and next time it'll be closer",
  "ejercicio.estima.delante": "Look ahead: the town is a little further on. We flew less than the sum asked for",
  "ejercicio.estima.detras": "Look back: we've passed the town. We flew more than the sum asked for",
  "ejercicio.estima.lejos": "{n} {u} away",
  "ejercicio.estima.cierre":
    "Speed times time is distance: with the heading corrected for the wind and a clock, you get to a place you can't see",
  "ejercicio.altimetro.plan": "From {de}, QNH {qnh} and ALT {alt} ft",
  "ejercicio.altimetro.antes":
    "We come from far away, with their pressure still in the window. Hold the needle at the altitude on the card, towards the hill",
  "ejercicio.altimetro.qnhDeAca": "QNH {qnh}",
  "ejercicio.altimetro.qnh": "The tower gives us the pressure here, and it's lower. Turn the altimeter knob to that number",
  "ejercicio.altimetro.bajo": "The needle dropped {n} ft",
  "ejercicio.altimetro.puesto":
    "See? The needle dropped, and now it tells the truth: we were lower. Climb gently back to the altitude on the card",
  "ejercicio.altimetro.deVerdad": "The needle: {dice} ft above the hill. Really: {real} ft",
  "ejercicio.altimetro.cerca":
    "Look at the hill: it's closer than the needle says. The window still has the pressure from back there",
  "ejercicio.altimetro.margen": "Above the hill: {real} ft. The needle said {dice} ft",
  "ejercicio.altimetro.pasaste": "We crossed the hill with the real margin! With the local pressure, the needle doesn't lie",
  "ejercicio.altimetro.pasasteSinPoner": "We crossed the hill lower than the needle said. Let's try again, with the local pressure",
  "ejercicio.altimetro.cierre":
    "High to low, look out below: flying towards lower pressure, the altimeter reads high. With the local QNH, it tells the truth",
  "ejercicio.altimetro.cierreSinPoner":
    "High to low, look out below: with the old pressure in the window, the altimeter read high. Try again, and turn the knob",
  "cronometro.glosa": "heading",
  // Las glosas de los relojes del helicóptero de agujas: el rótulo no se traduce. Ver `ui/relojes-del-rotor.ts`.
  "cuadro.glosa.rotor": "engine and rotor speed",
  "cuadro.glosa.par": "turning force",
  "cuadro.glosa.egt": "exhaust heat",
  "cuadro.glosa.n1": "gas producer speed",
  "cuadro.glosa.fuel": "fuel",
  "cronometro.etiqueta": "Heading {rumbo}, {reloj} to go",
  "ejercicio.brujula.antes": "Look at the compass up top and the heading indicator below: right now they agree",
  "ejercicio.brujula.virar": "Turn gently to the right, up to the mark, watching both",
  "ejercicio.brujula.seAtrasa": "See? The compass is lagging behind. In a turn, the compass lies",
  "ejercicio.brujula.seAdelanta": "See? The compass is racing ahead. In a turn, the compass lies",
  "ejercicio.brujula.baila": "We're straight now and the compass is still dancing. The heading indicator, steady",
  "ejercicio.brujula.quieta": "There it is: with the plane straight and steady, the compass tells the truth",
  "ejercicio.brujula.cabina": "The compass is in the cockpit. Go back inside to see it",
  "palabra.vira": "Turn!",
  "ejercicio.brujula.cuanto": "{n}° apart",
  "ejercicio.brujula.cierre":
    "In a turn the compass lies, and coming out it dances. The heading indicator is a gyroscope: it doesn't feel the turn, and that's why we fly by it",
  "ejercicio.giroscopo.antes": "We're flying straight north. The compass up top and the heading indicator below agree",
  "ejercicio.giroscopo.apurar": "Now we speed up the clock. Watch the heading indicator: it creeps away on its own",
  "ejercicio.giroscopo.seFue": "The heading indicator drifted and the compass didn't. Straight and steady, the compass tells the truth",
  "ejercicio.giroscopo.ponelo": "Turn the heading indicator knob until it matches the compass",
  "ejercicio.giroscopo.virando": "Not while turning: the compass lies. Straight first, then the knob",
  "ejercicio.giroscopo.puesto": "That's it! The heading indicator tells the truth again",
  "ejercicio.giroscopo.apurado": "Clock sped up: {min} min in {s} s",
  "ejercicio.giroscopo.cierre":
    "The gyro doesn't feel the turn, but it drifts on its own. Every fifteen minutes, straight and steady, set it to the compass. For real it takes an hour or more to drift this much: here we sped up the clock",
  "vuelo.giroscopo.seFue": "The heading indicator has drifted a little. Straight and steady, set it to the compass",
  "ejercicio.pitot.antes": "We're inside a cloud, and it's cold outside. Watch the airspeed needle",
  "ejercicio.pitot.gas": "Now give it full power, and hold your altitude",
  "ejercicio.pitot.acelera": "The plane speeds up and the needle doesn't move: the pitot froze. Watch the attitude and the power",
  "ejercicio.pitot.calefaccion": "Turn on the pitot heat, and wait a little",
  "ejercicio.pitot.volvio": "That's it! The ice melted, and the needle tells the truth again",
  "ejercicio.pitot.prevenido": "Well done! With the heat on beforehand, the pitot doesn't freeze",
  "ejercicio.pitot.calido": "Up here it isn't cold enough today: the pitot won't freeze. We'll try another day",
  "ejercicio.pitot.frio": "Outside: {n} °C",
  "ejercicio.pitot.cuanto": "Actual {real} {u}, and the needle shows {aguja} {u}",
  "ejercicio.pitot.cierre":
    "In cloud and cold, ice blocks the pitot and the needle stays still even as the plane speeds up. Then you fly by attitude and power. Pitot heat goes on before you enter the cloud",
  "ejercicio.gps.antes": "There's a NOTAM: the GPS may be jammed. Plan B is set: the home VOR in the NAV",
  "ejercicio.gps.seFue": "The GPS is gone: the map no longer knows where we are. The plane flies the same",
  "ejercicio.gps.planB": "Plan B: turn the OBS until the bar is centered with TO, and follow it",
  "ejercicio.gps.sintonizar": "Put the home VOR back in the NAV",
  "ejercicio.gps.centrada": "That's it! With the bar centered, we're heading straight to the station",
  "ejercicio.gps.pasada": "Made it by radio, and the GPS is back! A good pilot always has a plan B",
  "ejercicio.gps.loi": "LOI: the GPS can no longer vouch for where we are",
  "ejercicio.gps.seFueDr": "The GPS is gone. DR: it's now estimating where we are. The plane flies the same",
  "ejercicio.gps.planBCrs": "Plan B: turn the CRS until the bar is centered with TO, and follow it",
  "ejercicio.gps.nav": "NAV {id} {mhz}",
  "ejercicio.gps.obs": "OBS {curso}",
  "ejercicio.gps.crs": "CRS {curso}",
  "ejercicio.gps.integOk": "INTEG OK",
  "ejercicio.gps.cierre":
    "The GPS can go out: jamming announced by a NOTAM, too few satellites in view, or the antenna. What doesn't depend on it keeps working: the radio, the compass, the heading indicator and the clock. That's why plan B is set up before you leave",
  "tormenta.rotulo.rodearDerecha": "Go around on the right: {n} {u} from the red",
  "tormenta.rotulo.rodearIzquierda": "Go around on the left: {n} {u} from the red",
  "tormenta.rotulo.masLejos": "This way you pass {n} {u} from the red: turn more",
  "tormenta.rotulo.asiVa": "That's it! You pass {n} {u} from the red",
  "tormenta.rotulo.rayoLejos": "Lightning in the storm: from afar it can't hurt us",
  "tormenta.rotulo.adentro": "Inside: seat belt, wings level, keep straight",
  "tormenta.rotulo.rayoEnElAvion": "Lightning hit the plane: nothing happens",
  "tormenta.rotulo.salimos": "Out. We never fly into a storm: again",
  "tormenta.rotulo.bien": "Well clear! You passed {n} {u} from the red",
  "tormenta.rotulo.bienCerca": "Passed {n} {u} from the red: next time, {m} {u}",

  "tactil.palanca": "Stick",
  "tactil.timon": "Rudder pedals",
  "tactil.motor": "Throttle",
  "tactil.ciclico": "Cyclic",
  "tactil.pedales": "Pedals",
  "tactil.colectivo": "Collective",
  "galon.manga": "The instructor\u2019s sheet",
  "galon.aproximacion": "Stabilised approach",
  "galon.toma": "Landing",
  "galon.aros": "The rings",
  "galon.velocidad": "Speed",
  "galon.rodaje": "Taxiing",
  "galon.frustrada": "Go-around when it was needed",
  "galon.aproximacion.corta": "Approach",
  "galon.toma.corta": "Landing",
  "galon.aros.corta": "Rings",
  "galon.velocidad.corta": "Speed",
  "galon.rodaje.corta": "Taxi",
  "galon.frustrada.corta": "Go-around",
  "hoja.vuelta": "Walk-around, complete",
  "hoja.vueltaAMedias": "Walk-around, halfway",
  "hoja.enTierra": "You stayed on the ground today: well decided",
  "hoja.abortado": "Take-off rejected in time: well decided",
  "manga.grado": "Your rank on your sleeve: {grado}",

  "language.label": "Language",
  "language.changed": "Language: {name}",

  /*
   * What you can see out of the window. The name and the height are data,
   * straight from OpenStreetMap, so no article goes in front of the name.
   */
  "hito.izquierda": "left",
  "hito.derecha": "right",
  "hito.montana": "Look out of the window, on your {lado}: {nombre}, {altura} metres.",
  "hito.isla": "On your {lado} we are leaving {nombre} behind.",
  "hito.ciudad": "Down there, on your {lado}, {nombre}.",
  /* The same, said by the instructor sitting beside you in a light aircraft. */
  "hito.montana.vos": "Look out of the window, on your {lado}: {nombre}, {altura} metres.",
  "hito.isla.vos": "On your {lado} we are leaving {nombre} behind.",
  "hito.ciudad.vos": "Down there, on your {lado}, {nombre}.",
  "hito.unBarco": "a ship",
  "hito.otroAvion": "another aeroplane",
  "hito.avion.vos": "Look, on your {lado}: another aeroplane.",
  "hito.cruzDelSur": "Southern Cross",
  "hito.polar": "Pole Star",
  "luces.deFrente": "Green on your left and red on your right: it's coming towards you",
  "luces.seAleja": "Only the white light: it's moving away",
  "luces.cruzaIzquierda": "You see its red light: it's heading to your left",
  "luces.cruzaDerecha": "You see its green light: it's heading to your right",
  /*
   * What you can see out of the window, written by hand: one sentence per
   * place, with something worth remembering. The side goes first, as a
   * separate sentence, and the captain says hello the first time.
   */
  "ventanilla.saludo": "Hello again, this is your captain speaking.",
  "ventanilla.lado.izquierda": "If you're sitting on the left, take a look out of the window.",
  "ventanilla.lado.derecha": "If you're sitting on the right, take a look out of the window.",
  "ventanilla.teide":
    "That giant is Mount Teide: three thousand seven hundred and fifteen metres, the highest mountain in Spain. It's a volcano, and in winter it even wears a cap of snow.",
  "ventanilla.canadas":
    "At the foot of Teide lies Las Cañadas: a giant crater more than ten kilometres across. And those strangely shaped rocks are the Roques de García, carved by wind, rain and ice.",
  "ventanilla.anaga":
    "Those green, wrinkled mountains are Anaga, one of the oldest parts of Tenerife. They keep the laurisilva, a forest that covered southern Europe millions of years ago.",
  "ventanilla.orotava":
    "That wide valley running down to the sea is the Orotava Valley. It formed when a huge piece of the island slid into the ocean, hundreds of thousands of years ago.",
  "ventanilla.gigantes":
    "That wall of rock dropping into the sea is the Cliffs of Los Gigantes: hundreds of metres, straight down to the water. That's why they're called the Giants.",
  "ventanilla.garajonay":
    "That round little island is La Gomera, and the green on top is Garajonay: a forest so damp it drinks water from the clouds. It's a World Heritage Site.",
  "ventanilla.taburiente":
    "That's La Palma, the beautiful island. Up on the rim of the Caldera de Taburiente stands the Roque de los Muchachos, full of telescopes looking at the stars.",
  "ventanilla.tajogaite":
    "That dark mountain is Tajogaite, the youngest volcano in the Canary Islands: it was born in twenty twenty-one and spent almost three months pouring out lava.",
  "ventanilla.hierro":
    "That's El Hierro, the smallest of the seven big islands. For centuries the prime meridian ran through it: the world was measured from there.",
  "ventanilla.nieves":
    "High up on Gran Canaria is the Pico de las Nieves, almost two thousand metres. Centuries ago people stored the winter snow there in pits, to have ice in summer.",
  "ventanilla.las-palmas":
    "That city by the sea is Las Palmas de Gran Canaria, the biggest in the Canary Islands. It has a beach right in town, Las Canteras, with a rock reef that shelters it from the waves.",
  "ventanilla.maspalomas":
    "That golden patch by the sea is the Maspalomas Dunes: a little sand desert that the wind keeps moving, bit by bit.",
  "ventanilla.fuerteventura":
    "That long island is Fuerteventura, the oldest in the Canaries: about twenty million years old. All that wind and rain left it this flat, with huge beaches.",
  "ventanilla.lobos":
    "That islet is Lobos: it's named after the sea wolves, a kind of seal that used to live there. And opposite, the white dunes of Corralejo, on Fuerteventura.",
  "ventanilla.timanfaya":
    "Those red and black mountains are Timanfaya, on Lanzarote. About three hundred years ago its volcanoes erupted for six years in a row, and the ground is still warm.",
  "ventanilla.barco":
    "Down there a ship is sailing from one island to another: look at the white wake it leaves on the sea.",
  "ventanilla.rio-paraguay":
    "That wide, shining river down there is the Paraguay River, which gives the country its name. It splits it in two: the Eastern Region on one side, and the Chaco on the other.",
  "ventanilla.asuncion":
    "That big city on the riverbank is Asunción, our capital. It was founded in fifteen thirty-seven, and it's called the Mother of Cities, because the people who founded many others set out from there.",
  "ventanilla.ypacarai":
    "That lake is Ypacaraí, the one in the song Recuerdos de Ypacaraí, which is sung in a great many countries.",
  "ventanilla.ypoa":
    "That big stretch of water is Lake Ypoá, the largest in Paraguay, surrounded by marshes full of birds.",
  "ventanilla.rio-parana":
    "That enormous river is the Paraná, the second longest in South America: only the Amazon beats it.",
  "ventanilla.yacyreta":
    "That long line across the Paraná is the Yacyretá dam, which we share with Argentina: the river's strength makes electricity for millions of homes.",
  "ventanilla.itaipu":
    "Over there is Itaipú, the dam we share with Brazil: one of the biggest producers of energy in the whole world.",
  "ventanilla.iguazu":
    "Over there, between Argentina and Brazil, are the Iguazú Falls: almost three hundred waterfalls. With luck you can see the cloud of spray they throw up.",
  "ventanilla.triple-frontera":
    "Right there, where the Iguazú meets the Paraná, three countries touch: Paraguay, Argentina and Brazil. It's called the Triple Frontier.",
  "ventanilla.cerro-cora":
    "Those hills are Cerro Corá, a national park. That's where the biggest war in our history ended, in eighteen seventy.",
  "ventanilla.chaco":
    "Down below is the Chaco: more than half the country, but with very few people. A vast dry forest where jaguars, armadillos and giant anteaters live.",
  "ventanilla.encarnacion":
    "That's Encarnación, the Pearl of the South, on the banks of the Paraná. In summer it has river beaches and the most famous carnival in the country.",
  "ventanilla.trinidad":
    "Those are the ruins of Trinidad, an eighteenth-century Jesuit mission. It's a World Heritage Site, together with Jesús, just nearby.",
  "ventanilla.tres-kandu":
    "Those hills are the Ybytyruzú, and the highest is Tres Kandú: eight hundred and forty-two metres, the highest point in Paraguay.",
  "ventanilla.cruz-del-sur":
    "Now look at the sky: those four stars in a cross are the Southern Cross. Stretch the long bar about four and a half times and you reach due south. That's how sailors found their way, long before GPS!",
  "ventanilla.polar":
    "Look north: that lonely star, not too high and not too low, is the Pole Star. It isn't the brightest, but it's the most useful: it hardly moves all night and it marks north. And it sits as high as we are far from the equator: here, about twenty-eight degrees.",
  /*
   * And right behind, its story: something about the place that can't be
   * seen from up here. Every fact has its source in docs/historias/fuentes.md.
   */
  "ventanilla.historia.teide":
    "And something you can't see: measured from the ocean floor, Teide is about seven thousand five hundred metres tall. It's the third-highest volcano in the world, after two in Hawaii.",
  "ventanilla.historia.canadas":
    "In spring, Las Cañadas fill with red tajinastes: towers of flowers that can be taller than a person, and that only grow in the Canary Islands. And higher up, among the stones, lives the Teide violet.",
  "ventanilla.historia.anaga":
    "Anaga has been a Biosphere Reserve since twenty fifteen: it's one of the places in Europe with the most plants and animals that live nowhere else in the world.",
  "ventanilla.historia.orotava":
    "In seventeen ninety-nine the scientist Alexander von Humboldt came through this valley. He climbed Teide and noticed that the plants change with height, as if the mountain had floors.",
  "ventanilla.historia.gigantes":
    "In the sea opposite, pilot whales live all year round: big, dark relatives of dolphins. There are very few places in the world where they stay like that.",
  "ventanilla.historia.garajonay":
    "And on La Gomera you can talk by whistling: it's the Silbo Gomero, which carries from one side of a ravine to the other and can be heard kilometres away. Children on the island learn it at school.",
  "ventanilla.historia.taburiente":
    "So that those telescopes can see well, La Palma has a law that looks after the sky: the street lamps shine down at the ground, not up. That's why you can see so many stars there at night.",
  "ventanilla.historia.tajogaite":
    "When the lava reached the sea, the island grew: two pieces of brand-new land were born along the coast, the Tajogaite fajanas. They're younger than many of the children on board.",
  "ventanilla.historia.hierro":
    "The ancient people of El Hierro, the Bimbaches, drank water from a tree, the Garoé: its leaves caught the mist and the water fell drop by drop. Even Magellan's sailors heard about it, in fifteen nineteen.",
  "ventanilla.historia.nieves":
    "The centre of the island is a World Heritage Site. There, at Risco Caído, the ancient Canarians carved a cave where the sun shines in through a hole, and its light moves across the wall with the seasons.",
  "ventanilla.historia.las-palmas":
    "In fourteen ninety-two, on his way to America, Christopher Columbus stopped on Gran Canaria to fit a new rudder on the Pinta, one of his three ships.",
  "ventanilla.historia.timanfaya":
    "The ground there is still so hot that if they pour water into a hole, it shoots up like a geyser. And at the restaurant on the mountain, they grill the food with the volcano's heat.",
  "ventanilla.historia.rio-paraguay":
    "Look at the river's bends, and at those horseshoe-shaped lakes beside it: they're old bends. The water eats away the outer bank of every curve, until one day the river takes a shortcut and the bend is left on its own.",
  "ventanilla.historia.asuncion":
    "When the first European ships arrived, almost five hundred years ago, the Guaraní people here were already growing maize, cassava, sweet potato and peanuts. One of those travellers wrote that in four years he hadn't eaten such good bread.",
  "ventanilla.historia.ypacarai":
    "The music of that song was written by a Paraguayan, Demetrio Ortiz. And the words were written by an Argentine poet, Zulema de Mirkin, who had never seen the lake: she was inspired by his guitar.",
  "ventanilla.historia.ypoa":
    "Lake Ypoá has floating islands: mats of plants so thick that little trees even grow on top. Over the years, some of them are joining up with the solid ground.",
  "ventanilla.historia.yacyreta":
    "In Guaraní, Yacyretá means land of the moon: jasy is the moon. That was the name of an island in the river, and the dam took its name from it.",
  "ventanilla.historia.itaipu":
    "In Guaraní, Itaipú means the stone that sounds: that was the name of an island in the river, near where the dam was built. Its first turbine began to turn in nineteen eighty-four.",
  "ventanilla.historia.iguazu":
    "In Guaraní, Iguazú means big water. In fifteen forty-two Álvar Núñez Cabeza de Vaca reached it on his way to Asunción, and had to carry his canoes on foot to get around the falls.",
  "ventanilla.historia.triple-frontera":
    "On each bank there's a landmark painted in the colours of its flag: sky blue and white in Argentina, green and yellow in Brazil, and red, white and blue in Paraguay.",
  "ventanilla.historia.cerro-cora":
    "In the forests of Cerro Corá the mboreví still lives, the tapir: the biggest land animal in South America, with a little trunk for a nose.",
  "ventanilla.historia.chaco":
    "In the Chaco grows the samuhú, the bottle tree: a tree with a trunk as fat as a bottle, which stores water for the dry months.",
  "ventanilla.historia.encarnacion":
    "Encarnación was born in sixteen fifteen as a mission village, founded by Roque González de Santa Cruz, a priest born in Asunción. Today the bridge that joins it to Posadas, in Argentina, bears his name.",
  "ventanilla.historia.trinidad":
    "Inside its church there are angels carved in stone, playing music: harp, organ, trumpets and flute. They've been there for more than two hundred and fifty years.",
  "ventanilla.historia.cruz-del-sur":
    "More than four hundred years ago, Father José de Acosta wrote that these four stars were called the Crucero, and that sailors used the star at the foot of the cross to measure how far south they were.",
  /* The alt text of the illustration shown while the story is told. */
  "historia.foto.teide": "Mount Teide cut in half: the part above the sea and the part below",
  "historia.foto.canadas": "Red tajinastes taller than a person, in front of Mount Teide",
  "historia.foto.anaga": "The Anaga laurel forest with a pigeon, a chiffchaff and a snail",
  "historia.foto.orotava": "Humboldt drawing the plant layers of Mount Teide",
  "historia.foto.gigantes": "A family of pilot whales swimming below the cliffs",
  "historia.foto.garajonay": "A man whistles across the ravine and a boy listens on the other side",
  "historia.foto.taburiente": "Telescopes under the stars and street lamps that only light the ground",
  "historia.foto.tajogaite": "The new black lava land of Tajogaite, reaching into the sea",
  "historia.foto.hierro": "The Garoé tree catches the fog and its water drips into the pools",
  "historia.foto.nieves": "A sunbeam enters the Risco Caído cave through a hole in the roof",
  "historia.foto.las-palmas": "Carpenters fitting a new rudder to the Pinta",
  "historia.foto.timanfaya": "Steam shoots from the ground and food is grilled with volcanic heat",
  "historia.foto.rio-paraguay": "The Paraguay River with its bends and horseshoe-shaped lakes",
  "historia.foto.asuncion": "A Guaraní village harvesting maize, cassava, sweet potato and peanuts",
  "historia.foto.ypacarai": "A guitarist plays and a poet imagines Lake Ypacaraí",
  "historia.foto.ypoa": "A floating island on Lake Ypoá, its roots hanging under the water",
  "historia.foto.yacyreta": "The full moon over an island in the Paraná River, at night",
  "historia.foto.itaipu": "Water crashing on the river rocks, with the Itaipú dam behind",
  "historia.foto.iguazu": "People carrying canoes on foot around the Iguazú falls",
  "historia.foto.triple-frontera": "The three Triple Frontier markers, each in its country's colours",
  "historia.foto.cerro-cora": "A tapir and its calf beside a forest stream",
  "historia.foto.chaco": "A bottle-trunked samuhú tree, a rhea and an armadillo",
  "historia.foto.encarnacion": "Encarnación's riverbank in 1615 and today, with the bridge to Posadas",
  "historia.foto.trinidad": "Musician angels carved in the red stone of Trinidad",
  "historia.foto.cruz-del-sur": "A sailor measures the Southern Cross with a cross-staff",
  /* The illustrations: what is seen, for whoever cannot see it. Nothing says whether Ara is a boy or a girl. */
  "ilustracion.pasaje-embarque": "The cabin still empty: families with little ones board first",
  "ilustracion.pasaje-lleno": "The full cabin, everyone in their seat, and Ara by the window",
  "ilustracion.pasaje-tripulante": "The flight attendant talking to Ara, next to the seat",
  "ilustracion.pasaje-ara-ventanilla": "Ara, face against the window, looking at the wing and engine",
  "ilustracion.pasaje-comandante": "Captain Jazlyn in the cockpit, above the clouds",
  "ilustracion.ara-durmiendo": "Ara asleep by the window, with the blanket and the seat belt over it",
  "ilustracion.ara-sonando": "Ara smiling in a dream of a plane flying over the islands",
  "ilustracion.fuera-jaz-20": "The JAZ 20 flying over the river and the forest",
  "ilustracion.fuera-jaz-25": "The JAZ 25 flying low over a crop field",
  "ilustracion.fuera-jaz-40": "The JAZ 40 flying over a lake among the hills",
  "ilustracion.fuera-jaz-60": "The JAZ 60 flying over the wetlands",
  "ilustracion.fuera-jaz-50": "The JAZ 50 taking off from the farm's grass strip",
  "ilustracion.fuera-jaz-90": "The JAZ 90 flying above the clouds",
  "ilustracion.fuera-jaz-120": "The JAZ 120, with its four engines, above the clouds",
  "ilustracion.fuera-jaz-110": "The JAZ 110 Tijereta in profile, with its two engines under the wings",
  "ilustracion.fuera-super-puma": "The JAZ 70 flying past the Teno lighthouse, Tenerife",
  "ilustracion.cabina-super-puma": "Jazlyn flies the JAZ 70 over the rescue boat",
  "ilustracion.cabina-jaz-20": "Jazlyn at the controls of the JAZ 20, in the left seat",
  "ilustracion.cabina-jaz-25": "Jazlyn at the controls of the JAZ 25, the single-seat biplane",
  "ilustracion.cabina-jaz-40": "Jazlyn at the controls of the JAZ 40, with an engine on each wing",
  "ilustracion.cabina-jaz-60": "Jazlyn at the controls of the JAZ 60 and its screens",
  "ilustracion.cabina-jaz-50": "Jazlyn at the controls of the JAZ 50, with its levers in the ceiling",
  "ilustracion.cabina-jaz-90": "Jazlyn at the controls of the JAZ 90, with Mount Teide ahead",
  "ilustracion.cabina-jaz-120": "Jazlyn at the controls of the JAZ 120, at night under the Southern Cross",
  "ilustracion.cabina-jaz-110": "The JAZ 110 cabin at night, with two aisles and passengers seen from behind",
  "ilustracion.retrato-jazlyn": "Jazlyn, with the captain's cap and sunglasses",
  // Los esquemas de lo que se explica en el vuelo de pasaje, y la torre de «Luz verde» (punto 311).
  "ilustracion.mascara": "Oxygen masks drop: the dad puts one on first, then helps the little one",
  "ilustracion.nube": "A cloud under a magnifying glass: water droplets below, ice crystals above",
  "ilustracion.ala": "A wing from the side: the air flows around it and is pushed down",
  "ilustracion.motor": "Inside the engine: the fan pushes most of the air around the outside",
  "ilustracion.frio": "Frost on the outer pane; inside, warm air and a steaming cup",
  "ilustracion.oido": "Ara yawns, and air travels up inside to the ear and unblocks it",
  "ilustracion.alto": "The plane, higher than Mount Teide, flies above the sea of clouds",
  "ilustracion.meneo": "The plane inside a cloud, with the air going up and down around it",
  "ilustracion.chaleco": "The life vest goes on in the seat and is inflated outside, in the water",
  "ilustracion.maletero": "A man lifts a suitcase into the overhead bin",
  "ilustracion.torre-radio": "In the tower, the controller talks by radio to the arriving plane",
  "ilustracion.mazo": "Mazo's hillside from the window: terraced farms, little houses and paths",
  /* The same, said by the instructor sitting beside you in a light aircraft. */
  "ventanilla.vos.lado.izquierda": "Look out of the window, to your left.",
  "ventanilla.vos.lado.derecha": "Look out of the window, to your right.",
  "ventanilla.vos.teide":
    "See that huge mountain? That's Mount Teide, the highest in all of Spain. And it's a volcano!",
  "ventanilla.vos.canadas":
    "Look down, at the foot of Teide: that's Las Cañadas, a giant crater. And those strange rocks are the Roques de García.",
  "ventanilla.vos.anaga":
    "Those green, wrinkled mountains are Anaga. The laurisilva grows there, a forest that already existed millions of years ago.",
  "ventanilla.vos.orotava":
    "That valley running down to the sea is La Orotava. It formed when a giant piece of the island slid into the sea.",
  "ventanilla.vos.gigantes":
    "Look at those cliffs: they're Los Gigantes. Walls of rock dropping straight into the sea.",
  "ventanilla.vos.garajonay":
    "That island is La Gomera. The green on top is Garajonay, a forest that drinks water from the clouds.",
  "ventanilla.vos.taburiente":
    "That's La Palma. Right at the top, on the Roque de los Muchachos, there are giant telescopes for looking at the stars.",
  "ventanilla.vos.tajogaite":
    "See that black mountain? That's Tajogaite, a volcano born in twenty twenty-one. It poured out lava for almost three months!",
  "ventanilla.vos.hierro":
    "That's El Hierro, the smallest of the seven big islands. Long ago, the world was measured from there.",
  "ventanilla.vos.nieves":
    "On top of Gran Canaria is the Pico de las Nieves. People used to store snow there, in pits, to have ice in summer.",
  "ventanilla.vos.las-palmas":
    "That's Las Palmas de Gran Canaria, the biggest city in the islands. It has a beach right in the middle of town!",
  "ventanilla.vos.maspalomas":
    "See that golden patch? Those are the Maspalomas dunes: a tiny desert right by the sea.",
  "ventanilla.vos.fuerteventura":
    "That long island is Fuerteventura, the oldest of all the Canary Islands. It's about twenty million years old!",
  "ventanilla.vos.lobos":
    "That islet is Lobos. It's named after the seals that used to live there: the sea wolves.",
  "ventanilla.vos.timanfaya":
    "Those red and black mountains are Timanfaya: volcanoes that erupted for six years. The ground is still hot!",
  "ventanilla.vos.barco":
    "Look down there: a ship, with the white line it leaves behind in the water.",
  "ventanilla.vos.avion":
    "Look: another aeroplane. Looking outside is the first thing a pilot does, to see everyone else.",
  "ventanilla.vos.rio-paraguay":
    "That river is the Paraguay, which gives our country its name. The Chaco begins on the other side.",
  "ventanilla.vos.asuncion":
    "That's Asunción, the capital. It's one of the oldest cities in South America.",
  "ventanilla.vos.ypacarai":
    "That lake is Ypacaraí, the one in the song. Do you know it?",
  "ventanilla.vos.ypoa":
    "That's Lake Ypoá, the biggest in Paraguay. Lots and lots of birds live there.",
  "ventanilla.vos.rio-parana":
    "That enormous river is the Paraná. In all of South America, only the Amazon is longer.",
  "ventanilla.vos.yacyreta":
    "That long line across the river is the Yacyretá dam. It uses the water's strength to make electricity for people's homes.",
  "ventanilla.vos.itaipu":
    "Over there is Itaipú, a giant dam. It makes electricity for Paraguay and for Brazil.",
  "ventanilla.vos.iguazu":
    "Over that way are the Iguazú Falls. That's almost three hundred waterfalls!",
  "ventanilla.vos.triple-frontera":
    "That's where two rivers and three countries meet: Paraguay, Argentina and Brazil.",
  "ventanilla.vos.cerro-cora":
    "Those hills are Cerro Corá. A very big war ended there, long ago, in eighteen seventy.",
  "ventanilla.vos.chaco":
    "Down below is the Chaco: a huge dry forest where jaguars, armadillos and anteaters live.",
  "ventanilla.vos.encarnacion":
    "That's Encarnación. In summer it has beaches on the river and a very famous carnival.",
  "ventanilla.vos.trinidad":
    "Those are the ruins of Trinidad: a very old Jesuit mission, a World Heritage Site.",
  "ventanilla.vos.tres-kandu":
    "Those hills are the Ybytyruzú. That's Tres Kandú, the highest point in all of Paraguay!",
  "ventanilla.vos.cruz-del-sur":
    "Look at those four stars in a cross: that's the Southern Cross. Stretch the long bar four and a half times and you're pointing south.",
  "ventanilla.vos.polar":
    "See that lonely star to the north? That's the Pole Star. It hardly moves: all night long it marks north.",
  /* And its story, said by the instructor: shorter, to whoever sits beside her. */
  "ventanilla.vos.historia.teide":
    "Did you know? Measured from the bottom of the sea, Teide is seven thousand five hundred metres tall. It's one of the tallest volcanoes in the world!",
  "ventanilla.vos.historia.canadas":
    "In spring, red tajinastes grow down there: towers of flowers that can be taller than you. They only grow in the Canary Islands!",
  "ventanilla.vos.historia.anaga":
    "Plants and little animals live in Anaga that don't exist anywhere else in the world. Only there!",
  "ventanilla.vos.historia.orotava":
    "A long time ago a scientist called Humboldt came through this valley. He climbed Teide and realised that plants change with height, like the floors of a house.",
  "ventanilla.vos.historia.gigantes":
    "Pilot whales live in that sea all year round: big, dark cousins of dolphins.",
  "ventanilla.vos.historia.garajonay":
    "On La Gomera people talk by whistling, from one ravine to another: the Silbo Gomero. Kids learn it at school!",
  "ventanilla.vos.historia.taburiente":
    "So the telescopes can see well, the street lamps on La Palma shine downwards, not at the sky. There's a law to look after the stars!",
  "ventanilla.vos.historia.tajogaite":
    "When the lava reached the sea, the island grew: two pieces of brand-new land were born by the coast!",
  "ventanilla.vos.historia.hierro":
    "On El Hierro there was a tree that gave water: the Garoé. Its leaves caught the mist, and the water fell drop by drop.",
  "ventanilla.vos.historia.nieves":
    "The ancient Canarians made a cave where the sun shines in through a hole. Depending on the time of year, the light lands on a different part of the wall!",
  "ventanilla.vos.historia.las-palmas":
    "Christopher Columbus stopped on this island before crossing to America, to fix the rudder of one of his ships, the Pinta.",
  "ventanilla.vos.historia.timanfaya":
    "At Timanfaya the ground is so hot that they cook food with the volcano's heat. And if they pour water into a hole, it shoots straight up!",
  "ventanilla.vos.historia.rio-paraguay":
    "See those horseshoe-shaped lakes beside the river? They're old bends the river left behind when it took a shortcut.",
  "ventanilla.vos.historia.asuncion":
    "When the first ships from Europe arrived, the Guaraní people here were already growing maize, cassava, sweet potato and peanuts.",
  "ventanilla.vos.historia.ypacarai":
    "The words of that song were written by a poet who had never seen the lake. She was inspired by listening to the guitar!",
  "ventanilla.vos.historia.ypoa":
    "Lake Ypoá has floating islands! They're mats of plants, and little trees even grow on top.",
  "ventanilla.vos.historia.yacyreta":
    "Do you know what Yacyretá means in Guaraní? Land of the moon: jasy is the moon.",
  "ventanilla.vos.historia.itaipu":
    "Itaipú means the stone that sounds, in Guaraní. That was the name of an island in the river.",
  "ventanilla.vos.historia.iguazu":
    "Iguazú means big water, in Guaraní. Long ago, some travellers had to carry their canoes on foot to get past the falls.",
  "ventanilla.vos.historia.triple-frontera":
    "On each bank there's a column painted in the colours of its flag. Three banks, three flags!",
  "ventanilla.vos.historia.cerro-cora":
    "The mboreví lives in those forests, the tapir: the biggest land animal in South America, with a little trunk!",
  "ventanilla.vos.historia.chaco":
    "In the Chaco there's a tree with a fat belly like a bottle: the samuhú. It keeps water inside for when it doesn't rain!",
  "ventanilla.vos.historia.encarnacion":
    "Encarnación started more than four hundred years ago, as a mission village. And a long bridge joins it to Argentina!",
  "ventanilla.vos.historia.trinidad":
    "In the church at Trinidad there are stone angels playing the harp, the organ and the flute. A stone orchestra!",
  "ventanilla.vos.historia.cruz-del-sur":
    "Long ago, these stars were called the Crucero, and sailors used them to know how far south they were.",

  /*
   * El guion de la cabina: el plan y el descenso de la comandante, y la
   * tripulación. La voz está grabada en castellano, como el resto de la
   * megafonía; esto es lo que se lee en la tira. Ver `audio/megafonia.ts`.
   */
  "comandante.previsto.vuelo": "The flight will take about {n} minutes.",
  "comandante.previsto.nivel": "We'll be flying at {n} thousand feet.",
  "comandante.previsto.vuelo.h75": "The flight will take about an hour and a quarter.",
  "comandante.previsto.vuelo.h90": "The flight will take about an hour and a half.",
  "comandante.previsto.vuelo.h105": "The flight will take about an hour and forty-five minutes.",
  "comandante.previsto.vuelo.h120": "The flight will take about two hours.",
  "comandante.descenso.hacia":
    "Ladies and gentlemen, this is your captain again. We're starting our descent.",
  "comandante.descenso.vuelta":
    "Ladies and gentlemen, this is your captain again. We're starting our descent back to the airport.",
  "comandante.descenso.hacia.pettirossi":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into Asunción.",
  "comandante.descenso.hacia.guarani":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into Ciudad del Este.",
  "comandante.descenso.hacia.encarnacion":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into Encarnación.",
  "comandante.descenso.hacia.concepcion":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into Concepción.",
  "comandante.descenso.hacia.pedro-juan":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into Pedro Juan Caballero.",
  "comandante.descenso.hacia.estigarribia":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into Mariscal Estigarribia.",
  "comandante.descenso.hacia.ayolas":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into Ayolas.",
  "comandante.descenso.hacia.pilar":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into Pilar.",
  "comandante.descenso.hacia.yvytu-rape":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into Yvytu Rape, the Granja Óga airstrip.",
  "comandante.descenso.hacia.tenerife-norte":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into Tenerife North.",
  "comandante.descenso.hacia.tenerife-sur":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into Tenerife South.",
  "comandante.descenso.hacia.gran-canaria":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into Gran Canaria.",
  "comandante.descenso.hacia.lanzarote":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into Lanzarote.",
  "comandante.descenso.hacia.fuerteventura":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into Fuerteventura.",
  "comandante.descenso.hacia.la-palma":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into La Palma.",
  "comandante.descenso.hacia.el-hierro":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into El Hierro.",
  "comandante.descenso.hacia.la-gomera":
    "Ladies and gentlemen, this is your captain again. We're starting our descent into La Gomera.",
  "comandante.minutos": "We'll be landing in about {n} minutes.",
  "comandante.minutos.h75": "We'll be landing in about an hour and a quarter.",
  "comandante.minutos.h90": "We'll be landing in about an hour and a half.",
  "comandante.minutos.h105": "We'll be landing in about an hour and forty-five minutes.",
  "comandante.minutos.h120": "We'll be landing in about two hours.",
  "comandante.cielo.despejado": "The sky there is clear.",
  "comandante.cielo.nubes": "There are a few clouds there.",
  "comandante.cielo.nublado": "It's cloudy there.",
  "comandante.cielo.lluvia": "It's raining there.",
  "comandante.cielo.tormenta":
    "There's a storm there, so it may get a little bumpy: keep your seatbelt fastened and relax.",
  "comandante.cielo.niebla": "It's foggy there.",
  "comandante.temperatura": "The temperature is {n} degrees.",
  "comandante.temperaturaBajoCero": "The temperature is {n} degrees below zero.",
  "comandante.aproximacion": "Cabin crew, prepare for landing.",
  "comandante.cinturones":
    "Ladies and gentlemen, we are preparing to land: please check that your seatbelt is securely fastened. There is no cabin crew on this aircraft, so I am asking you myself. Thank you.",
  "comandante.descensoDeEmergencia": "Cabin crew, emergency descent.",
  "comandante.alturaSegura": "Cabin crew, we have reached a safe altitude.",
  "comandante.mascaras":
    "Ladies and gentlemen, this is your captain speaking. Put on your oxygen mask over your nose and mouth: yours first, then help others. We are descending quickly to an altitude where the air is breathable.",
  "comandante.yaSeRespira":
    "Ladies and gentlemen, this is your captain speaking. We are now at an altitude where the air is breathable: you may remove your mask. We are heading to the nearest airport. Thank you for staying calm.",
  "tripulacion.servicio.mango":
    "Ladies and gentlemen, in a few minutes we'll come through the cabin with our service: fresh water, and dried mango from Granja Óga. Enjoy!",
  "tripulacion.servicio.pina":
    "Ladies and gentlemen, in a few minutes we'll come through the cabin with our service: fresh water, and dried pineapple from Granja Óga. Enjoy!",
  "tripulacion.servicio.banana":
    "Ladies and gentlemen, in a few minutes we'll come through the cabin with our service: fresh water, and dried banana from Granja Óga. Enjoy!",
  "tripulacion.servicio.mani":
    "Ladies and gentlemen, in a few minutes we'll come through the cabin with our service: fresh water, and roasted peanuts from Granja Óga. Enjoy!",
  "tripulacion.servicio.chipa":
    "Ladies and gentlemen, in a few minutes we'll come through the cabin with our service: fresh water, and chipa from Granja Óga. Enjoy!",
  "tripulacion.servicio.mbeju":
    "Ladies and gentlemen, in a few minutes we'll come through the cabin with our service: fresh water, and mbejú from Granja Óga. Enjoy!",
  "tripulacion.servicio.largo":
    "And as it's a long flight, we also have hot coffee and tea.",
  "tripulacion.cinturones":
    "Ladies and gentlemen, the seatbelt sign is on. Please fasten your seatbelt, bring your seat back upright and stow your tray table. Thank you.",
  "tripulacion.servicio.pausa":
    "Ladies and gentlemen, due to the turbulence we're pausing the service for a little while, and the cabin crew will take their seats. We'll carry on as soon as it settles.",
  "tripulacion.servicio.seguimos":
    "It's settled down: we're resuming the service. Thank you very much for your patience.",
  "tripulacion.mascaras":
    "Ladies and gentlemen: pull the mask towards you, place it over your nose and mouth and breathe normally. Put on your own first, then help others. We are descending to an altitude where the air is breathable.",
  "tripulacion.canario.mascaras":
    "Ladies and gentlemen: pull the mask towards you, place it over your nose and mouth and breathe normally. Put on your own first, then help others. We are descending to an altitude where the air is breathable.",
  "tripulacion.canario.servicio.mango":
    "Ladies and gentlemen, in a few minutes we'll come through the cabin with our service: water, and dried mango from Granja Óga. Enjoy!",
  "tripulacion.canario.servicio.pina":
    "Ladies and gentlemen, in a few minutes we'll come through the cabin with our service: water, and dried pineapple from Granja Óga. Enjoy!",
  "tripulacion.canario.servicio.banana":
    "Ladies and gentlemen, in a few minutes we'll come through the cabin with our service: water, and dried banana from Granja Óga. Enjoy!",
  "tripulacion.canario.servicio.mani":
    "Ladies and gentlemen, in a few minutes we'll come through the cabin with our service: water, and roasted peanuts from Granja Óga. Enjoy!",
  "tripulacion.canario.servicio.mango.paraguay":
    "Ladies and gentlemen, in a few minutes we'll come through the cabin with our service: water, and dried mango; a taste of Paraguay, from Granja Óga. Enjoy!",
  "tripulacion.canario.servicio.pina.paraguay":
    "Ladies and gentlemen, in a few minutes we'll come through the cabin with our service: water, and dried pineapple; a taste of Paraguay, from Granja Óga. Enjoy!",
  "tripulacion.canario.servicio.banana.paraguay":
    "Ladies and gentlemen, in a few minutes we'll come through the cabin with our service: water, and dried banana; a taste of Paraguay, from Granja Óga. Enjoy!",
  "tripulacion.canario.servicio.mani.paraguay":
    "Ladies and gentlemen, in a few minutes we'll come through the cabin with our service: water, and roasted peanuts; a taste of Paraguay, from Granja Óga. Enjoy!",
  "tripulacion.canario.servicio.largo":
    "And as it's a long flight, we also have coffee and tea.",
  "tripulacion.canario.cinturones":
    "Ladies and gentlemen, the seatbelt sign is on. Please fasten your seatbelt, bring your seat back upright and stow your tray table. Thank you.",
  "tripulacion.canario.servicio.pausa":
    "Ladies and gentlemen, due to the turbulence we're pausing the service for a little while, and the cabin crew will take their seats. We'll carry on as soon as it settles.",
  "tripulacion.canario.servicio.seguimos":
    "It's settled down: we're resuming the service. Thank you very much for your patience.",
  "tripulacion.cabinaAsegurada": "Cabin secure for takeoff.",
  "tripulacion.canario.cabinaAsegurada": "Cabin secure for takeoff.",
  /*
   * Off the runway and taxiing in, what any cabin crew says. See
   * `audio/anuncio-tras-la-toma.ts`.
   */
  "tripulacion.bienvenidos": "Ladies and gentlemen, welcome to {campo}.",
  "tripulacion.bienvenidos.pettirossi": "Ladies and gentlemen, welcome to Asunción.",
  "tripulacion.bienvenidos.guarani": "Ladies and gentlemen, welcome to Ciudad del Este.",
  "tripulacion.bienvenidos.encarnacion": "Ladies and gentlemen, welcome to Encarnación.",
  "tripulacion.bienvenidos.pedro-juan": "Ladies and gentlemen, welcome to Pedro Juan Caballero.",
  "tripulacion.trasLaToma":
    "Please remain seated with your seatbelt fastened until the aircraft has come to a complete stop and the seatbelt sign has been switched off. You may now use your mobile phones. Please take care when opening the overhead bins, as items may have moved during the flight. Thank you.",
  "tripulacion.canario.bienvenidos": "Ladies and gentlemen, welcome to {campo}.",
  "tripulacion.canario.bienvenidos.tenerife-norte": "Ladies and gentlemen, welcome to Tenerife North.",
  "tripulacion.canario.bienvenidos.tenerife-sur": "Ladies and gentlemen, welcome to Tenerife South.",
  "tripulacion.canario.bienvenidos.gran-canaria": "Ladies and gentlemen, welcome to Gran Canaria.",
  "tripulacion.canario.bienvenidos.lanzarote": "Ladies and gentlemen, welcome to Lanzarote.",
  "tripulacion.canario.bienvenidos.fuerteventura": "Ladies and gentlemen, welcome to Fuerteventura.",
  "tripulacion.canario.bienvenidos.la-palma": "Ladies and gentlemen, welcome to La Palma.",
  "tripulacion.canario.bienvenidos.la-gomera": "Ladies and gentlemen, welcome to La Gomera.",
  "tripulacion.canario.bienvenidos.el-hierro": "Ladies and gentlemen, welcome to El Hierro.",
  "tripulacion.canario.trasLaToma":
    "Please remain seated with your seatbelt fastened until the aircraft has come to a complete stop and the seatbelt sign has been switched off. You may now use your mobile phones. Please take care when opening the overhead bins, as items may have moved during the flight. Thank you.",
  "servicio.rotulo": "In-flight service",

  /*
   * Tapping a piece of the panel explains it, and the corner of flight
   * curiosities. See `ui/explicaciones-de-serie.ts`. Only the recorded
   * voice says them: they never fall back to the browser's voice.
   */
  "explica.oir": "Listen again",
  "explica.curiosidades": "Flight curiosities",
  "explica.velocidad.corta": "Speed",
  "explica.velocidad.texto":
    "IAS is the speed of the air flowing over the wing, in knots. The wing only holds the plane up if the air flows fast: too slow and it stops holding, too fast and the plane suffers. Stay in the green. It is measured by a little tube facing forward: the pitot.",
  "explica.altitud.corta": "Height",
  "explica.altitud.texto":
    "ALT is the altitude: how many feet above the sea you are. A thousand feet is about three hundred metres. The altimeter doesn't look at the ground: it measures how much the air above you weighs, and higher up it weighs less. That's why it needs the pressure of the day. The pink mark is the altitude you asked the plane for.",
  "explica.rumbo.corta": "Heading",
  "explica.rumbo.texto":
    "HDG is the heading: where the nose of the plane points, in degrees, like a compass. North is 360, east 90, south 180 and west 270. Runways are named after their heading: runway 03 points at 30 degrees.",
  "explica.actitud.corta": "Horizon",
  "explica.actitud.texto":
    "This is the artificial horizon. Blue is the sky and brown is the ground; the little yellow plane in the middle is you. If the blue goes down, the nose is going up; if it tilts, you are turning. It lets you fly straight even when you can't see anything outside, inside a cloud.",
  "explica.variometro.corta": "Up or down",
  "explica.variometro.texto":
    "V/S tells you whether the plane is climbing or descending, and how fast, in feet per minute. Up is climbing, down is descending, and in the middle the plane is level.",
  "explica.coordinador.corta": "Turn",
  "explica.coordinador.texto":
    "The little plane tilts when you turn, and shows how fast the plane is turning. The ball underneath says whether the turn is clean: if it slides to one side, you bring it back to the middle with the pedal on that side.",
  "explica.motor.corta": "Engine",
  "explica.motor.texto":
    "How hard the engine is working. On propeller planes it is measured in turns per minute, RPM; on jets, by how fast the big fan at the front spins, N1. More power means going faster or climbing; less power, going slower or descending. On a jet the needle takes a few seconds to reach what you asked for: a big engine doesn't hurry.",
  "explica.fli.corta": "Power left",
  "explica.fli.texto":
    "The FLI shows how much power each engine has left before it reaches its first limit. A helicopter engine has three: torque, the force the gearbox that turns the rotor can take; the turbine temperature; and the gas generator speed, NG. Needles 1 and 2 show whichever is closest. In the green there is power to spare; amber is takeoff power, used only for a short while; and the red line is the top.",
  "explica.rotor.corta": "The rotor",
  "explica.rotor.texto":
    "The wide white needle is rotor speed, NR. The engine governor holds it almost still at one hundred percent, whether the collective goes up or down. On top are the two thin needles of the engines' turbines, NF, married to the rotor while they drive it. If NR drops, it is the first thing to look at: the rotor is what holds you up, and without its speed it can't. To let it recover, lower the collective.",
  // The UH-1H's needle gauges: see `es-PY.ts`.
  "explica.rotor-tacometro.corta": "Revs",
  "explica.rotor-tacometro.texto":
    "This is the dual tachometer. The long needle is the speed of the engine's turbine, and the short one, the rotor's. While the engine drives the rotor they go together, one on top of the other, in the green: the governor holds them there, whether the collective goes up or down. If the engine stops, they split: the engine needle drops, and you look after the rotor needle by lowering the collective, because the rotor is what holds you up.",
  "explica.rotor-par.corta": "Torque",
  "explica.rotor-par.texto":
    "This is the torquemeter: how hard the rotor asks the engine to work, in pounds per square inch, PSI. The more you raise the collective, the more it asks. The red line is what the transmission can take: the engine could give a bit more, but the gearbox can't stand it. Near the ground it asks for less, and away from the ground, more.",
  "explica.rotor-egt.corta": "Heat",
  "explica.rotor-egt.texto":
    "This is the exhaust temperature, the hot air coming out of the turbine, in hundreds of degrees. The harder you work the engine, the hotter it gets. In the green it can stay all the time; in the amber, half an hour at most; and the red line is never crossed.",
  "explica.rotor-n1.corta": "Compressor",
  "explica.rotor-n1.texto":
    "This is N1: how fast the gas producer spins, the part of the turbine that swallows the air, squeezes it and burns it. Running with nothing asked of it, it sits around seventy percent; the more the rotor asks, the higher it goes, up to its red line. The rotor's speed doesn't change: what changes is how hard the engine works.",
  "explica.flaps.corta": "Flaps",
  "explica.flaps.texto":
    "The flaps are the back part of the wing, and they slide down and out. They make the wing bigger and more curved, so it holds the plane up at a lower speed. They come out for take-off and landing, and go back in for the cruise, because they also slow you down.",
  "explica.tren.corta": "Wheels",
  "explica.tren.texto":
    "The gear lights. Green means wheel down and locked, ready to touch the ground. After take-off the wheels go up, because outside they slow the air. Before landing you always check: three greens.",
  "explica.combustible.corta": "Fuel",
  "explica.combustible.texto":
    "How much fuel is left. On most planes it is inside the wings. The amber band is the reserve: what is always kept in case you have to wait or go to another airport. You never count on the reserve to get there.",
  "explica.presurizacion.corta": "Cabin air",
  "explica.presurizacion.texto":
    "Up there the air is so thin it isn't enough to breathe well. So the plane pumps air into the cabin and inflates it a little, like a balloon: inside it feels like being on a high hill, at most two thousand four hundred metres, even when outside you are above ten thousand. CAB ALT tells you how high the cabin is.",
  "explica.avisos.corta": "Warning lights",
  "explica.avisos.texto":
    "They light up when something wants you to look at it. Amber means careful; red means something has to be done now. And always in the same order: first fly the plane, then look at what's happening.",
  "explica.matricula.corta": "Registration",
  "explica.matricula.texto":
    "It is the plane's name, like a car's number plate. The first letters tell the country: ZP is Paraguay. The tower calls you by these letters, each one with its radio word: Zulu, Papa… That's why it is in plain sight, so you know they're talking to you.",
  "explica.carta.corta": "Map",
  "explica.carta.texto":
    "This is the map screen. The yellow triangle is you, and what's above it is what lies ahead. The pink line is the route of the flight plan. The diamonds are other planes: TCAS only shows you the ones flying near your altitude. Those much higher or lower don't appear, even if you can see them out of the window.",
  "explica.carta.tierra":
    "On the ground the traffic radar rests; what's on the runway, the tower tells you. That's why the screen says TCAS STBY: the system is waiting. It starts working at the holding point, before entering the runway, and meanwhile whatever is taxiing you look at out of the window.",
  "explica.tcas.corta": "Another plane",
  "explica.tcas.ra":
    "Each diamond is another plane flying near your altitude. Hollow, it's around; filled, it's close. If it turns into an amber circle, TCAS warns you —traffic, traffic— and you look for it outside. The number is hundreds of feet: +10 is a thousand feet above, and −05 five hundred below. The little arrow says whether it is climbing or descending. And in the jets, if the other plane really closes in, it turns into a red square: TCAS tells you whether to climb or descend —climb, climb— and the green band on the vertical speed indicator tells you how much.",
  "explica.arco.corta": "Green arc",
  "explica.arco.texto":
    "This green arc shows where you will reach the altitude you asked for, if you keep climbing or descending like now. If it falls before the runway, you get down with time to spare; if it falls after, you won't make it: descend faster or start earlier.",
  "explica.arco.presenta":
    "See the green arc on the map? That's where we'll reach the altitude we asked for.",
  "explica.td.corta": "Start down",
  "explica.td.texto":
    "T/D means top of descent: this is where we start going down. From this green circle, descending calmly, you reach the runway at just the right height.",
  "explica.td.presenta": "Look at the green circle on the map: that's where we start going down.",
  "explica.tc.corta": "Done climbing",
  "explica.tc.texto":
    "T/C means top of climb: this is where we finish climbing. From this green circle the plane flies level, in the cruise, until the T/D.",
  "explica.tc.presenta": "That green circle on the map is where we finish climbing.",
  "explica.senda.corta": "Glide path",
  "explica.senda.texto":
    "The diamond shows where the glide path is, the invisible ramp down to the runway. If the diamond is low, you are high: come down a bit more. If it is high, you are low. You fly towards the diamond until it sits in the middle.",
  "explica.senda.presenta":
    "There's the pink glide path diamond, next to the altitude. If we keep it in the middle, we're heading nicely for the runway.",
  "explica.gs-rodaje.corta": "Taxi",
  "explica.gs-rodaje.texto":
    "GS is the speed over the ground. While taxiing, this bar shows how fast you're going, and the pink mark how far to fill it: before a turn it drops, because turns are taken slowly. Green means you're fine; amber, that you need to brake.",
  "explica.gs-rodaje.presenta":
    "This bar shows how fast we're taxiing. Fill it up to the pink mark, no more.",
  "explica.grado-aprendiz.corta": "Student",
  "explica.grado-aprendiz.texto":
    "Student is the first rank. You're learning, and the instructor flies beside you and tells you what comes next. Getting things wrong is learning too: every flight counts.",
  "explica.grado-piloto.corta": "Pilot",
  "explica.grado-piloto.texto":
    "A pilot can already take off and land. You fly the plane from stand to stand, and the instructor helps when you need it.",
  "explica.grado-comandante.corta": "Captain",
  "explica.grado-comandante.texto":
    "Being captain doesn't mean you're in charge: it means you answer for the plane and for everyone on board. To get there you need to have gone around at least once, because knowing when not to land is what keeps everyone safe. That's why with this rank you can fly without the instructor.",
  "explica.grado-instructora.corta": "Instructor",
  "explica.grado-instructora.texto":
    "An instructor knows enough to teach someone else. She answers for her plane and, on top of that, for what the person flying beside her learns.",
  "explica.sin-instructora.corta": "No instructor",
  "explica.sin-instructora.texto":
    "You fly without the instructor because you already know how to look after yourself. She stays quiet and only speaks up if there's danger: the ground too close, another plane, a stall, an order from the tower or a go-around that's needed. The tower and the aircraft's own voice carry on as usual. You need to be a captain to choose it.",
  "explica.galones.corta": "Stripes",
  "explica.galones.texto":
    "The stripes on the sleeve show your rank, as in any airline: one for someone learning; two, second officer; three, first officer, who already flies the plane; and four, the captain. Four stripes don't mean she's more in charge: they mean she answers for everyone on board. What you did well on each flight doesn't go on the sleeve: the instructor ticks it on her sheet.",
  "explica.hoja.corta": "The instructor's sheet",
  "explica.hoja.texto":
    "After each flight, the instructor fills in a sheet with the parts of the flight: the walk-around, the approach, the landing, the go-around if it was needed, the speed and the taxiing. She ticks each one you did well. That's how a real flight school assesses you. What doesn't come out yet isn't crossed out: you practise it on the next flight.",
  "explica.sello.veve.corta": "¡Veve!",
  "explica.sello.veve.texto":
    "Veve! The stamp for your first take-off. Veve means 'to fly' in Guaraní.",
  "explica.sello.karumbe.corta": "Karumbe",
  "explica.sello.karumbe.texto":
    "Karumbe, the tortoise: you taxied the whole runway, slowly and down the middle. At airfields without a taxiway, that's how you get to the end of the runway.",
  "explica.sello.mainumby.corta": "Mainumby",
  "explica.sello.mainumby.texto":
    "Mainumby, the hummingbird: you flew really slowly, level, without stalling. Slow flight is practised at flying school to get to know your aeroplane.",
  "explica.sello.nanduti.corta": "Ñandutí",
  "explica.sello.nanduti.texto":
    "Ñandutí: you flew through a cloud, white inside like the lace. Inside you can't see a thing and you fly by your instruments, so it's only done in aeroplanes equipped for it.",
  "explica.sello.tajamar.corta": "Around the pond",
  "explica.sello.tajamar.texto":
    "Around the pond: you flew a full circle around the farm's tajamar, where the cattle drink. Turns around a point teach you to correct for the wind.",
  "explica.sello.tres-toques.corta": "Three touch-and-goes",
  "explica.sello.tres-toques.texto":
    "Three touch-and-goes: you touched the runway and climbed away three times in a row, without stopping. That's how landings are practised at flying school.",
  "explica.sello.primer-solo.corta": "First Solo",
  "explica.sello.primer-solo.texto":
    "Your first solo: you took off and landed with no instructor, on your own. Every pilot remembers that day forever.",
  "explica.sello.chipa-volandera.corta": "Flying chipa",
  "explica.sello.chipa-volandera.texto":
    "Flying chipa: you left one airfield and landed at another. Your first cross-country flight, like the chipa that travels from town to town.",
  "explica.sello.jasy.corta": "Jasy",
  "explica.sello.jasy.texto":
    "Jasy, the moon: you landed at night. At night you find the runway by its lights, and you come down even more calmly.",
  "explica.sello.mbarete.corta": "Mbarete",
  "explica.sello.mbarete.texto":
    "Mbarete means strong. You gave up in time, when something wasn't right: it takes strength not to carry on. That's what good pilots do.",
  "explica.sello.ruta-jesuitica.corta": "Jesuit Route",
  "explica.sello.ruta-jesuitica.texto":
    "Jesuit Route: you flew at Encarnación and Ayolas, the land of the Jesuit missions, with their stone ruins more than two hundred years old.",
  "explica.sello.teno.corta": "Teno Lighthouse",
  "explica.sello.teno.texto":
    "Teno Lighthouse: you went to fetch the people stranded by the lighthouse and flew them to Garachico harbour, as the Army helicopters did in 2016. That's what a helicopter is for: it sets down where there's no runway, and sometimes not even a road.",
  "explica.foto.itaipu.corta": "Itaipú",
  "explica.foto.itaipu.texto":
    "Photo! Look: up there is the lake, and down below, the river. The wall keeps them apart, and the lake sits more than a hundred metres higher. That's how it makes electricity: the water falls from the lake to the turbines at the foot of the wall, and spins them as it falls.",
  "explica.foto.monday.corta": "Monday Falls",
  "explica.foto.monday.texto":
    "Photo! The river runs over hard black rock, basalt, and where the rock makes a step, the water falls about forty metres. Below, the force of the water keeps digging into the rock: that's why there's a deep pool and a gorge.",
  "explica.foto.trinidad.corta": "Trinidad",
  "explica.foto.trinidad.texto":
    "Photo! Look from above: in the middle is the square, a big one, where the whole town gathered. On one side, the church, the biggest building; and on the others, the houses of the Guaraní families, in long rows with porches so nobody got wet when it rained.",
  "cuaderno.fotos": "Your photos",
  "explica.sello.pettirossi.corta": "Pettirossi's feat",
  "explica.sello.pettirossi.texto":
    "Pettirossi's feat: you have flown at every airfield in Paraguay. Silvio Pettirossi was the first Paraguayan aviator, and Asunción's airport bears his name.",
  "explica.sello.planeador.corta": "The glider",
  "explica.sello.planeador.texto":
    "The glider: you reached the runway with no engine, gliding. It's what pilots practise for the day an engine stops: calmly, at gliding speed, towards the runway you can reach.",
  "explica.sello.manos-de-seda.corta": "Silk hands",
  "explica.sello.manos-de-seda.texto":
    "Silk hands: you came down the glide path at your speed and settled nicely on the runway. A stabilised approach like that is what an examiner looks at most.",
  "explica.sello.transchaco.corta": "Transchaco",
  "explica.sello.transchaco.texto":
    "Transchaco: you flew between Asunción and Mariscal Estigarribia, over the Chaco, along the Transchaco highway. A long flight, the kind you plan before you leave.",
  "explica.sello.cien-horas.corta": "One hundred hours",
  "explica.sello.cien-horas.texto":
    "One hundred hours: your logbook now has a hundred hours of flight. Hours are what really count for a pilot, and these are all yours.",
  "explica.persianas.corta": "The windows",
  "explica.persianas.texto":
    "For take-off and landing the window shades go up, and at night the cabin lights are dimmed. That way you can see outside if something happens, and your eyes are already used to the light outside if you need to get out. On some new planes the crew clears all the windows at once.",
  "explica.video-seguridad.corta": "Before take-off",
  "explica.video-seguridad.texto":
    "Before take-off, the crew shows where the exits are, how the seat belt fastens, the life vest and the masks. Even if you fly often, you always watch: every plane is different, and the nearest exit may be behind you.",
  "explica.mascaras.corta": "The masks",
  "explica.mascaras.texto":
    "If the cabin loses its air, masks drop from the ceiling. Put yours on first and then help the person next to you, even a child: without air you couldn't help anyone. Oxygen is flowing even if the bag doesn't inflate, and the plane descends right away to where you can breathe well.",
  "explica.no-fumar.corta": "No smoking",
  "explica.no-fumar.texto":
    "There's no smoking on the plane, not even electronic cigarettes, and least of all in the toilet: a fire in the air is one of the most dangerous things there is. That's why the toilets have smoke detectors.",
  "explica.cinturon.corta": "The seat belt",
  "explica.cinturon.texto":
    "Even when the seat belt sign is off, keep it on loosely while you're seated. Sometimes the air moves suddenly without warning, with a clear sky, and the belt is what keeps you in your seat.",
  "explica.mesitas.corta": "Table and seat back",
  "explica.mesitas.texto":
    "For take-off and landing, the table stowed and the seat back upright. That way nobody gets hurt if the plane brakes hard, and the aisle to the exit stays clear in case you need to get out fast.",
  "explica.modo-avion.corta": "Flight mode",
  "explica.modo-avion.texto":
    "Your phone, in flight mode. Its radio searching for a signal sneaks into the pilots' headsets as a buzz, right when they are listening to the tower. And up there there's no signal anyway: the phone drains its battery looking for one.",
  "explica.bomberos.corta": "Fire crew",
  "explica.bomberos.texto":
    "Every airport has a fire crew ready for the biggest plane it receives: the longer and wider the plane, the more water, foam and fire trucks it takes. This plane is bigger than they can look after here, so it doesn't come: if something happened, there wouldn't be enough to help it properly. That's why every airport states its category, from 1 to 10, and every plane goes where it can be looked after.",
  "explica.bomberos-y-aviones.corta": "Why only small planes?",
  "explica.bomberos-y-aviones.texto":
    "Only small planes go to some airports. Often it's because of the runway, and sometimes because of the fire crew. To La Gomera, in the Canary Islands, Binter flies the ATR, a twenty-seven-metre propeller plane. Binter also has forty-one-and-a-half-metre jets —one is even called «La Gomera»— and doesn't take them there: La Gomera's fire crew is category 5, ready for planes up to twenty-eight metres, and those jets need at least 6. An airport gets ready for the planes it receives, and so every plane goes where it can be looked after.",
  "explica.papi.corta": "The glide path lights",
  "explica.papi.texto":
    "The PAPI is four lights beside the runway. Each one looks white from above and red from below. Two white and two red: you're on the glide path. More white, you're high; more red, you're low.",
  "explica.apapi.corta": "The two glide path lights",
  "explica.apapi.texto":
    "The APAPI is two lights beside the runway: the short PAPI of small airports. Each one looks white from above and red from below. One white and one red: you're on the glide path. Both white, you're high; both red, you're low.",
  "tarjeta.porDentro": "Inside",
  "tarjeta.porDentro.lector": "See how it works inside",
  "figura.papi.caja": "Housing",
  "figura.papi.tapa": "Cover",
  "figura.papi.lampara": "Lamp",
  "figura.papi.filtro": "Red filter",
  "figura.papi.lente": "Lens",
  "figura.papi.escala": "Vertical scale ×9.5",
  "figura.papi.notaLente": "The lens turns the light over: the red at the top comes out at the bottom",
  "figura.papi.masDe": "above 3°30′",
  "figura.papi.menosDe": "below 2°30′",
  "figura.papi.senda": "glide path 3°00′",
  "figura.papi.bien": "On path",
  "figura.papi.alto": "High",
  "figura.papi.bajo": "Low",
  "figura.papi.ariaPerfil":
    "The PAPI: four lights beside the runway that tell whether the plane is coming down the glide path. Drag the plane up and down to see them change.",
  "figura.papi.ariaCabina": "The four lights seen from the cockpit",
  "figura.papi.ariaLeyenda": "What the pilot sees: more white, high; two and two, on path; more red, low",
  "figura.papi.ariaDespiece": "A PAPI unit taken apart: the lamp, the cover, the housing, the red filter and the lens",
  "figura.papi.sendaLargo": "Two white and two red: on the glide path",
  "figura.papi.altoLargo": "More white than red: high",
  "figura.papi.bajoLargo": "More red than white: low",
  "figura.papi.nombre": "The plane on the glide path",
  "figura.velocimetro.pitot": "Pitot",
  "figura.velocimetro.toma": "Static port",
  "figura.velocimetro.capsula": "Capsule",
  "figura.velocimetro.caja": "Case",
  "figura.velocimetro.engranajes": "Gears",
  "figura.velocimetro.calefaccion": "Heater",
  "figura.velocimetro.presionEstatica": "static pressure",
  "figura.velocimetro.presionTotal1": "total",
  "figura.velocimetro.presionTotal2": "pressure",
  "figura.velocimetro.gas": "Power",
  "figura.velocimetro.hielo": "Ice",
  "figura.velocimetro.aria":
    "The pitot and the airspeed indicator: the air rushing into the pitot and the still air of the static port both reach the instrument; the difference inflates the capsule and moves the needle. Move the power lever to go faster.",
  "figura.velocimetro.parado": "Stopped",
  "figura.velocimetro.despacio": "Slow",
  "figura.velocimetro.rapido": "Fast",
  "figura.velocimetro.rapidisimo": "Very fast",
  "figura.velocimetro.arcoBlanco": "White arc: flaps",
  "figura.velocimetro.arcoVerde": "Green arc: normal",
  "figura.velocimetro.arcoAmarillo": "Yellow arc: caution",
  "figura.velocimetro.rayaRoja": "Red line: never exceed",
  "figura.velocimetro.bajoLosArcos": "Below the arcs",
  "figura.velocimetro.hieloTapa": "Ice: the pitot is blocked",
  "figura.velocimetro.nudos": "knots",
  "figura.velocimetro.hieloBoton": "Ice in the pitot",
  "figura.altimetro.toma": "Static port",
  "figura.altimetro.capsulas": "Sealed capsules",
  "figura.altimetro.caja": "Case",
  "figura.altimetro.engranajes": "Gears",
  "figura.altimetro.pies": "feet",
  "figura.altimetro.ajuste": "Setting window",
  "figura.altimetro.aria":
    "The altimeter: the outside air comes in through the static port and surrounds sealed capsules inside the case; as you climb the air weighs less, the capsules swell and the needles turn. Move the plane up and down to see it.",
  "figura.altimetro.suelo": "Ground",
  "figura.altimetro.bajo": "Low",
  "figura.altimetro.alto": "High",
  "figura.altimetro.altisimo": "Very high",
  "figura.altimetro.lee": "thin {fina}, short {corta}, long {larga}",
  "figura.altimetro.bien": "QNH set",
  "figura.altimetro.mal": "Not set: {pies} ft",
  "figura.altimetro.marca": "the altimeter reads {pies}",
  "figura.altimetro.avion": "Height of the plane",
  "figura.altimetro.menos": "Lower the setting",
  "figura.altimetro.mas": "Raise the setting",
  "figura.mandos.volante": "Yoke",
  "figura.mandos.pedales": "Pedals",
  "figura.mandos.cables": "Cables",
  "figura.mandos.polea": "Pulley",
  "figura.mandos.aleron": "Aileron",
  "figura.mandos.profundidad": "Elevator",
  "figura.mandos.direccion": "Rudder",
  "figura.mandos.compensador": "Trim tab",
  "figura.mandos.aria":
    "The light plane's controls: the yoke and the pedals, with their cables and pulleys out to the ailerons, the elevator and the rudder. Beside it, the same plane flying: it banks, raises or lowers its nose and turns it with whatever you touch.",
  "figura.mandos.recto": "Flying straight",
  "figura.mandos.inclinado": "Still banked",
  "figura.mandos.inclDer": "Banking right",
  "figura.mandos.inclIzq": "Banking left",
  "figura.mandos.narizArriba": "Nose up",
  "figura.mandos.narizAbajo": "Nose down",
  "figura.mandos.narizDer": "Nose to the right",
  "figura.mandos.narizIzq": "Nose to the left",
  "figura.mandos.alabeo": "Roll",
  "figura.mandos.cabeceo": "Pitch",
  "figura.mandos.guinada": "Yaw",
  "figura.mandos.girar": "Yoke: turn",
  "figura.mandos.tirar": "Yoke: pull and push",
  "figura.mandos.girarDer": "right: the right aileron goes up, the left one down, and the plane banks right",
  "figura.mandos.girarIzq": "left: the left aileron goes up, the right one down, and the plane banks left",
  "figura.mandos.centroInclinadoDer": "centred; the plane, banked {grados}° right",
  "figura.mandos.centroInclinadoIzq": "centred; the plane, banked {grados}° left",
  "figura.mandos.centroRecto": "centred; the plane, level",
  "figura.mandos.tirado": "pulled: the elevator goes up and so does the nose",
  "figura.mandos.empujado": "pushed: the elevator goes down and so does the nose",
  "figura.mandos.alCentro": "centred",
  "figura.mandos.pedalDer": "right pedal pressed: the rudder goes right and so does the nose",
  "figura.mandos.pedalIzq": "left pedal pressed: the rudder goes left and so does the nose",
  "figura.mandos.parejos": "level",
  "figura.flaps.ala": "Wing",
  "figura.flaps.flap": "Flap",
  "figura.flaps.palanca": "Lever",
  "figura.flaps.riel": "Track",
  "figura.flaps.masCurva": "More curved",
  "figura.flaps.masGrande": "Bigger",
  "figura.flaps.aria":
    "The flaps: as the lever goes down, the flap slides out behind the wing and drops; the wing gets more curved and bigger, and holds the plane up flying slower.",
  "figura.flaps.sinFlaps": "No flaps",
  "figura.flaps.conFlaps": "With flaps:",
  "figura.flaps.conFlaps2": "it flies slower",
  "figura.flaps.despacio": "The slowest",
  "figura.flaps.despacioNudos": "it flies: {nudos} knots",
  "figura.flaps.despacioMoviendo": "it flies: …",
  "figura.flaps.despacioSinDato": "—: not in the manual",
  "figura.flaps.palancaNombre": "Flap lever",
  "figura.flaps.valor": "{grados} degrees: the wing, more curved and bigger; the slowest it flies, {nudos} knots",
  "figura.flaps.valorGuardado": "0 degrees: the flap, stowed; the slowest it flies, {nudos} knots",
  "figura.flaps.valorSinDato":
    "{grados} degrees: the wing, more curved and bigger; the slowest it flies is not in the manual",
  "figura.piston.n1": "1 Intake",
  "figura.piston.n2": "2 Compression",
  "figura.piston.n3": "3 Power",
  "figura.piston.n4": "4 Exhaust",
  "figura.piston.entra": "In",
  "figura.piston.aprieta": "Squeeze",
  "figura.piston.empuja": "Push",
  "figura.piston.sale": "Out",
  "figura.piston.aireEnfria": "Cooling air",
  "figura.piston.aletas": "Fins",
  "figura.piston.biela": "Connecting rod",
  "figura.piston.bujias": "Spark plugs",
  "figura.piston.bujia": "Spark plug",
  "figura.piston.ciguenal": "Crankshaft",
  "figura.piston.opuestos": "Opposed cylinders",
  "figura.piston.cilindros": "Cylinders",
  "figura.piston.falla1": "One magneto",
  "figura.piston.falla2": "fails",
  "figura.piston.gas": "Throttle",
  "figura.piston.helice": "Propeller",
  "figura.piston.otraSigue": "The other magneto keeps going",
  "figura.piston.magnetos": "Magnetos",
  "figura.piston.mas": "More ›",
  "figura.piston.mezcla": "Mixture",
  "figura.piston.piston": "Piston",
  "figura.piston.valvulaAdm": "Intake valve",
  "figura.piston.valvulaEsc": "Exhaust valve",
  "figura.piston.barraVueltas": "Speed: engine and propeller",
  "figura.piston.aria":
    "The light plane's piston engine: a cylinder cut open goes through the four strokes (intake, compression, power and exhaust) with its valves, its two spark plugs and the piston, which turns the crankshaft; the four cylinders seen from above, opposed in pairs, and the crankshaft, which drives the propeller directly; air comes in through the cowling and cools them. With the throttle, the engine and the propeller turn faster.",
  "figura.piston.magneto": "One magneto fails",
  "figura.piston.valorPoco": "a little throttle: the engine and the propeller turn slowly",
  "figura.piston.valorMedio": "medium: more speed, for the engine and the propeller, which turn together",
  "figura.piston.valorTodo": "full throttle: the most speed, for the engine and the propeller",
  "figura.trenFijo.aceite": "Oil",
  "figura.trenFijo.aire": "Air",
  "figura.trenFijo.amortiguador": "Shock strut",
  "figura.trenFijo.desdeArriba": "From above",
  "figura.trenFijo.fuerte": "Firm",
  "figura.trenFijo.muelle": "Spring",
  "figura.trenFijo.orificio": "Orifice",
  "figura.trenFijo.pata": "Steel leg",
  "figura.trenFijo.pedales": "Pedals",
  "figura.trenFijo.piston": "Piston",
  "figura.trenFijo.ruedaMorro": "Nose wheel",
  "figura.trenFijo.suave": "Soft",
  "figura.trenFijo.aria":
    "The light plane's fixed landing gear: the steel legs of the main wheels bend a little on touchdown and spring back; the nose wheel has an air and oil shock strut that shortens and soaks up the bump; the nose wheel turns with the pedals. Tap to land softly or firmly.",
  "figura.trenFijo.tomaSuave": "Soft landing",
  "figura.trenFijo.tomaFuerte": "Firm landing",
  "figura.trenFijo.quieto1": "It touches the ground:",
  "figura.trenFijo.quieto2": "the legs bend and spring back.",
  "figura.trenFijo.patas1": "The steel legs bend",
  "figura.trenFijo.patas2": "a little and spring back.",
  "figura.trenFijo.morro1": "The shock strut shortens:",
  "figura.trenFijo.morro2": "the oil flows and brakes it.",
  "figura.trenFijo.pedalDer": "right pedal pressed: the nose wheel turns right",
  "figura.trenFijo.pedalIzq": "left pedal pressed: the nose wheel turns left",
  "figura.trenFijo.parejos": "level: the nose wheel, straight",
  "figura.trenRetractil.abajo": "Down",
  "figura.trenRetractil.arriba": "Up",
  "figura.trenRetractil.tresVerdes1": "Three greens:",
  "figura.trenRetractil.tresVerdes2": "down and",
  "figura.trenRetractil.tresVerdes3": "locked.",
  "figura.trenRetractil.rojo1": "Red in the",
  "figura.trenRetractil.rojo2": "handle: moving.",
  "figura.trenRetractil.porque1": "Before landing you check the three greens: each light says its leg",
  "figura.trenRetractil.porque2": "is down and locked. One without its green means that leg isn't safe.",
  "figura.trenRetractil.bomba": "Hydraulic pump (electric motor)",
  "figura.trenRetractil.bomba2": "Here an oil pump with an electric motor, in the wing, moves it.",
  "figura.trenRetractil.asoman": "When up, the wheels still show a little: they don't go all the way in.",
  "figura.trenRetractil.compuerta": "Door",
  "figura.trenRetractil.morro": "NOSE",
  "figura.trenRetractil.izq": "LEFT",
  "figura.trenRetractil.der": "RIGHT",
  "figura.trenRetractil.ruedaMorro": "Nose wheel",
  "figura.trenRetractil.ruedas": "Wheels",
  "figura.trenRetractil.morroAtras": "Nose: backwards",
  "figura.trenRetractil.principalAdelante": "Main: forwards",
  "figura.trenRetractil.aria":
    "The turboprop's retractable landing gear: with the wheel-shaped lever, an oil pump driven by an electric motor, in the left wing, raises or lowers the three legs. The nose leg folds backwards, behind its door, and the two-wheeled main legs fold forwards, into the engine. While they move, the handle lights up red; down and locked, three green lights come on, one for each leg.",
  "figura.trenRetractil.palanca": "Gear down",
  "figura.trenRetractil.estadoAbajo": "Gear down",
  "figura.trenRetractil.estadoArriba": "Gear up",
  "figura.trenRetractil.bajando": "Going down",
  "figura.trenRetractil.subiendo": "Going up",
  "figura.trenRetractil.vivoAbajo": "Three greens: the gear is down and locked",
  "figura.trenRetractil.vivoArriba": "Gear up: all the lights off",
  "figura.trenRetractil.vivoBajando": "The gear goes down: red light in the handle",
  "figura.trenRetractil.vivoSubiendo": "The gear goes up: red light in the handle",
  "figura.trenE170.hid": "HYD 2",
  "figura.trenE170.arriba": "Up",
  "figura.trenE170.abajo": "Down",
  "figura.trenE170.eicas1": "The EICAS shows",
  "figura.trenE170.eicas2": "the gear while",
  "figura.trenE170.eicas3": "it moves, in",
  "figura.trenE170.eicas4": "amber stripes.",
  "figura.trenE170.aterrizar": "Land",
  "figura.trenE170.reversa": "Reverse",
  "figura.trenE170.frenos": "Brakes",
  "figura.trenE170.loQueFrena": "What slows it:",
  "figura.trenE170.aerofrenos": "Spoilers",
  "figura.trenE170.sistema": "Hydraulic system 2",
  "figura.trenE170.compuerta": "Door, joined to the leg",
  "figura.trenE170.puerta": "Door",
  "figura.trenE170.aria":
    "The E-Jet landing gear: with the lever, the nose gear and the two main legs go up and down with hydraulic system 2. The door of each main leg is joined to it, and when up the wheels stay in view; the nose has two doors that only open while the gear is moving. On the EICAS screen, amber striped boxes while the gear is moving. On landing, the spoilers, the reverser and the wheel brakes slow the plane down.",
  "figura.trenE170.palanca": "Gear down",
  "figura.trenE170.vivoAbajo": "Gear down and locked",
  "figura.trenE170.vivoArriba": "Gear up",
  "figura.trenE170.vivoBajando": "The gear goes down: amber striped boxes",
  "figura.trenE170.vivoSubiendo": "The gear goes up: amber striped boxes",
  "figura.trenE170.vivoToca": "Touchdown: the spoilers go up",
  "figura.trenE170.vivoReversa": "Reverse out: green REV on the EICAS; the engine air goes forwards",
  "figura.trenE170.vivoFrena": "The wheels brake",
  "figura.trenE170.vivoParado": "Stopped",
  "figura.luces.sNavegacion": "Navigation",
  "figura.luces.sFaro": "Beacon",
  "figura.luces.sDestellos": "Strobes",
  "figura.luces.sAterrizaje": "Landing",
  "figura.luces.sRodaje": "Taxi",
  "figura.luces.loQueVes": "What you see",
  "figura.luces.tu": "You",
  "figura.luces.aria":
    "The plane's lights at night, seen from above with the nose up: red on the left wingtip, green on the right and white at the back, each in its sector; the red beacon and the white strobes, which flash; the landing and taxi lights, at the front. As the plane turns, another plane looking at it sees some lights or others depending on where it sees it from.",
  "figura.luces.rumbo": "Heading of the plane",
  "figura.luces.nav": "Navigation lights",
  "figura.luces.beacon": "Beacon",
  "figura.luces.strobe": "Strobes",
  "figura.luces.land": "Landing lights",
  "figura.luces.taxi": "Taxi light",
  "figura.luces.palabraRoja": "You see the red",
  "figura.luces.palabraVerde": "You see the green",
  "figura.luces.palabraBlanca": "You see the white",
  "figura.luces.palabraFrente": "You see red and green",
  "figura.luces.palabraNinguna": "You can't tell where it's going",
  "figura.luces.reglaRoja": "You see its red:|you're on its left.|If you cross at the|same height, it's on|your right: you give way.",
  "figura.luces.reglaVerde":
    "You see its green:|you're on its right.|If you cross at the|same height, you're on|its right: it gives way,|and you carry on.",
  "figura.luces.reglaFrente": "You see red and green:|it's coming head-on.|Both of you turn|to the right.",
  "figura.luces.reglaDetras": "You only see the white:|you're behind it.|If you catch up, you give|way and pass on|the right.",
  "figura.luces.reglaNinguna": "Without navigation lights|you can't tell where|it's going. At night|they're required.",
  "figura.luces.cuandoNav": "Navigation: at night, from sunset to sunrise,|in the air and on the ground.",
  "figura.luces.cuandoBeacon": "Beacon: before starting and whenever|the engine runs; off if it dazzles.",
  "figura.luces.cuandoStrobe": "Strobes: when entering the runway;|not while taxiing if they dazzle.",
  "figura.luces.cuandoLand": "Landing: for takeoff and landing,|and below 10,000 feet, so you're seen.",
  "figura.luces.cuandoTaxi": "Taxi: when moving on the ground; off|when stopped or giving way.",
  "figura.luces.grados": "{grados} degrees",
  "figura.motor.poco": "A little power",
  "figura.motor.medio": "More power",
  "figura.motor.todo": "Full power",
  "figura.motor.mas": "More",
  "figura.motor.menos": "Less",
  "figura.turbohelice.n1": "1 Air inlet",
  "figura.turbohelice.n2": "2 Compressor",
  "figura.turbohelice.n3": "3 Combustion chamber",
  "figura.turbohelice.n4": "4 Compressor turbine",
  "figura.turbohelice.n5": "5 Free turbine",
  "figura.turbohelice.n6": "6 Exhaust",
  "figura.turbohelice.aire": "Air",
  "figura.turbohelice.caja": "Reduction gearbox",
  "figura.turbohelice.combustion": "Combustion",
  "figura.turbohelice.compresor": "Compressor",
  "figura.turbohelice.escape": "Exhaust",
  "figura.turbohelice.helice": "Propeller",
  "figura.turbohelice.turbinas": "Turbines",
  "figura.turbohelice.barraNg": "Gas generator: speed",
  "figura.turbohelice.barraNp": "Propeller: speed",
  "figura.turbohelice.barraPar": "Torque: the propeller's turning force",
  "figura.turbohelice.aria":
    "The turboprop, cut open: the air comes in through a ring near the back, flows forward through the compressor, turns around in the combustion chamber, where it burns with the fuel, and flows forward again through the turbine that drives the compressor and the free turbine, which drives the propeller through the reduction gearbox; it leaves through the two exhausts at the front. With the power lever, the engine spins faster and the propeller takes a bigger bite of air.",
  "figura.turbohelice.palanca": "Power lever",
  "figura.turbohelice.valorPoco":
    "low power: the gas generator turns slowly; the propeller, at its own speed, takes a small bite of air",
  "figura.turbohelice.valorMedio":
    "medium: the gas generator turns faster; the propeller, at the same speed, takes a bigger bite of air",
  "figura.turbohelice.valorTodo":
    "full: the gas generator turns its fastest; the propeller, at the same speed, takes all the air it can",
  "figura.turbofan.n1": "1 Fan",
  "figura.turbofan.n2": "2 Compressor",
  "figura.turbofan.n3": "3 Combustion chamber",
  "figura.turbofan.n4": "4 Turbines",
  "figura.turbofan.n5": "5 Nozzle",
  "figura.turbofan.ventilador": "Fan",
  "figura.turbofan.nucleo": "Core",
  "figura.turbofan.daLaVuelta": "Air that goes around",
  "figura.turbofan.rodea": "Air going around the core",
  "figura.turbofan.combustion": "Combustion",
  "figura.turbofan.masEmpuja": "The one that pushes most",
  "figura.turbofan.calientes": "Hot gases",
  "figura.turbofan.barraN1": "Fan (N1): speed",
  "figura.turbofan.barraN2": "Core (N2): speed",
  "figura.turbofan.barraEmpuje": "Thrust",
  "figura.turbofan.aria":
    "The turbofan, cut open: the air comes in at the front and the big fan pushes it back. Most of it goes around the core and leaves cold at the back: that's what pushes most. The rest goes into the core: compressor, combustion chamber, turbines and nozzle, and leaves hot. The turbines drive the compressor and the fan. With the thrust lever, everything spins faster and pushes harder.",
  "figura.turbofan.palanca": "Thrust lever",
  "figura.turbofan.valorPoco": "low: the fan turns slowly and both jets push a little",
  "figura.turbofan.valorMedio":
    "medium: the fan and the core turn faster; the air going around the core is what pushes most",
  "figura.turbofan.valorTodo": "full: the fan and the core turn their fastest and both jets push as hard as they can",
  "figura.plato.aria":
    "How a helicopter is flown: the JAZ 70's rotor head, with its blades, the swashplate and its servos, and the pilot's controls. The collective raises the plate and the four blades take more pitch; the cyclic tilts it and the rotor disc tilts with it; the pedals work the tail rotor, which holds the turn the rotor gives the helicopter. Beside it, the JAZ 70 flying.",
  "figura.plato.plato": "Swashplate",
  "figura.plato.platoFijo": "Stationary plate",
  "figura.plato.platoQueGira": "Rotating plate",
  "figura.plato.servo": "Servo",
  "figura.plato.varilla": "Pitch link",
  "figura.plato.pala": "Blade",
  "figura.plato.ciclico": "Cyclic",
  "figura.plato.colectivo": "Collective",
  "figura.plato.pedales": "Pedals",
  "figura.plato.camaraLenta": "In slow motion: the real one turns {vueltas} times a second",
  "figura.plato.quieto": "Still in the air",
  "figura.plato.sube": "Going up",
  "figura.plato.baja": "Going down",
  "figura.plato.adelante": "Going forward",
  "figura.plato.atras": "Going backward",
  "figura.plato.derecha": "Going right",
  "figura.plato.izquierda": "Going left",
  "figura.plato.narizDer": "Turning the nose right",
  "figura.plato.narizIzq": "Turning the nose left",
  "figura.plato.par": "It turns by itself: press the right pedal",
  "figura.plato.parIzq": "It turns by itself: press the left pedal",
  "figura.plato.ciclicoAdelante": "Cyclic: forward and back",
  "figura.plato.ciclicoLado": "Cyclic: side to side",
  "figura.plato.paso": "Pitch: {grados}°",
  "figura.plato.pasoEntre": "Pitch: {de}° to {a}°",
  "figura.plato.narizCero": "Nose 0°",
  "figura.plato.narizDerecha": "Nose {grados}° right",
  "figura.plato.narizIzquierda": "Nose {grados}° left",
  "figura.plato.vColectivo": "{porciento} %: all four blades, {grados}° of pitch",
  "figura.plato.vAdelante": "forward: the plate and the disc tilt forward",
  "figura.plato.vAtras": "back: the plate and the disc tilt back",
  "figura.plato.vDerecha": "right: the disc tilts right",
  "figura.plato.vIzquierda": "left: the disc tilts left",
  "figura.plato.alCentro": "centred",
  "figura.plato.vPedalDer": "right pedal pressed: the tail rotor pushes more and the nose goes right",
  "figura.plato.vPedalIzq": "left pedal pressed: the tail rotor pushes less and the nose goes left",
  "figura.plato.parejos": "level",
  "tarjeta.abrir": "See the plane up close",
  "tarjeta.ficha.envergadura": "Wingtip to wingtip",
  "tarjeta.ficha.rotor": "Blade tip to blade tip",
  "tarjeta.ficha.largo": "Nose to tail",
  "tarjeta.ficha.mtow": "The most it can weigh to take off",
  "tarjeta.ficha.crucero": "How fast it travels",
  "tarjeta.ficha.alcance": "How far it goes without refuelling",
  "tarjeta.ficha.techo": "The highest it can climb",
  "tarjeta.ficha.motores": "How many engines, and what kind",
  "tarjeta.ficha.plazas": "How many people fit, pilot included",
  "tarjeta.ficha.vref": "How fast it crosses the threshold to land",
  "tarjeta.ficha.vne": "The speed it must never exceed",
  "tarjeta.motor.piston": "piston",
  "tarjeta.motor.radial": "radial",
  "tarjeta.motor.turbohelice": "turboprop",
  "tarjeta.motor.turbofan": "turbofan",
  "tarjeta.motor.turboeje": "turboshaft",
  "tarjeta.pieza.alerones": "Ailerons",
  "tarjeta.pieza.profundidad": "Elevator",
  "tarjeta.pieza.timon": "Rudder",
  "tarjeta.pieza.flaps": "Flaps",
  "tarjeta.pieza.aerofrenos": "Spoilers",
  "tarjeta.pieza.pitot": "Pitot tube",
  "tarjeta.pieza.motor": "Engine",
  "tarjeta.pieza.tren": "Landing gear",
  "tarjeta.pieza.luces": "Navigation lights",
  "tarjeta.luz.navegacion": "Navigation lights",
  "tarjeta.luz.baliza": "Beacon",
  "tarjeta.luz.estroboscopicas": "Strobes",
  "tarjeta.luz.aterrizaje": "Landing lights",
  "tarjeta.corta.pitotMorro": "Pitot tubes",
  "tarjeta.corta.motorPiston": "Piston engine",
  "tarjeta.corta.motorRadial": "Radial engine",
  "tarjeta.corta.motorTurbo": "Turbocharged engine",
  "tarjeta.corta.turbohelice": "Turboprop",
  "tarjeta.corta.reactor": "Jet engine",
  "tarjeta.corta.trenFijo": "Fixed landing gear",
  "tarjeta.corta.matricula": "Registration",
  "tarjeta.tamano": "Compare the size",
  "tarjeta.tamano.colectivos": "As long as {n} buses in a row",
  "tarjeta.tamano.uno": "As long as a bus",
  "tarjeta.tamano.menos": "Shorter than a bus",
  "tarjeta.matricula.nombre": "Registration {matricula}",
  "tarjeta.pais.ZP": "Paraguay",
  "tarjeta.pais.EC": "Spain",
  "tarjeta.alerones":
    "Ailerons. When one goes up, the other goes down: one wing lifts more and the other less, and the plane banks to turn.",
  "tarjeta.profundidad":
    "Elevator. It moves the tail up or down, and the nose with it: pull the stick and the nose comes up.",
  "tarjeta.timon":
    "Rudder. It pushes the tail to one side and the nose points the other way. You move it with the pedals.",
  "tarjeta.flaps":
    "Flaps. They slide out behind the wing and make it more curved and bigger, so it holds the plane up at a slower speed: for take-off and landing.",
  "tarjeta.aerofrenos":
    "Spoilers. They rise on top of the wing, slow the plane and spoil some lift: to come down without speeding up and, on the runway, to put the weight on the wheels so they brake.",
  "tarjeta.pitot":
    "Pitot tube. Air rushes straight into its tip, and the faster the plane flies, the harder it pushes. That's how airspeed is measured.",
  "tarjeta.pitotMorro":
    "Pitot tubes, one on each side of the nose: one for each pilot. Air rushes straight in, and the faster you go, the harder it pushes. That's how airspeed is measured.",
  "tarjeta.motorPiston":
    "Engine and propeller. The engine spins the propeller; its blades are little wings that push air backwards and pull the plane forwards.",
  "tarjeta.motorTurbo":
    "Turbocharged engines. Each wing carries a six-cylinder one, and the turbo feeds it squeezed air: that way it doesn't lose power as it climbs, until it's very high. And the two propellers turn opposite ways.",
  "tarjeta.motorRadial":
    "Radial engine. Its cylinders sit in a circle, like the points of a star, and they spin the propeller, which pulls the plane.",
  "tarjeta.turbohelice":
    "Turboprop. Inside there's a turbine, like a jet's, but instead of blowing it spins the propeller.",
  "tarjeta.reactor":
    "Jet engine. It swallows air at the front, burns fuel and blows it out of the back very fast. The big fan at the front does most of the pushing.",
  "tarjeta.tren":
    "Landing gear. It comes down to land and folds away after take-off: tucked in, the air flows past better and the plane goes faster.",
  "tarjeta.trenFijo":
    "Fixed gear. It's always out: simpler and lighter, though it slows the plane down a little.",
  "tarjeta.luces":
    "Navigation lights: red on the left wingtip, green on the right and white on the tail. If at night you see the red and the green together, that plane is coming towards you.",
  "tarjeta.lucesPuntas":
    "Navigation lights: red on the left wingtip, green on the right and, on each tip, a white one facing backwards. If at night you see the red and the green together, that plane is coming towards you.",
  "tarjeta.lucesAtras":
    "Navigation lights: red on the left wingtip, green on the right and white at the back. If at night you see the red and the green together, that plane is coming towards you.",
  "tarjeta.luzBaliza":
    "Beacon: the flashing red light. It goes on before the engine starts and says: this plane is alive, keep clear.",
  "tarjeta.luzEstrobos":
    "Strobes: very bright white flashes. They go on when entering the runway and stay on in flight, so other planes see you from far away.",
  "tarjeta.luzAterrizaje":
    "Landing lights. They go on on the runway and below ten thousand feet, where there are more planes and birds: so they can see you.",
  "tarjeta.matricula":
    "The registration is the plane's ID: no other plane in the world has the same one. ZP means Paraguay; EC, Spain. On the radio it's spelled out letter by letter.",
  "tarjeta.voz.alerones":
    "These are the ailerons. When you move the stick to one side, one goes up and the other goes down, and the plane banks to turn.",
  "tarjeta.voz.profundidad":
    "This is the elevator, on the tail. If you pull the stick, the tail goes down and the nose comes up.",
  "tarjeta.voz.timon":
    "This is the rudder. With the pedals, the tail swings one way and the nose points the other.",
  "tarjeta.voz.flaps":
    "These are the flaps. Lower them and the wing gets more curved and bigger, so it holds the plane up even when it's slower. They're for take-off and landing.",
  "tarjeta.voz.aerofrenos":
    "These are the spoilers. They rise on top of the wing to slow down in the air, and on the runway, to put the plane's weight on its wheels so it brakes better.",
  "tarjeta.voz.pitot":
    "This little tube is the pitot. Air goes in at the tip, and the faster you fly, the harder it pushes: that's how the plane knows its speed.",
  "tarjeta.voz.pitotMorro":
    "These little tubes on the sides of the nose are the pitots, one for each pilot. Air goes straight in, and the faster you fly, the harder it pushes: that's how speed is measured.",
  "tarjeta.voz.motorPiston":
    "Here's the engine. It spins the propeller, and the propeller, with blades like little wings, pulls the plane forwards.",
  "tarjeta.voz.motorRadial":
    "This is a radial engine: the cylinders sit in a circle, like the points of a star. It spins the propeller, and the propeller pulls the plane.",
  "tarjeta.voz.turbohelice":
    "This is a turboprop: inside there's a turbine, like a jet's, but instead of blowing, it spins the propeller.",
  "tarjeta.voz.reactor":
    "This is a jet engine. It swallows air at the front, burns fuel and blows it out of the back very fast. And the big fan at the front does most of the pushing.",
  "tarjeta.voz.tren":
    "This is the landing gear. It comes down to land, and after take-off it folds away inside: that way the air flows past better and the plane goes faster.",
  "tarjeta.voz.trenFijo":
    "This gear never folds away: it's always out. It's simpler and lighter, though it slows the plane down a little.",
  "tarjeta.voz.luces":
    "These are the navigation lights: red on the left, green on the right and white at the back. If at night you see the red and the green together, that plane is coming straight at you.",
  "tarjeta.voz.motorTurbo":
    "This plane has two six-cylinder engines with turbos: the turbo feeds them squeezed air, so they don't lose power as they climb, until they're very high. And look at the propellers: they turn opposite ways.",
  "tarjeta.voz.lucesPuntas":
    "These are the navigation lights: red on the left wingtip, green on the right, and on each tip, a white one facing backwards. If at night you see the red and the green together, that plane is coming straight at you.",
  "tarjeta.voz.luzBaliza":
    "The beacon is the flashing red light. It goes on before the engine starts and tells everyone: keep clear, this plane is about to move.",
  "tarjeta.voz.luzEstrobos":
    "These white flashes go on when you enter the runway and stay on the whole flight, so other planes can see you from far away.",
  "tarjeta.voz.luzAterrizaje":
    "The landing lights go on for take-off, for landing, and whenever you fly below ten thousand feet, where there are more planes and birds: so they can see you.",
  "tarjeta.voz.matricula":
    "The registration is like the plane's ID card: no other plane in the world has the same one. The first letters say which country it's from: Z P is Paraguay, and E C is Spain.",
  // Las piezas del helicóptero, con las cifras de su ficha: ver `es-PY.ts`.
  "tarjeta.pieza.rotor": "Main rotor",
  "tarjeta.pieza.plato": "Swashplate",
  "tarjeta.pieza.rotor-de-cola": "Tail rotor",
  "tarjeta.rotor":
    "Main rotor. Its {palas} blades are wings that spin, {vueltas} turns a minute, and they measure {diametro} metres from tip to tip. They hold the helicopter up in the air, and when the rotor tilts, the helicopter goes that way.",
  "tarjeta.plato":
    "Swashplate. It sits under the rotor and takes the controls to the blades: the collective raises it and gives every blade more pitch at once; the cyclic tilts it, and each blade takes more pitch on one side than on the other.",
  "tarjeta.rotorDeCola":
    "Tail rotor, with {palas} blades, on the {lado} side of the tail. As the big rotor turns, it tries to spin the helicopter the other way; the tail rotor pushes the tail and stops it. The pedals change its pitch, and the nose turns.",
  "tarjeta.voz.rotor":
    "This is the main rotor. Its four blades are wings that spin two hundred and sixty-five turns a minute, and they hold the helicopter up in the air. When the rotor tilts, the helicopter goes that way.",
  "tarjeta.voz.plato":
    "This is the swashplate, under the rotor. When you raise the collective, the plate goes up, the blades tilt more and push more air down. When you move the cyclic, the plate tilts, and the rotor tilts with it.",
  "tarjeta.trenHelicoptero":
    "Landing gear. It comes down to set down and goes up after take-off: the front wheel folds backwards and the side wheels go up into their fairings, though they still show a little. With it up the air flows better and the helicopter goes faster.",
  "tarjeta.voz.trenHelicoptero":
    "This is the landing gear. It comes down to set down, and after take-off it goes up: the front wheel backwards, and the side wheels upwards. That way the air flows better and the helicopter goes faster.",
  "tarjeta.voz.rotorDeCola":
    "This is the tail rotor, on the right side. As the big rotor turns, it pushes the helicopter to spin the other way, and the tail rotor holds it. With the pedals it pushes more or less, and the nose turns.",
  "tarjeta.cuantas.2": "two",
  "tarjeta.cuantas.3": "three",
  "tarjeta.cuantas.4": "four",
  "tarjeta.cuantas.5": "five",
  "tarjeta.cuantas.6": "six",
  "tarjeta.cuantas.7": "seven",
  "tarjeta.lado.izquierda": "left",
  "tarjeta.lado.derecha": "right",
  "tarjeta.voz.rotor.uh-1h":
    "This is the main rotor. Its two blades are wings that spin three hundred and twenty-four turns a minute, and they hold the helicopter up in the air. When the rotor tilts, the helicopter goes that way.",
  "tarjeta.voz.rotorDeCola.uh-1h":
    "This is the tail rotor, on the left side. As the big rotor turns, it pushes the helicopter to spin the other way, and the tail rotor holds it. With the pedals it pushes more or less, and the nose turns.",
  // ── Before flying: the walk-around (item 125) and the weather (item 129) ──
  "vuelta.titulo": "The walk-around",
  "vuelta.abrir": "Walk around the plane",
  "vuelta.volver": "Back",
  "vuelta.seguir": "Keep walking around",
  "vuelta.lista": "Walk-around done",
  "vuelta.empezar":
    "Before we fly, we walk around the plane. Touch what's glowing.",
  "vuelta.entera": "Walk-around done! The plane is ready to fly.",
  "vuelta.pitot.nombre": "The pitot cover",
  "vuelta.pitot.globo": "Cover off: the pitot has to breathe.",
  "vuelta.pitot.voz":
    "This red cover protects the pitot while the plane is parked. It has to come off: with it on, the plane can't tell how fast it's going.",
  "vuelta.sondas.nombre": "The probes and their covers",
  "vuelta.sondas.globo": "Probes uncovered and undamaged.",
  "vuelta.sondas.voz":
    "These are the probes that measure speed. The covers come off, and we check they're clean and undamaged.",
  "vuelta.superficies.nombre": "The tail controls",
  "vuelta.superficies.globo": "They move freely.",
  "vuelta.superficies.voz":
    "The controls on the tail have to move freely, with nothing jamming them.",
  "vuelta.calzos.nombre": "The wheel and the chocks",
  "vuelta.calzos.globo": "Tyre inflated; chocks away.",
  "vuelta.calzos.voz":
    "Chocks are the wedges that stop the plane from rolling. They come out, and we check the tyre is properly inflated.",
  "vuelta.frenos.nombre": "Wheels and brakes",
  "vuelta.frenos.globo": "The brake pin sticks out: brake left.",
  "vuelta.frenos.voz":
    "On every wheel we check the tyre and the brake. While this little pin sticks out, the brake still has wear left.",
  "vuelta.combustible.nombre": "The fuel",
  "vuelta.combustible.globo": "Checked through the wing cap, and sumped: blue, no water.",
  "vuelta.combustible.voz":
    "Through this cap we look at how much fuel there is. And with the little cup we drain some from the bottom: it has to come out blue, with no water.",
  "vuelta.aceite.nombre": "The oil",
  "vuelta.aceite.globo": "The dipstick, between the two marks.",
  "vuelta.aceite.voz":
    "With the dipstick we check the engine oil: it has to sit between the two marks.",
  "vuelta.helice.nombre": "The propeller",
  "vuelta.helice.globo": "No nicks, no dents.",
  "vuelta.helice.voz":
    "We look at the propeller without handling it: no nicks, no dents. And never stand in front of it.",
  "vuelta.motores.nombre": "The engines",
  "vuelta.motores.globo": "Inlet and exhaust clear.",
  "vuelta.motores.voz":
    "We look into the engine inlet and the exhaust at the back: nothing inside, not a bird, not a rag.",
  "vuelta.puertas.nombre": "Doors and panels",
  "vuelta.puertas.globo": "All closed and latched.",
  "vuelta.puertas.voz":
    "Doors and panels that aren't in use have to be closed and latched before we go.",
  "vuelta.luces.nombre": "The lights",
  "vuelta.luces.globo": "Red on the left, green on the right: they work.",
  "vuelta.luces.voz":
    "We switch the lights on and check they all work: red on the left, green on the right and white at the back.",
  "pitot.noMarca": "The airspeed isn't moving: throttle back and brake, calmly.",
  "pitot.abortado":
    "Well done! Stopping was the right call. It was the pitot cover: back to the stand to take it off.",
  "pitot.enElAire":
    "We're flying without airspeed: attitude and power, nice and calm. We'll go round and land.",
  "pitot.volver": "Back to the stand",
  "parte.abrir": "Today's weather",
  "parte.titulo": "Today's weather",
  "parte.salida": "Departure",
  "parte.llegada": "Arrival",
  "parte.aVolar": "Let's fly!",
  "parte.meQuedo": "I'll stay today",
  "parte.salgoIgual": "Go anyway",
  "parte.ganaste": "You won today: good decision!",
  "parte.sinMetar": "no METAR: the usual weather here",
  "parte.propone.tormenta":
    "There's a thunderstorm over the field. Under a storm the wind changes all of a sudden, and nobody flies into a storm: better to stay, or wait for it to pass.",
  "parte.propone.visibilidad":
    "Visibility today is below the minimum for this plane. Without seeing, we couldn't find the runway again if we needed to: better to stay, or wait for it to clear.",
  "parte.propone.techo":
    "The clouds are lower than this plane's minimum. Up there we'd fly into them and wouldn't see the runway to come back: better to stay, or wait for them to lift.",
  "parte.propone.cruzado":
    "Today's crosswind is stronger than the one this plane was tested with. With more crosswind than it was tested for, we don't know how it behaves on touchdown: better to stay, or wait for it to ease.",
  "parte.propone.pista":
    "Today this plane needs more runway than there is, with the margin its manual asks for. No margin, no departure: better to stay, or wait for it to cool down or for the wind to change.",
  "parte.palabra.cruzado": "Crosswind",
  "parte.palabra.visibilidad": "Poor visibility",
  "parte.palabra.techo": "Low cloud",
  "parte.palabra.tormenta": "Thunderstorm",
  "parte.palabra.pista": "Runway too short",
  "parte.cifras.cruzado": "crosswind today: {hoy}, and this plane is tested up to {limite}",
  "parte.cifras.visibilidad": "visibility today: {hoy}, and this plane needs {limite}",
  "parte.cifras.techo": "cloud base today {hoy}, and this plane needs {limite}",
  "parte.cifras.tormenta": "thunderstorm over the field today, and you don't depart into a storm",
  "parte.cifras.pista": "runway needed today: {hoy}, and this runway has {limite}",
  "parte.origen.demostrado": "demonstrated in its certification",
  "parte.origen.norma": "the minimum the rules require",
  "parte.origen.visual": "the minimum the rules require to fly by looking outside",
  "parte.origen.instrumentos": "the minimum the rules require for its approach",
  "parte.origen.manualEscuela": "its manual, with the training margin",
  "parte.origen.manualCertificacion": "its manual, with its certification margin",
  "parte.origen.tormenta": "nobody flies into a storm",
  "parte.esperar": "We'll wait a while",
  "parte.esperamos.voz": "We'll wait a while and look at the report again.",
  "parte.sigueIgual": "We looked again: no change",
  "parte.sigueIgual.voz":
    "We looked again and nothing has changed. We can wait a bit more, or stay: both are fine.",
  "parte.yaSePuede": "We looked again: now we can go!",
  "parte.yaSePuede.voz": "We looked again and it got better: now we can go.",
  "parte.salgoIgual.voz":
    "All right: we go, carefully. And if it's no good up there, we come back.",
  "parte.explica.miramos": "Before we go, we check the weather.",
  "parte.explica.aca.tormenta":
    "Today there's a thunderstorm over this field, and nobody takes off into a storm.",
  "parte.explica.aca.visibilidad": "Today you can hardly see here: less than this plane needs.",
  "parte.explica.aca.techo": "Today the cloud here is very low, lower than this plane can handle.",
  "parte.explica.aca.visibilidadYTecho":
    "Today you can hardly see here and the cloud is very low, more than this plane can handle.",
  "parte.explica.aca.cruzado":
    "Today there's a strong crosswind here, more than this plane can handle.",
  "parte.explica.aca.pista": "Today this runway is too short for this plane to take off with its margin.",
  "parte.explica.alla.tormenta":
    "Today there's a thunderstorm over the field we're going to, and nobody lands into a storm.",
  "parte.explica.alla.visibilidad":
    "Where we're going, you can hardly see today: less than this plane needs.",
  "parte.explica.alla.techo":
    "Where we're going, the cloud is very low today, lower than this plane can handle.",
  "parte.explica.alla.visibilidadYTecho":
    "Where we're going, you can hardly see and the cloud is very low, more than this plane can handle.",
  "parte.explica.alla.cruzado":
    "Where we're going, there's a strong crosswind today, more than this plane can handle.",
  "parte.explica.elegis": "We can stay on the ground, wait a while, or go anyway. Your call.",
  "parte.explica.tambienSalir": "And if you want, you can still go anyway: it's your decision.",
  "parte.explica.bien": "The weather's fine for this plane today: we can go whenever you're ready.",
  "parte.senala.quedarse": "This one means we stay on the ground today, and that's a win too.",
  "parte.senala.esperar": "This one means we wait a little and check the weather again.",
  "parte.senala.salirIgual": "This one means we go anyway, carefully, and come back if it's no good.",
  "parte.noExplicar": "Don't explain again",
  "parte.cerrar": "Close the card",
  "teclas.explica.abajo":
    "These are the keys for flying. The ones with a picture are the ones you'll use: press one and watch it light up.",
  "teclas.explica.arriba":
    "These are the flying keys and what each one does. If one feels awkward, open “Change the keys” and pick another.",
  "fin.explica.hoja": "On the sheet, every tick is something you did well.",
  "fin.explica.abajo": "The line shows where you flew. To fly again, tap the round arrow.",
  "fin.explica.arriba": "On the chart, the line shows where you flew. To go again, tap “Fly again”.",
  "inicio.modo.nombre": "Learn with Jazlyn",
  "inicio.modo.mama": "Jazlyn",
  "inicio.modo.ara": "Ara",
  "inicio.modo.seguir": "Keep flying",
  "inicio.modo.llave": "Start the engine",
  "inicio.ara.hola": "Mum, Mum, will you teach me to fly today?",
  "inicio.mama.hola":
    "Today you're the pilot, my love! I'm right here beside you. The plane waits for you at every step, and if something doesn't work, we just try again.",
  "inicio.ara.motor": "How do you switch the plane on, Mum?",
  "inicio.mama.motor": "First, the engine. Press the shining key and listen to it wake up.",
  "inicio.mama.motor.otra1": "Find the little key that's moving, sweetheart. Press it once, don't be scared.",
  "inicio.mama.motor.otra2":
    "The engine starts with the key. Do what the picture shows: one little tap, and that's it.",
  "inicio.ara.motor.bien": "It's on! Listen to it, Mum!",
  "inicio.mama.motor.bien": "That's it! That noise is the propeller spinning. Now we have an engine.",
  "inicio.ara.gas": "And now how do we make it go?",
  "inicio.mama.gas":
    "With the throttle. Do what the picture shows and give it full power: then the propeller pulls with all its strength.",
  "inicio.mama.gas.otra1":
    "The throttle is the engine with the little arrow pointing up. Go on, push it all the way up.",
  "inicio.mama.gas.otra2":
    "Look at the shining picture: that's the throttle. A bit more, my love, the plane is waiting.",
  "inicio.mama.gas.bien": "Very good! I'll hold the throttle for you. Look how fast we're going down the runway.",
  "inicio.ara.carrera": "Mum, we're going super fast! When do we fly?",
  "inicio.mama.carrera": "Not yet. A plane needs lots of speed before the air can lift it. I'll tell you when.",
  "inicio.mama.despegar": "Now! To take off, press the up arrow.",
  "inicio.mama.despegar.otra1":
    "The arrow pointing up, the shining one. Press it and the plane lifts its nose.",
  "inicio.mama.despegar.otra2": "The up one, my love, the one pointing at the sky. Try again, no rush.",
  "inicio.ara.despegar.bien": "We're flying! Look how tiny everything is!",
  "inicio.mama.despegar.bien":
    "You took off! That's how a real plane does it: first it runs, then it lifts its nose.",
  "inicio.ara.izquierda": "And how do I turn, Mum?",
  "inicio.mama.izquierda":
    "Planes don't turn like a car: they turn by tilting their wings. Press the left arrow.",
  "inicio.mama.izquierda.otra1":
    "The left arrow, sweetheart, the one shining in the picture. Press it and watch the wing.",
  "inicio.mama.izquierda.otra2":
    "Do what the picture shows: the arrow that points left, and the wing on that side goes down.",
  "inicio.mama.masRato1": "That's it! A little more: keep it pressed until the wing goes down.",
  "inicio.mama.masRato2": "You're doing well. Hold it a little longer, the plane tilts slowly.",
  "inicio.mama.izquierda.bien": "Yes! See how the wing on that side goes down? That's how you turn.",
  "inicio.ara.derecha": "Now I want to go the other way!",
  "inicio.mama.derecha": "Go on! Now the right arrow, the shining one.",
  "inicio.mama.derecha.otra1":
    "The right arrow, my love, the one on the other side. Press it and watch the wing change.",
  "inicio.mama.derecha.otra2":
    "Do what the picture shows: the arrow that points right, and the plane turns that way.",
  "inicio.mama.derecha.bien": "Perfect! Left and right: now you know how to turn.",
  "inicio.ara.nivelar": "Mum, how do I make it go straight?",
  "inicio.mama.nivelar":
    "We level the wings. Do what the picture shows, gently, until the plane is flat like a table.",
  "inicio.mama.nivelar.otra1":
    "Gently, sweetheart, until both wings are even, like your arms held out.",
  "inicio.mama.nivelar.otra2":
    "Look at the picture: a little bit the other way, and let go when the plane is straight.",
  "inicio.mama.nivelar.bien": "Nice and straight! Wings level: that's how you fly calmly.",
  "inicio.ara.fin": "Mum, Mum, look! I flew all by myself!",
  "inicio.mama.fin":
    "You flew, my love! You've earned your first stamp for your logbook. Now keep flying, the sky is yours.",
  "inicio.mama.finOtra":
    "What a lovely flight, my love! Your stamp from this field is already in your logbook. Now keep flying, the sky is yours.",
  "inicio.modo.aterrizar": "Land with Jazlyn",
  "inicio.modo.freno": "Brake",
  "inicio.ara.aterrizar.hola": "Mum, will you teach me to land today?",
  "inicio.mama.aterrizar.hola":
    "Today you're landing, my love! In the air a plane can't just stand still, so I'll fly it while I teach you.",
  "inicio.ara.aterrizar.gas": "So what's the first thing we do, Mum?",
  "inicio.mama.aterrizar.gas":
    "We're a little fast for landing. Do what the picture shows and give it a little less throttle.",
  "inicio.mama.aterrizar.gas.otra1":
    "The throttle, sweetheart, down a little: the engine eases off and the plane slows down.",
  "inicio.mama.aterrizar.gas.otra2":
    "Look at the shining picture: that's the throttle. One little tap down, no rush.",
  "inicio.mama.aterrizar.gas.bien":
    "That's it! Hear the engine calming down? Now we're at just the right speed to land.",
  "inicio.mama.aterrizar.gas.yo":
    "This time I'll bring the throttle back, watch the lever: just a little, and the engine calms down.",
  "inicio.ara.aterrizar.nariz": "And how do we get down to the runway?",
  "inicio.mama.aterrizar.nariz":
    "With the nose. Lower it a little, like in the picture, so it points at the runway through the hoops.",
  "inicio.mama.aterrizar.nariz.otra1":
    "The nose down a little, my love, looking at the runway. The plane goes through the hoops.",
  "inicio.mama.aterrizar.nariz.otra2":
    "Do what the picture shows: one little tap down, and the nose points at the runway.",
  "inicio.ara.aterrizar.nariz.bien": "Mum, look! The hoops are turning green!",
  "inicio.mama.aterrizar.nariz.bien":
    "Because we're right on the little path! That's how you come down to a runway: gently and straight.",
  "inicio.mama.aterrizar.nariz.yo":
    "This time I'll lower the nose, watch: just a little, and it points at the runway.",
  "inicio.ara.aterrizar.aros": "Mum, why are there hoops in the sky?",
  "inicio.mama.aterrizar.aros":
    "They're for learning: they draw the little path down to the runway. At airports, that path is shown by lights beside the runway.",
  "inicio.ara.aterrizar.senda": "Mum, the runway keeps getting bigger and bigger!",
  "inicio.mama.aterrizar.senda":
    "That's because we're nearly there. When we're down low, I'll take the throttle off and you lift the nose, gently, so we settle.",
  "inicio.mama.aterrizar.recogida": "Now! Lift the nose a little, gently, gently.",
  "inicio.ara.aterrizar.toque": "We touched the ground, Mum! I didn't even feel it!",
  "inicio.mama.aterrizar.recogida.bien":
    "You landed! The back wheels first, nice and soft, just like a real plane.",
  "inicio.mama.aterrizar.recogida.yo":
    "We've landed! This time I lifted the nose. Next time, you lift it.",
  "inicio.ara.aterrizar.frenar": "And now how do we stop the plane, Mum?",
  "inicio.mama.aterrizar.frenar":
    "With the brake, like in a car. Press the brake in the picture and I'll help you stop.",
  "inicio.mama.aterrizar.frenar.otra1":
    "The brake, sweetheart, the shining picture. Press it and the plane slows to a stop.",
  "inicio.mama.aterrizar.frenar.otra2":
    "Find the brake in the picture and press it once, don't be scared. The runway is long.",
  "inicio.mama.aterrizar.frenar.bien":
    "Very good! Look how we're braking, gently and right down the middle of the runway.",
  "inicio.ara.aterrizar.fin": "We did it, Mum! We landed on the runway!",
  "inicio.mama.aterrizar.fin":
    "You landed, my love! You've earned your first stamp for your logbook. Whenever you like, we'll fly again.",
  "inicio.mama.aterrizar.finOtra":
    "What a lovely landing, my love! This field's stamp is already in your logbook. Whenever you like, we'll fly again.",
  "inicio.modo.pasaje": "Travel with Jazlyn",
  "inicio.modo.tripulacion": "The cabin crew, over the PA",
  "inicio.modo.megafonia": "Jazlyn, over the PA",
  "inicio.modo.volver": "Back to the hangar",
  "inicio.ara.pasaje.ventanilla": "I got the window seat! From here I can see the plane's wing, and the engine.",
  "inicio.tripulacion.pasaje.cinturon":
    "Ladies and gentlemen, welcome aboard. Please take your seats and fasten your seat belts: low and tight.",
  "inicio.ara.pasaje.cinturon": "Click! My seat belt's done up, nice and low and tight.",
  "inicio.ara.pasaje.puertas": "They've closed the plane's door. We're off!",
  "inicio.ara.pasaje.motores": "Listen! The engines have started: they sound like a giant hair dryer.",
  "inicio.ara.pasaje.comandante": "That's Mum! The captain, way up front in the cockpit.",
  "inicio.ara.pasaje.espera": "Why have we stopped here, before the runway?",
  "inicio.mama.pasaje.espera":
    "Ladies and gentlemen, we'll be taking off shortly. Before entering the runway, we always wait for permission from the control tower.",
  "inicio.ara.pasaje.despegue": "Now we're really taking off! I'm watching out the window.",
  "inicio.ara.pasaje.carrera": "Whoa, what a push! It's pressing me into my seat, and we're going super fast!",
  "inicio.ara.pasaje.volando": "We're flying! The houses and cars look teeny-tiny.",
  "inicio.ara.pasaje.nubes": "Everything's white! We're inside a cloud. What's it made of?",
  "inicio.ara.pasaje.nubesAbajo": "We've gone past the clouds! Now we can see them from above. What are they made of?",
  "inicio.mama.pasaje.nubes":
    "Ladies and gentlemen, this is your captain speaking. For those of you flying for the first time today: the clouds we went through on the way up are made of water, millions of droplets so tiny and light that the air holds them up.",
  "inicio.ara.pasaje.niebla": "Water! So a cloud is like fog, only way up high.",
  "inicio.ara.pasaje.servicio": "They're bringing something yummy to eat! I want to try a little bit.",
  "inicio.ara.pasaje.teide": "I can see it! It's huge, and the top sticks out above the clouds.",
  "inicio.ara.pasaje.garajonay": "Talking by whistling? I want to learn to whistle like that too!",
  "inicio.ara.pasaje.orotava": "What a big valley! It goes all the way from the mountain down to the sea.",
  "inicio.ara.pasaje.loVeo": "I can see it! From up here everything looks tiny.",
  "inicio.ara.pasaje.oidos": "My ears feel a bit blocked... I wonder why?",
  "inicio.tripulacion.pasaje.oidos":
    "Ladies and gentlemen, if your ears feel blocked as we descend, that's normal: the air pressure is changing. Swallowing or yawning helps to clear them.",
  "inicio.ara.pasaje.bostezo": "I did a great big yawn, and my ears popped!",
  "inicio.ara.pasaje.isla": "I can see the island we're going to! What tall mountains it has!",
  "inicio.ara.pasaje.flaps": "Look at the wing! A piece is sliding out backwards and down.",
  "inicio.ara.pasaje.toma": "We touched the ground! And listen to the engines roar now!",
  "inicio.mama.pasaje.reversa":
    "And for those of you who flew for the first time today: that loud engine noise when we landed was for braking. The engines push the air forwards, and that slows the plane down.",
  "inicio.ara.pasaje.fin": "We made it to La Palma! Now I'll tell Mum everything I saw out the window.",
  // The passenger flight told properly: the safety demonstration, the cabin crew in person, and more.
  "inicio.tripulacion.pasaje.demo.intro":
    "Ladies and gentlemen, may we have your attention for a moment: we're going to show you the safety equipment on this aircraft.",
  "inicio.tripulacion.pasaje.demo.cinturon":
    "To fasten your seat belt, push the buckle in until you hear a click, tighten it by pulling the strap, and release it by lifting the flap.",
  "inicio.tripulacion.pasaje.demo.salidas":
    "This aircraft has four emergency exits: two at the front and two at the back. Find the one nearest you, which may be behind you. Lights along the floor of the aisle mark the way to them.",
  "inicio.tripulacion.pasaje.demo.mascaras":
    "If the cabin loses pressure, oxygen masks will drop automatically from the ceiling. Pull one towards you, place it over your nose and mouth, and breathe normally. Put on your own first, and then help anyone who needs it.",
  "inicio.tripulacion.pasaje.demo.chaleco":
    "Your life jacket is under your seat, and it's only used if the aircraft has to land on water. Slip it over your head and fasten it around your waist. Don't inflate it inside the aircraft: inflate it as you leave, by pulling the red tabs.",
  "inicio.tripulacion.pasaje.demo.tarjeta":
    "In the seat pocket in front of you is the safety card, with all of this in pictures. Please read it before take-off.",
  "inicio.tripulacion.pasaje.demo.aparatos":
    "And phones and electronic devices in flight mode for the whole flight. Thank you for your attention.",
  "inicio.ara.pasaje.demoMascara": "The grown-ups put their masks on first, and then mine! That way they can help me.",
  "inicio.ara.pasaje.demoChaleco": "There's a yellow life jacket under my seat. And it only gets inflated outside the plane!",
  "inicio.ara.pasaje.demoTarjeta": "I found the card in the pocket in front! It has little pictures of everything.",
  "inicio.tripulacion.pasaje.demo.filas":
    "Count the rows from your seat to the nearest exit: if smoke made it impossible to see, you would find your way to it by touching the seat backs.",
  "inicio.ara.pasaje.fila.1": "One.",
  "inicio.ara.pasaje.fila.2": "Two.",
  "inicio.ara.pasaje.fila.3": "Three.",
  "inicio.ara.pasaje.fila.4": "Four.",
  "inicio.ara.pasaje.fila.5": "Five.",
  "inicio.ara.pasaje.fila.6": "Six.",
  "inicio.ara.pasaje.fila.7": "Seven.",
  "inicio.ara.pasaje.fila.8": "Eight.",
  "inicio.ara.pasaje.fila.9": "Nine.",
  "inicio.ara.pasaje.fila.10": "Ten.",
  "inicio.ara.pasaje.fila.11": "Eleven.",
  "inicio.ara.pasaje.fila.12": "Twelve.",
  "inicio.ara.pasaje.filasContadas": "Now I know how many there are! If I couldn't see, I'd count them by touching the seat backs.",
  "inicio.tripulacion.pasaje.demo.posicion":
    "The card also shows the brace position, in case we ever ask you to take it: seat belt tight and low, feet on the floor, lean forward and rest your head against the seat in front. That way your head isn't thrown about and doesn't hit what's in front of you.",
  "inicio.tripulacion.pasaje.demo.gracia.ventanilla.entrada":
    "I know the view from the window beats looking at us, but the scenery isn't going anywhere: I promise.",
  "inicio.tripulacion.pasaje.demo.gracia.ventanilla.despedida":
    "And now you can go back to the window: the scenery was still there, just as I promised.",
  "inicio.tripulacion.pasaje.demo.gracia.examen.entrada":
    "If you already know it by heart, go over it with us anyway: we crew go over it so often that we even sit an exam every year.",
  "inicio.tripulacion.pasaje.demo.gracia.examen.despedida":
    "And for anyone who'd like to go over it again, the card in the seat pocket tells it all again, with pictures and no exam.",
  "inicio.tripulacion.pasaje.demo.gracia.primeraVez.entrada":
    "Someone on board is flying for the very first time today, so we'll tell it with all the care in the world. And for everyone else, too.",
  "inicio.tripulacion.pasaje.demo.gracia.primeraVez.despedida":
    "And whoever is flying for the first time today now knows as much as someone who has flown a hundred times. Have a good trip, everyone!",
  "inicio.tripulacion.pasaje.cerca.revision":
    "Hi there! Let me check that seat belt... perfect, that's how it's worn! And the window blind always goes up for take-off.",
  "inicio.ara.pasaje.persiana": "And why does the window blind have to be up for take-off?",
  "inicio.ara.pasaje.marchaAtras": "Hey, we're going backwards! Who's pushing us?",
  "inicio.tripulacion.pasaje.cerca.tractor":
    "A tug, hooked onto the front wheel. From the cockpit you can't see what's behind us, and backing out on the engines would blast the terminal: it pushes us out to the taxiway, and from there we carry on by ourselves.",
  "inicio.ara.pasaje.saluda": "That man is waving at us! And what's that red ribbon up in the air?",
  "inicio.tripulacion.pasaje.cerca.pasador":
    "It's the pin from the front wheel: while it's in, the tug does the steering. It's held up for the pilots so they can see it's out, and now we're free to go.",
  "inicio.tripulacion.pasaje.cerca.persiana":
    "So we can see outside if anything happens. And at night we dim the cabin lights, so our eyes are already used to the dark outside.",
  "inicio.ara.pasaje.tren": "Something went clunk under the plane! It's the wheels, tucking away so we can fly.",
  "inicio.ara.pasaje.plop": "Pop! My ears went pop, like in the lift of a really tall building.",
  "inicio.ara.pasaje.giroAbajo": "We're turning! The plane is leaning over, and my wing is pointing down.",
  "inicio.ara.pasaje.giroArriba": "We're turning! The plane is leaning over, and my wing is pointing up at the sky.",
  "inicio.ara.pasaje.bici": "Mum says planes lean over to turn, like a bike going round a bend.",
  "inicio.ara.pasaje.marArriba": "I'm pressing my face to the window to see more! Down there, between the clouds, there's the sea.",
  "inicio.ara.pasaje.preguntaAla": "How can such a big, heavy plane fly without falling down?",
  "inicio.mama.pasaje.ala":
    "Ladies and gentlemen, for those of you flying for the first time today: how does such a heavy plane stay up in the air? The wings are tilted just a little and push the air downwards, and the air pushes the wings upwards. That's why we have to go fast.",
  "inicio.ara.pasaje.pandorga": "Like a kite! The wind pushes it upwards, and up and up it goes.",
  "inicio.ara.pasaje.preguntaAlto": "How high and how fast are we flying now?",
  "inicio.mama.pasaje.altoRapido":
    "And for those of you flying for the first time today: we're now higher than the summit of Mount Teide, and going at more than five hundred kilometres an hour, much faster than any car.",
  "inicio.ara.pasaje.altoRapido": "Higher than Mount Teide! No wonder the mountains look like toys from up here.",
  "inicio.tripulacion.pasaje.cerca.hola":
    "Hello again! Here's some water and something tasty. I saw you looking at the clouds out the window: is this your first flight?",
  "inicio.ara.pasaje.deVerdad": "Yes, it's my first flight! Are clouds really made of water?",
  "inicio.tripulacion.pasaje.cerca.nubes1":
    "They really are! A cloud is millions of tiny droplets of water, so small you can't see them one by one, and the air holds them up.",
  "inicio.tripulacion.pasaje.cerca.nubes2":
    "And very high up, where it's very cold, they're tiny ice crystals. They look white because the droplets scatter all of the sunlight.",
  "inicio.tripulacion.pasaje.cerca.nubes3":
    "When we fly through them, everything turns white, the plane moves a little, and sometimes the window gets wet. That's fine: the plane is made for it.",
  "inicio.ara.pasaje.nubesSostiene": "Water that the air holds up in the sky! Now I'll look at clouds differently.",
  "inicio.tripulacion.pasaje.cerca.frio":
    "Guess what? Outside, this high up, it's as cold as a freezer, below zero. In here we take air from outside and warm it up, so we're comfortable.",
  "inicio.ara.pasaje.frio": "It's freezer-cold outside, and nice and warm in here!",
  "inicio.tripulacion.pasaje.cerca.motor1":
    "Can you see the engine, there under the wing? At the front it has a giant fan that swallows loads and loads of air.",
  "inicio.tripulacion.pasaje.cerca.motor2":
    "Most of that air is pushed backwards by the fan, around the outside of the engine, and that is what pushes the plane the most. A little goes into the middle, is heated with the fuel and turns the fan.",
  "inicio.ara.pasaje.secador": "Like a giant fan that blows the air backwards!",
  "inicio.ara.pasaje.preguntaBajar": "And how does the plane go down? Do they switch the engines off?",
  "inicio.mama.pasaje.bajando":
    "Ladies and gentlemen, for those of you flying for the first time today: to come down, we don't switch the engines off. We turn them right down, and the plane comes down little by little, like on a very long slide.",
  "inicio.tripulacion.pasaje.cerca.islas1":
    "Did you know the Canary Islands came up from the bottom of the sea? They're volcanoes that kept growing, for millions of years, until they poked out.",
  "inicio.tripulacion.pasaje.cerca.islas2":
    "La Palma, where we're going, is one of the youngest, and it has really high mountains.",
  "inicio.ara.pasaje.islas": "Islands that used to be volcanoes at the bottom of the sea! I'm going to tell everyone.",
  "inicio.ara.pasaje.silboOtras": "And do people talk by whistling on the other islands too, or only on La Gomera?",
  "inicio.tripulacion.pasaje.cerca.silbo":
    "Not only there! People used to talk by whistling on El Hierro, on Tenerife, where we've come from, and on Gran Canaria too. But where it's kept alive most today is La Gomera: there, children learn it at school.",
  "inicio.tripulacion.pasaje.cerca.ruta":
    "And how does the plane know the way? The captain and the co-pilot have the map on a screen, and they talk to the control tower by radio.",
  "inicio.ara.pasaje.mapa": "Like the map on a phone, but for planes! And with the tower on the radio.",
  "inicio.tripulacion.pasaje.cerca.papi":
    "Beside the runway there are four little lights. If you see two white and two red, the plane is coming down right on its path.",
  "inicio.ara.pasaje.papi": "Two white and two red! I'm going to look for them when I fly with Mum.",
  "inicio.ara.pasaje.sobreLaIsla": "We're flying over the island! You can see the mountains and the ravines.",
  "inicio.ara.pasaje.marQuieto": "From this high up, the sea looks so still. But up close it has waves!",
  "inicio.ara.pasaje.nubesCerca": "We're getting lower and lower: the clouds are really close now!",
  "inicio.ara.pasaje.bano": "What if I need the toilet? Is there a toilet on the plane?",
  "inicio.tripulacion.pasaje.cerca.bano":
    "Of course there is! But right now, with the seat belt light on, it's best to wait until we land.",
  "inicio.tripulacion.pasaje.cerca.estrellas":
    "Do you know what's at the very top of La Palma? Huge telescopes for looking at the stars: the island's sky is one of the clearest in the world.",
  "inicio.ara.pasaje.estrellas": "Giant telescopes for looking at the stars! I want to see one up close.",
  "inicio.ara.pasaje.islaCerca": "The island is really close now! You can see the mountains, the coast and the sea.",
  "inicio.ara.pasaje.otraNube": "Inside a cloud again, everything white! Now I know it's water.",
  "inicio.ara.pasaje.marAbajo": "I'm pressing my face to the window to see more! Down there is the sea, huge and dark blue.",
  "inicio.tripulacion.pasaje.cerca.aterrizaje":
    "We're about to land: seat belt fastened, seat back upright and the window blind up. You're doing brilliantly!",
  "inicio.ara.pasaje.flapsPorque": "Mum told me that this way the wing holds the plane up even when it goes slowly.",
  "inicio.ara.pasaje.giroFinal": "Another turn! Now the plane is lined up straight, facing the runway.",
  "inicio.ara.pasaje.masDespacio": "Now the plane is going slower, getting ready to land. You can feel it!",
  "inicio.ara.pasaje.ruedas": "Another noise underneath! Now the wheels are coming out, for landing.",
  "inicio.ara.pasaje.miro": "Now I'm going to keep looking out the window until we touch the runway.",
  "inicio.ara.pasaje.cerquita": "The sea is getting closer and closer! It's not long now until the runway.",
  "inicio.ara.pasaje.yaCasi": "Almost there! The wheels are about to touch the runway.",
  "inicio.ara.pasaje.cinturonQuieto": "I'm not taking my seat belt off yet! We have to wait for the light to go out.",
  "inicio.ara.pasaje.despacito": "Now we're going slowly along the ground, like a car, to our parking spot.",
  "inicio.ara.pasaje.repaso": "That was lovely! The clouds from inside, the huge sea and the islands with mountains.",
  "inicio.tripulacion.pasaje.cerca.adios":
    "See you soon, and thank you for flying with us! Now you know loads of things about planes.",
  "inicio.modo.tripulante": "The cabin crew member, right beside you",
  "inicio.dibujo.cinturon": "The seat belt: fasten it until it clicks, tighten it, and lift the flap to release it.",
  "inicio.dibujo.salidas": "The plane's exits, and the lights along the aisle that lead to them.",
  "inicio.dibujo.mascara": "The oxygen masks: the grown-up puts one on first, and then helps.",
  "inicio.dibujo.chaleco": "The life jacket, under the seat: it's inflated outside the plane.",
  "inicio.dibujo.tarjeta": "The safety card, in the pocket of the seat in front.",
  "inicio.dibujo.posicion": "The brace position: seat belt tight, feet on the floor and head against the seat in front.",
  "inicio.dibujo.modo-avion": "The phone in flight mode.",
  "inicio.dibujo.persiana": "The window blind up for take-off, so you can see outside.",
  "inicio.dibujo.nube": "A cloud up close: water droplets below and tiny ice crystals above.",
  "inicio.dibujo.ala": "The wing pushes the air down, and the air pushes the wing up.",
  "inicio.dibujo.alto": "The plane, higher than Mount Teide and faster than a car.",
  "inicio.dibujo.motor": "Inside the engine: the fan blows most of the air out the back.",
  "inicio.dibujo.frio": "Below zero outside; warm inside.",
  "inicio.dibujo.islas": "Volcanoes growing up from the bottom of the sea until they become islands.",
  "inicio.dibujo.ruta": "The plane's route, from Tenerife to La Palma, and the tower on the radio.",
  "inicio.dibujo.oido": "The ear: coming down, the air pushes in; swallowing or yawning clears it.",
  "inicio.dibujo.papi": "The four lights beside the runway: two white and two red.",
  "inicio.dibujo.estrellas": "The telescopes at the top of La Palma, looking at the stars.",
  "inicio.dibujo.meneo": "Inside the cloud the air goes up and down, the wings bend a little and the seat belt is on.",
  "inicio.dibujo.techo": "The base of the clouds, the plane just below it, how far it is to the sea and how far you can see.",
  // The travel kit: see `src/flight/kit-de-viaje.ts`.
  "inicio.tripulacion.pasaje.cerca.kitAqui":
    "Look what I've brought you: your travel kit, with two games inside! We always carry a few on board.",
  "inicio.tripulacion.pasaje.cerca.kitRato":
    "Flying is exciting, but flights take a little while. With this, the time to La Palma will fly by.",
  "inicio.ara.pasaje.kitGracias": "Thank you! Shall we play? Tap the little backpack and we'll pick one of the games.",
  "inicio.ara.pasaje.kit.elegir":
    "There are two games: being the airport tower, or building real planes, piece by piece. Which one do you want?",
  "inicio.ara.pasaje.kit.piezas.empezar": "Will you help me build the plane? Grab each piece and take it to its place.",
  "inicio.ara.pasaje.kit.piezas.ala": "The wing! It pushes the air down, and the air pushes it up: that's what holds us up.",
  "inicio.ara.pasaje.kit.piezas.motor":
    "The engine! It swallows air at the front and blows it out the back really hard: that moves the plane forward.",
  "inicio.ara.pasaje.kit.piezas.cola":
    "The tail! It keeps the plane flying straight, like the feathers on an arrow, and its rudder turns the nose from side to side.",
  "inicio.ara.pasaje.kit.piezas.ruedas":
    "The wheels! They're for running along the runway and for landing. In the air, they're tucked away inside the plane.",
  "inicio.ara.pasaje.kit.piezas.ayuda": "Almost! That piece goes somewhere else on the plane: look at the one that's shining.",
  "inicio.ara.pasaje.kit.piezas.fin": "We built the whole plane! With wing, engine, tail and wheels, it's ready to fly.",
  "inicio.ara.pasaje.kit.avion.estabilizador":
    "The stabiliser! It's like a little wing on the tail, and with its elevator the plane raises or lowers its nose.",
  "inicio.ara.pasaje.kit.avion.luces":
    "Now the lights: the red one goes on the tip of the left wing, the green one on the right, and the white one at the back.",
  "inicio.ara.pasaje.kit.avion.noche":
    "At night, with the lights, another plane knows where we're going: if it sees red and green at the same time, we're heading towards it.",
  "inicio.ara.pasaje.kit.avion.biplano":
    "A biplane! It has two wings, one on top and one below, and its little wheel isn't on the nose: it's on the tail.",
  "inicio.ara.pasaje.kit.avion.bimotor":
    "This one has an engine on each wing. If one stops, the other keeps pushing and the plane can keep flying.",
  "inicio.ara.pasaje.kit.avion.colaEnT":
    "A T-tail! The stabiliser sits right at the top, away from the stirred-up air of the wing and the propellers.",
  "inicio.ara.pasaje.kit.avion.reactor":
    "Just like ours! The engines hang under the wing: their weight stops the wing from bending so much, and they're easy to reach for looking after.",
  "inicio.ara.pasaje.kit.avion.bimotorAlaAlta":
    "Wing on top and an engine on each side! Its wheels never tuck away, and it lands on short little dirt and grass strips.",
  "inicio.ara.pasaje.kit.avion.bimotorAncho":
    "So big, and just two engines! They're huge, and with only those two this plane crosses the ocean.",
  "inicio.ara.pasaje.kit.avion.cuatrimotor":
    "Four engines and loads of wheels! All those wheels spread the weight, so the runway doesn't break.",
  "inicio.tripulacion.pasaje.cerca.kitGuardar":
    "Now put the kit away in the seat pocket, because we're about to land: everything neatly stowed.",
  "inicio.ara.pasaje.kit.luz.radio":
    "Planes talk to the tower by radio. If one's radio breaks, the tower talks to it with a coloured lamp.",
  "inicio.ara.pasaje.kit.luz.empezar":
    "Now you're the tower: tap the plane with no radio and give it a green light to land, or a red one to wait.",
  "inicio.ara.pasaje.kit.luz.alas": "It rocked its wings! That's how a plane says it saw the light.",
  "inicio.ara.pasaje.kit.luz.sinAlas": "On base and on final it doesn't rock its wings: there it has to fly straight to the runway.",
  "inicio.ara.pasaje.kit.luz.roja": "Red light! It goes around again and waits its turn: waiting is flying well too.",
  "inicio.ara.pasaje.kit.luz.alAire":
    "The runway was busy, so it went around all by itself. Well done! Going around is knowing how to fly too.",
  "inicio.ara.pasaje.kit.luz.conRadio": "That one's radio works: it talks to the tower and lands without the lamp. That's the normal way.",
  "inicio.ara.pasaje.kit.luz.fin": "They've all landed! With the coloured lamp, just like a real tower.",
  "inicio.ara.pasaje.kit.luz.destellosRojos":
    "There's a truck checking the runway. With the flashing red, the plane knows it can't land.",
  "inicio.ara.pasaje.kit.luz.destellosVerdes":
    "The truck has gone. With the flashing green, the plane knows it can come back to land.",
  "inicio.ara.pasaje.kit.luz.noche":
    "At night you can't see the wings: the plane answers by switching its landing lights off and on twice.",
  // What is seen, when it happens: see `src/flight/inicio-pasaje.ts`.
  "inicio.ara.pasaje.meneo": "Whoa, the plane is moving a little! And the wing goes up and down, as if it were waving.",
  "inicio.mama.pasaje.meneo":
    "Ladies and gentlemen, this is your captain. What you can feel is the air inside the cloud, going up and down: that's normal. The wings are made to bend a little, and that's why they move. And that's why we keep our seat belts fastened.",
  "inicio.ara.pasaje.meneoBien": "So it's normal for it to move! And my seat belt is on, nice and snug.",
  "inicio.mama.pasaje.teide":
    "Ladies and gentlemen, for those who don't know it: Teide is the volcano of Tenerife, and at three thousand seven hundred and fifteen metres it's the highest mountain in Spain.",
  "inicio.ara.pasaje.bajoLasNubes":
    "We came out under the clouds! Now they're above us, like a ceiling, and down below you can see really far.",
  "inicio.tripulacion.pasaje.cerca.techo":
    "See? The bottom of the clouds is called the base. And when they cover more than half the sky, pilots call it the ceiling.",
  "inicio.tripulacion.pasaje.cerca.techoHoy":
    "Today the base is at about five thousand feet, fifteen hundred metres. We're just below it, so that's roughly how far we are from the sea.",
  "inicio.tripulacion.pasaje.cerca.visibilidad":
    "Below the clouds you can see really far, more than ten kilometres: that's the visibility. To land, pilots need to see the runway in time.",
  "inicio.ara.pasaje.techo":
    "Mum taught me that the bottom of the clouds is called the base, and that to land you have to see the runway in time!",
  "inicio.ara.pasaje.marDeNubes":
    "Look down: clouds and more clouds, like a sea of cotton wool! That's why they call it a sea of clouds.",
  "inicio.ara.pasaje.sigueLaNube":
    "We're still inside the cloud and the plane is moving a little. But I know it's normal, and my seat belt is on!",
  "inicio.ara.pasaje.dormirse": "Aaah, the hum of the engine makes me so sleepy! I'm going to close my eyes for a bit.",
  "inicio.tripulacion.pasaje.cerca.despertar":
    "Wake up, we're about to start going down: seat belt nice and snug. When you sleep you swallow less, and on the way down your ears feel it.",
  "inicio.ara.pasaje.despertarse": "Oops, I fell asleep for a bit! And meanwhile, the plane kept flying along its route.",
  "inicio.siesta": "Ara naps for a bit and dreams, while the plane keeps flying its route.",
  // What you hear change, explained: the engines in each part of the flight, and the ears on the way up.
  "inicio.ara.pasaje.menosGas": "Listen! The engines sound quieter now, and we're still climbing just the same.",
  "inicio.mama.pasaje.menosGas":
    "For those of you flying for the first time today: shortly after take-off we took off a little power, and the engines got quieter. Climbing doesn't need as much strength as taking off.",
  "inicio.tripulacion.pasaje.cerca.plop1":
    "And on the way up, did your ears go pop? That's normal: the air pressure in the cabin goes down, and the air inside your ear comes out.",
  "inicio.tripulacion.pasaje.cerca.plop2":
    "That's the pop. If you feel it, swallow or yawn: that way the pressure inside your ear evens out with the cabin.",
  "inicio.ara.pasaje.ralenti": "The engines sound even quieter now! Does that mean we're starting to go down?",
  "inicio.ara.pasaje.oidosAlReves": "Now my ears feel a bit blocked! It's the other way round from going up: the air has to get in.",
  "inicio.ara.pasaje.masGas": "Now the engines sound louder! What for, if we're about to land?",
  "inicio.mama.pasaje.masGas":
    "And just before touchdown, the engines got louder: with the wheels and the flaps out, the plane slows down a lot, and it needs more power so as not to lose speed.",
  "inicio.ara.pasaje.vueltaEnPista": "We're turning round on the runway! We're going back the same way.",
  "inicio.ara.pasaje.golpecito":
    "Did you feel the little bump when we touched down? It's on purpose: that way the wheels grip well and the plane doesn't run long.",
  "inicio.ara.pasaje.aerofrenos":
    "Did you see the wing when we touched the ground? Some panels popped up on top: they're the speed brakes.",
  "inicio.ara.pasaje.aerofrenosPorque":
    "Mum told me that way the wing stops holding the plane up: the plane stays stuck to the ground and the wheels brake well.",
  "inicio.mama.pasaje.vueltaEnPista":
    "Ladies and gentlemen: we turned round on the runway because the exits to the terminal were behind us, and there are none further on. At the end of the runway there's a wider bit for turning round.",
  "inicio.mama.pasaje.permisoDeVuelta":
    "To go back along the runway the other way, we need permission from the control tower: while we're on it, nobody else can land or take off.",
  "inicio.ara.pasaje.seLevantan": "Listen! Some people are already undoing their seat belts and standing up.",
  "inicio.ara.pasaje.luzApagada": "The seat belt light's gone off! Now I can take mine off: click!",
  "inicio.tripulacion.pasaje.cerca.gracias":
    "Thank you for waiting with your seat belt on until the light went off! While the plane is still moving, it can brake suddenly.",
  "inicio.tripulacion.pasaje.cerca.maleteros":
    "And take care when you open the lockers up above: bags may have moved during the flight, and they can fall out.",
  "inicio.tripulacion.pasaje.cerca.seria":
    "And do you know why we look so serious when we land? Because we're working, and safety comes first. I keep my seat belt on too until the plane stops: that's why we remind everyone over the speaker.",
  "inicio.tripulacion.pasaje.cerca.oficio1":
    "Do you know what? The most important part of my job isn't bringing water: it's safety. I know how to look after someone who feels unwell, and even help their heart with the defibrillator we carry on board.",
  "inicio.tripulacion.pasaje.cerca.oficio2":
    "And I know how to put out a fire wearing a smoke hood, get everyone off the plane in ninety seconds and use the life jackets in the water. We practise it every year.",
  "inicio.ara.pasaje.uniforme": "So your uniform isn't for serving: it's for looking after all of us!",
  "inicio.ara.pasaje.banoAntes": "I went to the toilet before we got on: Mum says there's hardly any time on short flights.",
  "inicio.tripulacion.pasaje.cerca.banoLuz":
    "Of course there is! But while the seat belt light is on, nobody gets up. When it goes off, I'll take you.",
  "inicio.tripulacion.pasaje.cerca.banoAhora":
    "The seat belt light has gone off: now you can go to the toilet. Come on, I'll take you!",
  "inicio.ara.pasaje.banoVuelta": "I'm back from the toilet! And I've done my seat belt up again, like Mum said.",
  "inicio.tripulacion.pasaje.cerca.banoATiempo":
    "See? You went just in time: now, with the light on, nobody gets up until we land.",
  "inicio.ara.pasaje.banoEspero": "With the seat belt light on, I'll wait until we land. It's not long now!",
  "inicio.ara.pasaje.mascaraAhora": "Do we have to put the mask on now?",
  "inicio.tripulacion.pasaje.cerca.mascaraAhora":
    "No, no: they only drop if the air inside the plane were to escape, and that hardly ever happens. If they don't drop, you don't need them. We explain it just in case, like the life jacket: that's only used if the plane landed on water.",
  "inicio.ara.pasaje.salidaAla": "And can't you get out through the window, over the wing?",
  "inicio.tripulacion.pasaje.cerca.salidaAla":
    "On many planes, yes: they have exit windows over the wing, with a sign above them. On this one, the exits are the doors.",
  "inicio.mama.pasaje.viento":
    "Today the wind is from the north-east, and whenever they can, planes take off with the wind ahead of them: it helps them climb sooner. That's why we head east, and then turn back towards La Palma.",
  "inicio.ara.pasaje.mazo": "Now you can see the farms and the little houses, there on the mountainside!",
  "inicio.ara.pasaje.mazoCaminos": "And you can see the little roads going up between the farms!",
  "inicio.ara.pasaje.mazoBici": "I bet people walk up there, and ride their bikes too.",
  "inicio.mama.pasaje.mazo":
    "Ladies and gentlemen: the village on the hillside you saw on the left as we came in is Villa de Mazo.",
  "inicio.ara.pasaje.musica": "They're playing music! Why do they play music when we're coming down?",
  "inicio.tripulacion.pasaje.cerca.musica":
    "So the time coming down feels calm, with no nerves. And lots of airlines play music from home: this one is from the Canaries.",
  "inicio.ara.pasaje.toque.invita": "Look out the window! If you touch something with your finger, I'll tell you what it is.",
  "inicio.ara.pasaje.adelantar":
    "Does it feel long? Tap the two little arrows next to pause, and the trip goes by quickly. When there's something to see, it stops by itself.",
  "inicio.ara.pasaje.toque.motor": "That's the engine! It gulps in air at the front and blows it out hard at the back.",
  "inicio.ara.pasaje.toque.gomera": "That round little island is La Gomera! Mom says people there can talk by whistling.",
  "inicio.ara.pasaje.toque.mar": "All of that down there is the sea! And there's so much water between the islands.",
  "inicio.viaje.titulo": "What you saw from the window",
  "inicio.viaje.sello.motor": "The engine",
  "inicio.viaje.sello.ala": "The wing and its flaps",
  "inicio.viaje.sello.nubes": "The sea of clouds",
  "inicio.viaje.sello.teide": "Mount Teide",
  "inicio.viaje.sello.gomera": "La Gomera",
  "inicio.viaje.sello.palma": "La Palma",
  "inicio.viaje.sello.ruedas": "The wheels",
  "inicio.viaje.sello.mazo": "Villa de Mazo",
  "inicio.kit.nombre": "Travel kit",
  "inicio.kit.abrir": "Open the travel kit",
  "inicio.kit.cerrar": "Put the kit away",
  "consola.abrir": "Look at my screen",
  "consola.nombre": "My seat screen",
  "consola.ventanilla": "Back to the window",
  "consola.pestana.mapa": "The map",
  "consola.pestana.juegos": "The games",
  "consola.pestana.cuentos": "The stories",
  "consola.pestana.cuaderno": "My notebook",
  "consola.modo.mapa": "The whole way",
  "consola.modo.cerca": "What is below us",
  "consola.modo.pelota": "The Earth, like a ball",
  "consola.modo.relojes": "The clocks of Madrid and Asunción",
  "consola.modo.datos": "The flight data",
  "consola.cuentos.atras": "Back to the stories",
  "inicio.tripulacion.pasaje.cerca.largo.consolaBoton":
    "And that button is your seat screen: one tap turns it on, and another brings us back to the window.",
  "inicio.ara.pasaje.largo.consolaAbre": "Look at all this! The map, the games, the stories and my notebook.",
  "inicio.tripulacion.pasaje.cerca.largo.consolaRecoge":
    "We're on our way down: let's put the screen away and go back to the window, you don't want to miss the arrival.",
  "inicio.kit.elegir": "Back to the games",
  "inicio.kit.avion": "Build your plane",
  "inicio.kit.pieza.ala": "The wing",
  "inicio.kit.pieza.alaArriba": "The top wing",
  "inicio.kit.pieza.alaAbajo": "The bottom wing",
  "inicio.kit.pieza.motor": "The engine",
  "inicio.kit.pieza.cola": "The tail",
  "inicio.kit.pieza.estabilizador": "The stabiliser",
  "inicio.kit.pieza.deriva": "The fin",
  "inicio.kit.pieza.trenPrincipal": "The big wheels",
  "inicio.kit.pieza.trenMorro": "The nose wheel",
  "inicio.kit.pieza.trenCola": "The tail wheel",
  "inicio.kit.pieza.roja": "The red light",
  "inicio.kit.pieza.verde": "The green light",
  "inicio.kit.pieza.blanca": "The white light",
  "inicio.kit.pieza.otraBlanca": "The other white light",
  "inicio.kit.pausa": "The announcement is on: listen",
  "inicio.ara.pasaje.kit.elegirConLaCruz":
    "There are three games: being the tower, building planes, or lighting up the Southern Cross. Which one do you want?",
  "inicio.ara.pasaje.kit.cruz.explica": "This isn't the sky from the window: it's the sky of Asunción, where we're going.",
  "inicio.ara.pasaje.kit.cruz.empezar": "Four stars make a cross. Tap them, in any order you like!",
  "inicio.ara.pasaje.kit.cruz.punteros": "Those two in Centaurus are the pointers: they point to the Cross. Tap them too!",
  "inicio.ara.pasaje.kit.cruz.encendida": "It lit up! That's the Southern Cross, in the sky of Asunción.",
  "inicio.ara.pasaje.kit.cruz.sur": "Stretch its long arm four and a half times, then go straight down to the horizon: that's south.",
  "inicio.ara.pasaje.kit.cruz.navegantes":
    "Sailors used it to find their way at night. And it's on the flag of Brazil, the country we cross to get there.",
  "inicio.kit.cruz": "The Southern Cross: tap its stars",
  "inicio.kit.cruz.dondeEs": "This is the sky of Asunción, where we're going",
  "inicio.kit.cruz.sur": "South",
  "inicio.kit.cruz.letraDelSur": "S",
  "inicio.kit.cruz.estrella.gacrux": "Gacrux",
  "inicio.kit.cruz.estrella.acrux": "Acrux",
  "inicio.kit.cruz.estrella.mimosa": "Mimosa",
  "inicio.kit.cruz.estrella.delta": "Delta Crucis",
  "inicio.kit.cruz.estrella.alfa": "Alpha Centauri",
  "inicio.kit.cruz.estrella.beta": "Beta Centauri",
  "inicio.kit.luz": "Green light: you're the tower",
  "inicio.kit.luz.verde": "Steady green: cleared to land",
  "inicio.kit.luz.roja": "Steady red: give way and keep circling",
  "inicio.kit.luz.verde-destellos": "Flashing green: return for landing",
  "inicio.kit.luz.roja-destellos": "Flashing red: aerodrome unsafe, do not land",
  "inicio.kit.luz.conRadio": "Plane with a working radio",
  "inicio.kit.luz.sinRadio": "Plane with a broken radio: it needs a light",
  // The third chapter of the long flight: Ara wakes up over Brazil and gets home.
  "inicio.ara.pasaje.largo.meDormi": "I slept the whole night! Where are we now?",
  "inicio.tripulacion.pasaje.cerca.largo.mapa":
    "Look at your screen: that little plane is us. The solid line is what we've already flown, and the dots are what's left.",
  "inicio.ara.pasaje.largo.mapa": "We crossed the whole ocean while I was sleeping!",
  "inicio.tripulacion.pasaje.derlis.desayuno":
    "Good morning. Here's your breakfast: chipa from home, nice and warm, and fruit. Seat belt on while you eat: in your seat, always.",
  "inicio.ara.pasaje.largo.chipa": "Chipa from home! And how good it smells, still warm.",
  "inicio.ara.pasaje.largo.nariz": "My nose has gone dry, and my eyes itch a little.",
  "inicio.tripulacion.pasaje.derlis.agua":
    "That's the air up here, it's very dry. It's nothing to worry about: a little glass of water when you're thirsty, and that's it.",
  "inicio.ara.pasaje.largo.huso": "It's already ten o'clock in Madrid. Why is it so early here?",
  "inicio.tripulacion.pasaje.cerca.largo.huso":
    "Because the Earth turns, see? The sun reaches Madrid first and Asunción later, and each place sets its clock by its own sun.",
  "inicio.tripulacion.pasaje.cerca.largo.husoInvierno":
    "Today it's a four-hour difference. In the European summer it's five, because Spain changes its clocks and Paraguay no longer does.",
  "inicio.tripulacion.pasaje.cerca.largo.husoVerano":
    "Today it's a five-hour difference. In the European winter it's four, because Spain changes its clocks and Paraguay no longer does.",
  "inicio.tripulacion.pasaje.cerca.largo.ecuador1":
    "And while you were sleeping we crossed the equator: the line that splits the Earth in two, like the waist of a ball.",
  "inicio.ara.pasaje.largo.ecuador": "And what are things like on the other side of the line?",
  "inicio.tripulacion.pasaje.cerca.largo.ecuador2":
    "The seasons are the other way round: when it's winter in Madrid, it's summer here. And in the night sky the North Star hides and the Southern Cross appears.",
  "inicio.tripulacion.pasaje.derlis.piernas":
    "And after so many hours, move your feet and legs without getting up: toes up, toes down, and a few circles with your ankle.",
  "inicio.tripulacion.pasaje.derlis.desfase":
    "Your body has a clock too, and it's still on Madrid time. Today go out in the morning sun, eat and sleep on local time, and in a few days it will catch up.",
  "inicio.ara.pasaje.largo.relevoPregunta": "Did Mum sleep?",
  "inicio.tripulacion.pasaje.cerca.largo.relevoVolvio": "Yes, up there. Your mum is back at the controls for the landing.",
  "inicio.tripulacion.pasaje.cerca.largo.relevoRepaso":
    "The other pilot briefed your mum: the altitude, the heading, the fuel and the weather in Asunción.",
  "inicio.tripulacion.pasaje.cerca.largo.relevoMandos": "Then the handover: “You have control.” And the answer: “I have control.”",
  "inicio.tripulacion.pasaje.cerca.largo.relevoPorque":
    "They take turns because when you're sleepy you think more slowly. And a law requires it.",
  "inicio.ara.pasaje.largo.deDia": "It's daytime already! Look at all that light out there.",
  "inicio.ara.pasaje.largo.amanece": "Look out of the window: the sun's coming up!",
  "inicio.ara.pasaje.largo.deNoche": "It's still night outside, and I've already had breakfast.",
  "comandante.largo.bajada":
    "Ladies and gentlemen, this is the captain again. In a few minutes we'll start our descent.",
  "comandante.largo.hora.0545": "In Asunción it's a quarter to six in the morning.",
  "comandante.largo.hora.0645": "In Asunción it's a quarter to seven in the morning.",
  "inicio.tripulacion.pasaje.cerca.largo.oidos":
    "Swallow, yawn or chew something, and you'll see them clear. That's why I woke you before going down.",
  "inicio.ara.pasaje.largo.rio": "Look, the Paraguay River! It's so big, and it has so many bends.",
  "inicio.ara.pasaje.largo.chaco": "And on the other side of the river, flat as far as you can see: that's the Chaco.",
  "inicio.ara.pasaje.largo.asuncion": "There's Asunción, with its bay! We're nearly there.",
  "inicio.ara.pasaje.largo.asuncionNoche": "Look at the lights of Asunción! We're nearly there.",
  "comandante.largo.llegada.verano": "It's twenty-five past six in the morning here. Have a lovely day.",
  "comandante.largo.llegada.invierno": "It's half past seven in the morning here. Have a lovely day.",
  "inicio.ara.pasaje.largo.llegamos": "We've reached Asunción! I crossed the whole ocean.",
  "inicio.ara.pasaje.largo.embarque":
    "This plane is so big, it has two aisles! And there's Idaira, from my other trip, helping a man with a big suitcase.",
  "inicio.ara.pasaje.largo.nocheDeMadrid": "It's already night outside! And this plane is taking us home, to Asunción.",
  "comandante.largo.bienvenida":
    "Ladies and gentlemen, good evening, this is Captain Jazlyn speaking. The doors are now closed: welcome aboard this flight to Asunción.",
  "comandante.largo.vueloVerano":
    "Our flight time will be eleven and a quarter hours, at around eleven thousand metres and with some headwind. We'll arrive in Asunción at twenty-five past six in the morning, local time.",
  "comandante.largo.vueloInvierno":
    "Our flight time will be eleven and a quarter hours, at around eleven thousand metres and with some headwind. We'll arrive in Asunción at half past seven in the morning, local time.",
  "comandante.largo.tresPilotos":
    "As it's a long flight, there are three pilots today, and we take turns to rest in beds above the flight deck. Even while I rest, I'm still responsible for the flight: if needed, they wake me up. Have a good flight.",
  "inicio.tripulacion.pasaje.demo.salidasLargo":
    "This aircraft has eight emergency exits, four on each side. Find the one nearest to you, which may be behind you. Lights on the floor of the aisles will guide you to them.",
  "inicio.ara.pasaje.largo.lucesVerdes": "Look, there's a row of little green lights on the ground!",
  "inicio.tripulacion.pasaje.cerca.largo.lucesVerdes":
    "They mark the middle of the taxiway the plane is rolling along: at night, the pilots follow that green line.",
  "inicio.ara.pasaje.largo.madrid": "Look at all the lights down there! That's Madrid, on my side.",
  "comandante.largo.cinturon":
    "Ladies and gentlemen, we're still climbing, but we've switched off the seat belt sign. While you're seated, please keep it fastened.",
  "inicio.ara.pasaje.largo.vientoPregunta": "Idaira, Mum said we have a headwind. Is there wind up here too?",
  "inicio.tripulacion.pasaje.cerca.largo.vientoRios":
    "Yes, lots. A bit higher, where we're going to fly, there are rivers of really fast wind.",
  "inicio.tripulacion.pasaje.cerca.largo.vientoBarco":
    "The plane moves in them like a boat in a river: with the current you get there sooner, against it you take longer. That's why the trip back to Madrid takes about three quarters of an hour less.",
  "inicio.tripulacion.pasaje.derlis.cena":
    "Children eat first. Here's yours: chicken and cassava from Granja Óga, nice and warm.",
  "inicio.ara.pasaje.largo.cena":
    "That smells so good! Do they cook up here, on the plane?",
  "inicio.tripulacion.pasaje.cerca.largo.hornos":
    "No, it's cooked on the ground. Up here we only heat it, in small ovens.",
  "inicio.tripulacion.pasaje.cerca.largo.cierres":
    "And in the galley everything is locked with latches, and we check them: if the plane moves, nothing can go flying.",
  "inicio.tripulacion.pasaje.derlis.aguaCena":
    "And a little cup of water, for when you're thirsty: the air up here is very dry.",
  "inicio.tripulacion.pasaje.derlis.piernasCena":
    "When you finish, move your feet and legs without getting up: toes up, toes down.",
  "inicio.ara.pasaje.largo.noche":
    "It's so dark outside! And so many stars.",
  "inicio.ara.pasaje.largo.tenerife":
    "Look, the lights of Tenerife are shining far away! That's where my first flight left from.",
  "inicio.tripulacion.pasaje.cerca.largo.hierroEncima":
    "Look at your screen: we're right above El Hierro, the westernmost of the Canary Islands.",
  "inicio.ara.pasaje.largo.hierroNoSeVe":
    "Above it? But I can't see it from my window!",
  "inicio.tripulacion.pasaje.cerca.largo.hierroDebajo":
    "Of course, it's right below us, and you can't see it from your seat. That's why the map shows it to you.",
  "inicio.tripulacion.pasaje.cerca.largo.meridiano":
    "For centuries, maps started counting from this island, because it was the edge of the known world.",
  "inicio.tripulacion.pasaje.cerca.largo.greenwich":
    "Later the world agreed to count from Greenwich, in England, and it still does.",
  "inicio.tripulacion.pasaje.cerca.largo.consolaRecogeLuces":
    "Let's put the screen away, we're going to dim the lights for sleeping.",
  "comandante.largo.luces":
    "Ladies and gentlemen, we're going to dim the lights, because for your body it's already night. While seated, keep your seat belt on.",
  "inicio.tripulacion.pasaje.cerca.largo.antifaz":
    "For sleeping, here's your eye mask and your blanket.",
  "inicio.tripulacion.pasaje.cerca.largo.cinturonManta":
    "And the seat belt goes over the blanket: that way we can see it without waking you.",
  "inicio.ara.pasaje.largo.cinturonArriba":
    "The belt on top! That way they look after me while I sleep.",
  "inicio.ara.pasaje.largo.medioDespertar": "Mmm… why did that sound?",
  "inicio.tripulacion.pasaje.cerca.largo.nubesAltas":
    "That's the seat belt sign. Near the equator, storm clouds are the tallest of all.",
  "inicio.tripulacion.pasaje.cerca.largo.nubesCinturon":
    "The pilots see them on the radar and fly around them. That's why, in your seat, your seat belt always stays on.",
  "inicio.ara.pasaje.largo.sigoDurmiendo": "Then I'll keep sleeping, with my seat belt on.",
  "inicio.modo.largo": "Arrive in Asunción",
  "inicio.modo.madrid": "Leave Madrid at night",
  "inicio.modo.noche": "Cross the sea at night",
  "inicio.modo.tripulanteDerlis": "The cabin crew member, right beside you",
  "inicio.dibujo.piernas": "A foot lifting and lowering its toes, without getting up from the seat.",
  "ilustracion.desayuno": "Ara wakes up with breakfast on the tray; the sun rises outside the window",
  "ilustracion.desayuno-noche": "Ara wakes up with breakfast on the tray; outside it is still night",
  "ilustracion.huso-invierno": "The Earth half in night: ten in Madrid and six in Asunción",
  "ilustracion.huso-verano": "The Earth half in night: ten in Madrid and five in Asunción",
  "ilustracion.ecuador": "The Earth with the equator as a red line, and the plane crossing it",
  "ilustracion.cena": "Ara gets dinner from the crew member; behind, the trolley braked and latched",
  "ilustracion.manta": "Ara, sleepy, under the blanket with the seat belt on top, with the lights dimmed",
  "ilustracion.medio-despertar": "Ara half awake, the seat belt over the blanket, in the dark cabin",
  "ilustracion.embarque": "Ara at the window; people put their bags up top, and it is night outside",
  "ilustracion.viento-de-arriba": "The Earth with two rivers of wind, and the plane flying from Spain to Paraguay",
  "ilustracion.litera": "A pilot sleeps up top, in a curtained bunk; below, the other two fly the plane",
  "pantalla.datos.alt": "Height above the sea",
  "pantalla.datos.gs": "Speed over the ground",
  "pantalla.datos.oat": "Temperature outside",
  "pantalla.datos.eta": "Arrival, Asunción time",
  "pantalla.datos.dtg": "Distance to go",
  "pantalla.datos.ete": "Time to go",
  // The water arch (#143). See `flight/arco-de-agua.ts`.
  "arco.instructora.tipo":
    "Look! The fire crews are greeting you with a water arch: it's your first flight in this airplane. Taxi slowly underneath.",
  "arco.instructora.ruta":
    "Look! A water arch: it's the first time you've flown here in this airplane. That's how a new route is welcomed.",
  "arco.instructora.jubilacion":
    "A water arch, just for you: after so many flying hours, this is how the fire crews say goodbye to a captain who retires. Thank you for all those flights!",
  "arco.comandante.tipo":
    "Ladies and gentlemen, look out of the window: the airport fire crews are greeting us with a water arch. It's my first flight in this airplane, and this is how it's celebrated.",
  "arco.comandante.ruta":
    "Ladies and gentlemen, that water arch is for us: we're opening a new route, and the airport fire crews are welcoming us.",
  "arco.comandante.jubilacion":
    "Ladies and gentlemen, this landing is a farewell: with it I complete the hours of a whole career, and the fire crews are saluting me with a water arch, as they do for anyone who retires. Thank you for flying with me.",
};

/**
 * La señal: qué toca hacer ahora, dibujado.
 *
 * El tramo Guyrami no lleva texto porque empieza a los cuatro años y no lee.
 * Eso dejó un hueco que la voz del instructor tiene que llenar, pero **la voz
 * no puede ser lo único**: hay quien juega en silencio, hay quien tiene la
 * pestaña muteada, y hay quien no oye. Un juego que solo se puede seguir con
 * sonido excluye a gente por una decisión de diseño, no por una limitación.
 *
 * Así que cada fase del vuelo tiene su dibujo, y el dibujo manda. La voz
 * acompaña; el texto, cuando el peldaño lo permite, acompaña también.
 *
 * Los once dibujos salen de `GUION`, en `vuelo.ts`, que es donde vive la
 * lección. Aquí solo se pintan.
 */

import type { Propulsion } from "../flight/aircraft";
import { escribirRincon } from "./escala";
import { alPulsar } from "./pulsar";
import { dibujoDelMotor, fan, motorMas, motorMenos } from "./pictogramas";
import {
  type FormaDeHelicoptero,
  formaDe,
  helicopteroDesdeArriba,
  helicopteroDePerfil,
} from "./dibujos-del-helicoptero";
import { SUPER_PUMA } from "../flight/super-puma";
import { surtidorSvg } from "./surtidor";
import { DIBUJOS_DE_LOS_SELLOS } from "./album";
import { DIBUJOS_DE_LAS_FOTOS } from "./fotos-del-album";

/** Un icono de veinticuatro por veinticuatro, como todos los del juego. */
const icono = (cuerpo: string): string =>
  `<svg viewBox="0 0 24 24" aria-hidden="true">${cuerpo}</svg>`;

/** La llave de contacto: arrancar o apagar. */
const LLAVE = icono(`
  <circle cx="8" cy="8" r="4.6" />
  <circle class="senal__hueco" cx="8" cy="8" r="1.7" />
  <path d="M11 9.6 L20.5 19.1 L18.4 21.2 L16.6 19.4 L15.2 20.8 L13.4 19 L14.8 17.6 L12.9 15.7
           L11.5 17.1 L9.7 15.3 L11.1 13.9 L9.2 12 Z" />
`);

/** La hélice girando. */
const HELICE = icono(`
  <ellipse cx="12" cy="5.4" rx="1.9" ry="5.4" />
  <ellipse cx="12" cy="18.6" rx="1.9" ry="5.4" />
  <ellipse cx="5.4" cy="12" rx="5.4" ry="1.9" />
  <ellipse cx="18.6" cy="12" rx="5.4" ry="1.9" />
  <circle class="senal__hueco" cx="12" cy="12" r="2.1" />
`);

/**
 * **El reactor**, para los aviones que no llevan hélice.
 *
 * La tarjeta de «el motor arranca» enseñaba la hélice girando también en el
 * JAZ 90 y en el JAZ 120, que no tienen. Aquí va lo que se ve por la
 * ventanilla de un reactor: la góndola y el fan dentro. El mismo dibujo que el
 * pictograma del motor y los botones del gas; ver `fan` en pictogramas.ts.
 */
const REACTOR = (() => {
  const { aro, palas } = fan(12, 12, 11);
  return icono(`${aro}${palas}`);
})();

/** La raya que hay que seguir, curvándose hacia delante. */
const RAYA = icono(`
  <path d="M9 22 q0-7 3-10 q3-3 3-9" stroke-width="3.4" fill="none" stroke="currentColor"
        stroke-linecap="round" />
  <path d="M15 3 L18.2 8 L11.8 8 Z" />
`);

/** La mano abierta de parar. La misma que el botón de freno, a propósito. */
const MANO = icono(`
  <path d="M8 20 v-6 l-2.4-2.4 a1.4 1.4 0 0 1 2-2 L9.4 11.2 V4.6
           a1.3 1.3 0 0 1 2.6 0 v5 v-5.6 a1.3 1.3 0 0 1 2.6 0 V10
           v-4.4 a1.3 1.3 0 0 1 2.6 0 V14 a6 6 0 0 1-6 6 Z" />
`);

/**
 * Ya no se puede parar: **la mano de parar, tachada**.
 *
 * Es el punto de no retorno del despegue, y se dibuja con la misma mano del
 * freno para que se lea sin palabras: lo que hasta ahora podías hacer —parar—
 * ya no. Un dibujo nuevo diría «esto es otra cosa»; la mano tachada dice
 * «esto de aquí, ya no».
 *
 * Retirar la mano y ya está no bastaba: «no basta con que se retire la mano,
 * algo debe hacer entender que estás en V1, que ya no puedes abortar».
 * Desaparecer no se ve; tacharse, sí.
 */
const NO_PARAR = icono(`
  <path d="M8 20 v-6 l-2.4-2.4 a1.4 1.4 0 0 1 2-2 L9.4 11.2 V4.6
           a1.3 1.3 0 0 1 2.6 0 v5 v-5.6 a1.3 1.3 0 0 1 2.6 0 V10
           v-4.4 a1.3 1.3 0 0 1 2.6 0 V14 a6 6 0 0 1-6 6 Z" />
  <path class="senal__tachon" d="M3.4 3.4 L20.6 20.6" fill="none" stroke="currentColor"
        stroke-width="2.8" stroke-linecap="round" />
`);

/**
 * Volver a casa: **la raya que entra en un sitio**.
 *
 * Rodar para despegar y rodar porque acabas de aterrizar usaban el mismo
 * dibujo —la raya amarilla—, así que para quien no lee eran la misma cosa. Y
 * no lo son: «no es lo mismo rodar porque vas a despegar que rodar porque
 * aterrizaste». Ir es seguir la raya hasta la cabecera; volver es meter el
 * avión en su hueco.
 *
 * Por eso este lleva la raya **y el hueco**: dos rayas cortas a los lados y la
 * de rodaje entrando entre ellas, que es exactamente lo que hay pintado en un
 * estacionamiento de verdad.
 */
const A_CASA = icono(`
  <path d="M12 22 q0-6 0-9" stroke-width="3" fill="none" stroke="currentColor"
        stroke-linecap="round" />
  <path d="M6 3 v9 M18 3 v9" stroke-width="2.6" fill="none" stroke="currentColor"
        stroke-linecap="round" />
  <path d="M12 13 L9 17 h6 Z" />
`);

/**
 * *Terrain, pull up*: **el cerro y la flecha de subir**.
 *
 * Es el único dibujo del juego que dice «esto va mal». Los demás enseñan qué
 * hacer; este enseña qué está pasando, y por eso lleva las dos cosas: el
 * relieve que viene por delante y la flecha que sale de él hacia arriba.
 *
 * A los cuatro años no hace falta saber qué es un radioaltímetro para
 * entender un cerro y una flecha que sube.
 */
const TERRENO = icono(`
  <path d="M1 21 L7 12 L11 17 L16 8 L23 21 Z" />
  <path class="senal__hueco" d="M12 20 V11 M12 9 L8.5 13 M12 9 L15.5 13"
        stroke="currentColor" stroke-width="2.2" fill="none"
        stroke-linecap="round" stroke-linejoin="round" />
`);

/**
 * *TERR INHIBIT*: **el cerro del aviso, con la raya de apagado**.
 *
 * Es el cerro del aviso de terreno sin su flecha —no pide subir— y con la
 * raya que en este juego quiere decir «apagado», la misma del instructor
 * callado. Lo que cuenta sin leer es justo lo que pasa: el aviso del cerro de
 * adelante, apagado a propósito. Ver `flight/inhibir-terreno.ts`.
 */
const TERR_INHIBIT = icono(`
  <path d="M1 21 L7 12 L11 17 L16 8 L23 21 Z" opacity="0.55" />
  <path d="M3.4 3.4 L20.6 20.6" stroke="currentColor" stroke-width="2.6"
        fill="none" stroke-linecap="round" />
`);

/**
 * La frustrada: **la senda que baja y se vuelve a ir arriba**.
 *
 * Es hermano del dibujo de la senda a propósito, y con el mismo vocabulario:
 * el suelo abajo y una trayectoria encima. La senda baja recta hasta el suelo;
 * esta baja, cambia de idea y sube. Puestos uno al lado del otro se leen sin
 * una palabra, y dicen justo lo que se quiere decir — que hay dos finales
 * buenos para una aproximación y no uno.
 *
 * Va sin tachón y sin nada rojo. Este dibujo no avisa de un error: celebra una
 * decisión, que es la regla número uno de este juego.
 */
const FRUSTRADA = icono(`
  <path d="M2 21 h20" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none" />
  <path d="M2.5 4.5 Q 12 20 21.5 6.5" stroke="currentColor" stroke-width="2.4"
        fill="none" stroke-linecap="round" />
  <path d="M22.5 4.6 L18.7 6.2 L21.7 8.9 Z" />
`);

/**
 * Un edificio: **por ahí no se pasa**.
 *
 * Sale cuando el avión se mete en la ciudad en el peldaño de los pequeños,
 * donde el mundo te lo impide en vez de romperte el avión. Y por eso es un
 * edificio a secas y no un edificio tachado ni una señal de peligro: lo que
 * hay que entender no es «has hecho algo malo», es **qué es eso** contra lo
 * que te acabás de parar. A los cuatro años, un bloque con ventanas es un
 * edificio y no hace falta más.
 */
const EDIFICIO = icono(`
  <path d="M4 21 V6 a1 1 0 0 1 1-1 h6 a1 1 0 0 1 1 1 v4 h7 a1 1 0 0 1 1 1 v10 Z" />
  <g class="senal__hueco">
    <rect x="5.6" y="7" width="2.2" height="2.2" />
    <rect x="9" y="7" width="2.2" height="2.2" />
    <rect x="5.6" y="10.6" width="2.2" height="2.2" />
    <rect x="9" y="10.6" width="2.2" height="2.2" />
    <rect x="5.6" y="14.2" width="2.2" height="2.2" />
    <rect x="9" y="14.2" width="2.2" height="2.2" />
    <rect x="13.6" y="12.6" width="2.2" height="2.2" />
    <rect x="17" y="12.6" width="2.2" height="2.2" />
    <rect x="13.6" y="16.2" width="2.2" height="2.2" />
    <rect x="17" y="16.2" width="2.2" height="2.2" />
  </g>
`);

/**
 * Aterrizar fuera de la pista: **la pista, y el avión al lado**.
 *
 * Es hermano del dibujo del eje a propósito, y con la misma pista de fondo: en
 * aquel el avión está encima, en este está fuera. Puestos uno al lado del otro
 * se leen sin una palabra, que es lo que hacía falta.
 *
 * Porque hasta hoy **el peor final posible era el único sin dibujo**. El
 * veredicto de la toma decía «aterrizaste fuera de la pista» con un texto y
 * una voz, y en el peldaño de los cuatro años no hay nadie que lea el texto:
 * se grabó un vuelo que se posó en un descampado del pueblo y la pantalla no
 * enseñó nada distinto de un aterrizaje bueno.
 */
const FUERA_DE_PISTA = icono(`
  <path d="M8 22 L12.6 3 h4.4 L22 22 Z" opacity="0.3" />
  <rect class="senal__hueco" x="14.4" y="5" width="1.3" height="2.6" rx="0.65" opacity="0.75" />
  <rect class="senal__hueco" x="14.4" y="9" width="1.3" height="2.6" rx="0.65" opacity="0.75" />
  <g transform="translate(-6.6 0.6) scale(0.86)">
    <path d="M4.2 16.6 L11.2 15.8 V12 a0.8 0.8 0 0 1 1.6 0 v3.8 l7 0.8 v1.7 l-7 0.8 v2.4
             l1.9 1.1 v1 L12 20.7 L8.3 21.4 v-1 l1.9-1.1 v-2.4 l-6-0.8 Z" />
  </g>
`);

/**
 * Tocar antes del umbral desplazado: **la barra blanca, las flechas y el
 * avión sobre ellas**.
 *
 * Es lo que se ve de verdad en una cabecera así —flechas blancas por el eje
 * apuntando a una barra de lado a lado— y es lo que hay que reconocer el día
 * que se vea desde una ventanilla: pasada la barra se toca, antes no. La pista
 * es la misma de «fuera», y el avión es el mismo, pero esta vez está dentro
 * de ella: no se salió de nada, se posó antes de tiempo. Ver
 * `world/umbral-desplazado.ts`.
 */
const CORTO = icono(`
  <path d="M4 23 L9.6 2 h4.8 L20 23 Z" opacity="0.3" />
  <rect x="7.2" y="9.6" width="9.6" height="1.8" />
  <path d="M10.2 15.2 L12 13 L13.8 15.2" fill="none" stroke="currentColor"
        stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
  <g transform="translate(5.95 10.55) scale(0.5)">
    <path d="M4.2 16.6 L11.2 15.8 V12 a0.8 0.8 0 0 1 1.6 0 v3.8 l7 0.8 v1.7 l-7 0.8 v2.4
             l1.9 1.1 v1 L12 20.7 L8.3 21.4 v-1 l1.9-1.1 v-2.4 l-6-0.8 Z" />
  </g>
`);

/**
 * Tocar pasada la zona de toma: **la pista, sus marcas de toma abajo y el
 * avión allá arriba, lejos de ellas**.
 *
 * La misma pista que «fuera» y «corto», y el mismo avión: los tres se leen
 * juntos sin una palabra. Las marcas son las de verdad —los rectángulos
 * gordos del punto de visada y las barras de la zona de toma, cerca del
 * umbral—, que es lo que hay que buscar con la vista el día que se aterrice:
 * ahí se toca. El avión, posado casi al final, enseña cuánta pista se comió.
 * Ver el punto 299 en `flight/aterrizaje.ts`.
 */
const LARGO = icono(`
  <path d="M4 23 L9.6 2 h4.8 L20 23 Z" opacity="0.3" />
  <rect x="7.4" y="17.4" width="2.4" height="3.6" />
  <rect x="14.2" y="17.4" width="2.4" height="3.6" />
  <rect x="8.6" y="13" width="1.6" height="2.4" opacity="0.75" />
  <rect x="13.8" y="13" width="1.6" height="2.4" opacity="0.75" />
  <g transform="translate(7.6 0.2) scale(0.36)">
    <path d="M4.2 16.6 L11.2 15.8 V12 a0.8 0.8 0 0 1 1.6 0 v3.8 l7 0.8 v1.7 l-7 0.8 v2.4
             l1.9 1.1 v1 L12 20.7 L8.3 21.4 v-1 l1.9-1.1 v-2.4 l-6-0.8 Z" />
  </g>
`);

/**
 * Tocar con demasiada caída: **el suelo, el avión que llega empinado y el
 * golpe debajo de las ruedas**.
 *
 * El mismo suelo y la misma bajada que «aterrizá», pero más empinada y con
 * tres rayitas de golpe donde toca. Sin tachón ni rojo: no se rompió nada, es
 * información —se recoge un poco más y la próxima toca más suave—.
 */
const DURO = icono(`
  <path d="M2 21 h20" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none" />
  <path d="M6.6 3.4 L12 15.6" stroke="currentColor" stroke-width="2.6"
        stroke-linecap="round" fill="none" />
  <path d="M10.4 10.6 L14.6 14.2 L11.2 16.4 Z" />
  <path d="M8.4 18.4 l-2 -1.6 M12 18 v-2.2 M15.6 18.4 l2 -1.6" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round" fill="none" />
`);

/**
 * Se escapó el aro por arriba: **bajá al aro**.
 *
 * «Supero el aro y nadie me corrige.» El aro perdido sonaba y destellaba en
 * rojo —o sea, decía *que* se escapó— y no decía **hacia dónde**, que es la
 * mitad que enseña: pasar por encima y pasar por debajo eran el mismo pitido y
 * son la lección contraria.
 *
 * El dibujo es el aro y el avión fuera de él, con la flecha del lado que toca.
 * Sin tachón y sin rojo: perder un aro no es un fracaso, es información —y el
 * aro siguiente ya está ahí para volver a intentarlo—.
 */
const ARO_ALTO = icono(`
  <ellipse cx="12" cy="17" rx="7.4" ry="3.2" fill="none" stroke="currentColor"
           stroke-width="2.2" />
  <path d="M12 4 v7" stroke="currentColor" stroke-width="2.4"
        stroke-linecap="round" fill="none" stroke-dasharray="2.6 2.4" />
  <path d="M12 14 L8.4 8.8 h7.2 Z" />
`);

/**
 * Y por debajo: **subí al aro**. El mismo dibujo, con la flecha al revés.
 *
 * El aro se dibuja **en perspectiva**, como se ve desde la cabina —una elipse,
 * no un círculo— y con la flecha saliendo de él hacia donde hay que ir. La
 * primera versión era un círculo con un palito y una raya, y a la vista rápida
 * eso no era un aro: «¿por qué el símbolo del aro en el despegue?», y quien lo
 * miraba veía cualquier otra cosa antes que una senda de planeo.
 */
const ARO_BAJO = icono(`
  <ellipse cx="12" cy="7" rx="7.4" ry="3.2" fill="none" stroke="currentColor"
           stroke-width="2.2" />
  <path d="M12 20 v-7" stroke="currentColor" stroke-width="2.4"
        stroke-linecap="round" fill="none" stroke-dasharray="2.6 2.4" />
  <path d="M12 10 L15.6 15.2 h-7.2 Z" />
`);

/** La luz verde: adelante. */
const VERDE = icono(`
  <circle cx="12" cy="12" r="9.5" />
  <path class="senal__hueco" d="M12 5.5 L18 14 H14.4 V19.5 H9.6 V14 H6 Z" />
`);

/**
 * Ponerse en el eje de la pista: **la pista con un avión encima**.
 *
 * El primero era la pista en perspectiva con su eje discontinuo, sin más. Quien
 * lo probó no vio una pista: «un icono como de una mirilla de escopeta que a mí
 * no me dice nada». Y tenía razón — dos rectas que convergen con tres rayas en
 * medio son un retículo de puntería mirado sin contexto.
 *
 * Lo que faltaba era el avión. Con el avión dentro, la pista se lee como pista
 * y el dibujo dice lo que hay que hacer en vez de describir un sitio: **ponte
 * ahí**.
 */
const EJE = icono(`
  <path d="M4 22 L9.6 3 h4.8 L20 22 Z" opacity="0.3" />
  <rect x="11.2" y="4" width="1.6" height="3" rx="0.8" opacity="0.75" />
  <rect x="11.2" y="8.4" width="1.6" height="3" rx="0.8" opacity="0.75" />
  <path d="M4.2 16.6 L11.2 15.8 V12 a0.8 0.8 0 0 1 1.6 0 v3.8 l7 0.8 v1.7 l-7 0.8 v2.4
           l1.9 1.1 v1 L12 20.7 L8.3 21.4 v-1 l1.9-1.1 v-2.4 l-6-0.8 Z" />
`);

/**
 * Despegar: **el avión saliendo, con las rayas de velocidad detrás**.
 *
 * Era la palanca de gases a tope, que es lo que hay que hacer pero no lo que
 * pasa. Una palanca no se reconoce a los cuatro años; un avión saliendo
 * disparado, sí. Y la palanca ya está dibujada en su propio mando, con su
 * flecha, que es donde tiene sentido.
 */
const MOTOR = icono(`
  <path d="M2.6 13.4 L11.2 12.5 V6 a0.9 0.9 0 0 1 1.8 0 v6.4 l8.4 0.9 v2 l-8.4 0.9 v3.2
           l2.1 1.2 v1.1 L12 20.9 L6.9 21.7 v-1.1 l2.1-1.2 v-3.2 l-6.4-0.9 Z"
        transform="translate(1.4 -2.6) rotate(-30 12 14)" />
  <rect x="1.6" y="18.4" width="9" height="1.7" rx="0.85" opacity="0.85" />
  <rect x="4.4" y="21" width="7.5" height="1.7" rx="0.85" opacity="0.55" />
`);

/**
 * **Un motor que se ha parado**: la hélice quieta, con las palas derechas en
 * vez de los óvalos de girar, y dos zetas encima.
 *
 * Dormido y no roto, a propósito: el motor no ha explotado ni echa humo —eso
 * sería el morbo que el marco de las emergencias deja fuera—, simplemente no
 * empuja. A los siete años «se durmió» se entiende, y es verdad: está entero.
 */
const MOTOR_PARADO = icono(`
  <rect x="10.9" y="3.2" width="2.2" height="17.6" rx="1.1" />
  <circle cx="12" cy="12" r="2.6" />
  <circle class="senal__hueco" cx="12" cy="12" r="1" />
  <path d="M15.6 3.2 h4 l-4 4 h4 M18.4 9.4 h2.6 l-2.6 2.6 h2.6"
        fill="none" stroke="currentColor" stroke-width="1.3"
        stroke-linecap="round" stroke-linejoin="round" />
`);

/**
 * **El helicóptero sin motor**: el helicóptero de perfil con las dos zetas del
 * motor dormido. Es la autorrotación: el motor duerme y el helicóptero sigue
 * entero, con su rotor. Ver `EJERCICIOS` en `flight/ejercicios.ts`.
 */
const HELICOPTERO_SIN_MOTOR = (forma: FormaDeHelicoptero): string => icono(`${dibujoDelMotor("rotor", 9, 14, 8.6, forma)}
  <path d="M15.6 2.6 h3.6 l-3.6 3.6 h3.6 M18.8 7.6 h2.4 l-2.4 2.4 h2.4"
        fill="none" stroke="currentColor" stroke-width="1.3"
        stroke-linecap="round" stroke-linejoin="round" />
`);

/**
 * Y el mismo motor dormido en un reactor: el fan quieto, más pequeño, y las
 * dos zetas. Un reactor no tiene hélice que dibujar parada. Ver `REACTOR`.
 */
const REACTOR_PARADO = (() => {
  const { aro, palas } = fan(10.4, 13.4, 8.6);
  return icono(`${aro}${palas}
    <path d="M16.6 2.6 h3.6 l-3.6 3.6 h3.6 M19.8 7.6 h2.4 l-2.4 2.4 h2.4"
          fill="none" stroke="currentColor" stroke-width="1.3"
          stroke-linecap="round" stroke-linejoin="round" />`);
})();

/**
 * **El pedal que hay que pisar**: los dos pedales del timón, y el de ese lado
 * lleno, bajado, con la flecha encima. El otro, solo el contorno.
 *
 * Es el gesto de un motor parado —el avión tira hacia el que no va y se
 * sujeta con el pie del lado bueno— y no tenía dibujo porque hasta ahora los
 * pedales eran el mando que nadie usaba.
 */
const pedal = (lado: "izquierdo" | "derecho"): string => {
  const x = lado === "izquierdo" ? 3 : 13.4;
  const otro = lado === "izquierdo" ? 13.4 : 3;
  return icono(`
    <rect x="${otro}" y="9" width="7.6" height="11" rx="1.6" fill="none"
          stroke="currentColor" stroke-width="1.4" opacity="0.6" />
    <rect x="${x}" y="12" width="7.6" height="10" rx="1.6" />
    <path d="M${x + 3.8} 2.4 v5.6 M${x + 1.2} 5.6 l2.6 2.8 l2.6 -2.8"
          fill="none" stroke="currentColor" stroke-width="1.8"
          stroke-linecap="round" stroke-linejoin="round" />
  `);
};

/**
 * **La rueda reventada y hacia dónde tira**: el avión por detrás, con la
 * rueda de ese lado aplastada —en el rojo oscuro de la tarjeta y por la forma,
 * que se distinga sin color— y la flecha hacia ese lado, que se mueve. El pie
 * que se pisa es el otro, y sale en su tarjeta: ver `pedal`. Visto por detrás
 * y no de frente, que así la izquierda del dibujo es la de quien vuela. Ver el
 * ADR 0014, enmienda H74.
 */
const reventon = (lado: "izquierda" | "derecha"): string =>
  icono(`
  <g${lado === "derecha" ? ' transform="matrix(-1 0 0 1 24 0)"' : ""}>
    <path d="M11.2 1.6 h1.6 l0.5 5 h-2.6 Z" />
    <circle cx="12" cy="9.8" r="3.7" />
    <path d="M1.4 12.2 L9.6 10.6 h4.8 L22.6 12.2 v1.3 L14 13.4 h-4 L1.4 13.5 Z" />
    <path d="M7.8 13 V19 M16.2 13 V18" fill="none" stroke="currentColor" stroke-width="1.5" />
    <rect x="14.2" y="16.4" width="1.7" height="5.4" rx="0.8" />
    <rect x="16.6" y="16.4" width="1.7" height="5.4" rx="0.8" />
    <rect x="8.2" y="16.4" width="1.7" height="5.4" rx="0.8" />
    <ellipse class="senal__roja" cx="5.4" cy="20.6" rx="2.3" ry="1.2" />
    <path d="M2 22.6 H22" fill="none" stroke="currentColor" stroke-width="1" opacity="0.6" />
    <path class="senal__tira" d="M9 4.4 H2.8 M5.4 1.8 L2.4 4.4 L5.4 7" fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
  </g>
`);

/**
 * **El freno suave y parejo**: los dos pedales pisados igual y poco —las dos
 * flechas cortas, el «igual» entre ellos y, arriba, la escalera con dos
 * peldaños llenos de cuatro—. Con una rueda reventada, a fondo tira hacia la
 * pata sana. Ver el ADR 0014, enmienda H84.
 */
const FRENO_SUAVE = icono(`
  <rect x="3" y="11.4" width="7.6" height="10" rx="1.6" />
  <rect x="13.4" y="11.4" width="7.6" height="10" rx="1.6" />
  <path d="M6.8 7 v2.6 M5.2 8.4 l1.6 1.7 l1.6 -1.7 M17.2 7 v2.6 M15.6 8.4 l1.6 1.7 l1.6 -1.7"
        fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M11.2 15.6 h1.6 M11.2 17.6 h1.6" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" />
  <rect x="7.4" y="4.4" width="1.8" height="1.6" />
  <rect x="9.9" y="3.4" width="1.8" height="2.6" />
  <rect x="12.4" y="2.4" width="1.8" height="3.6" fill="none" stroke="currentColor" stroke-width="0.6" opacity="0.6" />
  <rect x="14.9" y="1.4" width="1.8" height="4.6" fill="none" stroke="currentColor" stroke-width="0.6" opacity="0.6" />
`);

/**
 * **Parar aquí, en la pista**: la pista hacia delante, con su eje, y dentro la
 * mano de parar, la misma del freno. Ver el ADR 0014, enmienda H84.
 */
const PARA_EN_LA_PISTA = icono(`
  <path d="M1.4 22.4 L7.8 2 h8.4 L22.6 22.4 Z" fill="none" stroke="currentColor" stroke-width="1.6"
        stroke-linejoin="round" />
  <path d="M12 3 v2.6 M12 20.6 v1.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
  <path transform="translate(4.6 5) scale(0.68)"
        d="M8 20 v-6 l-2.4-2.4 a1.4 1.4 0 0 1 2-2 L9.4 11.2 V4.6
           a1.3 1.3 0 0 1 2.6 0 v5 v-5.6 a1.3 1.3 0 0 1 2.6 0 V10
           v-4.4 a1.3 1.3 0 0 1 2.6 0 V14 a6 6 0 0 1-6 6 Z" />
`);

/**
 * **La goma que golpea al rodar**: la rueda reventada, la tira de goma suelta
 * —en el rojo oscuro de la tarjeta— que sube con cada vuelta y da por debajo
 * del ala. Es por qué es mejor parar en la pista que seguir rodando (AAIB,
 * *Bulletin* 12/2008, VP-CRC, p. 22). Ver el ADR 0014, enmienda H84.
 */
const GOMA_SUELTA = icono(`
  <path d="M9.6 1.6 H22.6 V4 H11 Z" />
  <path d="M1.6 22.4 H22.4" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.6" />
  <g class="senal__goma">
    <path class="senal__roja" d="M12 11.4 Q16.4 10.8 17.6 5 L20 6 Q19 13.4 13.4 14.6 Z" />
  </g>
  <circle cx="9" cy="15.4" r="6" />
  <ellipse cx="9" cy="20.9" rx="5.4" ry="1.2" />
  <circle class="senal__hueco" cx="9" cy="15.4" r="2.4" />
  <path d="M20.4 6.6 l1.8 1 M15.6 6 l-1.6 -0.6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
  <path d="M1.4 14 A8 8 0 0 1 5.4 8.2 M3.2 7.6 l2.6 0.2 l-0.6 2.6" fill="none" stroke="currentColor"
        stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
`);

/**
 * **El ave en el motor y hacia dónde tira**: el avión por detrás, con el motor
 * de ese lado en el rojo oscuro de la tarjeta, el fogonazo que se enciende y se
 * apaga, y la flecha hacia ese lado. Visto por detrás, que así la izquierda del
 * dibujo es la de quien vuela. Ver el ADR 0014, enmienda H77.
 */
const motorConAve = (lado: "izquierdo" | "derecho"): string =>
  icono(`
  <g${lado === "derecho" ? ' transform="matrix(-1 0 0 1 24 0)"' : ""}>
    <path d="M11.2 1.2 h1.6 l0.5 4.8 h-2.6 Z" />
    <circle cx="12" cy="8.6" r="3.4" />
    <path d="M0.6 10.4 L9.6 9.4 h4.8 L23.4 10.4 v1.3 L14 12 h-4 L0.6 11.7 Z" />
    <circle cx="18" cy="14.6" r="2.7" />
    <circle class="senal__hueco" cx="18" cy="14.6" r="1.3" />
    <path class="senal__fogonazo"
          d="M6 8.4 L7.4 11.6 L10.6 10.2 L9.2 13.4 L12.2 14.8 L9.2 16.2 L10.4 19.2 L7.4 17.8 L6 20.8 L4.6 17.8 L1.6 19.2 L2.8 16.2 L0.4 14.8 L2.8 13.4 L1.4 10.2 L4.6 11.6 Z" />
    <circle class="senal__roja" cx="6" cy="14.6" r="2.7" />
    <circle class="senal__hueco" cx="6" cy="14.6" r="1.2" />
    <path class="senal__tira" d="M21.6 20.6 H14.6 M17.2 18 L14.2 20.6 L17.2 23.2" fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
  </g>
`);

/**
 * **Un ave contra el parabrisas**: lo que se ve desde el asiento, los dos
 * cristales de delante con el montante en medio y, abajo, la visera maciza del
 * panel; en el de quien vuela, el de la izquierda, la raja en estrella desde el
 * golpe, sin rojo, y por el de la derecha, el ave que se va. No se dibuja lo que queda de
 * ella. La primera versión, con la visera curva y fina, parecía un libro
 * abierto. Ver el ADR 0014, enmienda H227.
 */
const PARABRISAS_CON_AVE = icono(`
  <path d="M2.2 17.4 L3.8 4.6 Q12 2.6 20.2 4.6 L21.8 17.4" fill="none" stroke="currentColor" stroke-width="1.7"
        stroke-linejoin="round" />
  <path d="M12 3.6 V17.4" fill="none" stroke="currentColor" stroke-width="2" />
  <path d="M0.6 17 H23.4 V22.8 H0.6 Z" />
  <circle cx="7.4" cy="10.6" r="1.1" />
  <path d="M7.4 10.6 L4.8 8.6 M7.4 10.6 L6.8 7.2 M7.4 10.6 L9.8 8.2 M7.4 10.6 L10.6 11.4 M7.4 10.6 L9.6 13.6
           M7.4 10.6 L6.4 14.2 M7.4 10.6 L4.2 12.6 M7.4 10.6 L4 10.2"
        fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" />
  <path d="M14.4 9.4 q1.6-2 3 0 q1.4-2 3 0 q-1.7-0.8-3 0.9 q-1.3-1.7-3-0.9 Z" />
`);

/**
 * **La palanca de ese motor**: las dos palancas de gases, y la de ese lado, en
 * el rojo oscuro de la tarjeta, que se va atrás —hacia abajo en el dibujo, que
 * es hacia quien vuela— o vuelve adelante hasta la mitad. La otra, quieta
 * arriba, en el contorno: esa no se toca. Ver el ADR 0014, enmienda H77.
 */
const palancaDeGases = (lado: "izquierda" | "derecha", haciaDonde: "atras" | "media"): string =>
  icono(`
  <g${lado === "derecha" ? ' transform="matrix(-1 0 0 1 24 0)"' : ""}>
    <path d="M6.2 2.6 V21.4 M17.8 2.6 V21.4" fill="none" stroke="currentColor" stroke-width="1.6"
          stroke-linecap="round" opacity="0.55" />
    <rect x="13.8" y="3.2" width="8" height="4.4" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.7" />
    <rect class="senal__roja senal__palanca senal__palanca--${haciaDonde}" x="2.2" y="3.2" width="8" height="4.4" rx="1.6" />
    ${
      haciaDonde === "atras"
        ? '<path d="M12 8.6 V18.2 M9.6 15.8 L12 18.6 L14.4 15.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />'
        : '<path d="M12 18.4 V10.6 M9.6 13 L12 10.2 L14.4 13 M9.8 8 H14.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />'
    }
  </g>
`);

/**
 * **Los bomberos del aeropuerto**: el camión, con su luz en el techo.
 *
 * Lo que se ve esperando junto a la pista cuando un avión vuelve con un motor
 * parado, o cuando ha frenado muy fuerte. No es una alarma: es lo que cambia
 * en tierra cuando se declara una emergencia, y se enseña así, quieto y
 * esperando.
 */
const BOMBEROS = icono(`
  <path d="M1.6 17.6 V10.4 a1 1 0 0 1 1-1 H14 V17.6 Z" />
  <path d="M14.8 17.6 V9.4 H18.6 l3.4 4 V17.6 Z" />
  <path class="senal__hueco" d="M16.2 10.8 H18 l2 2.4 H16.2 Z" />
  <path d="M3 7.6 H12.6" stroke="currentColor" stroke-width="1.3" fill="none" />
  <rect x="16" y="6.2" width="2.8" height="2" rx="0.6" />
  <circle cx="5.4" cy="18.6" r="2.3" />
  <circle cx="18" cy="18.6" r="2.3" />
  <circle class="senal__hueco" cx="5.4" cy="18.6" r="0.9" />
  <circle class="senal__hueco" cx="18" cy="18.6" r="0.9" />
`);

/** El ala: ya estás volando. */
const ALA = icono(`
  <path d="M2 13.4 L11 12.4 V5.4 a1 1 0 0 1 2 0 v7 l9 1 v2.2 l-9 1 v3.4 l2.4 1.4 v1.2
           l-4.4-1 l-4.4 1 v-1.2 L9 20 v-3.4 l-7-1 Z" />
`);

/** La senda de aproximación: bajar suave. */
const SENDA = icono(`
  <path d="M2 20 h20" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none" />
  <path d="M3.5 5 L19 17.5" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2.6"
        fill="none" stroke-linecap="round" />
  <path d="M6.4 3 L2.4 6.4 L7.4 7.6 Z" />
`);

/**
 * El punto de descenso: **el crucero que se acaba y la bajada que empieza**.
 *
 * Una raya a nivel, un círculo donde se dobla —el mismo del «T/D» de la
 * carta, que es el que se aprende— y la bajada con su punta, hasta un suelo
 * con su pista. Se entiende sin leer: aquí se empieza a bajar, poco a poco y
 * hasta allá. Ver `flight/ruta.ts`.
 */
const DESCENSO = icono(`
  <path d="M2 21.5 h20" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.45" />
  <path d="M15.5 21.5 h6" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none" />
  <path d="M2 6 H8.6 L18.4 16.4" stroke="currentColor" stroke-width="2.2"
        stroke-linecap="round" stroke-linejoin="round" fill="none" />
  <circle cx="8.6" cy="6" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6" />
  <path d="M20.6 18.8 L14.8 17.6 L19.2 13.4 Z" />
`);

/**
 * **Subir hasta la raya**: la subida con su punta, y arriba la raya a trazos
 * que es la altura de la ventanilla —la misma raya que se ve en la cinta—.
 * Se entiende sin leer: se sube hasta ahí y no más. Ver
 * `flight/siguiente-paso.ts`.
 */
const SUBIDA = icono(`
  <path d="M2 21.5 h20" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.45" />
  <path d="M3 19 L15 7.4" stroke="currentColor" stroke-width="2.2"
        stroke-linecap="round" fill="none" />
  <path d="M17.4 5 L11.6 6.2 L16.2 10.6 Z" />
  <path d="M5 3 H22" stroke="currentColor" stroke-width="2" stroke-dasharray="2.6 2.2"
        stroke-linecap="round" fill="none" />
`);

/**
 * **El crucero: la subida que se acaba**, que es el punto de descenso al
 * revés. La subida, el círculo donde se dobla —el «T/C» de la carta y de la
 * pantalla de navegación— y la raya a nivel que sigue. Arriba ya se está.
 */
const CRUCERO = icono(`
  <path d="M2 21.5 h20" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.45" />
  <path d="M2.6 18.4 L10.4 8 H22" stroke="currentColor" stroke-width="2.2"
        stroke-linecap="round" stroke-linejoin="round" fill="none" />
  <circle cx="10.4" cy="8" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6" />
`);

/**
 * **Nivelar bajando**: la bajada que se acaba a nivel sobre la raya a trazos
 * de la ventanilla, y por delante, la senda que viene a buscarla. Es lo que
 * se hace en la altura del punto de final: quedarse, y esperar.
 */
const NIVELAR = icono(`
  <path d="M2 3.4 L9.6 12.4 H17" stroke="currentColor" stroke-width="2.2"
        stroke-linecap="round" stroke-linejoin="round" fill="none" />
  <path d="M2 15.6 H22" stroke="currentColor" stroke-width="1.8" stroke-dasharray="2.6 2.2"
        stroke-linecap="round" fill="none" opacity="0.8" />
  <path d="M17 12.4 L22 20" stroke="currentColor" stroke-width="1.8" stroke-dasharray="2 2"
        stroke-linecap="round" fill="none" opacity="0.55" />
  <path d="M19.6 12.4 L15.6 9.6 V15.2 Z" />
`);

/**
 * **La cota de la pista**: una pista en su suelo, el mar debajo con sus
 * olas, y entre los dos la flecha de lo que hay de uno a otro. Es «la pista
 * está a esta altura del mar», que es lo que se resta del altímetro para
 * saber lo que queda por bajar. Ver `flight/siguiente-paso.ts`.
 */
const COTA = icono(`
  <path d="M5 9.6 L9 3.6 H15 L19 9.6 Z" />
  <path d="M12 11.4 V16.6" stroke="currentColor" stroke-width="1.6" fill="none" />
  <path d="M9.8 14.6 L12 17.4 L14.2 14.6 Z" />
  <path d="M2 19.6 q2.5 -2 5 0 t5 0 t5 0 t5 0" stroke="currentColor" stroke-width="1.8"
        stroke-linecap="round" fill="none" opacity="0.8" />
`);

/**
 * **La velocidad que toca**: la cinta de velocidad con sus marcas y la
 * muesca de la marca —rosa en la cinta— en medio, apuntando. Es «a esta
 * velocidad», sin decir si más deprisa o más despacio: eso lo dicen el gas o
 * la nariz cuando hay que tocarlos.
 */
const VELOCIDAD = icono(`
  <rect x="4" y="2.4" width="9.6" height="19.2" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.8" />
  <path d="M8.6 6 H13.6 M10.2 9 H13.6 M8.6 12 H13.6 M10.2 15 H13.6 M8.6 18 H13.6"
        stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.7" />
  <path d="M21.4 8.4 L14.8 12 L21.4 15.6 Z" />
`);

/**
 * Lo corregiste: **la senda, y un visto**.
 *
 * Es la de la senda con la línea entera en vez de a trazos y una marca de
 * visto encima: se dibuja igual porque se está hablando de lo mismo, y lo que
 * cambia es que ahora va bien.
 *
 * Hacía falta porque el juego solo sabía decir cuándo ibas mal: te avisaba de
 * que estabas alto, corregías, y **se callaba**. Callarse no es lo mismo que
 * decir que lo hiciste bien, y a los cuatro años la diferencia es todo. «Si
 * corrijo bien estaría bien una voz conciliadora que me indique que lo he
 * hecho bien.»
 */
const CORREGIDO = icono(`
  <path d="M2 20 h20" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none" />
  <path d="M3.5 5 L19 17.5" stroke="currentColor" stroke-width="2" fill="none"
        stroke-linecap="round" />
  <path d="M13 9.5 L15.6 12.1 L21 5.6" stroke="currentColor" stroke-width="2.8"
        fill="none" stroke-linecap="round" stroke-linejoin="round" />
`);

/**
 * Frenar: **el avión y la raya donde se para**.
 *
 * Era un disco con cuatro marcas alrededor, o sea un freno de disco visto de
 * frente. A quien lo probó le pareció otra cosa: «un icono como de una mirilla
 * de escopeta que a mí no me dice nada». Y es que un freno de disco es un
 * dibujo de mecánico, no de piloto — y desde luego no de alguien de cuatro
 * años.
 *
 * Ahora es lo que de verdad pasa: el avión llegando y una barra gorda delante
 * que dice hasta aquí. Es el mismo lenguaje que la mano de parar, pero para
 * cuando ya se está en el suelo rodando.
 */
const FRENO = icono(`
  <rect x="2.4" y="3.2" width="19.2" height="3" rx="1.5" />
  <path d="M2.6 16.6 L11.2 15.8 V9.6 a0.9 0.9 0 0 1 1.8 0 v6.2 l8.4 0.9 v2 l-8.4 0.9 v3
           l2.1 1.2 v1 L12 24 L6.9 24.2 v-1 l2.1-1.2 v-3 l-6.4-0.9 Z"
        transform="translate(0 -1.6)" />
  <path d="M9.4 9.4 L12 6.2 L14.6 9.4 Z" opacity="0.55" />
`);

/** Salir de la pista: la flecha que se va a un lado. */
/**
 * **Ya podés tocar**: el avión, con las ruedas justo encima de la pista.
 *
 * Es el reverso del aviso de terreno, y faltaba: «no me indica lo contrario,
 * que ya debo tomar tierra». Todo el vuelo diciéndote que vas bajo, y en el
 * único momento en el que ir bajo es exactamente lo que hay que hacer, nadie
 * dice nada.
 *
 * El dibujo se lee sin saber leer porque es lo que se ve por la ventanilla en
 * ese segundo: la raya del suelo debajo y el avión encima, apuntando a ella.
 */
const TOMA = icono(`
  <path d="M2 21 h20" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none" />
  <path d="M4.6 8.4 L19.4 12.4" stroke="currentColor" stroke-width="2.6"
        stroke-linecap="round" fill="none" />
  <path d="M11 5.6 L13.4 11 L10.2 13.4 Z" />
  <path d="M8.6 14.2 v2.6 M15 15.9 v2.6" stroke="currentColor" stroke-width="2"
        stroke-linecap="round" fill="none" />
`);

/**
 * El instructor, callado: una boca con una raya encima.
 *
 * Es el dibujo de «hoy no se me oye». Existe porque el aviso de que la voz no
 * funciona iba **escrito**, y eso es incumplir la regla de oro justo donde más
 * duele: el canal que se ha caído es el hablado y el aviso de que se ha caído
 * iba por el escrito. Quien no lee se quedaba sin las dos cosas.
 *
 * No sustituye a la voz —cuando el pack grabado esté, el instructor hablará y
 * esto no saldrá— sino que dice que hoy no la hay. Medido en un Chrome 139 de
 * Linux con speech-dispatcher activo y cientos de voces instaladas:
 * `speechSynthesis.getVoices()` devuelve cero. No es raro y no es nuestro.
 */
const SIN_VOZ = icono(`
  <path d="M12 3.2 a3.1 3.1 0 0 1 3.1 3.1 v5.2 a3.1 3.1 0 0 1-6.2 0 V6.3
           A3.1 3.1 0 0 1 12 3.2 Z" opacity="0.5" />
  <path d="M6.6 11 a5.4 5.4 0 0 0 10.8 0" stroke="currentColor"
        stroke-width="2" fill="none" stroke-linecap="round" />
  <path d="M12 16.4 V20 M9 20 h6" stroke="currentColor" stroke-width="2"
        fill="none" stroke-linecap="round" />
  <path d="M3.4 3.4 L20.6 20.6" stroke="currentColor" stroke-width="2.6"
        fill="none" stroke-linecap="round" />
`);

const SALIDA = icono(`
  <path d="M2 6 h20 v3.2 H2 Z" opacity="0.45" />
  <path d="M6 9.2 q0 6 5 8" stroke="currentColor" stroke-width="3" fill="none"
        stroke-linecap="round" />
  <path d="M9.4 21.4 L16 19 L11.6 14.6 Z" />
`);

/**
 * El señor de los bastones, dibujado en la tarjeta.
 *
 * Existe porque el de verdad **no se ve**. Está ahí, con sus gestos y su
 * lateralidad medida al grado, a catorce metros por delante del morro — y
 * desde la cámara de persecución es una figura de metro ochenta a cuarenta
 * metros: unos cuarenta y cinco píxeles, medio tapados por el ala. «Señor de
 * los bastones, ¿qué señor?»
 *
 * Así que el gesto se repite en la tarjeta, que es donde el juego ya pone lo
 * que hay que hacer ahora. Y se dibuja **lo que ve quien pilota**: el señalero
 * mira al avión, así que su derecha es la izquierda de la cabina, y en la
 * tarjeta el bastón extendido sale del lado hacia el que hay que girar. Lo que
 * está en el cristal y lo que está en la tarjeta son el mismo dibujo.
 */
const senalero = (brazos: string): string =>
  icono(`
    <circle cx="12" cy="4.4" r="2.1" />
    <path d="M10.7 7 h2.6 v7.6 h-2.6 Z" />
    <path d="M11 14.6 L9.6 21.8 M13 14.6 L14.4 21.8"
          stroke="currentColor" stroke-width="1.7" fill="none"
          stroke-linecap="round" />
    ${brazos}
  `);

/** Los dos brazos, del hombro a la punta del bastón. */
const brazos = (ix: number, iy: number, dx: number, dy: number): string => `
  <path d="M10.9 8.2 L${ix} ${iy} M13.1 8.2 L${dx} ${dy}"
        stroke="currentColor" stroke-width="2.4" fill="none"
        stroke-linecap="round" />
`;

/** Vení: los dos bastones arriba, en uve. */
const SENALERO_ADELANTE = senalero(brazos(7.4, 2.4, 16.6, 2.4));
/** Alto: los dos bastones cruzados en aspa sobre la cabeza. Es **el** gesto. */
const SENALERO_ALTO = senalero(brazos(16.1, 1.6, 7.9, 1.6));
/** Girá a tu izquierda: el bastón clavado sale por la izquierda de la cabina. */
const SENALERO_IZQUIERDA = senalero(brazos(2.2, 8.6, 16.6, 2.4));
const SENALERO_DERECHA = senalero(brazos(7.4, 2.4, 21.8, 8.6));
/** Más despacio: los dos brazos abiertos y bajos. */
const SENALERO_DESPACIO = senalero(brazos(4.2, 14.6, 19.8, 14.6));
/**
 * Frenos de estacionamiento: una mano en alto por delante, con el puño
 * cerrado; la otra abajo. Es la seña del Anexo 2, no el aspa abajo que había.
 */
const SENALERO_FRENOS = senalero(`
  ${brazos(8.4, 3.4, 14.6, 14.4)}
  <circle cx="8.4" cy="3.4" r="1.4" />
`);
/**
 * Calzos puestos: los dos brazos arriba y los bastones juntándose por encima
 * de la cabeza hasta tocarse.
 */
const SENALERO_CALZOS = senalero(`
  <path d="M10.9 8.2 L8.2 3.2 L11.4 0.7 M13.1 8.2 L15.8 3.2 L12.6 0.7"
        stroke="currentColor" stroke-width="2.4" fill="none"
        stroke-linecap="round" stroke-linejoin="round" />
`);
/**
 * Cortar motores: el bastón pasando por delante del cuello, de un hombro al
 * otro; el otro brazo, abajo.
 */
const SENALERO_CORTAR = senalero(`
  <path d="M13.1 8.2 L17 6.9 L7.2 6.9 M10.9 8.2 L9.6 14.4"
        stroke="currentColor" stroke-width="2.4" fill="none"
        stroke-linecap="round" stroke-linejoin="round" />
`);

/**
 * Marcha atrás (H166, Anexo 2, seña 13): los dos brazos por delante, a la altura de la cintura, y la vuelta que dan
 * hacia delante, hacia el avión. Es la que guía un power-back.
 */
const SENALERO_ATRAS = senalero(`
  ${brazos(8.6, 12.6, 15.4, 12.6)}
  <circle cx="8.6" cy="12.6" r="1.2" />
  <circle cx="15.4" cy="12.6" r="1.2" />
  <path d="M7.6 9.2 A3.4 3.4 0 1 0 10.2 15.6 M16.4 9.2 A3.4 3.4 0 1 1 13.8 15.6"
        stroke="currentColor" stroke-width="1.2" fill="none" stroke-linecap="round" />
  <path d="M9.4 14.6 L11.4 16.2 L9.2 16.9 Z M14.6 14.6 L12.6 16.2 L14.8 16.9 Z" />
`);

/**
 * El PAPI, dibujado: cuatro luces y qué hacer con ellas.
 *
 * Es el instrumento más bonito que tiene la aviación y hasta hoy estaba en el
 * mundo sin que nadie lo explicara: cuatro bolitas al lado de la pista que
 * cambiaban de color y nadie decía por qué. La tarjeta lo dice como se dice a
 * un piloto: **enseñando las luces que estás viendo** y una flecha con lo que
 * hay que hacer.
 *
 * Las blancas van llenas y las rojas oscuras con su filo, así que la tarjeta
 * se lee igual sin distinguir el rojo del verde — que es medio hombre de cada
 * doce. En el mundo las luces son rojas y blancas de verdad, como manda; aquí
 * lo que hay que entender es **cuántas de cada** y hacia dónde.
 *
 * **Y en su orden**, que es el que se ve desde la final con el PAPI a la
 * izquierda de la pista: las blancas por fuera y las rojas junto a la pista,
 * a la derecha. Bajando, la primera que se pone roja es la de junto a la
 * pista, que es la reglada más alta (OACI, Doc 9157, parte 4, 8.3.5). Estaba
 * al revés, con las rojas por fuera. Ver `angulosDelPapi` en
 * `world/aproximacion.ts`.
 *
 * El APAPI, el PAPI corto de los campos chicos, con sus dos luces: `unidades`
 * dos, y la senda es una de cada.
 */
const papi = (blancas: number, unidades: 2 | 4 = 4): string => {
  // Las dos del APAPI, con la misma separación y centradas en el hueco.
  const desde = unidades === 4 ? 3.4 : 3.4 + 5.7;
  const luces = Array.from({ length: unidades }, (_, i) => i)
    .map(
      (i) =>
        `<circle cx="${(desde + i * 5.7).toFixed(1)}" cy="7.5" r="2.5"${
          i >= blancas ? ' class="senal__roja"' : ""
        } />`,
    )
    .join("");
  // La flecha dice qué hacer: subir si sobran rojas, bajar si sobran blancas.
  // Con la mitad de cada no hay nada que hacer, y entonces lo que sale es el visto.
  const mitad = unidades / 2;
  const gesto =
    blancas > mitad
      ? '<path d="M12 22 L7 15 h3.4 v-2.4 h3.2 V15 H17 Z" />'
      : blancas < mitad
        ? '<path d="M12 12.4 L17 19.4 h-3.4 v2.4 h-3.2 v-2.4 H7 Z" />'
        : '<path d="M6.2 17.2 l1.9-1.9 2.5 2.5 5.3-5.3 1.9 1.9-7.2 7.2 Z" />';
  return icono(`${luces}${gesto}`);
};

/**
 * El circuito de tráfico: la misma figura siempre, con un tramo encendido.
 *
 * Son cuatro dibujos y en realidad son uno: la vuelta entera dibujada floja
 * —la pista en medio y el rectángulo alrededor— y encima, en grueso y con su
 * punta de flecha, **el tramo que tocás ahora**. Así el que juega no aprende
 * cuatro señales sueltas: aprende una figura, y ve dónde está dentro de ella.
 *
 * Y la vuelta va por la izquierda, como en el mundo entero: mirando el dibujo
 * de frente, se sube por el eje, se gira al lado de la mano izquierda y se
 * baja por fuera. Ver `world/circuito.ts`. Donde el campo lo publica por la
 * derecha, el mismo dibujo en espejo: ver `circuito-derecha-*`.
 */
const TRAZO: Record<string, string> = {
  subida: "M15.5 18 V4",
  cruzado: "M15.5 4 H7.5",
  encola: "M7.5 4 V20",
  base: "M7.5 20 H15.5",
};

const PUNTA: Record<string, string> = {
  subida: "M15.5 2.2 L13.4 5.2 H17.6 Z",
  cruzado: "M5.5 4 L8.5 1.9 V6.1 Z",
  encola: "M7.5 21.8 L5.4 18.8 H9.6 Z",
  base: "M17.6 20 L14.6 17.9 V22.1 Z",
};

const circuito = (tramo: string, derecha = false): string =>
  icono(`<g${derecha ? ' transform="matrix(-1 0 0 1 24 0)"' : ""}>
  <path d="M15.5 19 V4 H7.5 V20 H15.5" fill="none" stroke="currentColor"
        stroke-width="1.3" stroke-linejoin="round" opacity="0.3" />
  <rect x="14.4" y="7" width="2.2" height="11" rx="1.1" opacity="0.5" />
  <path d="${TRAZO[tramo]}" fill="none" stroke="currentColor" stroke-width="2.4"
        stroke-linecap="round" />
  <path d="${PUNTA[tramo]}" />
</g>`);

/**
 * Una estrella de cuatro puntas, como se dibuja una estrella que brilla: el
 * punto solo no se lee como estrella, y la de cinco puntas es la de las
 * banderas, no la del cielo.
 */
const estrella = (cx: number, cy: number, r: number): string => {
  const e = r * 0.32;
  const p = (x: number, y: number) => `${+(cx + x).toFixed(2)} ${+(cy + y).toFixed(2)}`;
  return `<path d="M${p(0, -r)} L${p(e, -e)} L${p(r, 0)} L${p(e, e)} L${p(0, r)} L${p(-e, e)} L${p(-r, 0)} L${p(-e, -e)} Z" />`;
};

/**
 * Lo que se ve por la ventanilla: la cosa, y por qué lado mirar.
 *
 * Catorce tarjetas que son dos ideas: **qué es** —una montaña, una isla, un
 * pueblo, en Canarias un barco u otro avión, y de noche la Cruz del Sur o la
 * Polar— y **hacia dónde girar la cabeza**. La flecha va al borde que
 * corresponde y el dibujo va corrido al otro lado, como quien se aparta para
 * dejar mirar.
 *
 * Funciona sin una palabra, que es lo que hace falta: quien tiene cuatro años
 * ve una flecha a la izquierda y un volcán, y mira a la izquierda. El nombre
 * —que sí es el dato de verdad, y sale de OpenStreetMap— lo dice la voz, y a
 * partir del segundo peldaño también se escribe. Ver `world/hitos.ts`.
 */
const FIGURA: Record<string, string> = {
  // La montaña: dos crestas y la de atrás asomando, que es como se dibuja una
  // cordillera desde que se dibujan cordilleras.
  montana: `<path d="M2 20 L8 9 L12 15 L15.5 10 L22 20 Z" />
            <path class="senal__hueco" d="M6.2 12.6 L8 9.8 L9.8 12.6 Z" />`,
  // La isla: tierra con su playa y el mar por debajo en dos rayas.
  isla: `<path d="M4 15 q3-4 8-4 q5 0 8 4 Z" />
         <path d="M2 18.4 h7 M12 18.4 h10 M2 21.4 h4 M9 21.4 h13"
               stroke="currentColor" stroke-width="1.5" fill="none"
               stroke-linecap="round" opacity="0.65" />`,
  // El pueblo: tres bloques de distinto alto, que es la silueta de cualquiera
  // visto desde el aire.
  ciudad: `<rect x="3" y="13" width="5" height="8" rx="0.6" />
           <rect x="9.5" y="8" width="5" height="13" rx="0.6" />
           <rect x="16" y="11" width="5" height="10" rx="0.6" />
           <rect class="senal__hueco" x="11" y="10.4" width="2" height="2" />`,
  /*
   * El agua —un río, un lago, una represa—: tres olas una encima de otra,
   * que es como se dibuja el agua en los mapas de cualquier escuela. Sin
   * orilla: desde el avión un río es una cinta, y la cinta es la ola.
   */
  agua: `<path d="M2 8.5 q2.5-2.4 5 0 t5 0 t5 0 t5 0 M2 13.5 q2.5-2.4 5 0 t5 0 t5 0 t5 0 M2 18.5 q2.5-2.4 5 0 t5 0 t5 0 t5 0"
               stroke="currentColor" stroke-width="2" fill="none"
               stroke-linecap="round" />`,
  // El bosque: dos árboles de copa redonda, uno delante de otro, con su tronco.
  bosque: `<circle cx="8.5" cy="10" r="5.2" />
           <circle cx="15.8" cy="11.6" r="4.4" />
           <rect x="7.6" y="14" width="1.8" height="7" rx="0.5" />
           <rect x="15" y="15" width="1.6" height="6" rx="0.5" />`,
  // El barco: casco, el bloque de pasaje con sus ventanas, la chimenea y el
  // mar debajo. Es el dibujo de barco de cualquier cuaderno.
  barco: `<path d="M2.5 15.5 H21.5 L19 20 H5.5 Z" />
          <rect x="7" y="11" width="10" height="4" rx="0.5" />
          <rect x="13.5" y="8" width="2.4" height="3" />
          <path class="senal__hueco" d="M8.6 12.4 h1.6 v1.2 h-1.6 Z M11.2 12.4 h1.6 v1.2 h-1.6 Z M13.8 12.4 h1.6 v1.2 h-1.6 Z" />
          <path d="M2 22 h6 M11 22 h11" stroke="currentColor" stroke-width="1.4"
                fill="none" stroke-linecap="round" opacity="0.65" />`,
  // El otro avión, visto desde abajo: el mismo avión de la señal del piloto
  // automático, que ya es el avión de este juego.
  avion: `<path d="M12 5 13.4 11 21 12.6v1.6l-7.6-1.2L12 20l-1.4-6.2L3 14.2v-1.6L10.6 11Z" />`,
  /*
   * **La Cruz del Sur**, como se ve de pie mirando al sur: Gácrux arriba, Ácrux
   * abajo y la más brillante, Mimosa a la izquierda, δ a la derecha y la
   * pequeña ε entre las dos de abajo. Con el palo y el travesaño apenas
   * marcados: lo que se reconoce son las cuatro, no las rayas.
   */
  "cruz-del-sur": `
  <path d="M12 12.4 V18.6 M8.2 14.9 H16.8" stroke="currentColor" stroke-width="0.8"
        stroke-dasharray="1 1.2" fill="none" opacity="0.45" />
  ${estrella(12, 9.2, 3)}
  ${estrella(12.6, 21.8, 3.2)}
  ${estrella(5, 15.2, 3)}
  ${estrella(19.2, 14.2, 2.3)}
  <circle cx="16.6" cy="18.8" r="1.1" />`,
  /*
   * **La Polar**, con las dos de la Osa Mayor que apuntan a ella: la forma de
   * encontrarla que se enseña en cualquier sitio donde se ve. La línea de las
   * dos punteras, alargada, llega a la Polar.
   */
  polar: `
  <path d="M8.8 15.2 L11 12.6" stroke="currentColor" stroke-width="0.9"
        stroke-dasharray="1 1.1" fill="none" opacity="0.55" />
  ${estrella(13, 11, 3.6)}
  ${estrella(7.2, 17.4, 2.3)}
  ${estrella(3.6, 22, 2)}`,
};

/*
 * **Lo que se ve de otro avión de noche**: su silueta apenas, y sus luces en
 * su sitio sobre un trozo de cielo oscuro —sobre el barro de la tarjeta, el
 * rojo y el verde no se distinguen—. Es la lección entera en un dibujo:
 *
 * - **De frente**: la verde a la izquierda y la roja a la derecha —son las
 *   suyas, al revés de como las verías desde dentro— y los dos focos.
 * - **Alejándose**: más pequeño, de espaldas, y solo la blanca de la cola.
 * - **Cruzando**: de perfil, con la luz del lado que enseña y la flecha hacia
 *   donde va. La roja, hacia tu izquierda; la verde, hacia tu derecha.
 *
 * Y no solo por el color, que hay quien no distingue el rojo del verde: cada
 * luz está en su lado del dibujo, y la flecha dice hacia dónde.
 */
const NOCHE = `<rect class="senal__noche" x="0.5" y="0.5" width="23" height="23" rx="3.5" />`;
/** Un avión de línea de perfil y nivelado, el morro a la izquierda. */
const PERFIL_NIVELADO = "M2 12.8 Q2.4 10.6 5.2 10.4 H16.2 L19.8 5.6 H22 L21.2 10.4 Q22.4 10.9 22.4 12.3 Q21.9 14 19.3 14.1 H5.2 Q2.6 14 2 12.8 Z";
const PERFIL = `<path class="senal__silueta" d="${PERFIL_NIVELADO}" />`;
const cruzando = (luz: "roja" | "verde", derecha: boolean): string =>
  icono(`${NOCHE}<g${derecha ? ' transform="matrix(-1 0 0 1 24 0)"' : ""}>
    ${PERFIL}
    <circle class="senal__luz-${luz}" cx="11.8" cy="13.6" r="2.2" />
    <path d="M3 19.4 L7 16.8 V18.5 H20.5 V20.3 H7 V22 Z" />
  </g>`);

/** El avión de frente, de noche, con los faros de aterrizaje encendidos o apagados. Ver `faros` más abajo. */
const faros = (encendidos: boolean): string => icono(`${NOCHE}
  <g class="senal__silueta">
    <rect x="1.5" y="12.3" width="21" height="1.8" rx="0.9" />
    <circle cx="12" cy="13.2" r="3.2" />
    <rect x="11.2" y="6" width="1.6" height="5.5" rx="0.6" />
  </g>
  <circle class="senal__luz-verde" cx="2.4" cy="13.2" r="1.5" />
  <circle class="senal__luz-roja" cx="21.6" cy="13.2" r="1.5" />
  ${
    encendidos
      ? [-1, 1]
          .map((k) => {
            // Los rayos, hacia fuera: los de dentro se cruzaban encima del morro.
            const x = 12 + k * 4.8;
            return `<circle class="senal__luz-blanca" cx="${x}" cy="13.4" r="2.7" />
  <path d="M${x} 9.4 v-3 M${x} 17.4 v3 M${x + k * 2.7} 10.5 l${k * 2} -2 M${x + k * 2.7} 16.3 l${k * 2} 2"
        fill="none" stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" />`;
          })
          .join("")
      : [7.2, 16.8]
          .map((x) => `<circle cx="${x}" cy="13.4" r="1.9" fill="#1b2430" stroke="currentColor" stroke-width="1" />`)
          .join("")
  }`);

/**
 * **La aguja del ADF**, la de «Seguí la aguja» (#51): la esfera con sus
 * cuatro marcas y la aguja hacia la radio. En un ADF de esfera fija arriba es
 * el morro, así que la aguja arriba es «la radio está delante», y torcida a un
 * lado, «la radio está a ese lado»: la aguja quieta a un lado es como se vuela
 * con viento de costado. Ver `flight/seguir-la-aguja.ts`.
 */
const agujaDelAdf = (grados: number): string =>
  icono(`
  <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.6" />
  <path d="M12 2 v2.4 M22 12 h-2.4 M12 22 v-2.4 M2 12 h2.4" fill="none"
        stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
  <path transform="rotate(${grados} 12 12)" d="M12 4.4 L15 9.2 H12.9 V19 H11.1 V9.2 H9 Z" />
`);

/**
 * **El CDI del VOR**, el de «¿En qué radial estoy?» (#51): la rosa, la flecha
 * del curso con su cola, la barra entre los dos puntos de cada lado y el
 * triángulo del TO/FROM, hacia la punta si el curso lleva a la radio y hacia
 * la cola si se aleja. Es lo que pinta el HSI de la cabina (`ui/radio-en-la-rosa.ts`):
 * quien lo ve en la tarjeta lo reconoce en el cuadro. `barra`, lo que se
 * aparta del centro, en unidades del dibujo: siete es a tope, y positiva a
 * la derecha, como la desviación de `leerNav`. Ver `flight/en-que-radial-estoy.ts`.
 *
 * `hacia`, hacia dónde se mueve la barra, con una flecha pequeña debajo de
 * ella: la misma barra a medio camino es «viene hacia el centro» o «se pasó y
 * se va», y sin leer eso solo lo dice hacia dónde apunta. Ver `dibujoDelCdi`.
 */
const cdiDelVor = (barra: number, toFrom: "TO" | "FROM", hacia: -1 | 0 | 1 = 0): string =>
  icono(`
  <circle cx="12" cy="12" r="10.4" fill="none" stroke="currentColor" stroke-width="1.4" />
  <path d="M12 2.6 L14.6 6.6 H13 V8 H11 V6.6 H9.4 Z M11 16 H13 V21.2 H11 Z" />
  <path d="M${11 + barra} 8.8 H${13 + barra} V15.2 H${11 + barra} Z" />
  <circle cx="5" cy="12" r="1" /><circle cx="8.5" cy="12" r="1" />
  <circle cx="15.5" cy="12" r="1" /><circle cx="19" cy="12" r="1" />
  <path d="${toFrom === "TO" ? "M17.2 7.6 L19.6 10.4 H14.8 Z" : "M17.2 16.4 L19.6 13.6 H14.8 Z"}" />
  ${hacia ? `<path d="M${12 + barra + hacia * 1.6} 18.6 L${12 + barra - hacia} 17 V20.2 Z" />` : ""}
`);

/**
 * **El indicador del ILS**, el de «Aterrizar con las agujas» (#51): la esfera
 * con las dos escalas de puntos, la de lado a lado del localizador y la de
 * arriba abajo de la senda, y sus dos agujas; con las dos en el centro, en
 * cruz, se va por la línea que acaba en la pista. `loc`, lo que se aparta la
 * del localizador, en unidades del dibujo —siete es a tope, positiva a la
 * derecha, como la desviación de `leerNav`—; `senda`, la de la senda, con el
 * mismo tope y **positiva hacia arriba**: la senda por encima, que es venir
 * bajo. Sin flecha de curso ni TO/FROM, que un localizador no tiene: es el
 * indicador de una avioneta, y en el HSI de la cabina son las mismas dos
 * agujas (`ui/radio-en-la-rosa.ts`). `hacia`, hacia dónde se mueve la del
 * localizador, como en `cdiDelVor`. Ver `flight/ils-con-agujas.ts`.
 */
const cdiDelIls = (loc: number, senda: number, hacia: -1 | 0 | 1 = 0): string =>
  icono(`
  <circle cx="12" cy="12" r="10.4" fill="none" stroke="currentColor" stroke-width="1.4" />
  <circle cx="5" cy="12" r="1" /><circle cx="8.5" cy="12" r="1" />
  <circle cx="15.5" cy="12" r="1" /><circle cx="19" cy="12" r="1" />
  <circle cx="12" cy="5" r="1" /><circle cx="12" cy="8.5" r="1" />
  <circle cx="12" cy="15.5" r="1" /><circle cx="12" cy="19" r="1" />
  <circle cx="12" cy="12" r="1.9" fill="none" stroke="currentColor" stroke-width="1" />
  <path d="M${11.1 + loc} 4 H${12.9 + loc} V20 H${11.1 + loc} Z" />
  <path d="M4 ${11.1 - senda} H20 V${12.9 - senda} H4 Z" />
  ${hacia ? `<path d="M${12 + loc + hacia * 1.6} 21.6 L${12 + loc - hacia} 20 V23.2 Z" />` : ""}
`);

/**
 * **Dos radiales que se cortan**, el de «Dos radiales que se cortan» (#51):
 * las dos radios abajo, un hexágono cada una como el VOR de la carta, una
 * raya saliendo de cada una y, donde se cortan, el aro del fijo con el
 * avión dentro. Es lo que queda en el plano al leer las dos. Ver
 * `flight/dos-radiales.ts`.
 */
const CRUCE_DE_RADIALES = icono(`
  <path d="M4.6 19.2 L16.2 3.6 M19.4 19.2 L7.8 3.6" fill="none" stroke="currentColor" stroke-width="1.5"
        stroke-linecap="round" />
  <path d="M4.6 16.6 l2.2 1.3 v2.6 l-2.2 1.3 l-2.2 -1.3 v-2.6 Z M19.4 16.6 l2.2 1.3 v2.6 l-2.2 1.3 l-2.2 -1.3 v-2.6 Z" />
  <circle cx="12" cy="9.3" r="3.6" fill="none" stroke="currentColor" stroke-width="1.5" />
  <circle cx="12" cy="9.3" r="1.3" />
`);

/**
 * **«Apuntá al viento»**, desde arriba: el sitio arriba —un puente, la
 * calzada con sus dos pilas—, la recta a rayas hasta él, el viento con dos
 * flechas que entran por un lado y el camino de verdad, la raya llena, con el
 * avión al final. Sin corregir, el camino se va de costado hacia donde empuja
 * el viento aunque el morro apunte arriba; corrigiendo, el camino va por la
 * recta y el morro, un poco al viento. `lado`: hacia dónde empuja, 1 a la
 * derecha. Ver `flight/deriva.ts`.
 */
function deriva(lado: 1 | -1 | 0, corregida: boolean): string {
  const k = lado === 0 ? 1 : lado;
  const avion = (x: number, y: number, giro: number): string =>
    `<g transform="translate(${x} ${y}) rotate(${giro}) scale(0.5) translate(-12 -12)">${FIGURA["avion"] ?? ""}</g>`;
  // El viento entra por el lado contrario al que empuja: dos flechas cortas.
  const x0 = 12 - k * 10.4;
  const viento =
    lado === 0
      ? ""
      : `<path d="M${x0} 10.4 h${k * 3.8} M${x0 + k * 3.8} 10.4 l${-k * 1.4} -1.3 M${x0 + k * 3.8} 10.4 l${-k * 1.4} 1.3
                 M${x0} 15.6 h${k * 3.8} M${x0 + k * 3.8} 15.6 l${-k * 1.4} -1.3 M${x0 + k * 3.8} 15.6 l${-k * 1.4} 1.3"
               fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />`;
  const recto = lado === 0 || corregida;
  const camino = recto
    ? `<path d="M12 22.6 V14.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />`
    : `<path d="M12 22.6 Q12.8 17.4 ${12 + k * 4.6} 12.6" fill="none" stroke="currentColor" stroke-width="1.8"
             stroke-linecap="round" />`;
  const delante = recto ? avion(12, 11.4, corregida ? -k * 16 : 0) : avion(12 + k * 4.6, 10, 0);
  return icono(`
  <path d="M8 3.6 h8 M9.4 3.6 v2.2 M14.6 3.6 v2.2" fill="none" stroke="currentColor" stroke-width="1.6"
        stroke-linecap="round" />
  <path d="M12 22.6 V7" fill="none" stroke="currentColor" stroke-width="0.9" stroke-dasharray="1.6 1.4" />
  ${viento}
  ${camino}
  ${delante}
`);
}

/**
 * **La final con viento cruzado** (#92, H32a), las dos técnicas como se ven
 * desde fuera, que es como se distinguen. `lado`: de dónde viene el viento,
 * −1 de la izquierda. Ver `flight/final-con-viento-cruzado.ts`.
 *
 * El **cangrejo**, desde arriba: la pista de abajo arriba con su raya, el
 * viento entrando por su lado con dos flechas y el avión **encima de la raya
 * y torcido**, con el morro hacia el viento. Enderezado, el mismo avión con el
 * morro en la pista.
 */
function cangrejo(lado: 1 | -1, enderezado: boolean): string {
  const viento = vientoDeCostado(lado, 4.4, 8.8);
  const giro = enderezado ? 0 : lado * 18;
  /*
   * El avión desde arriba, de palos como el de la rosa pero lleno: fuselaje,
   * alas rectas y cola, simétrico, que es lo que deja ver que va torcido.
   */
  return icono(`
  <path d="M8.4 23 L10.2 1 h3.6 L15.6 23 Z" opacity="0.3" />
  <path d="M12 21.6 V18.8 M12 16 V13.2 M12 10.4 V7.6 M12 4.8 V2.4" fill="none" stroke="currentColor"
        stroke-width="0.9" stroke-linecap="round" opacity="0.75" />
  ${viento}
  <g transform="rotate(${giro} 12 12.4) translate(12 12.4) scale(0.74) translate(-12 -12.4)" fill="none"
     stroke="currentColor" stroke-linecap="round">
    <path d="M12 6.2 V18.6" stroke-width="2.8" />
    <path d="M5.4 11.2 H18.6" stroke-width="2.5" />
    <path d="M9.4 17.4 H14.6" stroke-width="2" />
  </g>
`);
}

/**
 * El **ala baja**, desde detrás, como se ve llegar un avión por la final: la
 * pista que se va hacia el horizonte, el viento por su lado, y el avión
 * **derecho sobre la raya e inclinado**, con el ala del viento abajo y su
 * rueda más cerca del suelo, que es la que toca primero.
 */
function alaBaja(lado: 1 | -1): string {
  const viento = vientoDeCostado(lado, 2.6, 6.4);
  // Baja el ala del viento: con el viento de la izquierda, el ala izquierda, que es girar a la izquierda.
  const giro = lado * 13;
  return icono(`
  <path d="M3 23 L10.4 13.6 h3.2 L21 23 Z" opacity="0.3" />
  <path d="M12 22.6 V20.4 M12 18.4 V16.8 M12 15.4 V14.4" fill="none" stroke="currentColor" stroke-width="0.9"
        stroke-linecap="round" opacity="0.75" />
  ${viento}
  <g transform="rotate(${giro} 12 9.4)">
    <path d="M3.6 9.4 H20.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
    <path d="M12 7.2 V3 M9.4 6.6 H14.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    <circle cx="12" cy="9.4" r="2.3" />
    <path d="M9.6 11.2 V13 M14.4 11.2 V13" fill="none" stroke="currentColor" stroke-width="1.1" />
    <circle cx="9.6" cy="13.6" r="0.9" />
    <circle cx="14.4" cy="13.6" r="0.9" />
  </g>
`);
}

/** El viento de costado, dos flechas cortas que entran por `lado`, a las alturas `y1` e `y2`. */
function vientoDeCostado(lado: 1 | -1, y1: number, y2: number): string {
  // El viento entra por su lado y va hacia el otro.
  const k = -lado;
  const x0 = 12 - k * 10.6;
  const flecha = (y: number): string =>
    `M${x0} ${y} h${k * 3.6} M${x0 + k * 3.6} ${y} l${-k * 1.4} -1.3 M${x0 + k * 3.6} ${y} l${-k * 1.4} 1.3`;
  return `<path d="${flecha(y1)} ${flecha(y2)}" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />`;
}

/**
 * **«Rumbo de noche»**: el río con el sol que se pone, la rosa con su marca
 * de noche y el río que sigue entre las luces. La rosa es la de la cabina
 * —la del direccional, el HSI y el cuadro—, con la marca de rumbo en
 * magenta, que es «lo que quiero» en todas las pantallas del juego, y el
 * avión en el centro, que es «lo que tengo». Ver `flight/rumbo-de-noche.ts`.
 */
const avionDeRumbo = (giro: number, escala = 0.62): string =>
  `<g transform="translate(12 13) rotate(${giro}) scale(${escala}) translate(-12 -12)">${FIGURA["avion"] ?? ""}</g>`;
/**
 * **El avioncito del direccional**, el de palos —fuselaje, alas y cola— que
 * lleva la rosa de la cabina en el centro (`dg__avion` en `SixPack`): la
 * figura del avión desde arriba, en la rosa, se leía como la estrella de una
 * brújula. Girado `giro` grados.
 */
const avioncitoDeLaRosa = (giro: number): string =>
  `<path transform="rotate(${giro} 12 13)" d="M12 7.6 V18 M8 12.2 H16 M10.2 17 H13.8" fill="none" stroke="currentColor"
         stroke-width="1.7" stroke-linecap="round" />`;

/** El río desde arriba, hacia el horizonte, y el sol medio hundido en él. */
const RUMBO_RIO = icono(`
  <path d="M1 7.4 H23" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" />
  <path d="M15.2 7.4 a3.2 3.2 0 0 1 6.4 0 Z" />
  <path d="M8.4 23 Q6.4 18.6 10.6 15.4 T12.6 7.6 h1.4 Q15 11.6 13 14.2 T11.8 23 Z" opacity="0.55" />
  <g transform="translate(10.6 15.6) scale(0.42) translate(-12 -12)">${FIGURA["avion"] ?? ""}</g>
`);

/**
 * La rosa de noche, con la marca arriba y el avión girado `giro` grados de
 * ella: cero, en la marca; con giro, ámbar y la flecha que lo trae de vuelta.
 */
function rosaDeNoche(giro: number): string {
  const vuelve =
    giro === 0
      ? ""
      : `<path d="M${12 + Math.sign(giro) * 6.2} 6.2 Q${12 + Math.sign(giro) * 2.6} 3.2 12.8 4.4" fill="none"
               stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
         <path d="M${12 + Math.sign(giro) * 1.2} 3.2 l${-Math.sign(giro) * 1.9} 1.4 l${Math.sign(giro) * 1.9} 1.4 Z" />`;
  return icono(`${NOCHE}
  <g class="senal__en-la-noche${giro === 0 ? "" : " senal__se-va"}">
    <circle cx="12" cy="13" r="8.2" fill="none" stroke="currentColor" stroke-width="1.1" />
    <path d="M12 5.4 v1.8 M19.6 13 h-1.8 M12 20.6 v-1.8 M4.4 13 h1.8" fill="none" stroke="currentColor" stroke-width="1" />
    ${avioncitoDeLaRosa(giro)}
    ${vuelve}
  </g>
  <path class="senal__marca" d="M10.4 2.4 h3.2 v2.4 l-1.6 1.4 l-1.6 -1.4 Z" />`);
}

/** Llegar: el río oscuro entre la orilla con luces y la que no las tiene. */
const RUMBO_LLEGASTE = icono(`${NOCHE}
  <path d="M3 23 L14 1 h5 L8 23 Z" fill="#1d2a40" />
  <g class="senal__luz-blanca">
    <circle cx="11.6" cy="20" r="0.8" /><circle cx="14" cy="17.4" r="0.7" /><circle cx="13.2" cy="21.6" r="0.6" />
    <circle cx="16.2" cy="13.8" r="0.8" /><circle cx="18.4" cy="11.4" r="0.6" /><circle cx="17.2" cy="16.2" r="0.6" />
    <circle cx="19.6" cy="7.4" r="0.8" /><circle cx="21.2" cy="10" r="0.6" /><circle cx="20.4" cy="4.4" r="0.6" />
  </g>
  <g class="senal__en-la-noche">${avionDeRumbo(26, 0.5)}</g>`);

/**
 * **«El altímetro miente»**, de perfil: el cerro a la izquierda y el avión
 * yendo hacia él. Con la ventanilla de donde se viene, el avión de la aguja
 * —la silueta clara, arriba— no es el de verdad, que va más abajo y en ámbar,
 * con la cota entre los dos: **el suelo está más cerca de lo que dice la
 * aguja**. Una cota y no una flecha, que una flecha hacia abajo al lado de un
 * avión se lee «bajá», y es justo lo que no se pide. Con la presión de acá, uno solo, arriba, con su margen
 * hasta la cima. Y la rueda: la esfera con su ventanilla en ámbar y la
 * rueda abajo a la izquierda, girando. Se entiende sin leer un número. Ver
 * `flight/el-altimetro-miente.ts`.
 */
const CERRO = `<path d="M0.6 23.4 V19.4 L2.8 17.6 L4.6 18.4 L7.6 14.2 L10.2 16.8 L12.6 20 L15.4 23.4 Z" />`;
const avionDelAltimetro = (y: number, clase = ""): string =>
  `<path${clase ? ` class="${clase}"` : ""} transform="translate(11.6 ${y}) scale(0.5)" d="${PERFIL_NIVELADO}" />`;
const ALTIMETRO_MIENTE = icono(`${CERRO}
  ${avionDelAltimetro(-1.4, "senal__silueta")}
  ${avionDelAltimetro(5.6, "senal__se-va")}
  <path class="senal__se-va" d="M6.4 3.4 H9.6 M8 3.4 V10.6 M6.4 10.6 H9.6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />`);
const ALTIMETRO_VERDAD = icono(`${CERRO}
  ${avionDelAltimetro(-1.4)}
  <path class="senal__marca" d="M7.6 6.6 V12.8" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="1.4 1.2" />`);
const ALTIMETRO_RUEDA = icono(`
  <circle cx="13" cy="10.6" r="9" fill="none" stroke="currentColor" stroke-width="1.6" />
  <rect class="senal__se-va" x="15.4" y="8.8" width="5.4" height="3.6" rx="0.8" />
  <path d="M13 10.6 L9.4 4.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
  <circle cx="13" cy="10.6" r="1.3" />
  <circle cx="4.2" cy="19.6" r="2.6" />
  <path class="senal__se-va" d="M1 16.4 A4.6 4.6 0 0 1 7.8 15.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
  <path class="senal__se-va" d="M8.6 14.2 L8.4 17 L6 16 Z" />`);

/**
 * **«Rumbo y reloj»**, desde arriba: el pueblo arriba —una cuadrícula de
 * manzanas, que es como se ve Filadelfia desde el aire—, la recta a rayas
 * hasta él y el avión donde quedó al llegar el reloj a cero: encima, a un
 * lado, todavía antes o ya pasado. `donde` es dónde quedó **el pueblo** visto
 * desde el avión. El de la presentación, `"rumbo"`, lleva el avión abajo, al
 * principio de la recta, y un reloj al lado. Ver `flight/estima.ts`.
 */
function estima(donde: "rumbo" | "debajo" | "derecha" | "izquierda" | "delante" | "detras"): string {
  // Más pequeño que el de la deriva: cabe pasado el pueblo sin salirse del dibujo.
  const avion = (x: number, y: number): string =>
    `<g transform="translate(${x} ${y}) scale(0.42) translate(-12 -12)">${FIGURA["avion"] ?? ""}</g>`;
  // Las manzanas: tres por tres, con sus calles en medio.
  const manzanas = [8.2, 11, 13.8]
    .flatMap((x) => [7.4, 10.2, 13].map((y) => `<rect x="${x}" y="${y}" width="2" height="2" rx="0.3" />`))
    .join("");
  const reloj =
    donde === "rumbo"
      ? `<circle cx="4.6" cy="18.4" r="3.4" fill="none" stroke="currentColor" stroke-width="1.2" />
         <path d="M4.6 16.4 V18.4 L6 19.4" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" />`
      : "";
  // Dónde quedó el avión: el pueblo, visto desde él, queda del lado contrario.
  const sitio: Record<typeof donde, [number, number]> = {
    rumbo: [12, 19.2],
    debajo: [12, 11],
    derecha: [4.6, 11.4],
    izquierda: [19.4, 11.4],
    delante: [12, 18.4],
    detras: [12, 4.4],
  };
  const [x, y] = sitio[donde];
  // El camino que se hizo, lleno, desde abajo hasta la cola del avión.
  const camino =
    donde === "rumbo"
      ? ""
      : `<path d="M12 23 L${x} ${y + 3}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />`;
  // Encima del pueblo, un hueco del color de la caja debajo del avión: si no, se pierde entre las manzanas.
  const hueco = donde === "debajo" ? `<circle class="senal__hueco" cx="${x}" cy="${y}" r="3.2" />` : "";
  return icono(`
  ${manzanas}
  <path d="M12 23 V15.6" fill="none" stroke="currentColor" stroke-width="0.9" stroke-dasharray="1.6 1.4" />
  ${reloj}
  ${camino}
  ${hueco}
  ${avion(x, y)}
`);
}

/**
 * **«La brújula baila»**: las dos agujas, la de la brújula y la del
 * direccional, una al lado de la otra y con su sitio de verdad —la brújula
 * colgada del parabrisas, a la izquierda; el direccional metido en el panel, a
 * la derecha—. Las caras, oscuras como las de la cabina, para que el blanco de
 * «lo que tengo» y el ámbar de la que miente se lean igual en la tarjeta. La
 * que miente va en ámbar y, cuando baila, con su aguja de antes y de después
 * a los lados, que es como se dibuja algo que tiembla. Ver
 * `flight/brujula-que-baila.ts`.
 */
function dosAgujas(o: {
  /** Lo girada la aguja de la brújula, grados desde arriba. */
  readonly brujula: number;
  /** Y la del direccional. */
  readonly direccional: number;
  /** Si la de la brújula miente: en ámbar. */
  readonly miente?: boolean;
  /** Si baila: con sus agujas de antes y de después. */
  readonly baila?: boolean;
  /** La marca de rumbo en el direccional, grados desde arriba; sin ella, ninguna. */
  readonly marca?: number;
  /** Si el que se fue es el direccional, el giróscopo: en ámbar él. Ver `flight/giroscopo-en-hora.ts`. */
  readonly seFue?: boolean;
  /**
   * Y su perilla, abajo a la izquierda de la caja y sobre el panel, con la
   * flecha de girarla. Entre las dos caras parecía de la brújula: salió en la
   * lámina del banco.
   */
  readonly perilla?: boolean;
}): string {
  const cara = (cx: number, clase: string, giro: number, fantasmas: boolean): string => `
    <circle cx="${cx}" cy="13.4" r="5.3" fill="#0b1322" />
    <g class="${clase}">
      <circle cx="${cx}" cy="13.4" r="5.3" fill="none" stroke="currentColor" stroke-width="0.9" />
      ${fantasmas ? [-28, 28].map((g) => `<path d="M${cx} 13.4 V9" transform="rotate(${giro + g} ${cx} 13.4)" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" opacity="0.6" />`).join("") : ""}
      <path d="M${cx} 13.4 V8.6" transform="rotate(${giro} ${cx} 13.4)" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
      <circle cx="${cx}" cy="13.4" r="0.9" />
    </g>`;
  // Las rayas del temblor, a los dos lados de la cara que baila.
  const tiembla = o.baila
    ? `<g class="senal__se-va"><path d="M0.4 11 Q-0.4 13.4 0.4 15.8 M12.4 11 Q13.2 13.4 12.4 15.8" fill="none" stroke="currentColor" stroke-width="0.8" stroke-linecap="round" /></g>`
    : "";
  const marca =
    o.marca === undefined
      ? ""
      : `<path class="senal__marca" d="M16.3 7.4 h2.4 v1.6 l-1.2 1.1 l-1.2 -1.1 Z" transform="rotate(${o.marca} 17.5 13.4)" />`;
  return icono(`
    <path d="M1 2.4 H11.8 M6.4 2.4 V8.1" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
    <rect x="11.6" y="19.6" width="11.8" height="3.2" rx="0.8" opacity="0.35" />
    ${cara(6.4, o.miente || o.baila ? "senal__se-va" : "senal__en-la-noche", o.brujula, o.baila ?? false)}
    ${cara(17.5, o.seFue ? "senal__se-va" : "senal__en-la-noche", o.direccional, false)}
    ${marca}
    ${tiembla}
    ${
      o.perilla
        ? `<g class="${o.seFue ? "senal__se-va" : "senal__en-la-noche"}"><circle cx="14.6" cy="21.2" r="1.4" /><path d="M12.7 19.5 A2.5 2.5 0 0 0 13.4 23.4 M12.5 23.2 L13.4 23.4 L13.5 22.4" fill="none" stroke="currentColor" stroke-width="0.6" stroke-linecap="round" stroke-linejoin="round" /></g>`
        : ""
    }`);
}

/** La flecha del lado, pegada al borde: es lo primero que se mira. */
const HACIA: Record<string, string> = {
  izquierda: `<path d="M5.4 4.2 L1.4 7.2 L5.4 10.2 Z" />
              <path d="M5.4 7.2 H10.6" stroke="currentColor" stroke-width="1.8"
                    fill="none" stroke-linecap="round" />`,
  derecha: `<path d="M18.6 4.2 L22.6 7.2 L18.6 10.2 Z" />
            <path d="M18.6 7.2 H13.4" stroke="currentColor" stroke-width="1.8"
                  fill="none" stroke-linecap="round" />`,
};

const hito = (clase: string, lado: string): string =>
  icono(`${HACIA[lado] ?? ""}<g transform="translate(0 2) scale(1 0.86)">${FIGURA[clase] ?? ""}</g>`);

/**
 * **El lado verde y el lado seco** (#87): la montaña de canto, con una ladera
 * verde y otra seca, y el porqué dibujado encima. El viento llega del mar por
 * el lado verde, sube por la ladera —ahí se le pega la nube y cae la
 * llovizna— y baja por el otro lado sin nada. Sin una palabra: quien tiene
 * cuatro años ve una montaña verde de un lado y amarilla del otro, una nube
 * pegada al verde y una flecha que pasa por encima. Volando a lo largo de la
 * cresta, la ladera verde va del lado en que se ve; mirándola de frente, a la
 * izquierda, como en un libro. Ver `ladoDeLaCara` en
 * `world/lado-verde-y-seco.ts`.
 */
const LADERAS = `
  <path class="senal__monte-verde" d="M1.6 20.4 L12 6.6 L12 20.4 Z" />
  <path class="senal__monte-seco" d="M12 6.6 L22.4 20.4 L12 20.4 Z" />
  <circle cx="4.6" cy="13.2" r="1.9" />
  <circle cx="7" cy="12" r="2.3" />
  <circle cx="9.2" cy="12.9" r="1.7" />
  <rect x="3" y="13" width="7.6" height="2" rx="1" />
  <path d="M4.4 16.6 l-0.5 1.3 M6.6 16.6 l-0.5 1.3 M8.8 16.6 l-0.5 1.3" fill="none" stroke="currentColor"
        stroke-width="0.9" stroke-linecap="round" />
  <path d="M0.8 9.6 Q 6.4 4.4 12 3.6 Q 17 4 20.2 8.4" fill="none" stroke="currentColor"
        stroke-width="1.4" stroke-linecap="round" />
  <path d="M21.6 10.4 L18.6 8.9 L20.7 7.1 Z" />
  <path d="M0.6 22.4 h8 M13 22.4 h10.4" fill="none" stroke="currentColor" stroke-width="1.1"
        stroke-linecap="round" opacity="0.55" />`;
const ladoVerde = (lado: "izquierda" | "derecha"): string =>
  icono(lado === "izquierda" ? LADERAS : `<g transform="translate(24 0) scale(-1 1)">${LADERAS}</g>`);

/**
 * El aviso de tráfico del TCAS: **tu avión, y dónde está el otro**.
 *
 * Tu avión en el centro, con el morro arriba, y el otro como lo pinta la
 * pantalla de navegación en ese momento: el círculo ámbar en su sitio del
 * reloj —las doce delante, las tres a la derecha— y, si va más alto o más
 * bajo, un triángulo encima o debajo, que es donde el TCAS escribe su altura.
 * Es la misma pantalla en pequeño, para que la tarjeta y la carta se lean
 * igual; y a los cuatro años es «el otro está ahí», que es todo lo que hace
 * falta para girar la cabeza. Ver `flight/tcas.ts`.
 *
 * Doce horas por tres alturas: treinta y seis tarjetas que son un dibujo.
 */
export type HoraDelReloj = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export type AlturaDelTrafico = "arriba" | "nivel" | "abajo";
const HORAS: readonly HoraDelReloj[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const ALTURAS: readonly AlturaDelTrafico[] = ["arriba", "nivel", "abajo"];

const trafico = (hora: number, altura: AlturaDelTrafico): string => {
  const a = (hora * 30 * Math.PI) / 180;
  const x = +(12 + 7.4 * Math.sin(a)).toFixed(2);
  const y = +(12 - 7.4 * Math.cos(a)).toFixed(2);
  const s = altura === "arriba" ? -1 : 1;
  const triangulo =
    altura === "nivel"
      ? ""
      : `<path d="M${x} ${+(y + s * 4.6).toFixed(2)} L${x - 1.7} ${+(y + s * 2.7).toFixed(2)} L${x + 1.7} ${+(y + s * 2.7).toFixed(2)} Z" />`;
  return icono(`
    <circle cx="12" cy="12" r="7.4" fill="none" stroke="currentColor"
            stroke-width="0.9" stroke-dasharray="1.4 1.6" opacity="0.4" />
    <path transform="translate(12 12) scale(0.36) translate(-12 -12.5)"
          d="M12 5 13.4 11 21 12.6v1.6l-7.6-1.2L12 20l-1.4-6.2L3 14.2v-1.6L10.6 11Z" />
    <circle class="senal__ambar" cx="${x}" cy="${y}" r="2.2" />
    ${triangulo}
  `);
};

const TRAFICO = Object.fromEntries(
  HORAS.flatMap((h) =>
    ALTURAS.map((a) => [`trafico-${h}-${a}`, trafico(h, a)] as const),
  ),
) as Record<`trafico-${HoraDelReloj}-${AlturaDelTrafico}`, string>;

/**
 * **La información de tráfico**: la misma pantalla en pequeño, pero con el
 * otro como lo pinta el TCAS cuando está cerca y **no** avisa —el rombo
 * relleno— y en el color de la tarjeta, no en ámbar. Es «ahí hay otro, miralo»,
 * no un aviso: ponerle el ámbar del TA sería enseñar que cada avión que pasa
 * es para preocuparse. Ver `flight/informacion-de-trafico.ts`.
 */
const cercano = (hora: number, altura: AlturaDelTrafico): string => {
  const a = (hora * 30 * Math.PI) / 180;
  const x = +(12 + 7.4 * Math.sin(a)).toFixed(2);
  const y = +(12 - 7.4 * Math.cos(a)).toFixed(2);
  const s = altura === "arriba" ? -1 : 1;
  const triangulo =
    altura === "nivel"
      ? ""
      : `<path d="M${x} ${+(y + s * 4.6).toFixed(2)} L${x - 1.7} ${+(y + s * 2.7).toFixed(2)} L${x + 1.7} ${+(y + s * 2.7).toFixed(2)} Z" />`;
  return icono(`
    <circle cx="12" cy="12" r="7.4" fill="none" stroke="currentColor"
            stroke-width="0.9" stroke-dasharray="1.4 1.6" opacity="0.4" />
    <path transform="translate(12 12) scale(0.36) translate(-12 -12.5)"
          d="M12 5 13.4 11 21 12.6v1.6l-7.6-1.2L12 20l-1.4-6.2L3 14.2v-1.6L10.6 11Z" />
    <path d="M${x} ${+(y - 2.3).toFixed(2)} L${+(x + 2.3).toFixed(2)} ${y} L${x} ${+(y + 2.3).toFixed(2)} L${+(x - 2.3).toFixed(2)} ${y} Z" />
    ${triangulo}
  `);
};

const CERCANO = Object.fromEntries(
  HORAS.flatMap((h) =>
    ALTURAS.map((a) => [`cerca-${h}-${a}`, cercano(h, a)] as const),
  ),
) as Record<`cerca-${HoraDelReloj}-${AlturaDelTrafico}`, string>;

/**
 * Tirar: levantá el morro.
 *
 * Es la señal de Vr, y por eso es una acción y no un estado: la avioneta de
 * perfil con el morro ya arriba y una flecha que sube pegada a él. A los
 * cuatro años eso es «para arriba», que es exactamente lo que hay que hacer
 * en ese segundo — y es la única señal del despegue que pide mover algo.
 *
 * **Y va envuelta en `icono`, como todas.** Era la única que no lo estaba:
 * los dos trazos se metían en la tarjeta sin `<svg>` alrededor, y un navegador
 * no dibuja un `<path>` suelto. O sea que en el segundo en que hay que tirar
 * del morro salía **un recuadro naranja vacío**, medido en vídeo durante los
 * dos segundos largos que dura. El banco decía que sí salía porque buscaba el
 * trazo en el HTML y el trazo estaba: ver `verificar-despegue`.
 */
const TIRAR = icono(`
  <path d="M4.5 17.5 L13.5 13.2 L16.8 10.2 a1.6 1.6 0 0 1 2.4 2.1
           L16.4 15.6 L12.6 20.5 H10.4 L11.2 16.4 L6.6 18.6 Z" />
  <path d="M18.5 8.4 V2.6 M16 5 L18.5 2.2 L21 5" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round"
        stroke-linejoin="round" />
`);

/**
 * **Nariz un poquito arriba, y un poquito abajo**: los dos consejos de la
 * senda en la final y en la bajada. Ver `flight/consejo-de-la-bajada.ts`.
 *
 * Es el mismo avión de perfil que el de tirar en la rotación —el mando es el
 * mismo, la palanca—, menos levantado y con la flecha más corta, porque lo
 * que se pide es **un poquito**; y el de abajo, el mismo dibujo al revés. El
 * dibujo enseña **qué mando** se toca, que es lo que no se puede leer a los
 * cuatro años: el objetivo ya está en el cuadro —el rombo, las luces—.
 */
const AVION_DE_PERFIL = `<path d="M3.6 16.4 L12.8 13.6 L16.6 11.4 a1.6 1.6 0 0 1 2 2.4
           L16 15.9 L12 19.6 H9.9 L10.8 16.4 L5.8 17.8 Z" />`;
const NARIZ_ARRIBA = icono(`
  ${AVION_DE_PERFIL}
  <path d="M19.6 8.6 V4.2 M17.4 6.4 L19.6 3.8 L21.8 6.4" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round"
        stroke-linejoin="round" />
`);
const NARIZ_ABAJO = icono(`
  <g transform="matrix(1 0 0 -1 0 24)">
    ${AVION_DE_PERFIL}
    <path d="M19.6 8.6 V4.2 M17.4 6.4 L19.6 3.8 L21.8 6.4" fill="none"
          stroke="currentColor" stroke-width="2" stroke-linecap="round"
          stroke-linejoin="round" />
  </g>
`);

/**
 * **Cíclico adelante**, para salir del anillo turbillonario: el helicóptero de
 * perfil con el morro abajo y una flecha hacia delante. Lo que se pide no es
 * subir, que es lo instintivo, sino ganar velocidad, y el dibujo dice eso sin
 * una letra. Ver `zonaDelAnillo` en `flight/helicoptero.ts`.
 */
const CICLICO_ADELANTE = (forma: FormaDeHelicoptero): string => icono(`
  <g transform="rotate(16 10 9.6)">${helicopteroDePerfil(10, 9.6, 8.4, forma)}</g>
  <path d="M12.6 20.6 H21.4 M18.6 17.8 L21.6 20.6 L18.6 23.4" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round"
        stroke-linejoin="round" />
`);

/*
 * ## Las lecciones del ala rotatoria (#113)
 *
 * Lo que se pide en cada una, para quien no lee: quieto entre dos flechas,
 * subir o bajar, el morro que se va visto desde arriba y el aire del rotor que
 * rebota en el suelo. Ver `flight/lecciones-del-rotor.ts`.
 */
const FLECHA_TRAZO = `fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"`;

/** Quieto: el helicóptero entre dos flechas que lo sujetan, sobre el suelo. */
const HELICOPTERO_QUIETO = (forma: FormaDeHelicoptero): string => icono(`
  ${helicopteroDePerfil(12, 10, 6.6, forma)}
  <path d="M1.2 10 h3 m-1.6 -1.6 l1.6 1.6 l-1.6 1.6 M22.8 10 h-3 m1.6 -1.6 l-1.6 1.6 l1.6 1.6" ${FLECHA_TRAZO} />
  <path d="M5 21.4 h14" ${FLECHA_TRAZO} />
`);

/** Subí: el helicóptero con la flecha hacia arriba. */
const HELICOPTERO_SUBE = (forma: FormaDeHelicoptero): string => icono(`
  ${helicopteroDePerfil(9, 15, 7.4, forma)}
  <path d="M20.4 22 V4 m-3 3 l3 -3 l3 3" ${FLECHA_TRAZO} />
`);

/** Bajá cerca del suelo: el helicóptero, la flecha hacia abajo y el suelo. */
const HELICOPTERO_BAJA = (forma: FormaDeHelicoptero): string => icono(`
  ${helicopteroDePerfil(9, 8, 7.4, forma)}
  <path d="M20.4 2.6 V17 m-3 -3 l3 3 l3 -3" ${FLECHA_TRAZO} />
  <path d="M1.6 21.6 h20.8" ${FLECHA_TRAZO} />
`);

/**
 * El par: el helicóptero desde arriba, el morro arriba, y la flecha que lo
 * lleva hacia donde se va al subir el colectivo, al revés que su rotor: a la
 * izquierda en el Super Puma y a la derecha en el UH-1H.
 */
const HELICOPTERO_PAR = (forma: FormaDeHelicoptero): string => icono(`
  <g transform="translate(5.4 5.6) scale(0.72)">${helicopteroDesdeArriba(forma)}</g>
  <path d="M15.6 3.6 q-3.4 -3 -7.6 -0.6 m1 -2.2 l-1 2.2 l2.4 0.4" ${FLECHA_TRAZO}${
    forma.sentido > 0 ? "" : ' transform="translate(28.08 0) scale(-1 1)"'
  } />
`);

/**
 * **Lo lograste**: el helicóptero y la marca de hecho, la de `corregido`. Lo
 * que se celebra no puede llevar el mismo dibujo que lo que se pedía: en
 * Guyrami, sin palabras, era la misma tarjeta otra vez.
 */
const HELICOPTERO_BIEN = (forma: FormaDeHelicoptero): string => icono(`
  ${helicopteroDePerfil(8.6, 13, 7.4, forma)}
  <path d="M14.6 9.4 L17.6 12.4 L23 5.4" stroke="currentColor" stroke-width="2.8"
        fill="none" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M1.6 21.6 h20.8" ${FLECHA_TRAZO} />
`);

/** Cerca del suelo: el helicóptero bajito y el aire de su rotor que rebota a los lados. */
const EFECTO_SUELO = (forma: FormaDeHelicoptero): string => icono(`
  ${helicopteroDePerfil(12, 9, 6.6, forma)}
  <path d="M4 6 v11 q0 3 -3 3 M20 6 v11 q0 3 3 3" ${FLECHA_TRAZO} />
  <path d="M5 21.6 h14" ${FLECHA_TRAZO} />
`);

/**
 * **La maniobra del TCAS, el RA**: el variómetro con su franja, tu avión y el
 * otro.
 *
 * Es la misma lección que la pantalla de vuelo en pequeño, y por eso en todos
 * los peldaños —en Guyrami no hay variómetro en pantalla, y la tarjeta es la
 * única franja que se ve—: a la izquierda, el variómetro con lo rojo que no se
 * puede volar y lo verde a donde ir; a la derecha, tu avión de perfil y
 * nivelado —el de la tarjeta de las luces de noche—, con la flecha de lo que
 * se pide, y el otro como lo pinta la carta, **un cuadrado
 * rojo**, del lado del que hay que apartarse. Sin letras: «el rojo está
 * abajo, la flecha va arriba» se entiende a los cuatro años. Ver
 * `Game.ordenDelTcas` y `flight/tcas.ts`.
 *
 * La franja es de dibujo y no de cifra: con el cero en medio y los dos mil
 * pies por minuto en los topes, que es donde caen las de verdad. La del
 * refuerzo, que pide dos mil quinientos, va con los topes en tres mil: lo
 * verde se queda arriba del todo, y la flecha doble dice «más».
 */
const RA_ARRIBA = 2.4;
const RA_ABAJO = 21.6;
const RA_CERO = 12;
/** De ft/min a la altura de la barra del dibujo, con `tope` en los extremos. */
const enLaBarra = (fpm: number, tope: number): number =>
  +(RA_CERO - (Math.max(-tope, Math.min(tope, fpm)) / tope) * (RA_ABAJO - RA_CERO)).toFixed(2);
const tramoDeBarra = (clase: string, desde: number, hasta: number, tope: number): string => {
  const a = Math.min(enLaBarra(desde, tope), enLaBarra(hasta, tope));
  const b = Math.max(enLaBarra(desde, tope), enLaBarra(hasta, tope));
  return `<rect class="${clase}" x="2.2" y="${a}" width="4" height="${+(b - a).toFixed(2)}" />`;
};
const maniobra = (
  rojo: readonly [number, number],
  verde: readonly [number, number] | null,
  otroAbajo: boolean,
  flecha: "arriba" | "abajo" | "nivel" | "arriba-mas" | "abajo-mas" | null,
  tope = 2000,
): string =>
  icono(`
    ${tramoDeBarra("senal__ra-rojo", rojo[0], rojo[1], tope)}
    ${verde ? tramoDeBarra("senal__ra-verde", verde[0], verde[1], tope) : ""}
    <rect x="2.2" y="${RA_ARRIBA}" width="4" height="${RA_ABAJO - RA_ARRIBA}" rx="0.6"
          fill="none" stroke="currentColor" stroke-width="0.9" />
    <path d="M1.2 ${RA_CERO} H7.2" stroke="currentColor" stroke-width="1" />
    <path transform="matrix(-0.55 0 0 0.55 21.21 6.58)" d="${PERFIL_NIVELADO}" />
    ${
      flecha === "arriba"
        ? `<path d="M14 8.4 V2.8 M11.8 5 L14 2.4 L16.2 5" fill="none" stroke="currentColor"
                 stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />`
        : flecha === "abajo"
          ? `<path d="M14 15.6 V21.2 M11.8 19 L14 21.6 L16.2 19" fill="none" stroke="currentColor"
                   stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />`
          : flecha === "arriba-mas"
            ? `<path d="M14 8.4 V2.8 M11.8 5 L14 2.4 L16.2 5 M11.8 8 L14 5.4 L16.2 8" fill="none"
                     stroke="currentColor" stroke-width="2" stroke-linecap="round"
                     stroke-linejoin="round" />`
          : flecha === "abajo-mas"
            ? `<path d="M14 15.6 V21.2 M11.8 19 L14 21.6 L16.2 19 M11.8 16 L14 18.6 L16.2 16"
                     fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                     stroke-linejoin="round" />`
          : flecha === "nivel"
            ? `<path d="M9 17.6 H16.6 M15 16 L16.8 17.6 L15 19.2" fill="none" stroke="currentColor"
                     stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />`
            : ""
    }
    <rect class="senal__ra-rojo" x="18.4" y="${otroAbajo ? 18.2 : 1.8}" width="4" height="4" />
  `);
const RA = {
  "ra-sube": maniobra([-2000, 1500], [1500, 2000], true, "arriba"),
  "ra-baja": maniobra([-1500, 2000], [-2000, -1500], false, "abajo"),
  // El refuerzo, a dos mil quinientos: ver `reforzarOInvertir` en `flight/tcas.ts`.
  "ra-sube-mas": maniobra([-3000, 2500], [2500, 3000], true, "arriba-mas", 3000),
  "ra-baja-mas": maniobra([-2500, 3000], [-3000, -2500], false, "abajo-mas", 3000),
  "ra-nivela-sube": maniobra([-2000, 0], [0, 300], true, "nivel"),
  "ra-nivela-baja": maniobra([0, 2000], [-300, 0], false, "nivel"),
  "ra-vigila-sube": maniobra([-2000, 0], null, true, null),
  "ra-vigila-baja": maniobra([0, 2000], null, false, null),
} as const;

/**
 * El back-taxi: **la pista, y la flecha que baja, da la vuelta y sube**.
 *
 * Es el dibujo entero de la maniobra, que es lo que hace falta a los cuatro
 * años: no dice «girá» ni «seguí», dice a dónde vas y por dónde volvés. La
 * punta apunta hacia arriba porque el despegue es hacia allá; lo de bajar es
 * el trámite.
 */
/**
 * **Una vuelta entera**: el avión en el centro y la flecha que da toda la
 * vuelta a su alrededor, hacia el lado que se pide. Es lo que la torre te
 * pide para esperar en el aire —«orbit»— mientras sale otro. Un círculo con
 * su flecha se entiende sin leer: gira hasta volver a donde empezaste. Ver
 * `flight/salida-tapada.ts`.
 */
const vueltaEntera = (izquierda: boolean): string =>
  icono(`
  <g${izquierda ? ' transform="translate(24 0) scale(-1 1)"' : ""}>
    <path d="M12 3.5 a8.5 8.5 0 1 1 -7.4 4.3" fill="none" stroke="currentColor"
          stroke-width="2.4" stroke-linecap="round" />
    <path d="M6.2 5 L6.5 8.9 L2.7 6.7 Z" />
    <path transform="translate(12 12) scale(0.42) translate(-12 -12)"
          d="M12 4 13.4 11 21 12.6v1.6l-7.6-1.2L12 20l-1.4-6.2L3 14.2v-1.6L10.6 11Z" />
  </g>
`);

/**
 * **El remolque**: el avión visto desde arriba con el morro hacia arriba —hacia el
 * edificio, como está en un puesto de contacto—, el tractor pegado a su morro y la
 * flecha hacia abajo, que es hacia donde lo lleva: para atrás. Es la tarjeta de
 * pedir el empuje y la de esperar a que se suelte. Ver `Game.tarjetaDelRemolque`.
 */
const REMOLQUE = icono(`
  <g transform="translate(9.5 12) scale(0.8) translate(-12 -12)">
    <path d="M12 4 13.4 11 21 12.6v1.6l-7.6-1.2L12 20l-1.4-6.2L3 14.2v-1.6L10.6 11Z" />
  </g>
  <rect x="7.6" y="1.4" width="3.8" height="3.8" rx="0.9" />
  <path d="M20.5 4 V16.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
  <path d="M17 15.6 H24 L20.5 21.4 Z" />
`);

/**
 * **La vuelta a la raya**: el mismo avión con el tractor pegado a su morro, pero la flecha
 * va hacia delante y tuerce hasta la raya, que es la línea gruesa de la derecha. El del
 * puesto lleva al avión para atrás; éste, de la hierba a la raya. Ver
 * `Game.atenderALaHierba`.
 */
const TRACTOR_A_LA_RAYA = icono(`
  <g transform="translate(7.5 14) scale(0.68) translate(-12 -12)">
    <path d="M12 4 13.4 11 21 12.6v1.6l-7.6-1.2L12 20l-1.4-6.2L3 14.2v-1.6L10.6 11Z" />
  </g>
  <rect x="5.7" y="4.2" width="3.6" height="3.4" rx="0.8" />
  <path d="M21.6 2.5 V21.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />
  <path d="M10.6 5.6 Q14.6 5.2 16.2 9.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
  <path d="M13.6 9.2 L18.8 8.4 L16.4 13.4 Z" />
`);

/**
 * **El pasador de la rueda de morro, con su cinta roja**: la anilla, la varilla y la
 * cinta colgando. Es lo que la persona de tierra enseña en alto al acabar el empuje,
 * para que la cabina vea que ya lo quitó: sin él, la rueda de morro vuelve a ser de
 * los pilotos. La cinta, oscura y con filo claro, como la luz roja del PAPI, que
 * sobre el barro de la tarjeta un rojo vivo no se ve.
 */
/**
 * **El power-back** (H165): el avión del empuje, sin el tractor en el morro y con las dos hélices delante del ala, y
 * la flecha hacia atrás. Va para atrás con sus motores, y eso es lo que se dibuja. Ver `Game.mostrarLaMarchaAtras`.
 */
const MARCHA_ATRAS = icono(`
  <g transform="translate(9.5 12) scale(0.8) translate(-12 -12)">
    <path d="M12 4 13.4 11 21 12.6v1.6l-7.6-1.2L12 20l-1.4-6.2L3 14.2v-1.6L10.6 11Z" />
  </g>
  <path d="M3.4 10.6 H7.4 M11.6 10.6 H15.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
  <path d="M20.5 4 V16.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
  <path d="M17 15.6 H24 L20.5 21.4 Z" />
`);

const PASADOR = icono(`
  <circle cx="7" cy="6" r="3.6" />
  <circle class="senal__hueco" cx="7" cy="6" r="1.7" />
  <rect x="6" y="9" width="2" height="12.4" rx="1" />
  <path class="senal__roja" d="M10.2 4.6 L21.4 6.6 L19 9.6 L21.4 12.6 L10.2 9.4 Z" />
`);

/**
 * **La baliza**: la cúpula roja sobre su base, con los rayos de que destella. Es la
 * tarjeta que la pide en el puesto antes de pedir el tractor, y el mismo dibujo va en su
 * interruptor. La cúpula, en el rojo oscuro con filo claro de la luz del PAPI, por lo
 * mismo: sobre el barro de la tarjeta un rojo vivo no se ve. Ver `flight/baliza.ts`.
 */
const BALIZA = icono(`
  <rect x="5" y="17.2" width="14" height="3.6" rx="1" />
  <path class="senal__roja" d="M7.4 17.2 V13 A4.6 4.6 0 0 1 16.6 13 V17.2 Z" />
  <path d="M12 2.2 V5.4 M4.4 5.8 L6.4 8 M19.6 5.8 L17.6 8 M1.8 12.6 H4.6 M19.4 12.6 H22.2"
        fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
`);

const MEDIA_VUELTA = icono(`
  <path d="M4.6 2 h14.8 v20 H4.6 Z" opacity="0.26" />
  <path d="M9 4 v11 q0 4 3 4 q3 0 3-4 V9.6" fill="none" stroke="currentColor"
        stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M15 3.6 L18.4 9.2 L11.6 9.2 Z" />
`);

/**
 * **La pista de hoy, que no es la de siempre** (H216): la pista vista desde
 * arriba con su eje a trazos, que es lo que la hace pista y no una flecha; la
 * flecha llena entra por la punta de hoy y, en la otra punta, apagada y a
 * trazos, la de siempre. Se ve sin leer que hoy se entra por el otro lado.
 * Ver `flight/la-pista-de-hoy.ts`.
 */
const PISTA_DE_HOY = icono(`
  <path d="M7.6 5.6 h8.8 V18 h-8.8 Z" opacity="0.55" />
  <path class="senal__hueco" d="M11.3 7.2 h1.4 v2.4 h-1.4 Z M11.3 10.6 h1.4 v2.4 h-1.4 Z
           M11.3 14 h1.4 v2.4 h-1.4 Z" />
  <path d="M12 0.6 V2.6" fill="none" stroke="currentColor" stroke-width="1.4"
        stroke-linecap="round" stroke-dasharray="0.9 1.2" opacity="0.45" />
  <path d="M10.2 2.4 L12 4.4 L13.8 2.4" fill="none" stroke="currentColor"
        stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.45" />
  <path d="M12 23.6 V20.4" fill="none" stroke="currentColor" stroke-width="2.6"
        stroke-linecap="round" />
  <path d="M8.4 21.2 L12 16.6 L15.6 21.2 Z" />
`);

/**
 * **El plan decidido antes de bajar** (H219): la pista abajo, apagada, tapada
 * por una nube que pasa por encima de la raya a trazos de los mínimos, y la
 * flecha que sale de esa raya hacia arriba y hacia otro lado. Se ve sin leer
 * que, si a esa raya sigue la nube, se sube y se va a otra parte. Ver
 * `flight/decidido-antes.ts`.
 */
const DECIDIDO_ANTES = icono(`
  <path d="M9.2 23.2 L10.6 20.4 H13.4 L14.8 23.2 Z" opacity="0.4" />
  <path d="M7 20.2 a2.9 2.9 0 0 1 0.4 -5.7 a3.9 3.9 0 0 1 7.4 -0.9
           a3.3 3.3 0 0 1 1 6.6 Z" opacity="0.6" />
  <path d="M1.6 13.4 H22.4" fill="none" stroke="currentColor" stroke-width="1.4"
        stroke-dasharray="2 1.6" stroke-linecap="round" />
  <path d="M4.2 13 Q4.8 5.2 13.4 4.4" fill="none" stroke="currentColor"
        stroke-width="2.2" stroke-linecap="round" />
  <path d="M13 1.4 L18.6 4.3 L13.2 7.4 Z" />
`);

/**
 * **Una zona prohibida, restringida o peligrosa** (H222): el contorno con su
 * rayado corto por dentro, que es el símbolo de la carta (Anexo 4, el GEN 2.3
 * de cualquier AIP), y la flecha que pasa por fuera, rodeándolo. Se ve sin
 * leer que eso rayado se rodea. Ver `world/zonas-publicadas.ts`.
 */
const ZONA = icono(`
  <path d="M8 8 L17 7 L19.6 15 L12.6 20.4 L6.4 16 Z" fill="none" stroke="currentColor"
        stroke-width="1.5" stroke-linejoin="round" />
  <path d="M8.9 9.1 L16.2 8.3 L18.3 14.6 L12.6 19 L7.6 15.4 Z" fill="none" stroke="currentColor"
        stroke-width="2.2" stroke-dasharray="0.7 1.3" opacity="0.7" />
  <path d="M3.4 19.4 Q1.4 6.2 11.6 3.2" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linecap="round" />
  <path d="M11 0.8 L16 3.2 L11.4 6.2 Z" />
`);

/**
 * **Los flaps**: el ala, y el trozo de atrás bajado.
 *
 * Es el dibujo de lo que hace el mando, no del mando: un perfil de ala visto
 * de lado con el borde de salida caído, que es literalmente lo que pasa al
 * pulsar la tecla. El ala va llena y el flap con su ángulo marcado, porque lo
 * que hay que entender es **que baja**.
 */
/**
 * **El tren de aterrizaje**: la pata con su rueda, y la flecha hacia abajo.
 *
 * Faltaba, sin más. La tarjeta se pedía con `"tren"` y `DIBUJOS` no tenía esa
 * clave, así que salía el cuadrado naranja y nada dentro — contado jugando:
 * «el icono del tren, cuando avisa, se ve vacío, es sólo el cuadrado naranja».
 * Un aviso sin dibujo es media tarjeta, y en el peldaño que no lee es una
 * tarjeta entera de nada.
 *
 * La rueda con su hueco es la misma forma que las luces del cuadro —ver
 * `lucesDeTren`—, para que quien vea la tarjeta reconozca lo que tiene que
 * mirar en el panel. Y la flecha dice hacia dónde: abajo, que es lo que se
 * está pidiendo.
 */
/**
 * **Tormenta**: la nube con su chaparrón debajo.
 *
 * Los círculos verdes y ámbar del radar no los nombraba nadie, y se preguntó
 * exactamente eso con una foto delante: «¿qué son esos círculos?». Un color
 * en una pantalla no es un canal — la escalera lo tiene escrito desde el
 * principio: el dibujo en los cuatro peldaños, la palabra desde el segundo.
 *
 * Nube y lluvia, y no un rayo: lo que pinta un radar meteorológico es agua,
 * y lo que sacude al avión es esa agua subiendo y bajando. El rayo es otra
 * cosa y sale menos veces.
 */
const TORMENTA = icono(`
  <path d="M6.6 13.4 a3.4 3.4 0 0 1 0.6 -6.7 a4.6 4.6 0 0 1 8.7 -1
           a3.9 3.9 0 0 1 1.2 7.7 Z" />
  <path d="M8 16.6 l-1.4 3.6 M12 16.6 l-1.4 3.6 M16 16.6 l-1.4 3.6"
        fill="none" stroke="currentColor" stroke-width="2"
        stroke-linecap="round" />
`);

/**
 * **El compensador para despegar**: el indicador TRIM con su franja de
 * despegue y la aguja dentro, y al lado la rueda, que es lo que se mueve.
 *
 * Es el mismo indicador que sale en el cuadro, con la franja pintada en tierra
 * —ver `setTrim` en `hud.ts`—, así que la tarjeta y la pieza se reconocen la
 * una en la otra sin leer. La franja va por encima del centro, que es morro
 * arriba, como en el indicador. Ver `flight/compensador-de-despegue.ts`.
 */
const COMPENSADOR = icono(`
  <path d="M7.5 3.2 v17.6" fill="none" stroke="currentColor" stroke-width="1.6"
        stroke-linecap="round" opacity="0.55" />
  <path d="M5.4 12 h4.2" fill="none" stroke="currentColor" stroke-width="1.2"
        opacity="0.55" />
  <rect x="4.4" y="4.8" width="6.2" height="5.6" rx="1.4" opacity="0.5" />
  <path d="M3.4 7.6 h8.2" fill="none" stroke="currentColor" stroke-width="2.6"
        stroke-linecap="round" />
  <rect x="14.4" y="3.4" width="6.2" height="17.2" rx="3.1" />
  <path class="senal__hueco" d="M15.8 7 h3.4 v1.3 h-3.4 Z M15.8 10.3 h3.4 v1.3 h-3.4 Z
           M15.8 13.6 h3.4 v1.3 h-3.4 Z M15.8 16.9 h3.4 v1.3 h-3.4 Z" />
`);

const TREN = icono(`
  <path d="M12 3.4 v6.2" fill="none" stroke="currentColor"
        stroke-width="2.4" stroke-linecap="round" />
  <path d="M8.4 9.6 h7.2" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linecap="round" />
  <circle cx="12" cy="15.6" r="5.2" />
  <circle class="senal__hueco" cx="12" cy="15.6" r="2" />
`);

/**
 * **El tren apoyado**: la misma rueda con su pata, sentada sobre el suelo.
 *
 * Sale cuando se pide meter el tren con el avión en tierra, y el cerrojo lo
 * impide. Es el dibujo del tren —un significado, un dibujo: lo que se
 * recoge es eso— con la raya del suelo debajo, que es el porqué: **el peso
 * está encima**. Ver `alternarTren` en `flight/input.ts`.
 */
const TREN_EN_EL_SUELO = icono(`
  <path d="M12 2.6 v5.6" fill="none" stroke="currentColor"
        stroke-width="2.4" stroke-linecap="round" />
  <path d="M8.4 8.2 h7.2" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linecap="round" />
  <circle cx="12" cy="14" r="5" />
  <circle class="senal__hueco" cx="12" cy="14" r="1.9" />
  <path d="M2.6 20.6 h18.8" fill="none" stroke="currentColor"
        stroke-width="2.2" stroke-linecap="round" />
`);

/**
 * **Sobrevelocidad**: la aguja pasada de la raya roja.
 *
 * El otro dibujo que faltaba, y lo encontró el compilador en cuanto los
 * nombres dejaron de ser cadenas sueltas. Se pedía con `"sobrevelocidad"` y no
 * existía, así que el aviso de ir pasado de velocidad salía en blanco — igual
 * que el del tren, y por lo mismo.
 *
 * Una esfera con su arco rojo arriba y la aguja metida en él. Es el gesto que
 * se reconoce sin leer: la aguja donde no debe estar.
 */
const SOBREVELOCIDAD = icono(`
  <path d="M4 18 a8.6 8.6 0 1 1 16 0" fill="none" stroke="currentColor"
        stroke-width="2.2" stroke-linecap="round" />
  <path class="senal__tachon" d="M15.4 5.6 a8.6 8.6 0 0 1 4.6 5.2"
        fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" />
  <path d="M12 17.4 L17.6 9.4" fill="none" stroke="currentColor"
        stroke-width="2.4" stroke-linecap="round" />
  <circle cx="12" cy="17.6" r="2" />
`);

const FLAPS = icono(`
  <path d="M2.4 11.4 q6-3.6 12-3 l3.6 1.2 -3.2 2.6 q-6 1.2 -12.4 0.6 Z" />
  <path d="M17.6 12.2 L22.4 16.6" fill="none" stroke="currentColor"
        stroke-width="2.8" stroke-linecap="round" />
  <path d="M18.6 16.8 h4.4" fill="none" stroke="currentColor"
        stroke-width="1.6" stroke-linecap="round" opacity="0.5" />
`);

/**
 * **Las gafas de sol**, que es el único dibujo de este juego que no dice qué
 * hacer: dice qué te acabas de llevar.
 *
 * Dos cristales y el puente, con la montura marcada, que es la silueta que
 * reconoce cualquiera sin que se parezca a ninguna marca. Y llenos, no con
 * línea: un premio se ve mejor sólido. Ver `flight/gafas.ts` y #2.
 */
const GAFAS = icono(`
  <path d="M1.6 8 h20.8" fill="none" stroke="currentColor" stroke-width="2"
        stroke-linecap="round" />
  <path d="M1.8 8.6 h8.4 v3.6 a4.2 4.2 0 0 1 -8.4 0 Z" />
  <path d="M22.2 8.6 h-8.4 v3.6 a4.2 4.2 0 0 0 8.4 0 Z" />
  <path d="M10.2 10 h3.6" fill="none" stroke="currentColor" stroke-width="1.8"
        stroke-linecap="round" />
`);

/**
 * **El combustible que queda poco**: el surtidor.
 *
 * Es el mismo dibujo que lleva el salpicadero de cualquier coche y el mismo
 * que hay en cualquier gasolinera, así que no hay que aprenderlo: ya se sabe
 * antes de entrar en la cabina. Y esa es exactamente la razón de elegirlo
 * frente a una gota —que se lee como agua— o frente a la palabra FUEL, que
 * aquí no se puede leer.
 *
 * El surtidor entero, con su manguera: la silueta de la máquina sola se
 * confunde con una nevera pequeña.
 */
const COMBUSTIBLE = icono(surtidorSvg());

/**
 * **El anemómetro que no marca, y por qué**: la esfera con la aguja en cero
 * y, colgando del tubo, la cinta de la funda. Es el aviso de la funda del
 * pitot olvidada en la carrera —ver `flight/anemometro-tapado.ts`— y se lee
 * sin una letra: la aguja quieta y la cinta que no tenía que estar.
 */
const PITOT_TAPADO = icono(`
  <circle cx="10" cy="11" r="8.4" fill="none" stroke="currentColor" stroke-width="2.2" />
  <path d="M10 11 L4.6 15.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
  <circle cx="10" cy="11" r="1.6" />
  <path d="M17 3.4 H23 V7.6 H17 Z" />
  <path d="M19 7.6 L18.2 22.6 L21.2 21.8 L21.6 7.6 Z" />
`);

/**
 * **La esfera del velocímetro con el pitot**: la aguja quieta a media
 * esfera, arriba a la izquierda, y abajo el tubo de punta a punta, con la
 * boca a la derecha; lo de encima del tubo va a la derecha de la esfera. Es la base
 * de los dos dibujos de «El pitot se hiela» —ver `flight/pitot-helado.ts`—,
 * que le ponen encima el hielo o el calor.
 */
const ESFERA_CON_PITOT = `
  <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.9" />
  <path d="M8 8 L11.3 4.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
  <circle cx="8" cy="8" r="1.4" />
  <path d="M2.6 21.2 H22.4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />`;

/**
 * **El pitot helado**: la esfera con la aguja quieta y, en la boca del tubo,
 * el hielo en ámbar. Se lee sin una letra: la aguja que no se mueve y el
 * copo donde entra el aire.
 */
const PITOT_HELADO = icono(`${ESFERA_CON_PITOT}
  <path class="senal__se-va" d="M19.30 12.90 L19.30 20.10 M22.42 14.70 L16.18 18.30 M22.42 18.30 L16.18 14.70 M20.04 19.47 L19.30 18.73 L18.56 19.47 M17.10 18.63 L17.37 17.62 L16.35 17.34 M16.35 15.66 L17.37 15.38 L17.10 14.37 M18.56 13.53 L19.30 14.27 L20.04 13.53 M21.50 14.37 L21.23 15.38 L22.25 15.66 M22.25 17.34 L21.23 17.62 L21.50 18.63" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round" />`);

/**
 * **La calefacción del pitot**: la misma esfera y, encima del tubo, tres
 * ondas de calor que suben. Es la tarjeta que pide prenderla y la que
 * celebra la aguja de vuelta.
 */
const PITOT_CALEFACCION = icono(`${ESFERA_CON_PITOT}
  <path d="M15.6 19 q-1 -1.3 0 -2.6 q1 -1.3 0 -2.6 M18.6 19 q-1 -1.3 0 -2.6 q1 -1.3 0 -2.6 M21.6 19 q-1 -1.3 0 -2.6 q1 -1.3 0 -2.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />`);

/**
 * **El satélite del GPS**, de canto: el cuerpo y sus dos paneles, inclinado
 * como se dibuja en toda pantalla de satélites. Es la base de los dos dibujos
 * de «Se apaga el GPS» —ver `flight/gps-con-apagones.ts`—: con las ondas que
 * bajan, hay señal; tachado en ámbar, no.
 */
const SATELITE = `
  <g transform="rotate(-35 12 10)">
    <rect x="9.6" y="7.4" width="4.8" height="5.2" rx="0.9" />
    <rect x="2.2" y="8.3" width="6" height="3.4" rx="0.5" />
    <rect x="15.8" y="8.3" width="6" height="3.4" rx="0.5" />
    <path d="M8.2 10 H9.6 M14.4 10 H15.8" stroke="currentColor" stroke-width="1" />
  </g>`;

/** **El GPS con señal**: el satélite y las tres ondas que bajan hasta el avión. */
const GPS_CON_SENAL = icono(`${SATELITE}
  <path d="M8.4 17.2 Q12 19.6 15.6 17.2 M6.6 19.6 Q12 23 17.4 19.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />`);

/**
 * **El GPS que se fue**: el mismo satélite tachado en ámbar, sin ondas. Ámbar
 * y no rojo: es mirarlo, no una emergencia (`DESIGN.md`, las dos luces).
 */
const GPS_APAGADO = icono(`${SATELITE}
  <path class="senal__se-va" d="M3.4 21.4 L20.6 2.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />`);

/**
 * **El servicio a bordo**: una botella de agua y un vaso, en su bandeja.
 *
 * Es el dibujo de cuando la tripulación anuncia que pasa por el pasillo, y en
 * Guyrami es lo único que se ve de ese anuncio: a los cuatro años no se lee
 * «agua y fruta de la granja», pero una botella en una bandeja dice «ahora
 * viene algo para tomar» sin una palabra. La botella y no un producto, porque
 * el agua es lo único que va en todos los vuelos. Ver
 * `audio/servicio-a-bordo.ts`.
 */
const SERVICIO = icono(`
  <path d="M1.6 19 h20.8 v1.4 a1.2 1.2 0 0 1 -1.2 1.2 H2.8 a1.2 1.2 0 0 1 -1.2 -1.2 Z" />
  <rect x="7.6" y="2.2" width="3.6" height="1.8" rx="0.5" />
  <path d="M7.8 4.6 h3.2 v1.6 q2 1 2 3.2 V18 H5.8 V9.4 q0-2.2 2-3.2 Z" />
  <rect class="senal__hueco" x="6.9" y="11" width="5" height="3.4" rx="0.6" />
  <path d="M14.8 11.6 h5.6 l-0.8 6.4 h-4 Z" />
`);

/**
 * **Los platos distintos de los pilotos**: dos platos de perfil, uno con una
 * fruta y el otro con un pescado.
 *
 * Es el porqué de la instructora dicho sin leer: en la cabina cada piloto come
 * otra cosa. De perfil, como en un libro: vistos desde arriba, dos aros con
 * algo dentro parecían dos dianas. La fruta y el pescado porque se reconocen
 * a los cuatro años y no se parecen en nada. Ver `flight/porques-de-cabina.ts`.
 */
/**
 * **El interfono**: el auricular del teléfono de la cabina, con las ondas de
 * que está sonando (H206).
 *
 * Es la tripulación de cabina que llama a la cabina de mando con la cabina
 * asegurada, y tapa en la tarjeta la línea de la lista que se estaba leyendo:
 * a los cuatro años no se lee «interrupción», pero un teléfono que suena se
 * reconoce. Ver `Game.llamaLaTripulacion`.
 */
const INTERFONO = icono(`
  <path d="M7 2.6 C8 2.6 10.2 6.4 10.2 7.3 C10.2 8.1 8.6 8.6 8.6 9.6 C8.6 11 13 15.4 14.4 15.4 C15.4 15.4 15.9 13.8 16.7 13.8 C17.6 13.8 21.4 16 21.4 17 C21.4 18.6 19.4 21.4 17.4 21.4 C10.4 21.4 2.6 13.6 2.6 6.6 C2.6 4.6 5.4 2.6 7 2.6 Z" />
  <path d="M14.4 2.8 a6.8 6.8 0 0 1 6.8 6.8 M14.4 6.4 a3.2 3.2 0 0 1 3.2 3.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
`);

const PLATOS = icono(`
  <path d="M0.8 15.6 h10.4 q-0.6 2.2 -2.4 2.2 h-5.6 q-1.8 0 -2.4 -2.2 Z" />
  <circle cx="6" cy="11.6" r="3.3" />
  <path d="M6.3 8.5 q1.4 -2.2 3.2 -1.6 q-1.1 2 -3.2 1.6 Z" />
  <path d="M12.8 15.6 h10.4 q-0.6 2.2 -2.4 2.2 h-5.6 q-1.8 0 -2.4 -2.2 Z" />
  <ellipse cx="16.9" cy="12.9" rx="3.3" ry="2" />
  <path d="M19.7 12.9 L22.4 10.9 V14.9 Z" />
  <circle class="senal__hueco" cx="15.2" cy="12.5" r="0.55" />
`);

/**
 * El avión de línea en planta, con el morro arriba: el fuselaje, las alas en
 * flecha y el plano de cola. Pequeño y girado, el del remolque se leía como
 * una equis; la flecha de las alas y la cola son lo que lo hace avión.
 */
const AVION_EN_PLANTA = `<path d="M12 2.5 q1.3 0 1.3 2 V17.5 l-1.3 3.5 l-1.3 -3.5 V4.5 q0 -2 1.3 -2 Z
    M10.8 9 L2.5 13.5 V15.2 L10.8 12.8 Z M13.2 9 L21.5 13.5 V15.2 L13.2 12.8 Z
    M10.9 17.2 L7.6 19.6 V20.8 L11 19.6 Z M13.1 17.2 L16.4 19.6 V20.8 L13 19.6 Z" />`;

/**
 * **El ADS-B**: el avión arriba, con dos ondas que bajan; la antena en tierra
 * que las oye, y el teléfono con el mismo avión en su pantalla.
 *
 * Es el porqué de la instructora dicho sin leer: lo que se ve en el teléfono
 * al mirar aviones lo dice el avión él solo. La antena va en medio porque es
 * la verdad: el teléfono no oye al avión, lo oye una antena en el suelo y lo
 * sube a internet (la raya de puntos). El avión en planta en los dos sitios,
 * como lo pintan las aplicaciones, para que se lea que es el mismo. Ver
 * `flight/porques-de-cabina.ts`.
 */
const ADS_B = icono(`
  <g transform="translate(5.2 5.2) scale(0.46) rotate(45) translate(-12 -12)">${AVION_EN_PLANTA}</g>
  <path d="M9.6 8.3 A5.4 5.4 0 0 1 5.2 10.6 M11.6 9.7 A7.8 7.8 0 0 1 5.2 13" fill="none"
        stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
  <circle cx="9.4" cy="15.2" r="1.3" />
  <path d="M9.4 16.4 V22.6 M6.6 22.6 L9.4 16.8 L12.2 22.6" fill="none" stroke="currentColor"
        stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M11.2 14.2 Q13.2 12.2 14.6 13.4" fill="none" stroke="currentColor"
        stroke-width="1.1" stroke-linecap="round" stroke-dasharray="0.4 1.6" />
  <rect x="15" y="8.2" width="7.6" height="14.4" rx="1.6" />
  <rect class="senal__hueco" x="16.2" y="10" width="5.2" height="10.4" rx="0.5" />
  <g transform="translate(18.8 15.2) scale(0.27) rotate(45) translate(-12 -12)">${AVION_EN_PLANTA}</g>
`);

/**
 * **El hilo que ata los instrumentos** (H221): las cuatro piezas en corro,
 * unidas por la cadena, y en medio el ojo tachado, que es lo que tienen en
 * común: cada una tiene algo que no ve.
 *
 * Arriba, la nube con su lluvia, que es lo que ve el radar; a la derecha, el
 * otro avión, lo que ve el TCAS; abajo, la montaña, lo que ve el avisador de
 * terreno; y a la izquierda, el pitot con su funda roja y su cinta, lo que no
 * ve ninguno y se mira dando la vuelta al avión. El avión en planta, el mismo
 * del ADS-B. La cadena pasa por detrás de cada pieza, para que se lea que se
 * dan la mano. Ver `flight/puntos-ciegos.ts`.
 */
const PUNTOS_CIEGOS = icono(`
  <circle cx="12" cy="12" r="7.6" fill="none" stroke="currentColor" stroke-width="1.3"
          stroke-dasharray="2.2 1.3" />
  <circle class="senal__hueco" cx="12" cy="4.4" r="4.3" />
  <path d="M8.4 5.6 a1.8 1.8 0 0 1 0.3 -3.5 a2.7 2.7 0 0 1 5.1 -0.9 a2 2 0 0 1 1.9 4.4 Z" />
  <path d="M9.9 6.9 l-0.4 1 M12.1 6.9 l-0.4 1 M14.3 6.9 l-0.4 1" fill="none" stroke="currentColor"
        stroke-width="1" stroke-linecap="round" />
  <circle class="senal__hueco" cx="19.6" cy="12" r="4.3" />
  <g transform="translate(19.6 12) scale(0.31) translate(-12 -12)">${AVION_EN_PLANTA}</g>
  <circle class="senal__hueco" cx="12" cy="19.6" r="4.3" />
  <path d="M7.6 22.8 L10.9 16 L12.5 18.8 L13.7 17.2 L16.4 22.8 Z" />
  <circle class="senal__hueco" cx="4.4" cy="12" r="4.3" />
  <path d="M1.2 8.6 H8 M6.6 8.6 V11.6 M3 11.6 H7.4" fill="none" stroke="currentColor" stroke-width="1.2"
        stroke-linecap="round" />
  <rect class="senal__roja" x="1" y="10.4" width="3" height="2.4" rx="0.8" />
  <path class="senal__roja" d="M1.6 12.6 L1.2 16.4 L2.4 15.6 L3.4 16.6 L3.2 12.6 Z" />
  <path d="M9.6 12.2 Q12 10.1 14.4 12.2 Q12 14.3 9.6 12.2 Z" />
  <circle class="senal__hueco" cx="12" cy="12.2" r="0.9" />
  <path d="M10 14.2 L14 10.2" fill="none" stroke="currentColor" stroke-width="1.1"
        stroke-linecap="round" class="senal__tachon" />
`);

/**
 * Mirar antes de entrar en una pista sin torre: **la manga**.
 *
 * En la pista de hierba de casa no hay lámpara que esperar. Lo que se hace es
 * mirar: de dónde viene el viento, que no haya animales y que la pista esté
 * libre. La manga es lo primero y lo que más se ve desde la cabecera, y es el
 * mismo cono a rayas que hay plantado junto a la pista: quien no lee ve la
 * tarjeta, levanta la vista y lo encuentra.
 */
const MANGA = icono(`
  <rect x="3" y="2.5" width="2.2" height="19" rx="1.1" />
  <path d="M5.2 4.2 L21 7 V11.4 L5.2 14.2 Z" />
  <path class="senal__hueco" d="M9.6 5 L12.4 5.5 V13 L9.6 13.4 Z" />
  <path class="senal__hueco" d="M15.4 6 L18 6.5 V11.9 L15.4 12.4 Z" />
`);

/**
 * **El calor que alarga la carrera**: un termómetro casi lleno y, al lado,
 * la pista con una flecha que se estira.
 *
 * Termómetro porque es el dibujo del calor en cualquier parte del mundo, y la
 * flecha sobre la raya del suelo porque lo que se alarga es el trozo de pista
 * que el avión se come antes de irse al aire. Ver `decirElCalor` en `game.ts`.
 */
const CALOR = icono(`
  <path d="M4.6 4.2 a2.2 2.2 0 0 1 4.4 0 V12.6 a3.9 3.9 0 1 1 -4.4 0 Z" />
  <path class="senal__hueco" d="M6.1 3.4 h1.4 v2.8 h-1.4 Z" />
  <path d="M12.2 11.4 h8.2" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linecap="round" />
  <path d="M18.2 8.6 L21.4 11.4 L18.2 14.2" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M12.2 20.4 h9.2" fill="none" stroke="currentColor"
        stroke-width="2.2" stroke-linecap="round" />
`);

/**
 * **La máscara de oxígeno**, colgando de su tubo: la copa, la goma y el tubo
 * que sube al techo, que es como se ve cuando cae.
 *
 * Es el dibujo de la cabina sin aire, en la tarjeta y en la luz del panel.
 * Una máscara que cae se reconoce sin haber leído nunca el cartel de
 * seguridad, porque es el dibujo de ese cartel. Ver
 * `flight/despresurizacion.ts`.
 */
const MASCARA = icono(`
  <path d="M6.6 11.2 h10.8 l-1.7 7.2 a3.2 3.2 0 0 1 -3.1 2.5 h-1.2 a3.2 3.2 0 0 1 -3.1 -2.5 Z" />
  <path d="M6.4 12.8 q-3.6 -0.6 -3.6 -4.2 M17.6 12.8 q3.6 -0.6 3.6 -4.2" fill="none"
        stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
  <path d="M12 11 V6.2 q0 -3 3 -3.2 h4.6" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round" />
`);

/**
 * **El frío**: el termómetro casi vacío y un copo al lado.
 *
 * El mismo termómetro que el del calor, para que se lean como las dos caras
 * de lo mismo, con la columna abajo del todo. Ver `flight/lecciones-del-aire.ts`.
 */
const FRIO = icono(`
  <path d="M4.6 4.2 a2.2 2.2 0 0 1 4.4 0 V12.6 a3.9 3.9 0 1 1 -4.4 0 Z" />
  <path class="senal__hueco" d="M6.1 3.4 h1.4 v9.4 h-1.4 Z" />
  <path d="M17.2 5.4 v11.2 M12.4 8.2 l9.6 5.6 M12.4 13.8 l9.6 -5.6" fill="none"
        stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
`);

/**
 * **La milla náutica**: la Tierra de perfil, con su eje y tres paralelos, y
 * un minuto de meridiano marcado en el borde entre dos radios.
 *
 * Es el porqué de la milla dicho sin leer: un trocito de la vuelta a la
 * Tierra de norte a sur. El trozo va exagerado —un minuto de verdad no se
 * vería—, que es lo que hace cualquier lámina de libro. Ver
 * `flight/porques-de-cabina.ts`.
 */
const MILLA = icono(`
  <circle cx="11" cy="13" r="8.6" fill="none" stroke="currentColor" stroke-width="1.4" />
  <path d="M2.4 13 H19.6 M3.7 8.5 H18.3 M3.7 17.5 H18.3" fill="none" stroke="currentColor"
        stroke-width="0.8" />
  <path d="M11 2 V24" fill="none" stroke="currentColor" stroke-width="0.9" stroke-dasharray="1.3 1.1" />
  <path d="M11 13 L18.1 8.1 M11 13 L19.4 11.1" fill="none" stroke="currentColor"
        stroke-width="1.1" stroke-linecap="round" />
  <path d="M18.1 8.1 A8.6 8.6 0 0 1 19.4 11.1" fill="none" stroke="currentColor"
        stroke-width="3.4" stroke-linecap="round" />
`);

/**
 * **Los aerofrenos**: el ala con el panel levantado encima.
 *
 * Es lo que se ve por la ventanilla de un reactor al abrirlos: una tabla que
 * se pone de pie sobre el ala y frena el aire. El ala es la misma que la de
 * los flaps, para que se lean como la misma pieza con otra cosa puesta.
 */
const AEROFRENOS = icono(`
  <path d="M2.2 15.2 q6.4 -3.8 12.6 -3.1 l7 2.3 q-8.4 2 -19.6 0.8 Z" />
  <path d="M10.4 12.2 L14.8 5.2" fill="none" stroke="currentColor"
        stroke-width="2.8" stroke-linecap="round" />
  <circle cx="10.4" cy="12.2" r="1.5" />
  <path d="M17 6.4 q2.4 0.6 3.2 2.8" fill="none" stroke="currentColor"
        stroke-width="1.5" stroke-linecap="round" opacity="0.6" />
`);

/**
 * **Los aerofrenos recogidos**: el mismo panel, tumbado encima del ala, con
 * su bisagra delante. Es la palanca abajo. Que se vea la tabla y no solo el
 * ala es lo que lo separa del dibujo de los flaps, que es el borde de atrás
 * bajando: aquí lo que se mueve está **encima**.
 */
const AEROFRENOS_RECOGIDOS = icono(`
  <path d="M2.2 15.2 q6.4 -3.8 12.6 -3.1 l7 2.3 q-8.4 2 -19.6 0.8 Z" />
  <path d="M10.4 11 L17 11.6" fill="none" stroke="currentColor"
        stroke-width="2.6" stroke-linecap="round" />
  <circle cx="10.4" cy="11" r="1.5" />
`);

/**
 * **Las luces de rodaje**: el morro del avión con la luz de rodaje encendida
 * —el haz corto hacia el suelo— y la de aterrizaje apagada, un círculo hueco.
 * Es el punto de las luces de la lista de después del aterrizaje. Ver
 * `ListaDeDespuesDeAterrizar` en `flight/despues-de-aterrizar.ts`.
 */
const LUCES_DE_RODAJE = icono(`
  <path d="M1.5 10.5 h9.5 q4.5 0 6 2.6 q-1.5 2.4 -6 2.4 h-9.5 z" />
  <path d="M15.6 14.6 L22.6 18.4 L22.6 21.4 L13.8 16.2 Z" opacity="0.75" />
  <circle cx="8" cy="5.4" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6" />
  <path d="M6.2 7.2 L9.8 3.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
  <path d="M2.2 21.6 H22.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
`);

/**
 * **El transpondedor**: la caja que contesta, con sus ondas, y la pausa de
 * «en espera» encima. Es el punto del transpondedor de la misma lista: el
 * TCAS deja de vigilar en tierra, que es lo que escribe la pantalla de
 * navegación —«TCAS STBY»—.
 */
const TRANSPONDEDOR = icono(`
  <rect x="2" y="11" width="11" height="9" rx="1.6" />
  <rect class="senal__hueco" x="4.2" y="13.4" width="6.6" height="2.4" rx="0.6" />
  <path d="M15.4 13.2 q2 2.3 0 4.6 M18.2 11.4 q3.4 4.1 0 8.2" fill="none"
        stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
  <rect x="4.6" y="2.6" width="2.6" height="6" rx="0.8" />
  <rect x="8.8" y="2.6" width="2.6" height="6" rx="0.8" />
`);

/**
 * **Los aerofrenos armados**: el panel tumbado y la flecha que dice que va a
 * subir solo. Es la palanca un punto arriba, antes de aterrizar, y es el
 * dibujo de la tarjeta que la pide en la lista. Ver
 * `flight/palanca-de-aerofrenos.ts`.
 */
const AEROFRENOS_ARMADOS = icono(`
  <path d="M2.2 15.2 q6.4 -3.8 12.6 -3.1 l7 2.3 q-8.4 2 -19.6 0.8 Z" />
  <path d="M10.4 11 L17 11.6" fill="none" stroke="currentColor"
        stroke-width="2.6" stroke-linecap="round" />
  <circle cx="10.4" cy="11" r="1.5" />
  <path d="M17.6 9.2 Q17.4 5 13.2 3.6" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round" />
  <path d="M13.4 1.6 L12.2 3.9 L14.6 5.2" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
`);

/**
 * **El autofreno**: la rueda con la pinza del freno mordiendo, y las tres
 * rayas de cuánto —LO, MED y MAX—. Las rayas se encienden en el botón según
 * el selector; en la tarjeta van las tres.
 */
const AUTOFRENO = icono(`
  <circle cx="8.6" cy="12" r="6.6" />
  <circle class="senal__hueco" cx="8.6" cy="12" r="2.4" />
  <rect x="13.4" y="7.8" width="3.4" height="8.4" rx="1.4" />
  <path class="autofreno__raya" data-raya="1" d="M19.2 16.4 h3" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round" />
  <path class="autofreno__raya" data-raya="2" d="M19.2 12 h3" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round" />
  <path class="autofreno__raya" data-raya="3" d="M19.2 7.6 h3" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round" />
`);

/**
 * Una gaviota de dibujo, rellena: las dos alas en arco que se juntan en el
 * cuerpo. Es la «m» con la que se pinta un ave volando en cualquier parte del
 * mundo, pero con cuerpo: hecha de trazo fino, a este tamaño se leía como
 * olas.
 */
const gaviota = (cx: number, cy: number, ancho: number): string => {
  const a = ancho / 2;
  const alto = ancho * 0.36;
  return `<path d="M${cx - a} ${cy + alto * 0.35}
    Q${cx - a * 0.5} ${cy - alto} ${cx} ${cy}
    Q${cx + a * 0.5} ${cy - alto} ${cx + a} ${cy + alto * 0.35}
    Q${cx + a * 0.5} ${cy - alto * 0.25} ${cx} ${cy + alto * 0.55}
    Q${cx - a * 0.5} ${cy - alto * 0.25} ${cx - a} ${cy + alto * 0.35} Z" />`;
};

/**
 * **Aves**: tres gaviotas de distinto tamaño, que es lo que dice la torre
 * cuando avisa de una bandada en la final. Ver `flight/aviso-de-aves.ts`.
 */
const AVES = icono(`
  ${gaviota(7, 12, 10)}
  ${gaviota(17, 7.5, 8)}
  ${gaviota(15.5, 18.5, 7)}
`);

/**
 * **Aves de frente: subí.** Las aves abajo y la flecha que sube, que es la
 * maniobra entera: el ave asustada se tira hacia abajo, así que se pasa por
 * encima. Es la misma flecha del «tirá», y a propósito: es lo mismo que se
 * hace.
 */
const AVES_SUBI = icono(`
  ${gaviota(6.5, 14, 9)}
  ${gaviota(9.5, 20, 7)}
  <path d="M18.4 20.4 V3.8 M15.2 7.2 L18.4 3.4 L21.6 7.2" fill="none"
        stroke="currentColor" stroke-width="2.4" stroke-linecap="round"
        stroke-linejoin="round" />
`);

/**
 * **El mando que se acaba de conectar, y cuál es**: el de consola o el
 * joystick de vuelo. Es la respuesta, sin leer, a «¿lo ha visto?»: el juego
 * reconoce el aparato por su nombre y lee cada uno con su reparto —ver
 * `flight/mandos-fisicos.ts`—, y lo que se ve es eso mismo.
 *
 * - **El de consola**, de frente: el cuerpo con sus dos asas, la cruceta a la
 *   izquierda y los botones a la derecha, que es como lo dibuja cualquiera.
 * - **El joystick**, de lado: la base, el mango de pie con su gatillo y, a la
 *   izquierda, la palanca de gases, que es lo que tiene un HOTAS y no tiene
 *   un mando de consola —el nombre lo dice: *hands on throttle and stick*—.
 */
const MANDO_DE_CONSOLA = icono(`
  <path d="M7 7h10a4.5 4.5 0 0 1 4.4 3.6l1.1 5.6a2.6 2.6 0 0 1-4.5 2.2L15.6 16H8.4L6 18.4
           a2.6 2.6 0 0 1-4.5-2.2l1.1-5.6A4.5 4.5 0 0 1 7 7Z" />
  <path class="senal__hueco" d="M6.3 9.6h1.4v1.3H9v1.4H7.7v1.3H6.3v-1.3H5v-1.4h1.3Z" />
  <circle class="senal__hueco" cx="16.2" cy="12.4" r="1" />
  <circle class="senal__hueco" cx="18.3" cy="10.5" r="1" />
`);
const MANDO_JOYSTICK = icono(`
  <rect x="1" y="17.6" width="22" height="4.4" rx="1.2" />
  <rect x="14.3" y="12" width="1.6" height="6" />
  <rect x="12.6" y="2.6" width="5" height="10" rx="2.4" />
  <rect x="11.4" y="6.2" width="1.6" height="2.6" rx="0.6" />
  <rect x="3" y="14.4" width="5.4" height="3.6" rx="0.8" />
  <rect x="4.6" y="8" width="2.2" height="6.8" rx="1.1" />
`);

/**
 * **Lo de la misión de Teno**: el faro, la gente y posarse en un sitio.
 *
 * El faro es lo que se busca —una torre con su linterna y los dos haces—, la
 * gente es lo que se va a buscar, y posarse es bajar derecho a un llano, que
 * es lo que hace un helicóptero y no un avión. Los mismos dibujos que la
 * lista de la misión: un significado, un dibujo. Ver `ui/pantalla-mision.ts`.
 */
const FARO = icono(`
  <path d="M9.6 21.5 L10.6 9.6 H13.4 L14.4 21.5 Z" />
  <rect x="9.6" y="5.6" width="4.8" height="3.2" rx="0.6" />
  <path d="M10.2 5.6 L12 3 L13.8 5.6 Z" />
  <path d="M8.6 6.4 L2.4 4.6 V9.2 Z M15.4 6.4 L21.6 4.6 V9.2 Z" opacity="0.55" />
  <path d="M4 21.5 H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" />
`);
const GENTE = icono(`
  <circle cx="8" cy="6.2" r="2.7" />
  <path d="M3.6 20.5 V15 a4.4 4.4 0 0 1 8.8 0 V20.5 Z" />
  <circle cx="16.6" cy="8" r="2.3" />
  <path d="M12.9 20.5 V16.2 a3.7 3.7 0 0 1 7.4 0 V20.5 Z" />
`);
const POSARSE = icono(`
  <path d="M2.5 20.5 h19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none" />
  <ellipse cx="12" cy="17.2" rx="7.2" ry="2.1" fill="none" stroke="currentColor" stroke-width="1.9" />
  <path d="M12 2.6 V12.4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none" />
  <path d="M7.6 9.2 L12 14 L16.4 9.2 Z" />
`);

/**
 * Todos los dibujos, por su nombre.
 *
 * Se exporta para poder comprobar la única regla que tienen en común: **cada
 * uno es un `<svg>` entero**. Suena a perogrullada y no lo es — `TIRAR` se
 * escribió sin envolver y durante meses la señal de levantar el morro fue un
 * recuadro naranja vacío.
 */
/**
 * **Los del helicóptero, con su forma**: en vuelo la señal los pinta con la
 * del aparato de hoy, que le pone el HUD (`forma`). Ver `dibujoDeHoy`.
 */
const DEL_HELICOPTERO: Readonly<Record<string, (forma: FormaDeHelicoptero) => string>> = {
  "helicoptero-sin-motor": HELICOPTERO_SIN_MOTOR,
  "ciclico-adelante": CICLICO_ADELANTE,
  "helicoptero-quieto": HELICOPTERO_QUIETO,
  "helicoptero-sube": HELICOPTERO_SUBE,
  "helicoptero-baja": HELICOPTERO_BAJA,
  "helicoptero-par": HELICOPTERO_PAR,
  "efecto-suelo": EFECTO_SUELO,
  "helicoptero-bien": HELICOPTERO_BIEN,
  "gas-mas-rotor": (forma) => motorMas("rotor", forma),
  "gas-menos-rotor": (forma) => motorMenos("rotor", forma),
};

/**
 * **Y en la lista, sin aparato**: la del JAZ 70, el helicóptero de la flota.
 * Solo para lo que pinta un dibujo suelto por su nombre (`dibujoEn`); en
 * vuelo, cada uno sale con la suya.
 */
const FORMA_SIN_APARATO = formaDe(SUPER_PUMA);

export const DIBUJOS = {
  llave: LLAVE,
  faro: FARO,
  gente: GENTE,
  posarse: POSARSE,
  "mando-consola": MANDO_DE_CONSOLA,
  "mando-joystick": MANDO_JOYSTICK,
  "pitot-tapado": PITOT_TAPADO,
  helice: HELICE,
  reactor: REACTOR,
  amarillo: RAYA,
  mano: MANO,
  manga: MANGA,
  nopara: NO_PARAR,
  verde: VERDE,
  "media-vuelta": MEDIA_VUELTA,
  "pista-de-hoy": PISTA_DE_HOY,
  "decidido-antes": DECIDIDO_ANTES,
  zona: ZONA,
  remolque: REMOLQUE,
  "tractor-a-la-raya": TRACTOR_A_LA_RAYA,
  pasador: PASADOR,
  "marcha-atras": MARCHA_ATRAS,
  baliza: BALIZA,
  "vuelta-derecha": vueltaEntera(false),
  "vuelta-izquierda": vueltaEntera(true),
  eje: EJE,
  motor: MOTOR,
  "motor-parado": MOTOR_PARADO,
  "helicoptero-sin-motor": HELICOPTERO_SIN_MOTOR(FORMA_SIN_APARATO),
  "reactor-parado": REACTOR_PARADO,
  "pie-izquierdo": pedal("izquierdo"),
  "pie-derecho": pedal("derecho"),
  "reventon-izquierda": reventon("izquierda"),
  "reventon-derecha": reventon("derecha"),
  "freno-suave": FRENO_SUAVE,
  "para-en-la-pista": PARA_EN_LA_PISTA,
  "goma-suelta": GOMA_SUELTA,
  "ave-izquierdo": motorConAve("izquierdo"),
  "ave-derecho": motorConAve("derecho"),
  "parabrisas-con-ave": PARABRISAS_CON_AVE,
  "palanca-atras-izquierda": palancaDeGases("izquierda", "atras"),
  "palanca-atras-derecha": palancaDeGases("derecha", "atras"),
  "palanca-media-izquierda": palancaDeGases("izquierda", "media"),
  "palanca-media-derecha": palancaDeGases("derecha", "media"),
  // Y sostener la velocidad de un motor es `velocidad`, la de la marca que toca.
  bomberos: BOMBEROS,
  ala: ALA,
  senda: SENDA,
  descenso: DESCENSO,
  subida: SUBIDA,
  crucero: CRUCERO,
  nivelar: NIVELAR,
  cota: COTA,
  velocidad: VELOCIDAD,
  corregido: CORREGIDO,
  gafas: GAFAS,
  flaps: FLAPS,
  compensador: COMPENSADOR,
  tren: TREN,
  "tren-en-el-suelo": TREN_EN_EL_SUELO,
  tormenta: TORMENTA,
  "aguja-adf": agujaDelAdf(0),
  "aguja-a-la-izquierda": agujaDelAdf(-25),
  "aguja-a-la-derecha": agujaDelAdf(25),
  /*
   * **Cada uno, del lado en que está la barra de verdad** (H26f): con uno solo
   * a la izquierda, en Fuerteventura con el alisio la tarjeta decía «el radial
   * queda de ese lado» con la barra dibujada al otro. Se elige con
   * `dibujoDelCdi`, por el signo de la desviación.
   */
  "cdi-a-la-izquierda": cdiDelVor(-7, "FROM"),
  "cdi-a-la-derecha": cdiDelVor(7, "FROM"),
  "cdi-from": cdiDelVor(0, "FROM"),
  "cdi-to": cdiDelVor(0, "TO"),
  // «Interceptar un radial»: la barra viniendo hacia el centro, y la que lo cruzó y se va. Ver `interceptar-un-radial.ts`.
  "cdi-viniendo-de-la-izquierda": cdiDelVor(-3.5, "FROM", 1),
  "cdi-viniendo-de-la-derecha": cdiDelVor(3.5, "FROM", -1),
  "cdi-pasada-a-la-izquierda": cdiDelVor(-3.5, "FROM", -1),
  "cdi-pasada-a-la-derecha": cdiDelVor(3.5, "FROM", 1),
  // «Dos radiales que se cortan»: las dos rayas y el fijo. Ver `dos-radiales.ts`.
  "cruce-de-radiales": CRUCE_DE_RADIALES,
  // «Apuntá al viento»: el camino que se va de lado, el que sale derecho y el de la calma. Ver `deriva.ts`.
  "deriva-a-la-izquierda": deriva(-1, false),
  "deriva-a-la-derecha": deriva(1, false),
  "deriva-corregida-a-la-izquierda": deriva(-1, true),
  "deriva-corregida-a-la-derecha": deriva(1, true),
  "deriva-en-calma": deriva(0, false),
  // La final con viento cruzado: torcido sobre la raya, enderezado y con el ala baja. Ver `final-con-viento-cruzado.ts`.
  "cangrejo-viento-izquierda": cangrejo(-1, false),
  "cangrejo-viento-derecha": cangrejo(1, false),
  "cangrejo-enderezado-izquierda": cangrejo(-1, true),
  "cangrejo-enderezado-derecha": cangrejo(1, true),
  "ala-baja-viento-izquierda": alaBaja(-1),
  "ala-baja-viento-derecha": alaBaja(1),
  // «Rumbo de noche»: el río con el sol que se pone, la rosa con su marca y el río entre las luces. Ver `rumbo-de-noche.ts`.
  "rumbo-rio": RUMBO_RIO,
  "rumbo-en-la-marca": rosaDeNoche(0),
  "rumbo-se-va-a-la-derecha": rosaDeNoche(24),
  "rumbo-se-va-a-la-izquierda": rosaDeNoche(-24),
  "rumbo-llegaste": RUMBO_LLEGASTE,
  // «Rumbo y reloj»: el plan con su reloj, y dónde quedó el pueblo al llegar a cero. Ver `estima.ts`.
  "estima-rumbo": estima("rumbo"),
  "estima-debajo": estima("debajo"),
  "estima-a-la-derecha": estima("derecha"),
  "estima-a-la-izquierda": estima("izquierda"),
  "estima-delante": estima("delante"),
  "estima-detras": estima("detras"),
  // «El altímetro miente»: la aguja que miente frente al cerro, la verdad y la rueda. Ver `el-altimetro-miente.ts`.
  "altimetro-miente": ALTIMETRO_MIENTE,
  "altimetro-verdad": ALTIMETRO_VERDAD,
  "altimetro-rueda": ALTIMETRO_RUEDA,
  /*
   * «La brújula baila»: las dos agujas iguales; la marca a la derecha para
   * virar; virando, la de la brújula atrás o delante de la del direccional; y
   * derecho, la del direccional quieta y la de la brújula temblando. Ver
   * `brujula-que-baila.ts`.
   */
  "brujula-las-dos": dosAgujas({ brujula: 0, direccional: 0 }),
  "brujula-virar": dosAgujas({ brujula: 0, direccional: 0, marca: 90 }),
  "brujula-se-atrasa": dosAgujas({ brujula: 12, direccional: 50, miente: true, marca: 90 }),
  "brujula-se-adelanta": dosAgujas({ brujula: 88, direccional: 50, miente: true, marca: 90 }),
  "brujula-baila": dosAgujas({ brujula: 0, direccional: 0, baila: true, marca: 0 }),
  /*
   * «Poné en hora el giróscopo»: las dos iguales; el direccional que se fue,
   * en ámbar, con la brújula derecha; su perilla para girarlo; y las dos
   * iguales otra vez, con la perilla. Ver `giroscopo-en-hora.ts`.
   */
  "giroscopo-se-fue": dosAgujas({ brujula: 0, direccional: -26, seFue: true }),
  "giroscopo-perilla": dosAgujas({ brujula: 0, direccional: -26, seFue: true, perilla: true }),
  "giroscopo-puesto": dosAgujas({ brujula: 0, direccional: 0, perilla: true }),
  /*
   * «Aterrizar con las agujas»: el localizador a tope de cada lado con la
   * senda todavía arriba, viniendo hacia el centro, la senda arriba con el
   * localizador ya cogido, y las dos en cruz. Ver `ils-con-agujas.ts` y
   * `dibujoDelIls`.
   */
  "ils-a-la-izquierda": cdiDelIls(-7, 7),
  "ils-a-la-derecha": cdiDelIls(7, 7),
  "ils-viniendo-de-la-izquierda": cdiDelIls(-3.5, 7, 1),
  "ils-viniendo-de-la-derecha": cdiDelIls(3.5, 7, -1),
  "ils-senda-arriba": cdiDelIls(0, 5),
  "ils-en-cruz": cdiDelIls(0, 0),
  sobrevelocidad: SOBREVELOCIDAD,
  calor: CALOR,
  frio: FRIO,
  milla: MILLA,
  mascara: MASCARA,
  aerofrenos: AEROFRENOS,
  "aerofrenos-recogidos": AEROFRENOS_RECOGIDOS,
  "aerofrenos-armados": AEROFRENOS_ARMADOS,
  "luces-de-rodaje": LUCES_DE_RODAJE,
  transpondedor: TRANSPONDEDOR,
  autofreno: AUTOFRENO,
  freno: FRENO,
  combustible: COMBUSTIBLE,
  servicio: SERVICIO,
  platos: PLATOS,
  interfono: INTERFONO,
  adsb: ADS_B,
  puntosCiegos: PUNTOS_CIEGOS,
  salida: SALIDA,
  sinVoz: SIN_VOZ,
  toma: TOMA,
  acasa: A_CASA,
  terreno: TERRENO,
  "terr-inhibit": TERR_INHIBIT,
  frustrada: FRUSTRADA,
  edificio: EDIFICIO,
  fuera: FUERA_DE_PISTA,
  corto: CORTO,
  largo: LARGO,
  duro: DURO,
  "circuito-subida": circuito("subida"),
  "circuito-cruzado": circuito("cruzado"),
  "circuito-encola": circuito("encola"),
  "circuito-base": circuito("base"),
  /*
   * **Y el mismo circuito en espejo, para los campos que lo publican por la
   * derecha.** El dibujo era siempre el de la izquierda, y en La Gomera, que
   * vuela el de la 09 por el sur y sobre el mar, la tarjeta de la frustrada
   * señalaba la isla. Ver `circuitoPublicado` en `world/scenarios.ts`.
   */
  "circuito-derecha-subida": circuito("subida", true),
  "circuito-derecha-cruzado": circuito("cruzado", true),
  "circuito-derecha-encola": circuito("encola", true),
  "circuito-derecha-base": circuito("base", true),
  tirar: TIRAR,
  "nariz-arriba": NARIZ_ARRIBA,
  "nariz-abajo": NARIZ_ABAJO,
  "ciclico-adelante": CICLICO_ADELANTE(FORMA_SIN_APARATO),
  "helicoptero-quieto": HELICOPTERO_QUIETO(FORMA_SIN_APARATO),
  "helicoptero-sube": HELICOPTERO_SUBE(FORMA_SIN_APARATO),
  "helicoptero-baja": HELICOPTERO_BAJA(FORMA_SIN_APARATO),
  "helicoptero-par": HELICOPTERO_PAR(FORMA_SIN_APARATO),
  "efecto-suelo": EFECTO_SUELO(FORMA_SIN_APARATO),
  "helicoptero-bien": HELICOPTERO_BIEN(FORMA_SIN_APARATO),
  /*
   * **Más gas y menos gas**: el motor de este avión con su flecha, el mismo
   * dibujo que llevan los botones del gas. Un dibujo, un significado: lo que
   * pide la tarjeta es justo el botón que hay que tocar. Hélice en los de
   * hélice y reactor en los reactores, como el de arrancar: ver `motor`. Y el
   * helicóptero de perfil en el colectivo del helicóptero.
   */
  "gas-mas": motorMas("helice", null),
  "gas-menos": motorMenos("helice", null),
  "gas-mas-reactor": motorMas("chorro", null),
  "gas-menos-reactor": motorMenos("chorro", null),
  "gas-mas-rotor": motorMas("rotor", FORMA_SIN_APARATO),
  "gas-menos-rotor": motorMenos("rotor", FORMA_SIN_APARATO),
  aves: AVES,
  "aves-subi": AVES_SUBI,
  papi0: papi(0),
  papi1: papi(1),
  papi2: papi(2),
  papi3: papi(3),
  papi4: papi(4),
  apapi0: papi(0, 2),
  apapi1: papi(1, 2),
  apapi2: papi(2, 2),
  "aro-alto": ARO_ALTO,
  "aro-bajo": ARO_BAJO,
  "senalero-adelante": SENALERO_ADELANTE,
  "senalero-alto": SENALERO_ALTO,
  "senalero-izquierda": SENALERO_IZQUIERDA,
  "senalero-derecha": SENALERO_DERECHA,
  "senalero-despacio": SENALERO_DESPACIO,
  "senalero-frenos": SENALERO_FRENOS,
  "senalero-calzos": SENALERO_CALZOS,
  "senalero-cortar": SENALERO_CORTAR,
  "senalero-atras": SENALERO_ATRAS,
  /*
   * **El piloto automático suelto**: el mismo avión con la raya recta detrás
   * que lleva su botón, tachado. Que se parezcan es la mitad del aviso —lo
   * que se apagó es eso que está ahí— y por eso no se dibuja otra cosa.
   */
  "piloto-fuera": icono(`
    <path d="M3 18h18" fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round" opacity="0.5" />
    <path d="M12 4 13.4 11 21 12.6v1.6l-7.6-1.2L12 20l-1.4-6.2L3 14.2v-1.6L10.6 11Z"
          opacity="0.5" />
    <path class="senal__tachon" d="M4 20 L20 4" fill="none" stroke="currentColor"
          stroke-width="2.8" stroke-linecap="round" />
  `),
  "hito-montana-izquierda": hito("montana", "izquierda"),
  "hito-montana-derecha": hito("montana", "derecha"),
  "hito-isla-izquierda": hito("isla", "izquierda"),
  "hito-isla-derecha": hito("isla", "derecha"),
  "hito-ciudad-izquierda": hito("ciudad", "izquierda"),
  "hito-ciudad-derecha": hito("ciudad", "derecha"),
  "hito-agua-izquierda": hito("agua", "izquierda"),
  "hito-agua-derecha": hito("agua", "derecha"),
  "hito-bosque-izquierda": hito("bosque", "izquierda"),
  "hito-bosque-derecha": hito("bosque", "derecha"),
  "hito-barco-izquierda": hito("barco", "izquierda"),
  "hito-barco-derecha": hito("barco", "derecha"),
  "hito-avion-izquierda": hito("avion", "izquierda"),
  "hito-avion-derecha": hito("avion", "derecha"),
  "hito-cruz-del-sur-izquierda": hito("cruz-del-sur", "izquierda"),
  "hito-cruz-del-sur-derecha": hito("cruz-del-sur", "derecha"),
  "hito-polar-izquierda": hito("polar", "izquierda"),
  "hito-polar-derecha": hito("polar", "derecha"),
  // La raya del alisio, con la ladera verde del lado en que se ve. Ver `LADERAS`.
  "lado-verde-izquierda": ladoVerde("izquierda"),
  "lado-verde-derecha": ladoVerde("derecha"),
  // Las luces de otro avión, de noche. Ver `NOCHE`.
  "luces-de-frente": icono(`${NOCHE}
    <g class="senal__silueta">
      <rect x="1.5" y="12.3" width="21" height="1.8" rx="0.9" />
      <circle cx="12" cy="13.2" r="3.2" />
      <rect x="11.2" y="6" width="1.6" height="5.5" rx="0.6" />
      <circle cx="7.3" cy="15.2" r="1.4" />
      <circle cx="16.7" cy="15.2" r="1.4" />
    </g>
    <circle class="senal__luz-verde" cx="2.4" cy="13.2" r="2.3" />
    <circle class="senal__luz-roja" cx="21.6" cy="13.2" r="2.3" />
    <circle class="senal__luz-blanca" cx="9.6" cy="13.8" r="1.2" />
    <circle class="senal__luz-blanca" cx="14.4" cy="13.8" r="1.2" />`),
  /*
   * **Los faros que contestan a la torre de noche**, encendidos y apagados: el
   * mismo avión de frente, que es como lo ve la torre. Uno detrás del otro, dos
   * veces. Ver `contestarConLosFaros` en `game.ts` (ADR 0014, H86).
   */
  faros: faros(true),
  "faros-apagados": faros(false),
  "luces-se-aleja": icono(`${NOCHE}
    <g class="senal__silueta">
      <rect x="5" y="12.2" width="14" height="1.3" rx="0.65" />
      <circle cx="12" cy="12.8" r="2.2" />
      <rect x="11.4" y="8" width="1.2" height="4.2" rx="0.5" />
    </g>
    <circle class="senal__luz-blanca" cx="12" cy="13.2" r="1.8" />`),
  "luces-cruza-izquierda": cruzando("roja", false),
  "luces-cruza-derecha": cruzando("verde", true),
  // «El pitot se hiela»: la aguja quieta con el hielo en la boca, y la calefacción. Ver `pitot-helado.ts`.
  "pitot-helado": PITOT_HELADO,
  "pitot-calefaccion": PITOT_CALEFACCION,
  // «Se apaga el GPS»: el satélite con señal y el tachado. Ver `gps-con-apagones.ts`.
  "gps-con-senal": GPS_CON_SENAL,
  "gps-apagado": GPS_APAGADO,
  ...TRAFICO,
  ...CERCANO,
  ...RA,
  // Los sellos con nombre, para celebrarlos al ganarlos. Ver `ui/album.ts`.
  ...DIBUJOS_DE_LOS_SELLOS,
  // Las fotos de los miradores, al buscarlas y al ganarlas. Ver `ui/fotos-del-album.ts`.
  ...DIBUJOS_DE_LAS_FOTOS,
} as const;

/** Los nombres de dibujo que existen. Ver `mostrar`. */
export type DibujoDeSenal = keyof typeof DIBUJOS;

/**
 * **El indicador del ILS del lado de la aguja del localizador**: a tope o
 * viniendo, por el signo de lo que marca (`leerNav`), como `dibujoDelCdi`.
 */
export function dibujoDelIls(como: "a-tope" | "viniendo", desviacion: number): DibujoDeSenal {
  const lado = desviacion >= 0 ? "derecha" : "izquierda";
  return como === "a-tope" ? `ils-a-la-${lado}` : `ils-viniendo-de-la-${lado}`;
}

/** Cómo va la barra del CDI: a tope, viniendo hacia el centro o pasada al otro lado. */
export type ComoVaLaBarra = "a-tope" | "viniendo" | "pasada";

/**
 * **El CDI de la tarjeta, con la barra del lado en que está**: `desviacion`,
 * la de `leerNav`, positiva a la derecha. Lo que dice la tarjeta —«el radial
 * queda de ese lado»— lo dice señalando: si el dibujo lleva la barra al otro
 * lado, enseña lo contrario de lo que pasa, y quien no lee solo tiene el
 * dibujo. Viniendo, la barra está del lado de donde viene; pasada, del lado
 * al que se fue.
 */
export function dibujoDelCdi(como: ComoVaLaBarra, desviacion: number): DibujoDeSenal {
  const derecha = desviacion >= 0;
  if (como === "a-tope") return derecha ? "cdi-a-la-derecha" : "cdi-a-la-izquierda";
  if (como === "viniendo") return derecha ? "cdi-viniendo-de-la-derecha" : "cdi-viniendo-de-la-izquierda";
  return derecha ? "cdi-pasada-a-la-derecha" : "cdi-pasada-a-la-izquierda";
}

/**
 * El mismo dibujo, colocado dentro de otro SVG.
 *
 * Existe porque el panel de avisos del cuadro de mandos es un SVG y sus luces
 * eran **rectángulos de color y nada más** en el peldaño de los pequeños. Se
 * preguntó exactamente eso, con una foto de la banda roja: «¿qué significa la
 * banda roja?». Y no significaba nada — no había con qué saberlo.
 *
 * La escalera lo tiene escrito desde el principio: **el dibujo va en los
 * cuatro peldaños**, la palabra desde el segundo. Un color solo no es un
 * canal; es un color. Ver `flight/escalera.ts`.
 *
 * Un `<svg>` anidado con su propio `viewBox` es SVG de manual y escala el
 * dibujo de veinticuatro a lo que se le diga sin tocar ni una ruta.
 */
export function dibujoEn(
  nombre: DibujoDeSenal,
  x: number,
  y: number,
  lado: number,
): string {
  return (DIBUJOS[nombre] ?? "").replace(
    "<svg ",
    `<svg x="${x}" y="${y}" width="${lado}" height="${lado}" `,
  );
}

/**
 * Convierte un nombre montado en caliente en uno de los que existen.
 *
 * Algunos se componen —`papi3`, `senalero-frenos`, `circuito-base`— y esos no
 * se pueden escribir en el tipo. Pasan por aquí, que es el único sitio donde
 * la cadena vuelve a ser un nombre de dibujo: si no existe, **se ve en la
 * consola en vez de salir un cuadrado vacío**, que es justo lo que hacía falta.
 */
export function comoDibujo(nombre: string): DibujoDeSenal {
  if (nombre in DIBUJOS) return nombre as DibujoDeSenal;
  if (import.meta.env.DEV)
    console.error(`señal: no hay dibujo «${nombre}»; saldrá en blanco`);
  return nombre as DibujoDeSenal;
}

/**
 * La tarjeta de señal del vuelo.
 *
 * Vive fuera del HUD de instrumentos a propósito: el HUD cambia de forma con
 * cada peldaño —en Guyrami no hay ni un instrumento— y esto tiene que estar
 * siempre, en todos.
 */
export class Senal {
  /**
   * Qué motor lleva el aparato de hoy. La fase de arrancar pide `"helice"` en
   * el guion, que es de todos los aviones; el dibujo que sale es el del motor
   * que lleva este. Lo pone el HUD. Ver `REACTOR`.
   */
  motor: Propulsion = "helice";
  /**
   * La forma del helicóptero de hoy —sus palas, sus patines o ruedas, hacia
   * dónde se le va el morro—, o `null` en un avión. Lo pone el HUD, con el
   * motor. Ver `ui/dibujos-del-helicoptero.ts`.
   */
  forma: FormaDeHelicoptero | null = null;
  /** El dibujo de hoy: el del helicóptero, con su forma. */
  private dibujoDeHoy(dibujo: DibujoDeSenal): string {
    const nombre = this.delMotorDeHoy(dibujo);
    const delHelicoptero = DEL_HELICOPTERO[nombre];
    if (delHelicoptero && this.forma) return delHelicoptero(this.forma);
    return DIBUJOS[nombre] ?? "";
  }
  /**
   * El dibujo del motor que lleva **este** avión: la hélice o el reactor, y
   * los del gas con el suyo.
   */
  private delMotorDeHoy(dibujo: DibujoDeSenal): DibujoDeSenal {
    if (this.motor === "rotor") {
      if (dibujo === "gas-mas") return "gas-mas-rotor";
      if (dibujo === "gas-menos") return "gas-menos-rotor";
      return dibujo;
    }
    if (this.motor !== "chorro") return dibujo;
    if (dibujo === "helice") return "reactor";
    if (dibujo === "gas-mas") return "gas-mas-reactor";
    if (dibujo === "gas-menos") return "gas-menos-reactor";
    // Y el motor dormido de un reactor es su fan quieto. Ver `REACTOR_PARADO`.
    if (dibujo === "motor-parado") return "reactor-parado";
    return dibujo;
  }
  private raiz: HTMLElement | null = null;
  private caja: HTMLElement | null = null;
  private dibujo: HTMLElement | null = null;
  private texto: HTMLElement | null = null;
  private letra: HTMLElement | null = null;
  private tecla: HTMLElement | null = null;
  private actual = "";
  private queda = 0;

  /**
   * Si hay una tarjeta puesta que todavía no caducó: lo que espera turno para
   * salir —cómo se aterriza, por ejemplo— no pisa la de un paso. Las de
   * espera, que no caducan, también cuentan.
   */
  get ocupada(): boolean {
    return this.queda > 0 && !!this.caja && !this.caja.hidden;
  }
  /**
   * Lo importante que es lo que hay puesto ahora. Ver `mostrar`.
   *
   * **Existe porque la señal es una y los que escriben en ella son cinco**: el
   * plan de vuelo, el señalero, el aviso de terreno, la celebración de la
   * frustrada y el aviso de bulto. Sin orden entre ellos gana el último que
   * habla, y el último que habla no es el que más falta hace: se midió
   * volando contra un edificio y la tarjeta que salía era la de «frená».
   */
  private prioridad = 0;
  /**
   * La tarjeta de espera que no ha podido salir todavía, si hay alguna.
   *
   * **Las de espera no se descartan, se guardan.** Una tarjeta de `Infinity`
   * está pidiéndole algo a quien juega —arrancá, frená, salí de la pista— y
   * perderla deja a alguien parado sin saber qué toca, que es un fallo que ya
   * costó caro. Así que cuando llega tapada por algo más urgente se pone en
   * cola y vuelve sola en cuanto lo urgente se apaga.
   */
  private enEspera: (() => void) | null = null;
  private accion: (() => void) | null = null;

  /**
   * Es un **botón**, siempre, aunque a veces no haga nada.
   *
   * Cuando lo que toca es apretar una tecla —arrancar el motor, apagarlo—, la
   * tarjeta hace esa misma cosa al tocarla. Y no es un adorno: **en una tablet
   * no había ninguna forma de arrancar el motor**, ni una. Los mandos táctiles
   * son palanca, timón, gas y freno; el contacto no estaba.
   *
   * Además es lo más directo que hay para quien no lee: la instrucción y el
   * mando son el mismo objeto. No hay que aprender a qué tecla corresponde el
   * dibujo, porque el dibujo se pulsa.
   */
  static markup(): string {
    return `
      <button class="senal" data-hud="senal" hidden type="button" disabled>
        <span class="senal__dibujo" data-hud="senal-dibujo"></span>
        <span class="senal__tecla" data-hud="senal-tecla" hidden></span>
        <span class="senal__letra" data-hud="senal-letra" hidden></span>
        <span class="senal__texto" data-hud="senal-texto"></span>
      </button>
    `;
  }

  bind(raiz: HTMLElement): void {
    this.raiz = raiz;
    this.caja = raiz.querySelector('[data-hud="senal"]');
    this.dibujo = raiz.querySelector('[data-hud="senal-dibujo"]');
    this.texto = raiz.querySelector('[data-hud="senal-texto"]');
    this.letra = raiz.querySelector('[data-hud="senal-letra"]');
    this.tecla = raiz.querySelector('[data-hud="senal-tecla"]');
    /*
     * **Y con un segundo dedo**, que es como se toca volando: el pulgar en la
     * palanca y otro dedo en la tarjeta. Es lo mismo que les pasaba a los
     * botones del vuelo, y se resuelve igual y en el mismo sitio: ver
     * `ui/pulsar.ts`. Aquí había una copia de aquello hecha a mano —el
     * `pointerup` de los dedos que no son el primero, y el `click` de detrás
     * tragado medio segundo—, que hacía lo mismo por otro camino: no miraba
     * si el dedo que se levantaba había bajado en la tarjeta, y el ratón y el
     * primer dedo seguían esperando un `click`. Ahora es un botón más. Y el
     * `click` que llega detrás sigue sin contar dos veces: la llave del motor
     * no puede arrancar y apagar con el mismo toque.
     */
    if (this.caja) alPulsar(this.caja, () => this.accion?.());
    this.medirse();
    if (this.caja && typeof ResizeObserver !== "undefined") {
      this.observador = new ResizeObserver(() => this.medirse());
      this.observador.observe(this.caja);
    }
  }

  /**
   * **Se mide después de maquetar, no al cambiar.** Leer el alto de la
   * tarjeta justo después de escribir en ella obliga al navegador a recolocar
   * la página entera en ese momento, con todo lo que el cuadro lleva escrito
   * hasta ahí: 12 a 14 ms en el primer cuadro tras saltar a crucero con la CPU
   * ×4 (H23c, enmienda del ADR 0028). Un `ResizeObserver` llama después de
   * maquetar y antes de pintar, con las medidas ya hechas, y lo que se escribe
   * ahí se pinta en el mismo cuadro. Y llama justo cuando hace falta: al salir
   * la tarjeta, al irse —se queda en cero— y al cambiar de tamaño; si cambia
   * lo que dice y no lo que ocupa, no hay nada que volver a medir. Sin él
   * —las pruebas, un navegador viejo—, se mide en el momento, como siempre.
   *
   * Cuando la tarjeta sale, el rincón crece y el observador del HUD
   * (`medirLaBarra`), que se creó antes y llama antes, ya ha escrito
   * `--rincon-alto`: esta lectura paga entonces el estilo nuevo del HUD, que
   * el navegador rehace igual antes de pintar. No es una maquetación de más.
   */
  private observador: ResizeObserver | null = null;
  private alCambiar(): void {
    if (!this.observador) this.medirse();
  }

  /**
   * Publica lo que ocupa el rincón con esta tarjeta, para que el tutor y la
   * columna de mandos se coloquen debajo y la luz de la torre a su lado.
   *
   * **Los dos viven abajo y en medio.** La señal está ahí porque es donde ya
   * mira quien pilota —«veo unos símbolos en la esquina inferior izquierda,
   * pero poco claros y pequeños»— y el tutor, por lo mismo. Con las dos
   * puestas a la vez se solapaban: se veía el filo naranja de una asomando por
   * detrás de la otra, que es lo que tiene apilar dos cosas fijas en el mismo
   * sitio con el mismo `z-index`.
   *
   * Se resuelve como ya se resolvía el cuadro de mandos —ver `reserveForPanel`
   * en `hud.ts`—: se mide y se levanta lo que haga falta. Un número escrito a
   * mano acertaría con una tarjeta de una línea y fallaría con una de dos, y
   * las hay de las dos clases.
   */
  private medirse(): void {
    if (!this.raiz) return;
    /*
     * **Y la luz de la torre, a su lado.** Las dos hablan de lo mismo cuando
     * la torre manda irse al aire: la lámpara dice el estado y la tarjeta dice
     * qué hacer. Apiladas, con el mismo centro, se leen como una sola cosa a
     * medio tapar — y en una frustrada caían además encima del avión. La
     * lámpara se centra en el hueco que deja el rincón: `--rincon-izquierda`.
     *
     * Aquí se escribían también `--senal-alto` y `--senal-ancho`, el alto y
     * el ancho de la tarjeta sola, de cuando el tutor y la lámpara se
     * colocaban con ellos. Ya no los leía nadie —ni la hoja ni el código—, y
     * una variable que cambia en la raíz del HUD hace mirar otra vez el estilo
     * de todo lo que cuelga de ella.
     *
     * **Lo que ocupa el rincón entero** es lo que de verdad hace falta
     * fuera: la columna de mandos de la derecha se coloca debajo de él.
     *
     * Se mide aquí y no solo al montar el HUD porque el rincón **cambia de
     * alto cuando esta tarjeta sale y cuando se va**, y una medida tomada una
     * sola vez se queda vieja justo en ese momento: los mandos se quedaban
     * donde estaban y la tarjeta les caía encima. Esto se llama en las dos
     * transiciones —ver `observador`—, así que es el sitio. Ver
     * `--rincon-alto` en `hud.ts`.
     */
    escribirRincon(this.raiz);
  }

  /**
   * Enseña una señal.
   *
   * `texto` puede venir vacío: en el peldaño de los pequeños no hay palabras y
   * la tarjeta se queda solo con el dibujo, que es lo que se entiende sin
   * saber leer.
   */
  mostrar(
    /*
     * **Y el nombre del dibujo no es una cadena cualquiera: es una de éstas.**
     *
     * `DIBUJOS[dibujo] ?? ""` no falla nunca — enseña el cuadrado de color y
     * nada dentro. Así salió el aviso del tren, que se pedía con `"tren"`
     * cuando no existía ese dibujo: «el icono del tren, cuando avisa, se ve
     * vacío, es sólo el cuadrado naranja». La prueba de dibujos cubría las
     * fases del vuelo, y esto no es una fase: lo levanta el juego a mano.
     *
     * Escrito como `keyof typeof DIBUJOS`, pedir uno que no está deja de ser
     * una tarjeta en blanco y pasa a ser un error de compilación. Es la misma
     * idea que el contrato de nombres con Blender: lo que cruza dos sitios se
     * escribe una vez.
     */
    dibujo: DibujoDeSenal,
    texto: string,
    letra: string | null,
    opciones: {
      /** Segundos que dura. `Infinity` para que se quede hasta que cambie. */
      readonly segundos?: number;
      /** El nombre de la tecla que hay que apretar, si hay una. */
      readonly tecla?: string | null;
      /** Qué hace la tarjeta al tocarla. Si hay algo, es un botón de verdad. */
      readonly accion?: (() => void) | null;
      /**
       * **Si llama a tocarla**, con su filo y su latido. Sí cuando lo que
       * pide es apretar algo —arrancar, apagar—: la orden y el mando son el
       * mismo objeto. No cuando tocarla solo explica lo que dibuja, como las
       * luces del PAPI en la final: se toca como una pieza del cuadro, sin
       * que nada invite a soltar los mandos para tocarla.
       */
      readonly llama?: boolean;
      /**
       * Cuánta falta hace esto, de cero a lo que sea. Cero por defecto.
       *
       * Una tarjeta no puede tapar a otra que importe más mientras esta dure.
       * La excepción son las que **esperan a que alguien haga algo** —las de
       * `Infinity`—: esas siempre entran, porque si no se queda uno parado sin
       * saber qué toca, que es un fallo que ya costó caro una vez.
       */
      readonly prioridad?: number;
      /**
       * **Si es la línea de la lista que quedó a medias**, a la que se vuelve
       * tras una interrupción (H206): lleva la raya ámbar del lado, como la
       * línea marcada de una lista de papel. Se ve sin leer. Ver
       * `flight/lista-interrumpida.ts`.
       */
      readonly pendiente?: boolean;
    } = {},
  ): void {
    if (!this.caja || !this.dibujo) return;
    const prioridad = opciones.prioridad ?? 0;
    const espera = opciones.segundos === Infinity;
    /*
     * **Y esto vale también para las de espera**, que era el agujero.
     *
     * Se dejaba entrar a cualquier tarjeta de `Infinity` sin mirar la
     * prioridad, con el argumento de que quien espera una orden no puede
     * quedarse sin ella. Pero como esas no caducan, la primera que entrara se
     * quedaba puesta para siempre: se midió volando contra un edificio y la
     * tarjeta que había era la de «frená» de la carrera de aterrizaje
     * anterior, tapando el aviso de bulto que sí estaba saliendo.
     *
     * La orden no se pierde: se pone en cola. Ver `enEspera`.
     */
    if (prioridad < this.prioridad && this.queda > 0) {
      if (espera)
        this.enEspera = () => this.mostrar(dibujo, texto, letra, opciones);
      return;
    }
    if (!espera) this.enEspera = null;
    this.prioridad = prioridad;
    this.actual = dibujo;
    this.queda = opciones.segundos ?? 6;
    this.caja.hidden = false;
    this.dibujo.innerHTML = this.dibujoDeHoy(dibujo);

    if (this.texto) {
      this.texto.textContent = texto;
      this.texto.hidden = !texto;
    }
    if (this.letra) {
      // La letra de la calle es un dato, no una palabra: una «A» pintada en el
      // suelo se reconoce sin leer, igual que se reconoce el número de la
      // pista. Por eso se queda incluso donde no hay texto.
      this.letra.textContent = letra ?? "";
      this.letra.hidden = !letra;
    }
    if (this.tecla) {
      // La tecla, dibujada como una tecla. Es la misma pinta que tiene en la
      // pantalla de mandos, para que se reconozca sin leer una palabra.
      this.tecla.textContent = opciones.tecla ?? "";
      this.tecla.hidden = !opciones.tecla;
    }

    this.accion = opciones.accion ?? null;
    const boton = this.caja as HTMLButtonElement;
    boton.disabled = !this.accion;
    const llama = opciones.llama ?? true;
    boton.classList.toggle("senal--pulsable", !!this.accion && llama);
    boton.classList.toggle("senal--explica", !!this.accion && !llama);
    boton.classList.toggle("senal--pendiente", opciones.pendiente === true);
    this.alCambiar();
  }

  /** El aviso se apaga solo. Un cartel permanente deja de mirarse. */
  /**
   * Retira esa tarjeta si es la que está puesta.
   *
   * Es para lo que deja de ser verdad: un aviso de edificio o de terreno se
   * apaga en cuanto el avión toca tierra, porque ya no hay nada que esquivar.
   * Sin esto, la orden que venía detrás —«frená»— se quedaba en la cola
   * esperando a que caducara un aviso que ya no significaba nada.
   */
  caducar(dibujo: string): void {
    if (this.actual === dibujo) this.queda = 0;
  }

  /**
   * Quita lo que haya, sea lo que sea.
   *
   * Para cuando el vuelo se acaba de golpe: con un percance, la tarjeta que
   * hubiera puesta —«frená», «salí de la pista»— deja de tener sentido en ese
   * mismo instante, y dejarla pidiendo cosas debajo de la pantalla del final
   * es pedirle a alguien que pilote un avión que ya no se mueve.
   */
  limpiar(): void {
    this.queda = 0;
    this.prioridad = 0;
    this.enEspera = null;
    if (this.caja) this.caja.hidden = true;
    this.actual = "";
    this.alCambiar();
  }

  /** Qué hay puesto y cuánto le queda. Para el banco de pruebas. */
  get puesto(): { dibujo: string; queda: number; prioridad: number } {
    return {
      dibujo: this.actual,
      queda: this.queda,
      prioridad: this.prioridad,
    };
  }

  update(dt: number): void {
    if (!this.caja || this.caja.hidden) return;
    // `Infinity` quiere decir «hasta que cambie»: lo que está pendiente de
    // que alguien haga algo no puede desaparecer solo. Es lo que dejó a quien
    // lo probó mirando un avión parado sin saber qué hacer: la llave salía,
    // se apagaba a los seis segundos, y ya no había forma de enterarse.
    this.queda -= dt;
    if (this.queda <= 0) {
      this.caja.hidden = true;
      this.actual = "";
      this.prioridad = 0;
      this.alCambiar();
      // Y si algo se quedó esperando turno, ahora es su turno.
      const vuelve = this.enEspera;
      this.enEspera = null;
      vuelve?.();
    }
  }

  get visible(): boolean {
    return !!this.caja && !this.caja.hidden;
  }

  get presente(): boolean {
    return this.raiz !== null && this.caja !== null;
  }

  /** Qué se está enseñando ahora. Vacío si nada. */
  get mostrando(): string {
    return this.actual;
  }
}

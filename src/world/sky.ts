/**
 * Cielo, luz y hora del día.
 *
 * El cielo ocupa la mitad de la pantalla de un juego de volar y hasta ahora era
 * un degradado fijo con el sol clavado a mediodía. Eso es lo que hace que un
 * paisaje no tenga forma: **el mediodía es la única hora del día en la que no
 * hay sombras que lo cuenten.**
 *
 * Y desde que el suelo puede venir de fotografías, el cielo es enteramente
 * nuestro: las teselas fotorrealistas mandan terreno y nada más. Lo que hay
 * sobre el horizonte —el color, el sol, la bruma, las nubes y las estrellas— es
 * lo único que este juego puede dirigir de arriba abajo.
 *
 * ## Cómo se mueve el sol
 *
 * Como se mueve de verdad, en el sitio y el día del vuelo: ver `solALaHora`
 * en `cielo-de-noche.ts`, que es astronomía de posición de la de siempre
 * —Meeus, la misma de la calculadora solar de la NOAA— y la misma que pone
 * las estrellas y la Luna. A mediodía culmina **al sur en Canarias y al norte
 * en Paraguay**, en junio sube más en Tenerife y en diciembre en Asunción, y
 * amanece y anochece a la hora que toca ese día en ese sitio.
 *
 * Antes no. Salía a las seis, se ponía a las dieciocho y a mediodía pasaba
 * por un acimut escrito en cada escenario, y se daba por bueno porque «daba un
 * recorrido creíble en cualquier latitud». No lo daba: los acimuts eran de
 * brújula y el dibujo los contaba desde el sur, así que el sol culminaba al
 * norte en todos los escenarios, también en Canarias (#50). Medido: a las doce
 * en Los Rodeos estaba a setenta y dos grados de acimut, al este-nordeste, y
 * tenía que estar al sur. Un modelo de verdad no daba «el mismo dibujo con
 * más decimales»: daba el sol al otro lado del cielo.
 *
 * ## Y el color no se calcula, se elige
 *
 * Seis paletas puestas a mano en seis alturas del sol, y se interpola entre
 * ellas. Un cielo con dispersión de Rayleigh de verdad se ve mejor en una
 * captura fija y cuesta caro en una tablet; seis paletas **elegidas** dan una
 * hora del día que se reconoce, que es de lo que se trata. La diferencia entre
 * esto y lo de antes no es la física: es que antes no había ninguna decisión
 * tomada.
 *
 * **Menos el color del sol**, que sí se calcula desde el ADR 0035: es lo que
 * deja pasar el aire a esa altura, una cuenta de la CPU al poner la hora que
 * no le cuesta nada a la tarjeta. Ver `luz-del-sol.ts`. Y la bruma toma el
 * color del horizonte **en la dirección en que se mira**, como ya lo tomaban
 * el agua y el mar de la cúpula. Ver `niebla.ts`.
 */

import { UNA_PASADA } from "./una-pasada";
import {
  BackSide,
  CanvasTexture,
  ClampToEdgeWrapping,
  Color,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  Fog,
  FogExp2,
  Group,
  HemisphereLight,
  LinearFilter,
  type Material,
  Matrix3,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RedFormat,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  UniformsLib,
  UniformsUtils,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import {
  type CapaDeNubes,
  cuantoDentro,
  densidadEnLaCapa,
  type DibujoDeLaCapa,
  opacidadDeLaLamina,
  RAMPA_DE_LA_NUBE,
  ruidoDeNube,
  SE_VE_DENTRO,
  transparenciaDeLaCapa,
  umbralDeLaNube,
} from "./capa-de-nubes";
import {
  type CieloDeAhora,
  cieloDe,
  instanteDeLaHora,
  sitioDelCielo,
} from "./cielo-de-noche";
import { factorDeCurvatura } from "./curvatura";
import { hexDelSol } from "./luz-del-sol";
import { ponerNieblaDelSol } from "./niebla";
import { ponerLaNoche } from "./de-noche-sin-color";
import { cargarEstrellas, crearCieloEstrellado } from "./estrellas";
import { laLunaSale, loQueDejaVerLaLuna, luzDeLaLunaEnElJuego } from "./luz-de-la-luna";
import {
  CIELO_NATURAL_EN_EL_JUEGO,
  COLOR_DEL_RESPLANDOR,
  CUANTAS_PRINCIPALES,
  crearResplandorParaElCielo,
  GLSL_DEL_RESPLANDOR,
  KM_POR_GRADO,
  loQueCruzaLaCapa,
  loQueDejaPasarLaCapa,
  luzEnLaCapa,
  pintarLuzDeLaCapa,
  ponerResplandor,
} from "./resplandor-de-ciudades";
import { encendidoSegunElSol } from "./luces-de-rodadura";
import {
  brilloDelCentro,
  direccionDeLaNube,
  glslDeLaNube,
  HASTA_EL_D25,
  NUBE_GRANDE,
  NUBE_PEQUENA,
  type NubeDelCatalogo,
} from "./nubes-de-magallanes";
import type { Scenario } from "./scenarios";

/*
 * **La dirección se mide desde el centro de la cúpula, no desde el origen.**
 *
 * Esto decía `modelMatrix * position` y le pasaba al fragmento la posición en
 * el mundo. Suena inofensivo y es el fallo entero: la cúpula **viaja con la
 * cámara** —ver `updateSky`, que le copia la posición cada fotograma— así que
 * lo que llegaba era «dónde está este trozo de cielo en el mapa», no «hacia
 * dónde hay que mirar para verlo». Normalizado, eso es la dirección desde el
 * origen del escenario, y el avión no está en el origen del escenario: está a
 * cinco o diez kilómetros. La cuenta del cielo entero salía torcida esos
 * grados.
 *
 * Lo que se veía: el degradado del horizonte inclinado, y el sol **dibujado
 * donde no está** — «el sol, literalmente, debajo del horizonte». No era una
 * mancha rara ni una nube: era el sol, en el sitio equivocado, con su disco
 * más apagado que el resplandor que lo rodea.
 *
 * La esfera es de radio uno, así que su vértice **es** la dirección.
 *
 * Y con ella se fue el `offset`, que sumaba 0,12 a la dirección antes de
 * normalizarla. Sobre una esfera unidad eso levanta el cielo unos siete
 * grados —o sea, **pinta el sol siete grados más abajo de donde está**, que es
 * la misma avería que se viene a arreglar—. Sobre una de dieciséis mil metros
 * de radio, que es lo que había, no hacía absolutamente nada. Llevaba meses
 * siendo un cero, así que quitarlo no cambia lo que se ve; dejarlo puesto
 * ahora sí lo habría cambiado, y para peor.
 */
const VERTEX_SHADER = /* glsl */ `
  varying vec3 vDireccion;
  void main() {
    vDireccion = position;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    /*
     * **Y en el fondo de todo**, a la profundidad del plano lejano. La cúpula
     * se pinta la última de lo opaco —ver \`createSky\`— y así la tarjeta la
     * descarta, sin calcularla, en cada píxel que ya tapó algo: la cabina, el
     * avión, las islas. Con su radio de verdad —el del escenario, veinte
     * kilómetros en Gran Canaria— taparía el relieve que queda más lejos.
     */
    gl_Position.z = gl_Position.w;
  }
`;

/*
 * **El sol, del tamaño que se ve.** El de verdad mide medio grado; este,
 * uno y medio, que en un teléfono son unos diez píxeles y se sigue
 * reconociendo como un disco. Era de cinco —`smoothstep(0.9986, 0.9994)`
 * sobre el coseno—, diez veces el real, y un sol de ese tamaño no se pone:
 * tarda veinte minutos en hundirse detrás del mar.
 *
 * Se mide con la cuerda —`length(dir - sol)`— y no con el coseno: a estos
 * ángulos la cuerda **es** el ángulo en radianes, y el coseno se aprieta
 * tanto contra el uno que en coma flotante de 32 bits el borde saldría a
 * escalones.
 */
const RADIO_DEL_SOL = ((0.75 * Math.PI) / 180).toFixed(6);
const BORDE_DEL_SOL = ((0.08 * Math.PI) / 180).toFixed(6);

/**
 * **El aire rasante y el sol pegado al horizonte**: hasta dónde llega, lo que
 * deja pasar de cada color, cuánto apaga, y lo más claro que tiene que salir
 * el disco frente al cielo que lo rodea. Son los números de `aireRasante` y
 * `conElSol` en el fragmento y de sus gemelas en TypeScript, que existen para
 * poder comprobar las reglas sin tarjeta gráfica. Ver `sky.test.ts`.
 */
export const SOL_RASANTE = {
  /**
   * Los últimos grados sobre el horizonte que se ve, en radianes: tres. Es
   * donde la luz que llega cruza tanto aire que se nota lo que le quita.
   */
  ancho: 0.05,
  /**
   * Lo que pasa de cada canal pegado al horizonte: el aire rasante se queda
   * antes con el azul que con el verde, y con el verde antes que con el
   * rojo. Es lo que enrojece al sol que se pone.
   */
  paso: [1.0, 0.5, 0.2] as const,
  /** Cuánto se apaga ahí la luz que pasa, de cero a uno: la bruma. */
  velo: 0.5,
  /**
   * **El suelo**: el disco sale siempre al menos esto de veces más claro que
   * el cielo de detrás, en luminancia y después de que la pantalla recorte.
   */
  masClaro: 1.2,
  /**
   * Hacia dónde se aclara el disco cuando no llega al suelo: un amarillo
   * quemado, lo que sale en cualquier foto de un sol poniéndose, del crema
   * del sol alto al dorado del que toca el mar.
   */
  quemadoAlto: [1.0, 0.96, 0.82] as const,
  quemadoRasante: [1.0, 0.88, 0.3] as const,
  /**
   * Y si ni así llega —un cielo casi blanco alrededor—, el último paso: un
   * blanco con algo de amarillo, que el sol no se vuelve azul por aclararse.
   */
  blanco: [1.0, 1.0, 0.8] as const,
} as const;

/**
 * **Desde dónde el agua ya no deja ver nada detrás**, m al ojo: ver la
 * transparencia de `FRAGMENTO_DEL_AGUA`. La cúpula no calcula el mar que el
 * agua tapa del todo, así que los dos programas leen el mismo número.
 */
export const AGUA_OPACA_DESDE = 6000;

/**
 * **Dónde deja la cúpula de fiarse del agua**: en esta fracción de la
 * distancia al horizonte. Más allá calcula su mar entero, porque el disco de
 * agua reparte la curva en recta y su horizonte queda una fracción de píxel
 * por debajo del de verdad. Con el sesenta por ciento, la franja que calcula
 * mide lo que baja el horizonte por 0,13: tres píxeles desde ocho mil pies,
 * uno desde trescientos metros, y siempre más que lo que se equivoca el
 * disco. Ver `sky.test.ts`.
 */
export const FRANJA_DEL_HORIZONTE = 0.6;

/**
 * **La niebla que no se ve**: por debajo de esto el mar no se mezcla con la
 * bruma, que costaría calcular el cielo del horizonte otra vez en ese píxel
 * para moverlo menos de medio escalón de color. Es lo que pasa en todo el
 * mar de debajo del avión.
 */
const NIEBLA_QUE_NO_SE_VE = (1 / 512).toFixed(6);

/** La luminancia de un color lineal, con los pesos de sRGB. */
const LUMINANCIA = [0.2126, 0.7152, 0.0722] as const;

const v3 = (c: readonly number[]): string =>
  `vec3(${c.map((x) => x.toFixed(4)).join(", ")})`;

/*
 * **El cielo, el mar y la bruma, en una sola cuenta que comparten.**
 *
 * La cúpula por debajo del horizonte era cielo: el mismo color del horizonte
 * y, hasta hace nada, el halo del sol. Desde el suelo no se ve, porque el mar
 * la tapa. Desde ocho mil pies sí: el agua se acaba a doscientos kilómetros,
 * y entre ese borde y el horizonte queda una franja de cúpula que no es mar
 * —«el sol apareciendo por debajo del horizonte»—. Apagar el halo ahí abajo
 * lo dejó en una franja lisa de otro color, que sigue siendo una costura.
 *
 * Así que por debajo del horizonte **la cúpula pinta mar**: el mismo que el
 * plano de agua, con la misma cuenta de color y la misma niebla, prolongado
 * hasta el infinito. Y la niebla no es un gris plano: es el horizonte con el
 * resplandor del sol, que es lo que tiene la bruma de verdad cuando se mira
 * hacia donde se pone. Como la niebla del mar se evalúa en la horizontal y
 * el cielo justo encima del horizonte es exactamente eso, mar y cielo se
 * tocan sin costura: la línea del horizonte la dibuja el agua que se acerca,
 * no un cambio de color.
 *
 * El plano de agua usa estas mismas funciones —ver `materialDelAgua`—, y eso
 * es lo que hace que su borde no se vea: a partir de él la cúpula sigue
 * pintando lo mismo.
 */
const GLSL_COMUN = /* glsl */ `
  uniform vec3 horizonColour;
  uniform vec3 horizonSolColour;
  uniform vec3 zenithColour;
  uniform vec3 sunColour;
  uniform vec3 sunDirection;
  uniform float haloFuerza;
  uniform float cinturon;
  uniform vec3 colorDelAgua;
  uniform float luzDelSol;
  uniform vec3 luzDeRelleno;
  // 1/2R, o cero con la Tierra plana. Ver \`world/curvatura.ts\`.
  uniform float curvatura;
  uniform float nivelDelMar;
  /*
   * **Dónde está el horizonte del mar visto desde aquí**: su pendiente hacia
   * abajo, √(2h/R), y el seno del ángulo. A ras de agua es cero, a ocho mil
   * pies son 1,6°. Es la misma parábola con la que el vértice baja lo
   * lejano, así que el mar de la cúpula y el del plano de agua acaban en la
   * misma línea. Se calculan una vez por fotograma —ver \`updateSky\`— y no
   * en cada píxel de una cúpula que ocupa la pantalla entera.
   */
  uniform float pendienteDelHorizonte;
  uniform float senoDelHorizonte;
  /*
   * **Dentro de la nube**, de 0 a 1, y su color, en lineal. Dentro no hay
   * cielo ni horizonte: hay gris, y el cielo y la bruma del mar se van a él.
   * Ver \`alPaso\` en \`createSky\`.
   */
  uniform float enLaNube;
  uniform vec3 colorDeLaNube;

  /*
   * La altura de una dirección **contada desde el horizonte que se ve**, no
   * desde la horizontal. El degradado, el calor del ocaso y el cinturón de
   * Venus van pegados al horizonte porque son aire rasante; desde arriba el
   * horizonte baja, y el cielo tiene que empezar donde acaba el mar y no un
   * grado y medio más arriba, dejando una franja lisa entre los dos.
   */
  float sobreElHorizonte(vec3 dir) {
    return (dir.y + senoDelHorizonte) / (1.0 + senoDelHorizonte);
  }

  /*
   * **El aire rasante**: cuánto de pegado al horizonte que se ve está algo
   * que se mira a esa altura, de cero —tres grados o más por encima— a uno
   * —en la línea del mar—, y lo que deja pasar de la luz del sol que llega
   * desde ahí.
   *
   * La luz del sol que llega rasante ha cruzado cuarenta veces más aire que
   * la de mediodía, y el aire se queda con el azul, con casi todo el verde y
   * con buena parte del rojo. **Y no solo la del disco**: el resplandor que
   * lo rodea es esa misma luz desviada un poco por el camino, y cruza el
   * mismo aire. Con el disco enrojecido y su halo sin enrojecer, el cielo de
   * alrededor del sol pegado al mar era un amarillo pálido, más claro que
   * cualquier sol naranja, y al disco no le quedaba más remedio que salir
   * todavía más pálido para verse. Así el sol que se hunde se hunde en un
   * horizonte naranja, y el disco puede ser naranja y seguir siendo lo más
   * claro de su cielo.
   */
  float rasanteEn(float alto) {
    return 1.0 - smoothstep(0.0, ${SOL_RASANTE.ancho.toFixed(4)}, alto);
  }
  vec3 aireRasante(float rasante) {
    return mix(vec3(1.0), ${v3(SOL_RASANTE.paso)}, rasante) * (1.0 - ${SOL_RASANTE.velo.toFixed(4)} * rasante);
  }

  /*
   * El cielo en una dirección, sin el disco: el degradado y el halo. **En
   * lineal**, como la luz: los colores llegan de \`Color\`, que ya los guarda
   * así, y el halo se suma, que es una cuenta de luz y solo sale bien en
   * lineal. El paso a sRGB lo hace quien pinta —ver \`cieloParaPantalla\`—.
   */
  vec3 cieloEn(vec3 dir) {
    float alto = sobreElHorizonte(dir);
    // La potencia comprime el degradado hacia el horizonte, que es donde el
    // ojo espera ver la transición. Un lerp lineal se ve plano.
    float t = pow(max(alto, 0.0), 0.62);
    vec3 c = mix(horizonColour, zenithColour, t);
    /*
     * **El horizonte no es del mismo color en todas partes.** Al ponerse el
     * sol, el trozo de horizonte que tiene debajo arde en naranja y dorado y
     * el de enfrente se queda malva y apagado; entre los dos, rosa. Con un
     * solo color de horizonte y el halo redondo encima salía un círculo
     * rojo en mitad del cielo y el resto del mismo tono. El calor va pegado
     * al horizonte —se apaga en pocos grados de altura— porque es luz que
     * atraviesa mucho aire rasante, no un resplandor alrededor del sol.
     * A mediodía los dos colores son el mismo y esto no hace nada.
     */
    vec2 sh = sunDirection.xz;
    float ls = length(sh);
    vec2 dh = dir.xz;
    float ld = length(dh);
    /*
     * **Recortado a [0, 1], que el coseno de dos vectores unidad se pasa.**
     * Normalizados en la tarjeta salen un pelín largos, y justo enfrente del
     * sol el producto baja de −1 en la última cifra: \`haciaElSol\` queda en
     * menos una cienmillonésima y \`pow\` de un negativo no está definido. En
     * la NVIDIA sale NaN, y un NaN en pantalla es negro: una raya punteada de
     * un píxel, de arriba abajo, en el acimut contrario al sol —«un plano
     * vertical a rumbo fijo»—, que cruzaba también el mar porque el agua
     * refleja este mismo cielo. SwiftShader no lo enseña.
     */
    float haciaElSol = (ls > 1e-4 && ld > 1e-4) ? clamp(dot(dh / ld, sh / ls) * 0.5 + 0.5, 0.0, 1.0) : 0.5;
    float calor = pow(haciaElSol, 2.5) * exp(-max(alto, 0.0) * 6.0);
    c = mix(c, horizonSolColour, calor);
    /*
     * **Y enfrente, el cinturón de Venus**: la franja rosa que se ve en el
     * lado contrario al sol justo antes de ponerse y justo después, unos
     * grados por encima del horizonte, con la sombra de la Tierra azulada
     * debajo. Es aire alto que todavía recibe el sol rojo cuando el de abajo
     * ya no. Se ve desde cualquier playa mirando al este al atardecer, y sin
     * él el cielo de enfrente era un malva plano.
     */
    float enfrente = pow(1.0 - haciaElSol, 2.0);
    float franja = smoothstep(0.03, 0.12, alto) * (1.0 - smoothstep(0.2, 0.45, alto));
    c = mix(c, vec3(0.60, 0.34, 0.40), enfrente * franja * cinturon * 0.55);
    // Sol y halo son dos potencias del mismo coseno: una muy cerrada para el
    // disco —ver el cielo— y otra muy abierta para el resplandor. **El halo
    // se abre y se enciende al atardecer**: con la fuerza fija, el sol de
    // las ocho de la tarde se veía igual de blanco y pequeño que el de
    // mediodía, y no hay nada que delate más un cielo falso. Y pegado al
    // horizonte cruza el aire rasante, como el disco: ver \`aireRasante\`.
    float toSun = max(dot(dir, normalize(sunDirection)), 0.0);
    c += sunColour * aireRasante(rasanteEn(alto)) * pow(toSun, mix(60.0, 5.0, haloFuerza)) * (0.35 + haloFuerza * 0.85);
    return c;
  }

  /*
   * El cielo como sale a pantalla, en sRGB, igual que el resto del render.
   *
   * La cúpula sacaba el color de \`cieloEn\` tal cual, sin este paso: un
   * color lineal pintado como si fuera sRGB, que es más oscuro y más
   * saturado de lo que se escribió. A mediodía se notaba poco; al ocaso el
   * naranja salía **granate** y el cielo entero de un rojo casi negro. Y
   * las paletas se habían ajustado a ojo sobre ese error, así que se
   * cambiaron a la vez —ver \`MOMENTOS\`—. Con esto, además, el color del
   * horizonte es el mismo que el de la niebla, que three.js sí pasa a
   * sRGB, y el suelo lejano se funde con el cielo que tiene detrás.
   */
  vec3 cieloParaPantalla(vec3 dir) {
    return sRGBTransferOETF(vec4(cieloEn(dir), 1.0)).rgb;
  }

  /*
   * El color de la bruma mirando hacia ahí, ya en sRGB: el del horizonte en
   * esa dirección, con su resplandor. Es el cielo justo encima del agua —en
   * el horizonte que se ve, que desde arriba está por debajo de la
   * horizontal—. En sRGB porque se mezcla después del paso a pantalla, como
   * la niebla de three.js.
   *
   * El mar lejano se va hacia este color, pero **no llega**: a la distancia
   * del horizonte la niebla se queda en dos tercios desde ocho mil pies y en
   * nada desde la playa, y lo que queda de mar es lo que dibuja la línea.
   * Con la Tierra plana el mar se iba al infinito, la niebla llegaba al
   * cien por cien y mar y cielo eran el mismo color: no había horizonte que
   * ver, había una franja.
   */
  vec3 nieblaEn(vec3 dir) {
    vec2 h = dir.xz;
    float l = length(h);
    vec2 lado = l > 1e-5 ? h / l : vec2(1.0, 0.0);
    float s = senoDelHorizonte;
    float c = sqrt(1.0 - s * s);
    vec3 bruma = cieloParaPantalla(vec3(lado.x * c, -s, lado.y * c));
    // Y dentro de la nube, la bruma es la nube.
    return enLaNube > 0.0
      ? mix(bruma, sRGBTransferOETF(vec4(colorDeLaNube, 1.0)).rgb, enLaNube)
      : bruma;
  }

  /*
   * El mar visto en la dirección v (hacia abajo), en color lineal, en el
   * punto que queda \`lejos\` del ojo en horizontal, en los ejes del mundo.
   *
   * Tres cosas y ninguna más: el agua alumbrada por el sol y por el cielo,
   * como la alumbraba la luz de Lambert que tenía; el cielo reflejado, que
   * pesa más cuanto más rasante se mira —Fresnel, con el 2 % del agua de
   * frente—; y el camino del sol sobre el agua. Sin el reflejo el mar de un
   * atardecer salía negro: la luz del sol le llega rasante, o sea casi nada,
   * y lo que de verdad lo pinta a esa hora es el cielo naranja que refleja.
   *
   * **Con la normal de la Tierra redonda.** El agua que está a \`d\` metros no
   * mira al cenit del ojo sino al suyo, que está d/R más allá: la pendiente
   * de la misma parábola con la que baja el vértice, \`2·curvatura·d\`. Con la
   * normal plana un sol por debajo de la horizontal no se podía reflejar en
   * ningún sitio, y el camino del sol se apagaba a la hora del mundo plano:
   * desde ocho mil pies, con el disco entero todavía un grado y medio por
   * encima del mar, no quedaba nada debajo de él. Con la curva lo refleja el
   * agua de junto al horizonte, que es donde se ve desde un avión, hasta que
   * se hunde el último trozo de disco. Y en el horizonte la mirada queda
   * rasante del todo, que es lo que es: el agua refleja ahí el cielo que
   * tiene encima.
   */
  vec3 marEn(vec3 v, vec2 lejos) {
    vec3 n = normalize(vec3(2.0 * curvatura * lejos.x, 1.0, 2.0 * curvatura * lejos.y));
    float mira = clamp(-dot(v, n), 0.0, 1.0);
    float fresnel = 0.02 + 0.98 * pow(1.0 - mira, 5.0);
    // El cielo ya se cuenta en lineal, que es como se trabaja aquí: el
    // reflejo es el mismo color que el cielo que refleja, sin pasos.
    vec3 reflejo = cieloEn(reflect(v, n));
    vec3 s = normalize(sunDirection);
    vec3 difusa = colorDelAgua * (sunColour * luzDelSol * max(dot(s, n), 0.0) + luzDeRelleno) * RECIPROCAL_PI;
    /*
     * El camino del sol: el vector medio contra la normal del agua, que al
     * mirar rasante se estira hacia el horizonte como la estela de verdad.
     * Está mientras se vea el disco sobre el horizonte que se ve.
     *
     * **Y es el sol reflejado, del color con que se ve el sol.** Con el sol
     * alto, su luz, como siempre. Pegado al horizonte, el dorado con que se
     * ve el disco ahí —ver \`conElSol\`—, apagándose con el aire rasante. Con
     * la luz enrojecida a secas, casi solo rojo, sobre un mar que al
     * atardecer ya tiene el rojo al tope, la estela no se veía: con el disco
     * entero sobre el mar quedaba una raya de un escalón de color.
     */
    float solSobreElMar = sobreElHorizonte(s);
    float camino = pow(max(dot(normalize(s - v), n), 0.0), 700.0)
      * smoothstep(-${RADIO_DEL_SOL}, ${RADIO_DEL_SOL}, solSobreElMar);
    float rasanteDelSol = rasanteEn(solSobreElMar);
    vec3 luzDelCamino = mix(sunColour, ${v3(SOL_RASANTE.quemadoRasante)}, rasanteDelSol)
      * (1.0 - ${SOL_RASANTE.velo.toFixed(4)} * rasanteDelSol);
    return mix(difusa, reflejo, fresnel * 0.85) + luzDelCamino * luzDelSol * camino * 0.6;
  }
`;

/*
 * **El disco, sumado al cielo y nunca por debajo de él.** Recibe el cielo de
 * detrás en lineal y devuelve el cielo con el sol encima.
 *
 * El sol es la fuente: tiene que ser lo más claro del cielo, nunca un hueco.
 * Por eso su luz **se suma** al cielo que tiene detrás, y al ponerse lo que
 * cambia es **qué** se suma: la luz que queda después de cruzar el aire
 * rasante, más roja y más floja —ver `aireRasante`—.
 *
 * Y con eso no basta, y está medido. Al atardecer el cielo que rodea al sol
 * ya tiene el rojo en lo más alto que da la pantalla, y la luz de un sol
 * enrojecido es casi solo rojo: sumada, no se ve. Un disco que tiraba hacia un
 * naranja fijo —la primera versión de esto— salía con entre la mitad y tres
 * cuartos de la luminancia del cielo de al lado, que es el mismo hueco pardo
 * por el que ya hubo queja: «un disco más apagado que su resplandor». Así
 * que hay un **suelo**: lo que le falte al disco para ser `masClaro` veces
 * más claro que su cielo se pone aclarándolo hacia un amarillo quemado, y si
 * ni así llega, hacia un blanco cálido. Es lo que hace una cámara, y lo que
 * ve un ojo: el sol que se pone es una bola más clara que el cielo naranja
 * que lo rodea, no un agujero en él.
 *
 * **Y el suelo manda más de lo que parece.** Con el cielo de alrededor ya en
 * el rojo máximo, la única forma de salir más claro es ganar verde, o sea
 * amarillear: el disco no puede ser más rojo que un cielo más claro que él.
 * Por eso lo que lo enrojece de verdad es que el halo cruce el mismo aire
 * que él —ver `aireRasante`—: con el cielo de alrededor más naranja y más
 * apagado pegado al mar, el suelo baja y el disco se queda naranja, más
 * todavía en el borde de abajo, que es el que cruza más aire.
 *
 * Canal a canal el resultado nunca baja del cielo de detrás —se suma, se
 * recorta a uno y solo se aclara—, así que no hay forma de que el disco salga
 * más oscuro que lo que lo rodea.
 */
const GLSL_DEL_SOL = /* glsl */ `
  vec3 conElSol(vec3 cielo, float disc, float rasante) {
    const vec3 LUMA = ${v3(LUMINANCIA)};
    vec3 luz = sunColour * aireRasante(rasante);
    vec3 sol = min(cielo + luz, vec3(1.0));
    float quiere = min(dot(min(cielo, vec3(1.0)), LUMA) * ${SOL_RASANTE.masClaro.toFixed(4)}, 1.0);
    vec3 quemado = max(sol, mix(${v3(SOL_RASANTE.quemadoAlto)}, ${v3(SOL_RASANTE.quemadoRasante)}, rasante));
    float falta = quiere - dot(sol, LUMA);
    sol = mix(sol, quemado, clamp(falta / max(dot(quemado - sol, LUMA), 1e-4), 0.0, 1.0));
    falta = quiere - dot(sol, LUMA);
    vec3 blanco = max(sol, ${v3(SOL_RASANTE.blanco)});
    sol = mix(sol, blanco, clamp(falta / max(dot(blanco - sol, LUMA), 1e-4), 0.0, 1.0));
    return mix(cielo, sol, disc);
  }
`;

type Rgb = [number, number, number];

/** De cero a uno, como `smoothstep` en GLSL. */
function suave(desde: number, hasta: number, x: number): number {
  const t = Math.min(Math.max((x - desde) / (hasta - desde), 0), 1);
  return t * t * (3 - 2 * t);
}

/** La gemela de `rasanteEn`: cuánto de pegado al horizonte, de 0 a 1. */
export function rasanteEn(alto: number): number {
  return 1 - suave(0, SOL_RASANTE.ancho, alto);
}

/** La gemela de `aireRasante`: lo que pasa de cada canal. */
export function aireRasante(rasante: number): Rgb {
  const fuerza = 1 - SOL_RASANTE.velo * rasante;
  return [0, 1, 2].map(
    (i) => (1 + (SOL_RASANTE.paso[i]! - 1) * rasante) * fuerza,
  ) as Rgb;
}

/**
 * La misma cuenta que `conElSol`, en TypeScript y paso a paso, para poder
 * comprobar en una prueba que el disco no sale nunca más oscuro que el cielo.
 * Si se toca una, se toca la otra: la prueba compara las dos con el texto.
 */
export function conElSol(
  cielo: readonly [number, number, number],
  sol: readonly [number, number, number],
  disc: number,
  rasante: number,
): Rgb {
  const mezcla = (a: number, b: number, t: number): number => a + (b - a) * t;
  const luma = (c: readonly number[]): number =>
    c[0]! * LUMINANCIA[0] + c[1]! * LUMINANCIA[1] + c[2]! * LUMINANCIA[2];
  const limpio = (x: number): number => Math.min(Math.max(x, 0), 1);
  const pasa = aireRasante(rasante);
  let s = [0, 1, 2].map((i) => Math.min(cielo[i]! + sol[i]! * pasa[i]!, 1));
  const quiere = Math.min(
    luma(cielo.map((c) => Math.min(c, 1))) * SOL_RASANTE.masClaro,
    1,
  );
  const quemado = [0, 1, 2].map((i) =>
    Math.max(
      s[i]!,
      mezcla(SOL_RASANTE.quemadoAlto[i]!, SOL_RASANTE.quemadoRasante[i]!, rasante),
    ),
  );
  let falta = quiere - luma(s);
  let t = limpio(falta / Math.max(luma(quemado.map((q, i) => q - s[i]!)), 1e-4));
  s = s.map((x, i) => mezcla(x, quemado[i]!, t));
  falta = quiere - luma(s);
  const blanco = s.map((x, i) => Math.max(x, SOL_RASANTE.blanco[i]!));
  t = limpio(falta / Math.max(luma(blanco.map((b, i) => b - s[i]!)), 1e-4));
  s = s.map((x, i) => mezcla(x, blanco[i]!, t));
  return [0, 1, 2].map((i) => mezcla(cielo[i]!, s[i]!, disc)) as Rgb;
}

/**
 * El cielo **en el acimut del sol**, en lineal: la gemela de `cieloEn` para
 * el trozo de cielo que rodea al disco, que es el que decide de qué color
 * puede salir. `alto` es la altura sobre el horizonte que se ve, en radianes,
 * y `haciaElSol` el coseno entre esa dirección y la del sol. Ahí el cinturón
 * de Venus no pinta —está enfrente— y el calor del ocaso pinta entero.
 */
export function cieloJuntoAlSol(
  colores: {
    horizonte: Rgb;
    horizonteSol: Rgb;
    cenit: Rgb;
    sol: Rgb;
  },
  haloFuerza: number,
  alto: number,
  haciaElSol: number,
): Rgb {
  const t = Math.pow(Math.max(alto, 0), 0.62);
  const calor = Math.exp(-Math.max(alto, 0) * 6);
  const pasa = aireRasante(rasanteEn(alto));
  const halo =
    Math.pow(Math.max(haciaElSol, 0), 60 + (5 - 60) * haloFuerza) *
    (0.35 + haloFuerza * 0.85);
  return [0, 1, 2].map((i) => {
    const degradado =
      colores.horizonte[i]! + (colores.cenit[i]! - colores.horizonte[i]!) * t;
    const c = degradado + (colores.horizonteSol[i]! - degradado) * calor;
    return c + colores.sol[i]! * pasa[i]! * halo;
  }) as Rgb;
}

const FRAGMENT_SHADER = /* glsl */ `
  #include <common>
  uniform float fogDensity;
  /*
   * Hasta dónde llega el disco de agua, m en horizontal, y no más allá del
   * plano lejano de la cámara; cero mientras el terreno no lo diga. Ver
   * \`Terrain.vestirElAgua\`.
   */
  uniform float radioDelAgua;
  /*
   * **La Vía Láctea**: de la cúpula a coordenadas galácticas, y cuánta se
   * ve —nada de día, nada con la capa cerrada—. Ver \`viaLacteaEn\`.
   */
  uniform mat3 alGalactico;
  uniform float viaLactea;
  /*
   * **Las Nubes de Magallanes**: cuánta luz tiene el centro de la Grande y el
   * de la Pequeña ahora, en lineal. Cero de día, con la capa cerrada y con
   * las dos bajo el horizonte. Ver \`nubesDeMagallanesEn\`.
   */
  uniform vec2 nubesDeMagallanes;
  /*
   * **El resplandor de las ciudades**, y la Luna en el cenit en veces el
   * cielo natural, para que lo que apagan las dos juntas no se cuente dos
   * veces. Ver \`resplandor-de-ciudades.ts\`.
   */
  uniform float lunaEnElCenit;
  ${GLSL_DEL_RESPLANDOR}
  varying vec3 vDireccion;
  ${GLSL_COMUN}
  ${GLSL_DEL_SOL}

  /*
   * **La Vía Láctea, en su sitio de esta noche.** No es una textura pegada al
   * cielo: es el plano de la galaxia, que se cuenta en cada píxel con la
   * matriz galáctica de la IAU girada con el cielo de esta hora. Así cruza
   * por donde cruza —de Sagitario al Cisne en las noches de octubre— y se
   * pone y sale con las estrellas.
   *
   * Tres cosas que se ven a simple vista en un cielo de campo, y nada más:
   * la banda, estrecha y con un halo más ancho; **más brillante hacia el
   * centro de la galaxia**, en Sagitario y Escorpio, que es por lo que en
   * Paraguay se ve mucho mejor que en Europa; y **la Gran Grieta**, el polvo
   * que la parte en dos desde el Cisne hasta Sagitario.
   *
   * En lineal y sumada al cielo: es luz. Cuesta un producto de matriz y tres
   * exponenciales en los píxeles de cielo cerca de la banda, y solo de noche:
   * de día \`viaLactea\` es cero y no se calcula. Medido con la tarjeta del
   * portátil, cinco centésimas de milisegundo por cuadro. Ver
   * \`MEDIDO_DE_NOCHE\`.
   */
  vec3 viaLacteaEn(vec3 dir) {
    vec3 g = alGalactico * dir;
    /*
     * Sin arcos: el seno de la latitud galáctica es la Z, y a lo que importa
     * —treinta grados del plano— seno y ángulo son casi lo mismo. Más allá
     * la banda ya no suma nada que se vea y no se calcula.
     */
    if (abs(g.z) > 0.5) return vec3(0.0);
    float b2 = g.z * g.z;
    float banda = exp(-b2 * 55.0) * 0.65 + exp(-b2 * 9.0) * 0.35;
    // La longitud por su coseno y su seno, en el plano.
    vec2 l = g.xy / max(length(g.xy), 1e-4);
    float centro = 0.3 + 0.7 * exp((l.x - 1.0) * 1.6);
    // Al cuadrado a mano: \`pow\` de un negativo no está definido, y en la
    // NVIDIA eso es un píxel negro. Ver «ningún píxel del cielo sale NaN».
    float grieta = (g.z - 0.02) / 0.035;
    float polvo = exp(-grieta * grieta)
      * smoothstep(-0.39, 0.0, l.y) * smoothstep(0.17, 0.54, l.x);
    float alto = sobreElHorizonte(dir);
    return vec3(0.62, 0.68, 0.85) * banda * centro * (1.0 - 0.55 * polvo)
      * smoothstep(0.02, 0.2, alto);
  }

  ${glslDeLaNube(NUBE_GRANDE, "nubeGrande")}
  ${glslDeLaNube(NUBE_PEQUENA, "nubePequena")}

  /*
   * **Las Nubes de Magallanes, en su sitio de esta noche**, con la misma
   * matriz galáctica que la Vía Láctea: dos manchas con su tamaño, su forma y
   * su brillo del catálogo. Ver \`nubes-de-magallanes.ts\`.
   *
   * Las dos están a más de treinta grados por debajo del plano de la
   * galaxia: el resto del cielo sale por la primera comparación, y cerca de
   * ellas cuestan un producto de matriz, tres productos y una exponencial.
   */
  vec3 nubesDeMagallanesEn(vec3 dir) {
    vec3 g = alGalactico * dir;
    if (g.z > -0.38) return vec3(0.0);
    float luz = nubesDeMagallanes.x * nubeGrande(g) + nubesDeMagallanes.y * nubePequena(g);
    return vec3(0.62, 0.68, 0.85) * luz * smoothstep(0.02, 0.2, sobreElHorizonte(dir));
  }

  void main() {
    vec3 dir = normalize(vDireccion);
    vec3 sky;
    /*
     * **El mar empieza en el horizonte que se ve**, no en la horizontal.
     * \`baja\` es la pendiente de esta dirección hacia abajo; por debajo de
     * la del horizonte, el rayo toca el agua.
     */
    float llano = max(length(dir.xz), 1e-6);
    float baja = -dir.y / llano;

    if (baja > pendienteDelHorizonte) {
      /*
       * **Por debajo del horizonte, mar.** A la distancia a la que el rayo
       * toca el agua —la curva, la misma parábola que baja los vértices:
       * \`curvatura·d² − baja·d + alto = 0\`, la raíz cercana escrita de
       * forma que con curvatura cero quede \`alto / baja\`, la del mar
       * plano— y con la niebla que le toca, contada como la cuenta el
       * plano de agua: **por la distancia**, que es el largo del rayo hasta
       * el agua, y no por la profundidad en la vista. Ver \`niebla.ts\`.
       */
      float alto = max(cameraPosition.y - nivelDelMar, 1.0);
      float d = 2.0 * alto / (baja + sqrt(max(baja * baja - 4.0 * curvatura * alto, 0.0)));
      float lejos = d / llano;
      /*
       * **Y el mar que tapa el agua, sin calcular.** Este mar solo se ve
       * donde no llega el disco de agua —más allá de su borde, que desde
       * ocho mil pies está detrás del horizonte— y a través de la poca
       * transparencia que el agua tiene de cerca. Donde el agua ya es opaca
       * del todo, calcularlo —con su reflejo del cielo y su bruma— era
       * tirarlo: medido sobre el mar de Gran Canaria, un siete por ciento del
       * cuadro, a trescientos metros y a ocho mil pies.
       *
       * Se deja entero en la franja del horizonte: el disco reparte la curva
       * en recta y se queda hasta una quinta de píxel por debajo de la línea
       * de verdad. Con la franja en el noventa por ciento de la distancia al
       * horizonte —un octavo de píxel— asomaban por esa rendija rayas
       * sueltas del color de relleno. Ver \`FRANJA_DEL_HORIZONTE\`.
       */
      float horizonte = curvatura > 0.0 ? sqrt(alto / curvatura) : 1e30;
      if (lejos > ${AGUA_OPACA_DESDE.toFixed(1)} && d < 0.97 * radioDelAgua && d < ${FRANJA_DEL_HORIZONTE.toFixed(2)} * horizonte) {
        sky = horizonColour;
      } else {
        vec3 mar = sRGBTransferOETF(vec4(marEn(dir, dir.xz / llano * d), 1.0)).rgb;
        float velo = 1.0 - exp(-fogDensity * fogDensity * lejos * lejos);
        sky = velo > ${NIEBLA_QUE_NO_SE_VE} ? mix(mar, nieblaEn(dir), velo) : mar;
      }
    } else {
      sky = cieloEn(dir);
      float disc = 1.0 - smoothstep(
        ${RADIO_DEL_SOL} - ${BORDE_DEL_SOL},
        ${RADIO_DEL_SOL} + ${BORDE_DEL_SOL},
        length(dir - normalize(sunDirection))
      );
      /*
       * **Y el disco suma, no sustituye.**
       *
       * Esto era una mezcla hacia el color del sol con el disco de factor: en
       * el sitio exacto donde está el sol se tiraba todo lo anterior y se
       * ponía el color del sol a secas. Pero justo ahí el halo ya había sumado
       * casi el doble de ese mismo color, así que el disco salía **más oscuro
       * que el resplandor que lo rodea**: un agujero en su propio brillo. Al
       * atardecer, con el halo abierto del todo, eso es una mancha parda en
       * mitad del cielo naranja. Ver \`conElSol\`, que es quien lo suma.
       *
       * Y por debajo del horizonte no se dibuja, porque ahí ya no hay cielo
       * sino mar: el disco se hunde detrás de la línea del agua.
       *
       * **Pegado al horizonte, se enrojece y se apaga**, trozo a trozo del
       * disco y medido sobre el horizonte que se ve: el borde de abajo cruza
       * más aire que el de arriba y sale más rojo. Ver \`aireRasante\`.
       */
      if (disc > 0.0) {
        float rasante = rasanteEn(sobreElHorizonte(dir));
        sky = conElSol(sky, disc, rasante);
      }
      /*
       * **El resplandor de las ciudades**: el cielo aclara hacia su horizonte
       * y algo en el cenit, con el color de sus luces. Y lo que tapa: la Vía
       * Láctea y las Nubes se quedan con lo que les deja ver el cielo, con la
       * Luna y la ciudad juntas —la Luna ya está contada en su uniforme—. Sin
       * ciudad a la vista no se calcula. Ver \`resplandor-de-ciudades.ts\`.
       */
      float contraste = 1.0;
      if (resplandorDifuso + resplandores[0].w > 0.0) {
        vec2 ciudad = resplandorEn(dir);
        sky += vec3(${COLOR_DEL_RESPLANDOR.map((c) => (c * CIELO_NATURAL_EN_EL_JUEGO).toExponential(5)).join(", ")}) * ciudad.x;
        contraste = (1.0 + lunaEnElCenit) / (1.0 + lunaEnElCenit + ciudad.y);
      }
      if (viaLactea > 0.0) sky += viaLacteaEn(dir) * viaLactea * contraste;
      if (nubesDeMagallanes.x + nubesDeMagallanes.y > 0.0) sky += nubesDeMagallanesEn(dir) * contraste;
      // Y a pantalla en sRGB, como el mar de arriba y como todo lo demás.
      sky = sRGBTransferOETF(vec4(sky, 1.0)).rgb;
    }
    /*
     * **Dentro de la nube no hay cielo.** Ni azul ni sol: el gris de la nube
     * por todas partes, que es lo que se ve por la ventanilla al atravesarla
     * y lo que hace que se note. Ver \`enLaNube\`.
     */
    if (enLaNube > 0.0)
      sky = mix(sky, sRGBTransferOETF(vec4(colorDeLaNube, 1.0)).rgb, enLaNube);

    gl_FragColor = vec4(sky, 1.0);
  }
`;

/*
 * **El agua, con la misma cuenta que el mar de la cúpula.**
 *
 * Era una lámina de Lambert: el color del agua por la luz que le llegara. De
 * día valía; al atardecer, con el sol rasante, al agua no le llega casi nada
 * y salía negra — «el mar negro, no sé yo». Lo que pinta el mar a esa hora
 * es el cielo que refleja, y eso Lambert no lo sabe hacer.
 *
 * Y la niebla va escrita aquí y no con el trozo de three.js porque es la
 * misma bruma con resplandor que la cúpula: con la gris de serie, el agua
 * lejana y el mar pintado debajo del horizonte no casaban.
 */
/*
 * **Y curvada como todo lo demás.** Con el mismo trozo que el resto del
 * mundo —ver `world/curvatura.ts`—, y pasando al fragmento el rayo **ya
 * curvado**, del ojo al agua en los ejes del mundo: con él se miden la
 * mirada rasante, el reflejo y la distancia igual que los mide la cúpula
 * para su mar, y en el borde del disco las dos cuentas son la misma.
 *
 * La posición se pasa a la vista con `modelViewMatrix`, que llega calculada
 * en doble precisión, y no por el mundo: el disco va pegado a la cámara a
 * decenas de kilómetros del origen, y en 32 bits eso es un temblor.
 */
const VERTICE_DEL_AGUA = /* glsl */ `
  #include <common>
  #include <fog_pars_vertex>
  varying vec3 vRayo;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    #include <curvatura_vertex>
    vRayo = mvPosition.xyz * mat3(viewMatrix);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

/*
 * **Y no se pinta donde hay tierra**, lo diga o no el fondo de profundidad.
 *
 * La tierra que queda a pocos metros sobre el agua solo se separaba de ella
 * por el fondo de profundidad, y de lejos el fondo no llega: el llano del
 * Chaco, entre uno y diez metros sobre el río, salía cruzado de rayas de
 * agua que parpadeaban al avanzar. Así que el agua pregunta al mapa de
 * alturas —el mismo del que salen las mallas— si donde cae hay tierra, y si
 * la hay no pinta nada. Los mapas los pone el terreno: ver
 * `Terrain.vestirElAgua`. El punto del mapa se saca del ojo más el rayo, que
 * ya viene en los ejes del mundo y cuya curva solo le cambia la altura.
 *
 * **Y sin `discard`, que está medido.** Con él la tarjeta deja de descartar
 * por profundidad antes de pintar, y el agua que tapa la isla se pinta
 * entera para nada: sobre el mar de Gran Canaria, junto con leer los cuatro
 * nudos de cada cuadro y recorrer las islas vecinas en un bucle, casi dos
 * milisegundos por cuadro. Así que donde hay tierra el agua sale
 * **transparente** en vez de tirarse y las islas vecinas van escritas en el
 * propio mapa: un par de décimas de milisegundo.
 *
 * **Y en los dos triángulos de cada cuadro, como la malla**, no a cuatro
 * esquinas. Se leía con el filtro de la tarjeta, que reparte el cuadro a
 * cuatro esquinas, y se dio por bueno con este argumento: «por dentro de un
 * cuadro las dos orillas no coinciden del todo; de lejos da igual». De lejos
 * no daba igual. En el horizonte el mar va hundido treinta metros —ver
 * `buildFarMesh`—, así que un cuadro de costa con una esquina en tierra es
 * una rampa empinada que baja hasta el fondo, y donde el filtro decía
 * «tierra» y los triángulos ya estaban bajo el agua, el agua se quitaba y se
 * veía la rampa, con la foto del mar, que es casi negra: una cuña oscura en
 * cada cuadro de costa. Eran los dientes oscuros a lo largo de la costa de
 * las capturas de La Palma y de Jandía, y salían a cualquier distancia.
 *
 * Así que se leen los tres nudos del triángulo en el que cae el punto, con
 * la misma diagonal que la malla —ver `buildFarMesh` y `buildTerrainMesh`—,
 * y la orilla que sale es la raya en la que la malla cruza el agua. Son tres
 * lecturas sueltas en vez de una filtrada, medidas con la tarjeta del
 * portátil contra `main`, alternando las dos en el mismo navegador y en
 * Fuerteventura, La Gomera, La Palma y Los Rodeos: el tiempo de GPU no se
 * movió por encima de lo que se mueve entre dos tiradas iguales.
 */
const GLSL_DE_LAS_ORILLAS = /* glsl */ `
  uniform float conOrillas;
  uniform sampler2D orillaFina;
  // La esquina del mapa, en x y z; uno partido por el paso entre nudos; y
  // cuántos nudos tiene de lado.
  uniform vec4 orillaFinaSitio;
  uniform float hayOrillaLejana;
  uniform sampler2D orillaLejana;
  uniform vec4 orillaLejanaSitio;

  float orillaEn(sampler2D mapa, vec4 sitio, vec2 p, inout bool dentro) {
    vec2 g = (p - sitio.xy) * sitio.z;
    if (any(lessThan(g, vec2(0.0))) || any(greaterThan(g, vec2(sitio.w - 1.0))))
      return 0.0;
    dentro = true;
    // El cuadro y el triángulo: el de la esquina (0, 0) o el de la (1, 1),
    // partidos por la diagonal de (1, 0) a (0, 1), que es la de la malla.
    vec2 c = min(floor(g), vec2(sitio.w - 2.0));
    vec2 t = g - c;
    ivec2 i = ivec2(c);
    float b = texelFetch(mapa, i + ivec2(1, 0), 0).r;
    float d = texelFetch(mapa, i + ivec2(0, 1), 0).r;
    if (t.x + t.y <= 1.0) {
      float a = texelFetch(mapa, i, 0).r;
      return a + (b - a) * t.x + (d - a) * t.y;
    }
    float e = texelFetch(mapa, i + ivec2(1, 1), 0).r;
    return e + (d - e) * (1.0 - t.x) + (b - e) * (1.0 - t.y);
  }

  bool hayTierra(vec2 p, float lejos) {
    if (conOrillas < 0.5) return false;
    bool dentro = false;
    float sobre = orillaEn(orillaFina, orillaFinaSitio, p, dentro);
    if (!dentro && hayOrillaLejana > 0.5)
      sobre = orillaEn(orillaLejana, orillaLejanaSitio, p, dentro);
    return dentro && sobre > 2.0 * (1.0 - smoothstep(1000.0, 3000.0, lejos));
  }
`;

/**
 * Los uniformes de `GLSL_DE_LAS_ORILLAS`, apagados: los llena el terreno
 * cuando recibe el material. Ver `Terrain.vestirElAgua`.
 */
export function uniformesDeOrillas(): {
  conOrillas: { value: number };
  orillaFina: { value: Texture | null };
  orillaFinaSitio: { value: Vector4 };
  hayOrillaLejana: { value: number };
  orillaLejana: { value: Texture | null };
  orillaLejanaSitio: { value: Vector4 };
} {
  return {
    conOrillas: { value: 0 },
    orillaFina: { value: null },
    orillaFinaSitio: { value: new Vector4(0, 0, 1, 1) },
    hayOrillaLejana: { value: 0 },
    orillaLejana: { value: null },
    orillaLejanaSitio: { value: new Vector4(0, 0, 1, 1) },
  };
}

const FRAGMENTO_DEL_AGUA = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform float opacidad;
  varying vec3 vRayo;
  ${GLSL_COMUN}
  ${GLSL_DE_LAS_ORILLAS}

  void main() {
    // Donde hay tierra, nada. Ver \`GLSL_DE_LAS_ORILLAS\`: sin \`discard\`.
    if (hayTierra(cameraPosition.xz + vRayo.xz, length(vRayo))) {
      gl_FragColor = vec4(0.0);
      return;
    }
    vec3 v = normalize(vRayo);
    /*
     * La transparencia solo cerca. Lejos, a través del agua se veía el
     * fondo del mapa fino —oscuro— hasta donde llega, y a partir de ahí la
     * cúpula: una raya recta en mitad del mar, que con el cielo del ocaso
     * ya en su color se notaba. A esa distancia no se ve el fondo de
     * ningún mar de verdad. Y a partir de \`AGUA_OPACA_DESDE\` la cúpula no
     * calcula el mar que queda detrás: no se ve.
     */
    float alOjo = length(vRayo);
    gl_FragColor = vec4(
      marEn(v, vRayo.xz),
      mix(opacidad, 1.0, smoothstep(1500.0, ${AGUA_OPACA_DESDE.toFixed(1)}, alOjo))
    );
    #include <colorspace_fragment>
    #ifdef USE_FOG
      // Por la distancia, como el terreno y el mar de la cúpula: ver \`niebla.ts\`.
      #ifdef FOG_EXP2
        float velo = 1.0 - exp(-fogDensity * fogDensity * alOjo * alOjo);
      #else
        float velo = smoothstep(fogNear, fogFar, alOjo);
      #endif
      // La bruma, solo donde se nota: debajo del avión no mueve el color y
      // costaba calcular otra vez el cielo del horizonte en cada píxel.
      if (velo > ${NIEBLA_QUE_NO_SE_VE})
        gl_FragColor.rgb = mix(gl_FragColor.rgb, nieblaEn(v), velo);
    #endif
  }
`;

/**
 * Los dos programas y los gajos, para poder comprobarlos sin tarjeta gráfica.
 *
 * Un shader no se puede ejecutar en una prueba de las de este proyecto —no hay
 * contexto de GL, y montar uno sería traerse medio navegador—. Lo que sí se
 * puede clavar es **el texto**, y resulta que las dos averías que tuvo este
 * cielo eran de texto: una palabra de más (`modelMatrix`), un sumando de más
 * (`offset`) y un `mix` donde tenía que haber un `+=`. Ver `sky.test.ts`.
 */
export const GLSL_DEL_CIELO = {
  vertice: VERTEX_SHADER,
  fragmento: FRAGMENT_SHADER,
  agua: FRAGMENTO_DEL_AGUA,
  verticeDelAgua: VERTICE_DEL_AGUA,
} as const;

/**
 * En cuántos trozos se parte la cúpula.
 *
 * Aquí y no escrito dentro de la llamada porque es una decisión con motivo
 * —ver `createSky`— y porque es lo que se comprueba.
 */
export const GAJOS_DEL_CIELO = { ancho: 64, alto: 48 } as const;


/**
 * Las seis horas del cielo, por altura del sol en grados.
 *
 * No son colores sacados de una fórmula: están puestos a mano mirando fotos, y
 * el orden importa más que los valores. De noche el horizonte es **más claro**
 * que el cenit —la luz de las ciudades y lo que queda del día—, y al amanecer
 * el horizonte se enciende mucho antes que el resto del cielo.
 *
 * **Y son los colores que se ven**, en sRGB, como cualquier color escrito en
 * hexadecimal en el resto del juego. Hasta que la cúpula no pasó su cuenta a
 * sRGB —ver `cieloParaPantalla`— salían más oscuros de lo escrito, y estas
 * paletas estaban retocadas a ojo contra ese oscurecimiento: el ocaso, un
 * granate. Se rehicieron con el paso ya puesto; el mediodía, buscando que se
 * viera como se veía.
 */
export interface Momento {
  /** Altura del sol, en grados. */
  readonly altura: number;
  /** El horizonte lejos del sol, y el de enfrente. */
  readonly horizonte: number;
  /**
   * El horizonte debajo del sol. Al ocaso es el único trozo naranja del
   * cielo; a mediodía, el mismo color que el resto. Ver `cieloEn`.
   */
  readonly horizonteSol: number;
  readonly cenit: number;
  /**
   * El color del propio sol y de la luz que manda. Con el sol por encima del
   * horizonte no se elige: sale de lo que deja pasar el aire a esa altura —ver
   * `luz-del-sol.ts`—, y por eso las paletas de arriba no lo llevan.
   */
  readonly sol: number;
  /** Intensidad de la luz direccional. */
  readonly fuerza: number;
  /** Cuánto rellena la luz de ambiente. De noche casi nada. */
  readonly relleno: number;
  /** Cuánto se ven las estrellas, de 0 a 1. */
  readonly estrellas: number;
  /**
   * El color del relleno, la luz que viene del cielo entero.
   *
   * Era siempre el mismo azul pálido, y al atardecer eso es lo único que
   * alumbra el suelo: con el sol por debajo del horizonte la luz directa no
   * llega a nada, y el relleno azul y flojo dejaba Gran Canaria negra bajo un
   * cielo naranja. El cielo de esa hora es malva y rosa, y es lo que le da
   * al suelo.
   */
  readonly ambiente: number;
}

/**
 * Una paleta del cielo: un momento sin el color del sol, que por encima del
 * horizonte lo pone el aire. Ver `momentoDe`.
 */
type Paleta = Omit<Momento, "sol"> & { readonly sol?: number };

const MOMENTOS: readonly Paleta[] = [
  // Noche cerrada.
  {
    altura: -18,
    horizonte: 0x0b1322,
    horizonteSol: 0x0e1526,
    cenit: 0x03050c,
    sol: 0x2a3a55,
    fuerza: 0.05,
    relleno: 0.3,
    estrellas: 1,
    ambiente: 0x7d8cb8,
  },
  /*
   * Crepúsculo náutico: ya es de noche para el suelo, pero por donde se fue
   * el sol queda un rescoldo. Sin este paso, las nueve de la noche salían a
   * medio camino entre la noche cerrada y un horizonte todavía en llamas.
   */
  {
    altura: -12,
    horizonte: 0x1a2240,
    horizonteSol: 0x5a3a3a,
    cenit: 0x080e20,
    sol: 0x4a4058,
    fuerza: 0.1,
    relleno: 0.5,
    estrellas: 0.85,
    ambiente: 0x8a90b8,
  },
  // Crepúsculo: el sol ya no se ve pero el horizonte todavía arde, y solo
  // por su lado; enfrente ya es de noche y arriba, azul oscuro.
  {
    altura: -6,
    horizonte: 0x485486,
    horizonteSol: 0xd8703f,
    cenit: 0x1a3068,
    sol: 0xa86a52,
    fuerza: 0.18,
    relleno: 0.85,
    estrellas: 0.55,
    ambiente: 0xb49ab8,
  },
  // Amanecer y ocaso, con el sol en el horizonte. La hora buena: dorado
  // debajo del sol, rosa y malva en el resto del horizonte y azul arriba.
  {
    altura: 0,
    horizonte: 0x9a92b8,
    horizonteSol: 0xffa94c,
    cenit: 0x3c68a8,
    fuerza: 0.9,
    relleno: 1.0,
    estrellas: 0.12,
    ambiente: 0xf0c0a8,
  },
  // Sol bajo: sombras largas, luz cálida. Las cinco y media de la tarde.
  {
    altura: 12,
    horizonte: 0xcfd9e2,
    horizonteSol: 0xf2d2a6,
    cenit: 0x2f68b6,
    fuerza: 2.4,
    relleno: 0.42,
    estrellas: 0,
    ambiente: 0xc2dcf0,
  },
  // Mediodía.
  {
    altura: 60,
    horizonte: 0xcdd9df,
    horizonteSol: 0xcdd9df,
    cenit: 0x2a5eb0,
    fuerza: 3.1,
    relleno: 0.5,
    estrellas: 0,
    ambiente: 0xc2dcf0,
  },
];

export interface SkyRig {
  group: Group;
  sun: DirectionalLight;
  fog: FogExp2;
  /** Dirección desde la que viene la luz, normalizada. */
  sunDirection: Vector3;
  /** Pone una hora del día, de 0 a 24. */
  ponerHora(hora: number): void;
  /**
   * Cuánto deslumbra el sol, de cero a uno. Uno es lo normal.
   *
   * Lo bajan las gafas de sol —ver `flight/gafas.ts`—, que es exactamente lo
   * que hacen unas gafas de sol: no cambian la hora que es, cierran el halo.
   * Va aparte de `ponerHora` porque no depende de ella y porque la hora se
   * pone muchas veces; esto, casi nunca.
   */
  ponerDeslumbre(cuanto: number): void;
  /**
   * **La luz de un relámpago**, de cero a uno: cero es sin rayo.
   *
   * No es el deslumbre —eso es el halo del sol, y se recorta a uno—: es la
   * luz que llega de toda la nube cuando cae un rayo, y alumbra el suelo, el
   * avión, las nubes y la bruma con sus colores. La forma en el tiempo, y lo
   * que la hace segura para quien es sensible a los destellos, está en
   * `relampago.ts`; esto solo la pone.
   */
  ponerRelampago(cuanto: number): void;
  /**
   * **Cuánto se está dentro de una tormenta**, de 0 a 1: la del ejercicio,
   * que no es la capa. Dentro se ve como dentro de una nube —gris, sin cielo
   * ni horizonte— y más oscuro, que es agua cayendo y no niebla. Ver
   * `mojarseEnLaTormenta` en `game.ts`.
   */
  ponerDentroDeLaTormenta(cuanto: number): void;
  /**
   * **Cuánto está el ojo dentro de un cúmulo de térmica**, de 0 a 1: los de
   * buen tiempo, que no son la capa ni la tormenta. Dentro, blanco, como en
   * cualquier nube. Se pone antes de `updateSky`. Ver `Cumulos.cuantoDentro`
   * en `world/cumulos.ts`.
   */
  ponerDentroDelCumulo(cuanto: number): void;
  /**
   * La niebla, en dos partes: la bruma del aire, que se queda abajo, y un
   * mínimo que no depende de la altura —lo que diga el parte o la lluvia—.
   * Ver `brumaALaAltura` y `updateSky`, que es quien las junta.
   */
  ponerNiebla(bruma: number, minimo: number): void;
  /**
   * El material del plano de agua: el mismo mar que la cúpula pinta por
   * debajo del horizonte, para que el borde del plano no se vea. Ver
   * `GLSL_COMUN`.
   */
  readonly materialDelAgua: ShaderMaterial;
  /** Qué hora es ahora mismo. */
  readonly hora: number;
  /**
   * **El cielo de noche de esta hora y este sitio**: dónde están las
   * estrellas, la Luna y el Sol de verdad, en los ejes del juego. Ver
   * `cielo-de-noche.ts`. Lo lee la ventanilla para señalar la Cruz del Sur o
   * la Polar.
   */
  readonly cielo: CieloDeAhora | null;
  /**
   * Cuánto se ven las estrellas ahora mismo desde el ojo, de 0 a 1: lo que
   * deja la hora y lo que deja la capa de nubes. Cero mientras el catálogo
   * no ha llegado: lo que no se pinta no se señala.
   */
  readonly seVenLasEstrellas: number;
  /**
   * El día del cielo: el del sol y el de la noche. Es el de quien juega; se
   * cambia con `?fecha=AAAA-MM-DD` para mirar otro —la Cruz del Sur alta es de
   * las noches de otoño, no de las de octubre, y el sol de diciembre va más
   * bajo en Tenerife que el de junio—.
   */
  ponerFecha(fecha: Date): void;
  /**
   * **Desde dónde se mira el cielo**, en grados, sin volver a contarlo: va
   * junto con la fecha y la hora, que son las que lo cuentan. En un vuelo corto
   * da igual, pero en el vuelo largo el cielo es el del avión y no el del origen
   * del mundo, que puede estar a miles de kilómetros. Ver `salto-bajo-tapa.ts`.
   */
  ponerSitio(sitio: { readonly lat: number; readonly lon: number }): void;
  /**
   * **Otro mundo debajo**: su agua, su nivel del mar, su sitio y su tamaño. Lo
   * que cambia con la hora se queda como esté y se repinta. Ver `ponerElMundo`
   * en `game.ts`.
   */
  ponerMundo(escenario: Scenario): void;
  /**
   * La capa de nubes puesta, en altitudes del mundo, o `null` sin capa. Ver
   * `ponerNubes`.
   */
  readonly capa: CapaDeNubes | null;
  /**
   * **Cuánta nube hay en un punto del mundo**, de 0 a 1, con el mismo dibujo
   * que se pinta. Ver `densidadEnLaCapa`.
   */
  densidadEn(x: number, y: number, z: number): number;
  /**
   * **Cuánto deja ver la capa de nubes de un punto a otro**, de 0 a 1, con lo
   * que se pinta: el ojo en `desde`. Ver `transparenciaDeLaCapa`.
   */
  transparenciaEntre(
    desde: { readonly x: number; readonly y: number; readonly z: number },
    hasta: { readonly x: number; readonly y: number; readonly z: number },
  ): number;
  /**
   * **La bruma con el ojo a esa altitud**: la densidad de la niebla que se
   * pinta, sin lo de estar dentro de una nube. Ver `alPaso`.
   */
  brumaDesde(y: number): number;
  /** Cuánto está el ojo dentro de la nube ahora, de 0 a 1. Ver `alPaso`. */
  readonly enLaNube: number;
  /** El color de la nube vista desde donde está el ojo, en lineal. */
  readonly colorDeLaNube: Color;
}

/**
 * Cuánta de la bruma del suelo queda a una altura dada, de cero a uno.
 *
 * **La bruma vive abajo.** Es la capa de mezcla, el aire que se calienta
 * contra el suelo y el mar y carga con la sal y el polvo; en Canarias la
 * cierra además la inversión del alisio, entre mil y mil quinientos metros,
 * y por encima el aire es de una limpieza que es la razón de que haya
 * telescopios en el Teide. Se ve desde cualquier avión: al despegar el
 * horizonte está lechoso, y al salir de la capa aparecen las islas de
 * enfrente con su silueta entera.
 *
 * Con la niebla igual a cualquier altura, desde ocho mil pies rumbo a
 * Tenerife no se veía nada enfrente: el Teide está a ciento veintiocho
 * kilómetros de Gando y la bruma del suelo se lo comía al 98 %. Con esto,
 * a esa altura queda una tercera parte y el Teide se recorta en el
 * horizonte —medio velado, que es como se ve—, y en el suelo nada cambia.
 */
export function brumaALaAltura(alturaM: number): number {
  const t = Math.max(0, Math.min(1, (alturaM - 300) / 2700));
  return 1 - 0.7 * t * t * (3 - 2 * t);
}

/**
 * El horizonte del mar desde `alto` metros sobre él, para la cúpula y el
 * agua: la pendiente hacia abajo con la que se ve, √(4·k·h) —con `k` el
 * `1/2R` de la curva, o cero con la Tierra plana—, y el seno de ese ángulo.
 *
 * Por debajo de un metro se cuenta un metro: con el ojo en el agua la
 * pendiente sería cero y la cuenta del mar de la cúpula dividiría por nada.
 */
export function horizonteDesde(
  alto: number,
  k: number,
): { pendiente: number; seno: number } {
  const pendiente = Math.sqrt(4 * k * Math.max(alto, 1));
  return { pendiente, seno: pendiente / Math.sqrt(1 + pendiente * pendiente) };
}

/**
 * Interpola entre dos momentos y devuelve el resultado ya mezclado. El color
 * del sol de una paleta que no lo lleva lo da `solDe`.
 */
function entre(a: Paleta, b: Paleta, t: number, solDe: (p: Paleta) => number): Momento {
  const mezcla = (x: number, y: number): number =>
    new Color(x).lerp(new Color(y), t).getHex();
  return {
    altura: a.altura + (b.altura - a.altura) * t,
    horizonte: mezcla(a.horizonte, b.horizonte),
    horizonteSol: mezcla(a.horizonteSol, b.horizonteSol),
    cenit: mezcla(a.cenit, b.cenit),
    sol: mezcla(a.sol ?? solDe(a), b.sol ?? solDe(b)),
    fuerza: a.fuerza + (b.fuerza - a.fuerza) * t,
    relleno: a.relleno + (b.relleno - a.relleno) * t,
    estrellas: a.estrellas + (b.estrellas - a.estrellas) * t,
    ambiente: mezcla(a.ambiente, b.ambiente),
  };
}

/**
 * Cuánto se abre y se enciende el halo con el sol a `altura` grados, de 0 a
 * 1: del todo con el sol en el horizonte, y por debajo se apaga antes que
 * por encima. Ver `ponerHora`.
 */
export function haloALaAltura(altura: number): number {
  return Math.max(0, 1 - Math.abs(altura) / (altura < 0 ? 12 : 22));
}

/**
 * El momento que toca para una altura del sol.
 *
 * **Y el color del sol, del aire.** Con el sol por encima del horizonte es el
 * que deja pasar el aire a esa altura —ver `hexDelSol`—, no una recta entre
 * dos paletas: a media tarde la recta entre los doce grados y los sesenta
 * daba todavía la luz de las cinco y media. Entre los seis grados por debajo
 * y el horizonte se funde con el del crepúsculo, que es luz del cielo y no del
 * sol, y llega al horizonte con el de la cuenta: sin salto al asomar.
 */
export function momentoDe(altura: number): Momento {
  return conElAireDesde(altura, 0);
}

/**
 * **Hasta dónde llega el aire rasante de la cúpula**, en grados: los
 * `SOL_RASANTE.ancho` radianes, casi tres grados.
 */
const GRADOS_RASANTES = (SOL_RASANTE.ancho * 180) / Math.PI;

/**
 * **El color del sol que recibe la cúpula**: el disco, su halo y su camino
 * en el agua. Es el del aire, pero **contado solo hasta el borde de la franja
 * rasante**: los últimos tres grados los enrojece la propia cúpula con
 * `aireRasante`, según lo pegado al horizonte que se ve que esté cada trozo
 * del disco —el borde de abajo, más—. Con el color del aire contado hasta el
 * horizonte, el disco cruzaba ese aire dos veces: llegaba ya casi solo rojo,
 * el aire rasante no tenía verde que quitarle, y lo que lo pintaba era el
 * suelo de `conElSol`, igual de amarillo a un grado que a seis. Por encima
 * de esos tres grados es el mismo color que la luz.
 */
export function solDeLaCupula(altura: number): number {
  return conElAireDesde(altura, GRADOS_RASANTES).sol;
}

/** El momento, con el color del sol del aire contado desde `desde` grados. */
function conElAireDesde(altura: number, desde: number): Momento {
  const solDe = (p: Paleta): number => hexDelSol(Math.max(p.altura, desde));
  const primera = MOMENTOS[0]!;
  if (altura <= primera.altura) return entre(primera, primera, 0, solDe);
  let m: Momento | null = null;
  for (let i = 1; i < MOMENTOS.length && !m; i++) {
    const a = MOMENTOS[i - 1]!;
    const b = MOMENTOS[i]!;
    if (altura <= b.altura) m = entre(a, b, (altura - a.altura) / (b.altura - a.altura), solDe);
  }
  const ultima = MOMENTOS[MOMENTOS.length - 1]!;
  m ??= entre(ultima, ultima, 0, solDe);
  return altura >= 0 ? { ...m, sol: hexDelSol(Math.max(altura, desde)) } : m;
}

/**
 * Una textura de nube, pintada una vez en un lienzo.
 *
 * Ruido de valor sumado en cuatro octavas —ver `ruidoDeNube`—, y en el alfa
 * **el ruido entero**, sin recortar: el recorte, que es lo que separa una nube
 * de una mancha, lo hace el material con el umbral de la tapadura. Ver
 * `umbralDeLaNube`. Antes iba recortado aquí, a 0,52 para todas las capas, y
 * una capa cubierta salía con los mismos agujeros que unas nubes sueltas.
 *
 * Blanco y alfa: es dato y no color, y por eso no lleva `SRGBColorSpace`. El
 * blanco sale blanco en cualquier espacio, y el alfa no se convierte nunca.
 */
function texturaDeNube(ruido: Float32Array): CanvasTexture {
  const lado = Math.round(Math.sqrt(ruido.length));
  const lienzo = document.createElement("canvas");
  lienzo.width = lado;
  lienzo.height = lado;
  const g = lienzo.getContext("2d")!;
  const imagen = g.createImageData(lado, lado);
  for (let i = 0; i < ruido.length; i++) {
    const k = i * 4;
    imagen.data[k] = 255;
    imagen.data[k + 1] = 255;
    imagen.data[k + 2] = 255;
    imagen.data[k + 3] = Math.round(Math.max(0, Math.min(1, ruido[i]!)) * 255);
  }
  g.putImageData(imagen, 0, 0);
  const textura = new CanvasTexture(lienzo);
  textura.wrapS = 1000;
  textura.wrapT = 1000;
  return textura;
}

/**
 * Quita la curva de la Tierra a un material: lo que va pegado al ojo o no la
 * necesita. Ver `world/curvatura.ts`. three lee `defines` de cualquier
 * material aunque sus tipos solo la declaren en los de shader propio.
 */
function sinCurva<M extends Material>(material: M): M {
  const conDefines = material as unknown as {
    defines?: Record<string, string>;
  };
  conDefines.defines = { ...(conDefines.defines ?? {}), SIN_CURVATURA: "" };
  return material;
}

/**
 * **La luz de las ciudades en la capa**, para la tarjeta: la rejilla de
 * `pintarLuzDeLaCapa` —la cara de abajo, en raíz y en bytes—, dónde está su
 * centro en el mundo y cuánto mide de lado, m. La comparten las cinco
 * láminas.
 */
export interface LuzDeLaCiudadEnLaCapa {
  readonly mapa: { value: Texture };
  readonly centro: { value: Vector2 };
  readonly lado: { value: number };
}

/**
 * **El turno de la lámina que queda por debajo del ojo**: después del agua,
 * que va en −0,5, y de las luces del suelo, ver `TURNO_DE_LAS_LUCES` en
 * `material-de-luces.ts`. Ver `alPaso`.
 */
export const TURNO_DE_LA_LAMINA_DE_DEBAJO = -0.25;

/** Las casillas por lado de la rejilla. Ver `pintarLuzDeLaCapa`. */
const CASILLAS_DE_LA_LUZ = 64;

/**
 * **Lo que cubre la rejilla**, en veces el lado de la capa: lo que se ve de la
 * capa alrededor del ojo —su radio— más lo que se mueve el ojo antes de volver
 * a pintarla —un sexto del lado—, por los dos lados.
 */
const LA_REJILLA_CUBRE = 1.3;

/**
 * **El material de una capa de nubes: plana, sin la curva de la Tierra.**
 *
 * Con la curva, una capa de dos triángulos bajaba entera lo que bajan sus
 * esquinas —doscientos cincuenta metros a cuarenta kilómetros— y el banco se
 * metía por debajo del avión. Partida en cuadros para que no bajara, cada
 * arista que cruza la pantalla hace pintar dos veces los píxeles que caen a
 * caballo, y son cinco capas transparentes una encima de otra: veinticuatro
 * por veinticuatro baldosas encarecían el cuadro un catorce por ciento, y
 * cinco por cinco, medidos en la GPU del portátil sobre el mar de Gran
 * Canaria, todavía un dos y medio.
 *
 * Así que las nubes no se curvan, y es lo único del mundo que no lo hace.
 * Donde se atraviesan no hace falta —a un kilómetro la caída son ocho
 * centímetros—, y donde haría falta casi no se ven: la capa se desvanece
 * desde el 45 % de su radio, y a mitad del desvanecido, a veintisiete
 * kilómetros en un banco de ochenta, lo que deja de caer son 56 m: poco más
 * de una décima de grado vista desde el ojo, menos de dos píxeles en una
 * nube que no tiene borde. Ver la prueba en `sky.test.ts`.
 *
 * **Con niebla, y desvaneciéndose antes del borde.** Iban sin niebla y hasta
 * el borde del plano, y desde arriba eso se ve: el banco acaba a veintitantos
 * kilómetros en una raya recta, y lo que queda más allá sale blanco puro
 * contra un horizonte ya velado —una franja lechosa sobre la costa de
 * Tenerife, vista desde Gran Canaria—. Una nube lejana se funde con la bruma
 * como todo lo demás, y el borde del banco no puede existir: la opacidad baja
 * con la distancia al ojo desde el 45 % del `radio` y llega a cero en él.
 */
export function materialDeNube(
  textura: Texture | null,
  radio: number,
  /*
   * **Y el recorte, que pone la tapadura.** El alfa del dibujo es el ruido
   * entero; lo que pasa del umbral es nube. Un solo objeto para las cinco
   * láminas: se cambia una vez y cambian todas. Ver `umbralDeLaNube`.
   */
  umbral: { value: number } = { value: umbralDeLaNube(0.45) },
  /**
   * **Y la luz de las ciudades de debajo**, la rejilla de `luzEnLaCapa`
   * compartida por las cinco láminas. Sin ella, la lámina no la lleva. Lo de
   * cada lámina —cuánta, según la cara que se ve— va en su
   * `userData.luzDeLaCiudad`. Ver `alPaso` en `createSky`.
   */
  ciudad?: LuzDeLaCiudadEnLaCapa,
): MeshBasicMaterial {
  const material = sinCurva(
    new MeshBasicMaterial({
      map: textura,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      side: DoubleSide,
      /*
       * Una pasada y no dos: three pinta lo transparente de doble cara dos
       * veces, primero la de atrás y luego la de delante, para que un objeto
       * cerrado se vea por dentro. Una lámina plana se ve de un lado cada vez,
       * y la segunda llamada no pintaba nada: eran cinco dibujos de más.
       */
      ...UNA_PASADA,
      fog: true,
    }),
  );
  const luzDeLaCiudad = { value: 0 };
  material.userData.luzDeLaCiudad = luzDeLaCiudad;
  /*
   * three guarda los programas por el texto de `onBeforeCompile`, que es el
   * mismo con la luz de la ciudad y sin ella, y con cualquier radio: la llave
   * lleva las dos cosas, para que una lámina no se quede con el programa de
   * otra.
   */
  material.customProgramCacheKey = () => `nube:${radio.toFixed(1)}:${ciudad ? "ciudad" : "sola"}`;
  material.onBeforeCompile = (programa) => {
    programa.uniforms.umbralDeLaNube = umbral;
    if (ciudad) {
      programa.uniforms.luzDeLaCiudad = luzDeLaCiudad;
      programa.uniforms.mapaDeLaLuz = ciudad.mapa;
      programa.uniforms.centroDeLaLuz = ciudad.centro;
      programa.uniforms.ladoDeLaLuz = ciudad.lado;
      programa.vertexShader = programa.vertexShader
        .replace("void main() {", "varying vec2 vEnElMundo;\nvoid main() {")
        .replace(
          "#include <fog_vertex>",
          "#include <fog_vertex>\n  vEnElMundo = (modelMatrix * vec4(transformed, 1.0)).xz;",
        );
    }
    programa.fragmentShader = programa.fragmentShader
      .replace(
        "void main() {",
        (ciudad
          ? "uniform float luzDeLaCiudad;\nuniform sampler2D mapaDeLaLuz;\nuniform vec2 centroDeLaLuz;\n" +
            "uniform float ladoDeLaLuz;\nvarying vec2 vEnElMundo;\n"
          : "") + "uniform float umbralDeLaNube;\nvoid main() {",
      )
      .replace(
        "#include <map_fragment>",
        `#ifdef USE_MAP
          float ruidoDeNube = texture2D(map, vMapUv).a;
          diffuseColor.a *= clamp((ruidoDeNube - umbralDeLaNube) / ${RAMPA_DE_LA_NUBE.toFixed(2)}, 0.0, 1.0);
        #endif
        ${
          ciudad
            ? /*
               * **La cara alumbrada por la ciudad de debajo**: la luz de la
               * rejilla en este punto del mundo, guardada en raíz, con el
               * color de las farolas. Un acceso a la textura y ninguna cuenta
               * por ciudad; y de día, o sin ciudad, ni eso. Ver \`luzEnLaCapa\`.
               */
              `if (luzDeLaCiudad > 0.0) {
          float raiz = texture2D(mapaDeLaLuz, (vEnElMundo - centroDeLaLuz) / ladoDeLaLuz + 0.5).r;
          diffuseColor.rgb += vec3(${COLOR_DEL_RESPLANDOR.map((c) => c.toFixed(5)).join(", ")}) * (raiz * raiz * luzDeLaCiudad);
        }`
            : ""
        }`,
      )
      .replace(
        "#include <fog_fragment>",
        `#include <fog_fragment>
        #ifdef USE_FOG
          gl_FragColor.a *= 1.0 - smoothstep(${(radio * DESVANECE_DESDE).toFixed(1)}, ${radio.toFixed(1)}, vFogDepth);
        #endif`,
      );
  };
  return material;
}

/**
 * La niebla dentro de la nube: la que deja la distancia de `SE_VE_DENTRO`
 * fundida al noventa y cinco por ciento, con la misma cuenta que la
 * visibilidad del parte —ver `ponerLluvia` en `game.ts`—.
 */
const NIEBLA_EN_LA_NUBE = 1.73 / SE_VE_DENTRO;

/**
 * Cuánta luz de relleno suma un rayo en su pico, en la escala de `relleno`
 * de los momentos del día —de 0,3 de noche a 1 a mediodía—. Ver
 * `ponerRelampago`.
 */
const LUZ_DEL_RAYO = 1.5;

/** El blanco frío de una descarga: la luz del rayo y lo que enciende. */
const COLOR_DEL_RAYO = new Color(0xdde4f2);

/**
 * **El color de la luz de la Luna**, como se ve: plata azulada. La luz es la
 * del sol rebotada, algo más roja que él; pero a oscuras miran los bastones,
 * que no ven colores y son más sensibles al azul, y un campo con luna se ve
 * gris y frío. Es el mismo azul que el relleno de la noche, más claro.
 */
const COLOR_DE_LA_LUNA = new Color(0xb4c0dc);

/** Desde qué fracción de su radio se desvanece una capa de nubes. */
export const DESVANECE_DESDE = 0.45;

/** El radio al que una capa de nubes de `lado` ya no se ve, m. */
export function radioDeLasNubes(lado: number): number {
  return (lado / 2) * 0.92;
}

/**
 * Las nubes: cinco láminas apiladas, no una.
 *
 * Con una sola lámina, atravesarla es cruzar una hoja de papel infinitamente
 * fina y se ve el truco de golpe. Cinco repartidas en el grosor de la capa,
 * cada una con su desplazamiento, dan un banco con fondo: se entra, se está
 * dentro un rato y se sale. Es la diferencia entre una nube pintada y una
 * nube.
 *
 * **Y el grosor es el de la nube que es**, no setenta metros por lámina para
 * todas: ver `grosorDeLaCapa`. Lo que se nota al atravesarla no lo ponen las
 * láminas, que de cerca son papel: lo pone `alPaso` en `createSky`, con
 * `densidadEnLaCapa`, cerrando la niebla y apagando el cielo donde el dibujo
 * dice que hay nube.
 */
const LAMINAS = 5;

function nubes(
  escenario: Scenario,
  umbral: { value: number },
  ciudad: LuzDeLaCiudadEnLaCapa,
): Group {
  const grupo = new Group();
  grupo.name = "nubes";
  const lado = escenario.size * 4;
  /*
   * **Cuántas veces se repite el dibujo, o sea cómo de grande es una nube.**
   *
   * Eran tres, y tres sobre un plano de `size × 4` son **veinticuatro
   * kilómetros de baldosa**: en Gran Canaria, una nube del tamaño de la
   * isla. Y no se lee como nube, se lee como una mancha rara en el cielo —
   * «vaya sol este más raro», con la foto de un lobanillo naranja encima de
   * la cumbre.
   *
   * Con doce, la baldosa baja a seis kilómetros y cada borrón del dibujo
   * anda por el kilómetro y medio, que es lo que mide un cúmulo. No cuesta
   * nada: misma geometría, mismos triángulos, la misma textura repetida más
   * veces.
   */
  const repite = 12;
  const ruidos: Float32Array[] = [];
  const desfases: [number, number][] = [];
  for (let i = 0; i < LAMINAS; i++) {
    // Dos triángulos por capa, como siempre: ver `materialDeNube`.
    const geo = new PlaneGeometry(lado, lado);
    geo.rotateX(-Math.PI / 2);
    const ruido = ruidoDeNube(0xc10d + i * 977);
    const textura = texturaDeNube(ruido);
    textura.repeat.set(repite, repite);
    textura.offset.set(i * 0.17, i * 0.31);
    ruidos.push(ruido);
    desfases.push([i * 0.17, i * 0.31]);
    const material = materialDeNube(textura, radioDeLasNubes(lado), umbral, ciudad);
    const malla = new Mesh(geo, material);
    malla.position.y = i * 70;
    malla.renderOrder = -1;
    grupo.add(malla);
  }
  /*
   * **Cada cuánto se repite el dibujo**, que es lo que permite mover el banco
   * sin que se note. La textura va con `repeat(repite, repite)` sobre un plano
   * de `lado`, así que el patrón es el mismo cada `lado / repite` metros. Sale
   * de la misma constante y no de un número escrito dos veces: con los dos
   * desacompasados, el banco salta a un sitio donde el dibujo no encaja y las
   * nubes dan un respingo. Ver `updateSky`.
   */
  grupo.userData.paso = lado / repite;
  // Y lo que hace falta para saber cuánta nube hay en un punto con el mismo
  // dibujo que se pinta. Ver `densidadEnLaCapa`.
  grupo.userData.ruidos = ruidos;
  grupo.userData.desfases = desfases;
  grupo.visible = false;
  return grupo;
}

/**
 * **Lo que pesa la noche**, puesto mirando con la tarjeta del portátil.
 *
 * `viaLactea` es cuánta luz suma la banda en su sitio más brillante, en
 * lineal: un cielo de noche cerrada es `0x03050c`, unas milésimas, y la Vía
 * Láctea a simple vista es más o menos otro tanto por encima. Más que eso y
 * parece una nube; menos y no llega a un escalón de color.
 */
export const MEDIDO_DE_NOCHE = { viaLactea: 0.02 } as const;

export function createSky(scenario: Scenario): SkyRig {
  const group = new Group();

  /*
   * **Y con gajos de sobra.**
   *
   * Eran 24×16, o sea trozos de quince grados de ancho y once de alto. La
   * dirección se interpola linealmente por la cara del triángulo, y sobre un
   * trozo tan grande eso no es una dirección: es una aproximación que se
   * separa varios grados por el medio. Con el degradado centrado como toca
   * —ver `VERTEX_SHADER`— eso deja el cielo cruzado por unas cuñas en aspa que
   * antes escondía el error de la cámara.
   *
   * A 64×48 los trozos bajan a cinco grados por cuatro y el aspa desaparece.
   * Son tres mil caras sin textura ni luz: no se nota en ninguna máquina, y
   * menos en una que ya dibuja un terreno entero.
   */
  const geometry = new SphereGeometry(
    1,
    GAJOS_DEL_CIELO.ancho,
    GAJOS_DEL_CIELO.alto,
  );
  /*
   * Los uniformes que comparten la cúpula y el agua: **los mismos objetos**,
   * no copias. Así una hora nueva se pone una vez y el mar del plano y el
   * de debajo del horizonte no pueden quedarse con horas distintas.
   */
  const compartidos = {
    horizonColour: { value: new Color(scenario.sky.horizon) },
    horizonSolColour: { value: new Color(scenario.sky.horizon) },
    zenithColour: { value: new Color(scenario.sky.zenith) },
    sunColour: { value: new Color(0xfff4e2) },
    sunDirection: { value: new Vector3(0, 1, 0) },
    haloFuerza: { value: 0 },
    cinturon: { value: 0 },
    colorDelAgua: { value: new Color(scenario.water) },
    luzDelSol: { value: 0 },
    luzDeRelleno: { value: new Color() },
    /*
     * La curva de la Tierra y el nivel del mar, que es desde donde se mide
     * la altura del ojo para saber dónde cae el horizonte. Se lee una vez:
     * la curva se pone o se quita antes de construir nada. Ver
     * `world/curvatura.ts`.
     */
    curvatura: { value: factorDeCurvatura() },
    nivelDelMar: { value: scenario.waterLevel },
    pendienteDelHorizonte: { value: 0 },
    senoDelHorizonte: { value: 0 },
    /*
     * Hasta dónde tapa el disco de agua, para que la cúpula no calcule el
     * mar que queda detrás. Lo pone el terreno, que es quien lo construye:
     * ver `Terrain.vestirElAgua`. Con cero, la cúpula lo calcula todo.
     */
    radioDelAgua: { value: 0 },
    // Dentro de la nube: ver `GLSL_COMUN` y `alPaso`.
    enLaNube: { value: 0 },
    colorDeLaNube: { value: new Color(1, 1, 1) },
  };
  /*
   * **El resplandor de las ciudades**: los mismos uniformes en la cúpula y en
   * las estrellas. Lo pone `alPaso` con el ojo.
   */
  const uniformesDelResplandor = {
    resplandores: {
      value: Array.from({ length: CUANTAS_PRINCIPALES }, () => new Vector4()),
    },
    resplandorDifuso: { value: 0 },
  };
  const resplandor = crearResplandorParaElCielo();
  const material = new ShaderMaterial({
    uniforms: {
      ...compartidos,
      // Los de la niebla los pone three.js cada fotograma con `fog: true`;
      // la cúpula no se empaña, pero el mar que pinta debajo sí.
      ...UniformsUtils.clone(UniformsLib.fog),
      // La Vía Láctea, solo en la cúpula. Ver `viaLacteaEn`.
      alGalactico: { value: new Matrix3() },
      viaLactea: { value: 0 },
      nubesDeMagallanes: { value: new Vector2() },
      // El resplandor de las ciudades, compartido con las estrellas. Ver `alPaso`.
      ...uniformesDelResplandor,
      lunaEnElCenit: { value: 0 },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    side: BackSide,
    depthWrite: false,
    fog: true,
  });

  const materialDelAgua = new ShaderMaterial({
    uniforms: {
      ...compartidos,
      ...UniformsUtils.clone(UniformsLib.fog),
      // La transparencia de siempre: deja ver el fondo junto a la costa.
      opacidad: { value: 0.86 },
      ...uniformesDeOrillas(),
    },
    vertexShader: VERTICE_DEL_AGUA,
    fragmentShader: FRAGMENTO_DEL_AGUA,
    transparent: true,
    fog: true,
  });

  const dome = new Mesh(geometry, material);
  // El cielo se escala en el bucle para seguir a la cámara: así nunca se
  // sale de él por mucho que se suba.
  dome.scale.setScalar(scenario.size);
  /*
   * **La última de lo opaco, y en el fondo.** Se pintaba la primera, sin
   * mirar la profundidad, y así se calculaba el cielo entero —el degradado,
   * el halo, el mar de debajo del horizonte— también en cada píxel que
   * después tapaban la cabina, el avión o una isla. Pintada al final y a la
   * profundidad del plano lejano —ver `VERTEX_SHADER`—, la tarjeta la
   * descarta ahí antes de calcularla. Desde la cabina, que tapa media
   * pantalla, el cuadro sale un dieciséis por ciento más barato; lo que se ve
   * es exactamente lo mismo. Lo transparente va después de todo lo opaco,
   * así que sigue viéndose encima de ella.
   */
  dome.renderOrder = Number.MAX_SAFE_INTEGER;
  dome.name = "cielo";
  group.add(dome);

  /*
   * **Las estrellas de verdad y la Luna**, en el sitio y el día del vuelo, y
   * la Vía Láctea en la cúpula. Ver `estrellas.ts` y `cielo-de-noche.ts`.
   *
   * El sitio es el del aeródromo; los dos escenarios inventados están en
   * Paraguay de nombre, y se les da el cielo de Asunción. El día es el de
   * quien juega, salvo que se pida otro: ver `ponerFecha`.
   */
  const estrellado = crearCieloEstrellado(uniformesDelResplandor);
  group.add(estrellado.grupo);
  const sitio = { ...sitioDelCielo(scenario), fecha: new Date() };
  let cielo: CieloDeAhora | null = null;
  /** Lo que deja ver la hora, de 0 a 1. Las nubes lo bajan en `alPaso`. */
  let deNoche = 0;
  /** Y lo que dejan las nubes desde donde está el ojo. Ver `alPaso`. */
  let porLasNubes = 1;
  let catalogo: "sin pedir" | "pidiendo" | "puesto" = "sin pedir";
  const pedirEstrellas = (): void => {
    if (catalogo !== "sin pedir") return;
    catalogo = "pidiendo";
    void cargarEstrellas().then((c) => {
      if (!c) {
        // Se vuelve a pedir la próxima vez que se ponga la hora.
        catalogo = "sin pedir";
        return;
      }
      estrellado.ponerCatalogo(c);
      catalogo = "puesto";
    });
  };
  /**
   * **Lo que deja ver la Luna** de la Vía Láctea —medido en el cenit— y de
   * cada Nube de Magallanes —en su sitio—, de 0 a 1; y cero para una Nube
   * bajo el horizonte, que así no se calcula. Lo pone `ponerHora`. Ver
   * `loQueDejaVerLaLuna`.
   */
  const contraLaLuna = { via: 1, grande: 0, pequena: 0 };
  /**
   * Cuánto están encendidas las luces de las ciudades con el sol de ahora, y
   * desde dónde se contó su resplandor por última vez. Ver `alPaso`.
   */
  let encendido = 0;
  const resplandorDesde = new Vector3(Infinity, 0, 0);
  /** Lo que dejaba pasar la capa de debajo cuando se contó. Ver `alPaso`. */
  let resplandorPasa = 1;
  const ponerElBrilloDeNoche = (): void => {
    const brillo = deNoche * porLasNubes;
    estrellado.ponerBrillo(brillo);
    /*
     * La Vía Láctea es lo primero que se come la luz: con el crepúsculo
     * náutico todavía no se ve, y solo sale entera con la noche cerrada.
     * **Y con la Luna alta, tampoco**: no se va, la tapa el cielo que aclara.
     * Sin Luna, `contraLaLuna.via` es uno y la noche es la de siempre.
     */
    const cerrada = Math.max(0, Math.min(1, (deNoche - 0.55) / 0.45));
    const deLaNoche = MEDIDO_DE_NOCHE.viaLactea * cerrada * porLasNubes;
    material.uniforms.viaLactea!.value = deLaNoche * contraLaLuna.via;
    // Y las Nubes de Magallanes, con lo mismo: son luz de estrellas como ella.
    (material.uniforms.nubesDeMagallanes!.value as Vector2).set(
      deLaNoche * contraLaLuna.grande * brilloDelCentro(NUBE_GRANDE),
      deLaNoche * contraLaLuna.pequena * brilloDelCentro(NUBE_PEQUENA),
    );
  };

  /** El recorte de las cinco láminas, uno para todas. Ver `ponerNubes`. */
  const umbral = { value: umbralDeLaNube(0.45) };
  /*
   * **La luz de las ciudades en la capa**: la rejilla que pinta
   * `pintarLuzDeLaCapa` con los focos del resplandor, y desde dónde y con qué
   * capa se pintó. Es dato y no color —la luz en raíz—, y por eso sin
   * `SRGBColorSpace`. Ver `alPaso`.
   */
  const casillas = new Uint8Array(CASILLAS_DE_LA_LUZ * CASILLAS_DE_LA_LUZ);
  const rejilla = new DataTexture(casillas, CASILLAS_DE_LA_LUZ, CASILLAS_DE_LA_LUZ, RedFormat, UnsignedByteType);
  rejilla.magFilter = LinearFilter;
  rejilla.minFilter = LinearFilter;
  rejilla.wrapS = ClampToEdgeWrapping;
  rejilla.wrapT = ClampToEdgeWrapping;
  rejilla.needsUpdate = true;
  const ciudadEnLaCapa: LuzDeLaCiudadEnLaCapa = {
    mapa: { value: rejilla },
    centro: { value: new Vector2() },
    lado: { value: 1 },
  };
  const luzDeLaCapa = {
    /** La capa con que se pintó; `null`, sin pintar. */
    capa: null as CapaDeNubes | null,
    /** La más alta de la rejilla, la cara de abajo en veces el natural. */
    maximo: 0,
    /** Lo que cruza la capa. Ver `loQueCruzaLaCapa`. */
    cruza: 0,
    /** Y en el sitio del ojo, para cuando se está dentro. */
    abajo: 0,
    arriba: 0,
  };
  const bancoDeNubes = nubes(scenario, umbral, ciudadEnLaCapa);
  bancoDeNubes.userData.umbral = umbral;
  group.add(bancoDeNubes);

  const sun = new DirectionalLight(0xfff1da, 2.9);
  group.add(sun);
  group.add(sun.target);

  // Relleno hemisférico: cielo arriba, rebote del suelo abajo. Sin esto las
  // caras en sombra quedan negras y el paisaje parece de noche.
  //
  // Va flojo y con un azul pálido, no con el azul del cenit. La primera
  // versión usaba `sky.zenith` a intensidad 1.15 y el resultado era que
  // media escena se teñía de azul —el avión, que es beige, salía celeste— y
  // el relieve se aplanaba porque el relleno competía con el sol. La luz
  // direccional es la que tiene que modelar el terreno; esta solo abre las
  // sombras.
  const ambient = new HemisphereLight(0xc2dcf0, scenario.fill, 0.5);
  group.add(ambient);

  const fog = new FogExp2(scenario.fog.colour, scenario.fog.density);
  const sunDirection = new Vector3(0, 1, 0);
  /** De dónde viene la luz directa: el sol, o de noche la Luna. Ver `ponerHora`. */
  const directa = new Vector3(0, 1, 0);
  const haciaLaLuna = new Vector3();
  /** Lo que multiplica al halo. Ver `ponerDeslumbre`. */
  let deslumbre = 1;
  /** Lo que alumbra el rayo ahora. Ver `ponerRelampago`. */
  let relampago = 0;
  const niebla = { bruma: scenario.fog.density, minimo: 0 };
  /** Cuánto se está dentro de la tormenta del ejercicio. Ver `ponerDentroDeLaTormenta`. */
  let enLaTormenta = 0;
  /** Y en un cúmulo de térmica. Ver `ponerDentroDelCumulo`. */
  let enElCumulo = 0;
  /**
   * Lo que pone la hora, antes de lo que le quita la capa: la fuerza del sol,
   * el color de la bruma y la luz de las nubes. Ver `alPaso`.
   */
  const deLaHora = {
    /** La luz directa de la hora: el sol, o de noche la Luna. Ver `ponerHora`. */
    sol: 1,
    /** Y la del sol solo, para el agua: su camino y su luz son del sol. */
    soloSol: 1,
    /** La luz de relleno de la hora, sin el rayo. Ver `ponerRelampago`. */
    relleno: 1,
    ambiente: new Color(),
    bruma: new Color(),
    /**
     * La bruma por dirección: la del horizonte lejos del sol y la de debajo
     * de él. `bruma` es la de antes, una para todo, y se queda para lo que no
     * pasa por los trozos de `niebla.ts`. Ver `alPaso`.
     */
    brumaLejos: new Color(),
    brumaSol: new Color(),
    nubes: new Color(1, 1, 1),
  };
  const nieblaLejos = new Color();
  const nieblaSol = new Color();
  const rgbLejos = { r: 0, g: 0, b: 0 };
  const rgbSol = { r: 0, g: 0, b: 0 };
  const relleno = new Color();
  const nieblaDelSol = new Color();
  /**
   * **Lo que la capa le quita a la luz** vista desde donde está el ojo: al sol
   * y a la cara de abajo de las nubes. Ver `alPaso`.
   */
  const bajoLaCapa = { sol: 1, nubes: 1 };
  /** Cuánto está el ojo dentro de la nube ahora. Ver `alPaso`. */
  let enLaNube = 0;
  const colorDeLaNube = compartidos.colorDeLaNube.value;
  const capaPuesta = (): CapaDeNubes | null =>
    bancoDeNubes.visible
      ? ((bancoDeNubes.userData.capa as CapaDeNubes | null | undefined) ?? null)
      : null;

  const rig: SkyRig = {
    group,
    sun,
    fog,
    sunDirection,
    materialDelAgua,
    hora: 12,
    get cielo() {
      return cielo;
    },
    get seVenLasEstrellas() {
      return estrellado.cuantas > 0 ? deNoche * porLasNubes : 0;
    },
    ponerFecha(fecha: Date) {
      sitio.fecha = fecha;
      rig.ponerHora(rig.hora);
    },
    ponerSitio(donde: { readonly lat: number; readonly lon: number }) {
      sitio.lat = donde.lat;
      sitio.lon = donde.lon;
      resplandorDesde.set(Infinity, 0, 0);
      luzDeLaCapa.capa = null;
    },
    ponerMundo(nuevo: Scenario) {
      // Lo de `scenario` que se mira con el juego en marcha —el tamaño, el nivel del mar— es del nuevo.
      scenario = nuevo;
      const donde = sitioDelCielo(nuevo);
      sitio.lat = donde.lat;
      sitio.lon = donde.lon;
      (compartidos.colorDelAgua.value as Color).set(nuevo.water);
      compartidos.nivelDelMar.value = nuevo.waterLevel;
      dome.scale.setScalar(nuevo.size);
      ambient.groundColor.set(nuevo.fill);
      niebla.bruma = nuevo.fog.density;
      luzDeLaCapa.capa = null;
      rig.ponerHora(rig.hora);
    },
    get capa() {
      return capaPuesta();
    },
    densidadEn(x: number, y: number, z: number) {
      const dibujo = bancoDeNubes.userData.dibujo as DibujoDeLaCapa | undefined;
      return capaPuesta() && dibujo ? densidadEnLaCapa(dibujo, x, y, z) : 0;
    },
    transparenciaEntre(desde, hasta) {
      const capa = capaPuesta();
      const dibujo = bancoDeNubes.userData.dibujo as DibujoDeLaCapa | undefined;
      if (!capa || !dibujo) return 1;
      return transparenciaDeLaCapa(
        dibujo,
        opacidadDeLaLamina(capa.tapadura),
        radioDeLasNubes(scenario.size * 4),
        DESVANECE_DESDE,
        desde,
        hasta,
      );
    },
    brumaDesde(y: number) {
      const capa = capaPuesta();
      const subido = capa ? suave(capa.base, capa.techo, y) : 1;
      return Math.max(niebla.bruma * brumaALaAltura(y), niebla.minimo * (capa ? 1 - subido : 1));
    },
    get enLaNube() {
      return enLaNube;
    },
    colorDeLaNube,
    ponerHora(hora: number) {
      const h = ((hora % 24) + 24) % 24;
      (rig as { hora: number }).hora = h;

      /*
       * **El sol de verdad y el cielo de noche, del mismo instante**: el de
       * esta hora solar, en este sitio y este día. Ver `solALaHora` y
       * `instanteDeLaHora`. La Luna se alumbra desde este mismo sol.
       */
      cielo = cieloDe(instanteDeLaHora(sitio.fecha, h, sitio.lon), sitio.lat, sitio.lon);
      sunDirection.set(cielo.sol[0], cielo.sol[1], cielo.sol[2]).normalize();
      const altura = (Math.asin(Math.max(-1, Math.min(1, sunDirection.y))) * 180) / Math.PI;
      const m = momentoDe(altura);

      material.uniforms.sunDirection!.value = sunDirection;
      (material.uniforms.horizonColour!.value as Color).setHex(m.horizonte);
      (material.uniforms.horizonSolColour!.value as Color).setHex(m.horizonteSol);
      (material.uniforms.zenithColour!.value as Color).setHex(m.cenit);
      // El del disco, con el aire rasante aparte: ver `solDeLaCupula`.
      (material.uniforms.sunColour!.value as Color).setHex(solDeLaCupula(altura));
      // El cinturón, con el sol entre ocho grados por debajo y seis por
      // encima del horizonte, y en su punto un poco antes de tocarlo.
      material.uniforms.cinturon!.value = Math.max(
        0,
        1 - Math.abs(altura + 1) / 7,
      );
      // El halo se abre cuanto más bajo está el sol. A cero de altura, del todo.
      // Y por el deslumbre, que es lo que quitan las gafas.
      //
      // Y por debajo del horizonte se apaga antes que por encima: con el sol
      // ya puesto, el halo abierto del todo teñía de rosa medio cielo hacia
      // arriba, y lo que queda de verdad es la franja encendida del
      // horizonte, que ya la pinta `horizonteSol`.
      material.uniforms.haloFuerza!.value = haloALaAltura(altura) * deslumbre;

      /*
       * **La luz directa: el sol, y de noche la Luna.** Es una sola luz, la
       * misma que alumbra de día, y de noche no tenía nada que hacer: venía
       * de debajo del horizonte. Ahora, con la noche cerrada y la Luna sobre
       * el horizonte, viene de la Luna, con lo que alumbra en su fase y a su
       * altura —ver `luz-de-la-luna.ts`—. Una luz más costaría en cada píxel
       * alumbrado del mundo, de día también; esta no cuesta nada.
       *
       * El paso es seguido: durante el crepúsculo y al salir la Luna, la
       * dirección va del sol a la Luna pasando por arriba —sumadas sin más,
       * con la Luna enfrente del sol se anulaban— y la fuerza y el color, de
       * uno a otro. Sin Luna, la noche de siempre.
       */
      const alturaDeLaLuna = (Math.asin(Math.max(-1, Math.min(1, cielo.luna[1]))) * 180) / Math.PI;
      const cerrada = Math.max(0, Math.min(1, (m.estrellas - 0.55) / 0.45));
      const peso = cerrada * laLunaSale(alturaDeLaLuna);
      directa
        .copy(sunDirection)
        .multiplyScalar(1 - peso)
        .addScaledVector(haciaLaLuna.set(cielo.luna[0], cielo.luna[1], cielo.luna[2]), peso);
      directa.y += 0.5 * Math.sin(Math.PI * peso);
      directa.normalize();
      sun.position.copy(directa).multiplyScalar(scenario.size * 0.4);
      sun.color.setHex(m.sol).lerp(COLOR_DE_LA_LUNA, peso);
      deLaHora.sol = m.fuerza * (1 - peso) + luzDeLaLunaEnElJuego(cielo.fase, alturaDeLaLuna) * peso;
      deLaHora.soloSol = m.fuerza;
      sun.intensity = deLaHora.sol * bajoLaCapa.sol;
      deLaHora.relleno = m.relleno;
      deLaHora.ambiente.setHex(m.ambiente);
      ambient.intensity = m.relleno;
      ambient.color.setHex(m.ambiente);

      /*
       * **Y las nubes con la luz de la hora.** Eran blancas siempre, y una
       * nube blanca de mediodía bajo un cielo de ocaso —o de noche— es una
       * pegatina. Se alumbran como se alumbra el suelo: el cielo entero más
       * un poco de sol.
       */
      // Y de noche la luz directa es la de la Luna: las nubes con luna, plateadas.
      const luz = new Color(m.ambiente).multiplyScalar(m.relleno * 0.6);
      luz.add(sun.color.clone().multiplyScalar(deLaHora.sol * 0.25));
      luz.r = Math.min(1, luz.r);
      luz.g = Math.min(1, luz.g);
      luz.b = Math.min(1, luz.b);
      deLaHora.nubes.copy(luz);
      for (const capa of bancoDeNubes.children)
        ((capa as Mesh).material as MeshBasicMaterial).color
          .copy(luz)
          .multiplyScalar(bajoLaCapa.nubes);

      /*
       * **Y el cielo de noche de esta hora**: las estrellas, la Luna y la Vía
       * Láctea donde están en este sitio a esta hora de sol, del mismo
       * instante que el sol de arriba.
       */
      estrellado.ponerCielo(cielo);
      /*
       * **Lo que deja ver la Luna** de la Vía Láctea y de las Nubes de
       * Magallanes. Las Nubes, en su sitio; y si están bajo el horizonte,
       * cero, que así la cúpula ni las calcula. Desde Canarias, siempre.
       */
      const zenitDeLaLuna = 90 - alturaDeLaLuna;
      contraLaLuna.via = loQueDejaVerLaLuna(cielo.fase, zenitDeLaLuna, 0, zenitDeLaLuna);
      const contra = (nube: NubeDelCatalogo): number => {
        const d = direccionDeLaNube(nube, cielo!);
        const altura = (Math.asin(Math.max(-1, Math.min(1, d[1]))) * 180) / Math.PI;
        if (altura < -(nube.d25 / 2) * HASTA_EL_D25) return 0;
        const coseno = d[0] * cielo!.luna[0] + d[1] * cielo!.luna[1] + d[2] * cielo!.luna[2];
        const rho = (Math.acos(Math.max(-1, Math.min(1, coseno))) * 180) / Math.PI;
        return loQueDejaVerLaLuna(cielo!.fase, rho, Math.max(0, 90 - altura), zenitDeLaLuna);
      };
      contraLaLuna.grande = contra(NUBE_GRANDE);
      contraLaLuna.pequena = contra(NUBE_PEQUENA);
      // La Luna en el cenit en veces el cielo natural, para el resplandor.
      material.uniforms.lunaEnElCenit!.value = 1 / Math.max(contraLaLuna.via, 1e-6) - 1;
      // Y las luces de las ciudades, encendidas con el sol: el resplandor se repone.
      encendido = encendidoSegunElSol(sunDirection.y);
      resplandorDesde.set(Infinity, 0, 0);
      const g = cielo.galacticasDesdeMundo;
      (material.uniforms.alGalactico!.value as Matrix3).set(
        g[0], g[1], g[2], g[3], g[4], g[5], g[6], g[7], g[8],
      );
      deNoche = m.estrellas;
      if (deNoche > 0) pedirEstrellas();
      ponerElBrilloDeNoche();
      // Y con la noche, el color de la pintura del avión: ver `de-noche-sin-color.ts`.
      ponerLaNoche(deNoche);

      /*
       * **La niebla toma el color del horizonte.**
       *
       * Estaba fija y gris, y una niebla gris con un cielo naranja es lo que
       * delata que el atardecer está pintado encima en vez de ser la luz que
       * hay. Es una línea y es de las cosas que más se notan.
       */
      /*
       * Y un poco del lado del sol: la niebla es una sola para todas las
       * direcciones, y con el malva de enfrente a secas el monte recortado
       * contra el ocaso se apagaba hacia un color que no tiene detrás.
       */
      deLaHora.bruma
        .setHex(m.horizonte)
        .lerp(nieblaDelSol.setHex(m.horizonteSol), 0.3);
      fog.color.copy(deLaHora.bruma);
      /*
       * **Y desde el ADR 0035, cada dirección con su horizonte**: los dos
       * colores, y la mezcla la hace el trozo de niebla según se mire hacia
       * el sol o no. Ver `niebla.ts`.
       */
      deLaHora.brumaLejos.setHex(m.horizonte);
      deLaHora.brumaSol.setHex(m.horizonteSol);
    },
    ponerNiebla(bruma: number, minimo: number) {
      niebla.bruma = bruma;
      niebla.minimo = minimo;
    },
    ponerRelampago(cuanto: number) {
      relampago = Math.max(0, Math.min(1, cuanto));
    },
    ponerDentroDeLaTormenta(cuanto: number) {
      enLaTormenta = Math.max(0, Math.min(1, cuanto));
    },
    ponerDentroDelCumulo(cuanto: number) {
      enElCumulo = Math.max(0, Math.min(1, cuanto));
    },
    ponerDeslumbre(cuanto: number) {
      deslumbre = Math.max(0, Math.min(1, cuanto));
      // Se vuelve a poner la hora que ya había: es lo que recalcula el halo, y
      // así el deslumbre no tiene su propia copia de esa cuenta.
      rig.ponerHora(rig.hora);
    },
  };

  rig.ponerHora(12);
  /*
   * Lo que el agua necesita saber cada fotograma: la luz que hay ahora —el
   * rayo de una tormenta la cambia sin pasar por `ponerHora`— y la niebla a
   * la altura del ojo. Ver `updateSky`.
   */
  group.userData.alPaso = (ojo: Vector3): void => {
    /*
     * **El resplandor de las ciudades desde el ojo**: el ojo en grados, con
     * el origen del mundo en el sitio del cielo, y su altura sobre el mar.
     * Se repone cada doscientos metros, que es lo que hace falta para que la
     * cúpula de una ciudad no salte: a cinco kilómetros es un grado. **Y al
     * subir por la capa de nubes**, que por encima tapa la luz de las ciudades
     * de debajo: el mar de nubes desde el Teide.
     */
    const capa = capaPuesta();
    const pasa = loQueDejaPasarLaCapa(capa, ojo.y);
    // Por centésimas, y al llegar a toda o a nada: encima del mar de nubes cerrado, ni una.
    const cambiaLaCapa =
      pasa !== resplandorPasa && (Math.abs(pasa - resplandorPasa) > 0.01 || pasa === 0 || pasa === 1);
    if (resplandorDesde.distanceToSquared(ojo) > 200 * 200 || cambiaLaCapa) {
      resplandorDesde.copy(ojo);
      resplandorPasa = pasa;
      const lat = sitio.lat - ojo.z / KM_POR_GRADO / 1000;
      const lon = sitio.lon + ojo.x / (KM_POR_GRADO * 1000 * Math.cos((lat * Math.PI) / 180));
      ponerResplandor(resplandor, lat, lon, ojo.y - scenario.waterLevel, encendido * pasa);
      const r = uniformesDelResplandor.resplandores.value;
      for (let i = 0; i < CUANTAS_PRINCIPALES; i++) {
        r[i]!.fromArray(resplandor.principales, i * 4);
      }
      uniformesDelResplandor.resplandorDifuso.value = resplandor.difuso;
      // Y la luz de la capa donde está el ojo, para cuando se está dentro.
      const enElOjo = capa
        ? luzEnLaCapa(lat, lon, capa.techo - capa.base, encendido)
        : { abajo: 0, arriba: 0 };
      luzDeLaCapa.abajo = enElOjo.abajo;
      luzDeLaCapa.arriba = enElOjo.arriba;
    }
    /*
     * **La luz de las ciudades en la capa**, pintada en la rejilla: al poner
     * la capa o cambiarla, al cambiar de sitio y cuando el ojo se ha ido un
     * sexto de la capa de donde se pintó. Con las luces apagadas no se pinta:
     * la cuenta es con todo encendido, y lo de la hora va en la fuerza.
     */
    const ladoDeLaCapa = scenario.size * 4;
    if (capa && encendido > 0) {
      const pintada = luzDeLaCapa.capa;
      const centro = ciudadEnLaCapa.centro.value;
      if (
        !pintada ||
        pintada.base !== capa.base ||
        pintada.techo !== capa.techo ||
        Math.hypot(ojo.x - centro.x, ojo.z - centro.y) > ladoDeLaCapa / 6
      ) {
        const lat = sitio.lat - ojo.z / KM_POR_GRADO / 1000;
        const lon = sitio.lon + ojo.x / (KM_POR_GRADO * 1000 * Math.cos((lat * Math.PI) / 180));
        const lado = ladoDeLaCapa * LA_REJILLA_CUBRE;
        luzDeLaCapa.maximo = pintarLuzDeLaCapa(casillas, CASILLAS_DE_LA_LUZ, lat, lon, lado / 1000);
        rejilla.needsUpdate = true;
        centro.set(ojo.x, ojo.z);
        ciudadEnLaCapa.lado.value = lado;
        luzDeLaCapa.capa = capa;
        luzDeLaCapa.cruza = loQueCruzaLaCapa(capa.techo - capa.base);
        // Y la del ojo, que con una capa nueva no espera a los doscientos metros.
        const enElOjo = luzEnLaCapa(lat, lon, capa.techo - capa.base, encendido);
        luzDeLaCapa.abajo = enElOjo.abajo;
        luzDeLaCapa.arriba = enElOjo.arriba;
      }
    }
    /** La fuerza de la cara de abajo, en lineal: de día o sin capa, cero. */
    const luzAbajo =
      capa && encendido > 0 ? luzDeLaCapa.maximo * encendido * CIELO_NATURAL_EN_EL_JUEGO : 0;
    const arribaPorAbajo = luzDeLaCapa.cruza / Math.max(1e-6, 1 - luzDeLaCapa.cruza);
    /*
     * **La capa vista desde el ojo.** `subido` va de cero en la base a uno
     * en el techo; `enLaNube`, de cero a uno según cuánta nube hay donde está
     * el ojo, con el mismo dibujo que se pinta: un hueco es un hueco.
     */
    const dibujo = bancoDeNubes.userData.dibujo as DibujoDeLaCapa | undefined;
    const subido = capa ? suave(capa.base, capa.techo, ojo.y) : 1;
    enLaNube = Math.max(
      capa && dibujo ? cuantoDentro(densidadEnLaCapa(dibujo, ojo.x, ojo.y, ojo.z)) : 0,
      // Y dentro de la tormenta, también: es una nube, y con agua dentro.
      enLaTormenta,
      // Y en un cúmulo de los de las térmicas: entrar en una nube funde a blanco.
      enElCumulo,
    );
    /*
     * **Debajo de una capa que tapa, sin sol.** Con el cielo cubierto no hay
     * sombras: la luz llega de toda la nube y no de un punto. Con la luz del
     * sol entera debajo de una capa cerrada, el suelo salía con sus sombras
     * de mediodía bajo un techo gris. Va de nada con la capa a medias a tres
     * cuartos menos con ocho octavos, y se vuelve a encender al subir por
     * ella: **al salir por arriba, el sol encima**.
     *
     * Y la cara de abajo de las nubes, gris: lo blanco es lo que les da el
     * sol, y el sol les da por arriba.
     */
    const cubre = capa ? Math.max(0, Math.min(1, (capa.tapadura - 0.5) / 0.5)) : 0;
    bajoLaCapa.sol = 1 - 0.75 * cubre * (1 - subido);
    /*
     * **Y las estrellas, con la misma capa.** Debajo de un cielo cubierto no
     * se ve ninguna; con la capa rota, las de los huecos —la propia nube tapa
     * las que tiene delante—; y al salir por encima, todas. Dentro de la
     * nube, ni una. Ver `ponerElBrilloDeNoche`.
     */
    const antes = porLasNubes;
    porLasNubes = (1 - cubre * (1 - subido)) * (1 - enLaNube);
    if (Math.abs(porLasNubes - antes) > 1e-3) ponerElBrilloDeNoche();
    bajoLaCapa.nubes = capa ? 1 - 0.45 * capa.tapadura * (1 - subido) : 1;
    sun.intensity = deLaHora.sol * bajoLaCapa.sol;
    /*
     * **Y el rayo, como luz de relleno.** Llega de toda la nube y no de un
     * punto, así que no echa sombras: sube la luz que rellena y la tiñe del
     * blanco frío de la descarga. De noche se ve el avión y la cara de abajo
     * de las nubes se enciende —medido con la tarjeta del portátil, la capa
     * pasa de 0,04 a casi 0,2 de luz—, que es lo que hace un rayo; de día,
     * con la luz que ya hay, se nota menos, como en uno de verdad. Sin llegar
     * a blanco en ninguna de las dos. Ver `relampago.ts`.
     */
    ambient.intensity = deLaHora.relleno + relampago * LUZ_DEL_RAYO;
    ambient.color.copy(deLaHora.ambiente).lerp(COLOR_DEL_RAYO, relampago * 0.6);
    for (const lamina of bancoDeNubes.children) {
      ((lamina as Mesh).material as MeshBasicMaterial).color
        .copy(deLaHora.nubes)
        .multiplyScalar(bajoLaCapa.nubes)
        .lerp(COLOR_DEL_RAYO, relampago * 0.55);
      /*
       * **Y desde encima, después del mar.** El agua es transparente y va en
       * su turno, después de las nubes —ver `vestirElAgua` en `terrain.ts`—,
       * y como la nube no escribe profundidad, el mar se pintaba **encima**
       * de la capa: desde arriba no se veía, y se volaba sobre un mar de
       * nubes viendo el mar. La lámina que queda por debajo del ojo va
       * después del agua; la de encima, antes, como siempre.
       */
      const debajo = bancoDeNubes.position.y + lamina.position.y < ojo.y;
      lamina.renderOrder = debajo ? TURNO_DE_LA_LAMINA_DE_DEBAJO : -1;
      /*
       * **Y la cara que se ve, con la luz de la ciudad de debajo**: desde
       * encima, la de arriba, con lo que cruza la capa; desde debajo, la de
       * abajo, con lo que devuelve. Ver `luzEnLaCapa`.
       */
      const material = (lamina as Mesh).material as MeshBasicMaterial;
      (material.userData.luzDeLaCiudad as { value: number }).value =
        luzAbajo * (debajo ? arribaPorAbajo : 1);
    }
    /*
     * **Y dentro, gris.** El color de la nube a la altura del ojo —más
     * oscura abajo, que es donde menos luz le llega—, y a él se van la
     * bruma, el cielo y el mar. Ver `enLaNube` en `GLSL_COMUN`.
     */
    const gris =
      0.2126 * deLaHora.nubes.r +
      0.7152 * deLaHora.nubes.g +
      0.0722 * deLaHora.nubes.b;
    /*
     * Casi gris: dentro, la luz llega rebotada de todas partes y pierde el
     * color de la hora. Con el tinte entero, la nube de las tres de la tarde
     * era una tormenta de arena.
     */
    colorDeLaNube
      .setRGB(gris, gris, gris)
      .lerp(deLaHora.nubes, 0.35)
      .multiplyScalar(0.55 + 0.45 * subido)
      // Y dentro de una tormenta, más oscuro: el agua tapa la luz de arriba.
      .multiplyScalar(1 - 0.45 * enLaTormenta)
      // Dentro de la nube el rayo lo enciende todo, pero a medias: es la
      // pantalla entera, y lo que se quiere es un fogonazo, no un flash.
      .lerp(COLOR_DEL_RAYO, relampago * 0.4);
    /*
     * Y de noche, la luz de la ciudad de debajo, la misma que en las
     * láminas: la de la cara de abajo en la base y la de la de arriba en el
     * techo. Ver `luzEnLaCapa`.
     */
    if (capa && encendido > 0) {
      const dentro =
        (luzDeLaCapa.abajo + (luzDeLaCapa.arriba - luzDeLaCapa.abajo) * subido) *
        CIELO_NATURAL_EN_EL_JUEGO;
      colorDeLaNube.r += COLOR_DEL_RESPLANDOR[0] * dentro;
      colorDeLaNube.g += COLOR_DEL_RESPLANDOR[1] * dentro;
      colorDeLaNube.b += COLOR_DEL_RESPLANDOR[2] * dentro;
    }
    compartidos.enLaNube.value = enLaNube;
    fog.color
      .copy(deLaHora.bruma)
      .lerp(colorDeLaNube, Math.min(1, enLaNube * 1.5))
      // Y la bruma, que en una tormenta es casi todo lo que se ve.
      .lerp(COLOR_DEL_RAYO, relampago * 0.4);
    // La bruma por dirección, con la misma nube y el mismo rayo encima. En
    // sRGB, como `fogColor`: la niebla se mezcla después del paso a pantalla.
    nieblaLejos
      .copy(deLaHora.brumaLejos)
      .lerp(colorDeLaNube, Math.min(1, enLaNube * 1.5))
      .lerp(COLOR_DEL_RAYO, relampago * 0.4);
    nieblaSol
      .copy(deLaHora.brumaSol)
      .lerp(colorDeLaNube, Math.min(1, enLaNube * 1.5))
      .lerp(COLOR_DEL_RAYO, relampago * 0.4);
    ponerNieblaDelSol(
      nieblaLejos.getRGB(rgbLejos, SRGBColorSpace),
      nieblaSol.getRGB(rgbSol, SRGBColorSpace),
      sunDirection,
    );
    compartidos.luzDelSol.value = deLaHora.soloSol * bajoLaCapa.sol;
    compartidos.luzDeRelleno.value
      .copy(relleno.copy(ambient.color))
      .multiplyScalar(ambient.intensity);
    /*
     * La bruma de siempre, lo que pone el parte o la lluvia y lo que pone la
     * nube. **Lo del parte solo debajo de la capa**: la visibilidad del METAR
     * la mide la estación, y la lluvia cae de la nube hacia abajo; encima del
     * techo el aire está limpio, que es por lo que se sale a ver el sol.
     */
    fog.density = Math.max(
      niebla.bruma * brumaALaAltura(ojo.y),
      niebla.minimo * (capa ? 1 - subido : 1),
      enLaNube * NIEBLA_EN_LA_NUBE,
    );
    // El horizonte del mar desde esta altura. Ver `horizonteDesde`.
    const { pendiente, seno } = horizonteDesde(
      ojo.y - scenario.waterLevel,
      compartidos.curvatura.value,
    );
    compartidos.pendienteDelHorizonte.value = pendiente;
    compartidos.senoDelHorizonte.value = seno;
    estrellado.ponerHorizonte(seno);
  };
  return rig;
}

/**
 * Enciende o apaga el banco de nubes: a qué altura, y cuánto tapa.
 *
 * `tapadura` va de cero a uno y es lo que separa «hay cuatro nubes sueltas» de
 * «no se ve el suelo». No basta con subirlas o bajarlas: unas nubes muy altas y
 * muy opacas siguen siendo un techo, y unas bajas y transparentes siguen siendo
 * un día claro. Lo que cuenta es cuánto tapan.
 */
export function ponerNubes(
  rig: SkyRig,
  alturaM: number | null,
  tapadura = 0.5,
  /** De la base al techo, m. Ver `grosorDeLaCapa`. */
  grosor = 280,
): void {
  const banco = rig.group.getObjectByName("nubes");
  if (!banco) return;
  banco.visible = alturaM !== null;
  if (alturaM === null) {
    banco.userData.capa = null;
    banco.userData.dibujo = undefined;
    return;
  }
  banco.position.y = alturaM;
  const separacion = grosor / Math.max(1, banco.children.length - 1);
  banco.children.forEach((lamina, i) => {
    lamina.position.y = i * separacion;
    const mat = (lamina as Mesh).material as MeshBasicMaterial;
    mat.opacity = opacidadDeLaLamina(tapadura);
  });
  const umbral = banco.userData.umbral as { value: number } | undefined;
  const corte = umbralDeLaNube(tapadura);
  if (umbral) umbral.value = corte;
  const capa: CapaDeNubes = { base: alturaM, techo: alturaM + grosor, tapadura };
  banco.userData.capa = capa;
  const dibujo: DibujoDeLaCapa = {
    base: alturaM,
    separacion,
    ruidos: banco.userData.ruidos as Float32Array[],
    desfases: banco.userData.desfases as [number, number][],
    paso: banco.userData.paso as number,
    umbral: corte,
  };
  banco.userData.dibujo = dibujo;
}

/**
 * Dónde se pone el banco de nubes con la cámara ahí.
 *
 * **A saltos, no pegado.** `updateSky` copiaba la posición de la cámara tal
 * cual, así que el banco entero viajaba con el avión y **las nubes no pasaban
 * nunca**: volando a doscientos metros por segundo bajo una capa de cúmulos, el
 * cielo estaba tan quieto como el salpicadero. Y la sensación de velocidad en
 * vuelo alto es justamente eso, lo que pasa por encima.
 *
 * El truco es el de cualquier plano infinito: el dibujo de la nube se repite
 * cada `paso` metros, así que si el banco se mueve **en múltiplos de ese paso**
 * el patrón encaja consigo mismo y el salto no se ve. Entre salto y salto las
 * nubes se quedan quietas en el mundo, que es lo que hace que pasen.
 *
 * Está aparte y no dentro de `updateSky` para poder probarla: montar el cielo
 * entero necesita un lienzo, y este proyecto no trae DOM en las pruebas. Lo que
 * se puede probar es la cuenta, que es donde estaba el fallo.
 */
export function dondeVaElBanco(donde: number, paso: number): number {
  if (!(paso > 0)) return donde;
  return Math.round(donde / paso) * paso;
}

/** El domo sigue a la cámara para que el horizonte no se acerque nunca. */
export function updateSky(rig: SkyRig, cameraPosition: Vector3): void {
  (rig.group.userData.alPaso as ((ojo: Vector3) => void) | undefined)?.(
    cameraPosition,
  );
  const dome = rig.group.getObjectByName("cielo");
  if (dome) dome.position.copy(cameraPosition);
  // Las nubes siguen a la cámara **solo en horizontal y a saltos**: en vertical
  // están donde están, que es lo que permite atravesarlas. Ver `dondeVaElBanco`.
  const banco = rig.group.getObjectByName("nubes");
  if (banco) {
    const paso = (banco.userData.paso as number | undefined) ?? 0;
    banco.position.x = dondeVaElBanco(cameraPosition.x, paso);
    banco.position.z = dondeVaElBanco(cameraPosition.z, paso);
  }
}

export type { Fog };

/**
 * **Los mandos de verdad**: el mando de consola y el joystick de vuelo, leídos
 * con la Gamepad API del navegador.
 *
 * ## Por qué un reparto por aparato
 *
 * El navegador da los ejes y los botones de cualquier mando como una lista de
 * números, y solo garantiza qué es cada uno en los que declara el reparto
 * «standard» —los de consola, tipo Xbox—. Un joystick de vuelo no lo declara:
 * cada fabricante pone la palanca de gases, el giro del mango y la seta donde
 * le parece, y el navegador los numera además distinto según el sistema. Leído
 * como si fuera un mando de consola, la palanca de gases no hace nada y el
 * timón sale de un eje que no es.
 *
 * Así que aquí se mira **qué aparato es**, por su nombre —`pad.id`—, y se lee
 * con su reparto. Hoy hay dos: el de consola y el **Thrustmaster T.Flight
 * HOTAS X**, que es el que va a usar quien prueba el juego y uno de los más
 * comunes entre quienes vuelan en simulador. Cualquier otro se lee como hasta
 * ahora, con el reparto de consola.
 *
 * ## El HOTAS X, y lo que no se ha podido probar
 *
 * **Este reparto está escrito sin el aparato delante**: sale de su manual, de
 * cómo describe sus ejes por USB —un dispositivo HID normal: X e Y la
 * palanca, Rz el giro del mango, y la palanca de gases y el balancín de su
 * base en Z y en el eje «deslizador»— y de cómo los numera cada navegador.
 * Lo que puede no salir a la primera, y está hecho para que se note y se
 * arregle aquí mismo:
 *
 * - **Qué eje es la palanca de gases y cuál el balancín.** Los dos están en la
 *   base de gases y el manual no dice cuál va en Z. No se adivina: se
 *   distingue mirándolos, porque **el balancín tiene muelle** y vuelve al
 *   centro, y la palanca de gases se queda donde se deja —casi siempre atrás,
 *   al ralentí—. En cuanto uno de los dos está lejos del centro y el otro no,
 *   ése es el gas. Ver `GasDelHotas`.
 * - **Hacia dónde da más gas.** Se supone que hacia delante es −1, que es lo
 *   habitual en los joysticks por USB. Si sale al revés, es `GAS_HACIA_DELANTE`.
 * - **La numeración de los ejes.** Chrome en Windows los pone por su código
 *   HID —X 0, Y 1, Z 2, Rz 5, deslizador 6 y la seta en el 9, en un solo
 *   número—; en Linux, por el orden del núcleo —X, Y, Z, Rz, gas y la seta en
 *   dos ejes, 5 y 6—. Se distingue por cuántos ejes trae.
 *
 * ## El reparto, botón a botón
 *
 * Con el número que lleva impreso el aparato (el navegador cuenta desde 0):
 *
 * | Mando                         | Hace                                  |
 * | ----------------------------- | ------------------------------------- |
 * | Palanca, adelante y atrás     | morro abajo y arriba                  |
 * | Palanca, a los lados          | alabeo                                |
 * | Giro del mango, o el balancín | timón (pedales)                       |
 * | Palanca de gases              | gas                                   |
 * | 1, el gatillo                 | freno de ruedas, mientras se aprieta  |
 * | 2, el botón del pulgar        | aerofrenos: abrir o cerrar            |
 * | Seta, arriba y abajo          | compensador (TRIM), como en un cuerno |
 * | 5, en la base de gases        | flaps una muesca arriba               |
 * | 6, en la base de gases        | flaps una muesca abajo                |
 * | 7, en la base de gases        | tren: subir o bajar                   |
 * | 8, en la base de gases        | reversa, mientras se aprieta          |
 * | ST, en la base de gases       | el motor: arrancar o apagar           |
 *
 * El freno en el gatillo es lo que hacen casi todos los simuladores con este
 * joystick, que no trae pedales; el compensador en la seta es el interruptor
 * del cuerno de cualquier avión con compensador eléctrico. Ver
 * `flight/palanca-de-teclado.ts`.
 *
 * ## Y el de consola
 *
 * El de siempre —ver `readGamepad` en `input.ts`—, con lo que le faltaba:
 * palanca izquierda alabeo y cabeceo, la derecha de lado el timón, gatillo
 * derecho gas e izquierdo freno, A freno, cruceta arriba y abajo
 * compensador, y ahora **LB y RB los flaps** —una muesca arriba y abajo—,
 * **Y el tren** y **X los aerofrenos**.
 *
 * ## Y la llave, en el botón de empezar
 *
 * **Con un mando en la mano no había forma de arrancar el motor**: la llave
 * era la I del teclado o la tarjeta que se toca, y quien vuela con el mando no
 * tiene ninguna de las dos a mano. Ahora es el botón de empezar —el de las
 * tres rayas en un mando de consola, el ST en la base de gases del HOTAS X—,
 * que es el noveno en los dos repartos. Arrancar es empezar, y es el botón que
 * cualquiera busca para eso. Y no tiene peligro en el aire: la llave solo
 * responde parado en el suelo (ver `toggleEngine` en `game.ts`). Lo pidió el
 * modo inicio, que enseña a arrancar con el mando que se tenga en la mano.
 *
 * ## Todos a la vez: palanca, cuadrante de gases y pedales
 *
 * Quien vuela en serio no tiene un aparato sino tres —la palanca, el cuadrante
 * de gases y los pedales—, y el navegador los da como tres mandos sueltos. Se
 * leían solo el primero, así que con pedales el timón no hacía nada. Ahora se
 * leen **todos los conectados** y se juntan en una sola lectura: ver
 * `JuntaDeMandos`.
 *
 * Cada mando de vuelo —la palanca (alabeo y cabeceo), el timón y el gas— es de
 * **quien lo movió el último**: si hay dos que lo dan —dos palancas, o el giro
 * del mango del HOTAS y unos pedales—, manda el que se mueve, igual que entre
 * el teclado y el mando (`mandaQuienSeMueve` en `input.ts`). Es por mando y no
 * por aparato a propósito: la palanca del HOTAS se mueve todo el rato, y si
 * ganara el aparato que se usa, el giro de su mango le quitaría el timón a los
 * pedales en cuanto se alabeara. Los botones no se reparten: cualquier aparato
 * que apriete el freno, frena.
 *
 * **La palanca son dos mandos que se mueven juntos**: el alabeo y el cabeceo
 * tienen cada uno su dueño, porque se asignan por separado y el alabeo de un
 * aparato y el cabeceo de otro tienen que poder convivir; pero quien mueve
 * una palanca se queda con todo lo que da de ella. Sin asignar, con dos
 * joysticks manda el que se mueve, entero, como siempre.
 *
 * ## Los pedales y los cuadrantes, y lo que se ha escrito sin ellos delante
 *
 * **Qué aparato es**, por su número USB, que sí tiene fuente: la lista pública
 * de números USB (`usb.ids`, linux-usb.org) da 044f:b678 a los Thrustmaster
 * T.Flight Rudder Pedals (TFRP), 044f:b679 a los T-Rudder, 06a3:0763 a los
 * Saitek —hoy Logitech— Pro Flight Rudder Pedals, 06a3:0764 a los Saitek
 * Combat Rudder; y de cuadrantes de gases, 06a3:0c2d al Saitek Pro Flight
 * Quadrant, 044f:b687 al TWCS Throttle, 044f:0404 al Throttle del HOTAS
 * Warthog y 0738:a215 al Throttle del X-55. Y si el nombre que da el aparato
 * dice «rudder» o «pedals», o «throttle» o «quadrant», también: es lo que el
 * fabricante grabó en él.
 *
 * **Qué eje es cuál, no**: no se ha encontrado ni un manual ni un descriptor
 * USB publicado que lo diga. Los foros de simuladores ponen los frenos de los
 * Saitek en X e Y y el timón unos en Rz y otros en Z; los del TFRP cambian con
 * el adaptador y con por dónde se enchufen. Así que no se escribe como dato:
 * **se reconoce por cómo se comporta**, como el gas del HOTAS X. Ver
 * `ComoSeQuedan`:
 *
 * - **En los pedales, un freno de pie descansa en un extremo** —suelto, a
 *   tope— y **el timón en el centro**, que tiene muelle. Quietos al
 *   enchufarlos, los frenos se ven enseguida, y cuánto se pisa uno es lo que
 *   se ha ido de su extremo. El timón no se ve quieto, porque en el centro
 *   hay también ejes que no existen —los que Chrome en Windows pone a cero al
 *   numerar por código—: es **el eje que se mueve sin ser un freno**. Se ha
 *   supuesto que el pedal derecho adelante da timón a la derecha —positivo,
 *   como el giro del mango—; si sale al revés, es `TIMON_DE_LOS_PEDALES`. Y
 *   los dos frenos frenan igual, que el modelo de vuelo no sabe de frenada
 *   diferencial.
 * - **En un cuadrante, una palanca de gases se queda donde se deja** —casi
 *   siempre atrás, al ralentí—; un balancín o una seta con muelle vuelven al
 *   centro. Las palancas son los ejes que se ven quietos lejos del centro, y
 *   el gas es **la palanca que se movió la última**, que con tres palancas en
 *   un avión de un motor es la que quien juega ha elegido para el gas. Hacia
 *   dónde da más gas se ha supuesto igual que en el HOTAS X:
 *   `GAS_HACIA_DELANTE`.
 *
 * Cómo se notará si algo sale mal: unos pedales que no mueven el timón, o que
 *   lo mueven al revés; un freno que frena sin pisarlo; una palanca de gases
 *   que hay que mover dos veces o que da gas al revés. Se arregla aquí para
 *   todos, y **quien juega lo arregla sin esperar**: la pantalla de teclas,
 *   con un mando puesto, le pregunta qué eje es cada mando —«mové el eje que
 *   quieras para el gas»— y lo asignado manda sobre lo reconocido. Ver
 *   `flight/asignacion-de-ejes.ts`.
 *
 * Un aparato que no es ninguno de éstos se lee como hasta ahora: con el
 * reparto de consola.
 */

import {
  BOTONES_DE_VUELO,
  EJES_DE_VUELO,
  gatilloComoEje,
  tieneAlgo,
  type AsignacionDeAparato,
  type Curva,
  type EjeAsignado,
  type EjeDeVuelo,
  type TablaDeEjes,
} from "./asignacion-de-ejes";

/**
 * **Con qué se está jugando**: el teclado —o el ratón, que es un ordenador—,
 * el dedo en la pantalla, un mando de consola o un joystick de vuelo. Lo
 * apunta `InputManager.ultimoMando` y lo dibuja el modo inicio.
 */
export type Mando = "teclado" | "dedo" | "consola" | "joystick";

/**
 * **Qué aparato es**: el mando de consola, el HOTAS X, unos pedales o un
 * cuadrante de gases. Cualquiera que no se conoce es «consola».
 */
export type Aparato = "consola" | "hotas-x" | "pedales" | "cuadrante";

/**
 * Qué mandos de vuelo da un aparato: unos pedales no dan palanca ni gas. La
 * palanca son dos, alabeo y cabeceo, porque pueden salir de dos aparatos: ver
 * `JuntaDeMandos`.
 */
export interface LoQueDa {
  readonly alabeo: boolean;
  readonly cabeceo: boolean;
  readonly timon: boolean;
  readonly gas: boolean;
}

/** Lo que se lee de un mando: lo mínimo de `Gamepad`, para poder probarlo. */
export interface MandoLeible {
  readonly id: string;
  readonly mapping: string;
  readonly axes: readonly number[];
  readonly buttons: readonly { readonly pressed: boolean; readonly value: number }[];
}

/** Lo que dice un mando en este fotograma, ya con su reparto. */
export interface LecturaDelMando {
  /** Qué aparato es. */
  readonly aparato: Aparato;
  /** Qué mandos de vuelo da. Ver `JuntaDeMandos`. */
  readonly da: LoQueDa;
  /** −1 a 1, ya sin zona muerta. Cabeceo positivo morro arriba. */
  readonly roll: number;
  readonly pitch: number;
  readonly rudder: number;
  /** El gas, 0 a 1, si el aparato lo tiene; si no, `undefined`. */
  readonly throttle: number | undefined;
  readonly brakes: boolean;
  readonly trimArriba: boolean;
  readonly trimAbajo: boolean;
  /** Botones que se pulsan: flaps una muesca arriba y abajo, tren, aerofrenos. */
  readonly flapsArriba: boolean;
  readonly flapsAbajo: boolean;
  readonly tren: boolean;
  readonly aerofrenos: boolean;
  readonly reversa: boolean;
  /** El botón de empezar: la llave del motor. Ver la cabecera. */
  readonly motor: boolean;
  /**
   * Cambiar el punto de vista y reiniciar el vuelo: ningún reparto los trae,
   * solo un botón que quien juega les asigna. Ver `flight/asignacion-de-ejes.ts`.
   */
  readonly camara: boolean;
  readonly reiniciar: boolean;
}

/** La zona muerta de las palancas de consola, que tiemblan. */
export const ZONA_MUERTA = 0.12;
/** Y la del joystick, que es más fino: con la de consola se perdía precisión. */
export const ZONA_MUERTA_DEL_JOYSTICK = 0.04;
/** Y la del giro del mango, que con la mano en la palanca se tuerce sin querer. */
export const ZONA_MUERTA_DEL_GIRO = 0.15;

/**
 * Hacia dónde da gas la palanca del HOTAS X: −1 si a fondo hacia delante lee
 * −1, que es lo habitual. **Sin probar con el aparato**: si sale al revés,
 * aquí se cambia el signo.
 */
export const GAS_HACIA_DELANTE = -1;

/** Si este mando es un Thrustmaster T.Flight HOTAS X. */
export function esHotasX(id: string): boolean {
  // Por el nombre, que es como lo enseñan Chrome y Firefox, o por el
  // fabricante y el modelo USB: 044f es Thrustmaster y b108 este joystick.
  return /t\.?\s*flight\s*hotas\s*x/i.test(id) || /044f.{0,12}b108/i.test(id);
}

/**
 * Si el nombre lleva este fabricante y este modelo USB. Chrome los pone como
 * «Vendor: 06a3 Product: 0763» y Firefox como «06a3-0763-…».
 */
const esUsb = (id: string, fabricante: string, modelo: string): boolean =>
  new RegExp(`${fabricante}.{0,12}${modelo}`, "i").test(id);

/** Los pedales con número USB en `usb.ids`. Ver la cabecera. */
const PEDALES_USB: readonly (readonly [string, string])[] = [
  ["044f", "b678"], // Thrustmaster T.Flight Rudder Pedals (TFRP)
  ["044f", "b679"], // Thrustmaster T-Rudder
  ["06a3", "0763"], // Saitek (Logitech) Pro Flight Rudder Pedals
  ["06a3", "0764"], // Saitek Combat Rudder Pedals
];

/** Y los cuadrantes de gases. */
const CUADRANTES_USB: readonly (readonly [string, string])[] = [
  ["06a3", "0c2d"], // Saitek (Logitech) Pro Flight Quadrant
  ["044f", "b687"], // Thrustmaster TWCS Throttle
  ["044f", "0404"], // Thrustmaster HOTAS Warthog Throttle
  ["0738", "a215"], // Saitek X-55 Rhino Throttle
];

/**
 * **Qué aparato es**, por su número USB o por lo que dice su nombre. Uno que
 * se declara con el reparto estándar es un mando de consola, se llame como se
 * llame; y un volante con pedales no son unos pedales de timón.
 */
export function queAparato(m: Pick<MandoLeible, "id" | "mapping">): Aparato {
  if (esHotasX(m.id)) return "hotas-x";
  if (m.mapping === "standard") return "consola";
  if (PEDALES_USB.some(([f, p]) => esUsb(m.id, f, p))) return "pedales";
  if (CUADRANTES_USB.some(([f, p]) => esUsb(m.id, f, p))) return "cuadrante";
  if (/wheel|volante|racing/i.test(m.id)) return "consola";
  if (/rudder|pedals?\b/i.test(m.id)) return "pedales";
  if (/\b(throttle|quadrant)\b/i.test(m.id) && !/joystick|stick/i.test(m.id)) return "cuadrante";
  return "consola";
}

export function aplicarZonaMuerta(v: number, zona: number): number {
  if (!Number.isFinite(v) || Math.abs(v) < zona) return 0;
  return Math.sign(v) * Math.min(1, (Math.abs(v) - zona) / (1 - zona));
}

/**
 * Cuánto se aplana el centro con la curva suave: la pendiente en el centro es
 * `1 − SUAVIDAD`. Con 0,6, media palanca da algo más de un cuarto, y a fondo
 * sigue siendo todo.
 */
export const SUAVIDAD = 0.6;

/**
 * **Cómo responde un eje con centro**: primero la zona muerta y, sobre lo que
 * queda, la curva. La suave es `(1 − k)·x + k·x³`: impar —a un lado lo mismo
 * que al otro—, siempre creciente, llega a 1 a fondo y en el centro es más
 * plana. Lineal, no se toca: sale exactamente lo de `aplicarZonaMuerta`, que
 * es lo que salía antes de poder elegir.
 */
export function respuestaDelEje(v: number, zona: number, curva: Curva = "lineal"): number {
  const d = aplicarZonaMuerta(v, zona);
  if (curva === "lineal") return d;
  return (1 - SUAVIDAD) * d + SUAVIDAD * d * d * d;
}

/** La zona muerta de fábrica de lo asignado en un aparato: la de su reparto. */
export const zonaDeFabrica = (m: Pick<MandoLeible, "mapping">): number =>
  m.mapping === "standard" ? ZONA_MUERTA : ZONA_MUERTA_DEL_JOYSTICK;

const boton = (m: MandoLeible, i: number): boolean => m.buttons[i]?.pressed ?? false;
const eje = (m: MandoLeible, i: number): number => m.axes[i] ?? 0;

/**
 * **Cuál de los dos ejes de la base es la palanca de gases**: el que se queda
 * lejos del centro mientras el otro está en él. Ver la cabecera.
 *
 * Con memoria: una vez visto, ya no cambia mientras el mando siga puesto.
 */
export class GasDelHotas {
  private cual: 0 | 1 | null = null;

  /** Dados los dos candidatos, devuelve cuál es el gas: 0 el primero (Z). */
  elegir(z: number, deslizador: number): 0 | 1 {
    if (this.cual !== null) return this.cual;
    const lejos = 0.3;
    const centro = 0.08;
    if (Math.abs(z) > lejos && Math.abs(deslizador) < centro) this.cual = 0;
    else if (Math.abs(deslizador) > lejos && Math.abs(z) < centro) this.cual = 1;
    // Mientras no se sepa, Z, que es donde lo pone el manual de casi todos.
    return this.cual ?? 0;
  }

  olvidar(): void {
    this.cual = null;
  }
}

/** La seta en un solo eje, como la da Chrome en Windows: ocho direcciones. */
function setaEnUnEje(v: number): { arriba: boolean; abajo: boolean } {
  if (!Number.isFinite(v) || v > 1.05) return { arriba: false, abajo: false };
  // −1 arriba, y de ahí en séptimos de vuelta en el sentido del reloj.
  const i = ((Math.round(((v + 1) * 7) / 2) % 8) + 8) % 8;
  return { arriba: i === 7 || i === 0 || i === 1, abajo: i >= 3 && i <= 5 };
}

/**
 * Lee un mando con el reparto de su aparato y, encima, **lo que quien juega le
 * asignó** moviéndolo en la pantalla de teclas. Ver `flight/asignacion-de-ejes.ts`.
 */
export function leerMando(
  m: MandoLeible,
  gas: GasDelHotas = new GasDelHotas(),
  reposo: ComoSeQuedan = new ComoSeQuedan(),
  asignado?: AsignacionDeAparato,
): LecturaDelMando {
  if (!tieneAlgo(asignado)) return leerConReparto(m, gas, reposo);
  /*
   * **Un eje asignado ya no cuenta para lo reconocido.** Se le pasa al
   * reparto en el centro, que es lo que leen como «nada» todos: un freno de
   * pie descansa en un extremo, una palanca de gases lejos del centro y el
   * balancín del HOTAS en él. Sin esto, la palanca de gases asignada podía
   * seguir siendo el balancín que el reparto creía ver, y dar timón.
   *
   * Y lo mismo un botón asignado, o un gatillo puesto de eje: al reparto le
   * llega suelto. Si no, el gatillo izquierdo puesto de gas seguiría frenando.
   */
  const ejes = Array.from(m.axes);
  let botones: { pressed: boolean; value: number }[] | null = null;
  const soltar = (i: number): void => {
    if (i >= m.buttons.length) return;
    botones ??= Array.from(m.buttons, (b) => ({ pressed: b.pressed, value: b.value }));
    botones[i] = { pressed: false, value: 0 };
  };
  for (const que of EJES_DE_VUELO) {
    const e = asignado[que];
    if (!e) continue;
    if (e.gatillo) soltar(e.eje);
    else if (e.eje < ejes.length) ejes[e.eje] = 0;
  }
  const deBoton = asignado.botones;
  if (deBoton) for (const que of BOTONES_DE_VUELO) if (deBoton[que] !== undefined) soltar(deBoton[que]);
  const base = leerConReparto(
    { id: m.id, mapping: m.mapping, axes: ejes, buttons: botones ?? m.buttons },
    gas,
    reposo,
  );
  const zona = zonaDeFabrica(m);
  const de = (que: EjeDeVuelo): number | null => {
    const e = asignado[que];
    return e ? crudoDelEje(m, que, e, base.aparato) : null;
  };
  const responde = (que: EjeDeVuelo, v: number): number => {
    const e = asignado[que];
    return respuestaDelEje(v, e?.zona ?? zona, e?.curva);
  };
  const alabeo = de("alabeo");
  const cabeceo = de("cabeceo");
  const timon = de("timon");
  const palanca = de("gas");
  const freno = de("freno");
  const aprieta = (que: "flapsArriba" | "flapsAbajo" | "frenos" | "camara" | "trimArriba" | "trimAbajo" | "reiniciar"): boolean => {
    const n = deBoton?.[que];
    return n !== undefined && boton(m, n);
  };
  return {
    ...base,
    da: {
      alabeo: base.da.alabeo || alabeo !== null,
      cabeceo: base.da.cabeceo || cabeceo !== null,
      timon: base.da.timon || timon !== null,
      gas: base.da.gas || palanca !== null,
    },
    roll: alabeo === null ? base.roll : responde("alabeo", alabeo),
    pitch: cabeceo === null ? base.pitch : responde("cabeceo", cabeceo),
    rudder: timon === null ? base.rudder : responde("timon", timon),
    throttle: palanca === null ? base.throttle : Math.max(0, Math.min(1, (1 + palanca) / 2)),
    // El freno asignado como eje frena pisado como un freno de pie: ver `FRENO_DE_PIE`.
    brakes: base.brakes || aprieta("frenos") || (freno !== null && (1 + freno) / 2 > FRENO_DE_PIE),
    trimArriba: base.trimArriba || aprieta("trimArriba"),
    trimAbajo: base.trimAbajo || aprieta("trimAbajo"),
    flapsArriba: base.flapsArriba || aprieta("flapsArriba"),
    flapsAbajo: base.flapsAbajo || aprieta("flapsAbajo"),
    camara: aprieta("camara"),
    reiniciar: aprieta("reiniciar"),
  };
}

/**
 * **Lo que da un eje asignado antes de su zona muerta y su curva**, de −1 a 1
 * y ya con su sentido: lo que la pantalla de los ejes pinta como «dónde está
 * la palanca». Un gatillo, de suelto (−1) a apretado (1).
 */
export function crudoDelEje(
  m: Pick<MandoLeible, "axes" | "buttons" | "mapping">,
  que: EjeDeVuelo,
  e: EjeAsignado,
  aparato: Aparato,
): number {
  const v = e.gatillo ? gatilloComoEje(m.buttons[e.eje]?.value ?? 0) : eje(m as MandoLeible, e.eje);
  const fabrica = e.gatillo ? 1 : signoDeFabrica(que, aparato, m.mapping === "standard");
  return fabrica * (e.invertido ? -1 : 1) * v;
}

/**
 * **Hacia dónde va un eje recién asignado**: el que tendría en su reparto. En
 * un joystick atrás es morro arriba, y en un mando de consola la palanca
 * arriba sube el morro, como la flecha; el gas, a fondo hacia delante, como
 * el HOTAS X; el timón de unos pedales, el de `TIMON_DE_LOS_PEDALES`. Si sale
 * al revés, se le da la vuelta en la misma pantalla.
 */
export function signoDeFabrica(que: EjeDeVuelo, aparato: Aparato, consola: boolean): number {
  // Un gatillo, apretado es más: ver `crudoDelEje`. El freno, sin muelle de
  // centro, de −1 suelto a 1 pisado; el sentido lo pone `asignar`.
  if (que === "freno") return 1;
  if (que === "cabeceo") return consola ? -1 : 1;
  if (que === "gas") return GAS_HACIA_DELANTE;
  if (que === "timon") return aparato === "pedales" ? TIMON_DE_LOS_PEDALES : 1;
  return 1;
}

function leerConReparto(m: MandoLeible, gas: GasDelHotas, reposo: ComoSeQuedan): LecturaDelMando {
  const aparato = queAparato(m);
  if (aparato === "hotas-x") return leerHotasX(m, gas);
  if (aparato === "pedales") return leerPedales(m, reposo);
  if (aparato === "cuadrante") return leerCuadrante(m, reposo);
  return leerConsola(m);
}

function leerConsola(m: MandoLeible): LecturaDelMando {
  const z = (i: number): number => aplicarZonaMuerta(eje(m, i), ZONA_MUERTA);
  // Gatillos como motor: derecho acelera, izquierdo frena. Es la disposición
  // que espera cualquiera que haya jugado a algo de coches.
  const derecho = m.buttons[7]?.value ?? 0;
  const izquierdo = m.buttons[6]?.value ?? 0;
  return {
    aparato: "consola",
    da: DA_TODO,
    roll: z(0),
    pitch: -z(1),
    rudder: z(2),
    throttle: derecho > 0.02 ? derecho : undefined,
    brakes: izquierdo > 0.4 || boton(m, 0),
    // La cruceta, arriba y abajo: el interruptor del compensador. Son los
    // botones 12 y 13 del reparto estándar de cualquier mando.
    trimArriba: boton(m, 12),
    trimAbajo: boton(m, 13),
    flapsArriba: boton(m, 4),
    flapsAbajo: boton(m, 5),
    tren: boton(m, 3),
    aerofrenos: boton(m, 2),
    reversa: false,
    // El de las tres rayas, «menú» o «start»: el noveno del reparto estándar.
    motor: boton(m, 9),
    camara: false,
    reiniciar: false,
  };
}

function leerHotasX(m: MandoLeible, gas: GasDelHotas): LecturaDelMando {
  // Chrome en Windows numera por código HID (diez ejes); Linux, por orden.
  const porCodigo = m.axes.length >= 9;
  const iz = 2;
  const iGiro = porCodigo ? 5 : 3;
  const iDeslizador = porCodigo ? 6 : 4;
  const cual = gas.elegir(eje(m, iz), eje(m, iDeslizador));
  const palancaDeGas = cual === 0 ? eje(m, iz) : eje(m, iDeslizador);
  const balancin = cual === 0 ? eje(m, iDeslizador) : eje(m, iz);
  // El timón: el giro del mango o el balancín, el que se mueva más.
  const giro = aplicarZonaMuerta(eje(m, iGiro), ZONA_MUERTA_DEL_GIRO);
  const otro = aplicarZonaMuerta(balancin, ZONA_MUERTA_DEL_GIRO);
  const seta = porCodigo
    ? setaEnUnEje(eje(m, 9))
    : { arriba: eje(m, 6) < -0.5, abajo: eje(m, 6) > 0.5 };
  const z = (i: number): number => aplicarZonaMuerta(eje(m, i), ZONA_MUERTA_DEL_JOYSTICK);
  return {
    aparato: "hotas-x",
    da: DA_TODO,
    roll: z(0),
    /*
     * **Atrás es morro arriba**, como en cualquier avión con palanca. Estaba
     * con el signo del mando de consola —donde arriba es morro arriba, como la
     * flecha— y así el joystick subía empujando hacia delante, al revés de lo
     * que dice la tabla de la cabecera y de lo que hace la palanca de un avión
     * de verdad. Un joystick por USB da −1 con la palanca adelante y +1 con la
     * palanca atrás, así que el eje va tal cual.
     */
    pitch: z(1),
    rudder: Math.abs(giro) >= Math.abs(otro) ? giro : otro,
    throttle: Math.max(0, Math.min(1, (1 + GAS_HACIA_DELANTE * palancaDeGas) / 2)),
    brakes: boton(m, 0),
    trimArriba: seta.arriba,
    trimAbajo: seta.abajo,
    aerofrenos: boton(m, 1),
    flapsArriba: boton(m, 4),
    flapsAbajo: boton(m, 5),
    tren: boton(m, 6),
    reversa: boton(m, 7),
    // El ST de la base de gases, que es el décimo del aparato: ver la cabecera.
    motor: boton(m, 9),
    camara: false,
    reiniciar: false,
  };
}

const DA_TODO: LoQueDa = { alabeo: true, cabeceo: true, timon: true, gas: true };

/**
 * Hacia dónde da timón a la derecha el eje de los pedales: +1 si el pedal
 * derecho adelante lee positivo, como el giro del mango. **Sin probar con el
 * aparato**: si sale al revés, aquí se cambia el signo.
 */
export const TIMON_DE_LOS_PEDALES = 1;

/** Cuánto hay que pisar un freno de pie para que frene: lo del gatillo de consola. */
const FRENO_DE_PIE = 0.4;

/**
 * **Cómo se quedan los ejes de un aparato cuando nadie los toca**, que es lo
 * que dice qué es cada uno cuando no hay fuente que lo diga. Ver la cabecera.
 *
 * Un eje que lleva `QUIETO` lecturas sin moverse se apunta como lo que es: a
 * tope, un freno de pie suelto; lejos del centro, una palanca de gases. El
 * timón no, que en el centro hay también ejes que no existen: es el que se
 * mueve sin ser freno. Lo apuntado no se olvida mientras el aparato siga
 * puesto, como `GasDelHotas`: un freno pisado no deja de ser un freno.
 */
export class ComoSeQuedan {
  /** Lecturas seguidas sin moverse, y dónde empezó la quietud. */
  private quieto: number[] = [];
  private desde: number[] = [];
  /** Los frenos de pie: el extremo donde descansan, +1 o −1. */
  readonly frenos = new Map<number, number>();
  /** El eje del timón, en cuanto se ha visto moverse uno que no es freno. */
  timon: number | null = null;
  /** Dónde se vio cada eje por primera vez, para ver cuál se mueve. */
  private primero: number[] = [];
  /** Las palancas que se quedan donde se dejan, y la que se movió la última. */
  readonly palancas = new Set<number>();
  gas: number | null = null;
  private refGas: number[] = [];

  mirar(ejes: readonly number[], que: "pedales" | "cuadrante"): void {
    for (let i = 0; i < ejes.length; i++) {
      const v = ejes[i] ?? 0;
      if (!Number.isFinite(v)) continue;
      if (Math.abs(v - (this.desde[i] ?? v)) > 0.02 || this.quieto[i] === undefined) {
        this.desde[i] = v;
        this.quieto[i] = 0;
      } else this.quieto[i] = (this.quieto[i] ?? 0) + 1;
      if ((this.quieto[i] ?? 0) >= QUIETO) this.apuntar(i, v, que);
      /*
       * El timón no se reconoce quieto: en el centro hay también ejes que no
       * existen. Chrome en Windows numera por código, y unos pedales con X, Y
       * y Rz dan seis ejes, tres de ellos siempre a cero. El timón es **el
       * que se mueve** sin ser un freno.
       */
      if (que === "pedales") {
        this.primero[i] ??= v;
        if (!this.frenos.has(i) && Math.abs(v - (this.primero[i] ?? v)) > 0.1) this.timon = i;
      }
      if (que === "cuadrante" && this.palancas.has(i)) {
        // La palanca que se mueve se queda con el gas; la que lo tiene lo
        // sigue, y las otras se miden contra donde se quedaron.
        const ref = this.refGas[i];
        if (ref === undefined) {
          this.refGas[i] = v;
          if (this.gas === null) this.gas = i;
        } else if (Math.abs(v - ref) > 0.05) {
          this.gas = i;
          this.refGas[i] = v;
        } else if (this.gas === i) this.refGas[i] = v;
      }
    }
  }

  private apuntar(i: number, v: number, que: "pedales" | "cuadrante"): void {
    if (que === "pedales") {
      if (this.frenos.has(i) || Math.abs(v) <= 0.85) return;
      this.frenos.set(i, Math.sign(v));
      // Un freno pisado al enchufar pudo pasar por timón: ya se sabe que no.
      if (this.timon === i) this.timon = null;
    } else if (Math.abs(v) > 0.3) {
      // Una palanca al ralentí o a fondo se ve en cuanto se enchufa; una que
      // se dejó a medias, en cuanto se mueva y se suelte lejos del centro.
      this.palancas.add(i);
    }
  }
}

/**
 * Cuántas lecturas tiene que estar quieto un eje para saber qué es: medio
 * segundo a sesenta por segundo. Un pie no se queda tan quieto en un freno a
 * medio pisar sin querer, y al enchufar los pedales se sabe enseguida.
 */
export const QUIETO = 30;

const NADA_DE_BOTONES = {
  brakes: false,
  trimArriba: false,
  trimAbajo: false,
  flapsArriba: false,
  flapsAbajo: false,
  tren: false,
  aerofrenos: false,
  reversa: false,
  motor: false,
  camara: false,
  reiniciar: false,
} as const;

/** Los pedales: timón y frenos de pie, reconocidos por cómo se quedan. */
function leerPedales(m: MandoLeible, reposo: ComoSeQuedan): LecturaDelMando {
  reposo.mirar(m.axes, "pedales");
  let pisado = 0;
  for (const [i, extremo] of reposo.frenos)
    pisado = Math.max(pisado, Math.abs(eje(m, i) - extremo) / 2);
  const timon = reposo.timon === null ? 0 : TIMON_DE_LOS_PEDALES * eje(m, reposo.timon);
  return {
    ...NADA_DE_BOTONES,
    aparato: "pedales",
    da: { alabeo: false, cabeceo: false, timon: true, gas: false },
    roll: 0,
    pitch: 0,
    rudder: aplicarZonaMuerta(timon, ZONA_MUERTA_DEL_JOYSTICK),
    throttle: undefined,
    brakes: pisado > FRENO_DE_PIE,
  };
}

/** El cuadrante: el gas es la palanca que se movió la última. */
function leerCuadrante(m: MandoLeible, reposo: ComoSeQuedan): LecturaDelMando {
  reposo.mirar(m.axes, "cuadrante");
  const v = reposo.gas === null ? null : eje(m, reposo.gas);
  return {
    ...NADA_DE_BOTONES,
    aparato: "cuadrante",
    da: { alabeo: false, cabeceo: false, timon: false, gas: true },
    roll: 0,
    pitch: 0,
    rudder: 0,
    throttle: v === null ? undefined : Math.max(0, Math.min(1, (1 + GAS_HACIA_DELANTE * v) / 2)),
  };
}

/**
 * **Si alguien está usando el mando**: un botón que se acaba de apretar o una
 * palanca que se ha ido de donde estaba.
 *
 * No vale mirar si está fuera del centro: la palanca de gases del HOTAS se
 * queda donde se deja, así que un joystick enchufado y quieto estaría
 * «usándose» siempre. Lo que cuenta es el cambio: los botones contra el
 * fotograma anterior, y los ejes contra **donde estaban la última vez que se
 * usó**, que una palanca movida despacio cambia poco de un fotograma al otro.
 * Lo mira el modo inicio para dibujar el mando que se tiene en la mano: ver
 * `InputManager.ultimoMando`.
 */
export function seEstaUsando(
  antes: { readonly botones: readonly boolean[]; readonly ejes: readonly number[] } | null,
  ahora: Pick<MandoLeible, "axes" | "buttons">,
): boolean {
  // Uno que aparece se está usando: el navegador no enseña ningún mando hasta
  // que alguien aprieta un botón o mueve una palanca.
  if (!antes) return true;
  for (let i = 0; i < ahora.buttons.length; i++)
    if (ahora.buttons[i]?.pressed && !antes.botones[i]) return true;
  for (let i = 0; i < ahora.axes.length; i++) {
    const a = antes.ejes[i] ?? 0;
    const b = ahora.axes[i] ?? 0;
    if (Number.isFinite(a) && Number.isFinite(b) && Math.abs(b - a) > SE_MUEVE) return true;
  }
  return false;
}

/**
 * Lo que tiene que irse un eje para contar como uso: más que el temblor de una
 * palanca de consola suelta, menos que un gesto.
 */
const SE_MUEVE = 0.2;

/** Un mando conectado, con su sitio en la lista del navegador. */
export interface MandoConectado extends MandoLeible {
  readonly index: number;
}

/** Qué clase de mando se dibuja: el de consola o el de vuelo. Ver `Mando`. */
export type ClaseDeMando = "consola" | "joystick";

export const claseDe = (a: Aparato): ClaseDeMando => (a === "consola" ? "consola" : "joystick");

/** Lo que sale de juntar todos los mandos en un fotograma. */
export interface LoJuntado {
  /** La lectura de todos juntos, o `null` si no hay ninguno. */
  readonly lectura: LecturaDelMando | null;
  /** La clase del último aparato que se usó en este fotograma, si alguno. */
  readonly usado: ClaseDeMando | null;
  /** Las clases de mando que aparecen ahora y no estaban. */
  readonly aparecen: readonly ClaseDeMando[];
}

/** Lo que sale sin ningún mando: uno solo, que no se reserva en cada fotograma. */
const SIN_MANDOS: LoJuntado = { lectura: null, usado: null, aparecen: [] };

/**
 * Cada mando de vuelo, con su dueño. **La palanca son dos**, alabeo y
 * cabeceo: se asignan por separado, y el alabeo de un aparato y el cabeceo de
 * otro tienen que poder convivir.
 */
type Canal = "alabeo" | "cabeceo" | "timon" | "gas";
const CANALES: readonly Canal[] = ["alabeo", "cabeceo", "timon", "gas"];

/**
 * Pero **se mueven juntos**: quien mueve una palanca se queda con lo que dé
 * de ella, alabeo y cabeceo. Con dos joysticks sin asignar manda el que se
 * mueve, entero, como siempre; con el alabeo asignado en uno y el cabeceo en
 * otro, cada uno solo da lo suyo, y moverlo solo se queda con lo suyo.
 */
type Grupo = "palanca" | "timon" | "gas";
const GRUPOS: readonly Grupo[] = ["palanca", "timon", "gas"];
const CANALES_DEL: Record<Grupo, readonly Canal[]> = {
  palanca: ["alabeo", "cabeceo"],
  timon: ["timon"],
  gas: ["gas"],
};

/** Lo que se sabe de cada aparato puesto. */
interface UnAparato {
  readonly id: string;
  gas: GasDelHotas;
  reposo: ComoSeQuedan;
  /**
   * Lo asignado con lo que se aprendió `reposo`. Si cambia, se vuelve a
   * aprender desde cero: un eje que se reconoció como freno y ahora está
   * asignado al timón dejaría el freno puesto.
   */
  asignado: AsignacionDeAparato | undefined;
  uso: { botones: boolean[]; ejes: number[] } | null;
  /** Dónde estaba cada mando la última vez que se miró contra él. */
  readonly ref: Record<Grupo, readonly number[] | null>;
}

/**
 * Lo asignado que da este mando de vuelo. Cada canal tiene el nombre de su
 * eje; el freno no es un canal, que los frenos son de cualquiera.
 */
const loDaAsignado = (a: AsignacionDeAparato | undefined, c: Canal): boolean => !!a && a[c] !== undefined;

/** Si una lectura da este mando de vuelo. */
const daElCanal = (l: LecturaDelMando, c: Canal): boolean => (c === "gas" ? l.throttle !== undefined : l.da[c]);

/** Lo que da cada mando de vuelo en una lectura, o `null` si no lo da. */
function valorDe(l: LecturaDelMando, g: Grupo): readonly number[] | null {
  if (g === "palanca")
    return l.da.alabeo || l.da.cabeceo ? [l.da.alabeo ? l.roll : 0, l.da.cabeceo ? l.pitch : 0] : null;
  if (g === "timon") return l.da.timon ? [l.rudder] : null;
  return l.throttle === undefined ? null : [l.throttle];
}

function cuantoSeFue(a: readonly number[], b: readonly number[]): number {
  let mas = 0;
  for (let i = 0; i < a.length; i++) mas = Math.max(mas, Math.abs((a[i] ?? 0) - (b[i] ?? 0)));
  return mas;
}

/**
 * Lo que tiene que irse cada mando para quitárselo a otro aparato: en la
 * palanca y el timón, un gesto, como `SE_MUEVE`; en el gas, un poco de
 * recorrido, que una palanca de gases no tiembla y un 20 % de gas es mucho
 * mover antes de que responda.
 */
const SE_LO_QUEDA: Record<Grupo, number> = { palanca: SE_MUEVE, timon: SE_MUEVE, gas: 0.05 };

/**
 * **Todos los mandos a la vez**, juntos en una lectura. Ver la cabecera.
 *
 * Cada mando de vuelo tiene dueño: el aparato que lo movió el último. Un
 * aparato se lo queda cuando lo suyo se va más de `SE_MUEVE` de donde estaba
 * —medido contra donde se quedó, no contra el fotograma anterior, que una
 * palanca movida despacio cambia poco de uno a otro—, o cuando empieza a
 * darlo —el gatillo de gas de una consola que se aprieta—. Sin dueño, el
 * primero que lo da. Los botones, de cualquiera.
 */
export class JuntaDeMandos {
  private readonly aparatos = new Map<number, UnAparato>();
  private readonly dueno: Record<Canal, number | null> = { alabeo: null, cabeceo: null, timon: null, gas: null };
  private clases = new Set<ClaseDeMando>();
  /** Lo que quien juega asignó, por aparato. Ver `flight/asignacion-de-ejes.ts`. */
  private tabla: TablaDeEjes = {};

  ponerAsignaciones(tabla: TablaDeEjes): void {
    this.tabla = tabla;
  }

  leer(mandos: readonly MandoConectado[]): LoJuntado {
    // Sin mandos, ni antes ni ahora —una tablet, casi siempre—: nada que reservar.
    if (mandos.length === 0 && this.aparatos.size === 0 && this.clases.size === 0) return SIN_MANDOS;
    // Los que se han ido, o que en su sitio hay otro, se olvidan.
    for (const [i, a] of this.aparatos)
      if (!mandos.some((m) => m.index === i && m.id === a.id)) this.aparatos.delete(i);
    for (const c of CANALES) {
      const d = this.dueno[c];
      if (d !== null && !this.aparatos.has(d)) this.dueno[c] = null;
    }

    /*
     * **Lo asignado manda sobre lo reconocido**: un mando de vuelo asignado en
     * algún aparato puesto solo lo dan los que lo tienen asignado. Ver
     * `flight/asignacion-de-ejes.ts`.
     */
    let asignados: Record<Canal, boolean> | null = null;
    for (const m of mandos) {
      const suya = this.tabla[m.id];
      if (!tieneAlgo(suya)) continue;
      asignados ??= { alabeo: false, cabeceo: false, timon: false, gas: false };
      for (const c of CANALES) if (loDaAsignado(suya, c)) asignados[c] = true;
    }

    let usado: ClaseDeMando | null = null;
    const lecturas: { index: number; lectura: LecturaDelMando }[] = [];
    for (const m of mandos) {
      let a = this.aparatos.get(m.index);
      const nuevo = !a;
      const asignado = this.tabla[m.id];
      if (!a) {
        a = {
          id: m.id,
          gas: new GasDelHotas(),
          reposo: new ComoSeQuedan(),
          asignado,
          uso: null,
          ref: { palanca: null, timon: null, gas: null },
        };
        this.aparatos.set(m.index, a);
      } else if (a.asignado !== asignado) {
        a.asignado = asignado;
        a.gas = new GasDelHotas();
        a.reposo = new ComoSeQuedan();
      }
      let lectura = leerMando(m, a.gas, a.reposo, asignado);
      if (asignados) {
        const quita = (c: Canal): boolean => asignados![c] && !loDaAsignado(asignado, c);
        if (quita("alabeo") || quita("cabeceo") || quita("timon") || quita("gas"))
          lectura = {
            ...lectura,
            da: {
              alabeo: lectura.da.alabeo && !quita("alabeo"),
              cabeceo: lectura.da.cabeceo && !quita("cabeceo"),
              timon: lectura.da.timon && !quita("timon"),
              gas: lectura.da.gas && !quita("gas"),
            },
            throttle: quita("gas") ? undefined : lectura.throttle,
          };
      }
      lecturas.push({ index: m.index, lectura });
      // Si se está usando, para el dibujo del modo inicio. Ver `seEstaUsando`.
      const seUsa = seEstaUsando(a.uso, m);
      const botones = Array.from(m.buttons, (b) => b.pressed);
      if (seUsa || !a.uso) a.uso = { botones, ejes: Array.from(m.axes) };
      else a.uso.botones = botones;
      if (seUsa) usado = claseDe(lectura.aparato);
      /*
       * Un aparato que solo da un mando —unos pedales, un cuadrante— se queda
       * con él al enchufarlo: quien enchufa pedales quiere el timón en los
       * pies, y no tener que pisar a fondo para quitárselo al giro del mango.
       */
      const soloUno =
        Number(lectura.da.alabeo || lectura.da.cabeceo) + Number(lectura.da.timon) + Number(lectura.da.gas) === 1;
      for (const g of GRUPOS) {
        const v = valorDe(lectura, g);
        const ref = a.ref[g];
        // Si ya es suyo todo lo que da de este mando, solo se sigue dónde está.
        let todo = true;
        for (const c of CANALES_DEL[g]) if (daElCanal(lectura, c) && this.dueno[c] !== m.index) todo = false;
        if (v === null) a.ref[g] = null;
        else if (todo) a.ref[g] = v;
        else if (nuevo && !soloUno) a.ref[g] = v;
        else if (nuevo || ref === null || cuantoSeFue(v, ref) > SE_LO_QUEDA[g]) {
          for (const c of CANALES_DEL[g]) if (daElCanal(lectura, c)) this.dueno[c] = m.index;
          a.ref[g] = v;
        }
      }
    }

    const ahora = new Set(lecturas.map(({ lectura }) => claseDe(lectura.aparato)));
    const aparecen = [...ahora].filter((c) => !this.clases.has(c));
    this.clases = ahora;
    if (lecturas.length === 0) return { lectura: null, usado: null, aparecen };

    /*
     * Sin dueño, el primero que lo da. Y un dueño que ahora no lo da —el
     * gatillo de gas de la consola, suelto— no lo pasa a otro: el gas se queda
     * donde estaba, como antes, hasta que alguien mueva otra palanca.
     */
    const de = (c: Canal): LecturaDelMando | null => {
      if (this.dueno[c] === null)
        this.dueno[c] = lecturas.find(({ lectura }) => daElCanal(lectura, c))?.index ?? null;
      const suya = lecturas.find(({ index }) => index === this.dueno[c]);
      return suya && daElCanal(suya.lectura, c) ? suya.lectura : null;
    };
    const alabeo = de("alabeo");
    const cabeceo = de("cabeceo");
    const timon = de("timon");
    const gas = de("gas");
    const alguno = (k: keyof typeof NADA_DE_BOTONES): boolean =>
      lecturas.some(({ lectura }) => lectura[k]);
    const primera = lecturas[0]!.lectura;
    return {
      usado,
      aparecen,
      lectura: {
        aparato: (alabeo ?? cabeceo ?? primera).aparato,
        da: {
          alabeo: alabeo !== null,
          cabeceo: cabeceo !== null,
          timon: timon !== null,
          gas: lecturas.some(({ lectura }) => lectura.da.gas),
        },
        roll: alabeo?.roll ?? 0,
        pitch: cabeceo?.pitch ?? 0,
        rudder: timon?.rudder ?? 0,
        throttle: gas?.throttle,
        brakes: alguno("brakes"),
        trimArriba: alguno("trimArriba"),
        trimAbajo: alguno("trimAbajo"),
        flapsArriba: alguno("flapsArriba"),
        flapsAbajo: alguno("flapsAbajo"),
        tren: alguno("tren"),
        aerofrenos: alguno("aerofrenos"),
        reversa: alguno("reversa"),
        motor: alguno("motor"),
        camara: alguno("camara"),
        reiniciar: alguno("reiniciar"),
      },
    };
  }
}

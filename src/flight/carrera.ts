/**
 * Cuánta pista necesita **este** avión, y no el primero de la flota.
 *
 * El juego decidía por dónde se entra a la pista con dos números escritos a
 * mano —seiscientos metros para entrar y despegar, mil doscientos para elegir
 * una salida por intersección—, y los dos son la carrera del JAZ 20 con
 * propina. Mientras la flota fueron dos avionetas eso era una simplificación
 * razonable. Con seis aviones es un error, y se vio jugando:
 *
 * > «En La Palma con el 747 me hace despegar desde la mitad de la pista, vaya
 * > locos.»
 *
 * La Palma tiene 2.200 metros y la calle de rodaje muere en el medio: entrar
 * por ahí deja mil cien por delante. Para el Pykasu, que corre doscientos
 * veinticinco, eso es pista de sobra y entrar ahí es lo correcto. Para el
 * JAZ 120, que necesita dos mil cuatrocientos, es mandarlo a estrellarse
 * contra la valla del final — y además es lo contrario de lo que enseña el
 * juego, porque **la primera cuenta que hace un piloto antes de aceptar una
 * salida por intersección es justo ésta**.
 *
 * Lo que hay aquí es esa cuenta, y no es nueva: es la misma que el banco de
 * prestaciones lleva usando para comprobar que el motor de vuelo despega en
 * los metros que dicen los libros —`prestaciones.test.ts`, «rueda hasta Vr lo
 * que dicen el empuje y el rozamiento»—, que la valida contra el motor de
 * vuelo con un cuatro por ciento de error. Estaba dentro del fichero de
 * pruebas, y ahí no la podía usar el juego.
 */

import {
  conMasa,
  esDeChorro,
  loQueDaElMotor,
  masaDe,
  parteDelEmpuje,
  type AircraftConfig,
} from "./aircraft";
import { actitudEnTierra } from "./apoyo";
import { efectoSuelo, efectoSueloRodando } from "./efecto-suelo";
import {
  anguloDePerdida,
  flapsDeDespegue,
  resistenciaDeLosFlaps,
  sustentacionDeLosFlaps,
} from "./flaps";
import { resistenciaDelTren } from "./tren";
import { acelerarYParar, perdidaCon, vmc } from "./velocidades-de-despegue";
import { esDeLinea } from "./velocidades-en-tierra";
import { ROZAMIENTO, type Superficie } from "../world/superficie";
import {
  DECELERACION_DEL_AUTOFRENO,
  deceleracionRodando,
  frenoDelAutofreno,
  loQueTiraLaCuesta,
  type ModoDeAutofreno,
} from "./frenada";

/** Densidad del aire al nivel del mar, kg/m³. */
const RHO = 1.225;
const G = 9.81;

/*
 * **Lo que frena la cuesta**, `loQueTiraLaCuesta`, vive en `frenada.ts`, al
 * lado de lo que frena el avión: la usan la carrera, la parada desde la V1
 * (`velocidades-de-despegue.ts`) y el modelo sencillo, y desde aquí habría un
 * ciclo de importaciones (H229).
 */
export { loQueTiraLaCuesta } from "./frenada";

/**
 * La carrera de rodadura hasta la velocidad de rotación, en metros.
 *
 * Se integra `v·dv/a` con lo que de verdad manda en el suelo: el empuje
 * cayendo con la velocidad, la resistencia aerodinámica, y el rozamiento de
 * rodadura sobre **el peso que todavía llevan las ruedas**, que es el que el
 * ala no ha levantado aún. Esa última resta es la que hace que la cuenta valga
 * para un avión pesado y para uno ligero con la misma fórmula.
 *
 * `Infinity` si el avión no acelera: un empuje que no vence al rozamiento no
 * despega en ninguna pista, y decir un número ahí sería mentir.
 */
export function carreraHastaVr(
  a: AircraftConfig,
  superficie: Superficie = "asfalto",
  /**
   * La densidad del aire en la pista, kg/m³. Sin ella, la del nivel del mar en
   * un día estándar, que es con la que se decide si un avión cabe en una
   * pista.
   *
   * **Con menos aire, la carrera se alarga por dos lados**: la Vr es
   * indicada, así que en verdadera hay que correr más para llegar a ella, y el
   * motor da menos. Es la lección de «caliente y alto». Ver `atmosphere.ts` y
   * `loQueDaElMotor`.
   */
  densidad: number = RHO,
  /**
   * **El viento de frente en esa pista**, m/s; negativo es de cola. La Vr es
   * velocidad respecto al aire, así que con viento de cara se llega a ella
   * rodando menos y con viento de cola, más: es la razón de despegar contra el
   * viento. Se integra en velocidad respecto al suelo, que es la que recorre
   * la pista, con las fuerzas del aire a la velocidad respecto al aire, que es
   * como lo hace el motor de vuelo desde que el viento llega al avión (ver
   * `ponerViento`).
   */
  vientoDeFrente = 0,
  /**
   * **La pendiente de la pista por delante**, en fracción: 0,005 es medio por
   * ciento cuesta arriba; negativa, cuesta abajo. Cuesta arriba una parte del
   * peso tira hacia atrás, g·sen θ, y cuesta abajo empuja: es el «effective
   * runway gradient» que la norma de los aviones de transporte pide en sus
   * datos de despegue (14 CFR 25.105 d 2, CS 25.105 d 2). Ver
   * `pistaNecesariaHoy` para la regla de cada clase.
   */
  pendiente = 0,
): number {
  const alargamiento = (a.wingSpan * a.wingSpan) / a.wingArea;
  // **Con lo que pesa ahora**: un vuelo largo sale con más combustible, rueda
  // más y necesita más pista. Ver `masaDe`.
  const masa = masaDe(a);
  const peso = masa * G;
  // Rodando, el tren va fuera: el `cd0` de la ficha es el del avión limpio.
  // Ver `resistenciaDelTren`.
  const delTren = a.aero.cd0 + resistenciaDelTren(a, 1);
  const inducida = Math.PI * alargamiento * a.aero.oswald;
  const suelo = efectoSueloRodando(a);
  const mu = ROZAMIENTO[superficie];
  const sigma = Math.max(0.05, densidad / RHO);
  const motor = loQueDaElMotor(a, sigma);
  const vr = a.rotationSpeed / Math.sqrt(sigma);
  // Lo que hay que ganar respecto al suelo: con viento de cara, menos.
  const hastaVr = vr - vientoDeFrente;
  if (hastaVr <= 0) return 0;
  const cuesta = loQueTiraLaCuesta(pendiente);
  const pasos = 400;
  const dv = hastaVr / pasos;
  let s = 0;
  for (let i = 0; i < pasos; i++) {
    const v = (i + 0.5) * dv;
    // Respecto al aire; con viento de cola, al principio el aire empuja.
    const aire = v + vientoDeFrente;
    const q = 0.5 * densidad * aire * Math.abs(aire) * a.wingArea;
    /*
     * El ala, con la actitud con la que rueda: a nivel en un triciclo; en el
     * de rueda de cola, en tres puntos hasta que la cola se levanta, que
     * sustenta más y frena más con su inducida. Ver `actitudEnTierra`.
     */
    // Y en efecto suelo, como el modelo que se vuela. Ver `efecto-suelo.ts`.
    const cl =
      (a.aero.cl0 + a.aero.clAlpha * actitudEnTierra(a, Math.max(0, aire))) *
      suelo.sustentacion;
    const cd = delTren + ((cl * cl) / inducida) * suelo.inducida;
    const sustenta = Math.max(0, q) * cl;
    const empuje =
      a.maxThrust * motor * parteDelEmpuje(a, Math.max(0, aire));
    const acc = (empuje - q * cd - mu * Math.max(0, peso - sustenta)) / masa - cuesta;
    if (acc <= 0) return Infinity;
    s += (v / acc) * dv;
  }
  return s;
}

/**
 * **La distancia de despegue**, m: de soltar frenos a pasar los quince metros
 * (cincuenta pies), que es el número que publica cualquier manual de vuelo y
 * el que se compara con la pista, todavía sin márgenes.
 *
 * Sale de la rodadura hasta la rotación por la proporción de su clase: ver
 * `deRodarADespegar`. Es lo que falta después de rotar: separarse y subir los
 * quince metros.
 *
 * **El picado del suelo no entra, y no porque se olvide** (H56b). Al rotar,
 * el suelo baja el morro (`momentoDelSuelo` en `efecto-suelo.ts`), y quien
 * rota lo vence tirando un poco más, `palancaDelSuelo`. Sostenido así, no
 * alarga nada: con la mano de `despegue-y-toma-del-manual.test.ts` sumándolo,
 * los ocho aviones vuelan hasta la altura de su norma lo mismo que sin
 * picado, al metro. Lo que alargaba el 747 un 1,2 % era una mano que no lo
 * sostenía y se quedaba atrás. La proporción de su clase, además, sale de
 * aviones de verdad, que ya lo tienen.
 */
export function distanciaDeDespegue(
  a: AircraftConfig,
  superficie: Superficie = "asfalto",
  densidad: number = RHO,
  vientoDeFrente = 0,
  /** La pendiente por delante, en fracción. Ver `carreraHastaVr`. */
  pendiente = 0,
): number {
  return (
    carreraHastaVr(a, superficie, densidad, vientoDeFrente, pendiente) * deRodarADespegar(a)
  );
}

/** La altura de su norma, m: cincuenta pies una avioneta (CS 23), treinta y cinco un avión de transporte (CS 25.113). */
export function alturaDeSuNorma(a: AircraftConfig): number {
  return (esDeChorro(a) ? 35 : 50) * 0.3048;
}

/**
 * El ritmo al que se rota, rad/s: los tres grados por segundo del FCTM de
 * Boeing, los de la mano del banco y los de `despegue-y-toma-del-manual.test.ts`.
 */
export const RITMO_DE_ROTAR = (3 * Math.PI) / 180;

/**
 * **Lo que vuela este avión hasta la altura de su norma**, m: la distancia de
 * despegue del modelo que se vuela, y no la de su manual (H58).
 *
 * `distanciaDeDespegue` es la del manual: la carrera hasta la Vr por la
 * proporción que da su manual o su clase. Esa proporción sale de un avión de
 * verdad, y **el del juego no siempre vuela así**. En el biplano y en el Twin
 * Otter el modelo tarda dos segundos y medio en irse del suelo después de la
 * Vr —rota desde a nivel y necesita de cinco a siete grados para sostenerse—,
 * y pasaba la altura de su norma un 37 % más allá de lo que decía la cuenta:
 * más que su margen. El hangar le aceptaba pistas en las que el avión que se
 * vuela no llegaba a su altura dentro de ellas.
 *
 * Así que esto **vuela el despegue con la física del modelo**, y es la misma
 * para todos: desde la Vr, el morro sube a `RITMO_DE_ROTAR` desde la actitud con
 * la que rueda hasta que el ala —con los flaps de despegue y el colchón del
 * suelo— sostiene el peso, sin pasar de la cola; y en el aire, una masa puntual
 * con su sustentación, su resistencia y su empuje, con la actitud que lleva la
 * velocidad hacia 1,2 veces la pérdida con esos flaps —la de la mano de la
 * prueba—, hasta la altura de su norma. La carrera hasta la Vr es la de
 * `carreraHastaVr`.
 *
 * No lleva lo que tarda el morro en responder: el modelo se va del suelo unas
 * décimas más tarde. Por eso no es la cuenta del hangar sino su suelo: el
 * hangar pide la mayor de las dos con su margen (`pistaNecesariaHoy`).
 */
export function despegueVolado(
  a: AircraftConfig,
  superficie: Superficie = "asfalto",
  densidad: number = RHO,
  vientoDeFrente = 0,
  /**
   * La pendiente por delante, en fracción. En tierra frena o empuja como en
   * `carreraHastaVr`; en el aire, la altura de su norma se cuenta sobre la
   * pista que sigue subiendo o bajando por debajo, que es la superficie de
   * despegue de la norma («35 feet above the takeoff surface», CS 25.113 a).
   */
  pendiente = 0,
): number {
  const rodado = carreraHastaVr(a, superficie, densidad, vientoDeFrente, pendiente);
  if (!Number.isFinite(rodado)) return Infinity;
  const masa = masaDe(a);
  const peso = masa * G;
  const sigma = Math.max(0.05, densidad / RHO);
  const raiz = Math.sqrt(sigma);
  const motor = loQueDaElMotor(a, sigma);
  const flaps = flapsDeDespegue(a);
  const alargamiento = (a.wingSpan * a.wingSpan) / a.wingArea;
  const inducida = Math.PI * alargamiento * a.aero.oswald;
  const parasita = a.aero.cd0 + resistenciaDelTren(a, 1) + resistenciaDeLosFlaps(a, flaps);
  const deLosFlaps = sustentacionDeLosFlaps(a, flaps);
  const alfaMaximo = anguloDePerdida(a, flaps);
  const mu = ROZAMIENTO[superficie];
  const subirA = Math.max(perdidaCon(a, flaps) * 1.2, a.rotationSpeed * 1.05) / raiz;
  const techoEnTierra = Math.min(a.maxGroundPitch, VEINTE_GRADOS);
  const altura = alturaDeSuNorma(a);
  const dt = 1 / 60;
  let v = a.rotationSpeed / raiz;
  let actitud = actitudEnTierra(a, v);
  let senda = 0;
  let h = 0;
  let x = rodado;
  let enTierra = true;
  const cuesta = loQueTiraLaCuesta(pendiente);
  // Donde se separa: desde ahí la pista sigue con su pendiente por debajo.
  let separado = rodado;
  for (let t = 0; t < 90; t += dt) {
    const suelo = efectoSuelo(a, h + a.gearHeight + a.alturaDelAla);
    const alfa = Math.min(alfaMaximo, actitud - senda);
    const cl = (a.aero.cl0 + a.aero.clAlpha * alfa + deLosFlaps) * suelo.sustentacion;
    const q = 0.5 * densidad * v * v * a.wingArea;
    const sustenta = q * cl;
    const frena = q * (parasita + ((cl * cl) / inducida) * suelo.inducida);
    const empuje = a.maxThrust * motor * parteDelEmpuje(a, v);
    if (enTierra) {
      if (sustenta < peso) {
        actitud = Math.min(techoEnTierra, actitud + RITMO_DE_ROTAR * dt);
        const acc = (empuje - frena - mu * (peso - sustenta)) / masa - cuesta;
        if (acc <= 0 && actitud >= techoEnTierra) return Infinity;
        v += acc * dt;
        x += (v - vientoDeFrente) * dt;
        continue;
      }
      enTierra = false;
      separado = x;
    }
    const ritmo = Math.max(-3, Math.min(3, v - subirA)) * (Math.PI / 180);
    actitud = Math.max(0, Math.min(VEINTE_GRADOS, actitud + ritmo * dt));
    v += ((empuje * Math.cos(alfa) - frena - peso * Math.sin(senda)) / masa) * dt;
    senda += ((sustenta + empuje * Math.sin(alfa) - peso * Math.cos(senda)) / (masa * v)) * dt;
    if (h <= 0 && senda < 0) senda = 0;
    h = Math.max(0, h + v * Math.sin(senda) * dt);
    x += (v * Math.cos(senda) - vientoDeFrente) * dt;
    if (h - pendiente * (x - separado) >= altura) return x;
  }
  return Infinity;
}

const VEINTE_GRADOS = (20 * Math.PI) / 180;

/**
 * **Cómo está el día para despegar**: lo que mueve la distancia de despegue
 * de un día a otro en el mismo avión y la misma pista. Ver
 * `pistaNecesariaHoy`.
 */
export interface DiaDeDespegue {
  /** La densidad del aire en la pista, kg/m³: la temperatura y la cota del campo. */
  readonly densidad: number;
  /** El viento de frente en la cabecera en uso, m/s; negativo es de cola. */
  readonly vientoDeFrente: number;
  readonly superficie: Superficie;
  /**
   * **Lo que pesa hoy el avión**, kg: su masa sin combustible más lo que lleve
   * en los depósitos —ver `masaConCombustible`—. Sin ella, la de la ficha,
   * que es la de su vuelo típico. Es la tercera cosa de «pesado, caliente,
   * alto y corto», y la que más cambia de un vuelo a otro en un avión grande.
   */
  readonly masa?: number;
  /**
   * **La pendiente media de la pista que queda por delante**, en la dirección
   * del despegue y en fracción: 0,005 es medio por ciento cuesta arriba;
   * negativa, cuesta abajo. Sin ella, llana. Sale de un solo sitio,
   * `pendienteAlDespegar` en `world/pendiente-de-la-pista.ts`, para que la
   * hoja de carga, la torre y el plan no digan cosas distintas.
   */
  readonly pendiente?: number;
}

/** El día de tablas: nivel del mar, quince grados, sin viento y en asfalto. */
export const DIA_DE_TABLAS: DiaDeDespegue = {
  densidad: RHO,
  vientoDeFrente: 0,
  superficie: "asfalto",
};

/**
 * **El margen de cada clase sobre la distancia de despegue**, con su fuente.
 *
 * - **Avioneta y bimotor de pistón** (clase B de performance): el 1,33 de
 *   escuela. Ver `FACTOR_DE_ESCUELA`.
 * - **De línea** (clase A): su manual da la distancia ya con los márgenes de
 *   su certificación, y la que se toma es la de todos los motores por 1,15
 *   —la regla de la norma de los aviones de transporte, CS 25.113 a 2 y
 *   14 CFR 25.113 a 2—, que es la que manda con los motores bien. La de un
 *   motor parado no está en este juego, que no los para.
 *
 *   **El turbohélice de cercanías, con la misma regla.** El JAZ 60 es un
 *   Beech 1900D, certificado en la categoría de cercanías de la norma de los
 *   aviones pequeños (14 CFR 23 hasta la enmienda 34; CAA de Nueva Zelanda,
 *   TAR 98/07), y esa categoría pide lo mismo que la de transporte: la
 *   distancia de despegue es la mayor de la de un motor parado y la de todos
 *   por 1,15 (14 CFR 23.59 a), y además la de acelerar y parar (23.55). Para
 *   operarlo, la norma europea lo pone en la clase A —turbohélice de más de
 *   nueve plazas o más de 5.700 kg, Reglamento (UE) 965/2012, anexo I— con
 *   la CAT.POL.A.205. Ni la regla ni el número cambian al hacerlo un 1900D;
 *   cambia la cita.
 */
export function margenDeSuClase(a: AircraftConfig): {
  readonly factor: number;
  readonly fuente: "escuela" | "certificacion";
} {
  return esDeLinea(a)
    ? { factor: MARGEN_DE_CERTIFICACION, fuente: "certificacion" }
    : { factor: FACTOR_DE_ESCUELA, fuente: "escuela" };
}

/**
 * El margen de los de línea sobre su distancia de despegue con todos los
 * motores: CS 25.113 a 2 y 14 CFR 25.113 a 2. Ver `margenDeSuClase`.
 */
export const MARGEN_DE_CERTIFICACION = 1.15;

/**
 * **Lo que pide la pendiente en la avioneta y el bimotor de pistón**: un 5 %
 * más de distancia de despegue por cada 1 % cuesta arriba, y nada menos cuesta
 * abajo. Es la regla de la clase B de performance (JAR-OPS 1.530, hoy
 * Reglamento (UE) 965/2012, CAT.POL.A.305 e 5 y su AMC), con sus palabras en
 * la CAA, CAP 698, sección 2, SEP1, 1.1 d: «Take-off distance should be
 * increased by 5% for each 1% upslope. No factorisation is permitted for
 * downslope».
 *
 * Los de línea no llevan un porcentaje: su manual da la distancia con el
 * gradiente efectivo de la pista dentro, en los dos sentidos (14 CFR 25.105
 * d 2 y 121.189 e; CS 25.105 d 2), y eso es la física de `carreraHastaVr`
 * con su pendiente. Ver `pistaNecesariaHoy`.
 */
export const POR_CADA_PUNTO_CUESTA_ARRIBA = 5;

/** El factor de la regla de la clase B para esta pendiente, en fracción: 1,025 con medio por ciento cuesta arriba. */
export function factorDeLaCuesta(pendiente: number): number {
  return 1 + POR_CADA_PUNTO_CUESTA_ARRIBA * Math.max(0, pendiente);
}

/**
 * **La pista que necesita este avión hoy**, m: la distancia de despegue con
 * el aire, el viento, el suelo y el peso del día, por el margen de su clase.
 * Es la cuenta que se hace antes de aceptar una pista o una intersección: «la
 * pista mínima que hace falta para despegar tiene que caber» en la que queda
 * (FAA, AIM 4-3-10 b).
 *
 * **Con el peso de hoy**, si el día lo trae: el que vuela el motor de vuelo,
 * la masa sin combustible más lo que hay en los depósitos. Una cuenta con
 * otro peso que el del avión que vuela diría que cabe y el avión no cabría.
 *
 * **Y con lo que vuela el avión del juego, si vuela más que su manual**
 * (H58): el margen es sobre la distancia de despegue del avión que se va a
 * volar, y ese es el modelo. La de su manual, `distanciaDeDespegue`, y la que
 * vuela, `despegueVolado`: la mayor de las dos, por el margen. Sin eso, el
 * biplano y el Twin Otter, que vuelan hasta su altura un 37 % más de lo que
 * dice su manual, pedían con margen menos pista de la que volaban.
 *
 * **Y en el de línea de más de un motor, no menos que la de abortar desde su
 * V1** con el aire y el peso del día, `acelerarYPararDeSuNorma`: la misma
 * regla que la de qué avión cabe en qué campo. Sin ella, el JAZ 120 aceptaba
 * una intersección con 1.800 m por delante en un día de tablas, donde parar
 * desde su V1 pide 1.869 (ADR 0027).
 *
 * **Y con la pendiente de la pista por delante, con la regla de su clase**
 * (H171). En el de línea, la física: la carrera con la parte del peso que va
 * a lo largo de la pista, más larga cuesta arriba y más corta cuesta abajo,
 * que es como lo da su manual. En la avioneta y el bimotor de pistón, la
 * distancia de despegue en llano —la mayor de la del manual y la volada— por
 * `factorDeLaCuesta`, que no descuenta nada cuesta abajo, y nunca menos que
 * la volada cuesta arriba, si la física pide más que la regla (ADR 0019,
 * enmienda H171). Y la parada desde la V1, con la misma pendiente y por la
 * física, como la da el manual del de línea (enmienda H229): ver
 * `acelerarYParar`.
 */
export function pistaNecesariaHoy(a: AircraftConfig, dia: DiaDeDespegue = DIA_DE_TABLAS): number {
  const pendiente = dia.pendiente ?? 0;
  const clave = `${dia.masa ?? ""}|${dia.superficie}|${dia.densidad}|${dia.vientoDeFrente}|${pendiente}`;
  let delAvion = CUENTAS_DEL_DIA.get(a);
  if (!delAvion) CUENTAS_DEL_DIA.set(a, (delAvion = new Map()));
  const hecha = delAvion.get(clave);
  if (hecha !== undefined) return hecha;
  const avion = dia.masa === undefined ? a : conMasa(a, dia.masa);
  const margen = margenDeSuClase(a);
  const { superficie, densidad, vientoDeFrente } = dia;
  const despegue =
    margen.fuente === "certificacion"
      ? Math.max(
          distanciaDeDespegue(avion, superficie, densidad, vientoDeFrente, pendiente),
          despegueVolado(avion, superficie, densidad, vientoDeFrente, pendiente),
        )
      : Math.max(
          Math.max(
            distanciaDeDespegue(avion, superficie, densidad, vientoDeFrente),
            despegueVolado(avion, superficie, densidad, vientoDeFrente),
          ) * factorDeLaCuesta(pendiente),
          pendiente > 0 ? despegueVolado(avion, superficie, densidad, vientoDeFrente, pendiente) : 0,
        );
  const pide = Math.max(despegue * margen.factor, acelerarYPararDeSuNorma(avion, densidad, pendiente));
  if (delAvion.size >= 64) delAvion.clear();
  delAvion.set(clave, pide);
  return pide;
}

/**
 * **Las cuentas ya hechas, por ficha y día.** Volar el despegue
 * (`despegueVolado`) cuesta de 0,1 a 0,4 ms, y el plan de la salida pide la
 * misma cuenta varias veces por entrada —`porQueHoyMasPista` sola, cuatro—,
 * con el mismo avión y el mismo día. Por ficha y no por su nombre: una ficha
 * con otra masa u otro motor es otro objeto, y su cuenta es otra.
 */
const CUENTAS_DEL_DIA = new WeakMap<AircraftConfig, Map<string, number>>();

/**
 * **De la rodadura hasta la rotación a la distancia de despegue, por clase.**
 *
 * Usaba 1,8 para todos, que es la cifra de una avioneta: un 172 rueda unos
 * 290 m hasta rotar y pasa los cincuenta pies a los 500 —960 y 1.630 ft en el
 * manual del 172S a su peso máximo, 1,7; otras tablas de la misma clase dan
 * 1,9—, porque sube despacio y su tramo en el aire es largo. Un reactor se
 * separa enseguida y sube mucho más empinado: un 747 a su peso máximo al
 * despegar rueda 1.800 y despega en 2.500, 1,39. **A su peso máximo, y no al
 * de la ficha**: a esas 710.000 lb el manual de aeropuertos de Boeing pide
 * unos 9.300 ft de pista, 2.835 m, que son esos 2.500 por el 1,15; a las
 * 564.000 lb de la ficha pide unos 5.600 ft, 1.710 m (D6-58326, 3.3.1, 747-100
 * con JT9D-3A, nivel del mar y día estándar). Con el 1,8 y el 1,15 de su
 * certificación, el JAZ 120 «necesitaba» 3.627 m en Los Rodeos a veinte
 * grados y la tarjeta del tiempo le proponía no salir por falta de pista, por
 * la pista por la que salían los 747 de verdad (5-oct-2026).
 *
 * Y en la regla de qué avión cabe en qué campo, ese 1,8 inflado estaba
 * haciendo de margen del aterrizaje que la cuenta no llevaba. Ahora cada
 * margen va en su sitio: ver `pistaQueNecesita`.
 *
 * **Los de hélice, turbohélice incluido, con el 1,8**, que de las cifras
 * publicadas de su clase es la que pide más pista:
 *
 * - **El Twin Otter**, un turbohélice de diecinueve plazas, sí publica las
 *   dos: 244 m de rodadura y 455 m hasta los cincuenta pies a su peso máximo
 *   (De Havilland, especificaciones del DHC-6 en dehavilland.com/twin-otter,
 *   las del Series 400): 1,86. **Esos 455 no llevan margen** (H58): son la
 *   «all engine operating takeoff distance» de la SFAR 23, «the horizontal
 *   distance required to takeoff and climb to a height of 50 feet» (§ 5 d,
 *   que se conserva como el apéndice A de la 14 CFR 135), sin el 1,15 de la
 *   norma de transporte, y la parada desde la V1, 675 m, va en otra fila.
 *   Llevaba 1,62, los 455 partidos por 1,15. Es la que lleva el JAZ 50, que
 *   es ese avión (ADR 0027, enmiendas H11a y H58). El JAZ 60
 *   es un 1900D desde el 13-11-2026, y el 1900D publica su longitud de campo
 *   pero no su rodadura: se queda con la de su clase, y el banco de mesa
 *   comprueba que su volado no se aparta de ella (ADR 0027).
 * - **El Seneca II**, la del JAZ 40, rueda 870 ft y pasa los cincuenta pies a
 *   los 1.240, a sus 4.570 lb: 1,43 (tabla comparativa de la Grumman Owners
 *   and Pilots Association, aya.org). **Lleva la suya**, en su ficha, desde
 *   que frena como su manual: rodaba 309 m al aterrizar donde esa tabla da
 *   1.380 ft, y con esa toma corta y el 1,43 cabía en los novecientos metros
 *   de hierba de la granja, donde uno de verdad no aterriza con el margen de
 *   su clase. Con su frenada, 404 m, la toma en hierba le pide 1.019 y no cabe,
 *   por la toma, como el de verdad (H7, 13-11-2026).
 *
 * El avión que publica las dos cifras lleva la suya en `deRodarADespegar` de
 * su ficha; el que no, la de su clase.
 */
export function deRodarADespegar(a: AircraftConfig): number {
  return a.deRodarADespegar ?? (esDeChorro(a) ? 2500 / 1800 : 1.8);
}

/**
 * **Por qué hoy hace falta más pista que en las tablas**, si hace falta
 * bastante más: el calor y la altura del campo —el aire fino—, el viento de
 * cola o la pista cuesta arriba. Lo que más pesa de los tres, y solo si alarga
 * la cuenta una décima o más, que es lo que `caliente-y-alto.ts` cuenta como
 * que pesa. Las tablas son en llano. `null` si hoy es como cualquier día.
 */
export function porQueHoyMasPista(
  a: AircraftConfig,
  dia: DiaDeDespegue,
): PorQueMasPista | null {
  const tablas = pistaNecesariaHoy(a, { ...dia, densidad: RHO, vientoDeFrente: 0, pendiente: 0 });
  const hoy = pistaNecesariaHoy(a, dia);
  if (!(hoy >= tablas * 1.1)) return null;
  const soloAire = pistaNecesariaHoy(a, { ...dia, vientoDeFrente: 0, pendiente: 0 });
  const soloViento = pistaNecesariaHoy(a, { ...dia, densidad: RHO, pendiente: 0 });
  const soloCuesta = pistaNecesariaHoy(a, { ...dia, densidad: RHO, vientoDeFrente: 0 });
  const porQue = soloViento - tablas > soloAire - tablas ? "cola" : "calor";
  return soloCuesta - tablas > Math.max(soloViento, soloAire) - tablas ? "cuesta" : porQue;
}

/** Lo que hace que hoy haga falta bastante más pista. Ver `porQueHoyMasPista`. */
export type PorQueMasPista = "calor" | "cola" | "cuesta";

/**
 * **El margen con el que se acepta una pista para despegar**: la distancia de
 * despegue de la ficha por 1,33.
 *
 * Es el factor de seguridad de despegue que la autoridad británica recomienda
 * para el vuelo privado y de escuela —CAA, *Safety Sense Leaflet 7c*,
 * «Aeroplane performance»: la distancia del manual, por sus factores de
 * superficie y pendiente, y además por 1,33, no debe pasar de la TORA—, y es
 * algo más exigente que el de los operadores: la norma europea pide a una
 * avioneta de transporte comercial (clase de performance B) que la distancia
 * de despegue sin factorizar, **por 1,25**, no pase de la TORA (Reglamento
 * (UE) 965/2012, CAT.POL.A.305 b) 1)). Aquí se aprende a volar, así que se
 * toma el de escuela.
 *
 * Y es la misma cuenta que antes iba escrita como «la rodadura por 2,4»: la
 * rodadura por 1,8 es la distancia de despegue, y 1,8 × 1,33 son 2,39. El
 * número ya estaba bien; lo que faltaba era decir de dónde sale.
 */
export const FACTOR_DE_ESCUELA = 1.33;

/**
 * Pista que tiene que quedar por delante para entrar y despegar sin más, m.
 *
 * Es la distancia de despegue de la ficha con el margen de escuela —ver
 * `FACTOR_DE_ESCUELA`—, que es la cuenta que hace un piloto antes de aceptar
 * una salida desde una intersección: «la pista mínima que hace falta para
 * despegar tiene que caber en la pista que queda desde esa intersección y en
 * sus distancias declaradas reducidas» (FAA, AIM 4-3-10 b).
 *
 * Era una constante de seiscientos metros: la carrera del Pykasu con la mitad
 * de propina. Se queda como suelo —por debajo de eso no se entra a una pista
 * ni con el avión más pequeño de la flota, y todos los veredictos medidos en
 * los aeródromos del juego siguen siendo los mismos— y por encima manda lo que
 * corre este avión. Con el Pykasu la cuenta da quinientos cuarenta, por debajo
 * del suelo, así que **no cambia nada de lo que ya estaba medido**. Con el
 * JAZ 120 da casi dos mil —eran tres mil quinientos con el 1,8 de rodar a
 * despegar y la Vr de su peso máximo—, que es tanto como decir que a ese
 * avión no se le entra por una intersección casi nunca: se hace el back-taxi
 * hasta la cabecera, como en la vida real.
 */
export function paraEntrarYDespegar(a: AircraftConfig): number {
  return Math.max(600, distanciaDeDespegue(a) * FACTOR_DE_ESCUELA);
}

/**
 * Pista que se quiere por delante para **elegir** una salida por intersección.
 *
 * Otra pregunta que la de arriba: aquélla dice cuándo ya no hay alternativa;
 * ésta, cuánta pista se quiere teniéndola. Mil doscientos eran casi el triple
 * de lo que corre el Pykasu — sitio para el despegue, para uno mal hecho y para
 * arrepentirse a mitad.
 */
export function pistaQueHaceFalta(a: AircraftConfig): number {
  return Math.max(1200, carreraHastaVr(a) * 4.8);
}

/**
 * **Si este avión, cuando tiene que remontar la pista, la remonta entera.**
 *
 * Remontar llegaba siempre hasta la cabecera, con cualquier avión: en Mariscal
 * Estigarribia, por la 01, eran dos kilómetros y novecientos de pista hacia
 * atrás con una avioneta que despega en cuatrocientos. Enrique no tenía claro
 * que eso fuera lo habitual, y no lo es. Y precisó después lo que manda: **no
 * es una regla por tipo de avión, es lo que se hace en cada momento**. Quien
 * vuela calcula la pista que necesita hoy —con el aire, el viento y el suelo
 * del día, y el margen de su manual o de su operador: `pistaNecesariaHoy`— y
 * la compara con la que queda desde la intersección y con la entera. Lo que
 * pone la clase es el margen y qué se hace cuando la intersección no da:
 *
 * - **Un avión de línea** sale casi siempre con la pista entera. Su cálculo de
 *   despegue se hace para la TORA, descontando lo que se gasta en alinearse
 *   (CAT.POL.A.205 b 6, Reglamento (UE) 965/2012), y una salida desde una
 *   intersección solo se hace si las distancias desde ahí lo permiten y la
 *   dependencia la ofrece o la acepta (FAA, AIM 4-3-10 a y b; la fraseología,
 *   en SERA, AMC1 SERA.14001, apéndice 1, 1.4.10 l a q). Si la intersección
 *   no le da, pide la pista entera y la remonta hasta el final.
 * - **Una avioneta o un bimotor pequeño** —la clase B de performance— sale muy
 *   a menudo desde una intersección, y si no le da, remonta solo un trozo.
 *   Nadie remonta tres kilómetros con una avioneta que despega en
 *   cuatrocientos metros.
 *
 * Dónde para el remonte parcial lo decide quien vuela: ni la OACI (Doc 4444,
 * 7.9.1 a: el orden de salida se ajusta a «los tipos de aeronave y su
 * performance relativa») ni SERA dicen hasta dónde. Aquí se para donde queda
 * por delante el doble de la que necesita hoy, como poco los mil doscientos
 * de `pistaQueHaceFalta`, que es la misma vara con la que el plan elige por
 * dónde entrar.
 */
export function remontaHastaLaCabecera(a: AircraftConfig): boolean {
  return esDeLinea(a);
}

/**
 * Lo que tarda en parar desde que cruza el umbral, en metros.
 *
 * **No estaba, y hace falta tanto como la de despegue.** Un avión que cabe
 * despegando puede no caber aterrizando: llega más rápido de lo que sale y con
 * el peso todavía alto, y frenar cuesta más que acelerar.
 *
 * Son dos trozos, como en cualquier manual:
 *
 * - **El aire**, desde los cincuenta pies sobre el umbral hasta tocar, por la
 *   senda de su clase: ver `enPlaneoDesdeElUmbral`.
 * - **El suelo**, integrando la frenada desde la velocidad de toma —un pelo
 *   por debajo de la de umbral— con el rozamiento de frenar y la resistencia
 *   aerodinámica, que a esa velocidad todavía cuenta. En el reactor, con los
 *   segundos que su manual cuenta entre tocar y frenar del todo: ver
 *   `segundosHastaFrenar`.
 *
 * La frenada es **la misma que hace el motor de vuelo** —ver
 * `deceleracionRodando` en `frenada.ts`—, porque si aquí se frenara distinto
 * que ahí, esta cuenta diría que el avión cabe y el avión se saldría
 * igualmente. Y es la del manual: freno a fondo, frenos de tierra en el que
 * los lleva, sin reversa y en seco.
 *
 * **Con la pendiente de la pista en la dirección de la toma** (H229), en
 * fracción y positiva cuesta arriba, por la física y en los dos trozos: en el
 * aire, la pista que baja se aleja por debajo de la senda y se toca más lejos;
 * en el suelo, la parte del peso que va a lo largo de la pista, g·sen θ, ayuda
 * a frenar cuesta arriba y empuja cuesta abajo. Es lo que hace el avión, y lo
 * que da la tabla de la toma de la cabina de un reactor, con su corrección
 * por cada uno por ciento. Lo que se cuenta para decidir, con la regla de cada
 * clase, va en `distanciaDeAterrizajeDeSuClase`. En llano, la de siempre al bit.
 */
export function distanciaDeAterrizaje(
  a: AircraftConfig,
  superficie: Superficie = "asfalto",
  pendiente = 0,
): number {
  return tomaCon(a, superficie, enPlaneoDesdeElUmbral(a, pendiente), pendiente);
}

/** El aire que se diga y el suelo con su cuesta, sumados en el orden de siempre. */
function tomaCon(a: AircraftConfig, superficie: Superficie, aire: number, pendiente: number): number {
  const hastaFrenar = hastaFrenarDelTodo(a, superficie, pendiente);
  return (
    aire +
    hastaFrenar.metros +
    rodaduraDeFrenada(a, superficie, { desde: hastaFrenar.velocidad, pendiente })
  );
}

/**
 * **Lo que pide la pendiente en la toma de la avioneta y el bimotor de
 * pistón**: un 5 % más de distancia de aterrizaje por cada 1 % cuesta abajo, y
 * nada menos cuesta arriba. Es la regla de la clase B de performance, la misma
 * que la del despegue con el sentido al revés: «The landing distance should be
 * increased by 5% for each 1% downslope. No allowance is permitted for
 * upslope» (CAA, CAP 698, sección 2 SEP1, 5.1 d, y sección 3 MEP1, 5.1.1 d), y
 * «unless otherwise specified in the AFM» (AMC2 CAT.POL.A.330). Su manual no
 * corrige por pendiente: el del 172S da sus tablas en «paved, level, dry
 * runway», y la regla es la que la pone. Ver el ADR 0019, enmienda H229.
 */
export const POR_CADA_PUNTO_CUESTA_ABAJO = 5;

/** El factor de la regla de la clase B en la toma: 1,025 con medio por ciento cuesta abajo. */
export function factorDeLaCuestaAlAterrizar(pendiente: number): number {
  return 1 + POR_CADA_PUNTO_CUESTA_ABAJO * Math.max(0, -pendiente);
}

/**
 * **La distancia de aterrizaje con la regla de su clase** para esta pendiente,
 * m, sin márgenes: la que se cuenta para decidir.
 *
 * - **El de línea**, como los datos de toma de su manual: la frenada con su
 *   cuesta en los dos sentidos, y el aire alargado cuesta abajo pero **sin
 *   crédito cuesta arriba**: «No credit should be taken for an uphill runway
 *   slope» (FAA, AC 25-32, 8.2.7, p. 12). La certificada es en llano (14 CFR
 *   25.125 c), y lo que se cuenta a la llegada son las correcciones de su
 *   manual (CAT.POL.A.230 d 2).
 * - **La avioneta y el bimotor de pistón**, la de llano por
 *   `factorDeLaCuestaAlAterrizar`, nada menos cuesta arriba («No allowance is
 *   permitted for upslope», CAP 698), y nunca menos que la física cuesta abajo
 *   si pide más que la regla. Como el despegue en `pistaNecesariaHoy`.
 */
export function distanciaDeAterrizajeDeSuClase(
  a: AircraftConfig,
  superficie: Superficie = "asfalto",
  pendiente = 0,
): number {
  if (esDeLinea(a))
    return tomaCon(a, superficie, enPlaneoDesdeElUmbral(a, Math.min(0, pendiente)), pendiente);
  const llano = distanciaDeAterrizaje(a, superficie);
  return Math.max(
    llano * factorDeLaCuestaAlAterrizar(pendiente),
    pendiente < 0 ? distanciaDeAterrizaje(a, superficie, pendiente) : 0,
  );
}

/**
 * **Los segundos que cuenta el manual de un avión de transporte entre tocar y
 * frenar del todo**: uno hasta el primer dispositivo de frenada y otro por
 * cada uno que siga. «For AFM data expansion, use the longer of 1 second or
 * the test time», «repeated until pilot activation of all deceleration
 * devices has been completed and the airplane is in the full braking
 * configuration» (FAA, AC 91-79A Chg 2, 2018, figura 1, p. 6); y en prosa,
 * «typically based on a time increment of 1 second between successive
 * actions» (par. 8 h 2, p. 5).
 *
 * **Solo en los reactores**, los de la norma de transporte que publican así
 * su distancia: dos, porque frenan con dos —los frenos de tierra y el freno—.
 * Sin ellos la toma del 747 y la del 787 salían un 12 % más cortas que su
 * manual, y casi todo lo que faltaba era esto (enmienda H20b). El 1900D y el
 * Twin Otter publican la suya con el aire de su manual, que ya la cierra.
 *
 * Es el mínimo de la norma: la nota de esa figura deja usar, para los
 * dispositivos automáticos, el tiempo medido en la certificación, y con qué
 * tiempo se certificó cada uno no se ha leído. Enmienda H20e del ADR 0027.
 */
export function segundosHastaFrenar(a: AircraftConfig): number {
  if (!esDeChorro(a)) return 0;
  return a.frenosDeTierra ? 2 : 1;
}

/**
 * Lo que rueda el avión en esos segundos y a qué velocidad acaba, m y m/s:
 * el primero sin nada y el segundo con los frenos de tierra fuera. Primero
 * ellos y después el freno porque son los que hacen que el freno agarre:
 * «Spoilers greatly decrease lift, dump the weight on the wheels, and thereby
 * make the brakes effective» (AC 91-79A Chg 2, par. 8 h 2, p. 5).
 */
function hastaFrenarDelTodo(
  a: AircraftConfig,
  superficie: Superficie,
  pendiente = 0,
): { readonly metros: number; readonly velocidad: number } {
  const segundos = segundosHastaFrenar(a);
  const cuesta = loQueTiraLaCuesta(pendiente);
  let v = velocidadDeToma(a);
  let metros = 0;
  const dt = 0.01;
  const suelo = { superficie, mojada: false };
  for (let k = 0; k < Math.round(segundos / dt); k++) {
    const tierra = k * dt >= 1 && a.frenosDeTierra ? 1 : 0;
    const frena =
      deceleracionRodando(a, v, { freno: 0, frenosDeTierra: tierra, reversa: 0, flaps: 1 }, suelo) + cuesta;
    const siguiente = Math.max(0, v - frena * dt);
    metros += ((v + siguiente) / 2) * dt;
    v = siguiente;
  }
  return { metros, velocidad: v };
}

/** Los cincuenta pies sobre el umbral desde los que cuenta todo manual, m. */
const ALTURA_DEL_UMBRAL = 50 * 0.3048;

/**
 * **La senda por la que llega su clase a la pista**, en radianes: la que
 * convierte los cincuenta pies del umbral en el tramo en el aire de sus
 * manuales.
 *
 * - **Los de línea, por los tres grados** de la senda de siempre —«el ángulo
 *   óptimo de la senda de planeo es de 3°», OACI, Doc 8168, volumen II—, que
 *   es como se vuela y como se certifica su toma: una aproximación
 *   estabilizada hasta los cincuenta pies (CS 25.125 a 2). Dan 291 m, y sus
 *   manuales, entre 290 y 350: el Twin Otter aterriza en 460 m desde los
 *   cincuenta pies con 169 de rodadura, 291 en el aire (De Havilland,
 *   especificaciones del DHC-6); el 1900D lleva unos mil pies de aire en sus
 *   2.790, y el Embraer 170 unos trescientos en sus 737 m
 *   (`distancia-de-aterrizaje.test.ts`); y el 787-9, unos 350 en sus 1.080
 *   (D6-58333, 3.4.3).
 * - **Las avionetas, algo más empinadas**, con la técnica de pista corta de
 *   sus manuales —gas al mínimo y flaps a tope—: el Cessna 172S toma en 1.335
 *   ft desde los cincuenta pies con 575 de rodadura, 760 ft en el aire
 *   (manual de vuelo, sección 5, a 2.550 lb), y el Seneca II en 2.110 con
 *   1.380, 730 ft (tabla comparativa de la Grumman Owners and Pilots
 *   Association, aya.org). Son 3,8° y 3,9°: 3,8.
 */
function sendaDeSuClase(a: AircraftConfig): number {
  return ((esDeLinea(a) ? 3 : 3.8) * Math.PI) / 180;
}

/**
 * Lo que se recorre en el aire desde los cincuenta pies sobre el umbral hasta
 * tocar, m: esa altura por la senda de su clase. Ver `sendaDeSuClase`.
 *
 * Era la altura por la fineza con flaps, que es como planea un avión con el
 * motor parado y no como llega a una pista: salían unos cien metros para
 * todos, donde los manuales dan entre doscientos y trescientos cincuenta, y la
 * toma de cada avión era entre un 15 % y un 40 % más corta que la de su tipo
 * (12-11-2026).
 *
 * **Y con la pendiente de la pista** (H229): la senda baja desde los cincuenta
 * pies del umbral y la pista sube o baja por debajo, así que se toca donde se
 * cruzan, `altura / (tan senda + pendiente)`. Cuesta abajo la pista se escapa
 * y el aire se alarga: con el 0,53 % de la 12 de Los Rodeos, de 291 a 324 m en
 * un reactor. Es la mitad de la toma larga de las pistas que bajan, y por lo
 * que la FAA recuerda que «a negative runway slope affects the touchdown
 * point» (AC 91-79A, cambio 2, apéndice 1, 2 g).
 */
export function enPlaneoDesdeElUmbral(a: AircraftConfig, pendiente = 0): number {
  const tangente = Math.tan(sendaDeSuClase(a));
  return pendiente === 0
    ? ALTURA_DEL_UMBRAL / tangente
    : ALTURA_DEL_UMBRAL / Math.max(0.25 * tangente, tangente + pendiente);
}

/**
 * **Cómo se frena** en una cuenta de rodadura. Todo opcional: sin nada, la
 * del manual de vuelo —freno a fondo con el pie desde que toca, los frenos de
 * tierra fuera en el avión que los lleva, sin reversa y en seco—, que es como
 * se certifica la distancia de aterrizaje en cualquier avión de transporte.
 */
export interface ComoSeFrena {
  /** Si salen los frenos de tierra. Sin poner, en el avión que los lleva. */
  readonly frenosDeTierra?: boolean;
  /** Si la pista está mojada. */
  readonly mojada?: boolean;
  /** La reversa, de 0 a 1. */
  readonly reversa?: number;
  /** Con el autofreno en vez del pie. */
  readonly autofreno?: ModoDeAutofreno;
  /** Desde qué velocidad, m/s. Sin poner, la de toma. */
  readonly desde?: number;
  /**
   * La pendiente de la pista en la dirección en que se rueda, en fracción:
   * positiva cuesta arriba, que ayuda a frenar. Sin poner, llana (H229).
   */
  readonly pendiente?: number;
}

/**
 * La rodadura de frenada: de tocar tierra a pararse, en metros.
 *
 * **Se saca aparte porque hay dos motores de vuelo y los dos tienen que frenar
 * lo mismo.** El de coeficientes frena con fuerzas y le sale solo; el de
 * Guyrami no tiene fuerzas —el gas *es* la velocidad— y pregunta cuánto frena
 * el avión a cada velocidad a `deceleracionRodando`, que es la cuenta que se
 * integra aquí. Así los dos peldaños frenan en los mismos metros aunque por
 * dentro no se parezcan en nada.
 *
 * Se integra desde la velocidad de toma con el freno sobre el peso que cargan
 * las ruedas, la resistencia aerodinámica —que a esa velocidad todavía
 * cuenta— y, si se pide, la reversa. Ver `flight/frenada.ts`.
 */
export function rodaduraDeFrenada(
  a: AircraftConfig,
  superficie: Superficie = "asfalto",
  como: ComoSeFrena = {},
): number {
  const tierra = (como.frenosDeTierra ?? a.frenosDeTierra !== null) ? 1 : 0;
  const suelo = { superficie, mojada: como.mojada ?? false };
  const modo = como.autofreno ?? "off";
  const objetivo = modo === "off" ? 0 : DECELERACION_DEL_AUTOFRENO[modo];
  const base = {
    freno: 1,
    frenosDeTierra: tierra,
    reversa: como.reversa ?? 0,
    flaps: 1,
  };
  const desde = como.desde ?? velocidadDeToma(a);
  /*
   * La cuesta frena o empuja aparte de las ruedas, y el autofreno la nota
   * como nota el aire: pide la deceleración entera y aprieta lo que falta.
   */
  const cuesta = loQueTiraLaCuesta(como.pendiente ?? 0);
  const pasos = 400;
  const dv = desde / pasos;
  let s = 0;
  for (let i = 0; i < pasos; i++) {
    const v = (i + 0.5) * dv;
    let freno = 1;
    if (objetivo > 0) {
      const sinFreno = deceleracionRodando(a, v, { ...base, freno: 0 }, suelo) + cuesta;
      const aFondo = deceleracionRodando(a, v, base, suelo) + cuesta;
      freno = frenoDelAutofreno(objetivo, sinFreno, aFondo);
    }
    const frena = deceleracionRodando(a, v, { ...base, freno }, suelo) + cuesta;
    s += (v / Math.max(1e-3, frena)) * dv;
  }
  return s;
}

/** A qué velocidad se posa: un pelo por debajo de la de cruzar el umbral. */
export function velocidadDeToma(a: AircraftConfig): number {
  return a.approachSpeed * 0.95;
}

/**
 * Lo que sube este avión a tope de gas, en metros por segundo.
 *
 * La cuenta de toda la vida: **el exceso de empuje sobre la resistencia, por la
 * velocidad, partido por el peso**. Lo que sobra después de sostener el avión
 * es lo que lo sube.
 *
 * Existe por lo mismo que `rodaduraDeFrenada`: el peldaño de Guyrami tenía un
 * ritmo de ascenso escrito a mano —siete metros por segundo— igual para los
 * seis aviones. Siete es mucho para una avioneta de escuela, que sube a tres y
 * medio de verdad, y es poco para un avión de línea vacío. Un niño que cambia
 * de avión tiene que notar que el grande sube como un ascensor.
 *
 * Se mide a la velocidad de subida —un veinte por ciento por encima de la de
 * rotación, que es como se sube de verdad— y se acota por arriba: catorce
 * metros por segundo son dos mil ochocientos pies por minuto, y por encima de
 * eso ya no es un ascenso, es una exhibición.
 */
/**
 * Lo que baja este avión con el motor al ralentí, en metros por segundo.
 *
 * Su planeo a la velocidad que lleve: `v·cd/cl`, con el `cl` que hace falta
 * para sostenerlo ahí. Un avión pesado y liso planea plano pero **baja
 * deprisa**, porque baja poco por cada metro que avanza y avanza muchos metros
 * por segundo. Es la mitad de «el 747 no baja en corto» que se puede calcular.
 *
 * Existe por lo mismo que `ascensoMaximo`: en el peldaño de Guyrami esto eran
 * tres metros y medio por segundo escritos a mano —el planeo de la avioneta—
 * para los seis aviones.
 */
export function caidaSinMotor(a: AircraftConfig, velocidad: number): number {
  const v = Math.max(1, velocidad);
  const alargamiento = (a.wingSpan * a.wingSpan) / a.wingArea;
  const cl = (2 * masaDe(a) * G) / (RHO * v * v * a.wingArea);
  /*
   * **Y la hélice al ralentí frena, que no es un detalle.**
   *
   * Un motor al ralentí no deja la hélice quieta: la deja girando movida por el
   * aire, y un disco girando así es un freno considerable — por eso un piloto
   * que pierde el motor de verdad para la hélice si puede. Con el avión limpio
   * la cuenta da una caída de 2,7 m/s para el entrenador y la de verdad son 3,3
   * (seiscientos cincuenta pies por minuto, que es lo que baja un 172 con el
   * gas al mínimo). Seis décimas del cd del avión cubren la diferencia.
   *
   * En un reactor no: su ralentí todavía empuja, y el fan no es un disco
   * parado en medio del aire.
   */
  const molinete = esDeChorro(a) ? 0 : a.aero.cd0 * 0.6;
  const cd =
    a.aero.cd0 +
    molinete +
    (cl * cl) / (Math.PI * alargamiento * a.aero.oswald);
  return (v * cd) / cl;
}

export function ascensoMaximo(a: AircraftConfig): number {
  const v = a.rotationSpeed * 1.2;
  const empuje =
    a.maxThrust *
    (esDeChorro(a)
      ? Math.max(0.5, 1 - (0.3 * v) / a.cruiseSpeed)
      : parteDelEmpuje(a, v));
  const alargamiento = (a.wingSpan * a.wingSpan) / a.wingArea;
  const masa = masaDe(a);
  const cl = (2 * masa * G) / (RHO * v * v * a.wingArea);
  const cd = a.aero.cd0 + (cl * cl) / (Math.PI * alargamiento * a.aero.oswald);
  const resistencia = 0.5 * RHO * v * v * a.wingArea * cd;
  return Math.max(
    2.5,
    Math.min(14, ((empuje - resistencia) * v) / (masa * G)),
  );
}

/**
 * **La parte de la pista de aterrizaje que se puede gastar**, por clase, con
 * su norma: la distancia de aterrizaje, desde los cincuenta pies del umbral
 * hasta pararse, tiene que caber en esa parte de la LDA.
 *
 * - **Reactor**: el 60 % (Reglamento (UE) 965/2012, CAT.POL.A.230 a 1).
 * - **Turbohélice de transporte**: el 70 % (CAT.POL.A.230 a 2).
 * - **Avioneta y bimotor de pistón**, la clase B de performance: el 70 %
 *   (CAT.POL.A.330 a). Es también el factor de 1,43 que la autoridad
 *   británica recomienda al vuelo privado sobre la distancia de aterrizaje del
 *   manual (CAA, *Safety Sense Leaflet 7c*), que es la misma cuenta al revés.
 *
 * Son las de la pista seca. Las de la mojada —un 15 % más de distancia,
 * CAT.POL.A.235 y CAT.POL.A.335— no entran en la regla de qué avión cabe en
 * qué campo, que se decide con la pista seca, como el despacho de un vuelo.
 */
export function parteDeLaLda(a: AircraftConfig): {
  readonly parte: number;
  readonly norma: "CAT.POL.A.230 a 1" | "CAT.POL.A.230 a 2" | "CAT.POL.A.330 a";
} {
  if (esDeChorro(a)) return { parte: 0.6, norma: "CAT.POL.A.230 a 1" };
  if (esDeLinea(a)) return { parte: 0.7, norma: "CAT.POL.A.230 a 2" };
  return { parte: 0.7, norma: "CAT.POL.A.330 a" };
}

/**
 * **La pista que este avión necesita en un campo**, m, en las dos maniobras y
 * con los márgenes de su clase: la TORA que pide para despegar y la LDA que
 * pide para aterrizar. Se despega una vez y se aterriza otra, y no sirve de
 * nada caber en una si no se cabe en la otra. Ver `cabeEn`.
 *
 * - **Despegar**: la distancia de despegue —la rodadura por la proporción de
 *   su clase, `deRodarADespegar`— por el margen de su clase,
 *   `margenDeSuClase`, y en el de línea de más de un motor no menos que la
 *   de abortar desde su V1, `acelerarYPararDeSuNorma`. Es `pistaNecesariaHoy`
 *   en un día de tablas.
 * - **Aterrizar**: la distancia de aterrizaje partida por la parte de la LDA
 *   que se puede gastar, `parteDeLaLda`.
 *
 * Era la mayor de las dos distancias **sin márgenes**, con la de despegue
 * sacada con el 1,8 de una avioneta para todos. En los reactores ese 1,8
 * inflado hacía de margen del aterrizaje, que la cuenta no llevaba; ahora
 * cada margen es el de su norma y está en su sitio.
 *
 * Con la masa de la ficha, que es la del vuelo típico: qué avión se ofrece en
 * un campo no puede depender de lo que quede en el depósito. Lo de cada día
 * —el peso, el aire, el viento— lo cuenta `pistaNecesariaHoy`.
 */
export function pistaQueNecesita(
  a: AircraftConfig,
  superficie: Superficie = "asfalto",
): { readonly despegar: number; readonly aterrizar: number } {
  return {
    despegar: pistaNecesariaHoy(a, { ...DIA_DE_TABLAS, superficie }),
    aterrizar: pistaParaAterrizar(a, superficie),
  };
}

/**
 * **La LDA que pide este avión para aterrizar**, m: la distancia de aterrizaje
 * con la regla de su clase para la pendiente de la toma,
 * `distanciaDeAterrizajeDeSuClase`, partida por la parte de la LDA que se
 * puede gastar, `parteDeLaLda`. En llano, la de `pistaQueNecesita`; con su
 * pendiente, la de la cabecera por la que se aterriza (H229).
 */
export function pistaParaAterrizar(
  a: AircraftConfig,
  superficie: Superficie = "asfalto",
  pendiente = 0,
): number {
  return distanciaDeAterrizajeDeSuClase(a, superficie, pendiente) / parteDeLaLda(a).parte;
}

/**
 * **La distancia de acelerar y parar**, m, en el avión de línea de más de un
 * motor: correr hasta su V1 —la de la ficha, y nunca por debajo de su Vmc—,
 * dos segundos decidiendo y frenar a fondo hasta pararse. Cero en los demás.
 *
 * La longitud de campo de un avión de transporte es la mayor de las dos: la de
 * todos los motores por 1,15 y la de abortar (CS 25.109 y 25.113, y la ASDA de
 * CAT.POL.A.210). Con las Vr de su peso, en el JAZ 120 manda la de abortar:
 * 1.869 m contra 1.715, porque su Vmc, 139,5 nudos, no deja bajar la V1 de 140
 * (ADR 0027). La avioneta y el bimotor de pistón no la cuentan: su norma de
 * despegue es la distancia hasta los cincuenta pies (CAT.POL.A.305).
 *
 * Con el aire del día, `densidad`: la V1 y la Vmc son indicadas, y con aire
 * fino se corre más en verdadera para llegar a ellas y se para desde más
 * rápido. **Sin el viento**, como la V1 que se calcula en la cabecera con la
 * pista que queda (`velocidadesDeDespegue`): las dos cuentas tienen que decir
 * lo mismo, o la cabecera daría una V1 que la intersección no prometió.
 *
 * **Y con la pendiente por delante**, en fracción y positiva cuesta arriba,
 * por la física y en los dos sentidos (H229). Ver `acelerarYParar`.
 */
export function acelerarYPararDeSuNorma(
  a: AircraftConfig,
  densidad: number = RHO,
  pendiente = 0,
): number {
  if (!esDeLinea(a) || a.motoresA.length < 2) return 0;
  const v1 = Math.max(a.decisionSpeed, vmc(a, densidad) ?? 0);
  return acelerarYParar(a, v1 / Math.sqrt(Math.max(0.05, densidad / RHO)), densidad, 0, pendiente);
}

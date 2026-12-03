/**
 * **El que tapa tu salida, visto con tiempo.** Ver `flight/salida-tapada.ts`.
 *
 * El caso que quedó sin arreglar en la ola de tierra: uno de la frecuencia
 * rueda hacia una doble raya de tu salida antes de que la torre te tenga en
 * la secuencia, un tercero le ocupa la pista, y cuando queda libre ya no le
 * da tiempo a irse antes que tú. Medido en El Hierro con el JAZ 20: uno parado
 * en su doble raya seis minutos, a treinta y cinco metros de ti al dejar la
 * pista.
 *
 * Aquí se monta lo que monta el juego —la frecuencia, el turno, el dibujo
 * con sus calles y tus aterrizajes con tu plan de tierra— con dos de la
 * frecuencia que salen a rodar mientras vienes, y un piloto que hace lo que
 * le dicen: da la vuelta que le piden y se va al aire si le mandan. Lo que se
 * pide:
 *
 * - **sin la regla sale el fallo**, o esta prueba no vería nada;
 * - con ella, al dejar la pista no pasas al lado de nadie parado en tu calle,
 *   llegas a tu puesto, y los que salían salen —nadie se queda en su doble
 *   raya para siempre—;
 * - con torre, lo que se pide es una vuelta o irse al aire, y nunca más
 *   vueltas que su red; con un AFIS no se pide nada: se cuenta, y en la final
 *   se propone irse.
 */
import { describe, expect, it } from "vitest";
import { Frecuencia, PISTA_TUYA, type Transmision } from "./radio";
import { TurnoDePista, type DibujoDelTurno } from "./turno-de-pista";
import {
  ALTO_PARA_IRSE,
  ALTO_PARA_LA_VUELTA,
  giradoEntre,
  noLaEstaDando,
  SE_ACERCA_SIN_DARLA,
  VUELTA_HECHA,
  leDaTiempo,
  remedioParaTuSalida,
  seVaAntes,
  VUELTA_DESDE_EN_FINAL,
  VUELTAS_COMO_MUCHO,
  type TuLlegadaALaPista,
} from "./salida-tapada";
import { AIRCRAFT, type AircraftConfig } from "./aircraft";
import { cabeEn, campoDe } from "./cabe";
import { distanciaDeAterrizaje } from "./carrera";
import { ALTURA_DE_DECISION } from "./minimos";
import { esAfis, sinTorre, type Aerodrome } from "../world/aerodrome";
import { MARGEN_ENTRE_ALAS, PlanDeVuelo, separacionEnTierra } from "../world/plan-de-vuelo";
import { SCENARIOS, conViento, type Scenario } from "../world/scenarios";
import { TIEMPO_DE_CASA } from "../world/meteo";
import { sueloDelTrafico } from "../world/suelo-del-trafico";
import {
  alRemontar,
  crearTrafico,
  pistaQuePideConSuMargen,
  REMONTA_A,
  RUEDA_A,
  tiempoDeCarrera,
  tiempoDeRemonte,
  tiposDelCampo,
  TIPOS,
  deLaDecisionAlUmbral,
  detrasDe,
  separacionPara,
  velocidadDeDespegue,
  VIRA_A,
  type EnTierra,
} from "../world/trafico";
import { enEjesDePista } from "../world/rumbo";
import { porDelanteDe } from "../world/tramo-de-frente";

describe("la regla, con números", () => {
  const final = (segundos: number, alto = 300): TuLlegadaALaPista => ({
    segundos,
    donde: "final",
    alto,
  });
  const circuito = (segundos: number): TuLlegadaALaPista => ({
    segundos,
    donde: "circuito",
    alto: 250,
  });
  const tapa = { leHace: 120, espera: 60 };

  it("si le da tiempo a irse antes que tú, nada: se le da la pista", () => {
    expect(seVaAntes(final(200), tapa)).toBe(true);
    expect(remedioParaTuSalida(final(200), tapa, "torre", 0)).toBeNull();
  });

  it("y contando lo que espera a que la pista quede libre", () => {
    expect(seVaAntes(final(150), { leHace: 120, espera: 0 })).toBe(true);
    expect(seVaAntes(final(150), tapa)).toBe(false);
  });

  it("una sola cuenta: lo que tarda en irse más lo que espera, y sin nadie que llegue, sí", () => {
    expect(leDaTiempo(null, tapa)).toBe(true);
    expect(leDaTiempo(181, tapa)).toBe(true);
    expect(leDaTiempo(180, tapa)).toBe(false);
    // Lo mismo que mira la torre al retrasarte: es la misma función.
    expect(seVaAntes(final(180), tapa)).toBe(leDaTiempo(180, tapa));
  });

  it("y lo que le queda para llegar a su raya pasa mientras espera: cuenta lo más largo de las dos, no la suma", () => {
    // Veinte segundos de rodar, que van dentro de los 120, y la pista libre en 60.
    const rodando = { ...tapa, hastaLaRaya: 20 };
    expect(leDaTiempo(161, rodando)).toBe(true);
    expect(leDaTiempo(160, rodando)).toBe(false);
    // Y si llega a su raya después de que la pista quede libre, lo que rueda.
    expect(leDaTiempo(121, { leHace: 120, espera: 10, hastaLaRaya: 20 })).toBe(true);
    expect(leDaTiempo(120, { leHace: 120, espera: 10, hastaLaRaya: 20 })).toBe(false);
  });

  /*
   * **El margen de la vuelta es lo que vuela quien llega de la decisión al
   * umbral** (H127): el permiso tiene que haber llegado en la decisión, y eso
   * no son los mismos segundos para todos. Eran treinta fijos.
   */
  it("el margen es lo que vuela quien llega de la decisión al umbral, a su Vref y por su senda", () => {
    const tres = (3 * Math.PI) / 180;
    const jaz20 = AIRCRAFT.find((a) => a.id === "jaz-20")!;
    const jaz90 = AIRCRAFT.find((a) => a.id === "jaz-90")!;
    // Sesenta metros sobre la senda de tres grados son 1.145 m.
    expect(deLaDecisionAlUmbral(jaz20.approachSpeed, tres)).toBeCloseTo(34.7, 1);
    expect(deLaDecisionAlUmbral(jaz90.approachSpeed, tres)).toBeCloseTo(18.9, 1);
    // Con una senda más empinada, la decisión cae más cerca del umbral.
    expect(deLaDecisionAlUmbral(jaz20.approachSpeed, (3.5 * Math.PI) / 180)).toBeLessThan(34.7);
    expect(deLaDecisionAlUmbral(jaz20.approachSpeed, tres)).toBeCloseTo(
      ALTURA_DE_DECISION / Math.tan(tres) / jaz20.approachSpeed,
      6,
    );
  });

  /*
   * **Y detrás de uno que tiene la pista ocupada mucho rato, lo mismo** (H134):
   * no basta con que la haya dejado al cruzar el umbral el de detrás, que su
   * permiso tiene que haber llegado en la decisión. Eran los segundos que la
   * ocupa y nada más.
   */
  it("detrás de una llegada, lo que ocupa la pista y lo que vuela el de detrás de su decisión al umbral", () => {
    const tres = (3 * Math.PI) / 180;
    const jaz20 = AIRCRAFT.find((a) => a.id === "jaz-20")!;
    const decide = deLaDecisionAlUmbral(jaz20.approachSpeed, tres);
    // La de Ayolas por la 02, el reactor que remonta: 179 s.
    expect(detrasDe({ ocupa: 179 }, jaz20.approachSpeed, decide)).toBeCloseTo(179 + decide, 6);
    // La que la deja pronto no cambia nada: manda la separación de siempre.
    expect(detrasDe({ ocupa: 74 }, jaz20.approachSpeed, decide)).toBe(separacionPara(jaz20.approachSpeed));
    expect(detrasDe({}, 60, 18.9)).toBe(separacionPara(60));
  });

  it("en la final corta, quien está en final va primero: al de la doble raya se le retiene", () => {
    const corta = final(VUELTA_DESDE_EN_FINAL - 30);
    // Fuera de la pista y con otra salida para ti: retenido, y tú aterrizas.
    expect(remedioParaTuSalida(corta, { ...tapa, teDejaOtra: true }, "torre", 0)).toBe("retener");
    // Ya en la pista ya no tapa tu salida, la ocupa: que se vaya, y lo mira la decisión.
    expect(
      remedioParaTuSalida(corta, { ...tapa, enLaPista: true, teDejaOtra: true }, "torre", 0),
    ).toBe("despegar");
    // Y retenido en tu única salida te cerraría el paso: al aire también.
    expect(remedioParaTuSalida(corta, { ...tapa, teDejaOtra: false }, "torre", 0)).toBe("alAire");
    // En el circuito no cambia: una vuelta, y sale él antes.
    expect(remedioParaTuSalida(circuito(100), { ...tapa, teDejaOtra: true }, "torre", 0)).toBe(
      "vuelta",
    );
  });

  it("con torre, en el circuito, una vuelta", () => {
    expect(remedioParaTuSalida(circuito(100), tapa, "torre", 0)).toBe("vuelta");
  });

  it("en la final, una vuelta si estás lejos y alto; si no, al aire", () => {
    expect(remedioParaTuSalida(final(VUELTA_DESDE_EN_FINAL + 10), tapa, "torre", 0)).toBe(
      "vuelta",
    );
    expect(remedioParaTuSalida(final(VUELTA_DESDE_EN_FINAL - 10), tapa, "torre", 0)).toBe(
      "alAire",
    );
    expect(
      remedioParaTuSalida(final(VUELTA_DESDE_EN_FINAL + 10, ALTO_PARA_LA_VUELTA - 1), tapa, "torre", 0),
    ).toBe("alAire");
  });

  it("y como mucho las vueltas de la red: después, en la final, al aire", () => {
    expect(remedioParaTuSalida(final(60), tapa, "torre", VUELTAS_COMO_MUCHO)).toBe("alAire");
  });

  it("pero desde el viento en cola no se manda a nadie al aire: no viene a la pista todavía", () => {
    expect(remedioParaTuSalida(circuito(100), tapa, "torre", VUELTAS_COMO_MUCHO)).toBeNull();
  });

  it("pegado al suelo ya no se manda al aire a nadie", () => {
    expect(remedioParaTuSalida(final(10, ALTO_PARA_IRSE - 1), tapa, "torre", 0)).toBeNull();
  });

  it("un AFIS no manda: avisa", () => {
    expect(remedioParaTuSalida(circuito(100), tapa, "afis", 0)).toBe("aviso");
    expect(remedioParaTuSalida(final(30), tapa, "afis", 0)).toBe("aviso");
  });

  it("la vuelta no se está dando en la final corta, sin un cuarto girado o mucho más cerca que al pedirla", () => {
    const corta = final(VUELTA_DESDE_EN_FINAL - 10);
    // Sin girar, no la da.
    expect(noLaEstaDando(corta, 0, VUELTA_DESDE_EN_FINAL + 20)).toBe(true);
    // Con la base y la final viradas, media vuelta, pero pedida en el viento en
    // cola a cuatro minutos: se ha acercado, no la da.
    expect(noLaEstaDando(corta, Math.PI, 240)).toBe(true);
    // Dándola en la final se gira y no se acerca más que el círculo.
    expect(noLaEstaDando(corta, Math.PI, VUELTA_DESDE_EN_FINAL - 10 + SE_ACERCA_SIN_DARLA - 1)).toBe(false);
    // Lejos todavía, o por el circuito, no se mira.
    expect(noLaEstaDando(final(VUELTA_DESDE_EN_FINAL + 10), 0, 240)).toBe(false);
    expect(noLaEstaDando(circuito(60), 0, 240)).toBe(false);
    expect(noLaEstaDando(null, 0, 240)).toBe(false);
    // Y dada ya no hace falta mirarlo: `VUELTA_HECHA` va antes.
    expect(VUELTA_HECHA).toBeGreaterThan(Math.PI);
  });

  it("lo girado se cuenta por el camino corto, sin signo", () => {
    expect(giradoEntre(0.1, 0.3)).toBeCloseTo(0.2);
    expect(giradoEntre(0.3, 0.1)).toBeCloseTo(0.2);
    expect(giradoEntre(2 * Math.PI - 0.1, 0.1)).toBeCloseTo(0.2);
  });
});

const PASO = 0.2;
const SENDA = Math.tan((3 * Math.PI) / 180);
/** Lo que se tiene por «por los pelos» encima de la decisión, s de vuelo. Ver `Medida.permisoJusto`. */
const AL_SEGUNDO = 1;
/** Lo que tarda la torre en ser «final» para la frecuencia, s al umbral. */
const FINAL_DE_LA_TORRE = 90;
/** Desde cuántos segundos antes del umbral te ve el tráfico en la secuencia. */
const FINAL_DEL_PLAN = 180;
/** Y desde cuántos te ve la torre en el circuito: el viento en cola. */
const EN_EL_CIRCUITO = 300;
/** Lo que tiene que estar parado uno del tráfico para contarlo como parado, s. */
const PARADO = 3;
/**
 * Lo que se baja por la ruta antes de su tramo final, s: del punto de descenso
 * a la final del plan. De El Hierro a La Gomera con el JAZ 60, unos cuatro
 * minutos. Ver `QuienJuega.deRuta`.
 */
const BAJANDO_POR_LA_RUTA = 240;
/**
 * Por dónde vuelve quien se fue al aire, s al umbral: el circuito entero, en
 * el que la torre le sigue viendo.
 */
const VUELVE_A = EN_EL_CIRCUITO;

/** Lo que dura la base volando el circuito, s: ver `viraElCircuito`. */
const EN_LA_BASE = 40;

function dados(semilla: number): () => number {
  let x = semilla >>> 0;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

/** Las dos cabeceras, por el viento. */
function cabeceras(esc0: Scenario): Scenario[] {
  const por = new Map<number, Scenario>();
  for (const v of [0, 90, 180, 270]) {
    const e = conViento(esc0, { ...TIEMPO_DE_CASA, vientoDe: v, vientoKt: 15 });
    por.set(Math.round(e.runway.heading), e);
  }
  return [...por.values()];
}

/** El más grande que cabe: el que más ocupa en una calle. */
function elMasGrande(esc: Scenario): AircraftConfig {
  const caben = AIRCRAFT.filter((a) => cabeEn(a, campoDe(esc)).cabe);
  return [...caben].sort((a, b) => b.wingSpan - a.wingSpan)[0] ?? AIRCRAFT[0]!;
}

interface Medida {
  /** El primer paso al lado de uno parado en tu calle, volviendo a tu puesto. */
  alLado: string;
  /** Si llegaste a tu puesto. */
  llego: boolean;
  /** Los que se sacaron a rodar, y los que despegaron. */
  salieron: string[];
  despegaron: string[];
  /** Lo que se te pidió. */
  vueltas: number;
  alAire: number;
  avisos: number;
  propuestas: number;
  /** Si en algún momento hubo dos encima de la pista. */
  dosEnLaPista: string;
  /**
   * **Las órdenes de irte al aire por tu salida que no lo eran**: con el que
   * sale ya en la pista —que ocupa la pista y no tu salida: se le da la salida
   * y lo mira la decisión— o en una doble raya que te deja otra salida, donde
   * se le retiene. Quien está en final va primero (Doc 4444, 7.8); ver
   * `remedioParaTuSalida`.
   */
  alAireSinPistaOcupada: number;
  /**
   * **Las salidas dadas a uno que no se iba a tiempo**: «cleared for
   * take-off» a uno de tu salida, todavía fuera de la pista, al que la torre
   * en ese mismo paso veía sin tiempo de irse antes de que llegaras. Ver
   * `leDaTiempo`.
   */
  contradicciones: string[];
  /** Los que la torre retuvo en su doble raya para que aterrizaras. */
  retenidos: number;
  /** Si el permiso te llegó por debajo de la decisión, con la pista ya libre (H96). */
  permisoTardio: boolean;
  /**
   * **Y si te llegó por los pelos**: con la pista ya libre, por encima de la
   * decisión pero a menos de `AL_SEGUNDO` de vuelo de ella. La cuenta de la
   * torre va al segundo —le sobra 0,8 s a lo que tarda en irse el que remonta
   * (H125)—, y una vuelta pedida para no llegar así no es de más (H127).
   */
  permisoJusto: boolean;
  /** Las veces que te fuiste al aire, por lo que fuera, y cuándo tocaste. */
  frustradas: number;
  toco: number | null;
  /** Si tocaste sin permiso para aterrizar: ni dado ni retirado y vuelto a dar. */
  tocoSinPermiso: boolean;
  /**
   * **Quién te tapaba la salida al tocar**: de los que ruedan hacia la doble
   * raya de tu salida o esperan en ella, el que está al tocar en la raya con
   * la que dejas la pista, a menos de lo que se pasan dos alas (lo mismo que
   * `alLado`). Es el conflicto que esto mira, ya sin remedio en el aire. Vacío
   * si nadie. Desde H138 el que está ahí se aparta para que dejes la pista y ya
   * no pasas a su lado, así que lo que lo delata es esto y no `alLado`. Ver
   * `loQueFalla`.
   *
   * Con la doble raya a menos de lo que el tráfico llama «a tu lado»
   * (`PASA_A_TU_LADO`, 42,5 m) salían también los que esperan bien junto a la
   * pista, por la que tu raya corre al tocar: por la 332 con el JAZ 90, 72 de
   * las primeras 216 tiradas con torre, sin que nadie pasara cerca de nadie. Y
   * por eso solo cuenta la raya fuera de la pista.
   *
   * La raya es la de cuando empiezas a dejar la pista, no la del primer paso
   * en el suelo: esa va por la salida prevista y el plan la rehace al frenar.
   * Por la 332 con el JAZ 90, 140/110 y semilla 2, EC-MLA esperaba a 32 m de
   * la del primer paso, y la que tomas pasa a 180 m de él (H138, H145).
   */
  tapadaAlTocar: string;
  /**
   * **Si contesta una torre que te ve en el circuito** (con la regla): la que
   * tiene que haberte despejado la salida antes de que toques. Un AFIS no
   * manda: te lo cuenta, y si sigues, sigues.
   */
  conTorre: boolean;
  /** Lo que se oyó, para leerlo si falla. */
  oido: string[];
}

/**
 * Tu llegada con dos de la frecuencia que salen a rodar `salen` segundos
 * antes de tu toma. `regla` falso es el juego de antes: el dibujo sin
 * `tapanTuSalida` y la torre sin verte en el circuito; `obedece` es si te vas
 * al aire cuando la instructora lo propone en un AFIS.
 */
function llegarConDosQueSalen(
  esc: Scenario,
  avion: AircraftConfig,
  salen: readonly number[],
  semilla: number,
  regla = true,
  obedece = false,
  /**
   * Y quién contesta, si no el del campo: un AFIS en un campo con torre deja
   * ver lo que haría quien informa con un conflicto que se sabe que sale.
   */
  contesta?: "torre" | "afis",
  /** Si das la vuelta que te piden; si no, sigues hacia la pista. */
  daLaVuelta = true,
  /**
   * **Y si llegas por la ruta del plan**, desde cuántos segundos antes del
   * umbral te ve la torre: sin circuito que volar, apareces en su secuencia
   * al entrar en el tramo final del plan, y su final empieza ahí. Ver
   * `enLaFinalDelPlan` en `game.ts`.
   */
  deRuta: number | null = null,
  /**
   * **Y desde cuántos segundos antes del umbral eres «final»** volviendo por
   * el circuito, si no a los noventa: la fase de final empieza a trescientos
   * metros y alineado, y un reactor rápido la empieza más cerca. Antes de eso
   * la torre te ve por el circuito. Ver `tuLlegadaParaLaTorre` en `game.ts`.
   */
  finalEn: number | null = null,
  /**
   * **Y si entras en la fila de llegadas del tráfico ya en el circuito**, como
   * el juego: con eso, el que llega detrás de ti espera su turno en vez de
   * entrar delante. Ver `QuienJuega.porElCircuito`.
   */
  filaDesdeElCircuito = true,
  /**
   * **Y si vienes virando como en el circuito**: del viento en cola a la base
   * y de la base a la final, media vuelta. Con el rumbo fijo no se veía que lo
   * girado sumaba esos virajes y la vuelta que no dabas seguía pedida hasta
   * tocar, sin permiso. Ver `noLaEstaDando`.
   */
  viraElCircuito = false,
  /** Y quien mira el tráfico a cada paso, para medir lo que cuenta la torre. */
  mira?: (t: number, trafico: ReturnType<typeof crearTrafico>) => void,
): Medida {
  const aero = esc.aerodrome as Aerodrome;
  const pista = esc.runway;
  const cota = aero.elevationM ?? 0;
  const ancho = aero.runways[0]?.widthM ?? 45;
  const plan = new PlanDeVuelo(aero, pista, () => cota, avion);
  plan.reiniciar();
  const suelo = sueloDelTrafico(aero, pista, ancho);
  const separacion = separacionEnTierra(avion.wingSpan);
  const h = (pista.heading * Math.PI) / 180;
  const eje = (al: number) => ({
    x: pista.x + Math.sin(h) * al,
    z: pista.z - Math.cos(h) * al,
  });
  const umbral = -pista.length / 2 + (pista.desplazado ?? 0);
  const vAprox = avion.approachSpeed;
  const afis = contesta ? contesta === "afis" : esAfis(aero);

  let x = 0;
  let z = 0;
  let rumbo = h;
  let v = vAprox;
  let alto = 300;
  let fase = "en-vuelo";
  /** Segundos que te faltan para el umbral, volando; se para dando la vuelta. */
  let restante = Math.max(...salen, EN_EL_CIRCUITO) + 30;
  let enTierra = false;
  let dandoVuelta = false;
  let alAireHasta: number | null = null;
  let sigueLaOrden: (() => boolean) | null = null;
  let fuera = false;

  const alUmbral = (): number | null =>
    !enTierra && alAireHasta === null && restante <= (deRuta ?? finalEn ?? FINAL_DEL_PLAN)
      ? restante
      : null;
  const viene = (): boolean =>
    !enTierra && alAireHasta === null && restante <= (deRuta ?? EN_EL_CIRCUITO);
  /** Bajando por la ruta, antes de su final: lo que te falta, s. */
  const porLaRuta = (): number | null =>
    deRuta !== null &&
    !enTierra &&
    alAireHasta === null &&
    restante > deRuta &&
    restante <= deRuta + BAJANDO_POR_LA_RUTA
      ? restante
      : null;
  const posado = (): EnTierra => {
    const metros = v < 0.5 ? 0 : Math.max(15, v * 4);
    const porDondeVa = plan.porDondeVas(metros);
    for (let d = 6; d <= metros; d += 6)
      porDondeVa.push({ x: x + Math.sin(rumbo) * d, z: z - Math.cos(rumbo) * d });
    return { x, z, separacion, porDondeVa, esperandoLaPista: false, ruta: plan.rutaReservada() };
  };
  const volviendo = () => ["aterrizado", "abandonando", "a-plataforma"].includes(fase);
  const trafico = crearTrafico(pista, cota, "ala-alta", "izquierda", 1, undefined, {
    tipos: tiposDelCampo(aero.id, pista.length, sinTorre(aero)),
    quienJuega: () =>
      fuera
        ? null
        : {
            alUmbral: alUmbral(),
            /*
             * Y la torre te ve también en el circuito, como en el juego, y
             * yéndote al aire sigues en él: vuelves.
             */
            llegada: !regla
              ? undefined
              : viene()
                ? restante
                : alAireHasta !== null
                  ? VUELVE_A
                  : porLaRuta(),
            /*
             * Y por el circuito, que te pone en la fila de llegadas antes de
             * la final, como el juego: ver `QuienJuega.porElCircuito`.
             */
            porElCircuito:
              !regla || !filaDesdeElCircuito || alUmbral() !== null || porLaRuta() !== null
                ? null
                : viene()
                  ? restante
                  : alAireHasta !== null
                    ? VUELVE_A
                    : null,
            // Y por la ruta, la hora prevista que sabe quien contesta.
            deRuta: porLaRuta(),
            enLaPista: enTierra && ["aterrizado", "abandonando"].includes(fase),
            velocidad: Math.max(15, v),
            // Como el juego: a lo que cruzarás el umbral (H127).
            aproxima: vAprox,
            enTierra: enTierra ? posado() : null,
            // Como el juego: por dónde dejarás la pista, en cuanto vienes.
            saleDeLaPista:
              (regla ? viene() || alAireHasta !== null || porLaRuta() !== null : alUmbral() !== null) ||
              (enTierra && volviendo())
                ? {
                    porDonde: enTierra ? plan.rutaReservada() : [],
                    frenaEn: distanciaDeAterrizaje(avion),
                  }
                : null,
          },
    /*
     * **Lo que le da el juego, todo**: ver `ponerTrafico` en `game.ts`. Le
     * faltaban tu puesto —el de tu plan, aunque ya no estés en él, y el que
     * tienes con tus alas— y tu avión y tu raya por donde no salir de la
     * pista; y llegado a tu puesto no le daba nada, como si te hubieras ido:
     * el tráfico podía aparcar encima de ti o salir por tu raya, y el banco no
     * medía lo que pasa en el juego.
     */
    tierra: () => {
      if (!suelo) return null;
      const ruta = plan.rutaVisible();
      const raya = ruta.at(-1);
      const arranque = plan.arranque();
      const tuyo = plan.puestoQueTienes();
      const cada = (paso: number) =>
        porDelanteDe(
          ruta.map(([a, b]) => ({ x: a, z: b })),
          0,
          Infinity,
          paso,
        );
      return {
        suelo,
        alto: () => cota,
        evitar: [
          { x, z },
          ...(raya ? [{ x: raya[0], z: raya[1] }] : []),
          ...(arranque ? [{ x: arranque[0], z: arranque[1] }] : []),
        ],
        porDondeVas: cada(10),
        tuPuesto: tuyo ? { x: tuyo[0], z: tuyo[1], semiala: avion.wingSpan / 2 } : null,
        ocupados: enTierra
          ? {
              puntos: [{ x, z }, ...(raya ? [{ x: raya[0], z: raya[1] }] : []), ...cada(30)],
              radio: separacion,
            }
          : undefined,
      };
    },
  });
  const parados = (sale: boolean, soloLosQueHay = false) =>
    trafico
      .dondeParan()
      .filter((p) => p.sale === sale && (p.hay || !soloLosQueHay))
      .map((p) => [p.x, -p.z] as [number, number]);
  plan.ocupados = () => parados(false);
  plan.enCola = () => parados(true);
  plan.colaQueHay = () => parados(true, true);
  plan.tramosDeOtros = () => trafico.tramosQueTienen();
  // Sin la regla, el dibujo de antes: sin quién tapa tu salida.
  const dibujo: DibujoDelTurno = regla
    ? trafico
    : {
        anuncia: (m, c, p) => trafico.anuncia(m, c, p),
        paso: (dt, al) => trafico.paso(dt, al),
        todaviaNo: (m, c) => trafico.todaviaNo(m, c),
        enFinal: (m) => trafico.enFinal(m),
        ocupanLaPista: () => trafico.ocupanLaPista(),
        dibujado: (m) => trafico.dibujado(m),
        esperanPorTi: () => trafico.esperanPorTi(),
        delanteEnLaSalida: () => trafico.delanteEnLaSalida(),
        ultimaSalida: () => trafico.ultimaSalida(),
        quienDejaLaPistaPorSuRaya: (m) => trafico.quienDejaLaPistaPorSuRaya(m),
        quienTapaSuSalida: (m) => trafico.quienTapaSuSalida(m),
        remonta: (m) => trafico.remonta(m),
        enTuSalida: () => trafico.enTuSalida(),
      };
  const medida: Medida = {
    alLado: "",
    llego: false,
    salieron: [],
    despegaron: [],
    vueltas: 0,
    alAire: 0,
    avisos: 0,
    propuestas: 0,
    dosEnLaPista: "",
    alAireSinPistaOcupada: 0,
    contradicciones: [],
    retenidos: 0,
    permisoTardio: false,
    permisoJusto: false,
    frustradas: 0,
    toco: null,
    tocoSinPermiso: false,
    tapadaAlTocar: "",
    conTorre: regla && !afis,
    oido: [],
  };
  let t = 0;
  /** Si tienes el permiso para aterrizar ahora. */
  let autorizado = false;
  const apunta = (que: string) =>
    medida.oido.push(`${t.toFixed(0)} [${enTierra ? "suelo" : alAireHasta !== null ? "al aire" : dandoVuelta ? "vuelta" : restante.toFixed(0)}] ${que}`);
  const irseAlAire = (sigue: () => boolean) => {
    autorizado = false;
    medida.frustradas++;
    alAireHasta = t;
    sigueLaOrden = sigue;
  };
  const radio = new Frecuencia(dados(semilla), aero.id);
  const turno = new TurnoDePista({
    radio,
    boca: { retirar: () => {}, espera: () => false, esperaAlguna: () => false },
    trafico: () => dibujo,
    torre: () => true,
    privado: () => false,
    afis: () => afis,
    calleUnica: () => suelo?.unaSolaCalle() ?? false,
    alUmbral: () => (enTierra ? 0 : (alUmbral() ?? Infinity) * vAprox),
    alto: () => alto,
    enTierra: () => enTierra,
    decirAOtro: (d) => {
      apunta(`torre → ${d.de.matricula}: ${d.clave}`);
      const q = trafico.tapanTuSalida().find((x) => x.matricula === d.de.matricula);
      /*
       * Con la vuelta pedida, la torre le da la pista contando con que la das:
       * para eso es, para que salga él. Si no la das, lo que mira es la
       * decisión.
       */
      const llegada = viene() && !turno.dandoLaVuelta ? restante : null;
      if (
        d.clave === "torre.clearedTakeoff" &&
        q &&
        !trafico.ocupanLaPista().includes(d.de.matricula) &&
        llegada !== null &&
        !seVaAntes({ segundos: llegada, donde: "final", alto }, q)
      )
        medida.contradicciones.push(
          `t=${t.toFixed(1)} ${d.de.matricula}: llegas en ${llegada.toFixed(0)} s, le hace ${q.leHace.toFixed(0)} + espera ${q.espera.toFixed(0)}`,
        );
      return null;
    },
    retirarteElPermiso: () => {
      autorizado = false;
    },
    autorizarte: () => {
      autorizado = true;
      if (alto < ALTURA_DE_DECISION && !trafico.ocupanLaPista().length) medida.permisoTardio = true;
      else if (alto < ALTURA_DE_DECISION + vAprox * AL_SEGUNDO * SENDA && !trafico.ocupanLaPista().length)
        medida.permisoJusto = true;
    },
    mandarteAlAire: (_a, sigue) => {
      apunta("al aire: pista ocupada");
      irseAlAire(sigue);
    },
    mandanFrustrar: () => alAireHasta !== null,
    sabeRetener: () => true,
    tuLlegada: () =>
      viene()
        ? {
            segundos: restante,
            donde:
              deRuta === null && restante > (finalEn ?? FINAL_DEL_PLAN) ? "circuito" : "final",
            alto,
          }
        : null,
    rumbo: () => rumbo,
    darteUnaVuelta: (por) => {
      const q = trafico.tapanTuSalida().find((x) => x.matricula === por);
      apunta(`vuelta por ${por} [llegas en ${restante.toFixed(0)} s, le hace ${q?.leHace.toFixed(0)} + espera ${q?.espera.toFixed(0)}, remonta ${trafico.remonta(por).toFixed(0)} m]`);
      dandoVuelta = daLaVuelta;
    },
    acabarTuVuelta: (dada) => {
      apunta(`vuelta acabada (${dada ? "dada" : "sin dar"})`);
      dandoVuelta = false;
    },
    mandarteAlAirePorTuSalida: (_a, por, sigue) => {
      const d = trafico.porDentro().find((q) => q.matricula === por);
      const q = trafico.tapanTuSalida().find((x) => x.matricula === por);
      // Con él ya en la pista, o con otra salida para ti, no es por tu salida.
      if (q?.enLaPista || q?.teDejaOtra) medida.alAireSinPistaOcupada++;
      apunta(
        `al aire por ${por} [llegas en ${restante.toFixed(0)} s, le hace ${q?.leHace.toFixed(0)} + espera ${q?.espera.toFixed(0)}; ${d?.camino} ${d?.recorrido}/${d?.espera}/${d?.despega}, encima ${trafico.ocupanLaPista().join(",") || "nadie"}]`,
      );
      irseAlAire(sigue);
    },
    contarteTuSalida: (por) => apunta(`afis cuenta ${por}`),
    proponerteIrtePorTuSalida: (por) => {
      apunta(`propone irse por ${por}`);
      // Quien obedece se va; quien no, sigue. Decide quien vuela.
      if (obedece) irseAlAire(() => false);
    },
  });
  const oido = (dice: Transmision | null): void => {
    if (dice) apunta(`${dice.de.matricula}: ${dice.clave}`);
    if (dice?.enSuPuesto) enSuPuesto.add(dice.de.matricula);
    else if (dice) enSuPuesto.delete(dice.de.matricula);
  };
  const enSuPuesto = new Set<string>();

  const estado = () =>
    ({
      position: { x, y: cota + alto, z },
      velocity: { x: Math.sin(rumbo) * v, y: 0, z: -Math.cos(rumbo) * v },
      heading: rumbo,
      airspeed: v,
      groundSpeed: v,
      verticalSpeed: 0,
      yawRate: 0,
      onGround: enTierra,
      onRunway: (() => {
        const e = enEjesDePista(x, z, pista.x, pista.z, pista.heading);
        return (
          enTierra && Math.abs(e.across) < pista.width / 2 && Math.abs(e.along) < pista.length / 2
        );
      })(),
    }) as never;

  const pendientes = [...salen].sort((a, b) => b - a);
  let faseAntes = "";
  const quietoDesde = new Map<string, { x: number; z: number; t: number }>();
  let al = 0;
  let frenando = true;
  let enPuestoDesde: number | null = null;
  let tapadaMirada = false;
  /** Lo del primer paso en el suelo, para `tapadaAlTocar`. */
  let alTocar: { donde: ReturnType<typeof trafico.quienes>; tapan: string[] } | null = null;
  for (t = 0; t < 2400; t += PASO) {
    mira?.(t, trafico);
    // Los que salen, a su hora: `salen` segundos antes de tu toma prevista.
    while (pendientes.length && restante <= pendientes[0]! && !enTierra) {
      pendientes.shift();
      const m = radio.sacarARodar();
      if (m && !medida.salieron.includes(m)) {
        medida.salieron.push(m);
        apunta(`sale a rodar ${m}`);
      }
    }
    for (const q of trafico.quienes())
      if (medida.salieron.includes(q.matricula) && q.y - cota > 20 && !q.llegando)
        if (!medida.despegaron.includes(q.matricula)) {
          medida.despegaron.push(q.matricula);
          apunta(`despega ${q.matricula}`);
        }
    const encima = trafico.ocupanLaPista();
    if (encima.length > 1 && !medida.dosEnLaPista)
      medida.dosEnLaPista = `${encima.join(" y ")} a la vez, t=${t.toFixed(0)}`;
    if (fuera) {
      oido(turno.oir(PASO, { fase: "apagado", deDia: true, instructorHablando: false }));
      if (medida.salieron.every((m) => medida.despegaron.includes(m))) break;
      if (t - (enPuestoDesde ?? t) > 900) break;
      continue;
    }
    if (!enTierra) {
      if (alAireHasta !== null) {
        // Al aire: se sube, y se vuelve por el circuito cuando se levanta la orden.
        alto = Math.min(300, alto + 4 * PASO);
        const sigue = sigueLaOrden as (() => boolean) | null;
        if (t - alAireHasta > 30 && !sigue?.()) {
          alAireHasta = null;
          sigueLaOrden = null;
          restante = VUELVE_A;
        }
      } else if (dandoVuelta) {
        // Dando la vuelta: tres grados por segundo, sin acercarse.
        rumbo += ((3 * Math.PI) / 180) * PASO;
      } else {
        restante -= PASO;
        // El viento en cola va al revés de la pista y la base, de través.
        rumbo = !viraElCircuito
          ? h
          : restante > FINAL_DE_LA_TORRE + EN_LA_BASE
            ? h + Math.PI
            : restante > FINAL_DE_LA_TORRE
              ? h + Math.PI / 2
              : h;
      }
      const d = vAprox * Math.max(0, restante);
      const p = eje(umbral - d);
      x = p.x;
      z = p.z;
      if (alAireHasta === null) alto = Math.min(300, Math.max(2, d * SENDA));
      if (restante <= 0 && alAireHasta === null) {
        enTierra = true;
        alto = 0;
        v = vAprox;
        rumbo = h;
        medida.toco = t;
        medida.tocoSinPermiso = !autorizado;
        apunta(autorizado ? "tocas" : "tocas sin permiso");
      }
    } else if (frenando) {
      const q = eje(umbral + Math.min(300, pista.length * 0.15) + al);
      x = q.x;
      z = q.z;
      rumbo = h;
      al += v * PASO;
      v = Math.max(6, v - 2.5 * PASO);
      if (fase === "abandonando" || v <= 6) frenando = false;
    }
    const vista = plan.paso(estado(), alto, true, PASO);
    const au = alUmbral();
    fase = !enTierra
      ? au !== null && au <= (deRuta ?? finalEn ?? FINAL_DE_LA_TORRE)
        ? "final"
        : "en-vuelo"
      : vista.fase;
    /*
     * **Y al tocar, quién tapa tu salida**: dónde está cada uno en el primer
     * paso en el suelo, antes de que nadie se aparte, y la raya con la que
     * empiezas a dejar la pista. La del primer paso es la de la salida
     * prevista, y al frenar el plan la rehace por la que de verdad tomas (H145).
     * Con la salida prevista contaba también al que se retiene en su doble raya
     * mientras la dejas por otra (`teDejaOtra`).
     */
    if (enTierra && !alTocar && plan.rutaReservada().length > 1)
      alTocar = {
        donde: trafico.quienes(),
        tapan: trafico
          .tapanTuSalida()
          .filter((q) => !q.enLaPista)
          .map((q) => q.matricula),
      };
    if (alTocar && !frenando && !tapadaMirada && plan.rutaReservada().length > 1) {
      tapadaMirada = true;
      /*
       * Fuera de la pista: la carrera de la toma pasa junto a los que esperan
       * bien en su doble raya, al lado de ella, y eso no es tapar la salida.
       */
      const fueraDeLaPista = (q: { x: number; z: number }) => {
        const e = enEjesDePista(q.x, q.z, pista.x, pista.z, pista.heading);
        return Math.abs(e.across) > pista.width / 2 || Math.abs(e.along) > pista.length / 2;
      };
      const raya = plan.rutaReservada();
      const { donde } = alTocar;
      // Los de la salida prevista y los de la que tomas, por si son otra.
      const ahora = trafico
        .tapanTuSalida()
        .filter((q) => !q.enLaPista)
        .map((q) => q.matricula);
      medida.tapadaAlTocar = [...new Set([...alTocar.tapan, ...ahora])]
        .filter((m) => {
          const p = donde.find((d) => d.matricula === m);
          if (!p || p.enLaPista) return false;
          const junto = avion.wingSpan / 2 + TIPOS[p.tipo].envergadura / 2 + MARGEN_ENTRE_ALAS;
          return aLaRaya(p, raya, fueraDeLaPista) < junto;
        })
        .join(", ");
    }
    if (PISTA_TUYA.has(fase) && !PISTA_TUYA.has(faseAntes)) turno.alSerTuya(fase);
    if (fase === "final" && faseAntes !== "final") turno.pedirAterrizaje();
    faseAntes = fase;
    turno.paso(fase);
    oido(turno.oir(PASO, { fase, deDia: true, instructorHablando: false }));
    if (vista.fase === "en-puesto" || vista.fase === "apagado") {
      medida.llego = true;
      enPuestoDesde ??= t;
      fuera = true;
      apunta("en tu puesto");
      continue;
    }
    // Lo parado de los del tráfico en el suelo, y si pasas a su lado.
    for (const q of trafico.quienes()) {
      if (q.y - cota > 5 || q.enLaPista || enSuPuesto.has(q.matricula)) {
        quietoDesde.delete(q.matricula);
        continue;
      }
      const antesQ = quietoDesde.get(q.matricula);
      if (!antesQ || Math.hypot(q.x - antesQ.x, q.z - antesQ.z) > 0.3)
        quietoDesde.set(q.matricula, { x: q.x, z: q.z, t });
      const quieto = t - (quietoDesde.get(q.matricula)?.t ?? t);
      const d = Math.hypot(q.x - x, q.z - z);
      /*
       * **A tu lado es con las alas a menos del margen**: tu semiala, la suya
       * y lo que se dejan entre puntas dos que se cruzan en una calle. Era
       * media separación de tierra —que ya lleva tu semiala, la del reactor y
       * el margen— más su semiala y otro margen, o el sesenta por ciento de la
       * separación del reactor con el JAZ 120, lo que fuera más: un listón que
       * no era de nadie y contaba como tapón a un reactor que esperaba su turno
       * con trece metros entre puntas de ala (ADR 0029, «Arreglado»).
       */
      const junto = avion.wingSpan / 2 + TIPOS[q.tipo].envergadura / 2 + MARGEN_ENTRE_ALAS;
      if (
        enTierra &&
        volviendo() &&
        v > 0.5 &&
        quieto > PARADO &&
        d < junto &&
        !medida.alLado
      )
        medida.alLado = `${q.matricula} (${q.tipo}) parado ${quieto.toFixed(0)} s a ${d.toFixed(1)} m de ti en «${fase}», t=${t.toFixed(0)} s`;
    }
    if (!enTierra || frenando) continue;
    // El piloto en tierra: hace lo que pide la raya, y parado si pide parar.
    const quiere = vista.velocidadSugerida < 0.05 ? 0 : vista.velocidadSugerida;
    v = v > quiere ? Math.max(quiere, v - 2 * PASO) : Math.min(quiere, v + 1 * PASO);
    const ruta = plan.rutaVisible();
    if (ruta.length < 2) continue;
    const meta = plan.avanceEnLaRuta + v * PASO;
    let anda = 0;
    for (let i = 0; i < ruta.length - 1; i++) {
      const a = ruta[i]!;
      const b = ruta[i + 1]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (anda + l >= meta || i === ruta.length - 2) {
        const u = l > 0 ? Math.max(0, Math.min(1, (meta - anda) / l)) : 0;
        x = a[0] + (b[0] - a[0]) * u;
        z = a[1] + (b[1] - a[1]) * u;
        if (l > 0.01) rumbo = Math.atan2(b[0] - a[0], -(b[1] - a[1]));
        break;
      }
      anda += l;
    }
  }
  Object.assign(medida, turno.porTuSalida);
  trafico.dispose();
  return medida;
}

/** Cuándo salen los dos, s antes de tu toma: antes de que la torre te vea. */
const SALEN: readonly (readonly number[])[] = [
  [600, 560],
  [500, 470],
  [420, 400],
  [360, 330],
];

/**
 * **Y en El Hierro, también a los 560 y 530 s.** El caso de estas pruebas es
 * un tercero —una llegada del tráfico— que aterriza delante de ti mientras el
 * que sale espera en tu salida. Desde que la media vuelta del que aterriza va
 * a su paso de verdad (H41), con las cuatro horas de `SALEN` ese tercero ya
 * no coincide con nadie en tu salida. Buscado con torre en 192 tiradas —las
 * dos cabeceras, el JAZ 20 y el JAZ 90, doce parejas de los 700 a los 120 s y
 * las semillas 1 a 4—, solo sale con los dos saliendo a los 560 y 530 s, y
 * ahí sale en los tres juegos: con torre, la vuelta; sin darla, la vuelta y
 * el aire; con un AFIS, el aviso y la propuesta (H41d).
 */
const SALEN_EN_EL_HIERRO: readonly (readonly number[])[] = [...SALEN, [560, 530]];

/**
 * **Y en El Hierro, con las semillas 1 a 4** (H135). Con la semilla 3, la de
 * hasta ahora, el que salía rodaba hacia tu salida cuando el tercero ya había
 * girado a su base sin permiso todavía: no era el caso, era dejarle rodar
 * sin mirar a quien iba a aterrizar delante. Con eso arreglado, el de verdad
 * —el que sale ya rueda cuando el tercero gira a su base— sale en la 4: por
 * la 152 con el JAZ 20, EC-IJP rueda a los 305 s y EC-GQO gira a su base a
 * los 308. Buscado con el arreglo en las mesas de H125 a H134 (las cinco
 * parejas de aquí con las semillas 1 a 21, y 29 parejas con las 1 a 3), es la
 * única tirada con un tercero que aterriza delante.
 */
const SEMILLAS_EN_EL_HIERRO: readonly number[] = [1, 2, 3, 4];

/** Lo más cerca que pasa una raya de un punto, m, por los tramos con los dos extremos en `vale`. */
function aLaRaya(
  p: { x: number; z: number },
  raya: readonly { x: number; z: number }[],
  vale: (q: { x: number; z: number }) => boolean = () => true,
): number {
  let menos = Infinity;
  for (let i = 0; i + 1 < raya.length; i++) {
    const a = raya[i]!;
    const b = raya[i + 1]!;
    if (!vale(a) || !vale(b)) continue;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2)) : 0;
    menos = Math.min(menos, Math.hypot(p.x - (a.x + dx * u), p.z - (a.z + dz * u)));
  }
  return menos;
}

/** Lo que falla de una medida, o nada. */
function loQueFalla(m: Medida): string[] {
  const mal: string[] = [];
  if (m.alLado) mal.push(m.alLado);
  /*
   * **Y con torre, la salida tapada al tocar** (H138). Lo cazaba `alLado`:
   * pasabas junto al que esperaba en tu salida. Desde que se aparta para que
   * dejes la pista ya no pasas a su lado, y sin esto una torre que te dejaba la
   * salida tapada daba la tirada por buena. Con un AFIS no: si sigues, sigues.
   */
  if (m.conTorre && m.tapadaAlTocar) mal.push(`al tocar tapa tu salida ${m.tapadaAlTocar}`);
  if (!m.llego) mal.push("no llegaste a tu puesto");
  const quedan = m.salieron.filter((s) => !m.despegaron.includes(s));
  if (quedan.length) mal.push(`no salieron ${quedan.join(", ")}`);
  if (m.dosEnLaPista) mal.push(`dos en la pista: ${m.dosEnLaPista}`);
  return mal;
}

describe("con torre: te retrasa o te manda al aire, y el que sale sale", () => {
  it("El Hierro, el caso medido: sin la regla sale el fallo", () => {
    const esc = cabeceras(SCENARIOS.find((e) => e.id === "el-hierro")!).find(
      (e) => Math.round(e.runway.heading) === 152,
    )!;
    const avion = AIRCRAFT.find((a) => a.id === "jaz-20")!;
    const m = llegarConDosQueSalen(esc, avion, [600, 560], 1, false);
    /*
     * Hasta H138 lo que se veía era pasar al lado de EC-FCB, parado en su doble
     * raya en tu salida. Ahora se aparta al tocar tú, y lo que se ve es que al
     * tocar sigue ahí.
     */
    expect(m.tapadaAlTocar, m.oido.join("\n")).toBe("EC-FCB");
  }, 120_000);

  /*
   * **Y la salida tapada se mira en la raya por la que dejas la pista** (H145).
   * Se miraba en la del primer paso en el suelo, que va por la salida prevista
   * y que el plan rehace al frenar: por la 332 con el JAZ 90, los dos saliendo
   * a los 140 y 110 s de tu toma y semilla 2, EC-MLA esperaba a 32 m de ella,
   * y la raya con la que dejas la pista pasa a 180 m de él. La tirada salía
   * como fallo sin que nadie te tapara nada.
   */
  it("El Hierro: no tapa tu salida el que espera junto a la raya prevista y lejos de la que tomas", () => {
    const esc = cabeceras(SCENARIOS.find((e) => e.id === "el-hierro")!).find(
      (e) => Math.round(e.runway.heading) === 332,
    )!;
    const avion = AIRCRAFT.find((a) => a.id === "jaz-90")!;
    const m = llegarConDosQueSalen(esc, avion, [140, 110], 2, true, false, undefined, true, null, null, false);
    expect(m.tapadaAlTocar, m.oido.join("\n")).toBe("");
    expect(loQueFalla(m), m.oido.join("\n")).toEqual([]);
  }, 120_000);

  /*
   * **El tercero que ocupa la pista**, en estas tres y en la de un AFIS: una
   * llegada del tráfico que aterriza delante de ti mientras el que sale espera
   * en tu salida. Desde que entras en la fila en el circuito, en El Hierro ese
   * tercero ya no se te mete delante —ver `permiso-a-tiempo.test.ts`—, y con
   * él se iba el caso que se mira aquí: sin vueltas, sin idas al aire y sin
   * avisos que contar. Sigue pasando con uno que ya había girado a su base
   * cuando llegaste al circuito, y eso es lo que se vuela aquí: sin entrar en
   * la fila desde el circuito (`filaDesdeElCircuito`).
   */
  for (const id of ["el-hierro", "encarnacion"])
    it(`${id}: nadie parado en tu calle, llegas, salen, y lo que se pide es real`, () => {
      const mal: string[] = [];
      let pedido = 0;
      for (const esc of cabeceras(SCENARIOS.find((e) => e.id === id)!))
        for (const avion of [AIRCRAFT[0]!, elMasGrande(esc)])
          for (const salen of id === "el-hierro" ? SALEN_EN_EL_HIERRO : SALEN)
            for (const semilla of id === "el-hierro" ? SEMILLAS_EN_EL_HIERRO : [1, 2, 3]) {
              const m = llegarConDosQueSalen(esc, avion, salen, semilla, true, false, undefined, true, null, null, false);
              const donde = `${id} ${Math.round(esc.runway.heading)}° ${avion.id}, salen ${salen.join("/")} s antes, semilla ${semilla}`;
              for (const f of loQueFalla(m)) mal.push(`${donde}: ${f}`);
              if (m.avisos || m.propuestas) mal.push(`${donde}: una torre no avisa como un AFIS`);
              if (m.alAireSinPistaOcupada) mal.push(`${donde}: al aire por tu salida sin que la tapara`);
              if (m.contradicciones.length) mal.push(`${donde}: ${m.contradicciones.join("; ")}`);
              if (m.vueltas > 2 * 2) mal.push(`${donde}: ${m.vueltas} vueltas`);
              pedido += m.vueltas + m.alAire;
            }
      expect(mal).toEqual([]);
      // Y se pidió algo alguna vez: si no, esta prueba no está mirando el caso.
      expect(pedido).toBeGreaterThan(0);
    }, 1_200_000);

  /*
   * **Y al que va hacia tu salida, «hold position» mientras aterriza el que ya
   * ha girado a su base** (H135). Dejarle rodar miraba al que tenía el permiso
   * de aterrizar, no al que iba por su base sin él todavía: por la 332 con los
   * dos saliendo a los 560 y 530 s, semilla 3, a EC-EJH se le dejaba rodar a
   * los 326 s con EC-GOW en su base, a los 341 se le daba el aterrizaje a
   * EC-GOW, y EC-EJH, ya en su doble raya, no se iba antes que tú: la vuelta
   * por él. Lo mismo por la 152. Una torre le tiene en su puesto («hold
   * position, landing traffic») hasta que puede irse antes que tú. Y las de
   * H125, por la 152 con 620/590 y semilla 1 (EC-FCB y EC-ZWI) y por la 332
   * con 520/490 y semilla 3 (EC-EJH y EC-GOW), que solo tapaban los once
   * segundos de más de entrar y alinearse.
   */
  it("El Hierro: al que va a tu salida se le tiene en su puesto mientras aterriza el que ya ha girado a su base, y a ti no te piden la vuelta por él", () => {
    const mal: string[] = [];
    // Por la 332 con el JAZ 90, a EC-EJH le da tiempo a irse antes que tú, y se le deja rodar.
    const tiradas: [number, number[], number, string, string, boolean][] = [
      [332, [560, 530], 3, "EC-EJH", "EC-GOW", false],
      [152, [560, 530], 3, "EC-EJH", "EC-GOW", true],
      [152, [620, 590], 1, "EC-FCB", "EC-ZWI", true],
      [332, [520, 490], 3, "EC-EJH", "EC-GOW", false],
    ];
    for (const esc of cabeceras(SCENARIOS.find((e) => e.id === "el-hierro")!))
      for (const [rumbo, salen, semilla, quien, otro, conElGrande] of tiradas) {
        if (rumbo !== Math.round(esc.runway.heading)) continue;
        for (const avion of conElGrande ? [AIRCRAFT[0]!, elMasGrande(esc)] : [AIRCRAFT[0]!]) {
          const m = llegarConDosQueSalen(esc, avion, salen, semilla, true, false, undefined, true, null, null, false);
          const tirada = `El Hierro ${rumbo}° ${avion.id}, salen ${salen.join("/")} s antes, semilla ${semilla}`;
          if (m.vueltas || m.alAire || m.frustradas)
            mal.push(`${tirada}: ${m.vueltas} vueltas, ${m.alAire} al aire, ${m.frustradas} frustradas\n${m.oido.join("\n")}`);
          if (m.permisoTardio) mal.push(`${tirada}: el permiso por debajo de la decisión`);
          if (m.tocoSinPermiso) mal.push(`${tirada}: tocaste sin permiso`);
          for (const f of loQueFalla(m)) mal.push(`${tirada}: ${f}`);
          // En su puesto antes de que el otro tenga el permiso, y sin rodar hasta que el otro deja la pista.
          const dicho = (que: string): number => m.oido.findIndex((l) => l.endsWith(que));
          const retenido = dicho(`${quien}: torre.holdPosition`);
          const permiso = dicho(`${otro}: torre.clearedLand`);
          const libre = dicho(`${otro}: otro.pistaLibre`);
          const rueda = dicho(`${quien}: torre.holdShort`);
          if (retenido < 0 || permiso < 0 || retenido > permiso)
            mal.push(`${tirada}: a ${quien} no se le tuvo en su puesto antes de dar el aterrizaje a ${otro}`);
          if (rueda >= 0 && (libre < 0 || rueda < libre))
            mal.push(`${tirada}: ${quien} rodó hacia su doble raya antes de que ${otro} dejara la pista`);
        }
      }
    expect(mal).toEqual([]);
  }, 1_200_000);

  /*
   * **Y rodar hasta su doble raya y esperar a que la pista quede libre van a
   * la vez** (H136). Se sumaban: por la 332 con los dos saliendo a los 580 y
   * 550 s, semilla 3, a EC-EJH se le contaban 75 s de rodar, 146,2 de esperar a
   * EC-GOW, que está en su base, y 153,6 de la raya a irse, 374,8 con 299,8 para
   * tu umbral, y se le tenía en su puesto hasta que tocabas. Dejado rodar, está
   * en su raya a los 15,8 s, tiene la salida al dejar EC-GOW la pista, a los
   * 145,2, y la deja él a los 258: 41,8 s antes de que toques. Y lo mismo detrás
   * de otro que sale: a los 280 y 250 s, a EC-OTR se le contaban 75 de rodar,
   * 110,4 de esperar a que EC-WQK acabe de remontar y despegar, y 153,6, 339 con
   * 278,8 para tu umbral; dejado rodar, deja la pista 56,2 s antes de que toques.
   */
  it("El Hierro: al que va a tu salida se le deja rodar si se va antes que tú, contando a la vez lo que rueda y lo que espera a que la pista quede libre", () => {
    const esc = cabeceras(SCENARIOS.find((e) => e.id === "el-hierro")!).find(
      (e) => Math.round(e.runway.heading) === 332,
    )!;
    const mal: string[] = [];
    const tiradas: [number[], number, string][] = [
      [[580, 550], 3, "EC-EJH"],
      [[280, 250], 3, "EC-OTR"],
    ];
    for (const [salen, semilla, quien] of tiradas) {
      // Cuándo entra en la pista el que sale y cuándo la deja.
      let entra: number | null = null;
      let deja: number | null = null;
      const mira = (t: number, trafico: ReturnType<typeof crearTrafico>): void => {
        const q = trafico.quienes().find((x) => x.matricula === quien);
        if (!q) return;
        if (entra === null && q.enLaPista) entra = t;
        else if (entra !== null && deja === null && !q.enLaPista) deja = t;
      };
      const m = llegarConDosQueSalen(esc, AIRCRAFT[0]!, salen, semilla, true, false, undefined, true, null, null, false, false, mira);
      const tirada = `El Hierro 332°, salen ${salen.join("/")} s antes, semilla ${semilla}`;
      if (m.vueltas || m.alAire || m.frustradas)
        mal.push(`${tirada}: ${m.vueltas} vueltas, ${m.alAire} al aire, ${m.frustradas} frustradas`);
      if (m.permisoTardio) mal.push(`${tirada}: el permiso por debajo de la decisión`);
      if (m.tocoSinPermiso) mal.push(`${tirada}: tocaste sin permiso`);
      for (const f of loQueFalla(m)) mal.push(`${tirada}: ${f}`);
      // Deja la pista antes de que toques, y sin que se le tenga en su puesto.
      if (deja === null || m.toco === null || deja >= m.toco)
        mal.push(`${tirada}: ${quien} no dejó la pista antes de que tocaras (la deja a los ${deja}, tocas a los ${m.toco})\n${m.oido.join("\n")}`);
      if (m.oido.some((l) => l.endsWith(`${quien}: torre.holdPosition`)))
        mal.push(`${tirada}: a ${quien} se le tuvo en su puesto`);
    }
    expect(mal).toEqual([]);
  }, 1_200_000);
});

describe("y si no das la vuelta", () => {
  it("El Hierro: te vas al aire —por tu salida o con la pista ocupada— o te llega el permiso tarde, y nunca dos en la pista ni se toca sin permiso, tampoco virando el circuito", () => {
    const mal: string[] = [];
    let frustradas = 0;
    let tardios = 0;
    let vueltas = 0;
    for (const vira of [false, true])
      for (const esc of cabeceras(SCENARIOS.find((e) => e.id === "el-hierro")!))
        for (const salen of SALEN_EN_EL_HIERRO)
          for (const semilla of SEMILLAS_EN_EL_HIERRO) {
            const m = llegarConDosQueSalen(esc, AIRCRAFT[0]!, salen, semilla, true, false, undefined, false, null, null, false, vira);
            const donde = `El Hierro ${Math.round(esc.runway.heading)}°${vira ? " virando el circuito" : ""}, salen ${salen.join("/")} s antes, semilla ${semilla}`;
            for (const f of loQueFalla(m)) mal.push(`${donde}: ${f}`);
            /*
             * **Y nunca se toca sin permiso**: virando a la base y a la final, lo
             * girado pasaba del cuarto de vuelta y la vuelta que no se daba
             * seguía pedida hasta tocar, sin permiso ni orden de irse (2 de 2).
             */
            if (m.tocoSinPermiso) mal.push(`${donde}: tocaste sin permiso\n${m.oido.join("\n")}`);
            frustradas += m.frustradas;
            tardios += m.permisoTardio ? 1 : 0;
            vueltas += m.vueltas;
            /*
             * Quien no da la vuelta y sigue, o se va al aire o aterriza con el
             * de su salida retenido en su doble raya —quien está en final va
             * primero, Doc 4444, 7.8— y deja la pista por otra salida, sin
             * pasar a su lado: eso ya lo mira `loQueFalla`. O sigue con él
             * corriendo, él se va antes de que llegue al umbral y el permiso le
             * llega por debajo (H96).
             */
            if (m.vueltas && !m.frustradas && !m.retenidos && !m.permisoTardio)
              mal.push(`${donde}: sin vuelta, sin irse al aire, sin retener a nadie y sin permiso tardío`);
            if (m.alAireSinPistaOcupada) mal.push(`${donde}: al aire por tu salida sin que la tapara`);
            if (m.contradicciones.length) mal.push(`${donde}: ${m.contradicciones.join("; ")}`);
          }
    expect(mal).toEqual([]);
    // Se pidió la vuelta, no se dio, y la torre te mandó al aire o te dio el permiso tarde.
    expect(vueltas).toBeGreaterThan(0);
    expect(frustradas + tardios).toBeGreaterThan(0);
  }, 1_200_000);

  /*
   * **Con más semillas, la vuelta que se pide hace falta** (H125). De la 9 en
   * adelante, con los dos saliendo a los 420 y 400 s o a los 360 y 330, el de
   * tu salida remonta la pista detrás de otro que la remonta y corre. La torre
   * le contaba al de delante, ya en la pista, lo de salir desde su doble raya
   * —entrar y alinearse otra vez y la carrera entera, aunque fuera volando
   * sobre el asfalto—, y al de tu salida veinte segundos de entrar encima de
   * un remonte que ya acaba alineado: pedía la vuelta por un segundo de una
   * cuenta que se pasaba de 60 a 90, y sin darla no pasaba nada (17 de 52
   * tiradas). Contado como es, se pide solo cuando sin ella el permiso llega
   * tarde: el de tu salida deja la pista a menos de lo que vuelas de la
   * decisión al umbral (`deLaDecisionAlUmbral`, H127; eran treinta segundos).
   */
  it("El Hierro, con más semillas: la vuelta que se pide hace falta, y la que hace falta se pide", () => {
    const sinNada: string[] = [];
    let hacenFalta = 0;
    for (const esc of cabeceras(SCENARIOS.find((e) => e.id === "el-hierro")!))
      for (const salen of [
        [420, 400],
        [360, 330],
      ])
        for (let semilla = 9; semilla <= 21; semilla++) {
          const m = llegarConDosQueSalen(esc, AIRCRAFT[0]!, salen, semilla, true, false, undefined, false, null, null, false);
          const donde = `El Hierro ${Math.round(esc.runway.heading)}°, salen ${salen.join("/")} s antes, semilla ${semilla}`;
          if (!m.vueltas) continue;
          if (m.frustradas || m.retenidos || m.permisoTardio) hacenFalta++;
          // Ni la que evita un permiso por los pelos (H127): ver `Medida.permisoJusto`.
          else if (!m.permisoJusto)
            sinNada.push(`${donde}: sin vuelta, sin irse al aire, sin retener a nadie y sin permiso tardío`);
        }
    expect(sinNada).toEqual([]);
    expect(hacenFalta).toBeGreaterThan(0);
  }, 1_200_000);

  /*
   * **Y con el reactor, lo que vuela él** (H127). Las mismas tiradas con el más
   * grande que cabe, el JAZ 90: por la 152 con los dos saliendo a los 360 y 330
   * s, semillas 10, 13, 16 y 19, el de tu salida deja la pista de 23 a 30 s
   * antes de tu umbral. Al JAZ 20, que llega a la decisión a 34,7 s del umbral,
   * el permiso le llega tarde, y la vuelta hace falta; al JAZ 90, a 18,9, le
   * llega a tiempo, y con los treinta segundos de margen para todos se le
   * pedía igual: cuatro vueltas que sin darlas no llevaban a nada. Con el
   * margen de cada uno, la misma salida pide la vuelta a uno y no al otro, y
   * a ninguno de los dos le falta la que hace falta.
   *
   * Y una nueva al JAZ 20, la semilla 20: el de tu salida deja la pista 35,2 s
   * antes de tu umbral, medio segundo por encima de tu decisión, y la torre,
   * que cuenta al segundo, la pide. Sin darla, el permiso llega a 60,9 m: por
   * los pelos, y eso no es una vuelta de más (`Medida.permisoJusto`).
   */
  it("El Hierro, con los dos aviones: la vuelta se cuenta con lo que vuela cada uno de la decisión al umbral", () => {
    const mal: string[] = [];
    /** Las tiradas en que la vuelta le hace falta al JAZ 20, y lo que le pasa al grande en ellas. */
    const alPequeno = new Set<string>();
    let alGrandeNo = 0;
    for (const esc of cabeceras(SCENARIOS.find((e) => e.id === "el-hierro")!))
      for (const avion of [AIRCRAFT[0]!, elMasGrande(esc)])
        for (const salen of [
          [420, 400],
          [360, 330],
        ])
          for (let semilla = 9; semilla <= 21; semilla++) {
            const m = llegarConDosQueSalen(esc, avion, salen, semilla, true, false, undefined, false, null, null, false);
            const tirada = `El Hierro ${Math.round(esc.runway.heading)}°, salen ${salen.join("/")} s antes, semilla ${semilla}`;
            const pasa = m.frustradas > 0 || m.retenidos > 0 || m.permisoTardio;
            if (m.vueltas && !pasa && !m.permisoJusto)
              mal.push(`${tirada}, ${avion.id}: sin vuelta, sin irse al aire, sin retener a nadie y sin permiso tardío`);
            if (!m.vueltas && pasa) mal.push(`${tirada}, ${avion.id}: hacía falta la vuelta y no se pidió`);
            if (avion === AIRCRAFT[0] && m.vueltas && pasa) alPequeno.add(tirada);
            else if (avion !== AIRCRAFT[0] && alPequeno.has(tirada) && !m.vueltas && !pasa) alGrandeNo++;
          }
    expect(mal).toEqual([]);
    // La misma salida: al pequeño le hace falta la vuelta, al grande no.
    expect(alPequeno.size).toBeGreaterThan(0);
    expect(alGrandeNo).toBeGreaterThan(0);
  }, 1_200_000);

  /*
   * **La espera al que aterriza delante, contada como es** (H128). La torre
   * contaba al que aterriza con permiso de la toma a dejar la pista a catorce
   * metros por segundo, el doble del paso de calle. Pero toca a lo que trae y
   * frena hasta la boca de su salida: volando, la cuenta le daba cinco segundos
   * de más; ya en la pista, frenando y saliendo despacio, hasta dieciocho de
   * menos. El caso es el de estas pruebas —por la 152, los dos saliendo a los
   * 560 y 530 s, semilla 4—: EC-GQO aterriza delante mientras el de tu salida
   * espera en su doble raya. Cada segundo, con él solo en la cuenta, lo que
   * espera el de tu salida tiene que ser lo que tarda EC-GQO en dejar la pista.
   * Con un segundo de holgura: la cuenta va a tramos de cinco metros, y el
   * banco, a pasos de 0,2 s.
   *
   * Era por la 332 con la semilla 3, con EC-GOW. Ahí el de tu salida rodaba con
   * EC-GOW ya en su base, y desde H135 se le tiene en su puesto: la prueba se
   * quedaba sin una muestra. Lo que mide es la cuenta de lo que tarda en dejar
   * la pista el que aterriza, y le vale cualquier tirada en que uno aterrice
   * con el de tu salida esperando.
   */
  it("El Hierro: la espera al que aterriza delante es lo que tarda de verdad en dejar la pista, volando y rodando", () => {
    const esc = cabeceras(SCENARIOS.find((e) => e.id === "el-hierro")!).find(
      (e) => Math.round(e.runway.heading) === 152,
    )!;
    const muestras: { t: number; quien: string; espera: number; rodando: boolean }[] = [];
    const deja = new Map<string, number>();
    const mira = (t: number, trafico: ReturnType<typeof crearTrafico>): void => {
      const dentro = trafico.porDentro();
      for (const d of dentro)
        if (d.camino === "llegada" && d.fuera !== null && d.recorrido >= d.fuera - 0.5 && !deja.has(d.matricula))
          deja.set(d.matricula, t);
      if (Math.abs(t - Math.round(t)) > PASO / 2) return;
      // Uno solo aterrizando con permiso, y nadie más encima de la pista: la espera es la suya.
      const aterrizan = dentro.filter(
        (d) =>
          d.camino === "llegada" &&
          d.fuera !== null &&
          d.recorrido < d.fuera - 0.5 &&
          (d.conPermiso || d.recorrido >= (d.toca ?? Infinity)),
      );
      const el = aterrizan[0];
      if (aterrizan.length !== 1 || !el || trafico.ocupanLaPista().some((m) => m !== el.matricula)) return;
      for (const q of trafico.tapanTuSalida())
        if (q.espera > 0)
          muestras.push({ t, quien: el.matricula, espera: q.espera, rodando: el.recorrido >= (el.toca ?? Infinity) });
    };
    llegarConDosQueSalen(esc, AIRCRAFT[0]!, [560, 530], 4, true, false, undefined, false, null, null, false, false, mira);
    const mal = muestras.flatMap(({ t, quien, espera }) => {
      const real = (deja.get(quien) ?? Infinity) - t;
      return Math.abs(espera - real) > 1
        ? [`a los ${t.toFixed(0)} s, ${quien}: contados ${espera.toFixed(1)}, deja la pista en ${real.toFixed(1)}`]
        : [];
    });
    expect(mal).toEqual([]);
    // Y se ha mirado volando y rodando.
    expect(muestras.filter((x) => !x.rodando).length).toBeGreaterThan(20);
    expect(muestras.filter((x) => x.rodando).length).toBeGreaterThan(20);
  }, 1_200_000);

  /*
   * **Y con el margen de cada uno, ninguna vuelta por esa cuenta** (H128). Con
   * lo que vuela el JAZ 20 de la decisión al umbral (H127) y la espera al que
   * aterriza delante a catorce metros por segundo, la torre pedía vueltas que
   * sin darlas no llevaban a nada: por la 152 con los dos saliendo a los 580 y
   * 550 s, semilla 3, y a los 660 y 630, semilla 1; por la 332, a los 680 y
   * 650, semilla 1. En las tres, uno del tráfico aterriza delante mientras el
   * de tu salida espera en su doble raya, y la cuenta le daba de cinco a siete
   * segundos de más.
   */
  it("El Hierro, con uno que aterriza delante: la vuelta no se pide por lo que no tarda en dejar la pista", () => {
    const mal: string[] = [];
    const tiradas: Record<number, [number[], number][]> = {
      152: [
        [[580, 550], 3],
        [[660, 630], 1],
      ],
      332: [[[680, 650], 1]],
    };
    for (const esc of cabeceras(SCENARIOS.find((e) => e.id === "el-hierro")!)) {
      const rumbo = Math.round(esc.runway.heading);
      for (const [salen, semilla] of tiradas[rumbo] ?? []) {
        const m = llegarConDosQueSalen(esc, AIRCRAFT[0]!, salen, semilla, true, false, undefined, false, null, null, false);
        const tirada = `El Hierro ${rumbo}°, salen ${salen.join("/")} s antes, semilla ${semilla}`;
        const pasa = m.frustradas > 0 || m.retenidos > 0 || m.permisoTardio;
        if (m.vueltas && !pasa && !m.permisoJusto)
          mal.push(`${tirada}: sin vuelta, sin irse al aire, sin retener a nadie y sin permiso tardío`);
        if (!m.vueltas && pasa) mal.push(`${tirada}: hacía falta la vuelta y no se pidió`);
      }
    }
    expect(mal).toEqual([]);
  }, 1_200_000);

  /*
   * **Y quien gira a su base con la torre viéndote llegar, delante de ti solo si
   * deja la pista antes de tu decisión** (H134). En estas pruebas entras en la
   * fila de llegadas a los 180 s del umbral, pero la torre te ve desde los 300
   * (`QuienJuega.llegada`). Por la 332, con los dos saliendo a los 600 y 560 s,
   * semilla 19, EC-RGD llegaba a la esquina de su base 0,4 s antes de que
   * entraras: con la fila vacía giraba, aterrizaba delante y dejaba la pista
   * segundo y medio después de tu decisión. A los 460 y 430 s, semilla 3,
   * EC-GOW, dos segundos antes. Nadie te pedía nada, y el permiso te llegaba
   * por debajo de la decisión. Ahora esperan su turno en la esquina.
   */
  it("El Hierro: quien gira a su base con la torre viéndote llegar no aterriza delante si no deja la pista antes de tu decisión", () => {
    const esc = cabeceras(SCENARIOS.find((e) => e.id === "el-hierro")!).find(
      (e) => Math.round(e.runway.heading) === 332,
    )!;
    const mal: string[] = [];
    const tiradas: [number[], number][] = [
      [[600, 560], 19],
      [[460, 430], 3],
    ];
    for (const [salen, semilla] of tiradas) {
      const m = llegarConDosQueSalen(esc, AIRCRAFT[0]!, salen, semilla, true, false, undefined, false, null, null, false);
      const tirada = `El Hierro 332°, salen ${salen.join("/")} s antes, semilla ${semilla}`;
      if (m.permisoTardio)
        mal.push(`${tirada}: el permiso por debajo de la decisión${m.vueltas ? "" : ", sin vuelta pedida"}\n${m.oido.join("\n")}`);
      if (m.frustradas) mal.push(`${tirada}: te fuiste al aire`);
      if (m.tocoSinPermiso) mal.push(`${tirada}: tocaste sin permiso`);
      for (const f of loQueFalla(m)) mal.push(`${tirada}: ${f}`);
    }
    expect(mal).toEqual([]);
  }, 1_200_000);
});

describe("con AFIS: te lo cuenta, y decide quien vuela", () => {
  /*
   * En los campos AFIS de verdad —Pilar, Concepción, Mariscal Estigarribia—
   * con estas salidas el conflicto ya no llega a darse: no se deja rodar
   * hacia tu salida a quien no se iría antes, y al que puede irse se le da la
   * pista. Para ver qué hace quien informa cuando sí se da, El Hierro como si
   * contestara un AFIS: es el caso medido.
   */
  const hierro = cabeceras(SCENARIOS.find((e) => e.id === "el-hierro")!);

  it("El Hierro como AFIS: no te manda nada, te lo cuenta, y en la final te propone irte", () => {
    const mal: string[] = [];
    let avisos = 0;
    let propuestas = 0;
    for (const esc of hierro)
      for (const avion of [AIRCRAFT[0]!, elMasGrande(esc)])
        for (const salen of SALEN_EN_EL_HIERRO)
          for (const semilla of SEMILLAS_EN_EL_HIERRO) {
            const m = llegarConDosQueSalen(esc, avion, salen, semilla, true, true, "afis", true, null, null, false);
            const donde = `El Hierro ${Math.round(esc.runway.heading)}° ${avion.id}, salen ${salen.join("/")} s antes, semilla ${semilla}`;
            if (m.vueltas || m.alAire) mal.push(`${donde}: un AFIS no manda`);
            // Y quien se fue cuando se lo propusieron no pasa al lado de nadie.
            for (const f of loQueFalla(m)) mal.push(`${donde}: ${f}`);
            avisos += m.avisos;
            propuestas += m.propuestas;
          }
    expect(mal).toEqual([]);
    expect(avisos).toBeGreaterThan(0);
    expect(propuestas).toBeGreaterThan(0);
  }, 1_200_000);

  it("y si sigues, sigues: se ve lo que pasa, pero el que sale sale y nadie se queda colgado", () => {
    const mal: string[] = [];
    for (const esc of hierro)
      for (const salen of SALEN)
        for (const semilla of [1, 2]) {
          const m = llegarConDosQueSalen(esc, AIRCRAFT[0]!, salen, semilla, true, false, "afis");
          const donde = `El Hierro ${Math.round(esc.runway.heading)}°, salen ${salen.join("/")} s antes, semilla ${semilla}`;
          if (!m.llego) mal.push(`${donde}: no llegaste a tu puesto`);
          const quedan = m.salieron.filter((x) => !m.despegaron.includes(x));
          if (quedan.length) mal.push(`${donde}: no salieron ${quedan.join(", ")}`);
        }
    expect(mal).toEqual([]);
  }, 1_200_000);

  for (const id of ["pilar", "concepcion", "estigarribia"])
    it(`${id}: no te manda nada, nadie parado en tu calle, y el que sale sale`, () => {
      const mal: string[] = [];
      for (const esc of cabeceras(SCENARIOS.find((e) => e.id === id)!))
        for (const avion of [AIRCRAFT[0]!, elMasGrande(esc)])
          for (const salen of SALEN)
            for (const semilla of [1, 2]) {
              const m = llegarConDosQueSalen(esc, avion, salen, semilla, true, true);
              const donde = `${id} ${Math.round(esc.runway.heading)}° ${avion.id}, salen ${salen.join("/")} s antes, semilla ${semilla}`;
              for (const f of loQueFalla(m)) mal.push(`${donde}: ${f}`);
              if (m.vueltas || m.alAire) mal.push(`${donde}: un AFIS no manda`);
            }
      expect(mal).toEqual([]);
    }, 1_200_000);

  /*
   * **Detrás de un turbohélice, la avioneta tiene la pista dos minutos después
   * de que se vaya al aire** (H137). Por la 196, con los dos saliendo a los 420
   * y 400 s de tu toma y la semilla 9: ZP-JFX remonta y despega a los 309 s, y a
   * ZP-BSC se le dejaba rodar a los 243 hacia la doble raya de tu salida porque
   * la pista iba a quedar libre a tiempo. La estela la dejaba allí: el AFIS te
   * contaba la salida, la instructora proponía irse a los 270 y ZP-BSC se
   * quedaba en su raya mientras aterrizabas. Con la estela en la cuenta se le
   * tiene en su puesto y sale cuando has dejado la pista.
   */
  it("Concepción: detrás de un turbohélice que despega, a la avioneta que va a tu salida no se le deja rodar si su estela no la deja irse antes que tú", () => {
    const esc = cabeceras(SCENARIOS.find((e) => e.id === "concepcion")!).find(
      (e) => Math.round(e.runway.heading) === 196,
    )!;
    const jaz20 = AIRCRAFT.find((a) => a.id === "jaz-20")!;
    const m = llegarConDosQueSalen(esc, jaz20, [420, 400], 9, true, false, undefined, true, null, null, false);
    const mal: string[] = [];
    if (m.avisos || m.propuestas) mal.push(`${m.avisos} avisos y ${m.propuestas} propuestas de irte`);
    if (m.vueltas || m.alAire || m.frustradas)
      mal.push(`${m.vueltas} vueltas, ${m.alAire} al aire, ${m.frustradas} frustradas`);
    if (m.permisoTardio) mal.push("el permiso por debajo de la decisión");
    if (m.tocoSinPermiso) mal.push("tocaste sin permiso");
    for (const f of loQueFalla(m)) mal.push(f);
    if (!m.oido.some((l) => l.endsWith("ZP-BSC: torre.holdPosition")))
      mal.push("a ZP-BSC no se le tuvo en su puesto");
    expect(mal, m.oido.join("\n")).toEqual([]);
  }, 120_000);

  /*
   * **Y si sigues con tu salida tapada, el de la doble raya se aparta** (H138).
   * Concepción tiene una sola calle de la pista a la plataforma, y su doble raya
   * es la de las dos cabeceras. Por la 196, con los dos saliendo a los 420 y 400
   * s de tu toma y la semilla 11: ZP-WCS espera en ella desde los 71 s, detrás de
   * ZP-GHJ, turbohélice, que remonta y despega, y con su estela ya no se va antes
   * que tú. El AFIS te lo cuenta, la instructora te propone irte y sigues. Al
   * dejar la pista te parabas setenta y cinco segundos en ella detrás de ZP-WCS,
   * que no se movía, y luego la raya te llevaba por encima de él: a 0,9 m de su
   * centro. Ahora, al tocar, ZP-WCS recula por su calle hasta dejarte pasar.
   */
  it("Concepción: si sigues con tu salida tapada, el que espera en la doble raya de la única calle se aparta y no pasas a su lado", () => {
    const esc = cabeceras(SCENARIOS.find((e) => e.id === "concepcion")!).find(
      (e) => Math.round(e.runway.heading) === 196,
    )!;
    const jaz20 = AIRCRAFT.find((a) => a.id === "jaz-20")!;
    let enSuRaya = false;
    let reculo = false;
    const mira = (_t: number, trafico: ReturnType<typeof crearTrafico>) => {
      const q = trafico.porDentro().find((p) => p.matricula === "ZP-WCS");
      if (!q || q.camino !== "salida" || q.espera === null) return;
      if (q.recorrido >= q.espera - 1) enSuRaya = true;
      else if (enSuRaya && q.recorrido < q.espera - 20) reculo = true;
    };
    const m = llegarConDosQueSalen(esc, jaz20, [420, 400], 11, true, false, undefined, true, null, null, false, false, mira);
    const mal: string[] = [];
    if (!m.avisos || !m.propuestas) mal.push(`sin el caso: ${m.avisos} avisos y ${m.propuestas} propuestas de irte`);
    if (m.vueltas || m.alAire || m.frustradas)
      mal.push(`${m.vueltas} vueltas, ${m.alAire} al aire, ${m.frustradas} frustradas`);
    if (m.tocoSinPermiso) mal.push("tocaste sin permiso");
    for (const f of loQueFalla(m)) mal.push(f);
    if (!reculo) mal.push("ZP-WCS no se apartó de su doble raya");
    expect(mal, m.oido.join("\n")).toEqual([]);
  }, 120_000);

  /*
   * **Y se aparta como lo haría ese avión** (H144). Se apartaba marcha atrás, a
   * paso de tractor y sin tractor, unos 220 m. Una avioneta no tiene marcha
   * atrás: en una calle gira sobre una rueda y vuelve de frente. La de
   * Concepción, la clase del C172S, da la vuelta en 16,7 m (su manual: 8,37 m
   * hasta la punta del ala de fuera) y la calle tiene 23. Lo que se pide: que
   * mientras va hacia atrás por su camino lo haga con el morro por delante,
   * que gire parada, sin tractor, y que al seguir hacia su doble raya vuelva a
   * mirar hacia donde va.
   */
  it("Concepción: la avioneta que espera en la doble raya de la única calle da la vuelta y se aparta de frente, sin tractor", () => {
    const esc = cabeceras(SCENARIOS.find((e) => e.id === "concepcion")!).find(
      (e) => Math.round(e.runway.heading) === 196,
    )!;
    const jaz20 = AIRCRAFT.find((a) => a.id === "jaz-20")!;
    const mal: string[] = [];
    let antes: { recorrido: number; girado: number } | null = null;
    let deVuelta = 0;
    let dioLaVuelta = false;
    const mira = (t: number, trafico: ReturnType<typeof crearTrafico>) => {
      const q = trafico.porDentro().find((p) => p.matricula === "ZP-WCS");
      if (!q || q.camino !== "salida") return;
      if (q.conTractor && q.recorrido > 1) mal.push(`a los ${Math.round(t)} s, con tractor`);
      if (antes) {
        const anda = q.recorrido - antes.recorrido;
        const girando = q.girado !== antes.girado;
        if (anda < 0) {
          deVuelta -= anda;
          if (q.girado < Math.PI - 1e-3) mal.push(`a los ${Math.round(t)} s va hacia atrás con el morro hacia donde iba`);
        }
        if (anda > 0 && q.girado > 1e-3) mal.push(`a los ${Math.round(t)} s sigue su camino mirando hacia atrás`);
        if (girando && anda !== 0) mal.push(`a los ${Math.round(t)} s gira rodando`);
        if (q.girado >= Math.PI - 1e-3) dioLaVuelta = true;
      }
      antes = { recorrido: q.recorrido, girado: q.girado };
    };
    const m = llegarConDosQueSalen(esc, jaz20, [420, 400], 11, true, false, undefined, true, null, null, false, false, mira);
    if (!m.avisos || !m.propuestas) mal.push(`sin el caso: ${m.avisos} avisos y ${m.propuestas} propuestas de irte`);
    if (!dioLaVuelta) mal.push("ZP-WCS no dio la vuelta");
    if (deVuelta < 100) mal.push(`ZP-WCS volvió ${Math.round(deVuelta)} m por su calle`);
    for (const f of loQueFalla(m)) mal.push(f);
    expect([...new Set(mal)].slice(0, 12), m.oido.join("\n")).toEqual([]);
  }, 120_000);

  /*
   * **Y el que no cabe girando, empujado y con su tractor** (H144). Por la 016,
   * con los dos saliendo a los 360 y 330 s de tu toma y la semilla 20, el que
   * espera en la doble raya es ZP-OZZ, turbohélice. La clase del ATR 72 pide
   * 23,7 m para dar la vuelta con el margen del Anexo 14, y la calle tiene 23:
   * se le empuja hacia atrás, como antes, pero ahora con el tractor enganchado
   * a su rueda de morro. Antes iba solo.
   */
  it("Concepción: el turbohélice que no cabe girando en la única calle se aparta empujado, con el tractor a la vista", () => {
    const esc = cabeceras(SCENARIOS.find((e) => e.id === "concepcion")!).find(
      (e) => Math.round(e.runway.heading) === 16,
    )!;
    const jaz20 = AIRCRAFT.find((a) => a.id === "jaz-20")!;
    const mal: string[] = [];
    let antes: number | null = null;
    let empujado = 0;
    const mira = (t: number, trafico: ReturnType<typeof crearTrafico>) => {
      const q = trafico.porDentro().find((p) => p.matricula === "ZP-OZZ");
      if (!q || q.camino !== "salida") return;
      if (q.girado !== 0) mal.push(`a los ${Math.round(t)} s, girado ${q.girado}`);
      if (antes !== null && q.recorrido < antes) {
        empujado += antes - q.recorrido;
        if (!q.conTractor) mal.push(`a los ${Math.round(t)} s va hacia atrás sin tractor`);
      }
      antes = q.recorrido;
    };
    const m = llegarConDosQueSalen(esc, jaz20, [360, 330], 20, true, false, undefined, true, null, null, false, false, mira);
    if (!m.avisos || !m.propuestas) mal.push(`sin el caso: ${m.avisos} avisos y ${m.propuestas} propuestas de irte`);
    if (empujado < 100) mal.push(`ZP-OZZ fue empujado ${Math.round(empujado)} m`);
    for (const f of loQueFalla(m)) mal.push(f);
    expect([...new Set(mal)].slice(0, 12), m.oido.join("\n")).toEqual([]);
  }, 120_000);
});

describe("llegando por la ruta del plan, que la torre ve a diez kilómetros", () => {
  /*
   * El caso del vuelo entero de El Hierro a La Gomera con el JAZ 60. Sin
   * circuito que volar, la torre te mete en su secuencia al entrar en el
   * tramo final del plan, a unos diez kilómetros —cuatro minutos con el JAZ
   * 60, tres con uno más rápido—, y su final empieza ahí. En La Gomera no hay
   * más que una calle, la A, y el turbohélice que sale por la 09 no tiene
   * pista desde ella: remonta mil metros, da la media vuelta y despega. Al de
   * la doble raya de la A se le daba la salida —«runway free for take-off»—
   * en cuanto la pista pasaba a ser tuya, sin mirar cuánto tardaba en irse, y
   * con su remonte eran más de tres minutos de pista ocupada: llegabas a la
   * decisión con él encima y te ibas al aire. Sin el arreglo, seis de estos
   * casos acaban así. Ver `losDeLaCalleQueSeVanAntes` en `turno-de-pista.ts`.
   *
   * Sigues hacia la pista sin hacer caso de lo que se te proponga: lo que se
   * mide es lo que hace el juego, no lo que decides tú.
   */
  const gomera = cabeceras(SCENARIOS.find((e) => e.id === "la-gomera")!);
  const jaz60 = AIRCRAFT.find((a) => a.id === "jaz-60")!;
  /**
   * Lo que se tarda en llegar al umbral desde el tramo final del plan, s: con
   * el JAZ 60, el del banco, y con uno más rápido.
   */
  const TE_VE = [236, 180] as const;
  const SALEN_DE_RUTA: readonly (readonly number[])[] = [
    [460, 420],
    [400, 360],
    [350, 310],
    [310, 270],
    [280, 240],
  ];

  it("La Gomera: nadie te deja la pista ocupada al llegar, llegas a tu puesto y el que sale sale", () => {
    const mal: string[] = [];
    for (const teVe of TE_VE)
      for (const esc of gomera)
        for (const salen of SALEN_DE_RUTA)
          for (const semilla of [1, 2, 3]) {
            const m = llegarConDosQueSalen(
              esc,
              jaz60,
              salen,
              semilla,
              true,
              false,
              undefined,
              true,
              teVe,
            );
            const donde = `La Gomera ${Math.round(esc.runway.heading)}°, te ve a ${teVe} s, salen ${salen.join("/")} s antes, semilla ${semilla}`;
            /*
             * Pasar al lado del que espera, solo con el JAZ 60: con uno más
             * rápido, el que ya esperaba en la doble raya de la A cuando la
             * torre te ve no tiene tiempo de irse ni sitio al que apartarse.
             * Un AFIS te lo cuenta y la instructora te propone irte, y si
             * sigues pasas a su lado, como en El Hierro como AFIS.
             */
            for (const f of loQueFalla(m))
              if (teVe === TE_VE[0] || f !== m.alLado) mal.push(`${donde}: ${f}`);
            if (m.frustradas) mal.push(`${donde}: ${m.frustradas} al aire por la pista ocupada`);
            if (m.vueltas || m.alAire) mal.push(`${donde}: un AFIS no manda`);
          }
    expect(mal).toEqual([]);
  }, 1_200_000);

  it("y el que remonta ocupa la pista lo que la ocupa uno de verdad: unos tres minutos por la 09", () => {
    const esc = gomera.find((e) => Math.abs(e.runway.heading - 81) < 10)!;
    const aero = esc.aerodrome as Aerodrome;
    const suelo = sueloDelTrafico(aero, esc.runway, aero.runways[0]?.widthM ?? 30)!;
    const tipo = TIPOS.turbohelice;
    const sale = suelo.salida(undefined, undefined, pistaQuePideConSuMargen(tipo))!;
    expect(sale.remonta).toBeGreaterThan(900);
    const { entra, vira } = sale.remonte!;
    // La recta, a veinte nudos y sin pasarse; la media vuelta, despacio.
    const enLaRecta = alRemontar((entra + vira) / 2, sale.remonte!, sale.eje)!;
    expect(enLaRecta).toBeCloseTo(REMONTA_A, 5);
    expect(alRemontar(vira + 1, sale.remonte!, sale.eje)).toBe(VIRA_A);
    // De la doble raya al final de la pista, en el aire: entrar, remontar,
    // dar la vuelta, correr y volar lo que quede.
    const ocupa =
      (entra - sale.espera) / RUEDA_A +
      tiempoDeRemonte(sale.remonte!, sale.eje, sale.espera) +
      tiempoDeCarrera(tipo) +
      Math.max(0, esc.runway.length - tipo.carrera) / velocidadDeDespegue(tipo);
    expect(ocupa).toBeGreaterThan(150);
    expect(ocupa).toBeLessThan(200);
  });
});

/*
 * **Y un caso con su registro, para leerlo**: `VER_CASO=campo,rumbo,avión,
 * sale1,sale2,semilla,regla,obedece,vuelta`, o `VER_CASO=busca:campo:qué`
 * —`propuestas`, `sinSalir`, `frustradas` o lo que falle— para los dos
 * primeros que lo tengan.
 */
const VER_CASO = (globalThis as { process?: { env: Record<string, string | undefined> } }).process
  ?.env.VER_CASO;
describe.skipIf(!VER_CASO)("ver un caso", () => {
  it("log", () => {
    if (VER_CASO!.startsWith("busca:")) {
      // busca:<campo>:<qué> — los dos primeros casos con eso, con su registro.
      const [, id, que] = VER_CASO!.split(":");
      let vistos = 0;
      for (const esc of cabeceras(SCENARIOS.find((e) => e.id === id)!))
        for (const avion of [AIRCRAFT[0]!, elMasGrande(esc)])
          for (const salen of SALEN)
            for (const semilla of [1, 2, 3]) {
              if (vistos >= 2) return;
              const m = llegarConDosQueSalen(esc, avion, salen, semilla, true, true);
              const hay =
                que === "propuestas" ? m.propuestas > 0 : que === "sinSalir" ? m.salieron.some((x) => !m.despegaron.includes(x)) : que === "frustradas" ? m.frustradas > 0 : loQueFalla(m).length > 0;
              if (!hay) continue;
              vistos++;
              console.log(`${id} ${Math.round(esc.runway.heading)} ${avion.id} ${salen.join("/")} s${semilla}\n` + m.oido.join("\n"), loQueFalla(m));
            }
      return;
    }
    const [id, rumbo, avionId, a, b, s, regla, obedece, vuelta] = VER_CASO!.split(",");
    const esc = cabeceras(SCENARIOS.find((e) => e.id === id)!).find(
      (e) => Math.round(e.runway.heading) === Number(rumbo),
    )!;
    const avion = AIRCRAFT.find((x) => x.id === avionId)!;
    const m = llegarConDosQueSalen(
      esc,
      avion,
      [Number(a), Number(b)],
      Number(s),
      regla !== "0",
      obedece === "1",
      undefined,
      vuelta !== "0",
    );
    console.log(m.oido.join("\n"), "\n", loQueFalla(m), m.vueltas, m.alAire, m.avisos, m.propuestas);
  }, 120_000);
});

/*
 * **Antes y después, lado a lado**, para el informe: el mismo piloto y las
 * mismas salidas con el juego de antes y con la regla. `COMPARAR=1`.
 */
const COMPARAR = (globalThis as { process?: { env: Record<string, string | undefined> } }).process
  ?.env.COMPARAR;
describe.skipIf(!COMPARAR)("antes y después", () => {
  for (const id of ["el-hierro", "encarnacion", "pilar", "concepcion", "estigarribia"])
    it(id, () => {
      const filas: string[] = [];
      for (const regla of [false, true]) {
        const n = { casos: 0, alLado: 0, sinSalir: 0, frustradas: 0, vueltas: 0, avisos: 0, propuestas: 0, sinLlegar: 0, toco: 0 };
        for (const esc of cabeceras(SCENARIOS.find((e) => e.id === id)!))
          for (const avion of [AIRCRAFT[0]!, elMasGrande(esc)])
            for (const salen of SALEN)
              for (const semilla of [1, 2, 3]) {
                const m = llegarConDosQueSalen(esc, avion, salen, semilla, regla, true);
                n.casos++;
                if (m.alLado) n.alLado++;
                if (m.salieron.some((x) => !m.despegaron.includes(x))) n.sinSalir++;
                if (!m.llego) n.sinLlegar++;
                n.frustradas += m.frustradas;
                n.vueltas += m.vueltas;
                n.avisos += m.avisos;
                n.propuestas += m.propuestas;
                n.toco = Math.max(n.toco, m.toco ?? 9999);
              }
        filas.push(`${id} ${regla ? "con la regla" : "antes      "}: ${JSON.stringify(n)}`);
      }
      console.log(filas.join("\n"));
    }, 900_000);
});

/*
 * **Los Rodeos con el JAZ 90**, para medir: `RODEOS=1`. La final empieza a
 * sesenta segundos del umbral, como la del reactor, y antes la torre te ve
 * por el circuito.
 */
const RODEOS = (globalThis as { process?: { env: Record<string, string | undefined> } }).process
  ?.env.RODEOS;
describe.skipIf(!RODEOS)("Los Rodeos, medido", () => {
  it("cuenta", async () => {
    const rodeos = cabeceras(SCENARIOS.find((e) => e.id === "tenerife-norte")!);
    const jaz90 = AIRCRAFT.find((a) => a.id === "jaz-90")!;
    const salenAqui: readonly (readonly number[])[] = [
      ...SALEN,
      [300, 270],
      [240, 200],
      [200, 160],
      [160, 120],
    ];
    const n = { casos: 0, alAire: 0, alAireSinPista: 0, contradicciones: 0, retenidos: 0, vueltas: 0, frustradas: 0, dos: 0, alLado: 0, sinSalir: 0, sinLlegar: 0 };
    const logs: string[] = [];
    for (const esc of rodeos)
      for (const salen of salenAqui)
        for (const semilla of [1, 2, 3]) {
          const m = llegarConDosQueSalen(esc, jaz90, salen, semilla, true, false, undefined, true, null, Number(RODEOS) > 1 ? Number(RODEOS) : 60);
          n.casos++;
          n.alAire += m.alAire;
          n.alAireSinPista += m.alAireSinPistaOcupada;
          n.contradicciones += m.contradicciones.length;
          n.retenidos += m.retenidos;
          n.vueltas += m.vueltas;
          n.frustradas += m.frustradas;
          if (m.dosEnLaPista) n.dos++;
          if (m.alLado) n.alLado++;
          if (m.salieron.some((x) => !m.despegaron.includes(x))) n.sinSalir++;
          if (!m.llego) n.sinLlegar++;
          const donde = `${Math.round(esc.runway.heading)}° salen ${salen.join("/")} s${semilla}`;
          if (m.alAire || m.frustradas || loQueFalla(m).length || m.contradicciones.length)
            logs.push(`== ${donde}: ${loQueFalla(m).join(" | ")} alAire ${m.alAire} vueltas ${m.vueltas} frustradas ${m.frustradas} contradicciones ${m.contradicciones.join("; ")}\n` + m.oido.filter((l) => /al aire|vuelta|tocas|despega|sale a rodar|clearedT|lineUp|holdShort|ocupada/.test(l)).join("\n"));
        }
    // Sin los tipos de node en el proyecto: solo hace falta escribir un fichero.
    const fs = (await import(/* @vite-ignore */ ["node", "fs"].join(":"))) as {
      writeFileSync(ruta: string, texto: string): void;
    };
    const sale = (globalThis as { process?: { env: Record<string, string | undefined> } }).process
      ?.env.RODEOS_OUT;
    if (sale) fs.writeFileSync(sale, logs.join("\n") + "\n" + JSON.stringify(n) + "\n");
  }, 900_000);
});

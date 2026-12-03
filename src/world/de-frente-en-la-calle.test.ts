/**
 * **De vuelta al puesto, nadie se te mete de frente en la calle.**
 *
 * Enrique, de noche en Los Rodeos con el JAZ 120, acabando de dejar la pista
 * y con el coche del sígame delante: por su misma raya verde, junto a la
 * letra de la R pintada en el suelo, venía de frente un turbohélice —«Ops»—,
 * y unos segundos después lo tenía metido dentro del avión —«Accidente»—.
 *
 * Reproducido aquí antes de arreglarlo, con lo que monta el juego —tu plan de
 * tierra con su raya, el tráfico con sus calles y sus tipos—: aterrizando por
 * la 12 y saliendo por la E4, la raya vuelve hacia el oeste por la R, la
 * paralela; el que sale rueda de la plataforma hacia el este por la misma R,
 * camino de la E3. El tráfico solo tenía una regla de cerca —no avanzar si
 * eso le acerca a menos de la separación de ala de ti o de tu raya de los
 * próximos segundos—, así que los dos se metían en la R, se paraban mirándose
 * a cincuenta y seis metros, el coche —que va setenta por delante del JAZ
 * 120— se quedaba a diecinueve del otro, dentro de él, y a los treinta
 * segundos el otro se esfumaba: la red de los atascos, no un aeropuerto.
 * Medido: veinticuatro segundos de frente y un avión retirado, con el
 * anuncio sesenta segundos después de tocar.
 *
 * Lo de verdad es que el control de tierra no deja a dos de frente en el
 * mismo tramo, y las luces de eje solo se encienden por delante de quien tiene
 * el camino libre. Ver `tramo-de-frente.ts`. Lo que se pide:
 *
 * - **la regla, sola**: dónde se mete un camino en la calle de otro que va de
 *   frente, y si ya estaba dentro;
 * - **el caso de Enrique, sin la regla, sale**: si esta prueba no lo viera,
 *   su «no pasa» no valdría nada;
 * - **y con la regla, en cada campo con calles y por las dos cabeceras**,
 *   aterrizando con el más grande que cabe y rodando al puesto por la raya con
 *   uno que sale a varias horas: ninguno de frente parado, ninguno retirado
 *   por atasco, nadie dentro de nadie —ni el coche—, y siempre se llega.
 */
import { describe, expect, it } from "vitest";
import { sinTorre, type Aerodrome } from "./aerodrome";
import { PlanDeVuelo, separacionEnTierra } from "./plan-de-vuelo";
import { AIRCRAFT, type AircraftConfig } from "../flight/aircraft";
import { cabeEn, campoDe } from "../flight/cabe";
import { SCENARIOS, conViento, type Scenario } from "./scenarios";
import { TIEMPO_DE_CASA } from "./meteo";
import { sueloDelTrafico } from "./suelo-del-trafico";
import { crearTrafico, tiposDelCampo, TIPOS, TU, type EnTierra } from "./trafico";
import { enEjesDePista } from "./rumbo";
import { porDelanteDe, tramoDeFrente } from "./tramo-de-frente";
import { USAN_LA_CALLE } from "../flight/turno-de-pista";
import { distanciaDeAterrizaje } from "../flight/carrera";
import { vaALaPasarela } from "../flight/velocidades-en-tierra";
import { ENTRANDO_EN_SU_PUESTO } from "./puestos-del-aip";

const PASO = 0.1;

/** Las fases en que vuelves por tu salida después de tocar, como en `game.ts`. */
const VUELVES_POR_TU_SALIDA = new Set(["aterrizado", "abandonando", "a-plataforma"]);

/** Para mirar un caso de cerca: `OGA_TRAZA=1 OGA_CASO="campo rumbo matrícula anuncio"`. */
const ENTORNO =
  (globalThis as { process?: { env: Record<string, string | undefined> } }).process
    ?.env ?? {};

/** Lo que va por delante del JAZ 120 el coche del sígame, m. Ver `adelantoDelSigueme`. */
const ADELANTO_DEL_COCHE = 70;

/** Por encima de esto, m/s, no se rueda: se corre por la pista. */
const CORRIENDO = 15;

/**
 * Lo que tiene que durar un frente a frente para contarlo, s: los dos parados
 * y mirándose. Menos que esto es pasar uno junto al otro.
 */
const PARADOS_DE_FRENTE = 3;

/** Lo que llevaba cediendo o quieto uno al que retiró la red de los atascos, s. */
const RETIRADO_POR_ATASCO = 14;

const CAMPOS = SCENARIOS.filter((e) => {
  const a = e.aerodrome;
  if (!a || a.privado || !a.taxiways.length) return false;
  return tiposDelCampo(a.id, e.runway.length, sinTorre(a)).length > 0;
});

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

/** Puntos de una polilínea del mundo cada `paso` metros, como en el juego. */
function cadaTanto(linea: readonly (readonly [number, number])[], paso: number) {
  return porDelanteDe(
    linea.map(([x, z]) => ({ x, z })),
    0,
    Infinity,
    paso,
  );
}

interface Medida {
  /** Lo más cerca que se vio a uno del tráfico en las calles, m. */
  masCerca: number;
  separacion: number;
  /** Uno del tráfico metido en tu avión: sus centros a menos de las dos semialas. */
  contacto: string;
  /** Veces que uno del tráfico, moviéndose él, se te metió en la separación. */
  seMetio: number;
  /** El coche del sígame dentro de uno del tráfico. */
  coche: string;
  /** Segundos parados de frente, tú y uno del tráfico. */
  deFrente: number;
  /** Los retirados por la red de los atascos. */
  retirados: string[];
  /** Si se llegó al puesto. */
  llego: boolean;
  /** Cómo se repartió el tramo: «espera», «pasa» o «frente». */
  repartos: Set<string>;
  /** Si se llegó a rodar, para saber que hubo con quién cruzarse. */
  rodo: boolean;
  /** Si se vio la barra roja de parada con la raya cortada por otro. */
  barra: boolean;
  /** Y si se vio sin nadie que la cortara, que no puede ser. */
  barraSinCorte: string;
  /** Si el tráfico esperó fuera de tu raya y lo dijo el dibujo a la torre. */
  teCedio: boolean;
  /** Por quién le tuvo la torre en su puesto antes de su «rodando», si le tuvo. */
  retenido: string;
  /** Cuándo dijo su «rodando», s desde tu toma, o `null` si no llegó a decirlo. */
  rueda: number | null;
  /** El puesto al que vuelves, por su `ref`. */
  puesto: string;
  /**
   * **Si empujaron a uno en un puesto de al lado del tuyo mientras volvías** (H148), con la regla del tráfico
   * (`maniobraAlLadoDe`): a quién, lo que te quedaba de raya hasta tu puesto al empezar y lo menos que te quedó
   * mientras duró, m; si se cortó la raya con la barra roja, dónde se quedó el coche del sígame —lo que le quedaba
   * de tu raya—, y a quién se le daba paso, que es lo que se dice.
   */
  alLado: {
    quien: string;
    alEmpezar: number;
    loMenos: number;
    barra: boolean;
    coche: number;
    dandoPasoA: string;
  } | null;
}

/**
 * Un aterrizaje y la vuelta al puesto por la raya, con uno que sale a rodar
 * `anuncio` segundos después de tocar, o de dejar la pista si `desde` lo dice.
 * `conLaRegla` es si tu raya se le da al tráfico, como hace el juego: sin
 * ella es lo de antes. Con `conLaTorre` el «rodando» se le pide a la torre,
 * como hace la frecuencia, y la torre te ve en la final: mientras no le deje
 * rodar, espera en su puesto. Ver `retenidos` en `flight/turno-de-pista.ts`.
 */
function vueltaConUnoQueSale(
  esc: Scenario,
  avion: AircraftConfig,
  matricula: string,
  anuncio: number,
  conLaRegla = true,
  desde: "la toma" | "la salida" = "la toma",
  conLaTorre = false,
  /** Si llegas a pasarela, como el juego con los reactores: ver `PlanDeVuelo.deContacto`. */
  aPasarela = false,
): Medida {
  const aero = esc.aerodrome as Aerodrome;
  const pista = esc.runway;
  const cota = aero.elevationM ?? 0;
  const ancho = aero.runways[0]?.widthM ?? 45;
  const plan = new PlanDeVuelo(aero, pista, () => cota, avion);
  plan.deContacto = aPasarela && vaALaPasarela(avion);
  plan.reiniciar();
  const suelo = sueloDelTrafico(aero, pista, ancho);
  const unaSola = suelo?.unaSolaCalle() ?? false;
  const separacion = separacionEnTierra(avion.wingSpan);
  let x = 0;
  /** El reloj del bucle, s desde tu toma: con la torre, lo que te falta para el umbral volando. */
  let reloj = -30;
  let z = 0;
  let rumbo = 0;
  let v = 0;
  let alto = 400;
  let fase = "";
  const enTierra = (): EnTierra => {
    const metros = v < 0.5 ? 0 : Math.max(15, v * 4);
    const porDondeVa = plan.porDondeVas(metros);
    for (let d = 6; d <= metros; d += 6)
      porDondeVa.push({ x: x + Math.sin(rumbo) * d, z: z - Math.cos(rumbo) * d });
    return {
      x,
      z,
      separacion,
      porDondeVa,
      esperandoLaPista: fase === "esperando",
      ...(conLaRegla ? { ruta: plan.rutaReservada() } : {}),
    };
  };
  const trafico = crearTrafico(pista, cota, "ala-alta", "izquierda", 1, undefined, {
    tipos: tiposDelCampo(aero.id, pista.length, sinTorre(aero)),
    quienJuega: () => ({
      // Con la torre, en la final como en el juego: tocas a los cero segundos.
      alUmbral: conLaTorre && alto > 1 ? Math.max(1, -reloj) : null,
      enLaPista: alto < 1 && ["aterrizado", "abandonando"].includes(fase),
      velocidad: v,
      enTierra: alto < 1 ? enTierra() : null,
      // Y por dónde dejas la pista, como en el juego: ver `tuLlegada` y `QuienJuega.saleDeLaPista`.
      saleDeLaPista:
        alto > 1 || VUELVES_POR_TU_SALIDA.has(fase)
          ? { porDonde: alto < 1 ? plan.rutaReservada() : [], frenaEn: distanciaDeAterrizaje(avion) }
          : null,
    }),
    tierra: () => {
      if (!suelo) return null;
      const ruta = plan.rutaVisible();
      const raya = ruta.at(-1);
      return {
        suelo,
        alto: () => cota,
        evitar: [{ x, z }, ...(raya ? [{ x: raya[0], z: raya[1] }] : [])],
        porDondeVas: cadaTanto(ruta, 10),
        // Y tu puesto, con tus alas, como en el juego: ver `TierraDelTrafico.tuPuesto`.
        tuPuesto: (() => {
          const tuyo = plan.puestoQueTienes();
          return tuyo ? { x: tuyo[0], z: tuyo[1], semiala: avion.wingSpan / 2 } : null;
        })(),
        ocupados:
          alto < 1
            ? {
                puntos: [
                  { x, z },
                  ...(raya ? [{ x: raya[0], z: raya[1] }] : []),
                  ...cadaTanto(ruta, 30),
                ],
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
  if (conLaRegla) plan.tramosDeOtros = () => trafico.tramosQueTienen();

  const estado = () =>
    ({
      position: { x, y: cota + alto, z },
      velocity: { x: Math.sin(rumbo) * v, y: 0, z: -Math.cos(rumbo) * v },
      heading: rumbo,
      airspeed: v,
      groundSpeed: v,
      verticalSpeed: 0,
      yawRate: 0,
      onGround: alto < 1,
      onRunway: (() => {
        const e = enEjesDePista(x, z, pista.x, pista.z, pista.heading);
        return (
          alto < 1 &&
          Math.abs(e.across) < pista.width / 2 &&
          Math.abs(e.along) < pista.length / 2
        );
      })(),
    }) as never;

  const h = (pista.heading * Math.PI) / 180;
  const eje = (al: number) => ({
    x: pista.x + Math.sin(h) * al,
    z: pista.z - Math.cos(h) * al,
  });
  const umbral = -pista.length / 2 + (pista.desplazado ?? 0);
  const medida: Medida = {
    masCerca: Infinity,
    separacion,
    contacto: "",
    seMetio: 0,
    coche: "",
    deFrente: 0,
    retirados: [],
    llego: false,
    repartos: new Set(),
    rodo: false,
    barra: false,
    barraSinCorte: "",
    teCedio: false,
    retenido: "",
    rueda: null,
    puesto: "",
    alLado: null,
  };
  const detalle =
    ENTORNO.OGA_CASO ===
    `${esc.id} ${Math.round(pista.heading)} ${matricula} ${anuncio}`;
  const antes = new Map<string, { x: number; z: number }>();
  const comoIba = new Map<string, { cedido: number; quieto: number; alto: number }>();
  let anunciado = false;
  let despega = false;
  let coche = -Infinity;
  let al = Math.min(600, pista.length * 0.25);
  let frenando = true;
  /** Cuándo dejó la pista, s: la primera vez que la fase es «a plataforma». */
  let fuera: number | null = null;
  for (let t = -30; t < 700; t += PASO) {
    reloj = t;
    if (fuera === null && fase === "a-plataforma") fuera = t;
    const cero = desde === "la toma" ? 0 : fuera;
    /*
     * Sale a rodar cuando lo diría la frecuencia: si cabe donde aparece, y en
     * un campo de una sola calle, no mientras la usas tú para volver. Ver
     * `Momento.calleOcupada` en `flight/radio.ts`.
     */
    const leRetiene =
      conLaTorre && !anunciado ? trafico.quienDejaLaPistaPorSuRaya(matricula) : null;
    if (leRetiene && cero !== null && t >= cero + anuncio) medida.retenido ||= leRetiene;
    if (
      !anunciado &&
      cero !== null &&
      t >= cero + anuncio &&
      !trafico.todaviaNo(matricula, "otro.rodando") &&
      !(unaSola && USAN_LA_CALLE[fase] === "volviendo") &&
      !leRetiene
    ) {
      anunciado = true;
      medida.rueda = t;
      trafico.anuncia(matricula, "otro.rodando");
    }
    // Con la pista libre la torre le da la salida en su doble raya.
    if (
      anunciado &&
      !despega &&
      trafico.dibujado(matricula) &&
      !trafico.todaviaNo(matricula, "torre.clearedTakeoff")
    ) {
      despega = true;
      trafico.anuncia(matricula, "torre.clearedTakeoff");
    }
    if (t < 0) {
      // Volando la final, lejos.
      const p = eje(umbral - 3000);
      x = p.x;
      z = p.z;
      rumbo = h;
      v = 70;
    } else if (frenando) {
      // La carrera, por el eje, hasta que el plan dice que se deja la pista.
      if (alto > 0) {
        alto = 0;
        v = avion.approachSpeed;
      }
      const q = eje(umbral + al);
      x = q.x;
      z = q.z;
      rumbo = h;
      al += v * PASO;
      v = Math.max(6, v - 3 * PASO);
      if (fase === "abandonando" || v <= 6) frenando = false;
    }
    const vista = plan.paso(estado(), alto, true, PASO);
    fase = vista.fase;
    // La barra roja de parada: con la raya cortada, y solo entonces.
    const cortada = Number.isFinite(plan.paradaDeTuRaya);
    if (plan.barraDeParadaPuesta) {
      if (cortada) medida.barra = true;
      else if (!medida.barraSinCorte) medida.barraSinCorte = `t=${t.toFixed(1)} en «${fase}»`;
    }
    trafico.paso(PASO);
    // Y si empujan al de al lado de tu puesto, con la regla del tráfico, no con la del plan.
    const tuya = plan.rutaVisible();
    const fin = tuya.at(-1);
    if (fin && alto < 1 && plan.puestoQueTienes()?.[0] === fin[0]) {
      medida.puesto = aero.parkingPositions?.find((p) => Math.hypot(p.xy[0] - fin[0], p.xy[1] + fin[1]) < 6)?.ref ?? "?";
      const otro = trafico.maniobraAlLadoDe({ x: fin[0], z: fin[1] });
      if (otro?.sale) {
        let total = 0;
        for (let i = 1; i < tuya.length; i++) total += Math.hypot(tuya[i]![0] - tuya[i - 1]![0], tuya[i]![1] - tuya[i - 1]![1]);
        const queda = total - plan.avanceEnLaRuta;
        const a = (medida.alLado ??= { quien: otro.matricula, alEmpezar: queda, loMenos: queda, barra: false, coche: Infinity, dandoPasoA: "" });
        a.loMenos = Math.min(a.loMenos, queda);
        if (plan.barraDeParadaPuesta && Number.isFinite(plan.paradaDeTuRaya)) a.barra = true;
        if (Number.isFinite(coche)) a.coche = Math.min(a.coche, total - coche);
        a.dandoPasoA ||= plan.dandoPasoA?.matricula ?? "";
      }
    }
    if (fase === "en-puesto" || fase === "apagado") {
      medida.llego = true;
      break;
    }
    const ruta = plan.rutaVisible();
    const sitioDelCoche =
      Number.isFinite(coche) && ruta.length > 1
        ? (porDelanteDe(
            ruta.map(([a, b]) => ({ x: a, z: b })),
            coche,
            coche,
          )[0] ?? null)
        : null;
    for (const q of trafico.porDentro()) {
      if (q.frenteATi) medida.repartos.add(q.frenteATi);
      comoIba.set(q.matricula, q);
    }
    for (const q of trafico.quienes()) {
      const previo = antes.get(q.matricula);
      antes.set(q.matricula, { x: q.x, z: q.z });
      if (q.y - cota > 5 || alto > 1) continue;
      const mueve = previo ? Math.hypot(q.x - previo.x, q.z - previo.z) : 0;
      if (mueve / PASO > CORRIENDO) continue;
      const d = Math.hypot(q.x - x, q.z - z);
      const semiala = TIPOS[q.tipo].envergadura / 2;
      if (!q.enLaPista) medida.masCerca = Math.min(medida.masCerca, d);
      if (!q.enLaPista && d < avion.wingSpan / 2 + semiala && !medida.contacto)
        medida.contacto = `${q.matricula} (${q.tipo}) a ${d.toFixed(1)} m en «${fase}», t=${t.toFixed(1)} s`;
      if (
        previo &&
        mueve > 0.01 &&
        d < separacion - 0.5 &&
        d < Math.hypot(previo.x - x, previo.z - z) - 0.01
      )
        medida.seMetio++;
      const giro = Math.abs(
        ((((q.rumbo * Math.PI) / 180 - rumbo) % (2 * Math.PI)) + 3 * Math.PI) %
          (2 * Math.PI) -
          Math.PI,
      );
      if (d < 200 && giro > (3 * Math.PI) / 4 && v < 0.3 && mueve < 0.01 && rodando(fase))
        medida.deFrente += PASO;
      if (sitioDelCoche) {
        const dc = Math.hypot(q.x - sitioDelCoche.x, q.z - sitioDelCoche.z);
        if (dc < semiala + 2 && !medida.coche)
          medida.coche = `dentro de ${q.matricula} (${q.tipo}) a ${dc.toFixed(1)} m, t=${t.toFixed(1)} s`;
      }
      if (detalle && d < 250)
        console.log(
          `t=${t.toFixed(1)} ${fase} v=${v.toFixed(1)} d=${d.toFixed(1)} ${JSON.stringify(trafico.porDentro().find((p) => p.matricula === q.matricula))}`,
        );
    }
    // Los que ya no están: si los quitó la red de los atascos, se apunta.
    for (const [m, como] of comoIba)
      if (!trafico.dibujado(m)) {
        if (
          como.alto < 5 &&
          (como.cedido >= RETIRADO_POR_ATASCO || como.quieto >= RETIRADO_POR_ATASCO)
        )
          medida.retirados.push(`${m} a los ${t.toFixed(0)} s`);
        comoIba.delete(m);
        antes.delete(m);
      }
    if (trafico.teCedenElPaso().includes(matricula)) medida.teCedio = true;
    if (frenando || t < 0) continue;
    medida.rodo = true;
    // El piloto: hace lo que pide la raya, y parado si pide parar.
    const quiere = vista.velocidadSugerida < 0.05 ? 0 : vista.velocidadSugerida;
    v = v > quiere ? Math.max(quiere, v - 2 * PASO) : Math.min(quiere, v + 1 * PASO);
    if (ruta.length < 2) continue;
    // El coche: por delante, sin pasar de donde se espera, y nunca hacia atrás.
    coche = Math.max(
      coche,
      Math.min(plan.avanceEnLaRuta + ADELANTO_DEL_COCHE, plan.paradaDelSigueme),
    );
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
  trafico.dispose();
  return medida;
}

/** Si en esa fase se rueda por las calles, que es donde se mide el frente a frente. */
function rodando(fase: string): boolean {
  return fase === "abandonando" || fase === "a-plataforma" || fase === "rodando";
}

describe("la regla: dónde se mete un camino en la calle de otro que va de frente", () => {
  /** Una recta del plano, de `a` a `b`, en puntos cada cuatro metros. */
  const recta = (ax: number, az: number, bx: number, bz: number) =>
    porDelanteDe(
      [
        { x: ax, z: az },
        { x: bx, z: bz },
      ],
      0,
      Infinity,
    );

  it("de frente por la misma calle: se mete a la separación del otro", () => {
    // Yo voy de 0 a 1000 por el eje; el otro viene de 1000 a 400.
    const t = tramoDeFrente(recta(0, 0, 1000, 0), recta(1000, 0, 400, 0), 50);
    expect(t).not.toBeNull();
    expect(t!.dentro).toBe(false);
    // Entra donde queda a menos de cincuenta metros del final del otro.
    expect(t!.entra).toBeGreaterThan(345);
    expect(t!.entra).toBeLessThanOrEqual(352);
  });

  it("y si ya está en esa calle, está dentro", () => {
    const t = tramoDeFrente(recta(500, 0, 1000, 0), recta(1000, 0, 0, 0), 50);
    expect(t).toEqual({ entra: 0, dentro: true });
  });

  it("detrás de otro que va hacia el mismo sitio no es de frente", () => {
    expect(tramoDeFrente(recta(0, 0, 1000, 0), recta(300, 0, 1300, 0), 50)).toBeNull();
  });

  it("un cruce en ángulo recto tampoco: se pasa de uno en uno", () => {
    expect(tramoDeFrente(recta(0, 0, 1000, 0), recta(500, -400, 500, 400), 50)).toBeNull();
  });

  it("ni una calle paralela más lejos que la separación", () => {
    expect(tramoDeFrente(recta(0, 0, 1000, 0), recta(1000, 80, 0, 80), 50)).toBeNull();
  });

  it("y la calle que llega en ángulo cuenta desde que se le acerca, no desde el frente", () => {
    // El otro baja por una calle que se junta con la mía y sigue de frente.
    const otro = porDelanteDe(
      [
        { x: 900, z: 300 },
        { x: 600, z: 0 },
        { x: 0, z: 0 },
      ],
      0,
      Infinity,
    );
    const t = tramoDeFrente(recta(0, 0, 1000, 0), otro, 50);
    expect(t).not.toBeNull();
    // Desde el principio: el otro acaba en mi salida y viene por mi calle.
    expect(t!.dentro).toBe(true);
    // Y visto desde él, se mete en mi calle al acercarse, antes del cruce.
    const suyo = tramoDeFrente(otro, recta(0, 0, 1000, 0), 50);
    expect(suyo!.dentro).toBe(false);
    expect(suyo!.entra).toBeLessThan(Math.hypot(300, 300));
  });
});

/*
 * **El caso de Enrique ya no se da en Los Rodeos, y no por esta regla.** El
 * que salía rodaba por la R hacia la E3, y la E3 no es una salida que su AIP
 * deje: ahora entra por la E-1, la cabecera de la 12, y rueda por la R hacia
 * el oeste igual que tú. Medido: por la 12, ningún frente a frente con la
 * regla ni sin ella. Ver `salida-del-trafico.test.ts`.
 *
 * El mismo frente a frente, con la misma firma —veinticuatro segundos
 * parados, el coche dentro del otro y uno retirado—, sale en Guaraní por la
 * 05 con el JAZ 90, que es donde se mira ahora.
 */
describe("de vuelta al puesto en Guaraní, con el JAZ 90 y uno que sale", () => {
  const guarani = SCENARIOS.find((e) => e.id === "guarani")!;
  const por05 = conViento(guarani, { ...TIEMPO_DE_CASA, vientoDe: 0, vientoKt: 15 });
  const jaz90 = AIRCRAFT.find((a) => a.id === "jaz-90")!;

  it("sin la regla sale lo que vio Enrique: de frente, el coche dentro y el otro retirado", () => {
    const m = vueltaConUnoQueSale(por05, jaz90, "EC-AAX", 40, false);
    expect(m.deFrente).toBeGreaterThan(PARADOS_DE_FRENTE);
    expect(m.coche).not.toBe("");
    expect(m.retirados.length).toBeGreaterThan(0);
  });

  it("con la regla, el que sale espera fuera de tu calle y pasa después", () => {
    const m = vueltaConUnoQueSale(por05, jaz90, "EC-AAX", 40);
    // Y el dibujo se lo cuenta a la torre, que es quien se lo dice a él.
    expect(m.teCedio).toBe(true);
    expect(m.deFrente).toBe(0);
    expect(m.coche).toBe("");
    expect(m.retirados).toEqual([]);
    expect(m.contacto).toBe("");
    expect(m.masCerca).toBeGreaterThanOrEqual(m.separacion);
    expect(m.repartos.has("espera")).toBe(true);
    expect(m.llego).toBe(true);
  });

  /*
   * **Por la 23.** Por la 05 se miraba con EC-AAX a los 10 s, y ahí rodaba ya
   * por tu calle; sin los cruces falsos del grafo —las puntas que se metían en
   * una tercera calle y los dos cruces a doce metros soldados en uno: ver
   * `yaEnOtra` y `nudoDe` en `rodaje.ts`, H41c— ninguno de los que salen de
   * -20 a 60 s se te cruza ya por la 05, ni EC-AAX, ni EC-ABX, ni EC-ACX. Por
   * la 23, EC-ABX a los 0 s sí.
   *
   * **Y otra vez por la 05, desde la H146**, que la prueba le da al tráfico
   * tu puesto, como el juego (`tuPuesto`): la avioneta EC-ABX salía por la 23
   * de tu mismo puesto, el que tiene tu plan, dos aviones en uno, y por eso
   * rodaba por tu calle. Con tu puesto sale de otro, y por la 23 ya no se te
   * cruza ninguno. Por la 05 sí, los dos reactores, saliendo al tocar tú.
   */
  it("y si ya rodaba por tu calle cuando se traza tu raya, pasa él y tu raya espera", () => {
    const repartos = new Set<string>();
    const mal: string[] = [];
    for (const [matricula, anuncio] of [0, 5, 10, 15].flatMap((a) => [["EC-AAX", a] as const, ["EC-ADX", a] as const])) {
      const m = vueltaConUnoQueSale(por05, jaz90, matricula, anuncio);
      for (const r of m.repartos) repartos.add(r);
      if (m.deFrente > PARADOS_DE_FRENTE || m.coche || m.contacto || m.retirados.length || !m.llego)
        mal.push(`${matricula} a ${anuncio} s: ${JSON.stringify({ ...m, repartos: [...m.repartos] })}`);
      if (m.repartos.has("pasa") && !m.barra) mal.push(`${matricula} a ${anuncio} s: raya cortada sin barra roja`);
      if (m.barraSinCorte) mal.push(`${matricula} a ${anuncio} s: barra roja sin corte, ${m.barraSinCorte}`);
    }
    expect(mal).toEqual([]);
    expect(repartos.has("pasa")).toBe(true);
  });

  /*
   * **La avioneta y el bimotor, en la misma** (H146, H147): su doble raya está
   * en la salida que tomas. Con el «rodando» dicho al tocar sin preguntar, como
   * en la de arriba, pasan por tu calle hasta ella y ahí se quedan, a cuarenta
   * metros de ti y mirándote, hasta que a los 88 s los retira la red de los
   * atascos. Así no sale en el juego, que se lo pregunta a la torre. Lo que sí
   * sale es lo mismo preguntándoselo: el que quiere rodar mientras vuelas la
   * final, la torre lo tiene en su puesto por la salida prevista, y en el
   * primer paso en el suelo lo soltaba, porque miraba tu raya de ese paso, la
   * que el plan trazó en el aire y rehace al dejar la pista. Ver
   * `quienDejaLaPistaPorSuRaya` en `trafico.ts`.
   */
  it("y la avioneta y el bimotor, que la torre tiene en su puesto por tu salida, no se sueltan al tocar", () => {
    for (const matricula of ["EC-ABX", "EC-ACX"]) {
      const m = vueltaConUnoQueSale(por05, jaz90, matricula, -20, true, "la toma", true);
      const dice = `${matricula}: ${JSON.stringify({ ...m, repartos: [...m.repartos] })}`;
      // Si la torre no le tiene, no es el caso.
      expect(m.retenido, dice).toBe(TU);
      expect(m.retirados, dice).toEqual([]);
      expect(m.deFrente, dice).toBe(0);
      expect(m.contacto, dice).toBe("");
      expect(m.coche, dice).toBe("");
      expect(m.llego, dice).toBe(true);
      expect(m.masCerca, dice).toBeGreaterThanOrEqual(m.separacion);
      // Y no se le tiene para siempre: rueda en cuanto has pasado la boca de esa salida.
      expect(m.rueda, dice).not.toBeNull();
    }
  });
});

/*
 * **Y el coche del sígame se para antes del que se le cruza** (H146). En La
 * Palma por la 36 el JAZ 110 vuelve al 11, y el turbohélice del tráfico sale
 * del 14 hacia la doble raya de la 36: entra en tu calle, hacia el sur como
 * tú, a ochenta metros de ti y justo por donde va el coche, que te lleva
 * setenta por delante. Tu raya se paraba detrás de él (`hastaElDeDelante`);
 * el coche no, y le pasaba a 15,4 m, por debajo del ala. Ver
 * `paradaDelSigueme` en `plan-de-vuelo.ts`.
 */
describe("y el coche del sígame, antes del que se le cruza", () => {
  it("La Palma por la 36: el JAZ 110 vuelve al 11 y el turbohélice sale del 14 por delante del coche", () => {
    const palma = SCENARIOS.find((e) => e.id === "la-palma")!;
    const por36 = cabeceras(palma).find((e) => Math.round(e.runway.heading) === 359)!;
    const jaz110 = AIRCRAFT.find((a) => a.id === "jaz-110")!;
    const m = vueltaConUnoQueSale(por36, jaz110, "EC-AAX", 0, true, "la salida");
    expect(m.coche).toBe("");
    expect(m.contacto).toBe("");
    expect(m.retirados).toEqual([]);
    expect(m.llego).toBe(true);
    // Y se cruzan de verdad: del 5, donde salía antes, no pasaba a menos de 440 m de ti.
    expect(m.masCerca).toBeLessThan(100);
  });
});

/*
 * **Y no entras en tu puesto mientras empujan al de al lado** (H148). En Tenerife Sur hay tres parejas de puestos
 * que se pueden ocupar a la vez pero en las que no se maniobra a la vez: «Simultaneous arrival/departure manoeuvres
 * from adjacent stands J1 and G2, G9 and G10 and G10 and H37 are incompatible» (AD 2-GCTS, casilla 20.3.2.1). Por la
 * 25, el JAZ 90, que llega a pasarela como en el juego (`deContacto`), vuelve al J1, y el reactor del tráfico, que no
 * coge tu puesto (`tuPuesto`), sale del de al lado, el G2. Si le empujan mientras vuelves, lo que barre no llega a tu
 * raya, y el señalero te metía en el J1 con el tractor empujando en el G2: con el «rodando» a los 50 s de dejar tú la
 * pista, a diez metros de la parada. Lo de verdad es lo que hace el tráfico (H98): esperar en la calle, antes de los
 * metros de entrar, con la raya cortada, la barra roja y el coche parado; y no echar a andar hasta que el que sacaron
 * se ha ido de su puesto, que arranca a rodar por la calle de delante (en las de 40, 60 y 70 s se quedaban mirándose
 * hasta que la red de los atascos lo quitaba). Ver `antesDeEntrar` en `plan-de-vuelo.ts`.
 */
describe("y no entras en tu puesto con el de al lado empujando", () => {
  const sur = SCENARIOS.find((e) => e.id === "tenerife-sur")!;
  const por25 = cabeceras(sur).find((e) => Math.round(e.runway.heading) === 249)!;
  const jaz90 = AIRCRAFT.find((a) => a.id === "jaz-90")!;

  it.each([30, 40, 50, 70, 100])(
    "Tenerife Sur por la 25: vuelves al J1 y al del G2 le empujan a los %i s; esperas en la calle hasta que se va",
    (anuncio) => {
      const m = vueltaConUnoQueSale(por25, jaz90, "EC-AAX", anuncio, true, "la salida", false, true);
      const dice = JSON.stringify({ ...m, repartos: [...m.repartos] });
      expect(m.puesto, dice).toBe("J1");
      // Que le empujaron mientras volvías, desde antes de los metros de entrar: si no, no es el caso.
      expect(m.alLado?.quien, dice).toBe("EC-AAX");
      expect(m.alLado!.alEmpezar, dice).toBeGreaterThan(ENTRANDO_EN_SU_PUESTO + 50);
      // No entras en esos metros mientras le empujan, ni el coche.
      expect(m.alLado!.loMenos, dice).toBeGreaterThanOrEqual(ENTRANDO_EN_SU_PUESTO);
      expect(m.alLado!.coche, dice).toBeGreaterThanOrEqual(ENTRANDO_EN_SU_PUESTO - 1);
      // Y se ve: la raya cortada con la barra roja; y se dice, que es darle paso.
      expect(m.alLado!.barra, dice).toBe(true);
      expect(m.alLado!.dandoPasoA, dice).toBe("EC-AAX");
      expect(m.barraSinCorte, dice).toBe("");
      // Y luego nadie dentro de nadie, nadie retirado, y se llega.
      expect(m.coche, dice).toBe("");
      expect(m.contacto, dice).toBe("");
      expect(m.retirados, dice).toEqual([]);
      expect(m.llego, dice).toBe(true);
    },
  );
});

/*
 * **Y entre ellos, lo mismo.** Cada uno del tráfico miraba solo a quien juega,
 * así que dos de ellos rodaban uno a través de otro: el que llega a su puesto
 * por la R y el que sale por ella hacia la E3, de frente. Aquí, sin nadie
 * jugando, uno aterriza con permiso y rueda a su puesto, y el otro sale a
 * rodar a cada rato: ninguno se mete en el otro, ninguno se retira por
 * atasco, y los dos acaban lo suyo.
 */
/*
 * Por la 12 de Los Rodeos ya no se cruzan: el que sale entra por la E-1 y
 * rueda hacia el oeste, como el que llega a su puesto. Se miran la 30 y las
 * dos de Guaraní, donde sí se cruzan.
 */
describe("y entre los del tráfico", () => {
  for (const [id, viento, nombre] of [
    ["tenerife-norte", 290, "Los Rodeos por la 30"],
    ["guarani", 0, "Guaraní por la 05"],
    ["guarani", 180, "Guaraní por la 23"],
  ] as const) {
    it(`${nombre}: el que llega y el que sale no se meten uno en otro`, () => {
      const campo = SCENARIOS.find((e) => e.id === id)!;
      const esc = conViento(campo, { ...TIEMPO_DE_CASA, vientoDe: viento, vientoKt: 15 });
      const aero = esc.aerodrome as Aerodrome;
      const pista = esc.runway;
      const cota = aero.elevationM ?? 0;
      const suelo = sueloDelTrafico(aero, pista, aero.runways[0]?.widthM ?? 45);
      const mal: string[] = [];
      let cruces = 0;
      for (let sale = 0; sale <= 180; sale += 15) {
        const trafico = crearTrafico(pista, cota, "ala-alta", "izquierda", 1, undefined, {
          tipos: tiposDelCampo(aero.id, pista.length, sinTorre(aero)),
          tierra: () => (suelo ? { suelo, alto: () => cota } : null),
        });
        // El que llega es un reactor y el que sale un turbohélice: ver `tipoDe`.
        trafico.anuncia("EC-ADX", "otro.final", true);
        let anunciado = false;
        let despega = false;
        let masCerca = Infinity;
        const antes = new Map<string, { x: number; z: number }>();
        const comoIba = new Map<string, { cedido: number; quieto: number; alto: number }>();
        for (let t = 0; t < 600; t += PASO) {
          if (!anunciado && t >= sale && !trafico.todaviaNo("EC-AAX", "otro.rodando")) {
            anunciado = true;
            trafico.anuncia("EC-AAX", "otro.rodando");
          }
          if (
            anunciado &&
            !despega &&
            trafico.dibujado("EC-AAX") &&
            !trafico.todaviaNo("EC-AAX", "torre.clearedTakeoff")
          ) {
            despega = true;
            trafico.anuncia("EC-AAX", "torre.clearedTakeoff");
          }
          trafico.paso(PASO);
          for (const q of trafico.porDentro()) comoIba.set(q.matricula, q);
          const enLasCalles = trafico.quienes().filter((q) => {
            const previo = antes.get(q.matricula);
            antes.set(q.matricula, { x: q.x, z: q.z });
            const mueve = previo ? Math.hypot(q.x - previo.x, q.z - previo.z) : 0;
            return q.y - cota < 5 && !q.enLaPista && mueve / PASO < CORRIENDO;
          });
          const [a, b] = enLasCalles;
          if (a && b) {
            const d = Math.hypot(a.x - b.x, a.z - b.z);
            masCerca = Math.min(masCerca, d);
            const juntos = (TIPOS[a.tipo].envergadura + TIPOS[b.tipo].envergadura) / 2;
            if (d < juntos)
              mal.push(
                `saliendo a los ${sale} s: ${a.matricula} y ${b.matricula} a ${d.toFixed(1)} m, t=${t.toFixed(1)}`,
              );
          }
          for (const [m, como] of comoIba)
            if (!trafico.dibujado(m)) {
              if (
                como.alto < 5 &&
                (como.cedido >= RETIRADO_POR_ATASCO || como.quieto >= RETIRADO_POR_ATASCO)
              )
                mal.push(`saliendo a los ${sale} s: ${m} retirado por atasco a los ${t.toFixed(0)} s`);
              comoIba.delete(m);
            }
        }
        if (masCerca < 300) cruces++;
        trafico.dispose();
      }
      expect(mal.slice(0, 5)).toEqual([]);
      // Y hubo cruces de verdad que mirar, no dos aviones en dos sitios.
      expect(cruces).toBeGreaterThan(0);
    }, 120_000);
  }
});

/*
 * **Y en cada campo, con la pista ya dejada**, que es donde estaba Enrique: el
 * que sale empieza a rodar cuando ya vas por las calles, a varias horas.
 *
 * Contando desde la toma salía además otro caso, que no es este y ya estaba
 * antes: en los campos pequeños con una sola salida —Concepción, Pilar,
 * Mariscal Estigarribia— el que sale llega a su doble raya, que está en la
 * calle por la que tienes que dejar la pista, mientras aterrizas. Ni él entra
 * en la pista, que es tuya, ni tú la dejas, que está él; y a los setenta y
 * cinco segundos tu raya deja de esperarle y pasas a su lado. Eso no se
 * arregla en la calle sino en la torre —no se deja rodar a la doble raya de
 * tu salida a quien no va a despegar antes de que llegues, como ya hace en
 * los de una sola calle con `Momento.calleOcupada`—, y queda por hacer.
 */
describe("y en cada campo con calles, por las dos cabeceras", () => {
  it("hay campos que mirar", () => {
    expect(CAMPOS.length).toBeGreaterThanOrEqual(15);
  });

  for (const esc0 of CAMPOS) {
    it(`${esc0.id}: nadie de frente, nadie dentro, nadie retirado y se llega al puesto`, () => {
      const mal: string[] = [];
      for (const esc of cabeceras(esc0)) {
        const avion = elMasGrande(esc);
        for (const [matricula, anuncio] of [
          ["EC-AAX", 0],
          ["EC-ABX", 10],
          ["EC-ACX", 25],
          ["EC-ADX", 40],
          ["EC-AAX", 60],
          ["EC-ABX", 90],
        ] as const) {
          const m = vueltaConUnoQueSale(
            esc,
            avion,
            matricula,
            anuncio,
            !ENTORNO.OGA_SIN_REGLA,
            "la salida",
          );
          const donde = `${esc0.id} ${Math.round(esc.runway.heading)}° ${avion.id} ${matricula} a ${anuncio} s de dejar la pista`;
          if (ENTORNO.OGA_TRAZA)
            console.log(
              `${donde}: llegó ${m.llego}, más cerca ${m.masCerca.toFixed(1)} / ${m.separacion.toFixed(1)}, de frente ${m.deFrente.toFixed(1)} s, repartos ${[...m.repartos].join(",")}`,
            );
          if (!m.rodo) continue;
          if (m.deFrente > PARADOS_DE_FRENTE)
            mal.push(`${donde}: ${m.deFrente.toFixed(1)} s parados de frente`);
          if (m.contacto) mal.push(`${donde}: ${m.contacto}`);
          if (m.seMetio) mal.push(`${donde}: se te metió ${m.seMetio} veces`);
          if (m.coche) mal.push(`${donde}: el coche ${m.coche}`);
          for (const r of m.retirados) mal.push(`${donde}: retirado por atasco ${r}`);
          if (!m.llego) mal.push(`${donde}: no llegó al puesto`);
          if (m.barraSinCorte) mal.push(`${donde}: barra roja sin corte, ${m.barraSinCorte}`);
        }
      }
      expect(mal).toEqual([]);
    }, 240_000);
  }
});

/**
 * **La condicional, detrás del que aterriza** (H115).
 *
 * En Pettirossi, con el JAZ 20 saliendo por una intersección, la roja duraba
 * 177 s: uno que viene a aterrizar no deja salir, toca, pasa por delante y
 * rueda uno o dos kilómetros hasta su salida, y la torre esperaba a que la
 * dejara. Lo que hace una torre en cuanto ha pasado por delante es la
 * autorización condicional —«behind the landing traffic, line up and wait,
 * behind»— y el despegue cuando la deja, con las condiciones del Doc 4444
 * (capítulo 12): un solo movimiento como condición, el primero que pasa por
 * delante, y nadie más con la pista antes que tú.
 *
 * Primero la decisión, con una frecuencia y un dibujo hechos a mano; después
 * el «ya ha pasado por delante» con el tráfico de verdad de Pettirossi, y la
 * roja de los campos con torre, antes y después.
 */
import { describe, expect, it } from "vitest";
import { Frecuencia } from "./radio";
import { TurnoDePista, type DibujoDelTurno } from "./turno-de-pista";
import { luzDeLaSalida } from "./luz-de-la-salida";
import { crearTrafico, PASADO_POR_DELANTE, tiposDelCampo } from "../world/trafico";
import { sueloDelTrafico } from "../world/suelo-del-trafico";
import { SCENARIOS } from "../world/scenarios";
import type { Aerodrome } from "../world/aerodrome";
import { delante, enEjesDePista, traves } from "../world/rumbo";
import { desplazadoDe } from "../world/umbral-desplazado";

const PASO = 0.5;

// ── La decisión ──────────────────────────────────────────────────────────

interface Escena {
  /** Quién ocupa la pista en la frecuencia, y con qué orden. */
  ocupan: { matricula: string; orden: string }[];
  /** Quiénes están en la frecuencia. */
  matriculas: string[];
  /** Encima de la pista en el dibujo. */
  encima: string[];
  /** Los que vuelan la final, con lo que les falta. */
  enFinal: Record<string, number>;
  /** Si el que aterriza ya pasó por delante de tu sitio. */
  pasado: boolean;
  /** A cuánto está de ti, m. */
  lejos?: number;
}

function turnoCon(e: Escena, extra: { afis?: boolean; sinRadio?: boolean; vista?: number } = {}) {
  // Lo que el turno le pregunta a la frecuencia, y nada más.
  const radio = {
    get ocupanLaPista() {
      return e.ocupan;
    },
    get pistaOcupada() {
      return e.ocupan.length > 0;
    },
    alguienEnLaCalle: false,
    get matriculas() {
      return e.matriculas;
    },
    vaASalir: () => false,
    quienEstaEnLaCalle: () => null,
    quienViene: () => null,
  } as unknown as Frecuencia;
  const dibujo: DibujoDelTurno = {
    anuncia: () => {},
    paso: () => [],
    todaviaNo: () => false,
    enFinal: (m) => e.enFinal[m] ?? null,
    ocupanLaPista: () => e.encima,
    pasoPorDelante: (_m, _x, _z, vista = Infinity) => e.pasado && (e.lejos ?? 0) <= vista,
  };
  return new TurnoDePista({
    radio,
    boca: { retirar: () => {}, espera: () => false, esperaAlguna: () => false },
    trafico: () => dibujo,
    torre: () => true,
    privado: () => false,
    alUmbral: () => Infinity,
    alto: () => 0,
    enTierra: () => true,
    tuSitio: () => ({ x: 0, z: 0 }),
    afis: () => extra.afis ?? false,
    vista: () => extra.vista ?? 10000,
    sinRadio: () => extra.sinRadio ?? false,
    decirAOtro: () => null,
    autorizarte: () => {},
    mandarteAlAire: () => {},
  });
}

/** El de Pettirossi: ZP-ODP rodando por la pista, ya por delante de tu intersección. */
function rodandoDelante(): Escena {
  return {
    ocupan: [{ matricula: "ZP-ODP", orden: "torre.clearedLand" }],
    matriculas: ["ZP-ODP"],
    encima: ["ZP-ODP"],
    enFinal: {},
    pasado: true,
  };
}

describe("la condicional detrás del que aterriza: cuándo se da", () => {
  it("sale con él solo en la pista y ya pasado por delante de tu punto de espera", () => {
    const e = rodandoDelante();
    const turno = turnoCon(e);
    expect(turno.pistaDeOtros, "la roja la sigue sujetando él").toBe(true);
    expect(turno.condicionalDetrasDe).toBe("ZP-ODP");
    turno.mirarLaCondicional("esperando");
    expect(turno.esperasDetrasDe).toBe("ZP-ODP");
    // Y con ella, la frecuencia deja hablar al que aterriza en el eje: su «pista libre».
    expect(turno.esperandoLaPista("alineando")).toBe(true);
  });

  it("y se queda hasta que él deja la pista, en la frecuencia y en el dibujo", () => {
    const e = rodandoDelante();
    const turno = turnoCon(e);
    turno.mirarLaCondicional("esperando");
    turno.mirarLaCondicional("autorizado");
    turno.mirarLaCondicional("alineando");
    expect(turno.esperasDetrasDe).toBe("ZP-ODP");
    // Fuera del asfalto pero sin su «pista libre» todavía: sigue siendo suya.
    e.encima = [];
    turno.mirarLaCondicional("alineando");
    expect(turno.esperasDetrasDe).toBe("ZP-ODP");
    e.ocupan = [];
    turno.mirarLaCondicional("alineando");
    expect(turno.esperasDetrasDe).toBeNull();
    expect(turno.esperandoLaPista("alineando")).toBe(false);
  });

  it("no sale antes de que haya pasado por delante de tu punto de espera", () => {
    const e = { ...rodandoDelante(), pasado: false };
    const turno = turnoCon(e);
    expect(turno.condicionalDetrasDe).toBeNull();
    turno.mirarLaCondicional("esperando");
    expect(turno.esperasDetrasDe).toBeNull();
  });

  it("no sale con un segundo avión en final corta, cante o no su final", () => {
    // Volando la final, todavía sin cantarla.
    const callado = { ...rodandoDelante(), matriculas: ["ZP-ODP", "ZP-BCD"], enFinal: { "ZP-BCD": 40 } };
    expect(turnoCon(callado).condicionalDetrasDe).toBeNull();
    // Y cantándola: también ocupa la pista en la frecuencia.
    const cantando = {
      ...callado,
      ocupan: [...callado.ocupan, { matricula: "ZP-BCD", orden: "otro.final" }],
    };
    expect(turnoCon(cantando).condicionalDetrasDe).toBeNull();
  });

  it("ni con otro alineado o encima de la pista, ni en un AFIS, ni sin radio", () => {
    const alineado = {
      ...rodandoDelante(),
      matriculas: ["ZP-ODP", "ZP-EFG"],
      ocupan: [
        { matricula: "ZP-ODP", orden: "torre.clearedLand" },
        { matricula: "ZP-EFG", orden: "torre.lineUpWait" },
      ],
    };
    expect(turnoCon(alineado).condicionalDetrasDe).toBeNull();
    const encima = { ...rodandoDelante(), encima: ["ZP-ODP", "ZP-EFG"] };
    expect(turnoCon(encima).condicionalDetrasDe).toBeNull();
    expect(turnoCon(rodandoDelante(), { afis: true }).condicionalDetrasDe).toBeNull();
    expect(turnoCon(rodandoDelante(), { sinRadio: true }).condicionalDetrasDe).toBeNull();
  });

  it("ni sin verle: con niebla, a más de la visibilidad del campo", () => {
    const lejos = { ...rodandoDelante(), lejos: 1400 };
    expect(turnoCon(lejos, { vista: 800 }).condicionalDetrasDe).toBeNull();
    expect(turnoCon(lejos, { vista: 5000 }).condicionalDetrasDe).toBe("ZP-ODP");
  });

  it("y si llega otro a la final antes de que la pista sea tuya, ya no vale", () => {
    const e = rodandoDelante();
    const turno = turnoCon(e);
    turno.mirarLaCondicional("esperando");
    expect(turno.esperasDetrasDe).toBe("ZP-ODP");
    e.matriculas = ["ZP-ODP", "ZP-BCD"];
    e.enFinal = { "ZP-BCD": 60 };
    turno.mirarLaCondicional("esperando");
    expect(turno.esperasDetrasDe).toBeNull();
  });

  it("la lámpara destella mientras tanto, y la verde fija llega cuando él la deja", () => {
    expect(luzDeLaSalida("autorizado", true, false, true)).toBe("rodar");
    expect(luzDeLaSalida("alineando", true, false, true)).toBe("rodar");
    expect(luzDeLaSalida("alineando", true, false, false)).toBe("verde");
    // Y la roja de la doble raya sigue siendo la roja.
    expect(luzDeLaSalida("esperando", false, false, true)).toBe("roja");
  });
});

// ── «Ya ha pasado por delante», con el tráfico de verdad ──────────────────

function dados(semilla: number): () => number {
  let x = semilla >>> 0;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

const CON_TORRE = SCENARIOS.filter(
  (e) => e.aerodrome && !e.aerodrome.privado && e.aerodrome.taxiways.length,
);

/** Un sitio a `along` m del centro de la pista y `across` m a un lado. */
function sitioEn(esc: (typeof CON_TORRE)[number], along: number, across: number) {
  const p = esc.runway;
  const [fx, fz] = delante(p.heading);
  const [tx, tz] = traves(p.heading);
  return { x: p.x + fx * along + tx * across, z: p.z + fz * along + tz * across };
}

/**
 * El aeropuerto como en `roja-de-verdad.test.ts`, con lo que mira la
 * condicional: quién está encima de la pista y si el que aterriza ha pasado
 * por delante de `donde`, tu punto de espera.
 */
function aeropuerto(esc: (typeof CON_TORRE)[number], semilla: number, donde: { x: number; z: number }) {
  const aero = esc.aerodrome as Aerodrome;
  const pista = esc.runway;
  const cota = aero.elevationM ?? 0;
  const ancho = aero.runways[0]?.widthM ?? 45;
  const suelo = sueloDelTrafico(aero, pista, ancho);
  const radio = new Frecuencia(dados(semilla), aero.id);
  const trafico = crearTrafico(pista, cota, "ala-alta", "izquierda", 1, undefined, {
    tipos: tiposDelCampo(aero.id, pista.length),
    tierra: () => (suelo ? { suelo, alto: () => cota } : null),
  });
  const dibujo: DibujoDelTurno = {
    anuncia: (m, c, p) => trafico.anuncia(m, c, p),
    paso: (dt) => trafico.paso(dt),
    todaviaNo: (m, c) => trafico.todaviaNo(m, c),
    enFinal: (m) => trafico.enFinal(m),
    ocupanLaPista: () => trafico.ocupanLaPista(),
    pasoPorDelante: (m, x, z) => trafico.pasoPorDelante(m, x, z),
  };
  const turno = new TurnoDePista({
    radio,
    boca: { retirar: () => {}, espera: () => false, esperaAlguna: () => false },
    trafico: () => dibujo,
    torre: () => true,
    privado: () => false,
    alUmbral: () => Infinity,
    alto: () => 1000,
    enTierra: () => true,
    tuSitio: () => donde,
    decirAOtro: () => null,
    autorizarte: () => {},
    mandarteAlAire: () => {},
  });
  const oir = (fase: string) => turno.oir(PASO, { fase, deDia: true, instructorHablando: false });
  return { aero, radio, trafico, turno, oir };
}

const PETTIROSSI = CON_TORRE.find((e) => e.id === "pettirossi")!;
const UMBRAL = -PETTIROSSI.runway.length / 2 + desplazadoDe(PETTIROSSI.runway);
/** El punto de espera de la cabecera, antes del umbral, y uno de intersección, a 900 m de él. */
const CABECERA = sitioEn(PETTIROSSI, UMBRAL - 30, 80);
const INTERSECCION = sitioEn(PETTIROSSI, UMBRAL + 900, 80);

describe("la condicional detrás del que aterriza: «ya ha pasado por delante»", () => {
  it("desde la cabecera, no con él todavía en el aire; desde una intersección, no antes de pasarla", () => {
    let vistos = 0;
    let trasTocarDesdeLaCabecera = 0;
    let antesDeLaInterseccion = 0;
    let pasadaLaInterseccion = 0;
    for (let semilla = 1; semilla <= 40; semilla++) {
      const a = aeropuerto(PETTIROSSI, semilla, CABECERA);
      let quien: string | null = null;
      for (let t = 0; t < 1500 && !quien; t += PASO) {
        a.oir("rodando");
        quien = a.radio.ocupanLaPista.find((o) => o.orden === "torre.clearedLand")?.matricula ?? null;
      }
      if (!quien) {
        a.trafico.dispose();
        continue;
      }
      vistos++;
      for (let t = 0; t < 400; t += PASO) {
        a.oir("esperando");
        const dentro = a.trafico.porDentro().find((q) => q.matricula === quien);
        const fuera = a.trafico.quienes().find((q) => q.matricula === quien);
        if (!dentro || !fuera || dentro.camino !== "llegada" || dentro.toca === null) break;
        const enElAire = dentro.recorrido < dentro.toca;
        const desdeLaCabecera = a.trafico.pasoPorDelante(quien, CABECERA.x, CABECERA.z);
        const desdeLaInterseccion = a.trafico.pasoPorDelante(quien, INTERSECCION.x, INTERSECCION.z);
        const suyo = enEjesDePista(fuera.x, fuera.z, PETTIROSSI.runway.x, PETTIROSSI.runway.z, PETTIROSSI.runway.heading).along;
        if (enElAire) {
          expect(desdeLaCabecera, `semilla ${semilla}, ${quien} en el aire a los ${t} s`).toBe(false);
          expect(a.turno.condicionalDetrasDe, `semilla ${semilla}, a los ${t} s`).toBeNull();
        } else if (desdeLaCabecera) trasTocarDesdeLaCabecera++;
        expect(desdeLaInterseccion, `semilla ${semilla}, a los ${t} s`).toBe(
          !enElAire && dentro.recorrido < (dentro.fuera ?? Infinity) - 0.5 && suyo > UMBRAL + 900 + PASADO_POR_DELANTE,
        );
        if (!enElAire && !desdeLaInterseccion) antesDeLaInterseccion++;
        if (desdeLaInterseccion) pasadaLaInterseccion++;
      }
      a.trafico.dispose();
    }
    expect(vistos, "aterrizajes vistos").toBeGreaterThan(5);
    expect(trasTocarDesdeLaCabecera, "desde la cabecera, ya en el suelo").toBeGreaterThan(0);
    expect(antesDeLaInterseccion, "en el suelo y todavía sin pasar la intersección").toBeGreaterThan(0);
    expect(pasadaLaInterseccion, "pasada la intersección").toBeGreaterThan(0);
  });
});

// ── La roja, antes y después ─────────────────────────────────────────────

/** Lo que tarda la torre en mirarte en la raya. Ver `TORRE_TARDA` en `vuelo.ts`. */
const TORRE_TARDA = 2.2;

/**
 * Rueda un rato y espera en la doble raya hasta la verde —o, con la
 * condicional, hasta poder alinearse detrás—; devuelve la espera.
 */
function esperar(a: ReturnType<typeof aeropuerto>, rodar: number, conCondicional: boolean): number {
  for (let t = 0; t < rodar; t += PASO) a.oir("rodando");
  let libre = 0;
  let t = 0;
  while (libre <= TORRE_TARDA && t < 1200) {
    a.oir("esperando");
    a.turno.mirarLaCondicional("esperando");
    const sujeta = a.turno.pistaDeOtros && !(conCondicional && a.turno.esperasDetrasDe !== null);
    libre = sujeta ? 0 : libre + PASO;
    t += PASO;
  }
  return t;
}

describe("la condicional detrás del que aterriza: la roja", () => {
  it("en Pettirossi, desde la cabecera y desde una intersección, ninguna roja sube y las de quien rueda delante bajan", () => {
    const lineas: string[] = [];
    for (const [nombre, donde] of [
      ["cabecera", CABECERA],
      ["intersección", INTERSECCION],
    ] as const) {
      const antes: number[] = [];
      const despues: number[] = [];
      for (let semilla = 1; semilla <= 120; semilla++) {
        const rodar = 20 + dados(semilla * 7919)() * 600;
        for (const [con, lista] of [
          [false, antes],
          [true, despues],
        ] as const) {
          const a = aeropuerto(PETTIROSSI, semilla, donde);
          lista.push(esperar(a, rodar, con));
          a.trafico.dispose();
        }
      }
      let acortadas = 0;
      let ahorro = 0;
      for (let i = 0; i < antes.length; i++) {
        expect(despues[i]!, `${nombre}, semilla ${i + 1}`).toBeLessThanOrEqual(antes[i]!);
        if (despues[i]! < antes[i]!) acortadas++;
        ahorro = Math.max(ahorro, antes[i]! - despues[i]!);
      }
      const max = (xs: number[]) => Math.max(...xs);
      lineas.push(
        `${nombre}: la más larga ${max(antes)} s → ${max(despues)} s, ${acortadas} de ${antes.length} más cortas, hasta ${ahorro} s menos`,
      );
      expect(acortadas, nombre).toBeGreaterThan(0);
    }
    console.log(`  la roja en Pettirossi (120 frecuencias): ${lineas.join(" · ")}`);
  });
});

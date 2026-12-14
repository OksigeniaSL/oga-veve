/**
 * **Las ondas de montaña** (#35, H253): la cresta de campana da la solución de
 * Queney, con la onda que se tumba hacia barlovento al subir; con `N = 0` no
 * queda nada que sumar a la ladera; a sotavento de un monte ancho, a la altura
 * de crucero de la avioneta, hay una subida y una bajada que la ladera sola no
 * tiene; sin viento, nada; y la cuenta se hace una vez, no cada fotograma.
 * Y el rotor (H255): bajo la primera cresta a sotavento de una cresta empinada,
 * no a barlovento; sin estabilidad, sin viento o con menos de quince nudos,
 * ninguno; y bajo un monte ancho y redondo, tampoco, porque le falta la onda
 * atrapada.
 */
import { describe, expect, it, vi } from "vitest";
import { AIRE_ESTANDAR, aireDelParte, frecuenciaDeFlotabilidad } from "./atmosphere";
import { pendienteAlisada, subidaDeLadera } from "./ladera";
import {
  NIVELES_POR_PASO,
  OndasDeMontana,
  TROZOS_DEL_ESPECTRO,
  REJILLA_DEL_JUEGO,
  SACUDE_EL_ROTOR,
  capaDeAbajo,
  inversionDelDia,
  saltoHidraulico,
  type Inversion,
  type RejillaDeOndas,
} from "./ondas";

/** La cresta de campana, norte-sur: medio kilómetro de alto y diez de semianchura. */
const H = 500;
const A = 10000;
const cresta = (x: number): number => (H * A * A) / (x * x + A * A);
/** Del oeste al este, diez metros por segundo, con la `N` de libro. */
const U = 10;
const N = 0.01;
const L = N / U;

/**
 * **Queney (1948)**, lo que sube el aire hidrostático sobre la cresta de
 * campana: `w = U·∂η/∂x` con `η = h₀·a·(a·cos ℓz − x·sen ℓz)/(x² + a²)`.
 */
const queney = (x: number, z: number): number =>
  (-U * H * A * ((A * A - x * x) * Math.sin(L * z) + 2 * A * x * Math.cos(L * z))) /
  (x * x + A * A) ** 2;
/** Lo mismo con `N = 0`, el flujo potencial: la cresta ensanchada en `z`. Ver `ladera.test.ts`. */
const potencial = (x: number, z: number): number =>
  (-2 * U * H * A * (A + z) * x) / (x * x + (A + z) ** 2) ** 2;

/** Una rejilla para la cresta: 256 km de lado a un kilómetro, y un nivel cada octavo de onda. */
const REJILLA_DE_PRUEBA: RejillaDeOndas = {
  lado: 256,
  paso: 1000,
  entreNiveles: Math.PI / (8 * L),
  niveles: 41,
};
/** Las alturas de un cuarto, media y tres cuartos de onda: `ℓz` = π/2, π y 3π/2. */
const ALTURAS = [4, 8, 12].map((k) => k * REJILLA_DE_PRUEBA.entreNiveles);

const conLaCresta = (hidrostatica: boolean): OndasDeMontana => {
  const o = new OndasDeMontana((x) => cresta(x), REJILLA_DE_PRUEBA, hidrostatica);
  o.calcularYa(0, 0, U, 0, N);
  return o;
};

describe("la onda sobre la cresta de campana", () => {
  it("da la solución de Queney con el aire hidrostático, a un cuarto, media y tres cuartos de onda", () => {
    const o = conLaCresta(true);
    for (const z of ALTURAS) {
      let peor = 0;
      for (let x = -40000; x <= 40000; x += 1000) {
        // Lo que se guarda es lo que la estabilidad añade a la ladera.
        peor = Math.max(peor, Math.abs(o.vertical(x, 0, z) - (queney(x, z) - potencial(x, z))));
      }
      // La amplitud es U·h₀/a = 0,5 m/s: dentro del 6 %.
      expect(peor, `a ${z.toFixed(0)} m`).toBeLessThan(0.03);
    }
  });

  it("y la línea de corriente sube lo que dice Queney: η, con la onda tumbada hacia barlovento", () => {
    /*
     * `η` pesa más que `w` las ondulaciones largas, y la cresta de la rejilla
     * no es infinita: se funde hacia el borde. Esa diferencia se mide y se
     * parte por dos cada vez que se dobla la rejilla —a media onda, 62, 33 y
     * 15 m con 256, 512 y 1024 km de lado—: con 512, dentro del 8 %.
     */
    const o = new OndasDeMontana((x) => cresta(x), { ...REJILLA_DE_PRUEBA, lado: 512, niveles: 13 }, true);
    o.calcularYa(0, 0, U, 0, N);
    /** `η = h₀·a·(a·cos ℓz − x·sen ℓz)/(x² + a²)`. */
    const eta = (x: number, z: number): number =>
      (H * A * (A * Math.cos(L * z) - x * Math.sin(L * z))) / (x * x + A * A);
    for (const z of [REJILLA_DE_PRUEBA.entreNiveles, ...ALTURAS]) {
      let peor = 0;
      for (let x = -40000; x <= 40000; x += 1000) {
        peor = Math.max(peor, Math.abs(o.desplazamiento(x, 0, z) - eta(x, z)));
      }
      expect(peor, `a ${z.toFixed(0)} m`).toBeLessThan(0.08 * H);
    }
    // A un cuarto de onda, encima de la cresta, ni sube ni baja; sube a barlovento y baja a sotavento.
    const cuarto = ALTURAS[0]!;
    expect(Math.abs(o.desplazamiento(0, 0, cuarto))).toBeLessThan(10);
    expect(Math.abs(o.desplazamiento(-A, 0, cuarto) - H / 2)).toBeLessThan(10);
    expect(Math.abs(o.desplazamiento(A, 0, cuarto) + H / 2)).toBeLessThan(10);
  });

  it("con la relación entera, la del juego, casi lo mismo: el monte es ancho frente a U/N", () => {
    const o = conLaCresta(false);
    for (const z of ALTURAS) {
      for (let x = -40000; x <= 40000; x += 1000) {
        expect(Math.abs(o.vertical(x, 0, z) - (queney(x, z) - potencial(x, z)))).toBeLessThan(0.08);
      }
    }
  });

  it("se tumba hacia barlovento al subir: la bajada más fuerte pasa de sotavento a encima y a barlovento", () => {
    const o = conLaCresta(false);
    const dondeBajaMas = (z: number): { x: number; w: number } => {
      let mejor = { x: 0, w: Infinity };
      for (let x = -30000; x <= 30000; x += 1000) {
        // La onda entera: lo que suma la estabilidad más lo de la ladera.
        const w = o.vertical(x, 0, z) + potencial(x, z);
        if (w < mejor.w) mejor = { x, w };
      }
      return mejor;
    };
    // A ras de suelo, a sotavento: x = a/√3 en Queney.
    const abajo = dondeBajaMas(REJILLA_DE_PRUEBA.entreNiveles);
    const medio = dondeBajaMas(ALTURAS[0]!);
    const arriba = dondeBajaMas(ALTURAS[1]!);
    expect(abajo.x).toBeGreaterThan(3000);
    expect(Math.abs(medio.x)).toBeLessThanOrEqual(1000);
    expect(arriba.x).toBeLessThan(-3000);
    // Y a un cuarto de onda, encima de la cresta, baja U·h₀/a: medio metro por segundo.
    expect(medio.w).toBeCloseTo(-(U * H) / A, 1);
  });

  it("con N = 0 no hay nada que sumar: la ladera es la de siempre", () => {
    const o = new OndasDeMontana((x) => cresta(x), REJILLA_DE_PRUEBA);
    o.calcularYa(0, 0, U, 0, 0);
    for (const z of ALTURAS) {
      for (let x = -40000; x <= 40000; x += 5000) {
        expect(o.vertical(x, 0, z)).toBe(0);
        // Y sin estabilidad no hay onda que suba la línea de corriente: nada que haga nube.
        expect(o.desplazamiento(x, 0, z)).toBe(0);
      }
    }
    expect(o.paso(5000, 0, 3000, 3000, false, U, 0, 0)).toBe(0);
  });
});

/** Un monte ancho y redondo como el del Teide: dos kilómetros de alto y diez de radio. */
const ALTO_DEL_MONTE = 2000;
const RADIO_DEL_MONTE = 10000;
const monte = (x: number, z: number): number =>
  ALTO_DEL_MONTE * Math.exp(-(x * x + z * z) / (RADIO_DEL_MONTE * RADIO_DEL_MONTE));

describe("a sotavento de un monte ancho", () => {
  const nTipo = frecuenciaDeFlotabilidad(3000);
  const onda = new OndasDeMontana(monte);
  onda.calcularYa(0, 0, U, 0, nTipo);
  /** A lo largo del viento, de la cima a cuarenta kilómetros a sotavento, a tres mil metros. */
  const linea = Array.from({ length: 41 }, (_, i) => i * 1000);
  const alto = 3000;

  const ladera = (x: number, alto: number): number => {
    const g = pendienteAlisada((a, b) => monte(a, b), x, 0, alto - monte(x, 0), { x: 0, z: 0 });
    return subidaDeLadera(g, U, 0);
  };
  const conOnda = (x: number, alto: number): number =>
    ladera(x, alto) + onda.aire(x, 0, alto, alto - monte(x, 0), U, 0, nTipo);

  it("a la altura de crucero de la avioneta, a sotavento, sube donde la ladera sola solo bajaba, y luego baja", () => {
    const cerca = linea.filter((x) => x >= 3000 && x <= 15000);
    // Antes: a sotavento, el aire de la ladera solo baja.
    expect(Math.max(...cerca.map((x) => ladera(x, alto)))).toBeLessThanOrEqual(0);
    // Ahora: la onda lo levanta, más de medio metro por segundo.
    expect(Math.max(...cerca.map((x) => conOnda(x, alto)))).toBeGreaterThan(0.5);
    // Y detrás de la subida, la bajada de la onda, que se suma a la de la ladera.
    const detras = linea.filter((x) => x >= 9000 && x <= 15000);
    expect(Math.min(...detras.map((x) => onda.aire(x, 0, alto, alto - monte(x, 0), U, 0, nTipo)))).toBeLessThan(-0.3);
  });

  it("y lejos, a más de treinta kilómetros, casi nada: el monte redondo reparte la onda hacia los lados", () => {
    const lejos = linea.filter((x) => x >= 30000);
    expect(Math.max(...lejos.map((x) => Math.abs(onda.aire(x, 0, alto, alto - monte(x, 0), U, 0, nTipo))))).toBeLessThan(0.15);
  });

  it("pegado a la ladera de barlovento sigue mandando la ladera: sube", () => {
    // A cien metros del suelo, a seis kilómetros de la cima por barlovento.
    const x = -6000;
    const alto = monte(x, 0) + 100;
    expect(ladera(x, alto)).toBeGreaterThan(1);
    expect(conOnda(x, alto)).toBeGreaterThan(0.9 * ladera(x, alto));
    /*
     * Y ni sin el fundido baja: a esa altura se está en la capa que rodea el
     * monte, por debajo de lo que levanta la onda. Sin esa capa, la cuenta
     * lineal daba ahí una bajada (medido, de 1,6 a −0,5 m/s): N·h/U ≈ 2.
     */
    expect(Math.abs(onda.vertical(x, 0, alto))).toBeLessThan(0.3);
    expect(ladera(x, alto) + onda.vertical(x, 0, alto)).toBeGreaterThan(0);
  });

  it("sin viento no hay onda, ni en tierra", () => {
    const o = new OndasDeMontana(monte);
    expect(o.paso(5000, 0, 3000, 3000, false, 0, 0, nTipo)).toBe(0);
    expect(o.listo).toBe(false);
    for (let k = 0; k < 40; k++) o.paso(5000, 0, 3000, 3000, false, U, 0, nTipo);
    expect(o.listo).toBe(true);
    expect(o.paso(5000, 0, 3000, 3000, true, U, 0, nTipo)).toBe(0);
    expect(o.paso(5000, 0, 3000, 3000, false, 0, 0, nTipo)).toBe(0);
  });
});

describe("la N de la atmósfera del juego", () => {
  it("con la tipo, 0,0109 s⁻¹ a tres mil metros; con un día caliente, menos; con el gradiente adiabático, nada", () => {
    expect(frecuenciaDeFlotabilidad(3000, AIRE_ESTANDAR)).toBeCloseTo(0.0109, 4);
    expect(frecuenciaDeFlotabilidad(0)).toBeCloseTo(0.0105, 4);
    // 27 °C en Los Rodeos, a 632 m: el gradiente del día pasa a 8,05 K/km.
    expect(frecuenciaDeFlotabilidad(3000, aireDelParte(27, 632, 1018))).toBeCloseTo(0.0077, 4);
    expect(frecuenciaDeFlotabilidad(3000, { desviacion: 50, qnh: 1013 })).toBe(0);
  });
});

describe("lo que cuesta", () => {
  it("se calcula una vez por sitio y por viento, en trozos, y no por fotograma", () => {
    const o = new OndasDeMontana(monte);
    // Los niveles, los trozos del espectro y el del rotor.
    const pasos = Math.ceil(REJILLA_DEL_JUEGO.niveles / NIVELES_POR_PASO) + TROZOS_DEL_ESPECTRO + 1;
    for (let k = 0; k < pasos; k++) o.paso(1000 * k, 0, 3000, 3000, false, U, 0, 0.011);
    expect(o.listo).toBe(true);
    expect(o.cuentas).toBe(1);
    // Cien fotogramas más, moviéndose y con el viento casi igual: ni una cuenta más.
    for (let k = 0; k < 100; k++) o.paso(20000 + 100 * k, 500, 3000, 3000, false, U + 0.5, 0.3, 0.0112);
    expect(o.cuentas).toBe(1);
    // Con el viento cambiado, otra; y mientras se hace, se sigue con la de antes.
    const antes = o.vertical(5000, 0, 3000);
    o.paso(5000, 0, 3000, 3000, false, 0, U, 0.011);
    expect(o.vertical(5000, 0, 3000)).toBe(antes);
    for (let k = 0; k < pasos; k++) o.paso(5000, 0, 3000, 3000, false, 0, U, 0.011);
    expect(o.cuentas).toBe(2);
  });

  /**
   * **El espectro del relieve, partido** (H266): muestrear el relieve, el
   * máximo alrededor, la base, la FFT y lo de cada número de onda iban en el
   * primer trozo, de 31 a 45 ms en el cuadro del salto a La Gomera con la CPU
   * ×4. Cada pieza va ahora en su paso del juego, y la cuenta da lo mismo que
   * hecha de una vez, número a número, con inversión y sin ella.
   */
  it("el espectro del relieve, una pieza por paso, y lo mismo que de una vez", () => {
    const piezas = [
      "muestrearElRelieve",
      "buscarLaCumbre",
      "ponerLaBase",
      "hacerLaFFTDelRelieve",
      "prepararLosNumerosDeOnda",
    ] as const;
    expect(piezas.length).toBe(TROZOS_DEL_ESPECTRO);
    const proto = OndasDeMontana.prototype as unknown as Record<(typeof piezas)[number], () => void>;
    for (const inv of [null, { base: 1200, grosor: 50, salto: 5 }] as const) {
      const espias = piezas.map((p) => vi.spyOn(proto, p));
      try {
        const porTrozos = new OndasDeMontana(monte);
        const enCadaPaso: number[] = [];
        for (let k = 0; k < 200 && porTrozos.cuentas === 0; k++) {
          const antes = espias.reduce((s, e) => s + e.mock.calls.length, 0);
          porTrozos.paso(0, 0, 3000, 3000, false, U, 0, 0.011, inv);
          enCadaPaso.push(espias.reduce((s, e) => s + e.mock.calls.length, 0) - antes);
        }
        expect(porTrozos.cuentas).toBe(1);
        // Cada pieza una vez, y nunca dos en el mismo paso.
        for (const e of espias) expect(e.mock.calls.length).toBe(1);
        expect(Math.max(...enCadaPaso)).toBe(1);
        const deUnaVez = new OndasDeMontana(monte);
        deUnaVez.calcularYa(0, 0, U, 0, 0.011, inv);
        for (let x = -60000; x <= 60000; x += 2500)
          for (let z = -30000; z <= 30000; z += 7500) {
            const suelo = monte(x, z);
            for (const alto of [300, 1100, 2500, 4000, 7000]) {
              const y = suelo + alto;
              expect(porTrozos.vertical(x, z, y)).toBe(deUnaVez.vertical(x, z, y));
              expect(porTrozos.desplazamiento(x, z, y)).toBe(deUnaVez.desplazamiento(x, z, y));
              expect(porTrozos.rotor(x, z, y, alto)).toBe(deUnaVez.rotor(x, z, y, alto));
              expect(porTrozos.salto(x, z, y, alto)).toBe(deUnaVez.salto(x, z, y, alto));
            }
          }
        expect(porTrozos.rotorMasFuerte).toEqual(deUnaVez.rotorMasFuerte);
      } finally {
        for (const e of espias) e.mockRestore();
      }
    }
  });
});

/**
 * **El rotor** (H255): una cresta de campana estrecha y empinada, de un
 * kilómetro de alto y medio de semianchura, con `N·a/U` = 0,5: la onda no
 * hidrostática le pone a sotavento, a ras de suelo, la primera cresta de la
 * presión, y debajo se despega el aire. Ver «El rotor» en `ondas.ts`.
 */
const ALTO_EMPINADA = 1000;
const ANCHO_EMPINADA = 500;
const empinada = (x: number): number =>
  (ALTO_EMPINADA * ANCHO_EMPINADA * ANCHO_EMPINADA) / (x * x + ANCHO_EMPINADA * ANCHO_EMPINADA);
const REJILLA_DEL_ROTOR: RejillaDeOndas = { lado: 512, paso: 100, entreNiveles: 300, niveles: 3 };
const conEmpinada = (u: number, n: number): OndasDeMontana => {
  const o = new OndasDeMontana((x) => empinada(x), REJILLA_DEL_ROTOR);
  o.calcularYa(0, 0, u, 0, n);
  return o;
};
/** Lo que sacude a treinta metros del suelo, de `desde` a `hasta` cada cien metros. */
const sacudeEntre = (o: OndasDeMontana, desde: number, hasta: number): number[] => {
  const s: number[] = [];
  for (let x = desde; x <= hasta; x += 100) s.push(o.rotor(x, 0, empinada(x) + 30, 30));
  return s;
};

describe("el rotor", () => {
  it("bajo la primera cresta a sotavento, entre el pie del monte y tres kilómetros, y no a barlovento ni lejos", () => {
    const o = conEmpinada(U, N);
    const lee = sacudeEntre(o, 100, 3000);
    // Severa: σ_w de 2,6 en el núcleo, la de Hertenstein y Kuettner.
    expect(Math.max(...lee)).toBeGreaterThan(2);
    expect(Math.max(...lee)).toBeLessThanOrEqual(SACUDE_EL_ROTOR);
    // A barlovento la presión también sube, pero no hay relieve detrás que lo haga.
    expect(Math.max(...sacudeEntre(o, -8000, 0))).toBe(0);
    expect(Math.max(...sacudeEntre(o, 6000, 20000))).toBe(0);
  });

  it("del suelo a la cumbre que lo hace: por encima de ella, nada", () => {
    const o = conEmpinada(U, N);
    const x = 1000;
    const suelo = empinada(x);
    expect(o.rotor(x, 0, suelo + 300, 300)).toBeGreaterThan(2);
    expect(o.rotor(x, 0, ALTO_EMPINADA + 50, ALTO_EMPINADA + 50 - suelo)).toBe(0);
  });

  it("sin estabilidad o sin viento, ninguno", () => {
    expect(Math.max(...sacudeEntre(conEmpinada(U, 0), -8000, 20000))).toBe(0);
    expect(Math.max(...sacudeEntre(conEmpinada(0, N), -8000, 20000))).toBe(0);
  });

  it("con menos de quince nudos, ninguno, aunque la presión de la onda llegue a la crítica", () => {
    const o = conEmpinada(7, N);
    expect(o.rotorMasFuerte.cuanto).toBeGreaterThan(1);
    expect(Math.max(...sacudeEntre(o, -8000, 20000))).toBe(0);
  });

  it("bajo el monte ancho y redondo, con veinte nudos, ninguno: sin onda atrapada, la presión se recobra despacio", () => {
    const o = new OndasDeMontana(monte);
    o.calcularYa(0, 0, 10.3, 0, frecuenciaDeFlotabilidad(3000));
    expect(o.rotorMasFuerte.cuanto).toBeLessThan(1);
    for (let x = -20000; x <= 40000; x += 500) expect(o.rotor(x, 0, monte(x, 0) + 100, 100)).toBe(0);
  });
});

/*
 * **Las ondas atrapadas en la inversión** (H256): la capa de abajo neutra, la
 * inversión fina y el aire estable encima. La cresta norte-sur, estrecha para
 * que tenga de todas las longitudes de onda, con el viento del oeste.
 */
const ALTO_BAJA = 300;
const ANCHO_BAJA = 3000;
const crestaBaja = (x: number): number => (ALTO_BAJA * ANCHO_BAJA * ANCHO_BAJA) / (x * x + ANCHO_BAJA * ANCHO_BAJA);
/** Una inversión casi sin grosor a 1200 m, con cinco grados de salto: el caso de Vosper (2004). */
const FINA: Inversion = { base: 1200, grosor: 50, salto: 5 };
const N_ARRIBA = 0.0109;
/** 256 km a un kilómetro, y un nivel cada cien metros hasta los cuatro kilómetros. */
const REJILLA_DE_LA_INVERSION: RejillaDeOndas = { lado: 256, paso: 1000, entreNiveles: 100, niveles: 41 };
const conLaInversion = (inv: Inversion | null, n = N_ARRIBA, u = U): OndasDeMontana => {
  const o = new OndasDeMontana((x) => crestaBaja(x), REJILLA_DE_LA_INVERSION);
  o.calcularYa(0, 0, u, 0, n, inv);
  return o;
};

/**
 * **La longitud de onda atrapada de dos capas**, m: la capa neutra de alto
 * `H` bajo el salto `g'` y el aire de `ℓ = N/U` encima, con la relación de
 * dispersión `k·coth(k·H) + √(k² − ℓ²) = g'/U²` (Scorer, *QJRMS* 75, 1949, con
 * la capa de abajo neutra; Vosper, *QJRMS* 130, 2004). Por bisección.
 */
const atrapadaDeScorer = (H: number, salto: number, u: number, n: number): number => {
  const gp = (9.80665 * salto) / 295;
  const l = n / u;
  const f = (k: number): number => k / Math.tanh(k * H) + Math.sqrt(Math.max(0, k * k - l * l)) - gp / (u * u);
  let lo = l * (1 + 1e-9);
  let hi = 1;
  for (let i = 0; i < 200; i++) {
    const m = (lo + hi) / 2;
    if (f(m) < 0) lo = m;
    else hi = m;
  }
  return (2 * Math.PI) / lo;
};

/** Dónde cruza `w` hacia arriba por cero, de `desde` a `hasta` a sotavento, a `z`. */
const crucesHaciaArriba = (o: OndasDeMontana, z: number, desde: number, hasta: number): number[] => {
  const cruces: number[] = [];
  let antes = o.vertical(desde, 0, z);
  for (let x = desde + 100; x <= hasta; x += 100) {
    const w = o.vertical(x, 0, z);
    if (antes < 0 && w >= 0) cruces.push(x - 100 + (100 * -antes) / (w - antes));
    antes = w;
  }
  return cruces;
};

describe("las ondas atrapadas en la inversión", () => {
  it("el tren a sotavento tiene la longitud de onda atrapada de dos capas de Scorer", () => {
    const o = conLaInversion(FINA);
    const cruces = crucesHaciaArriba(o, FINA.base, 15000, 85000);
    expect(cruces.length).toBeGreaterThan(8);
    const medida = (cruces[cruces.length - 1]! - cruces[0]!) / (cruces.length - 1);
    const analitica = atrapadaDeScorer(FINA.base, FINA.salto, U, N_ARRIBA);
    // Con este caso, 5,5 km; la inversión de la cuenta tiene cincuenta metros y no cero.
    expect(analitica).toBeGreaterThan(5000);
    expect(analitica).toBeLessThan(6000);
    expect(Math.abs(medida / analitica - 1)).toBeLessThan(0.03);
  });

  it("y la del día de las Desertas: λ ≈ 4,4 km medida en la foto del satélite, con su sondeo", () => {
    /*
     * Madeira, 24-12-2013: nueve crestas en cuarenta kilómetros en la imagen
     * MODIS, con Δθ = 8 K a 1100 m, 150 m de grosor, N = 0,010 s⁻¹ encima y
     * U = 10 m/s (Sachsperger, Serafin y Grubišić, *Front. Earth Sci.* 3:70,
     * 2015). Medido: 4,52 km.
     */
    const desertas: Inversion = { base: 1100, grosor: 150, salto: 8 };
    const o = conLaInversion(desertas, 0.01);
    const cruces = crucesHaciaArriba(o, desertas.base, 15000, 85000);
    const medida = (cruces[cruces.length - 1]! - cruces[0]!) / (cruces.length - 1);
    expect(Math.abs(medida / 4400 - 1)).toBeLessThan(0.1);
  });

  it("con inversión, el tren a sotavento llega mucho más lejos que sin ella", () => {
    const con = conLaInversion(FINA);
    const sin = conLaInversion(null);
    const lejos = (o: OndasDeMontana): number => {
      let m = 0;
      for (let x = 30000; x <= 60000; x += 250) m = Math.max(m, Math.abs(o.vertical(x, 0, FINA.base)));
      return m;
    };
    // Medido: 0,077 m/s con ella y 0,015 sin ella, lo que queda de la onda que sube y se abre.
    expect(lejos(con)).toBeGreaterThan(0.03);
    expect(lejos(con)).toBeGreaterThan(3 * lejos(sin));
    // Y en η, lo que enfría el aire en la inversión: crestas de metros a cuarenta kilómetros.
    let eta = 0;
    for (let x = 30000; x <= 60000; x += 250) eta = Math.max(eta, Math.abs(con.desplazamiento(x, 0, FINA.base)));
    expect(eta).toBeGreaterThan(2);
  });

  it("no crece sin fin: el rozamiento la apaga a sotavento, y a barlovento casi no llega", () => {
    const o = conLaInversion(FINA);
    const tramo = (a: number, b: number): number => {
      let m = 0;
      for (let x = a; x <= b; x += 250) m = Math.max(m, Math.abs(o.vertical(x, 0, FINA.base)));
      return m;
    };
    expect(tramo(60000, 80000)).toBeLessThan(tramo(15000, 35000));
    expect(tramo(-60000, -20000)).toBeLessThan(0.25 * tramo(15000, 35000));
  });

  it("sin inversión, la cuenta de una capa de siempre: con un salto de cero, idéntica", () => {
    const sin = conLaInversion(null);
    const cero = conLaInversion({ ...FINA, salto: 0 });
    for (let x = -20000; x <= 60000; x += 1000)
      for (const z of [500, 1200, 2500, 3900]) {
        expect(cero.vertical(x, 0, z)).toBe(sin.vertical(x, 0, z));
        expect(cero.desplazamiento(x, 0, z)).toBe(sin.desplazamiento(x, 0, z));
      }
  });

  it("con N = 0 o sin viento, nada, aunque haya inversión", () => {
    const o = new OndasDeMontana((x) => crestaBaja(x), REJILLA_DE_LA_INVERSION);
    expect(o.paso(20000, 0, 1200, 1200, false, U, 0, 0, FINA)).toBe(0);
    expect(o.paso(20000, 0, 1200, 1200, false, 0, 0, N_ARRIBA, FINA)).toBe(0);
    expect(o.listo).toBe(false);
    const quieta = conLaInversion(FINA, 0);
    for (let x = -20000; x <= 60000; x += 1000) {
      expect(quieta.vertical(x, 0, 1200)).toBe(0);
      expect(quieta.desplazamiento(x, 0, 1200)).toBe(0);
    }
  });
});

describe("la inversión del día", () => {
  it("en Canarias, la de los sondeos de Güímar del mes; con el mar de nubes en el parte, en su techo", () => {
    const febrero = inversionDelDia("GCXO", 2, null)!;
    expect(febrero.base).toBeCloseTo(1522, 0);
    expect(febrero.grosor).toBeCloseTo(210, 0);
    expect(febrero.salto).toBeCloseTo(4.75, 1);
    const agosto = inversionDelDia("GCLP", 8, null)!;
    expect(agosto.base).toBeCloseTo(949, 0);
    expect(agosto.salto).toBeCloseTo(7.6, 1);
    const mayo = inversionDelDia("GCXO", 5, null)!;
    expect(mayo.base).toBeGreaterThan(agosto.base);
    expect(mayo.base).toBeLessThan(febrero.base);
    expect(inversionDelDia("GCXO", 2, 1300)!.base).toBe(1300);
    expect(inversionDelDia("GCXO", 2, 1300)!.salto).toBe(febrero.salto);
  });

  it("en Paraguay, ninguna: la onda de una capa", () => {
    expect(inversionDelDia("SGAS", 7, null)).toBeNull();
    expect(inversionDelDia("SGAS", 7, 1200)).toBeNull();
    expect(inversionDelDia(null, 7, null)).toBeNull();
  });
});

/*
 * **El bloqueo de la capa de abajo** (H261): la capa bajo la inversión es agua
 * somera con `g' = g·Δθ/θ₀`; con `F < 1` y una isla que asoma por encima, la
 * capa la rodea, la inversión sube contra ella como mucho `U²/2g'` y eso no es
 * una onda; y tras un paso que la capa cruza en crítico, el salto hidráulico.
 */
/** La inversión de diciembre en Güímar, y veinte nudos del alisio. */
const DICIEMBRE: Inversion = { base: 1379, grosor: 235, salto: 5.5 };
const VEINTE_NUDOS = 20 * 0.514444;
/** Una isla como Tenerife: una meseta de 2500 m, con la falda hasta el mar a unos veinte kilómetros. */
const meseta = (x: number, z: number): number => 2500 * Math.exp(-(((x * x + z * z) / (15000 * 15000)) ** 2));

describe("el bloqueo de la capa de abajo", () => {
  const capa = capaDeAbajo(DICIEMBRE, VEINTE_NUDOS);
  const isla = new OndasDeMontana(meseta);
  isla.calcularYa(0, 0, VEINTE_NUDOS, 0, 0.0102, DICIEMBRE);

  it("la capa del alisio de diciembre con veinte nudos: subcrítica, y la inversión sube contra la isla 289 m como mucho", () => {
    // g' = 9,807·5,5/295 = 0,183 m/s²; F = 10,29/√(0,183·1379) = 0,65; U²/2g' = 289 m.
    expect(capa.gReducida).toBeCloseTo(0.1828, 3);
    expect(capa.froude).toBeCloseTo(0.648, 2);
    expect(capa.subida).toBeCloseTo(289.5, 0);
    expect(capa.llega).toBeCloseTo(1379 + 289.5, 0);
    // La altura crítica de Long: 1379·(1 + 0,21 − 1,5·0,749) = 120 m.
    expect(capa.critica).toBeCloseTo(119.6, 0);
    // Con treinta nudos, casi crítica: cualquier paso la pone en crítico.
    const treinta = capaDeAbajo(DICIEMBRE, 30 * 0.514444);
    expect(treinta.froude).toBeGreaterThan(0.95);
    expect(treinta.froude).toBeLessThan(1);
    expect(treinta.critica).toBeLessThan(5);
  });

  it("con F < 1 y la isla por encima de la inversión, la inversión no sube más de U²/2g' en ningún sitio", () => {
    // La cuenta lineal sola daba 401 m a 21 km delante de la meseta.
    let mas = 0;
    for (let z = -30000; z <= 30000; z += 1500)
      for (let x = -60000; x <= 60000; x += 500) mas = Math.max(mas, isla.subidaDeLaInversion(x, z, DICIEMBRE.base));
    expect(mas).toBeLessThan(capa.subida);
    // Y del orden de eso: medido, 261 m.
    expect(mas).toBeGreaterThan(0.3 * capa.subida);
  });

  it("delante de la isla que la capa rodea, lo que sube es la capa amontonada y no una onda: ninguna lente", () => {
    // Lo que la capa rodea: la meseta por encima de E, hasta 12 km de la cima.
    const orilla = 15000 * Math.log(2500 / capa.llega) ** 0.25;
    let amontonada = 0;
    let onda = 0;
    for (let x = -orilla - 12000; x <= -orilla - 1500; x += 250) {
      amontonada = Math.max(amontonada, isla.subidaDeLaInversion(x, 0, DICIEMBRE.base));
      onda = Math.max(onda, Math.abs(isla.desplazamiento(x, 0, DICIEMBRE.base)));
    }
    // Medido: hasta 261 m, lo bastante para saturar la capa húmeda del banco (112 m).
    expect(amontonada).toBeGreaterThan(50);
    expect(onda).toBeLessThan(1);
    // A sotavento el tren sigue: la onda de la inversión es la de siempre.
    let tren = 0;
    for (let x = 30000; x <= 60000; x += 250) tren = Math.max(tren, Math.abs(isla.desplazamiento(x, 0, DICIEMBRE.base)));
    expect(tren).toBeGreaterThan(5);
  });

  it("sin inversión, la cuenta número a número la del árbol de antes", () => {
    // Medidos en el árbol de la H256, con el monte de las pruebas y diez metros por segundo.
    const o = new OndasDeMontana(monte);
    o.calcularYa(0, 0, 10, 0, 0.0109, null);
    expect(o.vertical(-20000, 0, 1000)).toBe(0.009232617985891313);
    expect(o.desplazamiento(-20000, 0, 1000)).toBe(9.757993127464871);
    expect(o.vertical(5000, 0, 3000)).toBe(1.6522208822185487);
    expect(o.desplazamiento(5000, 0, 3000)).toBe(-359.2086293091549);
    expect(o.vertical(12000, 0, 2500)).toBe(0.16346276017983946);
    expect(o.desplazamiento(12000, 0, 2500)).toBe(204.66808840518198);
    expect(o.vertical(30000, 0, 4500)).toBe(-0.07592127625946432);
    expect(o.desplazamiento(30000, 0, 4500)).toBe(5.3757283999693755);
    expect(o.capa).toBeNull();
    expect(o.saltoMasFuerte.froude).toBe(0);
  });

  it("el salto: un paso entre la altura crítica y donde llega la capa lo cruza en crítico y baja supercrítica", () => {
    // Justo bajo la cresta, crítica.
    const cresta = saltoHidraulico(capa, 900, 899)!;
    expect(cresta.froude).toBeGreaterThan(0.9);
    expect(cresta.froude).toBeLessThan(1.15);
    // Al pie, a ras del mar: una lámina de 215 m con F = 3,7, y su conjugada, 1016 m, no llega a la capa
    // de lejos (1379): el salto no se va al mar, se queda en la ladera.
    const pie = saltoHidraulico(capa, 900, 0)!;
    expect(pie.alto).toBeCloseTo(215, -1);
    expect(pie.froude).toBeCloseTo(3.68, 1);
    expect(pie.conjugada).toBeLessThan(DICIEMBRE.base);
    // A 600 m, todavía supercrítica frente a lo que hay de capa: el salto, entre 600 m y el mar.
    const ladera = saltoHidraulico(capa, 900, 600)!;
    expect(ladera.conjugada).toBeGreaterThan(DICIEMBRE.base - 600);
    // Un paso por debajo de la altura crítica lo cruza subcrítica, y uno por encima de E no lo cruza.
    expect(saltoHidraulico(capa, 100, 0)).toBeNull();
    expect(saltoHidraulico(capa, 1700, 0)).toBeNull();
  });

  it("y alrededor de la meseta, el salto sale en los flancos, por donde la capa cruza la falda en crítico", () => {
    const j = isla.saltoMasFuerte;
    expect(j.froude).toBeGreaterThan(1);
    expect(j.cresta).toBeGreaterThan(capa.critica);
    expect(j.cresta).toBeLessThan(capa.llega);
    // A sotavento de la cresta que cruza: más allá de la cima a lo largo del viento.
    expect(j.x).toBeGreaterThan(0);
    // Sin inversión, ninguno: no hay capa somera.
    expect(new OndasDeMontana(meseta).saltoMasFuerte.froude).toBe(0);
  });
});

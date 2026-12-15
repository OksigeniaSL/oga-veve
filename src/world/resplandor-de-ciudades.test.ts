/**
 * El resplandor de las ciudades, comprobado contra lo que se midió.
 *
 * Las cifras esperadas no salen de este código: las de la ley, del artículo
 * de Walker (1977, *PASP* 89, 405), sus tablas III y IV; las del nivel, del
 * atlas de Falchi y otros (2016, *Science Advances* 2, e1600377), su tabla 1
 * y su tabla 2; las del ojo, de Crumey (2014, *MNRAS* 442, 2600); y las de los
 * observatorios de Canarias, de Alarcón y otros (2021, *The Astronomical
 * Journal* 162, 25) y de Aubé y otros (2020, *MNRAS*, doi:10.1093/mnras/staa2113).
 */

import { describe, expect, it } from "vitest";
import { FOCOS_DE_LUZ, POBLACION_DE_PARAGUAY } from "./focos-de-luz";
import {
  ANCHO_DEL_LIMITE,
  C_DE_WALKER,
  cieloArtificialEn,
  crearResplandorParaElCielo,
  cuantoBajaElLimite,
  DOS_DECIMAS,
  GLSL_DEL_RESPLANDOR,
  KM_POR_GRADO,
  leyDeWalker,
  LIMITE_OSCURO,
  loQueDejaPasarLaCapa,
  ponerResplandor,
  resplandorDe,
  TABLA_IV_DE_WALKER,
} from "./resplandor-de-ciudades";
import { GLSL_DEL_CIELO } from "./sky";

const CENIT: [number, number, number] = [0, 1, 0];

/**
 * El cielo artificial en el cenit desde un sitio, en veces el natural; con
 * `pasa`, lo que deja pasar la capa de nubes de debajo.
 */
function enElCenit(lat: number, lon: number, alturaM = 100, pasa = 1): number {
  const vistos = ponerResplandor(crearResplandorParaElCielo(), lat, lon, alturaM, pasa);
  return cieloArtificialEn(CENIT, vistos);
}

describe("la ley de Walker, con las cifras de su artículo", () => {
  it("la constante sale de su tabla IV, y es la del «0,01» con que se cita", () => {
    expect(C_DE_WALKER).toBeGreaterThan(0.01);
    expect(C_DE_WALKER).toBeLessThan(0.015);
  });

  for (const c of TABLA_IV_DE_WALKER) {
    it(`${c.nombre}, ${c.poblacion} habitantes: aclara 0,2 magnitudes a ${c.km} km, a un 10 %`, () => {
      // La distancia a la que la ley da 0,2 magnitudes.
      const km = Math.pow((C_DE_WALKER * c.poblacion) / DOS_DECIMAS, 0.4);
      expect(Math.abs(km / c.km - 1)).toBeLessThan(0.1);
      expect(leyDeWalker(c.poblacion, c.km)).toBeGreaterThan(DOS_DECIMAS * 0.75);
      expect(leyDeWalker(c.poblacion, c.km)).toBeLessThan(DOS_DECIMAS * 1.35);
    });
  }

  /*
   * Su tabla III: el cielo a 45° hacia Salinas (68 600 habitantes), en visual,
   * restado el del lado contrario, en veces el natural. El de San Benito, a
   * 98,7 km, no: él mismo dice que está estimado desde 10° y es «bastante
   * incierto».
   */
  const tablaIII = [
    [8.0, 2.41],
    [10.5, 1.91],
    [14.2, 1.23],
    [16.9, 0.59],
    [18.7, 0.68],
    [24.5, 0.27],
    [32.2, 0.14],
    [35.7, 0.09],
  ] as const;
  for (const [km, medido] of tablaIII) {
    it(`Salinas desde ${km} km: ${medido} veces el natural, a menos de un 40 %`, () => {
      const salinas = { nombre: "Salinas", pais: "US", lat: 0, lon: 0, poblacion: 68600 };
      const visto = resplandorDe(salinas, -km / KM_POR_GRADO, 0, 0)!;
      expect(visto.I / medido).toBeGreaterThan(1 / 1.4);
      expect(visto.I / medido).toBeLessThan(1.4);
    });
  }

  it("y a 45° mirando a la ciudad, el cielo aclara justo lo que dice la ley", () => {
    const foco = { nombre: "Salinas", pais: "US", lat: 0, lon: 0, poblacion: 68600 };
    // Al sur de Salinas: la ciudad al norte, la Z negativa del juego.
    const visto = resplandorDe(foco, -40 / KM_POR_GRADO, 0, 0)!;
    expect(visto.z).toBeCloseTo(-1, 6);
    const a45 = Math.SQRT1_2;
    const lejos = { ...visto, concentrado: 1 };
    expect(cieloArtificialEn([0, a45, -a45], [lejos])).toBeCloseTo(visto.I, 6);
  });
});

describe("el nivel, contra el atlas de Falchi y otros (2016)", () => {
  /*
   * Su tabla 2, Paraguay: el 55,0 % de la gente vive con el cielo artificial
   * del cenit por encima de 688 µcd/m² —donde ya no se ve la Vía Láctea— y el
   * 34,7 %, por encima de 3000 —donde el ojo ya no se hace a la oscuridad—.
   * El cielo natural es 174 µcd/m² (su tabla 1). Aquí, cada distrito con su
   * gente en su centro, con la población del censo de 2022.
   */
  const SIN_VIA_LACTEA = 688 / 174;
  const SIN_OSCURIDAD = 3000 / 174;
  const paraguayos = FOCOS_DE_LUZ.filter((f) => f.pais === "PY");
  const porEncima = (umbral: number): number =>
    paraguayos
      .filter((f) => enElCenit(f.lat, f.lon) > umbral)
      .reduce((s, f) => s + f.poblacion, 0) / POBLACION_DE_PARAGUAY;

  it("sin Vía Láctea: el 55 % de Paraguay, a diez puntos", () => {
    expect(Math.abs(porEncima(SIN_VIA_LACTEA) - 0.55)).toBeLessThan(0.1);
  });

  it("sin oscuridad: el 34,7 %, a diez puntos", () => {
    expect(Math.abs(porEncima(SIN_OSCURIDAD) - 0.347)).toBeLessThan(0.1);
  });
});

describe("sobre Asunción el cielo aclara, y en pleno Chaco no", () => {
  const ASUNCION = { lat: -25.2823, lon: -57.635 };
  /** En el Chaco seco, a más de cien kilómetros de Mariscal Estigarribia y de Filadelfia. */
  const CHACO = { lat: -21.2, lon: -61.4 };

  it("en el centro de Asunción, el cenit pasa de cuatro veces el natural: sin Vía Láctea", () => {
    expect(enElCenit(ASUNCION.lat, ASUNCION.lon)).toBeGreaterThan(688 / 174);
  });

  it("en el Chaco, el cielo es el natural: menos de un 1 % en todas direcciones (cielo prístino, Falchi)", () => {
    const vistos = ponerResplandor(crearResplandorParaElCielo(), CHACO.lat, CHACO.lon, 100, 1);
    for (let acimut = 0; acimut < 360; acimut += 30) {
      for (const altura of [5, 20, 45, 90]) {
        const a = (altura * Math.PI) / 180;
        const r = (acimut * Math.PI) / 180;
        const dir: [number, number, number] = [
          Math.cos(a) * Math.sin(r),
          Math.sin(a),
          -Math.cos(a) * Math.cos(r),
        ];
        expect(cieloArtificialEn(dir, vistos)).toBeLessThan(0.01);
      }
    }
  });

  it("desde fuera, la cúpula: mirando a la ciudad aclara más que en el cenit, y más cerca del horizonte", () => {
    // En el Bajo Chaco, a unos cuarenta kilómetros al noroeste de Asunción: la ciudad, al sudeste.
    const desde = { lat: -25.0, lon: -57.9 };
    const vistos = ponerResplandor(crearResplandorParaElCielo(), desde.lat, desde.lon, 100, 1);
    const hacia = vistos[0]!;
    const mirando = (altura: number): [number, number, number] => {
      const a = (altura * Math.PI) / 180;
      return [Math.cos(a) * hacia.x, Math.sin(a), Math.cos(a) * hacia.z];
    };
    const contrario = (altura: number): [number, number, number] => {
      const [x, y, z] = mirando(altura);
      return [-x, y, -z];
    };
    const cenit = cieloArtificialEn(CENIT, vistos);
    expect(cieloArtificialEn(mirando(45), vistos)).toBeGreaterThan(cenit);
    expect(cieloArtificialEn(mirando(10), vistos)).toBeGreaterThan(cieloArtificialEn(mirando(45), vistos));
    expect(cieloArtificialEn(mirando(10), vistos)).toBeGreaterThan(2 * cieloArtificialEn(contrario(10), vistos));
  });

  it("las estrellas débiles: sobre Asunción el límite baja más de una magnitud; en el Chaco, nada", () => {
    expect(cuantoBajaElLimite(enElCenit(ASUNCION.lat, ASUNCION.lon))).toBeGreaterThan(1);
    expect(cuantoBajaElLimite(enElCenit(CHACO.lat, CHACO.lon))).toBeLessThan(0.01);
  });

  it("y al subir, menos: a diez mil metros queda menos de la mitad", () => {
    expect(enElCenit(ASUNCION.lat, ASUNCION.lon, 10000)).toBeLessThan(0.5 * enElCenit(ASUNCION.lat, ASUNCION.lon, 0));
  });
});

describe("el ojo, con Crumey (2014)", () => {
  it("sin cielo de más, el límite no se mueve", () => {
    expect(cuantoBajaElLimite(0)).toBeCloseTo(0, 10);
  });

  it("con el cielo 34 veces más claro —de 21,83 a 18 magnitudes por segundo cuadrado— baja 1,26 magnitudes", () => {
    // Su ecuación 53 a mano: ΔI = (r1·B^¼ + r2·B^½)², B en cd/m².
    const g = (B: number): number => 6.505e-4 * Math.pow(B, 0.25) - 8.461e-4 * Math.sqrt(B);
    const B0 = 2e-4;
    const veces = Math.pow(10, 0.4 * (21.83 - 18)) - 1;
    expect(cuantoBajaElLimite(veces)).toBeCloseTo(5 * Math.log10(g(B0 * (1 + veces)) / g(B0)), 6);
    expect(cuantoBajaElLimite(veces)).toBeGreaterThan(1.2);
    expect(cuantoBajaElLimite(veces)).toBeLessThan(1.35);
  });

  it("y el catálogo, que llega a la sexta, entero sin ciudad", () => {
    expect(LIMITE_OSCURO - ANCHO_DEL_LIMITE).toBeGreaterThanOrEqual(6.0);
  });
});

describe("sin ciudades, la noche es la de antes", () => {
  it("sin focos, nada que pasar al sombreador", () => {
    const r = crearResplandorParaElCielo();
    ponerResplandor(r, -25.28, -57.63, 100, 1, []);
    expect([...r.principales].every((v) => v === 0)).toBe(true);
    expect(r.difuso).toBe(0);
    expect(cieloArtificialEn(CENIT, [])).toBe(0);
  });

  it("y de día tampoco, sobre Asunción: las luces están apagadas", () => {
    const r = crearResplandorParaElCielo();
    ponerResplandor(r, -25.28, -57.63, 100, 0);
    expect([...r.principales].every((v) => v === 0)).toBe(true);
    expect(r.difuso).toBe(0);
  });

  it("la cúpula y las estrellas no lo calculan sin ciudad: lo guarda la misma condición", () => {
    const guarda = "resplandorDifuso + resplandores[0].w > 0.0";
    expect(GLSL_DEL_CIELO.fragmento).toContain(guarda);
    expect(GLSL_DEL_CIELO.fragmento).toContain("sky += viaLacteaEn(dir) * viaLactea * contraste;");
    expect(GLSL_DEL_CIELO.fragmento).toContain("sky += nubesDeMagallanesEn(dir) * contraste;");
    expect(GLSL_DEL_CIELO.fragmento).toContain("float contraste = 1.0;");
    expect(GLSL_DEL_RESPLANDOR).toContain("if (r.w <= 0.0) break;");
  });
});

describe("sobre los observatorios de Canarias, con la Ley del Cielo y el mar de nubes", () => {
  /*
   * Los fotómetros de Alarcón y otros (2021), su tabla 2: el del Roque de los
   * Muchachos a 2152 m y el del Observatorio del Teide a 2384 m.
   */
  const ROQUE = { lat: 28.76391, lon: -17.89367, alturaM: 2152 };
  const TEIDE = { lat: 28.30033, lon: -16.51221, alturaM: 2384 };
  /** Las magnitudes por segundo de arco cuadrado que aclara, en veces el natural. */
  const veces = (mag: number): number => Math.pow(10, 0.4 * mag) - 1;

  it("el Roque de los Muchachos: la luz artificial, del 1 % a menos de 0,03 magnitudes (Alarcón y otros, 2021; IAC)", () => {
    // Alarcón y otros: «artificial light adds only approximately 2 %».
    const roque = enElCenit(ROQUE.lat, ROQUE.lon, ROQUE.alturaM);
    expect(roque).toBeGreaterThan(0.01);
    expect(roque).toBeLessThan(veces(0.03));
  });

  it("el Teide con el cielo despejado: entre lo de todas las noches y lo del ASTMON", () => {
    /*
     * Por abajo, la mediana de todas las noches despejadas en la cumbre, con
     * mar de nubes y sin él: 0,44 magnitudes por encima del natural en la
     * banda V (Alarcón y otros, 2021). Por arriba, el ASTMON en abril de 2019:
     * 21,06 en V frente a 21,93 del natural (Aubé y otros, 2020, sus tablas 1
     * y 5). Entre medias, el modelo Illumina de Aubé y otros, sin nubes: la
     * artificial igual a la natural.
     */
    const teide = enElCenit(TEIDE.lat, TEIDE.lon, TEIDE.alturaM);
    expect(teide).toBeGreaterThan(veces(0.44));
    expect(teide).toBeLessThan(veces(21.93 - 21.06));
  });

  it("con Walker tal cual, sin la ley, el Roque y el Teide salían por encima de lo medido", () => {
    const sinLey = FOCOS_DE_LUZ.map(({ leyDelCielo: _, ...f }) => f);
    const cenit = (s: typeof ROQUE): number =>
      cieloArtificialEn(CENIT, ponerResplandor(crearResplandorParaElCielo(), s.lat, s.lon, s.alturaM, 1, sinLey));
    expect(cenit(ROQUE)).toBeGreaterThan(10 * veces(0.03));
    expect(cenit(TEIDE)).toBeGreaterThan(veces(21.93 - 21.06));
  });

  it("La Palma entera va bajo la ley, y en Tenerife solo la parte que mira a La Palma", () => {
    const deLaPalma = FOCOS_DE_LUZ.filter((f) => f.lon < -17.6 && f.lat > 28.4);
    expect(deLaPalma.length).toBeGreaterThan(0);
    for (const f of deLaPalma) expect(f.leyDelCielo).toBe("La Palma");
    // Santa Cruz, Candelaria y Granadilla miran al otro lado (Aubé y otros, su tabla 6).
    for (const n of ["Santa Cruz de Tenerife", "Candelaria", "Granadilla de Abona"])
      expect(FOCOS_DE_LUZ.find((f) => f.nombre === n)?.leyDelCielo).toBeUndefined();
  });

  it("y la ley es de Canarias: ni Paraguay ni lo demás la llevan", () => {
    for (const f of FOCOS_DE_LUZ.filter((f) => f.pais !== "ES" || f.lat > 29.5))
      expect(f.leyDelCielo).toBeUndefined();
  });

  /** El mar de nubes del alisio, cerrado: la base a mil metros y el techo donde la inversión. */
  const MAR_DE_NUBES = { base: 1000, techo: 1450, tapadura: 1 };

  it("con el mar de nubes cerrado por debajo, la costa no aclara el cielo del Teide", () => {
    const pasa = loQueDejaPasarLaCapa(MAR_DE_NUBES, TEIDE.alturaM);
    expect(pasa).toBe(0);
    expect(enElCenit(TEIDE.lat, TEIDE.lon, TEIDE.alturaM, pasa)).toBeLessThan(0.01);
  });

  it("con la capa rota, la luz de los huecos: con seis octavos llega un cuarto", () => {
    const rota = { ...MAR_DE_NUBES, tapadura: 0.75 };
    const pasa = loQueDejaPasarLaCapa(rota, TEIDE.alturaM);
    expect(pasa).toBeCloseTo(0.25, 6);
    const despejado = enElCenit(TEIDE.lat, TEIDE.lon, TEIDE.alturaM);
    expect(enElCenit(TEIDE.lat, TEIDE.lon, TEIDE.alturaM, pasa)).toBeCloseTo(0.25 * despejado, 6);
  });

  it("y sin capa, o con el ojo debajo de ella, la ciudad aclara su cielo como siempre", () => {
    expect(loQueDejaPasarLaCapa(null, TEIDE.alturaM)).toBe(1);
    // En el Puerto de la Cruz, bajo el mar de nubes: la luz se queda debajo, con el ojo.
    expect(loQueDejaPasarLaCapa(MAR_DE_NUBES, 50)).toBe(1);
    // Y en Asunción, con una capa a tres mil quinientos metros por encima.
    expect(loQueDejaPasarLaCapa({ base: 3500, techo: 3800, tapadura: 1 }, 1500)).toBe(1);
  });

  it("al subir por la capa, va pasando de toda a nada", () => {
    const mitad = loQueDejaPasarLaCapa(MAR_DE_NUBES, (MAR_DE_NUBES.base + MAR_DE_NUBES.techo) / 2);
    expect(mitad).toBeCloseTo(0.5, 6);
    let antes = 1;
    for (let y = MAR_DE_NUBES.base; y <= MAR_DE_NUBES.techo; y += 25) {
      const ahora = loQueDejaPasarLaCapa(MAR_DE_NUBES, y);
      expect(ahora).toBeLessThanOrEqual(antes);
      antes = ahora;
    }
  });
});

/**
 * El resplandor de las ciudades, comprobado contra lo que se midió.
 *
 * Las cifras esperadas no salen de este código: las de la ley, del artículo
 * de Walker (1977, *PASP* 89, 405), sus tablas III y IV; las del nivel, del
 * atlas de Falchi y otros (2016, *Science Advances* 2, e1600377), su tabla 1
 * y su tabla 2; las del ojo, de Crumey (2014, *MNRAS* 442, 2600); y las de los
 * observatorios de Canarias, de Alarcón y otros (2021, *The Astronomical
 * Journal* 162, 25) y de Aubé y otros (2020, *MNRAS*, doi:10.1093/mnras/staa2113);
 * las de la gente de Tenerife, del padrón del INE a 1-1-2026; y las de la capa
 * alumbrada, de Kyba y otros (2011, *PLoS ONE* 6, e17307).
 */

import { describe, expect, it } from "vitest";
import { FOCOS_DE_LUZ, POBLACION_DE_PARAGUAY, POBLACION_DE_TENERIFE } from "./focos-de-luz";
import {
  ANCHO_DEL_LIMITE,
  C_DE_WALKER,
  cenitDesdeElSuelo,
  cieloArtificialEn,
  crearResplandorParaElCielo,
  cuantoBajaElLimite,
  DOS_DECIMAS,
  GLSL_DEL_RESPLANDOR,
  KM_POR_GRADO,
  leyDeWalker,
  LIMITE_OSCURO,
  LO_QUE_AMPLIFICA_LA_CAPA,
  loQueCruzaLaCapa,
  loQueDejaPasarLaCapa,
  luzEnLaCapa,
  pintarLuzDeLaCapa,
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
    const sinLey = FOCOS_DE_LUZ.map(({ leyDelCielo: _, fueraDeLaZona: __, ...f }) => f);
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

/** Los treinta y un municipios de Tenerife: los que caen dentro de la isla. */
const DE_TENERIFE = FOCOS_DE_LUZ.filter(
  (f) => f.pais === "ES" && f.lat > 27.95 && f.lat < 28.62 && f.lon > -16.95 && f.lon < -16.1,
);

/**
 * Aubé y otros (2020), su tabla 6: los municipios que la zona que mira a La
 * Palma toma enteros, y los que deja fuera; La Laguna y Arona, «mix».
 */
const DENTRO_DE_LA_ZONA = [
  "Adeje", "Buenavista del Norte", "Garachico", "La Guancha", "Guía de Isora", "Icod de los Vinos",
  "La Matanza de Acentejo", "La Orotava", "Puerto de la Cruz", "Los Realejos", "San Juan de la Rambla",
  "Santa Úrsula", "Santiago del Teide", "El Sauzal", "Los Silos", "Tacoronte", "El Tanque", "Tegueste",
  "La Victoria de Acentejo",
];
const FUERA_DE_LA_ZONA = [
  "Arafo", "Arico", "Candelaria", "Fasnia", "Granadilla de Abona", "Güímar", "El Rosario",
  "San Miguel de Abona", "Santa Cruz de Tenerife", "Vilaflor de Chasna",
  "San Cristóbal de La Laguna", "Arona",
];

describe("Tenerife entera, municipio a municipio", () => {
  const TEIDE = { lat: 28.30033, lon: -16.51221, alturaM: 2384 };
  /** El cenit del Teide con solo esos focos. */
  const enElTeide = (focos: typeof FOCOS_DE_LUZ): number =>
    cieloArtificialEn(CENIT, ponerResplandor(crearResplandorParaElCielo(), TEIDE.lat, TEIDE.lon, TEIDE.alturaM, 1, focos));
  /** Lo artificial del cenit del Teide frente a lo natural, en V: 2,20 frente a 2,22 (Aubé y otros, tabla 5). */
  const ARTIFICIAL = 2.2 / 2.22;

  it("están los treinta y uno, y suman la gente de la isla en el padrón de 2026", () => {
    expect(DE_TENERIFE.length).toBe(31);
    expect(new Set(DE_TENERIFE.map((f) => f.nombre)).size).toBe(31);
    expect(DE_TENERIFE.reduce((s, f) => s + f.poblacion, 0)).toBe(POBLACION_DE_TENERIFE);
    // Y con la del ISTAC de un año antes, 966 469, a menos de un 1 %.
    expect(Math.abs(POBLACION_DE_TENERIFE / 966469 - 1)).toBeLessThan(0.01);
  });

  it("los que la zona toma enteros llevan la luz de la ley, y los demás la de fuera", () => {
    expect(DENTRO_DE_LA_ZONA.length + FUERA_DE_LA_ZONA.length).toBe(31);
    for (const n of DENTRO_DE_LA_ZONA) {
      const f = DE_TENERIFE.find((f) => f.nombre === n);
      expect(f?.leyDelCielo, n).toBe("Tenerife");
      expect(f?.fueraDeLaZona, n).toBeUndefined();
    }
    for (const n of FUERA_DE_LA_ZONA) {
      const f = DE_TENERIFE.find((f) => f.nombre === n);
      expect(f?.leyDelCielo, n).toBeUndefined();
      expect(f?.fueraDeLaZona, n).toBe("Tenerife");
    }
  });

  it("el Teide, por zonas, como lo reparte Aubé: 43,5 % de dentro y 53,6 % de fuera, a un 15 %", () => {
    const dentro = enElTeide(DE_TENERIFE.filter((f) => f.leyDelCielo));
    const fuera = enElTeide(DE_TENERIFE.filter((f) => !f.leyDelCielo));
    expect(dentro / (0.435 * ARTIFICIAL)).toBeGreaterThan(0.85);
    expect(dentro / (0.435 * ARTIFICIAL)).toBeLessThan(1.15);
    expect(fuera / (0.536 * ARTIFICIAL)).toBeGreaterThan(0.85);
    expect(fuera / (0.536 * ARTIFICIAL)).toBeLessThan(1.15);
    // Y todo junto, lo de Illumina con el cielo despejado: la artificial, la natural.
    expect(enElTeide(FOCOS_DE_LUZ) / ARTIFICIAL).toBeGreaterThan(0.85);
    expect(enElTeide(FOCOS_DE_LUZ) / ARTIFICIAL).toBeLessThan(1.15);
  });

  it("Güímar, el segundo que más aclara el Teide según Aubé, ya no se carga en Santa Cruz y La Laguna", () => {
    const de = (n: string): number => enElTeide(DE_TENERIFE.filter((f) => f.nombre === n));
    // Aubé: Güímar 9,6 %, Santa Cruz 6,9 % y La Laguna 4,5 %.
    expect(de("Güímar")).toBeGreaterThan(de("Santa Cruz de Tenerife"));
    expect(de("Güímar")).toBeGreaterThan(de("San Cristóbal de La Laguna"));
  });
});

describe("la cara de la capa, alumbrada por la ciudad de debajo", () => {
  const SANTA_CRUZ = { lat: 28.4672, lon: -16.2508 };
  const SC = FOCOS_DE_LUZ.find((f) => f.nombre === "Santa Cruz de Tenerife")!;
  /** El estratocúmulo del alisio. */
  const GROSOR = 450;

  it("sin ciudad debajo, nada: en medio del Atlántico, y en el Chaco casi nada", () => {
    expect(luzEnLaCapa(30, -30, GROSOR, 1)).toEqual({ abajo: 0, arriba: 0 });
    expect(luzEnLaCapa(-22.5, -61.5, GROSOR, 1).abajo).toBeLessThan(0.1);
  });

  it("de día, nada: las luces están apagadas", () => {
    expect(luzEnLaCapa(SANTA_CRUZ.lat, SANTA_CRUZ.lon, GROSOR, 0)).toEqual({ abajo: 0, arriba: 0 });
  });

  it("con más gente, más: el doble de gente, el doble de luz", () => {
    const una = luzEnLaCapa(SC.lat, SC.lon + 0.2, GROSOR, 1, [SC]);
    const doble = luzEnLaCapa(SC.lat, SC.lon + 0.2, GROSOR, 1, [{ ...SC, poblacion: 2 * SC.poblacion }]);
    expect(una.abajo).toBeGreaterThan(0);
    expect(doble.abajo / una.abajo).toBeGreaterThan(1.9);
    expect(doble.arriba).toBeGreaterThan(una.arriba);
  });

  it("y con la luz de cada uno: la misma gente bajo la ley alumbra menos la capa", () => {
    const fuera = luzEnLaCapa(SC.lat, SC.lon, GROSOR, 1, [SC]);
    const dentro = luzEnLaCapa(SC.lat, SC.lon, GROSOR, 1, [{ ...SC, fueraDeLaZona: undefined, leyDelCielo: "Tenerife" }]);
    expect(dentro.abajo).toBeLessThan(fuera.abajo);
  });

  it("la cara de abajo es lo que aclara la capa el cielo despejado de la ciudad: 10,1 veces (Kyba y otros, 2011)", () => {
    const despejado = cenitDesdeElSuelo(SANTA_CRUZ.lat, SANTA_CRUZ.lon);
    // El mismo cenit que cuentan la cúpula y las estrellas desde el suelo.
    const cupula = cieloArtificialEn(CENIT, ponerResplandor(crearResplandorParaElCielo(), SANTA_CRUZ.lat, SANTA_CRUZ.lon, 0, 1));
    // La cúpula deja fuera lo que no llega a una diezmilésima, y nada más.
    expect(despejado / cupula).toBeCloseTo(1, 4);
    expect(LO_QUE_AMPLIFICA_LA_CAPA).toBe(10.1);
    expect(luzEnLaCapa(SANTA_CRUZ.lat, SANTA_CRUZ.lon, GROSOR, 1).abajo).toBeCloseTo(10.1 * despejado, 6);
    // Y en Berlín, con la capa, 16,5 magnitudes: unas ciento cuarenta veces el
    // natural. Santa Cruz cae en el mismo orden: entre treinta y trescientas.
    expect(luzEnLaCapa(SANTA_CRUZ.lat, SANTA_CRUZ.lon, GROSOR, 1).abajo).toBeGreaterThan(30);
    expect(luzEnLaCapa(SANTA_CRUZ.lat, SANTA_CRUZ.lon, GROSOR, 1).abajo).toBeLessThan(300);
  });

  it("la de arriba, con lo que cruza la capa: unas tres décimas en el estratocúmulo, menos cuanto más gorda", () => {
    const T = loQueCruzaLaCapa(GROSOR);
    expect(T).toBeGreaterThan(0.25);
    expect(T).toBeLessThan(0.4);
    expect(loQueCruzaLaCapa(800)).toBeLessThan(T);
    expect(loQueCruzaLaCapa(0)).toBe(1);
    const l = luzEnLaCapa(SANTA_CRUZ.lat, SANTA_CRUZ.lon, GROSOR, 1);
    expect(l.arriba / l.abajo).toBeCloseTo(T / (1 - T), 6);
    expect(l.arriba).toBeLessThan(l.abajo);
  });

  it("encima de la ciudad más que lejos de ella: desde el Teide, la capa de la costa brilla y la del monte no", () => {
    const sobreLaCiudad = luzEnLaCapa(SANTA_CRUZ.lat, SANTA_CRUZ.lon, GROSOR, 1).arriba;
    // Sobre el mar del norte de Anaga, a veinte kilómetros de la ciudad.
    const sobreElMar = luzEnLaCapa(28.65, -16.25, GROSOR, 1).arriba;
    expect(sobreElMar).toBeLessThan(0.2 * sobreLaCiudad);
  });

  it("la rejilla de la tarjeta dice lo mismo que la cuenta, casilla a casilla, a un 5 %", () => {
    const n = 32;
    const ladoKm = 64;
    const casillas = new Uint8Array(n * n);
    const lat0 = 28.3;
    const lon0 = -16.45;
    const maximo = pintarLuzDeLaCapa(casillas, n, lat0, lon0, ladoKm);
    expect(maximo).toBeGreaterThan(0);
    const cosLat = Math.cos((lat0 * Math.PI) / 180);
    let comparadas = 0;
    for (const [fila, col] of [[3, 20], [10, 10], [16, 16], [25, 5], [30, 30], [5, 28]] as const) {
      const norte = ladoKm / 2 - (fila + 0.5) * (ladoKm / n);
      const este = -ladoKm / 2 + (col + 0.5) * (ladoKm / n);
      const lat = lat0 + norte / KM_POR_GRADO;
      const lon = lon0 + este / (KM_POR_GRADO * cosLat);
      const cuenta = luzEnLaCapa(lat, lon, GROSOR, 1).abajo;
      const raiz = casillas[fila * n + col]! / 255;
      const rejilla = raiz * raiz * maximo;
      // Lo que se queda fuera de la rejilla es menos de una décima por ciudad.
      if (cuenta < 5) continue;
      expect(Math.abs(rejilla / cuenta - 1), `fila ${fila}, columna ${col}`).toBeLessThan(0.05);
      comparadas++;
    }
    expect(comparadas).toBeGreaterThan(3);
  });

  it("y sin ciudad cerca, la rejilla queda a cero", () => {
    const casillas = new Uint8Array(16 * 16).fill(7);
    expect(pintarLuzDeLaCapa(casillas, 16, 30, -30, 80)).toBe(0);
    expect(casillas.every((c) => c === 0)).toBe(true);
  });
});

/**
 * Tests del terreno.
 *
 * Lo que se comprueba no es el aspecto —eso se mira con los ojos— sino las
 * dos propiedades de las que depende que el juego funcione: que la pista
 * quede realmente plana y que la consulta de cota sea coherente con la malla.
 * Si la pista tiene un escalón, el avión tropieza al despegar y nadie
 * entiende por qué.
 */

import { describe, expect, it, vi } from "vitest";
import {
  ShaderMaterial,
  Texture,
  Vector4,
  type Mesh,
  type MeshLambertMaterial,
  type Vector3,
  type WebGLRenderer,
} from "three";
import {
  buildHeightfield,
  enLosDosTriangulos,
  FRANJA_DEL_BORDE,
  nudoDeOrillas,
  SIN_ORILLA,
  sobreElAguaEn,
  Terrain,
} from "./terrain";
import { cercaDelPavimento } from "./aerodrome";
import {
  CHACO,
  conSuAerodromo,
  SCENARIOS as SIN_COMPLETAR,
  VALLE_CORDILLERA,
  vecesLejosDe,
  type Scenario,
} from "./scenarios";
import { uniformesDeOrillas } from "./sky";
import { esAguaDeCasa } from "./agua-de-casa";

/** Con el aeródromo de los que lo traen aparte, como los monta `main.ts`: ver `aerodromoAparte`. */
const SCENARIOS = await Promise.all(SIN_COMPLETAR.map(conSuAerodromo));

describe("terreno del Valle de la Cordillera", () => {
  const terrain = new Terrain(VALLE_CORDILLERA);

  it("genera cotas finitas y dentro del rango del escenario", () => {
    for (let i = 0; i < 200; i++) {
      const x = (i / 200 - 0.5) * VALLE_CORDILLERA.size;
      const height = terrain.sampleHeight(x, x * 0.37);
      expect(Number.isFinite(height)).toBe(true);
      expect(height).toBeLessThanOrEqual(VALLE_CORDILLERA.reliefHeight);
    }
  });

  it("deja la pista plana de punta a punta", () => {
    const { runway } = VALLE_CORDILLERA;
    const heading = (runway.heading * Math.PI) / 180;

    for (let t = -0.5; t <= 0.5; t += 0.05) {
      const x = runway.x + Math.sin(heading) * runway.length * t;
      const z = runway.z + Math.cos(heading) * runway.length * t;
      // Un centímetro de tolerancia: la interpolación bilineal no da cero
      // exacto, pero un escalón real se vería enseguida.
      expect(terrain.sampleHeight(x, z)).toBeCloseTo(
        terrain.runwayElevation,
        2,
      );
    }
  });

  it("nunca devuelve superficie por debajo del nivel del agua", () => {
    for (let i = 0; i < 100; i++) {
      const x = (i / 100 - 0.5) * VALLE_CORDILLERA.size;
      expect(terrain.sampleSurface(x, -x * 0.6)).toBeGreaterThanOrEqual(
        VALLE_CORDILLERA.waterLevel,
      );
    }
  });

  it("fuera de los límites del mapa sigue dando una cota utilizable", () => {
    const far = VALLE_CORDILLERA.size * 4;
    expect(Number.isFinite(terrain.sampleHeight(far, far))).toBe(true);
    expect(Number.isFinite(terrain.sampleHeight(-far, far))).toBe(true);
  });

  it("es determinista: la misma semilla da el mismo relieve", () => {
    const other = new Terrain(VALLE_CORDILLERA);
    expect(other.sampleHeight(1234, -567)).toBe(
      terrain.sampleHeight(1234, -567),
    );
  });
});

describe("llanura del Chaco", () => {
  it("es sensiblemente más llana que la cordillera", () => {
    const chaco = new Terrain(CHACO);
    const cordillera = new Terrain(VALLE_CORDILLERA);

    const spread = (terrain: Terrain, size: number): number => {
      let min = Infinity;
      let max = -Infinity;
      for (let i = 0; i < 400; i++) {
        const x = (i / 400 - 0.5) * size * 0.8;
        const h = terrain.sampleHeight(x, Math.sin(i) * size * 0.3);
        min = Math.min(min, h);
        max = Math.max(max, h);
      }
      return max - min;
    };

    expect(spread(chaco, CHACO.size)).toBeLessThan(
      spread(cordillera, VALLE_CORDILLERA.size),
    );
  });
});

describe("emplazamiento de las pistas", () => {
  // Este test existe porque la primera pista del valle cayó dentro del cauce
  // del río: quedaba bajo el agua y no se descubría hasta arrancar el juego.
  // Un escenario nuevo mal colocado tiene que fallar aquí, no en la pantalla.
  //
  // La holgura es de veinte metros salvo que el escenario declare otra cosa,
  // que es lo que hacen los campos pegados al mar: Lanzarote tiene la pista a
  // nueve metros y medio y el agua en dos. Ver `orilla` en `scenarios.ts`.
  it.each(SCENARIOS.map((s) => [s.id, s] as const))(
    "%s: la pista está en seco y por encima del agua",
    (_id, scenario) => {
      const terrain = new Terrain(scenario);
      expect(terrain.runwayElevation).toBeGreaterThan(
        scenario.waterLevel + (scenario.orilla ?? 20),
      );
    },
  );

  /*
   * Y **la pista entera**, no solo su punto de referencia.
   *
   * Es la pregunta que la de arriba no llega a hacer: una pista con la
   * cabecera metida en el agua y el otro extremo en tierra sale bien colocada
   * mirando un solo punto. En los campos con la orilla declarada, esto es lo
   * que queda de guardarraíl, así que tiene que ser el de verdad — cada metro
   * de asfalto por encima de la lámina.
   */
  it.each(SCENARIOS.map((s) => [s.id, s] as const))(
    "%s: y no solo su punto medio: la pista entera está fuera del agua",
    (_id, scenario) => {
      const terrain = new Terrain(scenario);
      const { x, z, heading, length, width } = scenario.runway;
      const rad = (heading * Math.PI) / 180;
      const ux = Math.sin(rad);
      const uz = -Math.cos(rad);
      let peor = Infinity;
      for (let i = -20; i <= 20; i++) {
        const d = (i / 20) * (length / 2);
        for (const lado of [-width / 2, 0, width / 2]) {
          peor = Math.min(
            peor,
            terrain.sampleHeight(
              x + ux * d - uz * lado,
              z + uz * d + ux * lado,
            ),
          );
        }
      }
      expect(peor).toBeGreaterThan(scenario.waterLevel);
    },
  );
});

/*
 * El fichero de relieve, leído con el `fs` de Node pedido en marcha: ver
 * `flaps-del-modelo.test.ts`, que explica por qué no se importa por su nombre.
 */
const fs = (
  globalThis as unknown as {
    process: { getBuiltinModule(nombre: string): unknown };
  }
).process.getBuiltinModule("node:fs") as {
  existsSync(ruta: string): boolean;
  readFileSync(ruta: string): Uint8Array;
};

/** El escenario con su relieve medido puesto, o `null` si no lo tiene. */
function conSuRelieve(escenario: Scenario): Scenario | null {
  const ruta = `data/terrain/${escenario.id}.bin`;
  if (!fs.existsSync(ruta)) return null;
  const bytes = fs.readFileSync(ruta);
  // Copiado, que un `Int16Array` pide el comienzo alineado a dos bytes.
  const datos = new Int16Array(Uint8Array.from(bytes).buffer);
  const resolucion = Math.round(Math.sqrt(datos.length));
  return { ...escenario, relieve: { datos, resolucion } };
}

describe("el aeródromo se asienta en tierra", () => {
  /*
   * **Y no saca tierra del mar.** El aplanado del recinto es una banda a los
   * dos lados de la pista, tan ancha como lo más apartado que haya que
   * sostener —la terminal de Fuerteventura, en el lado de tierra—, más su
   * rampa. En el lado del mar esa banda subía el fondo a la cota del
   * aeródromo: una meseta de diecisiete metros metida en el agua, con la
   * fotografía del mar estirada encima. Y el mar del PNOA junto a la costa
   * viene a cuadros de colores, así que lo que se veía llegando a Fuerteventura
   * era «una tira de cuadrados marrones, granates y negros sobre el mar».
   *
   * Lo que el mapa medido pone bajo el agua se queda bajo el agua, salvo lo que
   * lleve pavimento encima o al lado —dos nudos—, que eso sí hay que
   * sostenerlo.
   */
  for (const base of SCENARIOS) {
    const escenario = conSuRelieve(base);
    const aero = escenario?.aerodrome;
    if (!escenario || !aero) continue;
    it(`${escenario.id}: ningún nudo de mar sale del agua sin pavimento`, () => {
      const antes = buildHeightfield(escenario);
      const t = new Terrain(escenario);
      const malla = t.group.getObjectByName("terreno") as Mesh;
      const pos = malla.geometry.getAttribute("position");
      const nivel = escenario.waterLevel;
      const paso = escenario.size / escenario.segments;
      let deMar = 0;
      let sacados = 0;
      for (let i = 0; i < pos.count; i++) {
        if (antes[i]! > nivel) continue;
        deMar++;
        if (pos.getY(i) <= nivel) continue;
        // En los ejes del fichero del aeródromo: la Y apunta al norte.
        const enSuSitio = cercaDelPavimento(aero, [pos.getX(i), -pos.getZ(i)], 2 * paso);
        if (!enSuSitio) sacados++;
      }
      // Que no pase en vacío en las islas, que tienen mar que mirar. Las
      // lecciones de Paraguay pueden no tener un solo nudo bajo su río.
      if (escenario.waterLevel <= 2) expect(deMar).toBeGreaterThan(0);
      expect(sacados).toBe(0);
    });

    /*
     * **Pero lo que lleva pavimento al lado sí se sostiene**, y la plataforma
     * es pavimento. Los dos nudos de margen solo veían pistas y calles, y en
     * Gando siete nudos de mar pegados a la plataforma grande se quedaron a la
     * cota del agua: la rejilla interpola hacia ellos y el suelo de la
     * plataforma caía hasta veintisiete centímetros por metro. Rodando a
     * treinta por hora eso despega las ruedas —ver `verificar-suelo.mjs`, que
     * lo mide igual en el juego—.
     *
     * Se recorre lo mismo que allí: el contorno de cada plataforma y las
     * cuerdas entre vértices opuestos, metro a metro.
     */
    it(`${escenario.id}: la plataforma no cae bajo las ruedas`, () => {
      const t = new Terrain(escenario);
      const CAIDA_QUE_DESPEGA = 0.12;
      let saltos = 0;
      let peor = 0;
      for (const a of aero.aprons) {
        const c = a.polygon.map(([x, y]) => [x, -y] as const);
        const mitad = Math.floor(c.length / 2);
        const cruces = c.slice(0, mitad).flatMap((p, i) => [p, c[i + mitad]!]);
        const puntos = [...c, c[0]!, ...cruces];
        for (let i = 0; i < puntos.length - 1; i++) {
          const [ax, az] = puntos[i]!;
          const [bx, bz] = puntos[i + 1]!;
          const largo = Math.hypot(bx - ax, bz - az);
          if (largo < 1) continue;
          let antes = t.sampleHeight(ax, az);
          for (let d = 1; d <= largo; d++) {
            const y = t.sampleHeight(ax + ((bx - ax) * d) / largo, az + ((bz - az) * d) / largo);
            if (antes - y > CAIDA_QUE_DESPEGA) saltos++;
            peor = Math.max(peor, antes - y);
            antes = y;
          }
        }
      }
      expect({ saltos, peor: +peor.toFixed(2) }).toEqual({
        saltos: 0,
        peor: expect.any(Number),
      });
    });
  }
});

describe("el suelo fuera del mapa fino", () => {
  /*
   * **Fuera del escenario el suelo era una meseta invisible.**
   *
   * El mapa de alturas cubre dieciocho kilómetros y fuera devolvía el borde
   * repetido: una llanura a la cota del último nudo, sin dibujar, contra la que
   * se choca. Con el mundo de la foto puesto se tapaba con las teselas; sin
   * ellas —y a cuentas del Espacio Económico Europeo no se sirven— quedaba al
   * aire.
   *
   * Medido volando de Tenerife Norte a Tenerife Sur, a treinta kilómetros y
   * sobre mar abierto: **1409 metros de suelo**. El mapa del horizonte, que
   * lleva ahí desde que el Teide no cabía y solo se dibujaba, dice cero.
   */
  const conHorizonte = (cotas: number[], lado: number) => {
    const resolucion = Math.round(Math.sqrt(cotas.length));
    return {
      ...VALLE_CORDILLERA,
      relieveLejano: { datos: Int16Array.from(cotas), resolucion },
      vecesLejos: lado / VALLE_CORDILLERA.size,
    };
  };

  it("sale del mapa del horizonte y no del borde repetido", () => {
    // Un horizonte de 2×2 nudos: todo a cien metros menos la esquina.
    const lado = VALLE_CORDILLERA.size * 6;
    const t = new Terrain(conHorizonte([100, 100, 100, 100], lado));
    const fuera = VALLE_CORDILLERA.size / 2 + 1000;
    expect(t.sampleHeight(fuera, 0)).toBeCloseTo(100, 0);
    // Y dentro del mapa fino manda el mapa fino, no el horizonte.
    expect(t.sampleHeight(0, 0)).not.toBeCloseTo(100, 0);
  });

  it("y quien sabe más contesta antes", () => {
    /*
     * El orden importa y es el que se rompe solo: el vecino —otro aeropuerto
     * puesto a su distancia, con su mapa de un metro— tiene que contestar
     * antes que el horizonte, que va a trescientos metros por muestra.
     */
    const lado = VALLE_CORDILLERA.size * 6;
    const t = new Terrain(conHorizonte([100, 100, 100, 100], lado));
    const fuera = VALLE_CORDILLERA.size / 2 + 1000;
    t.ponerSueloLejano((x) => (x > 0 ? 777 : null));
    expect(t.sampleHeight(fuera, 0)).toBe(777);
    // Y donde el de más detalle dice «no sé», contesta el horizonte.
    expect(t.sampleHeight(-fuera, 0)).toBeCloseTo(100, 0);
  });

  it("y más allá del horizonte se vuelve al borde repetido", () => {
    // El mundo se acaba en alguna parte, y ahí lo que había antes sigue
    // valiendo: es suelo que nadie va a pisar en un vuelo.
    const lado = VALLE_CORDILLERA.size * 6;
    const t = new Terrain(conHorizonte([100, 100, 100, 100], lado));
    /*
     * El borde del mapa fino, repetido. Ya no se distingue por la cota —el
     * borde va fundido con el horizonte, ver «el borde del mapa fino»—, así
     * que se mira que sea él: el último nudo, y no el horizonte de al lado.
     */
    const borde = VALLE_CORDILLERA.size / 2;
    expect(t.sampleHeight(lado, 1234)).toBe(t.sampleHeight(borde, 1234));
  });

  it("y sin mapa del horizonte se comporta como siempre", () => {
    // Los escenarios sin relieve medido no cambian de comportamiento.
    const t = new Terrain(VALLE_CORDILLERA);
    const borde = VALLE_CORDILLERA.size / 2;
    expect(t.sampleHeight(borde + 5000, 0)).toBeCloseTo(
      t.sampleHeight(borde, 0),
      1,
    );
  });
});

describe("el borde del mapa fino, fundido con el de fuera", () => {
  /*
   * **Al cruzar el borde del mapa fino el suelo saltaba**: fuera se pisa y se
   * dibuja el horizonte, de trescientos metros por muestra, y en una ladera
   * los dos mapas se separan decenas de metros. Medido con
   * `scripts/ver-costura.mjs`, solo sobre tierra: hasta 141,5 m en cuatro
   * metros en La Palma. Ver `Terrain.fundirElBorde`.
   */
  const MITAD = VALLE_CORDILLERA.size / 2;
  /** Un llano a 500 m en el mapa fino y el horizonte cien metros más alto: el escalón sin monte. */
  const escalon = (): Scenario => ({
    ...VALLE_CORDILLERA,
    relieve: { datos: Int16Array.from([500, 500, 500, 500]), resolucion: 2 },
    relieveLejano: { datos: Int16Array.from([600, 600, 600, 600]), resolucion: 2 },
    vecesLejos: 6,
  });

  it("no deja escalón en el borde: a dos metros de cada lado, la misma cota", () => {
    const t = new Terrain(escalon());
    let peor = 0;
    for (let k = -MITAD; k <= MITAD; k += 250)
      for (const [x, z, ex, ez] of [
        [MITAD, k, 1, 0],
        [-MITAD, k, -1, 0],
        [k, MITAD, 0, 1],
        [k, -MITAD, 0, -1],
      ] as const)
        peor = Math.max(peor, Math.abs(t.sampleHeight(x + 2 * ex, z + 2 * ez) - t.sampleHeight(x - 2 * ex, z - 2 * ez)));
    // Antes, los cien metros enteros.
    expect(peor).toBeLessThan(0.5);
  });

  it("y por dentro de la franja, el mapa fino tal cual", () => {
    const t = new Terrain(escalon());
    expect(t.sampleHeight(0, 0)).toBe(500);
    expect(t.sampleHeight(MITAD - FRANJA_DEL_BORDE - 50, 0)).toBe(500);
    expect(t.sampleHeight(0, -(MITAD - FRANJA_DEL_BORDE - 50))).toBe(500);
    // Y la pista, a la suya.
    expect(t.runwayElevation).toBe(500);
  });

  it("y lo dibujado es lo pisado: el borde de la malla fina, en el horizonte que sigue, sin rendija", () => {
    const t = new Terrain(escalon());
    const pos = (t.group.getObjectByName("terreno") as Mesh).geometry.getAttribute("position");
    let enElBorde = 0;
    let peorBorde = 0;
    let peorPisado = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = pos.getY(i);
      peorPisado = Math.max(peorPisado, Math.abs(t.sampleHeight(x, z) - y));
      if (Math.max(Math.abs(x), Math.abs(z)) < MITAD - 0.01) continue;
      enElBorde++;
      peorBorde = Math.max(peorBorde, Math.abs(y - t.cotaDelHorizonteEn(x, z)!));
    }
    expect(enElBorde).toBeGreaterThan(1000);
    expect(peorBorde).toBeLessThan(0.01);
    expect(peorPisado).toBeLessThan(0.01);
  });

  it("y sin horizonte, el borde se queda como estaba", () => {
    const { relieveLejano: _sin, ...sinHorizonte } = escalon();
    const t = new Terrain(sinHorizonte);
    expect(t.sampleHeight(MITAD - 1, 0)).toBe(500);
  });

  it("y con lo de fuera dado aparte —el horizonte de casa, para el mapa de un vecino—, con eso", () => {
    const { relieveLejano: _sin, ...sinHorizonte } = escalon();
    const t = new Terrain(sinHorizonte, new Date(), () => 777);
    expect(t.sampleHeight(MITAD, 0)).toBeCloseTo(777, 3);
    expect(t.sampleHeight(0, 0)).toBe(500);
  });

  /*
   * **Y en los campos de verdad**, con sus dos mapas: el escalón medido en el
   * juego, y que la franja no toque ni un centímetro de pista, calle ni
   * plataforma.
   */
  const conSusDosMapas = (base: Scenario): Scenario | null => {
    const fino = conSuRelieve(base);
    const ruta = `data/terrain/${base.id}-lejos.bin`;
    if (!fino || !fs.existsSync(ruta)) return null;
    const datos = new Int16Array(Uint8Array.from(fs.readFileSync(ruta)).buffer);
    return { ...fino, relieveLejano: { datos, resolucion: Math.round(Math.sqrt(datos.length)) } };
  };
  for (const base of SCENARIOS) {
    const escenario = conSusDosMapas(base);
    const aero = escenario?.aerodrome;
    if (!escenario || !aero) continue;
    it(`${escenario.id}: sin escalón sobre tierra al cruzar el borde, y la pista, las calles y la plataforma donde estaban`, () => {
      const t = new Terrain(escenario);
      const { relieveLejano: _sin, ...soloElFino } = escenario;
      const antes = new Terrain(soloElFino);
      const mitad = escenario.size / 2;
      const nivel = escenario.waterLevel;
      const paso = escenario.size / escenario.segments;

      /*
       * El escalón al cruzar el borde, sobre tierra, en cada nudo del borde: a
       * un decímetro de cada lado, para que la pendiente del propio monte no
       * cuente —en la costa, el mar del horizonte va hundido y la cara que
       * baja a él pasa de 1 en pendiente: a dos metros de cada lado, como
       * `ver-costura.mjs`, eso son ocho metros sin escalón ninguno—.
       */
      let peor = 0;
      let puntos = 0;
      for (let j = 5; j <= escenario.segments - 5; j++) {
        const k = -mitad + j * paso;
        for (const [x, z, ex, ez] of [
          [mitad, k, 1, 0],
          [-mitad, k, -1, 0],
          [k, mitad, 0, 1],
          [k, -mitad, 0, -1],
        ] as const) {
          const dentro = t.sampleHeight(x - 0.1 * ex, z - 0.1 * ez);
          const fuera = t.sampleHeight(x + 0.1 * ex, z + 0.1 * ez);
          if (esAguaDeCasa(dentro, nivel) || esAguaDeCasa(fuera, nivel)) continue;
          puntos++;
          peor = Math.max(peor, Math.abs(fuera - dentro));
        }
      }

      // Lo que cambia la franja, nudo a nudo, contra el mapa fino solo.
      const malla = (u: Terrain) => (u.group.getObjectByName("terreno") as Mesh).geometry.getAttribute("position");
      const ahora = malla(t);
      const sinFundir = malla(antes);
      let cambiados = 0;
      let fueraDeLaFranja = 0;
      let enElPavimento = 0;
      for (let i = 0; i < ahora.count; i++) {
        if (ahora.getY(i) === sinFundir.getY(i)) continue;
        cambiados++;
        const x = ahora.getX(i);
        const z = ahora.getZ(i);
        if (mitad - Math.max(Math.abs(x), Math.abs(z)) >= FRANJA_DEL_BORDE) fueraDeLaFranja++;
        // En los ejes del fichero del aeródromo: la Y apunta al norte.
        if (cercaDelPavimento(aero, [x, -z], 2 * paso)) enElPavimento++;
      }
      console.log(`${escenario.id}: escalón sobre tierra ${peor.toFixed(2)} m en ${puntos} puntos; ${cambiados} nudos fundidos`);
      expect(puntos).toBeGreaterThan(0);
      expect(peor).toBeLessThan(1);
      expect({ fueraDeLaFranja, enElPavimento }).toEqual({ fueraDeLaFranja: 0, enElPavimento: 0 });
      expect(t.runwayElevation).toBe(antes.runwayElevation);
      for (const pista of aero.runways)
        for (const u of Object.values(pista.thresholds))
          if (u?.xy) expect(t.cotaDeLaPista(u.xy[0], -u.xy[1])).toBe(antes.cotaDeLaPista(u.xy[0], -u.xy[1]));
    });
  }
});

describe("el mar abierto del mapa fino", () => {
  /*
   * El fondo del mar a dos metros bajo el agua no se distingue de ella en el
   * fondo de profundidad a ochenta kilómetros: el mar de la isla de enfrente
   * salía rayado y su costa, con un zócalo que parecía flotar. Lo que queda
   * entero bajo el agua no se malla. El cauce del río del valle es ese caso:
   * baja hasta treinta y dos metros bajo el nivel.
   */
  const nivel = VALLE_CORDILLERA.waterLevel;
  const bajoElAgua = (t: Terrain): { triangulos: number; nudos: number } => {
    const malla = t.group.getObjectByName("terreno") as Mesh;
    const pos = malla.geometry.getAttribute("position");
    const indice = malla.geometry.getIndex()!;
    let triangulos = 0;
    for (let i = 0; i < indice.count; i += 3) {
      const tres = [indice.getX(i), indice.getX(i + 1), indice.getX(i + 2)];
      if (tres.every((v) => pos.getY(v) <= nivel)) triangulos++;
    }
    let nudos = 0;
    for (let v = 0; v < pos.count; v++) if (pos.getY(v) <= nivel) nudos++;
    return { triangulos, nudos };
  };

  it("no dibuja un solo cuadro que quede entero bajo el agua", () => {
    const t = new Terrain(VALLE_CORDILLERA);
    const { triangulos, nudos } = bajoElAgua(t);
    // Que la prueba no pase en vacío: tiene que haber fondo que quitar.
    expect(nudos).toBeGreaterThan(0);
    // Un triángulo de un cuadro de costa puede tener sus tres esquinas bajo
    // el agua si la cuarta está en tierra; un cuadro entero, no. Se mira que
    // ninguno de los que quedan tenga las cuatro: cada par de triángulos
    // comparte cuadro.
    const malla = t.group.getObjectByName("terreno") as Mesh;
    const pos = malla.geometry.getAttribute("position");
    const indice = malla.geometry.getIndex()!;
    let enteros = 0;
    for (let i = 0; i < indice.count; i += 6) {
      const cuatro = new Set<number>();
      for (let k = 0; k < 6; k++) cuatro.add(indice.getX(i + k));
      if ([...cuatro].every((v) => pos.getY(v) <= nivel)) enteros++;
    }
    expect(enteros).toBe(0);
    expect(triangulos).toBeLessThan(indice.count / 3);
  });

  it("y con menos detalle, tampoco", () => {
    const t = new Terrain(VALLE_CORDILLERA);
    t.ponerDetalle(4);
    const malla = t.group.getObjectByName("terreno") as Mesh;
    const pos = malla.geometry.getAttribute("position");
    const indice = malla.geometry.getIndex()!;
    let enteros = 0;
    for (let i = 0; i < indice.count; i += 6) {
      const cuatro = new Set<number>();
      for (let k = 0; k < 6; k++) cuatro.add(indice.getX(i + k));
      if ([...cuatro].every((v) => pos.getY(v) <= nivel)) enteros++;
    }
    expect(enteros).toBe(0);
  });

  it("pero la cota del suelo sigue siendo la del mapa, agua incluida", () => {
    const t = new Terrain(VALLE_CORDILLERA);
    const lado = VALLE_CORDILLERA.size;
    let bajo = false;
    for (let i = 0; i < 400 && !bajo; i++)
      for (let j = 0; j < 400 && !bajo; j++)
        if (t.sampleHeight((i / 400 - 0.5) * lado, (j / 400 - 0.5) * lado) < nivel)
          bajo = true;
    expect(bajo).toBe(true);
  });
});

describe("las orillas que mira el agua", () => {
  /*
   * El agua pregunta al mapa si donde cae hay tierra, porque de lejos el
   * fondo de profundidad no separa la lámina de un llano que le queda a
   * pocos metros por encima: en Asunción, el Chaco salía cruzado de rayas de
   * agua que parpadeaban. Ver `Terrain.vestirElAgua`.
   */
  const nivel = VALLE_CORDILLERA.waterLevel;

  it("dice la misma cota sobre el agua que la malla que se dibuja, en cualquier punto", () => {
    /*
     * **La de la malla, en sus dos triángulos**, y no la del suelo que se
     * pisa, que reparte cada cuadro a cuatro esquinas. Lo que el agua tiene
     * que saber es por dónde cruza la malla su lámina: con el reparto a
     * cuatro esquinas, en la costa del horizonte se quitaba el agua encima
     * de la rampa del mar hundido y salían dientes oscuros. Ver
     * `GLSL_DE_LAS_ORILLAS` en `world/sky.ts`.
     */
    const t = new Terrain(VALLE_CORDILLERA);
    const { fina } = t.mapasDeOrillas();
    const lado = VALLE_CORDILLERA.size;
    const n = VALLE_CORDILLERA.segments + 1;
    const paso = lado / VALLE_CORDILLERA.segments;
    const pos = (t.group.getObjectByName("terreno") as Mesh).geometry.getAttribute("position");
    /** La cota de la malla en un punto, y la mayor de sus nudos sobre el agua. */
    const malla = (x: number, z: number): { cota: number; mayor: number } => {
      const gx = (x + lado / 2) / paso;
      const gz = (z + lado / 2) / paso;
      const c = Math.min(Math.floor(gx), n - 2);
      const f = Math.min(Math.floor(gz), n - 2);
      let mayor = 0;
      const cota = enLosDosTriangulos(
        (cc, ff) => {
          const y = pos.getY(ff * n + cc);
          mayor = Math.max(mayor, Math.abs(y - nivel));
          return y;
        },
        c,
        f,
        gx - c,
        gz - f,
      );
      return { cota, mayor };
    };
    let tierra = 0;
    let agua = 0;
    for (let i = 0; i < 40; i++)
      for (let j = 0; j < 40; j++) {
        const x = ((i + 0.37) / 40 - 0.5) * lado * 0.98;
        const z = ((j + 0.61) / 40 - 0.5) * lado * 0.98;
        const sobre = sobreElAguaEn(fina, x, z)!;
        const { cota, mayor } = malla(x, z);
        const suelo = cota - nivel;
        /*
         * En medio flotante: al milímetro cerca del cero y a una parte en mil
         * lejos de él — de lo que miden los nudos, que el triángulo mezcla
         * tres y el error de cada uno es una parte en dos mil de lo suyo.
         */
        const holgura = 0.002 + mayor * 0.001;
        expect(Math.abs(sobre - suelo)).toBeLessThan(holgura);
        if (Math.abs(suelo) > holgura) expect(Math.sign(sobre)).toBe(Math.sign(suelo));
        if (sobre > 0) tierra++;
        else agua++;
      }
    // Que la prueba no pase en vacío: el valle tiene río.
    expect(tierra).toBeGreaterThan(0);
    expect(agua).toBeGreaterThan(0);
  });

  it("y lo lee de lo que se dibuja, no del mapa", () => {
    // Moldear el mapa después de mallar no mueve la orilla que se ve.
    const t = new Terrain(VALLE_CORDILLERA);
    const datos = (): number[] =>
      Array.from(t.mapasDeOrillas().fina.textura.image.data as Uint16Array);
    const antes = datos();
    t.subirTodo(5);
    expect(datos()).toEqual(antes);
  });

  /** Un escenario con horizonte: una rampa que cruza el agua de oeste a este. */
  function conHorizonte(): Scenario {
    const resolucion = 65;
    const datos = new Int16Array(resolucion * resolucion);
    for (let f = 0; f < resolucion; f++)
      for (let c = 0; c < resolucion; c++)
        datos[f * resolucion + c] = nivel - 40 + c * 2;
    return { ...VALLE_CORDILLERA, relieveLejano: { datos, resolucion } };
  }

  it("con el mar del horizonte hundido, como su malla", () => {
    const esc = conHorizonte();
    const t = new Terrain(esc);
    const { lejana } = t.mapasDeOrillas();
    expect(lejana).not.toBeNull();
    const lejos = esc.relieveLejano!;
    for (let c = 0; c < lejos.resolucion; c++) {
      const h = lejos.datos[c]!;
      /*
       * Y tierra adentro, lo que queda muy por debajo de la lámina es tierra
       * baja y no agua de casa: sale como tierra, con su altura bajo la
       * lámina en positivo. Ver `esAguaDeCasa`.
       */
      expect(nudoDeOrillas(lejana!, c)).toBe(
        esAguaDeCasa(h, nivel) ? -30 : h <= nivel ? nivel - h : h - nivel,
      );
    }
  });

  it("y la costa del horizonte, sin dientes: el agua se quita justo donde la malla sale de ella", () => {
    /*
     * Una isla redonda en el horizonte, con el mar hundido treinta metros. En
     * cada triángulo de la malla que cruza el agua, la orilla que dice el mapa
     * tiene que ser la raya en la que cruza el triángulo: con el reparto a
     * cuatro esquinas, el agua se quitaba encima de la rampa que baja al
     * fondo y se veía una cuña oscura en cada cuadro de costa.
     */
    const resolucion = 65;
    const datos = new Int16Array(resolucion * resolucion);
    for (let f = 0; f < resolucion; f++)
      for (let c = 0; c < resolucion; c++) {
        // El mar, dos metros bajo la lámina: agua de casa, que se hunde.
        const d = Math.hypot(c - 50, f - 32);
        datos[f * resolucion + c] = Math.round(nivel - 2 + Math.max(0, 400 - d * 90));
      }
    const esc: Scenario = { ...VALLE_CORDILLERA, relieveLejano: { datos, resolucion } };
    const t = new Terrain(esc);
    const { lejana } = t.mapasDeOrillas();
    const malla = t.group.getObjectByName("horizonte") as Mesh;
    const pos = malla.geometry.getAttribute("position");
    const ind = malla.geometry.getIndex()!;
    let cruzan = 0;
    let mirados = 0;
    for (let k = 0; k < ind.count; k += 3) {
      const v = [ind.getX(k), ind.getX(k + 1), ind.getX(k + 2)];
      const y = v.map((i) => pos.getY(i) - nivel);
      if (Math.min(...y) >= 0 || Math.max(...y) <= 0) continue;
      cruzan++;
      for (let a = 1; a < 10; a++)
        for (let b = 1; a + b < 10; b++) {
          const w = [a / 10, b / 10, 1 - a / 10 - b / 10];
          const x = w.reduce((s, wi, j) => s + wi * pos.getX(v[j]!), 0);
          const z = w.reduce((s, wi, j) => s + wi * pos.getZ(v[j]!), 0);
          const enLaMalla = w.reduce((s, wi, j) => s + wi * y[j]!, 0);
          if (Math.abs(enLaMalla) < 0.05) continue;
          const sobre = sobreElAguaEn(lejana!, x, z)!;
          expect(Math.sign(sobre), `en ${x.toFixed(0)}, ${z.toFixed(0)}`).toBe(Math.sign(enLaMalla));
          mirados++;
        }
    }
    // Que la prueba no pase en vacío: la isla tiene costa.
    expect(cruzan).toBeGreaterThan(20);
    expect(mirados).toBeGreaterThan(200);
  });

  it("y la costa no sale más allá de medio camino hacia la muestra de mar, ni en un acantilado", () => {
    /*
     * Con el mar hundido treinta metros, un acantilado de trescientos ponía
     * la orilla al noventa por ciento del camino hacia la muestra de mar: una
     * cuña de tierra mar adentro en cada cuadro de costa, con la foto del mar
     * encima. Ver `cotasLejanas`.
     */
    const resolucion = 65;
    const datos = new Int16Array(resolucion * resolucion);
    // Al oeste de la columna 50, mar; al este, un acantilado de 300 m en la
    // mitad norte y una playa a 5 m en la sur.
    for (let f = 0; f < resolucion; f++)
      for (let c = 0; c < resolucion; c++)
        datos[f * resolucion + c] = c < 50 ? nivel - 2 : f < 32 ? nivel + 300 : nivel + 5;
    const esc: Scenario = { ...VALLE_CORDILLERA, relieveLejano: { datos, resolucion } };
    const t = new Terrain(esc);
    const { lejana } = t.mapasDeOrillas();
    const tamano = esc.size * vecesLejosDe(esc);
    const paso = tamano / (resolucion - 1);
    const x = (c: number): number => -tamano / 2 + c * paso;
    const z = (fila: number): number => -tamano / 2 + fila * paso;
    // Entre el nudo 49 (mar) y el 50 (tierra): en el acantilado, la orilla
    // en medio, y no al noventa por ciento hacia el mar.
    expect(sobreElAguaEn(lejana!, x(49.6), z(10))!).toBeGreaterThan(0);
    expect(sobreElAguaEn(lejana!, x(49.4), z(10))!).toBeLessThan(0);
    expect(sobreElAguaEn(lejana!, x(49.15), z(10))!).toBeLessThan(0);
    /*
     * Y en la playa, del lado de la tierra, como estaba: ahí el mar sigue
     * hundido sus treinta metros —menos, y de lejos el fondo de profundidad
     * no lo separaría del agua— y la orilla no se mueve más de un séptimo de
     * cuadro.
     */
    expect(sobreElAguaEn(lejana!, x(49.9), z(50))!).toBeGreaterThan(0);
    expect(sobreElAguaEn(lejana!, x(49.6), z(50))!).toBeLessThan(0);
  });

  it("y sin mirar sobre el mapa fino de una isla vecina", () => {
    const esc = conHorizonte();
    const t = new Terrain(esc);
    const tamano = esc.size * vecesLejosDe(esc);
    // Un vecino en la parte alta de la rampa, donde todo es tierra.
    const vecino = { x: tamano * 0.35, z: 0, medio: tamano * 0.08 };
    t.recortarElHorizonte([vecino]);
    const { lejana } = t.mapasDeOrillas();
    expect(sobreElAguaEn(lejana!, vecino.x, vecino.z)).toBe(SIN_ORILLA);
    // Y fuera de él, lo de siempre.
    expect(sobreElAguaEn(lejana!, vecino.x, tamano * 0.3)!).toBeGreaterThan(0);
  });

  /*
   * Tierra adentro cada campo tiene su agua: el Paraná en Ciudad del Este a
   * ciento cinco metros, Asunción a ochenta y nueve. Donde manda un campo con
   * otro nivel, el agua de casa no se pinta, que tapaba Asunción entera.
   */
  it("y donde manda un campo con otra agua, la de casa no se pinta", () => {
    const esc = conHorizonte();
    const t = new Terrain(esc);
    const tamano = esc.size * vecesLejosDe(esc);
    // En la parte baja de la rampa, donde el agua de casa lo cubriría todo.
    const vecino = {
      x: -tamano * 0.45,
      z: 0,
      medio: tamano * 0.04,
      nivel: nivel - 30,
    };
    t.recortarElHorizonte([vecino]);
    const { lejana } = t.mapasDeOrillas();
    // Sobre su mapa y alrededor, tierra para el agua de casa.
    expect(sobreElAguaEn(lejana!, vecino.x, vecino.z)).toBe(-SIN_ORILLA);
    expect(sobreElAguaEn(lejana!, -tamano * 0.4, tamano * 0.2)).toBe(-SIN_ORILLA);
    // Y más cerca de casa que de él, lo de siempre: agua bajo el nivel.
    expect(sobreElAguaEn(lejana!, -tamano * 0.2, 0)!).toBeLessThan(0);
    // Con la misma agua, como antes: el de casa se pinta encima.
    t.recortarElHorizonte([{ ...vecino, nivel }]);
    expect(sobreElAguaEn(t.mapasDeOrillas().lejana!, vecino.x, vecino.z)).toBe(
      SIN_ORILLA,
    );
  });

  it("y se los pone al agua en cuanto recibe su material", () => {
    const t = new Terrain(VALLE_CORDILLERA);
    const u = uniformesDeOrillas();
    t.ponerMaterialDelAgua(new ShaderMaterial({ uniforms: u }));
    expect(u.conOrillas.value).toBe(1);
    expect(u.orillaFina.value).not.toBeNull();
    const n = VALLE_CORDILLERA.segments + 1;
    const paso = VALLE_CORDILLERA.size / VALLE_CORDILLERA.segments;
    const s = u.orillaFinaSitio.value as Vector4;
    expect(s.x).toBeCloseTo(-VALLE_CORDILLERA.size / 2, 6);
    expect(s.z).toBeCloseTo(1 / paso, 9);
    expect(s.w).toBe(n);
    // Sin horizonte, no hay mapa lejano que mirar.
    expect(u.hayOrillaLejana.value).toBe(0);
  });

  it("y le dice a la cúpula hasta dónde tapa, sin pasar del plano lejano", () => {
    /*
     * La cúpula no calcula el mar que el agua tapa del todo. Para eso tiene
     * que saber hasta dónde llega el disco, y no más allá de lo que se
     * dibuja: el agua que queda detrás del plano lejano no se pinta, y ahí
     * el mar tiene que seguir poniéndolo la cúpula.
     */
    const t = new Terrain(VALLE_CORDILLERA);
    const u = { ...uniformesDeOrillas(), radioDelAgua: { value: 0 } };
    t.ponerMaterialDelAgua(new ShaderMaterial({ uniforms: u }));
    const disco = (t.group.getObjectByName("agua") as Mesh).geometry
      .boundingSphere!.radius;
    expect(disco).toBeGreaterThan(VALLE_CORDILLERA.size / 2);
    expect(u.radioDelAgua.value).toBeCloseTo(disco, 3);
    t.ponerMaterialDelAgua(new ShaderMaterial({ uniforms: u }), 1000);
    expect(u.radioDelAgua.value).toBe(1000);
    // Y con el agua apagada —el mundo de fotografías—, no tapa nada.
    (t.group.getObjectByName("agua") as Mesh).visible = false;
    t.llevarElAguaA(0, 0);
    expect(u.radioDelAgua.value).toBe(0);
  });
});

describe("la foto del mapa fino, fundida con la de fuera junto a su borde", () => {
  /*
   * **La raya recta donde se acaba la foto del mapa fino.** Con el relieve ya
   * fundido —ver «el borde del mapa fino, fundido con el de fuera»—, seguía
   * en el suelo el paso de la foto fina, a ocho metros por píxel, a la de
   * fuera: en Asunción, una diagonal clara cruzando el barrio. Ver
   * `Terrain.fundirLaFotoCon`.
   */
  const MITAD = VALLE_CORDILLERA.size / 2;
  const conHorizonte = (): Scenario => {
    const resolucion = 33;
    return {
      ...VALLE_CORDILLERA,
      relieve: { datos: Int16Array.from([500, 500, 500, 500]), resolucion: 2 },
      relieveLejano: { datos: new Int16Array(resolucion * resolucion).fill(600), resolucion },
      vecesLejos: 6,
    };
  };
  /** Una foto con su proyección, que es afín como la de `ortofoto.ts`. */
  const foto = (escala: number, u0 = 0.5, v0 = 0.5) => ({
    textura: new Texture(),
    uv: (x: number, z: number) => ({ u: u0 + x / escala, v: v0 - z / escala }),
  });
  /** El grano se pinta en un lienzo, y aquí no hay página: uno de mentira. */
  const sinPagina = <T,>(hacer: () => T): T => {
    vi.stubGlobal("document", {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({
          createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
          putImageData: () => {},
        }),
      }),
    });
    try {
      return hacer();
    } finally {
      vi.unstubAllGlobals();
    }
  };
  /** El programa del terreno fino tal como lo compilaría la tarjeta. */
  const programa = (t: Terrain) => {
    const m = (t.group.getObjectByName("terreno") as Mesh).material as MeshLambertMaterial;
    const s = {
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: "void main() {\n#include <begin_vertex>\n}",
      fragmentShader: "void main() {\n#include <map_fragment>\n#include <color_fragment>\n}",
    };
    m.onBeforeCompile(s as never, {} as WebGLRenderer);
    return { m, s, u: (n: string) => s.uniforms[n]?.value };
  };
  const veces = (texto: string, trozo: string) => texto.split(trozo).length - 1;

  it("el terreno fino lleva la foto del horizonte, su exposición y la franja", () => {
    const t = new Terrain(conHorizonte());
    const lejana = foto(400000);
    sinPagina(() => t.ponerOrtofoto(foto(18000)));
    t.ponerOrtofotoLejana(lejana, 0.8);
    const { m, s, u } = programa(t);
    expect(u("fotoHorizonte")).toBe(lejana.textura);
    expect(u("ajusteHorizonte")).toBeCloseTo(0.8);
    expect(u("medioLadoFino")).toBe(MITAD);
    expect(u("fundidoFino")).toBe(Math.min(FRANJA_DEL_BORDE, MITAD / 2));
    expect(veces(s.fragmentShader, "uniform sampler2D fotoHorizonte;")).toBe(1);
    expect(veces(s.vertexShader, "varying vec2 vEnElMapaFino;")).toBe(1);
    // La foto fina se lee una vez, dentro del fundido, y el grano va detrás.
    expect(s.fragmentShader).not.toContain("#include <map_fragment>");
    expect(s.fragmentShader.indexOf("// fin de la foto")).toBeLessThan(
      s.fragmentShader.indexOf("uvGrano"),
    );
    expect(m.customProgramCacheKey()).toBe("grano-del-suelo+fundido");
  });

  it("y llegue antes o después que la foto fina, y con lo pintado encima, sigue puesto una vez", () => {
    const t = new Terrain(conHorizonte());
    const lejana = foto(400000);
    t.ponerOrtofotoLejana(lejana, 0.8);
    sinPagina(() => t.ponerOrtofoto(foto(18000)));
    sinPagina(() =>
      t.pintarEncima({ textura: new Texture(), x0: -100, z0: -100, x1: 100, z1: 100 }),
    );
    const { m, s, u } = programa(t);
    expect(u("fotoHorizonte")).toBe(lejana.textura);
    expect(veces(s.fragmentShader, "uniform sampler2D fotoHorizonte;")).toBe(1);
    expect(s.fragmentShader).toContain("pinturaEncima");
    expect(m.customProgramCacheKey()).toBe("grano-del-suelo+pintura+fundido");
  });

  it("con el anillo partido, la de la malla que linda: la de en medio", () => {
    const t = new Terrain(conHorizonte());
    sinPagina(() => t.ponerOrtofoto(foto(18000)));
    expect(t.partirElHorizonte(MITAD * 3)).toBe(true);
    const lejana = foto(400000);
    const media = foto(60000);
    t.ponerOrtofotoLejana(lejana, 0.8);
    t.ponerOrtofotoLejana(media, 0.9, "horizonte-medio");
    // Y la del horizonte otra vez, que llega tarde: no linda, no manda.
    t.ponerOrtofotoLejana(lejana, 0.8);
    const { u } = programa(t);
    expect(u("fotoHorizonte")).toBe(media.textura);
    expect(u("ajusteHorizonte")).toBeCloseTo(0.9);
  });

  it("en cada nudo del borde, la foto de fuera sale donde la pone la malla que linda", () => {
    const t = new Terrain(conHorizonte());
    sinPagina(() => t.ponerOrtofoto(foto(18000)));
    t.partirElHorizonte(MITAD * 3);
    // Una foto corrida y con otra escala, que no case por casualidad.
    const media = foto(61234, 0.37, 0.61);
    t.ponerOrtofotoLejana(media, 0.9, "horizonte-medio");
    const { u } = programa(t);
    const afinU = u("afinU") as Vector3;
    const afinV = u("afinV") as Vector3;
    /*
     * Los cuadros del horizonte que pisan el borde siguen por debajo del mapa
     * fino, así que cada nudo del borde cae dentro de un triángulo suyo: se
     * busca y se interpola su foto, que es lo que la tarjeta pinta allí.
     */
    const malla = t.group.getObjectByName("horizonte-medio") as Mesh;
    const pos = malla.geometry.getAttribute("position");
    const uv = malla.geometry.getAttribute("uv");
    const ind = malla.geometry.getIndex()!;
    const enLaMalla = (x: number, z: number): { u: number; v: number } | null => {
      for (let k = 0; k < ind.count; k += 3) {
        const [a, b, c] = [ind.getX(k), ind.getX(k + 1), ind.getX(k + 2)];
        const ax = pos.getX(a), az = pos.getZ(a);
        const d = (pos.getX(b) - ax) * (pos.getZ(c) - az) - (pos.getX(c) - ax) * (pos.getZ(b) - az);
        if (Math.abs(d) < 1e-9) continue;
        const wb = ((x - ax) * (pos.getZ(c) - az) - (pos.getX(c) - ax) * (z - az)) / d;
        const wc = ((pos.getX(b) - ax) * (z - az) - (x - ax) * (pos.getZ(b) - az)) / d;
        const wa = 1 - wb - wc;
        if (wa < -1e-9 || wb < -1e-9 || wc < -1e-9) continue;
        return {
          u: wa * uv.getX(a) + wb * uv.getX(b) + wc * uv.getX(c),
          v: wa * uv.getY(a) + wb * uv.getY(b) + wc * uv.getY(c),
        };
      }
      return null;
    };
    const fino = (t.group.getObjectByName("terreno") as Mesh).geometry.getAttribute("position");
    let enElBorde = 0;
    let fuera = 0;
    let peor = 0;
    for (let i = 0; i < fino.count; i++) {
      const x = fino.getX(i);
      const z = fino.getZ(i);
      if (Math.abs(Math.max(Math.abs(x), Math.abs(z)) - MITAD) > 0.01) continue;
      const allí = enLaMalla(x, z);
      if (!allí) {
        fuera++;
        continue;
      }
      enElBorde++;
      peor = Math.max(
        peor,
        Math.abs(afinU.x * x + afinU.y * z + afinU.z - allí.u),
        Math.abs(afinV.x * x + afinV.y * z + afinV.z - allí.v),
      );
    }
    expect(enElBorde).toBeGreaterThan(100);
    expect(fuera).toBe(0);
    // Una millonésima de la foto: menos de una décima de metro a sesenta kilómetros de lado.
    expect(peor).toBeLessThan(1e-6);
  });

  it("y sin foto de fuera, o sin horizonte, el terreno fino queda como estaba", () => {
    const solo = new Terrain(conHorizonte());
    sinPagina(() => solo.ponerOrtofoto(foto(18000)));
    expect(programa(solo).s.fragmentShader).not.toContain("fotoHorizonte");
    expect(programa(solo).m.customProgramCacheKey()).toBe("grano-del-suelo");

    const { relieveLejano: _sin, ...sinHorizonte } = conHorizonte();
    const t = new Terrain(sinHorizonte);
    sinPagina(() => t.ponerOrtofoto(foto(18000)));
    t.ponerOrtofotoLejana(foto(400000), 0.8);
    expect(programa(t).s.fragmentShader).not.toContain("fotoHorizonte");
    expect(programa(t).m.customProgramCacheKey()).toBe("grano-del-suelo");
  });
});

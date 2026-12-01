/**
 * El número de una pista es su rumbo magnético en decenas. Es de las cosas
 * más bonitas que tiene la aviación —un número pintado en el suelo que *es*
 * un rumbo— y una de las que este juego puede enseñar sin decir nada: al
 * alinearse, el HDG del HUD coincide con lo que hay pintado delante.
 */

import { Mesh, type PlaneGeometry } from "three";
import { describe, expect, it } from "vitest";
import {
  LARGO_DE_LA_BARRA,
  LARGO_DEL_PUNTO_DE_VISADA,
  finDeLaZonaDeToma,
  marcasDeLaZonaDeToma,
} from "../flight/toma-larga";
import gcfv from "../../data/aerodromes/gcfv.aero.json";
import { SCENARIOS, EL_HIERRO, conSuAerodromo, oaciDe, type Scenario } from "./scenarios";
import { createRunwayMarkings, designator } from "./runway-markings";
import { createAerodrome, type Aerodrome } from "./aerodrome";
import { crearAproximacion } from "./aproximacion";
import { ayudasVisuales } from "./sendas-publicadas";
import { origenDeLaSendaVisual } from "./sitio-del-papi";

describe("designador de pista", () => {
  it("son las decenas del rumbo, con cero a la izquierda", () => {
    expect(designator(90)).toBe("09");
    expect(designator(270)).toBe("27");
    expect(designator(40)).toBe("04");
  });

  it("redondea a la decena más cercana, como en la realidad", () => {
    expect(designator(275)).toBe("28");
    expect(designator(274)).toBe("27");
  });

  it("el norte es la 36 y no la 00", () => {
    expect(designator(0)).toBe("36");
    expect(designator(360)).toBe("36");
    expect(designator(358)).toBe("36");
  });

  it("las dos cabeceras de una pista se diferencian en dieciocho", () => {
    for (const heading of [0, 45, 90, 173, 240]) {
      const one = Number(designator(heading));
      const other = Number(designator((heading + 180) % 360));
      expect(Math.abs(one - other)).toBe(18);
    }
  });
});

describe("el designador y el norte magnético", () => {
  /**
   * La trampa que destapó una pregunta mientras se volaba: «¿090° se
   * corresponde con una pista 60-27?». No: 090 es la 09, y su otra cabecera
   * la 27. Pero al comprobarlo apareció algo peor — nuestro cálculo usaba el
   * rumbo verdadero, y el número de una pista es su rumbo **magnético**.
   */
  it("las dos cabeceras se diferencian siempre en 18", () => {
    for (const rumbo of [0, 45, 90, 135, 180, 225, 270, 315]) {
      const a = Number(designator(rumbo));
      const b = Number(designator(rumbo + 180));
      expect(Math.abs(a - b)).toBe(18);
    }
  });

  it("no hay pistas por encima de 36", () => {
    for (let r = 0; r < 360; r += 7) {
      const n = Number(designator(r));
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(36);
    }
  });

  it("con el rumbo verdadero de Asunción daría el número equivocado", () => {
    // El umbral 02 de Silvio Pettirossi apunta a 10° verdaderos. Sin sumarle
    // la declinación, saldría «01». Es la razón de que el designador de un
    // aeródromo real venga del fichero y no de esta función.
    expect(designator(10)).toBe("01");
    expect(designator(10 + 10)).toBe("02");
  });
});

describe("todos los escenarios pintan números posibles", () => {
  /**
   * La regla vale para los aeródromos reales y para los inventados. Un
   * escenario sin declinación enseñaría una relación entre rumbo y número que
   * no se cumple en ningún sitio del mundo, y quien la aprendiera aquí
   * tendría que desaprenderla.
   */
  const magnetico = (s: (typeof SCENARIOS)[number], verdadero: number) =>
    (verdadero + s.magneticVariation + 360) % 360;

  for (const escenario of SCENARIOS) {
    it(`${escenario.id}: declara declinación y sus dos cabeceras se diferencian en 18`, () => {
      expect(Number.isFinite(escenario.magneticVariation)).toBe(true);
      const a = Number(
        designator(magnetico(escenario, escenario.runway.heading)),
      );
      const b = Number(
        designator(magnetico(escenario, escenario.runway.heading + 180)),
      );
      expect(Math.abs(a - b)).toBe(18);
      for (const n of [a, b]) {
        expect(n).toBeGreaterThanOrEqual(1);
        expect(n).toBeLessThanOrEqual(36);
      }
    });
  }
});

/*
 * **La pintura de la toma, por su tabla** (Anexo 14, 5.2.6.3 y 5.2.6.4). Iban
 * los pares a 150, 450 y 600 m y el punto de visada a 300 en todas las pistas;
 * ahora salen de la misma cuenta que la zona de toma, y lo que se mira aquí es
 * lo que queda pintado: cuántas barras, dónde empiezan y que ninguna caiga a
 * cincuenta metros o menos del punto de visada.
 */
describe("la pintura de la zona de toma", () => {
  /** Dónde empiezan las barras de una clase, m de la cabecera en +Z. */
  function empiezan(largo: number, deLargo: number): number[] {
    const grupo = createRunwayMarkings({
      runway: { length: largo, width: 45, heading: 0 },
      magneticVariation: 0,
    } as unknown as Scenario);
    const borde = largo / 2;
    const d = grupo.children
      .filter((m): m is Mesh => m instanceof Mesh)
      .filter((m) => {
        const g = m.geometry as PlaneGeometry;
        return Math.abs(g.parameters.height - deLargo) < 1e-6 && m.position.z > 0;
      })
      .map((m) => Math.round((borde - m.position.z - deLargo / 2) * 10) / 10);
    return [...new Set(d)].sort((a, b) => a - b);
  }

  it("cada tramo de la tabla, con sus pares y su punto de visada", () => {
    for (const [largo, visada, pares] of [
      [700, 150, []],
      [1000, 250, [150]],
      [1300, 300, [150, 450]],
      [2000, 300, [150, 450, 600]],
      [3000, 400, [150, 300, 600, 750, 900]],
    ] as const) {
      expect(empiezan(largo, LARGO_DEL_PUNTO_DE_VISADA), `${largo} m`).toEqual([visada]);
      expect(empiezan(largo, LARGO_DE_LA_BARRA), `${largo} m`).toEqual(pares);
      for (const d of pares) expect(Math.abs(d - visada)).toBeGreaterThan(50);
      // Y la zona de toma acaba donde acaba esta pintura.
      const ultima = Math.max(visada + LARGO_DEL_PUNTO_DE_VISADA, ...pares.map((d) => d + LARGO_DE_LA_BARRA));
      expect(finDeLaZonaDeToma(largo)).toBe(ultima);
    }
  });
});

/*
 * **Y con PAPI, el punto de visada empieza en el origen de su senda** (Anexo
 * 14, 5.2.5.4). En la pintura de los aeródromos de verdad, con su PAPI donde lo
 * pone el fichero o donde se calcula: el mismo número que las luces dibujadas
 * (`papiAdentro`) y que la pista del juego, que es con lo que cuenta la toma
 * larga. Ver el ADR 0027, enmienda H139.
 */
describe("el punto de visada pintado, en el PAPI", () => {
  it("una sola cuenta: la pintura, las luces y la pista del juego dicen lo mismo", async () => {
    const conAerodromo = await Promise.all(SCENARIOS.map(conSuAerodromo));
    let vistas = 0;
    for (const esc of conAerodromo) {
      const aero = esc.aerodrome;
      const pista = aero?.runways[0];
      if (!aero || !pista) continue;
      const nombres = Object.keys(pista.thresholds).filter((n) => pista.thresholds[n]?.xy);
      if (nombres.length !== 2) continue;
      for (const cab of nombres) {
        const publicado = ayudasVisuales(oaciDe(esc), cab);
        const origen = origenDeLaSendaVisual(pista, cab, aero.visualAids ?? [], publicado);
        if (publicado.papi === null) {
          expect(origen, `${esc.id} ${cab}`).toBeNull();
          continue;
        }
        vistas++;
        const luces = crearAproximacion(pista, cab, () => 0, aero.visualAids ?? [], publicado)!;
        expect(origen, `${esc.id} ${cab}`).toBeCloseTo(luces.papiAdentro, 6);
        // Y la pista del juego lleva el de las dos cabeceras.
        const r = esc.runway;
        expect([r.origenDeLaSenda, r.origenDeLaSendaEnfrente], `${esc.id} ${cab}`).toContainEqual(origen);
      }
    }
    expect(vistas).toBeGreaterThan(20);
  });

  /** Dónde empieza y acaba el punto de visada pintado de una cabecera, m de su umbral de aterrizar. */
  function puntoPintado(aero: Aerodrome, cab: string): { empieza: number; acaba: number } {
    const pista = aero.runways[0]!;
    const otro = Object.keys(pista.thresholds).find((n) => n !== cab)!;
    const u = pista.thresholds[cab]!.xy!;
    const v = pista.thresholds[otro]!.xy!;
    const largo = Math.hypot(v[0] - u[0], v[1] - u[1]);
    const [ux, uy] = [(v[0] - u[0]) / largo, (v[1] - u[1]) / largo];
    const desplazado = pista.thresholds[cab]!.displacedM ?? 0;
    /*
     * La faja del punto es la única pintura de siete metros de ancho: los pares
     * miden tres, y las rayas del eje y del borde, menos de uno. Se reconoce por
     * eso y no por dónde cae de lado, porque la pintura va sobre el eje del
     * pavimento, que se aparta unos metros de la recta entre umbrales. Va
     * partida en trozos para ceñirse al suelo, y a lo ancho la parte por la
     * mitad: un lado, el medio y el otro, a tres metros y medio.
     */
    const porLargo = new Map<number, number[]>();
    createAerodrome(aero).traverse((o) => {
      if (!(o instanceof Mesh) || o.name !== "pintura") return;
      const pos = o.geometry.getAttribute("position");
      for (let i = 0; i < pos.count; i++) {
        const dx = pos.getX(i) - u[0];
        const dy = -pos.getZ(i) - u[1];
        const along = dx * ux + dy * uy - desplazado;
        const across = -dx * uy + dy * ux;
        if (along < 60 || along > 700) continue;
        const k = Math.round(along * 2) / 2;
        porLargo.set(k, [...(porLargo.get(k) ?? []), across]);
      }
    });
    const bordes = [...porLargo]
      .filter(([, lados]) => {
        const hay = (x: number) => lados.some((l) => Math.abs(l - x) < 0.15);
        return lados.some((l) => hay(l + 3.5) && hay(l + 7));
      })
      .map(([k]) => k);
    return { empieza: Math.min(...bordes), acaba: Math.max(...bordes) };
  }

  it("en El Hierro, a 133 y 167 m del umbral, donde está su PAPI, y no a los trescientos de la tabla", () => {
    const aero = EL_HIERRO.aerodrome!;
    const pista = aero.runways[0]!;
    for (const cab of ["16", "34"]) {
      const papi = origenDeLaSendaVisual(pista, cab, aero.visualAids ?? [], ayudasVisuales("GCHI", cab))!;
      expect(papi, cab).toBeLessThan(200);
      const { empieza, acaba } = puntoPintado(aero, cab);
      expect(empieza, cab).toBeCloseTo(papi, 0);
      expect(acaba - empieza, cab).toBeCloseTo(LARGO_DEL_PUNTO_DE_VISADA, 0);
    }
  });

  /*
   * Fuerteventura no traía sus PAPI y se calculaban a 300 m, y el punto de
   * visada los seguía. En la ortofoto PNOA (zoom 19) las cajas están a 333 m
   * del umbral 01, a los dos lados, y a 394 del 19, a la izquierda; y la
   * pintura de verdad empieza el punto a 338 y a 394, con pares a 150 y 450 en
   * el 01 y a 150 y 300 en el 19. Ver la nota de `gcfv.aero.json`.
   */
  it("en Fuerteventura, donde los pone la ortofoto: 333 m en el 01 y 394 en el 19", () => {
    const aero = gcfv as unknown as Aerodrome;
    const pista = aero.runways[0]!;
    // Con lo que mide cada cabecera para aterrizar, y 1.948 m entre umbrales.
    for (const [cab, medido, lda, pares] of [
      ["01", 333, 2414, [150, 450, 600]],
      ["19", 394.4, 2948, [150, 300, 600]],
    ] as const) {
      const papi = origenDeLaSendaVisual(pista, cab, aero.visualAids ?? [], ayudasVisuales("GCFV", cab))!;
      expect(papi, cab).toBeCloseTo(medido, 0);
      expect(puntoPintado(aero, cab).empieza, cab).toBeCloseTo(papi, 0);
      expect(marcasDeLaZonaDeToma(lda, 1948, papi), cab).toEqual(pares);
    }
  });
});

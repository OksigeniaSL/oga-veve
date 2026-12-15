/**
 * Las Nubes de Magallanes, comprobadas contra el cielo de verdad.
 *
 * Las alturas y los acimuts esperados no salen de este código: salen de
 * PyEphem 4.2.1 —sobre el libastro de XEphem—, sin refracción, para las
 * mismas posiciones J2000 de NED y los mismos sitios e instantes, igual que
 * las estrellas en `cielo-de-noche.test.ts`. Y el perfil de cada una se
 * comprueba contra lo que el RC3 mide y no se usa para construirlo: su brillo
 * medio dentro del D25 y su posición en coordenadas galácticas.
 */

import { describe, expect, it } from "vitest";
import { alturaYAcimut, aplicar, cieloDe, GALACTICAS_DESDE_J2000, unitario } from "./cielo-de-noche";
import { GLSL_DEL_CIELO } from "./sky";
import {
  alturaDeLaNube,
  alturaMaxima,
  brilloDelCentro,
  brilloMedioDelPerfil,
  direccionDeLaNube,
  ejesDe,
  NUBE_GRANDE,
  NUBE_PEQUENA,
  perfilDe,
} from "./nubes-de-magallanes";

const ASUNCION = { lat: -25.2398, lon: -57.5191 };
const TENERIFE_NORTE = { lat: 28.4827, lon: -16.3415 };
/** La punta más al sur de Canarias: La Restinga, en El Hierro. */
const LA_RESTINGA = { lat: 27.64, lon: -17.98 };

describe("las Nubes de Magallanes están donde están", () => {
  /*
   * PyEphem 4.2.1, `FixedBody` con la posición J2000 de NED, `pressure = 0`.
   * Ver `efemeride.py` en el informe de la H267.
   */
  const casos = [
    { t: "2026-12-24T03:00:00Z", grande: [45.506, 179.649], pequena: [30.898, 198.576] },
    { t: "2027-05-20T00:00:00Z", grande: [20.519, 201.422], pequena: [8.346, 184.031] },
    { t: "2026-09-01T08:00:00Z", grande: [40.353, 163.798], pequena: [39.893, 191.031] },
  ] as const;
  for (const c of casos) {
    it(`desde Asunción, el ${c.t}: a una décima de grado de la efeméride`, () => {
      const cielo = cieloDe(new Date(c.t), ASUNCION.lat, ASUNCION.lon);
      for (const [nube, [altura, acimut]] of [
        [NUBE_GRANDE, c.grande],
        [NUBE_PEQUENA, c.pequena],
      ] as const) {
        const a = alturaYAcimut(direccionDeLaNube(nube, cielo));
        expect(a.altura).toBeCloseTo(altura, 1);
        expect(Math.abs(a.acimut - acimut)).toBeLessThan(0.15);
      }
    });
  }

  it("y desde Tenerife Norte, bajo el horizonte lo que la efeméride da bajo el horizonte", () => {
    // PyEphem: el 24-12-2026 a las 03:00 UTC, la Grande a −12,457 y la Pequeña a −32,387.
    const cielo = cieloDe(new Date("2026-12-24T03:00:00Z"), TENERIFE_NORTE.lat, TENERIFE_NORTE.lon);
    expect(alturaDeLaNube(NUBE_GRANDE, cielo)).toBeCloseTo(-12.457, 1);
    expect(alturaDeLaNube(NUBE_PEQUENA, cielo)).toBeCloseTo(-32.387, 1);
  });
});

describe("desde dónde se ven", () => {
  /** La altura más alta y la más baja en un año, mirando cada hora. */
  const extremos = (
    nube: typeof NUBE_GRANDE,
    sitio: { lat: number; lon: number },
  ): { max: number; min: number } => {
    let max = -90;
    let min = 90;
    const desde = Date.UTC(2026, 0, 1);
    for (let h = 0; h < 366 * 24; h += 1) {
      const cielo = cieloDe(new Date(desde + h * 3_600_000), sitio.lat, sitio.lon);
      const a = alturaDeLaNube(nube, cielo);
      max = Math.max(max, a);
      min = Math.min(min, a);
    }
    return { max, min };
  };

  it("desde Canarias no sale ninguna en todo el año, ni desde La Restinga", () => {
    for (const sitio of [TENERIFE_NORTE, LA_RESTINGA]) {
      // Ni con el borde: la Grande mide cinco grados y medio de radio.
      expect(extremos(NUBE_PEQUENA, sitio).max).toBeLessThan(-10);
      expect(extremos(NUBE_GRANDE, sitio).max + NUBE_GRANDE.d25 / 2).toBeLessThan(0);
    }
  });

  it("y lo más alto que llegan es lo que dicen su declinación y la latitud", () => {
    expect(alturaMaxima(NUBE_GRANDE, TENERIFE_NORTE.lat)).toBeCloseTo(-8.24, 1);
    expect(alturaMaxima(NUBE_PEQUENA, TENERIFE_NORTE.lat)).toBeCloseTo(-11.31, 1);
    expect(extremos(NUBE_GRANDE, TENERIFE_NORTE).max).toBeCloseTo(-8.24, 0);
  });

  it("desde Asunción son circumpolares: no se ponen nunca", () => {
    const grande = extremos(NUBE_GRANDE, ASUNCION);
    const pequena = extremos(NUBE_PEQUENA, ASUNCION);
    // 69,76 − (90 − 25,24) y 72,83 − (90 − 25,24).
    expect(grande.min).toBeCloseTo(5.0, 0);
    expect(pequena.min).toBeCloseTo(8.1, 0);
    expect(grande.max).toBeCloseTo(alturaMaxima(NUBE_GRANDE, ASUNCION.lat), 0);
  });
});

describe("su tamaño y su brillo son los del catálogo", () => {
  it("el D25 del RC3: la Grande, diez grados y tres cuartos; la Pequeña, algo más de cinco", () => {
    expect(NUBE_GRANDE.d25).toBeCloseTo(10.76, 1);
    expect(NUBE_PEQUENA.d25).toBeCloseTo(5.27, 1);
  });

  it("el perfil da el brillo medio dentro del D25 que mide el RC3 (m'25), a dos décimas", () => {
    // RC3, VII/155: m'25 = 14,64 (la Grande) y 14,48 (la Pequeña), en B por minuto cuadrado.
    expect(Math.abs(brilloMedioDelPerfil(NUBE_GRANDE) - 14.64)).toBeLessThan(0.2);
    expect(Math.abs(brilloMedioDelPerfil(NUBE_PEQUENA) - 14.48)).toBeLessThan(0.2);
  });

  it("el centro, poco más claro que el cielo oscuro: manchas tenues", () => {
    // El cielo oscuro en V, unas 21,6 a 22 magnitudes por segundo cuadrado.
    for (const nube of [NUBE_GRANDE, NUBE_PEQUENA]) {
      const { mu0V } = perfilDe(nube);
      expect(mu0V).toBeGreaterThan(20.5);
      expect(mu0V).toBeLessThan(21.9);
    }
    // La Pequeña, más recogida, con el centro algo más claro.
    expect(brilloDelCentro(NUBE_PEQUENA)).toBeGreaterThan(brilloDelCentro(NUBE_GRANDE));
    expect(brilloDelCentro(NUBE_PEQUENA)).toBeLessThan(1);
  });

  it("en galácticas caen donde las pone el RC3", () => {
    // RC3: la Grande en l = 280,47, b = −32,89; la Pequeña en l = 302,81, b = −44,33.
    for (const [nube, l, b] of [
      [NUBE_GRANDE, 280.47, -32.89],
      [NUBE_PEQUENA, 302.81, -44.33],
    ] as const) {
      const g = aplicar(GALACTICAS_DESDE_J2000, unitario(nube.ra, nube.dec));
      const lat = (Math.asin(g[2]) * 180) / Math.PI;
      const lon = (((Math.atan2(g[1], g[0]) * 180) / Math.PI) + 360) % 360;
      expect(Math.abs(lat - b)).toBeLessThan(0.1);
      expect(Math.abs(lon - l)).toBeLessThan(0.25);
    }
  });

  it("los ejes de cada una son perpendiculares y unitarios", () => {
    for (const nube of [NUBE_GRANDE, NUBE_PEQUENA]) {
      const { centro, largo, corto } = ejesDe(nube);
      const punto = (a: readonly number[], b: readonly number[]): number =>
        a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
      expect(punto(centro, largo)).toBeCloseTo(0, 9);
      expect(punto(centro, corto)).toBeCloseTo(0, 9);
      expect(punto(largo, corto)).toBeCloseTo(0, 9);
      expect(punto(largo, largo)).toBeCloseTo(1, 9);
      expect(punto(corto, corto)).toBeCloseTo(1, 9);
    }
  });
});

describe("las dibuja la cúpula", () => {
  it("el cielo de noche las suma, con su brillo de cada noche", () => {
    expect(GLSL_DEL_CIELO.fragmento).toContain("uniform vec2 nubesDeMagallanes;");
    expect(GLSL_DEL_CIELO.fragmento).toContain("sky += nubesDeMagallanesEn(dir)");
    expect(GLSL_DEL_CIELO.fragmento).toContain("float nubeGrande(vec3 g)");
    expect(GLSL_DEL_CIELO.fragmento).toContain("float nubePequena(vec3 g)");
  });
});

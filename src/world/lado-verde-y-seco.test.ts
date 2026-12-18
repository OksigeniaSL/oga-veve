/**
 * **El lado verde y el lado seco** (#87): que la raya sale de los datos, que
 * solo se señala con las dos caras a la vista y sin nubes que las tapen, y que
 * se señala una vez.
 */
import { describe, expect, it } from "vitest";
import { relieveDe } from "./relieve-en-disco";
import {
  DEBAJO,
  DELANTE,
  ISLAS_CON_RAYA,
  LaRayaDelAlisio,
  ladoDeLaCara,
  POR_ENCIMA_DE_LA_CRESTA,
  SE_EXPLICA_HASTA_LA_VEZ,
  SE_RECUERDA_HASTA_LA_VEZ,
  queSeDiceDeLaRaya,
  rayaDesde,
  seVenLasDosCaras,
  type TramoDeLaRaya,
} from "./lado-verde-y-seco";
import { TENERIFE_NORTE } from "./scenarios";
import { DIBUJOS } from "../ui/senal";

describe("la raya sale de los datos", () => {
  it("hay raya en Tenerife, Gran Canaria y La Palma, y en cada tramo la cara de barlovento es más verde", () => {
    const islas = new Map(ISLAS_CON_RAYA.map((i) => [i.isla, i.tramos]));
    for (const isla of ["tenerife", "gran-canaria", "la-palma"]) {
      const tramos = islas.get(isla) ?? [];
      expect(tramos.length, isla).toBeGreaterThan(10);
      for (const t of tramos)
        expect(t.indice[0]! - t.indice[1]!, isla).toBeGreaterThanOrEqual(0.035);
    }
  });

  it("la cresta es lo más alto del relieve entre las dos caras, y la cara verde mira al alisio", () => {
    const origen = TENERIFE_NORTE.aerodrome!.origin;
    // El mismo mapa lejano con el que se midió cada isla: ver `scripts/lado-verde-y-seco.mjs`.
    const mapaDe: Record<string, string> = {
      tenerife: "tenerife-norte-lejos",
      "gran-canaria": "gran-canaria-lejos",
      "la-palma": "la-palma-lejos",
    };
    const suelos = new Map(Object.entries(mapaDe).map(([isla, id]) => [isla, relieveDe([id], origen)]));
    const tramos = rayaDesde(origen);
    expect(new Set(tramos.map((t) => t.isla))).toEqual(new Set(["tenerife", "gran-canaria", "la-palma"]));
    let alNorte = 0;
    for (const t of tramos) {
      const suelo = suelos.get(t.isla)!;
      // Del punto verde al seco, pasando por la cresta: nada más alto que ella.
      let max = -Infinity;
      for (const [a, b] of [
        [t.verde, t.cresta],
        [t.cresta, t.seco],
      ] as const)
        for (let i = 0; i <= 40; i++) {
          const h = suelo(a.x + ((b.x - a.x) * i) / 40, a.z + ((b.z - a.z) * i) / 40) ?? 0;
          max = Math.max(max, h);
        }
      // El mapa lejano va a unos trescientos metros por muestra: con eso de holgura.
      expect(max - t.cresta.ele, t.isla).toBeLessThan(120);
      expect(t.cresta.ele).toBeGreaterThan(t.verde.ele);
      expect(t.cresta.ele).toBeGreaterThan(t.seco.ele);
      // El alisio llega del norte al nordeste: la cara verde, la de barlovento, cae al norte de la cresta.
      if (t.verde.z < t.cresta.z) alNorte++;
    }
    expect(alNorte).toBe(tramos.length);
  });

  it("desde Asunción no hay raya: está a ocho mil kilómetros", () => {
    expect(rayaDesde({ lat: -25.24, lon: -57.52 })).toEqual([]);
  });
});

/*
 * Una sierra de mentira a lo largo del eje X: 1.500 m en la cresta, en z = 0,
 * y bajando hasta el mar a cinco kilómetros a cada lado. La cara verde, al
 * norte (z negativa), como en las islas.
 */
const sierra = (_x: number, z: number): number => Math.max(0, 1500 * (1 - Math.abs(z) / 5000));
const TRAMO: TramoDeLaRaya = {
  isla: "prueba",
  cresta: { x: 0, z: 0, ele: 1500 },
  verde: { x: 0, z: -2500, ele: 750 },
  seco: { x: 0, z: 2500, ele: 750 },
};

describe("solo se señala con las dos caras a la vista", () => {
  it("de frente y por encima, se ven las dos, con la verde del lado en que está", () => {
    // Desde el norte, a ocho kilómetros y a 4.000 m, rumbo al sur: la cresta delante.
    const vista = seVenLasDosCaras([TRAMO], { x: 0, y: 4000, z: -8000, rumbo: 180 }, sierra, null);
    expect(vista?.tramo).toBe(TRAMO);
    expect(vista!.desdeElMorro).toBeLessThan(1);
    // Volando paralelo a la cresta, encima del lado verde... no: la verde queda a un lado al mirarla.
    const deLado = seVenLasDosCaras([TRAMO], { x: -8000, y: 4000, z: 0, rumbo: 90 }, sierra, null);
    // Mirando al este a lo largo de la cresta, el norte —lo verde— queda a la izquierda.
    expect(deLado?.verdeA).toBe("izquierda");
  });

  it("de frente a la cresta, la tarjeta va como en un libro; a lo largo, del lado en que se ve", () => {
    // Desde el lado verde y desde el seco, de frente: a la izquierda, por unos metros que se corra el ojo.
    for (const ojo of [
      { x: 30, z: -8000 },
      { x: -30, z: -8000 },
      { x: 30, z: 8000 },
      { x: -30, z: 8000 },
    ])
      expect(ladoDeLaCara(ojo, TRAMO), JSON.stringify(ojo)).toBe("izquierda");
    // A lo largo de la cresta, hacia el este el norte queda a la izquierda; hacia el oeste, a la derecha.
    expect(ladoDeLaCara({ x: -8000, z: 0 }, TRAMO)).toBe("izquierda");
    expect(ladoDeLaCara({ x: 8000, z: 0 }, TRAMO)).toBe("derecha");
  });

  it("demasiado bajo, la cara de detrás no se ve, y no se dice", () => {
    // A 2.500 m y a ocho kilómetros, la recta a la cara seca roza la cresta por debajo.
    expect(seVenLasDosCaras([TRAMO], { x: 0, y: 2500, z: -8000, rumbo: 180 }, sierra, null)).toBeNull();
    // Y por debajo del margen sobre la cresta, tampoco, aunque el relieve no lo tapara.
    expect(
      seVenLasDosCaras([TRAMO], { x: 0, y: 1500 + POR_ENCIMA_DE_LA_CRESTA - 1, z: -1000, rumbo: 180 }, null, null),
    ).toBeNull();
  });

  it("con la cresta a un lado, ni delante ni debajo, no se dice", () => {
    // Rumbo este, con la cresta al sur a ocho kilómetros: noventa grados del morro y poco por debajo.
    const ojo = { x: 0, y: 4000, z: -8000, rumbo: 90 };
    expect((Math.atan2(4000 - 1500, 8000) * 180) / Math.PI).toBeLessThan(DEBAJO);
    expect(seVenLasDosCaras([TRAMO], ojo, sierra, null)).toBeNull();
    // Y con el morro hacia ella, a menos de `DELANTE` grados, sí.
    expect(seVenLasDosCaras([TRAMO], { ...ojo, rumbo: 180 - DELANTE + 5 }, sierra, null)).not.toBeNull();
  });

  it("pasando por encima, la cresta está debajo y se ven las dos aunque no esté delante", () => {
    expect(seVenLasDosCaras([TRAMO], { x: 0, y: 3500, z: -500, rumbo: 90 }, sierra, null)).not.toBeNull();
  });

  it("con una capa que tapa entre los ojos y las laderas, no; con nubes sueltas, sí", () => {
    const ojo = { x: 0, y: 4000, z: -8000, rumbo: 180 };
    const capa = { base: 2000, techo: 2450, tapadura: 0.75 };
    expect(seVenLasDosCaras([TRAMO], ojo, sierra, capa)).toBeNull();
    expect(seVenLasDosCaras([TRAMO], ojo, sierra, { ...capa, tapadura: 0.3 })).not.toBeNull();
    // Y si lo que se pinta —la nube, la bruma— dice que no se distingue, tampoco.
    expect(seVenLasDosCaras([TRAMO], ojo, sierra, null, () => false)).toBeNull();
  });

  it("lejos de la raya, no", () => {
    expect(seVenLasDosCaras([TRAMO], { x: 0, y: 9000, z: -40_000, rumbo: 180 }, sierra, null)).toBeNull();
  });
});

describe("se señala una vez", () => {
  const vista = () => seVenLasDosCaras([TRAMO], { x: 0, y: 4000, z: -8000, rumbo: 180 }, sierra, null);

  it("una vez por vuelo, y otra en el vuelo siguiente", () => {
    const raya = new LaRayaDelAlisio();
    raya.ponerTramos([TRAMO]);
    let dichas = 0;
    for (let i = 0; i < 600; i++) if (raya.paso(0.5, true, vista)) dichas++;
    expect(dichas).toBe(1);
    expect(raya.yaDicha).toBe(true);
    raya.reiniciar();
    let otra = 0;
    for (let i = 0; i < 10; i++) if (raya.paso(0.5, true, vista)) otra++;
    expect(otra).toBe(1);
  });

  it("si no se puede hablar, ni se mira; y en cuanto se puede, sale", () => {
    const raya = new LaRayaDelAlisio();
    raya.ponerTramos([TRAMO]);
    let miradas = 0;
    const contando = (t: readonly TramoDeLaRaya[]) => {
      miradas++;
      return vista() && t.length ? vista() : null;
    };
    for (let i = 0; i < 100; i++) expect(raya.paso(0.5, false, contando)).toBeNull();
    expect(miradas).toBe(0);
    expect(raya.paso(0.5, true, contando)).toBeNull();
    expect(raya.paso(0.5, true, contando)).not.toBeNull();
  });

  it("sin raya cerca no se mira nada", () => {
    const raya = new LaRayaDelAlisio();
    expect(raya.hayRaya).toBe(false);
    expect(raya.paso(5, true, () => vista())).toBeNull();
  });

  it("el porqué, las primeras veces; luego se recuerda, y luego solo la tarjeta", () => {
    for (let vez = 1; vez <= SE_EXPLICA_HASTA_LA_VEZ; vez++) expect(queSeDiceDeLaRaya(vez)).toBe("porque");
    for (let vez = SE_EXPLICA_HASTA_LA_VEZ + 1; vez <= SE_RECUERDA_HASTA_LA_VEZ; vez++)
      expect(queSeDiceDeLaRaya(vez)).toBe("recuerdo");
    expect(queSeDiceDeLaRaya(SE_RECUERDA_HASTA_LA_VEZ + 1)).toBeNull();
    expect(queSeDiceDeLaRaya(40)).toBeNull();
  });
});

describe("la tarjeta se entiende sin leer", () => {
  it("lleva su dibujo, con la ladera verde de cada lado", () => {
    for (const lado of ["izquierda", "derecha"]) {
      const dibujo = (DIBUJOS as Record<string, string>)[`lado-verde-${lado}`];
      expect(dibujo, lado).toContain("senal__monte-verde");
      expect(dibujo, lado).toContain("senal__monte-seco");
    }
  });
});

import { describe, expect, it } from "vitest";
import { atisEnGrupos, deFrente, leerMetar, TIEMPO_DE_CASA } from "./meteo";

describe("leerMetar", () => {
  it("lee el de Tenerife Norte, que es el que puso la 30 en uso", () => {
    const m = leerMetar(
      "METAR GCXO 011930Z 29014KT 250V320 9999 FEW002 BKN010 21/18 Q1021 NOSIG",
    );
    expect(m).not.toBeNull();
    expect(m!.vientoDe).toBe(290);
    expect(m!.vientoKt).toBe(14);
    expect(m!.qnh).toBe(1021);
    expect(m!.temp).toBe(21);
    // Y el rocío, que da el nivel al que condensa una térmica (#35).
    expect(m!.rocio).toBe(18);
    expect(leerMetar("METAR SGAS 011900Z 18012KT 9999 M02/M07 Q1016")!.rocio).toBe(-7);
    // BKN010 son mil pies: trescientos cinco metros. FEW no pone techo.
    expect(m!.techoM).toBe(305);
    expect(m!.visibilidadM).toBe(10000);
  });

  it("lee el de Asunción", () => {
    const m = leerMetar("METAR SGAS 011900Z 18012KT 9999 OVC015 21/16 Q1016")!;
    expect(m.vientoDe).toBe(180);
    expect(m.vientoKt).toBe(12);
    expect(m.techoM).toBe(457);
  });

  it("el viento variable y la calma no son una dirección", () => {
    expect(
      leerMetar("METAR SGAS 011900Z VRB03KT 9999 21/16 Q1016")!.vientoDe,
    ).toBeNull();
    expect(
      leerMetar("METAR SGAS 011900Z 00000KT 9999 21/16 Q1016")!.vientoDe,
    ).toBeNull();
  });

  it("entiende las ráfagas y se queda con el viento sostenido", () => {
    const m = leerMetar("METAR SGAS 011900Z 18012G28KT 9999 21/16 Q1016")!;
    expect(m.vientoDe).toBe(180);
    expect(m.vientoKt).toBe(12);
  });

  it("pasa metros por segundo a nudos, que es lo que canta la manga", () => {
    expect(
      leerMetar("METAR UUEE 011900Z 27006MPS 9999 05/02 Q1009")!.vientoKt,
    ).toBe(12);
  });

  it("entiende las pulgadas de mercurio y el frío bajo cero", () => {
    const m = leerMetar(
      "METAR KJFK 011951Z 31015KT 10SM FEW250 M03/M12 A2992",
    )!;
    expect(m.qnh).toBe(1013);
    expect(m.temp).toBe(-3);
    expect(m.techoM).toBeNull();
  });

  it("un grupo raro no le quita el viento", () => {
    const m = leerMetar(
      "METAR SGAS 011900Z 18012KT 9999 R02/0900U WS ALL RWY 21/16 Q1016",
    )!;
    expect(m.vientoDe).toBe(180);
  });

  it("lo que no es un METAR devuelve nada, no un invento", () => {
    expect(leerMetar("")).toBeNull();
    expect(leerMetar("no hay datos")).toBeNull();
  });
});

describe("deFrente", () => {
  it("el viento del 290 es de frente entero en la pista 30 de Tenerife", () => {
    const m = leerMetar("METAR GCXO 011930Z 29014KT 9999 21/18 Q1021")!;
    // La 30 corre a 291° verdaderos: un grado de diferencia.
    expect(deFrente(291, m)).toBeCloseTo(14, 1);
    // Y por la contraria, el mismo viento es de cola.
    expect(deFrente(111, m)).toBeCloseTo(-14, 1);
  });

  it("el viento cruzado no empuja ni frena", () => {
    const m = leerMetar("METAR SGAS 011900Z 09010KT 9999 21/16 Q1016")!;
    expect(deFrente(180, m)).toBeCloseTo(0, 5);
  });

  it("el tiempo de casa sopla del norte, así que al sur es viento de cola", () => {
    expect(deFrente(180, TIEMPO_DE_CASA)).toBeCloseTo(-3, 5);
    expect(deFrente(0, TIEMPO_DE_CASA)).toBeCloseTo(3, 5);
  });

  it("sin dirección no hay viento de frente que valga", () => {
    expect(deFrente(180, { ...TIEMPO_DE_CASA, vientoDe: null })).toBe(0);
  });
});

describe("la lluvia del METAR", () => {
  /*
   * Pedido con el resto del tiempo: «falta paisaje… climatología, atravesar mar
   * de nubes o nubes, lluvia, tormenta, sol, amanecer, atardecer». El grupo de
   * tiempo presente es el que lo dice, y el lector lo ignoraba entero.
   */
  const con = (grupo: string) =>
    leerMetar(`GCXO 121130Z 04012KT 9999 ${grupo} BKN012 18/14 Q1018`);

  it("sin grupo de tiempo, no llueve", () => {
    expect(
      leerMetar("GCXO 121130Z 04012KT 9999 BKN012 18/14 Q1018")?.lluvia,
    ).toBe("nada");
  });

  it("distingue llovizna, lluvia y tormenta", () => {
    expect(con("DZ")?.lluvia).toBe("llovizna");
    expect(con("RA")?.lluvia).toBe("lluvia");
    expect(con("TSRA")?.lluvia).toBe("tormenta");
    // Tormenta sin lluvia sigue siendo tormenta: lo que asusta es el rayo.
    expect(con("TS")?.lluvia).toBe("tormenta");
  });

  it("y el chubasco es lluvia, no otra cosa", () => {
    expect(con("SHRA")?.lluvia).toBe("lluvia");
  });

  it("lee la fuerza del signo", () => {
    expect(con("-RA")?.fuerzaDeLluvia).toBeLessThan(con("RA")!.fuerzaDeLluvia);
    expect(con("+RA")?.fuerzaDeLluvia).toBeGreaterThan(
      con("RA")!.fuerzaDeLluvia,
    );
    expect(con("+RA")?.fuerzaDeLluvia).toBe(1);
  });

  it("y en las cercanías cuenta a medias", () => {
    // `VCTS` es tormenta a la vista, no encima: se ve el rayo y no se moja.
    const cerca = con("VCTS");
    expect(cerca?.lluvia).toBe("tormenta");
    expect(cerca?.fuerzaDeLluvia).toBeLessThan(con("TS")!.fuerzaDeLluvia);
  });

  it("manda lo peor cuando hay dos grupos", () => {
    const m = leerMetar("GCXO 121130Z 04012KT 9999 -RA TS BKN012 18/14 Q1018");
    expect(m?.lluvia).toBe("tormenta");
  });

  it("y un grupo raro no se lleva por delante el resto del parte", () => {
    const m = leerMetar("GCXO 121130Z 04012KT 9999 XYZ BKN012 18/14 Q1018");
    expect(m?.vientoKt).toBe(12);
    expect(m?.lluvia).toBe("nada");
  });
});

describe("lo que tapan las nubes y lo que se ve", () => {
  it("la tapadura sale del parte, no de la altura", () => {
    // BKN a mil pies salía como capa rala porque estaba por encima de 300 m.
    expect(leerMetar("GCXO 241200Z 30012KT 4000 RA BKN010 OVC030 18/16 Q1012")?.tapadura).toBe(0.75);
    expect(leerMetar("GCXO 241200Z 30012KT 9999 OVC008 18/16 Q1012")?.tapadura).toBe(1);
  });

  it("y la capa que manda es la más baja de las que tapan", () => {
    const m = leerMetar("GCXO 241200Z 30012KT 9999 OVC030 BKN012 18/16 Q1012");
    expect(m?.techoM).toBe(Math.round(1200 * 0.3048));
    expect(m?.tapadura).toBe(0.75);
  });

  it("y sin techo no hay tapadura", () => {
    expect(leerMetar("GCXO 241200Z 30012KT 9999 FEW020 18/16 Q1012")?.tapadura).toBeUndefined();
  });
});

describe("el granizo del parte", () => {
  it("GR es granizo, y GS granizo pequeño, que pega menos", () => {
    const gr = leerMetar("METAR GCXO 021300Z 31012KT 3000 TSGR BKN010CB 19/17 Q1017")!;
    const gs = leerMetar("METAR GCXO 021300Z 31012KT 3000 SHGS BKN010 19/17 Q1017")!;
    expect(gr.granizo).toBeGreaterThan(0);
    expect(gs.granizo).toBeGreaterThan(0);
    expect(gr.granizo!).toBeGreaterThan(gs.granizo!);
  });

  it("pegado a la lluvia, como se escribe: +TSRAGR es tormenta fuerte con granizo", () => {
    const m = leerMetar("METAR SGAS 021300Z 18020G35KT 2000 +TSRAGR OVC008CB 22/20 Q1008")!;
    expect(m.lluvia).toBe("tormenta");
    expect(m.fuerzaDeLluvia).toBe(1);
    expect(m.granizo).toBe(1);
  });

  it("sin GR ni GS no graniza, ni con la peor tormenta", () => {
    const m = leerMetar("METAR SGAS 021300Z 18020G35KT 2000 +TSRA OVC008CB 22/20 Q1008")!;
    expect(m.granizo ?? 0).toBe(0);
  });

  it("y lo dice el ATIS escrito, que es lo que se lee antes de oírlo", () => {
    const m = leerMetar("METAR GCXO 021300Z 31012KT 3000 TSRAGR BKN010CB 19/17 Q1017")!;
    expect(atisEnGrupos("GCXO", "30", m)).toContain("GR");
    const sin = leerMetar("METAR GCXO 021300Z 31012KT 3000 TSRA BKN010CB 19/17 Q1017")!;
    expect(atisEnGrupos("GCXO", "30", sin)).not.toContain("GR");
  });
});

describe("las capas sueltas del parte (H245)", () => {
  it("lee FEW y SCT con su base, que no hacen techo, de abajo arriba", () => {
    const m = leerMetar("METAR GCXO 101400Z 36008KT 9999 SCT060 FEW045 27/16 Q1018")!;
    expect(m.techoM).toBeNull();
    expect(m.capas).toEqual([
      { cantidad: "FEW", baseM: 1372 },
      { cantidad: "SCT", baseM: 1829 },
    ]);
    expect(m.sinNubeBaja).toBeUndefined();
  });

  it("con una capa que tapa, también las de debajo", () => {
    const m = leerMetar("METAR GCXO 011930Z 29014KT 250V320 9999 FEW002 BKN010 21/18 Q1021 NOSIG")!;
    expect(m.techoM).toBe(305);
    expect(m.capas?.map((c) => c.cantidad)).toEqual(["FEW", "BKN"]);
  });

  it("CAVOK, NSC, NCD, SKC y CLR: sin nube baja y sin capas", () => {
    for (const cielo of ["CAVOK", "9999 NSC", "9999 NCD", "9999 SKC", "9999 CLR"]) {
      const m = leerMetar(`METAR SGAS 101400Z 18012KT ${cielo} 31/18 Q1012`)!;
      expect(m.sinNubeBaja).toBe(true);
      expect(m.capas).toEqual([]);
      // CAVOK y NSC solo callan la nube que importa; los otros tres, toda.
      expect(m.puedeHaberEncima, cielo).toBe(cielo === "CAVOK" || cielo === "9999 NSC" ? true : undefined);
    }
  });

  it("lo de la tendencia no es lo que hay", () => {
    const m = leerMetar("METAR SGAS 101400Z 18012KT 9999 FEW040 31/18 Q1012 TEMPO SCT030 NSC")!;
    expect(m.capas).toEqual([{ cantidad: "FEW", baseM: 1219 }]);
    expect(m.sinNubeBaja).toBeUndefined();
  });
});

import { describe, expect, it } from "vitest";
import {
  Autoinformacion,
  eraLaQueTocaba,
  laLlamada,
  opcionesDe,
  posicionDeLaFase,
  posicionDelTramo,
  recetaDeLaLlamada,
  POSICIONES,
} from "./autoinformacion";
import { recetaDe, type Manifiesto } from "../audio/banco-de-voz";
import { pistaEnPiezas } from "./matricula";

describe("la autoinformación en un campo sin nadie en la radio (H230)", () => {
  it("se canta solo donde no hay nadie: con torre o con AFIS, nada, y no cuenta como dicha", () => {
    const a = new Autoinformacion();
    expect(a.paso("encola", false)).toBeNull();
    expect(a.dicha).toBeNull();
    expect(a.paso("encola", true)).toBe("encola");
  });

  it("una vez por tramo: lo rearma cambiar de tramo, no que pase el rato", () => {
    const a = new Autoinformacion();
    expect(a.paso("encola", true)).toBe("encola");
    // Tres minutos alargando el viento en cola: un fotograma tras otro, y nada.
    for (let i = 0; i < 10_800; i++) expect(a.paso("encola", true)).toBeNull();
    expect(a.paso("base", true)).toBe("base");
    expect(a.paso("base", true)).toBeNull();
    expect(a.paso("final", true)).toBe("final");
    // La final que tiembla a «en vuelo» un instante: sin tramo no se rearma.
    expect(a.paso(null, true)).toBeNull();
    expect(a.paso("final", true)).toBeNull();
    expect(a.paso("libre", true)).toBe("libre");
    // Y otra vuelta al circuito, otra vez desde el viento en cola.
    expect(a.paso("encola", true)).toBe("encola");
  });

  it("los tramos que se cantan son el viento en cola y la base; la subida y el cruzado, no", () => {
    expect(posicionDelTramo("encola")).toBe("encola");
    expect(posicionDelTramo("base")).toBe("base");
    expect(posicionDelTramo("subida")).toBeNull();
    expect(posicionDelTramo("cruzado")).toBeNull();
    expect(posicionDelTramo(null)).toBeNull();
  });

  it("las fases: alinearse para salir, entrar en final y dejar la pista", () => {
    expect(posicionDeLaFase("autorizado", "alineando")).toBe("alineando");
    expect(posicionDeLaFase("back-taxi", "alineando")).toBe("alineando");
    // Un bandazo a media carrera vuelve a «alineando»: eso no es salir.
    expect(posicionDeLaFase("despegando", "alineando")).toBeNull();
    expect(posicionDeLaFase("en-vuelo", "final")).toBe("final");
    expect(posicionDeLaFase("abandonando", "a-plataforma")).toBe("libre");
    expect(posicionDeLaFase("abandonando", "en-puesto")).toBe("libre");
    expect(posicionDeLaFase("aterrizado", "abandonando")).toBeNull();
  });

  it("en el peldaño alto se elige entre tres, en el orden del vuelo, y la buena siempre está", () => {
    for (const p of POSICIONES) {
      const tres = opcionesDe(p);
      expect(tres).toHaveLength(3);
      expect(tres).toContain(p);
      expect([...tres]).toEqual(POSICIONES.filter((q) => tres.includes(q)));
    }
    // Y la buena no sale siempre en el mismo sitio.
    const sitios = new Set(POSICIONES.map((p) => opcionesDe(p).indexOf(p)));
    expect(sitios.size).toBeGreaterThan(1);
    expect(eraLaQueTocaba("base", "base")).toBe(true);
    expect(eraLaQueTocaba("base", "encola")).toBe(false);
  });

  it("la llamada va a quien la oiga, con quién, dónde y el campo otra vez al final", () => {
    const pista = pistaEnPiezas("13")!;
    const l = laLlamada("encola", {
      campo: "Ayolas",
      campoId: "ayolas",
      indicativo: "Zulu Papa Tango Bravo Charlie",
      letras: { c1: "fonetico.zulu", c2: "fonetico.papa", c3: "fonetico.tango", c4: "fonetico.bravo", c5: "fonetico.charlie" },
      pista: { ...pista, numero: "13" },
    });
    expect(l.dicho).toBe("Ayolas traffic, Zulu Papa Tango Bravo Charlie, downwind runway one three, Ayolas");
    expect(l.texto).toBe("Ayolas traffic, Zulu Papa Tango Bravo Charlie, downwind runway 13, Ayolas");
    expect(l.clave).toBe("autoinfo.encola");
    // La instructora la dice con su clave: la misma en dos voces sonaría siempre con una.
    expect(laLlamada("encola", { campo: "Ayolas", campoId: "ayolas", indicativo: "", letras: {}, pista: { ...pista, numero: "13" } }, "instructora").clave).toBe(
      "autoinfo.instructora.encola",
    );
    // Y su receta se monta con las piezas que hay que grabar, sin ninguna por campo y pista.
    const piezas = Object.fromEntries(
      [
        "destino.ayolas",
        "autoinfo.solo.traffic",
        "autoinfo.solo.encola",
        "fonetico.zulu",
        "fonetico.papa",
        "fonetico.tango",
        "fonetico.bravo",
        "fonetico.charlie",
        "cifra.1",
        "cifra.3",
      ].map((n) => [n, { ms: 500 }]),
    );
    const m = {
      version: 1,
      voz: "comandante",
      idioma: "en",
      piezas,
      recetas: { "autoinfo.encola": [...recetaDeLaLlamada("encola")] },
    } as unknown as Manifiesto;
    expect(recetaDe(m, l.clave, l.relleno)).toEqual([
      "destino.ayolas",
      "autoinfo.solo.traffic",
      "fonetico.zulu",
      "fonetico.papa",
      "fonetico.tango",
      "fonetico.bravo",
      "fonetico.charlie",
      "autoinfo.solo.encola",
      "cifra.1",
      "cifra.3",
      "destino.ayolas",
    ]);
  });
});

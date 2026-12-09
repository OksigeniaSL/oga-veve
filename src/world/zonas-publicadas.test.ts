import { describe, expect, it } from "vitest";
import {
  dentroDelContorno,
  gradosDe,
  limiteDe,
  millasAlBorde,
  rotuloDe,
  zonaDelante,
  sitioDe,
  zonasCerca,
  ZONAS_PUBLICADAS,
} from "./zonas-publicadas";
import { dibujarLaCarta, type Mapa } from "../ui/carta";
import { dondeCae } from "./entre-aerodromos";
import {
  millasAlContorno,
  POR_ENCIMA,
  SE_VE_DESDE,
  techoDeLaCortina,
  tintaDeLaCortina,
  TINTA_MAXIMA,
  ZonasEnElCielo,
} from "./zonas-en-el-cielo";
import fuenteDelJuego from "../game.ts?raw";
import { DIBUJOS } from "../ui/senal";
import { hayTexto } from "../i18n";

/** Los Rodeos, por su ARP del AD 2.2 (282859N 0162030W). */
const LOS_RODEOS = gradosDe("282859N 0162030W");
/** La cumbre del Teide, dentro del parque. */
const TEIDE = { lat: 28.2724, lon: -16.6425 };

describe("las zonas del ENR 5.1", () => {
  it("lee las coordenadas y los límites tal como los escribe el AIP", () => {
    const p = gradosDe("282048N 0162849W");
    expect(p.lat).toBeCloseTo(28 + 20 / 60 + 48 / 3600, 6);
    expect(p.lon).toBeCloseTo(-(16 + 28 / 60 + 49 / 3600), 6);
    expect(limiteDe("FL220").pies).toBe(22000);
    expect(limiteDe("6500 ft ALT").pies).toBe(6500);
    expect(limiteDe("SFC").pies).toBe(0);
    expect(limiteDe("UNL").pies).toBe(Infinity);
  });

  it("el Teide cae dentro de la GCR151, y Los Rodeos fuera", () => {
    const teide = ZONAS_PUBLICADAS.find((z) => z.id === "GCR151")!;
    expect(teide.clase).toBe("R");
    expect(teide.sinSobrevuelo).toBe(true);
    expect(rotuloDe(teide)).toEqual({ nombre: "GCR151", limites: "FL220/SFC" });
    expect(dentroDelContorno(teide, TEIDE)).toBe(true);
    expect(dentroDelContorno(teide, LOS_RODEOS)).toBe(false);
    // A unas once millas al suroeste del campo.
    const d = millasAlBorde(teide, LOS_RODEOS);
    expect(d).toBeGreaterThan(5);
    expect(d).toBeLessThan(12);
  });

  it("no hay ninguna zona prohibida en Canarias, ni ninguna inventada en Paraguay", () => {
    expect(ZONAS_PUBLICADAS.filter((z) => z.clase === "P")).toEqual([]);
    expect(ZONAS_PUBLICADAS.every((z) => z.id.startsWith("GC"))).toBe(true);
    expect(ZONAS_PUBLICADAS.every((z) => z.fuente.startsWith("AIP España, ENR 5.1-"))).toBe(true);
    // Asunción: ninguna a la vista.
    expect(zonasCerca({ lat: -25.24, lon: -57.52 }, 60)).toEqual([]);
  });

  it("se cuentan solo las de sobrevuelo prohibido: ni las del IAC ni las peligrosas", () => {
    const de = (id: string, sector: string | null = null) =>
      ZONAS_PUBLICADAS.find((z) => z.id === id && z.sector === sector)!;
    // Junto a la GCD23, al sureste de Los Rodeos, por la final de la 30.
    expect(millasAlBorde(de("GCD23"), gradosDe("282400N 0161700W"))).toBeLessThan(2);
    expect(zonaDelante(gradosDe("282400N 0161700W"), 3000, 2)).toBeNull();
    expect(dentroDelContorno(de("GCR174", "A"), gradosDe("281500N 0162200W"))).toBe(true);
    // Dentro de Izaña A y junto a la GCD74, a FL100, lejos del parque.
    expect(zonaDelante(gradosDe("281500N 0162200W"), 10000, 2)).toBeNull();
  });

  it("vuelve del mundo a grados por la misma cuenta que lo puso", () => {
    const w = dondeCae(LOS_RODEOS, TEIDE);
    const p = sitioDe(LOS_RODEOS, w.x, w.z);
    expect(p.lat).toBeCloseTo(TEIDE.lat, 6);
    expect(p.lon).toBeCloseTo(TEIDE.lon, 6);
  });

  it("la que se tiene delante mira la altura: por encima del techo no hay zona", () => {
    // A dos millas al norte del borde norte del parque.
    const cerca = { lat: 28.38, lon: -16.48 };
    const bajo = zonaDelante(cerca, 8000, 3);
    expect(bajo?.zona.id).toBe("GCR151");
    expect(bajo?.dentro).toBe(false);
    expect(zonaDelante(TEIDE, 9000, 3)?.dentro).toBe(true);
    // Por encima del FL220, nada de parque.
    expect(zonaDelante(cerca, 23000, 3)?.zona.id).not.toBe("GCR151");
  });
});

describe("las zonas en la pantalla de navegación", () => {
  it("pinta el contorno de la zona cercana, con su nombre y sus límites", () => {
    const teide = ZONAS_PUBLICADAS.find((z) => z.id === "GCR151")!;
    const m: Mapa = {
      x: 0,
      z: 0,
      pista: null,
      otros: [],
      zonas: [{ clase: "R", ...rotuloDe(teide), puntos: teide.contorno.map((p) => dondeCae(LOS_RODEOS, p)) }],
      rango: 20,
    };
    const dibujo = dibujarLaCarta(m, 0, 100);
    expect(dibujo.zonas).toHaveLength(1);
    const z = dibujo.zonas[0]!;
    expect(z.nombre).toBe("GCR151");
    expect(z.limites).toBe("FL220/SFC");
    expect(z.puntos).toHaveLength(teide.contorno.length);
    // Con el norte arriba, el parque queda abajo a la izquierda: al suroeste.
    expect(z.rotulo.dx).toBeLessThan(0);
    expect(z.rotulo.dy).toBeGreaterThan(0);
  });

  it("una zona que no toca el cristal no se da", () => {
    const teide = ZONAS_PUBLICADAS.find((z) => z.id === "GCR151")!;
    const m: Mapa = {
      x: 0,
      z: 0,
      pista: null,
      otros: [],
      zonas: [{ clase: "R", ...rotuloDe(teide), puntos: teide.contorno.map((p) => dondeCae(LOS_RODEOS, p)) }],
      rango: 2,
    };
    expect(dibujarLaCarta(m, 0, 100).zonas).toEqual([]);
  });
});

describe("las zonas en el cielo", () => {
  const teide = ZONAS_PUBLICADAS.find((z) => z.id === "GCR151")!;
  const enElMundo = {
    puntos: teide.contorno.map((p) => dondeCae(LOS_RODEOS, p)),
    abajo: 0,
    arriba: teide.superior.pies * 0.3048,
  };

  it("la cortina se enciende al acercarse, sin pasar de su tinta, y lejos no existe", () => {
    expect(tintaDeLaCortina(SE_VE_DESDE + 0.1)).toBe(0);
    expect(tintaDeLaCortina(3)).toBeGreaterThan(0);
    expect(tintaDeLaCortina(3)).toBeLessThan(tintaDeLaCortina(2));
    expect(tintaDeLaCortina(0)).toBe(TINTA_MAXIMA);
    expect(TINTA_MAXIMA).toBeLessThan(0.5);
  });

  it("desde Los Rodeos no se dibuja; junto al borde del parque, sí", () => {
    const cielo = new ZonasEnElCielo([enElMundo]);
    const malla = cielo.grupo.children[0]!;
    cielo.paso(0, 3000, 0);
    expect(millasAlContorno({ x: 0, z: 0 }, enElMundo.puntos)).toBeGreaterThan(SE_VE_DESDE);
    expect(malla.visible).toBe(false);
    const borde = enElMundo.puntos[0]!;
    cielo.paso(borde.x, 3000, borde.z - 1852);
    expect(malla.visible).toBe(true);
    // Del suelo a un poco por encima del avión, no hasta el FL220.
    expect(malla.position.y).toBe(0);
    expect(malla.scale.y).toBe(3000 + POR_ENCIMA);
    cielo.liberar();
  });

  it("sube hasta un poco por encima del avión, o hasta su techo si se va más alto", () => {
    expect(techoDeLaCortina(enElMundo, 3000)).toEqual({ suelo: 0, techo: 3000 + POR_ENCIMA });
    expect(techoDeLaCortina(enElMundo, 9000).techo).toBeCloseTo(enElMundo.arriba, 6);
    // Una que empieza por encima del avión se ve igual, una franja sobre su suelo.
    const izana = { ...enElMundo, abajo: 2134, arriba: 6401 };
    const { suelo, techo } = techoDeLaCortina(izana, 500);
    expect(suelo).toBe(2134);
    expect(techo - suelo).toBeGreaterThan(0);
  });
});

describe("en el juego", () => {
  const cuerpo = (() => {
    const i = fuenteDelJuego.indexOf("private mirarLasZonas(): void {");
    expect(i).toBeGreaterThan(0);
    return fuenteDelJuego.slice(i, fuenteDelJuego.indexOf("\n  }\n", i));
  })();

  it("la tarjeta con su dibujo en los cuatro peldaños, y la instructora una vez", () => {
    expect(DIBUJOS.zona).toContain("<path");
    expect(cuerpo).toContain('this.hud.senal.mostrar("zona"');
    expect(cuerpo).toContain("this.explicarUnaVez(");
    // Nadie más habla: no hay frase de control publicada para esto (ADR 0036).
    expect(cuerpo).not.toMatch(/this\.(?:torre|quienVuela|porRadio|instructor|cantar)\b/);
    for (const clave of [
      "vuelo.zonaRestringida",
      "palabra.zonaRestringida",
      "vuelo.zonaRestringidaConCifras",
      "vuelo.dentroDeZona",
    ])
      expect(hayTexto(clave), clave).toBe(true);
  });

  it("la carta y la pantalla de navegación reciben las zonas del escenario", () => {
    expect(fuenteDelJuego).toContain("zonas: this.zonasDelMundo(),");
    expect(fuenteDelJuego).toContain("this.zonasEnElCielo?.paso(");
  });
});

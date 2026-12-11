/**
 * El otro aeropuerto, puesto a su distancia.
 *
 * Lo que se comprueba es lo que rompe de verdad: que el vecino **conteste solo
 * dentro de su isla**. Un mapa de alturas devuelve el borde repetido fuera de
 * sí mismo, así que un vecino que conteste a todo tapa el suelo del aeropuerto
 * de salida — con el avión rodando por su propia pista.
 */

import { describe, expect, it, vi } from "vitest";
import { Group, type Mesh, type MeshLambertMaterial, Texture, type WebGLRenderer } from "three";
import { MundoVecino, sinHorizonte } from "./mundo-vecino";
import { conViento, destinosDe, SCENARIOS, type Scenario } from "./scenarios";
import { TIEMPO_DE_CASA } from "./meteo";
import { distanciaEntre } from "./entre-aerodromos";
import { llevaTeselas, vestirConTeselas } from "./teselas-de-ortofoto";

const por = (id: string): Scenario => SCENARIOS.find((e) => e.id === id)!;
const norte = por("tenerife-norte");
const sur = por("tenerife-sur");

describe("el mundo de al lado", () => {
  it("se pone a la distancia de la carta", () => {
    const v = new MundoVecino(norte, sur);
    const medido = Math.hypot(v.desplazamiento.x, v.desplazamiento.z);
    expect(medido / 1000).toBeCloseTo(53.8, 0);
    // Y al sur, o sea con z positiva: la convención del juego.
    expect(v.desplazamiento.z).toBeGreaterThan(0);
  });

  it("y contesta el suelo en su propia pista", () => {
    const v = new MundoVecino(norte, sur);
    const cota = v.cota(
      v.desplazamiento.x + sur.runway.x,
      v.desplazamiento.z + sur.runway.z,
    );
    expect(cota).not.toBeNull();
    // Tenerife Sur está a sesenta y cuatro metros. Con holgura ancha: lo que
    // se comprueba es que hay suelo a su cota y no a la del mar ni a la del
    // aeropuerto de salida, que está a seiscientos treinta.
    expect(cota!).toBeGreaterThan(0);
    expect(cota!).toBeLessThan(200);
  });

  it("y **no** contesta en el aeropuerto de salida, que es lo que lo rompería", () => {
    /*
     * El origen del mundo de salida está a cincuenta y cuatro kilómetros del
     * vecino: muy fuera de su mapa de dieciséis. Si contestara ahí, el avión
     * rodaría por Tenerife Norte con el suelo de Tenerife Sur debajo.
     */
    const v = new MundoVecino(norte, sur);
    expect(v.cota(0, 0)).toBeNull();
    expect(v.cota(norte.runway.x, norte.runway.z)).toBeNull();
    expect(v.dentro(0, 0)).toBe(false);
  });

  it("y contesta justo hasta el borde de su mapa, y ni un metro más", () => {
    const v = new MundoVecino(norte, sur);
    const medio = sur.size / 2;
    const { x, z } = v.desplazamiento;
    expect(v.cota(x + medio - 1, z)).not.toBeNull();
    expect(v.cota(x + medio + 1, z)).toBeNull();
    expect(v.cota(x, z + medio - 1)).not.toBeNull();
    expect(v.cota(x, z + medio + 1)).toBeNull();
  });

  it("y su borde se funde con lo que hay pasado él, el horizonte de casa, preguntado donde cae", () => {
    /*
     * El mapa fino del vecino no trae horizonte, y pasado su borde se pisa y
     * se dibuja el de casa: sin fundirlo, al cruzar su borde el suelo
     * saltaba como en el de casa. Ver `Terrain.fundirElBorde`.
     */
    const preguntados: [number, number][] = [];
    const deFuera = (x: number, z: number): number => {
      preguntados.push([x, z]);
      return 777;
    };
    const v = new MundoVecino(norte, sur, undefined, new Date(), deFuera);
    const sinFundir = new MundoVecino(norte, sur);
    const medio = sur.size / 2;
    const { x, z } = v.desplazamiento;
    expect(v.cota(x + medio, z)).toBeCloseTo(777, 3);
    expect(v.cota(x, z - medio)).toBeCloseTo(777, 3);
    // Su pista, donde estaba.
    expect(v.cota(x + sur.runway.x, z + sur.runway.z)).toBe(sinFundir.cota(x + sur.runway.x, z + sur.runway.z));
    // Y lo de fuera se pregunta en coordenadas del mundo de casa, no en las suyas.
    const delCentro = preguntados.map(([px, pz]) => Math.max(Math.abs(px - x), Math.abs(pz - z)));
    expect(delCentro.length).toBeGreaterThan(0);
    expect(delCentro.every((d) => d > medio - 2100 && d < medio + 1)).toBe(true);
  });

  it("y el vecino no trae su propio horizonte", () => {
    /*
     * Dos anillos de más de cien kilómetros, uno centrado a cincuenta y cuatro
     * del otro, son dos horizontes solapados. El del escenario en el que se
     * vuela ya abarca al vecino entero.
     */
    /*
     * El relieve se carga en tiempo de ejecución, así que en pruebas los
     * escenarios vienen sin él y comprobar `sur.relieveLejano` a secas pasaría
     * siempre sin medir nada. Se le pone uno de mentira y se comprueba que lo
     * quita — que es lo único que hace esta función.
     */
    const conHorizonte: Scenario = {
      ...sur,
      relieveLejano: { datos: new Int16Array(4), resolucion: 2 },
    };
    expect(conHorizonte.relieveLejano).toBeDefined();
    expect(sinHorizonte(conHorizonte).relieveLejano).toBeUndefined();
    // Y no le toca nada más: el mapa fino, el aeródromo y el tamaño siguen.
    expect(sinHorizonte(conHorizonte).id).toBe(sur.id);
    expect(sinHorizonte(conHorizonte).size).toBe(sur.size);
    expect(sinHorizonte(conHorizonte).aerodrome).toBe(sur.aerodrome);
    expect(sinHorizonte(conHorizonte).relieve).toBe(sur.relieve);
  });

  it("y sin aeródromo extraído no se monta, en vez de salir en el sitio equivocado", () => {
    // Sin coordenadas de verdad no hay dónde ponerlo, y ponerlo en el cero
    // sería ponerlo encima del aeropuerto de salida.
    const sinCampo = { ...sur, aerodrome: undefined };
    expect(() => new MundoVecino(norte, sinCampo)).toThrow();
    expect(
      () => new MundoVecino({ ...norte, aerodrome: undefined }, sur),
    ).toThrow();
  });

  it("y la ruta declarada es la que se monta", () => {
    // Que el escenario apunte a uno y se monte otro sería un vuelo a un sitio
    // que no es el que dice la tarjeta.
    //
    // Y son varios desde que Los Rodeos tiene la red de Binter entera: cinco
    // islas, de Tenerife Sur a El Hierro. Ver `destinosDe`.
    expect(destinosDe(norte)).toContain(sur.id);
    expect(
      distanciaEntre(norte.aerodrome!.origin, sur.aerodrome!.origin) / 1000,
    ).toBeCloseTo(53.8, 0);
  });
});

describe("el tiempo de hoy, también en el campo de al lado", () => {
  /** El grupo de su aeródromo, por su nombre. */
  const aeropuerto = (v: MundoVecino) =>
    v.terreno.group.children.find((o) => o.name.startsWith("aerodromo:"));

  it("se rehace el aeródromo con el viento, que es de donde sale la manga", () => {
    /*
     * El vecino se construía una vez y en calma, y ningún cambio de tiempo le
     * llegaba: la manga de Tenerife Sur colgaba a plomo con veinte nudos.
     */
    const v = new MundoVecino(norte, sur);
    const antes = aeropuerto(v);
    v.ponerTiempo(conViento(sur, { ...TIEMPO_DE_CASA, vientoDe: 60, vientoKt: 20 }));
    const despues = aeropuerto(v);
    expect(despues).toBeDefined();
    expect(despues).not.toBe(antes);
    // Y uno solo: el de antes se va, no se queda debajo.
    expect(
      v.terreno.group.children.filter((o) => o.name.startsWith("aerodromo:")),
    ).toHaveLength(1);
  });

  it("y rehecho de lejos, sale apagado como el resto de la isla", () => {
    const v = new MundoVecino(norte, sur);
    // Con el ojo a trescientos kilómetros: la isla pasa a «de lejos».
    v.alPaso(v.desplazamiento.x + 300_000, v.desplazamiento.z);
    expect(v.cerca).toBe(false);
    v.ponerTiempo(conViento(sur, { ...TIEMPO_DE_CASA, vientoDe: 240, vientoKt: 20 }));
    expect(aeropuerto(v)?.visible).toBe(false);
  });

  it("y lo colgado de su aeródromo se apaga y se enciende con él", () => {
    const v = new MundoVecino(norte, sur);
    const luces = new Group();
    v.colgarDeCerca(luces);
    v.alPaso(v.desplazamiento.x + 300_000, v.desplazamiento.z);
    expect(luces.parent?.visible).toBe(false);
    v.alPaso(v.desplazamiento.x, v.desplazamiento.z);
    expect(luces.parent?.visible).toBe(true);
  });
});

/*
 * **La isla con un tajo por el medio (H151).** El suelo del vecino lo visten
 * tres a su ritmo: su foto, las teselas de ortofoto y el fundido con la foto
 * del horizonte de casa, que es la que más pesa y puede llegar la última. En
 * ese orden, el fundido se envolvía por fuera de unas teselas que ya llevaban
 * dentro el fundido de antes, y el sombreador salía con sus declaraciones dos
 * veces: no compilaba, el mapa fino de la isla no se dibujaba y el horizonte,
 * recortado debajo, dejaba ver el cielo. La Palma el 03-12, desde el mar, y la
 * cuenca de La Laguna el 09-10, desde Tenerife Sur.
 */
describe("el suelo del vecino, vestido en el orden en que llegue", () => {
  /*
   * Su foto, con el grano del suelo, que se pinta en un lienzo; y aquí no hay
   * página: uno de mentira, solo mientras se pone.
   */
  const ponerSuFoto = (v: MundoVecino) => {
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
      v.ponerFoto(foto());
    } finally {
      vi.unstubAllGlobals();
    }
  };
  const foto = () => ({
    textura: new Texture(),
    uv: (x: number, z: number) => ({ u: x / 1e5, v: z / 1e5 }),
  });
  const sombreador = () => ({
    uniforms: {} as Record<string, unknown>,
    vertexShader: "void main() {\n#include <begin_vertex>\n}",
    fragmentShader: "void main() {\n#include <map_fragment>\n#include <color_fragment>\n}",
  });
  const veces = (texto: string, trozo: string) => texto.split(trozo).length - 1;
  const comoQuedo = (v: MundoVecino) => {
    const malla = v.terreno.group.getObjectByName("terreno") as Mesh;
    const m = malla.material as MeshLambertMaterial;
    const s = sombreador();
    m.onBeforeCompile(s as never, {} as WebGLRenderer);
    return { m, s };
  };
  // Lo que hacen las teselas en cada paso con un suelo que no las lleva.
  const vestir = (v: MundoVecino) => {
    const { m } = comoQuedo(v);
    if (!llevaTeselas(m))
      vestirConTeselas(m, { teselasPuestas: { value: 1 } }, { teselasEscalaX: { value: 1 } });
  };

  it("con la foto del horizonte después de las teselas, cada cosa una vez y en su sitio", () => {
    const v = new MundoVecino(norte, sur);
    ponerSuFoto(v);
    vestir(v);
    // La del horizonte, tarde: con las teselas ya puestas.
    v.fundirConElHorizonte({ ...foto(), exposicion: 1.2 });
    // Y las teselas vuelven a vestirlo en su siguiente paso.
    vestir(v);
    const { m, s } = comoQuedo(v);
    expect(veces(s.vertexShader, "varying vec2 vEnElMapaFino;")).toBe(1);
    expect(veces(s.fragmentShader, "uniform sampler2D fotoHorizonte;")).toBe(1);
    expect(veces(s.vertexShader, "varying vec2 vTesela;")).toBe(1);
    expect(veces(s.fragmentShader, "uniform highp sampler2DArray teselasCapas;")).toBe(1);
    // La tesela detrás del fundido, que es quien lee la foto.
    expect(s.fragmentShader.indexOf("texelFetch(teselasIndice")).toBeGreaterThan(
      s.fragmentShader.indexOf("// fin de la foto"),
    );
    expect(m.customProgramCacheKey()).toBe("grano-del-suelo+fundido+teselas");
    expect(llevaTeselas(m)).toBe(true);
  });

  it("y con dos fotos del horizonte, la segunda después de las teselas, manda la última", () => {
    const v = new MundoVecino(norte, sur);
    ponerSuFoto(v);
    v.fundirConElHorizonte({ ...foto(), exposicion: 1 });
    vestir(v);
    const ajuste = (s: { uniforms: Record<string, unknown> }) =>
      (s.uniforms.ajusteHorizonte as { value: number }).value;
    const antes = ajuste(comoQuedo(v).s);
    v.fundirConElHorizonte({ ...foto(), exposicion: 1.2 });
    vestir(v);
    const { m, s } = comoQuedo(v);
    expect(veces(s.vertexShader, "varying vec2 vEnElMapaFino;")).toBe(1);
    expect(veces(s.fragmentShader, "uniform highp sampler2DArray teselasCapas;")).toBe(1);
    // La exposición, la de la última: el fundido de fuera manda sobre el de dentro.
    expect(ajuste(s) / antes).toBeCloseTo(1.2);
    expect(m.customProgramCacheKey()).toBe("grano-del-suelo+fundido+teselas");
  });

  it("la foto de casa se lee en las coordenadas de casa, con el vecino corrido, y su franja de siempre", () => {
    const v = new MundoVecino(norte, sur);
    ponerSuFoto(v);
    const deCasa = foto();
    v.fundirConElHorizonte({ ...deCasa, exposicion: 1 });
    const { s } = comoQuedo(v);
    const valor = (n: string) => (s.uniforms[n] as { value: unknown }).value;
    const afinU = valor("afinU") as { x: number; y: number; z: number };
    const afinV = valor("afinV") as { x: number; y: number; z: number };
    // En la esquina de su mapa, lo que da la foto de casa en ese punto de casa.
    const x = sur.size / 2;
    const z = -sur.size / 2;
    const allí = deCasa.uv(x + v.desplazamiento.x, z + v.desplazamiento.z);
    expect(afinU.x * x + afinU.y * z + afinU.z).toBeCloseTo(allí.u, 9);
    expect(afinV.x * x + afinV.y * z + afinV.z).toBeCloseTo(allí.v, 9);
    expect(valor("fundidoFino")).toBe(3500);
    expect(valor("medioLadoFino")).toBe(sur.size / 2);
  });

  it("y linda con la malla de en medio de casa solo si su mapa cae entero dentro de ella", () => {
    const v = new MundoVecino(norte, sur);
    const lejos = Math.max(Math.abs(v.desplazamiento.x), Math.abs(v.desplazamiento.z));
    // La de en medio llega a veintisiete kilómetros, y Tenerife Sur cae a cincuenta y tantos.
    expect(v.cabeEn(27000)).toBe(false);
    expect(v.cabeEn(lejos + sur.size / 2)).toBe(true);
    expect(v.cabeEn(lejos + sur.size / 2 - 1)).toBe(false);
  });
});

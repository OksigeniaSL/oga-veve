/**
 * **Contar las filas con Ara tocando la pantalla** (#81, H231): que cada
 * toque cuente una fila —Ara la dice, con la mano en ese respaldo—, que sin
 * tocar la cuenta suene igual que siempre, que quien deja de tocar no deje la
 * escena esperando, y que nada pise a nada. Ver `flight/contar-las-filas.ts`
 * y `Conversacion.alCompas`.
 */
import { describe, expect, it } from "vitest";
import { Conversacion, ENTRE_FRASES, type Linea } from "./conversacion";
import { claveDeLaFila, ESPERA_AL_DEDO, esUnNumeroDeLaCuenta, laCuentaDeLasFilas } from "./contar-las-filas";
import { VueloDePasaje } from "./inicio-pasaje";
import type { LecturaDelPasaje } from "./motor-del-pasaje";
import type { PermisosDeLaEscena, TramoDeLinea } from "./vuelo-de-linea";

const DT = 1 / 20;
/** Lo que dura cada número de Ara, s: el de la grabación, más o menos. */
const DURA_UN_NUMERO = 0.7;

interface Dicha {
  readonly linea: Linea;
  readonly desde: number;
  hasta: number | null;
}

/** Una voz de mentira: los números duran lo de una grabación, y lo demás, tres segundos. */
function vozDePrueba(reloj: () => number) {
  const dichas: Dicha[] = [];
  let sonando: { fin: number; alAcabar: (n: number) => void; d: Dicha } | null = null;
  return {
    dichas,
    voz: {
      decir: (linea: Linea, alAcabar: (esperaMas: number) => void) => {
        const d: Dicha = { linea, desde: reloj(), hasta: null };
        dichas.push(d);
        sonando = { fin: reloj() + (esUnNumeroDeLaCuenta(linea) ? DURA_UN_NUMERO : 3), alAcabar, d };
      },
      callar: () => {
        if (sonando) sonando.d.hasta = reloj();
        sonando = null;
      },
    },
    tic: () => {
      if (sonando && reloj() >= sonando.fin) {
        const s = sonando;
        sonando = null;
        s.d.hasta = reloj();
        s.alAcabar(0);
      }
    },
  };
}

const numeros = (dichas: readonly Dicha[]): Dicha[] => dichas.filter((d) => esUnNumeroDeLaCuenta(d.linea));

describe("la conversación al compás del dedo", () => {
  /** La cuenta de cinco filas, con un toque en cada segundo de `toques`. */
  function contar(toques: readonly number[], conCompas = true) {
    let t = 0;
    const v = vozDePrueba(() => t);
    const c = new Conversacion(v.voz, () => t);
    c.decir(laCuentaDeLasFilas(5));
    const pendientes = [...toques];
    const tomados: boolean[] = [];
    for (; t < 60; t += DT) {
      v.tic();
      while (pendientes.length && pendientes[0]! <= t + 1e-9) {
        pendientes.shift();
        if (conCompas) c.alCompas(esUnNumeroDeLaCuenta, ESPERA_AL_DEDO);
        tomados.push(c.unToque());
      }
      c.atender();
      if (c.callada && !pendientes.length) break;
    }
    return { dichas: v.dichas, tomados, t };
  }

  it("sin tocar, Ara cuenta sola a su paso, como siempre", () => {
    const { dichas } = contar([]);
    const n = numeros(dichas);
    expect(n.map((d) => d.linea.fila)).toEqual([1, 2, 3, 4, 5]);
    for (let i = 1; i < n.length; i++) expect(n[i]!.desde - n[i - 1]!.hasta!).toBeLessThan(ENTRE_FRASES + 2 * DT);
  });

  it("cada toque, una fila: el número siguiente espera su toque y suena en cuanto llega", () => {
    // La tripulación pide contar durante tres segundos; los toques, a su ritmo, desde el segundo 2.
    const toques = [2, 4.5, 6.5, 8, 10];
    const { dichas, tomados } = contar(toques);
    expect(tomados).toEqual([true, true, true, true, true]);
    const n = numeros(dichas);
    expect(n.map((d) => d.linea.clave)).toEqual([1, 2, 3, 4, 5].map(claveDeLaFila));
    // El primero, en cuanto se calla la tripulación; los demás, cada uno detrás de su toque y enseguida.
    for (let i = 1; i < n.length; i++) {
      expect(n[i]!.desde, `fila ${i + 1}`).toBeGreaterThanOrEqual(toques[i]! - 1e-9);
      expect(n[i]!.desde - toques[i]!, `fila ${i + 1}`).toBeLessThan(ENTRE_FRASES + 2 * DT);
    }
    // Y la frase del final, detrás del último, sin esperar a otro toque.
    const fin = dichas.at(-1)!;
    expect(fin.linea.clave).toBe("inicio.ara.pasaje.filasContadas");
    expect(fin.desde - n.at(-1)!.hasta!).toBeLessThan(ENTRE_FRASES + 2 * DT);
  });

  it("nunca dos a la vez, aunque se toque muy deprisa: los toques que se adelantan a la voz no cuentan", () => {
    // Doce toques en un segundo, al acabar la tripulación: cuenta el que espera su número y el de mientras suena.
    const toques = Array.from({ length: 12 }, (_, i) => 3.2 + i * 0.1);
    const { dichas, tomados } = contar(toques);
    expect(tomados.filter(Boolean)).toHaveLength(2);
    for (let i = 1; i < dichas.length; i++) expect(dichas[i]!.desde).toBeGreaterThanOrEqual(dichas[i - 1]!.hasta! + ENTRE_FRASES - 1e-9);
    expect(numeros(dichas).map((d) => d.linea.fila)).toEqual([1, 2, 3, 4, 5]);
  });

  it("con la tripulación pidiendo contar, el primer toque guarda la fila 1 y los demás no cuentan", () => {
    const { dichas, tomados } = contar([0.5, 1, 1.5, 2, 2.5]);
    expect(tomados).toEqual([true, false, false, false, false]);
    const n = numeros(dichas);
    // El uno, detrás de la tripulación; el dos espera su toque, que no llega, y Ara sigue sola.
    expect(n[0]!.desde - dichas[0]!.hasta!).toBeLessThan(ENTRE_FRASES + 2 * DT);
    expect(n[1]!.desde - n[0]!.hasta!).toBeGreaterThanOrEqual(ESPERA_AL_DEDO);
  });

  it("quien deja de tocar no deja la cuenta esperando: un rato, y Ara sigue sola", () => {
    const { dichas } = contar([2]);
    const n = numeros(dichas);
    expect(n.map((d) => d.linea.fila)).toEqual([1, 2, 3, 4, 5]);
    // El segundo espera su toque el rato de la paciencia, no más.
    const espera = n[1]!.desde - n[0]!.hasta!;
    expect(espera).toBeGreaterThanOrEqual(ESPERA_AL_DEDO);
    expect(espera).toBeLessThan(ENTRE_FRASES + ESPERA_AL_DEDO + 2 * DT);
    // Y desde ahí, a su paso.
    for (let i = 2; i < n.length; i++) expect(n[i]!.desde - n[i - 1]!.hasta!).toBeLessThan(ENTRE_FRASES + 2 * DT);
  });

  it("mientras espera el toque no está callada, y nadie más pide turno en ese hueco", () => {
    let t = 0;
    const v = vozDePrueba(() => t);
    const c = new Conversacion(v.voz, () => t);
    c.decir(laCuentaDeLasFilas(3));
    let enElHueco = 0;
    let tocado = false;
    for (; t < 30; t += DT) {
      v.tic();
      if (!tocado && t >= 1) {
        tocado = true;
        c.alCompas(esUnNumeroDeLaCuenta, ESPERA_AL_DEDO);
        c.unToque();
      }
      c.atender();
      if (c.suena === null && c.enCola(esUnNumeroDeLaCuenta).length > 0 && v.dichas.length > 1) {
        enElHueco++;
        expect(c.callada).toBe(false);
      }
      if (c.callada) break;
    }
    expect(enElHueco).toBeGreaterThan(0);
  });
});

/** Un rodaje de mentira, solo lo de tierra: arranca, rueda y sigue rodando, con nueve filas hasta la salida. */
class RodajeDeMentira {
  tramo: TramoDeLinea = "puerta";
  enTramo = 0;
  motor = false;
  porElSuelo = 0;

  paso(dt: number, p: PermisosDeLaEscena): void {
    this.enTramo += dt;
    if (this.tramo === "puerta" && p.arrancar) {
      this.motor = true;
      this.tramo = "arrancando";
      this.enTramo = 0;
    } else if (this.tramo === "arrancando" && this.enTramo >= 12 && p.rodar) {
      this.tramo = "rodando";
      this.enTramo = 0;
      this.porElSuelo = 8;
    }
  }

  get lectura(): LecturaDelPasaje {
    return {
      tramo: this.tramo,
      enTramo: this.enTramo,
      motor: this.motor,
      enTierra: true,
      porElSuelo: this.porElSuelo,
      altura: 0,
      altitud: 632,
      vertical: 0,
      autorizado: false,
      flaps: 0,
      frenosDeTierra: 0,
      nubes: { base: 1532, techo: 1982 },
      enNube: 0,
      cabina: 0,
      faltaParaTocar: 200000,
      alineado: false,
      filasHastaLaSalida: 9,
    };
  }
}

describe("en la demostración del vuelo de pasaje", () => {
  /**
   * La escena desde la puerta hasta que la tripulación sigue con el equipo,
   * con `jugador` tocando la pantalla cuando quiera: devuelve si cada toque era
   * de la cuenta.
   */
  function demostracion(jugador: (escena: VueloDePasaje, t: number) => boolean | null) {
    let t = 0;
    const v = vozDePrueba(() => t);
    const escena = new VueloDePasaje(v.voz, { lado: "izquierda" });
    const rodaje = new RodajeDeMentira();
    const toques: { t: number; deLaCuenta: boolean }[] = [];
    const manos: { t: number; fila: number }[] = [];
    for (; t < 900; t += DT) {
      v.tic();
      rodaje.paso(DT, escena.paso(DT, rodaje.lectura));
      const r = jugador(escena, t);
      if (r !== null) toques.push({ t, deLaCuenta: r });
      const e = escena.estado;
      if (e.linea?.fila && e.hablando) manos.push({ t, fila: e.linea.fila });
      if (e.dichos.includes("demoEquipo")) break;
    }
    return { escena, dichas: v.dichas, toques, manos };
  }

  const sinTocar = demostracion(() => null);

  it("sin tocar, Ara cuenta las nueve sola, una detrás de otra, y la demostración sigue", () => {
    const n = numeros(sinTocar.dichas);
    expect(n.map((d) => d.linea.fila)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (let i = 1; i < n.length; i++) expect(n[i]!.desde - n[i - 1]!.hasta!).toBeLessThan(ENTRE_FRASES + 2 * DT);
    expect(sinTocar.escena.estado.cuentaConElDedo.toques).toEqual([]);
  });

  /**
   * Un niño que toca en cuanto la tripulación pide contar, y después con calma:
   * el siguiente cuando Ara ya ha dicho el número del anterior. Cinco veces, y
   * se cansa.
   */
  let dados = 0;
  let ultimo = -Infinity;
  const tocando = demostracion((escena) => {
    const r = escena.registro;
    const pide = r.find((d) => d.clave === "inicio.tripulacion.pasaje.demo.filas");
    const t = escena.segundos;
    if (!pide || dados >= 5 || t < pide.desde + 1 || t - ultimo < 1) return null;
    if (dados > 0 && !r.some((d) => d.clave === claveDeLaFila(dados))) return null;
    dados++;
    ultimo = t;
    return escena.contarConElDedo();
  });

  it("cada toque cuenta una fila con Ara: el número sale con su toque, con la mano en ese respaldo", () => {
    const cuenta = tocando.escena.estado.cuentaConElDedo.toques;
    expect(tocando.toques.map((x) => x.deLaCuenta)).toEqual([true, true, true, true, true]);
    expect(cuenta.map((x) => x.fila)).toEqual([1, 2, 3, 4, 5]);
    const n = numeros(tocando.dichas);
    expect(n.map((d) => d.linea.fila)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    // Del segundo al quinto, cada uno detrás de su toque.
    for (let i = 1; i < 5; i++) expect(n[i]!.desde, `fila ${i + 1}`).toBeGreaterThanOrEqual(cuenta[i]!.desde - 1e-9);
    // La mano, en el respaldo del número que suena.
    for (const m of tocando.manos) {
      const d = tocando.dichas.find((x) => x.desde <= m.t + 1e-9 && (x.hasta ?? Infinity) > m.t);
      if (d && esUnNumeroDeLaCuenta(d.linea)) expect(m.fila).toBe(d.linea.fila);
    }
  });

  it("y cuando deja de tocar, Ara espera un rato y acaba sola; nada se pisa", () => {
    const n = numeros(tocando.dichas);
    // Después del quinto, el sexto espera la paciencia y los demás van a su paso.
    expect(n[5]!.desde - n[4]!.hasta!).toBeGreaterThanOrEqual(ESPERA_AL_DEDO);
    expect(n[5]!.desde - n[4]!.hasta!).toBeLessThan(ENTRE_FRASES + ESPERA_AL_DEDO + 2 * DT);
    for (let i = 6; i < n.length; i++) expect(n[i]!.desde - n[i - 1]!.hasta!).toBeLessThan(ENTRE_FRASES + 2 * DT);
    const r = tocando.escena.registro;
    for (let i = 1; i < r.length; i++) expect(r[i]!.desde, r[i]!.clave).toBeGreaterThanOrEqual(r[i - 1]!.hasta! + ENTRE_FRASES - 1e-6);
    expect(tocando.escena.estado.dichos).toContain("demoEquipo");
    expect(r.some((d) => d.cortada)).toBe(false);
  });

  it("fuera de la cuenta un toque no es de ella, y el aro no sale", () => {
    // Antes de la demostración, un toque no cuenta nada y se deja para lo demás.
    const v = vozDePrueba(() => 0);
    const escena = new VueloDePasaje(v.voz, { lado: "izquierda" });
    expect(escena.contarConElDedo()).toBe(false);
    expect(escena.estado.cuentaConElDedo.siguiente).toBeNull();
    // Y acabada la cuenta, tampoco: ni aro ni toque de la cuenta.
    expect(tocando.escena.estado.cuentaConElDedo.siguiente).toBeNull();
    expect(tocando.escena.contarConElDedo()).toBe(false);
  });
});

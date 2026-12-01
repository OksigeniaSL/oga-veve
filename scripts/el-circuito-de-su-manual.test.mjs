/**
 * **El circuito del piloto del vuelo entero, con la velocidad por delante de
 * la altura y el avión configurado en su sitio** (H133). Ver
 * `el-circuito-de-su-manual.mjs`.
 *
 * Tras irse al aire por toma larga en Los Rodeos, el JAZ 90 voló el viento
 * cruzado con el automático en `FLCH SPD` al ralentí y la altura encima: de
 * 186 a 105 nudos, el tren fuera desde el viento cruzado, los flaps detrás de
 * la velocidad hasta los de aterrizar, la segunda recogida a 101 nudos en el
 * viento en cola, y por debajo de 150 m media vuelta hacia el rumbo de salida.
 * «Stall, stall» siete veces y a 49 m del terreno.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { aircraftById, MEDIDOS } from "../src/flight/aircraft";
import { muescasDeLaPalanca } from "../src/flight/flaps";
import { maniobraCon, perdidaCon } from "../src/flight/velocidades-de-despegue";
import {
  LAS_DE_ATERRIZAR_TRAS_EL_UMBRAL,
  loQuePideElCircuito,
  recuperaLaVelocidad,
} from "./el-circuito-de-su-manual.mjs";
import { muescaPorSuManiobra } from "./flaps-por-su-maniobra.mjs";

const NUDO = 0.514444;
/** La del banco: ver `HOLGURA_AL_SACARLOS` en `verificar-vuelo-entero.mjs`. */
const HOLGURA = 5 * NUDO;
/** Un viraje de treinta grados, el tope del banco en la base y la final, en g. */
const CARGA_DEL_VIRAJE = 1 / Math.cos((30 * Math.PI) / 180);

const maniobrasDe = (a) => muescasDeLaPalanca(a).map((f) => maniobraCon(a, f));
const cargaHastaPerder = (a, indicada, k) => (indicada / perdidaCon(a, muescasDeLaPalanca(a)[k])) ** 2;
/** La muesca que pide el banco hasta el viento en cola: la regla de H132, con el tope del sitio. */
const pideHastaElVientoEnCola = (a, indicada, lleva, tope) =>
  Math.min(tope, muescaPorSuManiobra({ indicada, maniobras: maniobrasDe(a), lleva, holgura: HOLGURA }));

const banco = readFileSync(new URL("./verificar-vuelo-entero.mjs", import.meta.url), "utf8");

describe("el circuito, configurado en su sitio", () => {
  it("el tren no sale en el viento cruzado ni al principio del viento en cola: por el través del umbral, con la segunda", () => {
    expect(loQuePideElCircuito({ tramo: 1, pasadoElUmbral: false, desdeElUmbral: 0, enFinal: false })).toEqual({ tren: false, tope: 1 });
    expect(loQuePideElCircuito({ tramo: 2, pasadoElUmbral: false, desdeElUmbral: 0, enFinal: false })).toEqual({ tren: false, tope: 1 });
    expect(loQuePideElCircuito({ tramo: 3, pasadoElUmbral: false, desdeElUmbral: 0, enFinal: false })).toEqual({ tren: false, tope: 1 });
    expect(loQuePideElCircuito({ tramo: 3, pasadoElUmbral: true, desdeElUmbral: 0, enFinal: false })).toEqual({ tren: true, tope: 2 });
  });

  it("y las de aterrizar veinte segundos después, y en la base y la final", () => {
    expect(LAS_DE_ATERRIZAR_TRAS_EL_UMBRAL).toBe(20);
    expect(loQuePideElCircuito({ tramo: 3, pasadoElUmbral: true, desdeElUmbral: 19.9, enFinal: false }).tope).toBe(2);
    expect(loQuePideElCircuito({ tramo: 3, pasadoElUmbral: true, desdeElUmbral: 20, enFinal: false }).tope).toBe(3);
    expect(loQuePideElCircuito({ tramo: 4, pasadoElUmbral: false, desdeElUmbral: 0, enFinal: false })).toEqual({ tren: true, tope: 3 });
    expect(loQuePideElCircuito({ tramo: 4, pasadoElUmbral: true, desdeElUmbral: 0, enFinal: true })).toEqual({ tren: true, tope: 3 });
  });

  it("el JAZ 90 con la velocidad cayendo en el viento cruzado, de 186 a 101 nudos: nunca más de la primera", () => {
    const jaz90 = aircraftById("jaz-90");
    let lleva = 0;
    let sinTope = 0;
    for (let kt = 186; kt >= 101; kt -= 1) {
      lleva = pideHastaElVientoEnCola(jaz90, kt * NUDO, lleva, 1);
      sinTope = pideHastaElVientoEnCola(jaz90, kt * NUDO, sinTope, 3);
      expect(lleva, `${kt} kt`).toBeLessThanOrEqual(1);
    }
    // Sin el tope, la regla de H132 sola acaba en las de aterrizar: lo que voló.
    expect(sinTope).toBe(3);
  });
});

describe("la velocidad por delante de la altura", () => {
  const jaz90 = aircraftById("jaz-90");
  const primera = maniobraCon(jaz90, muescasDeLaPalanca(jaz90)[1]);

  it("con la primera, recupera cinco nudos por debajo de su maniobra, y hasta volver a ella entera", () => {
    expect(recuperaLaVelocidad({ indicada: primera - HOLGURA + 0.1, maniobra: primera, holgura: HOLGURA, recuperando: false })).toBe(false);
    expect(recuperaLaVelocidad({ indicada: primera - HOLGURA - 0.1, maniobra: primera, holgura: HOLGURA, recuperando: false })).toBe(true);
    expect(recuperaLaVelocidad({ indicada: primera - 0.1, maniobra: primera, holgura: HOLGURA, recuperando: true })).toBe(true);
    expect(recuperaLaVelocidad({ indicada: primera + 0.1, maniobra: primera, holgura: HOLGURA, recuperando: true })).toBe(false);
  });

  it("y sin flaps de tabla ni de maniobra, nada", () => {
    expect(recuperaLaVelocidad({ indicada: 10, maniobra: 0, holgura: HOLGURA, recuperando: true })).toBe(false);
  });

  /*
   * Con el tope y la recuperación juntos, lo más despacio que vuela cada avión
   * de la flota hasta el viento en cola es la de maniobra de la primera menos
   * la holgura: ahí su ala aguanta el viraje de treinta grados con un quinto
   * de propina. Lo que voló el JAZ 90, con los de aterrizar a 105 nudos, no.
   */
  it.each(MEDIDOS.filter((a) => a.llevaFlaps && muescasDeLaPalanca(a).length >= 2).map((a) => [a.id, a]))(
    "%s: donde empieza a recuperar con la primera, el ala aguanta el viraje",
    (_id, a) => {
      const m = maniobrasDe(a);
      expect(cargaHastaPerder(a, m[1] - HOLGURA, 1)).toBeGreaterThanOrEqual(CARGA_DEL_VIRAJE * 1.2);
    },
  );

  it("y lo que voló el JAZ 90, con todo fuera a 105 nudos, no aguanta ni el viraje", () => {
    const todas = muescasDeLaPalanca(jaz90).length - 1;
    expect(cargaHastaPerder(jaz90, 105 * NUDO, todas)).toBeLessThan(CARGA_DEL_VIRAJE * 1.2);
  });
});

describe("y es lo que vuela el banco", () => {
  it("mete el módulo en la página y `configurar` saca el tren y los flaps por el sitio", () => {
    expect(banco).toContain("globalThis.__loQuePideElCircuito = ${loQuePideElCircuito.toString()}");
    expect(banco).toContain("globalThis.__recuperaLaVelocidad = ${recuperaLaVelocidad.toString()}");
    expect(banco).toContain("const aqui = globalThis.__loQuePideElCircuito({");
    expect(banco).toMatch(/if \(aqui\.tren && kt < \(suyas\.vleKt \?\? 999\)\) o\.pedirTren\?\.\(true\);/);
    expect(banco).not.toMatch(/if \(tramo >= 2 && kt < \(suyas\.vleKt \?\? 999\)\) o\.pedirTren/);
  });

  it("y no recoge una muesca por debajo de la de maniobra de la que queda", () => {
    expect(banco).toMatch(
      /!SENCILLO && pedidos < lleva - 0\.01 && indicadaAhora < deManiobraCon\(pedidos\) \? lleva : pedidos/,
    );
  });

  it("y por debajo de su maniobra, gas a fondo y el automático con la mínima y sin el gas quieto", () => {
    expect(banco).toContain("recuperando = globalThis.__recuperaLaVelocidad({");
    expect(banco).toContain("if (recuperando) c.throttle = 1;");
    expect(banco).toContain("senda.minima = recuperando ? maniobraAhora : maniobraAhora - HOLGURA_AL_SACARLOS;");
    expect(banco).toContain("const gasQuieto = conLaVelocidad && !senda.aFondo;");
    expect(banco).toContain("...(senda.minima > 0 ? { minima: senda.minima } : {}),");
  });

  it("y ya en el circuito no vuelve al rumbo de salida por estar bajo", () => {
    expect(banco).toContain("if (!meta || (!yaEnElCircuito && alto(s) < SEGURO_PARA_GIRAR)) {");
  });
});

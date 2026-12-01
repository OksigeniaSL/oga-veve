/**
 * **La recogida del banco, con lo que tarda el morro de cada avión** (H129).
 *
 * El término de la carga de la recogida de un reactor —lo que nota en el
 * asiento: la aceleración que pide el perfil contra la que lleva— crecía con el
 * tamaño del avión, que era la manera de decir cuánto tarda su morro (H46). El
 * JAZ 90 con las inercias de su clase tiene 26 m de ala y un morro que tarda lo
 * que el del 787, y con la carga de un avión pequeño se pasaba en la recogida,
 * se nivelaba a dos o tres metros y caía: en la mesa de Los Rodeos, 128 duras de
 * trescientas, donde con sus inercias de ahora 5. Y el amortiguador de la
 * recogida, como el del automático antes de H120, no contaba con lo que no se
 * amortigua solo el morro. Aquí, la recogida del banco **tal cual está
 * escrita** contra la misma sin las dos cosas, con el mismo aire. Ver
 * `loQueTardaElMorro` en `recogida-del-reactor.mjs`.
 */
import { describe, expect, it } from "vitest";
import { aircraftById } from "../src/flight/aircraft";
import { airDensity } from "../src/flight/atmosphere";
import { amortiguaElMorro, autoridadDelTimon } from "../src/flight/piloto-automatico";
import { elAireDe, laManoDelBanco, laRecogidaDelBanco, mesa, textoDelBanco } from "./mesa-de-la-recogida.mjs";
import { loQueTardaElMorro, porLoQueAceleraElReactor } from "./recogida-del-reactor.mjs";

const banco = textoDelBanco();
/** La de antes: sin decirle lo que tarda el morro, la carga va con el tamaño. */
const SIN_EL_MORRO = "            tardaElMorro,\n";
/** Y sin lo que le falta por amortiguar al morro, el amortiguador de siempre. */
const SIN_AMORTIGUAR = "Math.min(recogida.porAngulo * 1.2, faltaDeAmortiguar)";
const deAntes = banco.replace(SIN_EL_MORRO, "").replace(SIN_AMORTIGUAR, "0");

/** Las inercias de su clase, las que escribe su ficha (ADR 0019, H118). */
const DE_SU_CLASE = { inertia: { xx: 358000, yy: 919000, zz: 1270000 } };

/** Lo que tarda su morro a su Vref, a la altura de Los Rodeos. */
function tarda(a) {
  const densidad = airDensity(630);
  const v = a.approachSpeed / Math.sqrt(densidad / 1.225);
  return loQueTardaElMorro({
    autoridad: autoridadDelTimon(a, densidad, v),
    amortigua: amortiguaElMorro(a, densidad, v),
    porAngulo: Math.abs(a.aero.cmAlpha / a.aero.cmElevator),
  });
}

function vuela(texto, avion, ficha, finales, enElAire) {
  return mesa(
    {
      avion,
      ...(ficha ? { ficha } : {}),
      recogida: laRecogidaDelBanco(texto),
      mano: laManoDelBanco(texto, avion),
      ...(enElAire ? { enElAire } : {}),
    },
    finales,
  );
}

describe("lo que tarda el morro en la recogida del banco (H129)", () => {
  it("el banco se lo dice a la carga y al amortiguador, y la de antes no", () => {
    expect(banco.split(SIN_EL_MORRO).length - 1).toBe(1);
    expect(banco.split(SIN_AMORTIGUAR).length - 1).toBe(1);
    expect(deAntes).not.toContain(SIN_EL_MORRO);
    expect(deAntes).not.toContain(SIN_AMORTIGUAR);
  });

  it("lo que tarda cada morro: el JAZ 90 de su clase, lo del 787; el de la ficha, la mitad", () => {
    const jaz90 = aircraftById("jaz-90");
    const ficha = tarda(jaz90);
    const clase = tarda({ ...jaz90, ...DE_SU_CLASE });
    const b787 = tarda(aircraftById("jaz-110"));
    const b747 = tarda(aircraftById("jaz-120"));
    // Medido: 0,89, y el de su clase a 0,98 del 787; el 747, 3,17 s.
    expect(ficha).toBeGreaterThan(0.8);
    expect(ficha).toBeLessThan(1);
    expect(clase / b787).toBeGreaterThan(0.9);
    expect(clase / b787).toBeLessThan(1.1);
    expect(b747).toBeGreaterThan(2.5);
    // Y sin lo que hace falta, cero: la carga se queda con el tamaño.
    expect(loQueTardaElMorro({ autoridad: 0, amortigua: 1, porAngulo: 1.5 })).toBe(0);
  });

  it("al 787, con el que se afinó el doble del tamaño, le da lo mismo que le daba su tamaño", () => {
    const a = aircraftById("jaz-110");
    const p = { porAngulo: 2, envergadura: a.wingSpan, acelera: 1, carga: 0.9 };
    const conElMorro = porLoQueAceleraElReactor({ ...p, tardaElMorro: tarda(a) });
    const conElTamano = porLoQueAceleraElReactor(p);
    expect(conElMorro / conElTamano).toBeGreaterThan(0.95);
    expect(conElMorro / conElTamano).toBeLessThan(1.05);
  });

  it("el JAZ 90 con las inercias de su clase deja de tocar duro en un tercio de las finales", () => {
    const FINALES = 100;
    const p = (texto) => ({
      avion: "jaz-90",
      ficha: DE_SU_CLASE,
      recogida: laRecogidaDelBanco(texto),
      mano: laManoDelBanco(texto, "jaz-90"),
    });
    // Las dos en el aire de la de antes: lo que cambia es la recogida, no el reparto (H121).
    const aire = elAireDe(p(deAntes), FINALES);
    const antes = vuela(deAntes, "jaz-90", DE_SU_CLASE, FINALES, aire);
    const ahora = vuela(banco, "jaz-90", DE_SU_CLASE, FINALES, aire);
    // Medido, cien finales en Los Rodeos con el mismo aire: 48 duras con la de antes y 6 con la de ahora.
    expect(antes.duras, "la prueba ve el fallo").toBeGreaterThanOrEqual(30);
    expect(ahora.duras, `${antes.duras} → ${ahora.duras}`).toBeLessThanOrEqual(antes.duras * 0.3);
    expect(ahora.largas).toBeLessThanOrEqual(antes.largas + 2);
  });

  it("y al 787 y al 747 no los deja peor, con el mismo aire; al 747, mejor", () => {
    const CAMPOS = {
      "Los Rodeos": {},
      "Gran Canaria": { campo: { cabecera: 24, otraPunta: 11.6, largo: 3100, grados: 23 }, vientoDesde: 2, viento: 20 },
    };
    const FINALES = 100;
    const del747 = { antes: { duras: 0, largas: 0 }, ahora: { duras: 0, largas: 0 } };
    for (const avion of ["jaz-110", "jaz-120"])
      for (const [donde, campo] of Object.entries(CAMPOS)) {
        const p = (texto) => ({ ...campo, avion, recogida: laRecogidaDelBanco(texto), mano: laManoDelBanco(texto, avion) });
        const aire = elAireDe(p(deAntes), FINALES);
        const antes = mesa({ ...p(deAntes), enElAire: aire }, FINALES);
        const ahora = mesa({ ...p(banco), enElAire: aire }, FINALES);
        /*
         * El margen, el de la resta en bloques de cien de la mesa de H129 con
         * cuatrocientas finales, dos desviaciones: en el 787, una dura, dos largas
         * y 0,15 m/s en la peor; en el 747, 0,7 m/s en la peor. Medido en estas
         * cien, Los Rodeos y Gran Canaria: el 787, duras 1 → 0 y 3 → 2, largas
         * 8 → 7 y 4 → 3; el 747, duras 6 → 4 y 7 → 3, largas 10 → 1 y 4 → 1, y
         * la peor de Gran Canaria, de 2,66 a 2,76.
         */
        const cual = `${avion} en ${donde}: duras ${antes.duras} → ${ahora.duras}, largas ${antes.largas} → ${ahora.largas}`;
        expect(ahora.duras, cual).toBeLessThanOrEqual(antes.duras + 1);
        expect(ahora.largas, cual).toBeLessThanOrEqual(antes.largas + 2);
        expect(ahora.laMasDura, cual).toBeLessThanOrEqual(antes.laMasDura + (avion === "jaz-120" ? 0.7 : 0.15));
        if (avion === "jaz-120")
          for (const k of ["duras", "largas"]) {
            del747.antes[k] += antes[k];
            del747.ahora[k] += ahora[k];
          }
      }
    // Y el 747, el morro que más tarda de la flota: menos duras, y las largas a la mitad o menos.
    expect(del747.ahora.duras).toBeLessThan(del747.antes.duras);
    expect(del747.ahora.largas).toBeLessThanOrEqual(del747.antes.largas / 2);
  });
});

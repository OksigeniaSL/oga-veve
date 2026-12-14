/**
 * Que las rutas de salida de un campo vecino, buscadas antes de llegar, den el
 * mismo puesto y la misma raya que buscadas al llegar (ADR 0028, enmienda H266).
 *
 * Al saltar de El Hierro a encima de La Gomera, el plan se muda y el señalero se
 * coloca en el puesto de salida de allí, que se elegía en ese mismo fotograma:
 * de 22 a 28 ms con la CPU ×4. Ahora las rutas se buscan antes, en un rato libre,
 * con un plan gemelo (`PlanDeVuelo.prepararLaSalidaEn`), y al llegar solo se
 * cuenta lo que depende del día. Aquí se compara, campo a campo y avión a avión,
 * un plan que se muda con ellas preparadas contra uno que se muda sin ellas.
 */

import { describe, expect, it } from "vitest";
import gcgm from "../../data/aerodromes/gcgm.aero.json";
import gcla from "../../data/aerodromes/gcla.aero.json";
import gchi from "../../data/aerodromes/gchi.aero.json";
import gcts from "../../data/aerodromes/gcts.aero.json";
import { PlanDeVuelo } from "./plan-de-vuelo";
import { desplazarAerodromo } from "./aerodromo-desplazado";
import { ARAI, ARASUNU, PYKASU, type AircraftConfig } from "../flight/aircraft";
import { DIA_DE_TABLAS, type DiaDeDespegue } from "../flight/carrera";
import type { Aerodrome } from "./aerodrome";
import { conPlataformasCosidas } from "./plataformas-cosidas";

/** La pista de un aeródromo, en coordenadas de mundo, por una cabecera o por la otra. */
function pistaDe(
  aero: Aerodrome,
  alReves = false,
): { x: number; z: number; heading: number; width: number; length: number } {
  const r = aero.runways[0]!;
  const a = r.centerline[alReves ? r.centerline.length - 1 : 0]!;
  const b = r.centerline[alReves ? 0 : r.centerline.length - 1]!;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return {
    x: (a[0] + b[0]) / 2,
    z: -(a[1] + b[1]) / 2,
    heading: (Math.atan2(dx, dy) * 180) / Math.PI,
    width: r.widthM ?? 45,
    length: Math.hypot(dx, dy),
  };
}

const plano = (): number => 0;
const CASA = gchi as unknown as Aerodrome;
const VECINOS: readonly [string, Aerodrome][] = [
  ["La Gomera", desplazarAerodromo(gcgm as unknown as Aerodrome, 31_000, 18_000)],
  ["La Palma", desplazarAerodromo(gcla as unknown as Aerodrome, -20_000, -90_000)],
  ["Tenerife Sur", desplazarAerodromo(conPlataformasCosidas(gcts as unknown as Aerodrome), 60_000, 10_000)],
];
const AVIONES: readonly [AircraftConfig, boolean][] = [
  [PYKASU, false],
  [ARASUNU, false],
  [ARAI, true],
];

/** Un plan en casa, como lo monta el juego, con el día y la hora que se le den. */
function enCasa(avion: AircraftConfig, deContacto: boolean, dia: () => DiaDeDespegue): PlanDeVuelo {
  const plan = new PlanDeVuelo(CASA, pistaDe(CASA), plano, avion);
  plan.deContacto = deContacto;
  plan.diaDeDespegue = dia;
  plan.alturaDelSol = () => 40;
  return plan;
}

/** Lo que sale del plan al llegar: el puesto, la raya hasta la espera y los pares que miró. */
function alLlegar(plan: PlanDeVuelo, aero: Aerodrome, pista: ReturnType<typeof pistaDe>) {
  plan.mudarseA(aero, pista);
  const puesto = plan.arranque();
  const vistos = plan.paresVistos;
  plan.reiniciar();
  return { puesto, vistos, raya: plan.rutaVisible() };
}

describe("las rutas de salida del vecino, buscadas antes de llegar", () => {
  for (const [nombre, aero] of VECINOS)
    for (const [avion, deContacto] of AVIONES)
      it(`dan lo mismo que al llegar: ${nombre} con el ${avion.id}${deContacto ? ", de pasarela" : ""}`, () => {
        const dia = () => DIA_DE_TABLAS;
        const preparado = enCasa(avion, deContacto, dia);
        preparado.prepararLaSalidaEn(aero, pistaDe(aero));
        const conEllas = alLlegar(preparado, aero, pistaDe(aero));
        expect(preparado.salidasPreparadasUsadas).toBe(1);

        const sinPreparar = enCasa(avion, deContacto, dia);
        const sinEllas = alLlegar(sinPreparar, aero, pistaDe(aero));
        expect(sinPreparar.salidasPreparadasUsadas).toBe(0);

        expect(conEllas.puesto).not.toBeNull();
        expect(conEllas.puesto).toEqual(sinEllas.puesto);
        expect(conEllas.vistos).toEqual(sinEllas.vistos);
        expect(conEllas.raya).toEqual(sinEllas.raya);
      });

  it("y lo que depende del día se cuenta al llegar, con el día de entonces", () => {
    /*
     * Lo que se remonta y las vueltas de la entrada dependen de la pista que
     * hace falta hoy, y eso cambia con lo que pesa el avión, que quema
     * combustible por el camino. Se prepara con un día y se llega con otro: las
     * rutas preparadas valen, y el par sale como el de quien llega sin ellas
     * con el día de la llegada.
     */
    const [, aero] = VECINOS[0]!;
    let dia: DiaDeDespegue = { ...DIA_DE_TABLAS, vientoDeFrente: 8 };
    const preparado = enCasa(ARASUNU, false, () => dia);
    preparado.prepararLaSalidaEn(aero, pistaDe(aero));
    dia = { ...DIA_DE_TABLAS, vientoDeFrente: -5, densidad: 1.0 };
    const conEllas = alLlegar(preparado, aero, pistaDe(aero));
    expect(preparado.salidasPreparadasUsadas).toBe(1);
    const sinEllas = alLlegar(enCasa(ARASUNU, false, () => dia), aero, pistaDe(aero));
    expect(conEllas.vistos).toEqual(sinEllas.vistos);
    expect(conEllas.raya).toEqual(sinEllas.raya);
  });

  it("si al llegar la pista en uso es otra, se buscan entonces, como antes", () => {
    const [, aero] = VECINOS[0]!;
    const preparado = enCasa(PYKASU, false, () => DIA_DE_TABLAS);
    preparado.prepararLaSalidaEn(aero, pistaDe(aero));
    const conEllas = alLlegar(preparado, aero, pistaDe(aero, true));
    expect(preparado.salidasPreparadasUsadas).toBe(0);
    const sinEllas = alLlegar(enCasa(PYKASU, false, () => DIA_DE_TABLAS), aero, pistaDe(aero, true));
    expect(conEllas.raya).toEqual(sinEllas.raya);
  });

  it("y si al llegar se sale empujado y al prepararlas no, también", () => {
    const [, aero] = VECINOS[2]!;
    const preparado = enCasa(ARAI, false, () => DIA_DE_TABLAS);
    preparado.prepararLaSalidaEn(aero, pistaDe(aero));
    preparado.deContacto = true;
    alLlegar(preparado, aero, pistaDe(aero));
    expect(preparado.salidasPreparadasUsadas).toBe(0);
  });
});

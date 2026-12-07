/**
 * El punto de inicio de la aproximación que hace dar la vuelta: cuándo lo es.
 * Ver `flight/inicio-de-la-aproximacion.ts`.
 */

import { describe, expect, it } from "vitest";
import fuenteDelJuego from "../game.ts?raw";
import { daLaVueltaEnElInicio } from "./inicio-de-la-aproximacion";
import type { Papel } from "./ruta";
import { CANARIAS } from "../world/procedimientos-canarias";
import { scenarioById } from "../world/scenarios";

const GRADO = Math.PI / 180;
const R = 6371008;
const campo = scenarioById("fuerteventura")!.aerodrome!.origin;
const local = (lat: number, lon: number) => ({
  x: (lon - campo.lon) * GRADO * R * Math.cos(campo.lat * GRADO),
  z: -(lat - campo.lat) * GRADO * R,
});
/** La RNP de la 01 de Fuerteventura, del AIP: SOTAD (IAF), DEMEX, LIRBU (IF), FV07S (FAF). */
const RNP01 = CANARIAS.GCFV!.aproximaciones["01"]!.ramas[0]!.map((f) => ({
  ...local(f.lat, f.lon),
  papel: f.papel,
}));
const sotad = RNP01[0]!;

describe("el inicio de la aproximación que hace dar la vuelta (H197)", () => {
  it("la carta lo marca: SOTAD es el IAF de la 01 de Fuerteventura", () => {
    expect(sotad.papel).toBe("iaf");
  });

  it("llegando desde el norte, como desde Lanzarote, en SOTAD se da la vuelta", () => {
    const delNorte = { x: sotad.x, z: sotad.z - 30_000, papel: "ruta" as Papel };
    expect(daLaVueltaEnElInicio([delNorte, ...RNP01], 1)).toBe(true);
  });

  it("llegando de frente, desde el sur, no: no hay nada raro que contar", () => {
    const delSur = { x: sotad.x, z: sotad.z + 30_000, papel: "ruta" as Papel };
    expect(daLaVueltaEnElInicio([delSur, ...RNP01], 1)).toBe(false);
  });

  it("y solo en el punto de inicio: en los demás puntos de la carta, no", () => {
    const delNorte = { x: sotad.x, z: sotad.z - 30_000, papel: "ruta" as Papel };
    const ruta = [delNorte, ...RNP01];
    for (let i = 2; i < ruta.length; i++) expect(daLaVueltaEnElInicio(ruta, i)).toBe(false);
  });

  it("el juego lo cuenta con la voz de la instructora, una vez por sesión y solo si sonó", () => {
    expect(fuenteDelJuego).toMatch(/decirLoGrabado\("vuelo\.inicioDeLaAproximacion"\)/);
    expect(fuenteDelJuego).toMatch(/if \(dicha\) this\.inicioDeLaAproximacionContado = true;/);
    // Nada lo rearma al cambiar de plan: no se repite en cada vuelo.
    expect(fuenteDelJuego.match(/inicioDeLaAproximacionContado = false/g) ?? []).toHaveLength(1);
  });
});

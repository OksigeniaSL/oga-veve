import { describe, expect, it } from "vitest";
import {
  CELDA,
  SEPARACION_DE_CALLES,
  Termicas,
  inestabilidadDeLaCapa,
  ordenEnCalles,
  type Termica,
} from "./termicas";
import { calorDelSuelo } from "./turbulencia";

/**
 * Las calles de nubes: con viento y una capa poco inestable, las térmicas en
 * filas a lo largo del viento, separadas tres veces la capa, y el aire que
 * baja entre fila y fila. Ver `ordenEnCalles` en `termicas.ts`.
 */

const KT = 0.514444;
const LLANO = { esAgua: () => false, suelo: () => 0 };

/**
 * **El día de las fuentes**: una tarde de 27 °C a las cuatro con nubes
 * dispersas (el `calorDelSuelo` del juego), con la capa a 900 m y `w*` de
 * 1,4 m/s, y veinte nudos: `−zi/L` sale 3, por debajo del 4,5 de Deardorff,
 * y el viento pasa de los 5,5 m/s de Weckwerth y otros. Calles enteras.
 */
const CALOR = calorDelSuelo(16, 27, 0.4, false);
const VEINTE = 20 * KT;
/** El viento sopla hacia el 060 del mundo: ni a lo largo de la rejilla ni de través. */
const RUMBO = (60 * Math.PI) / 180;
const VX = Math.sin(RUMBO) * VEINTE;
const VZ = -Math.cos(RUMBO) * VEINTE;

function todas(t: Termicas, lado: number): Termica[] {
  const n = Math.ceil(lado / CELDA);
  const out: Termica[] = [];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) out.push(...t.casilla(i, j));
  return out;
}

/**
 * **Cuánto se parece el reparto a un seno de periodo `p`** en la dirección
 * `(dx, dz)`: la media de `cos(2π·b/p)`, con `b` desde `desde`. Con la
 * densidad `1 + cos` sale ½; sueltas, nada.
 */
function seno(ts: readonly Termica[], dx: number, dz: number, p: number, desde = 0): number {
  let s = 0;
  for (const t of ts) s += Math.cos((2 * Math.PI * (t.x * dx + t.z * dz - desde)) / p);
  return s / ts.length;
}

describe("las calles de nubes", () => {
  it("con el viento y la capa de las fuentes, en filas a lo largo del viento y a tres veces la capa", () => {
    const t = new Termicas(CALOR, LLANO, 7);
    t.ponerViento(VX, VZ);
    expect(inestabilidadDeLaCapa(t.wEstrella, t.capa, VEINTE)).toBeLessThan(4.5);
    expect(t.calles).toBe(1);
    const { separacion, travesX, travesZ, filaEn } = t.filas;
    expect(separacion).toBeCloseTo(SEPARACION_DE_CALLES * t.capa, 6);
    // De través, a lo largo de la separación: perpendicular al viento.
    expect(travesX * VX + travesZ * VZ).toBeCloseTo(0, 9);
    const ts = todas(t, 40000);
    // La densidad va como 1 + cos de través: la media del coseno, ½.
    expect(seno(ts, travesX, travesZ, separacion, filaEn)).toBeGreaterThan(0.45);
    // Con otra separación, nada: las filas van a la de la fuente.
    expect(Math.abs(seno(ts, travesX, travesZ, 0.7 * separacion, filaEn))).toBeLessThan(0.05);
    expect(Math.abs(seno(ts, travesX, travesZ, 1.5 * separacion, filaEn))).toBeLessThan(0.05);
    // Y a lo largo del viento, sin orden: es una calle, no una fila de puntos.
    const ux = VX / VEINTE;
    const uz = VZ / VEINTE;
    for (let fase = 0; fase < separacion; fase += separacion / 4)
      expect(Math.abs(seno(ts, ux, uz, separacion, fase))).toBeLessThan(0.05);
    // Las mismas que dice Lenschow: de media, una por casilla.
    const n = 2 * Math.ceil(40000 / CELDA) + 1;
    expect(ts.length / (n * n)).toBeGreaterThan(0.97);
    expect(ts.length / (n * n)).toBeLessThan(1.03);
  });

  it("sin viento, o con menos de tres metros por segundo, lo de antes, en su sitio de antes", () => {
    // Los sitios que daba el código de antes de las calles, con la semilla 7.
    const antes: readonly (readonly number[])[] = [
      [0, 0, 161.78988681007445, 310.0799550654784, 0.7561553213745356, 1.0028527644462883, 0.21433187229558825],
      [3, -2, 2552.740060648719, -971.3629829008522, 0.8435034283902496, 0.8435979167930783, 0.5388391285669059],
      [-5, 7, -3263.404389363458, 5224.466309444539, 0.957727020792663, 0.9756226283498108, 0.49187894095666707],
      [12, 4, 8152.33346550374, 2744.4598495252194, 1.2051376117859034, 0.949575972929597, 0.04769829171709716],
    ];
    for (const viento of [null, [0, 0], [2.9, 0], [0, -2.9]] as const) {
      const t = new Termicas(1, LLANO, 7);
      if (viento) t.ponerViento(viento[0], viento[1]);
      expect(t.calles).toBe(0);
      for (const [i, j, x, z, fuerza, anchura, fase] of antes) {
        const aqui = t.casilla(i!, j!);
        expect(aqui.length).toBe(1);
        expect(aqui[0]!.x).toBe(x);
        expect(aqui[0]!.z).toBe(z);
        expect(aqui[0]!.fuerza).toBe(fuerza);
        expect(aqui[0]!.anchura).toBe(anchura);
        expect(aqui[0]!.fase).toBe(fase);
      }
    }
    // Y con mucho viento pero la capa muy inestable (la tarde de verano con diez nudos), tampoco.
    const verano = new Termicas(1, LLANO, 7);
    verano.ponerViento(10 * KT, 0);
    expect(inestabilidadDeLaCapa(verano.wEstrella, verano.capa, 10 * KT)).toBeGreaterThan(25);
    expect(verano.calles).toBe(0);
  });

  it("entre fila y fila el aire baja, más que sin calles, y la masa se conserva", () => {
    const calles = new Termicas(CALOR, LLANO, 7);
    calles.ponerViento(VX, VZ);
    expect(calles.calles).toBe(1);
    // El mismo día con el viento justo por debajo de lo que ordena: sueltas.
    const sueltas = new Termicas(CALOR, LLANO, 7);
    sueltas.ponerViento((VX * 2.9) / VEINTE, (VZ * 2.9) / VEINTE);
    expect(sueltas.calles).toBe(0);
    const { separacion, travesX, travesZ, filaEn } = calles.filas;
    const ux = VX / VEINTE;
    const uz = VZ / VEINTE;
    const alto = 0.3 * calles.capa;
    /** La vertical en una franja a favor del viento de `ancho` de través, centrada a `b`: nueve líneas de 80 km. */
    const franja = (t: Termicas, b: number, ancho: number): number[] => {
      const out: number[] = [];
      for (let l = 0; l < 9; l++) {
        const bl = b + ancho * (l / 8 - 0.5);
        for (let k = 0; k < 1500; k++) {
          const a = -40000 + (80000 * k) / 1500;
          out.push(t.vertical(travesX * bl + ux * a, travesZ * bl + uz * a, alto));
        }
      }
      return out;
    };
    const media = (v: number[]): number => v.reduce((s, w) => s + w, 0) / v.length;
    const mediana = (v: number[]): number => [...v].sort((p, q) => p - q)[Math.floor(v.length / 2)]!;
    // Lo que baja el aire lejos de las térmicas sin calles: la mediana, que es el aire de alrededor de Allen.
    const bajaSuelta = mediana(franja(sueltas, filaEn, separacion));
    expect(bajaSuelta).toBeLessThan(0);
    // A media calle, baja más («sink between streets may be stronger than typically found away from cumulus»).
    const enMedio = franja(calles, filaEn + separacion / 2, separacion / 4);
    expect(media(enMedio)).toBeLessThan(0);
    expect(mediana(enMedio)).toBeLessThan(1.5 * bajaSuelta);
    // Encima de la fila, de media sube.
    expect(media(franja(calles, filaEn, separacion / 4))).toBeGreaterThan(-bajaSuelta);
    // De través, la media de una separación entera: lo que sube es lo que baja, como sin calles.
    const conCalles = media(franja(calles, filaEn + separacion / 2, separacion));
    const sinCalles = media(franja(sueltas, filaEn + separacion / 2, separacion));
    expect(Math.abs(conCalles - sinCalles)).toBeLessThan(0.2 * Math.abs(bajaSuelta));
  });

  it("la misma hora del mismo vuelo da las mismas filas", () => {
    const una = new Termicas(CALOR, LLANO, 11);
    una.ponerViento(VX, VZ);
    una.ponerReloj(15 * 3600);
    // La otra se mira en otro orden, y se le pone el viento dos veces.
    const otra = new Termicas(CALOR, LLANO, 11);
    otra.ponerViento(VX, VZ);
    for (let i = 20; i >= -20; i--) for (let j = -20; j <= 20; j++) otra.casilla(j, i);
    otra.ponerViento(VX, VZ);
    otra.ponerReloj(15 * 3600);
    expect(una.calles).toBe(1);
    expect(otra.filas).toEqual(una.filas);
    for (let i = -20; i <= 20; i++)
      for (let j = -20; j <= 20; j++) expect(otra.casilla(i, j)).toEqual(una.casilla(i, j));
    for (let k = 0; k < 50; k++) {
      const x = -9000 + 371 * k;
      const z = 5000 - 223 * k;
      expect(otra.vertical(x, z, 300)).toBe(una.vertical(x, z, 300));
    }
  });

  it("de sueltas a calles sin saltos: un nudo más mueve poco el orden", () => {
    for (const calor of [0.36, 0.6, 1]) {
      const t = new Termicas(calor, LLANO, 7);
      let antes = 0;
      for (let kt = 0; kt <= 40; kt += 0.25) {
        const u = kt * KT;
        const o = ordenEnCalles(u, inestabilidadDeLaCapa(t.wEstrella, t.capa, u));
        expect(o).toBeGreaterThanOrEqual(0);
        expect(o).toBeLessThanOrEqual(1);
        // Un cuarto de nudo, como mucho una vigésima: un nudo, una quinta parte.
        expect(Math.abs(o - antes)).toBeLessThan(0.05);
        antes = o;
      }
    }
    // Y con un nudo de más cambian pocas térmicas de sitio.
    const a = new Termicas(CALOR, LLANO, 7);
    a.ponerViento((VX * 12) / 20, (VZ * 12) / 20);
    const b = new Termicas(CALOR, LLANO, 7);
    b.ponerViento((VX * 13) / 20, (VZ * 13) / 20);
    expect(b.calles - a.calles).toBeLessThan(0.25);
    const sitios = (t: Termicas): Set<string> => new Set(todas(t, 20000).map((c) => `${c.x}:${c.z}`));
    const sa = sitios(a);
    const sb = sitios(b);
    let iguales = 0;
    for (const s of sa) if (sb.has(s)) iguales++;
    expect(iguales / Math.max(sa.size, sb.size)).toBeGreaterThan(0.8);
  });
});

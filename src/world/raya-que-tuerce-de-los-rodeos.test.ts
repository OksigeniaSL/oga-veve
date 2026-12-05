/**
 * **El 11 y el 23 de Los Rodeos, de espaldas hasta el eje de la R** (ADR 0025, enmienda H169). Del 11 se salía por la
 * prolongación de los últimos quince metros de su raya, que tuerce bajo el avión: por la 12 el empuje no encontraba la
 * ruta y el avión se quedaba girando en la plataforma, y por la 30 la cruzaba en diagonal 235 m. Ahora el tractor, y el
 * power-back, siguen la raya pintada, curva incluida (`tuerceBajoElAvion`, `porSuRayaQueTuerce` en el plan). Y del 23 por
 * la 12 el JAZ 50 y el JAZ 60 elegían el Z1, al que de espaldas no se llega, y salían hacia delante por la plataforma: de
 * un «R» se sale en retroceso hasta la calle (AD 2-GCXO PDC 1.3, (1), y casilla 20.1.2 D), y ya no se les ofrece otra.
 */
import { describe, expect, it } from "vitest";
import { AIRCRAFT } from "../flight/aircraft";
import { PlanDeVuelo } from "./plan-de-vuelo";
import { edificiosDePasarela, empujeDesdeElPuesto, entradaDelPuesto, sacaBienPorSuRaya, tuerceBajoElAvion, type PuntoXZ } from "./remolque";
import { pavimentoDibujado, type Ruta } from "./rodaje";
import { conLaRuedaEn, morroDe, ruedaDeMorroEn } from "./rueda-de-morro";
import { empujaSobrePavimento } from "./ruedas-en-el-empuje";
import { conSuAerodromo, SCENARIOS } from "./scenarios";

const campos = await Promise.all(SCENARIOS.map((e) => conSuAerodromo(e)));
const campo = campos.find((c) => c.aerodrome?.id === "GCXO")!;
const aero = campo.aerodrome!;
const [doce, treinta] = [campo.runway.heading, (campo.runway.heading + 180) % 360] as const;
const avion = (id: string) => AIRCRAFT.find((a) => a.id === id)!;
const rutaDe = (plan: PlanDeVuelo) => (plan as unknown as { ruta: Ruta }).ruta;
const puesto = (ref: string) => aero.parkingPositions!.find((p) => p.ref === ref)!;
const pavimento = pavimentoDibujado(aero);

/** Lo que dista un punto del mundo del eje de la R (no de una raya solo pintada), m. */
const alEjeDeLaR = (p: PuntoXZ): number => {
  let d = Infinity;
  for (const t of aero.taxiways ?? []) {
    if (t.ref !== "R" || t.soloPintada) continue;
    for (let i = 1; i < t.path.length; i++) {
      const [a, b] = [t.path[i - 1]!, t.path[i]!];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const k = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (-p.z - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      d = Math.min(d, Math.hypot(a[0] + dx * k - p.x, a[1] + dy * k + p.z));
    }
  }
  return d;
};

/** Lo que dista un punto del mundo de una polilínea del mundo, m. */
const aLaLinea = (p: PuntoXZ, linea: readonly PuntoXZ[]): number => {
  let d = Infinity;
  for (let i = 1; i < linea.length; i++) {
    const [a, b] = [linea[i - 1]!, linea[i]!];
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(a.x + dx * k - p.x, a.z + dz * k - p.z));
  }
  return d;
};

/** La salida de quien juega de un puesto, con el empuje como lo hace el juego (`prepararElRemolque`). */
function salidaDe(id: string, rumbo: number, ref: string) {
  const a = avion(id);
  const plan = new PlanDeVuelo(aero, { ...campo.runway, heading: rumbo }, () => 600, a);
  // En power-back: del 11 el reactor no sale con tractor (`saleConRemolque`), y del 23 ya salía bien.
  plan.deContacto = false;
  plan.puestoPedido = ref;
  expect(plan.reiniciar(), `${id} ${ref}`).toBe(true);
  const [x, z] = plan.arranque()!;
  const entrada = entradaDelPuesto(aero, x, z);
  const raya = plan.rutaVisible().map(([px, pz]) => ({ x: px, z: pz }));
  const e = empujeDesdeElPuesto({ x, z }, edificiosDePasarela(aero), raya, entrada, a.batalla, (r) => conLaRuedaEn({ x, z }, r, morroDe(a)));
  return { e, raya, plan, entrada };
}

describe("la raya que tuerce bajo el avión", () => {
  it("la del 11, sí; las rectas o que tuercen lejos de la parada, no", () => {
    const deLa = (ref: string) => entradaDelPuesto(aero, puesto(ref).xy[0], -puesto(ref).xy[1]);
    expect(tuerceBajoElAvion(deLa("11"))).toBe(true);
    for (const ref of ["12", "13", "14", "22", "23", "24", "25", "26", "29"]) expect(tuerceBajoElAvion(deLa(ref)), ref).toBe(false);
  });
});

describe("del 11, en power-back por su raya hasta el eje de la R", () => {
  const casos = [
    ["jaz-50", doce],
    ["jaz-50", treinta],
    ["jaz-60", doce],
    ["jaz-60", treinta],
  ] as const;
  it.each(casos)("el %s por el %s", (id, rumbo) => {
    const que = `${id} ${rumbo.toFixed(0)}`;
    const { e, raya, plan, entrada } = salidaDe(id, rumbo, "11");
    expect(e?.empuje, que).toBeTruthy();
    expect(e!.porLaPintada, que).toBe(true);
    expect(sacaBienPorSuRaya(e!, raya), que).toBe(true);
    expect(empujaSobrePavimento(avion(id), e!.empuje!.poses, pavimento), que).toBe(true);
    // La ruta empieza por la raya pintada al revés: de la parada a donde empieza.
    for (const q of entrada!) expect(aLaLinea(q, raya), que).toBeLessThan(1);
    // Y el avión va por ella, curva incluida: el centro, a menos de dos metros de la raya hasta que la deja recta.
    const curva = entrada!.filter((q) => Math.hypot(q.x - entrada!.at(-1)!.x, q.z - entrada!.at(-1)!.z) < 40);
    for (const p of e!.empuje!.poses.filter((p) => aLaLinea(p, curva) < 15)) expect(aLaLinea(p, entrada!), que).toBeLessThan(2);
    // Hasta el eje de la R, y no 235 m en diagonal por la plataforma.
    const fin = e!.empuje!.poses.at(-1)!;
    expect(alEjeDeLaR(fin), que).toBeLessThan(1.5);
    expect(alEjeDeLaR(ruedaDeMorroEn(fin, fin.rumbo, morroDe(avion(id)))), que).toBeLessThan(1.5);
    expect(e!.empuje!.largo, que).toBeLessThan(200);
    expect(rutaDe(plan).letras[0], que).toBe("R");
  });
});

describe("del 23 por la 12, de espaldas hasta el eje de la R", () => {
  it.each(["jaz-50", "jaz-60"])("el %s", (id) => {
    const { e, raya, plan } = salidaDe(id, doce, "23");
    expect(e?.porLaPintada, id).toBe(true);
    expect(sacaBienPorSuRaya(e!, raya), id).toBe(true);
    expect(empujaSobrePavimento(avion(id), e!.empuje!.poses, pavimento), id).toBe(true);
    const fin = e!.empuje!.poses.at(-1)!;
    expect(alEjeDeLaR(fin), id).toBeLessThan(1.5);
    expect(rutaDe(plan).letras[0], id).toBe("R");
  });
});

/**
 * Las cuentas del sonido del helicóptero, que se pueden vigilar; el sonido hay
 * que oírlo. Ver `rotor.ts`.
 *
 * Lo que se mira sale de la ficha de cada uno y del modelo de vuelo volado de
 * verdad: el ritmo del golpe con sus palas y sus vueltas, y el golpe de la
 * estela donde la estela pasa por el disco, que no es el mismo sitio en un
 * rotor que en otro.
 */
import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { ModeloDeHelicoptero, mandosNeutros, type FichaDeHelicoptero } from "../flight/helicoptero";
import { SUPER_PUMA as F } from "../flight/super-puma";
import { UH_1H } from "../flight/uh-1h";
import { GRAVITY } from "../flight/atmosphere";
import { estelaEnCuerdas, silbidoDeLasTurbinas, sonidoDelRotor } from "./rotor";

const DT = 1 / 60;
const GRADO = Math.PI / 180;

function enElAire() {
  const h = new ModeloDeHelicoptero(F);
  h.reset({ position: new Vector3(0, 300, 0), heading: 0, rotorEnMarcha: true });
  const m = mandosNeutros();
  m.colectivo = 0.3;
  for (let t = 0; t < 2; t += DT) h.step(DT, m);
  return sonidoDelRotor(F, h.rotor(), { masa: F.masaMaxima });
}

/**
 * **Volar de verdad**: hacia delante a `adelante` m/s, bajando a `baja` m/s y
 * con el alabeo que se pida, en la estabilización de actitud. El cíclico lleva
 * la velocidad y las alas; el colectivo, lo que se baja. La altura se deja
 * quieta para que el aire no cambie. Devuelve el sonido de los últimos quince
 * segundos, ya asentado, y lo que se bajó de verdad.
 */
function volando(f: FichaDeHelicoptero, masa: number, adelante: number, baja: number, alabeo = 0) {
  const h = new ModeloDeHelicoptero(f, () => -20_000);
  h.ponerMasa(masa);
  h.ponerEstabilizacion("actitud");
  h.reset({ position: new Vector3(0, 300, 0), heading: 0, airspeed: adelante, rotorEnMarcha: true });
  const m = mandosNeutros();
  const dt = 1 / 120;
  let aprendido = 2;
  let colectivo = 0.4;
  let golpe = 0;
  let estela = 0;
  let vertical = 0;
  let n = 0;
  for (let t = 0; t < 60; t += dt) {
    const a = h.actitud();
    const delante = h.state.velocity.x * Math.sin(a.rumbo) - h.state.velocity.z * Math.cos(a.rumbo);
    const falta = adelante - delante;
    aprendido = Math.max(-20, Math.min(20, aprendido - 0.15 * falta * dt));
    const quiere = Math.max(-20, Math.min(15, aprendido - 0.8 * falta)) * GRADO;
    m.cabeceo = Math.max(-1, Math.min(1, (quiere - a.cabeceo) * 3));
    m.alabeo = Math.max(-1, Math.min(1, (alabeo * GRADO - a.alabeo) * 3));
    const sobra = -baja - h.state.velocity.y;
    colectivo = Math.max(0, Math.min(1, colectivo + sobra * dt * 0.05));
    m.colectivo = Math.max(0, Math.min(1, colectivo + 0.05 * sobra));
    h.step(dt, m);
    h.state.position.y = 300;
    if (t > 45) {
      golpe += sonidoDelRotor(f, h.rotor(), { masa }).golpe;
      estela += estelaEnCuerdas(f, h.rotor());
      vertical += h.state.velocity.y;
      n++;
    }
  }
  return { golpe: golpe / n, estela: estela / n, baja: -vertical / n, alabeo: h.actitud().alabeo / GRADO };
}

describe("cómo suena el Super Puma", () => {
  it("cuatro palas a 265 rpm: unos dieciocho golpes por segundo; y el rotor de cola, una nota grave", () => {
    const s = enElAire();
    expect(s.golpesHz).toBeCloseTo((4 * 265) / 60, 0);
    expect(s.colaHz).toBeGreaterThan(80);
    expect(s.colaHz).toBeLessThan(140);
  });

  it("al arrancar, el golpe va cogiendo ritmo con las vueltas, y las turbinas silban antes", () => {
    const h = new ModeloDeHelicoptero(F);
    h.reset({ position: new Vector3(0, 0, 0), heading: 0, rotorEnMarcha: false });
    const m = mandosNeutros();
    m.frenos = 1;
    const ritmos: number[] = [];
    const silbidos: number[] = [];
    for (let t = 0; t < 40; t += DT) {
      h.step(DT, m);
      const s = sonidoDelRotor(F, h.rotor(), { masa: F.masaMaxima });
      ritmos.push(s.golpesHz);
      silbidos.push(s.turbina);
    }
    // Las turbinas suenan antes de que el rotor se mueva.
    const primerSilbido = silbidos.findIndex((v) => v > 0.05);
    const primerGolpe = ritmos.findIndex((v) => v > 1);
    expect(primerSilbido).toBeGreaterThanOrEqual(0);
    expect(primerSilbido).toBeLessThan(primerGolpe);
    // Y el ritmo sube hasta el de las vueltas nominales.
    expect(ritmos.at(-1)!).toBeCloseTo((4 * 265) / 60, 0);
  });

  it("bajando hacia delante hasta que su estela pasa por el disco, el golpe se marca más: es como se llega a posarse", () => {
    // Con su carga en el disco, la del Super Puma pasa por él bajando unos siete metros por segundo a 28.
    const quieto = volando(F, F.masaMaxima, 28, 0);
    const bajando = volando(F, F.masaMaxima, 28, 7);
    expect(bajando.golpe).toBeGreaterThan(quieto.golpe + 0.2);
  });

  it("el ritmo, el rotor, el de cola y las turbinas suenan como antes, al bit", () => {
    // La receta de antes, con sus números, para lo que no ha cambiado: solo el golpe de la estela.
    const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
    const h = new ModeloDeHelicoptero(F);
    h.reset({ position: new Vector3(0, 0, 0), heading: 0, rotorEnMarcha: false });
    const m = mandosNeutros();
    let vistos = 0;
    for (let t = 0; t < 60; t += DT) {
      m.colectivo = t < 35 ? 0 : 0.6;
      h.step(DT, m);
      const r = h.rotor();
      const s = sonidoDelRotor(F, r, { masa: F.masaMaxima });
      const empuja = clamp(r.empuje / (F.masaMaxima * GRAVITY), 0, 1.5);
      const giro = clamp(r.vueltasPorUno, 0, 1.2);
      const potencia = clamp(r.potenciaMotores / (2 * F.motores.potencia), 0, 1.2);
      expect(s.golpesHz).toBe((4 * r.vueltas) / (2 * Math.PI));
      expect(s.rotor).toBe(clamp(giro * giro * (0.35 + 0.45 * Math.min(1, empuja)), 0, 1));
      expect(s.colaHz).toBe((F.cola.palas * ((F.cola.vueltas * r.vueltas) / F.rotor.vueltas)) / (2 * Math.PI));
      expect(s.cola).toBe(clamp(giro * giro * 0.5, 0, 1));
      expect(s.turbinaHz).toBe(900 + 1600 * clamp(r.arranque, 0, 1) + 900 * potencia);
      expect(s.turbina).toBe(clamp(0.25 * clamp(r.arranque, 0, 1) + 0.35 * potencia, 0, 1));
      vistos++;
    }
    expect(vistos).toBeGreaterThan(3000);
  });
});

describe("cómo suena el UH-1H: dos palas y un T53", () => {
  const NOMINAL = 3629;

  it("dos palas a 324 rpm: 10,8 golpes por segundo, de su ficha; y el de cola, dos palas 5,123 veces más deprisa", () => {
    const h = new ModeloDeHelicoptero(UH_1H);
    h.reset({ position: new Vector3(0, 300, 0), heading: 0, rotorEnMarcha: true });
    const m = mandosNeutros();
    m.colectivo = 0.5;
    for (let t = 0; t < 2; t += DT) h.step(DT, m);
    const s = sonidoDelRotor(UH_1H, h.rotor(), { masa: NOMINAL });
    expect(s.golpesHz).toBeCloseTo(10.8, 1);
    // 2 × 324 × 5,123 / 60: unos 55 Hz, más grave que el de cinco palas del Super Puma.
    expect(s.colaHz).toBeCloseTo((2 * 324 * 5.123) / 60, 0);
    expect(s.colaHz).toBeLessThan(enElAire().colaHz);
  });

  it("el golpe crece bajando, con su estela en el disco hacia los cuatro metros por segundo, y vuelve a bajar si baja más deprisa", () => {
    const quieto = volando(UH_1H, NOMINAL, 28, 0);
    const bajando = volando(UH_1H, NOMINAL, 28, 4);
    const deprisa = volando(UH_1H, NOMINAL, 28, 8);
    // Lo que de verdad bajó: los mandos llegan.
    expect(bajando.baja).toBeCloseTo(4, 0);
    expect(bajando.estela).toBeLessThan(1);
    expect(quieto.estela).toBeGreaterThan(2);
    expect(bajando.golpe).toBeGreaterThan(quieto.golpe + 0.2);
    // Bajando el doble, la estela ya sube por el disco y pasa por encima: menos golpe.
    expect(deprisa.estela).toBeGreaterThan(2);
    expect(deprisa.golpe).toBeLessThan(bajando.golpe - 0.15);
  });

  it("el sitio del golpe sale de cada rotor: el UH-1H, con menos carga en el disco, golpea bajando menos que el Super Puma", () => {
    const uh = volando(UH_1H, NOMINAL, 28, 4);
    const puma = volando(F, F.masaMaxima, 28, 4);
    expect(uh.golpe).toBeGreaterThan(puma.golpe + 0.15);
  });

  it("en un viraje cerrado el golpe crece: el rotor empuja más que el peso", () => {
    const recto = volando(UH_1H, NOMINAL, 35, 0);
    const virando = volando(UH_1H, NOMINAL, 35, 0, 45);
    expect(virando.alabeo).toBeGreaterThan(40);
    expect(virando.golpe).toBeGreaterThan(recto.golpe + 0.1);
  });

  it("el T53 es uno: con la misma potencia por motor, silba √2 veces más bajo que los dos Makila", () => {
    const mitad = { arranque: 1, potenciaMotores: 0 };
    const uno = silbidoDeLasTurbinas(UH_1H, { ...mitad, potenciaMotores: 0.5 * UH_1H.motores.potencia });
    const dos = silbidoDeLasTurbinas(F, { ...mitad, potenciaMotores: 0.5 * 2 * F.motores.potencia });
    expect(uno.hz).toBe(dos.hz);
    expect(uno.fuerza * Math.SQRT2).toBeCloseTo(dos.fuerza, 10);
  });

  it("a toda potencia el T53 no llega a lo alto de su silbido: la transmisión deja pasar 1.100 de sus 1.400 shp", () => {
    const h = new ModeloDeHelicoptero(UH_1H, () => -20_000);
    h.ponerMasa(NOMINAL);
    h.reset({ position: new Vector3(0, 0, 0), heading: 0, rotorEnMarcha: true });
    const m = mandosNeutros();
    m.colectivo = 1;
    let mas = 0;
    for (let t = 0; t < 20; t += DT) {
      h.step(DT, m);
      h.state.position.y = 0;
      mas = Math.max(mas, sonidoDelRotor(UH_1H, h.rotor(), { masa: NOMINAL }).turbinaHz);
    }
    const tope = 900 + 1600 + 900 * (1100 / 1400);
    expect(mas).toBeGreaterThan(tope - 30);
    expect(mas).toBeLessThanOrEqual(tope + 1e-6);
  });
});

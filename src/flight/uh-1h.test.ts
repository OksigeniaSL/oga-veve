/**
 * **El UH-1H, volado sin pantalla y comparado con Bell.** Lo que pide el issue
 * #199 para la ficha: que vuele como un UH-1H, y no solo que tenga sus medidas.
 * La vara de medir es el C81 del fabricante, tal como lo recoge el CR-3144 de la
 * NASA (Heffley y otros, 1979): el colectivo y la actitud en vuelo nivelado, lo
 * que sube a toda potencia, lo que baja en autorrotación y las derivadas de
 * estabilidad, en sus puntos de vuelo. Cada cifra lleva su caso y su página.
 * Ver `uh-1h.ts` y la enmienda H286 del ADR 0026.
 *
 * Dos cosas se ajustaron con esto mismo, y se dice cuál: la resistencia de la
 * pala, con la autorrotación del caso 134, y el número de Lock, con el
 * amortiguamiento en cabeceo del caso 122. El resto se mira sin tocar nada.
 */
import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { airDensity } from "./atmosphere";
import {
  ModeloDeHelicoptero,
  mandosNeutros,
  potenciaDisponible,
  potenciaEnEstacionario,
  type FichaDeHelicoptero,
  type MandosDeHelicoptero,
} from "./helicoptero";
import { UH_1H as F } from "./uh-1h";
import { SUPER_PUMA } from "./super-puma";
import { AERONAVES } from "./aeronaves";

const GRADO = Math.PI / 180;
const NUDO = 1852 / 3600;
const RPM = (2 * Math.PI) / 60;
const HP = 745.7;
const DT = 1 / 120;
/** El peso nominal de Bell, con el que están casi todos los casos: 8.000 lb. */
const NOMINAL = 3629;

/** El paso de la raíz de la pala con este colectivo, en grados: lo que da el C81 como θMR. */
const pasoEnLaRaiz = (colectivo: number): number =>
  (F.rotor.paso.minimo + colectivo * (F.rotor.paso.maximo - F.rotor.paso.minimo)) / GRADO;

/** Lejos del suelo: el suelo, veinte kilómetros por debajo. */
const sinSuelo = (): number => -20_000;

/**
 * **La ayuda de estacionario como instrumento**, con el tope de 70 m/s que tenía
 * para todos: desde la enmienda H296 el cíclico a tope pide el crucero de la
 * ficha, 110 kt, y el C81 se vuela hasta 130, por encima hasta de su VNE. Las
 * velocidades de la ficha no entran en la física, solo en lo que pide la ayuda.
 */
const INSTRUMENTO: FichaDeHelicoptero = { ...F, velocidades: { ...F.velocidades, crucero: 70, vne: 100 } };

/**
 * **Volar a una velocidad y quedarse a una altura**, con la estabilización de
 * estacionario del propio modelo: el cíclico pide la velocidad y el colectivo a
 * media palanca sostiene la altura. Es la que vuela el juego.
 */
function nivelado(nudos: number, masa = NOMINAL) {
  const h = new ModeloDeHelicoptero(INSTRUMENTO, sinSuelo);
  h.ponerMasa(masa);
  h.ponerEstabilizacion("estacionario");
  h.reset({ position: new Vector3(0, 0, 0), heading: 0, airspeed: nudos * NUDO, rotorEnMarcha: true });
  const m = mandosNeutros();
  m.colectivo = 0.5;
  m.cabeceo = (-nudos * NUDO) / 70;
  let potencia = 0;
  let cabeceo = 0;
  let colectivo = 0;
  let alabeo = 0;
  let n = 0;
  for (let t = 0; t < 90; t += DT) {
    h.step(DT, m);
    // A la altura del caso: el aire del nivel del mar.
    h.state.position.y = 0;
    if (t > 70) {
      potencia += h.rotor().potenciaMotores;
      cabeceo += h.actitud().cabeceo;
      alabeo += h.actitud().alabeo;
      colectivo += h.mandosAhora().colectivo;
      n++;
    }
  }
  return {
    h,
    potencia: potencia / n,
    cabeceo: cabeceo / n / GRADO,
    alabeo: alabeo / n / GRADO,
    paso: pasoEnLaRaiz(colectivo / n),
  };
}

/**
 * **Un piloto de prueba en la de actitud**: el cíclico lleva la velocidad hacia
 * delante sobre el suelo y deja las alas a nivel. El colectivo lo lleva cada
 * prueba a lo que mira: la potencia o las vueltas.
 */
function aMano(masa: number, altura: number, adelante: number) {
  const h = new ModeloDeHelicoptero(F, sinSuelo);
  h.ponerMasa(masa);
  h.ponerEstabilizacion("actitud");
  h.reset({ position: new Vector3(0, altura, 0), heading: 0, airspeed: adelante, rotorEnMarcha: true });
  const m: MandosDeHelicoptero = mandosNeutros();
  m.tren = 0;
  let aprendido = 2;
  const ciclico = (): void => {
    const r = h.actitud().rumbo;
    const falta = adelante - (h.state.velocity.x * Math.sin(r) - h.state.velocity.z * Math.cos(r));
    aprendido = Math.max(-20, Math.min(20, aprendido - 0.15 * falta * DT));
    const quiere = Math.max(-20, Math.min(15, aprendido - 0.8 * falta)) * GRADO;
    const a = h.actitud();
    m.cabeceo = Math.max(-1, Math.min(1, (quiere - a.cabeceo) * 3));
    m.alabeo = Math.max(-1, Math.min(1, -a.alabeo * 3));
  };
  return { h, m, ciclico };
}

/**
 * **Subir a toda potencia**: el colectivo arriba hasta que los motores dan lo que
 * deja la transmisión, sin dejar caer las vueltas, a la velocidad hacia delante
 * del caso. La altura se deja quieta para que el aire sea el del caso.
 */
function subidaATope(masa: number, altura: number, adelante: number): { sube: number; paso: number } {
  const { h, m, ciclico } = aMano(masa, altura, adelante);
  const tope = potenciaDisponible(F, airDensity(altura));
  let integral = 0;
  let sube = 0;
  let colectivo = 0;
  let n = 0;
  for (let t = 0; t < 70; t += DT) {
    const r = h.rotor();
    const falta = (0.995 * tope - r.potenciaMotores) / tope - 3 * Math.max(0, 0.995 - r.vueltasPorUno);
    integral = Math.max(-0.6, Math.min(0.4, integral + falta * DT * 0.15));
    m.colectivo = Math.max(0, Math.min(1, 0.6 + integral + 0.05 * falta));
    ciclico();
    h.step(DT, m);
    h.state.position.y = altura;
    if (t > 50) {
      sube += h.state.velocity.y;
      colectivo += h.mandosAhora().colectivo;
      n++;
    }
  }
  return { sube: sube / n, paso: pasoEnLaRaiz(colectivo / n) };
}

/** **Autorrotación**: sin motor, el colectivo sostiene las vueltas nominales y el cíclico la velocidad. */
function autorrotacion(masa: number, altura: number, adelante: number): { baja: number; paso: number; rpm: number } {
  const { h, m, ciclico } = aMano(masa, altura, adelante);
  m.motores = false;
  let integral = 0;
  let baja = 0;
  let colectivo = 0;
  let n = 0;
  for (let t = 0; t < 90; t += DT) {
    const falta = h.rotor().vueltasPorUno - 1;
    integral = Math.max(-0.25, Math.min(0.6, integral + falta * DT * 0.5));
    m.colectivo = Math.max(0, Math.min(1, 0.25 + integral + 0.5 * falta));
    ciclico();
    h.step(DT, m);
    h.state.position.y = altura;
    if (t > 70) {
      baja -= h.state.velocity.y;
      colectivo += h.mandosAhora().colectivo;
      n++;
    }
  }
  return { baja: baja / n, paso: pasoEnLaRaiz(colectivo / n), rpm: h.rotor().vueltas / RPM };
}

describe("la ficha del UH-1H es la de Bell y la de la NASA", () => {
  it("rotor, vueltas, peso, motor y mandos", () => {
    // CR-3144, tabla V-1, p. 214.
    expect(F.rotor.palas).toBe(2);
    expect(F.rotor.radio).toBeCloseTo(7.32, 2);
    expect(F.rotor.cuerda).toBeCloseTo(0.533, 3);
    expect(F.rotor.torsion / GRADO).toBeCloseTo(-10.9, 2);
    expect(F.rotor.inclinacionDelMastil / GRADO).toBeCloseTo(5, 2);
    expect(F.rotor.vueltas / RPM).toBeCloseTo(324, 1);
    expect(F.vueltasPermitidas).toEqual({ conMotor: [314, 324], sinMotor: [294, 339] });
    // Basculante: el buje no empuja el fuselaje.
    expect(F.rotor.rigidez).toBe(0);
    // Gira al revés que las agujas del reloj, como los de Bell.
    expect(F.rotor.sentido).toBe(-1);
    // 8,5 pies de rotor de cola y dos palas (TM-73254, p. 16), engranado 5,123 veces.
    expect(F.cola.palas).toBe(2);
    expect(F.cola.radio * 2).toBeCloseTo(8.5 * 0.3048, 2);
    expect(F.cola.vueltas * F.cola.radio).toBeCloseTo(225.5, -1);
    // 9.500 lb y las inercias del peso nominal (fig. V-3, p. 218).
    expect(F.masaMaxima).toBe(4309);
    expect(F.fuselaje.inercia).toEqual({ xx: 3966, yy: 14684, zz: 12541 });
    // Un T53-L-13 de 1.400 shp (p. 213), y lo que deja la transmisión, 1.100 (p. 115).
    expect(F.motores.cuantos).toBe(1);
    expect(F.motores.potencia / HP).toBeCloseTo(1400, 0);
    expect(F.motores.tope! / HP).toBeCloseTo(1100, 0);
    // 15° de colectivo (fig. V-2, p. 216) y 18° a −10° de paso del rotor de cola (TM, p. 16).
    expect((F.rotor.paso.maximo - F.rotor.paso.minimo) / GRADO).toBeCloseTo(15, 3);
    expect((F.cola.paso.centro + F.cola.paso.recorrido) / GRADO).toBeCloseTo(18, 3);
    expect((F.cola.paso.centro - F.cola.paso.recorrido) / GRADO).toBeCloseTo(-10, 3);
    // La barra: 0,48° por grado por segundo, con tres segundos de retraso (p. 216).
    expect(F.barra).toEqual({ ganancia: 0.48, tiempo: 3 });
    // Sin freno del rotor, y con patines.
    expect(F.frenoDelRotor).toBeUndefined();
    expect(F.ruedas.every((r) => r.patin)).toBe(true);
  });

  /*
   * **Ya se vuela**: es el JAZ 45 Chahã, en la lista de lo que se ofrece y con
   * esta ficha (enmienda H299 del ADR 0026). Hasta entonces esta prueba miraba
   * lo contrario, que no estuviera.
   */
  it("se vuela: está en la lista de lo que se ofrece, con esta ficha", () => {
    const suyo = AERONAVES.filter((a) => a.helicoptero === F);
    expect(suyo.map((a) => a.id)).toEqual([F.id]);
  });
});

/**
 * **El vuelo nivelado, del estacionario a 130 kt**, contra el C81 al peso
 * nominal y al nivel del mar (casos 122, 126, 128 y 130, p. 221 a 223). El
 * colectivo se compara en la raíz de la pala, que es como lo da Bell: con su
 * torsión de casi once grados, el de estacionario a 14,5° es poco más de seis
 * en las tres cuartas partes de la pala.
 */
describe("en vuelo nivelado, como el C81", () => {
  const casos = [
    { nudos: 0, paso: 14.51, cabeceo: 4.04 },
    { nudos: 60, paso: 12.58, cabeceo: 3.91 },
    { nudos: 100, paso: 13.42, cabeceo: 3.02 },
    { nudos: 130, paso: 15.15, cabeceo: 1.69 },
  ];
  const volados = casos.map((c) => ({ ...c, modelo: nivelado(c.nudos) }));

  it("el colectivo, a menos de un grado del de Bell, de parado a 130 kt", () => {
    for (const c of volados) expect(Math.abs(c.modelo.paso - c.paso), `${c.nudos} kt`).toBeLessThan(0.8);
    // Y la forma: baja hasta los 60 kt y vuelve a subir.
    const [parado, a60, a100, a130] = volados.map((c) => c.modelo.paso);
    expect(a60!).toBeLessThan(parado!);
    expect(a100!).toBeGreaterThan(a60!);
    expect(a130!).toBeGreaterThan(a100!);
  });

  /*
   * **La actitud**: el morro arriba en todo el recorrido, bajando con la
   * velocidad, como en el C81; pero entre uno y dos grados y medio por debajo.
   * El modelo no tiene el momento de cabeceo del fuselaje, y el estabilizador va
   * calado fijo a su ángulo de palanca al centro, cuando en el UH-1H se mueve con
   * el cíclico.
   */
  it("la actitud, con el morro arriba y bajando con la velocidad, a menos de dos grados y medio", () => {
    for (const c of volados) {
      expect(c.cabeceo - c.modelo.cabeceo, `${c.nudos} kt`).toBeGreaterThan(0);
      expect(c.cabeceo - c.modelo.cabeceo, `${c.nudos} kt`).toBeLessThan(2.5);
    }
    const baja = volados[0]!.modelo.cabeceo - volados.at(-1)!.modelo.cabeceo;
    expect(Math.abs(baja - (4.04 - 1.69))).toBeLessThan(1);
    /*
     * De lado, el C81 cuelga con el izquierdo 1,07° bajo. El modelo, casi a nivel:
     * el de cola empuja a la derecha y el disco se inclina a la izquierda para
     * pararlo, pero el de cola va dos metros por encima del centro de gravedad y lo
     * endereza. A menos de grado y medio.
     */
    expect(Math.abs(volados[0]!.modelo.alabeo - -1.07)).toBeLessThan(1.5);
  });

  /*
   * **La velocidad máxima no la pone la potencia**: a 130 kt, el último caso del
   * C81, el modelo pide unos 810 shp de los 1.100 que deja la transmisión. Ni el
   * TM-73254 ni el CR-3144 publican la velocidad máxima ni la de crucero; lo que
   * se comprueba es que llega a los 130 kt del C81 con potencia de sobra, como él.
   */
  it("a 130 kt sobra potencia, como en el C81, y el mínimo está hacia los 60 kt", () => {
    const tope = potenciaDisponible(F, airDensity(0));
    const a130 = volados.at(-1)!.modelo;
    expect(a130.h.rotor().vueltasPorUno).toBeCloseTo(1, 2);
    expect(a130.potencia).toBeLessThan(0.85 * tope);
    expect(volados[1]!.modelo.potencia).toBeLessThan(volados[0]!.modelo.potencia);
    expect(volados[1]!.modelo.potencia).toBeLessThan(volados[2]!.modelo.potencia);
  });
});

describe("el estacionario", () => {
  /**
   * **La potencia del estacionario**, que ningún informe da tal cual. La cuenta
   * sin volarlo y la volada coinciden, y al peso máximo sobra un poco de lo que
   * deja la transmisión, que es lo que hace que suba despacio en vertical a ese
   * peso, como en el C81 (abajo).
   */
  it("al peso nominal pide unos 790 shp; al máximo, unos 960 de los 1.100", () => {
    const rho = airDensity(0);
    const nominal = potenciaEnEstacionario(F, NOMINAL, rho);
    const maximo = potenciaEnEstacionario(F, F.masaMaxima, rho);
    expect(nominal / HP).toBeGreaterThan(740);
    expect(nominal / HP).toBeLessThan(840);
    expect(maximo / HP).toBeGreaterThan(900);
    expect(maximo / potenciaDisponible(F, rho)).toBeLessThan(0.92);
    const volado = nivelado(0).potencia;
    expect(Math.abs(volado / nominal - 1)).toBeLessThan(0.03);
  });

  it("la actitud y el cíclico de estacionario de la ficha son los que lo sostienen quieto al despegar", () => {
    const h = new ModeloDeHelicoptero(F);
    h.ponerEstabilizacion("estacionario");
    h.reset({ position: new Vector3(0, 0, 0), heading: 0, rotorEnMarcha: true });
    const m = mandosNeutros();
    m.frenos = 1;
    for (let t = 0; t < 5; t += DT) h.step(DT, m);
    expect(h.state.onGround).toBe(true);
    for (let t = 0; t < 120; t += DT) {
      m.colectivo = h.state.onGround && t < 6 ? 0.9 : 0.5;
      h.step(DT, m);
    }
    const a = h.actitud();
    expect(h.state.onGround).toBe(false);
    expect(h.state.groundSpeed).toBeLessThan(0.3);
    expect(Math.abs(a.cabeceo - F.actitudDeEstacionario.cabeceo)).toBeLessThan(0.7 * GRADO);
    expect(Math.abs(a.alabeo - F.actitudDeEstacionario.alabeo)).toBeLessThan(0.7 * GRADO);
    const ciclico = h.mandosAhora();
    expect(Math.abs(ciclico.cabeceo - F.ciclicoDeEstacionario.cabeceo)).toBeLessThan(0.04);
    expect(Math.abs(ciclico.alabeo - F.ciclicoDeEstacionario.alabeo)).toBeLessThan(0.04);
  });

  /**
   * **El par, al revés que en el Super Puma**: el rotor gira al revés que las
   * agujas del reloj, así que al dar potencia sin pisar el morro se va a la
   * derecha, y lo para el pedal izquierdo.
   */
  it("al dar potencia sin pisar, el morro se va a la derecha; el pedal izquierdo lo para", () => {
    const h = new ModeloDeHelicoptero(F, sinSuelo);
    h.ponerMasa(NOMINAL);
    h.ponerEstabilizacion("estacionario");
    h.reset({ position: new Vector3(0, 0, 0), heading: 0, rotorEnMarcha: true });
    const m = mandosNeutros();
    m.colectivo = 0.5;
    for (let t = 0; t < 40; t += DT) h.step(DT, m);
    const e = h.mandosAhora();
    h.ponerEstabilizacion("ninguna");
    const mas = { ...m, cabeceo: e.cabeceo, alabeo: e.alabeo, pedales: e.pedales, colectivo: e.colectivo + 0.15 };
    for (let t = 0; t < 2; t += DT) h.step(DT, mas);
    expect(h.state.yawRate).toBeGreaterThan(10 * GRADO);
    const conPie = { ...mas, pedales: -1 };
    for (let t = 0; t < 3; t += DT) h.step(DT, conPie);
    expect(h.state.yawRate).toBeLessThan(0);
  });

  /**
   * **La barra estabilizadora**: sin estabilización y con un empujón de 3 °/s en
   * cabeceo, sin barra el UH-1H se va más de diez grados en veinte segundos, como
   * cualquier helicóptero sin aumentación; con ella, la oscilación es lenta y no
   * pasa de cinco. Es por lo que Bell la puso.
   */
  it("sin estabilización, la barra frena el empujón que sin ella lo saca", () => {
    const peorTras = (ficha: FichaDeHelicoptero): number => {
      const h = new ModeloDeHelicoptero(ficha, sinSuelo);
      h.ponerEstabilizacion("estacionario");
      h.reset({ position: new Vector3(0, 0, 0), heading: 0, rotorEnMarcha: true });
      const m = mandosNeutros();
      m.colectivo = 0.5;
      for (let t = 0; t < 40; t += DT) h.step(DT, m);
      const equilibrio = h.actitud();
      const e = h.mandosAhora();
      h.ponerEstabilizacion("ninguna");
      const quieto = { ...m, colectivo: e.colectivo, cabeceo: e.cabeceo, alabeo: e.alabeo, pedales: e.pedales };
      h.state.pitchRate += 3 * GRADO;
      let peor = 0;
      for (let t = 0; t < 20; t += DT) {
        h.step(DT, quieto);
        peor = Math.max(peor, Math.abs(h.actitud().cabeceo - equilibrio.cabeceo));
      }
      return peor;
    };
    expect(peorTras({ ...F, barra: undefined })).toBeGreaterThan(10 * GRADO);
    expect(peorTras(F)).toBeLessThan(5 * GRADO);
  });
});

/**
 * **A toda potencia**, contra las subidas del C81 (casos 131 a 133, p. 224; 147
 * y 148, p. 229; 162 y 163, p. 234; 174 y 176, p. 238 y 239): con la potencia que
 * deja la transmisión, 1.100 shp; a 3.048 m, con la caída de la potencia que se
 * ajustó con el caso 148. Hacia delante sube lo que el C81, a un 15 %; en vertical
 * se queda corto, hasta un 25 % al nivel del mar y la mitad a 3.048 m.
 */
describe("a toda potencia, como el C81", () => {
  const casos = [
    // masa, altura, m/s hacia delante (su XDOT), lo que sube el C81, m/s
    { caso: 131, masa: NOMINAL, altura: 0, adelante: 0, sube: 11.06 },
    { caso: 132, masa: NOMINAL, altura: 0, adelante: 28.28, sube: 12.37 },
    { caso: 133, masa: NOMINAL, altura: 0, adelante: 50.52, sube: 9.69 },
    { caso: 147, masa: NOMINAL, altura: 3048, adelante: 0, sube: 10.12 },
    { caso: 148, masa: NOMINAL, altura: 3048, adelante: 28.88, sube: 10.88 },
    { caso: 162, masa: 2948, altura: 0, adelante: 0, sube: 18.1 },
    { caso: 163, masa: 2948, altura: 0, adelante: 26.09, sube: 16.5 },
    { caso: 174, masa: 4309, altura: 0, adelante: 0, sube: 4.0 },
    { caso: 176, masa: 4309, altura: 0, adelante: 29.7, sube: 8.4 },
  ];

  it("hacia delante sube lo que el C81, a un 15 %", () => {
    for (const c of casos.filter((c) => c.adelante > 0)) {
      const { sube } = subidaATope(c.masa, c.altura, c.adelante);
      expect(Math.abs(sube / c.sube - 1), `caso ${c.caso}: ${sube.toFixed(2)} m/s`).toBeLessThan(0.15);
    }
  });

  it("en vertical, al nivel del mar, hasta un 25 % menos que el C81", () => {
    for (const c of casos.filter((c) => c.adelante === 0 && c.altura === 0)) {
      const { sube } = subidaATope(c.masa, c.altura, c.adelante);
      expect(sube / c.sube, `caso ${c.caso}: ${sube.toFixed(2)} m/s`).toBeGreaterThan(0.75);
      expect(sube / c.sube, `caso ${c.caso}: ${sube.toFixed(2)} m/s`).toBeLessThan(1);
    }
  });

  /*
   * **Donde más se aparta**: en vertical a 3.048 m sube la mitad que el C81. Con la
   * caída de la potencia ajustada para que hacia delante suba lo mismo (caso 148),
   * al rotor del modelo le cuesta más subir en vertical con el aire fino que al de
   * Bell. Si la potencia no cayera con la altura, subiría tres cuartos, pero hacia
   * delante se pasaría.
   */
  it("en vertical a 3.048 m sube, pero la mitad que el C81", () => {
    const c = casos.find((c) => c.caso === 147)!;
    const { sube } = subidaATope(c.masa, c.altura, c.adelante);
    expect(sube / c.sube, `${sube.toFixed(2)} m/s`).toBeGreaterThan(0.4);
    expect(sube / c.sube, `${sube.toFixed(2)} m/s`).toBeLessThan(0.7);
  });

  it("con los 1.400 shp del motor, sin el tope de la transmisión, subiría de más", () => {
    const sinTope: FichaDeHelicoptero = { ...F, motores: { ...F.motores, tope: undefined } };
    const h = new ModeloDeHelicoptero(sinTope, sinSuelo);
    const sobra = (potenciaDisponible(sinTope, airDensity(0)) - potenciaDisponible(F, airDensity(0))) / (NOMINAL * 9.81);
    // Casi ocho metros por segundo más, frente a los 12,4 del caso 132.
    expect(sobra).toBeGreaterThan(6);
    expect(h.ficha.motores.tope).toBeUndefined();
  });
});

/**
 * **En autorrotación a 60 kt**, contra el C81 (casos 134, p. 225; 149, p. 230;
 * 165, p. 235; 177, p. 239). El del peso nominal es con el que se ajustó la
 * resistencia de la pala; los otros tres se miran sin tocar nada. Y el colectivo
 * que deja las vueltas en las nominales, en la raíz de la pala.
 */
describe("en autorrotación, como el C81", () => {
  const casos = [
    { caso: 134, masa: NOMINAL, altura: 0, adelante: 29.78, baja: 8.11, paso: 9.64 },
    { caso: 149, masa: NOMINAL, altura: 3048, adelante: 29.77, baja: 8.14, paso: 11.08 },
    { caso: 165, masa: 2948, altura: 0, adelante: 29.43, baja: 9.3, paso: 8.47 },
    { caso: 177, masa: 4309, altura: 0, adelante: 29.89, baja: 7.7, paso: undefined },
  ];
  it("baja lo que el C81, a un 10 %, con el colectivo a medio grado", () => {
    for (const c of casos) {
      const { baja, paso, rpm } = autorrotacion(c.masa, c.altura, c.adelante);
      expect(rpm, `caso ${c.caso}`).toBeCloseTo(324, -1);
      expect(Math.abs(baja / c.baja - 1), `caso ${c.caso}: ${baja.toFixed(2)} m/s`).toBeLessThan(0.1);
      if (c.paso !== undefined) expect(Math.abs(paso - c.paso), `caso ${c.caso}: ${paso.toFixed(2)}°`).toBeLessThan(0.6);
    }
  });

  /*
   * **Las vueltas sin motor se llevan con el colectivo.** El C81 sostiene las 324
   * a 100 kt con 7,47° (caso 135), así que el tope de abajo está por debajo; a
   * 60 kt el colectivo que las sostiene es más de dos grados mayor, y con la
   * palanca abajo del todo el rotor se embala. No es la palanca abajo y esperar.
   */
  it("con la palanca abajo del todo, el rotor se embala por encima de las 339 rpm de la ficha", () => {
    const { h, m, ciclico } = aMano(NOMINAL, 0, 29.78);
    m.motores = false;
    m.colectivo = 0;
    for (let t = 0; t < 60; t += DT) {
      ciclico();
      h.step(DT, m);
      h.state.position.y = 0;
    }
    expect(F.rotor.paso.minimo / GRADO).toBeLessThan(7.47);
    expect(h.rotor().vueltas / RPM).toBeGreaterThan(F.vueltasPermitidas!.sinMotor[1]);
  });
});

/**
 * **Las derivadas de estabilidad**, sin la barra, que es como las da el C81 (p.
 * 213), en estacionario y a 60 kt (casos 122, p. 221, y 126, p. 222). Se miden
 * como las define el informe: el helicóptero en equilibrio, cada cosa movida un
 * poco y sostenida medio segundo —lo que tarda el disco en seguirla—, y lo que
 * cambia la fuerza o el momento, por la masa o la inercia. Los mandos, por
 * centímetro de palanca: 27,2 cm el colectivo y 33 los dos del cíclico (fig. V-2,
 * p. 217), que aquí son de −1 a 1.
 */
describe("las derivadas, como el C81", () => {
  const sinBarra: FichaDeHelicoptero = { ...INSTRUMENTO, barra: undefined };
  const derivadas = (adelante: number) => {
    const enEquilibrio = () => {
      const h = new ModeloDeHelicoptero(sinBarra, sinSuelo);
      h.ponerMasa(NOMINAL);
      h.ponerEstabilizacion("estacionario");
      h.reset({ position: new Vector3(0, 0, 0), heading: 0, airspeed: adelante, rotorEnMarcha: true });
      const m = mandosNeutros();
      m.colectivo = 0.5;
      m.cabeceo = -adelante / 70;
      for (let t = 0; t < 60; t += DT) {
        h.step(DT, m);
        h.state.position.y = 0;
      }
      h.ponerEstabilizacion("ninguna");
      return { h, mandos: { ...h.mandosAhora() } };
    };
    const ejes = (h: ModeloDeHelicoptero) => {
      const q = h.state.orientation;
      return {
        x: new Vector3(0, 0, -1).applyQuaternion(q),
        y: new Vector3(1, 0, 0).applyQuaternion(q),
        z: new Vector3(0, -1, 0).applyQuaternion(q),
      };
    };
    const paso = 1 / 240;
    /** Lo que da `lee` tras medio segundo con `mueve` puesto en cada paso, y la velocidad en ejes cuerpo quieta. */
    const tras = (
      mueve: (h: ModeloDeHelicoptero, m: MandosDeHelicoptero) => void,
      lee: (h: ModeloDeHelicoptero, antes: { p: number; q: number; r: number; v: Vector3 }) => number,
    ): number => {
      const { h, mandos } = enEquilibrio();
      const e0 = ejes(h);
      const cuerpo = [h.state.velocity.dot(e0.x), h.state.velocity.dot(e0.y), h.state.velocity.dot(e0.z)] as const;
      let x = 0;
      for (let t = 0; t < 0.5; t += paso) {
        const e = ejes(h);
        h.state.velocity.copy(e.x).multiplyScalar(cuerpo[0]).addScaledVector(e.y, cuerpo[1]).addScaledVector(e.z, cuerpo[2]);
        h.state.pitchRate = 0;
        h.state.rollRate = 0;
        h.state.yawRate = 0;
        const m = { ...mandos };
        mueve(h, m);
        const antes = { p: h.state.rollRate, q: h.state.pitchRate, r: h.state.yawRate, v: h.state.velocity.clone() };
        h.step(paso, m);
        x = lee(h, antes);
      }
      return x;
    };
    const cabecea = (h: ModeloDeHelicoptero, a: { q: number }) => (h.state.pitchRate - a.q) / paso;
    const alabea = (h: ModeloDeHelicoptero, a: { p: number }) => (h.state.rollRate - a.p) / paso;
    const guina = (h: ModeloDeHelicoptero, a: { r: number }) => (h.state.yawRate - a.r) / paso;
    const sube = (h: ModeloDeHelicoptero, a: { v: Vector3 }) => h.state.velocity.clone().sub(a.v).dot(ejes(h).z) / paso;
    const centrada = (f: (signo: number) => number, d: number) => (f(1) - f(-1)) / (2 * d);
    const giro = 0.05;
    return {
      Mq: centrada((s) => tras((h) => void (h.state.pitchRate = s * giro), cabecea), giro),
      Lp: centrada((s) => tras((h) => void (h.state.rollRate = s * giro), alabea), giro),
      Nr: centrada((s) => tras((h) => void (h.state.yawRate = s * giro), guina), giro),
      Zw: centrada((s) => tras((h) => void h.state.velocity.addScaledVector(ejes(h).z, s), sube), 1),
      Zc: centrada((s) => tras((_h, m) => void (m.colectivo += s * 0.03), sube), 0.03) / 27.2,
      // El cíclico de Bell es positivo adelante; el de aquí, tirando.
      Mb: -centrada((s) => tras((_h, m) => void (m.cabeceo += s * 0.05), cabecea), 0.05) / 16.5,
      La: centrada((s) => tras((_h, m) => void (m.alabeo += s * 0.05), alabea), 0.05) / 16.5,
    };
  };
  const cerca = (modelo: number, bell: number, tanto: number, que: string): void => {
    expect(Math.abs(modelo / bell - 1), `${que}: ${modelo.toFixed(4)} frente a ${bell}`).toBeLessThan(tanto);
  };

  it("en estacionario", () => {
    const d = derivadas(0);
    // Con el que se ajustó el número de Lock.
    cerca(d.Mq, -0.19, 0.05, "Mq");
    // Sale del mismo retraso del disco con la inercia en alabeo: un tercio más que el C81.
    cerca(d.Lp, -0.572, 0.4, "Lp");
    cerca(d.Zw, -0.385, 0.2, "Zw");
    cerca(d.Zc, -1.1729, 0.25, "Zδc");
    cerca(d.Mb, -0.0666, 0.1, "Mδb");
    cerca(d.La, 0.2217, 0.15, "Lδa");
    // La de guiñada se queda en la mitad: el rotor de cola amortigua menos que el de Bell.
    // El TM-73254 tuvo que ajustar el suyo con los ensayos en vuelo para lo mismo (p. 2).
    expect(d.Nr / -0.7094).toBeGreaterThan(0.4);
    expect(d.Nr / -0.7094).toBeLessThan(0.75);
  });

  it("a 60 kt", () => {
    const d = derivadas(30.79);
    cerca(d.Mq, -0.523, 0.2, "Mq");
    cerca(d.Lp, -1.1266, 0.3, "Lp");
    cerca(d.Nr, -1.2827, 0.2, "Nr");
    cerca(d.Zw, -0.8757, 0.1, "Zw");
    cerca(d.Zc, -1.3829, 0.15, "Zδc");
    cerca(d.Mb, -0.0686, 0.15, "Mδb");
    cerca(d.La, 0.2194, 0.2, "Lδa");
  });
});

describe("los patines", () => {
  it("posado, con algo de colectivo y el cíclico adelante, no rueda: los patines no tienen freno que soltar", () => {
    const h = new ModeloDeHelicoptero(F);
    h.ponerEstabilizacion("actitud");
    h.reset({ position: new Vector3(0, 0, 0), heading: 0, rotorEnMarcha: true });
    const m = mandosNeutros();
    m.frenos = 0;
    for (let t = 0; t < 5; t += DT) h.step(DT, m);
    // Apoyado en la WL −15 del plano de Bell: el centro de gravedad a 1,84 m del suelo.
    expect(h.state.position.y).toBeGreaterThan(1.7);
    expect(h.state.position.y).toBeLessThan(1.85);
    m.colectivo = 0.25;
    m.cabeceo = -0.3;
    for (let t = 0; t < 10; t += DT) h.step(DT, m);
    expect(h.state.onGround).toBe(true);
    expect(Math.hypot(h.state.position.x, h.state.position.z)).toBeLessThan(0.05);
  });
});

// ── Sus velocidades, de su ficha (enmienda H296 del ADR 0026) ───────────

describe("la ayuda de estacionario, con el cíclico a tope, a su crucero y nunca por encima de su VNE", () => {
  /** Dos minutos con el cíclico adelante a tope y media palanca, a `metros` y con `deCaraKt` de cara. */
  function aTope(f: FichaDeHelicoptero, metros: number, deCaraKt: number) {
    const h = new ModeloDeHelicoptero(f);
    h.ponerMasa(f.masaMaxima);
    h.ponerEstabilizacion("estacionario");
    const apoyo = Math.max(...f.ruedas.map((r) => r.z));
    h.reset({ position: new Vector3(0, metros + apoyo, 0), heading: 0, rotorEnMarcha: true });
    // Rumbo norte, −Z: el viento de cara va hacia +Z.
    h.ponerViento(0, deCaraKt * NUDO);
    const m = mandosNeutros();
    m.colectivo = 0.5;
    m.cabeceo = -1;
    let indicadaMax = 0;
    for (let t = 0; t < 120; t += DT) {
      h.step(DT, m);
      const indicada = h.state.airspeed * Math.sqrt(airDensity(h.state.position.y) / airDensity(0));
      indicadaMax = Math.max(indicadaMax, indicada);
    }
    return { indicadaMax: indicadaMax / NUDO, aire: h.state.airspeed / NUDO, alto: h.state.position.y - apoyo };
  }

  it("el UH-1H va a los 110 kt de su crucero, por debajo de su raya roja de 124", () => {
    // Con los 70 m/s del Super Puma escritos en el modelo llegaba a 136,9 kt.
    const v = aTope(F, 300, 0);
    expect(v.aire).toBeGreaterThan(105);
    expect(v.aire).toBeLessThan(115);
    expect(v.indicadaMax).toBeLessThan(124);
  });

  it("y con treinta nudos de cara, al nivel del mar, la aguja no pasa de la raya", () => {
    // Pidiendo su crucero sobre el suelo, iba a 166 kt de aire y picaba hasta el suelo.
    const v = aTope(F, 50, 30);
    expect(v.indicadaMax).toBeLessThan(124);
    expect(v.alto).toBeGreaterThan(25);
  });

  it("el Super Puma, como antes: a los 136 kt de su crucero", () => {
    const v = aTope(SUPER_PUMA, 300, 0);
    expect(v.aire).toBeGreaterThan(134);
    expect(v.aire).toBeLessThan(138);
  });
});

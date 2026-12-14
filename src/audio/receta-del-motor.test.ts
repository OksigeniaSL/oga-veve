/**
 * Las reglas de cada receta de motor, que se pueden vigilar; el sonido hay que
 * oírlo, y para eso está `scripts/oir-los-motores.mjs`. Ver `receta-del-motor.ts`.
 */
import { describe, expect, it } from "vitest";
import { AIRCRAFT, type AircraftSound } from "../flight/aircraft";
import { CAPAS_DE, capasDe, machDeLaPunta, sonidoDelMotor, type ParaElMotor } from "./receta-del-motor";

const EN_VUELO: Omit<ParaElMotor, "gas"> = { enMarcha: true, enElSuelo: false, altura: 300 };
const EN_TIERRA: Omit<ParaElMotor, "gas"> = { enMarcha: true, enElSuelo: true, altura: 0 };
const deFamilia = (f: AircraftSound["engine"]) => AIRCRAFT.filter((a) => a.sound.engine === f && !a.helicoptero);

describe("qué capas monta cada familia", () => {
  it("cada familia lleva las suyas, y ninguna monta las de otra", () => {
    expect(capasDe({ engine: "piston" })).toEqual([]);
    expect(capasDe({ engine: "radial" })).toEqual(["ciclo"]);
    expect(capasDe({ engine: "turboprop" })).toEqual([]);
    expect(capasDe({ engine: "turbofan" })).toEqual(["sierra"]);
    const todas = Object.values(CAPAS_DE).flat();
    expect(new Set(todas).size).toBe(todas.length);
  });

  it("la flota tiene un avión de cada familia, que es lo que el banco compara", () => {
    for (const f of ["piston", "radial", "turboprop", "turbofan"] as const)
      expect(deFamilia(f).length, f).toBeGreaterThan(0);
  });

  it("la capa de aire es una banda de hélice, salvo en el turbofán, que es el chorro", () => {
    for (const a of AIRCRAFT.filter((x) => !x.helicoptero))
      expect(sonidoDelMotor(a.sound, { ...EN_VUELO, gas: 0.5 }).aire.forma, a.id).toBe(
        a.sound.engine === "turbofan" ? "inclinado" : "banda",
      );
  });
});

describe("el pistón y el radial", () => {
  it("suben de nota con el gas: la nota es la de su encendido", () => {
    for (const a of [...deFamilia("piston"), ...deFamilia("radial")]) {
      const ralenti = sonidoDelMotor(a.sound, { ...EN_VUELO, gas: 0 }).notaHz;
      const fondo = sonidoDelMotor(a.sound, { ...EN_VUELO, gas: 1 }).notaHz;
      expect(fondo, a.id).toBeGreaterThan(ralenti * 2);
      expect(ralenti, a.id).toBeCloseTo((a.sound.idleRpm / 60) * (a.sound.cylinders / 2), 6);
    }
  });

  it("el radial lleva las líneas de su ciclo, a la mitad de las vueltas: dos vueltas por ciclo", () => {
    for (const a of deFamilia("radial"))
      for (const gas of [0, 0.5, 1]) {
        const m = sonidoDelMotor(a.sound, { ...EN_VUELO, gas });
        expect(m.ciclo.hz, a.id).toBeCloseTo(m.vueltas / 120, 6);
        expect(m.ciclo.fuerza, a.id).toBeGreaterThan(0);
        // La nota de encendido es una de esas líneas: cilindros entre dos veces el ciclo.
        expect(m.notaHz / m.ciclo.hz, a.id).toBeCloseTo(a.sound.cylinders, 6);
      }
  });

  it("y el pistón, el turbohélice y el turbofán no las llevan", () => {
    for (const f of ["piston", "turboprop", "turbofan"] as const)
      for (const a of deFamilia(f)) expect(sonidoDelMotor(a.sound, { ...EN_VUELO, gas: 0 }).ciclo.fuerza, a.id).toBe(0);
  });
});

describe("el turbohélice", () => {
  it("en vuelo, el tono de las palas no sube con el gas: la hélice es de velocidad constante", () => {
    for (const a of deFamilia("turboprop")) {
      const notas = [0, 0.25, 0.5, 0.75, 1].map((gas) => sonidoDelMotor(a.sound, { ...EN_VUELO, gas }).notaHz);
      for (const n of notas) expect(n, a.id).toBeCloseTo(notas[0]!, 6);
      // Es el de las vueltas del regulador por sus palas.
      expect(notas[0], a.id).toBeCloseTo((a.sound.maxRpm / 60) * a.sound.palasDeFan!, 6);
    }
  });

  it("lo que cambia con el gas es el volumen: la capa de la hélice sube", () => {
    for (const a of deFamilia("turboprop")) {
      const poco = sonidoDelMotor(a.sound, { ...EN_VUELO, gas: 0.1 });
      const mucho = sonidoDelMotor(a.sound, { ...EN_VUELO, gas: 1 });
      expect(mucho.aire.fuerza, a.id).toBeGreaterThan(poco.aire.fuerza * 1.5);
    }
  });

  it("al revés que un pistón, que sí sube de tono en vuelo", () => {
    const sube = (s: AircraftSound) =>
      sonidoDelMotor(s, { ...EN_VUELO, gas: 1 }).notaHz / sonidoDelMotor(s, { ...EN_VUELO, gas: 0.2 }).notaHz;
    for (const a of deFamilia("piston")) expect(sube(a.sound), a.id).toBeGreaterThan(1.5);
    for (const a of deFamilia("turboprop")) expect(sube(a.sound), a.id).toBeCloseTo(1, 6);
  });

  it("en tierra, por debajo del regulador, las vueltas siguen al gas desde las de ralentí", () => {
    for (const a of deFamilia("turboprop")) {
      expect(sonidoDelMotor(a.sound, { ...EN_TIERRA, gas: 0 }).vueltas, a.id).toBeCloseTo(a.sound.idleRpm, 6);
      expect(sonidoDelMotor(a.sound, { ...EN_TIERRA, gas: 1 }).vueltas, a.id).toBeCloseTo(a.sound.maxRpm, 6);
    }
  });
});

describe("el turbofán", () => {
  it("el buzz-saw solo aparece con la punta del fan en supersónico", () => {
    const conDiametro = deFamilia("turbofan").filter((a) => a.sound.diametroDelFan);
    expect(conDiametro.length).toBeGreaterThan(0);
    for (const a of conDiametro) {
      const s = a.sound;
      // Las vueltas a las que la punta llega a Mach 1, a la altura del vuelo.
      let umbral = s.idleRpm;
      while (machDeLaPunta(s, umbral, EN_VUELO.altura) < 1 && umbral < s.maxRpm) umbral += 1;
      expect(umbral, `${a.id}: la punta llega a Mach 1 antes del tope`).toBeLessThan(s.maxRpm);
      expect(umbral, `${a.id}: y no a ralentí`).toBeGreaterThan(s.idleRpm * 1.5);
      expect(sonidoDelMotor(s, { ...EN_VUELO, gas: 0 }).sierra.fuerza, a.id).toBe(0);
      expect(sonidoDelMotor(s, { ...EN_VUELO, gas: 1 }).sierra.fuerza, a.id).toBeGreaterThan(0);
      // Y con cualquier gas: suena si y solo si la punta va por encima del sonido.
      for (let gas = 0; gas <= 1; gas += 0.05) {
        const m = sonidoDelMotor(s, { ...EN_VUELO, gas });
        const supersonica = machDeLaPunta(s, m.vueltas, EN_VUELO.altura) > 1;
        expect(m.sierra.fuerza > 0, `${a.id} con ${gas.toFixed(2)}`).toBe(supersonica);
      }
    }
  });

  it("arriba hace más frío y el sonido va más despacio: la sierra empieza antes", () => {
    for (const a of deFamilia("turbofan").filter((x) => x.sound.diametroDelFan)) {
      const vueltas = a.sound.maxRpm * 0.8;
      expect(machDeLaPunta(a.sound, vueltas, 10000), a.id).toBeGreaterThan(machDeLaPunta(a.sound, vueltas, 0));
    }
  });

  it("sin el diámetro del fan en la ficha no se sabe, y no suena", () => {
    for (const a of deFamilia("turbofan").filter((x) => !x.sound.diametroDelFan))
      expect(sonidoDelMotor(a.sound, { ...EN_VUELO, gas: 1 }).sierra.fuerza, a.id).toBe(0);
  });

  it("sus tonos son los múltiplos del giro del fan, hasta el paso de pala", () => {
    for (const a of deFamilia("turbofan")) {
      const m = sonidoDelMotor(a.sound, { ...EN_VUELO, gas: 1 });
      expect(m.sierra.hz, a.id).toBeCloseTo(a.sound.maxRpm / 60, 6);
      expect(m.sierra.hastaHz, a.id).toBeCloseTo(m.sierra.hz * a.sound.palasDeFan!, 6);
      expect(m.notaHz, a.id).toBeCloseTo(m.sierra.hastaHz, 6);
    }
  });

  it("el chorro calla a ralentí y crece con la octava potencia de su velocidad", () => {
    for (const a of deFamilia("turbofan")) {
      const ralenti = sonidoDelMotor(a.sound, { ...EN_VUELO, gas: 0 }).aire;
      const fondo = sonidoDelMotor(a.sound, { ...EN_VUELO, gas: 1 }).aire;
      // Potencia con la octava potencia de las vueltas: amplitud con la cuarta.
      const n = a.sound.idleRpm / a.sound.maxRpm;
      expect(ralenti.fuerza / fondo.fuerza, a.id).toBeCloseTo(Math.pow(n, 4), 6);
      expect(ralenti.fuerza / fondo.fuerza, a.id).toBeLessThan(0.01);
    }
  });
});

describe("un motor nuevo se monta con su ficha, sin tocar código de audio", () => {
  /*
   * Ninguno de estos está en la flota: son fichas inventadas. Si la receta
   * fuera de un avión y no de una familia, aquí saldrían ceros o las capas de
   * otro.
   */
  const RUIDOS = { tren: 0, flaps: null, limpias: false, apu: false, aire: "nada", aislamiento: 0 } as const;

  it("un turbofán nuevo: su nota, su chorro y su buzz-saw salen de sus números", () => {
    const nuevo: AircraftSound = {
      engine: "turbofan",
      cylinders: 0,
      palasDeFan: 24,
      diametroDelFan: 1.98,
      idleRpm: 1000,
      maxRpm: 5200,
      growlHz: 400,
      growlRise: 600,
      ruidos: RUIDOS,
    };
    expect(capasDe(nuevo)).toEqual(["sierra"]);
    const fondo = sonidoDelMotor(nuevo, { ...EN_VUELO, gas: 1 });
    expect(fondo.notaHz).toBeCloseTo((5200 / 60) * 24, 6);
    expect(fondo.sierra.fuerza).toBeGreaterThan(0);
    expect(fondo.aire.forma).toBe("inclinado");
    expect(sonidoDelMotor(nuevo, { ...EN_VUELO, gas: 0 }).sierra.fuerza).toBe(0);
  });

  it("un radial nuevo de nueve cilindros: su nota y las líneas de su ciclo", () => {
    const nuevo: AircraftSound = {
      engine: "radial",
      cylinders: 9,
      idleRpm: 600,
      maxRpm: 2200,
      growlHz: 180,
      growlRise: 200,
      ruidos: RUIDOS,
    };
    expect(capasDe(nuevo)).toEqual(["ciclo"]);
    const fondo = sonidoDelMotor(nuevo, { ...EN_VUELO, gas: 1 });
    expect(fondo.notaHz).toBeCloseTo((2200 / 60) * 4.5, 6);
    expect(fondo.ciclo.hz).toBeCloseTo(2200 / 120, 6);
  });

  it("un turbohélice nuevo: tono quieto en vuelo con sus palas y sus vueltas", () => {
    const nuevo: AircraftSound = {
      engine: "turboprop",
      cylinders: 0,
      palasDeFan: 6,
      idleRpm: 800,
      maxRpm: 1200,
      growlHz: 400,
      growlRise: 250,
      ruidos: RUIDOS,
    };
    expect(capasDe(nuevo)).toEqual([]);
    const a = sonidoDelMotor(nuevo, { ...EN_VUELO, gas: 0.2 }).notaHz;
    const b = sonidoDelMotor(nuevo, { ...EN_VUELO, gas: 1 }).notaHz;
    expect(a).toBeCloseTo((1200 / 60) * 6, 6);
    expect(b).toBeCloseTo(a, 6);
  });

  it("y con el motor parado no suena ninguna capa", () => {
    for (const a of AIRCRAFT.filter((x) => !x.helicoptero)) {
      const m = sonidoDelMotor(a.sound, { gas: 1, enMarcha: false, enElSuelo: true, altura: 0 });
      expect(m.notaHz, a.id).toBe(0);
      expect(m.aire.fuerza, a.id).toBe(0);
      expect(m.ciclo.fuerza + m.sierra.fuerza, a.id).toBe(0);
    }
  });
});

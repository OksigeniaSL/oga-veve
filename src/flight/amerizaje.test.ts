/**
 * **El amerizaje como procedimiento** (#90, H237): se ofrece donde hay mar, se
 * cuenta en su orden, y al tocar el agua se cierra con la nota de cómo se tocó
 * —alas, lo que se bajaba y el rumbo respecto de las olas—, sin fingir una
 * física del agua que el modelo no tiene. Ver `amerizaje.ts` y el ADR 0014,
 * enmienda H237.
 */
import { describe, expect, it } from "vitest";
import {
  A_LO_LARGO,
  ALAS_NIVELADAS,
  Amerizaje,
  BAJAR_COMO_MUCHO,
  colocacionDelAmerizaje,
  cruceConLasOlas,
  haciaDondeVirar,
  HOLGURA,
  notaDelAmerizaje,
  oleajeDelDia,
  PARA_BAJAR,
  queSeDiceDelAmerizaje,
  rumbosALoLargo,
  type LecturaDelAmerizaje,
  type SucesoDelAmerizaje,
} from "./amerizaje";
import { EJERCICIOS, ejerciciosPara, type AvionDelEjercicio } from "./ejercicios";
import { AIRCRAFT } from "./aircraft";
import { ES_PY } from "../i18n/es-PY";
import { EN } from "../i18n/en";

const GRADO = Math.PI / 180;
const FPM = 0.00508;
const ejercicio = EJERCICIOS.find((e) => e.id === "amerizaje");

describe("el ejercicio del amerizaje", () => {
  it("existe, y se elige en los peldaños altos y donde hay mar", () => {
    expect(ejercicio).toBeDefined();
    expect(ejercicio!.peldanos).toEqual(["taguato", "taguato-ruvicha"]);
    const reactor = AIRCRAFT.find((a) => a.id === "jaz-90") as AvionDelEjercicio;
    const avioneta = AIRCRAFT.find((a) => a.id === "jaz-20") as AvionDelEjercicio;
    for (const a of [reactor, avioneta]) {
      expect(ejerciciosPara("taguato", a, "GCXO").map((e) => e.id)).toContain("amerizaje");
      expect(ejerciciosPara("taguato-ruvicha", a, "GCLA").map((e) => e.id)).toContain("amerizaje");
      // Abajo no: es de los peldaños altos.
      expect(ejerciciosPara("tuka", a, "GCXO").map((e) => e.id)).not.toContain("amerizaje");
      // Ni en los ríos de Paraguay, que quedan para otra tanda: ver `dondeVale`.
      expect(ejerciciosPara("taguato", a, "SGAS").map((e) => e.id)).not.toContain("amerizaje");
    }
  });

  it("no se le ofrece al helicóptero, que lo suyo es otra maniobra", () => {
    const heli = AIRCRAFT.find((a) => a.helicoptero !== undefined) as AvionDelEjercicio | undefined;
    if (!heli) return;
    expect(ejerciciosPara("taguato", heli, "GCXO").map((e) => e.id)).not.toContain("amerizaje");
  });

  it("empieza en el aire y no rompe nada: es una maniobra, no una avería", () => {
    expect(ejercicio!.leccion).toBe("aterrizaje");
    expect(ejercicio!.colocacion).toBe("amerizaje");
    expect(ejercicio!.averias).toEqual([]);
  });

  it("tiene sus frases en los dos idiomas, y ninguna dice «mandar»", () => {
    const claves = [
      "hangar.ejercicio.amerizaje",
      "ejercicio.amerizaje.antes",
      "ejercicio.amerizaje.olas",
      "ejercicio.amerizaje.chalecos",
      "ejercicio.amerizaje.final",
      "ejercicio.amerizaje.bien",
      "ejercicio.amerizaje.alas",
      "ejercicio.amerizaje.contraLasOlas",
      "ejercicio.amerizaje.rapido",
      "ejercicio.amerizaje.nota",
    ] as const;
    for (const k of claves) {
      expect(ES_PY[k], k).toBeTruthy();
      expect(EN[k], k).toBeTruthy();
      expect(ES_PY[k]).not.toMatch(/mand(ar|a)/i);
    }
    // El chaleco, inflado al salir y nunca dentro: la regla del #81.
    expect(ES_PY["ejercicio.amerizaje.chalecos"]).toMatch(/al salir/);
    expect(ES_PY["ejercicio.amerizaje.chalecos"]).toMatch(/nunca adentro/);
  });
});

describe("las olas", () => {
  it("vienen de donde sopla el viento del día y, sin viento, del norte", () => {
    expect(oleajeDelDia(270, 6)).toBeCloseTo(270 * GRADO);
    expect(oleajeDelDia(30, 0.5)).toBe(0);
    expect(oleajeDelDia(null, 8)).toBe(0);
  });

  it("de frente contra ellas es 90 y a lo largo es 0", () => {
    const desde = 30 * GRADO;
    expect(cruceConLasOlas(desde, desde)).toBeCloseTo(90);
    expect(cruceConLasOlas(desde + Math.PI, desde)).toBeCloseTo(90);
    expect(cruceConLasOlas(desde + Math.PI / 2, desde)).toBeCloseTo(0);
    expect(cruceConLasOlas(desde - Math.PI / 2, desde)).toBeCloseTo(0);
    expect(cruceConLasOlas(desde + 60 * GRADO, desde)).toBeCloseTo(30);
  });

  it("los dos rumbos a lo largo van de través a por donde vienen", () => {
    const [a, b] = rumbosALoLargo(0);
    expect(a).toBeCloseTo(Math.PI / 2);
    expect(b).toBeCloseTo((3 * Math.PI) / 2);
  });

  it("se vira por el camino corto, y nada si ya se va a lo largo", () => {
    // Olas del norte: a lo largo es 090 o 270.
    expect(haciaDondeVirar(30 * GRADO, 0)).toBe("derecha");
    expect(haciaDondeVirar(330 * GRADO, 0)).toBe("izquierda");
    expect(haciaDondeVirar(80 * GRADO, 0)).toBeNull();
  });
});

describe("la nota al tocar", () => {
  const oleajeDesde = 0;
  it("bien con las alas niveladas, despacio y a lo largo de las olas", () => {
    const n = notaDelAmerizaje({ alabeo: 1 * GRADO, vertical: -250 * FPM, rumbo: 90 * GRADO, oleajeDesde });
    expect(n.alasNiveladas && n.despacio && n.aLoLargo).toBe(true);
    expect(queSeDiceDelAmerizaje(n)).toBe("bien");
  });

  it("el Hudson: alas niveladas, pero bajando a unos 750 ft/min, más del doble de lo del manual", () => {
    // AAR-10/03, 1.16.1: 0,4° de alabeo y 12,5 ft/s de descenso.
    const n = notaDelAmerizaje({ alabeo: 0.4 * GRADO, vertical: -12.5 * 0.3048, rumbo: 90 * GRADO, oleajeDesde });
    expect(n.alasNiveladas).toBe(true);
    expect(n.bajando).toBeGreaterThan(2 * BAJAR_COMO_MUCHO);
    expect(queSeDiceDelAmerizaje(n)).toBe("rapido");
  });

  it("un ala baja pesa antes que lo demás, y contra las olas antes que lo que se baja", () => {
    const ala = notaDelAmerizaje({ alabeo: (ALAS_NIVELADAS + 3) * GRADO, vertical: -900 * FPM, rumbo: 0, oleajeDesde });
    expect(queSeDiceDelAmerizaje(ala)).toBe("alas");
    const contra = notaDelAmerizaje({ alabeo: 0, vertical: -900 * FPM, rumbo: 0, oleajeDesde });
    expect(contra.cruce).toBeGreaterThan(A_LO_LARGO);
    expect(queSeDiceDelAmerizaje(contra)).toBe("olas");
  });
});

describe("dónde empieza", () => {
  it("sobre el mar, con agua alrededor para virar y bajar, y hacia las olas para que haya que virar", () => {
    // La costa en x = 5 km: al este, todo agua.
    const esAgua = (x: number): boolean => x > 5000;
    const c = colocacionDelAmerizaje({ esAgua, campo: { x: 0, z: 0 }, oleajeDesde: 0 });
    expect(c).not.toBeNull();
    expect(c!.x - HOLGURA).toBeGreaterThan(5000);
    expect(haciaDondeVirar(c!.rumbo, 0)).not.toBeNull();
  });

  it("y por delante del rumbo al que se vira, agua para toda la bajada", () => {
    // Un mar que acaba en una isla al norte del sitio: con olas del oeste, el bueno es el sur.
    const esAgua = (x: number, z: number): boolean => x > 5000 && !(z < -6000 && x < 30000);
    const c = colocacionDelAmerizaje({ esAgua, campo: { x: 0, z: 0 }, oleajeDesde: (3 * Math.PI) / 2 });
    expect(c).not.toBeNull();
    const virar = haciaDondeVirar(c!.rumbo, (3 * Math.PI) / 2);
    expect(virar).not.toBeNull();
    const [a, b] = rumbosALoLargo((3 * Math.PI) / 2);
    const cerca = (r: number): number => Math.abs(Math.atan2(Math.sin(r - c!.rumbo), Math.cos(r - c!.rumbo)));
    const alQueVa = cerca(a) < cerca(b) ? a : b;
    expect(alQueVa).toBeCloseTo(Math.PI);
    for (let r = 500; r <= PARA_BAJAR; r += 500)
      expect(esAgua(c!.x + r * Math.sin(alQueVa), c!.z - r * Math.cos(alQueVa))).toBe(true);
  });

  it("tierra adentro no hay sitio, y no se coloca", () => {
    expect(colocacionDelAmerizaje({ esAgua: () => false, campo: { x: 0, z: 0 }, oleajeDesde: 0 })).toBeNull();
  });
});

describe("el ejercicio en su orden", () => {
  const arriba: LecturaDelAmerizaje = {
    enElSuelo: false,
    agua: false,
    sobreElAgua: 300,
    alabeo: 0,
    vertical: -1,
    rumbo: 30 * GRADO,
    percance: false,
  };
  const nuevo = (): Amerizaje => {
    const m = new Amerizaje(ejercicio!, 0);
    m.colocar({ x: 8000, z: 0, rumbo: 30 * GRADO });
    return m;
  };
  const volar = (m: Amerizaje, l: LecturaDelAmerizaje, segundos: number): SucesoDelAmerizaje[] => {
    const todos: SucesoDelAmerizaje[] = [];
    for (let t = 0; t < segundos; t += 0.1) todos.push(...m.paso(l, 0.1));
    return todos;
  };

  it("se cuenta, las olas con hacia dónde virar, los chalecos y, abajo, la final", () => {
    const m = nuevo();
    const arribaDichos = volar(m, arriba, 25);
    expect(arribaDichos.map((s) => s.que)).toEqual(["presentar", "olas", "chalecos"]);
    expect(arribaDichos[1]).toEqual({ que: "olas", virar: "derecha" });
    const abajo = volar(m, { ...arriba, sobreElAgua: 100, rumbo: 90 * GRADO }, 2);
    expect(abajo.map((s) => s.que)).toEqual(["final"]);
    expect(m.fase).toBe("final");
  });

  it("al tocar el agua se cierra con la nota, y el avión se queda ahí", () => {
    const m = nuevo();
    volar(m, arriba, 25);
    /*
     * La final, a lo largo de las olas, despacio y con el ala casi nivelada; y
     * al tocar, la vertical del modelo ya es cero: la nota se hace con lo que
     * se llevaba en el aire, no con el fotograma del golpe (H237, db386acb).
     */
    const enLaFinal = { ...arriba, sobreElAgua: 5, rumbo: 90 * GRADO, vertical: -200 * FPM, alabeo: 2 * GRADO };
    volar(m, enLaFinal, 2);
    const toca = m.paso({ ...enLaFinal, enElSuelo: true, agua: true, sobreElAgua: 0, vertical: 0 }, 0.1);
    expect(toca).toHaveLength(1);
    const s = toca[0]!;
    expect(s.que).toBe("tocar");
    if (s.que === "tocar") expect(queSeDiceDelAmerizaje(s.nota)).toBe("bien");
    expect(m.fase).toBe("cerrada");
    expect(m.amerizado).toBe(true);
    // Y ya no dice nada más.
    expect(volar(m, arriba, 5)).toEqual([]);
  });

  it("la nota es de cómo se llegó: lo que se bajaba en el aire, no lo que deja el suelo", () => {
    const m = nuevo();
    volar(m, { ...arriba, sobreElAgua: 10, rumbo: 90 * GRADO, vertical: -600 * FPM }, 25);
    // Al tocar, el modelo ya ha parado lo que se bajaba.
    const toca = m.paso({ ...arriba, enElSuelo: true, agua: true, sobreElAgua: 0, rumbo: 90 * GRADO, vertical: 0 }, 0.1);
    const s = toca[0]!;
    expect(s.que).toBe("tocar");
    if (s.que === "tocar") {
      expect(s.nota.bajando).toBeCloseTo(600, 0);
      expect(queSeDiceDelAmerizaje(s.nota)).toBe("rapido");
    }
  });

  it("un golpe que rompe el avión no es una nota: es el percance de siempre", () => {
    const m = nuevo();
    volar(m, arriba, 25);
    const toca = m.paso({ ...arriba, enElSuelo: true, agua: true, roto: true, vertical: -15 }, 0.1);
    expect(toca).toEqual([]);
    expect(m.amerizado).toBe(false);
    m.paso({ ...arriba, enElSuelo: true, agua: true, roto: true, percance: true }, 0.1);
    expect(m.fase).toBe("cerrada");
    expect(m.amerizado).toBe(false);
  });

  it("reiniciado, vuelve a empezar desde la presentación y sin nota", () => {
    const m = nuevo();
    volar(m, arriba, 25);
    m.paso({ ...arriba, enElSuelo: true, agua: true }, 0.1);
    m.reiniciar();
    expect(m.amerizado).toBe(false);
    expect(volar(m, arriba, 1).map((s) => s.que)).toEqual(["presentar"]);
  });
});

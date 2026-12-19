/**
 * Las misiones de mirador (#87, #29): «Gigantes de agua» desde Guaraní y las
 * misiones jesuíticas desde Encarnación.
 *
 * - Que cada mirador está **sobre su sitio con modelo**: el punto es donde el
 *   juego dibuja el modelo en el mundo de la misión, y la cota, la de su ficha.
 * - Que sus puntos caen dentro de su mundo.
 * - Que **la foto solo se gana desde donde se ve**: lejos, cerca, bajo, alto,
 *   del otro lado, de espaldas o tapado por el morro, no; en el mirador, por
 *   el parabrisas o por la ventanilla, sí. Y posado, tampoco.
 * - Que la foto se gana una vez y va al álbum con su hueco.
 * - Y que el juego la saca y cuenta lo que se ve con la foto en la tarjeta.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Quaternion, Vector3 } from "three";
import {
  GIGANTES_DE_AGUA,
  MIRADOR_DE_ITAIPU,
  MIRADOR_DE_TRINIDAD,
  MIRADOR_DEL_MONDAY,
  MISIONES_JESUITICAS,
  MISSIONS,
  missionsFor,
} from "./missions";
import { SCENARIOS, scenarioById, vecesLejosDe } from "../world/scenarios";
import { SITIOS, dondeSeDibuja } from "../world/sitios-con-modelo";
import { pistaDelMirador, porQueNoSeVe, puntoDelMirador, type Mirador } from "../missions/mirador";
import { MissionRunner } from "../missions/runner";
import { objectiveTarget, type Mission } from "../missions/types";
import type { FlightState } from "../flight/model";
import { FOTOS, ganarFoto, leerFotos } from "../flight/fotos";
import { escribirYa, olvidar } from "../datos/guardado";
import { DIBUJOS_DE_LAS_FOTOS, filaDeFotos } from "../ui/fotos-del-album";
import { DIBUJOS } from "../ui/senal";
import { t } from "../i18n";
import fuenteDelJuego from "../game.ts?raw";

const memoria = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => memoria.get(k) ?? null,
  setItem: (k: string, v: string) => void memoria.set(k, String(v)),
  removeItem: (k: string) => void memoria.delete(k),
  clear: () => memoria.clear(),
  key: (i: number) => [...memoria.keys()][i] ?? null,
  get length() {
    return memoria.size;
  },
});

beforeEach(() => {
  memoria.clear();
  olvidar();
});

function estado(partial: Partial<FlightState>): FlightState {
  return {
    position: new Vector3(),
    velocity: new Vector3(),
    orientation: new Quaternion(),
    rollRate: 0,
    pitchRate: 0,
    yawRate: 0,
    airspeed: 0,
    groundSpeed: 0,
    alpha: 0,
    beta: 0,
    heightAboveGround: 0,
    onRunway: true,
    verticalSpeed: 0,
    loadFactor: 1,
    heading: 0,
    onGround: true,
    stalled: false,
    stallWarning: false,
    stallWarningAlpha: Math.PI,
    crashed: false,
    secondsToImpact: Number.POSITIVE_INFINITY,
    touchdownSinkRate: 0,
    ...partial,
  };
}

const RAD = Math.PI / 180;

/**
 * Un punto a `d` metros del sitio, en el rumbo `desde` (del sitio al avión),
 * a `h` sobre su cota, y el rumbo del avión que mira al sitio.
 */
function en(m: Mirador, desde: number, d: number, h: number) {
  const r = desde * RAD;
  const donde = { x: m.x + d * Math.sin(r), y: m.cota + h, z: m.z - d * Math.cos(r) };
  const mirando = ((desde + 180) % 360) * RAD;
  return { donde, mirando };
}

const CASOS: readonly { nombre: string; m: Mirador; mision: Mission; sitio: string }[] = [
  { nombre: "Itaipú", m: MIRADOR_DE_ITAIPU, mision: GIGANTES_DE_AGUA, sitio: "itaipu" },
  { nombre: "el Monday", m: MIRADOR_DEL_MONDAY, mision: GIGANTES_DE_AGUA, sitio: "monday" },
  { nombre: "Trinidad", m: MIRADOR_DE_TRINIDAD, mision: MISIONES_JESUITICAS, sitio: "trinidad" },
];

describe("las misiones de mirador", () => {
  it("están en la lista y se ofrecen en su campo", () => {
    expect(MISSIONS).toContain(GIGANTES_DE_AGUA);
    expect(MISSIONS).toContain(MISIONES_JESUITICAS);
    expect(missionsFor("guarani").map((m) => m.id)).toContain("gigantes-de-agua");
    expect(missionsFor("encarnacion").map((m) => m.id)).toContain("misiones-jesuiticas");
  });

  it("las tres fotos son las tres de la lista, una por mirador", () => {
    expect(CASOS.map((c) => c.m.foto).sort()).toEqual([...FOTOS].sort());
  });

  for (const { nombre, m, mision, sitio } of CASOS) {
    describe(nombre, () => {
      it("está sobre su sitio con modelo: donde el juego lo dibuja y a la cota de su ficha", () => {
        const ficha = SITIOS.find((s) => s.id === sitio)!;
        expect(ficha).toBeTruthy();
        const origen = scenarioById(mision.scenario).aerodrome!.origin;
        const dibujado = dondeSeDibuja(ficha, origen, []);
        expect(Math.hypot(dibujado.x - m.x, dibujado.z - m.z)).toBeLessThan(1);
        // Trinidad va apoyada en el suelo: su cota es la del parche fino, 159 (ADR 0022).
        expect(m.cota).toBe(ficha.cota ?? 159);
      });

      it("sus puntos caen dentro de su mundo", () => {
        const e = scenarioById(mision.scenario);
        const medio = (e.size * vecesLejosDe(e)) / 2;
        for (const p of [m, puntoDelMirador(m)]) {
          expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeLessThan(medio - m.lejos);
        }
      });

      it("la aguja lleva al mirador", () => {
        const objetivo = mision.objectives.find((o) => o.kind === "mirar" && o.mirador === m)!;
        expect(objectiveTarget(objetivo)).toEqual(puntoDelMirador(m));
      });

      it("la foto solo se gana desde donde se ve: la distancia, la altura, el lado, no de espaldas y no tapado", () => {
        const lado = m.lado?.rumbo ?? 0;
        const d = Math.max((m.cerca + m.lejos) / 2, 600);
        const h = Math.min((m.bajo + m.alto) / 2, d * 0.8);
        // Por la ventanilla, con el sitio al través: es como se mira algo desde un avión.
        const bien = en(m, lado, d, h);
        bien.mirando += 90 * RAD;
        expect(porQueNoSeVe(m, bien.donde, bien.mirando)).toBeNull();

        const lejos = en(m, lado, m.lejos + 50, h);
        expect(porQueNoSeVe(m, lejos.donde, lejos.mirando)).toBe("lejos");
        if (m.cerca > 0) {
          const cerca = en(m, lado, m.cerca - 50, h);
          expect(porQueNoSeVe(m, cerca.donde, cerca.mirando)).toBe("cerca");
        }
        const bajo = en(m, lado, d, m.bajo - 10);
        expect(porQueNoSeVe(m, bajo.donde, bajo.mirando)).toBe("bajo");
        const alto = en(m, lado, d, m.alto + 10);
        expect(porQueNoSeVe(m, alto.donde, alto.mirando)).toBe("alto");
        if (m.lado) {
          // Del otro lado: desde el lago no se ve el río, desde aguas arriba no se ve caer el agua.
          const otro = en(m, m.lado.rumbo + 180, d, h);
          expect(porQueNoSeVe(m, otro.donde, otro.mirando)).toBe("lado");
          const justo = en(m, m.lado.rumbo + m.lado.abre - 2, d, h);
          expect(porQueNoSeVe(m, justo.donde, justo.mirando + 90 * RAD)).toBeNull();
        }
        // De espaldas, en el mirador, no: lo que no está por el parabrisas ni por la ventanilla no se ve.
        // (`bien.mirando` lleva el sitio al través: noventa más, y queda detrás.)
        expect(porQueNoSeVe(m, bien.donde, bien.mirando + Math.PI / 2)).toBe("de-espaldas");
        // Ni encima mismo: debajo del avión no se ve. Con un cerca, eso ya es «cerca».
        expect(porQueNoSeVe(m, { x: m.x + 20, y: m.cota + h, z: m.z + 20 }, 0)).toBe(m.cerca > 0 ? "cerca" : "debajo");
        // Y por el parabrisas, solo poco por debajo del horizonte: más abajo lo tapa el morro.
        const tapado = en(m, lado, Math.max(m.cerca + 50, h / Math.tan(20 * RAD)), h);
        if (Math.hypot(tapado.donde.x - m.x, tapado.donde.z - m.z) <= m.lejos)
          expect(porQueNoSeVe(m, tapado.donde, tapado.mirando)).toBe("debajo");
      });

      it("desde el centro del mirador, a media altura, se ve por la ventanilla o por el parabrisas", () => {
        const p = puntoDelMirador(m);
        const d = Math.hypot(p.x - m.x, p.z - m.z);
        if (!m.lado) return; // Sin lado, el centro es el sitio mismo: se le da la vuelta.
        const h = Math.max(m.bajo + 10, Math.min((m.bajo + m.alto) / 2, d * Math.tan(7 * RAD)));
        const { donde, mirando } = en(m, m.lado.rumbo, d, h);
        expect([porQueNoSeVe(m, donde, mirando), porQueNoSeVe(m, donde, mirando + 90 * RAD)]).toContain(null);
      });
    });
  }

  it("Itaipú se mira desde el río, aguas abajo y más alto que la cresta; el Monday, desde el cañón, al este", () => {
    expect(MIRADOR_DE_ITAIPU.lado?.rumbo).toBe(180);
    expect(MIRADOR_DE_ITAIPU.bajo).toBeGreaterThan(0);
    expect(MIRADOR_DEL_MONDAY.lado?.rumbo).toBe(90);
    // Trinidad, desde arriba y por cualquier lado, dándole la vuelta: con el sitio al través, sí; encima mismo, no.
    expect(MIRADOR_DE_TRINIDAD.lado).toBeUndefined();
    const t = MIRADOR_DE_TRINIDAD;
    for (const desde of [0, 90, 180, 270]) {
      const p = en(t, desde, 600, 400);
      expect(porQueNoSeVe(t, p.donde, p.mirando + 90 * RAD)).toBeNull();
      expect(porQueNoSeVe(t, p.donde, p.mirando - 90 * RAD)).toBeNull();
      // De frente, a 34 grados por debajo del horizonte, lo tapa el morro.
      expect(porQueNoSeVe(t, p.donde, p.mirando)).toBe("debajo");
    }
    expect(porQueNoSeVe(t, { x: t.x, y: t.cota + 400, z: t.z }, 1.234)).toBe("debajo");
  });

  it("el runner la da por cumplida en el mirador y en el aire; posado o del otro lado, no", () => {
    const r = new MissionRunner();
    r.start(MISIONES_JESUITICAS);
    r.update(estado({ onGround: false, heightAboveGround: 100 }), { dt: 0.1 });
    expect(r.current?.kind).toBe("mirar");
    const m = MIRADOR_DE_TRINIDAD;
    // Lejos todavía.
    expect(
      r.update(estado({ position: new Vector3(m.x - 3000, m.cota + 400, m.z), onGround: false, heading: Math.PI / 2 }), { dt: 0.1 })
        .completed,
    ).toBe(false);
    // Dándole la vuelta, seiscientos metros al sur y con las ruinas a la izquierda, pero posado: no.
    const alTraves = new Vector3(m.x, m.cota + 400, m.z + 600);
    expect(r.update(estado({ position: alTraves, onGround: true, heading: Math.PI / 2 }), { dt: 0.1 }).completed).toBe(false);
    // Encima mismo, volando: tampoco, que está debajo del avión.
    expect(
      r.update(estado({ position: new Vector3(m.x, m.cota + 400, m.z), onGround: false }), { dt: 0.1 }).completed,
    ).toBe(false);
    // Al través y volando: la foto, por la ventanilla.
    expect(r.update(estado({ position: alTraves, onGround: false, heading: Math.PI / 2 }), { dt: 0.1 }).completed).toBe(true);
    expect(r.current?.kind).toBe("land");
  });

  it("en Gigantes de agua, la del Monday no se gana antes que la de Itaipú", () => {
    const r = new MissionRunner();
    r.start(GIGANTES_DE_AGUA);
    r.update(estado({ onGround: false, heightAboveGround: 100 }), { dt: 0.1 });
    const mon = en(MIRADOR_DEL_MONDAY, 90, 1800, 240);
    const enElMonday = estado({
      position: new Vector3(mon.donde.x, mon.donde.y, mon.donde.z),
      onGround: false,
      heading: mon.mirando,
    });
    expect(r.update(enElMonday, { dt: 0.1 }).completed).toBe(false);
    const ita = en(MIRADOR_DE_ITAIPU, 180, 3500, 400);
    expect(
      r.update(estado({ position: new Vector3(ita.donde.x, ita.donde.y, ita.donde.z), onGround: false, heading: ita.mirando }), {
        dt: 0.1,
      }).completed,
    ).toBe(true);
    expect(r.update(enElMonday, { dt: 0.1 }).completed).toBe(true);
  });
});

describe("la pista sin palabras", () => {
  it("a la distancia buena pero alto, la cámara con la flecha hacia abajo; bajo, hacia arriba; lo demás, nada", () => {
    const m = MIRADOR_DE_ITAIPU;
    const alto = en(m, 180, 3000, m.alto + 300);
    expect(pistaDelMirador(porQueNoSeVe(m, alto.donde, alto.mirando))).toBe("foto-mas-bajo");
    const bajo = en(m, 180, 3000, m.bajo - 50);
    expect(pistaDelMirador(porQueNoSeVe(m, bajo.donde, bajo.mirando))).toBe("foto-mas-alto");
    const lejos = en(m, 180, m.lejos + 2000, m.alto + 300);
    expect(pistaDelMirador(porQueNoSeVe(m, lejos.donde, lejos.mirando))).toBeNull();
    expect(pistaDelMirador(null)).toBeNull();
    expect(DIBUJOS["foto-mas-bajo"]).toContain('data-para-la-foto="baja"');
    expect(DIBUJOS["foto-mas-alto"]).toContain('data-para-la-foto="sube"');
  });

  it("el juego la pone una vez por cambio, no por reloj", () => {
    expect(fuenteDelJuego).toContain("this.avisarDelMirador(event.completed);");
    expect(fuenteDelJuego).toContain("if (falta === this.faltabaParaLaFoto) return;");
  });
});

describe("la foto, al álbum", () => {
  it("se gana una vez", () => {
    expect(leerFotos()).toEqual([]);
    expect(ganarFoto("itaipu")).toBe(true);
    expect(ganarFoto("itaipu")).toBe(false);
    escribirYa();
    expect(leerFotos()).toEqual(["itaipu"]);
  });

  it("la fila del álbum: la ganada con su foto, que se toca, y las que faltan con su hueco", () => {
    expect(filaDeFotos([], true)).toBe("");
    const fila = filaDeFotos(["monday"], true);
    expect(fila.match(/album__foto"/g)?.length).toBe(1);
    expect(fila).toContain('data-foto="monday"');
    expect(fila.match(/album__sitio--hueco/g)?.length).toBe(FOTOS.length - 1);
    expect(fila).toContain(t("explica.foto.monday.corta"));
  });

  it("cada foto tiene su dibujo en la tarjeta de señal, con su marco", () => {
    for (const id of FOTOS) {
      const dibujo = DIBUJOS[`foto-${id}`];
      expect(dibujo).toBe(DIBUJOS_DE_LAS_FOTOS[`foto-${id}`]);
      expect(dibujo).toContain(`data-foto="${id}"`);
    }
  });

  it("cada foto dice lo que se ve, en los dos idiomas", async () => {
    const { EN } = await import("../i18n/en");
    for (const id of FOTOS) {
      expect(t(`explica.foto.${id}.texto` as never)).toMatch(/^¡Foto!/);
      expect(EN[`explica.foto.${id}.texto` as keyof typeof EN]).toMatch(/^Photo!/);
    }
  });
});

describe("en el juego", () => {
  it("al cumplirse un mirador se saca la foto y se cuenta con ella en la tarjeta, lo siguiente solo de voz", () => {
    expect(fuenteDelJuego).toContain("if (foto) this.sacarLaFoto(foto.mirador.foto);");
    expect(fuenteDelJuego).toContain("this.decirDeLaMision(foto.alSacarla);");
    expect(fuenteDelJuego).toContain("this.decirDeLaMision({ ...ahora.dice, dibujo: undefined });");
  });

  it("las dos misiones salen de un campo que existe", () => {
    expect(SCENARIOS.map((e) => e.id)).toEqual(expect.arrayContaining(["guarani", "encarnacion"]));
  });
});

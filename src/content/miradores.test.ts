/**
 * Las misiones de mirador (#87, #29): «Gigantes de agua» desde Guaraní y las
 * misiones jesuíticas desde Encarnación.
 *
 * - Que cada mirador está **sobre su sitio con modelo**: el punto es donde el
 *   juego dibuja el modelo en el mundo de la misión, y la cota, la de su ficha.
 * - Que sus puntos caen dentro de su mundo.
 * - Que **la foto solo se gana desde donde se ve**: lejos, cerca, bajo, alto,
 *   del otro lado o de espaldas, no; en el mirador, sí. Y posado, tampoco.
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
import { ENCIMA, pistaDelMirador, porQueNoSeVe, puntoDelMirador, type Mirador } from "../missions/mirador";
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

      it("la aguja lleva al mirador, y desde allí se ve", () => {
        const objetivo = mision.objectives.find((o) => o.kind === "mirar" && o.mirador === m)!;
        expect(objectiveTarget(objetivo)).toEqual(puntoDelMirador(m));
        const p = puntoDelMirador(m);
        const lado = m.lado?.rumbo ?? 0;
        const h = (m.bajo + m.alto) / 2;
        const { mirando } = en(m, lado, Math.hypot(p.x - m.x, p.z - m.z), h);
        expect(porQueNoSeVe(m, { x: p.x, y: m.cota + h, z: p.z }, mirando)).toBeNull();
      });

      it("la foto solo se gana desde donde se ve: la distancia, la altura, el lado y no de espaldas", () => {
        const lado = m.lado?.rumbo ?? 0;
        const d = Math.max((m.cerca + m.lejos) / 2, ENCIMA + 100);
        const h = (m.bajo + m.alto) / 2;
        const bien = en(m, lado, d, h);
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
          expect(porQueNoSeVe(m, justo.donde, justo.mirando)).toBeNull();
        }
        // De espaldas, en el mirador, no: lo que no está por el parabrisas ni por la ventanilla no se ve.
        expect(porQueNoSeVe(m, bien.donde, bien.mirando + Math.PI)).toBe("de-espaldas");
        // Por la ventanilla de un lado, sí.
        expect(porQueNoSeVe(m, bien.donde, bien.mirando + 80 * RAD)).toBeNull();
      });
    });
  }

  it("Itaipú se mira desde el río, aguas abajo y más alto que la cresta; el Monday, desde el cañón, al este", () => {
    expect(MIRADOR_DE_ITAIPU.lado?.rumbo).toBe(180);
    expect(MIRADOR_DE_ITAIPU.bajo).toBeGreaterThan(0);
    expect(MIRADOR_DEL_MONDAY.lado?.rumbo).toBe(90);
    // Trinidad, desde arriba y por cualquier lado: encima mismo también vale.
    expect(MIRADOR_DE_TRINIDAD.lado).toBeUndefined();
    const encima = { x: MIRADOR_DE_TRINIDAD.x, y: MIRADOR_DE_TRINIDAD.cota + 400, z: MIRADOR_DE_TRINIDAD.z };
    expect(porQueNoSeVe(MIRADOR_DE_TRINIDAD, encima, 1.234)).toBeNull();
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
    // Encima, pero posado: no.
    expect(
      r.update(estado({ position: new Vector3(m.x, m.cota + 400, m.z), onGround: true }), { dt: 0.1 }).completed,
    ).toBe(false);
    // Encima y volando: la foto.
    expect(
      r.update(estado({ position: new Vector3(m.x, m.cota + 400, m.z), onGround: false }), { dt: 0.1 }).completed,
    ).toBe(true);
    expect(r.current?.kind).toBe("land");
  });

  it("en Gigantes de agua, la del Monday no se gana antes que la de Itaipú", () => {
    const r = new MissionRunner();
    r.start(GIGANTES_DE_AGUA);
    r.update(estado({ onGround: false, heightAboveGround: 100 }), { dt: 0.1 });
    const mon = en(MIRADOR_DEL_MONDAY, 90, 1200, 300);
    const enElMonday = estado({
      position: new Vector3(mon.donde.x, mon.donde.y, mon.donde.z),
      onGround: false,
      heading: mon.mirando,
    });
    expect(r.update(enElMonday, { dt: 0.1 }).completed).toBe(false);
    const ita = en(MIRADOR_DE_ITAIPU, 180, 3000, 400);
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

import { describe, expect, it } from "vitest";
import fuenteDelJuego from "../game.ts?raw";
import { DIBUJOS } from "../ui/senal";
import { hayTexto } from "../i18n";
import { laInstructoraLoExplica, PELDANOS } from "./escalera";
import { DecididoAntes, YA_NO_SE_CUENTA, type LlegandoConTecho } from "./decidido-antes";
import { ALTURA_DE_DECISION } from "./minimos";
import { SE_CUENTA_DESDE } from "./la-pista-de-hoy";

/**
 * Empeñarse en llegar (H219): el plan se dice antes de bajar, una vez, solo
 * si el destino está por debajo de los mínimos y hay a dónde ir; y al irse al
 * aire allí sin pista, se cumple y se va al alternativo.
 */

/** De Tenerife Sur a Los Rodeos, con el mar de nubes encima de Los Rodeos. */
const llegando = (cambios: Partial<LlegandoConTecho> = {}): LlegandoConTecho => ({
  campo: "GCXO",
  salida: "GCTS",
  techo: 40,
  alterno: "GCTS",
  falta: 30000,
  camino: 70000,
  enTierra: false,
  ...cambios,
});

describe("el plan decidido antes de bajar", () => {
  it("se dice llegando a un destino por debajo de los mínimos, con su alternativo", () => {
    const d = new DecididoAntes();
    expect(d.paso(llegando())).toEqual({ campo: "GCXO", alterno: "GCTS" });
  });

  it("y una vez: el plan dicho no se repite", () => {
    const d = new DecididoAntes();
    expect(d.paso(llegando())).not.toBeNull();
    expect(d.paso(llegando({ falta: 20000 }))).toBeNull();
  });

  it("no se dice si la pista se va a ver: ni con la capa por encima de los mínimos ni sin capa", () => {
    const d = new DecididoAntes();
    expect(d.paso(llegando({ techo: ALTURA_DE_DECISION + 1 }))).toBeNull();
    expect(d.paso(llegando({ techo: null }))).toBeNull();
  });

  it("y un campo abierto no se da por contado: si el parte lo cierra a tiempo, se dice entonces", () => {
    const d = new DecididoAntes();
    expect(d.paso(llegando({ techo: 300 }))).toBeNull();
    expect(d.paso(llegando({ techo: 40, falta: 25000 }))).not.toBeNull();
  });

  it("sin alternativo no hay plan B que decidir", () => {
    const d = new DecididoAntes();
    expect(d.paso(llegando({ alterno: null }))).toBeNull();
    expect(d.paso(llegando({ alterno: "GCXO" }))).toBeNull();
  });

  it("ni volviendo al campo de salida, ni en tierra, ni sin destino", () => {
    const d = new DecididoAntes();
    expect(d.paso(llegando({ campo: "GCTS" }))).toBeNull();
    expect(d.paso(llegando({ enTierra: true }))).toBeNull();
    expect(d.paso(llegando({ campo: null }))).toBeNull();
  });

  it("se dice en el punto del ATIS, no antes", () => {
    const d = new DecididoAntes();
    expect(d.paso(llegando({ falta: SE_CUENTA_DESDE + 1, camino: 500000 }))).toBeNull();
    // En una ruta corta, pasada la parte del camino.
    expect(d.paso(llegando({ falta: 50000, camino: 70000 }))).toBeNull();
    expect(d.paso(llegando({ falta: 40000, camino: 70000 }))).not.toBeNull();
  });

  it("y llegando tarde ya no se dice: decidir con prisa es lo que esto evita", () => {
    const d = new DecididoAntes();
    expect(d.paso(llegando({ falta: YA_NO_SE_CUENTA }))).toBeNull();
    expect(d.paso(llegando({ falta: YA_NO_SE_CUENTA - 1 }))).toBeNull();
  });
});

describe("al irse al aire donde se decidió", () => {
  it("sin pista, se cumple: el alternativo es a donde se va", () => {
    const d = new DecididoAntes();
    d.paso(llegando());
    expect(d.alIrseAlAire("GCXO", 40)).toBe("GCTS");
  });

  it("una vez: cumplido el plan, el vuelo ya va a otro sitio", () => {
    const d = new DecididoAntes();
    d.paso(llegando());
    d.alIrseAlAire("GCXO", 40);
    expect(d.alIrseAlAire("GCXO", 40)).toBeNull();
  });

  it("sin plan dicho, la frustrada es la de siempre", () => {
    const d = new DecididoAntes();
    expect(d.alIrseAlAire("GCXO", 40)).toBeNull();
  });

  it("y si la capa subió y la pista se ve, tampoco: no hay plan B que cumplir", () => {
    const d = new DecididoAntes();
    d.paso(llegando());
    expect(d.alIrseAlAire("GCXO", 300)).toBeNull();
  });

  it("y en otro campo, tampoco", () => {
    const d = new DecididoAntes();
    d.paso(llegando());
    expect(d.alIrseAlAire("GCLP", 40)).toBeNull();
  });

  it("otro vuelo, otro plan", () => {
    const d = new DecididoAntes();
    d.paso(llegando());
    d.reiniciar();
    expect(d.alIrseAlAire("GCXO", 40)).toBeNull();
    expect(d.paso(llegando())).not.toBeNull();
  });
});

describe("en el juego", () => {
  const cuerpo = (() => {
    const i = fuenteDelJuego.indexOf("private decidirAntesDeBajar(): void {");
    expect(i).toBeGreaterThan(0);
    return fuenteDelJuego.slice(i, fuenteDelJuego.indexOf("\n  }\n", i));
  })();
  const frustrada = (() => {
    const i = fuenteDelJuego.indexOf('this.hechos.on("frustrada", () => {');
    expect(i).toBeGreaterThan(0);
    return fuenteDelJuego.slice(i, fuenteDelJuego.indexOf("\n    });\n", i));
  })();

  it("se mira cada vez que se mira el ATIS, detrás de la pista de hoy", () => {
    expect(fuenteDelJuego).toMatch(
      /this\.darElAtis\(\);\s*this\.contarLaPistaDeHoy\(\);\s*this\.decidirAntesDeBajar\(\);/,
    );
  });

  it("la cifra de los mínimos es la de la carta, 200 ft o 60 m, y no 197", () => {
    expect(cuerpo).toContain("Math.round(u.altitude(ALTURA_DE_DECISION) / 10) * 10");
    expect(Math.round((ALTURA_DE_DECISION * 3.28084) / 10) * 10).toBe(200);
    expect(Math.round(ALTURA_DE_DECISION / 10) * 10).toBe(60);
  });

  it("con la misma capa que mira la aproximación a los mínimos", () => {
    expect(cuerpo).toContain("techo: this.techoSobre(this.elCampo(destino.id))");
    expect(cuerpo).toContain("alterno: alterno?.id ?? null");
  });

  it("el dibujo, en los cuatro peldaños; la palabra y la frase con cifras, según la escalera", () => {
    expect(DIBUJOS["decidido-antes"]).toContain("<path");
    expect(cuerpo).toContain('this.hud.senal.mostrar("decidido-antes"');
    expect(cuerpo).toContain('t("palabra.decididoAntes")');
    expect(cuerpo).toContain('t("vuelo.decididoAntesConCifras"');
    for (const clave of [
      "vuelo.decididoAntes",
      "palabra.decididoAntes",
      "vuelo.decididoAntesConCifras",
      "vuelo.decididoCumplido",
    ])
      expect(hayTexto(clave), clave).toBe(true);
  });

  it("la voz es la de la instructora, una vez y solo en los tres de abajo; en el de cabina no habla nadie más", () => {
    expect(cuerpo).toContain('this.explicarUnaVez("vuelo.decididoAntes")');
    expect(cuerpo).not.toMatch(/this\.(?:torre|quienVuela|porRadio|instructor|cantar)\b/);
    expect(PELDANOS.filter((p) => laInstructoraLoExplica(p))).toEqual(["dibujo", "palabra", "cifra"]);
  });

  it("ni de pasaje ni con la mano de Jazlyn, donde la llegada no es de quien juega", () => {
    expect(cuerpo).toMatch(/if \(this\.dePasaje \|\| this\.manoDeJazlyn\) return;/);
  });

  it("la frustrada que cumple lo decidido se felicita diciéndolo y pasa la flecha al alternativo", () => {
    expect(frustrada).toContain("this.decididoAntes.alIrseAlAire(campo.id, this.techoSobre(campo))");
    expect(frustrada).toMatch(/this\.desvioId = alAlterno === this\.destinoId \? null : alAlterno;/);
    expect(frustrada).toContain('this.avisoCon("vuelo.decididoCumplido", "palabra.bien")');
    // La del primer oficial va antes: si se fue porque él lo dijo, eso es lo que se reconoce.
    expect(frustrada.indexOf("primerOficial.escuchado")).toBeLessThan(
      frustrada.indexOf("vuelo.decididoCumplido"),
    );
  });

  it("y otro vuelo lo vuelve a mirar", () => {
    expect(fuenteDelJuego).toMatch(/this\.laPistaDeHoy\.reiniciar\(\);\s*this\.decididoAntes\.reiniciar\(\);/);
  });
});

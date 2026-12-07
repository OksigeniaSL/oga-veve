/**
 * **Cada vuelo empieza con la radio de cero** (H183): la dependencia de
 * partida, la sintonía y la radio de hablar se ponen donde está el avión, sin
 * relevo; y en los dos peldaños de abajo el relevo a un AFIS y desde él se
 * cuenta con frases que no nombran una torre que no hay.
 *
 * Las cifras van **copiadas aquí de su AIP**, para que la prueba falle si
 * alguien las cambia sin mirar: Los Rodeos, AD 2-GCXO-9 (TWR 118.700, APP
 * 124.800); La Gomera, AD 2-GCGM-7 (AFIS 118.375) y su carta de área AD 2-GCGM
 * ARR/DEP 1.1 (Tenerife Sur APP 127.700); La Palma, AD 2-GCLA-8 (TWR 118.900,
 * Canarias APP 126.100); Pilar, SGPI AD 2.8-7 (AFIS 122.0), y el ACC Asunción,
 * SGAS AD 2.1-7 (128.4).
 */
import { describe, expect, it } from "vitest";
import juego from "../game.ts?raw";
import { dependenciaDe, type DondeEscucha } from "./dependencia";
import { radioAlEmpezar } from "./radio-al-empezar";
import { loQueDiceElRelevo, relevoEnCasa, relevoQueSobra } from "./relevo-de-frecuencia";
import { ES_PY } from "../i18n/es-PY";
import { EN } from "../i18n/en";

/** El cuerpo de un método de `game.ts`, de su firma a la llave que lo cierra. */
function cuerpoDe(firma: RegExp): string {
  const m = firma.exec(juego);
  if (!m) return "";
  let hondo = 0;
  const desde = juego.indexOf("{", m.index + m[0].length - 1);
  for (let i = desde; i < juego.length; i++) {
    if (juego[i] === "{") hondo++;
    else if (juego[i] === "}" && --hondo === 0) return juego.slice(desde, i + 1);
  }
  return "";
}

describe("la radio con la que empieza un vuelo, la de su sitio", () => {
  it("en tierra o en la zona de la torre, la del campo: su torre o su AFIS y su aproximación preparada", () => {
    expect(radioAlEmpezar("tierra", { salida: "GCXO", aqui: "GCXO" })).toEqual({
      sintonizado: null,
      radio: { activa: "118.700", reserva: "124.800" },
    });
    expect(radioAlEmpezar("torre", { salida: "GCXO", aqui: "GCGM" })).toEqual({
      sintonizado: null,
      radio: { activa: "118.375", reserva: "127.700" },
    });
  });

  it("en el aire cerca de La Gomera viniendo de Los Rodeos, la de Tenerife Sur, como la deja el vuelo entero", () => {
    const r = radioAlEmpezar("aproximacion", { salida: "GCXO", aqui: "GCGM" });
    expect(r.radio).toEqual({ activa: "127.700", reserva: "124.800" });
    expect(r.sintonizado).toEqual({ dice: "contact Tenerife Sur approach", cifra: "127.700" });
  });

  it("saliendo de La Palma, Canarias approach en la 126.100, y la ruta no da otro relevo que no dice nada", () => {
    const r = radioAlEmpezar("salida", { salida: "GCLA", aqui: "GCLA" });
    expect(r.radio).toEqual({ activa: "126.100", reserva: "118.900" });
    expect(relevoQueSobra(r.sintonizado, { dice: loQueDiceElRelevo("tma", "GCLA"), cifra: null })).toBe(true);
    // Y en ruta entre islas, sin cifra publicada, la radio se queda con la última que la tenía.
    expect(radioAlEmpezar("tma", { salida: "GCLA", aqui: "GCLA" }).radio).toEqual(r.radio);
  });

  it("fuera de Asunción, en Paraguay, Asunción Control en la 128.4", () => {
    const r = radioAlEmpezar("control", { salida: "SGAS", aqui: "SGPI" });
    expect(r.radio.activa).toBe("128.4");
    expect(r.sintonizado).toEqual({ dice: "contact Asunción control", cifra: "128.4" });
  });

  it("la dependencia de partida no lleva la holgura de la zona del vuelo de antes", () => {
    // A diez millas y media, en el aire: con «tierra» de antes seguía siendo la torre.
    const aqui: DondeEscucha = {
      fase: "en-vuelo",
      enTierra: false,
      millas: 10.5,
      pies: 3000,
      esElDeSalida: false,
      esElDeLlegada: true,
      oaci: "GCGM",
      altitud: 3000,
      millasA: () => 200,
    };
    expect(dependenciaDe(aqui, "tierra")).toBe("torre");
    expect(dependenciaDe(aqui, null)).toBe("aproximacion");
  });
});

describe("y en el juego, en un solo sitio", () => {
  const deCero = cuerpoDe(/private radioDeCero\(\): void /);

  it("`radioDeCero` deja sin empezar la dependencia, la sintonía y la radio de hablar", () => {
    expect(deCero).toContain("this.dependencia = null;");
    expect(deCero).toContain("this.dependenciaDelRelevo = null;");
    expect(deCero).toContain("this.sintonizado = null;");
    expect(deCero).toContain("this.radioDeHablar = SIN_SINTONIZAR;");
  });

  it("lo llaman el vuelo nuevo y el salto, que es donde el banco arrancaba la vuelta en el aire", () => {
    expect(cuerpoDe(/private empezarUnVueloNuevo\(\): void /)).toContain("this.radioDeCero();");
    expect(cuerpoDe(/\n {2}colocadoParaBanco\(\): void /)).toContain("this.radioDeCero();");
  });

  it("el primer paso sin empezar pone la radio donde está el avión, y no da relevo", () => {
    const oir = cuerpoDe(/private oirElCampo\(dt: number\): void /);
    expect(oir).toMatch(
      /if \(previa === null\) this\.empezarLaRadio\(this\.dependencia\);\s*else if \(previa !== this\.dependencia\) this\.relevoDeFrecuencia\(/,
    );
    expect(cuerpoDe(/private empezarLaRadio\(donde: Dependencia\): void /)).toContain(
      "radioAlEmpezar(donde, this.camposDelRelevo())",
    );
  });
});

describe("en los dos de abajo, el AFIS también se cuenta, sin nombrar la torre", () => {
  it("al dejar la zona de un AFIS y al llegar a la de otro, sus frases", () => {
    expect(relevoEnCasa("torre", "salida", true)).toEqual({ vuelve: false, clave: "vuelo.radio.otraFrecuenciaAfis" });
    expect(relevoEnCasa("torre", "control", true)).toEqual({ vuelve: false, clave: "vuelo.radio.otraFrecuenciaAfis" });
    expect(relevoEnCasa("aproximacion", "torre", true)).toEqual({ vuelve: true, clave: "vuelo.radio.otraVezAfis" });
    expect(relevoEnCasa("control", "torre", true)).toEqual({ vuelve: true, clave: "vuelo.radio.otraVezAfis" });
  });

  it("con torre, las de siempre; y de la salida a la ruta, nada", () => {
    expect(relevoEnCasa("torre", "salida", false)?.clave).toBe("vuelo.radio.otraFrecuencia");
    expect(relevoEnCasa("aproximacion", "torre", false)?.clave).toBe("vuelo.radio.otraVezLaTorre");
    expect(relevoEnCasa("salida", "tma", true)).toBeNull();
    expect(relevoEnCasa("tma", "aproximacion", true)).toBeNull();
  });

  it("las frases del AFIS no dicen «torre» donde no la hay, ni «tower»", () => {
    for (const clave of ["vuelo.radio.otraFrecuenciaAfis", "vuelo.radio.otraVezAfis"] as const) {
      expect(ES_PY[clave], clave).toBeTruthy();
      expect(EN[clave], clave).toBeTruthy();
      // «no hay torre» sí: lo que no puede es decir que se oye o que se deja de oír.
      expect(ES_PY[clave].replace("no hay torre", ""), clave).not.toMatch(/torre/i);
      expect((EN[clave] ?? "").replace("no tower", ""), clave).not.toMatch(/tower/i);
    }
  });

  it("el juego ya no calla el AFIS en casa: se lo pasa a `relevoEnCasa`", () => {
    const relevo = cuerpoDe(/private relevoDeFrecuencia\(/);
    expect(relevo).not.toMatch(/if \(esAfis\(campo\)\) return;/);
    expect(relevo).toContain("relevoEnCasa(antes, ahora, esAfis(campo))");
  });
});

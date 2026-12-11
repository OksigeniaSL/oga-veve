/**
 * **El botón de cambio de la radio de hablar, y la activa en otra** (H192).
 *
 * Un toque intercambia la activa y la reserva. Con la activa en otra que la de
 * la dependencia que te lleva, lo que dice no se oye: se guarda, el turno no
 * se rompe, al volver se dice, y si no se vuelve, el control llama por la que
 * tenés puesta pasado su tope. El modelo y la voz se prueban de verdad; el
 * cableado de `game.ts`, que no se monta sin navegador, por su texto, como en
 * `la-radio-de-hablar.test.ts`.
 */
import { describe, expect, it } from "vitest";
import juego from "./game.ts?raw";
import tablero from "./ui/tablero.ts?raw";
import placa from "./world/placa-de-cabina.ts?raw";
import { Boca } from "./audio/boca";
import { InstructorGrabado, type Altavoz } from "./audio/instructor-grabado";
import type { Instructor } from "./audio/instructor";
import { LA_TORRE_SE_DA_CUENTA } from "./flight/fallo-de-radio";
import { LoQueNoSeOye, alRelevo, cambiar, enOtra, radioAlSalir } from "./flight/radio-de-hablar";
import { radioDeHablar } from "./ui/tablero";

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

/** Un altavoz de mentira: apunta lo que toca y deja acabar o cortar. */
class Grabadora implements Altavoz {
  tocadas = 0;
  private acabar: (() => void) | null = null;
  async decodificar(bytes: ArrayBuffer): Promise<AudioBuffer | null> {
    return { duration: bytes.byteLength / 1000 } as AudioBuffer;
  }
  encadenarVoz(_piezas: readonly AudioBuffer[], alAcabar: () => void): (() => void) | null {
    this.tocadas++;
    this.acabar = alAcabar;
    return () => {
      const a = this.acabar;
      this.acabar = null;
      a?.();
    };
  }
  terminar(): void {
    const a = this.acabar;
    this.acabar = null;
    a?.();
  }
}

/** Y la voz del navegador, que apunta lo que dice. */
class Suplente implements Instructor {
  dichas: string[] = [];
  disponible = true;
  hablando = false;
  decir(texto: string): void {
    this.dichas.push(texto);
  }
  callar(): void {}
}

const nuevaBoca = (): Boca => new Boca({ ahora: () => Date.now(), cancelar: () => {} });

describe("el botón de cambio", () => {
  it("intercambia la activa y la reserva, y otro toque las deja como estaban", () => {
    const enTierra = radioAlSalir("118.700", "120.300");
    const tocado = cambiar(enTierra);
    expect(tocado).toEqual({ activa: "120.300", reserva: "118.700" });
    expect(cambiar(tocado)).toEqual(enTierra);
  });

  it("con la activa en otra que la de quien te lleva, está en otra; de vuelta, no", () => {
    const r = radioAlSalir("118.700", "120.300");
    expect(enOtra(r, "118.700")).toBe(false);
    expect(enOtra(cambiar(r), "118.700")).toBe(true);
    expect(enOtra(cambiar(cambiar(r)), "118.700")).toBe(false);
    // Sin dependencia con cifra no hay con qué comparar.
    expect(enOtra(cambiar(r), null)).toBe(false);
  });

  it("está en la ventanilla COM del cuadro, con diana de dedo y por el mando de la radio", () => {
    const svg = radioDeHablar();
    expect(svg).toContain('data-radio-mando="com"');
    expect(svg).toContain("tablero__com-boton");
    expect(tablero).toMatch(/El botón de cambio se toca/);
  });

  it("y en la de la cabina en 3D, que se toca por la COM y no por el transpondedor", () => {
    expect(placa).toMatch(/tocada\(x, y, camara\) \{/);
    expect(placa).toContain("uv.x >= ANCHO_XPDR / ANCHO_CHAPA");
    expect(cuerpoDe(/private pulsarElMando\(x: number, y: number\): void /)).toContain(
      "this.aircraftMesh.radioDeHablar?.tocada(x, y, this.camera)",
    );
  });

  it("el mando `com` del cuadro aprieta el mismo botón, con su clic", () => {
    expect(juego).toMatch(/mando === "com"\s*\?\s*this\.cambiarLaRadioDeHablar\(\)/);
    const boton = cuerpoDe(/  cambiarLaRadioDeHablar\(\): void /);
    expect(boton).toContain("this.radioDeHablar = cambiar(this.radioDeHablar);");
    expect(boton).toContain('this.audio.ruidoDeLaCarta("clic")');
  });
});

describe("lo que no se oye con la activa en otra", () => {
  it("se guarda en orden y se suelta entero al volver", () => {
    const cola = new LoQueNoSeOye();
    const dicho: string[] = [];
    cola.guardar(10, () => dicho.push("cleared to land"));
    cola.guardar(12, () => dicho.push("colación"));
    expect(cola.cuantas).toBe(2);
    for (const otraVez of cola.soltar()) otraVez();
    expect(dicho).toEqual(["cleared to land", "colación"]);
    expect(cola.cuantas).toBe(0);
  });

  it("con tope: pasado el de la torre que se da cuenta, el control llama por la puesta", () => {
    const cola = new LoQueNoSeOye();
    expect(cola.teLlamanPorLaPuesta(1000)).toBe(false);
    cola.guardar(100, () => {});
    cola.guardar(110, () => {});
    expect(cola.teLlamanPorLaPuesta(100 + LA_TORRE_SE_DA_CUENTA - 0.1)).toBe(false);
    // Contado desde lo primero que no se oyó, no desde lo último.
    expect(cola.teLlamanPorLaPuesta(100 + LA_TORRE_SE_DA_CUENTA)).toBe(true);
    cola.soltar();
    expect(cola.teLlamanPorLaPuesta(100_000)).toBe(false);
  });

  it("la torre no suena con la puerta cerrada, y al volver suena entera y avisa", () => {
    const suplente = new Suplente();
    const torre = new InstructorGrabado(new Grabadora(), suplente, nuevaBoca(), undefined, true);
    const guardadas: (() => void)[] = [];
    let enOtraFrecuencia = true;
    torre.retenSi = (otraVez) => {
      if (!enOtraFrecuencia) return false;
      guardadas.push(otraVez);
      return true;
    };
    const oido: string[] = [];
    torre.decir("Echo Charlie, cleared to land", "torre.clearedToLand", "mando", undefined, (q) => oido.push(q));
    expect(suplente.dichas).toEqual([]);
    expect(guardadas).toHaveLength(1);
    // Quien espera saber si sonó sigue esperando: no se le dice que se cayó.
    expect(oido).toEqual([]);
    enOtraFrecuencia = false;
    for (const otraVez of guardadas.splice(0)) otraVez();
    expect(suplente.dichas).toEqual(["Echo Charlie, cleared to land"]);
    expect(oido).not.toContain("se-cae");
  });

  it("lo que sonaba al apretar el botón se corta sin avisar del corte y se guarda entero", async () => {
    const altavoz = new Grabadora();
    const torre = new InstructorGrabado(altavoz, new Suplente(), nuevaBoca(), undefined, true);
    const antes = globalThis.fetch;
    globalThis.fetch = (async (ruta: unknown) =>
      String(ruta).endsWith("manifiesto.json")
        ? new Response(
            JSON.stringify({
              version: 1,
              voz: "torre",
              idioma: "en",
              piezas: { cleared: { ms: 500 } },
              recetas: { "torre.clearedToLand": ["cleared"] },
            }),
          )
        : new Response(new ArrayBuffer(64))) as typeof fetch;
    // @ts-expect-error sin Cache API en las pruebas
    globalThis.caches = undefined;
    // Con su pieza ya descodificada: lo que se prueba es el corte, no la carga.
    await torre.cargar(["torre"], "data/voces", () => "probably", true, new Set(["torre"]));
    globalThis.fetch = antes;
    const oido: string[] = [];
    torre.decir("cleared to land", "torre.clearedToLand", "mando", undefined, (q) => oido.push(q));
    expect(altavoz.tocadas).toBe(1);
    expect(oido).toEqual(["empieza"]);
    const otraVez = torre.guardarLoQueSuena();
    expect(otraVez).not.toBeNull();
    expect(torre.hablando).toBe(false);
    expect(oido).toEqual(["empieza"]);
    otraVez!();
    expect(altavoz.tocadas).toBe(2);
    altavoz.terminar();
    expect(oido).toEqual(["empieza", "empieza", "acaba"]);
    // Sin nada sonando no hay nada que guardar.
    expect(torre.guardarLoQueSuena()).toBeNull();
  });
});

describe("la activa en otra, cableada en el juego", () => {
  it("la puerta está en las tres voces de la radio y en su tira", () => {
    for (const quien of ["torre", "quienVuela", "otroAvion", "hud"])
      expect(juego).toContain(`this.${quien}.retenSi = retener;`);
  });

  it("guardar no rompe el turno: ni deja de oír el campo ni quita el permiso", () => {
    const retener = cuerpoDe(/private retenerEnLaQueNoEs\(otraVez: \(\) => void\): boolean /);
    expect(retener).toContain("this.loQueNoSeOye.guardar(");
    expect(retener).not.toContain("dejarDeOir");
    expect(retener).not.toContain("permisoDeAterrizar");
    expect(retener).not.toContain("turno");
  });

  it("la instructora lo cuenta una vez, en Taguató y con su grabación", () => {
    const retener = cuerpoDe(/private retenerEnLaQueNoEs\(otraVez: \(\) => void\): boolean /);
    expect(retener).toContain('"vuelo.radio.enOtra"');
    expect(retener).toContain("!this.laQueNoEsContada");
    expect(retener).toContain("!calcosDe(this.tier.avisos).radio");
    expect(retener).toContain("this.instructor.vozDe(clave)");
    expect(juego).toContain("this.laQueNoEsContada = false;");
  });

  it("al volver se dice lo que esperaba, y cada paso mira el tope", () => {
    const vigilar = cuerpoDe(/private vigilarLaQueNoEs\(\): void /);
    expect(vigilar).toContain("return this.volverALaBuena();");
    expect(vigilar).toContain("teLlamanPorLaPuesta(this.relojDelJuego)");
    expect(vigilar).toContain("this.llamarPorLaPuesta();");
    expect(juego).toMatch(/this\.oirElCampo\(dt\);\s*\/\/[^\n]*\n\s*this\.vigilarLaQueNoEs\(\);/);
    expect(cuerpoDe(/  cambiarLaRadioDeHablar\(\): void /)).toContain("return this.volverALaBuena();");
  });

  it("la llamada por la puesta se oye, y la radio vuelve a la buena con su relevo", () => {
    const llamar = cuerpoDe(/private llamarPorLaPuesta\(\): void /);
    expect(llamar).toContain("this.porLaPuesta = true;");
    expect(llamar).toContain("comoSeDiceElRelevo(");
    expect(llamar).toContain("this.radioDeHablar = alRelevo(this.radioDeHablar, buena);");
    // Lo que hace `alRelevo` con la activa en otra: la buena, a la activa.
    expect(alRelevo({ activa: "120.300", reserva: "118.700" }, "118.700")).toEqual({
      activa: "118.700",
      reserva: "120.300",
    });
  });

  it("la de quien te lleva la ponen el campo al empezar y el relevo con cifra, y un vuelo nuevo la borra", () => {
    expect(cuerpoDe(/private empezarLaRadio\(donde: Dependencia\): void /)).toContain(
      "this.laDeQuienTeLleva = r.radio.activa;",
    );
    expect(cuerpoDe(/private relevoConSuCifra\(/)).toContain("if (enRadio) this.laDeQuienTeLleva = f!.cifra;");
    const deCero = cuerpoDe(/private radioDeCero\(\): void /);
    expect(deCero).toContain("this.laDeQuienTeLleva = null;");
    expect(deCero).toContain("this.loQueNoSeOye.vaciar();");
  });
});

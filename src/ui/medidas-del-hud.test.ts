import { describe, expect, it } from "vitest";
import hoja from "../style.css?raw";
import hud from "./hud.ts?raw";
import escala from "./escala.ts?raw";
import senal from "./senal.ts?raw";
import { LECTORES, escribirMedidas, ponerLasMedidas, type Medida } from "./medidas-del-hud";

/*
 * **Las medidas del HUD, en quien las lee** (#198, ADR 0028, H297).
 *
 * Escritas en la raíz, cada una rehacía el estilo de los 1.219 elementos del
 * HUD; escritas en quien las lee, el de unas pocas cajas. Eso solo funciona si
 * la lista de quién lee qué es la de la hoja: una regla nueva que lea una medida
 * en otra caja se quedaría con lo de antes de la primera medida, sin que nada
 * fallase. Así que la lista se saca aquí de la hoja y se compara.
 */
const sinComentarios = hoja.replace(/\/\*[\s\S]*?\*\//g, "");
const reglas = [...sinComentarios.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
  selector: (m[1] ?? "").trim().replace(/\s+/g, " "),
  cuerpo: m[2] ?? "",
}));

/** Parte por las comas de fuera de los paréntesis. */
function partir(texto: string): string[] {
  const trozos: string[] = [];
  let hondo = 0;
  let desde = 0;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (c === "(") hondo++;
    else if (c === ")") hondo--;
    else if (c === "," && hondo === 0) {
      trozos.push(texto.slice(desde, i));
      desde = i + 1;
    }
  }
  trozos.push(texto.slice(desde));
  return trozos.map((t) => t.trim());
}

/** Quita los paréntesis de las pseudoclases, con lo que lleven dentro. */
function sinParentesis(texto: string): string {
  let fuera = "";
  let hondo = 0;
  for (const c of texto) {
    if (c === "(") hondo++;
    else if (c === ")") hondo--;
    else if (hondo === 0) fuera += c;
  }
  return fuera;
}

/**
 * La caja a la que se aplica cada selector de la lista: su último compuesto,
 * sin las pseudoclases. Un `:is(…)` solo al final son las de dentro.
 */
function sujetos(selector: string): string[] {
  return partir(selector).flatMap((s) => {
    let hondo = 0;
    let desde = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i] ?? "";
      if (c === "(") hondo++;
      else if (c === ")") hondo--;
      else if (hondo === 0 && /[\s>+~]/.test(c)) desde = i + 1;
    }
    const ultimo = s.slice(desde);
    if (ultimo.startsWith(":is(") && ultimo.endsWith(")")) return sujetos(ultimo.slice(4, -1));
    return [sinParentesis(ultimo).replace(/:[\w-]+/g, "")];
  });
}

const lee = (valor: string, v: string): boolean => new RegExp(`var\\(${v}[,)\\s]`).test(valor);

/** Las variables que la hoja arma con cada medida, y la medida de la que sale cada una. */
const salenDe = new Map<string, Set<Medida>>(
  (Object.keys(LECTORES) as Medida[]).map((m) => [m, new Set([m])]),
);
for (let antes = -1; antes !== [...salenDe.values()].reduce((n, s) => n + s.size, 0); ) {
  antes = [...salenDe.values()].reduce((n, s) => n + s.size, 0);
  for (const r of reglas)
    for (const [, nombre = "", valor = ""] of r.cuerpo.matchAll(/(--[\w-]+)\s*:([^;}]*)/g))
      for (const [v, medidas] of [...salenDe])
        if (lee(`${valor})`, v)) {
          const s = salenDe.get(nombre) ?? new Set<Medida>();
          for (const m of medidas) s.add(m);
          salenDe.set(nombre, s);
        }
}
const derivadas = [...salenDe.keys()].filter((v) => !(v in LECTORES));

/** Las cajas que usan `v` en una propiedad de verdad, no para armar otra variable. */
function usanEn(v: string): Set<string> {
  const cajas = new Set<string>();
  for (const r of reglas)
    for (const [, prop = "", valor = ""] of r.cuerpo.matchAll(/([\w-]+)\s*:([^;}]*)/g))
      if (!prop.startsWith("--") && lee(`${valor})`, v)) for (const s of sujetos(r.selector)) cajas.add(s);
  return cajas;
}

/** Las cajas donde se arma `v`. */
function seArmaEn(v: string): Set<string> {
  const cajas = new Set<string>();
  for (const r of reglas)
    if (new RegExp(`(^|[;\\s])${v}\\s*:`).test(r.cuerpo)) for (const s of sujetos(r.selector)) cajas.add(s);
  return cajas;
}

const esLaRaiz = (sujeto: string): boolean => /^(\.hud(\.hud--[\w-]+)*|:root|html|body)$/.test(sujeto);

describe("las medidas del HUD, en quien las lee", () => {
  it("sabe sacar la caja de un selector", () => {
    expect(sujetos('.hud .hud__abajo > [data-hud="hint"]')).toEqual(['[data-hud="hint"]']);
    expect(sujetos(".hud.hud--cabina :is(.rincon, .hud__abajo > .aviso-hud)")).toEqual([".rincon", ".aviso-hud"]);
    expect(sujetos(".hud:is(:has(.x:not(:empty)), .hay-subtitulo) .torre, .hud.hud--cabina")).toEqual([
      ".torre",
      ".hud.hud--cabina",
    ]);
    expect(sujetos(".hud:not(.hud--cabina)")).toEqual([".hud"]);
  });

  it("la hoja arma variables con las medidas, y las encuentra", () => {
    expect(derivadas).toEqual(
      expect.arrayContaining(["--aparte-arriba", "--franja", "--lee-izquierda", "--lee-derecha", "--debajo-del-rincon"]),
    );
  });

  it("cada medida se escribe justo en las cajas que la usan, contando las variables que salen de ella", () => {
    const cuenta = (m: Medida): string[] =>
      [...new Set(LECTORES[m].flatMap((s) => sujetos(s)))].sort();
    for (const m of Object.keys(LECTORES) as Medida[]) {
      const usan = new Set<string>();
      for (const [v, medidas] of salenDe) if (medidas.has(m)) for (const c of usanEn(v)) usan.add(c);
      expect([m, [...usan].sort()]).toEqual([m, cuenta(m)]);
    }
  });

  it("ninguna cuenta con las medidas se hace en la raíz, que ya no las tiene", () => {
    for (const v of derivadas) expect([v, [...seArmaEn(v)].filter(esLaRaiz)]).toEqual([v, []]);
  });

  it("y cada caja que usa una de esas cuentas la arma ella", () => {
    for (const v of derivadas) {
      const armada = seArmaEn(v);
      expect([v, [...usanEn(v)].filter((c) => !armada.has(c))]).toEqual([v, []]);
    }
  });

  it("el HUD no escribe ninguna medida a mano en la raíz", () => {
    for (const fuente of [hud, escala, senal])
      for (const m of Object.keys(LECTORES)) expect(fuente).not.toMatch(new RegExp(`(set|remove)Property\\(\\s*"${m}"`));
  });
});

/** Un HUD de mentira: cada caja sabe a qué selectores de la lista responde. */
function cajaDeMentira(responde: readonly string[]) {
  const estilo = new Map<string, string>();
  return {
    matches: (s: string) => responde.includes(s),
    style: {
      setProperty: (n: string, v: string) => void estilo.set(n, v),
      removeProperty: (n: string) => void estilo.delete(n),
    },
    estilo,
  };
}

describe("escribirMedidas", () => {
  const subtitulo = '.hud__abajo > [data-hud="hint"]';
  const torre = cajaDeMentira([".torre"]);
  const hint = cajaDeMentira([subtitulo]);
  const cuadro = cajaDeMentira([".cuadro"]);
  const raiz = {
    ...cajaDeMentira([]),
    querySelectorAll: () => [torre, hint, cuadro],
  };
  const comoRaiz = raiz as unknown as HTMLElement;

  it("escribe cada medida solo en quien la lee, y nunca en la raíz", () => {
    escribirMedidas(comoRaiz, { "--arriba-alto": "60px", "--columna-ancho": "132px" });
    expect(torre.estilo.get("--arriba-alto")).toBe("60px");
    expect(hint.estilo.get("--arriba-alto")).toBe("60px");
    expect(cuadro.estilo.has("--arriba-alto")).toBe(false);
    expect(cuadro.estilo.get("--columna-ancho")).toBe("132px");
    expect(torre.estilo.has("--columna-ancho")).toBe(false);
    expect(raiz.estilo.size).toBe(0);
  });

  it("y con `null` la quita", () => {
    escribirMedidas(comoRaiz, { "--rincon-izquierda": "400px" });
    expect(torre.estilo.get("--rincon-izquierda")).toBe("400px");
    escribirMedidas(comoRaiz, { "--rincon-izquierda": null });
    expect(torre.estilo.has("--rincon-izquierda")).toBe(false);
  });

  it("a un lector que nace después le da lo medido hasta ahora", () => {
    const llamada = cajaDeMentira([".llamada"]);
    ponerLasMedidas(comoRaiz, llamada as unknown as HTMLElement);
    expect(llamada.estilo.get("--arriba-alto")).toBe("60px");
    expect(llamada.estilo.has("--columna-ancho")).toBe(false);
  });
});

/**
 * Lee un perfil de CPU (`.cpuprofile`, el que deja `OGA_PERFIL` en
 * `verificar-rendimiento.mjs`) y dice qué se lleva el tiempo: por función,
 * propio y con lo que llama, y por fichero, que en este juego es casi lo mismo
 * que por sistema.
 *
 * Con dos perfiles, los pone lado a lado y ordena por la diferencia: es como
 * se contesta «qué tiene de más la tirada mala» sin suponerlo.
 *
 * Con `OGA_DENTRO=unPaso`, además, lo que cuelga de esa función repartido por
 * la llamada de justo debajo: el paso del juego, por sistema.
 *
 * Uso: `node scripts/leer-perfil.mjs malo.cpuprofile [bueno.cpuprofile]`
 */
import { readFileSync } from "node:fs";

const N = Number(process.env.OGA_FILAS ?? 30);
const DENTRO = process.env.OGA_DENTRO ?? "";

function leer(ruta) {
  const p = JSON.parse(readFileSync(ruta, "utf8"));
  const porId = new Map(p.nodes.map((n) => [n.id, n]));
  const padre = new Map();
  for (const n of p.nodes) for (const h of n.children ?? []) padre.set(h, n.id);
  const nombre = (n) => {
    const f = n.callFrame;
    const url = f.url.replace(/^.*?\/(src|node_modules)\//, "$1/").replace(/\?.*$/, "");
    return `${f.functionName || "(anónima)"} ${url}:${f.lineNumber + 1}`;
  };
  const fichero = (n) =>
    n.callFrame.url.replace(/^.*?\/(src|node_modules)\//, "$1/").replace(/\?.*$/, "") ||
    n.callFrame.functionName;
  const propio = new Map();
  const total = new Map();
  const porFichero = new Map();
  /** Con `OGA_DENTRO=<función>`, lo que cuelga de ella, por la llamada de justo debajo. */
  const dentro = new Map();
  let todo = 0;
  const sumar = (m, k, v) => m.set(k, (m.get(k) ?? 0) + v);
  for (let i = 0; i < p.samples.length; i++) {
    const dt = (p.timeDeltas[i + 1] ?? 0) / 1000;
    const n = porId.get(p.samples[i]);
    if (!n) continue;
    todo += dt;
    sumar(propio, nombre(n), dt);
    sumar(porFichero, fichero(n), dt);
    const vistos = new Set();
    let hijo = null;
    for (let id = n.id; id !== undefined; id = padre.get(id)) {
      const k = nombre(porId.get(id));
      if (DENTRO && porId.get(id).callFrame.functionName === DENTRO && !vistos.has(k)) {
        sumar(dentro, hijo ?? "(propio)", dt);
        vistos.add(k);
        continue;
      }
      hijo = k;
      if (vistos.has(k)) continue;
      vistos.add(k);
      sumar(total, k, dt);
    }
  }
  return { todo, propio, total, porFichero, dentro };
}

const [a, b] = process.argv.slice(2).map(leer);
const tabla = (titulo, ma, mb) => {
  const claves = new Set([...ma.keys(), ...(mb?.keys() ?? [])]);
  const filas = [...claves].map((k) => [k, ma.get(k) ?? 0, mb?.get(k) ?? 0]);
  filas.sort((x, y) => (mb ? y[1] - y[2] - (x[1] - x[2]) : y[1] - x[1]));
  console.log(`\n## ${titulo}${mb ? " (a · b · a−b, ms)" : " (ms)"}`);
  for (const [k, va, vb] of filas.slice(0, N))
    console.log(
      `${va.toFixed(1).padStart(9)}${mb ? `${vb.toFixed(1).padStart(9)}${(va - vb).toFixed(1).padStart(9)}` : ""}  ${k}`,
    );
};
console.log(`muestreado: a ${a.todo.toFixed(0)} ms${b ? ` · b ${b.todo.toFixed(0)} ms` : ""}`);
tabla("por fichero, propio", a.porFichero, b?.porFichero);
tabla("por función, propio", a.propio, b?.propio);
tabla("por función, con lo que llama", a.total, b?.total);
if (DENTRO) tabla(`dentro de ${DENTRO}, por la llamada de debajo`, a.dentro, b?.dentro);

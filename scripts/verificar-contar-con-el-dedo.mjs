/**
 * **Contar las filas con Ara tocando la pantalla** (#81, H231), en el
 * navegador: el vuelo de pasaje desde el puesto hasta que la demostración
 * sigue con el equipo, en una tablet y en un teléfono tumbado, con el dedo.
 *
 * Cuatro pasadas: en cada pantalla, una tocando y otra sin tocar. Tocando, el
 * dedo cae donde está el aro suave —el respaldo de la fila siguiente—, con
 * un toque de verdad (`touchscreen.tap`), así que si algo de la pantalla se
 * pusiera delante del lienzo el toque no llegaría y el banco lo diría. El
 * primero, en cuanto sale el aro, con la tripulación todavía hablando; los
 * demás, cuando la mano de Ara ya está en la fila tocada antes. En la tablet
 * se cuentan las nueve; en el teléfono, tres, y se deja de tocar, que es lo
 * que hace un niño que se cansa.
 *
 * Qué mira:
 * - que la tripulación pide contar y Ara cuenta las nueve en su orden, y la
 *   frase del final, sin que nadie hable en medio y sin pisarse;
 * - tocando, que cada toque cuenta una fila —la del aro— y que el número
 *   suena detrás de su toque, con la mano de Ara en ese respaldo; y que al
 *   dejar de tocar Ara acaba sola;
 * - sin tocar, que no hay toques y Ara cuenta sola, como siempre;
 * - que el aro está en la pantalla mientras se cuenta, y se va al acabar.
 *
 * `OGA_GPU=1` con la tarjeta de verdad; `OGA_FOTOS=carpeta` saca las fotos y
 * deja la traza de cada pasada en `traza-<pasada>.json`.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium, devices } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5398);
const FOTOS = process.env.OGA_FOTOS ?? null;
if (FOTOS) mkdirSync(FOTOS, { recursive: true });
const VECES = Number(process.env.OGA_VECES ?? 12);

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false }, logLevel: "warn" });
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args:
    process.env.OGA_GPU === "1"
      ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
      : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"],
});

const resultados = [];
const comprobar = (nombre, ok, detalle = "") => resultados.push({ nombre, ok: !!ok, detalle });

const renderer = (page) =>
  page.evaluate(() => {
    const c = document.querySelector("#lienzo");
    const gl = c?.getContext("webgl2") ?? c?.getContext("webgl");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "desconocido";
  });

async function foto(page, nombre) {
  if (!FOTOS) return null;
  const r = await renderer(page);
  const corto = /swiftshader/i.test(r) ? "swiftshader" : /intel/i.test(r) ? "intel" : /nvidia/i.test(r) ? "nvidia" : "otro";
  const ruta = `${FOTOS}/contar-${nombre}-${corto}.png`;
  await page.screenshot({ path: ruta });
  console.log(`  foto ${ruta}  —  ${r}`);
  return ruta;
}

const ES_NUMERO = /^inicio\.ara\.pasaje\.fila\.(\d+)$/;
const PIDE = "inicio.tripulacion.pasaje.demo.filas";
const FIN = "inicio.ara.pasaje.filasContadas";

const PANTALLAS = {
  tablet: { viewport: { width: 1024, height: 600 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1.5 },
  telefono: { ...devices["Pixel 7 landscape"], hasTouch: true, isMobile: true },
};

/** Una pasada: `toques` es cuántas filas cuenta el dedo, 0 sin tocar. */
async function pasada(pantalla, toques) {
  const nombre = `${pantalla}-${toques ? `tocando-${toques}` : "sin-tocar"}`;
  console.log(`\n── ${nombre}`);
  const ctx = await navegador.newContext({ ...PANTALLAS[pantalla], locale: "es-PY" });
  const page = await ctx.newPage();
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 160)));
  const traza = { pantalla, toques, muestras: [], dedos: [], registro: null, cuenta: null, fotos: [] };
  try {
    await page.goto(`${BASE}/?inicio=3`);
    await page.waitForFunction(() => !!globalThis.__oga?.inicio?.()?.estado, null, { timeout: 180_000 });
    await page.keyboard.press("ShiftLeft");
    await page.waitForFunction(() => globalThis.__oga.inicio().vista?.startsWith("pasaje"), null, { timeout: 60_000 }).catch(() => {});
    await page.evaluate((v) => globalThis.__oga.acelerar(v), VECES);
    // Hasta las salidas, deprisa; desde ahí, a ×1, que la cuenta es de voces y de dedos.
    const t0 = Date.now();
    while (Date.now() - t0 < 600_000) {
      const dichos = await page.evaluate(() => globalThis.__oga.inicio().estado?.dichos ?? []);
      if (dichos.includes("demoSalidas")) break;
      await pausa(250);
    }
    await page.evaluate(() => globalThis.__oga.acelerar(1));
    let ultimoDedo = -Infinity;
    let fotoTocando = false;
    let fotoAro = false;
    let fotoSola = false;
    const t1 = Date.now();
    while (Date.now() - t1 < 180_000) {
      const m = await page.evaluate(() => {
        const i = globalThis.__oga.inicio();
        const p = globalThis.__oga.pasillo?.() ?? null;
        return {
          t: i.estado.segundos,
          momento: i.estado.momento,
          dichos: i.estado.dichos,
          linea: i.estado.linea?.clave ?? null,
          hablando: i.estado.hablando,
          siguiente: i.estado.cuentaConElDedo.siguiente,
          contados: i.estado.cuentaConElDedo.toques.length,
          plano: p?.plano ?? null,
          mano: p?.cuenta?.mano ?? 0,
          aro: p?.cuenta?.aro ?? null,
        };
      });
      traza.muestras.push(m);
      if (!fotoAro && m.aro && m.linea === PIDE) {
        fotoAro = true;
        traza.fotos.push(await foto(page, `${nombre}-aro`));
      }
      /*
       * El dedo, en el aro, como un niño que cuenta con Ara: el primero en cuanto
       * sale el aro, y cada uno de los siguientes cuando la mano de Ara ya está
       * en la fila tocada antes, sin prisa.
       */
      const anterior = traza.dedos.at(-1)?.fila ?? 0;
      if (
        toques &&
        m.aro &&
        m.siguiente !== null &&
        traza.dedos.length < toques &&
        m.mano >= anterior &&
        Date.now() - ultimoDedo > 1000
      ) {
        ultimoDedo = Date.now();
        traza.dedos.push({ t: m.t, x: m.aro.x, y: m.aro.y, fila: m.siguiente });
        await page.touchscreen.tap(m.aro.x, m.aro.y);
      }
      if (toques && !fotoTocando && m.mano >= 2 && traza.dedos.length >= 2) {
        fotoTocando = true;
        await pausa(250);
        traza.fotos.push(await foto(page, `${nombre}-cuenta`));
      }
      if (!fotoSola && m.mano >= 6 && (!toques || traza.dedos.length >= toques)) {
        fotoSola = true;
        traza.fotos.push(await foto(page, `${nombre}-sola`));
      }
      if (m.dichos.includes("demoEquipo")) break;
      await pausa(100);
    }
    const fin = await page.evaluate(() => ({
      registro: globalThis.__oga.inicio().registro ?? globalThis.__oga.inicio().estado?.registro ?? null,
      cuenta: globalThis.__oga.inicio().estado.cuentaConElDedo,
      aro: globalThis.__oga.pasillo?.()?.cuenta?.aro ?? null,
    }));
    traza.registro = fin.registro;
    traza.cuenta = fin.cuenta;
    const registro = fin.registro ?? [];
    const i0 = registro.findIndex((d) => d.clave === PIDE);
    const iFin = registro.findIndex((d) => d.clave === FIN);
    const tramo = i0 >= 0 && iFin > i0 ? registro.slice(i0, iFin + 1) : [];
    const numeros = tramo.filter((d) => ES_NUMERO.test(d.clave)).map((d) => Number(ES_NUMERO.exec(d.clave)[1]));
    comprobar(
      `${nombre}: la tripulación pide contar y Ara cuenta las nueve en su orden, y la frase del final, sin nadie en medio`,
      numeros.join(",") === "1,2,3,4,5,6,7,8,9" && tramo.length === 11,
      tramo.map((d) => d.clave.replace(/^inicio\./, "")).join(" · ") || `sin cuenta · ${errores.join(" · ")}`,
    );
    let pisa = null;
    for (let k = 1; k < tramo.length; k++)
      if (tramo[k - 1].hasta === null || tramo[k].desde < tramo[k - 1].hasta - 1e-6 || tramo[k - 1].cortada) pisa ??= `${tramo[k - 1].clave} → ${tramo[k].clave}`;
    comprobar(`${nombre}: ninguna frase pisa a la anterior ni se corta`, tramo.length > 0 && !pisa, pisa ?? `${tramo.length} frases`);
    const contados = fin.cuenta.toques;
    if (toques) {
      comprobar(
        `${nombre}: cada toque del dedo llegó al juego y contó la fila del aro`,
        contados.length === toques && contados.every((x, k) => x.fila === traza.dedos[k]?.fila && x.fila === k + 1),
        `dedos en ${traza.dedos.map((d) => d.fila).join(",")} · contados ${contados.map((x) => x.fila).join(",")}`,
      );
      const tarde = contados
        .slice(1)
        .map((x) => ({ x, d: tramo.find((d) => d.clave === `inicio.ara.pasaje.fila.${x.fila}`) }))
        .filter(({ x, d }) => !d || d.desde < x.desde - 1e-6);
      comprobar(
        `${nombre}: el número de cada fila tocada suena detrás de su toque`,
        tarde.length === 0,
        tarde.map(({ x, d }) => `fila ${x.fila}: toque ${x.desde.toFixed(1)} s, dicho ${d?.desde.toFixed(1)}`).join(" · ") || "todas",
      );
    } else comprobar(`${nombre}: sin tocar no hay toques, y Ara cuenta sola`, contados.length === 0 && numeros.length === 9, `${contados.length} toques`);
    const manos = new Set(traza.muestras.filter((m) => m.mano).map((m) => m.mano));
    comprobar(`${nombre}: la mano de Ara se ve en los respaldos que cuenta`, manos.size >= 5, `números vistos en la mano: ${[...manos].sort((a, b) => a - b).join(" ")}`);
    const conAro = traza.muestras.filter((m) => m.aro).length;
    comprobar(
      `${nombre}: el aro suave está en la pantalla mientras se cuenta, y se va al acabar`,
      conAro > 0 && fin.aro === null,
      `${conAro} muestras con aro · al final ${fin.aro ? "sigue" : "ya no está"}`,
    );
    comprobar(`${nombre}: sin errores en la página`, errores.length === 0, errores.join(" · "));
  } catch (e) {
    comprobar(`${nombre}: la pasada acaba`, false, String(e?.message ?? e).slice(0, 200));
  } finally {
    if (FOTOS) writeFileSync(`${FOTOS}/traza-${nombre}.json`, JSON.stringify(traza, null, 1));
    await ctx.close();
  }
}

try {
  await pasada("tablet", 9);
  await pasada("tablet", 0);
  await pasada("telefono", 3);
  await pasada("telefono", 0);
} finally {
  await navegador.close();
  await server.close();
}

let mal = 0;
for (const r of resultados) {
  if (!r.ok) mal++;
  console.log(`${r.ok ? "✓" : "✗"} ${r.nombre}${r.detalle ? `\n    ${r.detalle}` : ""}`);
}
console.log(`\n${resultados.length - mal} de ${resultados.length}`);
process.exit(mal ? 1 : 0);

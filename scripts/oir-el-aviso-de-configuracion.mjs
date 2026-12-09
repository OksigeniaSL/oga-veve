/**
 * **El aviso de configuración de despegue, oído** (ADR 0027, enmienda H228):
 * el JAZ 120 en la cabecera de Gran Canaria, con los flaps arriba y el gas a
 * fondo, a tiempo real.
 *
 *   node scripts/oir-el-aviso-de-configuracion.mjs <carpeta> [tramo] [avion]
 *
 * Mira, cada décima de segundo, la fase, el gas y los flaps, y cuándo entra
 * en el registro de cantos la bocina intermitente del 747:
 *
 * - que suene al meter gas para despegar sin los flaps, en el instante;
 * - que en los tres peldaños de abajo la instructora la explique **detrás**,
 *   y que en el de cabina suene sola;
 * - y, con un avión sin fuente (`jaz-90`), que no suene nada del avión.
 *
 * Con `OGA_GPU=1`, con la tarjeta de verdad. El puerto, `OGA_PUERTO`.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const SALIDA = process.argv[2] ?? "capturas-aviso-de-configuracion";
const TRAMO = process.argv[3] ?? "guyrami";
const AVION = process.argv[4] ?? "jaz-120";
const CON_FUENTE = AVION === "jaz-120";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const CON_GPU = process.env.OGA_GPU === "1";
mkdirSync(SALIDA, { recursive: true });
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, watch: null },
  logLevel: "error",
});
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: [
    ...(CON_GPU
      ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
      : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]),
    // El audio en marcha sin gesto: la bocina se toca en un contexto vivo.
    "--autoplay-policy=no-user-gesture-required",
  ],
});

const resultados = [];
const comprobar = (nombre, ok, detalle = "") => {
  resultados.push({ nombre, ok: !!ok });
  console.log(`  ${ok ? "✓" : "✗"} ${nombre}${detalle ? `  —  ${detalle}` : ""}`);
};

let codigo = 0;
try {
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 800 }, locale: "es-PY" });
  const page = await contexto.newPage();
  page.on("pageerror", (e) => console.log("  ERROR:", e.message.slice(0, 200)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(`${BASE}/?escenario=gran-canaria&hora=12&avion=${AVION}&tramo=${TRAMO}&meteo=&viento=000/00`);
  await page.waitForFunction(() => globalThis.__oga?.estado?.() && globalThis.__oga?.aeronave?.().deVerdad, null, {
    timeout: 180000,
  });
  await pausa(6000);
  const tarjeta = await page.evaluate(() => {
    const gl = globalThis.__oga.pintor().getContext();
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "sin nombre";
  });
  console.log(`\n  tarjeta: ${tarjeta}, tramo ${TRAMO}, ${AVION}`);

  const traza = await page.evaluate(async () => {
    const o = globalThis.__oga;
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    /*
     * **En la pista y ya rodando, sin los flaps.** Del puesto a la cabecera un
     * reactor tarda minutos —arranque, tractor, rodaje—, y lo que se mira aquí
     * es la carrera: se pone el avión en el eje, a ciento cincuenta metros del
     * umbral y a 20 m/s, justo por encima de lo que ya es carrera
     * (`YA_ES_RODAJE`), con los motores en marcha y el gas a fondo.
     *
     * En el mismo turno que el reinicio, sin dejar pasar un fotograma: así el
     * plan empieza mirando la pista y no cuenta que se entró en ella sin la
     * luz, que es el percance de quien se la salta (`vigilarLaLuz`). Con una
     * espera en medio, el primer intento acababa en «se rompió».
     */
    const t = o.puntoDeFinal(-150);
    o.reiniciar();
    const desde = o.cantados().length;
    const muestras = [];
    const lineas = [];
    const t0 = performance.now();
    o.pedirFlaps(0);
    o.pilotar((c) => {
      c.engineOn = true;
      c.throttle = 1;
      c.brakes = 0;
      c.elevator = 0;
      c.aileron = 0;
      c.rudder = 0;
    });
    o.colocar(t.x, o.sueloDeVuelo(t.x, t.z) + o.avion().tren, t.z, 20, t.h);
    for (let i = 0; i < 150; i++) {
      const t = +((performance.now() - t0) / 1000).toFixed(2);
      for (const c of o.cantados().slice(desde + lineas.length)) lineas.push({ t, c });
      muestras.push({
        t,
        fase: o.rodajeAsi().fase,
        gas: +o.controles().throttle.toFixed(2),
        palanca: +o.palancaDeFlaps().toFixed(2),
        suelo: o.estado().onGround,
        contexto: o.sonido().contexto,
      });
      await espera(100);
    }
    // Y se para: lo que se hace cuando suena.
    o.pilotar((c) => {
      c.throttle = 0;
      c.brakes = 1;
    });
    return { muestras, lineas };
  });
  writeFileSync(`${SALIDA}/traza-${AVION}-${TRAMO}.json`, JSON.stringify(traza, null, 1));
  console.log(`    traza: ${SALIDA}/traza-${AVION}-${TRAMO}.json`);
  const { muestras, lineas } = traza;
  const corriendo = muestras.find((m) => m.fase === "despegando" && m.gas >= 0.5);
  const suena = lineas.find((l) => /^configuración de despegue→máquina\(/.test(l.c));
  const explica = lineas.find((l) => /^configuración de despegue: lo explica/.test(l.c));
  if (CON_FUENTE) {
    comprobar(
      "al meter gas sin flaps, suena la bocina del 747",
      suena && /tono\.bocinaDeDespegue/.test(suena.c),
      suena ? `«${suena.c}» a los ${suena.t} s` : "no sonó",
    );
    comprobar(
      "en el instante: dentro del medio segundo de empezar a correr",
      suena && corriendo && suena.t - corriendo.t <= 0.5,
      corriendo ? `corre a los ${corriendo.t} s` : "no llegó a correr",
    );
    if (TRAMO === "taguato-ruvicha") comprobar("en el de cabina suena sola, sin explicación", suena && !explica);
    else
      comprobar(
        "la instructora la explica detrás",
        suena && explica && lineas.indexOf(explica) > lineas.indexOf(suena),
        explica ? `«${explica.c}» a los ${explica.t} s` : "no la explicó",
      );
  } else {
    comprobar("en el avión sin fuente no suena nada del avión", !suena, suena?.c ?? "");
  }
  console.log("  registro de cantos:");
  for (const l of lineas) console.log(`    ${l.t} s  ${l.c}`);
} catch (e) {
  console.log("  ERROR del banco:", e?.message ?? e);
  codigo = 1;
} finally {
  await navegador.close();
  await server.close();
}
const fallos = resultados.filter((r) => !r.ok).length;
console.log(`\n  ${resultados.length - fallos} de ${resultados.length}`);
process.exit(codigo || (fallos ? 1 : 0));

/**
 * **La bocina del tren, oída** (ADR 0027, enmienda H170): el JAZ 40 en la
 * final de Gran Canaria con el tren arriba y el gas reducido, a tiempo real.
 *
 *   node scripts/oir-la-bocina-del-tren.mjs <carpeta> [tramo] [avion]
 *
 * Con `jaz-120`, el 747 (enmienda H228): la bocina seguida, sin pitidos.
 * Primero, al ralentí con los flaps arriba, no suena; luego con los de 20 y
 * gas, tampoco; y al ralentí con los de 20, sí.
 *
 * Con `jaz-90`, el E170: en vez de quitar gas pone los flaps de aterrizar, que
 * es lo que dispara su voz, «LANDING GEAR», con cualquier gas. Esa voz espera
 * su toma: sin ella, el banco mira que la caja la pide (el registro de cantos
 * dice «habla (flaps)»), que no suena la bocina de pitidos y que se calla al
 * trabar el tren.
 *
 * Despega unos segundos —para que el avión esté volando de verdad—, se pone
 * en la final a trescientos metros, mete el tren y quita gas por debajo de lo
 * que la dispara en su manual. Mira, cada décima de segundo, si pita
 * (`sonido().bocinaDelTren`) y lo que se apunta en el registro de cantos:
 *
 * - que pite al quitar gas con el tren arriba, y no antes;
 * - que la instructora la explique **detrás**, no a la vez, en los tres
 *   peldaños de abajo, y que en el de cabina suene sola;
 * - que no salga además el «sacá el tren» de siempre: un suceso, una voz;
 * - que se calle al sacar el tren y trabarse, y que con el tren abajo y el
 *   gas al mínimo no pite.
 *
 * Con `OGA_GPU=1`, con la tarjeta de verdad. El puerto, `OGA_PUERTO`.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const SALIDA = process.argv[2] ?? "capturas-bocina-del-tren";
const TRAMO = process.argv[3] ?? "guyrami";
const AVION = process.argv[4] ?? "jaz-40";
const CON_VOZ = AVION === "jaz-90";
const ES_747 = AVION === "jaz-120";
// El reactor, más deprisa: a cincuenta metros por segundo y limpio, se cae.
const VELOCIDAD = ES_747 ? 85 : CON_VOZ ? 75 : 50;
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
  console.log(`\n  tarjeta: ${tarjeta}, tramo ${TRAMO}`);

  const traza = await page.evaluate(async ({ conVoz, es747, velocidad }) => {
    const o = globalThis.__oga;
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const acota = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    o.reiniciar();
    await espera(500);
    o.pilotar((c) => {
      c.engineOn = true;
      c.throttle = 1;
      c.brakes = 0;
      c.elevator = 0;
    });
    await espera(7000);
    const t = o.puntoDeFinal(5000);
    const cota = o.cotaDePistaDeAhora(t.x, t.z);
    let gas = 0.55;
    let cabeceo = 0.04;
    o.colocar(t.x, cota + 300, t.z, velocidad, t.h);
    o.pilotar((c) => {
      const s = o.estado();
      const a = o.actitud();
      c.engineOn = true;
      c.throttle = gas;
      c.brakes = 0;
      c.elevator = acota(2.5 * (cabeceo - a.cabeceo) - 1.2 * s.pitchRate, -1, 1);
      c.aileron = acota(-1.6 * a.alabeo - 0.3 * s.rollRate, -0.6, 0.6);
      c.rudder = 0;
    });
    o.pedirFlaps(0);
    for (let i = 0; i < 50 && o.estado().onGround; i++) await espera(100);
    for (let k = 0; k < 5 && o.controles().tren >= 1; k++) {
      o.pedirTren(false);
      await espera(1500);
    }
    for (let i = 0; i < 200 && o.controles().tren > 0; i++) await espera(100);
    // Otra vez en la final, con el tren ya dentro y el gas de volar a nivel.
    o.colocar(t.x, cota + 300, t.z, velocidad, t.h);
    const desde = o.cantados().length;
    const muestras = [];
    const t0 = performance.now();
    const muestra = (que) =>
      muestras.push({
        t: +((performance.now() - t0) / 1000).toFixed(2),
        que,
        pita: o.sonido().bocinaDelTren,
        contexto: o.sonido().contexto,
        gas: +o.controles().throttle.toFixed(2),
        tren: +o.controles().tren.toFixed(2),
        alto: Math.round(o.estado().heightAboveGround),
        palanca: +o.palancaDeFlaps().toFixed(2),
      });
    // En el 747, al ralentí y con los flaps arriba no pita: su disparo pide flaps.
    if (es747) {
      gas = 0;
      for (let i = 0; i < 20; i++) {
        muestra("sin gas, flaps arriba");
        await espera(100);
      }
      o.pedirFlaps(2 / 3);
      gas = 0.55;
    }
    // Dos segundos con gas: no pita.
    for (let i = 0; i < 20; i++) {
      muestra("con gas");
      await espera(100);
    }
    // Se quita gas, por debajo de las 14 pulgadas, y se baja el morro.
    if (conVoz) o.pedirFlaps(1);
    else {
      // Al ralentí en el 747, que es lo que dice su manual; en el Seneca, por debajo de las 14 pulgadas.
      gas = es747 ? 0 : 0.2;
      cabeceo = -0.05;
    }
    for (let i = 0; i < 80; i++) {
      muestra("sin gas, tren arriba");
      await espera(100);
    }
    // Se saca el tren: pita hasta que traba.
    o.pedirTren(true);
    for (let i = 0; i < 120 && o.controles().tren < 1; i++) {
      muestra("sacando el tren");
      await espera(100);
    }
    for (let i = 0; i < 20; i++) {
      muestra("tren abajo, sin gas");
      await espera(100);
    }
    return { muestras, cantados: o.cantados().slice(desde) };
  }, { conVoz: CON_VOZ, es747: ES_747, velocidad: VELOCIDAD });
  const { muestras, cantados } = traza;
  writeFileSync(`${SALIDA}/traza-${AVION}-${TRAMO}.json`, JSON.stringify(traza, null, 1));
  console.log(`    traza: ${SALIDA}/traza-${AVION}-${TRAMO}.json`);
  if (CON_VOZ) {
    const linea = (re) => traza.cantados.findIndex((c) => re.test(c));
    const habla = linea(/^bocina del tren: habla \(flaps\)/);
    const calla = linea(/^bocina del tren: se calla/);
    const antes = traza.muestras.filter((m) => m.que === "con gas");
    comprobar("con los flaps de antes y el tren arriba, la caja calla", antes.every((m) => m.palanca < 1));
    comprobar("con los flaps de aterrizar y el tren arriba, la caja la pide", habla >= 0);
    comprobar("y en el que habla no suena la bocina de pitidos", traza.muestras.every((m) => !m.pita));
    comprobar("y se calla al trabar el tren", calla > habla && habla >= 0);
    console.log("  registro de cantos:");
    for (const c of traza.cantados) console.log(`    ${c}`);
  } else {
    const primera = muestras.find((m) => m.pita);
    const conGas = muestras.filter((m) => m.que === "con gas");
    const abajo = muestras.filter((m) => m.que === "tren abajo, sin gas");
    if (ES_747) {
      const arriba = muestras.filter((m) => m.que === "sin gas, flaps arriba");
      comprobar("en el 747, al ralentí con los flaps arriba no suena", arriba.length > 0 && arriba.every((m) => !m.pita));
    }
    comprobar("con gas y el tren arriba no pita", conGas.every((m) => !m.pita), `${conGas.length} muestras`);
    comprobar(
      "al quitar gas con el tren arriba, pita",
      primera?.que === "sin gas, tren arriba",
      primera ? `a los ${primera.t} s, gas ${primera.gas}, contexto ${primera.contexto}` : "no pitó",
    );
    comprobar("con el tren abajo y trabado se calla", abajo.length > 0 && abajo.every((m) => !m.pita));
    const linea = (re) => cantados.findIndex((c) => re.test(c));
    const pita = linea(/^bocina del tren: pita/);
    const explica = linea(/bocina del tren→su caja, mientras dura: lo explica vuelo\.bocinaDelTren/);
    const sola = linea(/bocina del tren→su caja, mientras dura(?!:)/);
    /*
     * Lo que se dice del tren desde que pita, que es el suceso de la bocina. En
     * el 747 el banco saca los flaps de 20 en la final, y eso trae el paso del
     * tren de la aproximación: si se dijo antes de que pitara, es el paso, no
     * una segunda voz para la bocina.
     */
    const otroAviso = cantados.filter((c, i) => i > pita && /gear down|vuelo\.sacaElTren/.test(c));
    if (TRAMO === "taguato-ruvicha") {
      comprobar("en el de cabina suena sola, sin explicación", sola > pita && pita >= 0 && explica < 0);
    } else {
      comprobar("la instructora la explica detrás de la bocina", pita >= 0 && explica > pita, `líneas ${pita} y ${explica}`);
    }
    comprobar("y no sale además el «sacá el tren»: un suceso, una voz", otroAviso.length === 0, otroAviso.join(" | "));
    console.log("  registro de cantos:");
    for (const c of cantados) console.log(`    ${c}`);

    // Una foto con la bocina pitando y su tarjeta.
    await page.evaluate(() => {
      const o = globalThis.__oga;
      o.pedirTren(false);
    });
    await pausa(3000);
    const pitaAhora = await page.evaluate(() => globalThis.__oga.sonido().bocinaDelTren);
    await page.screenshot({ path: `${SALIDA}/bocina-${TRAMO}.png` });
    console.log(`    foto: ${SALIDA}/bocina-${TRAMO}.png (pita: ${pitaAhora})`);
  }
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

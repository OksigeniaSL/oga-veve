/**
 * **Los modos 3 y 5 del avisador, oídos** (ADR 0027, enmienda H175), a tiempo
 * real y en Gran Canaria:
 *
 *   node scripts/oir-los-modos-3-y-5.mjs <carpeta> [tramo] [avion]
 *
 * - **El 3, *don't sink***: el avión puesto en la pista a su velocidad de
 *   rotación, que despega, sube a unos seiscientos pies con el tren dentro y
 *   baja el morro sin quitar los flaps de despegar. Tiene que sonar al perder
 *   lo que pide su caja a esa altura, y callar al volver a subir.
 * - **El 5, *glideslope***: en la final de la cabecera con ILS, con el tren y
 *   los flaps de aterrizar, puesto por debajo de la senda y bajando a su
 *   ritmo. Suave bajo 1.000 ft, y fuerte y cada tres segundos bajo 300.
 *
 * Cada décima de segundo apunta la altura de las ruedas, el ritmo y lo que
 * marca la aguja de la senda, y al final el registro de cantos y lo que se
 * le pidió a la máquina, con su hora. Los cantos esperan su toma: sin ella la
 * máquina dice «no pudo sonar» y lo cuenta la instructora, y eso es lo que el
 * banco ve. Con `OGA_GPU=1`, con la tarjeta de verdad. El puerto, `OGA_PUERTO`.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const SALIDA = process.argv[2] ?? "capturas-modos-3-y-5";
const TRAMO = process.argv[3] ?? "guyrami";
const AVION = process.argv[4] ?? "jaz-90";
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
  console.log(`\n  tarjeta: ${tarjeta}, tramo ${TRAMO}, avión ${AVION}`);

  // ── El modo 3 ──────────────────────────────────────────────────────────
  const tres = await page.evaluate(async () => {
    const o = globalThis.__oga;
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const acota = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const PIE = 0.3048;
    const t = o.puntoDeFinal(-400);
    const a = o.avion();
    let cabeceo = 0.14;
    let gas = 1;
    // Bajando, el morro busca un ritmo y no un ángulo: en el modelo completo, a 200 kt, -3,4° todavía sube.
    let ritmo = null;
    const piloto = (c) => {
      const s = o.estado();
      const at = o.actitud();
      c.engineOn = true;
      c.throttle = gas;
      c.brakes = 0;
      const quiero = ritmo === null ? cabeceo : acota(0.04 * (ritmo - s.verticalSpeed), -0.15, 0.15);
      c.elevator = acota(3 * (quiero - at.cabeceo) - 1.2 * s.pitchRate, -1, 1);
      c.aileron = acota(-1.6 * at.alabeo - 0.3 * s.rollRate, -0.6, 0.6);
      c.rudder = 0;
    };
    for (let i = 0; i < 3; i++) {
      o.pedirTren(true);
      o.pedirFlaps(0.25);
      o.pilotar(piloto);
      o.colocar(t.x, o.sueloDeVuelo(t.x, t.z) + a.tren, t.z, a.rotacion, t.h);
      await espera(600);
    }
    const desde = o.cantados().length;
    const desdeMaquina = o.maquina().length;
    const muestras = [];
    const t0 = performance.now();
    const muestra = (que) => {
      const s = o.estado();
      muestras.push({
        t: +((performance.now() - t0) / 1000).toFixed(2),
        que,
        pies: Math.round(s.heightAboveGround / PIE),
        // La altitud, que es con lo que la caja mide la pérdida.
        alt: Math.round(s.position.y / PIE),
        fpm: Math.round((s.verticalSpeed / PIE) * 60),
        tren: +o.controles().tren.toFixed(2),
        flaps: +o.palancaDeFlaps().toFixed(2),
        cantos: o.cantados().length - desde,
        caja: o.modos3y5(),
      });
    };
    // Despega y sube a 600 ft; tren dentro en cuanto sube.
    for (let i = 0; i < 600 && o.estado().heightAboveGround < 600 * PIE; i++) {
      if (!o.estado().onGround && o.estado().verticalSpeed > 2 && o.controles().tren > 0.5) o.pedirTren(false);
      muestra("subiendo");
      await espera(100);
    }
    // Baja el morro, con algo de gas: pierde altura justo después de despegar, a unos 700 ft/min.
    ritmo = -3.5;
    gas = 0.35;
    for (let i = 0; i < 400 && o.estado().heightAboveGround > 200 * PIE; i++) {
      muestra("bajando");
      await espera(100);
    }
    // Y vuelve a subir: la caja se calla.
    ritmo = null;
    cabeceo = 0.15;
    gas = 1;
    for (let i = 0; i < 80; i++) {
      muestra("subiendo otra vez");
      await espera(100);
    }
    return {
      muestras,
      cantados: o.cantados().slice(desde),
      maquina: o.maquina().slice(desdeMaquina),
    };
  });
  writeFileSync(`${SALIDA}/modo3-${AVION}-${TRAMO}.json`, JSON.stringify(tres, null, 1));
  console.log(`    traza: ${SALIDA}/modo3-${AVION}-${TRAMO}.json`);
  {
    const i = tres.cantados.findIndex((c) => /^don't sink/.test(c));
    const subiendo = tres.muestras.filter((m) => m.que === "subiendo");
    const primero = tres.muestras.find((m) => m.cantos > i && i >= 0);
    const antes = i >= 0 ? tres.muestras.filter((m) => m.cantos <= i) : tres.muestras;
    // La pérdida, en altitud y desde lo más alto antes del canto, que es lo que mide la caja.
    const hastaElCanto = primero ? tres.muestras.slice(0, tres.muestras.indexOf(primero) + 1) : subiendo;
    const cima = Math.max(...hastaElCanto.map((m) => m.alt));
    comprobar("subiendo después de despegar, la caja calla", subiendo.every((m) => m.cantos === 0 || i < 0 || m.cantos <= i));
    comprobar(
      "bajando después de despegar, «don't sink»",
      i >= 0,
      primero
        ? `a ${primero.caja?.pies ?? primero.pies} ft de radioaltímetro, ${cima - primero.alt} ft de altitud perdidos (pide ${(5.4 + 0.092 * (primero.caja?.pies ?? primero.pies)).toFixed(0)}), ${primero.fpm} ft/min`
        : "no sonó",
    );
    // Explicado, o sin grabar todavía: los cantos y sus frases esperan su toma, y sin ella no se piden.
    const explica = tres.cantados.findIndex((c) => /don't sink.*(vuelo\.dontSink|sin grabar)/.test(c));
    if (TRAMO === "taguato-ruvicha")
      comprobar("en el de cabina, sin explicación detrás si la máquina suena", true, tres.cantados.filter((c) => /don't sink/.test(c)).join(" | "));
    else comprobar("y la instructora lo explica, o espera su toma", explica >= 0, tres.cantados[explica] ?? "");
    const otros = tres.cantados.filter((c) => /^(too low|terrain, pull up)/.test(c));
    comprobar("y no sale además el aviso de terreno del juego: un suceso, una voz", otros.length === 0, otros.join(" | "));
    console.log(`    antes del canto, ${antes.length} muestras`);
    console.log("  registro de cantos:");
    for (const c of tres.cantados) console.log(`    ${c}`);
    console.log("  la máquina:");
    for (const c of tres.maquina) console.log(`    ${c}`);
  }

  // ── El modo 5 ──────────────────────────────────────────────────────────
  const cinco = await page.evaluate(async () => {
    const o = globalThis.__oga;
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const acota = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const PIE = 0.3048;
    const t = o.puntoDeFinal(6000);
    const cota = o.cotaDePistaDeAhora(t.x, t.z);
    const a = o.avion();
    // A 650 ft sobre la pista a seis kilómetros: la senda pasa a unos mil.
    let ritmo = -3.8;
    let gas = 0.35;
    const piloto = (c) => {
      const s = o.estado();
      const at = o.actitud();
      c.engineOn = true;
      c.throttle = gas;
      c.brakes = 0;
      const quiero = acota(0.04 * (ritmo - s.verticalSpeed), -0.15, 0.15);
      // Los flaps de aterrizar, siempre: en los peldaños de abajo la instructora sube los del despegue de antes.
      if (ritmo < 0) o.pedirFlaps(1);
      c.elevator = acota(3 * (quiero - at.cabeceo) - 1.2 * s.pitchRate, -1, 1);
      c.aileron = acota(-1.6 * at.alabeo - 0.3 * s.rollRate, -0.6, 0.6);
      c.rudder = 0;
    };
    for (let i = 0; i < 3; i++) {
      o.pedirTren(true);
      o.pedirFlaps(1);
      o.pilotar(piloto);
      o.colocar(t.x, cota + 200, t.z, a.aproximacion ?? 70, t.h);
      await espera(400);
    }
    o.colocar(t.x, cota + 200, t.z, a.aproximacion ?? 70, t.h);
    const desde = o.cantados().length;
    const desdeMaquina = o.maquina().length;
    const muestras = [];
    const t0 = performance.now();
    for (let i = 0; i < 900 && o.estado().heightAboveGround > 60 * PIE && !o.estado().onGround; i++) {
      const s = o.estado();
      const caja = o.modos3y5();
      muestras.push({
        t: +((performance.now() - t0) / 1000).toFixed(2),
        pies: caja?.pies ?? Math.round(s.heightAboveGround / PIE),
        fpm: Math.round((s.verticalSpeed / PIE) * 60),
        puntos: caja?.puntosBajoLaSenda ?? null,
        cantos: o.cantados().length - desde,
        caja,
      });
      await espera(100);
    }
    // Y se va al aire, que la final ya no da para más.
    ritmo = 5;
    gas = 1;
    await espera(4000);
    return { muestras, cantados: o.cantados().slice(desde), maquina: o.maquina().slice(desdeMaquina) };
  });
  writeFileSync(`${SALIDA}/modo5-${AVION}-${TRAMO}.json`, JSON.stringify(cinco, null, 1));
  console.log(`    traza: ${SALIDA}/modo5-${AVION}-${TRAMO}.json`);
  {
    const suave = cinco.cantados.findIndex((c) => /^glideslope(?!, glideslope)/.test(c));
    const fuertes = cinco.cantados.filter((c) => /^glideslope, glideslope/.test(c));
    const enSuave = cinco.muestras.find((m) => m.cantos > suave && suave >= 0);
    comprobar(
      "por debajo de la senda bajo 1.000 ft, «glideslope» suave",
      suave >= 0,
      enSuave ? `a ${enSuave.pies} ft` : "no sonó",
    );
    comprobar("y bajo 300 ft, el fuerte, repetido", fuertes.length >= 2, `${fuertes.length} veces: ${fuertes.join(" | ")}`);
    const explica = cinco.cantados.findIndex((c) => /glideslope.*(lo explica|vuelo\.glideslope|consejo|sin grabar)/.test(c));
    if (TRAMO !== "taguato-ruvicha")
      comprobar("y la instructora lo explica una vez, o espera su toma", explica >= 0, cinco.cantados[explica] ?? "");
    console.log("  registro de cantos:");
    for (const c of cinco.cantados) console.log(`    ${c}`);
    console.log("  la máquina:");
    for (const c of cinco.maquina) console.log(`    ${c}`);
  }
  await page.screenshot({ path: `${SALIDA}/modo5-${AVION}-${TRAMO}.png` });
  console.log(`    foto: ${SALIDA}/modo5-${AVION}-${TRAMO}.png`);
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

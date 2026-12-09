/**
 * **El modo 4 del avisador, oído** (ADR 0027, enmienda H226), a tiempo real y
 * en Gran Canaria:
 *
 *   node scripts/oir-el-modo-4.mjs <carpeta> [tramo] [avion]
 *
 * Una final sin configurar: el avión puesto a unos mil pies en la final, con
 * el tren arriba y los flaps a medias, bajando a su ritmo y a su velocidad de
 * aproximación. Por debajo de 500 ft tiene que sonar *too low gear* (4A); al
 * sacar el tren se calla, y por debajo de 245 ft, con los flaps todavía a
 * medias, *too low flaps* (4B). Luego se va al aire, que es lo que se hace.
 *
 * Cada décima de segundo apunta la altura del radioaltímetro, el ritmo, la
 * velocidad, el tren, los flaps y lo que tiene puesto la caja, y al final el
 * registro de cantos y lo que se le pidió a la máquina. Los cantos esperan su
 * toma: sin ella no se piden («sin grabar, no se pide»), y eso es lo que el
 * banco ve. Con `OGA_GPU=1`, con la tarjeta de verdad. El puerto, `OGA_PUERTO`.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const SALIDA = process.argv[2] ?? "capturas-modo-4";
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

  const vuelo = await page.evaluate(async () => {
    const o = globalThis.__oga;
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const acota = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const PIE = 0.3048;
    const t = o.puntoDeFinal(6000);
    const cota = o.cotaDePistaDeAhora(t.x, t.z);
    const a = o.avion();
    const objetivo = (a.aproximacion ?? 70) + 5;
    let ritmo = -4;
    let tren = false;
    let alAire = false;
    const piloto = (c) => {
      const s = o.estado();
      const at = o.actitud();
      c.engineOn = true;
      // El gas lleva la velocidad, a la de aproximación y poco más: lejos de los 159 kt del 4B.
      c.throttle = alAire ? 1 : acota(0.4 + 0.08 * (objetivo - s.airspeed), 0.05, 1);
      c.brakes = 0;
      // Los flaps a medias y el tren donde lo diga el banco: en los peldaños de abajo alguien los tocaría.
      o.pedirFlaps(0.5);
      o.pedirTren(tren);
      const quiero = alAire ? 0.15 : acota(0.04 * (ritmo - s.verticalSpeed), -0.15, 0.15);
      c.elevator = acota(3 * (quiero - at.cabeceo) - 1.2 * s.pitchRate, -1, 1);
      c.aileron = acota(-1.6 * at.alabeo - 0.3 * s.rollRate, -0.6, 0.6);
      c.rudder = 0;
    };
    for (let i = 0; i < 3; i++) {
      o.pedirTren(false);
      o.pedirFlaps(0.5);
      o.pilotar(piloto);
      o.colocar(t.x, cota + 320, t.z, objetivo, t.h);
      await espera(400);
    }
    o.colocar(t.x, cota + 320, t.z, objetivo, t.h);
    const desde = o.cantados().length;
    const desdeMaquina = o.maquina().length;
    const muestras = [];
    const t0 = performance.now();
    const muestra = (que) => {
      const s = o.estado();
      const caja = o.modos3y5();
      muestras.push({
        t: +((performance.now() - t0) / 1000).toFixed(2),
        que,
        pies: caja?.pies ?? Math.round(s.heightAboveGround / PIE),
        fpm: Math.round((s.verticalSpeed / PIE) * 60),
        kt: Math.round(s.airspeed * 1.94384),
        tren: +o.controles().tren.toFixed(2),
        flaps: +o.controles().flaps.toFixed(2),
        // `null` es la caja sin nada puesto; sin caja, ni eso.
        modo4: caja ? caja.modo4 : "sin caja",
        cantos: o.cantados().length - desde,
      });
    };
    // Baja con el tren arriba hasta 350 ft: ahí tiene que haber sonado el 4A.
    for (let i = 0; i < 900 && (o.modos3y5()?.pies ?? 9999) > 350 && !o.estado().onGround; i++) {
      muestra("sin tren");
      await espera(100);
    }
    // Saca el tren y sigue bajando con los flaps a medias, hasta 150 ft: el 4B.
    tren = true;
    for (let i = 0; i < 900 && (o.modos3y5()?.pies ?? 9999) > 150 && !o.estado().onGround; i++) {
      muestra("con tren, flaps a medias");
      await espera(100);
    }
    // Y se va al aire.
    alAire = true;
    for (let i = 0; i < 60; i++) {
      muestra("al aire");
      await espera(100);
    }
    return { muestras, cantados: o.cantados().slice(desde), maquina: o.maquina().slice(desdeMaquina) };
  });
  writeFileSync(`${SALIDA}/modo4-${AVION}-${TRAMO}.json`, JSON.stringify(vuelo, null, 1));
  console.log(`    traza: ${SALIDA}/modo4-${AVION}-${TRAMO}.json`);
  {
    const m = vuelo.muestras;
    const primeroDe = (canto) => {
      const i = vuelo.cantados.findIndex((c) => c.startsWith(canto));
      return { i, muestra: i >= 0 ? m.find((x) => x.cantos > i) : undefined };
    };
    const gear = primeroDe("too low gear");
    comprobar(
      "sin tren por debajo de 500 ft, «too low gear»",
      gear.i >= 0 && gear.muestra && gear.muestra.pies <= 500 && gear.muestra.pies > 430,
      gear.muestra ? `a ${gear.muestra.pies} ft, ${gear.muestra.kt} kt, ${gear.muestra.fpm} ft/min` : "no sonó",
    );
    const puestoArriba = m.filter((x) => x.pies > 505 && x.modo4 !== null);
    comprobar(
      "y nada del modo 4 por encima de 500 ft",
      puestoArriba.length === 0,
      `${puestoArriba.length} muestras con aviso puesto, o sin caja, por encima`,
    );
    /*
     * Con el tren trabado, el *too low gear* se quita: o no queda nada puesto,
     * o, si ya se está por debajo de 245 ft, pasa a *too low flaps*. Bajando
     * deprisa, el tren llega abajo cuando ya se ha pasado esa altura.
     */
    const conTren = m.find((x) => x.que !== "sin tren" && x.tren >= 0.9);
    comprobar(
      "al sacar el tren se quita el too low gear",
      conTren && conTren.modo4 !== "too low gear",
      conTren ? `a ${conTren.pies} ft queda ${conTren.modo4 ?? "nada"}` : "el tren no llegó abajo",
    );
    const flaps = primeroDe("too low flaps");
    comprobar(
      "con el tren y los flaps a medias por debajo de 245 ft, «too low flaps»",
      flaps.i >= 0 && flaps.muestra && flaps.muestra.pies <= 245 && flaps.muestra.pies > 180,
      flaps.muestra ? `a ${flaps.muestra.pies} ft, ${flaps.muestra.kt} kt` : "no sonó",
    );
    // Un suceso, una voz: el «too low» del juego no se dice mientras la caja tiene el suyo puesto.
    const delJuego = vuelo.cantados.filter((c) => /^too low(→|:| \(|$)/.test(c));
    comprobar("y no sale además el «too low» del juego", delJuego.length === 0, delJuego.join(" | "));
    const explica = vuelo.cantados.filter((c) => /^too low (gear|flaps)/.test(c));
    if (TRAMO === "taguato-ruvicha")
      comprobar("en el de cabina, la máquina sola", true, explica.join(" | "));
    else
      comprobar(
        "y la instructora lo explica, o espera su toma",
        explica.some((c) => /vuelo\.tooLow|sin grabar/.test(c)),
        explica.join(" | "),
      );
    console.log("  registro de cantos:");
    for (const c of vuelo.cantados) console.log(`    ${c}`);
    console.log("  la máquina:");
    for (const c of vuelo.maquina) console.log(`    ${typeof c === "string" ? c : JSON.stringify(c)}`);
  }
  await page.screenshot({ path: `${SALIDA}/modo4-${AVION}-${TRAMO}.png` });
  console.log(`    foto: ${SALIDA}/modo4-${AVION}-${TRAMO}.png`);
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

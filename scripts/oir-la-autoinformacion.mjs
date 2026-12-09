/**
 * **La autoinformación en un campo sin nadie en la radio, oída** (H230, #177),
 * a tiempo real y en Ayolas:
 *
 *   node scripts/oir-la-autoinformacion.mjs <carpeta> [tramo] [avion]
 *
 * El avión se pone en el viento en cola, a la altura del circuito y volando
 * por él veinte segundos: tiene que cantarse «downwind» una vez y no más. Luego
 * en la base, «base»; y luego en la final, bajando, «final». En el peldaño de
 * cabina sale la tarjeta de elegir: el banco elige la buena en el viento en
 * cola y una que no es en la base, y saca la foto de la tarjeta en tableta y en
 * teléfono tumbado.
 *
 * Las llamadas esperan su toma: sin ella no suenan y va la tira, y eso es lo
 * que el banco ve en el registro de cantos. Con `OGA_GPU=1`, con la tarjeta de
 * verdad. El puerto, `OGA_PUERTO`.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const SALIDA = process.argv[2] ?? "capturas-autoinformacion";
const TRAMO = process.argv[3] ?? "guyrami";
const AVION = process.argv[4] ?? "jaz-20";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const CON_GPU = process.env.OGA_GPU === "1";
const CABINA = TRAMO === "taguato-ruvicha";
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

/**
 * Pone el avión en un tramo del circuito, a la fracción `f` de su largo, y lo
 * vuela recto por él unos segundos. La base, al principio: a la mitad ya está
 * dentro del embudo de la final, donde no se canta ningún tramo.
 */
async function volarElTramo(page, i, segundos, f = 0.5) {
  return page.evaluate(
    async ({ i, segundos, f }) => {
      const o = globalThis.__oga;
      const espera = (ms) => new Promise((r) => setTimeout(r, ms));
      const acota = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      const v = o.circuito();
      const a = v[i];
      const b = v[i + 1];
      const x = a.x + (b.x - a.x) * f;
      const z = a.z + (b.z - a.z) * f;
      const y = Math.max(a.y, b.y);
      // El rumbo del tramo, en radianes como el de `puntoDeFinal`: 0 al norte (-z), π/2 al este (+x).
      const h = (Math.atan2(b.x - a.x, -(b.z - a.z)) + 2 * Math.PI) % (2 * Math.PI);
      const avion = o.avion();
      const vel = (avion.aproximacion ?? 60) + 15;
      const piloto = (c) => {
        const s = o.estado();
        const at = o.actitud();
        c.engineOn = true;
        c.throttle = acota(0.45 + 0.08 * (vel - s.airspeed), 0.1, 1);
        c.brakes = 0;
        const quiero = acota(0.02 * (y - s.position.y), -0.08, 0.1);
        c.elevator = acota(3 * (quiero - at.cabeceo) - 1.2 * s.pitchRate, -1, 1);
        c.aileron = acota(-1.6 * at.alabeo - 0.3 * s.rollRate, -0.6, 0.6);
        c.rudder = 0;
      };
      o.pilotar(piloto);
      o.colocar(x, y, z, vel, h);
      const desde = o.cantados().length;
      const t0 = performance.now();
      const muestras = [];
      while (performance.now() - t0 < segundos * 1000) {
        const s = o.estado();
        muestras.push({
          t: +((performance.now() - t0) / 1000).toFixed(1),
          x: Math.round(s.position.x),
          z: Math.round(s.position.z),
          alto: Math.round(s.position.y - y),
          fase: o.fase(),
        });
        await espera(250);
      }
      return { muestras, cantados: o.cantados().slice(desde) };
    },
    { i, segundos, f },
  );
}

/** En final, bajando por la senda hasta unos cien metros. */
async function volarLaFinal(page) {
  return page.evaluate(async () => {
    const o = globalThis.__oga;
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const acota = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const t = o.puntoDeFinal(2200);
    const cota = o.cotaDePistaDeAhora(t.x, t.z);
    const avion = o.avion();
    const vel = (avion.aproximacion ?? 60) + 5;
    const piloto = (c) => {
      const s = o.estado();
      const at = o.actitud();
      c.engineOn = true;
      c.throttle = acota(0.35 + 0.08 * (vel - s.airspeed), 0.05, 1);
      c.brakes = 0;
      const quiero = acota(0.04 * (-3 - s.verticalSpeed), -0.12, 0.12);
      c.elevator = acota(3 * (quiero - at.cabeceo) - 1.2 * s.pitchRate, -1, 1);
      c.aileron = acota(-1.6 * at.alabeo - 0.3 * s.rollRate, -0.6, 0.6);
      c.rudder = 0;
    };
    o.pilotar(piloto);
    o.colocar(t.x, cota + 120, t.z, vel, t.h);
    const desde = o.cantados().length;
    const muestras = [];
    const t0 = performance.now();
    while (performance.now() - t0 < 20000 && o.estado().position.y - cota > 40 && !o.estado().onGround) {
      muestras.push({ t: +((performance.now() - t0) / 1000).toFixed(1), alto: Math.round(o.estado().position.y - cota), fase: o.fase() });
      await espera(250);
    }
    // Y al aire, que el banco no aterriza.
    o.pilotar((c) => {
      const at = o.actitud();
      const s = o.estado();
      c.engineOn = true;
      c.throttle = 1;
      c.elevator = acota(3 * (0.12 - at.cabeceo) - 1.2 * s.pitchRate, -1, 1);
      c.aileron = acota(-1.6 * at.alabeo - 0.3 * s.rollRate, -0.6, 0.6);
    });
    return { muestras, cantados: o.cantados().slice(desde) };
  });
}

const dela = (cantados, p) => cantados.filter((c) => c.startsWith(`autoinformación: ${p}:`));

let codigo = 0;
try {
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 800 }, locale: "es-PY" });
  const page = await contexto.newPage();
  page.on("pageerror", (e) => console.log("  ERROR:", e.message.slice(0, 200)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(`${BASE}/?escenario=ayolas&hora=12&avion=${AVION}&tramo=${TRAMO}&meteo=&viento=000/00`);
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

  // El viento en cola: subida, cruzado, viento en cola y base son los tramos 0 a 3.
  const enCola = await volarElTramo(page, 2, 20);
  const encola = dela(enCola.cantados, "encola");
  comprobar("en el viento en cola se canta «downwind», una vez en veinte segundos", encola.length === 1, encola.join(" | "));
  comprobar(
    "con su campo al principio y al final, y la pista con su número",
    /Ayolas traffic, .+, downwind runway \d\d, Ayolas/.test(encola[0] ?? ""),
    encola[0] ?? "",
  );
  if (CABINA) {
    const hay = await page.locator('[data-hud="llamada"] .llamada__opcion').count();
    comprobar("en el peldaño de cabina sale la tarjeta de elegir, con tres", hay === 3, `${hay} botones`);
    await page.screenshot({ path: `${SALIDA}/eleccion-tableta.png` });
    console.log(`    foto: ${SALIDA}/eleccion-tableta.png`);
    await page.setViewportSize({ width: 844, height: 390 });
    await pausa(800);
    await page.screenshot({ path: `${SALIDA}/eleccion-telefono-tumbado.png` });
    console.log(`    foto: ${SALIDA}/eleccion-telefono-tumbado.png`);
    const caja = await page.locator('[data-hud="llamada"]').boundingBox();
    comprobar(
      "y en el teléfono tumbado cabe entera",
      caja && caja.x >= 0 && caja.y >= 0 && caja.x + caja.width <= 844 && caja.y + caja.height <= 390,
      caja ? `${Math.round(caja.x)},${Math.round(caja.y)} ${Math.round(caja.width)}×${Math.round(caja.height)}` : "no está",
    );
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator('[data-hud="llamada"] [data-posicion="encola"]').dispatchEvent("pointerdown");
    await pausa(500);
    const elegida = await page.evaluate(() => globalThis.__oga.cantados().filter((c) => c.startsWith("autoinformación elegida")));
    comprobar("al elegir la buena, se apunta sin «tocaba»", elegida.at(-1)?.startsWith("autoinformación elegida: encola [") === true, elegida.join(" | "));
    const buena = await page.locator(".llamada__opcion--buena").getAttribute("data-posicion");
    comprobar("y se pone en verde", buena === "encola", buena ?? "ninguna");
    await page.screenshot({ path: `${SALIDA}/eleccion-respondida.png` });
    console.log(`    foto: ${SALIDA}/eleccion-respondida.png`);
  }
  const enBase = await volarElTramo(page, 3, 6, 0.1);
  const base = dela(enBase.cantados, "base");
  comprobar("en la base, «base», una vez", base.length === 1, base.join(" | "));
  comprobar("y el viento en cola no se vuelve a cantar", dela(enBase.cantados, "encola").length === 0);
  if (CABINA) {
    await page.locator('[data-hud="llamada"] [data-posicion="encola"]').dispatchEvent("pointerdown");
    await pausa(500);
    const elegida = await page.evaluate(() => globalThis.__oga.cantados().filter((c) => c.startsWith("autoinformación elegida")));
    comprobar(
      "al elegir una que no es, se ve cuál era y se sigue",
      elegida.at(-1)?.startsWith("autoinformación elegida: encola (tocaba base)") === true,
      elegida.join(" | "),
    );
    const buena = await page.locator(".llamada__opcion--buena").getAttribute("data-posicion");
    comprobar("la buena, en verde", buena === "base", buena ?? "ninguna");
    await page.screenshot({ path: `${SALIDA}/eleccion-otra.png` });
    console.log(`    foto: ${SALIDA}/eleccion-otra.png`);
  }
  const enFinal = await volarLaFinal(page);
  const final = dela(enFinal.cantados, "final");
  comprobar("en final, «final», una vez", final.length === 1, final.join(" | "));
  const traza = { tramo: TRAMO, avion: AVION, tarjeta, enCola, enBase, enFinal };
  writeFileSync(`${SALIDA}/autoinformacion-${AVION}-${TRAMO}.json`, JSON.stringify(traza, null, 1));
  console.log(`    traza: ${SALIDA}/autoinformacion-${AVION}-${TRAMO}.json`);
  console.log("  registro de cantos:");
  for (const c of [...enCola.cantados, ...enBase.cantados, ...enFinal.cantados]) console.log(`    ${c}`);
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

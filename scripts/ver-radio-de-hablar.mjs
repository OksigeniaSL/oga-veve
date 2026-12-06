/**
 * **La radio de hablar, y tocar la torre en la carta** (H181), fotografiadas
 * con la tarjeta de verdad.
 *
 * Arranca el escenario en tierra en el peldaño de la radio, con el avión que
 * se pida, y fotografía la ventanilla COM del cuadro (la torre en la activa y
 * la aproximación de salida en la reserva). Abre el plano, toca con el dedo la
 * frecuencia de la torre de otro campo y vuelve a fotografiar: el plano con su
 * franja, y el cuadro con esa frecuencia en la reserva.
 *
 *   node scripts/ver-radio-de-hablar.mjs <carpeta> [escenario] [avion] [campo]
 *
 * Por defecto, Los Rodeos con el JAZ 60 y la torre de La Palma (GCLA). El
 * puerto, `OGA_PUERTO`. Dice con qué tarjeta se dibujó cada captura.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const SALIDA = process.argv[2] ?? "capturas-radio-de-hablar";
const SITIO = process.argv[3] ?? "tenerife-norte";
const AVION = process.argv[4] ?? "jaz-60";
const CAMPO = process.argv[5] ?? "GCLA";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5604);

mkdirSync(SALIDA, { recursive: true });
const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, watch: null },
  logLevel: "error",
});
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
try {
  const contexto = await navegador.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1.5,
    hasTouch: true,
  });
  const page = await contexto.newPage();
  page.on("pageerror", (e) => console.log(`  ERROR en la página: ${e.message}`));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(`${BASE}/?escenario=${SITIO}&tramo=taguato-ruvicha&avion=${AVION}&hora=12`);
  await page.waitForSelector('[data-hud="mapa-boton"]', { state: "attached", timeout: 120000 });
  await page.waitForTimeout(6000);
  const tarjeta = await page.evaluate(() => {
    const g = document.createElement("canvas").getContext("webgl");
    const i = g?.getExtension("WEBGL_debug_renderer_info");
    return i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : "sin WebGL";
  });
  const com = () => page.evaluate(() => globalThis.__oga?.radioDeHablar?.() ?? null);
  const enLaVentanilla = () =>
    page.evaluate(() => ({
      activa: document.querySelector('[data-com="activa"]')?.textContent ?? null,
      reserva: document.querySelector('[data-com="reserva"]')?.textContent ?? null,
      seVe: getComputedStyle(document.querySelector('[data-hud="radio-de-hablar"]') ?? document.body).visibility,
    }));
  console.log(`tarjeta: ${tarjeta}`);
  console.log(`antes: ${JSON.stringify(await com())} · ventanilla ${JSON.stringify(await enLaVentanilla())}`);
  await page.screenshot({ path: `${SALIDA}/1-en-tierra.png` });
  await page.evaluate(() => document.querySelector('[data-hud="mapa-boton"]')?.click());
  await page.waitForTimeout(2500);
  // Más lejos, para que entren las torres de las otras islas.
  for (let i = 0; i < 2; i++) {
    await page.evaluate(() => document.querySelector('[data-hud="mapa"] [data-accion="lejos"]')?.click());
    await page.waitForTimeout(900);
  }
  const rotulo = await page.evaluate((oaci) => {
    const m = globalThis.__oga;
    for (const tipo of ["twr", "afis", "frecuencia"]) {
      const d = m?.dondeTocarEnElPlano?.(tipo);
      if (d) return { ...d, tipo, oaci };
    }
    return null;
  }, CAMPO);
  /*
   * La de la torre del campo pedido, si está en el plano; si no, la de otro
   * campo de las islas, que no sea la que ya está en la activa; y si no, la
   * primera que haya.
   */
  const pedida = await page.evaluate(async (oaci) => {
    const { frecuenciasDeLaCarta } = await import("/src/world/frecuencias-publicadas.ts");
    const activa = globalThis.__oga?.radioDeHablar?.()?.activa ?? null;
    for (const o of [oaci, "GCTS", "GCLP", "GCHI", "GCRR", "GCFV", "GCLA", "GCGM"]) {
      const t = frecuenciasDeLaCarta(o)?.torre;
      if (!t || t.f.cifra === activa) continue;
      const d = globalThis.__oga?.dondeTocarEnElPlano?.(t.servicio.toLowerCase(), `${t.servicio} ${t.f.cifra}`);
      if (d) return d;
    }
    return null;
  }, CAMPO);
  const donde = pedida ?? rotulo;
  if (!donde) {
    console.log("no hay frecuencia de torre a la vista en el plano");
  } else {
    console.log(`toco ${donde.rotulo} en ${donde.x.toFixed(0)}, ${donde.y.toFixed(0)}`);
    /*
     * El clic, en el lienzo de encima del plano y en ese punto: es el que
     * escucha `tocarElPlano`. Con el dedo en la página, lo que hubiera encima
     * del plano en ese punto se llevaba el toque.
     */
    await page.evaluate(({ x, y }) => {
      const lienzos = [...document.querySelectorAll('[data-hud="mapa"] canvas')].at(-1)?.parentElement;
      lienzos?.dispatchEvent(new MouseEvent("click", { clientX: x, clientY: y, bubbles: true }));
    }, donde);
    await page.waitForTimeout(700);
    const franja = await page.evaluate(() => {
      const f = [...document.querySelectorAll(".toque-rotulo")].find((x) => !x.hidden);
      return f ? f.textContent?.replace(/\s+/g, " ").trim() : null;
    });
    console.log(`franja: ${franja}`);
    await page.screenshot({ path: `${SALIDA}/2-toque-en-el-plano.png` });
    console.log(`despues: ${JSON.stringify(await com())}`);
    await page.evaluate(() => document.querySelector('[data-hud="mapa-boton"]')?.click());
    await page.waitForTimeout(1500);
    console.log(`ventanilla: ${JSON.stringify(await enLaVentanilla())}`);
    await page.screenshot({ path: `${SALIDA}/3-en-la-reserva.png` });
  }
  await contexto.close();
} finally {
  await navegador.close();
  await server.close();
}

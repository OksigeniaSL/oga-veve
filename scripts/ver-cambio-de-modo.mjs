/**
 * **El cambio de modo que se lee, en el navegador** (H207, issue #95).
 *
 * En el JAZ 90 en el aire, con el automático puesto, se baja la ventanilla
 * ALT —el vertical pasa a FLCH, los gases al ralentí y la velocidad al
 * morro— y luego se sube por encima —la vuelta: sube aunque se viniera
 * bajando, lo del Asiana 214—. En Tukã, Taguató y Taguató Ruvicha; y en
 * Guyrami, donde el modelo sencillo cambia de nivel en V/S con los gases en
 * SPD, que no se lea nada. Apunta cuándo se ve —el recuadro del FMA, la glosa,
 * el avión de la palanca que late— y cuándo se dice, y saca fotos del cuadro
 * en la tablet y en el teléfono tumbado, con la pantalla de vuelo en grande.
 *
 * Falla si el cambio no se recuadra donde se lee el FMA, si la palanca no
 * late, si la instructora lo pide en el peldaño de cabina, o si no lo pide en
 * los de abajo (sin grabar todavía, se apunta como «sin grabar, no se pide»:
 * eso cuenta como pedido).
 *
 * Uso: `OGA_PUERTO=5693 OGA_GPU=1 node scripts/ver-cambio-de-modo.mjs carpeta`.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const FOTOS = process.argv[2];
if (!FOTOS) {
  console.error("  uso: node scripts/ver-cambio-de-modo.mjs carpeta");
  process.exit(2);
}
mkdirSync(FOTOS, { recursive: true });
const CON_GPU = process.env.OGA_GPU === "1";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);

const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false } });
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: CON_GPU
    ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
    : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"],
});

/** Lo que se ve del cambio ahora mismo. */
const loQueSeVe = () => {
  const o = globalThis.__oga;
  const vis = (el) => !!el && el.getAttribute("visibility") !== "hidden" && getComputedStyle(el).display !== "none" && getComputedStyle(el).visibility !== "hidden";
  const texto = (sel) => document.querySelector(sel)?.textContent ?? null;
  const quien = document.querySelector('[data-hud="gas-quien"]');
  return {
    t: +(performance.now() / 1000).toFixed(1),
    fma: {
      gases: texto('[data-fma="gases"]'),
      vertical: texto('[data-fma="vertical"]'),
      glosaGases: texto('[data-fma-glosa="gases"]'),
      glosaVertical: texto('[data-fma-glosa="vertical"]'),
      seLeeLaGlosa: vis(document.querySelector('[data-fma-glosa="vertical"]')),
      seLeeElFma: vis(document.querySelector('[data-cristal="fma"]')),
    },
    recuadros: [...document.querySelectorAll("[data-fma-caja]")]
      .filter((r) => r.getAttribute("visibility") === "visible")
      .map((r) => r.dataset.fmaCaja),
    lateLaPalanca: !!quien?.classList.contains("motor__quien--late"),
    renderer: o.renderer?.() ?? null,
  };
};

const fallos = [];
const traza = [];
const vuelo = async (tramo, viewport, telefono) => {
  const page = await navegador.newPage({ viewport, ...(telefono ? { hasTouch: true, isMobile: true } : {}) });
  page.on("pageerror", (e) => console.log(`  ${tramo} ERROR:`, e.message));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(`${BASE}/?escenario=tenerife-norte&hora=12&leccion=despegue&tramo=${tramo}&avion=jaz-90`);
  await page.bringToFront();
  await page.waitForFunction(() => globalThis.__oga?.aeronave?.().deVerdad === true, null, { timeout: 120000 });
  // En el aire, a unos cinco mil pies sobre el suelo, recto y con gas.
  await page.evaluate(() => {
    const o = globalThis.__oga;
    const a = o.avion();
    const { x, z } = o.estado().position;
    o.pilotar((c) => {
      c.engineOn = true;
      c.throttle = 0.7;
      c.elevator = 0;
      c.aileron = 0;
      c.brakes = 0;
    });
    o.colocar(x, o.suelo(x, z) + 1500, z, (a.aproximacion ?? 70) * 1.7);
  });
  await page.waitForTimeout(2500);
  await page.evaluate(() => globalThis.__oga.pilotoAutomatico(true));
  // Que pase el recuadro de ponerlo, y lo que cuente la instructora de los gases.
  await page.waitForTimeout(13000);
  if (telefono) {
    await page.locator('[data-tel-grande="actitud"]').first().click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(800);
  }
  const pies = await page.evaluate(() => Math.round(globalThis.__oga.estado().position.y / 0.3048));
  const resultado = {};
  for (const [que, ventanilla] of [
    ["baja", Math.round((pies - 3000) / 100) * 100],
    ["sube", Math.round((pies + 3000) / 100) * 100],
  ]) {
    const desde = await page.evaluate(() => globalThis.__oga.cantados().length);
    await page.evaluate((v) => globalThis.__oga.ponerVentanillaAlt(v), ventanilla);
    const muestras = [];
    for (const espera of [300, 700, 2000]) {
      await page.waitForTimeout(espera);
      muestras.push(await page.evaluate(loQueSeVe));
    }
    await page.screenshot({ path: `${FOTOS}/${tramo}${telefono ? "-telefono" : ""}-${que}.png` });
    await page.waitForTimeout(12000);
    const cantados = await page.evaluate((d) => globalThis.__oga.cantados().slice(d), desde);
    const delModo = cantados.filter((c) => /modo: la velocidad al morro|vuelo\.modo\./.test(c));
    resultado[que] = { ventanilla, muestras, delModo };
    traza.push({ tramo, telefono, que, ventanilla, muestras, delModo });
    console.log(`  ${tramo}${telefono ? " (teléfono)" : ""} ${que} a ${ventanilla} ft:`);
    for (const m of muestras) console.log(`    ${JSON.stringify(m)}`);
    for (const c of delModo) console.log(`    · ${c}`);
    /*
     * En Guyrami el modelo es el sencillo y el automático cambia de nivel en
     * V/S con los gases en SPD: la velocidad no cambia de mano y no hay nada
     * que leer. Que no se lea nada es lo que se comprueba.
     */
    if (tramo === "guyrami") {
      if (delModo.length) fallos.push(`${tramo} ${que}: lee un cambio que el modelo sencillo no tiene`);
      continue;
    }
    // Lo que se ve.
    const primera = muestras[0];
    if (!muestras.some((m) => m.lateLaPalanca)) fallos.push(`${tramo} ${que}: la palanca no late`);
    if (primera.fma.seLeeElFma && !(primera.recuadros.includes("gases") && primera.recuadros.includes("vertical")))
      fallos.push(`${tramo} ${que}: el FMA no recuadra las dos columnas`);
    if (!delModo.some((c) => c.startsWith("modo: la velocidad al morro")))
      fallos.push(`${tramo} ${que}: el juego no vio el cambio`);
    // Lo que se dice: en los de abajo se pide; en el de cabina, no.
    const pedido = delModo.some((c) => /vuelo\.modo\.flch\w+(\.sinVer)?(:| )/.test(c) && !c.startsWith("modo:"));
    if (tramo === "taguato-ruvicha" && pedido) fallos.push(`${tramo} ${que}: la instructora lo explica en cabina`);
    if (tramo !== "taguato-ruvicha" && !pedido)
      fallos.push(`${tramo} ${que}: la instructora no lo pide`);
  }
  await page.close();
  return resultado;
};

try {
  for (const tramo of ["taguato", "tuka", "taguato-ruvicha", "guyrami"])
    await vuelo(tramo, { width: 1280, height: 800 }, false);
  await vuelo("taguato", { width: 844, height: 390 }, true);
} finally {
  await navegador.close();
  await server.close();
}
writeFileSync(`${FOTOS}/traza.json`, JSON.stringify(traza, null, 2));
if (fallos.length) {
  console.log(`\n  ✗ ${fallos.length}: ${fallos.join(" · ")}`);
  process.exit(1);
}
console.log(`\n  ✓ fotos y traza en ${FOTOS}`);

/**
 * **El transpondedor, mirado con la GPU** (H185): la ventanilla XPDR al lado
 * de la COM, en el cuadro plano y en la chapa de la cabina en 3D.
 *
 * Por toma: el escenario recién arrancado en el peldaño que da cifras, con
 * el código del vuelo de ese campo —el 2000 con torre, el 7000 en La Gomera,
 * que tiene AFIS—, y, si la toma lo pide, con un código de emergencia puesto
 * como lo pone el juego (`ponerElCodigo`, el mismo del fallo de radio y del
 * MAYDAY), fotografiado cuando ya está marcado entero.
 *
 * Uso: `node scripts/ver-transpondedor.mjs <carpeta>`. El puerto, `OGA_PUERTO`.
 * Dice con qué tarjeta se dibujó cada captura y lo que enseñaba la ventanilla.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const D = process.argv[2] ?? "/tmp/ver-transpondedor";
mkdirSync(D, { recursive: true });
const PUERTO = Number(process.env.OGA_PUERTO ?? 5298);
const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, watch: null },
  logLevel: "error",
});
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"],
});

const TOMAS = [
  // [nombre, escenario, avión, vista, código que se pone o null]
  ["rodeos-jaz20-cuadro", "tenerife-norte", "jaz-20", "chase", null],
  ["gomera-jaz20-cuadro", "la-gomera", "jaz-20", "chase", null],
  ["rodeos-jaz20-cuadro-7600", "tenerife-norte", "jaz-20", "chase", "7600"],
  ["rodeos-jaz20-cabina-7600", "tenerife-norte", "jaz-20", "cockpit", "7600"],
  ["pettirossi-jaz60-cabina", "pettirossi", "jaz-60", "cockpit", null],
  ["pettirossi-jaz60-cabina-7700", "pettirossi", "jaz-60", "cockpit", "7700"],
  ["rodeos-jaz90-cabina-7700", "tenerife-norte", "jaz-90", "cockpit", "7700"],
];

try {
  for (const [nombre, esc, avion, vista, codigo] of TOMAS) {
    const page = await navegador.newPage({ viewport: { width: 1280, height: 800 }, locale: "es-PY" });
    page.on("pageerror", (e) => console.log(`  ${nombre} · error: ${e.message.slice(0, 160)}`));
    await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
    await page.goto(`${BASE}/?escenario=${esc}&hora=11&tramo=taguato&avion=${avion}&meteo=&teselas=0`);
    await page.waitForFunction(() => globalThis.__oga?.estado?.(), null, { timeout: 120000 }).catch(() => {});
    await page.evaluate(() => globalThis.__ogaEmpezar?.());
    if (vista !== "chase") await page.evaluate((v) => globalThis.__oga?.ponerVista?.(v), vista);
    await page.waitForTimeout(3500);
    if (codigo) {
      await page.evaluate((c) => globalThis.__oga?.juegoParaTrazas?.().ponerElCodigo(c), codigo);
      // Cuatro ruedas a ocho décimas, y algo más: marcado entero.
      await page.waitForTimeout(4500);
    }
    await page.screenshot({ path: `${D}/${nombre}.png` });
    const visto = await page.evaluate(() => {
      const o = globalThis.__oga;
      const caja = document.querySelector('[data-hud="transpondedor"]');
      let chapa = null;
      o?.escena?.()?.traverse((x) => {
        if (x.name === "radio-de-hablar") chapa = x;
      });
      const gl = document.createElement("canvas").getContext("webgl");
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      return {
        juego: o?.transpondedor?.() ?? null,
        cuadro: caja
          ? {
              codigo: caja.querySelector('[data-xpdr="codigo"]')?.textContent ?? "",
              modo: caja.querySelector('[data-xpdr="modo"]')?.textContent ?? "",
              ambar: caja.hasAttribute("data-especial"),
              visible: getComputedStyle(caja).visibility !== "hidden",
            }
          : null,
        chapa3d: chapa ? chapa.visible : null,
        tarjeta: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "?",
      };
    });
    console.log(`  ${nombre} → ${D}/${nombre}.png · ${JSON.stringify(visto)}`);
    await page.close();
  }
} finally {
  await navegador.close();
  await server.close();
}

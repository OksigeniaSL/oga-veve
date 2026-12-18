/**
 * **El lado verde y el lado seco, en el juego** (#87): se pone el avión a
 * cinco kilómetros de la raya del alisio, por el lado verde, por encima de
 * la cresta y con el morro hacia ella, y se espera a que la instructora la
 * señale. Captura desde fuera y desde la cabina, con el nombre de la tarjeta
 * gráfica en cada una: lo visual se juzga con la de verdad.
 *
 * Uso:
 *     OGA_PUERTO=5694 OGA_GPU=1 node scripts/ver-lado-verde.mjs [carpeta] [peldaño]
 *
 * La raya y dónde poner el avión salen del mismo fichero que usa el juego,
 * `data/hitos/lado-verde-y-seco.json`, pasado al marco de cada escenario con
 * la cuenta de `dondeCae`.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const D = process.argv[2] ?? "/tmp";
const TRAMO = process.argv[3] ?? "taguato";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5694);
const CON_GPU = process.env.OGA_GPU === "1";
mkdirSync(D, { recursive: true });

const R = 6371008;
const rad = (g) => (g * Math.PI) / 180;
const dondeCae = (o, p) => ({
  x: R * rad(p[1] - o.lon) * Math.cos(rad((o.lat + p[0]) / 2)),
  z: -R * rad(p[0] - o.lat),
});
const RAYA = JSON.parse(readFileSync("data/hitos/lado-verde-y-seco.json", "utf8"));
const origenDe = (icao) => JSON.parse(readFileSync(`data/aerodromes/${icao}.aero.json`, "utf8")).origin;

/** Dónde se mira en cada isla: un tramo de la Dorsal y uno de la cumbre de Gran Canaria. */
const SITIOS = [
  { escenario: "tenerife-norte", icao: "gcxo", isla: "tenerife", cresta: [28.37296, -16.4581] },
  { escenario: "gran-canaria", icao: "gclp", isla: "gran-canaria", cresta: [28.02032, -15.61589] },
];
const METAR = "METAR GCXO 181100Z 03012KT 9999 FEW040 21/14 Q1020";

const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false, strictPort: true } });
let navegador;
try {
  await server.listen();
  const BASE = baseDe(server, PUERTO);
  navegador = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: CON_GPU
      ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
      : ["--headless=new"],
  });
  for (const sitio of SITIOS) {
    const tramo = RAYA.islas
      .find((i) => i.isla === sitio.isla)
      .tramos.find((t) => Math.abs(t.cresta[0] - sitio.cresta[0]) < 1e-4 && Math.abs(t.cresta[1] - sitio.cresta[1]) < 1e-4);
    const o = origenDe(sitio.icao);
    const c = dondeCae(o, tramo.cresta);
    const v = dondeCae(o, tramo.verde);
    // Dos veces lo que hay de la cresta al punto verde: unos cinco kilómetros, por el lado verde.
    const avion = { x: c.x + (v.x - c.x) * 2, z: c.z + (v.z - c.z) * 2 };
    const y = tramo.cresta[2] + 1500;
    // El rumbo hacia la cresta, desde el norte —la Z negativa— hacia el este, en radianes.
    const rumbo = Math.atan2(c.x - avion.x, -(c.z - avion.z));

    const page = await navegador.newPage({ viewport: { width: 1280, height: 720 }, locale: "es-PY" });
    page.on("pageerror", (e) => console.log("  ERROR:", e.message.slice(0, 200)));
    await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
    await page.goto(
      `${BASE}/?escenario=${sitio.escenario}&hora=11&leccion=aterrizaje&tramo=${TRAMO}&avion=jaz-20` +
        `&metar=${encodeURIComponent(METAR)}`,
    );
    await page.waitForFunction(() => !!globalThis.__oga?.estado && !!globalThis.__oga?.raya, null, { timeout: 240000 });
    await page.waitForTimeout(6000);
    const tarjeta = await page.evaluate(() => {
      const gl = globalThis.__oga.pintor().getContext();
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "sin nombre";
    });
    console.log(`\n  ${sitio.isla} · ${tarjeta}`);
    console.log(`    cresta ${tramo.cresta.join(", ")} · avión a ${Math.round(Math.hypot(c.x - avion.x, c.z - avion.z))} m, a ${y} m`);
    await page.evaluate(
      ({ avion, y, rumbo }) => {
        const o = globalThis.__oga;
        o.colocar(avion.x, y, avion.z, 55, rumbo);
        // Quieto en su sitio y volando de verdad: parado en el aire saltarían los avisos.
        o.pilotar((c) => {
          o.estado().position.set(avion.x, y, avion.z);
          c.throttle = 0.6;
        });
        o.ponerVista("chase");
      },
      { avion, y, rumbo },
    );
    let visto = null;
    for (let i = 0; i < 90; i++) {
      await page.waitForTimeout(1000);
      visto = await page.evaluate(() => {
        const o = globalThis.__oga;
        return { raya: o.raya(), tarjeta: o.tarjeta(), fase: o.fase() };
      });
      if (visto.raya.dicha) break;
    }
    console.log(`    fase ${visto.fase} · raya ${JSON.stringify(visto.raya)} · tarjeta ${JSON.stringify(visto.tarjeta)}`);
    const cantos = await page.evaluate(() => globalThis.__oga.cantados().filter((c) => String(c).includes("lado verde")));
    console.log(`    ${cantos.join(" · ") || "sin canto"}`);
    if (!visto.raya.dicha) {
      await page.screenshot({ path: `${D}/${sitio.isla}-sin-raya.png` });
      await page.close();
      continue;
    }
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${D}/${sitio.isla}-${TRAMO}-fuera.png` });
    await page.evaluate(() => globalThis.__oga.ponerVista("cockpit"));
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${D}/${sitio.isla}-${TRAMO}-cabina.png` });
    // Y lo que se ve tocando la tarjeta: la cabeza se gira hacia la cresta.
    const giro = await page.evaluate(() => globalThis.__oga.mirarHaciaLoSenalado());
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${D}/${sitio.isla}-${TRAMO}-cabina-mirando.png` });
    console.log(`    tocando la tarjeta: ${giro ? "la cabeza se gira hacia la cresta" : "no gira"}`);
    console.log(`    → ${D}/${sitio.isla}-${TRAMO}-fuera.png y -cabina.png`);
    await page.close();
  }
} finally {
  await navegador?.close();
  await server.close();
}

/**
 * **La isla inventada desde el aire** (#14): fotos con la tarjeta de verdad
 * para juzgar el relieve y la paleta, y lo que cuesta dibujarla.
 *
 * La paleta es lo que más cuesta de un escenario inventado, y una paleta no se
 * juzga en una prueba: se mira. Así que se vuela a los sitios desde donde se
 * lee una isla —de lejos y entera, de cerca sobre los barrancos, por la costa
 * de los acantilados— y en final de la 14, que es lo que se ve aterrizando.
 *
 * Uso: `OGA_PUERTO=5694 OGA_FOTOS=carpeta node scripts/ver-la-isla.mjs`
 * Con `OGA_ESCENARIO=otro` fotografía otro escenario desde los mismos sitios
 * relativos a su pista, para comparar.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5694);
const FOTOS = process.env.OGA_FOTOS ?? "fotos-isla";
const ESCENARIO = process.env.OGA_ESCENARIO ?? "isla-yvyty";
mkdirSync(FOTOS, { recursive: true });

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, strictPort: true },
  logLevel: "warn",
});
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"],
});

let codigo = 1;
try {
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 800 }, locale: "es-PY" });
  const page = await contexto.newPage();
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 200)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(`${BASE}/?escenario=${ESCENARIO}&avion=jaz-20&hora=11&meteo=&viento=130/12`);
  await page.waitForFunction(() => globalThis.__oga?.sueloDeVuelo != null, null, { timeout: 180_000 });
  await pausa(4000);
  const tarjeta = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "¿?";
  });
  console.log(`  tarjeta: ${tarjeta}`);

  // La pista del escenario, para ponerlo todo relativo a ella.
  const pista = await page.evaluate(() => globalThis.__oga.pista?.() ?? null);
  const p = pista ?? { x: -2420, z: 2340, heading: 130, length: 1000 };
  console.log(`  pista: ${JSON.stringify(p)}`);
  const rad = (g) => (g * Math.PI) / 180;
  /** Un punto a `m` metros de la pista hacia el rumbo `g`. */
  const desde = (m, g, o = p) => ({ x: o.x + m * Math.sin(rad(g)), z: o.z - m * Math.cos(rad(g)) });

  /** El avión en `q`, a `alto` m sobre el mar, mirando a `hacia`, durante `ms`. */
  const ponerEn = async (q, alto, hacia, ms = 1500, velocidad = 45) => {
    const fin = Date.now() + ms;
    do {
      await page.evaluate(
        ({ q, alto, hacia, velocidad }) => {
          const o = globalThis.__oga;
          const rumbo = Math.atan2(hacia.x - q.x, -(hacia.z - q.z));
          o.colocar(q.x, alto, q.z, velocidad, rumbo);
        },
        { q, alto, hacia, velocidad },
      );
      await pausa(120);
    } while (Date.now() < fin);
  };
  const foto = async (nombre, vista = "chase") => {
    await page.evaluate((v) => globalThis.__oga.ponerVista(v), vista);
    await pausa(700);
    await page.screenshot({ path: `${FOTOS}/${nombre}.png` });
    console.log(`    foto: ${FOTOS}/${nombre}.png`);
  };
  const medir = (cuadros = 120) =>
    page.evaluate(
      (n) =>
        new Promise((listo) => {
          const t = [];
          let antes = performance.now();
          const uno = (ahora) => {
            t.push(ahora - antes);
            antes = ahora;
            if (t.length < n) requestAnimationFrame(uno);
            else {
              t.shift();
              t.sort((a, b) => a - b);
              const c = globalThis.__oga.coste();
              listo({ mediana: t[Math.floor(t.length / 2)], p95: t[Math.floor(t.length * 0.95)], ...c });
            }
          };
          requestAnimationFrame(uno);
        }),
      cuadros,
    );

  // El centro de la isla, a ojo desde la pista: tres kilómetros y pico al nordeste.
  const centro = desde(3300, 40);

  // De lejos y entera, desde el sudoeste, como se la ve llegando.
  await ponerEn(desde(11000, 220, centro), 1500, centro, 3000);
  await foto("lejos-sudoeste");
  const c1 = await medir();
  console.log(`  coste de lejos: ${JSON.stringify(c1)}`);
  // Desde el noroeste, con el sol de cara.
  await ponerEn(desde(9000, 320, centro), 1800, centro, 2500);
  await foto("lejos-noroeste");
  // Por la costa de barlovento, la de los acantilados.
  await ponerEn(desde(6500, 130, centro), 500, centro, 2500);
  await foto("acantilados-sudeste");
  // Sobre los barrancos, a media ladera, desde el norte.
  await ponerEn(desde(5200, 20, centro), 900, centro, 2500);
  await foto("barrancos-norte");
  const c2 = await medir();
  console.log(`  coste sobre los barrancos: ${JSON.stringify(c2)}`);
  // La repisa desde el mar: la pista entre el agua y la montaña.
  await ponerEn(desde(1800, p.heading + 90), 350, p, 2500);
  await foto("repisa-desde-el-mar");
  // En final de la 14: tres kilómetros por detrás del umbral, a tres grados.
  const umbral = desde(p.length / 2, p.heading + 180);
  const enFinal = desde(3000, p.heading + 180, umbral);
  await ponerEn(enFinal, 30 + 3000 * Math.tan(rad(3)), umbral, 3000, 33);
  await foto("final-14");
  await foto("final-14-cabina", "cockpit");
  const c3 = await medir();
  console.log(`  coste en final: ${JSON.stringify(c3)}`);
  // A dos kilómetros, desde detrás: la pista delante y la isla a la izquierda.
  const aDos = desde(2000, p.heading + 180, umbral);
  await ponerEn(aDos, 30 + 2000 * Math.tan(rad(3)), umbral, 2500, 33);
  await foto("final-14-a-2-km");
  // Corta final, a un kilómetro.
  const corta = desde(1000, p.heading + 180, umbral);
  await ponerEn(corta, 30 + 1000 * Math.tan(rad(3)), umbral, 2500, 33);
  await foto("corta-final-14-cabina", "cockpit");

  if (errores.length) console.log(`  ✗ errores en la página: ${errores.join(" | ")}`);
  else codigo = 0;
} finally {
  await navegador.close();
  await server.close();
}
process.exit(codigo);

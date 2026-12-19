/**
 * **Las misiones de mirador, en el juego** (#87, #29): se abre la misión, se
 * pone el avión **del lado que no es** —encima del lago de Itaipú, aguas
 * arriba del Monday, demasiado alto sobre Trinidad— hasta que el modelo del
 * sitio está puesto, y se comprueba que la foto no sale; luego se pone en el
 * mirador, con el morro hacia el sitio, y se espera a que salga. Captura desde
 * la cabina y desde fuera con la foto en la tarjeta, y el nombre de la
 * tarjeta gráfica en cada una: lo visual se juzga con la de verdad.
 *
 * Uso:
 *     OGA_PUERTO=5693 OGA_GPU=1 node scripts/ver-miradores.mjs [carpeta]
 *
 * Los puntos salen de las misiones mismas, `src/content/missions.ts`: se leen
 * del fuente para no copiarlos aquí.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const D = process.argv[2] ?? "/tmp";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const CON_GPU = process.env.OGA_GPU === "1";
mkdirSync(D, { recursive: true });

/** Un punto del fuente: `export const NOMBRE = { x: …, z: …, cota: … };`. */
const FUENTE = readFileSync("src/content/missions.ts", "utf8");
function punto(nombre) {
  const m = FUENTE.match(new RegExp(`export const ${nombre} = \\{ x: (-?[\\d.]+), z: (-?[\\d.]+), cota: (-?[\\d.]+) \\}`));
  if (!m) throw new Error(`no encuentro ${nombre}`);
  return { x: Number(m[1]), z: Number(m[2]), cota: Number(m[3]) };
}
const ITAIPU = punto("ITAIPU_DESDE_GUARANI");
const MONDAY = punto("MONDAY_DESDE_GUARANI");
const TRINIDAD = punto("TRINIDAD_DESDE_ENCARNACION");

const rad = (g) => (g * Math.PI) / 180;
/** A `d` m del sitio en el rumbo `desde`, a `h` sobre su cota, mirando al sitio. */
const en = (s, desde, d, h, girado = 0) => ({
  x: s.x + d * Math.sin(rad(desde)),
  y: s.cota + h,
  z: s.z - d * Math.cos(rad(desde)),
  rumbo: rad((desde + 180 + girado) % 360),
});

const VUELOS = [
  {
    escenario: "guarani",
    mision: "gigantes-de-agua",
    fotos: [
      { foto: "itaipu", sitio: "itaipu", mal: en(ITAIPU, 0, 3000, 400), bien: en(ITAIPU, 180, 3500, 400), hechos: 2 },
      { foto: "monday", sitio: "monday", mal: en(MONDAY, 270, 1900, 250), bien: en(MONDAY, 90, 1900, 250), hechos: 3 },
    ],
  },
  {
    escenario: "encarnacion",
    mision: "misiones-jesuiticas",
    fotos: [
      // Dándole la vuelta: al sur, rumbo oeste, con las ruinas a la derecha, por la ventanilla. De frente las tapa el morro.
      { foto: "trinidad", sitio: "trinidad", mal: en(TRINIDAD, 180, 600, 1500, -90), bien: en(TRINIDAD, 180, 600, 400, -90), hechos: 2 },
    ],
  },
];
const METAR = "METAR SGES 181100Z 04007KT 9999 FEW040 27/18 Q1015";

const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false, strictPort: true } });
let navegador;
let fallos = 0;
try {
  await server.listen();
  const BASE = baseDe(server, PUERTO);
  navegador = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: CON_GPU
      ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
      : ["--headless=new"],
  });
  for (const vuelo of VUELOS) {
    const page = await navegador.newPage({ viewport: { width: 1280, height: 720 }, locale: "es-PY" });
    page.on("pageerror", (e) => console.log("  ERROR:", e.message.slice(0, 200)));
    await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
    await page.goto(
      `${BASE}/?escenario=${vuelo.escenario}&hora=11&leccion=aterrizaje&tramo=taguato&avion=jaz-20` +
        `&mision=${vuelo.mision}&metar=${encodeURIComponent(METAR)}`,
    );
    await page.waitForFunction(() => !!globalThis.__oga?.estado && !!globalThis.__oga?.mision?.(), null, {
      timeout: 240000,
    });
    await page.waitForTimeout(4000);
    const tarjeta = await page.evaluate(() => {
      const gl = globalThis.__oga.pintor().getContext();
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "sin nombre";
    });
    console.log(`\n  ${vuelo.mision} · ${tarjeta}`);
    for (const f of vuelo.fotos) {
      const poner = (p) =>
        page.evaluate((p) => {
          const o = globalThis.__oga;
          o.colocar(p.x, p.y, p.z, 55, p.rumbo);
          // Quieto en su sitio y volando de verdad: parado en el aire saltarían los avisos.
          o.pilotar((c) => {
            o.estado().position.set(p.x, p.y, p.z);
            c.throttle = 0.6;
          });
        }, p);
      // Del lado que no es, hasta que el modelo esté puesto: ahí la foto no sale.
      await poner(f.mal);
      await page.waitForTimeout(600);
      const tarjetaAlLlegar = await page.evaluate(() => globalThis.__oga.tarjeta());
      console.log(`      del lado que no es, al llegar, la tarjeta: ${JSON.stringify(tarjetaAlLlegar)}`);
      let puesto = false;
      for (let i = 0; i < 90 && !puesto; i++) {
        await page.waitForTimeout(1000);
        puesto = await page.evaluate((id) => globalThis.__oga.sitios().some((s) => s.id === id && s.estado === "puesto"), f.sitio);
      }
      await page.waitForTimeout(3000);
      const antes = await page.evaluate(() => globalThis.__oga.mision());
      // Lo que se ve sin foto: desde la cabina, con la tarjeta que haya (la de la altura, si es eso lo que falta).
      await page.evaluate(() => globalThis.__oga.ponerVista("cockpit"));
      await page.waitForTimeout(1200);
      const tarjetaMal = await page.evaluate(() => globalThis.__oga.tarjeta());
      await page.screenshot({ path: `${D}/${f.foto}-sin-foto-cabina.png` });
      console.log(`      sin foto, la tarjeta: ${JSON.stringify(tarjetaMal)}`);
      const sinFoto = antes.hechos < f.hechos;
      console.log(`    ${f.foto}: modelo ${puesto ? "puesto" : "SIN PONER"} · del lado que no es, ${sinFoto ? "sin foto, bien" : "¡FOTO! mal"} (${antes.hechos}/${antes.total})`);
      if (!sinFoto) fallos++;
      // En el mirador, con el morro al sitio.
      await poner(f.bien);
      let m = null;
      for (let i = 0; i < 20; i++) {
        await page.waitForTimeout(250);
        m = await page.evaluate(() => globalThis.__oga.mision());
        if (m.hechos >= f.hechos) break;
      }
      const ganada = m.hechos >= f.hechos;
      if (!ganada) fallos++;
      await page.evaluate(() => globalThis.__oga.ponerVista("cockpit"));
      await page.waitForTimeout(1200);
      const enTarjeta = await page.evaluate(() => globalThis.__oga.tarjeta());
      await page.screenshot({ path: `${D}/${f.foto}-cabina.png` });
      await page.evaluate(() => globalThis.__oga.ponerVista("chase"));
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `${D}/${f.foto}-fuera.png` });
      const cantos = await page.evaluate(() => globalThis.__oga.cantados().filter((c) => String(c).startsWith("foto:")));
      console.log(`      en el mirador: ${ganada ? "foto ganada" : "SIN FOTO"} (${m.hechos}/${m.total}) · tarjeta ${JSON.stringify(enTarjeta)}`);
      console.log(`      ${cantos.join(" · ") || "sin canto de foto"} · dicho: ${m.dicho.map((d) => d.que).join(", ")}`);
      console.log(`      → ${D}/${f.foto}-cabina.png y -fuera.png`);
    }
    await page.close();
  }
} finally {
  await navegador?.close();
  await server.close();
}
console.log(fallos ? `\n  ${fallos} fallos` : "\n  todo bien");
process.exitCode = fallos ? 1 : 0;

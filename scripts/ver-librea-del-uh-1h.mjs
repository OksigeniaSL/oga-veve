/**
 * **La librea del JAZ 45 Chahã**, mirada en el juego: la de la casa, como la
 * del Kirikiri'i, con su matrícula en el botalón. Enmienda H300 del ADR 0026
 * (#199).
 *
 * En el portátil (1280×800) y en el teléfono apaisado (915×412, con dedo):
 *
 * - «¿Con qué volás?» de Tenerife Norte, con los dos helicópteros y los
 *   retratos que dicen las huellas (`src/ui/retratos-huellas.json`).
 * - Elegido el Chahã, al vuelo libre y a despegar: posado, desde fuera.
 * - Con cámaras propias, sin tocar la del juego: los dos costados enteros y la
 *   cola de cerca por los dos lados, que es donde van la matrícula y el sol.
 * - Y en el aire, a 80 kt y 150 m, desde fuera y de costado.
 *
 * Fotos con la tarjeta de verdad, y el nombre de la tarjeta en el informe:
 * si dice SwiftShader, las fotos no valen para juzgar la pintura.
 *
 * Uso: `OGA_PUERTO=5694 node scripts/ver-librea-del-uh-1h.mjs carpeta`
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5694);
const FOTOS = process.argv[2] ?? "fotos-librea-uh-1h";
mkdirSync(FOTOS, { recursive: true });
const HUELLAS = JSON.parse(readFileSync("src/ui/retratos-huellas.json", "utf8"));

const PANTALLAS = [
  { nombre: "portatil", width: 1280, height: 800, dedo: false },
  { nombre: "telefono", width: 915, height: 412, dedo: true, movil: true },
];

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false }, logLevel: "warn" });
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"],
});

const resultados = [];
const comprobar = (nombre, ok, detalle = "") => {
  resultados.push({ nombre, ok: !!ok, detalle });
  console.log(`  ${ok ? "✓" : "✗"} ${nombre}${detalle ? `  —  ${detalle}` : ""}`);
};

async function tocar(page, selector, dedo) {
  const el = page.locator(selector).first();
  await el.scrollIntoViewIfNeeded();
  if (dedo) await el.tap();
  else await el.click();
  await pausa(400);
}

/**
 * Pinta la escena con una cámara propia y la guarda: el costado o la cola,
 * mirados en horizontal desde `lado` (−1 a la izquierda del aparato, 1 a la
 * derecha). `adelante` es dónde se mira a lo largo, en metros desde el centro
 * de gravedad hacia el morro, y `distancia` y `campo`, de dónde y con qué
 * campo. Lo pinta el mismo pintor del juego, con sus luces y su cielo.
 */
async function foto(page, ruta, { lado, adelante, alto, distancia, campo }) {
  const url = await page.evaluate(
    ({ lado, adelante, alto, distancia, campo }) => {
      const o = globalThis.__oga;
      const s = o.estado();
      const V = o.aeronave().grupo.position.constructor;
      const Camara = o.camaraViva().constructor;
      const pintor = o.pintor();
      const lienzo = pintor.domElement;
      const delante = new V(0, 0, -1).applyQuaternion(s.orientation);
      const plano = new V(delante.x, 0, delante.z).normalize();
      const derecha = new V(-plano.z, 0, plano.x);
      const centro = new V(s.position.x, s.position.y + alto, s.position.z).addScaledVector(plano, adelante);
      const cam = new Camara(campo, lienzo.width / lienzo.height, 0.3, 20000);
      cam.position.copy(centro).addScaledVector(derecha, lado * distancia);
      cam.lookAt(centro);
      cam.updateMatrixWorld();
      pintor.setRenderTarget(null);
      pintor.render(o.escena(), cam);
      return lienzo.toDataURL("image/png");
    },
    { lado, adelante, alto, distancia, campo },
  );
  writeFileSync(ruta, Buffer.from(url.split(",")[1], "base64"));
}

/** Las de fuera con cámaras propias: los dos costados y la cola de cerca. */
async function fotosDeFuera(page, prefijo) {
  for (const [lado, nombre] of [
    [-1, "izquierda"],
    [1, "derecha"],
  ]) {
    await foto(page, `${prefijo}-costado-${nombre}.png`, { lado, adelante: -1.6, alto: 0.4, distancia: 24, campo: 30 });
    // La cola: el botalón de la matrícula y la aleta con el sol, de la FS 280
    // a la 500, que caen entre 3,6 y 9,2 m detrás del centro de gravedad.
    await foto(page, `${prefijo}-cola-${nombre}.png`, { lado, adelante: -6.6, alto: 0.6, distancia: 9, campo: 30 });
  }
}

const informe = [];
let codigo = 1;
try {
  for (const p of PANTALLAS) {
    console.log(`\n${p.nombre}: ${p.width}×${p.height}${p.dedo ? " con dedo" : ""}`);
    const contexto = await navegador.newContext({
      viewport: { width: p.width, height: p.height },
      hasTouch: p.dedo,
      isMobile: !!p.movil,
      deviceScaleFactor: p.movil ? 2 : 1,
      locale: "es-PY",
    });
    const page = await contexto.newPage();
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message.slice(0, 200)));
    await page.addInitScript(() => {
      if (localStorage.getItem("oga-veve:guardado") === null) {
        localStorage.setItem("oga-veve:cuaderno", JSON.stringify({ despegues: 1, segundos: 600 }));
        localStorage.setItem("oga-veve:escenario", "tenerife-norte");
        localStorage.setItem("oga-veve:teclas-vistas", "1");
      }
    });
    await page.goto(`${BASE}/?tramo=taguato-ruvicha&hora=12&meteo=&viento=000/0`);
    await page.waitForSelector(".piloto__boton", { timeout: 90000 });
    await page.click(".piloto__boton");
    await page.waitForSelector(".ficha--sitio", { timeout: 60000 });
    await pausa(400);

    // ── ¿Con qué volás? ─────────────────────────────────────────────────
    await tocar(page, '[data-pantalla="conque"]', p.dedo);
    await page.waitForSelector('[data-avion="uh-1h"]', { timeout: 15000 });
    await page.waitForFunction(
      () =>
        ["uh-1h", "super-puma"].every(
          (id) => document.querySelector(`[data-avion="${id}"] .ficha__retrato`)?.complete === true,
        ),
      null,
      { timeout: 20000 },
    );
    const retratos = await page.evaluate(() =>
      Object.fromEntries(
        ["uh-1h", "super-puma"].map((id) => {
          const img = document.querySelector(`[data-avion="${id}"] .ficha__retrato`);
          return [id, { src: img?.getAttribute("src")?.replace(/.*\//, "") ?? null, ancho: img?.naturalWidth ?? 0 }];
        }),
      ),
    );
    comprobar(
      "los dos helicópteros, con los retratos de sus huellas",
      ["uh-1h", "super-puma"].every((id) => retratos[id].src === HUELLAS[id]?.retrato && retratos[id].ancho > 0),
      `${retratos["uh-1h"].src} · ${retratos["super-puma"].src}`,
    );
    await page.locator('[data-avion="uh-1h"]').scrollIntoViewIfNeeded();
    await pausa(300);
    await page.screenshot({ path: `${FOTOS}/${p.nombre}-1-con-que-volas.png` });
    await page.screenshot({ path: `${FOTOS}/${p.nombre}-1b-con-que-volas-entera.png`, fullPage: true });

    // ── Elegido, y a volar ──────────────────────────────────────────────
    await tocar(page, '[data-avion="uh-1h"]', p.dedo);
    await page.waitForSelector(".hangar__pasos", { timeout: 10000 });
    await tocar(page, '[data-pantalla="que"]', p.dedo);
    await page.waitForSelector('[data-leccion="vuelta"]', { timeout: 10000 });
    await tocar(page, '[data-leccion="vuelta"]', p.dedo);
    await page.waitForSelector(".hangar__pasos", { timeout: 10000 });
    await tocar(page, "[data-despegar]", p.dedo);
    await page.waitForFunction(() => globalThis.__oga?.helicoptero?.() != null, null, { timeout: 180000 });
    await pausa(8000);
    const tarjeta = await page.evaluate(() => {
      const gl = globalThis.__oga.pintor?.()?.getContext?.();
      const dbg = gl?.getExtension("WEBGL_debug_renderer_info");
      return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "sin nombre";
    });
    console.log(`    dibuja ${tarjeta}`);
    comprobar("con la tarjeta de verdad", !/swiftshader/i.test(tarjeta), tarjeta);
    const vuela = await page.evaluate(() => globalThis.__oga.helicoptero().ficha);
    comprobar("vuela el Chahã", vuela === "uh-1h", vuela);

    /*
     * **Lo que lleva puesto**: los materiales de su modelo, contados en la
     * escena. La chapa en las ranuras de la flota, ni rastro del oliva ni del
     * número de la Fuerza Aérea, y la matrícula, el sol y la raya.
     */
    const piezas = await page.evaluate(() => {
      const cuenta = {};
      const mallas = {};
      globalThis.__oga.aeronave().grupo.traverse((m) => {
        if (!m.isMesh) return;
        const n = (Array.isArray(m.material) ? m.material[0] : m.material)?.name ?? "";
        cuenta[n] = (cuenta[n] ?? 0) + 1;
        mallas[m.name] = `#${(Array.isArray(m.material) ? m.material[0] : m.material)?.color?.getHexString?.() ?? "?"}`;
      });
      return { cuenta, mallas };
    });
    const m = piezas.mallas;
    comprobar(
      "la chapa con la librea de la casa, sin oliva ni H-0429",
      !piezas.cuenta.oliva &&
        !("numero" in m) &&
        m.fuselaje === "#ecece6" &&
        m.aleta === "#2f5243" &&
        m.franja === "#be5d38" &&
        m.raya === "#2f5243" &&
        m.matricula === "#2f5243" &&
        "sol-de-la-aleta" in m,
      JSON.stringify({ fuselaje: m.fuselaje, aleta: m.aleta, franja: m.franja, raya: m.raya, matricula: m.matricula }),
    );

    await page.evaluate(() => globalThis.__oga.ponerVista("chase"));
    await pausa(2500);
    await page.screenshot({ path: `${FOTOS}/${p.nombre}-2-posado-fuera.png` });
    await fotosDeFuera(page, `${FOTOS}/${p.nombre}-3-posado`);

    // ── En el aire ──────────────────────────────────────────────────────
    await page.evaluate(() => {
      const o = globalThis.__oga;
      const e = o.escenario();
      const x = e.runway.x + 300;
      const z = e.runway.z + 300;
      const adelante = 80 / 1.94384;
      o.colocar(x, o.sueloDeVuelo(x, z) + 150, z, adelante, (e.runway.heading * Math.PI) / 180);
      const GRADO = Math.PI / 180;
      const b = { colectivo: o.helicoptero().estacionario, aprendido: 2, antes: o.reloj() };
      // El piloto de `ver-cuadro-del-uh-1h.mjs`: el cíclico lleva la velocidad y el colectivo, la altura.
      o.pilotar((c) => {
        const s = o.estado();
        const h = o.helicoptero();
        const ahora = o.reloj();
        const dt = Math.min(0.1, Math.max(0, ahora - b.antes));
        b.antes = ahora;
        c.engineOn = true;
        const falta = adelante - s.airspeed;
        b.aprendido = Math.max(-20, Math.min(20, b.aprendido - 0.15 * falta * dt));
        const quiere = Math.max(-20, Math.min(15, b.aprendido - 0.8 * falta)) * GRADO;
        c.elevator = Math.max(-1, Math.min(1, (quiere - h.actitud.cabeceo) * 3));
        c.aileron = Math.max(-1, Math.min(1, -h.actitud.alabeo * 3));
        c.rudder = 0;
        const sobra = -s.verticalSpeed;
        b.colectivo = Math.max(0, Math.min(1, b.colectivo + sobra * dt * 0.05));
        c.throttle = Math.max(0, Math.min(1, b.colectivo + 0.05 * sobra));
      });
    });
    await pausa(12000);
    const enElAire = await page.evaluate(() => {
      const s = globalThis.__oga.estado();
      return { nudos: Math.round(s.airspeed * 1.94384), metros: Math.round(s.heightAboveGround), suelo: s.onGround };
    });
    comprobar("en el aire, a su crucero", !enElAire.suelo && enElAire.metros > 50, JSON.stringify(enElAire));
    await page.screenshot({ path: `${FOTOS}/${p.nombre}-4-en-vuelo-fuera.png` });
    await fotosDeFuera(page, `${FOTOS}/${p.nombre}-5-en-vuelo`);
    await page.evaluate(() => globalThis.__oga.pilotar(null));

    comprobar("sin errores en la página", errores.length === 0, errores.slice(0, 3).join(" | "));
    informe.push({ pantalla: p.nombre, tarjeta, retratos, piezas, enElAire, errores });
    await contexto.close();
  }
  const malos = resultados.filter((r) => !r.ok);
  console.log(`\n${resultados.length - malos.length} de ${resultados.length} bien`);
  writeFileSync(`${FOTOS}/informe.json`, JSON.stringify({ resultados, informe }, null, 2));
  codigo = malos.length ? 1 : 0;
} catch (e) {
  console.error(e);
} finally {
  await navegador.close();
  await server.close();
}
process.exit(codigo);

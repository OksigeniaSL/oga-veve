/**
 * **El cuadro de relojes del UH-1H, mirado**: en los cuatro peldaños y en el
 * juego, en el portátil, la tablet y el teléfono apaisado, en estacionario y
 * en crucero. Ver `ui/relojes-del-rotor.ts` y la enmienda H290 del ADR 0026.
 *
 * - **Los cuatro peldaños**, en la página de cuadros (`ver-cuadros.html` con
 *   `?solo=uh-1h`): el mismo cuadro con el mismo vuelo, que crece.
 * - **En el juego**, con `?avion=uh-1h` en el servidor de desarrollo: a 1280×800
 *   sin dedo, a 900×600 con dedo y a 915×412 como un teléfono. Quieto a quince
 *   metros y a 80 kt, con el piloto de `oir-el-rotor.mjs`. En el teléfono, las
 *   losas y el cuadro puesto en grande tocando la de motor.
 *
 * Y de cada foto en el juego, la caja del cuadro en píxeles de pantalla y lo
 * que se sale de ella: el horizonte —el centro de la pantalla— tiene que
 * quedar por encima, y los botones de los mandos, fuera del cuadro.
 *
 * Saca las fotos con la tarjeta de verdad; `OGA_GPU=0` para el dibujo por
 * programa, que sirve para medir y no para mirar.
 *
 * Uso: `OGA_PUERTO=5694 node scripts/ver-cuadro-del-uh-1h.mjs carpeta`
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5694);
const FOTOS = process.argv[2] ?? "fotos-uh-1h";
const TRAMO = process.env.OGA_TRAMO ?? "taguato-ruvicha";
mkdirSync(FOTOS, { recursive: true });

const PANTALLAS = [
  { nombre: "portatil", width: 1280, height: 800, dedo: false },
  { nombre: "tablet", width: 900, height: 600, dedo: true },
  { nombre: "telefono", width: 915, height: 412, dedo: true, movil: true },
];
/** Quieto a quince metros y a 80 kt, nivelado. */
const VUELOS = [
  { nombre: "estacionario", adelante: 0, alto: 15 },
  { nombre: "crucero", adelante: 41, alto: 300 },
];

const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false }, logLevel: "warn" });
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args:
    process.env.OGA_GPU === "0"
      ? ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"]
      : ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"],
});

const informe = { peldanos: [], juego: [] };
/** Lo que se pide con `OGA_SOLO`: `peldanos`, `juego` o los dos. */
const SOLO = process.env.OGA_SOLO ?? "todo";
try {
  // ── Los cuatro peldaños ──
  for (const peldano of SOLO === "juego" ? [] : [1, 2, 3, 4]) {
    const page = await navegador.newPage({ viewport: { width: 1320, height: 640 } });
    page.on("pageerror", (e) => console.log(`  peldaño ${peldano} ERROR: ${e.message}`));
    page.on("console", (m) => m.type() === "error" && console.log(`  peldaño ${peldano} consola: ${m.text().slice(0, 160)}`));
    await page.goto(`${BASE}/scripts/ver-cuadros.html?solo=uh-1h&peldano=${peldano}`);
    // Con la máquina cargada, la primera vez que Vite sirve la página tarda.
    const listo = await page
      .waitForFunction(() => globalThis.__listo === true, null, { timeout: 300000 })
      .then(() => true)
      .catch(() => false);
    if (!listo) {
      console.log(`  peldaño ${peldano}: la página no llegó a pintar el cuadro`);
      await page.close();
      continue;
    }
    await page.waitForTimeout(600);
    const ruta = `${FOTOS}/peldano-${peldano}.png`;
    await page.locator(".ficha").first().screenshot({ path: ruta });
    const textos = await page.evaluate(() =>
      [...document.querySelectorAll('[data-caja="motor"] text')]
        .filter((t) => getComputedStyle(t).display !== "none" && getComputedStyle(t).visibility !== "hidden")
        .map((t) => t.textContent.trim())
        .filter(Boolean),
    );
    informe.peldanos.push({ peldano, ruta, textosDeLaColumna: textos });
    console.log(`  peldaño ${peldano}: ${ruta}  —  ${textos.join(" · ")}`);
    await page.close();
  }

  // ── En el juego ──
  for (const p of SOLO === "peldanos" ? [] : PANTALLAS) {
    // Una pantalla que falla no se lleva por delante las demás.
    try {
      await enUnaPantalla(p);
    } catch (e) {
      console.log(`  ${p.nombre} ERROR: ${String(e?.message ?? e).slice(0, 200)}`);
    }
  }
} finally {
  await navegador.close();
  await server.close();
}
writeFileSync(`${FOTOS}/informe.json`, JSON.stringify(informe, null, 2));

/** Las fotos y las medidas de una pantalla, en estacionario y en crucero. */
async function enUnaPantalla(p) {
  {
    const page = await navegador.newPage({
      viewport: { width: p.width, height: p.height },
      hasTouch: p.dedo,
      isMobile: !!p.movil,
      deviceScaleFactor: p.movil ? 2 : 1,
    });
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message.slice(0, 200)));
    await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
    await page.goto(`${BASE}/?avion=uh-1h&tramo=${TRAMO}&hora=12&meteo=&viento=000/0`);
    await page.waitForFunction(() => globalThis.__oga?.helicoptero?.() != null, null, { timeout: 180000 });
    await page.waitForTimeout(8000);
    const tarjeta = await page.evaluate(() => {
      const gl = globalThis.__oga.pintor?.()?.getContext?.();
      const dbg = gl?.getExtension("WEBGL_debug_renderer_info");
      return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "sin nombre";
    });
    const vuela = await page.evaluate(() => globalThis.__oga.helicoptero().ficha);
    if (vuela !== "uh-1h") throw new Error(`se pidió el uh-1h y vuela el ${vuela}`);
    console.log(`  ${p.nombre}: dibuja ${tarjeta}`);
    for (const v of VUELOS) {
      await page.evaluate(({ adelante, alto }) => {
        const o = globalThis.__oga;
        const e = o.escenario();
        const x = e.runway.x + 300;
        const z = e.runway.z + 300;
        const rumbo = (e.runway.heading * Math.PI) / 180;
        o.colocar(x, o.sueloDeVuelo(x, z) + alto, z, adelante, rumbo);
        const GRADO = Math.PI / 180;
        const b = { colectivo: o.helicoptero().estacionario, aprendido: 2, antes: o.reloj() };
        // El piloto de `oir-el-rotor.mjs`, nivelado: el cíclico lleva la velocidad y el colectivo, la altura.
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
      }, v);
      await page.waitForTimeout(12000);
      const casos = p.movil ? ["abierto", "grande"] : ["abierto"];
      for (const caso of casos) {
        await page.evaluate((caso) => {
          const cuadro = document.querySelector('[data-hud="cuadro"]');
          if (cuadro?.classList.contains("cuadro--grande"))
            document
              .querySelector('[data-hud="tablero"]')
              ?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
          // Abierto: el tirador, si nace recogido.
          if (cuadro?.classList.contains("cuadro--bajado"))
            document
              .querySelector('[data-hud="cuadro-tirador"]')
              ?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
          if (caso === "grande")
            document
              .querySelector('[data-tel-grande="motor"]')
              ?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
        }, caso);
        await page.waitForTimeout(1500);
        const ruta = `${FOTOS}/${p.nombre}-${v.nombre}${caso === "abierto" ? "" : `-${caso}`}.png`;
        await page.screenshot({ path: ruta });
        const medida = await page.evaluate(() => {
          const caja = (el) => {
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0
              ? { x: Math.round(r.x), y: Math.round(r.y), ancho: Math.round(r.width), alto: Math.round(r.height) }
              : null;
          };
          const cuadro = document.querySelector('[data-hud="cuadro"]');
          const tablero = caja(document.querySelector('[data-hud="tablero"]'));
          const losas = caja(document.querySelector('[data-hud="cuadro-tel"]'));
          const columna = caja(document.querySelector('[data-caja="motor"]'));
          const visto = (el) => {
            const s = getComputedStyle(el);
            return s.display !== "none" && s.visibility !== "hidden" && Number(s.opacity) > 0;
          };
          const encima = tablero ?? losas;
          // Los botones a la vista que pisan el cuadro: los mandos no pueden quedar debajo.
          const pisan = encima
            ? [...document.querySelectorAll("button")]
                .filter((b) => visto(b) && !cuadro?.contains(b))
                .map((b) => ({ b, r: b.getBoundingClientRect() }))
                .filter(
                  ({ r }) =>
                    r.width > 0 &&
                    r.x < encima.x + encima.ancho &&
                    r.x + r.width > encima.x &&
                    r.y < encima.y + encima.alto &&
                    r.y + r.height > encima.y,
                )
                .map(({ b }) => b.getAttribute("aria-label") || b.className || b.textContent.trim())
            : [];
          const s = globalThis.__oga.estado();
          return {
            estado: cuadro?.classList.contains("cuadro--grande")
              ? "grande"
              : cuadro?.classList.contains("cuadro--bajado")
                ? "recogido"
                : "abierto",
            tablero,
            losas,
            columna,
            pantalla: { ancho: innerWidth, alto: innerHeight },
            pisan,
            nudos: Math.round(s.airspeed * 1.94384),
            sobreElSuelo: Math.round(s.heightAboveGround),
            agujas: Object.fromEntries(
              [...document.querySelectorAll("[data-rotor-cifra]")].map((t) => [t.dataset.rotorCifra, t.textContent]),
            ),
          };
        });
        informe.juego.push({ pantalla: p.nombre, vuelo: v.nombre, caso, ruta, ...medida });
        console.log(
          `  ${p.nombre} ${v.nombre} ${caso}: ${ruta}  —  ${medida.estado}, ${medida.nudos} kt a ${medida.sobreElSuelo} m;` +
            ` tablero ${JSON.stringify(medida.tablero)} losas ${JSON.stringify(medida.losas)};` +
            ` agujas ${JSON.stringify(medida.agujas)}; pisan: ${medida.pisan.join(", ") || "nada"}`,
        );
      }
      await page.evaluate(() => globalThis.__oga.pilotar(null));
    }
    if (errores.length) console.log(`   errores de la página: ${errores.join(" | ")}`);
    informe.juego.push({ pantalla: p.nombre, errores });
    await page.close();
  }
}

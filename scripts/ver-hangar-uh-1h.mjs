/**
 * **El JAZ 45 Chahã en el hangar**, tocado como lo toca quien juega, en las
 * tres pantallas: el teléfono apaisado (915×412, con dedo), la tablet (900×600,
 * con dedo) y el portátil (1280×800). Enmienda H299 del ADR 0026 (#199).
 *
 * - En «¿Con qué volás?» de Tenerife Norte salen los dos helicópteros, cada uno
 *   con su retrato y en su sitio por número: el Chahã entre el JAZ 40 y el JAZ
 *   50, el Kirikiri'i entre el JAZ 60 y el JAZ 90. Y lo que cabe en la pantalla
 *   con una ficha más.
 * - Elegido: sin paso de a dónde se va, a vuelo libre, y «¿A qué jugás?» con
 *   su vuelo libre y sus lecciones, y sin la misión de Teno, que es la del
 *   Super Puma.
 * - Al despegar vuela él, con su nombre en la insignia, su matrícula en la
 *   placa y sin frenos que no tiene; y desde la cabina, la suya.
 *
 * Fotos con la tarjeta de verdad; `OGA_GPU=0` para el dibujo por programa.
 *
 * Uso: `OGA_PUERTO=5694 node scripts/ver-hangar-uh-1h.mjs carpeta`
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5694);
const FOTOS = process.argv[2] ?? "fotos-hangar-uh-1h";
mkdirSync(FOTOS, { recursive: true });

const PANTALLAS = [
  { nombre: "telefono", width: 915, height: 412, dedo: true, movil: true },
  { nombre: "tablet", width: 900, height: 600, dedo: true },
  { nombre: "portatil", width: 1280, height: 800, dedo: false },
];

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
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

const resultados = [];
const comprobar = (nombre, ok, detalle = "") => {
  resultados.push({ nombre, ok: !!ok, detalle });
  console.log(`  ${ok ? "✓" : "✗"} ${nombre}${detalle ? `  —  ${detalle}` : ""}`);
};

async function abrirHangar(p) {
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
  await page.goto(`${BASE}/?tramo=taguato-ruvicha`);
  await page.waitForSelector(".piloto__boton", { timeout: 90000 });
  await page.click(".piloto__boton");
  await page.waitForSelector(".ficha--sitio", { timeout: 60000 });
  await pausa(400);
  return { contexto, page, errores };
}

async function tocar(page, selector, dedo) {
  const el = page.locator(selector).first();
  await el.scrollIntoViewIfNeeded();
  if (dedo) await el.tap();
  else await el.click();
  await pausa(400);
}

const pasos = (page) =>
  page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll(".hangar__pasos [data-pantalla]")].map((b) => [
        b.getAttribute("data-pantalla"),
        b.querySelector(".paso__valor")?.textContent?.trim() ?? "",
      ]),
    ),
  );

const loMasPequeno = (page) =>
  page.evaluate(() => {
    let min = Infinity;
    let cual = "";
    for (const el of document.querySelectorAll(".hangar .ficha, .hangar .paso, .hangar__despegar")) {
      const r = el.getBoundingClientRect();
      if (r.width === 0) continue;
      const m = Math.min(r.width, r.height);
      if (m < min) {
        min = m;
        cual = el.className.split(" ").slice(0, 2).join(" ");
      }
    }
    return { min: Math.round(min), cual };
  });

const informe = [];
let codigo = 1;
try {
  for (const p of PANTALLAS) {
    console.log(`\n${p.nombre}: ${p.width}×${p.height}${p.dedo ? " con dedo" : ""}`);
    const { contexto, page, errores } = await abrirHangar(p);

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
    const conque = await page.evaluate(() => {
      const caja = (el) => {
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), ancho: Math.round(r.width), alto: Math.round(r.height) };
      };
      const fichas = [...document.querySelectorAll("[data-avion]")].map((b) => ({
        id: b.getAttribute("data-avion"),
        nombre: b.querySelector(".ficha__nombre")?.textContent?.trim(),
        dato: b.querySelector(".ficha__dato")?.textContent?.trim(),
        retrato: (b.querySelector(".ficha__retrato")?.naturalWidth ?? 0) > 0,
        src: b.querySelector(".ficha__retrato")?.getAttribute("src")?.replace(/.*\//, "") ?? null,
        apagada: b.hasAttribute("disabled"),
        caja: caja(b),
      }));
      const lista = document.querySelector("[data-avion]")?.parentElement;
      return {
        fichas,
        lista: lista ? { ...caja(lista), scroll: lista.scrollHeight, scrollAncho: lista.scrollWidth } : null,
        pagina: { alto: document.documentElement.scrollHeight, ancho: document.documentElement.scrollWidth },
        pantalla: { ancho: innerWidth, alto: innerHeight },
      };
    });
    const ids = conque.fichas.map((f) => f.id);
    const uh = conque.fichas.find((f) => f.id === "uh-1h");
    const sp = conque.fichas.find((f) => f.id === "super-puma");
    comprobar(
      "sale el JAZ 45 Chahã, con su retrato, entre el JAZ 40 y el JAZ 50",
      uh?.nombre === "Chahã" &&
        uh.dato === "JAZ 45" &&
        uh.retrato &&
        /^uh-1h-[0-9a-f]{8}\.webp$/.test(uh.src ?? "") &&
        !uh.apagada &&
        ids.indexOf("uh-1h") === ids.indexOf("jaz-40") + 1 &&
        ids.indexOf("jaz-50") === ids.indexOf("uh-1h") + 1,
      `${ids.join(" · ")} · ${uh?.src}`,
    );
    comprobar(
      "y el JAZ 70 Kirikiri'i sigue en el suyo, con su retrato",
      sp?.nombre === "Kirikiri'i" && sp.retrato && ids.indexOf("super-puma") === ids.indexOf("jaz-60") + 1,
      ids.length + " fichas",
    );
    await page.evaluate(() => scrollTo(0, 0));
    await pausa(300);
    await page.screenshot({ path: `${FOTOS}/${p.nombre}-1-con-que-volas.png` });
    await page.locator('[data-avion="uh-1h"]').scrollIntoViewIfNeeded();
    await pausa(300);
    await page.screenshot({ path: `${FOTOS}/${p.nombre}-1b-con-que-volas-el-chaha.png` });
    await page.screenshot({ path: `${FOTOS}/${p.nombre}-1c-con-que-volas-entera.png`, fullPage: true });
    const tactil = await loMasPequeno(page);
    comprobar("todo lo que se toca, grande de tocar", tactil.min >= 44, `${tactil.min} px (${tactil.cual})`);
    informe.push({ pantalla: p.nombre, conque, tactil });

    // ── Elegido ─────────────────────────────────────────────────────────
    await tocar(page, '[data-avion="uh-1h"]', p.dedo);
    await page.waitForSelector(".hangar__pasos", { timeout: 10000 });
    const elegido = await pasos(page);
    comprobar(
      "elegido, sin paso de a dónde se va y jugando a vuelo libre",
      elegido.conque === "Chahã" && !("adonde" in elegido) && elegido.que === "Vuelo libre",
      JSON.stringify(elegido),
    );
    await page.screenshot({ path: `${FOTOS}/${p.nombre}-2-elegido.png` });

    // ── ¿A qué jugás? ───────────────────────────────────────────────────
    await tocar(page, '[data-pantalla="que"]', p.dedo);
    await page.waitForSelector('[data-leccion="vuelta"], [data-mision], [data-ejercicio]', { timeout: 10000 });
    const que = await page.evaluate(() => ({
      fichas: [...document.querySelectorAll(".hangar__bloque .ficha")].map(
        (b) =>
          b.getAttribute("data-leccion") ??
          b.getAttribute("data-mision") ??
          b.getAttribute("data-inicio-modo") ??
          b.getAttribute("data-ejercicio") ??
          "?",
      ),
      conDibujo: [...document.querySelectorAll(".hangar__bloque .ficha")].every((b) =>
        b.querySelector(".ficha__lienzo svg"),
      ),
    }));
    comprobar(
      "«¿A qué jugás?»: su vuelo libre y sus lecciones del rotor, sin la misión de Teno",
      que.fichas[0] === "vuelta" && !que.fichas.includes("teno") && que.conDibujo,
      que.fichas.join(" · "),
    );
    await page.screenshot({ path: `${FOTOS}/${p.nombre}-3-a-que-jugas.png` });
    await tocar(page, '[data-leccion="vuelta"]', p.dedo);
    await page.waitForSelector(".hangar__pasos", { timeout: 10000 });

    // ── Y a volar ───────────────────────────────────────────────────────
    await tocar(page, "[data-despegar]", p.dedo);
    await page.waitForFunction(() => globalThis.__oga?.helicoptero?.() != null, null, { timeout: 180000 });
    await page.waitForFunction(
      () => (document.querySelector('[data-hud="badge"]')?.textContent ?? "").length > 0,
      null,
      { timeout: 60000 },
    );
    await pausa(8000);
    const tarjeta = await page.evaluate(() => {
      const gl = globalThis.__oga.pintor?.()?.getContext?.();
      const dbg = gl?.getExtension("WEBGL_debug_renderer_info");
      return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "sin nombre";
    });
    const vista = (v) => page.evaluate((v) => globalThis.__oga.ponerVista(v), v);
    const leer = () =>
      page.evaluate(() => {
        const visto = (el) => {
          if (!el || el.hidden) return false;
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return s.display !== "none" && s.visibility !== "hidden" && r.width > 0;
        };
        return {
          vuela: globalThis.__oga.helicoptero().ficha,
          vista: globalThis.__oga.vista(),
          insignia: document.querySelector('[data-hud="badge"]')?.textContent?.trim() ?? "",
          placa: document.querySelector(".tablero__matricula, [data-hud='matricula']")?.textContent?.trim() ?? null,
          retratoEnLaPlaca:
            document.querySelector(".tablero__retrato")?.getAttribute("href")?.replace(/.*\//, "") ?? null,
          siluetaEnLaPlaca: !!document.querySelector(".tablero__silueta"),
          frenos: visto(document.querySelector('[data-hud="brakes"]')) || visto(document.querySelector('[data-hud="brakes-touch"]')),
          enSuelo: globalThis.__oga.estado().onGround,
        };
      });
    await vista("chase");
    await pausa(2500);
    const fuera = await leer();
    await page.screenshot({ path: `${FOTOS}/${p.nombre}-4-posado-fuera.png` });
    await vista("cockpit");
    await pausa(2500);
    const dentro = await leer();
    await page.screenshot({ path: `${FOTOS}/${p.nombre}-5-posado-cabina.png` });
    console.log(`    dibuja ${tarjeta}`);
    comprobar(
      "vuela él, con su nombre en la insignia",
      fuera.vuela === "uh-1h" && fuera.insignia.startsWith("JAZ 45 Chahã"),
      `«${fuera.insignia}» · ${fuera.vuela}`,
    );
    if (!p.movil)
      comprobar(
        "la placa del cuadro con su matrícula y su retrato",
        fuera.placa === "ZP-CHA" && /^uh-1h-[0-9a-f]{8}\.webp$/.test(fuera.retratoEnLaPlaca ?? "") && !fuera.siluetaEnLaPlaca,
        `${fuera.placa} · ${fuera.retratoEnLaPlaca}`,
      );
    comprobar("posado y sin frenos, que en patines no hay", fuera.enSuelo && !fuera.frenos && !dentro.frenos);
    comprobar("y desde la cabina, la suya", dentro.vista === "cockpit", dentro.vista);
    comprobar("sin errores en la página", errores.length === 0, errores.slice(0, 3).join(" | "));
    informe.push({ pantalla: p.nombre, tarjeta, elegido, que, fuera, dentro, errores });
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

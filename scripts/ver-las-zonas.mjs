/**
 * **Las zonas restringidas, donde están**, en el navegador (H222, #93).
 *
 * Desde Los Rodeos, el avión en el aire a dos millas y media del borde norte
 * del parque nacional del Teide (GCR151, del suelo al FL220), por debajo de su
 * techo y volando hacia él. Se mira:
 *
 * 1. Que se cuente al acercarse: lo apuntado («zona cerca: GCR151») y la
 *    tarjeta con su dibujo y su texto del peldaño.
 * 2. El cielo: la cortina rayada encendida, en la vista de fuera.
 * 3. La pantalla de navegación del cuadro, con el contorno y el rótulo.
 * 4. La carta, con la zona y su rótulo.
 * 5. Dentro del parque: que se cuente, una vez, que se sale con calma.
 * 6. Que en la pantalla de navegación del cuadro ningún rótulo de zona pise
 *    otro rótulo —de zona, de punto, del destino, de un tráfico— ni el
 *    avión, medido en píxeles de pantalla (H225). En el teléfono, con el
 *    cuadro abierto, que va recogido.
 *
 * En una tablet y en un teléfono apaisado, en el peldaño de cabina con el
 * JAZ 90 (lleva la pantalla de navegación) y en Guyrami con el JAZ 20.
 *
 * Las frases nuevas no están grabadas: la voz se apunta y no se pide.
 *
 * Uso: `OGA_PUERTO=5693 OGA_GPU=1 OGA_FOTOS=… node scripts/ver-las-zonas.mjs`
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { ponerEnMarcha } from "./motor-del-banco.mjs";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const CON_GPU = process.env.OGA_GPU === "1";
const FOTOS = process.env.OGA_FOTOS ?? null;
if (FOTOS) mkdirSync(FOTOS, { recursive: true });

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, watch: null },
  logLevel: "error",
});
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: CON_GPU
    ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
    : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"],
});
const resultados = [];
const comprobar = (nombre, ok, detalle) => resultados.push({ nombre, ok: !!ok, detalle });
const traza = [];
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Los rótulos de la pantalla de navegación del cuadro, en píxeles de
 * pantalla: los de las zonas, con sus dos renglones juntos, y todo lo demás
 * escrito dentro del disco, más el avión del centro. Devuelve qué se pisa.
 */
function medirLosRotulos() {
  const grupo = document.querySelector('[data-carta="grupo"]');
  const caja = grupo?.getBoundingClientRect();
  if (!grupo || !caja || !(caja.width > 0 && caja.height > 0) || caja.bottom > innerHeight) return null;
  const ctm = grupo.getScreenCTM();
  const escala = Math.hypot(ctm.a, ctm.b);
  const cx = ctm.e;
  const cy = ctm.f;
  const r = Number(grupo.getAttribute("data-radio")) * escala;
  const visible = (el) => {
    for (let e = el; e && e.getAttribute; e = e.parentElement) if (e.getAttribute("visibility") === "hidden") return false;
    const c = getComputedStyle(el);
    return c.visibility !== "hidden" && c.display !== "none" && Number(c.opacity) > 0;
  };
  const centro = (b) => [(b.left + b.right) / 2, (b.top + b.bottom) / 2];
  const dentro = (b) => Math.hypot(centro(b)[0] - cx, centro(b)[1] - cy) < r;
  const otros = [];
  for (const el of grupo.querySelectorAll("text")) {
    if (el.closest('[data-carta="zonas"]') || !visible(el) || !el.textContent.trim()) continue;
    const b = el.getBoundingClientRect();
    if (b.width > 0 && dentro(b)) otros.push({ que: el.textContent.trim(), b });
  }
  let avion = null;
  let cerca = Infinity;
  for (const s of grupo.ownerSVGElement.querySelectorAll(".cr__simbolo")) {
    const b = s.getBoundingClientRect();
    const d = Math.hypot(centro(b)[0] - cx, centro(b)[1] - cy);
    if (b.width > 0 && d < cerca) [avion, cerca] = [b, d];
  }
  if (avion && cerca < 10) otros.push({ que: "el avión", b: avion });
  // Y la cifra del anillo de en medio, que va fuera del grupo recortado.
  for (const a of grupo.ownerSVGElement.querySelectorAll('[data-carta="anillo"]')) {
    const b = a.getBoundingClientRect();
    if (b.width > 0 && visible(a) && dentro(b)) otros.push({ que: `anillo ${a.textContent}`, b });
  }
  const zonas = [...grupo.querySelectorAll('[data-carta="zonas"] .cr__zona-nombre')].map((n) => {
    const a = n.getBoundingClientRect();
    const l = n.nextElementSibling?.getBoundingClientRect() ?? a;
    const b = { left: Math.min(a.left, l.left), right: Math.max(a.right, l.right), top: Math.min(a.top, l.top), bottom: Math.max(a.bottom, l.bottom) };
    return { que: n.textContent, b };
  });
  const tocan = (p, q) => p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom;
  const pisan = [];
  zonas.forEach((z, i) => {
    for (const o of otros) if (tocan(z.b, o.b)) pisan.push(`${z.que} / ${o.que}`);
    for (const w of zonas.slice(i + 1)) if (tocan(z.b, w.b)) pisan.push(`${z.que} / ${w.que}`);
  });
  return {
    contornos: grupo.querySelectorAll('[data-carta="zonas"] .cr__zona').length,
    zonas: zonas.map((z) => `${z.que} ${Math.round(z.b.right - z.b.left)}×${Math.round(z.b.bottom - z.b.top)} px`),
    otros: otros.map((o) => o.que),
    radio: Math.round(r),
    pisan,
  };
}

async function volar({ tramo, avion, vista, nombre }) {
  const [ancho, alto] = vista;
  const page = await navegador.newPage({
    viewport: { width: ancho, height: alto },
    locale: "es-PY",
    hasTouch: ancho < 1000,
    isMobile: ancho < 1000,
  });
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 200)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(`${BASE}/?escenario=tenerife-norte&hora=12&avion=${avion}&tramo=${tramo}`);
  await page.waitForFunction(() => !!globalThis.__oga?.estado, null, { timeout: 120000 });
  await pausa(10000);
  await ponerEnMarcha(page);
  await pausa(1500);
  const renderer = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const e = gl?.getExtension("WEBGL_debug_renderer_info");
    return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : "?";
  });

  // ── 1. A dos millas y media del parque, hacia él ──────────────────────
  const cerca = await page.evaluate(async () => {
    const o = globalThis.__oga;
    const j = o.juegoParaTrazas();
    const { ZONAS_PUBLICADAS } = await import("/src/world/zonas-publicadas.ts");
    const { dondeCae } = await import("/src/world/entre-aerodromos.ts");
    const origen = j.scenario.aerodrome.origin;
    const teide = ZONAS_PUBLICADAS.find((z) => z.id === "GCR151");
    // El vértice de arriba a la derecha, el del noreste.
    const v = dondeCae(origen, teide.contorno[0]);
    const lejos = 2.5 * 1852;
    // Al noreste del vértice, mirando al suroeste: hacia el parque.
    const x = v.x + lejos * Math.sin(Math.PI / 4);
    const z = v.z - lejos * Math.cos(Math.PI / 4);
    const rumbo = (225 * Math.PI) / 180;
    // Por encima de la de aproximación y sin flaps: con 1,3 veces, el reactor iba en pérdida.
    const vel = j.aircraft.approachSpeed * (j.aircraft.id === "jaz-90" ? 1.8 : 1.3);
    const antes = o.cantados().length;
    o.colocar(x, 3200, z, vel, rumbo);
    o.controles().engineOn = true;
    o.pilotar((c) => {
      const s = o.estado();
      c.aileron = 0;
      c.rudder = 0;
      c.elevator = Math.max(-0.3, Math.min(0.3, -s.verticalSpeed * 0.06));
      c.throttle = Math.max(0, Math.min(1, 0.6 + (vel - s.airspeed) * 0.05));
    });
    const tarjetas = [];
    const t0 = performance.now();
    let cantados = [];
    while (performance.now() - t0 < 25000) {
      await new Promise((r) => setTimeout(r, 250));
      const t = o.tarjeta();
      if (t) tarjetas.push(JSON.stringify(t));
      cantados = o.cantados().slice(antes);
      if (cantados.some((c) => c.startsWith("zona cerca")) && tarjetas.length > 4) break;
    }
    const zonasEnLaCarta = document.querySelectorAll('[data-carta="zonas"] .cr__zona').length;
    // La pantalla del cuadro, si está a la vista: en el teléfono el cuadro va plegado.
    const grupo = document.querySelector('[data-carta="grupo"]');
    const caja = grupo?.getBoundingClientRect();
    const cartaALaVista = !!caja && caja.width > 0 && caja.height > 0 && caja.bottom <= innerHeight;
    const rotulos = [...document.querySelectorAll('[data-carta="zonas"] .cr__zona-nombre')].map((t) => t.textContent);
    const cortinas = j.scene.getObjectByName("zonas-en-el-cielo");
    const encendidas = cortinas
      ? cortinas.children.filter((m) => m.visible).map((m) => `${m.material.opacity.toFixed(2)} hasta ${Math.round(m.position.y + m.scale.y)} m`)
      : null;
    return {
      tarjetas: [...new Set(tarjetas)],
      cantados: cantados.filter((c) => /zona/i.test(c)),
      zonasEnLaCarta,
      rotulos,
      encendidas,
      cartaALaVista,
      altura: Math.round(o.estado().position.y),
    };
  });
  traza.push({ nombre, parte: "cerca", ...cerca });
  comprobar(`${nombre}: se cuenta al acercarse al Teide`, cerca.cantados.some((c) => c.startsWith("zona cerca: GCR151")), cerca.cantados.join(" | "));
  comprobar(`${nombre}: sale la tarjeta de la zona`, cerca.tarjetas.some((t) => t.includes('"dibujo":"zona"')), cerca.tarjetas.join(" | ").slice(0, 300));
  comprobar(`${nombre}: la cortina del parque, encendida en el cielo`, (cerca.encendidas ?? []).length > 0, JSON.stringify(cerca.encendidas));
  comprobar(
    `${nombre}: la cortina no sube más de 1.200 m por encima del avión`,
    (cerca.encendidas ?? []).every((e) => Number(e.split("hasta ")[1].split(" ")[0]) <= cerca.altura + 1300),
    `avión a ${cerca.altura} m · ${JSON.stringify(cerca.encendidas)}`,
  );
  if (avion === "jaz-90" && cerca.cartaALaVista)
    comprobar(`${nombre}: la pantalla de navegación pinta el parque con su nombre`, cerca.zonasEnLaCarta > 0 && cerca.rotulos.includes("GCR151"), `${cerca.zonasEnLaCarta} zonas, ${cerca.rotulos.join(", ")}`);
  if (FOTOS) await page.screenshot({ path: `${FOTOS}/${nombre}-1-cielo.png` });
  /*
   * En el teléfono el cuadro va recogido, y la pantalla de navegación solo se
   * ve puesta en grande, como al tocar la losa del rumbo: se abre así para
   * medirla y para la foto.
   */
  const telefono = ancho < 1000;
  const recogido = await page.evaluate((tel) => {
    const hud = globalThis.__oga.juegoParaTrazas().hud;
    const antes = hud.recogerElCuadro(false);
    if (tel) hud.ponerGrande("rumbo");
    return antes;
  }, telefono);
  await pausa(1200);
  if (avion === "jaz-90") {
    const rotulos = await page.evaluate(medirLosRotulos);
    traza.push({ nombre, parte: "rótulos", ...rotulos });
    comprobar(
      `${nombre}: en la pantalla de navegación, ningún rótulo de zona encima de otro ni del avión`,
      rotulos && rotulos.contornos > 0 && rotulos.zonas.length > 0 && rotulos.pisan.length === 0,
      rotulos
        ? `${rotulos.contornos} contornos · ${rotulos.zonas.join(", ")} · ${rotulos.pisan.length ? `se pisan: ${rotulos.pisan.join(" | ")}` : `sin pisar ninguno de ${rotulos.otros.length}`}`
        : "sin la pantalla a la vista",
    );
  }
  if (FOTOS) {
    const cuadro = page.locator(".cuadro").first();
    if (await cuadro.count()) await cuadro.screenshot({ path: `${FOTOS}/${nombre}-2-cuadro.png` }).catch(() => {});
  }
  await page.evaluate((r) => {
    const hud = globalThis.__oga.juegoParaTrazas().hud;
    hud.ponerGrande(null);
    hud.recogerElCuadro(r);
  }, recogido);
  await pausa(300);
  if (FOTOS) {
    await page.evaluate(() => globalThis.__oga.juegoParaTrazas().hud.mapa.alternar());
    await pausa(1500);
    await page.screenshot({ path: `${FOTOS}/${nombre}-3-carta.png` });
    await page.evaluate(() => globalThis.__oga.juegoParaTrazas().hud.mapa.alternar());
    await pausa(300);
    if (avion === "jaz-90") {
      await page.evaluate(() => globalThis.__oga.ponerVista("cockpit"));
      await pausa(800);
      await page.screenshot({ path: `${FOTOS}/${nombre}-4-asiento.png` });
      await page.evaluate(() => globalThis.__oga.ponerVista("chase"));
    }
  }

  // ── 2. Dentro del parque ──────────────────────────────────────────────
  const dentro = await page.evaluate(async () => {
    const o = globalThis.__oga;
    const j = o.juegoParaTrazas();
    const { ZONAS_PUBLICADAS } = await import("/src/world/zonas-publicadas.ts");
    const { dondeCae } = await import("/src/world/entre-aerodromos.ts");
    const origen = j.scenario.aerodrome.origin;
    const teide = ZONAS_PUBLICADAS.find((z) => z.id === "GCR151");
    // El centro del contorno, a 13.000 pies: por encima del pico y por debajo del FL220.
    const c = teide.contorno.reduce((a, p) => ({ lat: a.lat + p.lat / teide.contorno.length, lon: a.lon + p.lon / teide.contorno.length }), { lat: 0, lon: 0 });
    const w = dondeCae(origen, c);
    const antes = o.cantados().length;
    o.colocar(w.x, 4000, w.z, j.aircraft.approachSpeed * (j.aircraft.id === "jaz-90" ? 1.8 : 1.3), 0);
    await new Promise((r) => setTimeout(r, 4000));
    return o.cantados().slice(antes).filter((x) => /zona/i.test(x));
  });
  traza.push({ nombre, parte: "dentro", cantados: dentro });
  comprobar(`${nombre}: dentro del parque se cuenta una vez`, dentro.filter((c) => c.startsWith("zona dentro: GCR151")).length === 1, dentro.join(" | "));
  if (FOTOS) await page.screenshot({ path: `${FOTOS}/${nombre}-5-dentro.png` });
  comprobar(`${nombre}: sin errores en la página`, errores.length === 0, errores.join(" | "));
  traza.push({ nombre, renderer, errores });
  await page.evaluate(() => globalThis.__oga.pilotar(null));
  await page.close();
  return renderer;
}

try {
  for (const caso of [
    { tramo: "taguato-ruvicha", avion: "jaz-90", vista: [1280, 800], nombre: "cabina-tablet" },
    { tramo: "taguato-ruvicha", avion: "jaz-90", vista: [844, 390], nombre: "cabina-telefono" },
    { tramo: "guyrami", avion: "jaz-20", vista: [1280, 800], nombre: "guyrami-tablet" },
    { tramo: "guyrami", avion: "jaz-20", vista: [844, 390], nombre: "guyrami-telefono" },
  ]) {
    const r = await volar(caso);
    console.log(`  ${caso.nombre}: ${r}`);
  }
} finally {
  await navegador.close();
  await server.close();
}
for (const r of resultados) console.log(`  ${r.ok ? "✓" : "✗"} ${r.nombre}${r.detalle ? `  —  ${r.detalle}` : ""}`);
if (FOTOS) writeFileSync(`${FOTOS}/traza.json`, JSON.stringify(traza, null, 2));
const fallos = resultados.filter((r) => !r.ok).length;
console.log(fallos ? `\n  ${fallos} sin cumplir` : "\n  todo en su sitio");
process.exit(fallos ? 1 : 0);

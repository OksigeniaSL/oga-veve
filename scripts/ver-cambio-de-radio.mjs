/**
 * **El botón de cambio de la radio de hablar** (H192), con la GPU y a tiempo real, en Los Rodeos en Taguató.
 * La torre da la autorización de ruta (lo que hace `autorizarLaRuta` al arrancar un vuelo de línea, pedido a
 * mano); en mitad de ella el banco toca con el dedo el botón de cambio del cuadro, espera, y vuelve. Después
 * lo deja en la otra hasta que pasa el tope y el control llama por la puesta. Y en la cabina en 3D, un toque
 * en la ventanilla. Solo traza y fotos, para mirarlas: no da verde ni rojo.
 *
 * Uso: node scripts/ver-cambio-de-radio.mjs <carpeta>; puerto OGA_PUERTO.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";

const D = process.argv[2];
mkdirSync(D, { recursive: true });
const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const RAIZ = process.cwd();
const server = await createServer({
  root: RAIZ,
  configFile: `${RAIZ}/vite.config.ts`,
  server: { port: PUERTO, hmr: false, watch: null },
  logLevel: "error",
});
await server.listen();
const BASE = server.resolvedUrls.local[0].replace(/\/$/, "");
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: [
    "--headless=new",
    "--enable-gpu",
    "--ignore-gpu-blocklist",
    "--use-angle=gl",
    "--autoplay-policy=no-user-gesture-required",
  ],
});
const traza = [];
const t0 = Date.now();
const apunta = (que) => {
  const linea = `${((Date.now() - t0) / 1000).toFixed(1).padStart(6)} s  ${que}`;
  traza.push(linea);
  console.log(linea);
};
const ver = (page) =>
  page.evaluate(() => {
    const o = globalThis.__oga;
    const j = o?.juegoParaTrazas?.();
    const caja = document.querySelector('[data-hud="radio-de-hablar"]');
    const tira = document.querySelector('[data-hud="radio"]')?.textContent?.trim() ?? null;
    return {
      juego: o?.radioDeHablar?.() ?? null,
      cuadro: caja
        ? `${caja.querySelector('[data-com="activa"]')?.textContent} | ${caja.querySelector('[data-com="reserva"]')?.textContent}`
        : null,
      torreHabla: j?.torre?.hablando ?? null,
      esperan: j?.loQueNoSeOye?.cuantas ?? null,
      reloj: j?.relojDelJuego != null ? +j.relojDelJuego.toFixed(1) : null,
      tira,
    };
  });
const cantosNuevos = async (page, vistos) => {
  const todos = await page.evaluate(() => globalThis.__oga?.cantados?.() ?? []);
  const nuevos = todos.slice(vistos.n).map((c) => c.split(" [")[0]);
  vistos.n = todos.length;
  return nuevos.filter((c) => /radio de hablar|en otra|de vuelta|por la puesta|autorizaci|relevo/.test(c));
};
const torreDicho = (page) =>
  page.evaluate(() => {
    const d = globalThis.__oga?.dichoConPiezas?.() ?? {};
    return { torre: (d.torre ?? []).slice(-6), quienVuela: (d.quienVuela ?? []).slice(-4), instructor: (d.instructor ?? []).slice(-3) };
  });
const tocarElBoton = async (page) => {
  const caja = await page.locator('[data-radio-mando="com"]').boundingBox();
  if (!caja) return null;
  await page.touchscreen.tap(caja.x + caja.width / 2, caja.y + caja.height / 2);
  return caja;
};
try {
  const contexto = await navegador.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1.5,
    hasTouch: true,
    locale: "es-PY",
  });
  const page = await contexto.newPage();
  page.on("pageerror", (e) => apunta(`ERROR en la página: ${e.message.slice(0, 200)}`));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(`${BASE}/?escenario=tenerife-norte&hora=11&tramo=taguato&avion=jaz-60&destino=la-palma&meteo=`);
  await page.waitForFunction(() => globalThis.__oga?.estado?.(), null, { timeout: 180000 }).catch(() => {});
  await page.evaluate(() => globalThis.__ogaEmpezar?.());
  await page.waitForTimeout(4000);
  const tarjeta = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "?";
  });
  apunta(`tarjeta: ${tarjeta}`);
  const vistos = { n: (await page.evaluate(() => globalThis.__oga?.cantados?.() ?? [])).length };
  apunta(`en tierra: ${JSON.stringify(await ver(page))}`);
  await page.screenshot({ path: `${D}/1-en-tierra.png` });

  // 1. La autorización de ruta, y el botón en mitad de ella.
  await page.evaluate(() =>
    globalThis.__oga?.juegoParaTrazas?.().autorizarConSuCodigo({ dicho: "La Palma", pieza: "destino.la-palma" }),
  );
  apunta("pedida la autorización de ruta");
  let v = await ver(page);
  const desde = Date.now();
  while (Date.now() - desde < 15000 && !v.torreHabla) {
    await page.waitForTimeout(100);
    v = await ver(page);
  }
  apunta(`la torre ${v.torreHabla ? "habla" : "no ha empezado a sonar"}: ${JSON.stringify(v)}`);
  await page.waitForTimeout(900);
  const caja = await tocarElBoton(page);
  apunta(`toque en el botón de cambio (diana ${caja ? `${caja.width.toFixed(0)}×${caja.height.toFixed(0)} px` : "no encontrada"})`);
  await page.waitForTimeout(400);
  apunta(`en otra: ${JSON.stringify(await ver(page))}`);
  for (const c of await cantosNuevos(page, vistos)) apunta(`  canto: ${c}`);
  await page.screenshot({ path: `${D}/2-en-otra.png` });
  await page.waitForTimeout(5000);
  apunta(`cinco segundos en la otra: ${JSON.stringify(await ver(page))}`);
  apunta(`  dicho: ${JSON.stringify(await torreDicho(page))}`);

  // 2. De vuelta con otro toque: lo que esperaba se dice.
  await tocarElBoton(page);
  apunta("toque otra vez: de vuelta a la buena");
  await page.waitForTimeout(400);
  apunta(`de vuelta: ${JSON.stringify(await ver(page))}`);
  for (const c of await cantosNuevos(page, vistos)) apunta(`  canto: ${c}`);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${D}/3-de-vuelta.png` });
  await page.waitForTimeout(6000);
  apunta(`  dicho: ${JSON.stringify(await torreDicho(page))}`);

  // 3. El tope: en la otra, la torre dice algo, y no se vuelve.
  await tocarElBoton(page);
  apunta("toque: a la otra, y se queda");
  await page.evaluate(() =>
    globalThis.__oga?.juegoParaTrazas?.().autorizarConSuCodigo({ dicho: "La Palma", pieza: "destino.la-palma" }),
  );
  apunta("pedida otra vez la autorización, con la activa en otra");
  const tope = Date.now();
  let w = await ver(page);
  while (Date.now() - tope < 45000) {
    await page.waitForTimeout(1000);
    w = await ver(page);
    const nuevos = await cantosNuevos(page, vistos);
    for (const c of nuevos) apunta(`  canto: ${c}`);
    if (nuevos.some((c) => c.startsWith("por la puesta"))) break;
  }
  apunta(`tras el tope (${((Date.now() - tope) / 1000).toFixed(0)} s): ${JSON.stringify(w)}`);
  await page.waitForTimeout(1500);
  apunta(`  radio: ${JSON.stringify(await ver(page))}`);
  await page.screenshot({ path: `${D}/4-tras-el-tope.png` });
  await page.waitForTimeout(8000);
  apunta(`  dicho: ${JSON.stringify(await torreDicho(page))}`);

  // 4. En la cabina en 3D: la ventanilla, y un toque en ella.
  await page.evaluate(() => globalThis.__oga?.ponerVista?.("cockpit"));
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${D}/5-cabina.png` });
  const punto = await page.evaluate(() => {
    const j = globalThis.__oga?.juegoParaTrazas?.();
    const r = j?.aircraftMesh?.radioDeHablar;
    if (!r?.malla?.visible) return null;
    const m = r.malla;
    const largo = m.geometry.parameters.width;
    const p = m.localToWorld(m.position.clone().set(largo * 0.17, 0, 0)).project(j.camera);
    if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1) return { fuera: [p.x, p.y] };
    return { x: ((p.x + 1) / 2) * innerWidth, y: ((1 - p.y) / 2) * innerHeight };
  });
  apunta(`la COM de la cabina, en pantalla: ${JSON.stringify(punto)}`);
  if (punto && "x" in punto) {
    const antes = await ver(page);
    await page.mouse.move(punto.x, punto.y);
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(800);
    apunta(`toque en la cabina: antes ${JSON.stringify(antes.juego)}, después ${JSON.stringify((await ver(page)).juego)}`);
    for (const c of await cantosNuevos(page, vistos)) apunta(`  canto: ${c}`);
    await page.screenshot({ path: `${D}/6-cabina-tocada.png` });
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(800);
    apunta(`y otro: ${JSON.stringify((await ver(page)).juego)}`);
  }
} finally {
  writeFileSync(`${D}/traza.txt`, traza.join("\n") + "\n");
  await navegador.close();
  await server.close();
}

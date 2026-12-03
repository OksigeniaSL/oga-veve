/**
 * **El tráfico en un puesto concreto, mirado** (H152, ADR 0027): uno del tráfico de un tipo dado, sentado en un
 * puesto dado y sacado cuando se dice; o traído a aterrizar a un puesto dado. Es la palanca del banco
 * (`sentarTrafico`, `sacarDelPuesto` y `traerAlPuesto` en las sondas) con el juego de verdad, para ver lo que
 * solo se había visto en las pruebas: la avioneta y el bimotor saliendo de cada puesto de la GA 1 de Los
 * Rodeos por su vuelta pintada y llegando al AG1 por la suya (H105, H149 y H150).
 *
 * Mira, con lo que hay en la ficha:
 *
 * 1. Que se sienta en el puesto pedido, con el tipo pedido, mirando como aparca, y que espera.
 * 2. Que al sacarle sale por su vuelta pintada (`vueltaDeSalida`), o en el AG1 por la recta a la boca de la Y,
 *    y pasa por la boca de la Y.
 * 3. Llegando, que acaba en el puesto pedido y con qué rumbo.
 *
 * Y saca fotos desde encima de la GA 1 y desde la cabina de quien juega, con la tarjeta de verdad (`OGA_GPU=1`).
 *
 * Uso: `node scripts/ver-trafico-en-su-puesto.mjs carpeta caso…`, cada caso `sale:tipo@puesto` o
 * `llega:tipo@puesto`, y con `+otro` el puesto que se coge antes con otro sentado (`llega:bimotor@AG1+AG2`).
 * Con `OGA_PUERTO`, `OGA_PRISA` (2 si no se dice), `OGA_ESCENARIO` (Los Rodeos), `OGA_AVION` (JAZ 20),
 * `OGA_VIENTO` (`300/10`, la cabecera) y `OGA_TU_PUESTO`, el puesto de quien juega (`AG3`).
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const [FOTOS, ...CASOS] = process.argv.slice(2);
if (!FOTOS || !CASOS.length) {
  console.error("  uso: node scripts/ver-trafico-en-su-puesto.mjs carpeta sale:bimotor@AG3 llega:bimotor@AG1+AG2 …");
  process.exit(2);
}
mkdirSync(FOTOS, { recursive: true });
const CON_GPU = process.env.OGA_GPU === "1";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5601);
const PRISA = Number(process.env.OGA_PRISA ?? 2);
const ESCENARIO = process.env.OGA_ESCENARIO ?? "tenerife-norte";
const AVION = process.env.OGA_AVION ?? "jaz-20";
const VIENTO = process.env.OGA_VIENTO ? `&viento=${process.env.OGA_VIENTO}` : "";
const ICAO = { "tenerife-norte": "gcxo", "tenerife-sur": "gcts" }[ESCENARIO];
const ficha = ICAO ? JSON.parse(readFileSync(`data/aerodromes/${ICAO}.aero.json`, "utf8")) : null;
const puestoDeLaFicha = (ref) => ficha?.parkingPositions.find((p) => p.ref === ref);
// La boca de la Y en la losa de la GA 1, donde acaba la raya de entrada del AG1 (H105, H149).
const BOCA_DE_LA_Y = puestoDeLaFicha("AG1")?.entrada?.[0] ?? null;

const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false } });
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: CON_GPU
    ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
    : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"],
});
const fallos = [];
const f = (v, d = 1) => (typeof v === "number" ? v.toFixed(d) : String(v));
const rumboEntre = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
/** Lo más cerca que pasa la traza de un punto de la ficha, m. */
const pasaA = (traza, xy) => Math.min(...traza.map((q) => Math.hypot(q.x - xy[0], q.z + xy[1])));

/** Una foto desde encima del puesto, o de lo que se pida, con la cámara de verdad clonada. */
async function fotoDesdeEncima(page, nombre, centro, alto = 75) {
  const datos = await page.evaluate(
    ([c, alto]) => {
      const o = globalThis.__oga;
      const cam = o.camaraViva().clone();
      const y = o.estado().position?.y ?? 600;
      cam.position.set(c.x, y + alto, c.z + alto * 0.35);
      cam.lookAt(c.x, y, c.z);
      cam.updateMatrixWorld();
      const pintor = o.pintor();
      pintor.render(o.escena(), cam);
      return pintor.domElement.toDataURL("image/png");
    },
    [centro, alto],
  );
  writeFileSync(`${FOTOS}/${nombre}.png`, Buffer.from(datos.split(",")[1], "base64"));
}

async function caso(texto) {
  const [, modo, tipo, ref, otro] = texto.match(/^(sale|llega):([a-z]+)@([A-Z0-9]+)(?:\+([A-Z0-9]+))?$/) ?? [];
  if (!modo) {
    fallos.push(`«${texto}» no es un caso`);
    return;
  }
  const nombre = `${modo}-${tipo}-${ref}${process.env.OGA_VIENTO ? "-" + process.env.OGA_VIENTO.split("/")[0] : ""}`;
  const tuPuesto = process.env.OGA_TU_PUESTO ?? (ref === "AG1" ? "AG3" : "AG1");
  const page = await navegador.newPage({ viewport: { width: 1280, height: 720 }, locale: "es-PY" });
  page.on("pageerror", (e) => fallos.push(`${nombre}: error de página: ${e.message}`));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(`${BASE}/?escenario=${ESCENARIO}&hora=12&leccion=despegue&avion=${AVION}&puesto=${tuPuesto}${VIENTO}`);
  await page.waitForFunction(() => globalThis.__oga?.aeronave?.().deVerdad === true, null, { timeout: 180000 });
  await page.waitForTimeout(3000);
  const p = puestoDeLaFicha(ref);
  const centro = { x: p.xy[0], z: -p.xy[1] };
  const centroGA = { x: (centro.x + -1165) / 2, z: (centro.z + -632) / 2 };
  if (otro) {
    const m = await page.evaluate(([o]) => globalThis.__oga.sentarTrafico("avioneta", o), [otro]);
    console.log(`${nombre}: sentada una avioneta en el ${otro}, ${m}`);
  }
  const m = await page.evaluate(
    ([modo, tipo, ref]) => (modo === "sale" ? globalThis.__oga.sentarTrafico(tipo, ref) : globalThis.__oga.traerAlPuesto(tipo, ref)),
    [modo, tipo, ref],
  );
  if (!m) {
    fallos.push(`${nombre}: no hay nadie callado en la frecuencia, o el tipo no vuela aquí`);
    await page.close();
    return;
  }
  const muestra = () =>
    page.evaluate((m) => {
      const o = globalThis.__oga;
      const q = o.trafico().find((x) => x.matricula === m);
      const d = o.traficoPorDentro().find((x) => x.matricula === m);
      return q ? { x: q.x, z: q.z, rumbo: q.rumbo, tipo: q.tipo, camino: d?.camino, puesto: d?.puesto ?? null, tractor: d?.conTractor ?? false } : null;
    }, m);
  const traza = [];
  if (modo === "sale") {
    await page.waitForTimeout(500);
    const q0 = await muestra();
    console.log(`${nombre}: ${m} sentado, ${JSON.stringify(q0)}`);
    if (q0?.tipo !== tipo) fallos.push(`${nombre}: es ${q0?.tipo}`);
    const enEl = q0?.puesto && Math.hypot(q0.puesto.x - centro.x, q0.puesto.z - centro.z);
    if (!(enEl < 3)) fallos.push(`${nombre}: no está en el ${ref} (${f(enEl)} m)`);
    await fotoDesdeEncima(page, `${nombre}-0-sentado`, centroGA);
    await page.evaluate(() => globalThis.__oga.ponerVista("cockpit"));
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${FOTOS}/${nombre}-0-desde-la-cabina.png` });
    await page.evaluate(() => globalThis.__oga.ponerVista("chase"));
    await page.evaluate((m) => globalThis.__oga.sacarDelPuesto(m), m);
    await page.evaluate((v) => globalThis.__oga.acelerar(v), PRISA);
    let rodado = 0;
    let antes = q0;
    let fotos = 0;
    for (let i = 0; i < 480; i++) {
      await page.waitForTimeout(250);
      const q = await muestra();
      if (!q) break;
      rodado += Math.hypot(q.x - antes.x, q.z - antes.z);
      traza.push(q);
      antes = q;
      const marcas = [8, 22, 40, 65];
      if (fotos < marcas.length && rodado > marcas[fotos]) {
        await fotoDesdeEncima(page, `${nombre}-${++fotos}-a-${marcas[fotos - 1]}-m`, centroGA);
        if (fotos === 2) {
          await page.evaluate(() => globalThis.__oga.ponerVista("cockpit"));
          await page.waitForTimeout(300);
          await page.screenshot({ path: `${FOTOS}/${nombre}-2-desde-la-cabina.png` });
          await page.evaluate(() => globalThis.__oga.ponerVista("chase"));
        }
      }
      if (BOCA_DE_LA_Y && Math.hypot(q.x - BOCA_DE_LA_Y[0], q.z + BOCA_DE_LA_Y[1]) < 3 && fotos >= marcas.length) break;
      if (rodado > 160) break;
    }
    const aparca = q0?.rumbo;
    const vuelta = p.aip?.vueltaDeSalida;
    const porLaVuelta = vuelta ? Math.max(...vuelta.raya.map((xy) => pasaA(traza, xy))) : null;
    const porLaBoca = BOCA_DE_LA_Y && traza.length ? pasaA(traza, BOCA_DE_LA_Y) : null;
    console.log(
      `${nombre}: espera al ${f(aparca, 0)}, rueda ${f(rodado)} m; lo más lejos de su vuelta pintada ${f(porLaVuelta, 2)} m; de la boca de la Y ${f(porLaBoca)} m`,
    );
    if (vuelta && !(porLaVuelta < 1.5)) fallos.push(`${nombre}: no va por su vuelta pintada (${f(porLaVuelta, 2)} m)`);
    if (porLaBoca !== null && !(porLaBoca < 5)) fallos.push(`${nombre}: no pasa por la boca de la Y (${f(porLaBoca)} m)`);
  } else {
    await page.evaluate((v) => globalThis.__oga.acelerar(v), Math.max(PRISA, 4));
    let fotos = 0;
    let quieto = 0;
    let ultimo = null;
    for (let i = 0; i < 2400; i++) {
      await page.waitForTimeout(250);
      const q = await muestra();
      if (!q) {
        if (ultimo) break;
        continue;
      }
      const cerca = Math.hypot(q.x - centro.x, q.z - centro.z);
      if (cerca < 160) traza.push(q);
      const marcas = [90, 40, 15];
      if (fotos < marcas.length && cerca < marcas[fotos]) {
        await page.evaluate((v) => globalThis.__oga.acelerar(v), PRISA);
        await fotoDesdeEncima(page, `${nombre}-${++fotos}-a-${marcas[fotos - 1]}-m`, centroGA);
        if (fotos === 2) {
          await page.evaluate(() => globalThis.__oga.ponerVista("cockpit"));
          await page.waitForTimeout(300);
          await page.screenshot({ path: `${FOTOS}/${nombre}-2-desde-la-cabina.png` });
          await page.evaluate(() => globalThis.__oga.ponerVista("chase"));
        }
      }
      quieto = ultimo && Math.hypot(q.x - ultimo.x, q.z - ultimo.z) < 0.01 && cerca < 20 ? quieto + 1 : 0;
      ultimo = q;
      if (quieto > 12) break;
    }
    await fotoDesdeEncima(page, `${nombre}-4-parado`, centroGA);
    const fin = ultimo;
    const enEl = fin ? Math.hypot(fin.x - centro.x, fin.z - centro.z) : null;
    const entrada = p.entrada;
    const porSuRaya = entrada ? Math.max(...entrada.slice(Math.floor(entrada.length / 3)).map((xy) => pasaA(traza, xy))) : null;
    console.log(`${nombre}: ${m} parado a ${f(enEl)} m del punto del ${ref} (el centro, no la rueda de morro), al ${f(fin?.rumbo, 0)}; lo más lejos de su raya ${f(porSuRaya, 2)} m`);
    if (!(enEl < 8)) fallos.push(`${nombre}: no acaba en el ${ref} (${f(enEl)} m)`);
  }
  writeFileSync(`${FOTOS}/${nombre}-traza.json`, JSON.stringify(traza));
  await page.close();
}

try {
  const page = await navegador.newPage();
  const renderer = await page.evaluate(() => {
    const c = document.createElement("canvas").getContext("webgl2");
    const ext = c?.getExtension("WEBGL_debug_renderer_info");
    return ext ? c.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "?";
  });
  console.log(`renderer ${renderer}`);
  await page.close();
  for (const c of CASOS) await caso(c);
} finally {
  await navegador.close();
  await server.close();
}
if (fallos.length) {
  console.log(`\nFALLOS:\n  ${fallos.join("\n  ")}`);
  process.exit(1);
}
console.log("\nbien");

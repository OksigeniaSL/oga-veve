/**
 * **El tajamar de Yvytu Rape es agua** (H177, ADR 0032).
 *
 * Lo cava la granja en el bajo del potrero y se dibujaba, pero la física no
 * lo sabía: el avión que se posaba en él rodaba por el agua. Aquí se mira con
 * el juego entero y a tiempo real, como `verificar-tren-y-agua.mjs` mira el
 * mar:
 *
 * - que posarse en el tajamar viniendo del aire es el percance del agua, en
 *   Taguató Ruvichá y en Guyrami;
 * - que estar en él sin venir del aire, como quien entra rodando desde la
 *   orilla, también;
 * - y que el potrero de al lado, pasada la orilla, sigue siendo campo y no
 *   agua: rodar despacio por él no da ningún percance.
 *
 * Cada prueba coloca el avión de verdad y deja que el juego decida. Antes de
 * cada una se posa parado en la pista un momento, para que lo de después no
 * se lea como una toma.
 *
 * Uso: `node scripts/verificar-el-tajamar.mjs` (con `OGA_PUERTO`; con
 * `OGA_GPU=1`, con la tarjeta de verdad; con `OGA_FOTOS=carpeta`, deja las
 * fotos del avión sobre el agua y del percance).
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5687);
const FOTOS = process.env.OGA_FOTOS ?? null;
if (FOTOS) mkdirSync(FOTOS, { recursive: true });

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false },
});
await server.listen();
const BASE = baseDe(server, PUERTO);
const CON_GPU = process.env.OGA_GPU === "1";
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: CON_GPU
    ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
    : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"],
});

const resultados = [];
const comprobar = (nombre, ok, detalle) => resultados.push({ nombre, ok: !!ok, detalle });

async function abrir(tramo) {
  const page = await navegador.newPage({ viewport: { width: 1000, height: 620 } });
  page.on("pageerror", (e) => console.log("ERROR:", e.message));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(`${BASE}/?escenario=yvytu-rape&hora=16&leccion=aterrizaje&tramo=${tramo}`);
  await page.bringToFront();
  await page.waitForFunction(() => !!globalThis.__oga?.estado && !!globalThis.__oga?.tajamar, null, {
    timeout: 120000,
  });
  await page.waitForTimeout(8000);
  return page;
}

/** Lo de dentro de la página: colocar, pilotar y mirar qué percance sale. */
const EN_LA_PAGINA = {
  async preparar() {
    const o = globalThis.__oga;
    const t = o.tajamar();
    const r = o.pista();
    // Con qué tarjeta dibuja: una foto de SwiftShader no juzga una imagen.
    const gl = o.pintor().getContext();
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return { t, r, renderer };
  },
};

async function posarEnLaPista(page) {
  await page.evaluate(async () => {
    const o = globalThis.__oga;
    const espera = (ms) => new Promise((res) => setTimeout(res, ms));
    const r = o.pista();
    const hp = (r.heading * Math.PI) / 180;
    o.pilotar(null);
    o.reiniciar();
    await espera(400);
    const x = r.x - Math.sin(hp) * (r.length / 4);
    const z = r.z + Math.cos(hp) * (r.length / 4);
    o.colocar(x, o.sueloDeVuelo(x, z), z, 0, hp);
    for (let i = 0; i < 30 && !o.estado().onGround; i++) await espera(50);
    await espera(1200);
  });
}

/**
 * Del aire: a dos metros y medio por encima del agua, doce metros antes del
 * centro, despacio y con el morro abajo, para que toque dentro del tajamar
 * y no pase de largo a la orilla.
 */
async function delAire(page, foto) {
  await posarEnLaPista(page);
  const salida = page.evaluate(async () => {
    const o = globalThis.__oga;
    const espera = (ms) => new Promise((res) => setTimeout(res, ms));
    const t = o.tajamar();
    const rumbo = 0.7;
    const x = t.x - Math.sin(rumbo) * 12;
    const z = t.z + Math.cos(rumbo) * 12;
    o.colocar(x, o.sueloDeVuelo(x, z) + 2.5, z, 16, rumbo);
    o.pilotar((c) => {
      c.engineOn = true;
      c.throttle = 0;
      c.brakes = 0;
      c.elevator = -0.3;
      c.aileron = 0;
    });
    const desde = o.reloj();
    const traza = [];
    let toco = null;
    while (o.reloj() - desde < 8 && !o.percance()) {
      await espera(20);
      const e = o.estado();
      const { x: px, z: pz } = e.position;
      if (e.onGround && !toco)
        toco = {
          aDelCentro: +Math.hypot(px - t.x, pz - t.z).toFixed(1),
          agua: o.esAgua(px, pz),
          superficie: o.superficie(),
        };
      traza.push(
        `${(o.reloj() - desde).toFixed(2)} s · alto ${(e.position.y - o.sueloDeVuelo(px, pz)).toFixed(1)} m` +
          ` · ${e.onGround ? "en el suelo" : "en el aire"} · agua ${o.esAgua(px, pz)}` +
          ` · a ${Math.hypot(px - t.x, pz - t.z).toFixed(1)} m del centro · ${e.groundSpeed.toFixed(1)} m/s`,
      );
    }
    const percance = o.percance();
    o.pilotar(null);
    return { percance, toco, tardo: +(o.reloj() - desde).toFixed(2), traza: traza.slice(-10) };
  });
  if (foto && FOTOS) {
    // El avión sobre el agua, antes de tocarla.
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${FOTOS}/${foto}-sobre-el-agua.png` });
  }
  const r = await salida;
  if (foto && FOTOS) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${FOTOS}/${foto}-percance.png` });
  }
  return r;
}

/**
 * **La foto de la final al tajamar**, desde fuera: el avión llega planeando
 * desde ciento veinte metros, con tiempo para que la cámara de seguimiento lo
 * alcance después de colocarlo, y se fotografía cada segundo. No comprueba
 * nada: lo que se comprueba es `delAire`.
 */
async function fotosDeLaFinal(page, nombre) {
  if (!FOTOS) return;
  await posarEnLaPista(page);
  await page.evaluate(() => {
    const o = globalThis.__oga;
    o.ponerVista("chase");
    const t = o.tajamar();
    const rumbo = 0.7;
    const x = t.x - Math.sin(rumbo) * 120;
    const z = t.z + Math.cos(rumbo) * 120;
    o.colocar(x, o.sueloDeVuelo(t.x, t.z) + 14, z, 22, rumbo);
    o.pilotar((c) => {
      c.engineOn = true;
      c.throttle = 0.25;
      c.brakes = 0;
      c.elevator = -0.05;
      c.aileron = 0;
    });
  });
  for (let i = 1; i <= 7; i++) {
    await page.waitForTimeout(800);
    const d = await page.evaluate(() => {
      const o = globalThis.__oga;
      const t = o.tajamar();
      const e = o.estado();
      return {
        aDelCentro: Math.round(Math.hypot(e.position.x - t.x, e.position.z - t.z)),
        alto: +(e.position.y - o.sueloDeVuelo(e.position.x, e.position.z)).toFixed(1),
        percance: o.percance(),
      };
    });
    await page.screenshot({ path: `${FOTOS}/${nombre}-final-${i}.png` });
    console.log(`  foto ${i}: a ${d.aDelCentro} m del centro, ${d.alto} m de alto, percance ${d.percance ?? "ninguno"}`);
    if (d.percance) break;
  }
  await page.evaluate(() => globalThis.__oga.pilotar(null));
}

/** Ya en el suelo, sin venir del aire: en `(dx, dz)` desde el centro, a 4 m/s. */
async function enElSuelo(page, lejos) {
  await posarEnLaPista(page);
  return page.evaluate(async (lejos) => {
    const o = globalThis.__oga;
    const espera = (ms) => new Promise((res) => setTimeout(res, ms));
    const t = o.tajamar();
    /*
     * Lejos: en el potrero de al lado, pasada la orilla, rodando hacia fuera
     * del tajamar; cerca: en el centro.
     */
    const ang = 2.2;
    const d = lejos ? t.r * 1.06 + 12 : 0;
    const x = t.x + Math.cos(ang) * d;
    const z = t.z + Math.sin(ang) * d;
    const rumbo = Math.atan2(Math.cos(ang), -Math.sin(ang));
    const agua = o.esAgua(x, z);
    o.colocar(x, o.sueloDeVuelo(x, z), z, 4, rumbo);
    o.pilotar((c) => {
      c.engineOn = true;
      c.throttle = 0.15;
      c.brakes = 0;
      c.elevator = 0;
      c.aileron = 0;
    });
    const desde = o.reloj();
    const pisadas = {};
    while (o.reloj() - desde < 2.5 && !o.percance()) {
      await espera(40);
      if (o.reloj() > desde) {
        const s = o.superficie();
        pisadas[s] = (pisadas[s] ?? 0) + 1;
      }
    }
    const percance = o.percance();
    o.pilotar(null);
    return { agua, percance, pisadas, tardo: +(o.reloj() - desde).toFixed(2) };
  }, lejos);
}

try {
  for (const tramo of ["taguato-ruvicha", "guyrami"]) {
    const page = await abrir(tramo);
    const { t, renderer } = await page.evaluate(EN_LA_PAGINA.preparar);
    console.log(`\n  yvytu-rape · ${tramo}: tajamar en ${t?.x?.toFixed(0)}, ${t?.z?.toFixed(0)}, radio ${t?.r} m`);
    if (renderer) console.log(`  renderer: ${renderer}`);
    if (!t) {
      comprobar(`${tramo}: hay tajamar`, false, "la granja no dio tajamar");
      await page.close();
      continue;
    }
    const aire = await delAire(page, tramo);
    comprobar(
      `${tramo}: posarse en el tajamar viniendo del aire es el percance del agua`,
      aire.percance === "agua",
      `percance: ${aire.percance ?? "ninguno"} a los ${aire.tardo} s · tocó ${JSON.stringify(aire.toco)}`,
    );
    if (aire.percance !== "agua") for (const l of aire.traza) console.log(`    ${l}`);
    const dentro = await enElSuelo(page, false);
    comprobar(
      `${tramo}: y estar en él sin venir del aire, también`,
      dentro.agua && dentro.percance === "agua",
      `agua ${dentro.agua} · percance: ${dentro.percance ?? "ninguno"} a los ${dentro.tardo} s`,
    );
    const fuera = await enElSuelo(page, true);
    comprobar(
      `${tramo}: el potrero de al lado, pasada la orilla, es campo y no agua`,
      !fuera.agua && fuera.percance === null && (fuera.pisadas.campo ?? 0) > 0,
      `agua ${fuera.agua} · percance: ${fuera.percance ?? "ninguno"} · pisadas ${JSON.stringify(fuera.pisadas)}`,
    );
    if (tramo === "taguato-ruvicha") await fotosDeLaFinal(page, tramo);
    await page.close();
  }
} finally {
  console.log(`\n  el tajamar\n`);
  for (const r of resultados) console.log(`  ${r.ok ? "✓" : "✗"} ${r.nombre}  —  ${r.detalle}`);
  const bien = resultados.filter((r) => r.ok).length;
  console.log(`\n  ${bien} de ${resultados.length}\n`);
  await navegador.close();
  await server.close();
  process.exitCode = bien === resultados.length && resultados.length > 0 ? 0 : 1;
}

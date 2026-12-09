/**
 * **Las lagunas de OpenStreetMap son agua** (H204, ADR 0032).
 *
 * Se veían en la fotografía y la física no las sabía. Aquí se mira con el
 * juego entero y a tiempo real, como `verificar-el-tajamar.mjs` mira el
 * tajamar, en las lagunas que se le pidan:
 *
 * - que la lámina está dibujada, con el agua del juego, y desde el aire se
 *   ve (fotos en tablet y en teléfono tumbado, con `OGA_FOTOS`);
 * - que posarse en ella viniendo del aire es el percance del agua;
 * - y que la orilla de fuera, pasado el contorno, no es agua.
 *
 * Uso:
 *
 *     OGA_PUERTO=5695 OGA_GPU=1 OGA_FOTOS=carpeta \
 *       node scripts/verificar-las-lagunas.mjs pettirossi:way/123 barajas
 *
 * Cada argumento es `escenario` o `escenario:de`; sin `de`, la laguna más
 * grande del escenario. Con `OGA_GPU=1`, con la tarjeta de verdad.
 *
 * Vale también para un río con cuesta (H220), que trae una cota por vértice:
 * su centro se pisa a la cota de su cauce en ese tramo, que es la de los
 * vértices de la orilla que tiene a menos de sesenta metros.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5687);
const FOTOS = process.env.OGA_FOTOS ?? null;
if (FOTOS) mkdirSync(FOTOS, { recursive: true });

const PEDIDAS = process.argv.slice(2).map((a) => {
  const [escenario, ...resto] = a.split(":");
  return { escenario, de: resto.join(":") || null };
});
if (!PEDIDAS.length) {
  console.error("Uso: node scripts/verificar-las-lagunas.mjs <escenario[:de]>…");
  process.exit(1);
}

/** Los anillos planos del fichero, a pares. */
const pares = (plano) => {
  const p = [];
  for (let i = 0; i < plano.length; i += 2) p.push([plano[i], plano[i + 1]]);
  return p;
};
function dentro(anillo, x, z) {
  let si = false;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [xa, za] = anillo[i];
    const [xb, zb] = anillo[j];
    if (za > z !== zb > z && x < ((xb - xa) * (z - za)) / (zb - za) + xa) si = !si;
  }
  return si;
}
function aLaOrilla(anillos, x, z) {
  let d = Infinity;
  for (const a of anillos)
    for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
      const [ax, az] = a[j];
      const [bx, bz] = a[i];
      const dx = bx - ax;
      const dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz));
    }
  return d;
}

/**
 * La laguna y sus dos puntos: el de dentro más lejos de la orilla, y uno
 * de fuera a veinte metros de ella, del lado de ese punto.
 */
function laLaguna({ escenario, de }) {
  const todo = JSON.parse(readFileSync(`data/terrain/lagunas/${escenario}.json`, "utf8"));
  const l = de ? todo.lagunas.find((x) => x.de === de) : todo.lagunas[0];
  if (!l) throw new Error(`${escenario} no tiene la laguna ${de}`);
  const ex = pares(l.exterior);
  const islas = l.islas.map(pares);
  const xs = ex.map((p) => p[0]);
  const zs = ex.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  let mejor = null;
  // Un arroyo de seis metros se escapa entre los puntos de una rejilla gruesa,
  // y el Paraná, de kilómetros, no cabe en una fina.
  const paso = l.cotas ? Math.max(1.5, Math.min(x1 - x0, z1 - z0) / 400) : Math.max(2, Math.min(x1 - x0, z1 - z0) / 60);
  for (let z = z0; z <= z1; z += paso)
    for (let x = x0; x <= x1; x += paso) {
      if (!dentro(ex, x, z) || islas.some((i) => dentro(i, x, z))) continue;
      const d = aLaOrilla([ex, ...islas], x, z);
      if (!mejor || d > mejor.d) mejor = { x, z, d };
    }
  // Fuera: del punto de dentro hacia el oeste, hasta pasar la orilla y veinte metros más.
  let fuera = null;
  for (let dx = 1; dx < 5000; dx += 1) {
    const x = mejor.x - dx;
    if (!dentro(ex, x, mejor.z)) {
      fuera = { x: x - 20, z: mejor.z };
      break;
    }
  }
  // En un río con cuesta, la cota de su tramo: entre la más baja y la más
  // alta de los vértices de la orilla que tiene cerca.
  let tramo = [l.cota, l.cota];
  // Y se llega a él a lo largo del cauce, que en un arroyo de seis metros
  // llegar de través es tocar la orilla.
  let rumbo = 0.6;
  if (l.cotas) {
    const todos = [ex, ...islas].flat();
    const cerca = l.cotas.filter((_, i) => Math.hypot(todos[i][0] - mejor.x, todos[i][1] - mejor.z) < 60);
    tramo = [Math.min(...cerca), Math.max(...cerca)];
    let k = 0;
    for (let i = 1; i < ex.length; i++)
      if (Math.hypot(ex[i][0] - mejor.x, ex[i][1] - mejor.z) < Math.hypot(ex[k][0] - mejor.x, ex[k][1] - mejor.z)) k = i;
    const a = ex[(k + ex.length - 2) % ex.length];
    const b = ex[(k + 2) % ex.length];
    rumbo = Math.atan2(b[0] - a[0], -(b[1] - a[1]));
  }
  return { ...l, cota: (tramo[0] + tramo[1]) / 2, tramo, rumbo, centro: mejor, fuera, escenario };
}

const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false } });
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

async function abrir(escenario, pantalla) {
  const [ancho, alto, dedo] = pantalla;
  const page = await navegador.newPage({ viewport: { width: ancho, height: alto }, hasTouch: !!dedo, isMobile: !!dedo });
  page.on("pageerror", (e) => console.log("ERROR:", e.message));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(`${BASE}/?escenario=${escenario}&hora=11&leccion=aterrizaje&tramo=guyrami&avion=jaz-20`);
  await page.bringToFront();
  await page.waitForFunction(() => !!globalThis.__oga?.estado, null, { timeout: 180000 });
  await page.waitForTimeout(8000);
  return page;
}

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

/** Lo que hay en la página: la malla, la tarjeta y las preguntas al terreno. */
async function mirar(page, l) {
  return page.evaluate(({ c, f }) => {
    const o = globalThis.__oga;
    const malla = o.escena().getObjectByName("lago:lagunas");
    const gl = o.pintor().getContext();
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return {
      malla: malla ? { triangulos: malla.geometry.attributes.position.count / 3, material: malla.material.type } : null,
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      aguaDentro: o.esAgua(c.x, c.z),
      superficieDentro: o.sueloDeVuelo(c.x, c.z),
      sueloDentro: o.suelo(c.x, c.z),
      aguaFuera: o.esAgua(f.x, f.z),
    };
  }, { c: l.centro, f: l.fuera });
}

/** Desde el aire: a ciento veinte metros, de camino a la laguna, con la cámara de seguimiento. */
async function fotoDesdeElAire(page, l, nombre) {
  if (!FOTOS) return;
  await posarEnLaPista(page);
  await page.evaluate(({ c, cota, rumbo }) => {
    const o = globalThis.__oga;
    o.ponerVista("chase");
    const x = c.x - Math.sin(rumbo) * 700;
    const z = c.z + Math.cos(rumbo) * 700;
    o.colocar(x, cota + 140, z, 45, rumbo);
    o.pilotar((m) => {
      m.engineOn = true;
      m.throttle = 0.6;
      m.brakes = 0;
      m.elevator = 0;
      m.aileron = 0;
    });
  }, { c: l.centro, cota: l.cota, rumbo: l.rumbo });
  await page.waitForTimeout(4500);
  await page.screenshot({ path: `${FOTOS}/${nombre}.png` });
  await page.evaluate(() => globalThis.__oga.pilotar(null));
}

/** Del aire: a dos metros y medio sobre la lámina, despacio y con el morro abajo, hacia su centro. */
async function delAire(page, l, foto) {
  await posarEnLaPista(page);
  const salida = page.evaluate(async ({ c, rumbo }) => {
    const o = globalThis.__oga;
    const espera = (ms) => new Promise((res) => setTimeout(res, ms));
    o.ponerVista("chase");
    const x = c.x - Math.sin(rumbo) * 12;
    const z = c.z + Math.cos(rumbo) * 12;
    o.colocar(x, o.sueloDeVuelo(x, z) + 2.5, z, 16, rumbo);
    o.pilotar((m) => {
      m.engineOn = true;
      m.throttle = 0;
      m.brakes = 0;
      m.elevator = -0.3;
      m.aileron = 0;
    });
    const desde = o.reloj();
    let toco = null;
    while (o.reloj() - desde < 8 && !o.percance()) {
      await espera(20);
      const e = o.estado();
      const { x: px, z: pz } = e.position;
      if (e.onGround && !toco)
        toco = { aDelCentro: +Math.hypot(px - c.x, pz - c.z).toFixed(1), agua: o.esAgua(px, pz), superficie: o.superficie() };
    }
    const percance = o.percance();
    o.pilotar(null);
    return { percance, toco, tardo: +(o.reloj() - desde).toFixed(2) };
  }, { c: l.centro, rumbo: l.rumbo });
  const r = await salida;
  if (foto && FOTOS) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${FOTOS}/${foto}-percance.png` });
  }
  return r;
}

const TABLET = [1280, 800, "dedo"];
const TELEFONO = [864, 330, "dedo"];

try {
  for (const pedida of PEDIDAS) {
    const l = laLaguna(pedida);
    const nombre = `${l.escenario}-${l.de.replace("/", "-")}`;
    console.log(
      `\n  ${l.escenario} · ${l.de} ${l.nombre ?? ""}: cota ${l.cota} m, centro ${l.centro.x.toFixed(0)}, ${l.centro.z.toFixed(0)}` +
        ` a ${l.centro.d.toFixed(0)} m de la orilla`,
    );
    for (const [cual, pantalla] of [["tablet", TABLET], ["telefono", TELEFONO]]) {
      const page = await abrir(l.escenario, pantalla);
      const m = await mirar(page, l);
      if (cual === "tablet") {
        console.log(`  renderer: ${m.renderer}`);
        comprobar(`${nombre}: la lámina está dibujada con el agua del juego`, m.malla?.material === "ShaderMaterial", JSON.stringify(m.malla));
        const [baja, alta] = l.tramo.map((h) => Math.max(m.sueloDentro, h));
        comprobar(
          `${nombre}: su centro es agua y se pisa a la cota de la lámina`,
          m.aguaDentro && m.superficieDentro > baja - 0.01 && m.superficieDentro < alta + 0.01,
          `agua ${m.aguaDentro} · se pisa a ${m.superficieDentro.toFixed(1)} m · suelo ${m.sueloDentro.toFixed(1)} m` +
            ` · lámina ${l.tramo[0] === l.tramo[1] ? l.tramo[0] : `de ${l.tramo[0]} a ${l.tramo[1]}`} m`,
        );
        comprobar(`${nombre}: veinte metros fuera de la orilla, tierra`, !m.aguaFuera, `agua ${m.aguaFuera}`);
      }
      await fotoDesdeElAire(page, l, `${nombre}-${cual}`);
      if (cual === "tablet") {
        const aire = await delAire(page, l, nombre);
        comprobar(
          `${nombre}: posarse en ella viniendo del aire es el percance del agua`,
          aire.percance === "agua",
          `percance: ${aire.percance ?? "ninguno"} a los ${aire.tardo} s · tocó ${JSON.stringify(aire.toco)}`,
        );
      }
      await page.close();
    }
  }
} finally {
  console.log(`\n  las lagunas\n`);
  for (const r of resultados) console.log(`  ${r.ok ? "✓" : "✗"} ${r.nombre}  —  ${r.detalle}`);
  const bien = resultados.filter((r) => r.ok).length;
  console.log(`\n  ${bien} de ${resultados.length}\n`);
  await navegador.close();
  await server.close();
  process.exitCode = bien === resultados.length && resultados.length > 0 ? 0 : 1;
}

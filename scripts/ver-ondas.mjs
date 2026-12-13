/**
 * **La onda de montaña a sotavento del Teide**, medida en el juego y mirada
 * con la tarjeta de verdad (#35, H253): lo que sube y baja el aire a lo largo
 * de la línea del viento que pasa por la cima, a tres y a cuatro mil metros, y
 * la avioneta volándola con el piloto automático, con lo que el
 * juego le suma en cada muestra; a 4000 m, por encima de la cima (3718 m). Y una foto desde la avioneta en la tablet y
 * en el teléfono apaisado, en lo más fuerte de la subida, mirando al Teide.
 *
 * Primero se comparan dos vientos con la misma `N` —el alisio del nordeste y
 * el del parte—, calculando la onda de cada uno con la sonda `ondaConViento`,
 * y se vuela con el que más la levanta.
 *
 * Uso:
 *     OGA_FOTOS=carpeta OGA_PUERTO=5693 node scripts/ver-ondas.mjs
 *
 * Sin `OGA_METAR`, el parte de los bancos de las térmicas con veinte nudos:
 * `METAR GCXO 101600Z 25020KT 9999 SCT045 27/16 Q1018`.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";
import { gasQueSostiene, ponerEnMarcha } from "./motor-del-banco.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const FOTOS = process.env.OGA_FOTOS ?? "fotos-ondas";
const PARTE = process.env.OGA_METAR ?? "METAR GCXO 101600Z 25020KT 9999 SCT045 27/16 Q1018";
/** El alisio de un día normal, del nordeste, con la misma fuerza y el mismo aire que el parte. */
const ALISIO = PARTE.replace(/\b\d{3}(\d{2})KT\b/, "030$1KT");
const ESCENARIO = "tenerife-norte";
mkdirSync(FOTOS, { recursive: true });

const PANTALLAS = [
  { nombre: "tablet", ancho: 1280, alto: 800 },
  { nombre: "telefono", ancho: 915, alto: 412 },
];
/** De dónde viene el viento de un METAR, grados, y su fuerza, nudos. */
const vientoDe = (metar) => {
  const m = /\b(\d{3})(\d{2})KT\b/.exec(metar);
  return m ? { de: Number(m[1]), kt: Number(m[2]) } : null;
};
/** A dónde va el aire, m/s: norte es −Z y este +X. Ver `vientoComoVector`. */
const vector = ({ de, kt }) => {
  const r = (de * Math.PI) / 180;
  const ms = kt * 0.514444;
  return { x: -Math.sin(r) * ms, z: Math.cos(r) * ms };
};

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, strictPort: true },
});
let navegador;
let fallos = 0;
const errores = [];

const abrir = async (p, metar) => {
  const page = await navegador.newPage({
    viewport: { width: p.ancho, height: p.alto },
    hasTouch: true,
    isMobile: true,
    locale: "es-PY",
  });
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 160)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(
    `${BASE}/?escenario=${ESCENARIO}&hora=14&leccion=despegue&tramo=guyrami&avion=jaz-20` +
      `&metar=${encodeURIComponent(metar)}`,
  );
  await page.waitForFunction(() => !!globalThis.__oga?.estado && !!globalThis.__oga?.onda, null, {
    timeout: 180000,
  });
  await page.waitForTimeout(10000);
  /*
   * **La tarjeta del tiempo, si sale sola**: con veinte nudos de través a la
   * pista el tiempo pasa de lo que admite la avioneta, el juego la abre en el
   * puesto y para el mundo hasta que se decide. Se sale igual, como en
   * `verificar-despegue.mjs`, y se dice con sus motivos: si no, el vuelo del
   * banco no se mueve y la onda no se calcula nunca.
   */
  const motivos = await page.evaluate(() => {
    const o = globalThis.__oga;
    const salgo = document.querySelector('[data-parte-accion="salir-igual"]');
    if (!salgo || salgo.getClientRects().length === 0) return null;
    const m = (o.antesDeVolar?.()?.motivos ?? []).map((x) => `${x.motivo} en la ${x.papel}`);
    salgo.click();
    return m;
  });
  if (motivos)
    console.log(`  (la tarjeta del tiempo salió sola: ${motivos.join(", ") || "sin motivo dicho"}; se sale igual)`);
  await page.waitForTimeout(1000);
  return page;
};

let BASE;
try {
  await server.listen();
  BASE = baseDe(server, PUERTO);
  navegador = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"],
  });

  /*
   * **La cima y los dos vientos.** El Teide es lo más alto de la isla: se
   * busca en el cuadro de alrededor, a un kilómetro y luego a cien metros.
   */
  let page = await abrir(PANTALLAS[0], PARTE);
  const cima = await page.evaluate(() => {
    const o = globalThis.__oga;
    let mejor = { x: 0, z: 0, h: -Infinity };
    for (let x = -60000; x <= 10000; x += 1000)
      for (let z = -10000; z <= 60000; z += 1000) {
        const h = o.suelo(x, z);
        if (h > mejor.h) mejor = { x, z, h };
      }
    const c = mejor;
    for (let x = c.x - 1000; x <= c.x + 1000; x += 100)
      for (let z = c.z - 1000; z <= c.z + 1000; z += 100) {
        const h = o.suelo(x, z);
        if (h > mejor.h) mejor = { x, z, h };
      }
    return mejor;
  });
  console.log(
    `  el Teide en el juego: ${Math.round(cima.h)} m, a ${(cima.x / 1000).toFixed(1)} km al este y ` +
      `${(cima.z / 1000).toFixed(1)} km al sur del campo`,
  );
  const n = (await page.evaluate(() => globalThis.__oga.onda())).n;
  console.log(`  la N del aire del día, a 3000 m: ${n.toFixed(5)} s⁻¹`);

  /** Los puntos de la línea del viento que pasa por la cima: de 10 km a barlovento a 40 a sotavento. */
  const linea = (v, alto) => {
    const u = Math.hypot(v.x, v.z);
    const d = { x: v.x / u, z: v.z / u };
    const pts = [];
    for (let s = -10000; s <= 40000; s += 1000) pts.push([cima.x + d.x * s, cima.z + d.z * s, alto, s]);
    return pts;
  };
  const comparados = [];
  for (const [nombre, metar] of [
    ["el del parte", PARTE],
    ["el alisio del nordeste", ALISIO],
  ]) {
    const w = vientoDe(metar);
    const v = vector(w);
    for (const alto of [3000, 4000]) {
      const pts = linea(v, alto);
      const r = await page.evaluate(
        ([cx, cz, vx, vz, nn, pts]) => {
          const o = globalThis.__oga;
          const con = pts.map(([x, z, h]) => [x, z, h, h - o.suelo(x, z)]);
          return o.ondaConViento(cx, cz, vx, vz, nn, con);
        },
        [cima.x, cima.z, v.x, v.z, n, pts],
      );
      // Solo a sotavento: de la cima hacia allá.
      const lee = pts.map((p, i) => ({ s: p[3], w: r.w[i] })).filter((p) => p.s >= 0);
      const sube = lee.reduce((a, b) => (b.w > a.w ? b : a));
      const baja = lee.reduce((a, b) => (b.w < a.w ? b : a));
      comparados.push({ nombre, metar, alto, sube, baja, ms: r.ms });
      console.log(
        `  ${nombre} (${String(w.de).padStart(3, "0")}/${w.kt} kt), a ${alto} m, a sotavento: ` +
          `sube ${sube.w.toFixed(2)} m/s a ${(sube.s / 1000).toFixed(0)} km de la cima, ` +
          `baja ${baja.w.toFixed(2)} m/s a ${(baja.s / 1000).toFixed(0)} km · la cuenta, ${r.ms.toFixed(1)} ms`,
      );
    }
  }
  const fuerza = (nombre) =>
    comparados.filter((c) => c.nombre === nombre).reduce((s, c) => s + c.sube.w - c.baja.w, 0);
  const elegido = fuerza("el del parte") >= fuerza("el alisio del nordeste") ? "el del parte" : "el alisio del nordeste";
  const metar = elegido === "el del parte" ? PARTE : ALISIO;
  console.log(`  se vuela con ${elegido}: es el que más levanta la onda a sotavento del Teide`);
  if (metar !== PARTE) {
    await page.close();
    page = await abrir(PANTALLAS[0], metar);
  }
  const tarjeta = await page.evaluate(() => {
    const gl = globalThis.__oga.pintor().getContext();
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "?";
  });
  console.log(`  tarjeta: ${tarjeta}`);
  if (/swiftshader/i.test(tarjeta)) console.log("  (SwiftShader: las fotos no valen para juzgar la imagen)");

  /*
   * **El vuelo**: la avioneta a 4000 m, por la línea del viento, desde la
   * cima hasta 40 km a sotavento, con el piloto automático y
   * el reloj a ×8. Cada cuarto de segundo, lo que suma la onda, lo que suma la
   * ladera y la velocidad vertical del avión.
   */
  const v = vector(vientoDe(metar));
  const u = Math.hypot(v.x, v.z);
  const d = { x: v.x / u, z: v.z / u };
  const ALTO = 4000;
  // Con el motor en marcha y el gas que sostiene: sin él, la avioneta planea y no guarda la altura.
  await ponerEnMarcha(page);
  await page.evaluate(
    ([cx, cz, dx, dz, alto]) => {
      const o = globalThis.__oga;
      o.colocar(cx, alto, cz, 50, Math.atan2(dx, -dz));
      o.pilotoAutomatico(true);
      o.ponerVentanillaAlt?.(alto / 0.3048);
    },
    [cima.x, cima.z, d.x, d.z, ALTO],
  );
  await gasQueSostiene(page);
  const vuelo = await page.evaluate(
    async ([cx, cz, dx, dz]) => {
      const o = globalThis.__oga;
      o.acelerar(8);
      const muestras = [];
      for (let i = 0; i < 1200; i++) {
        await new Promise((r) => setTimeout(r, 250));
        const e = o.estado();
        const p = e.position;
        const s = (p.x - cx) * dx + (p.z - cz) * dz;
        const onda = o.onda();
        muestras.push({
          s,
          y: p.y,
          sobre: p.y - o.suelo(p.x, p.z),
          onda: onda.subeAhora,
          ladera: o.ladera().subeAhora,
          vs: e.velocity.y,
          listo: onda.listo,
          ms: onda.ultimaCuentaMs,
        });
        if (s > 40000) break;
      }
      o.acelerar(1);
      return muestras;
    },
    [cima.x, cima.z, d.x, d.z, ALTO],
  );
  const listas = vuelo.filter((m) => m.listo);
  console.log(
    `  el vuelo: ${vuelo.length} muestras, ${listas.length} con la onda lista; ` +
      `la cuenta del juego tardó ${(listas.at(-1)?.ms ?? NaN).toFixed(1)} ms, repartida en trozos`,
  );
  // El perfil, por tramos de cinco kilómetros.
  for (let a = 0; a < 40000; a += 5000) {
    const tramo = listas.filter((m) => m.s >= a && m.s < a + 5000);
    if (!tramo.length) continue;
    const max = (k) => Math.max(...tramo.map((m) => m[k]));
    const min = (k) => Math.min(...tramo.map((m) => m[k]));
    const media = (k) => tramo.reduce((t, m) => t + m[k], 0) / tramo.length;
    console.log(
      `    ${String(a / 1000).padStart(3)} a ${String((a + 5000) / 1000).padStart(2)} km: ` +
        `onda ${min("onda").toFixed(2)} a ${max("onda").toFixed(2)} m/s · ` +
        `ladera ${min("ladera").toFixed(2)} a ${max("ladera").toFixed(2)} · ` +
        `avión ${media("vs").toFixed(2)} m/s en vertical · a ${Math.round(media("y"))} m (${Math.round(media("sobre"))} sobre el suelo)`,
    );
  }
  const sotavento = listas.filter((m) => m.s >= 0);
  if (!sotavento.length) {
    console.log("  ✗ no hubo muestras a sotavento con la onda lista");
    fallos++;
  }
  const masSube = sotavento.reduce((a, b) => (b.onda > a.onda ? b : a), sotavento[0] ?? { s: 0, onda: 0 });
  const masBaja = sotavento.reduce((a, b) => (b.onda < a.onda ? b : a), sotavento[0] ?? { s: 0, onda: 0 });
  console.log(
    `  a sotavento, a ${ALTO} m: la onda sube hasta ${masSube.onda.toFixed(2)} m/s a ${(masSube.s / 1000).toFixed(1)} km ` +
      `de la cima y baja hasta ${masBaja.onda.toFixed(2)} m/s a ${(masBaja.s / 1000).toFixed(1)} km`,
  );
  if (!(masSube.onda > 0.2) || !(masBaja.onda < -0.2)) {
    console.log("  ✗ la onda no se nota a sotavento");
    fallos++;
  }

  /*
   * **Las fotos**, en lo más fuerte de la subida, a 4000 m, mirando al
   * Teide: desde el asiento.
   */
  for (const p of PANTALLAS) {
    if (p !== PANTALLAS[0]) {
      await page.close();
      page = await abrir(p, metar);
      await ponerEnMarcha(page);
    }
    await page.evaluate(
      ([x, z, y, cx, cz]) => {
        const o = globalThis.__oga;
        const rumbo = Math.atan2(cx - x, -(cz - z));
        o.colocar(x, y, z, 50, rumbo);
        o.pilotoAutomatico(true);
        o.ponerVentanillaAlt?.(y / 0.3048);
        o.ponerVista("cockpit");
      },
      [cima.x + d.x * masSube.s, cima.z + d.z * masSube.s, ALTO, cima.x, cima.z],
    );
    await gasQueSostiene(page);
    await page.waitForTimeout(4000);
    const ruta = `${FOTOS}/${p.nombre}-onda-mirando-al-teide.png`;
    await page.screenshot({ path: ruta });
    const ahora = await page.evaluate(() => globalThis.__oga.onda());
    console.log(`  foto ${ruta} · la onda ahí: ${ahora.subeAhora.toFixed(2)} m/s`);
  }
  await page.close();
} finally {
  await navegador?.close();
  await server.close();
}
for (const e of errores) console.log(`  ERROR: ${e}`);
if (errores.length) fallos++;
console.log(fallos ? `\n  ${fallos} fallos\n` : "\n  ✓ hecho\n");
process.exit(fallos ? 1 : 0);

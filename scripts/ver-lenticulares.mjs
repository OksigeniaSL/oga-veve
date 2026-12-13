/**
 * **Las nubes de la onda de montaña sobre el Teide**, mirada con la tarjeta
 * de verdad (#35, H254): con un parte que trae aire húmedo a la altura de la
 * cima, cuántas lenticulares salen, dónde quedan respecto al Teide y a qué
 * altura; y fotos desde el suelo en Los Rodeos mirando al Teide y desde la
 * avioneta a sotavento, en la tablet y en el teléfono apaisado.
 *
 * Uso:
 *     OGA_FOTOS=carpeta OGA_PUERTO=5693 node scripts/ver-lenticulares.mjs
 *
 * Sin `OGA_METAR`, el parte de un día de sombrero en el Teide: viento del
 * suroeste fuerte por delante de una vaguada y aire húmedo a la altura de la
 * cima, que el parte cuenta como la capa `FEW100`, a 3680 m; la `FEW020` es
 * la de los cúmulos. El 28-11-2017 el sondeo de Güímar daba ahí 250° a
 * cuarenta nudos y el 83 %; con cuarenta nudos en el parte la tarjeta del
 * tiempo para el mundo en el banco de rendimiento, y se vuela con veinte, lo
 * menos que pide la onda según el manual de vuelo a vela de la FAA (de 15 a
 * 20 kt en la cima). Ver la enmienda H254 del ADR 0011.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";
import { gasQueSostiene, ponerEnMarcha } from "./motor-del-banco.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const FOTOS = process.env.OGA_FOTOS ?? "fotos-lenticulares";
const PARTE = process.env.OGA_METAR ?? "METAR GCXO 281200Z 25020KT 9999 FEW020 FEW100 15/10 Q1012";
const ESCENARIO = "tenerife-norte";
mkdirSync(FOTOS, { recursive: true });

/** Con `OGA_SOLO_TABLET=1`, solo la tablet: para mirar deprisa. */
const PANTALLAS = [
  { nombre: "tablet", ancho: 1280, alto: 800 },
  { nombre: "telefono", ancho: 915, alto: 412 },
].slice(0, process.env.OGA_SOLO_TABLET ? 1 : 2);

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, strictPort: true },
});
let navegador;
let fallos = 0;
const errores = [];

const abrir = async (p) => {
  const page = await navegador.newPage({
    viewport: { width: p.ancho, height: p.alto },
    hasTouch: true,
    isMobile: true,
    locale: "es-PY",
  });
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 160)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(
    `${BASE}/?escenario=${ESCENARIO}&hora=11&leccion=despegue&tramo=guyrami&avion=jaz-20` +
      `&metar=${encodeURIComponent(PARTE)}`,
  );
  await page.waitForFunction(() => !!globalThis.__oga?.estado && !!globalThis.__oga?.lenticulares, null, {
    timeout: 180000,
  });
  await page.waitForTimeout(8000);
  // La tarjeta del tiempo, si sale sola: se sale igual. Ver `ver-ondas.mjs`.
  await page.evaluate(() => {
    const salgo = document.querySelector('[data-parte-accion="salir-igual"]');
    if (salgo && salgo.getClientRects().length > 0) salgo.click();
  });
  await page.waitForTimeout(1000);
  return page;
};

/** Espera a que las lenticulares estén puestas, hasta un minuto. */
const esperarLasNubes = async (page) => {
  for (let i = 0; i < 60; i++) {
    const l = await page.evaluate(() => globalThis.__oga.lenticulares());
    if (l.listo && l.dibujadas > 0) return l;
    if (l.listo && l.capas.length === 0) return l;
    await page.waitForTimeout(1000);
  }
  return page.evaluate(() => globalThis.__oga.lenticulares());
};

let BASE;
try {
  await server.listen();
  BASE = baseDe(server, PUERTO);
  navegador = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"],
  });
  let cima = null;
  for (const p of PANTALLAS) {
    const page = await abrir(p);
    const tarjeta = await page.evaluate(() => {
      const gl = globalThis.__oga.pintor().getContext();
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "?";
    });
    console.log(`  ${p.nombre} · tarjeta: ${tarjeta}`);
    if (/swiftshader/i.test(tarjeta)) console.log("  (SwiftShader: las fotos no valen para juzgar la imagen)");
    if (!cima) {
      cima = await page.evaluate(() => {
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
        `  el Teide: ${Math.round(cima.h)} m, a ${(cima.x / 1000).toFixed(1)} km al este y ${(cima.z / 1000).toFixed(1)} km al sur del campo`,
      );
    }
    const l = await esperarLasNubes(page);
    console.log(
      `  onda ${l.listo ? "lista" : "sin hacer"} (cuenta ${l.cuentas}), capas húmedas: ` +
        (l.capas.map((c) => `${Math.round(c.abajo)}–${Math.round(c.arriba)} m, satura con ${Math.round(c.subida)} m`).join("; ") || "ninguna") +
        ` · ${l.dibujadas} lenticulares`,
    );
    // **El mapa de η** a la altura de la capa húmeda, cada cinco kilómetros alrededor del Teide, en hectómetros.
    if (l.capas.length && p === PANTALLAS[0]) {
      const h = (l.capas[0].abajo + l.capas[0].arriba) / 2;
      const mapa = await page.evaluate(
        ([cx, cz, h]) => {
          const o = globalThis.__oga;
          const r = o.pista();
          const filas = [];
          for (let dz = -40000; dz <= 40000; dz += 5000) {
            let f = "";
            for (let dx = -40000; dx <= 40000; dx += 5000)
              f += String(Math.round(o.desplazamientoDeLaOnda(cx + dx, cz + dz, h) / 100)).padStart(4);
            filas.push(f);
          }
          return { filas, campo: o.desplazamientoDeLaOnda(r.x, r.z, h) };
        },
        [cima.x, cima.z, h],
      );
      console.log(`  η a ${Math.round(h)} m, hm, de 40 km al oeste a 40 al este (filas de norte a sur); encima del campo, ${Math.round(mapa.campo)} m`);
      for (const f of mapa.filas) console.log(`   ${f}`);
    }
    const rumboDe = (dx, dz) => ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
    for (const n of l.nubes.slice(0, 12)) {
      const dx = n.x - cima.x;
      const dz = n.z - cima.z;
      console.log(
        `    a ${(Math.hypot(dx, dz) / 1000).toFixed(1)} km del Teide, al ${Math.round(rumboDe(dx, dz))}°, ` +
          `a ${Math.round(n.y)} m · ${(2 * n.largo / 1000).toFixed(1)} × ${(2 * n.ancho / 1000).toFixed(1)} km, ` +
          `${Math.round(2 * n.grosor)} m de grueso · la onda pasa ${Math.round(n.sobra)} m de lo que satura`,
      );
    }
    if (p === PANTALLAS[0] && !(l.dibujadas > 0)) {
      console.log("  ✗ con este parte no sale ninguna lenticular");
      fallos++;
    }

    // **Desde el suelo**, en la pista de Los Rodeos, mirando al Teide.
    const enPista = await page.evaluate(() => globalThis.__oga.estado().position);
    for (const vista of ["chase", "cockpit"]) {
      await page.evaluate(
        ([x, y, z, cx, cz, vista]) => {
          const o = globalThis.__oga;
          o.colocar(x, y, z, 0, Math.atan2(cx - x, -(cz - z)));
          o.ponerVista(vista);
        },
        [enPista.x, enPista.y, enPista.z, cima.x, cima.z, vista],
      );
      await page.waitForTimeout(3000);
      const ruta = `${FOTOS}/${p.nombre}-desde-el-suelo-${vista}.png`;
      await page.screenshot({ path: ruta });
      console.log(`  foto ${ruta}`);
    }

    /*
     * **Desde la avioneta a sotavento**: a quince kilómetros de la cima por
     * donde va el viento, a 3500 m, mirando al Teide.
     */
    const m = /\b(\d{3})(\d{2})KT\b/.exec(PARTE);
    const de = ((Number(m?.[1] ?? 230)) * Math.PI) / 180;
    const va = { x: -Math.sin(de), z: Math.cos(de) };
    await ponerEnMarcha(page);
    for (const [km, alto] of [
      [15, 3500],
      [30, 4200],
    ]) {
      await page.evaluate(
        ([x, y, z, cx, cz]) => {
          const o = globalThis.__oga;
          o.colocar(x, y, z, 50, Math.atan2(cx - x, -(cz - z)));
          o.pilotoAutomatico(true);
          o.ponerVentanillaAlt?.(y / 0.3048);
          o.ponerVista("cockpit");
        },
        [cima.x + va.x * km * 1000, alto, cima.z + va.z * km * 1000, cima.x, cima.z],
      );
      await gasQueSostiene(page);
      await page.waitForTimeout(4000);
      const ruta = `${FOTOS}/${p.nombre}-avioneta-a-${km}-km-a-sotavento.png`;
      await page.screenshot({ path: ruta });
      await page.evaluate(() => globalThis.__oga.ponerVista("chase"));
      await page.waitForTimeout(2500);
      const ruta2 = `${FOTOS}/${p.nombre}-avioneta-a-${km}-km-a-sotavento-desde-fuera.png`;
      await page.screenshot({ path: ruta2 });
      const ahora = await page.evaluate(() => globalThis.__oga.lenticulares());
      console.log(`  fotos ${ruta} y ${ruta2} · ${ahora.dibujadas} lenticulares puestas`);
      /*
       * **Lo que cuestan donde se ven**, con la cámara de fuera y el reloj a
       * ×1: la mediana del tiempo entre fotogramas y los triángulos, con
       * ellas y sin ellas, cinco segundos cada una.
       */
      if (km === 15) {
        const medir = (si) =>
          page.evaluate(async (si) => {
            const o = globalThis.__oga;
            o.verLasLenticulares(si);
            await new Promise((r) => setTimeout(r, 1000));
            const dt = [];
            let antes = performance.now();
            const fin = antes + 5000;
            while (performance.now() < fin) {
              await new Promise((r) => requestAnimationFrame(r));
              const t = performance.now();
              dt.push(t - antes);
              antes = t;
            }
            dt.sort((a, b) => a - b);
            const tri = o.pintor().info.render.triangles;
            return { mediana: dt[dt.length >> 1], p95: dt[Math.floor(dt.length * 0.95)], tri };
          }, si);
        const con = await medir(true);
        const sin = await medir(false);
        await page.evaluate(() => globalThis.__oga.verLasLenticulares(true));
        console.log(
          `  donde se ven: con ellas ${con.mediana.toFixed(1)} ms (p95 ${con.p95.toFixed(1)}), ${con.tri} triángulos; ` +
            `sin ellas ${sin.mediana.toFixed(1)} ms (p95 ${sin.p95.toFixed(1)}), ${sin.tri}`,
        );
      }
    }
    await page.close();
  }
} finally {
  await navegador?.close();
  await server.close();
}
for (const e of errores) console.log(`  ERROR: ${e}`);
if (errores.length) fallos++;
console.log(fallos ? `\n  ${fallos} fallos\n` : "\n  ✓ hecho\n");
process.exit(fallos ? 1 : 0);

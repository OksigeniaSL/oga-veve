/**
 * Las calles de nubes, miradas con la tarjeta de verdad: **los cúmulos en
 * filas a lo largo del viento**, desde la avioneta por debajo y por encima de
 * ellos, en la tablet y en el teléfono apaisado. Y lo que se mide en el juego:
 * cuánto se ordenan (`−zi/L` y el viento, ver `ordenEnCalles` en
 * `flight/termicas.ts`), si las nubes de verdad caen en las filas y si entre
 * fila y fila el aire baja.
 *
 * Uso:
 *     OGA_FOTOS=carpeta OGA_PUERTO=5693 node scripts/ver-calles.mjs
 *
 * Sin `OGA_METAR`, una tarde de verano en Asunción con viento norte de
 * veinticinco nudos y nubes dispersas; con `OGA_ESCENARIO` y `OGA_HORA`, otro
 * sitio y otra hora. Con un parte sin calles (sin viento, o la tarde muy
 * inestable) el banco lo dice y no las busca.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const FOTOS = process.env.OGA_FOTOS ?? "fotos-calles";
const METAR = process.env.OGA_METAR ?? "METAR SGAS 131600Z 36025KT 9999 SCT040 33/20 Q1006";
const ESCENARIO = process.env.OGA_ESCENARIO ?? "pettirossi";
const HORA = process.env.OGA_HORA ?? "16";
mkdirSync(FOTOS, { recursive: true });

/** La tablet apaisada y el teléfono apaisado del banco de carteles, con el dedo. */
const PANTALLAS = [
  { nombre: "tablet", ancho: 1280, alto: 800, todas: true },
  { nombre: "telefono", ancho: 915, alto: 412, todas: false },
];

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, strictPort: true },
});
let navegador;
let fallos = 0;
const errores = [];
try {
  await server.listen();
  const BASE = baseDe(server, PUERTO);
  navegador = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"],
  });
  for (const p of PANTALLAS) {
    const page = await navegador.newPage({
      viewport: { width: p.ancho, height: p.alto },
      hasTouch: true,
      isMobile: true,
      locale: "es-PY",
    });
    page.on("pageerror", (e) => errores.push(e.message.slice(0, 160)));
    await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
    await page.goto(
      `${BASE}/?escenario=${ESCENARIO}&hora=${HORA}&leccion=despegue&tramo=guyrami&avion=jaz-20` +
        `&metar=${encodeURIComponent(METAR)}`,
    );
    await page.waitForFunction(() => !!globalThis.__oga?.estado, null, { timeout: 180000 });
    await page.waitForTimeout(8000);
    // La tarjeta del tiempo, si sale sola: se sale igual. Ver `ver-ondas.mjs`.
    await page.evaluate(() => {
      const salgo = document.querySelector('[data-parte-accion="salir-igual"]');
      if (salgo && salgo.getClientRects().length > 0) salgo.click();
    });
    await page.waitForTimeout(1000);
    const tarjeta = await page.evaluate(() => {
      const gl = globalThis.__oga.pintor().getContext();
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "sin nombre";
    });
    console.log(`\n  ${p.nombre} ${p.ancho}×${p.alto} · ${ESCENARIO} a las ${HORA} · ${METAR}\n  tarjeta: ${tarjeta}`);
    if (/swiftshader/i.test(tarjeta)) {
      console.log("  ✗ esto es SwiftShader: las fotos no valen para juzgar");
      fallos++;
    }

    const dia = await page.evaluate(() => globalThis.__oga.termicas(15000));
    console.log(
      `  térmicas: ${dia.hay ? "sí" : "no"} · capa ${Math.round(dia.capa)} m · w* ${dia.wEstrella.toFixed(2)} m/s` +
        ` · −zi/L ${dia.menosZiSobreL === null ? "—" : dia.menosZiSobreL.toFixed(1)} · calles ${dia.calles.toFixed(2)}` +
        ` · base ${dia.base === null ? "—" : Math.round(dia.base) + " m"} · ${dia.lista.length} térmicas a menos de 15 km`,
    );
    if (!dia.hay || !dia.filas || !(dia.calles > 0)) {
      console.log("  sin calles con este parte: lo de siempre");
      await page.close();
      continue;
    }
    const { separacion, travesX, travesZ, filaEn } = dia.filas;
    // El viento va a lo largo de las filas: la dirección es la de través girada un cuarto.
    const ux = travesZ;
    const uz = -travesX;
    const fase = (x, z) => (2 * Math.PI * (x * travesX + z * travesZ - filaEn)) / separacion;
    const seno = (puntos) => puntos.reduce((s, [x, z]) => s + Math.cos(fase(x, z)), 0) / Math.max(1, puntos.length);
    const conNube = dia.lista.filter((t) => t.conNube && t.nube.vida > 0);
    console.log(
      `  filas cada ${Math.round(separacion)} m (${(separacion / dia.capa).toFixed(1)} veces la capa) hacia ` +
        `${Math.round(((Math.atan2(ux, -uz) * 180) / Math.PI + 360) % 360)}°` +
        ` · cos de través: térmicas ${seno(dia.lista.map((t) => [t.x, t.z])).toFixed(2)},` +
        ` nubes ${seno(conNube.map((t) => [t.nube.x, t.nube.z])).toFixed(2)} (${conNube.length})` +
        ` · sueltas darían 0, en filas enteras ½`,
    );
    if (!(seno(conNube.map((t) => [t.nube.x, t.nube.z])) > 0.25 * dia.calles)) {
      console.log("  ✗ las nubes no caen en las filas");
      fallos++;
    }

    /*
     * **Lo que sube el aire de través**, a un tercio de la capa: la media a lo
     * largo del viento en doce franjas de una separación, de fila a fila.
     */
    const p0 = await page.evaluate(() => globalThis.__oga.estado().position);
    const perfil = await page.evaluate(
      ([x0, z0, sep, tx, tz, fe, ux, uz, alto]) => {
        const o = globalThis.__oga;
        const b0 = x0 * tx + z0 * tz;
        const fila = b0 - ((((b0 - fe) % sep) + sep) % sep);
        const out = [];
        for (let k = 0; k < 12; k++) {
          let s = 0;
          let n = 0;
          for (let l = 0; l < 5; l++) {
            const b = fila + (sep * (k + l / 5)) / 12;
            for (let a = -20000; a <= 20000; a += 100) {
              s += o.subidaEn(x0 + tx * (b - b0) + ux * a, z0 + tz * (b - b0) + uz * a, alto);
              n++;
            }
          }
          out.push(s / n);
        }
        return out;
      },
      [p0.x, p0.z, separacion, travesX, travesZ, filaEn, ux, uz, dia.capa * 0.3],
    );
    console.log(`  a ${Math.round(dia.capa * 0.3)} m, de fila a fila: ${perfil.map((w) => w.toFixed(3)).join(" · ")} m/s`);
    const enMedio = (perfil[5] + perfil[6]) / 2;
    if (!(enMedio < 0)) {
      console.log("  ✗ a media calle no baja");
      fallos++;
    }

    /*
     * **Las fotos**: encima de una fila cerca del campo, cinco kilómetros a
     * barlovento, mirando a lo largo de la calle y de través: por debajo, a
     * cuatrocientos metros del suelo y con la mirada levantada, como se ven
     * las calles desde abajo, y por encima, a dos kilómetros y medio sobre la
     * base.
     */
    const b0 = p0.x * travesX + p0.z * travesZ;
    const aFila = -((((b0 - filaEn) % separacion) + separacion) % separacion);
    const sitio = { x: p0.x + travesX * aFila - ux * 5000, z: p0.z + travesZ * aFila - uz * 5000 };
    const tomas = [
      ["debajo", "a-lo-largo", null, 0],
      ["debajo", "de-traves", null, Math.PI / 2],
      ["encima", "a-lo-largo", 2500, 0],
      ["encima", "de-traves", 2500, Math.PI / 2],
    ];
    for (const [donde, como, sobreLaBase, giro] of tomas) {
      for (const vista of ["cockpit", "chase"]) {
        if (!p.todas && !(como === "a-lo-largo" && ((donde === "debajo" && vista === "chase") || (donde === "encima" && vista === "chase"))))
          continue;
        const y = await page.evaluate(
          ([x, z, y, ux, uz, giro, v]) => {
            const o = globalThis.__oga;
            const rumbo = Math.atan2(ux, -uz) + giro;
            y = y === null ? o.suelo(x, z) + 400 : Math.max(y, o.suelo(x, z) + 250);
            o.colocar(x, y, z, 45, rumbo);
            o.pilotoAutomatico(true);
            o.ponerVentanillaAlt?.(y / 0.3048);
            o.ponerVista(v);
            return y;
          },
          [sitio.x, sitio.z, sobreLaBase === null ? null : dia.base + sobreLaBase, ux, uz, giro, vista],
        );
        await page.waitForTimeout(2500);
        // Por debajo, la mirada levantada: las nubes de la calle quedan por encima del morro.
        if (donde === "debajo") {
          await page.evaluate(() => globalThis.__oga.arrastrarLaMirada(0, 160, false));
          await page.waitForTimeout(600);
        }
        const ruta = `${FOTOS}/${ESCENARIO}-${p.nombre}-${donde}-${como}-${vista}.png`;
        await page.screenshot({ path: ruta });
        if (donde === "debajo") await page.evaluate(() => globalThis.__oga.arrastrarLaMirada(0, 0, true));
        const ahora = await page.evaluate(() => globalThis.__oga.termicas(10));
        console.log(`  foto ${ruta} · a ${Math.round(y)} m · ${ahora.cumulosPuestos} cúmulos puestos`);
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

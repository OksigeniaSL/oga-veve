/**
 * **Ver el arco de agua** (#143): el avión en una calle de rodaje, con los
 * bomberos del campo a los lados y el agua cruzando por encima, desde fuera, de
 * lado, desde el asiento y desde la ventanilla del pasaje. Con la tarjeta de
 * verdad: escribe qué tarjeta dibujó, que una foto de SwiftShader no vale para
 * juzgar el agua.
 *
 * El sitio lo busca el juego, con `sitioEnLaRaya`, en la raya del puesto a
 * la pista leída al revés, que es la de volver; el avión se planta antes del
 * arco, rodando hacia él, y la sonda `arcoDeAgua` lo pone delante.
 *
 * Uso: `OGA_FOTOS=<carpeta> node scripts/ver-el-arco.mjs`, con `OGA_ESCENARIO`
 * (Tenerife Norte si no) y `OGA_AVION` (el JAZ 90 si no).
 */

import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const FOTOS = process.env.OGA_FOTOS ?? "fotos-arco";
const ESCENARIO = process.env.OGA_ESCENARIO ?? "tenerife-norte";
const AVION = process.env.OGA_AVION ?? "jaz-90";
const HORA = Number(process.env.OGA_HORA ?? 11);
mkdirSync(FOTOS, { recursive: true });

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, strictPort: true },
});
let navegador;
let fallos = 0;
try {
  await server.listen();
  const BASE = baseDe(server, PUERTO);
  navegador = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"],
  });
  const page = await navegador.newPage({ viewport: { width: 1280, height: 800 }, locale: "es-PY" });
  const errores = [];
  page.on("pageerror", (e) => errores.push(String(e)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(
    `${BASE}/?escenario=${ESCENARIO}&hora=${HORA}&leccion=despegue&tramo=taguato&avion=${AVION}&meteo=`,
  );
  await page.waitForFunction(() => !!globalThis.__oga?.estado, null, { timeout: 90000 });
  await page.waitForTimeout(14000);
  // La tarjeta del tiempo, si sale sola: se sale igual.
  await page.evaluate(() => document.querySelector('[data-parte-accion="salir-igual"]')?.click());
  const tarjeta = await page.evaluate(() => {
    const gl = globalThis.__oga.pintor().getContext();
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "sin nombre";
  });
  console.log(`  tarjeta: ${tarjeta}`);
  if (/swiftshader/i.test(tarjeta)) {
    console.log("  ✗ dibuja SwiftShader: las fotos no valen para juzgar el agua");
    fallos++;
  }
  /*
   * **Donde lo pondría una llegada**: la raya del puesto a la pista leída al
   * revés es la de volver de la pista al puesto, y en ella busca el sitio el
   * mismo `sitioEnLaRaya` del juego. Sin sitio, la mitad del tramo recto más
   * largo de la raya.
   */
  const sitio = await page.evaluate(() => {
    const o = globalThis.__oga;
    const s = o.estado();
    const sobre = s.position.y - o.suelo(s.position.x, s.position.z);
    const enLaRaya = o.arcoDeAgua("raya");
    o.arcoDeAgua(null);
    if (enLaRaya) return { ...enLaRaya, sobre, de: "la raya" };
    const ruta = o.ruta();
    if (ruta.length < 2) return null;
    let mejor = null;
    let i = 0;
    while (i < ruta.length - 1) {
      const r0 = Math.atan2(ruta[i + 1][0] - ruta[i][0], -(ruta[i + 1][1] - ruta[i][1]));
      let j = i + 1;
      while (j < ruta.length - 1) {
        const r = Math.atan2(ruta[j + 1][0] - ruta[j][0], -(ruta[j + 1][1] - ruta[j][1]));
        if (Math.abs(Math.atan2(Math.sin(r - r0), Math.cos(r - r0))) > 0.08) break;
        j++;
      }
      const largo = Math.hypot(ruta[j][0] - ruta[i][0], ruta[j][1] - ruta[i][1]);
      if (!mejor || largo > mejor.largo) mejor = { largo, de: ruta[i], a: ruta[j], rumbo: r0 };
      i = j;
    }
    return {
      x: (mejor.de[0] + mejor.a[0]) / 2,
      z: (mejor.de[1] + mejor.a[1]) / 2,
      rumbo: mejor.rumbo,
      sobre,
      de: "el tramo recto más largo",
    };
  });
  if (!sitio) throw new Error("sin raya del puesto a la pista");
  console.log(
    `  el arco, en ${sitio.de}: (${Math.round(sitio.x)}, ${Math.round(sitio.z)}), rumbo ${Math.round((sitio.rumbo * 180) / Math.PI)}`,
  );

  /** El avión `antes` metros antes del arco, rodando hacia él, y el arco en su sitio. */
  const foto = async (nombre, vista, antes) => {
    const puesta = await page.evaluate((v) => globalThis.__oga.ponerVista(v), vista);
    if (puesta !== vista) {
      console.log(`  ✗ ${nombre}: la vista ${vista} no se pudo poner (${puesta})`);
      fallos++;
      return;
    }
    const camiones = await page.evaluate(
      ({ s, antes }) => {
        const o = globalThis.__oga;
        const x = s.x - Math.sin(s.rumbo) * antes;
        const z = s.z + Math.cos(s.rumbo) * antes;
        o.colocar(x, o.suelo(x, z) + s.sobre, z, 0, s.rumbo);
        return o.arcoDeAgua(antes)?.camiones ?? 0;
      },
      { s: sitio, antes },
    );
    // Lo que tarda el agua en cruzar, y que la cámara se asiente.
    await page.waitForTimeout(5000);
    const ruta = `${FOTOS}/${nombre}.png`;
    await page.screenshot({ path: ruta });
    console.log(`  ✓ ${nombre}: ${vista}, el avión a ${antes} m del arco, ${camiones} camión(es) → ${ruta}`);
  };
  // Desde detrás, llegando y a punto de pasar; de lado y desde la ventanilla, debajo; desde
  // el asiento, a cien metros, que más cerca el agua cruza por encima del parabrisas.
  await foto("arco-llegando", "chase", 70);
  await foto("arco-fuera", "chase", 30);
  await foto("arco-de-lado", "izquierda", 0);
  await foto("arco-cabina", "cockpit", 100);
  await foto("arco-ventanilla", "pasaje-izquierda", 0);
  if (errores.length) {
    console.log(`  ✗ errores de la página:\n    ${errores.join("\n    ")}`);
    fallos++;
  }
} finally {
  await navegador?.close();
  await server.close();
}
process.exit(fallos ? 1 : 0);

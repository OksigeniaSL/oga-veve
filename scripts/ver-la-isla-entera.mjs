/**
 * **La isla entera, al atardecer y de noche**: que el mapa fino de casa y el
 * de cada vecino se dibujen donde el horizonte los deja sitio.
 *
 * El horizonte no se malla donde va un mapa fino —ver `huecosDelHorizonte` en
 * `world/terrain.ts`—, así que si ese mapa fino no sale, la isla sale con un
 * tajo de paredes verticales y el cielo debajo. Se vio dos veces: la cuenca
 * de La Laguna desde Los Rodeos (09-10) y el medio de La Palma (03-12).
 *
 * Mira desde los mismos sitios en los dos casos y, además de la foto, dice
 * de cada malla de suelo **cuántas veces se dibujó en el último cuadro** —con
 * un contador en su `onBeforeRender`: una malla que three descarta, apagada o
 * fuera del cono, sale con cero—, si cae en el cono y **si su programa
 * compila**: una malla con el programa roto se cuenta como dibujada y no pinta
 * nada, que es lo que pasaba (H151). Eso no depende de mirar la foto.
 *
 * Las dos veces era el orden de llegada: la foto del horizonte de casa después
 * de las teselas de ortofoto. Para verlo hace falta que estén las teselas
 * —`data/teselas`, fuera de git: en una copia de trabajo, un enlace a la del
 * árbol principal— y `OGA_TARDE`.
 *
 * Uso: `OGA_PUERTO=5693 OGA_FOTOS=fotos node scripts/ver-la-isla-entera.mjs`;
 * `OGA_MUNDOS=tenerife-sur` para mirar desde otro mundo de casa,
 * `OGA_TARDE=tenerife-norte-horizonte.jpg:20000` para que una descarga llegue
 * tarde, `OGA_SIN=tenerife-norte.bin` para que no llegue, y `OGA_SUFIJO=-x`
 * añade eso al nombre de cada foto. Con la tarjeta de verdad por omisión;
 * `OGA_GPU=0` para dibujar por programa.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const FOTOS = process.env.OGA_FOTOS ?? "fotos-isla-entera";
const SUFIJO = process.env.OGA_SUFIJO ?? "";
mkdirSync(FOTOS, { recursive: true });

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Los sitios, en grados de verdad: como en las capturas. Desde el mar al
 * sureste de Los Rodeos, mirando a la cuenca de La Laguna (218 y 219);
 * encima de La Laguna (220); y desde el mar al este de La Palma, bajo,
 * mirando a la isla (la de Enrique), de cerca y de lejos.
 */
const RODEOS = { lat: 28.482752, lon: -16.341707 };
const LA_PALMA = { lat: 28.626499, lon: -17.7556 };
const SITIOS = [
  { nombre: "rodeos-desde-el-mar", a: RODEOS, metros: 16000, rumbo: 125, alto: 1500 },
  { nombre: "rodeos-sobre-la-laguna", a: RODEOS, metros: 5000, rumbo: 125, alto: 950 },
  { nombre: "la-palma-desde-el-este", a: LA_PALMA, metros: 14000, rumbo: 95, alto: 250 },
  { nombre: "la-palma-de-lejos", a: LA_PALMA, metros: 46000, rumbo: 95, alto: 150 },
];

/**
 * Los mundos desde los que se mira: Los Rodeos de casa; Tenerife Sur, con
 * Los Rodeos de vecino, que es como se voló el 09-10 (de Tenerife Sur a
 * Tenerife Norte y vuelta); y La Palma de casa. `OGA_MUNDOS` para otros.
 */
const MUNDOS = (process.env.OGA_MUNDOS ?? "tenerife-norte,tenerife-sur,la-palma").split(",");

const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false }, logLevel: "warn" });
await server.listen();
const BASE = baseDe(server, PUERTO);
/*
 * Con Chrome, o con el navegador que se diga: `OGA_NAVEGADOR=/opt/brave.com/brave/brave`.
 * Brave, siempre con su caché aparte: `XDG_CACHE_HOME` se le pasa tal cual.
 */
const navegador = await chromium.launch({
  executablePath: process.env.OGA_NAVEGADOR ?? "/usr/bin/google-chrome",
  env: { ...process.env },
  args:
    process.env.OGA_GPU === "0"
      ? ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"]
      : ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"],
});

let codigo = 1;
try {
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 720 }, locale: "es-PY" });
  const page = await contexto.newPage();
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 200)));
  page.on("console", (m) => {
    if (m.type() === "error" || /shader|program/i.test(m.text())) errores.push(`consola: ${m.text().slice(0, 300)}`);
  });
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  /*
   * **Y lo que no llega, si se pide**: `OGA_SIN=tenerife-norte.bin` contesta
   * a esa descarga con un 504, como un servidor que no llega a tiempo. Solo
   * a la del dato: en desarrollo el mismo nombre con `?url` es el módulo que
   * dice dónde está, y sin él no arranca nada. Varios, separados por comas.
   */
  for (const sin of (process.env.OGA_SIN ?? "").split(",").filter(Boolean)) {
    await page.route(
      (url) => url.pathname.endsWith(`/${sin}`) && url.search === "",
      (r) => r.fulfill({ status: 504, body: "" }),
    );
    console.log(`  sin ${sin}`);
  }
  /*
   * **Y lo que llega tarde, si se pide**: `OGA_TARDE=tenerife-norte-horizonte.jpg:15000`
   * sirve ese fichero con ese retraso, en milisegundos: el orden en que llegan
   * las cosas después de arrancar depende de la conexión, y no siempre es el
   * del banco, que lo tiene todo en el disco.
   */
  for (const tarde of (process.env.OGA_TARDE ?? "").split(",").filter(Boolean)) {
    const [nombre, ms] = tarde.split(":");
    await page.route(
      (url) => url.pathname.endsWith(`/${nombre}`) && url.search === "",
      async (r) => {
        await pausa(Number(ms) || 15_000);
        await r.continue().catch(() => {});
      },
    );
    console.log(`  ${nombre}, ${Number(ms) || 15_000} ms tarde`);
  }
  for (const mundo of MUNDOS) {
  console.log(`\n── ${mundo} ──`);
  await page.goto(`${BASE}/?escenario=${mundo}&tramo=guyrami&hora=12&meteo=&viento=000/0`);
  await page.waitForFunction(() => globalThis.__oga?.estado?.() != null, null, { timeout: 120_000 });
  const tarjeta = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "¿?";
  });
  console.log(`  tarjeta: ${tarjeta}`);
  // Que llegue lo que se baja después de arrancar: fotos, anillos, teselas.
  await pausa(12_000);

  /**
   * Pone el avión a `metros` de `a` hacia `rumbo`, a `alto` m sobre el agua
   * —o 150 sobre el suelo, si es más—, mirando a `a`, y lo tiene ahí `ms`.
   * Las cuentas, como `dondeCae`, desde el origen del mundo de casa.
   */
  const ponerEn = async (s, ms) => {
    const fin = Date.now() + ms;
    do {
      await page.evaluate((s) => {
        const o = globalThis.__oga;
        const casa = o.escenario().aerodrome.origin;
        const R = 6371000;
        const rad = Math.PI / 180;
        const k = Math.cos(((casa.lat + s.a.lat) / 2) * rad);
        const hacia = { x: R * (s.a.lon - casa.lon) * rad * k, z: -R * (s.a.lat - casa.lat) * rad };
        const p = {
          x: hacia.x + s.metros * Math.sin(s.rumbo * rad),
          z: hacia.z - s.metros * Math.cos(s.rumbo * rad),
        };
        const rumbo = Math.atan2(hacia.x - p.x, -(hacia.z - p.z));
        o.colocar(p.x, Math.max(s.alto, o.sueloDeVuelo(p.x, p.z) + 150), p.z, 70, rumbo);
      }, s);
      await pausa(150);
    } while (Date.now() < fin);
  };

  /**
   * Las mallas de suelo de la escena, y cuántas veces se dibujó cada una en
   * el último cuadro. Se reconoce de qué isla es por el centro de su caja.
   */
  const contarLoDibujado = () =>
    page.evaluate(
      async () => {
        const THREE = await import("/node_modules/three/build/three.module.js");
        return await new Promise((listo) => {
          const o = globalThis.__oga;
          const escena = o.escena();
          const NOMBRES = ["terreno", "horizonte", "horizonte-medio", "agua"];
          const mallas = [];
          escena.traverse((m) => {
            if (m.isMesh && NOMBRES.includes(m.name)) mallas.push(m);
          });
          const cuenta = new Map(mallas.map((m) => [m, 0]));
          const antes = new Map();
          for (const m of mallas) {
            antes.set(m, m.onBeforeRender);
            const previo = m.onBeforeRender;
            m.onBeforeRender = function (...a) {
              cuenta.set(m, (cuenta.get(m) ?? 0) + 1);
              return previo.apply(this, a);
            };
          }
          requestAnimationFrame(() => {
            for (const m of mallas) cuenta.set(m, 0);
            requestAnimationFrame(() => {
              const camara = o.camaraViva();
              const pintor = o.pintor();
              camara.updateMatrixWorld();
              const cono = new THREE.Frustum().setFromProjectionMatrix(
                new THREE.Matrix4().multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse),
              );
              const salida = mallas.map((m) => {
                const programa = pintor.properties.get(m.material)?.currentProgram;
                m.onBeforeRender = antes.get(m);
                let encendida = true;
                for (let p = m; p; p = p.parent) if (!p.visible) encendida = false;
                const g = m.geometry;
                g.computeBoundingBox?.();
                const c = g.boundingBox ? g.boundingBox.getCenter(new camara.position.constructor()).applyMatrix4(m.matrixWorld) : null;
                const caja = g.boundingSphere;
                return {
                  nombre: m.name,
                  centro: c ? [Math.round(c.x / 1000), Math.round(c.z / 1000)] : null,
                  encendida,
                  enLaEscena: (() => {
                    let p = m;
                    while (p.parent) p = p.parent;
                    return p === escena;
                  })(),
                  triangulos: Math.round((g.index ? g.index.count : g.attributes.position.count) / 3),
                  dibujada: cuenta.get(m),
                  radio: caja ? Math.round(caja.radius) : null,
                  material: m.material?.type,
                  enElCono: (() => {
                    const e = m.geometry.boundingSphere;
                    if (!e) return null;
                    const esfera = e.clone().applyMatrix4(m.matrixWorld);
                    return Number.isFinite(esfera.radius) ? cono.intersectsSphere(esfera) : "esfera NaN";
                  })(),
                  programa: programa ? (programa.diagnostics ? (programa.diagnostics.runnable ? "ok" : "NO ENLAZA") : "ok") : "sin programa",
                  // La primera línea: sin llave propia, three usa el texto del `onBeforeCompile`.
                  llave: (m.material?.customProgramCacheKey?.() ?? "").split("\n")[0].slice(0, 60),
                  opacidad: m.material?.opacity,
                  transparente: m.material?.transparent,
                };
              });
              const c = o.coste();
              listo({ mallas: salida, llamadas: c.llamadas, triangulos: c.triangulos });
            });
          });
        });
      },
    );

  /** La primera hora de la tarde con el sol a `grados` o más abajo. */
  const horaConElSolA = (grados) =>
    page.evaluate((g) => {
      const o = globalThis.__oga;
      for (let h = 17; h <= 23; h += 0.05) {
        o.ponerHora(h);
        if (o.solEnPantalla().altura <= g) return h;
      }
      return 23;
    }, grados);

  const atardecer = await horaConElSolA(-2);
  for (const [momento, hora] of [
    ["atardecer", atardecer],
    ["noche", 22.5],
  ]) {
    await page.evaluate((h) => globalThis.__oga.ponerHora(h), hora);
    console.log(`\n${momento}, a las ${hora.toFixed(2)}`);
    for (const s of SITIOS) {
      await ponerEn(s, 5000);
      const nombre = `${mundo}-${s.nombre}-${momento}${SUFIJO}`;
      await page.screenshot({ path: `${FOTOS}/${nombre}.png` });
      const d = await contarLoDibujado();
      console.log(`  ${nombre}: ${d.triangulos} triángulos, ${d.llamadas} llamadas`);
      for (const m of d.mallas)
        console.log(
          `    ${m.nombre.padEnd(16)} centro ${JSON.stringify(m.centro)} km  ` +
            `${m.encendida ? "encendida" : "APAGADA"}${m.enLaEscena ? "" : " FUERA DE LA ESCENA"}  ` +
            `dibujada ${m.dibujada}  ${m.triangulos} triángulos  ${m.material} op ${m.opacidad}${m.transparente ? " transp" : ""}  ` +
            `cono ${m.enElCono}  programa ${m.programa}  llave «${m.llave}»`,
        );
    }
  }

  }
  console.log(errores.length ? `\n  errores: ${errores.join(" | ")}` : "\n  sin errores en la página");
  codigo = errores.length ? 1 : 0;
} finally {
  await navegador.close();
  await server.close();
}
process.exit(codigo);

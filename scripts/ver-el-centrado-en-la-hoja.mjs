/**
 * **El centrado del Seneca II en la hoja de carga, mirado** (H235, #91).
 *
 * Desde Taguató la hoja enseña dónde va cada uno en el avión con hoja de
 * centrado en su manual. El Seneca II entra con la de su POH: cinco asientos
 * de pasaje, la bodega del morro y la de atrás, una hélice en cada ala y el
 * centro en centímetros, sin % MAC, porque su manual no da la cuerda media.
 * Esto abre la hoja del JAZ 40 en la tableta y en el teléfono tumbado, saca la
 * foto con la gente de su ficha y otra con dos pasados atrás, que con quien
 * pilota y uno delante deja la cola pesada, y comprueba que se ve entera, que
 * el punto sale de la zona y que el arreglo de un toque lo devuelve.
 *
 * Uso: `OGA_PUERTO=5695 OGA_GPU=1 node scripts/ver-el-centrado-en-la-hoja.mjs carpeta`.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const FOTOS = process.argv[2];
if (!FOTOS) {
  console.error("  uso: node scripts/ver-el-centrado-en-la-hoja.mjs carpeta");
  process.exit(2);
}
mkdirSync(FOTOS, { recursive: true });
const CON_GPU = process.env.OGA_GPU === "1";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5351);
const AVION = process.env.OGA_AVION ?? "jaz-40";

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
const comprobar = (nombre, ok, detalle = "") => {
  console.log(`  ${ok ? "✓" : "✗"} ${nombre}${detalle ? ` — ${detalle}` : ""}`);
  if (!ok) fallos.push(nombre);
};

/** Lo que se ve del centrado: la planta, sus piezas y el punto. */
const mirar = (page) =>
  page.evaluate(() => {
    const p = document.querySelector(".hoja__planta");
    if (!p) return null;
    const r = p.getBoundingClientRect();
    const cifras = document.querySelector(".hoja__centrado .hoja__cifras")?.textContent ?? "";
    return {
      dentro: r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.top >= -0.5,
      ancho: Math.round(r.width),
      gondolas: p.querySelectorAll(".hoja__gondola").length,
      helices: p.querySelectorAll(".hoja__helice").length,
      asientos: p.querySelectorAll("[data-hoja-asiento]").length,
      ocupados: p.querySelectorAll('[data-hoja-asiento][aria-pressed="true"]').length,
      fuera: p.classList.contains("hoja__planta--fuera"),
      arreglo: !!document.querySelector(".hoja__centrado [data-hoja-pasar], .hoja [data-hoja-pasar]"),
      cifras: cifras.replace(/\s+/g, " ").trim(),
      simbolo: Number(/left: ([\d.]+)%/.exec(document.querySelector(".hoja__cg")?.getAttribute("style") ?? "")?.[1]),
    };
  });

try {
  for (const [ancho, alto] of [[1000, 620], [800, 360]]) {
    const page = await navegador.newPage({
      viewport: { width: ancho, height: alto },
      hasTouch: true,
      isMobile: true,
      locale: "es-PY",
    });
    const tam = `${ancho}×${alto}`;
    try {
      await page.addInitScript(() => {
        localStorage.setItem("oga-veve:teclas-vistas", "1");
        if (localStorage.getItem("oga-veve:guardado") === null)
          localStorage.setItem("oga-veve:cuaderno", JSON.stringify({ despegues: 1, segundos: 600 }));
      });
      await page.goto(`${BASE}/`);
      await page.waitForSelector(".piloto__boton", { timeout: 90000 });
      await page.click(".piloto__boton");
      await page.waitForSelector(".ficha--sitio", { timeout: 90000 });
      const alInicio = async () => {
        if (await page.$('.paso--volver[data-pantalla="inicio"]'))
          await page.click('.paso--volver[data-pantalla="inicio"]');
      };
      await page.click('[data-pantalla="donde"]');
      await page.click('[data-sitio="tenerife-norte"]');
      await alInicio();
      await page.click('[data-pantalla="conque"]');
      await page.click(`[data-avion="${AVION}"]`);
      await alInicio();
      await page.click('[data-pantalla="quien"]');
      await page.click('[data-tramo="taguato"]');
      await alInicio();
      await page.click('[data-pantalla="carga"]');
      await page.waitForSelector(".hoja__planta", { timeout: 10000 });
      await page.waitForTimeout(800);

      const antes = await mirar(page);
      comprobar(`${tam}: la planta del ${AVION} está y se ve entera`, !!antes && antes.dentro, antes ? `${antes.ancho} px` : "no hay planta");
      comprobar(
        `${tam}: una hélice en cada ala, cinco asientos de pasaje y tres ocupados`,
        !!antes && antes.gondolas === 2 && antes.helices === 2 && antes.asientos === 5 && antes.ocupados === 3,
        antes ? `${antes.gondolas} góndolas, ${antes.helices} hélices, ${antes.ocupados}/${antes.asientos}` : "",
      );
      comprobar(`${tam}: con la gente de su ficha cae dentro`, !!antes && !antes.fuera, antes?.cifras ?? "");
      comprobar(`${tam}: el centro en centímetros y sin % MAC`, !!antes && /cm/.test(antes.cifras) && !/MAC/.test(antes.cifras), antes?.cifras ?? "");
      await page.screenshot({ path: `${FOTOS}/centrado-${AVION}-${ancho}x${alto}-su-ficha.png` });

      // Dos de la fila del medio, a la de atrás: con quien pilota y uno delante, la cola pesada.
      await page.click('[data-hoja-asiento="2,0"]');
      await page.waitForTimeout(300);
      await page.click('[data-hoja-asiento="2,1"]');
      await page.waitForTimeout(900);
      const atras = await mirar(page);
      comprobar(
        `${tam}: con dos atrás el punto se va hacia la cola y sale de la zona, con su arreglo`,
        !!atras && !!antes && atras.simbolo > antes.simbolo && atras.fuera && atras.arreglo,
        atras ? `${antes?.simbolo} → ${atras.simbolo} %, ${atras.cifras}` : "",
      );
      await page.screenshot({ path: `${FOTOS}/centrado-${AVION}-${ancho}x${alto}-dos-atras.png` });

      // El arreglo de un toque pasa a uno adelante.
      await page.click("[data-hoja-pasar]");
      await page.waitForTimeout(900);
      const arreglado = await mirar(page);
      comprobar(`${tam}: un toque del arreglo lo devuelve a la zona`, !!arreglado && !arreglado.fuera, arreglado?.cifras ?? "");
      await page.screenshot({ path: `${FOTOS}/centrado-${AVION}-${ancho}x${alto}-arreglado.png` });
    } catch (e) {
      comprobar(`${tam}: la hoja sale`, false, String(e).slice(0, 200));
    } finally {
      await page.close();
    }
  }
} finally {
  await navegador.close();
  await server.close();
}
console.log(fallos.length ? `\n  ${fallos.length} fallos` : "\n  todo bien");
process.exit(fallos.length ? 1 : 0);

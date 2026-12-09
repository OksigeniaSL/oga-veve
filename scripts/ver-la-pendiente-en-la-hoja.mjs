/**
 * **La pendiente de la pista en la hoja de carga, mirada** (H171, #91).
 *
 * En Taguató Ruvichá la hoja da las cuentas completas: lo que añaden a la
 * barra la altura del campo, el calor, el viento y la pendiente de la pista en
 * uso. Esto abre la hoja del JAZ 90 en Los Rodeos con el viento de cada lado,
 * para que salga por la 12, que baja, y por la 30, que sube, y saca una foto
 * de cada una en la tableta y en el teléfono tumbado. Comprueba que la fila
 * está, que dice la cabecera que toca y que la pendiente cambia de signo.
 *
 * Uso: `OGA_PUERTO=5693 OGA_GPU=1 node scripts/ver-la-pendiente-en-la-hoja.mjs carpeta`.
 *
 * Con `OGA_AVION=jaz-120`, la del 747, donde manda la parada desde la V1: desde
 * la H229 lleva la pendiente, y la fila la dice con lo que añade.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const FOTOS = process.argv[2];
if (!FOTOS) {
  console.error("  uso: node scripts/ver-la-pendiente-en-la-hoja.mjs carpeta");
  process.exit(2);
}
mkdirSync(FOTOS, { recursive: true });
const CON_GPU = process.env.OGA_GPU === "1";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5351);
const AVION = process.env.OGA_AVION ?? "jaz-90";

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

const CABECERAS = [
  ["12", "GCXO 061200Z 12012KT 9999 FEW030 24/14 Q1016", "-"],
  ["30", "GCXO 061200Z 30012KT 9999 FEW030 24/14 Q1016", "+"],
];

try {
  for (const [ancho, alto] of [[1000, 620], [800, 360]]) {
    for (const [cabecera, metar, signo] of CABECERAS) {
      const page = await navegador.newPage({
        viewport: { width: ancho, height: alto },
        hasTouch: true,
        isMobile: true,
        locale: "es-PY",
      });
      try {
        await page.addInitScript(() => {
          localStorage.setItem("oga-veve:teclas-vistas", "1");
          if (localStorage.getItem("oga-veve:guardado") === null)
            localStorage.setItem("oga-veve:cuaderno", JSON.stringify({ despegues: 1, segundos: 600 }));
        });
        await page.goto(`${BASE}/?metar=${encodeURIComponent(metar)}`);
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
        await page.click('[data-tramo="taguato-ruvicha"]');
        await alInicio();
        await page.click('[data-pantalla="carga"]');
        await page.waitForSelector(".hoja__vista", { timeout: 10000 });
        await page.waitForTimeout(800);
        const fila = await page.evaluate(() => {
          const d = document.querySelector(".hoja__dia");
          if (!d) return null;
          const r = d.getBoundingClientRect();
          const sello = document.querySelector(".hoja__veredicto")?.getBoundingClientRect();
          return {
            texto: d.textContent.replace(/\s+/g, " ").trim(),
            rwy: document.querySelector(".hoja__pista .hoja__cifras")?.textContent ?? "",
            dentro: r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5,
            alto: Math.round(r.height),
            sello: sello ? Math.round(sello.bottom) : null,
            hangar: (() => {
              const h = document.querySelector(".hangar");
              return h ? h.scrollHeight - h.clientHeight : 0;
            })(),
          };
        });
        const tam = `${ancho}×${alto}, por la ${cabecera}`;
        comprobar(
          `${tam}: la fila de las cuentas está, con su cabecera y el signo de la pendiente`,
          !!fila && fila.rwy.includes(`RWY ${cabecera}`) && new RegExp(`SLOPE ${signo === "+" ? "\\+" : "[-−]"}`).test(fila.texto),
          fila ? fila.texto : "no hay fila",
        );
        comprobar(`${tam}: la fila se ve entera`, !!fila && fila.dentro, fila ? `${fila.alto} px de alto` : "");
        /*
         * Y el sello del veredicto sigue en pantalla sin rodar: es lo que se
         * entiende sin leer. Se compara con la misma hoja en Taguató, que no
         * lleva la fila.
         */
        comprobar(
          `${tam}: el sello del veredicto sigue en pantalla`,
          !!fila && fila.sello !== null && fila.sello <= alto,
          fila ? `abajo en ${fila.sello} de ${alto}; el hangar rueda ${fila.hangar} px` : "",
        );
        await page.screenshot({ path: `${FOTOS}/hoja-${AVION}-${ancho}x${alto}-por-la-${cabecera}.png` });
      } catch (e) {
        comprobar(`${ancho}×${alto} por la ${cabecera}: la hoja sale`, false, String(e).slice(0, 200));
      } finally {
        await page.close();
      }
    }
  }
} finally {
  await navegador.close();
  await server.close();
}
console.log(fallos.length ? `\n  ${fallos.length} fallos` : "\n  todo bien");
process.exit(fallos.length ? 1 : 0);

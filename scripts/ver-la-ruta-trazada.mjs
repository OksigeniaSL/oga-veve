/**
 * **La ruta trazada con el dedo en la carta del país** (#72), fotografiada en
 * tablet y en teléfono tumbado, con la tarjeta de verdad.
 *
 * Entra en el hangar, elige el sitio y el piloto del peldaño, abre «¿A dónde
 * vas?» y arrastra con el dedo —toques de verdad, por el protocolo del
 * navegador— de un aeródromo a otro. Dice qué cifras salieron, si se abrió una
 * ficha (no debe: un arrastre no es un toque), y lo comprueba también con el
 * ratón, con un toque que sí abre la ficha y con la goma, que borra.
 *
 *   node scripts/ver-la-ruta-trazada.mjs <carpeta>
 *
 * El puerto, `OGA_PUERTO`.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const SALIDA = process.argv[2] ?? "capturas-ruta-trazada";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const PANTALLAS = [
  { nombre: "tablet", viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, isMobile: false, hasTouch: true },
  { nombre: "telefono", viewport: { width: 915, height: 412 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true },
];
/** De dónde a dónde se traza, por sitio, y en qué peldaños. */
const SOLO = process.env.OGA_SOLO ?? "";
const TODOS = [
  { sitio: "tenerife-norte", de: "tenerife-norte", a: "la-palma", tramos: ["taguato", "guyrami", "taguato-ruvicha"] },
  { sitio: "pettirossi", de: "pettirossi", a: "encarnacion", tramos: ["taguato", "tuka"] },
];
const TRAZOS = SOLO ? TODOS.filter((x) => x.sitio === SOLO) : TODOS;

mkdirSync(SALIDA, { recursive: true });

/** El centro de un aeródromo de la carta, en la página. */
const centro = (page, id) =>
  page.$eval(`.pais__campo[data-ficha="${id}"]`, (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });

/** Un arrastre con el dedo, en pasos, como lo hace una mano. */
async function arrastrarConElDedo(cdp, desde, hasta, pasos = 14) {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: desde.x, y: desde.y }] });
  for (let i = 1; i <= pasos; i++) {
    const f = i / pasos;
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: desde.x + (hasta.x - desde.x) * f, y: desde.y + (hasta.y - desde.y) * f }],
    });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

/** Lo que hay en la carta: la línea, sus cifras, sus rayitas, la goma y la ficha abierta. */
const loQueHay = (page) =>
  page.evaluate(() => {
    const pais = document.querySelector(".pais");
    const cifras = document.querySelector(".pais__cifra-traza");
    const ficha = [...document.querySelectorAll(".ficha-carta")].find((f) => !f.hidden);
    const goma = document.querySelector(".pais__goma");
    const g = goma?.getBoundingClientRect();
    return {
      traza: pais?.dataset.traza ?? null,
      linea: !!document.querySelector(".pais__traza"),
      rayitas: (document.querySelector(".pais__traza path")?.getAttribute("d")?.match(/M/g) ?? []).length,
      cifras: cifras ? cifras.textContent.trim().replace(/\s+/g, " ") : null,
      goma: g ? `${Math.round(g.width)}×${Math.round(g.height)}` : null,
      ficha: ficha?.getAttribute("data-ficha-de") ?? null,
      rodada: Math.round(document.scrollingElement?.scrollTop ?? 0),
    };
  });

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, watch: null },
  logLevel: "error",
});
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
let fallos = 0;
const mal = (texto) => {
  fallos++;
  console.log(`    MAL: ${texto}`);
};
try {
  for (const pantalla of PANTALLAS) {
    const contexto = await navegador.newContext({
      viewport: pantalla.viewport,
      deviceScaleFactor: pantalla.deviceScaleFactor,
      isMobile: pantalla.isMobile,
      hasTouch: pantalla.hasTouch,
      locale: "es-PY",
    });
    const page = await contexto.newPage();
    page.on("pageerror", (e) => mal(`error en la página: ${e.message}`));
    await page.addInitScript(() => {
      localStorage.setItem("oga-veve:teclas-vistas", "1");
      if (localStorage.getItem("oga-veve:guardado") === null)
        localStorage.setItem("oga-veve:cuaderno", JSON.stringify({ despegues: 1, segundos: 600 }));
      // Lo que dice la instructora, para contarlo.
      window.__dichas = [];
    });
    await page.goto(`${BASE}/`);
    await page.waitForSelector(".piloto__boton", { timeout: 90000 });
    await page.click(".piloto__boton");
    await page.waitForSelector(".ficha--sitio", { timeout: 90000 });
    const tarjeta = await page.evaluate(() => {
      const g = document.createElement("canvas").getContext("webgl");
      const i = g?.getExtension("WEBGL_debug_renderer_info");
      return i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : "sin WebGL";
    });
    console.log(`${pantalla.nombre}: ${tarjeta}`);
    // Lo que pide decir el hangar, sin tocar el juego: se envuelve el método de la voz.
    await page.evaluate(() => {
      const voz = globalThis.__ogaVozDelHangar;
      if (!voz) return;
      const decir = voz.decir.bind(voz);
      voz.decir = (clave, texto) => {
        window.__dichas.push(clave);
        decir(clave, texto);
      };
    });
    const cdp = await contexto.newCDPSession(page);
    for (const { sitio, de, a, tramos } of TRAZOS) {
      for (const tramo of tramos) {
        await page.click('[data-pantalla="donde"]');
        await page.click(`[data-sitio="${sitio}"]`);
        await page.click('[data-pantalla="quien"]');
        await page.click(`[data-tramo="${tramo}"]`);
        await page.click('[data-pantalla="adonde"]');
        await page.waitForSelector(".pais__relieve");
        await page.waitForFunction(() => {
          const img = document.querySelector(".pais__relieve");
          return img && img.complete && img.naturalWidth > 0;
        });
        await page.evaluate(() => document.fonts.ready);
        const carta = await page.$(".pais");
        await carta.scrollIntoViewIfNeeded();
        const nombre = `${SALIDA}/${sitio}-${tramo}-${pantalla.nombre}`;
        const antes = (await page.evaluate(() => window.__dichas.length));

        // 1. Con el dedo, de un campo al otro. Con papel de sobra, la ficha del elegido ya está abierta sola.
        const rodadaAntes = await page.evaluate(() => Math.round(document.scrollingElement?.scrollTop ?? 0));
        const fichaAntes = (await loQueHay(page)).ficha;
        await arrastrarConElDedo(cdp, await centro(page, de), await centro(page, a));
        await page.waitForTimeout(250);
        await carta.screenshot({ path: `${nombre}-dedo.png` });
        const conDedo = await loQueHay(page);
        const dichas = await page.evaluate((n) => window.__dichas.slice(n), antes);
        console.log(`  ${nombre}-dedo.png: ${JSON.stringify(conDedo)} voz=${JSON.stringify(dichas)}`);
        if (conDedo.traza !== `${de}>${a}`) mal(`con el dedo no quedó la línea de ${de} a ${a}`);
        if (conDedo.ficha !== fichaAntes) mal(`el arrastre abrió la ficha de ${conDedo.ficha}`);
        if (conDedo.rodada !== rodadaAntes) mal(`el arrastre rodó la página ${rodadaAntes} → ${conDedo.rodada}`);
        const conCifras = tramo === "taguato" || tramo === "taguato-ruvicha";
        if (conCifras !== !!conDedo.cifras) mal(`cifras ${conDedo.cifras} en ${tramo}`);
        if (conDedo.cifras && !/^\d{3}° \d+ NM$/.test(conDedo.cifras)) mal(`cifras mal escritas: ${conDedo.cifras}`);
        if (conDedo.rayitas < 1) mal("sin rayitas");

        // 2. La goma borra.
        const goma = await page.$(".pais__goma");
        if (goma) {
          const g = await goma.boundingBox();
          // Lo que hay de verdad bajo el centro de la goma: si no es ella, el toque no le llega.
          const debajo = await page.evaluate(
            ({ x, y }) => {
              const el = document.elementFromPoint(x, y);
              return el ? `${el.tagName.toLowerCase()}.${String(el.getAttribute("class") ?? "").replace(/ /g, ".")}` : "nada";
            },
            { x: g.x + g.width / 2, y: g.y + g.height / 2 },
          );
          await page.evaluate(() => {
            window.__sucesos = [];
            for (const tipo of ["pointerdown", "pointerup", "pointercancel", "click"])
              document.addEventListener(tipo, (e) => window.__sucesos.push(`${tipo}:${e.pointerType ?? ""}:${e.target?.closest?.("button")?.className ?? e.target?.tagName}`), true);
          });
          await page.touchscreen.tap(g.x + g.width / 2, g.y + g.height / 2);
          await page.waitForTimeout(150);
          const borrada = await loQueHay(page);
          const sucesos = await page.evaluate(() => window.__sucesos.join(" | "));
          if (borrada.linea || borrada.traza) mal(`la goma no borró la línea (bajo su centro: ${debajo}; sucesos: ${sucesos})`);
          if (borrada.ficha !== fichaAntes) mal(`la goma abrió la ficha de ${borrada.ficha}`);
        } else mal("sin goma");

        // 3. Un toque en el campo sigue abriendo su ficha, y no traza.
        const c = await centro(page, a);
        await page.touchscreen.tap(c.x, c.y);
        await page.waitForTimeout(150);
        const tocado = await loQueHay(page);
        if (tocado.linea) mal("un toque trazó una línea");
        if (tocado.ficha !== a) mal(`el toque no abrió la ficha de ${a} (${tocado.ficha})`);
        const cerrar = await page.$(".ficha-carta:not([hidden]) .ficha-carta__cerrar");
        if (cerrar) await cerrar.click();

        // 4. Con el ratón, al revés.
        if (tramo === "taguato") {
          const b = await centro(page, a);
          const d = await centro(page, de);
          await page.mouse.move(b.x, b.y);
          await page.mouse.down();
          for (let i = 1; i <= 12; i++) await page.mouse.move(b.x + ((d.x - b.x) * i) / 12, b.y + ((d.y - b.y) * i) / 12);
          await page.mouse.up();
          await page.waitForTimeout(200);
          await carta.screenshot({ path: `${nombre}-raton.png` });
          const conRaton = await loQueHay(page);
          console.log(`  ${nombre}-raton.png: ${JSON.stringify(conRaton)}`);
          if (conRaton.traza !== `${a}>${de}`) mal(`con el ratón no quedó la línea de ${a} a ${de}`);
          if (conRaton.ficha && conRaton.ficha !== fichaAntes) mal(`el ratón abrió la ficha de ${conRaton.ficha}`);
        }
        await page.screenshot({ path: `${nombre}-pantalla.png` });
        await page.click('[data-pantalla="inicio"]');
      }
    }
    await contexto.close();
  }
} finally {
  await navegador.close();
  await server.close();
}
console.log(fallos ? `\n${fallos} fallos` : "\nsin fallos");
process.exit(fallos ? 1 : 0);

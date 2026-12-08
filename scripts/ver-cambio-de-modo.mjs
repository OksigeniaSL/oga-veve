/**
 * **El cambio de modo que se lee, en el navegador** (H207, issue #95).
 *
 * En el JAZ 90 en el aire, con el automático puesto, se baja la ventanilla
 * ALT —el vertical pasa a FLCH, los gases al ralentí y la velocidad al
 * morro— y luego se sube por encima —la vuelta: sube aunque se viniera
 * bajando, lo del Asiana 214—. En Tukã, Taguató y Taguató Ruvicha; y en
 * Guyrami, donde el modelo sencillo cambia de nivel en V/S con los gases en
 * SPD, que no se lea nada. Apunta cuándo se ve —el recuadro del FMA, la glosa,
 * el avión de la palanca que late— y cuándo se dice, y saca fotos del cuadro
 * en la tablet y en el teléfono tumbado, con la pantalla de vuelo en grande.
 *
 * Falla si el cambio no se recuadra donde se lee el FMA, si la palanca no
 * late, si la instructora lo pide en el peldaño de cabina, o si no lo pide en
 * los de abajo (sin grabar todavía, se apunta como «sin grabar, no se pide»:
 * eso cuenta como pedido).
 *
 * Uso: `OGA_PUERTO=5693 OGA_GPU=1 node scripts/ver-cambio-de-modo.mjs carpeta`.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const FOTOS = process.argv[2];
if (!FOTOS) {
  console.error("  uso: node scripts/ver-cambio-de-modo.mjs carpeta");
  process.exit(2);
}
mkdirSync(FOTOS, { recursive: true });
const CON_GPU = process.env.OGA_GPU === "1";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);

const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false } });
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: CON_GPU
    ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
    : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"],
});

/** Lo que se ve del cambio ahora mismo. */
const loQueSeVe = () => {
  const o = globalThis.__oga;
  const vis = (el) => !!el && el.getAttribute("visibility") !== "hidden" && getComputedStyle(el).display !== "none" && getComputedStyle(el).visibility !== "hidden";
  const texto = (sel) => document.querySelector(sel)?.textContent ?? null;
  const quien = document.querySelector('[data-hud="gas-quien"]');
  return {
    t: +(performance.now() / 1000).toFixed(1),
    fma: {
      gases: texto('[data-fma="gases"]'),
      vertical: texto('[data-fma="vertical"]'),
      glosaGases: texto('[data-fma-glosa="gases"]'),
      glosaVertical: texto('[data-fma-glosa="vertical"]'),
      seLeeLaGlosa: vis(document.querySelector('[data-fma-glosa="vertical"]')),
      seLeeElFma: vis(document.querySelector('[data-cristal="fma"]')),
    },
    recuadros: [...document.querySelectorAll("[data-fma-caja]")]
      .filter((r) => r.getAttribute("visibility") === "visible")
      .map((r) => r.dataset.fmaCaja),
    lateLaPalanca: !!quien?.classList.contains("motor__quien--late"),
    lateLaDelTelefono: !!document
      .querySelector('#tactil [data-touch="throttle"]')
      ?.classList.contains("pad--late"),
    renderer: o.renderer?.() ?? null,
  };
};

const fallos = [];
const traza = [];
const vuelo = async (tramo, viewport, telefono) => {
  const page = await navegador.newPage({ viewport, ...(telefono ? { hasTouch: true, isMobile: true } : {}) });
  page.on("pageerror", (e) => console.log(`  ${tramo} ERROR:`, e.message));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(`${BASE}/?escenario=tenerife-norte&hora=12&leccion=despegue&tramo=${tramo}&avion=jaz-90`);
  await page.bringToFront();
  await page.waitForFunction(() => globalThis.__oga?.aeronave?.().deVerdad === true, null, { timeout: 120000 });
  // En el aire, a unos cinco mil pies sobre el suelo, recto y con gas.
  await page.evaluate(() => {
    const o = globalThis.__oga;
    const a = o.avion();
    const { x, z } = o.estado().position;
    o.pilotar((c) => {
      c.engineOn = true;
      c.throttle = 0.7;
      c.elevator = 0;
      c.aileron = 0;
      c.brakes = 0;
    });
    o.colocar(x, o.suelo(x, z) + 1500, z, (a.aproximacion ?? 70) * 1.7);
  });
  await page.waitForTimeout(2500);
  await page.evaluate(() => globalThis.__oga.pilotoAutomatico(true));
  // Que pase el recuadro de ponerlo, y lo que cuente la instructora de los gases.
  await page.waitForTimeout(13000);
  /*
   * En el teléfono, como lo haría quien juega: se abre el cuadro por su
   * tirador y se toca la losa de la actitud, que pone en grande la pantalla de
   * vuelo. Es la única manera de que allí salga el FMA. Ver
   * `scripts/medir-cuadro-telefono.mjs`.
   */
  if (telefono) {
    await page.evaluate(() => {
      const cuadro = document.querySelector('[data-hud="cuadro"]');
      if (cuadro?.classList.contains("cuadro--bajado"))
        document
          .querySelector('[data-hud="cuadro-tirador"]')
          ?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
    });
    await page.waitForTimeout(800);
    await page.evaluate(() =>
      document
        .querySelector('[data-tel-grande="actitud"]')
        ?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })),
    );
    await page.waitForTimeout(1200);
  }
  const pies = await page.evaluate(() => Math.round(globalThis.__oga.estado().position.y / 0.3048));
  const resultado = {};
  for (const [que, ventanilla] of [
    ["baja", Math.round((pies - 3000) / 100) * 100],
    ["sube", Math.round((pies + 3000) / 100) * 100],
  ]) {
    const desde = await page.evaluate(() => globalThis.__oga.cantados().length);
    /*
     * Y fotograma a fotograma el primer segundo: lo que resalta el juego y lo
     * que pinta el cuadro, para saber cuál de los dos falla si el recuadro no
     * sale.
     */
    const fotogramas = page.evaluate(
      () =>
        new Promise((listo) => {
          const o = globalThis.__oga;
          const lista = [];
          const t0 = performance.now();
          const mirar = () => {
            const r = o.resaltes?.() ?? null;
            lista.push({
              ms: Math.round(performance.now() - t0),
              resaltes: r ? Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +v.edad.toFixed(2)])) : null,
              cajas: [...document.querySelectorAll("[data-fma-caja]")].map(
                (c) => `${c.dataset.fmaCaja}:${c.getAttribute("visibility")}`,
              ),
            });
            if (performance.now() - t0 < 1200) requestAnimationFrame(mirar);
            else listo(lista);
          };
          requestAnimationFrame(mirar);
        }),
    );
    await page.evaluate((v) => globalThis.__oga.ponerVentanillaAlt(v), ventanilla);
    const porFotograma = await fotogramas;
    const muestras = [];
    for (const espera of [300, 700, 2000]) {
      await page.waitForTimeout(espera);
      muestras.push(await page.evaluate(loQueSeVe));
    }
    await page.screenshot({ path: `${FOTOS}/${tramo}${telefono ? "-telefono" : ""}-${que}.png` });
    /*
     * **Y lo que se dice, hasta 25 s.** Eran doce, y en el teléfono la de
     * subir no llegaba a apuntarse: si la instructora habla de otra cosa o el
     * pack de voz aún no dice qué trae, la frase espera en la cola y su suerte
     * —dicha, sin grabar o caída— se sabe después. Se mira hasta que se sepa.
     */
    let cantados = [];
    let boca = null;
    for (let i = 0; i < 25; i++) {
      cantados = await page.evaluate((d) => globalThis.__oga.cantados().slice(d), desde);
      boca = await page.evaluate(() => {
        const o = globalThis.__oga;
        const es = (x) => /vuelo\.modo\./.test(JSON.stringify(x));
        return {
          descartadas: (o.descartadas?.() ?? []).filter(es),
          caducadas: (o.caducadas?.() ?? []).filter(es),
          pack: o.voz?.().pack ?? null,
        };
      });
      const sabida =
        cantados.some((c) => /^vuelo\.modo\.flch\w+(\.sinVer)?: /.test(c)) ||
        boca.descartadas.length + boca.caducadas.length > 0;
      if (tramo === "taguato-ruvicha" ? i >= 12 : sabida) break;
      await page.waitForTimeout(1000);
    }
    const delModo = cantados.filter((c) => /modo: la velocidad al morro|vuelo\.modo\./.test(c));
    resultado[que] = { ventanilla, muestras, delModo };
    traza.push({ tramo, telefono, que, ventanilla, porFotograma, muestras, delModo, boca });
    console.log(`    por fotograma: ${JSON.stringify(porFotograma.filter((_, i) => i % 6 === 0))}`);
    console.log(`    boca: ${JSON.stringify(boca)}`);
    console.log(`  ${tramo}${telefono ? " (teléfono)" : ""} ${que} a ${ventanilla} ft:`);
    for (const m of muestras) console.log(`    ${JSON.stringify(m)}`);
    for (const c of delModo) console.log(`    · ${c}`);
    /*
     * En Guyrami el modelo es el sencillo y el automático cambia de nivel en
     * V/S con los gases en SPD: la velocidad no cambia de mano y no hay nada
     * que leer. Que no se lea nada es lo que se comprueba.
     */
    if (tramo === "guyrami") {
      if (delModo.length) fallos.push(`${tramo} ${que}: lee un cambio que el modelo sencillo no tiene`);
      continue;
    }
    // Lo que se ve.
    const primera = muestras[0];
    if (!muestras.some((m) => m.lateLaPalanca)) fallos.push(`${tramo} ${que}: la palanca no late`);
    if (telefono && !muestras.some((m) => m.lateLaDelTelefono))
      fallos.push(`${tramo} ${que}: la palanca del teléfono no late`);
    if (telefono && !primera.fma.seLeeElFma) fallos.push(`${tramo} ${que}: en el teléfono no se ve el FMA`);
    if (primera.fma.seLeeElFma && !(primera.recuadros.includes("gases") && primera.recuadros.includes("vertical")))
      fallos.push(`${tramo} ${que}: el FMA no recuadra las dos columnas`);
    if (!delModo.some((c) => c.startsWith("modo: la velocidad al morro")))
      fallos.push(`${tramo} ${que}: el juego no vio el cambio`);
    // Lo que se dice: en los de abajo se pide; en el de cabina, no.
    const pedido =
      delModo.some((c) => /vuelo\.modo\.flch\w+(\.sinVer)?(:| )/.test(c) && !c.startsWith("modo:")) ||
      boca.descartadas.length + boca.caducadas.length > 0;
    if (tramo === "taguato-ruvicha" && pedido) fallos.push(`${tramo} ${que}: la instructora lo explica en cabina`);
    if (tramo !== "taguato-ruvicha" && !pedido)
      fallos.push(`${tramo} ${que}: la instructora no lo pide`);
  }
  await page.close();
  return resultado;
};

// `OGA_SOLO=taguato` vuela solo ese, en la tablet: para comparar con otra copia.
const SOLO = process.env.OGA_SOLO ?? null;
try {
  for (const tramo of SOLO ? [SOLO] : ["taguato", "tuka", "taguato-ruvicha", "guyrami"])
    await vuelo(tramo, { width: 1280, height: 800 }, false);
  if (!SOLO) await vuelo("taguato", { width: 844, height: 390 }, true);
} finally {
  await navegador.close();
  await server.close();
}
writeFileSync(`${FOTOS}/traza.json`, JSON.stringify(traza, null, 2));
if (fallos.length) {
  console.log(`\n  ✗ ${fallos.length}: ${fallos.join(" · ")}`);
  process.exit(1);
}
console.log(`\n  ✓ fotos y traza en ${FOTOS}`);

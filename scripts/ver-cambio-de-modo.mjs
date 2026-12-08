/**
 * **El cambio de modo que se lee, en el navegador** (H207, issue #95).
 *
 * En el JAZ 90 en el aire, con el automático puesto y nivelado en ALT, se
 * baja la ventanilla —el vertical pasa a FLCH, los gases al ralentí y la
 * velocidad al morro—; y otra vez nivelado, se sube por encima, que es el
 * mismo cambio hacia arriba. En Tukã, Taguató y Taguató Ruvicha; y en
 * Guyrami, donde el modelo sencillo cambia de nivel en V/S con los gases en
 * SPD, que no se lea nada. Apunta cuándo se ve —el recuadro del FMA, la glosa,
 * el avión de la palanca que late— y cuándo se dice, y saca fotos del cuadro
 * en la tablet y en el teléfono tumbado, con la pantalla de vuelo en grande.
 *
 * **Nivelado antes de cada cambio** (H210): la lección deja en la ventanilla
 * el nivel del plan, y el automático se enganchaba ya cambiando de nivel en
 * FLCH. Lo que se probaba entonces era darse la vuelta dentro de FLCH, y en
 * un E-Jet eso no cambia ni una letra del FMA —`SPDE` y `FLCH` subiendo y
 * bajando—, así que no había modo nuevo que recuadrar. Ver la enmienda H207
 * del ADR 0015.
 *
 * Falla si el cambio no se recuadra donde se lee el FMA, si la palanca no
 * late, si la instructora lo pide en el peldaño de cabina, o si no lo pide en
 * los de abajo (sin grabar todavía, se apunta como «sin grabar, no se pide»:
 * eso cuenta como pedido).
 *
 * **Y la glosa, que se lea** (H212): por encima de nueve píxeles de pantalla
 * de alto de letra en la tablet y en el teléfono tumbado, debajo de la pantalla
 * de vuelo y sin pisarla, con su foto a tamaño real (`…-fma-y-glosa.png`).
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
      /*
       * Y a qué tamaño sale en la pantalla, en píxeles de verdad: el alto de
       * la caja del rótulo y el de un renglón de la glosa. El SVG del cuadro
       * escala, y los diez píxeles de lo que va dentro son del dibujo, no de
       * la pantalla. La glosa va fuera del dibujo desde la H212, y puede ir en
       * dos renglones: se mide el primero, que es el alto de la letra.
       */
      altoDelRotulo: +(document.querySelector('[data-fma="vertical"]')?.getBoundingClientRect().height ?? 0).toFixed(1),
      altoDeLaGlosa: (() => {
        const el = document.querySelector('[data-fma-glosa="vertical"]');
        if (!el?.firstChild) return 0;
        const r = document.createRange();
        r.selectNodeContents(el);
        return +(r.getClientRects()[0]?.height ?? 0).toFixed(1);
      })(),
      /*
       * Y que no tape la pantalla de vuelo: la fila de las glosas, entera por
       * debajo de su borde de abajo. El de su fondo y no el del grupo, que
       * cuenta también las cintas enteras, recortadas o no.
       */
      glosaPisaLaPantalla: (() => {
        const fila = document.querySelector('[data-hud="fma-glosas"]')?.getBoundingClientRect();
        const pfd = document.querySelector('[data-caja="pfd"] [data-fondo="pfd"]')?.getBoundingClientRect();
        return !!fila && !!pfd && fila.height > 0 && pfd.height > 0 && fila.top < pfd.bottom - 0.5 &&
          fila.left < pfd.right && fila.right > pfd.left;
      })(),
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
  // La ventanilla a la altura que lleva, para engancharse sosteniéndola.
  await page.evaluate(() => {
    const o = globalThis.__oga;
    o.ponerVentanillaAlt(Math.round(o.estado().position.y / 0.3048 / 100) * 100);
    o.pilotoAutomatico(true);
  });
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
  /*
   * **Nivelado en ALT y sin recuadro vivo**, antes de cada cambio: si no lo
   * está, la ventanilla a la altura que lleva, y se espera a que el FMA diga
   * ALT y a que se apague el recuadro de esa captura, que si no el del
   * cambio se confunde con él. Lo que escribe el FMA se lee del juego —ver
   * `lecturasDelCambio`—, que en el teléfono no se pinta hasta abrir el cuadro.
   */
  const fmaDelJuego = () => page.evaluate(() => globalThis.__oga.lecturasDelCambio().at(-1)?.fma ?? null);
  const nivelar = async () => {
    if (!(await fmaDelJuego())?.endsWith("|ALT"))
      await page.evaluate(() => {
        const o = globalThis.__oga;
        o.ponerVentanillaAlt(Math.round(o.estado().position.y / 0.3048 / 100) * 100);
      });
    for (let i = 0; i < 40; i++) {
      const listo = await page.evaluate(() => {
        const o = globalThis.__oga;
        const fma = o.lecturasDelCambio().at(-1)?.fma ?? "";
        return fma.endsWith("|ALT") && !Object.keys(o.resaltes()).some((k) => k.startsWith("fma-"));
      });
      if (listo) return true;
      await page.waitForTimeout(1000);
    }
    return false;
  };
  const resultado = {};
  for (const que of ["baja", "sube"]) {
    if (!(await nivelar())) {
      fallos.push(`${tramo} ${que}: no se niveló en ALT antes del cambio (${await fmaDelJuego()})`);
      continue;
    }
    const pies = await page.evaluate(() => Math.round(globalThis.__oga.estado().position.y / 0.3048));
    const ventanilla = Math.round((pies + (que === "sube" ? 3000 : -3000)) / 100) * 100;
    const antes = await page.evaluate(loQueSeVe);
    console.log(`    antes: ${JSON.stringify(antes)}`);
    const desde = await page.evaluate(() => globalThis.__oga.cantados().length);
    const habladasDesde = await page.evaluate(() => globalThis.__oga.habladasTotal());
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
    /*
     * Y lo que leyó `LoQueCambia` en cada paso del último segundo y medio: lo
     * que escribe el FMA, la ventanilla y lo que vio cambiar. Solo los pasos
     * donde algo se movió, y el de antes de cada uno.
     */
    const lecturas = await page.evaluate(() => globalThis.__oga.lecturasDelCambio?.() ?? []);
    const recientes = lecturas.slice(-120);
    const movidas = recientes.filter(
      (l, i) => i === 0 || l.nuevos.length || l.fma !== recientes[i - 1].fma || l.alt !== recientes[i - 1].alt,
    );
    console.log(`    lo que leyó LoQueCambia: ${JSON.stringify(movidas)}`);
    const muestras = [];
    for (const espera of [300, 700, 2000]) {
      await page.waitForTimeout(espera);
      muestras.push(await page.evaluate(loQueSeVe));
    }
    await page.screenshot({ path: `${FOTOS}/${tramo}${telefono ? "-telefono" : ""}-${que}.png` });
    // Y el FMA recortado, a tamaño real: sin escalar, píxel a píxel de la pantalla.
    const caja = await page.evaluate(() => {
      const r = document.querySelector('[data-cristal="fma"]')?.getBoundingClientRect();
      return r && r.width > 0 ? { x: r.left, y: r.top, width: r.width, height: r.height } : null;
    });
    if (caja)
      await page.screenshot({
        path: `${FOTOS}/${tramo}${telefono ? "-telefono" : ""}-${que}-fma.png`,
        clip: { x: Math.max(0, caja.x - 6), y: Math.max(0, caja.y - 6), width: caja.width + 12, height: caja.height + 12 },
      });
    /*
     * Y la pantalla de vuelo con su FMA arriba y la fila de las glosas debajo,
     * también a tamaño real (H212): lo que se lee de cada columna y dónde.
     */
    const conGlosa = await page.evaluate(() => {
      const pfd = document.querySelector('[data-caja="pfd"] [data-fondo="pfd"]')?.getBoundingClientRect();
      const fila = document.querySelector('[data-hud="fma-glosas"]')?.getBoundingClientRect();
      if (!pfd || !fila || !(pfd.width > 0) || !(fila.height > 0)) return null;
      const x = Math.max(0, Math.min(pfd.left, fila.left) - 6);
      const y = Math.max(0, pfd.top - 6);
      return {
        x,
        y,
        width: Math.min(innerWidth - x, Math.max(pfd.right, fila.right) + 6 - x),
        height: Math.min(innerHeight - y, fila.bottom + 6 - y),
      };
    });
    if (conGlosa)
      await page.screenshot({
        path: `${FOTOS}/${tramo}${telefono ? "-telefono" : ""}-${que}-fma-y-glosa.png`,
        clip: conGlosa,
      });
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
      /*
       * **Y lo que sonó y lo que espera turno** (H210): una frase grabada que
       * se pide no deja rastro en los cantos —solo lo dejan la que no está
       * grabada y la que se cae—, así que se mira en la boca: las habladas
       * desde el cambio y la cola de ahora.
       */
      boca = await page.evaluate((n) => {
        const o = globalThis.__oga;
        const es = (x) => /vuelo\.modo\./.test(JSON.stringify(x));
        const h = o.habladas();
        const nuevas = o.habladasTotal() - n;
        return {
          descartadas: (o.descartadas?.() ?? []).filter(es),
          caducadas: (o.caducadas?.() ?? []).filter(es),
          habladas: nuevas > 0 ? h.slice(-nuevas) : [],
          ahora: o.bocaAhora(),
          pack: o.voz?.().pack ?? null,
        };
      }, habladasDesde);
      const dicha = (b) =>
        b.habladas.some((h) => /vuelo\.modo\.flch/.test(h)) || b.ahora.espera.some((c) => /vuelo\.modo\.flch/.test(c));
      const sabida =
        cantados.some((c) => /^vuelo\.modo\.flch\w+(\.sinVer)?: /.test(c)) ||
        boca.descartadas.length + boca.caducadas.length > 0 ||
        dicha(boca);
      if (tramo === "taguato-ruvicha" ? i >= 12 : sabida) break;
      await page.waitForTimeout(1000);
    }
    const delModo = cantados.filter((c) => /modo: la velocidad al morro|vuelo\.modo\./.test(c));
    resultado[que] = { ventanilla, muestras, delModo };
    traza.push({ tramo, telefono, que, ventanilla, porFotograma, lecturas: recientes, muestras, delModo, boca });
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
    /*
     * **La glosa, que se lea** (H212): en el peldaño de las letras, a la vista
     * y por encima de nueve píxeles de pantalla de alto de letra, sin tapar la
     * pantalla de vuelo; en el de cabina, ninguna.
     */
    const conLetra = muestras.filter((m) => m.fma.glosaVertical);
    if (tramo === "taguato") {
      if (!conLetra.some((m) => m.fma.seLeeLaGlosa)) fallos.push(`${tramo} ${que}: la glosa no se ve`);
      for (const m of conLetra)
        if (m.fma.seLeeLaGlosa && !(m.fma.altoDeLaGlosa > 9))
          fallos.push(`${tramo} ${que}: la glosa sale de ${m.fma.altoDeLaGlosa} px de alto`);
      if (muestras.some((m) => m.fma.glosaPisaLaPantalla))
        fallos.push(`${tramo} ${que}: la glosa pisa la pantalla de vuelo`);
    }
    if (tramo === "taguato-ruvicha" && muestras.some((m) => m.fma.glosaVertical !== null))
      fallos.push(`${tramo} ${que}: el peldaño de cabina lleva glosas`);
    if (!delModo.some((c) => c.startsWith("modo: la velocidad al morro")))
      fallos.push(`${tramo} ${que}: el juego no vio el cambio`);
    // Lo que se dice: en los de abajo se pide; en el de cabina, no.
    const pedido =
      delModo.some((c) => /vuelo\.modo\.flch\w+(\.sinVer)?(:| )/.test(c) && !c.startsWith("modo:")) ||
      boca.descartadas.length + boca.caducadas.length > 0 ||
      boca.habladas.some((h) => /vuelo\.modo\.flch/.test(h)) ||
      boca.ahora.espera.some((c) => /vuelo\.modo\.flch/.test(c));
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

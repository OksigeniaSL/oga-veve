/**
 * **La altitud que pone uno y comprueba el otro** (H232, #81), en el navegador.
 *
 * El JAZ 90 sale de Los Rodeos hacia La Palma con el automático, como recién
 * despegado, y sube hasta el primer escalón de la torre. Cuatro pasadas:
 *
 * - **cabina, tablet, comprobándola**: en el peldaño de cabina el primer
 *   oficial pone la ventanilla y lo anuncia; la visera late con el aro suave,
 *   y un toque de verdad en la ventanilla la comprueba y apaga el aro.
 * - **cabina, teléfono tumbado, sin comprobarla y girándola**: el aro sigue, el
 *   avión sube igual hasta la ventanilla —nada se bloquea—, y girada a otra
 *   con las teclas de la rueda, el primer oficial dice la autorizada.
 * - **Taguató, tablet y teléfono**: la pone la instructora, y detrás pide el
 *   porqué de comprobarla; en la tablet se toca la ventanilla, en el teléfono
 *   la losa de la altitud.
 *
 * Y en las cuatro, **la voz de quien la pone en su turno** (H236): el anuncio
 * del primer oficial o el porqué de la instructora, grabados, suenan detrás de
 * la altura de la torre, y se espera a que suenen —hasta 25 s de pared— en vez
 * de mirar a un segundo y medio, que solo veía la tarjeta sin voz.
 *
 * Y en las cuatro, **la tarjeta del paso «subir»** (H234): en el fotograma del
 * primer escalón decía el crucero —«CLIMB FL160», «(… 4880 m)»— con la
 * ventanilla ya en la autorizada. Se apunta todo lo que se escribe en la
 * tarjeta, también lo que otra tapa en el mismo fotograma, y se mira el paso.
 *
 * `OGA_GPU=1` con la tarjeta de verdad; `OGA_FOTOS=carpeta` saca las fotos y
 * deja la traza de cada pasada en `traza-<pasada>.json`.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium, devices } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";
import { ponerEnMarcha, vigilarElMotor } from "./motor-del-banco.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const FOTOS = process.env.OGA_FOTOS ?? null;
if (FOTOS) mkdirSync(FOTOS, { recursive: true });
const VECES = Number(process.env.OGA_VECES ?? 4);
/*
 * **Lo que se exige a la voz de quien la pone** (H236), en segundos de pared:
 * la voz no corre con el reloj del juego. Se cuenta desde que empieza a sonar
 * la altura de la torre y no desde la autorización: si la frecuencia está
 * ocupada —otro avión hablando, o el tráfico que la torre te da antes—, la
 * torre espera, y nadie puede anunciar lo que todavía no se ha oído.
 *
 * - `ESPERA_A_LA_VOZ`: lo más que se espera, como los demás bancos de voz.
 * - `PRONTO`: lo más que tarda desde la torre. En cabina, sus dos capas con
 *   sus silencios son unos diez segundos y medio; en Taguató, con la altura y
 *   su velocidad que cuenta la instructora, unos veintiuno.
 * - `SIN_HUECO`: lo más que la boca está callada justo antes de que suene. El
 *   silencio entre dos frases son 0,8 s; más que esto es que esperaba a algo.
 */
const ESPERA_A_LA_VOZ = 25;
const PRONTO = { cabina: 15, taguato: 25 };
const SIN_HUECO = 2;

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false }, logLevel: "warn" });
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args:
    process.env.OGA_GPU === "1"
      ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
      : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"],
});

const resultados = [];
const comprobar = (nombre, ok, detalle = "") => {
  resultados.push({ nombre, ok: !!ok, detalle });
  console.log(`${ok ? "✓" : "✗"} ${nombre}${detalle ? ` — ${detalle}` : ""}`);
};

const renderer = (page) =>
  page.evaluate(() => {
    const c = document.querySelector("#lienzo");
    const gl = c?.getContext("webgl2") ?? c?.getContext("webgl");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "desconocido";
  });

async function foto(page, nombre) {
  if (!FOTOS) return null;
  const r = await renderer(page);
  const corto = /swiftshader/i.test(r) ? "swiftshader" : /intel/i.test(r) ? "intel" : /nvidia/i.test(r) ? "nvidia" : "otro";
  const ruta = `${FOTOS}/cruce-${nombre}-${corto}.png`;
  await page.screenshot({ path: ruta });
  console.log(`  foto ${ruta}  —  ${r}`);
  return ruta;
}

const PANTALLAS = {
  tablet: { viewport: { width: 1024, height: 600 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1.5 },
  telefono: { ...devices["Pixel 7 landscape"], hasTouch: true, isMobile: true },
};

/** Lo que se mira en cada vuelta: la ventanilla, el aro, la tarjeta y lo apuntado. */
const mirar = (page, desde) =>
  page.evaluate((desde) => {
    const o = globalThis.__oga;
    const j = o.juegoParaTrazas();
    const visible = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"
        ? { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }
        : null;
    };
    const mcp = document.querySelector("[data-mcp-alt]");
    const tel = document.querySelector('[data-tel="alt-sel"]');
    const losa = document.querySelector(".tel__losa--alt");
    const senal = document.querySelector('[data-hud="senal"]');
    return {
      t: +o.reloj().toFixed(1),
      pies: Math.round(j.altitudIndicada() / 0.3048),
      ventanilla: j.ventanillaParaBanco,
      aroVisera: !!mcp?.classList.contains("cr__sel--comprobar"),
      aroTelefono: !!tel?.classList.contains("tel__sel--comprobar"),
      mcp: visible(mcp),
      losa: visible(losa),
      tecla: visible(document.querySelector('.tel__tecla[data-mcp-rueda="1"]')) ??
        visible(document.querySelector('.tablero__rueda[data-mcp-rueda="1"]')),
      tarjeta: senal && !senal.hidden ? (document.querySelector('[data-hud="senal-texto"]')?.textContent ?? "") : null,
      cantados: j.cantados.slice(desde),
      total: j.cantados.length,
      // Lo que se pidió a la boca de la instructora, que también dice lo de cabina.
      pedidas: (o.dichoTodo?.().instructor ?? []).filter((k) => /cruce|altitudSet|clearedTo/.test(k)),
      /*
       * Y la boca: quién habla, qué espera turno y lo que sonó con su hora de
       * pared. Una frase grabada no deja rastro en `cantados`: se lee aquí.
       */
      boca: o.bocaAhora(),
      hablTotal: o.habladasTotal(),
      habladas: o.habladas().slice(-12),
      descartadas: o.descartadas().slice(-6),
    };
  }, desde);

/**
 * Una pasada. `tramo` es el peldaño; `que`, lo que hace el dedo: `tocar` la
 * ventanilla, `girar` la rueda a otra altitud, o nada.
 */
async function pasada(pantalla, tramo, que) {
  const nombre = `${tramo === "taguato-ruvicha" ? "cabina" : "taguato"}-${pantalla}-${que}`;
  console.log(`\n── ${nombre}`);
  const ctx = await navegador.newContext({ ...PANTALLAS[pantalla], locale: "es-PY" });
  const page = await ctx.newPage();
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 160)));
  const traza = { pantalla, tramo, que, muestras: [], cantados: [], fotos: [], dedos: [] };
  try {
    await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
    await page.goto(
      `${BASE}/?escenario=tenerife-norte&hora=12&avion=jaz-90&tramo=${tramo}` +
        `&meteo=&viento=000/00&destino=la-palma&leccion=despegue`,
    );
    await page.waitForFunction(() => !!globalThis.__oga?.estado, null, { timeout: 180_000 });
    await pausa(8000);
    await ponerEnMarcha(page);
    await vigilarElMotor(page);
    await pausa(2000);
    /*
     * Todo lo que se escribe en la tarjeta, con su hora: el paso de subir sale
     * en el mismo fotograma que la tarjeta del primer oficial, y sin su voz
     * esa lo tapa antes de pintarse. El texto viejo queda en su nodo.
     */
    await page.evaluate(() => {
      const o = globalThis.__oga;
      const el = document.querySelector('[data-hud="senal-texto"]');
      globalThis.__tarjetas = [];
      if (!el) return;
      new MutationObserver((rs) => {
        for (const r of rs)
          for (const n of r.addedNodes)
            if (n.nodeType === 3 && n.data) globalThis.__tarjetas.push({ t: +o.reloj().toFixed(1), texto: n.data });
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
    const salida = await page.evaluate(async (veces) => {
      const o = globalThis.__oga;
      const j = o.juegoParaTrazas();
      const { trueFromIndicated } = await import("/src/flight/atmosphere.ts");
      const { rumboHacia } = await import("/src/world/rumbo.ts");
      const espera = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let i = 0; i < 100 && !j.navegacion.plan; i++) await espera(100);
      const plan = j.navegacion.plan;
      if (!plan) return { error: "sin plan de vuelo" };
      const f0 = plan.fijos[0];
      const f1 = plan.fijos[1] ?? f0;
      const alto = o.suelo(f0.x, f0.z) + 900 * 0.3048;
      o.colocar(f0.x, alto, f0.z, trueFromIndicated(190 / 1.94384, alto, j.flight.aireDelDia()), rumboHacia(f0.x, f0.z, f1.x, f1.z));
      await espera(300);
      o.pedirTren(false);
      o.pedirFlaps(0);
      o.controles().throttle = 0.9;
      await espera(300);
      o.pilotoAutomatico(true);
      o.acelerar(veces);
      return { crucero: Math.round(j.navegacion.cruceroPlaneado / 0.3048), total: j.cantados.length };
    }, VECES);
    if (salida.error) throw new Error(salida.error);
    /*
     * En el teléfono el cuadro sale recogido: se sube con su tirador, como
     * quien quiere ver los instrumentos. Recogido no se ve la ventanilla y lo
     * que queda es la tarjeta.
     */
    if (pantalla === "telefono") {
      const tirador = await page.evaluate(() => {
        const el = document.querySelector('[data-hud="cuadro-tirador"]');
        const r = el?.getBoundingClientRect();
        return r && r.width > 0 ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
      });
      if (tirador) await page.touchscreen.tap(tirador.x, tirador.y);
      traza.tirador = tirador;
      await pausa(800);
    }
    traza.crucero = salida.crucero;
    let desde = salida.total;
    const apuntar = (m) => {
      traza.muestras.push({ ...m, cantados: undefined });
      for (const c of m.cantados) traza.cantados.push(`${m.t}s ${c}`);
      desde = m.total;
    };
    // Hasta el primer escalón de la torre, deprisa.
    let m = null;
    // Lo hablado en la muestra de antes: desde ahí se lee lo que suena con la autorización.
    let hablAntes = 0;
    const t0 = Date.now();
    while (Date.now() - t0 < 240_000) {
      hablAntes = m?.hablTotal ?? hablAntes;
      m = await mirar(page, desde);
      apuntar(m);
      if (m.ventanilla?.autorizada !== null && m.ventanilla?.autorizada !== undefined) break;
      await pausa(250);
    }
    // La hora de pared de la autorización: la voz no corre con el reloj del juego.
    const t0v = Date.now();
    const autorizada = m?.ventanilla?.autorizada ?? null;
    comprobar(`${nombre}: la torre da el primer escalón`, autorizada !== null, `${autorizada} ft, crucero ${traza.crucero}`);
    await page.evaluate(() => globalThis.__oga.acelerar(1));
    traza.fotos.push(await foto(page, `${nombre}-paso`));
    /*
     * **Y el paso de subir dice la autorizada** (H234): en cabina como en una
     * de verdad —«CLIMB 6000 FT», o «FL…» por encima de la transición de
     * Canarias—, y en Taguató con su cifra en metros, a la decena.
     */
    if (autorizada !== null) {
      const tarjetas = await page.evaluate(() => globalThis.__tarjetas ?? []);
      traza.tarjetas = tarjetas;
      const cabina = tramo === "taguato-ruvicha";
      const paso = tarjetas.find((c) => (cabina ? /^CLIMB /.test(c.texto) : /\(\d+ km\/h, \d+ m\)/.test(c.texto)));
      const fl = (pies) => `FL${String(Math.round(pies / 100)).padStart(3, "0")}`;
      const dicha = (pies) =>
        cabina ? (pies > 6000 ? fl(pies) : `${pies} FT`) : `${Math.round((pies * 0.3048) / 10) * 10} m)`;
      comprobar(
        `${nombre}: el paso «subir» dice la autorizada, no el crucero`,
        !!paso && paso.texto.includes(dicha(autorizada)) && !paso.texto.includes(dicha(traza.crucero)),
        paso ? `${paso.t}s «${paso.texto}»` : `ninguno de ${tarjetas.length}`,
      );
    }
    /*
     * **La voz de quien la pone, en su turno y pronto** (H236). Con su
     * grabación, la tarjeta del primer oficial espera a que empiece su voz, y
     * la voz va detrás de la torre: mirar a 1,5 s de la autorización no podía
     * verla. Se espera a que suene, hasta 25 s de pared como los demás bancos
     * de voz, y se exige lo que se exigía: que suene detrás de la altura de la
     * torre sin nada en medio que no sea de ella, pronto, y con su tarjeta. Una
     * frase grabada no deja rastro en `cantados`: se lee en `habladas`.
     */
    const cabina = tramo === "taguato-ruvicha";
    const suya = cabina ? /^cabina\.altitudSet\b/ : /^vuelo\.cruce\.comprobala\b/;
    // Lo que puede ir delante: la torre que la da y, abajo, lo que cuenta de ella la instructora.
    const deLaAltura = cabina
      ? /^torre\.(?:[a-z]+\.)?(?:subir|climbTo)\b/
      : /^(?:torre\.(?:[a-z]+\.)?(?:subir|climbTo)|vuelo\.(?:alturaDeLaTorre(?:Raya)?(?:YMarca)?|otraAlturaDeLaTorre))\b/;
    traza.voz = [];
    let voz = null;
    // Cuándo empezó a sonar la torre, s de pared desde la autorización, y desde cuándo calla la boca.
    let torre = null;
    let libre = null;
    const medir = process.env.OGA_MEDIR_VOZ === "1";
    // Hasta 25 s desde que suena la torre; si no suena, 20 s más para que empiece.
    while ((Date.now() - t0v) / 1000 < (torre ?? 20) + ESPERA_A_LA_VOZ) {
      const v = await page.evaluate((total0) => {
        const o = globalThis.__oga;
        const total = o.habladasTotal();
        const senal = document.querySelector('[data-hud="senal"]');
        return {
          t: +o.reloj().toFixed(1),
          nuevas: total > total0 ? o.habladas().slice(-(total - total0)) : [],
          boca: o.bocaAhora(),
          tarjeta: senal && !senal.hidden ? (document.querySelector('[data-hud="senal-texto"]')?.textContent ?? "") : null,
          descartadas: o.descartadas().slice(-4),
        };
      }, hablAntes);
      const pared = +((Date.now() - t0v) / 1000).toFixed(2);
      traza.voz.push({ pared, ...v });
      const claves = v.nuevas.map((h) => h.replace(/^[\d.]+s /, ""));
      const primera = claves.findIndex((k) => /^torre\.(?:[a-z]+\.)?subir\b/.test(k));
      if (torre === null && primera >= 0) torre = pared;
      const i = claves.findIndex((k) => suya.test(k));
      if (!voz && i >= 0) {
        voz = {
          pared,
          t: v.t,
          desdeLaTorre: torre === null ? null : +(pared - torre).toFixed(2),
          hueco: libre === null ? 0 : +(pared - libre).toFixed(2),
          delante: claves.slice(Math.max(0, primera), i),
          antes: claves.slice(0, i),
          tarjeta: v.tarjeta,
        };
        if (!medir) {
          // La tarjeta sale cuando empieza la voz: una muestra más para leerla.
          await pausa(300);
          const r = await mirar(page, desde);
          apuntar(r);
          voz.tarjeta = r.tarjeta;
          break;
        }
      }
      // Desde cuándo calla, para saber si lo suyo esperaba a algo.
      libre = v.boca.ocupada ? null : (libre ?? pared);
      if (medir && voz && pared > voz.pared + 5) break;
      await pausa(250);
    }
    traza.vozSuya = voz;
    if (process.env.OGA_MEDIR_VOZ === "1") console.log(`  medida: ${JSON.stringify(traza.voz.at(-1).nuevas)}`);
    traza.fotos.push(await foto(page, `${nombre}-tarjeta`));
    /*
     * En su turno: delante, desde que empieza la torre, solo lo de la altura.
     * Y pronto: a pocos segundos de la torre, y sin hueco justo antes, que un
     * hueco es que esperaba a algo que no tenía delante.
     */
    const enSuTurno = !!voz && voz.delante.length > 0 && voz.delante.every((k) => deLaAltura.test(k));
    const pronto =
      !!voz && voz.desdeLaTorre !== null && voz.desdeLaTorre <= PRONTO[cabina ? "cabina" : "taguato"] && voz.hueco <= SIN_HUECO;
    const cuenta = voz
      ? `${voz.desdeLaTorre}s desde la torre (${voz.pared}s desde la autorización), hueco ${voz.hueco}s; delante: ${voz.antes.join(" · ") || "nada"}`
      : `no sonó; sonó: ${traza.voz.at(-1)?.nuevas.join(" · ") || "nada"}`;
    if (cabina) {
      comprobar(`${nombre}: la tarjeta del primer oficial se ve al sonar su voz`, /primer oficial/.test(voz?.tarjeta ?? ""), `«${voz?.tarjeta ?? ""}»`);
      // En una cabina se pone y se dice en cuanto se ha oído la autorización: segundos, no medio minuto.
      comprobar(`${nombre}: el primer oficial la anuncia en su turno, detrás de la torre`, enSuTurno && pronto, cuenta);
    } else {
      comprobar(`${nombre}: la pone la instructora y pide el porqué en su turno`, enSuTurno && pronto, cuenta);
    }
    m = await mirar(page, desde);
    apuntar(m);
    const aro = pantalla === "telefono" ? m.aroTelefono : m.aroVisera;
    if (cabina) comprobar(`${nombre}: la ventanilla marca la autorizada`, m.ventanilla?.pies === autorizada, `${m.ventanilla?.pies} ft`);
    comprobar(`${nombre}: la ventanilla late con el aro suave`, aro, `visera ${m.aroVisera}, teléfono ${m.aroTelefono}`);
    traza.fotos.push(await foto(page, `${nombre}-aro`));
    if (que === "tocar") {
      const donde = pantalla === "telefono" ? (m.losa ?? m.mcp) : (m.mcp ?? m.losa);
      if (donde) {
        await page.touchscreen.tap(donde.x, donde.y);
        traza.dedos.push({ t: m.t, ...donde });
      }
      await pausa(1500);
      m = await mirar(page, desde);
      apuntar(m);
      comprobar(`${nombre}: tocada, comprobada y sin aro`, !m.aroVisera && !m.aroTelefono && /ventanilla comprobada/.test(traza.cantados.join(" | ")), `dedo en ${donde ? `${Math.round(donde.x)},${Math.round(donde.y)}` : "ningún sitio"}`);
      traza.fotos.push(await foto(page, `${nombre}-tocada`));
    } else if (que === "girar") {
      // Sin tocarla un rato: el aro sigue y el avión sube igual.
      await page.evaluate((v) => globalThis.__oga.acelerar(v), VECES);
      await pausa(5000);
      const antes = m.pies;
      m = await mirar(page, desde);
      apuntar(m);
      await page.evaluate(() => globalThis.__oga.acelerar(1));
      comprobar(`${nombre}: sin comprobarla no se bloquea nada`, (pantalla === "telefono" ? m.aroTelefono : m.aroVisera) && m.pies > antes, `de ${antes} a ${m.pies} ft, aro ${m.aroTelefono || m.aroVisera}`);
      // Y girada dos millares arriba con la rueda, como un dedo.
      for (let i = 0; i < 2 && m.tecla; i++) {
        await page.touchscreen.tap(m.tecla.x, m.tecla.y);
        traza.dedos.push({ t: m.t, ...m.tecla });
        await pausa(300);
      }
      await pausa(4500);
      m = await mirar(page, desde);
      apuntar(m);
      const recuerda = traza.cantados.filter((c) => /we are cleared to/.test(c));
      comprobar(`${nombre}: girada a otra, el primer oficial dice la autorizada`, recuerda.length === 1 && m.ventanilla?.pies !== autorizada, `${recuerda.join(" | ")} · ventanilla ${m.ventanilla?.pies} · tarjeta «${m.tarjeta ?? ""}»`);
      traza.fotos.push(await foto(page, `${nombre}-recuerda`));
      // Y no lo repite: lo rearma otra autorización, no el reloj.
      await pausa(6000);
      m = await mirar(page, desde);
      apuntar(m);
      comprobar(`${nombre}: y una sola vez`, traza.cantados.filter((c) => /we are cleared to/.test(c)).length === 1);
    } else {
      await pausa(8000);
      m = await mirar(page, desde);
      apuntar(m);
      comprobar(`${nombre}: sin tocarla, el aro sigue y no pasa nada más`, pantalla === "telefono" ? m.aroTelefono : m.aroVisera);
      traza.fotos.push(await foto(page, `${nombre}-sigue`));
    }
    comprobar(`${nombre}: sin errores en la página`, errores.length === 0, errores.slice(0, 3).join(" | "));
  } catch (e) {
    comprobar(`${nombre}: la pasada acaba`, false, String(e).slice(0, 300));
  } finally {
    traza.errores = errores;
    if (FOTOS) writeFileSync(`${FOTOS}/traza-${nombre}.json`, JSON.stringify(traza, null, 2));
    await ctx.close();
  }
}

const SOLO = process.env.OGA_SOLO ? new RegExp(process.env.OGA_SOLO) : null;
const PASADAS = [
  ["tablet", "taguato-ruvicha", "tocar"],
  ["telefono", "taguato-ruvicha", "girar"],
  ["tablet", "taguato", "tocar"],
  ["telefono", "taguato", "nada"],
];
try {
  for (const [pantalla, tramo, que] of PASADAS) {
    const nombre = `${tramo === "taguato-ruvicha" ? "cabina" : "taguato"}-${pantalla}-${que}`;
    if (!SOLO || SOLO.test(nombre)) await pasada(pantalla, tramo, que);
  }
} finally {
  await navegador.close();
  await server.close();
}
const mal = resultados.filter((r) => !r.ok);
console.log(`\n${resultados.length - mal.length} de ${resultados.length}`);
process.exit(mal.length ? 1 : 0);

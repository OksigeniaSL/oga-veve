/**
 * **El rotor a sotavento del Teide**, medido en el juego con la tarjeta de
 * verdad (#35, H255): dónde la presión de la onda más se acerca a la amplitud
 * crítica de Vosper, lo que sacude el rotor a lo largo de la línea del viento
 * que pasa por la cima, por debajo de la cumbre, y la avioneta volándola con el
 * piloto automático, con lo que sacude el aire en cada muestra, el rotor, la
 * onda y la ladera al lado. Ver «El rotor» en `src/flight/ondas.ts`.
 *
 * Se comparan el viento del parte y el alisio del nordeste con la misma fuerza,
 * y se vuela con el que más se acerca a hacer rotor a sotavento del Teide.
 *
 * Uso:
 *     OGA_PUERTO=5693 node scripts/ver-rotor.mjs
 *
 * Sin `OGA_METAR`, el del banco de las lenticulares:
 * `METAR GCXO 281200Z 25020KT 9999 FEW020 FEW100 15/10 Q1012`.
 *
 * **Y el tren de ondas atrapadas en la inversión** (H256): con la inversión del
 * día y sin ella, a lo largo de la línea del viento por la cima, de veinte
 * kilómetros a barlovento a ciento veinte a sotavento, a la altura de la
 * inversión, por debajo de ella y por debajo de la cumbre: lo que sube el aire
 * y la línea de corriente, la longitud de onda del tren por los cruces de cero
 * y lo más cerca de hacer rotor, con los dos vientos. Ver «Las ondas
 * atrapadas» en `src/flight/ondas.ts`. Con `OGA_SOLO_TREN=1`, solo eso, sin el
 * vuelo.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";
import { gasQueSostiene, ponerEnMarcha } from "./motor-del-banco.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const PARTE = process.env.OGA_METAR ?? "METAR GCXO 281200Z 25020KT 9999 FEW020 FEW100 15/10 Q1012";
const ALISIO = PARTE.replace(/\b\d{3}(\d{2})KT\b/, "030$1KT");
const ESCENARIO = "tenerife-norte";

const vientoDe = (metar) => {
  const m = /\b(\d{3})(\d{2})KT\b/.exec(metar);
  return m ? { de: Number(m[1]), kt: Number(m[2]) } : null;
};
const vector = ({ de, kt }) => {
  const r = (de * Math.PI) / 180;
  const ms = kt * 0.514444;
  return { x: -Math.sin(r) * ms, z: Math.cos(r) * ms };
};

const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false, strictPort: true } });
let navegador;
let fallos = 0;
const errores = [];

const abrir = async (metar) => {
  const page = await navegador.newPage({ viewport: { width: 1280, height: 800 }, hasTouch: true, isMobile: true, locale: "es-PY" });
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 160)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(
    `${BASE}/?escenario=${ESCENARIO}&hora=14&leccion=despegue&tramo=guyrami&avion=jaz-20` +
      `&metar=${encodeURIComponent(metar)}`,
  );
  await page.waitForFunction(() => !!globalThis.__oga?.estado && !!globalThis.__oga?.onda, null, { timeout: 180000 });
  await page.waitForTimeout(10000);
  // La tarjeta del tiempo, si sale sola: se sale igual, como en `ver-ondas.mjs`.
  await page.evaluate(() => {
    const salgo = document.querySelector('[data-parte-accion="salir-igual"]');
    if (salgo && salgo.getClientRects().length) salgo.click();
  });
  await page.waitForTimeout(1000);
  return page;
};

let BASE;
try {
  await server.listen();
  BASE = baseDe(server, PUERTO);
  navegador = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"],
  });
  let page = await abrir(PARTE);
  const tarjeta = await page.evaluate(() => {
    const gl = globalThis.__oga.pintor().getContext();
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "?";
  });
  console.log(`  tarjeta: ${tarjeta}`);
  const cima = await page.evaluate(() => {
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
  const n = (await page.evaluate(() => globalThis.__oga.onda())).n;
  console.log(`  el Teide: ${Math.round(cima.h)} m · la N del aire del día: ${n.toFixed(5)} s⁻¹`);

  /*
   * **Dónde se acerca a hacer rotor**, con los dos vientos: lo más cerca de la
   * amplitud crítica (1 es el rotor que empieza), y lo que sacude a lo largo de
   * la línea del viento por la cima, de la cima a treinta kilómetros, a cada
   * altura por debajo de la cumbre.
   */
  const comparados = [];
  for (const [nombre, metar] of [["el del parte", PARTE], ["el alisio del nordeste", ALISIO]]) {
    const w = vientoDe(metar);
    const v = vector(w);
    const u = Math.hypot(v.x, v.z);
    const d = { x: v.x / u, z: v.z / u };
    const pts = [];
    for (const alto of [1000, 1500, 2000, 2500, 3000, 3500])
      for (let s = 0; s <= 30000; s += 500) pts.push([cima.x + d.x * s, cima.z + d.z * s, alto, s]);
    const r = await page.evaluate(
      ([cx, cz, vx, vz, nn, pts]) => {
        const o = globalThis.__oga;
        const con = pts.map(([x, z, h]) => [x, z, h, h - o.suelo(x, z)]);
        return o.rotorConViento(cx, cz, vx, vz, nn, con);
      },
      [cima.x, cima.z, v.x, v.z, n, pts],
    );
    const m = r.masFuerte;
    const s = (m.x - cima.x) * d.x + (m.z - cima.z) * d.z;
    const lado = -(m.x - cima.x) * d.z + (m.z - cima.z) * d.x;
    const conRotor = pts.map((p, i) => ({ alto: p[2], s: p[3], sigma: r.sigma[i] })).filter((p) => p.sigma > 0);
    comparados.push({ nombre, metar, d, cuanto: m.cuanto, s, lado, conRotor });
    console.log(
      `  ${nombre} (${String(w.de).padStart(3, "0")}/${w.kt} kt): lo más cerca de hacer rotor, ` +
        `${m.cuanto.toFixed(2)} de la amplitud crítica, a ${(s / 1000).toFixed(1)} km de la cima a lo largo del viento ` +
        `y ${(lado / 1000).toFixed(1)} km de lado · en la línea por la cima, ${conRotor.length} de ${pts.length} puntos con rotor` +
        (conRotor.length ? `, hasta σ_w ${Math.max(...conRotor.map((p) => p.sigma)).toFixed(2)} m/s` : ""),
    );
  }
  /*
   * **El tren de ondas atrapadas**, con la inversión del día y sin ella. Los
   * cruces de cero hacia arriba de `w`, de cinco a cien kilómetros a
   * sotavento, dan la longitud de onda; y lo más fuerte de cada tramo de veinte
   * kilómetros, hasta dónde llega.
   */
  const inv = (await page.evaluate(() => globalThis.__oga.onda())).inversion;
  console.log(
    inv
      ? `  la inversión del día: base a ${Math.round(inv.base)} m, ${Math.round(inv.grosor)} m de grosor, ${inv.salto.toFixed(1)} K de salto`
      : "  la inversión del día: ninguna",
  );
  for (const c of comparados) {
    const w = vientoDe(c.metar);
    const v = vector(w);
    const alturas = inv
      ? [Math.round(inv.base - 300), Math.round(inv.base), Math.round(inv.base + inv.grosor / 2), Math.round(cima.h - 700)]
      : [1200, Math.round(cima.h - 700)];
    for (const [nombre, conInv] of [["con la inversión", inv], ["sin inversión", null]]) {
      if (!inv && conInv === null && nombre === "con la inversión") continue;
      const pts = [];
      for (const alto of alturas) for (let s = -20000; s <= 120000; s += 250) pts.push([cima.x + c.d.x * s, cima.z + c.d.z * s, alto, s]);
      const r = await page.evaluate(
        ([cx, cz, vx, vz, nn, pts, conInv]) => {
          const o = globalThis.__oga;
          const con = pts.map(([x, z, h]) => [x, z, h, h - o.suelo(x, z)]);
          const onda = o.ondaConViento(cx, cz, vx, vz, nn, con, conInv);
          const sinFundir = o.ondaConViento(cx, cz, vx, vz, nn, con.map(([x, z, h]) => [x, z, h, 1e6]), conInv);
          return { ...onda, w: sinFundir.w };
        },
        [cima.x, cima.z, v.x, v.z, n, pts, conInv],
      );
      console.log(
        `  ${c.nombre}, ${nombre}: la cuenta, ${r.ms.toFixed(0)} ms · lo más cerca de hacer rotor, ${r.masFuerte.cuanto.toFixed(2)} de la crítica, ` +
          `a ${((((r.masFuerte.x - cima.x) * c.d.x + (r.masFuerte.z - cima.z) * c.d.z)) / 1000).toFixed(1)} km a lo largo del viento`,
      );
      /*
       * **La capa de abajo** (H261): su Froude, lo más que sube la inversión
       * contra la isla, `U²/2g'`, hasta dónde llega y la altura crítica de
       * los pasos; y el salto hidráulico más alto que se queda de pie a
       * sotavento de un paso que cruza en crítico. Ver «El bloqueo de la capa
       * de abajo» en `src/flight/ondas.ts`.
       */
      if (r.capa) {
        const k = r.capa;
        console.log(
          `    la capa de abajo: F = ${k.froude.toFixed(2)} · U²/2g' = ${Math.round(k.subida)} m · llega a ${Math.round(k.llega)} m · ` +
            `pasos en crítico de ${Math.round(k.critica)} a ${Math.round(k.llega)} m`,
        );
        const j = r.salto;
        const sj = (j.x - cima.x) * c.d.x + (j.z - cima.z) * c.d.z;
        const lj = -(j.x - cima.x) * c.d.z + (j.z - cima.z) * c.d.x;
        console.log(
          j.froude > 0
            ? `    el salto más alto: de ${Math.round(j.alto)} m a ${Math.round(j.conjugada)} m de capa, la lámina con F = ${j.froude.toFixed(2)}, ` +
                `tras un paso de ${Math.round(j.cresta)} m, a ${(sj / 1000).toFixed(1)} km de la cima a lo largo del viento y ${(lj / 1000).toFixed(1)} de lado, ` +
                `con el suelo a ${Math.round(await page.evaluate(([x, z]) => globalThis.__oga.suelo(x, z), [j.x, j.z]))} m`
            : "    ningún salto: ningún paso entre la altura crítica y donde llega la capa",
        );
        /*
         * **Lo que sacude** (H262): el del salto más alto, σ_w y lo largo que
         * es, y en la línea del viento por la cima, cuántos puntos sacude el
         * salto y lo más fuerte. Ver `sacudeElSalto` en `src/flight/ondas.ts`.
         */
        const sacuden = r.sacudeElSalto.map((sg, i) => ({ sg, alto: pts[i][2], s: pts[i][3] })).filter((p) => p.sg > 0);
        console.log(
          `    lo que sacude: el salto más alto, σ_w ${(j.sacude ?? 0).toFixed(2)} m/s a lo largo de ${((j.largo ?? 0) / 1000).toFixed(1)} km · ` +
            `en la línea por la cima, ${sacuden.length} de ${pts.length} puntos` +
            (sacuden.length
              ? `, hasta σ_w ${Math.max(...sacuden.map((p) => p.sg)).toFixed(2)} m/s, de ${(Math.min(...sacuden.map((p) => p.s)) / 1000).toFixed(1)} a ` +
                `${(Math.max(...sacuden.map((p) => p.s)) / 1000).toFixed(1)} km a lo largo del viento, a ${[...new Set(sacuden.map((p) => p.alto))].join(", ")} m`
              : ""),
        );
      }
      /*
       * **Por qué no sale el rotor**: la amplitud de la presión de la onda en
       * el suelo partida por la crítica, en cada punto a sotavento de la
       * línea, en tierra y en el mar (en el juego solo cuenta en tierra).
       */
      const suelo = [];
      for (let s = -20000; s <= 120000; s += 500) suelo.push([cima.x + c.d.x * s, cima.z + c.d.z * s, s]);
      const rr = await page.evaluate(
        ([cx, cz, vx, vz, nn, pts, conInv]) => {
          const o = globalThis.__oga;
          const con = pts.map(([x, z]) => [x, z, o.suelo(x, z) + 10, 10]);
          const r = o.rotorConViento(cx, cz, vx, vz, nn, con, conInv);
          const nivel = o.lenticulares().nivel;
          return { cerca: r.cerca, presion: r.presion, critica: r.critica, tierra: pts.map(([x, z]) => o.suelo(x, z) > nivel + 0.5) };
        },
        [cima.x, cima.z, v.x, v.z, n, suelo, conInv],
      );
      const porTramo = [];
      for (let a = -20000; a < 120000; a += 20000) {
        const idx = suelo.map((p, i) => i).filter((i) => suelo[i][2] >= a && suelo[i][2] < a + 20000 && Number.isFinite(rr.cerca[i]));
        const m = (f) => {
          const v = idx.filter(f).map((i) => rr.cerca[i]);
          return v.length ? Math.max(...v).toFixed(2) : "—";
        };
        porTramo.push(`${a / 1000}…${(a + 20000) / 1000}: tierra ${m((i) => rr.tierra[i])} mar ${m((i) => !rr.tierra[i])}`);
      }
      console.log(`    rotor, Δp/ρ partida por la crítica (${rr.critica.toFixed(1)} m²/s²) a sotavento en la línea: ${porTramo.join(" · ")}`);
      /*
       * Y bajo el tren, también en el mar y lejos de la isla, donde el criterio
       * no mira: la mitad de lo que va del valle a la cresta de la presión de
       * la onda en el suelo, en ventanas de seis kilómetros, partida por la
       * misma crítica.
       */
      const bajoElTren = [];
      for (let a = -20000; a < 120000; a += 20000) {
        let m = 0;
        for (let b = a; b < a + 20000; b += 1000) {
          const v = suelo.map((p, i) => i).filter((i) => suelo[i][2] >= b && suelo[i][2] < b + 6000).map((i) => rr.presion[i]).filter(Number.isFinite);
          if (v.length > 2) m = Math.max(m, (Math.max(...v) - Math.min(...v)) / 2);
        }
        bajoElTren.push(`${a / 1000}…${(a + 20000) / 1000}: ${(m / rr.critica).toFixed(2)}`);
      }
      console.log(`    bajo el tren, la mitad de valle a cresta de la presión en el suelo, partida por la crítica: ${bajoElTren.join(" · ")}`);
      for (const alto of alturas) {
        // Sin fundir hacia el suelo: el tren entero, también sobre la isla.
        const fila = pts
          .map((p, i) => ({ s: p[3], w: r.w[i], eta: r.eta[i], sube: r.subida?.[i] ?? r.eta[i] }))
          .filter((_, i) => pts[i][2] === alto);
        const cruces = [];
        for (let i = 1; i < fila.length; i++) {
          const a = fila[i - 1];
          const b = fila[i];
          if (a.s >= 5000 && b.s <= 100000 && a.w < 0 && b.w >= 0) cruces.push(a.s + ((b.s - a.s) * -a.w) / (b.w - a.w));
        }
        const lambdas = cruces.slice(1).map((x, i) => x - cruces[i]);
        const mediana = lambdas.length ? lambdas.slice().sort((x, y) => x - y)[lambdas.length >> 1] : NaN;
        const tramos = [];
        for (let a = -20000; a < 120000; a += 20000) {
          const t = fila.filter((f) => f.s >= a && f.s < a + 20000);
          tramos.push(
            `${a / 1000}…${(a + 20000) / 1000}: w ±${Math.max(...t.map((f) => Math.abs(f.w))).toFixed(2)} η ±${Math.round(Math.max(...t.map((f) => Math.abs(f.eta))))}` +
              ` (con la capa amontonada, de ${Math.round(Math.min(...t.map((f) => f.sube)))} a +${Math.round(Math.max(...t.map((f) => f.sube)))})`,
          );
        }
        console.log(
          `    a ${alto} m: ${cruces.length} crestas de 5 a 100 km, λ mediana ${(mediana / 1000).toFixed(1)} km` +
            (lambdas.length ? ` (de ${(Math.min(...lambdas) / 1000).toFixed(1)} a ${(Math.max(...lambdas) / 1000).toFixed(1)})` : "") +
            `\n      ${tramos.join(" · ")}`,
        );
      }
    }
  }
  if (process.env.OGA_SOLO_TREN) {
    await page.close();
    throw new Error("solo el tren");
  }

  // A sotavento del Teide: el viento cuyo punto más cercano a hacer rotor cae en su estela; si ninguno, el más cercano.
  const delTeide = comparados.filter((c) => c.s >= 0 && c.s <= 30000 && Math.abs(c.lado) <= 5000);
  const elegido = (delTeide.length ? delTeide : comparados).reduce((a, b) => (b.cuanto > a.cuanto ? b : a));
  console.log(`  se vuela con ${elegido.nombre}`);
  if (elegido.metar !== PARTE) {
    await page.close();
    page = await abrir(elegido.metar);
  }

  /*
   * **El vuelo**: la avioneta por la línea del viento que pasa por la cima,
   * a sotavento del Teide, de cuatro a treinta kilómetros, por debajo de la
   * cumbre y trescientos metros por encima de lo más alto del suelo de la
   * línea, con el piloto automático y el reloj a ×8.
   */
  const d = elegido.d;
  const centro = { x: cima.x, z: cima.z };
  const desde = 4000;
  const hasta = 30000;
  const alto = await page.evaluate(
    ([cx, cz, dx, dz, desde, hasta]) => {
      const o = globalThis.__oga;
      let max = 0;
      for (let s = desde; s <= hasta; s += 250) max = Math.max(max, o.suelo(cx + dx * s, cz + dz * s));
      return max;
    },
    [centro.x, centro.z, d.x, d.z, desde, hasta],
  );
  const ALTO = Math.min(cima.h - 200, Math.max(1500, Math.round(alto + 300)));
  console.log(`  el vuelo, a ${ALTO} m (lo más alto del suelo en la línea: ${Math.round(alto)} m)`);
  await ponerEnMarcha(page);
  await page.evaluate(
    ([x, z, dx, dz, a]) => {
      const o = globalThis.__oga;
      o.colocar(x, a, z, 50, Math.atan2(dx, -dz));
      o.pilotoAutomatico(true);
      o.ponerVentanillaAlt?.(a / 0.3048);
    },
    [centro.x + d.x * desde, centro.z + d.z * desde, d.x, d.z, ALTO],
  );
  await gasQueSostiene(page);
  const vuelo = await page.evaluate(
    async ([cx, cz, dx, dz, hasta]) => {
      const o = globalThis.__oga;
      o.acelerar(8);
      const muestras = [];
      for (let i = 0; i < 1400; i++) {
        await new Promise((r) => setTimeout(r, 250));
        const e = o.estado();
        const p = e.position;
        const s = (p.x - cx) * dx + (p.z - cz) * dz;
        const onda = o.onda();
        muestras.push({
          s,
          y: p.y,
          sobre: p.y - o.suelo(p.x, p.z),
          rotor: onda.rotorAhora,
          meneo: onda.meneo,
          onda: onda.subeAhora,
          ladera: o.ladera().subeAhora,
          vs: e.velocity.y,
          listo: onda.listo,
          cuanto: onda.rotorMasFuerte.cuanto,
        });
        if (s > hasta) break;
      }
      o.acelerar(1);
      return muestras;
    },
    [centro.x, centro.z, d.x, d.z, hasta],
  );
  const listas = vuelo.filter((m) => m.listo);
  console.log(`  ${vuelo.length} muestras, ${listas.length} con la onda lista; lo más cerca del rotor en el campo del juego: ${(listas.at(-1)?.cuanto ?? 0).toFixed(2)}`);
  for (let a = desde; a < hasta; a += 2500) {
    const t = listas.filter((m) => m.s >= a && m.s < a + 2500);
    if (!t.length) continue;
    const max = (k) => Math.max(...t.map((m) => m[k]));
    const min = (k) => Math.min(...t.map((m) => m[k]));
    const media = (k) => t.reduce((x, m) => x + m[k], 0) / t.length;
    const dt = Math.sqrt(t.reduce((x, m) => x + (m.vs - media("vs")) ** 2, 0) / t.length);
    console.log(
      `    ${(a / 1000).toFixed(1).padStart(5)} a ${((a + 2500) / 1000).toFixed(1).padStart(4)} km: ` +
        `rotor σ_w ${max("rotor").toFixed(2)} · meneo ${min("meneo").toFixed(2)} a ${max("meneo").toFixed(2)} m/s · ` +
        `onda ${min("onda").toFixed(2)} a ${max("onda").toFixed(2)} · ladera ${min("ladera").toFixed(2)} a ${max("ladera").toFixed(2)} · ` +
        `avión ${media("vs").toFixed(2)} ± ${dt.toFixed(2)} m/s en vertical · ${Math.round(media("sobre"))} m sobre el suelo`,
    );
  }
  if (!listas.length) {
    console.log("  ✗ la onda no llegó a estar lista");
    fallos++;
  }
  await page.close();
} catch (e) {
  if (!(e instanceof Error && e.message === "solo el tren")) throw e;
} finally {
  await navegador?.close();
  await server.close();
}
for (const e of errores) console.log(`  ERROR: ${e}`);
if (errores.length) fallos++;
console.log(fallos ? `\n  ${fallos} fallos\n` : "\n  ✓ hecho\n");
process.exit(fallos ? 1 : 0);

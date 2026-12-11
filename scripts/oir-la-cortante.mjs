/**
 * **La cortante de viento, volada** (ADR 0027, enmienda H244), a tiempo real:
 *
 *   node scripts/oir-la-cortante.mjs <carpeta> [escenario] [tramo] [avion]
 *
 * El ejercicio de la cortante con el JAZ 90: el reventón puesto a tres
 * kilómetros del umbral, y el avión configurado en una final de tres grados a
 * seis kilómetros, a su velocidad de aproximación. Baja por la senda y se mete
 * en el reventón: primero viento de cara, después la descendente y el de cola.
 * La caja del modo 7 tiene que avisar entre 10 y 1.500 ft, con el F medio por
 * encima de 0,13; al oírla el banco hace la maniobra de escape —gas a fondo, la
 * nariz a quince grados y sin tocar el tren ni los flaps— y el juego tiene que
 * dar la frustrada por hecha y felicitarla.
 *
 * Cada décima de segundo apunta la distancia al umbral, la altura, la
 * velocidad, el ritmo, el viento del reventón —de cola y vertical— y el F medio
 * de la caja, y al final el registro de cantos y lo que se le pidió a la
 * máquina, con su recuento. Los cantos esperan su toma: sin ella no se piden
 * («sin grabar, no se pide»), y eso es lo que el banco ve. Con `OGA_GPU=1`, con
 * la tarjeta de verdad. El puerto, `OGA_PUERTO`.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const SALIDA = process.argv[2] ?? "capturas-cortante";
const ESCENARIO = process.argv[3] ?? "gran-canaria";
const TRAMO = process.argv[4] ?? "taguato";
const AVION = process.argv[5] ?? "jaz-90";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5695);
const CON_GPU = process.env.OGA_GPU === "1";
mkdirSync(SALIDA, { recursive: true });
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, watch: null },
  logLevel: "error",
});
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: [
    ...(CON_GPU
      ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
      : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]),
    "--autoplay-policy=no-user-gesture-required",
  ],
});

const resultados = [];
const comprobar = (nombre, ok, detalle = "") => {
  resultados.push({ nombre, ok: !!ok });
  console.log(`  ${ok ? "✓" : "✗"} ${nombre}${detalle ? `  —  ${detalle}` : ""}`);
};

let codigo = 0;
try {
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 800 }, locale: "es-PY" });
  const page = await contexto.newPage();
  page.on("pageerror", (e) => console.log("  ERROR:", e.message.slice(0, 200)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(
    `${BASE}/?escenario=${ESCENARIO}&hora=12&avion=${AVION}&tramo=${TRAMO}&ejercicio=cortante&meteo=&viento=000/00`,
  );
  await page.waitForFunction(() => globalThis.__oga?.estado?.() && globalThis.__oga?.aeronave?.().deVerdad, null, {
    timeout: 180000,
  });
  await pausa(6000);
  const tarjeta = await page.evaluate(() => {
    const gl = globalThis.__oga.pintor().getContext();
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "sin nombre";
  });
  console.log(`\n  tarjeta: ${tarjeta}, ${ESCENARIO}, tramo ${TRAMO}, avión ${AVION}`);

  const vuelo = await page.evaluate(async () => {
    const o = globalThis.__oga;
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const acota = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const PIE = 0.3048;
    const TRES = Math.tan((3 * Math.PI) / 180);
    // El reventón lo pone el ejercicio en su primer paso en el aire.
    for (let i = 0; i < 100 && !o.cortante().centro; i++) await espera(100);
    const centro = o.cortante().centro;
    const umbral = o.puntoDeFinal(0);
    const t = o.puntoDeFinal(6000);
    const cota = o.cotaDePistaDeAhora(umbral.x, umbral.z);
    const a = o.avion();
    const vapp = a.aproximacion ?? 70;
    let escape = false;
    const alUmbral = () => {
      const p = o.estado().position;
      return Math.hypot(p.x - umbral.x, p.z - umbral.z);
    };
    const piloto = (c) => {
      const s = o.estado();
      const at = o.actitud();
      c.engineOn = true;
      c.brakes = 0;
      c.rudder = 0;
      c.aileron = acota(-1.6 * at.alabeo - 0.3 * s.rollRate, -0.6, 0.6);
      // Configurado para aterrizar, y así se queda: la maniobra de escape no toca el tren ni los flaps.
      o.pedirFlaps(1);
      o.pedirTren(true);
      if (escape) {
        // Gas a fondo y la nariz a quince grados, menos si la velocidad se va por debajo de la de referencia menos quince nudos.
        c.throttle = 1;
        const quiero = s.airspeed < vapp - 7.7 ? 0.17 : 0.26;
        c.elevator = acota(3 * (quiero - at.cabeceo) - 1.2 * s.pitchRate, -1, 1);
        return;
      }
      // Por la senda de tres grados al umbral, a la de referencia.
      const alto = s.position.y - cota;
      const senda = alUmbral() * TRES + 15;
      const ritmo = -s.airspeed * TRES + 0.08 * (senda - alto);
      c.throttle = acota(0.45 + 0.08 * (vapp - s.airspeed) + 0.05 * (ritmo - s.verticalSpeed), 0.05, 1);
      const quiero = acota(0.03 + 0.04 * (ritmo - s.verticalSpeed), -0.12, 0.15);
      c.elevator = acota(3 * (quiero - at.cabeceo) - 1.2 * s.pitchRate, -1, 1);
    };
    /*
     * **Configurado de verdad antes de soltarlo**: el tren y los flaps tardan
     * en salir, y el avión se sujeta en su sitio mientras tanto. Soltado a la
     * de aproximación con los flaps aún a 0,07 —tres colocaciones de 400 ms—,
     * el JAZ 90 iba casi limpio a 114 nudos: «caution terrain», «stall, stall»
     * y la bocina del tren en los primeros doce segundos, que el juego no da
     * nunca, porque su ejercicio empieza limpio y a la del circuito.
     */
    for (let i = 0; i < 300; i++) {
      o.pedirTren(true);
      o.pedirFlaps(1);
      o.pilotar(piloto);
      o.colocar(t.x, cota + 6000 * TRES + 15, t.z, vapp, t.h);
      await espera(400);
      if (i >= 2 && o.controles().tren >= 0.99 && o.controles().flaps >= 0.99) break;
    }
    o.colocar(t.x, cota + 6000 * TRES + 15, t.z, vapp, t.h);
    const desde = o.cantados().length;
    const desdeMaquina = o.maquina().length;
    const muestras = [];
    const t0 = performance.now();
    const muestra = (que) => {
      const s = o.estado();
      const k = o.cortante();
      const v = s.velocity;
      const suelo = Math.hypot(v.x, v.z) || 1;
      muestras.push({
        t: +((performance.now() - t0) / 1000).toFixed(2),
        que,
        lejos: Math.round(alUmbral()),
        pies: Math.round((s.position.y - cota) / PIE),
        kt: Math.round(s.airspeed * 1.94384),
        fpm: Math.round((s.verticalSpeed / PIE) * 60),
        cola: +((k.reventon.x * v.x + k.reventon.z * v.z) / suelo).toFixed(1),
        sube: +k.reventon.y.toFixed(1),
        f: k.media === null ? null : +k.media.toFixed(3),
        puesta: k.puesta,
        avisos: k.avisos,
        tren: +o.controles().tren.toFixed(2),
        flaps: +o.controles().flaps.toFixed(2),
        cantos: o.cantados().length - desde,
        enTierra: s.onGround,
      });
    };
    // Por la senda hasta que avisa la caja, o hasta los 50 ft.
    for (let i = 0; i < 1500 && o.cortante().avisos === 0 && !o.estado().onGround; i++) {
      muestra("senda");
      if ((o.estado().position.y - cota) / PIE < 50) break;
      await espera(100);
    }
    // La maniobra de escape, treinta segundos.
    escape = true;
    for (let i = 0; i < 300 && !o.estado().onGround; i++) {
      muestra("escape");
      await espera(100);
    }
    o.pilotar(null);
    return {
      centro,
      umbral,
      vapp,
      muestras,
      cantados: o.cantados().slice(desde),
      maquina: o.maquina().slice(desdeMaquina),
    };
  });
  writeFileSync(`${SALIDA}/cortante-${AVION}-${ESCENARIO}-${TRAMO}.json`, JSON.stringify(vuelo, null, 1));
  console.log(`    traza: ${SALIDA}/cortante-${AVION}-${ESCENARIO}-${TRAMO}.json`);
  {
    const m = vuelo.muestras;
    const delCentro = vuelo.centro
      ? Math.round(Math.hypot(vuelo.centro.x - vuelo.umbral.x, vuelo.centro.z - vuelo.umbral.z))
      : null;
    comprobar("el ejercicio pone el reventón a tres kilómetros del umbral", delCentro !== null && Math.abs(delCentro - 3000) < 50, `a ${delCentro} m`);
    const antes = m.filter((x) => x.que === "senda");
    const cara = antes.reduce((p, x) => (x.cola < p.cola ? x : p), antes[0] ?? { cola: 0, lejos: 0 });
    const baja = m.reduce((p, x) => (x.sube < p.sube ? x : p), m[0] ?? { sube: 0, lejos: 0 });
    const cola = m.reduce((p, x) => (x.cola > p.cola ? x : p), m[0] ?? { cola: 0, lejos: 0 });
    comprobar(
      "primero viento de cara, después la descendente, después viento de cola",
      cara.cola < -5 && baja.sube < -2 && cola.cola > 3 && cara.lejos > baja.lejos && baja.lejos >= cola.lejos,
      `cara ${cara.cola} m/s a ${cara.lejos} m; baja ${baja.sube} m/s a ${baja.lejos} m; cola ${cola.cola} m/s a ${cola.lejos} m`,
    );
    const aviso = m.find((x) => x.avisos > 0);
    comprobar(
      "la caja del modo 7 avisa entre 10 y 1.500 ft, con el F medio de 0,13 o más",
      aviso && aviso.pies > 10 && aviso.pies < 1500 && aviso.f >= 0.13,
      aviso ? `a ${aviso.pies} ft, ${aviso.lejos} m del umbral, ${aviso.kt} kt, F ${aviso.f}` : "no avisó",
    );
    const modo7 = vuelo.cantados.filter((c) => c.startsWith("modo 7:"));
    comprobar("una vez", modo7.length === 1, modo7.join(" | "));
    const ws = vuelo.cantados.filter((c) => c.startsWith("windshear, windshear, windshear"));
    comprobar(
      "y se pide el «windshear» con su explicación, o espera su toma",
      ws.length > 0 && ws.every((c) => /máquina|vuelo\.windshear|sin grabar/.test(c)),
      ws.join(" | "),
    );
    comprobar(
      "es un motivo de irse al aire, sin esperar a los mínimos",
      // El registro lleva detrás el estado del avión entre corchetes: «propone irse: cortante [114 kt IAS · …]».
      vuelo.cantados.some((c) => c.startsWith("propone irse: cortante ")) && aviso && aviso.pies > 200,
      aviso ? `a ${aviso.pies} ft` : "",
    );
    const fel = vuelo.cantados.filter((c) => /^going around/.test(c));
    comprobar("y la frustrada se reconoce y se felicita", fel.length === 1, fel.join(" | "));
    const escape = m.filter((x) => x.que === "escape");
    const masBajo = escape.reduce((p, x) => Math.min(p, x.pies), Infinity);
    const ultimo = escape[escape.length - 1];
    comprobar(
      "el escape sale del reventón subiendo, sin tocar el suelo",
      ultimo && !escape.some((x) => x.enTierra) && ultimo.pies > masBajo + 130,
      ultimo ? `lo más bajo ${masBajo} ft, al final ${ultimo.pies} ft y ${ultimo.kt} kt` : "",
    );
    comprobar(
      "sin tocar el tren ni los flaps",
      escape.every((x) => x.tren >= 0.99 && x.flaps >= 0.99),
      `${escape.filter((x) => x.tren < 0.99 || x.flaps < 0.99).length} muestras con algo cambiado`,
    );
    const pullUp = vuelo.cantados.filter((c) => /^(terrain|pull up|too low)/.test(c));
    console.log(`  recuento: ${m.length} muestras, ${modo7.length} aviso del modo 7, ${ws.length} cantos de windshear, ${fel.length} felicitación; avisos de terreno: ${pullUp.length}`);
    console.log("  registro de cantos:");
    for (const c of vuelo.cantados) console.log(`    ${c}`);
    console.log("  la máquina:");
    for (const c of vuelo.maquina) console.log(`    ${typeof c === "string" ? c : JSON.stringify(c)}`);
  }
  await page.screenshot({ path: `${SALIDA}/cortante-${AVION}-${ESCENARIO}-${TRAMO}.png` });
  console.log(`    foto: ${SALIDA}/cortante-${AVION}-${ESCENARIO}-${TRAMO}.png`);
} catch (e) {
  console.log("  ERROR del banco:", e?.message ?? e);
  codigo = 1;
} finally {
  await navegador.close();
  await server.close();
}
const fallos = resultados.filter((r) => !r.ok).length;
console.log(`\n  ${resultados.length - fallos} de ${resultados.length}`);
process.exit(codigo || (fallos ? 1 : 0));

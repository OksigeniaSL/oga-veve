/**
 * **La pista de hoy, que no es la de siempre**, en el navegador (H216, #95).
 *
 * Un vuelo de La Palma a Los Rodeos con viento del oeste: en La Palma no
 * cambia nada, y Los Rodeos, que opera por la 12 casi siempre, hoy opera por
 * la 30. El avión se pone en el aire a treinta kilómetros de Los Rodeos,
 * dentro del punto del ATIS y fuera de los diez de la otra cabecera, y se
 * mira lo que pasa: la tarjeta con el dibujo de la pista de hoy, lo que se
 * apunta y quién habla; y después, yendo igual a la 12, que pasa lo que ya
 * pasaba con la otra cabecera. En tres peldaños: el de abajo y el segundo, que se
 * cuentan con la instructora —aquí sin grabar, así que se apunta y no se
 * pide—, y el de cabina, donde no habla nadie más.
 *
 * Con `OGA_GPU=1`, la tarjeta de verdad; con `OGA_FOTOS=carpeta`, una foto de
 * la tarjeta en una tablet y otra en un teléfono apaisado.
 *
 * Uso: `OGA_PUERTO=5693 OGA_GPU=1 OGA_FOTOS=… node scripts/ver-la-pista-de-hoy.mjs`
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { ponerEnMarcha } from "./motor-del-banco.mjs";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const CON_GPU = process.env.OGA_GPU === "1";
const FOTOS = process.env.OGA_FOTOS ?? null;
if (FOTOS) mkdirSync(FOTOS, { recursive: true });

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, watch: null },
  logLevel: "error",
});
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: CON_GPU
    ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
    : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"],
});
const resultados = [];
const comprobar = (nombre, ok, detalle) => resultados.push({ nombre, ok: !!ok, detalle });
const traza = [];

/** Un vuelo en un peldaño y una pantalla. */
async function volar({ tramo, vista, foto }) {
  const [ancho, alto] = vista;
  const page = await navegador.newPage({
    viewport: { width: ancho, height: alto },
    locale: "es-PY",
    hasTouch: ancho < 1000,
  });
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(
    `${BASE}/?escenario=la-palma&hora=12&avion=jaz-20&tramo=${tramo}` +
      `&destino=tenerife-norte&viento=290/12`,
  );
  await page.waitForFunction(() => !!globalThis.__oga?.estado, null, { timeout: 120000 });
  await page.waitForTimeout(10000);
  await ponerEnMarcha(page);
  await page.waitForTimeout(1500);
  const renderer = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const e = gl?.getExtension("WEBGL_debug_renderer_info");
    return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : "?";
  });
  const v = await page.evaluate(async () => {
    const o = globalThis.__oga;
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const cabecera = o.cabeceraDe?.("tenerife-norte") ?? null;
    const p = o.puntoDeFinalDe(30000, "tenerife-norte");
    const umbral = o.puntoDeFinalDe(0, "tenerife-norte");
    const cota = o.cotaDePistaDeAhora(umbral.x, umbral.z);
    const antes = {
      cantados: o.cantados().length,
      instructor: o.dichoTodo().instructor.length,
      torre: o.dichoTodo().torre.length,
    };
    o.colocar(p.x, cota + 1200, p.z, 55, p.h);
    o.controles().engineOn = true;
    // Nivelado y a su velocidad, mientras se mira.
    o.pilotar((c) => {
      const s = o.estado();
      c.aileron = 0;
      c.rudder = 0;
      c.elevator = Math.max(-0.3, Math.min(0.3, -s.verticalSpeed * 0.06));
      c.throttle = Math.max(0, Math.min(1, 0.55 + (55 - s.airspeed) * 0.05));
    });
    const tarjetas = [];
    const t0 = performance.now();
    while (performance.now() - t0 < 4000) {
      await espera(250);
      const t = o.tarjeta();
      if (t) tarjetas.push(JSON.stringify(t));
    }
    return {
      cabecera,
      tarjetas: [...new Set(tarjetas)],
      cantados: o.cantados().slice(antes.cantados),
      instructor: o.dichoTodo().instructor.slice(antes.instructor),
      torre: o.dichoTodo().torre.slice(antes.torre),
      peldano: o.peldano?.() ?? null,
    };
  });
  // La foto, con la tarjeta todavía puesta.
  if (foto && FOTOS) await page.screenshot({ path: `${FOTOS}/${foto}.png` });
  /*
   * Hasta 25 s: lo que tarda como mucho una voz en estar lista (`ESPERA_A_SU_VOZ`
   * en `audio/turnos.ts`). El banco pone el avión en el aire de golpe y el pack de
   * voz puede no haber llegado; la frase espera su grabación fuera de la cola, y
   * con seis segundos el banco la daba por no pedida.
   */
  const deLaPista = (c) => /(?:^|\s)vuelo\.pistaDeHoy(?:[@~:]|$)/.test(c);
  for (let i = 0; i < 25; i++) {
    const ya = await page.evaluate(() => {
      const o = globalThis.__oga;
      return [...o.habladas(), ...o.bocaAhora().espera, ...o.cantados()];
    });
    if (ya.some(deLaPista)) break;
    await page.waitForTimeout(1000);
  }
  const despues = await page.evaluate(() => {
    const o = globalThis.__oga;
    o.pilotar(null);
    /*
     * Y lo que sonó y lo que espera turno, de la boca: una frase grabada que se
     * pide no deja rastro en los cantos, que solo apuntan la que no está
     * grabada (como el banco del cambio de modo, H210).
     */
    return {
      cantados: o.cantados(),
      instructor: o.dichoTodo().instructor,
      habladas: o.habladas(),
      espera: o.bocaAhora().espera,
      // Y si se cayó, con su motivo: para leerlo, no para darla por dicha.
      caidas: [...(o.descartadas?.() ?? []), ...(o.caducadas?.() ?? [])]
        .map((c) => (typeof c === "string" ? c : JSON.stringify(c)))
        .filter((c) => c.includes("pistaDeHoy")),
    };
  });
  /*
   * **Y si se va igual a la de siempre**: a seis kilómetros y medio de la 12,
   * en su final, bajando por la senda. Lo que tiene que pasar es lo que ya
   * pasaba: la pista en uso y, si se sigue, la orden de irse al aire.
   */
  const ala = await page.evaluate(async () => {
    const o = globalThis.__oga;
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    o.aterrizarPorLaOtraPunta("tenerife-norte");
    const umbral = o.puntoDeFinalDe(0, "tenerife-norte");
    const p = o.puntoDeFinalDe(6500, "tenerife-norte");
    const cota = o.cotaDePistaDeAhora(umbral.x, umbral.z);
    const planeo = o.planeo();
    const v = planeo.vref * 1.3;
    const todo0 = o.dichoTodo();
    const antes = { torre: todo0.torre.length, instructor: todo0.instructor.length };
    // A ×3, como el banco de la otra cabecera: seis kilómetros y medio son tres minutos de final.
    o.acelerar?.(3);
    o.colocar(p.x, cota + 360, p.z, v, p.h);
    o.controles().engineOn = true;
    o.pedirFlaps(1);
    const error = (a, b) => {
      let e = a - b;
      while (e > Math.PI) e -= 2 * Math.PI;
      while (e < -Math.PI) e += 2 * Math.PI;
      return e;
    };
    o.pilotar((c) => {
      const s = o.estado();
      const deseado = Math.atan2(umbral.x - s.position.x, -(umbral.z - s.position.z));
      const quiere = Math.max(-0.35, Math.min(0.35, error(deseado, s.heading) * 1.5));
      c.aileron = Math.max(-0.35, Math.min(0.35, (quiere - o.actitud().alabeo) * 1.6));
      c.rudder = 0;
      const sobre = s.position.y - cota;
      const u = Math.hypot(s.position.x - umbral.x, s.position.z - umbral.z);
      const quiereVs = Math.max(-8, Math.min(2, (u * Math.tan((3 * Math.PI) / 180) - sobre) * 0.1 - 4));
      c.elevator = Math.max(-0.3, Math.min(0.3, (quiereVs - s.verticalSpeed) * 0.08));
      c.throttle = Math.max(0, Math.min(1, 0.35 + (v - s.airspeed) * 0.05));
    });
    let mandado = false;
    const t0 = performance.now();
    while (performance.now() - t0 < 60000) {
      await espera(200);
      const s = o.estado();
      if (o.aproximacionManda()) mandado = true;
      if (mandado || s.position.y - cota < 40 || o.percance()) break;
    }
    // Lo que la orden dispara, que la boca va por turnos.
    await espera(9000);
    o.pilotar(null);
    o.acelerar?.(1);
    o.aterrizarPorLaOtraPunta(null);
    const todo = o.dichoTodo();
    return {
      // El rumbo de la final que se vuela: el de la 12 son 111° verdaderos.
      rumbo: Math.round(((p.h * 180) / Math.PI + 360) % 360),
      mandado,
      torre: todo.torre.slice(antes.torre),
      instructor: todo.instructor.slice(antes.instructor),
    };
  });
  await page.close();
  traza.push({ tramo, vista, renderer, ...v, alaDeSiempre: ala, errores });
  return {
    ...v,
    renderer,
    errores,
    ala,
    cantadosTodos: despues.cantados,
    instructorTodo: despues.instructor,
    bocaTodo: [...despues.habladas, ...despues.espera],
    caidas: despues.caidas,
  };
}

try {
  for (const caso of [
    { tramo: "guyrami", vista: [1180, 820], foto: "guyrami-tablet" },
    { tramo: "tuka", vista: [915, 412], foto: "tuka-telefono-tumbado" },
    { tramo: "taguato-ruvicha", vista: [1180, 820], foto: "cabina-tablet" },
  ]) {
    const v = await volar(caso);
    const nombre = `${caso.tramo} ${caso.vista.join("x")}`;
    const apunte = v.cantadosTodos.find((c) => c.startsWith("pista de hoy:"));
    comprobar(`${nombre}: se cuenta la pista de hoy de Los Rodeos, la 30 y no la 12`, apunte?.includes("tenerife-norte por la 30, no por la 12"), apunte ?? "nada");
    comprobar(
      `${nombre}: la tarjeta lleva el dibujo de la pista de hoy`,
      v.tarjetas.some((t) => t.includes("pista-de-hoy")),
      v.tarjetas.join(" | ") || "ninguna",
    );
    const pedida = [
      ...v.cantadosTodos.filter((c) => c.startsWith("vuelo.pistaDeHoy")),
      // Las habladas llevan su hora delante: «12.3s vuelo.pistaDeHoy».
      ...v.bocaTodo.filter((c) => /(?:^|\s)vuelo\.pistaDeHoy(?:[@~]|$)/.test(c)),
    ];
    const dicha = v.instructorTodo.filter((d) => JSON.stringify(d).includes("pistaDeHoy"));
    if (caso.tramo === "taguato-ruvicha")
      comprobar(`${nombre}: en el de cabina la instructora no lo cuenta`, pedida.length === 0 && dicha.length === 0, pedida.join(" | ") || "nada");
    else
      comprobar(
        `${nombre}: la instructora lo pide una vez (suena, espera turno o, sin grabar, se apunta)`,
        pedida.length === 1 || dicha.length === 1,
        pedida.join(" | ") || (dicha.length ? JSON.stringify(dicha) : "") || `nada · caídas: ${v.caidas.join(" | ") || "ninguna"}`,
      );
    const aLaDeSiempre = JSON.stringify([...v.ala.torre, ...v.ala.instructor]);
    comprobar(
      `${nombre}: yendo igual a la 12, la de siempre, pasa lo que ya pasaba: la pista en uso y la orden de irse al aire`,
      Math.abs(v.ala.rumbo - 111) < 10 && v.ala.mandado && /laOtraPunta|pistaEnUso|otra punta/i.test(aLaDeSiempre),
      `final con rumbo ${v.ala.rumbo}° · orden ${v.ala.mandado} · ${aLaDeSiempre.slice(0, 400)}`,
    );
    comprobar(`${nombre}: sin errores en la página`, v.errores.length === 0, v.errores.join(" | ") || "ninguno");
    comprobar(`${nombre}: con la tarjeta de verdad`, !CON_GPU || !/swiftshader/i.test(v.renderer), v.renderer);
  }
} finally {
  await navegador.close();
  await server.close();
}
if (FOTOS) writeFileSync(`${FOTOS}/traza.json`, JSON.stringify(traza, null, 2));
let mal = 0;
for (const r of resultados) {
  if (!r.ok) mal++;
  console.log(`  ${r.ok ? "✓" : "✗"} ${r.nombre}${r.detalle ? `\n      ${r.detalle}` : ""}`);
}
console.log(`\n  ${resultados.length - mal} de ${resultados.length}\n`);
process.exit(mal ? 1 : 0);

/**
 * **Empeñarse en llegar, y el plan decidido antes**, en el navegador (H219, #95).
 *
 * De Tenerife Sur a Los Rodeos con la capa del alisio a dos mil pies sobre el
 * Sur: el Sur, a 64 metros, queda debajo con su cielo, y Los Rodeos, a 632,
 * queda dentro de la nube, con la base por debajo de sus mínimos. Es el mar
 * de nubes de la cara norte, el día de cada invierno.
 *
 * Dos partes por peldaño y pantalla:
 *
 * 1. El avión en el aire a treinta kilómetros de Los Rodeos, dentro del punto
 *    del ATIS: la tarjeta del plan, lo que se apunta y quién habla.
 * 2. La final de Los Rodeos con el piloto del banco, que baja por la senda a
 *    su velocidad. A los mínimos no se ve la pista y se propone irse al aire;
 *    el banco se va. La frustrada tiene que felicitar que se cumplió lo
 *    decidido y la flecha pasar al alternativo, Tenerife Sur.
 *
 * Las frases nuevas no están grabadas: la voz se apunta y no se pide.
 *
 * Con `OGA_GPU=1`, la tarjeta de verdad; con `OGA_FOTOS=carpeta`, las fotos de
 * las dos tarjetas en una tablet y en un teléfono apaisado, y la traza.
 *
 * Uso: `OGA_PUERTO=5693 OGA_GPU=1 OGA_FOTOS=… node scripts/ver-decidido-antes.mjs`
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { ponerEnMarcha } from "./motor-del-banco.mjs";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const CON_GPU = process.env.OGA_GPU === "1";
const FOTOS = process.env.OGA_FOTOS ?? null;
const AVION = process.env.OGA_AVION ?? "jaz-20";
if (FOTOS) mkdirSync(FOTOS, { recursive: true });
/** La capa del alisio a dos mil pies sobre el Sur. */
const METAR = "GCTS 081200Z 03012KT 9999 BKN020 21/15 Q1019";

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
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 200)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(
    `${BASE}/?escenario=tenerife-sur&hora=12&avion=${AVION}&tramo=${tramo}` +
      `&destino=tenerife-norte&metar=${encodeURIComponent(METAR)}`,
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

  // ── 1. En el punto del ATIS ──────────────────────────────────────────
  const plan = await page.evaluate(async () => {
    const o = globalThis.__oga;
    const j = o.juegoParaTrazas();
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const p = o.puntoDeFinalDe(30000, "tenerife-norte");
    const umbral = o.puntoDeFinalDe(0, "tenerife-norte");
    const cota = o.cotaDePistaDeAhora(umbral.x, umbral.z);
    const antes = { cantados: o.cantados().length };
    o.colocar(p.x, cota + 1200, p.z, 55, p.h);
    o.controles().engineOn = true;
    o.pilotar((c) => {
      const s = o.estado();
      c.aileron = 0;
      c.rudder = 0;
      c.elevator = Math.max(-0.3, Math.min(0.3, -s.verticalSpeed * 0.06));
      c.throttle = Math.max(0, Math.min(1, 0.55 + (55 - s.airspeed) * 0.05));
    });
    const tarjetas = [];
    const textos = [];
    const t0 = performance.now();
    while (performance.now() - t0 < 4000) {
      await espera(250);
      const t = o.tarjeta();
      if (t) tarjetas.push(JSON.stringify(t));
      const x = document.querySelector(".senal")?.textContent?.replace(/\s+/g, " ").trim();
      if (x) textos.push(x);
    }
    return {
      // La base de la capa sobre Los Rodeos, la que mira la aproximación.
      techoSobreRodeos: j.techoSobre(j.elCampo("tenerife-norte")),
      ruta: o.rutaDelVuelo(),
      tarjetas: [...new Set(tarjetas)],
      textos: [...new Set(textos)],
      cantados: o.cantados().slice(antes.cantados),
    };
  });
  if (foto && FOTOS) await page.screenshot({ path: `${FOTOS}/${foto}-1-plan.png` });
  /*
   * **Y la voz del plan, antes de saltar a la final**: hasta 25 s, lo que tarda
   * como mucho una voz en estar lista (`ESPERA_A_SU_VOZ`). Con la frase ya
   * grabada no queda rastro en los cantos, y el salto a la final la dejaba
   * atrás antes de sonar: el banco la daba por no pedida (c140, 26 de 28). Se
   * mira en la boca, lo que sonó y lo que espera, y lo que se cae, con su motivo.
   */
  const delPlan = (c) => /(?:^|\s)vuelo\.decididoAntes(?:[@~:]|$)/.test(c);
  let vozDelPlan = [];
  for (let i = 0; i < 25; i++) {
    vozDelPlan = await page.evaluate(() => {
      const o = globalThis.__oga;
      return [...o.habladas(), ...o.bocaAhora().espera, ...o.cantados()];
    });
    if (vozDelPlan.some(delPlan)) break;
    await page.waitForTimeout(1000);
  }
  plan.voz = vozDelPlan.filter(delPlan);
  plan.caidas = await page.evaluate(() => {
    const o = globalThis.__oga;
    return [...(o.descartadas?.() ?? []), ...(o.caducadas?.() ?? [])]
      .map((c) => (typeof c === "string" ? c : JSON.stringify(c)))
      .filter((c) => c.includes("decididoAntes"));
  });
  await page.evaluate(() => globalThis.__oga.pilotar(null));

  // ── 2. La final de Los Rodeos, y la frustrada ─────────────────────────
  await page.evaluate(async () => {
    const o = globalThis.__oga;
    const j = o.juegoParaTrazas();
    const { mandosPara, memoriaNueva } = await import("/src/flight/piloto-automatico.ts");
    o.pilotoAutomatico?.(false);
    const a = j.aircraft;
    const p0 = o.puntoDeFinalDe(0, "tenerife-norte");
    const h = p0.h;
    const fx = Math.sin(h);
    const fz = -Math.cos(h);
    const cota = o.cotaDePistaDeAhora(p0.x, p0.z);
    const tan3 = Math.tan((3 * Math.PI) / 180);
    const v = a.approachSpeed;
    const d0 = 4500;
    const p = o.puntoDeFinalDe(d0, "tenerife-norte");
    o.colocar(p.x, cota + a.gearHeight + tan3 * (d0 + 300), p.z, v, h);
    const s0 = o.estado();
    s0.velocity.x = fx * v;
    s0.velocity.z = fz * v;
    s0.velocity.y = -v * tan3;
    o.controles().engineOn = true;
    o.pedirTren?.(true);
    o.pedirFlaps?.(1);
    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    const dif = (x, y) => {
      let d = x - y;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      return d;
    };
    let memoria = null;
    let reloj = null;
    let gas = 0.5;
    globalThis.__seFue = false;
    o.pilotar((c) => {
      const s = o.estado();
      /*
       * Lo que se propone a los mínimos: sin pista, al aire. Y se hace. Solo
       * eso: en una tirada el piloto del banco llegó lento a la puerta de los
       * quinientos pies, se fue por esa propuesta y no llegó a los mínimos.
       */
      if (!globalThis.__seFue && j.cantados.slice(-8).some((x) => x.startsWith("propone irse: sinPista")))
        globalThis.__seFue = true;
      const dx = p0.x - s.position.x;
      const dz = p0.z - s.position.z;
      const d = dx * fx + dz * fz;
      const y = -(dx * Math.cos(h) + dz * Math.sin(h));
      const q = s.orientation;
      const ala = Math.asin(-2 * (q.x * q.y + q.w * q.z));
      const camino = Math.atan2(s.velocity.x, -s.velocity.z);
      const porElSuelo = Math.hypot(s.velocity.x, s.velocity.z);
      const lejos = Math.max(150, 150 * (porElSuelo / 33) ** 2);
      const alaQuiere = clamp(2 * dif(h - Math.atan2(y, lejos), camino), -0.26, 0.26);
      c.aileron = clamp(3 * (alaQuiere - ala) - 0.6 * s.rollRate, -1, 1);
      c.rudder = 0;
      const actitud = o.actitud();
      if (globalThis.__seFue) {
        c.throttle = 1;
        c.elevator = clamp(0.06 * (8 - (actitud.cabeceo * 180) / Math.PI) - 0.5 * s.pitchRate, -1, 1);
        return;
      }
      const ahora = o.reloj();
      const paso = reloj === null ? 1 / 60 : Math.max(1 / 240, Math.min(0.1, ahora - reloj));
      reloj = ahora;
      const engancha = memoria === null;
      if (engancha) memoria = memoriaNueva();
      const m = mandosPara(
        {
          heading: s.heading,
          alabeo: actitud.alabeo,
          cabeceo: actitud.cabeceo,
          altitud: s.position.y,
          vertical: s.velocity.y,
          velocidad: (o.velocidadDeCabina?.() ?? 0) / 1.94384,
          gas,
          verdadera: s.airspeed,
          ritmoDeCabeceo: s.pitchRate,
          timon: engancha ? c.elevator : undefined,
          autoridadDelTimon: o.autoridadDelTimon?.(),
          amortiguaElMorro: o.amortiguaElMorro?.(),
          subeElAire: o.subeElAire?.() ?? 0,
          anguloSinSustentacion: o.anguloSinSustentacion?.(),
        },
        {
          rumbo: null,
          altitud: cota + a.gearHeight + tan3 * (d + 300),
          ritmo: -porElSuelo * tan3,
          velocidad: v,
        },
        paso,
        memoria,
      );
      c.elevator = m.elevator;
      if (m.throttle !== null) c.throttle = gas = m.throttle;
    });
  });
  const leer = () =>
    page.evaluate(() => {
      const o = globalThis.__oga;
      const j = o.juegoParaTrazas();
      const s = o.estado();
      const p0 = o.puntoDeFinalDe(0, "tenerife-norte");
      const cota = o.cotaDePistaDeAhora(p0.x, p0.z);
      return {
        metros: Math.round(s.position.y - cota - j.aircraft.gearHeight),
        kt: Math.round(o.velocidadDeCabina?.() ?? 0),
        enElSuelo: s.onGround,
        percance: !!o.percance?.(),
        cantados: j.cantados.length,
        texto: document.querySelector(".senal")?.textContent?.replace(/\s+/g, " ").trim() ?? "",
        tarjeta: JSON.stringify(o.tarjeta() ?? null),
        seFue: globalThis.__seFue,
      };
    });
  const final = [];
  const t0 = Date.now();
  let r = await leer();
  let vistos = r.cantados;
  let textoAntes = "";
  let fotoDeLaFrustrada = false;
  let tarjetaDeLaFrustrada = null;
  let subioTrasIrse = 0;
  /*
   * La tarjeta de la frustrada que se mira es la de **después** de irse: la de
   * la propuesta a los mínimos lleva el mismo dibujo, y la primera versión del
   * banco se quedaba con esa.
   */
  let cumplidoEn = null;
  while (Date.now() - t0 < 150000) {
    await page.waitForTimeout(150);
    r = await leer();
    const seg = ((Date.now() - t0) / 1000).toFixed(1);
    if (r.cantados > vistos) {
      const nuevos = await page.evaluate((n) => globalThis.__oga.juegoParaTrazas().cantados.slice(n), vistos);
      for (const c of nuevos) {
        final.push(`${seg} s ${r.metros} m ${r.kt} kt canto: ${c.slice(0, 160)}`);
        if (c.startsWith("decidido antes, cumplido") && cumplidoEn === null) cumplidoEn = Date.now();
      }
      vistos = r.cantados;
    }
    if (r.texto !== textoAntes) {
      textoAntes = r.texto;
      if (r.texto) final.push(`${seg} s ${r.metros} m tarjeta: «${r.texto.slice(0, 180)}» ${r.tarjeta.slice(0, 120)}`);
    }
    if (cumplidoEn !== null && r.tarjeta.includes("frustrada") && !tarjetaDeLaFrustrada) {
      tarjetaDeLaFrustrada = { texto: r.texto, tarjeta: r.tarjeta };
      if (foto && FOTOS && !fotoDeLaFrustrada) {
        fotoDeLaFrustrada = true;
        await page.screenshot({ path: `${FOTOS}/${foto}-2-frustrada.png` });
      }
    }
    if (r.seFue) subioTrasIrse = Math.max(subioTrasIrse, r.metros);
    if (r.enElSuelo || r.percance) break;
    if (tarjetaDeLaFrustrada) break;
    if (r.seFue && r.metros > 250 && (cumplidoEn === null ? true : Date.now() - cumplidoEn > 3000)) break;
  }
  // Lo que la frustrada dispara, que la boca va por turnos.
  await page.waitForTimeout(4000);
  const despues = await page.evaluate(() => {
    const o = globalThis.__oga;
    o.pilotar(null);
    return {
      cantados: o.cantados(),
      habladas: o.habladas?.() ?? [],
      espera: o.bocaAhora?.().espera ?? [],
      ruta: o.rutaDelVuelo(),
      instructor: o.dichoTodo().instructor,
    };
  });
  await page.close();
  const v = {
    tramo,
    vista,
    renderer,
    plan,
    final,
    tarjetaDeLaFrustrada,
    subioTrasIrse,
    seFue: r.seFue,
    enElSuelo: r.enElSuelo,
    rutaDespues: despues.ruta,
    cantados: despues.cantados,
    boca: [...despues.habladas, ...despues.espera],
    errores,
  };
  traza.push(v);
  return v;
}

try {
  for (const caso of [
    { tramo: "guyrami", vista: [1180, 820], foto: "guyrami-tablet" },
    { tramo: "tuka", vista: [915, 412], foto: "tuka-telefono-tumbado" },
    { tramo: "taguato-ruvicha", vista: [1180, 820], foto: "cabina-tablet" },
  ]) {
    const v = await volar(caso);
    const nombre = `${caso.tramo} ${caso.vista.join("x")}`;
    comprobar(
      `${nombre}: con la capa de hoy, Los Rodeos queda por debajo de sus mínimos (60 m)`,
      v.plan.techoSobreRodeos !== null && v.plan.techoSobreRodeos < 60,
      `base sobre Los Rodeos: ${v.plan.techoSobreRodeos} m · ruta ${JSON.stringify(v.plan.ruta)}`,
    );
    const apunte = v.cantados.find((c) => c.startsWith("decidido antes:"));
    comprobar(
      `${nombre}: el plan se decide antes de bajar, con Tenerife Sur de alternativo`,
      apunte?.includes("tenerife-norte bajo mínimos") && apunte.includes("a tenerife-sur"),
      apunte ?? "nada",
    );
    comprobar(
      `${nombre}: la tarjeta lleva el dibujo del plan`,
      v.plan.tarjetas.some((t) => t.includes("decidido-antes")),
      `${v.plan.tarjetas.join(" | ") || "ninguna"} · ${v.plan.textos.join(" | ")}`,
    );
    // Lo de la voz del plan cuenta una vez, se vea donde se vea.
    const pedida = [
      ...new Set([
        ...v.cantados.filter((c) => c.startsWith("vuelo.decididoAntes")),
        ...v.boca.filter((c) => /(?:^|\s)vuelo\.decididoAntes(?:[@~:]|$)/.test(c)),
        ...v.plan.voz,
      ].map((c) => c.replace(/^\d+(?:\.\d+)?s /, ""))),
    ];
    if (caso.tramo === "taguato-ruvicha")
      comprobar(`${nombre}: en el de cabina la instructora no lo cuenta`, pedida.length === 0, pedida.join(" | ") || "nada");
    else
      comprobar(
        `${nombre}: la instructora lo pide una vez (suena, espera turno o, sin grabar, se apunta)`,
        pedida.length === 1,
        pedida.join(" | ") || `nada · caídas: ${v.plan.caidas.join(" | ") || "ninguna"}`,
      );
    const propuesta = v.final.find((l) => l.includes("propone irse: sinPista"));
    comprobar(`${nombre}: a los mínimos no se ve la pista y se propone irse`, !!propuesta, propuesta ?? v.final.slice(-6).join(" ‖ "));
    const cumplido = v.cantados.find((c) => c.startsWith("decidido antes, cumplido:"));
    comprobar(
      `${nombre}: al irse, se cumple lo decidido y la flecha pasa a Tenerife Sur`,
      cumplido?.includes("a tenerife-sur") && v.rutaDespues?.desvio === "tenerife-sur" && v.rutaDespues?.flecha === "tenerife-sur",
      `${cumplido ?? "nada"} · ruta ${JSON.stringify(v.rutaDespues)}`,
    );
    // Sin letras en el de abajo, «¡Bien!» en el segundo y la frase entera del tercero en adelante.
    const seEspera = { guyrami: /^$/, tuka: /^¡Bien!$/, "taguato-ruvicha": /decidimos antes/ }[caso.tramo];
    comprobar(
      `${nombre}: la tarjeta de la frustrada, ya ido, felicita lo decidido`,
      v.tarjetaDeLaFrustrada && seEspera.test(v.tarjetaDeLaFrustrada.texto),
      JSON.stringify(v.tarjetaDeLaFrustrada),
    );
    const mins = v.plan.textos.find((x) => x.includes("Mínimos"));
    if (caso.tramo === "taguato-ruvicha")
      comprobar(`${nombre}: los mínimos con la cifra de la carta, 200 ft`, mins?.includes("Mínimos 200 ft"), mins ?? "nada");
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

/**
 * **El primer oficial que dice que no, oído en el juego** (#95, H196).
 *
 * Un reactor de dos pilotos, en el peldaño de cabina, vuela la final de la 12
 * de Los Rodeos **cuarenta nudos por encima de su velocidad de aproximación**:
 * llega a la puerta de los quinientos pies sin estabilizar. Se mira cuándo
 * dice el primer oficial «go around», si espera a la máquina —que ahí canta
 * «five hundred»— y qué pasa después:
 *
 * - `OGA_QUE=sigue`: quien vuela sigue. A los mínimos lo tiene que decir otra
 *   vez, y no más; y se toca como se toque, sin castigo nuevo.
 * - `OGA_QUE=se-va`: tras la primera llamada, gas a fondo y morro arriba. La
 *   tarjeta de la frustrada tiene que decir que se le escuchó.
 *
 * Vuela a tiempo real, con el piloto de la mesa del cruzado
 * (`ver-el-cruzado.mjs`): el automático del juego en la senda y en la
 * velocidad, aquí la de más. `OGA_AVION` (jaz-90), `OGA_GPU=1`, `OGA_PUERTO`,
 * `OGA_MOMENTOS=1`.
 *
 * Uso: `OGA_PUERTO=5693 OGA_GPU=1 OGA_QUE=sigue node scripts/ver-el-primer-oficial.mjs carpeta`
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const SALIDA = process.argv[2] ?? "capturas-primer-oficial";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const AVION = process.env.OGA_AVION ?? "jaz-90";
const QUE = process.env.OGA_QUE ?? "sigue";
const CON_GPU = process.env.OGA_GPU === "1";
const NOMBRE = `${AVION}-${QUE}`;
/** Lo que va de más en la final, nudos. */
const DE_MAS = Number(process.env.OGA_DE_MAS ?? 40);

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
  args: CON_GPU
    ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
    : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});

const resultados = [];
const comprobar = (nombre, ok, detalle = "") => {
  resultados.push({ nombre, ok: !!ok });
  console.log(`  ${ok ? "✓" : "✗"} ${nombre}${detalle ? `  —  ${detalle}` : ""}`);
};
const traza = [];
const apuntar = (linea) => {
  traza.push(linea);
  console.log(linea);
};

let codigo = 0;
try {
  console.log(`\n${NOMBRE}`);
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await contexto.newPage();
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 200)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(
    `${BASE}/?escenario=tenerife-norte&hora=12&leccion=aterrizaje&tramo=taguato-ruvicha&avion=${AVION}&meteo=&viento=000/00`,
  );
  await page.waitForFunction(() => globalThis.__oga?.estado?.() != null, null, { timeout: 180000 });
  await pausa(4000);
  if (process.env.OGA_MOMENTOS === "1") await page.evaluate(() => globalThis.__oga?.momentosSinGrabar?.(true));
  const renderer = await page.evaluate(() => {
    const g = globalThis.__oga.pintor?.().getContext?.();
    const e = g?.getExtension("WEBGL_debug_renderer_info");
    return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "¿?";
  });
  apuntar(`    tarjeta gráfica: ${renderer}`);

  // En la final, a seis kilómetros y en la senda, con lo de más puesto.
  await page.evaluate(
    async ({ deMas, que }) => {
      const o = globalThis.__oga;
      const j = o.juegoParaTrazas();
      const { mandosPara, memoriaNueva } = await import("/src/flight/piloto-automatico.ts");
      o.pilotoAutomatico?.(false);
      const a = j.aircraft;
      const p0 = o.puntoDeFinal(0);
      const h = p0.h;
      const fx = Math.sin(h);
      const fz = -Math.cos(h);
      const cota = (o.cotaDePistaDeAhora ?? o.cotaDePista)(p0.x, p0.z);
      const tan3 = Math.tan((3 * Math.PI) / 180);
      const v = a.approachSpeed + deMas * 0.514444;
      const d0 = 6000;
      const p = o.puntoDeFinal(d0);
      o.colocar(p.x, cota + a.gearHeight + tan3 * (d0 + 300), p.z, v, h);
      const s0 = o.estado();
      s0.velocity.x = fx * v;
      s0.velocity.z = fz * v;
      s0.velocity.y = -v * tan3;
      o.pedirTren(true);
      o.pedirFlaps(1);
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
        if (s.onGround) {
          c.throttle = 0;
          c.elevator = 0;
          c.aileron = 0;
          c.brakes = 0.6;
          return;
        }
        // Lo que dijo el primer oficial, en este mismo fotograma.
        if (que === "se-va" && !globalThis.__seFue && j.cantados.slice(-6).some((x) => x.startsWith("primer oficial, primera")))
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
          // Irse: gas a fondo y el morro a diez grados, sin tirón.
          c.throttle = 1;
          c.elevator = clamp(0.06 * (10 - (actitud.cabeceo * 180) / Math.PI) - 0.5 * s.pitchRate, -1, 1);
          return;
        }
        const ruedas = s.position.y - j.terrain.sampleHeight(s.position.x, s.position.z) - a.gearHeight;
        if (ruedas < 12) {
          /*
           * Posarla: gas fuera y bajando a dos metros por segundo, que rápido
           * como viene no hay recogida que no flote. Con uno por segundo el
           * JAZ 90 flotó la pista entera y siguió por el valle de detrás.
           */
          c.throttle = 0;
          c.elevator = clamp(0.12 * (-2 - s.verticalSpeed) - 0.4 * s.pitchRate, -1, 1);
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
    },
    { deMas: DE_MAS, que: QUE },
  );

  const leer = () =>
    page.evaluate(() => {
      const o = globalThis.__oga;
      const j = o.juegoParaTrazas();
      const s = o.estado();
      const p0 = o.puntoDeFinal(0);
      const cota = (o.cotaDePistaDeAhora ?? o.cotaDePista)(p0.x, p0.z);
      return {
        pies: Math.round((s.position.y - cota - j.aircraft.gearHeight) / 0.3048),
        kt: Math.round(o.velocidadDeCabina?.() ?? 0),
        fpm: Math.round((s.verticalSpeed / 0.3048) * 60),
        enElSuelo: s.onGround,
        cantados: j.cantados.length,
        texto: document.querySelector(".senal")?.textContent?.replace(/\s+/g, " ").trim() ?? "",
        seFue: globalThis.__seFue,
      };
    });
  const cantadosDesde = (n) => page.evaluate((n) => globalThis.__oga.juegoParaTrazas().cantados.slice(n), n);
  const t0 = Date.now();
  const seg = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(5);
  let r = await leer();
  let vistos = r.cantados;
  let textoAntes = "";
  let fotoDeLaPrimera = false;
  let fotoDeLaFrustrada = false;
  let tocoEn = null;
  const fin = Date.now() + 200000;
  while (Date.now() < fin) {
    await pausa(150);
    r = await leer();
    if (r.cantados > vistos) {
      for (const c of await cantadosDesde(vistos)) {
        if (/primer oficial|propone|go around|going around|five hundred|minimums|two hundred|one thousand|frustr/i.test(c))
          apuntar(`  ${seg()} s  ${String(r.pies).padStart(5)} ft  ${r.kt} kt  ${r.fpm} fpm  canto: ${c.slice(0, 140)}`);
      }
      vistos = r.cantados;
    }
    if (r.texto !== textoAntes) {
      textoAntes = r.texto;
      if (r.texto) apuntar(`  ${seg()} s  ${String(r.pies).padStart(5)} ft  tarjeta: «${r.texto.slice(0, 160)}»`);
    }
    if (!fotoDeLaPrimera && /primer oficial|first officer/i.test(r.texto)) {
      fotoDeLaPrimera = true;
      await page.screenshot({ path: `${SALIDA}/${NOMBRE}-1-primer-oficial.png` });
    }
    if (!fotoDeLaFrustrada && /escuch|listen|Bien hecho|Well done/i.test(r.texto)) {
      fotoDeLaFrustrada = true;
      await page.screenshot({ path: `${SALIDA}/${NOMBRE}-2-frustrada.png` });
    }
    if (r.enElSuelo && tocoEn === null) {
      tocoEn = Date.now();
      apuntar(`  ${seg()} s  toca tierra`);
    }
    if (tocoEn !== null && Date.now() - tocoEn > 8000) break;
    if (QUE === "se-va" && r.seFue && r.pies > 1200) break;
  }
  const todos = await page.evaluate(() => globalThis.__oga.juegoParaTrazas().cantados);
  const habladas = await page.evaluate(() => globalThis.__oga.habladas?.() ?? []);
  const maquina = await page.evaluate(() => globalThis.__oga.maquina?.() ?? []);
  apuntar("\n  la boca (quién habló, en orden):");
  for (const h of habladas.slice(-40)) apuntar(`    ${h}`);
  apuntar("  la máquina:");
  for (const m of maquina.slice(-30)) apuntar(`    ${m}`);
  const delPrimero = todos.filter((c) => c.startsWith("primer oficial"));
  const llamadas = delPrimero.map((c) => c.split(":")[0]);
  if (QUE === "sigue") {
    comprobar(
      "a la puerta sin estabilizar lo dice una vez, y otra a los mínimos, y no más",
      llamadas.length === 2 && /primera/.test(llamadas[0] ?? "") && /segunda/.test(llamadas[1] ?? ""),
      delPrimero.join(" | "),
    );
  } else {
    comprobar("lo dice una vez y, yéndose, no hay segunda", llamadas.length === 1 && /primera/.test(llamadas[0] ?? ""), delPrimero.join(" | "));
    comprobar("la frustrada de después dice que se le escuchó", fotoDeLaFrustrada && /escuch|listen/i.test(traza.join("\n")));
  }
  comprobar("con su voz grabada", delPrimero.every((c) => !/sin voz/.test(c)), delPrimero.join(" | "));
  // Y que suena de verdad: lo pedido puede caerse en la boca, por repetido o por la cola.
  const oidas = habladas.filter((h) => /cabina\.goAroundOrder/.test(h)).length;
  comprobar(
    "y la boca dice cada llamada",
    oidas === llamadas.length,
    `${oidas} «go around» en la boca para ${llamadas.length} llamadas`,
  );
  comprobar("la instructora no propone nada en el peldaño de cabina", !habladas.some((h) => /vuelo\.proponeIrse/.test(h)));
  comprobar("sin errores en la página", errores.length === 0, errores.join(" | "));
  await contexto.close();
} catch (e) {
  console.error(e);
  codigo = 1;
} finally {
  await navegador.close();
  await server.close();
}
writeFileSync(`${SALIDA}/${NOMBRE}-traza.txt`, traza.join("\n") + "\n");
const mal = resultados.filter((x) => !x.ok).length;
console.log(`\n${resultados.length - mal}/${resultados.length} bien`);
process.exit(mal || codigo ? 1 : 0);

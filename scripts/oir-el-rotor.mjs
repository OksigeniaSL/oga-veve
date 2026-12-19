/**
 * **A qué suena el rotor de cada helicóptero**, medido en el juego de verdad.
 *
 * Es el `oir-los-motores.mjs` de los helicópteros: el Super Puma y el UH-1H
 * —este, con `?avion=uh-1h`, solo en el servidor de desarrollo—, volando hacia
 * delante nivelados y bajando, y de cada vuelo se mide lo que sale por las
 * voces del rotor (`montarElRotor` en `audio.ts`), no lo que dice la receta:
 *
 * - **los golpes por segundo, en la onda**: la potencia del soplido del rotor,
 *   suavizada a dos milésimas, y su autocorrelación entre 40 y 250 ms. El
 *   retardo del primer pico es lo que hay entre dos palas. Con dos tercios de
 *   segundo de onda (`ruidosMuestras`) caben siete golpes del UH-1H y doce del
 *   Super Puma; con los 43 ms del analizador de siempre no cabía ni uno;
 * - **el contraste del golpe**, en decibelios: lo que va del 10 % más fuerte de
 *   esa potencia al 10 % más flojo. Un soplido liso da poco; un golpe seco,
 *   mucho. Es ruidoso: con el mismo golpe, dos tiradas del Super Puma dieron
 *   16,2 y 13,1 dB (enmienda H289 del ADR 0026). Vale para diferencias de más
 *   de tres decibelios;
 * - **el silbido de las turbinas**: el pico de su espectro y lo fuerte que
 *   suena.
 *
 * Y al lado, lo que el modelo de vuelo hacía de verdad —la velocidad, lo que
 * bajaba, el aire que cruzaba el disco y el avance— para saber que los mandos
 * llegan y en qué punto se midió: un «no golpea» solo vale si se bajaba.
 *
 * Se mide antes del bus, así que no cuenta el agachado de la mezcla cuando
 * habla alguien. Lo que importa son las diferencias, no el número absoluto.
 *
 * Uso: `OGA_PUERTO=5693 node scripts/oir-el-rotor.mjs [salida.json]`
 */
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5397);
const SALIDA = process.argv[2] ?? null;

const HELICOPTEROS = ["super-puma", "uh-1h"];
/**
 * A 28 m/s, unos 55 nudos: nivelado, bajando cuatro metros por segundo —donde
 * la estela del UH-1H pasa por su disco— y bajando siete —donde pasa la del
 * Super Puma, que lleva el doble de carga en el disco—.
 */
const VUELOS = [
  { nombre: "nivelado", adelante: 28, baja: 0 },
  { nombre: "bajando 4 m/s", adelante: 28, baja: 4 },
  { nombre: "bajando 7 m/s", adelante: 28, baja: 7 },
];

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false },
  logLevel: "warn",
});
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: [
    "--use-gl=angle",
    "--use-angle=gl",
    "--enable-unsafe-swiftshader",
    "--autoplay-policy=no-user-gesture-required",
  ],
});

/** Un vuelo y lo que suena en él. */
async function medir(page, vuelo) {
  return page.evaluate(async ({ adelante, baja }) => {
    const o = globalThis.__oga;
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const e = o.escenario();
    const x = e.runway.x;
    const z = e.runway.z;
    const rumbo = (e.runway.heading * Math.PI) / 180;
    // Alto y con holgura: bajando siete metros por segundo medio minuto no debe llegar al suelo.
    o.colocar(x, o.sueloDeVuelo(x, z) + 900, z, adelante, rumbo);
    const GRADO = Math.PI / 180;
    const b = { colectivo: o.helicoptero().estacionario, aprendido: 2, antes: o.reloj() };
    /*
     * **El piloto de `rotor.test.ts`**, en la estabilización de actitud —la del
     * peldaño `taguato`—: en la de estacionario el colectivo solo pide bajar
     * hasta cuatro metros por segundo (`SUBE_EN_ESTACIONARIO`), y el Super Puma
     * tiene que bajar siete. El cíclico lleva la velocidad con el cabeceo y deja
     * las alas a nivel; el colectivo, lo que se baja.
     */
    o.pilotar((c) => {
      const s = o.estado();
      const h = o.helicoptero();
      const ahora = o.reloj();
      const dt = Math.min(0.1, Math.max(0, ahora - b.antes));
      b.antes = ahora;
      c.engineOn = true;
      const falta = adelante - s.airspeed;
      b.aprendido = Math.max(-20, Math.min(20, b.aprendido - 0.15 * falta * dt));
      const quiere = Math.max(-20, Math.min(15, b.aprendido - 0.8 * falta)) * GRADO;
      c.elevator = Math.max(-1, Math.min(1, (quiere - h.actitud.cabeceo) * 3));
      c.aileron = Math.max(-1, Math.min(1, -h.actitud.alabeo * 3));
      c.rudder = 0;
      const sobra = -baja - s.verticalSpeed;
      b.colectivo = Math.max(0, Math.min(1, b.colectivo + sobra * dt * 0.05));
      c.throttle = Math.max(0, Math.min(1, b.colectivo + 0.05 * sobra));
    });
    // Que se asiente: la velocidad, lo que se baja y las ganancias de la mezcla.
    const desde = o.reloj();
    while (o.reloj() - desde < 25) await espera(200);

    /** La potencia del soplido cada milésima, y de ella el ritmo y el contraste. */
    const analizar = (m) => {
      const paso = Math.round(m.fs / 1000);
      // Ocho milésimas: el soplido es ruido por debajo de 380 Hz, y con menos la potencia baila más que el golpe.
      const ancho = Math.round(m.fs * 0.008);
      const acum = new Float64Array(m.datos.length + 1);
      for (let i = 0; i < m.datos.length; i++) acum[i + 1] = acum[i] + m.datos[i] * m.datos[i];
      const env = [];
      for (let i = 0; i + ancho <= m.datos.length; i += paso) env.push((acum[i + ancho] - acum[i]) / ancho);
      const media = env.reduce((a, v) => a + v, 0) / env.length;
      const d = env.map((v) => v - media);
      const corr = [];
      for (let k = 0; k <= 250; k++) {
        let s = 0;
        for (let i = 0; i + k < d.length; i++) s += d[i] * d[i + k];
        corr[k] = s / (d.length - k);
      }
      let k = 40;
      for (let i = 40; i < 250; i++) if (corr[i] > corr[k]) k = i;
      // Si a la mitad también se parece, el pico era el de dos palas: se baja a la de una.
      for (;;) {
        const mitad = Math.round(k / 2);
        if (mitad - 3 < 40) break;
        let j = mitad - 3;
        for (let i = mitad - 3; i <= mitad + 3; i++) if (corr[i] > corr[j]) j = i;
        if (corr[j] < 0.6 * corr[k]) break;
        k = j;
      }
      let lag = null;
      if (k > 40 && k < 250) {
        const a = corr[k - 1];
        const c = corr[k + 1];
        const den = a - 2 * corr[k] + c;
        lag = k + (den !== 0 ? (0.5 * (a - c)) / den : 0);
      }
      const orden = [...env].sort((p, q) => p - q);
      const p10 = orden[Math.floor(0.1 * orden.length)];
      const p90 = orden[Math.floor(0.9 * orden.length)];
      return {
        golpesHz: lag ? 1000 / lag : null,
        contraste: p10 > 0 ? 10 * Math.log10(p90 / p10) : null,
        eficaz: media > 0 ? 10 * Math.log10(media) : null,
        // Cuánto se parece a sí mismo una pala después, de 0 a 1: si es poco, no hay ritmo.
        periodico: corr[0] > 0 && lag ? corr[Math.round(lag)] / corr[0] : 0,
      };
    };

    const filas = [];
    const ondas = [];
    let turbina = { pico: 0, db: [] };
    const fin = o.reloj() + 6;
    let n = 0;
    while (o.reloj() < fin) {
      const s = o.estado();
      const h = o.helicoptero();
      filas.push({
        velocidad: s.airspeed,
        vertical: s.verticalSpeed,
        flujo: h.flujo,
        avance: h.avance,
        golpe: h.sonido?.golpe ?? null,
        golpesHz: h.sonido?.golpesHz ?? null,
        turbinaHz: h.sonido?.turbinaHz ?? null,
        turbina: h.sonido?.turbina ?? null,
        rpm: h.rpm,
      });
      if (n % 4 === 2) {
        const m = o.ruidosMuestras("rotor");
        if (m) ondas.push(analizar(m));
        const esp = o.ruidosEspectro("rotorTurbina");
        if (esp) {
          let mejor = -Infinity;
          let donde = 0;
          esp.db.forEach((v, i) => {
            if (v > mejor) {
              mejor = v;
              donde = ((i + 0.5) * esp.fs) / 2 / esp.db.length;
            }
          });
          turbina.pico = donde;
          turbina.db.push(o.ruidos().medida.rotorTurbina);
        }
      }
      n++;
      await espera(150);
    }
    o.pilotar(null);
    const media = (xs) => {
      const v = xs.filter((x) => Number.isFinite(x));
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    };
    return {
      muestras: filas.length,
      ondas: ondas.length,
      velocidad: media(filas.map((f) => f.velocidad)),
      vertical: media(filas.map((f) => f.vertical)),
      flujo: media(filas.map((f) => f.flujo)),
      avance: media(filas.map((f) => f.avance)),
      rpm: media(filas.map((f) => f.rpm)),
      receta: {
        golpe: media(filas.map((f) => f.golpe)),
        golpesHz: media(filas.map((f) => f.golpesHz)),
        turbinaHz: media(filas.map((f) => f.turbinaHz)),
        turbina: media(filas.map((f) => f.turbina)),
      },
      onda: {
        // La mediana: una toma con una voz por medio no debe mover el ritmo.
        golpesHz: (() => {
          const v = ondas.map((w) => w.golpesHz).filter((x) => Number.isFinite(x)).sort((p, q) => p - q);
          return v.length ? v[Math.floor(v.length / 2)] : null;
        })(),
        golpesHzMinMax: [
          Math.min(...ondas.map((w) => w.golpesHz ?? Infinity)),
          Math.max(...ondas.map((w) => w.golpesHz ?? -Infinity)),
        ],
        contraste: media(ondas.map((w) => w.contraste)),
        eficaz: media(ondas.map((w) => w.eficaz)),
        periodico: media(ondas.map((w) => w.periodico)),
      },
      turbina: { pico: turbina.pico, db: media(turbina.db) },
      mundoCallado: o.sonido().mundoCallado,
      enElSuelo: o.estado().onGround,
    };
  }, vuelo);
}

const filas = [];
const f1 = (v, d = 1) => (v == null ? "—" : Number(v).toFixed(d));
try {
  for (const id of HELICOPTEROS) {
    const page = await navegador.newPage({ viewport: { width: 900, height: 600 } });
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message.slice(0, 160)));
    await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
    await page.goto(`${BASE}/?avion=${id}&tramo=taguato&hora=12&meteo=&viento=000/0`);
    await page.waitForFunction(() => globalThis.__oga?.helicoptero?.() != null && globalThis.__oga.ruidos?.(), null, {
      timeout: 180000,
    });
    // El primer gesto despierta el audio. En el cielo, no en el cuadro.
    await page.mouse.click(450, 160);
    await page.waitForFunction(() => globalThis.__oga.sonido().contexto === "running", null, { timeout: 20000 });
    // El suelo se asienta unos segundos después de abrir y recoloca la aeronave.
    await page.waitForTimeout(8000);
    const vuela = await page.evaluate(() => globalThis.__oga.helicoptero().ficha);
    // El instrumento tiene que ver lo que se busca: si el juego vuela otra ficha, no vale.
    if (vuela !== undefined && vuela !== id) throw new Error(`se pidió el ${id} y vuela el ${vuela}`);
    await page.evaluate(() => globalThis.__oga.ponerVista("chase"));
    for (const v of VUELOS) {
      const r = await medir(page, v);
      filas.push({ helicoptero: id, ficha: vuela ?? null, vuelo: v.nombre, ...r, errores: errores.length });
      console.log(
        `${id.padEnd(10)} ${v.nombre.padEnd(14)} va a ${f1(r.velocidad)} m/s bajando ${f1(-r.vertical)} m/s` +
          `  λ ${f1(r.flujo, 4)} μ ${f1(r.avance, 3)}  ${f1(r.rpm, 0)} rpm` +
          `${r.mundoCallado ? "  ¡MUNDO CALLADO!" : ""}${r.enElSuelo ? "  ¡EN EL SUELO!" : ""}`,
      );
      console.log(
        `   receta: golpe ${f1(r.receta.golpe, 3)}  ${f1(r.receta.golpesHz, 2)} golpes/s  turbina ${f1(r.receta.turbinaHz, 0)} Hz a ${f1(r.receta.turbina, 3)}`,
      );
      console.log(
        `   onda (${r.ondas}): ${f1(r.onda.golpesHz, 2)} golpes/s (${r.onda.golpesHzMinMax.map((x) => f1(x, 2)).join("–")})` +
          `  periódica ${f1(r.onda.periodico, 2)}  contraste ${f1(r.onda.contraste)} dB  eficaz ${f1(r.onda.eficaz)} dB` +
          `  silbido: pico ${f1(r.turbina.pico, 0)} Hz a ${f1(r.turbina.db)} dB`,
      );
    }
    if (errores.length) console.log(`   errores de la página: ${errores.join(" | ")}`);
    await page.close();
  }
} finally {
  await navegador.close();
  await server.close();
}
if (SALIDA) writeFileSync(SALIDA, JSON.stringify(filas, null, 2));

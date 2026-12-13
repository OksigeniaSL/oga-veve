/**
 * **El viento fuerte con sus rachas, oído en el juego**: cuánto suena, a qué
 * suena y si deja oír la voz.
 *
 * Abre Los Rodeos con un parte de viento fuerte racheado —el `27030G45KT` de
 * un día de alisio duro— y con calma, deja el avión parado en el puesto con
 * los motores parados, y escucha la capa `rachas` desde fuera, desde la cabina
 * y desde el pasaje: su valor eficaz cada cincuenta milisegundos al lado del
 * viento que le llega al avión —sacado del tono del silbido, que parado en el
 * puesto la indicada sale cero—, y su espectro. Ver «El viento fuerte y sus
 * rachas» en `src/audio/ruidos.ts`.
 *
 * Lo que se mide, y por qué así:
 *
 * - **Con y sin viento**: con calma la capa tiene que callar (por debajo de
 *   −70 dB, silencio para cualquier altavoz).
 * - **Cuánto sube con la ráfaga**: los momentos de más viento contra los de
 *   menos, en la misma tirada, en decibelios. Con la ley del cubo, de treinta
 *   a cuarenta y cinco nudos son diez y medio.
 * - **A qué suena**: dónde está la energía —el cuerpo grave y el silbido— y
 *   que el silbido suba de tono con el viento.
 * - **Junto a la voz**: la capa se lee antes del bus de ambiente, así que lo
 *   que llega al altavoz mientras habla alguien es eso menos ocho del bus y
 *   menos diez del agachado (`audio/mezcla.ts`). La voz va por su bus a cero.
 *   El banco da el margen contra el valor eficaz de las frases grabadas, que
 *   se le pasa en `OGA_VOZ_DB` (medido aparte con ffmpeg).
 * - **En vuelo**, desde el pasaje: el parte solo no suena; suena el golpe de
 *   la ráfaga cuando pasa de la ligera.
 * - **Lo que cuesta**: el grafo entero en un contexto sin altavoz, parado con
 *   calma y con cuarenta y cinco nudos.
 *
 * Uso: `OGA_PUERTO=5693 node scripts/oir-el-viento.mjs [salida.json]`
 */
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5381);
const SALIDA = process.argv[2] ?? null;
const VOZ_DB = process.env.OGA_VOZ_DB ? Number(process.env.OGA_VOZ_DB) : null;
const PARTES = {
  viento: "METAR GCXO 101600Z 27030G45KT 9999 FEW030 18/12 Q1010",
  calma: "METAR GCXO 101600Z 00000KT 9999 FEW030 18/12 Q1010",
};
const VISTAS = ["chase", "cockpit", "pasaje-izquierda"];
const CALLA = -70;
const KT = 0.514444;

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false },
  logLevel: "warn",
});
await server.listen();
const BASE = baseDe(server, PUERTO);
const { AGACHADO_DB, NIVEL } = await server.ssrLoadModule("/src/audio/mezcla.ts");
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: [
    "--use-gl=angle",
    "--use-angle=gl",
    "--enable-unsafe-swiftshader",
    "--autoplay-policy=no-user-gesture-required",
  ],
});

async function abrir(metar) {
  const page = await navegador.newPage({ viewport: { width: 900, height: 600 } });
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 160)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(
    `${BASE}/?escenario=tenerife-norte&hora=16&leccion=vuelta&tramo=guyrami&avion=jaz-90` +
      `&meteo=&metar=${encodeURIComponent(metar)}`,
  );
  await page.waitForFunction(() => globalThis.__oga?.estado?.() && globalThis.__oga.ruidos?.(), null, {
    timeout: 120000,
  });
  // El gesto que despierta el audio, en el cielo y no en el cuadro: ver `verificar-sonidos.mjs`.
  await page.mouse.click(450, 160);
  await page.waitForFunction(() => globalThis.__oga.sonido().contexto === "running", null, {
    timeout: 20000,
  });
  await page.evaluate(() => globalThis.__oga.pilotar((c) => (c.engineOn = false)));
  return { page, errores };
}

/** Escucha una vista `segundos`: la serie de la capa y el espectro medio. */
async function escuchar(page, vista, segundos) {
  return page.evaluate(
    async ({ vista, segundos }) => {
      const o = globalThis.__oga;
      o.ponerVista(vista);
      const espera = (ms) => new Promise((r) => setTimeout(r, ms));
      await espera(2500);
      const serie = [];
      let espectro = null;
      let nEsp = 0;
      let fs = 48000;
      const fin = performance.now() + segundos * 1000;
      let i = 0;
      while (performance.now() < fin) {
        const r = o.ruidos();
        const e = o.estado();
        const raf = o.rafagas?.() ?? null;
        serie.push({
          rachas: r.medida.rachas,
          viento: r.medida.viento,
          todo: r.medida.todo,
          apu: r.medida.apu,
          aire: r.medida.aire,
          nivel: r.niveles?.rachas?.nivel ?? null,
          silbidoHz: r.niveles?.rachas?.silbidoHz ?? null,
          indicada: e.airspeed,
          suelo: e.onGround,
          enRacha: raf?.enRacha ?? null,
        });
        if (i++ % 4 === 0) {
          const e = o.ruidosEspectro("rachas");
          const s = e?.db;
          if (e) fs = e.fs;
          if (s && s.every((v) => Number.isFinite(v))) {
            espectro ??= new Array(s.length).fill(0);
            for (let k = 0; k < s.length; k++) espectro[k] += Math.pow(10, s[k] / 10);
            nEsp++;
          }
        }
        await espera(50);
      }
      return {
        vista: o.vista(),
        serie,
        espectro: espectro ? espectro.map((p) => 10 * Math.log10(p / nEsp)) : null,
        fs,
      };
    },
    { vista, segundos },
  );
}

const potenciaMedia = (dbs) => {
  const v = dbs.filter((d) => Number.isFinite(d));
  if (v.length === 0) return -Infinity;
  return 10 * Math.log10(v.reduce((a, d) => a + Math.pow(10, d / 10), 0) / dbs.length);
};

/** Lo que dice el espectro: dónde está la energía, por bandas. */
function leerEspectro(esp, fs) {
  if (!esp) return null;
  const ancho = fs / 2 / esp.length;
  const bandas = [
    ["<150", 0, 150],
    ["150-400", 150, 400],
    ["400-800", 400, 800],
    ["800-2k", 800, 2000],
    ["2k-6k", 2000, 6000],
    [">6k", 6000, fs / 2],
  ];
  const total = esp.reduce((a, d) => a + Math.pow(10, d / 10), 0);
  const reparto = {};
  for (const [n, de, a] of bandas) {
    let p = 0;
    for (let k = 0; k < esp.length; k++) {
      const f = (k + 0.5) * ancho;
      if (f >= de && f < a) p += Math.pow(10, esp[k] / 10);
    }
    reparto[n] = Math.round((1000 * p) / total) / 10;
  }
  let pico = 0;
  for (let k = 1; k < esp.length; k++) if (esp[k] > esp[pico]) pico = k;
  let suma = 0;
  for (let k = 0; k < esp.length; k++) suma += Math.pow(10, esp[k] / 10) * (k + 0.5) * ancho;
  return { pico: Math.round((pico + 0.5) * ancho), centroide: Math.round(suma / total), reparto };
}

/** Lo que sube la capa de los momentos de menos viento a los de más. */
function conLaRafaga(serie) {
  const s = serie.filter((x) => Number.isFinite(x.rachas) && x.suelo);
  if (s.length < 20) return null;
  /*
   * Por el viento que le llega a la capa, que es el que cuenta: parado en el
   * puesto el modelo de vuelo no corre y la indicada sale cero. El silbido es
   * `0,2·U/0,008` (ver `rachasQueSuenan`), así que el viento es su tono entre
   * veinticinco.
   */
  for (const x of s) x.vms = x.silbidoHz / 25;
  const orden = [...s].sort((a, b) => a.vms - b.vms);
  const n = Math.max(3, Math.floor(orden.length / 10));
  const flojos = orden.slice(0, n);
  const fuertes = orden.slice(-n);
  const kt = (v) => Math.round((v / KT) * 10) / 10;
  const media = (xs, k) => xs.reduce((a, x) => a + x[k], 0) / xs.length;
  return {
    flojoKt: kt(media(flojos, "vms")),
    fuerteKt: kt(media(fuertes, "vms")),
    flojoDb: Math.round(potenciaMedia(flojos.map((x) => x.rachas)) * 10) / 10,
    fuerteDb: Math.round(potenciaMedia(fuertes.map((x) => x.rachas)) * 10) / 10,
    silbidoFlojoHz: Math.round(media(flojos, "silbidoHz")),
    silbidoFuerteHz: Math.round(media(fuertes, "silbidoHz")),
    minKt: kt(orden[0].vms),
    maxKt: kt(orden[orden.length - 1].vms),
    enRacha: Math.round((100 * s.filter((x) => x.enRacha).length) / s.length),
  };
}

/**
 * **Y lo que cuesta**, en milisegundos de proceso por segundo de audio: el
 * grafo entero de `Audio` en un contexto sin altavoz, parado en tierra con
 * los motores parados, con calma y con cuarenta y cinco nudos, intercalado y
 * la mediana de cinco (ver `medirElCoste` en `verificar-sonidos.mjs`).
 */
async function medirElCoste() {
  const page = await navegador.newPage();
  try {
    await page.goto(`${BASE}/favicon.svg`);
    return await page.evaluate(async () => {
      const { Audio } = await import("/src/audio/audio.ts");
      const { avionQueSuena } = await import("/src/audio/ruidos.ts");
      const { aircraftById } = await import("/src/flight/aircraft.ts");
      const { neutralControls } = await import("/src/flight/model.ts");
      const avion = aircraftById("jaz-90");
      const fs = 48000;
      const segundos = 10;
      const estado = {
        position: { x: 0, y: 2, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        orientation: { x: 0, y: 0, z: 0, w: 1 },
        airspeed: 0,
        groundSpeed: 0,
        alpha: 0,
        beta: 0,
        verticalSpeed: 0,
        loadFactor: 1,
        onGround: true,
        stalled: false,
      };
      const una = async (viento) => {
        const ctx = new OfflineAudioContext(2, fs * segundos, fs);
        const a = new Audio();
        a.montarEn(ctx, false);
        a.setEngine(avion.sound);
        a.ponerAvion(avionQueSuena(avion));
        a.ponerOido("fuera");
        a.ponerElViento(viento, viento > 0 ? 3 : 0);
        const mandos = { ...neutralControls(), engineOn: false, throttle: 0 };
        a.seguir({ ...estado, airspeed: viento }, mandos);
        a.seguir({ ...estado, airspeed: viento }, mandos);
        const t0 = performance.now();
        await ctx.startRendering();
        return (performance.now() - t0) / segundos;
      };
      const veces = { calma: [], viento: [] };
      for (let r = 0; r < 5; r++) {
        veces.calma.push(await una(0));
        veces.viento.push(await una(45 * 0.514444));
      }
      const mediana = (v) => Math.round([...v].sort((x, y) => x - y)[2] * 100) / 100;
      return { calma: mediana(veces.calma), viento: mediana(veces.viento) };
    });
  } finally {
    await page.close();
  }
}

/** Pone el avión en el aire sobre la pista, a esa altura y velocidad, con gas. */
async function alAire(page, altura, velocidad) {
  await page.evaluate(
    ({ altura, velocidad }) => {
      const o = globalThis.__oga;
      const e = o.escenario();
      const suelo = o.sueloDeVuelo(e.runway.x, e.runway.z);
      o.colocar(e.runway.x, suelo + altura, e.runway.z, velocidad, (e.runway.heading * Math.PI) / 180);
      o.pilotar((c) => {
        c.engineOn = true;
        c.throttle = 0.6;
        c.tren = 0;
      });
    },
    { altura, velocidad },
  );
}

const informe = { partes: PARTES, casos: [] };
try {
  for (const [nombre, metar] of Object.entries(PARTES)) {
    const { page, errores } = await abrir(metar);
    for (const vista of VISTAS) {
      const r = await escuchar(page, vista, nombre === "viento" ? 25 : 6);
      const caso = {
        parte: nombre,
        vista: r.vista,
        muestras: r.serie.length,
        rachasDb: Math.round(potenciaMedia(r.serie.map((x) => x.rachas)) * 10) / 10,
        vientoDb: Math.round(potenciaMedia(r.serie.map((x) => x.viento)) * 10) / 10,
        todoDb: Math.round(potenciaMedia(r.serie.map((x) => x.todo)) * 10) / 10,
        /*
         * Y las capas que suenan con él en el puesto, leídas igual —antes del
         * bus, que es el mismo para todas—: la APU y el aire de la cabina. Es
         * contra eso contra lo que se oye o no se oye.
         */
        apuDb: Math.round(potenciaMedia(r.serie.map((x) => x.apu)) * 10) / 10,
        aireDb: Math.round(potenciaMedia(r.serie.map((x) => x.aire)) * 10) / 10,
        conLaRafaga: conLaRafaga(r.serie),
        espectro: leerEspectro(r.espectro, r.fs),
      };
      // Lo que llega al altavoz con alguien hablando: menos el bus y el agachado.
      caso.agachadoDb = Math.round((caso.rachasDb + NIVEL.ambiente + AGACHADO_DB) * 10) / 10;
      if (VOZ_DB !== null && Number.isFinite(caso.agachadoDb))
        caso.margenDeLaVozDb = Math.round((VOZ_DB + NIVEL.voz - caso.agachadoDb) * 10) / 10;
      informe.casos.push(caso);
      console.log(JSON.stringify(caso));
    }
    /*
     * **Y en vuelo**: a seiscientos metros y ciento cincuenta nudos, desde el
     * pasaje. El viento del parte no suena; lo que suene es el golpe de la
     * ráfaga, y solo mientras la ráfaga pasa de la ligera.
     */
    await alAire(page, 600, 78);
    const r = await escuchar(page, "pasaje-izquierda", nombre === "viento" ? 15 : 5);
    const suenan = r.serie.filter((x) => x.rachas > CALLA);
    const vuelo = {
      parte: nombre,
      vista: `${r.vista} en vuelo`,
      muestras: r.serie.length,
      enElAire: r.serie.filter((x) => !x.suelo).length,
      rachasDb: Math.round(potenciaMedia(r.serie.map((x) => x.rachas)) * 10) / 10,
      vientoDb: Math.round(potenciaMedia(r.serie.map((x) => x.viento)) * 10) / 10,
      suenaEl: Math.round((100 * suenan.length) / Math.max(1, r.serie.length)),
      picoDb: Math.max(...r.serie.map((x) => (Number.isFinite(x.rachas) ? x.rachas : -999))),
    };
    informe.casos.push(vuelo);
    console.log(JSON.stringify(vuelo));
    if (errores.length) console.log(`errores en la página (${nombre}):`, errores.slice(0, 5));
    await page.close();
  }
  const calla = informe.casos
    .filter((c) => c.parte === "calma")
    .every((c) => !(c.rachasDb > CALLA));
  const suena = informe.casos
    .filter((c) => c.parte === "viento" && !c.vista.endsWith("en vuelo"))
    .every((c) => c.rachasDb > -60);
  console.log(`con calma, calla: ${calla ? "sí" : "NO"}; con viento, suena en las tres vistas: ${suena ? "sí" : "NO"}`);
  informe.coste = await medirElCoste();
  console.log(`lo que cuesta, ms de proceso por segundo de audio: ${JSON.stringify(informe.coste)}`);
  if (SALIDA) writeFileSync(SALIDA, JSON.stringify(informe, null, 2));
} finally {
  await navegador.close();
  await server.close();
}

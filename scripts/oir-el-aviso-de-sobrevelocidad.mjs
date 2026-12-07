/**
 * **El aviso de sobrevelocidad, oído** (ADR 0027, enmienda H176): un avión
 * que se pasa de su Vmo y vuelve por debajo, a tiempo real.
 *
 *   node scripts/oir-el-aviso-de-sobrevelocidad.mjs <carpeta> [tramo] [avion]
 *
 * Despega unos segundos —para que el avión esté volando de verdad—, recoge
 * el tren y los flaps, y se pone a dos mil metros sobre el mar con la
 * indicada quince nudos por debajo de su Vmo. Dos segundos así, a gas de
 * crucero; luego gas a fondo y el morro once grados abajo —veinte en los de
 * pistón, ver `PICADO`— hasta pasarla; unos segundos pasado; y gas al mínimo
 * y el morro arriba hasta volver por debajo.
 * Mira, cada décima de segundo, si suena el aviso (`sonido().sobrevelocidad`)
 * y lo que se apunta en el registro de cantos:
 *
 * - que suene al pasar la Vmo, en la misma décima, y no antes;
 * - que la instructora lo explique **detrás**, no a la vez, en los tres
 *   peldaños de abajo, y que en el de cabina suene solo;
 * - que se calle al volver por debajo;
 * - que nadie diga «too fast»: ni la cabina ni nadie.
 *
 * Con un avión sin aviso (el JAZ 20), que no suene nada de la máquina y lo
 * diga la instructora, en todos los peldaños.
 *
 * Con `OGA_GPU=1`, con la tarjeta de verdad. El puerto, `OGA_PUERTO`.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const SALIDA = process.argv[2] ?? "capturas-sobrevelocidad";
/*
 * En Taguató por defecto: en Guyrami la ayuda no deja bajar el morro ni pasar
 * la Vmo (el 747 se quedaba en 345 kt con el morro pedido a once grados), así
 * que allí el aviso no tiene cuándo sonar. La explicación detrás va en los tres
 * peldaños de abajo, y Taguató es uno (06-12-2026, la ronda de la tanda 82).
 */
const TRAMO = process.argv[3] ?? "taguato";
const AVION = process.argv[4] ?? "jaz-120";
/** La Vmo de cada ficha, nudos indicados. Ver `vmoKt` en `flight/aircraft.ts`. */
const VMO = { "jaz-20": 163, "jaz-25": 130, "jaz-40": 230, "jaz-50": 166, "jaz-60": 248, "jaz-90": 320, "jaz-110": 350, "jaz-120": 365 };
/*
 * **El morro que se pide, rad: once grados y medio, y veinte en los de
 * pistón** (H187). El mando de abajo es solo proporcional, y a esa velocidad
 * el morro se queda unos tres grados y medio más arriba de lo pedido. Con
 * once y medio el 172 se queda en ocho de verdad, a gas a fondo se
 * estabiliza por debajo de su VNE —153 kt a los cuarenta segundos en la ronda
 * del 07-12-2026, 159 al minuto en la mesa— y nunca la pasa: la hélice ya no
 * empuja a esa velocidad, y lo que la lleva es la cuesta. Con veinte la pasa
 * a los doce segundos y lleva los seis por encima a los diecinueve, la mitad
 * del tope de abajo; el Ag Cat y el Seneca, a los quince y a los veintinueve.
 * Los de aviso, como estaban: el 747 la pasa a los nueve. Medido con el
 * modelo del juego y este mismo mando; ver el ADR 0027, enmienda H176.
 */
const DE_PISTON = ["jaz-20", "jaz-25", "jaz-40"];
const PICADO = DE_PISTON.includes(AVION) ? (-20 * Math.PI) / 180 : -0.2;
const CON_AVISO = process.env.OGA_CON_AVISO !== "0";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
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
    // El audio en marcha sin gesto: el aviso se toca en un contexto vivo.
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
  await page.goto(`${BASE}/?escenario=gran-canaria&hora=12&avion=${AVION}&tramo=${TRAMO}&meteo=&viento=000/00`);
  await page.waitForFunction(() => globalThis.__oga?.estado?.() && globalThis.__oga?.aeronave?.().deVerdad, null, {
    timeout: 180000,
  });
  await pausa(6000);
  const tarjeta = await page.evaluate(() => {
    const gl = globalThis.__oga.pintor().getContext();
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "sin nombre";
  });
  console.log(`\n  tarjeta: ${tarjeta}, tramo ${TRAMO}, avión ${AVION}`);

  const traza = await page.evaluate(async ({ vmo, retractil, picado }) => {
    const o = globalThis.__oga;
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const acota = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const KT = 1.94384;
    o.reiniciar();
    await espera(500);
    o.pilotar((c) => {
      c.engineOn = true;
      c.throttle = 1;
      c.brakes = 0;
      c.elevator = 0;
    });
    await espera(7000);
    const t = o.puntoDeFinal(15000);
    const cota = o.cotaDePistaDeAhora(t.x, t.z);
    const alto = cota + 2000;
    // A dos mil metros, la verdadera es un diez por ciento más que la indicada.
    const verdaderaDe = (kt) => (kt / KT) * 1.1;
    let gas = 0.6;
    let cabeceo = 0.02;
    const mando = () => {
      o.pilotar((c) => {
        const s = o.estado();
        const a = o.actitud();
        c.engineOn = true;
        c.throttle = gas;
        c.brakes = 0;
        c.elevator = acota(2.5 * (cabeceo - a.cabeceo) - 1.2 * s.pitchRate, -1, 1);
        c.aileron = acota(-1.6 * a.alabeo - 0.3 * s.rollRate, -0.6, 0.6);
        c.rudder = 0;
      });
    };
    // Primero despacio, para recoger el tren y los flaps sin pasarse de nada.
    o.colocar(t.x, alto, t.z, verdaderaDe(Math.min(200, vmo - 40)), t.h);
    mando();
    o.pedirFlaps(0);
    if (retractil) {
      for (let k = 0; k < 5 && o.controles().tren >= 1; k++) {
        o.pedirTren(false);
        await espera(1500);
      }
    }
    for (let i = 0; i < 200 && ((retractil && o.controles().tren > 0) || o.controles().flaps > 0.01); i++)
      await espera(100);
    // Y ahora quince nudos por debajo de su Vmo.
    o.colocar(t.x, alto, t.z, verdaderaDe(vmo - 15), t.h);
    const desde = o.cantados().length;
    const muestras = [];
    const t0 = performance.now();
    const muestra = (que) =>
      muestras.push({
        t: +((performance.now() - t0) / 1000).toFixed(2),
        que,
        suena: o.sonido().sobrevelocidad,
        contexto: o.sonido().contexto,
        kt: +(o.indicada() * KT).toFixed(1),
        gas: +o.controles().throttle.toFixed(2),
        alto: Math.round(o.estado().position.y),
        lineas: o.cantados().length - desde,
      });
    for (let i = 0; i < 20; i++) {
      muestra("por debajo");
      await espera(100);
    }
    // Gas a fondo y el morro abajo, hasta pasarla y unos segundos más.
    gas = 1;
    cabeceo = picado;
    let pasado = 0;
    for (let i = 0; i < 400 && pasado < 60; i++) {
      muestra("acelerando");
      if (o.indicada() * KT > vmo + 3) pasado++;
      await espera(100);
    }
    // Y a quedarse un poco por encima, con el morro a nivel.
    cabeceo = 0;
    for (let i = 0; i < 20; i++) {
      muestra("pasado");
      await espera(100);
    }
    // Gas al mínimo y el morro arriba, hasta volver por debajo con holgura.
    gas = 0;
    cabeceo = 0.12;
    for (let i = 0; i < 400; i++) {
      muestra("frenando");
      if (o.indicada() * KT < vmo - 15) break;
      await espera(100);
    }
    for (let i = 0; i < 20; i++) {
      muestra("por debajo otra vez");
      await espera(100);
    }
    return { muestras, cantados: o.cantados().slice(desde) };
  }, { vmo: VMO[AVION], retractil: !["jaz-20", "jaz-25"].includes(AVION), picado: PICADO });
  const { muestras, cantados } = traza;
  writeFileSync(`${SALIDA}/traza-${AVION}-${TRAMO}.json`, JSON.stringify(traza, null, 1));
  console.log(`    traza: ${SALIDA}/traza-${AVION}-${TRAMO}.json`);
  const vmo = VMO[AVION];
  const primera = muestras.find((m) => m.suena);
  const ultima = [...muestras].reverse().find((m) => m.suena);
  const cruce = muestras.find((m) => m.kt > vmo);
  const debajo = muestras.filter((m) => m.que === "por debajo");
  const otraVez = muestras.filter((m) => m.que === "por debajo otra vez");
  const linea = (re) => cantados.findIndex((c) => re.test(c));
  const suena = linea(/^sobrevelocidad: claxon/);
  const calla = linea(/^sobrevelocidad: se calla/);
  const explica = linea(/^sobrevelocidad→su caja, mientras dura: lo explica vuelo\.\w+\.suena/);
  // El registro lleva detrás el estado del avión entre corchetes: «… mientras dura [365 kt IAS · …]».
  const sola = linea(/^sobrevelocidad→su caja, mientras dura(?: \[|$)/);
  const instructora = linea(/^sobrevelocidad→vuelo\.\w+ \(lo dice la instructora\)/);
  const tooFast = cantados.filter((c) => /too fast|cabina\.tooFast/.test(c));
  comprobar("pasa de su Vmo", !!cruce, cruce ? `${cruce.kt} kt a los ${cruce.t} s` : `lo más: ${Math.max(...muestras.map((m) => m.kt))} kt`);
  comprobar("por debajo de la Vmo, callado", debajo.length > 0 && debajo.every((m) => !m.suena), `${debajo.length} muestras`);
  if (CON_AVISO) {
    comprobar(
      "suena al pasar la Vmo, y no antes",
      primera && cruce && primera.t >= cruce.t - 0.15 && primera.t <= cruce.t + 0.25,
      primera ? `a los ${primera.t} s con ${primera.kt} kt; cruzó a los ${cruce?.t} s; contexto ${primera.contexto}` : "no sonó",
    );
    const enLaTraza = (n) => muestras.find((m) => m.lineas > n);
    if (TRAMO === "taguato-ruvicha") {
      comprobar("en el de cabina suena solo, sin explicación", sola > suena && suena >= 0 && explica < 0);
    } else {
      const dicha = enLaTraza(explica);
      comprobar(
        "la instructora lo explica detrás del aviso",
        suena >= 0 && explica > suena,
        dicha && primera ? `${(dicha.t - primera.t).toFixed(2)} s después de empezar a sonar` : `líneas ${suena} y ${explica}`,
      );
    }
    comprobar(
      "se calla al volver por debajo",
      calla > suena && otraVez.length > 0 && otraVez.every((m) => !m.suena),
      ultima ? `última muestra sonando a los ${ultima.t} s con ${ultima.kt} kt` : "",
    );
  } else {
    comprobar("en el avión sin aviso no suena nada de la máquina", muestras.every((m) => !m.suena) && suena < 0);
    comprobar("y lo dice la instructora", instructora >= 0, cantados[instructora] ?? "");
  }
  comprobar("y nadie dice «too fast»", tooFast.length === 0, tooFast.join(" | "));
  console.log("  registro de cantos:");
  for (const c of cantados) console.log(`    ${c}`);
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

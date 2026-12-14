/**
 * **A qué suena el motor de cada familia**, medido en el juego de verdad.
 *
 * El issue #62 empezó con una medida: el entrenador y el fumigador daban un
 * centroide espectral de 1497 y 1498 Hz, o sea que sonaban igual. Esto es el
 * banco que repite esa medida con un avión de cada familia —pistón, radial,
 * turbohélice y turbofán—, a ralentí y a fondo, en vuelo.
 *
 * Desde un banco no se oye nada: se pone un analizador detrás del motor
 * —la capa `motor` de `__oga.ruidos()`, ver `RuidosEnElAire.medir`— y se
 * leen dos cosas mientras el avión vuela:
 *
 * - **el valor eficaz**, en decibelios: cuánto suena;
 * - **el espectro**, y de él el **centroide** —la media de las frecuencias
 *   pesada por la potencia de cada una—, que es el número que dice si una
 *   cosa suena más grave o más aguda que otra, y las bandas de octava, que
 *   dicen dónde está la energía.
 *
 * El centroide va dos veces: entero y **sin la primera banda**, la de por
 * debajo de veinte hercios. Las líneas del ciclo de un radial empiezan en
 * cuatro o cinco hercios, que no se oyen ni salen por ningún altavoz, y el
 * centroide entero las cuenta: baja aunque lo que se oye no haya cambiado. Y
 * la **planitud** entre 50 y 4000 Hz —la media geométrica de la potencia entre
 * la aritmética—, que dice si el espectro son líneas sueltas o muchas juntas:
 * es lo que separa un motor que enciende siempre igual de uno que no.
 *
 * Se mide antes del bus, así que no cuenta el agachado de la mezcla cuando
 * habla alguien. Lo que importa son las **diferencias** entre familias y entre
 * ralentí y fondo, no el número absoluto, que depende de la calibración.
 *
 * Uso: `OGA_PUERTO=5693 node scripts/oir-los-motores.mjs [salida.json]`
 */
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5397);
const SALIDA = process.argv[2] ?? null;
const METAR = "METAR GCXO 021300Z 31005KT 9999 FEW040 19/12 Q1017";

/**
 * Un avión de cada familia, y una velocidad a la que vuela con holgura. La
 * velocidad solo pone el avión en el aire; el motor suena por el gas.
 */
const AVIONES = [
  { id: "jaz-20", familia: "pistón", velocidad: 50 },
  { id: "jaz-25", familia: "radial", velocidad: 50 },
  { id: "jaz-60", familia: "turbohélice", velocidad: 90 },
  { id: "jaz-90", familia: "turbofán", velocidad: 120 },
];
const GASES = [
  { nombre: "ralentí", gas: 0 },
  { nombre: "a fondo", gas: 1 },
];
const OCTAVAS = [63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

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

/** Lo medido de un avión con un gas: centroide, valor eficaz y octavas. */
async function medir(page, gas, velocidad) {
  return page.evaluate(
    async ({ gas, velocidad, OCTAVAS }) => {
      const o = globalThis.__oga;
      const espera = (ms) => new Promise((r) => setTimeout(r, ms));
      const e = o.escenario();
      const x = e.runway.x;
      const z = e.runway.z;
      const rumbo = (e.runway.heading * Math.PI) / 180;
      // Alto y con holgura: a ralentí el avión baja, y no debe llegar al suelo.
      o.colocar(x, o.sueloDeVuelo(x, z) + 900, z, velocidad, rumbo);
      o.pilotar((c) => {
        c.engineOn = true;
        c.throttle = gas;
      });
      // Lo que tarda en asentarse: las vueltas y las ganancias van con constantes de décimas.
      await espera(3000);
      const potencia = [];
      // Y cada capa por separado, donde las hay: la nota, el aire y las propias de la familia.
      const capas = {};
      let eficaz = 0;
      let n = 0;
      let fs = 48000;
      const gasVisto = [];
      const fin = performance.now() + 3000;
      while (performance.now() < fin) {
        const medida = o.ruidos().medida;
        const m = medida.motor;
        eficaz += Number.isFinite(m) ? Math.pow(10, m / 10) : 0;
        for (const k of ["motorNota", "motorAire", "motorCiclo", "motorSierra"])
          if (k in medida) capas[k] = (capas[k] ?? 0) + (Number.isFinite(medida[k]) ? Math.pow(10, medida[k] / 10) : 0);
        const esp = o.ruidosEspectro("motor");
        fs = esp.fs;
        esp.db.forEach((d, i) => {
          potencia[i] = (potencia[i] ?? 0) + (Number.isFinite(d) ? Math.pow(10, d / 10) : 0);
        });
        gasVisto.push(o.controles().throttle);
        n++;
        await espera(50);
      }
      const ancho = fs / 2 / potencia.length;
      let suma = 0;
      let pesada = 0;
      let pico = 0;
      let picoP = 0;
      // Y lo mismo sin la primera banda, la de por debajo de veinte hercios: lo que no se oye.
      let sumaOida = 0;
      let pesadaOida = 0;
      // La planitud entre 50 y 4000 Hz: líneas sueltas, cerca de cero; muchas líneas juntas, más arriba.
      let logs = 0;
      let lineal = 0;
      let enBanda = 0;
      potencia.forEach((p, i) => {
        const f = (i + 0.5) * ancho;
        suma += p;
        pesada += p * f;
        if (i > 0) {
          sumaOida += p;
          pesadaOida += p * f;
        }
        if (f >= 50 && f <= 4000 && p > 0) {
          logs += Math.log(p);
          lineal += p;
          enBanda++;
        }
        if (p > picoP) {
          picoP = p;
          pico = f;
        }
      });
      const octavas = {};
      for (const c of OCTAVAS) {
        let s = 0;
        potencia.forEach((p, i) => {
          const f = (i + 0.5) * ancho;
          if (f >= c / Math.SQRT2 && f < c * Math.SQRT2) s += p / n;
        });
        octavas[c] = s > 0 ? Math.round(10 * Math.log10(s)) : null;
      }
      return {
        centroide: suma > 0 ? Math.round(pesada / suma) : null,
        centroideOido: sumaOida > 0 ? Math.round(pesadaOida / sumaOida) : null,
        planitud: enBanda > 0 ? Math.round((1000 * Math.exp(logs / enBanda)) / (lineal / enBanda)) / 1000 : null,
        eficaz: eficaz > 0 ? Math.round(100 * Math.log10(eficaz / n)) / 10 : null,
        pico: Math.round(pico),
        octavas,
        capas: Object.fromEntries(
          Object.entries(capas).map(([k, v]) => [k, v > 0 ? Math.round(100 * Math.log10(v / n)) / 10 : null]),
        ),
        muestras: n,
        gasVisto: [Math.min(...gasVisto), Math.max(...gasVisto)],
        mundoCallado: o.sonido().mundoCallado,
        enElSuelo: o.estado().onGround,
      };
    },
    { gas, velocidad, OCTAVAS },
  );
}

const filas = [];
try {
  for (const a of AVIONES) {
    const page = await navegador.newPage({ viewport: { width: 900, height: 600 } });
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message.slice(0, 160)));
    await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
    await page.goto(
      `${BASE}/?escenario=tenerife-norte&hora=13&leccion=vuelta&tramo=guyrami&avion=${a.id}` +
        `&meteo=&metar=${encodeURIComponent(METAR)}`,
    );
    await page.waitForFunction(() => globalThis.__oga?.estado?.() && globalThis.__oga.ruidos?.(), null, {
      timeout: 180000,
    });
    // El primer gesto despierta el audio. En el cielo, no en el cuadro: ver `verificar-sonidos.mjs`.
    await page.mouse.click(450, 160);
    await page.waitForFunction(() => globalThis.__oga.sonido().contexto === "running", null, {
      timeout: 20000,
    });
    const vuela = await page.evaluate(() => globalThis.__oga.avion().id);
    // El instrumento tiene que ver lo que se busca: si el juego cambió de avión, no vale.
    if (vuela !== a.id) throw new Error(`se pidió el ${a.id} y vuela el ${vuela}`);
    await page.evaluate(() => globalThis.__oga.ponerVista("chase"));
    for (const g of GASES) {
      const r = await medir(page, g.gas, a.velocidad);
      filas.push({ avion: a.id, familia: a.familia, gas: g.nombre, ...r, errores: errores.length });
      console.log(
        `${a.id} ${a.familia.padEnd(12)} ${g.nombre.padEnd(8)} centroide ${String(r.centroide).padStart(5)} Hz` +
          ` (sin lo de bajo 20 Hz ${String(r.centroideOido).padStart(5)} Hz)  planitud ${r.planitud}` +
          `  eficaz ${String(r.eficaz).padStart(6)} dB  pico ${String(r.pico).padStart(5)} Hz` +
          `  gas visto ${r.gasVisto.join("–")}  ${r.mundoCallado ? "¡MUNDO CALLADO!" : ""}${r.enElSuelo ? " ¡EN EL SUELO!" : ""}`,
      );
      console.log(`   octavas (dB): ${OCTAVAS.map((c) => `${c}:${r.octavas[c] ?? "—"}`).join("  ")}`);
      if (Object.keys(r.capas).length)
        console.log(`   capas (dB): ${Object.entries(r.capas).map(([k, v]) => `${k} ${v}`).join("  ")}`);
    }
    if (errores.length) console.log(`   errores de la página: ${errores.join(" | ")}`);
    await page.close();
  }
} finally {
  await navegador.close();
  await server.close();
}
if (SALIDA) writeFileSync(SALIDA, JSON.stringify(filas, null, 2));

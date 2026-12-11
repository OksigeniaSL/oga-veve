/**
 * **Atravesar un cúmulo**, mirado con la tarjeta de verdad: antes, dentro y
 * después, desde el asiento y desde fuera, en la tablet y en el teléfono
 * apaisado. Y la cuenta de lo que pasa al cruzarlo: cuánto está el ojo dentro,
 * el blanco que pinta el cielo y el meneo del aire.
 *
 * Lo que dicen las pruebas de unidad —que dentro de la forma se está dentro y
 * debajo de la base no— no dice si el blanco se ve, ni si desde dentro las
 * bolas tapan o dejan agujeros. Eso es lo del #35: «entrar en una nube funde a
 * blanco, y esa es la lección».
 *
 * Uso:
 *     OGA_FOTOS=carpeta OGA_PUERTO=5693 node scripts/ver-cumulo-por-dentro.mjs
 *
 * Sin `OGA_METAR`, la tarde de Los Rodeos de `ver-termicas.mjs`: 27 °C y el
 * rocío a 16, y `FEW045`, los cúmulos a 1372 m sobre el campo tapando una
 * octava en planta, sin capa del parte, para que la única nube sea la del
 * cúmulo.
 *
 * Desde la H252 cada nube está **encima de lo alto de su columna**, corrida a
 * sotavento con el viento, y **crece y se deshace con su térmica**: se cruza
 * la que más nube tiene ahora —grosor por lo que le queda de vida—, por su
 * centro de ahora y a cuatro décimas de su grosor de ahora.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const FOTOS = process.env.OGA_FOTOS ?? "fotos-cumulo";
const METAR = process.env.OGA_METAR ?? "METAR GCXO 101400Z 36008KT 9999 FEW045 27/16 Q1018";
const ESCENARIO = process.env.OGA_ESCENARIO ?? "tenerife-norte";
mkdirSync(FOTOS, { recursive: true });

const PANTALLAS = [
  { nombre: "tablet", ancho: 1280, alto: 800 },
  { nombre: "telefono", ancho: 915, alto: 412 },
];

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, strictPort: true },
});
let navegador;
let fallos = 0;
const errores = [];
try {
  await server.listen();
  const BASE = baseDe(server, PUERTO);
  navegador = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"],
  });
  for (const p of PANTALLAS) {
    const page = await navegador.newPage({
      viewport: { width: p.ancho, height: p.alto },
      hasTouch: true,
      isMobile: true,
      locale: "es-PY",
    });
    page.on("pageerror", (e) => errores.push(e.message.slice(0, 160)));
    await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
    await page.goto(
      `${BASE}/?escenario=${ESCENARIO}&hora=14&leccion=despegue&tramo=guyrami&avion=jaz-20` +
        `&metar=${encodeURIComponent(METAR)}`,
    );
    await page.waitForFunction(() => !!globalThis.__oga?.estado, null, { timeout: 180000 });
    await page.waitForTimeout(10000);
    const tarjeta = await page.evaluate(() => {
      const gl = globalThis.__oga.pintor().getContext();
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "sin nombre";
    });
    console.log(`\n  ${p.nombre} ${p.ancho}×${p.alto} · tarjeta: ${tarjeta}`);
    if (/swiftshader/i.test(tarjeta)) {
      console.log("  ✗ esto es SwiftShader: las fotos no valen para juzgar");
      fallos++;
    }

    const dia = await page.evaluate(() => globalThis.__oga.termicas(8000));
    if (!dia.hay || dia.base === null) {
      console.log("  ✗ sin térmicas o sin base: no hay cúmulo que cruzar");
      fallos++;
      await page.close();
      continue;
    }
    /*
     * **El cúmulo más gordo de cerca**: la térmica que más pasa de la base.
     * Su centro, el de la bola de en medio, a 0,55 del grosor sobre la base;
     * se cruza a 0,4, que es donde se juntan las bolas de alrededor.
     */
    // Las que llevan nube hoy, con lo que tapa el parte: ver `llevaCumulo`.
    const conNube = dia.lista.filter((t) => t.conNube);
    const grosorDe = (t) => Math.max(120, Math.min(1400, 150 + 1.5 * (t.suelo + t.techo - dia.base)));
    conNube.sort((a, b) => grosorDe(b) * b.nube.vida - grosorDe(a) * a.nube.vida);
    const t = conNube[0];
    if (!t) {
      console.log("  ✗ ninguna térmica llega a la base");
      fallos++;
      await page.close();
      continue;
    }
    // Su grosor de ahora: crece y se deshace con su térmica. Y su centro, encima de su columna corrida.
    const grosor = grosorDe(t) * t.nube.vida;
    const y = dia.base + 0.4 * grosor;
    const c = { x: t.nube.x, z: t.nube.z };
    const enElCentro = await page.evaluate(([x, y, z]) => globalThis.__oga.cumuloEn(x, y, z), [c.x, y, c.z]);
    console.log(
      `  el cúmulo: base ${Math.round(dia.base)} m, grosor ${Math.round(grosor)} m (vida ${t.nube.vida.toFixed(2)});` +
        ` ${Math.round(Math.hypot(c.x - t.x, c.z - t.z))} m a sotavento del suelo de su térmica;` +
        ` se cruza a ${Math.round(y)} m por su eje · dentro en el centro: ${enElCentro.toFixed(2)}`,
    );
    if (enElCentro !== 1) fallos++;

    /*
     * **La cuenta de cruzarlo**: el avión puesto a 1,2 km del eje con rumbo a
     * él y el automático guardando la altura, y cada cuarto de segundo lo que
     * está dentro el ojo, el blanco del cielo y el meneo.
     */
    const rumbo = Math.PI / 2; // hacia el este: x crece
    const cruce = await page.evaluate(
      async ([x, y, z, rumbo]) => {
        const o = globalThis.__oga;
        o.ponerVista("cockpit");
        o.colocar(x - 1200, y, z, 45, rumbo);
        o.pilotoAutomatico(true);
        o.ponerVentanillaAlt?.(y / 0.3048);
        const filas = [];
        for (let i = 0; i < 260; i++) {
          await new Promise((r) => setTimeout(r, 250));
          const e = o.estado();
          const d = o.termicas(10);
          filas.push([e.position.x - x, d.ojoEnElCumulo, d.ojoEnNube, d.meneo]);
          if (e.position.x - x > 1300) break;
        }
        return filas;
      },
      [c.x, y, c.z, rumbo],
    );
    let maxDentro = 0;
    let maxMeneoDentro = 0;
    let meneoFuera = Infinity;
    let salto = 0;
    let previo = 0;
    for (const [dx, cum, nube, meneo] of cruce) {
      maxDentro = Math.max(maxDentro, nube);
      if (cum === 1) maxMeneoDentro = Math.max(maxMeneoDentro, meneo);
      if (cum === 0) meneoFuera = Math.min(meneoFuera, meneo);
      salto = Math.max(salto, Math.abs(nube - previo));
      previo = nube;
      if (Math.round(dx) % 50 < 12 || (cum > 0 && cum < 1))
        console.log(
          `    ${String(Math.round(dx)).padStart(6)} m del eje · ojo en el cúmulo ${cum.toFixed(2)}` +
            ` · blanco ${nube.toFixed(2)} · meneo ${meneo.toFixed(2)} m/s`,
        );
    }
    console.log(
      `  cruzándolo: blanco máximo ${maxDentro.toFixed(2)} · salto más grande entre muestras ${salto.toFixed(2)}` +
        ` · meneo dentro ${maxMeneoDentro.toFixed(2)} y fuera ${meneoFuera.toFixed(2)} m/s · ${cruce.length} muestras`,
    );
    if (!(maxDentro > 0.99)) {
      console.log("  ✗ al cruzarlo no llega a blanco");
      fallos++;
    }

    /*
     * **Las fotos**: antes, dentro y después, desde el asiento y desde fuera,
     * con el avión puesto en cada sitio y el automático guardando la altura.
     */
    // Por dónde entra y por dónde sale la recta, medido en el juego.
    const perfil = await page.evaluate(
      ([x, y, z]) => {
        const filas = [];
        for (let dx = -2000; dx <= 2000; dx += 20) filas.push([dx, globalThis.__oga.cumuloEn(x + dx, y, z)]);
        return filas;
      },
      [c.x, y, c.z],
    );
    const tocando = perfil.filter(([, c]) => c > 0);
    const entra = tocando[0]?.[0] ?? -600;
    const sale = tocando[tocando.length - 1]?.[0] ?? 600;
    console.log(`  la recta toca la nube de ${entra} a ${sale} m del eje`);
    for (const [cual, dx] of [
      ["antes", entra - 350],
      ["dentro", 0],
      ["despues", sale + 300],
    ]) {
      for (const vista of ["cockpit", "chase"]) {
        await page.evaluate(
          ([x, y, z, rumbo, v]) => {
            const o = globalThis.__oga;
            o.colocar(x, y, z, 45, rumbo);
            o.pilotoAutomatico(true);
            o.ponerVentanillaAlt?.(y / 0.3048);
            o.ponerVista(v);
          },
          [c.x + dx, y, c.z, rumbo, vista],
        );
        await page.waitForTimeout(2500);
        const ruta = `${FOTOS}/${p.nombre}-${cual}-${vista}.png`;
        await page.screenshot({ path: ruta });
        const ahora = await page.evaluate(() => globalThis.__oga.termicas(10));
        console.log(
          `  foto ${ruta} · ojo en el cúmulo ${ahora.ojoEnElCumulo.toFixed(2)} · blanco ${ahora.ojoEnNube.toFixed(2)}` +
            ` · ${ahora.cumulosPuestos} cúmulos puestos`,
        );
      }
    }
    await page.close();
  }
} finally {
  await navegador?.close();
  await server.close();
}
for (const e of errores) console.log(`  ERROR: ${e}`);
if (errores.length) fallos++;
console.log(fallos ? `\n  ${fallos} fallos\n` : "\n  ✓ hecho\n");
process.exit(fallos ? 1 : 0);

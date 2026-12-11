/**
 * Las térmicas, miradas con la tarjeta de verdad: **el cúmulo encima de su
 * térmica y las aves girando dentro**, desde la avioneta, en la tablet y en el
 * teléfono apaisado. Y lo que sube el aire dentro y fuera, medido en el juego.
 *
 * Lo que dicen las pruebas de unidad —que el aire sube como dice Allen, que
 * fuera baja, que no hay sobre el mar— no dice si la nube está donde sube el
 * aire ni si las aves la señalan, y eso es la lección del #35: «bajo cada nube
 * hay ascendencia, y aves girando que la señalan».
 *
 * Uso:
 *     OGA_FOTOS=carpeta OGA_PUERTO=5693 node scripts/ver-termicas.mjs
 *
 * Sin `OGA_METAR`, una tarde de Los Rodeos con 27 °C, el rocío a 16 y
 * `FEW045`: los cúmulos a 1372 m sobre el campo, que es también su nivel de
 * condensación, una octava en planta, y sin capa del parte, para que las
 * únicas nubes sean las de las térmicas.
 *
 * **Con viento, las columnas se tumban** y cada térmica está en su punto de la
 * vida (H252): lo que sube se mide en el eje corrido a esa altura y en una
 * térmica viva —la que más sube ahora de las que llevan nube—, el corro se
 * busca por el suelo de su térmica, y sale además una foto desde encima del
 * suelo de la térmica mirando a sotavento, donde está su cúmulo. Con
 * `OGA_METAR="METAR GCXO 101600Z 25020KT 9999 SCT045 27/16 Q1018"`, veinte
 * nudos.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const FOTOS = process.env.OGA_FOTOS ?? "fotos-termicas";
const METAR = process.env.OGA_METAR ?? "METAR GCXO 101400Z 36008KT 9999 FEW045 27/16 Q1018";
const ESCENARIO = process.env.OGA_ESCENARIO ?? "tenerife-norte";
mkdirSync(FOTOS, { recursive: true });

/** La tablet apaisada y el teléfono apaisado del banco de carteles, con el dedo. */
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

    const dia = await page.evaluate(() => globalThis.__oga.termicas(15000));
    console.log(
      `  térmicas: ${dia.hay ? "sí" : "no"} · capa ${Math.round(dia.capa)} m · w* ${dia.wEstrella.toFixed(2)} m/s` +
        ` · base de los cúmulos ${dia.base === null ? "—" : Math.round(dia.base) + " m"}` +
        ` · ${dia.lista.length} térmicas a menos de 15 km`,
    );
    if (!dia.hay) {
      fallos++;
      continue;
    }

    /*
     * **El corro que gira en una térmica con nube**: la bandada de las de
     * térmica cuyo centro es el de una térmica que pasa la base.
     */
    const bandadas = await page.evaluate(() => globalThis.__oga.bandadas());
    // Las que llevan nube hoy, con lo que tapa el parte: ver `llevaCumulo` en `world/cumulos.ts`.
    const conNube = (t) => t.conNube;
    // La térmica de un corro es la de su suelo: con viento, el corro gira en la columna corrida.
    const suTermica = (b) =>
      b.fuente ? dia.lista.find((x) => Math.hypot(x.x - b.fuente.x, x.z - b.fuente.z) < 1) : null;
    let elegida = null;
    for (const b of bandadas.filter((x) => x.forma === "termica" && x.hayCorro)) {
      const t = suTermica(b);
      if (t && conNube(t) && t.nube.vida > 0.5) {
        elegida = { b, t };
        break;
      }
    }
    /*
     * Con viento la nube de un corro está a kilómetros a sotavento de él, y no
     * caben las dos cosas en una foto de cerca: si ningún corro de ahora
     * tiene la suya, la foto de las aves sale de cualquier corro que gire
     * ahora en su térmica, y la del cúmulo, desde el suelo de su térmica.
     */
    if (!elegida) {
      const b = bandadas.find((x) => x.forma === "termica" && x.hayCorro && x.fuente);
      if (b) elegida = { b, t: suTermica(b) };
    }
    const enTermica = bandadas.filter((x) => x.forma === "termica");
    const ancladas = enTermica.filter((b) => suTermica(b)).length;
    const ahora = enTermica.filter((b) => b.hayCorro).length;
    console.log(
      `  aves en térmica: ${enTermica.length} corros, ${ancladas} en una térmica de verdad,` +
        ` ${ahora} con su térmica subiendo ahora (los demás, sin corro hasta que vuelva a subir)`,
    );

    /*
     * **Lo que sube el aire**, en el juego: a lo largo de una recta desde el
     * eje de la térmica a un tercio de la capa —corrido con el viento—, en la
     * que más sube ahora de las que llevan nube: cada una está en su punto de
     * la vida, y una que se apaga no sube.
     */
    const alto = Math.round(dia.capa * 0.35);
    const candidatas = dia.lista.filter(conNube).length ? dia.lista.filter(conNube) : dia.lista;
    const ejes = await page.evaluate(
      ([lista, alto]) => lista.map((t) => globalThis.__oga.ejeDeLaTermica(t.x, t.z, alto)),
      [candidatas.map((t) => ({ x: t.x, z: t.z })), alto],
    );
    let iMejor = -1;
    for (let i = 0; i < ejes.length; i++)
      if (ejes[i] && (iMejor < 0 || ejes[i].subeEnElEje > ejes[iMejor].subeEnElEje)) iMejor = i;
    const t = iMejor >= 0 ? candidatas[iMejor] : null;
    if (!t) {
      fallos++;
      continue;
    }
    const eje = ejes[iMejor];
    console.log(
      `  la térmica: suelo en (${Math.round(t.x)}, ${Math.round(t.z)}) · a ${alto} m su eje está corrido` +
        ` ${Math.round(Math.hypot(eje.x - t.x, eje.z - t.z))} m · vida ${eje.vida.toFixed(2)}` +
        (t.conNube
          ? ` · su cúmulo, ${Math.round(Math.hypot(t.nube.x - t.x, t.nube.z - t.z))} m a sotavento de su suelo, vida ${t.nube.vida.toFixed(2)}`
          : ""),
    );
    const perfil = await page.evaluate(
      ([x, z, alto]) =>
        [0, 40, 80, 120, 160, 200, 260, 330, 400, 500].map((r) => [
          r,
          globalThis.__oga.subidaEn(x + r, z, alto),
        ]),
      [eje.x, eje.z, alto],
    );
    console.log(
      `  a ${alto} m sobre el suelo, del eje hacia fuera: ` +
        perfil.map(([r, w]) => `${r} m ${w.toFixed(2)}`).join(" · "),
    );
    if (!(perfil[0][1] > 1)) {
      console.log("  ✗ en el eje no sube");
      fallos++;
    }
    if (!perfil.slice(4).some(([, w]) => w < 0)) {
      console.log("  ✗ fuera no baja");
      fallos++;
    }

    /*
     * **Y volando**: la avioneta puesta en el eje y fuera, con el automático
     * guardando la altura; lo que lee el juego del aire y lo que sube el avión.
     */
    for (const [sitio, dx] of [
      ["dentro", 0],
      ["fuera", 330],
    ]) {
      /*
       * A `alto` sobre el suelo de debajo, que es la altura con la que el juego
       * mira la térmica (la `z` de Allen): con viento el eje está lejos de su
       * suelo, y el de debajo puede ser otro.
       */
      const leido = await page.evaluate(
        async ([x, alto, z]) => {
          const o = globalThis.__oga;
          const y = o.suelo(x, z) + alto;
          o.colocar(x, y, z, 40, Math.PI / 2);
          o.pilotoAutomatico(false);
          const muestras = [];
          for (let i = 0; i < 30; i++) {
            await new Promise((r) => setTimeout(r, 50));
            muestras.push([o.termicas(10).subeAhora, o.estado().velocity.y]);
          }
          return muestras;
        },
        [eje.x + dx, alto, eje.z],
      );
      const media = (k) => leido.reduce((s, m) => s + m[k], 0) / leido.length;
      console.log(
        `  volando ${sitio}: el aire de la térmica ${media(0).toFixed(2)} m/s · ` +
          `el avión ${media(1).toFixed(2)} m/s en vertical`,
      );
    }

    /*
     * **Las fotos**: desde el asiento y desde fuera, a varias distancias, con
     * el sol de la tarde a la espalda. Altura: la del corro, o un tercio de la
     * capa si no hay corro.
     */
    const corroY = elegida ? elegida.b.y : t.suelo + dia.capa * 0.6;
    // A las aves si hay corro (con viento, en su columna corrida), y si no, al eje de la térmica a esa altura.
    const mira = elegida
      ? { x: elegida.b.x, z: elegida.b.z }
      : await page.evaluate(([x, z, a]) => globalThis.__oga.ejeDeLaTermica(x, z, a), [t.x, t.z, corroY - t.suelo]);
    for (const metros of [450, 1100]) {
      for (const vista of ["cockpit", "chase"]) {
        await page.evaluate(
          ([x, z, y, m, v]) => {
            const o = globalThis.__oga;
            const desde = { x: x - m * 0.7, z: z + m * 0.7 };
            const rumbo = Math.atan2(x - desde.x, -(z - desde.z));
            // Nunca a menos de 150 m del suelo de debajo.
            y = Math.max(y, o.suelo(desde.x, desde.z) + 150);
            o.colocar(desde.x, y, desde.z, 40, rumbo);
            o.pilotoAutomatico(true);
            o.ponerVentanillaAlt?.(y / 0.3048);
            o.ponerVista(v);
          },
          [mira.x, mira.z, corroY - 100, metros, vista],
        );
        await page.waitForTimeout(2500);
        const ruta = `${FOTOS}/${p.nombre}-${metros}m-${vista}.png`;
        await page.screenshot({ path: ruta });
        const ahora = await page.evaluate(() => globalThis.__oga.termicas(10));
        console.log(`  foto ${ruta} · ${ahora.cumulosPuestos} cúmulos puestos`);
      }
    }
    /*
     * **Y el cúmulo corrido de su suelo**: desde encima del suelo de la
     * térmica, a trescientos metros, mirando hacia su nube. Con viento está a
     * sotavento, lejos; sin viento, encima.
     */
    if (t.conNube) {
      for (const vista of ["cockpit", "chase"]) {
        await page.evaluate(
          ([x, z, y, nx, nz, v]) => {
            const o = globalThis.__oga;
            const rumbo = Math.hypot(nx - x, nz - z) > 50 ? Math.atan2(nx - x, -(nz - z)) : 0;
            o.colocar(x, y, z, 40, rumbo);
            o.pilotoAutomatico(true);
            o.ponerVentanillaAlt?.(y / 0.3048);
            o.ponerVista(v);
          },
          [t.x, t.z, t.suelo + 300, t.nube.x, t.nube.z, vista],
        );
        await page.waitForTimeout(2500);
        const ruta = `${FOTOS}/${p.nombre}-desde-su-suelo-${vista}.png`;
        await page.screenshot({ path: ruta });
        console.log(
          `  foto ${ruta} · su cúmulo a ${Math.round(Math.hypot(t.nube.x - t.x, t.nube.z - t.z))} m por delante`,
        );
      }
    }
    if (elegida)
      console.log(
        `  el corro: ${elegida.b.especie}, ${elegida.b.cuantas} aves a ${Math.round(elegida.b.y)} m,` +
          ` ${Math.round(Math.hypot(elegida.b.x - elegida.b.fuente.x, elegida.b.z - elegida.b.fuente.z))} m a sotavento del suelo de su térmica` +
          (elegida.t
            ? `; la térmica sube hasta ${Math.round(elegida.t.suelo + elegida.t.techo)} m y la base está a ${Math.round(dia.base)} m`
            : ""),
      );
    // No es un fallo y no cuenta: las aves suben también por las térmicas azules, y los corros van llegando y saliendo.
    // La foto sale entonces de una térmica con nube, sin aves; con una cruz parecía un fallo que el banco no contaba.
    else console.log("  (sin aves en la foto: ningún corro estaba ahora en una térmica con nube)");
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

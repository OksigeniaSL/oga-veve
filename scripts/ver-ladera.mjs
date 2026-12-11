/**
 * **El aire de la ladera en los sitios que vuela el juego**, medido dentro
 * del juego: lo que sube y baja el viento de ladera en la final de cada campo
 * y en el cuadro de alrededor, con el relieve de verdad y el viento del parte.
 *
 * Lo que dicen las pruebas de unidad —la cresta de Agnesi, la pendiente
 * uniforme— no dice cuánto se nota en Los Rodeos con el alisio ni si la final
 * de La Palma lleva una bajada que el avión no debería encontrarse. Esto sí:
 * pregunta a la sonda `laderaEn`, que usa la misma cota y el mismo viento que
 * el avión, sin moverlo.
 *
 * Uso:
 *     OGA_PUERTO=5695 OGA_GPU=1 node scripts/ver-ladera.mjs [escenario …]
 *
 * Sin escenarios, La Palma, El Hierro, Los Rodeos, Tenerife Sur, la
 * Cordillera, Yvytu Rape y Asunción. Sin `OGA_METAR`, el alisio de un día normal en Canarias, del
 * nordeste a veinte nudos, y en Paraguay el norte a diez.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5695);
const CON_GPU = process.env.OGA_GPU === "1";
const ESCENARIOS = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["la-palma", "el-hierro", "tenerife-norte", "tenerife-sur", "valle-cordillera", "yvytu-rape", "pettirossi"];
const CANARIAS = "METAR GCXO 101400Z 03020KT 9999 FEW030 22/15 Q1018";
const PARAGUAY = "METAR SGAS 101400Z 36010KT 9999 FEW040 30/18 Q1012";
const metarDe = (e) =>
  process.env.OGA_METAR ?? (["valle-cordillera", "chaco", "pettirossi", "yvytu-rape"].includes(e) ? PARAGUAY : CANARIAS);

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, strictPort: true },
});
let navegador;
try {
  await server.listen();
  const BASE = baseDe(server, PUERTO);
  navegador = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: CON_GPU
      ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
      : ["--headless=new"],
  });
  for (const escenario of ESCENARIOS) {
    const page = await navegador.newPage({ viewport: { width: 1000, height: 620 }, locale: "es-PY" });
    await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
    await page.goto(
      `${BASE}/?escenario=${escenario}&hora=14&leccion=despegue&tramo=guyrami&avion=jaz-20` +
        `&metar=${encodeURIComponent(metarDe(escenario))}`,
    );
    await page.waitForFunction(() => !!globalThis.__oga?.estado && !!globalThis.__oga?.laderaEn, null, {
      timeout: 240000,
    });
    await page.waitForTimeout(6000);
    const r = await page.evaluate(() => {
      const o = globalThis.__oga;
      const v = o.ladera().viento;
      const fuerza = Math.hypot(v.x, v.z);
      // De dónde viene, en grados: norte es −Z, este +X.
      const de = ((Math.atan2(-v.x, v.z) * 180) / Math.PI + 360) % 360;
      // Sin cabeceras con su sitio —un campo sin pista dibujada—, desde donde está el avión.
      const aqui = o.estado().position;
      const umbral = o.puntoDeFinal(0) ?? { x: aqui.x, z: aqui.z, suelo: o.suelo(aqui.x, aqui.z), cabecera: null };
      const cota = umbral.suelo;
      // La final: la senda de 3° sobre el umbral, a 50 ft de él.
      const final = (umbral.cabecera === null ? [] : [500, 1000, 2000, 3000, 5000, 8000]).map((d) => {
        const p = o.puntoDeFinal(d);
        const alto = Math.max(5, cota + 15 + d * Math.tan((3 * Math.PI) / 180) - o.suelo(p.x, p.z));
        return { d, alto: Math.round(alto), sube: +o.laderaEn(p.x, p.z, alto).toFixed(2) };
      });
      // El cuadro de cuarenta y ocho kilómetros alrededor del umbral —en Los Rodeos llega al Teide—, cada kilómetro.
      const cuadro = {};
      for (const alto of [150, 300, 1000]) {
        let max = { w: -Infinity };
        let min = { w: Infinity };
        let n = 0;
        let fuertes = 0;
        for (let i = -24; i <= 24; i++)
          for (let j = -24; j <= 24; j++) {
            const x = umbral.x + i * 1000;
            const z = umbral.z + j * 1000;
            const w = o.laderaEn(x, z, alto);
            n++;
            if (Math.abs(w) > 1) fuertes++;
            const sitio = { w: +w.toFixed(2), este: Math.round(x - umbral.x), sur: Math.round(z - umbral.z), suelo: Math.round(o.suelo(x, z)) };
            if (w > max.w) max = sitio;
            if (w < min.w) min = sitio;
          }
        cuadro[alto] = { max, min, n, fuertes };
      }
      /*
       * **La cumbre del cuadro** —el Teide desde Los Rodeos, el Roque de los Muchachos desde La Palma— y su
       * ladera de cara al viento y de espaldas: a 2, 4 y 6 km de la cumbre, a 300 y 1000 m sobre el suelo.
       */
      let cima = { x: umbral.x, z: umbral.z, h: -Infinity };
      for (let i = -48; i <= 48; i++)
        for (let j = -48; j <= 48; j++) {
          const x = umbral.x + i * 500;
          const z = umbral.z + j * 500;
          const h = o.suelo(x, z);
          if (h > cima.h) cima = { x, z, h };
        }
      const ux = v.x / (fuerza || 1);
      const uz = v.z / (fuerza || 1);
      const ladera = [];
      for (const lado of [-1, 1])
        for (const d of [2000, 4000, 6000])
          for (const alto of [300, 1000]) {
            const x = cima.x + lado * ux * d;
            const z = cima.z + lado * uz * d;
            ladera.push({ lado: lado < 0 ? "barlovento" : "sotavento", d, alto, suelo: Math.round(o.suelo(x, z)), w: +o.laderaEn(x, z, alto).toFixed(2) });
          }
      /*
       * **Y la costura del mapa fino con el del horizonte**: si el suelo salta al cruzarla, la ladera vería un
       * escalón que no está en el monte. El salto más grande a lo largo de los cuatro bordes, y lo que sube ahí.
       */
      const mitad = o.escenario().size / 2;
      let costura = { salto: 0, w: 0 };
      for (let k = -mitad; k <= mitad; k += 250)
        for (const [x0, z0, dx, dz] of [
          [mitad, k, 1, 0],
          [-mitad, k, -1, 0],
          [k, mitad, 0, 1],
          [k, -mitad, 0, -1],
        ]) {
          const salto = Math.abs(o.suelo(x0 + dx * 2, z0 + dz * 2) - o.suelo(x0 - dx * 2, z0 - dz * 2));
          if (salto > costura.salto) costura = { salto: +salto.toFixed(1), w: +o.laderaEn(x0, z0, 150).toFixed(2), x: x0, z: z0 };
        }
      return { fuerza: +fuerza.toFixed(1), de: Math.round(de), cabecera: umbral.cabecera, cota: Math.round(cota), final, cuadro, costura, cima: { ...cima, h: Math.round(cima.h), este: Math.round(cima.x - umbral.x), sur: Math.round(cima.z - umbral.z) }, ladera };
    });
    console.log(`\n  ${escenario} · viento de ${r.de}° a ${r.fuerza} m/s · cabecera ${r.cabecera} a ${r.cota} m`);
    console.log(`    final (3°): ${r.final.map((f) => `${f.d} m → ${f.alto} m sobre el suelo: ${f.sube > 0 ? "+" : ""}${f.sube}`).join(" · ")}`);
    for (const [alto, c] of Object.entries(r.cuadro))
      console.log(
        `    a ${alto} m sobre el suelo, ${c.n} puntos en 48×48 km: sube hasta +${c.max.w} m/s (${c.max.este} m al este, ${c.max.sur} al sur, suelo ${c.max.suelo} m)` +
          ` · baja hasta ${c.min.w} (${c.min.este}, ${c.min.sur}, suelo ${c.min.suelo} m) · más de 1 m/s en ${c.fuertes}`,
      );
    console.log(`    la cumbre del cuadro, ${r.cima.h} m, a ${r.cima.este} m al este y ${r.cima.sur} al sur del umbral:`);
    for (const lado of ["barlovento", "sotavento"])
      console.log(`      ${lado}: ${r.ladera.filter((q) => q.lado === lado).map((q) => `${q.d / 1000} km, ${q.alto} m (suelo ${q.suelo}): ${q.w > 0 ? "+" : ""}${q.w}`).join(" · ")}`);
    console.log(`    costura del mapa fino: el suelo salta hasta ${r.costura.salto} m en 4 m; la ladera ahí, a 150 m: ${r.costura.w} m/s`);
    await page.close();
  }
} finally {
  await navegador?.close();
  await server.close();
}

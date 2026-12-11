/**
 * **La costura del mapa fino con el del horizonte, como la ve el aire de la
 * ladera.** Si el suelo salta al cruzarla, la ladera vería un escalón que no
 * está en el monte: una raya de aire que sube o baja solo porque cambia el
 * mapa. Esto la recorre entera en cada campo, **solo sobre tierra** y con la
 * cota que ve el término —el agua como lámina—, y compara lo que da la ladera
 * encima de la costura con lo que da a un kilómetro a cada lado, por el mismo
 * monte. Y lo mismo en una raya de control a tres kilómetros por dentro, donde
 * no hay costura: lo que el monte da solo.
 *
 * El viento, de través a cada borde y a veinte nudos: el peor caso para un
 * escalón.
 *
 * Uso:
 *     OGA_PUERTO=5695 OGA_GPU=1 node scripts/ver-costura.mjs [escenario …]
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5695);
const CON_GPU = process.env.OGA_GPU === "1";
const ESCENARIOS = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["tenerife-norte", "el-hierro", "tenerife-sur", "la-palma", "yvytu-rape", "valle-cordillera", "pettirossi"];

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, strictPort: true },
});
let navegador;
let malas = 0;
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
    const page = await navegador.newPage({ viewport: { width: 800, height: 500 }, locale: "es-PY" });
    await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
    await page.goto(`${BASE}/?escenario=${escenario}&hora=14&leccion=despegue&tramo=guyrami&avion=jaz-20&meteo=`);
    await page.waitForFunction(() => !!globalThis.__oga?.cotaDelAire, null, { timeout: 240000 });
    await page.waitForTimeout(5000);
    const r = await page.evaluate(() => {
      const o = globalThis.__oga;
      const esc = o.escenario();
      const mitad = esc.size / 2;
      const nivel = esc.waterLevel;
      const U = 10.3;
      const ALTOS = [40, 150, 300];
      const tierra = (x, z) => o.cotaDelAire(x, z) > nivel + 0.5;
      /** Lo que da la ladera en una raya paralela al borde, a `dentro` metros de él, y a un kilómetro a cada lado. */
      const raya = (dentro, soloLaCostura) => {
        const res = { puntos: 0, salto: { aire: 0, dibujo: 0 }, peor: {} };
        for (const alto of ALTOS) res.peor[alto] = { an: 0 };
        for (const [ex, ez] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          // El viento de través al borde, hacia fuera.
          const v = { x: ex * U, z: ez * U };
          for (let k = -mitad + 200; k <= mitad - 200; k += 100) {
            const px = ex !== 0 ? ex * (mitad - dentro) : k;
            const pz = ez !== 0 ? ez * (mitad - dentro) : k;
            const ix = px - ex * 2, iz = pz - ez * 2, fx = px + ex * 2, fz = pz + ez * 2;
            if (!tierra(ix, iz) || !tierra(fx, fz)) continue;
            res.puntos++;
            const aire = Math.abs(o.cotaDelAire(fx, fz) - o.cotaDelAire(ix, iz));
            const dibujo = Math.abs(o.suelo(fx, fz) - o.suelo(ix, iz));
            if (soloLaCostura && dibujo > res.salto.dibujo) res.salto.dibujo = +dibujo.toFixed(1);
            if (soloLaCostura && aire > res.salto.aire)
              res.salto = { ...res.salto, aire: +aire.toFixed(1), x: Math.round(px), z: Math.round(pz), cota: Math.round(o.cotaDelAire(ix, iz)) };
            for (const alto of ALTOS) {
              const w = o.laderaEn(px, pz, alto, v);
              const wd = o.laderaEn(px - ex * 1000, pz - ez * 1000, alto, v);
              const wf = o.laderaEn(px + ex * 1000, pz + ez * 1000, alto, v);
              const an = Math.abs(w - 0.5 * (wd + wf));
              if (an > res.peor[alto].an)
                res.peor[alto] = { an: +an.toFixed(2), w: +w.toFixed(2), dentro: +wd.toFixed(2), fuera: +wf.toFixed(2), x: Math.round(px), z: Math.round(pz), salto: +aire.toFixed(1) };
            }
          }
        }
        return res;
      };
      return { mitad, costura: raya(0, true), control: raya(3000, false) };
    });
    console.log(`\n  ${escenario} · mapa fino de ${2 * r.mitad / 1000} km · ${r.costura.puntos} puntos de costura sobre tierra`);
    const s = r.costura.salto;
    console.log(`    salto del suelo al cruzarla: el del aire, hasta ${s.aire} m en 4 m (en ${s.x}, ${s.z}, a ${s.cota} m); el dibujado, hasta ${s.dibujo} m`);
    for (const alto of [40, 150, 300]) {
      const c = r.costura.peor[alto];
      const k = r.control.peor[alto];
      console.log(
        `    a ${alto} m: en la costura lo más raro es ${c.w ?? "—"} m/s contra ${c.dentro ?? "—"} dentro y ${c.fuera ?? "—"} fuera a 1 km` +
          ` (se aparta ${c.an} m/s; salto ${c.salto ?? "—"} m, en ${c.x}, ${c.z})` +
          ` · en la raya de control, a 3 km por dentro, se aparta como mucho ${k.an} m/s`,
      );
      if (c.an > Math.max(0.3, 2 * k.an)) malas++;
    }
    await page.close();
  }
  console.log(`\n  ${malas ? `${malas} alturas con la costura inventando ladera` : "la costura no inventa ladera en ningún campo"}`);
} finally {
  await navegador?.close();
  await server.close();
}

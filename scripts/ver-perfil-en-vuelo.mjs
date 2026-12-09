/**
 * **El perfil de la carta en el plano en vuelo, en foto** (#72, H224).
 *
 * Coloca el avión en la final de una carta de verdad —la RNP de la 01 de
 * Fuerteventura con el JAZ 90, la RNP Z de la 12 de Los Rodeos con el JAZ
 * 20—, abre el plano en el calco de la radio y lo fotografía en la tablet,
 * en el teléfono tumbado y en el portátil, a varias millas del umbral y
 * dos veces seguidas: entre una y otra el avión se ha movido en el perfil.
 *
 * Mide lo que se ve en píxeles de pantalla: que la concha cabe en la
 * pantalla, que el perfil se ve entero, la letra más chica del dibujo, y que
 * en el calco de las cifras el perfil no sale.
 *
 *   OGA_PUERTO=5693 OGA_GPU=1 OGA_FOTOS=/ruta node scripts/ver-perfil-en-vuelo.mjs
 */

import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const FOTOS = process.env.OGA_FOTOS ?? "/tmp/ver-perfil-en-vuelo";
mkdirSync(FOTOS, { recursive: true });

const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false } });
await server.listen();
const BASE = baseDe(server, PUERTO);
const CON_GPU = process.env.OGA_GPU === "1";
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: CON_GPU
    ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
    : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"],
});

const CASOS = [
  { escenario: "fuerteventura", avion: "jaz-90", nombre: "gcfv" },
  { escenario: "tenerife-norte", avion: "jaz-20", nombre: "gcxo" },
];
const PANTALLAS = [
  [1024, 600, true, "tablet"],
  [915, 412, true, "telefono"],
  [780, 360, true, "telefono-chico"],
  [1280, 800, false, "portatil"],
].filter(([, , , nombre]) => !process.env.OGA_SOLO || process.env.OGA_SOLO.split(",").includes(nombre));
/** A cuántas millas del umbral se pone el avión, y a cuántos pies sobre la senda de tres grados. */
const TOMAS = [
  [16, 0],
  [6, 300],
  [2.5, 0],
];

let fallos = 0;
const comprobar = (que, bien, detalle) => {
  if (!bien) fallos++;
  console.log(`  ${bien ? "✓" : "✗"} ${que}${detalle ? `: ${detalle}` : ""}`);
};

/** Corre en la página: lo que mide el perfil y la concha en la pantalla. */
function medir() {
  const j = globalThis.__oga.juegoParaTrazas();
  const perfil = document.querySelector('[data-hud="mapa-perfil"]');
  const concha = document.querySelector('[data-hud="mapa"] .concha');
  const plano = document.querySelector('[data-hud="mapa-fondo"]');
  const caja = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
  };
  let letra = Infinity;
  let chica = Infinity;
  if (perfil && !perfil.hidden)
    for (const t of perfil.querySelectorAll("text, tspan, .perfil-vuelo__cabeza, .perfil-vuelo__mins, .perfil-vuelo__mins small")) {
      const r = t.getBoundingClientRect();
      if (r.height < 1) continue;
      // El cuerpo de la letra en la pantalla: el de la hoja, por lo que encoge el dibujo y el zoom.
      const px = parseFloat(getComputedStyle(t).fontSize);
      const svg = t.closest("svg");
      const k = svg ? svg.getBoundingClientRect().width / svg.viewBox.baseVal.width : 1;
      const zoom = t.currentCSSZoom ?? 1;
      const enPantalla = px * (svg ? k : zoom);
      // La altura entre paréntesis va más chica, como en la carta: se cuenta aparte.
      if (t.matches(".iac-perfil__hgt, small")) chica = Math.min(chica, enPantalla);
      else letra = Math.min(letra, enPantalla);
    }
  // Lo que la concha tapa de los mandos táctiles: la palanca y el motor.
  const tapa = [];
  const c = concha?.getBoundingClientRect();
  for (const pad of document.querySelectorAll(".pad--stick, .pad--throttle")) {
    const r = pad.getBoundingClientRect();
    if (!c || r.width < 2 || getComputedStyle(pad).display === "none") continue;
    const x = Math.min(r.right, c.right) - Math.max(r.left, c.left);
    const y = Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top);
    if (x > 1 && y > 1) tapa.push(`${pad.classList.contains("pad--stick") ? "la palanca" : "el motor"} (${Math.round(x)}×${Math.round(y)} px)`);
  }
  return {
    tapa,
    ve: !!perfil && !perfil.hidden,
    perfil: caja(perfil),
    concha: caja(concha),
    plano: caja(plano),
    letra: Number.isFinite(letra) ? Math.round(letra * 10) / 10 : null,
    chica: Number.isFinite(chica) ? Math.round(chica * 10) / 10 : null,
    lectura: j.hud.mapa.perfil.lectura,
    ventana: [innerWidth, innerHeight],
  };
}

for (const [ancho, alto, dedo, pantalla] of PANTALLAS)
  for (const caso of CASOS) {
    const donde = `${caso.nombre} en ${pantalla} ${ancho}×${alto}`;
    const page = await navegador.newPage({ viewport: { width: ancho, height: alto }, hasTouch: dedo, isMobile: dedo });
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message.slice(0, 160)));
    try {
      await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
      await page.goto(
        `${BASE}/?escenario=${caso.escenario}&hora=12&leccion=aterrizaje&tramo=taguato-ruvicha&avion=${caso.avion}&meteo=`,
      );
      await page.waitForFunction(() => globalThis.__oga?.estado?.() && globalThis.__oga.juegoParaTrazas?.()?.hud, null, {
        timeout: 90000,
      });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1500);
      await page.evaluate(() => document.querySelector('[data-hud="mapa-boton"]')?.click());
      await page.waitForTimeout(900);
      for (const [millas, sobre] of TOMAS) {
        const puesto = await page.evaluate(
          ([millas, sobre]) => {
            const j = globalThis.__oga.juegoParaTrazas();
            const s = j.perfilDelPlano?.sitios;
            if (!s || !s.fuera) return null;
            const dx = s.fuera.x - s.hasta.x;
            const dz = s.fuera.z - s.hasta.z;
            const l = Math.hypot(dx, dz);
            const x = s.hasta.x + (dx / l) * millas * 1852;
            const z = s.hasta.z + (dz / l) * millas * 1852;
            // La cota del umbral, la del mundo, y la senda de tres grados desde quince metros.
            const cota = j.terrain?.runwayElevation ?? 0;
            const y = cota + 15 + Math.tan((3 * Math.PI) / 180) * millas * 1852 + sobre * 0.3048;
            globalThis.__oga.colocar(x, y, z, 75, Math.atan2(-dx, dz));
            globalThis.__oga.pilotoAutomatico?.(true);
            return { x, y, z };
          },
          [millas, sobre],
        );
        if (!puesto) {
          comprobar(`${donde}: hay carta en el perfil`, false, "sin sitios del perfil");
          break;
        }
        await page.waitForTimeout(1200);
        const a = await page.evaluate(medir);
        await page.screenshot({ path: `${FOTOS}/${caso.nombre}-${pantalla}-${millas}nm-a.png` });
        await page.waitForTimeout(1500);
        const b = await page.evaluate(medir);
        await page.screenshot({ path: `${FOTOS}/${caso.nombre}-${pantalla}-${millas}nm-b.png` });
        const dentro =
          a.concha &&
          a.perfil &&
          a.concha.x >= 0 &&
          a.concha.y >= 0 &&
          a.concha.x + a.concha.w <= ancho + 1 &&
          a.concha.y + a.concha.h <= alto + 1 &&
          a.perfil.y + a.perfil.h <= alto + 1;
        comprobar(
          `${donde} a ${millas} NM: el perfil se ve entero, y la concha cabe`,
          a.ve && dentro,
          `perfil ${JSON.stringify(a.perfil)}, plano ${JSON.stringify(a.plano)}, concha ${JSON.stringify(a.concha)}`,
        );
        comprobar(`${donde} a ${millas} NM: la concha no tapa los mandos`, a.tapa.length === 0, a.tapa.join(" · ") || "libres");
        // Diez píxeles como poco en la tablet y el teléfono, que es lo pedido; en el portátil se mira.
        comprobar(
          `${donde} a ${millas} NM: letra del perfil${dedo ? "" : " (se mira, no se exige)"}`,
          !dedo || (a.letra ?? 0) >= 10,
          `${a.letra} px, y la de las alturas entre paréntesis ${a.chica} px`,
        );
        comprobar(
          `${donde} a ${millas} NM: el avión se mueve en el perfil`,
          a.lectura && b.lectura && (a.lectura.transform !== b.lectura.transform || a.lectura.millas !== b.lectura.millas),
          `${a.lectura?.millas} ${a.lectura?.transform} → ${b.lectura?.millas} ${b.lectura?.transform} (${b.lectura?.clases || "dentro"})`,
        );
      }
      // En el calco de las cifras no sale: es del de la radio.
      await page.evaluate(() => globalThis.__oga.juegoParaTrazas().hud.setEscalera("cifra"));
      await page.waitForTimeout(400);
      const cifra = await page.evaluate(medir);
      comprobar(`${donde}: en Taguató no sale`, !cifra.ve, cifra.ve ? "se ve" : "");
      comprobar(`${donde}: sin errores en la página`, errores.length === 0, errores.slice(0, 2).join(" · "));
    } catch (e) {
      comprobar(`${donde}: se abre`, false, String(e).slice(0, 200));
    } finally {
      await page.close();
    }
  }

await navegador.close();
await server.close();
console.log(`\n  ${fallos ? `✗ ${fallos} fallos` : "✓ sin fallos"}; fotos en ${FOTOS}\n`);
process.exit(fallos ? 1 : 0);

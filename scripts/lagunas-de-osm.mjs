#!/usr/bin/env node
/**
 * **Las lagunas, balsas y embalses de un escenario**, con su contorno de
 * OpenStreetMap y la cota de su lámina medida en el relieve del juego.
 *
 *     npx tsx scripts/lagunas-de-osm.mjs pettirossi
 *     npx tsx scripts/lagunas-de-osm.mjs --todos
 *
 * Es el hermano de `relieve-fino.mjs --lagos`, y comparte con él cómo se
 * cosen las vías en anillos y cómo se simplifican (`osm-comun.mjs`). La
 * diferencia es de escala: allí son dos lagos conocidos, cada uno una
 * relación; aquí es todo el agua quieta que cabe en el mapa fino de un
 * escenario, que no se conoce de antemano y se pide a Overpass por recuadro.
 * Ver el ADR 0032, enmiendas H177 y H204.
 *
 * ## Qué entra y qué no
 *
 * - `natural=water`, `waterway=riverbank`, `landuse=reservoir` y
 *   `landuse=basin`, vías cerradas y relaciones `multipolygon`. Las de
 *   `basin=detention` e `infiltration` no: son hoyas de tormenta, secas casi
 *   todo el año, y darlas por agua enseñaría una laguna donde hay hierba.
 * - Las relaciones que pasan de tres veces el mapa fino no se piden enteras:
 *   son el río Paraguay, el Paraná o un embalse de cien kilómetros, y lo que
 *   de ellos cae aquí ya lo sabe la física por la cota o por `lagos.json`.
 * - Cada anillo se simplifica a quince metros, se recorta al mapa fino y se
 *   queda si pasa de media hectárea de agua, islas restadas.
 * - Lo que ya es agua para la física no entra: lo que tiene más de la mitad
 *   por debajo de la lámina del mundo (el mar, los ríos de casa) y lo que cae
 *   en el Ypacaraí o en Itaipú.
 * - Un río que baja no es una lámina: lo que corre (`water=river`,
 *   `stream`, `canal`…) entra solo si su relieve es llano. Ver `CORRE`.
 * - Dos etiquetas para la misma laguna (una vía `natural=water` dentro de su
 *   `landuse=reservoir`) son una lámina, no dos: se queda la de fuera.
 *
 * ## La cota
 *
 * La del relieve fino del escenario, el mismo `.bin` que pisa el juego: la
 * mediana de las muestras de dentro, más medio metro. Las cotas del mapa son
 * metros enteros y una lámina a la cota exacta de un llano parpadearía con
 * él; medio metro es menos que el error del relieve sobre el agua.
 *
 * ## Dónde va
 *
 * A `data/terrain/lagunas/<escenario>.json`, en metros del mundo del
 * escenario (x al este, z al sur, origen en su aeródromo, con la misma
 * proyección que sus mapas): cada anillo, una lista plana `x0, z0, x1, z1…`
 * sin repetir el primero. Pesa la mitad que en grados y el juego no tiene
 * que proyectar nada. Lo que se baja de Overpass queda en `datos/lagunas/`,
 * fuera de git.
 *
 * Licencia: base de datos derivada de OpenStreetMap, ODbL 1.0.
 */

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { conSuAerodromo, SCENARIOS } from "../src/world/scenarios.ts";
import { anillosDe, esperar, overpass, simplificarAnillo } from "./osm-comun.mjs";

const CACHE = "datos/lagunas";
const SALIDA = "data/terrain/lagunas";

/** El radio de los mapas del juego: ver `RADIO_DE_LOS_MAPAS` en `terrain.ts`. */
const R = 6371008;
const RAD = Math.PI / 180;

/** Cuánto se simplifica cada orilla, m. */
const TOLERANCIA = 15;
/** Lo más pequeño que entra, m². Media hectárea. */
const MINIMO = 5000;
/** Por encima de la mediana del relieve, m. Ver «La cota» arriba. */
const SOBRE_LA_MEDIANA = 0.5;
/** Las relaciones más grandes que esto, en veces el mapa fino, no se piden. */
const VECES_EL_MAPA = 3;

const ETIQUETAS = [
  '["natural"="water"]',
  '["waterway"="riverbank"]',
  '["landuse"~"^(reservoir|basin)$"]',
];
const SECAS = new Set(["detention", "infiltration"]);

/**
 * El agua que corre. Un río no es una lámina plana: baja. Entra solo si el
 * relieve de dentro no cae más de `CUESTA_DE_RIO` metros del diez al noventa
 * por ciento, que es lo que una lámina plana puede ser sin mentir; si cae
 * más, es un río que el relieve no talla, y eso es otro encargo (#44).
 */
const CORRE = new Set(["river", "stream", "canal", "ditch", "drain", "rapids", "riverbank"]);
const CUESTA_DE_RIO = 3;

/** Las relaciones de `lagos.json`: su agua ya la sabe el juego. */
const LAGOS = JSON.parse(readFileSync("data/terrain/lagos.json", "utf8")).lagos;

/**
 * Con caché en disco, y con paciencia: si los tres espejos fallan, otra
 * vuelta al minuto, a los dos, a los tres… hasta seis. Medido el día que se
 * extrajo: el principal con 502 y los otros dos con el despachador caído
 * durante ratos de diez minutos.
 */
async function pedirConCache(nombre, consulta) {
  const ruta = `${CACHE}/${nombre}.json`;
  if (existsSync(ruta)) return JSON.parse(readFileSync(ruta, "utf8"));
  let datos;
  for (let vuelta = 1; ; vuelta++) {
    try {
      datos = await overpass(consulta);
      break;
    } catch (e) {
      if (vuelta >= 6) throw e;
      console.warn(`  ⚠ vuelta ${vuelta} sin respuesta; otra dentro de ${vuelta} min`);
      await esperar(60000 * vuelta);
    }
  }
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(ruta, JSON.stringify(datos));
  return datos;
}

/** El área de un anillo en metros, con signo. */
function area(anillo) {
  let s = 0;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++)
    s += anillo[j][0] * anillo[i][1] - anillo[i][0] * anillo[j][1];
  return s / 2;
}

/** Sutherland–Hodgman contra el cuadrado del mapa fino, en metros. */
function recortar(anillo, mitad) {
  let p = anillo;
  const bordes = [
    (q) => q[0] >= -mitad,
    (q) => q[0] <= mitad,
    (q) => q[1] >= -mitad,
    (q) => q[1] <= mitad,
  ];
  const cortes = [
    (a, b) => corte(a, b, 0, -mitad),
    (a, b) => corte(a, b, 0, mitad),
    (a, b) => corte(a, b, 1, -mitad),
    (a, b) => corte(a, b, 1, mitad),
  ];
  for (let k = 0; k < 4 && p.length; k++) {
    const dentro = bordes[k];
    const salida = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[(i + p.length - 1) % p.length];
      const b = p[i];
      if (dentro(b)) {
        if (!dentro(a)) salida.push(cortes[k](a, b));
        salida.push(b);
      } else if (dentro(a)) salida.push(cortes[k](a, b));
    }
    p = salida;
  }
  return p;
}
function corte(a, b, eje, valor) {
  const t = (valor - a[eje]) / (b[eje] - a[eje]);
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
}

function dentroXZ(anillo, x, z) {
  let si = false;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [xa, za] = anillo[i];
    const [xb, zb] = anillo[j];
    if (za > z !== zb > z && x < ((xb - xa) * (z - za)) / (zb - za) + xa) si = !si;
  }
  return si;
}

async function hacerEscenario(base) {
  const esc = await conSuAerodromo(base);
  const o = esc.aerodrome?.origin;
  if (!o) throw new Error(`${base.id} no tiene aeródromo con origen`);
  const relieveJson = JSON.parse(readFileSync(`data/terrain/${esc.id}.json`, "utf8"));
  const bin = readFileSync(`data/terrain/${esc.id}.bin`);
  const alturas = new Int16Array(bin.buffer, bin.byteOffset, bin.byteLength / 2);
  const n = relieveJson.resolucion;
  const lado = relieveJson.tamanoM;
  const mitad = lado / 2;
  const paso = lado / (n - 1);
  const k = Math.cos(o.lat * RAD);
  const aMetros = (la, lo) => [((lo - o.lon) * R * Math.PI * k) / 180, -((la - o.lat) * R * Math.PI) / 180];
  /** La cota del relieve fino, bilineal, en metros del mundo. */
  const cota = (x, z) => {
    const gx = Math.max(0, Math.min(n - 1.0001, (x + mitad) / paso));
    const gz = Math.max(0, Math.min(n - 1.0001, (z + mitad) / paso));
    const c = Math.floor(gx);
    const f = Math.floor(gz);
    const tx = gx - c;
    const tz = gz - f;
    const h = (ff, cc) => alturas[ff * n + cc];
    return (
      (h(f, c) * (1 - tx) + h(f, c + 1) * tx) * (1 - tz) + (h(f + 1, c) * (1 - tx) + h(f + 1, c + 1) * tx) * tz
    );
  };

  const dLat = ((mitad * 1.02) / (R * Math.PI)) * 180;
  const dLon = dLat / k;
  const caja = `${(o.lat - dLat).toFixed(5)},${(o.lon - dLon).toFixed(5)},${(o.lat + dLat).toFixed(5)},${(o.lon + dLon).toFixed(5)}`;
  console.log(`${esc.id} · recuadro ${caja} · ${lado / 1000} km · lámina del mundo ${esc.waterLevel} m`);

  const vias = await pedirConCache(
    `${esc.id}-vias`,
    `[out:json][timeout:300];\n(\n${ETIQUETAS.map((e) => `  way${e}(${caja});`).join("\n")}\n);\nout geom;`,
  );
  const cajas = await pedirConCache(
    `${esc.id}-relaciones`,
    `[out:json][timeout:300];\n(\n${ETIQUETAS.map((e) => `  relation${e}(${caja});`).join("\n")}\n);\nout tags bb;`,
  );
  const grande = VECES_EL_MAPA * 2 * dLat;
  const pedibles = [];
  for (const r of cajas.elements) {
    const b = r.bounds;
    const alto = b.maxlat - b.minlat;
    const ancho = (b.maxlon - b.minlon) * k;
    if (alto > grande || ancho > grande) console.log(`  sin pedir, por grande: relation/${r.id} ${r.tags?.name ?? ""}`);
    else if (LAGOS.some((l) => l.de === `osm relation/${r.id}`)) console.log(`  ya en lagos.json: relation/${r.id}`);
    else pedibles.push(r.id);
  }
  const relaciones = pedibles.length
    ? await pedirConCache(`${esc.id}-relaciones-geom`, `[out:json][timeout:300];\nrelation(id:${pedibles.join(",")});\nout geom;`)
    : { elements: [] };

  /** Cada candidata: sus anillos en grados, de dónde sale y sus etiquetas. */
  const candidatas = [];
  for (const w of vias.elements) {
    const g = (w.geometry ?? []).map((p) => [p.lat, p.lon]);
    if (g.length < 4) continue;
    const a = g[0];
    const b = g[g.length - 1];
    if (a[0] !== b[0] || a[1] !== b[1]) continue;
    candidatas.push({ de: `way/${w.id}`, tags: w.tags ?? {}, exteriores: [g], interiores: [] });
  }
  for (const r of relaciones.elements) {
    const papel = (rol) =>
      (r.members ?? [])
        .filter((m) => m.type === "way" && (m.role || "outer") === rol && m.geometry?.length > 1)
        .map((m) => m.geometry.map((p) => [p.lat, p.lon]));
    candidatas.push({ de: `relation/${r.id}`, tags: r.tags ?? {}, exteriores: anillosDe(papel("outer")), interiores: anillosDe(papel("inner")) });
  }

  const lagosEnMetros = LAGOS.map((l) => ({
    exteriores: l.exteriores.map((a) => a.map(([la, lo]) => aMetros(la, lo))),
    interiores: l.interiores.map((a) => a.map(([la, lo]) => aMetros(la, lo))),
  }));
  const enUnLago = (x, z) =>
    lagosEnMetros.some((l) => l.exteriores.some((a) => dentroXZ(a, x, z)) && !l.interiores.some((a) => dentroXZ(a, x, z)));

  const descartes = { secas: 0, pequenas: 0, yaAgua: 0, lago: 0, rios: 0, repetidas: 0 };
  const hechas = [];
  for (const c of candidatas) {
    if (c.tags.landuse === "basin" && SECAS.has(c.tags.basin)) {
      descartes.secas++;
      continue;
    }
    const aXZ = (anillo) => {
      const s = simplificarAnillo(anillo, TOLERANCIA).map(([la, lo]) => aMetros(la, lo));
      // Cerrado en OSM; aquí sin el punto repetido.
      s.pop();
      return recortar(s, mitad);
    };
    const exteriores = c.exteriores.map(aXZ).filter((a) => a.length >= 3 && Math.abs(area(a)) > 1);
    const interiores = c.interiores.map(aXZ).filter((a) => a.length >= 3 && Math.abs(area(a)) > 1);
    // Las que se quedan en una raya al simplificarlas, o fuera del mapa: pequeñas.
    if (!exteriores.length) descartes.pequenas++;
    // Cada exterior con sus islas es una laguna aparte: cada una, su cota.
    for (const ex of exteriores) {
      const islas = interiores.filter((i) => dentroXZ(ex, i[0][0], i[0][1]));
      const superficie = Math.abs(area(ex)) - islas.reduce((t, i) => t + Math.abs(area(i)), 0);
      if (superficie < MINIMO) {
        descartes.pequenas++;
        continue;
      }
      // Las muestras del relieve dentro, a una rejilla que dé unas cuatrocientas.
      const xs = ex.map((p) => p[0]);
      const zs = ex.map((p) => p[1]);
      const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      const d = Math.max(4, Math.sqrt(superficie / 400));
      const dentro = [];
      for (let z = z0 + d / 2; z < z1; z += d)
        for (let x = x0 + d / 2; x < x1; x += d)
          if (dentroXZ(ex, x, z) && !islas.some((i) => dentroXZ(i, x, z))) dentro.push([x, z]);
      if (!dentro.length) dentro.push(...ex);
      const cotas = dentro.map(([x, z]) => cota(x, z)).sort((a, b) => a - b);
      const mediana = cotas[Math.floor(cotas.length / 2)];
      const bajoLaLamina = cotas.filter((h) => h < esc.waterLevel).length / cotas.length;
      if (bajoLaLamina > 0.5 || mediana + SOBRE_LA_MEDIANA <= esc.waterLevel) {
        descartes.yaAgua++;
        continue;
      }
      const cuesta = cotas[Math.floor(cotas.length * 0.9)] - cotas[Math.floor(cotas.length * 0.1)];
      const corre = CORRE.has(c.tags.water) || c.tags.waterway === "riverbank";
      if (corre && cuesta > CUESTA_DE_RIO) {
        descartes.rios++;
        continue;
      }
      const [cx, cz] = dentro[Math.floor(dentro.length / 2)];
      if (enUnLago(cx, cz)) {
        descartes.lago++;
        continue;
      }
      hechas.push({
        de: c.de,
        tipo: c.tags.water ?? c.tags.landuse ?? c.tags.waterway ?? c.tags.natural,
        cuesta,
        nombre: c.tags.name ?? null,
        cota: +(mediana + SOBRE_LA_MEDIANA).toFixed(1),
        superficie,
        exterior: ex,
        islas,
        muestra: [cx, cz],
      });
    }
  }

  // La misma laguna con dos etiquetas: se queda la más grande.
  hechas.sort((a, b) => b.superficie - a.superficie);
  const quedan = [];
  for (const h of hechas) {
    const dentroDeOtra = quedan.some(
      (q) => dentroXZ(q.exterior, h.muestra[0], h.muestra[1]) && !q.islas.some((i) => dentroXZ(i, h.muestra[0], h.muestra[1])),
    );
    if (dentroDeOtra) descartes.repetidas++;
    else quedan.push(h);
  }

  const plano = (a) => a.flatMap(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10]);
  const salida = {
    fuente: "OpenStreetMap: lagunas, balsas y embalses del mapa fino, simplificados a 15 m",
    licencia: "© colaboradores de OpenStreetMap, ODbL 1.0",
    escenario: esc.id,
    origen: { lat: o.lat, lon: o.lon },
    lagunas: quedan.map((h) => ({
      de: h.de,
      ...(h.nombre ? { nombre: h.nombre } : {}),
      cota: h.cota,
      exterior: plano(h.exterior),
      islas: h.islas.map(plano),
    })),
  };
  mkdirSync(SALIDA, { recursive: true });
  const texto = `${JSON.stringify(salida)}\n`;
  writeFileSync(`${SALIDA}/${esc.id}.json`, texto);
  const ha = quedan.reduce((t, h) => t + h.superficie, 0) / 10000;
  const kb = Buffer.byteLength(texto) / 1024;
  console.log(
    `  ${candidatas.length} candidatas → ${quedan.length} lagunas, ${ha.toFixed(1)} ha, ${kb.toFixed(1)} KB` +
      ` (fuera: ${descartes.secas} secas, ${descartes.pequenas} de menos de media hectárea,` +
      ` ${descartes.yaAgua} ya agua, ${descartes.lago} en un lago, ${descartes.rios} ríos con cuesta,` +
      ` ${descartes.repetidas} repetidas)`,
  );
  for (const h of quedan.slice(0, 12))
    console.log(
      `    ${h.de} ${h.tipo} ${h.nombre ?? ""}: ${(h.superficie / 10000).toFixed(1)} ha, cota ${h.cota} m,` +
        ` del 10 al 90 % del relieve ${h.cuesta.toFixed(1)} m`,
    );
  console.log(`  → ${SALIDA}/${esc.id}.json`);
  return { id: esc.id, lagunas: quedan.length, ha, kb };
}

const args = process.argv.slice(2);
const conRelieve = SCENARIOS.filter((s) => existsSync(`data/terrain/${s.id}.bin`));
// En el orden en que se piden: así se adelanta el que corre prisa.
const elegidos = args.includes("--todos")
  ? conRelieve
  : args.map((id) => conRelieve.find((s) => s.id === id)).filter(Boolean);
if (!elegidos.length) {
  console.error(`Uso: npx tsx scripts/lagunas-de-osm.mjs <escenario…> | --todos`);
  console.error(`Escenarios: ${conRelieve.map((s) => s.id).join(", ")}`);
  process.exit(1);
}
for (const s of elegidos) {
  try {
    const r = await hacerEscenario(s);
    // Con `LAGUNAS_RESUMEN=fichero`, una línea por escenario según sale.
    if (process.env.LAGUNAS_RESUMEN)
      appendFileSync(
        process.env.LAGUNAS_RESUMEN,
        `${r.id}\t${r.lagunas} contornos\t${r.ha.toFixed(1)} ha\t${r.kb.toFixed(1)} KB\t${new Date().toISOString()}\n`,
      );
  } catch (e) {
    // Uno que falle no para los demás: se vuelve a lanzar y la caché ahorra lo hecho.
    console.error(`  ✗ ${s.id}: ${e.message ?? e}`);
  }
}

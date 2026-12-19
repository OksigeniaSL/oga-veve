#!/usr/bin/env node
/**
 * **El lado verde y el lado seco de cada isla, medidos** (#87).
 *
 * El alisio llega del nordeste, choca con la montaña, sube, se enfría y deja
 * el agua en la cara que lo recibe; la otra se queda sin nada. Desde el aire
 * se ve la raya donde cambia. Para que la instructora la señale hace falta
 * saber **dónde está**, y eso no se pone a ojo: sale de dos datos que el
 * juego ya tiene.
 *
 * - **El relieve** (Copernicus GLO-30, el mapa lejano de cada isla): la
 *   cresta. Se cruza la isla con rectas en la dirección del alisio, una cada
 *   kilómetro, y en cada una la cresta es lo más alto: ahí el aire deja de
 *   subir y empieza a bajar. La cara de barlovento queda antes, la de
 *   sotavento después.
 * - **La ortofoto** (PNOA del IGN, el encuadre «horizonte»): el verde. En
 *   cada recta se mide cuánto verde hay en cada cara con el índice de exceso
 *   de verde (`2G − R − B` entre `R + G + B`), el de toda la vida para separar
 *   vegetación de suelo desnudo en una foto en color (Woebbecke et al.,
 *   1995). Solo se queda el tramo de cresta donde la cara de barlovento sale
 *   **claramente** más verde que la de sotavento: donde no, no hay línea que
 *   enseñar, y la instructora no la señala.
 *
 * **El viento no es uno.** El alisio llega a Canarias del primer cuadrante:
 * más del nordeste en invierno y más del norte en verano, cuando el
 * anticiclón de las Azores sube. Los escenarios del juego lo soplan entre 25
 * y 40 grados (`vientoDominante` en `src/world/scenarios.ts`), y con uno solo
 * se perdía media isla: con 40 grados las rectas de Tenerife corren a lo
 * largo de la Dorsal y la cresta de todas es el Teide, así que la raya entre
 * el valle de La Orotava y el de Güímar no salía. Se mide con el alisio del
 * norte, del nornordeste, del nordeste y entre medias, y se queda cada tramo
 * donde alguno de ellos da la raya; de dos tramos a menos de
 * `JUNTOS` se queda el de más contraste.
 *
 * Sale `data/hitos/lado-verde-y-seco.json`, en latitud y longitud, que el
 * juego pasa al marco de cada escenario como los destacados. Hace falta
 * `ffmpeg` para leer la ortofoto, como en `ortofoto-publica.mjs`.
 *
 *   node scripts/lado-verde-y-seco.mjs
 */

import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = new URL('..', import.meta.url).pathname;
const R = 6_371_000;

/**
 * Las islas: con qué escenario se leen el relieve y la ortofoto, desde qué
 * cumbre se busca la isla —la de `data/hitos/destacados.json`, de
 * OpenStreetMap— y de dónde sopla el alisio en ese escenario.
 */
const ISLAS = [
  { isla: 'tenerife', escenario: 'tenerife-norte', cumbre: [28.27269, -16.64227] },
  { isla: 'gran-canaria', escenario: 'gran-canaria', cumbre: [27.96193, -15.57177] },
  { isla: 'la-palma', escenario: 'la-palma', cumbre: [28.75423, -17.88489] },
];

/** De dónde sopla el alisio, grados: del norte al nordeste. Ver la cabecera. */
const ALISIOS = [0, 15, 30, 45];

/** A cuánto se juntan dos tramos de cresta medidos con vientos distintos, m. */
const JUNTOS = 1200;

/** Cada cuánto se cruza la isla con una recta, m. */
const ENTRE_RECTAS = 1000;
/** Cada cuánto se mira a lo largo de la recta, m: un píxel de la ortofoto. */
const PASO = 135;
/** Hasta dónde se mide cada cara desde la cresta, m: lo que se ve de una ladera desde arriba. */
const CARA = 6000;
/** Lo mínimo de cara que tiene que haber a cada lado para medirla, m. */
const CARA_MINIMA = 2000;
/**
 * **Cuánto más verde tiene que ser la cara de barlovento**, en el índice: una
 * décima parte de su recorrido de −1 a 1 ya es la diferencia entre un pinar o
 * una laurisilva y un tabaibal sobre picón, que es lo que se ve. Por debajo,
 * las dos caras se parecen y no hay raya que señalar.
 */
const CONTRASTE = 0.035;
/**
 * A cuánto de la cresta se toma el punto que se mira en cada cara, m: lo
 * bastante lejos para que sea ladera y no la propia cresta, y lo bastante
 * cerca para que caiga dentro de lo medido.
 */
const A_LA_CARA = 2500;

const ffmpegRgb = (ruta) =>
  new Promise((listo, falla) => {
    const p = spawn('ffmpeg', ['-v', 'error', '-i', ruta, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    const trozos = [];
    p.stdout.on('data', (t) => trozos.push(t));
    p.on('close', (code) => (code === 0 ? listo(Buffer.concat(trozos)) : falla(new Error(`ffmpeg salió con ${code}`))));
  });

function relieve(escenario) {
  const meta = JSON.parse(readFileSync(join(RAIZ, 'data', 'terrain', `${escenario}-lejos.json`), 'utf8'));
  const b = readFileSync(join(RAIZ, 'data', 'terrain', `${escenario}-lejos.bin`));
  const alturas = new Int16Array(b.buffer, b.byteOffset, b.length / 2);
  const res = meta.resolucion;
  const paso = meta.tamanoM / (res - 1);
  const mitad = meta.tamanoM / 2;
  const { lat: lat0, lon: lon0 } = meta.origen;
  const k = Math.cos((lat0 * Math.PI) / 180);
  // La misma proyección que `copernicus-a-relieve.mjs`: x al este, y al norte.
  const aXY = (lat, lon) => [((lon - lon0) * R * Math.PI * k) / 180, ((lat - lat0) * R * Math.PI) / 180];
  const aLatLon = (x, y) => [lat0 + (y * 180) / (R * Math.PI), lon0 + (x * 180) / (R * Math.PI * k)];
  const celda = (x, y) => {
    const col = Math.round((x + mitad) / paso);
    const fila = Math.round((-y + mitad) / paso);
    if (col < 0 || fila < 0 || col >= res || fila >= res) return -1;
    return fila * res + col;
  };
  const cota = (x, y) => {
    const i = celda(x, y);
    return i < 0 ? 0 : alturas[i];
  };
  return { res, paso, mitad, alturas, aXY, aLatLon, celda, cota };
}

async function ortofoto(escenario) {
  const meta = JSON.parse(readFileSync(join(RAIZ, 'data', 'ortho', `${escenario}-horizonte.json`), 'utf8'));
  const rgb = await ffmpegRgb(join(RAIZ, 'data', 'ortho', `${escenario}-horizonte.jpg`));
  const { ancho, alto } = meta.pixeles;
  const n = 256 * 2 ** meta.zoom;
  const x0 = meta.esquina.col * 256;
  const y0 = meta.esquina.fila * 256;
  /** El índice de exceso de verde en un punto, con los nueve píxeles de alrededor. */
  return (lat, lon) => {
    const rad = (lat * Math.PI) / 180;
    const px = Math.round(((lon + 180) / 360) * n - x0);
    const py = Math.round(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n - y0);
    let suma = 0;
    let cuantos = 0;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const x = px + dx;
        const y = py + dy;
        if (x < 0 || y < 0 || x >= ancho || y >= alto) continue;
        const i = (y * ancho + x) * 3;
        const r = rgb[i];
        const g = rgb[i + 1];
        const b = rgb[i + 2];
        suma += (2 * g - r - b) / (r + g + b + 1);
        cuantos++;
      }
    return cuantos ? suma / cuantos : null;
  };
}

/** La isla en el mapa de relieve: lo que está sobre el mar y se toca con la cumbre. */
function laIsla(rel, cumbre) {
  const { res, alturas } = rel;
  const dentro = new Uint8Array(res * res);
  const [x, y] = rel.aXY(cumbre[0], cumbre[1]);
  const inicio = rel.celda(x, y);
  const cola = [inicio];
  dentro[inicio] = 1;
  while (cola.length) {
    const i = cola.pop();
    const f = Math.floor(i / res);
    const c = i % res;
    for (const [df, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ff = f + df;
      const cc = c + dc;
      if (ff < 0 || cc < 0 || ff >= res || cc >= res) continue;
      const j = ff * res + cc;
      if (dentro[j] || alturas[j] <= 0) continue;
      dentro[j] = 1;
      cola.push(j);
    }
  }
  return dentro;
}

const media = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN);

async function medirLaIsla({ isla, escenario, cumbre }) {
  const rel = relieve(escenario);
  const verde = await ortofoto(escenario);
  const dentro = laIsla(rel, cumbre);
  const enLaIsla = (x, y) => {
    const i = rel.celda(x, y);
    return i >= 0 && dentro[i] === 1;
  };
  const todos = [];
  const resumenes = [];
  for (const vientoDe of ALISIOS) {
    const { tramos, resumen } = conUnViento(rel, verde, enLaIsla, cumbre, vientoDe);
    resumenes.push({ vientoDe, ...resumen });
    for (const t of tramos) todos.push({ ...t, vientoDe });
  }
  // De mayor a menor contraste, y fuera el que cae encima de uno ya puesto.
  todos.sort((a, b) => b.indice[0] - b.indice[1] - (a.indice[0] - a.indice[1]));
  const tramos = [];
  for (const t of todos) {
    const [x, y] = rel.aXY(t.cresta[0], t.cresta[1]);
    const cerca = tramos.some((o) => {
      const [ox, oy] = rel.aXY(o.cresta[0], o.cresta[1]);
      return Math.hypot(ox - x, oy - y) < JUNTOS;
    });
    if (!cerca) tramos.push(t);
  }
  for (const r of resumenes)
    console.log(
      `${isla}, alisio de ${r.vientoDe}°: ${r.rectas} rectas, ${r.conRaya} con raya · verde a barlovento ${r.verdeBarlovento}, a sotavento ${r.verdeSotavento}`,
    );
  console.log(`${isla}: ${tramos.length} tramos de raya`);
  return { isla, medido: resumenes, tramos };
}

function conUnViento(rel, verde, enLaIsla, cumbre, vientoDe) {
  // Hacia dónde va el aire: del rumbo del que viene, la vuelta. En x al este e y al norte.
  const va = ((vientoDe + 180) * Math.PI) / 180;
  const w = [Math.sin(va), Math.cos(va)];
  const p = [-w[1], w[0]];
  const [cx, cy] = rel.aXY(cumbre[0], cumbre[1]);
  const tramos = [];
  const todasBarlovento = [];
  const todasSotavento = [];
  // Ochenta kilómetros a cada lado cubren la isla más larga, y lo que cae al mar no cuenta.
  for (let s = -80_000; s <= 80_000; s += ENTRE_RECTAS) {
    const muestras = [];
    for (let t = -80_000; t <= 80_000; t += PASO) {
      const x = cx + p[0] * s + w[0] * t;
      const y = cy + p[1] * s + w[1] * t;
      if (!enLaIsla(x, y)) continue;
      const [lat, lon] = rel.aLatLon(x, y);
      const v = verde(lat, lon);
      if (v === null) continue;
      muestras.push({ t, x, y, ele: rel.cota(x, y), v, lat, lon });
    }
    if (muestras.length < (2 * CARA_MINIMA) / PASO) continue;
    // La cresta: lo más alto de la recta.
    let cresta = muestras[0];
    for (const m of muestras) if (m.ele > cresta.ele) cresta = m;
    const barlovento = muestras.filter((m) => m.t < cresta.t && cresta.t - m.t <= CARA);
    const sotavento = muestras.filter((m) => m.t > cresta.t && m.t - cresta.t <= CARA);
    if (barlovento.length * PASO < CARA_MINIMA || sotavento.length * PASO < CARA_MINIMA) continue;
    const vb = media(barlovento.map((m) => m.v));
    const vs = media(sotavento.map((m) => m.v));
    todasBarlovento.push(vb);
    todasSotavento.push(vs);
    if (vb - vs < CONTRASTE) continue;
    const cerca = (lista, d) =>
      lista.reduce((a, m) => (Math.abs(Math.abs(m.t - cresta.t) - d) < Math.abs(Math.abs(a.t - cresta.t) - d) ? m : a));
    const mv = cerca(barlovento, A_LA_CARA);
    const ms = cerca(sotavento, A_LA_CARA);
    const punto = (m) => [Number(m.lat.toFixed(5)), Number(m.lon.toFixed(5)), m.ele];
    tramos.push({
      cresta: punto(cresta),
      verde: punto(mv),
      seco: punto(ms),
      indice: [Number(vb.toFixed(3)), Number(vs.toFixed(3))],
    });
  }
  const resumen = {
    rectas: todasBarlovento.length,
    conRaya: tramos.length,
    verdeBarlovento: Number(media(todasBarlovento).toFixed(3)),
    verdeSotavento: Number(media(todasSotavento).toFixed(3)),
  };
  return { tramos, resumen };
}

const islas = [];
for (const i of ISLAS) islas.push(await medirLaIsla(i));

writeFileSync(
  join(RAIZ, 'data', 'hitos', 'lado-verde-y-seco.json'),
  `${JSON.stringify(
    {
      fuente:
        'Relieve: Copernicus DEM GLO-30 (mapa lejano de cada escenario). Verde: ortofoto PNOA del IGN, encuadre horizonte. Medido con scripts/lado-verde-y-seco.mjs.',
      licencia: 'Copernicus DEM: licencia de uso libre de Copernicus · PNOA: CC BY 4.0 scne.es',
      islas,
    },
    null,
    1,
  )}\n`,
);

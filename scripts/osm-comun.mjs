/**
 * Lo que comparten los extractores de OpenStreetMap.
 *
 * Vive aparte porque hay dos —el del aeródromo y el de la ciudad— y la política
 * de reintentos de Overpass es de esas cosas que, duplicadas, se corrigen en una
 * copia y no en la otra.
 *
 * Cero dependencias, como todo lo de aquí.
 */

const OVERPASS = process.env.OVERPASS ?? 'https://overpass-api.de/api/interpreter';

/**
 * Dónde preguntar, por orden. El principal se satura a diario.
 *
 * **Y solo espejos del mundo entero**, como en `osm-a-aerodromo.mjs`: aquí
 * seguía `overpass.osm.ch`, que sirve Suiza y nada más, y a las lagunas de
 * Guaraní y de Encarnación les contestó cero vías con un 200.
 */
const ESPEJOS = [
  OVERPASS,
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

export const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/** Lo que se espera a un espejo antes de darlo por colgado, ms. Ver `overpass`. */
const PLAZO = 180000;

/**
 * Overpass es gratuito y lo mantienen voluntarios, así que se satura. Un 504 o
 * un 429 no significan que la consulta esté mal: significan «ahora no». Se
 * reintenta con espera creciente y, si el servidor principal sigue sin dar
 * señales, se prueba en un espejo. Sin esto, extraer era una tirada de dados a
 * media tarde.
 */
export async function overpass(query) {
  let ultimo;
  for (const servidor of ESPEJOS) {
    for (let intento = 0; intento < 3; intento++) {
      if (intento) await esperar(5000 * intento);
      let res;
      try {
        // El tipo de contenido y el identificador no son opcionales: sin ellos
        // Overpass devuelve 406 sin más explicación. Y el identificador es de
        // cortesía además de obligatorio.
        res = await fetch(servidor, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'oga-veve/0.1 (+https://github.com/OksigeniaSL/oga-veve)',
          },
          body: 'data=' + encodeURIComponent(query),
          /*
           * **Y con reloj.**
           *
           * `fetch` no tiene plazo por su cuenta: un espejo que acepta la
           * conexión y no contesta nunca deja la extracción colgada para
           * siempre, y la política de reintentos de aquí abajo —que es el
           * motivo de que este fichero exista— no llega a ejecutarse. Medido
           * extrayendo hitos: veinticinco minutos parado en una conexión
           * abierta a un espejo, con cero bytes en cola y sin un solo mensaje.
           *
           * Tres minutos es más de lo que tarda cualquier consulta de estos
           * extractores —la más gorda, el viario de Asunción, no llega a uno—
           * y menos de lo que tarda nadie en notar que algo va mal.
           */
          signal: AbortSignal.timeout(PLAZO),
        });
      } catch (err) {
        ultimo = err;
        console.warn(`  ⚠ ${servidor}: ${err.message ?? err}, reintentando…`);
        continue;
      }
      if (res.ok) {
        /*
         * **Y un 200 que no es JSON, también.** Un espejo saturado contesta
         * a veces con su página de error en XML y un 200; leerlo como JSON
         * lanzaba fuera de este bucle y la extracción se paraba sin probar
         * el siguiente.
         */
        let datos;
        const texto = await res.text();
        try {
          datos = JSON.parse(texto);
        } catch {
          const nota = texto.match(/<remark>([^<]*)<\/remark>|<p><strong[^>]*>([^<]*)<\/strong>([^<]*)/);
          ultimo = new Error(
            `Overpass (${servidor}) contestó algo que no es JSON: ${(nota?.slice(1).filter(Boolean).join(" ") ?? texto.slice(0, 120)).trim()}`,
          );
          console.warn(`  ⚠ ${ultimo.message}, reintentando…`);
          continue;
        }
        /*
         * **Y un 200 con nota al pie es un fallo disfrazado.**
         *
         * Cuando a Overpass se le acaba el tiempo o la memoria a media
         * consulta no devuelve un error: devuelve un 200 con la lista de
         * elementos **vacía** y un `remark` explicándolo. Quien no lo mire se
         * lleva un resultado que parece bueno y dice que allí no hay nada.
         *
         * Medido extrayendo hitos: Lanzarote salió sin un solo hito —ni
         * Arrecife, que tiene sesenta mil habitantes y estaba a cinco
         * kilómetros de la pista— y el escenario de al lado, con un cuadro que
         * se solapa con el suyo, sí lo encontró. Un dato vacío que se versiona
         * es peor que una extracción que falla, porque la que falla se ve.
         */
        /*
         * Y sin la fecha de su copia de la base de datos, tampoco: es un
         * espejo sin datos, que contesta a todo con nada.
         */
        if (!/^\d{4}-\d\d-\d\dT/.test(datos?.osm3s?.timestamp_osm_base ?? '')) {
          ultimo = new Error(`Overpass (${servidor}) contestó sin base de datos al día`);
          console.warn(`  ⚠ ${ultimo.message}, reintentando…`);
          continue;
        }
        if (datos?.remark) {
          ultimo = new Error(`Overpass (${servidor}) avisó: ${datos.remark}`);
          console.warn(`  ⚠ ${ultimo.message}, reintentando…`);
          continue;
        }
        return datos;
      }
      ultimo = new Error(`Overpass (${servidor}) respondió ${res.status}`);
      // Un 400 es culpa de la consulta: reintentar no la va a arreglar.
      if (res.status === 400) throw ultimo;
      console.warn(`  ⚠ ${ultimo.message}, reintentando…`);
    }
  }
  throw ultimo;
}

/** Distancia de un punto al segmento a-b. */
export function aLaRecta([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const largo = dx * dx + dy * dy;
  const t = largo === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / largo));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Douglas-Peucker. Se simplifica aquí y no en el juego: se hace una vez. */
export function simplificar(puntos, tol) {
  if (puntos.length < 3) return puntos;
  let peor = 0;
  let cual = 0;
  for (let i = 1; i < puntos.length - 1; i++) {
    const d = aLaRecta(puntos[i], puntos[0], puntos[puntos.length - 1]);
    if (d > peor) {
      peor = d;
      cual = i;
    }
  }
  if (peor <= tol) return [puntos[0], puntos[puntos.length - 1]];
  return [
    ...simplificar(puntos.slice(0, cual + 1), tol).slice(0, -1),
    ...simplificar(puntos.slice(cual), tol),
  ];
}

/**
 * La proyección local: grados a metros con el origen en el aeródromo.
 *
 * Equirrectangular, que a veinte kilómetros del origen se desvía centímetros y
 * es la misma cuenta que usa el extractor de relieve. **Tienen que ser la
 * misma**: si el asfalto y el terreno no se proyectan igual, el aeropuerto
 * queda flotando.
 */
export const R_TIERRA = 6371000;
export function proyector(lat0, lon0) {
  const k = Math.cos((lat0 * Math.PI) / 180);
  return (lat, lon) => [
    ((lon - lon0) * (R_TIERRA * Math.PI * k)) / 180,
    ((lat - lat0) * (R_TIERRA * Math.PI)) / 180,
  ];
}

// ── Los anillos de un multipolígono, en grados ─────────────────────────────

const RAD = Math.PI / 180;

/** Une las vías de un multipolígono en anillos cerrados. */
export function anillosDe(vias) {
  const sueltas = vias.map((v) => v.slice());
  const anillos = [];
  while (sueltas.length) {
    let anillo = sueltas.shift();
    let cerrado = () => {
      const a = anillo[0];
      const b = anillo[anillo.length - 1];
      return a[0] === b[0] && a[1] === b[1];
    };
    while (!cerrado()) {
      const fin = anillo[anillo.length - 1];
      const i = sueltas.findIndex((v) => {
        const a = v[0];
        const b = v[v.length - 1];
        return (a[0] === fin[0] && a[1] === fin[1]) || (b[0] === fin[0] && b[1] === fin[1]);
      });
      if (i < 0) break;
      let v = sueltas.splice(i, 1)[0];
      if (v[0][0] !== fin[0] || v[0][1] !== fin[1]) v = v.reverse();
      anillo = anillo.concat(v.slice(1));
    }
    if (cerrado() && anillo.length >= 4) anillos.push(anillo);
  }
  return anillos;
}

/**
 * Douglas–Peucker en metros, sobre un anillo cerrado de [lat, lon]. Lo usan
 * los lagos (`relieve-fino.mjs --lagos`) y las lagunas (`lagunas-de-osm.mjs`).
 */
export function simplificarAnillo(anillo, tolerancia) {
  const lat0 = anillo[0][0];
  const k = Math.cos(lat0 * RAD);
  const xy = anillo.map(([la, lo]) => [lo * RAD * R_TIERRA * k, la * RAD * R_TIERRA]);
  const guardar = new Uint8Array(anillo.length);
  guardar[0] = 1;
  guardar[anillo.length - 1] = 1;
  // El punto más lejano del primero, para partir el anillo en dos tramos.
  let lejos = 0;
  let dLejos = -1;
  for (let i = 1; i < xy.length - 1; i++) {
    const d = Math.hypot(xy[i][0] - xy[0][0], xy[i][1] - xy[0][1]);
    if (d > dLejos) {
      dLejos = d;
      lejos = i;
    }
  }
  guardar[lejos] = 1;
  const pila = [[0, lejos], [lejos, anillo.length - 1]];
  while (pila.length) {
    const [a, b] = pila.pop();
    let peor = -1;
    let cual = -1;
    const [ax, ay] = xy[a];
    const [bx, by] = xy[b];
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy || 1;
    for (let i = a + 1; i < b; i++) {
      const t = Math.max(0, Math.min(1, ((xy[i][0] - ax) * dx + (xy[i][1] - ay) * dy) / l2));
      const d = Math.hypot(xy[i][0] - ax - t * dx, xy[i][1] - ay - t * dy);
      if (d > peor) {
        peor = d;
        cual = i;
      }
    }
    if (peor > tolerancia) {
      guardar[cual] = 1;
      pila.push([a, cual], [cual, b]);
    }
  }
  return anillo.filter((_, i) => guardar[i]).map(([la, lo]) => [+la.toFixed(6), +lo.toFixed(6)]);
}

/** Si un punto cae dentro de un anillo, por paridad. */
export function dentroDelAnillo(anillo, la, lo) {
  let si = false;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [ya, xa] = anillo[i];
    const [yb, xb] = anillo[j];
    if (ya > la !== yb > la && lo < ((xb - xa) * (la - ya)) / (yb - ya) + xa) si = !si;
  }
  return si;
}

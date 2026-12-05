/**
 * **El tráfico en un puesto concreto, mirado** (H152, ADR 0027): uno del tráfico de un tipo dado, sentado en un
 * puesto dado y sacado cuando se dice; o traído a aterrizar a un puesto dado. Es la palanca del banco
 * (`sentarTrafico`, `sacarDelPuesto` y `traerAlPuesto` en las sondas) con el juego de verdad, para ver lo que
 * solo se había visto en las pruebas: la avioneta y el bimotor saliendo de cada puesto de la GA 1 de Los
 * Rodeos por su vuelta pintada y llegando al AG1 por la suya (H105, H149 y H150).
 *
 * Mira, con lo que hay en la ficha:
 *
 * 1. Que se sienta en el puesto pedido, con el tipo pedido, mirando como aparca, y que espera.
 * 2. Que al sacarle sale por su vuelta pintada (`vueltaDeSalida`), o en el AG1 por la recta a la boca de la Y,
 *    y pasa por la boca de la Y.
 * 3. Llegando, que acaba en el puesto pedido y con qué rumbo.
 * 4. De la GA 2 (H157), que el tractor la lleva hacia delante y la suelta sobre el eje de la W, y que de ahí rueda
 *    sola: con una foto al soltarla y otra rodando.
 * 5. Llegando a la GA 2 (H162), que para en el eje de la W, que el tractor la mete de espaldas y nada hacia delante,
 *    que acaba en el puesto mirando como aparca, y que no se queda quieta y suelta en la W: con fotos al engancharla,
 *    empujándola y aparcada.
 *
 * Y saca fotos desde encima de la GA 1 y desde la cabina de quien juega, con la tarjeta de verdad (`OGA_GPU=1`).
 *
 * Uso: `node scripts/ver-trafico-en-su-puesto.mjs carpeta caso…`, cada caso `sale:tipo@puesto` o
 * `llega:tipo@puesto`, y con `+otro` el puesto que se coge antes con otro sentado (`llega:bimotor@AG1+AG2`).
 * Con `OGA_PUERTO`, `OGA_PRISA` (2 si no se dice), `OGA_ESCENARIO` (Los Rodeos), `OGA_AVION` (JAZ 20),
 * `OGA_VIENTO` (`300/10`, la cabecera) y `OGA_TU_PUESTO`, el puesto de quien juega (`AG3`).
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const [FOTOS, ...CASOS] = process.argv.slice(2);
if (!FOTOS || !CASOS.length) {
  console.error("  uso: node scripts/ver-trafico-en-su-puesto.mjs carpeta sale:bimotor@AG3 llega:bimotor@AG1+AG2 …");
  process.exit(2);
}
mkdirSync(FOTOS, { recursive: true });
const CON_GPU = process.env.OGA_GPU === "1";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5601);
const PRISA = Number(process.env.OGA_PRISA ?? 2);
const ESCENARIO = process.env.OGA_ESCENARIO ?? "tenerife-norte";
const AVION = process.env.OGA_AVION ?? "jaz-20";
const VIENTO = process.env.OGA_VIENTO ? `&viento=${process.env.OGA_VIENTO}` : "";
const ICAO = { "tenerife-norte": "gcxo", "tenerife-sur": "gcts" }[ESCENARIO];
const ficha = ICAO ? JSON.parse(readFileSync(`data/aerodromes/${ICAO}.aero.json`, "utf8")) : null;
const puestoDeLaFicha = (ref) => ficha?.parkingPositions.find((p) => p.ref === ref);
// La boca de la Y en la losa de la GA 1, donde acaba la raya de entrada del AG1 (H105, H149).
const BOCA_DE_LA_Y = puestoDeLaFicha("AG1")?.entrada?.[0] ?? null;

const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false } });
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: CON_GPU
    ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
    : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"],
});
const fallos = [];
const f = (v, d = 1) => (typeof v === "number" ? v.toFixed(d) : String(v));
const rumboEntre = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
/** La rueda de morro del tráfico, que es la que sigue la raya pintada: ver `MORRO_DEL_TRAFICO`. */
const RUEDA = { avioneta: 3.2, bimotor: 3.0, turbohelice: 10.4, reactor: 13.2 };
const ruedaDe = (q) => {
  const r = (q.rumbo * Math.PI) / 180;
  const d = RUEDA[q.tipo] ?? 0;
  return { x: q.x + Math.sin(r) * d, z: q.z - Math.cos(r) * d };
};
/** Lo más cerca que pasa la rueda de morro de un punto de la ficha, m, por los tramos entre muestras. */
const pasaA = (traza, xy) => {
  const p = { x: xy[0], z: -xy[1] };
  const rs = traza.map(ruedaDe);
  let d = rs.length ? Math.hypot(rs[0].x - p.x, rs[0].z - p.z) : Infinity;
  for (let i = 1; i < rs.length; i++) {
    const [a, b] = [rs[i - 1], rs[i]];
    const l2 = (b.x - a.x) ** 2 + (b.z - a.z) ** 2;
    const k = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / l2)) : 0;
    d = Math.min(d, Math.hypot(a.x + (b.x - a.x) * k - p.x, a.z + (b.z - a.z) * k - p.z));
  }
  return d;
};

/** Una foto desde encima del puesto, o de lo que se pida, con la cámara de verdad clonada. */
async function fotoDesdeEncima(page, nombre, centro, alto = 75) {
  const datos = await page.evaluate(
    ([c, alto]) => {
      const o = globalThis.__oga;
      const cam = o.camaraViva().clone();
      const y = o.estado().position?.y ?? 600;
      cam.position.set(c.x, y + alto, c.z + alto * 0.35);
      cam.lookAt(c.x, y, c.z);
      cam.updateMatrixWorld();
      const pintor = o.pintor();
      pintor.render(o.escena(), cam);
      return pintor.domElement.toDataURL("image/png");
    },
    [centro, alto],
  );
  writeFileSync(`${FOTOS}/${nombre}.png`, Buffer.from(datos.split(",")[1], "base64"));
}

async function caso(texto) {
  const [, modo, tipo, ref, otro] = texto.match(/^(sale|llega):([a-z]+)@([A-Z0-9]+)(?:\+([A-Z0-9]+))?$/) ?? [];
  if (!modo) {
    fallos.push(`«${texto}» no es un caso`);
    return;
  }
  const nombre = `${modo}-${tipo}-${ref}${process.env.OGA_VIENTO ? "-" + process.env.OGA_VIENTO.split("/")[0] : ""}`;
  const tuPuesto = process.env.OGA_TU_PUESTO ?? (ref === "AG1" ? "AG3" : "AG1");
  const page = await navegador.newPage({ viewport: { width: 1280, height: 720 }, locale: "es-PY" });
  page.on("pageerror", (e) => fallos.push(`${nombre}: error de página: ${e.message}`));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(`${BASE}/?escenario=${ESCENARIO}&hora=12&leccion=despegue&avion=${AVION}&puesto=${tuPuesto}${VIENTO}`);
  await page.waitForFunction(() => globalThis.__oga?.aeronave?.().deVerdad === true, null, { timeout: 180000 });
  await page.waitForTimeout(3000);
  const p = puestoDeLaFicha(ref);
  const centro = { x: p.xy[0], z: -p.xy[1] };
  // Y de la GA 2, entre el puesto y donde le suelta el tractor en la W (H157).
  const conTractorHasta = p.aip?.conTractorHasta ?? null;
  /*
   * Y de los de la plataforma comercial (H166), encima del puesto, un poco hacia su calle: el power-back del turbohélice
   * va de espaldas hasta ella. Ni la boca de la Y ni la vuelta pintada son de ellos: solo se miran en la GA 1.
   */
  const deLaGA1 = (p.aip?.salePor ?? []).includes("Y");
  const deLaGA = deLaGA1 || !!conTractorHasta;
  const centroGA = conTractorHasta
    ? { x: (centro.x + -1055) / 2, z: (centro.z + -600) / 2 }
    : deLaGA
      ? { x: (centro.x + -1165) / 2, z: (centro.z + -632) / 2 }
      : centro;
  let mOtro = null;
  if (otro) {
    mOtro = await page.evaluate(([o]) => globalThis.__oga.sentarTrafico("avioneta", o), [otro]);
    console.log(`${nombre}: sentada una avioneta en el ${otro}, ${mOtro}`);
  }
  /** Si el sentado en el otro puesto sigue ahí, y desde cuándo no. */
  let otroSeFue = null;
  const t0 = Date.now();
  const mirarAlOtro = async () => {
    if (!mOtro || otroSeFue !== null) return;
    const sigue = await page.evaluate((m) => {
      const o = globalThis.__oga;
      const d = o.traficoPorDentro().find((x) => x.matricula === m);
      return d ? { camino: d.camino, recorrido: d.recorrido, cedido: d.cedido, quieto: d.quieto, aguarda: d.aguarda } : null;
    }, mOtro);
    if (!sigue) {
      otroSeFue = (Date.now() - t0) / 1000;
      console.log(`${nombre}: el sentado en el ${otro} (${mOtro}) ya no está, a los ${f(otroSeFue, 0)} s de reloj de pared`);
    } else ultimoDelOtro = sigue;
  };
  let ultimoDelOtro = null;
  const m = await page.evaluate(
    ([modo, tipo, ref]) => (modo === "sale" ? globalThis.__oga.sentarTrafico(tipo, ref) : globalThis.__oga.traerAlPuesto(tipo, ref)),
    [modo, tipo, ref],
  );
  if (!m) {
    fallos.push(`${nombre}: no hay nadie callado en la frecuencia, o el tipo no vuela aquí`);
    await page.close();
    return;
  }
  const muestra = () =>
    page.evaluate((m) => {
      const o = globalThis.__oga;
      const q = o.trafico().find((x) => x.matricula === m);
      const d = o.traficoPorDentro().find((x) => x.matricula === m);
      return q
        ? { x: q.x, z: q.z, rumbo: q.rumbo, tipo: q.tipo, camino: d?.camino, puesto: d?.puesto ?? null, tractor: d?.conTractor ?? false, tractorEn: d?.tractor ?? null, cedido: d?.cedido, aguarda: d?.aguarda, frenteATi: d?.frenteATi, velocidad: d?.velocidad, reloj: o.reloj() }
        : null;
    }, m);
  const traza = [];
  if (modo === "sale") {
    await page.waitForTimeout(500);
    const q0 = await muestra();
    console.log(`${nombre}: ${m} sentado, ${JSON.stringify(q0)}`);
    if (q0?.tipo !== tipo) fallos.push(`${nombre}: es ${q0?.tipo}`);
    // La rueda de morro, en la parada; y mirando como aparca.
    const r0 = q0 ? ruedaDe(q0) : null;
    const enEl = r0 && Math.hypot(r0.x - centro.x, r0.z - centro.z);
    console.log(`${nombre}: la rueda de morro a ${f(enEl, 2)} m de la parada`);
    if (!(enEl < 1)) fallos.push(`${nombre}: la rueda de morro no está en la parada del ${ref} (${f(enEl)} m)`);
    if (q0) traza.push(q0);
    await fotoDesdeEncima(page, `${nombre}-0-sentado`, centroGA);
    await page.evaluate(() => globalThis.__oga.ponerVista("cockpit"));
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${FOTOS}/${nombre}-0-desde-la-cabina.png` });
    await page.evaluate(() => globalThis.__oga.ponerVista("chase"));
    await page.evaluate((m) => globalThis.__oga.sacarDelPuesto(m), m);
    await page.evaluate((v) => globalThis.__oga.acelerar(v), PRISA);
    let rodado = 0;
    let antes = q0;
    let fotos = 0;
    /** De la GA 2: lo que va con el tractor, hacia delante y hacia atrás, y dónde la suelta. */
    let conElTractor = { delante: 0, atras: 0, suelta: null, rodadoAlSoltar: null };
    let haciaAtras = 0;
    let conTractorAlgunaVez = !!q0?.tractor;
    /*
     * De la GA 2, más rato (H160): suelta en la W, la torre puede retenerla hasta que pase uno que aterriza, y espera allí
     * con el motor en marcha; se acaba igual en cuanto ha rodado lo suyo.
     */
    for (let i = 0; i < (conTractorHasta ? 2000 : 480); i++) {
      await page.waitForTimeout(250);
      const q = await muestra();
      if (!q) {
        const u = traza.at(-1);
        console.log(`${nombre}: se retira tras rodar ${f(rodado)} m; lo último, cedido ${f(u?.cedido)} s, aguarda ${f(u?.aguarda)} s, frente a ti ${u?.frenteATi}`);
        break;
      }
      rodado += Math.hypot(q.x - antes.x, q.z - antes.z);
      // Lo que va de espaldas, con el morro adelante o atrás según su rumbo (H166): el power-back del turbohélice.
      {
        const r = (antes.rumbo * Math.PI) / 180;
        const avance = (q.x - antes.x) * Math.sin(r) - (q.z - antes.z) * Math.cos(r);
        if (avance < 0) haciaAtras -= avance;
        if (q.tractor) conTractorAlgunaVez = true;
      }
      if (conTractorHasta && antes.tractor) {
        const r = (antes.rumbo * Math.PI) / 180;
        const avance = (q.x - antes.x) * Math.sin(r) - (q.z - antes.z) * Math.cos(r);
        if (avance > 0) conElTractor.delante += avance;
        else conElTractor.atras -= avance;
      }
      if (conTractorHasta && antes.tractor && !q.tractor && !conElTractor.suelta) {
        conElTractor.suelta = { x: q.x, z: q.z, rumbo: q.rumbo };
        conElTractor.sueltaA = q.reloj;
        conElTractor.rodadoAlSoltar = rodado;
        console.log(`${nombre}: suelta en (${f(q.x)}, ${f(-q.z)}), al ${f(q.rumbo, 0)}, tras ${f(rodado)} m con el tractor`);
        // Y mirando como la dejó el tractor (H161): se iba de golpe al rumbo del último trozo del remolque.
        if (rumboEntre(q.rumbo, antes.rumbo) > 3)
          fallos.push(`${nombre}: al soltarla gira de golpe del ${f(antes.rumbo, 0)} al ${f(q.rumbo, 0)}`);
        // Lo que lleva dicho la frecuencia al soltarla (H160): su «rodando» espera a que el tractor se vaya.
        const dicho = await page.evaluate(() => globalThis.__oga.dichoTodo());
        console.log(`${nombre}: dicho al soltarla, ${JSON.stringify(Object.fromEntries(Object.entries(dicho).map(([k, v]) => [k, v.slice(-4)])))}`);
        await fotoDesdeEncima(page, `${nombre}-5-suelta`, centroGA);
        await page.evaluate(() => globalThis.__oga.ponerVista("cockpit"));
        await page.waitForTimeout(300);
        await page.screenshot({ path: `${FOTOS}/${nombre}-5-suelta-desde-la-cabina.png` });
        await page.evaluate(() => globalThis.__oga.ponerVista("chase"));
      }
      // Y suelta, el rato de poner en marcha (H158): del tractor ido al primer medio metro que rueda, en reloj del juego.
      if (conElTractor.suelta && conElTractor.echaAAndar === undefined && Math.hypot(q.x - conElTractor.suelta.x, q.z - conElTractor.suelta.z) > 0.5) {
        conElTractor.echaAAndar = q.reloj - conElTractor.sueltaA;
        console.log(`${nombre}: suelta, echa a andar a los ${f(conElTractor.echaAAndar, 1)} s de juego`);
      }
      if (conElTractor.rodadoAlSoltar !== null && rodado > conElTractor.rodadoAlSoltar + 25 && fotos < 9) {
        fotos = 9;
        await fotoDesdeEncima(page, `${nombre}-6-rodando-sola`, { x: q.x, z: q.z });
      }
      traza.push(q);
      antes = q;
      // De la GA 2 el tractor la lleva unos veinte metros, hasta el punto de la W más cercano que cabe a 30° (H160).
      const marcas = conTractorHasta ? [6, 12, 18] : [8, 22, 40, 65];
      if (fotos < marcas.length && rodado > marcas[fotos]) {
        await fotoDesdeEncima(page, `${nombre}-${++fotos}-a-${marcas[fotos - 1]}-m`, centroGA);
        if (fotos === 2) {
          await page.evaluate(() => globalThis.__oga.ponerVista("cockpit"));
          await page.waitForTimeout(300);
          await page.screenshot({ path: `${FOTOS}/${nombre}-2-desde-la-cabina.png` });
          await page.evaluate(() => globalThis.__oga.ponerVista("chase"));
        }
      }
      if (deLaGA1 && BOCA_DE_LA_Y && pasaA([q], BOCA_DE_LA_Y) < 3 && fotos >= marcas.length) break;
      if (rodado > 160) break;
    }
    // Y si se ha parado, quién le para: cediéndote el paso (`cedido`), fuera de un tramo que no es suyo (`aguarda`) o por
    // otro del tráfico (`atascado`).
    const porDentro = await page.evaluate((m) => {
      const o = globalThis.__oga;
      const d = o.traficoPorDentro().find((x) => x.matricula === m);
      const tramos = o.traficoTramos().filter((x) => x.matricula !== m).map((x) => ({ m: x.matricula, sale: x.sale, empuja: x.empuja }));
      return d
        ? { velocidad: d.velocidad, recorrido: d.recorrido, espera: d.espera, cedido: d.cedido, aguarda: d.aguarda, atascado: d.atascado, frenteATi: d.frenteATi, fase: o.fase(), tramosDeOtros: tramos, tuyos: o.trafico().filter((x) => x.matricula !== m).map((x) => x.matricula) }
        : null;
    }, m);
    console.log(`${nombre}: al acabar, ${JSON.stringify(porDentro)}`);
    const aparca = q0?.rumbo;
    const vuelta = p.aip?.vueltaDeSalida;
    const porLaVuelta = vuelta ? Math.max(...vuelta.raya.map((xy) => pasaA(traza, xy))) : null;
    const porLaBoca = deLaGA1 && BOCA_DE_LA_Y && traza.length ? pasaA(traza, BOCA_DE_LA_Y) : null;
    // Del «R» con la (1), el turbohélice en power-back (H166): de espaldas, sin tractor, y lo que se dijo por la radio.
    const dichoDeEl = await page.evaluate(() => {
      const d = globalThis.__oga.dichoTodo();
      return Object.fromEntries(Object.entries(d).filter(([k]) => /otro|torre/.test(k)).map(([k, v]) => [k, v.slice(-5)]));
    });
    console.log(`${nombre}: de espaldas ${f(haciaAtras)} m, ${conTractorAlgunaVez ? "con" : "sin"} tractor; dicho ${JSON.stringify(dichoDeEl)}`);
    if (tipo === "turbohelice" && p.aip?.porPotencia && p.aip?.salida === "R") {
      if (!(haciaAtras > 30)) fallos.push(`${nombre}: no sale de espaldas (${f(haciaAtras)} m)`);
      if (conTractorAlgunaVez) fallos.push(`${nombre}: sale con tractor`);
    }
    if (conTractorHasta) {
      // La W de verdad, sin las rayas pintadas: donde la suelta, encima de su eje.
      const ejes = ficha.taxiways.filter((t) => t.ref === conTractorHasta && !t.soloPintada).map((t) => t.path);
      const aLaCalle = (q) => {
        let d = Infinity;
        for (const linea of ejes)
          for (let i = 1; i < linea.length; i++) {
            const [a, b] = [linea[i - 1], linea[i]];
            const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
            const k = l2 > 0 ? Math.max(0, Math.min(1, ((q.x - a[0]) * (b[0] - a[0]) + (-q.z - a[1]) * (b[1] - a[1])) / l2)) : 0;
            d = Math.min(d, Math.hypot(a[0] + (b[0] - a[0]) * k - q.x, a[1] + (b[1] - a[1]) * k + q.z));
          }
        return d;
      };
      const s = conElTractor.suelta;
      console.log(
        `${nombre}: con el tractor, ${f(conElTractor.delante)} m hacia delante y ${f(conElTractor.atras, 2)} hacia atrás; suelta a ${f(s && aLaCalle(s), 2)} m del eje de la ${conTractorHasta}; rueda sola ${f(s ? rodado - conElTractor.rodadoAlSoltar : null)} m`,
      );
      if (!s) fallos.push(`${nombre}: el tractor no la suelta`);
      else if (!(aLaCalle(s) < 1)) fallos.push(`${nombre}: la suelta a ${f(aLaCalle(s), 2)} m del eje de la ${conTractorHasta}`);
      // Hacia delante, al menos lo que hay de su centro en el puesto al eje de la calle (H160), y nada hacia atrás.
      if (!(conElTractor.delante > aLaCalle(q0) - 0.5) || conElTractor.atras > 0.5) fallos.push(`${nombre}: el tractor no la lleva hacia delante`);
      // Y si suelta no rueda, cuántas veces le dijo la torre que esperase (H160): la retenida espera en la W, no vuelve.
      const esperas = s
        ? await page.evaluate(() => Object.values(globalThis.__oga.dichoTodo()).flat().filter((c) => c === "torre.holdPosition").length)
        : 0;
      if (s && !(rodado - conElTractor.rodadoAlSoltar > 20)) fallos.push(`${nombre}: suelta, no rueda (la torre dijo «hold position» ${esperas} veces)`);
      // Los doce segundos de `PONE_EN_MARCHA`, con uno de margen por la muestra (H158).
      if (s && !(conElTractor.echaAAndar > 11)) fallos.push(`${nombre}: suelta, echa a andar sin poner en marcha (${f(conElTractor.echaAAndar, 1)} s)`);
    }
    console.log(
      `${nombre}: espera al ${f(aparca, 0)}, rueda ${f(rodado)} m; lo más lejos de su vuelta pintada ${f(porLaVuelta, 2)} m; de la boca de la Y ${f(porLaBoca)} m`,
    );
    if (vuelta && !(porLaVuelta < 1)) fallos.push(`${nombre}: no va por su vuelta pintada (${f(porLaVuelta, 2)} m)`);
    if (porLaBoca !== null && !(porLaBoca < 5)) fallos.push(`${nombre}: no pasa por la boca de la Y (${f(porLaBoca)} m)`);
  } else {
    await page.evaluate((v) => globalThis.__oga.acelerar(v), Math.max(PRISA, 4));
    let fotos = 0;
    let quieto = 0;
    let ultimo = null;
    /** A la GA 2 (H162): dónde se le engancha el tractor, lo que la lleva, y lo más que está quieta y suelta en la W. */
    const ejesDeLaCalle = conTractorHasta ? ficha.taxiways.filter((t) => t.ref === conTractorHasta && !t.soloPintada).map((t) => t.path) : [];
    const aSuCalle = (q) => {
      let d = Infinity;
      for (const linea of ejesDeLaCalle)
        for (let i = 1; i < linea.length; i++) {
          const [a, b] = [linea[i - 1], linea[i]];
          const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
          const k = l2 > 0 ? Math.max(0, Math.min(1, ((q.x - a[0]) * (b[0] - a[0]) + (-q.z - a[1]) * (b[1] - a[1])) / l2)) : 0;
          d = Math.min(d, Math.hypot(a[0] + (b[0] - a[0]) * k - q.x, a[1] + (b[1] - a[1]) * k + q.z));
        }
      return d;
    };
    const meter = { enganche: null, delante: 0, atras: 0, metida: null, fotos: 0, quietaEnLaW: 0, desde: null, viene: null, seEngancha: null, fotosViniendo: 0 };
    for (let i = 0; i < 2400; i++) {
      await page.waitForTimeout(250);
      if (i % 8 === 0) await mirarAlOtro();
      const q = await muestra();
      if (!q) {
        if (ultimo) break;
        continue;
      }
      const cerca = Math.hypot(q.x - centro.x, q.z - centro.z);
      if (cerca < 160) traza.push(q);
      const marcas = [90, 40, 15];
      if (fotos < marcas.length && cerca < marcas[fotos]) {
        await page.evaluate((v) => globalThis.__oga.acelerar(v), PRISA);
        await fotoDesdeEncima(page, `${nombre}-${++fotos}-a-${marcas[fotos - 1]}-m`, centroGA);
        if (fotos === 2) {
          await page.evaluate(() => globalThis.__oga.ponerVista("cockpit"));
          await page.waitForTimeout(300);
          await page.screenshot({ path: `${FOTOS}/${nombre}-2-desde-la-cabina.png` });
          await page.evaluate(() => globalThis.__oga.ponerVista("chase"));
        }
      }
      if (conTractorHasta) {
        if (q.tractor && !meter.enganche) {
          meter.enganche = { ...q, rueda: ruedaDe(q) };
          /*
           * Y el tractor, que viene rodando desde donde espera en la GA 2 (H163): dónde aparece, a cuánto de ella y en qué
           * fase; y las fotos de cuando viene y de cuando se engancha.
           */
          const t = q.tractorEn;
          meter.viene = t && { fase: t.fase, lejos: Math.hypot(t.x - q.x, t.z - q.z), x: t.x, z: t.z, reloj: q.reloj };
          console.log(
            `${nombre}: parada en (${f(q.x)}, ${f(-q.z)}), al ${f(q.rumbo, 0)}, el centro a ${f(aSuCalle(q), 2)} m del eje de la ${conTractorHasta} y la rueda de morro a ${f(aSuCalle(ruedaDe(q)), 2)}; el tractor ${
              t ? `${t.fase}, en (${f(t.x)}, ${f(-t.z)}), a ${f(meter.viene.lejos)} m` : "sin ver"
            }`,
          );
          await page.evaluate((v) => globalThis.__oga.acelerar(v), PRISA);
          await fotoDesdeEncima(page, `${nombre}-3-viene-el-tractor`, centroGA);
        }
        if (q.tractorEn && meter.fotosViniendo < 1 && q.tractorEn.fase === "llegando" && meter.viene && Math.hypot(q.tractorEn.x - meter.viene.x, q.tractorEn.z - meter.viene.z) > 15)
          await fotoDesdeEncima(page, `${nombre}-3a-viniendo-${++meter.fotosViniendo}`, centroGA);
        /*
         * Enganchado, o ya empujando: con sus seis segundos de apagar cumplidos mientras viene, el tráfico empuja en cuanto
         * se engancha, y «enganchado» dura un fotograma, menos que lo que va de una muestra a otra.
         */
        if (["enganchado", "empujando", "frenado"].includes(q.tractorEn?.fase) && !meter.seEngancha) {
          meter.seEngancha = q.reloj;
          console.log(`${nombre}: el tractor, enganchado a los ${f(q.reloj - (meter.viene?.reloj ?? q.reloj), 1)} s de pararse`);
          await fotoDesdeEncima(page, `${nombre}-3b-enganchada`, centroGA);
        }
        if (ultimo?.tractor) {
          const r = (ultimo.rumbo * Math.PI) / 180;
          const avance = (q.x - ultimo.x) * Math.sin(r) - (q.z - ultimo.z) * Math.cos(r);
          if (avance > 0) meter.delante += avance;
          else meter.atras -= avance;
          if (meter.fotos < 2 && meter.atras > [8, 16][meter.fotos]) await fotoDesdeEncima(page, `${nombre}-4-empujando-a-${[8, 16][meter.fotos++]}-m`, centroGA);
        }
        if (meter.enganche && !q.tractor && !meter.metida) {
          meter.metida = q;
          await fotoDesdeEncima(page, `${nombre}-5-aparcada`, centroGA);
          await page.evaluate(() => globalThis.__oga.ponerVista("cockpit"));
          await page.waitForTimeout(300);
          await page.screenshot({ path: `${FOTOS}/${nombre}-5-aparcada-desde-la-cabina.png` });
          await page.evaluate(() => globalThis.__oga.ponerVista("chase"));
        }
        // Quieta y suelta en la W, en reloj del juego.
        const suelta = !q.tractor && aSuCalle(q) < 6 && ultimo && Math.hypot(q.x - ultimo.x, q.z - ultimo.z) < 0.01;
        if (suelta) meter.desde ??= q.reloj;
        else meter.desde = null;
        if (meter.desde !== null) meter.quietaEnLaW = Math.max(meter.quietaEnLaW, q.reloj - meter.desde);
      }
      quieto = ultimo && Math.hypot(q.x - ultimo.x, q.z - ultimo.z) < 0.01 && cerca < 20 ? quieto + 1 : 0;
      ultimo = q;
      // A la GA 2, quieta en la W esperando al tractor no ha acabado: acaba metida.
      if (quieto > 12 && (!conTractorHasta || meter.metida)) break;
    }
    await fotoDesdeEncima(page, `${nombre}-4-parado`, centroGA);
    if (conTractorHasta) {
      const e = meter.enganche;
      console.log(
        `${nombre}: con el tractor, ${f(meter.atras)} m hacia atrás y ${f(meter.delante, 2)} hacia delante; quieta y suelta en la W como mucho ${f(meter.quietaEnLaW, 1)} s`,
      );
      if (!e) fallos.push(`${nombre}: no se le engancha el tractor`);
      // Y viene rodando (H163): aparece lejos, llegando, y se engancha después.
      if (e && !(meter.viene?.fase === "llegando" && meter.viene.lejos > 15))
        fallos.push(`${nombre}: el tractor no viene rodando (${meter.viene ? `${meter.viene.fase}, a ${f(meter.viene.lejos)} m` : "sin ver"})`);
      if (e && meter.seEngancha === null) fallos.push(`${nombre}: el tractor no llega a engancharse`);
      /*
       * Con el centro en el eje, que es como para (`remolqueDesdeSuCalle`): en el AG4 al AG6 la parada es el final de la W,
       * y la rueda de morro queda 3 m más allá de donde acaba su raya, sobre el pavimento (H158).
       */
      else if (!(aSuCalle(e) < 1)) fallos.push(`${nombre}: el tractor se le engancha con el centro a ${f(aSuCalle(e), 2)} m del eje de la ${conTractorHasta}`);
      if (e && (!(meter.atras > 15) || meter.delante > 0.5)) fallos.push(`${nombre}: el tractor no la mete de espaldas (${f(meter.atras)} m atrás, ${f(meter.delante, 2)} delante)`);
      if (ultimo && p.aip?.aparcadoAl !== undefined && rumboEntre(ultimo.rumbo, p.aip.aparcadoAl) > 3)
        fallos.push(`${nombre}: aparcada al ${f(ultimo.rumbo, 0)} y no al ${p.aip.aparcadoAl}`);
      if (meter.quietaEnLaW > 15) fallos.push(`${nombre}: quieta y suelta en la W ${f(meter.quietaEnLaW, 1)} s`);
    }
    await mirarAlOtro();
    if (mOtro) console.log(`${nombre}: el del ${otro}, ${otroSeFue === null ? "sigue sentado" : "se fue"}; lo último ${JSON.stringify(ultimoDelOtro)}`);
    const fin = ultimo;
    const rf = fin ? ruedaDe(fin) : null;
    const enEl = rf ? Math.hypot(rf.x - centro.x, rf.z - centro.z) : null;
    const entrada = p.entrada;
    const porSuRaya = entrada ? Math.max(...entrada.slice(Math.floor(entrada.length / 3)).map((xy) => pasaA(traza, xy))) : null;
    console.log(`${nombre}: ${m} con la rueda de morro parada a ${f(enEl, 2)} m del punto del ${ref}, al ${f(fin?.rumbo, 0)}; lo más lejos de su raya ${f(porSuRaya, 2)} m`);
    if (!(enEl < 1)) fallos.push(`${nombre}: no acaba en el ${ref} (${f(enEl)} m)`);
  }
  writeFileSync(`${FOTOS}/${nombre}-traza.json`, JSON.stringify(traza));
  await page.close();
}

try {
  const page = await navegador.newPage();
  const renderer = await page.evaluate(() => {
    const c = document.createElement("canvas").getContext("webgl2");
    const ext = c?.getExtension("WEBGL_debug_renderer_info");
    return ext ? c.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "?";
  });
  console.log(`renderer ${renderer}`);
  await page.close();
  for (const c of CASOS) await caso(c);
} finally {
  await navegador.close();
  await server.close();
}
if (fallos.length) {
  console.log(`\nFALLOS:\n  ${fallos.join("\n  ")}`);
  process.exit(1);
}
console.log("\nbien");

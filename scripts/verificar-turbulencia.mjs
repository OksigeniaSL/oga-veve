/**
 * **La turbulencia, de punta a punta**: el guion de cada ruta, el tope de cada
 * peldaño, el cartel y el aviso.
 *
 * Existe por un vuelo de El Hierro a La Gomera con el JAZ 60: «cuando hay
 * turbulencias no se enciende la luz del cinturón y no dice nada». Volado aquí
 * con el automático, por la ruta del plan y con el tiempo de casa, salió lo
 * que pasaba: la comandante soltaba el cinturón en la base del mar de nubes y
 * el avión cruzaba la capa subiendo con σ entre 0,45 y 0,75 y baches de ±0,24
 * g, con el cartel apagado de punta a punta. Ver `SACUDE` en
 * `src/flight/cinturon.ts`.
 *
 * Dos partes, y cada una se puede pedir sola:
 *
 * - **`guion`**: en tres rutas —El Hierro a La Gomera, Los Rodeos a Gando y
 *   Asunción a Encarnación— y en los cuatro peldaños, trescientos guiones con
 *   los datos de verdad del vuelo, sin volarlos (`guionDeTurbulencia` en
 *   `src/dev/sondas.ts`). Se mira que cumplan el tope del peldaño —`TOPES` y
 *   `HUECO` en `src/flight/guion-de-turbulencia.ts`—, que dos semillas
 *   seguidas no den el mismo vuelo, y se cuenta cuánto se menea cada ruta.
 * - **`vuelo`**: Tenerife Norte a La Palma con el JAZ 60, volado con el
 *   automático por la ruta, con una moderada prevista y una ligera de aire
 *   claro puestas en el crucero. Se mira que el cartel esté encendido siempre
 *   que el aire sacude lo que lo enciende, que la comandante anuncie la
 *   moderada una vez y la ligera ninguna, y que el cartel se apague al pasar.
 *   Con `OGA_VUELO=el-hierro:la-gomera`, el vuelo que lo originó. Ver `VUELOS`.
 *
 * Uso: `node scripts/verificar-turbulencia.mjs [guion|vuelo]`. Sin nada, las
 * dos. `OGA_PUERTO` para el puerto, como los demás bancos. Con
 * `OGA_DETALLE=1`, el perfil del vuelo lleva además lo que mira la megafonía
 * para soltar el cinturón y la cola de voces, cada `OGA_CADA` metros.
 *
 * **Y la velocidad de turbulencia** (#95): en el vuelo se mira que la marca
 * baje a la de su tipo en la moderada y la instructora la pida una vez, y en
 * la ligera ninguna. `OGA_TRAMO` para el peldaño (Tukã sin nada), `OGA_GPU=1`
 * con la tarjeta de verdad, `OGA_TIEMPO_REAL=1` sin acelerar nunca y
 * `OGA_FOTOS=carpeta` para una foto cuando se pide, con el suelo de la web.
 * Si en la moderada la marca ya iba por debajo de la de turbulencia, o en un
 * tramo en que no se pide, esas dos salen como «no se midió», no como fallo:
 * no había nada que bajar (H190).
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { EN_MARCHA, loDelMotor, ponerEnMarcha, vigilarElMotor } from "./motor-del-banco.mjs";
import { baseDe } from "./servidor.mjs";

const PARTE = process.argv[2] ?? "todo";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5371);
/** Cuántos guiones por ruta y peldaño. */
const GUIONES = Number(process.env.OGA_GUIONES ?? 300);
const RUTAS = [
  ["el-hierro", "la-gomera"],
  ["tenerife-norte", "gran-canaria"],
  ["pettirossi", "encarnacion"],
];
const TRAMOS = ["guyrami", "tuka", "taguato", "taguato-ruvicha"];
/**
 * **El vuelo, por una ruta con crucero de verdad** (H190): dónde se ponen la
 * moderada y la ligera, en metros de ruta volados, y hasta dónde se vuela.
 *
 * Era solo El Hierro a La Gomera, y esa ruta cae entera a menos de treinta
 * millas de La Gomera: la escalera pone la marca en la terminal desde el
 * despegue —140 y 155 kt en el JAZ 60, por debajo de su VA de 173— y la marca
 * solo baja en la subida y el crucero. No había nada que pedir, y las dos
 * comprobaciones de la velocidad fallaban sin fallo. Ver `TERMINAL_DESDE` en
 * `flight/escalera-de-velocidades.ts` y `marcaEnTurbulencia`.
 *
 * De Tenerife Norte a La Palma se sale por el mar al norte de la isla y se
 * sube al nivel del plan, FL160, que la autorización de la torre pone en la
 * ventanilla por encima de los seis mil pies del banco. Medido con el piloto
 * del banco a ×16: nivela a los 62,5 km y el crucero dura hasta el punto de
 * descenso, a los 104,6; la marca, 215 kt, y la de turbulencia del JAZ 60 a
 * su masa, 171. Las dos zonas caen ahí, con la moderada pasada antes de que
 * se anuncie la ligera —más que `AVISA_ANTES` volado—.
 *
 * En El Hierro a La Gomera, separadas igual, y la segunda antes de la bajada,
 * que en esa ruta empieza hacia los cuarenta kilómetros.
 */
const VUELOS = {
  "tenerife-norte:la-palma": {
    zonas: [
      { desde: 70000, hasta: 75000, intensidad: "moderada", como: "prevista", capa: null },
      { desde: 90000, hasta: 93000, intensidad: "ligera", como: "sin-avisar", capa: null },
    ],
    hasta: 99000,
  },
  "el-hierro:la-gomera": {
    zonas: [
      { desde: 19000, hasta: 24000, intensidad: "moderada", como: "prevista", capa: null },
      { desde: 33000, hasta: 36000, intensidad: "ligera", como: "sin-avisar", capa: null },
    ],
    hasta: 42000,
  },
};
const VUELO = process.env.OGA_VUELO ?? "tenerife-norte:la-palma";
if (!VUELOS[VUELO]) {
  console.error(`OGA_VUELO=${VUELO}: no es ninguno de ${Object.keys(VUELOS).join(", ")}`);
  process.exit(2);
}
/** Hasta dónde se vuela, m de ruta: el del vuelo, o `OGA_HASTA` para mirar la ruta entera. */
const HASTA = Number(process.env.OGA_HASTA ?? VUELOS[VUELO].hasta);
/*
 * El día y la hora, fijos: un banco que mide la hora a la que se corre no da
 * dos veces lo mismo. Enero a las cuatro: la tarde de verano del Paraguay y
 * el invierno de Canarias.
 */
const FECHA = process.env.OGA_FECHA ?? "2027-01-15";
const HORA = process.env.OGA_HORA ?? "16";

const server = await createServer({
  root: process.cwd(),
  // Sin vigilar ficheros: el banco no los cambia, y con muchos bancos a la vez se agotan.
  server: { port: PUERTO, hmr: false, watch: null },
  logLevel: "error",
});
await server.listen();
const BASE = baseDe(server, PUERTO);
const CON_GPU = process.env.OGA_GPU === "1";
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: CON_GPU
    ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
    : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"],
});
/** El peldaño del vuelo, a tiempo real o no, y dónde van las fotos. */
const TRAMO_DEL_VUELO = process.env.OGA_TRAMO ?? "tuka";
const TIEMPO_REAL = process.env.OGA_TIEMPO_REAL === "1";
const FOTOS = process.env.OGA_FOTOS ?? null;

const resultados = [];
const comprobar = (nombre, ok, detalle) => {
  resultados.push({ nombre, ok: !!ok, detalle });
  console.log(`  ${ok ? "✓" : "✗"} ${nombre}${detalle ? ` — ${detalle}` : ""}`);
};
/**
 * Lo que no se pudo medir porque no se dio lo que lo hace medible: ni bien ni
 * mal, y se dice. Ver «la velocidad de turbulencia».
 */
const sinMedir = [];
const noSeMidio = (nombre, detalle) => {
  sinMedir.push(nombre);
  console.log(`  · ${nombre} — no se midió: ${detalle}`);
};

/** Una página con el juego listo, en ese campo, con ese destino y peldaño. */
async function abrir(escenario, destino, tramo, avion = "jaz-60") {
  const page = await navegador.newPage({ viewport: { width: 900, height: 600 }, locale: "es-PY" });
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 200)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(
    `${BASE}/?escenario=${escenario}&destino=${destino}&avion=${avion}&tramo=${tramo}` +
      `&hora=${HORA}&fecha=${FECHA}${FOTOS ? "" : "&teselas=0"}&meteo=&leccion=despegue`,
  );
  await page.waitForFunction(() => !!globalThis.__oga?.guionDeTurbulencia, null, { timeout: 120000 });
  // Que el plan esté hecho: el guion lo necesita.
  await page.waitForFunction(() => !!globalThis.__oga.planDeVuelo(), null, { timeout: 60000 });
  await page.waitForTimeout(3000);
  return { page, errores };
}

try {
  if (PARTE === "todo" || PARTE === "guion") {
    console.log(`\n── El guion de cada ruta, en los cuatro peldaños (${GUIONES} vuelos de cada) ──`);
    for (const [escenario, destino] of RUTAS)
      for (const tramo of TRAMOS) {
        const { page, errores } = await abrir(escenario, destino, tramo);
        try {
          const r = await page.evaluate(async (cuantos) => {
            const { TOPES, HUECO, LA_FINAL } = await import("/src/flight/guion-de-turbulencia.ts");
            const o = globalThis.__oga;
            // Como saldrían uno detrás de otro por esta ruta. Ver `guionSiguiente`.
            const { datos, guiones } = o.guionesSeguidos(cuantos, 1);
            return { guiones, datos, tope: datos ? TOPES[datos.peldano] : null, HUECO, LA_FINAL };
          }, GUIONES);
          const { guiones, datos, tope, HUECO, LA_FINAL } = r;
          if (!datos) {
            comprobar(`${escenario}→${destino} ${tramo}: hay datos del vuelo`, false, "sin plan ni destino");
            continue;
          }
          const fallos = [];
          let conMeneo = 0;
          let episodios = 0;
          let moderadas = 0;
          let peorParte = 0;
          const causas = {};
          for (const g of guiones) {
            if (g.length) conMeneo++;
            episodios += g.length;
            if (g.length > tope.episodios) fallos.push(`${g.length} episodios`);
            let meneo = 0;
            for (let i = 0; i < g.length; i++) {
              const e = g[i];
              causas[e.causa] = (causas[e.causa] ?? 0) + 1;
              if (e.intensidad === "moderada") moderadas++;
              if (e.intensidad === "fuerte") fallos.push("fuerte");
              if (tope.fuerte === "ligera" && e.intensidad !== "ligera") fallos.push(e.intensidad);
              const dura = (e.hasta - e.desde) / datos.velocidad;
              if (dura > tope.dura + 1e-6) fallos.push(`${dura.toFixed(0)} s`);
              if (!tope.enLaFinal && e.hasta > datos.largo - LA_FINAL + 1e-6) fallos.push("en la final");
              if (i > 0 && (e.desde - g[i - 1].hasta) / datos.velocidad < HUECO - 1e-6)
                fallos.push("sin hueco");
              meneo += e.hasta - e.desde;
            }
            const parte = meneo / datos.largo;
            peorParte = Math.max(peorParte, parte);
            if (parte > tope.delVuelo + 1e-9) fallos.push(`${(parte * 100).toFixed(0)} % del vuelo`);
          }
          // Dos vuelos seguidos por la misma ruta no salen iguales: el mismo meneo en el mismo sitio.
          const igual = (a, b) =>
            a.length > 0 &&
            a.length === b.length &&
            a.every(
              (e, k) =>
                e.intensidad === b[k].intensidad &&
                Math.abs(e.desde - b[k].desde) < 2000 &&
                Math.abs(e.hasta - b[k].hasta) < 2000,
            );
          let iguales = 0;
          for (let i = 1; i < guiones.length; i++) if (igual(guiones[i], guiones[i - 1])) iguales++;
          const resumen =
            `${((conMeneo / guiones.length) * 100).toFixed(0)} % con meneo · ` +
            `${(episodios / guiones.length).toFixed(2)} episodios de media · ` +
            `${episodios ? ((moderadas / episodios) * 100).toFixed(0) : 0} % moderados · ` +
            `lo más, ${(peorParte * 100).toFixed(0)} % del vuelo · ` +
            `${Object.entries(causas).map(([c, n]) => `${c} ${n}`).join(", ") || "nada"} · ` +
            `${(datos.largo / 1000).toFixed(0)} km, ${datos.vientoKt} kt de ${datos.vientoDe ?? "—"}`;
          comprobar(
            `${escenario}→${destino} ${tramo} (${datos.peldano}): dentro del tope`,
            fallos.length === 0,
            fallos.length ? `${fallos.length} fuera: ${[...new Set(fallos)].slice(0, 4).join(", ")}` : resumen,
          );
          comprobar(`${escenario}→${destino} ${tramo}: dos vuelos seguidos no salen iguales`, iguales === 0, `${iguales} repetidos`);
          if (errores.length) comprobar(`${escenario}→${destino} ${tramo}: sin errores`, false, errores[0]);
        } finally {
          await page.close();
        }
      }
  }

  if (PARTE === "todo" || PARTE === "vuelo") {
    const [salida, llegada] = VUELO.split(":");
    console.log(`\n── El vuelo: ${salida} a ${llegada} con el JAZ 60, con una moderada y una ligera, en ${TRAMO_DEL_VUELO} ──`);
    const { page, errores } = await abrir(salida, llegada, TRAMO_DEL_VUELO);
    try {
      await ponerEnMarcha(page);
      await vigilarElMotor(page);
      await page.waitForTimeout(800);
      // Ver `VUELOS`.
      const zonas = VUELOS[VUELO].zonas;
      /*
       * Y lo que daría el guion del juego en esta ruta, con su fecha y su
       * hora, sin las zonas del banco: se mira al final cuántos vuelos
       * cruzarían una moderada en el crucero que se ha volado.
       */
      const delJuego = await page.evaluate((n) => globalThis.__oga.guionesSeguidos(n, 1).guiones, GUIONES);
      await page.evaluate(async ({ zonas, tiempoReal }) => {
        const o = globalThis.__oga;
        const j = o.juegoParaTrazas();
        const { SACUDE, YA_NO_SACUDE } = await import("/src/flight/cinturon.ts");
        globalThis.__umbral = { SACUDE, YA_NO_SACUDE };
        /*
         * Y la de turbulencia de su tipo, con su masa y su altitud de ahora,
         * contada aparte de la marca: con ella se sabe si había algo que
         * bajar. Ver «la velocidad de turbulencia».
         */
        const { velocidadEnTurbulencia, BAJA_COMO_POCO } = await import("/src/flight/velocidad-en-turbulencia.ts");
        globalThis.__vt = { velocidadEnTurbulencia, BAJA_COMO_POCO };
        o.ponerTurbulencia(zonas);
        const p0 = o.puntoDeFinal(0);
        const p = o.puntoDeFinal(-3000);
        // Recién despegado, a trescientos metros sobre el campo y en el eje.
        o.colocar(p.x, p0.suelo + 300, p.z, 70, p0.h);
        await new Promise((r) => setTimeout(r, 300));
        o.pedirTren(false);
        o.pedirFlaps(0);
        await new Promise((r) => setTimeout(r, 300));
        o.pilotoAutomatico(true);
        /*
         * A seis mil pies, por encima del mar de nubes: el plan pone cuatro
         * mil, justo en la base de la capa —1226 m con el tiempo de casa—, y
         * ahí el aire se mueve todo el crucero y el cartel no se apaga nunca,
         * que es lo que haría una comandante de verdad, pero no deja ver lo
         * que pasa al cruzar una zona con el pasaje suelto.
         */
        if ("ventanillaAlt" in j) j.ventanillaAlt = 6000;
        /*
         * El piloto: el automático con el rumbo al punto del plan que toca, y
         * el gas a mano —el turbohélice no lleva gases automáticos—.
         *
         * **Y nivelado, el gas a la marca** (H190), como quien vuela sin gases
         * automáticos: la marca baja a la de turbulencia y la mano la sigue.
         * Con el gas fijo cruzaba la moderada a 214 kt en El Hierro, y de
         * Tenerife Norte a La Palma, a FL160, se quedaba en 126 kt con la marca
         * en 215.
         */
        o.pilotar((c) => {
          const s = j.flight.state;
          const obj = j.objetivos;
          const pl = o.planDeVuelo();
          const fijo = pl?.fijos[pl.activo];
          if (fijo && j.pilotoPuesto && obj.rumbo !== null && j.modoLateral !== "LOC")
            j.objetivos = { ...obj, rumbo: Math.atan2(fijo.x - s.position.x, -(fijo.z - s.position.z)) };
          const subiendo = obj.altitud !== null && obj.altitud > s.position.y + 60;
          const bajando = obj.altitud !== null && obj.altitud < s.position.y - 60;
          const gas = j.flight.gasPara?.(75) ?? 0.6;
          const marca = o.velocidadEnTurbulencia?.().marca ?? null;
          const aLaMarca = marca === null ? gas : Math.min(1, Math.max(0.2, gas + (marca - o.velocidadDeCabina()) * 0.03));
          c.throttle = subiendo ? 1 : bajando ? Math.max(0.15, gas - 0.25) : aLaMarca;
          /*
           * **Y a tiempo real mientras alguien habla o espera turno.** El
           * vuelo a ×16 comprime el juego y no el habla, que va con el reloj
           * de pared: es la trampa de `relojPara` en el banco del vuelo
           * entero. Medido en este vuelo al juntar la turbulencia con el
           * vuelo vivo: el anuncio de la moderada, pedido a los 12,9 km,
           * esperó en la cola detrás de la torre y la instructora y empezó a
           * sonar a los 21 km, ya dentro de la zona; sonó nueve segundos de
           * pared, que a ×9 eran ochenta de juego, y pasó la zona entera con
           * él hablando. Detrás esperaba «buscamos un nivel más tranquilo»
           * desde los 17 km, y «pueden soltarse el cinturón», listo desde que
           * pasó la moderada a los 25,6 km, agotó su ventana de dos minutos
           * de juego con la megafonía ocupada y no sonó nunca —o sonó a los
           * 36,7 km, después de la ligera—. A tiempo real, la cola entera es
           * cosa de veinte segundos y todo cae donde cae jugando.
           */
          const b = o.bocaAhora();
          const quiere = globalThis.__tiempoReal || b.ocupada || b.espera.length ? 1 : 16;
          if (quiere !== globalThis.__reloj) {
            globalThis.__reloj = quiere;
            o.acelerar(quiere);
          }
        });
        globalThis.__t0 = o.reloj();
        globalThis.__reloj = tiempoReal ? 1 : 16;
        globalThis.__tiempoReal = tiempoReal;
        o.acelerar(globalThis.__reloj);
      }, { zonas, tiempoReal: TIEMPO_REAL });
      const muestras = [];
      const pared = Date.now();
      for (;;) {
        await new Promise((r) => setTimeout(r, 120));
        const m = await page.evaluate(() => {
          const o = globalThis.__oga;
          const j = o.juegoParaTrazas();
          const s = o.estado();
          return {
            t: o.reloj() - globalThis.__t0,
            fase: o.fase(),
            agl: s.heightAboveGround,
            sigma: j.movimientoDelAire,
            cartel: j.cinturonPuesto,
            hud: !document.querySelector('[data-hud="cinturon"]')?.hidden,
            mando: j.cinturon.comoEsta,
            suelto: j.cinturon.pasajeSuelto,
            volado: j.turbulenciaDelVuelo.loVolado,
            bajando: j.megafonia.bajandoAlDestino,
            y: s.position.y,
            vs: s.verticalSpeed,
            // Lo que mira la megafonía para soltar el cinturón: ver `seDanLasCondiciones`.
            listo: j.megafonia.listoDesde.get("comandante.crucero") ?? 0,
            descenso: j.megafonia.descensoEmpezado,
            porPasar: j.turbulenciaDelVuelo.porPasarTodavia,
            movido: j.cinturon.sacudiendoAhora,
            boca: `${o.bocaAhora().ultima}|${o.bocaAhora().espera.join(",")}|${j.comandante.hablando ? "C" : ""}${j.tripulacion.hablando ? "T" : ""}${j.llamadas.length}`,
            n: s.loadFactor - 1,
            suelo: s.onGround,
            // La velocidad de turbulencia: la marca, si la pone ella y lo pedido.
            ias: o.velocidadDeCabina(),
            vt: o.velocidadEnTurbulencia(),
            /*
             * Y el tramo de la escalera, que la turbulencia no cambia, y la de
             * turbulencia de su tipo aquí: mientras la marca no lleva la de
             * turbulencia, es la de la escalera. Ver `marcaEnTurbulencia`.
             */
            tramo: j.velocidadDeAhora?.tramo ?? null,
            suTurbulencia:
              globalThis.__vt.velocidadEnTurbulencia(j.avionDeLaVref(), j.altitudIndicada(), j.flight.aireDelDia())
                ?.kt ?? null,
          };
        });
        muestras.push(m);
        const antes = muestras.at(-2)?.vt.pedidas.length ?? 0;
        if (m.vt.pedidas.length > antes) {
          const p = m.vt.pedidas.at(-1);
          console.log(
            `  (pedida a los ${(p.volado / 1000).toFixed(1)} km, ${m.t.toFixed(0)} s de juego: ${p.kt} kt` +
              `${p.mach !== null ? ` / M${p.mach}` : ""} en la ${p.intensidad} → ${p.dice})`,
          );
          if (FOTOS) {
            await page.waitForTimeout(1500);
            const ruta = `${FOTOS}/pedida-${muestras.length}.png`;
            await page.screenshot({ path: ruta });
            console.log(`  (foto: ${ruta})`);
          }
        }
        if (m.suelo || m.fase === "final" || m.volado > HASTA || Date.now() - pared > 20 * 60000) break;
      }
      const fin = await page.evaluate(() => {
        const o = globalThis.__oga;
        o.acelerar(1);
        o.pilotar(null);
        return {
          turb: o.turbulencia(),
          megafonia: o.megafonia(),
          umbral: globalThis.__umbral,
          bajaComoPoco: globalThis.__vt.BAJA_COMO_POCO,
        };
      });
      const motor = await loDelMotor(page);
      comprobar(EN_MARCHA, motor.ok, motor.detalle);
      const { SACUDE } = fin.umbral;
      // El cartel, siempre que sacude lo que lo enciende, en el aire y con el mando en automático.
      const apagadoConBaches = muestras.filter(
        (m) => m.fase === "en-vuelo" && m.agl > 300 && m.mando === "auto" && m.sigma >= SACUDE && !m.cartel,
      );
      comprobar(
        "con baches que se notan, el cartel encendido",
        apagadoConBaches.length === 0,
        apagadoConBaches.length
          ? `${apagadoConBaches.length} muestras apagado, la primera a los ${apagadoConBaches[0].t.toFixed(0)} s con σ ${apagadoConBaches[0].sigma.toFixed(2)}`
          : `${muestras.length} muestras, hasta ${(muestras.at(-1).volado / 1000).toFixed(1)} km`,
      );
      // Y el dibujo, que es el canal que está en todos los peldaños.
      const distinto = muestras.filter((m) => m.cartel !== m.hud);
      comprobar("el dibujo del cartel dice lo mismo que el cartel", distinto.length <= 2, `${distinto.length} muestras distintas`);
      const enZona = (z) => muestras.filter((m) => m.volado >= z.desde + 500 && m.volado <= z.hasta - 500);
      for (const z of zonas) {
        const dentro = enZona(z);
        comprobar(
          `en la ${z.intensidad}, el cartel encendido`,
          dentro.length > 0 && dentro.every((m) => m.cartel),
          `${dentro.filter((m) => m.cartel).length} de ${dentro.length} muestras`,
        );
      }
      const anuncios = fin.megafonia.filter((h) => /comandante\.turbulencia(?:$|\.(?!paso))/.test(h));
      comprobar(
        "la moderada, anunciada una vez por la comandante; la ligera, sin megafonía",
        anuncios.length === 1,
        `megafonía: ${fin.megafonia.filter((h) => h.includes("turbulencia")).join(" · ") || "nada"}`,
      );
      /*
       * **La velocidad de turbulencia** (#95): la marca baja a la de su tipo
       * dentro de la moderada, y la instructora la pide una vez; en la
       * ligera, ni lo uno ni lo otro.
       *
       * **Y solo donde había algo que bajar** (H190): en la moderada, volando,
       * con el aire sacudiendo, en la subida o el crucero —que es donde la
       * escalera la deja bajar— y con la marca de la escalera por encima de la
       * de su tipo. La de la escalera es la que se ve mientras la marca no
       * lleva la de turbulencia. Si no se dio en ninguna muestra, la marca ya
       * iba por debajo y las dos no se midieron; y si aun así se pidió o la
       * marca bajó, eso sí es un fallo.
       */
      const moderada = zonas.find((z) => z.intensidad === "moderada");
      const ligera = zonas.find((z) => z.intensidad === "ligera");
      const pedidas = muestras.at(-1).vt.pedidas;
      /*
       * Con su borde: una zona empieza a sacudir kilómetro y medio antes de su
       * `desde` y acaba otro tanto después de su `hasta` —`BORDE` en
       * `flight/turbulencia-del-vuelo.ts`, que no se exporta—, y la petición
       * sale en cuanto sacude lo que la enciende. De Tenerife Norte a La Palma
       * se pidió a los 69,1 km con la moderada en 70: dentro de su borde, y el
       * banco lo contaba fuera.
       */
      const BORDE_DE_LA_ZONA = 1500;
      const enLa = (z) =>
        pedidas.filter((p) => p.volado >= z.desde - BORDE_DE_LA_ZONA && p.volado <= z.hasta + BORDE_DE_LA_ZONA);
      const conAlgoQueBajar = enZona(moderada).filter(
        (m) =>
          m.fase === "en-vuelo" &&
          m.agl > 300 &&
          m.sigma >= SACUDE &&
          (m.tramo === "subida" || m.tramo === "crucero") &&
          m.suTurbulencia !== null &&
          (m.vt.enTurbulencia || m.vt.marca >= m.suTurbulencia + fin.bajaComoPoco),
      );
      const distintas = (lista) => [...new Set(lista)].join("/") || "—";
      const dentroDeLaModerada = enZona(moderada);
      const comoIba =
        `en la moderada, tramo ${distintas(dentroDeLaModerada.map((m) => m.tramo))}, ` +
        `marca ${distintas(dentroDeLaModerada.map((m) => m.vt.marca))} kt ` +
        `y la de turbulencia ${distintas(dentroDeLaModerada.map((m) => m.suTurbulencia?.toFixed(0)))} kt`;
      const pedidasDichas = pedidas.length
        ? pedidas.map((p) => `${(p.volado / 1000).toFixed(1)} km ${p.kt} kt ${p.intensidad} → ${p.dice}`).join(" · ")
        : "no se pidió";
      const conMarca = dentroDeLaModerada.filter((m) => m.vt.enTurbulencia);
      const marcas = distintas(conMarca.map((m) => m.vt.marca));
      const marcaEnLaLigera = enZona(ligera).some((m) => m.vt.enTurbulencia);
      if (conAlgoQueBajar.length) {
        comprobar(
          "en la moderada, la velocidad de turbulencia pedida una vez; en la ligera, ninguna",
          enLa(moderada).length === 1 && enLa(ligera).length === 0 && pedidas.length === 1,
          pedidasDichas,
        );
        comprobar(
          "y la marca, en la de turbulencia dentro de la moderada y fuera de ella no",
          conMarca.length > 0 && !marcaEnLaLigera,
          `${conMarca.length} de ${dentroDeLaModerada.length} muestras con la marca en ${marcas} kt, ` +
            `${conAlgoQueBajar.length} con algo que bajar · ${comoIba}`,
        );
      } else if (pedidas.length || conMarca.length || marcaEnLaLigera) {
        comprobar(
          "sin nada que bajar, ni se pidió la velocidad de turbulencia ni bajó la marca",
          false,
          `${pedidasDichas} · ${conMarca.length} muestras con la marca en ${marcas} kt · ${comoIba}`,
        );
      } else {
        noSeMidio(
          "en la moderada, la velocidad de turbulencia pedida una vez; en la ligera, ninguna",
          `no había nada que bajar, ${comoIba}`,
        );
        noSeMidio("y la marca, en la de turbulencia dentro de la moderada y fuera de ella no", "por lo mismo");
      }
      const crucero = fin.megafonia.find((h) => h.includes("comandante.crucero"));
      comprobar("la comandante soltó el cinturón, y fuera de los baches", !!crucero, crucero ?? "no lo dijo");
      // Al pasar cada una, el cartel se apaga en seguida, o sigue porque ya se baja.
      const pasos = fin.turb.sucesos.filter((s) => s.suceso.que === "paso");
      const sinApagar = pasos.filter((p) => {
        const luego = muestras.filter((m) => m.volado >= p.volado + 200 && m.volado <= p.volado + 2500);
        return luego.length > 0 && !luego.some((m) => !m.cartel || m.bajando);
      });
      comprobar(
        "y al pasar cada una se apaga, o sigue porque ya se baja",
        pasos.length === zonas.length && sinApagar.length === 0,
        `sucesos: ${fin.turb.sucesos.map((s) => `${(s.volado / 1000).toFixed(1)} km ${s.suceso.que}${s.suceso.intensidad ? ` ${s.suceso.intensidad}` : ""}`).join(" · ")}`,
      );
      // El perfil, cada tres kilómetros: altura, σ, cartel y si el pasaje va suelto.
      let siguiente = 0;
      const perfil = [];
      for (const m of muestras)
        if (m.volado >= siguiente) {
          siguiente += Number(process.env.OGA_CADA ?? 3000);
          perfil.push(
            `${(m.volado / 1000).toFixed(0)} km ${m.y.toFixed(0)} m ${m.vs >= 0 ? "+" : ""}${m.vs.toFixed(1)} σ${m.sigma.toFixed(2)} ${m.cartel ? "■" : "□"}${m.suelto ? "s" : ""} ${m.ias}/${m.vt.marca}${m.vt.enTurbulencia ? "T" : ""} kt ${m.tramo ?? "—"}` +
              (process.env.OGA_DETALLE ? ` [listo ${m.listo.toFixed(0)}${m.descenso ? " baja" : ""}${m.porPasar ? " porPasar" : ""}${m.movido ? " movido" : ""} ${m.boca}]` : ""),
          );
        }
      console.log(`  (perfil: ${perfil.join(" · ")})`);
      const peorN = Math.max(...muestras.map((m) => Math.abs(m.n)));
      console.log(`  (la mayor carga medida: ±${peorN.toFixed(2)} g)`);
      /*
       * Y el crucero volado —de la primera a la última muestra en crucero—
       * contra el guion del juego en esta ruta: cuántos de sus vuelos meten
       * una moderada ahí.
       */
      const enCrucero = muestras.filter((m) => m.tramo === "crucero" && m.fase === "en-vuelo");
      if (enCrucero.length) {
        const de = enCrucero[0].volado;
        const a = enCrucero.at(-1).volado;
        const conModerada = delJuego.filter((g) =>
          g.some((e) => e.intensidad !== "ligera" && e.hasta > de && e.desde < a),
        ).length;
        console.log(
          `  (crucero volado de ${(de / 1000).toFixed(1)} a ${(a / 1000).toFixed(1)} km · el guion del juego, ` +
            `${FECHA} a las ${HORA}: ${conModerada} de ${delJuego.length} vuelos con una moderada o más en ese tramo)`,
        );
      } else console.log("  (no se voló nada en crucero)");
      if (errores.length) comprobar("sin errores en la página", false, errores[0]);
    } finally {
      await page.close();
    }
  }
} finally {
  await navegador.close();
  await server.close();
}
const malos = resultados.filter((r) => !r.ok).length;
console.log(`\n${resultados.length - malos} de ${resultados.length} bien${sinMedir.length ? ` · ${sinMedir.length} sin medir` : ""}`);
process.exit(malos ? 1 : 0);

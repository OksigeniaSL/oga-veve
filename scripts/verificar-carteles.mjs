/**
 * Que los carteles del vuelo no se pisen unos a otros.
 *
 * El HUD de este juego tiene dos cosas que dicen qué hacer y las dos viven
 * abajo y en el medio, que es donde ya mira quien pilota:
 *
 * - **la señal**, que es la orden —«arrancá el motor», «frená», «salí de la
 *   pista»— y cuando se puede tocar lleva un borde ocre que late;
 * - **el tutor**, que es la explicación con su barra —«esperá a que corra».
 *
 * Las dos son `position: fixed`, las dos van centradas abajo y las dos tenían
 * el mismo `z-index`, así que **con las dos puestas a la vez se solapaban**:
 * el filo naranja de la de atrás asomando por un lado de la de delante. Se vio
 * jugando, en una foto: «aquí hay solapes de carteles».
 *
 * Esto no se caza con una prueba unitaria —hace falta CSS de verdad, y el
 * tamaño de cada tarjeta depende de lo que lleve escrito— ni se caza fácil
 * jugando, porque las dos coinciden solo en unos segundos concretos. Así que
 * aquí se **fuerzan las dos a la vez**, con el texto más largo que pueden
 * llevar, y se mide si se tocan. En cuatro tamaños de pantalla, que es donde
 * la cuenta de porcentajes cambia.
 *
 * Y lo mismo con **los carteles que se encienden solos**: la lámpara de la
 * torre y el cartel del cinturón. Ésos nadie los pide, así que cuando uno de
 * ellos se queda debajo de otra cosa no se ve como un solape — se ve como que
 * el juego suena y no enseña nada. Pasó con el cinturón: vivía arriba en el
 * centro, que es donde va la fila de tarjetas de «qué toca hacer ahora», y se
 * encendía detrás de ellas. «Oigo como un timbre después de despegar y
 * aproximándome, pero no veo señales de cinturón ni nada, ¿está detrás de
 * algo?» Estaba.
 *
 * Uso: `node scripts/verificar-carteles.mjs`
 */
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

// Uno propio, que otro banco puede estar corriendo a la vez: `OGA_PUERTO` para otro.
const PUERTO = Number(process.env.OGA_PUERTO ?? 5291);
const server = await createServer({
  root: process.cwd(),
  // Sin vigilar ficheros: no se edita nada mientras corre, y con otros bancos a la vez
  // los vigilantes de Vite agotaban los del sistema (EMFILE) antes de abrir la página.
  server: { port: PUERTO, hmr: false, watch: null },
});
await server.listen();
const BASE = baseDe(server, PUERTO);

const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"],
});

const resultados = [];
/**
 * Lo que se toca y mide menos de una yema, en píxeles de pantalla: los
 * botones, los mandos que se arrastran y el asa del cuadro, visibles y sin
 * nada encima. Corre en la página.
 */
function pequenos() {
  const YEMA = 44;
  const sel =
    'button, [role="button"], a[href], input, select, [data-mcp-rueda], ' +
    '[data-mcp-alt], [data-tel-grande], [data-hud="cuadro-tirador"]';
  const fuera = [];
  for (const el of document.querySelectorAll(sel)) {
    if (el.closest("[hidden]")) continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    if (r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.pointerEvents === "none" || Number(cs.opacity) === 0)
      continue;
    const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2));
    const y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
    const encima = document.elementFromPoint(x, y);
    if (!encima || !(el.contains(encima) || encima.contains(el))) continue;
    if (r.width < YEMA - 0.5 || r.height < YEMA - 0.5)
      fuera.push(
        `${el.dataset?.hud ?? el.dataset?.telGrande ?? String(el.className?.baseVal ?? el.className).slice(0, 24)} ` +
          `${Math.round(r.width)}×${Math.round(r.height)}`,
      );
  }
  return fuera;
}

const comprobar = (nombre, ok, detalle, porque) =>
  resultados.push({ nombre, ok: !!ok, detalle, porque });

/*
 * Y solo los destellos, para mirarlos sin pasar por todo lo demás:
 * `OGA_SOLO=destellos`. Ver `mirarLosDestellos`.
 */
if (process.env.OGA_SOLO === "destellos") {
  await mirarLosDestellos();
  await acabar();
}

/*
 * Y solo los ejes del mando en la pantalla de teclas: `OGA_SOLO=ejes`. Ver
 * `mirarLosEjesDelMando`.
 */
if (process.env.OGA_SOLO === "ejes") {
  await mirarLosEjesDelMando();
  await acabar();
}

/*
 * Y solo la hoja de carga, con su centrado: `OGA_SOLO=hoja`. Ver
 * `mirarLaHoja` y `mirarElCentrado`.
 */
if (process.env.OGA_SOLO === "hoja") {
  await mirarLaHoja();
  await mirarElCentrado();
  await acabar();
}

/*
 * **Lo más largo que lleva la tarjeta de la orden**, sacado del código y no
 * escrito aquí: todo rótulo que el juego le pasa (`rotulo` y `claveDelAviso`
 * en `game.ts`), buscado en el castellano del juego. H28e la medía con la que
 * hubiera al arrancar el banco, y la más larga mide cuatro veces eso.
 */
const LA_ORDEN_MAS_LARGA = (() => {
  const juego = readFileSync("src/game.ts", "utf8");
  const dic = readFileSync("src/i18n/es-PY.ts", "utf8");
  let larga = "";
  for (const m of juego.matchAll(/(?:rotulo|claveDelAviso)\(([^)]*)\)/g))
    for (const k of m[1].matchAll(/"([a-zA-Z0-9_.]+)"/g)) {
      const clave = k[1].replace(/\./g, "\\.");
      const re = new RegExp(`^\\s*"${clave}":\\s*\\n?\\s*"((?:[^"\\\\]|\\\\.)*)"`, "m");
      const texto = re.exec(dic)?.[1] ?? "";
      if (texto.length > larga.length) larga = texto;
    }
  return larga;
})();

/**
 * Los tamaños donde esto puede romperse.
 *
 * El sitio de las dos tarjetas se calcula en porcentaje de la altura —8 % y
 * 9 %— más lo que ocupe el cuadro de mandos, así que en una pantalla baja los
 * dos porcentajes valen casi lo mismo y en una alta se separan. Van una tablet
 * de pie, una apaisada, un móvil estrecho y un portátil.
 */
const PANTALLAS = [
  [565, 641, "dedo"],
  [900, 600],
  [400, 780, "dedo"],
  [1280, 800],
  /*
   * **Y con el dedo**, que es otro reparto: `pointer: coarse` reserva la
   * franja de los pulgares y, en pantallas bajas, dibuja el HUD a escala. Sin
   * estas, nadie vio que en un teléfono apaisado la columna de mandos caía
   * entera por debajo del borde y la llave de arrancar se cortaba — desde un
   * móvil no se podía ni arrancar. Ver la regla de pantallas bajas en
   * `style.css`.
   */
  [1280, 800, "dedo"],
  [1024, 600, "dedo"],
  [915, 412, "dedo"],
  [800, 360, "dedo"],
  /*
   * **Y el teléfono pequeño de verdad**, que es el que llega a Paraguay: 780
   * de ancho y 360 de alto con la pantalla completa. Con la barra del
   * navegador puesta se queda en 330; ése es el peor caso que se ve.
   */
  [780, 360, "dedo"],
  [864, 330, "dedo"],
];

/*
 * **Y dos juegos, no uno.** El reactor de La Palma lleva la columna de mandos
 * más larga —tren, reversa, freno—; el peldaño de los pequeños lleva el
 * rincón más alto —los cuatro dibujos y la tarjeta—. Mirando solo el reactor
 * no se vio que en Guyrami la llave de arrancar caía encima del cuadro.
 */
const JUEGOS = [
  /*
   * Tenerife Norte y no La Palma: el mismo reactor, y además el mensaje de la
   * tripulación al arrancar, que ocupa dos líneas en la barra de arriba y
   * empuja la columna hacia abajo. En La Palma no sale y el destino cabía.
   */
  { escenario: "tenerife-norte", tramo: "taguato", avion: "jaz-90" },
  { escenario: "pettirossi", tramo: "guyrami", avion: "jaz-20" },
];

/*
 * **Y solo las pantallas del juego**, una o varias, para mirar un sitio sin
 * los veinte minutos de todo lo demás: `OGA_SOLO=pantallas`, con
 * `OGA_PANTALLA=900x600` (o `900x600-dedo`, varias separadas por comas) y
 * `OGA_TRAMO=taguato` si se quiere uno solo de los dos juegos. Con
 * `OGA_FOTOS`, una foto de cada manera en que coincide lo que se lee.
 */
const SOLO_PANTALLAS = process.env.OGA_SOLO === "pantallas";
/*
 * La lección con que se abre, la del despegue si no se dice: con
 * `OGA_LECCION=aterrizaje` se mide lo que se lee ya en el aire. Lo que solo
 * tiene sentido en el puesto (la llave de arrancar, el freno) puede fallar
 * entonces sin ser nada.
 */
const LECCION = process.env.OGA_LECCION ?? "despegue";
const PANTALLAS_PEDIDAS = (process.env.OGA_PANTALLA ?? "").split(",").filter(Boolean);
const deLasPedidas = ([ancho, alto, dedo]) =>
  PANTALLAS_PEDIDAS.length === 0 || PANTALLAS_PEDIDAS.includes(`${ancho}x${alto}${dedo ? "-dedo" : ""}`);
const deLosPedidos = (juego) => !process.env.OGA_TRAMO || juego.tramo === process.env.OGA_TRAMO;

for (const juego of JUEGOS.filter(deLosPedidos))
for (const [ancho, alto, dedo] of PANTALLAS.filter(deLasPedidas)) {
  const page = await navegador.newPage({
    viewport: { width: ancho, height: alto },
    hasTouch: !!dedo,
    isMobile: !!dedo,
  });
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 160)));
  /*
   * Y todo lo que pase en la carga, para imprimirlo si no arranca: se ha
   * visto «main.ts no llegó a ejecutarse» sin ninguna petición abierta, y
   * eso deja fuera solo lo pendiente. Lo que falla o responde con error
   * también cuenta.
   */
  const carga = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning")
      carga.push(`consola ${m.type()}: ${m.text().slice(0, 160)}`);
  });
  page.on("requestfailed", (r) =>
    carga.push(`falló ${r.url().replace(/^https?:\/\/[^/]+/, "")} ${r.failure()?.errorText ?? ""}`),
  );
  page.on("response", (r) => {
    if (r.status() >= 400)
      carga.push(`${r.status()} ${r.url().replace(/^https?:\/\/[^/]+/, "")}`);
  });
  const pendientes = new Set();
  page.on("request", (r) => pendientes.add(r.url().replace(/^https?:\/\/[^/]+/, "")));
  page.on("requestfinished", (r) => pendientes.delete(r.url().replace(/^https?:\/\/[^/]+/, "")));
  page.on("requestfailed", (r) => pendientes.delete(r.url().replace(/^https?:\/\/[^/]+/, "")));
  await page.addInitScript(() => {
    localStorage.setItem("oga-veve:teclas-vistas", "1");
    /*
     * Y un mando de juego de mentira, apagado hasta que se mida su tarjeta:
     * el navegador sin ventana no tiene ninguno. Ver «la tarjeta del mando»,
     * más abajo.
     */
    globalThis.__padFalso = null;
    navigator.getGamepads = () => (globalThis.__padFalso ? [globalThis.__padFalso] : []);
  });
  /*
   * **Con el tiempo de casa, no con el del día.** Con el proxy del `.env`, el
   * 5-oct-2026 Pettirossi daba BKN010: la tarjeta del tiempo salía sola a
   * proponer no salir con la avioneta (techo por debajo de los 1.500 ft del
   * vuelo visual), que es lo que tiene que hacer, y tapaba los carteles que
   * mide este banco. Ver `verificar-despegue.mjs`; para el parte de verdad,
   * `OGA_METEO_DE_VERDAD=1`.
   */
  await page.goto(
    `${BASE}/?escenario=${juego.escenario}&hora=16&leccion=${LECCION}` +
      `&tramo=${juego.tramo}&avion=${juego.avion}` +
      (process.env.OGA_METEO_DE_VERDAD ? "&meteo=verdad" : "&meteo="),
  );
  /*
   * **Y si no arranca, se dice.** Aquí había un `.catch(() => {})`, y un
   * arranque lento salía después como «no se encontraron las tarjetas»: un
   * fallo del HUD que no era del HUD.
   */
  /*
   * **Y hasta dos veces.** Si un módulo no baja —se ha visto con
   * «net::ERR_NETWORK_CHANGED», cuando cambia la red del equipo—, el vigilante
   * de `index.html` recarga la página él solo, que es lo que hace en la web.
   * Esa recarga rompe la espera; se espera otra vez y se dice.
   */
  let arranco = false;
  for (let intento = 0; intento < 2 && !arranco; intento++) {
    arranco = await page
      .waitForFunction(() => globalThis.__oga?.estado?.(), null, {
        timeout: 60000,
      })
      .then(() => true)
      .catch(() => false);
    if (!arranco && intento === 0) {
      await page.waitForLoadState("load").catch(() => {});
      if (carga.length)
        console.log(`  (${ancho}×${alto}: la primera carga falló —${carga[0]}—; se espera la recarga)`);
    }
  }
  if (!arranco) {
    // Y hasta dónde llegó: ver las migas de `main.ts`.
    const migas = await page
      .evaluate(() => globalThis.__arranque ?? null)
      .catch(() => null);
    comprobar(
      `${ancho}×${alto}${dedo ? " con el dedo" : ""}: el juego arrancó`,
      false,
      `no arrancó en 60 s · ${migas ? `llegó a: ${migas.join(" · ")}` : "sin migas: main.ts no llegó a ejecutarse"}` +
        (pendientes.size
          ? ` · peticiones abiertas: ${[...pendientes].slice(0, 5).join(" ")}`
          : " · ninguna petición abierta") +
        ` · errores: ${errores.slice(0, 3).join(" | ") || "ninguno"}` +
        ` · en la carga: ${carga.slice(0, 8).join(" | ") || "nada raro"}`,
      "no es un fallo de los carteles: es que no hubo juego que medir",
    );
    await page.close();
    continue;
  }
  await page.waitForTimeout(1200);
  /*
   * **Con las gafas de física puestas** (`OGA_FISICA=1`, #40): la cuña sale a
   * la derecha de su botón, en la columna de la cámara, y lo que se mide abajo
   * se mide con ella encima. Donde no hay gafas (Guyrami), no hace nada.
   */
  if (process.env.OGA_FISICA === "1")
    await page.evaluate(() => globalThis.__oga.gafasDeFisica?.(true)).catch(() => {});
  const donde0 = `${juego.tramo} ${ancho}×${alto}${dedo ? " con el dedo" : ""}`;
  /*
   * **En el teléfono apaisado, lo que es solo del teléfono.** Ahí el cuadro
   * nace recogido, la barra de arriba es una fila y lo que no es volar se
   * guarda detrás del botón de los cuatro puntos. Se mira:
   *
   * - que la barra no se parta en dos pisos, que era lo primero que se veía;
   * - que el asa del cuadro recogido no pise la palanca ni los pedales, que
   *   son lo que se toca;
   * - y que el menú, abierto, quepa entero y cada botón reciba el toque.
   */
  const telefono = await page.evaluate(() =>
    matchMedia(
      "(pointer: coarse) and (orientation: landscape) and (max-height: 500px)",
    ).matches,
  );
  if (telefono) {
    const tel = await page.evaluate(async () => {
      const pisa = (a, b) =>
        Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
        Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      const barra = document.querySelector(".hud__arriba");
      const boton = document.querySelector('[data-hud="menu"]');
      const alto = barra.getBoundingClientRect().height;
      const unBoton = boton.getBoundingClientRect().height;
      const cuadro = document.querySelector('[data-hud="cuadro"]');
      const recogido = cuadro.classList.contains("cuadro--bajado");
      const asa = document
        .querySelector('[data-hud="cuadro-tirador"]')
        .getBoundingClientRect();
      const asaPisa = [".pad--stick", ".pad--rudder", ".pad--throttle"]
        .filter((q) => pisa(asa, document.querySelector(q).getBoundingClientRect()))
        .map((q) => q.slice(1));
      const asaFuera =
        asa.top < 0 || asa.bottom > innerHeight || asa.left < 0 || asa.right > innerWidth;
      boton.click();
      await new Promise((r) => setTimeout(r, 200));
      const caja = document.querySelector('[data-hud="menu-caja"]');
      const abierto = getComputedStyle(caja).display !== "none";
      const malos = [...caja.querySelectorAll("button")]
        .filter((b) => !b.hidden)
        .map((b) => {
          const c = b.getBoundingClientRect();
          if (c.width < 8) return `${b.dataset.hud} sin tamaño`;
          if (c.left < 0 || c.top < 0 || c.right > innerWidth || c.bottom > innerHeight)
            return `${b.dataset.hud} fuera`;
          const p = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2);
          return p && (p === b || b.contains(p)) ? null : `${b.dataset.hud} tapado`;
        })
        .filter(Boolean);
      boton.click();
      await new Promise((r) => setTimeout(r, 200));
      const cerrado = getComputedStyle(caja).display === "none";
      return { alto, unBoton, recogido, asaPisa, asaFuera, abierto, malos, cerrado };
    });
    comprobar(
      `${donde0}: la barra de arriba es una sola fila`,
      tel.alto <= tel.unBoton * 1.4,
      `${Math.round(tel.alto)} px de alto, un botón mide ${Math.round(tel.unBoton)}`,
      "partida en dos pisos se metía encima del mundo: «botones invasivos»",
    );
    comprobar(
      `${donde0}: el cuadro nace recogido y su asa no pisa los mandos`,
      tel.recogido && !tel.asaFuera && tel.asaPisa.length === 0,
      !tel.recogido
        ? "nace abierto"
        : tel.asaFuera
          ? "el asa se sale"
          : tel.asaPisa.join(", ") || "libre",
      "abierto ocupa media pantalla y el avión no se ve; el asa lo abre de un toque",
    );
    comprobar(
      `${donde0}: el menú de los cuatro puntos se abre, cabe y se cierra`,
      tel.abierto && tel.malos.length === 0 && tel.cerrado,
      !tel.abierto
        ? "no se abre"
        : tel.malos.join(" · ") || (tel.cerrado ? "todo dentro" : "no se cierra"),
      "lo que no es volar vive ahí dentro; si no se alcanza, no existe",
    );
    /*
     * **Y un subtítulo largo, con el ancho que de verdad tiene.** Con
     * `left: 50%` y el `translate` de centrar, el navegador le daba media
     * pantalla para maquetar: en 844 se partía a 422 y una frase de las
     * largas subía en tres líneas. Se pone una de las más largas que dice la
     * instructora y se mide en el mismo instante —el HUD lo borra en el
     * fotograma siguiente—: que pase de medio ancho, que siga centrado y que
     * no se ponga encima de ningún botón redondo, ni de la barra ni de la
     * columna de la cámara y la pausa.
     */
    const sub = await page.evaluate(() => {
      const pisa = (a, b) =>
        Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
        Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      const hint = document.querySelector('[data-hud="hint"]');
      hint.textContent =
        "Nos queda justo, así que avisamos a la torre: combustible mínimo. No es una emergencia: es avisarle que no podemos esperar.";
      const r = hint.getBoundingClientRect();
      const redondos = [
        ...document.querySelectorAll(
          ".hud__arriba button, .hud__vistas button, .antes button, [data-hud='menu']",
        ),
      ]
        .filter(
          (b) =>
            !b.closest("[hidden]") &&
            getComputedStyle(b).visibility !== "hidden" &&
            b.getBoundingClientRect().width > 2 &&
            pisa(r, b.getBoundingClientRect()),
        )
        .map((b) => b.dataset.hud ?? String(b.className).slice(0, 20));
      /*
       * Su hueco, en píxeles de pantalla: lo que dejan sus dos bordes. Desde
       * H28e acaba donde empieza la columna de mandos, que tapaba, así que se
       * centra en él y no en la pantalla.
       */
      const escala = Number.parseFloat(getComputedStyle(document.querySelector(".hud")).zoom) || 1;
      const bordes = getComputedStyle(hint);
      const izq = (Number.parseFloat(bordes.left) || 0) * escala;
      const der = innerWidth - (Number.parseFloat(bordes.right) || 0) * escala;
      hint.textContent = "";
      return {
        // El peldaño de los pequeños no lleva subtítulos: ver `.hud--sin-letras`.
        sinLetras: !!document.querySelector(".hud--sin-letras"),
        ancho: Math.round(r.width),
        centro: Math.round(r.left + r.width / 2),
        hueco: Math.round(der - izq),
        centroHueco: Math.round((izq + der) / 2),
        redondos,
      };
    });
    if (!sub.sinLetras)
      comprobar(
        `${donde0}: un subtítulo largo pasa de medio hueco, centrado en él y sin tapar botones redondos`,
        sub.ancho > sub.hueco / 2 &&
          Math.abs(sub.centro - sub.centroHueco) <= 2 &&
          sub.redondos.length === 0,
        `${sub.ancho} px de un hueco de ${sub.hueco}, centro en ${sub.centro} de ${sub.centroHueco}` +
          (sub.redondos.length ? ` · encima de ${sub.redondos.join(", ")}` : ""),
        "con left: 50% se partía a media pantalla y subía en tres líneas hasta la barra",
      );
  }
  /*
   * **Y todo lo que se toca, de yema.** Con la escala del HUD, los botones
   * de la barra, el automático, el cinturón, el tren, los aerofrenos y los
   * flaps se dibujaban a 29 píxeles en un teléfono de 360 de alto, y el asa
   * del cuadro a 32. Se mide con el cuadro recogido, aquí, y abierto, más
   * abajo. Lo tapado por otra cosa no cuenta: no se puede tocar.
   *
   * **En el teléfono.** En la tablet con el dedo va el cuadro entero, y la
   * rueda de la ventanilla ALT de su visera —37 × 27 en una de 1024 × 600—
   * ya ocupa todo el alto de la visera: hacerla de yema es otro cuadro, y
   * queda apuntado aparte.
   */
  const pequenosRecogido = dedo && telefono ? await page.evaluate(pequenos) : [];
  /*
   * **Y el cuadro, abierto para medir.** Recogido no pisa nada porque no está;
   * lo que tiene que caber es el cuadro abierto, que es el peor caso: se
   * abre como lo abre quien juega, tocando el asa.
   */
  await page.evaluate(async () => {
    const cuadro = document.querySelector('[data-hud="cuadro"]');
    if (!cuadro?.classList.contains("cuadro--bajado")) return;
    document
      .querySelector('[data-hud="cuadro-tirador"]')
      ?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await new Promise((r) => setTimeout(r, 500));
  });
  if (dedo && telefono) {
    const todos = [...pequenosRecogido, ...(await page.evaluate(pequenos))];
    const unicos = [...new Map(todos.map((p) => [p, p])).values()];
    comprobar(
      `${donde0}: todo lo que se toca mide al menos 44 × 44`,
      unicos.length === 0,
      unicos.join(" · ") || "todo de yema",
      "con la escala del HUD los botones se encogían a 29 píxeles: no los acierta un dedo",
    );
  }
  /*
   * **Y el cuadro del teléfono, abierto.** «El cuadro de mandos ocupa un
   * montón, pero ni aún así se ve: no leo la altitud a la que debo llegar.»
   * En el teléfono van cuatro losas en una fila baja, y se mira lo que se
   * pidió: que se lean, que las teclas de la ventanilla ALT sean de dedo
   * —medían 34 × 25—, que no pisen los pulgares, que por encima quede sitio
   * para el avión y el horizonte, y que tocar una losa ponga grande su
   * pantalla y otro toque la quite. Ver `ui/cuadro-telefono.ts`.
   */
  if (telefono) {
    const losas = await page.evaluate(async () => {
      const pisa = (a, b) =>
        Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
        Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      const tel = document.querySelector('[data-hud="cuadro-tel"]');
      if (!tel) return { falta: true };
      const c = tel.getBoundingClientRect();
      const visible = c.height > 0 && c.width > 0;
      const fuera =
        c.left < 0 || c.top < 0 || c.right > innerWidth || c.bottom > innerHeight;
      const pulgares = [
        ".pad--stick",
        ".pad--rudder",
        ".pad--throttle",
        '[data-hud="brakes-touch"]',
        ".hud__derecha > *",
      ]
        .flatMap((q) => [...document.querySelectorAll(q)])
        .filter(
          (o) =>
            !o.closest("[hidden]") &&
            getComputedStyle(o).display !== "none" &&
            getComputedStyle(o).visibility !== "hidden" &&
            o.getBoundingClientRect().width > 2 &&
            pisa(c, o.getBoundingClientRect()),
        )
        .map((o) => o.dataset.hud ?? String(o.className).slice(0, 24));
      const cifras = [...tel.querySelectorAll(".tel__cifra")]
        .filter((e) => e.getBoundingClientRect().height > 0)
        .map((e) => Math.round(e.getBoundingClientRect().height));
      const teclas = [...tel.querySelectorAll(".tel__tecla")]
        .filter((e) => getComputedStyle(e).display !== "none")
        .map((e) => {
          const r = e.getBoundingClientRect();
          return [Math.round(r.width), Math.round(r.height)];
        });
      const barra = document.querySelector(".hud__arriba")?.getBoundingClientRect();
      const libre = c.top - (barra?.bottom ?? 0);
      // Y en grande: se toca el rumbo, se mira la pantalla, se toca otra vez.
      document.querySelector(".tel__losa--hdg")?.click();
      await new Promise((r) => setTimeout(r, 300));
      const dibujo = document.querySelector('[data-hud="tablero"]');
      const g = dibujo.getBoundingClientRect();
      const grande =
        g.height > 120 &&
        g.top >= 0 &&
        g.bottom <= innerHeight &&
        g.left >= 0 &&
        g.right <= innerWidth;
      /*
       * **Y con la pantalla en grande, el subtítulo no tapa nada de ella.**
       * Se le apoyaba encima los segundos que duraba: primero sobre el rumbo,
       * luego sobre el «TCAS STBY» de la franja de abajo, y después sobre la
       * rosa y la radio, que es lo que se ha puesto en grande para leerlo. Se
       * pone uno largo y se mide en el mismo instante, que el HUD lo borra en
       * el fotograma siguiente. Ver la fila del subtítulo en `style.css`.
       */
      const hint = document.querySelector('[data-hud="hint"]');
      hint.textContent =
        "Rodá despacio hasta el punto de espera de la pista y esperá ahí la autorización de la torre";
      const sub = hint.getBoundingClientRect();
      const tapaLaPantalla = sub.width > 0 && pisa(sub, g);
      const subFuera = sub.top < 0;
      hint.textContent = "";
      dibujo.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 300));
      const vuelve = tel.getBoundingClientRect().height > 0;
      return {
        visible,
        fuera,
        pulgares: [...new Set(pulgares)],
        cifras,
        teclas,
        libre: Math.round(libre),
        alto: innerHeight,
        grande: Math.round(g.height),
        sale: grande,
        vuelve,
        tapaLaPantalla,
        subFuera,
        subtitulo: `${Math.round(sub.top)}–${Math.round(sub.bottom)}`,
        pantalla: `${Math.round(g.top)}–${Math.round(g.bottom)}`,
      };
    });
    comprobar(
      `${donde0}: el cuadro del teléfono se ve, cabe y no pisa los pulgares`,
      !losas.falta && losas.visible && !losas.fuera && losas.pulgares.length === 0,
      losas.falta
        ? "no hay losas"
        : !losas.visible
          ? "no se ve"
          : losas.fuera
            ? "se sale de la pantalla"
            : losas.pulgares.map((p) => `pisa ${p}`).join(" · ") || "libre",
      "era el cuadro del portátil encogido: ocupaba media pantalla y no se leía",
    );
    if (!losas.falta) {
      comprobar(
        `${donde0}: las cifras de las losas se leen`,
        losas.cifras.length >= 3 && Math.min(...losas.cifras) >= 15,
        `${losas.cifras.length} cifras, la más baja de ${Math.min(...losas.cifras)} px`,
        "«no leo la altitud a la que debo llegar ni más detalles»",
      );
      comprobar(
        `${donde0}: las teclas de la ventanilla ALT son de dedo`,
        losas.teclas.every(([w, h]) => w >= 44 && h >= 44),
        losas.teclas.length
          ? losas.teclas.map(([w, h]) => `${w}×${h}`).join(", ")
          : "sin ventanilla en este avión o peldaño",
        "medían 34 × 25: más pequeñas que una yema",
      );
      comprobar(
        `${donde0}: por encima de las losas queda sitio para el avión`,
        losas.libre >= losas.alto * 0.35,
        `${losas.libre} px libres de ${losas.alto}`,
        "«el avión se ve pequeño»; y con el horizonte, que no parezca un cajón",
      );
      comprobar(
        `${donde0}: tocar una losa pone grande su pantalla, y otro toque la quita`,
        losas.sale && losas.vuelve,
        `${losas.grande} px de alto en grande · ${losas.vuelve ? "vuelven las losas" : "no vuelven"}`,
        "«o que tocar una pantalla la ponga grande»",
      );
      comprobar(
        `${donde0}: en grande, el subtítulo no tapa la pantalla ni se sale por arriba`,
        !losas.tapaLaPantalla && !losas.subFuera,
        `subtítulo de ${losas.subtitulo} px · pantalla de ${losas.pantalla} px`,
        "el subtítulo tapaba la pantalla puesta en grande: el rumbo, el TCAS y luego la rosa",
      );
    }
  }

  /*
   * **Y la tarjeta del destino, en lo más grande que puede ponerse.**
   *
   * En tierra la tarjeta dice «Pista» y nada más; volando a otro campo lleva
   * el nombre del sitio y su indicativo —en Guyrami, en su placa grande al
   * lado de la flecha—, y eso es lo que tiene que caber. El
   * banco mide en tierra, así que se pone a mano con el nombre más largo de
   * los destinos y se vuelve a poner en cada medida: el juego la repinta en
   * cada fotograma.
   */
  await page.evaluate(() => {
    globalThis.__forzarDestino = () => {
      const casa = document.querySelector('[data-hud="home"]');
      if (!casa) return;
      casa.classList.add("casa--destino");
      const glosa = casa.querySelector('[data-hud="home-gloss"]');
      // El nombre corto más largo de los destinos: la tarjeta corta lo de
      // detrás del punto medio. Ver `setHome`.
      if (glosa) glosa.textContent = "Silvio Pettirossi";
      const oaci = casa.querySelector('[data-hud="home-oaci"]');
      if (oaci) {
        oaci.hidden = false;
        oaci.textContent = "SGES";
      }
      // Y la barra del trayecto, que sale con plan de vuelo: es lo último
      // que se le añadió a la tarjeta y lo que la hace más alta.
      const trayecto = casa.querySelector('[data-hud="trayecto"]');
      if (trayecto) trayecto.hidden = false;
    };
  });

  const visto = await page.evaluate(() => {
    const senal = document.querySelector('[data-hud="senal"]');
    const tutor = document.querySelector('[data-hud="tutor"]');
    if (!senal || !tutor) return null;
    /*
     * Las dos puestas y con lo más largo que pueden llevar. La señal ya está
     * puesta al arrancar —«arrancá el motor», que además es la pulsable, la
     * del borde ocre—, así que solo hay que sacar el tutor.
     */
    tutor.hidden = false;
    const texto = tutor.querySelector('[data-hud="tutor-text"]');
    if (texto)
      texto.textContent = "Empujá el motor a tope y esperá a que corra";
    const a = senal.getBoundingClientRect();
    const b = tutor.getBoundingClientRect();
    const solape =
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0;
    return {
      solape,
      hueco: Math.round(a.top - b.bottom),
      senal: [Math.round(a.top), Math.round(a.bottom)],
      tutor: [Math.round(b.top), Math.round(b.bottom)],
      clase: senal.className,
      // Y que ninguna se salga de la pantalla por arriba o por abajo.
      fuera: b.top < 0 || a.bottom > window.innerHeight,
    };
  });

  /*
   * Y los que se encienden solos, encendidos a la fuerza: se mira **quién les
   * cae encima**. Se descartan los velos que cubren la pantalla entera —la
   * viñeta y el destello de V1—, que se solapan con todo por definición y no
   * tapan nada: son transparentes.
   */
  const tapados = await page.evaluate(() => {
    const salida = [];
    for (const que of ["cinturon", "torre"]) {
      const el = document.querySelector(`[data-hud="${que}"]`);
      if (!el) continue;
      el.hidden = false;
      const c = el.getBoundingClientRect();
      /*
       * **Y «se ve» no es «no se solapa»: es estar por delante.**
       *
       * En una pantalla estrecha el HUD va apretado y solaparse con algo es
       * inevitable; lo que no puede pasar es quedar **debajo**. Así que en vez
       * de medir cajas se pregunta lo único que importa: en el centro del
       * cartel, ¿quién está pintado delante? Se le devuelven los clics un
       * instante para poder preguntarlo, y se le quitan después: un cartel que
       * se enciende solo no se pulsa.
       */
      const antes = el.style.pointerEvents;
      el.style.pointerEvents = "auto";
      const punto = document.elementFromPoint(
        c.left + c.width / 2,
        c.top + c.height / 2,
      );
      el.style.pointerEvents = antes;
      const encima =
        punto && !el.contains(punto) && punto !== el ? [punto] : [];
      /*
       * Y la lámpara, además de verse, **no tapa**: la tarjeta de la orden y
       * los dibujos del rincón quedaban debajo de ella en la tablet de 1024.
       */
      const tapa =
        que !== "torre"
          ? []
          : ["senal", "pictos"].filter((q) => {
              const o = document.querySelector(`[data-hud="${q}"]`);
              if (!o || o.closest("[hidden]")) return false;
              const b = o.getBoundingClientRect();
              return (
                Math.min(c.right, b.right) - Math.max(c.left, b.left) > 1 &&
                Math.min(c.bottom, b.bottom) - Math.max(c.top, b.top) > 1
              );
            });
      el.hidden = true;
      salida.push({
        que,
        dentro:
          c.left >= 0 &&
          c.top >= 0 &&
          c.right <= window.innerWidth &&
          c.bottom <= window.innerHeight,
        encima: [...new Set(encima.map((o) => String(o.className)))].slice(
          0,
          4,
        ),
        tapa,
      });
    }
    return salida;
  });

  /*
   * **De pie y con el dedo, lo único que tiene que haber es el cartel de
   * girar**, tapándolo todo: ahí no cabe un avión y no se mide lo que no se
   * puede pilotar. Ver `.gira` en `style.css`.
   */
  if (dedo && alto > ancho) {
    const gira = await page.evaluate(() => {
      const el = document.querySelector('[data-hud="gira"]');
      if (!el) return null;
      const c = el.getBoundingClientRect();
      const p = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      return {
        tapa: c.width >= innerWidth - 1 && c.height >= innerHeight - 1,
        delante: !!p && el.contains(p),
      };
    });
    comprobar(
      `${ancho}×${alto} de pie: sale el cartel de girar la pantalla`,
      gira?.tapa && gira?.delante,
      gira ? `tapa ${gira.tapa ? "todo" : "a medias"}, ${gira.delante ? "por delante" : "por detrás"}` : "no está",
      "de pie no cabe la palanca, el motor y el cuadro: se pide girarla con un dibujo",
    );
    await page.close();
    continue;
  }

  /*
   * **Lo que se toca, dentro de la pantalla.** La columna de la derecha —gas,
   * freno, tren, flaps y la tarjeta del destino— y el rincón de los avisos.
   * Se cuenta lo que está puesto: lo escondido no tiene que caber.
   */
  const fuera = await page.evaluate(() => {
    globalThis.__forzarDestino?.();
    const que = [
      "throttle-up",
      "throttle-down",
      "brakes-touch",
      "tren-touch",
      "flaps-touch",
      "home",
      "senal",
      "pictos",
    ];
    return que.filter((q) => {
      const el = document.querySelector(`[data-hud="${q}"]`);
      if (!el || el.closest("[hidden]")) return false;
      const c = el.getBoundingClientRect();
      if (c.width < 2 || c.height < 2) return false;
      return (
        c.left < -1 ||
        c.top < -1 ||
        c.right > innerWidth + 1 ||
        c.bottom > innerHeight + 1
      );
    });
  });

  /*
   * **Y el aviso y el mensaje, por delante del cuadro.** Vivían en el flujo
   * de la franja de abajo y, desde que el cuadro se clavó al borde, quedaban
   * detrás de él: el aviso de pérdida y el del suelo, tapados por las
   * esferas. Se encienden los dos como los enciende el juego —con
   * `hud--avisando`, que esconde el tutor— y se pregunta quién está pintado
   * delante en su centro. Y el tutor, fuera de las esferas: en pantallas
   * táctiles se colocaba al 44 % del alto y caía encima del cuadro.
   */
  const abajo = await page.evaluate(() => {
    globalThis.__forzarDestino?.();
    const hud = document.querySelector(".hud");
    const aviso = document.querySelector('[data-hud="warning"]');
    const texto = document.querySelector('[data-hud="warning-text"]');
    const hint = document.querySelector('[data-hud="hint"]');
    const tutor = document.querySelector('[data-hud="tutor"]');
    /*
     * El cuadro que se ve: en el teléfono, las losas; el dibujo ahí está
     * escondido y su caja vacía no pisaba nada nunca. Ver
     * `ui/cuadro-telefono.ts`.
     */
    const losas = document.querySelector('[data-hud="cuadro-tel"]');
    const cuadro =
      losas && losas.getBoundingClientRect().height > 0
        ? losas
        : document.querySelector('[data-hud="tablero"]');
    if (!hud || !aviso || !texto || !hint || !tutor || !cuadro) return null;
    const alFrente = (el) => {
      const c = el.getBoundingClientRect();
      const antes = el.style.pointerEvents;
      el.style.pointerEvents = "auto";
      const p = document.elementFromPoint(
        c.left + c.width / 2,
        c.top + c.height / 2,
      );
      el.style.pointerEvents = antes;
      return !p || el.contains(p) ? "" : String(p.className).slice(0, 40);
    };
    const pisa = (a, b) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    // El tutor, primero, que es el que está puesto mientras no hay aviso.
    tutor.hidden = false;
    const tutorPisa = pisa(
      tutor.getBoundingClientRect(),
      cuadro.getBoundingClientRect(),
    );
    /*
     * Y el tutor fuera de los botones de arriba. No se cazaba con «todos los
     * botones reciben el toque» porque el tutor deja pasar los toques: el
     * botón de debajo seguía funcionando, pero no se veía.
     */
    const tutorSobreBotones = [
      ...document.querySelectorAll(".hud__arriba button, .hud__vistas button"),
    ]
      .filter(
        (b) =>
          !b.closest("[hidden]") &&
          b.getBoundingClientRect().width > 2 &&
          pisa(tutor.getBoundingClientRect(), b.getBoundingClientRect()),
      )
      .map((b) => b.dataset.hud ?? String(b.className).slice(0, 20));
    hud.classList.add("hud--avisando");
    aviso.classList.add("aviso-hud--visible");
    texto.textContent = "¡El suelo! Subí";
    hint.textContent = "Un mensaje de prueba";
    /*
     * Y con el dedo, la barra del timón fuera del cuadro: vive abajo en el
     * centro, como el cuadro, y le caía encima de la brújula.
     */
    const timon = document.querySelector(".pad--rudder");
    const timonPisa =
      !!timon &&
      getComputedStyle(timon).display !== "none" &&
      pisa(timon.getBoundingClientRect(), cuadro.getBoundingClientRect());
    /*
     * Y el rincón —los dibujos y la tarjeta de la orden— fuera del cuadro y de
     * la columna de mandos: en Guyrami la llave caía encima de las esferas.
     */
    const rincon = [
      document.querySelector('[data-hud="pictos"]'),
      document.querySelector('[data-hud="senal"]'),
    ].filter((e) => e && !e.closest("[hidden]"));
    const mandos = [...document.querySelectorAll(".hud__derecha > *")].filter(
      (e) => !e.closest("[hidden]") && e.getBoundingClientRect().height > 2,
    );
    /*
     * Y la tarjeta del destino, con su nombre y su indicativo, sin pisar a
     * sus vecinas de columna: al crecer una línea empujaba hacia abajo.
     */
    const casa = document.querySelector('[data-hud="home"]');
    const casaPisa = casa
      ? mandos
          .filter((m) => m !== casa && pisa(m.getBoundingClientRect(), casa.getBoundingClientRect()))
          .map((m) => m.dataset.hud ?? String(m.className).slice(0, 24))
      : [];
    const mandosPisan = mandos
      .filter((m) => pisa(m.getBoundingClientRect(), cuadro.getBoundingClientRect()))
      .map((m) => m.dataset.hud ?? String(m.className).slice(0, 24));
    const rinconPisa = rincon
      .flatMap((r) =>
        [cuadro, ...mandos]
          .filter((o) => pisa(r.getBoundingClientRect(), o.getBoundingClientRect()))
          .map((o) => `${r.dataset.hud} sobre ${o.dataset.hud ?? String(o.className).slice(0, 24)}`),
      )
      .slice(0, 3);
    const salida = {
      aviso: alFrente(aviso),
      mensaje: alFrente(hint),
      tutorPisa,
      tutorSobreBotones,
      timonPisa,
      rinconPisa,
      mandosPisan,
      casaPisa,
    };
    hud.classList.remove("hud--avisando");
    aviso.classList.remove("aviso-hud--visible");
    texto.textContent = "";
    hint.textContent = "";
    return salida;
  });

  /*
   * **Y todo lo que es un botón, se puede tocar.** Se pregunta en el centro de
   * cada botón visible del HUD quién recibe el toque. La tarjeta del destino
   * se toca para cambiar de destino, y el toque le llegaba al lienzo: vivía
   * dentro del HUD, que deja pasar los toques al mundo, y nunca se los
   * devolvió. Nadie lo preguntó hasta que se preguntó así.
   */
  const sordos = await page.evaluate(() => {
    const hud = document.querySelector(".hud");
    if (!hud) return [];
    return [...hud.querySelectorAll("button")]
      .filter((b) => {
        if (b.closest("[hidden]") || b.disabled) return false;
        const cs = getComputedStyle(b);
        if (cs.visibility === "hidden" || cs.display === "none") return false;
        if (Number(cs.opacity) === 0) return false;
        const c = b.getBoundingClientRect();
        return (
          c.width > 8 &&
          c.height > 8 &&
          c.right > 0 &&
          c.bottom > 0 &&
          c.left < innerWidth &&
          c.top < innerHeight
        );
      })
      .map((b) => {
        const c = b.getBoundingClientRect();
        const x = Math.min(innerWidth - 1, Math.max(0, c.left + c.width / 2));
        const y = Math.min(innerHeight - 1, Math.max(0, c.top + c.height / 2));
        const p = document.elementFromPoint(x, y);
        if (!p || b === p || b.contains(p)) return null;
        const quien = p.dataset?.hud || p.id || String(p.className);
        return `${b.dataset.hud ?? b.className} → ${quien}`.slice(0, 70);
      })
      .filter(Boolean);
  });

  /*
   * **Y el volumen, abajo, sin pisar nada y a mano.** «Un control de volumen
   * en el juego, abajo, porque tengo música de fondo.» Abajo es donde viven
   * el cuadro y, con el dedo, los pulgares: se mira que la cápsula no caiga
   * encima de ninguno, que quepa, y que el altavoz y el deslizador reciban el
   * toque. En el teléfono apaisado vive arriba, al lado de los cuatro puntos
   * y fuera del menú, a la vista; si algún día vuelve a una caja que se
   * recoge, se abre para preguntarlo igual.
   */
  const volumen = await page.evaluate(async () => {
    const caja = document.querySelector('[data-hud="volumen-caja"]');
    if (!caja) return { falta: true };
    const boton = document.querySelector('[data-hud="menu"]');
    const enMenu =
      !!boton &&
      getComputedStyle(boton).display !== "none" &&
      !!caja.closest('[data-hud="menu-caja"]');
    if (enMenu) {
      boton.click();
      await new Promise((r) => setTimeout(r, 200));
    }
    const pisa = (a, b) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    const c = caja.getBoundingClientRect();
    const fuera =
      c.width < 8 ||
      c.left < 0 ||
      c.top < 0 ||
      c.right > innerWidth ||
      c.bottom > innerHeight;
    const sordos = ['[data-hud="sound"]', '[data-hud="volumen"]']
      .map((q) => {
        const el = document.querySelector(q);
        const r = el.getBoundingClientRect();
        const p = document.elementFromPoint(
          r.left + r.width / 2,
          r.top + r.height / 2,
        );
        return p && (p === el || el.contains(p))
          ? null
          : `${el.dataset.hud} → ${p ? p.dataset?.hud || String(p.className).slice(0, 30) : "nada"}`;
      })
      .filter(Boolean);
    const tutor = document.querySelector('[data-hud="tutor"]');
    const tutorEstaba = tutor?.hidden;
    if (tutor) tutor.hidden = false;
    const vecinos = enMenu
      ? []
      : [
          '[data-hud="tablero"]',
          // Y la fila de las glosas del FMA, al pie del cuadro (H212).
          '[data-hud="fma-glosas"]',
          '[data-hud="cuadro-tel"]',
          ".pad--stick",
          ".pad--rudder",
          ".pad--throttle",
          '[data-hud="pictos"]',
          '[data-hud="senal"]',
          '[data-hud="tutor"]',
          ".hud__derecha > *",
          ".hud__arriba > *",
          ".hud__vistas > *",
        ]
          .flatMap((q) => [...document.querySelectorAll(q)])
          .filter(
            (o) =>
              o !== caja &&
              !caja.contains(o) &&
              !o.contains(caja) &&
              !o.closest("[hidden]") &&
              getComputedStyle(o).display !== "none" &&
              getComputedStyle(o).visibility !== "hidden" &&
              o.getBoundingClientRect().width > 2 &&
              pisa(c, o.getBoundingClientRect()),
          )
          .map((o) => o.dataset.hud ?? String(o.className).slice(0, 24));
    if (tutor) tutor.hidden = tutorEstaba;
    if (enMenu) {
      boton.click();
      await new Promise((r) => setTimeout(r, 200));
    }
    return { enMenu, fuera, sordos, vecinos: [...new Set(vecinos)] };
  });
  const donde = `${juego.tramo} ${ancho}×${alto}${dedo ? " con el dedo" : ""}`;
  comprobar(
    `${donde}: el volumen cabe, no pisa nada y se toca${volumen.enMenu ? " (en el menú)" : ""}`,
    !volumen.falta &&
      !volumen.fuera &&
      volumen.sordos.length === 0 &&
      volumen.vecinos.length === 0,
    volumen.falta
      ? "no hay mando de volumen"
      : volumen.fuera
        ? "se sale de la pantalla"
        : [...volumen.sordos, ...volumen.vecinos.map((v) => `pisa ${v}`)]
            .slice(0, 4)
            .join(" · ") || "libre",
    "«un control de volumen en el juego, abajo, porque tengo música de fondo»",
  );
  comprobar(
    `${donde}: todos los botones reciben el toque`,
    sordos.length === 0,
    sordos.length ? sordos.slice(0, 4).join(" · ") : "todos",
    "un botón que no recibe el toque es un dibujo de botón",
  );
  comprobar(
    `${donde}: los mandos y los avisos caben en la pantalla`,
    fuera.length === 0,
    fuera.length ? `fuera: ${fuera.join(", ")}` : "todo dentro",
    "un mando fuera de la pantalla no existe, y en un móvil eran todos los de la derecha",
  );
  if (abajo) {
    comprobar(
      `${donde}: el aviso se ve por delante`,
      !abajo.aviso,
      abajo.aviso ? `tapado por ${abajo.aviso}` : "libre",
      "un panel bonito que esconde un «terrain, pull up» es peor que no tener panel",
    );
    comprobar(
      `${donde}: el mensaje se ve por delante`,
      !abajo.mensaje,
      abajo.mensaje ? `tapado por ${abajo.mensaje}` : "libre",
      "",
    );
    comprobar(
      `${donde}: los mandos de la columna no pisan el cuadro`,
      abajo.mandosPisan.length === 0,
      abajo.mandosPisan.join(" · ") || "libre",
      "un freno detrás de las esferas no se encuentra cuando hace falta",
    );
    comprobar(
      `${donde}: la tarjeta del destino, con nombre e indicativo, no pisa a sus vecinas`,
      abajo.casaPisa.length === 0,
      abajo.casaPisa.join(" · ") || "libre",
      "a dónde se va es lo que se mira todo el vuelo, y no puede taparlo un botón",
    );
    comprobar(
      `${donde}: los avisos del rincón no pisan el cuadro ni los mandos`,
      abajo.rinconPisa.length === 0,
      abajo.rinconPisa.join(" · ") || "libre",
      "",
    );
    if (dedo)
      comprobar(
        `${donde}: la barra del timón no tapa el cuadro`,
        !abajo.timonPisa,
        abajo.timonPisa ? "encima de las esferas" : "libre",
        "un mando encima de la brújula la tapa justo a quien la usa para saber adónde va",
      );
    comprobar(
      `${donde}: el tutor no tapa los botones de arriba`,
      abajo.tutorSobreBotones.length === 0,
      abajo.tutorSobreBotones.join(", ") || "libre",
      "",
    );
    comprobar(
      `${donde}: el tutor no tapa las esferas`,
      !abajo.tutorPisa,
      abajo.tutorPisa ? "encima del cuadro" : "libre",
      "",
    );
  }
  if (!visto) {
    comprobar(`${donde}: están las dos tarjetas`, false, "no se encontraron");
    await page.close();
    continue;
  }

  comprobar(
    `${donde}: la señal y el tutor no se pisan`,
    !visto.solape,
    `señal ${visto.senal.join("–")} · tutor ${visto.tutor.join("–")} · ${visto.hueco} px de hueco`,
    "las dos son fijas, centradas abajo y del mismo z-index: sin reservarse sitio se apilan",
  );

  comprobar(
    `${donde}: las dos caben en la pantalla`,
    !visto.fuera,
    visto.fuera ? "alguna se sale" : "dentro",
    "subir una encima de la otra no vale si la de arriba se va por el borde",
  );

  for (const t of tapados) {
    comprobar(
      `${donde}: el cartel de ${t.que} se ve entero`,
      t.dentro && t.encima.length === 0,
      t.encima.length ? `tapado por ${t.encima.join(" · ")}` : "libre",
      "un cartel que suena y no se ve es peor que no tener cartel",
    );
    if (t.que === "torre")
      comprobar(
        `${donde}: la lámpara de la torre no tapa el rincón`,
        t.tapa.length === 0,
        t.tapa.length ? `encima de ${t.tapa.join(" y ")}` : "libre",
        "la lámpara y la orden se leen juntas: «esperá a la luz» y la luz",
      );
  }

  /*
   * **Y el aviso y la lámpara, con el ancho que tienen**, en la vista de
   * fuera y en la de cabina, que los coloca en otro sitio. Ver
   * `medirAvisoYLampara`, más abajo.
   */
  for (const vista of ["chase", "cockpit"]) {
    await page.evaluate((v) => globalThis.__oga?.ponerVista?.(v), vista);
    await page.waitForTimeout(500);
    const m = await page.evaluate(medirAvisoYLampara);
    const aqui = `${donde} ${vista === "chase" ? "de fuera" : "en cabina"}`;
    if (!m) {
      comprobar(`${aqui}: el aviso y la lámpara están`, false, "no se encontraron", "");
      continue;
    }
    const av = m.aviso;
    /*
     * Centrado en su hueco y no en la pantalla: en cabina el hueco acaba donde
     * empieza la columna de mandos, que el aviso tapaba por el borde (H28e).
     * Fuera, el hueco es la pantalla menos lo mismo por los dos lados.
     */
    comprobar(
      `${aqui}: el aviso más largo cabe en una línea, centrado en su hueco, y uno que no cabe pasa de medio hueco`,
      av.lineas === 1 &&
        Math.abs(av.centro - av.centroHueco) <= 2 &&
        (m.sinLetras ||
          (av.anchoLargo > av.hueco / 2 && Math.abs(av.centroLargo - av.centroHueco) <= 2)),
      `${av.lineas} línea${av.lineas === 1 ? "" : "s"}, ${av.ancho} px, centro en ${av.centro} de un hueco de ${av.hueco} centrado en ${av.centroHueco}` +
        (m.sinLetras ? " (sin letras)" : ` · el que no cabe, ${av.anchoLargo} px`),
      "con left: 50% maquetaba en media pantalla y se partía en dos líneas que subían hacia el avión",
    );
    const avPisa = [
      ...av.redondos,
      ...av.instrumento,
      ...(av.subtitulo ? ["el subtítulo"] : []),
      ...(av.torre ? ["la lámpara"] : []),
    ];
    comprobar(
      `${aqui}: el aviso no pisa botones redondos, subtítulo, lámpara ni el instrumento, y nada lo tapa`,
      avPisa.length === 0 && av.delante.length === 0 && av.dentro,
      [
        avPisa.length ? `pisa ${avPisa.join(", ")}` : "",
        av.delante.length ? `tapado por ${av.delante.join(", ")}` : "",
        av.dentro ? "" : "se sale de la pantalla",
      ]
        .filter(Boolean)
        .join(" · ") || `libre · subtítulo en ${m.subtitulo}`,
      "un aviso es lo más importante de la pantalla: que no lo tape nada y que no tape lo que lo explica",
    );
    const to = m.torre;
    comprobar(
      `${aqui}: la orden de la torre usa más de medio hueco`,
      m.sinLetras || to.recogida || to.lineas === 1 || to.ancho > to.hueco / 2,
      to.recogida
        ? `recogida a su dibujo para caber con el aviso (${to.ancho} px): la orden la dice la torre`
        : `${to.lineas} línea${to.lineas === 1 ? "" : "s"}, ${to.ancho} px de un hueco de ${to.hueco}`,
      "con left y translate maquetaba en medio hueco y la orden se partía en tres líneas",
    );
    const toPisa = [...to.redondos, ...to.rincon, ...(to.subtitulo ? ["el subtítulo"] : [])];
    comprobar(
      `${aqui}: la lámpara no pisa botones redondos, el rincón ni el subtítulo, y nada la tapa`,
      toPisa.length === 0 && to.delante.length === 0 && to.dentro,
      [
        toPisa.length ? `pisa ${toPisa.join(", ")}` : "",
        to.delante.length ? `tapada por ${to.delante.join(", ")}` : "",
        to.dentro ? "" : "se sale de la pantalla",
      ]
        .filter(Boolean)
        .join(" · ") || "libre",
      "la lámpara es la instrucción: «esperá a la luz» y la luz, sin nada encima",
    );
    /*
     * En cabina, también sin aviso: la lámpara, la tarjeta de la orden y el
     * subtítulo, cada uno en su sitio, sin pisarse ni pisar la columna de
     * mandos. Fuera, el subtítulo y la lámpara del teléfono pasan por delante
     * de las losas de mando, que dejan pasar el toque (ADR 0030, H28b).
     */
    comprobar(
      `${aqui}: con lo más largo que llevan, el aviso, la lámpara, la tarjeta de la orden y el subtítulo no tapan ningún mando`,
      m.mandos.length === 0,
      m.mandos.join(" · ") || "libres el gas, el destino, el tren, el freno, las palancas y el volumen",
      "un mando tapado, aunque sea a medias y deje pasar el toque, es un mando que no se encuentra",
    );
    comprobar(
      `${aqui}: con el aviso y el subtítulo, y con el subtítulo solo, los que se leen no se pisan`,
      m.entreSi.length === 0,
      m.entreSi.join(" · ") || "ninguno",
      "con el aviso solo el subtítulo no espera: la instructora explica justo detrás de la máquina",
    );
    if (vista === "cockpit") {
      const sa = m.sinAviso;
      const pisan = [
        ...sa.torre.map((n) => `la lámpara sobre ${n}`),
        ...sa.subtitulo.map((n) => `el subtítulo sobre ${n}`),
        ...sa.senal.map((n) => `la tarjeta sobre ${n}`),
      ];
      comprobar(
        `${aqui}, sin aviso: la lámpara, la tarjeta de la orden y el subtítulo no se pisan ni pisan los mandos`,
        pisan.length === 0 && sa.delante.length === 0,
        [pisan.join(", "), sa.delante.length ? `tapados por ${sa.delante.join(", ")}` : ""]
          .filter(Boolean)
          .join(" · ") || `libre · subtítulo en ${sa.subtituloEn}`,
        "en el punto de espera están los tres a la vez, y el gas y el freno se tienen que leer",
      );
    }
  }
  await page.evaluate(() => globalThis.__oga?.ponerVista?.("chase"));
  await page.waitForTimeout(300);

  /*
   * **Y todo lo que se lee contra todo lo que se toca**, en las tres vistas.
   * Ver `mirarLoQueSeLee`, más abajo.
   */
  await mirarLoQueSeLee(page, donde);

  /*
   * **Y quien juega sin sonido lee a la instructora aunque coincidan el aviso
   * y la lámpara.** Con los dos encendidos el subtítulo espera escondido, y su
   * reloj seguía corriendo: una frase de pocos segundos se acababa detrás de un
   * aviso de suelo y no se leía nunca. Se encienden de verdad —el HUD ve un
   * avión roto y la torre en rojo en cada fotograma—, la instructora dice una
   * frase de un segundo y medio, se espera el doble y se apaga el aviso: la
   * frase tiene que salir entonces, entera, y acabarse a su tiempo. Una vez
   * por juego con letras: el reloj no depende de la pantalla.
   */
  if (juego.tramo === "taguato" && ancho === 1280 && !dedo) {
    const espera = await page.evaluate(async () => {
      const hud = globalThis.__oga?.juegoParaTrazas?.()?.hud;
      const hint = document.querySelector('[data-hud="hint"]');
      if (!hud || !hint || typeof hud.setWarning !== "function") return null;
      const FRASE = "Primero se vuela el avión; después, lo demás.";
      const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
      const avisar = hud.setWarning;
      const luz = hud.setLuzDeTorre;
      hud.setWarning = function (s, r) {
        return avisar.call(this, { ...s, crashed: true }, r);
      };
      hud.setLuzDeTorre = function (_l, ...resto) {
        return luz.call(this, "roja", ...resto);
      };
      luz.call(hud, "roja");
      await dormir(200);
      hud.flash(FRASE, 1.5);
      await dormir(3000);
      const durante = {
        texto: hint.textContent,
        escondido: getComputedStyle(hint).visibility === "hidden",
      };
      delete hud.setWarning;
      await dormir(300);
      const despues = {
        texto: hint.textContent,
        seVe: getComputedStyle(hint).visibility !== "hidden" && hint.getBoundingClientRect().height > 2,
      };
      await dormir(2200);
      const alFinal = hint.textContent;
      delete hud.setLuzDeTorre;
      luz.call(hud, null);
      return { FRASE, durante, despues, alFinal };
    });
    comprobar(
      `${donde0}: sin sonido, la frase dicha con el aviso y la lámpara encendidos sale entera al apagarse el aviso`,
      !!espera &&
        espera.durante.texto === espera.FRASE &&
        espera.durante.escondido &&
        espera.despues.texto === espera.FRASE &&
        espera.despues.seVe &&
        espera.alFinal !== espera.FRASE,
      !espera
        ? "no se pudo encender el aviso"
        : `a los 3 s: ${espera.durante.texto === espera.FRASE ? "esperando" : "ya no estaba"}` +
            `${espera.durante.escondido ? ", escondida" : ", a la vista"}` +
            ` · al apagarse el aviso: ${espera.despues.texto === espera.FRASE && espera.despues.seVe ? "se lee" : "no se lee"}` +
            ` · después: ${espera.alFinal === espera.FRASE ? "no se acaba" : "se acaba a su tiempo"}`,
      "ningún canal es el único: quien juega sin sonido tiene que leer lo que ella explica",
    );
  }

  /*
   * **Y la tecla que toca**, en el lado izquierdo: la tarjeta con la tecla y
   * sus vecinas que sale cuando un paso pide un mando. Se fuerza la más alta
   * —las cuatro flechas— con el teclado, y con el dedo la de la palanca, y se
   * mira que no pise el cuadro, la columna de mandos, los avisos, los botones
   * de arriba, los pulgares ni el volumen, y que quepa. Ver
   * `ui/teclas-que-tocan.ts`.
   */
  const ttq = await page.evaluate(async (conDedo) => {
    const pisa = (a, b) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    const o = globalThis.__oga;
    if (!o.forzarTecla) return { falta: true };
    o.juegoParaTrazas().input.ultimoMando = conDedo ? "dedo" : "teclado";
    o.forzarTecla("subir");
    await new Promise((r) => setTimeout(r, 500));
    const el = document.querySelector('[data-hud="teclas-que-tocan"]');
    const r = el?.getBoundingClientRect();
    const visible = !!el && !el.hidden && !!r && r.width > 4;
    const vecinos = !visible
      ? []
      : [
          '[data-hud="tablero"]',
          '[data-hud="cuadro-tel"]',
          '[data-hud="cuadro-tirador"]',
          ".hud__derecha > *",
          ".hud__arriba > *",
          ".hud__vistas > *",
          '[data-hud="pictos"]',
          '[data-hud="senal"]',
          '[data-hud="warning"]',
          '[data-hud="volumen-caja"]',
          "#tactil .pad",
        ]
          .flatMap((q) => [...document.querySelectorAll(q)])
          .filter(
            (v) =>
              !v.closest("[hidden]") &&
              getComputedStyle(v).display !== "none" &&
              getComputedStyle(v).visibility !== "hidden" &&
              v.getBoundingClientRect().width > 2 &&
              pisa(r, v.getBoundingClientRect()),
          )
          .map((v) => v.dataset.hud ?? String(v.className).slice(0, 24));
    const fuera =
      visible && (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight);
    o.forzarTecla(null);
    return { visible, vecinos: [...new Set(vecinos)], fuera };
  }, !!dedo);
  comprobar(
    `${donde}: la tecla que toca sale, cabe y no pisa el cuadro, los mandos ni los avisos`,
    !ttq.falta && ttq.visible && !ttq.fuera && ttq.vecinos.length === 0,
    ttq.falta
      ? "no hay con qué forzarla"
      : !ttq.visible
        ? "no sale"
        : ttq.fuera
          ? "se sale de la pantalla"
          : ttq.vecinos.map((v) => `pisa ${v}`).join(" · ") || "libre",
    "«nada que tape los instrumentos, el aviso de pérdida o el cuadro»",
  );

  /*
   * **Y la tarjeta del mando que se conecta**, con el dibujo del aparato que se
   * reconoce: el HOTAS X en el reactor y el de consola en la avioneta, que así
   * se miran los dos dibujos. Se enchufa uno de mentira y se mira lo que se
   * miraría jugando: que sale su dibujo, entero en la pantalla, por delante y
   * sin pisar el cuadro ni la columna de los mandos. Ver `Game.mostrarElMando`.
   */
  const mando = await page.evaluate(async (hotas) => {
    const pisa = (a, b) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    globalThis.__padFalso = {
      id: hotas
        ? "T.Flight Hotas X (Vendor: 044f Product: b108)"
        : "Xbox 360 Controller (XInput STANDARD GAMEPAD)",
      index: 0,
      connected: true,
      mapping: hotas ? "" : "standard",
      timestamp: performance.now(),
      axes: hotas ? [0, 0, 0, 0, 0, 0, 0] : [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    };
    const quiero = hotas ? "mando-joystick" : "mando-consola";
    let sale = false;
    for (let i = 0; i < 40 && !sale; i++) {
      await new Promise((r) => setTimeout(r, 100));
      sale = globalThis.__oga.tarjeta().dibujo === quiero;
    }
    const senal = document.querySelector('[data-hud="senal"]');
    const c = senal.getBoundingClientRect();
    const dentro =
      c.width > 2 && c.left >= 0 && c.top >= 0 && c.right <= innerWidth && c.bottom <= innerHeight;
    const antes = senal.style.pointerEvents;
    senal.style.pointerEvents = "auto";
    const p = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2);
    senal.style.pointerEvents = antes;
    const delante = !!p && (p === senal || senal.contains(p));
    const dibujo = !!senal.querySelector('[data-hud="senal-dibujo"] svg');
    const losas = document.querySelector('[data-hud="cuadro-tel"]');
    const cuadro =
      losas && losas.getBoundingClientRect().height > 0
        ? losas
        : document.querySelector('[data-hud="tablero"]');
    const pisados = [cuadro, ...document.querySelectorAll(".hud__derecha > *")]
      .filter(
        (o) =>
          o &&
          !o.closest("[hidden]") &&
          o.getBoundingClientRect().height > 2 &&
          pisa(c, o.getBoundingClientRect()),
      )
      .map((o) => o.dataset.hud ?? String(o.className).slice(0, 24));
    const texto = senal.querySelector('[data-hud="senal-texto"]')?.textContent ?? "";
    globalThis.__padFalso = null;
    return { sale, dentro, delante, dibujo, pisados, texto };
  }, juego.avion !== "jaz-20");
  comprobar(
    `${donde}: al conectar un mando sale su dibujo, entero, por delante y sin pisar nada`,
    mando.sale && mando.dibujo && mando.dentro && mando.delante && mando.pisados.length === 0,
    !mando.sale
      ? "no sale la tarjeta del mando"
      : !mando.dibujo
        ? "la tarjeta sale sin dibujo"
        : !mando.dentro
          ? "se sale de la pantalla"
          : !mando.delante
            ? "tapada"
            : mando.pisados.length
              ? `pisa ${mando.pisados.join(", ")}`
              : `«${mando.texto || "solo el dibujo"}»`,
    "«¿lo ha visto?»: el mando se reconoce por su nombre, y eso se enseña sin leer",
  );

  /*
   * **Y la ilustración de la historia de la ventanilla**, puesta a mano —la
   * del río Paraguay, en 4:3 como todas—. Sale al lado del cuadro si
   * cabe sin tapar nada, en la placa de las avionetas si el cuadro está
   * abierto, y si no cabe no sale. Lo que se mira es que cuando sale no pisa
   * nada: ni con las cajas de lo que se ve, ni tocando en nueve puntos de la
   * foto —que deja pasar el dedo— y mirando qué hay debajo, que tiene que ser
   * el mundo. Ver `ui/ventana-de-historia.ts`.
   */
  const historia = await page.evaluate(async () => {
    globalThis.__oga.historia("rio-paraguay");
    await new Promise((r) => setTimeout(r, 1500));
    const estado = globalThis.__oga.historia();
    if (!estado.donde) return { donde: null };
    const c = estado.caja;
    const dentro = c.left >= 0 && c.top >= 0 && c.right <= innerWidth && c.bottom <= innerHeight;
    if (estado.donde === "placa") {
      globalThis.__oga.historia(null);
      return { donde: "placa", dentro, pisados: [], caja: c };
    }
    const ventana = document.querySelector('[data-hud="historia"]');
    const pisa = (a, b) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    const pantalla = innerWidth * innerHeight;
    const pisados = new Set();
    for (const el of document.querySelectorAll(
      'button, input, a[href], [role="button"], [data-hud], .tarjeta, .pad, .concha, .volumen, .cuadro',
    )) {
      if (el === ventana || ventana.contains(el) || el.closest("[hidden]")) continue;
      const s = getComputedStyle(el);
      if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) <= 0.05) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.width * r.height > pantalla * 0.5) continue;
      if (pisa(c, r)) pisados.add(el.dataset?.hud ?? String(el.className?.baseVal ?? el.className).slice(0, 24));
    }
    // Y lo que de verdad está debajo: con la foto dejando pasar el dedo, el
    // mundo o un velo de pantalla entera, nada más.
    for (const fx of [0.15, 0.5, 0.85])
      for (const fy of [0.15, 0.5, 0.85]) {
        const p = document.elementFromPoint(c.left + (c.right - c.left) * fx, c.top + (c.bottom - c.top) * fy);
        if (!p || p.tagName === "CANVAS") continue;
        const r = p.getBoundingClientRect();
        if (r.width * r.height > pantalla * 0.5) continue;
        pisados.add(`debajo ${p.dataset?.hud ?? String(p.className?.baseVal ?? p.className).slice(0, 24)}`);
      }
    const abajo = c.top >= innerHeight * 0.35;
    /*
     * Y si pisa la tarjeta, cuál era: una que sale después de colocar la foto
     * no la pudo esquivar, y eso es otro fallo que uno de sitio.
     */
    if (pisados.has("senal")) {
      const senal = document.querySelector('[data-hud="senal"]');
      pisados.add(`la tarjeta «${(senal?.textContent ?? "").trim().slice(0, 60)}», opacidad ${getComputedStyle(senal).opacity}`);
    }
    globalThis.__oga.historia(null);
    return { donde: "esquina", dentro, abajo, pisados: [...pisados], caja: c };
  });
  comprobar(
    `${donde}: la foto de la historia no pisa nada`,
    !historia.donde ||
      (historia.dentro && historia.pisados.length === 0 && historia.abajo !== false),
    !historia.donde
      ? "no sale: no cabe sin tapar"
      : `${historia.donde} ${Math.round(historia.caja.left)},${Math.round(historia.caja.top)} → ` +
          `${Math.round(historia.caja.right)},${Math.round(historia.caja.bottom)}` +
          (historia.pisados.length ? ` · pisa ${historia.pisados.join(", ")}` : "") +
          (historia.dentro ? "" : " · se sale") +
          (historia.abajo === false ? " · demasiado arriba" : ""),
    "«en la esquina de abajo, al lado del cuadro»; si no cabe sin tapar, no sale",
  );

  /*
   * **Y el panel del final, con un vuelo detrás.** Sin vuelo no hay plano del
   * recorrido y el panel cabe siempre; con él, en un teléfono apaisado «Otro
   * vuelo» quedaba por debajo del borde y la barra del timón encima. Se
   * vuela unos segundos, se termina y se pregunta por los dos botones.
   */
  if (!(dedo && alto > ancho)) {
    await page.evaluate(() => {
      const s = globalThis.__oga.estado();
      globalThis.__oga.colocar(s.position.x, s.position.y + 300, s.position.z, 40);
      globalThis.__oga.acelerar?.(8);
    });
    await page.waitForTimeout(5000);
    const fin = await page.evaluate(() => {
      globalThis.__oga.acelerar?.(1);
      globalThis.__oga.acabar();
      /*
       * Y con la invitación al vuelo siguiente, que es una cosa más en la
       * fila de los botones: si cabe con ella, cabe sin ella. Donde de aquí
       * no sale ninguna ruta para este avión no se pone, y no se mide.
       */
      setTimeout(() => globalThis.__oga.ofrecerElSiguiente?.(), 900);
      return new Promise((listo) =>
        setTimeout(() => {
          /*
           * **Con todo lo que el panel puede llevar**, que es el peor caso: un
           * vuelo de cinco segundos deja un panel corto —sin reloj ni todas
           * sus frases— y la regla de dos columnas pudo estar sin efecto sin
           * que esto se enterara. Se destapan sus partes antes de medir.
           */
          for (const e of document.querySelectorAll(".fin__panel > *"))
            e.hidden = false;
          /*
           * Y el plano, alto: su altura sale de la forma del recorrido, y el
           * de cinco segundos es una rayita. Uno más alto que ancho es lo
           * peor que puede traer un vuelo de verdad.
           */
          const plano = document.querySelector(".fin__plano svg");
          if (plano) plano.setAttribute("viewBox", "0 0 100 140");
          const malos = [];
          for (const q of ["fin-otra", "fin-hangar", "fin-seguir-boton"]) {
            const b = document.querySelector(`[data-hud="${q}"]`);
            if (!b || b.closest("[hidden]")) continue;
            const c = b.getBoundingClientRect();
            const fuera = c.top < 0 || c.bottom > innerHeight || c.left < 0 || c.right > innerWidth;
            const p = document.elementFromPoint(
              Math.min(innerWidth - 1, c.left + c.width / 2),
              Math.min(innerHeight - 1, c.top + c.height / 2),
            );
            if (fuera) malos.push(`${q} fuera`);
            else if (!p || !(b === p || b.contains(p)))
              malos.push(`${q} tapado por ${p?.className ?? "nada"}`);
          }
          listo(malos);
        }, 1200),
      );
    });
    comprobar(
      `${donde}: el panel del final cabe y sus botones se tocan`,
      fin.length === 0,
      fin.join(" · ") || "los dos",
      "«Otro vuelo» es el botón para volver a jugar",
    );
  }

  comprobar(
    `${donde}: sin errores`,
    !errores.length,
    errores[0] ?? "limpio",
    "",
  );
  await page.close();
}
if (SOLO_PANTALLAS) await acabar();

/*
 * **La carta del hangar: que ningún rótulo pise a otro.**
 *
 * En el calco de la radio, en el nudo de Pettirossi, el rumbo y las millas de
 * las rutas caían encima de los nombres y de las frecuencias, y en el teléfono
 * se escribía todo encima de todo. Esto no lo ve una prueba sin navegador: la
 * letra mide lo que mide en pantalla y la carta, lo que le deja la página. Así
 * que se abre la carta de verdad en cada región que tiene hangar —Canarias y
 * el Paraguay—, en los cuatro calcos y en los mismos tamaños de arriba, y se
 * mide cada rótulo con su giro: ninguno puede pisar a otro, ni a un
 * aeródromo, ni salirse de la carta.
 *
 * Y la ficha de un campo, abierta: su sello, su pista, su avión y su botón de
 * ir dentro de la ficha y sin pisarse; los números de las paralelas de Gran
 * Canaria, separados; y el botón de ir, de una yema por lo menos.
 */
const CARTAS = [
  { sitio: "pettirossi", ficha: "encarnacion" },
  { sitio: "tenerife-norte", ficha: "gran-canaria" },
];
const CALCOS = ["guyrami", "tuka", "taguato", "taguato-ruvicha"];

/** Corre en la página: las cajas de lo que se ve en la carta, con su giro, y lo que se pisa. */
/**
 * **El aviso y la lámpara de la torre, con el ancho que de verdad tienen.**
 *
 * Los dos se centraban con `left: 50%` y el `translate` de centrar, y así el
 * navegador les daba para maquetar media pantalla —la lámpara, medio hueco a
 * la izquierda del rincón—: un aviso largo se partía en dos líneas que subían
 * hacia el avión, y la orden de la torre en tres. Se encienden los dos a la
 * vez, con el subtítulo largo de la instructora, que es como coinciden en una
 * final: el aviso con lo más largo que dice («Se rompió algo. Volvemos al
 * helipuerto…») y la lámpara roja con la fila de dos delante y la orden más
 * larga. Y se mira que el aviso quepa en una línea, que con una frase que no
 * cabe pase de media pantalla y siga centrado, y que ninguno de los tres pise
 * a otro, a un botón redondo ni al instrumento que explica el aviso —el
 * cuadro, las losas o la pantalla puesta en grande—, ni se quede detrás de
 * nada. Corre en la página; el subtítulo se vuelve a poner en cada fotograma,
 * que el juego lo borra, y se mide cuando el HUD ya ha medido su alto.
 */
/**
 * **Nada de lo que se lee pisa nada de lo que se toca, ni se pisan entre sí**
 * (ADR 0030, enmienda H28f).
 *
 * Cinco tandas seguidas (H28b a H28e) miraron unos carteles contra unos
 * mandos, y cada una dejó al lado otro solape que no medía: el asa del cuadro,
 * la pantalla en grande, la radio de la barra, la cabina de pie. Aquí se mira
 * todo a la vez y sin lista a mano:
 *
 * - **lo que se toca sale de la página**: lo que es un botón, un campo o lleva
 *   una marca de lo que se toca (la misma regla que `LO_QUE_SE_TOCA` en
 *   `ui/reparto.ts`, escrita aquí aparte para no medir con la vara de quien se
 *   mide), visible y dentro de la pantalla;
 * - **lo que se lee** es el aviso, la lámpara de la torre, la tarjeta de la
 *   orden, el subtítulo (y la altura en grande, que va en su caja), el tutor,
 *   la radio y el cronómetro de la estima, **con lo más largo que lleva cada
 *   uno**: la orden, la más larga del código; la radio, una frase de tráfico
 *   larga; el cronómetro, el tramo más largo;
 * - en **las tres vistas** —fuera, cabina y, en el teléfono, la pantalla en
 *   grande— y en **las cuatro maneras** en que coinciden.
 *
 * Lo que espera (`lee-espera`, escondido sin dejar su sitio) no cuenta como
 * pisado: esperar es la respuesta cuando no hay sitio. Pero **el aviso no
 * espera nunca, ni la lámpara**, que es seguridad —con el subtítulo, con el
 * aviso y con la pantalla en grande (H28g)—, y el subtítulo solo se tiene que
 * ver: si no, esconderlo todo pasaría la cuenta.
 */
async function mirarLoQueSeLee(page, donde) {
  /*
   * De pie y con el dedo no se vuela: el cartel de girar la pantalla tapa el
   * vuelo entero, y debajo no hay nada que leer ni que tocar. Se mira que esté.
   */
  const gira = await page.evaluate(() => {
    const g = document.querySelector('[data-hud="gira"]');
    if (!g || g.closest("[hidden]")) return false;
    const cs = getComputedStyle(g);
    const r = g.getBoundingClientRect();
    return cs.display !== "none" && cs.visibility !== "hidden" && r.width >= innerWidth - 2;
  });
  if (gira) {
    comprobar(
      `${donde}: de pie con el dedo, el cartel de girar la pantalla tapa el vuelo`,
      true,
      "lo que se lee y lo que se toca quedan debajo, y no se miran",
      "",
    );
    return;
  }
  const vistas = ["chase", "cockpit"];
  const telefono = await page.evaluate(
    () => matchMedia("(pointer: coarse) and (orientation: landscape) and (max-height: 500px)").matches,
  );
  if (telefono) vistas.push("grande");
  for (const vista of vistas) {
    await page.evaluate((v) => globalThis.__oga?.ponerVista?.(v === "grande" ? "chase" : v), vista);
    // En el teléfono el cuadro nace recogido: se sube para poner grande su
    // pantalla, y al acabar se deja como estaba, que lo de después lo mide así.
    let bajado = false;
    if (vista === "grande")
      bajado = await page.evaluate(async () => {
        const cuadro = document.querySelector('[data-hud="cuadro"]');
        const estaba = !!cuadro?.classList.contains("cuadro--bajado");
        if (estaba)
          document
            .querySelector('[data-hud="cuadro-tirador"]')
            ?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
        await new Promise((r) => setTimeout(r, 400));
        document.querySelector(".tel__losa--ias")?.click();
        return estaba;
      });
    await page.waitForTimeout(500);
    const aqui = `${donde} ${{ chase: "de fuera", cockpit: "en cabina", grande: "con la pantalla en grande" }[vista]}`;
    const malos = [];
    const perdidos = [];
    for (const estado of [
      "los tres",
      "el aviso y el subtítulo",
      "la lámpara y el subtítulo",
      "el subtítulo solo",
    ]) {
      /*
       * Con `OGA_FOTOS`, la foto de cómo quedó cada manera, para ver qué
       * choca con qué: se mide dejándolo puesto, se saca y se vuelve a medir,
       * que esa segunda vez lo deja todo como estaba.
       */
      if (process.env.OGA_FOTOS) {
        await page.evaluate(medirLoQueSeLee, [estado, LA_ORDEN_MAS_LARGA, vista, true]);
        await page.screenshot({
          path: `${process.env.OGA_FOTOS}/lee-${aqui.replace(/[^\wÀ-ÿ]+/g, "-")}-${estado.replace(/ /g, "-")}.png`,
        });
      }
      const m = await page.evaluate(medirLoQueSeLee, [estado, LA_ORDEN_MAS_LARGA, vista]);
      malos.push(...m.malos.map((x) => `${estado}: ${x}`));
      perdidos.push(...m.perdidos.map((x) => `${estado}: ${x}`));
    }
    comprobar(
      `${aqui}: con lo más largo que llevan, nada de lo que se lee pisa lo que se toca ni se pisan entre sí`,
      malos.length === 0,
      malos.join(" · ") || "ni un solape en las cuatro maneras",
      "un mando tapado, aunque sea a medias y deje pasar el toque, es un mando que no se encuentra",
    );
    comprobar(
      `${aqui}: el aviso y la lámpara no esperan nunca, y el subtítulo solo y la radio se ven`,
      perdidos.length === 0,
      perdidos.join(" · ") || "se ven",
      "esperar es para cuando no cabe todo, no para no tener que colocar nada",
    );
    if (vista === "grande")
      await page.evaluate(async (estaba) => {
        globalThis.__oga?.juegoParaTrazas?.()?.hud?.ponerGrande?.(null);
        await new Promise((r) => setTimeout(r, 200));
        if (estaba)
          document
            .querySelector('[data-hud="cuadro-tirador"]')
            ?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
        await new Promise((r) => setTimeout(r, 400));
      }, bajado);
  }
  await page.evaluate(() => globalThis.__oga?.ponerVista?.("chase"));
  await page.waitForTimeout(300);
}

/**
 * Corre en la página: enciende lo que pide `estado` con lo más largo que
 * lleva cada cosa, durante unos fotogramas —el juego apaga y borra lo suyo en
 * cada uno, y el reparto coloca en el siguiente—, y mide.
 */
async function medirLoQueSeLee([estado, ORDEN_LARGA, vista, dejarPuesto]) {
  const AVISO = "Se rompió algo. Volvemos al helipuerto…";
  const SUB =
    "Nos queda justo, así que avisamos a la torre: combustible mínimo. No es una emergencia: es avisarle que no podemos esperar.";
  const TORRE = "JAZ 9021, mantenga fuera de pista 12, número tres para la salida";
  const RADIO =
    "Iberia tres uno dos dos, autorizado a aterrizar pista dos tres, viento dos cuatro cero grados doce nudos";
  const SE_TOCA =
    'button:not(:disabled), [role="button"], a[href], input, select, textarea, ' +
    "[data-tocable], [data-touch], [data-tel-grande], [data-mcp-rueda], [data-mcp-alt], " +
    "[data-radio-mando], [data-explica]:not([data-explica-fondo])";
  const conAviso = estado === "los tres" || estado === "el aviso y el subtítulo";
  const conTorre = estado === "los tres" || estado === "la lámpara y el subtítulo";
  const hud = document.querySelector(".hud");
  const aviso = document.querySelector('[data-hud="warning"]');
  const torre = document.querySelector('[data-hud="torre"]');
  const hint = document.querySelector('[data-hud="hint"]');
  const senal = document.querySelector('[data-hud="senal"]');
  const senalTexto = document.querySelector('[data-hud="senal-texto"]');
  const radio = document.querySelector('[data-hud="radio"]');
  /*
   * **Y el cronómetro de la estima** (ADR 0031, H26n), encendido siempre: va
   * en el rincón debajo de la tarjeta de la orden, y con la orden más larga
   * encima es cuando más baja. Con lo más largo que enseña: el tramo de la
   * avioneta de motor radial, veinte minutos y pico.
   */
  const crono = document.querySelector('[data-hud="cronometro"]');
  if (!hud || !aviso || !torre || !hint)
    return { malos: ["no se encontraron las piezas"], perdidos: [] };
  const sinLetras = hud.classList.contains("hud--sin-letras");
  const fila = torre.querySelector('[data-hud="torre-fila"]');
  const avion = torre.querySelector(".torre__quien svg");
  const dos = avion ? avion.outerHTML + avion.outerHTML : "";
  // Lo de antes de la foto, si se dejó puesto para sacarla: ver `dejarPuesto`.
  const antes = globalThis.__antesDeLaFoto ?? {
    fila: fila ? [fila.hidden, fila.innerHTML] : null,
    orden: senalTexto?.textContent ?? "",
    senal: senal?.hidden,
    radio: radio ? [radio.hidden, radio.innerHTML] : null,
    crono: crono ? crono.hidden : null,
  };
  globalThis.__antesDeLaFoto = dejarPuesto ? antes : undefined;
  const poner = () => {
    hud.classList.toggle("hud--avisando", conAviso);
    aviso.classList.toggle("aviso-hud--visible", conAviso);
    aviso.classList.remove("aviso-hud--parpadeo");
    const flecha = aviso.querySelector('[data-hud="warning-arrow"]');
    const avTexto = aviso.querySelector('[data-hud="warning-text"]');
    const conFlecha = conAviso ? "↺" : "";
    if (flecha && flecha.textContent !== conFlecha) flecha.textContent = conFlecha;
    const dice = conAviso && !sinLetras ? AVISO : "";
    if (avTexto && avTexto.textContent !== dice) avTexto.textContent = dice;
    torre.hidden = !conTorre;
    if (conTorre) {
      torre.classList.remove("torre--verde");
      torre.classList.add("torre--roja");
      if (fila && avion && fila.innerHTML !== dos) {
        fila.hidden = false;
        fila.innerHTML = dos;
      }
      const o = torre.querySelector('[data-hud="torre-texto"]');
      const orden = sinLetras ? "" : TORRE;
      if (o && o.textContent !== orden) o.textContent = orden;
    }
    if (!sinLetras && hint.textContent !== SUB) hint.textContent = SUB;
    if (senal) {
      senal.hidden = false;
      const orden = sinLetras ? "" : ORDEN_LARGA;
      if (senalTexto && senalTexto.textContent !== orden) {
        senalTexto.textContent = orden;
        senalTexto.hidden = !orden;
      }
    }
    if (radio && !sinLetras) {
      radio.hidden = false;
      if (radio.textContent !== RADIO) radio.textContent = RADIO;
    }
    // Solo desde Taguató, que es donde se ofrece la estima: en los peldaños de los pequeños no sale nunca.
    if (crono && !hud.classList.contains("hud--pequenos")) {
      crono.hidden = false;
      const r = crono.querySelector('[data-hud="cronometro-rumbo"]');
      const t = crono.querySelector('[data-hud="cronometro-reloj"]');
      const d = crono.querySelector('[data-hud="cronometro-destino"]');
      if (r && r.textContent !== "128°") r.textContent = "128°";
      if (t && t.textContent !== "20:58") t.textContent = "20:58";
      if (d && d.textContent !== "Filadelfia") d.textContent = "Filadelfia";
    }
  };
  for (let i = 0; i < 5; i++) {
    poner();
    await new Promise((r) => requestAnimationFrame(() => r()));
  }
  poner();
  /*
   * El reparto corre en el fotograma que viene, y entre fotograma y fotograma
   * el juego apaga lo que aquí se enciende a mano: se le pide que reparta ya,
   * con este estado. Ver `Hud.repartirAhora`.
   */
  globalThis.__oga?.juegoParaTrazas?.()?.hud?.repartirAhora?.();
  const seVe = (el) => {
    if (!el || el.closest("[hidden]")) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    const r = el.getBoundingClientRect();
    if (r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) return false;
    return r.width > 2 && r.height > 2;
  };
  const pisa = (a, b) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const nombre = (el) =>
    el.dataset?.hud ??
    el.dataset?.telGrande ??
    el.dataset?.explica ??
    el.dataset?.touch ??
    (String(el.className?.baseVal ?? el.className).slice(0, 24) || el.tagName.toLowerCase());
  const SE_LEE = [
    ["el aviso", aviso, conAviso],
    ["la lámpara", torre, conTorre],
    ["la tarjeta de la orden", senal, true],
    ["el subtítulo", hint, true],
    ["el tutor", document.querySelector('[data-hud="tutor"]'), true],
    ["la radio", radio, true],
    ["el cronómetro", crono, !hud.classList.contains("hud--pequenos")],
  ];
  const leidos = SE_LEE.filter(([, el, encendido]) => encendido && seVe(el));
  // Lo que no se ve —transparente o escondido por quien lo contiene— no es un
  // mando que se tape.
  const tocables = [...document.querySelectorAll(SE_TOCA)].filter(
    (el) =>
      seVe(el) &&
      el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
      !leidos.some(([, l]) => l.contains(el) || el.contains(l)),
  );
  /*
   * Lo que se ve de cada cosa que se toca: recortada por los `<svg>` que la
   * contienen. La caja de un grupo de SVG es la de todo su dibujo, también lo
   * recortado, y la cinta de velocidad lleva escritas todas las velocidades:
   * su caja sube por encima del cuadro.
   */
  const queSeVe = (t) => {
    const c = t.getBoundingClientRect();
    let [l, a, d, b] = [c.left, c.top, c.right, c.bottom];
    for (let s = t.parentElement?.closest("svg"); s; s = s.parentElement?.closest("svg")) {
      const x = s.getBoundingClientRect();
      [l, a, d, b] = [Math.max(l, x.left), Math.max(a, x.top), Math.min(d, x.right), Math.min(b, x.bottom)];
    }
    return { left: l, top: a, right: d, bottom: b };
  };
  const malos = [];
  for (const [que, el] of leidos) {
    const r = el.getBoundingClientRect();
    const sobre = [...new Set(tocables.filter((t) => pisa(r, queSeVe(t))).map(nombre))];
    if (sobre.length) malos.push(`${que} sobre ${sobre.join(", ")}`);
  }
  for (let i = 0; i < leidos.length; i++)
    for (let j = i + 1; j < leidos.length; j++)
      if (pisa(leidos[i][1].getBoundingClientRect(), leidos[j][1].getBoundingClientRect()))
        malos.push(`${leidos[i][0]} y ${leidos[j][0]}`);
  const perdidos = [];
  if (conAviso && !seVe(aviso)) perdidos.push("el aviso no se ve");
  /*
   * Con la pantalla en grande, el subtítulo más largo puede esperar: encima de
   * la pantalla queda una fila (`--fila-del-subtitulo`), la de la barra la
   * lleva la tarjeta de la orden y a los lados hay mandos. Espera entero y
   * sale al quitar la pantalla grande.
   */
  if (!sinLetras && estado === "el subtítulo solo" && vista !== "grande" && !seVe(hint))
    perdidos.push("el subtítulo espera");
  /*
   * **Y la lámpara no espera**: es seguridad. Ni con el subtítulo ni con el
   * aviso —va detrás de él y delante de todo lo demás—, ni con la pantalla en
   * grande, que le cede lo que ella mide (ADR 0030, enmienda H28g).
   */
  if (conTorre && !seVe(torre)) perdidos.push("la lámpara espera");
  /*
   * **Y la radio, con el subtítulo solo, se ve**: vive en la barra, y antes
   * de arrancar su sitio caía sobre la vuelta al avión y el parte y esperaba
   * —y esperando se iba sin que nadie la viera—. Ahora se lleva entera a
   * donde quepa (H28g).
   */
  if (!sinLetras && estado === "el subtítulo solo" && radio && !seVe(radio))
    perdidos.push("la radio espera");
  /*
   * Con `dejarPuesto`, sin quitar, para sacar la foto de cómo quedó; la
   * medida siguiente vuelve a ponerlo y lo deja como estaba antes de la foto.
   */
  if (dejarPuesto) return { malos, perdidos };
  // Y todo como estaba, para la vista siguiente.
  hud.classList.remove("hud--avisando");
  aviso.classList.remove("aviso-hud--visible");
  torre.hidden = true;
  torre.classList.remove("torre--roja");
  if (fila && antes.fila) [fila.hidden, fila.innerHTML] = antes.fila;
  hint.textContent = "";
  if (senalTexto) senalTexto.textContent = antes.orden;
  if (senal) senal.hidden = antes.senal;
  if (radio && antes.radio) [radio.hidden, radio.innerHTML] = antes.radio;
  if (crono && antes.crono !== null) crono.hidden = antes.crono;
  return { malos, perdidos };
}

async function medirAvisoYLampara() {
  const AVISO = "Se rompió algo. Volvemos al helipuerto…";
  const SUBTITULO =
    "Nos queda justo, así que avisamos a la torre: combustible mínimo. No es una emergencia: es avisarle que no podemos esperar.";
  const ORDEN = "JAZ 9021, mantenga fuera de pista 12, número tres para la salida";
  const pisa = (a, b) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const visible = (el) => {
    if (!el || el.closest("[hidden]")) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    const r = el.getBoundingClientRect();
    return r.width > 2 && r.height > 2;
  };
  const nombre = (el) =>
    el.dataset?.hud ?? String(el.className?.baseVal ?? el.className).slice(0, 24);
  const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
  const lineas = (el) => {
    const rango = document.createRange();
    rango.selectNodeContents(el);
    return new Set([...rango.getClientRects()].map((c) => Math.round(c.top))).size;
  };
  // Quién está pintado delante, en tres puntos de su línea del medio.
  const alFrente = (el) => {
    const c = el.getBoundingClientRect();
    const antes = el.style.pointerEvents;
    el.style.pointerEvents = "auto";
    const quien = [0.2, 0.5, 0.8]
      .map((fx) =>
        document.elementFromPoint(
          Math.min(innerWidth - 1, c.left + c.width * fx),
          Math.min(innerHeight - 1, c.top + c.height / 2),
        ),
      )
      .filter((p) => p && !el.contains(p))
      .map(nombre);
    el.style.pointerEvents = antes;
    return [...new Set(quien)];
  };
  const hud = document.querySelector(".hud");
  const aviso = document.querySelector('[data-hud="warning"]');
  const avisoTexto = document.querySelector('[data-hud="warning-text"]');
  const flecha = document.querySelector('[data-hud="warning-arrow"]');
  const torre = document.querySelector('[data-hud="torre"]');
  const orden = document.querySelector('[data-hud="torre-texto"]');
  const hint = document.querySelector('[data-hud="hint"]');
  if (!hud || !aviso || !avisoTexto || !flecha || !torre || !orden || !hint) return null;
  // El peldaño de los pequeños no lleva subtítulos ni letras: ver `.hud--sin-letras`.
  const sinLetras = hud.classList.contains("hud--sin-letras");
  const poner = () => {
    if (!sinLetras && hint.textContent !== SUBTITULO) hint.textContent = SUBTITULO;
  };
  poner();
  await raf();
  poner();
  await raf();
  poner();
  const fila = torre.querySelector('[data-hud="torre-fila"]');
  const avion = torre.querySelector(".torre__quien svg");
  const filaAntes = fila ? [fila.hidden, fila.innerHTML] : null;
  const ordenAntes = orden.textContent;
  /*
   * Los tres encendidos, y vueltos a encender durante dos fotogramas, que el
   * juego apaga el aviso y la lámpara en cada uno: en el teléfono el aviso se
   * aparta de la lámpara con lo que el HUD mide de ella (`--torre-alto`), y
   * medido en el acto se medía con la lámpara de antes (H28e).
   */
  const encenderLosTres = () => {
    hud.classList.add("hud--avisando");
    aviso.classList.add("aviso-hud--visible");
    if (flecha.textContent !== "↺") flecha.textContent = "↺";
    const dice = sinLetras ? "" : AVISO;
    if (avisoTexto.textContent !== dice) avisoTexto.textContent = dice;
    torre.hidden = false;
    torre.classList.add("torre--roja");
    if (fila && avion && fila.innerHTML !== avion.outerHTML + avion.outerHTML) {
      fila.hidden = false;
      fila.innerHTML = avion.outerHTML + avion.outerHTML;
    }
    const orden2 = sinLetras ? "" : ORDEN;
    if (orden.textContent !== orden2) orden.textContent = orden2;
  };
  for (let i = 0; i < 3; i++) {
    poner();
    encenderLosTres();
    await raf();
  }
  poner();
  encenderLosTres();
  // Con el reparto de este estado, no el de un fotograma a medias (H28f).
  const repartir = () => globalThis.__oga?.juegoParaTrazas?.()?.hud?.repartirAhora?.();
  repartir();
  const cabina = hud.classList.contains("hud--cabina");
  const redondos = [
    ...document.querySelectorAll(
      ".hud__arriba button, .hud__vistas button, .antes button, [data-hud='menu']",
    ),
  ].filter(visible);
  /*
   * El instrumento que explica el aviso: la velocidad de la pérdida y la
   * altura del suelo están en el cuadro, en las losas del teléfono y en la
   * pantalla de vuelo puesta en grande. En cabina el cuadro es el del avión,
   * debajo de la visera, y el del HUD no se dibuja.
   */
  const instrumento = cabina
    ? []
    : [
        document.querySelector('[data-hud="cuadro-tel"]'),
        document.querySelector('[data-hud="tablero"]'),
        // Y la fila de las glosas del FMA, que es del cuadro aunque no del dibujo (H212).
        document.querySelector('[data-hud="fma-glosas"]'),
      ].filter(visible);
  const rincon = [
    document.querySelector('[data-hud="senal"]'),
    document.querySelector('[data-hud="pictos"]'),
  ].filter(visible);
  const a = aviso.getBoundingClientRect();
  const t = torre.getBoundingClientRect();
  const h = hint.getBoundingClientRect();
  const conSub = !sinLetras && visible(hint);
  const pisados = (r, contra) =>
    contra.filter((o) => pisa(r, o.getBoundingClientRect())).map(nombre);
  /*
   * El hueco de la lámpara, en píxeles de pantalla: lo que dejan sus dos
   * bordes, que la hoja aparta de la columna de la pausa y del rincón donde
   * toca. Con `left` y `translate` maquetaba en la mitad de eso o menos.
   */
  const escala = Number.parseFloat(getComputedStyle(hud).zoom) || 1;
  const bordes = getComputedStyle(torre);
  const hueco =
    innerWidth -
    ((Number.parseFloat(bordes.left) || 0) + (Number.parseFloat(bordes.right) || 0)) * escala;
  const bordesAviso = getComputedStyle(aviso);
  const avisoIzq = (Number.parseFloat(bordesAviso.left) || 0) * escala;
  const avisoDer = innerWidth - (Number.parseFloat(bordesAviso.right) || 0) * escala;
  const salida = {
    sinLetras,
    pantalla: innerWidth,
    aviso: {
      hueco: Math.round(avisoDer - avisoIzq),
      centroHueco: Math.round((avisoIzq + avisoDer) / 2),
      ancho: Math.round(a.width),
      centro: Math.round(a.left + a.width / 2),
      lineas: sinLetras ? 1 : lineas(avisoTexto),
      redondos: pisados(a, redondos),
      instrumento: pisados(a, instrumento),
      subtitulo: conSub && pisa(a, h),
      torre: pisa(a, t),
      delante: alFrente(aviso),
      dentro: a.left >= 0 && a.top >= 0 && a.right <= innerWidth && a.bottom <= innerHeight,
    },
    torre: {
      ancho: Math.round(t.width),
      hueco: Math.round(hueco),
      lineas: sinLetras ? 1 : lineas(orden),
      // Recogida a su dibujo no lleva la orden escrita: ver «la lámpara no
      // espera» en `ui/reparto.ts` (H28g).
      recogida: torre.classList.contains("lee-recogida"),
      redondos: pisados(t, redondos),
      rincon: pisados(t, rincon),
      subtitulo: conSub && pisa(t, h),
      delante: alFrente(torre),
      dentro: t.left >= 0 && t.top >= 0 && t.right <= innerWidth && t.bottom <= innerHeight,
    },
    subtitulo: conSub ? `${Math.round(h.top)}–${Math.round(h.bottom)}` : "sin subtítulo",
  };
  /*
   * **Y lo que se toca, en las cuatro pasadas.** Los que se leen pasaban por
   * delante del borde de la columna de mandos —el aviso de cabina sobre la
   * tarjeta del gas, el subtítulo y la lámpara del teléfono sobre el tren, los
   * aerofrenos y el destino— porque dejaban pasar el toque. Un mando tapado,
   * aunque sea a medias, es un mando que no se encuentra. Los mandos son la
   * columna de la derecha entera —el gas, el destino, el tren, el freno y sus
   * botones—, las palancas de pulgar y el volumen.
   */
  const tocables = () =>
    [
      ...document.querySelectorAll(
        ".hud__derecha > *, #tactil .pad, [data-hud='volumen-caja']",
      ),
    ].filter((el) => visible(el) && getComputedStyle(el).visibility !== "hidden");
  const leidos = (piezas) =>
    piezas
      .filter(([, el]) => visible(el) && getComputedStyle(el).visibility !== "hidden")
      .map(([que, el]) => [que, el.getBoundingClientRect()]);
  const sobreMandos = (pasada, piezas) => {
    const mandosAhora = tocables();
    const malos = [];
    for (const [que, r] of leidos(piezas))
      for (const m of mandosAhora)
        if (pisa(r, m.getBoundingClientRect())) malos.push(`${pasada}: ${que} sobre ${nombre(m)}`);
    return malos;
  };
  const entreSi = (pasada, piezas) => {
    const cajas = leidos(piezas);
    const malos = [];
    for (let i = 0; i < cajas.length; i++)
      for (let j = i + 1; j < cajas.length; j++)
        if (pisa(cajas[i][1], cajas[j][1])) malos.push(`${pasada}: ${cajas[i][0]} y ${cajas[j][0]}`);
    return malos;
  };
  const senalEl = document.querySelector('[data-hud="senal"]');
  salida.mandos = sobreMandos("los tres", [
    ["el aviso", aviso],
    ["la lámpara", torre],
    ["el subtítulo", hint],
  ]);
  salida.entreSi = [];
  // Y con una frase que no cabe en una línea, que pase de media pantalla.
  if (!sinLetras) {
    avisoTexto.textContent = `${AVISO} ${AVISO} ${AVISO}`;
    const b = aviso.getBoundingClientRect();
    salida.aviso.anchoLargo = Math.round(b.width);
    salida.aviso.centroLargo = Math.round(b.left + b.width / 2);
  }
  hud.classList.remove("hud--avisando");
  aviso.classList.remove("aviso-hud--visible");
  avisoTexto.textContent = "";
  flecha.textContent = "";
  /*
   * **Y el aviso con el subtítulo, sin la lámpara**, que es como coinciden en
   * una final: la máquina canta y la instructora explica justo detrás. Ahí el
   * subtítulo no espera, y se tiene que leer sin pisar el aviso ni un mando.
   */
  hud.classList.add("hud--avisando");
  aviso.classList.add("aviso-hud--visible");
  flecha.textContent = "↺";
  avisoTexto.textContent = sinLetras ? "" : AVISO;
  torre.hidden = true;
  for (let i = 0; i < 2; i++) {
    poner();
    await raf();
  }
  poner();
  hud.classList.add("hud--avisando");
  aviso.classList.add("aviso-hud--visible");
  torre.hidden = true;
  repartir();
  const conElSub = [
    ["el aviso", aviso],
    ["el subtítulo", hint],
  ];
  salida.mandos.push(...sobreMandos("el aviso y el subtítulo", conElSub));
  salida.entreSi.push(...entreSi("el aviso y el subtítulo", conElSub));
  hud.classList.remove("hud--avisando");
  aviso.classList.remove("aviso-hud--visible");
  avisoTexto.textContent = "";
  flecha.textContent = "";
  /*
   * **Y sin el aviso, que es como se quedan en el punto de espera**: la
   * lámpara roja, la tarjeta de la orden y la instructora hablando. En cabina
   * se montaban los tres y pasaban por encima de la tarjeta del gas y del
   * freno. Aquí lo de debajo de la lámpara se coloca con lo que el HUD mide de
   * ella (`--torre-alto`), así que se le dejan dos fotogramas, volviendo a
   * poner el subtítulo y la lámpara, que el juego borra y apaga. Los mandos
   * son la columna de la derecha entera: el gas, el destino, el freno y sus
   * botones.
   */
  const dosAviones = avion ? avion.outerHTML + avion.outerHTML : "";
  const ponerTorre = () => {
    torre.hidden = false;
    torre.classList.remove("torre--verde");
    torre.classList.add("torre--roja");
    if (fila && avion && fila.innerHTML !== dosAviones) {
      fila.hidden = false;
      fila.innerHTML = dosAviones;
    }
    const dice = sinLetras ? "" : ORDEN;
    if (orden.textContent !== dice) orden.textContent = dice;
  };
  for (let i = 0; i < 3; i++) {
    poner();
    ponerTorre();
    await raf();
  }
  poner();
  ponerTorre();
  repartir();
  const mandos = [...document.querySelectorAll(".hud__derecha > *")].filter(visible);
  const senal = document.querySelector('[data-hud="senal"]');
  const t2 = torre.getBoundingClientRect();
  const h2 = hint.getBoundingClientRect();
  const s2 = visible(senal) ? senal.getBoundingClientRect() : null;
  const conSub2 = !sinLetras && visible(hint);
  salida.sinAviso = {
    torre: [
      ...pisados(t2, [...redondos, ...rincon, ...mandos]),
      ...(conSub2 && pisa(t2, h2) ? ["el subtítulo"] : []),
    ],
    subtitulo: conSub2 ? pisados(h2, [...redondos, ...rincon, ...mandos]) : [],
    senal: s2 ? pisados(s2, mandos) : [],
    delante: [...alFrente(torre), ...(conSub2 ? alFrente(hint) : [])],
    subtituloEn: conSub2 ? `${Math.round(h2.top)}–${Math.round(h2.bottom)}` : "sin subtítulo",
  };
  const sinElAviso = [
    ["la lámpara", torre],
    ["el subtítulo", hint],
    ["la tarjeta de la orden", senalEl],
  ];
  salida.mandos.push(...sobreMandos("la lámpara y el subtítulo", sinElAviso));
  salida.entreSi.push(...entreSi("la lámpara y el subtítulo", sinElAviso));
  /*
   * **Y el subtítulo solo, con la tarjeta de la orden**, que es lo de casi
   * siempre: la instructora hablando y la orden puesta.
   */
  torre.classList.remove("torre--roja");
  if (fila && filaAntes) [fila.hidden, fila.innerHTML] = filaAntes;
  orden.textContent = ordenAntes;
  torre.hidden = true;
  for (let i = 0; i < 3; i++) {
    poner();
    torre.hidden = true;
    await raf();
  }
  poner();
  torre.hidden = true;
  repartir();
  const elSubSolo = [
    ["el subtítulo", hint],
    ["la tarjeta de la orden", senalEl],
  ];
  salida.mandos.push(...sobreMandos("el subtítulo solo", elSubSolo));
  salida.entreSi.push(...entreSi("el subtítulo solo", elSubSolo));
  hint.textContent = "";
  return salida;
}

/*
 * **Y de pie con ratón**, una ventana de 600 × 900: no es de las pantallas de
 * arriba —ahí faltan cosas que no se pidieron para ella—, pero en cabina la
 * tarjeta de la orden y la columna de mandos se cruzaban aun sin lámpara
 * (ADR 0030, H28e). Solo lo que se lee contra lo que se toca, con el reactor
 * de Tenerife Norte.
 */
{
  const page = await navegador.newPage({ viewport: { width: 600, height: 900 } });
  await page.goto(
    `${BASE}/?escenario=tenerife-norte&hora=16&leccion=despegue&tramo=taguato&avion=jaz-90&meteo=`,
  );
  const arranco = await page
    .waitForFunction(() => globalThis.__oga?.estado?.(), null, { timeout: 60000 })
    .then(() => true)
    .catch(() => false);
  if (!arranco)
    comprobar("taguato 600×900 de pie: el juego arrancó", false, "no arrancó en 60 s", "");
  else {
    await page.waitForTimeout(1200);
    await mirarLoQueSeLee(page, "taguato 600×900 de pie");
  }
  await page.close();
}

/*
 * **Y desde el asiento de la avioneta, en el teléfono apaisado** (H31a): lo
 * que el HUD dibuja encima no va donde están los instrumentos. Con la orden
 * más larga, el subtítulo y la radio encendidos, ni la tarjeta de la orden
 * ni nada de lo que se lee pisa la brújula del parabrisas —la tarjeta iba en
 * la fila de arriba hasta el centro, encima de ella—, y el cuadro plano no
 * sale, ni su asa, que caía encima del direccional del panel. En Taguató,
 * que es donde la tarjeta lleva frase; la avioneta de Guyrami de arriba solo
 * lleva el dibujo.
 */
{
  const donde = "cabina de la avioneta 915×412 con el dedo";
  const page = await navegador.newPage({
    viewport: { width: 915, height: 412 },
    hasTouch: true,
    isMobile: true,
  });
  try {
    await page.goto(
      `${BASE}/?escenario=tenerife-norte&hora=16&leccion=despegue&tramo=taguato&avion=jaz-20&meteo=`,
    );
    const arranco = await page
      .waitForFunction(() => globalThis.__oga?.estado?.(), null, { timeout: 60000 })
      .then(() => true)
      .catch(() => false);
    if (!arranco) comprobar(`${donde}: el juego arrancó`, false, "no arrancó en 60 s", "");
    else {
      await page.evaluate(() => globalThis.__oga?.ponerVista?.("cockpit"));
      // La brújula sale con el modelo de Blender, que llega después del juego.
      const conBrujula = await page
        .waitForFunction(
          () => !!globalThis.__oga?.juegoParaTrazas?.()?.hud?.cajaDeLaBrujula,
          null,
          { timeout: 30000 },
        )
        .then(() => true)
        .catch(() => false);
      await page.waitForTimeout(600);
      const m = await page.evaluate(medirLoDelAsiento, LA_ORDEN_MAS_LARGA);
      comprobar(
        `${donde}: el cuadro plano no sale, ni su asa`,
        !m.cuadro,
        m.cuadro ?? "no sale",
        "desde el asiento el cuadro es el del avión, y el asa recogida caía encima del direccional",
      );
      comprobar(
        `${donde}: con lo más largo que llevan, nada de lo que se lee pisa la brújula del parabrisas`,
        conBrujula && m.leidos > 0 && m.encima.length === 0,
        !conBrujula
          ? "no se midió la brújula"
          : m.encima.join(" · ") ||
              `libre, con ${m.leidos} cosas que se leen a la vez (la orden: ${m.orden})`,
        "la brújula se lee desde el asiento, y lo que se dibuja encima no va donde están los instrumentos",
      );
    }
  } finally {
    await page.close();
  }
}

/** Corre en la página: lo que se lee desde el asiento contra la brújula, y el cuadro. */
async function medirLoDelAsiento(ORDEN_LARGA) {
  const SUB =
    "Nos queda justo, así que avisamos a la torre: combustible mínimo. No es una emergencia: es avisarle que no podemos esperar.";
  const RADIO = "Tripulación, sentados para el despegue";
  const juego = globalThis.__oga?.juegoParaTrazas?.();
  const hint = document.querySelector('[data-hud="hint"]');
  const senal = document.querySelector('[data-hud="senal"]');
  const senalTexto = document.querySelector('[data-hud="senal-texto"]');
  const radio = document.querySelector('[data-hud="radio"]');
  const poner = () => {
    if (hint && hint.textContent !== SUB) hint.textContent = SUB;
    if (senal) senal.hidden = false;
    if (senalTexto && senalTexto.textContent !== ORDEN_LARGA) {
      senalTexto.textContent = ORDEN_LARGA;
      senalTexto.hidden = false;
    }
    if (radio) {
      radio.hidden = false;
      if (radio.textContent !== RADIO) radio.textContent = RADIO;
    }
  };
  for (let i = 0; i < 5; i++) {
    poner();
    await new Promise((r) => requestAnimationFrame(() => r()));
  }
  poner();
  const hecho = juego?.hud?.repartirAhora?.() ?? {};
  const seVe = (el) => {
    if (!el || el.closest("[hidden]")) return false;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 2 && r.height > 2 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
  };
  const b = juego?.hud?.cajaDeLaBrujula ?? null;
  const encima = [];
  let leidos = 0;
  for (const [que, el] of [
    ["la tarjeta de la orden", senal],
    ["el subtítulo", hint],
    ["la radio", radio],
    ["el tutor", document.querySelector('[data-hud="tutor"]')],
    ["la lámpara", document.querySelector('[data-hud="torre"]')],
    ["el cronómetro", document.querySelector('[data-hud="cronometro"]')],
  ]) {
    if (!seVe(el)) continue;
    leidos++;
    const r = el.getBoundingClientRect();
    if (
      b &&
      Math.min(r.right, b.der) - Math.max(r.left, b.izq) > 1 &&
      Math.min(r.bottom, b.aba) - Math.max(r.top, b.arr) > 1
    )
      encima.push(`${que} sobre la brújula (${Math.round(r.left)}–${Math.round(r.right)} con ella en ${Math.round(b.izq)}–${Math.round(b.der)})`);
  }
  const tirador = document.querySelector('[data-hud="cuadro-tirador"]');
  const losas = document.querySelector(".tel");
  const cuadro = seVe(tirador) ? "sale el asa" : seVe(losas) ? "salen las losas" : null;
  // Y todo como estaba.
  if (hint) hint.textContent = "";
  if (radio) radio.hidden = true;
  return { encima, leidos, cuadro, orden: hecho.senal ?? "?" };
}

/** La orden de cuando se va el GPS, la de las capturas de H26v, sacada del castellano del juego. */
const LA_ORDEN_DEL_GPS =
  /"ejercicio\.gps\.seFue":\s*\n?\s*"((?:[^"\\]|\\.)*)"/.exec(readFileSync("src/i18n/es-PY.ts", "utf8"))?.[1] ??
  "Se fue el GPS";

/*
 * **Y con el plano abierto, la tarjeta del rincón no queda debajo** (H31c).
 * Desde el asiento, en el portátil, el plano va en la columna de la izquierda
 * y el rincón también: el panel tapaba media tarjeta de la orden, la frase y
 * el dibujo, y el reparto no lo veía porque solo contaba los botones del
 * panel. Ahora la concha de un instrumento abierto cuenta como lo que se toca,
 * y la tarjeta y el cronómetro se corren en su fila hasta su lado, se recogen
 * a su dibujo o, si ni eso cabe, esperan a que se cierre.
 *
 * Se mira de dos maneras. Con lo más largo que lleva cada cosa —la orden más
 * larga, el cronómetro, el subtítulo y la radio—, desde el asiento y de fuera,
 * en el portátil, la tablet y el teléfono con el dedo y la ventana de pie: que
 * nada de lo que se lee quede encima o debajo de la concha, y que en las tres
 * apaisadas el dibujo de la orden se vea, que esperar es para cuando no cabe.
 * Y con la tarjeta que pone el juego y sin forzar el reparto: la concha entra
 * con un fundido desde transparente, y el reparto que corre al abrirla aún no
 * la ve; el que la cuenta es el del final del fundido.
 */
for (const [ancho, alto, dedo] of [
  [1280, 800],
  [1024, 600, "dedo"],
  [915, 412, "dedo"],
  [600, 900],
]) {
  const donde = `${ancho}×${alto}${dedo ? " con el dedo" : ""}, con el plano abierto`;
  const page = await navegador.newPage({
    viewport: { width: ancho, height: alto },
    hasTouch: !!dedo,
    isMobile: !!dedo,
  });
  try {
    await page.goto(
      `${BASE}/?escenario=tenerife-norte&hora=16&leccion=despegue&tramo=taguato&avion=jaz-20&meteo=`,
    );
    const arranco = await page
      .waitForFunction(() => globalThis.__oga?.estado?.(), null, { timeout: 60000 })
      .then(() => true)
      .catch(() => false);
    if (!arranco) {
      comprobar(`${donde}: el juego arrancó`, false, "no arrancó en 60 s", "");
      continue;
    }
    for (const vista of ["cockpit", "chase"]) {
      const aqui = `${donde} ${vista === "cockpit" ? "desde el asiento" : "de fuera"}`;
      await page.evaluate((v) => globalThis.__oga?.ponerVista?.(v), vista);
      if (vista === "cockpit")
        await page
          .waitForFunction(() => !!globalThis.__oga?.juegoParaTrazas?.()?.hud?.cajaDeLaBrujula, null, {
            timeout: 30000,
          })
          .catch(() => {});
      await page.waitForTimeout(600);
      const apaisada = ancho > alto;
      const solo = await page.evaluate(medirElPlanoAbierto, [null, LA_ORDEN_DEL_GPS]);
      comprobar(
        `${aqui}: al abrir el plano, la tarjeta del GPS que pone el juego se aparta sin forzar el reparto` +
          (apaisada ? ", y su dibujo se ve" : ""),
        solo.plano && solo.salio && solo.encima.length === 0 && (!apaisada || solo.seVeLaOrden),
        !solo.plano
          ? "no se abrió el plano"
          : !solo.salio
            ? "no salió la tarjeta"
            : [...solo.encima, ...(apaisada && !solo.seVeLaOrden ? ["la tarjeta espera"] : [])].join(" · ") ||
              `libre (la orden: ${solo.orden})`,
        "la concha entra transparente, y el reparto que la cuenta es el del final del fundido",
      );
      await page.waitForTimeout(300);
      const m = await page.evaluate(medirElPlanoAbierto, [LA_ORDEN_MAS_LARGA, ""]);
      comprobar(
        `${aqui}: con lo más largo que llevan, nada de lo que se lee queda debajo del plano` +
          (apaisada ? ", y el dibujo de la orden se ve" : ""),
        m.plano && m.encima.length === 0 && (!apaisada || m.seVeLaOrden),
        !m.plano
          ? "no se abrió el plano"
          : [...m.encima, ...(apaisada && !m.seVeLaOrden ? ["la tarjeta de la orden espera"] : [])].join(" · ") ||
              `libre, con ${m.leidos} cosas que se leen (la orden: ${m.orden}; el cronómetro: ${m.crono})`,
        "el plano es lo que quien juega ha abierto para mirarlo, y la tarjeta es lo que le dice la instructora: ninguno tapa al otro",
      );
      if (process.env.OGA_FOTOS)
        await page.screenshot({
          path: `${process.env.OGA_FOTOS}/plano-abierto-${ancho}x${alto}${dedo ? "-dedo" : ""}-${vista === "cockpit" ? "asiento" : "fuera"}.png`,
        });
      await page.evaluate(() => {
        const mapa = globalThis.__oga?.juegoParaTrazas?.()?.hud?.mapa;
        if (mapa?.visible) mapa.alternar();
      });
      await page.waitForTimeout(300);
    }
  } finally {
    await page.close();
  }
}

/**
 * Corre en la página: abre el plano y mide lo que se lee contra su concha.
 * Con la orden del juego, la pone él —la del GPS que se va, la de las
 * capturas— y no se fuerza el reparto; con la larga, lo más largo de cada
 * cosa puesto en cada fotograma —el juego lo vuelve a poner a su manera en
 * cada uno— y el reparto forzado al final, como `medirLoQueSeLee`. Deja el
 * plano abierto, para la foto.
 */
async function medirElPlanoAbierto([ORDEN_LARGA, ORDEN_DEL_JUEGO]) {
  const SUB =
    "Nos queda justo, así que avisamos a la torre: combustible mínimo. No es una emergencia: es avisarle que no podemos esperar.";
  const RADIO = "Tripulación, sentados para el despegue";
  const juego = globalThis.__oga?.juegoParaTrazas?.();
  const hud = document.querySelector(".hud");
  const hint = document.querySelector('[data-hud="hint"]');
  const senal = document.querySelector('[data-hud="senal"]');
  const senalTexto = document.querySelector('[data-hud="senal-texto"]');
  const radio = document.querySelector('[data-hud="radio"]');
  const crono = document.querySelector('[data-hud="cronometro"]');
  const conCrono = !!crono && !hud?.classList.contains("hud--pequenos");
  const poner = () => {
    if (!ORDEN_LARGA) return;
    if (hint && hint.textContent !== SUB) hint.textContent = SUB;
    if (senal) senal.hidden = false;
    if (senalTexto && senalTexto.textContent !== ORDEN_LARGA) {
      senalTexto.textContent = ORDEN_LARGA;
      senalTexto.hidden = false;
    }
    if (radio) {
      radio.hidden = false;
      if (radio.textContent !== RADIO) radio.textContent = RADIO;
    }
    if (conCrono) {
      crono.hidden = false;
      const r = crono.querySelector('[data-hud="cronometro-rumbo"]');
      const t = crono.querySelector('[data-hud="cronometro-reloj"]');
      const d = crono.querySelector('[data-hud="cronometro-destino"]');
      if (r && r.textContent !== "128°") r.textContent = "128°";
      if (t && t.textContent !== "20:58") t.textContent = "20:58";
      if (d && d.textContent !== "Filadelfia") d.textContent = "Filadelfia";
    }
  };
  const mapa = juego?.hud?.mapa;
  if (!mapa) return { plano: false, encima: [], leidos: 0 };
  // La del GPS, como la pone el juego: hasta que cambie, y por delante de lo que hubiera.
  if (ORDEN_DEL_JUEGO) {
    juego.hud.senal.mostrar("gps-apagado", ORDEN_DEL_JUEGO, null, { segundos: Infinity, prioridad: 99 });
    for (let i = 0; i < 10; i++) await new Promise((r) => requestAnimationFrame(() => r()));
  }
  if (!mapa.visible) mapa.alternar();
  // Más que el fundido de la concha (160 ms), con lo largo puesto en cada fotograma.
  for (let i = 0; i < 40; i++) {
    poner();
    await new Promise((r) => requestAnimationFrame(() => r()));
  }
  poner();
  const hecho = ORDEN_LARGA ? (juego?.hud?.repartirAhora?.() ?? {}) : {};
  const seVe = (el) => {
    if (!el || el.closest("[hidden]")) return false;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 2 && r.height > 2 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
  };
  const concha = document.querySelector('[data-hud="mapa"] .concha');
  if (!seVe(concha)) return { plano: false, encima: [], leidos: 0 };
  const p = concha.getBoundingClientRect();
  const encima = [];
  let leidos = 0;
  for (const [que, el] of [
    ["la tarjeta de la orden", senal],
    ["el cronómetro", crono],
    ["el subtítulo", hint],
    ["la radio", radio],
    ["el tutor", document.querySelector('[data-hud="tutor"]')],
    ["la lámpara", document.querySelector('[data-hud="torre"]')],
  ]) {
    if (!seVe(el)) continue;
    leidos++;
    const r = el.getBoundingClientRect();
    if (
      Math.min(r.right, p.right) - Math.max(r.left, p.left) > 1 &&
      Math.min(r.bottom, p.bottom) - Math.max(r.top, p.top) > 1
    )
      encima.push(
        `${que} y el plano (${Math.round(r.left)}–${Math.round(r.right)} × ${Math.round(r.top)}–${Math.round(r.bottom)}, ` +
          `el plano en ${Math.round(p.left)}–${Math.round(p.right)} × ${Math.round(p.top)}–${Math.round(p.bottom)})`,
      );
  }
  const orden = senal?.classList.contains("lee-espera")
    ? "espera"
    : senal?.classList.contains("lee-recogida")
      ? "recogida"
      : (hecho.senal ?? (seVe(senal) ? "se ve" : "no hay"));
  // Y lo puesto a mano, como estaba; el plano se queda abierto para la foto.
  if (ORDEN_LARGA) {
    if (hint) hint.textContent = "";
    if (radio) radio.hidden = true;
  }
  const salio = !!senal && !senal.hidden;
  const seVeLaOrden = seVe(senal);
  if (ORDEN_DEL_JUEGO) juego.hud.senal.limpiar();
  return {
    plano: true,
    encima,
    leidos,
    salio,
    seVeLaOrden,
    orden: hecho.senal ?? orden,
    crono: hecho.cronometro ?? (seVe(crono) ? "se ve" : "no se ve"),
  };
}

/*
 * **Y los instrumentos del panel, libres de la barra del timón desde el
 * asiento** (H31b). Con el dedo la barra va abajo en el centro, que es donde
 * el panel lleva los mandos que se pulsan —la baliza, el motor, los flaps, el
 * freno, el tren— y el pie de los relojes del medio: en el teléfono los
 * tapaba enteros en los ocho aviones, y el toque se lo llevaba la barra; en
 * la tablet, el pie del direccional y del variómetro. Se mira la caja de cada
 * instrumento en la pantalla contra la de la barra, y en el teléfono **se
 * pulsa cada mando con un toque de verdad**, que es lo que tiene que pasar:
 * en la avioneta, en uno de cristal y en el reactor, y en la tablet, el de
 * motor radial, que es donde la fila de arriba baja más el panel (H26q).
 */
for (const [avion, ancho, alto, conToque] of [
  ["jaz-20", 915, 412, true],
  ["jaz-60", 915, 412, true],
  ["jaz-90", 915, 412, true],
  ["jaz-25", 1280, 800, false],
]) {
  const donde = `cabina del ${avion} ${ancho}×${alto} con el dedo`;
  const page = await navegador.newPage({
    viewport: { width: ancho, height: alto },
    hasTouch: true,
    isMobile: true,
  });
  try {
    await page.goto(`${BASE}/?escenario=tenerife-norte&hora=12&tramo=taguato&avion=${avion}&meteo=&viento=000/00`);
    // Los instrumentos son los del modelo de Blender, que llega después del juego.
    const arranco = await page
      .waitForFunction(() => globalThis.__oga?.estado?.() && globalThis.__oga?.aeronave?.().deVerdad, null, {
        timeout: 90000,
      })
      .then(() => true)
      .catch(() => false);
    if (!arranco) {
      comprobar(`${donde}: el juego arrancó con su modelo`, false, "no arrancó en 90 s", "");
      continue;
    }
    await page.evaluate(() => globalThis.__oga.ponerVista("cockpit"));
    // El encuadre se repasa cada medio segundo y el ángulo llega suave.
    await page.waitForTimeout(3500);
    const m = await page.evaluate(medirElPanelContraLaBarra);
    comprobar(
      `${donde}: desde el asiento, la barra del timón no tapa ningún instrumento`,
      !!m.barra && m.piezas > 0 && m.tapados.length === 0,
      !m.barra
        ? "no salió la barra"
        : m.tapados.join(" · ") || `${m.piezas} instrumentos libres por encima de ${m.barra}`,
      "lo que se pulsa en la cabina y lo que se lee en ella tienen que verse y tocarse; la barra se llevaba el toque",
    );
    if (conToque) {
      const toques = [];
      for (const [cual, x, y] of m.mandos) {
        const n = await page.evaluate(() => globalThis.__pulsados.length);
        await page.touchscreen.tap(x, y);
        await page.waitForTimeout(300);
        const hizo = await page.evaluate((n) => globalThis.__pulsados.slice(n), n);
        toques.push({ cual, ok: hizo.length === 1 && hizo[0] === cual, hizo: hizo.join(",") || "nada" });
      }
      comprobar(
        `${donde}: los mandos del panel se pulsan con un toque desde el asiento`,
        toques.length > 0 && toques.every((t) => t.ok),
        toques.map((t) => (t.ok ? t.cual : `${t.cual} → ${t.hizo}`)).join(" · ") || "no hay mandos",
        "un mando que se ve y no responde enseña que los mandos son decoración",
      );
    }
  } catch (e) {
    comprobar(`${donde}: la cabina sale`, false, String(e).slice(0, 160), "");
  } finally {
    await page.close();
  }
}

/**
 * Corre en la página: la caja de cada instrumento del panel contra la de la
 * barra del timón, y dónde se pulsa cada mando. Deja apuntado en
 * `__pulsados` lo que hace cada toque.
 */
function medirElPanelContraLaBarra() {
  const o = globalThis.__oga;
  const juego = o.juegoParaTrazas();
  if (!globalThis.__pulsados) {
    globalThis.__pulsados = [];
    const pulsar = juego.pulsarMandoDeCabina.bind(juego);
    juego.pulsarMandoDeCabina = (cual) => {
      globalThis.__pulsados.push(cual);
      pulsar(cual);
    };
  }
  const el = document.querySelector('[data-touch="rudder"]');
  const r = el?.checkVisibility() ? el.getBoundingClientRect() : null;
  // Juntadas por nombre: un reloj son varias mallas.
  const cajas = new Map();
  for (const p of o.enPantalla("^(boton-|reloj-|pantalla-)").piezas) {
    if (p.detras) continue;
    const nombre = p.nombre.replace(/_\d+$/, "");
    const c = cajas.get(nombre);
    if (!c) cajas.set(nombre, { ...p, nombre });
    else {
      c.x0 = Math.min(c.x0, p.x0);
      c.x1 = Math.max(c.x1, p.x1);
      c.y0 = Math.min(c.y0, p.y0);
      c.y1 = Math.max(c.y1, p.y1);
    }
  }
  const tapados = [];
  const mandos = [];
  const hay = o.botones() ?? [];
  for (const c of cajas.values()) {
    if (r) {
      const ancho = Math.min(c.x1, r.right) - Math.max(c.x0, r.left);
      const alto = Math.min(c.y1, r.bottom) - Math.max(c.y0, r.top);
      if (ancho > 0 && alto > 0)
        tapados.push(
          `${c.nombre}, ${Math.round((100 * ancho * alto) / Math.max(1, (c.x1 - c.x0) * (c.y1 - c.y0)))} % debajo`,
        );
    }
    const cual = c.nombre.replace(/^boton-/, "");
    if (c.nombre.startsWith("boton-") && hay.includes(cual))
      mandos.push([cual, (c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2]);
  }
  return {
    barra: r ? `${Math.round(r.top)} px` : null,
    piezas: cajas.size,
    tapados,
    mandos,
  };
}

/*
 * **Y de pie con el dedo, la pantalla de vuelo que hay: la del pasaje**
 * (ADR 0030, enmienda H28g). De pie y con el dedo no se pilota —el cartel de
 * girar la pantalla tapa el vuelo, y arriba se mira que esté—, pero de pasaje
 * no se pilota y el cartel no sale: ahí se vuela de pie, con quien habla, sus
 * láminas, el subtítulo y los botones de la pausa, el cinturón y el menú. Se
 * mira lo mismo que en el vuelo, con la misma regla de lo que se toca: que
 * nada de lo que se lee lo pise ni se pisen entre sí, cada segundo del primer
 * rato del vuelo, que es cuando más se habla.
 */
for (const [ancho, alto] of [
  [400, 780],
  [565, 641],
]) {
  const donde = `pasaje ${ancho}×${alto} de pie con el dedo`;
  const page = await navegador.newPage({
    viewport: { width: ancho, height: alto },
    hasTouch: true,
    isMobile: true,
  });
  try {
    await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
    await page.goto(`${BASE}/?inicio=3&fecha=2026-12-15`);
    const arranco = await page
      .waitForFunction(() => !!globalThis.__oga?.inicio?.()?.estado, null, { timeout: 240000 })
      .then(() => true)
      .catch(() => false);
    if (!arranco) {
      comprobar(`${donde}: el pasaje arrancó`, false, "no arrancó en 240 s", "");
      continue;
    }
    await page.evaluate(() => globalThis.__ogaEmpezar?.());
    await page.waitForTimeout(1500);
    const malos = new Set();
    let leidos = 0;
    for (let s = 0; s < 25; s++) {
      const m = await page.evaluate(medirElPasajeDePie);
      leidos = Math.max(leidos, m.leidos);
      for (const x of m.malos) malos.add(x);
      await page.waitForTimeout(1000);
    }
    comprobar(
      `${donde}: sin el cartel de girar, nada de lo que se lee pisa lo que se toca ni se pisan entre sí`,
      malos.size === 0 && leidos > 0,
      [...malos].join(" · ") ||
        (leidos ? `ni un solape en 25 s, con hasta ${leidos} cosas que se leen a la vez` : "no se leyó nada: no se midió"),
      "de pasaje el teléfono de pie es tan bueno como tumbado, y un mando tapado es un mando que no se encuentra",
    );
  } finally {
    await page.close();
  }
}

/** Corre en la página: lo que se lee del pasaje de pie contra lo que se toca. */
function medirElPasajeDePie() {
  const SE_TOCA =
    'button:not(:disabled), [role="button"], a[href], input, select, textarea, ' +
    "[data-tocable], [data-touch], [data-tel-grande], [data-mcp-rueda], [data-mcp-alt], " +
    "[data-radio-mando], [data-explica]:not([data-explica-fondo])";
  const seVe = (el) => {
    if (!el || el.closest("[hidden]")) return false;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    if (r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) return false;
    return r.width > 2 && r.height > 2;
  };
  const pisa = (a, b) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const nombre = (el) =>
    el.dataset?.hud ?? (String(el.className?.baseVal ?? el.className).split(" ")[0] || el.tagName.toLowerCase());
  const SE_LEE = [
    ["quien habla", ".inicio__tarjeta"],
    ["la lámina", '[data-hud="historia"]'],
    ["el subtítulo", '[data-hud="hint"]'],
    ["el tutor", '[data-hud="tutor"]'],
    ["la tarjeta de la orden", '[data-hud="senal"]'],
    ["la radio", '[data-hud="radio"]'],
  ];
  const leidos = SE_LEE.map(([que, q]) => [que, document.querySelector(q)]).filter(
    ([, el]) => seVe(el) && (el.textContent?.trim() || el.querySelector("img, svg")),
  );
  const tocables = [...document.querySelectorAll(SE_TOCA)].filter(
    (t) => seVe(t) && !leidos.some(([, l]) => l.contains(t) || t.contains(l)),
  );
  const malos = [];
  for (const [que, el] of leidos) {
    const r = el.getBoundingClientRect();
    const sobre = [...new Set(tocables.filter((t) => pisa(r, t.getBoundingClientRect())).map(nombre))];
    if (sobre.length) malos.push(`${que} sobre ${sobre.join(", ")}`);
  }
  for (let i = 0; i < leidos.length; i++)
    for (let j = i + 1; j < leidos.length; j++)
      if (pisa(leidos[i][1].getBoundingClientRect(), leidos[j][1].getBoundingClientRect()))
        malos.push(`${leidos[i][0]} y ${leidos[j][0]}`);
  return { malos, leidos: leidos.length };
}

function medirLaCarta() {
  const pais = document.querySelector(".pais");
  if (!pais) return null;
  const lienzo = pais.querySelector(".pais__lienzo").getBoundingClientRect();
  const visible = (el) => {
    const cs = getComputedStyle(el);
    return cs.visibility !== "hidden" && cs.display !== "none" && !el.closest("[hidden]");
  };
  const cajas = [];
  const nombre = (el) => (el.textContent || el.getAttribute("data-ficha") || "").replace(/\s+/g, " ").trim().slice(0, 28);
  for (const el of pais.querySelectorAll(".pais__lienzo .pais__letra")) {
    if (!visible(el) || el.closest(".pais__rosa")) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const cs = getComputedStyle(el);
    const m = cs.transform && cs.transform !== "none" ? new DOMMatrix(cs.transform) : new DOMMatrix();
    cajas.push({
      que: nombre(el),
      letra: true,
      cx: r.left + r.width / 2,
      cy: r.top + r.height / 2,
      w: el.offsetWidth * Math.hypot(m.a, m.b),
      h: el.offsetHeight * Math.hypot(m.c, m.d),
      giro: Math.atan2(m.b, m.a),
      r,
    });
  }
  // Los aeródromos —el dibujo, no la yema de alrededor— y la rosa.
  for (const el of pais.querySelectorAll(".pais__campo > svg, .pais__rosa svg, .pais__rosa i")) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    cajas.push({ que: el.closest(".pais__rosa") ? "la rosa" : `el aeródromo ${el.parentElement.dataset.ficha}`, cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width, h: r.height, giro: 0, r });
  }
  const ejes = (c) => [
    [Math.cos(c.giro), Math.sin(c.giro)],
    [-Math.sin(c.giro), Math.cos(c.giro)],
  ];
  const radio = (c, [ex, ey]) => {
    const [[ux, uy], [vx, vy]] = ejes(c);
    return (c.w / 2) * Math.abs(ux * ex + uy * ey) + (c.h / 2) * Math.abs(vx * ex + vy * ey);
  };
  // Medio píxel de gracia: el redondeo de la página no es un choque.
  const pisan = (a, b) =>
    [...ejes(a), ...ejes(b)].every(
      (e) => Math.abs((a.cx - b.cx) * e[0] + (a.cy - b.cy) * e[1]) < radio(a, e) + radio(b, e) - 0.5,
    );
  const choques = [];
  for (let i = 0; i < cajas.length; i++)
    for (let j = i + 1; j < cajas.length; j++)
      if ((cajas[i].letra || cajas[j].letra) && pisan(cajas[i], cajas[j]))
        choques.push(`«${cajas[i].que}» pisa «${cajas[j].que}»`);
  const fuera = cajas
    .filter((c) => c.letra && (c.r.left < lienzo.left - 1 || c.r.top < lienzo.top - 1 || c.r.right > lienzo.right + 1 || c.r.bottom > lienzo.bottom + 1))
    .map((c) => `«${c.que}» se sale`);
  const campos = [...pais.querySelectorAll(".pais__rotulo")];
  return {
    choques,
    fuera,
    letras: cajas.filter((c) => c.letra).length,
    escondidos: campos.filter((el) => !visible(el)).map((el) => el.dataset.de),
    alto: Math.round(lienzo.height),
    margen: pais.matches(".pais--margen, .pais--cenida"),
  };
}

/** Corre en la página: la ficha abierta, por dentro. */
function medirLaFicha() {
  const f = document.querySelector(".ficha-carta:not([hidden])");
  if (!f) return null;
  const caja = f.getBoundingClientRect();
  const partes = [];
  for (const sel of [".ficha-carta__sello", ".ficha-carta__dibujo", ".ficha-carta__datos", ".ficha-carta__avion img", ".ficha-carta__ir", ".ficha-carta__cerrar"]) {
    const el = f.querySelector(sel);
    if (!el || getComputedStyle(el).display === "none") continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1) continue;
    partes.push({ que: sel.replace(".ficha-carta__", "").replace(" img", ""), r });
  }
  const pisa = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  const mal = [];
  for (const p of partes)
    if (p.r.left < caja.left - 1 || p.r.top < caja.top - 1 || p.r.right > caja.right + 1 || p.r.bottom > caja.bottom + 1)
      mal.push(`${p.que} se sale de la ficha`);
  for (let i = 0; i < partes.length; i++)
    for (let j = i + 1; j < partes.length; j++)
      if (pisa(partes[i].r, partes[j].r)) mal.push(`${partes[i].que} pisa ${partes[j].que}`);
  const numeros = [...f.querySelectorAll(".pistas__numero, .pistas__norte")].map((el) => ({ que: el.textContent || "N", r: el.getBoundingClientRect() }));
  for (let i = 0; i < numeros.length; i++)
    for (let j = i + 1; j < numeros.length; j++)
      if (pisa(numeros[i].r, numeros[j].r)) mal.push(`el ${numeros[i].que} pisa el ${numeros[j].que}`);
  const ir = f.querySelector(".ficha-carta__ir")?.getBoundingClientRect();
  if (ir && (ir.width < 43.5 || ir.height < 43.5)) mal.push(`el botón de ir mide ${Math.round(ir.width)}×${Math.round(ir.height)}`);
  if (ir && (ir.bottom > innerHeight || ir.right > innerWidth)) mal.push("el botón de ir cae fuera de la pantalla");
  return {
    de: f.dataset.fichaDe,
    mal,
    sello: !!f.querySelector(".ficha-carta__sello svg"),
    ir: ir ? `${Math.round(ir.width)}×${Math.round(ir.height)}` : "sin botón",
  };
}

for (const [ancho, alto, dedo] of PANTALLAS) {
  const page = await navegador.newPage({
    viewport: { width: ancho, height: alto },
    hasTouch: !!dedo,
    isMobile: !!dedo,
  });
  const tam = `${ancho}×${alto}${dedo ? " con el dedo" : ""}`;
  try {
    // Como `verificar-hangar.mjs`: el hangar es de quien ya ha volado, y antes se dice quién vuela.
    await page.addInitScript(() => {
      localStorage.setItem("oga-veve:teclas-vistas", "1");
      if (localStorage.getItem("oga-veve:guardado") === null)
        localStorage.setItem("oga-veve:cuaderno", JSON.stringify({ despegues: 1, segundos: 600 }));
    });
    await page.goto(`${BASE}/`);
    await page.waitForSelector(".piloto__boton", { timeout: 90000 });
    await page.click(".piloto__boton");
    await page.waitForSelector(".ficha--sitio", { timeout: 90000 });
    for (const { sitio, ficha } of CARTAS)
      for (const calco of CALCOS) {
        const donde = `carta de ${sitio} en ${calco}, ${tam}`;
        await page.click('[data-pantalla="donde"]');
        await page.click(`[data-sitio="${sitio}"]`);
        await page.click('[data-pantalla="quien"]');
        await page.click(`[data-tramo="${calco}"]`);
        await page.click('[data-pantalla="adonde"]');
        await page.waitForSelector(".pais__lienzo");
        await page.evaluate(() => document.fonts.ready);
        // Lo que tarda en llegar el aviso de tamaño y la recolocación.
        await page.waitForTimeout(150);
        const c = await page.evaluate(medirLaCarta);
        comprobar(
          `${donde}: ningún rótulo pisa a otro`,
          c && !c.choques.length && !c.fuera.length,
          c
            ? c.choques.length || c.fuera.length
              ? [...c.choques, ...c.fuera].slice(0, 4).join(" · ")
              : `${c.letras} rótulos en ${c.alto} px de carta${c.margen ? ", ficha al lado" : ""}${c.escondidos.length ? ` · a la ficha: ${c.escondidos.join(", ")}` : ""}`
            : "no hay carta",
          "una carta donde los nombres se montan no se lee, y lo que no cabe se queda en la ficha",
        );
        // Con fuerza: en una carta pequeña el círculo de tocar de un vecino tapa el centro, y manda el más cercano al dedo.
        await page.click(`.pais__campo[data-ficha="${ficha}"] > svg`, { force: true });
        await page.waitForTimeout(60);
        const f = await page.evaluate(medirLaFicha);
        comprobar(
          `${donde}: la ficha de ${ficha}, con su sello y su botón, sin pisarse`,
          f && f.de === ficha && f.sello && !f.mal.length,
          f
            ? f.de !== ficha
              ? `se abrió la de ${f.de}`
              : f.mal.length
                ? f.mal.slice(0, 4).join(" · ")
                : `botón de ir ${f.ir}`
            : "no se abrió",
          "la ficha es donde quien no lee ve adónde va",
        );
        /*
         * Y cerrada la ficha, el papel que se le guardaba al lado no se queda en
         * blanco: en el teléfono tumbado, con el Paraguay, eran 642 de 873 px.
         * Los 300 son `MARGEN_PARA_LA_FICHA`: con menos al lado no hay margen.
         */
        const cruz = await page.$(".ficha-carta:not([hidden]) .ficha-carta__cerrar");
        if (cruz) await cruz.click();
        await page.waitForTimeout(150);
        const v = await page.evaluate(() => {
          const p = document.querySelector(".pais")?.getBoundingClientRect();
          const l = document.querySelector(".pais__lienzo")?.getBoundingClientRect();
          return p && l
            ? { vacio: Math.round(p.width - l.width - 16), region: Math.round(l.width), abierta: !!document.querySelector(".ficha-carta:not([hidden])") }
            : null;
        });
        comprobar(
          `${donde}: cerrada la ficha, la carta no guarda papel en blanco al lado`,
          v && !v.abierta && v.vacio < 300,
          v ? `${v.vacio} px de papel al lado de ${v.region} de región${v.abierta ? ", y la ficha sigue abierta" : ""}` : "no hay carta",
          "el papel que no sirve achica la carta: cerrada la ficha, ese sitio es de las fichas de destino",
        );
        await page.click('[data-pantalla="inicio"]');
      }
  } catch (e) {
    comprobar(`carta del hangar ${tam}: se abre`, false, String(e).slice(0, 160), "");
  } finally {
    await page.close();
  }
}

/*
 * **«¿A dónde vas?», entera y sin desplazar, en la pizarra de un aula.**
 *
 * La carta medía todo el alto de la lista y las fichas de destino quedaban
 * debajo: había que desplazar para verlas, y quien tiene cuatro años no sabe
 * que debajo hay más. Aquí, en lo que queda a la vista en una pizarra
 * —1280 × 600, con el dedo—, en 960 × 540 y en el Chromebook duplicado de
 * 1366 × 768, con la carta tumbada (Canarias) y de pie (el Paraguay): la
 * lista no se desplaza, la carta y cada ficha están enteras por encima de la
 * barra de abajo, y en la carta, más pequeña ahora, ningún rótulo pisa a otro.
 */
for (const [ancho, alto, dedo] of [
  [1280, 600, "dedo"],
  [960, 540, "dedo"],
  [1366, 768],
]) {
  const page = await navegador.newPage({
    viewport: { width: ancho, height: alto },
    hasTouch: !!dedo,
    isMobile: !!dedo,
  });
  const tam = `${ancho}×${alto}${dedo ? " con el dedo" : ""}`;
  try {
    await page.addInitScript(() => {
      localStorage.setItem("oga-veve:teclas-vistas", "1");
      if (localStorage.getItem("oga-veve:guardado") === null)
        localStorage.setItem("oga-veve:cuaderno", JSON.stringify({ despegues: 1, segundos: 600 }));
    });
    await page.goto(`${BASE}/`);
    await page.waitForSelector(".piloto__boton", { timeout: 90000 });
    await page.click(".piloto__boton");
    await page.waitForSelector(".ficha--sitio", { timeout: 90000 });
    for (const { sitio } of CARTAS)
      for (const calco of CALCOS) {
        await page.click('[data-pantalla="donde"]');
        await page.click(`[data-sitio="${sitio}"]`);
        await page.click('[data-pantalla="quien"]');
        await page.click(`[data-tramo="${calco}"]`);
        await page.click('[data-pantalla="adonde"]');
        await page.waitForSelector(".pais__lienzo");
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(150);
        const v = await page.evaluate(() => {
          const rejilla = document.querySelector(".hangar__rejilla--destinos");
          const barra = document.querySelector(".hangar__barra")?.getBoundingClientRect().top ?? innerHeight;
          const fuera = [];
          for (const el of rejilla.querySelectorAll(":scope > .pais, :scope > .ficha")) {
            const r = el.getBoundingClientRect();
            const que = el.classList.contains("pais") ? "la carta" : (el.querySelector(".ficha__nombre")?.textContent ?? "").trim().slice(0, 18);
            if (r.top < -0.5 || r.left < -0.5 || r.right > innerWidth + 0.5 || r.bottom > barra + 0.5)
              fuera.push(`${que} (${Math.round(r.top)}–${Math.round(r.bottom)}, barra en ${Math.round(barra)})`);
          }
          const pais = rejilla.querySelector(".pais").getBoundingClientRect();
          return {
            rueda: rejilla.scrollHeight - rejilla.clientHeight,
            fuera,
            fichas: rejilla.querySelectorAll(":scope > .ficha").length,
            carta: `${Math.round(pais.width)}×${Math.round(pais.height)}`,
          };
        });
        comprobar(
          `destinos de ${sitio} en ${calco}, ${tam}: la carta y las fichas, enteras y sin desplazar`,
          v.rueda <= 1 && !v.fuera.length,
          v.rueda > 1 || v.fuera.length
            ? [v.rueda > 1 ? `la lista rueda ${v.rueda} px` : "", ...v.fuera].filter(Boolean).slice(0, 4).join(" · ")
            : `carta de ${v.carta} y ${v.fichas} fichas a la vista`,
          "lo que queda debajo, para quien no sabe que se puede desplazar, no existe",
        );
        const c = await page.evaluate(medirLaCarta);
        comprobar(
          `destinos de ${sitio} en ${calco}, ${tam}: ningún rótulo pisa a otro`,
          c && !c.choques.length && !c.fuera.length,
          c
            ? c.choques.length || c.fuera.length
              ? [...c.choques, ...c.fuera].slice(0, 4).join(" · ")
              : `${c.letras} rótulos en ${c.alto} px de carta`
            : "no hay carta",
          "una carta más pequeña no puede montar los nombres",
        );
        await page.click('[data-pantalla="inicio"]');
      }
  } catch (e) {
    comprobar(`destinos ${tam}: se abren`, false, String(e).slice(0, 160), "");
  } finally {
    await page.close();
  }
}

/*
 * **El plano en vuelo: que ningún rótulo pise a otro.**
 *
 * Lo mismo que la carta del hangar, en el plano que se abre volando: sus
 * rótulos se colocan con la letra medida en la pantalla —ver
 * `carta/rotulos-del-plano.ts`—, y aquí se mira lo que quedó escrito, en los
 * cuatro calcos, de lejos y dos lupas más cerca, y en los tamaños donde se
 * vuela: los de pie no, que ahí el juego pide girar el teléfono. Ningún
 * rótulo pisa a otro ni a un símbolo, ninguno se sale, ninguno baja de once
 * píxeles de pantalla y en Guyrami no hay más letra que el indicativo.
 *
 * El calco se cambia como lo cambia el juego al subir de peldaño, por la
 * escalera del HUD, sin volver a cargar.
 */
const PLANOS = [
  { escenario: "tenerife-norte", ver: "Tenerife Norte" },
  { escenario: "pettirossi", ver: "Silvio Pettirossi" },
];
const PELDANOS_DEL_PLANO = [
  ["dibujo", "guyrami"],
  ["palabra", "tuka"],
  ["cifra", "taguato"],
  ["cabina", "taguato-ruvicha"],
];

/** Corre en la página: lo que hay escrito en el plano, y lo que se pisa. */
function medirElPlano() {
  const j = globalThis.__oga?.juegoParaTrazas?.();
  const p = j?.hud?.mapa?.rotulosPuestos;
  const lienzo = document.querySelector('[data-hud="mapa-rotulos"]');
  if (!p || !lienzo) return null;
  const lado = lienzo.getBoundingClientRect().width;
  const ejes = (c) => [
    [Math.cos(c.giro ?? 0), Math.sin(c.giro ?? 0)],
    [-Math.sin(c.giro ?? 0), Math.cos(c.giro ?? 0)],
  ];
  const radio = (c, [ex, ey]) => {
    const [[ux, uy], [vx, vy]] = ejes(c);
    return (c.w / 2) * Math.abs(ux * ex + uy * ey) + (c.h / 2) * Math.abs(vx * ex + vy * ey);
  };
  // Medio píxel de gracia: el redondeo no es un choque.
  const pisan = (a, b) =>
    [...ejes(a), ...ejes(b)].every(
      (e) => Math.abs((a.cx - b.cx) * e[0] + (a.cy - b.cy) * e[1]) < radio(a, e) + radio(b, e) - 0.5,
    );
  const mal = [];
  p.rotulos.forEach((a, i) => {
    const rx = radio(a.caja, [1, 0]);
    const ry = radio(a.caja, [0, 1]);
    if (a.caja.cx - rx < -0.5 || a.caja.cy - ry < -0.5 || a.caja.cx + rx > p.lado + 0.5 || a.caja.cy + ry > p.lado + 0.5)
      mal.push(`«${a.que}» se sale`);
    if (a.cuerpo < 11) mal.push(`«${a.que}» con letra de ${a.cuerpo}`);
    for (const b of p.rotulos.slice(i + 1)) if (pisan(a.caja, b.caja)) mal.push(`«${a.que}» pisa «${b.que}»`);
    for (const f of p.fijos) if (pisan(a.caja, f)) mal.push(`«${a.que}» pisa un símbolo`);
  });
  return {
    mal,
    lado: Math.round(lado),
    // Lo que el plano cree que mide, contra lo que mide: la letra va en esa medida.
    medida: Math.abs(p.lado - lado) <= 1,
    textos: p.rotulos.map((r) => r.que),
  };
}

for (const [ancho, alto, dedo] of PANTALLAS.filter(([w, h]) => w > h))
  for (const plano of PLANOS) {
    const tam = `${ancho}×${alto}${dedo ? " con el dedo" : ""}`;
    const page = await navegador.newPage({ viewport: { width: ancho, height: alto }, hasTouch: !!dedo, isMobile: !!dedo });
    try {
      await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
      // Con la ruta del vuelo de siempre, que es la que lleva puntos, umbral y T/D.
      await page.goto(`${BASE}/?escenario=${plano.escenario}&tramo=taguato-ruvicha&hora=12&meteo=`);
      await page.waitForFunction(() => globalThis.__oga?.estado?.() && globalThis.__oga.juegoParaTrazas?.()?.hud, null, {
        timeout: 90000,
      });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1500);
      await page.evaluate(() => document.querySelector('[data-hud="mapa-boton"]')?.click());
      await page.waitForTimeout(600);
      for (const [peldano, tramo] of PELDANOS_DEL_PLANO) {
        const donde = `plano en vuelo de ${plano.ver} en ${tramo}, ${tam}`;
        await page.evaluate((p) => globalThis.__oga.juegoParaTrazas().hud.setEscalera(p), peldano);
        await page.waitForTimeout(300);
        const lejos = await page.evaluate(medirElPlano);
        for (let i = 0; i < 2; i++)
          await page.evaluate(() => document.querySelector('[data-hud="mapa"] [data-accion="cerca"]')?.click());
        await page.waitForTimeout(400);
        const cerca = await page.evaluate(medirElPlano);
        for (let i = 0; i < 2; i++)
          await page.evaluate(() => document.querySelector('[data-hud="mapa"] [data-accion="lejos"]')?.click());
        await page.waitForTimeout(200);
        const males = [
          ...(lejos?.mal ?? ["sin plano de lejos"]).map((m) => `de lejos: ${m}`),
          ...(cerca?.mal ?? ["sin plano de cerca"]).map((m) => `de cerca: ${m}`),
        ];
        if (lejos && !lejos.medida) males.push(`el plano no sabe lo que mide (${lejos.lado} px)`);
        // En Guyrami, solo indicativos: cuatro letras que se reconocen sin leer.
        if (peldano === "dibujo")
          for (const t of [...(lejos?.textos ?? []), ...(cerca?.textos ?? [])])
            if (!/^[A-Z]{4}$/.test(t)) males.push(`«${t}» en Guyrami`);
        comprobar(
          `${donde}: ningún rótulo pisa a otro`,
          lejos && cerca && males.length === 0 && lejos.textos.length > 0,
          males.length
            ? males.slice(0, 4).join(" · ")
            : `${lejos.textos.length} rótulos de lejos y ${cerca.textos.length} de cerca en ${lejos.lado} px de plano`,
          "un plano donde los nombres se montan no se lee; lo que no cabe sale al acercar la lupa",
        );
      }
    } catch (e) {
      comprobar(`plano en vuelo de ${plano.ver}, ${tam}: se abre`, false, String(e).slice(0, 160), "");
    } finally {
      await page.close();
    }
  }

/*
 * **La pantalla de inicio, de pie y en el portátil.** En un teléfono de pie el
 * pie —Granja Óga, Hecho en Capiibary, la firma de Oksigenia, Código
 * fuente— quedaba pegado a la izquierda debajo de los idiomas, que van
 * centrados; y el logotipo no contrastaba con el verde, también en el
 * portátil. Se mira que cada línea del pie quede centrada y que el sello
 * lleve su contorno claro.
 */
for (const [ancho, alto, dedo] of [
  [412, 915, "dedo"],
  [1280, 800],
]) {
  const page = await navegador.newPage({
    viewport: { width: ancho, height: alto },
    hasTouch: !!dedo,
    isMobile: !!dedo,
  });
  const donde = `inicio ${ancho}×${alto}${dedo ? " con el dedo" : ""}`;
  try {
    await page.goto(`${BASE}/`);
    await page.waitForSelector(".pie", { timeout: 60000 });
    await page.waitForTimeout(800);
    const inicio = await page.evaluate(() => {
      const pie = document.querySelector(".pie");
      const hijos = [...pie.children].filter((e) => e.getBoundingClientRect().width > 2);
      const lineas = new Map();
      for (const e of hijos) {
        const r = e.getBoundingClientRect();
        const clave = Math.round(r.top / 8);
        const l = lineas.get(clave) ?? { izq: Infinity, der: -Infinity };
        l.izq = Math.min(l.izq, r.left);
        l.der = Math.max(l.der, r.right);
        lineas.set(clave, l);
      }
      const caja = pie.getBoundingClientRect();
      const descentrado = [...lineas.values()].map((l) =>
        Math.round(Math.abs(l.izq - caja.left - (caja.right - l.der))),
      );
      const sellos = [...document.querySelectorAll(".sello")]
        .filter((e) => e.getBoundingClientRect().width > 2)
        .map((e) => getComputedStyle(e).filter.includes("drop-shadow"));
      return { descentrado, sellos };
    });
    if (dedo)
      comprobar(
        `${donde}: el pie va centrado`,
        inicio.descentrado.every((d) => d <= 16),
        `descentrado ${inicio.descentrado.join(", ")} px por línea`,
        "debajo de los idiomas centrados, un pie a la izquierda no se mira con ellos",
      );
    comprobar(
      `${donde}: el logotipo lleva su contorno claro`,
      inicio.sellos.length > 0 && inicio.sellos.every(Boolean),
      `${inicio.sellos.filter(Boolean).length} de ${inicio.sellos.length} sellos`,
      "sus hojas son del mismo verde que el fondo: sin contorno no se ven",
    );
  } catch (e) {
    comprobar(`${donde}: la pantalla de inicio sale`, false, String(e).slice(0, 120), "");
  } finally {
    await page.close();
  }
}

/*
 * **El modo pizarra: lo que toca un niño, al tercio de abajo.** Una pizarra de
 * aula cuelga con el borde de abajo a noventa centímetros del suelo y un niño
 * de cuatro años llega con la mano al tercio de abajo y poco más: la pausa, el
 * ⏩, la cámara y la fila de arriba le quedaban fuera. Con `?pizarra=1` bajan a
 * una franja al lado de la palanca, y la señal —la que se toca para arrancar—
 * abajo a la derecha. Ver `src/ui/pizarra.ts`.
 *
 * En los tres tamaños de pizarra de la guía de las aulas: lo que da una
 * pizarra a ×1,5 (1280 × 600 a la vista), la más pequeña que se prueba y la de
 * un Chromebook. Se mira que lo que baja quede entero en el tercio de abajo,
 * de yema y sin nada encima; que no pise los mandos de vuelo, el cuadro, la
 * tarjeta de quien habla ni lo demás que vive abajo; que lo del adulto se
 * quede arriba; y que el cajón de los cuatro puntos se abra en la misma
 * franja sin tapar los mandos.
 */
const PIZARRAS = [
  [1280, 600],
  [960, 540],
  [1366, 768],
];

/** Corre en la página: lo que se mide del modo pizarra, cerrado y con el cajón abierto. */
async function medirLaPizarra() {
  const H = innerHeight;
  const W = innerWidth;
  const tercio = (H * 2) / 3;
  const pisa = (a, b) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const visible = (el) => {
    if (!el || el.closest("[hidden]")) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 2 && r.height > 2;
  };
  const nombre = (el) =>
    el.dataset?.hud ?? el.dataset?.inicio ?? String(el.className?.baseVal ?? el.className).split(" ")[0];
  /** Lo que no se puede tapar: los mandos de vuelo, el cuadro, quien habla y lo demás de abajo. */
  const intocables = () =>
    [
      ".pad--stick",
      ".pad--rudder",
      ".pad--throttle",
      '[data-hud="brakes-touch"]',
      ".hud__derecha > *",
      '[data-hud="tablero"]',
      '[data-hud="cuadro-tirador"]',
      '[data-hud="tutor"]',
      "#inicio .inicio__tarjeta",
      ".kit__boton",
      ".consola__boton",
      ".volumen__capsula",
    ]
      .flatMap((q) => [...document.querySelectorAll(q)])
      .filter(visible);
  const medir = (botones, contra) => {
    const fuera = [];
    const pisados = [];
    const tapados = [];
    const chicos = [];
    for (const b of botones) {
      const r = b.getBoundingClientRect();
      if (r.top < tercio - 0.5 || r.bottom > H + 0.5 || r.left < -0.5 || r.right > W + 0.5)
        fuera.push(`${nombre(b)} ${Math.round(r.top)}–${Math.round(r.bottom)}`);
      if (r.width < 43.5 || r.height < 43.5) chicos.push(`${nombre(b)} ${Math.round(r.width)}×${Math.round(r.height)}`);
      for (const o of contra)
        if (o !== b && !o.contains(b) && !b.contains(o) && pisa(r, o.getBoundingClientRect()))
          pisados.push(`${nombre(b)} pisa ${nombre(o)}`);
      const p = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (!p || !(p === b || b.contains(p))) tapados.push(`${nombre(b)} bajo ${p ? nombre(p) : "nada"}`);
    }
    return { fuera, pisados, tapados, chicos };
  };
  const hud = document.querySelector(".hud");
  const franja = document.querySelector(".hud__pizarra");
  const botones = franja ? [...franja.querySelectorAll("button")].filter(visible) : [];
  // Lo del adulto: el sonido de la sala, los créditos y la puerta del hangar, arriba.
  const delAdulto = ['.volumen__capsula', '[data-hud="credits"]', '[data-hud="hangar"]']
    .map((q) => document.querySelector(q))
    .filter(visible)
    .filter((e) => e.getBoundingClientRect().bottom > H / 3 + 0.5)
    .map(nombre);
  // Y lo que pidió la escena: la pausa siempre, la cámara fuera del pasaje.
  const faltan = ["pausa", ...(document.documentElement.classList.contains("con-pasaje") ? [] : ["camara"])]
    .filter((q) => !botones.some((b) => b.dataset.hud === q));
  const cerrado = medir(botones, intocables());
  /*
   * La señal, si está y se toca, en los dos peldaños de los pequeños: entera en
   * el tercio de abajo. Desde Taguato lleva frase y se queda en su rincón de
   * arriba, que a los diez años la mano ya llega.
   */
  const senal = document.querySelector('[data-hud="senal"]');
  let laSenal = null;
  if (hud.classList.contains("hud--pequenos") && visible(senal) && senal.matches(".senal--pulsable, .senal--explica")) {
    const r = senal.getBoundingClientRect();
    const contra = [...intocables(), ...botones];
    laSenal = {
      caja: `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}`,
      abajo: r.top >= tercio - 0.5 && r.bottom <= H + 0.5 && r.left >= -0.5 && r.right <= W + 0.5,
      pisa: contra.filter((o) => pisa(r, o.getBoundingClientRect())).map(nombre),
    };
  }
  // Y el cajón: se abre, cabe en la franja y no tapa los mandos; el cuadro sí, mientras se elige.
  let cajon = null;
  const boton = franja?.querySelector('[data-hud="menu"]');
  if (visible(boton)) {
    boton.click();
    await new Promise((r) => setTimeout(r, 300));
    const caja = document.querySelector('[data-hud="menu-caja"]');
    const abierto = hud.classList.contains("hud--menu") && visible(caja);
    const dentro = abierto ? [...caja.querySelectorAll("button")].filter(visible) : [];
    const mandos = intocables().filter((o) => !o.matches('[data-hud="tablero"], [data-hud="cuadro-tirador"], [data-hud="tutor"]'));
    cajon = { abierto, cuantos: dentro.length, ...medir(dentro, mandos) };
    if (abierto) {
      boton.click();
      await new Promise((r) => setTimeout(r, 300));
      cajon.cierra = !hud.classList.contains("hud--menu");
    }
  }
  return {
    hay: !!franja && hud.classList.contains("hud--pizarra"),
    botones: botones.map(nombre),
    faltan,
    delAdulto,
    cerrado,
    laSenal,
    cajon,
  };
}

const PIZARRA_EN = [
  ...JUEGOS.map((j) => ({
    nombre: j.tramo,
    url: `?escenario=${j.escenario}&hora=16&leccion=despegue&tramo=${j.tramo}&avion=${j.avion}&meteo=`,
    listo: () => !!globalThis.__oga?.estado?.(),
  })),
  {
    nombre: "pasaje",
    url: "?inicio=3&fecha=2026-12-15",
    listo: () => !!globalThis.__oga?.inicio?.()?.estado,
    empezar: true,
  },
];

/*
 * **Y el Chromebook que la pizarra duplica, con su touchpad**: 1366 × 768 y
 * puntero fino, sin pantalla táctil. No hay palanca ni gas en pantalla, la
 * franja va contra el borde, y todo se pulsa con el ratón.
 */
for (const [ancho, alto, fino] of [...PIZARRAS, [1366, 768, "fino"]])
  for (const donde of PIZARRA_EN) {
    const dedo = !fino;
    const page = await navegador.newPage({ viewport: { width: ancho, height: alto }, hasTouch: dedo, isMobile: dedo });
    const tam = `pizarra ${donde.nombre} ${ancho}×${alto}${fino ? " con puntero fino" : ""}`;
    try {
      await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
      await page.goto(`${BASE}/${donde.url}&pizarra=1`);
      await page.waitForFunction(donde.listo, null, { timeout: 240000 });
      if (donde.empezar) await page.evaluate(() => globalThis.__ogaEmpezar?.());
      await page.waitForTimeout(donde.empezar ? 5000 : 2000);
      const m = await page.evaluate(medirLaPizarra);
      comprobar(
        `${tam}: lo que toca un niño está en la franja de abajo`,
        m.hay && m.faltan.length === 0,
        m.hay ? (m.faltan.length ? `faltan ${m.faltan.join(", ")}` : m.botones.join(" · ")) : "sin franja",
        "la pausa y la cámara arriba no las alcanza un niño de pie delante de la pizarra",
      );
      comprobar(
        `${tam}: la franja, entera en el tercio de abajo, de yema y sin nada encima`,
        m.cerrado.fuera.length + m.cerrado.chicos.length + m.cerrado.tapados.length === 0,
        [...m.cerrado.fuera.map((f) => `fuera ${f}`), ...m.cerrado.chicos, ...m.cerrado.tapados].join(" · ") || "todo a mano",
        "lo que se sale del tercio de abajo no lo alcanza la mano de un niño de cuatro años",
      );
      comprobar(
        `${tam}: la franja no pisa los mandos, el cuadro ni a quien habla`,
        m.cerrado.pisados.length === 0,
        m.cerrado.pisados.join(" · ") || "libre",
        "bajar la pausa no puede taparle a nadie la palanca, el cuadro ni la tarjeta de la escena",
      );
      comprobar(
        `${tam}: lo del adulto se queda arriba`,
        m.delAdulto.length === 0,
        m.delAdulto.length ? `abajo: ${m.delAdulto.join(", ")}` : "el sonido, los créditos y el hangar, arriba",
        "el sonido de la sala y la puerta del hangar son de quien pone el juego, no de la mano de un niño",
      );
      if (m.laSenal)
        comprobar(
          `${tam}: la señal que se toca, al alcance y sin pisar nada`,
          m.laSenal.abajo && m.laSenal.pisa.length === 0,
          `en ${m.laSenal.caja}` +
            (m.laSenal.pisa.length ? ` · pisa ${m.laSenal.pisa.join(", ")}` : ""),
          "es la que se toca para arrancar el motor: arriba, el niño no arranca",
        );
      if (m.cajon)
        comprobar(
          `${tam}: el cajón de los cuatro puntos se abre abajo, sin tapar los mandos, y se cierra`,
          m.cajon.abierto &&
            m.cajon.cuantos > 0 &&
            m.cajon.fuera.length + m.cajon.chicos.length + m.cajon.tapados.length + m.cajon.pisados.length === 0 &&
            m.cajon.cierra,
          !m.cajon.abierto
            ? "no se abre"
            : [...m.cajon.fuera.map((f) => `fuera ${f}`), ...m.cajon.chicos, ...m.cajon.tapados, ...m.cajon.pisados].join(" · ") ||
                (m.cajon.cierra ? `${m.cajon.cuantos} botones a mano` : "no se cierra"),
          "los paneles y los interruptores de cabina viven ahí: si no se alcanzan, no existen",
        );
      if (process.env.OGA_FOTOS)
        await page.screenshot({
          path: `${process.env.OGA_FOTOS}/pizarra-${donde.nombre}-${ancho}x${alto}${fino ? "-fino" : ""}.png`,
        });
      // Con el dedo de verdad o con el ratón, según el aparato.
      const pulsar = (xy) => (dedo ? page.touchscreen.tap(...xy) : page.mouse.click(...xy));
      /*
       * **Y la pausa, con el dedo de verdad.** Medirla no basta: con un toque,
       * el clic que manda el navegador detrás caía sobre el velo recién abierto
       * y la volvía a cerrar, y en una tablet la pausa no se quedaba abierta
       * nunca. Se toca, se mira que siga abierta con sus puertas abajo, y se
       * sigue tocando la de seguir.
       */
      const centro = async (q) => {
        const r = await page.locator(q).first().boundingBox();
        return r ? [r.x + r.width / 2, r.y + r.height / 2] : null;
      };
      const enPausa = () => page.evaluate(() => document.querySelector("#pausa")?.hidden === false);
      const boton = await centro('[data-hud="pausa"]');
      if (boton) await pulsar(boton);
      await page.waitForTimeout(500);
      const abierta = await enPausa();
      const puertas = await page.evaluate(() => {
        const tercio = (innerHeight * 2) / 3;
        return [...document.querySelectorAll("#pausa .pausa__puerta")]
          .map((b) => b.getBoundingClientRect())
          .filter((r) => r.width > 2)
          .map((r) => r.top >= tercio - 0.5 && r.bottom <= innerHeight + 0.5);
      });
      const seguir = abierta ? await centro('[data-pausa="seguir"]') : null;
      if (seguir) await pulsar(seguir);
      await page.waitForTimeout(500);
      const cerrada = !(await enPausa());
      comprobar(
        `${tam}: la pausa se abre ${dedo ? "con el dedo" : "con el ratón"}, con sus puertas abajo, y la de seguir la cierra`,
        abierta && puertas.length > 0 && puertas.every(Boolean) && cerrada,
        !abierta
          ? "el toque no la deja abierta"
          : `${puertas.filter(Boolean).length} de ${puertas.length} puertas abajo · ${cerrada ? "seguir la cierra" : "seguir no la cierra"}`,
        "un niño que para el vuelo tiene que poder seguir solo, sin ir a buscar al profesor",
      );
    } catch (e) {
      comprobar(`${tam}: arranca`, false, String(e).slice(0, 160), "");
    } finally {
      await page.close();
    }
  }

/*
 * **Y en el hangar**: las fichas se tocan para elegir, y con la pizarra su
 * parte de abajo —el nombre, la pista— cae en el tercio de abajo; los pasos y
 * despegar ya vivían abajo. Y el botón que lo enciende, en los ajustes, con
 * su dibujo y su glosa.
 */
for (const [ancho, alto] of PIZARRAS) {
  const page = await navegador.newPage({ viewport: { width: ancho, height: alto }, hasTouch: true, isMobile: true });
  const tam = `pizarra hangar ${ancho}×${alto}`;
  try {
    await page.addInitScript(() => {
      if (localStorage.getItem("oga-veve:guardado") === null)
        localStorage.setItem("oga-veve:cuaderno", JSON.stringify({ despegues: 1, segundos: 600 }));
    });
    await page.goto(`${BASE}/?pizarra=1`);
    await page.waitForSelector(".piloto__boton", { timeout: 60000 });
    await page.click(".piloto__boton");
    await page.waitForSelector(".ficha--sitio", { timeout: 60000 });
    await page.waitForTimeout(500);
    const h = await page.evaluate(() => {
      const H = innerHeight;
      const tercio = (H * 2) / 3;
      const nombre = (el) => String(el.className).split(" ")[0];
      const lejos = [...document.querySelectorAll(".hangar .ficha, .hangar .paso, .hangar__despegar")]
        .filter((e) => e.getBoundingClientRect().width > 2)
        .filter((e) => {
          const r = e.getBoundingClientRect();
          // Cuánto de la pieza cae en el tercio de abajo, dentro de la pantalla.
          return Math.min(r.bottom, H) - Math.max(r.top, tercio) < 44;
        })
        .map((e) => `${nombre(e)} ${Math.round(e.getBoundingClientRect().top)}–${Math.round(e.getBoundingClientRect().bottom)}`);
      return { lejos, fichas: document.querySelectorAll(".hangar .ficha").length };
    });
    comprobar(
      `${tam}: las fichas, los pasos y despegar llegan al tercio de abajo`,
      h.fichas > 0 && h.lejos.length === 0,
      h.lejos.join(" · ") || `${h.fichas} fichas a mano`,
      "elegir el campo y el avión es de quien juega: lo que no baja hasta su mano, lo elige el profesor",
    );
    await page.click('[data-pantalla="ajustes"]');
    await page.waitForSelector("[data-pizarra]", { timeout: 10000 });
    const b = await page.evaluate(() => {
      const el = document.querySelector("[data-pizarra]");
      const r = el.getBoundingClientRect();
      return {
        puesto: el.getAttribute("aria-pressed"),
        dibujo: !!el.querySelector("svg"),
        glosa: el.querySelector(".pizarra-boton__glosa")?.textContent?.trim() ?? "",
        w: Math.round(r.width),
        h: Math.round(r.height),
      };
    });
    await page.click("[data-pizarra]");
    const quitado = await page.evaluate(() => ({
      raiz: document.documentElement.classList.contains("pizarra"),
      guardado: localStorage.getItem("oga-veve:pizarra"),
      boton: document.querySelector("[data-pizarra]")?.getAttribute("aria-pressed"),
    }));
    comprobar(
      `${tam}: el botón de la pizarra, con su dibujo y su glosa, se enciende y se apaga`,
      b.puesto === "true" && b.dibujo && b.glosa.length > 0 && b.w >= 44 && b.h >= 44 &&
        !quitado.raiz && quitado.guardado === "0" && quitado.boton === "false",
      `encendido ${b.puesto} · «${b.glosa}» · ${b.w}×${b.h} · al tocarlo: raíz ${quitado.raiz}, guardado ${quitado.guardado}`,
      "se elige una vez y se recuerda en el aparato; sin dibujo no lo encuentra quien no lee",
    );
    if (process.env.OGA_FOTOS)
      await page.screenshot({ path: `${process.env.OGA_FOTOS}/pizarra-hangar-ajustes-${ancho}x${alto}.png` });
  } catch (e) {
    comprobar(`${tam}: el hangar sale`, false, String(e).slice(0, 160), "");
  } finally {
    await page.close();
  }
}

/*
 * **Y el hangar a 960 × 540, con la pizarra y sin ella**, que es lo más pequeño
 * que se prueba para el aula: cabe entero sin rodar y no se pisa nada. Ahí la
 * pregunta de cada paso ocupaba cuatro renglones, la barra subía y el pie —la
 * firma y los enlaces— quedaba debajo de ella. Se mira la entrada y los
 * ajustes, con el texto de cada letrero y la caja de cada cosa que se toca.
 */
/** Corre en la página: lo que se pisa en el hangar, y si hay que rodarlo. */
function medirElHangar() {
  const W = innerWidth;
  const H = innerHeight;
  const hangar = document.querySelector(".hangar");
  const caja = (el) => {
    // Los letreros, por su texto: la caja de un título va de lado a lado.
    if (el.matches(".hangar__marca, .hangar__pregunta, .hangar__reposo, .pie__hecho, .pie__promesa, .ajuste__titulo")) {
      const r = document.createRange();
      r.selectNodeContents(el);
      return r.getBoundingClientRect();
    }
    return el.getBoundingClientRect();
  };
  const piezas = [
    ...hangar.querySelectorAll(
      ".marca, .hangar__marca, .hangar__pregunta, .hangar__reposo, .ficha, .ajuste__titulo, .idioma, .mundo, .pizarra-boton, " +
        ".pie__marca, .pie__hecho, .pie__enlace, .pie__promesa, .paso, .hangar__despegar",
    ),
  ].filter((el) => {
    if (el.closest("[hidden]")) return false;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return cs.display !== "none" && cs.visibility !== "hidden" && r.width > 2 && r.height > 2;
  });
  const nombre = (el) => String(el.className).split(" ")[0];
  const fuera = [];
  const pisan = [];
  const tapados = [];
  for (const [i, a] of piezas.entries()) {
    const ra = caja(a);
    if (ra.left < -0.5 || ra.top < -0.5 || ra.right > W + 0.5 || ra.bottom > H + 0.5)
      fuera.push(`${nombre(a)} ${Math.round(ra.top)}–${Math.round(ra.bottom)}`);
    for (const b of piezas.slice(i + 1)) {
      if (a.contains(b) || b.contains(a)) continue;
      const rb = caja(b);
      if (
        Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left) > 1 &&
        Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top) > 1
      )
        pisan.push(`${nombre(a)} y ${nombre(b)}`);
    }
    if (a.matches("button, a")) {
      const x = Math.min(W - 1, Math.max(0, ra.left + ra.width / 2));
      const y = Math.min(H - 1, Math.max(0, ra.top + ra.height / 2));
      const p = document.elementFromPoint(x, y);
      if (!p || !(p === a || a.contains(p))) tapados.push(`${nombre(a)} bajo ${p ? nombre(p) : "nada"}`);
    }
  }
  return {
    rueda: hangar.scrollHeight - hangar.clientHeight,
    cuantas: piezas.length,
    fuera,
    pisan: [...new Set(pisan)],
    tapados,
  };
}

for (const pizarra of [false, true]) {
  const page = await navegador.newPage({ viewport: { width: 960, height: 540 }, hasTouch: true, isMobile: true });
  const tam = `hangar 960×540 ${pizarra ? "con la pizarra" : "sin pizarra"}`;
  try {
    await page.addInitScript(() => {
      if (localStorage.getItem("oga-veve:guardado") === null)
        localStorage.setItem("oga-veve:cuaderno", JSON.stringify({ despegues: 1, segundos: 600 }));
    });
    await page.goto(`${BASE}/?pizarra=${pizarra ? 1 : 0}`);
    await page.waitForSelector(".piloto__boton", { timeout: 60000 });
    await page.click(".piloto__boton");
    await page.waitForSelector(".ficha--sitio", { timeout: 60000 });
    await page.waitForTimeout(500);
    for (const pantalla of ["entrada", "ajustes"]) {
      if (pantalla === "ajustes") {
        await page.click('[data-pantalla="ajustes"]');
        await page.waitForSelector(".hangar__ajustes", { timeout: 10000 });
        await page.waitForTimeout(300);
      }
      const h = await page.evaluate(medirElHangar);
      comprobar(
        `${tam}, ${pantalla}: cabe sin rodar y no se pisa nada`,
        h.rueda <= 1 && h.fuera.length + h.pisan.length + h.tapados.length === 0,
        [
          h.rueda > 1 ? `sobran ${h.rueda} px: hay que rodar` : "",
          ...h.fuera.map((f) => `fuera ${f}`),
          ...h.pisan.map((f) => `se pisan ${f}`),
          ...h.tapados,
        ]
          .filter(Boolean)
          .join(" · ") || `${h.cuantas} piezas en su sitio`,
        "960 × 540 es lo más pequeño que se prueba para el aula: el pie quedaba debajo de la barra de los pasos",
      );
      if (process.env.OGA_FOTOS)
        await page.screenshot({
          path: `${process.env.OGA_FOTOS}/hangar-960x540-${pizarra ? "pizarra" : "normal"}-${pantalla}.png`,
        });
    }
  } catch (e) {
    comprobar(`${tam}: el hangar sale`, false, String(e).slice(0, 160), "");
  } finally {
    await page.close();
  }
}

/*
 * **La hoja de carga, con el dedo** (H38a): el JAZ 60 en Pettirossi con sus
 * diecinueve plazas llenas para ir a Pedro Juan Caballero, que no cabe, en los
 * cuatro peldaños. Que se vea entera sin rodar de lado, que lo que se toca sea
 * del tamaño de un dedo y que la barra de la pista y la báscula estén en
 * pantalla. Con `OGA_FOTOS`, una foto por peldaño y pantalla.
 */
/** Corre en la página: lo que se sale de la hoja y lo que se toca pequeño. */
function medirLaHoja() {
  const hoja = document.querySelector(".hoja");
  if (!hoja) return null;
  const W = innerWidth;
  const fuera = [];
  for (const el of hoja.querySelectorAll(".hoja__fila, .hoja__cabina, .hoja__bascula, .hoja__pista, .hoja__veredicto")) {
    const r = el.getBoundingClientRect();
    if (r.left < -0.5 || r.right > W + 0.5) fuera.push(`${String(el.className).split(" ")[0]} ${Math.round(r.left)}–${Math.round(r.right)}`);
  }
  const chicos = [];
  for (const el of hoja.querySelectorAll("button, input")) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && Math.min(r.width, r.height) < 44)
      chicos.push(`${String(el.className).split(" ")[0]} ${Math.round(r.width)}×${Math.round(r.height)}`);
  }
  const pista = hoja.querySelector(".hoja__pista")?.getBoundingClientRect();
  return {
    fuera,
    chicos,
    pistaAncho: pista ? Math.round(pista.width) : 0,
    corta: !!hoja.querySelector(".hoja__bascula--pasa, .hoja__pista--corta"),
    texto: hoja.querySelector(".hoja__texto")?.textContent?.trim() ?? "",
    rueda: document.querySelector(".hangar").scrollHeight - document.querySelector(".hangar").clientHeight,
  };
}

async function mirarLaHoja() {
for (const [ancho, alto] of [[915, 412], [800, 360], [960, 540], [565, 641], [400, 780]]) {
  const page = await navegador.newPage({ viewport: { width: ancho, height: alto }, hasTouch: true, isMobile: true });
  const tam = `hoja de carga ${ancho}×${alto} con el dedo`;
  try {
    await page.addInitScript(() => {
      localStorage.setItem("oga-veve:teclas-vistas", "1");
      if (localStorage.getItem("oga-veve:guardado") === null)
        localStorage.setItem("oga-veve:cuaderno", JSON.stringify({ despegues: 1, segundos: 600 }));
    });
    await page.goto(`${BASE}/`);
    await page.waitForSelector(".piloto__boton", { timeout: 90000 });
    await page.click(".piloto__boton");
    await page.waitForSelector(".ficha--sitio", { timeout: 90000 });
    const alInicio = async () => {
      if (await page.$('.paso--volver[data-pantalla="inicio"]')) await page.click('.paso--volver[data-pantalla="inicio"]');
    };
    await page.click('[data-pantalla="donde"]');
    await page.click('[data-sitio="pettirossi"]');
    await alInicio();
    await page.click('[data-pantalla="conque"]');
    await page.click('[data-avion="jaz-60"]');
    await alInicio();
    await page.click('[data-pantalla="adonde"]');
    await page.click('button.ficha--destino[data-destino="pedro-juan"]');
    await alInicio();
    for (const peldano of ["guyrami", "tuka", "taguato", "taguato-ruvicha"]) {
      await page.click('[data-pantalla="quien"]');
      await page.click(`[data-tramo="${peldano}"]`);
      await alInicio();
      await page.click('[data-pantalla="carga"]');
      await page.waitForSelector(".hoja__vista", { timeout: 10000 });
      // Las diecinueve plazas, con el deslizador como lo movería un dedo.
      await page.evaluate(() => {
        const d = document.querySelector("[data-hoja-gente]");
        d.value = d.max;
        d.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await page.waitForTimeout(700);
      const h = await page.evaluate(medirLaHoja);
      comprobar(
        `${tam}, ${peldano}: la hoja se ve entera, del tamaño del dedo, y dice que no cabe`,
        // La pista, al menos dos quintos del ancho: con sitio, la hoja va en dos
        // columnas y la pista ocupa la de la derecha.
        h && !h.fuera.length && !h.chicos.length && h.corta && h.pistaAncho > ancho * 0.4,
        h
          ? [
              h.fuera.length ? `fuera: ${h.fuera.join(", ")}` : "",
              h.chicos.length ? `pequeños: ${h.chicos.join(", ")}` : "",
              h.corta ? "" : "no avisa",
              `pista ${h.pistaAncho} px`,
              h.rueda > 1 ? `se rueda ${h.rueda} px` : "sin rodar",
              h.texto,
            ]
              .filter(Boolean)
              .join(" · ")
          : "no hay hoja",
        "la hoja se usa con el dedo y sin leer: si la barra no se ve, no hay decisión",
      );
      if (process.env.OGA_FOTOS)
        await page.screenshot({ path: `${process.env.OGA_FOTOS}/hoja-${ancho}x${alto}-${peldano}.png` });
      // Y el arreglo, a un toque: quitar a los que sobran deja la hoja en verde.
      if (peldano === "taguato") {
        await page.click("[data-hoja-quitar]");
        await page.waitForTimeout(300);
        const h2 = await page.evaluate(medirLaHoja);
        comprobar(
          `${tam}: un toque en el arreglo y cabe`,
          h2 && !h2.corta,
          h2 ? h2.texto : "no hay hoja",
          "el arreglo es la propuesta: tocarlo tiene que resolverlo",
        );
        if (process.env.OGA_FOTOS)
          await page.screenshot({ path: `${process.env.OGA_FOTOS}/hoja-${ancho}x${alto}-${peldano}-arreglada.png` });
      }
      await alInicio();
    }
  } catch (e) {
    comprobar(`${tam}: la hoja sale`, false, String(e).slice(0, 200), "");
  } finally {
    await page.close();
  }
}
}

/**
 * **El centrado en la hoja, con el dedo** (H38f, ADR 0033): el JAZ 20 en
 * Pettirossi, en Taguató, que es desde donde la hoja enseña dónde va cada
 * uno. Se mira:
 *
 * - que el avión visto desde arriba y la envolvente se vean enteros, con sus
 *   botones del tamaño del dedo y sin pisarse;
 * - que el punto se mueva hacia la cola al pasar al pasajero de delante atrás;
 * - que con dos atrás y cuatro maletas en la bodega 2 el punto salga de la
 *   zona, en ámbar y dicho con calma, y que el arreglo lo devuelva;
 * - y, en la tableta, que lo elegido llegue al vuelo: despegar y leer el
 *   centrado del modelo de vuelo, que tiene que ser el que pide la hoja.
 *
 * Con `OGA_FOTOS`, una foto de cada paso.
 */
function medirElCentrado() {
  const c = document.querySelector(".hoja__centrado");
  if (!c) return null;
  const W = innerWidth;
  const fuera = [];
  for (const el of c.querySelectorAll(".hoja__planta, .hoja__grafica, .hoja__hueco")) {
    const r = el.getBoundingClientRect();
    if (r.left < -0.5 || r.right > W + 0.5)
      fuera.push(`${String(el.className).split(" ")[0]} ${Math.round(r.left)}–${Math.round(r.right)}`);
  }
  const chicos = [];
  for (const el of document.querySelectorAll(".hoja button, .hoja input")) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && Math.min(r.width, r.height) < 44)
      chicos.push(`${String(el.className).split(" ")[0]} ${Math.round(r.width)}×${Math.round(r.height)}`);
  }
  const cajas = [...c.querySelectorAll(".hoja__toque")].map((b) => b.getBoundingClientRect());
  let pisan = 0;
  for (let i = 0; i < cajas.length; i++)
    for (let j = i + 1; j < cajas.length; j++) {
      const a = cajas[i];
      const b = cajas[j];
      const ancho = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const alto = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ancho > 1 && alto > 1) pisan++;
    }
  const punto = c.querySelector(".hoja__punto");
  const veredicto = document.querySelector(".hoja__veredicto");
  /*
   * **Si el veredicto se ve sin rodar**: el sello, la frase y el arreglo, cada
   * uno con su centro en pantalla y sin nada encima, que la barra de despegar
   * va fija abajo y tapa sin salirse de la pantalla.
   */
  const tapados = [];
  for (const el of veredicto ? veredicto.querySelectorAll(".hoja__sello, .hoja__texto, .hoja__arreglo") : []) {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    for (const y of [r.top + 2, r.bottom - 2]) {
      const encima = y >= 0 && y < innerHeight ? document.elementFromPoint(x, y) : null;
      if (!encima || !veredicto.contains(encima)) {
        tapados.push(`${String(el.className).split(" ")[0]} ${Math.round(r.top)}–${Math.round(r.bottom)}`);
        break;
      }
    }
  }
  return {
    tapados,
    fuera,
    chicos,
    pisan,
    x: Number(punto?.getAttribute("cx")),
    y: Number(punto?.getAttribute("cy")),
    puntoFuera: !!punto?.classList.contains("hoja__punto--fuera"),
    cgFuera: !!c.querySelector(".hoja__cg--fuera"),
    bien: !!veredicto?.classList.contains("hoja__veredicto--bien"),
    texto: veredicto?.querySelector(".hoja__texto")?.textContent?.trim() ?? "",
    rueda: document.querySelector(".hangar").scrollHeight - document.querySelector(".hangar").clientHeight,
  };
}

async function mirarElCentrado() {
  for (const [ancho, alto, nombre] of [
    [1024, 600, "tableta"],
    [800, 360, "teléfono apaisado"],
    [915, 412, "teléfono apaisado"],
    [400, 780, "teléfono de pie"],
  ]) {
    const page = await navegador.newPage({
      viewport: { width: ancho, height: alto },
      hasTouch: true,
      isMobile: true,
      locale: "es-PY",
    });
    const tam = `centrado en la hoja, ${nombre} ${ancho}×${alto}`;
    // Con lo que dice el veredicto a la vista, si hay que rodar para verlo: es lo que haría quien lee.
    const foto = async (paso, veredicto = false) => {
      if (!process.env.OGA_FOTOS) return;
      if (veredicto)
        await page.evaluate(() => document.querySelector(".hoja__veredicto")?.scrollIntoView({ block: "center" }));
      await page.screenshot({ path: `${process.env.OGA_FOTOS}/centrado-${ancho}x${alto}-${paso}.png` });
    };
    const detalle = (h) =>
      h
        ? [
            h.fuera.length ? `fuera: ${h.fuera.join(", ")}` : "",
            h.chicos.length ? `pequeños: ${h.chicos.join(", ")}` : "",
            h.pisan ? `${h.pisan} botones se pisan` : "",
            h.tapados.length ? `veredicto tapado: ${h.tapados.join(", ")}` : "veredicto a la vista",
            `punto en ${h.x.toFixed(1)}, ${h.y.toFixed(1)}${h.puntoFuera ? " (fuera)" : ""}`,
            h.rueda > 1 ? `se rueda ${h.rueda} px` : "sin rodar",
            h.texto,
          ]
            .filter(Boolean)
            .join(" · ")
        : "no hay centrado";
    try {
      await page.addInitScript(() => {
        localStorage.setItem("oga-veve:teclas-vistas", "1");
        if (localStorage.getItem("oga-veve:guardado") === null)
          localStorage.setItem("oga-veve:cuaderno", JSON.stringify({ despegues: 1, segundos: 600 }));
      });
      await page.goto(`${BASE}/?meteo=`);
      await page.waitForSelector(".piloto__boton", { timeout: 90000 });
      await page.click(".piloto__boton");
      await page.waitForSelector(".ficha--sitio", { timeout: 90000 });
      const alInicio = async () => {
        if (await page.$('.paso--volver[data-pantalla="inicio"]'))
          await page.click('.paso--volver[data-pantalla="inicio"]');
      };
      await page.click('[data-pantalla="donde"]');
      await page.click('[data-sitio="pettirossi"]');
      await alInicio();
      await page.click('[data-pantalla="conque"]');
      await page.click('[data-avion="jaz-20"]');
      await alInicio();
      await page.click('[data-pantalla="quien"]');
      await page.click('[data-tramo="taguato"]');
      await alInicio();
      await page.click('[data-pantalla="carga"]');
      await page.waitForSelector(".hoja__centrado", { timeout: 10000 });
      await page.waitForTimeout(500);
      const h0 = await page.evaluate(medirElCentrado);
      // Tumbado, el veredicto se ve sin rodar; de pie, la hoja se lee rodando, como siempre.
      const tumbado = ancho > alto;
      const aLaVista = (h) => !tumbado || !h.tapados.length;
      comprobar(
        `${tam}: el avión y su envolvente se ven enteros, del tamaño del dedo, y la carga de siempre cae dentro`,
        h0 && !h0.fuera.length && !h0.chicos.length && !h0.pisan && !h0.puntoFuera && h0.bien && aLaVista(h0),
        detalle(h0),
        "la hoja se usa con el dedo: un asiento que no se toca o que pisa a otro no se puede cambiar de sitio",
      );
      await foto("1-de-siempre");
      // El pasajero de delante, atrás, con un toque.
      await page.click('[data-hoja-asiento="0,0"]');
      await page.waitForTimeout(700);
      const h1 = await page.evaluate(medirElCentrado);
      comprobar(
        `${tam}: el punto se mueve hacia la cola al pasar al pasajero atrás`,
        h0 && h1 && h1.x > h0.x + 5 && Math.abs(h1.y - h0.y) < 0.5,
        h0 && h1 ? `de ${h0.x.toFixed(1)} a ${h1.x.toFixed(1)}, a la misma altura: pesa lo mismo` : detalle(h1),
        "no es cuánto pesa, es dónde está: si el punto no se mueve, la hoja no lo enseña",
      );
      await foto("2-uno-atras");
      // Otro más atrás y cuatro maletas en la bodega 2, que admite dos.
      await page.click('[data-hoja-asiento="1,1"]');
      for (let i = 0; i < 4; i++) await page.click('[data-hoja-maleta="1,1"]');
      await page.waitForTimeout(700);
      const h2 = await page.evaluate(medirElCentrado);
      comprobar(
        `${tam}: con la cola cargada el punto sale de la zona, en ámbar, y se dice con calma`,
        h2 && h2.puntoFuera && h2.cgFuera && !h2.bien && /Así no sale bien/.test(h2.texto) && !h2.pisan && aLaVista(h2),
        detalle(h2),
        "fuera de la zona se ve y se dice, sin rojo y sin castigar; tumbado, con el arreglo a la vista sin rodar",
      );
      await foto("3-fuera", !tumbado);
      await page.click(".hoja__arreglo");
      await page.waitForTimeout(600);
      const h3 = await page.evaluate(medirElCentrado);
      comprobar(
        `${tam}: un toque en el arreglo y el centro vuelve a la zona`,
        h3 && !h3.cgFuera && aLaVista(h3),
        detalle(h3),
        "el arreglo es la propuesta: tocarlo tiene que resolverlo",
      );
      await foto("4-arreglada", !tumbado);
      /*
       * **Y el amarre** (H38g): con maletas en la hoja sale el toque de
       * amarrarlas, y al tocarlo la cinta de la red se ve encima de las de la
       * bodega, sin pisar nada ni quitar de la vista el veredicto.
       */
      await page.click("[data-hoja-amarre]");
      await page.waitForTimeout(400);
      const h4 = await page.evaluate(medirElCentrado);
      const atadas = await page.evaluate(() => ({
        cinta: !!document.querySelector(".hoja__toque--bodega .hoja__maletas--amarradas"),
        pulsado: document.querySelector("[data-hoja-amarre]")?.getAttribute("aria-pressed") ?? null,
      }));
      comprobar(
        `${tam}: las maletas se amarran con un toque, y la cinta se ve encima`,
        h4 && atadas.cinta && atadas.pulsado === "true" && !h4.pisan && h4.chicos.length === 0 && h4.fuera.length === 0 && aLaVista(h4),
        `cinta ${atadas.cinta ? "sí" : "no"} · pulsado ${atadas.pulsado} · ${detalle(h4)}`,
        "el amarre se ve en el dibujo y se toca con el dedo: es lo que decide si en vuelo la maleta se corre",
      );
      await foto("4b-amarradas", !tumbado);
      /*
       * **Y lo elegido llega al vuelo**: se sale tal cual —uno delante, uno
       * atrás y cuatro maletas en la bodega 2— y se lee el centrado que tiene
       * el modelo de vuelo, que tiene que ser el que pide la hoja.
       */
      if (ancho === 1024) {
        await alInicio();
        await page.click("[data-despegar]");
        await page.waitForFunction(() => globalThis.__oga?.estado?.(), null, { timeout: 90000 });
        await page.waitForTimeout(4000);
        const c = await page.evaluate(() => ({
          centrado: globalThis.__oga.centrado?.() ?? null,
          marca: globalThis.__oga.compensadorDeDespegue?.()?.marca ?? null,
        }));
        const cm = (x) => (x === null || x === undefined ? "—" : `${(x * 100).toFixed(1)} cm`);
        comprobar(
          `${tam}: el reparto de la hoja llega al vuelo`,
          c.centrado &&
            c.centrado.modelo !== null &&
            c.centrado.juego > 0.03 &&
            Math.abs(c.centrado.modelo - c.centrado.juego) < 1e-3,
          c.centrado
            ? `pide ${cm(c.centrado.juego)} hacia la cola, el modelo lleva ${cm(c.centrado.modelo)}; marca del compensador ${c.marca?.toFixed(3) ?? "—"}`
            : "sin sonda",
          "se elige dónde va cada uno y el avión volaba con el centrado de su ficha",
        );
        await foto("5-en-vuelo");
      }
    } catch (e) {
      comprobar(`${tam}: la hoja sale`, false, String(e).slice(0, 200), "");
    } finally {
      await page.close();
    }
  }
}

await mirarLaHoja();
await mirarElCentrado();
await mirarLosDestellos();
await mirarLosEjesDelMando();
await acabar();

/**
 * **Los ejes del mando, asignados moviéndolos** (#22), en la pantalla de
 * teclas: solo salen con un mando puesto, así que se enchufan un joystick y
 * unos pedales de mentira con la pantalla ya abierta. Se mira, en una tablet,
 * un teléfono apaisado y de pie con el dedo y una ventana de pie con ratón,
 * en el peldaño sin letras, y en la tablet y el teléfono también con letras:
 *
 * - que sin mando no salen y que al enchufarlo salen, sin cerrar la pantalla;
 * - que el dibujo sigue al eje de verdad;
 * - que tocar el gas escucha, y mover la palanca de gases del joystick —con
 *   la otra palanca temblando— se queda con ella, que es el eje 4;
 * - que las flechas de al lado le dan la vuelta y se ve al momento;
 * - que asignado el alabeo sale el dibujo de su respuesta, con el punto
 *   donde está la palanca; que tocarlo lo pasa a suave y la raya se dobla, y
 *   que más zona muerta ensancha la franja;
 * - que tocar el botón de la cámara escucha, que apretar un botón de los
 *   pedales se queda con él, y que al apretarlo otra vez su ficha se enciende;
 * - que «como venía» lo deja sin asignar, y que lo asignado se guarda en el
 *   perfil por el nombre del aparato;
 * - que sin letras no hay ni una a la vista;
 * - y que nada de lo que se toca mide menos de una yema ni se sale del panel.
 *
 * Con `OGA_FOTOS`, una foto en reposo, escuchando, asignado, al revés, con la
 * curva, escuchando un botón y con el botón apretado.
 */
async function mirarLosEjesDelMando() {
  const PALANCA = "Logitech Extreme 3D (Vendor: 046d Product: c215)";
  for (const [ancho, alto, dedo, nombre, tramo] of [
    [1280, 800, "dedo", "tableta", "guyrami"],
    [915, 412, "dedo", "teléfono apaisado", "guyrami"],
    [400, 780, "dedo", "teléfono de pie", "guyrami"],
    [600, 900, null, "ventana de pie", "guyrami"],
    // Y con letras, que es donde va escrito de qué eje sale cada mando.
    [1280, 800, "dedo", "tableta con letras", "taguato"],
    [915, 412, "dedo", "teléfono apaisado con letras", "taguato"],
  ]) {
    const page = await navegador.newPage({
      viewport: { width: ancho, height: alto },
      hasTouch: !!dedo,
      isMobile: !!dedo,
      locale: "es-PY",
    });
    const tam = `ejes del mando, ${nombre} ${ancho}×${alto}`;
    // Cada foto, con lo que enseña en el centro: en un teléfono no cabe todo.
    const foto = async (paso, sel = "#teclas .ejes") => {
      if (!process.env.OGA_FOTOS) return;
      await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: "center" }), sel);
      await page.screenshot({ path: `${process.env.OGA_FOTOS}/ejes-${ancho}x${alto}-${tramo}-${paso}.png` });
    };
    const tocar = async (sel) => {
      await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: "center" }), sel);
      if (dedo) await page.tap(sel);
      else await page.click(sel);
      await page.waitForTimeout(250);
    };
    const ficha = (que) =>
      page.evaluate((q) => {
        const f = document.querySelector(`[data-ejes-ficha="${q}"]`);
        return f
          ? {
              estado: f.dataset.estado,
              v: Number(getComputedStyle(f).getPropertyValue("--v")),
              de: f.querySelector(".ejes__de")?.textContent?.trim() ?? "",
              alReves: f.querySelector(".ejes__invertir")?.getAttribute("aria-pressed") ?? null,
            }
          : null;
      }, que);
    try {
      await page.addInitScript(() => {
        localStorage.setItem("oga-veve:teclas-vistas", "1");
        globalThis.__pads = [];
        navigator.getGamepads = () => globalThis.__pads;
      });
      await page.goto(`${BASE}/?escenario=pettirossi&hora=16&teselas=0&tramo=${tramo}&avion=jaz-20`);
      await page.waitForTimeout(9000);
      await page.evaluate(() => document.querySelector('[data-hud="keys"]')?.click());
      await page.waitForTimeout(700);
      const sin = await page.evaluate(() => ({
        abierta: document.querySelector("#teclas")?.hidden === false,
        ejes: document.querySelectorAll("#teclas .ejes").length,
      }));
      comprobar(`${tam}: sin mando, no salen`, sin.abierta && sin.ejes === 0, sin.abierta ? `${sin.ejes} partes` : "la pantalla no se abrió");
      // Se enchufan: un joystick con la palanca de gases atrás y unos pedales.
      await page.evaluate((id) => {
        const suelto = () => Array.from({ length: 12 }, () => ({ pressed: false, value: 0 }));
        globalThis.__pads.push(
          { id, index: 0, mapping: "", connected: true, axes: [0, 0, 0, 1], buttons: suelto() },
          { id: "Saitek Pro Flight Rudder Pedals (Vendor: 06a3 Product: 0763)", index: 1, mapping: "", connected: true, axes: [-1, -1, 0], buttons: suelto() },
        );
      }, PALANCA);
      await page.waitForTimeout(400);
      const con = await page.evaluate(() => document.querySelectorAll("#teclas [data-ejes-ficha]").length);
      comprobar(`${tam}: al enchufar un mando, salen sus cinco ejes`, con === 5, `${con} fichas`);
      if (con !== 5) continue;
      // El dibujo sigue a la palanca: a la derecha, las alas a la derecha.
      await page.evaluate(() => (globalThis.__pads[0].axes[0] = 0.7));
      await page.waitForTimeout(200);
      const alabeo = await ficha("alabeo");
      comprobar(`${tam}: el dibujo sigue al eje`, alabeo && alabeo.v > 0.5, `alabeo en ${alabeo?.v}`);
      await page.evaluate(() => (globalThis.__pads[0].axes[0] = 0));
      await foto("1-reposo");

      await tocar('[data-ejes-asignar="gas"]');
      const escucha = await ficha("gas");
      comprobar(`${tam}: tocar el gas lo escucha`, escucha?.estado === "escuchando", `${escucha?.estado} · «${escucha?.de}»`);
      await foto("2-escuchando");
      // La palanca de gases a fondo hacia delante, y la otra palanca temblando.
      for (let i = 1; i <= 12; i++) {
        await page.evaluate((k) => {
          const ejes = globalThis.__pads[0].axes;
          ejes[3] = 1 - (2 * k) / 12;
          ejes[0] = 0.08 * Math.sin(k);
          ejes[1] = -0.06 * Math.cos(k);
        }, i);
        await page.waitForTimeout(30);
      }
      await page.waitForTimeout(900);
      const gas = await ficha("gas");
      comprobar(
        `${tam}: se queda el eje que más se movió`,
        gas?.estado === "asignado" && /\b4\b/.test(gas.de) && gas.alReves === "false",
        `${gas?.estado} · «${gas?.de}»`,
      );
      comprobar(`${tam}: y a fondo adelante es todo el gas`, gas && gas.v > 0.95, `gas en ${gas?.v}`);
      await foto("3-asignado");
      await tocar('[data-ejes-invertir="gas"]');
      await page.waitForTimeout(150);
      const reves = await ficha("gas");
      comprobar(
        `${tam}: las flechas le dan la vuelta, y se ve al momento`,
        reves?.alReves === "true" && reves.v < 0.05,
        `al revés ${reves?.alReves} · gas en ${reves?.v}`,
      );
      await foto("4-al-reves");

      // El alabeo, asignado moviendo la palanca a la derecha: sale su respuesta.
      await page.evaluate(() => {
        const e = globalThis.__pads[0].axes;
        e[0] = 0;
        e[1] = 0;
      });
      await tocar('[data-ejes-asignar="alabeo"]');
      for (let i = 1; i <= 12; i++) {
        await page.evaluate((k) => (globalThis.__pads[0].axes[0] = k / 12), i);
        await page.waitForTimeout(30);
      }
      await page.waitForTimeout(900);
      await page.evaluate(() => (globalThis.__pads[0].axes[0] = 0.5));
      await page.waitForTimeout(250);
      const curva = () =>
        page.evaluate(() => {
          const b = document.querySelector('[data-ejes-curva="alabeo"]');
          return b
            ? {
                suave: b.getAttribute("aria-pressed"),
                raya: b.querySelector(".ejes__curva-raya")?.getAttribute("d") ?? "",
                franja: Number(b.querySelector(".ejes__franja")?.getAttribute("width") ?? 0),
                cx: Number(b.querySelector(".ejes__ahora")?.getAttribute("cx")),
                cy: Number(b.querySelector(".ejes__ahora")?.getAttribute("cy")),
              }
            : null;
        });
      const lineal = await curva();
      comprobar(
        `${tam}: asignado el alabeo, sale su respuesta con el punto donde está la palanca`,
        lineal && lineal.suave === "false" && lineal.cx > 30 && lineal.cy < 18,
        lineal ? `punto en ${lineal.cx}, ${lineal.cy}` : "no sale",
      );
      if (lineal) {
        await tocar('[data-ejes-curva="alabeo"]');
        const suave = await curva();
        comprobar(
          `${tam}: tocar la curva la pasa a suave, y la raya se dobla y el punto baja`,
          suave?.suave === "true" && suave.raya !== lineal.raya && suave.cy > lineal.cy,
          `suave ${suave?.suave} · punto de ${lineal.cy} a ${suave?.cy}`,
        );
        await tocar('[data-ejes-zona="mas"][data-ejes-eje="alabeo"]');
        const ancha = await curva();
        comprobar(
          `${tam}: más zona muerta ensancha la franja`,
          ancha && ancha.franja > lineal.franja,
          `franja de ${lineal.franja} a ${ancha?.franja}`,
        );
        await foto("5-curva", '[data-ejes-curva="alabeo"]');
      }

      // Los botones: la cámara, en un botón de los pedales.
      await tocar('[data-ejes-boton="camara"]');
      const boton = () =>
        page.evaluate(() => {
          const f = document.querySelector('[data-ejes-boton-ficha="camara"]');
          return f
            ? {
                estado: f.dataset.estado,
                de: f.querySelector(".ejes__de")?.textContent?.trim() ?? "",
                apretado: f.classList.contains("ejes__boton-ficha--apretado"),
              }
            : null;
        });
      const oyendo = await boton();
      comprobar(`${tam}: tocar la cámara escucha un botón`, oyendo?.estado === "escuchando", `${oyendo?.estado}`);
      // Y se ve sin leer: el borde de la que escucha no es el de las demás.
      const bordes = await page.evaluate(() => [
        getComputedStyle(document.querySelector('[data-ejes-boton-ficha="camara"]')).borderTopColor,
        getComputedStyle(document.querySelector('[data-ejes-boton-ficha="frenos"]')).borderTopColor,
      ]);
      comprobar(`${tam}: la ficha que escucha lleva su borde`, bordes[0] !== bordes[1], `${bordes[0]} frente a ${bordes[1]}`);
      await foto("6-boton-escuchando", '[data-ejes-boton-ficha="camara"]');
      const apretar = (si) =>
        page.evaluate((s) => (globalThis.__pads[1].buttons[4] = { pressed: s, value: s ? 1 : 0 }), si);
      await apretar(true);
      await page.waitForTimeout(300);
      await apretar(false);
      await page.waitForTimeout(200);
      const asignado = await boton();
      comprobar(
        `${tam}: apretar un botón de los pedales se queda con él`,
        asignado?.estado === "asignado" && /\b5\b/.test(asignado.de),
        `${asignado?.estado} · «${asignado?.de}»`,
      );
      await apretar(true);
      await page.waitForTimeout(200);
      const encendido = await boton();
      comprobar(`${tam}: y al apretarlo, su ficha se enciende`, encendido?.apretado === true, `${encendido?.apretado}`);
      await foto("7-boton-apretado", '[data-ejes-boton-ficha="camara"]');
      await apretar(false);
      await page.waitForTimeout(200);

      if (tramo === "guyrami") {
        const letras = await page.evaluate(() => {
          const vistas = [];
          for (const el of document.querySelectorAll("#teclas .ejes, #teclas .ejes *")) {
            const propio = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
            if (!propio) continue;
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            if (r.width > 1 && r.height > 1 && cs.visibility !== "hidden" && cs.display !== "none")
              vistas.push(`${el.className} «${el.textContent.trim().slice(0, 30)}»`);
          }
          return vistas;
        });
        comprobar(`${tam}: sin letras, ni una a la vista`, letras.length === 0, letras.length ? letras.slice(0, 3).join("; ") : "ninguna");
      }

      const medida = await page.evaluate(() => {
        const caja = document.querySelector("#teclas .creditos__panel, #teclas [role='dialog']") ?? document.querySelector("#teclas");
        const c = caja.getBoundingClientRect();
        const fuera = [];
        for (const el of document.querySelectorAll("#teclas .ejes button, #teclas .ejes__ficha, #teclas .ejes__boton-ficha")) {
          const r = el.getBoundingClientRect();
          if (r.left < c.left - 0.5 || r.right > c.right + 0.5) fuera.push(`${el.className.split(" ")[0]} ${Math.round(r.left)}–${Math.round(r.right)} de ${Math.round(c.left)}–${Math.round(c.right)}`);
        }
        return fuera;
      });
      comprobar(`${tam}: nada se sale del panel`, medida.length === 0, medida.length ? medida.slice(0, 4).join("; ") : "todo dentro");
      if (dedo) {
        const chicos = await page.evaluate(() => {
          const fuera = [];
          for (const el of document.querySelectorAll("#teclas .ejes button")) {
            el.scrollIntoView({ block: "center" });
            const r = el.getBoundingClientRect();
            if (r.width < 43.5 || r.height < 43.5) fuera.push(`${el.className.split(" ")[0]} ${Math.round(r.width)}×${Math.round(r.height)}`);
          }
          return fuera;
        });
        comprobar(`${tam}: lo que se toca mide una yema`, chicos.length === 0, chicos.length ? chicos.join(", ") : "todo de 44 o más");
      }
      await page.waitForTimeout(400);
      const guardado = await page.evaluate((id) => {
        const g = JSON.parse(localStorage.getItem("oga-veve:guardado") ?? "{}");
        const p = g.perfiles?.find((x) => x.id === g.activo);
        return p?.ajustes?.["ejes-del-mando"]?.[id] ?? null;
      }, PALANCA);
      comprobar(
        `${tam}: se guarda en el perfil, por el nombre del aparato`,
        guardado?.gas?.eje === 3 && guardado.gas.invertido === true && guardado.alabeo?.curva === "suave",
        JSON.stringify(guardado),
      );
      await tocar('[data-ejes-fabrica="0"]');
      const vuelta = await ficha("gas");
      comprobar(`${tam}: «como venía» lo deja sin asignar`, vuelta?.estado === "solo", `${vuelta?.estado}`);
    } catch (e) {
      comprobar(`${tam}: se mira`, false, String(e).slice(0, 200), "");
    } finally {
      await page.close();
    }
  }
}

/** Lo que salió, y cerrar. */
async function acabar() {
  for (const r of resultados) {
    console.log(`  ${r.ok ? "✓" : "✗"} ${r.nombre}  —  ${r.detalle}`);
    if (!r.ok && r.porque) console.log(`      ${r.porque}`);
  }
  const bien = resultados.filter((r) => r.ok).length;
  console.log(`\n  ${bien} de ${resultados.length} comprobaciones`);

  await navegador.close();
  await server.close();
  process.exit(bien === resultados.length ? 0 : 1);
}

/**
 * **La lámpara a destellos de quien remonta, vista** (H41i).
 *
 * Los destellos verdes —«autorizado para rodaje», SERA, apéndice 1, tabla AP
 * 1-1— llegaron en la H41h y nadie los había mirado en una pantalla. Se
 * encienden con la luz del juego (`luzDeTorre`, con la torre al mando para
 * que el paso de cada fotograma no la apague) en El Hierro con el JAZ 40, en
 * el peldaño de los pequeños y en Taguató, en una tablet y un teléfono
 * apaisados y de pie, y con el movimiento reducido. Se mira:
 *
 * - que se vea y que no tape la tarjeta de la orden ni los dibujos del
 *   rincón, como la verde y la roja;
 * - que **se distinga de la verde fija**: con movimiento, encendida y
 *   apagada de golpe —se mira el color de la luz en varios instantes— y no
 *   respirando como la fija; sin movimiento, quieta y con su aro a trazos;
 * - y que en el peldaño de los pequeños **no salga ni una palabra**: ni la
 *   orden de la caja ni nada escrito en la lámpara que no esté en la verde.
 *
 * Con `OGA_FOTOS`, la pantalla entera con los destellos y con la verde, y la
 * lámpara de cerca, encendida y apagada.
 */
async function mirarLosDestellos() {
  for (const tramo of ["guyrami", "taguato"])
    for (const [ancho, alto, dedo, quieto] of [
      [1024, 600, "dedo"],
      [800, 360, "dedo"],
      [400, 780, "dedo"],
      [400, 780],
      [1024, 600, "dedo", "quieto"],
      [800, 360, "dedo", "quieto"],
      [400, 780, undefined, "quieto"],
    ]) {
      const page = await navegador.newPage({
        viewport: { width: ancho, height: alto },
        hasTouch: !!dedo,
        isMobile: !!dedo,
        reducedMotion: quieto ? "reduce" : "no-preference",
        // En el castellano del juego, que es el que se lee aquí: sin esto el navegador sin ventana va en inglés.
        locale: "es-PY",
      });
      const nombre = `${ancho}x${alto}${dedo ? "-dedo" : ""}${quieto ? "-quieto" : ""}`;
      const donde = `destellos, ${tramo} ${ancho}×${alto}${dedo ? " con el dedo" : ""}${quieto ? " y sin movimiento" : ""}`;
      try {
        await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
        await page.goto(
          `${BASE}/?escenario=el-hierro&hora=12&leccion=despegue&tramo=${tramo}&avion=jaz-40&meteo=`,
        );
        await page.waitForFunction(() => globalThis.__oga?.estado?.(), null, { timeout: 90000 });
        await page.waitForTimeout(1500);
        // De pie con el dedo no se vuela: lo único que tiene que haber es el cartel de girar.
        const gira = await page.evaluate(() => {
          const g = document.querySelector('[data-hud="gira"]');
          if (!g || g.closest("[hidden]")) return false;
          const cs = getComputedStyle(g);
          return (
            cs.display !== "none" &&
            cs.visibility !== "hidden" &&
            g.getBoundingClientRect().width >= innerWidth - 2
          );
        });
        if (gira) {
          comprobar(
            `${donde}: de pie con el dedo, el cartel de girar tapa el vuelo`,
            true,
            "la lámpara queda debajo, y no se mira",
            "",
          );
          if (process.env.OGA_FOTOS)
            await page.screenshot({ path: `${process.env.OGA_FOTOS}/destellos-${tramo}-${nombre}.png` });
          continue;
        }
        const poner = (luz) =>
          page.evaluate((l) => {
            const juego = globalThis.__oga?.juegoParaTrazas?.();
            if (!juego) return false;
            juego.laTorreMandaEnLaLuz = true;
            juego.ultimaLuzDeTorre = null;
            juego.luzDeTorre(l);
            return true;
          }, luz);
        const medir = () =>
          page.evaluate(async () => {
            const caja = document.querySelector('[data-hud="torre"]');
            const bombilla = document.querySelector('[data-hud="torre-luz"]');
            const texto = document.querySelector('[data-hud="torre-texto"]');
            if (!caja || !bombilla || !texto || caja.hidden) return null;
            const c = caja.getBoundingClientRect();
            const b = bombilla.getBoundingClientRect();
            const antes = caja.style.pointerEvents;
            caja.style.pointerEvents = "auto";
            const punto = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
            caja.style.pointerEvents = antes;
            const tapa = ["senal", "pictos"].filter((q) => {
              const o = document.querySelector(`[data-hud="${q}"]`);
              if (!o || o.closest("[hidden]")) return false;
              const r = o.getBoundingClientRect();
              return (
                Math.min(c.right, r.right) - Math.max(c.left, r.left) > 1 &&
                Math.min(c.bottom, r.bottom) - Math.max(c.top, r.top) > 1
              );
            });
            // El color de la luz en varios instantes: los destellos van de 0,9 s.
            const colores = [];
            for (let i = 0; i < 4; i++) {
              colores.push(getComputedStyle(bombilla).backgroundColor);
              await new Promise((r) => setTimeout(r, 230));
            }
            const cs = getComputedStyle(bombilla);
            return {
              clases: caja.className,
              seVe: !!punto && caja.contains(punto),
              dentro: c.left >= 0 && c.top >= 0 && c.right <= innerWidth && c.bottom <= innerHeight,
              tapa,
              /*
               * Lo que se ve escrito, y no lo que hay dentro: `innerText` de algo
               * que no se pinta devuelve su texto igual, y en el peldaño de los
               * pequeños la orden está, pero escondida.
               */
              orden: texto.getClientRects().length ? texto.innerText.trim() : "",
              todo: caja.innerText.trim(),
              animacion: cs.animationName,
              aro: cs.outlineStyle,
              colores: [...new Set(colores)],
              caja: [Math.round(c.left), Math.round(c.top), Math.round(c.width), Math.round(c.height)],
            };
          });
        const fotos = async (que, luz) => {
          if (!process.env.OGA_FOTOS || !luz) return;
          await page.screenshot({ path: `${process.env.OGA_FOTOS}/destellos-${tramo}-${nombre}-${que}.png` });
          const [x, y, w, h] = luz.caja;
          const x0 = Math.max(0, x - 12);
          const y0 = Math.max(0, y - 12);
          const clip = {
            x: x0,
            y: y0,
            width: Math.min(ancho - x0, w + 24),
            height: Math.min(alto - y0, h + 24),
          };
          const ruta = `${process.env.OGA_FOTOS}/destellos-${tramo}-${nombre}-${que}-cerca`;
          if (que !== "rodar" || quieto) {
            await page.screenshot({ path: `${ruta}.png`, clip });
            return;
          }
          // Encendida y apagada: medio periodo entre las dos.
          await page.screenshot({ path: `${ruta}-a.png`, clip });
          await page.waitForTimeout(450);
          await page.screenshot({ path: `${ruta}-b.png`, clip });
        };
        if (!(await poner("verde"))) throw new Error("sin juego para trazas");
        await page.waitForTimeout(600);
        const verde = await medir();
        await fotos("verde", verde);
        await poner("rodar");
        await page.waitForTimeout(600);
        const rodar = await medir();
        await fotos("rodar", rodar);
        if (!rodar || !verde) {
          comprobar(`${donde}: la lámpara se enciende`, false, `verde ${!!verde}, destellos ${!!rodar}`, "");
          continue;
        }
        comprobar(
          `${donde}: los destellos se ven, dentro de la pantalla y sin tapar la orden ni los dibujos`,
          /torre--destellos/.test(rodar.clases) && rodar.seVe && rodar.dentro && !rodar.tapa.length,
          `${rodar.seVe ? "se ve" : "debajo de algo"} · ${rodar.dentro ? "dentro" : "se sale"} · ` +
            `${rodar.tapa.length ? `tapa ${rodar.tapa.join(", ")}` : "no tapa nada"} · caja ${rodar.caja.join(",")}`,
          "la lámpara es seguridad: se enciende sola, y si queda debajo de algo el juego habla y no enseña",
        );
        const distinta = quieto
          ? rodar.aro === "dashed" && verde.aro !== "dashed" && rodar.colores.length === 1
          : rodar.animacion === "torre-destellos" &&
            verde.animacion !== rodar.animacion &&
            rodar.colores.length > 1;
        comprobar(
          `${donde}: los destellos no son la verde fija`,
          distinta,
          quieto
            ? `aro ${rodar.aro} frente a ${verde.aro}; color ${rodar.colores.join(" / ")}`
            : `${rodar.animacion} frente a ${verde.animacion}; colores ${rodar.colores.join(" / ")}`,
          "la verde fija es autorizado a despegar y los destellos, a rodar: si se confunden, se enseña lo que no es",
        );
        if (tramo === "guyrami")
          comprobar(
            `${donde}: en el peldaño de los pequeños no sale ni una palabra`,
            rodar.orden === "" && rodar.todo === verde.todo,
            `orden escrita «${rodar.orden}»; en la caja «${rodar.todo}», lo mismo que con la verde «${verde.todo}»: la placa, que es una forma`,
            "empiezan a los cuatro años y no leen: un cartel de texto es un cartel en blanco",
          );
        else
          comprobar(
            `${donde}: con letras, la orden de los destellos escrita, con su pista`,
            /*
             * O recogida a su dibujo, como la verde, donde no cabe la frase: en
             * una ventana estrecha de pie la lámpara se queda en luz y placa
             * (`lee-recogida`), y la orden la dice la torre.
             */
            /regreso por pista \d/.test(rodar.orden) ||
              (rodar.orden === "" && verde.orden === "" && /lee-recogida/.test(rodar.clases)),
            `«${rodar.orden}»; con la verde «${verde.orden}»` +
              (/lee-recogida/.test(rodar.clases) ? " · recogida a su dibujo, como la verde" : ""),
            "un color solo no es información: quien no distinga la verde fija de la que destella tiene que poder leerlo",
          );
      } catch (e) {
        comprobar(`${donde}: se mira`, false, String(e).slice(0, 200), "");
      } finally {
        await page.close();
      }
    }
}

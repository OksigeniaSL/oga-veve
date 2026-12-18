/**
 * El banco de rendimiento: cuánto cuesta cada escenario, y en qué máquina.
 *
 * `AGENTS.md` dice «antes de añadir un efecto visual, se mide», y hasta hoy no
 * había con qué: había un contador de fotogramas en pantalla —que ya es
 * algo— y ninguna manera de contestar la única pregunta que importa, que es
 * **si esto va en la tablet del aula**.
 *
 * ## Sin tablet, y midiendo de verdad
 *
 * No hace falta el aparato para poner un suelo: Chrome sabe **estrangular su
 * propia CPU** por un factor, y eso es exactamente lo que separa un portátil
 * de una tablet barata. Cuatro veces más lento es una tablet Android de gama
 * media de hace tres años; seis, una vieja. Así que se mide aquí a uno, a
 * cuatro y a seis, y lo que se exige es que a **cuatro** el juego siga por
 * encima de treinta fotogramas.
 *
 * No sustituye a probarlo en el aparato, y conviene saber por dónde falla:
 *
 * - **La GPU no se estrangula.** En una tablet, muchas veces lo que se atasca
 *   es el relleno de píxeles y no el cálculo.
 * - **Y aquí se dibuja por software** —SwiftShader—, porque esto corre sin
 *   pantalla. O sea que el reparto entre CPU y GPU no es el de un aparato de
 *   verdad; a cambio, todo el coste cae en la CPU, que es lo que este banco
 *   sabe estrangular, y el número que sale es **conservador**.
 *
 * Con esos dos avisos, convierte «va bien» en un número que se puede defender
 * y que salta cuando alguien mete un efecto caro.
 *
 * ## Qué mide
 *
 * - **Tiempo de cuadro**, en mediana y en percentil noventa y cinco. La
 *   mediana dice cómo va; el p95 dice si da tirones, que es lo que de verdad
 *   se nota.
 * - **Llamadas de dibujo y triángulos**, que dicen *por dónde* se va el
 *   tiempo: demasiadas cosas o cosas demasiado gordas son arreglos distintos.
 *
 * Uso: `node scripts/verificar-rendimiento.mjs [escenario…]`
 *
 * Y con `OGA_METAR="…"` mide con ese parte. Si trae capa de nubes, mide
 * además **dentro de la nube**, a media capa sobre el campo: es donde se
 * cierra la niebla, se apaga el cielo y pasan los jirones, el peor caso del
 * tiempo. Ver `world/capa-de-nubes.ts`.
 *
 * Y con `OGA_AVION=jaz-120` mide con ese avión, que es como se mide lo que
 * cuesta un avión: la librea de la casa se midió así, con el más grande.
 *
 * ## Y con la tarjeta de verdad
 *
 * `OGA_GPU=1` lanza Chrome con la GPU del equipo en vez de SwiftShader, y
 * entonces mide además **lo que tarda la tarjeta**: cada `render` va entre dos
 * marcas de `EXT_disjoint_timer_query_webgl2`, que es el reloj de la propia
 * GPU, y sale la mediana en milisegundos por cuadro. Sin eso, con la tarjeta
 * de verdad el tiempo de cuadro solo dice lo que tarda la CPU en mandar el
 * trabajo: la tarjeta lo hace en paralelo y no se ve. Se escribe también qué
 * tarjeta contestó, porque una medida que dice «GPU» y era SwiftShader no
 * vale para nada.
 *
 * Si el juego trae bandadas, se mide además un tercer sitio, **mirando a la
 * más cercana**, que es el peor caso de lo que cuestan: con el aeródromo
 * detrás y las aves llenando el cuadro. Ver `world/bandadas.ts`.
 *
 * ## Y desde el asiento
 *
 * `OGA_VISTA=cockpit` mide desde el asiento, que es donde se dibuja la
 * cabina por dentro: el parabrisas, el guardasol y los relojes.
 *
 * ## Y con la tarjeta del avión abierta
 *
 * `OGA_TARJETA=1` mide además, en el aire, **con la tarjeta del avión
 * abierta**: quieta —que es como está casi siempre: no se repinta si nada
 * cambia— y girándola con el dedo, que es su peor caso, pintando a cada
 * fotograma. Es un segundo dibujo en otro contexto, y la regla de AGENTS.md
 * es medirlo antes de darlo por bueno. Ver `ui/visor-del-avion.ts`.
 *
 * ## Y con la ilustración de la historia puesta
 *
 * `OGA_HISTORIA=1` mide además, en el aire y en el mismo sitio que «aire»,
 * **con la ilustración de la historia de la ventanilla abierta**: la ventana de
 * cristal al lado del cuadro, o la placa en las avionetas. Es una imagen y un
 * marco encima del mundo, sin desenfoque, y la regla es la misma: se mide.
 * Ver `ui/ventana-de-historia.ts`.
 *
 * ## Y con la tormenta a la vista
 *
 * `OGA_TORMENTA=1` vuela el ejercicio de la tormenta —con el JAZ 90 si no se
 * dice otro avión, que el ejercicio pide radar— y mide en cuatro sitios en vez
 * de los de siempre: al empezar, con el cumulonimbo a cuarenta millas
 * (`lejos`); a veinticinco kilómetros, llenando el cuadro (`cerca`); en el
 * mismo sitio con la nube escondida (`sinNube`), que es lo que dice cuánto
 * cuesta ella; y dentro, con el agua y la niebla (`dentro`). Ver
 * `world/cumulonimbo.ts`.
 *
 * ## Y solo a cuatro, y con el arranque de una tablet
 *
 * `OGA_APRIETES=4` mide solo a esas veces (lista con comas): la foto entera de
 * todos los escenarios a ×1, ×4 y ×6 son tres cuartos de hora, y lo que se
 * exige es el ×4. `OGA_ARRANQUE_APRIETE=4` estrangula además **el arranque**,
 * desde que se pide la página hasta el primer cuadro con el juego en marcha,
 * que es lo que espera quien abre el juego en la tablet; y escribe las migas
 * del arranque (`__arranque` en `main.ts`) para ver dónde se va. Sin estrangular
 * el arranque, Barajas y Asunción salían casi iguales y en una tablet uno
 * tardaba el doble que el otro. Con `OGA_JSON=<fichero>` deja además las filas
 * en crudo, para hacer la tabla sin copiar a mano.
 *
 * ## Y Teno con el helicóptero
 *
 * `OGA_MISION=teno` (con `OGA_AVION=super-puma`) carga la misión y mide un
 * sitio más, **llegando al faro**: a cien metros del suelo y a un kilómetro de
 * él, de frente, que es donde se juntan el faro, la gente, los acantilados y el
 * mar. Ver `TENO` en `content/missions.ts`.
 *
 * ## Y con el arco de agua delante
 *
 * `OGA_ARCO=1` mide además, en el puesto, **con el arco de agua puesto a
 * cuarenta metros por delante del avión** y el agua corriendo: los camiones del
 * campo y sus chorros, que es lo que se dibuja cuando sale. Y justo después, en
 * el mismo sitio, **sin él** (`sinArco`): entre el puesto y el arco el mundo
 * sigue bajando lo que le falta, y la diferencia que es el arco y nada más es la
 * de esas dos. Sin el arco el juego no dibuja nada de él: el puesto de siempre
 * lo dice. Ver `world/arco-de-agua.ts`.
 *
 * ## Y solo un sitio, con su perfil
 *
 * `OGA_SITIOS=crucero` mide solo esos sitios (lista con comas), para repetir
 * muchas cargas de uno sin pagar los demás. Y `OGA_PERFIL=<prefijo>` saca un
 * **perfil de CPU** de cada medida —el `Profiler` de CDP, muestreando cada
 * cien microsegundos, u `OGA_PERFIL_CADA`— y lo deja en
 * `<prefijo>-<n>-<escenario>-<sitio>-x<veces>.cpuprofile` (n, la carga: el
 * mismo escenario se puede pedir varias veces), que abre Chrome en
 * Rendimiento y lee `scripts/leer-perfil.mjs`. Sirve para contestar *qué* se
 * lleva el tiempo de una tirada mala sin suponerlo.
 *
 * Cada medida apunta además **cómo estaba el avión** —dónde, a qué altura,
 * si había percance, las cuentas de la onda de montaña y las lenticulares
 * puestas—, para separar una tirada mala de una buena por algo más que el
 * número.
 *
 * ## Y un solo bucle
 *
 * Cada medida cuenta **cuántas veces se llama la misma función en un mismo
 * refresco de pantalla**, y más de una es un ✗ a cualquier apriete. Con viento
 * fuerte de través, Tenerife Norte iba al doble de lo que cuesta (puesto a ×1
 * en 4,6 ms frente a 2,5 con veinte nudos, la misma CPU, la misma escena):
 * la tarjeta del tiempo, abierta por el juego desde dentro del fotograma,
 * paraba el bucle de three.js desde dentro, la cadena de refrescos seguía
 * viva, y al salir igual se arrancaba otra al lado. Dos bucles, cada
 * fotograma hecho dos veces; el perfil no lo dice, porque reparte el doble
 * por igual entre todo. Ver `Bucle` en `src/bucle.ts`.
 *
 * Y lo mismo con **un material que cambia de versión en cada cuadro**: three
 * vuelve a mirar en cada uno qué programa le toca. Lo hacía todo lo
 * transparente de doble cara, que three pinta en dos pasadas y marca como
 * cambiado dos veces por fotograma: los letreros de las calles, la sombra
 * del avión, una zona del cielo, el número de la pista. Ver `UNA_PASADA` en
 * `src/world/una-pasada.ts`.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { EN_MARCHA, gasQueSostiene, loDelMotor, ponerEnMarcha, vigilarElMotor } from "./motor-del-banco.mjs";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5281);
const ESCENARIOS = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["yvytu-rape", "pettirossi", "tenerife-norte"];

/** Cuánto se estrangula la CPU, y qué aparato es cada cosa. */
const TODOS_LOS_APRIETES = [
  { veces: 1, nombre: "esta máquina" },
  { veces: 4, nombre: "tablet de gama media" },
  { veces: 6, nombre: "tablet vieja" },
];
const APRIETES = process.env.OGA_APRIETES
  ? TODOS_LOS_APRIETES.filter((a) => process.env.OGA_APRIETES.split(",").map(Number).includes(a.veces))
  : TODOS_LOS_APRIETES;
/** Cuánto se estrangula el arranque; 1 es sin estrangular, como siempre. */
const APRIETE_DEL_ARRANQUE = Number(process.env.OGA_ARRANQUE_APRIETE ?? 1);
const MISION = process.env.OGA_MISION ?? "";
/** Solo estos sitios, si se piden; todos los que tocan si no. */
const SITIOS = process.env.OGA_SITIOS ? process.env.OGA_SITIOS.split(",") : null;
/** El prefijo de los perfiles de CPU, si se piden. */
const PERFIL = process.env.OGA_PERFIL ?? "";
/** Cada cuánto muestrea el perfil, µs: más fino estorba más a lo que mide. */
const PERFIL_CADA = Number(process.env.OGA_PERFIL_CADA ?? 100);
/** El faro de Teno, el de `content/missions.ts`. */
const FARO_DE_TENO = { x: -56863.6, z: 15668.9 };
/**
 * **Y la niebla de Encarnación** (`OGA_MISION=la-niebla`, #29): la pista que
 * tapa, `ENCARNACION_DESDE_ASUNCION` en `content/missions.ts`. Se mide llegando,
 * a seis kilómetros y trescientos metros sobre el suelo, de frente: la manta
 * entera delante, que es donde más ocupa en la pantalla.
 */
const NIEBLA_DE_ENCARNACION = { x: 167750, z: 220927 };

/** Lo que se exige a cuatro veces: treinta fotogramas por segundo. */
const CUADRO_MAXIMO = 33.3;

/**
 * La hora del vuelo: las cuatro de la tarde, salvo que se pida otra con
 * `OGA_HORA`. De noche se dibujan cosas que de día no —las estrellas, la Luna,
 * la Vía Láctea— y lo que cuestan solo se ve midiendo de noche. Y con
 * `OGA_FECHA=AAAA-MM-DD`, la noche de ese día: con luna llena o sin luna.
 */
const HORA = Number(process.env.OGA_HORA ?? 16);

/** Cuánto se mide en cada sitio, ms. */
const MIDE = 4000;

const server = await createServer({
  root: process.cwd(),
  // Con el puerto pedido a mano, ése o ninguno: medir en el servidor de otro no vale.
  server: { port: PUERTO, hmr: false, strictPort: !!process.env.OGA_PUERTO },
});
await server.listen();
const BASE = baseDe(server, PUERTO);
/*
 * **Con las gafas de física puestas** (`OGA_FISICA=1`, #40): la cuña y las
 * flechas, que solo existen con el modelo que calcula fuerzas, así que se mide
 * en Taguató —las cuatro flechas, lo más caro— si no se pide otro tramo con
 * `OGA_TRAMO`. Para el antes, el mismo tramo sin ellas: `OGA_TRAMO=taguato`.
 */
const CON_FISICA = process.env.OGA_FISICA === "1";
const TRAMO = process.env.OGA_TRAMO ?? (CON_FISICA ? "taguato" : "guyrami");
const CON_GPU = process.env.OGA_GPU === "1";
const CON_TARJETA = process.env.OGA_TARJETA === "1";
const CON_HISTORIA = process.env.OGA_HISTORIA === "1";
const CON_TORMENTA = process.env.OGA_TORMENTA === "1";
const CON_ARCO = process.env.OGA_ARCO === "1";
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  /*
   * **Sin techo de sesenta**, que si no se mide el techo y no el juego.
   *
   * Con la sincronía vertical puesta, el navegador espera al monitor y todos
   * los cuadros salen a 16,7 ms exactos aunque el trabajo de cada uno sean
   * dos milisegundos: el banco decía «sesenta» hasta con la CPU estrangulada
   * seis veces, que es tanto como no medir. Quitándola, el intervalo entre
   * cuadros vuelve a ser lo que cuesta hacerlos.
   */
  args: [
    ...(CON_GPU
      ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
      : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"]),
    "--disable-gpu-vsync",
    "--disable-frame-rate-limit",
  ],
});

const filas = [];
/** Cómo fue el motor en cada escenario, volando. Ver `motor-del-banco.mjs`. */
const motores = [];
/** Qué tarjeta contestó, para saber qué se ha medido. */
let tarjeta = "";

for (const [carga, escenario] of ESCENARIOS.entries()) {
  let vigilado = false;
  const page = await navegador.newPage({
    viewport: { width: 1280, height: 720 },
  });
  await page.addInitScript(() => {
    localStorage.setItem("oga-veve:teclas-vistas", "1");
    /*
     * **Cuántos bucles**: cuántas veces se llama la misma función en un mismo
     * refresco. Todas las de un refresco reciben la misma marca de tiempo; la
     * que se vuelve a pedir a sí misma cae en el siguiente. Se guarda lo más
     * repetido de cada refresco y cuenta la mediana: un bucle doble se repite
     * en todos, y una función suelta pedida dos veces en un mismo refresco
     * —eso pasa, y no cuesta— en uno. Y quién se repite, para buscarlo. Ver
     * «Y un solo bucle» arriba.
     */
    const pedir = window.requestAnimationFrame.bind(window);
    const veces = new Map();
    let marca = -1;
    let lomas = 0;
    const sonda = { porRefresco: [], quien: {} };
    globalThis.__bucles = sonda;
    window.requestAnimationFrame = (cb) =>
      pedir((t) => {
        if (t !== marca) {
          if (marca >= 0) sonda.porRefresco.push(lomas);
          marca = t;
          veces.clear();
          lomas = 0;
        }
        const n = (veces.get(cb) ?? 0) + 1;
        veces.set(cb, n);
        if (n > lomas) lomas = n;
        if (n === 2) {
          const k = cb.name || "(anónima)";
          sonda.quien[k] = (sonda.quien[k] ?? 0) + 1;
        }
        return cb(t);
      });
  });
  const cdp = await page.context().newCDPSession(page);
  /*
   * **Lo que se baja, contado por la red**: fotos, teselas y todo lo demás.
   * Con las teselas de ortofoto (punto 166), «cuánto pesa» depende de dónde
   * se mire, así que se cuenta lo que de verdad llega y no lo que hay en el
   * servidor.
   */
  const bajado = { total: 0, teselas: 0, nTeselas: 0, fotos: 0 };
  page.on("response", async (r) => {
    const u = r.url();
    const largo =
      Number(r.headers()["content-length"] ?? 0) ||
      (await r.body().catch(() => Buffer.alloc(0))).length;
    bajado.total += largo;
    if (u.includes("/teselas/") && /\.jpg(\?|$)/.test(u)) {
      bajado.teselas += largo;
      bajado.nTeselas++;
    } else if (u.includes("/ortho/") && /\.jpg(\?|$)/.test(u)) bajado.fotos += largo;
  });
  if (APRIETE_DEL_ARRANQUE !== 1)
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: APRIETE_DEL_ARRANQUE });
  const t0 = Date.now();
  await page.goto(
    `${BASE}/?escenario=${escenario}&hora=${HORA}&leccion=despegue&tramo=${TRAMO}` +
      (process.env.OGA_FECHA ? `&fecha=${process.env.OGA_FECHA}` : "") +
      (process.env.OGA_AVION
        ? `&avion=${process.env.OGA_AVION}`
        : CON_TORMENTA
          ? "&avion=jaz-90"
          : "") +
      (CON_TORMENTA ? "&ejercicio=tormenta" : "") +
      (MISION ? `&mision=${MISION}` : "") +
      /*
       * Sin parte pedido, el tiempo de casa y no el del día: con el proxy del
       * `.env`, el 5-oct-2026 Los Rodeos daba OVC003, la tarjeta del tiempo
       * salía sola en el puesto a proponer no salir, el juego quedaba
       * congelado detrás y el banco medía 1.111 fps de una escena quieta en
       * el puesto, en el aire y en crucero. Ver `verificar-despegue.mjs`.
       */
      (process.env.OGA_METAR
        ? `&metar=${encodeURIComponent(process.env.OGA_METAR)}`
        : process.env.OGA_METEO_DE_VERDAD
          ? "&meteo=verdad"
          : "&meteo="),
  );
  await page.waitForFunction(() => !!globalThis.__oga?.estado, null, {
    timeout: 60000 * APRIETE_DEL_ARRANQUE,
  });
  /*
   * Hasta poder jugar, s: el tiempo de carga que se nota. **Hasta el primer
   * cuadro dibujado con el juego ya creado**, contado por el reloj de la
   * página desde que se pidió: `__oga` aparece al crear el juego, y lo que se
   * toca es el cuadro que viene detrás.
   */
  const { arranque, migas } = await page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return { arranque: performance.now() / 1000, migas: globalThis.__arranque ?? [] };
  }).catch(() => ({ arranque: (Date.now() - t0) / 1000, migas: [] }));
  if (APRIETE_DEL_ARRANQUE !== 1) {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    console.log(`  ${escenario}: arranque ×${APRIETE_DEL_ARRANQUE} ${arranque.toFixed(1)} s · ${migas.join(" · ")}`);
  }
  await page.waitForTimeout(14000);
  /*
   * **La tarjeta del tiempo, si sale sola**: con viento fuerte de través a la
   * pista, el juego la abre en el puesto y para el mundo hasta que se decide.
   * Sin contestarla el banco medía una escena quieta y la daba por buena: 0,4
   * ms por cuadro, con Tenerife Norte a cuarenta nudos (H254) y Asunción a
   * veinte y a veinticinco (H257), justo los partes que había que medir. Se
   * sale igual, como en `ver-ondas.mjs`, y se dice con sus motivos. Y se
   * vuelve a mirar antes de cada medida, porque colocar el avión puede
   * abrirla otra vez.
   */
  const salirSiLaTarjeta = async () => {
    const motivos = await page.evaluate(() => {
      const salgo = document.querySelector('[data-parte-accion="salir-igual"]');
      if (!salgo || salgo.getClientRects().length === 0) return null;
      const m = (globalThis.__oga.antesDeVolar?.()?.motivos ?? []).map(
        (x) => `${x.motivo} en la ${x.papel}`,
      );
      salgo.click();
      return m;
    });
    if (!motivos) return;
    console.log(
      `  (la tarjeta del tiempo salió sola: ${motivos.join(", ") || "sin motivo dicho"}; se sale igual)`,
    );
    await page.waitForTimeout(1000);
  };
  await salirSiLaTarjeta();

  if (!tarjeta) tarjeta = await page.evaluate(() => {
    const gl = globalThis.__oga.pintor().getContext();
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "sin nombre";
  });
  /*
   * **Y desde la vista que se pida**: con `OGA_VISTA=cockpit`, desde el
   * asiento. Lo que cuesta la cabina —el parabrisas, el guardasol, los
   * relojes— solo se dibuja ahí, y medido desde la persecución sale gratis.
   */
  if (process.env.OGA_VISTA) {
    const puesta = await page.evaluate(
      (v) => globalThis.__oga.ponerVista(v),
      process.env.OGA_VISTA,
    );
    if (puesta !== process.env.OGA_VISTA)
      console.log(`  ✗ la vista ${process.env.OGA_VISTA} no se pudo poner: ${puesta}`);
    await page.waitForTimeout(1500);
  }
  if (CON_FISICA) {
    const hay = await page.evaluate(() => globalThis.__oga.gafasDeFisica(true));
    if (!hay) console.log(`  ✗ no hay gafas de física en el tramo ${TRAMO}`);
    await page.waitForTimeout(500);
  }
  const hayBandadas = await page.evaluate(
    () => typeof globalThis.__oga.mirarLaBandada === "function",
  );
  const hayCapa = await page.evaluate(
    () => !!globalThis.__oga.capaDeNubes?.(),
  );
  /*
   * **Con la tormenta, sus cuatro sitios**: donde se la ve, de lejos y de
   * cerca; de cerca sin ella, para restar; y dentro. Se vuelve a poner el
   * avión antes de cada medida, que vuela: dentro, en siete segundos ya
   * habría salido.
   */
  const dondeLaTormenta = (sitio) =>
    page.evaluate((cual) => {
      const o = globalThis.__oga;
      const t = o.tormenta();
      if (!t) return false;
      const s = o.estado();
      const altura = o.suelo(t.celda.x, t.celda.z) + 6000;
      if (cual === "lejos") {
        o.reiniciar();
        return true;
      }
      const d = cual === "dentro" ? 1500 : 25000;
      const rumbo = Math.atan2(t.celda.x - s.position.x, -(t.celda.z - s.position.z));
      o.colocar(t.celda.x - Math.sin(rumbo) * d, altura, t.celda.z + Math.cos(rumbo) * d, 200, rumbo);
      o.verLaTormenta(cual !== "sinNube");
      o.pilotoAutomatico?.(true);
      return true;
    }, sitio);
  for (const sitio of CON_TORMENTA ? ["lejos", "cerca", "sinNube", "dentro"] : [
    "puesto",
    // El arco de agua, en el mismo puesto y justo después. Ver «Y con el arco de agua delante».
    ...(CON_ARCO ? ["arco", "sinArco"] : []),
    "aire",
    /*
     * **Y en crucero**, a tres mil metros sobre el campo: es donde más isla
     * cabe en el cuadro y donde la ortofoto por teselas tiene más que pintar.
     * Ver `world/teselas-de-ortofoto.ts`.
     */
    "crucero",
    /*
     * **La tarjeta justo después del aire, en el mismo sitio**, para que la
     * diferencia sea la tarjeta y nada más. Medida al final, detrás de la
     * nube y de la bandada, salía a 45 ms contra los 22 del aire... y la
     * bandada, sin tarjeta, a 42: lo que se medía era el orden.
     */
    ...(CON_TARJETA ? ["tarjeta", "girando"] : []),
    /*
     * **La ilustración de la historia, también justo después del aire**, por
     * lo mismo: que la diferencia sea la ilustración.
     */
    ...(CON_HISTORIA ? ["historia"] : []),
    ...(hayCapa ? ["nube"] : []),
    ...(hayBandadas ? ["bandada"] : []),
    ...(MISION === "teno" ? ["teno"] : []),
    ...(MISION === "la-niebla" ? ["niebla"] : []),
  ].filter((s) => !SITIOS || SITIOS.includes(s))) {
    const deLaTormenta = ["lejos", "cerca", "sinNube", "dentro"].includes(sitio);
    /*
     * **En el aire, con el motor en marcha** (H99): se medía un avión que
     * planeaba —y «en crucero», uno con el automático guardando la altura sin
     * motor hasta perder la velocidad—. Los relojes, el sonido y las hélices que
     * no giran también son coste. «lejos», que es el ejercicio de la tormenta
     * recién empezado, se queda como lo deja el juego; y como reiniciar apaga,
     * se pone en cada sitio. El helicóptero del faro no pasa por aquí.
     */
    // El arco, solo en su sitio: puesto antes de medirlo y quitado al seguir.
    if (CON_ARCO && sitio !== "arco") await page.evaluate(() => globalThis.__oga.arcoDeAgua?.(null));
    if (sitio !== "puesto" && sitio !== "arco" && sitio !== "sinArco" && sitio !== "lejos" && MISION !== "teno") {
      await ponerEnMarcha(page);
      if (!vigilado) await vigilarElMotor(page);
      vigilado = true;
    }
    if (deLaTormenta) {
      if (!(await dondeLaTormenta(sitio))) {
        console.log(`  ✗ ${escenario}: sin tormenta que medir`);
        continue;
      }
      await page.waitForTimeout(2500);
    }
    /*
     * **El peor caso de las aves**: la bandada que más aves lleva, de frente
     * y a su altura. Se vuelve a plantar el avión antes de cada medida,
     * porque vuela: a los cinco segundos ya la habría pasado.
     */
    const aLaBandada = () =>
      page.evaluate(() => globalThis.__oga.mirarLaBandada(700, "mayor"));
    if (sitio === "bandada" && !(await aLaBandada())) continue;
    if (sitio === "nube") {
      // A media capa sobre el campo, con el automático guardando la altura.
      await page.evaluate(() => {
        const o = globalThis.__oga;
        const c = o.capaDeNubes();
        const r = o.pista();
        const y = (c.base + c.techo) / 2;
        o.colocar(r.x, y, r.z, 70, 0);
        o.ponerVentanillaAlt?.(y / 0.3048);
        o.pilotoAutomatico(true);
      });
      await page.waitForTimeout(1500);
    }
    if (sitio === "tarjeta") {
      // En el aire otra vez, y la tarjeta abierta como al tocar la placa.
      await page.evaluate(() => {
        const o = globalThis.__oga;
        const r = o.pista();
        o.colocar(r.x, o.suelo(r.x, r.z) + 250, r.z, 30);
        if (!o.tarjetaDelAvion().abierta) o.alternarTarjeta();
      });
      await page.waitForFunction(
        () => !!document.querySelector("#tarjeta-avion .tav--3d"),
        null,
        { timeout: 60000 },
      );
      await page.waitForTimeout(1500);
    }
    if (sitio === "historia") {
      // En el aire otra vez, en el sitio de «aire», y la foto puesta.
      const donde = await page.evaluate(async () => {
        const o = globalThis.__oga;
        const r = o.pista();
        o.colocar(r.x, o.suelo(r.x, r.z) + 250, r.z, 30);
        o.historia("gigantes");
        await new Promise((listo) => setTimeout(listo, 1500));
        return o.historia().donde;
      });
      if (!donde) console.log(`  ✗ ${escenario}: la foto de la historia no salió en 1280×720`);
      await page.waitForTimeout(500);
    }
    if (sitio === "crucero") {
      await page.evaluate(() => {
        const o = globalThis.__oga;
        const r = o.pista();
        o.colocar(r.x, o.suelo(r.x, r.z) + 3000, r.z, 120);
        o.ponerVentanillaAlt?.((o.suelo(r.x, r.z) + 3000) / 0.3048);
        o.pilotoAutomatico?.(true);
      });
      if (vigilado) await gasQueSostiene(page);
      // Lo que haya que bajar para ese sitio, que en crucero es lo que más.
      await page.waitForTimeout(8000);
    }
    /*
     * **Llegando al faro de Teno**, de frente y a cien metros del suelo. Se
     * vuelve a plantar antes de cada medida, como la bandada: el helicóptero
     * sin manos se va.
     */
    const aTeno = () =>
      page.evaluate((f) => {
        const o = globalThis.__oga;
        const x = f.x + 1000;
        const z = f.z;
        o.colocar(x, o.suelo(x, z) + 100, z, 20, -Math.PI / 2);
      }, FARO_DE_TENO);
    if (sitio === "arco") {
      const camiones = await page.evaluate(() => globalThis.__oga.arcoDeAgua(40)?.camiones ?? 0);
      console.log(`  (el arco de agua, con ${camiones} camión${camiones === 1 ? "" : "es"}, a 40 m del avión)`);
      // Lo que tarda el agua en llegar al otro lado, y algo más.
      await page.waitForTimeout(4500);
    }
    if (sitio === "sinArco") await page.waitForTimeout(1500);
    if (sitio === "teno") {
      await aTeno();
      await page.waitForTimeout(3000);
    }
    const aLaNiebla = () =>
      page.evaluate((c) => {
        const o = globalThis.__oga;
        const d = Math.hypot(c.x, c.z);
        const x = c.x - (c.x / d) * 6000;
        const z = c.z - (c.z / d) * 6000;
        o.colocar(x, o.suelo(x, z) + 300, z, 50, Math.atan2(c.x - x, -(c.z - z)));
      }, NIEBLA_DE_ENCARNACION);
    if (sitio === "niebla") {
      await aLaNiebla();
      await page.waitForTimeout(3000);
    }
    if (sitio === "aire") {
      // Sobre el aeródromo y a la altura del circuito, que es donde se ve
      // todo a la vez: el aeropuerto, el pueblo y el monte.
      await page.evaluate(() => {
        const o = globalThis.__oga;
        const r = o.pista();
        o.colocar(r.x, o.suelo(r.x, r.z) + 250, r.z, 30);
      });
      await page.waitForTimeout(1500);
    }
    for (const { veces, nombre } of APRIETES) {
      if (sitio === "bandada") await aLaBandada();
      if (sitio === "teno") await aTeno();
      if (sitio === "niebla") await aLaNiebla();
      if (deLaTormenta && sitio !== "lejos") await dondeLaTormenta(sitio);
      await salirSiLaTarjeta();
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: veces });
      // Un respiro para que se estabilice antes de contar.
      await page.waitForTimeout(1200);
      if (PERFIL) {
        await cdp.send("Profiler.enable");
        await cdp.send("Profiler.setSamplingInterval", { interval: PERFIL_CADA });
        await cdp.send("Profiler.start");
      }
      const medida = await page.evaluate(async ({ ms, conGpu, girando }) => {
        const tiempos = [];
        /*
         * **Girándola con el dedo**: un dedo de mentira que aprieta en el
         * lienzo y se mueve cuatro píxeles por fotograma. Es el peor caso: la
         * tarjeta pinta a cada fotograma mientras se arrastra.
         */
        const lienzo = girando ? document.querySelector('[data-tarjeta="lienzo"]') : null;
        let x = 200;
        if (lienzo)
          lienzo.dispatchEvent(
            new PointerEvent("pointerdown", { bubbles: true, pointerId: 77, clientX: x, clientY: 200, button: 0, pointerType: "touch" }),
          );
        const antes = globalThis.__oga.tarjetaDelAvion?.().pintadas ?? 0;
        const cuentasAntes = globalThis.__oga.onda?.().cuentas ?? 0;
        if (globalThis.__bucles) {
          globalThis.__bucles.porRefresco = [];
          globalThis.__bucles.quien = {};
        }
        // La versión de cada material al empezar: la que sube en cada cuadro se recompila en cada cuadro.
        const versiones = new Map();
        globalThis.__oga.escena().traverse((o) => {
          const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
          for (const m of ms) if (!versiones.has(m)) versiones.set(m, { v: m.version, de: o.name || o.parent?.name || o.type });
        });
        /*
         * El reloj de la tarjeta: cada `render` entre dos marcas. Los
         * resultados llegan unos cuadros tarde, así que se recogen al final y
         * se descartan los que la GPU marca como no fiables (`disjoint`).
         */
        const pintor = globalThis.__oga.pintor();
        const gl = pintor.getContext();
        const ext = conGpu ? gl.getExtension("EXT_disjoint_timer_query_webgl2") : null;
        const consultas = [];
        const original = pintor.render;
        if (ext) {
          pintor.render = function (...args) {
            const q = gl.createQuery();
            gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
            try {
              return original.apply(this, args);
            } finally {
              gl.endQuery(ext.TIME_ELAPSED_EXT);
              consultas.push(q);
            }
          };
        }
        await new Promise((listo) => {
          let previo = performance.now();
          const fin = previo + ms;
          const paso = (t) => {
            tiempos.push(t - previo);
            previo = t;
            if (lienzo) {
              x += 4;
              window.dispatchEvent(
                new PointerEvent("pointermove", { pointerId: 77, clientX: x, clientY: 200, pointerType: "touch" }),
              );
            }
            if (t < fin) requestAnimationFrame(paso);
            else listo();
          };
          requestAnimationFrame(paso);
        });
        let gpu = null;
        if (ext) {
          pintor.render = original;
          // Unos cuadros más para que lleguen los últimos resultados.
          for (let i = 0; i < 6; i++) await new Promise((r) => requestAnimationFrame(r));
          const ms = [];
          const roto = gl.getParameter(ext.GPU_DISJOINT_EXT);
          for (const q of consultas) {
            if (!roto && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE))
              ms.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
            gl.deleteQuery(q);
          }
          ms.sort((a, b) => a - b);
          gpu = ms.length ? ms[Math.floor(ms.length / 2)] : null;
        }
        if (lienzo)
          window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 77, pointerType: "touch" }));
        const pintadas = (globalThis.__oga.tarjetaDelAvion?.().pintadas ?? 0) - antes;
        const recompilados = [];
        for (const [m, a] of versiones) {
          const porCuadro = (m.version - a.v) / Math.max(1, tiempos.length);
          if (porCuadro >= 1) recompilados.push(`${m.type} en ${a.de}: ${porCuadro.toFixed(1)} por cuadro`);
        }
        tiempos.sort((a, b) => a - b);
        const en = (p) => tiempos[Math.floor(tiempos.length * p)] ?? 0;
        /*
         * **La memoria de texturas**, sumada a mano: lo que ocupa en la
         * tarjeta cada textura que cuelga de un material de la escena, sin
         * contar dos veces la misma. three solo dice cuántas hay, y lo que se
         * quiere saber es cuánto pesan —una ortofoto de 3.584 de lado son
         * cincuenta megas en la tarjeta aunque baje en uno—.
         */
        const vistas = new Set();
        let bytesDeTexturas = 0;
        const mirar = (t) => {
          if (!t || !t.isTexture || vistas.has(t)) return;
          vistas.add(t);
          const img = t.image ?? {};
          const ancho = img.width ?? img.videoWidth ?? 0;
          const alto = img.height ?? img.videoHeight ?? 0;
          const capas = img.depth ?? 1;
          const conMip = t.generateMipmaps && t.minFilter !== 1006 ? 4 / 3 : 1;
          bytesDeTexturas += ancho * alto * 4 * capas * conMip;
        };
        globalThis.__oga.escena().traverse((o) => {
          const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
          for (const m of ms) {
            for (const v of Object.values(m)) mirar(v);
            for (const v of Object.values(m.userData ?? {})) mirar(v);
            for (const u of Object.values(m.uniforms ?? {})) mirar(u?.value);
          }
        });
        /*
         * **Cómo estaba el avión al acabar**, para poder separar una tirada
         * mala de una buena por algo más que el número: dónde, a qué altura,
         * hacia dónde y si había percance o fin de vuelo.
         */
        const o = globalThis.__oga;
        const st = o.estado();
        const situacion = {
          y: Math.round(st.position.y),
          sobre: Math.round(st.position.y - o.suelo(st.position.x, st.position.z)),
          rumbo: Math.round(((st.heading * 180) / Math.PI + 360) % 360),
          ias: Math.round(st.airspeed ?? 0),
          tierra: !!st.onGround,
          fase: o.fase?.() ?? null,
          percance: o.percance?.() ? String(o.percance().tipo ?? o.percance().causa ?? "sí") : null,
          fin: !!o.finDeVuelo?.(),
          // Las cuentas enteras de la onda de montaña mientras se medía, y las lenticulares puestas.
          onda: o.onda ? { listo: o.onda().listo, cuentas: o.onda().cuentas - cuentasAntes, ms: +o.onda().ultimaCuentaMs.toFixed(1) } : null,
          lenticulares: o.lenticulares?.().dibujadas ?? null,
        };
        return {
          situacion,
          // La mediana de lo más repetido de cada refresco: 1 es un solo bucle.
          bucles: (() => {
            const r = [...(globalThis.__bucles?.porRefresco ?? [])].sort((x, y) => x - y);
            return r.length ? r[Math.floor(r.length / 2)] : null;
          })(),
          repetidas: globalThis.__bucles?.quien ?? {},
          recompilados,
          texturasMB: bytesDeTexturas / 1048576,
          pintadas,
          mediana: en(0.5),
          p95: en(0.95),
          cuadros: tiempos.length,
          gpu,
          ...globalThis.__oga.coste(),
        };
      }, { ms: MIDE, conGpu: CON_GPU, girando: sitio === "girando" });
      if (PERFIL) {
        const { profile } = await cdp.send("Profiler.stop");
        const fichero = `${PERFIL}-${carga + 1}-${escenario}-${sitio}-x${veces}.cpuprofile`;
        (await import("node:fs")).writeFileSync(fichero, JSON.stringify(profile));
        console.log(`  perfil ${sitio} ×${veces}: ${fichero}`);
      }
      filas.push({
        escenario,
        sitio,
        veces,
        nombre,
        arranque,
        migas,
        bajadoMB: bajado.total / 1048576,
        teselasMB: bajado.teselas / 1048576,
        nTeselas: bajado.nTeselas,
        fotosMB: bajado.fotos / 1048576,
        ...medida,
      });
    }
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    if (sitio === "sinNube") await page.evaluate(() => globalThis.__oga.verLaTormenta(true));
    if (sitio === "historia") await page.evaluate(() => globalThis.__oga.historia(null));
    if (sitio === "girando")
      await page.evaluate(() => {
        const o = globalThis.__oga;
        if (o.tarjetaDelAvion().abierta) o.alternarTarjeta();
      });
  }
  if (vigilado) motores.push({ escenario, ...(await loDelMotor(page, { prueba: true })) });
  await page.close();
}

await navegador.close();
await server.close();

// ── El informe ────────────────────────────────────────────────────────────

console.log(`\n  rendimiento · 1280×720 · ${tarjeta}\n`);
let fallos = 0;
for (const f of filas) {
  const fps = f.mediana > 0 ? 1000 / f.mediana : 0;
  const exige = f.veces === 4;
  // Un bucle de más es un fallo a cualquier apriete: cada fotograma se hace dos veces.
  // Y un material que se recompila en cada cuadro, también.
  const bien = (!exige || f.mediana <= CUADRO_MAXIMO) && !(f.bucles > 1) && !f.recompilados?.length;
  if (!bien) fallos++;
  console.log(
    `  ${bien ? "✓" : "✗"} ${f.escenario.padEnd(15)} ${f.sitio.padEnd(8)} ` +
      `×${f.veces} ${String(Math.round(fps)).padStart(3)} fps · ` +
      `mediana ${f.mediana.toFixed(1)} ms · p95 ${f.p95.toFixed(1)} ms · ` +
      `${f.llamadas} dibujos · ${(f.triangulos / 1000).toFixed(0)}k △` +
      (f.gpu !== null && f.gpu !== undefined ? ` · GPU ${f.gpu.toFixed(2)} ms` : "") +
      (f.aves ? ` · aves ${f.aves.cerca}+${f.aves.lejos}` : "") +
      ` · texturas ${f.texturasMB.toFixed(0)} MB` +
      (f.veces === APRIETES[0].veces
        ? ` · bajado ${f.bajadoMB.toFixed(1)} MB (fotos ${f.fotosMB.toFixed(1)}, ` +
          `teselas ${f.nTeselas}: ${f.teselasMB.toFixed(1)}) · arranque${APRIETE_DEL_ARRANQUE !== 1 ? ` ×${APRIETE_DEL_ARRANQUE}` : ""} ${f.arranque.toFixed(1)} s`
        : "") +
      (f.sitio === "tarjeta" || f.sitio === "girando"
        ? ` · tarjeta ${Math.round((f.pintadas * 1000) / MIDE)}/s`
        : "") +
      (f.bucles > 1 ? ` · ${f.bucles} BUCLES (cada fotograma, ${f.bucles} veces)` : "") +
      (f.recompilados?.length ? ` · ${f.recompilados.length} MATERIALES QUE SE RECOMPILAN` : "") +
      (exige ? `  ← ${f.nombre}` : ""),
  );
  console.log(`      ${JSON.stringify({ ...f.situacion, repetidas: f.repetidas, recompilados: f.recompilados })}`);
}
// Y las filas en crudo, para hacer tablas sin copiar a mano.
if (process.env.OGA_JSON) (await import("node:fs")).writeFileSync(process.env.OGA_JSON, JSON.stringify(filas, null, 1));
for (const m of motores) {
  if (!m.ok) fallos++;
  console.log(`  ${m.ok ? "✓" : "✗"} ${m.escenario.padEnd(15)} ${EN_MARCHA}  —  ${m.detalle}`);
}
console.log(
  `\n  Se exige a ×4 (tablet de gama media): mediana ≤ ${CUADRO_MAXIMO} ms.` +
    `  ${fallos ? `${fallos} con ✗` : "todo dentro"}\n`,
);
process.exit(fallos ? 1 : 0);

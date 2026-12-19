/**
 * El vuelo entero, sin cortes: del puesto al puesto.
 *
 * Existe por una frase, y por media tarde de vídeos: «no puede ser que hagas
 * (1) y yo tenga que estar media hora entre prueba, grabación, comprobar que
 * el fallo todavía está…». Tenía razón, y el problema no era el vídeo: era que
 * **el banco no volaba**. Comprobaba trozos, colocando el avión a mano en cada
 * situación, y así se le escapa justo lo que aparece al encadenarlas: la raya
 * que desaparece en la salida, la pantalla que se queda muda medio minuto, el
 * coche que se va, los cuatro minutos de rodaje.
 *
 * ## Qué mide esto y qué no
 *
 * No mide funciones: mide **la experiencia**. Un vuelo completo con los mandos
 * de verdad —motor, gas, freno, timón, palanca— y ni un solo `colocar`. Lo que
 * se comprueba después no es si tal método devuelve tal cosa, sino si quien
 * juega se queda alguna vez sin saber qué hacer:
 *
 * - que el vuelo se pueda terminar,
 * - que el rodaje no se haga eterno, de ida y de vuelta,
 * - que la pantalla nunca se quede muda en tierra,
 * - que la raya verde no falte mientras se rueda,
 * - que al coche del sígame se le pueda seguir,
 * - que nada salte cuando no toca ni calle cuando toca.
 *
 * ## El piloto
 *
 * Es tonto a propósito: sigue la raya que el juego pinta, hace lo que la fase
 * pide y navega por la geometría de la pista. Si con eso no se puede completar
 * un vuelo, el juego no cumple lo que promete — que es exactamente la pregunta.
 *
 * Tarda lo que tarda un vuelo: unos cinco minutos de reloj. Por eso no está en
 * `npm run vuelo` con los demás, sino aparte.
 *
 * ## Esto no da el mismo número dos veces, y hay que saberlo
 *
 * El banco vuela en un navegador de verdad y en tiempo de reloj: el paso de
 * simulación depende de lo que tarde cada fotograma, así que dos ejecuciones
 * del mismo código con el mismo escenario **no dan el mismo vuelo**. Medido a
 * propósito en La Palma, cuatro veces seguidas sin tocar una línea: se tocó a
 * 0,3 · 9,9 · 5,7 y 1,2 metros del eje, y una de las cuatro cayó del lado malo
 * del listón.
 *
 * Lo que se saca de ahí: un cambio de una comprobación arriba o abajo en un
 * escenario **no dice nada**, y perseguirlo es afinar contra el ruido —se hizo,
 * y se perdieron dos vueltas del barrido en ello—. Lo que sí dice algo es un
 * fallo que se repite, uno que aparece en varios campos a la vez, o un número
 * que se mueve de escala: la toma que pasa de 150 a 320 metros, el rodaje de
 * vuelta que se dobla, el percance que sale siempre.
 *
 * Uso: `node scripts/verificar-vuelo-entero.mjs [escenario] [tramo] [veces]
 * [avion] [destino]`. Con destino, se despega en casa y se aterriza, se rueda
 * y se aparca en ese otro campo. Ver `DESTINO`.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import {
  autoplayDeVerdad,
  enUnaLinea,
  frasesOidas,
  loOido,
  oidoEnLaPagina,
  redLentaParaLasVoces,
  seSolapan,
} from "./oido.mjs";
import { fasesATiempoReal } from "./reloj-del-banco.mjs";
import { gasDelBimotorEnLaRecogida } from "./gas-de-la-recogida.mjs";
import {
  gasDelTurboheliceEnLaRecogida,
  palancaDeLaActitudDelTurbohelice,
  porLoQueAceleraElTurbohelice,
} from "./recogida-del-turbohelice.mjs";
import {
  alturaDeLaRecogidaDelManual,
  flotaElReactor,
  gasDelReactorEnLaRecogida,
  loQueTardaElMorro,
  loQueTardaLaTrayectoria,
  morroQueFaltaAlPunto,
  pideAlPuntoDeToma,
  porLoQueAceleraElReactor,
  topeDelAnguloAlRecoger,
} from "./recogida-del-reactor.mjs";
import { elEjeDeLaCarrera } from "./el-eje-de-la-carrera.mjs";
import { LEY_DEL_REACTOR, palancaDeLaFrustrada } from "./la-frustrada.mjs";
import { aguantaHastaPasarLaZona, alAirePorLarga, laTomaLargaSeFrena } from "./al-aire-por-larga.mjs";
import { muescaPorSuManiobra } from "./flaps-por-su-maniobra.mjs";
import {
  LAS_DE_ATERRIZAR_TRAS_EL_UMBRAL,
  loQuePideElCircuito,
  recuperaLaVelocidad,
} from "./el-circuito-de-su-manual.mjs";
import { laTomaQueSeDejaVolando } from "./la-toma-que-se-deja-volando.mjs";
import { libroDePermisos } from "./la-pista-de-cada-permiso.mjs";
import { pasosSinOir } from "./pasos-hablados.mjs";
import { explicacionesCaducadas, lineaDeCaducada } from "./explicaciones-caducadas.mjs";
import { colacionesDelVuelo, sinRelleno } from "./colaciones-perdidas.mjs";
import { laTorreDelVuelo } from "./torre-perdida.mjs";
import { destinoQueNoVale } from "./destino-del-banco.mjs";
import { CRUZA_ANTES_DE_LA_FINAL, faltaParaLaFinalDelPlan } from "./cruce-de-la-ruta.mjs";
import { fallosDeLaPuerta, seVaPorLaPuerta } from "./la-puerta-estabilizada.mjs";

const ESCENARIO = process.argv[2] ?? "tenerife-norte";
const TRAMO = process.argv[3] ?? "guyrami";
// Uno propio, que otro banco puede estar corriendo a la vez: `OGA_PUERTO` para otro.
const PUERTO = Number(process.env.OGA_PUERTO ?? 5289);
/*
 * Cuántas veces más deprisa va el reloj del juego. Ver `Game.acelerar`.
 *
 * Con uno se vuela en tiempo real, que es lo que hacía este banco y lo que
 * lo dejaba en ocho minutos por escenario. El juego tiene su tope y dice lo
 * que pudo poner.
 */
const VECES = Number(process.argv[4] ?? 12);
/*
 * **Y si no es un número, se dice y se para aquí.**
 *
 * El orden es `escenario tramo veces avion`, y el avión va **detrás** del
 * reloj. Equivocarse es facilísimo —`… tenerife-norte guyrami jaz-60`— y lo
 * que pasaba entonces no se parecía a un error:
 *
 *   `Number("jaz-60")` es `NaN`, así que la espera de cada vuelta es
 *   `setTimeout(NaN)`, que dispara al instante: bucle cerrado. Y el tope de
 *   pared tampoco salva, porque `Math.max(180, NaN)` **es NaN** y toda
 *   comparación con NaN es falsa. Resultado: quince minutos sin una sola
 *   línea, exactamente la misma cara que un cuelgue del juego.
 *
 * Costó una investigación entera y, peor, **contaminó otra**: un cuelgue que
 * se achacó al juego era esto. Un banco que se traga un argumento imposible y
 * se cuelga en silencio no es una regla de medir, es una trampa.
 */
if (!Number.isFinite(VECES) || VECES <= 0) {
  console.log(
    `\n  ✗ «${process.argv[4]}» no es un reloj.\n` +
      "    El orden es: escenario tramo veces avion\n" +
      "    Por ejemplo:  node scripts/verificar-vuelo-entero.mjs tenerife-norte guyrami 12 jaz-60\n",
  );
  process.exit(2);
}
/**
 * Con qué avión se vuela.
 *
 * Existe porque la flota pasó de dos aviones a cinco y **este banco solo
 * volaba el primero**. Los otros cuatro tenían sus diecisiete comprobaciones
 * de prestaciones —pérdida, planeo, carrera, los cinco modos— y ni una sola
 * que los sacara del puesto y los trajera de vuelta. Es exactamente el hueco
 * que ya tuvieron el plano y el tiempo entre los paneles: lo que no se vuela,
 * no se mide.
 *
 * Y no da igual cuál: un reactor que cruza el umbral a noventa metros por
 * segundo no cabe en las mismas pistas ni en las mismas curvas de rodaje que
 * una avioneta, y lo que este banco mide es precisamente eso.
 */
const AVION = process.argv[5] ?? "jaz-20";
// Y el avión, que tiene que existir: un identificador mal escrito volaba el
// de siempre y el parte decía el nombre equivocado. Ver `AIRCRAFT`.
if (!/^jaz-\d+$/.test(AVION)) {
  console.log(
    `\n  ✗ «${AVION}» no es un avión de la flota.\n` +
      "    El orden es: escenario tramo veces avion\n",
  );
  process.exit(2);
}
/**
 * **Y a dónde se va, si se va a otro sitio.** Quinto argumento: el
 * identificador de un campo vecino —`tenerife-norte`, por ejemplo—.
 *
 * Existe porque todo lo que este banco mide lo medía **en casa**, y el día que
 * se aterrizó en el aeropuerto de enfrente no había nadie: ni coche, ni raya,
 * ni señalero. «En el de salida sí.» El banco estaba en verde porque nunca
 * había salido del campo de salida.
 *
 * El trayecto entre islas no se vuela: son cuarenta minutos de recta que no
 * miden nada de lo que aquí importa. Se despega de verdad, se sube hasta que
 * el vuelo cuenta como vuelo, y ahí el avión se pone en final del otro campo,
 * a cuatro kilómetros y en su senda. Desde ahí es el mismo piloto que en casa:
 * aterriza, sale de la pista, sigue la raya hasta el puesto y apaga — **allí**.
 */
const DESTINO = process.argv[6] ?? null;
/**
 * **Y un crucero antes de cruzar, si se pide**: `OGA_CRUCERO=segundos`.
 *
 * El trayecto entre islas no se vuela —ver arriba— y con él se saltaba todo
 * lo que pasa en crucero: el cartel que se apaga, el servicio a bordo, el
 * anuncio del descenso, los cinturones y la orden a la tripulación de
 * prepararse para aterrizar. El guion de la cabina se quedaba en el
 * despegue y la despedida, y lo de en medio no lo medía nadie.
 *
 * Con esto el avión sube a setecientos cincuenta metros sobre el campo,
 * vuela nivelado esos segundos de juego, baja a trescientos como baja
 * cualquiera hacia su destino y **entonces** cruza a la final del otro
 * campo. Sin la variable el banco vuela como siempre.
 */
const CRUCERO_PEDIDO = Number(process.env.OGA_CRUCERO ?? 0) || 0;
/**
 * **Y el trayecto entero, si se pide**: `OGA_RUTA=1`, con destino.
 *
 * Lo de cruzar a la final del otro campo nada más subir se queda corto para
 * lo que pasa **dentro** del avión: un vuelo de El Hierro a La Gomera con el
 * JAZ 60 se jugó entero y salió «aburrido, mucho rato volando en silencio, la
 * comandante no habla», y este banco no lo podía ver porque ese rato no lo
 * volaba. Con esto se vuela el plan de verdad —subir a su nivel, seguir sus
 * puntos, bajar por su senda desde el punto de descenso— y solo se cruza a la
 * final cuando el avión ya está llegando a ella.
 *
 * Y se apunta la línea de tiempo: por dónde va el vuelo cada segundo, lo que
 * se ve por la ventanilla y quién habla, con los silencios de cada tramo. Va
 * con el reloj a ×1, que el habla va con el de pared: ver `fasesATiempoReal`.
 */
const RUTA_PEDIDA = process.env.OGA_RUTA === "1" && DESTINO !== null;
/**
 * **El silencio más largo que puede tener cada tramo**, s, con `OGA_RUTA`.
 *
 * Un hueco corto no es un fallo: una comandante de verdad habla poco y a su
 * momento, y entre frase y frase se oye el avión. Lo que no puede haber es un
 * tramo entero sin nadie. Tres minutos y pico: medido de El Hierro a La
 * Gomera, el crucero se quedó callado cinco minutos y medio seguidos, y con lo
 * que cuenta la comandante repartido por él quedan tercios de unos tres.
 */
const SILENCIO_MAXIMO = Number(process.env.OGA_SILENCIO ?? 200);
/**
 * **Y una final volada como la vuela una persona, si se pide**:
 * `OGA_BAMBOLEO=metros[,segundos]`.
 *
 * El piloto de este banco vuela la senda clavada, y así no ve lo que le pasa
 * a quien la vuela con el teclado: Enrique, con el JAZ 120 en Guyrami, iba
 * «o bajo o subo», y la torre lo mandaba al aire casi en cada final. Con esto
 * la altura que se pide en la final se aparta de la senda arriba y abajo esos
 * metros, con ese periodo —treinta segundos si no se dice—, y se pasa de un
 * lado al otro deprisa, a golpes de tecla, como una mano que corrige tarde.
 * Se apaga entre los cien y los sesenta metros sobre la pista, que es donde
 * cualquiera ya tiene la pista delante y la final asentada.
 */
const BAMBOLEO = (process.env.OGA_BAMBOLEO ?? "")
  .split(",")
  .map(Number)
  .filter((n) => Number.isFinite(n) && n > 0);
/**
 * **Y un piloto que hace lo que le dicen, y nada más, si se pide**:
 * `OGA_OBEDIENTE=1`, solo en Guyrami.
 *
 * El piloto de siempre sabe aterrizar: recoge solo, a su altura y con su
 * gas. Así el banco no veía lo que le pasa a quien hace **exactamente** lo
 * que le dicen la instructora y la tarjeta: en Guyrami la ayuda de la final
 * cortaba el gas a treinta pies, nadie pedía levantar la nariz, y el JAZ 120
 * tocaba a unos cinco metros por segundo. Quien obedece tocaba fuerte.
 *
 * Con esto, en la final el piloto lleva la senda —es lo único que se le pide
 * al niño en Guyrami: el gas lo lleva la ayuda— y en lo demás obedece:
 *
 * - **El gas no lo toca**, y si se mueve solo —la ayuda o los gases del
 *   avión—, lo deja moverse. Lo quita solo cuando se lo piden.
 * - **No recoge por su cuenta.** Cuando se lo piden, levanta la nariz un
 *   poquito —grado y medio de trayectoria— y la sostiene ahí hasta tocar,
 *   con la mano del modelo sencillo (`mandoParaSubir`), que es la que pone la
 *   trayectoria en Guyrami. Lo que el manual de Boeing pide es cabeceo, «2° -
 *   3°» —ver `flight/recogida.ts`—, y en ese modelo el cabeceo es la
 *   trayectoria más lo que se ve de palanca: medido en un banco de mesa, grado
 *   y medio de trayectoria son +2,4° de cabeceo en los dos reactores, el medio
 *   de la horquilla; dos grados eran +3,0°, el borde, y el JAZ 90 flotaba
 *   hasta los 682 m.
 * - Reacciona al instante: lo que se mide es lo que se pide, no los reflejos.
 *
 * Lo que se pide lo apunta el juego al dar la tarjeta —ver
 * `pedidosDeLaRecogida` en `game.ts`—; sin eso, como antes de existir la
 * petición, no se pide nada y no se hace nada.
 */
const OBEDIENTE = process.env.OGA_OBEDIENTE === "1";
/**
 * **Y una toma larga a propósito, si se pide**: `OGA_TOMA_LARGA=1`, en los
 * reactores (H109).
 *
 * La ida al aire por pasarse la zona (H108) solo se volaba cuando el avión
 * flotaba por su cuenta, siete tomas de cien en La Palma: en la ronda de la
 * tanda 32 salió por primera vez, rozó la pista mientras los motores cogían
 * empuje y el juego dijo «frená» tras «nos vamos al aire». Con esto, en la
 * primera aproximación el punto de la senda va a doscientos cincuenta metros
 * del final de la zona del juego (`TOMA_LARGA_SENDA_ANTES_DEL_FIN`, H131) y el de
 * la recogida, a cincuenta (`TOMA_LARGA_ANTES_DEL_FIN`):
 * el 787 en La Palma llega al final de la zona con las ruedas a un metro, como en esa ronda, y se va. Con doscientos llegaba a
 * seis y se iba limpio, sin rozar: no se veía nada. Y el que toca por su
 * cuenta, el JAZ 90, se aguanta a un metro hasta pasar la zona, con el gas de
 * la senda (H116, `aguantaHastaPasarLaZona` en `al-aire-por-larga.mjs`): con
 * el punto solo, tocaba dentro. La segunda se vuela como siempre. Lo que mide
 * es lo que pasa en esa ida, no el piloto.
 */
const TOMA_LARGA = process.env.OGA_TOMA_LARGA === "1";
/**
 * **Y uno que llega mientras esperas en la doble raya, si se pide**:
 * `OGA_LLEGA_AL_ESPERAR=1` (H116). Es lo que hace falta para ver la
 * condicional detrás del que aterriza (H115) en un vuelo entero: en las tres
 * tiradas de H115 no llegó nadie mientras se esperaba, y ni
 * `OGA_PISTA_OCUPADA` —que actúa al llegar al destino— ni `OGA_FILA_DE_SALIDA`
 * —que saca a uno que sale— lo ponen.
 *
 * Con lo que el juego ya tiene: uno de la frecuencia que no ha dicho nada
 * pasa al guion de quien llega (`traerAAterrizar` en `flight/radio.ts`), y
 * desde ahí es un vuelo como cualquiera. Se le trae **durante el rodaje de
 * ida**, no al llegar a la raya: allí la frecuencia calla y su viento en cola
 * no sonaría; y a su hora, cuando lo que te falta para la raya es lo que él
 * tarda de su viento en cola a la final (`ADELANTO_DEL_QUE_LLEGA`). Llegas a
 * la raya con él en la base o en final: la torre te retiene por él —no cabe
 * salir antes de que cruce su umbral (Doc 4444, 7.10.1)—, toca y pasa por
 * delante de ti.
 */
const LLEGA_AL_ESPERAR = process.env.OGA_LLEGA_AL_ESPERAR === "1";
/**
 * **Y uno del tráfico sentado en un puesto concreto, si se pide** (H152): `OGA_TRAFICO_EN_PUESTO=reactor@G2` le sienta
 * al empezar, de ese tipo y en ese puesto, esperando con el motor en marcha (y con el tractor enganchado si es de
 * empujar); y `OGA_TRAFICO_SALE` dice cuándo sale: `al-empezar`, o los segundos después de dejar tú la pista a la
 * vuelta (`40`, que es lo que pide ver la H148: vuelves al J1 de Tenerife Sur con él empujando del G2). Si tu puesto
 * de salida es ese mismo, se le sienta al despegar tú. Y `OGA_TRAFICO_LLEGA_A=avioneta@AG1`, la gemela: uno de ese
 * tipo viene a aterrizar al empezar y va a ese puesto. Ver `sentarTrafico`, `sacarDelPuesto` y `traerAlPuesto` en
 * `dev/sondas.ts`. Sin ellas el juego elige como siempre.
 */
const TRAFICO_PEDIDO =
  process.env.OGA_TRAFICO_EN_PUESTO || process.env.OGA_TRAFICO_LLEGA_A
    ? {
        en: process.env.OGA_TRAFICO_EN_PUESTO ?? null,
        sale: process.env.OGA_TRAFICO_SALE ?? "al-empezar",
        llegaA: process.env.OGA_TRAFICO_LLEGA_A ?? null,
      }
    : null;
if (OBEDIENTE && TRAMO !== "guyrami") {
  console.log(
    "\n  ✗ OGA_OBEDIENTE es para Guyrami: es el peldaño donde el gas lo lleva la ayuda\n" +
      "    y la nariz la pone la mano del modelo sencillo.\n",
  );
  process.exit(2);
}
if (DESTINO !== null && !/^[a-z-]+$/.test(DESTINO)) {
  console.log(`\n  ✗ «${DESTINO}» no es un campo.\n`);
  process.exit(2);
}

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false },
});
await server.listen();

/*
 * **La zona de toma, la del juego** (H108): ver «se toca en la zona de toma».
 * Se carga del propio juego con el servidor de arriba, para que no haya dos.
 */
const { finDeLaZonaDeToma } = await server.ssrLoadModule("/src/flight/toma-larga.ts");

/*
 * **Y la dirección se pregunta, no se supone.**
 *
 * El puerto estaba escrito a mano en dos sitios: al levantar el servidor y
 * al navegar. Y Vite, si el puerto está ocupado, **se muda al siguiente sin
 * decir nada** — así que el banco levantaba su servidor en el 5290 y pedía la
 * página al 5289, donde no había nadie o había el servidor del escenario
 * anterior todavía cerrándose. La página salía en blanco, el banco no
 * imprimía su línea de cuentas y el barrido lo contaba como «sin parte».
 *
 * Y esa es la firma exacta de lo que llevaba tres tiradas pasando: «sin
 * parte» en un escenario distinto cada vez, siempre al minuto y pico, y los
 * mismos escenarios pasando 24 de 24 corridos solos.
 *
 * Preguntándole al servidor por dónde escucha, el problema no puede existir.
 */
const BASE = server.resolvedUrls?.local?.[0]?.replace(/\/$/, "");
if (!BASE) throw new Error("el servidor de pruebas no dijo por dónde escucha");
if (!BASE.endsWith(`:${PUERTO}`))
  console.log(`  (el ${PUERTO} estaba ocupado: se usa ${BASE})`);

/*
 * **Y con la tarjeta de verdad, si se pide.** `OGA_GPU=1` lanza Chrome con la
 * GPU del equipo en vez de SwiftShader: para medir el vuelo da igual, pero
 * para mirar las fotos de `OGA_FOTOS` no — SwiftShader no juzga una imagen.
 */
const CON_GPU = process.env.OGA_GPU === "1";
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: CON_GPU
    ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
    : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"],
});
/*
 * **Y la pantalla y el idioma, si se piden.** `OGA_VISTA=915x412` vuela en
 * un teléfono apaisado y `OGA_IDIOMA=es-PY` en el idioma de quien juega: el
 * banco volaba siempre en una tablet y en inglés —lo que dice el navegador
 * sin cabeza—, que es justo lo que menos se parece a un niño en Paraguay con
 * el móvil de su madre.
 */
const [anchoVista, altoVista] = (process.env.OGA_VISTA ?? "1000x620")
  .split("x")
  .map(Number);
const page = await navegador.newPage({
  viewport: { width: anchoVista || 1000, height: altoVista || 620 },
  hasTouch: true,
  isMobile: true,
  ...(process.env.OGA_IDIOMA ? { locale: process.env.OGA_IDIOMA } : {}),
});
const errores = [];
page.on("pageerror", (e) => errores.push(e.message.slice(0, 160)));
await page.addInitScript(() => {
  localStorage.setItem("oga-veve:teclas-vistas", "1");
});
/*
 * **Y el oído**: lo que de verdad llega al altavoz, no lo que se pidió decir.
 * Ver `scripts/oido.mjs`. Con `OGA_COMO_EN_CASA=1`, además, las condiciones de
 * casa de Enrique: la política de autoplay de un navegador con pantalla y el
 * pack de voz bajando por una red lenta. Ver `verificar-voces-de-verdad.mjs`.
 */
const COMO_EN_CASA = process.env.OGA_COMO_EN_CASA === "1";
if (COMO_EN_CASA) {
  await page.addInitScript(autoplayDeVerdad);
  await redLentaParaLasVoces(page);
}
await page.addInitScript(oidoEnLaPagina);
/*
 * **Y la hora se fija, que si no el banco mide la hora a la que se ejecuta.**
 *
 * Desde que el cielo lleva la hora de verdad del sitio —ver `world/hora.ts`—,
 * un vuelo a las tres de la mañana y otro a mediodía no se parecen: cambia la
 * luz, se encienden las balizas y el cuadro. Eso está bien en el juego y es
 * veneno en un banco, donde dos tiradas del mismo código tienen que dar lo
 * mismo. Las cuatro de la tarde, que es la hora con la que se diseñó todo.
 */
/*
 * Y la hora y el tiempo, si se piden: `OGA_HORA=21` vuela de noche y
 * `OGA_METAR="…"` con el parte que se le dé —lluvia, niebla, viento—. Por
 * defecto, las cuatro y el tiempo de casa, que es lo que mide igual cada vez.
 */
const HORA = process.env.OGA_HORA ?? "16";
/*
 * **Y el tiempo de casa es el de casa, no el del día.**
 *
 * Sin `OGA_METAR` esto decía volar con el tiempo de casa, y en el árbol
 * principal no era verdad: allí hay un `.env` con el proxy del METAR, así que
 * el juego pedía el parte de verdad del aeropuerto y el banco volaba con el
 * tiempo que hiciera ese día. Se vio con la tormenta: en Los Rodeos, el
 * 27-sep-2026, el parte traía `-RA` —lluvia floja—, salían células en el
 * radar y la instructora pedía rodear la lluvia cinco veces en un vuelo que
 * se suponía de buen tiempo. Y en una copia sin `.env` el mismo banco no lo
 * reproducía. `&meteo=` vacío le dice al juego que no hay proxy. Para volar
 * con el parte de verdad, `OGA_METEO_DE_VERDAD=1`.
 */
const METAR = process.env.OGA_METAR
  ? `&metar=${encodeURIComponent(process.env.OGA_METAR)}`
  : process.env.OGA_METEO_DE_VERDAD
    ? "&meteo=verdad"
    : "&meteo=";
/*
 * **Y la lección, si se pide otra.** `OGA_LECCION=rodaje` para mirar con
 * `OGA_FOTOS` la lección que acaba en el punto de espera. Las comprobaciones
 * de vuelo fallarán, porque no se vuela: sirve para las fotos, no para contar.
 */
const LECCION = process.env.OGA_LECCION ?? "despegue";
/*
 * **Y el puesto del que se sale, si se pide** (H153): `OGA_PUESTO=AG4` es el `?puesto=` del juego en desarrollo. Sin
 * él, el que elige el plan. Para volar desde un puesto al que el plan no manda por esa cabecera, como la GA 2 de Los
 * Rodeos por la 12.
 */
const PUESTO = process.env.OGA_PUESTO ?? null;
/*
 * **Y la misión, si se pide**: `OGA_MISION=la-creciente` es el `?mision=` del
 * juego. Para ver una misión que acaba en otro campo con lo que lleva (la carga
 * frágil, #29); sus puntos de por medio no se cumplen si el banco salta a la
 * final del destino.
 */
const MISION = process.env.OGA_MISION ?? null;
await page.goto(
  `${BASE}/?escenario=${ESCENARIO}&hora=${HORA}&leccion=${LECCION}` +
    `&tramo=${TRAMO}&avion=${AVION}${METAR}` +
    (DESTINO ? `&destino=${DESTINO}` : "") +
    (PUESTO ? `&puesto=${PUESTO}` : "") +
    (MISION ? `&mision=${MISION}` : ""),
);
/*
 * **Y se espera a que el juego esté, no a que pasen dieciséis segundos.**
 *
 * Aquí había un `waitForTimeout(16000)` a secas y luego se usaba `__oga` como
 * si estuviera. Mientras los escenarios cargaban en diez segundos coló; en
 * cuanto un mundo pasó a trescientos kilómetros con tres islas de vecinos,
 * dejó de colar — y el banco no falla diciendo «tardó en cargar», falla con
 * un `TypeError` de una sonda que no existe todavía y el escenario sale
 * **«sin parte»**, que es la forma más cara de fallar: no dice qué pasó.
 *
 * Medido en el barrido de cierre: Encarnación y La Palma, las dos a 1,3
 * minutos y las dos con el mismo `Cannot read properties of undefined`.
 *
 * Es el mismo error de siempre en este banco —cruzar dos relojes, el de la
 * espera y el de la carga— y se arregla igual: se pregunta por lo que se
 * necesita en vez de contar segundos. Un minuto de tope, que es de sobra
 * para el escenario más gordo y poco para quedarse colgado.
 */
/*
 * Y si no arranca, **se dice**: un banco no sale nunca «sin parte».
 *
 * Reventar con una excepción de Playwright deja al barrido enseñando una
 * traza de pila donde debería haber un motivo, y el escenario cuenta como
 * «sin parte», que no distingue «el juego no cargó» de «el banco está roto».
 * Son dos averías muy distintas y una de ellas no es del juego.
 *
 * Dos minutos de tope: en esta máquina el escenario más gordo arranca en
 * veinte segundos, así que dos minutos solo se agotan si algo va mal de
 * verdad — y entonces lo que hace falta es el error de la consola, que es lo
 * único que dice por qué.
 */
/*
 * **Y cuánto tardó, siempre, no solo cuando falla.**
 *
 * Con el tope en dos minutos y un arranque normal de veinte segundos, un
 * barrido de diecisiete escenarios sacaba **un falso rojo por tirada** —y
 * siempre en otro escenario, que corrido solo pasa entero—. Con un número
 * binario «arrancó / no arrancó» eso es una moneda al aire: no se sabe si el
 * caído tardó veintidós segundos o ciento diecinueve.
 *
 * La tentación era subir el tope a cuatro minutos y llamarlo arreglado. Eso
 * es tapar el instrumento, no medirlo. Lo que hace falta es **el reparto**:
 * con el tiempo de arranque de los diecisiete en la tabla, un atípico se ve
 * como lo que es y el tope se decide con datos en vez de a ojo.
 */
const arrancoA = Date.now();
/*
 * **Y qué se quedó esperando, si no arranca.**
 *
 * Guaraní no arrancó en ciento veinte segundos otra vez, con los argumentos
 * buenos, y corrido dos veces seguidas después arrancó en 1,5 y 1,9. No se
 * reproduce a demanda, así que razonar la causa es adivinar. Lo que hace
 * falta es que la próxima vez **diga qué petición no terminó**: una promesa
 * colgada es silenciosa, pero la petición de red que la cuelga no lo es.
 */
const pendientes = new Map();
/** Lo que falla o responde con error en la carga. Ver `verificar-carteles`. */
const carga = [];
page.on("requestfailed", (r) =>
  carga.push(`falló ${r.url().replace(/^https?:\/\/[^/]+/, "")} ${r.failure()?.errorText ?? ""}`),
);
page.on("response", (r) => {
  if (r.status() >= 400)
    carga.push(`${r.status()} ${r.url().replace(/^https?:\/\/[^/]+/, "")}`);
});
page.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning")
    carga.push(`consola ${m.type()}: ${m.text().slice(0, 160)}`);
});
page.on("request", (r) => pendientes.set(r, Date.now()));
page.on("requestfinished", (r) => pendientes.delete(r));
page.on("requestfailed", (r) => pendientes.delete(r));
/*
 * Hasta dos veces: si un módulo no baja, el vigilante de `index.html` recarga
 * la página —lo que hace en la web— y esa recarga rompe la espera. Ver
 * `verificar-carteles.mjs`.
 */
let arrancoYa = false;
for (let intento = 0; intento < 2 && !arrancoYa; intento++) {
  arrancoYa = await page
    .waitForFunction(() => !!globalThis.__oga?.estado, null, {
      timeout: 120000,
    })
    .then(() => true)
    .catch(() => false);
  if (!arrancoYa && intento === 0) {
    await page.waitForLoadState("load").catch(() => {});
    if (carga.length)
      console.log(`  (la primera carga falló —${carga[0]}—; se espera la recarga)`);
  }
}
/*
 * **Y el módulo que no bajó en la primera carga, si el juego arrancó igual.**
 * Es el corte de red de Chrome (net::ERR_NETWORK_CHANGED): el vigilante de
 * `index.html` recarga y el juego sale entero, que es lo que hace en la web.
 * Ese error es de la carga que se tiró, no del juego que se vuela, así que se
 * dice y no se cuenta como fallo. Solo los de antes de arrancar: un módulo que
 * no baja volando sí es un fallo.
 */
if (arrancoYa) {
  const deLaCarga = errores.filter((e) => /Failed to fetch dynamically imported module|Importing a module script failed/.test(e));
  if (deLaCarga.length) {
    console.log(`  (la primera carga falló —${deLaCarga[0]}— y el vigilante recargó: el juego arrancó)`);
    for (const e of deLaCarga) errores.splice(errores.indexOf(e), 1);
  }
}
if (!arrancoYa) {
  console.log(
    `\n  ✗ el juego no arrancó en 120 s · ${ESCENARIO} · ${TRAMO} · ${AVION}`,
  );
  console.log(
    errores.length
      ? `    la consola dijo: ${errores.slice(0, 3).join(" | ")}`
      : "    y la consola no dijo nada: o tardó de más, o se quedó esperando un dato",
  );
  /*
   * **Y hasta dónde llegó el arranque.** La última vez no quedó ninguna
   * petición abierta: lo que esperaba no era la red. `main.ts` deja una miga
   * por etapa; la que falte es la que se quedó esperando.
   */
  const migas = await page
    .evaluate(() => globalThis.__arranque ?? null)
    .catch(() => null);
  console.log(
    migas
      ? `    el arranque llegó a: ${migas.join(" · ")}`
      : "    y no dejó ni una miga: no llegó a ejecutarse `main.ts`",
  );
  console.log(
    carga.length
      ? `    en la carga:\n      ${carga.slice(0, 12).join("\n      ")}`
      : "    y en la carga no falló nada ni respondió con error",
  );
  const colgadas = [...pendientes.entries()]
    .map(([r, desde]) => `${((Date.now() - desde) / 1000).toFixed(0)} s  ${r.url().replace(/^https?:\/\/[^/]+/, "")}`)
    .slice(0, 8);
  console.log(
    colgadas.length
      ? `    peticiones sin terminar:\n      ${colgadas.join("\n      ")}`
      : "    y ninguna petición quedó abierta: lo que espera no es la red",
  );
  await navegador.close();
  await server.close();
  process.exit(1);
}
/** Cuánto tardó el juego en estar listo, s. Ver por qué, más arriba. */
const tardoEnArrancar = (Date.now() - arrancoA) / 1000;

/*
 * **Y el destino pedido tiene que ser de este vuelo, o no se vuela** (H209).
 *
 * Con uno que no lo es, el juego toma el vecino más cercano sin decir nada, y
 * el banco volaba media hora a otro campo buscando la final del pedido, que no
 * existe en ese vuelo: no cruzaba nunca a la final de aterrizar y acababa
 * contando veinticinco rojas de un vuelo que nadie le había pedido. La lista
 * la da el juego, con su avión. Ver `destino-del-banco.mjs`.
 */
if (DESTINO) {
  const [delJuego, ruta] = await page
    .evaluate(() => [globalThis.__oga?.destinosDelVuelo?.() ?? null, globalThis.__oga?.rutaDelVuelo?.() ?? null])
    .catch(() => [null, null]);
  const motivo = delJuego
    ? destinoQueNoVale(DESTINO, delJuego, { avion: AVION, tomaria: ruta?.destino ?? null })
    : `✗ el juego no contestó a qué campos va este vuelo: no se sabe si «${DESTINO}» es uno\n  no se vuela`;
  if (motivo) {
    console.log(`\n  vuelo entero · ${ESCENARIO} → ${DESTINO} · ${TRAMO} · ${AVION}\n`);
    console.log(motivo.replace(/^/gm, "  ") + "\n");
    await navegador.close();
    await server.close();
    process.exit(2);
  }
}

// Y un respiro para que el mundo termine de posarse: el relieve y las
// ortofotos llegan con la primera tanda, pero las mallas se montan después.
await page.waitForTimeout(4000);

/*
 * **Y un clic, para que baje el pack de voz.**
 *
 * El pack se baja tras el primer gesto, como en el juego. Sin él, `cantar` no
 * encuentra grabación para «V one» y se la manda **directamente al
 * sintetizador del navegador**, saltándose la boca entera: la frase suena, pero
 * no pasa por ninguna de las cuatro bocas y por tanto no queda en ningún
 * historial. El banco daba «no canta V1» con aviones que sí la cantan, y no
 * medía en absoluto el camino que recorre la voz en el juego de verdad.
 *
 * Con el clic, un vuelo entero de este banco ejercita las grabaciones, que es
 * lo que oye quien juega.
 */
/*
 * **En un sitio donde solo haya paisaje.** Iba a (450, 300) fijo, y con el
 * cuadro subido por encima de los pedales ese punto caía en su tirador: el
 * banco bajaba el cuadro sin querer y las fotos salían con media fila de
 * esferas. Se busca en una rejilla el primer punto que sea el lienzo.
 */
const libre = await page.evaluate(() => {
  for (let fy = 0.3; fy < 0.9; fy += 0.05)
    for (let fx = 0.3; fx < 0.8; fx += 0.05) {
      const x = Math.round(innerWidth * fx);
      const y = Math.round(innerHeight * fy);
      if (document.elementFromPoint(x, y)?.id === "lienzo") return [x, y];
    }
  return [Math.round(innerWidth / 2), Math.round(innerHeight / 3)];
});
await page.mouse.click(libre[0], libre[1]);
/*
 * **Y la vista, si se pide.** `OGA_CAMARA=cockpit` vuela entero desde dentro,
 * que es lo que hace quien juega con la cabina puesta y el banco no miraba.
 */
if (process.env.OGA_CAMARA)
  await page.evaluate((v) => globalThis.__oga?.ponerVista?.(v), process.env.OGA_CAMARA);
/*
 * **Y aves en la final, seguro, si se pide.** En los peldaños de arriba una
 * final de cada dos trae una bandada y el aviso de la torre; con
 * `OGA_AVES_EN_FINAL=1` la trae esta, para poder mirarla. Ver
 * `flight/aviso-de-aves.ts`.
 */
if (process.env.OGA_AVES_EN_FINAL === "1")
  await page.evaluate(() => globalThis.__oga?.avesEnLaFinalSeguro?.());
/*
 * **Y la llegada por la otra punta, si se pide.** `OGA_OTRA_PUNTA=1` con un
 * destino aterriza allí por la cabecera contraria a la del viento, que es como
 * llegó Enrique a Fuerteventura —la 01 en uso, la toma por la 19— y como se
 * quedó sin raya, sin coche y sin señalero. La torre no te autoriza esa final
 * —no es la pista en uso—, así que lo que se mide de ella no cuenta; lo que
 * se mira es el rodaje de después. Ver `porLaOtraPunta` en `sondas.ts`.
 */
if (process.env.OGA_OTRA_PUNTA === "1" && DESTINO)
  await page.evaluate(
    (d) => globalThis.__oga?.aterrizarPorLaOtraPunta?.(d),
    DESTINO,
  );
/*
 * **Y sin instructora, si se pide**: `OGA_SIN_INSTRUCTORA=1`. Es para contar
 * lo que se dice con ella y sin ella en el mismo vuelo: la instructora solo
 * habla de seguridad, y la máquina y la torre siguen igual. Se pone por la
 * sonda, sin pasar por el grado de comandante —un banco no puede aterrizar
 * diez veces antes de volar— y sin tocar el perfil. Ver
 * `flight/sin-instructora.ts`.
 */
if (process.env.OGA_SIN_INSTRUCTORA === "1")
  await page.evaluate(() => globalThis.__oga?.sinInstructora?.(true));
/*
 * **Y lo que cuenta la comandante en el crucero, aunque no esté grabado**, si
 * se pide: `OGA_MOMENTOS=1`. Sin grabar no se pide nunca, y así no se puede
 * mirar cuándo saldría ni con quién se cruza; con esto se pide con su texto.
 * Suena con la voz del navegador o no suena, así que la comprobación de que
 * todo lo pedido sonó sale en rojo por ellas: es lo esperado. Ver
 * `momentosSinGrabarParaBanco` en `src/game.ts`.
 */
if (process.env.OGA_MOMENTOS === "1")
  await page.evaluate(() => globalThis.__oga?.momentosSinGrabar?.(true));
await page
  .waitForFunction(() => (globalThis.__oga?.voz?.().piezas ?? 0) > 0, null, {
    timeout: 60000,
  })
  .catch(() => {});
/*
 * **Y una turbulencia en el camino, si se pide**: `OGA_TURBULENCIA=prevista`
 * o `sin-avisar`, a los veinte kilómetros de despegar y durante diez. Es para
 * mirar que lo que anuncia Jazlyn pasa de verdad, y en su orden: la prevista
 * se anuncia antes de llegar; la de aire claro, cuando ya se mueve. Pide un
 * crucero —`OGA_CRUCERO`— para que dé tiempo a cruzarla. Ver
 * `flight/turbulencia-del-vuelo.ts`.
 */
/*
 * Y `OGA_TURBULENCIA=ninguna`, el aire en calma de punta a punta: la del
 * camino se sortea en cada vuelo —a veces nada, a veces un buen rato—, y para
 * medir lo que se oye en un vuelo normal con `OGA_RUTA` hace falta que dos
 * tiradas vuelen el mismo aire.
 */
const SIN_TURBULENCIA = process.env.OGA_TURBULENCIA === "ninguna";
const TURBULENCIA = SIN_TURBULENCIA ? null : (process.env.OGA_TURBULENCIA ?? null);
/*
 * Y de dónde se sabe la prevista, si se pide: `OGA_TURBULENCIA_FUENTE=pirep`
 * la hace avisar por otro avión, con la radio delante de la comandante. Ver
 * `contarElPirep` en `src/game.ts`.
 */
const FUENTE = process.env.OGA_TURBULENCIA_FUENTE ?? null;
const ZONA_PEDIDA = TURBULENCIA
  ? {
      desde: 20000,
      hasta: 30000,
      intensidad: "moderada",
      como: TURBULENCIA,
      capa: null,
      ...(FUENTE ? { fuente: FUENTE } : {}),
    }
  : null;
if (ZONA_PEDIDA)
  await page.evaluate((z) => globalThis.__oga?.ponerTurbulencia?.([z]), ZONA_PEDIDA);
if (SIN_TURBULENCIA) await page.evaluate(() => globalThis.__oga?.ponerTurbulencia?.([]));

const resultados = [];
/**
 * Cuántas veces puede decir la instructora una misma cosa en un vuelo entero.
 *
 * Cuatro es generoso a propósito: hay avisos que pertenecen legítimamente a
 * varios momentos del vuelo —se sale, se vuelve, se vuelve a entrar en final—
 * y no hay que convertir el banco en un cepo. Lo que caza es lo otro: el aviso
 * que sale ocho veces seguidas porque se rearma solo.
 */
const MAS_DE_LA_CUENTA = 4;

const comprobar = (nombre, ok, detalle, porque) =>
  resultados.push({ nombre, ok: !!ok, detalle, porque });

/**
 * Lo mismo, pero **solo si el vuelo llegó a terminar**.
 *
 * Todo lo que se mide después de aterrizar falla a la vez cuando no se llega a
 * aterrizar, y eso no son ocho defectos: es uno, contado ocho veces. Ver
 * `seQuedoSinTiempo` y el `TOPE` del presupuesto.
 *
 * No se marca en verde ni en rojo: se dice que no se midió, que es la verdad.
 * Dar por bueno lo que no se ha mirado es la otra forma de mentir con un
 * banco.
 */
const comprobarSiVolo = (nombre, ok, detalle, porque) => {
  if (seQuedoSinTiempo || seQuedoSinPared) {
    resultados.push({
      nombre,
      ok: true,
      sinMedir: true,
      detalle: "no se midió: el vuelo no llegó a terminar",
      porque,
    });
    return;
  }
  comprobar(nombre, ok, detalle, porque);
};

/**
 * Lo mismo, pero **sin misión**: con una (`OGA_MISION`), la aguja lleva a su
 * objetivo de ahora y no al campo, y el banco, que salta a la final del
 * destino, se salta los objetivos de por medio. Lo que mira adónde señala la
 * aguja no se mide entonces: se dice que no se midió.
 */
const comprobarSinMision = (nombre, ok, detalle, porque) => {
  if (process.env.OGA_MISION) {
    resultados.push({
      nombre,
      ok: true,
      sinMedir: true,
      detalle: `no se midió: con la misión ${process.env.OGA_MISION}, la aguja lleva a su objetivo`,
      porque,
    });
    return;
  }
  comprobar(nombre, ok, detalle, porque);
};

// ── El vuelo ──────────────────────────────────────────────────────────────

/*
 * **Las fotos del vuelo, si se piden.** `OGA_FOTOS=carpeta` saca una captura
 * cada vez que cambia la fase —en el puesto, rodando, en la carrera, subiendo,
 * en final, en la toma— y una cada treinta segundos de juego entre medias. Es
 * jugar el vuelo entero y mirarlo, que es como se encuentra lo que ninguna
 * comprobación sabe preguntar. Va en paralelo al piloto, que vuela dentro de
 * la página: Playwright deja hacer capturas mientras `evaluate` corre.
 */
const FOTOS = process.env.OGA_FOTOS ?? null;
let fotografiando = !!FOTOS;
const fotos = (async () => {
  if (!FOTOS) return;
  const { mkdir } = await import("node:fs/promises");
  await mkdir(FOTOS, { recursive: true });
  let ultima = "";
  let ultimaT = -Infinity;
  let n = 0;
  let ultimoDelBanco = null;
  let ultimoTractor = null;
  let ultimoTractorT = -Infinity;
  const fotografiadas = new Set();
  let relevosVistos = 0;
  let porquesVistos = 0;
  while (fotografiando) {
    await new Promise((r) => setTimeout(r, 700));
    const dato = await page
      .evaluate(() => {
        const o = globalThis.__oga;
        const s = o.estado();
        return {
          fase: o.fase() || "—",
          t: o.reloj(),
          alto: Math.round(s.heightAboveGround),
          vel: Math.round(s.airspeed * 1.944),
          aves: o.avesDelante?.() ?? null,
          tarjeta: o.tarjeta?.()?.dibujo ?? "",
          // Cuántos relevos de frecuencia van: una foto de la tira en cada uno (H174).
          relevos: (o.cantados?.() ?? []).filter((c) => c.startsWith("relevo:")).length,
          ultimoRelevo: (o.cantados?.() ?? []).filter((c) => c.startsWith("relevo:")).at(-1)?.split(" [")[0] ?? null,
          // Y la radio de hablar, con su activa y su reserva (H181).
          com: o.radioDeHablar?.() ?? null,
          // Y los porqués de la instructora que ya tocaron su hueco (H191).
          porques: (o.porques?.() ?? []).filter((p) => p.que !== "toca"),
          delBanco: globalThis.__delBanco?.estado ?? null,
          tractor: (() => {
            const r = o.inicio?.()?.remolque;
            // Y el power-back (H165), con las mismas fotos: cada cuatro segundos marcha atrás.
            return r?.alPuesto ? r.fase : r?.porPotencia ? `power-back-${r.fase}` : null;
          })(),
        };
      })
      .catch(() => null);
    if (!dato) continue;
    /*
     * Y una cuando sale la tarjeta de un sello, que dura cinco segundos y
     * entre dos fotos de fase se pierde. Ver `celebrarLosSellosSiToca`.
     */
    /*
     * Y dos de la tira de la radio en cada relevo de frecuencia (H174): la de la torre al salir y, pasado su rato a
     * la vista, la colación de quien vuela. Ver `relevoConSuCifra` en `src/game.ts`.
     */
    if (dato.relevos > relevosVistos) {
      relevosVistos = dato.relevos;
      // Y lo que dijo, en cuanto se dice: si el banco se corta, la traza ya está fuera.
      console.log(`  ${dato.t.toFixed(0)} s, ${dato.fase}: ${dato.ultimoRelevo}`);
      if (dato.com) console.log(`    COM ${dato.com.activa ?? "—"}  STBY ${dato.com.reserva ?? "—"}`);
      const base = `${FOTOS}/${String(n++).padStart(2, "0")}-${dato.t.toFixed(0)}s-relevo-${relevosVistos}`;
      await page.screenshot({ path: `${base}-torre.png` }).catch(() => {});
      await new Promise((r) => setTimeout(r, 3200));
      await page.screenshot({ path: `${base}-colacion.png` }).catch(() => {});
      continue;
    }
    /*
     * Y una foto de cada porqué de la instructora al contarse, con su tarjeta
     * a la vista (H191). Ver `contarLosPorques` en `src/game.ts`.
     */
    if (dato.porques.length > porquesVistos) {
      const p = dato.porques[porquesVistos];
      porquesVistos = dato.porques.length;
      console.log(`  ${dato.t.toFixed(0)} s, ${dato.fase}: porqué ${p.porque} (${p.que}) a ${p.altura} m`);
      await new Promise((r) => setTimeout(r, 1500));
      await page
        .screenshot({ path: `${FOTOS}/${String(n++).padStart(2, "0")}-${dato.t.toFixed(0)}s-porque-${p.porque}.png` })
        .catch(() => {});
      continue;
    }
    const sello = dato.tarjeta.startsWith("sello-") && !fotografiadas.has(dato.tarjeta);
    if (sello) {
      fotografiadas.add(dato.tarjeta);
      await page
        .screenshot({ path: `${FOTOS}/${String(n++).padStart(2, "0")}-${dato.t.toFixed(0)}s-${dato.tarjeta}.png` })
        .catch(() => {});
      continue;
    }
    /*
     * Y una cuando se pasa junto a una bandada, que en final dura segundos y
     * entre dos fotos de fase no sale nunca. Ver `avesDelante` en `sondas.ts`.
     */
    const aves = dato.aves && !fotografiadas.has(dato.aves);
    if (aves) fotografiadas.add(dato.aves);
    /*
     * Y con el del banco (H152), una cada vez que cambia lo que pasa —empieza a empujar, te paras, lo sueltan,
     * entras—, y otra desde encima de él y de ti. Ver `TRAFICO_PEDIDO`.
     */
    if (dato.delBanco && dato.delBanco !== ultimoDelBanco) {
      ultimoDelBanco = dato.delBanco;
      const base = `${FOTOS}/${String(n++).padStart(2, "0")}-${dato.t.toFixed(0)}s-banco-${dato.delBanco}`;
      await page.screenshot({ path: `${base}.png` }).catch(() => {});
      const arriba = await page
        .evaluate(() => {
          const o = globalThis.__oga;
          const q = (o.trafico?.() ?? []).find((x) => x.matricula === globalThis.__delBanco?.m);
          const tu = o.estado().position;
          if (!q) return null;
          const c = { x: (q.x + tu.x) / 2, z: (q.z + tu.z) / 2 };
          const alto = Math.max(90, Math.hypot(q.x - tu.x, q.z - tu.z) * 0.9);
          const cam = o.camaraViva().clone();
          cam.position.set(c.x, tu.y + alto, c.z + alto * 0.4);
          cam.lookAt(c.x, tu.y, c.z);
          cam.updateMatrixWorld();
          o.pintor().render(o.escena(), cam);
          return o.pintor().domElement.toDataURL("image/png");
        })
        .catch(() => null);
      if (arriba) {
        const { writeFile } = await import("node:fs/promises");
        await writeFile(`${base}-desde-encima.png`, Buffer.from(arriba.split(",")[1], "base64"));
      }
      continue;
    }
    /*
     * Y con el tractor de la llegada a la GA 2 (H159), una al engancharse, cada cuatro segundos empujando y al dejarlo,
     * y otra desde encima del avión. Y cada cuatro segundos mientras viene rodando (H163).
     */
    if (dato.tractor && (dato.tractor !== ultimoTractor || ((/empujando$/.test(dato.tractor) || dato.tractor === "llegando") && dato.t - ultimoTractorT >= 4))) {
      ultimoTractor = dato.tractor;
      ultimoTractorT = dato.t;
      const base = `${FOTOS}/${String(n++).padStart(2, "0")}-${dato.t.toFixed(0)}s-tractor-${dato.tractor}`;
      await page.screenshot({ path: `${base}.png` }).catch(() => {});
      const arriba = await page
        .evaluate(() => {
          const o = globalThis.__oga;
          const tu = o.estado().position;
          const cam = o.camaraViva().clone();
          cam.position.set(tu.x, tu.y + 45, tu.z + 18);
          cam.lookAt(tu.x, tu.y, tu.z);
          cam.updateMatrixWorld();
          o.pintor().render(o.escena(), cam);
          return o.pintor().domElement.toDataURL("image/png");
        })
        .catch(() => null);
      if (arriba) {
        const { writeFile } = await import("node:fs/promises");
        await writeFile(`${base}-desde-encima.png`, Buffer.from(arriba.split(",")[1], "base64"));
      }
      continue;
    }
    if (!aves && dato.fase === ultima && dato.t - ultimaT < 30) continue;
    ultima = dato.fase;
    ultimaT = dato.t;
    const nombre = `${String(n++).padStart(2, "0")}-${dato.t.toFixed(0)}s-${dato.fase.replace(/[^\w.-]+/g, "_")}${aves ? "-aves" : ""}.png`;
    await page.screenshot({ path: `${FOTOS}/${nombre}` }).catch(() => {});
  }
})();

/*
 * **La lista de antes de despegar, interrumpida y retomada** (H206): lo que le
 * pasa, en cuanto pasa, con su hora de juego y su fase, y lo que dice cada
 * línea. Con `OGA_FOTOS`, una foto de cada cosa: la del interfono al llamar la
 * tripulación y la de la línea marcada al retomarla. Ver
 * `src/flight/lista-interrumpida.ts`.
 */
let mirandoLaLista = true;
const laLista = (async () => {
  let hechos = 0;
  let n = 0;
  const vistos = new Set();
  while (mirandoLaLista) {
    await new Promise((r) => setTimeout(r, 250));
    const d = await page
      .evaluate(() => {
        const o = globalThis.__oga;
        return {
          t: o.reloj(),
          fase: o.fase() || "—",
          hechos: [...(o.listaDelDespegue?.()?.interrumpida ?? [])],
          cantos: (o.cantados?.() ?? []).filter((c) => /^lista interrumpida|de despegue: /.test(c)),
          tarjeta: o.tarjeta?.()?.dibujo ?? "",
        };
      })
      .catch(() => null);
    if (!d) continue;
    for (const c of d.cantos)
      if (!vistos.has(c)) {
        vistos.add(c);
        console.log(`  lista, ${d.t.toFixed(1)} s, ${d.fase}: ${c.split(" [")[0]}`);
      }
    // Una salida nueva vacía lo de la anterior.
    if (d.hechos.length < hechos) hechos = 0;
    for (const h of d.hechos.slice(hechos)) {
      console.log(`  lista, ${d.t.toFixed(1)} s, ${d.fase}: ${h} (tarjeta: ${d.tarjeta || "—"})`);
      if (!FOTOS) continue;
      await new Promise((r) => setTimeout(r, 700));
      const nombre = `${FOTOS}/lista-${String(n++).padStart(2, "0")}-${d.t.toFixed(0)}s-${h}`;
      await page.screenshot({ path: `${nombre}.png` }).catch(() => {});
      /*
       * Con `OGA_FOTOS_TELEFONO=1`, la misma tarjeta en un teléfono tumbado,
       * en el mismo instante: la pantalla cambia un segundo y vuelve.
       */
      if (process.env.OGA_FOTOS_TELEFONO !== "1") continue;
      const antes = page.viewportSize();
      await page.setViewportSize({ width: 915, height: 412 }).catch(() => {});
      await new Promise((r) => setTimeout(r, 600));
      await page.screenshot({ path: `${nombre}-telefono.png` }).catch(() => {});
      if (antes) await page.setViewportSize(antes).catch(() => {});
    }
    hechos = d.hechos.length;
  }
})();

// Ver `apuntarElAla`: la traza del ala se enciende antes de volar.
if (process.env.OGA_TRAZA_ALA)
  await page.evaluate(() => {
    globalThis.__trazaAla = [];
  });

/*
 * **Si el avión lleva pasaje, y con él megafonía.** Una avioneta no la lleva:
 * la comandante no tiene a quién hablar. Ver `conPasaje` en
 * `audio/megafonia.ts`. Decide qué fases se vuelan a tiempo real —ver
 * `scripts/reloj-del-banco.mjs`— y si se mide lo que pidió la megafonía.
 */
const conMegafonia = await page
  .evaluate(() => !!globalThis.__oga?.avion?.().conPasaje)
  .catch(() => true);
const A_TIEMPO_REAL = fasesATiempoReal(conMegafonia);

/*
 * **El gas del bimotor en la recogida, desde su módulo** (H45), para que la
 * prueba de `gas-de-la-recogida.test.mjs` vuele el mismo que este piloto. Va
 * a la página como texto: la función no toca nada de fuera. Ver `recoger`.
 */
await page.addScriptTag({
  content: `globalThis.__gasDelBimotorEnLaRecogida = ${gasDelBimotorEnLaRecogida.toString()};`,
});
/*
 * **Y la del bimotor de turbina libre, cuyo empuje tarda** (H72), por lo mismo:
 * la vuela `recogida-del-turbohelice.test.mjs`.
 */
await page.addScriptTag({
  content:
    `globalThis.__porLoQueAceleraElTurbohelice = ${porLoQueAceleraElTurbohelice.toString()};` +
    `globalThis.__palancaDeLaActitudDelTurbohelice = ${palancaDeLaActitudDelTurbohelice.toString()};` +
    `globalThis.__gasDelTurboheliceEnLaRecogida = ${gasDelTurboheliceEnLaRecogida.toString()};`,
});
/*
 * **Y lo que nota en el asiento un reactor en la recogida, desde su módulo**
 * (H46), por lo mismo: `recogida-del-reactor.test.mjs` vuela el mismo término.
 */
await page.addScriptTag({
  content:
    `globalThis.__porLoQueAceleraElReactor = ${porLoQueAceleraElReactor.toString()};` +
    // Y lo que tarda su morro, con el que se cuenta (H129).
    `globalThis.__loQueTardaElMorro = ${loQueTardaElMorro.toString()};`,
});
/*
 * **Y lo que pide un reactor para estar en la pista en su punto de toma**
 * (H53), desde el mismo módulo y por lo mismo.
 */
await page.addScriptTag({
  content: `globalThis.__pideAlPuntoDeToma = ${pideAlPuntoDeToma.toString()};`,
});
/*
 * **Y el morro que no baja de la recogida bajo el punto de toma** (H34h),
 * desde el mismo módulo y por lo mismo.
 */
await page.addScriptTag({
  content: `globalThis.__morroQueFaltaAlPunto = ${morroQueFaltaAlPunto.toString()};`,
});
/*
 * **Y el gas de un reactor en la recogida** (H55c), desde el mismo módulo y
 * por lo mismo.
 */
await page.addScriptTag({
  content: `globalThis.__gasDelReactorEnLaRecogida = ${gasDelReactorEnLaRecogida.toString()};\nglobalThis.__flotaElReactor = ${flotaElReactor.toString()};`,
});
/*
 * **Y la recogida de su manual en los reactores grandes** (H113): a qué altura
 * empieza, lo que tarda su trayectoria y el tope del ángulo mientras recoge,
 * desde el mismo módulo y por lo mismo.
 */
await page.addScriptTag({
  content: `globalThis.__alturaDeLaRecogidaDelManual = ${alturaDeLaRecogidaDelManual.toString()};\nglobalThis.__loQueTardaLaTrayectoria = ${loQueTardaLaTrayectoria.toString()};\nglobalThis.__topeDelAnguloAlRecoger = ${topeDelAnguloAlRecoger.toString()};`,
});
/*
 * **Y los pies de la carrera de despegue, desde su módulo** (H44b), que los
 * vuela también el banco de despegue y los prueba `el-eje-de-la-carrera.test.mjs`.
 */
await page.addScriptTag({
  content: `globalThis.__elEjeDeLaCarrera = ${elEjeDeLaCarrera.toString()};`,
});
/*
 * **Y la pista de cada permiso, campo a campo, desde su módulo** (H190), que lo
 * prueba `la-pista-de-cada-permiso.test.mjs`.
 */
await page.addScriptTag({
  content: `globalThis.__libroDePermisos = ${libroDePermisos.toString()};`,
});
/*
 * **Y la palanca de la frustrada, desde su módulo** (H34e), que la prueba
 * `la-frustrada.test.mjs` contra el modelo del juego; con la ley de los
 * reactores (H56b).
 */
await page.addScriptTag({
  content: `globalThis.__palancaDeLaFrustrada = ${palancaDeLaFrustrada.toString()}; globalThis.__leyDelReactor = ${JSON.stringify(LEY_DEL_REACTOR)};`,
});
/*
 * **Y si se va al aire por toma larga, desde su módulo** (H108), que lo ata a
 * la regla del juego `recogida-del-banco.test.mjs`.
 */
await page.addScriptTag({
  content: `globalThis.__alAirePorLarga = ${alAirePorLarga.toString()}; globalThis.__aguantaHastaPasarLaZona = ${aguantaHastaPasarLaZona.toString()}; globalThis.__laTomaLargaSeFrena = ${laTomaLargaSeFrena.toString()};`,
});
/*
 * **Y si se va al aire por no llegar estabilizado a la puerta, desde su
 * módulo**, que lo prueba `la-puerta-estabilizada.test.mjs`.
 */
await page.addScriptTag({
  content: `globalThis.__fallosDeLaPuerta = ${fallosDeLaPuerta.toString()}; globalThis.__seVaPorLaPuerta = ${seVaPorLaPuerta.toString()};`,
});
/*
 * **Y los flaps hasta el viento en cola, por la de maniobra de cada muesca,
 * desde su módulo** (H132), que lo mide contra la ficha
 * `flaps-por-su-maniobra.test.mjs`.
 */
await page.addScriptTag({
  content: `globalThis.__muescaPorSuManiobra = ${muescaPorSuManiobra.toString()};`,
});
/*
 * **Y con la ruta, cuándo entra el plan en su tramo final, desde su módulo**
 * (H218): se cruza antes, que la torre de allí te ve en final desde ahí. Lo
 * mide contra `enLaFinal` del juego `cruce-de-la-ruta.test.mjs`.
 */
await page.addScriptTag({
  content: `globalThis.__faltaParaLaFinalDelPlan = ${faltaParaLaFinalDelPlan.toString()}; globalThis.__cruzaAntesDeLaFinal = ${CRUZA_ANTES_DE_LA_FINAL};`,
});
/*
 * **Y el circuito con la velocidad por delante de la altura y el avión
 * configurado en su sitio, también desde su módulo** (H133), que lo mide
 * `el-circuito-de-su-manual.test.mjs`.
 */
await page.addScriptTag({
  content:
    `const LAS_DE_ATERRIZAR_TRAS_EL_UMBRAL = ${LAS_DE_ATERRIZAR_TRAS_EL_UMBRAL};` +
    `globalThis.__loQuePideElCircuito = ${loQuePideElCircuito.toString()};` +
    `globalThis.__recuperaLaVelocidad = ${recuperaLaVelocidad.toString()};`,
});

const vuelo = await page.evaluate(async ([vecesPedidas, destino, peldano, cruceroPedido, trazarCoche, aTiempoReal, pistaOcupadaPedida, bamboleo, obedienteEnElBanco, filaPedida, rutaPedida, tomaLargaPedida, llegaPedido, traficoPedido]) => {
  const o = globalThis.__oga;
  /*
   * **Y con `OGA_LLEGA_AL_ESPERAR=1`, el que llega mientras esperas** (H116):
   * cuándo se le trajo, por quién, lo que te faltaba de rodaje, y dónde
   * estaba él al llegar tú a la raya. Ver `LLEGA_AL_ESPERAR`.
   *
   * `ADELANTO_DEL_QUE_LLEGA`, s: lo que tarda de su viento en cola a la
   * entrada en final, que es como se pone esa marca (`deColaAFinal` en
   * `world/trafico.ts`: la espera más larga de la radio y su respuesta, 75 +
   * 5). Con él trayéndose a esos segundos de la raya, al llegar está en la
   * base o entrando en final, con la final por volar.
   */
  const ADELANTO_DEL_QUE_LLEGA = 80;
  /**
   * A cuántos metros de la raya se le espera si todavía no ha girado a la
   * base, y cuánto más de lo que tarda él, s, como mucho. Más de los 45 m a
   * los que el juego, parado, te da por llegado (`LLEGADA` en
   * `flight/vuelo.ts`), con lo que se tarda en frenar: parado antes, sigues
   * rodando para el plan y la torre todavía no te mira. Ver «Y si se llega a
   * la raya antes de que él gire a la base».
   */
  const ANTES_DE_LA_RAYA = 90;
  const MAS_DE_ESPERA = 60;
  const llegaAlEsperar = llegaPedido
    ? { quien: null, traido: null, faltaban: null, alLlegar: null, intentos: 0, esperado: 0, desde: null }
    : null;
  /*
   * **Y con `OGA_FILA_DE_SALIDA=1`, uno de la frecuencia sale a rodar ya**,
   * antes que tú: si llega a su doble raya antes de que llegues a la tuya,
   * va delante en la fila y tiene que salir antes; si llega después, detrás.
   * Ver `sacarARodar` en `flight/radio.ts`.
   */
  const filaPuesta = filaPedida ? (o.sacarARodar?.() ?? null) : null;
  /*
   * **Y con `OGA_TRAFICO_EN_PUESTO`, el del banco en su puesto** (H152): ver `TRAFICO_PEDIDO`. Se apunta cuándo se le
   * sentó y se le sacó, y cada segundo desde entonces, lo que hacen él y quien juega. Las fotos lo leen de
   * `__delBanco` para sacar una cada vez que cambia lo que pasa.
   */
  const delBanco = traficoPedido
    ? {
        tipo: traficoPedido.en?.split("@")[0] ?? null,
        puesto: traficoPedido.en?.split("@")[1] ?? null,
        sale: traficoPedido.sale,
        m: null,
        sentado: null,
        dejoLaPista: null,
        sacado: null,
        llega: traficoPedido.llegaA ? (o.traerAlPuesto?.(...traficoPedido.llegaA.split("@")) ?? "nadie") : null,
        estado: "",
        muestras: [],
      }
    : null;
  if (delBanco?.puesto) {
    const p = o.escenario().aerodrome?.parkingPositions?.find((q) => q.ref === delBanco.puesto);
    const tu = o.estado().position;
    // En tu puesto de salida, no: se le sienta al despegar tú.
    if (p && tu && Math.hypot(p.xy[0] - tu.x, -p.xy[1] - tu.z) > 30) {
      delBanco.m = o.sentarTrafico?.(delBanco.tipo, delBanco.puesto) ?? null;
      delBanco.sentado = delBanco.m ? 0 : null;
    }
  }
  globalThis.__delBanco = delBanco;
  /*
   * **Y con destino, otro que sale allí al llegar** (266): uno de aquella
   * frecuencia sale a rodar en cuanto se cruza a su final. En los campos de
   * una sola salida —Concepción, Pilar, Mariscal Estigarribia— su doble raya
   * está en tu salida de la pista, y la torre no le deja rodar hasta que has
   * pasado. Se mira que al dejar la pista no haya nadie parado en tu calle y
   * que la retención no pase de su red. Ver `quienDejaLaPistaPorSuRaya` en
   * `world/trafico.ts`.
   */
  let filaAlLlegar = null;
  let paradoEnTuCalle = null;
  let rodoElDeLlegar = false;
  const paradosDesde = new Map();
  /** La retención de la torre al cruzar al destino, para saber si allí retuvo a alguien. */
  let retencionAlCruzar = null;
  /*
   * **Sin órdenes de irse al aire.**
   *
   * Una de cada cuatro aproximaciones trae orden de frustrar, y el piloto de
   * este banco no sabe obedecerla: bajaba igual, se llevaba el percance de
   * pista ocupada y el vuelo se quedaba congelado a los novecientos segundos.
   * Quien comprueba esa orden es el banco de vuelo, que sí sabe. Aquí lo que
   * se mide es que un vuelo entero se pueda completar.
   */
  o.mandarFrustrar("nunca");
  // Si el campo de salida tiene torre: en una pista particular no la hay, y
  // lo que se comprueba de ella es que calle. Ver la comprobación de la torre.
  const saleConTorre = o.conFrecuencia?.() ?? true;
  /*
   * Y si el de salida o el de llegada es un AFIS, que informa y no autoriza:
   * allí lo que se oye es «pista libre», no «cleared». Ver `Aerodrome.afis`.
   */
  const saleConAfis = o.conAfis?.() ?? false;
  const aterrizaConAfis = !!destino && (o.conAfis?.(destino) ?? false);
  // La raíz de la escena, para poder mirar el coche del sígame.
  let raiz = o.aeronave().grupo;
  while (raiz.parent) raiz = raiz.parent;
  globalThis.__raiz = raiz;
  /*
   * **Los mandos se ponen por `pilotar`, no escribiendo en `controles()`.**
   *
   * Esto es lo que llevaba meses midiendo un piloto que no pilotaba. El
   * objeto de `controles()` es el del teclado, y el teclado lo **reescribe
   * entero cada fotograma**: `Input.update` devuelve alerón y palanca al
   * centro a 3,4 por segundo, así que un alerón de 0,5 escrito desde fuera se
   * queda en nada en siete centésimas de vuelo. En las trazas se ve tal cual —
   * tras escribir 0,5, tres de cada cuatro muestras leen 0,0.
   *
   * El juego tiene el gancho exactamente para esto y corre **después** del
   * teclado. Es la misma lección que ya se aprendió en el banco de rodaje —
   * «el guion le ponía timón al avión y el teclado se lo quitaba al
   * instante»— y que aquí se había vuelto a colar.
   *
   * Y no era solo que el piloto fuera flojo: **su autoridad dependía del
   * reloj**. Escribiendo una vez por vuelta del bucle, a tiempo real el mando
   * vivía un tercio del tiempo y a reloj acelerado un octavo. Un banco cuyo
   * piloto pilota distinto según lo deprisa que vaya la máquina no mide el
   * juego, se mide a sí mismo.
   */
  const c = {
    throttle: 0,
    brakes: 1,
    aileron: 0,
    elevator: 0,
    rudder: 0,
    engineOn: false,
  };
  /*
   * **Y el piloto no tira más allá de lo que aguanta el ala.**
   *
   * Con el JAZ 90 en Taguató el juego cantó «stall, stall» una treintena de
   * veces entre 181 y 190 nudos, y parecía un aviso que miraba la velocidad.
   * El registro de cantos, con el ángulo de ataque al lado, dijo lo contrario:
   * α 18,6° con la pérdida a 14,9° y 1,5 g — **pérdida de verdad**, a alta
   * velocidad, que es la que enseña que un ala entra en pérdida a cualquier
   * velocidad si se tira lo bastante. Y quien tiraba era este banco: la ley de
   * subida suma a la palanca de velocidad un empujón cuando no sube, hasta 0,5,
   * y en este avión cada décima de palanca son unos cuatro grados de ángulo.
   * Afinada con la avioneta, en un reactor es una orden de entrar en pérdida.
   *
   * Un piloto de verdad no vuela así: cede palanca antes de que suene el
   * avisador. Así que el mando se recorta aquí, en el único sitio por el que
   * pasa todo lo que el piloto pide, por encima del **sesenta y cinco por
   * ciento del ángulo de pérdida** —nueve grados y medio en el JAZ 90, lejos
   * del aviso, que suena a 12,7° limpio y a 11,1° con todo fuera— y del todo
   * si el avisador llegara a sonar. En la avioneta, que ya volaba lejos de
   * ahí, no cambia nada.
   *
   * **Y el recorte va acumulando, no es un muelle.** El primer intento
   * restaba palanca en proporción a lo que sobraba, y un recorte proporcional
   * se planta donde lo que sobra da justo la palanca que falta: el JAZ 90 se
   * quedó clavado en 12,8°, en el mismo umbral del avisador, y cantó «stall,
   * stall» treinta veces igual. Así se ceden unas centésimas cada fotograma
   * mientras sobre ángulo y se devuelven cuando no, que es lo que hace una
   * mano que nota la palanca: llega al ángulo y se queda en él.
   *
   * **Y ceder no es empujar.** La segunda versión dejaba bajar el tope hasta
   * palanca adelante y restaba en proporción a lo que sobraba: con 18° de
   * ángulo heredados, el tope se iba a −0,3 en cuatro fotogramas, el JAZ 90
   * picaba a 235 nudos y se metía en el mar desde seiscientos metros. Una
   * mano que cede suelta hasta el centro y no más, y a un ritmo que no pasa
   * de dos centésimas por fotograma.
   */
  /*
   * **Y el tope se mide contra el avisador, no contra la pérdida.** Con un
   * porcentaje del ángulo de pérdida no había número que valiera: el JAZ 90
   * limpio vuela el circuito a 8,8° —170 nudos, una g— y el avisador con
   * flaps suena a 11,1°, así que el setenta por ciento le prohibía virar y el
   * ochenta dejaba tirar por encima del aviso en final. El juego ya sabe a qué
   * ángulo suena ahora, con los flaps que lleve: dos grados menos que eso.
   *
   * **Y el tope se calcula, no se persigue.** Dos intentos de recortar
   * mirando el ángulo —en proporción y acumulando— llegaron siempre tarde:
   * con el reloj del banco acelerado, un ala de reactor a ciento noventa
   * nudos pasa del tope al aviso en cuatro fotogramas, y el recorte, al
   * soltar, dejaba al piloto del banco oscilar entre 0,02 y 0,30 de palanca y
   * cien «stall, stall». En este modelo la palanca manda ángulo de ataque: en
   * equilibrio `cm0 + cmα·α + cmδ·δ = 0`. Así que la palanca que deja el ala
   * dos grados por debajo del avisador se sabe de antemano, y de ahí no se
   * pasa: 0,20 en el JAZ 90 limpio, 0,16 con todo fuera.
   */
  const limitarElAngulo = (mandos) => {
    const s = o.estado();
    const p = o.avion?.()?.cabeceo;
    if (s.onGround || !p || !(s.stallWarningAlpha < 1)) return;
    const limite = s.stallWarningAlpha - 0.035;
    const delEquilibrio = (-p.cmAlpha * limite - p.cm0) / p.cmElevator;
    /*
     * **Y recogiendo un reactor grande, con el ángulo que aún le queda** (H113):
     * el equilibrio no llega en los cuatro segundos de una recogida, y su tope
     * le quitaba al 747 la mitad de lo que pedía para recoger a treinta pies.
     * Ver `topeDelAnguloAlRecoger` en `recogida-del-reactor.mjs`.
     *
     * **O uno de morro lento** (H141), por lo que tarda y no por su tamaño:
     * ver `recogida.morroQueTarda` en `recoger`. Antes de recoger, el de siempre.
     */
    const tope =
      recogida && (recogida.morroQueTarda ?? RECOGIDA_DEL_MANUAL)
        ? globalThis.__topeDelAnguloAlRecoger({
            tope: delEquilibrio,
            porAngulo: -p.cmAlpha / p.cmElevator,
            limite,
            alfa: s.alpha,
          })
        : delEquilibrio;
    mandos.elevator = Math.min(
      mandos.elevator,
      s.stallWarning ? 0 : Math.max(0, tope),
    );
  };
  /*
   * **El ala en el aire, cuatro veces por segundo de juego, si se pide.**
   * `OGA_TRAZA_ALA=fichero`.
   *
   * El registro de cantos dice el ángulo en el instante del «stall, stall»,
   * y con eso no se sabe si el avión iba al borde de la pérdida o si el aviso
   * saltó en una final normal: hace falta lo de antes y lo de después, y el
   * umbral al que sonaba el avisador **con los flaps que llevaba**. Se apunta
   * desde el mismo gancho por el que pilota el banco, así que lo que se lee
   * es lo que vio el modelo en ese fotograma.
   */
  const apuntarElAla = (mandos) => {
    const traza = globalThis.__trazaAla;
    if (!traza) return;
    const s = o.estado();
    if (s.onGround) return;
    const ahora = o.reloj();
    const ultima = traza[traza.length - 1];
    /*
     * Y en los últimos treinta metros, cada fotograma: la recogida dura tres o
     * cuatro segundos, y a cuatro muestras por segundo se ve el principio y el
     * toque, no lo que pasa en medio.
     */
    /*
     * Y en la frustrada de una hélice, también cada fotograma (H34e): lo que
     * se mira es el tirón, y un tirón cabe entero entre dos muestras de un
     * cuarto de segundo.
     */
    let cerca = recogida !== null || frustrada !== null;
    try {
      cerca ||= alto(s) - (suyas.tren ?? 0) < 30;
    } catch {
      // Aún sin pista a la que medir: lejos.
    }
    if (ultima && ahora - ultima.t < (cerca ? 0 : 0.25)) return;
    traza.push({
      t: +ahora.toFixed(2),
      h: Math.round(s.heightAboveGround),
      v: +s.airspeed.toFixed(1),
      // Y la indicada, nudos: la que se compara con la pérdida y la de subida.
      vi: Math.round(o.velocidadDeCabina?.() ?? 0),
      a: +s.alpha.toFixed(4),
      aw: +s.stallWarningAlpha.toFixed(4),
      w: s.stallWarning,
      st: s.stalled,
      n: +s.loadFactor.toFixed(2),
      f: +mandos.flaps.toFixed(2),
      e: +mandos.elevator.toFixed(3),
      g: +mandos.throttle.toFixed(2),
      // Y lo que da el motor, que no es el gas: tarda (ADR 0034).
      me: (() => {
        const da = o.juegoParaTrazas?.()?.flight?.gasDelMotor?.();
        return typeof da === "number" ? +da.toFixed(3) : null;
      })(),
      vy: +s.velocity.y.toFixed(2),
      /*
       * Y de eso, lo que pone el aire: el bache que el modelo sencillo suma a
       * lo que pide la palanca —ver `ponerRacha` en `flight/arcade.ts`—. Sin
       * él no se distingue una recogida floja de una ráfaga que baja.
       */
      pa: (() => {
        const aire = o.juegoParaTrazas?.()?.flight?.porElAire;
        return typeof aire === "number" ? +aire.toFixed(2) : null;
      })(),
      // Y el rumbo y la trayectoria por el suelo, en grados: si llega cruzado.
      hd: Math.round((s.heading * 180) / Math.PI),
      tr: Math.round((Math.atan2(s.velocity.x, -s.velocity.z) * 180) / Math.PI),
      // Y la senda que vuela el automático, si la hay: lo que pide y lo que
      // lleva pedido. Ver `volarLaSenda`.
      sr: senda ? +senda.ritmo.toFixed(2) : null,
      mr: memoriaDeSenda ? +memoriaDeSenda.ritmo.toFixed(2) : null,
      /*
       * **Y el lazo de dentro del automático**, para la puerta del JAZ 90
       * (#192): el morro que pide, el que lleva, lo que gira y el timón que va
       * acumulando. Sin esto, «baja a 5,4 m/s en la puerta» no dice si el
       * automático pedía bajar así o pedía otra cosa y el morro no llegaba.
       */
      mo: memoriaDeSenda ? +((memoriaDeSenda.morro * 180) / Math.PI).toFixed(2) : null,
      // Y lo que le quita o le pone el aire que sube o baja, °. Ver `porElAire`.
      ma: memoriaDeSenda ? +(((memoriaDeSenda.aire ?? 0) * 180) / Math.PI).toFixed(2) : null,
      // Y lo que le pone el ala inclinada, °. Ver `porElViraje`.
      mv: memoriaDeSenda ? +(((memoriaDeSenda.viraje ?? 0) * 180) / Math.PI).toFixed(2) : null,
      cb: +(((o.actitud?.().cabeceo ?? 0) * 180) / Math.PI).toFixed(2),
      q: +(((s.pitchRate ?? 0) * 180) / Math.PI).toFixed(2),
      mt: memoriaDeSenda ? +memoriaDeSenda.timon.toFixed(3) : null,
      /*
       * **Y lo lateral**, para el serpenteo de la final corta con el cruzado
       * racheado de Los Rodeos (#192): ±10 m de un lado al otro cada quince o
       * veinte segundos. Con el desvío y el alabeo solos no se sabe de quién
       * es: si lo pide el banco —la inclinación que pide `alRumbo`, el
       * alerón—, si lo pone el juego —el timón que suma la ayuda del peldaño,
       * que se ve en el derrape— o si es el aire —el cruzado del parte y el
       * de la racha, por separado—. El rumbo y la trayectoria van respecto a
       * la pista y con décimas: la deriva de un cruzado de once nudos a
       * setenta son nueve grados, y redondeada a grados enteros no se ve
       * cómo se mueve.
       */
      ...(() => {
        // Y en un try entero: el gancho puede llamar antes de que el resto
        // del piloto —`error`, `alabeoPedido`— esté declarado.
        try {
          const g = (rad) => +((rad * 180) / Math.PI).toFixed(1);
          let hp = null;
          try {
            hp = (pistaAhora().heading * Math.PI) / 180;
          } catch {
            // Aún sin pista: sin lo que va respecto a ella.
          }
          const tray = Math.atan2(s.velocity.x, -s.velocity.z);
          const fdm = o.juegoParaTrazas?.()?.flight;
          // El viento va a donde va el aire; de lado respecto a la pista,
          // positivo empujando a la derecha del rumbo de pista.
          const deLado = (v) =>
            v && hp !== null ? +(v.x * Math.cos(hp) + v.z * Math.sin(hp)).toFixed(2) : null;
          const deCara = (v) =>
            v && hp !== null ? +(-(v.x * Math.sin(hp) - v.z * Math.cos(hp))).toFixed(2) : null;
          return {
            hr: hp !== null ? g(error(s.heading, hp)) : null,
            trr: hp !== null ? g(error(tray, hp)) : null,
            dr: g(error(tray, s.heading)),
            bq: alabeoPedido !== null ? g(alabeoPedido) : null,
            alf: g(o.actitud?.().alabeo ?? 0),
            ai: +mandos.aileron.toFixed(3),
            // Y la ganancia de la mano de la final, si la lleva (H34g). Ver
            // `gananciaEnLaFinal`.
            ka: manoDeLaFinal ? +gananciaEnLaFinal(s.airspeed).toFixed(2) : null,
            ru: +(mandos.rudder ?? 0).toFixed(3),
            be: g(s.beta ?? 0),
            pr: g(s.rollRate ?? 0),
            yr: g(s.yawRate ?? 0),
            wl: deLado(fdm?.vientoDelParte),
            wh: deCara(fdm?.vientoDelParte),
            rl: deLado(fdm?.racha),
            rh: deCara(fdm?.racha),
            // Y la que sube o baja, m/s (H202): sin ella no se ve si la toma dura
            // fue una racha que hundía o una recogida que llegó tarde.
            ry: typeof fdm?.racha?.y === "number" ? +fdm.racha.y.toFixed(2) : null,
            // Y la racha de alabeo, °/s: el aire que sube por un ala y baja
            // por la otra, que el ala nota como si el avión rodara al revés.
            // Ver `ponerRacha` en `fdm.ts`.
            pg: typeof fdm?.rachaDeAlabeo === "number" ? g(fdm.rachaDeAlabeo) : null,
          };
        } catch {
          return {};
        }
      })(),
      // Y dónde: cuánto falta para el umbral, del eje, y si se recoge.
      ...(() => {
        try {
          return {
            u: Math.round(alUmbral(s)),
            x: Math.round(desvio(s)),
            r: +(alto(s) - (suyas.tren ?? 0)).toFixed(2),
            ad: aDonde,
            al: Math.round(((o.actitud?.().alabeo ?? 0) * 180) / Math.PI),
            et: etapa,
            rc: recogida ? 1 : 0,
            /*
             * **Y la recogida por dentro** (H45b): lo que pide el perfil, lo
             * que falta, lo acumulado, si se sostiene la palanca y desde
             * cuándo se recoge; y el empuje que de verdad dio el modelo en el
             * último paso, N —el gas pedido no dice si llegó—. Con esto se ve
             * si flota porque el gas no se va, porque el ala sostiene de más
             * o porque la mano tira.
             */
            ...(recogida
              ? {
                  rp: +(recogida.pide ?? 0).toFixed(2),
                  rf: +(recogida.falta ?? 0).toFixed(2),
                  ra: +(recogida.acumulado ?? 0).toFixed(3),
                  rh0: +recogida.altura.toFixed(2),
                  rsost: recogida.sostiene ? 1 : 0,
                  rfl: recogida.floto ? 1 : 0,
                  // Y si el reactor va a su punto de toma (H53).
                  rpt: recogida.alPunto ? 1 : 0,
                  // Y lo que le falta al morro bajo el punto, ° (H34h).
                  rmf: +(((recogida.morroQueFalta ?? 0) * 180) / Math.PI).toFixed(2),
                  rs: +(ahora - (recogida.empezo ?? ahora)).toFixed(2),
                }
              : {}),
            /*
             * **Y la frustrada por dentro** (H34e): desde cuándo, la actitud
             * que pide su ley, lo que acumula la palanca y la palanca que pidió
             * el banco antes del tope de `limitarElAngulo`.
             */
            ...(frustrada
              ? {
                  fr: +(ahora - frustrada.desde).toFixed(2),
                  frr: +((frustrada.referencia * 180) / Math.PI).toFixed(2),
                  fra: +frustrada.acumulado.toFixed(3),
                  frv: frustrada.minima !== undefined ? Math.round(frustrada.minima * 1.94384) : null,
                }
              : {}),
            ep: palancaPedida === null ? null : +palancaPedida.toFixed(3),
            em: (() => {
              const e = o.juegoParaTrazas?.()?.flight?.ultimoEmpuje;
              return typeof e === "number" ? Math.round(e) : null;
            })(),
          };
        } catch {
          return {};
        }
      })(),
    });
  };
  /*
   * **Y la senda de un reactor, con el morro del piloto automático del
   * juego**, fotograma a fotograma.
   *
   * La ley de altura de este banco manda palanca en proporción al ritmo de
   * bajada que falta, y se afinó con avionetas. Volando la final de un
   * reactor a su Vref de verdad —ver `quiere` en la final— se descubrió lo
   * que tapaba ir despacio: el morro del JAZ 90 responde en un período de
   * cinco segundos y apenas amortiguado, y esa ley lo lleva de −0,3 a +0,15
   * de palanca cada cuatro segundos, con el ángulo de ataque de −9° a +11° y
   * la carga de 0,4 a 1,7 g. Medido con la traza del ala. Antes no se veía
   * porque a 0,91 de la Vref el suelo de velocidad le prohibía tirar casi
   * siempre, y eso hacía de amortiguador — a costa de ir al borde del
   * avisador.
   *
   * Un piloto de reactor no vuela así la final: la vuela con el automático
   * enganchado hasta los mínimos, o a mano con cambios de actitud de un
   * grado. El juego tiene uno con los topes de uno de verdad —carga, giro del
   * morro y alabeo; ver `flight/piloto-automatico.ts`— y se usa aquí tal
   * cual, en el gancho de cada fotograma: a diez veces por segundo su lazo de
   * cabeceo oscila con el reactor, y a sesenta va suave. El gas sigue siendo
   * el de este banco.
   */
  const { mandosPara, memoriaNueva } = await import(
    "/src/flight/piloto-automatico.ts"
  );
  /*
   * Y la flota, con lo que rueda cada avión, para el tope del alerón (H34f):
   * ver `topeDeAleronEnVuelo`. Aquí, junto a la otra espera, y no allí: una
   * espera más abajo dejaría correr los ganchos ya puestos antes de que lo de
   * después esté declarado.
   */
  const { AIRCRAFT: LA_FLOTA, aircraftById: avionPorId, propulsionDe } = await import(
    "/src/flight/aircraft.ts"
  );
  const { alabeoAFondo } = await import("/src/flight/mano.ts");
  // Y dónde acaba la zona de toma, la del juego (H108): ver `zonaDeTomaDeAhora`.
  const { finDeLaZonaDeToma: zonaDelJuego } = await import("/src/flight/toma-larga.ts");
  // Y la amortiguación de más de cada peldaño, para la mano de la final: ver
  // `gananciaEnLaFinal`.
  const { TIERS: LOS_PELDANOS, TAGUATO } = await import("/src/flight/tiers.ts");
  /** La senda que vuela el automático: altitud, su ritmo y desde cuándo. */
  let senda = null;
  /**
   * **El gas que llega al avión**, no el que pide el banco (H133): con la
   * senda en `FLCH SPD` el automático vuela con el gas quieto de cuando se
   * enganchó, y la traza decía «gas 1.0» con el JAZ 90 al ralentí.
   */
  let gasQueLlega = 0;
  let memoriaDeSenda = null;
  let relojDeSenda = null;
  /**
   * Lo que la senda sumó por el picado del suelo en este fotograma (H56): se
   * quita de la media de la palanca. Ver `palancaMedia`.
   */
  let picadoEnLaSenda = 0;
  const volarLaSenda = (mandos) => {
    const s = o.estado();
    picadoEnLaSenda = 0;
    if (!senda || s.onGround) {
      memoriaDeSenda = null;
      relojDeSenda = null;
      gasDeLaSubida = null;
      return;
    }
    const ahora = o.reloj();
    const dt =
      relojDeSenda === null
        ? 1 / 60
        : Math.max(1 / 240, Math.min(0.1, ahora - relojDeSenda));
    relojDeSenda = ahora;
    const engancha = memoriaDeSenda === null;
    if (engancha) memoriaDeSenda = memoriaNueva();
    const actitud = o.actitud();
    /*
     * **Y yendo alto, un reactor no se tira a por la senda.** El automático suma
     * al ritmo de la senda lo que falta de altura entre diez segundos, hasta 7,5
     * m/s: con cuarenta metros de más, el JAZ 110 pasaba de cuatro metros por
     * segundo a doce con todo fuera, saliendo del viraje, y ganaba treinta nudos
     * que sus flaps no aguantan. Se le pide lo que ya es la cuenta de este banco
     * para corregir —`CAIDA_MAXIMA`, un grado más que la senda— y un cuarto más
     * de holgura, y el resto de altura se va bajando detrás.
     */
    let pedida = senda.altitud + senda.ritmo * (ahora - senda.desde);
    /*
     * **Y en la final recta, alto se corrige con un punto, no con un picado.**
     *
     * El tope de arriba queda para los tramos de antes de la final; en ella,
     * con el arco del viraje dentro, va este. Ya alineado, un piloto corrige la
     * senda con unos doscientos pies por minuto de más y nunca pasa de los
     * mil, que es justo lo que mide la puerta. Con el tope del arco, el JAZ 90
     * de Los Rodeos llegó a la puerta bajando a 6,3 m/s (#192), medido con la
     * traza del ala: a 190 m de ruedas, ya en la senda, una racha lo sostuvo
     * cinco segundos —de bajar a 3,8 a no bajar— y se quedó quince metros
     * alto; el automático pidió 6 m/s, el morro bajó a −6° y al acabarse la
     * racha cayó a 11. Quince metros a mil metros de la puerta están dentro de
     * su tolerancia: se recogen en quince segundos a un metro por segundo de
     * más. Y nunca menos de nueve décimas de los mil pies por minuto, para que
     * un avión lento no pierda lo que ya podía corregir. Ver `PUERTA_BAJA`.
     */
    const enLaFinalRecta =
      etapa === "final" &&
      !aLaVista?.length &&
      elArcoHastaElEje(s).theta < (20 * Math.PI) / 180;
    /*
     * **Y en el arco del viraje a final, lo mismo que en la recta** (#192,
     * H29g). Aquí el tope era el de arriba, `CAIDA_MAXIMA` y un cuarto: 6,25
     * m/s en el JAZ 90, 1.230 pies por minuto pedidos con el ala a veinticinco
     * grados y por debajo de los mil pies. Ningún piloto de reactor vira a
     * final así: el viraje se hace con treinta grados como mucho y la
     * aproximación visual se tiene que estabilizar —en la senda y sin pasar
     * de mil pies por minuto— a los quinientos pies; alto y bajando de más es
     * la primera de las aproximaciones visuales sin estabilizar de la Flight
     * Safety Foundation (FSF ALAR, *Briefing Notes* 7.1 y 7.4). Medido con la
     * traza del ala en Los Rodeos (H29b): con 6,25 pedidos el avión llegó a
     * bajar 7,3 m/s a 28° de alabeo, al enderezar subió a 0,5 y en la puerta
     * bajaba a 5,3 de media. Y en la mesa (`h29g/arco.ts` en el scratchpad de
     * la tanda, aire quieto, 45 m alto al empezar a virar): con 6,25, el pico
     * del arco en 7,08 m/s y la peor media de cinco segundos tras enderezar en
     * 6,39; con lo de la recta, 6,05 y 4,70. Lo que el avión baja de más
     * virando, aun con 4,57 pedidos, es del automático: no compensa el ala que
     * deja de sostener al inclinarse (ADR 0027, enmienda H29g).
     */
    const enLaFinal = etapa === "final";
    const caidaQueSePide = enLaFinal
      ? Math.min(
          CAIDA_MAXIMA * 1.25,
          Math.max(porElSuelo(s) * SENDA + CORRECCION_EN_FINAL, 0.9 * MIL_PIES_POR_MINUTO),
        )
      : CAIDA_MAXIMA * 1.25;
    if (BAJA_POR_EL_ARCO || enLaFinalRecta)
      pedida = Math.max(pedida, s.position.y + (-caidaQueSePide - senda.ritmo) * 10);
    /*
     * **Subiendo, el morro a la velocidad y el gas quieto** —ver `velocidad`
     * en `sostenerLaAltura`— hasta que la altura queda a tiro: a dos segundos
     * y medio de lo que se sube, o quince metros, se captura como siempre,
     * con el ritmo hacia la altura, y la velocidad vuelve al gas. Con el gas
     * quieto también en la captura, el JAZ 90 se iba de 182 a 200 nudos
     * nivelando, y viraba al viento en cola a esa velocidad.
     *
     * **Y el gas, el que se lleva al llegar a la altura de aceleración**, que
     * ya es un despegue reducido —ver `gasSubiendo`: el empuje con el que se
     * sube a doce grados de morro a la de circuito—, y desde ahí no se mueve.
     * El empuje de subida entero de un reactor ligero no cabe en el tope de
     * morro del automático (`CABECEO_MAXIMO`, doce grados) y se va en
     * velocidad —la cuenta de `ASENTAR_LA_SUBIDA`: de 102 a 123 m/s en
     * noventa metros—. Y se probó el modo `THR` de los gases del juego, que
     * pone el empuje de una subida cómoda: el JAZ 90 llegaba a la altura de
     * aceleración subiendo a 9 m/s, más que los 5 que pide ese modo para un
     * circuito, así que cortaba el gas al ralentí mientras el morro intentaba
     * acelerar; de 165 a 146 nudos, con los flaps todavía fuera.
     */
    const conLaVelocidad =
      senda.velocidad !== null &&
      senda.velocidad !== undefined &&
      pedida - s.position.y > Math.max(15, 2.5 * s.velocity.y);
    // Y recuperando la velocidad, con el gas del banco, a fondo (H133): ver `recuperaLaVelocidad`.
    const gasQuieto = conLaVelocidad && !senda.aFondo;
    if (!gasQuieto) gasDeLaSubida = null;
    else if (gasDeLaSubida === null) gasDeLaSubida = mandos.throttle;
    const r = mandosPara(
      {
        heading: s.heading,
        alabeo: actitud.alabeo,
        cabeceo: actitud.cabeceo,
        altitud: s.position.y,
        vertical: s.velocity.y,
        velocidad: (o.velocidadDeCabina?.() ?? 0) / 1.94384,
        gas: gasQuieto ? gasDeLaSubida : mandos.throttle,
        verdadera: s.airspeed,
        ritmoDeCabeceo: s.pitchRate,
        /*
         * Lo que lleva la palanca al engancharlo, para no dar un tirón: **la
         * que llegó al avión en el último fotograma** (H57), no la que el banco
         * pide en este. Al acabarse la frustrada del JAZ 40 a los 120 m, la
         * ley de actitud de debajo pedía +0,32 —venía de −0,06— y el
         * automático cogía eso: el morro a 20°/s y 1,71 g (H34e).
         */
        timon: engancha ? (palancaQueLleva ?? mandos.elevator) : undefined,
        // Lo mismo que le da el juego. Ver `AUTORIDAD_SUFICIENTE`.
        autoridadDelTimon: o.autoridadDelTimon?.(),
        // Y lo que se amortigua solo su morro (H120): ver `AMORTIGUAMIENTO_SUFICIENTE`.
        amortiguaElMorro: o.amortiguaElMorro?.(),
        // Y el aire que sube o baja, también como en el juego: ver `porElAire`.
        subeElAire: o.subeElAire?.() ?? 0,
        // Y lo que pide el ala inclinada, también como en el juego: ver
        // `porElViraje`.
        anguloSinSustentacion: o.anguloSinSustentacion?.(),
      },
      {
        ...(conLaVelocidad
          ? {
              rumbo: null,
              altitud: pedida,
              ritmo: 0,
              velocidad: senda.velocidad,
              modo: "FLCH SPD",
              gases: null,
            }
          : {
              rumbo: null,
              altitud: pedida,
              ritmo: senda.ritmo,
              velocidad: null,
            }),
        // La de maniobra de lo que lleva, en el circuito (H133): ver `senda.minima`.
        ...(senda.minima > 0 ? { minima: senda.minima } : {}),
      },
      dt,
      memoriaDeSenda,
    );
    /*
     * **Y lo que pica el suelo, sumado** (H56): cerca del suelo la cola empuja
     * menos y el morro cae, y quien vuela la senda lo sostiene con la mano en
     * vez de esperar a que el automático lo descubra por el error. Fuera de la
     * media de la palanca (`palancaMedia`), que es la de la senda sin él: la
     * recogida se lo vuelve a sumar entero. Cero lejos del suelo y en Guyrami.
     */
    picadoEnLaSenda = o.palancaDelSuelo?.() ?? 0;
    mandos.elevator = Math.max(-1, Math.min(1, r.elevator + picadoEnLaSenda));
    if (gasQuieto) mandos.throttle = gasDeLaSubida;
  };
  /*
   * **La recogida, fotograma a fotograma**, en el mismo gancho que el
   * automático y por lo mismo: a diez veces por segundo un lazo de cabeceo
   * de reactor oscila, y la recogida dura tres o cuatro segundos. Ver
   * `RITMO_AL_TOCAR`.
   *
   * Se manda el ritmo de bajada que toca a esta altura con la palanca, desde
   * la que llevaba al empezar —que es la de la senda, con su compensación y
   * sus flaps—, con un término proporcional y uno que acumula. En el modelo
   * completo las ganancias van en ángulo de ataque y se pasan a palanca con
   * el propio cabeceo del avión, `−cmα/cmδ`: la misma recogida pide lo mismo
   * al ala de la avioneta que a la del JAZ 120. El tope de ángulo de
   * `limitarElAngulo` sigue mandando después.
   */
  let recogida = null;
  /**
   * Lo último que bajaba en el aire, m/s: por si el juego no dice a qué se
   * tocó. Aquí y no con los demás porque lo escribe el gancho, que empieza a
   * correr en cuanto se engancha. **Contra la pista** cuando hay recogida, como
   * la del juego desde H63: el variómetro menos lo que baja ella. Ver
   * `caidaContraElSuelo` en `flight/caida-contra-el-suelo.ts`.
   */
  let ultimaCaida = 0;
  /**
   * La palanca que llegó al avión en el último fotograma, con todo lo que la
   * toca —el automático, la recogida, el tope de ángulo—, o `null` si aún no
   * ha llegado ninguna. Aquí y no con `conLaMano` porque la escribe el gancho.
   */
  let palancaQueLleva = null;
  /**
   * **La frustrada de una hélice en curso** (H34e), o `null`: la actitud que
   * se lleva pedida, lo que acumula la palanca y cuándo se dio la orden. Ver
   * `palancaDeLaFrustrada` en `la-frustrada.mjs`. Aquí y no con `irseConFlaps`
   * porque la lee el gancho.
   */
  let frustrada = null;
  /** La palanca que pidió el banco en este fotograma, antes del tope de ángulo. Para la traza. */
  let palancaPedida = null;
  /**
   * **El gas de la recogida en Guyrami: si se va por encima de la Vref, se
   * quita** (H101).
   *
   * La recogida sostenía el gas de la Vref —ver `recogida.gas`— viniera como
   * viniera, y en ese modelo el gas es la velocidad y llega a ella con unos
   * cinco segundos y medio de retraso: los tres o cuatro de la recogida se
   * comen la mitad de lo que sobre. El JAZ 20 de La Palma la empezaba a 69
   * nudos y tocaba a 68, con el listón de toma rápida de Guyrami en 67.
   *
   * Lo de verdad es quitar gas al recoger: «Since power normally is reduced to
   * idle during the round out, the airspeed also gradually decreases», y «The
   * round out and touchdown are normally made with the engine idling»
   * (FAA-H-8083-3C, pp. 9-8 y 9-9). Y sin pasarse, que el mismo capítulo
   * pone entre los errores «Prematurely reducing power to idle on round out
   * resulting in hard landing» (p. 9-23). Medido en la mesa del modelo
   * sencillo: al ralentí, de golpe o poco a poco, el JAZ 20 tocaba a 55–61
   * nudos pero a 1,3–1,5 m/s en aire quieto y pasando de dos con rachas,
   * donde con el gas de la Vref toca a 1,2; con la palanca de este banco
   * —ocho décimas— el modelo no recoge al ralentí sin hundirse.
   *
   * Así que se quita **lo que sobra**: el gas de una velocidad tan por debajo
   * de la Vref como el doble de lo que se va por encima. Con cinco nudos de
   * más eso es casi el ralentí, y el gas vuelve al de la Vref a medida que la
   * velocidad llega a ella, así que el gas no cambia lo que baja al tocar. En
   * la mesa, con esto y con el margen quitado en la final corta —ver
   * `margenQueQueda`—, cuatrocientas finales con rachas: el JAZ 20 toca a
   * 64,0–65,6 nudos (antes, 64,9–68,7, y 63 rápidas), a 1,2 m/s de mediana
   * como antes, con dos por encima de dos —la peor, 2,11, y viene de quitar
   * el margen, no de esto— donde antes la peor era 1,97; y a 256–259 m del
   * umbral de mediana (antes, 295), la más corta a 186, con la zona
   * empezando a 150. Ver la enmienda H101 del ADR 0027. Yendo por debajo de
   * la Vref no se mete más: eso lo hace ya el pelo de gas del que se hunde,
   * en `recoger`.
   */
  const gasDeLaRecogidaSencilla = (r, s) => {
    const deMas = s.airspeed - r.vref;
    if (!(deMas > 0) || typeof o.gasPara !== "function") return r.gas;
    const g = o.gasPara(r.vref - 2 * deMas);
    return typeof g === "number" && Number.isFinite(g)
      ? Math.min(r.gas, Math.max(0, g))
      : r.gas;
  };
  const recoger = (mandos) => {
    if (!recogida) return;
    const s = o.estado();
    if (s.onGround) return;
    const ahora = o.reloj();
    const dt = Math.max(1 / 240, Math.min(0.1, ahora - recogida.ultimo));
    recogida.ultimo = ahora;
    const ruedas = alto(s) - (suyas.tren ?? 0);
    const queda = Math.max(0, Math.min(1, ruedas / recogida.altura));
    recogida.quedaMasBaja = Math.min(recogida.quedaMasBaja ?? 1, queda);
    /*
     * **Y lo que baja, contra la pista y no contra el mar.** La de Los Rodeos
     * cae medio metro largo en los cien de la recogida: volando nivelado, las
     * ruedas se alejan de ella. La recogida, que miraba el variómetro, se
     * daba por hecha a tres metros, se quedaba ahí flotando mientras la pista
     * bajaba y la velocidad se iba, y el JAZ 90 de Gran Canaria se posó a
     * 612 m y 2,7 m/s. Un piloto mira cómo se le acerca el suelo, que es lo
     * que mide esto: el variómetro menos lo que baja la pista por delante.
     */
    const cota = o.cotaDePistaDeAhora ?? o.cotaDePista;
    const bajaLaPista = cota
      ? (cota(s.position.x + s.velocity.x * 0.5, s.position.z + s.velocity.z * 0.5) -
          cota(s.position.x, s.position.z)) /
        0.5
      : 0;
    const pistaBaja = Number.isFinite(bajaLaPista) ? bajaLaPista : 0;
    // Para la caída de reserva del gancho, que también va contra la pista. Ver `ultimaCaida`.
    recogida.pistaBaja = pistaBaja;
    const contraLaPista = s.verticalSpeed - pistaBaja;
    /*
     * El perfil va contra la pista, y su final es el de tocar a
     * `RITMO_AL_TOCAR` **de verdad**: en una pista que baja, lo que se acerca
     * al suelo al tocar es eso menos lo que baja ella. La de Guaraní cae medio
     * metro por segundo bajo el JAZ 90, y con el final del perfil a 1,2
     * contra la pista se tocaba a 1,9 de variómetro.
     *
     * **Y en una pista que sube, `ritmoAlTocar` contra la pista: ni el
     * variómetro ni la pista pasan de ahí** (H202). Lo de arriba se escribió
     * cuando el juego apuntaba la toma con el variómetro, y el final del
     * perfil era tocar a 1,2 **de variómetro**. Desde H63 el juego la mide
     * contra el suelo (`caidaContraElSuelo`), y la comprobación del banco lee
     * esa. En una pista que baja no cambia nada —la pista se aparta, y 1,2 de
     * variómetro es menos contra ella—, pero en una que sube es más: en la 01
     * de Fuerteventura, que sube un 0,72 % desde el umbral, el perfil acababa
     * a 1,5 contra la pista, a medio metro por segundo del listón, y con el
     * viento de 18 nudos y sus rachas, de cada cinco vuelos del JAZ 60, dos
     * pasaban de dos. En la mesa de la recogida, con el JAZ 60 en aire quieto,
     * 1,61 m/s en esa pista y 1,29 en la misma llana; con esto, 1,29 en las
     * dos. Acabar también en las que bajan a 1,2 contra la pista se probó y se
     * descartó: el JAZ 20 en Los Rodeos, con σ_w 1,05, pasaba de 4 duras de
     * cien a 13.
     */
    const alSuelo = Math.max(0.3, ritmoAlTocar + Math.min(0, pistaBaja));
    const delPerfil = -(alSuelo + (recogida.caida - alSuelo) * queda);
    /*
     * **Y un reactor, a la pista en su punto, sin aguantarlo en el aire**
     * (H53): si el perfil lo va a llevar pasado el punto de toma, se pide lo
     * que lo pone en el suelo en él. Ver `scripts/recogida-del-reactor.mjs`.
     */
    let alPunto = null;
    if (RECOGIDA_DE_REACTOR) {
      try {
        alPunto = globalThis.__pideAlPuntoDeToma({
          pide: delPerfil,
          ruedas,
          pasado: -alUmbral(s),
          porElSuelo: porElSuelo(s),
          caida: recogida.caida,
          // Y desde dónde recoge: a ras de suelo, como mucho una toma firme (H34f).
          altura: recogida.altura,
          // Y el punto, dentro de la zona de toma del juego (H108); con
          // `OGA_TOMA_LARGA`, en la primera, al final de ella. Ver
          // `TOMA_LARGA_ANTES_DEL_FIN`.
          zona: recogida.zona,
          ...(forzandoLaLarga() ? { punto: recogida.zona - TOMA_LARGA_ANTES_DEL_FIN } : {}),
        });
      } catch {
        // Sin pista a la que medir: el perfil, como siempre.
      }
    }
    /*
     * **Y la toma larga a propósito, aguantada a un metro hasta pasar la zona**
     * (H116), en los reactores que no recogen a la de su manual. El punto de
     * arriba le quita el empujón al que flota —el 787 llega así al final de la
     * zona con las ruedas a un metro, y a él no se le toca—, pero no aguanta en
     * el aire al que toca por su cuenta: el JAZ 90 en Tukã tocó cuatro veces
     * dentro de la zona de Los Rodeos. Aquí no se baja de un metro, y pasada la
     * zona se va al aire (`alAirePorLarga`). Ver `aguantaHastaPasarLaZona` en
     * `scripts/al-aire-por-larga.mjs`.
     */
    const aguantada =
      forzandoLaLarga() && !RECOGIDA_DEL_MANUAL
        ? globalThis.__aguantaHastaPasarLaZona({
            pide: delPerfil,
            ruedas,
            pasado: -alUmbral(s),
            zona: recogida.zona,
          })
        : null;
    if (aguantada !== null) alPunto = null;
    const pide = aguantada ?? alPunto ?? delPerfil;
    /*
     * Y en el último metro y medio no se empuja: si baja menos de lo pedido,
     * se deja que se pose. Empujando ahí, el JAZ 60 pasó de bajar a 0,6 a
     * tocar a 2,3 — lo que se ganó recogiendo se perdió en el último palmo.
     * Y más arriba tampoco: ver `mandos.elevator` abajo. Salvo el reactor que
     * se pasa del punto (H53): ese sí se pone en la pista.
     */
    const falta =
      ruedas < 1.5 && alPunto === null
        ? Math.max(0, pide - contraLaPista)
        : pide - contraLaPista;
    /*
     * **Y lo que acumula, solo hacia arriba.** Con el gas fuera la velocidad
     * cae, y a menos velocidad hace falta más ángulo para la misma
     * sustentación: eso es lo que cubre el acumulado, y va siempre en el
     * mismo sentido. Dejándolo bajar, en cuanto la recogida se pasaba un poco
     * —el ala responde con medio segundo de retraso— acumulaba empujar, y el
     * JAZ 90 pasó de bajar a 1,2 a tocar a 5,3 empujando la palanca.
     */
    recogida.acumulado = Math.max(
      0,
      Math.min(2, recogida.acumulado + falta * dt),
    );
    // Para la traza del ala (H45b): lo que pide y lo que falta, a la vista.
    recogida.pide = pide;
    recogida.falta = falta;
    /*
     * En el modelo completo, tres centésimas y media de radián de ángulo —dos
     * grados— por cada metro por segundo que falte y dos que acumulan,
     * pasadas a palanca con el cabeceo del avión y amortiguadas con el giro
     * del morro. Con dos, el JAZ 90 tardaba casi dos segundos en cambiar de
     * ritmo y tocaba sin haber recogido; con cuatro sin amortiguar y la ayuda
     * del compensador metida por medio —ver `mandos.automatico`—, se pasaba;
     * con cuatro y media, el JAZ 60 volvía a tocar a 2,4 donde con tres y
     * media tocaba a 1,1.
     */
    /*
     * Y en Guyrami, más: ahí la palanca no mueve un ala sino el ritmo de
     * subida, a través de medio segundo de retraso y a medias con el gas. Con
     * las ocho centésimas del principio el JAZ 90 pasaba de −4,3 a −2,3 y
     * tocaba así.
     */
    const kp = recogida.porAngulo ? recogida.porAngulo * 0.035 : 0.2;
    const ki = recogida.porAngulo ? recogida.porAngulo * 0.02 : 0.1;
    /*
     * **Y lo que pide la velocidad que se pierde**, por delante y no por
     * error. Con el gas fuera el avión frena, y la misma sustentación a menos
     * velocidad pide más ángulo. Sin esto, el JAZ 60 recogía de 3,3 a 2,2 y se
     * quedaba ahí, frenando de 55 a 47 m/s mientras el lazo corría detrás;
     * con la cuenta entera —un cuarto de radián por cada vez que el cuadrado
     * de la velocidad se queda en la mitad— se nivelaba a cuatro metros y
     * flotaba seiscientos. Una décima: la mitad del ángulo lo pone esto y la
     * otra mitad el lazo, que es quien sabe cuánto falta.
     */
    const porLoQueFrena = recogida.porAngulo
      ? recogida.porAngulo *
        0.1 *
        Math.min(
          0.6,
          Math.max(0, (recogida.velocidad / Math.max(1, s.airspeed)) ** 2 - 1),
        )
      : 0;
    /*
     * **Y amortiguado con el giro del morro**, que es lo que hace una mano:
     * el ala tarda casi un segundo en dar lo que se le pide, y sin esto el
     * lazo tiraba, se pasaba y empujaba —medido con el JAZ 60: de −4,8 a −0,2
     * y de vuelta a −2,5 en dos segundos—. Cuatro décimas de segundo de giro
     * del morro, pasadas a palanca como lo demás.
     */
    /*
     * **Y con lo que no se amortigua solo su morro, más** (H129): lo mismo que
     * el amortiguador del automático desde H120. Las cuatro décimas se afinaron
     * con un morro que se amortigua de sobra; el del 747 se amortigua 0,80 1/s y
     * el del JAZ 90 con las inercias de su clase, 0,59, y con ellas la recogida
     * que se pasaba seguía girando el morro con la palanca ya floja. Se suma lo
     * que le falta hasta un radián por segundo —`AMORTIGUAMIENTO_SUFICIENTE` en
     * `flight/piloto-automatico.ts`, aquí porque esto viaja como texto—, pasado a
     * palanca con lo que mueve el timón, y como mucho el triple de lo de siempre,
     * el tope del automático. Del JAZ 60 para abajo su morro se amortigua solo y
     * no cambia nada; en la mesa, con la carga de abajo, el 747 de Los Rodeos
     * pasa de 24 duras y 40 largas de trescientas a 6 y 7, y el 787, de 4 y 16 a
     * 1 y 14.
     */
    const autoridad = o.autoridadDelTimon?.();
    const amortigua = o.amortiguaElMorro?.();
    const faltaDeAmortiguar =
      autoridad > 0 && amortigua > 0 ? Math.max(0, 1 - amortigua) / autoridad : 0;
    const kq = recogida.porAngulo
      ? recogida.porAngulo * 0.4 + Math.min(recogida.porAngulo * 1.2, faltaDeAmortiguar)
      : 0;
    /*
     * **Y lo que pide el perfil de aquí en adelante, por delante.** El ritmo
     * pedido baja con la altura, así que pide una aceleración hacia arriba
     * —`b·|v|`, con `b` la pendiente del perfil—, y un lazo que espera a ver
     * el error para darla llega tarde: el ala tarda casi un segundo en
     * responder. Medido en Los Rodeos con el JAZ 90: la recogida bajaba de
     * 4,5 a 2,5 m/s en los primeros siete metros y se quedaba ahí hasta el
     * suelo, a 2,1. Esto da de antemano el ángulo —o, en Guyrami, el ritmo de
     * subida— que esa aceleración pide.
     */
    const pendiente = (recogida.caida - alSuelo) / recogida.altura;
    /*
     * Y aguantando la toma larga a propósito (H116), además lo que falta para
     * el metro, en un segundo: lo que nota en el asiento el que tira para no
     * bajar de ahí. Sin esto, el término de la carga se comía lo que tiraba el
     * lazo —la mano del perfil no pide más aceleración que la del perfil— y
     * el JAZ 90 llegaba al metro bajando a metro y medio por segundo.
     */
    const acelera =
      pendiente * Math.max(0, -contraLaPista) + (aguantada !== null ? Math.max(0, falta) : 0);
    /*
     * Una centésima de radián por cada metro por segundo al cuadrado que pide:
     * con dos, el JAZ 90 se pasaba en la recogida, se nivelaba a metro y medio
     * y flotaba cuatrocientos metros perdiendo velocidad hasta caerse a 2 m/s.
     */
    /*
     * **Y en un avión grande, más: lo que tarda su morro va con su tamaño.** El
     * corto período crece con el largo del avión —`V/ℓ`—, y esa ala de sesenta
     * metros tarda el doble que la de veintiséis en dar lo que se le pide: medido
     * en el banco de mesa, el JAZ 110 estaba todavía bajando a tres metros por
     * segundo cuando le llegaba el suelo. Empezar antes no lo arregla: a cuatro
     * segundos de senda flotaba quinientos metros. Pedir de antemano el doble,
     * sí: de 2,1 a 1,6 m/s y solo quince metros más allá.
     */
    const envergadura = suyas.envergadura ?? 0;
    const porSuTamano = Math.max(1, envergadura / 30);
    const porDelante = recogida.porAngulo
      ? recogida.porAngulo * 0.01 * porSuTamano * acelera
      : 0.1 * acelera;
    /*
     * **Y lo que pide, con la presión que lleva.** Lo que se le pide al ala va en
     * ángulo, y un ángulo da más sustentación cuanto más deprisa se va: con veinte
     * nudos de cara el JAZ 110 llega a la recogida a la Vref más quince, un cuarto
     * más de presión, y con la misma mano se pasaba: se quedaba a medio metro
     * subiendo, se iba a siete y medio, flotaba mil metros y caía a 4,6 m/s, en
     * Gran Canaria; en el banco de mesa, igual, a 3,2. Un ala que tarda no perdona
     * pasarse. Con el ángulo en proporción inversa a la presión, 1,7 m/s a la Vref
     * más cinco y 1,3 a la Vref más quince, sin subir. Los menores se afinaron
     * sin esto y se quedan como estaban.
     */
    const porLaPresion =
      envergadura > 30
        ? Math.min(1, (enVerdadera(s, suyas.aproximacion ?? s.airspeed) / Math.max(1, s.airspeed)) ** 2)
        : 1;
    /*
     * **Y lo que nota en el asiento**: la carga contra la aceleración que pide
     * el perfil, con el tamaño del avión (H46). Ver
     * `scripts/recogida-del-reactor.mjs`.
     *
     * **Con lo que tarda su morro, no con su tamaño** (H129): lo que lo mueve
     * el timón y lo que se amortigua solo, lo mismo que le da la página a su
     * automático. Con las inercias de su clase, el JAZ 90 —26 m de ala— tiene
     * un morro que tarda lo que el del 787, y con la carga de un avión pequeño
     * se pasaba en la recogida, se nivelaba a dos o tres metros y caía: en la
     * mesa, 128 duras de 300 en Los Rodeos, y con esto 38. Sin saber lo que
     * tarda, el tamaño, como antes. Ver `loQueTardaElMorro`.
     *
     * **Y con la mano que lo amortigua** (H141): desde H129 la recogida le suma
     * al morro lo que le falta hasta un radián por segundo (`kq`, arriba), así
     * que lo que tarda recogiendo es eso entre lo que lo endereza, no lo que se
     * amortigua solo. Con lo que se amortigua solo, el JAZ 90 de su clase
     * —0,59 1/s— parecía tardar lo del 787 (1,63 y 1,66 s), y con la mano tarda
     * 2,75 contra 1,84: su morro se amortigua peor y se endereza menos. En la
     * mesa, trescientas finales con las inercias de su clase, de 26 duras a 3
     * en Los Rodeos y de 47 a 14 en Gran Canaria con lo de `morroQueTarda`.
     * Al que se amortigua de sobra no le cambia nada.
     */
    const tardaElMorro = RECOGIDA_DE_REACTOR
      ? globalThis.__loQueTardaElMorro({ autoridad, amortigua: Math.max(1, amortigua ?? 0), porAngulo: recogida.porAngulo })
      : 0;
    /*
     * **Y el morro que tarda, recogido como el de los grandes** (H141): el
     * sostener de H131 —sin empujar y con el morro donde estaba— y el tope del
     * ángulo que cuenta lo que le queda al ala (`topeDelAnguloAlRecoger`, ver
     * `limitarElAngulo`), por lo que tarda el morro y no por la envergadura.
     * Un morro que tarda más de 1,2 s: el JAZ 90 de la ficha tarda 0,90 con la
     * mano y se queda con lo de H64 —con lo de H131 le subían las duras, H131—;
     * el de su clase, 2,75, y el 787 y el 747, 1,84 y 3,97, que ya lo llevaban.
     * Con el tope de siempre la palanca del JAZ 90 de su clase se quedaba en
     * 0,22, la que sostiene el ala junto al aviso, cuando el ala, que tarda,
     * estaba todavía lejos de él. Sin saber lo que tarda, el tamaño, como antes.
     */
    recogida.morroQueTarda = tardaElMorro > 0 ? tardaElMorro > 1.2 : RECOGIDA_DEL_MANUAL;
    const porLoQueAcelera =
      RECOGIDA_DE_REACTOR && recogida.porAngulo
        ? globalThis.__porLoQueAceleraElReactor({
            porAngulo: recogida.porAngulo,
            envergadura,
            acelera,
            carga: s.loadFactor ?? 1,
            tardaElMorro,
          })
        : TURBOHELICE_EN_LA_RECOGIDA && recogida.porAngulo
          ? globalThis.__porLoQueAceleraElTurbohelice({
              porAngulo: recogida.porAngulo,
              acelera,
              carga: s.loadFactor ?? 1,
            })
          : 0;
    /*
     * **Y un bimotor de hélice que se hunde, con el doble de mano** (H34d).
     * Ver `BIMOTOR_EN_LA_RECOGIDA`.
     */
    const kpQueSeHunde =
      (BIMOTOR_EN_LA_RECOGIDA && falta > 0) || aguantada !== null ? kp * 2 : kp;
    /*
     * **Y lo que pica el suelo, sumado** (H56): en el colchón la cola empuja
     * menos y el morro cae, y quien sabe que el suelo pica tira más en los
     * últimos metros. Es la palanca que pide el modelo para sostener el morro
     * como estaba —`palancaDelSuelo`—, de la misma mano que en
     * `palancaDelReactorEnLaRecogida`: entero si la recogida parte de la media
     * de la senda, que va sin él, y lo de más desde que empezó si parte de la
     * palanca de ese instante, que ya lo lleva (`picadoDeLaPalanca`). Cero en
     * Guyrami, que no tiene ala.
     */
    const picado = o.palancaDelSuelo?.() ?? 0;
    if (recogida.picadoDeLaPalanca === undefined) recogida.picadoDeLaPalanca = picado;
    const calculado = Math.max(
      -0.6,
      Math.min(
        0.8,
        recogida.palanca +
          (picado - recogida.picadoDeLaPalanca) +
          porLaPresion *
            (porLoQueFrena +
              porDelante +
              kpQueSeHunde * falta +
              ki * recogida.acumulado +
              porLoQueAcelera) -
          kq * (s.pitchRate ?? 0),
      ),
    );
    /*
     * **En Guyrami, la palanca que da ese ritmo, preguntada al modelo.** Allí
     * la palanca no mueve un ala: es cuánto se sube, a través de medio
     * segundo de retraso y a medias con el gas. El juego sabe qué palanca da
     * cada ritmo —se lo pregunta su automático, ver `mandoParaSubir`—, y la
     * recogida le pide el del perfil, adelantado ese medio segundo y con lo
     * que falte encima. A tientas, con el lazo de antes, el JAZ 90 de Guaraní
     * se quedó bajando a tres metros por segundo hasta los siete de altura y
     * tocó a 2,2; preguntándolo, en el banco de mesa los cuatro mayores
     * tocan a 1,2 y la avioneta y el fumigador, como antes, a 1,5–1,7.
     */
    /*
     * **Y lo que se hunde de más, se corrige con la mano firme y un pelo de
     * gas**, que es lo que hace cualquiera cuando una racha le baja el avión en
     * la recogida. El banco de mesa de arriba se afinó en aire quieto, y en
     * aire quieto esta recogida toca a 1,20 m/s siempre; pero en Los Rodeos el
     * alisio de doce nudos entra por un relieve muy rugoso —ver `rugosidadDe`
     * en `flight/turbulencia.ts`— y a dos metros del suelo el aire sube y baja
     * con σ_w ≈ 1 m/s. En el modelo sencillo ese bache se suma tal cual a lo
     * que baja —ver `ponerRacha` en `flight/arcade.ts`—, y con media parte de
     * lo que faltaba de corrección una bajada de 1,5–2 m/s en los últimos
     * metros llegaba entera al suelo: el JAZ 20 tocaba a 2,2 y 2,75 m/s en dos
     * de cada seis vuelos enteros. Medido en un banco de mesa con el modelo y
     * las rachas del juego, ciento veinte recogidas por avión: con media parte
     * pasaban de 2 m/s el 8 % del JAZ 20, el 12 % del JAZ 25 y el 5 % del JAZ 40
     * y el JAZ 60; con tres partes y media palanca de gas por cada m/s que se
     * hunde de más, ninguna del JAZ 20 —la peor, 1,99— y una del JAZ 25, a
     * 2,15, y la recogida se alarga unos diez metros. En aire quieto no cambia
     * nada: sigue tocando a 1,20 en el mismo sitio. Los reactores apenas lo
     * notan, que una ráfaga mueve poco a un ala tan cargada.
     */
    if (recogida.porAngulo === 0 && o.mandoParaSubir) {
      const quiere =
        pide + pistaBaja + acelera / 2.2 + 3 * falta;
      const m = o.mandoParaSubir(quiere);
      if (typeof m === "number" && Number.isFinite(m)) {
        mandos.elevator = Math.max(-0.8, Math.min(0.8, m));
        // Y sin lo que sobre de velocidad (H101): ver `gasDeLaRecogidaSencilla`.
        if (SENCILLO)
          mandos.throttle = Math.min(
            1,
            gasDeLaRecogidaSencilla(recogida, s) + 0.5 * Math.max(0, falta),
          );
        recogida.ultimoMando = mandos.elevator;
        return;
      }
    }
    /*
     * **Y si baja menos de lo pedido, se sostiene la palanca: no se empuja.**
     * Era así solo en el último metro y medio. Más arriba, una racha que
     * levantaba el avión —o una recogida que se pasaba un poco— hacía que el
     * lazo empujara, el ángulo caía de seis grados a menos uno y el avión se
     * venía al suelo: medido con el banco de mesa y rachas de metro y medio,
     * tomas de 3 m/s después de haberse nivelado a dos metros. Un piloto que
     * se ha pasado en la recogida sostiene la actitud y deja que el avión se
     * asiente al perder velocidad; empujar ahí es lo que se enseña a no hacer.
     * Con algo de holgura —sesenta centésimas de metro por segundo—, que es
     * aflojar un poco la palanca y no empujarla: sostenida del todo al primer
     * exceso, el avión se quedaba flotando a tres metros mientras la velocidad
     * se iba, y luego caía.
     */
    /*
     * **Y un avión grande, a ras de suelo, tampoco tira más.** Nivelado a medio
     * metro con velocidad de sobra —la Vref más quince, con viento de cara—, lo
     * que pide la velocidad que se pierde seguía subiendo la palanca, y el JAZ 110
     * se sostenía ahí hasta gastarla: 758 m pasado el umbral, a 1,1 m/s. Es lo que
     * se enseña a no hacer: se aguanta la actitud y se deja que se pose.
     */
    /*
     * **Y un reactor tampoco** (H34a), aunque no llegue a los treinta metros
     * de ala. El JAZ 90 de Los Rodeos tocaba a 621 y 623 m del umbral, pasada
     * la zona, a 0,6 y 0,55 m/s: recogía bien y luego flotaba a ras de suelo,
     * con la palanca subiendo por la velocidad que se perdía. En las tiradas
     * que tocaban en la zona, a más de un metro por segundo, no flotaba.
     */
    /*
     * **Salvo el reactor que va a pasarse del punto de toma** (H53): ese no
     * se sostiene, que sostenerlo es aguantarlo en el aire. Ver `alPunto`.
     */
    const aRas =
      (envergadura > 30 || RECOGIDA_DE_REACTOR) && ruedas < 1.5 && pide - contraLaPista < 0;
    const sostiene =
      (falta < -0.6 || aRas) &&
      recogida.ultimoMando !== undefined &&
      alPunto === null &&
      aguantada === null;
    recogida.sostiene = sostiene;
    recogida.alPunto = alPunto !== null;
    // Sostener la palanca es sostener el morro: con lo que pica el suelo de
    // más desde el último fotograma (H56).
    const picadoAntes = recogida.picado ?? picado;
    const sostenida =
      recogida.ultimoMando !== undefined
        ? Math.max(-0.6, Math.min(0.8, recogida.ultimoMando + picado - picadoAntes))
        : calculado;
    recogida.picado = picado;
    /*
     * **Y bajo el punto de toma, el morro no baja de la recogida** (H34h): la
     * actitud con la que empezó a recoger más dos grados. Ver
     * `morroQueFaltaAlPunto` en `scripts/recogida-del-reactor.mjs`.
     */
    const morro = o.actitud?.().cabeceo;
    if (recogida.morroAlEmpezar === undefined && typeof morro === "number")
      recogida.morroAlEmpezar = morro;
    // Y lo más arriba que lo ha llevado recogiendo (H111): ver `morroQueFaltaAlPunto`.
    if (typeof morro === "number")
      recogida.morroMasAlto = Math.max(recogida.morroMasAlto ?? morro, morro);
    recogida.morroQueFalta =
      RECOGIDA_DE_REACTOR &&
      alPunto !== null &&
      typeof morro === "number" &&
      recogida.morroAlEmpezar !== undefined
        ? globalThis.__morroQueFaltaAlPunto({
            cabeceo: morro,
            alEmpezar: recogida.morroAlEmpezar,
            masAlto: recogida.morroMasAlto,
            // Si baja menos de lo que le pide el punto: al que flota no se le aguanta (H111).
            flota: falta < 0,
          })
        : 0;
    const conElMorro = Math.min(0.8, calculado + (recogida.porAngulo ?? 0) * recogida.morroQueFalta);
    /*
     * **Y en un reactor, lo que se sostiene es la actitud, no la palanca**
     * (H64): «Hold sufficient back pressure on the control column to keep the
     * pitch attitude constant» (FCTM 777/787, p. 6.10). La palanca de ese
     * instante puede ser la de una corrección a medias: en Tukã con la pista
     * ocupada, el 747 que se había nivelado a trece metros de ruedas —el
     * empuje que llegaba tarde y el automático subiendo el morro a la senda—
     * empezó a recoger con −0,29, la del automático bajando el morro, y
     * sostenerla dos segundos le bajó el morro de 2,7° a −0,9° y lo tiró al
     * suelo a 3,36 m/s. Mientras se sostiene, el morro no baja del que llevaba
     * al empezar a sostener. Ver `palancaDelReactorEnLaRecogida`.
     *
     * **Ni sube, y sin empujar** (H131). Lo de arriba no bastaba con un morro
     * que tarda: la palanca de la que partía podía ser un empujón —el del lazo
     * y el de la carga, que una racha que lo sube dispara justo cuando empieza
     * a sostener—, y lo que se le sumaba, lo que mueve el timón un radián de
     * ángulo, apenas lo compensaba. En la mesa de la recogida, la semilla 46 del
     * 747 en La Palma: empieza a recoger a 8,9 m, una racha de dos metros por
     * segundo lo nivela a 6,8, sostiene con −0,39 de palanca —−0,11 sin lo de
     * H129— y el morro cae de 4,9° a −3,6° en tres segundos; toca a 5,45 m/s.
     * «Hold sufficient back pressure on the control column to keep the pitch
     * attitude constant» (FCTM 777/787, p. 6.10): sin empujar por debajo de la
     * palanca que sostenía la senda (`recogida.palanca`, con lo que pica el
     * suelo), y con el morro donde estaba, ni más abajo ni más arriba, con el
     * triple de mano. Sin lo segundo —la palanca de la senda, y que el morro no
     * baje con la mano de siempre—, el morro subía de 4,9° a 9,4°, la racha lo
     * llevaba a catorce metros y caía a 7,4 m/s; sin lo primero —el triple de
     * mano, por un lado o por los dos, desde el empujón—, la 46 tocaba a 4,2.
     *
     * Solo en los de morro lento, los que tardan más de 1,2 s
     * (`recogida.morroQueTarda`, H141): el 787, el 747 y el JAZ 90 con las
     * inercias de su clase. En el JAZ 90 de la ficha, con su morro de 0,89 s,
     * la mesa con el mismo aire le subía las duras de 4 a 10 de trescientas en
     * Los Rodeos y de 5 a 11 en Gran Canaria, y la peor de 2,44 a 3,73 m/s: lo
     * de H64 le basta. H131 lo dejó en los grandes por la envergadura.
     *
     * **Y en el de turbina libre, ni baja ni sube** (H72): con la palanca
     * notando la racha, la de ese instante es aún más la de una corrección. En
     * la mesa, el JAZ 50 sostuvo −0,25 y bajó el morro de 0 a −6°; y el JAZ 60,
     * +0,10, y lo subió de 3 a 10° hasta los dieciséis metros. «The pitch
     * attitude is held constant» (FAA-H-8083-3C, p. 9-31). Ver
     * `palancaDeLaActitudDelTurbohelice` en `recogida-del-turbohelice.mjs`.
     */
    let sostenidaDelReactor = sostenida;
    if (
      sostiene &&
      (RECOGIDA_DE_REACTOR || TURBOHELICE_EN_LA_RECOGIDA) &&
      typeof morro === "number"
    ) {
      if (recogida.sostenMorro === undefined) {
        recogida.sostenMorro = morro;
        // Sin empujar por debajo de la palanca de la senda, en los de morro lento (H131, H141).
        recogida.sostenBase = recogida.morroQueTarda
          ? Math.max(sostenida, recogida.palanca + picado - (recogida.picadoDeLaPalanca ?? 0))
          : sostenida;
      } else {
        recogida.sostenBase = Math.max(-0.6, Math.min(0.8, recogida.sostenBase + picado - picadoAntes));
      }
      sostenidaDelReactor = TURBOHELICE_EN_LA_RECOGIDA
        ? globalThis.__palancaDeLaActitudDelTurbohelice({
            base: recogida.sostenBase,
            porAngulo: recogida.porAngulo ?? 0,
            alSostener: recogida.sostenMorro,
            cabeceo: morro,
            ritmoDeCabeceo: s.pitchRate ?? 0,
          })
        : Math.min(
            0.8,
            recogida.sostenBase +
              // Y en los de morro lento, el morro donde estaba, por los dos lados y con el triple de mano (H131, H141).
              (recogida.morroQueTarda
                ? 3 * (recogida.porAngulo ?? 0) * (recogida.sostenMorro - morro)
                : (recogida.porAngulo ?? 0) * Math.max(0, recogida.sostenMorro - morro)),
          );
    } else {
      recogida.sostenMorro = undefined;
      recogida.sostenBase = undefined;
    }
    mandos.elevator = sostiene ? sostenidaDelReactor : conElMorro;
    recogida.ultimoMando = mandos.elevator;
    /*
     * **Y un bimotor de hélice no corta el gas al empezar a recoger: lo va
     * quitando.**
     *
     * El ralentí de golpe es lo de un reactor —el *retard* a treinta pies— y
     * lo de una avioneta, que cierra el gas sobre el umbral. En un bimotor de
     * hélice es lo que se enseña a no hacer: las dos hélices al ralentí son
     * dos discos de freno delante del ala, y con los flaps de aterrizaje fuera
     * el avión se queda sin velocidad en mitad de la recogida y se sienta. Se
     * quita despacio, con la altura que queda, y llega al ralentí al tocar.
     * Medido con la traza del ala del JAZ 50 —un Twin Otter con los flaps a
     * 37°— en Los Rodeos (#192): cortando a 9,7 m, de 71 a 61 nudos en cuatro
     * segundos, la carga sin pasar de 0,99 g aun tirando, y tocó a 2,63 m/s.
     * Quitándolo con la altura, de 69 a 64 nudos.
     *
     * **Y si una racha lo hunde de más, un pelo de gas**, como en Guyrami —ver
     * arriba—: quitándolo con la altura, una racha a seis metros lo llevó de
     * bajar a 1,5 m/s a bajar a 2,6 con la carga en 0,91 g, y tocó a 2,02.
     */
    /*
     * **Y un reactor, al ralentí a los treinta pies**, no al empezar a recoger:
     * ver `RECOGIDA_DE_REACTOR`. **O desde que flota**, como el bimotor
     * (H55c): ver `gasDelReactorEnLaRecogida` en
     * `scripts/recogida-del-reactor.mjs`.
     */
    /*
     * **Y la racha se nota en el asiento antes que en el variómetro** (H34d):
     * el gas sube con lo que se hunde de más y con la carga que falta. Ver
     * `BIMOTOR_EN_LA_RECOGIDA`.
     */
    /*
     * **Y se quita también con el reloj, no solo con la altura** (H45). Si el
     * avión deja de bajar, la altura no cambia y el gas de la senda se quedaba
     * puesto: el JAZ 40 de la tanda 19 recogió a 8 m y 76 m del umbral y tocó
     * a 816, frenando 0,4 m/s² donde al ralentí frena 1,5. Ahora nunca más que
     * lo que deja el tiempo que dura el perfil, y lo quitado no vuelve. Ver
     * `scripts/gas-de-la-recogida.mjs`.
     */
    /*
     * **Y si flota, el gas fuera, y el de la senda ya no vuelve** (H45b): con
     * la misma holgura con la que se sostiene la palanca. Ver
     * `scripts/gas-de-la-recogida.mjs`.
     */
    if (falta < -0.6) recogida.floto = true;
    /*
     * **Y en el de turbina libre, el gas sostiene la velocidad** (H72), que su
     * empuje llega segundo y medio después de pedirlo: ni caza la racha ni se
     * va a cero porque flote. La tendencia, suavizada en medio segundo. Ver
     * `scripts/recogida-del-turbohelice.mjs`.
     */
    recogida.tendencia ??= 0;
    if (recogida.velocidadAntes !== undefined)
      recogida.tendencia +=
        ((s.airspeed - recogida.velocidadAntes) / dt - recogida.tendencia) * Math.min(1, dt / 0.5);
    recogida.velocidadAntes = s.airspeed;
    if (
      RECOGIDA_DE_REACTOR &&
      globalThis.__flotaElReactor({
        vertical: contraLaPista,
        pide,
        verdadera: s.airspeed,
        alEmpezar: recogida.velocidad,
      })
    )
      recogida.flotoElReactor = true;
    if (!SENCILLO && TURBOHELICE_EN_LA_RECOGIDA)
      mandos.throttle = globalThis.__gasDelTurboheliceEnLaRecogida({
        gas: recogida.gas ?? 0,
        quedaMasBaja: recogida.quedaMasBaja,
        ruedas,
        segundos: ahora - recogida.empezo,
        altura: recogida.altura,
        caida: recogida.caida,
        alTocar: ritmoAlTocar,
        verdadera: s.airspeed,
        alEmpezar: recogida.velocidad,
        tendencia: recogida.tendencia,
        tarda: LO_QUE_TARDA_EL_MOTOR,
      });
    else if (!SENCILLO)
      mandos.throttle = BIMOTOR_EN_LA_RECOGIDA
        ? globalThis.__gasDelBimotorEnLaRecogida({
            gas: recogida.gas ?? 0,
            quedaMasBaja: recogida.quedaMasBaja,
            segundos: ahora - recogida.empezo,
            altura: recogida.altura,
            caida: recogida.caida,
            alTocar: ritmoAlTocar,
            falta,
            carga: s.loadFactor ?? 1,
            floto: recogida.floto === true,
          })
        : RECOGIDA_DE_REACTOR
            ? /*
               * Y aguantando la toma larga a propósito (H116), el gas de la
               * senda mientras no vaya más deprisa que al empezar a recoger:
               * al ralentí, el JAZ 90 se quedaba en la zona sin velocidad para
               * sostener el metro, con el ala contra el tope del ángulo; y
               * con el gas siempre, la racha que lo sube lo dejaba flotando a
               * seis o diez metros. Lo que se quiere ver es la ida al aire
               * rozando, no una toma corta por falta de gas.
               */
              aguantada !== null && s.airspeed < recogida.velocidad
              ? (recogida.gas ?? 0)
              : globalThis.__gasDelReactorEnLaRecogida({
                  gas: recogida.gas ?? 0,
                  ruedas,
                  floto: recogida.flotoElReactor === true,
                })
            : 0;
  };
  /**
   * La palanca media de los últimos segundos de la final, que es la que
   * sostiene la senda: al empezar la recogida el morro puede ir en mitad de
   * una corrección, y partir de la palanca de ese instante es partir de un
   * tirón. Ver `recoger`.
   */
  let palancaMedia = null;
  let relojDeLaMedia = null;
  /**
   * **Lo que lleva el piloto obediente**, si se pidió. Ver `OBEDIENTE`.
   *
   * - `armado`: ya está en la final del guion, o puesto en la final de otro
   *   campo; con la final del juego, también —ver `obedecer`—. Desde ahí el
   *   gas no lo mueve el guion. Una final que empieza en el fotograma en que
   *   el guion movía el gas es una final que empieza «tocando el gas», y la
   *   ayuda no se engancha: le pasó a la primera tirada del JAZ 120, que voló
   *   la final entera con el gas que llevaba al ponerlo allí.
   * - `gas`: el gas del obediente desde que se armó, o `null`.
   * - `gasAjeno`: el gas se ha movido solo, y ya no se toca.
   * - `quitado`: se lo pidieron, y se quitó.
   * - `nariz`: la trayectoria que se sostiene desde que pidieron levantar la
   *   nariz, rad, o `null`.
   * - `vistos`: cuántos pedidos se han atendido.
   * - `atendidos`: qué se pidió y a qué altura de ruedas, para el parte.
   * - `ultimoGas`: el gas escrito en el fotograma anterior.
   * - `suma` y `reloj`: lo que la mano lleva sumado de subida que falta, m/s,
   *   y cuándo se sumó por última vez. Ver `obedecer`.
   */
  const obediente = {
    armado: false,
    gas: null,
    gasAjeno: false,
    quitado: false,
    nariz: null,
    vistos: 0,
    atendidos: [],
    ultimoGas: null,
    suma: 0,
    reloj: null,
  };
  /** Cuánto levanta la nariz el obediente: grado y medio de trayectoria. */
  const NARIZ_UN_POQUITO = (1.5 * Math.PI) / 180;
  const obedecer = (mandos, gasDelJuego) => {
    const s = o.estado();
    /*
     * Armado en la final del guion o en la del juego, la que llegue antes: la
     * ayuda se engancha con la del juego, y desde el viento en cola —como se
     * hizo primero— el gas quedaba quieto en la base, y el JAZ 20 llegaba a
     * los quinientos pies cien metros por encima de la senda.
     */
    if (s.onGround || !(obediente.armado || o.fase?.() === "final")) {
      obediente.gas = null;
      obediente.ultimoGas = null;
      return;
    }
    // Se queda con el gas que hay: el que se ve en la palanca al armarse.
    if (obediente.gas === null) obediente.gas = gasDelJuego;
    /*
     * El gas, quieto: si se movió desde lo que se escribió el fotograma
     * anterior, lo mueve otra mano —la ayuda de la final, los gases del
     * avión— y no se pelea con ella. Escribirle encima es tocarlo, y tocarlo
     * suelta la ayuda: es justo lo que hace el piloto de siempre.
     */
    if (obediente.ultimoGas !== null && Math.abs(gasDelJuego - obediente.ultimoGas) > 1e-4)
      obediente.gasAjeno = true;
    const pedidos = o.pedidosDeLaRecogida?.() ?? [];
    for (; obediente.vistos < pedidos.length; obediente.vistos++) {
      const p = pedidos[obediente.vistos];
      const ruedas = s.heightAboveGround - (o.avion?.().tren ?? 0);
      obediente.atendidos.push(
        `${p.que} a ${Math.round(ruedas / 0.3048)} ft bajando ${(-s.verticalSpeed).toFixed(1)} m/s`,
      );
      if (p.nariz && obediente.nariz === null) {
        const v = Math.max(1, s.airspeed);
        const ahora = Math.asin(Math.max(-1, Math.min(1, s.verticalSpeed / v)));
        obediente.nariz = Math.min(0, ahora + NARIZ_UN_POQUITO);
      }
      if (p.gas) obediente.quitado = true;
    }
    if (obediente.quitado) obediente.gas = 0;
    else if (obediente.gasAjeno) obediente.gas = gasDelJuego;
    mandos.throttle = obediente.gas;
    c.throttle = obediente.gas;
    /*
     * La nariz, con la mano de Guyrami: la trayectoria pedida, y lo que le
     * falta de subida sumado poco a poco, que es lo que hace esa mano para
     * que el aire no se lleve lo que se sostiene —`subidaQueFalta` en
     * `flight/mano.ts`, a uno por segundo y con tope de tres—. Sin eso, una
     * térmica bajando en la recogida se sumaba entera al toque.
     */
    if (obediente.nariz !== null && o.mandoParaSubir) {
      const ahora = o.reloj();
      const dt =
        obediente.reloj === null ? 0 : Math.max(0, Math.min(0.1, ahora - obediente.reloj));
      obediente.reloj = ahora;
      const ritmo = Math.max(1, s.airspeed) * Math.sin(obediente.nariz);
      const pide = o.mandoParaSubir(ritmo + obediente.suma);
      if (typeof pide === "number") {
        mandos.elevator = Math.max(-1, Math.min(1, pide));
        const falta = ritmo - s.verticalSpeed;
        if (Math.abs(mandos.elevator) < 1 || mandos.elevator * falta < 0)
          obediente.suma = Math.max(-3, Math.min(3, obediente.suma + falta * dt));
      }
    }
    obediente.ultimoGas = mandos.throttle;
  };
  o.pilotar((mandos) => {
    const gasDelJuego = mandos.throttle;
    Object.assign(mandos, c);
    if (gasDeLosGasesEnLaRuta && etapa === "ruta") mandos.throttle = gasDelJuego;
    if (obedienteEnElBanco) obedecer(mandos, gasDelJuego);
    volarLaSenda(mandos);
    recoger(mandos);
    // El gas que llega al avión, para la traza (H133): ver `gasQueLlega`.
    gasQueLlega = mandos.throttle;
    /*
     * **Y con la senda o la recogida, las manos en los mandos.** Las ayudas
     * del peldaño que imitan a un piloto —el compensador que sostiene la
     * subida, el nivelador de alas— entran cuando la palanca pasa cerca del
     * centro, que es como el juego sabe que se ha soltado. Este piloto la
     * lleva ahí a menudo sin soltarla, y cada vez que cruzaba las ocho
     * centésimas entraba la otra mano con su ley: en Tukã, con el compensador
     * entero, el JAZ 60 oscilaba entre 0,2 y 2 g en la final y no llegaba a
     * bajar; en Taguató, la recogida del JAZ 90 subía el morro seis grados con
     * tres centésimas de palanca, se pasaba y tocaba a cuatro metros por
     * segundo. Es lo mismo que ya le pasó al automático del juego, y se arregla
     * igual: diciendo quién lleva los mandos. Ver `ControlInputs.automatico`.
     */
    /*
     * Y en la frustrada de una hélice, también (H34e): la palanca la lleva su
     * ley, que pasa cerca del centro al llegar a la actitud, y el compensador
     * que sostiene la subida se metía a sostener lo que subía en ese instante.
     */
    mandos.automatico =
      senda !== null || recogida !== null || obediente.nariz !== null || frustrada !== null;
    if (!recogida && senda !== null) {
      const ahora = o.reloj();
      const dt =
        relojDeLaMedia === null ? 0 : Math.max(0, Math.min(0.1, ahora - relojDeLaMedia));
      relojDeLaMedia = ahora;
      // Sin lo que pica el suelo, que la recogida suma entero (H56).
      const sinElSuelo = mandos.elevator - picadoEnLaSenda;
      palancaMedia =
        palancaMedia === null
          ? sinElSuelo
          : palancaMedia + (sinElSuelo - palancaMedia) * Math.min(1, dt / 2);
    }
    {
      const e = o.estado();
      if (!e.onGround) ultimaCaida = -(e.verticalSpeed - (recogida?.pistaBaja ?? 0));
    }
    palancaPedida = mandos.elevator;
    limitarElAngulo(mandos);
    apuntarElAla(mandos);
    // La palanca que de verdad llegó al avión: de ahí parte la mano. Ver `conLaMano`.
    palancaQueLleva = mandos.elevator;
  });
  /*
   * **La pista es la del campo en el que se está**, no siempre la de casa.
   * En casa es la misma; en el destino, la suya. Ver el argumento `destino`.
   */
  const pistaAhora = () => o.pistaDeAhora?.() ?? o.pista();
  /**
   * **Dónde acaba la zona de toma de la pista de ahora**, m pasado su umbral
   * de aterrizaje (H108): la del juego, `finDeLaZonaDeToma`, con lo que esa
   * pista mide para aterrizar. Es la que mira el juego para dar la toma por
   * larga, y la que mira este banco en «se toca en la zona de toma».
   */
  const zonaDeTomaDeAhora = () => {
    const r = pistaAhora();
    const lda = r.length - (r.desplazado ?? 0);
    // Los pares se cuentan entre umbrales (H130), y el punto de visada
    // empieza en el PAPI si lo hay (H139): ver `marcasDeLaZonaDeToma`.
    return zonaDelJuego(lda, lda - (r.desplazadoEnfrente ?? 0), r.origenDeLaSenda ?? null);
  };
  const finalAhora = (d) => o.puntoDeFinalDe?.(d) ?? o.puntoDeFinal(d);
  let pista = pistaAhora();
  let rumboPista = (pista.heading * Math.PI) / 180;

  /**
   * A qué altura se puede empezar a girar, m.
   *
   * Ciento cincuenta. Por debajo se mantiene el rumbo de salida: girar bajo es
   * lo que estrelló este banco en La Palma —de 62 a 14 metros en cuatro
   * segundos— y es además lo que ningún piloto hace.
   *
   * **Y tiene que estar por debajo de la altura de crucero**, que son
   * doscientos. Se puso primero en doscientos cincuenta, la del circuito de
   * tráfico, y entonces el permiso para girar no llegaba nunca: el avión
   * nivelaba a doscientos, salía recto hasta quedarse sin escenario y el banco
   * se lo apuntaba como «pasada». Un umbral por encima de donde el avión se
   * queda es un umbral que no existe.
   */
  const SEGURO_PARA_GIRAR = 150;

  /**
   * Cuánto antes de un vértice se da el tramo por terminado, m.
   *
   * Trescientos. Un avión no gira en una esquina: gira en un arco, y a treinta
   * y cinco metros por segundo con veinticinco grados de inclinación ese arco
   * mide unos trescientos metros de radio. Anticipar el viraje es lo que hace
   * que el circuito salga rectangular y no en forma de estrella.
   */
  const MARGEN_DE_VIRAJE = 300;
  /**
   * **Y lo que mide el arco a esta velocidad**, si es más: el radio de un
   * viraje de veinticinco grados, `v²/(g·tan 25°)`.
   *
   * Los trescientos metros son el arco de la avioneta. A noventa y cinco
   * metros por segundo el radio es de dos kilómetros: el JAZ 90 empezaba a
   * virar de la base a la final trescientos metros antes del eje y se abría
   * **mil ochocientos metros** al otro lado, en Los Rodeos, alineando a dos
   * kilómetros y medio del umbral. Anticipar el viraje lo que mide el arco es
   * lo que hace que se salga de él sobre el eje.
   *
   * Solo en los dos virajes que llevan a la final, con los treinta grados de
   * ahí: aplicado a todos, el del JAZ 90 se comía la base entera y entraba
   * en final desde el viento en cola.
   */
  /*
   * **Y un segundo más, lo que tarda en alabear.** El arco empieza a contar
   * con el avión ya inclinado, y entrar en los treinta grados lleva un
   * segundo largo: empezando a virar justo a un radio, el JAZ 120 salía del
   * viraje a final con cien metros de pasada al otro lado del eje.
   */
  const margenDeViraje = (s, tramo) =>
    tramo >= 3
      ? Math.max(
          MARGEN_DE_VIRAJE,
          (s.airspeed * s.airspeed) /
            (9.81 * Math.tan(TOPE_DE_INCLINACION_EN_LA_BASE)) +
            s.airspeed,
        )
      : MARGEN_DE_VIRAJE;
  /**
   * Lo que queda de camino por el circuito hasta el punto de toma, m: hasta
   * el vértice al que se va, los tramos que faltan y la final entera.
   */
  const queQuedaHastaTocar = (s, v, desde) => {
    let d = Math.hypot(v[desde].x - s.position.x, v[desde].z - s.position.z);
    for (let k = desde; k < v.length - 1; k++)
      d += Math.hypot(v[k + 1].x - v[k].x, v[k + 1].z - v[k].z);
    const u = finalAhora(0);
    const r = pistaAhora();
    const entrada = v[v.length - 1];
    if (u && entrada)
      d +=
        Math.hypot(entrada.x - u.x, entrada.z - u.z) +
        Math.min(250, (r.length - (r.desplazado ?? 0)) * 0.2);
    return d;
  };

  /**
   * Los vértices del circuito que dibuja el juego, en coordenadas de mundo.
   *
   * Se piden una vez **por pista** y se guardan: pedirlos por fotograma es
   * cruzar la frontera con el juego cientos de veces para nada.
   *
   * **Y por pista, no una vez por vuelo.** Se pedían una sola vez, y la
   * primera era en casa: llegando a La Gomera con el JAZ 60, el AFIS mandó al
   * aire por un tráfico en la pista, el piloto subió por el eje y a ciento
   * cincuenta metros giró hacia el final de la subida **del circuito de Los
   * Rodeos**, a noventa kilómetros. Novecientos segundos derecho hacia
   * Tenerife y contra la ladera del oeste a 1.190 m: el «too low» ×3 y el
   * percance del banco 33/57 eran esto, no el circuito de La Gomera, que va
   * por el sur, sobre el mar. Cambia la pista —otro campo u otra cabecera por
   * el viento— y se vuelve a pedir.
   */
  let vertices;
  let verticesDe = "";
  let verticesDelJuego = null;
  /** Con cuántas medidas del viraje se alargó por última vez. Ver `alargarElVientoEnCola`. */
  let medidasAlAlargar = -1;
  const circuito = () => {
    const r = pistaAhora();
    const de = r ? `${Math.round(r.x)},${Math.round(r.z)},${Math.round(r.heading)}` : "";
    if (vertices === undefined || de !== verticesDe) {
      verticesDe = de;
      verticesDelJuego = o.circuito?.() ?? null;
      medidasAlAlargar = -1;
    }
    /*
     * **Y se vuelve a alargar con el viraje que se va midiendo**, mientras no
     * se haya llegado a la esquina de la base: moverla hacia atrás con el
     * avión en el viento en cola es la misma recta, más larga. Desde la base,
     * ya no se toca.
     */
    if (medidasAlAlargar < 0 || (aDonde <= 3 && medidasDelViraje >= medidasAlAlargar + 20)) {
      medidasAlAlargar = medidasDelViraje;
      vertices = alargarElVientoEnCola(verticesDelJuego);
      // Y a la traza del ala, en ejes de pista: para ver el circuito volado
      // contra el dibujado.
      if (globalThis.__trazaAla && vertices)
        (globalThis.__trazaCircuito ??= []).push(
          vertices.map((p) => ({
            u: Math.round(alUmbral({ position: p })),
            x: Math.round(desvio({ position: p })),
            y: Math.round(p.y - cotaDePista),
          })),
        );
    }
    return vertices;
  };
  /**
   * **Y el viento en cola, alargado lo que haga falta para llegar a la
   * puerta ya alineado**, como alarga cualquier piloto que va justo.
   *
   * La entrada en final del circuito que dibuja el juego está en la senda,
   * a mil ochocientos metros del umbral en la avioneta —noventa y cuatro de
   * altura— y a tres kilómetros y medio en el JAZ 90. En la avioneta eso es
   * salir del viraje a trescientos pies, por debajo de la puerta de los
   * quinientos —ver `PUERTA_BAJA`—, y en el JAZ 60 salir a los quinientos
   * justos: ni uno ni otro pueden llegar a ella estabilizados, porque llegan
   * virando. Un piloto de verdad no baja a la puerta virando: se abre en el
   * viento en cola hasta tener una final en la que quepan unos segundos
   * derecho antes de la puerta.
   *
   * Diez segundos a la de la base más el viraje: el circuito del juego se
   * sigue viendo y se sigue volando, solo más largo por detrás, que es lo que
   * dice el controlador cuando pide «alargue el viento en cola».
   *
   * **Y sin el tope de un kilómetro, que se comía justo a la avioneta.** La
   * cuenta de aquí pide 1.558 m para el JAZ 20 —su entrada en final está a
   * 1.800 m del umbral y la puerta a 2.658—, y el tope la dejaba en mil: el
   * viraje a final empezaba a 2.800 m y, con los 350 m de radio que de verdad
   * vira a la Vref en Guyrami, acababa a 2.430, o sea **pasada la puerta**.
   * Medido en Los Rodeos con la traza de la final: a los quinientos pies,
   * 15,7° todavía virando y 20 m del eje; alineado cuatro segundos después, a
   * 476 ft. Era el «cruzado» de 11,5° a 23° que el banco daba en rojo en cada
   * tirada, y no era viento: en Guyrami el modelo sencillo no tiene, y el
   * rumbo y la trayectoria son el mismo número. Al JAZ 25 le faltaban 447 m,
   * al JAZ 40 240 y al JAZ 60 145; a los reactores, que entran en final más
   * lejos, el tope no los tocaba. Queda uno de dos kilómetros por si una
   * cuenta se va, no como medida.
   */
  function alargarElVientoEnCola(v) {
    if (!v || v.length < 5) return v;
    const [a, b] = v;
    const largo = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const fx = (b.x - a.x) / largo;
    const fz = (b.z - a.z) / largo;
    const u = finalAhora(0);
    const r = pistaAhora();
    if (!u) return v;
    const entrada = Math.hypot(v[4].x - u.x, v[4].z - u.z);
    const toma = Math.min(250, (r.length - (r.desplazado ?? 0)) * 0.2);
    const hastaLaPuerta = PUERTA_BAJA / SENDA - toma;
    /*
     * Y el viraje a final entero: se sale de él un radio más cerca.
     *
     * **El radio, el que el avión vira de verdad** si es más que el de
     * treinta grados a la velocidad de la base: el medido en los virajes de
     * antes (`medirElViraje`) a la velocidad de la final con el margen del
     * juego y lo que deja subir el gas, que es a la que se vira a final. Con
     * `03018G30KT` en Gran Canaria, en Guyrami, el JAZ 90 viraba a final con
     * 1.295 m de radio a 140-149 nudos y la cuenta suponía 826: salía del
     * viraje cruzando el eje a 2,9 km del umbral y llegaba a la puerta, a
     * 2,67, todavía con 9° de cruce, las tres finales. Sin el margen con el
     * que se planea el arco (`MARGEN_DEL_VIRAJE`): con él, el circuito de todos
     * los del modelo completo crecía casi un kilómetro, y en calma llegan a la
     * puerta alineados con el de siempre. Antes de medir nada, el de siempre.
     */
    const delViraje = (suyas.aproximacion ?? 33) + margenDeLaFinal() + BANDA_DEL_GAS;
    const radio = Math.max(
      (DE_BASE * DE_BASE) / (9.81 * Math.tan(TOPE_DE_INCLINACION_EN_LA_BASE)),
      medidasDelViraje > 0
        ? Math.max((delViraje * delViraje) / Math.max(1, deLadoAFondo), delViraje / Math.max(0.01, giroAFondo))
        : 0,
    );
    const hace = hastaLaPuerta + 10 * DE_BASE + radio - entrada;
    const mas = Math.max(0, Math.min(2000, hace));
    if (mas <= 0) return v;
    const atras = (p) => ({ ...p, x: p.x - fx * mas, z: p.z - fz * mas });
    return [
      v[0],
      v[1],
      v[2],
      atras(v[3]),
      { ...atras(v[4]), y: v[4].y + mas * SENDA },
    ];
  }

  /**
   * A qué velocidad se sube y a cuál se navega, m/s.
   *
   * Treinta y cuatro y cincuenta. La primera está bastante por encima de la de
   * rotación —veintiocho— y bastante por debajo de donde este avión deja de
   * subir; la segunda es el crucero de la ficha. Lo que importa de las dos no
   * es el número exacto: es que el piloto **apunte a una velocidad** y no
   * sostenga media palanca, que es como se entra en pérdida subiendo.
   */
  /*
   * **Las velocidades salen de la ficha del avión, no de aquí.**
   *
   * Estaban escritas a mano —34 de subida, 50 de crucero— y eran las del JAZ
   * 20, que era el único que volaba este banco. Con cinco aviones en la flota
   * dejó de ser una simplificación: al turbohélice, que pierde a 37, se le
   * mandaba subir a 34. Se comió los tres mil cuatrocientos metros de Tenerife
   * Norte sin despegar y acabó contra un edificio.
   *
   * La de subida es la de rotación más un margen —es lo que se vuela después
   * de soltar el suelo— y la de crucero es la suya. Con el JAZ 20 salen 32 y
   * 60, o sea casi lo que había.
   */
  const suyas = o.avion?.() ?? {};
  const VELOCIDAD_DE_SUBIDA = (suyas.rotacion ?? 28) * 1.15;
  /**
   * **Y por debajo de diez mil pies no se vuela a velocidad de crucero.**
   *
   * `crucero` es la velocidad de crucero **a nivel de vuelo**, y este banco
   * vuela un circuito a doscientos metros. Para una avioneta da igual —su
   * crucero son 117 nudos y ahí cabe— pero para un reactor no: el JAZ 90 tiene
   * 220 m/s, o sea **428 nudos**, que además está por encima de su propia Vmo.
   *
   * Y lo que hacía el piloto del banco era exactamente eso: mantener 428
   * nudos a doscientos metros del suelo. Medido en Tenerife Sur — a los 157 s
   * iba a 98 m/s y doce metros de altura, y a los 282 s a **212 m/s y tres
   * metros**, trece kilómetros pasado el umbral. No se desviaba: aceleraba a
   * ras de suelo hasta el terreno.
   *
   * Por eso el barrido nunca voló los reactores, y por eso «diecisiete
   * escenarios limpios» quería decir diecisiete con avioneta.
   *
   * El tope son los **250 nudos por debajo de diez mil pies** que rige en
   * medio mundo, y que existe justo por esto: abajo hay tráfico, pájaros y
   * terreno, y a esa velocidad no da tiempo a ver nada. Para los cuatro
   * primeros de la flota no cambia nada, porque ya vuelan por debajo.
   *
   * Es la tercera vez en el mismo día que aparece esta forma —un número igual
   * para toda la flota donde tenía que salir de cada avión—: antes fueron la
   * altura de meter el tren y el tope de morro abajo.
   */
  const ABAJO_NO_SE_CORRE = 128.6;
  const VELOCIDAD_DE_CRUCERO = Math.min(
    suyas.crucero ?? 50,
    ABAJO_NO_SE_CORRE,
  );

  /**
   * Palanca para mantener una velocidad, con un empujón opcional de altura.
   *
   * Si el avión va más deprisa de lo que toca, se tira y sube; si va más
   * despacio, se suelta y acelera. Es como se vuela de verdad y, sobre todo,
   * es lo único que **no puede entrar en pérdida por insistir**: cuanto más
   * cerca de la pérdida está, menos palanca pide.
   */
  /**
   * Lo rápido que se avanza **por el suelo**, en m/s.
   *
   * **Rodando no vale el anemómetro**, y eso lo destapó el viento: en cuanto el
   * motor de vuelo empezó a restar el viento, un avión parado con viento de cara
   * marcaba ya la velocidad del viento. Este piloto decidía el gas de rodaje con
   * `airspeed`, así que daba por hecho que ya iba deprisa, cerraba el gas y
   * frenaba: en Guaraní, Tenerife Norte y La Palma se pasó los quince minutos
   * enteros parado en la plataforma sin llegar nunca al punto de espera.
   *
   * Y es lo correcto por sí solo: rodar es avanzar por el suelo, y lo que decide
   * si te pasas una curva es a qué velocidad la tomas **por el suelo**.
   */
  const porElSuelo = (s) => Math.hypot(s.velocity.x, s.velocity.z);

  /**
   * **Cuánto mando da el timón a esta velocidad, respecto a la de ajuste.**
   *
   * La fuerza de un timón va con la **presión dinámica**, o sea con el cuadrado
   * de la velocidad. Las leyes de este piloto se ajustaron volando la
   * avioneta, y a la velocidad de un reactor el mismo tirón da muchísimo más:
   * a 135 m/s contra los 33 de aproximación de la avioneta son (135/33)² ≈
   * **diecisiete veces**.
   *
   * Medido en Tenerife Sur con el JAZ 90, segundo a segundo, antes de esto: el
   * despegue salía perfecto —diez grados de morro, subiendo a siete metros por
   * segundo— y en cuanto la etapa de subir pedía velocidad con la palanca, el
   * morro se iba a **cincuenta y siete grados** subiendo a setenta y seis
   * metros por segundo. Después, el timón de +0,30 a −0,30 cada dos segundos,
   * el cabeceo oscilando entre −11° y +14°, y la altura desangrándose hasta el
   * suelo. Una oscilación inducida por el piloto de libro.
   *
   * Es lo mismo que el juego ya aprendió con su piloto automático —«una ley de
   * un solo piso no amortigua el fugoide, lo alimenta»—. Aquí se resuelve como
   * lo resuelve cualquier mando de vuelo de verdad: la ganancia se reparte
   * según la presión dinámica.
   *
   * **Y a propósito, sin tocar a los que hoy pasan.** La ganancia no sube de
   * uno: por debajo de 90 m/s —el crucero del turbohélice, que es el avión más
   * rápido que el barrido ya volaba limpio— no cambia nada. Solo se recorta por
   * encima, que es donde vuelan los reactores.
   */
  /**
   * **Configurar el avión según el tramo del circuito**, como se hace.
   *
   * El banco no tocaba nunca ni los flaps ni el tren: ponía `flaps: 0` al
   * empezar y ya. Con la avioneta da igual —tren fijo, lenta, y en Guyrami el
   * juego ayuda con todo—, pero un reactor es **limpio**: al ralentí en
   * descenso no frena, y sin tren ni flaps no hay manera de bajarle la
   * velocidad. El JAZ 90 llegaba a la pista de Asunción a **108 m/s** con una
   * aproximación de 68, y se salía.
   *
   * Así que el piloto hace lo que hace cualquiera en un circuito:
   *
   * - **Subiendo**: tren dentro en cuanto sube de verdad.
   * - **Viento en cola**: frena, y por el través del umbral salen el tren
   *   —en cuanto la velocidad baja de su `vleKt`— y la segunda muesca; veinte
   *   segundos después, las de aterrizar (H133, `loQuePideElCircuito`).
   * - **Base**: las de aterrizar, si no estaban, en cuanto baja de su `vfeKt`.
   * - **Final**: ya configurado. Se frena **antes** de bajar, no bajando.
   *
   * Los límites salen de la ficha de cada avión, así que el mismo piloto vale
   * para los seis. Sacar el tren por encima de su velocidad es romperlo, y
   * eso es justo lo que el juego castiga.
   *
   * **Y en los seis, no solo en los reactores.** Esto era solo para los
   * rápidos, porque con flaps la avioneta y el turbohélice «se quedaban
   * flotando en final hasta agotar el tiempo». No era por los flaps: era la
   * ley de altura, que pedía llegar al suelo en una exponencial y no llegaba
   * nunca —ver `RITMO_AL_TOCAR`—. Sin flaps, el JAZ 60 volaba la final de
   * Los Rodeos a nueve décimas de su Vref con el ala limpia, o sea a un palmo
   * de su pérdida limpia, y el avisador sonaba en la final. Ningún piloto de
   * turbohélice aterriza sin flaps porque sí.
   */
  const configurar = (s, c, tramo, enFinal = false) => {
    if (s.onGround) return;
    const kt = s.airspeed * 1.94384;
    /*
     * **Y el tren y los flaps donde los pide el circuito** (H133): ver
     * `loQuePideElCircuito` en `el-circuito-de-su-manual.mjs`. El tren salía
     * en cuanto se apuntaba a la esquina de allá, en el viento cruzado, y el
     * de verdad sale por el través del umbral, con la segunda muesca.
     */
    if (tramo === 3 && alUmbral(s) >= 0) pasadoElUmbralDesde ??= o.reloj();
    else if (tramo < 3) pasadoElUmbralDesde = null;
    const aqui = globalThis.__loQuePideElCircuito({
      tramo,
      pasadoElUmbral: pasadoElUmbralDesde !== null,
      desdeElUmbral: pasadoElUmbralDesde === null ? 0 : o.reloj() - pasadoElUmbralDesde,
      enFinal,
    });
    if (suyas.trenRetractil) {
      if (aqui.tren && kt < (suyas.vleKt ?? 999)) o.pedirTren?.(true);
      else if (tramo < 2 && s.verticalSpeed > 1 && s.heightAboveGround > 30)
        o.pedirTren?.(false);
    }
    /*
     * **Y los aerofrenos armados, con el tren**, que es la lista antes de
     * aterrizar de un reactor: al tocar salen solos los frenos de tierra. En
     * el avión que no los lleva la palanca no existe y esto no hace nada. Ver
     * `flight/palanca-de-aerofrenos.ts`.
     */
    if ((tramo >= 2 || enFinal) && o.aerofrenos?.()?.palanca === "recogida")
      o.ponerPalancaDeAerofrenos?.("armada");
    /*
     * **Los flaps, con la palanca y no escribiendo dónde están.** Escritos en
     * `controles()` a cada vuelta, el banco los teletransportaba: bajaban
     * del todo en un fotograma, cuando en el juego tardan lo que tardan en
     * su avión. Pidiéndolos por la palanca, este banco vuela el avión que
     * vuela quien juega. Ver `flight/flaps.ts`.
     */
    /*
     * **Y por muescas, como en cualquier avión**: la primera en el viento en
     * cola y la base, y las de aterrizaje en final. Todo abajo desde el viento
     * en cola era la resistencia del aterrizaje volando el circuito: el JAZ 60
     * no llegaba a su velocidad de circuito ni con nueve décimas de gas, y en
     * el aire que sube de Los Rodeos se quedaba subiendo con la palanca
     * adelante.
     */
    const primera = suyas.vfePorMuesca?.[0] ?? suyas.vfeKt ?? 999;
    /*
     * **Y en el modelo completo, la segunda muesca en el viento en cola y la
     * base.** Con la primera, la velocidad de la base —la Vref más quince
     * nudos— está por debajo de la de maniobra de esa muesca: en el 737, la de
     * cinco grados es la Vref más cuarenta. El JAZ 90 volaba allí con la
     * palanca en el tope de ángulo de `limitarElAngulo`, sin margen para
     * sostener la altura, y el circuito de Los Rodeos se volvía un columpio
     * de cien metros. Con la segunda —quince grados en el 737, veinte en la
     * avioneta— esa velocidad es la de su muesca, que es como se vuela un
     * viento en cola; y en la base, las de aterrizar, como estaba: virando a
     * treinta grados, con la segunda el ala volvía a quedarse en el tope y el
     * JAZ 90 bajaba a ocho metros por segundo en el viraje. En Guyrami no hay
     * ala que se quede sin margen.
     *
     * **Y la de su muesca ya no es la Vref más quince**: lo era con la Vref de
     * 132 del JAZ 90. Con la de la FAA, 118, y los flaps que la dan, la Vref y
     * quince le quedan a 1,27 veces su pérdida con la segunda —1,19 en Los
     * Rodeos, que este banco la volaba en verdadera—, y virando al viento en
     * cola cantaba «stall, stall». Con la segunda puesta se vuela a la de
     * maniobra de la segunda: ver `deManiobra`, en `velocidadDelTramo`.
     */
    const segunda = suyas.vfePorMuesca?.[1] ?? 0;
    /*
     * Solo en la palanca de cuatro: la del 1900D tiene dos muescas sacadas,
     * 17,5° y 35°, y su segunda ya es la de aterrizar. Ahí el tercio que se pide
     * abajo cae en su primera, la de 17,5°, que es la muesca más cercana de su
     * palanca. Ver `muescasDeLaPalanca` en `flight/flaps.ts`.
     */
    const conLaSegunda =
      !SENCILLO && (suyas.vfePorMuesca?.length ?? 0) >= 3 && kt < segunda && aqui.tope >= 2;
    /*
     * **Y subiendo, los de despegue hasta la altura y la velocidad de
     * recogerlos**, no fuera en cuanto se deja el suelo. Ver `SUBIDA_LIMPIA`.
     * Del viento en cola en adelante manda lo de abajo, como antes.
     */
    if (flapsDeDespegueFuera && tramo < 2 && !enFinal) {
      const indicada = (o.velocidadDeCabina?.() ?? kt) / 1.94384;
      if (s.heightAboveGround >= ASENTAR_LA_SUBIDA && indicada >= RECOGE_LOS_FLAPS_A)
        flapsDeDespegueFuera = false;
      else {
        o.pedirFlaps?.(1 / 3);
        return;
      }
    }
    flapsDeDespegueFuera = false;
    /*
     * **Y la avioneta, con los de despegue hasta la altura y la velocidad de
     * su lista.** Ver `avionetaConLosDeDespegue`.
     */
    if (avionetaConLosDeDespegue && tramo < 2 && !enFinal) {
      const cuando = suyas.recogeLosFlaps;
      const indicadaKt = o.velocidadDeCabina?.() ?? kt;
      if (!cuando || (s.heightAboveGround >= cuando.pies * 0.3048 && indicadaKt >= cuando.kt))
        avionetaConLosDeDespegue = false;
      else return;
    }
    avionetaConLosDeDespegue = false;
    /*
     * **Y la frustrada de las hélices, muesca a muesca.** Ver
     * `flapsDeLaFrustrada`: una muesca menos cuando ha llegado la anterior,
     * sube y va a la de maniobra de la siguiente. Con las muescas de cada
     * palanca (H34e): la avioneta las vuela como antes, y el bimotor de cuatro
     * y el 1900D de tres, las suyas.
     */
    if (flapsDeLaFrustrada !== null && tramo < 2 && !enFinal) {
      const indicada = (o.velocidadDeCabina?.() ?? kt) / 1.94384;
      const llegaron =
        Math.abs((o.controles?.().flaps ?? flapsDeLaFrustrada) - flapsDeLaFrustrada) < 0.02;
      const k = muescaDe(flapsDeLaFrustrada);
      if (k > 1) {
        const siguiente = MUESCAS_DE_LA_PALANCA[k - 1];
        if (llegaron && s.verticalSpeed > 1 && indicada >= deManiobraCon(siguiente))
          flapsDeLaFrustrada = siguiente;
      } else if (s.heightAboveGround >= ASENTAR_LA_SUBIDA && indicada >= RECOGE_LOS_FLAPS_A)
        flapsDeLaFrustrada = 0;
      if (flapsDeLaFrustrada > 0) {
        o.pedirFlaps?.(flapsDeLaFrustrada);
        return;
      }
    }
    flapsDeLaFrustrada = null;
    const pedidos =
      aqui.tope >= 3 && kt < (suyas.vfeKt ?? 999)
        ? 1
        : tramo >= 3 && conLaSegunda
          ? 2 / 3
          : tramo >= 3 && kt < primera
            ? 1 / 3
            : tramo < 3 && !enFinal
              ? Math.min(MUESCAS_DE_LA_PALANCA[aqui.tope] ?? 1, flapsPorSuManiobra(kt))
              : 0;
    /*
     * **Y nunca se recoge una muesca por debajo de la de maniobra de la que
     * queda** (H133). La segunda del viento en cola se pedía a cualquier
     * velocidad, y tras irse al aire el JAZ 90 llegó a él con todo fuera a
     * 101 nudos: la recogió a 0,67, cuya pérdida es 105, virando a treinta
     * grados. Recoger es solo a la de maniobra de lo que queda —«Retract
     * flaps if > Fbug SPD» (Regli, p. 2-19)—; más despacio, se queda lo que
     * hay. En Guyrami el ala no pierde.
     */
    const lleva = o.palancaDeFlaps?.() ?? 0;
    const indicadaAhora = (o.velocidadDeCabina?.() ?? kt) / 1.94384;
    o.pedirFlaps?.(
      !SENCILLO && pedidos < lleva - 0.01 && indicadaAhora < deManiobraCon(pedidos) ? lleva : pedidos,
    );
  };
  /** Desde cuándo se ha pasado el umbral por el través en el viento en cola, s de juego, o `null`. Ver `loQuePideElCircuito`. */
  let pasadoElUmbralDesde = null;
  /**
   * **Y hasta el viento en cola, los flaps que pide la velocidad**, no el ala
   * limpia a cualquiera (H132): ver `muescaPorSuManiobra` en
   * `flaps-por-su-maniobra.mjs`. Ido el último de despegue o de la frustrada,
   * esto pedía cero, y la de circuito de los reactores es la de maniobra con
   * los flaps del viento en cola: el JAZ 90 viraba limpio a 146–156 nudos con
   * el ala en el avisador. Es lo que la banda del circuito le pinta de verde a
   * quien juega (`minimaConFlaps` en `velocidades-de-despegue.ts`). En
   * Guyrami, cero, como estaba: allí el ala no pierde.
   */
  /** Cuánto por debajo de la de maniobra de lo que se lleva se saca la muesca siguiente, m/s: cinco nudos. */
  const HOLGURA_AL_SACARLOS = 5 * 0.514444;
  const flapsPorSuManiobra = (kt) => {
    // Preguntado aquí y no al definirse: `SENCILLO` se escribe más abajo.
    if (SENCILLO || !suyas.llevaFlaps || (suyas.maniobraPorMuesca?.length ?? 0) < 2) return 0;
    const k = globalThis.__muescaPorSuManiobra({
      indicada: (o.velocidadDeCabina?.() ?? kt) / 1.94384,
      maniobras: suyas.maniobraPorMuesca,
      lleva: muescaDe(o.palancaDeFlaps?.() ?? 0),
      holgura: HOLGURA_AL_SACARLOS,
    });
    return MUESCAS_DE_LA_PALANCA[k] ?? 0;
  };

  /**
   * La velocidad a la que toca ir en el circuito, m/s.
   *
   * **La de circuito, de la primera esquina a la última.** Un reactor no se
   * puede frenar bajando: hay que llegar a final ya lento, y para eso no hay
   * que haberse acelerado antes.
   *
   * Hasta la esquina de allá se iba a la de crucero con el tope de los 250
   * nudos —y desde ahí a la de aproximación con un margen—, y un reactor a
   * 250 nudos no vuela un circuito: vira con tres
   * kilómetros de radio. Medido en Los Rodeos con el JAZ 90 —el banco que
   * pedía este cambio—: subía con el gas a fondo, llegaba al viento en cola a
   * ciento veintidós metros por segundo, ya con el gas cortado y sin poder
   * frenar —un reactor limpio no frena, y por encima de su `vfeKt` no hay
   * flaps que sacar—, se abría en el viraje por encima de las estribaciones
   * de Anaga y tocaba terreno a ciento dieciséis.
   *
   * Lo que hace un piloto de verdad es no acelerar de más: de la subida al
   * circuito, a la de circuito de su ficha, que es la de maniobra con los
   * flaps del viento en cola. Ver `velocidadDeCircuito` en `aircraft.ts`.
   *
   * **Y las hélices, desde el viento en cola.** Lo de los reactores iba
   * solo para ellos, y las hélices volaban el circuito entero a su crucero:
   * el JAZ 60 a noventa metros por segundo, ciento setenta y cinco nudos, con
   * una Vref de cuarenta y ocho. Con ese radio la base se le quedaba corta y
   * entraba en final cruzando el eje: en Los Rodeos, con Tukã, alineaba tarde
   * y tocaba a catorce metros del eje. En el viento en cola se frena, como
   * en cualquier avión, y la subida y el primer tramo siguen como estaban.
   *
   * **Y se frena a la de la base, no a la de circuito**: la Vref más quince
   * nudos, o la de circuito si es menos. Es lo que cabe en los virajes que
   * quedan —ver `TOPE_DE_INCLINACION_EN_LA_BASE`— y es la de base de
   * cualquier manual: primera muesca de flaps, y en final las de aterrizar.
   */
  const DE_CIRCUITO = suyas.circuito ?? (suyas.aproximacion ?? 40) * 1.3;
  const DE_BASE = Math.min(
    DE_CIRCUITO,
    (suyas.aproximacion ?? 33) + 15 * 0.514444,
  );
  /**
   * **La de maniobra de los flaps que se han pedido**, verdadera, m/s: 1,3
   * veces la pérdida con ellos, de `maniobraPorMuesca` en `sondas.ts`, y la
   * muesca la de la palanca, que es la que se ha elegido. Cero sin flaps, en
   * Guyrami o sin sonda.
   *
   * **La Vref y quince es de los flaps de aterrizar**, y el viento en cola se
   * vuela con la segunda muesca. Con la Vref de la FAA el JAZ 90 la llevaba a
   * 1,19 veces su pérdida con quince grados en Los Rodeos —en verdadera, que es
   * un 6 % menos de indicada allí—, y virando a treinta grados el avisador
   * suena a 1,15: medido en el vuelo entero, dos «stall, stall» a 126 nudos verdaderos
   * con 1,14 g, α 11,3° con el avisador a 11,28° (enmienda H25a del ADR 0027).
   * Lo que se hace de verdad es lo del E-Jet: el viento en cola con F3 a 160 y
   * la Vref y poco solo con los de aterrizar puestos, a mitad de la base
   * (Regli, *Embraer EMB190 – Summary*, p. 2-24), y nunca por debajo del punto
   * verde de lo que se lleva (p. 2-19). Así que con la segunda se vuela a la de
   * maniobra de la segunda, y al pedir las de aterrizar, en la base, a la Vref
   * y quince, como estaba: la de maniobra de las de aterrizar queda debajo.
   */
  const deManiobra = (s) => {
    const tabla = suyas.maniobraPorMuesca;
    if (SENCILLO || !suyas.llevaFlaps || !tabla?.length) return 0;
    const palanca = o.palancaDeFlaps?.() ?? 0;
    // Las muescas van repartidas a partes iguales: ver `muescasDeLaPalanca`.
    const indicada = tabla[Math.round(palanca * (tabla.length - 1))] ?? 0;
    return enVerdadera(s, indicada);
  };
  const velocidadDelTramo = (tramo = 1, s = null) =>
    tramo >= 3
      ? Math.min(VELOCIDAD_DE_CRUCERO, Math.max(DE_BASE, s ? deManiobra(s) : 0))
      : NECESITA_TECNICA
        ? Math.min(VELOCIDAD_DE_CRUCERO, DE_CIRCUITO)
        : VELOCIDAD_DE_CRUCERO;

  const AJUSTADO_HASTA = 90;
  /**
   * **Si este avión necesita la técnica de los rápidos.**
   *
   * Frenar en el circuito, sacar tren y flaps, no meter gas con velocidad de
   * sobra: todo eso es lo que hace falta para aterrizar un reactor, y lo que
   * **rompía a la avioneta y al turbohélice** cuando se lo apliqué a todos. Se
   * midió: con la configuración para toda la flota, el JAZ 20 y el JAZ 60 —que
   * pasaban 26 de 26— se quedaban flotando en final hasta agotar el tiempo.
   * Todo su piloto está afinado para aterrizar sin flaps, y con ellos
   * sustentaban de más y no tocaban nunca.
   *
   * Así que la raya es la misma que la de la ganancia: el banco se afinó con
   * aviones hasta 90 m/s de crucero, y la técnica extra es para los de
   * encima. Enseñársela también a la avioneta sería otro cambio, con su propia
   * medida delante — no uno que se cuela con este.
   */
  const NECESITA_TECNICA = (suyas.crucero ?? 0) > AJUSTADO_HASTA;
  /**
   * **Y lo que se aprendió de la pérdida, solo en el modelo completo.**
   *
   * Llegar a la final configurado y a la Vref en indicada, llevar la senda y
   * la altura del circuito con el automático, quitar el gas a cincuenta pies
   * y bajar el morro al tocar: todo eso sale de volar un reactor con sus
   * coeficientes, donde está la pérdida y donde el morro tarda. El modelo
   * sencillo de Guyrami no tiene ni lo uno ni lo otro —el gas es la
   * velocidad—, y el automático del juego, pensado para el completo, lo
   * llevaba bajo y rápido a la final de Los Rodeos: el JAZ 120 tocaba antes
   * del umbral y se salía (43 de 43 en main, 35 de 43 con esto puesto
   * también ahí). En Guyrami el piloto del banco vuela como volaba.
   */
  const REACTOR_COMPLETO = NECESITA_TECNICA && peldano !== "guyrami";
  /**
   * **El gas de la subida**, el que se lleva subiendo y el que se engancha con
   * el automático en `FLCH SPD`, que no lo toca.
   *
   * En el reactor del modelo completo, el que da la velocidad que toca —ver el
   * comentario del circuito: con todo el empuje de subida acelera sin parar—.
   * **En la hélice, el de su manual** (H57): a fondo, o la potencia de subida
   * del que la tiene por debajo de la de despegue. Ver `gasDeSubida` en
   * `gases-automaticos.ts`. Era también el que sale de la velocidad que sobra,
   * y al llegar a la altura de aceleración con catorce nudos de más el JAZ 40
   * enganchaba 0,40: con él no subía el circuito, se iba a 57–71 nudos con la
   * segunda muesca y sonaba «stall, stall» 33 veces (H34e). Con 0,52, tras la
   * frustrada, subía a 82–85 nudos con 89 pedidos. En Guyrami y en los lentos,
   * a fondo, como estaba.
   */
  const gasParaSubir = (s) => {
    if (!NECESITA_TECNICA || peldano === "guyrami") return 1;
    if (suyas.propulsion === "helice") return suyas.gasDeSubida ?? 1;
    const topeSubiendo = Math.max(VELOCIDAD_DE_SUBIDA, DE_CIRCUITO);
    return Math.max(0, Math.min(1, 0.55 + (topeSubiendo - s.airspeed) * 0.04));
  };
  /**
   * **Y la bajada que se aprendió volando los de fuselaje ancho, en todos los
   * del modelo completo que vuelan como reactores**: por el arco del viraje a
   * final, sin tirarse a por la senda y sin bajar desde la base a la altura de
   * la entrada en final.
   *
   * Se midió con el JAZ 110 y se dejó solo en los anchos porque el JAZ 90
   * «pasaba sin ellas». Pasaba al filo, y una de cada dos no (#192). Medido en
   * Los Rodeos con la traza de la final: el JAZ 90 empezaba el viraje de ciento
   * ochenta grados a final 44 m por encima de la senda contada por el eje
   * —que no cuenta el arco— y bajando a 9 m/s; se pasaba hasta 81 m por debajo,
   * subía a 5 m/s con tres cuartos de gas, se volvía a pasar 53 m por encima y
   * llegaba a la puerta de los quinientos pies picando a 7,1 m/s, a 35 m del
   * eje. No era el viraje ni la captura del eje: era la senda, que se movía
   * debajo del avión mientras viraba, y un columpio de cuarenta segundos que
   * nacía ahí. El JAZ 60 —el 1900D, con crucero de reactor— vuela con estas
   * mismas leyes, y llegaba a la puerta bajando a 6 m/s y tocaba a 2,8.
   */
  const BAJA_POR_EL_ARCO = REACTOR_COMPLETO;
  const ganancia = (s) =>
    Math.min(1, (AJUSTADO_HASTA / Math.max(1, s.airspeed)) ** 2);

  /**
   * **La verdadera que toca para volar una indicada, aquí y ahora**, m/s.
   *
   * El piloto del banco pilota con `airspeed`, que es la verdadera, y la
   * Vref de la ficha es **indicada**: es la que marca el anemómetro y la que
   * dice dónde está la pérdida. A nivel del mar son lo mismo; en Los Rodeos,
   * a seiscientos metros y con calor, la misma indicada es un cuatro por
   * ciento más de verdadera. Volando la Vref como verdadera, el JAZ 90 iba
   * allí por debajo de su Vref sin saberlo. La proporción se le pregunta al
   * propio anemómetro del juego.
   */
  const enVerdadera = (s, indicada) => {
    const nudos = o.velocidadDeCabina?.() ?? 0;
    return nudos > 20 ? (indicada * s.airspeed) / (nudos / 1.94384) : indicada;
  };
  /**
   * **Lo que se suma a la Vref para volar la final**, m/s indicados: lo que
   * pide el juego, `margenDeLaFinal` por la sonda.
   *
   * La velocidad de aproximación es la Vref más un margen —cinco nudos en
   * calma, más con viento de cara y con rachas— y se cruza el umbral a la
   * Vref. Es el colchón que hace que una racha no deje al avión debajo de su
   * Vref. El banco llevaba su propia cuenta: la regla del reactor —media cara
   * y la racha entera, de cinco a veinte— en todos los aviones, y con lo que
   * medía su propio anemómetro, que es sobre todo su propio vaivén de gas y de
   * senda. El juego lo cuenta con el viento del parte y con la regla de cada
   * clase de avión (enmienda H25d del ADR 0027), y es lo que pide su marca, su
   * banda y su puerta: el banco vuela eso, no una copia (enmienda H25e). Sin
   * la sonda, los cinco nudos de la calma.
   */
  const margenDeLaFinal = () => (o.margenDeLaFinal?.() ?? 5) * 0.514444;
  /**
   * **Y el margen se quita en la final corta**, m antes del umbral: para
   * cruzarlo a la Vref, que es como lo cruza un piloto de verdad.
   *
   * El banco volaba la Vref más el margen hasta la recogida, y el margen se
   * lo tenía que comer la recogida entera. Y en Los Rodeos el margen no son
   * cinco nudos: la racha que mide el banco en su anemómetro va de 2 a 6
   * nudos y lo que sopla de cara salta de 1 a 9, así que la final del JAZ 90
   * pedía de 137 a 142 nudos con la Vref en 132, medido con la traza. Cruzó
   * el umbral a 140, empezó a recoger y tocó a 609 m, pasada la zona. Mil
   * quinientos metros son unos veinte segundos de final, medio
   * nudo por segundo, que el gas quita sin tirones; y empiezan por debajo de
   * la puerta de los quinientos pies, que se cruza todavía con el margen
   * entero. Lo que queda encima en el umbral es solo lo del viento.
   */
  const SE_QUITA_EL_MARGEN_DESDE = 1500;
  /**
   * **Lo que deja subir la velocidad el gas a mano antes de quitar**, m/s:
   * tres, seis nudos. Por debajo de lo pedido mete, por encima de esto quita,
   * y en medio el gas lleva la senda. Ver «Y el gas lleva la velocidad, y
   * también la senda por debajo» y `techoDeLaFinal`.
   */
  const BANDA_DEL_GAS = 3;
  /**
   * **Y en los últimos treinta metros, la senda ya no se persigue**, m de
   * ruedas.
   *
   * Hasta aquí el automático lleva la senda corrigiendo lo que se separa, y
   * eso en los últimos metros es lo que se enseña a no hacer: por debajo de
   * los cien pies se vuela el punto de toma con el ritmo de bajada quieto, y
   * no se cazan los últimos metros de senda. Medido con la traza de la final
   * del JAZ 90 en Los Rodeos: 5,5 m por debajo de la senda en el último
   * kilómetro, la volvió a coger justo encima del umbral y empezó a recoger
   * bajando 2,2 m/s en vez de 3,7 —flotó hasta los 609 m—; en otra pasada,
   * cazándola por arriba, empezó a 5 m/s y tocó a 1,99. Desde aquí se baja al
   * ritmo de la senda y desde donde se esté: se toca un poco antes o un poco
   * después, y la recogida empieza siempre igual.
   */
  const SIN_PERSEGUIR_LA_SENDA = 30;
  /**
   * **La recogida**, que este piloto no hacía: el último tramo de la toma, de
   * la senda al suelo.
   *
   * Lo que había eran dos formas de no hacerla. En los reactores del modelo
   * completo, gas fuera a quince metros —el *retard*— y ni un grado de
   * morro: se tocaba bajando a unos **cuatro metros por segundo**, la senda
   * entera hasta el asfalto. Se había probado a pedirle al automático que
   * bajara cada vez más despacio y no llegaba: gira la trayectoria a una
   * décima de g, con un morro que tarda cinco segundos. En los demás, la ley
   * de altura pedía llegar a cero sobre la pista con un ritmo proporcional a
   * lo que faltaba, y eso es una exponencial: **no llega nunca**. El avión se
   * quedaba a un metro flotando y tocaba cuando se le acababa la velocidad.
   * Medido: unos ochocientos metros pasado el umbral en Pilar y Ayolas, y dos
   * mil en Guaraní con el JAZ 90.
   *
   * Un piloto de verdad hace otra cosa, y es lo que hace esto: a una altura
   * que depende de lo deprisa que baja —tres segundos de senda, que en la
   * avioneta son seis metros y en el JAZ 90 trece—, quita el gas y
   * va levantando el morro para que **el ritmo de bajada se reparta en la
   * altura que queda**: la senda arriba y metro y pico por segundo al tocar.
   * Pedido así —el ritmo en proporción a la altura, más un resto que no se
   * acaba— el suelo llega en un tiempo contado, no en una exponencial.
   */
  const RITMO_AL_TOCAR = 1.2;
  /** Cuántos segundos de senda antes del suelo empieza la recogida. */
  const SEGUNDOS_DE_RECOGIDA = 3.2;
  /**
   * **El modelo sencillo va aparte**, porque ahí el gas es la velocidad y no
   * hay ala que pierda: quitar el gas en la recogida es tirarse al suelo a la
   * caída sin motor. En Guyrami la recogida es solo de morro, con el gas
   * llevando la velocidad como toda la final.
   */
  const SENCILLO = peldano === "guyrami";
  /**
   * **Y en un reactor del modelo completo, la recogida de su manual** (#192):
   * el gas al ralentí a los treinta pies y no al empezar a recoger, y se
   * busca tocar a dos pies por segundo.
   *
   * Lo del E190: «30ft Idle · 20ft Flare» (C. Regli, *Embraer EMB190 –
   * Summary*, p. 2-26, de la técnica de aterrizaje del OM-A 8.3.2.42.1), y el
   * *retard* de sus gases, «Idle during flare (30ft until T/D)» (p. 1-15).
   * Este banco cortaba el gas donde empezaba a recoger, a los tres segundos y
   * pico de senda —en el JAZ 90, de once a quince metros, 35–49 ft—, y con el
   * ala de este avión el ralentí se nota enseguida: en el banco de mesa (el
   * modelo, el automático y las ráfagas del juego, cuarenta finales) pierde
   * seis nudos en tres segundos recogiendo. Con el gas hasta los treinta pies
   * y la cuenta acabando en dos pies por segundo, las tomas de más de 2 m/s
   * bajan de 26 de 40 a 7 (σ_w de 1 m/s), y en aire quieto toca a 1,27 m/s y
   * no a 1,74.
   *
   * **La recogida no empieza a los veinte pies, y se midió**: en ese banco de
   * mesa, en aire quieto, el JAZ 90 recogiendo a veinte pies toca a 3,7 m/s
   * aun subiendo el morro siete grados a cuatro por segundo, y a treinta a 2,5:
   * a este avión le hacen falta cinco grados de morro y tres segundos para
   * quitarse la senda, y al E190 de verdad dos o tres grados. Es del modelo, no
   * de este piloto —ver el informe del #192—, así que aquí se empieza donde
   * empezaba, a los segundos de senda de `SEGUNDOS_DE_RECOGIDA`.
   */
  const RECOGIDA_DE_REACTOR = !SENCILLO && suyas.propulsion === "chorro";
  /**
   * **Y en los reactores grandes, a la altura de su manual** (H113): treinta
   * pies, los del 747-400 y los del 777 —de veinte a treinta—, y no los tres
   * segundos y pico de senda, que en el 787 y el 747 eran 42–48 pies. Más
   * arriba si baja de más, contando lo que nota en el asiento; con el perfil
   * desde lo que baja de verdad; y con el tope del ángulo que cuenta el que le
   * queda al ala. Ver `alturaDeLaRecogidaDelManual` y `topeDelAnguloAlRecoger`
   * en `recogida-del-reactor.mjs`.
   *
   * **El JAZ 90 no**: su manual recoge a veinte pies —«30ft Idle · 20ft
   * Flare»— y en el modelo eso es tocar a 3,7 m/s (#192, arriba); y su ala
   * llega ya al avisador en alguna recogida de la mesa con el tope de siempre,
   * así que abrírselo no es lo suyo. Grande es lo que el banco ya llama grande,
   * más de treinta metros de envergadura (ver `porLaPresion` en `recoger`).
   */
  const RECOGIDA_DEL_MANUAL = RECOGIDA_DE_REACTOR && (suyas.envergadura ?? 0) > 30;
  /** Lo que tarda su trayectoria en seguir al morro, s: ver `loQueTardaLaTrayectoria`. */
  const LO_QUE_TARDA_LA_TRAYECTORIA = RECOGIDA_DEL_MANUAL ? globalThis.__loQueTardaLaTrayectoria(avionPorId(suyas.id)) : 0;
  /**
   * **Un bimotor de hélice en el modelo completo, recogiendo con racha.**
   *
   * El JAZ 50 de Los Rodeos tocaba a 2,05, 2,13 y 2,16 m/s en las rondas c26,
   * c27 y c28, con la comprobación pidiendo de uno a dos: una racha que baja
   * en los últimos cuatro metros —en la traza de H34a, el ángulo de ataque de
   * 1,3° a −2,6° en tres décimas de segundo, con la palanca quieta y la carga
   * en 0,79 g— y la mano que tenía, medio gas por metro por segundo de más,
   * no llegaba a pararla. Quien vuela un bimotor nota la racha en el asiento
   * antes de verla en el variómetro, y mete gas y tira a la vez. Aquí: el
   * doble de proporcional cuando se baja más de lo que pide el perfil, el gas
   * entero por cada metro por segundo de más, y otro tanto por cada g que
   * falte.
   *
   * Medido en una mesa con el modelo, el automático en la senda, el gas de la
   * final y las rachas del juego (σ 1 m/s, trescientas finales por avión,
   * `h34d/mesa50/` del scratchpad): las tomas de más de 2 m/s del JAZ 50 van
   * de 64 a 24 de 267, la peor de 3,84 a 2,95 m/s, y se toca 13 m más allá de
   * mediana —las de más de 600 m, de 2 a 4—; con la racha de cara de H34a, de
   * 64 a 32; con σ 1,5, de 94 a 63. El JAZ 40, de 19 a 11, y el JAZ 60, de 86
   * a 35, sin flotar más: las suyas de más de 600 m, de 47 a 32.
   */
  const BIMOTOR_EN_LA_RECOGIDA =
    !SENCILLO && suyas.propulsion === "helice" && (suyas.motores ?? 1) >= 2;
  /**
   * **Y si ese bimotor es de turbina libre** (H72): lo que tarda su motor en
   * dar lo que se le pide, s (`respuestaDelMotor` de la ficha, ADR 0034), y su
   * recogida, la de un empuje que llega tarde. Ver
   * `scripts/recogida-del-turbohelice.mjs`.
   */
  const LO_QUE_TARDA_EL_MOTOR = avionPorId(suyas.id)?.respuestaDelMotor?.subida ?? 0;
  const TURBOHELICE_EN_LA_RECOGIDA = BIMOTOR_EN_LA_RECOGIDA && LO_QUE_TARDA_EL_MOTOR > 0;
  /** El ritmo al que se busca tocar, m/s: el del perfil de `recoger`. */
  const ritmoAlTocar = RECOGIDA_DE_REACTOR ? 2 * 0.3048 : RITMO_AL_TOCAR;
  /*
   * Las ruedas a las que un reactor pone el gas al ralentí, treinta pies, van
   * con el gas de su recogida: ver `gasDelReactorEnLaRecogida` en
   * `scripts/recogida-del-reactor.mjs`.
   */
  /*
   * **Y lo que el avión ya está acelerando, en la recogida de un reactor**: lo
   * que nota en el asiento un piloto al que una racha le quita el ala, con el
   * tamaño del avión desde H46. Vive en `scripts/recogida-del-reactor.mjs`.
   */
  /**
   * **Y la senda, con el morro del automático en todo el modelo completo**,
   * no solo en los reactores.
   *
   * La ley de altura de este banco manda palanca en proporción al ritmo que
   * falta, sin amortiguar, y con las hélices se aguantaba porque volaban la
   * final limpias y a nueve décimas de la Vref, con el suelo de velocidad
   * prohibiéndoles tirar casi siempre. Configuradas y a la Vref más cinco,
   * esa ley hace lo mismo que hacía con el JAZ 90: medido con la traza del
   * ala, el JAZ 60 en Los Rodeos iba de −8° a +10° de ángulo cada ocho
   * segundos. Del viento en cola en adelante vuela la altura y la senda el
   * automático del juego, con sus topes, como en los reactores; subiendo y
   * en el primer tramo, lo de siempre. En Guyrami no: ver `REACTOR_COMPLETO`.
   */
  const CON_EL_AUTOMATICO = !SENCILLO;
  /**
   * **Y en Guyrami, la senda con el morro y sin tope de ala.**
   *
   * En el modelo sencillo el gas es la velocidad: por encima de la mitad
   * larga sube solo y por debajo baja, y el morro suma o resta a eso. A la Vref
   * más cinco con flaps, el gas que la sostiene está justo en el punto en el
   * que el avión ni sube ni baja, así que la senda la tiene que llevar entera
   * el morro. La ley de altura de arriba no llega: su palanca va acotada a
   * tres décimas por la pérdida —que aquí no hay— y es proporcional, así que
   * se planta con un error. Medido en Guaraní con el JAZ 90: bajando a metro
   * y medio por segundo donde la senda pide cuatro, cruzó el umbral a
   * doscientos cuarenta metros y se fue al aire.
   *
   * Aquí se pide el ritmo de la senda más lo que falta de altura, y la
   * palanca lo busca con un término proporcional y uno que acumula.
   */
  let sendaSencilla = 0;
  /*
   * **Y con el ritmo que se le dé**: el de la senda en final y, en el viento
   * en cola y la base, el de la bajada planeada —ver `planearLaBajada`—, que
   * es cero mientras el circuito va nivelado.
   */
  const porLaSendaSencilla = (s, objetivo, dt, ritmo = -porElSuelo(s) * SENDA) => {
    const quiere = Math.max(
      -CAIDA_MAXIMA,
      Math.min(
        bamboleo.length ? 8 : 3,
        ritmo + (objetivo - alto(s)) * 0.15 + bamboleoAhora.ritmo,
      ),
    );
    const falta = quiere - s.verticalSpeed;
    // Con sitio para llegar a toda la palanca: con ocho, el acumulado se
    // plantaba en −0,36 y el JAZ 90 bajaba a tres donde la senda pide cuatro.
    sendaSencilla = Math.max(-25, Math.min(25, sendaSencilla + falta * dt));
    return Math.max(-0.8, Math.min(0.8, falta * 0.06 + sendaSencilla * 0.03));
  };

  /**
   * **La senda como la lleva un niño en Guyrami: con la mano.** Ver
   * `OBEDIENTE`. La mano del modelo sencillo pide una trayectoria y busca la
   * palanca que la da —`mandoParaSubir`—, hasta el tope, y no el ocho décimas
   * de la ley de este banco. Con ese tope, y la ayuda sosteniendo la Vref más
   * cinco con el gas, el JAZ 20 no bajaba la senda de tres grados: llegaba a
   * los quinientos pies 53 m por encima. La trayectoria que se pide es la de
   * la ley de arriba: la de la senda más lo que falta de altura.
   */
  const porLaSendaConLaMano = (s, objetivo, dt) => {
    const quiere = Math.max(
      -CAIDA_MAXIMA,
      Math.min(3, -porElSuelo(s) * SENDA + (objetivo - alto(s)) * 0.15),
    );
    const pide = o.mandoParaSubir?.(quiere);
    return typeof pide === "number"
      ? Math.max(-1, Math.min(1, pide))
      : porLaSendaSencilla(s, objetivo, dt);
  };

  const palancaPorVelocidad = (s, objetivo, extra = 0) =>
    ganancia(s) *
    Math.max(-0.35, Math.min(0.35, (s.airspeed - objetivo) * 0.05 + extra));

  /**
   * Palanca para quedarse a una altura, amortiguada.
   *
   * El término de velocidad vertical es lo que impide el vaivén: sin él, el
   * avión llega a la altura pedida con toda la subida encima, se pasa, corrige
   * y se pasa más. Con él llega y se queda.
   *
   * Y por debajo de la velocidad que se está volando no se tira, pase lo que
   * pase: una altura que falta se recupera, una pérdida en viraje no.
   *
   * **Cuál es esa velocidad es el tercer argumento, y no siempre es la de
   * subida.** Estaba fija en la de subida, treinta y cuatro, y en final se
   * vuela a treinta a propósito — o sea que en toda la aproximación el piloto
   * tenía prohibido tirar y la senda no mandaba nada hacia arriba: sobraba el
   * lazo entero. Lo que queda es el suelo de verdad, que es la velocidad que
   * el propio piloto está pidiendo con el gas en ese momento.
   */
  /**
   * Subir de verdad: la velocidad de subida, **y que además suba**.
   *
   * Sostener una velocidad no es subir. Un lazo que solo mira la velocidad se
   * conforma con cualquier actitud en la que la velocidad cuadre, y la más
   * fácil es el vuelo nivelado: medido en Tukã recién despegado, velocidad
   * clavada en 35 m/s, palanca en 0,06 y cuarenta centímetros por segundo de
   * ascenso. Se iba del extremo de la pista a tres metros del suelo.
   *
   * En el modelo sencillo no se notaba porque ahí el avión va donde apunta el
   * morro y con el gas a fondo sube solo.
   *
   * Así que el mando es el de siempre **más un empujón cuando sobra velocidad
   * y no se sube**. En el modelo sencillo, que ya sube, el empujón vale cero y
   * no cambia nada; en el de coeficientes es lo que levanta el avión.
   *
   * Y se probó lo obvio antes: pedir metros por segundo a secas, como al
   * nivelar. Con techo de cuatro, en Encarnación el terreno de la salida sube
   * más deprisa y el avión se metió en la ladera subiendo limpio; con techo de
   * doce, el modelo de coeficientes se pasa de tirón y pierde el vuelo. El
   * mando de velocidad con un extra es lo único que valió para los dos.
   */
  /**
   * El cabeceo de ahora, en radianes, sacado del cuaternión del avión.
   *
   * Hace falta porque la subida inicial **no se vuela por velocidad**: se
   * rota a una actitud y se mantiene. Ver `subirDeVerdad`.
   */
  const cabeceoDe = (s) => {
    const q = s.orientation;
    const v = 2 * (q.w * q.x - q.y * q.z);
    return Math.asin(Math.max(-1, Math.min(1, v)));
  };

  /**
   * **Lo deprisa que sube el morro sobre el horizonte**, rad/s.
   *
   * No es `pitchRate`, que es el giro en los ejes del avión: virando a
   * treinta grados la avioneta gira en ellos cuatro grados por segundo con el
   * morro quieto sobre el horizonte, y amortiguar eso es empujar en cada
   * viraje. Es lo que se ve por el parabrisas: el giro de cabeceo y el de
   * guiñada que suben el morro, sobre el coseno del cabeceo. Ver
   * `AMORTIGUA_EL_MORRO`.
   */
  const ritmoDelMorro = (s) => {
    const { x, y, z, w } = s.orientation;
    const arriba = 1 - 2 * (x * x + z * z);
    const derecha = 2 * (x * y + w * z);
    return (
      ((s.pitchRate ?? 0) * arriba + (s.yawRate ?? 0) * derecha) /
      Math.max(0.2, Math.cos(cabeceoDe(s)))
    );
  };

  /**
   * La actitud de la subida inicial, rad.
   *
   * Doce grados. Es lo que se rota en cualquier avión de transporte y algo más
   * de lo que necesita una avioneta, pero **sostener una actitud es lo mismo
   * en los dos** y es lo que de verdad se hace: se tira hasta el morro que
   * toca, se deja ahí, y la velocidad sale sola.
   */
  const CABECEO_DE_SUBIDA = (12 * Math.PI) / 180;
  /**
   * Lo que el ala de la avioneta se queda del avisador como poco en la subida
   * inicial, rad: el de su frustrada, repetido aquí porque esto corre en la
   * página. Ver `MARGEN_AL_AVISADOR` en `la-frustrada.mjs`.
   */
  const MARGEN_AL_AVISADOR = (4 * Math.PI) / 180;

  /**
   * **Lo que gira el morro al rotar**, rad/s: tres grados por segundo.
   *
   * Es lo del E-Jet: «Rotate 3°/sec to 18° ANU, then FD» con los dos motores,
   * y la protección de la cola solo vale con ese ritmo: «Tail strike protected
   * only if normal rotation (3°/sec)» (C. Regli, *Embraer EMB190 – Summary*,
   * 2025, pp. 2-38 y 1-33: <http://www.flite.ch/Emb/Summary_E190.pdf>). Los
   * manuales de Boeing dicen lo mismo, de dos a tres grados por segundo.
   *
   * El banco no tenía ritmo: pedía la actitud con una ganancia, y como el morro
   * no se levanta hasta que hay velocidad para levantarlo, cuando se soltaba lo
   * hacía de golpe. La traza del ala de H25a vio al JAZ 90 irse del suelo a
   * 5,3–6,9 grados por segundo en las tres tiradas, pasarse a 12–12,7 grados
   * de morro con la trayectoria todavía en uno, y quedarse a menos de un grado
   * del avisador —en una, por encima, 0,36 s a cinco metros— (ADR 0027,
   * enmiendas H25a y H25c). La actitud no era el problema: doce grados es menos
   * que los dieciocho del E-Jet. Era el ritmo.
   */
  const RITMO_DE_ROTACION = (3 * Math.PI) / 180;
  /**
   * **Y la mano que rota no deja que el morro gire más deprisa**: lo que pase
   * del ritmo se quita de lo que tira —medio mando por cada tres grados por
   * segundo de más—, y nunca más allá de soltar. Lo hace quien rota de verdad:
   * tira hasta que el morro sube a su ritmo, y afloja en cuanto se le va.
   * Empujar no lo toca.
   */
  const aSuRitmo = (palanca, s) =>
    palanca <= 0
      ? palanca
      : Math.max(0, palanca - 10 * Math.max(0, (s.pitchRate ?? 0) - RITMO_DE_ROTACION));

  /** Hasta cuándo se vuela por actitud y no por velocidad, m sobre el suelo. */
  const ASENTAR_LA_SUBIDA = 120;

  /*
   * **Subir como se sube: con la primera muesca, y limpio a su velocidad.**
   *
   * Este banco despegaba limpio —`configurar` pedía los flaps arriba en cuanto
   * se estaba en el aire, y antes ni los tocaba— y subía con la palanca a la
   * Vr más un quince por ciento, que es una velocidad de flaps de despegue,
   * mientras el gas perseguía la de circuito. Con el ala limpia eso queda a
   * 1,13–1,2 veces la pérdida, y los dos mandos se peleaban: medido con la
   * traza del ala en Los Rodeos, el JAZ 50 subía a 87 nudos —pierde limpio a
   * 70— con un cuarto de gas, a tres metros por segundo y la carga de 0,8 a
   * 1,32 g; y el «stall, stall» salió en 4 de 15 vuelos con el JAZ 50, el 60
   * y el 90, entre 127 y 247 m (#192).
   *
   * Ahora se vuela como el vuelo de línea de la escena de Ara
   * (`flight/vuelo-de-linea.ts`): la primera muesca para despegar
   * —`pedirFlaps(1/3)` cae en la primera de cada palanca, también en la de tres
   * del 1900D—, la subida inicial como estaba, y a la altura de aceleración
   * —la de `ASENTAR_LA_SUBIDA`, los cuatrocientos pies que son el mínimo de
   * cualquier procedimiento— se baja el morro, se acelera y se recogen los
   * flaps al pasar por `RECOGE_LOS_FLAPS_A`. Desde ahí, limpio y a
   * `SUBIDA_LIMPIA` con el morro.
   *
   * En el modelo sencillo no: allí el gas es la velocidad y el ala no pierde, y
   * su piloto vuela como volaba. Ver `SENCILLO`.
   */
  /** La pérdida limpia de este avión con su peso, indicada, m/s. Ver `perdidaLimpia` en `sondas.ts`. */
  const PERDIDA_LIMPIA = suyas.perdidaLimpia ?? 0;
  /**
   * **A qué se sube limpio**, indicada, m/s: 1,35 veces la pérdida limpia, y
   * nunca menos que la de subida de antes. El mínimo de cualquier manual es
   * 1,3 —es la vara de la Vref y de la velocidad de maniobra con los flaps
   * arriba—, y un poco más porque el morro del automático la lleva con un
   * nudo o dos de holgura y Los Rodeos tiene racha. Con la ficha: 94 nudos el
   * JAZ 50, 132 el JAZ 60 y 182 el JAZ 90.
   */
  const SUBIDA_LIMPIA = Math.max(VELOCIDAD_DE_SUBIDA, PERDIDA_LIMPIA * 1.35);
  /**
   * **A qué se recogen los flaps de despegue**, indicada, m/s: 1,3 veces la
   * pérdida limpia, para que el ala no vuele limpia ni un momento por debajo
   * de eso, y desde ahí se sigue acelerando a la de subida. Si la subida se
   * acaba antes —el circuito está a doscientos cincuenta metros—, se recogen
   * en el viento en cola, con lo de siempre de `configurar`.
   */
  const RECOGE_LOS_FLAPS_A = PERDIDA_LIMPIA * 1.3;
  /**
   * Si los flaps de despegue siguen fuera: se ponen en tierra antes de la
   * carrera y se quitan una vez, a la altura y la velocidad de recogerlos.
   */
  let flapsDeDespegueFuera = false;
  /**
   * **Si la avioneta lleva todavía los flaps con que despegó**, y se le
   * dejan hasta la altura y la velocidad a la que la lista se los pide
   * recoger a quien juega (`recogeLosFlaps` de la sonda, `comoSeRecogen` en
   * `flaps-de-despegue.ts`): doscientos pies y sesenta nudos en la JAZ 20, los
   * de su manual. `configurar` se los quitaba a los treinta metros, a la
   * velocidad que llevara; con el morro a doce grados la subida caía de 4,5 a
   * 1,3 m/s mientras se recogían, y el ala se quedaba a 4,4° del avisador
   * (trazas de H34c). Se recogen de una vez, que en el 172 está bien con la
   * velocidad y la altura que tocan, y el motor de los flaps ya los lleva a
   * su ritmo. Ver `configurar`.
   */
  let avionetaConLosDeDespegue = false;
  /**
   * **Si esta subida se vuela con la técnica de la línea**: morro a la
   * velocidad y el gas quieto. En el modelo completo, en los que vuela el
   * automático —ver `REACTOR_COMPLETO`—, que son los del «stall, stall».
   */
  const SUBE_CON_EL_MORRO = REACTOR_COMPLETO;
  /**
   * **La avioneta en el modelo completo**, que es la que sube a mano: los
   * demás del modelo completo los sube el automático (`SUBE_CON_EL_MORRO`) y
   * en Guyrami el ala no pierde. Es la JAZ 20 de Tukã para arriba, y a ella
   * van los tres arreglos de la enmienda H34c del ADR 0027: rotar a su ritmo,
   * nivelar sin tirón (`AMORTIGUA_EL_MORRO`) y frustrar con los flaps por
   * pasos (`flapsDeLaFrustrada`).
   */
  const AVIONETA_COMPLETA = !SENCILLO && !SUBE_CON_EL_MORRO && !!suyas.llevaFlaps;
  /**
   * **Cuánto se opone la mano al morro que se mueve**, palanca por rad/s.
   *
   * Las leyes de la subida por velocidad y de `aLaAltura` mandan la palanca
   * con lo que falta —velocidad o velocidad vertical— y nada más, así que el
   * morro llega a lo pedido con todo el giro encima y se pasa: al dejar de
   * subir, la palanca saltaba a tres décimas de empujar, el morro bajaba a
   * dieciséis grados por segundo y la vuelta era el tirón. La traza de c28 lo
   * pilló a 241 m: «stall, stall» a 65 nudos, α 13,5° y 1,65 g, con los flaps
   * arriba; H34b lo había medido de 1,09 a 1,52 g al nivelar. Quien vuela de
   * verdad mueve el morro y lo para donde quiere, y eso es esto: con 1,5,
   * cinco grados por segundo de morro son trece centésimas de palanca en
   * contra. En la mesa del modelo completo, con la racha de Los Rodeos, la
   * carga al nivelar baja de 1,27–1,29 g a 1,08–1,15 y el margen al avisador
   * sube de 2,2–3,5° a 4,7–4,9°.
   */
  const AMORTIGUA_EL_MORRO = 1.5;
  /** El gas de la subida, quieto desde la altura de aceleración. Ver `volarLaSenda`. */
  let gasDeLaSubida = null;
  /*
   * **Y al irse al aire, lo mismo: la primera muesca hasta la altura de
   * aceleración**, no los flaps arriba de golpe. La frustrada subía por
   * `configurar` con el tramo uno, que los quitaba todos en cuanto se dejaba
   * la final: el JAZ 50 se fue al aire dos veces en Los Rodeos con la pista
   * ocupada, y las dos sonó el «stall, stall» a 80 y 89 m, a 78–83 nudos con
   * los flaps ya en 0,25 y en 0 —pierde limpio a 70—. Es lo que manda
   * cualquier procedimiento de frustrada: potencia, una muesca menos, subir,
   * y los flaps a su velocidad.
   */
  /**
   * **Y en la avioneta, por pasos, como su manual.** Esto de arriba era solo
   * para los que sube el automático, y a la JAZ 20 `configurar` le pedía los
   * flaps arriba del todo en cuanto dejaba la final, mientras subía a doce
   * grados: en la tercera tirada de H34b, con la pista ocupada, bajó de 68 a
   * 57 nudos en cinco segundos con el ala quedándose limpia y sonó «stall,
   * stall» a 84 m, con 1,40 g y los flaps en 0,19. El 172 dice otra cosa:
   * «Wing Flaps — RETRACT TO 20°», subir a 60 nudos, «Wing Flaps — 10°»
   * hasta librar los obstáculos, y los últimos «after reaching a safe
   * altitude and 65 KIAS» (Cessna 172S *Information Manual*, sección 4,
   * *Balked Landing*). Aquí: la segunda muesca al irse; la primera cuando
   * ya ha llegado a la segunda, sube y va a la de maniobra de la primera
   * —60,6 nudos con su peso—; y arriba a la altura de aceleración y a la de
   * recoger los de despegue, 63,8 nudos. Es la palanca que se sostiene, o
   * `null` si no hay frustrada en curso. Ver `configurar`.
   */
  let flapsDeLaFrustrada = null;
  /**
   * **Las hélices del modelo completo frustran con la ley de su manual**
   * (H34e): gas a fondo, el morro a la actitud de subida sin tirón y a la
   * velocidad que toca, y los flaps de muesca en muesca. Ver
   * `palancaDeLaFrustrada` en `la-frustrada.mjs`.
   *
   * Eran dos leyes, según quién subía: la avioneta con la mano a su ritmo, y
   * el JAZ 40, el 50 y el 60 —que suben con el automático, `SUBE_CON_EL_MORRO`,
   * por su crucero— con la actitud pedida de golpe, el gas de una subida de
   * circuito y la primera muesca de una vez —y el biplano sin flaps, el JAZ
   * 25, también de golpe—. Todas iban a por doce grados. En Guyrami, como
   * estaba: allí el ala no pierde (enmienda H34e del ADR 0027).
   *
   * **Y los reactores, con la de su FCTM** (H56b): la misma ley con quince
   * grados (`LEY_DEL_REACTOR` en `la-frustrada.mjs`), TO/GA hasta la altura
   * de aceleración y una muesca menos al irse. Iban con la de antes de H34e
   * —doce grados de golpe, la primera muesca de una vez y el gas de una
   * subida—, y en la mesa el JAZ 90 se quedaba a 1,8° del avisador y con una
   * racha entraba en él.
   */
  const FRUSTRA_COMO_SU_MANUAL =
    !SENCILLO && (suyas.propulsion === "helice" || suyas.propulsion === "chorro");
  /**
   * **Si la frustrada es la de un reactor**: la velocidad que no se deja caer
   * es la de la aproximación, la del MCP —su final va a 1,23 veces la
   * pérdida, por debajo de la de maniobra de la muesca siguiente—, y la ley se
   * deja en la altura de aceleración aunque queden flaps: ahí el FCTM baja el
   * morro para acelerar y recogerlos según su velocidad, que es lo que hace la
   * subida del banco con `configurar`. Con quince grados hasta tenerlos
   * arriba, el 747 no llegaba nunca a la de recoger la siguiente muesca, 159
   * nudos, y se habría quedado subiendo a su Vref con los de veinte.
   */
  const FRUSTRA_COMO_REACTOR = FRUSTRA_COMO_SU_MANUAL && suyas.propulsion === "chorro";
  /** Las muescas de su palanca, en fracción del recorrido. Ver `muescasDeLaPalanca` en `flaps.ts`. */
  const MUESCAS_DE_LA_PALANCA =
    (suyas.maniobraPorMuesca?.length ?? 0) >= 2
      ? suyas.maniobraPorMuesca.map((_, i, t) => i / (t.length - 1))
      : [0, 1 / 3, 2 / 3, 1];
  const muescaDe = (f) => {
    let cual = 0;
    MUESCAS_DE_LA_PALANCA.forEach((d, i) => {
      if (Math.abs(d - f) < Math.abs(MUESCAS_DE_LA_PALANCA[cual] - f)) cual = i;
    });
    return cual;
  };
  /**
   * **La de maniobra con los flaps donde están ahora**, indicada, m/s: 1,3
   * veces la pérdida, entre las de las dos muescas que los rodean. Ver
   * `maniobraPorMuesca` en `sondas.ts`.
   */
  const deManiobraCon = (f) => {
    const t = suyas.maniobraPorMuesca;
    if (!t || t.length < 2) return RECOGE_LOS_FLAPS_A;
    const x = Math.max(0, Math.min(1, f)) * (t.length - 1);
    const i = Math.min(t.length - 2, Math.floor(x));
    return t[i] + (t[i + 1] - t[i]) * (x - i);
  };
  /**
   * **Lo que se vuela por encima de esa en la frustrada**, m/s: cinco nudos.
   * Las dos del manual quedan ahí o un poco más arriba —el 172R sube a 55
   * nudos con veinte grados, el Seneca III a 85 con lo que lleve—, y en la
   * mesa de H34e, a la de maniobra justa, una racha de tres metros por segundo
   * deja el ala a tres grados del avisador.
   */
  const MARGEN_DE_LA_FRUSTRADA = 2.5;
  const irseConFlaps = (s) => {
    if (FRUSTRA_COMO_SU_MANUAL) {
      /*
       * Una muesca menos al irse —de treinta a veinte en el 172, de cuarenta a
       * veinticinco en el Seneca, la de aproximación en el 1900D—, y las demás
       * de una en una desde `configurar`. La primera no se recoge aquí: se
       * recoge arriba, como la de despegar.
       */
      const k = muescaDe(o.palancaDeFlaps?.() ?? 1);
      flapsDeLaFrustrada = k >= 1 ? MUESCAS_DE_LA_PALANCA[Math.max(1, k - 1)] : null;
      if (flapsDeLaFrustrada !== null) o.pedirFlaps?.(flapsDeLaFrustrada);
      frustrada = {
        desde: o.reloj(),
        referencia: cabeceoDe(s),
        acumulado: palancaQueLleva ?? 0,
        ultimo: null,
      };
      return;
    }
    if (SUBE_CON_EL_MORRO && suyas.llevaFlaps) {
      o.pedirFlaps?.(1 / 3);
      flapsDeDespegueFuera = true;
    } else if (AVIONETA_COMPLETA) {
      flapsDeLaFrustrada = Math.min(2 / 3, o.palancaDeFlaps?.() ?? 2 / 3);
      o.pedirFlaps?.(flapsDeLaFrustrada);
    }
  };
  /**
   * **La actitud a la que llevaría el morro una ida al aire que empezara
   * ahora** (H223), rad: la ley de la frustrada de su manual, con la velocidad
   * que pediría con los flaps de irse —una muesca menos, como `irseConFlaps`—
   * o la de la aproximación en un reactor, como `subirDeVerdad`, dejada correr
   * hasta que la referencia llega. Sin esa ley, en Guyrami, `Infinity`: allí se
   * va como se iba. Ver `laTomaLargaSeFrena` en `al-aire-por-larga.mjs`.
   */
  const aLoQueVaLaIda = (s) => {
    if (!FRUSTRA_COMO_SU_MANUAL) return Infinity;
    const k = muescaDe(o.palancaDeFlaps?.() ?? 1);
    const flaps = k >= 1 ? MUESCAS_DE_LA_PALANCA[Math.max(1, k - 1)] : (o.controles?.().flaps ?? 0);
    return globalThis.__palancaDeLaFrustrada({
      cabeceo: cabeceoDe(s),
      ritmo: 0,
      alfa: s.alpha,
      avisador: s.stallWarningAlpha,
      indicada: (o.velocidadDeCabina?.() ?? s.airspeed * 1.94384) / 1.94384,
      minima: FRUSTRA_COMO_REACTOR ? suyas.aproximacion : deManiobraCon(flaps) + MARGEN_DE_LA_FRUSTRADA,
      referencia: cabeceoDe(s),
      acumulado: 0,
      palanca: 0,
      // Diez segundos de una vez: la referencia llega a la actitud que busca la ley.
      dt: 10,
      ley: FRUSTRA_COMO_REACTOR ? globalThis.__leyDelReactor : undefined,
    }).referencia;
  };

  /**
   * **A qué se sube por encima de la altura de aceleración**, verdadera, m/s.
   *
   * La de subida de antes —la Vr y un quince por ciento— es de flaps de
   * despegue, y la avioneta llega a esa altura limpia: este banco no le
   * deja los de despegue —ver `flapsDeDespegueFuera`, que es solo de los que
   * sube el automático— y `configurar` se los quita a los treinta metros. Así
   * que de los ciento veinte metros para arriba se pedían 62,6 nudos
   * verdaderos con el ala limpia, que en Los Rodeos son 58 o 59 indicados:
   * 1,19 veces su pérdida limpia, de 49. Y se pedían de golpe: al dejar la
   * actitud de doce grados el avión iba a 36 m/s, la palanca saltaba de cero a
   * dos décimas en un segundo, el morro se iba a 25–30° y la velocidad caía a
   * 30 m/s. Con la carga de ese tirón —1,47 y 1,57 g— el avisador sonaba entre
   * 157 y 175 m (c25 y la tirada de H29n con el tope de 45), y en la de H29n
   * otra vez a 266 m, a 70 nudos y 1,88 g, que es la altura a la que nivela la
   * subida. En las que salían en verde pasaba igual —el morro a 23° en c26 y a
   * 30° en la traza de antes de H34b—: lo que decidía el color era la racha
   * (enmienda H34b del ADR 0027).
   *
   * Con el ala limpia se sube a lo de los demás, la limpia de `SUBIDA_LIMPIA`
   * —1,35 veces la pérdida limpia, 66 nudos indicados—, que es además casi lo
   * que ya trae de la actitud de doce grados: el relevo de una ley a la otra
   * no tira de nada. Quien juega sube más deprisa aún, a la de subida que le
   * pinta la escalera (`indicadaDeSubida`, 85 nudos), y el 172 de verdad a su
   * Vy, 74. En Guyrami, como estaba.
   *
   * **Y con los flaps de la frustrada todavía fuera, también** (H34c): si a
   * la altura de aceleración aún lleva la primera muesca, la de antes —60
   * nudos indicados— queda por debajo de la de recogerla, 63,8, y se subía
   * con ella para siempre. A la limpia se llega, se recogen al pasar por esa
   * y se sigue. Con diez grados la avioneta aguanta hasta 110 nudos.
   */
  const aQueSeSube = (s) =>
    AVIONETA_COMPLETA ? Math.max(VELOCIDAD_DE_SUBIDA, enVerdadera(s, SUBIDA_LIMPIA)) : VELOCIDAD_DE_SUBIDA;

  /**
   * **Lo deprisa que mueve la palanca una mano**, por segundo: de suelta a
   * entera en un segundo.
   *
   * La ley de la actitud manda la palanca que toca, y la manda de golpe. Al
   * irse al aire, de los −0,28 con que se volaba la final a las seis décimas
   * de la actitud: en la mesa del modelo completo, desde una final a 71
   * nudos, el morro subía a 19,6° por segundo y la carga a 1,50 g. Con el
   * freno del morro solo, la carga baja a 1,31 g pero el morro sigue
   * saliendo a 19,6° por segundo en el primer fotograma, que es el salto;
   * moviendo la palanca desde donde estaba, a 8,4° por segundo y 1,28 g, y
   * sin perder más de un metro (`h34d/mesa20/` del scratchpad). Medio por
   * segundo da lo mismo, y dos ya vuelven los 12° por segundo.
   */
  const MANO_POR_SEGUNDO = 1;
  let relojDeLaMano = null;
  /** La palanca pedida, movida desde la que llevaba el avión a `MANO_POR_SEGUNDO`. */
  const conLaMano = (quiere) => {
    const ahora = o.reloj();
    const transcurrido = relojDeLaMano === null ? PASO : ahora - relojDeLaMano;
    relojDeLaMano = ahora;
    // Si no se movía desde hace rato, es una mano que empieza: un paso del bucle.
    const dt = transcurrido > 0 && transcurrido <= 0.25 ? transcurrido : PASO;
    const desde = palancaQueLleva ?? quiere;
    const cabe = MANO_POR_SEGUNDO * dt;
    return desde + Math.max(-cabe, Math.min(cabe, quiere - desde));
  };

  const subirDeVerdad = (s) => {
    /*
     * **Y en la frustrada de una hélice, la ley de su manual** (H34e) hasta
     * la altura de aceleración y los flaps arriba: ver `FRUSTRA_COMO_SU_MANUAL`.
     * Por encima, la de siempre; en los que sube el automático la palanca ya
     * es suya —`sostenerLaAltura`—, y la avioneta pasa a la de velocidad con
     * la mano a su ritmo, abajo.
     */
    if (
      frustrada &&
      (s.heightAboveGround < ASENTAR_LA_SUBIDA ||
        (flapsDeLaFrustrada !== null && !FRUSTRA_COMO_REACTOR))
    ) {
      const ahora = o.reloj();
      const transcurrido = frustrada.ultimo === null ? PASO : ahora - frustrada.ultimo;
      frustrada.ultimo = ahora;
      frustrada.minima = FRUSTRA_COMO_REACTOR
        ? suyas.aproximacion
        : deManiobraCon(o.controles?.().flaps ?? 0) + MARGEN_DE_LA_FRUSTRADA;
      // El tope de `limitarElAngulo`, dentro de la mano, y la mano desde donde
      // la dejó: el banco no recorta lo pedido a saltos (H143).
      const sonda = { elevator: Infinity };
      limitarElAngulo(sonda);
      const r = globalThis.__palancaDeLaFrustrada({
        cabeceo: cabeceoDe(s),
        ritmo: ritmoDelMorro(s),
        alfa: s.alpha,
        avisador: s.stallWarningAlpha,
        indicada: (o.velocidadDeCabina?.() ?? s.airspeed * 1.94384) / 1.94384,
        minima: frustrada.minima,
        referencia: frustrada.referencia,
        acumulado: frustrada.acumulado,
        palanca: palancaQueLleva ?? frustrada.acumulado,
        dt: transcurrido > 0 && transcurrido <= 0.25 ? transcurrido : PASO,
        ganancia: ganancia(s),
        mano: MANO_POR_SEGUNDO,
        ley: FRUSTRA_COMO_REACTOR ? globalThis.__leyDelReactor : undefined,
        topeDeLaPalanca: Number.isFinite(sonda.elevator) ? sonda.elevator : undefined,
        pedida: frustrada.pedida,
      });
      frustrada.pedida = r.palanca;
      frustrada.referencia = r.referencia;
      frustrada.acumulado = r.acumulado;
      return r.palanca;
    }
    /*
     * **Los primeros metros, por actitud.**
     *
     * La ley de abajo pide una **velocidad**, y cerca de la de subida el timón
     * que saca es 0,15. A una avioneta le sobra; a un reactor de treinta y un
     * metros no le da para asentar la subida — despegaba, llegaba a doce
     * metros, se volvía a posar, y el juego lo daba por aterrizado mientras
     * seguía a ciento treinta metros por segundo campo a través. Medido en
     * Tenerife Sur, Gran Canaria y Los Rodeos: los tres igual.
     *
     * Y así no se despega en ningún avión: **se rota a una actitud y se
     * mantiene**. La velocidad sale sola de ahí. Volar por velocidad es de
     * después, cuando ya se está arriba.
     */
    /*
     * Y por encima, en los que sube el automático —ver `SUBE_CON_EL_MORRO`—,
     * lo mismo: esta palanca es solo la que él coge al engancharse, y la ley
     * de velocidad de abajo, a la de subida de antes, pedía 0,3 de golpe con
     * el JAZ 90 a 164 nudos. El automático arrancaba de ahí y el morro se iba
     * a 16°, subiendo a 14 m/s: el salto de palanca de 0,005 a 0,23 de #192.
     */
    /*
     * **Y la avioneta, con la mano a su ritmo también aquí**, no solo al
     * rotar: al irse al aire desde la final, con el morro abajo, esta ley
     * pedía seis décimas de golpe y en la mesa del modelo completo daba 1,79
     * g a 50 m, con el ala a 1,8° del avisador. Ver `aSuRitmo`.
     */
    if (s.heightAboveGround < ASENTAR_LA_SUBIDA || SUBE_CON_EL_MORRO) {
      /*
       * **Y en la avioneta, el ala lejos del avisador también aquí** (H68),
       * como en su frustrada: a menos de `MARGEN_AL_AVISADOR` del aviso, ni un
       * grado más de morro que el que lleva, y la palanca se afloja en
       * proporción a lo que se pasa. Los doce grados se perseguían aunque la
       * velocidad se cayera: en Taguató, con la racha de Los Rodeos a 46 m, el
       * JAZ 20 se quedó a 54 nudos con 1,28 g y 13,4° de ala, y sonó «stall,
       * stall» en la subida inicial. Es lo que pide su manual: la velocidad de
       * subida, no un ángulo (ver `la-frustrada.mjs`).
       */
      const sobraDeAla = (s.stallWarningAlpha ?? Infinity) - (s.alpha ?? 0);
      const cercaDelAvisador = AVIONETA_COMPLETA && sobraDeAla < MARGEN_AL_AVISADOR;
      const falta = cercaDelAvisador
        ? Math.min(0, CABECEO_DE_SUBIDA - cabeceoDe(s))
        : CABECEO_DE_SUBIDA - cabeceoDe(s);
      const actitud =
        ganancia(s) * Math.max(-0.35, Math.min(0.6, falta * 4)) -
        (cercaDelAvisador ? ganancia(s) * (MARGEN_AL_AVISADOR - sobraDeAla) * 8 : 0);
      /*
       * **Y parando el morro, también empujando, desde donde estaba la
       * palanca** (H34d). `aSuRitmo` deja de tirar cuando el morro va
       * deprisa, pero no empuja, y su cero es la palanca suelta. Al irse al
       * aire, la final se volaba con −0,35 —con todos los flaps y a 71 nudos,
       * el morro abajo— y la ley pedía seis décimas de golpe: soltar ya era
       * tirar treinta y cinco centésimas, y con el motor a tope el morro subió
       * a diecisiete grados por segundo, 1,56 g a 73 nudos (traza de H34c). Un
       * piloto mete el gas, sujeta el morro que se le viene arriba y lo lleva a
       * la actitud de subida: el freno de `AMORTIGUA_EL_MORRO` y la mano de
       * `conLaMano`.
       */
      /*
       * Y el reactor que sale de su frustrada a la altura de aceleración, desde
       * la palanca que dejó la ley y con la mano a su ritmo (H56b): de los
       * quince grados a los doce de la subida, la ley de la actitud pedía de
       * golpe una décima de palanca más adelantada.
       */
      return AVIONETA_COMPLETA
        ? conLaMano(Math.max(-0.35, Math.min(0.6, aSuRitmo(actitud, s) - AMORTIGUA_EL_MORRO * ritmoDelMorro(s))))
        : FRUSTRA_COMO_REACTOR && frustrada
          ? conLaMano(actitud)
          : actitud;
    }
    const base = palancaPorVelocidad(s, aQueSeSube(s));
    const falta = Math.max(0, 3 - s.verticalSpeed);
    /*
     * **Y el empujón entra en cuanto hay margen de pérdida, no cuando ya se ha
     * alcanzado la velocidad de subida.**
     *
     * Pedía `airspeed > VELOCIDAD_DE_SUBIDA`, que es la de rotación más un
     * quince por ciento. O sea que el avión rotaba y **se quedaba nivelado a
     * cinco metros acelerando** hasta alcanzarla: medido en Los Rodeos con el
     * bimotor, a setecientos treinta metros de la cabecera seguía a 5,7 m sobre
     * la cota del campo. Eso es una pendiente del 0,8 %; un bimotor sube al 6 o
     * al 10 %.
     *
     * Y no es la técnica: se rota, se comprueba régimen positivo y se sube.
     * Nadie mantiene cinco metros durante setecientos, y quien lo hace se lleva
     * por delante lo que haya —fue así como apareció el choque de #169—.
     *
     * Un cinco por ciento sobre la de rotación es margen de pérdida de sobra
     * para levantar el morro, y por debajo de eso el empujón sigue sin entrar,
     * que es lo que evita rotar demasiado pronto.
     */
    // En indicada, como la Vr: con la verdadera, en un campo caliente se empujaba antes (H38d).
    const conMargen = s.airspeed > enVerdadera(s, (suyas.rotacion ?? 28) * 1.05);
    const extra = conMargen ? Math.min(0.25, falta * 0.05) : 0;
    /*
     * Y la avioneta, parando el morro: subiendo por velocidad con la racha de
     * Los Rodeos, en la mesa el morro iba de 3,6° a 20,7° y la carga de 0,53 a
     * 1,41 g; en la traza de c28, a 20° pasados los 120 m. Ver
     * `AMORTIGUA_EL_MORRO`.
     */
    const freno = AVIONETA_COMPLETA ? AMORTIGUA_EL_MORRO * ritmoDelMorro(s) : 0;
    const porVelocidad = Math.max(-0.35, Math.min(0.5, base + extra - freno));
    // Y saliendo de la frustrada, desde la palanca que dejó su ley (H34e).
    return frustrada ? conLaMano(porVelocidad) : porVelocidad;
  };

  /**
   * Lo más deprisa que este avión puede bajar sin tirarse, m/s.
   *
   * Eran cinco, y cinco es la senda de una avioneta: a treinta y tres metros
   * por segundo, tres grados son dos metros por segundo de caída, así que
   * cinco daba margen de sobra. **A noventa y ocho no.** El de fuselaje ancho
   * necesita cuatro con seis solo para seguir la senda, y con el tope en cinco
   * y un piloto que no llega del todo a lo que pide, se quedaba en tres y
   * medio: entraba sobre el umbral a doscientos metros de altura y se iba
   * derecho por encima de la pista. Se ve en la traza —«umbral 111 m, alto
   * 223»— y es la misma queja de quien juega, «no le da tiempo a descender».
   *
   * Ahora sale de la senda que este avión tiene que volar: su velocidad de
   * aproximación por el seno de cuatro grados, uno más que la senda, para que
   * quepa corregir. Con el JAZ 20 da dos y pico y manda el suelo de cinco, o
   * sea que **la avioneta vuela exactamente como antes**.
   */
  const CAIDA_MAXIMA = Math.max(
    5,
    (suyas.aproximacion ?? 33) * Math.sin((4 * Math.PI) / 180),
  );
  /** Lo más que se baja en una final estabilizada, m/s: mil pies por minuto. */
  const MIL_PIES_POR_MINUTO = (1000 * 0.3048) / 60;
  /**
   * **Lo que se baja de más para recoger la senda yendo alto en la final
   * recta**, m/s: unos doscientos pies por minuto, la corrección de un punto
   * de senda. Ver `volarLaSenda`.
   */
  const CORRECCION_EN_FINAL = 1;

  /*
   * **Y aquí no hay término integral, y se probó.**
   *
   * El mando es proporcional, así que se planta donde el error da justo la
   * palanca que hace falta y nunca llega del todo a lo que pide: con el de
   * fuselaje ancho, pidiendo seis metros por segundo de caída se quedaba en
   * cuatro. Se le puso un acumulado —despacio y con tope— para cerrar ese
   * resto, y la cuenta salió mal por los dos lados: al grande no le arregló el
   * aterrizaje —La Palma se le queda corta igual, que es lo que de verdad le
   * pasa— y a la avioneta le movió dos escenarios que estaban limpios, porque
   * seguir la senda más pegado corre la toma y alarga el rodaje de vuelta.
   * Medido en Pettirossi: de doscientos dos segundos a doscientos setenta y
   * uno. Separar el acumulado del crucero y el de la senda no cambió nada, así
   * que no era mezcla: era el acumulado.
   *
   * Un banco que cambia de veredicto en dos campos a cambio de no arreglar lo
   * que iba a arreglar no compensa. Queda escrito para no volver a probarlo.
   */
  const aLaAltura = (s, objetivo, minima = VELOCIDAD_DE_SUBIDA) => {
    /*
     * Se manda **velocidad vertical**, no palanca, y se limita.
     *
     * Es el paso que faltaba. Mandando palanca en proporción a la altura que
     * falta, un objetivo cien metros más bajo pide media palanca de morro
     * abajo, y eso no es descender: es tirarse. Medido en final, entrando a
     * 176 m con la senda en 40: de 176 a 64 metros en dos segundos y de 53 a
     * 68 m/s. Pidiendo cinco metros por segundo de bajada, el mismo error se
     * recorre en veinte segundos y el avión llega volando.
     */
    /*
     * **Y la avioneta que nivela desde una subida, a la regla del diez por
     * ciento** (H34d): ver `sigueSubiendo`. Mientras le falte, pide subir lo
     * que falta en seis segundos —donde empieza, justo lo que ya sube— y no
     * la décima de lo que falta, que a quince metros era metro y medio por
     * segundo de golpe.
     */
    const queda = objetivo - alto(s);
    const capturando =
      AVIONETA_COMPLETA && queda > 0 && nivelandoHacia !== null && Math.abs(nivelandoHacia - objetivo) < 1;
    const quiere = Math.max(
      -CAIDA_MAXIMA,
      Math.min(4, capturando ? queda / ANTES_DE_LA_ALTURA : queda * 0.1),
    );
    const error = quiere - s.verticalSpeed;
    /*
     * **Y tres décimas de palanca, ni una más.**
     *
     * Se subió a 0,35 de paso, al probar el término integral, y se quedó
     * puesto al quitarlo. Cinco centésimas: en Pettirossi movieron la toma
     * seiscientos metros —el rodaje de vuelta pasó de 202 segundos a 249, por
     * encima del listón— sin que nada dijera por qué. Lo que un piloto de
     * banco puede tirar decide dónde se posa el avión, y eso no se ajusta de
     * pasada.
     */
    /*
     * **Y en la avioneta del modelo completo, parando el morro** (H34c): ver
     * `AMORTIGUA_EL_MORRO`. Solo en ella: en los demás del modelo completo la
     * altura la lleva el automático desde que dejan de subir, y en Guyrami
     * esta palanca decide dónde se posa el avión, que es lo de arriba.
     */
    const freno = AVIONETA_COMPLETA ? AMORTIGUA_EL_MORRO * ritmoDelMorro(s) : 0;
    const mando = Math.max(-0.3, Math.min(0.3, error * 0.08 - freno));
    const conSuMando = mando * ganancia(s);
    /*
     * Y mientras nivela, nunca más morro del que sostiene su velocidad de
     * subida: quien nivela baja el morro y deja que la velocidad suba, no la
     * gasta en subir lo que le queda. Con la racha de la mesa, el margen al
     * avisador al nivelar se quedaba en 3,8°; así, en 4,3°.
     */
    const sinGastarLaVelocidad = capturando ? Math.min(conSuMando, subirDeVerdad(s)) : conSuMando;
    return s.airspeed < minima ? Math.min(0, sinGastarLaVelocidad) : sinGastarLaVelocidad;
  };
  /**
   * **A cuánto de la altura empieza a nivelar la avioneta**, en segundos de
   * lo que sube: seis. Es la regla del diez por ciento —a quinientos pies por
   * minuto, cincuenta pies antes—, que es lo que se enseña en cualquier
   * escuela y lo que hace el piloto de un 172. Ver `sigueSubiendo`.
   */
  const ANTES_DE_LA_ALTURA = 6;
  /**
   * La altura hacia la que la avioneta está nivelando desde una subida, m
   * sobre el campo, o `null`. Ver `sigueSubiendo`.
   */
  let nivelandoHacia = null;
  /**
   * **Si se sigue subiendo o ya se nivela**, hacia `altoQueToca`.
   *
   * Se empezaba a nivelar a quince metros fijos de la altura, y `aLaAltura`
   * pedía de golpe la décima de lo que faltaba: subiendo a tres metros por
   * segundo, la palanca de 0,06 a −0,12 en un paso, y a −0,30 con la racha de
   * Los Rodeos subiéndolo a cinco y pico; la carga, hasta 0,63 g. Es el
   * empujón que H34c dejó en el nivelado de la segunda tirada, a 2,4° del
   * avisador. En la avioneta del modelo completo se empieza a nivelar a seis
   * segundos de lo que sube —el diez por ciento—, con lo que sube contado
   * hasta cuatro metros por segundo, que más es la racha y no la subida, y
   * desde ahí `aLaAltura` pide justo lo que ya sube: la palanca no salta. Y
   * una vez nivelando no se vuelve a la subida salvo que se quede a más de
   * treinta metros —más de lo que se empieza a nivelar, veinticuatro como
   * mucho—: el diez por ciento de una racha cambia cada segundo, y sin eso el
   * piloto saltaría de una ley a la otra. Y treinta metros por debajo, sea
   * por lo que sea —una frustrada que vuelve a subir al mismo circuito—, ya
   * no es nivelar.
   *
   * Y con la racha, nivelando así el ala se queda a 4,3° del avisador como
   * poco, donde a quince metros fijos se quedaba a 4,7°: se sigue subiendo
   * un poco más rato y la racha lo pilla más lento. Con
   * `sinGastarLaVelocidad` de `aLaAltura`; sin eso, 3,8°.
   *
   * Medido en la mesa del modelo completo (`h34d/mesa20/` del scratchpad), a
   * 250 y 300 m: sin racha, la palanca no salta (de 0,06 a 0) y la carga va
   * de 0,93 a 0,99 g, donde iba de 0,90 a 1,00; con la racha de Los Rodeos en
   * seis fases, el salto de −0,36 a −0,22 como mucho —lo que queda es el freno
   * del morro que mueve la racha— y la carga de 0,63–1,27 a 0,70–1,25 g.
   *
   * Los demás, como estaban: a quince metros (`antes`).
   */
  const sigueSubiendo = (s, altoQueToca, antes) => {
    const queda = altoQueToca - alto(s);
    if (!AVIONETA_COMPLETA) return queda > antes;
    if (nivelandoHacia !== null && Math.abs(nivelandoHacia - altoQueToca) < 1) {
      if (queda <= 30) return false;
      nivelandoHacia = null;
      return true;
    }
    if (queda > Math.max(3, ANTES_DE_LA_ALTURA * Math.min(4, s.verticalSpeed))) {
      nivelandoHacia = null;
      return true;
    }
    nivelandoHacia = altoQueToca;
    return false;
  };

  /**
   * Un punto del eje de pista **siempre por delante**, saliendo.
   *
   * `puntoDeFinal(d)` mide desde la cabecera en uso hacia atrás, o sea hacia
   * el final; con `d` negativo se va hacia delante por la pista. Pidiendo dos
   * kilómetros más allá de la cabecera contraria, el punto queda por delante
   * de cualquier avión que esté saliendo, entre en pista por donde entre.
   *
   * Esto se escribió primero como `puntoDeFinal(-2000)`, un punto fijo, y en
   * Guaraní se entra en pista a 1.522 m de la cabecera: el punto caía a 478 m
   * por delante, el avión lo rebasaba todavía rodando a 39 m/s y el piloto
   * daba media vuelta con alerón a fondo — contra la fila de hangares. Y se
   * escribió después como «mantener el rumbo de pista», que es peor: el rumbo
   * nominal es el de **una** de las dos cabeceras, y saliendo por la otra eso
   * es media vuelta pedida a treinta metros de altura.
   */
  const porDelante = () => finalAhora(-(pista.length + 2000));

  /**
   * El rumbo con el que se sale, que **no es el rumbo nominal de la pista**.
   *
   * Una pista tiene dos cabeceras y su `heading` es el de una de ellas; por
   * cuál se sale lo decide el viento. `puntoDeFinal` ya sabe cuál está en uso
   * y devuelve, con el punto, el rumbo que va de esa cabecera a la contraria:
   * o sea, el de salida. Se pregunta una vez, en el suelo, y ya no cambia.
   *
   * Se probó a sostener el eje volando **a un punto** en vez de a un rumbo y
   * no vale: cualquier punto fijo se acaba rebasando, y en cuanto se rebasa el
   * piloto pide media vuelta. Medido: el avión salía derecho noventa segundos
   * y a los 3.600 m se tiraba de lado hasta el suelo.
   */
  let rumboDeSalida = porDelante()?.h ?? rumboPista;

  /**
   * Lo más que se apunta contra el eje al capturarlo, en radianes.
   *
   * Veinte grados. El juego manda irse al aire por encima de veinte de
   * desalineación —ver `MARGENES.torcido`—, así que capturar con más de eso es
   * capturar de una forma que el propio juego llama mal hecha.
   */
  const ANGULO_DE_CAPTURA = (20 * Math.PI) / 180;
  /**
   * A cuánto del eje se da gas para despegar, m.
   *
   * Tres metros: la rueda de morro sobre la línea central, con lo que se
   * desvía uno al enderezar. Ver «la raya se sigue hasta el eje».
   */
  const EN_EL_EJE = 3;
  /**
   * **Y en final, treinta**: lo más que se apunta contra el eje al cogerlo
   * saliendo de la base. Más es ir de cara al eje y no tener radio para
   * enderezar; es lo que llevaba a los rápidos al otro lado. Ver `mirada`.
   */
  const ANGULO_DE_CAPTURA_EN_FINAL = (30 * Math.PI) / 180;
  /**
   * **Y recogiendo, el eje se mira a ciento veinte metros** (H108), el suelo
   * de la mirada de la final sin estirarlo con la velocidad.
   *
   * Pasado el umbral, la mirada de la final es ese suelo por la velocidad
   * entre treinta y tres: 222 m al JAZ 90 y 270 al 787, tres segundos y medio
   * por delante. Eso es para no serpentear en una final de minutos; la
   * recogida de un reactor dura seis o siete, y lo que una racha lo aparta en
   * ella se corrige después de tocar. El JAZ 90 en Gran Canaria, con 025/20,
   * iba a 4,5 m del eje a quinientos pies y tocó a 10,1, tras recoger desde
   * 14,4 m y tocar a 0,2 m/s, que son seis segundos y medio en el aire. En la
   * mesa, las que se abren lo hacen así: una racha de lado y otra de alabeo
   * en la recogida —en Los Rodeos, el JAZ 90 a +4° con el alerón en su tope de
   * 0,48 segundo y medio—, la corrección que llega tarde y el ala al otro lado
   * al tocar. No es la deriva —con ese viento casi no hay que quitar, y el
   * banco no la quita con el pie en el aire: el timón lo lleva la ayuda del
   * juego—, es el tiempo. Un piloto en la recogida no deja que el avión
   * se aparte de la raya: la corrige al momento y con poco. En la mesa de la
   * recogida, con la mano de la final del banco (`laManoDelBanco`) y cien
   * finales de cada reactor en Los Rodeos, Gran Canaria y La Palma, las tomas
   * a más de nueve metros del eje bajan de 14 a 6 de 700, y las duras quedan
   * igual (`recogida-del-banco.test.mjs`).
   */
  const MIRADA_AL_RECOGER = 120;

  /** Diferencia de rumbo, de −π a π. */
  const error = (a, b) => {
    let e = a - b;
    while (e > Math.PI) e -= 2 * Math.PI;
    while (e < -Math.PI) e += 2 * Math.PI;
    return e;
  };
  /**
   * Mando de alerón para ir a un rumbo.
   *
   * **En el aire se limita a un tercio**, y no es un ajuste fino: con el mando
   * llegando entero al avión, media vuelta con alerón a fondo a ciento
   * cincuenta metros de altura es un viraje de cuchillo, y un viraje de
   * cuchillo pierde altura mucho más deprisa de lo que el motor la recupera.
   * Medido en Guaraní: de 154 a 41 metros en cinco segundos, con la velocidad
   * subiendo de 40 a 60 m/s. El avión no se rompía virando, se rompía cayendo
   * mientras viraba.
   *
   * En tierra no se limita: allí el alerón es la rueda de morro y lo que hace
   * falta es dirección, no inclinación.
   */
  const TOPE_DE_ALERON_EN_VUELO = 0.35;
  /**
   * **Y ese tercio es un ritmo de alabeo, no un recorrido** (H34f).
   *
   * Lo que el tope impide es rodar hacia el cuchillo más deprisa de lo que se
   * coge la inclinación, y eso es un ritmo: se puso con la avioneta, donde 0,35
   * son unos veinte grados por segundo. Pero el mismo recorrido rueda distinto
   * en cada avión —`clAileron/|clP| · 2V/b`, ver `alabeoAFondo` en
   * `flight/mano.ts`—, y el JAZ 120 a su Vref rueda doce grados por segundo con
   * el alerón entero: con un tercio, cuatro. En Gran Canaria, con 025/20, una
   * racha a 48 m de ruedas lo clavó en 0,35 siete segundos y se fue de +0,3 a
   * −22 m del eje (tanda 21): tocó a 15,2 m, y a 9,4 al repetir. Un piloto
   * mete todo el alerón que haga falta para sacar el avión de una racha, y la
   * norma pide que se pueda (14 CFR 25.147(f): «recovery from upsets produced
   * by gusts»).
   *
   * Así que el tope deja a cada avión, a su Vref, **al menos el ritmo que da
   * 0,35 al más lento de los de hélice** —el Twin Otter, unos ocho grados por
   * segundo—, que son con los que se puso y se afinó, y el JAZ 50 con ellos
   * sostiene el eje con el cruzado racheado de Los Rodeos (#192). Ninguno de
   * hélice cambia, por construcción: a todos les da eso o más con 0,35. El
   * JAZ 90 pasa a 0,48, el JAZ 110 a 0,64 y el JAZ 120 a 0,70; ninguno de ellos
   * rueda así ni la mitad de deprisa que la avioneta con su tercio, que es
   * donde se vio el cuchillo. En Guyrami no cuenta: ahí el alerón ya es la
   * inclinación.
   */
  const topeDeAleronEnVuelo = (() => {
    try {
      const este = avionPorId(suyas.id);
      if (!este) return TOPE_DE_ALERON_EN_VUELO;
      const aSuVref = (a) => alabeoAFondo(a, a.approachSpeed);
      const elMasLento = Math.min(
        ...LA_FLOTA.filter((a) => propulsionDe(a) === "helice").map(
          (a) => TOPE_DE_ALERON_EN_VUELO * aSuVref(a),
        ),
      );
      return Math.min(1, Math.max(TOPE_DE_ALERON_EN_VUELO, elMasLento / aSuVref(este)));
    } catch {
      return TOPE_DE_ALERON_EN_VUELO;
    }
  })();
  /**
   * Y cuánto se puede inclinar: veinticinco grados.
   *
   * Es lo que llamaría viraje normal cualquier manual, y aquí además es la
   * diferencia entre virar y caer. **El alerón manda velocidad de alabeo, no
   * inclinación**: sostenerlo es seguir girando sobre el eje, así que un
   * piloto que empuja el alerón «hasta estar en rumbo» acaba boca abajo y en
   * espiral, tirando de la palanca mientras baja. Le pasó a este: de 168 a 39
   * metros en cinco segundos con la palanca pidiendo subir.
   *
   * Con esto, el alerón lo decide la inclinación que falta y no el rumbo que
   * falta, que son dos cosas distintas y solo la primera se puede sostener.
   */
  const TOPE_DE_INCLINACION = (25 * Math.PI) / 180;
  /**
   * **Y treinta en los virajes de la base y la final**, que es el tope de un
   * circuito de línea.
   *
   * El circuito del juego se estira con la velocidad de aproximación —el
   * doble en el JAZ 90—, pero el radio de un viraje crece con su cuadrado:
   * a ochenta y siete metros por segundo y veinticinco grados son mil
   * seiscientos ochenta metros, y los dos virajes del viento en cola a la
   * final piden el doble que eso de separación, donde el circuito del JAZ 90
   * tiene dos kilómetros. Se salía de la final un kilómetro y ochocientos
   * metros por el otro lado. Con la base a la Vref más quince nudos —ver
   * `velocidadDelTramo`— y treinta grados, los dos virajes caben.
   */
  const TOPE_DE_INCLINACION_EN_LA_BASE = (30 * Math.PI) / 180;
  let topeDeInclinacion = TOPE_DE_INCLINACION;
  /**
   * **Cuánto alerón pone cada radián de inclinación que falta.**
   *
   * Uno coma seis es una mano floja: diez grados de error son 0,28 de alerón,
   * y el ala con derrape pide algo para no enderezarse, así que con treinta
   * pedidos el avión se asienta en veinticuatro o veinticinco —ver
   * `deLadoAFondo`—. En el circuito da igual, y con ella se aprendió el radio
   * de los virajes.
   */
  const GANANCIA_DE_ALABEO = 1.6;
  /**
   * **Y en la final, cuatro: la mano firme** (#192).
   *
   * Con el cruzado racheado de Los Rodeos el JAZ 50 y el JAZ 90 serpenteaban
   * ±10 m por la final, con un periodo de quince a veinte segundos, y tocaban
   * donde les pillara: el JAZ 90, a 10,3 m del eje. La traza del ala, con lo
   * lateral, dice de quién era. Una racha de lado ladea el avión —el efecto
   * diedro: el ala que recibe el aire sube— y con 1,6 el alerón que la
   * contesta es tan poco que el avión **sigue alabeando hacia el lado
   * contrario al pedido**. En Los Rodeos, con el JAZ 90 a 120 m del umbral y
   * en el eje: una racha de 2,6 m/s lo llevó de 1,8° a 3,6° a la derecha con
   * el banco pidiendo de −0,5° a −1,6° y el alerón en −0,06 a −0,15; y ya en
   * la recogida, sin racha, la inclinación iba tres o cuatro grados detrás de
   * la pedida durante tres segundos. Tocó a 7,7 m del eje. En un banco de
   * mesa con el modelo del juego y sus ráfagas, lo mismo y peor: el JAZ 90
   * pasaba de 1,4° a 3,9° a la derecha pidiendo de −0,3° a −2,8°, y se iba
   * ocho metros de lado en los últimos 300 m. Lo demás era el lazo de fuera
   * corrigiendo eso despacio. Ni el pie del juego —la ayuda del peldaño, 0,6
   * por el derrape— ni el avión: sin rachas, en el eje al centímetro, y sin
   * pie, lo mismo.
   *
   * Un piloto en final con racha lleva las manos activas y sostiene las alas
   * contra cada racha en un segundo; es lo que hace también el automático
   * del juego, con 2,2 y el mando entero. Con cuatro, en el mismo banco de
   * mesa y doce semillas de racha por avión: el JAZ 90 cruza el umbral a 1,9
   * m del eje de media y 5,3 como mucho —antes, 4,5 y 10,9, uno de cada doce
   * por encima de nueve— y el JAZ 50 a 0,6 y 2,0 —antes, 2,1 y 4,7—. Con
   * ocho cambios de signo del alerón en la final del reactor, no un temblor,
   * y aguanta igual mirando cada décima de segundo, que es lo que mira este
   * piloto. Ni la mirada, que es lo que se tocó en #147 y salió peor, ni el
   * tope del alerón, que es lo que impide el viraje de cuchillo.
   *
   * En Los Rodeos, una tirada del JAZ 90 con cuatro: en el último kilómetro
   * el error de alabeo baja de 2,4° a 0,9° de media cuadrática y de 5,3° a
   * 3,3° como mucho. El toque no mejoró en esa tirada —9,0 m, flotando hasta
   * 990 m tras una racha de cara—, y la traza dice lo que queda: el JAZ 90
   * rueda poco a su Vref —`clAileron` 0,022, unos 12 °/s a fondo con la
   * amortiguación de Taguató—, y 0,24 de alerón tardó dos segundos en
   * ganarle a una racha en la recogida. Una tirada no es una cifra: con el
   * aire de Los Rodeos, cada vuelo es distinto.
   */
  const GANANCIA_DE_ALABEO_EN_FINAL = 4;
  /**
   * **Y la mano firme es un tiempo, no un número** (H34g).
   *
   * Cuatro es alerón por radián que falta, y con eso la mano no dice lo que
   * se quería de ella —«sostiene las alas contra cada racha en un segundo»—,
   * porque lo que tarda el ala en llegar depende de lo que rueda cada avión
   * por unidad de alerón. Lo que falta de inclinación se cierra a
   * `ganancia · ritmo por unidad`, por segundo. Con cuatro, el JAZ 90 en
   * Taguató, con el que se afinó (#192), rueda 12,3 °/s por unidad y trae el
   * ala en 1,2 s; el 747 rueda 8,7 y tarda 1,7, y en Tukã, con la
   * amortiguación de más del peldaño, 5,7 y tarda 2,5. Con una mano el doble
   * de lenta, la ley de fuera —que a la velocidad del 747 ya va poco
   * amortiguada, con la mirada de trescientos metros— se pasa: en la traza de
   * H34f, con el 747 en Tukã, el ala se quedó dos y tres grados por detrás de
   * lo pedido catorce segundos con el alerón en 0,05–0,22, se fue a −16 m, y
   * al corregir la inclinación iba tres segundos detrás de la pedida y cruzó
   * el eje hasta +13 m. El tope (0,70) no se tocó.
   *
   * Así que cada avión lleva la ganancia que le da **el mismo tiempo que al
   * JAZ 90 en Taguató con cuatro**, contando lo que rueda con la amortiguación
   * de su peldaño —la de `extraDamping` en `flight/fdm.ts`, que suma
   * 0,5·extraDamping al `clP` mientras no lleve el alabeo la mano del juego, y
   * el banco no la lleva—, y nunca menos de cuatro. Ninguno de hélice cambia
   * en Taguató, por construcción; en Tukã, con la amortiguación entera, el
   * Twin Otter queda igual al JAZ 90 de referencia y los demás de hélice por
   * encima. El JAZ 90 pasa a 6,2 en Tukã, el 747 a 5,7 en Taguató y a 8,7 en
   * Tukã. Más ganancia no es un temblor: en la mesa lateral, con el modelo
   * del juego y sus rachas, el ala del 747 sigue a la pedida con poco más de
   * la mitad de error, y el alerón cambia de signo cuatro veces en el último
   * kilómetro y medio en vez de dos y media, menos que el JAZ 90 con el que se
   * afinó (cinco y media). Y no es que la ayuda de Tukã se pelee
   * con el banco: con el mismo viento, Tukã y Taguató dejan al 747 igual de
   * lejos del eje con cuatro, porque la amortiguación de más frena igual lo
   * que gira el avión por la racha; el nivelador de alas no entra, que con la
   * senda el banco declara el automático. Ver ADR 0027, H34g.
   */
  const gananciaEnLaFinal = (() => {
    try {
      const conSuAmortiguacion = (a, verdadera, extra) => {
        const clp = Math.abs(a.aero.clP);
        return (alabeoAFondo(a, verdadera) * clp) / (clp + 0.5 * extra);
      };
      const este = avionPorId(suyas.id);
      const delPeldano =
        LOS_PELDANOS.find((t) => t.id === peldano)?.assists.extraDamping ?? 0;
      const elDeReferencia = avionPorId("jaz-90");
      const conElQueSeAfino = conSuAmortiguacion(
        elDeReferencia,
        elDeReferencia.approachSpeed,
        TAGUATO.assists.extraDamping,
      );
      return (verdadera) =>
        Math.max(
          GANANCIA_DE_ALABEO_EN_FINAL,
          (GANANCIA_DE_ALABEO_EN_FINAL * conElQueSeAfino) /
            conSuAmortiguacion(este, verdadera, delPeldano),
        );
    } catch {
      return () => GANANCIA_DE_ALABEO_EN_FINAL;
    }
  })();
  /** Si el alerón lo lleva la mano de la final: ver `gananciaEnLaFinal`. */
  let manoDeLaFinal = false;
  /**
   * La última inclinación que pidió `alRumbo` en el aire, rad. Solo para la
   * traza del ala: sin ella no se distingue un serpenteo que pide el banco de
   * uno que el avión hace por su cuenta.
   */
  let alabeoPedido = null;
  const alRumbo = (s, rumbo) => {
    const e = error(rumbo, s.heading);
    /*
     * En tierra el alerón es la rueda de morro. Con ganancia 2 y el mando
     * entero, la corrección se pasa y la siguiente se pasa al otro lado: el
     * avión se iba del asfalto rodando. Con 1,2 llega y se queda.
     */
    if (s.onGround) return Math.max(-1, Math.min(1, e * 1.2));
    return aInclinacion(
      Math.max(-topeDeInclinacion, Math.min(topeDeInclinacion, e * 1.5)),
    );
  };
  /**
   * **Mando de alerón para sostener una inclinación**, rad, en el aire: la
   * mitad de `alRumbo` que no mira el rumbo. La usa también el viraje a final,
   * que pide la inclinación que deja su arco en el eje (ver `elArcoHastaElEje`).
   */
  const aInclinacion = (quiere) => {
    alabeoPedido = quiere;
    /*
     * **En Guyrami el alerón ya es la inclinación**: el modelo sencillo pide
     * con él un ángulo, `alerón · VISUAL_BANK`, y vira lo que ese ángulo da
     * —ver el viraje en vuelo de `flight/arcade.ts`—. La ley de abajo, hecha
     * para un alerón que manda velocidad de alabeo, ahí se quedaba en la
     * mitad: con veinticinco grados pedidos el avión se asentaba en catorce.
     * El JAZ 90 en Tenerife Norte, a noventa y cinco metros por segundo, abría
     * así el viraje del viento en cola cuatro kilómetros y medio por fuera del
     * circuito y se metía en la ladera a 320 m sobre la pista (44 de 59
     * vuelos); y el JAZ 20 salía de la base todavía virando y llegaba a los
     * quinientos pies cruzado diecisiete grados.
     */
    if (SENCILLO) return Math.max(-1, Math.min(1, quiere / INCLINACION_A_FONDO_SENCILLO));
    const alabeo = o.actitud?.().alabeo ?? 0;
    const ganancia = manoDeLaFinal
      ? gananciaEnLaFinal(o.estado().airspeed)
      : GANANCIA_DE_ALABEO;
    return Math.max(
      -topeDeAleronEnVuelo,
      Math.min(topeDeAleronEnVuelo, (quiere - alabeo) * ganancia),
    );
  };
  /** La inclinación del alerón a fondo en el modelo sencillo, rad: `VISUAL_BANK`. */
  const INCLINACION_A_FONDO_SENCILLO = 0.75;
  /** Y para ir a un punto. */
  const alPunto = (s, x, z) =>
    alRumbo(s, Math.atan2(x - s.position.x, -(z - s.position.z)));

  /**
   * Hacia ese punto **por el suelo**, corrigiendo la deriva del viento.
   *
   * `alPunto` apunta el **morro** al sitio, y con viento cruzado el morro y la
   * trayectoria no son lo mismo: el avión mira al eje y el aire lo va llevando
   * de lado. Medido en Tenerife Norte con el viento del parte: tocaba a trece
   * metros y medio del eje, con la pista entera por delante y sin enterarse.
   *
   * Un piloto de verdad no apunta el morro: apunta **la trayectoria**, y para
   * eso pone el morro un poco al viento. Se llama cruzarse, y es lo que hace
   * cualquiera cruzando un río a nado.
   *
   * La cuenta no necesita saber cuánto viento hace: el propio avión lo dice
   * comparando hacia dónde mira con hacia dónde va. Por debajo de cinco metros
   * por segundo esa comparación es ruido, así que ahí manda el morro.
   */
  const alPuntoPorElSuelo = (s, x, z) => {
    const deseado = Math.atan2(x - s.position.x, -(z - s.position.z));
    const porElSuelo = Math.hypot(s.velocity.x, s.velocity.z);
    if (porElSuelo < 5) return alPunto(s, x, z);
    const trayectoria = Math.atan2(s.velocity.x, -s.velocity.z);
    // Lo que el viento se lleva: la diferencia entre a dónde mira y a dónde va.
    const deriva = error(trayectoria, s.heading);
    return alRumbo(s, deseado - deriva);
  };

  /** Cuánto se está del eje de la pista, en metros. Para la traza. */
  const desvio = (s) => {
    const r = pistaAhora();
    const hp = (r.heading * Math.PI) / 180;
    return (
      (s.position.x - r.x) * Math.cos(hp) + (s.position.z - r.z) * Math.sin(hp)
    );
  };

  /**
   * Cuánto falta para el umbral por el que se entra, a lo largo del eje.
   *
   * El compañero de `desvio`: uno dice cuánto te has ido de lado y éste cuánto
   * te queda por delante. Negativo cuando ya se ha pasado la cabecera, o sea
   * cuánta pista se lleva gastada.
   *
   * Estaba escrito a mano dentro de la etapa de final y en ningún otro sitio,
   * y por eso el parte del banco no sabía decir **dónde** iba el avión en la
   * aproximación: la única columna de sitio era el desvío lateral. Un vuelo
   * que se queda corto y otro que se pasa de largo salían idénticos.
   */
  /*
   * **Y el umbral es el de aterrizar**, que con el umbral desplazado está
   * pista adentro: en la 01 de Fuerteventura, mil metros. Contado desde la
   * punta, este piloto volaba la senda a la punta y tocaba a ciento cincuenta
   * metros de ella, en la zona de las flechas, y el parte decía «152 m pasado
   * el umbral» como si fuera un aterrizaje de libro. Ver `umbral-desplazado.ts`.
   */
  const alUmbral = (s) => {
    const r = pistaAhora();
    const hp = (r.heading * Math.PI) / 180;
    const along =
      (s.position.x - r.x) * Math.sin(hp) +
      (s.position.z - r.z) * -Math.cos(hp);
    return -r.length / 2 + (r.desplazado ?? 0) - along;
  };

  /**
   * **El punto del plan a `desde` metros del umbral, contados por la ruta**,
   * si ahí la ruta todavía no va por el eje: con su rumbo y los puntos que
   * quedan antes de la final recta. `null` si a esa distancia ya es recta, que
   * es lo de casi todas las aproximaciones.
   *
   * El eje es el del último tramo del plan, el que acaba en el umbral: ciento
   * cincuenta metros de él a cada lado es estar en él.
   */
  function porLaRutaDeLlegada(plan, u, desde) {
    const fijos = plan?.fijos ?? [];
    const n = fijos.length;
    if (n < 3) return null;
    const ultimo = fijos[n - 1];
    const antes = fijos[n - 2];
    const ex = ultimo.x - antes.x;
    const ez = ultimo.z - antes.z;
    const el = Math.hypot(ex, ez) || 1;
    let falta = desde;
    for (let i = n - 1; i > 0; i--) {
      const a = fijos[i - 1];
      const b = fijos[i];
      const l = Math.hypot(b.x - a.x, b.z - a.z);
      if (l < falta) {
        falta -= l;
        continue;
      }
      const t = 1 - falta / (l || 1);
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      const deLado = Math.abs(((x - u.x) * ez - (z - u.z) * ex) / el);
      if (deLado < 150) return null;
      return {
        x,
        z,
        h: (Math.atan2(b.x - a.x, -(b.z - a.z)) + 2 * Math.PI) % (2 * Math.PI),
        fijos: fijos.slice(i, n - 1).map((f) => ({ x: f.x, z: f.z, nombre: f.nombre })),
      };
    }
    return null;
  }

  /**
   * Seguir la raya: se mira un punto de la ruta quince metros por delante y se
   * gira hacia él. Es lo que hace quien sigue una raya pintada en el suelo.
   */
  /**
   * Cuánto se mira por delante al seguir la raya, m.
   *
   * **Según lo que se corra**, no quince metros fijos. Quince es lo que mira
   * quien va al paso; a doce metros por segundo eso es medio segundo de
   * anticipación, y con el mando llegando entero al avión —que es lo que
   * cambió al pasar por `pilotar`— el piloto zigzagueaba y se salía del
   * asfalto en el rodaje de vuelta. Antes no se notaba porque el teclado le
   * borraba el mando: iba mal dirigido pero flojo.
   *
   * Mirar más lejos cuanto más deprisa se va es lo que hace cualquiera
   * conduciendo, y es lo que convierte un zigzag en una curva.
   */
  /**
   * A qué distancia mira el piloto por delante para seguir la raya, m.
   *
   * **Y mira más lejos cuanto más fuera de la raya está.**
   *
   * Esto es persecución pura —apuntar a un punto de la ruta y girar hacia
   * él—, y la persecución pura tiene un fallo conocido: si el punto al que
   * mirás está más cerca de lo que el bicho puede girar, no llegás nunca.
   * Girás, te pasás, girás al revés, te pasás otra vez, y lo que sale es **un
   * círculo eterno**.
   *
   * Es exactamente lo que hacía, y se vio en el parte en cuanto dijo dónde
   * estaba: en Yvytu Rape, saliendo de la pista, «−742 m … −726 m … −742 m»
   * con el desvío oscilando ±15 m, durante los quinientos segundos que
   * faltaban hasta rendirse. Un círculo de quince metros de radio. Una de
   * cada ocho carreras, según por dónde hubiera salido de la pista.
   *
   * **Y subir el suelo a secas sale peor.** Con veinte metros fijos, Yvytu
   * Rape se arregla —ocho carreras seguidas volviendo al puesto en 57-64 s—
   * pero mirar lejos es cortar las curvas, y el rodaje de ida está lleno de
   * ellas: Pettirossi se metió en un edificio a los 24 s y Mariscal
   * Estigarribia atropelló al coche a los 9. Cambiar un fallo de uno de cada
   * ocho por dos seguros no es arreglarlo.
   *
   * Lo que hace falta es lo otro: **la mirada larga solo cuando hace falta**,
   * que es cuando se está lejos de la raya. Pegado a ella, doce metros y las
   * curvas salen cerradas; a quince metros fuera, veintidós, que ya es más de
   * lo que el avión gira y el círculo no se cierra.
   */
  const miraDe = (s, fuera = 0) => Math.max(12, s.airspeed * 1.6, fuera * 1.5);
  /*
   * **Y se sigue la raya por donde se va, no por el trozo más cercano.**
   *
   * Esto buscaba el punto más cercano de **toda** la ruta, y el back-taxi se
   * pisa a sí mismo: se va por una raya apartada ocho metros del eje y se
   * vuelve por el eje. En cuanto el avión se arrimaba al eje a la ida, el
   * punto más cercano era de la vuelta, el de delante quedaba a la espalda y
   * el piloto daba media vuelta a trece metros por segundo en mitad de la
   * pista: medido en Lanzarote con el JAZ 90, fuera del asfalto a 468 m de la
   * cabecera. Quien sigue una raya pintada la sigue en orden; no salta a la
   * que va al lado en sentido contrario.
   *
   * Así que se busca cerca de donde se iba —un poco hacia atrás y treinta
   * metros de raya hacia delante— y solo si de ahí no queda nada a mano, en
   * toda la ruta.
   *
   * **Y por los metros de raya, no por sus puntos.** Se buscaba el punto
   * pintado más cercano y se apuntaba al primero que quedara más lejos que la
   * mirada, y la raya se trocea cada veinticinco metros: en la ida por la pista
   * hasta la media vuelta, el punto más cercano podía ser uno de la vuelta, a
   * siete metros de través, antes que uno de la ida a doce por delante. Y con
   * una ruta nueva se buscaba en toda ella. En Pilar, recién trazada la vuelta
   * por la pista, el piloto tomó la raya de vuelta por la suya y apuntó pista
   * atrás: media vuelta a diez metros por segundo y al pasto, a veintiocho
   * metros del eje, con la media vuelta dibujada cuarenta metros más allá.
   *
   * Es lo que hace el piloto perfecto de `vuelta-por-la-pista.test.ts`, que la
   * da entera sobre el asfalto: llevar la cuenta de por dónde va **a lo largo
   * de la raya**. Aquí, proyectando sobre cada tramo y no sobre sus puntos, una
   * ruta nueva se empieza por su principio —sale de donde está el avión—, y
   * se mira un punto de la raya los metros de la mirada **por delante en la
   * raya**, no a esa distancia en línea recta: la vuelta queda a siete metros
   * del avión y a veinte de raya.
   */
  let firmaDelTimon = "";
  let avanceDelTimon = 0;
  let largosDelTimon = [0];
  const timon = (s, ruta) => {
    if (ruta.length < 2) return 0;
    const ultimo = ruta[ruta.length - 1];
    const firma = `${ruta.length}:${ruta[0][0].toFixed(1)},${ruta[0][1].toFixed(1)}:${ultimo[0].toFixed(1)},${ultimo[1].toFixed(1)}`;
    if (firma !== firmaDelTimon) {
      firmaDelTimon = firma;
      largosDelTimon = [0];
      for (let i = 1; i < ruta.length; i++)
        largosDelTimon.push(
          largosDelTimon[i - 1] +
            Math.hypot(ruta[i][0] - ruta[i - 1][0], ruta[i][1] - ruta[i - 1][1]),
        );
      avanceDelTimon = 0;
    }
    const total = largosDelTimon[largosDelTimon.length - 1];
    /** El punto de la raya a tantos metros de su principio. */
    const aLos = (avance) => {
      for (let i = 0; i < ruta.length - 1; i++) {
        if (largosDelTimon[i + 1] < avance) continue;
        const l = largosDelTimon[i + 1] - largosDelTimon[i];
        const t = l > 0 ? Math.max(0, (avance - largosDelTimon[i]) / l) : 0;
        return [
          ruta[i][0] + (ruta[i + 1][0] - ruta[i][0]) * t,
          ruta[i][1] + (ruta[i + 1][1] - ruta[i][1]) * t,
        ];
      }
      return ultimo;
    };
    /** Lo más cerca que queda la raya entre dos avances, y en cuál. */
    const buscar = (desde, hasta) => {
      let mejor = Infinity;
      let avance = Math.max(0, desde);
      for (let i = 0; i < ruta.length - 1; i++) {
        const a0 = largosDelTimon[i];
        const a1 = largosDelTimon[i + 1];
        if (a1 < desde || a0 > hasta) continue;
        const l = a1 - a0;
        const [ax, az] = ruta[i];
        const [bx, bz] = ruta[i + 1];
        const u =
          l > 0
            ? ((s.position.x - ax) * (bx - ax) + (s.position.z - az) * (bz - az)) /
              (l * l)
            : 0;
        const aqui = Math.max(desde, Math.min(hasta, a0 + Math.max(0, Math.min(1, u)) * l));
        const t = l > 0 ? (aqui - a0) / l : 0;
        const d = Math.hypot(
          ax + (bx - ax) * t - s.position.x,
          az + (bz - az) * t - s.position.z,
        );
        if (d < mejor) {
          mejor = d;
          avance = aqui;
        }
      }
      return { mejor, avance };
    };
    let hallado = buscar(avanceDelTimon - 5, avanceDelTimon + 30);
    if (hallado.mejor > 25) hallado = buscar(0, total);
    avanceDelTimon = hallado.avance;
    const mira = aLos(Math.min(total, avanceDelTimon + miraDe(s, hallado.mejor)));
    return alPunto(s, mira[0], mira[1]);
  };

  /** Lo que queda de ruta hasta su final, en metros. */
  const alFinalDeLaRuta = (s, ruta) => {
    if (!ruta.length) return Infinity;
    const f = ruta[ruta.length - 1];
    return Math.hypot(f[0] - s.position.x, f[1] - s.position.z);
  };

  let umbral = finalAhora(0);
  let cotaDePista = umbral ? o.suelo(umbral.x, umbral.z) : 0;
  /**
   * Altura sobre la pista, que es la que importa para volar un circuito.
   *
   * **Y sobre el trozo de pista que toca, no sobre su centro.** Una pista con
   * pendiente no está a una sola cota: la de La Palma baja once metros y medio
   * de punta a punta, así que volando la senda contra la cota del centro se
   * llega seis metros bajo en la cabecera alta — y seis metros de menos en una
   * senda de tres grados son **ciento veinte metros de terreno antes del
   * umbral**. Medido allí: el avión tocaba a 122 m del asfalto y el juego lo
   * cantaba, con razón, como aterrizaje fuera de pista.
   */
  const alto = (s) =>
    s.position.y -
    ((o.cotaDePistaDeAhora ?? o.cotaDePista)?.(s.position.x, s.position.z) ??
      cotaDePista);

  /*
   * **Y en el circuito, un reactor lleva la altura con el automático**, por
   * lo mismo que la senda de la final: ver `volarLaSenda`.
   *
   * La ley de altura del banco también oscilaba en el circuito. Medido con
   * la traza del ala en Los Rodeos, con el JAZ 90 a ciento ochenta y cinco
   * nudos: la palanca de −0,27 a +0,20 cada once segundos, la altura de 224
   * a 620 m y la carga de −0,4 a 1,5 g, y en cada cresta el ala en el
   * avisador: cinco «stall, stall» limpios en el circuito.
   *
   * **Y subiendo también.** Se dejó primero la ley de subida, y dio un
   * «stall, stall» a 182 nudos y 1,39 g: esa ley pide la velocidad de subida
   * de la ficha —la de rotar más un quince por ciento— tirando de la palanca,
   * y el reactor ya iba más rápido, así que tiraba. El automático sube a su
   * ritmo, con sus topes de carga, y el gas de subida sigue llevando la
   * velocidad. Los primeros ciento veinte metros siguen por actitud, como en
   * `subirDeVerdad`: eso es asentar la subida, no circuito.
   */
  const sostenerLaAltura = (s, subiendo, altoQueToca, ritmo = 0, aMano = false) => {
    if (!REACTOR_COMPLETO && !aMano) return;
    if (subiendo && s.heightAboveGround < ASENTAR_LA_SUBIDA) return;
    senda = {
      altitud: s.position.y + (altoQueToca - alto(s)),
      // Bajando por la senda que queda, al ritmo de la senda. Ver `porLaSenda`.
      ritmo,
      desde: o.reloj(),
      /*
       * **Y subiendo, la velocidad con el morro y el gas quieto**, que es como
       * sube un avión de línea: el automático en `FLCH SPD` lleva
       * `SUBIDA_LIMPIA` con el cabeceo, y el gas no se toca. Era el automático
       * llevando un ritmo hacia la altura y el gas de este banco persiguiendo
       * la de circuito: dos mandos y ninguno a cargo de la velocidad de
       * verdad. Ver `volarLaSenda`.
       */
      velocidad: subiendo && SUBE_CON_EL_MORRO ? SUBIDA_LIMPIA : null,
    };
  };

  // Doscientos metros y la entrada en final a dos kilómetros y medio: es un
  // circuito de verdad y es lo más corto que se puede volar sin que parezca
  // otra cosa. El banco tarda lo que tarda un vuelo, y hay que poder correrlo.
  const CRUCERO = 200;
  const SENDA = Math.tan((3 * Math.PI) / 180);
  /*
   * Las del crucero de `OGA_CRUCERO`, m sobre el campo: por encima de los
   * cuatrocientos en los que la comandante apaga el cartel, y abajo por debajo
   * de los mil de la aproximación y por encima de la final.
   */
  const ALTO_DE_CRUCERO = 750;
  const ALTO_DE_BAJADA = 320;
  /** Cuándo se llegó arriba en ese crucero, s de juego. */
  let cruceroDesde = null;
  /** Si el automático no quiso engancharse en la ruta: se vuela a mano. */
  let rutaSinAutomatico = false;
  /**
   * Si el gas lo llevan los gases del juego: el automático puesto en un avión
   * que los lleva. Ver la etapa `ruta` (H211).
   */
  const losGasesLlevanElGas = (j) => o.pilotoAutomatico?.() === true && j.gasesPuestos === true;
  /**
   * Y si en este paso de la ruta lo llevan: entonces `pilotar` deja en el
   * avión el gas del juego, que es el que ha puesto el servo de los gases, y
   * no el último que escribió el banco. Ver la etapa `ruta` (H211).
   */
  let gasDeLosGasesEnLaRuta = false;

  /*
   * **Las fases en las que el juego promete una raya que seguir.**
   *
   * Esto era «todas menos aterrizado», y contaba como fallo dos huecos que son
   * a propósito: la carrera de despegue —donde la raya se borra porque lo que
   * se sigue es la pista, y hay una comprobación aparte que exige justo eso— y
   * el final del vuelo en el puesto, donde ya no queda sitio a donde ir.
   *
   * Medido en Yvytu Rape: 9,4 s de «raya que falta», el primero a los 40 s en
   * «despegando» a 9 m/s y el último a los 238 en «apagado» con el avión
   * parado. Ni uno solo de esos segundos era rodando.
   */
  const CON_RAYA = new Set([
    "estacionado",
    "arrancando",
    "rodando",
    "esperando",
    "autorizado",
    "alineando",
    "abandonando",
    "a-plataforma",
  ]);

  const linea = [];
  /** Un renglón por cambio de fase: por dónde se torció el vuelo. */
  const hitos = [];
  /** La carrera de despegue, con el mando delante. Ver más abajo. */
  const carrera = [];
  let faseAnterior = "";
  let etapa = "arrancar";
  /** Lo que lleva esperando en el puesto a que suene el crosscheck, s. */
  let esperandoParaArrancar = 0;
  /** Si ya se pidió el empuje al tractor del puesto. Ver la etapa «arrancar». */
  let empujePedido = false;
  /** Si la marcha atrás dejó el avión en su punto de espera y de ahí no se rodó. Ver «el rodaje de ida no aburre». */
  let idaSinRodar = false;
  /**
   * **La llegada a la GA 2 de Los Rodeos** (H159): si el plan la dio, el tractor que se engancha al apagar en la W, sus
   * fases, si el motor se puso en marcha empujando, si el vuelo se dio por terminado antes de dejarlo en el puesto, y a
   * cuánto del puesto lo dejó. Ver la etapa «apagar».
   */
  const llegadaConTractor = {
    plan: null,
    enganchado: null,
    pedido: false,
    fases: [],
    motorEmpujando: false,
    terminadoAntes: false,
    terminado: false,
    alAcabar: null,
    fuera: null,
    largo: null,
    peorAdelante: null,
    siguiente: null,
    /*
     * Y el tractor que viene rodando (H163): a cuánto del avión está al apagar, cuándo se engancha, y si con la llave
     * tocada mientras viene se arrancó el motor o se pidió el empuje.
     */
    tractorAlEmpezar: null,
    llegaEnganchado: null,
    tocadoViniendo: false,
    motorViniendo: false,
    empujaViniendo: false,
  };
  /** En qué campo se puso el avión al cruzar, si se cruzó. Ver `destino`. */
  let enElDestino = null;
  /**
   * **Cada orden de irse al aire, con lo que pasaba al darla**: por qué, a
   * qué altura sobre la pista, el desvío de la senda en puntos —el del rombo—,
   * en qué estaba tu permiso y en qué fase la veía la torre. Ver
   * `OGA_BAMBOLEO`.
   */
  const ordenesDeIrse = [];
  let habiaOrden = false;
  /** Quién entró en la pista, cuándo y dónde estábamos. Ver «quién entra en la pista». */
  const entradasEnLaPista = [];
  const enLaPistaAntes = new Set();
  /** Cuántas frases llevaba la boca al cruzar y al tocar: la final, en voces. */
  let vocesAlCruzar = null;
  let vocesAlTocar = null;
  let cantadosAlCruzar = null;
  let cantadosAlTocar = null;
  /** Lo que se aparta de la senda ahora, m, y a qué ritmo, m/s. */
  const bamboleoAhora = { metros: 0, ritmo: 0 };
  /**
   * **Y lo que le hace a la final de la torre**: cuántas veces se sale de
   * ella en el aire, en el destino, cuánto se llega a subir sobre lo más bajo
   * de esa final, y cuántos permisos se dan en ella. Ver
   * `flight/final-de-la-torre.ts`.
   */
  const laFinalDeAlli = {
    salidas: [],
    masBajo: Infinity,
    subidaMaxima: 0,
    estaba: false,
    permisosAlCruzar: null,
    permisosAlTocar: null,
  };
  let mudo = 0;
  let mudoMaximo = 0;
  let mudoDonde = "";
  /*
   * **Y qué había antes del silencio**: los cambios de tarjeta en tierra, con
   * la fase y la del tractor, y los últimos antes del silencio más largo. La
   * ronda de la tanda 34 dio 25 s sin tarjeta al acabar el empuje del 787 en La
   * Palma y el log no decía qué la había quitado.
   */
  const cambiosEnTierra = [];
  let tarjetaAntes = null;
  let mudoAntes = "";
  let vueltaMetros = 0;
  /*
   * **Dónde se quedó el avión al frenar, y dónde acabó.**
   *
   * El rodaje de vuelta empieza donde cae el avión después de la toma, y eso
   * depende de dónde tocó y de cuánto rodó frenando: variación física legítima
   * de cientos de metros. Cronometrarlo mide esa variación tanto como mide la
   * ruta —medido, la misma vuelta da entre 189 y 237 segundos—, así que el
   * listón acababa dentro de su propio ruido y la comprobación salía a cara o
   * cruz. Ver #166.
   *
   * Lo que no hereda esa varianza es **cuánto rodea**: los metros rodados
   * partidos por los que hay en línea recta desde donde se paró hasta el
   * puesto. Eso sí dice si la ruta se va por donde no debe, que es lo que la
   * comprobación quería vigilar.
   */
  let largoDeLaRuta = 0;
  /** Y lo mismo a la ida: lo rodado y lo trazado. Ver «el rodaje de ida». */
  let idaMetros = 0;
  let largoDeLaIda = 0;
  /** Lo que queda de ida, m: lo que queda de ruta. Ver `ANTES_DE_LA_RAYA`. */
  let quedaDeIda = Infinity;
  /** Y lo que tarda esa ida rodada como pide el juego, s. Ver «el rodaje de ida». */
  let idaComoPideElJuego = 0;
  let antesIda = null;
  /**
   * Las puertas distintas que se asignaron durante una misma llegada.
   *
   * Tiene que haber **una**. A un avión que llega se le da una puerta y nadie
   * se la cambia mientras rueda; aquí se la cambiaban en cada fotograma, y el
   * avión iba detrás de la raya verde de un lado a otro del aeropuerto.
   */
  const puertas = [];
  const verBackTaxi = new Set();
  /*
   * **Y el señalero, que no lo miraba nadie.**
   *
   * Veinticuatro comprobaciones por escenario y ni una del señor de los
   * bastones — que es, además, «lo único que hace un aeropuerto cuando el
   * avión ya no vuela». Se arregló una vez que se quedaba plantado en el
   * puesto de salida cuando el de llegada era otro, y no había nada que
   * dijera si seguía arreglado. Contado jugando: «nadie me esperaba en Gran
   * Canaria».
   *
   * Se apunta lo mínimo que hace falta para poder afirmar algo: si llegó a
   * verse, qué gestos hizo y a cuánto de su sitio estaba el avión cuando se
   * le vio.
   */
  const senalero = {
  visto: false,
  /** La seña que hacía al girar la llave. Ver la etapa «apagar». */
  alApagar: null,
  /** Y dónde estaba el avión entonces. Ver la etapa «apagar». */
  alApagarComo: null,
  gestos: new Set(),
  masCerca: Infinity,
  /* Y por qué no se le vio, que es lo que faltaba. Ver `comoVa`. */
  porQueNo: new Set(),
  donde: "sin puesto",
};
  let antes = null;
  let sinRaya = 0;
  let sinRayaDonde = "";
  let sinRayaPrimero = "";
  let lejosDelCoche = 0;
  /*
   * **Y dónde pasó**, que sin eso el fallo no se puede perseguir.
   *
   * Esto decía «lo más lejos que llegó a estar: 722 m» y ahí se acababa el
   * parte. Con doce de cada catorce carreras dando 36 m clavados y dos dando
   * setecientos y pico, lo único que hace falta saber es en qué fase y en qué
   * segundo se dispara — y eso no había forma de sacarlo sin volver a correr
   * el banco con una sonda a mano.
   */
  let lejosDondeCoche = "";
  let cercaDelCoche = Infinity;
  /*
   * **Y cuánto rato guía la bici**, en un campo particular: visible, en la
   * raya y por delante del avión, con el avión ya fuera de la pista.
   *
   * Existe porque dejó de salir y nadie lo vio. Desde #157 esperaba al lado de
   * la salida, y esperar al lado contaba como haberse apartado para siempre:
   * iba por la hierba, a once metros de la raya, y todas las comprobaciones
   * del coche la daban por buena porque ninguna preguntaba si guiaba.
   */
  let biciGuiando = 0;
  let biciVista = 0;
  /*
   * **Y si el coche llegó a pisar la pista con el avión encima de ella.**
   *
   * Un sígame no circula por una pista en uso, y el juego ya lo sabía: el tope
   * que lo hace esperar en la boca de la salida está escrito y explicado. Lo
   * que fallaba es que miraba **una fase** —«aterrizado»— y en cuanto pasaba a
   * «abandonando», que es justo cuando te dicen que salgas, el coche volvía a
   * ponerse treinta metros por delante del morro. Y va a velocidad de coche:
   * quien acelera hacia una salida lejana lo alcanza y se lo lleva puesto.
   *
   * «Acelero porque en esta pista las salidas están lejos, y se rompió,
   * volvemos a empezar.» Se apunta lo más cerca que llegó a estar **mientras
   * los dos estaban en pista**, que es la situación imposible de esquivar.
   */
  let cocheEnPista = Infinity;
  let cocheEnPistaDonde = "";
  /**
   * **Y el coche fotograma a fotograma, si se pide.** `OGA_TRAZA_COCHE=fichero`.
   *
   * «Lo más lejos, 677 m» y «15 m con los dos en pista» dicen que pasó y no
   * por qué: sin ver dónde iba el coche en su ruta, dónde iba el avión en la
   * suya y cuándo cambió la ruta, el porqué se adivina. Todo lo que se rueda,
   * de ida y de vuelta, cada tres muestras.
   */
  const trazaCoche = [];
  /**
   * **Y cómo estaban las ruedas cuando el juego dijo «aterrizado».**
   *
   * La máquina de fases daba el avión por aterrizado a doce metros del suelo,
   * y de ahí colgaba el «frená»: en El Hierro sonaba antes que «thirty»,
   * «twenty» y «ten». La comprobación de las voces lo veía de refilón —por el
   * orden de lo que sonó— y según qué boca estuviera ocupada pasaba o no.
   * Esto mira el hecho: la primera vez que la fase es «aterrizado», a cuánto
   * del suelo iban las ruedas.
   */
  let ruedasAlAterrizar = null;
  /** Lo más lejos que estuvo el coche **esperando** en la salida, m. */
  let lejosEsperando = 0;
  /**
   * **Y si el coche pisa la pista después de tocar, esté donde esté el avión.**
   *
   * La de «con los dos en pista» solo miraba con el avión rodando despacio y
   * encima del asfalto, y el coche se colaba por los huecos: en Guaraní
   * bajaba la pista delante del avión justo cuando éste la pisaba medio
   * segundo después de dar la vuelta. Un sígame no entra en la pista en la
   * que se acaba de aterrizar, nunca.
   */
  let cochePisaLaPista = null;
  /**
   * **Y quién está en el puesto cuando se llega**: la bici, si es un campo
   * particular. Se mira la primera vez que la fase dice «en el puesto».
   */
  let quienRecibe = null;
  /** Y lo cerca que estuvo con solo el avión en pista, para el parte. */
  let cocheCercaEnPista = Infinity;
  /*
   * **Y a qué altura va el coche**, sobre lo que pisa. Llegando a Asunción
   * desde Concepción y desde Encarnación se le vio a unos treinta y cinco
   * metros sobre la pista: un coche en el aire guía igual de bien según el
   * banco —que solo miraba distancias en el plano— y no guía nada según quien
   * juega.
   */
  let cocheEnElAire = 0;
  let cocheEnElAireDonde = "";
  let ladoAlEstarCerca = Infinity;
  let cercaCuando = "";
  let alCocheAhora = -1;
  let ladoDelCoche = -1;
  let terrenoEnPista = 0;
  /*
   * **Y en la final del otro campo**, cuántas veces salta el aviso de terreno
   * estando en final. En casa la final ya es excusa para que se calle; en el
   * campo de llegada no lo era, porque la distancia al umbral se medía hasta
   * el de casa: «terrain, pull up» a ciento veinte metros en una final bien
   * volada a Los Rodeos.
   *
   * Se cuenta **cuándo salta**, no cuánto dura. Lo que no puede pasar es que
   * salte con la fase en «final»: eso es no reconocer la final. (Este piloto
   * deja el variómetro en cero a ratos, y hasta que la fase dejó de salirse
   * al nivelarse —ver `SUBIDA_QUE_SACA_DE_FINAL` en `vuelo.ts`— eso la
   * sacaba de «final» un segundo cada vez.)
   */
  let terrenoEnFinalAlli = 0;
  let terrenoAntes = null;
  /**
   * El tráfico que se vio allí, muestreado mientras se estuvo allí.
   *
   * Se miraba una sola vez, al final, y con nadie en el circuito en ese
   * instante la comprobación pasaba sola: «lo más lejos» de una lista vacía
   * era cero. Ver «y el tráfico que se oye vuela allí».
   */
  let traficoVistoAlli = 0;
  let traficoMasLejosAlli = 0;
  /**
   * **La pista que es tuya, de nadie más**, mientras lo es.
   *
   * Dos cosas: que ningún avión de la frecuencia la **tenga** —alineado o
   * autorizado a aterrizar— y que no se **oiga** a la torre dándosela a otro
   * después de habértela dado a vos. Lo segundo se oía en Pettirossi y en
   * Gando: tu «cleared to land» y seis segundos después un «line up and wait»
   * a otro, que esperaba turno en la boca desde antes. Ver
   * `quitarleLaPistaALosDemas` en `game.ts`.
   */
  const PISTA_TUYA = new Set([
    "autorizado",
    "alineando",
    "back-taxi",
    "despegando",
    "comprometido",
    "final",
    "aterrizado",
    "abandonando",
  ]);
  let pistaDeOtros = 0;
  let pistaDeOtrosDonde = null;
  const dadaAOtroTrasLaTuya = [];
  /**
   * **Y lo que se le dio a otro antes, sin anular de viva voz.**
   *
   * Lo de arriba solo miraba lo oído después de tu autorización, y el
   * modelo, que ya estaba limpio. Lo que se oía era esto: «Echo Charlie Golf
   * Papa Golf, cleared to land», y detrás el tuyo por la misma pista, sin
   * ningún «go around» entre medias: con la boca ocupada, la orden que lo
   * mandaba al aire pasaba callada. Se lleva la cuenta de lo oído —a quién
   * se le dio la pista y a quién se le quitó— y al sonar lo tuyo no puede
   * quedar nadie con ella.
   *
   * **Campo a campo y pista a pista** (H190): con `OGA_RUTA`, de Lanzarote a
   * Fuerteventura, el «cleared to land» a otro en Lanzarote seguía apuntado
   * al sonar el tuyo en Fuerteventura veintidós minutos después. Ver
   * `scripts/la-pista-de-cada-permiso.mjs`.
   */
  const permisosOidos = globalThis.__libroDePermisos();
  /** La pista de tu último permiso, para mirar lo que se le da a otro detrás. */
  let tuPista = null;
  const sinAnularAlDartela = [];
  /**
   * Cuántas frases se habían dicho en la muestra anterior. La lista de
   * `habladas` tiene tope y en un vuelo largo se llena: mirando lo nuevo por
   * su largo, a partir de ahí no se veía nada. Ver `habladasTotal`.
   */
  let habladasVistas = 0;
  /** Cuántas veces la torre te mandó al aire por la pista ocupada, y se fue. */
  let frustradasPorLaPista = 0;
  /**
   * **Y las de la torre por el que tapa tu salida**: uno que va a salir
   * espera en la calle por la que dejarías la pista y no se iría a tiempo.
   * El piloto las obedece como las de la pista ocupada; la vuelta que se le
   * pide antes no la sabe dar, y entonces el juego le manda al aire. Ver
   * `src/flight/salida-tapada.ts`.
   */
  let frustradasPorTuSalida = 0;
  /** Y cuántas se fue porque el juego ya había dado la frustrada. */
  let frustradasPorElJuego = 0;
  /**
   * **Y cuántas por no llegar estabilizado a la puerta**, con lo que falló en
   * cada una. Ver `la-puerta-estabilizada.mjs`.
   */
  let frustradasPorLaPuerta = 0;
  const idasPorLaPuerta = [];
  /** Y cuántas se fue por pasarse la zona de toma sin tocar (H108). */
  let frustradasPorLaToma = 0;
  /**
   * **Y lo que pasó en la primera de esas idas** (H116): dónde y a qué altura
   * de ruedas se fue, si rozó la pista en los veinte segundos siguientes, la
   * velocidad al rozar y la más alta después, y lo más alto que llegó. Con el
   * tope de rodaje de Guyrami y Tukã, el que roza tiene que poder acelerar y
   * subir (0e210ea9). Ver `TOMA_LARGA`.
   */
  let idaPorLaToma = null;
  /**
   * **Las tomas largas que se quedaron y se frenaron** (H223): dónde, a qué
   * altura de ruedas y velocidad, la actitud que llevaba y a la que iba la ida
   * al aire, y la pista que quedaba contra la que hacía falta para parar. Y si
   * en esta toma ya se decidió posarse. Ver `laTomaLargaSeFrena`.
   */
  const tomasLargasFrenadas = [];
  let seQuedaEnLaToma = false;
  /**
   * **El circuito de después de irse al aire por la toma**, renglón a renglón
   * (H132): la línea de los últimos instantes solo sale si algo falla y solo
   * guarda el final, y tras la ida al aire de `OGA_TOMA_LARGA` el JAZ 90 de
   * H131 bajó doscientos metros virando; con la tanda 40 el mismo vuelo salió
   * en verde y no quedó nada con qué compararlo.
   */
  const trazaTrasIrse = [];
  /**
   * **Dónde apunta la senda en la primera aproximación con `OGA_TOMA_LARGA`**:
   * tantos metros antes del final de la zona de toma del juego, m, o el punto
   * de siempre si eso queda antes de él. Ver `TOMA_LARGA`.
   *
   * Eran cien metros más allá del punto de siempre, y eso se afinó con la zona
   * de entonces (H109, H116): en Los Rodeos la zona acababa en 600 y la senda
   * apuntaba a 350, doscientos cincuenta antes; en La Palma, a 350 con la
   * zona en 500. Desde H130 la zona acaba donde acaba su pintura —922,5 m en
   * las pistas de 2.400 o más—, y con la senda en 350 el JAZ 90 tenía que
   * aguantarse a un metro casi seiscientos metros: en la mesa de la recogida
   * tocó dentro once de veinte, y la ida al aire por toma larga, que es lo que
   * se quiere ver, no se daba. Contada desde el final de la zona, la toma
   * larga es igual de larga con la zona que sea: 672,5 m en Los Rodeos y Gran
   * Canaria, y 372,5 en La Palma, que con la de antes eran 350.
   */
  const TOMA_LARGA_SENDA_ANTES_DEL_FIN = 250;
  /**
   * **Y el punto de toma de la recogida, en esa primera**: tantos metros antes
   * del final de la zona, m. Ver `pideAlPuntoDeToma` en
   * `scripts/recogida-del-reactor.mjs`.
   *
   * Se llevaba la zona cien metros más allá y la ley del punto hacía el
   * resto: el punto es la zona menos ciento cincuenta, **sin pasar de los
   * 1.500 pies (457 m)**. En La Palma, con la zona en quinientos, salía 450
   * en vez de 350, y el 787 llegaba al final de la zona con las ruedas a un
   * metro. En Los Rodeos, con la zona en seiscientos, el tope lo dejaba en
   * 457 en vez de 450: siete metros, y el JAZ 90 en Tukã tocó a 512 y a 518 m,
   * dentro, en la ronda de la tanda 35 y en su tramo. Mover el punto de la
   * senda tampoco servía: del viento en cola en adelante la senda la vuela
   * el automático del juego (`CON_EL_AUTOMATICO`). Así que el punto se pide
   * aquí, sin el tope: cincuenta metros antes del final de la zona, que en La
   * Palma es lo de siempre (450).
   *
   * **Y lo que no alcanza**: el punto solo pide bajar más de lo que pide el
   * perfil, nunca menos. Le quita el empujón que lo posaba al que flota, el
   * 787; al que toca por su cuenta no lo aguanta en el aire. El JAZ 90 en
   * Tukã tocó a 581 m con el punto en 550 y a 527 con el punto en 600, dentro
   * de la zona las dos (tramos de la ronda de la tanda 35). Forzarle la toma
   * larga pide otra palanca: aguantar a un metro hasta pasar la zona, que es
   * lo que hace `aguantaHastaPasarLaZona` en los que no recogen a la de su
   * manual (H116); en el 787 y el 747 sigue mandando el punto.
   *
   * Las cuentas de arriba son con la zona de antes de H130. Con la de ahora
   * el punto sigue a cincuenta metros de su final —872,5 m en Los Rodeos y
   * Gran Canaria, 572,5 en La Palma—, y lo que se mueve con ella es la senda:
   * ver `TOMA_LARGA_SENDA_ANTES_DEL_FIN`.
   */
  const TOMA_LARGA_ANTES_DEL_FIN = 50;
  const forzandoLaLarga = () =>
    !!tomaLargaPedida && RECOGIDA_DE_REACTOR && frustradasPorLaToma === 0;
  let yaTeLaDieron = false;
  /**
   * **Tus autorizaciones para aterrizar, con la fase en que sonaron.** Nada
   * exigía que sonara la tuya: la comprobación de la pista de allí pasaba con
   * cero autorizaciones. Y la torre te decía «cleared to land» en pleno
   * ascenso de una frustrada, al dejar libre la pista el de delante. Tienen
   * que sonar, y en final.
   */
  const tusAutorizaciones = [];
  /**
   * **La última vez que la pista era de otro**, s: el que la tiene por la
   * frecuencia o el que se ve encima. Con ella así, la torre espera a que
   * quede libre para autorizar, y eso puede caer por debajo de los quinientos
   * pies: el límite de verdad es entonces la decisión. Ver el permiso de
   * aterrizar, más abajo.
   */
  let ultimaConOtroEnLaPista = -Infinity;
  /**
   * **Y las esperas en la roja por alguien**, con lo que se dijo del porqué:
   * la roja podía durar tres minutos con un «hold short» a secas.
   */
  let esperandoPorAlguien = null;
  let porQueSeDijo = null;
  /**
   * **Y lo que dura la roja**, en segundos de juego: la más larga del vuelo.
   *
   * «Me tiene esperando por ese avión un buen rato. ¿Me dejará salir?» La
   * roja duraba hasta tres minutos y medio, y tras volver a empezar no se
   * apagaba nunca. Aquí se mide lo que se está en «esperando» de un tirón.
   */
  let rojaDesde = null;
  let rojaMasLarga = 0;
  let rojaMasLargaDonde = "";
  /**
   * **Y la condicional detrás del que aterriza** (H115): por quién, cuándo se
   * dio, cuándo se quedó alineado, cuándo la dejó él y cuándo se empezó a
   * correr. La roja acaba al darla; lo de después se espera en el eje, con la
   * lámpara a destellos, y no es una roja. Ver `mirarLaCondicional`.
   */
  const condicionales = [];
  /** Las muestras con el de la condicional encima de la pista y detrás de ti, y la primera. */
  let condicionalPorDetras = 0;
  let condicionalPorDetrasDonde = null;
  /**
   * **Y lo que dura a reloj de pared lo que se habla mientras tanto.** El
   * banco corre el juego a ×12 y las voces suenan a su paso: la frecuencia
   * espera a que acabe la que suena, y cada segundo de voz se come doce de
   * juego. En La Palma, la salida de delante esperaba canal 38 s de juego que
   * eran 15 de pared (H100); en Tenerife Sur, una roja de 241 s con la pista
   * libre desde los 145, esperando el «pista libre» del que acababa de
   * aterrizar. Jugando, esa espera es lo que dura la voz. Así que la roja se
   * cuenta como a ×1: lo de juego con la boca callada y lo de pared con ella
   * ocupada. Ver `bocaAhora` en `src/dev/sondas.ts`.
   */
  let rojaMuestra = null;
  let rojaVozJuego = 0;
  let rojaVozPared = 0;
  let rojaMasLargaJuego = 0;
  let rojaMasLargaVoz = null;
  /**
   * **Y la fila de salida.** «Nada, me dejaron salir a mí antes», en Tenerife
   * Sur: la torre dio la verde a quien juega con otro esperando su salida
   * desde antes. Se apuntan los que van delante mientras se espera en la roja
   * y, al ponerse verde, se mira que todos se hayan ido al aire; y que la
   * tarjeta los dibuje. Y lo que añaden a la roja —una salida por cada uno y
   * los dos minutos de estela detrás de uno más grande— se le permite a la
   * más larga. Ver `salenAntes` en `flight/turno-de-pista.ts`.
   */
  const fila = {
    puesta: filaPuesta,
    porDelante: new Set(),
    maxDelante: 0,
    estela: false,
    colados: [],
    muestras: 0,
    dibujada: 0,
    numero: null,
    comprobada: false,
  };
  /**
   * **Y el tráfico que viene de frente.** «Un avión de frente y ni aviso ni
   * radar ni nada. ¿Cómo le han permitido a ese piloto kamikaze aterrizar?»
   * Por cada avión dibujado, su último sitio, para sacar hacia dónde va.
   */
  const traficoAntes = new Map();
  let deFrente = 0;
  let deFrenteDonde = null;
  // Tu rumbo en la muestra de antes, para saber si vas virando.
  let rumboAntes = null;
  // Y el que da su vuelta de espera y pasa cerca de ti, de verdad.
  let vueltaCerca = 0;
  let vueltaCercaDonde = null;
  let vueltaMasCerca = null;
  /**
   * **Y una sola fuente: lo que se ve, lo que pinta el radar y lo que nombra
   * la radio.** «Veo aviones durante el vuelo que no aparecen en el radar, es
   * como si cada cosa fuera por su lado.» Se cuenta en cada muestra:
   *
   * - los aviones del mundo que se ven —dibujados y dentro del cuadro—;
   * - los rombos del TCAS, y cuántos de ellos no son de ningún avión del
   *   mundo o no se dibujan estando a menos de treinta kilómetros;
   * - los que vuelan dentro de la banda del TCAS en marcha y no tienen rombo;
   * - los rombos del cuadro plano que no caen en la marcación de ningún avión
   *   del TCAS —el espejo, si un día vuelve—;
   * - y cada vez que la radio nombra a un tráfico, si ese tráfico está en el
   *   mundo en ese momento.
   */
  const radar = {
    muestras: 0,
    vistos: 0,
    rombos: 0,
    rombosSinAvion: 0,
    rombosSinAvionDonde: null,
    rombosSinDibujo: 0,
    rombosSinDibujoDonde: null,
    vistosSinRombo: 0,
    vistosSinRomboDonde: null,
    fueraDeBanda: 0,
    piezasFueraDeSitio: 0,
    piezasFueraDeSitioDonde: null,
    piezas: 0,
    nombrados: 0,
    nombradosQueNoEstan: 0,
    nombradosQueNoEstanDonde: null,
    porClave: {},
    modos: {},
    dependencias: {},
  };
  let nombradosVistos = o.nombrados?.()?.total ?? 0;
  /**
   * Desde cuándo está cada avión en la banda del TCAS, s. El TCAS mira una
   * vez por segundo y un avión recién puesto tarda ese ciclo en salir: lo que
   * se cuenta es el que lleva dos segundos y sigue sin rombo.
   *
   * **Y dos segundos seguidos, no desde la primera vez que se le vio.** La
   * cuenta solo se borraba al salir de la banda por altura; si el avión dejaba
   * de mirarse por otra cosa —más allá de las treinta millas, sin dibujar,
   * fuera de la lista—, la hora vieja se quedaba. Los de la ruta dan la vuelta
   * a su corredor con el mismo nombre y reaparecen en la otra punta, y si esa
   * punta cae a veinte kilómetros de ti —llegando a El Hierro, a La Gomera,
   * dando vueltas en Los Rodeos— el banco lo contaba sin rombo desde la
   * primera muestra, con una hora de media hora antes, mientras el TCAS hacía
   * lo que hace uno de verdad con un transpondedor nuevo: cogerlo en su ciclo.
   * Medido: «el TCAS: no lo sigue», diez muestras, menos de un segundo. Ver
   * `comoVeA` en `flight/tcas.ts`.
   */
  const enLaBandaDesde = new Map();
  /**
   * **Y el cercano del que nadie dice nada.** En la final de La Palma había
   * dos rombos llenos —a cien y a seiscientos pies— y no sonó ni el «traffic,
   * traffic» ni la información de la torre. Desde cuándo es cercano cada uno
   * —rombo lleno o círculo de aviso, volando por encima de quinientos pies—,
   * y a quién se le ha informado.
   *
   * **En segundos de reloj de pared, no de juego.** La información la dice
   * una voz, y una voz dura lo que dura en el reloj de pared: con el juego
   * corrido a doce, treinta segundos de juego son dos y medio de verdad, y en
   * una final con la instructora hablando no hay hueco en dos y medio. Así
   * lo contó la primera versión de esto —un cercano «sin una palabra» en
   * Pettirossi que corrido a uno se habría informado—, y es la trampa de
   * siempre de este banco: ver la memoria sobre la regla de medir.
   *
   * Por eso cada uno lleva su cuenta y no su hora de empezar: la que va
   * detrás de la información de otro no corre. Ver «detrás de la de otro».
   */
  const cercanoDesde = new Map();
  const CERCANO_SIN_INFORMAR = 12;
  const informados = new Set();
  const cercanosSinInformar = new Set();
  /** Lo que la frecuencia dijo allí: el tráfico y la torre hablándole. */
  const frecuenciaOidaAlli = [];
  /**
   * Los «cleared to land» oídos allí, a quien fueran. Y donde contesta un
   * AFIS, lo que dice él nombrando la pista —«runway zero two free»—, que es
   * lo que allí se oye en su lugar.
   */
  const clearedLandAlli = [];
  /**
   * **Y lo que un AFIS no dice.** Las órdenes y los permisos oídos en un campo
   * AFIS, a quien fueran, y las muestras con la lámpara encendida allí: un
   * AFIS no autoriza, y una lámpara verde o roja es una autorización.
   */
  const ordenesEnUnAfis = [];
  let lamparaEnUnAfis = 0;
  /**
   * **Y nadie baja a tu pista mientras es tuya.** El avión dibujado volaba el
   * circuito entero y se posaba, con permiso o sin él: el que esperaba su
   * «cleared to land» en el viento en cola entraba en final detrás de ti y
   * bajaba a veintitrés metros de tu pista.
   */
  let bajandoATuPista = 0;
  let bajandoATuPistaDonde = null;
  /**
   * **Y con alguien en tu pista por debajo de la decisión, la orden de irse.**
   * Ver dónde se cuenta. Y el que estaba en tierra al lado, no encima: en un
   * campo con paralelas, lo que diga quién estaba en cuál.
   */
  let enTuPistaSinOrden = 0;
  let enTuPistaSinOrdenDonde = null;
  let alCostadoDeTuPista = null;
  /**
   * **Y con `OGA_PISTA_OCUPADA=1`, alguien entra en tu pista después de tu
   * permiso**: un despegue que se le pone a uno del tráfico dibujado, sin que
   * la frecuencia lo sepa, con el avión a punto de llegar a la decisión. Es
   * el caso que no vigilaba nadie —la pista se miraba hasta darte el permiso
   * y ya no— y no se da solo: hace falta ponerlo. Cuándo y dónde se puso.
   */
  let pistaOcupadaPuesta = null;
  /**
   * **Y en la final, la ventanilla ALT no sube por encima de la del punto de
   * final** si el automático no va bajando por la senda. Llegando a Gando en
   * Guyrami saltaba de 2.100 a 3.000 con el avión bajando a la pista: «ningún
   * sentido». Ver `ventanillaEnLaFinal` en `flight/altitud-seleccionada.ts`.
   */
  let ventanillaEnFinal = null;
  let ventanillaQueSube = null;
  let ventanillaAntes = null;
  let ventanillaConOtroPlan = null;
  const historiaDeLaVentanilla = [];
  // Las ilustraciones de las historias que salieron, y si se fueron. Ver más abajo.
  const fotosDeLaHistoria = [];
  let fotoPuesta = null;
  /**
   * **Y la pista es de uno por vez, y las llegadas van en fila.** Se veían
   * dos o tres aviones entrando a la vez en la pista, uno encima del otro en
   * la misma final. Se cuentan las muestras con dos encima de la pista —tú
   * incluido— y las de uno del tráfico en final sin su hueco con el que cruza
   * el umbral antes que él. Ver `SEPARACION_ENTRE_LLEGADAS` en
   * `world/trafico.ts`.
   */
  let dosEnLaPista = 0;
  let dosEnLaPistaDonde = null;
  let sinHueco = 0;
  let sinHuecoDonde = null;
  /** Las fases en que estás encima de la pista. Ver `tuLlegada` en `game.ts`. */
  const ENCIMA_DE_LA_PISTA = new Set([
    "back-taxi",
    "alineando",
    "despegando",
    "comprometido",
    "aterrizado",
    "abandonando",
  ]);
  const misLetrasEnLaTorre = Object.entries(o.indicativo?.()?.deTorre ?? {})
    .filter(([k]) => /^c\d/.test(k))
    .map(([, v]) => v)
    .join("-");
  /** Segundos esperando a poder apagar con la llave. Ver la etapa «apagar». */
  let esperandoParaApagar = 0;
  let dijoToca = false;
  let pidioFreno = false;
  let tiempoDeRodajeIda = 0;
  /**
   * **Y de eso, el rato perdido por tráfico**, con su motivo, que no es
   * rodaje. Ver «el rodaje de ida no aburre».
   */
  let perdidoPorTrafico = 0;
  /**
   * **Y arrancado y parado detrás de uno de tu raya, cuánto dijo «andá»** la
   * tarjeta, s seguidos: lo más y si se vio el caso. Ver `RetenidoAlArrancar`
   * en `src/flight/retenido-al-arrancar.ts` y «arrancado y parado detrás».
   */
  const andaConUnoDelante = { visto: false, ahora: 0, mas: 0 };
  const porQuienSePerdio = new Map();
  let detrasDesde = null;
  /**
   * **El rodaje de ida, cada dos segundos**: lo que se rueda, lo que pide el
   * juego, detrás de quién se va y dónde se corta la raya. Solo se enseña si
   * el rodaje sale en rojo. «Tardó de más» no dice si fue la calle, el coche
   * del banco o el tráfico, y sin esto hay que volar otra vez para saberlo.
   */
  const trazaIda = [];
  const vocesEnFinal = [];
  /*
   * Y «toma larga» y «frená» con el reloj del banco, que es el de los hitos:
   * `habladas` cuenta desde su primera frase y, con tope, esa primera cambia.
   * Ver «y la toma que se deja volando no dice “frená”».
   */
  const vocesDeLaToma = [];
  /*
   * **Y la vuelta que te pide la torre por tu salida, cuándo empieza y cuándo
   * acaba**, con la fase y la altura. Mientras dura, la torre no te autoriza:
   * en Pettirossi sonó «orbit», el piloto del banco siguió su circuito, se oyó
   * «continúe aproximación» y se tocó sin permiso y sin orden de irse.
   */
  const vueltaPedida = [];
  let dandoLaVueltaAntes = false;
  const trazaRoja = [];
  let tiempoDeRodajeVuelta = 0;
  let despego = 0;
  let toco = 0;
  /**
   * **Qué tapó la celebración de los sellos**, rodando despacio después de tocar con alguno por celebrar: los
   * segundos con la boca ocupada (por frase), con una tarjeta que importa (por dibujo) y libres. Un «ninguno
   * celebrado» no decía si no hubo un momento libre o si lo hubo y no se aprovechó (La Palma, ronda de la tanda
   * 29). Ver `celebrarLosSellosSiToca` en `game.ts`.
   */
  const tapaSellos = { t: null, despacio: 0, libre: 0, hueco: 0, huecoMasLargo: 0, voz: {}, tarjeta: {} };
  /** La velocidad indicada y el gas al tocar, y la de referencia, m/s. */
  let alTocar = null;
  /**
   * **La puerta de la final estabilizada**, en ruedas sobre la pista.
   *
   * Es el criterio de aproximación estabilizada de la Flight Safety
   * Foundation, el que llevan las compañías en sus manuales: a **mil pies** en
   * instrumental y a **quinientos** en visual, el avión va configurado, a su
   * velocidad —de la Vref a la Vref más veinte nudos—, en la senda y en el
   * eje, bajando a no más de mil pies por minuto. Si no, al aire. Aquí se usa
   * la de mil cuando la final pasa por ellos —la de un destino, que empieza a
   * diez kilómetros— y la de quinientos cuando no: un circuito de tráfico se
   * vuela entero por debajo de los mil pies, en visual.
   */
  const PUERTA_ALTA = 1000 * 0.3048;
  const PUERTA_BAJA = 500 * 0.3048;
  /** Lo más alto que se ha estado en esta final, m de ruedas. */
  let masAltoEnFinal = 0;
  /** Lo que se bajaba en los últimos segundos de final. Ver `enLaPuerta`. */
  const bajadaReciente = [];
  // Y la velocidad, igual: ver «la puerta de la final estabilizada».
  const velocidadReciente = [];
  // Y el rumbo por el suelo contra el de la pista, rad, con su signo: igual.
  const rumboReciente = [];
  /** Cómo se pasó por la puerta, o `null` si no se ha pasado. */
  let enLaPuerta = null;
  /**
   * **La aproximación que acaba en circuito, por su ruta y no por el eje.**
   *
   * Los puntos del plan que quedan por volar antes de la final recta, o
   * `null` si la final ya es recta. Ver `porLaRutaDeLlegada` y la 18 de La
   * Palma en `world/procedimientos-canarias.ts`: su final a la vista entra en
   * el eje a dos millas y media, y a diez kilómetros del umbral el eje pasa
   * por encima de la ladera de Puntallana. Con `finalALaVista` la puerta es la
   * de quinientos pies, que es la de una aproximación visual.
   */
  let aLaVista = null;
  let finalALaVista = false;
  /**
   * **Y si esta final es la larga del destino**, la que empieza a diez
   * kilómetros, y no la de un circuito.
   *
   * La puerta de mil pies se elegía con `enElDestino`, que sigue siendo
   * verdad después de irse al aire allí: en La Gomera, con el AFIS avisando
   * de la pista ocupada, el JAZ 60 subió, dio la vuelta al circuito y entró
   * en final virando desde la base a mil pies largos. El banco miró la
   * puerta de mil en ese mismo instante —«76° cruzado, 414 m del eje, la final
   * empezó por debajo»—, en mitad del viraje. Ese final es un circuito, y un
   * circuito es visual: su puerta es la de quinientos, como la de casa.
   */
  let finalLarga = false;
  /** Dónde empezó la recogida y a qué se bajaba entonces. Ver `recoger`. */
  let empezoLaRecogida = null;
  /** A qué ritmo se tocó, m/s: lo que apunta el propio juego al tocar. */
  let caidaAlTocar = null;
  /** De dónde salió `caidaAlTocar`, y lo que decía el modelo en esa muestra. */
  let caidaDeQuien = null;
  /** Lo más deprisa que se rodó de vuelta fuera de la pista, m/s. */
  let rodajeMasRapido = 0;
  /**
   * Los segundos de reloj fuera de la pista y con el motor en marcha, de la
   * salida al apagado: lo que tuvo la lista de después del aterrizaje para
   * leerse. Ver la comprobación de la lista.
   */
  let segundosFueraDeLaPista = 0;
  /** Desde cuándo pide la lista recoger los flaps, s. */
  let flapsPedidosHace = 0;
  /** Cuánta pista hay para aterrizar en la que se tocó, m. */
  let pistaParaTocar = 0;
  /**
   * Y de su umbral de aterrizaje al de enfrente, m: con ella cuenta el juego
   * los pares de la zona de toma (H130). Ver `marcasDeLaZonaDeToma`.
   */
  let pistaEntreUmbrales = 0;
  /** El origen de la senda del PAPI de la cabecera por la que se tocó, m, o `null` (H139). */
  let pistaOrigenDeLaSenda = null;
  /** Dónde y cómo se tocó: del eje, pasado el umbral y a qué velocidad. */
  let tocoDesviado = 0;
  let tocoPasadoElUmbral = 0;
  /** Cuánta pista había antes del umbral de aterrizaje donde se tocó, m. */
  let desplazadoAlTocar = 0;
  let tocoA = 0;
  /*
   * **Y cuánta pista se come frenando**, que es lo que faltaba medir.
   *
   * Contado jugando: «freno en la pista en dos metros, eso no se lo cree
   * nadie». Las dos cuentas —la física de `rodaduraDeFrenada` y la prueba por
   * avión que la comprueba paso a paso— dicen que no, que el de fuselaje ancho
   * necesita más de un kilómetro; pero ninguna de las dos vuela: las dos miden
   * el modelo a solas, con el avión puesto a mano a la velocidad de toma y sin
   * nada más del juego encima. Y encima hay un tope de rodaje que toca el
   * freno, un trinquete que baja el techo y una máquina de fases.
   *
   * Aquí se mide **lo que pasa aterrizando de verdad**: los metros que separan
   * el punto donde tocaron las ruedas del punto donde el avión ya va a paso de
   * rodaje. Si algún día vuelve a pararse en dos metros, se ve aquí.
   */
  let rodaduraMedida = 0;
  // Lo que iba en las ruedas en la frenada, por metro: ver «y frenar le cuesta…».
  let enLasRuedasPorMetro = 0;
  let enLasRuedasMetros = 0;
  let antesDeFrenar = null;
  /*
   * **Y la velocidad respecto al suelo al tocar, que es la que frena.**
   *
   * Sin esto, esta medida comparaba una velocidad del aire contra una
   * distancia del suelo: en Canarias sopla el alisio casi siempre, y tocar a
   * 32 m/s de aire con quince nudos de cara son bastantes menos de suelo. La
   * carrera se acorta **de verdad**, porque aterrizar contra el viento acorta
   * la carrera — eso es la lección, no un fallo. Pero el listón se sacaba de
   * la ficha del avión, que no sabe de viento, así que el banco fallaba en la
   * frontera: «rodó 97 m, su ficha pide al menos 101», y el avión frenaba
   * perfectamente. Ver `src/flight/frenada.test.ts`.
   */
  let tocoSuelo = 0;
  let dejoDeFrenarA = 0;
  /*
   * **Y cuántos fotogramas de la frenada se pasan con las ruedas en el aire.**
   *
   * Porque un freno solo frena si la rueda toca. Si la pista bota, el avión
   * pisa el freno la mitad del tiempo y frena la mitad, y eso no se ve en
   * ninguno de los números de arriba: la frenada sale larga y parece que el
   * avión frena mal, cuando lo que pasa es que la pista está mal.
   */
  let frenadaFotogramas = 0;
  let frenadaEnElAire = 0;
  /**
   * **Los botes después de tocar**: el más largo, s de juego, y cuántos. Un
   * bote de tres segundos ya no es un bote para el juego —vuelve a armar el
   * detector, ver `ALGO_MAS_QUE_UN_BOTE`— y el veredicto es del toque
   * siguiente, no del primero.
   */
  const botes = { mas: 0, cuantos: 0, desde: null };
  /** Los flaps con los que se tocó, de 0 a 1. Ver «morro abajo» en `frenar`. */
  let flapsAlTocar = 0;
  /*
   * **Y si el vuelo se dio por terminado con el avión todavía en la pista.**
   *
   * Frenando se está sobre el asfalto por definición, así que si en ese tramo
   * la fase salta a «en puesto» o «apagado», el juego ha dado por estacionado
   * a alguien que está bloqueando la pista. Contado jugando dos veces:
   * «llegaste, apagá el motor — pero si estoy en la pista todavía» y «apago el
   * motor en mitad de la pista y vuelo terminado, y gano hasta galones».
   */
  let acaboEnLaPista = false;
  const fases = new Set();
  /*
   * **Y cuándo se pasó de una a otra, desde que se toca tierra.**
   *
   * El conjunto de arriba dice por qué fases se pasó, no cuántas veces ni en
   * qué orden, y lo que se rompió en Fuerteventura era justo eso: la fase iba
   * y venía entre «aterrizado» y «abandonando» rodando por la pista, y cada
   * vuelta rehacía la raya. Desde fuera, el parte decía lo mismo que un
   * aterrizaje limpio. Con la velocidad por el suelo y por el aire y lo que
   * queda al umbral, el vaivén se ve y se ve por qué.
   */
  const cambiosDeFase = [];
  let faseDelCambio = null;
  /*
   * **Y todo lo que llegó a decir la torre.**
   *
   * Tenía siete frases grabadas y decía dos: las otras cinco viajaban en el
   * pack a cada tablet sin que nada en `src/` las nombrara. Que la clave
   * resuelva no basta —eso ya lo comprueba `verificar-voces`—; lo que hace
   * falta saber es si **suenan en un vuelo**, que es donde estaba el agujero.
   */
  const deLaTorre = new Set();
  /*
   * Y lo que canta la cabina, que va por la boca de la instructora. «V one» y
   * «rotate» son los dos momentos del despegue y con el 747 no salía ninguno:
   * «en ese mismo vuelo, al despegar no me avisa del V1 ni VR ni nada».
   */
  const deLaCabina = new Set();
  /*
   * Y **lo más rápido que llegó a ir creyéndose en la pista**, que es la
   * condición que enciende V1: `onRunway && airspeed > decisionSpeed`. Si el
   * avión se sale del rectángulo antes de llegar a su velocidad de decisión,
   * el destello y el canto no salen nunca y no hay forma de saber por qué.
   */
  let masRapidoEnPista = 0;
  /*
   * **Y con qué pendiente sube después de rotar.**
   *
   * Es lo que decide si un despegue libra lo que hay delante, y no se medía.
   * El piloto del banco subía al 0,8 % —nivelado a cinco metros acelerando— y
   * el síntoma que se veía era otro: un choque contra un bulto a setecientos
   * metros de la cabecera. Ver #169.
   *
   * Se mide donde importa: desde que las ruedas dejan el suelo hasta los cien
   * metros sobre la cota de la pista, que es el primer minuto del vuelo.
   */
  let subidaDesde = null;
  let pendiente = null;
  let seSalioEnPista = 0;
  let gasEnLaCarrera = 0;
  const verV1 = new Set();
  /** Todas las tarjetas que llegaron a verse. Para saber qué faltó. */
  const vistas = new Set();
  /** Cuándo se rompió, si se rompió. */
  let seRompio = 0;
  /** Dónde y contra qué se rompió, si se rompió. Ver el percance, abajo. */
  let donde = null;
  /*
   * Los edificios del aeródromo, para poder decir contra cuál se chocó.
   *
   * Se piden una vez: son decenas de polígonos y no se mueven.
   */
  const edificios = o.edificios?.() ?? [];
  const alBorde = (p, a, b) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l2 = dx * dx + dy * dy;
    const u =
      l2 < 1e-9
        ? 0
        : Math.max(
            0,
            Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2),
          );
    return Math.hypot(p[0] - (a[0] + dx * u), p[1] - (a[1] + dy * u));
  };
  const cualEdificio = (x, z) => {
    let mejor = null;
    for (let k = 0; k < edificios.length; k++) {
      const e = edificios[k];
      let d = Infinity;
      for (let i = 0; i < e.puntos.length; i++)
        d = Math.min(
          d,
          alBorde([x, z], e.puntos[i], e.puntos[(i + 1) % e.puntos.length]),
        );
      if (!mejor || d < mejor.d)
        mejor = { k, d: +d.toFixed(1), alto: +e.alto.toFixed(1) };
    }
    return mejor;
  };
  /** El gas que sostiene la velocidad del circuito. Ver la etapa «subir». */
  let gasQueSostiene = 0;
  /**
   * Lo cerca de la velocidad buscada que hay que ir para acumular gas, m/s:
   * unos ocho nudos. Más lejos, la ley proporcional basta, y acumular ahí es
   * lo que dejaba el gas sin recuperar al llegar. Ver la etapa «subir».
   */
  const GAS_ACUMULA_CERCA = 4;
  /** El pie que sostiene el viento cruzado en la carrera. Ver el timón de la etapa «despegar». */
  let timonDeLaCarrera = 0;
  /** El error de velocidad de la vuelta anterior, en final. Ver el gas de la final. */
  let errorDeGasAntes = null;
  /** La velocidad de los últimos diez segundos de final, para la racha. */
  const velocidadesDeFinal = [];
  /** La senda de los últimos metros, ya sin perseguir. Ver `SIN_PERSEGUIR_LA_SENDA`. */
  let sendaSinPerseguir = null;
  /**
   * **Cuánto antes de que llegue la senda se empieza a bajar en el arco a
   * final**, s: lo que tarda el avión en ir de nivelado a bajar por ella, dos en
   * pedirlo a una décima de g y cuatro en hacerlo. Ver `planearLaBajada`.
   */
  const SEGUNDOS_PARA_COGER_LA_SENDA = 6;
  /**
   * **La altura de la aproximación, planeada: sin saltos y sin subir**, m
   * sobre la pista.
   *
   * La que se pide sale de lo que queda de camino, y el camino se cuenta de
   * dos formas —por los vértices del circuito en el viento en cola y la base,
   * por el eje en la final— que no coinciden cuando el avión corta la esquina,
   * y un reactor la corta siempre: el circuito del JAZ 90 en Los Rodeos se
   * vuela como un hipódromo. Cada salto de una a otra era una orden de bajar o
   * de subir de golpe, y el automático la cumplía: medido allí, de la base a
   * la puerta de los quinientos pies bajó a 7,8 m/s, subió a 4,7, volvió a
   * bajar a 7,6 y llegó a la puerta bajando a siete.
   *
   * Un piloto no vuela así una aproximación: no sube nunca —si va bajo, se
   * nivela y deja que la senda le llegue—, y no baja más deprisa que algo más
   * de lo que pide la senda. Es lo que hace esto con la altura pedida: la
   * sigue cuando baja, como mucho a 1,2 veces el ritmo de la senda, y no la
   * sigue cuando sube. Al automático le llega esta, y su ritmo.
   */
  let alturaPlaneada = null;
  let ritmoPlaneado = 0;
  const planearLaBajada = (s, cruda, paso, puedeSubir = false) => {
    /*
     * **Y sin reloj que haya corrido, nada que planear: el ritmo se queda.**
     * Esta vuelta del guion espera `PASO / veces` —ocho milisegundos con el
     * reloj a doce— y un fotograma dura dieciséis o más, así que la mitad de
     * las vueltas, o más con la máquina cargada, llegan sin que el juego se
     * haya movido. Con `paso` en cero el ritmo salía cero, y el automático
     * volaba con el de la última vuelta antes del fotograma: unas veces el de
     * la senda y otras ninguno. Medido en Los Rodeos con el JAZ 90, veinte
     * segundos seguidos de final pidiendo solo lo que faltaba de altura entre
     * diez —de −0,4 a −4,5 m/s con la altura planeada bajando a cuatro—: el
     * avión dejó de bajar justo pasada la puerta, se quedó 48 m por encima de
     * la senda y tocó a 1.232 m del umbral. Según cómo cayeran las vueltas
     * contra los fotogramas, la misma final salía bien o mal, que es por lo
     * que el banco daba verde o rojo con el mismo código (#192).
     */
    if (!(paso > 0) && alturaPlaneada !== null) return alturaPlaneada;
    const antes = alturaPlaneada ?? alto(s);
    const deSenda = porElSuelo(s) * SENDA;
    const tope = deSenda * 1.2 * Math.max(0, paso);
    /*
     * **Y la senda se coge antes de que llegue, no cuando ya ha pasado** (#192,
     * H89). Al entrar en el arco el reactor va por debajo de ella, nivelado, y
     * la altura planeada se quedaba quieta hasta que la cruzaba; desde ahí la
     * senda cae a cuatro metros por segundo, y el avión, que en ese momento
     * todavía vuelve a subir a la altura que perdió entrando en la base, tarda
     * seis en seguirla. Medido en la mesa del arco (`mesa-del-arco.mjs`) en
     * aire quieto: 28 m por encima a mitad del arco, y de ahí bajando a 5,1 m/s
     * veinte segundos, hasta casi alineado, para recogerla. Todos los vuelos de Los Rodeos llegaban así, y una racha
     * entonces decidía.
     *
     * Quien vuela no espera a cruzarla: ve venir la aguja y empieza a bajar
     * antes. A seis segundos de que llegue se empieza, y el ritmo crece según
     * se acerca, así que se llega a ella por debajo y bajando ya a lo que pide.
     * En la misma mesa, 10 m por encima como mucho y sin pasar de 4,6 m/s.
     */
    const aSeisSegundos = deSenda * SEGUNDOS_PARA_COGER_LA_SENDA;
    const laSenda =
      BAJA_POR_EL_ARCO && etapa === "final" && cruda > antes && aSeisSegundos > 0
        ? antes - deSenda * Math.max(0, 1 - (cruda - antes) / aSeisSegundos) * Math.max(0, paso)
        : cruda;
    alturaPlaneada = Math.max(laSenda, antes - tope);
    // En el viento en cola sí puede subir: es la altura del circuito, que es
    // la que libra el terreno, y un avión que llega a él todavía subiendo
    // tiene que acabar de subir.
    if (!puedeSubir) alturaPlaneada = Math.min(antes, alturaPlaneada);
    // Y sin `paso` aquí solo se llega empezando a planear: de cero.
    ritmoPlaneado = paso > 0 ? (alturaPlaneada - antes) / paso : 0;
    return alturaPlaneada;
  };
  /**
   * **Lo que de verdad tira de lado este avión virando a fondo**, m/s²: la
   * velocidad por el ritmo de viraje, medida en los virajes del circuito con
   * **la inclinación pedida en su tope y el ala ya asentada**. Ver
   * `elArcoHastaElEje`.
   *
   * Hace falta medirlo porque no es el de la cuenta: con treinta grados
   * pedidos, el modelo completo sostiene veinticuatro o veinticinco —la
   * palanca de alabeo de este piloto es proporcional, y el ala con derrape
   * pide algo de alerón para no enderezarse—, y en Guyrami el viraje no es un
   * alabeo sino un ritmo que crece con la velocidad. Empieza con la cuenta
   * de veinticinco grados y aprende en cuanto vira.
   *
   * **Y con el ala asentada, no con el alerón en su tope** (H99). En el modelo
   * completo el alerón solo llega a su tope entrando y saliendo del viraje, con
   * el ala a medio camino: asentado en veinticuatro grados no le queda ni la
   * mitad. Se aprendía de los instantes en que el avión todavía no viraba, y
   * salía un radio de más y al azar: el JAZ 50, que vira en unos 400 m, lo
   * aprendía de 545 a 1.974 según la tirada —el JAZ 110, de 3.560 a 8.449 los
   * 1.330 suyos—. En el circuito de Cuatro Vientos, a 227 m y setenta nudos,
   * empezaba la final nada más entrar en la base, pedía seis grados de alabeo
   * todo el arco y llegaba a la puerta fuera del eje en 16 de 40 finales de la
   * mesa en Tukã y 5 de 40 en Taguató, hasta a 274 m.
   *
   * **En Guyrami se queda como estaba**: allí el alerón ya es la inclinación, y
   * con el ala asentada sigue en su tope todo el viraje. Con el tope de un
   * tercio de los de hélice cuenta desde quince grados, que es un radio de más
   * y del lado seguro; la mesa no vuela ese modelo, y sin medirlo no se toca.
   */
  let deLadoAFondo = 9.81 * Math.tan((25 * Math.PI) / 180);
  /**
   * Y el ritmo de viraje a fondo, rad/s: en Guyrami el viraje no es un alabeo
   * sino un ritmo, y lo que se mantiene al frenar es el ritmo, no lo que tira
   * de lado. Del radio se toma el mayor de los dos, que es el del lado seguro.
   */
  let giroAFondo = 0.08;
  /** Con cuánto se da el ala por asentada, rad/s: cuatro grados por segundo. */
  const ALA_ASENTADA = (4 * Math.PI) / 180;
  let trayectoriaAntes = null;
  let alabeoAntes = null;
  let alTopeAntes = false;
  /** Cuántas veces se ha medido, para el informe: un radio sin medidas es el de la cuenta. */
  let medidasDelViraje = 0;
  const medirElViraje = (s, paso) => {
    const v = Math.hypot(s.velocity.x, s.velocity.z);
    const tray = Math.atan2(s.velocity.x, -s.velocity.z);
    const alabeo = o.actitud?.().alabeo ?? 0;
    const aFondo =
      !s.onGround &&
      alabeoPedido !== null &&
      Math.abs(alabeoPedido) >= topeDeInclinacion - 0.01 &&
      alabeo * alabeoPedido > 0 &&
      Math.abs(alabeo) > 0.6 * topeDeInclinacion;
    const asentada =
      alabeoAntes !== null && paso > 0 && Math.abs(alabeo - alabeoAntes) / paso < ALA_ASENTADA;
    const alTope = !s.onGround && Math.abs(c.aileron) >= topeDeAleronEnVuelo - 0.01;
    const seMide = SENCILLO ? alTope && alTopeAntes : aFondo && asentada;
    if (seMide && trayectoriaAntes !== null && paso > 0.05 && v > 20) {
      /*
       * Y a los treinta grados de la base, que es donde se usa: los virajes
       * de antes se vuelan a veinticinco, y sostienen la misma parte de ellos.
       */
      const aLaBase = SENCILLO
        ? 1
        : Math.tan(TOPE_DE_INCLINACION_EN_LA_BASE) / Math.tan(Math.abs(alabeoPedido));
      const giro = (Math.abs(error(tray, trayectoriaAntes)) / paso) * aLaBase;
      // Despacio hacia lo medido: un viraje entero son decenas de muestras.
      deLadoAFondo += (giro * v - deLadoAFondo) * 0.15;
      giroAFondo += (giro - giroAFondo) * 0.15;
      medidasDelViraje++;
    }
    trayectoriaAntes = tray;
    alabeoAntes = alabeo;
    alTopeAntes = alTope;
  };
  /**
   * **El viraje a final se planea con la mitad de lo que el avión sostiene**
   * (H99), y es un margen dicho y no uno que salga de medir mal: el radio
   * aprendido con el alerón en su tope era, de media, el doble del de verdad, y
   * los reactores vivían de ese doble. Con el de verdad a secas, el JAZ 90
   * llegaba a la puerta fuera del eje en 4 de 20 finales de la mesa en Taguató y
   * en 9 de 20 en Tukã: sin sitio para la captura. Con el doble, los siete
   * aviones quedan como estaban, y el JAZ 50 en el circuito de 227 m pasa de
   * 10 de 25 fuera a ninguna. Es un arco de doce a quince grados, el de una
   * base bien volada: quedan otros tantos para apretar si hace falta. En
   * Guyrami, sin él: el radio de allí ya lo lleva puesto.
   */
  const MARGEN_DEL_VIRAJE = SENCILLO ? 1 : 2;
  /**
   * **El arco que queda hasta el eje de la final**: cuánto se acerca al eje
   * virando a fondo desde aquí hasta quedar alineado, `R·(1−cos θ)`, y lo que
   * falta de verdad. Con el radio medido y su margen. `null` si no se va hacia
   * el eje.
   */
  const elArcoHastaElEje = (s) => {
    const r = pistaAhora();
    const hp = (r.heading * Math.PI) / 180;
    const e = desvio(s);
    // Hacia dónde se mueve de lado: lo que crece `desvio` por segundo.
    const deLado = s.velocity.x * Math.cos(hp) + s.velocity.z * Math.sin(hp);
    const theta = Math.abs(error(Math.atan2(s.velocity.x, -s.velocity.z), hp));
    const v = Math.hypot(s.velocity.x, s.velocity.z);
    const radio =
      MARGEN_DEL_VIRAJE *
      Math.max((v * v) / Math.max(1, deLadoAFondo), v / Math.max(0.01, giroAFondo));
    return {
      hacia: e * deLado < 0,
      theta,
      falta: Math.abs(e),
      // Y un segundo de margen, lo que tarda en entrar el alabeo.
      arco: radio * (1 - Math.cos(theta)) + v * Math.sin(theta),
      rumbo: hp,
      radio,
    };
  };
  const llegaAlEjeVirando = (s) => {
    const a = elArcoHastaElEje(s);
    /*
     * Ya en la base, recta o en diagonal: desde el viento en cola —ciento
     * ochenta grados—, la base es la del circuito. La del JAZ 120 en Los
     * Rodeos sale en diagonal, a 111°, porque la base va derecha al vértice.
     */
    if (!a.hacia || a.theta > (150 * Math.PI) / 180) return false;
    return a.falta <= a.arco;
  };
  /** A qué vértice del circuito se va ahora. Ver la etapa «subir». */
  let aDonde = 1;
  /** Si se está recuperando la velocidad de maniobra en el circuito. Ver `recuperaLaVelocidad`. */
  let recuperando = false;
  /** Si ya se viró al circuito por encima de `SEGURO_PARA_GIRAR`: desde ahí no se vuelve al rumbo de salida. */
  let yaEnElCircuito = false;
  let tocaDichas = 0;
  const cuandoDijoToca = [];
  let queLaTapo = "";
  /** Lo más bajo que se llegó a estar sobre la pista, volando, y con qué. */
  let mejorAltura = Infinity;
  let mejorVertical = 0;
  let mejorFase = "";

  /** Cada cuánto mira el piloto lo que pasa, en segundos **de juego**. */
  const PASO = 0.1;
  /*
   * **Y el reloj del juego va más deprisa que el de la pared.**
   *
   * Un vuelo entero son unos ocho minutos de reloj, y esto se corre por siete
   * escenarios: casi dos horas por barrido, que es tanto como no tenerlo —«no
   * puede ser que yo tenga que estar media hora entre prueba, grabación,
   * comprobar que el fallo todavía está»—. Acelerado, el mismo vuelo cabe en
   * un minuto largo.
   *
   * El juego dice lo que pudo poner, que puede no ser lo pedido: hay tope, y
   * por buenos motivos. Ver `Game.acelerar`.
   */
  const veces = o.acelerar?.(vecesPedidas) ?? 1;
  /*
   * **Y el reloj baja en la carrera de despegue.**
   *
   * A doce, la carrera de una avioneta —doscientos veinticinco metros, diez
   * segundos— cabe en un fotograma, y entre V1 y Vr no hay ninguno: el banco
   * no puede ver lo que pasa ahí. Daba «no canta V1» con aviones que sí la
   * cantan, y daba una cosa distinta en cada tirada según dónde cayera el
   * muestreo. Una regla de medir que no resuelve lo que mide no mide.
   */
  let relojAhora = veces;
  const relojPara = (fase) => {
    /*
     * **Desde el punto de espera, no desde «alineando».**
     *
     * Si se espera a que la fase sea de despegue para bajar el reloj, ya es
     * tarde: a doce, la carrera de una avioneta cabe en un fotograma y **no cae
     * ni un muestreo dentro**, así que el banco no veía ninguna de las tres
     * fases y decía «no canta V1» donde sí la canta. En Pettirossi, además, se
     * sale con back-taxi, y ese medio minuto también hay que verlo.
     */
    /*
     * **Y a uno, no a dos: es la ventana más hablada del vuelo, y la voz va
     * en reloj de pared.**
     *
     * Las fases corren con el reloj del juego y las frases duran lo que
     * duran. A dos, de la verde al V1 había diecinueve segundos de pared, y
     * de Taguató para arriba la torre dice en ella dieciocho y pico —«pista
     * uno dos, autorizado a despegar» y detrás la fraseología con el viento,
     * diez segundos y medio ella sola—: no cabía nada más. Medido al juntar
     * las voces y el radar, en Los Rodeos con el JAZ 90 y Taguató: la boca
     * hablando sin parar de los 33,7 a los 56,5 s y, detrás de la torre, se
     * cayeron sin sonar la fase de autorizado, la de despegando, el V1 de la
     * instructora y «tripulación, sentados para el despegue» de Jazlyn. Se
     * leyó como una cola parada. A uno, que es como se juega, esa ventana
     * dura el doble. Es la trampa de siempre de este banco: el reloj
     * acelerado comprime el juego y no el habla.
     */
    /*
     * **Y donde hay megafonía, también el rodaje de salida.** Es la ventana
     * de Jazlyn —el crosscheck y la bienvenida—, y a ×3 el rodaje de Gran
     * Canaria cabía en veintiún segundos de pared: la bienvenida se quedaba
     * detrás de la torre y se retiraba al empezar la carrera. **Y el de
     * llegada**, de dejar la pista al puesto: con los anuncios de la llegada
     * ocupando la ventana entera, la lista de después del aterrizaje no leía
     * ningún punto y la frecuencia de allí no hablaba nunca. Las fases que
     * van a uno están en `scripts/reloj-del-banco.mjs`, con su prueba.
     */
    /*
     * **Y mientras tu permiso para aterrizar tenga algo por sonar.** Es la
     * misma trampa en la final: a ×3 el avión baja el triple mientras la
     * torre habla, y la altura a la que se oye sale comprimida. La lámpara en
     * castellano y su fraseología con el viento son quince segundos de pared,
     * que a ×3 eran cuarenta y cinco de juego y ciento y pico metros de senda:
     * el «cleared to land a 19 m» que daba este banco era eso. Pedido y hasta
     * que la fraseología empieza, a uno; después, a lo de siempre. Ver
     * `permisoPorOir` en `src/dev/sondas.ts`.
     */
    /*
     * **Y mientras espere turno algo que solo retira el juego**: las aves, el
     * tráfico, la fase. No caducan con el reloj de la boca, que es el de
     * pared: se caen cuando dejan de ser verdad, y eso va con el del juego.
     * A doce, «torre.canario.aves» esperó ciento un segundos de juego en el
     * viento en cola de Los Rodeos —ocho de pared, con la boca hablando— y se
     * retiró al quedar las aves detrás: el banco lo contaba como mudo y
     * jugando tenía minuto y medio para sonar. Ver `algoPorOir` en
     * `src/dev/sondas.ts`.
     */
    const quiere =
      aTiempoReal.includes(fase) || o.permisoPorOir?.() || o.algoPorOir?.()
        ? 1
        : veces;
    if (quiere !== relojAhora) {
      relojAhora = quiere;
      o.acelerar?.(quiere);
    }
  };
  /*
   * Veinte minutos **de vuelo**. Un vuelo entero son unos ocho; el resto es
   * margen para que, cuando algo falle, se vea **dónde** se quedó parado.
   *
   * Eran quince y se quedaron cortos el día que el banco empezó a volar los
   * back-taxi de verdad: en Pettirossi la plataforma cae junto a la cabecera
   * contraria, así que hay que rodar mil doscientos metros por la propia pista
   * antes de despegar, y eso son dos minutos largos que antes el banco se
   * saltaba yendo al campo. Un vuelo que tarda más porque **hace más** no es un
   * vuelo que falle.
   */
  /*
   * **Y treinta minutos, no veinte, porque una frustrada es un circuito más.**
   *
   * Con veinte, un vuelo con **dos** frustradas no cabía: la torre manda
   * irse al aire, se da otra vuelta al circuito —doscientos y pico segundos—
   * y el presupuesto se acaba con el avión todavía volando. Medido, el mismo
   * banco tres veces seguidas: con cero y con una frustrada, 22 de 22; con
   * dos, ocho fallos de golpe.
   *
   * Y esos ocho fallos no eran ocho cosas rotas: eran **una**, contada ocho
   * veces, porque todo lo que se mide después de aterrizar falla cuando no se
   * llega a aterrizar. Costó dos investigaciones en falso — una de ellas
   * culpándome de haber editado el código mientras el banco volaba. Un
   * instrumento que reporta su propio reloj agotado como ocho defectos manda a
   * buscar fantasmas. Ver `seQuedoSinTiempo`.
   *
   * Frustrar es parte del vuelo y está en la lección; un vuelo que tarda más
   * porque **hace más** no es un vuelo que falle.
   *
   * Y con `OGA_RUTA`, una hora: el trayecto entero va a tiempo real.
   */
  const TOPE = rutaPedida ? 3600 : 1800;
  /*
   * **Y con la segunda frustrada, un circuito más de verdad** (H68).
   *
   * Los treinta minutos se pusieron para que cupieran dos, y con el avión más
   * lento a tiempo real no caben: el JAZ 20 en Taguató, en Los Rodeos, con la
   * pista ocupada y otra frustrada que no se había puesto, tocó a los 1517 s
   * y a los 1800 rodaba a cien metros de su puesto. Sin frustradas ese vuelo
   * acaba en 968 s, y cada circuito son unos 430; el puesto queda junto a la
   * cabecera y la salida de la pista, al final de ella. Así que desde la
   * segunda, diez minutos más, y no más que eso: si con eso no cabe, es otra
   * pregunta, y el parte la dice.
   */
  const CIRCUITO_DE_MAS = 600;
  const frustradasHastaAhora = () =>
    frustradasPorLaPista +
    frustradasPorTuSalida +
    frustradasPorElJuego +
    frustradasPorLaToma +
    frustradasPorLaPuerta;
  const tope = () => TOPE + (frustradasHastaAhora() >= 2 ? CIRCUITO_DE_MAS : 0);
  /*
   * Y el tiempo se lee del juego, no se cuenta por vueltas.
   *
   * Antes era `i * PASO`: «cien milisegundos por vuelta, luego esto son doce
   * segundos». Es mentira en cuanto la máquina va cargada —seis pestañas de
   * Chrome, que es como se pasa un barrido entero— y con el reloj acelerado
   * lo es del todo. Todo lo que este banco mide son **duraciones** —cuánto se
   * rueda, cuánto tiempo estuvo muda la pantalla, cuánto sin raya—, así que
   * medirlas con un reloj que miente es no medirlas.
   */
  /**
   * Cuánto flotaba el avión sobre el suelo antes de moverse, m.
   *
   * **Contra el suelo que se ve**, no contra `o.suelo`. Se medía contra el
   * mapa de alturas, que en un aeródromo está treinta y cinco centímetros por
   * debajo del asfalto dibujado —ver `mapa-del-pavimento.ts`—, y como el
   * modelo de vuelo apoyaba las ruedas justo ahí, esto daba cero mientras la
   * flota entera rodaba con el tren metido en la pista. Medía una superficie
   * contra sí misma. Ahora es el punto más bajo del avión contra lo que haya
   * dibujado debajo de él, como en `verificar-ruedas.mjs`.
   */
  const alPrincipioFlotaba = await (async () => {
    const g = o.aeronave?.().grupo;
    if (!g) return null;
    const { Raycaster, Vector3 } = await import(
      "/node_modules/three/build/three.module.js"
    );
    g.updateWorldMatrix(true, true);
    const visible = (n) => {
      for (let p = n; p; p = p.parent) if (!p.visible) return false;
      return true;
    };
    let bajo = null;
    const v = new Vector3();
    g.traverse((n) => {
      const pos = n.geometry?.attributes?.position;
      if (!n.isMesh || !pos || !visible(n)) return;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(n.matrixWorld);
        if (!bajo || v.y < bajo.y) bajo = v.clone();
      }
    });
    if (!bajo) return null;
    const rayo = new Raycaster(
      new Vector3(bajo.x, bajo.y + 30, bajo.z),
      new Vector3(0, -1, 0),
    );
    /*
     * Lo que no es suelo: lo que se pinta encima sin serlo —la raya verde,
     * la sombra, las luces, los aros—, lo que anda por ahí, y **la pintura**,
     * que va dos centímetros sobre el asfalto (`PINTURA_ALTURA`) y lo que se
     * mide aquí es el asfalto. Y el agua de casa, que
     * sobre el campo de llegada no se dibuja —su orilla lo tapa— y el rayo
     * sí la encuentra.
     *
     * **Y el tractor del remolque** (`remolque`), que tampoco es suelo: en un
     * puesto de contacto el avión empieza enganchado, y desde que el tractor
     * coge la rueda de morro de verdad (H20c, ADR 0025) su cuna está justo
     * debajo de ella. El rayo daba en la pala, 24 cm sobre el asfalto, y el
     * banco contaba «hundido 0,23 m» un avión que tenía las ruedas en su
     * sitio. Por eso se dice además contra qué se midió.
     */
    const NO_ES_SUELO =
      /plan-de-vuelo|ruta|sombra|luces|balizas|aros|senda|cielo|nubes|lluvia|sigueme|senalero|trafico|remolque|amarillo|pintura|designador|letreros|marcas|puntos-de-mira|cabeceras|helipuertos|agua/;
    for (const h of rayo.intersectObjects(o.escena().children, true)) {
      if (!h.object.isMesh || h.object.isInstancedMesh || !visible(h.object))
        continue;
      let nombres = "";
      let deAvion = false;
      for (let p = h.object; p; p = p.parent) {
        if (p === g) deAvion = true;
        nombres += `${p.name}<`;
      }
      if (deAvion || NO_ES_SUELO.test(nombres)) continue;
      return {
        d: +(bajo.y - h.point.y).toFixed(2),
        sobre: nombres.split("<").filter(Boolean).slice(0, 2).join("<") || "sin nombre",
      };
    }
    return null;
  })();

  /*
   * **Y un segundo tope, éste de reloj de pared, porque el de arriba no basta.**
   *
   * El presupuesto se mide en segundos **de juego**, y eso está bien pensado:
   * todo lo que mide este banco son duraciones, y contarlas por vueltas miente
   * en cuanto la máquina va cargada. Pero tiene un agujero que se tragó media
   * tarde: **si el reloj del juego deja de avanzar, `t` no crece y el bucle no
   * tiene salida.** Playwright no le pone tope a un `evaluate`, así que el
   * banco se queda esperando para siempre, sin imprimir una sola línea.
   *
   * Medido en Guaraní, con el reloj a ×4: treinta minutos de pared, cero
   * líneas de salida y un `timeout` externo teniendo que matarlo. En el
   * barrido eso sale como «sin parte», que es justo lo que se arregló esta
   * madrugada para el arranque — y aquí volvía por la puerta de atrás.
   *
   * Es la avería de siempre en esta casa: **dos relojes cruzados**. La cura no
   * es cambiar el presupuesto de reloj —el de juego es el correcto para lo que
   * mide— sino ponerle al lado un tope del otro reloj, generoso, que solo se
   * agota cuando algo va mal de verdad. El doble de lo que el vuelo puede
   * tardar legítimamente a la velocidad que el juego dice que va.
   */
  const paredEmpezo = Date.now();
  /*
   * **Pero «el doble de lo que dice el juego» cortaba tiradas sanas.** Era
   * `max(180, TOPE / veces · 2)`: trescientos segundos de pared a ×12, como si
   * el juego fuera siempre a lo que pide. No va: con la máquina sola da ×4, y
   * con otros bancos al lado, ×2,4 o ×2,9 —medido el 12-11-2026, tres vuelos
   * enteros de Los Rodeos cortados así, uno ya rodando de vuelta—. Y en los
   * aviones con megafonía la tierra va a tiempo real —ver `fasesATiempoReal`—,
   * así que el JAZ 90 gastaba en el puesto los trescientos segundos enteros.
   *
   * Lo que este tope tenía que cazar son dos cosas, y se cazan cada una con
   * su medida, sin suponer a qué va la máquina:
   *
   * - **El reloj del juego parado**: si en un minuto de pared el juego no
   *   avanza un segundo, no hay nada que esperar. Ver `RELOJ_PARADO`.
   * - **Un vuelo atascado**: en tierra, sin moverse dos metros ni cambiar de
   *   fase en cinco minutos de juego. Dice en qué fase. Ver `ATASCADO`.
   *
   * Y por si las dos fallan, uno de último recurso: el presupuesto entero a
   * tiempo real y diez minutos más, que un vuelo sano nunca gasta.
   */
  /** Cuánto de pared sin que avance el reloj del juego se tolera, ms. */
  const RELOJ_PARADO = 60 * 1000;
  /**
   * Cuánto se tolera en tierra sin moverse ni cambiar de fase, s a tiempo
   * real: los de juego, con la voz contada a su ritmo de pared (ver el
   * atasco, más abajo).
   *
   * Cinco minutos: la espera legítima más larga en tierra es la roja, que sin
   * nadie delante tiene ciento setenta segundos —ver «ninguna roja dura más
   * de lo que dura de verdad»—, y la de los toboganes en el puesto, sesenta.
   *
   * **Con fila, lo que la fila añade a la roja se añade aquí**: noventa por
   * cada uno de delante y los dos minutos de estela. Con cinco minutos justos
   * el vuelo se cortaba a los 300 s en una roja que se permite de 380, y en
   * La Palma a la vez que al de delante le daban el despegue: no se llegaba a
   * saber cuánto dura.
   */
  const ATASCADO = 300;
  const atascadoCon = () => ATASCADO + 90 * fila.maxDelante + (fila.estela ? 120 : 0);
  const TOPE_DE_PARED = () => (tope() + 600) * 1000;
  let seQuedoSinPared = false;
  /** Por qué se cortó: `reloj`, `atascado` o `pared`. */
  let porQueSeCorto = null;
  /** La tarjeta del tiempo, si salió sola y se contestó. Ver el bucle. */
  let parteQueSalio = null;
  /** El panel que tenía el mundo parado, si fue eso lo que paró el reloj. */
  let panelQueParo = null;
  /** Dónde se quedó, si se quedó atascado. */
  let atascadoEn = null;
  let relojVivo = { pared: paredEmpezo, juego: o.reloj() };
  let quietoDesde = null;
  /** Lo que de esa quietud fue con la boca hablando, s de juego y de pared, y la última muestra. Ver `ATASCADO`. */
  let quietoVoz = { juego: 0, pared: 0 };
  let quietoMuestra = null;

  /** La última altura a la que el piloto creía que tenía que ir, m. */
  let ultimoAltoQueToca = null;
  /** Traza de la subida: qué se pidió y qué hizo el avión. */
  const subida = [];
  /**
   * **Y la de la final**, un renglón por segundo de juego de la entrada en
   * final a la toma: senda, eje, velocidad y mandos. La de la subida se
   * acaba a los ciento diez renglones, antes de la puerta, y lo que se quiere
   * ver de una final mal llegada es justo lo de después. Se imprime con
   * `OGA_TRAZA_FINAL`.
   */
  const trazaDeLaFinal = [];
  let ultimoRenglonDeLaFinal = -Infinity;

  /*
   * **La línea de tiempo del trayecto**, con `OGA_RUTA`: un renglón por
   * segundo de juego con la fase, la altura, a cuánto de cada campo, si es
   * fase de trabajo —la cabina estéril de `lo-que-se-ve.ts`— y lo que se ve
   * por la ventanilla del pasaje. Quién habla se cruza después con el oído.
   */
  const lineaDeRuta = [];
  let muestraDeRuta = -Infinity;
  let ultimoMirado = -Infinity;
  const deLaVentanilla = rutaPedida ? await import("/src/world/hitos.ts") : null;
  const delMomento = rutaPedida ? await import("/src/flight/lo-que-se-ve.ts") : null;
  const apuntarLaRuta = async (s, fase, t) => {
    const j = o.juegoParaTrazas();
    const m = j.momentoDeMirar();
    const plan = o.planDeVuelo?.();
    const renglon = {
      pared: performance.now() / 1000,
      t: +t.toFixed(1),
      fase,
      etapa,
      alto: Math.round(m.sobreElCampo),
      msl: Math.round(s.position.y),
      vs: +s.verticalSpeed.toFixed(1),
      alCampo: Math.round(m.alCampo),
      bajando: !!plan?.bajando,
      crucero: Math.round(j.navegacion?.cruceroPlaneado ?? 0),
      trabajo: delMomento ? delMomento.enFaseDeTrabajo(m) : null,
      seVe: null,
    };
    /*
     * Lo que se ve, cada diez segundos: lo que `queSeVe` daría por la
     * ventanilla del pasaje si no se hubiera dicho nada todavía, uno tras
     * otro hasta que no quede nada a la vista.
     */
    if (deLaVentanilla && t - ultimoMirado >= 10 && !s.onGround) {
      ultimoMirado = t;
      const v = j.ventanilla;
      const vistos = new Set();
      const lista = [];
      for (let k = 0; k < 6; k++) {
        const mirada = deLaVentanilla.queSeVe(
          v.hitos,
          { x: m.x, z: m.z, rumbo: m.rumbo, y: m.altitud },
          vistos,
          v.suelo,
          v.capa,
          deLaVentanilla.CAMPO_DEL_PASAJE,
        );
        if (!mirada) break;
        vistos.add(mirada.hito.nombre);
        lista.push(`${mirada.hito.nombre} (${mirada.lado})`);
      }
      renglon.seVe = lista;
    }
    lineaDeRuta.push(renglon);
  };

  const empezo = o.reloj();
  let leidoAntes = empezo;
  let t = 0;
  let i = 0;
  for (; t < tope(); i++) {
    await new Promise((r) => setTimeout(r, (PASO / veces) * 1000));
    const ahoraDePared = Date.now();
    if (ahoraDePared - paredEmpezo > TOPE_DE_PARED()) {
      seQuedoSinPared = true;
      porQueSeCorto = "pared";
      break;
    }
    const ahora = o.reloj();
    /*
     * **Y la tarjeta del tiempo, si sale sola.** Cuando el tiempo de hoy pasa
     * de lo que admite el avión, el juego la abre a los dos segundos y medio
     * en el puesto —«mirar si hoy se sale no es opcional»— y, como todo panel
     * que congela, para el mundo hasta que se decide. El banco no la conocía:
     * el JAZ 25 en Tenerife Norte, con el 040/12 del banco —casi doce nudos
     * de cruzado contra los diez de su norma—, se quedaba con el reloj parado
     * en el puesto y el parte decía «el reloj del juego se paró», que es otra
     * avería. Aquí se sale igual, que es lo que deja medir el vuelo, y el
     * parte lo dice con sus motivos; con `OGA_METAR` se vuela con otro tiempo.
     */
    if (parteQueSalio === null) {
      const salgo = document.querySelector('[data-parte-accion="salir-igual"]');
      if (salgo && salgo.getClientRects().length > 0 && o.antesDeVolar().salir === false) {
        parteQueSalio = {
          t: +t.toFixed(1),
          motivos: (o.antesDeVolar().motivos ?? []).map((m) => `${m.motivo} en la ${m.papel}`),
        };
        salgo.click();
        relojVivo = { pared: ahoraDePared, juego: ahora };
      }
    }
    // Ver `RELOJ_PARADO`: el reloj del juego, vivo si avanza un segundo.
    if (ahora - relojVivo.juego >= 1) relojVivo = { pared: ahoraDePared, juego: ahora };
    else if (ahoraDePared - relojVivo.pared > RELOJ_PARADO) {
      seQuedoSinPared = true;
      porQueSeCorto = "reloj";
      // Y qué lo tenía parado, si era un panel: sin eso, «se paró» no dice nada.
      const j = o.juegoParaTrazas();
      panelQueParo = j.partida.congeladaPor("panel")
        ? [...document.querySelectorAll(".concha")]
            .filter((c) => c.getClientRects().length > 0)
            .map((c) => [...c.classList].filter((k) => k.startsWith("concha--")).join(" "))
            .join(", ") || "uno sin nombre"
        : null;
      break;
    }
    /** Lo que ha pasado de verdad desde la muestra anterior. */
    const paso = ahora - leidoAntes;
    leidoAntes = ahora;
    t = ahora - empezo;
    const s = o.estado();
    const fase = o.fase();
    /*
     * **El aire de la ladera** (H246), medido en el juego: cada medio segundo en el aire, lo que sube el viento de
     * ladera, la brisa y la altura, para el recuento del final. Ver `flight/ladera.ts`.
     */
    if (!s.onGround && o.ladera) {
      const l = (globalThis.__laderaDelBanco ??= { muestras: [], ultimo: -Infinity });
      if (t - l.ultimo >= 0.5) {
        l.ultimo = t;
        const a = o.ladera();
        l.muestras.push({
          t: +t.toFixed(1),
          fase,
          x: Math.round(s.position.x),
          z: Math.round(s.position.z),
          alto: Math.round(s.heightAboveGround),
          sube: +a.subeAhora.toFixed(2),
          brisa: +a.brisa.y.toFixed(2),
          cotas: a.cotas,
        });
      }
    }
    /*
     * **El del banco** (H152): se le sienta si no se pudo al empezar, se le saca a su hora, y desde entonces se
     * apunta cada segundo dónde está él, si empuja, dónde estás tú, lo que te queda de raya, dónde se corta, la
     * barra roja y el coche. Ver `TRAFICO_PEDIDO`.
     */
    if (delBanco?.puesto) {
      if (delBanco.m === null && !s.onGround) {
        delBanco.m = o.sentarTrafico?.(delBanco.tipo, delBanco.puesto) ?? "nadie";
        delBanco.sentado = +t.toFixed(0);
      }
      if (delBanco.m && delBanco.m !== "nadie" && delBanco.sacado === null) {
        if (delBanco.dejoLaPista === null && fase === "a-plataforma") delBanco.dejoLaPista = +t.toFixed(0);
        const ya =
          delBanco.sale === "al-empezar" ||
          (delBanco.dejoLaPista !== null && t - delBanco.dejoLaPista >= Number(delBanco.sale));
        if (ya && o.sacarDelPuesto?.(delBanco.m)) delBanco.sacado = +t.toFixed(0);
      }
      const ultima = delBanco.muestras.at(-1);
      if (delBanco.sacado !== null && (!ultima || t - ultima.t >= 1)) {
        const q = (o.trafico?.() ?? []).find((x) => x.matricula === delBanco.m);
        const empuja = (o.traficoTramos?.() ?? []).some((x) => x.matricula === delBanco.m && x.empuja);
        // La barra roja la pinta el plan de rodaje en su grupo, con su nombre: ver `barraDeParada` en `plan-de-vuelo.ts`.
        const barra = o.escena?.()?.getObjectByName("barra-de-parada") ?? null;
        const r = o.rodajeAsi?.();
        const m = {
          t: +t.toFixed(0),
          fase,
          x: Math.round(s.position.x),
          z: Math.round(s.position.z),
          vel: +(s.groundSpeed ?? 0).toFixed(1),
          queda: r?.restante ?? null,
          corta: o.paradaDeTuRaya?.() ?? null,
          barra: barra?.visible ? "puesta" : null,
          coche: o.adelantoDelCoche?.() ?? null,
          empuja,
          el: q ? { x: Math.round(q.x), z: Math.round(q.z), rumbo: Math.round(q.rumbo) } : null,
        };
        delBanco.muestras.push(m);
        delBanco.estado = `${empuja ? "empuja" : q ? "suelto" : "fuera"}-${fase}-${m.vel < 0.3 ? "parado" : "rueda"}`;
      }
    }
    /*
     * Ver `ATASCADO`: en tierra, quieto y en la misma fase.
     *
     * **Y con la voz a su ritmo, como la roja** (ver `rojaVozJuego`): mientras
     * suena una frase el juego sigue a la velocidad del banco, y la frase dura
     * lo que dura en la pared; la torre, que habla de una en una, se queda
     * callada en juego ocho veces más de lo que se quedaría a tiempo real. En
     * la fila de La Palma (tramo de la tanda 35), 510 s de juego en la roja con
     * 340 de voz que fueron 42 de pared: 212 s a tiempo real, de 380 que se
     * permiten, y el banco cortó el vuelo por atascado.
     */
    const paredAhora = performance.now() / 1000;
    if (
      !s.onGround ||
      etapa === "apagar" ||
      !quietoDesde ||
      quietoDesde.fase !== fase ||
      Math.hypot(s.position.x - quietoDesde.x, s.position.z - quietoDesde.z) > 2
    ) {
      quietoDesde = { t, x: s.position.x, z: s.position.z, fase };
      quietoVoz = { juego: 0, pared: 0 };
    } else {
      if (quietoMuestra && o.bocaAhora?.()?.ocupada) {
        quietoVoz.juego += Math.max(0, t - quietoMuestra.t);
        quietoVoz.pared += Math.max(0, paredAhora - quietoMuestra.pared);
      }
      const aUnoPorUno = t - quietoDesde.t - quietoVoz.juego + quietoVoz.pared;
      if (aUnoPorUno > atascadoCon()) {
        seQuedoSinPared = true;
        porQueSeCorto = "atascado";
        atascadoEn = {
          fase,
          etapa,
          segundos: Math.round(t - quietoDesde.t),
          aUnoPorUno: Math.round(aUnoPorUno),
          t: Math.round(t),
        };
        break;
      }
    }
    quietoMuestra = { t, pared: paredAhora };
    if (rutaPedida && t - muestraDeRuta >= 1) {
      muestraDeRuta = t;
      await apuntarLaRuta(s, fase, t);
    }
    if (filaAlLlegar) {
      const tu = o.estado();
      const cota = o.cotaDePistaDeAhora?.(tu.position.x, tu.position.z) ?? 0;
      for (const a of o.trafico?.() ?? []) {
        if (a.matricula === filaAlLlegar) rodoElDeLlegar = true;
        if (a.y - cota > 5 || a.enLaPista) {
          paradosDesde.delete(a.matricula);
          continue;
        }
        const antes = paradosDesde.get(a.matricula);
        if (!antes || Math.hypot(a.x - antes.x, a.z - antes.z) > 0.3)
          paradosDesde.set(a.matricula, { x: a.x, z: a.z, t });
        const quieto = t - (paradosDesde.get(a.matricula)?.t ?? t);
        const d = Math.hypot(a.x - tu.position.x, a.z - tu.position.z);
        if (
          (fase === "abandonando" || fase === "a-plataforma") &&
          tu.groundSpeed > 0.5 &&
          quieto > 3 &&
          d < 25 &&
          !paradoEnTuCalle
        )
          paradoEnTuCalle = `${a.matricula} parado ${quieto.toFixed(0)} s a ${d.toFixed(1)} m de ti en «${fase}», a los ${t.toFixed(0)} s`;
      }
    }
    medirElViraje(s, paso);
    // La senda del automático solo vale en la final de un reactor, y se
    // vuelve a poner en cada vuelta mientras dure. Ver `volarLaSenda`.
    senda = null;
    if (fase === "aterrizado" && ruedasAlAterrizar === null)
      ruedasAlAterrizar = {
        t: +t.toFixed(1),
        tocando: s.onGround,
        ruedas: +(s.heightAboveGround - (o.avion?.()?.tren ?? 0)).toFixed(1),
      };
    /*
     * La traza se toma en dos ventanas: la subida —los primeros cuarenta y
     * cinco— y la aproximación, que es donde falla ahora el reactor. Con una
     * sola ventana al principio, lo que pasa en final no se veía nunca.
     */
    const enFinal = /final|aterriz|frustr/.test(fase) || etapa === "final";
    {
      /*
       * Tuya es su fase **y que no seas el número dos**: detrás de uno que
       * aterriza antes, la final es tuya pero la pista todavía es suya. Ver
       * `numeroDos` en `game.ts`.
       */
      const tuya = o.pistaEsTuya ? o.pistaEsTuya() : PISTA_TUYA.has(fase);
      if (!tuya) yaTeLaDieron = false;
      /*
       * **Menos el que aterriza delante con la condicional** (H115): la torre
       * te deja entrar y alinearte detrás de él, que sigue con su permiso y
       * encima de la pista hasta dejarla. Es lo que dice la norma, no la pista
       * de dos; que vaya siempre por delante de ti se mira aparte, en
       * `condicionalPorDetras`.
       */
      const detras = o.detrasDe?.() ?? null;
      const otros = tuya ? (o.pistaDeLosDemas?.() ?? []).filter((x) => x.matricula !== detras) : [];
      if (otros.length) {
        pistaDeOtros++;
        pistaDeOtrosDonde ??= `${t.toFixed(0)} s en «${fase}»: ${otros
          .map((x) => `${x.matricula} ${x.orden}`)
          .join(", ")}`;
      }
      if (tuya && pistaAhora()) {
        const p = pistaAhora();
        const rumbo = (p.heading * Math.PI) / 180;
        const fx = Math.sin(rumbo);
        const fz = -Math.cos(rumbo);
        const cota = o.cotaDePistaDeAhora?.(p.x, p.z) ?? 0;
        for (const a of o.trafico?.() ?? []) {
          if (!a.llegando || a.matricula === detras) continue;
          const along = (a.x - p.x) * fx + (a.z - p.z) * fz;
          const across = Math.abs(-(a.x - p.x) * fz + (a.z - p.z) * fx);
          if (
            across < 30 &&
            along > -p.length / 2 - 1500 &&
            along < p.length / 2 &&
            a.y - cota < 30
          ) {
            bajandoATuPista++;
            bajandoATuPistaDonde ??= `${t.toFixed(0)} s en «${fase}»: ${a.matricula} a ${Math.round(a.y - cota)} m, ${Math.round(along + p.length / 2)} m del umbral${a.conPermiso ? "" : ", sin permiso"}`;
          }
        }
      }
      /*
       * **Y por debajo de la altura de decisión, con alguien en tu pista, al
       * aire.** Se mira el asfalto, no lo que el juego cree: un avión en
       * tierra dentro del rectángulo de tu pista —su largo y su ancho con
       * margen de ala—. Si está y no hay orden de irse, es lo que vio Enrique
       * en Gran Canaria: «tengo un avión en la pista y nadie me dice que
       * frustre». Diez metros por debajo de los sesenta para que la orden
       * tenga su fotograma, y el más cercano en el costado se apunta también:
       * en las paralelas dice si estaba en la de al lado.
       */
      /*
       * **Y se pone con tu permiso en vigor y la pista vacía** (H68), que es
       * el caso que se quiere ver: alguien que entra después de tu «cleared
       * to land». Se miraba si había sonado alguno en todo el vuelo, y con la
       * torre reteniéndolo por otro que salía se puso igual: en Los Rodeos, el
       * JAZ 20 en su segunda final sin permiso —uno que había sonado en el
       * ascenso de la frustrada anterior— y una avioneta despegada sobre el
       * asfalto, a 197 m y sin haber pasado el final de la pista. El banco
       * metió al turbohélice detrás de ella y él mismo contó «dos encima de la
       * pista» con quien juega en final: eso no lo hace ninguna torre, y no
       * lo hizo el juego.
       */
      // Dado y sonando ya cuenta: lo que se pone es después de oírlo empezar.
      const tuPermisoEnVigor = ["oido", "sonando"].includes(o.sendaYPermiso?.()?.permiso);
      const pistaVacia = !(o.trafico?.() ?? []).some((a) => a.enLaPista);
      if (
        pistaOcupadaPedida &&
        pistaOcupadaPuesta === null &&
        etapa === "final" &&
        !s.onGround &&
        (!destino || enElDestino) &&
        tusAutorizaciones.length > 0 &&
        tuPermisoEnVigor &&
        pistaVacia &&
        alto(s) < 75 &&
        alto(s) > 62
      ) {
        o.traficoAnuncia?.("EC-PSO", "torre.clearedTakeoff");
        pistaOcupadaPuesta = `a los ${t.toFixed(0)} s, con el avión a ${Math.round(alto(s))} m`;
      }
      {
        /*
         * La historia de la ventanilla: cada vez que cambia, cuándo, en qué
         * etapa y con qué plan. Un «6.000 en la final» dice que pasó, no quién
         * la puso ni si el juego sabía que estaba en la final.
         */
        const j = o.juegoParaTrazas?.();
        const ahora = j?.ventanillaParaBanco?.pies ?? null;
        if (ahora !== ventanillaAntes) {
          const n = j?.navegacion;
          historiaDeLaVentanilla.push(
            `${t.toFixed(0)} s ${etapa} ${Math.round(alto(s))} m: ${ventanillaAntes}→${ahora}` +
              ` (plan ${n?.plan ? "sí" : "no"}, fijo ${n?.indice ?? "-"}, quedan ${Math.round(n?.progreso?.restante ?? -1)} m)`,
          );
          ventanillaAntes = ahora;
        }
      }
      {
        /*
         * **Y la ilustración de la historia de lo que se señala**: cuál sale, dónde y
         * cuándo se va. Sale mientras suena la historia y nada más; ver
         * `ui/ventana-de-historia.ts`.
         */
        const foto = o.historia?.() ?? null;
        if (foto?.sitio && foto.sitio !== fotoPuesta)
          fotosDeLaHistoria.push({ sitio: foto.sitio, donde: foto.donde, desde: t, hasta: null });
        if (fotoPuesta && foto?.sitio !== fotoPuesta) {
          const ultima = fotosDeLaHistoria.findLast((f) => f.sitio === fotoPuesta && f.hasta === null);
          if (ultima) ultima.hasta = t;
        }
        fotoPuesta = foto?.sitio ?? null;
      }
      if (etapa === "final" && !s.onGround && (!destino || enElDestino)) {
        const j = o.juegoParaTrazas?.();
        const pies = j?.ventanillaParaBanco?.pies ?? null;
        const alli = j?.navegacion?.alturaDelFinal ?? null;
        /*
         * Solo si el plan del juego acaba aquí. Una vuelta al campo del banco
         * se vuela con el plan del juego puesto hacia otro sitio —en Los
         * Rodeos, 160 km por delante y la ventanilla en la autorización de
         * subida—, y ese juego no sabe que se está aterrizando: no es la final
         * de Gando, es otra pregunta. Se dice que no se midió.
         */
        const quedan = j?.navegacion?.progreso?.restante ?? Infinity;
        if (pies !== null && alli !== null && quedan > 20000)
          ventanillaConOtroPlan ??= `${t.toFixed(0)} s: el plan del juego acaba ${Math.round(quedan / 1000)} km más allá`;
        else if (pies !== null && alli !== null) {
          ventanillaEnFinal = { pies, delFinal: Math.round(alli / 0.3048) };
          // Doscientos pies de holgura: el reglaje y el redondeo a cien.
          if (!j.pilotoPuesto && pies > alli / 0.3048 + 200)
            ventanillaQueSube ??= `${t.toFixed(0)} s a ${Math.round(alto(s))} m: ${pies} ft con el punto de final a ${Math.round(alli / 0.3048)}` +
              ` · el juego: plan ${j.navegacion.plan ? "sí" : "no"}, fijo ${j.navegacion.indice} de ${j.navegacion.plan?.fijos?.length ?? 0},` +
              ` quedan ${Math.round(j.navegacion.progreso?.restante ?? -1)} m, en la final ${j.navegacion.enLaFinal?.(j.lecturaDeRuta?.())}, fase ${j.faseDeAhora}` +
              ` · historia: ${historiaDeLaVentanilla.slice(-6).join(" | ")}`;
        }
      }
      if (etapa === "final" && !s.onGround && alto(s) < 50 && alto(s) > 2) {
        const p = pistaAhora();
        const rumbo = (p.heading * Math.PI) / 180;
        const fx = Math.sin(rumbo);
        const fz = -Math.cos(rumbo);
        const cota = o.cotaDePistaDeAhora?.(p.x, p.z) ?? 0;
        const orden = !!o.ordenDeFrustrar?.();
        /*
         * Con alguien en ella se puede seguir por debajo de la decisión si al
         * umbral va a estar libre (H96); lo que no puede ser es llegar a él. A
         * menos de cuatro segundos, o está libre o hay orden de irse. Ver
         * `LIBRE_ANTES_DEL_UMBRAL` en `src/world/trafico.ts`.
         */
        const tuAlong = (s.position.x - p.x) * fx + (s.position.z - p.z) * fz;
        const alUmbral =
          (-p.length / 2 + (p.desplazado ?? 0) - tuAlong) / Math.max(15, Math.hypot(s.velocity.x, s.velocity.z));
        for (const a of o.trafico?.() ?? []) {
          if (a.y - cota > 15) continue;
          const along = (a.x - p.x) * fx + (a.z - p.z) * fz;
          const across = -(a.x - p.x) * fz + (a.z - p.z) * fx;
          if (Math.abs(along) > p.length / 2) continue;
          const dentro = Math.abs(across) < (p.width ?? 45) / 2 + 10;
          const dentroDe = (o.traficoPorDentro?.() ?? []).find(
            (d) => d.matricula === a.matricula,
          );
          const como = `${a.matricula} a ${Math.round(along + p.length / 2)} m del umbral y ${Math.round(across)} m del eje (${a.enLaPista ? "en la pista para el juego" : "fuera para el juego"}${dentroDe ? `, ${dentroDe.camino} ${dentroDe.recorrido}/${dentroDe.espera}/${dentroDe.toca}/${dentroDe.fuera}` : ""})`;
          if (dentro && !orden && alUmbral < 4) {
            enTuPistaSinOrden++;
            enTuPistaSinOrdenDonde ??= `${t.toFixed(0)} s a ${Math.round(alto(s))} m: ${como}`;
          } else if (!dentro && Math.abs(across) < 400)
            alCostadoDeTuPista ??= `${t.toFixed(0)} s a ${Math.round(alto(s))} m: ${como}`;
        }
      }
      {
        // Y el que aterriza delante con la condicional, tampoco: ver `detras` arriba.
        const detras = o.detrasDe?.() ?? null;
        const encima = (o.trafico?.() ?? [])
          .filter((a) => a.enLaPista && a.matricula !== detras)
          .map((a) => a.matricula);
        /*
         * **Y con la condicional, él siempre por delante de ti** (H115): pasado
         * por delante de tu punto de espera, a lo largo de la pista va más allá
         * de donde estás. Si alguna vez quedara detrás, la condicional no sería
         * la de la norma. Ver `condicionalPorDetras`.
         */
        const p = detras && s.onGround ? pistaAhora() : null;
        const suyo = p ? (o.trafico?.() ?? []).find((a) => a.matricula === detras && a.enLaPista) : null;
        if (p && suyo) {
          const rumbo = (p.heading * Math.PI) / 180;
          const fx = Math.sin(rumbo);
          const fz = -Math.cos(rumbo);
          const suyoAlong = (suyo.x - p.x) * fx + (suyo.z - p.z) * fz;
          const tuyoAlong = (s.position.x - p.x) * fx + (s.position.z - p.z) * fz;
          if (suyoAlong <= tuyoAlong) {
            condicionalPorDetras++;
            condicionalPorDetrasDonde ??= `${t.toFixed(0)} s en «${fase}»: ${detras} ${Math.round(tuyoAlong - suyoAlong)} m detrás de ti`;
          }
        }
        if (s.onGround && ENCIMA_DE_LA_PISTA.has(fase)) encima.push("tú");
        if (encima.length > 1) {
          dosEnLaPista++;
          /*
           * Con cómo va cada uno por dentro —camino, metros y dónde caen la
           * doble raya, el despegue, la toma y la salida—: dos encima de la
           * pista puede venir de varios sitios, y sin esto solo se adivinaba.
           * Una vez al empezar y otra un rato después, para ver si se mueven.
           */
          if (dosEnLaPista === 1 || dosEnLaPista === 150) {
            const dentro = (o.traficoPorDentro?.() ?? [])
              .filter((d) => encima.includes(d.matricula))
              .map(
                (d) =>
                  `${d.matricula} ${d.tipo} ${d.camino} ${d.recorrido} m (espera ${d.espera}, despega ${d.despega}, toca ${d.toca}, fuera ${d.fuera})` +
                  `${d.conPermiso ? " con permiso" : ""} cedido ${d.cedido} s quieto ${d.quieto} s a ${d.alto} m`,
              )
              .join(" | ");
            const aqui = `${t.toFixed(0)} s en «${fase}»: ${encima.join(", ")}${dentro ? ` [${dentro}]` : ""}`;
            if (dosEnLaPista === 1) dosEnLaPistaDonde = aqui;
            else dosEnLaPistaDonde += ` · y luego ${aqui}`;
          }
        }
        const fila = (o.secuencia?.() ?? []).map((x) => ({ ...x, tuyo: false }));
        if (fase === "final" && !s.onGround && pistaAhora()) {
          const v = Math.max(15, s.groundSpeed ?? s.airspeed);
          fila.push({
            matricula: "tú",
            alUmbral: Math.max(0, alUmbral(s)) / v,
            velocidad: v,
            enFinal: true,
            tuyo: true,
          });
        }
        fila.sort((a, b) => a.alUmbral - b.alUmbral);
        for (let i = 1; i < fila.length; i++) {
          const b = fila[i];
          const a = fila[i - 1];
          if (b.tuyo || !b.enFinal) continue;
          const hueco = b.alUmbral - a.alUmbral;
          const leToca = Math.max(120, (3 * 1852) / Math.max(1, b.velocidad));
          if (hueco < leToca - 3) {
            sinHueco++;
            sinHuecoDonde ??= `${t.toFixed(0)} s en «${fase}»: ${b.matricula} a ${hueco.toFixed(0)} s de ${a.matricula}`;
          }
        }
      }
      const h = o.habladas?.() ?? [];
      const total = o.habladasTotal?.() ?? h.length;
      if (total < habladasVistas) habladasVistas = 0;
      const nuevas = h.slice(Math.max(0, h.length - (total - habladasVistas)));
      habladasVistas = total;
      if (o.avionesDelMundo && o.tcas) {
        const mundo = o.avionesDelMundo();
        const porId = new Map(mundo.map((a) => [a.id, a]));
        const tc = o.tcas();
        const pintados = tc.enPantalla ?? [];
        radar.muestras++;
        radar.modos[tc.modo ?? "—"] = (radar.modos[tc.modo ?? "—"] ?? 0) + 1;
        const dep = o.dependencia?.() ?? "—";
        radar.dependencias[`${dep}@${fase}`] = (radar.dependencias[`${dep}@${fase}`] ?? 0) + 1;
        radar.vistos += mundo.filter((a) => a.enPantalla && !a.enElSuelo).length;
        radar.rombos += pintados.length;
        for (const b of pintados) {
          const a = porId.get(b.id);
          if (!a) {
            radar.rombosSinAvion++;
            /*
             * Con la hora al centésimo de las primeras: dos muestras con la
             * misma hora son el mismo paso del juego visto dos veces.
             */
            if (radar.rombosSinAvion <= 4)
              radar.rombosSinAvionDonde = `${radar.rombosSinAvionDonde ? `${radar.rombosSinAvionDonde} · ` : ""}${t.toFixed(2)} s en «${fase}»: ${b.id}`;
          } else if (!a.dibujado && a.distancia < 30000) {
            radar.rombosSinDibujo++;
            radar.rombosSinDibujoDonde ??= `${t.toFixed(0)} s en «${fase}»: ${b.id} a ${Math.round(a.distancia)} m`;
          }
        }
        /** Los que en esta muestra están en la banda. Ver `enLaBandaDesde`. */
        const enLaBandaAhora = new Set();
        if (tc.equipo && tc.enMarcha) {
          const banda = { NORM: [2700, 2700], ABV: [9900, 2700], BLW: [2700, 9900] }[tc.banda ?? "NORM"];
          const pintadosIds = new Set(pintados.map((b) => b.id));
          for (const a of mundo) {
            if (a.enElSuelo || !a.dibujado) continue;
            const pies = a.relativa / 0.3048;
            const inclinada = Math.hypot(a.distancia, a.relativa) / 1852;
            if (inclinada > 30) continue;
            if (pies > banda[0] || pies < -banda[1]) {
              if (a.enPantalla) radar.fueraDeBanda++;
              enLaBandaDesde.delete(a.id);
              continue;
            }
            enLaBandaAhora.add(a.id);
            if (!enLaBandaDesde.has(a.id)) enLaBandaDesde.set(a.id, t);
            if (t - enLaBandaDesde.get(a.id) < 2) continue;
            if (!pintadosIds.has(a.id)) {
              radar.vistosSinRombo++;
              /*
               * Y cómo lo ve el TCAS: si lo sigue, a cuánto lo midió y con qué
               * banda y altura propia pintó. Sin esto, un avión sin rombo podía
               * ser del banco o del juego y solo se adivinaba cuál.
               */
              if (!radar.vistosSinRomboDonde) {
                const ve = o.tcasComoVeA?.(a.id);
                radar.vistosSinRomboDonde =
                  `${t.toFixed(0)} s en «${fase}»: ${a.id} a ${Math.round(a.distancia)} m y ${Math.round(pies)} ft` +
                  ` · banda ${tc.banda ?? "NORM"}, yo a ${Math.round(s.position.y)} m` +
                  (ve
                    ? ` · el TCAS: ${ve.sigue ? `lo sigue a ${ve.millas} NM y ${ve.pies} ft` : "no lo sigue"}, pintó con ${ve.banda} a ${ve.y} m y ${ve.intrusos} transpondedores`
                    : "");
              }
            }
          }
          /*
           * Y los rombos del cuadro plano, en su marcación: cada pieza encendida
           * tiene que caer a menos de cinco grados de algún avión del TCAS.
           */
          const rumbo = s.heading;
          const marcaciones = pintados.map((b) => {
            const m = Math.atan2(b.x - s.position.x, -(b.z - s.position.z)) - rumbo;
            return Math.atan2(Math.sin(m), Math.cos(m));
          });
          for (const el of document.querySelectorAll('[data-carta^="otro-"]')) {
            if (el.getAttribute("visibility") !== "visible") continue;
            const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(el.getAttribute("transform") ?? "");
            if (!m) continue;
            const dx = Number(m[1]);
            const dy = Number(m[2]);
            if (Math.hypot(dx, dy) < 4) continue;
            radar.piezas++;
            const suya = Math.atan2(dx, -dy);
            const cerca = marcaciones.some(
              (q) => Math.abs(Math.atan2(Math.sin(suya - q), Math.cos(suya - q))) < (5 * Math.PI) / 180,
            );
            if (!cerca) {
              radar.piezasFueraDeSitio++;
              radar.piezasFueraDeSitioDonde ??= `${t.toFixed(0)} s en «${fase}»: pieza en ${Math.round((suya * 180) / Math.PI)}°`;
            }
          }
        }
        // Y quien no está en la banda en esta muestra, por lo que sea, vuelve
        // a empezar su cuenta. Ver `enLaBandaDesde`.
        for (const id of [...enLaBandaDesde.keys()])
          if (!enLaBandaAhora.has(id)) enLaBandaDesde.delete(id);
        /*
         * **Y detrás de la de otro, su reloj espera** (H29l). Las informaciones
         * van de una en una —la segunda, cuando la primera se acaba de oír y
         * un respiro; ver `ENTRE_DOS` en `flight/informacion-de-trafico.ts`—,
         * y eso es cola, no silencio. Subiendo de Los Rodeos con el JAZ 50
         * (c26), dos del circuito se pusieron cerca a la vez: la torre nombró a
         * EC-JBS y EC-HOJ salió «sin una palabra» a los doce segundos con la
         * información en «entre dos», a punto de nombrarlo. Así que mientras
         * suena la de otro, o espera turno la de otro, o va su respiro, el
         * reloj de este no corre; el de la que va delante sí, y si la boca la
         * retiene, salta en ella.
         */
        const callaLaInformacion = o.porQueCallaLaInformacion?.() ?? null;
        const contadosAhora = new Set(o.informacionDeTrafico?.() ?? []);
        if (!s.onGround && s.heightAboveGround > 152)
          for (const b of pintados) {
            if (b.clase === "otro") {
              cercanoDesde.delete(b.id);
              continue;
            }
            const pared = performance.now() / 1000;
            if (!cercanoDesde.has(b.id)) cercanoDesde.set(b.id, { cuenta: 0, ultima: pared });
            const reloj = cercanoDesde.get(b.id);
            const detrasDeOtra =
              !informados.has(b.id) &&
              !contadosAhora.has(b.id) &&
              (callaLaInformacion === "sonando" ||
                callaLaInformacion === "entre dos" ||
                (callaLaInformacion?.startsWith("esperando turno") ?? false));
            if (!detrasDeOtra) reloj.cuenta += pared - reloj.ultima;
            reloj.ultima = pared;
            if (reloj.cuenta > CERCANO_SIN_INFORMAR && !informados.has(b.id) && !cercanosSinInformar.has(b.id)) {
              cercanosSinInformar.add(b.id);
              radar.cercanosSinInformar = (radar.cercanosSinInformar ?? 0) + 1;
              radar.cercanosSinInformarDonde ??= `${t.toFixed(0)} s en «${fase}»: ${b.id} a ${Math.round(b.relativa / 0.3048)} ft · la información: ${o.porQueCallaLaInformacion?.() ?? "?"} · informados: ${[...informados].join(", ") || "nadie"} · contados: ${(o.informacionDeTrafico?.() ?? []).join(", ") || "nadie"}`;
            }
          }
        const nombrados = o.nombrados?.();
        if (nombrados) {
          const nuevosN = nombrados.lista.slice(
            Math.max(0, nombrados.lista.length - (nombrados.total - nombradosVistos)),
          );
          nombradosVistos = nombrados.total;
          for (const n of nuevosN) {
            if (n.clave === "informacionDeTrafico" || n.clave === "traffic, traffic")
              informados.add(n.quien);
            radar.nombrados++;
            const clave = n.clave.replace(/@.*$/, "");
            radar.porClave[clave] = (radar.porClave[clave] ?? 0) + 1;
            const id = n.quien && n.quien.includes(":") ? n.quien : n.quien ? `circuito:${n.quien}` : null;
            if (!id || !porId.has(id)) {
              radar.nombradosQueNoEstan++;
              radar.nombradosQueNoEstanDonde ??= `${t.toFixed(0)} s en «${fase}»: ${clave} de ${n.quien ?? "nadie"}`;
            }
          }
        }
      }
      if (enElDestino && aterrizaConAfis && o.lamparaEncendida?.()) lamparaEnUnAfis++;
      // La condicional detrás del que aterriza: ver `condicionales`.
      {
        const quien = o.detrasDe?.() ?? null;
        const u = condicionales.at(-1);
        if (quien && (!u || u.hasta !== null))
          condicionales.push({ quien, desde: +t.toFixed(0), alineado: null, hasta: null, corre: null });
        else if (!quien && u && u.hasta === null) u.hasta = +t.toFixed(0);
        if (u && u.corre === null && (fase === "despegando" || fase === "comprometido")) u.corre = +t.toFixed(0);
      }
      if (fase === "esperando") {
        const delante = o.salenAntes?.() ?? [];
        for (const m of delante) fila.porDelante.add(m);
        fila.maxDelante = Math.max(fila.maxDelante, delante.length);
        const por = o.porQueEsperas?.();
        if (por?.porque === "estela") fila.estela = true;
        if (por?.porque === "fila") fila.numero ??= por.numero ?? null;
        if (delante.length) {
          fila.muestras++;
          const dibujados =
            document.querySelector('[data-hud="torre-fila"]')?.childElementCount ?? 0;
          if (dibujados === delante.length) fila.dibujada++;
        }
        if (rojaDesde === null) {
          rojaDesde = t;
          rojaVozJuego = 0;
          rojaVozPared = 0;
          rojaMuestra = null;
        }
        {
          const pared = performance.now() / 1000;
          if (rojaMuestra && o.bocaAhora?.()?.ocupada) {
            rojaVozJuego += Math.max(0, t - rojaMuestra.t);
            rojaVozPared += Math.max(0, pared - rojaMuestra.pared);
          }
          rojaMuestra = { t, pared };
        }
        /*
         * Y quién la sostiene, cada cinco segundos: lo que la torre da por
         * motivo, quién ocupa la pista y por dónde va cada uno de los que
         * llegan. «Nadie en la pista» al final no dice quién la tuvo.
         */
        if (t - (trazaRoja.at(-1)?.t ?? -9) >= 5)
          trazaRoja.push({
            t: Math.round(t),
            por: por ? `${por.porque}${por.matricula ? ` ${por.matricula}` : ""}` : "sin motivo",
            // Y sin motivo dicho, lo que el plan da por razón de no mirarte.
            mira: (() => {
              const m = o.noTeMira?.();
              if (!m) return "";
              return `no te mira: ${m.por ?? "—"}${m.piezas?.length ? ` (${m.piezas.join(", ")})` : ""}${m.lista ? ", lista por leer" : ""}`;
            })(),
            ocupan: (o.ocupanLaPista?.() ?? []).map((x) => `${x.matricula} ${x.orden}`).join(", "),
            llegan: (o.traficoPorDentro?.() ?? [])
              .filter((q) => q.camino === "llegada")
              .map((q) => {
                const a = (o.trafico?.() ?? []).find((w) => w.matricula === q.matricula);
                return `${q.matricula} ${Math.round(q.recorrido ?? 0)} m${a ? `, a ${Math.round(Math.hypot(a.x - s.position.x, a.z - s.position.z))} m de ti y ${Math.round(a.y - s.position.y)} m de altura${a.enLaPista ? ", en la pista" : ""}` : ""}`;
              })
              .join(" | "),
            /*
             * Y el que la sostiene, dónde va: en Estigarribia la sostenía
             * «aterriza ZP-VYN» 175 s sin estar entre las llegadas de dentro
             * ni encima de la pista, y no se sabía si volaba la final, rodaba
             * o volvía por la pista.
             */
            quien: (() => {
              const m = por?.matricula;
              if (!m) return "";
              const a = (o.trafico?.() ?? []).find((w) => w.matricula === m);
              const q = (o.traficoPorDentro?.() ?? []).find((w) => w.matricula === m);
              return (
                (a
                  ? `${m} a ${Math.round(Math.hypot(a.x - s.position.x, a.z - s.position.z))} m de ti y ${Math.round(a.y - s.position.y)} m de altura${a.enLaPista ? ", en la pista" : ""}`
                  : `${m} no está en el tráfico`) +
                (q
                  ? ` · ${q.camino}, ${Math.round(q.recorrido ?? 0)} m de su camino, toca en ${Math.round(q.toca ?? -1)}, fuera en ${Math.round(q.fuera ?? -1)}`
                  : " · no está por dentro")
              );
            })(),
            salen: (o.traficoPorDentro?.() ?? [])
              .filter((q) => q.camino === "salida")
              .map(
                (q) =>
                  `${q.matricula} ${Math.round(q.recorrido ?? 0)} m de su camino, espera en ${Math.round(q.espera ?? -1)}, despega en ${Math.round(q.despega ?? -1)}` +
                  `${q.quieto > 1 ? `, quieto ${Math.round(q.quieto)} s` : ""}${q.aguarda > 1 ? `, aguarda ${Math.round(q.aguarda)} s` : ""}`,
              )
              .join(" | "),
          });
        const aUnoPorUno = t - rojaDesde - rojaVozJuego + rojaVozPared;
        if (aUnoPorUno > rojaMasLarga) {
          rojaMasLarga = aUnoPorUno;
          rojaMasLargaJuego = t - rojaDesde;
          rojaMasLargaVoz = { juego: rojaVozJuego, pared: rojaVozPared };
          rojaMasLargaDonde = `a los ${Math.round(rojaDesde)} s: ${(o.ocupanLaPista?.() ?? []).map((x) => `${x.matricula} ${x.orden}`).join(", ") || "nadie en la pista"}`;
        }
      } else rojaDesde = null;
      if (fase === "autorizado" && fila.porDelante.size && !fila.comprobada) {
        fila.comprobada = true;
        const dentro = o.traficoPorDentro?.() ?? [];
        for (const m of fila.porDelante) {
          const d = dentro.find((q) => q.matricula === m);
          if (d && !(d.camino === "salida" && d.despega !== null && d.recorrido >= d.despega))
            fila.colados.push(`${m} ${d.camino} a ${d.recorrido} m (despega a ${d.despega})`);
        }
      }
      /*
       * De frente es acercándose con rumbos casi opuestos **y por la misma
       * línea**: que, siguiendo los dos como van, se crucen a menos de
       * trescientos metros en el próximo minuto, con menos de ciento
       * cincuenta de altura entre los dos. En la salida y en la final, que es
       * donde se pidió. Uno en su viento en cola, a un kilómetro de lado y en
       * sentido contrario, no es de frente: es un circuito.
       *
       * **Y la línea es de quien la vuela.** El que da su vuelta de espera lleva
       * en cada muestra un rumbo que va a dejar en dos segundos, y tú en el
       * viraje de la base también: alargados un minuto en línea recta se
       * cruzaban dos que pasaron a entre 300 y 1.900 m, y no se veía al
       * turbohélice que sí dio su vuelta a 46 m de la base del JAZ 90, porque
       * nunca iba de frente (H93, la mesa de 600 vuelos). Así que las dos rectas
       * se alargan si los dos van derechos, y **lo demás se mide de verdad**: de
       * frente a menos de trescientos metros, y en su vuelta de espera a menos
       * de trescientos metros venga como venga.
       */
      if (!s.onGround && /despegando|comprometido|en-vuelo|final/.test(fase)) {
        /*
         * **Y la velocidad se saca de dos muestras seguidas, no de la última
         * vez que se le vio.** El que se retiraba y volvía a aparecer con la
         * misma matrícula traía su último sitio de hacía un minuto, y de ahí
         * salía una velocidad de avión hacia donde reaparecía. Ese salto era
         * de verdad un fallo del tráfico —ver `otraVuelta` en
         * `world/trafico.ts`—, pero lo que mide esto es quién vuela de frente,
         * y un salto no vuela. Los saltos los mide `pista-compartida.test.ts`.
         */
        const giras =
          rumboAntes && t > rumboAntes.t
            ? Math.abs(
                Math.atan2(
                  Math.sin(s.heading - rumboAntes.rumbo),
                  Math.cos(s.heading - rumboAntes.rumbo),
                ),
              ) /
              (t - rumboAntes.t)
            : 0;
        rumboAntes = { rumbo: s.heading, t };
        // Un grado por segundo: por debajo es llevarlo derecho, y un viraje va a tres.
        const virando = giras > Math.PI / 180;
        const vistos = new Set((o.trafico?.() ?? []).map((a) => a.matricula));
        for (const m of [...traficoAntes.keys()])
          if (!vistos.has(m)) traficoAntes.delete(m);
        for (const a of o.trafico?.() ?? []) {
          const antes = traficoAntes.get(a.matricula);
          traficoAntes.set(a.matricula, { x: a.x, z: a.z, t });
          if (!antes || t - antes.t <= 0) continue;
          const vx = (a.x - antes.x) / (t - antes.t);
          const vz = (a.z - antes.z) / (t - antes.t);
          const v = Math.hypot(vx, vz);
          if (v < 20) continue;
          const mx = Math.sin(s.heading);
          const mz = -Math.cos(s.heading);
          const opuesto = (vx * mx + vz * mz) / v < -0.87;
          const dx = a.x - s.position.x;
          const dz = a.z - s.position.z;
          const d = Math.hypot(dx, dz);
          // El punto de máximo acercamiento, con los dos en línea recta.
          const vs = Math.max(1, s.groundSpeed ?? s.airspeed);
          const rvx = vx - mx * vs;
          const rvz = vz - mz * vs;
          const rv2 = rvx * rvx + rvz * rvz || 1;
          const tc = -(dx * rvx + dz * rvz) / rv2;
          const cerca = Math.hypot(dx + rvx * tc, dz + rvz * tc);
          const aTuAltura = Math.abs(a.y - s.position.y) < 150;
          if (a.esperandoTurno && aTuAltura) {
            vueltaMasCerca = Math.min(vueltaMasCerca ?? Infinity, d);
            if (d < 300) {
              vueltaCerca++;
              vueltaCercaDonde ??=
                `${t.toFixed(0)} s en «${fase}»: ${a.matricula}, ${a.tipo}, a ${Math.round(d)} m y ${Math.round(a.y - s.position.y)} m de altura` +
                ` · rumbo ${Math.round(a.rumbo)}° frente a tu ${Math.round(((s.heading * 180) / Math.PI + 360) % 360)}°`;
            }
          }
          const derechos = !virando && !a.esperandoTurno;
          if (
            opuesto &&
            aTuAltura &&
            ((derechos && tc > 0 && tc < 60 && cerca < 300 && d < 5000) || d < 300)
          ) {
            deFrente++;
            /*
             * Y qué hacía el que venía: su tipo, si llega, con permiso o
             * dando la vuelta de espera, y su rumbo frente al tuyo. Sin esto
             * no se supo qué hacía EC-XGI de frente en la final (H69).
             */
            const tuRumbo = ((s.heading * 180) / Math.PI + 360) % 360;
            deFrenteDonde ??=
              `${t.toFixed(0)} s en «${fase}»: ${a.matricula} a ${Math.round(d)} m y ${Math.round(a.y - s.position.y)} m de altura` +
              ` · ${a.tipo}${a.llegando ? " llegando" : ""}${a.conPermiso ? " con permiso" : ""}` +
              `${a.esperandoTurno ? " en la vuelta de espera" : ""}${a.enLaPista ? " en la pista" : ""}` +
              ` · rumbo ${Math.round(a.rumbo)}° frente a tu ${Math.round(tuRumbo)}° · se cruzan a ${Math.round(cerca)} m en ${Math.round(tc)} s`;
          }
        }
      } else {
        traficoAntes.clear();
        rumboAntes = null;
      }
      if (fase === "esperando" && !esperandoPorAlguien) {
        /*
         * Y **los que se ven** encima de la pista, no solo los que la tienen
         * según la frecuencia: el que corre su despegue ya la soltó para la
         * radio y sigue en ella, y la torre te deja en la roja por él con
         * «departing traffic». Mirando solo la frecuencia, el banco decía
         * «no había nadie en la pista: no se midió» con la torre diciéndolo.
         */
        const ocupan = [
          ...(o.ocupanLaPista?.() ?? []),
          ...(o.trafico?.() ?? [])
            .filter((a) => a.enLaPista)
            .map((a) => ({ matricula: a.matricula, orden: "en la pista" })),
        ];
        if (ocupan.length)
          esperandoPorAlguien = `${t.toFixed(0)} s: ${ocupan.map((x) => `${x.matricula} ${x.orden}`).join(", ")}`;
      }
      if ((o.pistaDeLosDemas?.() ?? []).length || (o.trafico?.() ?? []).some((a) => a.enLaPista)) ultimaConOtroEnLaPista = t;
      {
        const dando = !!o.porTuSalida?.()?.dandoLaVuelta;
        if (dando !== dandoLaVueltaAntes) {
          dandoLaVueltaAntes = dando;
          vueltaPedida.push(`${t.toFixed(0)}s ${dando ? "empieza" : "acaba"} · ${fase} · ${Math.round(alto(s))} m${s.onGround ? " · en tierra" : ""}`);
        }
      }
      // El campo cuya frecuencia se oye ahora: el de la pista más cercana. Ver `libroDePermisos`.
      const campoAhora = o.campoDeAhora?.() ?? null;
      permisosOidos.campo(campoAhora);
      for (const x of nuevas) {
        {
          const clave = x.replace(/^[\d.]+s /, "").replace(/@.*$/, "").split("~")[0];
          if (/^vuelo\.(?:tomaLarga(?:SinPista)?|aterrizado)$/.test(clave)) {
            vocesDeLaToma.push({ t: +t.toFixed(1), clave });
            if (vocesDeLaToma.length > 40) vocesDeLaToma.shift();
          }
        }
        /*
         * Y lo que suena bajando hacia la pista, con su altura y con quién la
         * tenía: es lo que dice qué retrasó un permiso que salió tarde. Las
         * cuarenta últimas. Ver «el permiso de aterrizar se oye antes de los
         * 500 ft».
         */
        if (!s.onGround && (o.enLaFinalDeLaTorre?.() || fase === "final")) {
          const deQuien = (o.pistaDeLosDemas?.() ?? []).map((a) => a.matricula ?? a).join(",");
          vocesEnFinal.push(
            `${t.toFixed(0)}s ${Math.round(alto(s))} m ${fase}${deQuien ? ` · pista de ${deQuien}` : ""} · ${x.replace(/^[\d.]+s /, "").replace(/@.*$/, "")}`,
          );
          if (vocesEnFinal.length > 40) vocesEnFinal.shift();
        }
        /*
         * **Y tu número en la fila también es el porqué.** Con uno corriendo
         * su despegue y otro listo delante de ti, lo que dice una torre de
         * verdad es tu número en la secuencia de salida —«hold short of runway
         * one two, number two for departure»—, que es información de tráfico
         * y no una autorización (Doc 4444, 12.3.4.14 b): esperas por el que
         * sale antes que tú, y el que ya corre va delante de ése. No se nombra
         * aparte con un «departing traffic». En castellano es el «número dos
         * para la salida» de la lámpara y el «esperamos nuestro turno» de la
         * instructora. El banco no lo contaba —la fila llegó después que esta
         * comprobación— y en Los Rodeos dio «no se dijo por qué» con la torre
         * diciéndolo. Ver `porQueEsperasDe` en `flight/turno-de-pista.ts`.
         */
        if (
          /^[\d.]+s (?:torre\.(?:[a-z]+\.)?(?:(?:holdShort|afisInUse)(?:Landing|Departing)|holdShortNumber(?:Two|Three))@|torre\.(?:[a-z]+\.)?numero(?:Dos|Tres)\b|vuelo\.(?:esperaQue|esperaTurnoDeSalida))/.test(x) &&
          (!/@/.test(x) || (!!misLetrasEnLaTorre && x.includes(`@${misLetrasEnLaTorre}`)))
        )
          porQueSeDijo ??= `${t.toFixed(0)} s en «${fase}»: ${x.replace(/^[\d.]+s /, "").replace(/@.*$/, "")}`;
        if (enElDestino) {
          if (
            aterrizaConAfis
              ? /torre\.(?:[a-z]+\.)?afis(?:Free|FreeTakeoff|Occupied|NoTraffic|InUseLanding|InUseDeparting)(?:\.[LCR])?@/.test(x)
              : /torre\..*clearedLand/.test(x)
          )
            clearedLandAlli.push(x.replace(/^[\d.]+s /, ""));
          if (
            aterrizaConAfis &&
            /torre\.(?:[a-z]+\.)?(?:verde|roja|aterrizar|clearedLand|clearedTakeoff|lineUpWait|holdShort\w*|goAround\w*|vacateNext|clearedTo)(?:\.[LCR])?@/.test(x)
          )
            ordenesEnUnAfis.push(x.replace(/^[\d.]+s /, ""));
          const f = /^[\d.]+s (otro|torre)\.[^@]*@(.*)$/.exec(x);
          if (f && !(misLetrasEnLaTorre && f[2].startsWith(misLetrasEnLaTorre)))
            frecuenciaOidaAlli.push(x);
        }
        const m = /^[\d.]+s (torre|otro)\.(?:[a-z]+\.)?([A-Za-z]+)(?:\.[LCR])?@(.*)$/.exec(x);
        if (!m) continue;
        const mia = !!misLetrasEnLaTorre && m[3].startsWith(misLetrasEnLaTorre);
        /*
         * Y en un AFIS, su «pista libre» en el aire, que es lo que allí se oye
         * en lugar del permiso: en castellano de la lámpara y en fraseología.
         * El «runway free» en tierra es el de entrar a la pista, no este.
         */
        if (
          mia &&
          m[1] === "torre" &&
          (/^(aterrizar|clearedLand|afisLibreEnFinal)$/.test(m[2]) ||
            (m[2] === "afisFree" && !s.onGround))
        )
          tusAutorizaciones.push({
            t: Math.round(t),
            fase,
            /*
             * Y si se estaba en la final de la torre, que empieza a millas del
             * umbral: ahí es donde se pide el permiso, antes de que la fase
             * del plan diga «final». Ver `src/flight/final-de-la-torre.ts`.
             */
            enLaFinalDeLaTorre: !!o.enLaFinalDeLaTorre?.(),
            dice: m[2],
            alli: !!enElDestino,
            // Y a qué altura sonó: con la pista ocupada hasta la decisión, la
            // torre manda al aire, no autoriza a once metros del suelo.
            alto: Math.round(alto(s)),
            // Y cuánto hacía que la pista era de otro, s: `null` si no lo fue.
            conOtroHace: Number.isFinite(ultimaConOtroEnLaPista) ? Math.round(t - ultimaConOtroEnLaPista) : null,
          });
        /*
         * A quién se le da la pista y a quién se le quita, con su campo y su
         * pista. En un AFIS, lo mismo con lo que dice él: «runway free» a
         * otro es la pista que tiene, y se le acaba al despegar o al estar
         * ocupada. Ver `libroDePermisos`.
         */
        permisosOidos.oir(x, campoAhora, mia);
        if (!tuya) continue;
        if (
          mia &&
          m[1] === "torre" &&
          /^(verde|aterrizar|clearedTakeoff|clearedLand|afisLibre|afisLibreEnFinal|afisFree|afisFreeTakeoff)$/.test(m[2])
        ) {
          yaTeLaDieron = true;
          tuPista = permisosOidos.pistaDe(x, campoAhora);
          const conElla = permisosOidos.conLaTuya(x, campoAhora);
          if (conElla.length)
            sinAnularAlDartela.push(
              `${t.toFixed(0)} s en «${fase}», ${x.replace(/@.*$/, "")}${campoAhora ? ` en ${campoAhora}` : ""}, con: ${conElla.map((v) => v.replace(/@.*$/, "")).join(" · ")}`,
            );
        } else if (
          !mia &&
          m[1] === "torre" &&
          yaTeLaDieron &&
          /^(lineUpWait|clearedTakeoff|clearedLand|afisFree|afisFreeTakeoff)$/.test(m[2]) &&
          permisosOidos.mismaPista(tuPista, permisosOidos.pistaDe(x, campoAhora))
        )
          dadaAOtroTrasLaTuya.push(`${t.toFixed(0)} s en «${fase}»: ${x}`);
      }
    }
    if (
      !s.onGround &&
      i % 10 === 0 &&
      ((subida.length < 45 && !enFinal) || (enFinal && subida.length < 110))
    ) {
      const cc = o.controles();
      subida.push(
        `${t.toFixed(0)}s ${etapa}/${fase} alto ${s.heightAboveGround.toFixed(0)}m` +
          ` vel ${s.airspeed.toFixed(0)} sube ${s.verticalSpeed.toFixed(1)}` +
          ` elev ${cc.elevator.toFixed(2)} trim ${(cc.trim ?? 0).toFixed(2)}` +
          ` cabeceo ${((cabeceoDe(s) * 180) / Math.PI).toFixed(1)}°`,
      );
    }
    const ruta = o.ruta();
    const tarjeta = o.tarjeta();
    fases.add(fase);
    // Sin la fase vacía, que no es una fase: es la tarjeta reponiéndose.
    if (fase && fase !== faseDelCambio) {
      if (toco > 0 && cambiosDeFase.length < 40)
        cambiosDeFase.push(
          `${t.toFixed(0)}s ${fase} · suelo ${s.groundSpeed.toFixed(0)} aire ${s.airspeed.toFixed(0)} m/s · umbral ${alUmbral(s).toFixed(0)} m`,
        );
      faseDelCambio = fase;
    }
    /*
     * **La puerta se mira desde el fotograma en que se toca, y esto ya falló.**
     *
     * La primera versión la miraba dentro de la etapa «volver» del guion, que
     * empieza cuando el avión ha frenado por debajo de ocho metros por segundo.
     * Para entonces el baile de puertas ya ha pasado: ocurre mientras se
     * abandona la pista, que se hace deprisa. Con el arreglo deshecho a
     * propósito, el rodeo salía ×1,63 y esta comprobación seguía en verde —o
     * sea, no medía lo que dice medir.
     */
    {
      const p = o.puerta?.();
      if (p) {
        const clave = `${Math.round(p[0])},${Math.round(p[1])}`;
        if (!puertas.includes(clave)) puertas.push(clave);
      }
    }
    relojPara(fase);
    if (fase === "back-taxi" || fase === "autorizado") {
      const b = o.backTaxi?.();
      if (b)
        verBackTaxi.add(`giro=${b.giro} along=${b.along} queda=${b.restante}`);
    }
    {
      const sen = o.senalero?.();
      const donde = sen?.donde;
      if (donde) {
        senalero.donde = `${Math.round(donde.x)},${Math.round(donde.z)}`;
        const s = o.estado();
        senalero.masCerca = Math.min(
          senalero.masCerca,
          Math.hypot(s.position.x - donde.x, s.position.z - donde.z),
        );
      }
      /*
       * **Y visto es colgado de la escena, no solo de pie.** Con «dar una
       * vuelta» el señalero trabajaba —`visible`, gestos, tarjeta— fuera de
       * la escena, y este banco lo daba por visto. Ver `verificar-llegadas`.
       */
      let colgado = sen?.grupo ?? null;
      while (colgado?.parent) colgado = colgado.parent;
      if (sen?.grupo?.visible && colgado === globalThis.__raiz) {
        senalero.visto = true;
        if (sen.gestoDeAhora) senalero.gestos.add(sen.gestoDeAhora);
      } else if (sen?.comoVa) {
        const v = sen.comoVa;
        /*
         * Con la fase delante, que es lo que faltaba: sin ella la lista se
         * llenaba de la salida —donde es correcto que no se le vea— y la
         * vuelta, que es lo que se busca, quedaba escondida entre repetidos.
         */
        senalero.porQueNo.add(
          `${fase}: puesto=${v.puesto} volviendo=${v.volviendo} queda≈${
            Math.round(v.restante / 100) * 100
          }`,
        );
      }
    }
    const bocas = o.dicho?.();
    if (bocas?.torre) deLaTorre.add(bocas.torre);
    /*
     * **Y se apunta la clave o el texto**, que no siempre es lo mismo.
     *
     * Sin pack de voz cargado —que es lo normal en este banco: el pack se baja
     * tras el primer gesto y aquí no hay gestos— la frase la dice el navegador
     * y lo que queda apuntado es **el texto en inglés**, no la clave
     * `cabina.v1`. Mirando solo la clave, el banco daba «la cabina no dijo
     * nada» también con la avioneta, donde sí se oye.
     */
    if (bocas?.instructor) deLaCabina.add(bocas.instructor);
    /*
     * Las cuatro condiciones que encienden V1, medidas donde importan: en la
     * carrera de despegue. Sin mirar si está en el suelo, que la condición del
     * juego tampoco lo mira.
     */
    if (
      !subidaDesde &&
      /*
       * **Y la cuenta empieza volando de verdad, no en un bote.**
       *
       * `onGround` parpadea durante la carrera —el modelo da por volando al
       * avión en cuanto la sustentación lo levanta un palmo, ver
       * `PEGADO_AL_SUELO`—, así que con el primer fotograma sin ruedas en el
       * suelo el punto de partida podía quedar fijado trescientos metros antes
       * del despegue, y esos trescientos metros de rodadura entraban en el
       * denominador. De ahí salían los 2,8 % de una tirada frente a los 8,2 y
       * 12,6 de la siguiente con el mismo avión y el mismo campo.
       *
       * Cinco metros sobre el terreno es más alto que cualquier bote y más bajo
       * que cualquier subida.
       */
      s.heightAboveGround > 5
      /*
       * **Y sin mirar en qué fase dice el plan que va.**
       *
       * Aquí se exigía además que la fase fuera «despegando» o «comprometido»
       * *en el instante* en que el avión cruza los cinco metros, y eso es una
       * carrera entre dos relojes que no tienen por qué coincidir: si el plan
       * ya ha pasado a «en vuelo» cuando el avión llega a esa altura, la
       * medida no arranca nunca y el banco dice «no llegó a subir cien
       * metros» de un vuelo que subió, despegó y aterrizó sin un rasguño.
       * Pasó en Guaraní, que entra en pista por una intersección y cambia de
       * fase antes que los demás.
       *
       * Y la condición no hacía falta: este banco **siempre sale del puesto**
       * —`leccion=despegue`—, así que la primera vez en todo el vuelo que las
       * ruedas están a más de cinco metros del suelo es el despegue, y no
       * puede ser otra cosa. Lo de una sola vez lo garantiza `!subidaDesde`.
       */
    )
      subidaDesde = { x: s.position.x, z: s.position.z, y: s.position.y };
    if (subidaDesde && pendiente === null) {
      const gana = s.position.y - subidaDesde.y;
      const anda = Math.hypot(
        s.position.x - subidaDesde.x,
        s.position.z - subidaDesde.z,
      );
      if (gana > 100) pendiente = anda > 0 ? gana / anda : null;
    }
    if (["alineando", "despegando", "comprometido"].includes(fase)) {
      const ejes = o.ejesDePista?.();
      if (s.onRunway) {
        masRapidoEnPista = Math.max(masRapidoEnPista, s.airspeed);
        gasEnLaCarrera = Math.max(gasEnLaCarrera, o.controles().throttle);
        const v1 = o.v1?.();
        if (v1)
          verV1.add(
            `carrera:${v1.enLaCarrera} v1:${v1.dijoV1} vr:${v1.dijoVr}`,
          );
      }
      if (ejes)
        seSalioEnPista = Math.max(seSalioEnPista, Math.abs(ejes.across));
    }

    // ── Lo que se mide, pase lo que pase ─────────────────────────────────
    /*
     * **Y con un percance se deja de medir.**
     *
     * Un percance congela el avión en tierra y quita la tarjeta, que es lo que
     * tiene que pasar. Pero el contador de «pantalla muda en tierra» seguía
     * sumando hasta el tope del bucle: en La Palma daba **816 segundos sin
     * tarjeta**, que no es un fallo del juego sino el banco midiendo los trece
     * minutos que tardó en rendirse. Lo que hay que contar de un percance es
     * que pasó, no lo que dura la pantalla.
     */
    if (o.percance?.()) {
      /*
       * **Y dónde fue.**
       *
       * Un percance sin sitio no se investiga: el banco decía «percance:
       * edificio» y nada más, y con eso lo único que se puede hacer es mirar
       * el aeropuerto entero a ver. Se apunta el punto, la altura, la fase y
       * —si fue contra un edificio— **contra cuál y a qué distancia de su
       * borde**, que es lo que dice si el avión se metió dentro o si lo que
       * pasa es que el juego cuenta un roce como un choque.
       */
      if (!seRompio) {
        seRompio = t;
        donde = {
          que: o.percance(),
          t: +t.toFixed(0),
          fase,
          x: Math.round(s.position.x),
          z: Math.round(s.position.z),
          alto: +alto(s).toFixed(1),
          sobreElTerreno: +s.heightAboveGround.toFixed(1),
          velocidad: +s.airspeed.toFixed(0),
          edificio: cualEdificio(s.position.x, s.position.z),
          // Y el bulto de verdad del índice, que no tiene por qué ser un
          // edificio del aeródromo: ahí están también la ciudad y el coche.
          bulto: o.bultoCerca?.(s.position.x, s.position.z) ?? null,
        };
      }
      if (t - seRompio > 3) break;
      continue;
    }
    if (s.onGround) {
      /*
       * **La pantalla muda en tierra.** En el suelo el juego siempre tiene
       * algo que pedir —arrancá, seguí la raya, frená, salí de la pista,
       * apagá—, así que quedarse sin tarjeta es quedarse sin saber qué hacer.
       * Es literalmente lo que pasó: «la llave salió, se apagó a los seis
       * segundos, y ya no había forma de enterarse de qué hacía falta».
       */
      mudo = tarjeta.dibujo ? 0 : mudo + paso;
      if ((tarjeta.dibujo || "") !== tarjetaAntes) {
        tarjetaAntes = tarjeta.dibujo || "";
        cambiosEnTierra.push(
          `${t.toFixed(1)}s ${fase}${o.inicio?.()?.remolque ? `/${o.inicio().remolque.fase}` : ""} ${tarjeta.dibujo || "—"}`,
        );
        if (cambiosEnTierra.length > 400) cambiosEnTierra.shift();
      }
      if (mudo > mudoMaximo) {
        mudoMaximo = mudo;
        // Y **dónde**: un número sin sitio no se puede arreglar.
        mudoDonde = `a los ${t.toFixed(0)} s, en «${fase}» a ${s.airspeed.toFixed(0)} m/s`;
        mudoAntes = cambiosEnTierra.slice(-6).join(" · ");
      }
      if (CON_RAYA.has(fase) && ruta.length < 2) {
        sinRaya += paso;
        // Y **dónde**: el primero y el último, que es lo que distingue un
        // hueco en mitad del rodaje de la cola natural del final del vuelo.
        const donde = `${t.toFixed(0)} s en «${fase}» a ${s.airspeed.toFixed(0)} m/s`;
        if (!sinRayaPrimero) sinRayaPrimero = donde;
        sinRayaDonde = donde;
      }
    } else {
      mudo = 0;
    }
    if (o.avisoDeTerreno() && s.onRunway) terrenoEnPista += paso;
    {
      const terreno = o.avisoDeTerreno();
      if (terreno && !terrenoAntes && enElDestino && fase === "final")
        terrenoEnFinalAlli++;
      terrenoAntes = terreno;
    }
    if (tarjeta.dibujo) vistas.add(tarjeta.dibujo);
    // Y **cuándo** lo decidió, que es lo que separa «se lo tapan» de «lo
    // decide en el despegue y no se rearma».
    if (queLaTapo === "pendiente") queLaTapo = tarjeta.dibujo || "nada";
    const dichas = o.vecesQueDijoToca?.() ?? 0;
    if (dichas > tocaDichas) {
      tocaDichas = dichas;
      cuandoDijoToca.push(
        `${t.toFixed(0)}s/${fase}/${alto(s).toFixed(0)}m, y en pantalla «${tarjeta.dibujo || "—"}»`,
      );
      // Y lo que hay en pantalla justo después, que es quien se la come.
      queLaTapo = "pendiente";
    }
    /*
     * **Las condiciones de «ya podés tocar», medidas una a una.**
     *
     * El banco decía «no lo dijo» y ahí se acababa, que sirve para saber que
     * algo falla y no para saber qué. Son cuatro —en el aire, sobre la pista,
     * por debajo de dieciocho metros **sobre la cota de la pista** y sin
     * subir— y para arreglarlo solo hace falta saber cuál no se cumple nunca.
     */
    if (!s.onGround) {
      const r = pistaAhora();
      const hp = (r.heading * Math.PI) / 180;
      const dx = s.position.x - r.x;
      const dz = s.position.z - r.z;
      const aLoLargo = dx * Math.sin(hp) + dz * -Math.cos(hp);
      const deLado = dx * Math.cos(hp) + dz * Math.sin(hp);
      const encima =
        Math.abs(deLado) < r.width / 2 + 40 &&
        Math.abs(aLoLargo) < r.length / 2 + 300;
      if (encima) {
        // `alto` ya es la altura sobre la cota del umbral, que es contra la
        // que mide el juego. Ver `ALTURA_DE_TOMA`.
        const sobre = alto(s);
        if (sobre < mejorAltura) {
          mejorAltura = sobre;
          mejorVertical = s.verticalSpeed;
          mejorFase = fase;
        }
      }
    }
    if (tarjeta.dibujo === "toma") dijoToca = true;
    if (tarjeta.dibujo === "freno" && toco) pidioFreno = true;

    /*
     * **El coche solo cuenta mientras se rueda.** Durante la carrera de
     * aterrizaje se adelanta a esperar en la boca de la salida, y ahí estar
     * lejos es lo correcto: no se le está siguiendo, se va a su encuentro.
     */
    const coche = globalThis.__raiz?.getObjectByName("sigueme");
    if (quienRecibe === null && fase === "en-puesto" && toco) {
      const bici = o.enBici?.() ? coche : null;
      quienRecibe = {
        enBici: !!o.enBici?.(),
        biciALaVista: !!bici?.visible,
        biciA: bici
          ? Math.round(
              Math.hypot(
                bici.position.x - s.position.x,
                bici.position.z - s.position.z,
              ),
            )
          : null,
      };
    }
    if (
      trazarCoche &&
      (s.onGround || s.heightAboveGround < 40) &&
      (i % 3 === 0 || !s.onGround)
    ) {
      const sg = o.sigueme?.();
      const ac = sg?.acumulado ?? [];
      trazaCoche.push(
        `${t.toFixed(1)}s ${fase || "—"} · avión ${s.position.x.toFixed(0)},${s.position.z.toFixed(0)} rumbo ${((s.heading * 180) / Math.PI).toFixed(0)} ${s.groundSpeed.toFixed(1)} m/s ${s.onGround ? "" : "AIRE "}${s.onRunway ? "PISTA" : "fuera"} avance ${(o.avanceEnLaRuta?.() ?? 0).toFixed(0)} · coche ${coche?.visible ? "" : "oculto "}${coche ? `${coche.position.x.toFixed(0)},${coche.position.z.toFixed(0)}` : "—"} s ${sg?.s?.toFixed?.(0) ?? "?"} de ${(ac[ac.length - 1] ?? 0).toFixed(0)} aparte ${(sg?.aparte ?? 0).toFixed(2)}${sg?.esperando ? " ESPERA" : ""} · a ${coche ? Math.hypot(coche.position.x - s.position.x, coche.position.z - s.position.z).toFixed(0) : "—"} m · rutas ${o.rodajeAsi?.()?.vecesQueSePuso ?? "?"} · voz ${(() => {
          const b = o.bocaAhora?.();
          return b ? `${b.ocupada ? "hablando" : "callada"} «${b.ultima}» espera [${b.espera.join(", ")}]` : "?";
        })()} · ${o.tarjeta?.()?.dibujo ?? ""}`,
      );
    }
    if (o.enBici?.() && coche?.visible && s.onGround && !s.onRunway) {
      biciVista += paso;
      const raya = o.ruta?.() ?? [];
      let alaRaya = Infinity;
      for (let k = 1; k < raya.length; k++) {
        const [ax, az] = raya[k - 1];
        const [bx, bz] = raya[k];
        const dx = bx - ax;
        const dz = bz - az;
        const l2 = dx * dx + dz * dz || 1;
        const u = Math.max(
          0,
          Math.min(
            1,
            ((coche.position.x - ax) * dx + (coche.position.z - az) * dz) / l2,
          ),
        );
        alaRaya = Math.min(
          alaRaya,
          Math.hypot(coche.position.x - (ax + dx * u), coche.position.z - (az + dz * u)),
        );
      }
      const delante =
        Math.sin(s.heading) * (coche.position.x - s.position.x) -
          Math.cos(s.heading) * (coche.position.z - s.position.z) >
        0;
      if (!o.cocheApartado?.() && alaRaya < 3 && delante) biciGuiando += paso;
    }
    /*
     * **Y solo mientras el coche esté guiando.**
     *
     * Esto contaba la distancia al coche también cuando el coche ya se había
     * apartado, y un coche apartado es un coche aparcado al lado del puesto:
     * que esté lejos no significa nada. Daba 36 m en doce carreras de catorce
     * y setecientos y pico en dos, sin nada en medio — un número bimodal que
     * no medía lo que decía.
     *
     * El parte lo delató en cuanto dijo **dónde** pasaba: «729 m en «» a los
     * 507 s», con la fase en blanco. La fase en blanco es que el vuelo ya
     * terminó, y ahí el coche lleva un rato quieto en su sitio.
     *
     * La otra mitad de esta misma comprobación —que no se le atropelle— ya
     * miraba `cocheApartado`. Faltaba aquí.
     */
    if (coche?.visible && toco && s.onGround && cochePisaLaPista === null) {
      const rp = pistaAhora();
      const hp = (rp.heading * Math.PI) / 180;
      const alEje = Math.abs(
        (coche.position.x - rp.x) * Math.cos(hp) +
          (coche.position.z - rp.z) * Math.sin(hp),
      );
      const alLargo = Math.abs(
        (coche.position.x - rp.x) * Math.sin(hp) -
          (coche.position.z - rp.z) * Math.cos(hp),
      );
      if (alEje < (rp.width ?? 45) / 2 && alLargo < rp.length / 2)
        cochePisaLaPista = `a los ${t.toFixed(0)} s, en «${fase}», a ${alEje.toFixed(0)} m del eje y a ${Math.round(Math.hypot(coche.position.x - s.position.x, coche.position.z - s.position.z))} m del avión`;
    }
    const guiandoAhora = coche?.visible && !o.cocheApartado?.();
    if (coche?.visible) {
      const sobre =
        coche.position.y - o.sueloDeVuelo(coche.position.x, coche.position.z);
      if (Math.abs(sobre) > Math.abs(cocheEnElAire)) {
        cocheEnElAire = sobre;
        cocheEnElAireDonde = `en «${fase}» a los ${Math.round(t)} s, en ${Math.round(coche.position.x)},${Math.round(coche.position.z)} (${o.aerodromoDeAhora?.() ?? "?"})`;
      }
    }
    /*
     * **Y en la pista, la lejanía cuenta si el avión se aleja del coche.**
     *
     * El juego tiene al coche esperando en la boca de la salida **mientras el
     * avión pise pista** —ver `enLaPistaAun` en `Game`—, así que rodar por el
     * asfalto hacia él con el coche lejos es lo correcto: se va a su
     * encuentro. Aquí ponía que en pista no contaba nunca, y eso tapaba justo
     * lo contrario: aterrizando por la 12 de Los Rodeos la raya salía por la
     * E2, que da media vuelta, y el avión rodaba pista adelante **alejándose**
     * del coche, que lo esperaba detrás, hasta doscientos doce metros. Lo que
     * se mide en pista es eso: si se va hacia el coche o se le deja atrás.
     * Lo cerca cuenta en todas partes: que no se le lleve por delante.
     */
    const haciaElCoche =
      coche &&
      Math.sin(s.heading) * (coche.position.x - s.position.x) -
        Math.cos(s.heading) * (coche.position.z - s.position.z) >
        0;
    /*
     * **Y esperando en la salida, lo lejos no cuenta.** Un sígame que espera
     * en la calle de salida a que llegue el avión está donde tiene que estar
     * aunque le quede lejos: en El Hierro la única salida está pista atrás y
     * el avión la rueda entera, setecientos metros, hasta ella. Lo que no
     * puede es alejarse guiando. Ver `esperando` en `world/sigueme.ts`.
     */
    const esperandoEnLaSalida = o.sigueme?.()?.esperando === true;
    const cuentaLejos =
      !esperandoEnLaSalida && (!s.onRunway || !haciaElCoche);
    if (
      guiandoAhora &&
      s.onGround &&
      s.airspeed < 16 &&
      fase !== "aterrizado"
    ) {
      const alCoche = Math.hypot(
        coche.position.x - s.position.x,
        coche.position.z - s.position.z,
      );
      if (esperandoEnLaSalida) lejosEsperando = Math.max(lejosEsperando, alCoche);
      if (cuentaLejos && alCoche > lejosDelCoche) {
        lejosDelCoche = alCoche;
        lejosDondeCoche =
          `en «${fase}» a los ${Math.round(t)} s, a ${Math.round(s.airspeed)} m/s` +
          (s.onRunway ? " · en pista" : " · fuera de la pista") +
          (s.onRunway ? (haciaElCoche ? " · hacia el coche" : " · de espaldas al coche") : "");
      }
      /*
       * **Y lo cerca que se le llega a poner**, que es la otra mitad.
       *
       * Se medía solo lo lejos —«se le puede seguir»— y faltaba lo contrario:
       * que no se le lleve por delante. Atropellarlo es un percance, o sea el
       * final del vuelo, y en Mariscal Estigarribia y Pedro Juan Caballero
       * pasa **en todos**. Ver #154.
       */
      alCocheAhora = alCoche;
      /*
       * **Con los dos en pista, y no solo el avión.** El comentario de arriba
       * lo decía y la cuenta no: bastaba con que pisara pista el avión, así
       * que el coche esperando donde tiene que esperar —cuarenta metros
       * dentro de la calle de salida, ver `BIEN_FUERA_DE_LA_PISTA`— contaba
       * como coche en la pista en cuanto el avión se le acercaba para salir
       * por ella. Asunción daba treinta y cinco metros así, con el coche en su
       * sitio. Se mira también dónde está el coche: a menos de media pista y
       * un margen del eje, y dentro de su largo.
       */
      const rp = pistaAhora();
      const hp = (rp.heading * Math.PI) / 180;
      const cocheAlEje = Math.abs(
        (coche.position.x - rp.x) * Math.cos(hp) +
          (coche.position.z - rp.z) * Math.sin(hp),
      );
      const cocheALoLargo = Math.abs(
        (coche.position.x - rp.x) * Math.sin(hp) -
          (coche.position.z - rp.z) * Math.cos(hp),
      );
      const cocheSobreLaPista =
        cocheAlEje < (rp.width ?? 45) / 2 + 5 &&
        cocheALoLargo < rp.length / 2 + 5;
      if (s.onRunway) {
        cocheCercaEnPista = Math.min(cocheCercaEnPista, alCoche);
        if (cocheSobreLaPista && alCoche < cocheEnPista) {
          cocheEnPista = alCoche;
          cocheEnPistaDonde = `a los ${t.toFixed(0)} s, en «${fase}», con el coche a ${cocheAlEje.toFixed(0)} m del eje`;
        }
      }
      // Y apartado ya no cuenta: ahí es un coche aparcado al lado del puesto,
      // no alguien a quien se adelanta. Ver `yaSeAparto`.
      const guiando = !o.cocheApartado?.();
      /*
       * Y a qué lado de la raya se ha puesto el coche, que es lo que dice si
       * se está apartando o no. Ver `A_UN_LADO` en `world/sigueme.ts`.
       */
      if (ruta.length > 1) {
        let mejor = Infinity;
        for (let k = 1; k < ruta.length; k++) {
          const a = ruta[k - 1];
          const b = ruta[k];
          const dx = b[0] - a[0];
          const dz = b[1] - a[1];
          const l2 = dx * dx + dz * dz || 1;
          const u = Math.max(
            0,
            Math.min(
              1,
              ((coche.position.x - a[0]) * dx +
                (coche.position.z - a[1]) * dz) /
                l2,
            ),
          );
          mejor = Math.min(
            mejor,
            Math.hypot(
              coche.position.x - (a[0] + dx * u),
              coche.position.z - (a[1] + dz * u),
            ),
          );
        }
        ladoDelCoche = mejor;
      }
      if (guiando && alCoche < cercaDelCoche) {
        cercaDelCoche = alCoche;
        cercaCuando = `a los ${t.toFixed(0)} s, en «${fase}» a ${s.airspeed.toFixed(0)} m/s`;
        // Y a qué lado de la raya estaba en ese momento, que es lo que dice
        // si se apartó o si se quedó en medio.
        ladoAlEstarCerca = ladoDelCoche;
      }
    }
    /*
     * **Y una línea en cada cambio de fase, pase lo que pase.**
     *
     * El muestreo de uno de cada veinte guarda las últimas cuarenta y cinco,
     * o sea el final del vuelo. Cuando lo que hay que mirar es **por dónde se
     * torció** —un despegue que no despega, un rodaje que se va al campo— el
     * final no dice nada: para entonces ya lleva un cuarto de hora dando
     * vueltas. Los cambios de fase son pocos y son justo los momentos en los
     * que algo pasó.
     */
    /*
     * **Y la carrera de despegue con el mando delante.**
     *
     * «No llegó a subir cien metros» dice que no subió y no dice si es que no
     * se tiró de la palanca, si se tiró y el avión no respondió, o si respondió
     * y se volvió a posar. Son tres averías distintas y desde fuera se ven
     * igual. Con el elevador, la velocidad y lo que sube al lado, se ven
     * distintas de un vistazo.
     */
    if ((etapa === "despegar" || fase === "comprometido") && i % 40 === 0)
      carrera.push(
        `${t.toFixed(0)}s ${s.airspeed.toFixed(0)}m/s elev ${c.elevator.toFixed(2)} sube ${s.verticalSpeed.toFixed(1)}m/s suelo ${s.heightAboveGround.toFixed(1)}m ${s.onGround ? "ruedas" : "aire"} ${s.onRunway ? "enPista" : "FUERA"} eje ${desvio(s).toFixed(0)}m` +
          // Y con qué se lleva por el eje: el timón, la rueda y el morro.
          ` tim ${(c.rudder ?? 0).toFixed(2)} rueda ${c.aileron.toFixed(2)} morro ${((error(rumboPista, s.heading) * 180) / Math.PI).toFixed(1)}°` +
          // Y lo que gira y por dónde le entra el aire: si el pie puede con él.
          ` gira ${(((s.yawRate ?? 0) * 180) / Math.PI).toFixed(1)}°/s derrape ${(((s.beta ?? 0) * 180) / Math.PI).toFixed(0)}° flaps ${(o.controles?.().flaps ?? 0).toFixed(2)}`,
      );
    if (fase !== faseAnterior) {
      faseAnterior = fase;
      hitos.push(
        `${t.toFixed(0)}s → ${fase} · ${s.airspeed.toFixed(0)}m/s · ${s.heightAboveGround.toFixed(0)}m del suelo · cabeceo ${((s._cabeceo ?? 0) * 57.3).toFixed(0)}° · gas ${c.throttle.toFixed(1)} · ${s.onRunway ? "en pista" : "fuera"} · umbral ${alUmbral(s).toFixed(0)}m · quiere ${ultimoAltoQueToca === null ? "—" : ultimoAltoQueToca.toFixed(0) + "m"}`,
      );
    }
    if (i % 20 === 0) {
      const renglon = (
        `${t.toFixed(0)}s ${etapa}/${fase} ${s.airspeed.toFixed(0)}m/s gas ${c.throttle.toFixed(1)} ${alto(s).toFixed(0)}m ${s.onGround ? "tierra" : "aire"} ${s.onRunway ? "enPista" : "fuera"} ${desvio(s).toFixed(0)}m umbral ${alUmbral(s).toFixed(0)}m coche ${alCocheAhora < 0 ? "—" : `${alCocheAhora.toFixed(0)}/${ladoDelCoche.toFixed(0)}`} v${aDonde} suelo ${s.heightAboveGround.toFixed(0)}m en ${s.position.x.toFixed(0)},${s.position.z.toFixed(0)} ${tarjeta.dibujo || "—"}` +
          /*
           * Y con qué ala y a qué se iba (H132): el alabeo, el ángulo de ataque
           * contra el del avisador, la indicada contra la que pedía el tramo,
           * la altura que pedía, la palanca y los flaps. Tras la ida al aire por
           * toma larga en Los Rodeos el JAZ 90 bajó doscientos metros virando y
           * esta línea no decía si era el gas, el alabeo o el ala.
           */
          ` · alabeo ${(((o.actitud?.().alabeo ?? 0) * 180) / Math.PI).toFixed(0)}° α ${(((s.alpha ?? 0) * 180) / Math.PI).toFixed(1)}/${(((s.stallWarningAlpha ?? 0) * 180) / Math.PI).toFixed(1)}°` +
          ` ias ${(o.velocidadDeCabina?.() ?? 0).toFixed(0)}kt pide ${(velocidadDelTramo(aDonde, s) * 1.94384).toFixed(0)}kt a ${ultimoAltoQueToca === null ? "—" : ultimoAltoQueToca.toFixed(0)}m` +
          ` elev ${c.elevator.toFixed(2)} flaps ${(o.controles?.().flaps ?? 0).toFixed(2)}/${(o.palancaDeFlaps?.() ?? 0).toFixed(2)} rumbo ${((s.heading * 180) / Math.PI).toFixed(0)}°` +
          // Y el gas que de verdad llega, el tren y si recupera la velocidad (H133).
          ` · gas que llega ${gasQueLlega.toFixed(2)} tren ${(o.controles?.().tren ?? 0).toFixed(1)}${recuperando ? " · RECUPERA" : ""}`
      );
      linea.push(renglon);
      // Y el circuito de después de irse al aire por la toma, aunque el vuelo acabe bien: ver `trazaTrasIrse`.
      if (idaPorLaToma && etapa === "subir" && trazaTrasIrse.length < 150) trazaTrasIrse.push(renglon);
    }
    /*
     * Lo que tapa los sellos, a la velocidad a la que se celebran. Ver `tapaSellos`.
     *
     * Y el reloj se suelta al dejar de rodar despacio, no en cada paso que no
     * se muestrea: con el `i % 5` en la misma condición que el `else`, cuatro
     * pasos de cada cinco lo ponían a cero y cada muestra sumaba cero
     * segundos. Desde que se puso (tanda 29) no midió nada: en la ronda de la
     * tanda 35, La Palma con fila apagó con tres sellos por celebrar y la
     * sonda no dijo qué los tapó.
     */
    if (toco > 0 && s.onGround && s.groundSpeed < 15) {
      if (i % 5 === 0) {
        const dtTapa = tapaSellos.t === null ? 0 : t - tapaSellos.t;
        tapaSellos.t = t;
        if ((o.sellos?.()?.porCelebrar ?? []).length) {
          const b = o.bocaAhora?.();
          const voz = b?.ocupada ? b.ultima || "?" : b?.espera?.length ? `en cola ${b.espera[0]}` : "";
          const tar = tarjeta && tarjeta.prioridad > 0 && tarjeta.queda > 0 ? tarjeta.dibujo || "?" : "";
          tapaSellos.despacio += dtTapa;
          if (voz) tapaSellos.voz[voz] = (tapaSellos.voz[voz] ?? 0) + dtTapa;
          if (tar) tapaSellos.tarjeta[tar] = (tapaSellos.tarjeta[tar] ?? 0) + dtTapa;
          if (!voz && !tar) {
            tapaSellos.libre += dtTapa;
            tapaSellos.hueco += dtTapa;
            tapaSellos.huecoMasLargo = Math.max(tapaSellos.huecoMasLargo, tapaSellos.hueco);
          } else tapaSellos.hueco = 0;
        }
      }
    } else tapaSellos.t = null;

    if (enElDestino && i % 20 === 0) {
      const p = pistaAhora();
      for (const a of o.trafico?.() ?? []) {
        traficoVistoAlli++;
        traficoMasLejosAlli = Math.max(
          traficoMasLejosAlli,
          Math.round(Math.hypot(a.x - p.x, a.z - p.z)),
        );
      }
    }

    // ── El piloto ────────────────────────────────────────────────────────
    /*
     * **Y si la torre te manda al aire porque la pista está ocupada, se va.**
     *
     * Con `mandarFrustrar("nunca")` no hay órdenes sorteadas, pero sí la de
     * verdad: detrás de uno que aterriza antes y no ha dejado la pista, al
     * llegar a la altura de decisión la torre te manda al aire. Bajar igual
     * es llevarse el avión de delante, y el vuelo se acaba en percance. Así
     * que se hace lo que se enseña: subir por el eje y dar otra vuelta al
     * circuito. Ver `autorizarCuandoToque` en `game.ts`.
     */
    /*
     * **Y quién entra en la pista, y dónde estábamos entonces.** Una orden de
     * irse por pista ocupada puede ser la torre haciendo bien su trabajo —el de
     * delante tarda en dejarla— o la torre dejando entrar a uno con nosotros
     * ya en final corta. El parte de la orden solo decía «pistaOcupada», y eso
     * no distingue las dos.
     */
    if (t >= 1) {
      const encima = (o.trafico?.() ?? []).filter((a) => a.enLaPista);
      for (const a of encima) {
        if (enLaPistaAntes.has(a.matricula) || entradasEnLaPista.length >= 40) continue;
        let umbral = null;
        try {
          umbral = Math.round(alUmbral(s));
        } catch {
          // Aún sin pista a la que medir.
        }
        entradasEnLaPista.push({
          t: +t.toFixed(1),
          quien: a.matricula,
          llegando: a.llegando,
          alto: Math.round(a.y - (o.cotaDePistaDeAhora?.(a.x, a.z) ?? 0)),
          nosotros: { etapa, umbral, alto: s.onGround ? 0 : Math.round(alto(s)) },
          // Lo que veía la torre de ti al entrar él, y quién tapaba tu salida (H68). Solo se lee.
          torre: (() => {
            try {
              const j = o.juegoParaTrazas?.();
              const l = j?.tuLlegada?.();
              const r = (x) => (typeof x === "number" ? Math.round(x) : x ?? null);
              const p = j?.tuLlegadaParaLaTorre?.();
              const d = (o.traficoPorDentro?.() ?? []).find((x) => x.matricula === a.matricula);
              return {
                fase: j?.faseDeAhora ?? null,
                alUmbral: r(l?.alUmbral),
                llegada: r(l?.llegada),
                circuito: r(l?.porElCircuito),
                ruta: r(l?.deRuta),
                paraLaTorre: p ? `${Math.round(p.segundos)} s ${p.donde}` : null,
                tapan: (j?.trafico?.tapanTuSalida?.() ?? []).map((q) => `${q.matricula} ${Math.round(q.leHace)}+${Math.round(q.espera)}${q.enLaPista ? " en pista" : ""}`),
                porTuSalida: o.porTuSalida?.() ?? null,
                suyo: d ? `${d.tipo} ${d.camino} ${d.recorrido}/${d.espera}/${d.despega}` : null,
              };
            } catch (e) {
              return String(e).slice(0, 120);
            }
          })(),
        });
      }
      enLaPistaAntes.clear();
      for (const a of encima) enLaPistaAntes.add(a.matricula);
    }
    {
      const hayOrden = !!o.ordenDeFrustrar?.();
      if (hayOrden && !habiaOrden) {
        const sp = o.sendaYPermiso?.() ?? {};
        ordenesDeIrse.push({
          // Y quién había en la pista y qué esperaba turno en la boca.
          encima: (o.trafico?.() ?? [])
            .filter((a) => a.enLaPista)
            .map((a) => `${a.matricula}${a.llegando ? " llegando" : ""}`),
          boca: o.bocaAhora?.()?.espera ?? null,
          t: +t.toFixed(1),
          porque: o.porQueMandaron?.() ?? null,
          alto: Math.round(alto(s)),
          pies: Math.round(alto(s) / 0.3048),
          puntos: sp.puntos ?? null,
          permiso: sp.permiso ?? null,
          permisosDados: sp.permisosDados ?? null,
          faseDeLaTorre: sp.faseDeLaTorre ?? null,
          vertical: +s.verticalSpeed.toFixed(1),
          motivo: o.porQueSeMando?.() ?? null,
          enElDestino: !!enElDestino,
        });
      }
      habiaOrden = hayOrden;
    }
    if (enElDestino && s.onGround && vocesAlTocar === null) {
      vocesAlTocar = o.habladasTotal?.() ?? null;
      cantadosAlTocar = (o.cantados?.() ?? []).length;
      laFinalDeAlli.permisosAlTocar = o.sendaYPermiso?.()?.permisosDados ?? null;
      laFinalDeAlli.alTocar = {
        gas: +c.throttle.toFixed(2),
        frenosDeTierra: o.frenosDeTierra?.() ?? null,
      };
    }
    if (enElDestino && !s.onGround && vocesAlTocar === null) {
      if (laFinalDeAlli.permisosAlCruzar === null)
        laFinalDeAlli.permisosAlCruzar = o.sendaYPermiso?.()?.permisosDados ?? null;
      const dentro = !!o.enLaFinalDeLaTorre?.();
      if (dentro) {
        laFinalDeAlli.masBajo = Math.min(laFinalDeAlli.masBajo, alto(s));
        laFinalDeAlli.subidaMaxima = Math.max(
          laFinalDeAlli.subidaMaxima,
          alto(s) - laFinalDeAlli.masBajo,
        );
      }
      if (laFinalDeAlli.estaba && !dentro)
        laFinalDeAlli.salidas.push({ t: +t.toFixed(1), alto: Math.round(alto(s)), vertical: +s.verticalSpeed.toFixed(1) });
      if (!dentro) laFinalDeAlli.masBajo = Infinity;
      laFinalDeAlli.estaba = dentro;
    }
    if (
      etapa === "final" &&
      !s.onGround &&
      o.ordenDeFrustrar?.() &&
      (o.porQueMandaron?.() === "pistaOcupada" || o.porQueMandaron?.() === "salidaTapada")
    ) {
      if (o.porQueMandaron?.() === "salidaTapada") frustradasPorTuSalida++;
      else frustradasPorLaPista++;
      // El de la cabecera en uso, no el nominal: ver `rumboDeSalida`.
      rumboDeSalida = porDelante()?.h ?? rumboDeSalida;
      aDonde = 1;
      etapa = "subir";
      irseConFlaps(s);
    }
    /*
     * **Y si el juego ya te ha mandado al aire, o la pista se acabó, también.**
     *
     * Solo se obedecía la orden por pista ocupada. La otra —la de la
     * instructora cuando se llega mal a la altura de decisión— se dejaba
     * pasar, y con la avioneta salía bien: se enderezaba y tocaba. Con el JAZ
     * 90 en Los Rodeos, no: cruzó el umbral a sesenta metros, el juego dio la
     * frustrada, y el piloto siguió pidiendo «cero metros sobre la pista» más
     * allá del final del asfalto, o sea sobre el terreno que viene detrás.
     * Tocó monte a 120 m/s y cinco kilómetros y medio pasado el umbral: era
     * el «percance: fuera» del banco, y no el circuito.
     *
     * Renunciar es ganar: si el juego ya ha pasado a «en vuelo» con el umbral
     * a la espalda, o si el avión vuela por delante del final de la pista, se
     * sube por el eje y se da otra vuelta, que es lo que se enseña.
     */
    if (etapa === "final" && !s.onGround && alto(s) > 30) {
      const r = pistaAhora();
      const pasado = alUmbral(s) < -(r.length - (r.desplazado ?? 0));
      if (pasado || (fase === "en-vuelo" && alUmbral(s) < 0)) {
        frustradasPorElJuego++;
        rumboDeSalida = porDelante()?.h ?? rumboDeSalida;
        aDonde = 1;
        etapa = "subir";
        irseConFlaps(s);
      }
    }
    /*
     * **Y si se pasa la zona de toma sin tocar, al aire** (H108), con la
     * regla del juego: ver `al-aire-por-larga.mjs`. Renunciar es ganar, y la
     * toma buena es la de la vuelta siguiente. El obediente no: hace lo que le
     * dicen, y esto se lo dice el juego.
     */
    // Lo que pasa en los veinte segundos de después de la ida por la toma: ver `idaPorLaToma`.
    if (idaPorLaToma && t - idaPorLaToma.t <= 20) {
      const nudos = s.airspeed / 0.514444;
      if (s.onGround && !idaPorLaToma.rozo)
        idaPorLaToma.rozo = { t: +t.toFixed(1), pasado: Math.round(-alUmbral(s)), nudos: Math.round(nudos), gas: +c.throttle.toFixed(2) };
      if (idaPorLaToma.rozo) idaPorLaToma.masNudos = Math.max(idaPorLaToma.masNudos, Math.round(nudos));
      try {
        idaPorLaToma.masAlto = Math.max(idaPorLaToma.masAlto, Math.round(alto(s)));
      } catch {
        // Sin pista a la que medir.
      }
    }
    /*
     * **Y si esa ida al aire ya no sube, la toma está hecha y se frena** (H223),
     * si cabe: ver `laTomaLargaSeFrena`. Lo decidido se queda para esta toma:
     * quien ha decidido posarse no se va dos segundos después, más lento y con
     * menos pista. La toma larga a propósito de `OGA_TOMA_LARGA` se va siempre,
     * que es lo que viene a provocar.
     */
    if (etapa !== "final") seQuedaEnLaToma = false;
    if (etapa === "final" && !s.onGround && !obedienteEnElBanco && !seQuedaEnLaToma) {
      const r = pistaAhora();
      const pasado = -alUmbral(s);
      const queda = r.length - (r.desplazado ?? 0) - pasado;
      const seVa = globalThis.__alAirePorLarga({
        ruedas: alto(s) - (suyas.tren ?? 0),
        pasado,
        zona: recogida?.zona ?? zonaDeTomaDeAhora(),
        queda,
      });
      const alQueVaLaIda = seVa && !forzandoLaLarga() ? aLoQueVaLaIda(s) : Infinity;
      if (
        seVa &&
        globalThis.__laTomaLargaSeFrena({
          cabeceo: cabeceoDe(s),
          alQueVaLaIda,
          queda,
          porElSuelo: porElSuelo(s),
          frenadaEn: suyas.frenadaEn,
          tomaA: suyas.tomaA,
        })
      ) {
        seQuedaEnLaToma = true;
        tomasLargasFrenadas.push({
          t: +t.toFixed(1),
          pasado: Math.round(pasado),
          ruedas: +(alto(s) - (suyas.tren ?? 0)).toFixed(2),
          nudos: Math.round((o.velocidadDeCabina?.() ?? s.airspeed * 1.94384)),
          cabeceo: +((cabeceoDe(s) * 180) / Math.PI).toFixed(1),
          ida: +((alQueVaLaIda * 180) / Math.PI).toFixed(1),
          queda: Math.round(queda),
          paraParar: Math.round(suyas.frenadaEn * (porElSuelo(s) / suyas.tomaA) ** 2),
        });
      } else if (seVa) {
        frustradasPorLaToma++;
        idaPorLaToma ??= {
          t: +t.toFixed(1),
          pasado: Math.round(pasado),
          ruedas: +(alto(s) - (suyas.tren ?? 0)).toFixed(2),
          nudos: Math.round(s.airspeed / 0.514444),
          rozo: null,
          masNudos: 0,
          masAlto: 0,
        };
        rumboDeSalida = porDelante()?.h ?? rumboDeSalida;
        aDonde = 1;
        etapa = "subir";
        irseConFlaps(s);
      }
    }
    /*
     * **Y si no se llega estabilizado a la puerta, al aire** (ver
     * `la-puerta-estabilizada.mjs`): a quinientos pies en visual y a mil en
     * instrumental, «requires an immediate go-around». Una vez por final, en
     * cuanto se pasa la puerta, y dos veces como mucho. El obediente no: hace
     * lo que le dice el juego.
     */
    if (etapa === "final" && !s.onGround && !obedienteEnElBanco && enLaPuerta && !enLaPuerta.juzgada) {
      enLaPuerta.juzgada = true;
      const fallos = globalThis.__fallosDeLaPuerta(enLaPuerta, {
        llevaFlaps: !!suyas.llevaFlaps,
        trenRetractil: !!suyas.trenRetractil,
      });
      if (
        globalThis.__seVaPorLaPuerta({
          fallos,
          empezoPorDebajo: enLaPuerta.empezoPorDebajo,
          yaSeFue: frustradasPorLaPuerta,
        })
      ) {
        frustradasPorLaPuerta++;
        idasPorLaPuerta.push({ t: +t.toFixed(1), pies: enLaPuerta.pies, fallos });
        rumboDeSalida = porDelante()?.h ?? rumboDeSalida;
        aDonde = 1;
        etapa = "subir";
        irseConFlaps(s);
      }
    }
    /*
     * **Y una final que se deja es una final que no cuenta.** Al irse al aire
     * se olvidan la recogida y la puerta: lo que se mide es la final que
     * acabó tocando.
     */
    if (etapa !== "final" && etapa !== "frenar" && recogida) recogida = null;
    /*
     * Y el obediente, igual: lo pedido en una final que se deja no vale para
     * la siguiente. Se arma en la final —ver `obediente`—.
     */
    if (obedienteEnElBanco) {
      if (etapa === "subir" && aDonde < 3 && (obediente.nariz !== null || obediente.quitado)) {
        obediente.nariz = null;
        obediente.suma = 0;
        obediente.reloj = null;
        obediente.quitado = false;
        obediente.gasAjeno = false;
      }
      obediente.armado = etapa === "final" || etapa === "frenar";
    }
    if (etapa !== "subir") frustrada = null;
    topeDeInclinacion =
      etapa === "final" || (etapa === "subir" && aDonde >= 3)
        ? TOPE_DE_INCLINACION_EN_LA_BASE
        : TOPE_DE_INCLINACION;
    manoDeLaFinal = etapa === "final";
    if (etapa === "subir" && (enLaPuerta || masAltoEnFinal > 0)) {
      enLaPuerta = null;
      masAltoEnFinal = 0;
      // La vuelta es por el circuito, que entra alineado: ver `aLaVista`.
      aLaVista = null;
      finalALaVista = false;
      finalLarga = false;
      gasQueSostiene = 0;
      errorDeGasAntes = null;
      velocidadesDeFinal.length = 0;
      sendaSinPerseguir = null;
      alturaPlaneada = null;
      empezoLaRecogida = null;
      sendaSencilla = 0;
      bajadaReciente.length = 0;
      velocidadReciente.length = 0;
      rumboReciente.length = 0;
    }
    if (etapa === "arrancar") {
      /*
       * **Y con tripulación de cabina, después de los toboganes**, que es como
       * arranca un piloto de verdad: el crosscheck va con las puertas
       * cerradas, antes del arranque, y arrancado ya no se dice. El banco
       * arrancaba en el primer fotograma y se lo comía. Con su tope: una espera
       * sin salida es un banco colgado. Ver `listoParaArrancarParaBanco`.
       */
      esperandoParaArrancar += paso;
      const aLosToboganes =
        fase === "estacionado" &&
        o.listoParaArrancar?.() === false &&
        esperandoParaArrancar < 60;
      /*
       * **Y del puesto de contacto se sale empujado, con la baliza y la llave.**
       *
       * Desde que los reactores salen de Los Rodeos empujados por un tractor
       * —ver `prepararElRemolque` en `game.ts`—, este piloto se quedaba en el
       * puesto: escribía `engineOn` en los mandos, como siempre, y así no
       * pasaba por la llave, que con el tractor enganchado no arranca sino que
       * pide el empuje, ni encendía la baliza, sin la que el tractor no empuja.
       * Con los motores en marcha y el tractor enganchado la fase se calla
       * —ver `elRemolqueLlevaLaSalida`— y nadie pedía nada: el JAZ 90 de
       * Guyrami pasó 296 s en «arrancando», sin rodar un metro y sin tarjeta.
       * Quien juega no llega ahí: su llave, su tecla y su tarjeta pasan por
       * `toggleEngine`. Así que el banco hace lo que hace quien juega, con los
       * mismos mandos: la baliza, la llave para pedir el empuje y, empujando,
       * la llave otra vez para arrancar; y no rueda hasta que lo sueltan.
       */
      const elRemolque = o.inicio?.()?.remolque ?? null;
      if (elRemolque && elRemolque.fase !== "libre" && o.tocarMando) {
        c.throttle = 0;
        c.brakes = aLosToboganes ? 1 : 0;
        if (!aLosToboganes) {
          // El power-back (H165): primero los motores, con la llave, y con ellos en marcha, la llave lo pide.
          if (elRemolque.porPotencia && elRemolque.fase === "enganchado" && !o.controles().engineOn) o.tocarMando("motor");
          else if (elRemolque.fase === "enganchado") {
            if (!elRemolque.baliza) o.tocarMando("baliza");
            else if (!empujePedido) {
              o.tocarMando("motor");
              empujePedido = true;
            }
          } else if (!o.controles().engineOn) o.tocarMando("motor");
        }
        // Los mandos de este banco se escriben enteros cada fotograma: el
        // motor, como lo dejó la llave, que si no lo apagaría por detrás.
        c.engineOn = !!o.controles().engineOn;
      } else {
        c.engineOn = !aLosToboganes;
        c.brakes = aLosToboganes ? 1 : 0;
        if (fase === "rodando" || fase === "arrancando") etapa = "rodar";
        /*
         * **Y si al soltarlo ya está en su punto de espera, a esperar** (H169). Del 23 de Los Rodeos por la 12 el
         * power-back acaba en el eje de la R, junto a la R4, y el juego pasa a «esperando» antes de soltarlo: no hay
         * «rodando». Este piloto solo salía de aquí por «rodando» o «arrancando», y se quedaba parado con el despegue
         * autorizado y la luz verde hasta que el banco lo daba por atascado. Quien juega sigue la raya y la tarjeta.
         */
        else if (fase === "esperando" || fase === "autorizado" || fase === "alineando") {
          etapa = "esperar";
          idaSinRodar = true;
        }
      }
    } else if (etapa === "rodar") {
      tiempoDeRodajeIda += paso;
      if (antesIda)
        idaMetros += Math.hypot(
          s.position.x - antesIda.x,
          s.position.z - antesIda.z,
        );
      antesIda = { x: s.position.x, z: s.position.z };
      {
        const r = o.ruta();
        let suma = 0;
        for (let i = 0; i < r.length - 1; i++)
          suma += Math.hypot(r[i + 1][0] - r[i][0], r[i + 1][1] - r[i][1]);
        largoDeLaIda = Math.max(largoDeLaIda, suma);
        /*
         * Lo que queda es `restante`, el número con el que el juego te da por
         * llegado a la raya; `ruta()` es la ruta entera y su largo no baja
         * rodando. Con él se contaba lo que faltaba (tanda 36): el que llega
         * se traía en cuanto la ida entera cabía en su adelanto, y la espera
         * a unos metros de la raya no saltaba nunca.
         */
        const restante = o.rodajeAsi?.()?.restante ?? -1;
        quedaDeIda = restante >= 0 ? restante : suma;
        idaComoPideElJuego = Math.max(idaComoPideElJuego, o.segundosDeLaRuta?.() ?? 0);
        /*
         * El que llega mientras esperas: se le trae cuando lo que te falta
         * para la raya —lo que queda de ruta, a lo que tarda la ruta entera—
         * es lo que tarda él de su viento en cola a la final. Si nadie de la
         * frecuencia está libre, se vuelve a pedir en el paso siguiente. Ver
         * `LLEGA_AL_ESPERAR`.
         */
        if (llegaAlEsperar && !llegaAlEsperar.quien && largoDeLaIda > 0) {
          const faltan = (Math.min(quedaDeIda, largoDeLaIda) / largoDeLaIda) * idaComoPideElJuego;
          if (faltan <= ADELANTO_DEL_QUE_LLEGA) {
            llegaAlEsperar.intentos++;
            llegaAlEsperar.desde ??= +t.toFixed(0);
            const quien = o.traerAAterrizar?.() ?? null;
            if (quien) {
              llegaAlEsperar.quien = quien;
              llegaAlEsperar.traido = +t.toFixed(0);
              llegaAlEsperar.faltaban = Math.round(faltan);
            }
          }
        }
      }
      // La velocidad la pide el juego, y al final de la ruta pide cero: el
      // avión se para solo encima de la raya. Ver `calcularVelocidades`.
      const quiere = o.rodaje() ?? 9;
      c.throttle = porElSuelo(s) < quiere ? 0.6 : 0;
      c.brakes = porElSuelo(s) > quiere + 2 ? 1 : 0;
      /*
       * **Y si se llega a la raya antes de que él gire a la base, se le espera
       * a unos metros de ella**, con el freno puesto, hasta que esté en la
       * fila de llegadas (`secuencia`). El momento de traerle sale de lo que
       * el juego calcula que falta de ida, y eso no es lo que se tarda: en
       * Pettirossi la ida son 52 s y él tarda 80 de su viento en cola a la
       * final, y en Los Rodeos se calcularon 62 s y se rodaron 25. En las dos,
       * en la ronda de la tanda 36, se llegó a la raya con él todavía sin
       * girar, la torre dejó salir antes que él, que es lo que toca, y no hubo
       * condicional que mirar. Esperar el tiempo calculado no lo arregla:
       * hay que mirar dónde está él. Con tope, `MAS_DE_ESPERA` después de lo
       * que él tarda: si no gira, se sigue y el rojo lo dice. Lo esperado
       * no es rodaje y se descuenta de la ida. Ver `ADELANTO_DEL_QUE_LLEGA`.
       */
      /*
       * Y si todavía no se ha podido traer a nadie —todos los de la frecuencia
       * van por la mitad de su vuelo—, se espera igual, mientras se sigue
       * pidiendo: en Los Rodeos, en el primer tramo de la tanda 37, nadie quedó
       * libre en 662 intentos y se llegó a la raya sin él. Con el mismo tope,
       * desde el primer intento; sin haberlo intentado, no se espera.
       */
      if (
        llegaAlEsperar &&
        quedaDeIda < ANTES_DE_LA_RAYA &&
        (llegaAlEsperar.traido ?? llegaAlEsperar.desde) !== null &&
        t - (llegaAlEsperar.traido ?? llegaAlEsperar.desde) < ADELANTO_DEL_QUE_LLEGA + MAS_DE_ESPERA &&
        !(
          llegaAlEsperar.quien &&
          (o.secuencia?.() ?? []).some((x) => x.matricula === llegaAlEsperar.quien)
        )
      ) {
        llegaAlEsperar.esperado += paso;
        c.throttle = 0;
        c.brakes = 1;
      }
      c.aileron = timon(s, ruta);
      if (tiempoDeRodajeIda - (trazaIda.at(-1)?.t ?? -9) >= 2)
        trazaIda.push({
          t: +tiempoDeRodajeIda.toFixed(0),
          v: +porElSuelo(s).toFixed(1),
          quiere: +quiere.toFixed(1),
          detras: o.detrasDeQuien?.() ?? null,
          corta: o.paradaDeTuRaya?.() ?? null,
          va: Math.round(o.rodajeAsi?.().recorrido ?? -1),
          fase,
          x: Math.round(s.position.x),
          z: Math.round(s.position.z),
        });
      /*
       * **El rato perdido por tráfico, con la cuenta del banco de despegue**
       * —ver `perdidoPorTrafico` en `verificar-despegue.mjs`, con el porqué de
       * cada caso—: parado detrás de uno de tu raya o dando paso al que viene
       * de frente, el rato entero; rodando detrás de uno, lo que se tarda de
       * más frente al paso medio que pide la ruta. Sin nadie delante, nada.
       */
      {
        const recorrido = o.rodajeAsi?.().recorrido ?? null;
        const delante = o.detrasDeQuien?.() ?? null;
        const quien = delante === "cola" ? "de tu cola" : "parado";
        const anotar = (motivo, segundos) => {
          perdidoPorTrafico += segundos;
          porQuienSePerdio.set(motivo, (porQuienSePerdio.get(motivo) ?? 0) + segundos);
        };
        if (porElSuelo(s) < 0.5) {
          const corte = o.paradaDeTuRaya?.() ?? null;
          const cortada = corte !== null && recorrido !== null && corte - recorrido < 30;
          if (quiere < 0.5 && delante) anotar(`detrás de uno ${quien}`, paso);
          else if (quiere < 0.5 && cortada) anotar("dando paso a uno que viene de frente", paso);
        }
        if (fase === "arrancando" && porElSuelo(s) < 0.5 && quiere < 0.5 && delante) {
          andaConUnoDelante.visto = true;
          if (tarjeta?.dibujo === "helice") {
            andaConUnoDelante.ahora += paso;
            andaConUnoDelante.mas = Math.max(andaConUnoDelante.mas, andaConUnoDelante.ahora);
          } else andaConUnoDelante.ahora = 0;
        } else andaConUnoDelante.ahora = 0;
        /*
         * Rodando detrás, de segundo en segundo y no muestra a muestra: lo
         * recorrido viene en metros enteros, y en una décima de segundo se
         * avanza uno o ninguno.
         */
        if (delante && recorrido !== null && porElSuelo(s) >= 0.5) {
          detrasDesde ??= { t: 0, m: recorrido };
          detrasDesde.t += paso;
          if (detrasDesde.t >= 1 && largoDeLaIda > 0 && idaComoPideElJuego > 0) {
            const avance = Math.max(0, recorrido - detrasDesde.m);
            const perdido = Math.max(0, detrasDesde.t - avance * (idaComoPideElJuego / largoDeLaIda));
            if (perdido > 0) anotar(`rodando detrás de uno ${quien}`, perdido);
            detrasDesde = null;
          }
        } else detrasDesde = null;
      }
      if (fase === "esperando" || fase === "autorizado") {
        etapa = "esperar";
        // Y dónde está el que llega al llegar tú a la raya. Ver `LLEGA_AL_ESPERAR`.
        if (llegaAlEsperar && llegaAlEsperar.alLlegar === null) {
          const suyo = (o.secuencia?.() ?? []).find((x) => x.matricula === llegaAlEsperar.quien);
          const por = o.porQueEsperas?.() ?? null;
          llegaAlEsperar.alLlegar = {
            t: +t.toFixed(0),
            fase,
            alUmbral: suyo ? Math.round(suyo.alUmbral) : null,
            enFinal: suyo?.enFinal ?? null,
            porQue: por ? `${por.porque} ${por.matricula ?? "—"}` : null,
          };
        }
      }
    } else if (etapa === "esperar") {
      c.throttle = 0;
      c.brakes = 1;
      /*
       * **Y el compensador a su marca de despegue**, como quien juega con la
       * lista: la aguja a la franja que pinta el indicador TRIM. Se pone una
       * vez, y si ya está en la franja no se toca. Ver
       * `flight/compensador-de-despegue.ts`.
       */
      const compensa = o.compensadorDeDespegue?.();
      if (compensa && (c.trim < compensa.desde || c.trim > compensa.hasta)) c.trim = compensa.marca;
      if (fase === "autorizado" || fase === "alineando") etapa = "entrar";
    } else if (etapa === "entrar") {
      c.brakes = 0;
      /*
       * **Y si toca back-taxi, se hace.**
       *
       * Esto pasaba a despegar en cuanto el avión estaba en pista y apuntando
       * al rumbo de salida, sin mirar si el plan le mandaba rodar hasta el otro
       * extremo primero. Donde la plataforma cae junto a la cabecera contraria
       * —Pettirossi— el avión entra ya apuntando bien y **con ocho metros de
       * pista por delante**: el banco aceleraba ahí mismo, se iba al campo y
       * despegaba pasado el final, y el vuelo se daba por bueno.
       *
       * O sea que el banco no había volado un back-taxi **nunca**, y por eso
       * nadie vio que en esos campos no salían ni V1 ni Vr: la fase no llegaba
       * a cambiar porque el avión nunca llegaba al punto de girar.
       *
       * Mientras el plan diga back-taxi se rueda por la raya, como haría
       * cualquiera siguiendo la línea verde.
       */
      /*
       * **Y la media vuelta se da siguiendo la raya, y a la velocidad que
       * pide el juego.**
       *
       * Fuera del back-taxi esto apuntaba el morro al rumbo de la pista y
       * rodaba a ocho metros por segundo sin freno. Pisando la pista ya
       * derecho vale; con el morro al revés —que es como se acaba un
       * back-taxi— es dar la vuelta a esa velocidad, y con el JAZ 90 eso pide
       * un radio de once metros donde la raya dibuja uno de cuatro. Mientras
       * el morro no mire hacia donde se despega, se sigue la raya como
       * cualquiera, frenando lo que haga falta.
       */
      const torcido =
        ruta.length > 1 && Math.abs(error(rumboPista, s.heading)) > 0.5;
      /*
       * **Y la raya se sigue hasta el eje, no hasta el borde.**
       *
       * Entrando por una intersección, el morro baja de los veintiocho grados
       * de `torcido` a media curva, todavía pisando el borde, y desde ahí esto
       * se ponía al rumbo de la pista donde estuviera y daba gas. Medido en Los
       * Rodeos: la carrera empezaba a veintiséis o veintiocho metros del eje en
       * el JAZ 25, el JAZ 60 y el JAZ 50, y el timón la enderezaba despacio o
       * nunca. El juego no lo da por alineado —doce metros, ver `alineado` en
       * `flight/vuelo.ts`— y no pasaba a «despegando» hasta estar en el aire, o
       * no pasaba: ni V1, ni rotar, ni el sello del primer despegue según el
       * vuelo. Hacía bien. La raya del juego
       * lleva al eje (`entradaEnPista` en `world/plan-de-vuelo.ts`), y se
       * sigue hasta estar en él, como cualquiera.
       */
      const fueraDelEje =
        ruta.length > 1 && s.onRunway && Math.abs(desvio(s)) > EN_EL_EJE;
      if (fase === "back-taxi" || torcido || fueraDelEje) {
        const quiere = o.rodaje() ?? 9;
        c.throttle = porElSuelo(s) < quiere ? 0.6 : 0;
        c.brakes = porElSuelo(s) > quiere + 1 ? 1 : 0;
        c.aileron = timon(s, ruta);
      } else {
        c.throttle = porElSuelo(s) < 8 ? 0.5 : 0;
        c.aileron = s.onRunway ? alRumbo(s, rumboPista) : timon(s, ruta);
        if (s.onRunway && Math.abs(error(rumboPista, s.heading)) < 0.15) {
          /*
           * **Y alineado detrás del que aterriza, se espera en el eje** (H115):
           * la condicional da la pista para entrar y alinearse, no para
           * despegar; la verde fija llega cuando él la deja.
           */
          if (o.detrasDe?.()) {
            c.throttle = 0;
            c.brakes = 1;
            const u = condicionales.at(-1);
            if (u && u.alineado === null) u.alineado = +t.toFixed(0);
          } else {
            etapa = "despegar";
            timonDeLaCarrera = 0;
          }
        }
      }
      // Los flaps de despegue, ya en la pista: ver `SUBIDA_LIMPIA`.
      if (s.onRunway && SUBE_CON_EL_MORRO && suyas.llevaFlaps) {
        o.pedirFlaps?.(1 / 3);
        flapsDeDespegueFuera = true;
      }
    } else if (etapa === "despegar") {
      c.throttle = 1;
      if (s.onGround && SUBE_CON_EL_MORRO && suyas.llevaFlaps) {
        o.pedirFlaps?.(1 / 3);
        flapsDeDespegueFuera = true;
      }
      // Y la avioneta, los que le pone la instructora: ver `avionetaConLosDeDespegue`.
      if (s.onGround && AVIONETA_COMPLETA) avionetaConLosDeDespegue = true;
      /*
       * **En el eje, apuntando por delante del avión y no del umbral.**
       *
       * Esto apuntaba a un punto fijo a dos mil metros del umbral, y en un
       * aeropuerto donde se entra por una intersección eso puede quedar
       * **detrás**: en Guaraní se entra a 1.522 m del umbral, así que el punto
       * caía a 478 m por delante, el avión lo rebasaba todavía en el suelo a
       * 39 m/s, y el piloto daba media vuelta con alerón a fondo — hacia la
       * fila de hangares. El percance «edificio» que salía en el barrido era
       * eso, y el juego hacía bien en darlo.
       *
       * Apuntar mil metros por delante de donde está el avión no puede quedar
       * detrás de él nunca.
       */
      const p = porDelante();
      c.aileron = p ? alPunto(s, p.x, p.z) : alRumbo(s, rumboPista);
      /*
       * **Y en el suelo, la rueda al mismo eje que el timón.** Ver el timón,
       * más abajo: la rueda apuntaba al punto de `porDelante`, que sale de las
       * cabeceras del aeródromo, y el timón al rumbo y al desvío de la pista
       * del escenario, con los que se mide el eje. No son la misma raya: en la
       * 12 de Los Rodeos, al empezar la carrera del JAZ 90 la rueda pedía 1,6°
       * a la izquierda con el morro ya en el rumbo. A paso de rueda manda ella,
       * y se llevaba el morro a la izquierda mientras el timón tiraba a la
       * derecha.
       */
      /*
       * **Y el alerón al viento, donde la rueda ya no manda.** En el suelo el
       * mando de alabeo es la rueda de morro mientras ella tiene autoridad
       * —entera hasta ocho metros por segundo, nada a los veintiocho—, y
       * metido al viento ahí sería girar hacia el viento. Por encima es lo que
       * hace un piloto con viento cruzado: el alerón del lado del viento abajo,
       * para que el ala de barlovento no se levante al rotar, y menos según
       * corre el avión. El derrape dice de qué lado entra y cuánto: con signo,
       * positivo es viento por la derecha. Mezclado con la rueda no: lo que
       * fuera al viento por ella giraría el morro hacia él.
       */
      /*
       * **Y el timón, que es lo único que dirige a partir de los veintiocho.**
       *
       * La rueda de morro va con el mando de alabeo y **se apaga con la
       * carrerilla**: entera hasta ocho metros por segundo y sin autoridad
       * ninguna a los veintiocho. A partir de ahí lo que dirige es el timón, y
       * este piloto no lo tocaba nunca — ni rodando ni despegando.
       *
       * En Guyrami no se notaba porque la asistencia de rodaje empuja hacia la
       * raya y tapaba el agujero. En Tukã esa asistencia es un tercio, así que
       * el avión entraba en pista descolocado del eje, aceleraba, y a partir
       * de los veintiocho ya no había nada que lo enderezara.
       *
       * Dos términos, que es como se lleva un avión por el eje: adónde apunta
       * el morro y a qué lado del eje se está. El segundo es pequeño a
       * propósito —dos centésimas por metro— porque corregir el desvío con
       * prisa es hacer eses.
       */
      /*
       * **Y el timón, para el eje: con el pie que sostiene el viento y sin
       * esperar a irse.** Eran esos dos términos solos, proporcionales, y un
       * mando proporcional contra algo que empuja siempre del mismo lado se
       * planta donde el error da justo el pie que hace falta. En la 12 de Los
       * Rodeos, con el viento de casa —12 kt del 040, once de cruzado por la
       * izquierda—, lo que empuja el morro hacia el viento crece con la
       * carrera, y el JAZ 50 iba con el timón en 0,46 y el morro seis grados a
       * la izquierda: de 2 a 25 m del eje, y el JAZ 90 de 0 a 28 (#192).
       *
       * Un piloto mira por dónde va a pasar, no solo adónde apunta: el rumbo
       * que lleva de vuelta al eje en unos segundos de carrera —más lejos
       * cuanto más deprisa, para no hacer eses—, el pie que sostiene ese rumbo
       * y que se va quedando puesto mientras el viento siga —lo que acumula—,
       * y el giro que ya lleva, para no pasarse. Afinado en una simulación de
       * mesa con la guiñada del suelo de `fdm.ts`: de 35 m a 2.
       */
      /*
       * Y lo que acumula, solo mientras el pie no está a fondo: acumulando con
       * el timón topado, el JAZ 90 llegó a los veintiocho con todo el pie
       * derecho puesto y se pasó el eje doce grados al otro lado.
       *
       * **En Guyrami, como estaba**: allí la asistencia de rodaje empuja hacia
       * la raya y el modelo sencillo no tiene veleta que aguantar, y su banco
       * pasa entero con los dos términos de antes.
       */
      if (s.onGround && SENCILLO) {
        c.rudder = Math.max(
          -1,
          Math.min(1, error(rumboPista, s.heading) * 1.5 - desvio(s) * 0.02),
        );
      } else if (s.onGround) {
        /*
         * Los dos, el pie y la mano, desde su módulo (H44b), que es el mismo
         * que vuela el banco de despegue: ver `el-eje-de-la-carrera.mjs`.
         */
        /*
         * **Y donde el juego ayuda con el timón en tierra, sin alerón al
         * viento.** Desde #196, en Tukã y Taguató el mando de alabeo en el
         * suelo sigue girando el avión con el timón donde la rueda ya no
         * llega: es el volante de quien juega. Metido al viento por encima de
         * los veintiocho, giraba el morro hacia él. Medido en la mesa con el
         * viento de casa de Los Rodeos: el JAZ 120 en Tukã se iba 13 m a la
         * derecha, y sin ese alerón ningún avión pasa de un metro del eje (H15a,
         * ADR 0002). En Taguato Ruvicha el alerón sigue siendo alerón.
         */
        const conAyudaEnTierra =
          (o.juegoParaTrazas?.()?.flight?.layers?.autoRudder ?? 0) > 0;
        const pies = globalThis.__elEjeDeLaCarrera({
          rumboPista,
          rumbo: s.heading,
          desvio: desvio(s),
          porElSuelo: porElSuelo(s),
          giro: s.yawRate,
          derrape: s.beta,
          acumulado: timonDeLaCarrera,
          paso,
          conAyudaEnTierra,
        });
        timonDeLaCarrera = pies.acumulado;
        c.rudder = pies.rudder;
        c.aileron = pies.aileron;
      } else c.rudder = 0;
      /*
       * **Se tira para rotar, y en cuanto se vuela se suelta.**
       *
       * Aquí se sostenía media palanca desde los 27 m/s **y también en el
       * aire**, hasta pasar los sesenta metros. Con el mando llegando entero
       * al avión eso es volar medio minuto al borde de la pérdida: en la traza
       * de Guaraní se veía subir a 24 m, caer a 22, subir a 47, caer a 50, con
       * la velocidad bajando de 30 a 22 m/s — un delfín. Y en cuanto la etapa
       * siguiente pedía algo más, se caía.
       *
       * Rotar es un tirón; volar es mantener una velocidad. Son dos cosas
       * distintas y ahora se hacen distinto.
       */
      /*
       * **Y en el aire se pide subir, no se pide una velocidad.**
       *
       * Aquí se sostenía la velocidad de subida y ya está, y eso no sube: un
       * lazo que solo mira la velocidad se conforma con **cualquier** actitud
       * en la que la velocidad cuadre, y la más fácil de todas es el vuelo
       * nivelado. Medido en Tukã, recién despegado: velocidad clavada en 35
       * m/s, palanca en 0,06, y el avión ganando cuarenta centímetros por
       * segundo. Se iba del extremo de la pista a tres metros del suelo y se
       * posaba en el terreno de más allá — con el percance correspondiente.
       *
       * En Guyrami no se veía porque el modelo sencillo sube solo con el gas a
       * fondo: el avión va donde apunta el morro y el morro estaba arriba.
       *
       * `aLaAltura` pide **metros por segundo**, que es lo que se quiere, y ya
       * lleva dentro la única regla que no admite excepción: por debajo de la
       * velocidad de subida no se tira, pase lo que pase.
       */
      /*
       * Y se tira al llegar a **su** velocidad de rotación, con mando de
       * sobra: medio elevador no levanta cinco toneladas y media, y lo que
       * limita el morro en tierra es la geometría del tren y no la palanca.
       */
      /*
       * **Y con los flaps de despegue, se rota a una actitud y no a fondo.**
       * Con ocho décimas sostenidas hasta soltar el suelo, el JAZ 90 con la
       * primera muesca se iba del suelo con 14° de morro y el ala a 13,6°,
       * por encima de los 12,2° a los que suena su avisador con esos flaps:
       * medio segundo de aviso en cada despegue, medido con la traza del ala.
       * Limpio no se veía porque rotaba por debajo de su pérdida limpia y el
       * avión no se iba hasta coger velocidad. Se rota hasta dos grados por
       * debajo del avisador, que en el suelo es el ángulo que lleva el ala, y
       * el resto lo pone la subida.
       */
      const rotarHasta = Math.min(CABECEO_DE_SUBIDA, (s.stallWarningAlpha ?? 1) - 0.035);
      /*
       * **Y a la Vr indicada, no a la verdadera.** Comparaba la verdadera con
       * la Vr de la ficha, que es indicada: en Los Rodeos, a 21 °C, el JAZ 90
       * empezaba a tirar a 117 nudos indicados con la Vr en 129. Ver
       * `enVerdadera`.
       */
      /*
       * **Y la avioneta del modelo completo, igual: a una actitud y a su
       * ritmo** (H34c). Con ocho décimas sostenidas el morro de la JAZ 20
       * llegaba a 16,1°, el ángulo al que toca la cola (`maxGroundPitch`), y
       * el avisador estaba puesto de 0,08 a 0,31 s a dos metros del suelo:
       * en la avioneta eso es la bocina, y suena. Nadie rota un 172 hasta la
       * cola. En la mesa del modelo completo, en Los Rodeos: de 16,1° y medio
       * segundo de bocina a 11,4° y ninguna, despegando 48 m más adelante y
       * pasando los treinta metros 29 m antes. En Guyrami, como estaba: allí
       * el morro en el suelo no lo levanta la palanca.
       */
      c.elevator = s.onGround
        ? s.airspeed > enVerdadera(s, (suyas.rotacion ?? 28) * 0.96)
          ? SUBE_CON_EL_MORRO || AVIONETA_COMPLETA
            ? aSuRitmo(Math.max(0, Math.min(0.8, (rotarHasta - cabeceoDe(s)) * 4)), s)
            : 0.8
          : 0
        : SUBE_CON_EL_MORRO
          ? aSuRitmo(subirDeVerdad(s), s)
          : subirDeVerdad(s);
      if (!s.onGround && alto(s) > 30) {
        despego = t;
        etapa = "subir";
      }
    } else if (
      etapa === "subir" &&
      destino &&
      !enElDestino &&
      cruceroPedido > 0 &&
      alto(s) > 150 &&
      t - despego > 25
    ) {
      // Ver `OGA_CRUCERO`: antes de cruzar, un crucero y una bajada.
      etapa = "crucero";
      cruceroDesde = null;
    } else if (
      etapa === "subir" &&
      destino &&
      !enElDestino &&
      rutaPedida &&
      alto(s) > 150 &&
      t - despego > 25
    ) {
      // Ver `OGA_RUTA`: el trayecto entero, por el plan.
      etapa = "ruta";
    } else if (etapa === "ruta") {
      /*
       * **Por el plan, como lo vuela quien juega**: a su nivel, de punto en
       * punto y bajando por su senda desde el punto de descenso. La palanca y
       * el gas, con el mismo reparto que el crucero de `OGA_CRUCERO`: subiendo,
       * la palanca lleva la velocidad; nivelado y bajando, la altura.
       */
      const j = o.juegoParaTrazas();
      const plan = o.planDeVuelo?.();
      const nav = j.navegacion;
      // La cota a la que se refiere `alto`: la del campo de ahora.
      const base = s.position.y - alto(s);
      const crucero = nav.cruceroPlaneado || base + ALTO_DE_CRUCERO;
      let objetivo = crucero;
      const bajandoYa = !!plan?.bajando;
      if (bajandoYa) {
        const senda = nav.alturaParaElAutomatico(j.lecturaDeRuta());
        if (senda !== null && Number.isFinite(senda)) objetivo = Math.min(crucero, senda);
      }
      const altoQueToca = objetivo - base;
      const subiendo = !bajandoYa && alto(s) < altoQueToca - 30;
      // Ver `gasParaSubir`.
      const gasSubiendo = gasParaSubir(s);
      /*
       * **Bajando, a la marca que pide el juego**, pasada a verdadera: la de
       * descenso de la escalera, que va frenando al acercarse —el área
       * terminal, la aproximación—. Bajaba a 1,2 veces la de circuito en
       * verdadera, y eso arriba es poquísima indicada: el JAZ 60 a 114 nudos a
       * seis mil metros con su mínima del automático en 118 y la escalera
       * pidiendo 200, el JAZ 40 a 88 con la mínima en 94 (enmienda H25e del
       * ADR 0027). En los que llevan gases automáticos —los reactores— esto no
       * manda: con el automático puesto los gases vuelan la marca y pisan el
       * gas del banco. Sin la sonda, como estaba.
       */
      const marca = o.marcaDeVelocidad?.();
      const quiere = bajandoYa
        ? marca
          ? enVerdadera(s, marca * 0.514444)
          : DE_CIRCUITO * 1.2
        : VELOCIDAD_DE_CRUCERO;
      const aSuVelocidad = Math.min(1, (bajandoYa ? 0.35 : 0.55) + (quiere - s.airspeed) * 0.04);
      /*
       * **Y con los gases del juego puestos, el gas no se toca** (H211), como
       * no lo toca quien juega con el automático enganchado. Se escribía a cada
       * vuelta, y `pilotar` lo copia en el avión en cada fotograma: los gases
       * corrigen desde donde está la palanca, un servo de 0,12 por segundo
       * (`gasDeLosAutomaticos`), así que arrancaban siempre del gas del banco
       * y se quedaban en él. Con los gases puestos, el banco no lo escribe y
       * `pilotar` deja el del juego (`gasDeLosGasesEnLaRuta`). El de
       * subir del banco es el del circuito —`gasParaSubir`, que corta por
       * encima de la velocidad de subir del circuito—, y de Los Rodeos a
       * Tenerife Sur el JAZ 90 iba en `FLCH SPD` con 0,08 a 0,19 de gas a 178
       * nudos, pidiendo 250: sin empuje para acelerar, el morro no le dejaba
       * subir, y voló todo el trayecto a 2700 ft con el plan a 9000.
       */
      gasDeLosGasesEnLaRuta = losGasesLlevanElGas(j);
      if (!gasDeLosGasesEnLaRuta) c.throttle = subiendo ? gasSubiendo : Math.max(bajandoYa ? 0.1 : 0.3, aSuVelocidad);
      configurar(s, c, 1);
      const fijo = plan?.fijos?.[plan.activo] ?? null;
      /*
       * **Y con el automático, como lo vuela quien juega.** Con la palanca del
       * banco el crucero era un columpio —de −7 a +6 m/s, hasta 3,9 g y un
       * «stall, stall» a 160 nudos—, y un avión que no se queda nivelado no
       * está nunca en crucero: lo que la cabina deja contar en él no salía, y
       * eso era del banco y no del juego. En cuanto empieza la ruta —ciento
       * cincuenta metros, quinientos pies— se engancha con la ventanilla en el
       * nivel del plan, como el botón, y se le va dando el rumbo al punto
       * siguiente; la bajada desde el punto de descenso la lleva él, por la
       * senda del plan. El gas, el de siempre. Se enganchaba a los trescientos,
       * y entre medias la palanca del banco subiendo despacio hacía sonar el
       * avisador de pérdida a 219 m.
       */
      if (!o.pilotoAutomatico?.() && alto(s) > 150 && !rutaSinAutomatico) {
        o.ponerVentanillaAlt?.(Math.round(crucero / 0.3048 / 100) * 100);
        o.pilotoAutomatico?.(true);
        if (!o.pilotoAutomatico?.()) rutaSinAutomatico = true;
      }
      if (o.pilotoAutomatico?.()) {
        c.aileron = 0;
        c.elevator = 0;
        if (fijo) {
          const objetivos = j.objetivos;
          j.objetivos = {
            ...objetivos,
            rumbo: Math.atan2(fijo.x - s.position.x, -(fijo.z - s.position.z)),
          };
        }
      } else {
        c.elevator = subiendo ? subirDeVerdad(s) : aLaAltura(s, altoQueToca);
        sostenerLaAltura(s, subiendo, altoQueToca);
        if (fijo) c.aileron = alPuntoPorElSuelo(s, fijo.x, fijo.z);
      }
      /*
       * Y se cruza a la final de allí cuando ya se llega a ella: a dos
       * kilómetros del punto donde la pone el cruce —diez antes del umbral,
       * por la ruta de llegada si la hay—, o en cuanto el plan pasa a su
       * tramo final. El salto que queda es de ese tamaño, no el canal entero.
       *
       * **Y lo de la final del plan, antes de que pase** (H218). Esto decía
       * «en cuanto el plan pasa a su tramo final» y no lo miraba, y la torre de
       * allí te ve en final desde ahí: en la RNP 01 de Fuerteventura, a unos
       * catorce kilómetros. El JAZ 60 cruzaba a doce, con el permiso ya dado;
       * el salto es otra situación para el juego (`colocadoParaBanco`), que lo
       * retiraba, y la torre lo volvía a dar entero. Ahora se cruza un
       * kilómetro antes de que el plan entre en su tramo final. Ver
       * `cruce-de-la-ruta.mjs`.
       */
      const u = o.puntoDeFinalDe(0, destino);
      /*
       * Y sin final allí, no se sigue (H209): un destino que no es de este
       * vuelo no da punto, y la ruta lo volaba hasta la final de otro campo
       * con el piloto del trayecto. Ya no se llega aquí —el banco no vuela un
       * destino que no es del vuelo—, pero si se llega, se dice.
       */
      if (!u) return { etapa: "sin destino", destino };
      const enLaRuta = porLaRutaDeLlegada(plan, u, 10000);
      const f = enLaRuta ?? o.puntoDeFinalDe(10000, destino);
      const aLaFinal = f ? Math.hypot(f.x - s.position.x, f.z - s.position.z) : Infinity;
      const alUmbral = u ? Math.hypot(u.x - s.position.x, u.z - s.position.z) : Infinity;
      const finalDelPlan = globalThis.__faltaParaLaFinalDelPlan(plan, s.position.x, s.position.z);
      if (
        aLaFinal < 2000 ||
        (bajandoYa && alUmbral < 11000) ||
        finalDelPlan < globalThis.__cruzaAntesDeLaFinal
      ) {
        // Y a la final, a mano: es lo que hace quien juega antes de los mínimos.
        if (o.pilotoAutomatico?.()) o.pilotoAutomatico(false);
        etapa = "cruzar";
      }
    } else if (etapa === "crucero") {
      /*
       * **Subir, cruzar nivelado y bajar**, recto por el rumbo de salida.
       *
       * El gas y la palanca, con el mismo reparto que el circuito: subiendo,
       * la palanca lleva la velocidad y el gas lo que haga falta; nivelado,
       * el gas la velocidad y la palanca la altura. Bajando, poco gas y la
       * palanca a la altura de abajo, con su bajada limitada.
       */
      if (cruceroDesde === null && alto(s) >= ALTO_DE_CRUCERO - 30)
        cruceroDesde = t;
      const yaBaja = cruceroDesde !== null && t - cruceroDesde >= cruceroPedido;
      const altoQueToca = yaBaja ? ALTO_DE_BAJADA : ALTO_DE_CRUCERO;
      const subiendo = !yaBaja && sigueSubiendo(s, altoQueToca, 15);
      // Ver `gasParaSubir`.
      const gasSubiendo = gasParaSubir(s);
      const aSuVelocidad = Math.min(
        1,
        (yaBaja ? 0.45 : 0.55) + (DE_CIRCUITO - s.airspeed) * 0.04,
      );
      c.throttle = subiendo ? gasSubiendo : Math.max(yaBaja ? 0.2 : 0.3, aSuVelocidad);
      configurar(s, c, 1);
      c.elevator = subiendo ? subirDeVerdad(s) : aLaAltura(s, altoQueToca);
      sostenerLaAltura(s, subiendo, altoQueToca);
      c.aileron = alRumbo(s, rumboDeSalida);
      /*
       * Y se cruza cuando la cabina ya dijo lo de la bajada —o cuando se ve
       * que no lo va a decir—: abajo, y con la orden a la tripulación dicha
       * o con minuto y medio de espera, que es más de lo que tarda.
       */
      const dicha = (o.megafonia?.() ?? []).some((h) =>
        h.includes("comandante.aproximacion"),
      );
      if (
        yaBaja &&
        alto(s) < ALTO_DE_BAJADA + 40 &&
        (dicha || t - cruceroDesde - cruceroPedido > 150)
      )
        etapa = "cruzar";
    } else if (
      (etapa === "cruzar" || (etapa === "subir" && !cruceroPedido && !rutaPedida)) &&
      destino &&
      !enElDestino &&
      alto(s) > 150 &&
      t - despego > 25
    ) {
      /*
       * **Y aquí se cruza el canal.** El vuelo ya cuenta como vuelo —subió
       * más de ciento veinte metros y lleva en el aire más de quince
       * segundos, ver `haVolado`— y el avión se pone a cuatro kilómetros del
       * umbral del otro campo, en su eje y en su senda de tres grados. A
       * partir de aquí la pista, el umbral y la cota son los de allí.
       */
      /*
       * **Y a diez kilómetros, no a cuatro**: a cuatro se llegaba a
       * doscientos veinte metros, por debajo de los mil pies en los que una
       * final tiene que estar ya estabilizada. Desde diez la final pasa por
       * los mil pies —ver `PUERTA_ALTA`— un minuto después de aparecer en
       * ella, que es lo que tarda el automático en asentarse en la senda
       * viniendo de subir: desde siete llegaba a la puerta todavía cogiéndola,
       * bajando a diez metros por segundo.
       */
      const DESDE = 10000;
      const u = o.puntoDeFinalDe(0, destino);
      /*
       * **Y por la ruta de la aproximación, si a diez kilómetros todavía no es
       * recta.** Se ponía el avión siempre en el eje, y en la 18 de La Palma
       * el eje a diez kilómetros es la ladera de Puntallana: su aproximación
       * llega por el mar desde el noreste y entra a la vista en el eje a dos
       * millas y media. Ahí se pone en la ruta del plan, a diez kilómetros del
       * umbral contados por ella, y se vuela por sus puntos hasta la final
       * recta. Ver `porLaRutaDeLlegada`.
       */
      const enLaRuta = u ? porLaRutaDeLlegada(o.planDeVuelo?.(), u, DESDE) : null;
      const f = enLaRuta ?? o.puntoDeFinalDe(DESDE, destino);
      if (!f || !u) return { etapa: "sin destino", destino };
      aLaVista = enLaRuta ? enLaRuta.fijos : null;
      finalALaVista = enLaRuta !== null;
      finalLarga = true;
      const alli = u.suelo;
      const aproximacion = o.avion().aproximacion;
      const enLaSenda = alli + (DESDE + 250) * SENDA + (suyas.tren ?? 0);
      // El obediente, armado antes de ponerlo en la final: ver `obediente`.
      if (obedienteEnElBanco) obediente.armado = true;
      /*
       * **Y el salto, a tiempo real.** Después de colocar se esperan quinientos
       * milisegundos de pared a que el juego cambie de campo, y en ellos no
       * vuela nadie: la palanca en cero y el gas del crucero. Con el reloj a
       * doce eran seis segundos de juego sueltos en la final, y el JAZ 60 de
       * La Gomera los pasaba subiendo hasta seis metros por segundo; con la
       * final de la torre ya puesta, eso era irse al aire. A uno es medio
       * segundo; la vuelta siguiente devuelve el reloj que toque.
       */
      if (relojAhora !== 1) {
        o.acelerar?.(1);
        relojAhora = 1;
      }
      o.colocar(f.x, enLaSenda, f.z, aproximacion + 3, f.h);
      /*
       * **Y un reactor llega a los cuatro kilómetros estabilizado, como uno de
       * verdad**: tren fuera, flaps de aterrizaje y a su velocidad de
       * aproximación en indicada.
       *
       * Se colocaba limpio —tren dentro y flaps arriba, como venía de la
       * subida— y a la Vref más tres metros por segundo en verdadera. Limpio,
       * el JAZ 90 entra en pérdida a su Vref —esa Vref es la de los flaps
       * fuera—, y en Los Rodeos, con el aire del día, 71 m/s de verdadera eran
       * justo su pérdida limpia: aparecía ya con el avisador sonando, se tiraba
       * abajo para coger velocidad y los flaps tardaban dieciocho segundos en
       * salir. Cinco «stall, stall» antes de tener flaps, medidos con la traza
       * del ala. Ningún avión de línea llega así a tres millas: a mil pies ya
       * va configurado y a su velocidad, o se va al aire.
       *
       * Configurar de golpe es tan teletransporte como la posición y la
       * velocidad, y por el mismo motivo: el trayecto entre islas no se vuela.
       * Los flaps y el tren se ponen donde tienen que estar —su palanca y su
       * posición—; desde aquí se mueven solos como siempre.
       */
      /*
       * **Y los demás también**, que ahora vuelan la final como los reactores:
       * configurados y a la Vref más el margen que pide el juego. Ver
       * `configurar` y `margenDeLaFinal`.
       */
      {
        o.colocar(
          f.x,
          enLaSenda,
          f.z,
          enVerdadera(o.estado(), aproximacion + margenDeLaFinal()),
          f.h,
        );
        o.pedirTren?.(true);
        // Y los aerofrenos armados, como en `configurar`.
        o.ponerPalancaDeAerofrenos?.("armada");
        const conFlaps = suyas.llevaFlaps;
        if (conFlaps) o.pedirFlaps?.(1);
        const mandos = o.controles();
        mandos.tren = 1;
        if (conFlaps) mandos.flaps = 1;
      }
      await new Promise((r) => setTimeout(r, 500));
      enElDestino = o.campoDeAhora();
      vocesAlCruzar = o.habladasTotal?.() ?? null;
      cantadosAlCruzar = (o.cantados?.() ?? []).length;
      /*
       * La frecuencia de allí empieza de cero: lo que se dio aquí, aquí se
       * queda. No se vacía nada: cada permiso va con su campo (H190). Con
       * `OGA_RUTA` esto llega con la torre de allí ya hablando, y vaciar aquí
       * tiraba lo que les había dado a los de allí antes del tuyo.
       */
      retencionAlCruzar = o.retencionMasLarga?.() ?? 0;
      if (filaPedida) filaAlLlegar = o.sacarARodar?.() ?? null;
      pista = pistaAhora();
      rumboPista = (pista.heading * Math.PI) / 180;
      umbral = finalAhora(0);
      cotaDePista = umbral ? o.suelo(umbral.x, umbral.z) : 0;
      etapa = "final";
    } else if (etapa === "subir") {
      /*
       * **El circuito, tramo a tramo, que es como se vuela una vuelta.**
       *
       * Esto subía y se iba derecho a buscar la entrada en final desde donde
       * estuviera, y funcionaba en el sentido de que llegaba. Lo que no hacía
       * era **llegar alineado**: medido en los nueve aeropuertos, el avión se
       * plantaba en la altura de decisión entre 63 y 95 metros fuera del eje y
       * hasta 25 grados torcido, y el juego le mandaba irse al aire con toda
       * la razón — eso es una aproximación no estabilizada de manual, y
       * mandar al aire es lo que hace un instructor. Consecuencia: la tarjeta
       * de «ya podés tocar» no salía **nunca**, en ninguno de los nueve.
       *
       * Se intentó dos veces arreglarlo afinando la captura del eje y las dos
       * salió peor. El problema no era la ganancia: era que no había circuito.
       * Un piloto no va derecho al umbral desde donde esté — sube por el eje,
       * gira a la izquierda, vuela paralelo a la pista al revés y gira otra
       * vez ya bajando. Cuando llega a final **ya viene alineado**, y por eso
       * la aproximación está estabilizada antes de empezar a bajar.
       *
       * Y el circuito no se calcula aquí: se lee del juego, que es quien lo
       * dibuja. Volarlo por una geometría propia sería medir un circuito que
       * no es el que se enseña. Ver `world/circuito.ts` y `__oga.circuito`.
       */
      const v = circuito();
      // El vértice al que se va ahora. 1 es el final de la subida, 2 la
      // esquina de allá, 3 la esquina de acá y 4 la entrada en final.
      const meta = v?.[aDonde] ?? null;

      /*
       * El gas y la palanca: subiendo se manda la velocidad con la palanca y
       * el gas va a tope; a la altura del circuito se cambia el reparto —el
       * gas lleva la velocidad y la palanca la altura, amortiguada—. Seguir
       * con el primero arriba daba un fugoide que crecía hasta el suelo:
       * medido en Guaraní, 185 → 219 → 147 → 236 → 99 → 34 metros.
       */
      /*
       * **Y del viento en cola en adelante, la altura la da la senda que queda
       * por delante**, no la del vértice.
       *
       * Se iba a la altura de cada vértice, y la de la entrada en final está
       * en la senda pero la de la base no: la base se volaba a la altura del
       * circuito y se bajaba lo que se pudiera en el último tramo. Con la
       * avioneta sobra tiempo; con el JAZ 90 en Los Rodeos, no: entraba en
       * final doscientos metros por encima de la senda, se tiraba a ocho
       * metros por segundo para cogerla y a doscientos cincuenta pies le
       * cantaba el «sink rate». Un piloto de reactor planifica la bajada: a
       * tres grados desde el punto de toma por el camino que le queda —la
       * regla de las tres millas por cada mil pies—, y empieza a bajar en el
       * viento en cola cuando ese camino se acaba.
       */
      const porLaSenda =
        meta && v && aDonde >= 3 ? queQuedaHastaTocar(s, v, aDonde) * SENDA : Infinity;
      /*
       * **Y hacia la entrada en final, la senda que queda, no la altura de la
       * entrada.** Con esa altura de tope, en cuanto se apuntaba a la entrada se
       * pedía bajar hasta ella: doscientos metros, al ritmo de la senda y más,
       * justo al empezar el viraje y con los últimos flaps saliendo. Un reactor
       * no vira en una esquina: el JAZ 110 de Gran Canaria se alejaba dos
       * kilómetros más en un arco de noventa segundos, así que llegaba al fondo
       * del arco cien metros por debajo de la senda, habiendo bajado a once
       * metros por segundo. De ahí salía a buscarla con todo el gas, se subía a
       * doce, y volvía picando a 190 nudos, por encima de lo que aguantan sus
       * flaps. El que planifica la bajada baja cuando se le acaba el camino,
       * que es lo que dice `porLaSenda`. Y el JAZ 60 y el JAZ 90 igual: ver
       * `BAJA_POR_EL_ARCO`.
       */
      /*
       * **Y hasta la esquina de la base, la altura es la del viento en cola**,
       * la de la esquina de allá, y a la de acá se llega bajando por la senda,
       * que es la línea que se dibuja. La altitud que publica el AIP se sigue
       * ganando en el viento cruzado y se deja antes de la esquina (H92): con la
       * de cada vértice se nivelaba dos veces y se volaba el viento en cola
       * abajo, y sin bajar a la de la esquina el JAZ 110 empezaba la final
       * cuarenta metros alto. Donde no la publica, las tres son la misma.
       */
      const tope = !v
        ? meta?.y
        : aDonde >= 4
          ? BAJA_POR_EL_ARCO
            ? v[3].y
            : meta?.y
          : aDonde === 3
            ? Math.min(
                v[2].y,
                v[3].y + Math.hypot(v[3].x - s.position.x, v[3].z - s.position.z) * SENDA,
              )
            : v[2].y;
      const altoQueToca = meta
        ? Math.min(tope - cotaDePista, porLaSenda + (suyas.tren ?? 0))
        : CRUCERO;
      ultimoAltoQueToca = altoQueToca;
      const subiendo = sigueSubiendo(s, altoQueToca, 15);
      // La frustrada se acaba al nivelar: ver `subirDeVerdad`.
      if (!subiendo) frustrada = null;
      const quiereIr = velocidadDelTramo(aDonde, s);
      /*
       * **Y subiendo, el gas a tope solo mientras haga falta.**
       *
       * Con el gas a fondo y el morro a doce grados, un reactor ligero acelera
       * sin parar: medido en Los Rodeos, el JAZ 90 pasaba de 102 a 123 metros
       * por segundo entre los treinta y los ciento veinte metros de altura, y
       * al dejar de volar por actitud —ver `ASENTAR_LA_SUBIDA`— la palanca
       * encontraba treinta metros por segundo de sobra y se los comía en un
       * zoom hasta los ochocientos, muy por encima del circuito. De ahí bajaba
       * al viento en cola al ralentí y a ciento veinte, sin manera de frenar.
       *
       * Un piloto de verdad no despega un reactor ligero con todo el empuje y
       * lo deja acelerar: sube con el empuje que da la velocidad que toca, y
       * esa es la de subida o la de circuito, la que sea más alta. La palanca
       * sigue llevando lo suyo y el gas solo recorta lo que sobra.
       *
       * **Menos en Guyrami**, cuyo modelo es el sencillo: ahí el gas **es** la
       * velocidad y sin gas de sobra no se sube. Recortado, el JAZ 120 se
       * quedaba subiendo al uno por ciento a ras de suelo. Allí se sube con
       * todo y la de circuito se coge al nivelar, que ese modelo frena en
       * cuanto se le quita el gas.
       */
      // Ver `gasParaSubir`.
      const gasSubiendo = gasParaSubir(s);
      /*
       * **Y del viento en cola en adelante, el gas que de verdad la sostiene.**
       *
       * La ley de gas era proporcional y centrada en 0,55, que es el gas de
       * nivel de la avioneta: un avión que se sostiene con otro gas se planta
       * donde el error da justo ese gas. El JAZ 90 con la primera muesca y el
       * tren se sostiene con un cuarto, así que volaba el viento en cola y la
       * base a 83 m/s donde tocaba 76 —la Vref más quince nudos—: a esa
       * velocidad y con el alabeo que de verdad lleva, el viraje de la base a
       * la final mide más que la separación del circuito, y entraba en final
       * pasándose el eje 370 m. Un piloto pone el gas que da la velocidad, y
       * eso es lo que acumula esto: despacio —veinte segundos de constante—,
       * y solo donde la velocidad decide si caben los virajes. En Guyrami no:
       * allí el gas es también subir, y acumulando gas para una velocidad que
       * el modelo sencillo no da, el JAZ 60 subía el viento en cola de La
       * Gomera cincuenta metros por encima del circuito.
       *
       * **Y el gas que la sostiene se le pregunta al modelo** (26-11), con lo
       * que lleva fuera: `gasPara`, las mismas fuerzas que mueven el avión, y
       * la misma pregunta que ya le hace la recogida en Guyrami. Lo
       * acumulado solo corrige lo que el nivel no dice —la bajada del plan, el
       * viraje—, y solo acumula cerca de la velocidad buscada. Antes se partía
       * de 0,55 y el resto se buscaba a tientas, y a tientas llegaba tarde:
       * con el JAZ 20 en Taguató, tras la frustrada de Los Rodeos, al viento
       * en cola a 84 nudos donde tocaban 76, lo acumulado se iba abajo, el gas
       * se quedaba en 0,08, y al sacar los flaps a dos tercios la velocidad
       * caía a 61 nudos —por debajo de la Vref, 64— y tardaba medio minuto en
       * volver con el gas a fondo. Una tirada de la ronda llegó a 49 nudos, y
       * sonó «stall» dos veces en la base. Un piloto, al sacar flaps, pone el
       * gas de la velocidad con esos flaps, y no espera a perderla.
       */
      const gasDeNivel =
        !SENCILLO && !subiendo && aDonde >= 3 && typeof o.gasPara === "function"
          ? (o.gasPara(quiereIr) ?? 0.55)
          : 0.55;
      if (!SENCILLO && !subiendo && aDonde >= 3 && Math.abs(quiereIr - s.airspeed) < GAS_ACUMULA_CERCA)
        gasQueSostiene = Math.max(
          -0.5,
          Math.min(0.45, gasQueSostiene + (quiereIr - s.airspeed) * 0.002 * paso),
        );
      /*
       * Y en la frustrada de una hélice, gas a fondo hasta la altura de
       * aceleración (H34e): «Throttle — FULL OPEN» en el 172R, «takeoff
       * power» en el Seneca. Ahí se pone el de subida, el que se engancha.
       */
      c.throttle = subiendo
        ? frustrada && s.heightAboveGround < ASENTAR_LA_SUBIDA
          ? 1
          : gasSubiendo
        : Math.max(
            // Frenando, el gas puede ir al ralentí: un reactor con un tercio
            // de gas a nivel no frena nunca.
            quiereIr < VELOCIDAD_DE_CRUCERO ? 0 : 0.3,
            Math.min(
              1,
              gasDeNivel + (quiereIr - s.airspeed) * 0.04 + (!SENCILLO && aDonde >= 3 ? gasQueSostiene : 0),
            ),
          );
      configurar(s, c, aDonde);
      /*
       * **Y por debajo de la de maniobra de lo que lleva, la velocidad antes
       * que la altura** (H133): gas a fondo hasta recuperarla, y el morro sin
       * cambiar velocidad por altura. Ver `recuperaLaVelocidad` en
       * `el-circuito-de-su-manual.mjs`. Desde el viento cruzado, que la
       * subida y la frustrada llevan su propia ley hasta la altura de
       * aceleración; y en Guyrami no, que allí el ala no pierde.
       */
      const maniobraAhora =
        SENCILLO || aDonde < 2 || (frustrada && s.heightAboveGround < ASENTAR_LA_SUBIDA)
          ? 0
          : deManiobraCon(o.palancaDeFlaps?.() ?? 0);
      recuperando = globalThis.__recuperaLaVelocidad({
        indicada: (o.velocidadDeCabina?.() ?? s.airspeed * 1.94384) / 1.94384,
        maniobra: maniobraAhora,
        holgura: HOLGURA_AL_SACARLOS,
        recuperando,
      });
      if (recuperando) c.throttle = 1;
      /*
       * Del viento en cola en adelante, la altura planeada: ver
       * `planearLaBajada`. Antes, la de cada vértice.
       */
      const aproximando = aDonde >= 3 && !subiendo;
      if (!aproximando) alturaPlaneada = null;
      const altoPedido = aproximando
        ? planearLaBajada(s, altoQueToca, paso, aDonde < 4)
        : altoQueToca;
      /*
       * Y aquí igual: subiendo se pide subir. Sostener la velocidad de subida
       * no es subir — es quedarse a esa velocidad, y nivelado también se está
       * a esa velocidad. Ver el mismo comentario en la etapa de despegar.
       */
      /*
       * **Y en Guyrami, la bajada del circuito con la misma mano que la
       * senda.** La ley de altura va acotada a tres décimas de palanca por la
       * pérdida, que en el modelo sencillo no hay, y es proporcional: en el
       * viento en cola y la base no seguía la bajada planeada, y el JAZ 20 de
       * Los Rodeos entraba en final a 240 m de ruedas y 82 por encima de la
       * senda. En final, con la palanca a −0,8 todo el rato, llegaba a la
       * puerta de los quinientos pies 44 m alto. Un piloto empieza a bajar en
       * el viento en cola y entra en final en la senda: es lo que planea
       * `planearLaBajada`, y lo que vuela `porLaSendaSencilla` con su ritmo.
       */
      c.elevator = subiendo
        ? subirDeVerdad(s)
        : SENCILLO && aproximando && !obedienteEnElBanco
          ? porLaSendaSencilla(s, altoPedido, paso, ritmoPlaneado)
          : aLaAltura(s, altoPedido);
      sostenerLaAltura(
        s,
        subiendo,
        altoPedido,
        aproximando
          ? ritmoPlaneado
          : porLaSenda + (suyas.tren ?? 0) < (meta?.y ?? Infinity) - cotaDePista
            ? -porElSuelo(s) * SENDA
            : 0,
        // Y las hélices del modelo completo, del viento en cola en adelante:
        // ver `CON_EL_AUTOMATICO`.
        CON_EL_AUTOMATICO && aDonde >= 3 && !subiendo,
      );
      /*
       * Y al automático, lo mismo (H133): con la altura pedida por encima, su
       * `FLCH SPD` no baja nunca el morro —«hacia la altura pedida, nunca al
       * revés»—, y con el gas quieto al ralentí sostenía la altura con la
       * velocidad hasta el avisador. Con la mínima del juego (`Objetivos.minima`
       * en `piloto-automatico.ts`) baja el morro antes de pasar de la de
       * maniobra menos la holgura, y recuperando, hasta ella entera, con el gas
       * del banco y no el quieto. A mano, el morro no tira mientras recupera,
       * salvo cerca del suelo —por debajo de la altura de aceleración—, donde
       * su ley de actitud con el ángulo acotado es la de apartarse del terreno.
       */
      if (senda && maniobraAhora > 0) {
        senda.minima = recuperando ? maniobraAhora : maniobraAhora - HOLGURA_AL_SACARLOS;
        senda.aFondo = recuperando;
      } else if (recuperando && s.heightAboveGround >= ASENTAR_LA_SUBIDA) c.elevator = Math.min(c.elevator, 0);

      /*
       * **Y no se gira hasta estar alto.** El primer tramo es recto por el eje
       * de la pista, y eso no es una preferencia: girar a sesenta metros con
       * el alerón a fondo es lo que estrelló a este piloto en La Palma, donde
       * el suelo al oeste está a la cota de la pista. Se baja de 62 a 14
       * metros en cuatro segundos.
       */
      /*
       * **Pero solo hasta haber virado al circuito** (H133). Una vez dentro,
       * el rumbo de salida es el de la pista, a la espalda en el viento en
       * cola: tras irse al aire por toma larga en Los Rodeos, el JAZ 90 que se
       * hundió por debajo de los ciento cincuenta metros en el viento en cola
       * viró ciento ochenta grados hacia él, de 291° a 110°, a 25–32° de
       * alabeo, entre 99 y −69 m sobre la pista y con el ala en el avisador.
       * Lo que el umbral quería evitar —virar bajo— es lo que provocaba. Quien
       * se queda bajo en el circuito sube siguiendo el circuito; no da media
       * vuelta. Lo que lo deja bajo se arregla arriba: ver `recuperaLaVelocidad`.
       */
      if (aDonde <= 1) yaEnElCircuito = false;
      if (!meta || (!yaEnElCircuito && alto(s) < SEGURO_PARA_GIRAR)) {
        c.aileron = alRumbo(s, rumboDeSalida);
      } else {
        if (aDonde >= 2) yaEnElCircuito = true;
        c.aileron = alPunto(s, meta.x, meta.z);
      }

      /*
       * Se pasa al vértice siguiente al **rebasarlo**, no al acercarse.
       *
       * Esperar a estar a tantos metros de un punto deja al avión
       * orbitándolo: con el giro acotado a veinticinco grados, un punto se
       * puede rodear eternamente sin llegar nunca. Lo que dice que un tramo se
       * ha terminado es haber pasado de largo, y eso se mide proyectando sobre
       * la dirección del tramo.
       */
      if (meta && v) {
        const desde = v[aDonde - 1] ?? v[0];
        const dx = meta.x - desde.x;
        const dz = meta.z - desde.z;
        const largo = Math.hypot(dx, dz) || 1;
        const cuanto =
          ((s.position.x - desde.x) * dx + (s.position.z - desde.z) * dz) /
          largo;
        if (cuanto > largo - margenDeViraje(s, aDonde)) {
          if (aDonde >= 4) etapa = "final";
          else aDonde++;
        }
      }
      /*
       * **Y a la final en cuanto el arco que queda acaba en el eje**, vaya o
       * no por la base.
       *
       * Rebasar el vértice con un radio de margen supone una base recta, un
       * viraje de noventa grados y el alabeo de treinta. Con un reactor no
       * pasa ninguna de las tres: el circuito del JAZ 90 en Los Rodeos se vuela
       * como un hipódromo —del viento en cola a la final en un solo viraje de
       * ciento ochenta grados, sin base recta— y el alabeo que de verdad se
       * sostiene ronda los veinticinco. Así el viraje a final empezaba con 99°
       * por girar y 1.142 m de eje, que a ese radio no caben: se pasaba 368 m
       * al otro lado y llegaba a la puerta de los quinientos a 165 m del eje.
       *
       * Lo que mira un piloto es otra cosa: si virando al alabeo que de verdad
       * sostiene —medido en sus virajes: ver `deLadoAFondo`— el arco termina
       * sobre el eje. Un arco que gira θ se acerca al eje `R·(1−cos θ)`, y en
       * cuanto eso es lo que falta, se vira. Solo con el avión ya en la base:
       * desde el viento en cola, que un circuito estrecho cumpla la cuenta no
       * quiere decir que haya que saltarse su base, y el JAZ 60 de La Gomera
       * la saltaba.
       */
      if (aDonde >= 4 && etapa === "subir" && llegaAlEjeVirando(s)) etapa = "final";
      /*
       * **Y en la traza de la final, también el viento en cola y la base**: la
       * final que llega mal suele venir mal desde aquí, y la traza empezaba
       * con el avión ya virando y bajando a nueve metros por segundo.
       */
      if (aproximando && t - ultimoRenglonDeLaFinal >= 1 && trazaDeLaFinal.length < 400) {
        ultimoRenglonDeLaFinal = t;
        const a = elArcoHastaElEje(s);
        trazaDeLaFinal.push(
          `${t.toFixed(0)}s tramo ${aDonde} umbral ${Math.round(alUmbral(s))} m · ruedas ${(alto(s) - (suyas.tren ?? 0)).toFixed(0)}` +
            ` · toca ${(altoQueToca - alto(s)).toFixed(1)} plan ${(altoPedido - alto(s)).toFixed(1)} pide ${memoriaDeSenda ? memoriaDeSenda.ritmo.toFixed(1) : "-"}` +
            ` · eje ${desvio(s).toFixed(0)} por girar ${((a.theta * 180) / Math.PI).toFixed(0)}°` +
            ` · ${Math.round(o.velocidadDeCabina?.() ?? s.airspeed * 1.94384)} kt sube ${s.verticalSpeed.toFixed(1)}` +
            ` · gas ${c.throttle.toFixed(2)} (nivel ${gasDeNivel.toFixed(2)}, acumulado ${gasQueSostiene.toFixed(2)})` +
            ` flaps ${(o.controles().flaps ?? 0).toFixed(2)}`,
        );
      }

      /*
       * Y una salida de socorro: si el circuito no se puede leer —un escenario
       * sin aeródromo, un peldaño sin circuito— se hace lo de antes, que es ir
       * a la entrada en final por coordenadas de pista. Peor, pero llega.
       */
      if (!v) {
        const falta = alUmbral(s);
        const p = alto(s) > SEGURO_PARA_GIRAR ? finalAhora(3000) : null;
        if (p) c.aileron = alPunto(s, p.x, p.z);
        if (falta > 800 && falta < 4000) etapa = "final";
      }
    } else if (etapa === "final") {
      /*
       * **En final se vuela con coordenadas de pista, no con distancias.**
       *
       * La primera versión apuntaba al umbral y sacaba la altura de la
       * distancia a él. Y una distancia no tiene signo: en cuanto se cruza la
       * cabecera vuelve a crecer, así que la senda subía y el avión se quedaba
       * **volando a un metro del asfalto para siempre** —treinta metros por
       * segundo, gas a fondo, once minutos— sin tocar tierra. Y como el rumbo
       * de respaldo solo mantiene el rumbo y no el eje, volaba paralelo a la
       * pista y por fuera, así que ni siquiera contaba como estar en ella.
       *
       * Con las coordenadas de la pista —cuánto llevas recorrido a lo largo y
       * cuánto te has ido de lado— las dos cosas salen solas: la altura es lo
       * que queda hasta el umbral, y el punto al que apuntar está en el eje,
       * trescientos metros por delante.
       */
      const r = pistaAhora();
      const hp = (r.heading * Math.PI) / 180;
      const fx = Math.sin(hp);
      const fz = -Math.cos(hp);
      const along = (s.position.x - r.x) * fx + (s.position.z - r.z) * fz;
      // Cuánto falta para la cabecera por la que se entra. Ver `alUmbral`.
      const falta = alUmbral(s);
      /*
       * **Y la senda no apunta al umbral: apunta a un poco más adentro.**
       *
       * Apuntando al umbral, la altura que se pide es cero justo en el filo
       * del asfalto — o sea que el vuelo perfecto toca en el borde y
       * **cualquier cosa que se quede corta toca fuera**. No hay margen por
       * construcción. Medido en Tukã, que es donde se notó: de nueve carreras,
       * cuatro acababan con el avión posándose en la hierba de delante, en el
       * eje y a tres metros de altura sobre el umbral; y la que salía bien
       * decía «0 m pasado el umbral», que es el mismo filo por el otro lado.
       *
       * Un avión de verdad apunta a las marcas de toma, que están metidas en
       * la pista. Doscientos cincuenta metros, o la quinta parte de la pista
       * si es corta: en Yvytu Rape, con novecientos metros, son ciento
       * ochenta.
       *
       * Y en la toma larga a propósito, más allá: ver
       * `TOMA_LARGA_SENDA_ANTES_DEL_FIN`.
       */
      const deSiempre = Math.min(250, (r.length - (r.desplazado ?? 0)) * 0.2);
      const puntoDeToma = forzandoLaLarga()
        ? Math.max(deSiempre, zonaDeTomaDeAhora() - TOMA_LARGA_SENDA_ANTES_DEL_FIN)
        : deSiempre;
      /*
       * **Y lo que va por la senda son las ruedas, no el centro del avión.**
       * La altura que se pedía era la del origen del modelo, que en el JAZ 120
       * va seis metros por encima de sus ruedas: las ruedas llegaban a la
       * senda por debajo, y más cuanto más grande el avión.
       */
      const tren = suyas.tren ?? 0;
      const ruedas = alto(s) - tren;
      /*
       * **Y por la ruta mientras la final no sea recta**: la senda es la de
       * tres grados por lo que queda de ruta, hasta el punto del eje y de ahí
       * al umbral. Ver `aLaVista`.
       */
      let queda = falta;
      // Lo que pone el arco en la senda, para la traza de la final.
      let arcoDeLaSenda = null;
      if (aLaVista?.length) {
        queda = Math.hypot(aLaVista[0].x - s.position.x, aLaVista[0].z - s.position.z);
        for (let k = 1; k < aLaVista.length; k++)
          queda += Math.hypot(aLaVista[k].x - aLaVista[k - 1].x, aLaVista[k].z - aLaVista[k - 1].z);
        const ultimoDeLaVista = aLaVista[aLaVista.length - 1];
        const u0 = finalAhora(0);
        if (u0) queda += Math.hypot(u0.x - ultimoDeLaVista.x, u0.z - ultimoDeLaVista.z);
      } else if (BAJA_POR_EL_ARCO) {
        /*
         * **Y mientras se vira a la final, lo mismo: lo que queda es el arco.** Lo
         * que falta por el eje no cuenta el camino del viraje, y un reactor entra
         * en final en uno de ciento ochenta grados y tres kilómetros de ancho. La
         * senda por el eje se le ponía por debajo en cuanto empezaba a virar:
         * bajaba a ocho metros por segundo con todo fuera y virando, llegaba al
         * fondo del arco, donde la senda vuelve a subir, cuarenta metros bajo ella,
         * y subía a buscarla, con el gas a ochenta centésimas al salir del viraje.
         * Con el radio `R` y `θ` por girar, el arco es `R·θ` y acerca `R·sen θ` por
         * el eje: lo que da de más es `R·(θ − sen θ)`, que a θ cero es nada.
         */
        const a = elArcoHastaElEje(s);
        /*
         * **Y con el radio que de verdad vira, no con el aprendido.** El de
         * `elArcoHastaElEje` es el del lado seguro para decidir cuándo empezar a
         * virar —el mayor de dos medidas, una de ellas de cuando iba más
         * deprisa— y para la senda es el lado malo: un radio de más pone la senda
         * alta al empezar el viraje y la deja caer al enderezar. Medido en Los
         * Rodeos con el JAZ 90: 1.910 m de radio para un viraje que fue de 1.020
         * —121° en 30 s a 72 m/s—; la senda por el arco salía noventa metros
         * alta, se desplomaba al salir del viraje, la altura planeada se quedaba
         * 48 m bajo el avión y llegaba a la puerta de los quinientos pies 29 m
         * alto, bajando a 4,7 m/s con el automático pidiendo 6,2.
         *
         * Así que el menor de tres: el aprendido; el del arco que acaba justo en
         * el eje desde aquí, `d/(1−cos θ)`, que es la geometría y no una medida;
         * y el del alabeo que lleva, `v²/(g·tan φ)`, que es el que está volando.
         * Quedarse corto es bajar un poco antes y salir del viraje por debajo de
         * la senda, que es como se coge una: desde abajo, nivelado, dejando que
         * llegue. Pasarse es lo de arriba.
         */
        const v = porElSuelo(s);
        const alabeo = Math.abs(o.actitud?.().alabeo ?? 0);
        const radios = [
          a.radio,
          a.falta / Math.max(1e-3, 1 - Math.cos(a.theta)),
          (v * v) / (9.81 * Math.tan(Math.max(alabeo, Math.PI / 180))),
        ];
        const radio = Math.min(...radios);
        arcoDeLaSenda = { theta: a.theta, radios, demas: radio * (a.theta - Math.sin(a.theta)) };
        queda += arcoDeLaSenda.demas;
      }
      const sendaDeVerdad = Math.max(0, (queda + puntoDeToma) * SENDA) + tren;
      /*
       * Ver `OGA_BAMBOLEO`: la mano que corrige a golpes. La forma es un seno
       * pasado por una tangente hiperbólica: casi todo el rato a un lado o al
       * otro, y el paso de uno a otro en pocos segundos.
       */
      if (bamboleo.length) {
        const [amplitud, periodo = 30] = bamboleo;
        const fase = (2 * Math.PI * t) / periodo;
        const apaga = Math.max(0, Math.min(1, (ruedas - 60) / 40));
        const k = 3;
        const forma = Math.tanh(k * Math.sin(fase)) / Math.tanh(k);
        const derivada =
          ((k * Math.cos(fase) * (1 - Math.tanh(k * Math.sin(fase)) ** 2)) /
            Math.tanh(k)) *
          ((2 * Math.PI) / periodo);
        bamboleoAhora.metros = amplitud * forma * apaga;
        bamboleoAhora.ritmo = amplitud * derivada * apaga;
      }
      const objetivo = planearLaBajada(s, sendaDeVerdad, paso) + bamboleoAhora.metros;
      /*
       * **La velocidad de la final: la Vref más cinco nudos, en indicada y en
       * los seis aviones.**
       *
       * Estaba en dos leyes. Las hélices volaban a nueve décimas de su Vref y
       * sin flaps —afinado así porque a la Vref de la tarjeta «flotaban» y no
       * tocaban nunca—, y los reactores a la Vref más cinco. Lo de flotar no era
       * la velocidad: era que no había recogida, y la ley de altura se acercaba
       * al suelo sin llegar —ver `RITMO_AL_TOCAR`—. Nueve décimas de la Vref
       * sin flaps es volar la final al lado de la pérdida limpia, y el JAZ 60
       * la volaba en Los Rodeos con el avisador sonando.
       *
       * Un piloto de verdad vuela la final configurado y a la Vref más un
       * margen —cinco nudos, más con racha— y cruza el umbral a la Vref: el
       * margen se lo come la recogida con el gas fuera. Y por debajo de la Vref
       * no se tira de la palanca para sostener la senda: eso es lo que se
       * entrena para no hacer. Ver `aLaAltura`.
       */
      const deAproximacion = suyas.aproximacion ?? 33;
      const vref = enVerdadera(s, deAproximacion);
      /*
       * **El margen, el que pide el juego**: en los reactores, la mitad del
       * viento de cara y la racha entera del parte, de cinco a veinte nudos; en
       * los demás, los cinco de la calma y la mitad de la racha. Ver
       * `margenDeLaFinal`, arriba. La regla del reactor existe por lo que pasa
       * en la recogida: el viento se frena cerca del suelo, y al bajar los
       * últimos metros el avión pierde de golpe parte de lo que lleva de cara
       * —en el banco de mesa, con diez metros por segundo de cara, el JAZ 90
       * tocaba a 1,9 m/s en vez de a 0,9—.
       */
      const aditivo = margenDeLaFinal();
      /*
       * Lo que sopla de cara, para lo que queda del margen en el umbral (abajo):
       * se le ve al avión, lo que va por el aire menos lo que va por el suelo.
       */
      const deCara = Math.max(0, s.airspeed - porElSuelo(s));
      /*
       * Y lo que va y viene la velocidad en los últimos diez segundos, solo
       * para la traza: es lo que el banco sumaba antes al margen con su propio
       * anemómetro (enmienda H25e del ADR 0027).
       */
      velocidadesDeFinal.push({ t, v: s.airspeed });
      while (velocidadesDeFinal.length && t - velocidadesDeFinal[0].t > 10)
        velocidadesDeFinal.shift();
      const racha =
        velocidadesDeFinal.length > 5
          ? (Math.max(...velocidadesDeFinal.map((m) => m.v)) -
              Math.min(...velocidadesDeFinal.map((m) => m.v))) /
            2
          : 0;
      /*
       * **Y en Guyrami igual, configurado y a la Vref más el margen.** Las
       * hélices volaban ahí la final limpias y a nueve décimas de la Vref,
       * porque con tren y flaps el modelo sencillo no llegaba a su Vref ni
       * con el gas a fondo. Eso se arregló en el modelo —ver
       * `puntaConLoSacado` en `flight/arcade.ts`—, y lo de las nueve décimas
       * se quedó aquí: el JAZ 20 de Los Rodeos llegaba a la puerta a 55 nudos
       * con la Vref en 64, sin flaps y con el juego diciéndole «lento y
       * bajo». Ahora vuela como le pide la tarjeta.
       */
      /*
       * **Y el margen se quita en la final corta: al umbral, a la Vref.** Ver
       * `SE_QUITA_EL_MARGEN_DESDE`. Lo que queda encima en el umbral es solo lo
       * del viento: la mitad de lo que sopla de cara y la racha **del parte**
       * —la `G` del METAR menos el viento medio—, no la que mide este banco en
       * su propio anemómetro, que es sobre todo su propio vaivén de gas y de
       * senda.
       *
       * **Y en Guyrami también** (H101). Ahí se dejaba el margen entero hasta
       * la recogida, con la idea de que los cinco nudos se los comía ella con
       * el gas de la Vref sostenido, y no se los come: en ese modelo el gas va
       * hacia su velocidad con una constante de unos cinco segundos y medio, y
       * los tres o cuatro de la recogida quitan la mitad. Y el listón de toma
       * rápida de Guyrami no es la Vref y cuarto sino las 93 centésimas de la
       * punta del modelo, si es menos —ver `CASI_A_TOPE` en
       * `flight/aterrizaje.ts`—: en el JAZ 20, 67,3 nudos con la Vref en 64.
       * Medido en la mesa del modelo sencillo con estas leyes, el JAZ 20
       * cruzaba el umbral a 69 y tocaba a 66,5 en aire quieto y hasta a 68,7
       * con rachas; en La Palma el juego le quitó las gafas en dos de seis
       * vuelos por «rápido». Con el margen quitado aquí y el gas de la
       * recogida de abajo (`gasDeLaRecogidaSencilla`), toca a 64,2 en aire
       * quieto y a 65,6 como mucho con rachas. Ese modelo no tiene viento
       * —ver `ponerViento` en `flight/arcade.ts`—, así que lo que queda
       * encima en el umbral es solo la racha del parte.
       */
      const parte = o.meteo?.();
      const rachaDelParte =
        parte?.rachaKt && parte?.vientoKt
          ? Math.max(0, parte.rachaKt - parte.vientoKt) * 0.514444
          : 0;
      const enElUmbral = Math.min(aditivo, deCara / 2 + rachaDelParte);
      const margenQueQueda = Math.max(0, Math.min(1, falta / SE_QUITA_EL_MARGEN_DESDE));
      /*
       * **Y nunca tan alta que lo que va y viene el gas pase de la Vref más
       * veinte**, que es el borde de la puerta (`la-puerta-estabilizada.mjs`).
       * En Guyrami el gas solo quita cuando se va `BANDA_DEL_GAS` por encima
       * de lo pedido, y con `03018G30KT` en Gran Canaria el margen del juego
       * llegaba a su tope de veinte nudos: el JAZ 90 pedía 138 con la Vref en
       * 118 y volaba la final a 143, cinco por encima, de un banco a otro. Lo
       * que pide el juego es lo más rápido que se vuela —«the maximum approach
       * speed should not exceed VREF + 20 knots» (Boeing, *737 FCTM*,
       * «Approach Speed»)—, así que quien lleva el gas a mano apunta debajo,
       * a que su vaivén quepa. Con el automático (el modelo completo) el gas
       * se queda en lo pedido y no hace falta.
       */
      const techoDeLaFinal = deAproximacion + 20 * 0.514444 - (CON_EL_AUTOMATICO ? 0 : BANDA_DEL_GAS);
      const pedidaEnIndicada = Math.min(
        techoDeLaFinal,
        deAproximacion + enElUmbral + (aditivo - enElUmbral) * margenQueQueda,
      );
      const quiere = enVerdadera(s, pedidaEnIndicada);
      /*
       * **Y el gas lleva la velocidad, y también la senda por debajo.**
       *
       * Con el gas atado únicamente a la velocidad, el final entero se volaba
       * al ralentí: al ralentí ningún avión baja tres grados — baja cuatro y
       * pico, y se llegaba por debajo de la senda. Medido en La Palma con el
       * Tukã: tocar **ciento cincuenta y tres metros antes del umbral**, en el
       * mar. Así que por debajo de la senda se mete gas. Con banda muerta, que
       * un gas de dos estados se le nota al avión: en La Palma, con el de dos
       * estados se tocaba a 22,6 m del eje y con tres metros por segundo de
       * banda, a 0,3.
       *
       * **Y con velocidad de sobra no se mete gas, vaya donde vaya la senda.**
       * Era solo de los reactores —al JAZ 90 en Asunción la senda le metía gas
       * con 116 m/s y lo llevaba a 160— y es la regla de todos: si se va rápido
       * y bajo, morro arriba y el gas quieto.
       */
      const porVelocidad =
        s.airspeed < quiere ? 0.05 : s.airspeed > quiere + BANDA_DEL_GAS ? -0.05 : 0;
      const bajoLaSenda = objetivo - alto(s);
      const porSenda =
        falta <= 0
          ? -0.05
          : bajoLaSenda > 2
            ? 0.06
            : bajoLaSenda < -2
              ? -0.04
              : -0.05;
      /*
       * **Y en la velocidad buena, el gas lleva la senda en los dos
       * sentidos.** Con `max(velocidad, senda)`, ir en la banda de velocidad
       * daba un cero que se comía el «quitá gas» de ir alto, y cada vez que la
       * velocidad rozaba por debajo se metía una décima de más: el JAZ 60 hizo
       * la final de Los Rodeos entera con el gas a fondo, alto y con la
       * palanca adelante. La velocidad sigue mandando cuando se sale de la
       * banda: lento, gas; rápido, menos.
       */
      const cambio =
        porVelocidad < 0
          ? porVelocidad
          : porVelocidad > 0
            ? Math.max(porVelocidad, porSenda)
            : porSenda;
      /*
       * **Y con el automático en la senda, el gas solo lleva la velocidad.**
       *
       * La ley de arriba es de dos estados con banda muerta —una sexta de gas
       * por debajo de la senda, cinco centésimas menos en cualquier otro
       * caso—, y nació cuando la senda la llevaba la palanca de este banco.
       * Con el morro del automático del juego llevando la senda, las dos manos
       * se pelean: el gas sube y baja a escalones, el automático corrige con el
       * morro, y la final se vuelve un vaivén de dieciséis segundos —±7 m en
       * la senda y de 0,3 a 6,8 m/s de bajada—, medido con un banco de mesa
       * que vuela estas mismas leyes sobre el modelo del juego. La recogida
       * empezaba donde el vaivén la pillara, y el JAZ 90 tocaba entre 2,2 y
       * 3,6 m/s.
       *
       * Un piloto de reactor vuela la final así: el morro en la senda y el gas
       * en la velocidad, que son dos lazos que no se pisan. Proporcional y que
       * acumula —el gas que la sostiene con el tren y los flaps fuera no lo
       * sabe nadie de antemano—, a la manera de un servo: se mueve desde donde
       * está. Medido en el banco de mesa: la final llega a la recogida bajando
       * 3,9 m/s en las doce tiradas, y se toca a 1,5 m/s, a 270–300 m del
       * umbral. En Guyrami no: allí el gas es también la mitad de lo que baja,
       * y sin la senda en el gas la avioneta se queda corta.
       */
      /*
       * **Y en uno de hélice, la mano más firme** (H34a): el doble de
       * proporcional y el triple de lo que acumula. Las ganancias de arriba se
       * afinaron con el JAZ 90, cuyo empuje tarda en llegar; la hélice lo da
       * al momento, y con ellas el JAZ 40 de Los Rodeos se quedaba veinte
       * segundos tres metros por segundo por debajo de lo que pedía —de 51 a
       * 46 m/s de verdadera— y cruzó la puerta de los quinientos pies a 85
       * nudos con la Vref en 86. Con el empuje del bimotor —dos metros y
       * medio por segundo al cuadrado por cada palanca entera— y lo que frena
       * su resistencia, el lazo sigue amortiguado a la mitad, que es lo que
       * tenía, y corrige el doble de deprisa.
       */
      if (CON_EL_AUTOMATICO) {
        const err = quiere - s.airspeed;
        const deHelice = suyas.propulsion === "helice";
        /*
         * **Y en un reactor, el doble a la tendencia y la mitad a lo
         * acumulado**, desde que su motor tarda lo que tarda (ADR 0034): con
         * las de antes, lo acumulado seguía empujando la palanca mientras el
         * empuje pedido aún no había llegado, y la velocidad del JAZ 90 en el
         * arco a la final iba y venía de 120 a 127 nudos con la pedida en 123;
         * a la salida del viraje bajaba 5,20 m/s de media, por encima de los
         * mil pies por minuto. Es lo que pide el manual al que viene de la
         * hélice: «Pilots should anticipate the need for adding power from low
         * power settings» (FAA-H-8083-3C, 16-3). Con éstas, por debajo otra
         * vez: `arco-a-la-final.test.ts` y `ascendente-en-la-final.test.ts`.
         */
        /*
         * **Y en la hélice de turbina libre, la de un motor que tarda** (H72):
         * la mitad más a la tendencia y un tercio de lo acumulado. Con las del
         * pistón, en un vuelo del JAZ 50 el gas fue de 0,13 a 1 y la velocidad
         * de 81 a 68 nudos en la final, con el empuje siempre detrás; a 69 y
         * subiendo el morro a la senda, una racha hizo sonar el avisador. Es
         * lo que H64 cambió en los reactores y aquí se quedó.
         */
        const tarda = deHelice && LO_QUE_TARDA_EL_MOTOR > 0;
        const kp = tarda ? 0.12 : 0.08;
        const ki = deHelice ? (tarda ? 0.01 : 0.03) : 0.005;
        c.throttle = Math.max(
          0,
          Math.min(1, c.throttle + (err - (errorDeGasAntes ?? err)) * kp + err * ki * paso),
        );
        errorDeGasAntes = err;
      } else c.throttle = Math.max(0, Math.min(1, c.throttle + cambio));
      /*
       * **La recogida empieza aquí.** A la altura que dan unos segundos de
       * senda —ver `SEGUNDOS_DE_RECOGIDA`— y cerca del umbral: bajo y lejos no
       * es recoger, es ir corto, y eso lo arregla el gas. Desde aquí manda el
       * gancho de cada fotograma: ver `recoger`.
       */
      /*
       * Con lo que baja de verdad, si baja más que la senda: el que llega
       * bajando de más necesita más altura para recoger, no la misma.
       */
      /*
       * La senda por el aire y no por el suelo: con viento de cara, el avión
       * baja la senda más despacio, pero en los últimos metros pierde el
       * viento y con él la sustentación, así que necesita la misma altura para
       * recoger que en calma, no menos. Medido en el banco de mesa con seis
       * metros por segundo de cara: de tocar a 1,76 a hacerlo a 1,37.
       */
      const caidaDeSenda = Math.max(s.airspeed * SENDA, -s.verticalSpeed);
      // Y un reactor grande, a la de su manual (H113): ver `RECOGIDA_DEL_MANUAL`.
      const alturaDeRecogida = Math.max(
        4,
        RECOGIDA_DEL_MANUAL
          ? globalThis.__alturaDeLaRecogidaDelManual({
              senda: s.airspeed * SENDA,
              caida: -s.verticalSpeed,
              carga: s.loadFactor ?? 1,
              tarda: LO_QUE_TARDA_LA_TRAYECTORIA,
            })
          : Math.min(15, caidaDeSenda * SEGUNDOS_DE_RECOGIDA),
      );
      if (
        // El obediente no recoge por su cuenta: ver `OBEDIENTE`.
        !obedienteEnElBanco &&
        !recogida &&
        !s.onGround &&
        ruedas <= alturaDeRecogida &&
        falta < alturaDeRecogida / SENDA + 150
      ) {
        const p = o.avion?.()?.cabeceo;
        recogida = {
          altura: alturaDeRecogida,
          // Dónde acaba la zona de toma, la del juego: ver `pideAlPuntoDeToma` (H108).
          zona: zonaDeTomaDeAhora(),
          /*
           * Desde lo que baja, o desde la senda si baja más: quien llega
           * bajando de más —una racha, la senda cogida tarde— tiene que
           * empezar a recoger ya, no repartir el exceso hasta el suelo. En Los
           * Rodeos, con veinte nudos, el JAZ 90 empezaba la recogida bajando a
           * seis y la repartía: tocaba a cuatro.
           */
          /*
           * **Y en los reactores de Guyrami, desde la senda y no desde lo
           * que baje en ese instante** (punto 254). Ahí la final se vuela a
           * escalones —ver `porLaSendaSencilla` y el gas de dos estados— y
           * en los últimos cuatrocientos metros el JAZ 120 bajaba a 4,7, 7,9,
           * 1,9 y 5,9 m/s cada medio segundo: la recogida empezaba donde la
           * pillara el vaivén. Pillada en un valle, a 2,3 m/s, repartía eso
           * hasta el suelo y flotaba: 611 m pasado el umbral, medido con la
           * traza del ala. En el banco de mesa, empezando a 2,3 tocaba a
           * 604–644 m; desde la senda, a 453–479, y a 430–479 empiece a lo
           * que empiece, siempre a 1,2 m/s. Es lo que hace un piloto: la
           * recogida es la misma a la misma altura, no la que dicte el
           * variómetro de ese segundo. Y desde que las hélices de Guyrami
           * vuelan la final configuradas, ellas también.
           */
          /*
           * **Y en el modelo completo, nunca desde menos de lo que pide la
           * senda** (H32c). Una racha de cara a cien metros del umbral dejó al
           * JAZ 90 de Los Rodeos bajando a 2,0 m/s cuando la senda pedía 3,3:
           * la altura de la recogida sale de la senda —ver `caidaDeSenda`,
           * arriba—, y el perfil, de lo que bajaba ese instante, así que se
           * repartían dos metros por segundo en la altura de quien baja tres y
           * pico. El perfil casi no tenía nada que quitar y la cola se alargaba:
           * nueve segundos, y tocó a 627 m con la zona acabando en 600. Es lo
           * del punto 254 de Guyrami, pillado en el valle de una racha y no de
           * un escalón de la ley. Medido en la mesa (el modelo, el automático
           * en la senda, el gas y las rachas del juego, con una de tres metros
           * por segundo de cara a cien metros del umbral; cuarenta finales del
           * JAZ 90, `h32c/mesa.ts` del scratchpad): en las dieciocho que
           * empezaban a recoger bajando menos que la senda, se toca de 8 a 170
           * m antes —53 de media— y no más fuerte: la peor, 2,47 donde era
           * 2,48. Las dos que empezaban ciento sesenta metros antes del umbral,
           * bajas, tocan más cortas, de 66 a 19 m y de 162 a 74: eso es llegar
           * corto, y lo arregla el gas de la final, no la recogida. Las que
           * bajan de más siguen como estaban, desde lo que baja y con la décima
           * de margen.
           *
           * **Y en un reactor grande, a treinta pies, desde lo que baja** (H113).
           * Lo de H32c era para una recogida de doce a quince metros, donde
           * repartir menos que la senda alargaba la cola; a treinta pies, desde
           * la senda, el perfil le pedía bajar más al que bajaba menos, y la
           * palanca empujaba —o sostenía la de un automático que empujaba— justo
           * al empezar a recoger: el morro caía y la bajada volvía cuando ya no
           * quedaba altura. En la mesa, de las veintiuna finales del 747 en Los
           * Rodeos que empezaban a recoger bajando menos de 2,5 m/s, dieciséis
           * tocaban a más de 2; desde lo que baja, de las duras del 747 en los
           * tres campos, de 211 a 158 de novecientas. El manual no empuja
           * en la recogida: «Avoid rapid control column movements during the
           * flare» (FCTM 777/787, p. 6.10). Lo que flota con energía de sobra
           * lo quitan el punto de toma y el gas (H53, H55c).
           */
          caida: Math.max(
            RITMO_AL_TOCAR,
            SENCILLO
              ? porElSuelo(s) * SENDA
              : Math.min(
                  6,
                  Math.max(
                    RECOGIDA_DEL_MANUAL ? 0 : porElSuelo(s) * SENDA,
                    Math.min(-s.verticalSpeed, porElSuelo(s) * SENDA * 1.1),
                  ),
                ),
          ),
          palanca:
            CON_EL_AUTOMATICO && palancaMedia !== null
              ? palancaMedia
              : (o.controles().elevator ?? c.elevator),
          // La media va sin el picado del suelo; la de ese instante, con él (H56).
          ...(CON_EL_AUTOMATICO && palancaMedia !== null ? { picadoDeLaPalanca: 0 } : {}),
          porAngulo:
            !SENCILLO && p && p.cmElevator
              ? Math.abs(p.cmAlpha / p.cmElevator)
              : 0,
          acumulado: 0,
          ultimo: o.reloj(),
          // Cuándo empezó y lo más bajo que se ha visto, para el gas del bimotor (H45).
          empezo: o.reloj(),
          quedaMasBaja: 1,
          velocidad: s.airspeed,
          /*
           * **Y en Guyrami, el gas de la Vref, preguntado al modelo**, y no
           * el del instante (punto 254); medido en los reactores, y desde que
           * las hélices vuelan ahí la final configuradas, en todos. La ley de
           * la final mueve el gas a escalones de cinco centésimas diez veces
           * por segundo, y la recogida se quedaba con el escalón que pillara: el
           * JAZ 120 de Los Rodeos a Reina Sofía tocó a 622–655 m y a 2,0–2,5
           * m/s en una tanda y a 393 m y 1,5 en otra, con el mismo código.
           * Medido en un banco de mesa con estas mismas leyes sobre el modelo
           * sencillo: empezando a recoger con 0,10 de gas, 263 m y 3,3 m/s;
           * con 0,12, 301 m y 2,8; con 0,25, 435 m y 1,2.
           *
           * **Al ralentí no**, que es lo que pedía el punto 254 y no se puede
           * sin tocar el modelo: en Guyrami el mando crece con el gas —ver
           * `mando` en `flight/arcade.ts`, «sin motor no se puede volar
           * recto»— y ese modelo no tiene velocidad que cambiar por
           * sustentación, que es con lo que recoge al ralentí un avión de
           * verdad. Medido en el mismo banco de mesa: ralentí al empezar la
           * recogida, 182 m y 5,1 m/s en los nueve casos —y en este banco,
           * de Los Rodeos a Reina Sofía, 168 m y 6,3 m/s—; al ralentí a los
           * treinta pies, como el `RETARD` de los gases del juego, 240 m y
           * 5,2; cortando a los dos metros, 394 m y 4,1. Con el gas de la Vref
           * sostenido, de 438 a 453 m y a 1,2 m/s en los nueve, sin depender
           * de dónde iba el escalón. Al tocar, el gas al ralentí —ver la
           * etapa `frenar`—, y los frenos de tierra suben.
           *
           * **Y los cinco nudos de más no se los comía la recogida** (H101):
           * con el gas de la Vref quita la mitad, y el JAZ 20 tocaba a un
           * nudo del listón de toma rápida de Guyrami. Ahora se quitan en la
           * final corta, como en el modelo completo —ver `margenQueQueda`—, y
           * lo que aún sobre al recoger lo quita el gas: ver
           * `gasDeLaRecogidaSencilla`. Después del punto 254 el modelo
           * aprendió a prestar subida a cambio de la velocidad que sobra
           * —`loQuePresta` en `flight/arcade.ts`—, pero con la palanca de
           * este banco el ralentí entero sigue hundiéndolo: medido allí.
           */
          gas:
            SENCILLO && typeof o.gasPara === "function"
              ? (o.gasPara(vref) ?? c.throttle)
              : c.throttle,
          // La Vref de esta recogida, en verdadera: ver `gasDeLaRecogidaSencilla`.
          vref,
        };
        empezoLaRecogida = {
          ruedas: +ruedas.toFixed(1),
          umbral: Math.round(-falta),
          caida: +(-s.verticalSpeed).toFixed(1),
          nudos: Math.round(o.velocidadDeCabina?.() ?? 0),
        };
      }
      if (recogida) {
        /*
         * Gas fuera, que es lo que deja tocar a la Vref. En Guyrami, quieto
         * donde estaba: ahí el gas es la velocidad y además la mitad de lo que
         * baja, y si la ley de la final lo sigue moviendo sobre la pista —la
         * senda ya no pide nada y lo va quitando— la palanca pierde mano a la
         * vez que el avión se hunde. La palanca la lleva `recoger`, que en
         * Guyrami le suma un pelo de gas si una racha lo hunde de más, y le
         * quita lo que sobre de velocidad (H101): ver
         * `gasDeLaRecogidaSencilla`. Y en un reactor, el gas que llevaba hasta
         * los treinta pies: ver `RECOGIDA_DE_REACTOR`.
         */
        c.throttle = SENCILLO
          ? gasDeLaRecogidaSencilla(recogida, s)
          : RECOGIDA_DE_REACTOR
            ? globalThis.__gasDelReactorEnLaRecogida({
                gas: recogida.gas,
                ruedas,
                floto: recogida.flotoElReactor === true,
              })
            : 0;
      } else {
        /*
         * Con la misma ley de altura que arriba: bajada limitada y
         * amortiguada. Ver `aLaAltura`. Y el suelo para tirar es la Vref: por
         * debajo, la senda se recupera con gas y no con la palanca.
         */
        c.elevator = SENCILLO
          ? obedienteEnElBanco
            ? porLaSendaConLaMano(s, objetivo, paso)
            : porLaSendaSencilla(s, objetivo, paso)
          : aLaAltura(s, objetivo, vref);
        /*
         * Y un reactor, con el morro del automático por la misma senda: la
         * altura que pide, y el ritmo al que baja por el suelo. Ver
         * `volarLaSenda`.
         */
        /*
         * **Y en los últimos treinta metros, la senda ya no se persigue**: se
         * baja a su ritmo desde donde se esté. Ver `SIN_PERSEGUIR_LA_SENDA`.
         */
        if (
          CON_EL_AUTOMATICO &&
          !sendaSinPerseguir &&
          ruedas < SIN_PERSEGUIR_LA_SENDA &&
          falta > 0 &&
          falta < 1000
        )
          sendaSinPerseguir = {
            altitud: s.position.y,
            ritmo: -porElSuelo(s) * SENDA,
            desde: o.reloj(),
          };
        if (CON_EL_AUTOMATICO)
          senda = sendaSinPerseguir ?? {
            altitud: s.position.y + (objetivo - alto(s)),
            // Al ritmo de la altura planeada: ver `planearLaBajada`.
            ritmo: objetivo > tren ? ritmoPlaneado : 0,
            desde: o.reloj(),
          };
      }
      /*
       * **Y la puerta de la final estabilizada**: a mil pies si la final pasa
       * por ellos y, si no, a quinientos. Ver `PUERTA_ALTA`.
       */
      masAltoEnFinal = Math.max(masAltoEnFinal, ruedas);
      /*
       * Lo que baja, de media en los últimos cinco segundos: el criterio es
       * no bajar a más de mil pies por minuto de forma sostenida, y una racha
       * de Los Rodeos pasa de cuatro a siete en un segundo y vuelve.
       */
      bajadaReciente.push({ t, baja: -s.verticalSpeed });
      while (bajadaReciente.length && t - bajadaReciente[0].t > 5)
        bajadaReciente.shift();
      /*
       * **Y la velocidad, también de media en los últimos cinco segundos**, por
       * lo mismo: con rachas la indicada sube y baja con cada una, y para eso
       * es el margen de la racha que se suma a la Vref (`margenDeLaFinal`).
       * Medida en un instante, con `03018G30KT` en Gran Canaria el JAZ 90
       * volando su Vref más veinte —el tope del margen, que es justo el borde
       * de la puerta— daba 140 o 143 según cayera la muestra, y en `main`
       * igual.
       */
      velocidadReciente.push({ t, kt: o.velocidadDeCabina?.() ?? s.airspeed * 1.94384 });
      while (velocidadReciente.length && t - velocidadReciente[0].t > 5)
        velocidadReciente.shift();
      /*
       * **Y el rumbo por el suelo, también de media**, con su signo: con
       * `03018G30KT` en Gran Canaria, una ráfaga de través de un segundo le
       * mueve al JAZ 90 la trayectoria ocho o nueve grados y la deja volver,
       * y la puerta, mirada en un instante, lo daba por «cruzado» con el avión
       * en el eje. Lo que dice el criterio es ir por el eje, no que el aire
       * no te mueva. La trayectoria por el suelo, no la nariz: ver abajo.
       */
      rumboReciente.push({ t, e: error(Math.atan2(s.velocity.x, -s.velocity.z), hp) });
      while (rumboReciente.length && t - rumboReciente[0].t > 5) rumboReciente.shift();
      /*
       * La de mil pies, solo en la final larga de un destino: en el circuito
       * se entra en final más alto que eso en algunos campos, pero virando
       * desde la base, y eso es visual — quinientos. Ver `PUERTA_ALTA`.
       */
      const puerta =
        finalLarga && masAltoEnFinal >= PUERTA_ALTA && !finalALaVista
          ? PUERTA_ALTA
          : PUERTA_BAJA;
      if (!enLaPuerta && ruedas <= puerta && falta > 0) {
        const trayectoria = Math.atan2(s.velocity.x, -s.velocity.z);
        const mandosAhora = o.controles();
        enLaPuerta = {
          pies: Math.round(puerta / 0.3048),
          empezoPorDebajo: masAltoEnFinal < puerta + 1,
          nudos: Math.round(
            velocidadReciente.reduce((a, b) => a + b.kt, 0) / Math.max(1, velocidadReciente.length),
          ),
          vref: Math.round(deAproximacion * 1.94384),
          flaps: +(mandosAhora.flaps ?? 0).toFixed(2),
          tren: +(mandosAhora.tren ?? 1).toFixed(2),
          // Contra la senda de verdad, no contra la planeada.
          senda: +(alto(s) - sendaDeVerdad).toFixed(1),
          tolSenda: +Math.max(
            5,
            (falta + puntoDeToma) * Math.tan((0.35 * Math.PI) / 180),
          ).toFixed(1),
          eje: +desvio(s).toFixed(1),
          tolEje: +Math.max(
            r.width ?? 30,
            (falta + r.length - (r.desplazado ?? 0) + 300) *
              Math.tan((0.5 * Math.PI) / 180),
          ).toFixed(1),
          /*
           * La trayectoria por el suelo, no la nariz: `velocity` va contra el
           * suelo —el aire es `velocity` menos el viento, ver `fdm.ts`—, así
           * que con viento cruzado la nariz metida al viento, que es la
           * corrección de deriva de verdad, no cuenta como «cruzado».
           */
          rumbo: +(
            (Math.abs(rumboReciente.reduce((a, b) => a + b.e, 0) / Math.max(1, rumboReciente.length)) * 180) /
            Math.PI
          ).toFixed(1),
          // Y el del instante, para la traza.
          rumboAhora: +((Math.abs(error(trayectoria, hp)) * 180) / Math.PI).toFixed(1),
          // Con qué radio se planeó el viraje a final, y de cuántas medidas sale. Ver `medirElViraje`.
          radio: Math.round(elArcoHastaElEje(s).radio / MARGEN_DEL_VIRAJE),
          medidas: medidasDelViraje,
          baja: +(
            bajadaReciente.reduce((a, b) => a + b.baja, 0) /
            Math.max(1, bajadaReciente.length)
          ).toFixed(1),
        };
      }
      // Y en final, ya configurado del todo: tren fuera y flaps. Ver
      // `configurar`, que en el tramo 4 pide las dos cosas.
      configurar(s, c, 4, true);
      /*
       * Y el eje, apuntando a un punto trescientos metros por delante de donde
       * se está: eso corrige el desvío en vez de solo mantener el rumbo.
       *
       * **Y aquí se probó a afinarlo y salió peor.** Se intentó mirar más
       * corto según se acerca el umbral, añadir un término con el desvío
       * medido en anchos de pista y meter timón, buscando que el piloto
       * pudiera posarse en los dieciocho metros de Yvytu Rape. Resultado: en
       * Tenerife Norte, donde antes hacía el vuelo entero, pasó de diez
       * comprobaciones a seis. Lo medido y lo aprendido están en #147; el
       * piloto se queda como estaba hasta que haya una captura de eje de
       * verdad.
       */
      /*
       * **El eje se captura con rumbo, no persiguiendo un punto.**
       *
       * Esto apuntaba a un punto del eje trescientos metros por delante, y eso
       * es una persecución: el avión va siempre detrás del error en vez de
       * anticiparlo. Medido en Tenerife Norte, con el mando llegando entero al
       * avión: a la altura de decisión —cincuenta y tres metros— el piloto
       * llegaba **83 metros fuera del eje y 24 grados torcido**, y el juego le
       * mandaba al aire con toda la razón. Después se enderezaba y tocaba a
       * 0,7 m del eje, o sea que el avión podía: lo que llegaba tarde era la
       * corrección.
       *
       * Un piloto de verdad captura un eje apuntando **un ángulo** contra él y
       * lo va soltando según se acerca: es lo que hace cualquiera aparcando en
       * línea. El ángulo se limita a treinta grados, que es lo que cabe dentro
       * del margen de «torcido» del juego, que son veinte.
       */
      /*
       * **Y se mira más cerca cuanto más fuera se está.**
       *
       * Perseguir un punto del eje trescientos metros por delante converge,
       * pero tarde: medido en Tenerife Norte, a la altura de decisión el
       * piloto llegaba **83 metros fuera del eje y 24 grados torcido** y el
       * juego le mandaba al aire con toda la razón. Después se enderezaba y
       * tocaba a 0,7 m del eje, o sea que el avión podía; lo que llegaba tarde
       * era la corrección.
       *
       * Mirar más cerca es apuntar más contra el eje, que es lo que hace
       * cualquiera aparcando en línea: ángulo grande al principio y se va
       * soltando al llegar. Se probó también a mandar un rumbo de
       * interceptación calculado y salió peor —el avión se iba del otro lado—,
       * así que se queda lo que ya funcionaba, con la mirada variable.
       */
      /*
       * **Y la mirada se acorta al acercarse.**
       *
       * Trescientos metros fijos convergen despacio: saliendo de la base con
       * el eje a cincuenta metros, el avión llegaba al umbral todavía a
       * veinticinco —o sea, en el borde de una pista de cuarenta y cinco— y en
       * La Palma eso es tocar fuera. Medido allí: 25 m a mil metros del umbral
       * y 22 al tocar, convergiendo tres metros por kilómetro.
       *
       * Mirando más cerca cuando queda menos, el mismo lazo aprieta al final
       * sin ponerse nervioso lejos, que es lo que hace cualquiera aparcando en
       * línea. El suelo son ciento veinte metros: por debajo, el punto de mira
       * se mete dentro de la pista y el avión empieza a serpentear.
       */
      /*
       * Y un avión rápido mira más lejos: la mirada está pensada para los 33
       * m/s de la avioneta, y a 65 son la mitad de segundos para corregir.
       * **En todos**, no solo en los reactores: el JAZ 60 vuela la final a
       * cincuenta, y con la mirada de la avioneta llegaba a la pista todavía
       * serpenteando.
       */
      /*
       * **Y nunca más cerca que dos radios de viraje mientras quede
       * final**: persiguiendo un punto más cerca de lo que el avión puede
       * girar, se pasa del eje y vuelve —el JAZ 60 salía de la base a 585 m
       * del eje y se iba 300 m al otro lado; el JAZ 90, 1.800—. Con la mirada
       * más larga que el arco, la captura es una curva que se acuesta en el
       * eje. Cerca del umbral manda la de siempre.
       */
      /*
       * **Y los dos radios eran un amortiguador de más.** Con la mirada a
       * dos radios, el lazo de la captura —alabeo en proporción al rumbo que
       * falta— queda sobreamortiguado a cualquier velocidad, y su constante
       * de tiempo crece con ella: al JAZ 120 le daba veinticinco segundos.
       * Saliendo del viraje con cien metros de pasada, a la puerta de los
       * quinientos pies le quedaban veinte segundos de recta y llegaba a 106
       * m del eje; el JAZ 90, a 207 y 7° cruzado. Ninguna aproximación de
       * verdad llega así a esa puerta.
       *
       * Lo que impedía el vaivén de antes no era la mirada larga sino el
       * ángulo de captura: a 585 m del eje y mirando cerca, el JAZ 60 iba
       * hacia el eje de cara, a sesenta grados, y no le daba el radio para
       * enderezar. Así que el ángulo se acota —ver `ANGULO_DE_CAPTURA_EN_FINAL`—
       * y la mirada se queda en siete décimas de radio, que con el alabeo que
       * pide `alRumbo` es un amortiguamiento de siete décimas: el eje se coge
       * en unos diez segundos sin pasarse. Medido con un modelo del lazo antes
       * de volarlo: de 62 m a la puerta a menos de 10, a ochenta metros por
       * segundo.
       */
      const radio =
        (s.airspeed * s.airspeed) /
        (9.81 * Math.tan(TOPE_DE_INCLINACION_EN_LA_BASE));
      // Recogiendo, más cerca: ver `MIRADA_AL_RECOGER` (H108).
      const mirada =
        recogida && MIRADA_AL_RECOGER > 0
          ? Math.max(MIRADA_AL_RECOGER, Math.abs(desvio(s)) / Math.tan(ANGULO_DE_CAPTURA_EN_FINAL))
          : Math.max(
              Math.max(120, Math.min(300, falta * 0.4)) *
                Math.max(1, s.airspeed / 33),
              Math.min(0.7 * radio, falta * 0.6),
              Math.abs(desvio(s)) / Math.tan(ANGULO_DE_CAPTURA_EN_FINAL),
            );
      const tx = r.x + fx * (along + mirada);
      const tz = r.z + fz * (along + mirada);
      c.aileron = alPuntoPorElSuelo(s, tx, tz);
      /*
       * **Y saliendo de la base, el viraje a final es un arco que acaba en el
       * eje**, no una persecución.
       *
       * Con más de veinticinco grados por girar, se vira a fondo si el arco
       * que queda ya no cabe en lo que falta de eje, y se sigue derecho si
       * todavía sobra; así el viraje termina tangente al eje en vez de
       * cruzarlo. Es la cuenta de cualquier piloto en la base —«ahora»—, con
       * el radio de este avión medido en sus virajes. Por debajo de los
       * veinticinco grados, la captura de siempre.
       */
      /*
       * **Y dentro del viraje, la inclinación que deja el arco en el eje**, no
       * a fondo o nada.
       *
       * Era un interruptor: alerón a fondo mientras el arco no cupiera, alas
       * planas en cuanto cupiera. Y el radio con el que se mira, el aprendido
       * en los virajes del circuito (`deLadoAFondo`), sale más ancho que el de
       * la final: se mide con el alerón en su tope, o sea entrando y saliendo
       * del alabeo, y en la final la mano es más firme. Con el JAZ 50 en Los
       * Rodeos el viraje empezaba desde el viento en cola con un radio de unos
       * 850 m, a fondo giraba más cerrado que eso, el arco «sobraba» y
       * enderezaba a mitad de giro; luego volvía a virar, y hasta pedía
       * inclinación al otro lado por la deriva: cuatro tramos rectos en un
       * viraje de 150°, y la captura acabando a unos 3 km del umbral, con la
       * puerta de los quinientos pies a unos 2,2; alguna vez llegaba a ella
       * cruzado 12,6° y a 41 m del eje (H20a, #192).
       *
       * Un piloto ajusta la inclinación en el viraje para salir en el eje:
       * si le sobra, inclina menos, y si le falta, más. Es la misma cuenta del
       * arco vuelta del revés: lo que falta de eje, menos el segundo de
       * alabeo, partido por `1 − cos θ` es el radio que lo deja en el eje, y
       * su inclinación es `atan(v² / (g·R))`, con el tope de la base. Mirada
       * en cada fotograma, se corrige sola: si el avión gira más cerrado de lo
       * que dice la cuenta, el radio que falta crece y la inclinación baja,
       * sin enderezar del todo. Copiado en la mesa con el modelo del juego, las
       * ayudas de Taguato, el cruzado de casa y sus rachas, desde donde
       * empezaba el viraje en la traza de H20a: de cuatro tramos rectos a un
       * solo arco de 12° a 15°, y la captura acabando a 3,1 km en vez de 2,8.
       * Empezando desde la base a 600 m del eje, a 2,8 km en vez de 2,35, que
       * es llegar a la puerta todavía capturando.
       */
      {
        const a = elArcoHastaElEje(s);
        if (!aLaVista?.length && a.theta > (25 * Math.PI) / 180 && falta > 0) {
          if (!a.hacia) c.aileron = alRumbo(s, a.rumbo);
          else {
            const tray = Math.atan2(s.velocity.x, -s.velocity.z);
            const v = Math.hypot(s.velocity.x, s.velocity.z);
            const loDejaEnElEje =
              Math.max(1, a.falta - v * Math.sin(a.theta)) / (1 - Math.cos(a.theta));
            const inclinacion = Math.min(
              TOPE_DE_INCLINACION_EN_LA_BASE,
              Math.atan((v * v) / (9.81 * loDejaEnElEje)),
            );
            c.aileron = aInclinacion(Math.sign(error(a.rumbo, tray)) * inclinacion);
          }
        }
      }
      /*
       * **Y mientras quede ruta antes de la final recta, por sus puntos**, con
       * el viraje anticipado lo que mide su arco: un punto se pasa de pasada,
       * como lo pasa un ordenador de vuelo. Con el último, a la final por el
       * eje, que es lo de arriba.
       */
      if (aLaVista?.length) {
        const sig = aLaVista[0];
        const tras = aLaVista[1] ?? finalAhora(0);
        c.aileron = alPuntoPorElSuelo(s, sig.x, sig.z);
        const va = Math.atan2(sig.x - s.position.x, -(sig.z - s.position.z));
        const luego = tras ? Math.atan2(tras.x - sig.x, -(tras.z - sig.z)) : va;
        const giro = Math.abs(error(luego, va));
        const antesDeGirar = radio * Math.tan(Math.min(giro, 2.6) / 2) + 100;
        if (Math.hypot(sig.x - s.position.x, sig.z - s.position.z) < antesDeGirar) {
          aLaVista = aLaVista.slice(1);
          if (aLaVista.length === 0) aLaVista = null;
        }
      }
      if (t - ultimoRenglonDeLaFinal >= 1 && trazaDeLaFinal.length < 400) {
        ultimoRenglonDeLaFinal = t;
        const m = o.controles();
        trazaDeLaFinal.push(
          `${t.toFixed(0)}s ${fase} umbral ${Math.round(falta)} m · ruedas ${ruedas.toFixed(0)} senda ${(alto(s) - sendaDeVerdad).toFixed(1)}` +
            ` · eje ${desvio(s).toFixed(1)} rumbo ${((error(s.heading, hp) * 180) / Math.PI).toFixed(1)}°` +
            ` · ${Math.round(o.velocidadDeCabina?.() ?? s.airspeed * 1.94384)} kt sube ${s.verticalSpeed.toFixed(1)}` +
            ` · gas ${m.throttle.toFixed(2)} elev ${m.elevator.toFixed(2)} alerón ${m.aileron.toFixed(2)} flaps ${(m.flaps ?? 0).toFixed(2)}` +
            /*
             * Y lo que se pedía: la altura planeada contra la del avión —ver
             * `planearLaBajada`— y el ritmo que manda el automático, con el
             * ángulo de ataque. Sin esto la traza decía que se bajaba de más y
             * no si era porque se pedía o porque el avión no obedecía.
             */
            ` · plan ${(objetivo - alto(s)).toFixed(1)} pide ${memoriaDeSenda ? memoriaDeSenda.ritmo.toFixed(1) : "-"} α ${((s.alpha * 180) / Math.PI).toFixed(1)}°` +
            // Y el arco que queda: lo que falta por girar, los tres radios y lo que alarga.
            (arcoDeLaSenda
              ? ` · arco ${((arcoDeLaSenda.theta * 180) / Math.PI).toFixed(0)}° R ${arcoDeLaSenda.radios.map((x) => Math.round(x)).join("/")} +${Math.round(arcoDeLaSenda.demas)} m`
              : "") +
            /*
             * Y la velocidad que busca el gas, en indicada, con lo que la hace:
             * el margen de la final que pide el juego, lo que sopla de cara, lo
             * que va y viene el anemómetro —que ya no suma— y lo que queda del
             * margen en el umbral.
             */
            ` · quiere ${Math.round(pedidaEnIndicada * 1.94384)} kt (margen ${(aditivo * 1.94384).toFixed(1)}: cara ${(deCara * 1.94384).toFixed(1)} racha ${(racha * 1.94384).toFixed(1)}; umbral +${(enElUmbral * 1.94384).toFixed(1)})` +
            (sendaSinPerseguir ? " · sin perseguir" : "") +
            (recogida ? " · recogiendo" : ""),
        );
      }
      if (s.onGround && s.onRunway) {
        /*
         * Y a qué iba por el aire al tocar, con el gas: el juego da la toma
         * por rápida con su velocidad indicada, y en La Palma, con una salida
         * delante, la dio por rápida con el gas a 0,6 y sin gafas.
         */
        /*
         * Y lo más rápido que vuela el modelo de ahora, que en Guyrami pone el
         * listón de toma rápida por debajo de la Vref y cuarto (H101): ver
         * `listonDeToma`.
         */
        if (!toco)
          alTocar = {
            ias: s.airspeed,
            gas: o.controles?.()?.throttle ?? null,
            vref: o.avion?.()?.aproximacion ?? null,
            vmax: o.velocidadMaxima?.() ?? null,
            /*
             * Y **lo que pesaba al tocar**, kg, con lo que quedaba en los
             * depósitos (H114): la Vref de verdad sale de esta masa, y el banco
             * no lo decía. Ver `masaDeAhora`.
             */
            masa: o.avion?.()?.masa ?? null,
          };
        toco = t;
        /*
         * **Dónde se tocó.** Es el número que da nombre a #147 y el banco no
         * lo decía: en una pista de dieciocho metros de ancho, «aterrizó» sin
         * decir a cuántos metros del eje no significa nada. Se apunta también
         * cuánta pista se dejó atrás, que es lo que separa posarse en el
         * umbral de posarse a mitad de pista.
         */
        tocoDesviado = desvio(s);
        // Con signo: negativo es antes del umbral de aterrizaje.
        tocoPasadoElUmbral = -falta;
        pistaParaTocar = r.length - (r.desplazado ?? 0);
        pistaEntreUmbrales = pistaParaTocar - (r.desplazadoEnfrente ?? 0);
        pistaOrigenDeLaSenda = r.origenDeLaSenda ?? null;
        /*
         * Y a qué ritmo: lo apunta el juego en el instante de tocar, que es
         * cuando se sabe —ver `caidaAlTocar` en `aterrizaje.ts`—. Esta muestra
         * llega hasta una décima tarde, con el avión ya rodando.
         */
        const delJuego = o.caida?.();
        caidaAlTocar =
          typeof delJuego === "number" && delJuego > 0 ? delJuego : ultimaCaida;
        caidaDeQuien = {
          juego: typeof delJuego === "number" && delJuego > 0,
          modelo: +(s.touchdownSinkRate ?? NaN).toFixed(2),
        };
        recogida = null;
        desplazadoAlTocar = r.desplazado ?? 0;
        tocoA = s.airspeed;
        tocoSuelo = porElSuelo(s);
        flapsAlTocar = o.controles().flaps ?? 0;
        etapa = "frenar";
      }
    } else if (etapa === "frenar") {
      frenadaFotogramas++;
    if (fase === "en-puesto" || fase === "apagado") acaboEnLaPista = true;
      if (!s.onGround) frenadaEnElAire++;
      if (!s.onGround && botes.desde === null) {
        botes.desde = t;
        botes.cuantos++;
      } else if (s.onGround && botes.desde !== null) botes.desde = null;
      if (botes.desde !== null) botes.mas = Math.max(botes.mas, t - botes.desde);
      if (antesDeFrenar) {
        const dx = Math.hypot(
          s.position.x - antesDeFrenar.x,
          s.position.z - antesDeFrenar.z,
        );
        rodaduraMedida += dx;
        const enRuedas = o.pesoEnLasRuedas?.();
        if (typeof enRuedas === "number" && s.onGround) {
          enLasRuedasPorMetro += enRuedas * dx;
          enLasRuedasMetros += dx;
        }
      }
      antesDeFrenar = { x: s.position.x, z: s.position.z };
      c.throttle = 0;
      /*
       * **Y un reactor, con el morro abajo.** Tocando a su Vref con los flaps
       * de aterrizaje, el ala todavía sostiene el avión entero: con la
       * palanca en el centro, el JAZ 90 volvía a volar cinco metros y un
       * tercio de la frenada iba por el aire. Uno de verdad baja la rueda de
       * morro en cuanto toca y los frenos de tierra le quitan la sustentación
       * al ala; los frenos de tierra salen solos con la palanca armada —ver
       * `configurar`— y bajar el morro lo hace el piloto.
       *
       * **Y cualquiera que toque con los flaps de aterrizaje, igual**, que lo
       * que sostiene el avión es el ala con flaps y no el motor que lleve. El
       * JAZ 60 llega a La Gomera con todos fuera, y con la palanca en el
       * centro hacía lo que hacía el reactor: tocaba bien —a 1,45 m/s—,
       * volvía a volar —el 35 % de la frenada por el aire— y bajaba otra vez
       * de golpe. Un bote de más de tres segundos ya no es un bote para el
       * juego, que juzga el toque siguiente —ver `ALGO_MAS_QUE_UN_BOTE` en
       * `flight/aterrizaje.ts`—, y con razón: un aterrizaje que rebota y cae
       * es un aterrizaje duro. Así que «duro», sin galón de la toma y sin las
       * gafas, en dos de cada tres vuelos de El Hierro a La Gomera. Con el
       * modelo sencillo de Guyrami no: ahí la palanca no manda el ángulo y su
       * piloto vuela como volaba.
       */
      const morroAbajo = REACTOR_COMPLETO || (!SENCILLO && flapsAlTocar > 0.5);
      c.elevator = morroAbajo ? -0.3 : 0;
      c.brakes = 1;
      c.aileron = alRumbo(s, rumboPista);
      /*
       * **Y el timón, que es lo único que dirige recién tomado.**
       *
       * La carrera de frenada empieza a más de treinta metros por segundo, y a
       * esa velocidad la rueda de morro ya no tiene autoridad: se apaga entre
       * los ocho y los veintiocho. Es el mismo agujero que había en la carrera
       * de despegue, en el otro extremo del vuelo.
       *
       * Se vio en Yvytu Rape, que es una pista de hierba de dieciocho metros:
       * el avión tomaba en el eje, frenaba, se iba de lado y el vuelo acababa
       * con percance «fuera» a los trescientos sesenta y seis segundos —con el
       * aterrizaje ya hecho—.
       */
      c.rudder = Math.max(
        -1,
        Math.min(1, error(rumboPista, s.heading) * 1.5 - desvio(s) * 0.02),
      );
      /*
       * **Y se frena hasta la velocidad de la salida, no hasta paso de calle.**
       * Lo que toca aquí lo dice el juego —frenando para llegar a la boca a la
       * de esa salida: cincuenta nudos por una rápida, diez por una en
       * ángulo—, y es lo que hace quien sabe: suelta el freno ahí y rueda
       * hasta la salida. Antes se frenaba hasta ocho metros por segundo fuera
       * cual fuera la salida. Ver `hayQueFrenarEnLaPista`.
       */
      if (porElSuelo(s) < Math.max(8, o.rodaje() ?? 0)) {
        dejoDeFrenarA = porElSuelo(s);
        etapa = "volver";
      }
    } else if (etapa === "volver") {
      tiempoDeRodajeVuelta += paso;
      if (antes) {
        vueltaMetros += Math.hypot(
          s.position.x - antes.x,
          s.position.z - antes.z,
        );
      }
      antes = { x: s.position.x, z: s.position.z };
      /*
       * **Y a la de rodaje, no a empujones.** Esto era gas al sesenta por
       * ciento por debajo de la velocidad pedida y freno a fondo dos metros
       * por segundo por encima: con una avioneta, un vaivén; con un reactor,
       * que a seis décimas de gas empuja lo que un despegue corto, un tirón
       * detrás de otro hasta pasarse. En el circuito de Los Rodeos con el JAZ
       * 90, «más despacio» sonaba hasta cinco veces en la vuelta.
       *
       * Se rueda como se rueda: el gas justo —el que sostiene nueve metros por
       * segundo en ese avión es de cinco a diez centésimas, ver
       * `gasParaRodar`—, buscado poco a poco, y el freno cuando sobra. Y nunca
       * por encima de la de rodaje, pida lo que pida la raya.
       */
      // Y al final de la ruta pide cero, que es pararse encima de la raya.
      // Lo que pide el juego y nada más: veinte nudos en recta, treinta en
      // las largas, diez en los virajes, cincuenta por una salida rápida.
      // Estaba topado en nueve metros por segundo, lo de antes para todos.
      const quiere = o.rodaje() ?? 9;
      const vaA = porElSuelo(s);
      c.throttle = Math.max(
        0,
        Math.min(0.4, c.throttle + Math.max(-0.03, Math.min(0.03, (quiere - vaA) * 0.01))),
      );
      if (vaA > quiere + 0.5) c.throttle = Math.min(c.throttle, 0.02);
      c.brakes = vaA > quiere + 1.5 ? Math.min(1, (vaA - quiere - 1.5) * 0.5) : 0;
      /*
       * **Y cuando la raya pide parar, se para.** Con el freno solo por encima de
       * lo que pide más metro y medio, el avión seguía arrastrándose al ralentí
       * por debajo de eso: en el puesto de Los Rodeos, con el JAZ 50, siete metros
       * más allá de donde la raya llegaba a cero, con la rueda de morro tres
       * pasada del punto. Quien juega frena ahí, que es lo que le pide el alto del
       * señalero con el freno dibujado; y así lo que se mide es dónde para la raya.
       */
      if (quiere < 0.3 && vaA < 3) {
        c.throttle = 0;
        c.brakes = 1;
      }
      // Rodando por las calles: la salida rápida se toma a lo suyo y no cuenta.
      if (!s.onRunway && fase === "a-plataforma")
        rodajeMasRapido = Math.max(rodajeMasRapido, vaA);
      if (fase === "a-plataforma" || fase === "en-puesto") segundosFueraDeLaPista += paso;
      /*
       * **Y los flaps, cuando la lista los pide**, dos segundos después, que
       * es lo que hace quien la oye. Sin esto el banco no los recogía nunca,
       * la lista esperaba sus veinte segundos de paciencia y en La Palma no
       * cabía el punto siguiente antes de apagar.
       */
      {
        const leida = o.listaTrasLaToma?.() ?? [];
        const ultima = leida[leida.length - 1];
        if (ultima?.punto === "flaps" && ultima.como === "pide") {
          flapsPedidosHace += paso;
          if (flapsPedidosHace >= 2) o.pedirFlaps?.(0);
        }
      }
      c.aileron = timon(s, ruta);
      /*
       * Y el largo de **la ruta que el juego trazó** para volver, que es el
       * denominador bueno: dice si el avión siguió su camino o se fue por ahí,
       * y a diferencia del reloj no hereda dónde cayó el avión al frenar.
       *
       * Se queda con **la más larga que se llegó a ver** durante la vuelta, y
       * no con la del primer fotograma: la ruta de vuelta se traza un momento
       * después de tocar, así que mirándola una sola vez salía a medias —o
       * vacía, que es lo que daba La Gomera: «270 m rodados sobre 0 trazados»—.
       */
      {
        const r = o.ruta();
        let suma = 0;
        for (let i = 0; i < r.length - 1; i++) {
          suma += Math.hypot(r[i + 1][0] - r[i][0], r[i + 1][1] - r[i][1]);
        }
        largoDeLaRuta = Math.max(largoDeLaRuta, suma);
      }
      if (fase === "en-puesto" || fase === "apagado") etapa = "apagar";
    } else if (etapa === "apagar") {
      c.throttle = 0;
      c.brakes = 1;
      /*
       * **Con la llave, que es como se apaga.** Esto escribía `engineOn` en
       * los mandos y el juego no se enteraba de que se había apagado: no
       * pasaba por `toggleEngine`, que es donde llega el camión del
       * combustible en el campo de llegada. Así que el banco no veía nunca el
       * depósito con el que se sale de vuelta. Con el avión quieto y el gas
       * ya cerrado se gira la llave; si en cinco segundos no se ha podido,
       * se apaga a mano, que es lo que hacía antes.
       */
      esperandoParaApagar += paso;
      if (fase === "en-puesto" && c.engineOn) segundosFueraDeLaPista += paso;
      /*
       * **Y con la seña de cortar motores, no antes.** Quien juega apaga
       * cuando el señalero se lo dice, después del alto, los frenos y los
       * calzos; apagar antes era lo que salía en la tarjeta de «llegaste,
       * apagá el motor», tapándole. Se espera a esa seña si hay señalero
       * haciendo señas, con su red: veinte segundos.
       */
      const elSenalero = o.senalero?.();
      const sena = elSenalero?.grupo?.visible ? elSenalero.gestoDeAhora : null;
      const esperaLaSena = !!sena && sena !== "cortar" && esperandoParaApagar < 20;
      if (
        c.engineOn &&
        !esperaLaSena &&
        porElSuelo(s) < 1 &&
        (o.controles().throttle ?? 0) <= 0.05 &&
        o.tocarMando
      ) {
        senalero.alApagar ??= sena ?? "ninguna";
        /*
         * Y dónde estaba el avión respecto a su sitio y a qué iba: una seña
         * que no pasa del alto puede ser un avión pasado de la raya o uno que
         * no acaba de pararse, y son dos arreglos distintos.
         */
        senalero.alApagarComo ??= `a ${elSenalero?.comoVa?.restante ?? "?"} m de su sitio, a ${porElSuelo(s).toFixed(2)} m/s, tras ${esperandoParaApagar.toFixed(0)} s esperando`;
        o.tocarMando("motor");
        if (!o.controles().engineOn) c.engineOn = false;
      }
      if (esperandoParaApagar > 25) c.engineOn = false;
      /*
       * Y se le dan tres segundos al juego para contar el vuelo. La pantalla
       * de fin no sale en el mismo fotograma en que se para la hélice —tiene
       * su pausa, a propósito— y el banco salía corriendo antes de verla.
       */
      /*
       * **Y llegando a la GA 2 de Los Rodeos (H159), apagar en la W no es el final**: el tractor se engancha y se le
       * pide como quien juega, con la baliza y la llave, y el vuelo acaba cuando lo deja en el puesto.
       */
      llegadaConTractor.plan ??= o.inicio?.()?.llegadaConTractor ?? null;
      const deLlegada = fase === "apagado" ? (o.inicio?.()?.remolque ?? null) : null;
      if (deLlegada?.alPuesto) {
        const l = llegadaConTractor;
        if (l.fases.at(-1) !== deLlegada.fase) l.fases.push(deLlegada.fase);
        l.enganchado ??= +t.toFixed(1);
        l.largo ??= deLlegada.medida?.largo ?? null;
        if (deLlegada.fase === "empujando" && o.controles().engineOn) l.motorEmpujando = true;
        if (deLlegada.vueloTerminado && !deLlegada.acabado) l.terminadoAntes = true;
        l.tractorAlEmpezar ??= Math.hypot(deLlegada.tractor.x - deLlegada.avion.x, deLlegada.tractor.z - deLlegada.avion.z);
        if (deLlegada.fase === "enganchado") l.llegaEnganchado ??= +t.toFixed(1);
        const viene = deLlegada.fase === "llegando" || deLlegada.fase === "enganchando";
        if (viene && o.controles().engineOn) l.motorViniendo = true;
        if (viene && l.tocadoViniendo && deLlegada.medida?.fases?.some((f) => f.fase === "empujando")) l.empujaViniendo = true;
        // La baliza en cuanto la pide su tarjeta, también con el tractor viniendo (H163); y la llave, una vez mientras viene.
        if ((deLlegada.fase === "enganchado" || viene) && o.tocarMando) {
          if (!deLlegada.baliza) o.tocarMando("baliza");
          else if (viene && !l.tocadoViniendo) {
            o.tocarMando("motor");
            l.tocadoViniendo = true;
          } else if (deLlegada.fase === "enganchado" && !l.pedido) {
            o.tocarMando("motor");
            l.pedido = true;
          }
        }
        if (deLlegada.acabado) {
          l.alAcabar ??= deLlegada.alPuntoDelPuesto;
          l.fuera = deLlegada.medida?.fueraDelPavimento ?? null;
          l.peorAdelante = deLlegada.medida?.peorAdelante ?? null;
          l.terminado = deLlegada.vueloTerminado;
        }
      }
      if (fase === "apagado" && !(deLlegada?.alPuesto && !(deLlegada.acabado && deLlegada.vueloTerminado))) {
        await new Promise((r) => setTimeout(r, 3000));
        break;
      }
    }
  }

  /*
   * **Y el final, que con sellos por celebrar espera a que salgan** con el
   * avión apagado en el puesto, medio minuto como mucho: se le da ese medio
   * minuto y un poco. Ver `terminarAlCelebrar`.
   */
  for (let i = 0; i < 350 && o.fase() === "apagado" && !o.finDeVuelo(); i++)
    await new Promise((r) => setTimeout(r, 100));

  /*
   * **Y lo que el juego enseña en el campo de llegada, que es de allí.** La
   * torre, la aguja, el cuaderno y el tráfico miraban el campo de casa, así
   * que se toma aquí, con el avión ya apagado en su puesto de allí.
   */
  const alli = (() => {
    if (!destino) return null;
    const cabecera = o.puntoDeFinalDe?.(0, destino)?.cabecera ?? null;
    // Mirado mientras se estaba allí, no cortando la lista al final: tiene
    // tope, y en un vuelo largo lo de allí ya no está donde se cortaba.
    const dicho = clearedLandAlli;
    const aerodromos = [...(o.aerodromosVisitados?.() ?? [])];
    const pista = o.pistaDeAhora?.();
    const lejosDeAlli = (o.trafico?.() ?? []).map((a) =>
      pista ? Math.round(Math.hypot(a.x - pista.x, a.z - pista.z)) : -1,
    );
    return {
      cabecera,
      clearedLand: dicho,
      aerodromos,
      oaci: o.aerodromoDeAhora?.() ?? null,
      aguja: o.aguja?.() ?? null,
      traficoLejos: lejosDeAlli.length ? Math.max(...lejosDeAlli) : 0,
      traficoVisto: traficoVistoAlli,
      traficoMasLejos: traficoMasLejosAlli,
      conFrecuencia: o.conFrecuencia?.(destino) ?? true,
      frecuenciaOida: frecuenciaOidaAlli.slice(0, 6),
      frecuenciaOidaCuantas: frecuenciaOidaAlli.length,
    };
  })();


  const resultado = {
    etapa,
    alli,
    deVuelta: null,
    terrenoEnFinalAlli,
    tusAutorizaciones,
    esperandoPorAlguien,
    rojaMasLarga,
    rojaMasLargaDonde,
    rojaMasLargaJuego,
    rojaMasLargaVoz,
    condicionales,
    condicionalPorDetras,
    condicionalPorDetrasDonde,
    llegaAlEsperar,
    delBanco,
    fila: { ...fila, porDelante: [...fila.porDelante] },
    deFrente,
    deFrenteDonde,
    vueltaCerca,
    vueltaCercaDonde,
    vueltaMasCerca,
    radar,
    porQueSeDijo,
    // Si el campo donde se aterriza tiene torre: el de llegada, o el de ahora.
    aterrizaConTorre: o.conFrecuencia?.(destino ?? undefined) ?? true,
    saleConAfis,
    aterrizaConAfis,
    ordenesEnUnAfis,
    lamparaEnUnAfis,
    // Dónde se cruzó y dónde se acabó, si el vuelo iba a otro campo.
    destino: destino
      ? { pedido: destino, llego: enElDestino, acabo: o.campoDeAhora?.() ?? null }
      : null,
    /*
     * **Y si el vuelo se paró por un percance, cuál.**
     *
     * Sin esto, un percance y un atasco se cuentan igual —«acabó en volver a
     * los 900 s»— y son cosas muy distintas: en el percance el juego hizo lo
     * que tenía que hacer y el banco se quedó dando gas a un avión con los
     * frenos puestos durante once minutos. Ver `sufrirPercance`.
     */
    percance: o.percance?.() ?? null,
    donde,
    gafas: o.gafas?.() ?? null,
    sellos: o.sellos?.() ?? null,
    tapaSellos,
    segundos: +t.toFixed(1),
    // Y hasta dónde llegaba el presupuesto, que crece con la segunda frustrada: ver `tope`.
    tope: tope(),
    veces,
    subida,
    trazaDeLaFinal,
    /*
     * Los dos relojes, para poder compararlos: si el de juego avanzó mucho
     * menos que el de pared × `veces`, el vuelo no iba lento — iba parado.
     */
    paredSegundos: +((Date.now() - paredEmpezo) / 1000).toFixed(1),
    seQuedoSinPared,
    porQueSeCorto,
    atascadoEn,
    parteQueSalio,
    panelQueParo,
    vueltas: i,
    fases: [...fases].join(" "),
    cambiosDeFase,
    torreDijo: [...(o.dichoTodo?.().torre ?? deLaTorre)],
    // Del historial de la boca, no del muestreo: ver `dichoTodo`.
    cabinaDijo: o.dichoTodo?.().instructor ?? [...deLaCabina],
    cantados: [
      `total:${(o.cantados?.() ?? []).length}`,
      ...(o.cantados?.() ?? []).filter((c) => /V one|rotate|manejador/.test(c)),
      ...(o.descartadas?.() ?? []).filter((c) =>
        /comprometido|rotar|cabina\.v/.test(c),
      ),
    ],
    torreDijoTodo: o.dichoTodo?.().torre ?? [],
    // Y por qué se cayó lo que se cayó, que sin esto una boca muda es un
    // misterio. Ver `apuntarDescarte` en `audio/boca.ts`.
    descartes: o.descartadas?.() ?? [],
    /*
     * Y la conversación entera en orden, que es el gemelo del anterior: sin
     * las dos listas no se distingue «se dijeron cuatro cosas seguidas» de
     * «se dijeron dos y se perdieron otras dos». Ver `habladas` en
     * `audio/boca.ts`.
     */
    habladas: o.habladas?.() ?? [],
    trazaCoche,
    // Con qué letras te nombra la torre, para distinguir lo tuyo de lo de
    // los demás en `habladas`.
    misLetras: Object.entries(o.indicativo?.()?.deTorre ?? {})
      .filter(([k]) => /^c\d/.test(k))
      .map(([, v]) => v)
      .join("-"),
    // Todo lo que dijo cada boca, para poder contarlo al final del parte.
    todoLoDicho: o.dichoTodo?.() ?? {},
    // Y lo que el modo sin instructora no la dejó decir. Ver `OGA_SIN_INSTRUCTORA`.
    calladas: o.calladas?.() ?? [],
    /*
     * Y lo que la puerta de lo nombrado paró por no verse, y cuántos consejos
     * de la bajada nombraron qué. Ver `flight/lo-que-se-nombra.ts`.
     */
    noSeVeia: o.juegoParaTrazas?.()?.loNombradoParaBanco?.noSeVeia ?? [],
    // Y las que se fueron de la vista en la cola y sonaron con su gemela: ver `enSuLugar` en `game.ts`.
    dichasEnSuLugar: o.juegoParaTrazas?.()?.loNombradoParaBanco?.dichasEnSuLugar ?? [],
    consejos: (o.cantados?.() ?? []).filter((c) => /^(consejo|paso )/.test(c)).map((c) => c.split(" [")[0]),
    // Y el arco de agua, si esta llegada lo trajo: por qué, dónde y cuándo se abrió (#143).
    arco: (o.cantados?.() ?? []).filter((c) => /^arco de agua/.test(c)).map((c) => c.split(" [")[0]),
    /*
     * **Y la voz de la máquina, que no pasa por ninguna boca**: la cuenta y
     * los avisos de las cajas. Con la cuenta, cada número con lo que marcaba
     * el radioaltímetro al pedirlo. Ver `audio/maquina.ts`.
     */
    maquina: o.maquina?.() ?? [],
    cuentaOida: o.cuentaOida?.() ?? [],
    // Y lo que sonó por la megafonía, en orden: el guion de la cabina.
    megafonia: o.megafonia?.() ?? [],
    // Y la línea de tiempo del trayecto, con `OGA_RUTA`.
    lineaDeRuta,
    // Y lo que contó la comandante en el crucero, con su hora. Ver `OGA_MOMENTOS`.
    momentosDeCrucero: o.momentosDeCrucero?.() ?? [],
    // Y cuándo tocó y cuándo se contó cada porqué: la cabina estéril y los nudos (H191), y los platos (H193).
    porques: o.porques?.() ?? [],
    // Y lo que pasó con la voz de cada paso de la cadena, sin tope (H200). Ver `pasosHablados` en `game.ts`.
    pasosHablados: o.pasosHablados?.() ?? [],
    // Y lo que la boca tiró por reloj, sin tope, con detrás de quién (H201). Ver `caducadas` en `boca.ts`.
    caducadas: o.caducadas?.() ?? [],
    // Y lo que se echó de una cola llena, con lo que había dentro (H213). Ver `echadas` en `boca.ts`.
    echadas: o.echadas?.() ?? [],
    // Y la lista de después del aterrizaje, punto por punto con su hora.
    listaTrasLaToma: o.listaTrasLaToma?.() ?? [],
    // Y los motivos y tonos que sonaron, con su hora: los de cabina y el de cambio.
    tonos: (o.sonidos?.() ?? []).map((x) => ({ ...x })),
    pistaDeOtros,
    pistaDeOtrosDonde,
    dadaAOtroTrasLaTuya,
    sinAnularAlDartela,
    frustradasPorLaPista,
    frustradasPorElJuego,
    frustradasPorLaPuerta,
    idasPorLaPuerta,
    frustradasPorLaToma,
    tomasLargasFrenadas,
    idaPorLaToma,
    trazaTrasIrse,
    ordenesDeIrse,
    entradasEnLaPista,
    laFinalDeAlli: { ...laFinalDeAlli, subidaMaxima: Math.round(laFinalDeAlli.subidaMaxima) },
    vocesAlCruzar,
    vocesAlTocar,
    cantadosAlCruzar,
    cantadosAlTocar,
    cantadosTodos: o.cantados?.() ?? [],
    habladasTotal: o.habladasTotal?.() ?? null,
    bajandoATuPista,
    bajandoATuPistaDonde,
    enTuPistaSinOrden,
    enTuPistaSinOrdenDonde,
    alCostadoDeTuPista,
    pistaOcupadaPuesta,
    filaAlLlegar,
    paradoEnTuCalle,
    rodoElDeLlegar,
    retencionMasLarga: o.retencionMasLarga?.() ?? null,
    porTuSalida: o.porTuSalida?.() ?? null,
    frustradasPorTuSalida,
    retuvoAlli:
      retencionAlCruzar !== null && (o.retencionMasLarga?.() ?? 0) > retencionAlCruzar,
    ventanillaEnFinal,
    ventanillaQueSube,
    ventanillaConOtroPlan,
    fotosDeLaHistoria,
    dosEnLaPista,
    dosEnLaPistaDonde,
    sinHueco,
    sinHuecoDonde,
    masRapidoEnPista: Math.round(masRapidoEnPista),
    seSalioEnPista: Math.round(seSalioEnPista),
    gasEnLaCarrera: +gasEnLaCarrera.toFixed(2),
    verV1: [...verV1],
    tarjetas: [...vistas].join(" "),
    vecesQueDijoToca: o.vecesQueDijoToca?.() ?? null,
    porQueSeMando: o.porQueSeMando?.() ?? null,
    cuandoDijoToca: cuandoDijoToca.join(" · "),
    queLaTapo,
    masBajoSobreLaPista:
      mejorAltura === Infinity ? null : +mejorAltura.toFixed(1),
    alEstarAbajo: { vertical: +mejorVertical.toFixed(1), fase: mejorFase },
    // El principio y el final: los dos sitios donde se atasca un vuelo.
    /*
     * El principio y **el final**, que es donde se atasca un vuelo.
     *
     * Era una ventana fija en mitad de la traza —de la muestra 88 a la 150—,
     * y eso valía cuando lo que fallaba era el rodaje de salida. Desde que el
     * bucle se corta al romperse, lo que hay que ver es lo de justo antes del
     * percance, y una ventana fija cae en cualquier otro sitio.
     */
    linea: [...linea.slice(0, 4), "…", ...linea.slice(-70)],
    hitos,
    carrera: carrera.slice(0, 40),
    mudoMaximo: +mudoMaximo.toFixed(1),
    andaConUnoDelante: { visto: andaConUnoDelante.visto, mas: +andaConUnoDelante.mas.toFixed(1) },
    mudoDonde,
    mudoAntes,
    puertas,
    vueltaMetros: Math.round(vueltaMetros),
    largoDeLaRuta: Math.round(largoDeLaRuta),
    ortofoto: o.ortofoto?.() ?? null,
    pendiente: pendiente === null ? null : +(pendiente * 100).toFixed(1),
    llegadaConTractor,
    senalero: {
      visto: senalero.visto,
      donde: senalero.donde,
      porQueNo: [...senalero.porQueNo],
      gestos: [...senalero.gestos],
      alApagar: senalero.alApagar,
      alApagarComo: senalero.alApagarComo,
      masCerca: Math.round(senalero.masCerca),
    },
    verBackTaxi: (() => {
      const v = [...verBackTaxi];
      return v.length > 6
        ? [...v.slice(0, 2), `…${v.length - 5}…`, ...v.slice(-3)]
        : v;
    })(),
    sinRaya: +sinRaya.toFixed(1),
    sinRayaDonde,
    sinRayaPrimero,
    // Los cantos con sus números, para poder ver dónde se repite algo.
    cantados: o.cantados?.() ?? [],
    // Si este avión decide con V1, que es donde se dice «seguí» (H37i).
    seSigueEnV1: o.avion?.().seSigueEnV1 ?? true,
    // El tiempo que hizo: lo único que cambia entre pasadas. Ver el informe.
    meteo: o.meteo?.() ?? null,
    lejosDelCoche: Math.round(lejosDelCoche),
    lejosEsperando: Math.round(lejosEsperando),
    cochePisaLaPista,
    quienRecibe,
    ruedasAlAterrizar,
    cocheEnElAire: +cocheEnElAire.toFixed(2),
    cocheEnElAireDonde,
    cocheEnPista: Number.isFinite(cocheEnPista)
      ? Math.round(cocheEnPista)
      : null,
    cocheEnPistaDonde,
    cocheCercaEnPista: Number.isFinite(cocheCercaEnPista)
      ? Math.round(cocheCercaEnPista)
      : null,
    lejosDondeCoche,
    enBici: o.enBici?.() ?? false,
    biciGuiando: +biciGuiando.toFixed(1),
    biciVista: +biciVista.toFixed(1),
    saleConTorre,
    ladoAlEstarCerca: Number.isFinite(ladoAlEstarCerca)
      ? Math.round(ladoAlEstarCerca)
      : -1,
    cercaDelCoche: Number.isFinite(cercaDelCoche)
      ? Math.round(cercaDelCoche)
      : -1,
    cercaCuando,
    terrenoEnPista: +terrenoEnPista.toFixed(1),
    dijoToca,
    pidioFreno,
    ida: +tiempoDeRodajeIda.toFixed(0),
    idaSinRodar,
    idaPorTrafico: +perdidoPorTrafico.toFixed(0),
    idaPorQuien: [...porQuienSePerdio].map(([q, t]) => `${q} ${t.toFixed(0)} s`),
    idaMetros: Math.round(idaMetros),
    largoDeLaIda: Math.round(largoDeLaIda),
    idaComoPideElJuego: Math.round(idaComoPideElJuego),
    trazaIda,
    vocesEnFinal,
    vocesDeLaToma,
    vueltaPedida,
    trazaRoja,
    vuelta: +tiempoDeRodajeVuelta.toFixed(0),
    despego: +despego.toFixed(0),
    toco: +toco.toFixed(0),
    alTocar,
    // Y lo que pesaba al empezar, con el combustible del plan (H114).
    masaAlSalir: suyas.masa ?? null,
    tocoDesviado: +tocoDesviado.toFixed(1),
    tocoPasadoElUmbral: Math.round(tocoPasadoElUmbral),
    pistaParaTocar: Math.round(pistaParaTocar),
    pistaEntreUmbrales: Math.round(pistaEntreUmbrales),
    pistaOrigenDeLaSenda,
    caidaAlTocar: caidaAlTocar === null ? null : +caidaAlTocar.toFixed(2),
    caidaDeQuien,
    /*
     * **Y lo que juzgó el juego de esa toma**: el veredicto y la caída con la
     * que lo juzgó. El banco mide la toma por su cuenta, y cuando las dos
     * medidas no dicen lo mismo —«se toca con recogida» en verde y las gafas
     * sin ganar— es lo único que dice cuál de las dos se equivoca.
     */
    tomaDelJuego: (() => {
      const u = o.inicio?.()?.ultimaToma ?? null;
      return u ? { veredicto: u.veredicto, caida: +u.caida.toFixed(2), pasado: u.pasado, zona: u.zona } : null;
    })(),
    obediente: obedienteEnElBanco
      ? {
          atendidos: obediente.atendidos,
          gasAjeno: obediente.gasAjeno,
          // Quién llevó el gas de la final: lo apunta el juego. Ver `apuntarCanto`.
          gasDeLaFinal: (o.cantados?.() ?? [])
            .filter((x) => x.startsWith("gas de la final"))
            .map((x) => x.replace(/ \[.*$/, "")),
        }
      : null,
    enLaPuerta,
    empezoLaRecogida,
    rodajeMasRapido: +rodajeMasRapido.toFixed(1),
    segundosFueraDeLaPista: +segundosFueraDeLaPista.toFixed(1),
    desplazadoAlTocar: Math.round(desplazadoAlTocar),
    tocoA: +tocoA.toFixed(0),
    rodaduraMedida: Math.round(rodaduraMedida),
    enLasRuedas:
      enLasRuedasMetros > 0 ? +(enLasRuedasPorMetro / enLasRuedasMetros).toFixed(3) : null,
    tocoSuelo: +tocoSuelo.toFixed(1),
    frenadaFotogramas,
    frenadaEnElAire,
    botes: { mas: +botes.mas.toFixed(1), cuantos: botes.cuantos },
    acaboEnLaPista,
    dejoDeFrenarA: +dejoDeFrenarA.toFixed(1),
    galones: o.galones().map((g) => g.id ?? g),
    fin: o.finDeVuelo(),
    /*
     * **Y el vuelo siguiente que ofrece el panel del final**: cuál, si se ve,
     * y si es de verdad una ruta de aquí a la que este avión llega. Se mira
     * con las reglas de siempre —los destinos del campo y `cabeEn`—, no con
     * la cuenta que lo eligió. Ver `flight/siguiente-vuelo.ts`.
     */
    siguiente: await (async () => {
      const propuesto = o.juegoParaTrazas?.()?.siguienteParaBanco ?? null;
      const caja = document.querySelector('[data-hud="fin-seguir"]');
      const enPantalla = !!caja && !caja.hidden;
      const aqui = o.campoDeAhora?.() ?? null;
      if (!propuesto) return { propuesto, enPantalla, aqui, deAqui: null, cabe: null };
      const { conSuAerodromo, SCENARIOS, destinosDe } = await import("/src/world/scenarios.ts");
      const { cabeEn, campoDe } = await import("/src/flight/cabe.ts");
      const { aircraftById } = await import("/src/flight/aircraft.ts");
      const sitio = SCENARIOS.find((e) => e.id === aqui);
      // Con su aeródromo, si lo trae aparte: `campoDe` lee de él la superficie y las
      // distancias publicadas. Ver `aerodromoAparte`.
      const hallado = SCENARIOS.find((e) => e.id === propuesto);
      const alla = hallado && (await conSuAerodromo(hallado));
      return {
        propuesto,
        enPantalla,
        aqui,
        deAqui: !!sitio && destinosDe(sitio).includes(propuesto),
        cabe: !!alla && cabeEn(aircraftById(o.avion().id), campoDe(alla)).cabe,
      };
    })(),
    avion: o.avion?.() ?? null,
    /*
     * **Y a qué altura del suelo se queda el avión parado.**
     *
     * Se mide al principio, con el avión en su puesto y quieto: el punto más
     * bajo del modelo tiene que estar en el asfalto. Flotaba exactamente la
     * altura de su tren —1,40 m el Pykasu, 1,80 el Mainumby— porque el
     * cargador bajaba el modelo lo que mide él y no lo que el juego lo había
     * subido. No se veía porque la sombra se dibuja aparte, contra el suelo, y
     * tapaba el hueco desde la cámara de persecución.
     */
    flota: alPrincipioFlotaba?.d ?? null,
    flotaSobre: alPrincipioFlotaba?.sobre ?? null,
  };
  /*
   * **Y el tramo de vuelta, que no lo arrancaba nadie.**
   *
   * El banco acababa en «apagado» en el campo de llegada, así que nada miraba
   * lo que pasa al volver a arrancar allí: con qué depósito se sale, a dónde
   * dice la ruta que se va y si el coche del sígame vuelve a guiar o se queda
   * apartado donde lo dejó la llegada. Y la aguja al decidir volverse a medio
   * camino, que señalaba al campo más cercano en vez de al de salida.
   *
   * Va lo último, con todo lo del vuelo ya leído: arrancar abre un tramo nuevo
   * —cierra el panel del final, pone los galones a cero— y el avión acaba
   * volando hacia casa.
   *
   * Se arranca con la llave, se deja un momento al juego y se mira. Después
   * se pone el avión volando al sesenta por ciento del camino a casa, se
   * decide volver —la vuelta al campo de salida del tramo— y se lee la aguja.
   */
  resultado.deVuelta = await (async () => {
    if (!destino || o.fase() !== "apagado") return null;
    const kilosAlApagar = o.combustible?.()?.kilos ?? null;
    // El tráfico dibujado al apagar, para ver que no se queda en el tramo nuevo. Ver `laTorreYSuTraficoDeCero`.
    const traficoAlApagar = (o.trafico?.() ?? []).map((q) => q.matricula);
    c.throttle = 0;
    c.brakes = 1;
    o.tocarMando?.("motor");
    c.engineOn = true;
    await new Promise((r) => setTimeout(r, 2500));
    const ruta = o.rutaDelVuelo?.() ?? null;
    const lectura = {
      kilosAlApagar,
      traficoAlApagar,
      trafico: (o.trafico?.() ?? []).map((q) => q.matricula),
      kilos: o.combustible?.()?.kilos ?? null,
      carga: o.cargaDelTramo?.() ?? null,
      ruta,
      fase: o.fase(),
      raya: (o.ruta?.() ?? []).length,
      apartado: o.cocheApartado?.() ?? null,
      aguja: null,
      alUmbral: null,
    };
    const u = o.puntoDeFinalDe?.(0, destino);
    const casa = ruta?.destino ? o.puntoDeFinalDe?.(0, ruta.destino) : null;
    if (!u || !casa) return lectura;
    const x = u.x + (casa.x - u.x) * 0.6;
    const z = u.z + (casa.z - u.z) * 0.6;
    const rumbo = (Math.atan2(casa.x - u.x, -(casa.z - u.z)) + 2 * Math.PI) % (2 * Math.PI);
    o.ponerDestino?.(destino);
    /*
     * **Volando de verdad: por encima del suelo que haya ahí debajo.**
     *
     * Iba a mil quinientos metros a secas, y de La Gomera a Los Rodeos la
     * recta pasa por las faldas del Teide: al sesenta por ciento el suelo
     * está a mil seiscientos veintidós. El avión quedaba dentro del monte, el
     * modelo lo subía a la ladera y el juego, con razón, lo daba por rodando;
     * y en tierra la aguja señala la pista que se tiene más cerca, que desde
     * allí es Tenerife Sur, a treinta y un kilómetros. El rojo «señala a 31,6
     * km · el umbral de la-gomera está a 59,5 km» (#104) era eso, y no la
     * aguja: medido con el avión a seiscientos metros sobre el suelo, señala
     * La Gomera a 59,4 con el umbral a 59,4.
     */
    const alto = Math.max(1500, (o.suelo?.(x, z) ?? 0) + 600);
    o.colocar(x, alto, z, o.avion().aproximacion + 20, rumbo);
    await new Promise((r) => setTimeout(r, 800));
    lectura.aguja = o.aguja?.() ?? null;
    const ahora = o.estado().position;
    lectura.alUmbral = Math.round(Math.hypot(u.x - ahora.x, u.z - ahora.z));
    // Y si no está volando, que se diga: la aguja en tierra mira otra cosa.
    lectura.enElSuelo = o.estado().onGround;
    return lectura;
  })();
  /*
   * **Y de la GA 2, el tramo siguiente** (H160): la llave, como quien juega, abre otro tramo y engancha el tractor que lo
   * saca hacia delante hasta la W, con el motor parado; ni arranca ni sale rodando. Va lo último, como `deVuelta`: abrir un
   * tramo cierra el panel del final y pone los galones a cero.
   */
  if (llegadaConTractor.terminado && !resultado.deVuelta && o.fase() === "apagado" && o.tocarMando) {
    o.tocarMando("motor");
    await new Promise((r) => setTimeout(r, 1500));
    const sig = o.inicio?.()?.remolque ?? null;
    llegadaConTractor.siguiente = { haciaDelante: sig?.haciaDelante ?? null, fase: sig?.fase ?? null, motor: o.controles().engineOn };
  }
  return resultado;
}, [VECES, DESTINO, TRAMO, CRUCERO_PEDIDO, !!process.env.OGA_TRAZA_COCHE, A_TIEMPO_REAL, process.env.OGA_PISTA_OCUPADA === "1", BAMBOLEO, OBEDIENTE, process.env.OGA_FILA_DE_SALIDA === "1", RUTA_PEDIDA, TOMA_LARGA, LLEGA_AL_ESPERAR, TRAFICO_PEDIDO]);
fotografiando = false;
await fotos;
mirandoLaLista = false;
await laLista;
/** Lo que de verdad sonó en el vuelo. Ver `scripts/oido.mjs`. */
const oido = await loOido(page);
const frasesDelVuelo = frasesOidas(oido.sonidos);
// Y los relevos de frecuencia, con lo que dijo la torre y la colación (H174), y la autorización con su código (H186).
for (const c of (vuelo.cantados ?? []).filter((x) => x.startsWith("relevo:") || x.startsWith("autorización:")))
  console.log(`  ${c.split(" [")[0]}`);
/*
 * **Y la tarjeta del tractor de la GA 2, con su voz** (H163): «nos lleva hasta la calle» al salir de ella y «nos mete de
 * espaldas» al llegar. Sin grabar, en el Brave de Linux, que no tiene voces del sistema, no sonaban.
 */
const SALE_DE_LA_GA_2 = /^AG[4-7]$/.test(PUESTO ?? "");
for (const [clave, toca, como] of [
  ["vuelo.remolqueHaciaDelante", SALE_DE_LA_GA_2, "al salir de la GA 2"],
  ["vuelo.remolqueDeEspaldas", !!vuelo.llegadaConTractor?.plan, "al llegar a la GA 2"],
]) {
  if (!toca) continue;
  const sono = frasesDelVuelo.filter((f) => f.voz === "instructor" && f.piezas.includes(clave));
  comprobar(
    `y ${como}, la tarjeta del tractor suena con la voz de la instructora (${clave})`,
    sono.length > 0 && sono.every((f) => f.entera),
    sono.length ? `sonó ${sono.length} ${sono.length === 1 ? "vez" : "veces"}${sono.every((f) => f.entera) ? ", entera" : ", cortada"}` : "no sonó",
    "una frase sin grabar es muda en el Brave de Linux, y quien no lee se queda sin saber qué hacer (H163)",
  );
}
const ceroDelOido = frasesDelVuelo[0]?.t0 ?? 0;
/*
 * **Y el recuento del aire de la ladera** (H246): cuántas muestras en el aire, cuántas con la ladera subiendo o
 * bajando más de medio metro por segundo, lo más fuerte de cada lado con su sitio, la brisa y lo que costó mirarlo.
 * Informativo: no hay listón. Ver `flight/ladera.ts`.
 */
{
  const l = await page.evaluate(() => ({ ...(globalThis.__laderaDelBanco ?? { muestras: [] }), viento: globalThis.__oga?.ladera?.().viento ?? null })).catch(() => null);
  const m = l?.muestras ?? [];
  if (m.length) {
    const sube = m.filter((q) => q.sube > 0.5).length;
    const baja = m.filter((q) => q.sube < -0.5).length;
    const max = m.reduce((a, q) => (q.sube > a.sube ? q : a), m[0]);
    const min = m.reduce((a, q) => (q.sube < a.sube ? q : a), m[0]);
    const brisa = m.reduce((a, q) => (Math.abs(q.brisa) > Math.abs(a.brisa) ? q : a), m[0]);
    const segundos = Math.max(1, m.at(-1).t - m[0].t);
    const v = l.viento ? `${Math.hypot(l.viento.x, l.viento.z).toFixed(1)} m/s` : "—";
    console.log(
      `  ladera (H246), con el parte a ${v}: ${m.length} muestras en el aire · sube > 0,5 m/s en ${sube} · baja < −0,5 en ${baja}` +
        ` · lo más fuerte +${max.sube} m/s a ${max.alto} m sobre el suelo (${max.fase}, ${max.x}, ${max.z})` +
        ` y ${min.sube} m/s a ${min.alto} m (${min.fase}, ${min.x}, ${min.z})` +
        ` · brisa ${brisa.brisa} m/s a ${brisa.alto} m · ${((m.at(-1).cotas - m[0].cotas) / segundos).toFixed(0)} cotas por segundo del banco`,
    );
  } else console.log("  ladera (H246): sin muestras en el aire");
}
const turbulenciaDelVuelo = await page
  .evaluate(() => globalThis.__oga?.turbulencia?.() ?? null)
  .catch(() => null);
/** Si el avión lleva tripulación de cabina: toboganes, servicio, cinturones. */
const llevaTripulacion = await page
  .evaluate(() => !!globalThis.__oga?.avion?.().conTripulacion)
  .catch(() => false);
/*
 * **Y lo que se dijo, en orden y con su hora, si se pide.** `OGA_VOCES=fichero`
 * vuelca las frases que sonaron y las que se cayeron: para saber qué ocupaba
 * la boca cuando una orden de la torre caducó esperando, el recuento no
 * basta; hace falta la línea de tiempo.
 */
if (process.env.OGA_VOCES) {
  const { writeFile } = await import("node:fs/promises");
  await writeFile(
    process.env.OGA_VOCES,
    JSON.stringify(
      {
        habladas: vuelo.habladas,
        descartes: vuelo.descartes,
        todo: vuelo.todoLoDicho,
        calladas: vuelo.calladas,
        sinInstructora: process.env.OGA_SIN_INSTRUCTORA === "1",
        maquina: vuelo.maquina,
        // Y lo que pasó con las aves de la final. Ver `vigilarLasAves`.
        aves: (vuelo.cantados ?? []).filter((c) => c.startsWith("aves:")),
        // Y los pasos del «¿y ahora qué?», y quién llevó el gas de la final.
        pasos: (vuelo.cantados ?? []).filter(
          (c) => c.startsWith("paso ") || c.startsWith("gas de la final"),
        ),
        // Y los consejos de la bajada y la final, para contar lo que se dice.
        consejos: (vuelo.cantados ?? []).filter((c) => c.startsWith("consejo ")),
        cuenta: vuelo.cuentaOida,
        megafonia: vuelo.megafonia,
        momentosDeCrucero: vuelo.momentosDeCrucero,
        porques: vuelo.porques,
        pasosHablados: vuelo.pasosHablados,
        caducadas: vuelo.caducadas,
        echadas: vuelo.echadas,
        // La final del destino, en voces: ver `vocesAlCruzar`.
        ordenesDeIrse: vuelo.ordenesDeIrse,
        laFinalDeAlli: vuelo.laFinalDeAlli,
        vocesAlCruzar: vuelo.vocesAlCruzar,
        vocesAlTocar: vuelo.vocesAlTocar,
        habladasTotal: vuelo.habladasTotal,
        cantadosDeLaFinal:
          vuelo.cantadosAlCruzar === null
            ? []
            : (vuelo.cantadosTodos ?? []).slice(
                vuelo.cantadosAlCruzar,
                vuelo.cantadosAlTocar ?? undefined,
              ),
        /*
         * Y lo que de verdad sonó, con su voz, su hora de audio **y cuándo
         * acabó**: sin el final, una frase de diez segundos se lee como diez
         * segundos de boca callada.
         */
        oido: frasesDelVuelo.map(
          (f) => `${enUnaLinea(f, ceroDelOido)} → ${(f.t1 - ceroDelOido).toFixed(1)}s`,
        ),
        navegador: oido.navegador,
        turbulencia: turbulenciaDelVuelo,
      },
      null,
      1,
    ),
  );
}

/*
 * ── **La línea de tiempo del trayecto, con `OGA_RUTA`** ──
 *
 * Quién habla y cuándo, en qué tramo del vuelo, y los silencios: el rato
 * seguido sin ninguna voz —ni la instructora, ni la torre, ni la comandante,
 * ni la máquina—. Lo que sonó lo dice el oído, con su hora de audio; el
 * tramo, la línea de tiempo del juego, con su hora de pared. Las dos se casan
 * por el reloj de pared, que el oído apunta al empezar cada pieza.
 */
const tramoDe = (r, yaArriba) => {
  if (["estacionado", "arrancando", "rodando", "esperando", "autorizado", "back-taxi", "alineando"].includes(r.fase))
    return "tierra-salida";
  if (["despegando", "comprometido"].includes(r.fase)) return "despegue";
  if (r.fase === "en-vuelo") {
    if (r.bajando) return "bajada";
    if (yaArriba) return "crucero";
    return "subida";
  }
  if (["abandonando", "a-plataforma", "en-puesto", "apagado"].includes(r.fase)) return "tierra-llegada";
  return "final";
};
const rutaDelVuelo = [];
const silenciosPorTramo = new Map();
if (RUTA_PEDIDA && (vuelo.lineaDeRuta ?? []).length) {
  const renglones = vuelo.lineaDeRuta;
  let yaArriba = false;
  for (const r of renglones) {
    if (r.fase === "en-vuelo" && !r.bajando && r.crucero && Math.abs(r.msl - r.crucero) < 60)
      yaArriba = true;
    r.tramo = tramoDe(r, yaArriba);
  }
  /*
   * Del reloj de audio al de pared, **con el de la primera pieza de cada
   * frase**: cuándo se pidió que sonara —su hora de pared— más lo que se
   * programó por delante en el reloj del audio. Uno solo para todo el vuelo
   * no vale: con la máquina cargada el reloj del audio se queda atrás del de
   * pared —medido, cuatro minutos y medio en veinte—, y la llegada salía
   * «bajando a 537 m».
   */
  const piezaDe = (f) =>
    oido.sonidos.find(
      (x) => x.voz === f.voz && Math.abs(x.t0 - f.t0) < 0.02 && Number.isFinite(x.ahora),
    );
  const enParedDe = (f) => {
    const x = piezaDe(f);
    return x ? x.pared / 1000 + (x.t0 - x.ahora) : null;
  };
  const renglonEn = (pared) => {
    let mejor = renglones[0];
    for (const r of renglones) {
      if (r.pared > pared) break;
      mejor = r;
    }
    return mejor;
  };
  const desde = renglones[0].pared;
  const hasta = renglones[renglones.length - 1].pared;
  const frases = frasesDelVuelo
    .map((f) => {
      const p0 = enParedDe(f);
      return p0 === null ? null : { ...f, p0, p1: p0 + (f.t1 - f.t0) };
    })
    .filter((f) => f !== null && f.p1 >= desde && f.p0 <= hasta)
    .sort((a, b) => a.p0 - b.p0);
  for (const f of frases) {
    const r = renglonEn(f.p0);
    rutaDelVuelo.push(
      `${String(r.t.toFixed(0)).padStart(5)} s  ${r.tramo.padEnd(15)} ${String(r.alto).padStart(5)} m  ${f.voz}: ${f.piezas.slice(0, 3).join(" ")}${f.piezas.length > 3 ? " …" : ""}`,
    );
  }
  // Los huecos: lo que queda entre las frases, juntando las que se pisan.
  const ocupado = frases.map((f) => [f.p0, f.p1]).sort((a, b) => a[0] - b[0]);
  const huecos = [];
  let libreDesde = desde;
  for (const [a, b] of ocupado) {
    if (a > libreDesde) huecos.push([libreDesde, a]);
    libreDesde = Math.max(libreDesde, b);
  }
  if (hasta > libreDesde) huecos.push([libreDesde, hasta]);
  /*
   * Un hueco que cruza de un tramo a otro se reparte: cada tramo se queda con
   * lo suyo, que es lo que se oye en él.
   */
  for (const [a, b] of huecos) {
    let tramo = null;
    let empieza = a;
    for (const r of renglones) {
      if (r.pared < a) continue;
      if (r.pared > b) break;
      if (tramo === null) tramo = r.tramo;
      if (r.tramo !== tramo) {
        const largo = r.pared - empieza;
        const antes = silenciosPorTramo.get(tramo);
        if (!antes || largo > antes.largo)
          silenciosPorTramo.set(tramo, { largo, t: renglonEn(empieza).t });
        tramo = r.tramo;
        empieza = r.pared;
      }
    }
    if (tramo === null) tramo = renglonEn(a).tramo;
    const largo = b - empieza;
    const antes = silenciosPorTramo.get(tramo);
    if (!antes || largo > antes.largo) silenciosPorTramo.set(tramo, { largo, t: renglonEn(empieza).t });
  }
  console.log("\n  el trayecto, quién habla y cuándo:\n");
  for (const l of rutaDelVuelo) console.log(`    ${l}`);
  console.log("\n  silencios largos (más de 30 s):\n");
  for (const [a, b] of huecos)
    if (b - a > 30) {
      const r = renglonEn(a);
      console.log(`    ${(b - a).toFixed(0).padStart(4)} s desde ${r.t.toFixed(0)} s · ${r.tramo} · ${r.alto} m`);
    }
  console.log("\n  el silencio más largo de cada tramo:\n");
  for (const [tramo, x] of silenciosPorTramo)
    console.log(`    ${tramo.padEnd(15)} ${x.largo.toFixed(0).padStart(4)} s (desde ${x.t.toFixed(0)} s)`);
  console.log("\n  lo que se ve por la ventanilla del pasaje:\n");
  let antes = "";
  for (const r of renglones) {
    if (!r.seVe) continue;
    const ahora = r.seVe.join(" · ") || "—";
    if (ahora === antes) continue;
    antes = ahora;
    console.log(`    ${String(r.t.toFixed(0)).padStart(5)} s  ${r.tramo.padEnd(15)} ${String(r.alto).padStart(5)} m · al campo ${(r.alCampo / 1000).toFixed(0)} km${r.trabajo ? " · trabajo" : ""}  ${ahora}`);
  }
  if (oido.navegador.length) {
    console.log("\n  lo que se le pasó a la voz del navegador (muda en Brave para Linux):\n");
    for (const n of oido.navegador) console.log(`    ${n.texto}`);
  }
  if (process.env.OGA_RUTA_JSON) {
    const { writeFile } = await import("node:fs/promises");
    await writeFile(
      process.env.OGA_RUTA_JSON,
      JSON.stringify(
        {
          renglones,
          frases: rutaDelVuelo,
          huecos: huecos.map(([a, b]) => [renglonEn(a).t, +(b - a).toFixed(1)]),
          habladas: vuelo.habladas,
          // Y lo oído tal cual, pieza a pieza, para mirarlo después.
          sonidos: oido.sonidos,
        },
        null,
        1,
      ),
    );
  }
}

if (process.env.OGA_TRAZA_ALA) {
  const { writeFile } = await import("node:fs/promises");
  await writeFile(
    process.env.OGA_TRAZA_ALA,
    JSON.stringify({
      avion: vuelo.avion ?? null,
      cantados: (vuelo.cantados ?? []).filter((c) => /stall/.test(c)),
      maquina: (vuelo.maquina ?? []).filter((m) => /stall/.test(m)),
      traza: await page.evaluate(() => globalThis.__trazaAla ?? []),
      circuito: await page.evaluate(() => globalThis.__trazaCircuito ?? []),
    }),
  );
}

if (process.env.OGA_TRAZA_COCHE) {
  const { writeFile } = await import("node:fs/promises");
  await writeFile(process.env.OGA_TRAZA_COCHE, (vuelo.trazaCoche ?? []).join("\n") + "\n");
}

/**
 * Si el vuelo se quedó sin presupuesto de tiempo.
 *
 * Una frustrada es un circuito más, y con dos el vuelo no cabía en los veinte
 * minutos que había antes. Lo que hacía el banco entonces era reportar ocho
 * fallos —todo lo que se mide después de aterrizar— cuando el defecto era uno:
 * no se llegó a aterrizar. Ver `comprobarSiVolo`.
 */
const seQuedoSinTiempo =
  vuelo.etapa !== "apagar" && vuelo.segundos >= (vuelo.tope ?? (RUTA_PEDIDA ? 3600 : 1800)) - 50;

/*
 * **Y lo mismo cuando el que se agota es el reloj de pared.**
 *
 * Vale lo de arriba entero: todo lo que se mide después de aterrizar falla a
 * la vez cuando no se llega a aterrizar, y eso es **un** defecto contado
 * veinte veces. La diferencia es qué hay que ir a mirar: con el presupuesto
 * de juego agotado, el vuelo hizo más de lo que cabía; con éste, el vuelo no
 * avanzó. Ver `TOPE_DE_PARED`.
 */
const seQuedoSinPared = !!vuelo.seQuedoSinPared;

/*
 * **Y con `OGA_RUTA`, ningún tramo callado.** Un hueco corto no es un fallo
 * —entre frase y frase se oye el avión—; lo que no puede haber es un tramo
 * entero sin nadie, que es lo que se jugó de El Hierro a La Gomera: «mucho
 * rato volando en silencio». Ver `SILENCIO_MAXIMO`.
 */
if (RUTA_PEDIDA) {
  const callados = [...silenciosPorTramo].filter(([, x]) => x.largo > SILENCIO_MAXIMO);
  comprobarSiVolo(
    `ningún tramo se queda más de ${SILENCIO_MAXIMO} s sin una voz`,
    callados.length === 0,
    [...silenciosPorTramo]
      .map(([tramo, x]) => `${tramo} ${x.largo.toFixed(0)} s`)
      .join(" · ") || "sin tramos",
    "«aburrido, no pasa casi nada; mucho rato volando en silencio»",
  );
}
/*
 * **Y al acabar en otro campo, la invitación al vuelo siguiente**: una ruta
 * que sale de allí y a la que este avión llega, a la vista en el panel del
 * final. Si de allí no sale ninguna para este avión, no se ofrece nada.
 */
if (DESTINO) {
  const sig = vuelo.siguiente ?? {};
  comprobarSiVolo(
    "el panel del final ofrece el vuelo siguiente, de verdad",
    sig.propuesto ? sig.enPantalla && sig.deAqui && sig.cabe : !sig.enPantalla,
    sig.propuesto
      ? `desde ${sig.aqui} hacia ${sig.propuesto}` +
          `${sig.enPantalla ? "" : " · no se ve"}${sig.deAqui ? "" : " · no sale de aquí"}${sig.cabe ? "" : " · no cabe"}`
      : `desde ${sig.aqui ?? "?"}: ninguno`,
    "«que el avión lo lleve de la mano a seguir y seguir»",
  );
}

/** Cuánto juego se movió por cada segundo de pared, de verdad. */
const relojDeVerdad =
  vuelo.paredSegundos > 0 ? vuelo.segundos / vuelo.paredSegundos : 0;

// ── Lo que se comprueba ───────────────────────────────────────────────────

/*
 * ── Lo que se oyó de verdad ─────────────────────────────────────────────
 *
 * Enrique: «todo el vuelo en silencio y cuando hablan lo hacen todos juntos»,
 * y el crosscheck de Jazlyn, que no sonaba en su casa y aquí se daba por
 * dicho. Estas tres miran el altavoz, no el historial. Ver `oido.mjs`.
 */
{
  const choques = seSolapan(frasesDelVuelo);
  comprobar(
    "y nunca suenan dos voces a la vez, salvo la máquina",
    frasesDelVuelo.length > 0 && choques.length === 0,
    choques.length
      ? `${choques.length} veces: ` +
          choques
            .slice(0, 4)
            .map((c) => `${enUnaLinea(c.a, ceroDelOido)} ✕ ${enUnaLinea(c.b, ceroDelOido)} (${c.encima.toFixed(1)} s)`)
            .join(" | ")
      : `${frasesDelVuelo.length} frases oídas, ninguna de personas encima de otra`,
    "«todo el vuelo en silencio y cuando hablan lo hacen todos juntos»",
  );
  /*
   * **Y todo lo que pidió la megafonía, sonó con su voz.** Lo pedido sale del
   * historial de sus dos bocas; lo oído, del altavoz. Una frase pedida que no
   * llegó al altavoz es justo el silencio de casa.
   */
  const todo = vuelo.todoLoDicho ?? {};
  const pedidas = [...(todo.comandante ?? []), ...(todo.tripulacion ?? [])].map((c) =>
    c.replace(/~\d+$/, ""),
  );
  const prefijo = (c) =>
    c === "comandante.bienvenidaConPlan"
      ? "comandante.bienvenida"
      : // Se dice por piezas, «bienvenidos a…» y lo de después: su clave no suena nunca.
        c === "tripulacion.llegada"
        ? "tripulacion.bienvenidos"
        : c.startsWith("tripulacion.")
          ? c.split(".").slice(0, 2).join(".")
          : c;
  const deLaMegafonia = frasesDelVuelo.filter(
    (f) => f.voz === "comandante" || f.voz.startsWith("tripulacion"),
  );
  const usadas = new Set();
  const sinSonar = [];
  for (const c of pedidas) {
    const i = deLaMegafonia.findIndex(
      (f, j) => !usadas.has(j) && f.piezas.some((p) => p.startsWith(prefijo(c))),
    );
    if (i < 0) sinSonar.push(c);
    else usadas.add(i);
  }
  /*
   * **Y solo en el avión que la lleva.** En el JAZ 20 no hay pasaje ni
   * megafonía, así que no se pide nada y esto salía en rojo con «0 de 0»:
   * medía que una avioneta no tiene comandante que hable al pasaje, que es
   * justo lo correcto. Ahí lo que se comprueba es lo contrario: que la
   * megafonía calle.
   */
  if (conMegafonia)
    comprobar(
      "y todo lo que pidió la megafonía, sonó con su voz",
      pedidas.length > 0 && sinSonar.length === 0,
      sinSonar.length
        ? `sin sonar: ${sinSonar.join(", ")} · pedidas ${pedidas.length}, oídas ${deLaMegafonia.length}`
        : `${pedidas.length} de ${pedidas.length}: ${pedidas.join(", ")}`,
      "«Tripulación, armar toboganes y verificación cruzada» no se oye",
    );
  else
    comprobar(
      "y en un avión sin pasaje la megafonía calla",
      pedidas.length === 0 && deLaMegafonia.length === 0,
      pedidas.length || deLaMegafonia.length
        ? `pedidas ${pedidas.length}: ${pedidas.join(", ") || "—"} · oídas ${deLaMegafonia.length}`
        : "ni pedida ni oída: no hay pasaje a quien hablar",
      "«0 de 0» en rojo con el JAZ 20, que no lleva megafonía",
    );
  /*
   * **Y los anuncios de Jazlyn del puesto a la despedida**, donde hay
   * tripulación que armar y pasaje que despedir.
   */
  const deJazlyn = deLaMegafonia.filter((f) => f.voz === "comandante");
  if (llevaTripulacion) {
    const debe = [
      "comandante.crosscheck",
      "comandante.bienvenida",
      "comandante.despegue",
      ...(DESTINO ? ["comandante.llegada"] : []),
    ];
    const faltan = debe.filter(
      (a) => !deJazlyn.some((f) => f.entera && f.piezas.some((p) => p.startsWith(a))),
    );
    comprobarSiVolo(
      "y suenan los anuncios de Jazlyn, enteros, del puesto a la despedida",
      faltan.length === 0,
      faltan.length
        ? `no sonaron: ${faltan.join(", ")} · de ella se oyó: ${deJazlyn.map((f) => f.piezas[0]).join(", ") || "nada"}`
        : deJazlyn.map((f) => enUnaLinea(f, ceroDelOido)).join(" · "),
      "jazlyn-es-el-centro",
    );
  }
  /*
   * **Y los tonos de la cabina, los de Boeing y Airbus**: el cartel del
   * cinturón con su nota grave, y lo que se le dice a la tripulación con su
   * llamada aguda y grave delante. Lo que se mide es que sonaron; cuál es cuál
   * lo dicen `tonos-de-cabina.test.ts` y `motivos.test.ts`.
   */
  if (conMegafonia) {
    const tonos = vuelo.tonos ?? [];
    const cuantos = (que) => tonos.filter((x) => x.que === que).length;
    comprobarSiVolo(
      "y el cartel del cinturón suena con su nota, y la tripulación con su llamada",
      cuantos("cinturon") > 0 && (!llevaTripulacion || cuantos("llamadaTripulacion") >= 2),
      `cinturón ${cuantos("cinturon")} · llamadas a la tripulación ${cuantos("llamadaTripulacion")}` +
        ` · pasajero ${cuantos("llamadaPasajero")} · cambios en el cuadro ${cuantos("cambio")}`,
      "el juego tocaba dos notas para los cinturones",
    );
  }
  /*
   * **Y después de aterrizar, la lista punto por punto**: cada punto con su
   * respiro detrás del anterior, y en el orden de su clase. «Los flaps los
   * estoy recogiendo ahora, que la instructora no me da ni tiempo a hacerlo
   * todo.» Ver `ListaDeDespuesDeAterrizar`.
   */
  if (DESTINO) {
    const lista = vuelo.listaTrasLaToma ?? [];
    const ORDEN = ["aerofrenos", "flaps", "luces", "transpondedor"];
    const enOrden = lista.every(
      (p, i) => i === 0 || ORDEN.indexOf(p.punto) > ORDEN.indexOf(lista[i - 1].punto),
    );
    const respiros = lista.slice(1).map((p, i) => +(p.t - lista[i].t).toFixed(1));
    /*
     * **Con tiempo para leerla.** La lista empieza seis segundos después de
     * salir de la pista y deja cuatro entre punto y punto, sin hablar encima
     * de nadie; quien llega al puesto y apaga antes no la oye entera, y eso
     * es lo suyo: el apagado manda. En Pilar se remonta la pista y se sale
     * directo a la plataforma, y en la granja el puesto está al lado: el
     * banco apagaba a los pocos segundos y la comprobación pedía dos puntos
     * que no cabían. Con menos de cuarenta segundos fuera de la pista, solo
     * se mira el orden y el respiro de lo que sí se leyó.
     */
    const fuera = vuelo.segundosFueraDeLaPista ?? Infinity;
    // Seis antes de empezar, veinte de paciencia si lo pedido no se hace y
    // cuatro de respiro: con menos de cuarenta, el segundo punto no cabe.
    const cabian = fuera >= 40;
    comprobarSiVolo(
      "y después de aterrizar, la lista punto por punto y con su respiro",
      (lista.length >= 2 || (!cabian && lista.length <= 1)) &&
        enOrden &&
        respiros.every((r) => r >= 3.5),
      lista.length
        ? lista.map((p) => `${p.punto}:${p.como}@${p.t}s`).join(" · ") +
            ` · respiros ${respiros.join(", ")} s · ${fuera.toFixed(0)} s fuera de la pista`
        : `no se leyó ningún punto · ${fuera.toFixed(0)} s fuera de la pista`,
      "«la instructora no me da ni tiempo a hacerlo todo»",
    );
  }
  /*
   * **Y la turbulencia que se anuncia, llega**: la prevista, antes de
   * llegar; la de aire claro, cuando ya se mueve. Solo si se pidió una.
   */
  if (ZONA_PEDIDA) {
    const anuncios = (turbulenciaDelVuelo?.sucesos ?? []).filter(
      (s) => s.suceso.que === "anunciar",
    );
    const primero = anuncios[0];
    const oidaLaTurbulencia = deJazlyn.some((f) =>
      f.piezas.some((p) => p.startsWith("comandante.turbulencia")),
    );
    const enSuOrden =
      !!primero &&
      (ZONA_PEDIDA.como === "sin-avisar"
        ? primero.volado >= ZONA_PEDIDA.desde - 1500
        : primero.volado < ZONA_PEDIDA.desde);
    comprobarSiVolo(
      `y la turbulencia ${ZONA_PEDIDA.como} se anuncia en su orden, y suena`,
      enSuOrden && oidaLaTurbulencia,
      primero
        ? `anunciada a ${(primero.volado / 1000).toFixed(1)} km (la zona, de ${ZONA_PEDIDA.desde / 1000} a ${ZONA_PEDIDA.hasta / 1000} km) · ` +
            `${oidaLaTurbulencia ? "sonó" : "no sonó"} · ${(turbulenciaDelVuelo?.sucesos ?? []).map((s) => `${s.suceso.que}@${(s.volado / 1000).toFixed(1)}km`).join(" ")} · volado ${((turbulenciaDelVuelo?.volado ?? 0) / 1000).toFixed(1)} km`
        : `no se anunció · volado ${((turbulenciaDelVuelo?.volado ?? 0) / 1000).toFixed(1)} km`,
      "«la turbulencia que anuncia Jazlyn no existe»",
    );
  }
}
/*
 * **Y se vuela el avión de verdad, no las cajas.**
 *
 * El modelo en glTF se carga si está y, si no, el juego sigue con la media
 * docena de cajas de respaldo sin decir nada. Eso está bien —que falte un
 * recurso externo no puede dejar a nadie sin volar— y tiene un reverso que
 * ya costó caro: **nadie se entera de que se apagó**. Pasó el día que la
 * aeronave cambió de identificador y el fichero se quedó con el nombre viejo;
 * el salto visual más grande del juego se fue en silencio y ningún banco lo
 * notó. Ahora lo nota este.
 *
 * **Y solo para los que tienen modelo.** La regla se escribió cuando la flota
 * eran dos aviones y los dos tenían su glTF. Ahora son cinco y tres se dibujan
 * con la fábrica paramétrica, que no es un respaldo: es cómo están hechos, y
 * #68 lo argumenta —diez aeronaves en glTF son cientos de kilobytes; por
 * código, decenas—. Acusarlos de volar el respaldo era medirlos con la regla
 * de otros.
 *
 * Lo que sí se sigue cazando es lo que costó caro: un avión que **tiene**
 * fichero y no lo carga.
 */
const CON_MODELO = new Set([
  "jaz-20",
  "jaz-25",
  "jaz-40",
  "jaz-60",
  "jaz-90",
  "jaz-120",
]);
if (CON_MODELO.has(AVION)) {
  comprobar(
    "se vuela el modelo de la aeronave y no el respaldo",
    vuelo.avion?.dibujo === "modelo",
    vuelo.avion
      ? `${vuelo.avion.nombre} · ${vuelo.avion.dibujo}`
      : "no se pudo mirar",
    "el modelo se apaga en silencio si el fichero no está donde se le espera",
  );
}

/*
 * **Y este escenario vuela sobre fotografía.**
 *
 * Catorce de dieciséis volaban sobre relieve pelado con las casas del sorteo
 * encima, que es lo peor de los dos mundos, y el síntoma que se contaba jugando
 * era otro: «no me gusta volar sobre Maincraft… casi todos los aeropuertos
 * están sin paisaje realista, encima tú le metes edificios inventados».
 *
 * No era de licencias ni de diseño: el guion que baja la ortofoto estaba
 * escrito y probado, y su tabla tenía dos entradas. Eran catorce descargas que
 * nadie había lanzado, y desde fuera «no tiene foto» y «la foto no cargó» se
 * ven igual — terreno liso—. Por eso se comprueba aquí, escenario por
 * escenario, en vez de fiarlo a que alguien mire.
 */
/*
 * **Y se sube después de rotar, no se acelera a ras de suelo.**
 *
 * Un avión ligero sube al seis por ciento largo y uno de línea al cinco; por
 * debajo del tres, lo que hay delante empieza a importar. Se midió persiguiendo
 * un choque contra un bulto a setecientos metros de la cabecera de Los Rodeos:
 * el avión llevaba 730 m recorridos y 5,7 m de altura, o sea **0,8 %**. Ver
 * #169.
 */
/*
 * **Lo que nombra la instructora, a la vista** (272, 273): quien habla elige
 * la frase que solo nombra lo que se ve —el rombo, la marca rosa, las luces
 * del PAPI—, y la puerta de la boca no para ninguna por no verse.
 */
comprobar(
  "la instructora no nombra lo que no se ve",
  (vuelo.noSeVeia ?? []).length === 0,
  `${(vuelo.noSeVeia ?? []).join(", ") || "nada parado"} · ${(vuelo.consejos ?? []).length} consejos y pasos` +
    ((vuelo.dichasEnSuLugar ?? []).length ? ` · con su gemela: ${vuelo.dichasEnSuLugar.join(", ")}` : ""),
  "nombrar el PAPI sin la pista en la pantalla es lo del 273",
);
for (const c of vuelo.consejos ?? []) console.log(`      ${c}`);
// El arco de agua no se comprueba: sale una vez por motivo, y depende de lo guardado de antes. Se cuenta.
for (const c of vuelo.arco ?? []) console.log(`  · ${c}`);

/*
 * **Y cada paso que la cadena da por hablado, se oye** (H200). La traza decía
 * «paso cota: … → vuelo.paso.cotaAlMar» y «paso velocidad:terminal:llegada:
 * … → vuelo.paso.frenarGas», no sonó ninguna de las dos, y nada lo decía: ni
 * lo oído, ni los descartes —con tope de doscientos—, ni lo nombrado. Se cruza
 * la línea del paso con lo que le pasó a su voz y con lo que se oyó: o suena,
 * o tiene un motivo de los que dicen que ya no tocaba. Ver
 * `scripts/pasos-hablados.mjs`.
 */
{
  const pasos = pasosSinOir({
    consejos: vuelo.consejos ?? [],
    oidas: vuelo.todoLoDicho?.instructor ?? [],
    pasosHablados: vuelo.pasosHablados ?? [],
  });
  const perdidos = pasos.filter((p) => p.estado === "perdido");
  const linea = (p) =>
    `${p.t !== undefined ? `${p.t} s ` : ""}${p.altura !== undefined ? `a ${p.altura} m ` : ""}${p.escalon} → ${p.clave}` +
    `${p.estado === "oido" ? "" : ` (${p.porque ?? p.estado})`}`;
  comprobar(
    "y cada paso que la cadena da por hablado se oye, o se sabe por qué no",
    perdidos.length === 0,
    perdidos.length
      ? `sin oírse: ${perdidos.map(linea).join(" · ")}`
      : `${pasos.filter((p) => p.estado === "oido").length} oídos` +
          (pasos.some((p) => p.estado === "motivo")
            ? ` · con su motivo: ${pasos.filter((p) => p.estado === "motivo").map(linea).join(" · ")}`
            : ""),
    "la cadena decía que la instructora hablaba y no se oía nada: la cota y el frenar de Fuerteventura",
  );
  if ((vuelo.pasosHablados ?? []).length) {
    console.log("      la voz de cada paso, con su hora de juego:");
    for (const p of vuelo.pasosHablados)
      console.log(
        `        ${String(p.t).padStart(7)} s  ${String(p.altura).padStart(5)} m  ${p.escalon} → ${p.clave}: ${p.que}` +
          `${p.porque ? ` (${p.porque})` : ""}` +
          `${p.detrasDe ? ` · hablaba ${p.detrasDe}` : ""}${p.esperaban ? ` · esperaban ${p.esperaban}` : ""}` +
          `${p.espera !== undefined ? ` · esperó ${p.espera} s de pared` : ""}`,
      );
  }
}

/*
 * **Y lo que la instructora explica y sigue siendo verdad no se cae por
 * reloj** (H201). La explicación del «autopilot disconnect» caducaba en la
 * final de cinco vuelos, detrás de la torre dando la pista, y los pedales a
 * los 6,2 s en seis vuelos del JAZ 20 en Tenerife Norte; y lo único que quedaba
 * era la hora a la que se cayeron, en una lista con tope. Se cuentan todas las
 * suyas que caducan, sin tope y con detrás de quién, y falla si se cae una de
 * las que valen mientras sean verdad. Ver `scripts/explicaciones-caducadas.mjs`.
 */
{
  const suyas = explicacionesCaducadas(vuelo.caducadas ?? []);
  const perdidas = suyas.filter((c) => c.monton === "vale");
  comprobar(
    "y lo que explica la instructora mientras es verdad no caduca esperando turno",
    perdidas.length === 0,
    perdidas.length
      ? `por reloj: ${perdidas.map(lineaDeCaducada).join(" | ")}`
      : `${suyas.length} suyas caducaron, todas de un instante` +
          (suyas.length ? `: ${suyas.map((c) => c.clave).join(", ")}` : ""),
    "«vuelo.pilotoSuelto: caducó esperando» detrás de la torre en la final, y «tutor.pedales» a los 6,2 s",
  );
  if ((vuelo.caducadas ?? []).length) {
    console.log("      lo que caducó esperando turno, de todas las voces:");
    for (const c of vuelo.caducadas) console.log(`        ${lineaDeCaducada(c)}`);
  }
  // Y lo que se echó de una cola llena, con lo que había dentro (H213).
  if ((vuelo.echadas ?? []).length) {
    console.log("      lo que se echó de una cola llena, con lo que había dentro (→ la echada, + la que llega):");
    for (const e of vuelo.echadas) {
      console.log(`        ${e.t} s ${e.clave}${e.veces > 1 ? ` ×${e.veces}` : ""} · hablaba ${e.hablaba}`);
      for (const c of e.cola) console.log(`            ${c}`);
    }
  }
}

/*
 * **Y la colación de quien vuela se oye** (H203). Caducaba detrás de la torre
 * que colacionaba, que dura más de los cuatro segundos de un aviso: de
 * Lanzarote a Fuerteventura, cero de cinco. Falla si una se pierde por reloj
 * —de `caducadas`, sin tope— o por no caber en la cola, y las lista todas;
 * las que se cayeron con su motivo se cuentan. Ver `scripts/colaciones-perdidas.mjs`.
 */
{
  const col = colacionesDelVuelo({
    caducadas: vuelo.caducadas ?? [],
    descartes: vuelo.descartes ?? [],
    habladas: vuelo.habladas ?? [],
  });
  const perdidas = [
    ...col.porReloj.map(lineaDeCaducada),
    ...col.sinSitio.map((d) => `${d.t} s ${d.clave}: ${d.porque}`),
  ];
  comprobar(
    "y la colación de quien vuela suena detrás de lo que colaciona, o se sabe por qué no",
    perdidas.length === 0,
    perdidas.length
      ? `sin oírse: ${perdidas.join(" | ")}`
      : `${col.oidas.length} oídas` +
          (col.oidas.length ? `: ${col.oidas.map((h) => sinRelleno(String(h).replace(/^[\d.]+s /, ""))).join(", ")}` : "") +
          (col.conMotivo.length
            ? ` · con su motivo: ${col.conMotivo.map((d) => `${sinRelleno(d.clave)} (${d.porque})`).join(", ")}`
            : ""),
    "«piloto.colacion…: caducó esperando» detrás de la torre que colacionaba: cero de cinco en Fuerteventura a ×4",
  );
}

/*
 * **Y lo que la torre te da se oye, y la instructora no explica lo que no
 * sonó** (H205). La bajada de la torre se echó de una cola llena en
 * Fuerteventura a ×4 y la instructora contó su QNH siete segundos después; la
 * comprobación de la fraseología lo enseñaba y lo daba por bueno. Falla si una
 * frase de la torre para ti se pierde por reloj —de `caducadas`, sin tope— o
 * por no caber en la cola, o si la instructora explica una autorización que se
 * cayó sin sonar; y las lista todas. Ver `scripts/torre-perdida.mjs`.
 */
{
  const torre = laTorreDelVuelo({
    caducadas: vuelo.caducadas ?? [],
    descartes: vuelo.descartes ?? [],
    habladas: vuelo.habladas ?? [],
  });
  const perdidas = [
    ...torre.porReloj.map(lineaDeCaducada),
    ...torre.sinSitio.map((d) => `${d.t} s ${d.clave}: ${d.porque}`),
  ];
  const sinSonar = torre.sinLoQueExplica.map((e) => `${e.t} s ${e.clave}, de ${sinRelleno(e.torre)}`);
  comprobar(
    "y lo que la torre te da se oye, y la instructora no explica lo que no sonó",
    perdidas.length === 0 && sinSonar.length === 0,
    [
      perdidas.length ? `sin oírse: ${perdidas.join(" | ")}` : "",
      sinSonar.length ? `explicado sin sonar: ${sinSonar.join(" | ")}` : "",
    ]
      .filter(Boolean)
      .join(" · ") ||
      `nada perdido` +
        (torre.conMotivo.length
          ? ` · con su motivo: ${torre.conMotivo.map((d) => `${d.t} s ${sinRelleno(d.clave)} (${d.porque})`).join(", ")}`
          : "") +
        (torre.yo ? "" : " · sin la matrícula: solo lo de en vuelo"),
    "«torre.canario.descendTo: no cabía en la cola» y su QNH contado igual, en Fuerteventura a ×4",
  );
}

comprobar(
  "y sube de verdad después de rotar",
  vuelo.pendiente !== null && vuelo.pendiente >= 3,
  vuelo.pendiente === null
    ? "no llegó a subir cien metros"
    : `${vuelo.pendiente} % desde que suelta el suelo hasta los cien metros`,
  "subir al uno por ciento es acelerar a ras de suelo, y ahí es donde están los bultos",
);

comprobar(
  "el escenario vuela sobre fotografía y no sobre terreno pelado",
  !!vuelo.ortofoto,
  vuelo.ortofoto
    ? `${vuelo.ortofoto.ancho}×${vuelo.ortofoto.alto} px de ortofoto`
    : "sin ortofoto: relieve pelado",
  "volar sobre cajas de colores no se parece a volar",
);

comprobar(
  "el avión parado tiene las ruedas en el suelo",
  // «Unos centímetros»: con un cuarto de metro cabía el tren metido en el
  // asfalto treinta y cinco, que era justo lo que había que ver.
  vuelo.flota !== null && Math.abs(vuelo.flota) < 0.05,
  vuelo.flota === null
    ? "no se pudo medir"
    : `${vuelo.flota > 0 ? "flota" : "hundido"} ${Math.abs(vuelo.flota).toFixed(2)} m sobre ${vuelo.flotaSobre}`,
  "el modelo se bajaba lo que mide él y no lo que el juego lo había subido",
);

/*
 * **Y si se acabó el reloj, se dice una vez y no ocho.**
 *
 * Todo lo que este banco mide después de aterrizar —dónde se tocó, si pidió
 * frenar, las gafas, la vuelta al puesto— falla a la vez cuando el vuelo no
 * llega a aterrizar. Y no son ocho defectos: es uno, contado ocho veces, y
 * manda a buscar fantasmas donde no los hay.
 *
 * Así que si el vuelo se quedó sin presupuesto, eso es **el** fallo, y lo que
 * depende de haber aterrizado no se juzga: no se midió.
 */
if (seQuedoSinTiempo) {
  console.log(
    `\n  ⏱  el vuelo no cupo en el presupuesto: se quedó en «${vuelo.etapa}»` +
      ` a los ${vuelo.segundos.toFixed(0)} s.\n` +
      `     Lo que se mide después de aterrizar no se juzga en esta pasada.\n`,
  );
}

/*
 * **Y si el que se agotó fue el de pared, eso es el fallo y se dice con los
 * dos relojes al lado.**
 *
 * Un solo número no distingue «va lento» de «está parado». Los dos juntos sí:
 * si el juego pidió ×4 y de verdad se movió a ×0,2, no hay nada que afinar en
 * el vuelo — hay algo que no corre.
 */
/*
 * Y por qué se cortó, que son tres cosas distintas: el reloj del juego parado,
 * un vuelo atascado en tierra o el tope de último recurso. Ver `ATASCADO`.
 */
const atascado = vuelo.porQueSeCorto === "atascado" ? vuelo.atascadoEn : null;
const relojParado = seQuedoSinPared && !atascado;
if (atascado) {
  console.log(
    `\n  ⏱  el vuelo se atascó: ${atascado.segundos} s en tierra sin moverse ni cambiar de fase` +
      `${atascado.aUnoPorUno !== undefined ? ` (${atascado.aUnoPorUno} s a tiempo real, con la voz a su ritmo)` : ""},` +
      ` en la fase «${atascado.fase}» (etapa «${atascado.etapa}»), a los ${atascado.t} s.\n` +
      `     Lo que depende de haber volado no se juzga en esta pasada.\n`,
  );
} else if (seQuedoSinPared) {
  console.log(
    `\n  ⏱  el vuelo no avanzó${vuelo.porQueSeCorto === "reloj" ? " —el reloj del juego se paró—" : ""}:` +
      ` ${vuelo.segundos.toFixed(0)} s de juego en` +
      ` ${vuelo.paredSegundos.toFixed(0)} s de pared, o sea ×${relojDeVerdad.toFixed(2)}` +
      ` donde el juego dijo ×${vuelo.veces}.\n` +
      `     Se quedó en «${vuelo.etapa}», fase «${vuelo.fases.split(" ").pop()}».` +
      (vuelo.panelQueParo ? ` Lo tenía parado un panel abierto: ${vuelo.panelQueParo}.` : "") +
      ` Lo que depende de haber volado no se juzga en esta pasada.\n`,
  );
}
if (vuelo.parteQueSalio)
  console.log(
    `\n  ☁  la tarjeta del tiempo salió sola a los ${vuelo.parteQueSalio.t} s: hoy no conviene salir` +
      ` (${vuelo.parteQueSalio.motivos.join(", ") || "sin motivo dicho"}). El banco sale igual para medir` +
      ` el vuelo; con OGA_METAR se vuela con otro tiempo.\n`,
  );

comprobar(
  "el vuelo avanza al ritmo que dice que avanza",
  !relojParado,
  relojParado
    ? `×${relojDeVerdad.toFixed(2)} de verdad frente a ×${vuelo.veces} pedidos` +
      ` · ${vuelo.segundos.toFixed(0)} s de juego en ${vuelo.paredSegundos.toFixed(0)} s de pared` +
      ` · ${vuelo.vueltas} vueltas · se quedó en «${vuelo.etapa}»`
    : `×${relojDeVerdad.toFixed(2)} de verdad frente a ×${vuelo.veces} pedidos`,
  "el bucle salía por el reloj del juego y se colgaba para siempre si ese reloj se paraba",
);

comprobar(
  "un vuelo entero se puede completar sin ayuda de nadie",
  vuelo.etapa === "apagar",
  `acabó en «${vuelo.etapa}» a los ${vuelo.segundos.toFixed(0)} s${
    atascado
      ? ` · atascado ${atascado.segundos} s en «${atascado.fase}» sin moverse` +
        (atascado.aUnoPorUno !== undefined ? ` (${atascado.aUnoPorUno} s a tiempo real)` : "")
      : ""
  }${
    vuelo.percance ? ` · percance: ${vuelo.percance}` : ""
  }${
    /*
     * **Y dónde.** Un percance sin sitio no se investiga: «percance: edificio»
     * y nada más deja mirar el aeropuerto entero a ver contra cuál fue.
     */
    vuelo.donde
      ? ` · en ${vuelo.donde.x},${vuelo.donde.z} a ${vuelo.donde.alto} m sobre la pista` +
        ` y ${vuelo.donde.sobreElTerreno} sobre el terreno, a ${vuelo.donde.velocidad} m/s, en «${vuelo.donde.fase}»` +
        (vuelo.donde.edificio
          ? ` · edificio ${vuelo.donde.edificio.k} a ${vuelo.donde.edificio.d} m, de ${vuelo.donde.edificio.alto} m de alto`
          : "") +
        (vuelo.donde.bulto
          ? ` · bulto a ${vuelo.donde.bulto.d} m en ${Math.round(vuelo.donde.bulto.x)},${Math.round(vuelo.donde.bulto.z)}` +
            ` de ${(vuelo.donde.bulto.semiX * 2).toFixed(0)}×${(vuelo.donde.bulto.semiZ * 2).toFixed(0)} m` +
            ` y ${vuelo.donde.bulto.base.toFixed(0)}…${vuelo.donde.bulto.cima.toFixed(0)} de alto`
          : "")
      : ""
  } · fases: ${vuelo.fases}`,
  "el banco medía trozos sueltos y nunca había volado un vuelo de principio a fin",
);

/*
 * **Y la torre autoriza, que para eso hay una torre.**
 *
 * Tenía siete frases grabadas y decía dos. Las otras cinco —«cleared for
 * take-off», «cleared to land», «go around», «hold short», «line up and
 * wait»— estaban grabadas, horneadas, publicadas y bajadas a cada tablet
 * **sin que nada en `src/` las nombrara**: solo vivían en el guion que las
 * generó. Se oyó jugando: «las voces de torre y radio parece que se oyen, pero
 * hay unas pocas frases».
 *
 * Que la clave resuelva ya lo comprueba `verificar-voces`. Lo que se comprueba
 * aquí es lo otro, que es donde estaba el agujero: **que suenan en un vuelo**.
 */
const DE_UN_VUELO = [
  "torre.holdShort",
  "torre.clearedTakeoff",
  "torre.clearedLand",
];
/*
 * **Y donde contesta un AFIS, lo que dice un AFIS.** No da permisos: informa
 * de la pista y del tráfico, y quien vuela decide. Así que en su campo no se
 * pide la orden sino lo que se oye en su lugar —«runway in use zero two, no
 * reported traffic» en el punto de espera, «runway zero two free» para salir
 * o para bajar—, y en el de salida o en el de llegada según de cuál sea cada
 * cosa. Ver `EN_UN_AFIS` en `audio/torre.ts`.
 */
const LO_DICE_UN_AFIS = {
  "torre.holdShort": /^torre\.afis(?:NoTraffic|InUseLanding|InUseDeparting)$/,
  "torre.clearedTakeoff": /^torre\.afisFreeTakeoff$/,
  "torre.clearedLand": /^torre\.afisFree$/,
};
const conAfis = {
  "torre.holdShort": !!vuelo.saleConAfis,
  "torre.clearedTakeoff": !!vuelo.saleConAfis,
  "torre.clearedLand": vuelo.destino ? !!vuelo.aterrizaConAfis : !!vuelo.saleConAfis,
};
/** La clave sin el lado de la pista ni el habla del campo. */
const sinLadoNiHabla = (d) => d.replace(/\.[LCR]$/, "").replace(".canario.", ".");
/*
 * **Y el «hold short» con su porqué también es un «hold short».** La torre lo
 * dice a secas o con lo que se espera —«landing traffic», «departing
 * traffic», tu número en la fila, la estela—, ver `audio/torre.ts`; y aquí se
 * pedía solo a secas, aunque en el AFIS se aceptaban sus equivalentes con
 * porqué. De Los Rodeos con el JAZ 90 la torre dijo «hold short of the
 * runway, landing traffic» y nada más, y esto lo contaba como una torre que
 * no manda parar.
 */
const LO_DICE_UNA_TORRE = {
  "torre.holdShort":
    /^torre\.holdShort(?:Landing|Departing|NumberTwo|NumberThree|Wake)?$/,
};
const loDijo = (c, d) =>
  conAfis[c]
    ? LO_DICE_UN_AFIS[c].test(sinLadoNiHabla(d))
    : LO_DICE_UNA_TORRE[c]
      ? LO_DICE_UNA_TORRE[c].test(sinLadoNiHabla(d))
      : sinLadoNiHabla(d) === c;

/*
 * **Y la fraseología tiene edad.**
 *
 * La pareja castellano + inglés es la lección, y a los cuatro años el inglés no
 * enseña nada: lo que hace es decir dos veces lo mismo cada vez que la torre
 * abre la boca. Se oyó así: «¿por qué se oye la locución en español y justo
 * después lo mismo pero en inglés siempre?». De Taguató para arriba se dicen
 * los dos; en Guyrami y en Tukã, solo lo que hay que hacer. Así que en esos dos
 * peldaños lo que se comprueba es que la torre **hable**, no que recite en
 * inglés. Ver `luzDeTorre` en `game.ts`.
 */
const conFraseologia = TRAMO === "taguato" || TRAMO === "taguato-ruvicha";
/*
 * **Y la autorización de despegue, la tuya.** Con que la oyera cualquiera
 * bastaba, y la propia se caía en cada vuelo en Gran Canaria —«caducó
 * esperando» detrás del «hold short» de la luz roja, que seguía en la cola con
 * la luz ya verde—: la comprobación pasaba solo si la torre autorizaba a algún
 * avión del ambiente. Sin voz no hay cola que mirar, y entonces vale lo de
 * antes. Ver `luzDeTorre` en `game.ts`.
 */
const laPropia =
  !(vuelo.habladas ?? []).length ||
  (!!vuelo.misLetras &&
    (vuelo.habladas ?? []).some(
      (h) =>
        (vuelo.saleConAfis
          ? /torre\.(?:[a-z]+\.)?afisFreeTakeoff/
          : /torre\.(?:[a-z]+\.)?clearedTakeoff/
        ).test(h) && h.includes(`@${vuelo.misLetras}`),
    ));
/*
 * **Y un «hold short» retirado con razón no es una torre muda.**
 *
 * Si la luz se pone verde mientras tu «hold short» espera turno en la cola,
 * la torre lo retira: ya no es verdad, y decirlo sería mandarte parar cuando
 * te acaban de autorizar. Es lo que tiene que hacer —ver `retirar` en
 * `audio/boca.ts`—, y esto lo contaba como que la torre no lo había dicho
 * nunca. Vale solo **el tuyo** y solo con ese porqué —«ya no es verdad», no
 * «caducó esperando», que eso sí es callarse—; y lo demás se sigue pidiendo
 * igual, empezando por tu autorización de despegue, que es lo que hace
 * verdad que la luz se pusiera verde.
 */
const holdShortRetirado = (vuelo.descartes ?? []).some((d) => {
  const m =
    /\btorre\.(?:[a-z]+\.)?(?:holdShort(?:Landing|Departing)?|afis(?:NoTraffic|InUseLanding|InUseDeparting))(?:\.[LCR])?@([^:]+): ya no es verdad$/.exec(
      d,
    );
  return !!m && (m[1] === "yo" || (!!vuelo.misLetras && m[1] === vuelo.misLetras));
});
/*
 * **Y saliendo de una pista particular, la torre calla.** No hay torre: ni
 * lámpara que se ponga roja o verde ni voz que diga «mantenga fuera de
 * pista». Allí se para y se mira. Ver `guionSinTorre`.
 */
if (vuelo.saleConTorre === false)
  comprobar(
    "y en la pista de casa no enciende la luz ninguna torre",
    !(vuelo.torreDijo ?? []).some((d) => /(verde|roja)(?:\.[LCR])?$/.test(d)),
    `la torre dijo: ${vuelo.torreDijo?.join(" · ") || "nada"}`,
    "en la pista de hierba de la granja hablaba una torre que no existe",
  );
else comprobar(
  conFraseologia
    ? "la torre dice la fraseología del vuelo"
    : "la torre manda, y en este peldaño sin el inglés",
  conFraseologia
    ? /*
       * Sin el lado —donde hay pistas paralelas la misma orden lleva su `.L` o
       * su `.R`— y **sin el habla**: en Canarias la misma orden la dice la voz
       * de allí y su clave lleva `canario` en medio, que es lo que arregló que
       * una torre sonara a dos personas. Ver `comoSeDiceAqui`.
       */
      DE_UN_VUELO.every(
        (c) =>
          (vuelo.torreDijo ?? []).some((d) => loDijo(c, d)) ||
          (c === "torre.holdShort" && holdShortRetirado),
      ) && laPropia
    : /*
       * Y abajo, la lámpara dicha en castellano; donde contesta un AFIS, lo
       * que informa en su lugar: la pista libre o el tráfico que hay.
       */
      (vuelo.torreDijo ?? []).some((d) =>
        (vuelo.saleConAfis
          ? /(afisLibre|afisSinTrafico|afisTraficoAterriza|afisTraficoDespega)$/
          : /(verde|roja)(?:\.[LCR])?$/
        ).test(d),
      ),
  (conFraseologia && !laPropia
    ? "tu «cleared for take-off» no llegó a oírse · "
    : "") +
    (conFraseologia && holdShortRetirado
      ? "tu «hold short» se retiró porque la luz ya estaba verde · "
      : "") +
    `la torre dijo: ${vuelo.torreDijo?.join(" · ") || "nada"}` +
    /*
     * **Y lo que se cayó de la torre, todo, no los últimos seis.**
     *
     * Con la cola del final de vuelo, los seis últimos descartes son siempre
     * comentarios de rodaje y lo que se busca —qué pasó con la autorización—
     * ya se salió por arriba. Se filtra a lo de torre y se enseña entero.
     */
    (vuelo.descartes?.some((d) => / torre\./.test(` ${d}`))
      ? ` · de la torre se cayeron: ${vuelo.descartes
          .filter((d) => / torre\./.test(` ${d}`))
          .join(" | ")}`
      : "") +
    (vuelo.descartes?.length
      ? ` · se cayeron: ${vuelo.descartes.slice(-6).join(" | ")}`
      : ""),
  "cinco frases grabadas y horneadas que no las pedía nadie",
);

/*
 * **Y la pista que es tuya no la tiene nadie más.** Ni alineado en el eje
 * durante tu toma, ni autorizado a aterrizar a la vez que vos, ni oído
 * recibiéndola después de tu autorización. Antes de dártela, la torre se la
 * quita a quien la tenga. Ver `despejarLaPista` en `flight/radio.ts`.
 *
 * Lo oído se mira en la misma pista del mismo campo (H190): un permiso que se
 * le dio a otro en el campo de salida no es de la pista de llegada. Ver
 * `scripts/la-pista-de-cada-permiso.mjs`.
 */
comprobar(
  "la pista que es tuya no la tiene nadie más",
  (vuelo.pistaDeOtros ?? 0) === 0 &&
    !(vuelo.dadaAOtroTrasLaTuya ?? []).length &&
    !(vuelo.sinAnularAlDartela ?? []).length,
  [
    vuelo.pistaDeOtros
      ? `otro la tuvo ${vuelo.pistaDeOtros} muestras, la primera a los ${vuelo.pistaDeOtrosDonde}`
      : "nadie la tuvo mientras era tuya",
    (vuelo.dadaAOtroTrasLaTuya ?? []).length
      ? `y se oyó dársela a otro: ${vuelo.dadaAOtroTrasLaTuya.slice(0, 3).join(" · ")}`
      : "ni se oyó dársela a otro después de la tuya",
    (vuelo.sinAnularAlDartela ?? []).length
      ? `y sonó la tuya sin anular la de otro: ${vuelo.sinAnularAlDartela.slice(0, 2).join(" · ")}`
      : "ni sonó la tuya con la de otro sin anular en su pista",
  ].join(" · "),
  "«cleared to land» a vos y seis segundos después «line up and wait» a otro, en Pettirossi; y «cleared to land» a otro, oído y nunca anulado, y después el tuyo",
);

/*
 * **Y nadie que venga a aterrizar baja a ella.** El avión dibujado se posaba
 * con permiso o sin él; el que esperaba su «cleared to land» en el viento en
 * cola bajaba detrás de ti hasta veintitrés metros. Sin permiso, ahora se va
 * al aire en la altura de decisión. Ver `sinPermiso` en `world/trafico.ts`.
 */
comprobar(
  "y nadie baja a tu pista mientras es tuya",
  (vuelo.bajandoATuPista ?? 0) === 0,
  vuelo.bajandoATuPista
    ? `${vuelo.bajandoATuPista} muestras, la primera a los ${vuelo.bajandoATuPistaDonde}`
    : "nadie que viniera a aterrizar pasó bajo sobre ella",
  "uno sin permiso, detrás de ti en final, a quinientos ochenta metros del umbral y veintitrés de altura",
);

/*
 * **Y en la final la ventanilla ALT no sube**: sin el automático bajando por
 * la senda se queda en la del punto de final. Ver `ventanillaQueSube`.
 */
if (vuelo.ventanillaEnFinal)
  comprobar(
    "y en la final la ventanilla no sube por encima del punto de final",
    !vuelo.ventanillaQueSube,
    vuelo.ventanillaQueSube ??
      `${vuelo.ventanillaEnFinal.pies} ft, con el punto de final a ${vuelo.ventanillaEnFinal.delFinal}`,
    "«ningún sentido que, descendiendo, cuando me dice 2100 ahora me sube a 3000 si estoy llegando a la pista»",
  );
else if (vuelo.ventanillaConOtroPlan)
  resultados.push({
    nombre: "y en la final la ventanilla no sube por encima del punto de final",
    ok: true,
    sinMedir: true,
    detalle: `no se midió: ${vuelo.ventanillaConOtroPlan}`,
  });

/*
 * **Y la ilustración de la historia sale mientras se cuenta, y se va.** Solo si en
 * este vuelo se contó alguna: en un vuelo de campo a campo que no cruza, a
 * menudo no se señala nada. Ver `ui/ventana-de-historia.ts`.
 */
if (vuelo.fotosDeLaHistoria?.length)
  comprobar(
    "y la foto de cada historia sale mientras se cuenta y se va al acabar",
    vuelo.fotosDeLaHistoria.every((f) => f.hasta !== null),
    vuelo.fotosDeLaHistoria
      .map(
        (f) =>
          `${f.sitio} en la ${f.donde} a los ${f.desde.toFixed(0)} s` +
          (f.hasta !== null ? `, ${(f.hasta - f.desde).toFixed(0)} s puesta` : ", no se fue"),
      )
      .join(" · "),
    "«una ventana… mientras Jazlyn cuenta»: ni antes ni después",
  );
else
  resultados.push({
    nombre: "y la foto de cada historia sale mientras se cuenta y se va al acabar",
    ok: true,
    sinMedir: true,
    detalle: "no se midió: en este vuelo no se contó ninguna historia",
  });

/*
 * **Y con alguien en tu pista que no la va a dejar a tiempo, la torre te manda
 * al aire** antes del umbral. Sin la pista libre no hay permiso, y el que se dio se anula con su
 * orden. Gran Canaria, de noche, con el JAZ 120: «tengo un avión en la pista
 * y nadie me dice que frustre, ya lo hago yo». Ver `paso` en
 * `flight/turno-de-pista.ts`.
 */
comprobar(
  "y con alguien en tu pista, te mandan al aire antes del umbral",
  (vuelo.enTuPistaSinOrden ?? 0) === 0 &&
    (process.env.OGA_PISTA_OCUPADA !== "1" ||
      (!!vuelo.pistaOcupadaPuesta && (vuelo.frustradasPorLaPista ?? 0) > 0)),
  [
    vuelo.enTuPistaSinOrden
      ? `${vuelo.enTuPistaSinOrden} muestras sin orden, la primera a los ${vuelo.enTuPistaSinOrdenDonde}`
      : "nadie en tu pista a cuatro segundos del umbral sin orden de irse",
    vuelo.alCostadoDeTuPista ? `al costado: ${vuelo.alCostadoDeTuPista}` : null,
    process.env.OGA_PISTA_OCUPADA === "1"
      ? vuelo.pistaOcupadaPuesta
        ? `despegue puesto ${vuelo.pistaOcupadaPuesta}, ${vuelo.frustradasPorLaPista ?? 0} frustrada(s) por la pista`
        : "OGA_PISTA_OCUPADA: no se llegó a poner"
      : null,
  ]
    .filter(Boolean)
    .join(" · "),
  "«tengo un avión en la pista y nadie me dice que frustre, ya lo hago yo»",
);

/*
 * **Y al dejar la pista, nadie parado en tu calle** (266). Con destino y
 * `OGA_FILA_DE_SALIDA=1`, uno de allí sale a rodar al cruzar a su final; en
 * un campo de una sola salida su doble raya está en tu calle, y la torre no
 * le deja rodar hasta que has pasado. Y la retención, con su red: nadie más
 * de siete minutos. Ver `retenidos` en `flight/turno-de-pista.ts`.
 */
if (vuelo.filaAlLlegar)
  comprobarSiVolo(
    "y al dejar la pista nadie parado en tu calle, ni retenido más de su red",
    !vuelo.paradoEnTuCalle && (vuelo.retencionMasLarga ?? 0) <= 420.5,
    [
      vuelo.paradoEnTuCalle ?? "nadie parado a menos de 25 m de ti al dejar la pista",
      `${vuelo.filaAlLlegar} ${vuelo.rodoElDeLlegar ? "rodó" : "no llegó a rodar en el vuelo"}`,
      `retención más larga ${Math.round(vuelo.retencionMasLarga ?? 0)} s`,
      /*
       * Y lo que se te pidió por el que tapa tu salida: vueltas e idas al
       * aire con torre, avisos y propuestas con un AFIS. Ver
       * `src/flight/salida-tapada.ts`.
       */
      vuelo.porTuSalida
        ? `por tu salida: ${vuelo.porTuSalida.vueltas} vuelta(s), ${vuelo.porTuSalida.alAire} al aire, ${vuelo.porTuSalida.retenidos ?? 0} retenido(s) en su doble raya, ${vuelo.porTuSalida.avisos} aviso(s), ${vuelo.porTuSalida.propuestas} propuesta(s); ${vuelo.frustradasPorTuSalida ?? 0} frustrada(s) obedecida(s)`
        : null,
    ]
      .filter(Boolean)
      .join(" · "),
    "«el que sale llega a su doble raya, en tu calle, mientras aterrizas»",
  );

/*
 * **Y uno por vez en la pista, y las llegadas en fila.** Se veían en la carta
 * dos o tres aviones entrando a la vez en la pista; en un aeropuerto de
 * verdad las llegadas se dejan un par de minutos —tres millas como poco— y el
 * siguiente no cruza el umbral hasta que el anterior la ha dejado. Ver
 * `SEPARACION_ENTRE_LLEGADAS` en `world/trafico.ts`.
 */
comprobar(
  "y en la pista uno por vez, y en final cada uno con su hueco",
  (vuelo.dosEnLaPista ?? 0) === 0 && (vuelo.sinHueco ?? 0) === 0,
  [
    vuelo.dosEnLaPista
      ? `dos encima de la pista ${vuelo.dosEnLaPista} muestras, la primera a los ${vuelo.dosEnLaPistaDonde}`
      : "nunca dos encima de la pista",
    vuelo.sinHueco
      ? `sin su hueco en final ${vuelo.sinHueco} muestras, la primera a los ${vuelo.sinHuecoDonde}`
      : "y en final cada uno con su hueco",
  ].join(" · "),
  "«se ve raro en el radar: dos o tres señales de aviones entrando en pista»",
);

/*
 * **Y tu «cleared to land» suena, y en final.** Nada exigía que sonara: lo de
 * la pista de allí pasaba con cero autorizaciones. Y sonaba donde no es: al
 * dejar libre la pista el de delante, la torre te autorizaba a aterrizar en
 * pleno ascenso de la frustrada. Aterrizando en un campo con torre tiene que
 * haber sonado al menos una, y todas en final. Sin voz no hay cola que
 * mirar, y eso es un fallo del banco, no un aprobado.
 *
 * **Y la de cada peldaño.** El permiso va por la verde en vuelo, como el de
 * despegar: «autorizado para aterrizar» —`torre.aterrizar`— en los cuatro, y
 * detrás el «cleared to land» en fraseología de Taguató para arriba. Así que abajo se
 * exige el castellano y que no se cuele el inglés, y arriba los dos. Lo que no
 * se acepta nunca es una torre muda: iba solo por radio y en inglés, y en
 * Guyrami no sonaba nada. Ver `autorizarElAterrizaje` en `game.ts`.
 */
{
  const tuyas = vuelo.tusAutorizaciones ?? [];
  // En final: la del plan, o la de la torre, que empieza antes y se sale
  // yéndose al aire. Ver `src/flight/final-de-la-torre.ts`.
  const fueraDeFinal = tuyas.filter((a) => a.fase !== "final" && !a.enLaFinalDeLaTorre);
  /*
   * Y en un AFIS, lo que allí se oye en su lugar: «pista libre» en castellano
   * y «runway free» en fraseología. Ver `LO_DICE_UN_AFIS`.
   */
  const afis = conAfis["torre.clearedLand"];
  const enCasa = tuyas.filter((a) => a.dice === (afis ? "afisLibreEnFinal" : "aterrizar"));
  const enRadio = tuyas.filter((a) => a.dice === (afis ? "afisFree" : "clearedLand"));
  const [permiso, deRadio] = afis
    ? ["«pista libre»", "«runway free»"]
    : ["«podés aterrizar»", "«cleared to land»"];
  const conTorre = vuelo.aterrizaConTorre !== false;
  /*
   * **Y con la pista libre a última hora, la fraseología se calla con razón.**
   * Si la pista fue de otro hasta hace nada —los mismos quince segundos del
   * listón de abajo—, el castellano suena casi en la decisión y dura sus siete
   * segundos largos; el «cleared to land» que va detrás llega a la cola por
   * debajo de los mínimos y se retira sin sonar, que es la regla de la cuenta:
   * lo que ya no puede sonar a su altura, no se dice. Ver `paso` en
   * `flight/turno-de-pista.ts`. Medido en Los Rodeos con el JAZ 40 (H29l): la
   * pista libre a 65 m, «podés aterrizar» de 513 a 520 s y su fraseología
   * retirada al acabar. Callada no es perdida: solo vale si la boca la retiró
   * —«ya no es verdad», que es quien sabe que ya no vale— y no si se cayó.
   */
  const RECIEN_LIBRE_PARA_LA_FRASEOLOGIA = 15;
  const tarde = enCasa.find(
    (a) => a.conOtroHace !== null && a.conOtroHace !== undefined && a.conOtroHace <= RECIEN_LIBRE_PARA_LA_FRASEOLOGIA,
  );
  // La de esa final: retirada después de sonar el castellano tarde, no la de una final de antes.
  const retirada = (vuelo.descartes ?? []).find(
    (d) =>
      (afis
        ? /^[\d.]+s torre\.(?:[a-z]+\.)?afisFree\b.*: ya no es verdad$/
        : /^[\d.]+s torre\.(?:[a-z]+\.)?clearedLand\b.*: ya no es verdad$/
      ).test(d) &&
      !!tarde &&
      parseFloat(d) >= tarde.t - 1,
  );
  const calladaConRazon = conFraseologia && !enRadio.length && !!tarde && !!retirada;
  const falta = !enCasa.length
    ? `no sonó ${permiso}`
    : conFraseologia && !enRadio.length && !calladaConRazon
      ? `sonó ${permiso} y no el ${deRadio} de detrás`
      : !conFraseologia && enRadio.length
        ? `sonó el ${deRadio} en inglés en un peldaño sin fraseología`
        : null;
  if (conTorre)
    comprobar(
      afis ? "y tu «pista libre» suena, y en final" : "y tu «cleared to land» suena, y en final",
      tuyas.length > 0 && fueraDeFinal.length === 0 && !falta,
      !tuyas.length
        ? (vuelo.toco ?? 0) > 0
          ? "se aterrizó y no sonó ninguna"
          : "no sonó ninguna, ni se llegó a tocar tierra"
        : fueraDeFinal.length
          ? `sonó fuera de final: ${fueraDeFinal.map((a) => `${a.t} s en «${a.fase}» ${a.dice}`).join(" · ")}`
          : falta
            ? `${falta}: ${tuyas.map((a) => `${a.t} s ${a.dice}`).join(" · ")}`
            : `${tuyas.length} · ${tuyas.map((a) => `${a.t} s ${a.dice}`).join(" · ")}` +
              (calladaConRazon
                ? ` · con la pista libre hace ${tarde.conOtroHace} s, a ${tarde.alto} m, su ${deRadio} se retiró a los mínimos: ${retirada.replace(/@.*(?=: ya no es verdad$)/, "")}`
                : ""),
      "«podés aterrizar» y «cleared to land» subiendo en la frustrada, en cuanto el de delante dejó la pista; y en Guyrami, la torre muda: el permiso iba solo por radio y en inglés",
    );
}

/*
 * **Y el permiso de aterrizar se oye antes de los quinientos pies sobre la
 * pista**, o antes de la decisión si está más alta.
 *
 * Lo de verdad es que la torre autoriza en final, a varias millas, y como
 * tarde a los quinientos pies o a los mínimos; sin permiso ahí, uno se va al
 * aire. Aquí había una comprobación más floja —por encima de cuarenta
 * metros— que nació en Los Rodeos: de número dos detrás de otro, el de
 * delante soltó la pista por debajo de los sesenta metros, su «pista libre»
 * esperó turno y tu permiso sonó a once metros del suelo. Y Enrique lo oyó en
 * La Palma con el avión en la cabecera y la máquina contando «one hundred».
 *
 * Se mide cada frase del permiso al **empezar a sonar**, que es cuando se
 * entera quien vuela: la lámpara en castellano y, de Taguató para arriba, su
 * fraseología con el viento. Y se mide bien porque mientras suenan el banco
 * vuela a tiempo real: a ×3 la altura salía comprimida —ver `relojPara`— y
 * así salían los «cleared to land a 19 m» de este banco.
 */
{
  const tuyas = vuelo.tusAutorizaciones ?? [];
  // La altura de decisión del juego, sesenta metros: ver `src/flight/minimos.ts`.
  const ALTURA_DE_DECISION = 60;
  const LISTON = Math.max(500 * 0.3048, ALTURA_DE_DECISION);
  /*
   * Con la pista de otro hasta hace nada, la torre espera a que quede libre
   * para autorizar, como una de verdad, y eso cae a veces por debajo de los
   * quinientos pies (medido el 25-10-2026: a 364 y 374 ft, con el de delante
   * todavía en la pista). El límite es entonces la decisión: sin permiso ahí,
   * se va al aire. Ver `turno-de-pista.ts`.
   */
  const RECIEN_LIBRE = 15;
  const listonDe = (a) => (a.conOtroHace !== null && a.conOtroHace !== undefined && a.conOtroHace <= RECIEN_LIBRE ? ALTURA_DE_DECISION : LISTON);
  const bajas = tuyas.filter((a) => typeof a.alto === "number" && a.alto < listonDe(a));
  const enPies = (m) => Math.round(m / 0.3048);
  if (tuyas.length)
    comprobar(
      "el permiso de aterrizar se oye antes de los 500 ft sobre la pista, o antes de la decisión si la pista acababa de quedar libre",
      bajas.length === 0,
      (bajas.length ? bajas : tuyas)
        .map(
          (a) =>
            `${a.t} s ${a.dice} a ${a.alto ?? "?"} m (${typeof a.alto === "number" ? enPies(a.alto) : "?"} ft)` +
            `${a.conOtroHace !== null && a.conOtroHace !== undefined ? `, pista de otro hasta hace ${a.conOtroHace} s` : ""} · listón ${Math.round(listonDe(a))} m`,
        )
        .join(" · "),
      "«cleared to land» con la máquina contando «one hundred», en La Palma; y a once metros del suelo, de número dos, en Los Rodeos",
    );
}

/*
 * **Y ninguna roja dura más de lo que dura de verdad.** Una torre retiene a
 * quien espera mientras el otro está en final corta y hasta que deja la
 * pista: uno o dos minutos. Ver `roja-de-verdad.test.ts`, que lo mide con
 * cuatrocientas frecuencias; esto lo mide en un vuelo de verdad.
 */
/*
 * **Y con fila, lo suyo de más**: una salida por cada uno de delante —de
 * autorizarle a pasar el final de la pista, minuto y medio— y los dos minutos
 * de estela detrás de una salida más grande (Doc 4444, 5.8.3.1).
 */
const rojaPermitida =
  170 + 90 * (vuelo.fila?.maxDelante ?? 0) + (vuelo.fila?.estela ? 120 : 0);
comprobar(
  "y ninguna roja dura más de lo que dura de verdad",
  (vuelo.rojaMasLarga ?? 0) < rojaPermitida,
  (vuelo.rojaMasLarga
    ? `la más larga, ${Math.round(vuelo.rojaMasLarga)} s a ×1 ${vuelo.rojaMasLargaDonde}` +
      (vuelo.rojaMasLargaVoz?.juego > 0.5
        ? ` (de juego ${Math.round(vuelo.rojaMasLargaJuego)} s, con ${Math.round(vuelo.rojaMasLargaVoz.juego)} s de voz sonando que fueron ${Math.round(vuelo.rojaMasLargaVoz.pared)} s de pared)`
        : "")
    : "no hubo roja") + ` · se permiten ${rojaPermitida} s`,
  "«me tiene esperando por ese avión un buen rato, ¿me dejará salir?»: la roja no se apagaba nunca",
);
/*
 * **Y con la condicional, no se corre antes de que él deje la pista** (H115):
 * la roja acaba al alinearse detrás del que aterriza, y el despegue espera en
 * el eje a la verde fija.
 */
/*
 * **Y con `OGA_LLEGA_AL_ESPERAR=1`, que llegó alguien y que la condicional se
 * dio** (H116): sin ella, lo de abajo no mide nada. Ver `LLEGA_AL_ESPERAR`.
 *
 * Detrás de quien llegue, no solo del que trajo el banco: lo que se mira es la
 * condicional en el navegador. En Los Rodeos, en la ronda de la tanda 37, el
 * traído tardó más de los 140 s de espera en girar a la base, y la torre dio la
 * condicional detrás de otro que llegaba, EC-FVL, con todo lo de abajo en
 * verde. La línea dice detrás de quién.
 */
if (vuelo.delBanco) {
  const b = vuelo.delBanco;
  console.log(
    `  del banco (H152): ${b.tipo ?? ""}@${b.puesto ?? ""} ${b.m ?? "sin nadie"}, sentado a los ${b.sentado ?? "—"} s, dejaste la pista a los ${b.dejoLaPista ?? "—"} s, sacado a los ${b.sacado ?? "—"} s${b.llega ? `; trae a ${b.llega}` : ""}`,
  );
  let antes = "";
  for (const m of b.muestras) {
    const ahora = `${m.empuja ? "empuja" : m.el ? "suelto" : "fuera"} ${m.fase} ${m.vel < 0.3 ? "parado" : "rueda"} barra ${m.barra ?? "—"} corta ${m.corta === null ? "—" : Math.round(m.corta)}`;
    if (ahora !== antes) console.log(`    ${m.t} s: ${ahora}; te quedan ${m.queda} m, coche a ${m.coche === null ? "—" : Math.round(m.coche)} m, tú (${m.x}, ${m.z}), él ${m.el ? `(${m.el.x}, ${m.el.z}) al ${m.el.rumbo}` : "—"}`);
    antes = ahora;
  }
}
if (LLEGA_AL_ESPERAR) {
  const l = vuelo.llegaAlEsperar ?? {};
  const a = l.alLlegar;
  comprobar(
    "OGA_LLEGA_AL_ESPERAR: llega uno mientras esperas y la torre te deja alinearte detrás de él",
    !!l.quien && (vuelo.condicionales ?? []).length > 0,
    [
      l.quien
        ? `${l.quien}, traído a los ${l.traido} s con ${l.faltaban} s de rodaje por delante${l.esperado ? ` (y ${Math.round(l.esperado)} s esperándole a unos metros de la raya)` : ""}`
        : `no se pudo traer a nadie (${l.intentos ?? 0} intento(s)${l.esperado ? `, ${Math.round(l.esperado)} s esperando a unos metros de la raya` : ""})`,
      a
        ? `al llegar a la raya (${a.t} s, ${a.fase}): ${a.alUmbral === null ? "todavía sin girar a la base" : `${a.alUmbral} s al umbral${a.enFinal ? ", en final" : ""}`}, esperando por ${a.porQue ?? "nadie"}`
        : "no se llegó a la raya",
      `condicional ${(vuelo.condicionales ?? []).length ? `detrás de ${vuelo.condicionales.map((c) => c.quien).join(", ")}` : "no dada"}`,
    ].join(" · "),
    "la condicional detrás del que aterriza, volada en el navegador",
  );
}
if (vuelo.condicionales?.length) {
  console.log(
    `  la condicional: ${vuelo.condicionales
      .map(
        (c) =>
          `detrás de ${c.quien}, dada a los ${c.desde} s, alineado a los ${c.alineado ?? "—"} s, ` +
          `libre a los ${c.hasta ?? "—"} s, corriendo a los ${c.corre ?? "—"} s`,
      )
      .join(" · ")}`,
  );
  comprobar(
    "y con la condicional no se corre antes de que el que aterriza deje la pista",
    vuelo.condicionales.every((c) => c.corre === null || (c.hasta !== null && c.corre >= c.hasta)),
    vuelo.condicionales.map((c) => `${c.quien}: libre a los ${c.hasta ?? "—"} s, corriendo a los ${c.corre ?? "—"} s`).join(" · "),
    "la condicional da la pista para entrar y alinearse, no para despegar",
  );
  comprobar(
    "y con la condicional, el que aterriza va siempre por delante de ti en la pista",
    (vuelo.condicionalPorDetras ?? 0) === 0,
    vuelo.condicionalPorDetras
      ? `${vuelo.condicionalPorDetras} muestras, la primera a los ${vuelo.condicionalPorDetrasDonde}`
      : "siempre por delante mientras duró",
    "la condicional es detrás del primero que pasa por delante de ti (Doc 4444)",
  );
}

/*
 * **Y en la fila de salida, sale primero el que esperaba antes**, y la
 * tarjeta los dibuja. Ver `fila` arriba.
 */
{
  const f = vuelo.fila ?? {};
  const delante = f.porDelante ?? [];
  comprobar(
    "y en la fila de salida sale primero el que esperaba antes",
    (f.colados ?? []).length === 0,
    (delante.length
      ? `${delante.length} delante (${delante.join(", ")}), número ${f.numero ?? "?"}` +
        ` · la tarjeta los dibujó en ${f.dibujada} de ${f.muestras} muestras` +
        (f.estela ? " · con espera de estela" : "")
      : "nadie delante en la fila") +
      (f.puesta ? ` · puesto a rodar ${f.puesta}` : "") +
      ((f.colados ?? []).length ? ` · verde con ${f.colados.join("; ")}` : ""),
    "«nada, me dejaron salir a mí antes»: la verde con otro esperando su salida desde antes",
  );
  if (delante.length)
    comprobar(
      "y la tarjeta de la torre dibuja la fila",
      f.muestras > 0 && f.dibujada >= f.muestras * 0.9,
      `${f.dibujada} de ${f.muestras} muestras`,
      "en tierra el TCAS no pinta a nadie: la fila la cuenta la torre, y la tarjeta la dibuja",
    );
}

/*
 * **Y nadie viene de frente**, ni en la salida ni en la final: una pista en
 * uso para todos, y el tráfico vuela el mismo circuito que tú.
 */
comprobar(
  "y ningún tráfico viene de frente en la salida ni en la final",
  (vuelo.deFrente ?? 0) === 0,
  vuelo.deFrente
    ? `${vuelo.deFrente} muestras, la primera a los ${vuelo.deFrenteDonde}`
    : "nadie de frente",
  "«un avión de frente y ni aviso ni radar ni nada», despegando de Pettirossi",
);
comprobar(
  "y nadie da su vuelta de espera por donde pasas",
  (vuelo.vueltaCerca ?? 0) === 0,
  vuelo.vueltaCerca
    ? `${vuelo.vueltaCerca} muestras, la primera a los ${vuelo.vueltaCercaDonde}`
    : vuelo.vueltaMasCerca === null || vuelo.vueltaMasCerca === undefined
      ? "nadie dio su vuelta a tu altura"
      : `el que más, a ${Math.round(vuelo.vueltaMasCerca)} m`,
  "a menos de trescientos metros y ciento cincuenta de altura: la torre manda esperar por el otro lado (H93)",
);

/*
 * **Y una sola fuente de verdad del tráfico**: lo que se ve, lo que pinta el
 * radar y lo que nombra la radio son los mismos aviones. Ver `radar` en el
 * vuelo. «Veo aviones durante el vuelo que no aparecen en el radar, es como si
 * cada cosa fuera por su lado.»
 */
if (vuelo.radar) {
  const r = vuelo.radar;
  console.log(
    `\n  el radar: ${r.muestras} muestras · ${r.vistos} aviones vistos · ${r.rombos} rombos · ` +
      `${r.fueraDeBanda} vistos fuera de la banda del TCAS · ${r.piezas} piezas en la carta\n` +
      `  modos: ${Object.entries(r.modos).map(([k, v]) => `${k} ${v}`).join(" · ")}\n` +
      `  la radio nombró ${r.nombrados} veces: ${Object.entries(r.porClave).map(([k, v]) => `${k} ${v}`).join(" · ")}\n` +
      `  dependencias: ${Object.entries(r.dependencias).map(([k, v]) => `${k} ${v}`).join(" · ")}`,
  );
  comprobar(
    "cada rombo del TCAS es un avión del mundo, y se dibuja",
    r.rombosSinAvion === 0 && r.rombosSinDibujo === 0,
    r.rombosSinAvion || r.rombosSinDibujo
      ? `${r.rombosSinAvion} sin avión (${r.rombosSinAvionDonde ?? "—"}) · ${r.rombosSinDibujo} sin dibujo (${r.rombosSinDibujoDonde ?? "—"})`
      : `${r.rombos} rombos en ${r.muestras} muestras, todos de un avión que se ve`,
    "«veo aviones durante el vuelo que no aparecen en el radar»",
  );
  comprobar(
    "y cada avión que vuela dentro de la banda del TCAS tiene su rombo",
    r.vistosSinRombo === 0,
    r.vistosSinRombo
      ? `${r.vistosSinRombo} muestras, la primera a los ${r.vistosSinRomboDonde}`
      : `${r.vistos} vistos; fuera de la banda, ${r.fueraDeBanda}`,
    "en la 115 se veían tres aviones y la carta marcaba dos",
  );
  comprobar(
    "y cada rombo de la carta cae en la marcación de su avión",
    r.piezasFueraDeSitio === 0,
    r.piezasFueraDeSitio
      ? `${r.piezasFueraDeSitio} de ${r.piezas}, la primera a los ${r.piezasFueraDeSitioDonde}`
      : `${r.piezas} piezas, todas en su sitio`,
    "en la 115 el avión iba delante a la derecha y el rombo salía delante a la izquierda",
  );
  comprobar(
    "y del tráfico cercano se informa: la torre, la instructora o la caja",
    !r.cercanosSinInformar,
    r.cercanosSinInformar
      ? `${r.cercanosSinInformar} cercanos sin una palabra, el primero a los ${r.cercanosSinInformarDonde}`
      : "ningún rombo lleno doce segundos de reloj sin que nadie lo cuente",
    "en la final de La Palma, dos rombos llenos a cien y seiscientos pies y nadie dijo nada",
  );
  comprobar(
    "y cada tráfico que nombra la radio está en el mundo al nombrarlo",
    r.nombradosQueNoEstan === 0,
    r.nombradosQueNoEstan
      ? `${r.nombradosQueNoEstan} de ${r.nombrados}, el primero a los ${r.nombradosQueNoEstanDonde}`
      : `${r.nombrados} nombrados, todos en el mundo`,
    "la torre hacía esperar por un avión en la pista que aparecía al rato de la nada; en el Chaco, «tráfico aterrizando» y no aterrizaba nadie",
  );
}

/*
 * **Y si se espera en la roja por alguien, se dice por quién.** La torre en
 * fraseología —«hold short of the runway, landing traffic»— de Taguató para
 * arriba; la instructora en castellano, en los de abajo. Si al llegar a la
 * raya la pista estaba libre, no hay porqué que decir, y no se da por medido.
 * Y con alguien delante en la fila, tu número es el porqué: ver el comentario
 * de `porQueSeDijo`, donde se apunta.
 */
if (vuelo.esperandoPorAlguien)
  comprobar(
    "y esperando en la roja por alguien, se dice por quién",
    !!vuelo.porQueSeDijo,
    `ocupaban la pista a los ${vuelo.esperandoPorAlguien} · ` +
      (vuelo.porQueSeDijo ? `se dijo a los ${vuelo.porQueSeDijo}` : "no se dijo por qué"),
    "la roja duraba tres minutos y solo se oía «esperá acá» y «hold short»",
  );
else
  resultados.push({
    nombre: "y esperando en la roja por alguien, se dice por quién",
    ok: true,
    sinMedir: true,
    detalle: "al llegar a la raya no había nadie en la pista: no se midió",
    porque: "la roja duraba tres minutos y solo se oía «esperá acá» y «hold short»",
  });

/*
 * **Y la cabina canta los dos momentos del despegue.**
 *
 * V1 es la decisión —a partir de ahí se vuela pase lo que pase— y Vr la
 * acción. Son la mitad de lo que hace que un despegue se entienda, y con el
 * 747 no salía ninguno de los dos: «en ese mismo vuelo, al despegar no me
 * avisa del V1 ni VR ni nada». El banco volaba siempre la avioneta, donde sí
 * salen, así que nadie se enteró.
 */
comprobar(
  "se anuncian los dos momentos del despegue, V1 y rotar",
  /*
   * **En inglés o en castellano, según el peldaño.** De Taguató para abajo el
   * canal de cabina está apagado y lo mismo se dice con `vuelo.comprometido` y
   * `vuelo.rotar`. Lo que se comprueba es que **los dos momentos se
   * anuncien**, no en qué idioma. Ver `cantar` y `flight/escalera.ts`.
   *
   * Y sin pack de voz cargado —que es lo normal aquí: se baja tras el primer
   * gesto y este banco no da ninguno— lo que queda apuntado es el texto en
   * inglés y no la clave, así que valen las tres formas.
   */
  /*
   * **Y se mira lo que el juego pide, no lo que el navegador consigue decir.**
   *
   * Esto miraba el historial de la boca, o sea lo que de verdad **sonó**. Y en
   * este banco no suena nada: Chrome sin pantalla no trae voces instaladas y
   * el pack de voz no se baja hasta el primer gesto, que aquí no lo da nadie.
   * Así que el resultado dependía de por cuál de los tres caminos de `cantar`
   * se hubiera ido esa tirada, y **cambiaba de escenario entre tiradas con el
   * mismo código**: Tenerife un día, Guaraní al siguiente. Un banco que da un
   * rojo distinto cada vez no está midiendo el juego.
   *
   * Lo que sí es del juego —y es lo que el fallo original era, «con el 747 no
   * salía ninguno de los dos»— es que el detector de velocidades dispare las
   * dos. Eso se pide por `cantar()` y queda apuntado siempre, suene o no.
   * Que además se oigan es cosa del pack de voz, y lo mide `verificar-voces`.
   */
  /*
   * **Y V1 se anuncia solo donde se decide con ella** (H37i): en los
   * monomotores y en el bimotor de pistón el destello sale y la frase se
   * calla, y queda apuntado que se calló. Ver
   * `flight/lo-que-se-dice-al-despegar.ts`.
   */
  (vuelo.seSigueEnV1 === false
    ? vuelo.cantados?.some((x) => /^V one: este tipo no decide con V1/.test(x)) &&
      !vuelo.cantados?.some((x) => /^V one→/.test(x))
    : ["cabina.v1", "V one", "vuelo.comprometido"].some((c) =>
        vuelo.cantados?.some((x) => x.includes(c)),
      )) &&
    ["cabina.vr", "rotate", "vuelo.rotar"].some((c) =>
      vuelo.cantados?.some((x) => x.includes(c)),
    ),
  `del despegue salió: ${(vuelo.cabinaDijo ?? []).filter((c) => /^(cabina\.|V one|rotate|vuelo\.(comprometido|rotar))/.test(c)).join(" · ") || "nada"}` +
    /*
     * **Y qué pasó con el que falta.** Los seis últimos descartes son siempre
     * del final del vuelo, así que el del despegue se salía por arriba y el
     * banco decía «no salió» sin decir por qué. Se filtra a lo del despegue.
     */
    (vuelo.descartes?.some((d) => /(rotar|comprometido|cabina\.v)/.test(d))
      ? ` · del despegue se cayeron: ${vuelo.descartes
          .filter((d) => /(rotar|comprometido|cabina\.v)/.test(d))
          .join(" | ")}`
      : "") +
    ` · cantar() hizo: ${vuelo.cantados?.join(" | ") || "nada"}` +
    ` · back-taxi: ${vuelo.verBackTaxi?.join(" | ")}`,
  "sin V1 ni Vr, un despegue es acelerar y que pase algo",
);

/*
 * **Y que haya alguien esperando en el puesto.**
 *
 * Es «lo único que hace un aeropuerto cuando el avión ya no vuela», y no lo
 * miraba nadie: veinticuatro comprobaciones por escenario y ni una del señor
 * de los bastones. Se arregló una vez —se quedaba plantado en el puesto de
 * salida cuando el de llegada era otro— y no había con qué defender el
 * arreglo. Contado jugando: «nadie me esperaba en Gran Canaria».
 *
 * Se pide poco y se pide lo que importa: que se le llegue a ver y que haga
 * al menos un gesto. Dónde se planta y con qué lateralidad ya lo comprueba
 * `senalero.test.ts` sin navegador.
 */
/*
 * **Y en la granja, quien espera es ella.** Un campo particular no tiene
 * servicios de plataforma: ni coche de sígame ni señalero. El señor de los
 * bastones seguía plantado en el puesto de Yvytu Rape; allí quien recibe es
 * Jazlyn, que salió en bici a buscarte y se queda a un lado del hueco.
 */
if (vuelo.enBici) {
  comprobar(
    "y en la granja te recibe quien salió en bici, sin bastones",
    !vuelo.senalero?.visto &&
      !!vuelo.quienRecibe?.biciALaVista &&
      (vuelo.quienRecibe?.biciA ?? Infinity) < 30,
    `señalero: ${vuelo.senalero?.visto ? `visto, con ${vuelo.senalero?.gestos?.join(", ") || "ningún gesto"}` : "ninguno"} · la bici al llegar al puesto: ${
      vuelo.quienRecibe === null
        ? "no se llegó al puesto"
        : vuelo.quienRecibe.biciALaVista
          ? `a ${vuelo.quienRecibe.biciA} m del avión`
          : "no estaba"
    }`,
    "«en una granja el señalero no pinta nada: allí quien recibe es Jazlyn, en bici»",
  );
} else {
  comprobar(
    "y en el puesto hay alguien esperando, con sus bastones",
    !!vuelo.senalero?.visto && (vuelo.senalero?.gestos?.length ?? 0) > 0,
    `visto: ${vuelo.senalero?.visto ? "sí" : "no"} · gestos: ${
      vuelo.senalero?.gestos?.join(", ") || "ninguno"
    } · su puesto: ${vuelo.senalero?.donde} · lo más cerca que se estuvo: ${vuelo.senalero?.masCerca} m${
      vuelo.senalero?.visto
        ? ""
        : // Los últimos, que son los de la llegada: la lista entera se llena
          // de la salida, donde es correcto que no se le vea.
          ` · y no se le vio porque: ${
            vuelo.senalero?.porQueNo?.slice(-8).join(" | ") || "ni idea"
          }`
    }`,
    "«nadie me esperaba en Gran Canaria», y no había prueba que lo mirara",
  );
  /*
   * **Y el motor se apaga con su seña, la última.** «Llegaste, apagá el
   * motor» salía antes que el señalero, con la tarjeta del final tapándole.
   * El orden de verdad, del Anexo 2 de la OACI: alto, frenos, calzos y
   * cortar motores; y el banco, como quien juega, gira la llave con esa
   * última. Si no llegó a hacerla, se ve aquí. Ver `YA_PARADO` en
   * `flight/senalero.ts`.
   */
  if (vuelo.senalero?.alApagar && vuelo.senalero.alApagar !== "ninguna")
    comprobar(
      "y se apaga con la seña de cortar motores, después del alto, los frenos y los calzos",
      vuelo.senalero.alApagar === "cortar" &&
        ["alto", "frenos", "calzos", "cortar"].every((g) =>
          vuelo.senalero.gestos.includes(g),
        ),
      `seña al apagar: ${vuelo.senalero.alApagar} · gestos: ${vuelo.senalero.gestos.join(", ")}` +
        (vuelo.senalero.alApagarComo ? ` · ${vuelo.senalero.alApagarComo}` : ""),
      "«llegaste, apagá el motor» antes que el señalero (captura 128)",
    );
}

/*
 * **Y a la GA 2 de Los Rodeos, de espaldas desde la W** (H159): si el plan la dio al llegar, se para en la W, se apaga, y
 * el tractor lo empuja hacia atrás hasta el puesto con el motor parado y sin sacar ninguna rueda del pavimento; el vuelo
 * se termina ahí, y no en la W.
 */
if (vuelo.llegadaConTractor?.plan) {
  const l = vuelo.llegadaConTractor;
  comprobar(
    "y a la GA 2, el tractor lo mete de espaldas desde la W hasta su puesto, con el motor parado, y el vuelo acaba ahí",
    l.enganchado !== null &&
      ["enganchado", "empujando", "frenado"].every((f) => l.fases.includes(f)) &&
      !l.motorEmpujando &&
      !l.terminadoAntes &&
      l.terminado &&
      (l.alAcabar ?? Infinity) < 0.5 &&
      l.fuera === 0 &&
      (l.peorAdelante ?? 1) < 0,
    `puesto: ${l.plan.ref} · enganchado a los ${l.enganchado ?? "—"} s · fases: ${l.fases.join(", ") || "ninguna"} · empuje de ${
      l.largo?.toFixed?.(1) ?? "?"
    } m · motor empujando: ${l.motorEmpujando ? "sí" : "no"} · terminado antes del puesto: ${l.terminadoAntes ? "sí" : "no"} · al acabar, a ${
      l.alAcabar?.toFixed?.(2) ?? "—"
    } m de la parada · fuera del pavimento: ${l.fuera ?? "—"} m · lo más hacia delante: ${l.peorAdelante?.toFixed?.(2) ?? "—"}`,
    "a la GA 2 se llega parando en la W, y el tractor la mete de espaldas (AD 2-GCXO 20.1.4; H155)",
  );
  comprobar(
    "y el tractor de la llegada viene rodando desde la GA 2, recula y se engancha; mientras viene, la llave no arranca ni lo pide",
    (l.tractorAlEmpezar ?? 0) > 15 &&
      l.fases[0] === "llegando" &&
      l.fases.includes("enganchando") &&
      l.tocadoViniendo &&
      !l.motorViniendo &&
      !l.empujaViniendo,
    `al apagar, el tractor a ${l.tractorAlEmpezar?.toFixed?.(1) ?? "—"} m del avión · enganchado a los ${l.llegaEnganchado ?? "—"} s · llave tocada viniendo: ${
      l.tocadoViniendo ? "sí" : "no"
    } · motor viniendo: ${l.motorViniendo ? "sí" : "no"} · empuje pedido viniendo: ${l.empujaViniendo ? "sí" : "no"}`,
    "el tractor sale de donde espera y viene a buscar al avión parado en la W (H163)",
  );
  const s = l.siguiente;
  comprobar(
    "y de la GA 2, el tramo siguiente sale remolcado hasta la W: la llave engancha el tractor hacia delante, con el motor parado",
    !!s && s.haciaDelante === true && s.fase === "enganchado" && s.motor === false,
    `tras la llave: ${s ? `${s.haciaDelante ? "tractor hacia delante" : s.haciaDelante === false ? "tractor hacia atrás" : "sin tractor"}, ${s.fase ?? "—"}, motor ${s.motor ? "en marcha" : "parado"}` : "no se miró"}`,
    "de la GA 2 se sale remolcado hasta el eje de la W (AD 2-GCXO 20.1.2 J; H153, H160)",
  );
}

/*
 * **El tope de la ida sale de la calle, no de un número redondo.**
 *
 * Eran noventa segundos para todos, y con el JAZ 90 en Asunción salían
 * noventa y siete: ¿rodaje lento, o calle larga? Era calle larga. Del puesto
 * al punto de espera en uso hay 623 metros trazados, y se rodaron a 6,2 m/s
 * de media, lo mismo que la avioneta en Guaraní (5,7) o en Gran Canaria
 * (5,8). A lo que se rueda de verdad —nueve metros por segundo en recta, que
 * son diecisiete nudos, el número del juego y el de cualquier manual— y
 * frenando en las curvas, esa calle no cabe en noventa.
 *
 * Así que el tope es lo que tarda esa ruta **a velocidad de rodaje**, con un
 * tercio más por las curvas —que se toman a la mitad— y veinte segundos de
 * arrancar y de pararse en la doble raya. Y nunca menos de los noventa de
 * antes: en una calle corta sigue mandando lo que aguanta un niño.
 */
/*
 * **Y a lo que rueda ese avión, no a nueve para todos.** Lo de cada clase sale
 * de su ficha —veinte nudos en recta un avión de línea, quince una avioneta—;
 * ver `flight/velocidades-en-tierra.ts`.
 */
const RODAJE_EN_RECTA = vuelo.avion?.rodaje?.recta ?? 9;
/*
 * **Y con las curvas que tiene, no con un tercio para todas.** Con el viraje a
 * diez nudos, como pide el manual, una calle de Pettirossi con treinta y siete
 * puntos de curva en cuatrocientos ochenta metros no se rueda en el tercio de
 * más que se le daba: rodada como pide el juego, sin perder un segundo, son
 * setenta y cuatro. Así que el tope es lo que tarda esa ruta a lo que pide el
 * juego —ver `segundosDeLaRuta`— con un cuarto de holgura para quien la rueda
 * con las manos, más los veinte de arrancar y pararse; o la cuenta de antes, si
 * da más. Lo que esto caza sigue siendo lo que aburre: un plan que pide ir
 * despacio sin motivo, o un rodaje que se atasca.
 */
const topeDeIda = Math.round(
  Math.max(
    90,
    (vuelo.largoDeLaIda / RODAJE_EN_RECTA) * (4 / 3) + 20,
    (vuelo.idaComoPideElJuego ?? 0) * 1.25 + 20,
  ),
);
/*
 * **Y el rato perdido por tráfico no es rodaje: se descuenta**, con la misma
 * cuenta que el banco de despegue.
 *
 * De La Palma a El Hierro con el JAZ 60 esto salía en rojo, de 104 a 140 s
 * con su tope de 90, y no era el rodaje: la traza del coche enseñaba el avión
 * parado cuarenta y cuatro segundos en la calle detrás de otro que esperaba su
 * despegue, hasta que la torre se lo dio. Eso es tráfico de verdad, y dicho
 * con voz —«hold short, departing traffic» y el porqué de la instructora—,
 * que es justo lo que se enseña: la pista es de uno por vez. Lo que aburre es
 * rodar despacio, no esperar a que despegue el de delante. Se descuenta y se
 * dice cuánto, para que un descuento enorme se vea.
 */
const idaPorTrafico = vuelo.idaPorTrafico ?? 0;
/*
 * **Y con `OGA_LLEGA_AL_ESPERAR`, lo que el banco espera al que llega
 * tampoco**: es la palanca, no el plan. Ver «Y si se llega a la raya antes de
 * que él gire a la base».
 */
const idaEsperandoAlQueLlega = Math.round(vuelo.llegaAlEsperar?.esperado ?? 0);
const idaRodando = vuelo.ida - idaPorTrafico - idaEsperandoAlQueLlega;
/*
 * **Si la marcha atrás deja el avión en su punto de espera, no hay ida que medir** (H169): la ida se cuenta desde que
 * lo sueltan, como en los demás power-back y empujes, y del 23 de Los Rodeos por la 12 lo sueltan ya en ella.
 */
if (vuelo.idaSinRodar && vuelo.ida === 0)
  resultados.push({
    nombre: "el rodaje de ida no aburre",
    ok: true,
    sinMedir: true,
    detalle: "no se midió: la marcha atrás deja el avión en su punto de espera, y de ahí no se rueda",
    porque: "«es aburrido pasarse cuatro minutos en una pista, eso un niño no lo aguanta»",
  });
else comprobar(
  "el rodaje de ida no aburre",
  vuelo.ida > 0 && idaRodando <= topeDeIda,
  `${vuelo.ida} s del puesto al punto de espera` +
    (idaPorTrafico > 0
      ? `, ${idaPorTrafico} s de ellos perdidos por tráfico (${(vuelo.idaPorQuien ?? []).join(", ")})`
      : "") +
    (idaEsperandoAlQueLlega > 0
      ? `, ${idaEsperandoAlQueLlega} s esperando al que llega (OGA_LLEGA_AL_ESPERAR)`
      : "") +
    (idaPorTrafico > 0 || idaEsperandoAlQueLlega > 0 ? `: ${idaRodando} s rodando` : "") +
    ` · ${vuelo.largoDeLaIda} m trazados, ` +
    `${vuelo.idaMetros} m rodados, a ${(vuelo.idaMetros / Math.max(1, idaRodando)).toFixed(1)} m/s de media · tope ${topeDeIda} s`,
  "«es aburrido pasarse cuatro minutos en una pista, eso un niño no lo aguanta»",
);

/*
 * **La vuelta es más larga que la ida, y no es un fallo: es el campo.**
 *
 * Se midieron los 130 pares puesto + punto de espera que tiene Tenerife Norte,
 * y el mejor de todos son 337 metros de ida y unos 1300 de vuelta. La razón es
 * geométrica: la plataforma está en una punta del campo, así que **una de las
 * dos patas es larga por fuerza**. Despegando hacia la otra punta, la corta es
 * la ida —el punto de espera cae al lado del puesto, con toda la pista por
 * delante— y la larga es la vuelta. Dando la vuelta al sentido de uso pasa
 * exactamente lo contrario, y es peor: lo primero que hace quien juega, con la
 * ilusión de despegar, serían dos kilómetros de calle.
 *
 * Así que lo que se comprueba aquí no es un ideal de noventa segundos que este
 * aeropuerto no puede dar: es que **no crezca**. Lo que sí acortaría esto de
 * verdad es un aeródromo pequeño para el peldaño de los pequeños, y eso es una
 * decisión de producto, no un ajuste.
 */
const rodeo = vuelo.vueltaMetros / Math.max(1, vuelo.largoDeLaRuta);
comprobarSiVolo(
  "y el de vuelta no se dispara",
  /*
   * **Y se mide el rodeo, no el reloj.**
   *
   * El listón estaba en 220 segundos y el ruido propio de esta medida va de 189
   * a 237: la comprobación salía a cara o cruz, y dos barridos seguidos sobre
   * el mismo código fallaban escenarios distintos. Comprobado con tres tiradas
   * a cada lado de un cambio —218 s de media con él, 217 sin él—, o sea que no
   * medía el cambio: medía la suerte.
   *
   * El ruido es legítimo y no se puede quitar: la vuelta empieza donde cae el
   * avión al frenar, y eso depende de dónde tocó. Lo que **no** hereda esa
   * varianza es cuánto rodea la ruta, o sea los metros rodados partidos por los
   * que hay en línea recta. Medido, eso sale ×1,1 o ×1,2 en cuatro aeródromos
   * de tamaños muy distintos —Pettirossi 2113 m, Tenerife Norte 1045, Gran
   * Canaria 1050, El Hierro 714—, que es justo lo que se espera de una medida
   * que mide la ruta y no el campo. Ver #166.
   *
   * **Y el primer intento de arreglarlo salió mal, que es de lo que va esto.**
   * Probé a medir el rodeo contra la línea recta hasta el puesto, salió ×1,1 o
   * ×1,2 en cuatro aeródromos y lo di por bueno. En los otros doce sale entre
   * ×1,9 y ×5,7 — en La Palma, 742 metros rodados con 177 en línea recta,
   * porque la plataforma está al lado de la pista y hay que rodearla—. Cuatro
   * muestras que coinciden no son una regla: son cuatro muestras.
   *
   * Contra la ruta trazada, en cambio, sale ×0,89 · ×0,95 · ×0,96 · ×0,97 ·
   * ×0,98 · ×1,07 en seis campos de tamaños que no se parecen en nada. Por
   * debajo de uno porque el avión corta las curvas redondeadas. Uno y medio es
   * holgura de sobra y muy poco para un avión que se va por donde no debe.
   *
   * **Y lo que esto ya no comprueba**, dicho para que no se dé por cubierto: si
   * la ruta **en sí** es buena. Un elector de puesto que mande al hueco más
   * lejano traza una ruta larguísima y el avión la sigue clavada, así que este
   * número sale en uno igual. Eso es lo que pasó en #156 y lo que vigilan los
   * segundos de aquí abajo —quinientos, o sea «esto se rompió»— y la tabla de
   * porcentajes de rodaje que imprime el barrido.
   */
  vuelo.vuelta > 0 &&
    vuelo.largoDeLaRuta > 0 &&
    rodeo <= 1.55 &&
    vuelo.vuelta <= 500,
  `×${rodeo.toFixed(2)} de su ruta · ${vuelo.vueltaMetros} m rodados sobre ${vuelo.largoDeLaRuta} trazados · ${vuelo.vuelta} s`,
  "la vuelta es más larga que la ida y nadie la había cronometrado",
);

/*
 * **Y la puerta asignada no cambia, que es de dónde salía el rodeo.**
 *
 * El rodeo de arriba dice que el avión rodó de más, pero no dice por qué. Esto
 * sí: `puestoDeLlegada` mide «el más cercano rodando **desde donde estás**» y
 * se llamaba en cada fotograma del tramo de abandonar la pista, así que al
 * avanzar el avión cambiaba el ganador — la ruta saltaba de un puesto a otro y
 * la raya verde con ella.
 *
 * Medido antes de arreglarlo: Tenerife Sur ×1,53 —1682 metros rodados sobre
 * 1098 trazados— y La Palma ×1,40. Contado jugando: «estoy paseando por el
 * aeropuerto y ni coche, ni señor de las balizas, ni rayas verdes».
 *
 * **Y el listón sube de 1,4 a 1,55, con el motivo medido.** Tenerife Sur da
 * ×1,08, ×1,31, ×1,31 y ×1,43 en cuatro tiradas del mismo código: su banda de
 * ruido pasa por encima de 1,4, así que la comprobación fallaba a cara o cruz
 * — exactamente el mal que ya costó una tarde con el listón de los 220
 * segundos. Y esta comprobación tiene hoy menos trabajo que cuando se escribió:
 * el baile de puertas, que era lo que disparaba el rodeo a ×1,53, lo caza
 * ahora su propia prueba, que no depende de volar.
 *
 * Lo que sigue cazando —y para lo que se queda— es un avión que se va por
 * donde no debe: con el denominador equivocado eso daba de ×1,9 a ×5,7.
 *
 * **Y esto detecta el síntoma, no demuestra la regla.** Con el arreglo deshecho
 * a propósito, una tirada lo cazó —dos puertas— y la siguiente pasó en verde:
 * un vuelo entero tiene varianza de sobra para tapar el fallo en una tirada.
 * Quien demuestra la regla sin depender de la suerte es
 * `src/world/puerta-asignada.test.ts`. Esto es la red de abajo.
 */
comprobarSiVolo(
  "y la puerta asignada es una sola",
  vuelo.puertas.length === 1,
  vuelo.puertas.length === 1
    ? "la misma de principio a fin"
    : `${vuelo.puertas.length} puertas distintas en una llegada: ${vuelo.puertas.join(" · ")}`,
  "a un avión que llega se le da una puerta, y nadie se la cambia rodando",
);

comprobar(
  "la pantalla nunca se queda muda en tierra",
  vuelo.mudoMaximo < 6,
  `lo más, ${vuelo.mudoMaximo} s sin tarjeta${vuelo.mudoDonde ? ` · ${vuelo.mudoDonde}` : ""}` +
    // Y lo que había antes, si el silencio fue largo. Ver `cambiosEnTierra`.
    (vuelo.mudoMaximo >= 6 && vuelo.mudoAntes ? ` · antes: ${vuelo.mudoAntes}` : ""),
  "«la llave salió, se apagó a los seis segundos, y ya no había forma de enterarse»",
);

/*
 * **Y arrancado y parado detrás de uno de tu raya, la tarjeta no dice «andá».**
 * La de «arrancando», «Soltá el freno y andá despacito», se queda hasta que se
 * echa a andar; con otro de tu fila parado delante y la raya cortada antes de
 * él, es la de rodar. Con los dos segundos de margen del cambio y lo que tarda
 * la muestra, tres y medio. En La Palma, con el 787 suelto del tractor, fueron
 * treinta segundos de «andá» (la traza de H114). Ver
 * `src/flight/retenido-al-arrancar.ts`.
 */
if (vuelo.andaConUnoDelante?.visto)
  comprobar(
    "y arrancado y parado detrás de uno de tu raya, la tarjeta no dice «andá»",
    vuelo.andaConUnoDelante.mas < 3.5,
    `lo más, ${vuelo.andaConUnoDelante.mas} s seguidos con «Soltá el freno y andá despacito» y uno parado delante`,
    "treinta segundos de «andá» con un avión delante de la nariz, en La Palma (H114)",
  );
else
  resultados.push({
    nombre: "y arrancado y parado detrás de uno de tu raya, la tarjeta no dice «andá»",
    ok: true,
    sinMedir: true,
    detalle: "no se midió: nadie te paró al arrancar",
  });

comprobarSiVolo(
  "la raya verde no falta mientras se rueda",
  vuelo.sinRaya < 1,
  vuelo.sinRaya
    ? `${vuelo.sinRaya} s sin raya · del ${vuelo.sinRayaPrimero} al ${vuelo.sinRayaDonde}`
    : "puesta todo el rato",
  "«cuando doy el giro dejo de ver la línea verde… había desaparecido hasta A3»",
);

if (TRAMO === "guyrami" || TRAMO === "tuka") {
  /*
   * **Y el sígame no se mete en la pista contigo dentro.**
   *
   * Cincuenta metros: lo bastante lejos como para que no sea un obstáculo
   * saliendo a velocidad de calle, y lo bastante cerca como para cazar al
   * coche plantado delante del morro, que es lo que pasaba —treinta metros—.
   * `null` quiere decir que nunca coincidieron en pista, que es lo ideal.
   */
  comprobar(
    "y el sígame no baja a la pista contigo encima",
    vuelo.cocheEnPista === null || vuelo.cocheEnPista > 50,
    (vuelo.cocheEnPista === null
      ? "nunca coincidieron en pista"
      : `lo más cerca, ${vuelo.cocheEnPista} m con los dos en pista, ${vuelo.cocheEnPistaDonde}`) +
      (vuelo.cocheCercaEnPista !== null
        ? ` · con solo el avión en pista, ${vuelo.cocheCercaEnPista} m`
        : ""),
    "«acelero porque las salidas están lejos, y se rompió, volvemos a empezar»",
  );
  comprobar(
    "el coche del sígame rueda por el suelo, no por encima",
    Math.abs(vuelo.cocheEnElAire) < 0.5,
    `lo más separado del suelo: ${vuelo.cocheEnElAire} m${vuelo.cocheEnElAireDonde ? ` · ${vuelo.cocheEnElAireDonde}` : ""}`,
    "llegando a Asunción se le vio a treinta y cinco metros sobre la pista",
  );
  comprobar(
    "y después de tocar, el sígame no pisa la pista",
    vuelo.cochePisaLaPista === null,
    vuelo.cochePisaLaPista ?? "nunca, ni esperando ni guiando",
    "«el coche se puso delante en la pista, y lo tenía encima»",
  );
  comprobar(
    "al coche del sígame se le puede seguir",
    vuelo.lejosDelCoche < 150,
    `lo más lejos que llegó a estar guiando: ${vuelo.lejosDelCoche} m${vuelo.lejosDondeCoche ? ` · ${vuelo.lejosDondeCoche}` : ""}${vuelo.lejosEsperando ? ` · esperando en la salida, hasta ${vuelo.lejosEsperando} m` : ""}`,
    "«el avión frena sin que el usuario pueda acelerar y el coche casi que se escapa»",
  );
}

/*
 * **Y no se le atropella.**
 *
 * Es lo contrario de la comprobación de arriba y hace falta igual: llevárselo
 * por delante es un percance, o sea el final del vuelo en el sitio donde el
 * juego debería estar diciendo «llegaste a casa». Ocho metros es lo que el
 * propio juego considera atropello — el tren de el Pykasu, no pasarle cerca.
 *
 * **Y solo donde sale el coche.** En los campos privados —Yvytu Rape— no sale
 * un coche: sale alguien en bicicleta, y ahí el juego hace lo contrario a
 * propósito. Un coche que se lleva un golpe es un chiste y enseña que en una
 * plataforma no se adelanta; una persona en bici, no. Así que la bici **se
 * aparta** en cuanto la tenés a veinte metros y el percance no se le aplica.
 * Ver `cede` en `Game` y `construirBici`.
 *
 * Medirla con la vara del coche era medir el juego con la regla de otro
 * juego: en Yvytu Rape la comprobación fallaba unas veces sí y otras no —2, 5,
 * 6, 7 y 13 metros en carreras seguidas— justo donde el juego estaba haciendo
 * lo que tiene que hacer. Un banco que falla sin que haya fallo es peor que no
 * tener banco.
 *
 * Lo que sí queda dicho es el número, que hace falta: la bici acaba a dos
 * metros del avión y encima de la raya, y tenía que haberse echado once a un
 * lado. Ver #157.
 */
/*
 * **Y en un campo particular, sale alguien a buscarte en bici, y te guía.**
 *
 * Jazlyn, con su banderín naranja: espera al lado de la salida y, en cuanto
 * dejás la pista, se pone delante y te lleva a casa. Se mide el rato que va
 * delante y en la raya, que es lo que es guiar; que esté «visible» no basta,
 * porque así estuvo semanas, pedaleando por la hierba a once metros de la
 * raya sin guiar a nadie. Cuatro segundos, que en la granja son la mitad de
 * lo que hay entre la salida y el puesto.
 */
if (vuelo.enBici)
  comprobar(
    "y en un campo particular sale alguien en bici a buscarte, y te guía",
    vuelo.biciGuiando >= 4,
    `${vuelo.biciGuiando} s delante y en la raya, de ${vuelo.biciVista} s a la vista fuera de la pista`,
    "«ya no sale ni Jazlyn a buscarme con la bici»",
  );

comprobar(
  "y no se le atropella",
  vuelo.enBici || vuelo.cercaDelCoche < 0 || vuelo.cercaDelCoche > 8,
  vuelo.cercaDelCoche < 0
    ? "no llegó a salir"
    : `lo más cerca que llegó a estar: ${vuelo.cercaDelCoche} m · a ${vuelo.ladoAlEstarCerca} m de la raya · ${vuelo.cercaCuando}` +
        (vuelo.enBici
          ? " · en bici, que se aparta a propósito y no cuenta como atropello"
          : ""),
  "«con el avión puedo adelantar al coche, le paso por encima»",
);

comprobar(
  "sobre la pista no salta el aviso de terreno",
  vuelo.terrenoEnPista === 0,
  vuelo.terrenoEnPista
    ? `${vuelo.terrenoEnPista} s avisando`
    : "callado, como debe",
  "«me avisa que voy a terrain cuando ya estoy sobre la cabecera de la pista»",
);

comprobarSiVolo(
  "antes de tocar, el juego dice que ya se puede tocar",
  vuelo.dijoToca,
  vuelo.dijoToca
    ? "salió su dibujo"
    : `no salió · el juego lo decidió ${vuelo.vecesQueDijoToca} veces (${vuelo.cuandoDijoToca}; lo siguiente en pantalla: «${vuelo.queLaTapo}», mandada por ${JSON.stringify(vuelo.porQueSeMando)}) · lo más bajo sobre la pista, volando: ${vuelo.masBajoSobreLaPista} m, a ${vuelo.alEstarAbajo.vertical} m/s, en «${vuelo.alEstarAbajo.fase}»`,
  "«no me indica lo contrario, que ya debo tomar tierra»",
);

/*
 * **Y dónde se tocó.** Nueve metros del eje es lo que caben en media pista de
 * Yvytu Rape, que mide dieciocho de ancho: es el listón que hace falta para
 * poder decir que este piloto sabe posarse ahí. Ver #147.
 */
comprobarSiVolo(
  "se toca cerca del eje y dentro de la pista",
  vuelo.toco > 0 && Math.abs(vuelo.tocoDesviado) < 9,
  vuelo.toco
    ? `a ${Math.abs(vuelo.tocoDesviado).toFixed(1)} m del eje, ${vuelo.tocoPasadoElUmbral} m pasado el umbral, a ${vuelo.tocoA} m/s`
    : "no llegó a tocar",
  "en una pista de dieciocho metros, «aterrizó» sin decir a cuánto del eje no significa nada",
);

/*
 * **Y pasado el umbral de aterrizaje, que no siempre es la punta.**
 *
 * Con el umbral desplazado, el asfalto de antes de la barra blanca es pista y
 * no es sitio para posarse. En la 01 de Fuerteventura el umbral está a mil
 * metros de la punta, y este piloto, que volaba la senda hasta la punta, tocaba
 * a ciento cincuenta: en la zona de las flechas, con el juego aplaudiendo. Ver
 * `umbral-desplazado.ts`.
 */
comprobarSiVolo(
  "y se toca pasado el umbral de aterrizaje",
  vuelo.toco > 0 && vuelo.tocoPasadoElUmbral >= 0,
  vuelo.toco
    ? `${Math.abs(vuelo.tocoPasadoElUmbral)} m ${vuelo.tocoPasadoElUmbral >= 0 ? "pasado" : "antes de"} el umbral de aterrizaje` +
        (vuelo.desplazadoAlTocar
          ? ` · desplazado ${vuelo.desplazadoAlTocar} m de la punta`
          : " · en la punta")
    : "no llegó a tocar",
  "en Fuerteventura se tocaba a ciento cincuenta metros de la punta, mil antes del umbral de la 01",
);

/*
 * **Y la final, estabilizada en su puerta.** Ver `PUERTA_ALTA`: configurado,
 * de la Vref a la Vref más veinte nudos, en la senda —un punto de la senda
 * de un ILS, treinta y cinco centésimas de grado— y en el eje, derecho y
 * bajando a menos de mil pies por minuto. Es lo que dice si el piloto llega a
 * la pista como llega uno de verdad o como llegaba este: sin flaps, a nueve
 * décimas de la Vref y alineando en el último kilómetro.
 */
{
  /*
   * La de la final que acabó tocando: las que no se estabilizaron se dejaron
   * en la puerta y se dicen detrás (`la-puerta-estabilizada.mjs`).
   */
  const p = vuelo.enLaPuerta;
  const fallos = p ? fallosDeLaPuerta(p, vuelo.avion ?? {}) : [];
  const idas = (vuelo.idasPorLaPuerta ?? [])
    .map((x) => ` · a los ${x.t} s, al aire en la puerta de ${x.pies} ft: ${x.fallos.join(", ")}`)
    .join("");
  comprobarSiVolo(
    "la final llega estabilizada a su puerta",
    !!p && fallos.length === 0,
    (p
      ? `${p.pies} ft${p.empezoPorDebajo ? " (la final empezó por debajo)" : ""} · ${p.nudos} kt (Vref ${p.vref}) · flaps ${p.flaps} · senda ${p.senda} m · eje ${p.eje} m · ${p.rumbo}° (${p.rumboAhora}° en el instante) · bajando ${p.baja} m/s` +
        ` · vira en ${p.radio} m (${p.medidas} medidas)` +
        (fallos.length ? ` · ✗ ${fallos.join(", ")}` : "")
      : "no pasó por la puerta") + idas,
    "«que vuele como un piloto de verdad: final estabilizada a mil pies»",
  );
}

/*
 * **Y dónde, a qué ritmo y a cuánto del eje se toca**, que es lo que dice si
 * hubo recogida.
 *
 * La zona de toma de una pista es la que pintan sus pares de barras: hasta
 * los novecientos metros y la última barra en las de 2.400 o más, hasta los
 * seiscientos en las de 1.500 a 2.400, y menos en las cortas (H130).
 * Tocar a ochocientos metros en Pilar o a dos mil en Guaraní es flotar sin
 * recogida; tocar a cuatro metros por segundo, lo mismo sin flotar —la senda
 * entera hasta el asfalto—. Uno y medio, con la recogida hecha.
 *
 * **Y la zona acaba donde la acaba el juego** (H108): `finDeLaZonaDeToma` de
 * `flight/toma-larga.ts`, leída del juego y no copiada. El banco tenía la
 * suya, el primer tercio sin pasar de seiscientos metros, y el juego la
 * visada y doscientos: en La Palma, 600 contra 500. El JAZ 110 tocó allí a
 * 560 m, el banco le dio la zona por buena y el juego la toma por larga, sin
 * gafas. Una regla de medir que no ve lo que mide no vale. Desde H130 la zona
 * del juego acaba donde acaba su pintura, 622,5 m en La Palma, y aquí se
 * cuenta igual, con la distancia entre umbrales. El principio sigue
 * siendo del banco —ciento cincuenta metros, los quinientos pies con los que
 * empieza la zona de toma en la AC 91-79A, o la décima parte en las cortas—,
 * porque el juego no tiene otro que el umbral, y ese lo mira «y se toca
 * pasado el umbral de aterrizaje».
 */
{
  const lda = vuelo.pistaParaTocar || 0;
  const desde = Math.min(150, lda * 0.1);
  const hasta = finDeLaZonaDeToma(lda, vuelo.pistaEntreUmbrales || lda, vuelo.pistaOrigenDeLaSenda ?? null);
  const d = vuelo.tocoPasadoElUmbral;
  const r = vuelo.empezoLaRecogida;
  comprobarSiVolo(
    "se toca en la zona de toma",
    vuelo.toco > 0 && d >= desde && d <= hasta,
    vuelo.toco
      ? `${d} m pasado el umbral · la zona, de ${Math.round(desde)} a ${Math.round(hasta)} m en ${lda} m de pista` +
          (r ? ` · recogida a ${r.ruedas} m de ruedas, ${r.umbral} m del umbral, bajando ${r.caida} m/s a ${r.nudos} kt` : " · sin recogida") +
          (vuelo.frustradasPorLaToma ? ` · antes, ${vuelo.frustradasPorLaToma} al aire por pasarse la zona` : "") +
          // Y la toma larga que se quedó porque la ida al aire ya no subía (H223): ver `laTomaLargaSeFrena`.
          (vuelo.tomasLargasFrenadas ?? [])
            .map(
              (x) =>
                ` · a los ${x.t} s, ${x.pasado} m pasado el umbral con las ruedas a ${x.ruedas} m y ${x.nudos} kt, se quedó: la ida al aire llevaba el morro de ${x.cabeceo}° a ${x.ida}°, y quedaban ${x.queda} m para los ${x.paraParar} de parar`,
            )
            .join("")
      : "no llegó a tocar",
    "aterriza largo: unos 800 m del umbral en Pilar y Ayolas, y unos 2.000 en Guaraní con el JAZ 90",
  );
  const caida = vuelo.caidaAlTocar;
  comprobarSiVolo(
    "y se toca con recogida, a uno o dos metros por segundo",
    vuelo.toco > 0 && caida !== null && caida <= 2,
    vuelo.toco
      ? /*
         * Contra la pista: la del juego lo es desde H63, y el banco ya no la
         * cuenta aparte, como hacía `pistaAlTocar` desde H34h. Ver
         * `caidaContraElSuelo` en `flight/caida-contra-el-suelo.ts`.
         */
        `a ${caida ?? "?"} m/s` +
          ` · ${Math.abs(vuelo.tocoDesviado).toFixed(1)} m del eje · a ${vuelo.tocoA} m/s`
      : "no llegó a tocar",
    "los reactores tocan a unos 4 m/s de descenso, sin recogida",
  );
  /*
   * **Y quien hace lo que le dicen, toca bien.** Ver `OBEDIENTE`: entre uno
   * y dos metros por segundo, que es tocar con recogida y sin flotar.
   */
  if (vuelo.obediente) {
    const ob = vuelo.obediente;
    comprobarSiVolo(
      "obediente: haciendo lo que le dicen, toca a entre uno y dos metros por segundo",
      vuelo.toco > 0 && caida !== null && caida >= 1 && caida <= 2,
      `a ${caida ?? "?"} m/s, ${d} m pasado el umbral · le pidieron: ${ob.atendidos.join(", ") || "nada"}` +
        ` · el gas: ${ob.gasDeLaFinal.join(" → ") || "suyo"}${ob.gasAjeno ? " (lo movió otra mano y no lo tocó)" : ""}`,
      "en Guyrami la ayuda cortaba el gas a 30 ft, nadie pedía la nariz y el JAZ 120 tocaba a unos 5 m/s",
    );
  }
}

/*
 * **Y se vuelve a paso de rodaje.** El juego dice «más despacio» por encima
 * de la de rodaje y un tercio —ver `bandaDeRodaje`—, así que lo que se mide
 * es lo mismo que oye quien juega: lo más deprisa que se rodó de vuelta fuera
 * de la pista.
 */
/*
 * Y **la de ese avión**: el aviso salta un quince por ciento por encima de lo
 * más que rueda en una recta larga —ver `bandaDeRodaje`—, y por las calles,
 * que la salida rápida se toma a lo suyo.
 */
const avisoDeRodaje = (vuelo.avion?.rodaje?.rectaLarga ?? 9) * 1.15;
comprobarSiVolo(
  "y se vuelve rodando a la velocidad de rodaje",
  vuelo.toco > 0 && vuelo.rodajeMasRapido <= avisoDeRodaje,
  `lo más rápido por las calles: ${vuelo.rodajeMasRapido} m/s (el aviso salta a ${avisoDeRodaje.toFixed(1)})`,
  "en el circuito de Tenerife Norte con el JAZ 90, «vuelo.despacio» sale hasta 5 veces en su rodaje de vuelta",
);

/*
 * **Y la frenada frena lo que tiene que frenar.**
 *
 * Lo que se mide es la **deceleración media en g**, y no los metros. Los
 * metros era lo que había, y era una regla de medir rota: el listón salía de
 * la ficha del avión —«al menos un tercio de su distancia de aterrizaje»— y
 * una ficha no sabe de viento. En Canarias sopla el alisio casi siempre, así
 * que tocar a 32 m/s de aire son bastantes menos respecto al suelo, y la
 * carrera de frenada se acorta **de verdad**: aterrizar contra el viento
 * acorta la carrera, y eso es justo la lección, no un fallo.
 *
 * El resultado era un fallo en la frontera —«rodó 97 m desde que tocó a 32
 * m/s, su ficha pide al menos 101»— con el avión frenando perfectamente. Lo
 * comprobó, sin volar y sin viento, `src/flight/frenada.test.ts`: los seis
 * aviones frenan entre 0,31 y 0,33 g, que es lo que frena una avioneta en
 * asfalto seco.
 *
 * **Y en g sí hay algo que descontar con viento: lo que sostiene el ala.** El
 * freno muerde sobre lo que va en las ruedas —el peso menos lo que sostiene el
 * aire, ver `resolveGround` en `fdm.ts`—, y con viento de cara, a la misma
 * rapidez sobre el suelo, el avión lleva más aire en el ala y menos peso en
 * las ruedas. Se vio en la ronda de la tanda 30: el JAZ 25 por la 30 de Los
 * Rodeos, con 12 kt de cara, frenó a 0,13 g, y sin viento a 0,27. El avión
 * hacía lo que hace uno de verdad; la regla daba por hecho que no había
 * viento. Y no solo con viento: el JAZ 25 es un biplano de cola baja que rueda
 * con el ala a mucho ángulo, y recién tomado lleva en las ruedas el 9 % del
 * peso con 12 kt de cara y el 19 % sin ellos —medido con la sonda, que da
 * CL 1,08 a 30 m/s: lo de un biplano en tres puntos—. Al principio de su
 * carrera lo frena el aire, no la rueda.
 *
 * Así que **por abajo, contra lo que apoya**: la deceleración partida por lo
 * que iba en las ruedas, por metro —que es como pesa en la cuenta de los
 * metros—, ha de pasar de 0,15. Es un mínimo honrado, porque el aire que
 * frena va de regalo: si las ruedas no frenaran, con el avión apoyado no
 * llegaría. **Y por arriba, la deceleración entera**, por debajo de 0,6 g,
 * que es lo que no da ningún avión. Partir por lo que apoya no vale ahí: con
 * el 9 % en las ruedas, la del aire saldría a 1,4 g. Con el modelo sencillo,
 * que no sabe lo que apoya, las dos contra la entera, como antes.
 *
 * Y sigue cazando lo que hay que cazar —«freno en la pista en 2 metros, eso no
 * se lo cree nadie»—, que en g son cuatro o cinco.
 */
if (vuelo.toco > 0 && vuelo.rodaduraMedida > 0 && vuelo.tocoSuelo > 0) {
  const g =
    (vuelo.tocoSuelo * vuelo.tocoSuelo -
      vuelo.dejoDeFrenarA * vuelo.dejoDeFrenarA) /
    (2 * vuelo.rodaduraMedida) /
    9.80665;
  const enRuedas = vuelo.enLasRuedas;
  const porLoQueApoya =
    typeof enRuedas === "number" && enRuedas > 0.05 ? g / enRuedas : g;
  comprobarSiVolo(
    "y frenar le cuesta lo que frena un avión",
    porLoQueApoya > 0.15 && g < 0.6,
    (typeof enRuedas === "number"
      ? `${g.toFixed(2)} g con el ${Math.round(100 * enRuedas)} % del peso en las ruedas: ${porLoQueApoya.toFixed(2)} g por lo que apoya`
      : `${g.toFixed(2)} g (sin saber lo que apoya)`) +
      ` · ${vuelo.rodaduraMedida} m desde ${vuelo.tocoSuelo} m/s de suelo` +
      ` (${vuelo.tocoA} de aire) hasta ${vuelo.dejoDeFrenarA}` +
      ` · en el aire el ${Math.round((100 * vuelo.frenadaEnElAire) / Math.max(1, vuelo.frenadaFotogramas))} % de la frenada`,

    "«freno en la pista en 2 metros, eso no se lo cree nadie»",
  );
}

/*
 * **Y el vuelo no se da por terminado con el avión en la pista.**
 *
 * La pista se deja libre: hay otro detrás, y ése es el motivo por el que
 * existen el punto de espera y la doble raya. Un juego que te felicita por
 * pararte en medio enseña justo lo contrario.
 */
comprobarSiVolo(
  "y no se da por llegado con el avión en la pista",
  !vuelo.acaboEnLaPista,
  vuelo.acaboEnLaPista
    ? "dijo «llegaste» con el avión todavía sobre el asfalto"
    : "esperó a que dejara la pista",
  "«apago el motor en mitad de la pista y vuelo terminado, y gano hasta galones»",
);

/*
 * **Y aterrizado es con las ruedas en el suelo.** Ver `ruedasAlAterrizar`.
 * Medio metro de margen por el muestreo: el banco lee cada décima, y un
 * rebote justo en esa lectura no es volar.
 */
comprobarSiVolo(
  "y la fase de tierra empieza al tocar, no antes",
  vuelo.ruedasAlAterrizar !== null &&
    (vuelo.ruedasAlAterrizar.tocando || vuelo.ruedasAlAterrizar.ruedas < 0.5),
  vuelo.ruedasAlAterrizar === null
    ? "no llegó a «aterrizado»"
    : `a los ${vuelo.ruedasAlAterrizar.t} s, ${vuelo.ruedasAlAterrizar.tocando ? "con peso en las ruedas" : `con las ruedas a ${vuelo.ruedasAlAterrizar.ruedas} m del suelo`}`,
  "«me dice frená y todavía estoy volando: thirty, twenty, ten»",
);

comprobarSiVolo(
  "y después de tocar, pide frenar",
  vuelo.pidioFreno,
  vuelo.pidioFreno ? "salió la tarjeta del freno" : "no la pidió",
  "se aterrizaba y la pantalla no decía nada durante quince segundos",
);

/**
 * **Desde qué velocidad da el juego la toma por rápida**, m/s: la Vref y
 * cuarto, o las 93 centésimas de lo más rápido que vuela el modelo de ahora si
 * es menos —`DEMASIADO_RAPIDO` y `CASI_A_TOPE` en `flight/aterrizaje.ts`, que
 * no salen de allí y por eso van aquí con sus números—.
 *
 * El banco imprimía solo la primera, y en Guyrami manda la segunda: el JAZ 20
 * tiene ahí su punta en 37 m/s, así que es rápida desde 67 nudos y no desde los
 * 80 que decía la línea de las gafas. El banco tocaba a un nudo de ese listón
 * sin que nada lo enseñara (H101).
 */
const listonDeToma = ({ vref, vmax }) =>
  Math.min(vref * 1.25, Number.isFinite(vmax) && vmax > 0 ? vmax * 0.93 : Infinity);

/*
 * **Y el primer aterrizaje bueno trae las gafas de sol.**
 *
 * Es la única comprobación de este banco que no mide si el avión vuela: mide
 * si el premio llega. El proyecto entero nace de una niña que quiere ser
 * piloto «con las gafas de sol», y entre la regla escrita en `flight/gafas.ts`
 * y que unas gafas aparezcan de verdad en la cara de quien acaba de posarse
 * hay cuatro piezas —el veredicto, el hecho, el botón y el cristal—, que son
 * cuatro sitios donde se puede cortar sin que nadie se entere.
 *
 * Solo cuando se llegó a tocar: un vuelo que no aterriza no las gana, y eso no
 * es un fallo del premio.
 */
if (vuelo.toco > 0) {
  comprobarSiVolo(
    "y con el primer aterrizaje bueno te llevás las gafas de sol",
    vuelo.gafas?.ganadas === true && vuelo.gafas?.puestas === true,
    (vuelo.gafas
      ? `ganadas ${vuelo.gafas.ganadas ? "sí" : "no"}, puestas ${vuelo.gafas.puestas ? "sí" : "no"}`
      : "el juego no sabe decirlo") +
      (vuelo.tomaDelJuego
        ? ` · la toma, para el juego: ${vuelo.tomaDelJuego.veredicto} a ${vuelo.tomaDelJuego.caida} m/s`
        : " · el juego no dio veredicto") +
      (vuelo.caidaDeQuien
        ? ` · el banco la midió a ${vuelo.caidaAlTocar} m/s (${vuelo.caidaDeQuien.juego ? "del juego" : "suya"}; el modelo, ${vuelo.caidaDeQuien.modelo})`
        : "") +
      (vuelo.botes?.cuantos
        ? ` · ${vuelo.botes.cuantos} bote${vuelo.botes.cuantos === 1 ? "" : "s"}, el más largo de ${vuelo.botes.mas} s`
        : " · sin botes") +
      (vuelo.alTocar
        ? ` · al tocar ${(vuelo.alTocar.ias * 1.94384).toFixed(1)} kt de aire` +
          (vuelo.alTocar.vref
            ? ` (Vref ${(vuelo.alTocar.vref * 1.94384).toFixed(1)}, rápida desde ${(listonDeToma(vuelo.alTocar) * 1.94384).toFixed(1)}, ${((listonDeToma(vuelo.alTocar) - vuelo.alTocar.ias) * 1.94384).toFixed(1)} por debajo)`
            : "") +
          (vuelo.alTocar.gas !== null ? ` con el gas a ${vuelo.alTocar.gas.toFixed(2)}` : "") +
          (vuelo.alTocar.masa
            ? ` · pesando ${(vuelo.alTocar.masa / 1000).toFixed(2)} t` +
              (vuelo.masaAlSalir ? ` (salió con ${(vuelo.masaAlSalir / 1000).toFixed(2)})` : "")
            : "")
        : ""),
    "«quiero ser piloto con las gafas de sol»",
  );
}

/*
 * **Y el primer despegue trae su sello, que se celebra rodando.**
 *
 * Con un perfil nuevo, ¡Veve! se gana al despegar —en el aire— y se celebra
 * de vuelta en tierra, a velocidad de rodar o parado, nunca en mitad de una
 * maniobra. Lo que se mira es el camino entero: la regla, el guardado y la
 * tarjeta en su momento. Ver `flight/sellos.ts` y `celebrarLosSellosSiToca`.
 */
/** Lo que tapó los sellos rodando despacio, para el detalle: ver `tapaSellos`. */
function loQueTapoLosSellos(tapa) {
  if (!tapa || tapa.despacio <= 0) return "";
  const lista = (por) =>
    Object.entries(por)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([k, v]) => `${k} ${v.toFixed(0)} s`)
      .join(", ");
  return (
    ` · rodando despacio con sellos por celebrar ${tapa.despacio.toFixed(0)} s: libres ${tapa.libre.toFixed(1)} s` +
    ` (el hueco más largo, ${tapa.huecoMasLargo.toFixed(1)} s)` +
    (Object.keys(tapa.voz).length ? ` · con voz: ${lista(tapa.voz)}` : "") +
    (Object.keys(tapa.tarjeta).length ? ` · con tarjeta: ${lista(tapa.tarjeta)}` : "")
  );
}
if (vuelo.toco > 0) {
  const sellos = vuelo.sellos;
  const celebrados = sellos?.celebrados ?? [];
  comprobarSiVolo(
    "y el primer despegue gana su sello, ¡Veve!",
    sellos?.ganados?.includes("veve") === true,
    sellos ? `ganados: ${sellos.ganados.join(", ") || "ninguno"}` : "el juego no sabe decirlo",
    "un sello que no llega es un premio prometido y no dado",
  );
  comprobarSiVolo(
    "y se celebra en tierra, rodando o parado, nunca volando",
    celebrados.length > 0 && celebrados.every((c) => c.enTierra && c.porElSuelo < 15),
    celebrados.length
      ? celebrados
          .map((c) => `${c.sello} ${c.enTierra ? "en tierra" : "EN EL AIRE"} a ${c.porElSuelo.toFixed(1)} m/s`)
          .join(" · ") + loQueTapoLosSellos(vuelo.tapaSellos)
      : `ninguno celebrado; por celebrar: ${sellos?.porCelebrar?.join(", ") || "ninguno"}` + loQueTapoLosSellos(vuelo.tapaSellos),
    "una tarjeta y una voz en mitad de una maniobra enseñan que volar es el trámite entre premios",
  );
}

comprobarSiVolo(
  "y el vuelo termina contando lo que te llevás",
  vuelo.fin && vuelo.galones.length > 0,
  `${vuelo.galones.length} galones: ${vuelo.galones.join(", ") || "ninguno"}${vuelo.fin ? "" : " · sin pantalla de fin"}`,
  "un vuelo que termina sin decir que ha terminado deja mirando la pantalla",
);

/*
 * **Y que nadie se repita.**
 *
 * El banco ya apuntaba qué se oyó y cuántas veces, pero solo lo *imprimía*: un
 * número en un listado que nadie lee no impide nada. Y esa cuenta era la que
 * tenía la respuesta delante — «metélo, el tren» ocho veces en una misma
 * subida, de trescientos a novecientos metros, porque el aviso se rearmaba con
 * un reloj. Se descubrió mirando el listado a mano, y a mano no se mira todos
 * los días.
 *
 * Así que ahora falla. Un aviso que sale cinco veces en un vuelo es un aviso
 * que no se está escuchando: o la situación no ha cambiado entre una vez y la
 * siguiente —y entonces la segunda ya sobraba— o el rearme mira un número que
 * tiembla en vez de algo que pasa. Ver `seVuelveADecir` en `flight/tren.ts`.
 *
 * Solo la instructora: la torre y el otro tráfico repiten a propósito —cuatro
 * autorizaciones de aterrizaje son cuatro vueltas al circuito, y cada una es
 * un suceso distinto—, mientras que la instructora habla de lo que está
 * pasando ahora y lo que está pasando ahora no pasa cinco veces.
 */
{
  const dichas = (vuelo.todoLoDicho ?? {}).instructor ?? [];
  const cuenta = new Map();
  for (const c of dichas) cuenta.set(c, (cuenta.get(c) ?? 0) + 1);
  const pesadas = [...cuenta]
    .filter(([, n]) => n > MAS_DE_LA_CUENTA)
    .sort((a, b) => b[1] - a[1]);
  /*
   * **Y con las primeras veces y sus números**, que es lo que hace falta para
   * arreglarlo.
   *
   * Saber que algo se dijo trescientas veces no dice **dónde**. El registro de
   * cantos lleva la velocidad y la altura de cada uno, así que con las
   * primeras a la vista se ve en qué tramo del vuelo pasa: en la aproximación,
   * en el circuito o rodando. Sin esto se adivina, y adivinar costó cuatro
   * arreglos seguidos que movieron el número sin llevarlo a cero.
   */
  /*
   * Y se cuenta **por su cuenta**, sin cruzar los dos nombres: el recuento de
   * arriba usa la palabra de casa —«cien»— y el registro de cantos la de
   * cabina —«one hundred»—, así que casar uno con otro por texto no funciona.
   * Lo que interesa es lo mismo de todas formas: qué canto se repite y con qué
   * números salió las primeras veces.
   */
  const porCanto = new Map();
  for (const l of vuelo.cantados ?? []) {
    const k = String(l).split("→")[0].trim();
    if (!porCanto.has(k)) porCanto.set(k, []);
    porCanto.get(k).push(l);
  }
  const elQueMas = [...porCanto.entries()].sort(
    (a, b) => b[1].length - a[1].length,
  )[0];
  const conNumeros =
    pesadas.length && elQueMas && elQueMas[1].length > MAS_DE_LA_CUENTA
      ? elQueMas[1]
      : [];
  comprobar(
    "y la instructora no se repite",
    pesadas.length === 0,
    pesadas.length
      ? pesadas.map(([c, n]) => `${c} ×${n}`).join(", ") +
          (conNumeros.length
            ? `\n      las primeras:\n        ${conNumeros.slice(0, 8).join("\n        ")}`
            : "")
      : `${cuenta.size} frases distintas, ninguna más de ${MAS_DE_LA_CUENTA} veces`,
    "«me dice que meta el tren, luego que lo saque, luego que lo vuelva a meter, joder»",
  );
  /*
   * **Y en la pista, una vez cada cosa por toma.** «Salí de la pista, que
   * viene otro, una y otra vez: es una pesada.» Lo de arriba deja pasar hasta
   * cuatro; aquí, con una toma por vuelo, «frená» y «salí de la pista» se
   * dicen una vez como mucho. La que se deja volando por la toma larga no
   * cuenta, porque no dice «frená»: ver «y la toma que se deja volando no
   * dice “frená”», más abajo, y `flight/lo-dicho-en-la-pista.ts`.
   */
  const deLaPista = dichas.filter(
    (c) => c === "vuelo.aterrizado" || String(c).startsWith("vuelo.abandonando"),
  );
  const porClave = new Map();
  for (const c of deLaPista) porClave.set(c, (porClave.get(c) ?? 0) + 1);
  comprobarSiVolo(
    "y en la pista, «frená» y «salí de la pista» una vez por toma",
    [...porClave.values()].every((n) => n <= 1),
    porClave.size
      ? [...porClave].map(([c, n]) => `${c} ×${n}`).join(", ")
      : "ninguna de las dos",
    "«salí de la pista, que viene otro, una y otra vez: es una pesada»",
  );
}

/*
 * **La cuenta de la toma dice la verdad**, que era la queja entera:
 *
 * > «Lee 400-300-200 todo seguido cuando estoy lejos. Un buen rato después me
 * > dice 100 sin que cuadre con lo que realmente estoy haciendo… Y cuando estoy
 * > ya en tierra rodando y frenando me dice 5. ¿Cinco, qué?»
 *
 * Cuatro cosas, y las cuatro se miran con lo que marcaba el radioaltímetro en
 * el instante de cada número:
 *
 * - que cada número suene a su altura, con un quince por ciento o diez pies
 *   de margen —el mismo que se aplica la propia cuenta, `holguraDe`—;
 * - que ninguno suene con peso en las ruedas;
 * - que la cuenta no pase por la cola de ninguna boca, que es donde esperaba;
 * - y que una avioneta, que no lleva radioaltímetro que cante, no cante nada.
 */
const PIES_DE_LA_CUENTA = {
  "twenty five hundred": 2500,
  "one thousand": 1000,
  "five hundred": 500,
  "four hundred": 400,
  "three hundred": 300,
  "two hundred": 200,
  "one hundred": 100,
  fifty: 50,
  forty: 40,
  thirty: 30,
  twenty: 20,
  ten: 10,
};
const NUMERO_EN_UNA_BOCA =
  /\b(?:cuenta\.[a-z]+|cabina\.(?:twentyFiveHundred|oneThousand|fiveHundred|fourHundred|threeHundred|twoHundred|oneHundred|fifty|forty|thirty|twenty|ten|five))\b/;
{
  const oidas = vuelo.cuentaOida ?? [];
  const sonaron = oidas.filter((c) => c.como === "suena");
  const fuera = (c) => {
    const n = PIES_DE_LA_CUENTA[c.dice];
    return (
      n === undefined ||
      c.pies === null ||
      Math.abs(c.pies - n) > Math.max(0.15 * n, 10)
    );
  };
  const lista = oidas
    .map(
      (c) =>
        `${c.t}s ${c.dice} a ${c.pies ?? "—"} ft${c.enTierra ? " EN TIERRA" : ""}` +
        (c.como === "suena" ? "" : ` (${c.como})`),
    )
    .join(" · ");
  const conCaja = !!vuelo.avion?.avisosHablados;
  const enLaBoca = [
    ...(vuelo.habladas ?? []),
    ...Object.values(vuelo.todoLoDicho ?? {}).flat(),
  ].filter((h) => NUMERO_EN_UNA_BOCA.test(String(h)));
  if (!conCaja) {
    const deLaMaquina = (vuelo.maquina ?? []).filter((m) =>
      NUMERO_EN_UNA_BOCA.test(String(m)),
    );
    comprobar(
      "una avioneta no canta la cuenta",
      oidas.length === 0 && enLaBoca.length === 0 && deLaMaquina.length === 0,
      oidas.length || enLaBoca.length || deLaMaquina.length
        ? `sonó: ${[lista, ...enLaBoca, ...deLaMaquina].filter(Boolean).slice(0, 12).join(" · ")}`
        : `${vuelo.avion?.id ?? "?"} no lleva radioaltímetro que cante, y no se oyó ningún número`,
      "«el 400-300-200-100 lo dice la instructora de vuelo y me lo tiene que decir una voz de robot»",
    );
  } else if (vuelo.avion?.cuentaSoloSinIls && sonaron.length === 0) {
    /*
     * **El que solo canta sin ILS delante**, como el *five hundred* del TAWS
     * del JAZ 60 (AC 23-18, «during a non-precision approach»): en una toma con
     * la senda de un ILS no suena ninguno, y eso es lo que tiene que pasar. No
     * se da por medido; lo que sí suene se mide igual que en los demás.
     */
    resultados.push({
      nombre: "cada número de la cuenta suena a su altura",
      ok: true,
      sinMedir: true,
      detalle: `${vuelo.avion.id} solo canta su cuenta sin ILS delante, y no sonó ninguno${lista ? `: ${lista}` : ""}`,
      porque: "«un buen rato después me dice 100 sin que cuadre con lo que realmente estoy haciendo»",
    });
  } else {
    comprobarSiVolo(
      "cada número de la cuenta suena a su altura",
      sonaron.length > 0 && !sonaron.some(fuera),
      sonaron.length
        ? `${sonaron.filter(fuera).length} fuera de su altura de ${sonaron.length}: ${lista}`
        : `no sonó ningún número${lista ? `: ${lista}` : ""}`,
      "«un buen rato después me dice 100 sin que cuadre con lo que realmente estoy haciendo»",
    );
    /*
     * **Y solo los de su clase.** El JAZ 90 cantaba *four hundred* y *three
     * hundred*, que su clase no lleva: cada avión tiene su cuenta en la ficha,
     * `cuentaDeLaToma`, y la sonda dice cuál es.
     */
    const suya = vuelo.avion?.cuenta;
    const deOtro = Array.isArray(suya) ? sonaron.filter((c) => !suya.includes(c.dice)) : [];
    comprobar(
      "y solo los números de la cuenta de su avión",
      Array.isArray(suya) && deOtro.length === 0,
      !Array.isArray(suya)
        ? "la sonda no dice qué cuenta lleva este avión"
        : deOtro.length
          ? `de otra clase: ${deOtro.map((c) => `${c.t}s ${c.dice}`).join(" · ")}`
          : `${sonaron.length} números, todos de su cuenta (${suya.join(", ")})`,
      "«cada avión, como es ese avión»: un aviso sonoro solo en el avión que lo llevaría",
    );
    comprobarSiVolo(
      "y ningún número con peso en las ruedas",
      !sonaron.some((c) => c.enTierra),
      sonaron.some((c) => c.enTierra)
        ? sonaron
            .filter((c) => c.enTierra)
            .map((c) => `${c.t}s ${c.dice}`)
            .join(" · ")
        : `${sonaron.length} números, todos en el aire`,
      "«cuando estoy ya en tierra rodando y frenando me dice 5. ¿Cinco, qué?»",
    );
  }
  comprobar(
    "y la cuenta no espera en la cola de ninguna boca",
    enLaBoca.length === 0,
    enLaBoca.length
      ? enLaBoca.slice(0, 8).join(" · ")
      : "ningún número pasó por la instructora, la torre ni el otro avión",
    "«lee 400-300-200 todo seguido cuando estoy lejos»",
  );
}

/*
 * **Y en la final, lento y rápido no se dicen seguidos.**
 *
 * «Cuando voy al mínimo de velocidad bajando "bajás muy lento, metele gas", le
 * meto gas y "bajás muy rápido", pero si estoy tomando tierra ¿qué se supone
 * que tengo que hacer?» Un aviso de ir lento y uno de ir rápido —o de bajar de
 * golpe, que se oía igual— a menos de diez segundos son dos órdenes que se
 * contradicen, y quien las oye se queda sin saber qué tocar. Se mira en lo que
 * sonó de verdad, por las dos vías: la boca y la máquina.
 *
 * El *sink rate* de la caja no cuenta como «rápido»: lento y bajando de golpe
 * es un avión de verdad avisando de dos cosas ciertas a la vez, y detrás la
 * instructora explica la que se arregla con gas. Lo que no puede salir es su
 * «bajás muy de golpe: levantá la nariz» justo después de «metéle gas».
 */
{
  /*
   * Con los consejos de la bajada —ver `flight/consejo-de-la-bajada.ts`—, que
   * dicen la acción: más gas es de ir lento, y menos gas, frenar o levantar
   * la nariz por el *sink rate*, de ir rápido o bajar de golpe.
   */
  /*
   * Y los pasos del «¿y ahora qué?» que piden lo mismo —ver
   * `flight/siguiente-paso.ts`—: más gas es de ir lento; menos gas,
   * aerofrenos, la nariz que frena y los flaps, de ir rápido. Hoy suenan con
   * las grabadas de arriba; con su grabación, con éstas. Y el pitido de
   * precaución de los dos Boeing, que es su *airspeed low* sin voz (ADR 0027,
   * enmienda H10a).
   */
  const LENTO =
    /^(?:vuelo\.lentoYBajo|vuelo\.consejo\.masGas|cabina\.airspeedLow|tono\.pitidoDePrecaucion|vuelo\.paso\.acelerarGas)\b/;
  const RAPIDO =
    /^(?:vuelo\.rapido|vuelo\.pediFlaps|vuelo\.bajasRapido|cabina\.airspeed|tutor\.slow|vuelo\.consejo\.(?:menosGas|aerofrenos|narizArribaRitmo|narizArribaSuave)|vuelo\.paso\.(?:frenarGas|frenarAerofrenos|frenarNariz|flaps[123]))$/;
  const SEGUIDOS = 10;
  const oido = [];
  for (const h of vuelo.habladas ?? []) {
    const m = /^(-?[\d.]+)s (\S+)/.exec(String(h));
    if (m) oido.push({ t: +m[1], clave: m[2].split("@")[0].split("~")[0] });
  }
  for (const h of vuelo.maquina ?? []) {
    const m = /^(-?[\d.]+)s (\S+): sonó$/.exec(String(h));
    if (m) oido.push({ t: +m[1], clave: m[2] });
  }
  const lentos = oido.filter((x) => LENTO.test(x.clave));
  const rapidos = oido.filter((x) => RAPIDO.test(x.clave));
  const seguidos = [];
  for (const l of lentos)
    for (const r of rapidos)
      if (Math.abs(l.t - r.t) < SEGUIDOS)
        seguidos.push(`${l.t}s ${l.clave} y ${r.t}s ${r.clave}`);
  comprobar(
    "y en la final no se dice «lento» y «rápido» seguidos",
    seguidos.length === 0,
    seguidos.length
      ? seguidos.slice(0, 6).join(" · ")
      : `${lentos.length} de ir lento y ${rapidos.length} de ir rápido o bajar de golpe, ninguno a menos de ${SEGUIDOS} s del otro`,
    "«le meto gas y “bajás muy rápido”, pero si estoy tomando tierra ¿qué se supone que tengo que hacer?»",
  );
}

/*
 * **Y el «¿y ahora qué?»: cada escalón, un paso, y ninguno dos veces.**
 *
 * «Ni sabía a qué velocidad debería ir ahora», llegando a La Palma. Cada
 * escalón alcanzado dice el siguiente paso —ver `flight/siguiente-paso.ts`—,
 * y los de la salida —subir, el crucero, el punto de descenso, la velocidad
 * de subir— se viven una vez por tramo: si uno sale dos veces, la cadena ha
 * perdido la cuenta. Los de la llegada pueden volver tras una frustrada, que
 * es otra aproximación. Se apunta la lista entera, en orden, que es lo que
 * hace falta para ver si el orden es el de un vuelo de verdad.
 */
{
  const pasos = (vuelo.cantados ?? [])
    .map((c) => /^paso (\S+): (\S+)/.exec(String(c)))
    .filter(Boolean)
    .map((m) => `${m[1]}=${m[2]}`);
  const deLaSalida = pasos.filter((p) =>
    /^(?:subida|crucero|descenso|velocidad:[^=]*:salida)=/.test(p),
  );
  const repetidos = deLaSalida.filter((p, i) => deLaSalida.indexOf(p) !== i);
  const delGas = (vuelo.cantados ?? []).filter((c) => /^gas de la final/.test(String(c)));
  comprobar(
    "y el «¿y ahora qué?» dice cada escalón una vez",
    repetidos.length === 0,
    `${pasos.length ? pasos.join(" → ") : "ningún paso"}` +
      (delGas.length ? ` · ${delGas.join(" · ")}` : "") +
      (repetidos.length ? ` · repetidos: ${repetidos.join(", ")}` : ""),
    "«ni sabía a qué velocidad debería ir ahora»",
  );
}

/*
 * **Y en un vuelo normal no suena el avisador de pérdida.**
 *
 * El JAZ 90 cantaba «stall, stall» catorce veces en la final de Los Rodeos y
 * el banco lo daba por bueno, porque nada lo contaba. El avisador estaba bien
 * —sonaba al siete por ciento de la pérdida de los flaps que llevaba, como
 * uno de verdad—; lo que estaba mal era el piloto del banco, que llegaba a la
 * final limpio y la volaba por debajo de la Vref. Un piloto que vuela como
 * se vuela no lo oye nunca: si suena, algo de los dos se ha torcido, y cada
 * canto lleva al lado el ángulo, la carga y los flaps para saber cuál.
 */
{
  const cantos = (vuelo.cantados ?? []).filter((c) =>
    /^stall, stall→/.test(String(c)),
  );
  comprobar(
    "y en un vuelo normal no suena el avisador de pérdida",
    cantos.length === 0,
    cantos.length
      ? `${cantos.length}: ${cantos.slice(0, 4).join(" · ")}`
      : `ni una vez${TRAMO === "guyrami" ? " (en Guyrami no hay pérdida)" : ""}`,
    "«suena “stall, stall” entre 18 y 21 veces en la final»",
  );
}

/*
 * **Y cada cosa en su sitio: el aire en el aire y el suelo en el suelo.**
 *
 * Medido con este mismo volcado en Los Rodeos, con el JAZ 90: «thirty»,
 * **«frená»**, «twenty», «ten» —el «frená» a treinta pies, porque la máquina de
 * fases da el avión por aterrizado a doce metros del suelo— y después, ya
 * rodando, «quitá el gas», que había esperado en la cola detrás del «frená».
 * Pedir frenar en el aire y hablar del aire rodando es la misma avería que el
 * «cinco» ya en tierra de la queja.
 */
{
  const DEL_AIRE = /^vuelo\.(?:quitaElGas|yaPodesTocar)$/;
  const oido = [];
  for (const h of vuelo.habladas ?? []) {
    const m = /^(-?[\d.]+)s (\S+)/.exec(String(h));
    if (m) oido.push({ t: +m[1], clave: m[2].split("@")[0].split("~")[0] });
  }
  const frenas = oido.filter((x) => x.clave === "vuelo.aterrizado");
  const tarde = [];
  for (const f of frenas)
    for (const x of oido)
      if (DEL_AIRE.test(x.clave) && x.t > f.t && x.t - f.t < 15)
        tarde.push(`${f.t}s frená y ${x.t}s ${x.clave}`);
  const enElAire = [];
  for (const f of frenas)
    for (const c of vuelo.cuentaOida ?? [])
      if (c.como === "suena" && c.t > f.t && c.t - f.t < 10)
        enElAire.push(`${f.t}s frená y ${c.t}s ${c.dice} a ${c.pies} ft`);
  comprobar(
    "y «frená» suena en el suelo, y lo del aire no suena rodando",
    tarde.length === 0 && enElAire.length === 0,
    tarde.length || enElAire.length
      ? [...enElAire, ...tarde].slice(0, 6).join(" · ")
      : `${frenas.length} «frená», ninguno antes del último número ni antes de «quitá el gas» o «ya podés tocar»`,
    "«cuando estoy ya en tierra rodando y frenando me dice 5. ¿Cinco, qué?»",
  );
}

/*
 * **Y la toma que se deja volando no dice «frená».** Con la toma larga
 * propuesta, quien mete gas puede rozar la pista mientras los motores cogen
 * empuje —el *go-around after touchdown* del FCTM—, y el juego le decía
 * «frená» un segundo después de «así no, nos vamos al aire»: el 787 del banco
 * en La Palma, a 535 m, en la ronda de la tanda 32. Dos órdenes contrarias
 * para un suceso. Se mira entre la propuesta y la subida siguiente; sin una
 * toma así en el vuelo, no se midió. Ver `frenarSeCalla` en
 * `flight/toma-larga.ts`.
 */
{
  const oido = vuelo.vocesDeLaToma ?? [];
  const hitos = [];
  for (const h of vuelo.hitos ?? []) {
    const m = /^(-?[\d.]+)s → (\S+)/.exec(String(h));
    if (m) hitos.push({ t: +m[1], fase: m[2] });
  }
  // Ver `la-toma-que-se-deja-volando.mjs`: la ida al aire puede pasar por «abandonando».
  const { idas, rozando, porLaSalida, contrarias } = laTomaQueSeDejaVolando(oido, hitos);
  const nombre = "y la toma que se deja volando no dice «frená»";
  const porque = "«frená» y «nos vamos al aire», un segundo una detrás de otra";
  if (idas === 0)
    resultados.push({
      nombre,
      ok: true,
      sinMedir: true,
      detalle: "no se midió: en este vuelo nadie se fue al aire por la toma larga",
      porque,
    });
  else
    comprobar(
      nombre,
      contrarias.length === 0,
      contrarias.length
        ? contrarias.join(" · ")
        : `${idas} al aire por la toma larga (${rozando} rozando la pista${porLaSalida ? `, ${porLaSalida} pasando por «abandonando»` : ""}), sin «frená» antes de subir`,
      porque,
    );
  /*
   * Y con `OGA_TOMA_LARGA`, que la toma larga pedida se dio: sin ella, lo de
   * arriba no mide nada. Ver `TOMA_LARGA`.
   */
  if (TOMA_LARGA)
    comprobar(
      "OGA_TOMA_LARGA: la primera se pasa la zona y se va al aire",
      (vuelo.frustradasPorLaToma ?? 0) >= 1,
      `${vuelo.frustradasPorLaToma ?? 0} al aire por pasarse la zona · ${idas} con «así no, nos vamos al aire» · ${rozando} rozando la pista`,
      "la ida al aire por toma larga, volada en el navegador",
    );
  /*
   * **Y si roza la pista al irse, acelera y sube** (H116): con el tope de
   * rodaje de Guyrami y Tukã, el gas tiene que soltarse con «nos vamos al
   * aire» (0e210ea9). Sin roce, no se midió.
   */
  if (TOMA_LARGA && vuelo.idaPorLaToma) {
    const i = vuelo.idaPorLaToma;
    const dicho =
      `se fue a los ${i.t} s, ${i.pasado} m pasado el umbral, con las ruedas a ${i.ruedas} m y ${i.nudos} kt; ` +
      (i.rozo
        ? `rozó a los ${i.rozo.t} s, a ${i.rozo.pasado} m, a ${i.rozo.nudos} kt con el gas a ${i.rozo.gas}; después hasta ${i.masNudos} kt y ${i.masAlto} m`
        : `sin rozar; subió a ${i.masAlto} m en veinte segundos`);
    if (!i.rozo)
      resultados.push({
        nombre: "y si roza al irse por la toma larga, acelera y sube",
        ok: true,
        sinMedir: true,
        detalle: `no se midió: ${dicho}`,
        porque: "el tope de rodaje con «nos vamos al aire» después de tocar",
      });
    else
      comprobar(
        "y si roza al irse por la toma larga, acelera y sube",
        i.masNudos > i.rozo.nudos && i.masAlto > 30,
        dicho,
        "el tope de rodaje con «nos vamos al aire» después de tocar",
      );
  }
}

/*
 * **Y si se iba a otro campo, que se llegó a él y se acabó en él.** Todo lo de
 * arriba —la raya, el coche, el señalero, el rodaje— vale solo si se midió
 * allí; un vuelo que se queda en casa lo pasaría en verde sin haber cruzado.
 */
if (DESTINO) {
  const d = vuelo.destino ?? {};
  comprobar(
    "se aterriza y se aparca en el otro campo",
    d.llego === DESTINO && d.acabo === DESTINO,
    `pedido ${DESTINO} · se cruzó a ${d.llego ?? "ninguno"} · se acabó en ${d.acabo ?? "?"}`,
    "«aterricé en Tenerife Norte y no había nadie esperando, ni coche ni señor con señales ni línea verde»",
  );

  /*
   * **Y allí todo es de allí.** Lo de arriba mide que se llegó y se aparcó;
   * esto, que lo que el juego enseña al llegar —el aviso de terreno, la
   * torre, la aguja, el cuaderno y el tráfico— habla del campo en el que se
   * está y no del de casa. Cada una de estas cosas miraba el de casa.
   */
  const a = vuelo.alli ?? {};
  comprobar(
    "y en la final de allí no salta el aviso de terreno",
    vuelo.terrenoEnFinalAlli === 0,
    vuelo.terrenoEnFinalAlli
      ? `saltó ${vuelo.terrenoEnFinalAlli} veces con la fase en final`
      : "no saltó ninguna vez con la fase en final",
    "«terrain, pull up» a ciento veinte metros en una final bien volada a Los Rodeos",
  );
  const cifras = String(a.cabecera ?? "")
    .replace(/[^0-9]/g, "")
    .split("")
    .map((c) => `cifra.${c}`)
    .join("-");
  const conOtraPista = (a.clearedLand ?? []).filter(
    (h) => !cifras || !h.endsWith(cifras),
  );
  /*
   * **Y con alguna autorización que mirar.** Con cero pasaba en verde: ni una
   * pista mal nombrada entre ninguna. En un campo con torre se aterriza con
   * la tuya, así que al menos esa tiene que haber sonado; en uno sin torre
   * no hay nada que nombrar y se dice.
   */
  const autorizacionesAlli = (a.clearedLand ?? []).length;
  /*
   * **Y en los peldaños sin fraseología, tu permiso no nombra pista.** Va en
   * castellano, «podés aterrizar», como la verde del despegue: el «cleared to
   * land» con su pista es de Taguató para arriba. Así que abajo la tuya no
   * cuenta aquí, y si nadie más fue autorizado mientras llegabas no hay pista
   * nombrada que mirar: se dice, sin aprobarlo ni suspenderlo. Que la torre
   * de allí te autorizó lo mide la comprobación de después.
   */
  const soloEnCasa =
    !conFraseologia &&
    autorizacionesAlli === 0 &&
    (vuelo.tusAutorizaciones ?? []).some(
      (x) => x.alli && (x.dice === "aterrizar" || x.dice === "afisLibreEnFinal"),
    );
  if (soloEnCasa)
    resultados.push({
      nombre: "y la torre de allí nombra su pista",
      ok: true,
      sinMedir: true,
      detalle: `pista ${a.cabecera} · tu permiso fue en castellano, que no nombra pista, y no se oyó autorizar a nadie más allí`,
      porque: "«runway zero three left, cleared to land» llegando por la 12 de Los Rodeos",
    });
  else if (a.conFrecuencia === false)
    resultados.push({
      nombre: "y la torre de allí nombra su pista",
      ok: autorizacionesAlli === 0,
      sinMedir: autorizacionesAlli === 0,
      detalle: autorizacionesAlli
        ? `campo sin torre, y se oyeron ${autorizacionesAlli} autorizaciones`
        : "campo sin torre: no hay torre que nombre nada",
      porque: "«runway zero three left, cleared to land» llegando por la 12 de Los Rodeos",
    });
  else
    comprobar(
      "y la torre de allí nombra su pista",
      !!cifras && autorizacionesAlli > 0 && conOtraPista.length === 0,
      !cifras
        ? "no se supo la cabecera de allí"
        : !autorizacionesAlli
          ? vuelo.aterrizaConAfis
            ? `pista ${a.cabecera} · AFIS, y no se oyó allí ningún «runway free» ni «runway in use», ni el tuyo`
            : `pista ${a.cabecera} · no se oyó allí ningún «cleared to land», ni el tuyo`
          : conOtraPista.length
            ? `pista ${a.cabecera}, y dijo: ${conOtraPista.slice(0, 3).join(" · ")}`
            : `pista ${a.cabecera} · ${autorizacionesAlli} autorizaciones, todas con ella`,
      "«runway zero three left, cleared to land» llegando por la 12 de Los Rodeos",
    );
  /*
   * **Y la tuya entre ellas.** Allí se aterriza con permiso de allí.
   */
  if (a.conFrecuencia !== false && !vuelo.aterrizaConAfis) {
    const tuyasAlli = (vuelo.tusAutorizaciones ?? []).filter((x) => x.alli);
    comprobar(
      "y allí te autoriza a ti a aterrizar",
      tuyasAlli.length > 0,
      tuyasAlli.length
        ? tuyasAlli.map((x) => `${x.t} s en «${x.fase}» ${x.dice}`).join(" · ")
        : "no sonó tu «cleared to land» en el campo de llegada",
      "se aterrizaba en el campo de llegada sin que nada comprobara que la torre de allí te autorizaba",
    );
  } else if (vuelo.aterrizaConAfis) {
    /*
     * **Y un AFIS no autoriza: informa.** Allí lo que tiene que sonar es que
     * la pista está libre, a vos y en final; y lo que no puede sonar ni verse
     * es una autorización: ni un «cleared», ni un «hold short», ni una
     * lámpara verde o roja, a nadie. Pilar no tiene torre, tiene «PILAR AFIS».
     */
    const tuyasAlli = (vuelo.tusAutorizaciones ?? []).filter((x) => x.alli);
    comprobar(
      "y allí el AFIS te dice que la pista está libre",
      tuyasAlli.length > 0,
      tuyasAlli.length
        ? tuyasAlli.map((x) => `${x.t} s en «${x.fase}» ${x.dice}`).join(" · ")
        : "no sonó tu «pista libre» en el campo de llegada",
      "en Pilar, que es un AFIS, «cleared to land» y lámpara verde, como si hubiera torre",
    );
    comprobar(
      "y un AFIS no da permisos ni enciende la lámpara",
      (vuelo.ordenesEnUnAfis ?? []).length === 0 && (vuelo.lamparaEnUnAfis ?? 0) === 0,
      (vuelo.ordenesEnUnAfis ?? []).length || vuelo.lamparaEnUnAfis
        ? `se oyó: ${(vuelo.ordenesEnUnAfis ?? []).slice(0, 4).join(" · ") || "nada"} · lámpara encendida ${vuelo.lamparaEnUnAfis ?? 0} muestras`
        : "ni órdenes ni lámpara: informa y decidís vos",
      "en Pilar, que es un AFIS, «cleared to land» y lámpara verde, como si hubiera torre",
    );
  }
  const metros = a.aguja?.metros ?? NaN;
  comprobarSinMision(
    "y en tierra allí la aguja señala su pista",
    Number.isFinite(metros) && metros < 10000,
    Number.isFinite(metros)
      ? `señala a ${(metros / 1000).toFixed(1)} km`
      : "la aguja no dijo nada",
    "rodando en Los Rodeos, la aguja apuntaba a la pista de Gando, a ciento trece kilómetros",
  );
  comprobar(
    "y el aeródromo de allí se apunta como visitado",
    !!a.oaci && (a.aerodromos ?? []).includes(a.oaci),
    `cuaderno: ${JSON.stringify(a.aerodromos ?? [])} · allí: ${a.oaci}`,
    "aterrizar en Los Rodeos apuntaba Gran Canaria en «aeródromos visitados»",
  );
  /*
   * **Y visto de verdad.** Mirado una vez al final, sin nadie en el circuito
   * en ese instante, esto pasaba solo. Ahora se muestrea mientras se está
   * allí, y sin ninguna muestra no dice que sí: dice que no lo pudo ver.
   *
   * **Y en un campo sin frecuencia, lo que hay que ver es que no hay nadie.**
   * Yvytu Rape es una pista privada: allí no se pone tráfico a propósito, así
   * que «no se vio a nadie» no era no poder comprobarlo —era la respuesta
   * buena— y se contaba como fallo. El banco de Pettirossi a Yvytu Rape salía
   * siempre en rojo, y el día que fallara algo de verdad ahí no se habría
   * visto. Lo que se pide allí es lo que tiene que pasar: ni tráfico dibujado
   * ni frecuencia oída, ni la de allí —que no hay— ni la del campo de salida.
   *
   * Con frecuencia y sin nadie visto, en cambio, no se dice ni que sí ni que
   * no: se dice que no se midió, que es la verdad. Salvo que se oyera a
   * alguien allí sin verlo, que es justo lo que esto mira.
   */
  if (a.conFrecuencia === false)
    comprobar(
      "y en un campo sin frecuencia, ni se oye ni se ve a nadie",
      (a.traficoVisto ?? 0) === 0 && (a.frecuenciaOidaCuantas ?? 0) === 0,
      (a.traficoVisto ?? 0) || (a.frecuenciaOidaCuantas ?? 0)
        ? `${a.traficoVisto ?? 0} muestras de tráfico; se oyó: ${(a.frecuenciaOida ?? []).join(" · ") || "nada"}`
        : "pista privada: nadie en el circuito y nadie en la radio",
      "llegando a Yvytu Rape se oía y se veía el tráfico de Asunción",
    );
  /*
   * **Y en uno con torre, sin nadie oído ni visto, no es «sin medir»: es
   * fallo.** Allí tiene que haber frecuencia —el tráfico de allí, la torre
   * hablándole—, y un aeropuerto con torre donde en todo lo que dura llegar,
   * aterrizar y aparcar no suena nadie es una frecuencia que no se montó.
   */
  /*
   * **Salvo que el silencio sea la torre reteniendo a alguien** (266): en un
   * campo de una sola salida el que va a salir no rueda mientras aterrizas y
   * dejas la pista, y en lo que dura la llegada puede no decir nada nadie.
   * Eso es una frecuencia montada y callada a propósito: no se pudo medir lo
   * que se oye, y se dice así.
   */
  else if (
    (a.traficoVisto ?? 0) === 0 &&
    (a.frecuenciaOidaCuantas ?? 0) === 0 &&
    vuelo.retuvoAlli
  )
    resultados.push({
      nombre: "y el tráfico que se oye vuela allí",
      ok: true,
      sinMedir: true,
      detalle: `no se midió: la torre retuvo allí a quien iba a salir (${Math.round(vuelo.retencionMasLarga ?? 0)} s) y nadie más habló`,
      porque: "en Los Rodeos se oía el circuito de Gando, con los aviones a ciento trece kilómetros",
    });
  else if ((a.traficoVisto ?? 0) === 0 && (a.frecuenciaOidaCuantas ?? 0) === 0)
    comprobar(
      "y el tráfico que se oye vuela allí",
      false,
      "campo con torre, y allí no se oyó ni se vio a nadie",
      "en Los Rodeos se oía el circuito de Gando, con los aviones a ciento trece kilómetros",
    );
  else
    comprobar(
      "y el tráfico que se oye vuela allí",
      (a.traficoVisto ?? 0) > 0 && (a.traficoMasLejos ?? Infinity) < 20000,
      (a.traficoVisto ?? 0) > 0
        ? `${a.traficoVisto} muestras; el más lejos, a ${a.traficoMasLejos} m de la pista de allí`
        : `se oyó a ${a.frecuenciaOidaCuantas} y no se vio a nadie: ${(a.frecuenciaOida ?? []).slice(0, 3).join(" · ")}`,
      "en Los Rodeos se oía el circuito de Gando, con los aviones a ciento trece kilómetros",
    );

  /*
   * **Y al volver a arrancar allí, el tramo de vuelta.** Ver `deVuelta`.
   */
  const v = vuelo.deVuelta ?? {};
  comprobar(
    "y al volver a arrancar allí, la ruta es la de vuelta",
    v.ruta?.salida === DESTINO && v.ruta?.destino === ESCENARIO && (v.raya ?? 0) > 1,
    v.ruta
      ? `${v.ruta.salida} → ${v.ruta.destino} · raya de ${v.raya} puntos · fase ${v.fase}`
      : "no se llegó a arrancar",
    "arrancar en Los Rodeos después de apagar dejaba el juego en «en el puesto», sin raya ni autorización",
  );
  comprobar(
    "y sale con el depósito lleno para volver",
    Number.isFinite(v.kilos) &&
      Number.isFinite(v.carga) &&
      Math.abs(v.kilos - v.carga) < 0.5,
    Number.isFinite(v.kilos)
      ? `${v.kilos?.toFixed(1)} kg · el tramo pide ${v.carga?.toFixed(1)} kg · al apagar había ${v.kilosAlApagar?.toFixed(1)} kg`
      : "no se leyó el depósito",
    "de vuelta en casa se arrancaba hacia Los Rodeos con el depósito de un circuito",
  );
  /*
   * **Y con el tráfico de allí, empezando**: el que se vio al llegar no se queda dibujado
   * con una frecuencia que ya no lo nombra (H23b). Sin tráfico al apagar no hay nada que
   * mirar, y se dice.
   */
  const seQuedan = (v.traficoAlApagar ?? []).filter((m) => (v.trafico ?? []).includes(m));
  comprobar(
    "y el tráfico de la llegada no se queda en el tramo nuevo",
    Array.isArray(v.trafico) && seQuedan.length === 0,
    !Array.isArray(v.trafico)
      ? "no se leyó el tráfico"
      : (v.traficoAlApagar ?? []).length === 0
        ? "al apagar no había nadie dibujado: nada que mirar"
        : seQuedan.length
          ? `siguen dibujados ${seQuedan.join(", ")}`
          : `al apagar ${v.traficoAlApagar.join(", ")}; al arrancar, ${v.trafico.join(", ") || "nadie todavía"}`,
    "otro tramo reiniciaba la torre y dejaba dibujado el tráfico que se vio al llegar",
  );
  comprobar(
    "y el coche del sígame vuelve a guiar",
    v.apartado === false,
    v.apartado === false ? "en marcha, delante" : `apartado: ${v.apartado}`,
    "el coche seguía apartado a once metros de la raya, donde lo dejó la llegada",
  );
  const alDeSalida = v.alUmbral ?? NaN;
  const agujaA = v.aguja?.metros ?? NaN;
  comprobarSinMision(
    "y volviéndose a medio camino, la aguja señala el campo de salida",
    Number.isFinite(agujaA) &&
      Number.isFinite(alDeSalida) &&
      v.enElSuelo === false &&
      Math.abs(agujaA - alDeSalida) < 1500,
    Number.isFinite(agujaA)
      ? `señala a ${(agujaA / 1000).toFixed(1)} km (${v.aguja?.por ?? "?"}) · el umbral de ${DESTINO} está a ${(alDeSalida / 1000).toFixed(1)} km` +
          (v.enElSuelo ? " · ¡y el avión acabó en el suelo, no volando!" : "")
      : "la aguja no dijo nada",
    "decidiendo volver al sesenta por ciento, la aguja señalaba la otra isla, a la espalda",
  );
}

/*
 * **Y el mar de Canarias, solo en Canarias.**
 *
 * Los barcos entre islas y los turbohélices que las unen existen allí y en
 * ningún otro sitio: un ferri en el Paraná de Asunción enseñaría algo falso.
 * Aquí se mira que estén donde tocan y que falten donde no, que es lo único
 * que un vuelo entero puede decir de ellos; cómo se ven lo dice
 * `ver-mar-y-cielo.mjs`.
 */
{
  const mar = await page
    .evaluate(() => {
      const o = globalThis.__oga.escenario().aerodrome?.origin;
      const canarias =
        !!o && o.lat > 27.4 && o.lat < 29.6 && o.lon > -18.3 && o.lon < -13.2;
      const b = globalThis.__oga.barcos();
      const i = globalThis.__oga.islenos();
      return { canarias, barcos: b.hay, lista: b.lista.length, islenos: i.hay };
    })
    .catch(() => null);
  comprobar(
    "y los barcos y los turbohélices de las islas, solo en Canarias",
    mar !== null &&
      mar.barcos === mar.canarias &&
      mar.islenos === mar.canarias,
    mar === null
      ? "no se pudo preguntar"
      : mar.canarias
        ? `en Canarias: ${mar.lista} barcos en sus líneas y el tráfico de las islas ${mar.islenos ? "puesto" : "sin poner"}`
        : `fuera de Canarias: ${mar.barcos ? "hay barcos" : "sin barcos"} y ${mar.islenos ? "hay turbohélices" : "sin turbohélices"}`,
    "un escenario sin mar entre islas dibujaba barcos, o uno de Canarias no los tenía",
  );
}

// ── El informe ────────────────────────────────────────────────────────────

/*
 * **Y con qué tiempo se voló.**
 *
 * Es lo único que cambia de una pasada a la siguiente: el relieve, el avión y
 * el piloto del banco son los mismos. Así que cuando dos pasadas del mismo
 * comando dan resultados distintos —y pasa— lo primero que hay que poder
 * comparar es esto, y hasta hoy no se imprimía. Se perdieron dos
 * investigaciones por no tenerlo delante.
 */
const queTiempoHizo = vuelo.meteo
  ? ` · viento ${String(Math.round(vuelo.meteo.vientoDe ?? 0)).padStart(3, "0")}/${Math.round(vuelo.meteo.vientoKt ?? 0)} kt` +
    (vuelo.meteo.techoM ? ` · techo ${Math.round(vuelo.meteo.techoM)} m` : "") +
    (vuelo.meteo.temp != null ? ` · ${Math.round(vuelo.meteo.temp)} °C` : "")
  : "";
if (vuelo.subida?.length)
  console.log("\n  la subida:\n" + vuelo.subida.map((l) => "    " + l).join("\n"));
if (process.env.OGA_TRAZA_FINAL && vuelo.trazaDeLaFinal?.length)
  console.log("\n  la final:\n" + vuelo.trazaDeLaFinal.map((l) => "    " + l).join("\n"));
// Cada orden de irse al aire, con su porqué. Ver `ordenesDeIrse`.
console.log(
  `\n  órdenes de irse al aire: ${vuelo.ordenesDeIrse?.length ?? 0}` +
    (BAMBOLEO.length ? ` · bamboleo ±${BAMBOLEO[0]} m cada ${BAMBOLEO[1] ?? 30} s` : ""),
);
for (const r of vuelo.ordenesDeIrse ?? []) console.log(`    ${JSON.stringify(r)}`);
// Y quién entró en la pista mientras volábamos, con dónde estábamos.
if (vuelo.ordenesDeIrse?.length)
  for (const e of vuelo.entradasEnLaPista ?? []) console.log(`    en la pista: ${JSON.stringify(e)}`);
{
  const f = vuelo.laFinalDeAlli ?? {};
  console.log(
    `  la final de la torre allí: ${f.salidas?.length ?? "?"} salida(s) en el aire ${JSON.stringify(f.salidas ?? [])}` +
      ` · subida máxima sobre lo más bajo ${f.subidaMaxima ?? "?"} m` +
      ` · permisos dados ${f.permisosAlCruzar ?? "?"} → ${f.permisosAlTocar ?? "?"}` +
      ` · al tocar ${JSON.stringify(f.alTocar ?? null)}`,
  );
}

console.log(
  `\n  vuelo entero · ${ESCENARIO}${DESTINO ? ` → ${DESTINO}` : ""} · ${TRAMO} · reloj ×${vuelo.veces}` +
    ` · arrancó en ${tardoEnArrancar.toFixed(1)} s` +
    ` · ${vuelo.vueltas} muestras en ${vuelo.segundos.toFixed(0)} s de vuelo` +
    queTiempoHizo +
    "\n",
);
let fallos = 0;
for (const r of resultados) {
  if (!r.ok) fallos++;
  console.log(
    `  ${r.sinMedir ? "·" : r.ok ? "✓" : "✗"} ${r.nombre}  —  ${r.detalle}`,
  );
  if (!r.ok) console.log(`      volvió: ${r.porque}`);
}
if (errores.length) {
  fallos++;
  console.log(`\n  ✗ errores en la consola: ${errores[0]}`);
}
if (vuelo.trazaTrasIrse?.length) {
  console.log("\n  el circuito de después de irse al aire por la toma, cada veinte pasos:");
  for (const l of vuelo.trazaTrasIrse) console.log(`    ${l}`);
}
if (fallos) {
  if (vuelo.carrera?.length) {
    console.log("\n  la carrera de despegue:");
    for (const l of vuelo.carrera) console.log(`    ${l}`);
  }
  if (vuelo.hitos?.length) {
    console.log("\n  por dónde fue el vuelo:");
    for (const h of vuelo.hitos) console.log(`    ${h}`);
  }
  if (idaRodando > topeDeIda && vuelo.trazaIda?.length) {
    console.log(`\n  el rodaje de ida, que el juego pide en ${vuelo.idaComoPideElJuego} s:`);
    for (const r of vuelo.trazaIda)
      console.log(
        `    ${r.t}s ${r.v} m/s, pide ${r.quiere}` +
          (r.detras ? ` · detrás de ${r.detras}` : "") +
          (r.corta !== null ? ` · la raya se corta a ${Math.round(r.corta)} m, va por ${r.va}` : "") +
          ` · ${r.fase} en ${r.x},${r.z}`,
      );
  }
  if ((vuelo.rojaMasLarga ?? 0) >= rojaPermitida && vuelo.trazaRoja?.length) {
    console.log("\n  la roja, cada cinco segundos:");
    for (const r of vuelo.trazaRoja)
      console.log(`    ${r.t}s ${r.por}${r.ocupan ? ` · ocupan: ${r.ocupan}` : ""}${r.mira ? ` · ${r.mira}` : ""}${r.quien ? ` · ${r.quien}` : ""}${r.llegan ? ` · llegan: ${r.llegan}` : ""}${r.salen ? ` · salen: ${r.salen}` : ""}`);
  }
  if (vuelo.vocesEnFinal?.length) {
    console.log("\n  lo que sonó bajando hacia la pista:");
    for (const v of vuelo.vocesEnFinal) console.log(`    ${v}`);
  }
  if (vuelo.vueltaPedida?.length) {
    console.log("\n  la vuelta que pidió la torre por tu salida:");
    for (const v of vuelo.vueltaPedida) console.log(`    ${v}`);
  }
  console.log("\n  últimos instantes del vuelo:");
  for (const l of vuelo.linea) console.log(`    ${l}`);
}
/*
 * ── **Y qué se oyó, y cuántas veces** ──
 *
 * El pack de la instructora tiene ciento cinco frases distintas y quien juega
 * decía oír siempre las mismas cuatro: «hay un montón de sonidos y yo solo le
 * oigo decir siempre las mismas cuatro cosas». No había forma de contestar a
 * eso sin volar y apuntar a mano, que es justo lo que este banco ya hace.
 *
 * Así que lo cuenta: por boca, qué dijo y cuántas veces, ordenado por lo más
 * repetido. Una voz que dice cuatro cosas cincuenta veces y una que dice
 * cuarenta una vez cada una son dos juegos distintos, y hasta hoy se veían
 * igual desde fuera.
 */
{
  const bocas = vuelo.todoLoDicho ?? {};
  const nombres = Object.keys(bocas).filter((b) => (bocas[b] ?? []).length);
  if (nombres.length) {
    console.log("\n  lo que se oyó en el vuelo:\n");
    for (const boca of nombres) {
      const cuenta = new Map();
      for (const c of bocas[boca]) cuenta.set(c, (cuenta.get(c) ?? 0) + 1);
      const orden = [...cuenta].sort((a, b) => b[1] - a[1]);
      console.log(
        `  ${boca}: ${bocas[boca].length} frases · ${cuenta.size} distintas`,
      );
      for (const [c, n] of orden)
        console.log(`      ${String(n).padStart(3)} ×  ${c}`);
    }
  }
}

/*
 * **Y la megafonía en orden, con su hora**: el guion de la cabina tal como
 * sonó, y lo que contó la comandante en el crucero, con la altura a la que lo
 * pidió. Es el registro de lo que dice Jazlyn en el vuelo.
 */
if ((vuelo.megafonia ?? []).length) {
  console.log("\n  la megafonía, en orden:\n");
  for (const l of vuelo.megafonia) console.log(`      ${l}`);
}
if ((vuelo.momentosDeCrucero ?? []).length) {
  console.log("\n  lo que contó la comandante en el crucero:\n");
  for (const m of vuelo.momentosDeCrucero)
    console.log(`      ${m.t.toFixed(1)} s · ${m.altura} m · ${m.momento} · ${m.clave}`);
}
// Y los porqués de la instructora: cuándo tocó y cuándo se contó cada uno (H191).
if ((vuelo.porques ?? []).length) {
  console.log("\n  los porqués de la instructora (cabina estéril, nudos y platos):\n");
  for (const p of vuelo.porques)
    console.log(`      ${p.t.toFixed(1)} s · ${p.altura} m · ${p.porque} · ${p.que}`);
}

// Y las fases de la llegada, en orden. Ver `cambiosDeFase`.
if ((vuelo.cambiosDeFase ?? []).length) {
  console.log("\n  las fases desde que se tocó tierra:\n");
  for (const c of vuelo.cambiosDeFase) console.log(`      ${c}`);
}

/*
 * **Y lo que se bajó de ortofoto por teselas** en el vuelo entero, que es lo
 * que pesa volar en un teléfono con datos. Ver `world/teselas-de-ortofoto.ts`.
 */
{
  const t = await page
    .evaluate(() => globalThis.__oga.teselas?.() ?? null)
    .catch(() => null);
  if (t)
    console.log(
      `\n  teselas de ortofoto: ${t.bajadas} bajadas · ${(t.bytes / 1048576).toFixed(1)} MB · ` +
        `${t.puestas}/${t.capas} en la tarjeta · ${t.fallos} fallos`,
    );
}

/*
 * **Y los modos 3, 4 y 5 del avisador**, si sonaron: en un vuelo normal no
 * tienen por qué —ni se pierde altura después de despegar, ni se va bajo sin
 * el tren o los flaps, ni por debajo de la senda—, y cada uno que salga se lee
 * aquí con su línea. Ver `flight/modos-3-y-5.ts` y `flight/modo-4.ts`.
 */
{
  const modos = await page
    .evaluate(() =>
      (globalThis.__oga.cantados?.() ?? []).filter((c) => /^(don't sink|glideslope|too low (gear|flaps|terrain))/.test(c)),
    )
    .catch(() => []);
  console.log(`\n  modos 3, 4 y 5 del avisador: ${modos.length ? modos.join(" | ") : "ninguno"}`);
}

/*
 * **Y la misión, si se pidió**: por dónde acabó, lo que se dijo de ella y lo
 * que le pasó a la carga, y cómo quedó dibujada en el HUD —el estado, los
 * copos de la nevera y los minutos si el peldaño los lleva—. El frío de la
 * nevera solo cuenta el tiempo que se vuela: sin `OGA_RUTA`, el trayecto se
 * salta y el reloj apenas se mueve. Ver `missions/nevera.ts`.
 */
if (MISION) {
  const m = await page
    .evaluate(() => {
      const o = globalThis.__oga;
      const carga = document.querySelector('[data-hud="carga"]');
      return {
        mision: o.mision?.() ?? null,
        nevera: (o.cantados?.() ?? []).filter((c) => c.startsWith("nevera:")),
        carga: carga && !carga.hidden
          ? {
              estado: carga.dataset.estado ?? null,
              copos: carga.querySelectorAll(".carga__copo").length,
              idos: carga.querySelectorAll(".carga__copo-ido").length,
              minutos: carga.querySelector(".carga__minutos")?.textContent ?? null,
            }
          : null,
      };
    })
    .catch(() => null);
  if (m?.mision) {
    const { mision: x } = m;
    console.log(
      `\n  la misión ${x.id}: ${x.hechos} de ${x.total}${x.terminada ? ", cumplida" : ""}` +
        (m.nevera.length ? ` · ${m.nevera.join(" · ")}` : "") +
        (m.carga
          ? ` · en el HUD: ${m.carga.estado}, ${m.carga.copos} copos y ${m.carga.idos} idos` +
            (m.carga.minutos ? `, ${m.carga.minutos}` : "")
          : ""),
    );
    for (const d of x.dicho) console.log(`      ${d.cuando} s  ${d.quien}: ${d.que}`);
  } else console.log(`\n  la misión ${MISION}: no está activa al acabar`);
}

const sinMedir = resultados.filter((r) => r.sinMedir).length;
console.log(
  `\n  ${resultados.length - fallos - sinMedir} de ${resultados.length - sinMedir} comprobaciones` +
    (sinMedir ? ` · ${sinMedir} sin medir` : "") +
    "\n",
);

await navegador.close();
await server.close();
process.exit(fallos ? 1 : 0);

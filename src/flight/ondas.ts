/**
 * **Las ondas de montaña**: el aire estable que el viento pasa por encima de
 * un monte ancho no se queda quieto a sotavento, sino que sube y baja en una
 * onda que se levanta hasta muy por encima de la cima y se tumba hacia
 * barlovento al subir. Es lo que vuelan los veleros a sotavento de la sierra,
 * y lo que menea a un avión de línea a once mil metros encima de una
 * cordillera (#35).
 *
 * ## La cuenta
 *
 * La teoría lineal del flujo estratificado sobre el relieve, en tres
 * dimensiones y por la transformada de Fourier del relieve (Smith, «Linear
 * theory of stratified hydrostatic flow past an isolated mountain», *Tellus*
 * 32, 1980; la forma no hidrostática, con la misma relación de dispersión, en
 * Smith y Barstad, «A linear theory of orographic precipitation», *J. Atmos.
 * Sci.* 61, 2004). Cada ondulación del suelo de números de onda `(k, l)`
 * desplaza las líneas de corriente a la altura `z` como
 *
 *     η̂(k, l, z) = ĥ(k, l)·e^{i·m·z},   m² = K²·(N²/σ² − 1),
 *
 * con `K² = k² + l²` y `σ = U·k + V·l` la frecuencia con la que el viento
 * `(U, V)` pasa por encima de esa ondulación. Una sola cuenta da los dos
 * comportamientos:
 *
 * - **Donde `N² > σ²`, la onda sube**: `m` es real y la ondulación no se
 *   apaga con la altura. El signo es el de `σ` —la condición de radiación: la
 *   energía va hacia arriba, no baja del cielo—, y con él las crestas de la
 *   onda **se tumban hacia barlovento** al subir, como dicen el *Glider Flying
 *   Handbook* de la FAA (FAA-H-8083-13A, cap. 9: «mountain wave lift sometimes
 *   tilts upwind with height») y el *Aviation Weather Handbook*
 *   (FAA-H-8083-28, 16.2.3).
 * - **Donde `N² < σ²`, se apaga**: `m` es imaginario, `e^{i·m·z}` decae, y con
 *   `N = 0` decae como `e^{−K·z}`, que es exactamente el flujo potencial del
 *   viento de ladera (`flight/ladera.ts`).
 *
 * Lo que sube el aire es `ŵ = i·σ·η̂`: el viento por la pendiente de las
 * líneas de corriente. A ras de suelo es `U·∇h` con cualquier `N`, la misma
 * condición de contorno de la ladera.
 *
 * ## Lo que sube la línea de corriente
 *
 * Y se guarda también `η`, **entera** (H254): cuánto ha subido sobre el nivel
 * al que venía el aire que está a cada altura. Es lo que lo enfría y hace la
 * nube de la onda (`world/lenticulares.ts`), y lo que pedirán los rotores. No
 * es la diferencia con la cuenta sin estabilidad, como `w`: ninguna otra
 * parte del juego pone una `η`. Con `N = 0` se queda a cero —sin aire estable
 * no hay onda ni nube de onda— y en el nivel del agua es el relieve que asoma
 * por encima de la base. Lo medio del relieve, el número de onda cero, no
 * tiene `σ`: sube como `cos(N·z/U)`, el límite de las ondulaciones largas a lo
 * largo del viento, y las demás con `σ = 0` no suben nada. La prueba la
 * compara con la `η` de Queney; lo que queda es la cresta fundida al borde de
 * la rejilla, que pesa más en `η` que en `w` porque `η` no lleva el `σ` que
 * apaga lo largo, y se parte por dos cada vez que la rejilla se dobla.
 *
 * Comprobado contra la solución de Queney («The problem of air flow over
 * mountains», *BAMS* 29, 1948; la resume Smith, «The influence of mountains
 * on the atmosphere», *Adv. Geophys.* 21, 1979) para la cresta de campana con
 * el aire hidrostático: `η = h₀·a·(a·cos ℓz − x·sen ℓz)/(x² + a²)`, con
 * `ℓ = N/U`. Ver la prueba.
 *
 * ## La `N`, de la atmósfera del juego
 *
 * `N² = (g/T)·(g/c_p − Γ)`: lo que le cuesta al aire subir, por lo que el
 * gradiente del día `Γ` se queda por debajo del adiabático seco, `g/c_p`
 * = 9,76 K/km. Con la atmósfera tipo, `Γ` = 6,5 K/km y a tres mil metros
 * `T` = 268,65 K: `N² = 0,0365 × 0,00326 = 1,19·10⁻⁴ s⁻²`, **`N` = 0,0109 s⁻¹**.
 * Con un día caliente el gradiente del juego se acerca al adiabático y la `N`
 * baja —con 27 °C en Los Rodeos, 0,0077 s⁻¹—, que es lo que dice el manual:
 * con el aire casi adiabático no hay onda. Ver `frecuenciaDeFlotabilidad` en
 * `flight/atmosphere.ts`.
 *
 * ## Sin contar dos veces la ladera
 *
 * Lo que se guarda y se suma es **la diferencia entre la onda con `N` y la
 * misma cuenta con `N = 0`**, en la misma rejilla. Lo que se apaga con la
 * altura ya lo pone la ladera, con su alisado de alta resolución bajo el
 * avión; aquí solo entra lo que la estabilidad le añade. Con `N = 0` la
 * diferencia es cero idéntico y la ladera queda como estaba; y a ras de
 * suelo también, porque ahí las dos cuentas dan `U·∇h`.
 *
 * ## El monte que levanta la onda
 *
 * La cuenta lineal pide `N·h/U` pequeño, y con el Teide y veinte nudos es de
 * dos a cuatro. Con el monte así de alto frente a `U/N`, el aire de abajo no
 * tiene fuerza para subirlo: se frena y lo rodea, y solo pasa por encima el
 * de la capa de arriba, `U/N` por debajo de la cumbre —la línea de corriente
 * que divide, de Sheppard («Airflow over mountains», *QJRMS* 82, 1956)—. Es lo
 * que hacen los modelos de tiempo con el relieve que no ven (Lott y Miller,
 * *QJRMS* 123, 1997): la onda la levanta solo **lo que asoma por encima de esa
 * base**, y su altura se cuenta desde ella. Aquí la base de cada sitio es la
 * cumbre más alta en quince kilómetros alrededor menos `U/N`, suavizada; con
 * un monte más bajo que `U/N`, cero, y la cuenta es la de siempre. El resto
 * del bloqueo —el aire que se frena delante y rodea la isla— no está.
 *
 * ## Pegado al suelo, la ladera
 *
 * La onda se suma entera a partir de `U/N` sobre el suelo de debajo —un
 * kilómetro con veinte nudos— y se funde a cero hacia él: abajo manda la
 * ladera. Sin la base de arriba ni este fundido, pegado a la ladera de
 * barlovento la cuenta lineal daba una bajada donde todo piloto de vuelo a
 * vela encuentra la ascendencia de ladera. Y el manual lo separa así: «Slope soaring occurs on the upwind side
 * of a ridge or mountain, while mountain wave soaring occurs on the downwind
 * side» (FAA-H-8083-13A, cap. 9). Por encima de las cumbres, y a sotavento a
 * la altura del crucero, la onda va entera.
 *
 * ## El rotor
 *
 * Bajo las crestas de la onda, a sotavento y del suelo a más o menos la
 * cumbre, el aire da vueltas: el viento del suelo va al revés y la turbulencia
 * es «usually moderate to severe» (FAA-H-8083-13B, cap. 9; FAA-H-8083-28,
 * 16.2.5: «near or below ridge level on the downwind side of the mountain,
 * under a wave crest»). Hay dos (Hertenstein y Kuettner, *Tellus* 57A, 2005):
 * el de **tipo 1**, bajo cada cresta de un tren de ondas atrapadas, y el de
 * **tipo 2**, el del salto hidráulico al final de la tormenta de ladera, que
 * sube mucho más y sacude más.
 *
 * **Cuándo**: la capa de abajo, frenada por el suelo, se despega bajo la
 * presión que sube debajo de la cresta (Doyle y Durran, *J. Atmos. Sci.* 59,
 * 2002). Vosper, Sheridan y Brown (*QJRMS* 132, 2006) lo dejan en un número:
 * hay rotor cuando la amplitud de la presión de la onda a ras de suelo, `Δp`
 * —la mitad de lo que sube del valle a la cresta—, partida por `u*²`, pasa de
 * una crítica que depende de `λ/z0` (su fig. 7, de 130 a 268; ver
 * `amplitudCriticaDelRotor`). Aquí:
 *
 * - **la presión de la onda en su suelo**, de la misma cuenta, por las
 *   relaciones de polarización de Smith: `p̂/ρ = i·m·σ²·ĥ/K²` —con `m = i·μ`
 *   donde se apaga—, que es la del flujo potencial con `N = 0` y la de Queney
 *   en la cresta de campana. Como la onda, cuenta desde la base de la capa
 *   que rodea el monte; por debajo, quieta, la presión baja tal cual;
 * - **`Δp`**, lo que sube desde lo más bajo de la media onda de barlovento,
 *   con `λ = 2π·U/N`;
 * - **`u*`**, de la ley logarítmica con el viento del parte y la rugosidad de
 *   campo abierto, la del suelo y no la del relieve, que cae dentro de lo que
 *   simuló Vosper;
 * - **a sotavento**: lo más alto de lo que asoma sobre la base, en la onda de
 *   barlovento, más alto que aquí y que lo de delante. A barlovento la presión
 *   también sube, al llegar al monte, y eso no es un rotor;
 * - **sobre tierra**: sobre el mar `λ/z0` queda muy por encima de lo simulado;
 * - **con viento**: de quince nudos a veinte, lo que pide la onda en la cumbre
 *   (FAA-H-8083-13B, cap. 9); por debajo, nada.
 *
 * Lo que sacude es la energía turbulenta de los rotores de tipo 1 de
 * Hertenstein y Kuettner, «del orden de 10 m²/s²», en `σ_w` = 2,6 m/s,
 * entero de la crítica a vez y media (el manual: «the intensity of rotor
 * turbulence increases with the amplitude of lee waves»), del suelo a tres
 * cuartos de la cumbre que lo hace y a cero en ella. Entra en `turbulencia.ts`
 * sin sumarse a la mecánica ni a la del camino. Se busca **una vez por
 * campo**, en un trozo propio: una FFT inversa y una pasada por la rejilla.
 *
 * **Lo que da con honradez.** Esta onda es de una sola capa, con `U` y `N`
 * iguales a todas las alturas: **no tiene ondas atrapadas**, así que no da el
 * tren de rotores de tipo 1, uno bajo cada cresta, ni **el salto** del tipo 2,
 * que es de la onda que rompe. Lo que da es la primera cresta de la presión a
 * sotavento que pone la parte no hidrostática de la onda donde el relieve que
 * asoma es estrecho y empinado frente a `U/N`, y el rotor debajo si llega a la
 * crítica. Bajo un monte ancho y redondo la presión se recobra despacio a
 * sotavento y no llega: con el monte de las pruebas, de veinte a cuarenta
 * nudos, se queda entre 0,12 y 0,18 de la crítica. El viento al revés del rotor (hasta 8 m/s en Hertenstein y
 * Kuettner; de 20 a 30 nudos y hasta 180° en menos de un minuto en el
 * manual) no sale de una cuenta lineal, y no está: la manga y la torre siguen
 * con el viento del parte.
 *
 * ## Lo que cuesta
 *
 * Se hace **una vez por escenario, por viento y por sitio**, no por fotograma:
 * el relieve se muestrea en una rejilla gruesa de 128 × 128 nudos a 1,5 km
 * —ciento noventa y dos kilómetros de lado, una isla entera y su mar—, se le
 * hace una FFT, y para cada nivel de altura, cada trescientos metros hasta
 * los doce kilómetros, una FFT inversa. Los niveles se reparten entre
 * fotogramas, unos pocos en cada uno, y el campo nuevo sustituye al viejo
 * cuando está entero; los campos son reales, así que cada FFT inversa da dos
 * niveles. Medido en Node antes de guardar `η`: unos 24 ms la cuenta entera,
 * en 21 trozos; el primero, el del relieve con la base de su capa y su FFT,
 * 3,4 ms, y los otros, de 1 a 1,4 (la primera vez, sin compilar, 68 ms y un
 * primero de 28). En el navegador, la del juego, 36 ms. Con `η`, que pide una
 * FFT inversa más por cada dos niveles, de 39 a 49 ms en los mismos 21 trozos,
 * de 1,7 a 2 ms cada uno y de 4 a 6 el primero (H254). El rotor, un trozo
 * más, de unos 2,2 ms: de 42 a 45 ms en 22 trozos (H255). Lo de cada fotograma
 * es una interpolación de ocho números, y la del rotor, de dos. El campo se hace también en tierra,
 * para que la nube de la onda se vea antes de despegar. Se
 * rehace cuando el viento cambia más de un metro y medio por segundo, la `N`
 * más de un diez por ciento, o el avión se aleja más de un cuarto de la
 * rejilla de donde se centró.
 *
 * La rejilla gruesa no pierde nada que importe: una ondulación más corta que
 * `2π·U/N` —seis kilómetros con veinte nudos— se apaga igual con `N` que sin
 * ella, y la diferencia que queda es pequeña; lo fino ya lo pone la ladera.
 * El borde de la rejilla se funde a cero, para que la FFT, que da la vuelta
 * al mundo por el borde, no meta la isla de un lado por el otro.
 *
 * ## Lo que no está
 *
 * - **Los rotores de las ondas atrapadas y el del salto**, ni el viento al
 *   revés del rotor, ni su nube: ver «El rotor» arriba. Las lenticulares ya
 *   están (H254, `world/lenticulares.ts`).
 * - **Las ondas atrapadas** bajo la inversión del alisio: el juego no tiene
 *   la atmósfera por capas, y con `N` y `U` iguales a todas las alturas toda
 *   onda que sube sigue subiendo.
 * - **El resto del bloqueo**: el aire que se frena delante del monte y lo
 *   rodea por los lados; solo está la base de arriba de la capa que lo rodea.
 * - **La amplitud que crece con la altura** por la densidad (FAA-H-8083-28,
 *   16.2.3): la cuenta es de Boussinesq, con la densidad igual arriba y abajo.
 * - **La tropopausa**: la `N` es la de la troposfera hasta arriba.
 *
 * Sin three.js: entra el relieve y el viento, sale el aire. Unidades SI.
 * Norte es −Z y este +X, como en el resto del juego.
 */

/**
 * **Hasta dónde se busca la cumbre** que pone la base de la capa que levanta
 * la onda, m: la semianchura de un macizo como el del Teide y Las Cañadas.
 */
const RADIO_DE_LA_CUMBRE = 15000;

/** El máximo de cada nudo en el cuadrado de `radio` nudos alrededor, filas y columnas. */
function maximoAlrededor(de: Float64Array, a: Float32Array, tmp: Float64Array, n: number, radio: number): void {
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let m = 0;
      for (let k = Math.max(0, i - radio); k <= Math.min(n - 1, i + radio); k++) m = Math.max(m, de[j * n + k]!);
      tmp[j * n + i] = m;
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let m = 0;
      for (let k = Math.max(0, j - radio); k <= Math.min(n - 1, j + radio); k++) m = Math.max(m, tmp[k * n + i]!);
      a[j * n + i] = m;
    }
}

/** La media de cada nudo en el cuadrado de `radio` nudos alrededor, en el sitio. */
function mediaAlrededor(a: Float32Array, tmp: Float64Array, n: number, radio: number): void {
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let s = 0;
      let c = 0;
      for (let k = Math.max(0, i - radio); k <= Math.min(n - 1, i + radio); k++, c++) s += a[j * n + k]!;
      tmp[j * n + i] = s / c;
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let s = 0;
      let c = 0;
      for (let k = Math.max(0, j - radio); k <= Math.min(n - 1, j + radio); k++, c++) s += tmp[k * n + i]!;
      a[j * n + i] = s / c;
    }
}

/** Cómo es la rejilla de la cuenta. */
export interface RejillaDeOndas {
  /** Nudos por lado: una potencia de dos. */
  readonly lado: number;
  /** Metros entre nudos. */
  readonly paso: number;
  /** Metros entre niveles de altura. */
  readonly entreNiveles: number;
  /** Cuántos niveles, desde el del agua: el último está a `(niveles − 1)·entreNiveles`. */
  readonly niveles: number;
}

/** La del juego: 192 km de lado a 1,5 km, y de 0 a 12 km cada 300 m. */
export const REJILLA_DEL_JUEGO: RejillaDeOndas = Object.freeze({
  lado: 128,
  paso: 1500,
  entreNiveles: 300,
  niveles: 41,
});

/** Cuántos niveles se calculan en cada paso: ver «Lo que cuesta». */
export const NIVELES_POR_PASO = 2;

/** Con qué cambio de viento se rehace el campo, m/s. */
const CAMBIO_DE_VIENTO = 1.5;
/** Con qué cambio relativo de la `N`. */
const CAMBIO_DE_N = 0.1;
/** Con menos viento que esto no hay onda que calcular, m/s. */
const SIN_VIENTO = 0.3;

/** Nudos a metros por segundo. */
const KT = 0.514444;

/**
 * **El viento que pide la onda para que haya rotor**, m/s: «at least 15 to 20
 * knots at mountaintop level» (FAA-H-8083-13B, cap. 9). Por debajo de quince
 * nudos no hay rotor; desde veinte, entero; entre medias, repartido. Ver «El
 * rotor» arriba.
 */
const VIENTO_DEL_ROTOR_MIN = 15 * KT;
const VIENTO_DEL_ROTOR_ENTERO = 20 * KT;

/**
 * **Lo que sacude el rotor en su núcleo**, σ_w en m/s: la energía turbulenta
 * de los rotores de tipo 1 simulados por Hertenstein y Kuettner (*Tellus* 57A,
 * 2005), «del orden de 10 m²/s²», repartida igual en las tres direcciones:
 * `σ_w = √(⅔·10)` = 2,6. Es severa en `nivelDe`, y el *Glider Flying Handbook*
 * la da «usually moderate to severe».
 */
export const SACUDE_EL_ROTOR = Math.sqrt((2 / 3) * 10);

/**
 * **La rugosidad del suelo bajo el rotor**, m: la de campo abierto, tres
 * centímetros, que es la del suelo y no la del relieve, y cae dentro de las que
 * simularon Vosper y otros (de 0,005 a 0,05 m).
 */
const RUGOSIDAD_DEL_ROTOR = 0.03;

/**
 * **La amplitud crítica de Vosper**: la presión de la onda bajo su cresta,
 * partida por `u*²`, a partir de la cual la capa de abajo se despega y hay
 * rotor, según `λ/z0` (Vosper, Sheridan y Brown, *QJRMS* 132, 2006, fig. 7).
 * La recta, en lo logarítmico, por sus simulaciones: 130 con `λ/z0` = 2,2·10⁵
 * y 268 con 3·10⁶. Fuera de lo simulado no se extrapola: el del borde.
 */
export function amplitudCriticaDelRotor(lambdaPorZ0: number): number {
  const d = Math.log10(Math.max(2.2e5, Math.min(3e6, lambdaPorZ0)));
  return 130 + 121 * (d - Math.log10(2.2e5));
}

/** Un paso suave de 0 a 1. */
function suave(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/** El relieve que ve la onda: metros sobre el agua, nunca negativo. */
export type RelieveDeLaOnda = (x: number, z: number) => number;

/**
 * La FFT compleja en el sitio, de base dos. `inversa` usa `e^{+i}` y no
 * divide: eso lo hace quien la llama.
 */
function fft(re: Float64Array, im: Float64Array, inicio: number, salto: number, n: number, inversa: boolean): void {
  // El orden de bits al revés.
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const a = inicio + i * salto;
      const b = inicio + j * salto;
      const tr = re[a]!;
      const ti = im[a]!;
      re[a] = re[b]!;
      im[a] = im[b]!;
      re[b] = tr;
      im[b] = ti;
    }
  }
  for (let largo = 2; largo <= n; largo <<= 1) {
    const ang = ((inversa ? 2 : -2) * Math.PI) / largo;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    const mitad = largo >> 1;
    for (let i = 0; i < n; i += largo) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < mitad; k++) {
        const a = inicio + (i + k) * salto;
        const b = inicio + (i + k + mitad) * salto;
        const xr = re[b]! * cr - im[b]! * ci;
        const xi = re[b]! * ci + im[b]! * cr;
        re[b] = re[a]! - xr;
        im[b] = im[a]! - xi;
        re[a] = re[a]! + xr;
        im[a] = im[a]! + xi;
        const t = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = t;
      }
    }
  }
}

/** La FFT de dos dimensiones, filas y columnas, de una rejilla `n × n`. */
function fft2(re: Float64Array, im: Float64Array, n: number, inversa: boolean): void {
  for (let f = 0; f < n; f++) fft(re, im, f * n, 1, n, inversa);
  for (let c = 0; c < n; c++) fft(re, im, c, n, n, inversa);
}

/**
 * **Cuánto se funde el relieve hacia el borde de la rejilla**, de 0 a 1: entero
 * en los tres cuartos de dentro y a cero en el borde, con medio coseno.
 */
function fundidoDelBorde(i: number, n: number): number {
  const d = Math.min(i, n - 1 - i) / (n / 8);
  return d >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * d);
}

/**
 * **Cuánto de la onda llega a esta altura sobre el suelo**, de 0 a 1: nada en
 * el suelo, entera a `U/N` de él, con la forma de un paso suave. Ver «Pegado
 * al suelo, la ladera» arriba.
 */
export function fundidoDelSuelo(sobreElSuelo: number, viento: number, n: number): number {
  if (!(sobreElSuelo > 0) || !(n > 0)) return 0;
  const t = Math.min(1, (sobreElSuelo * n) / Math.max(viento, SIN_VIENTO));
  return t * t * (3 - 2 * t);
}

/**
 * **El campo de la onda**: lo que sube el aire por la estabilidad, m/s, a
 * cada nivel de la rejilla. Se rehace por trozos (`trabajar`) y se lee con
 * `vertical`.
 */
export class OndasDeMontana {
  /** Lo que sube la onda ahora, m/s. Para el banco. */
  subeLaOnda = 0;
  /** Lo que tardó la última cuenta entera, ms, sumando sus trozos. Para el banco. */
  ultimaCuentaMs = 0;
  /** Cuántas cuentas enteras se han hecho. Para la prueba de lo que cuesta. */
  cuentas = 0;
  /**
   * **Dónde la onda más se acerca a hacer rotor**: la amplitud de su presión
   * partida por la crítica (1 es el rotor que empieza), en tierra a
   * sotavento, y su sitio, m. Para el banco.
   */
  rotorMasFuerte = { cuanto: 0, x: 0, z: 0 };

  readonly rejilla: RejillaDeOndas;
  private readonly relieve: RelieveDeLaOnda;
  private readonly celdas: number;

  /** El campo listo: `niveles × lado × lado`, o nada. */
  private campo: Float32Array | null = null;
  /**
   * **Y cuánto ha subido el aire**: el desplazamiento de las líneas de
   * corriente `η`, m, en la misma rejilla. Ver «Lo que sube la línea de
   * corriente» arriba.
   */
  private eta: Float32Array | null = null;
  /** Y la base de su capa en cada nudo, m sobre el agua. */
  private base: Float32Array | null = null;
  /**
   * **El rotor**: en cada nudo, cuánto del rotor hay a ras de suelo, de 0 a 1,
   * y hasta dónde llega, m sobre el agua. Ver «El rotor» arriba.
   */
  private rotorDe: Float32Array | null = null;
  private techoDelRotor: Float32Array | null = null;
  /** Dónde y con qué se hizo el listo. */
  private hecho = { x: 0, z: 0, u: 0, v: 0, n: 0 };

  /** La cuenta en marcha. */
  private obra: {
    readonly x: number;
    readonly z: number;
    readonly u: number;
    readonly v: number;
    readonly n: number;
    nivel: number;
    ms: number;
    preparada: boolean;
    readonly campo: Float32Array;
    /** El desplazamiento de las líneas de corriente, m: `niveles × lado × lado`. */
    readonly eta: Float32Array;
    /** La base de la capa que levanta la onda, m sobre el agua, en cada nudo. */
    readonly base: Float32Array;
    /** Si ya se buscó el rotor, en su trozo. */
    rotorBuscado: boolean;
    /** El suelo de cada nudo, m sobre el agua, y el rotor y su techo. */
    readonly suelo: Float32Array;
    readonly rotor: Float32Array;
    readonly techo: Float32Array;
  } | null = null;

  // El espectro del relieve y lo de cada número de onda.
  private readonly hRe: Float64Array;
  private readonly hIm: Float64Array;
  private readonly sigma: Float64Array;
  /** `e^{i·m·Δz}` y `e^{−K·Δz}`, el paso de un nivel al siguiente. */
  private readonly pasoRe: Float64Array;
  private readonly pasoIm: Float64Array;
  private readonly pasoCero: Float64Array;
  /** `e^{i·m·z}` y `e^{−K·z}` en el nivel en que va la obra. */
  private readonly faseRe: Float64Array;
  private readonly faseIm: Float64Array;
  private readonly faseCero: Float64Array;
  private readonly bufRe: Float64Array;
  private readonly bufIm: Float64Array;
  /** Los de `η`, con su FFT aparte. */
  private readonly etaRe: Float64Array;
  private readonly etaIm: Float64Array;
  /** La presión de la onda en su suelo, `p/ρ`, para el rotor. */
  private readonly presRe: Float64Array;
  private readonly presIm: Float64Array;

  /**
   * `hidrostatica` deja la relación de dispersión en `m² = K²·N²/σ²`, la de
   * Smith (1980), con la que la cresta de campana tiene la solución exacta de
   * Queney. El juego usa la entera.
   */
  constructor(
    relieve: RelieveDeLaOnda,
    rejilla: RejillaDeOndas = REJILLA_DEL_JUEGO,
    private readonly hidrostatica = false,
  ) {
    this.relieve = relieve;
    this.rejilla = rejilla;
    const n = rejilla.lado;
    if (n < 4 || (n & (n - 1)) !== 0) throw new Error("el lado de la rejilla va en potencias de dos");
    this.celdas = n * n;
    const c = this.celdas;
    this.hRe = new Float64Array(c);
    this.hIm = new Float64Array(c);
    this.sigma = new Float64Array(c);
    this.pasoRe = new Float64Array(c);
    this.pasoIm = new Float64Array(c);
    this.pasoCero = new Float64Array(c);
    this.faseRe = new Float64Array(c);
    this.faseIm = new Float64Array(c);
    this.faseCero = new Float64Array(c);
    this.bufRe = new Float64Array(c);
    this.bufIm = new Float64Array(c);
    this.etaRe = new Float64Array(c);
    this.etaIm = new Float64Array(c);
    this.presRe = new Float64Array(c);
    this.presIm = new Float64Array(c);
  }

  /** Si hay campo listo. */
  get listo(): boolean {
    return this.campo !== null;
  }

  /** Dónde está centrado el campo listo, m. */
  get centro(): { readonly x: number; readonly z: number } {
    return this.hecho;
  }

  /** Se olvida todo: al cambiar de escenario, el relieve es otro. */
  olvidar(): void {
    this.campo = null;
    this.eta = null;
    this.rotorDe = null;
    this.techoDelRotor = null;
    this.obra = null;
    this.subeLaOnda = 0;
  }

  /**
   * **Pide el campo** para este sitio, este viento (hacia donde va, m/s) y
   * esta `N`. Si el listo vale, no hace nada; si no, empieza una cuenta nueva
   * (o sigue con la que va, si es para lo mismo).
   */
  pedir(x: number, z: number, u: number, v: number, n: number): void {
    const vale = (h: { x: number; z: number; u: number; v: number; n: number }): boolean =>
      Math.hypot(u - h.u, v - h.v) < CAMBIO_DE_VIENTO &&
      Math.abs(n - h.n) <= CAMBIO_DE_N * Math.max(h.n, 1e-6) &&
      Math.max(Math.abs(x - h.x), Math.abs(z - h.z)) <
        (this.rejilla.lado * this.rejilla.paso) / 4;
    if (this.campo && vale(this.hecho)) return;
    if (this.obra && vale(this.obra)) return;
    // Centrada en un nudo de la rejilla, para que el mismo sitio dé la misma.
    const p = this.rejilla.paso;
    this.empezar(Math.round(x / p) * p, Math.round(z / p) * p, u, v, n);
  }

  /** Hace la cuenta entera de una vez. Para las pruebas y el banco. */
  calcularYa(x: number, z: number, u: number, v: number, n: number): void {
    this.pedir(x, z, u, v, n);
    while (this.obra) this.trabajar(this.rejilla.niveles);
  }

  /**
   * **Sigue con la cuenta**: hasta `cuantos` niveles. El primer trozo, además,
   * muestrea el relieve y le hace la FFT.
   */
  trabajar(cuantos: number = NIVELES_POR_PASO): void {
    const obra = this.obra;
    if (!obra) return;
    const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    const r = this.rejilla;
    const n = r.lado;
    const c = this.celdas;
    if (!obra.preparada) {
      // El relieve y su FFT, en un trozo propio cuando la cuenta va por trozos.
      this.prepararElEspectro(obra);
      obra.preparada = true;
      if (cuantos < r.niveles) {
        obra.ms += (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
        return;
      }
    }
    if (!obra.rotorBuscado) {
      // El rotor, en otro trozo propio: una FFT inversa y una pasada por la rejilla.
      this.buscarElRotor(obra);
      obra.rotorBuscado = true;
      if (cuantos < r.niveles) {
        obra.ms += (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
        return;
      }
    }
    let hechos = 0;
    while (obra.nivel < r.niveles && hechos < cuantos) {
      const nivel = obra.nivel;
      if (nivel === 0 || obra.n <= 0) {
        // A ras del agua, y sin estabilidad, las dos cuentas son la misma.
        obra.campo.fill(0, nivel * c, (nivel + 1) * c);
        // Y `η`: en el agua, el relieve, ya puesto; sin estabilidad, nada.
        if (nivel > 0) obra.eta.fill(0, nivel * c, (nivel + 1) * c);
        obra.nivel++;
        hechos++;
        continue;
      }
      /*
       * **Dos niveles con una FFT**: los dos campos son reales, así que el de
       * arriba va en la parte imaginaria del de abajo y la inversa los
       * devuelve separados. La mitad de trabajo.
       */
      const dos = nivel + 1 < r.niveles;
      for (let i = 0; i < c; i++) {
        const s = this.sigma[i]!;
        const hr = this.hRe[i]!;
        const hi = this.hIm[i]!;
        // Un nivel más arriba: cada fase avanza su paso.
        let fr = this.faseRe[i]! * this.pasoRe[i]! - this.faseIm[i]! * this.pasoIm[i]!;
        let fi = this.faseRe[i]! * this.pasoIm[i]! + this.faseIm[i]! * this.pasoRe[i]!;
        let f0 = this.faseCero[i]! * this.pasoCero[i]!;
        // ŵ = i·σ·ĥ·(e^{imz} − e^{−Kz})
        let dr = fr - f0;
        const aRe = -s * (hr * fi + hi * dr);
        const aIm = s * (hr * dr - hi * fi);
        // η̂ = ĥ·e^{imz}, entera: lo que sube la línea de corriente. Con σ = 0, nada.
        const sube = s !== 0;
        const eaRe = sube ? hr * fr - hi * fi : 0;
        const eaIm = sube ? hr * fi + hi * fr : 0;
        let bRe = 0;
        let bIm = 0;
        let ebRe = 0;
        let ebIm = 0;
        if (dos) {
          const gr = fr * this.pasoRe[i]! - fi * this.pasoIm[i]!;
          fi = fr * this.pasoIm[i]! + fi * this.pasoRe[i]!;
          fr = gr;
          f0 *= this.pasoCero[i]!;
          dr = fr - f0;
          bRe = -s * (hr * fi + hi * dr);
          bIm = s * (hr * dr - hi * fi);
          if (sube) {
            ebRe = hr * fr - hi * fi;
            ebIm = hr * fi + hi * fr;
          }
        }
        this.faseRe[i] = fr;
        this.faseIm[i] = fi;
        this.faseCero[i] = f0;
        // El de abajo, tal cual; el de arriba, por i.
        this.bufRe[i] = aRe - bIm;
        this.bufIm[i] = aIm + bRe;
        this.etaRe[i] = eaRe - ebIm;
        this.etaIm[i] = eaIm + ebRe;
      }
      fft2(this.bufRe, this.bufIm, n, true);
      fft2(this.etaRe, this.etaIm, n, true);
      const escala = 1 / c;
      const base = nivel * c;
      for (let i = 0; i < c; i++) obra.campo[base + i] = this.bufRe[i]! * escala;
      if (dos) for (let i = 0; i < c; i++) obra.campo[base + c + i] = this.bufIm[i]! * escala;
      /*
       * **Lo medio del relieve**, el número de onda cero, no tiene `σ`: es el
       * límite de las ondulaciones largas a lo largo del viento, que suben
       * como `cos(N·z/U)` (la mitad con `m = +N/U` y la otra con `−N/U`).
       * Con la cresta de campana de la prueba son cincuenta metros; con una
       * isla en su rejilla, dos o tres.
       */
      const medio = this.hRe[0]! * escala;
      const l = obra.n / Math.max(Math.hypot(obra.u, obra.v), SIN_VIENTO);
      const ea = medio * Math.cos(l * nivel * r.entreNiveles);
      for (let i = 0; i < c; i++) obra.eta[base + i] = this.etaRe[i]! * escala + ea;
      if (dos) {
        const eb = medio * Math.cos(l * (nivel + 1) * r.entreNiveles);
        for (let i = 0; i < c; i++) obra.eta[base + c + i] = this.etaIm[i]! * escala + eb;
      }
      obra.nivel += dos ? 2 : 1;
      hechos += dos ? 2 : 1;
    }
    const t1 = typeof performance !== "undefined" ? performance.now() : Date.now();
    obra.ms += t1 - t0;
    if (obra.nivel >= r.niveles) {
      this.campo = obra.campo;
      this.eta = obra.eta;
      this.base = obra.base;
      this.rotorDe = obra.rotor;
      this.techoDelRotor = obra.techo;
      this.hecho = { x: obra.x, z: obra.z, u: obra.u, v: obra.v, n: obra.n };
      this.ultimaCuentaMs = obra.ms;
      this.cuentas++;
      this.obra = null;
    }
  }

  /**
   * **Lo que sube el aire de la onda** en `(x, z)` a `altura` metros sobre el
   * agua, m/s. Cero sin campo, fuera de la rejilla o bajo el agua; por encima
   * del último nivel, el del último nivel: la onda que sube no se apaga.
   */
  vertical(x: number, z: number, altura: number): number {
    return this.leer(this.campo, x, z, altura);
  }

  /**
   * **Cuánto ha subido la línea de corriente** que pasa por `(x, z)` a
   * `altura` metros sobre el agua, m: lo que el aire que está ahí se ha
   * levantado sobre el nivel al que venía —negativo si ha bajado—. Es lo que
   * enfría el aire y hace la nube de la onda (`flight/lenticulares.ts`). Cero
   * sin campo, sin estabilidad, fuera de la rejilla o por debajo de la base
   * de la capa que levanta la onda.
   */
  desplazamiento(x: number, z: number, altura: number): number {
    return this.leer(this.eta, x, z, altura);
  }

  /** Lo que lleva la rejilla, de `vertical` o de `desplazamiento`, en un punto. */
  private leer(campo: Float32Array | null, x: number, z: number, altura: number): number {
    if (!campo || !(altura > 0)) return 0;
    const r = this.rejilla;
    const n = r.lado;
    const gx = (x - this.hecho.x) / r.paso + n / 2;
    const gz = (z - this.hecho.z) / r.paso + n / 2;
    if (!(gx >= 0 && gz >= 0 && gx <= n - 1 && gz <= n - 1)) return 0;
    const i0 = Math.min(Math.floor(gx), n - 2);
    const j0 = Math.min(Math.floor(gz), n - 2);
    // La onda cuenta su altura desde la base de la capa que la levanta.
    const b = this.base;
    let sobreLaBase = altura;
    if (b) {
      const q = j0 * n + i0;
      const fx = gx - i0;
      const b0 = b[q]! + (b[q + 1]! - b[q]!) * fx;
      const b1 = b[q + n]! + (b[q + n + 1]! - b[q + n]!) * fx;
      sobreLaBase -= b0 + (b1 - b0) * (gz - j0);
    }
    if (!(sobreLaBase > 0)) return 0;
    const gy = Math.min(sobreLaBase / r.entreNiveles, r.niveles - 1);
    const k0 = Math.min(Math.floor(gy), r.niveles - 2);
    const tx = gx - i0;
    const tz = gz - j0;
    const ty = gy - k0;
    const c = this.celdas;
    const en = (k: number): number => {
      const b = k * c + j0 * n + i0;
      const a0 = campo[b]! + (campo[b + 1]! - campo[b]!) * tx;
      const a1 = campo[b + n]! + (campo[b + n + 1]! - campo[b + n]!) * tx;
      return a0 + (a1 - a0) * tz;
    };
    const abajo = en(k0);
    return abajo + (en(k0 + 1) - abajo) * ty;
  }

  /**
   * **Lo que sacude el rotor** en `(x, z)` a `altura` metros sobre el agua y
   * `sobreElSuelo` sobre el suelo de debajo, σ_w en m/s: entero desde el suelo
   * hasta tres cuartos de su alto, y a cero en su techo, la cumbre que lo hace.
   * Cero sin campo, fuera del rotor o por encima. Ver «El rotor» arriba.
   */
  rotor(x: number, z: number, altura: number, sobreElSuelo: number): number {
    const de = this.rotorDe;
    const techo = this.techoDelRotor;
    if (!de || !techo || !(sobreElSuelo >= 0)) return 0;
    const r = this.rejilla;
    const n = r.lado;
    const gx = (x - this.hecho.x) / r.paso + n / 2;
    const gz = (z - this.hecho.z) / r.paso + n / 2;
    if (!(gx >= 0 && gz >= 0 && gx <= n - 1 && gz <= n - 1)) return 0;
    const cuanto = bilineal(de, n, gx, gz);
    if (!(cuanto > 0)) return 0;
    const alto = bilineal(techo, n, gx, gz) - (altura - sobreElSuelo);
    if (!(alto > 0) || sobreElSuelo >= alto) return 0;
    const t = sobreElSuelo / alto;
    return SACUDE_EL_ROTOR * cuanto * (t <= 0.75 ? 1 : 1 - suave((t - 0.75) / 0.25));
  }

  /**
   * **Lo que sube el aire de la onda donde vuela el avión**, m/s: `vertical`
   * fundida a cero hacia el suelo de debajo, a lo largo de `U/N` de altura.
   * Ver «Pegado al suelo, la ladera» arriba.
   */
  aire(x: number, z: number, altura: number, sobreElSuelo: number, u: number, v: number, n: number): number {
    return this.vertical(x, z, altura) * fundidoDelSuelo(sobreElSuelo, Math.hypot(u, v), n);
  }

  /**
   * **Un paso**: pide el campo para aquí, avanza la cuenta un trozo y devuelve
   * lo que sube la onda. En tierra no sopla, como la ladera. `altura` es sobre
   * el agua y `sobreElSuelo`, sobre el suelo de debajo.
   */
  paso(
    x: number,
    z: number,
    altura: number,
    sobreElSuelo: number,
    enTierra: boolean,
    vientoX: number,
    vientoZ: number,
    n: number,
  ): number {
    this.subeLaOnda = 0;
    if (!(n > 0) || !(Math.hypot(vientoX, vientoZ) >= SIN_VIENTO)) {
      this.olvidar();
      return 0;
    }
    /*
     * En tierra no sopla, pero el campo se hace igual: las nubes de la onda se
     * ven desde el suelo, y antes de despegar. Ver `flight/lenticulares.ts`.
     */
    this.pedir(x, z, vientoX, vientoZ, n);
    this.trabajar(NIVELES_POR_PASO);
    if (enTierra) return 0;
    this.subeLaOnda = this.aire(x, z, altura, sobreElSuelo, vientoX, vientoZ, n);
    return this.subeLaOnda;
  }

  /** Muestrea el relieve, le hace la FFT y prepara lo de cada número de onda. */
  private prepararElEspectro(obra: NonNullable<OndasDeMontana["obra"]>): void {
    const r = this.rejilla;
    const n = r.lado;
    const crudo = this.bufRe;
    for (let j = 0; j < n; j++) {
      const z = obra.z + (j - n / 2) * r.paso;
      for (let i = 0; i < n; i++) {
        const x = obra.x + (i - n / 2) * r.paso;
        const h = this.relieve(x, z);
        crudo[j * n + i] = Number.isFinite(h) ? Math.max(0, h) : 0;
        obra.suelo[j * n + i] = crudo[j * n + i]!;
      }
    }
    /*
     * **La capa que rodea el monte**: lo que sube por encima y levanta la
     * onda es solo lo de arriba, `U/N` por debajo de la cumbre de alrededor.
     * Ver «El monte que levanta la onda» arriba.
     */
    const base = obra.base;
    const alcance = Math.hypot(obra.u, obra.v) / obra.n;
    if (Number.isFinite(alcance)) {
      const radio = Math.max(1, Math.round(RADIO_DE_LA_CUMBRE / r.paso));
      maximoAlrededor(crudo, base, this.bufIm, n, radio);
      for (let i = 0; i < this.celdas; i++) base[i] = Math.max(0, base[i]! - alcance);
      const suave = Math.max(1, Math.round(RADIO_DE_LA_CUMBRE / (2 * r.paso)));
      for (let k = 0; k < 2; k++) mediaAlrededor(base, this.bufIm, n, suave);
    } else base.fill(0);
    for (let j = 0; j < n; j++) {
      const fz = fundidoDelBorde(j, n);
      for (let i = 0; i < n; i++) {
        const idx = j * n + i;
        this.hRe[idx] = Math.max(0, crudo[idx]! - base[idx]!) * fz * fundidoDelBorde(i, n);
      }
    }
    // A ras de la base, la línea de corriente sigue el relieve que asoma.
    if (obra.n > 0) for (let i = 0; i < this.celdas; i++) obra.eta[i] = this.hRe[i]!;
    else obra.eta.fill(0, 0, this.celdas);
    this.hIm.fill(0);
    fft2(this.hRe, this.hIm, n, false);
    const dk = (2 * Math.PI) / (n * r.paso);
    const dz = r.entreNiveles;
    const N2 = obra.n * obra.n;
    for (let j = 0; j < n; j++) {
      const jj = j < n / 2 ? j : j - n;
      const l = jj * dk;
      for (let i = 0; i < n; i++) {
        const ii = i < n / 2 ? i : i - n;
        const k = ii * dk;
        const idx = j * n + i;
        this.faseRe[idx] = 1;
        this.faseIm[idx] = 0;
        this.faseCero[idx] = 1;
        // Lo de Nyquist no tiene pareja con la que dar un aire real: fuera.
        this.presRe[idx] = 0;
        this.presIm[idx] = 0;
        if (i === n / 2 || j === n / 2) {
          this.sigma[idx] = 0;
          this.pasoRe[idx] = 1;
          this.pasoIm[idx] = 0;
          this.pasoCero[idx] = 1;
          continue;
        }
        const K = Math.hypot(k, l);
        const s = obra.u * k + obra.v * l;
        this.sigma[idx] = s;
        this.pasoCero[idx] = Math.exp(-K * dz);
        const s2 = s * s;
        if (s2 > 0 && (N2 > s2 || (this.hidrostatica && N2 > 0))) {
          // Sube: m real, con el signo de σ.
          const m = Math.sign(s) * K * Math.sqrt(N2 / s2 - (this.hidrostatica ? 0 : 1));
          this.pasoRe[idx] = Math.cos(m * dz);
          this.pasoIm[idx] = Math.sin(m * dz);
          // La presión en el suelo de la onda: p̂/ρ = i·m·σ²·ĥ/K². Ver «El rotor».
          const q = (m * s2) / (K * K);
          this.presRe[idx] = -q * this.hIm[idx]!;
          this.presIm[idx] = q * this.hRe[idx]!;
        } else if (s2 > 0) {
          // Se apaga: m = i·K·√(1 − N²/σ²).
          const mu = K * Math.sqrt(1 - N2 / s2);
          this.pasoRe[idx] = Math.exp(-mu * dz);
          this.pasoIm[idx] = 0;
          // Y su presión, con m = i·μ: p̂/ρ = −μ·σ²·ĥ/K².
          const q = (-mu * s2) / (K * K);
          this.presRe[idx] = q * this.hRe[idx]!;
          this.presIm[idx] = q * this.hIm[idx]!;
        } else {
          // σ = 0: el viento no pasa por encima de esta ondulación; no sube nada.
          this.pasoRe[idx] = 1;
          this.pasoIm[idx] = 0;
        }
      }
    }
  }

  private empezar(x: number, z: number, u: number, v: number, n: number): void {
    const r = this.rejilla;
    this.obra = {
      x,
      z,
      u,
      v,
      n,
      nivel: 0,
      ms: 0,
      preparada: false,
      campo: new Float32Array(r.niveles * this.celdas),
      eta: new Float32Array(r.niveles * this.celdas),
      base: new Float32Array(this.celdas),
      rotorBuscado: false,
      suelo: new Float32Array(this.celdas),
      rotor: new Float32Array(this.celdas),
      techo: new Float32Array(this.celdas),
    };
  }

  /**
   * **Busca el rotor**: la presión de la onda en su suelo, y en cada nudo de
   * tierra a sotavento del relieve, lo que sube desde el mínimo de la media
   * onda de barlovento contra la amplitud crítica de Vosper. Ver «El rotor»
   * arriba.
   */
  private buscarElRotor(obra: NonNullable<OndasDeMontana["obra"]>): void {
    const r = this.rejilla;
    const n = r.lado;
    const c = this.celdas;
    obra.rotor.fill(0);
    obra.techo.fill(0);
    this.rotorMasFuerte = { cuanto: 0, x: 0, z: 0 };
    const viento = Math.hypot(obra.u, obra.v);
    const porViento = suave(
      (viento - VIENTO_DEL_ROTOR_MIN) / (VIENTO_DEL_ROTOR_ENTERO - VIENTO_DEL_ROTOR_MIN),
    );
    // Sin viento de onda se mira igual, para el banco, y no se pone ninguno.
    if (!(obra.n > 0) || !(viento > 0)) return;
    fft2(this.presRe, this.presIm, n, true);
    const p = this.presRe;
    for (let i = 0; i < c; i++) p[i] = p[i]! / c;
    // Lo que asoma del relieve sobre la base, a ras de la base: `η` del nivel del agua.
    const asoma = obra.eta;
    const base = obra.base;
    const lambda = (2 * Math.PI * viento) / obra.n;
    const friccion = (0.4 * viento) / Math.log(10 / RUGOSIDAD_DEL_ROTOR);
    const critica = amplitudCriticaDelRotor(lambda / RUGOSIDAD_DEL_ROTOR) * friccion * friccion;
    // Hacia dónde va el viento, en nudos de la rejilla por metro.
    const ex = obra.u / viento / r.paso;
    const ez = obra.v / viento / r.paso;
    /*
     * Como mucho un octavo de la rejilla, lo que funde su borde: con la `N` muy
     * floja `λ` se va a cientos de kilómetros, y la pasada, a segundos en un
     * fotograma. Con la del juego son de cuatro a seis nudos.
     */
    const pasos = Math.max(1, Math.min(n / 8, Math.round(lambda / r.paso)));
    const media = Math.max(1, Math.round(pasos / 2));
    let mas = { cuanto: 0, x: 0, z: 0 };
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const idx = j * n + i;
        // Solo sobre tierra: sobre el mar, λ/z0 queda muy fuera de lo simulado.
        if (!(obra.suelo[idx]! > 0)) continue;
        const aqui = asoma[idx]!;
        let minimo = p[idx]!;
        let subeArriba = 0;
        let cumbre = 0;
        let subeAbajo = 0;
        for (let k = 1; k <= pasos; k++) {
          const d = k * r.paso;
          const ax = i - ex * d;
          const az = j - ez * d;
          if (ax >= 0 && az >= 0 && ax <= n - 1 && az <= n - 1) {
            if (k <= media) minimo = Math.min(minimo, bilineal64(p, n, ax, az));
            const a = bilineal(asoma, n, ax, az);
            if (a > subeArriba) {
              subeArriba = a;
              cumbre = a + bilineal(base, n, ax, az);
            }
          }
          const bx = i + ex * d;
          const bz = j + ez * d;
          if (bx >= 0 && bz >= 0 && bx <= n - 1 && bz <= n - 1)
            subeAbajo = Math.max(subeAbajo, bilineal(asoma, n, bx, bz));
        }
        // A sotavento: lo más alto del relieve está a barlovento, no aquí ni delante.
        if (!(subeArriba > aqui && subeArriba > subeAbajo)) continue;
        const amplitud = 0.5 * (p[idx]! - minimo);
        if (amplitud / critica > mas.cuanto)
          mas = { cuanto: amplitud / critica, x: obra.x + (i - n / 2) * r.paso, z: obra.z + (j - n / 2) * r.paso };
        const cuanto = suave((amplitud / critica - 1) / 0.5) * porViento;
        if (!(cuanto > 0)) continue;
        obra.rotor[idx] = cuanto;
        obra.techo[idx] = cumbre;
      }
    this.rotorMasFuerte = mas;
  }
}

/** Lo que vale una rejilla `n × n` en el punto `(gx, gz)` de nudos, dentro. */
function bilineal(a: Float32Array, n: number, gx: number, gz: number): number {
  const i0 = Math.min(Math.floor(gx), n - 2);
  const j0 = Math.min(Math.floor(gz), n - 2);
  const tx = gx - i0;
  const tz = gz - j0;
  const q = j0 * n + i0;
  const a0 = a[q]! + (a[q + 1]! - a[q]!) * tx;
  const a1 = a[q + n]! + (a[q + n + 1]! - a[q + n]!) * tx;
  return a0 + (a1 - a0) * tz;
}

/** Lo mismo, con números dobles. */
function bilineal64(a: Float64Array, n: number, gx: number, gz: number): number {
  const i0 = Math.min(Math.floor(gx), n - 2);
  const j0 = Math.min(Math.floor(gz), n - 2);
  const tx = gx - i0;
  const tz = gz - j0;
  const q = j0 * n + i0;
  const a0 = a[q]! + (a[q + 1]! - a[q]!) * tx;
  const a1 = a[q + n]! + (a[q + n + 1]! - a[q + n]!) * tx;
  return a0 + (a1 - a0) * tz;
}

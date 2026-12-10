/**
 * **El aire de la ladera**: el viento que sube por la cara de barlovento de un
 * monte y baja por la de sotavento, y las brisas que el sol y la noche
 * levantan en las laderas cuando el viento del parte no manda.
 *
 * Son los dos últimos términos del campo de viento del #35, y los dos salen
 * del relieve que ya hay (`sampleHeight`).
 *
 * ## El viento de ladera
 *
 * Lo que pide el #35 es «el producto escalar del viento con la normal del
 * terreno», y eso es exactamente la condición de contorno del flujo sobre una
 * colina: **a ras de suelo el aire va paralelo al suelo**, así que sube
 * `w = U·∇h` —el viento por la pendiente en su dirección—. Lo que falta es
 * cómo se apaga hacia arriba, y eso lo da la teoría lineal del flujo sobre
 * colinas en su región exterior, la no viscosa (Jackson y Hunt, «Turbulent
 * wind flow over a low hill», *QJRMS* 101, 1975; en la versión estratificada,
 * Smith, «Linear theory of stratified hydrostatic flow past an isolated
 * mountain», *Tellus* 32, 1980, con `N = 0`): el desplazamiento de las líneas
 * de corriente es la **continuación armónica hacia arriba** del relieve. Cada
 * ondulación del suelo de número de onda `k` se apaga como `e^{−|k|z}`, de
 * modo que a la altura `z` el aire solo ve el relieve **alisado a la escala
 * `z`**: la pendiente del barranco de cien metros se nota a cien metros y se
 * olvida a quinientos; la de la isla entera se nota a dos kilómetros.
 *
 * En tres dimensiones ese alisado es el núcleo de Poisson,
 * `K = z/(2π·(r² + z²)^{3/2})`, y la subida es `w = U·(∇h alisada con K)`.
 * Aquí se integra por anillos: la pendiente media de cada anillo —la diferencia
 * de cotas entre lados opuestos, que no ve la cota media— pesada con lo que el
 * núcleo le da a ese radio. Para una pendiente uniforme da la pendiente exacta
 * y para la cresta de Agnesi da la solución analítica (ver la prueba): la
 * subida más fuerte delante de la cresta, que **se aleja hacia barlovento y se
 * apaga como `(a/(a + z))²` al subir**, con `a` la semianchura de la cresta.
 * Es lo que cuenta cualquier manual de vuelo a vela: la ascendencia está
 * delante de la ladera, no encima, y sube más cuanto más ancho es el monte.
 *
 * **Lo que la teoría lineal no da, y aquí no entra:**
 *
 * - **Las ondas de montaña**: con el aire estable, los montes anchos levantan
 *   ondas que se propagan hacia arriba y a sotavento (Smith 1980, con `N > 0`).
 *   Se dejan fuera haciendo la cuenta con `N = 0`, el flujo potencial, que no
 *   las tiene: lo que se suma es solo la parte que se apaga con la altura.
 * - **La separación y los rotores**: con pendientes fuertes el flujo se
 *   despega a sotavento (Wood, *BLM* 76, 1995: depende de la anchura y de la
 *   rugosidad; lo resume Vosper, *QJRMS* 132, 2006) y la teoría lineal deja de
 *   valer. Por eso la pendiente alisada se recorta en `PENDIENTE_MAXIMA`: más
 *   allá, el juego no pone la bajada ni la subida que la cuenta lineal daría
 *   en un acantilado, y no pone el remolino que la sustituye.
 * - **El bloqueo**: con el alisio debajo de su inversión, las islas altas
 *   desvían buena parte del aire por los lados en vez de subirlo (el número de
 *   Froude bajo). El juego no tiene la inversión ni el viento por capas, así
 *   que la ladera sube con el mismo viento a todas las alturas, que es el que
 *   el juego sopla.
 * - **La aceleración en la cresta** (el *speed-up* de Jackson y Hunt): la
 *   componente horizontal de la perturbación. Solo se suma la vertical, que es
 *   la que pide el #35 y la que se nota.
 *
 * ## Las brisas de ladera
 *
 * Con el viento en calma, el sol calienta la ladera y el aire de encima sube
 * por ella —la **anabática**— y de noche el suelo se enfría y el aire frío
 * baja —la **catabática**—. Las cifras son las de Zardi y Whiteman («Diurnal
 * mountain wind systems», en *Mountain Weather Research and Forecasting*,
 * Springer, 2013, sección 2.2, adaptadas de Whiteman, *Mountain Meteorology*,
 * 2000): la de subida, de 1 a 5 m/s con el máximo a 10–50 m del suelo y una
 * capa de 20 a 200 m; la de bajada, de 1 a 4 m/s con el máximo a 1–15 m y una
 * capa de 3 a 100 m. La forma, la de Prandtl (1942), que el mismo capítulo da
 * como la que reproduce el chorro de las dos: `u ∝ e^{−n/λ}·sen(n/λ)`, nula en
 * el suelo, máxima a `πλ/4` y nula otra vez a `πλ`. Aquí se toma el centro de
 * cada horquilla: 3 m/s a 30 m de día, 2,5 m/s a 8 m de noche.
 *
 * La fuerza crece con el calor del suelo de día (`calorDelSuelo`) y con el
 * enfriamiento de noche (`frioDelSuelo`), y **se apaga cuando el viento del
 * parte manda**: «background flows with strengths of only 2–3 m s⁻¹ can have
 * far reaching effects on the structure of the downslope flows and even their
 * existence» (Zardi y Whiteman, 2.2.5.3). Entera con menos de un metro por
 * segundo de viento, nada con tres.
 *
 * **La brisa a lo largo del valle no está.** La mueve la diferencia de presión
 * entre el aire del valle y el de la llanura de al lado (el mismo capítulo,
 * 2.3: de 3 a 10 m/s en el centro del valle), y para eso hay que saber qué es
 * un valle, hacia dónde abre y cuánto aire cabe en él: no sale de mirar la
 * pendiente bajo el avión. La de ladera sí.
 *
 * Sin three.js: entra el sitio y sale el aire, para poder probarlo sin volar.
 * Unidades SI. Norte es −Z y este +X, como en el resto del juego.
 */

/**
 * **La pendiente más fuerte que se cree la cuenta lineal**, adimensional.
 *
 * Tres décimas, unos diecisiete grados: el orden de pendiente a partir del que
 * el flujo neutro se despega a sotavento (Wood, 1995, la pone en función de
 * la anchura del monte y de su rugosidad; Britter, Hunt y Richards, *QJRMS*
 * 107, 1981, midieron el régimen lineal en una colina de 0,26). La pendiente
 * alisada que se pasa de aquí se queda aquí: con veinte nudos son tres metros
 * por segundo, lo fuerte de una ladera buena de vuelo a vela.
 */
export const PENDIENTE_MAXIMA = 0.3;

/**
 * La altura más baja con la que se alisa el relieve, m: la escala del mapa de
 * alturas, por debajo de la cual alisar menos solo enseñaría las aristas de
 * la malla.
 */
const ALISADO_MINIMO = 20;

/** Cuántas direcciones por anillo: cuatro diámetros. */
const DIRECCIONES = 8;

/**
 * **Los anillos**: su radio, en unidades de la altura, y su peso.
 *
 * Con `t = r/z`, el núcleo de Poisson le da a la pendiente media del anillo
 * `t` el peso `ρ(t) = (3/2)·t³/(1 + t²)^{5/2}`, que suma uno y cuya
 * acumulada es `F(t) = 1 − (3/2)·W^{−½} + (1/2)·W^{−3/2}` con `W = 1 + t²`.
 * La cola es larga —a diez alturas queda el 15 %, a cuarenta el 4 %—, así
 * que los tramos van doblando su radio hasta cuarenta alturas, cada uno con
 * su peso y su anillo en la mediana del tramo. Lo de más allá no se reparte
 * entre los de dentro: en un monte de verdad, que se acaba, eso inflaba la
 * subida un cuarto a media altura (medido contra la cresta de Agnesi). En una
 * pendiente uniforme e infinita da el 96 % de la pendiente; esa no existe.
 */
const ANILLOS: readonly { readonly t: number; readonly peso: number }[] = (() => {
  const F = (t: number): number => {
    const W = 1 + t * t;
    return 1 - 1.5 / Math.sqrt(W) + 0.5 / (W * Math.sqrt(W));
  };
  const bordes = [0, 0.6, 1.2, 2.5, 5, 10, 20, 40];
  const anillos: { t: number; peso: number }[] = [];
  for (let i = 0; i + 1 < bordes.length; i++) {
    const a = F(bordes[i]!);
    const b = F(bordes[i + 1]!);
    const meta = 0.5 * (a + b);
    let lo = bordes[i]!;
    let hi = bordes[i + 1]!;
    for (let k = 0; k < 50; k++) {
      const mid = 0.5 * (lo + hi);
      if (F(mid) < meta) lo = mid;
      else hi = mid;
    }
    anillos.push({ t: 0.5 * (lo + hi), peso: b - a });
  }
  return anillos;
})();

/** Los anillos, en alturas y con su peso. Para la prueba. */
export const ANILLOS_DEL_ALISADO = ANILLOS;

/** El suelo que ve el aire: la cota, con el agua como una lámina plana. */
export type CotaDelAire = (x: number, z: number) => number;

/**
 * **El ancho de la franja en la que se funden los dos mapas**, m, por dentro
 * del borde del mapa fino.
 *
 * El relieve sale de dos mapas: el fino de casa, de pocos metros por muestra,
 * y el de fuera —el del horizonte, de trescientos, o el fino de un vecino—.
 * Al cruzar el borde el suelo salta: medido sobre tierra con
 * `scripts/ver-costura.mjs`, hasta 139 m en cuatro metros en Los Rodeos y 49
 * en El Hierro. Para el aire eso es un acantilado, y con el viento de través
 * la ladera lo subía al tope —tres metros por segundo— en una raya a lo largo
 * de la costura, donde el monte no tiene nada. Fundiendo los dos mapas en dos
 * kilómetros el escalón se reparte en una pendiente de centésimas.
 */
export const FUNDIDO_DE_LA_COSTURA = 2000;

/**
 * **La cota sin la costura**: la del mapa fino lejos de su borde; en la
 * franja de `FUNDIDO_DE_LA_COSTURA` metros junto a él, fundida poco a poco con
 * la del mapa de fuera, que es la que hay al otro lado; y fuera, la de fuera.
 * Sin mapa de fuera, la fina tal cual.
 *
 * `fina` es la cota de siempre (que fuera del mapa fino ya da la de fuera),
 * `deFuera` la del mapa de fuera o `null`, y `mitad` la mitad del lado del
 * mapa fino, centrado en el origen.
 */
export function cotaSinCostura(
  fina: CotaDelAire,
  deFuera: (x: number, z: number) => number | null,
  mitad: () => number,
): CotaDelAire {
  return (x, z) => {
    const h = fina(x, z);
    const borde = mitad() - Math.max(Math.abs(x), Math.abs(z));
    if (!(borde >= 0) || borde >= FUNDIDO_DE_LA_COSTURA) return h;
    const fuera = deFuera(x, z);
    if (fuera === null) return h;
    const s = borde / FUNDIDO_DE_LA_COSTURA;
    return fuera + (h - fuera) * s * s * (3 - 2 * s);
  };
}

/**
 * **La pendiente del relieve alisada a la altura `alto`**, adimensional, en
 * la dirección en que sube el suelo. Escribe en `salida` y la devuelve.
 *
 * Son `7 × 8` muestras de la cota. Ver `ANILLOS`.
 */
export function pendienteAlisada(
  cota: CotaDelAire,
  x: number,
  z: number,
  alto: number,
  salida: { x: number; z: number },
): { x: number; z: number } {
  const escala = Math.max(ALISADO_MINIMO, alto);
  let gx = 0;
  let gz = 0;
  for (let i = 0; i < ANILLOS.length; i++) {
    const anillo = ANILLOS[i]!;
    const r = anillo.t * escala;
    // Los anillos se giran medio paso entre sí, para mirar en dieciséis rumbos.
    const giro = (i % 2) * (Math.PI / DIRECCIONES);
    let sx = 0;
    let sz = 0;
    for (let k = 0; k < DIRECCIONES / 2; k++) {
      const a = giro + (2 * Math.PI * k) / DIRECCIONES;
      const ex = Math.sin(a);
      const ez = Math.cos(a);
      // La diferencia entre los dos lados: la cota media no cuenta.
      const d = cota(x + ex * r, z + ez * r) - cota(x - ex * r, z - ez * r);
      sx += d * ex;
      sz += d * ez;
    }
    // Pendiente media del anillo: (1/(π·r))·∮h·ê·dθ = (2/(N·r))·Σ h·ê.
    gx += ((2 * anillo.peso) / (DIRECCIONES * r)) * sx;
    gz += ((2 * anillo.peso) / (DIRECCIONES * r)) * sz;
  }
  salida.x = gx;
  salida.z = gz;
  return salida;
}

/**
 * **Lo que sube el aire por la ladera**, m/s, positivo hacia arriba: el
 * viento por la pendiente alisada, `w = U·∇h`, con la pendiente recortada a
 * `PENDIENTE_MAXIMA`.
 *
 * `vientoX` y `vientoZ` son el viento a esta altura, hacia donde va (m/s).
 */
export function subidaDeLadera(
  pendiente: { readonly x: number; readonly z: number },
  vientoX: number,
  vientoZ: number,
): number {
  const p = Math.hypot(pendiente.x, pendiente.z);
  if (!(p > 0)) return 0;
  const recorte = p > PENDIENTE_MAXIMA ? PENDIENTE_MAXIMA / p : 1;
  return (vientoX * pendiente.x + vientoZ * pendiente.z) * recorte;
}

/** La brisa de día, m/s en su máximo, y a qué altura sopla más, m. Ver arriba. */
export const BRISA_DE_DIA = 3;
export const CHORRO_DE_DIA = 30;
/** La de noche, igual. */
export const BRISA_DE_NOCHE = 2.5;
export const CHORRO_DE_NOCHE = 8;

/**
 * Con qué viento del parte se apagan las brisas, m/s: enteras por debajo del
 * primero, nada por encima del segundo. Zardi y Whiteman, 2.2.5.3.
 */
const BRISA_ENTERA_HASTA = 1;
const BRISA_NINGUNA_DESDE = 3;

/**
 * La pendiente con la que empieza a haber brisa, y con la que ya es entera.
 * En el llano no hay ladera por la que subir ni bajar, y la dirección de una
 * pendiente de un metro en un kilómetro es ruido del mapa. Es una rampa de
 * costura, no de libro: las simulaciones de Schumann (1990) que resume el
 * capítulo van de 2° a 30°.
 */
const PENDIENTE_SIN_BRISA = 0.02;
const PENDIENTE_CON_BRISA = 0.05;

/** El lado de la cruz con la que se mide la pendiente de la brisa, m. */
const PASO_DE_LA_BRISA = 60;

/**
 * **La forma de Prandtl**, de 0 a 1: `e^{−n/λ}·sen(n/λ)` normalizada a uno en
 * su máximo, que está a `πλ/4` del suelo (`chorro`). Por encima de `πλ`, cero:
 * el contraflujo débil que da Prandtl ahí arriba se lo come cualquier viento.
 */
export function formaDePrandtl(alto: number, chorro: number): number {
  if (!(alto > 0) || !(chorro > 0)) return 0;
  const lambda = (4 * chorro) / Math.PI;
  const n = alto / lambda;
  if (n >= Math.PI) return 0;
  return (Math.exp(-n) * Math.sin(n)) / (Math.exp(-Math.PI / 4) * Math.SQRT1_2);
}

/**
 * **Cuánto se enfría el suelo de noche**, de 0 a 1: lo que mueve la
 * catabática. Es la otra mitad de `calorDelSuelo`, con el mismo reloj: de día
 * nada; desde las siete de la tarde crece en hora y media, y se va en la
 * última hora antes de las ocho, cuando el sol vuelve a calentar las laderas.
 * Con el cielo cubierto se enfría menos —las nubes devuelven el calor—, con la
 * misma proporción con la que tapan el sol en `calorDelSuelo`. Sobre el agua,
 * nada.
 */
export function frioDelSuelo(horaSolar: number, tapadura: number, sobreAgua: boolean): number {
  if (sobreAgua || !Number.isFinite(horaSolar)) return 0;
  const h = ((horaSolar % 24) + 24) % 24;
  // Horas desde las siete de la tarde; la noche dura trece.
  const t = (((h - 19) % 24) + 24) % 24;
  if (t >= 13) return 0;
  const noche = Math.max(0, Math.min(1, t / 1.5, 13 - t));
  const cielo = 1 - 0.75 * Math.max(0, Math.min(1, tapadura || 0));
  return noche * cielo;
}

/**
 * **La brisa de ladera aquí**, m/s, en `salida`: por la pendiente hacia
 * arriba de día y hacia abajo de noche, con su componente vertical.
 *
 * `pendiente` es la del suelo de debajo, a la escala de la brisa; `alto`, la
 * altura sobre el suelo; `calor` y `frio`, de 0 a 1; `parte`, la fuerza del
 * viento del parte, m/s.
 */
export function brisaDeLadera(
  pendiente: { readonly x: number; readonly z: number },
  alto: number,
  calor: number,
  frio: number,
  parte: number,
  salida: { x: number; y: number; z: number },
): { x: number; y: number; z: number } {
  salida.x = 0;
  salida.y = 0;
  salida.z = 0;
  const s = Math.hypot(pendiente.x, pendiente.z);
  const cuesta = Math.max(
    0,
    Math.min(1, (s - PENDIENTE_SIN_BRISA) / (PENDIENTE_CON_BRISA - PENDIENTE_SIN_BRISA)),
  );
  const calma = Math.max(
    0,
    Math.min(1, (BRISA_NINGUNA_DESDE - parte) / (BRISA_NINGUNA_DESDE - BRISA_ENTERA_HASTA)),
  );
  if (!(cuesta > 0) || !(calma > 0)) return salida;
  // De día, hacia arriba; de noche, hacia abajo. Una de las dos es cero.
  const c = Math.max(0, Math.min(1, calor || 0));
  const f = Math.max(0, Math.min(1, frio || 0));
  const u =
    BRISA_DE_DIA * c * formaDePrandtl(alto, CHORRO_DE_DIA) -
    BRISA_DE_NOCHE * f * formaDePrandtl(alto, CHORRO_DE_NOCHE);
  if (u === 0) return salida;
  const v = u * cuesta * calma;
  // Por la pendiente: lo horizontal con el coseno, lo vertical con el seno.
  const coseno = 1 / Math.sqrt(1 + s * s);
  salida.x = (v * coseno * pendiente.x) / s;
  salida.z = (v * coseno * pendiente.z) / s;
  salida.y = v * coseno * s;
  return salida;
}

/**
 * **El aire de la ladera que nota el avión**, con lo que cuesta mirarlo
 * medido: la pendiente alisada no se vuelve a calcular en cada fotograma, sino
 * cuando el avión se ha movido lo bastante para que cambie, que es una cuarta
 * parte de la escala a la que se alisa (diez metros como poco), o cuando la
 * altura cambia más de un sexto. A setenta metros por segundo y trescientos de
 * altura, una vez por segundo: cincuenta y seis cotas por segundo, y cuatro
 * más para la brisa cuando se está dentro de su capa.
 */
export class AireDeLaLadera {
  /** Lo que sube el viento de ladera ahora, m/s. Para el banco. */
  subeLaLadera = 0;
  /** La brisa de ladera ahora, m/s. Para el banco. */
  readonly brisa = { x: 0, y: 0, z: 0 };
  /** La suma de los dos, lo que se le da al modelo. */
  readonly ahora = { x: 0, y: 0, z: 0 };
  /** Cuántas cotas se han pedido. Para la prueba de lo que cuesta. */
  cotasPedidas = 0;

  private readonly alisada = { x: 0, z: 0 };
  private alisadaEn = { x: NaN, z: NaN, alto: NaN };
  private readonly local = { x: 0, z: 0 };
  private localEn = { x: NaN, z: NaN };
  private readonly cota: CotaDelAire;
  private readonly cotaSinContar: CotaDelAire;

  constructor(cota: CotaDelAire) {
    this.cotaSinContar = cota;
    this.cota = (x, z) => {
      this.cotasPedidas++;
      return cota(x, z);
    };
  }

  /**
   * Lo que subiría el viento de ladera en otro sitio, sin tocar lo guardado
   * ni contar las cotas. Para el banco.
   */
  subidaEn(
    x: number,
    z: number,
    alto: number,
    viento: { readonly x: number; readonly z: number },
  ): number {
    const g = pendienteAlisada(this.cotaSinContar, x, z, alto, { x: 0, z: 0 });
    return subidaDeLadera(g, viento.x, viento.z);
  }

  /** La cota que ve el aire en un punto, m, sin contarla. Para el banco. */
  cotaEn(x: number, z: number): number {
    return this.cotaSinContar(x, z);
  }

  /** Se olvida lo mirado: al cambiar de escenario, el suelo es otro. */
  olvidar(): void {
    this.alisadaEn.x = NaN;
    this.localEn.x = NaN;
  }

  /**
   * **Un paso**: el aire de la ladera en `(x, z)` a `alto` metros del suelo,
   * con el viento del parte a esa altura, el calor y el frío del suelo y la
   * fuerza del parte a diez metros. En tierra, nada: el avión rueda pegado al
   * suelo que sigue el aire.
   */
  paso(
    x: number,
    z: number,
    alto: number,
    enTierra: boolean,
    vientoX: number,
    vientoZ: number,
    parte: number,
    calor: number,
    frio: number,
  ): { x: number; y: number; z: number } {
    this.subeLaLadera = 0;
    this.brisa.x = 0;
    this.brisa.y = 0;
    this.brisa.z = 0;
    const a = this.ahora;
    a.x = 0;
    a.y = 0;
    a.z = 0;
    if (enTierra || !(alto > 0)) return a;
    if (vientoX !== 0 || vientoZ !== 0) {
      const escala = Math.max(ALISADO_MINIMO, alto);
      const e = this.alisadaEn;
      if (
        !(Math.hypot(x - e.x, z - e.z) < Math.max(10, escala / 4)) ||
        !(Math.abs(escala - e.alto) < escala / 6)
      ) {
        pendienteAlisada(this.cota, x, z, escala, this.alisada);
        e.x = x;
        e.z = z;
        e.alto = escala;
      }
      this.subeLaLadera = subidaDeLadera(this.alisada, vientoX, vientoZ);
    }
    /*
     * La brisa, solo dentro de su capa y con calma: fuera de ahí no se mira
     * el suelo para ella.
     */
    // La capa de Prandtl llega a πλ, cuatro veces la altura del chorro.
    const capa = 4 * Math.max(CHORRO_DE_DIA, CHORRO_DE_NOCHE);
    if (alto < capa && parte < BRISA_NINGUNA_DESDE && (calor > 0 || frio > 0)) {
      const l = this.localEn;
      if (!(Math.hypot(x - l.x, z - l.z) < 15)) {
        const d = PASO_DE_LA_BRISA;
        this.local.x = (this.cota(x + d, z) - this.cota(x - d, z)) / (2 * d);
        this.local.z = (this.cota(x, z + d) - this.cota(x, z - d)) / (2 * d);
        l.x = x;
        l.z = z;
      }
      brisaDeLadera(this.local, alto, calor, frio, parte, this.brisa);
    }
    a.x = this.brisa.x;
    a.y = this.subeLaLadera + this.brisa.y;
    a.z = this.brisa.z;
    return a;
  }
}

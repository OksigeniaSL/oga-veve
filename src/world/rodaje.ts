/**
 * Por dónde se va rodando de un sitio a otro del aeropuerto.
 *
 * OpenStreetMap da las calles de rodaje como polilíneas sueltas: cincuenta y
 * cuatro trozos en Silvio Pettirossi, cada uno con su letra, sin decir en
 * ningún sitio cuál empalma con cuál. Para poder decirle a un niño «seguí la A
 * hasta la doble raya» hace falta antes saber que desde el puesto 14 se sale a
 * la M, la M lleva a la A y la A llega a la cabecera. Eso es un grafo, y esto
 * lo construye.
 *
 * Dos decisiones que hacen que funcione con datos reales:
 *
 * **Los nudos se juntan por cercanía, no por identidad.** Dos calles que se
 * cruzan en OSM comparten el nodo casi siempre, pero «casi» no vale: basta un
 * empalme dibujado con medio metro de diferencia para partir el aeropuerto en
 * dos mitades incomunicadas. Se redondean a una rejilla y santas pascuas.
 *
 * **Casi todos los empalmes son en T, no punta con punta.** Esto no se dedujo,
 * se midió: en Tenerife Norte, de las setenta puntas de calle, solo treinta
 * caen cerca de la punta de otra — pero **sesenta caen sobre el costado de
 * otra**. Una calle de rodaje termina en medio de otra, que es como se
 * construyen los aeropuertos. Soldando solo punta con punta, el grafo salía en
 * diecinueve trozos incomunicados y el mayor tenía siete nudos de cuarenta y
 * cinco: inservible.
 *
 * Así que antes de nada se hace el «nodado»: cada punta que cae sobre el
 * costado de otra calle se mete como vértice de esa calle. Después ya se puede
 * partir por vértices compartidos y soldar por cercanía.
 */

import { ANCHO_RODADURA, enElPavimentoDe, type Aerodrome, type Punto } from "./aerodrome";

/** A cuánto se consideran el mismo sitio dos puntas de calle, m. */
const SOLDADURA = 12;

/** Lado de la rejilla de redondeo. La mitad de la soldadura, para no perder pares. */
const REJILLA = SOLDADURA / 2;

export interface Tramo {
  /** Índice del nudo de salida. */
  readonly a: number;
  /** Índice del nudo de llegada. */
  readonly b: number;
  /** Metros que se recorren. */
  readonly largo: number;
  /** La letra de la calle, si la tiene. Es lo que se le enseña al jugador. */
  readonly ref: string | null;
  /** La geometría, para pintarla. Va de `a` a `b`. */
  readonly puntos: readonly Punto[];
  /**
   * Si esto es la pista y no una calle de rodaje.
   *
   * Hace falta fuera: para elegir una salida de pista hay que saber qué nudos
   * tienen de verdad una calle colgando, y no solo más pista.
   */
  readonly pista: boolean;
  /**
   * Lo que **cuesta** recorrerlo, que no siempre es lo que mide.
   *
   * Existe por la pista: está en el grafo porque después de aterrizar se rueda
   * por ella hasta la salida, pero no debe usarse como atajo para ir de un
   * lado del aeropuerto al otro. Con un coste alto el buscador solo la elige
   * cuando no hay otra, que es exactamente cuando estás encima.
   *
   * Sin esto, un aeropuerto con una calle paralela larga mandaba a todo el
   * mundo por la pista, que es de las cosas que más asustan a una torre.
   */
  readonly coste?: number;
  /**
   * Si por aquí no cabe el avión que se está volando.
   *
   * No es un dato del aeropuerto: depende de la envergadura. Un callejón
   * entre hangares por el que pasa la avioneta es un sitio donde el de
   * fuselaje ancho mete el ala dentro del hangar — medido en Silvio
   * Pettirossi, donde hay diecisiete edificios con una esquina a menos de
   * quince metros de un eje de calle y el peor a **cuatro y medio**.
   *
   * Contado jugando con el 747: «hay edificios en mitad de las calles de
   * rodadura y el ala del avión pasa a través de ellos, aquí no cabe un
   * avión».
   *
   * Y si el AIP no deja rodar por aquí con esa envergadura (H79): ver
   * `Aerodrome.restriccionesDeRodaje`.
   */
  readonly estrecho?: boolean;
  /**
   * Si es una raya pintada en la losa y nada más (`Aerodrome.taxiways`, H97): solo se engancha a ella quien
   * está encima. Ver `SOBRE_LA_RAYA`.
   */
  readonly soloPintada?: boolean;
}

export interface Grafo {
  readonly nudos: readonly Punto[];
  readonly tramos: readonly Tramo[];
  /** Tramos que salen de cada nudo, por índice de nudo. */
  readonly desde: readonly (readonly number[])[];
  /**
   * Si en ese punto hay pavimento por el que rodar: pista, calle o plataforma.
   *
   * Lo pregunta el buscador antes de tirar la recta que une un punto suelto
   * —el puesto, la doble raya, el avión— con la calle más cercana. Ver
   * `enganches`. Sin ella, cualquier recta vale, que es lo que hacía esto
   * antes y lo que siguen usando los grafos hechos a mano de las pruebas.
   */
  readonly rodable?: (p: Punto) => boolean;
  /**
   * Y si ese pavimento es **de una pista**. La recta del enganche no la
   * cuenta el buscador como pista, así que no puede ir por ella de gorra:
   * en Pedro Juan Caballero, a falta de calle, la raya del puesto a la
   * salida se enganchaba con doscientos treinta metros de recta **por encima
   * de la pista**. Ver `porPavimento`.
   */
  readonly enPista?: (p: Punto) => boolean;
  /**
   * La pista con un margen, para saber si quien busca camino **está** en
   * ella: ver «Y "en ella" es con el borde» en `buscarEnganches`.
   */
  readonly alBordeDeLaPista?: (p: Punto) => boolean;
  /** Y si es de una plataforma, que se cruza en recta. Ver `A_CAMPO_ABIERTO`. */
  readonly enPlataforma?: (p: Punto) => boolean;
}

/**
 * Cuánto se encarece un tramo por el que el avión no pasa sin rozar.
 *
 * Cuarenta: mucho más que la pista, porque esto no es una preferencia sino un
 * «por aquí no». Y **penalización y no prohibición**, por el mismo motivo que
 * con la pista: hay aeródromos donde la única salida del puesto es estrecha,
 * y dejar al avión sin ruta es peor que hacerle pasar justo. Lo que no puede
 * pasar es que se elija un callejón entre hangares **habiendo calle**.
 */
const PENALIZACION_ESTRECHO = 40;

/**
 * Lo que se le deja de sobra a cada punta de ala, en metros.
 *
 * Siete y medio. OACI pide entre 3 y 10,5 metros de margen entre la punta del
 * ala y un obstáculo según la clave de referencia del aeródromo; siete y
 * medio es el de la clave C, que es la de casi todos los campos del juego.
 */
const MARGEN_DE_ALA = 7.5;

/**
 * Cuánto se encarece rodar por la pista frente a rodar por una calle.
 *
 * Seis: lo bastante para que cualquier rodeo razonable por calles gane, y no
 * tanto como para que el buscador se rinda cuando el único camino es la pista
 * —que es lo que pasa nada más aterrizar—.
 */
const PENALIZACION_PISTA = 6;

/**
 * Cuánto se perdona más allá del borde de la pista al coser una calle, m.
 *
 * Cinco. Las puntas de calle de OpenStreetMap no caen exactamente en el borde:
 * unas se quedan un poco cortas y otras se pasan. Más margen que este ya
 * empezaría a coser calles que pasan **al lado** de la pista sin tocarla.
 */
const MARGEN_DE_PISTA = 5;

const clave = (p: Punto): string =>
  `${Math.round(p[0] / REJILLA)},${Math.round(p[1] / REJILLA)}`;

const largoDe = (puntos: readonly Punto[]): number => {
  let total = 0;
  for (let i = 0; i < puntos.length - 1; i++) {
    total += Math.hypot(
      puntos[i + 1]![0] - puntos[i]![0],
      puntos[i + 1]![1] - puntos[i]![1],
    );
  }
  return total;
};

/**
 * Construye el grafo de un aeródromo.
 *
 * Las calles de rodaje y, además, **la pista**: un avión que aterriza tiene que
 * poder salir de ella, y para el grafo la pista es una calle más —una por la
 * que solo se pasa con permiso, pero por la que se pasa—.
 */
/**
 * Cada cuánto se pone un nudo a lo largo de la pista, m.
 *
 * **Una pista de tres kilómetros tenía dos nudos y los de sus cruces con las
 * calles, y nada más.** Como el buscador de rutas se agarra al nudo más
 * cercano y no al punto más cercano, pedirle que llevara a un sitio del eje
 * que cayera entre dos cruces era pedirle un imposible: en Tenerife Norte, el
 * punto por donde había que entrar en la pista quedaba a ciento veintiún
 * metros del nudo más próximo, así que contestaba «no hay camino» y el juego
 * caía a la recta de emergencia — la que cruza la hierba. «Me sale
 * atravesando el jardín, pues ya ves.»
 *
 * Ochenta metros: la pista pasa a tener cuarenta nudos en vez de dos, cualquier
 * punto de ella queda a menos de cuarenta de uno, y el camino sale por el
 * asfalto. Cuarenta nudos más en un grafo de cientos no se nota en ninguna
 * parte.
 */
const PASO_DE_PISTA = 80;

/**
 * **A partir de qué distancia dos cruces son dos**, m: media soldadura. Más
 * cerca, como los arranques de dos rabos a tres o cuatro metros en la R de Los
 * Rodeos, son el mismo cruce dibujado dos veces y se sueldan como siempre; el
 * de la F con su chaflán y el de la R con el otro, a doce, no. Ver `nudoDe`.
 */
const CRUCES_DISTINTOS = SOLDADURA / 2;

/**
 * **Lo que se aparta de una calle una punta que ya está en ella**, m: menos
 * que esto, la punta se mete en la calle tal cual; más, es de otra cosa.
 */
const PEGADA = 1;

/**
 * **Lo más largo que puede ser lo que cuelga de una calle**, m: tres
 * soldaduras. Un chaflán de cruce en T mide quince o veinte; un rabo, diez.
 */
const COLGADA = 3 * SOLDADURA;

/**
 * **Las calles que cuelgan de `camino`**: las que tienen las dos puntas a
 * menos de una soldadura de él. Son los rabos de diez metros que OpenStreetMap
 * deja al borde de una paralela —el arranque de una línea de entrada a la
 * plataforma— y los chaflanes de un cruce en T: entran por un lado y acaban a
 * unos metros, sin ir a ninguna parte que no se alcance ya por la otra punta.
 *
 * Su punta lejana no se mete en `camino`. Se metía, porque cae a menos de una
 * soldadura, y la paralela de Los Rodeos se quedaba en zigzag entre su eje y
 * el borde de la plataforma, diez metros, de rabo en rabo, con uves en el
 * cruce de la F. El que rodaba por ella hacia el oeste, detrás de otro que
 * torcía por la F, tenía un tramo que «volvía» hacia el norte junto al del
 * otro, que bajaba: para `tramoDeFrente` iban de frente, y al que acababa de
 * aterrizar se le buscaba otra salida sin pasar por la paralela, que era
 * remontar la pista mil ciento cuarenta y cuatro metros hacia quien venía en
 * final (H41b). Lo que cuelga queda unido por su otra punta, la que está en la
 * calle; y su punta lejana, si es cruce de algo, por los cruces.
 *
 * Solo lo corto —`COLGADA`— y con una punta ya en la calle: una calle que sale
 * y vuelve a entrar, o una que se queda a unos metros por las dos puntas, no
 * cuelga de nada, y sus puntas se meten como siempre.
 */
function colgadasDe(
  camino: readonly Punto[],
  puntas: readonly { calle: number; p: Punto }[],
  propia: number,
  largos: readonly number[],
): Set<number> {
  const cerca = new Map<number, number>();
  const pegadas = new Set<number>();
  for (const { calle: j, p } of puntas) {
    if (j === propia || largos[j]! > COLGADA) continue;
    let d2 = Infinity;
    for (let k = 0; k < camino.length - 1 && d2 > SOLDADURA * SOLDADURA; k++) {
      const a = camino[k]!;
      const b = camino[k + 1]!;
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l2 = dx * dx + dy * dy;
      const t = l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
      const ex = p[0] - (a[0] + t * dx);
      const ey = p[1] - (a[1] + t * dy);
      d2 = Math.min(d2, ex * ex + ey * ey);
    }
    if (d2 <= SOLDADURA * SOLDADURA) cerca.set(j, (cerca.get(j) ?? 0) + 1);
    if (d2 <= PEGADA * PEGADA) pegadas.add(j);
  }
  return new Set([...cerca].filter(([j, n]) => n >= 2 && pegadas.has(j)).map(([j]) => j));
}

/** Lo que hay de `p` a la polilínea `camino`, m. */
function distanciaAlCamino(p: Punto, camino: readonly Punto[]): number {
  let d2 = Infinity;
  for (let k = 0; k < camino.length - 1; k++) {
    const a = camino[k]!;
    const b = camino[k + 1]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
    const ex = p[0] - (a[0] + t * dx);
    const ey = p[1] - (a[1] + t * dy);
    d2 = Math.min(d2, ex * ex + ey * ey);
  }
  return Math.sqrt(d2);
}

/** Parte una polilínea en trozos de como mucho `paso` metros. */
function densificar(path: Punto[], paso: number): Punto[] {
  const salida: Punto[] = [path[0]!];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!;
    const b = path[i]!;
    const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const trozos = Math.max(1, Math.ceil(largo / paso));
    for (let k = 1; k <= trozos; k++) {
      const t = k / trozos;
      salida.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return salida;
}

export function construirGrafo(
  aero: Aerodrome,
  /**
   * Media envergadura del avión que va a rodar, en metros.
   *
   * Cero —lo de siempre— deja el grafo como estaba: todas las calles valen.
   * Con un valor, los tramos que no dejan pasar el ala se encarecen. Ver
   * `PENALIZACION_ESTRECHO`.
   */
  semiala = 0,
): Grafo {
  /*
   * **Y la pista también es un camino por el que se rueda.**
   *
   * Estaba fuera del grafo, así que quien aterrizaba se encontraba con que la
   * ruta a casa **saltaba en línea recta** desde donde estaba hasta la calle
   * más cercana —hasta doscientos veinte metros—, cruzando la hierba: «lo de
   * salir por E4 me saca de la pista de asfalto».
   *
   * Y no era que la salida estuviera mal: es que no había manera de llegar a
   * ella rodando, porque el trozo de pista que hay entre las ruedas y la boca
   * de la salida no existía para el buscador.
   *
   * Va con un coste alto —ver `Tramo.coste`— para que se use solo cuando no
   * hay otra, que es justo cuando estás encima de ella.
   */
  const crudas = [
    ...aero.taxiways
      .filter((c) => c.path.length > 1)
      .map((c) => ({
        ref: c.ref ?? null,
        path: [...c.path] as Punto[],
        pista: false,
        soloPintada: !!c.soloPintada,
      })),
    ...aero.runways
      .filter((p) => p.centerline.length > 1)
      .map((p) => ({
        ref: p.ref ?? null,
        // **Partida en trozos**, y no de punta a punta. Ver `PASO_DE_PISTA`.
        path: densificar([...p.centerline] as Punto[], PASO_DE_PISTA),
        pista: true,
        soloPintada: false,
      })),
  ];

  /*
   * ── Coser las calles a la pista ──────────────────────────────────────────
   *
   * **Una calle que muere en el borde de la pista está conectada a la pista.**
   *
   * El nodado de abajo suelda puntas a doce metros, que es lo que mide una
   * soldadura entre dos calles. Pero una pista tiene cuarenta y cinco metros de
   * ancho, así que una calle de rodaje que llega hasta su borde se queda a
   * veintitrés del eje: para el grafo, a un mundo de distancia. Resultado: el
   * aeropuerto tenía la pista por un lado y las calles por otro, sin más
   * uniones que las de las dos cabeceras.
   *
   * De ahí salían dos cosas que se vieron jugando. Una, que no había ninguna
   * salida por intersección: para entrar en pista había que ir a la cabecera,
   * dos kilómetros y cuatro minutos de rodaje. Y otra, que al aterrizar la
   * ruta a casa saltaba en línea recta desde la pista hasta la calle más
   * cercana, por encima de la hierba — «salgo por E4 atravesando los
   * jardines».
   *
   * Así que la punta se **alarga hasta el eje** y ahí se suelda. El trozo que
   * se añade es medio ancho de pista de asfalto de verdad: es exactamente por
   * donde se entra y por donde se sale.
   */
  const pistas = aero.runways.filter((p) => p.centerline.length > 1);
  for (const calle of crudas) {
    if (calle.pista) continue;
    for (const extremo of [0, calle.path.length - 1]) {
      const p = calle.path[extremo]!;
      let mejor: { d: number; q: Punto } | null = null;
      for (const pista of pistas) {
        const media = (pista.widthM ?? 45) / 2;
        for (let i = 0; i < pista.centerline.length - 1; i++) {
          const a = pista.centerline[i]!;
          const b = pista.centerline[i + 1]!;
          const dx = b[0] - a[0];
          const dy = b[1] - a[1];
          const l2 = dx * dx + dy * dy;
          if (l2 < 1) continue;
          const t = Math.max(
            0,
            Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2),
          );
          const q: Punto = [a[0] + dx * t, a[1] + dy * t];
          const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
          // Ni pegada ya —eso lo resuelve el nodado— ni en el campo: solo las
          // que mueren dentro del asfalto de la pista o justo en su borde.
          if (d > media + MARGEN_DE_PISTA) continue;
          if (!mejor || d < mejor.d) mejor = { d, q };
        }
      }
      if (!mejor || mejor.d < 0.5) continue;
      if (extremo === 0) calle.path.unshift(mejor.q);
      else calle.path.push(mejor.q);
    }
  }

  // ── Nodado: meter cada punta ajena en el costado sobre el que cae ────────
  //
  // Se inserta **el punto de la punta**, no su proyección, para que las dos
  // calles compartan coordenadas exactas. El desvío es como mucho la
  // soldadura, doce metros, que sobre una calle de veintitrés de ancho no se
  // nota y a cambio hace que el aeropuerto sea uno solo. Menos la punta
  // lejana de lo que cuelga de la calle: ver `colgadasDe`.
  const puntas: { calle: number; p: Punto }[] = [];
  crudas.forEach((c, i) => {
    puntas.push({ calle: i, p: c.path[0]! });
    puntas.push({ calle: i, p: c.path[c.path.length - 1]! });
  });

  const largos = crudas.map((c) => largoDe(c.path));
  /*
   * **Y una punta que ya está en otra calle no se mete en una tercera** que
   * pasa a unos metros. Ya está unida por la suya; metida en la tercera, la
   * torcía hasta ella. En el cruce de la F de Los Rodeos, el arranque del
   * chaflán del oeste, que está en la R, caía a once metros y medio del
   * chaflán del este, y éste iba de la R al arranque del otro y volvía a la
   * F: un paso atrás de doce metros que, junto al camino del que venía
   * detrás por la R, era ir de frente con él (`tramoDeFrente`), y al que
   * acababa de aterrizar se le mandaba a remontar la pista (H41c).
   */
  /*
   * Y solo si las dos calles ya se tocan por otro sitio: un anillo de
   * plataforma que pasa a unos metros del cruce de las calles que llegan a
   * él —Pedro Juan Caballero— no tiene otra unión que esa, y sin ella se
   * quedaba fuera del grafo con todas sus salidas.
   */
  const puntosDe = crudas.map((c) => new Set(c.path.map((q) => `${q[0]},${q[1]}`)));
  const seTocan = (i: number, j: number): boolean => {
    for (const k of puntosDe[j]!) if (puntosDe[i]!.has(k)) return true;
    return false;
  };
  // Con la caja de cada calle, para no medir contra las setecientas de Barajas por punta.
  const cajas = crudas.map((c) => {
    const xs = c.path.map((q) => q[0]);
    const ys = c.path.map((q) => q[1]);
    return [Math.min(...xs) - PEGADA, Math.max(...xs) + PEGADA, Math.min(...ys) - PEGADA, Math.max(...ys) + PEGADA] as const;
  });
  const yaEnOtra = puntas.map(({ calle: j, p }) =>
    crudas.some((c, k) => {
      if (k === j) return false;
      const [x0, x1, y0, y1] = cajas[k]!;
      return p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1 && distanciaAlCamino(p, c.path) <= PEGADA;
    }),
  );
  crudas.forEach((calle, i) => {
    const colgadas = colgadasDe(calle.path, puntas, i, largos);
    const nuevo: Punto[] = [calle.path[0]!];
    for (let k = 0; k < calle.path.length - 1; k++) {
      const a = calle.path[k]!;
      const b = calle.path[k + 1]!;
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l2 = dx * dx + dy * dy;
      if (l2 > 0) {
        const encima: { t: number; p: Punto }[] = [];
        for (let q = 0; q < puntas.length; q++) {
          const { calle: j, p } = puntas[q]!;
          if (j === i) continue;
          const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2;
          if (t <= 0.001 || t >= 0.999) continue;
          const d = Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
          // La punta de lo que cuelga de esta calle no la tuerce. Ver `colgadasDe`.
          if (d > PEGADA && (colgadas.has(j) || (yaEnOtra[q] && seTocan(i, j)))) continue;
          if (d <= SOLDADURA) encima.push({ t, p });
        }
        encima.sort((x, y) => x.t - y.t);
        for (const { p } of encima) {
          const ultimo = nuevo[nuevo.length - 1]!;
          if (Math.hypot(ultimo[0] - p[0], ultimo[1] - p[1]) > 0.5)
            nuevo.push(p);
        }
      }
      nuevo.push(b);
    }
    calle.path = nuevo;
  });

  // ── Cuántas calles pasan por cada vértice ────────────────────────────────
  const usos = new Map<string, number>();
  for (const c of crudas) {
    const vistos = new Set<string>();
    for (const p of c.path) {
      const k = clave(p);
      if (vistos.has(k)) continue;
      vistos.add(k);
      usos.set(k, (usos.get(k) ?? 0) + 1);
    }
  }

  /*
   * Y **qué puntos son cruce de verdad**: el mismo punto, al milímetro, en dos
   * calles o más. Después del nodado lo son todos los cruces —la punta ajena
   * se mete tal cual—, y no depende de la rejilla de `clave`, que no es la
   * misma con el aeródromo corrido. Ver `nudoDe`.
   */
  const enCalles = new Map<string, number>();
  for (const c of crudas) {
    const vistos = new Set<string>();
    for (const p of c.path) {
      const k = `${p[0]},${p[1]}`;
      if (vistos.has(k)) continue;
      vistos.add(k);
      enCalles.set(k, (enCalles.get(k) ?? 0) + 1);
    }
  }
  /*
   * Menos en la pista: sus cruces están en el eje, unidos por trozos de pista
   * que cuestan seis veces lo suyo (`PENALIZACION_PISTA`), y dos bocas a unos
   * metros se han soldado siempre en una. Sin soldar, en El Hierro el JAZ 20
   * que para a 815 m por la 16 volvía 291 m por la pista para coger otra.
   */
  const deLaPista = new Set<string>();
  for (const c of crudas) if (c.pista) for (const p of c.path) deLaPista.add(`${p[0]},${p[1]}`);
  const esCruce = (p: Punto): boolean =>
    (enCalles.get(`${p[0]},${p[1]}`) ?? 0) > 1 && !deLaPista.has(`${p[0]},${p[1]}`);

  // ── Partir por los cruces ────────────────────────────────────────────────
  const trozos: {
    ref: string | null;
    path: readonly Punto[];
    pista: boolean;
    soloPintada: boolean;
  }[] = [];
  for (const calle of crudas) {
    let trozo: Punto[] = [];
    for (let i = 0; i < calle.path.length; i++) {
      const p = calle.path[i]!;
      trozo.push(p);
      /*
       * Se parte en los cruces y, **en la pista, en cada vértice**.
       *
       * Los nudos del grafo son las puntas de los trozos, así que partir solo
       * por los cruces dejaba la pista entera como un trozo único: tres
       * kilómetros con un nudo en cada punta. Y como el buscador se agarra al
       * nudo más cercano, entrar en la pista por un sitio que no fuera un
       * cruce era imposible — ciento veintiún metros hasta el nudo más
       * próximo, medido en Tenerife Norte. Partida cada ochenta metros, se
       * entra por donde toca. Ver `PASO_DE_PISTA`.
       */
      const corta = calle.pista || (usos.get(clave(p)) ?? 0) > 1;
      if (i > 0 && i < calle.path.length - 1 && corta) {
        trozos.push({ ref: calle.ref, path: trozo, pista: calle.pista, soloPintada: calle.soloPintada });
        trozo = [p];
      }
    }
    if (trozo.length > 1)
      trozos.push({ ref: calle.ref, path: trozo, pista: calle.pista, soloPintada: calle.soloPintada });
  }

  // ── Soldar los nudos ─────────────────────────────────────────────────────
  const nudos: Punto[] = [];
  /** Si cada nudo nació de un cruce de verdad. Ver `esCruce`. */
  const deCruce: boolean[] = [];
  /*
   * **Y dos cruces distintos no son un nudo**, aunque estén a menos de una
   * soldadura. La soldadura es para la punta de una calle que se queda corta
   * o se pasa de la otra; un cruce ya está unido por sus calles. En el cruce
   * de la F con la paralela de Los Rodeos, el de la F con su chaflán y el de
   * la R con el otro chaflán están a doce metros, y soldados en uno, el que
   * torcía por la F desde el oeste llegaba por la R hasta el nudo y volvía
   * ocho metros hacia el este para coger la F: ese paso atrás, junto al
   * camino del que venía detrás por la R, era ir de frente con él
   * (`tramoDeFrente`), y al que acababa de aterrizar se le mandaba a remontar
   * la pista (H41b, H41c).
   */
  const nudoDe = (p: Punto): number => {
    const cruce = esCruce(p);
    for (let i = 0; i < nudos.length; i++) {
      const n = nudos[i]!;
      const d = Math.hypot(n[0] - p[0], n[1] - p[1]);
      if (d <= SOLDADURA && !(cruce && deCruce[i] && d > CRUCES_DISTINTOS)) return i;
    }
    nudos.push(p);
    deCruce.push(cruce);
    return nudos.length - 1;
  };

  /*
   * Los edificios, con su caja envolvente, para no medir contra los ciento
   * treinta y cinco de Asunción en cada tramo.
   */
  const estorbos = (aero.buildings ?? []).map((e) => {
    const xs = e.polygon.map((p) => p[0]);
    const ys = e.polygon.map((p) => p[1]);
    return {
      poligono: e.polygon,
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minY: Math.min(...ys),
      maxY: Math.max(...ys),
    };
  });

  // Por dónde no deja rodar el AIP con esta envergadura (H79). Ver `Aerodrome.restriccionesDeRodaje`.
  const prohibidas = (aero.restriccionesDeRodaje ?? []).filter((r) => 2 * semiala > r.masDeM);

  const tramos: Tramo[] = [];
  for (const t of trozos) {
    const a = nudoDe(t.path[0]!);
    const b = nudoDe(t.path[t.path.length - 1]!);
    if (a === b) continue;
    const path = t.path;
    const largo = largoDe(path);
    /*
     * Y si el ala no pasa, el tramo se encarece. La pista nunca es estrecha:
     * es lo más ancho que hay y además tiene su propia penalización.
     */
    const estrecho =
      !t.pista && semiala > 0 && (aprieta(path, estorbos, semiala) || prohibidas.some((r) => vaPor(path, t.ref, r)));
    const base = t.pista ? largo * PENALIZACION_PISTA : largo;
    tramos.push({
      a,
      b,
      largo,
      ref: t.ref,
      puntos: path,
      pista: !!t.pista,
      estrecho,
      coste: estrecho ? base * PENALIZACION_ESTRECHO : base,
      ...(t.soloPintada ? { soloPintada: true } : {}),
    });
  }

  const desde: number[][] = nudos.map(() => []);
  tramos.forEach((t, i) => {
    desde[t.a]!.push(i);
    desde[t.b]!.push(i);
  });

  return {
    nudos,
    tramos,
    desde,
    rodable: pavimentoGuardado(aero, "todo", MARGEN_DEL_PAVIMENTO),
    enPista: pavimentoGuardado(aero, "pista", 0),
    alBordeDeLaPista: pavimentoGuardado(aero, "pista", AL_BORDE_DE_LA_PISTA),
    enPlataforma: pavimentoGuardado(aero, "plataforma", MARGEN_DEL_PAVIMENTO),
  };
}

/**
 * **Las calles de plataforma que publica el AIP para un puesto, y las demás encarecidas** (H85):
 * la casilla 20 de Fuerteventura dice por qué A y por qué L se sale de cada puesto y se llega a él
 * —«PRKG from 11 to 18: assigned stand - TWY A1 - L2»—, y que se sigue siempre salvo que esté
 * cerrada. `todas` son las letras de plataforma del campo, las que nombra alguna de esas rutas; un
 * tramo de una que no es de `suyas` pesa como uno en el que no cabe el ala. Encarecido y no
 * prohibido, como aquel: si no hay otra, se pasa. Las que no nombra ninguna —la paralela, las de
 * la pista— no cambian.
 */
export function grafoPorSusCalles(grafo: Grafo, suyas: readonly string[], todas: ReadonlySet<string>): Grafo {
  let delGrafo = POR_SUS_CALLES.get(grafo);
  if (!delGrafo) POR_SUS_CALLES.set(grafo, (delGrafo = new Map()));
  const clave = suyas.join("-");
  let hecho = delGrafo.get(clave);
  if (!hecho) {
    const tramos = grafo.tramos.map((t) =>
      t.ref !== null && todas.has(t.ref) && !suyas.includes(t.ref) && !t.estrecho
        ? { ...t, estrecho: true, coste: (t.coste ?? t.largo) * PENALIZACION_ESTRECHO }
        : t,
    );
    // Si no cambia ninguno, el mismo: lo que se guarda de un grafo, se guarda una vez.
    hecho = tramos.every((t, k) => t === grafo.tramos[k]) ? grafo : { ...grafo, tramos };
    // Y los enganches, que no miran lo que cuesta un tramo, los mismos.
    let enganchados = ENGANCHES_GUARDADOS.get(grafo);
    if (!enganchados) ENGANCHES_GUARDADOS.set(grafo, (enganchados = new Map()));
    ENGANCHES_GUARDADOS.set(hecho, enganchados);
    delGrafo.set(clave, hecho);
  }
  return hecho;
}

/** Ver `grafoPorSusCalles`: un campo tiene tres o cuatro rutas de plataforma distintas. */
const POR_SUS_CALLES = new WeakMap<Grafo, Map<string, Grafo>>();

/**
 * **Si un tramo es de los que el AIP prohíbe a esa envergadura** (H79): los de esa letra, o los que
 * van por esa línea, con sus dos puntas y su mitad en ella. El que la cruza no lo es.
 */
function vaPor(path: readonly Punto[], ref: string | null, r: { readonly calle?: string; readonly por?: readonly Punto[] }): boolean {
  if (r.calle !== undefined) return ref === r.calle;
  const por = r.por;
  if (!por || por.length < 2) return false;
  const mitad = path[Math.floor(path.length / 2)]!;
  return [path[0]!, mitad, path[path.length - 1]!].every((p) => aLaLinea(p, por) <= SOLDADURA / 2);
}

/**
 * Lo que se le perdona a un punto por caer fuera del pavimento dibujado, m:
 * **media calle de rodaje**.
 *
 * OpenStreetMap da las calles como un eje y un ancho, y las plataformas como
 * un polígono, y donde se juntan el dibujo no siempre se toca. En Los Rodeos,
 * entre la plataforma y la paralela quedan de siete a dieciséis metros sin
 * dibujar; en Tenerife Sur, las plataformas son islas con quince metros de
 * nada hasta la calle que las rodea. Y en la foto aérea que el juego pone
 * debajo, esas franjas son **hormigón**: es el dibujo el que está corto, no el
 * aeropuerto. Con un metro de holgura, la mitad de los puestos de Tenerife
 * Sur se quedaban sin salida.
 *
 * Media calle cose esas rendijas y no cose nada más: la hierba de verdad, la
 * que separa una paralela de su pista, son decenas de metros —ochenta y seis
 * en Los Rodeos—. Es la misma cuenta con la que la prueba de los dieciocho
 * campos dice qué es pisar hierba: ver `rodar-por-el-asfalto.test.ts`.
 */
export const MARGEN_DEL_PAVIMENTO = ANCHO_RODADURA / 2;

/**
 * Lo que puede quedar fuera del borde de la pista quien todavía está en
 * ella, m: lo que se apartan el eje de los datos y el del juego, que en El
 * Hierro son dos metros y pico, con margen. Ver `buscarEnganches`.
 */
const AL_BORDE_DE_LA_PISTA = 5;

/**
 * **Los puestos en los que se puede aparcar un avión: los que tienen
 * pavimento debajo**, y fuera de los edificios. Si un campo no tuviera
 * ninguno, se quedan todos, que sin puesto no hay juego. Lo usa
 * `puestosEnElAsfalto` en `plan-de-vuelo.ts`.
 *
 * Se miraba con `rodable`, y `rodable` lleva media calle de holgura
 * —`MARGEN_DEL_PAVIMENTO`— para que la raya pueda cruzar las rendijas que el
 * dibujo de OpenStreetMap deja entre una plataforma y su calle. Esa holgura es
 * para pasar, no para pararse: el avión se apoya en el asfalto **dibujado**,
 * que no la lleva, y un puesto que solo entra por ella deja el avión en la
 * tierra. Así aparcaba el JAZ 90 en Tenerife Sur, en un «puesto» que era el
 * centro de una línea de entrada (#191), y así se podía aparcar en treinta y
 * un puestos de Barajas y en dos de Silvio Pettirossi que quedan de cinco a
 * once metros fuera del asfalto, junto a su calle y sin plataforma dibujada
 * debajo. Lo comprueba `puestos-en-el-pavimento.test.ts` contra la rejilla
 * horneada, que es lo que pisan las ruedas.
 */
export function puestosEnElPavimento<P extends { readonly xy: Punto }>(
  puestos: readonly P[],
  aero: Aerodrome,
  grafo: Pick<Grafo, "rodable">,
): readonly P[] {
  const rodable = grafo.rodable;
  // `enElPavimento` con cajas: lo mismo, puesto a puesto, sin mirar las calles lejanas.
  const enElAsfalto = enElPavimentoDe(aero);
  const buenos = puestos.filter((p) => enElAsfalto(p.xy) && (!rodable || rodable(p.xy)));
  return buenos.length ? buenos : puestos;
}

/** El nudo más cercano a un punto, y a cuánto está. */
export function nudoCercano(
  grafo: Grafo,
  p: Punto,
): { nudo: number; distancia: number } {
  let nudo = -1;
  let distancia = Infinity;
  grafo.nudos.forEach((n, i) => {
    const d = Math.hypot(n[0] - p[0], n[1] - p[1]);
    if (d < distancia) {
      distancia = d;
      nudo = i;
    }
  });
  return { nudo, distancia };
}

export interface Ruta {
  /** Los tramos por los que se pasa, en orden y ya orientados. */
  readonly tramos: readonly {
    readonly ref: string | null;
    readonly puntos: readonly Punto[];
  }[];
  /** La polilínea completa, de principio a fin. */
  readonly puntos: readonly Punto[];
  /**
   * Metros de rodaje. **Metros, no coste.**
   *
   * Esto devolvía el coste de Dijkstra, que en la pista va multiplicado por
   * seis —ver `PENALIZACION_PISTA`—, y lo leía como distancia todo el que la
   * pedía. Medido en La Gomera: la ruta de vuelta a casa son 568 metros de
   * pista y 250 de calle, o sea unos 900, y aquí salía **3.720**. Con ese
   * número, `parDeSalida` comparaba puestos que no tocan la pista contra
   * puestos que sí con la vara de medir cambiada, el listón de «lo más que se
   * rueda para ir a despegar» se cruzaba sin rodar, y el jugador se quedaba
   * plantado en mitad del campo esperando una ruta que el juego creía
   * kilométrica.
   *
   * El coste sigue existiendo y sigue eligiendo el camino; lo que no puede es
   * llamarse metros.
   */
  readonly largo: number;
  /**
   * Lo que le costó al buscador, en metros equivalentes.
   *
   * Es lo que decide **qué** camino se elige —la pista va cara a propósito— y
   * no vale para medir nada del mundo. Se saca fuera para poder mirarlo.
   */
  readonly coste: number;
  /**
   * Si pasa por una calle en la que hay un avión parado. Solo pasa cuando no
   * hay otra: ver `Ocupados`.
   */
  readonly ocupada?: boolean;
  /**
   * Lo que la ruta se aparta del asfalto por sus dos puntas, m.
   *
   * Los tramos de en medio son aristas del grafo, o sea calles de rodaje; los
   * dos de las puntas los inventa el buscador para enganchar el principio y el
   * final, y son los únicos que pueden ir por la hierba. Quien llama lo usa
   * para descartar el atajo en diagonal por el campo.
   *
   * Lo dice el buscador y no se deduce mirando la polilínea, que era como se
   * hacía antes: desde que la ruta puede acabar **a mitad de arista** —ver
   * `recortada`—, su última pata puede ser calle de rodaje de verdad. En
   * Mariscal Estigarribia la calle entera es una sola arista de 262 m entre
   * dos nudos, y medir la polilínea daba un enganche de 203 m de asfalto: el
   * aeródromo se descartaba y el juego arrancaba ya autorizado.
   */
  readonly enganche: number;
  /** Las letras por las que se pasa, sin repetir seguidas. Es la instrucción. */
  readonly letras: readonly string[];
  /**
   * Desde qué punto de `puntos` la geometría es **exacta** y no se alisa, si
   * lo es.
   *
   * Lo usa la media vuelta del back-taxi: es un arco trazado con el radio de
   * giro de ese avión, y pasado por el quitatemblores y el redondeo de codos
   * salía convertido en un codo de 2,66 m —más cerrado de lo que el reactor
   * puede girar— pedido a seis metros por segundo. Ver `backTaxiDesde` en
   * `plan-de-vuelo.ts`.
   */
  readonly exactaDesde?: number;
  /**
   * Y hasta qué punto, si lo exacto no llega al final de la ruta.
   *
   * La media vuelta del back-taxi acaba la ruta —de ahí se despega—, pero la
   * de volver por la pista después de aterrizar no: detrás vienen la salida y
   * las calles hasta el puesto, y esas se alisan como siempre. Sin esto el
   * arco se quedaba sin marcar o las calles salían con codos de ángulo recto.
   * Ver `vueltaPorLaPista` en `plan-de-vuelo.ts`.
   */
  readonly exactaHasta?: number;
  /**
   * **En qué punto de `puntos` la ruta da la vuelta en seco**, si la da (H79): hasta ahí lleva el
   * tractor el avión, de espaldas, y desde ahí rueda hacia delante. La ruta empieza donde acaba el
   * empuje, y no donde la línea del puesto cruza la calle. Ver `pasandoElCruce`.
   */
  readonly vuelveEn?: number;
}

/**
 * **Dónde hay un avión parado en las calles**, y cuánto ocupa.
 *
 * Existe por Los Rodeos: aterrizando, la raya verde y el coche del sígame
 * llevaron por una calle en la que un avión del tráfico esperaba en su doble
 * raya para salir. «Eso es un accidente seguro.» Y lo es: una torre de verdad
 * no te manda rodar por encima de quien está esperando, te da otra calle.
 *
 * `radio` es lo que tienen que separarse los dos ejes para que las alas no se
 * toquen: las dos semialas y el margen de ala. Un tramo que pasa más cerca
 * de un punto ocupado se encarece —ver `POR_UN_OCUPADO`—, así que se elige
 * otro camino **si lo hay**.
 *
 * **Y son los de otras calles, no los de tu cola.** Quien va a la misma pista
 * que vos, por delante, no es un estorbo que rodear: es el de delante, y
 * detrás de él se espera. Eso lo decide quien llama, que es quien sabe a dónde
 * va cada uno; ver `ocupadosAhora` en `plan-de-vuelo.ts`.
 */
export interface Ocupados {
  readonly puntos: readonly Punto[];
  readonly radio: number;
}

/*
 * ── Lo que se paga por cada cosa, y en qué orden ──────────────────────────
 *
 * **La pista no es una calle, y eso no se compra con metros.** Antes todo iba
 * en un solo número: la pista a seis veces lo que mide y la calle con un avión
 * parado a veinte kilómetros de más. Y dos precios en la misma moneda se
 * cambian el uno por el otro: con un avión parado en la paralela de Los
 * Rodeos, mil quinientos metros de pista costaban nueve mil y la paralela
 * veinte mil, así que la raya mandaba por la pista. Es justo lo que no se
 * hace: en Los Rodeos la paralela existe precisamente para que la pista no
 * sea una calle.
 *
 * Así que el buscador lleva la cuenta en dos estados, y en cada uno la pista
 * vale otra cosa:
 *
 * - **Todavía en la pista**, que es quien acaba de aterrizar y rueda hacia
 *   una salida. Ahí la pista es por donde se está, y seguir por ella hasta la
 *   salida siguiente es lo normal si la de delante tiene a alguien esperando:
 *   se paga a seis, como siempre, y un avión parado pesa más que eso. Es lo
 *   que dice una torre: «siga hasta la próxima».
 * - **Ya fuera de ella**, que es todo lo demás: del puesto a la doble raya,
 *   de la salida al puesto, el avión que se salió de la raya a media calle.
 *   Ahí volver a meterse en una pista pesa más que cualquier otra cosa junta
 *   —ver `POR_METRO_DE_PISTA`—: se rueda por pista solo si no hay otro
 *   camino, y entonces lo menos posible, que es cruzarla o entrar en ella
 *   para despegar. Y un avión parado en otra calle se rodea si hay por dónde,
 *   pero **nunca por la pista**.
 *
 * Van sumados con escalas que no se pisan —ningún rodeo de calle llega a lo
 * que pesa un avión parado, ni cien aviones a lo que pesa un metro de pista—,
 * que es la forma de comparar por orden sin dejar de usar Dijkstra.
 */

/** Lo que pesa un metro de pista para quien ya la ha dejado. */
const POR_METRO_DE_PISTA = 1e10;

/** Lo que pesa un tramo con un avión parado. Ver `Ocupados`. */
const POR_UN_OCUPADO = 1e7;

/** Lo que dista un punto de una polilínea, m. */
function aLaLinea(p: Punto, linea: readonly Punto[]): number {
  let mejor = Infinity;
  for (let i = 0; i < linea.length - 1; i++) {
    const [ax, ay] = linea[i]!;
    const [bx, by] = linea[i + 1]!;
    const dx = bx - ax;
    const dy = by - ay;
    const l = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / l));
    mejor = Math.min(mejor, Math.hypot(p[0] - ax - t * dx, p[1] - ay - t * dy));
  }
  return mejor;
}

/** Si por esta línea pasa cerca algún avión parado. Ver `Ocupados`. */
function pasaPorUnOcupado(
  linea: readonly Punto[],
  ocupados: Ocupados | undefined,
): boolean {
  if (!ocupados?.puntos.length || linea.length < 2) return false;
  return ocupados.puntos.some((p) => aLaLinea(p, linea) < ocupados.radio);
}

/** Los tramos por los que pasa cerca algún avión parado. Ver `Ocupados`. */
function tramosOcupados(grafo: Grafo, ocupados: Ocupados | undefined): Set<number> {
  const ocupadosAqui = new Set<number>();
  if (!ocupados?.puntos.length) return ocupadosAqui;
  grafo.tramos.forEach((t, i) => {
    if (pasaPorUnOcupado(t.puntos, ocupados)) ocupadosAqui.add(i);
  });
  return ocupadosAqui;
}

/**
 * Lo que cuesta una recta de enganche en la cuenta del buscador: sus metros y,
 * si va por encima de una pista y ya se ha dejado la pista, lo que pesan esos
 * metros de pista. Una recta **no es gratis por no ser un tramo**: desde la
 * doble raya de la 02 de Silvio Pettirossi, llegar al eje por la calle y
 * rodar treinta y cuatro metros de pista perdía contra saltar cuarenta y
 * cuatro por encima de ella en recta, que la cuenta no veía como pista.
 */
function laRecta(grafo: Grafo, a: Punto, b: Punto, fuera: boolean): number {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const enPista = grafo.enPista;
  if (!fuera || !enPista || d < 1e-6) return d * POR_METRO_DE_RECTA;
  const n = Math.max(1, Math.ceil(d / MUESTRA));
  let dentro = 0;
  for (let k = 0; k < n; k++) {
    const s = (k + 0.5) / n;
    if (enPista([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s])) dentro++;
  }
  return d * POR_METRO_DE_RECTA + (dentro / n) * d * POR_METRO_DE_PISTA;
}

/**
 * **Y una recta cuesta el doble que la calle que va al mismo sitio.** Las
 * rectas del enganche son para juntarse con la calle, no para sustituirla: en
 * Los Rodeos, recalculando en la paralela a cuarenta metros de la calle de la
 * doble raya, dos rectas de cuarenta —por la paralela hasta la esquina y de
 * la esquina a la doble raya— empataban con las dos calles que hacen lo
 * mismo, y la raya salía como un codo sin calle. Al doble, la calle gana
 * siempre que exista; y donde no hay más remedio —cruzar una plataforma hasta
 * su calle—, la recta sigue saliendo.
 */
const POR_METRO_DE_RECTA = 2;

/**
 * Lo que cuesta recorrer tantos metros de un tramo: la clave con la que
 * compara el buscador y el coste en metros equivalentes, que es lo que se
 * cuenta hacia fuera. `fuera` es si ya se ha dejado la pista. Ver arriba.
 */
function precio(
  t: Tramo,
  metros: number,
  ocupado: boolean,
  fuera: boolean,
): { clave: number; coste: number } {
  const porMetro = t.largo > 0 ? (t.coste ?? t.largo) / t.largo : 1;
  const coste = metros * porMetro;
  return {
    clave:
      (t.pista && fuera ? metros * POR_METRO_DE_PISTA : 0) +
      (ocupado ? POR_UN_OCUPADO : 0) +
      coste,
    coste,
  };
}

/**
 * **Dónde se engancha un punto suelto a las calles**: el punto de un tramo
 * más cercano, no el nudo más cercano.
 *
 * ## El fallo que arregla, que salía por cinco sitios
 *
 * El buscador enganchaba cada punta de la ruta al **nudo** más cercano y tiraba
 * una recta hasta él. Y los nudos solo están donde se cruzan dos calles, así
 * que el más cercano puede quedar a cien metros y al otro lado de un césped:
 *
 * - En Los Rodeos, saliendo por la 30, la doble raya está sobre la paralela a
 *   mitad de campo, y el nudo más cercano era la punta de una salida rápida,
 *   pegada a la pista. La ruta iba hasta allí y volvía a la doble raya
 *   cruzando la hierba en diagonal: «me haces salir a la pista para volver a
 *   entrar atravesando el jardín».
 * - En Tenerife Sur, del puesto al primer nudo había ciento nueve metros, y
 *   treinta y ocho de ellos eran campo.
 * - Y al recalcular a mitad de camino, con el avión y la doble raya enganchados
 *   **al mismo nudo**, la ruta era una recta de noventa metros de un sitio a
 *   otro, por donde cayera. Medido en Guaraní.
 *
 * Todos los remiendos que tuvo esto —el recorte al destino, el no pasarse de
 * largo, la recta de emergencia— eran maneras de tapar ese salto. La causa era
 * enganchar en el nudo.
 *
 * ## Lo que se hace
 *
 * Se proyecta el punto sobre **cada tramo** y se engancha donde cae, partiendo
 * el tramo en dos: si el avión está a mitad de la paralela, la ruta sale de
 * ahí mismo, hacia un lado o hacia el otro. Y la recta que va del punto a la
 * calle **se mira**: tiene que ir por pavimento de punta a punta. Si no va,
 * ese tramo no vale y se prueba el siguiente. Si ninguno vale, no hay ruta:
 * que no haya camino es una respuesta, inventarlo no.
 *
 * `desdeFuera` es para el avión que ya está en la hierba —se salió—: su recta
 * puede empezar fuera, pero una vez en el asfalto no puede volver a salirse.
 * Volver al pavimento no es un atajo; cruzar un césped para ahorrarse una
 * curva, sí.
 */
interface Enganche {
  readonly tramo: number;
  /** El punto del tramo donde se engancha. */
  readonly punto: Punto;
  /** Metros de tramo desde su principio hasta el punto. */
  readonly desdeA: number;
  /** Metros en línea recta del punto suelto al tramo. */
  readonly salto: number;
}

/** Cuántos enganches se prueban por punta, de los más cercanos. */
const ENGANCHES = 6;

/**
 * **A cuánto de una raya que solo está pintada en la losa se está encima de ella**, m: media calle. Las de la
 * aviación general de Tenerife Sur son de sus cinco puestos, y acaban en ellos; a los de al lado —el G48, el R47,
 * los dos que no están en la carta— la U3 les queda más cerca que la calle de plataforma, y salían por ella (H97).
 */
const SOBRE_LA_RAYA = ANCHO_RODADURA / 2;

/** Cada cuánto se mira que la recta del enganche vaya por pavimento, m. */
const MUESTRA = 2;

function enganches(
  grafo: Grafo,
  p: Punto,
  maxSalto: number,
  desdeFuera: boolean,
): Enganche[] {
  /*
   * Los puestos, los puntos de espera y los nudos se preguntan una y otra vez
   * —elegir el par de salida son cientos de rutas entre los mismos puntos—,
   * y buscar por dónde sale un puesto de una plataforma mal cosida cuesta.
   * Se guarda por grafo, y se vacía si crece: el avión pregunta cada vez
   * desde un sitio distinto.
   */
  let guardados = ENGANCHES_GUARDADOS.get(grafo);
  if (!guardados) ENGANCHES_GUARDADOS.set(grafo, (guardados = new Map()));
  const clave = `${p[0].toFixed(2)},${p[1].toFixed(2)},${maxSalto},${desdeFuera}`;
  const ya = guardados.get(clave);
  if (ya) return ya;
  if (guardados.size > 4000) guardados.clear();
  const hechos = buscarEnganches(grafo, p, maxSalto, desdeFuera);
  guardados.set(clave, hechos);
  return hechos;
}

const ENGANCHES_GUARDADOS = new WeakMap<Grafo, Map<string, Enganche[]>>();

/**
 * **La caja de cada tramo**, para no medir contra los que caen lejos.
 *
 * Enganchar un punto lo proyecta sobre cada trozo de cada tramo del grafo, y
 * en Barajas son cientos de tramos con decenas de trozos para un punto que
 * solo puede engancharse a los de doscientos metros a la redonda. Lo que
 * queda más lejos que su caja no puede estar más cerca que ella, así que se
 * salta sin cambiar nada de lo que sale: ni qué tramos entran, ni en qué
 * orden. Ver la enmienda H23a del ADR 0028.
 *
 * Guardada contra la lista de tramos, que es de lo que sale y no cambia una
 * vez hecho el grafo. Cuatro números por tramo: x e y mínimas y máximas.
 */
export function cajasDeLosTramos(tramos: readonly Tramo[]): Float64Array {
  const ya = CAJAS.get(tramos);
  if (ya) return ya;
  const cajas = new Float64Array(tramos.length * 4);
  tramos.forEach((t, k) => {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const [x, y] of t.puntos) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    cajas.set([x0, y0, x1, y1], k * 4);
  });
  CAJAS.set(tramos, cajas);
  return cajas;
}

const CAJAS = new WeakMap<readonly Tramo[], Float64Array>();

/** Lo que dista un punto de la caja del tramo `k`, m; cero dentro. */
export function aLaCaja(cajas: Float64Array, k: number, p: Punto): number {
  const dx = Math.max(cajas[k * 4]! - p[0], 0, p[0] - cajas[k * 4 + 2]!);
  const dy = Math.max(cajas[k * 4 + 1]! - p[1], 0, p[1] - cajas[k * 4 + 3]!);
  return Math.hypot(dx, dy);
}

/**
 * Un milímetro de más antes de saltarse un tramo por su caja: el punto
 * proyectado sobre un trozo puede salirse de la caja en el último bit, y lo
 * que se salta tiene que estar lejos de verdad.
 */
export const HOLGURA_DE_LA_CAJA = 1e-3;

function buscarEnganches(
  grafo: Grafo,
  p: Punto,
  maxSalto: number,
  desdeFuera: boolean,
  /** Solo en estos tramos (H85, `saleEn`); sin ella, en cualquiera. */
  solo?: (t: Tramo) => boolean,
): Enganche[] {
  const todos: Enganche[] = [];
  const cajas = cajasDeLosTramos(grafo.tramos);
  grafo.tramos.forEach((t, k) => {
    if (solo && !solo(t)) return;
    // Un tramo que sus nudos ya no nombran no es parte de la red: quien quita
    // una calle del grafo la quita de `desde`, y ahí no se engancha nadie.
    if (!grafo.desde[t.a]?.includes(k)) return;
    // Y uno cuya caja queda más lejos que el salto no tiene ningún punto más
    // cerca: no entraría. Ver `cajasDeLosTramos`.
    if (aLaCaja(cajas, k, p) > maxSalto + HOLGURA_DE_LA_CAJA) return;
    const pts = t.puntos;
    let mejor: Enganche | null = null;
    let recorrido = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]!;
      const b = pts[i + 1]!;
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l2 = dx * dx + dy * dy;
      const l = Math.sqrt(l2);
      const u =
        l2 < 1e-9
          ? 0
          : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
      const q: Punto = [a[0] + dx * u, a[1] + dy * u];
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (!mejor || d < mejor.salto)
        mejor = { tramo: k, punto: q, desdeA: recorrido + u * l, salto: d };
      recorrido += l;
    }
    if (mejor && mejor.salto <= (t.soloPintada ? Math.min(maxSalto, SOBRE_LA_RAYA) : maxSalto)) todos.push(mejor);
  });
  todos.sort((x, y) => x.salto - y.salto);
  const buenos: Enganche[] = [];
  /*
   * Por la pista solo va la recta de quien ya está en ella —el avión que
   * rueda por ella, o el punto del eje al que se va para despegar—. Ver
   * `Grafo.enPista`. **Y no la de quien va a ella desde fuera**: desde la
   * doble raya de la 02 de Silvio Pettirossi la recta más corta al eje es una
   * diagonal de cuarenta y tres metros por encima del borde de la pista, y la
   * calle de entrada, que es por donde se entra, se quedaba sin usar.
   */
  /*
   * **Y «en ella» es con el borde**, que el eje de OpenStreetMap y el del
   * juego no coinciden. En El Hierro van a dos metros y pico, y la media
   * vuelta del juego —pegada a dos metros del borde de la pista que él
   * dibuja— caía treinta centímetros fuera de la de los datos: desde ahí no
   * había recta a ninguna parte, y al recalcular la vuelta no salía raya.
   */
  const desdeLaPista = !!(grafo.alBordeDeLaPista ?? grafo.enPista)?.(p);
  const recta = rectasDesde(grafo, p, desdeFuera, desdeLaPista);
  for (const e of todos) {
    if (buenos.length >= ENGANCHES) break;
    if (recta(e.punto)) buenos.push(e);
  }
  /*
   * **Y si la perpendicular cruza hierba, se busca por dónde no.**
   *
   * En Los Rodeos, entre la plataforma y la paralela hay en el dibujo una
   * franja de hierba de diez a quince metros, y las bocas que la cruzan no
   * llegan a tocar la plataforma: la perpendicular desde cualquier puesto cae
   * en la franja. La plataforma solo sale a la red por la calle que se mete
   * en ella en diagonal, y esa queda lejos en línea recta. Así que, si faltan
   * enganches, se prueba también a lo largo de los tramos más cercanos, de la
   * proyección hacia fuera, hasta dar con una recta limpia: es salir de la
   * plataforma por donde la plataforma sale.
   */
  for (const e of todos.slice(0, TRAMOS_QUE_SE_MIRAN)) {
    if (buenos.length >= ENGANCHES) break;
    if (buenos.some((b) => b.tramo === e.tramo)) continue;
    const otra = porOtroSitio(grafo, p, e, maxSalto, recta);
    if (otra) buenos.push(otra);
  }
  return buenos;
}

/**
 * **Dónde se encuentra con la red la línea de retroceso de un puesto** (H60c): la recta
 * que sale de `p` hacia `hacia` —la prolongación de su línea de entrada pintada, por
 * donde el tractor saca el avión de espaldas—, y el primer tramo que cruza, pasados
 * `EMPIEZA_EL_RETROCESO` y como mucho a `maxSalto`. Si la recta hasta él no va por
 * pavimento, o por la plataforma lejos de sus puntas, no hay enganche: por ahí no se
 * empuja, y la ruta sale como siempre. Salvo hasta donde llega la línea pintada
 * (`pintadaHasta`, H76), que es pavimento aunque el dibujo no lo tenga: en Barajas, entre la
 * línea del 518 y su calle, la ficha deja un hueco.
 *
 * Es el enganche del puesto en la calle a la que llega su línea de entrada, y no en la
 * más cercana: en un aeropuerto de verdad el avión sale del puesto de espaldas por esa
 * recta hasta la calle, y la ruta empieza ahí. Ver `deEspaldas` en `rodajesDesde`.
 */
function enganchePorDetras(grafo: Grafo, p: Punto, hacia: Punto, maxSalto: number, pintadaHasta = 0): Enganche | null {
  const n = Math.hypot(hacia[0], hacia[1]);
  if (n < 1e-9) return null;
  const u: Punto = [hacia[0] / n, hacia[1] / n];
  const along = (q: Punto) => (q[0] - p[0]) * u[0] + (q[1] - p[1]) * u[1];
  const lado = (q: Punto) => (q[0] - p[0]) * u[1] - (q[1] - p[1]) * u[0];
  const cajas = cajasDeLosTramos(grafo.tramos);
  let mejor: Enganche | null = null;
  grafo.tramos.forEach((t, k) => {
    if (t.pista || !grafo.desde[t.a]?.includes(k)) return;
    if (aLaCaja(cajas, k, p) > maxSalto + HOLGURA_DE_LA_CAJA) return;
    const pts = t.puntos;
    let recorrido = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]!;
      const b = pts[i + 1]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const la = lado(a);
      const lb = lado(b);
      if (l > 1e-9 && !(Math.sign(la) === Math.sign(lb) && Math.min(Math.abs(la), Math.abs(lb)) > EN_LA_RECTA)) {
        let f: number;
        if (Math.abs(la) <= EN_LA_RECTA && Math.abs(lb) <= EN_LA_RECTA) {
          // Un tramo que va por la propia recta, como la línea de entrada que es calle: desde donde empieza la recta.
          const ta = along(a);
          const tb = along(b);
          const quiere = Math.max(EMPIEZA_EL_RETROCESO, Math.min(ta, tb));
          f = Math.abs(tb - ta) > 1e-9 ? Math.max(0, Math.min(1, (quiere - ta) / (tb - ta))) : 0;
        } else f = Math.abs(la - lb) > 1e-9 ? Math.max(0, Math.min(1, la / (la - lb))) : 0;
        const q: Punto = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
        const s = along(q);
        if (s >= EMPIEZA_EL_RETROCESO && s <= maxSalto && Math.abs(lado(q)) <= EN_LA_RECTA && (!mejor || s < mejor.salto))
          mejor = { tramo: k, punto: q, desdeA: recorrido + f * l, salto: s };
      }
      recorrido += l;
    }
  });
  if (!mejor) return null;
  const e: Enganche = mejor;
  return e.salto <= pintadaHasta || porPavimento(grafo, p, e.punto, false, false) ? e : null;
}

/**
 * Desde dónde empieza a buscarse la calle por detrás del puesto, m: lo de antes es el
 * propio puesto, y la calle que acaba en él —la línea de entrada, si es calle— lo toca
 * ahí sin cruzar la recta.
 */
const EMPIEZA_EL_RETROCESO = 5;

/** Lo que puede quedar un tramo de la recta del retroceso y cruzarla todavía, m. */
const EN_LA_RECTA = 0.5;

/** Cuántos tramos, de los más cercanos, se miran para enganchar. */
const TRAMOS_QUE_SE_MIRAN = 40;

/** Lo que le falta a una raya pintada para llegar al eje de su calle, m. Ver `llegaPorSuRaya`. */
const JUNTO_A_SU_CALLE = 2;

/** Cada cuánto se prueba a lo largo de un tramo, m. Ver `porOtroSitio`. */
const PASO_POR_EL_TRAMO = 8;

/**
 * El punto del tramo de `e` más cercano a `p` al que se llega en recta por
 * pavimento, probando desde la proyección hacia las dos puntas. Ver
 * `enganches`.
 */
function porOtroSitio(
  grafo: Grafo,
  p: Punto,
  e: Enganche,
  maxSalto: number,
  /** Si la recta de `p` a ese punto vale. Ver `rectasDesde`. */
  recta: (q: Punto) => boolean,
): Enganche | null {
  const t = grafo.tramos[e.tramo]!;
  const candidatos: Enganche[] = [];
  for (let s = 0; s <= t.largo; s += PASO_POR_EL_TRAMO) {
    const q = puntoDelTramo(t, s);
    const salto = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (salto <= maxSalto) candidatos.push({ tramo: e.tramo, punto: q, desdeA: s, salto });
  }
  candidatos.sort((x, y) => x.salto - y.salto);
  for (const c of candidatos.slice(0, 40)) if (recta(c.punto)) return c;
  return null;
}

/**
 * **`porPavimento` desde un punto, con lo ya mirado guardado.**
 *
 * Elegir la salida engancha cada puesto dos veces: como destino de la vuelta,
 * con seiscientos metros de salto, y como origen de la ida, con doscientos
 * veinte. Las dos miran casi las mismas rectas —las de doscientos veinte son
 * las primeras de las de seiscientos, en el mismo orden—, y mirar una recta es
 * preguntar por el pavimento cada dos metros. Enganchar era dos quintos de lo
 * que costaba elegir en Barajas, medido en la mesa, y así la segunda vez solo
 * se mira lo que la primera no miró (ADR 0028, enmienda H23a).
 *
 * Exacto por construcción: lo guardado es lo que contestó `porPavimento` para
 * ese mismo punto, esa misma recta y lo mismo de pista, con las coordenadas
 * enteras en la clave —sin redondear—, y el grafo no cambia una vez hecho.
 * Se vacía si crece, como `ENGANCHES_GUARDADOS`: el avión rodando pregunta
 * cada vez desde un sitio distinto.
 */
function rectasDesde(
  grafo: Grafo,
  p: Punto,
  desdeFuera: boolean,
  porLaPista: boolean,
): (q: Punto) => boolean {
  let delGrafo = RECTAS_MIRADAS.get(grafo);
  if (!delGrafo) RECTAS_MIRADAS.set(grafo, (delGrafo = new Map()));
  const clave = `${p[0]},${p[1]},${desdeFuera},${porLaPista}`;
  let miradas = delGrafo.get(clave);
  if (!miradas) {
    if (delGrafo.size > 4000) delGrafo.clear();
    delGrafo.set(clave, (miradas = new Map()));
  }
  const suyas = miradas;
  return (q) => {
    const k = `${q[0]},${q[1]}`;
    const ya = suyas.get(k);
    if (ya !== undefined) return ya;
    const vale = porPavimento(grafo, p, q, desdeFuera, porLaPista);
    suyas.set(k, vale);
    return vale;
  };
}

const RECTAS_MIRADAS = new WeakMap<Grafo, Map<string, Map<string, boolean>>>();

/** El punto de un tramo a tantos metros de su principio. */
function puntoDelTramo(t: Tramo, s: number): Punto {
  const pts = t.puntos;
  let recorrido = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (recorrido + l >= s) {
      const u = l > 0 ? (s - recorrido) / l : 0;
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    }
    recorrido += l;
  }
  return pts[pts.length - 1]!;
}

/**
 * Si la recta de `p` a `q` va por pavimento, y por pista solo si se puede.
 * Ver `enganches` y `Grafo.enPista`.
 */
function porPavimento(
  grafo: Grafo,
  p: Punto,
  q: Punto,
  desdeFuera: boolean,
  porLaPista: boolean,
): boolean {
  const rodable = grafo.rodable;
  if (!rodable) return true;
  const pista = porLaPista ? null : grafo.enPista;
  const plataforma = grafo.enPlataforma;
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const n = Math.ceil(d / MUESTRA);
  let yaDentro = !desdeFuera;
  for (let k = 0; k <= n; k++) {
    const t = n > 0 ? k / n : 1;
    const x: Punto = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    const dentro = rodable(x);
    if (dentro) yaDentro = true;
    else if (yaDentro) return false;
    if (pista?.(x)) return false;
    /*
     * Lejos de las dos puntas, solo por la plataforma —o por la pista, si se
     * puede ir por ella—: ver `A_CAMPO_ABIERTO`.
     */
    if (
      plataforma &&
      yaDentro &&
      Math.min(t, 1 - t) * d > A_CAMPO_ABIERTO &&
      !plataforma(x) &&
      !(porLaPista && grafo.enPista?.(x))
    )
      return false;
  }
  return yaDentro;
}

/**
 * Cuánto de la recta de un enganche puede ir por fuera de una plataforma, m,
 * contado desde cada punta.
 *
 * Una plataforma es asfalto para ir por donde se quiera: se cruza en recta del
 * puesto a la calle, que es lo que se hace. Una calle no: es un eje, y se va
 * por él. Sin este límite, la recta del enganche se escapaba por encima de
 * las calles —asfalto al fin y al cabo— para ahorrarse sus curvas, y de paso
 * se saltaba al avión que esperaba en ellas, que el buscador solo mira en los
 * tramos. Veinticinco metros son una calle entera y algo: lo que mide
 * juntarse con el eje desde un lado, cruzando además la rendija que el dibujo
 * deja entre la calle y la plataforma. Ver `MARGEN_DEL_PAVIMENTO`.
 */
const A_CAMPO_ABIERTO = 25;

/** El trozo de un tramo entre dos distancias desde su principio, orientado. */
function trozo(t: Tramo, desde: number, hasta: number): Punto[] {
  const pts = t.puntos;
  const del = Math.min(desde, hasta);
  const al = Math.max(desde, hasta);
  const salida: Punto[] = [];
  let recorrido = 0;
  const poner = (q: Punto) => {
    const ultimo = salida[salida.length - 1];
    if (!ultimo || Math.hypot(ultimo[0] - q[0], ultimo[1] - q[1]) > 0.01)
      salida.push(q);
  };
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const en = (s: number): Punto => {
      const u = l > 0 ? Math.max(0, Math.min(1, (s - recorrido) / l)) : 0;
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    };
    if (recorrido + l >= del && recorrido <= al) {
      poner(en(Math.max(del, recorrido)));
      poner(en(Math.min(al, recorrido + l)));
    }
    recorrido += l;
  }
  if (!salida.length) salida.push(desde <= 0 ? pts[0]! : pts[pts.length - 1]!);
  return desde <= hasta ? salida : salida.reverse();
}

/** Un montón binario de estados por su clave: lo justo para Dijkstra. */
class Monton {
  private readonly estados: number[] = [];
  private readonly claves: number[] = [];
  get vacio(): boolean {
    return this.estados.length === 0;
  }
  meter(estado: number, clave: number): void {
    this.estados.push(estado);
    this.claves.push(clave);
    let i = this.estados.length - 1;
    while (i > 0) {
      const padre = (i - 1) >> 1;
      if (this.claves[padre]! <= clave) break;
      this.cambiar(i, padre);
      i = padre;
    }
  }
  sacar(): { estado: number; clave: number } {
    const estado = this.estados[0]!;
    const clave = this.claves[0]!;
    const ultimoEstado = this.estados.pop()!;
    const ultimaClave = this.claves.pop()!;
    if (this.estados.length) {
      this.estados[0] = ultimoEstado;
      this.claves[0] = ultimaClave;
      let i = 0;
      for (;;) {
        const iz = 2 * i + 1;
        const de = iz + 1;
        let menor = i;
        if (iz < this.estados.length && this.claves[iz]! < this.claves[menor]!) menor = iz;
        if (de < this.estados.length && this.claves[de]! < this.claves[menor]!) menor = de;
        if (menor === i) break;
        this.cambiar(i, menor);
        i = menor;
      }
    }
    return { estado, clave };
  }
  private cambiar(i: number, j: number): void {
    [this.estados[i], this.estados[j]] = [this.estados[j]!, this.estados[i]!];
    [this.claves[i], this.claves[j]] = [this.claves[j]!, this.claves[i]!];
  }
}

/*
 * El buscador anda por **estados** y no por nudos: cada nudo dos veces,
 * según se haya dejado la pista o no. Ver «Lo que se paga». El estado de un
 * nudo es `2 · nudo + fuera`.
 */
const estadoDe = (nudo: number, fuera: boolean): number => nudo * 2 + (fuera ? 1 : 0);

/** Cómo se entra en la red: a qué estado, por qué trozo y cuánto cuesta. */
interface Semilla {
  readonly estado: number;
  readonly clave: number;
  readonly coste: number;
  readonly metros: number;
  readonly ocupado: boolean;
  /** El enganche del que sale, si sale de uno. */
  readonly enganche: Enganche | null;
  /** El trozo de calle del punto suelto al nudo, ya orientado. */
  readonly trozo: { readonly ref: string | null; readonly puntos: Punto[] } | null;
}

/**
 * Dijkstra desde las semillas. Devuelve lo que cuesta llegar a cada estado y
 * por dónde se llegó: por un tramo desde otro estado, o desde una semilla.
 *
 * Dijkstra y no A*: un aeropuerto tiene decenas de nudos, no millones, y aquí
 * la sencillez vale más que los microsegundos que ahorraría la heurística.
 */
function dijkstra(
  grafo: Grafo,
  semillas: readonly Semilla[],
  ocupadosAqui: ReadonlySet<number>,
): {
  clave: Float64Array;
  porTramo: Int32Array;
  anterior: Int32Array;
  semilla: Int32Array;
} {
  const n = grafo.nudos.length * 2;
  const clave = new Float64Array(n).fill(Infinity);
  const porTramo = new Int32Array(n).fill(-1);
  const anterior = new Int32Array(n).fill(-1);
  const semilla = new Int32Array(n).fill(-1);
  const cerrado = new Uint8Array(n);
  const monton = new Monton();
  semillas.forEach((s, i) => {
    if (s.clave < clave[s.estado]!) {
      clave[s.estado] = s.clave;
      semilla[s.estado] = i;
      porTramo[s.estado] = -1;
      monton.meter(s.estado, s.clave);
    }
  });
  while (!monton.vacio) {
    const { estado: actual, clave: c } = monton.sacar();
    if (cerrado[actual] || c > clave[actual]!) continue;
    cerrado[actual] = 1;
    const nudo = actual >> 1;
    const fuera = (actual & 1) === 1;
    for (const iTramo of grafo.desde[nudo]!) {
      const t = grafo.tramos[iTramo]!;
      const otro = estadoDe(t.a === nudo ? t.b : t.a, fuera || !t.pista);
      if (cerrado[otro]) continue;
      const nuevo = c + precio(t, t.largo, ocupadosAqui.has(iTramo), fuera).clave;
      if (nuevo < clave[otro]!) {
        clave[otro] = nuevo;
        porTramo[otro] = iTramo;
        anterior[otro] = actual;
        semilla[otro] = -1;
        monton.meter(otro, nuevo);
      }
    }
  }
  return { clave, porTramo, anterior, semilla };
}

/**
 * Deshace el camino hasta un estado, con los tramos orientados en el sentido
 * en que se recorren: la geometría de OSM va en el sentido que le vino bien a
 * quien la dibujó, y una ruta que salta de un lado a otro no se puede pintar.
 */
function camino(
  grafo: Grafo,
  semillas: readonly Semilla[],
  hecho: ReturnType<typeof dijkstra>,
  ocupadosAqui: ReadonlySet<number>,
  estado: number,
): {
  pasos: { ref: string | null; puntos: Punto[] }[];
  metros: number;
  coste: number;
  ocupada: boolean;
  enganche: Enganche | null;
} | null {
  const pasos: { ref: string | null; puntos: Punto[] }[] = [];
  let metros = 0;
  let coste = 0;
  let ocupada = false;
  let aqui = estado;
  for (let vueltas = 0; vueltas <= hecho.clave.length; vueltas++) {
    const s = hecho.semilla[aqui]!;
    if (s >= 0) {
      const sem = semillas[s]!;
      if (sem.trozo) pasos.push(sem.trozo);
      metros += sem.metros;
      coste += sem.coste;
      ocupada ||= sem.ocupado;
      pasos.reverse();
      return { pasos, metros, coste, ocupada, enganche: sem.enganche };
    }
    const iTramo = hecho.porTramo[aqui]!;
    const antes = hecho.anterior[aqui]!;
    if (iTramo < 0 || antes < 0) return null;
    const t = grafo.tramos[iTramo]!;
    const nudo = aqui >> 1;
    pasos.push({
      ref: t.ref,
      puntos: t.b === nudo ? [...t.puntos] : [...t.puntos].reverse(),
    });
    metros += t.largo;
    coste += t.coste ?? t.largo;
    if (ocupadosAqui.has(iTramo)) ocupada = true;
    aqui = antes;
  }
  return null;
}

/** Cose los pasos en una polilínea, sin puntos repetidos en las costuras. */
function coser(
  pasos: readonly { readonly puntos: readonly Punto[] }[],
  inicio: readonly Punto[] = [],
  fin: readonly Punto[] = [],
): Punto[] {
  const puntos: Punto[] = [];
  const poner = (p: Punto) => {
    const ultimo = puntos[puntos.length - 1];
    if (ultimo && Math.hypot(ultimo[0] - p[0], ultimo[1] - p[1]) < 0.5) return;
    puntos.push(p);
  };
  for (const p of inicio) poner(p);
  for (const paso of pasos) for (const p of paso.puntos) poner(p);
  for (const p of fin) poner(p);
  return puntos;
}

function letrasDe(pasos: readonly { readonly ref: string | null }[]): string[] {
  const letras: string[] = [];
  for (const paso of pasos) {
    if (paso.ref && paso.ref !== letras[letras.length - 1]) letras.push(paso.ref);
  }
  return letras;
}

/**
 * El camino más corto entre dos nudos. Ver `dijkstra`. Se sale de un nudo
 * como quien sale de una calle: sin haber estado en la pista.
 */
export function rutaEntre(
  grafo: Grafo,
  desdeNudo: number,
  hastaNudo: number,
  ocupados?: Ocupados,
): Ruta | null {
  if (desdeNudo === hastaNudo)
    return {
      tramos: [],
      puntos: [],
      largo: 0,
      coste: 0,
      ocupada: false,
      letras: [],
      enganche: 0,
    };
  const ocupadosAqui = tramosOcupados(grafo, ocupados);
  const semillas: Semilla[] = [
    {
      estado: estadoDe(desdeNudo, true),
      clave: 0,
      coste: 0,
      metros: 0,
      ocupado: false,
      enganche: null,
      trozo: null,
    },
  ];
  const hecho = dijkstra(grafo, semillas, ocupadosAqui);
  const llegada = estadoDe(hastaNudo, true);
  if (hecho.clave[llegada] === Infinity) return null;
  const c = camino(grafo, semillas, hecho, ocupadosAqui, llegada);
  if (!c) return null;
  return {
    tramos: c.pasos,
    puntos: coser(c.pasos),
    largo: c.metros,
    coste: c.coste,
    ocupada: c.ocupada,
    letras: letrasDe(c.pasos),
    enganche: 0,
  };
}

/**
 * Las rutas de rodaje desde un punto cualquiera del aeropuerto a otros.
 *
 * Empiezan en `origen` y acaban en cada destino, enganchando cada uno a la calle
 * más cercana **por donde cae** y no por el nudo más próximo. Ver `enganches`.
 *
 * Devuelve `null` si alguno de los dos no llega al pavimento por pavimento, o
 * si no hay camino. Que no haya camino es un resultado legítimo y frecuente
 * con datos reales —hay aeropuertos con la plataforma mapeada y las calles
 * no—, y el juego tiene que saber apañárselas sin ruta, no reventar ni
 * inventarse una recta.
 */
export function rodajesDesde(
  grafo: Grafo,
  origen: Punto,
  destinos: readonly Punto[],
  maxSalto = 220,
  /** Los aviones parados que hay que rodear si se puede. Ver `Ocupados`. */
  ocupados?: Ocupados,
  opciones: {
    /**
     * Si el origen es el avión, que puede estar ya fuera del asfalto: se le
     * deja volver a él por lo más corto. Ver `enganches`.
     */
    readonly desdeFuera?: boolean;
    /**
     * Si el destino es un punto del eje de la pista y hay que llegar a él
     * **por la pista**. Las calles se cosen hasta el eje —ver «Coser las
     * calles a la pista»—, así que el último trozo de cada una va por encima
     * del asfalto de la pista, y un punto del eje puede caer al lado de él.
     * Llegando por ahí, la raya de entrada acababa a medio girar, sin la
     * media vuelta que pide una calle que llega a la pista al revés —la de
     * la 02 de Silvio Pettirossi—. Ver `entradaEnPista` en `plan-de-vuelo.ts`.
     */
    readonly alEje?: boolean;
    /**
     * Si el origen es la boca de una salida de pista y de ahí **se sale por
     * la calle**. Sin esto, desde la boca el buscador podía seguir por la
     * pista —quien aún está en ella la paga a seis— y lo hacía para rodear a
     * un avión que esperaba en esa calle: en Los Rodeos, por la 12, la raya
     * de vuelta tomaba la salida de mitad de campo y remontaba mil metros de
     * pista hasta la siguiente. Una salida ocupada se cambia por otra antes de
     * tomarla —ver `SALIDA_OCUPADA` en `plan-de-vuelo.ts`—, no rodando hacia
     * atrás por la pista.
     */
    readonly desdeLaCalle?: boolean;
    /**
     * **Si el origen es un puesto del que se sale empujado por su raya pintada** (H60c):
     * hacia dónde va la cola, la prolongación de la línea de entrada. La ruta engancha el
     * puesto en la calle a la que llega esa recta, y busca su camino desde ahí, en vez de
     * engancharlo a la más cercana. Si la recta no encuentra calle por pavimento, como
     * siempre. Ver `enganchePorDetras`.
     */
    readonly deEspaldas?: Punto | null;
    /**
     * **Hacia dónde tiene que ir la ruta en cuanto está en la calle** (H76): el APROAR del
     * puesto, o el morro del avión que ya está en ella, en los ejes del grafo. Con varios,
     * cualquiera de ellos. La ruta sale hacia ahí y no da la vuelta para ahorrar camino; si
     * no la hay, `null`. Ver `rodajesConSentido`.
     */
    readonly sentido?: readonly Punto[] | null;
    /**
     * Y si esa calle es la primera que encuentra la recta del puesto: sin ello, la ruta puede
     * cruzarla y seguir de espaldas por la que va en la misma recta, y tomar el sentido después.
     */
    readonly enLaPrimera?: boolean;
    /**
     * Hasta dónde se sabe que la recta de `deEspaldas` va por pavimento, m: lo que mide la línea
     * de entrada pintada, que es por donde entra el avión. Ver `enganchePorDetras`.
     */
    readonly pintadaHasta?: number;
    /** Si el origen es el avión, ya en la calle: de ahí se sale por la que pisa o por delante, sin volver atrás a otra. */
    readonly enLaCalle?: boolean;
    /**
     * Si a la calle hay que llegar atravesado a ella, y no por la tangente (H81): cuántos metros de
     * calle más allá del primer sitio al que se llega así. Ver `enganchesAtravesados`.
     */
    readonly atravesada?: number;
    /**
     * A qué calles se engancha el origen, por su letra, y a cuáles cada destino (H85): si el AIP dice
     * por dónde se sale de un puesto y por dónde se llega a él, en la que toca y no en la de enfrente.
     * Del 42 de Fuerteventura se sale de frente a la A2, y se entra por detrás, de la T4. Si de ahí no
     * hay ninguna por pavimento, a la más cercana, como siempre.
     */
    readonly saleEn?: (t: Tramo) => boolean;
    readonly llegaEn?: (t: Tramo) => boolean;
    /**
     * Y si a ese puesto se llega **por su raya pintada** (H85): hacia dónde queda su principio, y lo que
     * mide. La ruta deja la calle donde la raya sale de ella, y no por lo más corto: a los de
     * Fuerteventura, con noventa metros de plataforma por delante, se entraba en diagonal.
     */
    readonly llegaPorSuRaya?: { readonly haciaAtras: Punto; readonly mide: number };
  } = {},
): (Ruta | null)[] {
  if (opciones.sentido) return rodajesConSentido(grafo, origen, destinos, maxSalto, ocupados, opciones.sentido, opciones);
  const porDetras = opciones.deEspaldas ? enganchePorDetras(grafo, origen, opciones.deEspaldas, maxSalto) : null;
  const enLasSuyas = (p: Punto, desdeFuera: boolean, suyas: ((t: Tramo) => boolean) | undefined): Enganche[] => {
    const buenos = suyas ? buscarEnganches(grafo, p, maxSalto, desdeFuera, suyas) : [];
    return buenos.length ? buenos : enganches(grafo, p, maxSalto, desdeFuera);
  };
  const salidas = porDetras
    ? [porDetras]
    : enLasSuyas(origen, !!opciones.desdeFuera, opciones.saleEn).filter(
        (e) => !opciones.desdeLaCalle || !grafo.tramos[e.tramo]!.pista,
      );
  if (!salidas.length) return destinos.map(() => null);
  const ocupadosAqui = tramosOcupados(grafo, ocupados);

  /*
   * Cada enganche del origen entra en la red por los dos nudos de su tramo,
   * con el trozo de tramo que hay hasta cada uno: un avión a mitad de calle
   * puede tirar hacia cualquiera de las dos puntas. Y quien se engancha a la
   * pista está todavía en ella: ver «Lo que se paga».
   */
  const semillas: Semilla[] = [];
  for (const e of salidas) {
    const t = grafo.tramos[e.tramo]!;
    const fuera = !t.pista;
    for (const [nudo, hasta] of [
      [t.a, 0],
      [t.b, t.largo],
    ] as const) {
      const puntos = trozo(t, e.desdeA, hasta);
      const metros = Math.abs(hasta - e.desdeA);
      // Y la recta del enganche también pasa por donde pasa.
      const ocupado =
        pasaPorUnOcupado(puntos, ocupados) ||
        pasaPorUnOcupado([origen, e.punto], ocupados);
      const p = precio(t, metros, ocupado, fuera);
      semillas.push({
        estado: estadoDe(nudo, fuera),
        clave: laRecta(grafo, origen, e.punto, fuera) + p.clave,
        coste: e.salto + p.coste,
        metros: e.salto + metros,
        ocupado,
        enganche: e,
        trozo: { ref: t.ref, puntos },
      });
    }
  }
  const hecho = dijkstra(grafo, semillas, ocupadosAqui);

  /*
   * Y desde ahí, a cada destino: el buscador corre una vez por origen, y lo
   * que cambia de un destino a otro es solo el último trozo. Elegir el par de
   * salida son cientos de rutas desde unos pocos puestos, y así cuestan lo que
   * cuestan unos pocos Dijkstra.
   */
  const alDestino = (destino: Punto): Ruta | null => {
    const raya = opciones.llegaPorSuRaya;
    const porSuRaya = raya ? enganchePorDetras(grafo, destino, raya.haciaAtras, maxSalto, raya.mide + JUNTO_A_SU_CALLE) : null;
    const llegadas = (porSuRaya ? [porSuRaya] : enLasSuyas(destino, false, opciones.llegaEn)).filter(
      (e) => !opciones.alEje || grafo.tramos[e.tramo]!.pista,
    );
    if (!llegadas.length) return null;
    interface Hecha {
      pasos: { ref: string | null; puntos: Punto[] }[];
      metros: number;
      coste: number;
      ocupada: boolean;
      desde: Enganche;
      hasta: Enganche;
    }
    let mejor: { clave: number; armar: () => Hecha | null } | null = null;

    for (const f of llegadas) {
      const u = grafo.tramos[f.tramo]!;
      // Desde cada punta del tramo donde cae el destino, y en los dos estados.
      for (const [nudo, desde] of [
        [u.a, 0],
        [u.b, u.largo],
      ] as const)
        for (const fuera of [false, true]) {
          const estado = estadoDe(nudo, fuera);
          const base = hecho.clave[estado]!;
          if (base === Infinity) continue;
          const puntos = trozo(u, desde, f.desdeA);
          const metros = Math.abs(f.desdeA - desde);
          const ocupado =
            pasaPorUnOcupado(puntos, ocupados) ||
            pasaPorUnOcupado([f.punto, destino], ocupados);
          const p = precio(u, metros, ocupado, fuera);
          const clave = base + p.clave + laRecta(grafo, f.punto, destino, fuera);
          if (mejor && clave >= mejor.clave) continue;
          mejor = {
            clave,
            armar: () => {
              const c = camino(grafo, semillas, hecho, ocupadosAqui, estado);
              if (!c?.enganche) return null;
              return {
                pasos: [...c.pasos, { ref: u.ref, puntos }],
                metros: c.metros + metros + f.salto,
                coste: c.coste + p.coste + f.salto,
                ocupada: c.ocupada || ocupado,
                desde: c.enganche,
                hasta: f,
              };
            },
          };
        }
      /*
       * Y si origen y destino caen en el mismo tramo, **por el tramo**, sin
       * pasar por ningún nudo. Es el caso de la doble raya a mitad de la única
       * calle de Mariscal Estigarribia, y el de recalcular a mitad de la
       * paralela con la doble raya más adelante en ella.
       */
      for (const e of salidas) {
        if (e.tramo !== f.tramo) continue;
        const puntos = trozo(u, e.desdeA, f.desdeA);
        const metros = Math.abs(f.desdeA - e.desdeA);
        const ocupado =
          pasaPorUnOcupado(puntos, ocupados) ||
          pasaPorUnOcupado([origen, e.punto], ocupados) ||
          pasaPorUnOcupado([f.punto, destino], ocupados);
        const p = precio(u, metros, ocupado, !u.pista);
        const clave =
          laRecta(grafo, origen, e.punto, !u.pista) +
          p.clave +
          laRecta(grafo, f.punto, destino, !u.pista);
        if (mejor && clave >= mejor.clave) continue;
        mejor = {
          clave,
          armar: () => ({
            pasos: [{ ref: u.ref, puntos }],
            metros: e.salto + metros + f.salto,
            coste: e.salto + p.coste + f.salto,
            ocupada: ocupado,
            desde: e,
            hasta: f,
          }),
        };
      }
    }
    const hecha = mejor?.armar();
    if (!hecha) return null;
    const pasos = hecha.pasos.filter((paso) => paso.puntos.length > 1);
    return {
      tramos: pasos,
      // La ruta empieza en las ruedas y acaba en el destino, no en la calle: un
      // puesto puede estar a cien metros de ella, cruzando la plataforma.
      puntos: coser(pasos, [origen], [destino]),
      largo: hecha.metros,
      coste: hecha.coste,
      ocupada: hecha.ocupada,
      letras: letrasDe(pasos),
      enganche: Math.max(hecha.desde.salto, hecha.hasta.salto),
    };
  };
  return destinos.map(alDestino);
}

/**
 * Lo que puede torcer la ruta de un tramo a otro sin ser una vuelta: ciento veinte grados. Una
 * calle que sale en ángulo agudo se toma; girar hacia donde se venía, no. Ver `rodajesConSentido`.
 */
const NO_SE_VUELVE = Math.cos((120 * Math.PI) / 180);

/** Lo que puede apartarse un tramo de la recta del retroceso y ser todavía ella: lo de `LA_CALLE_TUERCE`. */
const SIGUE_DE_ESPALDAS = Math.cos((40 * Math.PI) / 180);

/** A cuántos metros del principio de un tramo se mira hacia dónde va. */
const HACIA_DONDE_VA = 30;

/** Hasta dónde una calle está bajo el avión y no detrás de él, m. Ver `enLaCalle` en `rodajesDesde`. */
const JUNTO_AL_AVION = 10;

/** El producto escalar: más de cero, hacia el mismo lado. */
const punto = (a: Punto, b: Punto): number => a[0] * b[0] + a[1] * b[1];

/** Los metros de tramo con los que se mira cómo llega y cómo sale. */
const COMO_LLEGA = 10;

/** El vector de `a` a `b`, de un metro; `null` si son el mismo punto. */
function unitario(a: Punto, b: Punto): Punto | null {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return d < 0.1 ? null : [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
}

/** Hacia dónde va una polilínea a `s` metros de su principio, en los `COMO_LLEGA` metros de antes. */
function haciaDondeVa(puntos: readonly Punto[], s: number): Punto | null {
  const en = (m: number): Punto => {
    let quedan = Math.max(0, m);
    for (let i = 1; i < puntos.length; i++) {
      const a = puntos[i - 1]!;
      const b = puntos[i]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (quedan <= l) {
        const t = l > 0 ? quedan / l : 0;
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      }
      quedan -= l;
    }
    return puntos[puntos.length - 1]!;
  };
  let largo = 0;
  for (let i = 1; i < puntos.length; i++) largo += Math.hypot(puntos[i]![0] - puntos[i - 1]![0], puntos[i]![1] - puntos[i - 1]![1]);
  const hasta = Math.min(s, largo);
  return unitario(en(hasta - COMO_LLEGA), en(hasta));
}

/** Un tramo en un sentido: sus puntos, y hacia dónde va al empezar, al acabar y a `HACIA_DONDE_VA`. */
interface TramoConSentido {
  readonly puntos: readonly Punto[];
  readonly sale: Punto | null;
  readonly llega: Punto | null;
  readonly va: Punto | null;
}

/**
 * Los tramos de un grafo con su sentido —0, de `a` a `b`; 1, al revés—, cada uno mirado una vez:
 * elegir la salida de Barajas corre el buscador por cien puestos. El grafo no cambia una vez hecho.
 */
function tramosConSentido(grafo: Grafo): (tramo: number, alReves: number) => TramoConSentido {
  const suyos = TRAMOS_CON_SENTIDO.get(grafo) ?? new Map<number, TramoConSentido>();
  TRAMOS_CON_SENTIDO.set(grafo, suyos);
  return (tramo, alReves) => {
    const clave = tramo * 2 + alReves;
    let g = suyos.get(clave);
    if (!g) {
      const t = grafo.tramos[tramo]!;
      const puntos = alReves ? [...t.puntos].reverse() : t.puntos;
      g = { puntos, sale: haciaDondeVa(puntos, COMO_LLEGA), llega: haciaDondeVa(puntos, Infinity), va: haciaDondeVa(puntos, HACIA_DONDE_VA) };
      suyos.set(clave, g);
    }
    return g;
  };
}

const TRAMOS_CON_SENTIDO = new WeakMap<Grafo, Map<number, TramoConSentido>>();

/** Un paso del buscador de `rodajesConSentido`: el tramo, o el trozo del enganche, y lo que cuesta hasta su final. */
interface PasoConSentido {
  readonly clave: number;
  readonly coste: number;
  readonly metros: number;
  readonly ocupado: boolean;
  /** El estado del que viene; `-1 - i`, de la semilla `i`. */
  readonly antes: number;
  /** El enganche del que sale, si es el primero. */
  readonly enganche: Enganche | null;
  readonly puntos: readonly Punto[];
  readonly ref: string | null;
  /** Hacia dónde va al acabar; `null` si es tan corto que no se sabe. */
  readonly llega: Punto | null;
}

/** A cuánto del eje de la calle llega, como poco, la recta de quien llega atravesado: cincuenta grados. */
const LLEGA_ATRAVESADO = Math.cos((50 * Math.PI) / 180);

/**
 * **Los sitios de las calles de al lado a los que se llega atravesado** (H81): la recta del puesto
 * llega a la calle a más de cincuenta grados de ella, y la calle va hacia el sentido pedido. Uno por
 * tramo, el más cercano al que se llega por pavimento, o el primero que queda a `masAlla` metros de
 * él por la calle.
 *
 * El enganche de siempre es el más cercano, y por una plataforma abierta el más cercano puede ser la
 * curva con la que la calle se acaba: del 500 de Barajas, la de la EA-5 a la GATE-12, a la que se
 * llega casi por la tangente. El tractor no encontraba dónde torcer y seguía de espaldas por la
 * GATE-12, doscientos metros. Atravesado a la EA-5 tuerce en ella, que es a donde lo lleva uno de
 * verdad. Se usa solo si por las otras maneras no sale sobre pavimento: ver `rutasHaciaElAproar`.
 */
function enganchesAtravesados(
  grafo: Grafo,
  p: Punto,
  maxSalto: number,
  sentido: readonly Punto[],
  masAlla: number,
): Enganche[] {
  const cajas = cajasDeLosTramos(grafo.tramos);
  const hechos: Enganche[] = [];
  grafo.tramos.forEach((t, k) => {
    if (t.pista || aLaCaja(cajas, k, p) > maxSalto + HOLGURA_DE_LA_CAJA) return;
    const candidatos: Enganche[] = [];
    for (let s = 0; s <= t.largo; s += PASO_POR_EL_TRAMO) {
      const q = puntoDelTramo(t, s);
      const recta = unitario(p, q);
      const salto = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const va = unitario(puntoDelTramo(t, Math.max(0, s - HACIA_DONDE_VA)), puntoDelTramo(t, Math.min(t.largo, s + HACIA_DONDE_VA)));
      if (!recta || !va || salto > maxSalto || Math.abs(punto(recta, va)) > LLEGA_ATRAVESADO) continue;
      // De los dos sentidos de la calle, alguno es el pedido, y no es el de seguir de espaldas.
      const hacia: Punto = sentido.some((h) => punto(va, h) > 0) ? va : [-va[0], -va[1]];
      if (!sentido.some((h) => punto(hacia, h) > 0)) continue;
      candidatos.push({ tramo: k, punto: q, desdeA: s, salto });
    }
    candidatos.sort((x, y) => x.salto - y.salto);
    const buenos = candidatos.slice(0, 40).filter((c) => porPavimento(grafo, p, c.punto, true, false));
    const bueno = buenos.find((c) => Math.abs(c.desdeA - buenos[0]!.desdeA) >= masAlla);
    if (bueno) hechos.push(bueno);
  });
  hechos.sort((x, y) => x.salto - y.salto);
  // La suya, y lo que empieza junto a ella: por la de más allá se llegaría cruzándola de espaldas.
  return hechos.filter((e) => e.salto <= hechos[0]!.salto + JUNTO_A_LA_SUYA).slice(0, ENGANCHES);
}

/** Lo que puede quedar otra calle más allá de la más cercana a la que se llega atravesado, m. */
const JUNTO_A_LA_SUYA = 30;

/**
 * **La ruta que sale hacia donde tiene que salir** (H76): de espaldas por la recta del puesto
 * hasta la calle, si sale empujado (`deEspaldas`, ver `enganchePorDetras`), y por ella hacia
 * alguno de los sentidos de `sentido` —a menos de noventa grados, que de los dos que tiene la
 * calle es el que le toca—; o, sin `deEspaldas`, desde la calle en la que está el avión, hacia su
 * morro. Y sin dar la vuelta en ningún cruce (`NO_SE_VUELVE`): con el morro hacia allí se rueda
 * hacia allí, aunque la pista en uso quede al otro lado, y la vuelta se da por las calles.
 *
 * El buscador de siempre anda por nudos, y un nudo no sabe por qué tramo se llegó a él: saliendo
 * hacia un lado, daba media vuelta en el primer cruce y volvía por la misma calle. Este anda por
 * tramos con su sentido. Se corre solo para los puestos con APROAR publicado.
 */
function rodajesConSentido(
  grafo: Grafo,
  origen: Punto,
  destinos: readonly Punto[],
  maxSalto: number,
  ocupados: Ocupados | undefined,
  sentido: readonly Punto[],
  {
    deEspaldas,
    enLaPrimera = false,
    pintadaHasta = 0,
    enLaCalle = false,
    atravesada,
  }: {
    readonly deEspaldas?: Punto | null;
    readonly enLaPrimera?: boolean;
    readonly pintadaHasta?: number;
    readonly enLaCalle?: boolean;
    readonly atravesada?: number;
  },
): (Ruta | null)[] {
  const porDetras = deEspaldas ? enganchePorDetras(grafo, origen, deEspaldas, maxSalto, pintadaHasta) : null;
  const salidas = porDetras
    ? [porDetras]
    : deEspaldas
      ? []
      : atravesada !== undefined
        ? enganchesAtravesados(grafo, origen, maxSalto, sentido, atravesada)
        : enganches(grafo, origen, maxSalto, true).filter(
          (e) =>
            !grafo.tramos[e.tramo]!.pista &&
            (!enLaCalle || e.salto <= JUNTO_AL_AVION || sentido.some((h) => punto([e.punto[0] - origen[0], e.punto[1] - origen[1]], h) > 0)),
        );
  if (!salidas.length) return destinos.map(() => null);
  const ocupadosAqui = tramosOcupados(grafo, ocupados);
  const cola = deEspaldas && unitario([0, 0], deEspaldas);
  /** Cómo se toma un tramo sin estar todavía en la calle: 2, ya es ella; 1, todavía es la recta del puesto; 0, no se toma. */
  const entra = (va: Punto | null): 0 | 1 | 2 => {
    if (!va) return 1;
    if (cola && punto(va, cola) >= SIGUE_DE_ESPALDAS) return enLaPrimera ? 0 : 1;
    return sentido.some((h) => punto(va, h) > 0) ? 2 : 0;
  };
  const delTramo = tramosConSentido(grafo);
  // El estado es el tramo, su sentido, si se ha dejado la pista y si ya se está en la calle.
  const elEstado = (tramo: number, alReves: number, fuera: boolean, ya: boolean): number =>
    tramo * 8 + alReves * 4 + (fuera ? 2 : 0) + (ya ? 1 : 0);
  const pasos = new Map<number, PasoConSentido>();
  const cerrados = new Set<number>();
  const monton = new Monton();
  const semillas: { readonly nudo: number; readonly ya: boolean; readonly paso: PasoConSentido }[] = [];
  for (const e of salidas) {
    const t = grafo.tramos[e.tramo]!;
    for (const [nudo, hasta] of [
      [t.a, 0],
      [t.b, t.largo],
    ] as const) {
      const puntos = trozo(t, e.desdeA, hasta);
      const metros = Math.abs(hasta - e.desdeA);
      // De un trozo de menos de un metro no se sabe hacia dónde va: lo dice el siguiente.
      const como = entra(metros < 1 ? null : haciaDondeVa(puntos, HACIA_DONDE_VA));
      if (como === 0) continue;
      const ocupado = pasaPorUnOcupado(puntos, ocupados) || pasaPorUnOcupado([origen, e.punto], ocupados);
      const p = precio(t, metros, ocupado, true);
      semillas.push({
        nudo,
        ya: como === 2,
        paso: {
          clave: laRecta(grafo, origen, e.punto, true) + p.clave,
          coste: e.salto + p.coste,
          metros: e.salto + metros,
          ocupado,
          antes: 0,
          enganche: e,
          puntos,
          ref: t.ref,
          llega: metros < 1 ? null : haciaDondeVa(puntos, Infinity),
        },
      });
    }
  }
  const seguir = (desde: PasoConSentido, id: number, nudo: number, fuera: boolean, ya: boolean): void => {
    for (const iTramo of grafo.desde[nudo]!) {
      const t = grafo.tramos[iTramo]!;
      const alReves = t.a === nudo ? 0 : 1;
      const g = delTramo(iTramo, alReves);
      if (desde.llega && g.sale && punto(desde.llega, g.sale) < NO_SE_VUELVE) continue;
      const como = ya ? 2 : entra(g.va);
      if (como === 0) continue;
      const ocupado = ocupadosAqui.has(iTramo);
      const p = precio(t, t.largo, ocupado, fuera);
      const estado = elEstado(iTramo, alReves, fuera || !t.pista, como === 2);
      const clave = desde.clave + p.clave;
      const hay = pasos.get(estado);
      if (cerrados.has(estado) || (hay && hay.clave <= clave)) continue;
      pasos.set(estado, { clave, coste: p.coste, metros: t.largo, ocupado, antes: id, enganche: null, puntos: g.puntos, ref: t.ref, llega: g.llega });
      monton.meter(estado, clave);
    }
  };
  semillas.forEach((s, i) => seguir(s.paso, -1 - i, s.nudo, true, s.ya));
  while (!monton.vacio) {
    const { estado, clave } = monton.sacar();
    const paso = pasos.get(estado)!;
    if (cerrados.has(estado) || clave > paso.clave) continue;
    cerrados.add(estado);
    const t = grafo.tramos[estado >> 3]!;
    seguir(paso, estado, (estado & 4) === 0 ? t.b : t.a, (estado & 2) !== 0, (estado & 1) !== 0);
  }
  const alDestino = (destino: Punto): Ruta | null => {
    const candidatos: {
      readonly clave: number;
      readonly ultimo: PasoConSentido;
      readonly f: Enganche;
      readonly fin: Punto[];
      readonly metros: number;
      readonly coste: number;
      readonly ocupado: boolean;
    }[] = [];
    for (const f of enganches(grafo, destino, maxSalto, false)) {
      const u = grafo.tramos[f.tramo]!;
      const acabar = (desde: PasoConSentido, fin: Punto[], metros: number, fuera: boolean): void => {
        const va = metros < 1 ? null : haciaDondeVa(fin, COMO_LLEGA);
        if (desde.llega && va && punto(desde.llega, va) < NO_SE_VUELVE) return;
        const ocupado = pasaPorUnOcupado(fin, ocupados) || pasaPorUnOcupado([f.punto, destino], ocupados);
        const p = precio(u, metros, ocupado, fuera);
        const clave = desde.clave + p.clave + laRecta(grafo, f.punto, destino, fuera);
        candidatos.push({ clave, ultimo: desde, f, fin, metros, coste: p.coste, ocupado });
      };
      for (const [nudo, desde] of [
        [u.a, 0],
        [u.b, u.largo],
      ] as const) {
        const fin = trozo(u, desde, f.desdeA);
        const metros = Math.abs(f.desdeA - desde);
        for (const s of semillas) if (s.nudo === nudo && s.ya) acabar(s.paso, fin, metros, true);
        for (const iTramo of grafo.desde[nudo]!) {
          const t = grafo.tramos[iTramo]!;
          for (const alReves of [0, 1]) {
            if ((alReves ? t.a : t.b) !== nudo) continue;
            for (const fuera of [false, true]) {
              const paso = pasos.get(elEstado(iTramo, alReves, fuera, true));
              if (paso) acabar(paso, fin, metros, fuera);
            }
          }
        }
      }
      // Y si origen y destino caen en el mismo tramo, por él, si va hacia donde toca.
      for (const e of salidas) {
        if (e.tramo !== f.tramo) continue;
        const fin = trozo(u, e.desdeA, f.desdeA);
        const metros = Math.abs(f.desdeA - e.desdeA);
        if (metros < 1 || entra(haciaDondeVa(fin, HACIA_DONDE_VA)) !== 2) continue;
        const ocupado = pasaPorUnOcupado([origen, e.punto], ocupados);
        const clave = laRecta(grafo, origen, e.punto, true);
        acabar({ clave, coste: e.salto, metros: e.salto, ocupado, antes: 0, enganche: e, puntos: [], ref: null, llega: null }, fin, metros, true);
      }
    }
    if (!candidatos.length) return null;
    const mejor = candidatos.reduce((m, c) => (c.clave < m.clave ? c : m));
    const ida: { ref: string | null; puntos: Punto[] }[] = [{ ref: grafo.tramos[mejor.f.tramo]!.ref, puntos: mejor.fin }];
    let largo = mejor.metros + mejor.f.salto;
    let coste = mejor.coste + mejor.f.salto;
    let ocupada = mejor.ocupado;
    let desde: Enganche | null = null;
    for (let p: PasoConSentido | undefined = mejor.ultimo; p; ) {
      ida.push({ ref: p.ref, puntos: [...p.puntos] });
      largo += p.metros;
      coste += p.coste;
      ocupada ||= p.ocupado;
      desde = p.enganche;
      if (desde) break;
      p = p.antes < 0 ? semillas[-1 - p.antes]!.paso : pasos.get(p.antes);
    }
    if (!desde) return null;
    const tramos = ida.reverse().filter((paso) => paso.puntos.length > 1);
    return {
      tramos,
      puntos: coser(tramos, [origen], [destino]),
      largo,
      coste,
      ocupada,
      letras: letrasDe(tramos),
      enganche: Math.max(desde.salto, mejor.f.salto),
    };
  };
  return destinos.map(alDestino);
}

/** La calle por la que se rueda dentro de la plataforma y sus puertas a la paralela: `Aerodrome.aipPuestos.primeraPuerta`. */
export interface PuertasDePlataforma {
  readonly calle: string;
  readonly puertas: readonly string[];
}

/** Dónde deja la calle de plataforma el camino a una puerta: el sitio, la puerta y hacia dónde sale. */
interface RamalDePuerta {
  readonly xy: Punto;
  readonly puerta: string;
  readonly sale: Punto;
}

/** Los de cada grafo, que no cambia una vez hecho. */
const RAMALES_DE_PUERTA = new WeakMap<Grafo, WeakMap<PuertasDePlataforma, RamalDePuerta[]>>();

/**
 * Los ramales de las puertas: la punta de la puerta que toca la calle de plataforma, o la del chaflán
 * —en OpenStreetMap, un tramo sin letra— que la une a ella. La puerta por la que este avión no cabe
 * (`Tramo.estrecho`) no tiene: no está disponible.
 */
function ramalesDePuerta(grafo: Grafo, datos: PuertasDePlataforma): RamalDePuerta[] {
  let suyos = RAMALES_DE_PUERTA.get(grafo);
  if (!suyos) RAMALES_DE_PUERTA.set(grafo, (suyos = new WeakMap()));
  const ya = suyos.get(datos);
  if (ya) return ya;
  const hechos: RamalDePuerta[] = [];
  const tocaLaCalle = (nudo: number): boolean => (grafo.desde[nudo] ?? []).some((k) => grafo.tramos[k]!.ref === datos.calle);
  const apunta = (nudo: number, tramo: Tramo, puerta: string): void => {
    const sale = haciaDondeVa(tramo.a === nudo ? tramo.puntos : [...tramo.puntos].reverse(), COMO_LLEGA);
    if (sale) hechos.push({ xy: grafo.nudos[nudo]!, puerta, sale });
  };
  for (const t of grafo.tramos) {
    if (t.ref === null || !datos.puertas.includes(t.ref) || t.estrecho) continue;
    for (const punta of [t.a, t.b]) {
      if (tocaLaCalle(punta)) apunta(punta, t, t.ref);
      for (const k of grafo.desde[punta] ?? []) {
        const chaflan = grafo.tramos[k]!;
        if (chaflan.ref !== null || chaflan.pista || chaflan.estrecho) continue;
        const otra = chaflan.a === punta ? chaflan.b : chaflan.a;
        if (tocaLaCalle(otra)) apunta(otra, chaflan, t.ref);
      }
    }
  }
  suyos.set(datos, hechos);
  return hechos;
}

/**
 * **La primera puerta que esta ruta se encuentra por delante** rodando por la calle de plataforma, antes
 * de dejarla: la que toma, o la que se salta. A menos de `margen` metros de donde empieza a rodar por
 * ella no cuenta, que ya no se puede tomar: el tractor deja el avión con el morro en su boca. `null` si
 * no rueda por esa calle o no se encuentra ninguna.
 */
export function primeraPuertaDe(grafo: Grafo, ruta: Ruta, datos: PuertasDePlataforma, margen = RECTO_HASTA_EL_RAMAL): string | null {
  const ramales = ramalesDePuerta(grafo, datos);
  let metros = 0;
  for (const paso of ruta.tramos) {
    if (paso.ref !== null && datos.puertas.includes(paso.ref)) return null;
    for (let i = 1; i < paso.puntos.length; i++)
      metros += Math.hypot(paso.puntos[i]![0] - paso.puntos[i - 1]![0], paso.puntos[i]![1] - paso.puntos[i - 1]![1]);
    const fin = paso.puntos[paso.puntos.length - 1]!;
    const llega = haciaDondeVa(paso.puntos, Infinity);
    if (metros < margen || !llega) continue;
    const ramal = ramales.find(
      (r) => Math.hypot(r.xy[0] - fin[0], r.xy[1] - fin[1]) <= SOLDADURA && punto(llega, r.sale) >= NO_SE_VUELVE,
    );
    if (ramal) return ramal.puerta;
  }
  return null;
}

/**
 * **Estas rutas de salida, cada una por la primera puerta que se encuentra** (H95): el AIP de Tenerife Sur
 * manda ir al umbral en uso «through the first available apron gate», y por metros dan casi lo mismo
 * todas, que la paralela va al lado de la calle de plataforma: el buscador seguía por dentro hasta la
 * última. `rehacer` traza las mismas rutas en el grafo con las demás puertas encarecidas
 * (`grafoPorSusCalles`). Si por la primera hay un avión parado y por la otra no, por la otra: es
 * «available», disponible. Sin el dato, como estaban.
 */
export function porLaPrimeraPuerta(
  grafo: Grafo,
  rutas: readonly (Ruta | null)[],
  datos: PuertasDePlataforma | undefined,
  rehacer: (grafo: Grafo) => readonly (Ruta | null)[],
  margen?: number,
): (Ruta | null)[] {
  if (!datos) return [...rutas];
  const todas = new Set(datos.puertas);
  const porPuerta = new Map<string, readonly (Ruta | null)[]>();
  return rutas.map((r, k) => {
    const puerta = r && primeraPuertaDe(grafo, r, datos, margen);
    if (!r || !puerta) return r;
    if (r.letras.find((l) => todas.has(l)) === puerta) return r;
    let otras = porPuerta.get(puerta);
    if (!otras) porPuerta.set(puerta, (otras = rehacer(grafoPorSusCalles(grafo, [puerta], todas))));
    const otra = otras[k];
    if (!otra || otra.letras.find((l) => todas.has(l)) !== puerta || (otra.ocupada && !r.ocupada)) return r;
    return otra;
  });
}

/** Lo que tiene que medir un trozo recto de la calle para empujar por él, m. Ver `porLaRectaDeSuCalle`. */
const RECTA_PARA_EMPUJAR = 25;
/** Hasta dónde por delante de ese trozo puede caer la línea del puesto, m. */
const HASTA_LA_RECTA = 60;

/**
 * **Empujar a la recta de la calle, si la línea del puesto llega a su curva** (H88). El R19 y el G20 de
 * Tenerife Sur están en la esquina de la plataforma, y su línea baja a la curva por la que la calle de
 * plataforma se va a la D6, casi por la tangente: siguiéndola de espaldas, el tractor metía el avión por
 * la puerta hasta la paralela, doscientos cuarenta metros. Uno de verdad tuerce antes, sobre la losa, y
 * lo deja en la recta de la calle con el morro hacia la curva.
 *
 * La ruta es esa: por la línea del puesto hasta donde cruza la prolongación de la recta; por ella hacia
 * atrás, hasta `RECTO_HASTA_EL_RAMAL` dentro de la calle; ahí da la vuelta en seco (`Ruta.vuelveEn`, H79)
 * y sigue hacia delante, hacia alguno de los sentidos de `sentido`. `null` si la línea llega atravesada
 * a su calle, si no hay recta a la que torcer o si no es todo pavimento.
 */
export function porLaRectaDeSuCalle(
  grafo: Grafo,
  origen: Punto,
  destinos: readonly Punto[],
  deEspaldas: Punto,
  sentido: readonly Punto[],
  { maxSalto, pintadaHasta = 0, ocupados }: { readonly maxSalto: number; readonly pintadaHasta?: number; readonly ocupados?: Ocupados | undefined },
): (Ruta | null)[] {
  const nada = destinos.map(() => null);
  const u = unitario([0, 0], deEspaldas);
  const e = u && enganchePorDetras(grafo, origen, u, maxSalto, pintadaHasta);
  if (!u || !e) return nada;
  const t = grafo.tramos[e.tramo]!;
  for (const hasta of [0, t.largo]) {
    // La calle, de donde llega la línea hacia atrás, y hacia dónde va ahí.
    const atras = trozo(t, e.desdeA, hasta);
    const va = haciaDondeVa(atras, COMO_LLEGA);
    if (!va || Math.abs(punto(va, u)) <= LLEGA_ATRAVESADO) continue;
    for (let k = 1; k < atras.length; k++) {
      const [q, p] = [atras[k - 1]!, atras[k]!];
      const h = unitario(p, q);
      // La curva todavía: la recta es la primera que la línea cruza atravesada.
      if (!h || Math.hypot(q[0] - p[0], q[1] - p[1]) < RECTA_PARA_EMPUJAR || Math.abs(punto(h, u)) > LLEGA_ATRAVESADO) continue;
      if (!sentido.some((x) => punto(h, x) > 0)) break;
      // Donde la línea del puesto cruza la prolongación de la recta: `origen + u·d = q + h·s`.
      const det = u[1] * h[0] - u[0] * h[1];
      const w: Punto = [q[0] - origen[0], q[1] - origen[1]];
      const d = (w[1] * h[0] - w[0] * h[1]) / det;
      const s = (u[0] * w[1] - u[1] * w[0]) / det;
      const c: Punto = [origen[0] + u[0] * d, origen[1] + u[1] * d];
      const vuelta: Punto = [q[0] - h[0] * RECTO_HASTA_EL_RAMAL, q[1] - h[1] * RECTO_HASTA_EL_RAMAL];
      if (d < EMPIEZA_EL_RETROCESO || d > maxSalto || s < 0 || s > HASTA_LA_RECTA) break;
      if (!grafo.tramos.some((x) => !x.pista && aLaLinea(vuelta, x.puntos) <= EN_LA_MISMA_CALLE)) break;
      if (!porPavimento(grafo, origen, c, true, false) || !porPavimento(grafo, c, q, false, false)) break;
      const ida = d + s + RECTO_HASTA_EL_RAMAL;
      return rodajesConSentido(grafo, vuelta, destinos, 2 * EN_LA_MISMA_CALLE, ocupados, [h], { enLaCalle: true }).map((r) =>
        r && {
          ...r,
          puntos: [origen, c, vuelta, ...r.puntos.slice(1)],
          largo: r.largo + ida,
          coste: r.coste + ida,
          ocupada: !!r.ocupada || pasaPorUnOcupado([origen, c, vuelta], ocupados),
          enganche: Math.max(r.enganche, e.salto),
          vuelveEn: 2,
        },
      );
    }
  }
  return nada;
}

/** Lo más que se empuja más allá del cruce de la línea del puesto con la calle, m. Ver `pasandoElCruce`. */
const MAS_ALLA_DEL_CRUCE = 100;

/**
 * Lo que queda la calle recta por delante donde el tractor deja el avión antes de un ramal, m: los
 * treinta con los que se mira hacia dónde sigue (`MIRA_LA_CALLE` en `remolque.ts`), y dos más. Es un
 * largo del JAZ 90: la rueda de morro queda a veinte metros del ramal y la tripulación arranca recto.
 */
const RECTO_HASTA_EL_RAMAL = 32;

/**
 * **Empujar más solo si se llega antes.** Se empuja a paso de persona (`VA_EMPUJANDO` en
 * `remolque.ts`, 1 m/s) y se rueda a unos quince nudos: cada metro de más que se empuja tiene que
 * ahorrar siete y medio de rodaje. Hasta veinte metros pasado el cruce, que es lo que hace falta
 * para dejar al JAZ 90 en la calle, no son de más.
 */
const RODANDO_VA = 7.5;
/**
 * **Lo que puede seguir un ramal dentro del ancho de su calle, pasado el cruce, y ser un ramal**, m (H103): una
 * puerta que se abre en curva tarda unos metros en apartarse más de `EN_LA_MISMA_CALLE`; la D2 de Tenerife Sur,
 * seis. Más allá, la ruta sigue por la calle y deja el cruce atrás.
 */
const EL_RAMAL_SE_ABRE = 10;
const YA_SE_EMPUJA = 20;

/** Cada cuánto se mira, hacia atrás del cruce, que la calle siga en la misma recta, y lo que se le deja torcer, m. */
const PASO_DEL_CRUCE = 5;
const EN_LA_MISMA_CALLE = 2.5;

/**
 * **La ruta que empieza donde acaba el empuje** (H79): el tractor lleva el avión de espaldas por la
 * línea del puesto hasta la calle, y por ella, hacia atrás, hasta pasar un ramal que queda antes del
 * cruce; lo deja allí con el morro hacia donde sale, y la ruta es desde ahí. Para cada ruta de
 * `rutas`, la de siempre a su destino, la que sale así, o `null` si no la hay o no ahorra.
 *
 * El caso es el T2 de Lanzarote: la C cruza la calle de la plataforma ocho metros por detrás de
 * donde la cruza la línea del puesto, y con el morro al NE, que es su APROAR, la ruta desde el
 * cruce ya la había pasado y bajaba a la R por la B, quinientos cincuenta metros más. Un tractor
 * empuja unos metros más y deja el avión antes de la C.
 *
 * La calle tiene que ir en la misma recta por detrás del cruce, hasta donde se empuja
 * (`MAS_ALLA_DEL_CRUCE`), y no se tuerce en el ramal más de lo que se tuerce en ninguno
 * (`NO_SE_VUELVE`).
 *
 * Y si el AIP manda salir por unas calles (`porLasSuyas`, H85), la que pasa el cruce para tomarlas
 * vale aunque no ahorre: el 18 de Fuerteventura sale por la L2, que queda por detrás de su línea. Y si
 * la que toma está delante, pero a menos de `RECTO_HASTA_EL_RAMAL`, se empuja lo que falta: el 17 tiene
 * la L2 a veintidós metros, y el avión acababa con el morro a medio torcer hacia ella.
 */
export function pasandoElCruce(
  grafo: Grafo,
  destinos: readonly Punto[],
  rutas: readonly (Ruta | null)[],
  deEspaldas: Punto,
  ocupados?: Ocupados,
  porLasSuyas?: (ruta: Ruta) => boolean,
): (Ruta | null)[] {
  const salida: (Ruta | null)[] = rutas.map(() => null);
  const u = unitario([0, 0], deEspaldas);
  if (!u) return salida;
  /** El cruce y hacia dónde va la ruta en la calle, una vez por cada uno que salga distinto. */
  const cruces = new Map<string, { readonly x: Punto; readonly h: Punto; readonly en: number; readonly ks: number[] }>();
  rutas.forEach((r, k) => {
    const origen = r?.puntos[0];
    if (!r || !origen || r.vuelveEn !== undefined) return;
    const porDetras = (p: Punto) => (p[0] - origen[0]) * u[0] + (p[1] - origen[1]) * u[1];
    const deLado = (p: Punto) => Math.abs((p[0] - origen[0]) * u[1] - (p[1] - origen[1]) * u[0]);
    let i = 0;
    while (i + 1 < r.puntos.length && deLado(r.puntos[i + 1]!) <= 2 * EN_LA_RECTA && porDetras(r.puntos[i + 1]!) > porDetras(r.puntos[i]!)) i++;
    if (i < 1 || i + 1 >= r.puntos.length) return;
    const x = r.puntos[i]!;
    const h = haciaDondeVa(r.puntos.slice(i), 2 * COMO_LLEGA);
    // Si la ruta sigue de espaldas, la calle no es esta.
    if (!h || Math.abs(punto(h, u)) >= SIGUE_DE_ESPALDAS) return;
    const clave = `${x[0].toFixed(1)},${x[1].toFixed(1)},${h[0].toFixed(2)},${h[1].toFixed(2)}`;
    const ya = cruces.get(clave);
    if (ya) ya.ks.push(k);
    else cruces.set(clave, { x, h, en: i, ks: [k] });
  });
  for (const { x, h, en, ks } of cruces.values()) {
    const porDetras = (p: Punto) => (x[0] - p[0]) * h[0] + (x[1] - p[1]) * h[1];
    const deLado = (p: Punto) => Math.abs((p[0] - x[0]) * h[1] - (p[1] - x[1]) * h[0]);
    const enElEje = (d: number): Punto => [x[0] - h[0] * d, x[1] - h[1] * d];
    const cajas = cajasDeLosTramos(grafo.tramos);
    // Hasta dónde va la calle en la misma recta, hacia atrás.
    const cerca = grafo.tramos.filter((t, k) => !t.pista && aLaCaja(cajas, k, x) <= MAS_ALLA_DEL_CRUCE + EN_LA_MISMA_CALLE);
    let llega = 0;
    while (
      llega + PASO_DEL_CRUCE <= MAS_ALLA_DEL_CRUCE &&
      cerca.some((t) => aLaLinea(enElEje(llega + PASO_DEL_CRUCE), t.puntos) <= EN_LA_MISMA_CALLE)
    )
      llega += PASO_DEL_CRUCE;
    // Por las que manda el AIP, y con el ramal delante pero cerca: lo que falta para quedar recto hasta él.
    if (porLasSuyas)
      for (const k of ks) {
        const r = rutas[k]!;
        if (!porLasSuyas(r)) continue;
        let j = en;
        while (j + 1 < r.puntos.length && deLado(r.puntos[j + 1]!) <= EN_LA_MISMA_CALLE && porDetras(r.puntos[j + 1]!) <= 0) j++;
        const falta = RECTO_HASTA_EL_RAMAL + porDetras(r.puntos[j]!);
        if (falta < 1 || falta > llega) continue;
        salida[k] = {
          ...r,
          puntos: [...r.puntos.slice(0, en + 1), enElEje(falta), ...r.puntos.slice(en)],
          largo: r.largo + 2 * falta,
          coste: r.coste + 2 * falta,
          vuelveEn: en + 1,
        };
      }
    // Y si en ese trozo hay algún cruce: sin él no hay ramal que tomar.
    const hayRamal = grafo.nudos.some((n, k) => {
      const d = porDetras(n);
      return d > 1 && d + RECTO_HASTA_EL_RAMAL <= llega && deLado(n) <= EN_LA_MISMA_CALLE && (grafo.desde[k]?.length ?? 0) > 2;
    });
    if (!hayRamal) continue;
    const desde = enElEje(llega);
    const otras = rodajesConSentido(
      grafo,
      desde,
      ks.map((k) => destinos[k]!),
      2 * EN_LA_MISMA_CALLE,
      ocupados,
      [h],
      { enLaCalle: true },
    );
    ks.forEach((k, n) => {
      const r = rutas[k]!;
      const otra = otras[n];
      if (!otra || salida[k]) return;
      // Donde deja la calle: el último punto que todavía va por ella, antes del cruce.
      let j = 0;
      while (j + 1 < otra.puntos.length && deLado(otra.puntos[j + 1]!) <= EN_LA_MISMA_CALLE && porDetras(otra.puntos[j + 1]!) > 1) j++;
      const ramal = porDetras(otra.puntos[j]!);
      /*
       * Y el ramal que se abre en curva suave (H103): la D2 de Tenerife Sur sale de la calle de plataforma ocho metros
       * por detrás de donde la cruza la línea del R45, y su primer punto aún cae dentro del ancho de la calle. Vale
       * si deja la calle antes de `EL_RAMAL_SE_ABRE` por delante del cruce; si sigue por ella más allá, no es un ramal.
       */
      let s = j + 1;
      while (s < otra.puntos.length && deLado(otra.puntos[s]!) <= EN_LA_MISMA_CALLE && porDetras(otra.puntos[s]!) > -EL_RAMAL_SE_ABRE) s++;
      const sigue = otra.puntos[s];
      if (j === 0 || !sigue || deLado(sigue) <= EN_LA_MISMA_CALLE) return;
      const hasta = ramal + RECTO_HASTA_EL_RAMAL;
      if (hasta > llega) return;
      const vuelta = enElEje(hasta);
      const hastaElCruce = Math.hypot(x[0] - r.puntos[0]![0], x[1] - r.puntos[0]![1]);
      const metros = hastaElCruce + hasta;
      const rodando = otra.largo - (llega - hasta);
      const manda = !!porLasSuyas && !porLasSuyas(r) && porLasSuyas(otra);
      if (!manda && r.largo - hastaElCruce - rodando < RODANDO_VA * (hasta - YA_SE_EMPUJA)) return;
      const ida = [...r.puntos.slice(0, en + 1), vuelta];
      salida[k] = {
        tramos: otra.tramos,
        puntos: [...ida, ...otra.puntos.filter((p, i) => i > 0 && !(i <= j && porDetras(p) > hasta - 0.5))],
        largo: metros + rodando,
        coste: metros + otra.coste,
        ocupada: !!otra.ocupada || pasaPorUnOcupado(ida, ocupados),
        letras: otra.letras,
        enganche: r.enganche,
        vuelveEn: ida.length - 1,
      };
    });
  }
  return salida;
}

/**
 * **Una ruta con un trozo fijo por delante** (H150): la vuelta pintada por la que se sale de un puesto
 * (`vueltaDeSalida` en `puestos-del-aip.ts`), que no es calle del grafo —metida en él, la punta de su flecha, a menos de la
 * soldadura de la raya de entrada del AG3 de Los Rodeos, la torcía hasta ella, y desde la parada el buscador volvía por la
 * raya de entrada, que es más corta—, y lo que el buscador traza desde donde acaba. Lo de delante, hasta `exactaHasta`, se rueda y se pinta tal cual (`Ruta.exactaDesde`), como la vuelta del
 * AG1 (H149); si la ruta ya trae lo suyo exacto, se queda lo suyo. `ref`, la calle de la que es la raya.
 */
export function precedidaDe(antes: readonly Punto[], ref: string | null, exactaHasta: number, ruta: Ruta): Ruta {
  const primero = ruta.puntos[0];
  const ultimo = antes.at(-1);
  const repetido = !!primero && !!ultimo && Math.hypot(primero[0] - ultimo[0], primero[1] - ultimo[1]) < 0.5;
  const corre = antes.length - (repetido ? 1 : 0);
  const mas = largoDe(antes) + (ultimo && primero && !repetido ? Math.hypot(primero[0] - ultimo[0], primero[1] - ultimo[1]) : 0);
  const exacta =
    ruta.exactaDesde !== undefined
      ? { exactaDesde: ruta.exactaDesde + corre, ...(ruta.exactaHasta !== undefined ? { exactaHasta: ruta.exactaHasta + corre } : {}) }
      : // Desde el segundo punto: desde el primero `alisarRuta` lo alisa todo, y el primer tramo de la vuelta es recto.
        { exactaDesde: Math.min(1, exactaHasta), exactaHasta };
  return {
    ...ruta,
    tramos: [{ ref, puntos: [...antes] }, ...ruta.tramos],
    puntos: [...antes, ...(repetido ? ruta.puntos.slice(1) : ruta.puntos)],
    largo: ruta.largo + mas,
    coste: ruta.coste + mas,
    letras: ref && ruta.letras[0] !== ref ? [ref, ...ruta.letras] : ruta.letras,
    ...exacta,
    ...(ruta.vuelveEn !== undefined ? { vuelveEn: ruta.vuelveEn + corre } : {}),
  };
}

/** La ruta entre dos puntos. Ver `rodajesDesde`, que es quien la busca. */
export function rodajeEntre(
  grafo: Grafo,
  origen: Punto,
  destino: Punto,
  maxSalto = 220,
  ocupados?: Ocupados,
  opciones: Parameters<typeof rodajesDesde>[5] = {},
): Ruta | null {
  return rodajesDesde(grafo, origen, [destino], maxSalto, ocupados, opciones)[0] ?? null;
}

/**
 * Si una recta entre dos puntos va por pavimento de punta a punta, pista
 * incluida. Es la regla de las rectas de enganche para quien traza a mano
 * sobre la pista: ver `entradaEnPista` en `plan-de-vuelo.ts`.
 */
export function rectaPorPavimento(grafo: Grafo, a: Punto, b: Punto): boolean {
  return porPavimento(grafo, a, b, false, true);
}

/**
 * **Si en un punto hay pavimento**, con la cuenta de `enElPavimento` —y el
 * margen también alrededor de las plataformas, ver `MARGEN_DEL_PAVIMENTO`—
 * pero sin recorrer el aeropuerto entero cada vez.
 *
 * El buscador lo pregunta cada dos metros de cada recta de enganche, y un
 * aeropuerto grande son ochenta calles y catorce plataformas: preguntándolo a
 * lo bruto, las pruebas de rodaje pasaron de segundos a minutos. Así que las
 * piezas se reparten una vez en una rejilla y cada pregunta mira solo las de
 * su casilla.
 */
/**
 * `pavimentoDe`, hecho la primera vez que se pregunta y guardado por
 * aeródromo: un campo tiene su grafo para quien juega y otro por cada tipo
 * del tráfico, y el pavimento es el mismo para todos.
 */
function pavimentoGuardado(
  aero: Aerodrome,
  que: "todo" | "pista" | "plataforma",
  margen: number,
): (p: Punto) => boolean {
  let hecho: ((p: Punto) => boolean) | null = null;
  return (p) => {
    if (!hecho) {
      let delCampo = PAVIMENTOS.get(aero);
      if (!delCampo) PAVIMENTOS.set(aero, (delCampo = new Map()));
      const clave = `${que}:${margen}`;
      hecho = delCampo.get(clave) ?? null;
      if (!hecho) {
        const solo =
          que === "pista"
            ? { ...aero, taxiways: [], aprons: [] }
            : que === "plataforma"
              ? { ...aero, runways: [], taxiways: [] }
              : aero;
        const base = pavimentoDe(solo, margen);
        /*
         * **Y un edificio no es pavimento**, aunque la plataforma lo rodee.
         * En Silvio Pettirossi un hangar largo y estrecho está metido en la
         * plataforma de aviación general, con puestos delante de su puerta, y
         * la recta del puesto a la calle lo atravesaba: el avión chocaba con
         * él a los ocho segundos de rodar. La pista no lleva edificios.
         */
        const edificio = que === "pista" ? null : edificiosDe(aero);
        hecho = edificio ? (q) => base(q) && !edificio(q) : base;
        delCampo.set(clave, hecho);
      }
    }
    return hecho(p);
  };
}

const PAVIMENTOS = new WeakMap<Aerodrome, Map<string, (p: Punto) => boolean>>();

/**
 * **Si en un punto hay pavimento dibujado**, sin holgura y sin quitar los edificios: lo mismo que
 * `enElPavimentoDe`, con la rejilla de aquí. Es lo que pisan las ruedas, y el empuje lo pregunta
 * en cada pose de cada puesto: ver `ruedas-en-el-empuje.ts` (H81).
 */
export function pavimentoDibujado(aero: Aerodrome): (p: Punto) => boolean {
  let delCampo = PAVIMENTOS.get(aero);
  if (!delCampo) PAVIMENTOS.set(aero, (delCampo = new Map()));
  let hecho = delCampo.get("dibujado");
  if (!hecho) delCampo.set("dibujado", (hecho = pavimentoDe(aero, 0)));
  return hecho;
}

/**
 * Lo que se aparta la raya de la pared de un edificio, m. Es el eje del
 * avión, no su ala: el ala la cuida `aprieta` al trazar por las calles.
 */
export const LEJOS_DE_LA_PARED = 3;

/**
 * **Si un punto cae dentro de un edificio**, o a menos de
 * `LEJOS_DE_LA_PARED` de su pared. Con su rejilla, como el pavimento.
 */
function edificiosDe(aero: Aerodrome): (p: Punto) => boolean {
  const CASILLA = 32;
  const casillas = new Map<number, (readonly Punto[])[]>();
  const claveDe = (i: number, j: number) => i * 100003 + j;
  for (const e of aero.buildings ?? []) {
    const poligono = e.polygon;
    if (poligono.length < 3) continue;
    const xs = poligono.map((q) => q[0]);
    const ys = poligono.map((q) => q[1]);
    const m = LEJOS_DE_LA_PARED;
    for (let i = Math.floor((Math.min(...xs) - m) / CASILLA); i <= Math.floor((Math.max(...xs) + m) / CASILLA); i++)
      for (let j = Math.floor((Math.min(...ys) - m) / CASILLA); j <= Math.floor((Math.max(...ys) + m) / CASILLA); j++) {
        const k = claveDe(i, j);
        let lista = casillas.get(k);
        if (!lista) casillas.set(k, (lista = []));
        lista.push(poligono);
      }
  }
  return (p) => {
    const lista = casillas.get(claveDe(Math.floor(p[0] / CASILLA), Math.floor(p[1] / CASILLA)));
    if (!lista) return false;
    for (const poligono of lista) {
      if (dentroDe(p, poligono)) return true;
      for (let i = 0; i < poligono.length; i++)
        if (alSegmento(p, poligono[i]!, poligono[(i + 1) % poligono.length]!) < LEJOS_DE_LA_PARED)
          return true;
    }
    return false;
  };
}

function pavimentoDe(aero: Aerodrome, margen: number): (p: Punto) => boolean {
  /*
   * Casillas de dieciséis metros: de sesenta y cuatro, una casilla de Gran
   * Canaria llevaba dentro media plataforma y una docena de calles, y la
   * cuenta se comía casi medio segundo al elegir la salida. Y las casillas
   * que caen enteras dentro de una plataforma se apuntan aparte: ahí la
   * respuesta es «sí» sin mirar nada.
   */
  const CASILLA = 16;
  type Pieza =
    | { readonly a: Punto; readonly b: Punto; readonly media: number }
    | { readonly poligono: readonly Punto[] };
  const casillas = new Map<number, Pieza[]>();
  const llenas = new Set<number>();
  const claveDe = (i: number, j: number) => i * 100003 + j;
  const poner = (pieza: Pieza, minX: number, minY: number, maxX: number, maxY: number) => {
    for (let i = Math.floor(minX / CASILLA); i <= Math.floor(maxX / CASILLA); i++)
      for (let j = Math.floor(minY / CASILLA); j <= Math.floor(maxY / CASILLA); j++) {
        const k = claveDe(i, j);
        let lista = casillas.get(k);
        if (!lista) casillas.set(k, (lista = []));
        lista.push(pieza);
      }
  };
  const linea = (eje: readonly Punto[], media: number, cerrada = false) => {
    const n = cerrada ? eje.length : eje.length - 1;
    for (let i = 0; i < n; i++) {
      const a = eje[i]!;
      const b = eje[(i + 1) % eje.length]!;
      poner(
        { a, b, media },
        Math.min(a[0], b[0]) - media,
        Math.min(a[1], b[1]) - media,
        Math.max(a[0], b[0]) + media,
        Math.max(a[1], b[1]) + media,
      );
    }
  };
  for (const pista of aero.runways) linea(pista.centerline, (pista.widthM ?? 45) / 2 + margen);
  for (const calle of aero.taxiways)
    linea(calle.path, (calle.widthM ?? ANCHO_RODADURA) / 2 + margen);
  for (const plataforma of aero.aprons) {
    const poligono = plataforma.polygon;
    if (poligono.length < 3) continue;
    // El margen alrededor de la plataforma es el de su borde, como una calle.
    if (margen > 0) linea(poligono, margen, true);
    const xs = poligono.map((q) => q[0]);
    const ys = poligono.map((q) => q[1]);
    const [minX, minY] = [Math.min(...xs), Math.min(...ys)];
    const [maxX, maxY] = [Math.max(...xs), Math.max(...ys)];
    const pieza: Pieza = { poligono };
    // Las casillas que pisa el borde, andándolo a medio paso de casilla.
    const borde = new Set<number>();
    for (let v = 0; v < poligono.length; v++) {
      const a = poligono[v]!;
      const b = poligono[(v + 1) % poligono.length]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.ceil(l / (CASILLA / 2)));
      for (let s = 0; s <= n; s++) {
        const x = a[0] + ((b[0] - a[0]) * s) / n;
        const y = a[1] + ((b[1] - a[1]) * s) / n;
        for (const dx of [-1, 0, 1])
          for (const dy of [-1, 0, 1])
            borde.add(claveDe(Math.floor(x / CASILLA) + dx, Math.floor(y / CASILLA) + dy));
      }
    }
    for (let i = Math.floor(minX / CASILLA); i <= Math.floor(maxX / CASILLA); i++)
      for (let j = Math.floor(minY / CASILLA); j <= Math.floor(maxY / CASILLA); j++) {
        const k = claveDe(i, j);
        if (llenas.has(k)) continue;
        if (!borde.has(k)) {
          // Sin borde dentro, la casilla está entera dentro o entera fuera.
          if (dentroDe([(i + 0.5) * CASILLA, (j + 0.5) * CASILLA], poligono)) llenas.add(k);
          continue;
        }
        let lista = casillas.get(k);
        if (!lista) casillas.set(k, (lista = []));
        lista.push(pieza);
      }
  }
  return (p) => {
    const k = claveDe(Math.floor(p[0] / CASILLA), Math.floor(p[1] / CASILLA));
    if (llenas.has(k)) return true;
    const lista = casillas.get(k);
    if (!lista) return false;
    for (const pieza of lista) {
      if ("poligono" in pieza) {
        if (dentroDe(p, pieza.poligono)) return true;
      } else if (alSegmento(p, pieza.a, pieza.b) < pieza.media) return true;
    }
    return false;
  };
}


/** Punto dentro de un polígono, por el número de cruces. */
function dentroDe(p: Punto, poligono: readonly Punto[]): boolean {
  let dentro = false;
  for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
    const a = poligono[i]!;
    const b = poligono[j]!;
    if (
      a[1] > p[1] !== b[1] > p[1] &&
      p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      dentro = !dentro;
  }
  return dentro;
}

/** Si el ala de este avión no pasa por este tramo sin rozar un edificio. */
function aprieta(
  path: readonly Punto[],
  estorbos: readonly {
    poligono: readonly Punto[];
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  }[],
  semiala: number,
): boolean {
  const holgura = semiala + MARGEN_DE_ALA;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i]!;
    const b = path[i + 1]!;
    const minX = Math.min(a[0], b[0]) - holgura;
    const maxX = Math.max(a[0], b[0]) + holgura;
    const minY = Math.min(a[1], b[1]) - holgura;
    const maxY = Math.max(a[1], b[1]) + holgura;
    for (const e of estorbos) {
      if (e.maxX < minX || e.minX > maxX || e.maxY < minY || e.minY > maxY)
        continue;
      for (const v of e.poligono) if (alSegmento(v, a, b) < holgura) return true;
    }
  }
  return false;
}

/** Distancia de un punto a un segmento, en metros. */
function alSegmento(p: Punto, a: Punto, b: Punto): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-9) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  const u = Math.max(
    0,
    Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2),
  );
  return Math.hypot(p[0] - (a[0] + dx * u), p[1] - (a[1] + dy * u));
}

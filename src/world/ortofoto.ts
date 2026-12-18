/**
 * La ortofoto pública, estirada sobre el relieve.
 *
 * Es la manta del mundo, y sustituye a las teselas fotorrealistas de Google
 * para el terreno. Sale del PNOA del Instituto Geográfico Nacional bajo
 * **CC BY 4.0**, se extrae una vez con `scripts/pnoa-a-ortofoto.mjs` y se
 * versiona: en tiempo de juego no se le pide nada a nadie.
 *
 * Existe por una tarde concreta. Las teselas de Google dejaron de servirse con
 * un «no disponibles para tu cuenta y tu región» y el juego se quedó sin mundo
 * —sin avisar, además, porque caía al mundo dibujado en silencio—. Un
 * simulador que va a estar en aulas paraguayas no puede depender de que una
 * cuenta ajena siga diciendo que sí.
 *
 * ## Lo que se gana y lo que se pierde
 *
 * Se gana independencia, y se gana nitidez desde arriba: a un metro por píxel
 * se ve la pista con su eje y su raya de borde, mejor que la textura de la
 * fotogrametría. Se pierde el volumen — la fotogrametría traía los edificios
 * en tres dimensiones y una ortofoto es plana. La Laguna deja de tener casas
 * con tejado y pasa a ser un dibujo de casas visto desde arriba.
 *
 * Es una pérdida real y se acepta a cambio de que el mundo sea nuestro.
 *
 * ## Dos capas, como el relieve
 *
 * Una fina sobre el aeródromo y otra ancha sobre el escenario, por el mismo
 * motivo que el relieve tiene dos: el detalle que hace falta rodando es
 * absurdo a diez kilómetros, y una sola imagen para las dos cosas o pesa
 * veinte megas o es una acuarela.
 *
 * ## Y por encima, las teselas
 *
 * Donde hay juego de teselas —las siete islas Canarias—, la isla entera se
 * pinta además por teselas que se bajan según se miran, y éstas se quedan de
 * base: lo que se ve mientras llegan y sin red. Ver `teselas-de-ortofoto.ts`
 * y el ADR 0018.
 */

import {
  ClampToEdgeWrapping,
  LinearFilter,
  SRGBColorSpace,
  Texture,
  TextureLoader,
} from "three";
import {
  conPlazo,
  PLAZO_DE_DATO,
  PLAZO_DE_IMAGEN,
} from "../datos/con-plazo";
import { LADO_DEL_COLOR, revelador, type Revelador } from "./revelador";

/** Lo que el extractor deja escrito al lado de cada imagen. */
export interface FichaDeOrtofoto {
  readonly id: string;
  readonly encuadre: "cerca" | "lejos" | "medio" | "horizonte";
  readonly fuente: string;
  readonly licencia: string;
  readonly esquina: { readonly col: number; readonly fila: number };
  readonly origen: { readonly lat: number; readonly lon: number };
  readonly zoom: number;
  /**
   * Lo que cubre de lado, en metros. Lo escribe el extractor.
   *
   * Lo necesita quien tenga que saber **hasta dónde llega** esta foto sin
   * mirar la imagen: el anillo del horizonte se parte en dos justo por el
   * borde de la de en medio. Ver `partirElHorizonte`.
   */
  readonly tamanoM?: number;
  readonly metrosPorPixel: number;
  readonly pixeles: { readonly ancho: number; readonly alto: number };
  /**
   * Cuánto hay que multiplicar esta foto para que case con la del mapa fino.
   *
   * Solo lo llevan las del horizonte, y solo si se ha medido. El anillo lejano
   * y el mapa fino son dos fotografías distintas del mismo sitio —otro vuelo,
   * otro día, otra compresión— y se juntan a tope: **un cuadrado dibujado en
   * el suelo**, que es lo que se contó jugando como «las ortofotos siguen
   * mal». Medido en el trozo que las dos cubren, el horizonte de Fuerteventura
   * salía un cuarenta y siete por ciento más claro.
   *
   * El número lo calcula `scripts/casar-exposicion.mjs` y siempre es menor o
   * igual que uno: se oscurece el horizonte, que es lo que sabe hacer el color
   * de un material sin tocar la textura, y manda el mapa fino, que es el que
   * se mira de cerca.
   */
  readonly exposicion?: number;
}

export interface Ortofoto {
  readonly textura: Texture;
  readonly ficha: FichaDeOrtofoto;
  /**
   * Dónde cae un punto del mundo dentro de la imagen, de 0 a 1.
   *
   * `x` y `z` en metros del marco local del juego, con la Z hacia el sur.
   */
  uv(x: number, z: number): { u: number; v: number };
  /**
   * De qué color es la fotografía en ese punto del mundo, o `null` fuera.
   *
   * Sirve para que lo que se dibuja **encima** del terreno pegue con lo que
   * hay debajo: las casas de la ciudad procedimental eran cajas claras sobre
   * una fotografía, y un barrio blanco sobre un tejado rojo se ve a un
   * kilómetro. Tomando el color del suelo, la caja deja de ser un añadido y
   * pasa a ser el volumen de lo que ya se veía plano.
   */
  color(x: number, z: number): { r: number; g: number; b: number } | null;
  /**
   * Hasta dónde llega la fotografía, en metros del mundo.
   *
   * Lo necesita la capa fina: se dibuja como una manta recortada sobre el
   * aeródromo, y una manta hay que saber dónde acaba. La ancha no lo usa
   * porque se estira sobre el relieve entero.
   */
  readonly limites: {
    readonly x0: number;
    readonly x1: number;
    readonly z0: number;
    readonly z1: number;
  };
}

/**
 * Cuánto se oscurece esta foto para que case con la del mapa fino.
 *
 * Uno cuando no se ha medido —no corregir es la respuesta correcta cuando no
 * se sabe— y nunca más de uno: aclarar una textura no se puede hacer con el
 * color de un material, y además el que manda es el mapa fino. El suelo de
 * medio está para que una ficha estropeada no apague el paisaje entero sin
 * que nadie se entere; el peor caso medido pide 0,68.
 *
 * Ver `scripts/casar-exposicion.mjs`, que es quien saca el número.
 */
export function exposicionDe(ficha: Pick<FichaDeOrtofoto, "exposicion">): number {
  const e = ficha.exposicion;
  if (typeof e !== "number" || !Number.isFinite(e)) return 1;
  return Math.min(1, Math.max(0.5, e));
}

/*
 * Solo el número de la exposición de cada horizonte, ya dentro del paquete:
 * son unos bytes, y hacen falta para casar la isla del vecino sin bajarse su
 * foto del horizonte, que no se usa. Ver `exposicionDelVecino`.
 */
const EXPOSICION_DEL_HORIZONTE = import.meta.glob(
  "../../data/ortho/*-horizonte.json",
  { eager: true, import: "exposicion" },
) as Record<string, number | undefined>;

function exposicionDelHorizonte(id: string): number {
  const ruta = Object.keys(EXPOSICION_DEL_HORIZONTE).find((k) =>
    k.endsWith(`/${id}-horizonte.json`),
  );
  return exposicionDe({
    exposicion: ruta ? EXPOSICION_DEL_HORIZONTE[ruta] : undefined,
  });
}

/**
 * Cuánto se multiplica la foto del vecino para que case con el horizonte de
 * casa.
 *
 * El vecino se viste con su foto fina, a su luz de siempre; alrededor, la
 * misma isla sale en el anillo del horizonte de casa, que va oscurecido para
 * casar con el mapa fino **de casa**. Y cada isla se voló otro día: Gran
 * Canaria pide 0,69 y Los Rodeos 0,95. Visto desde Gando, Tenerife llevaba
 * dos cuadros de dieciocho kilómetros un 36 % más claros que el resto de la
 * isla — «esos cortes de tono en la isla».
 *
 * Los horizontes de los dos salen del mismo mosaico, así que sobre la isla
 * del vecino son la misma foto: basta con llevar la del vecino a la escala
 * de casa, que es el cociente de las dos correcciones. Aquí sí se aclara si
 * hace falta —de Los Rodeos a Gran Canaria sale 1,36—: el color de un
 * material pasa de uno sin problema, y lo que manda aquí es el anillo de
 * casa, que es lo que rodea a la isla.
 */
export function exposicionDelVecino(casa: string, vecino: string): number {
  const f = exposicionDelHorizonte(casa) / exposicionDelHorizonte(vecino);
  return Math.min(1.5, Math.max(0.5, f));
}

/*
 * **Los ficheros, con `import.meta.glob`.**
 *
 * Igual que el relieve y las ciudades: así Vite los emite al empaquetar y les
 * pone su huella. Una ruta relativa a `import.meta.url` funciona en desarrollo
 * y desaparece en producción, que es la clase de fallo que solo se ve una vez
 * desplegado.
 */
const IMAGENES = import.meta.glob("../../data/ortho/*.jpg", {
  query: "?url",
  import: "default",
  eager: true,
}) as Record<string, string>;

const FICHAS = import.meta.glob("../../data/ortho/*.json", {
  query: "?url",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** El tamaño de una tesela WMTS. Lo mismo que usó el extractor. */
const TESELA = 256;

/**
 * Dónde está un punto del planeta dentro del mosaico de Web Mercator, en
 * píxeles de ese nivel.
 */
function enPixelesDelMundo(lat: number, lon: number, zoom: number) {
  const n = 2 ** zoom * TESELA;
  const rad = (lat * Math.PI) / 180;
  return {
    x: ((lon + 180) / 360) * n,
    y: ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n,
  };
}

/**
 * Carga una capa de ortofoto, o `undefined` si no la hay.
 *
 * Que falte no puede dejar a nadie sin volar: sin ella el terreno se pinta con
 * sus bandas de color, que es lo que había antes y sigue funcionando.
 */
export async function cargarOrtofoto(
  id: string,
  encuadre: "cerca" | "lejos" | "medio" | "horizonte",
): Promise<Ortofoto | undefined> {
  const nombre = `${id}-${encuadre}`;
  const urlImagen = Object.entries(IMAGENES).find(([k]) =>
    k.endsWith(`/${nombre}.jpg`),
  )?.[1];
  const urlFicha = Object.entries(FICHAS).find(([k]) =>
    k.endsWith(`/${nombre}.json`),
  )?.[1];
  if (!urlImagen || !urlFicha) return undefined;

  try {
    /*
     * **Con plazo, los dos.**
     *
     * `loadAsync` envuelve un `new Image()` con `onload` y `onerror`, y no
     * tiene plazo: una petición que se queda a medias sin llegar a fallar no
     * dispara ninguno de los dos, la promesa no se resuelve **jamás**, y el
     * arranque entero se para detrás de ella porque esto va en el
     * `Promise.all` de `main.ts`.
     *
     * Ése era el cuelgue que sacaba un falso rojo por tirada en el barrido:
     * arranque normal de 1,6 s, cuelgue de más de 120, y la consola callada —
     * porque una promesa pendiente es silenciosa. Ver `datos/con-plazo.ts`.
     */
    const res = await conPlazo(
      fetch(urlFicha),
      PLAZO_DE_DATO,
      `la ficha de ${nombre}`,
    );
    if (!res?.ok) return undefined;
    const ficha = (await res.json()) as FichaDeOrtofoto;

    const cargada = await cargarLaFoto(urlImagen, nombre);
    // Sin foto se vuela igual, sobre el relieve dibujado, que es lo que hacen
    // los escenarios que no la tienen. Sin plazo no se vuela en absoluto.
    if (!cargada) return undefined;
    const { textura, datos } = cargada;
    textura.colorSpace = SRGBColorSpace;
    // Sin repetición: fuera del encuadre se estira el borde, que es mejor que
    // ver el mosaico repetido hasta el horizonte.
    textura.wrapS = ClampToEdgeWrapping;
    textura.wrapT = ClampToEdgeWrapping;
    textura.minFilter = LinearFilter;
    textura.magFilter = LinearFilter;
    textura.generateMipmaps = false;

    /*
     * **De metros del juego a píxeles de la imagen.**
     *
     * El origen del marco local es el punto de referencia del aeródromo, y de
     * él se sabe su sitio exacto en el mosaico. La esquina de la imagen también
     * —la escribe el extractor—, así que el resto es una resta.
     *
     * Y la Z va al revés: en el mundo del juego el norte es la Z negativa, y en
     * un mosaico de mapas la fila crece hacia el sur. Se anulan, así que la V
     * sale directa. Es de las pocas veces en este proyecto que dos convenciones
     * opuestas se cancelan en vez de morderse.
     */
    const centro = enPixelesDelMundo(
      ficha.origen.lat,
      ficha.origen.lon,
      ficha.zoom,
    );
    const esquinaX = ficha.esquina.col * TESELA;
    const esquinaY = ficha.esquina.fila * TESELA;
    const mpp = ficha.metrosPorPixel;

    const uv = (x: number, z: number) => ({
      u: (centro.x - esquinaX + x / mpp) / ficha.pixeles.ancho,
      v: 1 - (centro.y - esquinaY + z / mpp) / ficha.pixeles.alto,
    });

    const LADO = LADO_DEL_COLOR;

    const color = (x: number, z: number) => {
      if (!datos) return null;
      const { u, v } = uv(x, z);
      if (u < 0 || u > 1 || v < 0 || v > 1) return null;
      const cx = Math.min(LADO - 1, Math.max(0, Math.floor(u * LADO)));
      // La V del mundo de las texturas va de abajo arriba; la de un lienzo, al
      // revés. Aquí sí se muerden, así que hay que darle la vuelta.
      const cy = Math.min(LADO - 1, Math.max(0, Math.floor((1 - v) * LADO)));
      const i = (cy * LADO + cx) * 4;
      return {
        r: datos[i]! / 255,
        g: datos[i + 1]! / 255,
        b: datos[i + 2]! / 255,
      };
    };

    /*
     * **Los bordes, deshaciendo la cuenta de arriba.**
     *
     * La esquina del mosaico cae donde cae —es un borde de tesela, no el
     * aeródromo— así que la imagen no está centrada en el origen y no vale
     * suponer «medio lado a cada lado». Se despeja de la misma fórmula: la Z
     * pequeña es el norte, que en la imagen es la fila cero.
     */
    const dx = centro.x - esquinaX;
    const dy = centro.y - esquinaY;
    const limites = {
      x0: -dx * mpp,
      x1: (ficha.pixeles.ancho - dx) * mpp,
      z0: -dy * mpp,
      z1: (ficha.pixeles.alto - dy) * mpp,
    };

    return { textura, ficha, uv, color, limites };
  } catch {
    // Sin ortofoto se vuela igual. Ver la cabecera.
    return undefined;
  }
}

/** La foto lista para la tarjeta y su copia pequeña del color, o `null` si no la hay. */
interface FotoCargada {
  readonly textura: Texture;
  readonly datos: Uint8ClampedArray | null;
}

/**
 * **La foto, revelada fuera del hilo principal donde se pueda.**
 *
 * Ver `revelador.ts`: si el navegador tiene con qué, se baja como `Blob` y el
 * `Worker` la devuelve decodificada, ya dada la vuelta para la tarjeta, con su
 * copia del color hecha. Si no, o si con esta foto falla, por el camino de
 * siempre (`porElHiloPrincipal`).
 *
 * Con plazo, los dos, por lo mismo que la ficha: una petición a medias no
 * puede parar el arranque. Si el plazo salta por el camino del `Worker` no se
 * prueba el otro, que sería esperar dos veces: sin foto se vuela igual.
 */
export async function cargarLaFoto(
  url: string,
  nombre: string,
  quien: Revelador = revelador(),
): Promise<FotoCargada | undefined> {
  if (!(await quien.puede())) return porElHiloPrincipal(url, nombre);
  const fuera = await conPlazo(
    fueraDelHilo(url, quien),
    PLAZO_DE_IMAGEN,
    `la ortofoto de ${nombre}`,
  );
  if (fuera === undefined) return undefined;
  return fuera ?? porElHiloPrincipal(url, nombre);
}

async function fueraDelHilo(url: string, quien: Revelador): Promise<FotoCargada | null> {
  const res = await fetch(url);
  if (!res.ok) return null;
  const revelada = await quien.foto(await res.blob());
  if (!revelada) return null;
  const { imagen } = revelada;
  const { width, height } = imagen;
  const textura = new Texture(imagen);
  // Ya viene dada la vuelta: con una `ImageBitmap`, la tarjeta no aplica `flipY`.
  textura.flipY = false;
  textura.needsUpdate = true;
  /*
   * **Y se cierra en cuanto está en la tarjeta**, que es lo que se hace con
   * las teselas: una `ImageBitmap` guarda la foto decodificada hasta que se
   * cierra, y con las de El Hierro y sus dos vecinas eran unos ciento
   * cincuenta megas que no hacen falta (H9c). La copia del color ya está
   * aparte. Y si se tira antes de subirla, también.
   *
   * En su sitio se queda su tamaño, que es lo que sigue ocupando en la
   * tarjeta: una `ImageBitmap` cerrada mide cero por cero, y el banco de
   * rendimiento, que suma las texturas por lo que mide su imagen, dejaba de
   * ver ciento setenta megas de fotos (H275). Cambiar la imagen no la vuelve
   * a subir: eso solo lo hace `needsUpdate`.
   */
  textura.onUpdate = () => {
    textura.image = { width, height };
    imagen.close();
  };
  textura.addEventListener("dispose", () => imagen.close());
  return { textura, datos: revelada.color };
}

/**
 * **El camino de siempre**: un `<img>`, que Chrome decodifica en el hilo
 * principal al leerlo, y la copia del color en un lienzo.
 */
async function porElHiloPrincipal(url: string, nombre: string): Promise<FotoCargada | undefined> {
  const textura = await conPlazo(
    new TextureLoader().loadAsync(url),
    PLAZO_DE_IMAGEN,
    `la ortofoto de ${nombre}`,
  );
  if (!textura) return undefined;
  /*
   * **Y una copia pequeña en un lienzo, para poder mirarla desde el código.**
   *
   * La textura vive en la tarjeta gráfica y desde JavaScript no se lee. Para
   * saber de qué color es el suelo en un punto hace falta una copia en un
   * lienzo, y no hace falta que sea grande: se usa para teñir casas, no para
   * pintar el mundo. A doscientos cincuenta y seis de lado son dos décimas
   * de mega y basta y sobra — el color medio de una manzana no cambia porque
   * se mire con más detalle.
   */
  const LADO = LADO_DEL_COLOR;
  let datos: Uint8ClampedArray | null = null;
  try {
    const lienzo = document.createElement("canvas");
    lienzo.width = LADO;
    lienzo.height = LADO;
    const g = lienzo.getContext("2d", { willReadFrequently: true });
    if (g && textura.image) {
      g.drawImage(textura.image as CanvasImageSource, 0, 0, LADO, LADO);
      datos = g.getImageData(0, 0, LADO, LADO).data;
    }
  } catch {
    // Sin lienzo se sigue: lo que se dibuja encima usa sus colores de siempre.
  }
  return { textura, datos };
}

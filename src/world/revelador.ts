/**
 * **Las fotos, reveladas fuera del hilo principal** (#198).
 *
 * ## Por qué
 *
 * Una foto de una pieza —`ortofoto.ts`— llegaba como un `<img>`, y Chrome no
 * decodifica un `<img>` hasta que alguien lee sus píxeles. Lo leían dos, y los
 * dos en el hilo principal: la copia pequeña del color (`drawImage` a 256 de
 * lado y `getImageData`), al llegar, y three al subirla a la tarjeta. La
 * subida, además, pide la foto sin la conversión de color del navegador, y eso
 * obliga a Chrome a decodificarla otra vez. Son JPEG de 2.304 a 3.584 de lado:
 * medido en El Hierro con la CPU ×4 y la Intel, de doscientos a trescientos
 * milisegundos por foto, cinco fotos al arrancar (la de lejos, la de cerca, el
 * horizonte y la de lejos de cada vecino). Ver la enmienda H275 del ADR 0028.
 *
 * Las teselas ya se decodificaban fuera, con `createImageBitmap` sobre el
 * `Blob`, pero su cadena de mipmaps —ocho reescalados por tesela— se hacía con
 * `createImageBitmap` sobre la imagen anterior, y eso Chrome lo hace en el hilo
 * principal: solo el `Blob` va a otro hilo.
 *
 * ## Cómo
 *
 * Un `Worker` que hace las dos cosas: la foto entera, decodificada y ya dada la
 * vuelta para la tarjeta, con su copia de 256 de lado; y la cadena de mipmaps
 * de cada tesela. Lo que vuelve son `ImageBitmap`, que se pasan de hilo sin
 * copiarlas, y la copia del color.
 *
 * El `Worker` sale de una función de este mismo fichero, escrita en una cadena
 * y servida como `Blob`: así no depende de cómo empaquete Vite un `Worker`
 * —en desarrollo lo sirve como módulo, y Firefox 98 no los conoce—, y las
 * pruebas pueden ejecutar esa misma función sin navegador. Por eso
 * `obreroDelRevelado` y `cadenaDeMipmaps` no pueden leer nada de fuera de su
 * cuerpo: se ejecutan en otro sitio.
 *
 * ## Y donde no se puede
 *
 * Se mira por lo que el navegador ofrece, no por su nombre: el `Worker`, y
 * dentro de él `createImageBitmap`, un `OffscreenCanvas` con contexto 2D y que
 * `imageOrientation: "flipY"` dé de verdad la vuelta a una imagen de prueba.
 * Si falta algo —Firefox 98 no tiene `OffscreenCanvas` fuera de una
 * preferencia—, todo va por el camino de siempre, en el hilo principal.
 *
 * ## Lo que no cambia
 *
 * Lo que se ve. La cadena de mipmaps de cada tesela es la misma función, con
 * las mismas llamadas, en el `Worker` y en el hilo principal. La foto se
 * decodifica sin conversión de color, que es lo que three le pedía a la
 * subida (`UNPACK_COLORSPACE_CONVERSION_WEBGL` a `NONE`, porque sRGB y el
 * espacio de trabajo comparten primarios), y dada la vuelta, que es lo que
 * hacía `flipY`, que con una `ImageBitmap` no se aplica. Medido con la Intel,
 * subiéndolas como las sube three: las cinco fotos de El Hierro y sus
 * vecinas, byte a byte iguales a las de antes, y los nueve niveles de una
 * tesela también. La copia del color no es idéntica —es otro reescalado—, y
 * se queda cerca: ver `foto`.
 *
 * Y la memoria: una `ImageBitmap` guarda la foto decodificada hasta que se
 * cierra. Quien la sube la cierra en cuanto three la ha subido, como ya se
 * hacía con las teselas; ver `ortofoto.ts`.
 */

/** Lo que el `Worker` necesita de su ámbito. En el navegador es `self`. */
export interface AmbitoDelObrero {
  onmessage: ((e: { data: PeticionAlObrero }) => void) | null;
  postMessage(mensaje: unknown, transferir?: Transferable[]): void;
  createImageBitmap?: (fuente: ImageBitmapSource, opciones?: ImageBitmapOptions) => Promise<ImageBitmap>;
  OffscreenCanvas?: new (ancho: number, alto: number) => OffscreenCanvas;
}

export type PeticionAlObrero =
  | { readonly id: number; readonly tipo: "puede" }
  | { readonly id: number; readonly tipo: "foto"; readonly blob: Blob; readonly lado: number }
  | { readonly id: number; readonly tipo: "tesela"; readonly blob: Blob; readonly lado: number };

/** El lado de la copia del color de una foto: ver `Ortofoto.color`. */
export const LADO_DEL_COLOR = 256;

/** Una foto revelada: la imagen para la tarjeta, ya dada la vuelta, y su copia pequeña. */
export interface FotoRevelada {
  readonly imagen: ImageBitmap;
  /** RGBA de `LADO_DEL_COLOR` de lado, con la fila cero al norte, como la de un lienzo. */
  readonly color: Uint8ClampedArray;
}

/**
 * **La cadena de mipmaps de una tesela**: la imagen decodificada y cada nivel a
 * la mitad del anterior, hasta un píxel.
 *
 * Es la que se hacía en `TeselasDeOrtofoto.bajar`, sin cambiar una coma, y
 * corre igual en el `Worker` que en el hilo principal: por eso no lee nada de
 * fuera. Decodificada sin conversión de color ni premultiplicar, como la sube
 * `subir`, y cada nivel con el reescalado del navegador a calidad media.
 */
export async function cadenaDeMipmaps(
  crear: (fuente: ImageBitmapSource, opciones?: ImageBitmapOptions) => Promise<ImageBitmap>,
  blob: Blob,
  lado: number,
): Promise<ImageBitmap[]> {
  const opciones = { colorSpaceConversion: "none", premultiplyAlpha: "none" } as const;
  const mips: ImageBitmap[] = [await crear(blob, opciones)];
  for (let l = lado / 2; l >= 1; l /= 2)
    mips.push(
      await crear(mips[mips.length - 1]!, {
        ...opciones,
        resizeWidth: l,
        resizeHeight: l,
        resizeQuality: "medium",
      }),
    );
  return mips;
}

/**
 * **El cuerpo del `Worker`.** Contesta a cada petición con su `id`: si puede,
 * una foto o una tesela. Lo que falla contesta `{ id, error }`, y quien
 * preguntó lo hace entonces por el camino de siempre.
 *
 * `cadena` es `cadenaDeMipmaps`, que se le pasa porque el `Worker` no puede
 * importar nada.
 */
export function obreroDelRevelado(ambito: AmbitoDelObrero, cadena: typeof cadenaDeMipmaps): void {
  const crear = (fuente: ImageBitmapSource, opciones?: ImageBitmapOptions) => ambito.createImageBitmap!(fuente, opciones);

  /*
   * **Que dé la vuelta de verdad.** Una foto se sube dada la vuelta —es lo que
   * hacía `flipY` con el `<img>`—, y a una `ImageBitmap` solo se le puede dar
   * al decodificarla. Si un navegador aceptase la opción sin hacerla, el
   * suelo saldría con el norte al sur: se prueba con un lienzo de dos
   * píxeles, rojo arriba y azul abajo.
   */
  async function puede(): Promise<boolean> {
    try {
      const Lienzo = ambito.OffscreenCanvas;
      if (typeof ambito.createImageBitmap !== "function" || typeof Lienzo !== "function") return false;
      const prueba = new Lienzo(1, 2);
      const g = prueba.getContext("2d");
      if (!g) return false;
      g.fillStyle = "#ff0000";
      g.fillRect(0, 0, 1, 1);
      g.fillStyle = "#0000ff";
      g.fillRect(0, 1, 1, 1);
      const volteada = await crear(prueba, { imageOrientation: "flipY" });
      const lectura = new Lienzo(1, 2);
      const l = lectura.getContext("2d", { willReadFrequently: true });
      if (!l) return false;
      l.drawImage(volteada, 0, 0);
      volteada.close();
      const arriba = l.getImageData(0, 0, 1, 1).data;
      return arriba[2]! > 200 && arriba[0]! < 50;
    } catch {
      return false;
    }
  }

  async function foto(blob: Blob, lado: number): Promise<FotoRevelada> {
    const sinConvertir = { colorSpaceConversion: "none", premultiplyAlpha: "none" } as const;
    const imagen = await crear(blob, { ...sinConvertir, imageOrientation: "flipY" });
    /*
     * **La copia del color, decodificada aparte y ya pequeña**, con la fila
     * cero al norte, como la del lienzo de siempre. Se probó a sacarla de la
     * foto entera con un lienzo: con la calidad de serie salía con picos de
     * más de cien sobre doscientos cincuenta y cinco, porque toma un píxel de
     * cada doce, y el `<img>` de antes se reducía filtrando. Pedida así al
     * decodificar, a calidad media, se queda de 2 a 11 de diferencia y de
     * 0,04 a 0,26 de media con la de antes (H275, en las cinco fotos de El
     * Hierro). Si el navegador no reduce al decodificar, la reduce el lienzo.
     */
    const pequena = await crear(blob, { ...sinConvertir, resizeWidth: lado, resizeHeight: lado, resizeQuality: "medium" });
    const lienzo = new (ambito.OffscreenCanvas!)(lado, lado);
    const g = lienzo.getContext("2d", { willReadFrequently: true })!;
    g.imageSmoothingQuality = "medium";
    g.drawImage(pequena, 0, 0, lado, lado);
    pequena.close();
    const color = g.getImageData(0, 0, lado, lado).data;
    /*
     * **Y la foto, pasada a un lienzo de su tamaño.** La `ImageBitmap` que sale
     * de un `Blob` vive en la memoria del proceso, y subirla son decenas de
     * megas copiados desde el hilo principal: de 17 a 51 ms a ×1 por foto. La
     * que sale de un lienzo acelerado ya está en la tarjeta, y la subida es
     * una copia de textura a textura. Se dibuja a su tamaño, sin escala ni
     * vuelta: píxel a píxel la misma. Si el lienzo no es acelerado, se sube
     * como la otra, que es lo que había.
     */
    try {
      const grande = new (ambito.OffscreenCanvas!)(imagen.width, imagen.height);
      const gg = grande.getContext("2d");
      if (gg) {
        gg.drawImage(imagen, 0, 0);
        const enLaTarjeta = grande.transferToImageBitmap();
        imagen.close();
        return { imagen: enLaTarjeta, color };
      }
    } catch {
      // Se sube la decodificada, como siempre.
    }
    return { imagen, color };
  }

  ambito.onmessage = (e) => {
    const p = e.data;
    const fallo = () => ambito.postMessage({ id: p.id, error: true });
    if (p.tipo === "puede") {
      void puede().then((si) => ambito.postMessage({ id: p.id, puede: si }));
    } else if (p.tipo === "foto") {
      foto(p.blob, p.lado).then(
        (r) => ambito.postMessage({ id: p.id, imagen: r.imagen, color: r.color }, [r.imagen, r.color.buffer]),
        fallo,
      );
    } else if (p.tipo === "tesela") {
      cadena(crear, p.blob, p.lado).then((mips) => ambito.postMessage({ id: p.id, mips }, mips), fallo);
    }
  };
}

/**
 * El guion del `Worker`: las dos funciones de arriba, tal como las deja el
 * empaquetador, y la llamada. Las pruebas ejecutan esta misma cadena.
 */
export function fuenteDelObrero(): string {
  return `(${obreroDelRevelado.toString()})(self, (${cadenaDeMipmaps.toString()}));`;
}

/** El `Worker` del revelado, o `null` si este navegador no sabe hacer uno. */
export function crearObreroDelRevelado(): Worker | null {
  if (typeof Worker !== "function" || typeof Blob !== "function" || typeof URL.createObjectURL !== "function")
    return null;
  return new Worker(URL.createObjectURL(new Blob([fuenteDelObrero()], { type: "text/javascript" })));
}

/**
 * Cuánto se espera a que el `Worker` diga si puede, ms. Contesta en unos
 * milisegundos; si no ha contestado en este rato, algo va mal y se sigue por el
 * camino de siempre. Que no haya una espera sin salida.
 */
const PLAZO_DE_PUEDE = 5000;

type Respuesta = {
  readonly id: number;
  readonly error?: true;
  readonly puede?: boolean;
  readonly imagen?: ImageBitmap;
  readonly color?: Uint8ClampedArray;
  readonly mips?: ImageBitmap[];
};

/**
 * Quien habla con el `Worker` desde el hilo principal. Lo arranca la primera
 * vez que hace falta, le pregunta si puede y, si no, lo apaga y contesta
 * `null` a todo, que es «hazlo como siempre».
 */
export class Revelador {
  private obrero: Worker | null = null;
  private listo: Promise<boolean> | null = null;
  private siguiente = 1;
  private readonly esperando = new Map<number, (r: Respuesta | null) => void>();

  constructor(private readonly crearObrero: () => Worker | null = crearObreroDelRevelado) {}

  /** Si las fotos se revelan fuera. La primera vez arranca el `Worker` y se lo pregunta. */
  puede(): Promise<boolean> {
    if (this.listo) return this.listo;
    let obrero: Worker | null = null;
    try {
      obrero = this.crearObrero();
    } catch {
      obrero = null;
    }
    if (!obrero) return (this.listo = Promise.resolve(false));
    this.obrero = obrero;
    obrero.onmessage = (e: MessageEvent<Respuesta>) => {
      const fin = this.esperando.get(e.data.id);
      if (!fin) return;
      this.esperando.delete(e.data.id);
      fin(e.data);
    };
    obrero.onerror = () => this.apagar();
    let reloj: ReturnType<typeof setTimeout> | undefined;
    const plazo = new Promise<null>((listo) => {
      reloj = setTimeout(() => listo(null), PLAZO_DE_PUEDE);
    });
    this.listo = Promise.race([this.pedir({ tipo: "puede" }), plazo]).then((r) => {
      clearTimeout(reloj);
      if (r?.puede === true) return true;
      this.apagar();
      return false;
    });
    return this.listo;
  }

  /** La foto entera revelada, o `null` para hacerlo como siempre. */
  async foto(blob: Blob): Promise<FotoRevelada | null> {
    if (!(await this.puede())) return null;
    const r = await this.pedir({ tipo: "foto", blob, lado: LADO_DEL_COLOR });
    return r?.imagen && r.color ? { imagen: r.imagen, color: r.color } : null;
  }

  /** La cadena de mipmaps de una tesela, o `null` para hacerlo como siempre. */
  async tesela(blob: Blob, lado: number): Promise<ImageBitmap[] | null> {
    if (!(await this.puede())) return null;
    const r = await this.pedir({ tipo: "tesela", blob, lado });
    return r?.mips ?? null;
  }

  private pedir(p: { tipo: "puede" } | { tipo: "foto" | "tesela"; blob: Blob; lado: number }): Promise<Respuesta | null> {
    const obrero = this.obrero;
    if (!obrero) return Promise.resolve(null);
    const id = this.siguiente++;
    return new Promise((fin) => {
      this.esperando.set(id, fin);
      try {
        obrero.postMessage({ ...p, id });
      } catch {
        this.esperando.delete(id);
        fin(null);
      }
    });
  }

  /** Se apaga y contesta `null` a lo que estuviera esperando: eso va por el camino de siempre. */
  private apagar(): void {
    this.obrero?.terminate();
    this.obrero = null;
    this.listo = Promise.resolve(false);
    const pendientes = [...this.esperando.values()];
    this.esperando.clear();
    for (const fin of pendientes) fin(null);
  }
}

let elRevelador: Revelador | null = null;

/** El revelador del juego: uno, y arrancado la primera vez que se le pide algo. */
export function revelador(): Revelador {
  return (elRevelador ??= new Revelador());
}

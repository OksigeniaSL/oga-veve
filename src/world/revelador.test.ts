/**
 * El revelado fuera del hilo principal (H275, #198): que el `Worker` hace lo
 * mismo que el hilo principal, y que donde no puede se va por el camino de
 * siempre. Sin navegador: el cuerpo del `Worker` se ejecuta aquí, en un ámbito
 * de mentira con un modelo de píxeles mínimo.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { Texture, TextureLoader } from "three";
import {
  cadenaDeMipmaps,
  fuenteDelObrero,
  LADO_DEL_COLOR,
  Revelador,
  type AmbitoDelObrero,
} from "./revelador";
import { cargarLaFoto } from "./ortofoto";

/** Una imagen de mentira: su tamaño, sus filas (de color) y de dónde sale. */
class Imagen {
  cerrada = false;
  constructor(
    readonly width: number,
    readonly height: number,
    readonly filas: string[],
    readonly de: string,
  ) {}
  close(): void {
    this.cerrada = true;
  }
}

/** Un lienzo de mentira: una columna de colores, uno por fila. */
class Lienzo {
  filas: string[];
  dibujado: { imagen: Imagen; args: number[]; transformada: number[] }[] = [];
  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.filas = Array.from({ length: height }, () => "#000000");
  }
  getContext() {
    const lienzo = this;
    let estilo = "#000000";
    const transformada: [number, number, number, number, number, number] = [1, 0, 0, 1, 0, 0];
    return {
      set fillStyle(c: string) {
        estilo = c;
      },
      fillRect(_x: number, y: number, _w: number, h: number) {
        for (let f = y; f < y + h; f++) lienzo.filas[f] = estilo;
      },
      translate(x: number, y: number) {
        transformada[4] += x;
        transformada[5] += y;
      },
      scale(x: number, y: number) {
        transformada[0] *= x;
        transformada[3] *= y;
      },
      drawImage(imagen: Imagen, ...args: number[]) {
        lienzo.dibujado.push({ imagen, args, transformada: [...transformada] });
        if (args.length === 2) lienzo.filas = [...imagen.filas];
      },
      getImageData(_x: number, _y: number, w: number, h: number) {
        const data = new Uint8ClampedArray(w * h * 4);
        const c = lienzo.filas[0] ?? "#000000";
        data[0] = parseInt(c.slice(1, 3), 16);
        data[1] = parseInt(c.slice(3, 5), 16);
        data[2] = parseInt(c.slice(5, 7), 16);
        data[3] = 255;
        return { data };
      },
    };
  }
}

type Llamada = { fuente: string; opciones: ImageBitmapOptions | undefined };

/**
 * `createImageBitmap` de mentira, que apunta cada llamada. `daLaVuelta` dice si
 * hace caso a `imageOrientation: "flipY"`; `reescala`, si a `resizeWidth`.
 */
function crearDeMentira(llamadas: Llamada[], { daLaVuelta = true, reescala = true } = {}) {
  let n = 0;
  return async (fuente: ImageBitmapSource, opciones?: ImageBitmapOptions): Promise<ImageBitmap> => {
    const f = fuente as unknown as { width?: number; height?: number; filas?: string[]; de?: string; size?: number };
    const de = fuente instanceof Blob ? "blob" : (f.de ?? "lienzo");
    llamadas.push({ fuente: de, opciones });
    const ancho = reescala && opciones?.resizeWidth ? opciones.resizeWidth : (f.width ?? 256);
    const alto = reescala && opciones?.resizeHeight ? opciones.resizeHeight : (f.height ?? 256);
    const filas = f.filas ?? [];
    const vuelta = daLaVuelta && opciones?.imageOrientation === "flipY";
    return new Imagen(ancho, alto, vuelta ? [...filas].reverse() : filas, `${de}>${n++}`) as unknown as ImageBitmap;
  };
}

/** Un ámbito de `Worker` de mentira, con lo que se le diga que tiene. */
function ambito(extras: Partial<AmbitoDelObrero>): AmbitoDelObrero & { enviado: unknown[]; transferido: unknown[][] } {
  const a = {
    onmessage: null,
    enviado: [] as unknown[],
    transferido: [] as unknown[][],
    postMessage(m: unknown, t?: Transferable[]) {
      a.enviado.push(m);
      a.transferido.push(t ?? []);
    },
    ...extras,
  };
  return a;
}

/** El `Worker` de verdad —la misma cadena que se sirve como `Blob`— ejecutado en ese ámbito. */
function arrancarEn(a: AmbitoDelObrero): void {
  new Function("self", fuenteDelObrero())(a);
}

/** Un `Worker` de mentira que lleva dentro el de verdad, para hablar con `Revelador`. */
class ObreroDeMentira {
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  terminado = false;
  readonly dentro: ReturnType<typeof ambito>;
  constructor(extras: Partial<AmbitoDelObrero>) {
    this.dentro = ambito(extras);
    this.dentro.postMessage = (m: unknown) => {
      queueMicrotask(() => this.onmessage?.({ data: m }));
    };
    arrancarEn(this.dentro);
  }
  postMessage(m: unknown): void {
    queueMicrotask(() => this.dentro.onmessage?.({ data: m as never }));
  }
  terminate(): void {
    this.terminado = true;
  }
}

const esperar = () => new Promise((listo) => setTimeout(listo, 0));

describe("la cadena de mipmaps de una tesela", () => {
  it("en el Worker hace exactamente las mismas llamadas que en el hilo principal", async () => {
    const enElHilo: Llamada[] = [];
    const blob = new Blob(["jpg"]);
    const aqui = await cadenaDeMipmaps(crearDeMentira(enElHilo), blob, 256);

    const enElObrero: Llamada[] = [];
    const a = ambito({ createImageBitmap: crearDeMentira(enElObrero), OffscreenCanvas: Lienzo as never });
    arrancarEn(a);
    a.onmessage!({ data: { id: 7, tipo: "tesela", blob, lado: 256 } });
    await esperar();

    // Las mismas llamadas a la misma primitiva del navegador, con las mismas opciones y sobre lo mismo: los mismos píxeles.
    expect(enElObrero).toEqual(enElHilo);
    expect(enElHilo).toHaveLength(9);
    expect(enElHilo[0]).toEqual({ fuente: "blob", opciones: { colorSpaceConversion: "none", premultiplyAlpha: "none" } });
    expect(enElHilo[1]!.opciones).toEqual({
      colorSpaceConversion: "none",
      premultiplyAlpha: "none",
      resizeWidth: 128,
      resizeHeight: 128,
      resizeQuality: "medium",
    });
    const respuesta = a.enviado[0] as { id: number; mips: Imagen[] };
    expect(respuesta.id).toBe(7);
    expect(respuesta.mips.map((m) => m.width)).toEqual(aqui.map((m) => m.width));
    expect(respuesta.mips.map((m) => m.width)).toEqual([256, 128, 64, 32, 16, 8, 4, 2, 1]);
    // Y se pasan de hilo sin copiarlas.
    expect(a.transferido[0]).toEqual(respuesta.mips);
  });
});

describe("la foto de una pieza en el Worker", () => {
  it("vuelve decodificada sin conversión de color y dada la vuelta, con la copia del color pedida pequeña al decodificar", async () => {
    const llamadas: Llamada[] = [];
    const a = ambito({ createImageBitmap: crearDeMentira(llamadas), OffscreenCanvas: Lienzo as never });
    arrancarEn(a);
    a.onmessage!({ data: { id: 3, tipo: "foto", blob: new Blob(["jpg"]), lado: LADO_DEL_COLOR } });
    await esperar();

    // Lo que three le pedía a la subida del `<img>`: sin conversión de color (NONE), sin premultiplicar y con flipY.
    expect(llamadas).toEqual([
      { fuente: "blob", opciones: { colorSpaceConversion: "none", premultiplyAlpha: "none", imageOrientation: "flipY" } },
      {
        fuente: "blob",
        opciones: {
          colorSpaceConversion: "none",
          premultiplyAlpha: "none",
          resizeWidth: 256,
          resizeHeight: 256,
          resizeQuality: "medium",
        },
      },
    ]);
    const r = a.enviado[0] as { id: number; imagen: Imagen; color: Uint8ClampedArray };
    expect(r.id).toBe(3);
    expect(r.color).toHaveLength(LADO_DEL_COLOR * LADO_DEL_COLOR * 4);
    expect(a.transferido[0]).toEqual([r.imagen, r.color.buffer]);
  });

  it("la copia del color se dibuja a 256 de lado, sin vuelta, y la pequeña se cierra", async () => {
    const lienzos: Lienzo[] = [];
    class Apuntado extends Lienzo {
      constructor(w: number, h: number) {
        super(w, h);
        lienzos.push(this);
      }
    }
    const a = ambito({ createImageBitmap: crearDeMentira([]), OffscreenCanvas: Apuntado as never });
    arrancarEn(a);
    a.onmessage!({ data: { id: 1, tipo: "foto", blob: new Blob(["jpg"]), lado: LADO_DEL_COLOR } });
    await esperar();
    const copia = lienzos.find((l) => l.width === 256)!;
    expect(copia.dibujado[0]!.transformada).toEqual([1, 0, 0, 1, 0, 0]);
    expect(copia.dibujado[0]!.args).toEqual([0, 0, 256, 256]);
    expect(copia.dibujado[0]!.imagen.width).toBe(256);
    expect(copia.dibujado[0]!.imagen.cerrada).toBe(true);
  });

  it("con un lienzo que se pasa a ImageBitmap, vuelve la del lienzo, dibujada a su tamaño, y la decodificada se cierra", async () => {
    const lienzos: Lienzo[] = [];
    class Transferible extends Lienzo {
      constructor(w: number, h: number) {
        super(w, h);
        lienzos.push(this);
      }
      transferToImageBitmap(): Imagen {
        return new Imagen(this.width, this.height, this.filas, "lienzo-grande");
      }
    }
    const crear = crearDeMentira([]);
    const a = ambito({
      createImageBitmap: async (f, o) => {
        // La foto de verdad es más grande que la tesela de mentira.
        const b = (await crear(f, o)) as unknown as Imagen;
        return (o?.resizeWidth ? b : new Imagen(3072, 2304, b.filas, b.de)) as unknown as ImageBitmap;
      },
      OffscreenCanvas: Transferible as never,
    });
    arrancarEn(a);
    a.onmessage!({ data: { id: 2, tipo: "foto", blob: new Blob(["jpg"]), lado: LADO_DEL_COLOR } });
    await esperar();
    const r = a.enviado[0] as { imagen: Imagen };
    expect(r.imagen.de).toBe("lienzo-grande");
    const grande = lienzos.find((l) => l.width === 3072)!;
    expect(grande.height).toBe(2304);
    // A su tamaño y sin transformar: píxel a píxel la misma.
    expect(grande.dibujado[0]!.args).toEqual([0, 0]);
    expect(grande.dibujado[0]!.transformada).toEqual([1, 0, 0, 1, 0, 0]);
    expect(grande.dibujado[0]!.imagen.cerrada).toBe(true);
  });

  it("si la foto no se puede decodificar, contesta con error y no se queda callado", async () => {
    const a = ambito({
      createImageBitmap: () => Promise.reject(new Error("no es un JPEG")),
      OffscreenCanvas: Lienzo as never,
    });
    arrancarEn(a);
    a.onmessage!({ data: { id: 9, tipo: "foto", blob: new Blob(["x"]), lado: 256 } });
    await esperar();
    expect(a.enviado).toEqual([{ id: 9, error: true }]);
  });
});

describe("dónde puede y dónde no", () => {
  it("con createImageBitmap, OffscreenCanvas 2D y la vuelta de verdad, puede", async () => {
    const r = new Revelador(
      () => new ObreroDeMentira({ createImageBitmap: crearDeMentira([]), OffscreenCanvas: Lienzo as never }) as never,
    );
    expect(await r.puede()).toBe(true);
    expect(await r.tesela(new Blob(["jpg"]), 256)).toHaveLength(9);
  });

  it("sin OffscreenCanvas —Firefox 98— no puede, apaga el Worker y todo va por el camino de siempre", async () => {
    let obrero: ObreroDeMentira | null = null;
    const r = new Revelador(() => (obrero = new ObreroDeMentira({ createImageBitmap: crearDeMentira([]) })) as never);
    expect(await r.puede()).toBe(false);
    expect(obrero!.terminado).toBe(true);
    expect(await r.tesela(new Blob(["jpg"]), 256)).toBeNull();
    expect(await r.foto(new Blob(["jpg"]))).toBeNull();
  });

  it("si el navegador acepta flipY sin dar la vuelta, no puede: el suelo saldría con el norte al sur", async () => {
    const r = new Revelador(
      () =>
        new ObreroDeMentira({
          createImageBitmap: crearDeMentira([], { daLaVuelta: false }),
          OffscreenCanvas: Lienzo as never,
        }) as never,
    );
    expect(await r.puede()).toBe(false);
  });

  it("sin Worker no puede, y no se rompe nada", async () => {
    const r = new Revelador(() => null);
    expect(await r.puede()).toBe(false);
    expect(await r.foto(new Blob(["jpg"]))).toBeNull();
  });

  it("si el Worker se cae a medias, lo que esperaba sale con null y va por el camino de siempre", async () => {
    let obrero: ObreroDeMentira | null = null;
    const r = new Revelador(
      () =>
        (obrero = new ObreroDeMentira({
          createImageBitmap: crearDeMentira([]),
          OffscreenCanvas: Lienzo as never,
        })) as never,
    );
    expect(await r.puede()).toBe(true);
    // Un Worker que ya no contesta.
    obrero!.postMessage = () => {};
    const pendiente = r.tesela(new Blob(["jpg"]), 256);
    await esperar();
    obrero!.onerror!();
    expect(await pendiente).toBeNull();
    expect(await r.puede()).toBe(false);
  });
});

describe("la foto de una pieza, en ortofoto.ts", () => {
  afterEach(() => vi.restoreAllMocks());

  it("sin Worker que pueda, se carga como siempre, con TextureLoader, y no se baja aparte", async () => {
    const porFetch = vi.spyOn(globalThis, "fetch");
    const textura = new Texture();
    const cargar = vi.spyOn(TextureLoader.prototype, "loadAsync").mockResolvedValue(textura);
    const r = await cargarLaFoto("/la-foto.jpg", "prueba", new Revelador(() => null));
    expect(cargar).toHaveBeenCalledWith("/la-foto.jpg");
    expect(porFetch).not.toHaveBeenCalled();
    expect(r?.textura).toBe(textura);
  });

  it("con Worker, la textura lleva la ImageBitmap sin flipY, y la suelta al subirla o al tirarla", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(new Blob(["jpg"])));
    const cargar = vi.spyOn(TextureLoader.prototype, "loadAsync");
    const r = new Revelador(
      () => new ObreroDeMentira({ createImageBitmap: crearDeMentira([]), OffscreenCanvas: Lienzo as never }) as never,
    );
    const foto = await cargarLaFoto("/la-foto.jpg", "prueba", r);
    expect(cargar).not.toHaveBeenCalled();
    const imagen = foto!.textura.image as unknown as Imagen;
    expect(imagen).toBeInstanceOf(Imagen);
    expect(foto!.textura.flipY).toBe(false);
    expect(foto!.textura.version).toBeGreaterThan(0);
    expect(foto!.datos).toHaveLength(LADO_DEL_COLOR * LADO_DEL_COLOR * 4);
    expect(imagen.cerrada).toBe(false);
    foto!.textura.onUpdate!(foto!.textura);
    expect(imagen.cerrada).toBe(true);
  });

  it("si el Worker no sabe con esa foto, esa va por el camino de siempre", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(new Blob(["jpg"])));
    const textura = new Texture();
    const cargar = vi.spyOn(TextureLoader.prototype, "loadAsync").mockResolvedValue(textura);
    const r = new Revelador(() => {
      const o = new ObreroDeMentira({ createImageBitmap: crearDeMentira([]), OffscreenCanvas: Lienzo as never });
      // Puede, pero esta foto no la sabe decodificar.
      o.dentro.createImageBitmap = (f, op) =>
        f instanceof Blob ? Promise.reject(new Error("no")) : crearDeMentira([])(f, op);
      return o as never;
    });
    const foto = await cargarLaFoto("/la-foto.jpg", "prueba", r);
    expect(cargar).toHaveBeenCalledOnce();
    expect(foto?.textura).toBe(textura);
  });
});

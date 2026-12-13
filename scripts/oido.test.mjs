/**
 * El oído de los bancos, fuera del navegador: con un contexto de audio de
 * mentira basta para ver si sabe de qué voz es lo que suena. Ver `oido.mjs`.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { oidoEnLaPagina } from "./oido.mjs";

const URL_DE_VOZ = "https://ejemplo.invalid/oga-veve/data/voces/instructor/vuelo.hola.ogg";

class Contexto {
  constructor() {
    this.currentTime = 2;
    this.state = "running";
  }
  decodeAudioData() {
    return Promise.resolve({ duration: 1.5 });
  }
}

class Fuente {
  constructor(context, buffer) {
    this.context = context;
    this.buffer = buffer;
  }
  start() {}
  stop() {}
}

/** Lo que trae la red, con su dirección, que `new Response` deja vacía. */
async function bajada() {
  const respuesta = new Response(new Uint8Array([1, 2, 3, 4]));
  Object.defineProperty(respuesta, "url", { value: URL_DE_VOZ });
  return respuesta.arrayBuffer();
}

describe("el oído de los bancos", () => {
  const antes = {};

  beforeEach(() => {
    antes.arrayBuffer = Response.prototype.arrayBuffer;
    antes.slice = ArrayBuffer.prototype.slice;
    antes.base = globalThis.BaseAudioContext;
    antes.fuente = globalThis.AudioBufferSourceNode;
    globalThis.BaseAudioContext = Contexto;
    globalThis.AudioBufferSourceNode = Fuente;
    oidoEnLaPagina();
  });

  afterEach(() => {
    Response.prototype.arrayBuffer = antes.arrayBuffer;
    ArrayBuffer.prototype.slice = antes.slice;
    globalThis.BaseAudioContext = antes.base;
    globalThis.AudioBufferSourceNode = antes.fuente;
    delete globalThis.__oido;
  });

  it("sabe de qué voz es la pieza que suena si se descodificaron los bytes de la red", async () => {
    const ctx = new Contexto();
    const buffer = await ctx.decodeAudioData(await bajada());
    new Fuente(ctx, buffer).start(0);
    expect(globalThis.__oido.sonidos).toEqual([
      expect.objectContaining({ voz: "instructor", pieza: "vuelo.hola", t0: 2, t1: 3.5 }),
    ]);
  });

  it("y también si se descodificó una copia, que es lo que hace el juego que guarda la pieza bajada (H251)", async () => {
    const ctx = new Contexto();
    const bytes = await bajada();
    const primera = await ctx.decodeAudioData(bytes.slice(0));
    const otraVez = await ctx.decodeAudioData(bytes.slice(0));
    new Fuente(ctx, primera).start(0);
    new Fuente(ctx, otraVez).start(4);
    expect(globalThis.__oido.sonidos.map((s) => [s.voz, s.pieza, s.t0])).toEqual([
      ["instructor", "vuelo.hola", 2],
      ["instructor", "vuelo.hola", 4],
    ]);
  });

  it("y no apunta lo que no es de voz, aunque se copie", async () => {
    const ctx = new Contexto();
    const buffer = await ctx.decodeAudioData(new Uint8Array([9, 9]).buffer.slice(0));
    new Fuente(ctx, buffer).start(0);
    expect(globalThis.__oido.sonidos).toEqual([]);
  });
});

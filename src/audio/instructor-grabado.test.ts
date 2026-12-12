/**
 * El instructor grabado, sin altavoz.
 *
 * Lo que se comprueba es **quién habla**: la persona grabada cuando la frase
 * está grabada, la voz del navegador cuando no, y nunca los dos a la vez. Eso
 * es todo lo que puede salir mal aquí, y no hace falta oír nada para verlo.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { Boca } from "./boca";

/**
 * Una boca por prueba, y no la del juego.
 *
 * Desde que lo grabado pide la palabra como todo el mundo —ver `decir`—, usar
 * la boca global aquí ataría unas pruebas a otras: una frase de mentira que no
 * llama a `listo` deja la boca ocupada para siempre y la prueba siguiente sale
 * muda sin que nadie sepa por qué.
 */
const bocaDePrueba = (): Boca =>
  new Boca({ ahora: () => Date.now(), cancelar: () => {} });
import {
  InstructorGrabado,
  TOPE_AL_DESCODIFICAR,
  TOPE_DESCODIFICADO,
  turnoDe,
  type Altavoz,
} from "./instructor-grabado";
import type { Instructor } from "./instructor";
import type { Manifiesto } from "./banco-de-voz";
import { suenaSinInstructora } from "../flight/sin-instructora";

const PACK: Manifiesto = {
  version: 1,
  voz: "instructor",
  idioma: "es-PY",
  piezas: {
    segui: { ms: 480 },
    "la-raya-verde": { ms: 620 },
    "la-calle": { ms: 400 },
  },
  recetas: {
    "vuelo.rodando": ["segui", "la-raya-verde"],
    "vuelo.coja": ["segui", "la-calle"],
  },
};

/** Un altavoz de mentira que apunta lo que le mandan tocar. */
class Grabadora implements Altavoz {
  tocadas: AudioBuffer[][] = [];
  /** Si cada frase salió por la vía de radio o por la de voz cercana. */
  porRadio: boolean[] = [];
  cortes = 0;
  /** Si `encadenarVoz` puede tocar. Falso es «el audio todavía duerme». */
  puede = true;
  private acabar: (() => void) | null = null;

  async decodificar(bytes: ArrayBuffer): Promise<AudioBuffer | null> {
    // Un «buffer» que solo tiene que ser distinto de los demás.
    return { duration: bytes.byteLength / 1000 } as AudioBuffer;
  }

  encadenarVoz(
    piezas: readonly AudioBuffer[],
    alAcabar: () => void,
    porRadio = false,
  ): (() => void) | null {
    if (!this.puede) return null;
    this.tocadas.push([...piezas]);
    this.porRadio.push(porRadio);
    this.acabar = alAcabar;
    return () => {
      this.cortes++;
      this.acabar?.();
      this.acabar = null;
    };
  }

  /** La frase se acaba sola, como cuando termina la última pieza. */
  terminar(): void {
    const a = this.acabar;
    this.acabar = null;
    a?.();
  }
}

/** Y un suplente que apunta lo que le toca decir. */
class Suplente implements Instructor {
  dichas: string[] = [];
  callado = 0;
  disponible = true;
  hablando = false;
  decir(texto: string): void {
    this.dichas.push(texto);
  }
  callar(): void {
    this.callado++;
  }
}

/** Monta un instructor con el pack ya cargado, sin pasar por la red. */
async function conPack(porRadio = false): Promise<{
  instructor: InstructorGrabado;
  altavoz: Grabadora;
  suplente: Suplente;
}> {
  const altavoz = new Grabadora();
  const suplente = new Suplente();
  const instructor = new InstructorGrabado(
    altavoz,
    suplente,
    bocaDePrueba(),
    undefined,
    porRadio,
  );
  const antes = globalThis.fetch;
  globalThis.fetch = vi.fn(async (ruta: unknown) => {
    const nombre = String(ruta);
    if (nombre.endsWith("manifiesto.json")) {
      return new Response(JSON.stringify(PACK));
    }
    return new Response(new ArrayBuffer(64));
  }) as typeof fetch;
  // Con sus piezas ya descodificadas: lo que se prueba aquí son los turnos.
  // Lo que baja sin descodificar se prueba al final, en su bloque.
  await instructor.cargar(["instructor"], "data/voces", () => "probably", true, new Set(["instructor"]));
  globalThis.fetch = antes;
  return { instructor, altavoz, suplente };
}

describe("el instructor grabado", () => {
  beforeEach(() => {
    // Sin Cache API en las pruebas: el camino sin caché tiene que funcionar
    // igual, que es el que se recorre la primera vez en un navegador de verdad.
    // @ts-expect-error se quita a propósito
    globalThis.caches = undefined;
  });

  it("sin pack no dice nada por su cuenta: habla el suplente", () => {
    const altavoz = new Grabadora();
    const suplente = new Suplente();
    const i = new InstructorGrabado(altavoz, suplente, bocaDePrueba());
    i.decir("Seguí la raya verde", "vuelo.rodando");
    expect(altavoz.tocadas).toHaveLength(0);
    expect(suplente.dichas).toEqual(["Seguí la raya verde"]);
  });

  it("y con pack, la frase grabada la dice la persona", async () => {
    const { instructor, altavoz, suplente } = await conPack();
    expect(instructor.cuantasPiezas).toBe(3);
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    expect(altavoz.tocadas).toHaveLength(1);
    expect(altavoz.tocadas[0]).toHaveLength(2);
    expect(suplente.dichas).toEqual([]);
  });

  /*
   * **El pack va a llegar por partes**, y eso es a propósito: se puede grabar
   * de diez en diez y oír el resultado el mismo día.
   */
  it("lo que no está grabado lo sigue diciendo el navegador", async () => {
    const { instructor, altavoz, suplente } = await conPack();
    instructor.decir("Arrancá el motor", "vuelo.estacionado");
    expect(altavoz.tocadas).toHaveLength(0);
    expect(suplente.dichas).toEqual(["Arrancá el motor"]);
  });

  it("y una frase sin clave también, que para eso es opcional", async () => {
    const { instructor, altavoz, suplente } = await conPack();
    instructor.decir("Algo compuesto en caliente");
    expect(altavoz.tocadas).toHaveLength(0);
    expect(suplente.dichas).toHaveLength(1);
  });

  /*
   * **Nunca los dos a la vez.** Dos voces hablando encima es ruido, y de las
   * dos la que se pierde es la que enseñaba.
   */
  it("al hablar la persona, el navegador se calla", async () => {
    const { instructor, suplente } = await conPack();
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    expect(suplente.callado).toBeGreaterThan(0);
  });

  it("y una frase sin grabar **no** corta a la que está sonando", async () => {
    /*
     * **Esta prueba afirmaba lo contrario, y afirmaba el fallo.**
     *
     * Decía «y al hablar el navegador, se corta lo grabado» y comprobaba que
     * hubiera un corte. Era exactamente lo que se oía jugando, tres veces:
     *
     * > «Bienvenidos a Lanzarote, esa tierra negra que ven… Charlie, bravo,
     * > zulú.» · «La voz inglesa corta la española, eso lo hace siempre.» ·
     * > «El que habla en inglés habla dos veces, es como si saliera inglés,
     * > español, inglés, con el charlie, papa, hotel interrumpiéndose.»
     *
     * La causa era que los dos caminos del suplente —sin receta y con una
     * pieza que falta— hablaban **sin pedir la palabra**, y al hacerlo
     * callaban lo que estuviera sonando. Ahora piden turno como cualquiera y
     * esperan, que es lo que hace una radio: habla uno cada vez.
     */
    const { instructor, altavoz } = await conPack();
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    instructor.decir("Arrancá el motor", "vuelo.estacionado");
    expect(altavoz.cortes).toBe(0);
  });

  /*
   * **Y la misma frase dos veces seguidas no suena dos veces.**
   *
   * Esto comprobaba lo contrario —que la segunda cortaba a la primera y sonaban
   * las dos— y era la conducta que se oía jugando: «cada vez que pulso P:
   * "Arrancá…", "Arrancá…", "Arrancá el motor"; lo mismo "Seguí la raya verde",
   * "seguí la raya verde", "seguí la raya verde"». Ahora la boca no la deja
   * repetirse antes de tiempo. Ver `NO_REPETIR` en `boca.ts`.
   */
  it("la misma frase no se repite seguida", async () => {
    const { instructor, altavoz } = await conPack();
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    expect(altavoz.tocadas).toHaveLength(1);
    expect(altavoz.cortes).toBe(0);
  });

  it("y otra distinta espera a que acabe la primera", async () => {
    const { instructor, altavoz } = await conPack();
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    instructor.decir("Seguí la calle", "vuelo.coja");
    // Todavía no: la primera está sonando.
    expect(altavoz.tocadas).toHaveLength(1);
    altavoz.terminar();
    expect(altavoz.tocadas).toHaveLength(2);
  });

  describe("está hablando", () => {
    it("mientras suena la cadena, y deja de estarlo al acabar", async () => {
      const { instructor, altavoz } = await conPack();
      expect(instructor.hablando).toBe(false);
      instructor.decir("Seguí la raya verde", "vuelo.rodando");
      expect(instructor.hablando).toBe(true);
      altavoz.terminar();
      expect(instructor.hablando).toBe(false);
    });

    it("y callar lo corta", async () => {
      const { instructor } = await conPack();
      instructor.decir("Seguí la raya verde", "vuelo.rodando");
      instructor.callar();
      expect(instructor.hablando).toBe(false);
    });
  });

  /*
   * Si el audio todavía duerme —nadie ha tocado la pantalla— no hay dónde
   * tocar. Callarse ahí sería perder la frase: la dice el navegador.
   */
  it("con el audio dormido, la frase la salva el navegador", async () => {
    const { instructor, altavoz, suplente } = await conPack();
    altavoz.puede = false;
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    expect(suplente.dichas).toEqual(["Seguí la raya verde"]);
    /*
     * **Y mientras el navegador habla, esta boca está hablando.**
     *
     * Aquí se afirmaba lo contrario, y era el fallo visto desde otro lado:
     * `hablando` es lo que consulta la radio antes de abrir la boca —«si
     * hablan a la vez, la voz que se pierde es la que enseñaba»— así que decir
     * que no hay nadie hablando es invitar a que le pisen. Las frases que caen
     * al navegador son las que no están grabadas, o sea las de inglés, y eso
     * es exactamente lo que se oía: «la voz inglesa corta la española, eso lo
     * hace siempre». Ver `decir` en `instructor-grabado.ts`.
     */
    expect(instructor.hablando).toBe(true);
    // Y al callarla, se calla de verdad: la plaza no se queda tomada.
    instructor.callar();
    expect(suplente.callado).toBeGreaterThan(0);
  });

  describe("bajar el pack", () => {
    it("un navegador que no puede con ningún formato no baja nada", async () => {
      const altavoz = new Grabadora();
      const i = new InstructorGrabado(altavoz, new Suplente(), bocaDePrueba());
      expect(await i.cargar(["instructor"], "data/voces", () => "")).toBe(0);
    });

    /*
     * Que no haya pack es el estado normal de este juego desde el primer día:
     * no puede ser un error, tiene que ser un cero.
     */
    it("y sin pack en el servidor tampoco, y sin romperse", async () => {
      const antes = globalThis.fetch;
      globalThis.fetch = vi.fn(async () =>
        Promise.resolve(new Response("no está", { status: 404 })),
      ) as typeof fetch;
      const i = new InstructorGrabado(
        new Grabadora(),
        new Suplente(),
        bocaDePrueba(),
      );
      await expect(
        i.cargar(["instructor"], "data/voces", () => "probably"),
      ).resolves.toBe(0);
      globalThis.fetch = antes;
    });

    it("y con un manifiesto que no es un manifiesto, tampoco", async () => {
      const antes = globalThis.fetch;
      globalThis.fetch = vi.fn(async () =>
        Promise.resolve(new Response("<!doctype html><title>404</title>")),
      ) as typeof fetch;
      const i = new InstructorGrabado(
        new Grabadora(),
        new Suplente(),
        bocaDePrueba(),
      );
      await expect(
        i.cargar(["instructor"], "data/voces", () => "probably"),
      ).resolves.toBe(0);
      globalThis.fetch = antes;
    });

    /*
     * **El manifiesto se pone al final, cuando ya hay piezas.** Puesto antes,
     * las primeras frases del vuelo se resolverían como grabadas con el pack a
     * medio bajar y se caerían una a una al suplente: el instructor cambiaría
     * de voz a mitad del rodaje.
     */
    it("y con las piezas caídas, sigue hablando el navegador", async () => {
      const antes = globalThis.fetch;
      globalThis.fetch = vi.fn(async (ruta: unknown) =>
        String(ruta).endsWith("manifiesto.json")
          ? new Response(JSON.stringify(PACK))
          : new Response("no está", { status: 404 }),
      ) as typeof fetch;
      const altavoz = new Grabadora();
      const suplente = new Suplente();
      const i = new InstructorGrabado(altavoz, suplente, bocaDePrueba());
      expect(
        await i.cargar(["instructor"], "data/voces", () => "probably"),
      ).toBe(0);
      i.decir("Seguí la raya verde", "vuelo.rodando");
      expect(altavoz.tocadas).toHaveLength(0);
      expect(suplente.dichas).toEqual(["Seguí la raya verde"]);
      globalThis.fetch = antes;
    });

    /*
     * **Lo de fondo, detrás del modelo del avión.** Con una conexión lenta, el
     * fondo se comía la red justo cuando bajaba el avión del primer vuelo.
     * Los manifiestos sí van ya: sin ellos no se sabe qué hay grabado.
     */
    it("y lo de fondo espera a lo que se le diga", async () => {
      const antes = globalThis.fetch;
      const pedidas: string[] = [];
      globalThis.fetch = vi.fn(async (ruta: unknown) => {
        pedidas.push(String(ruta));
        return String(ruta).endsWith("manifiesto.json")
          ? new Response(JSON.stringify(PACK))
          : new Response(new ArrayBuffer(64));
      }) as typeof fetch;
      const i = new InstructorGrabado(new Grabadora(), new Suplente(), bocaDePrueba());
      let soltar = (): void => {};
      i.fondoDespuesDe(new Promise<void>((listo) => (soltar = listo)));
      const carga = i.cargar(["instructor"], "data/voces", () => "probably");
      await new Promise((listo) => setTimeout(listo, 20));
      expect(pedidas).toEqual(["data/voces/instructor/manifiesto.json"]);
      soltar();
      expect(await carga).toBe(3);
      globalThis.fetch = antes;
    });
  });
});

/**
 * Todas las voces, no solo el instructor.
 *
 * Se bajaba una, y el juego tiene cuatro encargos: el instructor que le habla
 * al chico, los cantos de cabina en inglés aeronáutico, la torre y el otro
 * avión de la radio. De las ciento veintiuna frases que hay que grabar,
 * **treinta y tres no son del instructor**: se habrían grabado, horneado y
 * publicado para no sonar nunca. Y no avisa — cada frase que falta cae al
 * navegador una por una, así que parece que el sistema va lento.
 */
describe("todas las voces", () => {
  const packDe = (voz: string, clave: string, pieza: string) => ({
    version: 1,
    voz,
    idioma: "es-PY",
    piezas: { [pieza]: { ms: 600 } },
    recetas: { [clave]: [pieza] },
  });

  /** Sirve los manifiestos que se le digan y nada más. */
  const conRed = async (
    voces: readonly string[],
    packs: Record<string, unknown>,
  ) => {
    const instructor = new InstructorGrabado(
      new Grabadora(),
      new Suplente(),
      bocaDePrueba(),
    );
    const pedidas: string[] = [];
    const antes = globalThis.fetch;
    globalThis.fetch = vi.fn(async (ruta: unknown) => {
      const nombre = String(ruta);
      pedidas.push(nombre);
      const voz = nombre.split("/").at(-2) ?? "";
      if (nombre.endsWith("manifiesto.json")) {
        return packs[voz]
          ? new Response(JSON.stringify(packs[voz]))
          : new Response("", { status: 404 });
      }
      return new Response(new ArrayBuffer(64));
    }) as typeof fetch;
    const cuantas = await instructor.cargar(
      voces,
      "data/voces",
      () => "probably",
    );
    globalThis.fetch = antes;
    return { cuantas, pedidas };
  };

  it("se cargan todas, y cada frase la dice quien le toca", async () => {
    const { cuantas, pedidas } = await conRed(["instructor", "cabina"], {
      instructor: packDe("instructor", "vuelo.rodando", "raya"),
      cabina: packDe("cabina", "cabina.oneHundred", "cien"),
    });
    expect(cuantas).toBe(2);
    expect(pedidas.some((r) => r.includes("cabina/manifiesto.json"))).toBe(
      true,
    );
  });

  /*
   * Y **por omisión se bajan todas**. Es lo que de verdad se rompió
   * —nadie llamaba a `cargar` con una lista— así que si mañana alguien vuelve
   * a poner una sola voz por defecto, esto lo dice.
   */
  it("por omisión se piden todas", async () => {
    const instructor = new InstructorGrabado(
      new Grabadora(),
      new Suplente(),
      bocaDePrueba(),
    );
    const pedidas: string[] = [];
    const antes = globalThis.fetch;
    globalThis.fetch = vi.fn(async (ruta: unknown) => {
      pedidas.push(String(ruta));
      return new Response("", { status: 404 });
    }) as typeof fetch;
    await instructor.cargar(undefined, "data/voces", () => "probably");
    globalThis.fetch = antes;
    const voces = pedidas.map((r) => r.split("/").at(-2));
    expect(voces).toEqual([
      "instructor",
      "cabina",
      "torre",
      "torre-canarias",
      "otro",
      "comandante",
      // Y la tripulación de cabina, con el habla de cada sitio.
      "tripulacion",
      "tripulacion-canarias",
      // Y Ara, del modo inicio. Ver `flight/inicio.ts`.
      "ara",
      // Y la persona de tierra, por el interfono al salir empujado.
      "tierra",
      "tierra-canarias",
    ]);
  });

  it("y una voz que no está no se lleva por delante a las demás", async () => {
    const { cuantas } = await conRed(["torre", "instructor", "otro"], {
      instructor: packDe("instructor", "vuelo.rodando", "raya"),
    });
    expect(cuantas).toBe(1);
  });

  /*
   * Y las piezas llevan la voz delante, que es lo que impide que la pieza
   * «uno» de la torre y la del instructor se pisen. Cuatro packs distintos
   * pueden traer piezas con el mismo nombre y no son la misma.
   */
  it("dos voces con una pieza del mismo nombre no se pisan", async () => {
    const { cuantas } = await conRed(["instructor", "torre"], {
      instructor: packDe("instructor", "vuelo.uno", "uno"),
      torre: packDe("torre", "torre.uno", "uno"),
    });
    expect(cuantas).toBe(2);
  });
});

describe("y quien habla por radio suena a radio", () => {
  /*
   * Contado jugando: «las voces de radio deben sonar más a radio y no tan
   * altas; las de la instructora y la comandante ya se escuchan bien».
   *
   * La diferencia no es de volumen a secas: la torre y el otro avión están al
   * otro lado de un VHF y la instructora está sentada al lado. Aquí solo se
   * comprueba que la grabación se va por la vía que lleva los filtros; cómo
   * suena esa vía es cosa de `audio.ts`.
   */
  it("la instructora va por la vía de siempre", async () => {
    const { instructor, altavoz } = await conPack();
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    expect(altavoz.porRadio).toEqual([false]);
  });

  it("y la torre por la de radio", async () => {
    const { instructor, altavoz } = await conPack(true);
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    expect(altavoz.porRadio).toEqual([true]);
  });
});

describe("los turnos de la torre", () => {
  it("la misma orden a dos aviones son dos frases", () => {
    /*
     * La torre autoriza al otro avión y a los pocos segundos a vos, con la
     * misma clave: tu autorización se descartaba por «repetida».
     */
    const otro = turnoDe("torre.clearedTakeoff", { a: "echo", b: "charlie" });
    const yo = turnoDe("torre.clearedTakeoff", { a: "zulu", b: "papa" });
    expect(otro).not.toBe(yo);
  });

  it("y la misma orden al mismo avión, sí se repite", () => {
    const una = turnoDe("torre.clearedTakeoff", { a: "zulu", b: "papa" });
    const otra = turnoDe("torre.clearedTakeoff", { a: "zulu", b: "papa" });
    expect(una).toBe(otra);
  });

  it("y sin matrícula, la frase a secas, como siempre", () => {
    expect(turnoDe("vuelo.despacio")).toBe("vuelo.despacio");
    expect(turnoDe(undefined)).toBeUndefined();
  });
});

/*
 * **Sin instructora, la puerta está en la boca**: lo que no es seguridad no
 * llega ni a pedir turno, y lo que se pide con el dedo pasa siempre. Ver
 * `flight/sin-instructora.ts`.
 */
describe("sin instructora", () => {
  it("calla el consejo y deja pasar la seguridad", () => {
    const suplente = new Suplente();
    const i = new InstructorGrabado(new Grabadora(), suplente, bocaDePrueba());
    i.callaSalvo = suenaSinInstructora;
    i.decir("Un poquito menos de gas", "vuelo.consejo.menosGas");
    i.decir("Bajá el motor", "tutor.slow");
    expect(suplente.dichas).toEqual([]);
    expect(i.calladas).toEqual(["vuelo.consejo.menosGas", "tutor.slow"]);
    i.decir("El suelo está cerca: subí", "vuelo.terrenoSube", "urgente");
    expect(suplente.dichas).toEqual(["El suelo está cerca: subí"]);
  });

  it("y quien espera saber si sonó se entera de que se cayó, y por qué", () => {
    const i = new InstructorGrabado(new Grabadora(), new Suplente(), bocaDePrueba());
    i.callaSalvo = suenaSinInstructora;
    const oido: string[] = [];
    i.decir("Seguí la raya verde", "vuelo.rodando", "normal", undefined, (q, p) =>
      oido.push(`${q}:${p}`),
    );
    expect(oido).toEqual(["se-cae:sin-instructora"]);
  });

  it("lo que se pide con el dedo contesta igual", () => {
    const suplente = new Suplente();
    const i = new InstructorGrabado(new Grabadora(), suplente, bocaDePrueba());
    i.callaSalvo = suenaSinInstructora;
    i.decirLoPedido("Esta es la velocidad", "explica.velocidad.texto", "urgente");
    expect(suplente.dichas).toEqual(["Esta es la velocidad"]);
  });

  it("y sin la puerta puesta, todo pasa, como siempre", () => {
    const suplente = new Suplente();
    const i = new InstructorGrabado(new Grabadora(), suplente, bocaDePrueba());
    i.decir("Seguí la raya verde", "vuelo.rodando");
    expect(suplente.dichas).toEqual(["Seguí la raya verde"]);
  });
});

/*
 * **Lo que se nombra, solo si se ve, y señalado** (272, 273): la puerta está
 * en la boca, como la de sin instructora, para que ninguna frase que nombre el
 * rombo o el PAPI se cuele por un sitio que se olvidó de mirar. Ver
 * `flight/lo-que-se-nombra.ts`.
 */
describe("lo que se nombra", () => {
  /** Una puerta de mentira: `vuelo.coja` nombra algo que se ve si `seVe`. */
  const puerta = () => {
    const p = {
      seVe: true,
      senaladas: [] as (string | undefined)[],
      nombraLoQueNoSeVe: (clave: string | undefined) => clave === "vuelo.coja" && !p.seVe,
      senalar: (clave: string | undefined) => {
        p.senaladas.push(clave);
      },
    };
    return p;
  };

  it("lo que nombra algo que no se ve no suena, y se cae diciendo por qué", () => {
    const suplente = new Suplente();
    const i = new InstructorGrabado(new Grabadora(), suplente, bocaDePrueba());
    const p = puerta();
    p.seVe = false;
    i.loNombrado = p;
    const oido: string[] = [];
    i.decir("Seguí la calle", "vuelo.coja", "normal", undefined, (q, porque) =>
      oido.push(`${q}:${porque}`),
    );
    expect(suplente.dichas).toEqual([]);
    expect(oido).toEqual(["se-cae:no-se-ve"]);
    expect(i.noSeVeia).toEqual(["vuelo.coja"]);
    expect(p.senaladas).toEqual([]);
    // Y lo que no nombra nada pasa como siempre.
    i.decir("Seguí la raya verde", "vuelo.rodando");
    expect(suplente.dichas).toEqual(["Seguí la raya verde"]);
  });

  it("lo que suena se señala al empezar: grabado o por el navegador", async () => {
    const { instructor, altavoz } = await conPack();
    const p = puerta();
    instructor.loNombrado = p;
    instructor.decir("Seguí la calle", "vuelo.coja");
    expect(altavoz.tocadas).toHaveLength(1);
    expect(p.senaladas).toEqual(["vuelo.coja"]);

    const suplente = new Suplente();
    const i = new InstructorGrabado(new Grabadora(), suplente, bocaDePrueba());
    const q = puerta();
    i.loNombrado = q;
    i.decir("Seguí la calle", "vuelo.coja");
    expect(suplente.dichas).toEqual(["Seguí la calle"]);
    expect(q.senaladas).toEqual(["vuelo.coja"]);
  });

  it("y se mira cuando le toca, no al pedirla: si se fue de la vista en la cola, no suena", async () => {
    const { instructor, altavoz } = await conPack();
    const p = puerta();
    instructor.loNombrado = p;
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    instructor.decir("Seguí la calle", "vuelo.coja");
    // Esperando turno, lo que nombra deja de verse.
    p.seVe = false;
    altavoz.terminar();
    expect(altavoz.tocadas).toHaveLength(1);
    expect(instructor.noSeVeia).toEqual(["vuelo.coja"]);
  });

  /*
   * **Y si tiene gemela que no lo nombra, se dice la gemela** (H29l): en la
   * final de Los Rodeos con el JAZ 20, el consejo de bajar la nariz hasta ver
   * el PAPI se pidió con el PAPI a la vista, la puerta lo paró al tocarle, y
   * el consejo se quedó en la tarjeta sin voz. La acción sigue siendo verdad.
   */
  it("y si se fue de la vista en la cola y tiene gemela sin nombrarlo, suena la gemela", async () => {
    const { instructor, altavoz } = await conPack();
    const p = {
      ...puerta(),
      enSuLugar: (clave: string | undefined) =>
        clave === "vuelo.coja" ? { texto: "Seguí la raya verde", clave: "vuelo.rodando" } : null,
    };
    p.nombraLoQueNoSeVe = (clave) => clave === "vuelo.coja" && !p.seVe;
    p.senalar = (clave) => {
      p.senaladas.push(clave);
    };
    instructor.loNombrado = p;
    const oido: string[] = [];
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    instructor.decir("Seguí la calle", "vuelo.coja", "normal", undefined, (q) => oido.push(q));
    p.seVe = false;
    altavoz.terminar();
    // Sonaron las dos: la de delante y, en lugar de la que nombraba la calle, su gemela.
    expect(altavoz.tocadas).toHaveLength(2);
    expect(altavoz.tocadas[1]).toHaveLength(2);
    expect(instructor.noSeVeia).toEqual([]);
    expect(instructor.dichasEnSuLugar).toEqual(["vuelo.coja → vuelo.rodando"]);
    expect(oido).toEqual(["empieza"]);
    // Y se señala lo que nombra la que suena, no la que no se ve.
    expect(p.senaladas).toEqual(["vuelo.rodando", "vuelo.rodando"]);
  });

  it("y la gemela que también nombra lo que no se ve no se dice: se cae", async () => {
    const { instructor, altavoz } = await conPack();
    const p = puerta();
    instructor.loNombrado = {
      ...p,
      // Esperando turno deja de verse todo, también lo que nombra la gemela.
      nombraLoQueNoSeVe: () => !p.seVe,
      enSuLugar: () => ({ texto: "Seguí la raya verde", clave: "vuelo.rodando" }),
      porQueNoSeVe: () => "tapado",
    };
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    instructor.decir("Seguí la calle", "vuelo.coja");
    p.seVe = false;
    altavoz.terminar();
    expect(altavoz.tocadas).toHaveLength(1);
    expect(instructor.noSeVeia).toEqual(["vuelo.coja (tapado)"]);
    expect(instructor.dichasEnSuLugar).toEqual([]);
  });

  it("y al revés: lo que aparece con el mismo suceso que la pide, suena", async () => {
    const { instructor, altavoz } = await conPack();
    const p = puerta();
    p.seVe = false;
    instructor.loNombrado = p;
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    instructor.decir("Seguí la calle", "vuelo.coja");
    // La raya de la altura se pinta cuando la torre la da: ya está al tocarle.
    p.seVe = true;
    altavoz.terminar();
    expect(altavoz.tocadas).toHaveLength(2);
    expect(p.senaladas).toEqual(["vuelo.rodando", "vuelo.coja"]);
  });
});

/*
 * **Lo que baja de fondo se guarda sin descodificar** (H251). El pack
 * descodificado entero eran 2,1 GB de la página; un vuelo dice una parte
 * pequeña. Cada pieza se descodifica cuando una frase la pide, salvo la voz de
 * la máquina, que suena sin esperar a nadie.
 */
describe("el pack bajado y sin descodificar", () => {
  beforeEach(() => {
    // @ts-expect-error se quita a propósito, como arriba
    globalThis.caches = undefined;
  });

  const CABINA: Manifiesto = {
    version: 1,
    voz: "cabina",
    idioma: "en",
    piezas: { "cabina.fifty": { ms: 400 }, "cabina.forty": { ms: 400 } },
    recetas: { "cabina.fifty": ["cabina.fifty"], "cabina.forty": ["cabina.forty"] },
  };

  /** Un altavoz que cuenta lo que descodifica. */
  class Contadora extends Grabadora {
    descodificadas = 0;
    override async decodificar(bytes: ArrayBuffer): Promise<AudioBuffer | null> {
      this.descodificadas++;
      return super.decodificar(bytes);
    }
  }

  async function conLasDos(
    altavoz = new Contadora(),
    pack: Manifiesto = PACK,
  ): Promise<{ instructor: InstructorGrabado; altavoz: Contadora }> {
    const instructor = new InstructorGrabado(altavoz, new Suplente(), bocaDePrueba());
    const antes = globalThis.fetch;
    globalThis.fetch = vi.fn(async (ruta: unknown) => {
      const nombre = String(ruta);
      if (nombre.endsWith("instructor/manifiesto.json")) return new Response(JSON.stringify(pack));
      if (nombre.endsWith("cabina/manifiesto.json")) return new Response(JSON.stringify(CABINA));
      return new Response(new ArrayBuffer(64));
    }) as typeof fetch;
    await instructor.cargar(["instructor", "cabina"], "data/voces", () => "probably");
    globalThis.fetch = antes;
    return { instructor, altavoz };
  }

  it("baja todo, pero solo descodifica la voz de la máquina", async () => {
    const { instructor, altavoz } = await conLasDos();
    expect(instructor.cuantasPiezas).toBe(5);
    expect(instructor.piezasPorVoz).toEqual({ instructor: 3, cabina: 2 });
    expect(altavoz.descodificadas).toBe(2);
    // Y la máquina la tiene ya, sin esperar.
    expect(instructor.piezasDe("cabina.fifty")).toHaveLength(1);
  });

  it("y la frase que se pide descodifica sus piezas, sin volver a la red, y suena", async () => {
    const { instructor, altavoz } = await conLasDos();
    const red = vi.fn(async () => new Response(new ArrayBuffer(64)));
    const antes = globalThis.fetch;
    globalThis.fetch = red as typeof fetch;
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    await new Promise((r) => setTimeout(r, 0));
    globalThis.fetch = antes;
    expect(red).not.toHaveBeenCalled();
    expect(altavoz.descodificadas).toBe(4);
    expect(altavoz.tocadas).toHaveLength(1);
    expect(altavoz.tocadas[0]).toHaveLength(2);
  });

  it("y lo descodificado tiene tope: suelta lo que hace más que no suena y lo vuelve a descodificar de lo bajado, sin red", async () => {
    // Cada pieza, un poco más de un tercio del tope: caben dos y la tercera hace soltar la más vieja.
    const muestras = Math.ceil(TOPE_DESCODIFICADO / 4 / 2.6);
    class Gorda extends Contadora {
      override async decodificar(bytes: ArrayBuffer): Promise<AudioBuffer | null> {
        this.descodificadas++;
        return { duration: bytes.byteLength / 1000, length: muestras, numberOfChannels: 1 } as AudioBuffer;
      }
    }
    // Una frase más, que solo dice «la raya verde».
    const conLaRaya: Manifiesto = { ...PACK, recetas: { ...PACK.recetas, "vuelo.laRaya": ["la-raya-verde"] } };
    const { instructor, altavoz } = await conLasDos(new Gorda(), conLaRaya);
    const red = vi.fn(async () => new Response(new ArrayBuffer(64)));
    const antes = globalThis.fetch;
    globalThis.fetch = red as typeof fetch;
    // Descodificar va en varias vueltas: hasta que se cumpla, o un segundo.
    const hasta = async (cumple: () => boolean) => {
      for (let i = 0; i < 200 && !cumple(); i++) await new Promise((r) => setTimeout(r, 5));
    };
    // «Seguí la raya verde»: «seguí» y «la raya verde», dos piezas.
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    await hasta(() => altavoz.tocadas.length === 1);
    expect(altavoz.descodificadas).toBe(4);
    // Mientras suena, «Seguí la calle»: «seguí» otra vez y «la calle», la tercera, que hace soltar la que
    // hace más que no suena, «la raya verde». Como en el juego, la siguiente se pide antes de que acabe la de delante.
    instructor.decir("Seguí la calle", "vuelo.coja");
    await hasta(() => altavoz.descodificadas === 5);
    altavoz.terminar();
    expect(altavoz.tocadas).toHaveLength(2);
    expect(altavoz.tocadas[1]).toHaveLength(2);
    // Y al volver a pedirla, se descodifica otra vez de lo bajado, sin red, y suena.
    instructor.decir("La raya verde", "vuelo.laRaya");
    await hasta(() => altavoz.descodificadas === 6);
    altavoz.terminar();
    globalThis.fetch = antes;
    expect(red).not.toHaveBeenCalled();
    expect(altavoz.descodificadas).toBe(6);
    expect(altavoz.tocadas).toHaveLength(3);
    expect(altavoz.tocadas[2]).toHaveLength(1);
  });

  it("y lo que espera a su voz sin bajar avisa una vez por pieza, por muchas veces que se pregunte", async () => {
    // Una red con trabajo: lo que se pide se queda a medias hasta soltarlo.
    const conLaPista: Manifiesto = {
      ...PACK,
      piezas: { ...PACK.piezas, "la-pista": { ms: 500 } },
      recetas: { ...PACK.recetas, "vuelo.pista": ["segui", "la-pista"] },
    };
    const altavoz = new Contadora();
    const boca = bocaDePrueba();
    const instructor = new InstructorGrabado(altavoz, new Suplente(), boca);
    let retener = false;
    const pendientes: (() => void)[] = [];
    const antes = globalThis.fetch;
    globalThis.fetch = vi.fn(async (ruta: unknown) => {
      const nombre = String(ruta);
      if (nombre.endsWith("instructor/manifiesto.json")) return new Response(JSON.stringify(conLaPista));
      if (nombre.endsWith("cabina/manifiesto.json")) return new Response(JSON.stringify(CABINA));
      if (!retener) return new Response(new ArrayBuffer(64));
      return new Promise<Response>((r) => pendientes.push(() => r(new Response(new ArrayBuffer(64)))));
    }) as typeof fetch;
    // Sin el fondo: nada bajado todavía, como al empezar.
    await instructor.cargar(["instructor", "cabina"], "data/voces", () => "probably", false);
    const vueltas = () => new Promise((r) => setTimeout(r, 5));
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    for (let i = 0; i < 200 && altavoz.tocadas.length < 1; i++) await vueltas();
    expect(altavoz.tocadas).toHaveLength(1);
    retener = true;
    instructor.decir("Seguí la calle", "vuelo.coja");
    instructor.decir("Seguí la pista", "vuelo.pista");
    for (let i = 0; i < 5; i++) await vueltas();
    expect(pendientes).toHaveLength(2);
    // Y se pregunta muchas veces, que es lo que hace la boca en cada vuelta mientras esperan.
    for (let i = 0; i < 20; i++) {
      expect(instructor.estaLista("vuelo.coja")).toBe(false);
      expect(instructor.estaLista("vuelo.pista")).toBe(false);
    }
    expect(pendientes).toHaveLength(2);
    const avisos = vi.spyOn(boca, "mirarYa");
    pendientes.shift()!();
    for (let i = 0; i < 5; i++) await vueltas();
    expect(avisos).toHaveBeenCalledTimes(1);
    pendientes.shift()!();
    for (let i = 0; i < 5; i++) await vueltas();
    expect(avisos).toHaveBeenCalledTimes(2);
    globalThis.fetch = antes;
    // Y las dos suenan, cada una en su turno.
    altavoz.terminar();
    for (let i = 0; i < 5; i++) await vueltas();
    altavoz.terminar();
    for (let i = 0; i < 5; i++) await vueltas();
    expect(altavoz.tocadas).toHaveLength(3);
  });

  it("y la gemela que suena en lugar de lo que se fue de la vista se descodifica en su turno, y suena con ella", async () => {
    // «Despacio», la gemela de «seguí la calle», con una pieza que no lleva la frase pedida.
    const conGemela: Manifiesto = {
      ...PACK,
      piezas: { ...PACK.piezas, despacio: { ms: 450 } },
      recetas: { ...PACK.recetas, "vuelo.despacio": ["despacio"] },
    };
    const altavoz = new Contadora();
    // Sin voz del navegador, como en Brave para Linux; y con reloj, que mira solo lo que espera.
    const suplente = new Suplente();
    suplente.disponible = false;
    const boca = new Boca({
      ahora: () => Date.now(),
      cancelar: () => {},
      esperar: (ms, hacer) => void setTimeout(hacer, ms),
    });
    const instructor = new InstructorGrabado(altavoz, suplente, boca);
    const antes = globalThis.fetch;
    globalThis.fetch = vi.fn(async (ruta: unknown) => {
      const nombre = String(ruta);
      if (nombre.endsWith("instructor/manifiesto.json")) return new Response(JSON.stringify(conGemela));
      if (nombre.endsWith("cabina/manifiesto.json")) return new Response(JSON.stringify(CABINA));
      return new Response(new ArrayBuffer(64));
    }) as typeof fetch;
    await instructor.cargar(["instructor", "cabina"], "data/voces", () => "probably");
    globalThis.fetch = antes;
    let seVe = true;
    instructor.loNombrado = {
      nombraLoQueNoSeVe: (clave) => clave === "vuelo.coja" && !seVe,
      enSuLugar: (clave) => (clave === "vuelo.coja" ? { texto: "Despacio", clave: "vuelo.despacio" } : null),
      senalar: () => {},
    };
    const hasta = async (cumple: () => boolean) => {
      for (let i = 0; i < 600 && !cumple(); i++) await new Promise((r) => setTimeout(r, 5));
    };
    const oido: string[] = [];
    instructor.decir("Seguí la raya verde", "vuelo.rodando");
    await hasta(() => altavoz.tocadas.length === 1);
    instructor.decir("Seguí la calle", "vuelo.coja", "normal", undefined, (q) => oido.push(q));
    // La pedida tiene ya su voz: la cabina, «seguí», «la raya verde» y «la calle».
    await hasta(() => altavoz.descodificadas === 5);
    expect(altavoz.descodificadas).toBe(5);
    // Y cuando le toca, lo que nombra ya no se ve: suena su gemela, que todavía no está descodificada.
    seVe = false;
    altavoz.terminar();
    await hasta(() => altavoz.tocadas.length === 2);
    expect(oido).toEqual(["empieza"]);
    expect(altavoz.tocadas[1]).toHaveLength(1);
    expect(instructor.dichasEnSuLugar).toEqual(["vuelo.coja → vuelo.despacio"]);
  });

  /** Lo que descodifica se queda a medias hasta soltarlo, como en un navegador con trabajo. */
  class Paciente extends Contadora {
    retener = false;
    pendientes: (() => void)[] = [];
    override decodificar(bytes: ArrayBuffer): Promise<AudioBuffer | null> {
      if (!this.retener) return super.decodificar(bytes);
      return new Promise((r) => this.pendientes.push(() => void super.decodificar(bytes).then(r)));
    }
    soltar(): void {
      for (const p of this.pendientes.splice(0)) p();
    }
  }

  /** El pack bajado entero, sin descodificar, con una boca con reloj como la del juego. */
  async function conReloj(suplente = new Suplente()) {
    const altavoz = new Paciente();
    const boca = new Boca({
      ahora: () => Date.now(),
      cancelar: () => {},
      esperar: (ms, hacer) => void setTimeout(hacer, ms),
    });
    const instructor = new InstructorGrabado(altavoz, suplente, boca);
    const antes = globalThis.fetch;
    globalThis.fetch = vi.fn(async (ruta: unknown) => {
      const nombre = String(ruta);
      if (nombre.endsWith("instructor/manifiesto.json")) return new Response(JSON.stringify(PACK));
      if (nombre.endsWith("cabina/manifiesto.json")) return new Response(JSON.stringify(CABINA));
      return new Response(new ArrayBuffer(64));
    }) as typeof fetch;
    await instructor.cargar(["instructor", "cabina"], "data/voces", () => "probably");
    globalThis.fetch = antes;
    altavoz.retener = true;
    return { instructor, altavoz, boca, suplente };
  }

  const vueltas = async (n = 5) => {
    for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 5));
  };

  it("y lo bajado no espera en la cola: le toca en su sitio, guarda el turno mientras se descodifica y suena", async () => {
    const { instructor, altavoz, boca } = await conReloj();
    const oido: string[] = [];
    instructor.decir("Seguí la raya verde", "vuelo.rodando", "normal", undefined, (q) => oido.push(`rodando ${q}`));
    // Le tocó en el acto: la boca la tiene por hablando y nada suena todavía.
    expect(boca.ocupada).toBe(true);
    expect(altavoz.tocadas).toHaveLength(0);
    instructor.decir("Seguí la calle", "vuelo.coja", "normal", undefined, (q) => oido.push(`coja ${q}`));
    // La segunda espera turno detrás, no a su voz.
    expect(boca.cuantasEsperan).toBe(1);
    altavoz.soltar();
    await vueltas();
    expect(altavoz.tocadas).toHaveLength(1);
    expect(altavoz.tocadas[0]).toHaveLength(2);
    expect(oido).toEqual(["rodando empieza"]);
    altavoz.soltar();
    altavoz.terminar();
    // Y la segunda, tras el silencio entre frases, con lo suyo ya descodificado.
    for (let i = 0; i < 200 && altavoz.tocadas.length < 2; i++) await vueltas(1);
    expect(altavoz.tocadas).toHaveLength(2);
    expect(oido).toEqual(["rodando empieza", "rodando acaba", "coja empieza"]);
  });

  it("y callada mientras se descodifica, no suena: se corta, y la boca queda libre", async () => {
    const { instructor, altavoz, boca } = await conReloj();
    const oido: string[] = [];
    instructor.decir("Seguí la raya verde", "vuelo.rodando", "normal", undefined, (q) => oido.push(q));
    expect(boca.ocupada).toBe(true);
    instructor.callar();
    expect(oido).toEqual(["cortada"]);
    expect(boca.ocupada).toBe(false);
    altavoz.soltar();
    await vueltas();
    expect(altavoz.tocadas).toHaveLength(0);
    expect(oido).toEqual(["cortada"]);
  });

  it("y si descodificar no acaba, la espera tiene salida: sigue con lo que haya", async () => {
    const { instructor, altavoz, suplente } = await conReloj();
    vi.useFakeTimers();
    try {
      instructor.decir("Seguí la raya verde", "vuelo.rodando");
      await vi.advanceTimersByTimeAsync(TOPE_AL_DESCODIFICAR - 100);
      expect(suplente.dichas).toEqual([]);
      await vi.advanceTimersByTimeAsync(200);
      // Sin sus piezas, la voz del navegador, como cuando no hay grabación.
      expect(suplente.dichas).toEqual(["Seguí la raya verde"]);
      expect(altavoz.tocadas).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });
});

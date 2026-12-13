/**
 * Quién tiene la palabra, probado sin navegador.
 *
 * `Boca` no sabe hablar: recibe una función que habla y un `listo` que hay que
 * llamar al terminar. Así que aquí se habla con cadenas y se termina a mano,
 * que es exactamente lo que hace falta para probar una política de turnos.
 */

import { beforeEach, describe, expect, it } from "vitest";
import {
  anunciaElPuntoDeDescenso,
  anunciaLaFase,
  Boca,
  BOCA,
  CADUCA,
  CADUCA_LA_ORDEN,
  colacionaA,
  cuantoAguanta,
  esUnaColacion,
  esLaCharla,
  mandaSobreLaCharla,
  esLaCotaDeLaPista,
  esLaTarjetaDelTractor,
  esUnPasoDeLaCadena,
  yaNoVaLaTarjetaDelTractor,
  valeHastaElPasoSiguiente,
  valeMientrasSeaVerdad,
  yaNoEsVerdad,
  type LoQuePasa,
  cuentaElPirep,
  cuentaPorDondeSeSale,
  explicaLaOtraPunta,
  MEGAFONIA,
  NO_REPETIR,
  RIÑEN,
  SILENCIO,
} from "./boca";
import { CADUCA_LA_MEGAFONIA, caducaAlApagar, cierraElVuelo, cuentaLaSena } from "./turnos";
import { esDeAntesDeRodar, esLaInformacionDeTrafico } from "./torre";
import { turnoDe } from "./instructor-grabado";
import { seLePasoElMomento } from "./megafonia";
import { comoSeDiceElRelevo } from "../flight/relevo-de-frecuencia";
import type { Dependencia } from "../flight/dependencia";

let reloj = 0;
let cortes = 0;
const boca = () => {
  reloj = 0;
  cortes = 0;
  return new Boca({ ahora: () => reloj, cancelar: () => void cortes++ });
};

/** Lo que se va diciendo, y cómo terminar cada frase. */
function coro() {
  const dicho: string[] = [];
  const acabar: Record<string, () => void> = {};
  const frase = (texto: string) => (listo: () => void) => {
    dicho.push(texto);
    acabar[texto] = listo;
  };
  return { dicho, acabar, frase };
}

beforeEach(() => {
  reloj = 0;
  cortes = 0;
});

describe("la boca", () => {
  it("con nadie hablando, se habla", () => {
    const b = boca();
    const { dicho, frase } = coro();
    b.pedir("normal", frase("uno"));
    expect(dicho).toEqual(["uno"]);
    expect(b.ocupada).toBe(true);
  });

  /*
   * **Éste es el fallo que se vino a arreglar.**
   *
   * «En V1 te avisa con una exclamación y enseguida dice lo siguiente, y el
   * audio se medio corta para dar paso al otro.» V1 y rotar son dos cantos
   * separados por un segundo: el segundo no puede llevarse por delante al
   * primero, tiene que esperar a que acabe.
   */
  it("lo que no es más urgente espera su turno, no corta", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("V one"));
    b.pedir("normal", frase("rotate"));
    expect(dicho).toEqual(["V one"]);
    expect(cortes).toBe(0);
    acabar["V one"]!();
    expect(dicho).toEqual(["V one", "rotate"]);
  });

  it("y lo más urgente sí corta", () => {
    const b = boca();
    const { dicho, frase } = coro();
    b.pedir("normal", frase("vas bajo para la pista"));
    b.pedir("urgente", frase("¡Subí!"));
    expect(dicho).toEqual(["vas bajo para la pista", "¡Subí!"]);
    expect(cortes).toBe(1);
  });

  it("pero un elogio no corta nada", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("vas bajo"));
    b.pedir("baja", frase("¡bien!"));
    expect(dicho).toEqual(["vas bajo"]);
    acabar["vas bajo"]!();
    expect(dicho).toEqual(["vas bajo", "¡bien!"]);
  });

  /*
   * La cuenta de la toma ya no pasa por aquí: es de una caja del avión y no
   * pide turno. Cómo se pisa un número con el siguiente, y cómo no pisa a un
   * aviso, está en `maquina.test.ts`.
   */

  /*
   * **Pero dos sucesos distintos esperan los dos.**
   *
   * V1 y Vr son los dos momentos del despegue —«ya no puedo parar» y «ahora
   * toca tirar»— y van a un segundo el uno del otro. Con una sola plaza de
   * espera, Vr le quitaba el sitio a V1 y salía una de las dos sin que se
   * supiera cuál: medido en el banco, el detector dispara las dos y de la boca
   * no salía ninguna. Se oyó jugando: «al despegar no me avisa del V1 ni VR ni
   * nada».
   */
  it("y dos sucesos distintos se dicen los dos, en orden", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("alineando"), "vuelo.alineando");
    b.pedir("normal", frase("V one"), "cabina.v1");
    b.pedir("normal", frase("rotate"), "cabina.vr");
    acabar["alineando"]!();
    expect(dicho).toEqual(["alineando", "V one"]);
    acabar["V one"]!();
    expect(dicho).toEqual(["alineando", "V one", "rotate"]);
  });

  /*
   * **Y lo que espera demasiado no se dice.**
   *
   * Un aviso de vuelo habla del avión de ahora. «Vas bajo para la pista»
   * dicho cuatro segundos después, cuando ya has corregido, no llega tarde:
   * llega mintiendo.
   */
  it("lo que caduca no se dice", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("larga"));
    b.pedir("normal", frase("vas bajo"));
    reloj += CADUCA + 1;
    acabar["larga"]!();
    expect(dicho).toEqual(["larga"]);
    expect(b.ocupada).toBe(false);
  });

  it("y justo antes de caducar sí se dice", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("larga"));
    b.pedir("normal", frase("vas bajo"));
    reloj += CADUCA - 1;
    acabar["larga"]!();
    expect(dicho).toEqual(["larga", "vas bajo"]);
  });

  it("callar corta y olvida lo que esperaba", () => {
    const b = boca();
    const { dicho, frase } = coro();
    b.pedir("normal", frase("uno"));
    b.pedir("normal", frase("dos"));
    b.callar();
    expect(cortes).toBe(1);
    expect(b.ocupada).toBe(false);
    expect(dicho).toEqual(["uno"]);
  });

  /*
   * **Y un `listo` que llega tarde no arranca nada.**
   *
   * `speechSynthesis` avisa del final de frases que ya se cortaron, y a veces
   * con retraso. Atender ese aviso pondría a hablar a la siguiente **encima**
   * de la que está sonando, que es el fallo que se vino a arreglar, otra vez y
   * por la puerta de atrás.
   */
  it("el final de una frase ya cortada no cuenta", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("la cortada"));
    b.pedir("urgente", frase("¡Subí!"));
    b.pedir("normal", frase("la que espera"));
    // Llega, tarde, el final de la que se cortó.
    acabar["la cortada"]!();
    expect(dicho).toEqual(["la cortada", "¡Subí!"]);
    // Y cuando acaba la que de verdad estaba sonando, entonces sí.
    acabar["¡Subí!"]!();
    expect(dicho).toEqual(["la cortada", "¡Subí!", "la que espera"]);
  });
});

/**
 * La cadencia: ni repetirse, ni atropellarse, ni contradecirse.
 *
 * Las tres salen de jugar, y las tres se oían a la vez en el mismo vuelo:
 *
 * > «Cada vez que pulso P para cambiar de modelo: "Arrancá…", "Arrancá…",
 * > "Arrancá el motor"… Lo mismo "Seguí la raya verde", "seguí la raya verde",
 * > "seguí la raya verde". Lo mismo al aterrizar: "Salí de la pista, viene
 * > otro", "Más despacio", "Salí de la pista, viene otro"… O salgo de la pista
 * > o me doy prisa para salir.»
 */
describe("la cadencia", () => {
  /** Una boca con reloj y temporizador de mentira, para no esperar de verdad. */
  function conReloj() {
    let ahora = 0;
    const pendientes: { cuando: number; hacer: () => void }[] = [];
    const boca = new Boca({
      ahora: () => ahora,
      cancelar: () => {},
      esperar: (ms, hacer) =>
        void pendientes.push({ cuando: ahora + ms, hacer }),
    });
    const correr = (ms: number) => {
      ahora += ms;
      for (const p of [...pendientes]) {
        if (p.cuando <= ahora) {
          pendientes.splice(pendientes.indexOf(p), 1);
          p.hacer();
        }
      }
    };
    return { boca, correr };
  }

  it("y lo que esperaba turno no se lo quita quien llega en el hueco", () => {
    // Aterrizando en Los Rodeos: «frená» esperaba detrás de «quitá el gas»;
    // el temporizador que la suelta llegó tarde y, en el hueco, «salí por la
    // siguiente» se coló. «Frená» caducó esperando.
    let ahora = 0;
    const boca = new Boca({
      ahora: () => ahora,
      cancelar: () => {},
      // Un temporizador que no llega nunca: el peor caso del de verdad.
      esperar: () => {},
    });
    const dichas: string[] = [];
    let acabar = () => {};
    const decir = (clave: string) =>
      boca.pedir(
        "normal",
        (listo) => {
          dichas.push(clave);
          acabar = listo;
        },
        clave,
      );
    decir("vuelo.quitaElGas");
    ahora = 600;
    decir("vuelo.aterrizado");
    ahora = 1600;
    acabar();
    ahora = 1600 + SILENCIO + 200;
    decir("vuelo.salidaSiguiente");
    expect(dichas).toEqual(["vuelo.quitaElGas", "vuelo.aterrizado"]);
    // Y la que llegó en el hueco espera su turno, no se pierde.
    ahora += 1500;
    acabar();
    ahora += SILENCIO + 1;
    decir("vuelo.otroDeRelleno");
    expect(dichas).toEqual([
      "vuelo.quitaElGas",
      "vuelo.aterrizado",
      "vuelo.salidaSiguiente",
    ]);
  });

  it("la misma frase no se repite antes de tiempo", () => {
    const { boca, correr } = conReloj();
    const dichas: string[] = [];
    const decir = (clave: string) =>
      boca.pedir(
        "normal",
        (listo) => {
          dichas.push(clave);
          listo();
        },
        clave,
      );

    decir("vuelo.estacionado");
    correr(1000);
    decir("vuelo.estacionado");
    correr(1000);
    decir("vuelo.estacionado");
    expect(dichas).toEqual(["vuelo.estacionado"]);
  });

  it("y sí cuando ya ha pasado", () => {
    const { boca, correr } = conReloj();
    const dichas: string[] = [];
    const decir = () =>
      boca.pedir(
        "normal",
        (listo) => {
          dichas.push("rodando");
          listo();
        },
        "vuelo.rodando",
      );
    decir();
    correr(NO_REPETIR + 1);
    decir();
    expect(dichas).toHaveLength(2);
  });

  it("lo urgente se repite todas las veces que haga falta", () => {
    const { boca, correr } = conReloj();
    let veces = 0;
    const avisar = () =>
      boca.pedir(
        "urgente",
        (listo) => {
          veces++;
          listo();
        },
        "vuelo.terrenoSube",
      );
    avisar();
    correr(500);
    avisar();
    expect(veces).toBe(2);
  });

  it("entre una frase y la siguiente hay un silencio", () => {
    const { boca, correr } = conReloj();
    const dichas: string[] = [];
    boca.pedir(
      "normal",
      (listo) => {
        dichas.push("primera");
        listo();
      },
      "vuelo.rotar",
    );
    boca.pedir(
      "normal",
      (listo) => {
        dichas.push("segunda");
        listo();
      },
      "vuelo.enVuelo",
    );
    // La segunda no suena pegada a la primera.
    expect(dichas).toEqual(["primera"]);
    correr(SILENCIO);
    expect(dichas).toEqual(["primera", "segunda"]);
  });

  it("y dos órdenes que se contradicen no van seguidas", () => {
    const { boca, correr } = conReloj();
    const dichas: string[] = [];
    const decir = (clave: string) =>
      boca.pedir(
        "normal",
        (listo) => {
          dichas.push(clave);
          listo();
        },
        clave,
      );

    decir("vuelo.abandonando");
    correr(SILENCIO + 100);
    decir("vuelo.despacio");
    expect(dichas).toEqual(["vuelo.abandonando"]);
  });

  it("pero pasado el rato ya no riñen", () => {
    const { boca, correr } = conReloj();
    const dichas: string[] = [];
    const decir = (clave: string) =>
      boca.pedir(
        "normal",
        (listo) => {
          dichas.push(clave);
          listo();
        },
        clave,
      );
    decir("vuelo.abandonando");
    correr(RIÑEN + 1);
    decir("vuelo.despacio");
    expect(dichas).toEqual(["vuelo.abandonando", "vuelo.despacio"]);
  });

  it("cambiar de avión no borra lo que se acaba de decir", () => {
    const { boca, correr } = conReloj();
    const dichas: string[] = [];
    const decir = () =>
      boca.pedir(
        "normal",
        (listo) => {
          dichas.push("arrancá");
          listo();
        },
        "vuelo.estacionado",
      );
    decir();
    // Cambiar de aeronave llama a `callar`, y eso callaba y olvidaba.
    boca.callar();
    correr(500);
    decir();
    expect(dichas).toHaveLength(1);
    // Un vuelo nuevo sí empieza de cero.
    boca.empezarDeCero();
    decir();
    expect(dichas).toHaveLength(2);
  });
});

describe("y calla a quien tenía la palabra", () => {
  /*
   * El fallo del camarote. En este juego hay cuatro bocas —la instructora, la
   * torre, el otro avión y la comandante— y **cada una solo se callaba a sí
   * misma** antes de empezar. Cuando la torre cortaba a la comandante, la
   * torre se callaba a sí misma (que no estaba diciendo nada) y la comandante
   * seguía sonando. Al despegar coinciden las cuatro.
   */
  it("al cortar, se le dice al anterior que se calle", () => {
    const b = boca();
    let callada = false;
    b.pedir("normal", () => () => {
      callada = true;
    });
    expect(callada).toBe(false);
    b.pedir("urgente", () => undefined);
    expect(callada).toBe(true);
  });

  it("y no se le calla dos veces, ni al que ya terminó", () => {
    const b = boca();
    let veces = 0;
    let acabar = () => {};
    b.pedir("normal", (listo) => {
      acabar = listo;
      return () => {
        veces += 1;
      };
    });
    acabar();
    b.pedir("urgente", () => undefined);
    expect(veces).toBe(0);
  });

  it("y quien no sabe callarse tampoco rompe nada", () => {
    // Una boca puede no tener con qué cortarse —la voz del navegador cuando
    // el audio todavía duerme—, y eso no puede tirar a la que llega.
    const b = boca();
    b.pedir("normal", () => undefined);
    expect(() => b.pedir("urgente", () => undefined)).not.toThrow();
  });
});

describe("un suceso, una sola voz", () => {
  /*
   * «Eso no pega ni con pegamento»: la de terreno diciendo «subí» agobiada y,
   * un segundo después, el aro diciendo «venís un poco bajo, subí suave» tan
   * tranquilo. No sobra una frase: sobra **decir lo mismo dos veces con
   * registros opuestos**.
   */
  it("después del aviso de terreno, la senda se calla", () => {
    for (const otra of ["vuelo.aroBajo", "vuelo.papiBajo", "vuelo.enVuelo"]) {
      const { dicho, acabar, frase } = coro();
      const b = boca();
      b.pedir("urgente", frase("terreno"), "vuelo.terrenoSube");
      acabar["terreno"]!();
      b.pedir("normal", frase(otra), otra);
      expect(dicho, otra).toEqual(["terreno"]);
    }
  });

  it("y en una frustrada tampoco se comenta la senda", () => {
    const { dicho, acabar, frase } = coro();
    const b = boca();
    b.pedir("urgente", frase("frustrada"), "vuelo.mandanFrustrar");
    acabar["frustrada"]!();
    b.pedir("normal", frase("papi"), "vuelo.papiBajo");
    expect(dicho).toEqual(["frustrada"]);
  });

  /*
   * Al revés no riñen: la orden llega porque la situación cambió, y un
   * «estás en final» o un «venís bajo» de hace unos segundos no la hace
   * mentira. En Gando, la torre mandó al aire seis segundos después del
   * «final» de la instructora, y el porqué —«Pista ocupada. Subí y volvé por
   * el circuito»— se calló por reñir con él.
   */
  it("pero la orden de irse no la calla lo que se dijo antes", () => {
    for (const antes of ["vuelo.final", "vuelo.papiBajo", "vuelo.aroBajo"]) {
      const { dicho, acabar, frase } = coro();
      const b = boca();
      b.pedir("normal", frase(antes), antes);
      acabar[antes]!();
      reloj += SILENCIO + 1;
      b.pedir("mando", frase("frustrada"), "vuelo.mandanFrustrar");
      expect(dicho, antes).toEqual([antes, "frustrada"]);
    }
  });

  it("pero pasado el rato vuelve a poder decirse", () => {
    // Callarse para siempre sería el otro extremo: la situación pasa.
    const { dicho, acabar, frase } = coro();
    const b = boca();
    b.pedir("urgente", frase("terreno"), "vuelo.terrenoSube");
    acabar["terreno"]!();
    reloj += RIÑEN + 1;
    b.pedir("normal", frase("papi"), "vuelo.papiBajo");
    expect(dicho).toEqual(["terreno", "papi"]);
  });
});

describe("y una frase no se corta por la mitad", () => {
  /*
   * Esto cortaba en cuanto llegaba algo «más urgente», con tres pesos. Y la
   * comandante habla en baja —es megafonía, no tiene prisa— mientras la
   * instructora y la torre hablan en normal: por diseño, cualquiera la cortaba
   * a media frase.
   *
   *     Comandante: «Bienvenidos a La Gomera, aquí la gent…»
   *     Voz inglesa: «eco charlie, charlie…»
   *
   * «No, eso no puede ser… la española ni tiempo, se le interrumpe. Y la
   * instructora es la que más interrumpe.»
   */
  const montar = () => {
    const cortados: string[] = [];
    const vivos = new Map<string, () => void>();
    const b = boca();
    const decir = (clave: string, urgencia: "baja" | "normal" | "urgente") =>
      b.pedir(
        urgencia,
        (listo) => {
          vivos.set(clave, listo);
          // Lo que devuelve una frase es cómo callarla. Si alguien la llama,
          // es que la han cortado. Ver `Hablar` en `boca.ts`.
          return () => cortados.push(clave);
        },
        clave,
      );
    return { b, decir, cortados, acabar: (c: string) => vivos.get(c)?.() };
  };

  it("la instructora no corta a la comandante", () => {
    const { decir, cortados } = montar();
    decir("comandante.llegada.la-gomera", "baja");
    decir("vuelo.rapido", "normal");
    expect(cortados).toEqual([]);
  });

  it("ni la torre, ni el otro avión", () => {
    const { decir, cortados } = montar();
    decir("comandante.llegada.la-gomera", "baja");
    decir("torre.canario.clearedLand", "normal");
    decir("otro.final", "normal");
    expect(cortados).toEqual([]);
  });

  it("pero el aviso de terreno sí, que para eso es urgente", () => {
    const { decir, cortados } = montar();
    decir("comandante.llegada.la-gomera", "baja");
    decir("vuelo.terrenoSube", "urgente");
    expect(cortados).toEqual(["comandante.llegada.la-gomera"]);
  });

  it("y un urgente no corta a otro urgente", () => {
    // Dos cosas graves en el mismo segundo: la primera merece acabarse.
    const { decir, cortados } = montar();
    decir("vuelo.terrenoSube", "urgente");
    decir("vuelo.mandanFrustrar", "urgente");
    expect(cortados).toEqual([]);
  });
});

describe("y la megafonía va por el mismo turno", () => {
  /*
   * **Lo pidió quien juega, sabiendo lo de las dos vías.**
   *
   * Fue otra boca con este argumento: en un avión la megafonía y los
   * auriculares van por dos vías y se solapan. Y se oía así: «todo el vuelo en
   * silencio y cuando hablan lo hacen todos juntos». Su regla: «en el juego,
   * para lo poco que hablan, que la megafonía no la pise nadie». Ver
   * `MEGAFONIA` en `boca.ts` y `audio/turnos.ts`.
   */
  it("es la misma boca", () => {
    expect(MEGAFONIA).toBe(BOCA);
  });

  it("y mientras habla la megafonía, la radio espera", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("baja", frase("comandante.servicio"), "tripulacion.servicio");
    b.pedir("baja", frase("charlie alfa, en final"), "otro.final@c-a");
    expect(dicho).toEqual(["comandante.servicio"]);
    expect(cortes).toBe(0);
    acabar["comandante.servicio"]!();
    expect(dicho).toEqual(["comandante.servicio", "charlie alfa, en final"]);
  });

  it("y tampoco la pisa la instructora: espera a que acabe", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("baja", frase("descenso"), "comandante.descenso");
    b.pedir("normal", frase("oídos"), "vuelo.aire.oidos");
    expect(dicho).toEqual(["descenso"]);
    acabar["descenso"]!();
    expect(dicho).toEqual(["descenso", "oídos"]);
  });

  it("y lo que es para ti pasa delante de lo que espera, sin cortar", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("hablando"), "vuelo.rodando");
    b.pedir("baja", frase("bienvenida"), "comandante.bienvenida");
    b.pedir("baja", frase("otro"), "otro.enCola@x");
    b.pedir("mando", frase("permiso"), "torre.verde@z-p");
    expect(cortes).toBe(0);
    acabar["hablando"]!();
    expect(dicho).toEqual(["hablando", "permiso"]);
    acabar["permiso"]!();
    // Y la megafonía, por delante de la frecuencia de los demás.
    expect(dicho).toEqual(["hablando", "permiso", "bienvenida"]);
  });

  it("y lo urgente sí corta la megafonía, pero no barre sus anuncios", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("baja", frase("llegada"), "comandante.llegada");
    b.pedir("baja", frase("cinturones"), "tripulacion.cinturones");
    b.pedir("urgente", frase("¡Subí!"), "vuelo.terrenoSube");
    expect(cortes).toBe(1);
    expect(dicho).toEqual(["llegada", "¡Subí!"]);
    acabar["¡Subí!"]!();
    expect(dicho).toEqual(["llegada", "¡Subí!", "cinturones"]);
  });

  it("un anuncio aguanta más en la cola que un aviso", () => {
    expect(cuantoAguanta("comandante.turbulencia")).toBe(CADUCA_LA_MEGAFONIA);
    expect(cuantoAguanta("tripulacion.canario.servicio@mani")).toBe(CADUCA_LA_MEGAFONIA);
    expect(cuantoAguanta("ventanilla@saludo-teide")).toBe(CADUCA_LA_MEGAFONIA);
    // La de la instructora en avioneta es suya, no de la megafonía.
    expect(cuantoAguanta("ventanilla.vos@teide")).toBe(CADUCA);
  });

  /*
   * La oferta de la intersección se pedía con la autorización de despegar y
   * caducaba detrás de ella, dieciocho segundos de boca: en Los Rodeos con el
   * JAZ 90, «torre.canario.ofreceInterseccion: caducó esperando» en las tres
   * tiradas de H29d. Ahora espera sin reloj, y la retira el juego al empezar
   * la carrera. Ver `contarPorDondeSeSale` en `game.ts`.
   */
  it("por dónde se sale espera su turno sin reloj, y solo lo tuyo", () => {
    const oferta =
      "torre.canario.ofreceInterseccion@fonetico.zulu-fonetico.papa-cifra.1-cifra.2-fonetico.echo cifra.2";
    expect(cuantoAguanta(oferta, "mando")).toBe(Infinity);
    expect(cuantoAguanta("torre.tora.L@fonetico.zulu", "mando")).toBe(Infinity);
    expect(cuantoAguanta("vuelo.desdeLaInterseccion")).toBe(Infinity);
    expect(cuantoAguanta("vuelo.remontarUnTrecho.calor")).toBe(Infinity);
    // El «backtrack» a otro avión de la frecuencia es charla, y caduca como ella.
    expect(cuentaPorDondeSeSale("torre.backtrack@fonetico.echo", "baja")).toBe(false);
    expect(cuantoAguanta("torre.backtrack@fonetico.echo", "baja")).toBe(CADUCA_LA_ORDEN);
    // Y lo que se le parece y no es, no.
    expect(cuentaPorDondeSeSale("torre.toraDeOtro")).toBe(false);
    expect(cuentaPorDondeSeSale("vuelo.remontando")).toBe(false);
  });

  /*
   * **Un paso de un ejercicio de radio** espera lo que dure el paso: en el
   * banco del ILS, a reloj normal, «enElLocalizador» caducaba a los cuatro
   * segundos detrás de la torre (ADR 0030, H26k). Lo retira el ejercicio.
   */
  it("un paso que vale hasta el siguiente espera sin reloj: los de radio y la carga suelta; los otros ejercicios, no", () => {
    for (const c of [
      "ejercicio.ils.enElLocalizador",
      "ejercicio.ils.antes",
      "ejercicio.aguja.curva",
      "ejercicio.radial.centrada",
      "ejercicio.interceptar.aTope",
      "ejercicio.cruce.aqui",
      // La carga suelta (ADR 0033, H67): cómo se sigue y por qué no se movió, hasta el cierre.
      "ejercicio.carga.despacio",
      "ejercicio.carga.amarrada",
      // El tren de nariz (ADR 0014, H70): la presentación y sus tres pasos, hasta el siguiente o el cierre.
      "ejercicio.tren-de-morro.antes",
      "ejercicio.morro.noSale",
      "ejercicio.morro.emergencia",
      "ejercicio.morro.tampoco",
      // Y los de la H233: el «recycle», el corte y las palas.
      "ejercicio.morro.recycle",
      "ejercicio.morro.corta",
      "ejercicio.morro.palas",
      // El reventón (ADR 0014, H74): la presentación y sus pasos; la del golpe, no, que pide el pie en el instante.
      "ejercicio.reventon.antes",
      "ejercicio.reventon.tren",
      "ejercicio.reventon.sacalo",
      "ejercicio.reventon.toma",
      // Y el reventón al tomar (H84), por lo mismo.
      "ejercicio.reventon-al-tomar.antes",
      "ejercicio.rueda.freno",
      "ejercicio.rueda.para",
      "ejercicio.rueda.rodando",
      // Y el ave en el motor (H77), lo mismo: la del golpe, no.
      "ejercicio.ave.antes",
      "ejercicio.ave.petardeo",
      "ejercicio.ave.palanca",
      "ejercicio.ave.adelante",
      "ejercicio.ave.aguanta",
      "ejercicio.ave.noAguanta",
      // El fallo de radio donde la torre no tiene radar (H91), como el de siempre.
      "ejercicio.fallo-de-radio.antesSinRadar",
      "ejercicio.radio.calladaSinRadar",
    ]) {
      expect(valeHastaElPasoSiguiente(c), c).toBe(true);
      expect(cuantoAguanta(c, "normal"), c).toBe(Infinity);
    }
    expect(valeHastaElPasoSiguiente("ejercicio.velocidad")).toBe(false);
    expect(cuantoAguanta("ejercicio.velocidad", "mando")).toBe(CADUCA);
    expect(valeHastaElPasoSiguiente("ejercicio.ilsDeOtro")).toBe(false);
    expect(valeHastaElPasoSiguiente("ejercicio.altimetro.puesto")).toBe(false);
    expect(valeHastaElPasoSiguiente("ejercicio.cargaDeOtro")).toBe(false);
    expect(valeHastaElPasoSiguiente("ejercicio.reventon.izquierda")).toBe(false);
    expect(valeHastaElPasoSiguiente("ejercicio.reventon.derecha")).toBe(false);
    expect(valeHastaElPasoSiguiente("ejercicio.rueda.izquierda")).toBe(false);
    expect(valeHastaElPasoSiguiente("ejercicio.rueda.derecha")).toBe(false);
    expect(valeHastaElPasoSiguiente("ejercicio.ave.izquierdo")).toBe(false);
    expect(valeHastaElPasoSiguiente("ejercicio.ave.derecho")).toBe(false);
  });

  /*
   * **Y grabadas, esperan su turno detrás de lo que dice el vuelo al subir.**
   * En el banco de la carga suelta, con las cinco frases grabadas, «despacio»
   * y «amarrada» caducaban a los cuatro segundos detrás de recoger los flaps y
   * de «ya estamos volando» (ADR 0033, H67).
   */
  it("la carga suelta: «despacio» espera detrás de lo que suena, y un aviso de paso no", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("hablando"), "hablando");
    b.pedir("normal", frase("ejercicio.carga.despacio"), "ejercicio.carga.despacio");
    b.pedir("normal", frase("vuelo.rapido"), "vuelo.rapido");
    reloj = 15000;
    acabar["hablando"]!();
    expect(dicho).toEqual(["hablando", "ejercicio.carga.despacio"]);
    expect(b.descartadas.map(sinHora)).toEqual(["vuelo.rapido: caducó esperando"]);
  });
});

/*
 * ── Lo que espera a su voz ────────────────────────────────────────────────
 *
 * El crosscheck de Jazlyn no sonaba en casa de Enrique: se pedía en el puesto
 * antes de que su grabación hubiera bajado y se le pasaba a la voz del
 * navegador, muda en Brave para Linux. Ahora espera en la cola sin que le
 * toque, con tope. Ver `AlPedir.lista`.
 */
describe("lo que espera a su voz", () => {
  function conReloj() {
    let ahora = 0;
    const pendientes: { cuando: number; hacer: () => void }[] = [];
    const b = new Boca({
      ahora: () => ahora,
      cancelar: () => {},
      esperar: (ms, hacer) => void pendientes.push({ cuando: ahora + ms, hacer }),
    });
    const correr = (ms: number) => {
      const hasta = ahora + ms;
      for (;;) {
        pendientes.sort((p, q) => p.cuando - q.cuando);
        const p = pendientes[0];
        if (!p || p.cuando > hasta) break;
        pendientes.shift();
        ahora = Math.max(ahora, p.cuando);
        p.hacer();
      }
      ahora = hasta;
    };
    return { b, correr };
  }

  it("no le toca hasta que su voz está lista, y entonces suena", () => {
    const { b, correr } = conReloj();
    const { dicho, frase } = coro();
    let lista = false;
    b.pedir("baja", frase("crosscheck"), "comandante.crosscheck", {
      lista: () => lista,
      tope: 25000,
    });
    expect(dicho).toEqual([]);
    expect(b.espera("comandante.crosscheck")).toBe(true);
    correr(10000);
    expect(dicho).toEqual([]);
    lista = true;
    correr(500);
    expect(dicho).toEqual(["crosscheck"]);
  });

  it("y lo que tarda en estar lista no le cuenta para caducar", () => {
    const { b, correr } = conReloj();
    const { dicho, frase } = coro();
    let lista = false;
    // Un aviso de los de cuatro segundos, que espera doce a su grabación.
    b.pedir("normal", frase("arrancá"), "vuelo.arrancando", {
      lista: () => lista,
      tope: 25000,
    });
    correr(12000);
    lista = true;
    correr(300);
    expect(dicho).toEqual(["arrancá"]);
  });

  it("y con su tope cumplido le toca como esté: la espera tiene salida", () => {
    const { b, correr } = conReloj();
    const { dicho, frase } = coro();
    b.pedir("baja", frase("crosscheck"), "comandante.crosscheck", {
      lista: () => false,
      tope: 25000,
    });
    correr(24000);
    expect(dicho).toEqual([]);
    correr(1500);
    expect(dicho).toEqual(["crosscheck"]);
  });

  it("mientras espera a su voz, no ocupa la frecuencia", () => {
    const { b } = conReloj();
    const { dicho, frase } = coro();
    b.pedir("baja", frase("crosscheck"), "comandante.crosscheck", {
      lista: () => false,
      tope: 25000,
    });
    expect(b.libre).toBe(true);
    b.pedir("normal", frase("arrancá"), "vuelo.arrancando");
    expect(dicho).toEqual(["arrancá"]);
  });

  it("y se puede retirar mientras espera, y quien la pidió se entera", () => {
    const { b } = conReloj();
    const { frase } = coro();
    const caidas: string[] = [];
    b.pedir("mando", frase("permiso"), "torre.aterrizar@z-p", {
      lista: () => false,
      tope: 25000,
      alCaer: (porque) => caidas.push(porque),
    });
    b.retirar((c) => c === "torre.aterrizar@z-p");
    expect(b.espera("torre.aterrizar@z-p")).toBe(false);
    expect(caidas).toEqual(["ya no es verdad"]);
  });

  it("y si al caerse una, quien la pidió retira otras, la cola no se rompe", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("hablando"), "vuelo.uno");
    // Tres que esperan; al caducar la última, su dueño retira las otras dos.
    b.pedir("normal", frase("a"), "vuelo.a");
    b.pedir("normal", frase("b"), "vuelo.b");
    b.pedir("normal", frase("c"), "vuelo.c", {
      alCaer: () => b.retirar((k) => k === "vuelo.a" || k === "vuelo.b"),
    });
    reloj = 600000;
    expect(() => acabar["hablando"]!()).not.toThrow();
    expect(dicho).toEqual(["hablando"]);
  });

  it("lo que no tenía con qué sonar no deja silencio ni cuenta como oído", () => {
    const { b } = conReloj();
    const { dicho, frase } = coro();
    b.pedir("normal", (listo) => listo(true), "vuelo.rodando");
    expect(b.habladas.map((h) => h.clave)).toEqual([]);
    b.pedir("normal", frase("seguí"), "vuelo.raya");
    expect(dicho).toEqual(["seguí"]);
  });

  it("y tu permiso se dice otra vez aunque haga poco del anterior", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("permiso 1"), "torre.aterrizar@z-p");
    acabar["permiso 1"]!();
    reloj = 20000;
    b.pedir("mando", frase("permiso 2"), "torre.aterrizar@z-p");
    expect(dicho).toEqual(["permiso 1", "permiso 2"]);
  });
});

/*
 * ── Cuando la cola se llena, la cola es una cola ──────────────────────────
 *
 * Se caía la más vieja, con este argumento: «la que más cerca está de dejar
 * de describir lo que pasa». El argumento es bueno y ya lo cumple otro —
 * `CADUCA` tira a los cuatro segundos lo que dejó de ser verdad—, así que
 * tirar además la más vieja era cobrar dos veces por lo mismo. Y lo que se
 * cobraba era siempre lo primero que había pasado.
 *
 * Al final de un vuelo, lo primero que pasa es la torre. Medido en el
 * barrido, cinco escenarios fallando la misma prueba y siempre así:
 * `torre.clearedTakeoff: no cabía en la cola`.
 */
/**
 * Un descarte sin su sello de hora.
 *
 * `apuntarDescarte` antepone el segundo del vuelo —«12.4s torre.verde: …»—
 * porque una lista de descartes sin reloj no dice si tres frases perdidas son
 * tres momentos del vuelo o una ráfaga de medio segundo. Aquí lo que se clava
 * es qué se cayó y por qué; el cuándo lo lee quien mira un banco.
 */
const sinHora = (d: string | undefined): string =>
  (d ?? "").replace(/^[\d.]+s /, "");

describe("qué se cae cuando la cola se llena", () => {
  /** Ocupa la boca y llena la cola con lo que se diga. */
  function conLaColaLlena(...claves: string[]) {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("hablando"), "hablando");
    for (const c of claves) b.pedir("normal", frase(c), c);
    return { b, dicho, acabar };
  }

  it("se queda la que llegó primero, no la última", () => {
    // Cuatro plazas: la quinta no cabe. Antes se caía «torre», que era la
    // primera en llegar; ahora se cae la que llega con la cola llena.
    const { b } = conLaColaLlena("torre", "despacio", "alto", "otra", "tarde");
    expect(b.cuantasEsperan).toBe(4);
    expect(sinHora(b.descartadas.at(-1))).toBe("tarde: no cabía en la cola");
  });

  it("y se dicen en orden de llegada", () => {
    const { dicho, acabar } = conLaColaLlena("torre", "despacio", "alto");
    acabar["hablando"]!();
    expect(dicho.at(-1)).toBe("torre");
  });

  it("pero lo de menos peso se cae antes que lo de más, venga cuando venga", () => {
    // El orden de llegada manda **entre iguales**. Un elogio no le quita el
    // sitio a una instrucción por haber llegado antes.
    const b = boca();
    const { frase } = coro();
    b.pedir("normal", frase("hablando"), "hablando");
    b.pedir("baja", frase("elogio"), "elogio");
    b.pedir("normal", frase("uno"), "uno");
    b.pedir("normal", frase("dos"), "dos");
    b.pedir("normal", frase("tres"), "tres");
    b.pedir("normal", frase("cuatro"), "cuatro");
    expect(sinHora(b.descartadas.at(-1))).toBe("elogio: no cabía en la cola");
    expect(b.cuantasEsperan).toBe(4);
  });

  /*
   * Aterrizando en Los Rodeos con el JAZ 90: las fases de tierra y los flaps
   * llenaban la cola, y lo que sobraba, por pesar menos, era la despedida de
   * Jazlyn. Lo de la megafonía no se echa: lo tira su reloj si espera de más.
   */
  it("y un anuncio de la megafonía no se echa de una cola llena", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("hablando"), "hablando");
    b.pedir("normal", frase("aterrizado"), "vuelo.aterrizado");
    b.pedir("baja", frase("llegada"), "comandante.llegada.tenerife-norte~4");
    b.pedir("normal", frase("abandonando"), "vuelo.abandonando");
    b.pedir("normal", frase("flaps"), "vuelo.flapsArribaAlSalir");
    b.pedir("normal", frase("plataforma"), "vuelo.aPlataforma");
    // Lo que sobra es el último comentario, no la despedida.
    expect(b.descartadas.map(sinHora)).toEqual(["vuelo.aPlataforma: no cabía en la cola"]);
    // Y se dice, detrás de lo que pesa más.
    while (dicho.at(-1) !== "llegada" && b.ocupada) acabar[dicho.at(-1)!]!();
    expect(dicho).toEqual(["hablando", "aterrizado", "abandonando", "flaps", "llegada"]);
  });
});

/*
 * El regreso pesado con las frases grabadas: la presentación sonaba todavía al
 * despegar, «en vuelo» y los flaps llenaban la cola, y el aviso del pasajero
 * —lo que hace volver— llegaba el último con el mismo peso y se caía. Lo que
 * cuenta un paso de un ejercicio no lo echa de la cola un comentario.
 */
describe("lo que cuenta un paso de un ejercicio", () => {
  it("no se cae de una cola llena de comentarios: se dice detrás", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    // La cola llena de comentarios del mismo peso, y el aviso llega el último.
    b.pedir("normal", frase("presentación"), "ejercicio.regreso-pesado.antes");
    b.pedir("normal", frase("uno"), "uno");
    b.pedir("normal", frase("dos"), "dos");
    b.pedir("normal", frase("tres"), "tres");
    b.pedir("normal", frase("cuatro"), "cuatro");
    b.pedir("normal", frase("pasajero"), "ejercicio.pesado.malestar");
    // Lo que sobra es el último comentario, no el paso del ejercicio.
    expect(sinHora(b.descartadas.at(-1))).toBe("cuatro: no cabía en la cola");
    expect(b.descartadas.some((d) => sinHora(d).startsWith("ejercicio.pesado.malestar"))).toBe(false);
    while (!dicho.includes("pasajero") && b.ocupada) acabar[dicho.at(-1)!]!();
    expect(dicho).toContain("pasajero");
  });
});

/*
 * ── El escalón de la torre ────────────────────────────────────────────────
 *
 * En una frecuencia de verdad una instrucción de control manda sobre
 * cualquier comentario. Aquí no mandaba: la autorización iba en `normal`,
 * igual que «más despacio», y al final de un vuelo hay tres de ésas por
 * segundo. Medido en El Hierro: la torre abrió la boca cinco veces en un
 * vuelo entero y se oyó **una**.
 */
describe("lo que manda la torre", () => {
  it("no lo echa de la cola un comentario", () => {
    const b = boca();
    const { frase } = coro();
    b.pedir("normal", frase("hablando"), "hablando");
    b.pedir("mando", frase("autorizado"), "autorizado");
    b.pedir("normal", frase("uno"), "uno");
    b.pedir("normal", frase("dos"), "dos");
    b.pedir("normal", frase("tres"), "tres");
    b.pedir("normal", frase("cuatro"), "cuatro");
    expect(b.descartadas.some((d) => sinHora(d).startsWith("autorizado"))).toBe(
      false,
    );
    expect(sinHora(b.descartadas.at(-1))).toBe("cuatro: no cabía en la cola");
  });

  it("y se dice antes que los comentarios que ya esperaban", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("hablando"), "hablando");
    b.pedir("normal", frase("comentario"), "comentario");
    b.pedir("mando", frase("autorizado"), "autorizado");
    acabar["hablando"]!();
    expect(dicho.at(-1)).toBe("autorizado");
  });

  it("pero no corta a nadie, que cortar es de lo urgente y de nadie más", () => {
    const b = boca();
    const { dicho, frase } = coro();
    b.pedir("normal", frase("hablando"), "hablando");
    b.pedir("mando", frase("autorizado"), "autorizado");
    // Sigue hablando el primero: el mando espera turno como todos.
    expect(dicho).toEqual(["hablando"]);
    expect(cortes).toBe(0);
  });

  it("y el aviso de terreno sí se lo lleva por delante", () => {
    const b = boca();
    const { dicho, frase } = coro();
    b.pedir("mando", frase("autorizado"), "autorizado");
    b.pedir("urgente", frase("terreno"), "terreno");
    expect(dicho).toEqual(["autorizado", "terreno"]);
  });
});

/**
 * **Lo que no suena se apunta con las mismas reglas que lo que suena.**
 *
 * Sin voz —ni grabada ni del navegador— la boca no pide la palabra, y eso está
 * bien. Pero el historial apuntaba la frase como dicha **sin la regla de no
 * repetirse**, así que el banco —que corre sin voces— contaba «despacio» nueve
 * veces en Tenerife Sur donde con voz habrían sonado una o dos, y daba un rojo
 * que no era del juego.
 */
describe("anotar sin voz", () => {
  it("la primera vez, toca", () => {
    const b = boca();
    expect(b.anotarSinVoz("normal", "vuelo.despacio")).toBe(true);
  });

  it("y repetida antes de tiempo, no — igual que si sonara", () => {
    const b = boca();
    b.anotarSinVoz("normal", "vuelo.despacio");
    reloj += NO_REPETIR - 1;
    expect(b.anotarSinVoz("normal", "vuelo.despacio")).toBe(false);
  });

  it("y pasado su tiempo, vuelve a tocar", () => {
    const b = boca();
    b.anotarSinVoz("normal", "vuelo.despacio");
    reloj += NO_REPETIR + 1;
    expect(b.anotarSinVoz("normal", "vuelo.despacio")).toBe(true);
  });

  it("y lo que se olvida a propósito se puede repetir ya, y solo eso", () => {
    const b = boca();
    b.anotarSinVoz("normal", "ventanilla.historia.chaco");
    b.anotarSinVoz("normal", "vuelo.despacio");
    b.olvidarQueSeDijo("ventanilla.historia.chaco");
    expect(b.anotarSinVoz("normal", "ventanilla.historia.chaco")).toBe(true);
    expect(b.anotarSinVoz("normal", "vuelo.despacio")).toBe(false);
  });

  it("y lo urgente no se calla nunca, que para eso es urgente", () => {
    const b = boca();
    b.anotarSinVoz("urgente", "vuelo.terrenoSube");
    reloj += 100;
    expect(b.anotarSinVoz("urgente", "vuelo.terrenoSube")).toBe(true);
  });

  it("y la misma regla que pedir la palabra: lo que se calla con voz se calla sin ella", () => {
    /*
     * La prueba que de verdad importa. Las dos ramas tienen que decir lo mismo
     * sobre la misma frase, porque la regla está en un solo sitio —
     * `noTocaDecirla`— y no en dos copias que un día digan cosas distintas.
     */
    const conVoz = boca();
    const sinVoz = new Boca({ ahora: () => reloj, cancelar: () => {} });
    let sonadas = 0;
    conVoz.pedir("normal", (listo) => { sonadas++; listo(); }, "vuelo.despacio");
    sinVoz.anotarSinVoz("normal", "vuelo.despacio");
    reloj += 1000;
    conVoz.pedir("normal", (listo) => { sonadas++; listo(); }, "vuelo.despacio");
    expect(sonadas).toBe(1);
    expect(sinVoz.anotarSinVoz("normal", "vuelo.despacio")).toBe(false);
  });
});

describe("lo que deja de ser verdad se retira de la cola", () => {
  /*
   * En el punto de espera la lámpara se pone roja y enseguida verde. El «hold
   * short» de la roja seguía esperando turno con la luz ya verde, y detrás de
   * él el «cleared for take-off» caducaba: la autorización propia no se oía.
   */
  it("se retira lo que se pide, y lo que suena sigue sonando", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("roja"), "torre.canario.roja@yo");
    b.pedir("mando", frase("hold short"), "torre.canario.holdShort@yo");
    b.pedir("baja", frase("otro"), "otro.enCola@el");
    b.retirar((c) => c === "torre.canario.holdShort@yo");
    b.pedir("mando", frase("verde"), "torre.canario.verde@yo");
    b.pedir("mando", frase("cleared"), "torre.canario.clearedTakeoff.L@yo");
    acabar["roja"]!();
    acabar["verde"]!();
    acabar["cleared"]!();
    expect(dicho).toEqual(["roja", "verde", "cleared", "otro"]);
    expect(b.descartadas.some((d) => d.includes("holdShort@yo: ya no es verdad"))).toBe(
      true,
    );
  });

  it("y la autorización llega antes de caducar", () => {
    // Cuatro frases de cinco segundos: sin retirar la de la roja, la
    // autorización espera quince y se cae; retirándola, espera diez.
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("roja"), "torre.canario.roja@yo");
    b.pedir("mando", frase("hold short"), "torre.canario.holdShort@yo");
    b.retirar((c) => c === "torre.canario.holdShort@yo");
    b.pedir("mando", frase("verde"), "torre.canario.verde@yo");
    b.pedir("mando", frase("cleared"), "torre.canario.clearedTakeoff.L@yo");
    reloj += 5000;
    acabar["roja"]!();
    reloj += 5000;
    acabar["verde"]!();
    expect(dicho).toContain("cleared");
  });

  it("y el porqué de la espera aguanta lo que la roja, no lo que un aviso", () => {
    // La roja y el «final» del que viene suenan antes: más de CADUCA.
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("roja"), "torre.roja@yo");
    b.pedir("normal", frase("por qué"), "vuelo.esperaQueAterrice");
    reloj += CADUCA + 2000;
    acabar["roja"]!();
    expect(dicho).toEqual(["roja", "por qué"]);
  });

  /*
   * Y el de la fila y el de la estela, que van detrás de la roja y del
   * «número dos»: con el reloj de un aviso caducaban siempre, y la torre
   * repetía su número tres veces sin que la instructora contara por qué.
   */
  it("y el de la fila y el de la estela, también", () => {
    for (const clave of ["vuelo.esperaTurnoDeSalida", "vuelo.esperaLaEstela"]) {
      const b = boca();
      const { dicho, acabar, frase } = coro();
      b.pedir("mando", frase("roja"), "torre.canario.roja@yo");
      b.pedir("mando", frase("número dos"), "torre.canario.numeroDos");
      b.pedir("normal", frase("por qué"), clave);
      reloj += CADUCA + 1000;
      acabar["roja"]!();
      reloj += CADUCA + 1000;
      acabar["número dos"]!();
      expect(dicho, clave).toEqual(["roja", "número dos", "por qué"]);
    }
  });
});

describe("lo que espera turno, y lo que ya se dijo", () => {
  /*
   * Tu «cleared to land» no se pide hasta que suena lo que le quita la pista
   * a otro: pedidas a la vez con la boca ocupada, la tuya caducaba detrás.
   * Para eso hay que poder preguntar si una frase sigue esperando.
   */
  it("una frase pedida con la boca ocupada espera, y deja de esperar al sonar", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("lo de antes"), "instructor.algo");
    b.pedir("mando", frase("go around"), "torre.goAround@otro");
    expect(b.espera("torre.goAround@otro")).toBe(true);
    acabar["lo de antes"]!();
    expect(dicho).toEqual(["lo de antes", "go around"]);
    expect(b.espera("torre.goAround@otro")).toBe(false);
  });

  it("y la que suena a la primera no espera nunca", () => {
    const b = boca();
    const { frase } = coro();
    b.pedir("mando", frase("go around"), "torre.goAround@otro");
    expect(b.espera("torre.goAround@otro")).toBe(false);
  });

  it("y cuenta todo lo dicho, también lo que ya no cabe en la lista", () => {
    const b = boca();
    const { acabar, frase } = coro();
    for (let i = 0; i < 320; i++) {
      reloj += NO_REPETIR;
      b.pedir("normal", frase(`f${i}`), `clave.${i}`);
      acabar[`f${i}`]!();
    }
    expect(b.habladas).toHaveLength(300);
    expect(b.cuantasHabladas).toBe(320);
  });
});

describe("lo que explica una orden aguanta lo que la orden", () => {
  /*
   * El porqué de no entrar por la otra punta se pide detrás de la orden de la
   * torre, y con los cuatro segundos de un aviso caducaba siempre esperando.
   * Ver `explicaLaOtraPunta`.
   */
  it("el porqué de la otra punta, como una orden", () => {
    expect(cuantoAguanta("vuelo.alAireOtraPunta")).toBe(CADUCA_LA_ORDEN);
    expect(cuantoAguanta("vuelo.alAireVientoDeCola")).toBe(CADUCA_LA_ORDEN);
    expect(cuantoAguanta("vuelo.laOtraPunta")).toBe(CADUCA_LA_ORDEN);
    // Y la felicitación de haberla obedecido, que llega detrás.
    expect(cuantoAguanta("vuelo.frustrada~2")).toBe(CADUCA_LA_ORDEN);
  });

  /*
   * Y el porqué de la pista ocupada, que es el mismo caso: se pide detrás del
   * «motor y al aire» de la torre, que corta y dura lo suyo. En Gando, con la
   * pista ocupada a la decisión, la torre sonó y «Pista ocupada. Subí y volvé
   * por el circuito» caducó esperando las dos veces: en Guyrami la orden se
   * quedaba sin el porqué.
   */
  it("y el porqué de la pista ocupada, también", () => {
    expect(cuantoAguanta("vuelo.mandanFrustrar")).toBe(CADUCA_LA_ORDEN);
    expect(cuantoAguanta("vuelo.mandanFrustrar~3")).toBe(CADUCA_LA_ORDEN);
  });

  it("y un aviso de paso, con su reloj corto", () => {
    expect(cuantoAguanta("vuelo.rapido")).toBe(CADUCA);
    expect(explicaLaOtraPunta("vuelo.alAireOtraPuntaX")).toBe(false);
  });

  it("y el descenso de emergencia, que es un procedimiento, no caduca", () => {
    /*
     * Ver `esDelDescenso`: en Pettirossi el «ya se respira» caducaba con los
     * cuatro segundos de un aviso, y el «primero la tuya» con los doce de una
     * orden, detrás de la torre y del anuncio de las máscaras.
     */
    for (const clave of [
      "vuelo.cabinaSinPresion",
      "vuelo.cabinaSinPresionConTren",
      "vuelo.primeroLaTuya.segundos",
      "vuelo.yaSeRespira",
      "comandante.descensoDeEmergencia",
      "comandante.yaSeRespira",
      "tripulacion.mascaras",
      "tripulacion.canario.mascaras",
    ])
      expect(cuantoAguanta(clave, "mando"), clave).toBe(Infinity);
    // Y lo que el aire enseña por el camino, no: es un comentario.
    expect(cuantoAguanta("vuelo.aire.bolsa")).toBe(CADUCA);
  });

  /*
   * **La lección del ejercicio no se pierde detrás de lo que no se pisa.**
   * Medido en el banco de la despresurización: la torre contestando el MAYDAY
   * y, detrás, el anuncio de las máscaras de la tripulación —dieciséis
   * segundos de megafonía, que no la pisa nadie—, y «primero la tuya» caducaba
   * a los doce. Espera lo que haga falta, y la retira quien sabe que ya no vale.
   */
  it("«primero la tuya» espera detrás de la torre y de la megafonía, y se dice", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("mayday"), "torre.canario.mayday@fonetico.zulu");
    b.pedir("mando", frase("máscaras"), "tripulacion.mascaras");
    b.pedir("mando", frase("primero la tuya"), "vuelo.primeroLaTuya.segundos");
    reloj += 5000;
    acabar["mayday"]!();
    reloj += 16000;
    acabar["máscaras"]!();
    expect(dicho).toEqual(["mayday", "máscaras", "primero la tuya"]);
    expect(b.descartadas).toEqual([]);
  });

  it("y la retira quien sabe que el descenso se acabó", () => {
    const b = boca();
    const { frase } = coro();
    b.pedir("normal", frase("hablando"), "hablando");
    b.pedir("mando", frase("primero la tuya"), "vuelo.primeroLaTuya.minuto");
    b.retirar((c) => c === "vuelo.primeroLaTuya.minuto");
    expect(b.espera("vuelo.primeroLaTuya.minuto")).toBe(false);
    expect(sinHora(b.descartadas.at(-1))).toBe("vuelo.primeroLaTuya.minuto: ya no es verdad");
  });

  /*
   * El aviso de aves de la torre se daba al entrar en final, detrás de la
   * autorización y de la fase, y con los doce segundos de una orden caducaba
   * esperando. Espera lo que haga falta; lo retira el juego cuando las aves
   * ya no están delante. Ver `esElAvisoDeAves` en `torre.ts`.
   */
  it("el aviso de aves en la final no caduca con el reloj, en las dos torres", () => {
    const relleno = "@fonetico.zulu-fonetico.papa-trafico.pies.4";
    expect(cuantoAguanta(`torre.aves${relleno}`, "mando")).toBe(Infinity);
    expect(cuantoAguanta(`torre.canario.aves${relleno}`, "mando")).toBe(Infinity);
    expect(cuantoAguanta("torre.avesX", "mando")).toBe(CADUCA_LA_ORDEN);
  });
});

/**
 * **Lo que la torre te da o te manda no caduca: se dice en cuanto se pueda.**
 *
 * «Cleared to land» caducó esperando en Lanzarote con el JAZ 20; camino de
 * Tenerife Sur cayeron así el «cleared to land» de otro, la información de
 * tráfico y la fase de final. La frecuencia es de uno en uno, y lo que es para
 * ti y es una autorización no se pierde. Ver `noSePierde` en `torre.ts`.
 */
describe("tu autorización no se pierde esperando turno", () => {
  const TUYA = "torre.canario.clearedLand@fonetico.echo-fonetico.charlie";

  it("espera lo que haga falta, y se dice", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("larga"), "torre.canario.goAround@otro");
    b.pedir("mando", frase("tuya"), TUYA);
    reloj += 3 * CADUCA_LA_ORDEN;
    acabar["larga"]!();
    expect(dicho).toEqual(["larga", "tuya"]);
    expect(b.descartadas).toEqual([]);
  });

  it("ni se cae de una cola llena de comentarios", () => {
    const b = boca();
    const { frase } = coro();
    b.pedir("normal", frase("hablando"), "hablando");
    b.pedir("mando", frase("tuya"), TUYA);
    for (let i = 0; i < 8; i++)
      b.pedir("mando", frase(`orden ${i}`), `torre.trafico@${i}`);
    expect(b.espera(TUYA)).toBe(true);
    expect(b.descartadas.some((d) => d.includes("clearedLand"))).toBe(false);
  });

  it("ni la barre un aviso urgente: sigue siendo verdad", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("hablando"), "hablando");
    b.pedir("mando", frase("tuya"), TUYA);
    b.pedir("normal", frase("comentario"), "vuelo.rapido");
    b.pedir("urgente", frase("terreno"), "vuelo.terrenoSube");
    expect(b.espera(TUYA)).toBe(true);
    expect(b.espera("vuelo.rapido")).toBe(false);
    acabar["terreno"]!();
    expect(dicho.at(-1)).toBe("tuya");
  });

  /*
   * El planeo del JAZ 90 (H90, ronda de la tanda 26): con la ruta, «podés
   * aterrizar» y «cleared to land» pedidas antes, el «roger MAYDAY» sonaba el
   * último o se quedaba en la cola al tocar.
   */
  it("y la respuesta a una emergencia pasa delante de lo demás que es para ti", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("urgente", frase("sin motor"), "vuelo.sinMotor");
    b.pedir("mando", frase("ruta"), "torre.canario.destino@echo-destino.tenerife-norte");
    b.pedir("mando", frase("tuya"), TUYA);
    b.pedir("mando", frase("mayday"), "torre.canario.mayday@fonetico.echo");
    acabar["sin motor"]!();
    expect(dicho.at(-1)).toBe("mayday");
    // Y en el aire la ruta ya no vale: lo siguiente es la pista.
    b.retirar((c) => esDeAntesDeRodar(c));
    acabar["mayday"]!();
    expect(dicho.at(-1)).toBe("tuya");
    expect(dicho).not.toContain("ruta");
  });

  it("y la retira solo quien sabe que ya no vale", () => {
    const b = boca();
    const { frase } = coro();
    b.pedir("normal", frase("hablando"), "hablando");
    b.pedir("mando", frase("tuya"), TUYA);
    b.retirar((c) => c === TUYA);
    expect(b.espera(TUYA)).toBe(false);
    expect(sinHora(b.descartadas.at(-1))).toBe(`${TUYA}: ya no es verdad`);
  });

  it("y lo de los demás, que va en voz baja, sigue con su reloj", () => {
    expect(cuantoAguanta("torre.clearedLand@otro", "baja")).toBe(
      CADUCA_LA_ORDEN,
    );
    expect(cuantoAguanta("torre.clearedLand@yo", "mando")).toBe(Infinity);
    expect(cuantoAguanta("torre.aterrizar@yo", "mando")).toBe(Infinity);
    // Y lo que te da en vuelo, desde la H205: ver `teLoDaEnVuelo` en `audio/torre.ts`.
    expect(cuantoAguanta("torre.relevo@yo", "mando")).toBe(Infinity);
    // La altura que da la torre espera mientras valga: ver `valeMientrasSeaVerdad`.
    expect(cuantoAguanta("torre.climbTo@yo", "mando")).toBe(Infinity);
  });

  it("y el permiso de salir empujado espera detrás de la ruta y se dice", () => {
    expect(cuantoAguanta("torre.canario.pushback@yo", "mando")).toBe(Infinity);
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("destino"), "torre.canario.destino@yo");
    b.pedir("mando", frase("cleared to"), "torre.canario.clearedTo@yo");
    b.pedir("mando", frase("pushback"), "torre.canario.pushback@yo");
    // La ruta, con sus dos frases y sus silencios, dura más que una orden.
    reloj += CADUCA_LA_ORDEN / 2;
    acabar["destino"]!();
    reloj += CADUCA_LA_ORDEN;
    acabar["cleared to"]!();
    expect(dicho).toEqual(["destino", "cleared to", "pushback"]);
    expect(b.descartadas.some((d) => d.includes("pushback"))).toBe(false);
  });
});

/**
 * **La información de tráfico que te dan a ti pide turno y espera mientras
 * sea verdad.** Esperaba a que la boca estuviera libre del todo, y en una
 * final con todos en el mismo turno no lo estaba nunca: camino de Tenerife
 * Sur, el del circuito a doscientos pies en tu final y ni una palabra. Y
 * pedida con la boca ocupada caducaba a los doce segundos de una orden. Ver
 * `esLaInformacionDeTrafico` en `torre.ts` y `revisar` en
 * `flight/informacion-de-trafico.ts`.
 */
describe("la información de tráfico espera su turno", () => {
  const INFO = "torre.canario.trafico@fonetico.zulu-trafico.hora.2-trafico.millas.1-trafico.pies.3 trafico.above";

  it("detrás de la fraseología más larga, y se dice", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("permiso"), "torre.canario.clearedLand@yo");
    b.pedir("normal", frase("aros"), "vuelo.final");
    /*
     * Un anuncio sin llamada delante: el que la lleva ya está hablando cuando
     * su voz pide turno, y esa va la siguiente. Ver `PESO_TRAS_SU_LLAMADA` en
     * `turnos.ts`.
     */
    b.pedir("baja", frase("bienvenidos"), "comandante.descenso");
    b.pedir("mando", frase("tráfico"), INFO);
    // Diez segundos y medio de «cleared to land» con el viento, y más.
    reloj += 2 * CADUCA_LA_ORDEN;
    acabar["permiso"]!();
    // Lo que es para ti pasa delante de la instructora y de la megafonía.
    expect(dicho).toEqual(["permiso", "tráfico"]);
    expect(b.descartadas.some((d) => d.includes("trafico"))).toBe(false);
  });

  /*
   * En el circuito de Los Rodeos con el JAZ 90: la del que venía por la
   * izquierda esperaba detrás de la anterior, y cada vez que el otro cambiaba
   * de hora o de millas se retiraba y se volvía a pedir, al final de lo que
   * manda: «subí» y «climb to» se le colaban delante, y el rombo lleno estuvo
   * dieciocho segundos sin una palabra. Dicha con lo de ahora es la misma
   * información, y conserva su sitio.
   */
  it("y dicha otra vez con lo de ahora, conserva su turno", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    const A_LAS_SIETE = "torre.canario.trafico@yo-trafico.hora.7-trafico.millas.4";
    const A_LAS_OCHO = "torre.canario.trafico@yo-trafico.hora.8-trafico.millas.4";
    b.pedir("mando", frase("la anterior"), "torre.canario.trafico@yo-trafico.hora.6");
    reloj += 1000;
    b.pedir("mando", frase("a las siete"), A_LAS_SIETE);
    reloj += 1000;
    b.pedir("mando", frase("subí"), "torre.canario.subir@yo");
    reloj += 1000;
    b.retirar((c) => c === A_LAS_SIETE, { pasaSuTurnoA: esLaInformacionDeTrafico });
    b.pedir("mando", frase("a las ocho"), A_LAS_OCHO);
    acabar["la anterior"]!();
    expect(dicho).toEqual(["la anterior", "a las ocho"]);
    acabar["a las ocho"]!();
    expect(dicho).toEqual(["la anterior", "a las ocho", "subí"]);
  });

  it("y el turno solo pasa a lo que se dijo que lo heredaba, y una vez", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("hablando"), "hablando");
    b.pedir("mando", frase("a las siete"), INFO);
    reloj += 1000;
    b.pedir("mando", frase("subí"), "torre.canario.subir@yo");
    reloj += 1000;
    b.retirar((c) => c === INFO, { pasaSuTurnoA: esLaInformacionDeTrafico });
    // Lo siguiente que se pide no es una información: no hereda nada.
    b.pedir("mando", frase("climb"), "torre.canario.climbTo@yo");
    acabar["hablando"]!();
    expect(dicho).toEqual(["hablando", "subí"]);
  });

  it("en las dos torres y con la instructora; y la retira quien sabe", () => {
    expect(cuantoAguanta("torre.trafico@x-trafico.hora.2", "mando")).toBe(Infinity);
    expect(cuantoAguanta(INFO, "mando")).toBe(Infinity);
    expect(cuantoAguanta("vuelo.otroAvion.derecha.arriba", "mando")).toBe(Infinity);
    expect(cuantoAguanta("vuelo.otroAvionX", "normal")).toBe(CADUCA);
    const b = boca();
    const { frase } = coro();
    b.pedir("normal", frase("hablando"), "hablando");
    b.pedir("mando", frase("tráfico"), INFO);
    b.retirar((c) => c === INFO);
    expect(b.espera(INFO)).toBe(false);
    expect(sinHora(b.descartadas.at(-1))).toBe(`${INFO}: ya no es verdad`);
  });

  /*
   * H213: de Lanzarote a Fuerteventura con el JAZ 60 a ×4, en la final. La cola
   * es la que apuntó `echadas` en el banco con el arreglo, a los 854,7 s, la
   * misma de la ronda de la tanda 106 a los 857,8 s: hablaba el primer
   * «cleared to land»; esperaban la información de tráfico, el «autorizado a
   * aterrizar» y el «cleared to land» otra vez, y la explicación del «autopilot
   * disconnect»; y llegó el consejo de la nariz. Todo lo demás ya no se echa, y
   * la información era la única que se podía echar. El juego la vuelve a pedir
   * en el paso siguiente si se cae (`seCayo` en
   * `flight/informacion-de-trafico.ts`): en la ronda se echó en cada fotograma
   * durante tres segundos, y cuando entró, entró la última.
   */
  it("y con la cola llena de lo que ya no se echa, no se echa: espera su turno y suena (H213)", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    const caidas: string[] = [];
    let pedidas = 0;
    // Como la pide el juego: si se cae, otra vez en el fotograma siguiente.
    const pedirLaInformacion = () => {
      pedidas++;
      b.pedir("mando", frase("tráfico"), INFO, {
        alCaer: (porque) => {
          caidas.push(porque);
          if (caidas.length < 180) pedirLaInformacion();
        },
      });
    };
    b.pedir("mando", frase("cleared"), `${CLEARED_LAND_MEDIDA}-primera`);
    pedirLaInformacion();
    b.pedir("mando", frase("aterrizar"), "torre.canario.aterrizar@zp-cifra.es.0-cifra.es.1");
    b.pedir("mando", frase("cleared otra vez"), CLEARED_LAND_MEDIDA);
    b.pedir("mando", frase("suelto"), "vuelo.pilotoSuelto");
    b.pedir("normal", frase("nariz"), "vuelo.consejo.narizAbajoMarca");
    expect(caidas).toEqual([]);
    expect(pedidas).toBe(1);
    // Sin nadie a quien echar, la cola crece, y queda apuntado con lo que había y por qué se quedaba.
    expect(b.echadas.map((e) => e.clave)).toEqual(["nadie: la cola crece"]);
    expect(b.echadas[0]!.cola.find((c) => c.startsWith(INFO))).toBe(`${INFO} [mando, información de tráfico]`);
    // Y suena en su turno, que es el suyo y no el del último que llegó.
    for (let i = 0; i < 5; i++) {
      reloj += 8000;
      acabar[dicho.at(-1)!]!();
      reloj += SILENCIO;
    }
    expect(dicho).toEqual(["cleared", "tráfico", "aterrizar", "cleared otra vez", "suelto", "nariz"]);
    expect(b.descartadas).toEqual([]);
  });

  /*
   * H218: de Lanzarote a Fuerteventura con el JAZ 60 a ×1, en la final. La
   * lámpara y su «cleared to land» se pidieron juntos a los 1795 s; EC-AZS, del
   * circuito, entró en el radio con la lámpara sonando, y su información sonó
   * a los 1813 s, detrás del viento: dieciocho segundos con el banco pidiendo
   * doce.
   */
  it("y pasa delante del «cleared to land» que espera, no de la lámpara ni de lo que suena (H218)", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("aterrizar"), "torre.canario.aterrizar@zp-cifra.es.0-cifra.es.1");
    b.pedir("mando", frase("cleared"), CLEARED_LAND_MEDIDA);
    reloj += 2000;
    b.pedir("mando", frase("tráfico"), INFO);
    reloj += 4000;
    acabar["aterrizar"]!();
    reloj += SILENCIO;
    expect(dicho).toEqual(["aterrizar", "tráfico"]);
    reloj += 8000;
    acabar["tráfico"]!();
    reloj += SILENCIO;
    expect(dicho).toEqual(["aterrizar", "tráfico", "cleared"]);
    expect(b.descartadas).toEqual([]);

    // Con la lámpara esperando también, la lámpara va primero: es el permiso.
    const otra = boca();
    const oido = coro();
    otra.pedir("normal", oido.frase("hablando"), "hablando");
    otra.pedir("mando", oido.frase("aterrizar"), "torre.canario.aterrizar@zp-cifra.es.0-cifra.es.1");
    otra.pedir("mando", oido.frase("cleared"), CLEARED_LAND_MEDIDA);
    reloj += 1000;
    otra.pedir("mando", oido.frase("tráfico"), INFO);
    for (let i = 0; i < 3; i++) {
      reloj += 6000;
      oido.acabar[oido.dicho.at(-1)!]!();
      reloj += SILENCIO;
    }
    expect(oido.dicho).toEqual(["hablando", "aterrizar", "tráfico", "cleared"]);

    // Y lo que ya suena no se corta: el «cleared to land» hablando, la información espera.
    const una = boca();
    const tres = coro();
    una.pedir("mando", tres.frase("cleared"), CLEARED_LAND_MEDIDA);
    una.pedir("mando", tres.frase("tráfico"), INFO);
    expect(tres.dicho).toEqual(["cleared"]);
    reloj += 10000;
    tres.acabar["cleared"]!();
    reloj += SILENCIO;
    expect(tres.dicho).toEqual(["cleared", "tráfico"]);
  });
});

/** El «cleared to land» con su viento, como lo apuntó `echadas` en la medida de la H213. */
const CLEARED_LAND_MEDIDA =
  "torre.canario.clearedLand@zp-viento.wind cifra.0 cifra.4 cifra.0 viento.degrees cifra.2 cifra.0 viento.knots-cifra.0-cifra.1";

/**
 * **El canal libre**: nadie hablando, nadie esperando y el silencio cumplido.
 * Es lo que mira quien habla por su cuenta —la frecuencia de los demás— antes
 * de abrir la boca, para no ponerse a la cola. Ver `libre`.
 */
describe("el canal libre", () => {
  it("libre al principio, ocupado hablando, y otra vez libre tras el silencio", () => {
    reloj = 0;
    const b = new Boca({ ahora: () => reloj, cancelar: () => {} });
    const { acabar, frase } = coro();
    expect(b.libre).toBe(true);
    b.pedir("baja", frase("otro avión"), "otro.final@x");
    expect(b.libre).toBe(false);
    acabar["otro avión"]!();
    expect(b.libre).toBe(false);
    reloj += SILENCIO;
    expect(b.libre).toBe(true);
  });

  it("y con alguien esperando turno, tampoco", () => {
    const b = boca();
    const { acabar, frase } = coro();
    b.pedir("normal", frase("uno"), "uno");
    b.pedir("normal", frase("dos"), "dos");
    b.pedir("normal", frase("tres"), "tres");
    acabar["uno"]!();
    reloj += SILENCIO;
    expect(b.cuantasEsperan).toBe(1);
    expect(b.libre).toBe(false);
  });
});

/**
 * **Lo que cuenta una fase aguanta lo que dura la fase.** Con el reloj de un
 * aviso, «estás en final» caducaba detrás del permiso de la torre, que se da
 * en ese mismo instante. Ver `anunciaLaFase`.
 */
describe("la fase se cuenta aunque la torre hable antes", () => {
  it("espera detrás de la torre y se dice", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("permiso"), "torre.aterrizar@yo");
    b.pedir("normal", frase("final"), "vuelo.final");
    reloj += 3 * CADUCA;
    acabar["permiso"]!();
    expect(dicho).toEqual(["permiso", "final"]);
  });

  /*
   * Y el punto de descenso, igual: el T/D llegaba con la comandante hablando
   * por la megafonía y «empezamos a bajar» caducaba a los cuatro segundos. El
   * 154 de la lista.
   */
  it("el «empezamos a bajar» espera detrás de la megafonía, y va antes que el anuncio", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("baja", frase("teide"), "ventanilla@ventanilla.teide");
    b.pedir("normal", frase("bajar"), "vuelo.empezamosABajar");
    reloj += 4 * CADUCA;
    b.pedir("baja", frase("anuncio"), "comandante.descenso@x");
    acabar["teide"]!();
    expect(dicho).toEqual(["teide", "bajar"]);
    acabar["bajar"]!();
    expect(dicho).toEqual(["teide", "bajar", "anuncio"]);
    expect(anunciaElPuntoDeDescenso("vuelo.paso.bajarConAutomatico")).toBe(true);
    expect(anunciaElPuntoDeDescenso("vuelo.paso.bajar~2")).toBe(true);
    expect(anunciaElPuntoDeDescenso("vuelo.paso.nivelar")).toBe(false);
  });

  it("y lo retira quien sabe que se pasó: ya no suena", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("baja", frase("teide"), "ventanilla@ventanilla.teide");
    b.pedir("normal", frase("bajar"), "vuelo.empezamosABajar");
    b.retirar((c) => anunciaElPuntoDeDescenso(c));
    acabar["teide"]!();
    expect(dicho).toEqual(["teide"]);
  });

  /*
   * Y los demás pasos de la cadena, igual (H200). De Lanzarote a
   * Fuerteventura con el JAZ 60: la cota se pedía con el «empezamos a bajar»
   * sonando, y el frenar del área terminal en el mismo instante que el inicio
   * de la aproximación, al pasar SOTAD. Las dos caducaban esperando y la
   * cadena las daba por dichas.
   */
  it("lo que pide un paso de la cadena espera detrás de lo que suena, y se oye", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("bajar"), "vuelo.paso.bajarConAutomatico");
    b.pedir("normal", frase("cota"), "vuelo.paso.cotaAlMar");
    // El «empezamos a bajar» dura más que lo que aguanta un aviso.
    reloj += 2 * CADUCA;
    acabar["bajar"]!();
    expect(dicho).toEqual(["bajar", "cota"]);
    acabar["cota"]!();

    reloj += 60_000;
    b.pedir("normal", frase("inicio"), "vuelo.inicioDeLaAproximacion");
    // Con su cifra, como en el peldaño de los números.
    b.pedir("normal", frase("frenar"), "vuelo.paso.frenarGas@vuelo.paso.velocidad.150");
    reloj += 3 * CADUCA;
    acabar["inicio"]!();
    expect(dicho).toEqual(["bajar", "cota", "inicio", "frenar"]);
  });

  /*
   * Y un comentario no los echa de la cola. Medido a ×4 en la misma bajada:
   * «vuelo.paso.bajarConAutomatico: no cabía en la cola» y detrás la cota.
   */
  it("y no los echa de la cola un comentario", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("adsb"), "vuelo.porque.adsbConCifras");
    b.pedir("normal", frase("uno"), "uno");
    b.pedir("normal", frase("dos"), "dos");
    b.pedir("normal", frase("bajar"), "vuelo.paso.bajarConAutomatico");
    b.pedir("normal", frase("tres"), "tres");
    b.pedir("normal", frase("cota"), "vuelo.paso.cotaAlMar");
    b.pedir("normal", frase("empezamos"), "vuelo.empezamosABajar");
    expect(b.descartadas.some((d) => /vuelo\.(paso|empezamos)/.test(d))).toBe(false);
    while (b.ocupada) acabar[dicho.at(-1)!]!();
    expect(dicho).toEqual(expect.arrayContaining(["bajar", "cota", "empezamos"]));
  });

  it("y lo retira el paso siguiente, menos la cota, que es un dato", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("inicio"), "vuelo.inicioDeLaAproximacion");
    b.pedir("normal", frase("cota"), "vuelo.paso.cotaAlMar");
    b.pedir("normal", frase("frenar"), "vuelo.paso.frenarGas");
    // Lo que hace `decirElPaso` al pasar a los flaps.
    b.retirar((c) => !esLaCotaDeLaPista(c) && esUnPasoDeLaCadena(c));
    acabar["inicio"]!();
    expect(dicho).toEqual(["inicio", "cota"]);
    expect(b.descartadas.some((d) => d.endsWith("vuelo.paso.frenarGas: ya no es verdad"))).toBe(true);
  });

  it("y de la cadena son los pasos; el gas que se suelta en la final no", () => {
    for (const clave of [
      "vuelo.paso.cotaAlMar",
      "vuelo.paso.frenarGas",
      "vuelo.paso.senda.sinVer",
      "vuelo.paso.flaps1~2",
    ])
      expect(cuantoAguanta(clave), clave).toBe(Infinity);
    expect(esUnPasoDeLaCadena("vuelo.paso.gasTuyo")).toBe(false);
    // El gas que se suelta tampoco caduca desde la H201, pero no lo retira la cadena: ver `yaNoEsVerdad`.
    expect(valeMientrasSeaVerdad("vuelo.paso.gasTuyo")).toBe(true);
    expect(cuantoAguanta("tutor.slow")).toBe(CADUCA);
    expect(esLaCotaDeLaPista("vuelo.paso.cotaEnAlto")).toBe(true);
    expect(esLaCotaDeLaPista("vuelo.paso.crucero")).toBe(false);
  });

  it("y las de los tres guiones son de fase; un aviso suelto no", () => {
    expect(anunciaLaFase("vuelo.final")).toBe(true);
    expect(anunciaLaFase("vuelo.esperandoAfis")).toBe(true);
    expect(anunciaLaFase("vuelo.abandonandoSinTorre")).toBe(true);
    expect(anunciaLaFase("vuelo.enVueloDestino")).toBe(true);
    expect(anunciaLaFase("vuelo.rapido")).toBe(false);
    expect(cuantoAguanta("vuelo.rapido")).toBe(CADUCA);
  });
});

/**
 * **La tarjeta del tractor, como la de la fase** (H214). Va en vez de la de la
 * fase con el tractor enganchado y su voz se pide igual, pero tenía los cuatro
 * segundos de un aviso. Llegando a la GA 2 con el JAZ 20 (Tenerife Norte,
 * Guyrami, ×3): «vuelo.remolqueDeEspaldas · hablaba
 * torre.canario.clearedTakeoff · esperó 4 s · aguantaba 4 s», detrás del
 * despegue de otro avión. Ver `esLaTarjetaDelTractor`.
 */
describe("la tarjeta del tractor se cuenta aunque la torre hable antes (H214)", () => {
  it("al llegar a la GA 2, «nos mete de espaldas» espera detrás del despegue de otro y suena", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("baja", frase("otro"), "torre.canario.clearedTakeoff@ec-hhn");
    b.pedir("normal", frase("espaldas"), "vuelo.remolqueDeEspaldas");
    // El despegue del otro dura más de lo que aguanta un aviso, y quien juega ya ha tocado el tractor: la clave sigue.
    reloj += 2 * CADUCA;
    b.retirar((c) => yaNoVaLaTarjetaDelTractor(c, "vuelo.remolqueDeEspaldas"));
    reloj += CADUCA;
    acabar["otro"]!();
    expect(dicho).toEqual(["otro", "espaldas"]);
    expect(b.caducadas).toEqual([]);
  });

  it("y la retira el cambio de tarjeta, no un reloj: la baliza puesta y los motores en marcha", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("destino"), "torre.canario.destino@ec-jaz");
    b.pedir("normal", frase("baliza"), "vuelo.remolqueBaliza");
    reloj += 2 * CADUCA;
    // Se prende la baliza: la tarjeta pasa a pedir el tractor. Lo que hace `retirarLaVozDelTractorQueYaNoSeVe`, y el anuncio.
    b.retirar((c) => yaNoVaLaTarjetaDelTractor(c, "vuelo.remolque"));
    b.retirar((c) => anunciaLaFase(c) && c !== "vuelo.remolque");
    b.pedir("normal", frase("pedi"), "vuelo.remolque");
    reloj += 2 * CADUCA;
    acabar["destino"]!();
    expect(dicho).toEqual(["destino", "pedi"]);
    expect(b.descartadas.some((d) => d.endsWith("vuelo.remolqueBaliza: ya no es verdad"))).toBe(true);
    acabar["pedi"]!();
    reloj += 60_000;

    // Empujando, «arrancá los motores» detrás de la ruta; y con los motores en marcha, la fase callada, ya no va ninguna.
    b.pedir("mando", frase("ruta"), "torre.canario.clearedTo@ec-jaz");
    b.pedir("normal", frase("arranca"), "vuelo.remolqueArranca");
    reloj += 3 * CADUCA;
    b.retirar((c) => yaNoVaLaTarjetaDelTractor(c, null));
    acabar["ruta"]!();
    expect(dicho).toEqual(["destino", "pedi", "ruta"]);
    expect(b.descartadas.some((d) => d.endsWith("vuelo.remolqueArranca: ya no es verdad"))).toBe(true);
    expect(b.caducadas).toEqual([]);
  });

  it("y son las cinco del tractor; lo que cuenta el pasador es de un instante", () => {
    for (const clave of [
      "vuelo.remolqueBaliza",
      "vuelo.remolque",
      "vuelo.remolqueArranca",
      "vuelo.remolqueHaciaDelante",
      "vuelo.remolqueDeEspaldas",
    ]) {
      expect(esLaTarjetaDelTractor(clave), clave).toBe(true);
      expect(anunciaLaFase(clave), clave).toBe(true);
      expect(cuantoAguanta(clave), clave).toBe(Infinity);
      expect(yaNoVaLaTarjetaDelTractor(clave, clave), clave).toBe(false);
      expect(yaNoVaLaTarjetaDelTractor(clave, null), clave).toBe(true);
    }
    expect(esLaTarjetaDelTractor("vuelo.remolqueSuelta")).toBe(false);
    expect(cuantoAguanta("vuelo.remolqueSuelta")).toBe(CADUCA);
    expect(esLaTarjetaDelTractor("vuelo.tractorALaRaya")).toBe(false);
    // La de la fase no la retira la regla del tractor: eso lo hace el anuncio de la fase siguiente.
    expect(yaNoVaLaTarjetaDelTractor("vuelo.estacionado", null)).toBe(false);
  });
});

/*
 * ── Lo que cierra el vuelo ────────────────────────────────────────────────
 *
 * Llegando a Gando con el JAZ 90, en el banco del vuelo entero: la
 * tripulación daba la bienvenida mientras el avión llegaba al puesto, y las
 * cuatro señas del señalero —alto, frenos, calzos, cortar— pedían cada una su
 * frase. Con la cola llena se caía lo que llegaba: «senalero.calzos»,
 * «vuelo.cortaMotores» y «vuelo.apagado: no cabía en la cola». Ver
 * `cierraElVuelo` en `turnos.ts`.
 */
describe("lo que cierra el vuelo no se pierde", () => {
  /** La llegada al puesto tal como se pidió en el banco, con la tripulación hablando. */
  function llegandoAlPuesto() {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("baja", frase("tripulación"), "tripulacion.canario.llegada@bienvenidos");
    for (const c of [
      "vuelo.alto",
      "senalero.alto",
      "senalero.frenos",
      "vuelo.alPuestoConFlaps",
      "senalero.calzos",
      "vuelo.cortaMotores",
      "vuelo.apagado",
    ])
      b.pedir("normal", frase(c), c);
    return { b, dicho, acabar };
  }

  it("no se cae de una cola llena: la cola crece", () => {
    const { b } = llegandoAlPuesto();
    expect(b.descartadas).toEqual([]);
    expect(b.cuantasEsperan).toBe(7);
    expect(b.espera("vuelo.apagado")).toBe(true);
  });

  it("y no caduca con el reloj: lo que se queda viejo lo retira quien lo sabe", () => {
    const { b, dicho, acabar } = llegandoAlPuesto();
    reloj += 3 * CADUCA_LA_ORDEN;
    // Cada seña retira la de antes, y el motor apagado lo que pedía llegar y apagar.
    b.retirar((c) => cuentaLaSena(c));
    b.retirar((c) => caducaAlApagar(c));
    acabar["tripulación"]!();
    while (b.ocupada) acabar[dicho.at(-1)!]!();
    // Lo que queda es lo que sigue siendo verdad, y el vuelo termina dicho.
    expect(dicho).toEqual(["tripulación", "vuelo.alPuestoConFlaps", "vuelo.apagado"]);
    expect(b.descartadas.map(sinHora).filter((d) => !d.endsWith("ya no es verdad"))).toEqual(
      [],
    );
  });

  it("y la seña siguiente retira lo que contaba la de antes, no lo que suena", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("pará acá"), "vuelo.alto");
    b.pedir("normal", frase("alto"), "senalero.alto");
    b.pedir("normal", frase("frenos"), "senalero.frenos");
    // Llegan los calzos: lo del alto y lo de los frenos ya no es lo que se ve.
    b.retirar((c) => cuentaLaSena(c));
    b.pedir("normal", frase("calzos"), "senalero.calzos");
    acabar["pará acá"]!();
    expect(dicho).toEqual(["pará acá", "calzos"]);
  });

  it("y las gafas, que se ganan una vez, esperan detrás de la cabina y se dicen", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("frenos de tierra"), "vuelo.salenLosFrenosDeTierra");
    b.pedir("normal", frase("gafas"), "gafas.ganadas");
    // Seis segundos de cabina: con el reloj de un aviso, caducaban.
    reloj += 6100;
    acabar["frenos de tierra"]!();
    expect(dicho).toEqual(["frenos de tierra", "gafas"]);
  });

  it("ni la barre un aviso urgente", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("hablando"), "hablando");
    b.pedir("normal", frase("bien"), "ejercicio.bien");
    b.pedir("urgente", frase("terreno"), "vuelo.terrenoSube");
    acabar["terreno"]!();
    expect(dicho).toEqual(["hablando", "terreno", "bien"]);
  });

  it("y lo que explica un mando cede ante él, aunque se pidiera antes", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("hablando"), "hablando");
    b.pedir("normal", frase("pedales"), "tutor.pedales");
    b.pedir("normal", frase("terminado"), "vuelo.apagado");
    acabar["hablando"]!();
    expect(dicho).toEqual(["hablando", "terminado"]);
    acabar["terminado"]!();
    expect(dicho).toEqual(["hablando", "terminado", "pedales"]);
  });

  it("y con la cola llena, de lo de la instructora, lo primero que se cae es eso", () => {
    const b = boca();
    const { frase } = coro();
    b.pedir("normal", frase("hablando"), "hablando");
    b.pedir("normal", frase("pedales"), "tutor.pedales");
    for (const c of ["vuelo.aPlataforma", "vuelo.raya", "vuelo.despacio", "vuelo.rodando"])
      b.pedir("normal", frase(c), c);
    // Se cae la explicación, no lo que acaba de pasar.
    expect(b.descartadas.map(sinHora)).toEqual(["tutor.pedales: no cabía en la cola"]);
    expect(b.espera("vuelo.rodando")).toBe(true);
  });

  it("las claves: el puesto, el señalero, la lista y el «bien hecho»; no un aviso cualquiera", () => {
    for (const c of [
      "vuelo.apagado",
      "vuelo.enPuesto",
      "vuelo.cortaMotores",
      "vuelo.alto",
      "senalero.calzos",
      "vuelo.flapsArribaAlSalir",
      "vuelo.despues.luces",
      "vuelo.despuesDelAterrizaje",
      "vuelo.alPuestoConFlaps",
      "ejercicio.bien",
      "ejercicio.bienDespresurizacion",
      "ejercicio.bomberosUno",
      "gafas.ganadas",
      // El «bien» de cualquier ejercicio, también los que no estaban en la lista (ADR 0033, H67).
      "ejercicio.carga.bien",
      "ejercicio.autorrotacion.bien",
      "ejercicio.tormenta.bienCerca",
      "ejercicio.morro.bien",
      "ejercicio.reventon.bien",
      "ejercicio.reventon.bienParado",
      "ejercicio.rueda.bien",
      "ejercicio.rueda.bienFuera",
      "ejercicio.ave.bien",
      "ejercicio.ave.bienParado",
      "ejercicio.paradoTrasV1Cuatro",
    ])
      expect(cierraElVuelo(c), c).toBe(true);
    for (const c of [
      "vuelo.despacio",
      "vuelo.rapido",
      "tutor.pedales",
      "ejercicio.paramos",
      "ejercicio.cortar",
      "ejercicio.carga.despacio",
      "ejercicio.morro.tampoco",
      "ejercicio.reventon.toma",
      "ejercicio.ave.aguanta",
    ])
      expect(cierraElVuelo(c), c).toBe(false);
    expect(cuantoAguanta("senalero.calzos")).toBe(Infinity);
    expect(cuantoAguanta("vuelo.cortaMotores")).toBe(Infinity);
    // Al apagar se retira lo que pedía apagar; lo que enseña de los flaps se queda.
    expect(caducaAlApagar("vuelo.cortaMotores")).toBe(true);
    expect(caducaAlApagar("vuelo.despues.transpondedor")).toBe(true);
    expect(caducaAlApagar("vuelo.alPuestoConFlaps")).toBe(false);
    expect(caducaAlApagar("vuelo.apagado")).toBe(false);
  });
});

/*
 * ── El PIREP ──────────────────────────────────────────────────────────────
 *
 * De Los Rodeos a Gando con el JAZ 90, medido con lo que pedía la boca: el
 * PIREP del otro avión llegó con la torre hablando y otra orden suya en la
 * cola, y a los 8,8 s «otro.pirep.moderada: caducó esperando»; la comandante
 * anunció sola un aviso «de un avión que va adelante» que nadie había oído.
 * Ver `cuentaElPirep`.
 */
describe("el PIREP aguanta lo que una orden", () => {
  const PIREP = "otro.pirep.moderada@fonetico.echo-fonetico.charlie-altura.nivel cifra.1 cifra.8 cifra.0";

  it("espera detrás de la torre, y suena antes que la comandante", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("climb"), "torre.canario.climbTo@yo");
    b.pedir("mando", frase("subir"), "torre.canario.subir@yo");
    b.pedir("normal", frase("pirep"), PIREP);
    b.pedir("baja", frase("comandante"), "comandante.turbulencia.pirep");
    reloj += 4400;
    acabar["climb"]!();
    reloj += 4400;
    acabar["subir"]!();
    expect(dicho).toEqual(["climb", "subir", "pirep"]);
    acabar["pirep"]!();
    expect(dicho.at(-1)).toBe("comandante");
    expect(b.descartadas).toEqual([]);
  });

  it("los tres que lo cuentan: el otro avión, la torre y la instructora", () => {
    expect(cuantoAguanta(PIREP)).toBe(CADUCA_LA_ORDEN);
    expect(cuantoAguanta("torre.canario.pirep.fuerte@yo")).toBe(CADUCA_LA_ORDEN);
    expect(cuantoAguanta("vuelo.pirep")).toBe(CADUCA_LA_ORDEN);
    expect(cuentaElPirep("otro.pirep.ligeraX")).toBe(false);
    expect(cuentaElPirep("vuelo.pirepX")).toBe(false);
    // Y un aviso de paso sigue con su reloj corto.
    expect(cuantoAguanta("otro.final@c-a")).toBe(CADUCA);
  });
});

/*
 * **Lo que explica la instructora vale mientras sea verdad** (H201). La
 * explicación del «autopilot disconnect» se pide al acabar la máquina, en la
 * final, con la torre dando la pista y su viento: en cinco vuelos de la semana
 * «vuelo.pilotoSuelto: caducó esperando». Y los pedales, a los 6,2 s en todos
 * los del JAZ 20 de Tenerife Norte, detrás de la matrícula.
 */
describe("lo que explica la instructora espera mientras sea verdad", () => {
  /** En el aire, con el automático suelto y el consejo pendiente. */
  const enElAire: LoQuePasa = {
    enTierra: false,
    automatico: false,
    gasDelAvion: false,
    fase: "final",
    consejoPendiente: true,
  };

  it("la explicación del automático espera detrás de la torre, y se oye", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("cleared"), "torre.canario.clearedLand@yo");
    b.pedir("mando", frase("suelto"), "vuelo.pilotoSuelto");
    b.pedir("mando", frase("consejo"), "vuelo.consejo.narizAbajoMarca");
    // El «cleared to land» con su viento dura más que lo que aguantaba un aviso.
    reloj += 2.5 * CADUCA;
    acabar["cleared"]!();
    expect(dicho).toEqual(["cleared", "suelto"]);
    acabar["suelto"]!();
    expect(dicho).toEqual(["cleared", "suelto", "consejo"]);
    expect(b.caducadas).toEqual([]);
  });

  it("y el anuncio de la bajada, detrás de lo que se cuenta al empezar a bajar", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("qnh"), "vuelo.radio.bajadaConQnh");
    b.pedir(
      "baja",
      frase("bajada"),
      "comandante.descenso@comandante.descenso.hacia.fuerteventura-comandante.minutos.15",
    );
    // Lo que esperó en Fuerteventura a ×4 detrás del QNH, el paso de bajar y la cota.
    reloj += 35000;
    acabar["qnh"]!();
    expect(dicho).toEqual(["qnh", "bajada"]);
    expect(b.caducadas).toEqual([]);
    expect(cuantoAguanta("comandante.descenso~2")).toBe(Infinity);
    // Los demás anuncios siguen con su reloj.
    expect(cuantoAguanta("comandante.crucero")).toBe(CADUCA_LA_MEGAFONIA);
  });

  it("y los pedales, detrás de la matrícula", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("matricula"), "vuelo.nuestroAvion@zp");
    b.pedir("normal", frase("pedales"), "tutor.pedales");
    reloj += 6200;
    acabar["matricula"]!();
    expect(dicho).toEqual(["matricula", "pedales"]);
  });

  it("y deja de esperar cuando deja de ser verdad, con su motivo", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("cleared"), "torre.canario.clearedLand@yo");
    b.pedir("mando", frase("suelto"), "vuelo.pilotoSuelto");
    b.pedir("normal", frase("gas"), "vuelo.paso.gasTuyo");
    b.pedir("mando", frase("consejo"), "vuelo.consejo.narizAbajoMarca");
    // Se vuelve a poner el automático y el consejo ya se arregló.
    b.retirar((c) => yaNoEsVerdad(c, { ...enElAire, automatico: true, consejoPendiente: false }));
    expect(b.descartadas.map(sinHora)).toEqual([
      "vuelo.consejo.narizAbajoMarca: ya no es verdad",
      "vuelo.pilotoSuelto: ya no es verdad",
    ]);
    // Y al tocar tierra, el gas que era tuyo.
    b.retirar((c) => yaNoEsVerdad(c, { ...enElAire, enTierra: true }));
    reloj += 3 * CADUCA;
    acabar["cleared"]!();
    expect(dicho).toEqual(["cleared"]);
    expect(b.caducadas).toEqual([]);
  });

  it("y lo que es de un instante sigue con su reloj, y queda apuntado detrás de quién", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("cleared"), "torre.canario.clearedLand@yo");
    b.pedir("baja", frase("eso es"), "vuelo.corregido");
    reloj += 2 * CADUCA;
    acabar["cleared"]!();
    expect(dicho).toEqual(["cleared"]);
    expect(b.caducadas).toHaveLength(1);
    expect(b.caducadas[0]).toMatchObject({
      clave: "vuelo.corregido",
      hablaba: "torre.canario.clearedLand@yo",
      espero: 8,
      aguantaba: CADUCA,
    });
  });

  it("cada una con quién la retira", () => {
    const aire = (s: Partial<LoQuePasa>) => ({ ...enElAire, ...s });
    // Los pedales son de tierra.
    expect(yaNoEsVerdad("tutor.pedales", aire({ enTierra: true }))).toBe(false);
    expect(yaNoEsVerdad("tutor.pedales", aire({}))).toBe(true);
    // El relevo, solo el siguiente, también en tierra.
    expect(yaNoEsVerdad("vuelo.radio.comCambiada", aire({ enTierra: true }))).toBe(false);
    expect(yaNoEsVerdad("vuelo.radio.comCambiada", aire({ suceso: "relevo" }))).toBe(true);
    // La subida: una altura nueva, el paso de bajar, la final o tocar.
    const subida = aire({ fase: "en-vuelo" });
    expect(yaNoEsVerdad("vuelo.alturaDeLaTorreYMarca@vuelo.paso.velocidad.260", subida)).toBe(false);
    expect(yaNoEsVerdad("vuelo.alturaDeLaTorreYMarca", { ...subida, suceso: "otraAltura" })).toBe(true);
    expect(yaNoEsVerdad("vuelo.otraAlturaDeLaTorre", { ...subida, suceso: "bajar" })).toBe(true);
    expect(yaNoEsVerdad("vuelo.alturaDeLaTorreRaya", aire({}))).toBe(true);
    // El gas que es tuyo, hasta que vuelve al avión o la frustrada.
    expect(yaNoEsVerdad("vuelo.paso.gasTuyo", aire({}))).toBe(false);
    expect(yaNoEsVerdad("vuelo.paso.gasTuyo.sinVer", aire({ gasDelAvion: true }))).toBe(true);
    expect(yaNoEsVerdad("vuelo.paso.gasTuyo", aire({ suceso: "frustrada" }))).toBe(true);
    // El inicio de la aproximación, hasta la final.
    expect(yaNoEsVerdad("vuelo.inicioDeLaAproximacion", subida)).toBe(false);
    expect(yaNoEsVerdad("vuelo.inicioDeLaAproximacion", aire({}))).toBe(true);
    // El automático para aterrizar, también al irse al aire; el que se soltó, no.
    expect(yaNoEsVerdad("vuelo.automaticoParaAterrizar", aire({ suceso: "frustrada" }))).toBe(true);
    expect(yaNoEsVerdad("vuelo.pilotoSuelto", aire({ suceso: "frustrada" }))).toBe(false);
    // Lo demás, ni las retira esto ni dejan de tener su reloj.
    expect(yaNoEsVerdad("vuelo.corregido", aire({ enTierra: true }))).toBe(false);
    for (const clave of ["vuelo.corregido", "vuelo.pediFlaps", "tutor.slow", "vuelo.rapido"])
      expect(cuantoAguanta(clave), clave).toBe(CADUCA);
    for (const clave of [
      "vuelo.pilotoSuelto",
      "vuelo.automaticoParaAterrizar",
      "tutor.pedales",
      "vuelo.consejo.narizAbajoPapi",
      "vuelo.radio.bajadaConQnh",
      "vuelo.altitudDeTransicion",
    ])
      expect(cuantoAguanta(clave), clave).toBe(Infinity);
  });
});

describe("la colación de quien vuela va detrás de lo que colaciona (H203)", () => {
  /*
   * Las claves como las pide el juego: la de la torre con su habla delante y
   * las dos con su relleno, que es como llegan a la boca. Ver `turnoDe` en
   * `audio/instructor-grabado.ts`.
   */
  const RELEVO = "torre.canario.relevo@zp-torre.canario.solo.contactTma-cifra.1 cifra.2 cifra.9";
  const COLACION = "piloto.colacion@cifra.1 cifra.2 cifra.9-zp";
  const DESTINO = "torre.canario.destino@zp-destino.fuerteventura";
  const CLEARED_TO = "torre.canario.clearedTo@zp-destino.fuerteventura-squawk";
  const COLACION_DE_LA_RUTA = "piloto.colacionAutorizacion@destino.fuerteventura-squawk-zp";
  const DESCEND = "torre.canario.descendTo@zp-altura-qnh";
  const COLACION_DE_BAJADA = "piloto.colacionBajada@altura-qnh-zp";
  const APPROACH = "torre.canario.clearedApproach@zp-rnp-runway";
  const COLACION_DE_APROXIMACION = "piloto.colacionAproximacion@rnp-runway-zp";

  const enElAire: LoQuePasa = {
    enTierra: false,
    automatico: true,
    gasDelAvion: true,
    fase: "en-vuelo",
    consejoPendiente: false,
  };

  it("la del relevo espera a que la torre acabe, aunque dure más que un aviso, y suena", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("relevo"), RELEVO);
    b.pedir("mando", frase("colacion"), COLACION);
    // Lo que duró el relevo en Fuerteventura a ×4, de su inicio a la frase siguiente.
    reloj += 7800;
    acabar["relevo"]!();
    expect(dicho).toEqual(["relevo", "colacion"]);
    expect(b.caducadas).toEqual([]);
  });

  it("la de la ruta, detrás de la matrícula, del destino y de la ruta con su código", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("matricula"), "vuelo.nuestroAvion@zp");
    b.pedir("mando", frase("destino"), DESTINO);
    b.pedir("mando", frase("clearedTo"), CLEARED_TO);
    b.pedir("mando", frase("colacion"), COLACION_DE_LA_RUTA);
    reloj += 3000;
    acabar["matricula"]!();
    reloj += 5500;
    acabar["destino"]!();
    reloj += 8100;
    acabar["clearedTo"]!();
    expect(dicho).toEqual(["matricula", "destino", "clearedTo", "colacion"]);
    expect(b.caducadas).toEqual([]);
  });

  /*
   * Con las colaciones sonando, el «climb to» de la torre caducó en los dos
   * bancos de Fuerteventura a ×4: 14,1 s de los 12 de una orden, detrás de la
   * explicación del relevo y de su «suba a…». La altura que da la torre vale
   * hasta que da otra, se empieza a bajar o se entra en final.
   */
  it("y la altura que da la torre, detrás del relevo, espera mientras valga", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    const CLIMB = "torre.canario.climbTo@fonetico.zulu-altura.nivel cifra.1 cifra.5 cifra.0";
    b.pedir("normal", frase("relevo"), "vuelo.radio.comCambiada");
    b.pedir("mando", frase("suba"), "torre.canario.subir@fonetico.zulu");
    b.pedir("mando", frase("climb"), CLIMB);
    reloj += 7000;
    acabar["relevo"]!();
    reloj += 7100;
    acabar["suba"]!();
    expect(dicho).toEqual(["relevo", "suba", "climb"]);
    expect(b.caducadas).toEqual([]);
    expect(cuantoAguanta(CLIMB, "mando")).toBe(Infinity);
    expect(cuantoAguanta("torre.subir@x", "mando")).toBe(Infinity);
    // Y la retira la altura siguiente, empezar a bajar o la final; no un reloj.
    const aire: LoQuePasa = { ...enElAire, fase: "en-vuelo" };
    expect(yaNoEsVerdad(CLIMB, aire)).toBe(false);
    expect(yaNoEsVerdad(CLIMB, { ...aire, suceso: "otraAltura" })).toBe(true);
    expect(yaNoEsVerdad(CLIMB, { ...aire, suceso: "bajar" })).toBe(true);
    expect(yaNoEsVerdad(CLIMB, { ...aire, fase: "final" })).toBe(true);
    // Y el relevo, desde la H205: ver `teLoDaEnVuelo` en `audio/torre.ts`.
    expect(cuantoAguanta("torre.canario.relevo@x", "mando")).toBe(Infinity);
  });

  /*
   * Y el anuncio que tiene su momento espera lo que dure, como su llamada: el
   * «prepárense para aterrizar» de la comandante se cayó a los 30,2 s detrás
   * del segundo relevo y su colación (H203, Fuerteventura a ×4).
   */
  it("y el «prepárense para aterrizar», mientras se vuela hacia el campo", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("relevo"), "torre.canario.relevo@x");
    b.pedir("baja", frase("cinturones"), "comandante.cinturones");
    reloj += CADUCA_LA_MEGAFONIA + 200;
    acabar["relevo"]!();
    expect(dicho).toEqual(["relevo", "cinturones"]);
    for (const c of ["comandante.cinturones", "comandante.aproximacion", "tripulacion.canario.cinturones"]) {
      expect(cuantoAguanta(c, "baja")).toBe(Infinity);
      expect(seLePasoElMomento(c, "en-vuelo")).toBe(false);
      expect(seLePasoElMomento(c, "final")).toBe(true);
    }
    // Lo que no tiene momento sigue con sus treinta segundos.
    expect(cuantoAguanta("comandante.crucero", "baja")).toBe(CADUCA_LA_MEGAFONIA);
    expect(cuantoAguanta("comandante.turbulencia", "baja")).toBe(CADUCA_LA_MEGAFONIA);
  });

  it("y la bienvenida, detrás de la ruta y su colación, espera hasta despegar y se dice", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    const BIENVENIDA = "comandante.bienvenidaConPlan@comandante.bienvenida.detalle.fuerteventura";
    b.pedir("normal", frase("matricula"), "vuelo.nuestroAvion@zp");
    b.pedir("baja", frase("bienvenida"), BIENVENIDA);
    b.pedir("mando", frase("destino"), DESTINO);
    b.pedir("mando", frase("clearedTo"), CLEARED_TO);
    b.pedir("mando", frase("colacion"), COLACION_DE_LA_RUTA);
    // Lo que esperó en Fuerteventura a ×4, más que los treinta segundos de un anuncio.
    reloj += 3600;
    acabar["matricula"]!();
    reloj += 5600;
    acabar["destino"]!();
    reloj += 8000;
    acabar["clearedTo"]!();
    // Con la colación sonando se empieza a rodar.
    b.pedir("normal", frase("rodando"), "vuelo.rodando");
    reloj += 8900;
    acabar["colacion"]!();
    reloj += 8500;
    acabar["rodando"]!();
    expect(dicho).toEqual(["matricula", "destino", "clearedTo", "colacion", "rodando", "bienvenida"]);
    expect(b.caducadas).toEqual([]);
    expect(cuantoAguanta(BIENVENIDA, "baja")).toBe(Infinity);
    // Y la retira que se le pase el momento, no un reloj: al despegar ya no se dice.
    expect(seLePasoElMomento(BIENVENIDA, "rodando")).toBe(false);
    expect(seLePasoElMomento(BIENVENIDA, "despegando")).toBe(true);
    // Los demás anuncios siguen con su reloj.
    expect(cuantoAguanta("comandante.crucero", "baja")).toBe(CADUCA_LA_MEGAFONIA);
  });

  it("y no se adelanta a la torre que espera su grabación", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    let grabada = false;
    b.pedir("normal", frase("porque"), "vuelo.porque.esterilConCifras");
    b.pedir("mando", frase("approach"), APPROACH, { lista: () => grabada });
    b.pedir("mando", frase("colacion"), COLACION_DE_APROXIMACION);
    b.pedir("baja", frase("charla"), "otro.buenosDias@x");
    // Menos de lo que aguanta la charla, que tiene el reloj de un aviso.
    reloj += 2000;
    acabar["porque"]!();
    // La colación ya podía sonar y la torre todavía no: habla quien sigue.
    expect(dicho).toEqual(["porque", "charla"]);
    grabada = true;
    reloj += 3000;
    acabar["charla"]!();
    expect(dicho).toEqual(["porque", "charla", "approach"]);
    reloj += 9100;
    acabar["approach"]!();
    expect(dicho).toEqual(["porque", "charla", "approach", "colacion"]);
  });

  it("y no echa a nadie de la cola", () => {
    const b = boca();
    const { frase } = coro();
    b.pedir("normal", frase("habla"), "vuelo.algo");
    for (const k of ["vuelo.a", "vuelo.b", "vuelo.c"]) b.pedir("normal", frase(k), k);
    b.pedir("mando", frase("descend"), DESCEND);
    b.pedir("mando", frase("colacion"), COLACION_DE_BAJADA);
    expect(b.descartadas).toEqual([]);
    expect(b.cuantasEsperan).toBe(5);
  });

  it("se cae con lo que colaciona, y sin ello no se pide", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("habla"), "vuelo.algo");
    b.pedir("mando", frase("descend"), DESCEND);
    b.pedir("mando", frase("colacion"), COLACION_DE_BAJADA);
    b.retirar((c) => !!c?.startsWith("torre.canario.descendTo"));
    // La torre que no tiene con qué sonar, o que se repite, no llega a la cola.
    b.pedir("mando", frase("colacion"), COLACION);
    expect(b.descartadas.map(sinHora)).toEqual([
      `${DESCEND}: ya no es verdad`,
      `${COLACION_DE_BAJADA}: no sonó lo que colaciona (ya no es verdad)`,
      `${COLACION}: no sonó lo que colaciona`,
    ]);
    acabar["habla"]!();
    expect(dicho).toEqual(["habla"]);
  });

  /*
   * Desde la H205 un urgente tampoco barre la bajada de la torre, que es un
   * permiso como la lámpara (`teLoDaEnVuelo` en `audio/torre.ts`): las dos
   * esperan y suenan, cada colación detrás de lo suyo.
   */
  it("y un aviso urgente no la barre, ni a la torre que colaciona", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("relevo"), RELEVO);
    b.pedir("mando", frase("colacion"), COLACION);
    b.pedir("mando", frase("descend"), DESCEND);
    b.pedir("mando", frase("colacionBajada"), COLACION_DE_BAJADA);
    b.pedir("urgente", frase("terrain"), "tutor.terrain");
    expect(b.descartadas).toEqual([]);
    acabar["terrain"]!();
    acabar["colacion"]!();
    acabar["descend"]!();
    expect(dicho).toEqual(["relevo", "terrain", "colacion", "descend", "colacionBajada"]);
  });

  it("y deja de esperar cuando deja de ser verdad, con su motivo", () => {
    const aire = (s: Partial<LoQuePasa>) => ({ ...enElAire, ...s });
    // La del relevo, hasta el siguiente, también en tierra.
    expect(yaNoEsVerdad(COLACION, aire({ enTierra: true }))).toBe(false);
    expect(yaNoEsVerdad(COLACION, aire({ fase: "final" }))).toBe(false);
    expect(yaNoEsVerdad(COLACION, aire({ suceso: "relevo" }))).toBe(true);
    // La de la ruta, hasta irse al aire.
    expect(yaNoEsVerdad(COLACION_DE_LA_RUTA, aire({ enTierra: true }))).toBe(false);
    expect(yaNoEsVerdad(COLACION_DE_LA_RUTA, aire({}))).toBe(true);
    // La de la bajada y la de la aproximación, hasta tocar o la frustrada.
    for (const c of [COLACION_DE_BAJADA, COLACION_DE_APROXIMACION]) {
      expect(yaNoEsVerdad(c, aire({})), c).toBe(false);
      expect(yaNoEsVerdad(c, aire({ suceso: "relevo" })), c).toBe(false);
      expect(yaNoEsVerdad(c, aire({ enTierra: true })), c).toBe(true);
      expect(yaNoEsVerdad(c, aire({ suceso: "frustrada" })), c).toBe(true);
    }
    // Y ninguna con reloj.
    for (const c of [COLACION, COLACION_DE_LA_RUTA, COLACION_DE_BAJADA, COLACION_DE_APROXIMACION])
      expect(cuantoAguanta(c, "mando"), c).toBe(Infinity);

    // En la boca: al tocar, la de la bajada que esperaba detrás de un urgente.
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("descend"), DESCEND);
    b.pedir("mando", frase("colacion"), COLACION_DE_BAJADA);
    b.pedir("urgente", frase("terrain"), "tutor.terrain");
    b.retirar((c) => yaNoEsVerdad(c, aire({ enTierra: true })));
    acabar["terrain"]!();
    expect(dicho).toEqual(["descend", "terrain"]);
    expect(b.descartadas.map(sinHora)).toEqual([`${COLACION_DE_BAJADA}: ya no es verdad`]);
  });

  it("y la torre que da otra de su clase deja atrás la que esperaba", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("habla"), "vuelo.algo");
    b.pedir("mando", frase("approach"), APPROACH);
    b.pedir("mando", frase("colacion"), COLACION_DE_APROXIMACION);
    const otra = "torre.canario.clearedApproach@zp-ils-runway";
    b.pedir("mando", frase("otra"), otra);
    b.pedir("mando", frase("colacionOtra"), "piloto.colacionAproximacion@ils-runway-zp");
    // Y desde la H205 la vieja tampoco suena: ver `claseEnVuelo` en `audio/torre.ts`.
    expect(b.descartadas.map(sinHora)).toEqual([
      `${APPROACH}: ya no es verdad`,
      `${COLACION_DE_APROXIMACION}: no sonó lo que colaciona (ya no es verdad)`,
    ]);
    acabar["habla"]!();
    acabar["otra"]!();
    expect(dicho).toEqual(["habla", "otra", "colacionOtra"]);
  });

  it("cada colación contesta a lo suyo, en todas las formas de decir el relevo", () => {
    expect(colacionaA(COLACION_DE_LA_RUTA, CLEARED_TO)).toBe(true);
    expect(colacionaA(COLACION_DE_LA_RUTA, "torre.clearedTo")).toBe(true);
    expect(colacionaA(COLACION_DE_LA_RUTA, DESTINO)).toBe(false);
    expect(colacionaA(COLACION_DE_BAJADA, DESCEND)).toBe(true);
    expect(colacionaA(COLACION_DE_APROXIMACION, APPROACH)).toBe(true);
    expect(colacionaA(COLACION_DE_APROXIMACION, DESCEND)).toBe(false);
    expect(colacionaA(COLACION, "torre.canario.clearedLand@zp")).toBe(false);
    expect(colacionaA("vuelo.radio.comCambiada", RELEVO)).toBe(false);
    const dependencias: Dependencia[] = ["tierra", "torre", "salida", "tma", "control", "aproximacion"];
    const formas = new Set<string>();
    for (const ahora of dependencias)
      for (const aqui of [null, "gcrr", "gcfv", "gcxo", "gcts", "gchi", "sgas", "sgpi"])
        for (const habla of ["paraguayo", "canario"] as const)
          for (const { clave, relleno } of comoSeDiceElRelevo(ahora, aqui, habla, { c1: "fonetico.zulu" })) {
            formas.add(clave);
            expect(colacionaA(COLACION, turnoDe(clave, relleno)), clave).toBe(true);
          }
    // Que la prueba mire las tres formas: con su distintivo, la pieza de siempre y la ya grabada.
    expect([...formas].some((k) => /\.relevo$/.test(k))).toBe(true);
    expect([...formas].some((k) => /\.contactTower$/.test(k))).toBe(true);
    expect([...formas].some((k) => /\.contactTma$/.test(k))).toBe(true);
    expect(esUnaColacion(COLACION)).toBe(true);
    expect(esUnaColacion("piloto.solo.decimal")).toBe(false);
  });
});

describe("lo que la torre te da en vuelo no se pierde esperando turno (H205)", () => {
  /*
   * Las claves como las pide el juego, con su habla y su relleno. Ver `turnoDe`
   * en `audio/instructor-grabado.ts`.
   */
  const DESCEND = "torre.canario.descendTo@zp-altura.miles.2 altura.cientos.5-reglaje.qnh";
  const COLACION_DE_BAJADA = "piloto.colacionBajada@altura.miles.2 altura.cientos.5-reglaje.qnh-zp";
  const QNH = "vuelo.radio.bajadaConQnh";
  const APPROACH = "torre.canario.clearedApproach@zp-rnp-runway";
  const RELEVO = "torre.canario.relevo@zp-torre.canario.solo.contactTma-cifra.1 cifra.2 cifra.9";
  const CONTACT = "torre.contactTower@zp";
  const CLIMB = "torre.canario.climbTo@zp-altura.nivel cifra.1 cifra.5 cifra.0";
  const sinH = (d: string | undefined) => String(d).replace(/^[\d.]+s /, "").replace(/@[^:]*/, "");

  const enElAire: LoQuePasa = {
    enTierra: false,
    automatico: true,
    gasDelAvion: true,
    fase: "en-vuelo",
    consejoPendiente: false,
  };

  /*
   * Lo de la H201 a ×4, de Lanzarote a Fuerteventura con el JAZ 60, a los
   * 459,1 s: hablaba el porqué del ADS-B, y en el mismo fotograma se pidieron
   * la bajada de la torre con su colación, el QNH, el paso de bajar, la cota y
   * el anuncio de la bajada. Todo eso ya no se echaba de la cola menos la
   * torre: «torre.canario.descendTo: no cabía en la cola», con su colación, y
   * el QNH sonó a los siete segundos contando una bajada que no se oyó.
   */
  it("la bajada, con la cola llena de lo que ya no se echa, no se cae y suena delante de su explicación", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("adsb"), "vuelo.porque.adsbConCifras");
    b.pedir("mando", frase("descend"), DESCEND);
    b.pedir("mando", frase("colacion"), COLACION_DE_BAJADA);
    b.pedir("normal", frase("qnh"), QNH);
    b.pedir("normal", frase("bajar"), "vuelo.paso.bajarConAutomatico");
    b.pedir("normal", frase("cota"), "vuelo.paso.cotaAlMar");
    b.pedir("baja", frase("anuncio"), "comandante.descenso@comandante.descenso.hacia.fuerteventura");
    // Y que espere más que los doce segundos de una orden.
    reloj += 20000;
    acabar["adsb"]!();
    expect(dicho).toEqual(["adsb", "descend"]);
    reloj += 10400;
    acabar["descend"]!();
    reloj += SILENCIO;
    expect(dicho.at(-1)).toBe("colacion");
    reloj += 8000;
    acabar["colacion"]!();
    reloj += SILENCIO;
    expect(dicho.at(-1)).toBe("qnh");
    expect(b.descartadas.filter((d) => /descendTo|colacionBajada/.test(d))).toEqual([]);
    expect(b.caducadas).toEqual([]);
  });

  it("y la aproximación, el relevo y la altura esperan sin reloj, como la lámpara", () => {
    for (const k of [DESCEND, APPROACH, RELEVO, CONTACT, CLIMB, "torre.subir@zp"])
      expect(cuantoAguanta(k, "mando"), k).toBe(Infinity);
    // Lo informativo sigue con el reloj de una orden.
    expect(cuantoAguanta("torre.canario.pirep.ligera@zp", "mando")).toBe(CADUCA_LA_ORDEN);
  });

  it("lo que explica la instructora no suena mientras su autorización espera su voz", () => {
    const b = boca();
    const { dicho, frase } = coro();
    b.pedir("mando", frase("descend"), DESCEND, { lista: () => false });
    b.pedir("normal", frase("qnh"), QNH);
    expect(dicho).toEqual([]);
  });

  it("y si la autorización se retira, su explicación y su colación se caen con ella, con su motivo", () => {
    const b = boca();
    const { dicho, frase } = coro();
    b.pedir("normal", frase("otra"), "vuelo.porque.adsbConCifras");
    b.pedir("mando", frase("descend"), DESCEND);
    b.pedir("mando", frase("colacion"), COLACION_DE_BAJADA);
    b.pedir("normal", frase("qnh"), QNH);
    b.retirar((c) => yaNoEsVerdad(c, { ...enElAire, fase: "final" }));
    expect(dicho).toEqual(["otra"]);
    expect(b.descartadas.map(sinH)).toEqual([
      "torre.canario.descendTo: ya no es verdad",
      "piloto.colacionBajada: no sonó lo que colaciona (ya no es verdad)",
      "vuelo.radio.bajadaConQnh: no sonó lo que explica (ya no es verdad)",
    ]);
  });

  it("y la explicación de la altura y del relevo, detrás de su torre", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("antes"), "vuelo.aire.bolsa");
    b.pedir("mando", frase("relevo"), RELEVO);
    b.pedir("normal", frase("com"), "vuelo.radio.comCambiada");
    b.pedir("mando", frase("suba"), "torre.canario.subir@zp");
    b.pedir("mando", frase("climb"), CLIMB);
    b.pedir("normal", frase("altura"), "vuelo.otraAlturaDeLaTorre");
    for (const k of ["antes", "relevo", "suba", "climb", "com"]) {
      reloj += 7000;
      acabar[k]!();
      reloj += SILENCIO;
    }
    expect(dicho).toEqual(["antes", "relevo", "suba", "climb", "com", "altura"]);
    expect(b.caducadas).toEqual([]);
  });

  it("un aviso urgente no barre la bajada; y una bajada nueva deja atrás la que esperaba", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("normal", frase("antes"), "vuelo.aire.bolsa");
    b.pedir("mando", frase("descend"), DESCEND);
    b.pedir("urgente", frase("terrain"), "maquina.terrain");
    acabar["terrain"]!();
    reloj += SILENCIO;
    expect(dicho).toEqual(["antes", "terrain", "descend"]);

    const c = boca();
    const otro = coro();
    c.pedir("normal", otro.frase("antes"), "vuelo.aire.bolsa");
    c.pedir("mando", otro.frase("vieja"), DESCEND);
    c.pedir("mando", otro.frase("colacion"), COLACION_DE_BAJADA);
    c.pedir("mando", otro.frase("nueva"), "torre.canario.descendTo@zp-altura.miles.3-reglaje.qnh");
    otro.acabar["antes"]!();
    reloj += SILENCIO;
    expect(otro.dicho).toEqual(["antes", "nueva"]);
    expect(c.descartadas.map(sinH)).toEqual([
      "torre.canario.descendTo: ya no es verdad",
      "piloto.colacionBajada: no sonó lo que colaciona (ya no es verdad)",
    ]);
  });

  it("lo que retira cada una: el relevo siguiente; la bajada y la aproximación, la final, la frustrada o tocar", () => {
    for (const k of [RELEVO, CONTACT]) {
      expect(yaNoEsVerdad(k, enElAire), k).toBe(false);
      expect(yaNoEsVerdad(k, { ...enElAire, enTierra: true }), k).toBe(false);
      expect(yaNoEsVerdad(k, { ...enElAire, suceso: "relevo" }), k).toBe(true);
    }
    for (const k of [DESCEND, APPROACH]) {
      expect(yaNoEsVerdad(k, enElAire), k).toBe(false);
      expect(yaNoEsVerdad(k, { ...enElAire, suceso: "bajar" }), k).toBe(false);
      expect(yaNoEsVerdad(k, { ...enElAire, fase: "final" }), k).toBe(true);
      expect(yaNoEsVerdad(k, { ...enElAire, suceso: "frustrada" }), k).toBe(true);
      expect(yaNoEsVerdad(k, { ...enElAire, enTierra: true }), k).toBe(true);
    }
  });
});

/*
 * **Lo que dice quien pone la altitud, en su turno y mientras sea verdad**
 * (H236). Con las voces grabadas, el porqué de la instructora en Taguató va
 * detrás de las dos capas de la torre y de lo que ella cuenta de la altura con
 * su velocidad: unos veinte segundos. En ese rato la ventanilla late, y quien
 * la toca ya la comprobó: «tocá la ventanilla» sería contar el pasado.
 */
describe("lo que dice quien pone la altitud, en su turno (H236)", () => {
  const SUBIR = "torre.canario.subir@zp-torre.canario.solo.subir.6";
  const CLIMB = "torre.canario.climbTo@zp-altura.miles.6 altura.feet";
  const ALTURA = "vuelo.alturaDeLaTorreYMarca@vuelo.paso.velocidad.460";
  const PORQUE = "vuelo.cruce.comprobala";
  const ANUNCIO = "cabina.altitudSet@altura.altitude altura.miles.6";
  const sinH = (d: string | undefined) => String(d).replace(/^[\d.]+s /, "").replace(/@[^:]*/, "");
  const subiendo: LoQuePasa = {
    enTierra: false,
    automatico: true,
    gasDelAvion: true,
    fase: "subida",
    consejoPendiente: false,
    ventanillaPorComprobar: true,
  };

  /*
   * Con lo que duran sus tomas, ms, de los manifiestos de `data/voces`: el
   * JAZ 90 de Los Rodeos es ZP-ARI (zulu, papa, alfa, romeo, india: 2900 en la
   * torre de Canarias), «suba a seis mil pies» 1356, y «climb to» 720, «six
   * thousand» 884 y «feet» 855; abajo, la altura con su marca 7707 y «460
   * km/h» 2310. Cada frase empieza cuando acaba la anterior y su silencio.
   */
  const DURA: Record<string, number> = {
    suba: 2900 + 1356,
    climb: 2900 + 720 + 884 + 855,
    altura: 7707 + 2310,
    anuncio: 742 + 1067 + 657,
    porque: 7607,
    // Y lo de antes, en la medida del banco: el saludo de otro avión y el modo de subir.
    saludo: 3000,
    modo: 6000,
  };
  /**
   * Habla la cola entera con sus duraciones y devuelve cuándo empezó cada una,
   * ms. La boca de la prueba no tiene temporizador —lo siguiente arranca al
   * acabar lo de antes—, así que el silencio entre frases se suma a mano.
   */
  function hablarConSusTomas(b: Boca, c: ReturnType<typeof coro>): Record<string, number> {
    const empezo: Record<string, number> = {};
    while (c.dicho.length > Object.keys(empezo).length) {
      const k = c.dicho.at(-1)!;
      empezo[k] = reloj;
      reloj += DURA[k]!;
      c.acabar[k]!();
      if (c.dicho.at(-1) !== k) reloj += SILENCIO;
    }
    expect(b.caducadas).toEqual([]);
    return empezo;
  }

  it("en cabina, el anuncio del primer oficial suena detrás de la torre, a los once segundos", () => {
    const b = boca();
    const c = coro();
    b.pedir("mando", c.frase("suba"), SUBIR);
    b.pedir("mando", c.frase("climb"), CLIMB);
    b.pedir("mando", c.frase("anuncio"), ANUNCIO);
    const empezo = hablarConSusTomas(b, c);
    expect(c.dicho).toEqual(["suba", "climb", "anuncio"]);
    expect(empezo["anuncio"]).toBe(DURA.suba! + SILENCIO + DURA.climb! + SILENCIO);
    expect(empezo["anuncio"]).toBeLessThan(12_000);
  });

  it("y en Taguató, el porqué detrás de la torre y de la altura, antes de los veinticinco", () => {
    const b = boca();
    const c = coro();
    b.pedir("mando", c.frase("suba"), SUBIR);
    b.pedir("mando", c.frase("climb"), CLIMB);
    b.pedir("normal", c.frase("altura"), ALTURA);
    b.pedir("normal", c.frase("porque"), PORQUE);
    const empezo = hablarConSusTomas(b, c);
    expect(c.dicho).toEqual(["suba", "climb", "altura", "porque"]);
    expect(empezo["porque"]).toBeLessThan(25_000);
  });

  /*
   * Medido en el banco del cruce (12-12-2026): la radio ocupada con el saludo
   * de otro avión, la explicación del modo de subir esperando, y la
   * autorización que llega detrás. La torre pasa delante, y lo que explica de
   * ella la instructora va detrás de la torre, no detrás de lo de antes.
   */
  it("con algo de antes esperando, lo que explica la altura va detrás de la torre y no detrás de eso", () => {
    const b = boca();
    const c = coro();
    b.pedir("baja", c.frase("saludo"), "otro.buenosDias@fonetico.echo");
    b.pedir("normal", c.frase("modo"), "vuelo.modo.flchSube.sinVer");
    reloj += 500;
    b.pedir("mando", c.frase("suba"), SUBIR);
    b.pedir("mando", c.frase("climb"), CLIMB);
    b.pedir("normal", c.frase("altura"), ALTURA);
    b.pedir("normal", c.frase("porque"), PORQUE);
    const empezo = hablarConSusTomas(b, c);
    expect(c.dicho).toEqual(["saludo", "suba", "climb", "altura", "porque", "modo"]);
    expect(empezo["porque"]).toBeLessThan(empezo["modo"]!);
  });

  it("el porqué de comprobarla, tocada ya la ventanilla mientras esperaba, se retira sin sonar", () => {
    const b = boca();
    const { dicho, acabar, frase } = coro();
    b.pedir("mando", frase("suba"), SUBIR);
    b.pedir("mando", frase("climb"), CLIMB);
    b.pedir("normal", frase("altura"), ALTURA);
    b.pedir("normal", frase("porque"), PORQUE);
    // Mientras la torre habla, nada que retirar: la ventanilla sigue por comprobar.
    b.retirar((c) => yaNoEsVerdad(c, subiendo));
    // Y quien juega la toca con la torre todavía hablando.
    reloj += 2000;
    b.retirar((c) => yaNoEsVerdad(c, { ...subiendo, ventanillaPorComprobar: false }));
    for (const k of ["suba", "climb", "altura"]) {
      acabar[k]!();
      reloj += SILENCIO;
    }
    expect(dicho).toEqual(["suba", "climb", "altura"]);
    expect(b.descartadas.map(sinH)).toEqual(["vuelo.cruce.comprobala: ya no es verdad"]);
  });

  it("lo demás de la altura sigue siendo verdad con la ventanilla comprobada", () => {
    const comprobada = { ...subiendo, ventanillaPorComprobar: false };
    for (const k of [SUBIR, CLIMB, ALTURA, ANUNCIO, "cabina.clearedTo@cabina.solo.weAreClearedTo-altura.miles.6"])
      expect(yaNoEsVerdad(k, comprobada), k).toBe(false);
    expect(yaNoEsVerdad(PORQUE, comprobada)).toBe(true);
    expect(yaNoEsVerdad(PORQUE, subiendo)).toBe(false);
    // Sin saberse cómo está la ventanilla, como hasta ahora.
    const sinSaber: LoQuePasa = { enTierra: false, automatico: true, gasDelAvion: true, fase: "subida", consejoPendiente: false };
    expect(yaNoEsVerdad(PORQUE, sinSaber)).toBe(false);
  });
});

/**
 * **La radio para ti manda sobre la charla** (H215). Ver `mandaSobreLaCharla`.
 *
 * La medida: de Lanzarote a Fuerteventura con el JAZ 60 y la ruta, a ×4, a los
 * 714 s, «habla vuelo.porque.nudos; esperan: torre.canario.trafico». El porqué
 * dura 17,2 s grabado y había empezado un instante antes de que el otro avión
 * entrara en el radio; el banco pide que se informe en doce.
 */
describe("la radio para ti manda sobre la charla (H215)", () => {
  const NUDOS = "vuelo.porque.nudos";
  const TRAFICO =
    "torre.canario.trafico@fonetico.zulu-fonetico.papa-fonetico.alfa-fonetico.romeo-fonetico.sierra-trafico.hora.12-trafico.millas.6-trafico.pies.11 trafico.below";

  /** Como el coro, y además se puede cortar: callarla avisa de que acabó, como la voz grabada. */
  function conCorte() {
    const dicho: string[] = [];
    const cortadas: string[] = [];
    const acabar: Record<string, () => void> = {};
    const frase = (texto: string) => (listo: () => void) => {
      dicho.push(texto);
      acabar[texto] = listo;
      return () => {
        cortadas.push(texto);
        listo();
      };
    };
    return { dicho, cortadas, acabar, frase };
  }

  it("la información de tráfico calla el porqué en el acto, y el porqué se puede contar entero después", () => {
    const b = boca();
    const { dicho, cortadas, acabar, frase } = conCorte();
    b.pedir("baja", frase("nudos"), NUDOS);
    reloj += 1000;
    b.pedir("mando", frase("tráfico"), TRAFICO);
    // Sin esperar los dieciséis segundos que le quedaban al porqué.
    expect(dicho).toEqual(["nudos", "tráfico"]);
    expect(cortadas).toEqual(["nudos"]);
    expect(b.comoEsta).toBe("habla torre.canario.trafico; esperan: nadie");
    expect(b.cortadas).toEqual([{ t: 1000, clave: NUDOS, por: TRAFICO }]);
    // Lo cortado no se dio por dicho: pedido otra vez, suena entero, y no por repetido.
    reloj += 9000;
    acabar["tráfico"]!();
    reloj += SILENCIO + 4000;
    b.pedir("baja", frase("nudos otra vez"), NUDOS);
    expect(dicho).toEqual(["nudos", "tráfico", "nudos otra vez"]);
    expect(b.descartadas).toEqual([]);
  });

  it("y la que esperaba su voz, al tenerla, también calla la charla", () => {
    reloj = 0;
    const esperas: (() => void)[] = [];
    const b = new Boca({
      ahora: () => reloj,
      cancelar: () => {},
      esperar: (_ms, hacer) => void esperas.push(hacer),
    });
    const { dicho, cortadas, frase } = conCorte();
    let lista = false;
    b.pedir("baja", frase("nudos"), NUDOS);
    b.pedir("mando", frase("tráfico"), TRAFICO, { lista: () => lista });
    expect(cortadas).toEqual([]);
    lista = true;
    reloj += 200;
    esperas.shift()!();
    expect(dicho).toEqual(["nudos", "tráfico"]);
    expect(cortadas).toEqual(["nudos"]);
  });

  it("y lo mismo la bajada o la aproximación de la torre, la información de la instructora y la explicación del tono", () => {
    for (const [charla, radio, urgencia] of [
      ["vuelo.porque.adsbConCifras", "torre.canario.descendTo@zp-altura.miles.2", "mando"],
      ["vuelo.aire.oidos", "torre.canario.clearedApproach@zp-aproximacion.rnp", "mando"],
      ["vuelo.aire.frio", "vuelo.otroAvion.arriba.derecha", "mando"],
      // El tono del avisador, contado detrás de la máquina: en el banco del arreglo caducó detrás de los nudos.
      ["vuelo.porque.nudos", "vuelo.tonoDeAltitudCerca", "normal"],
    ] as const) {
      const b = boca();
      const { dicho, cortadas, frase } = conCorte();
      b.pedir("baja", frase("charla"), charla);
      b.pedir(urgencia, frase("radio"), radio);
      expect(dicho, charla).toEqual(["charla", "radio"]);
      expect(cortadas, charla).toEqual(["charla"]);
    }
  });

  it("y no corta nada más: ni la máquina, ni la megafonía, ni lo que enseña, ni lo urgente", () => {
    for (const [hablando, urgencia] of [
      ["cabina.sinkRate", "normal"],
      ["cabina.terrain", "urgente"],
      ["comandante.crucero", "baja"],
      ["explica.senda.presenta", "normal"],
      ["vuelo.paso.crucero", "normal"],
      ["torre.canario.clearedLand@zp-cifra.0", "mando"],
    ] as const) {
      const b = boca();
      const { dicho, cortadas, frase } = conCorte();
      b.pedir(urgencia, frase("hablando"), hablando);
      b.pedir("mando", frase("tráfico"), TRAFICO);
      expect(cortadas, hablando).toEqual([]);
      expect(dicho, hablando).toEqual(["hablando"]);
      expect(b.espera(TRAFICO), hablando).toBe(true);
    }
  });

  it("y a la charla no la corta lo que no es la radio para ti: la frecuencia de los demás ni la instructora", () => {
    for (const [clave, urgencia] of [
      ["torre.canario.clearedLand@ec-viento.wind", "baja"],
      ["otro.final@ec", "baja"],
      ["vuelo.paso.crucero", "normal"],
      ["vuelo.pilotoSuelto", "mando"],
    ] as const) {
      const b = boca();
      const { dicho, cortadas, frase } = conCorte();
      b.pedir("baja", frase("nudos"), NUDOS);
      b.pedir(urgencia, frase("otra"), clave);
      expect(cortadas, clave).toEqual([]);
      expect(dicho, clave).toEqual(["nudos"]);
    }
  });

  it("la charla es el porqué y la lección del aire; manda sobre ella lo que la torre te dice a ti y el tráfico", () => {
    expect(esLaCharla(NUDOS)).toBe(true);
    expect(esLaCharla("vuelo.aire.cruceroConCifras")).toBe(true);
    expect(esLaCharla("explica.td.presenta")).toBe(false);
    expect(esLaCharla("vuelo.comoSeAterriza.helice")).toBe(false);
    expect(mandaSobreLaCharla(TRAFICO, "mando")).toBe(true);
    expect(mandaSobreLaCharla("torre.canario.relevo@zp", "mando")).toBe(true);
    expect(mandaSobreLaCharla("vuelo.otroAvion.arriba.derecha", "mando")).toBe(true);
    expect(mandaSobreLaCharla("torre.canario.clearedLand@ec", "baja")).toBe(false);
    expect(mandaSobreLaCharla("piloto.colacion@zp", "mando")).toBe(false);
    expect(mandaSobreLaCharla("vuelo.paso.senda", "normal")).toBe(false);
  });
});

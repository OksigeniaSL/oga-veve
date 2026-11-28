/**
 * El vuelo completo, fase por fase.
 *
 * Se prueba volando: se simula un vuelo entero a base de situaciones y se
 * comprueba que las fases van saliendo en orden. Y sobre todo se prueban **las
 * trampas**, que es donde una máquina de estados se cae: cruzar la doble raya
 * sin parar, dar por aterrizado a quien nunca despegó, o quedarse autorizado
 * para siempre.
 */

import { describe, expect, it } from "vitest";
import {
  GUION,
  LA_LISTA_COMO_MUCHO,
  SE_QUEDAN,
  Vuelo,
  guionAfis,
  guionSinTorre,
  type Fase,
  type Situacion,
} from "./vuelo";
import { ES_PY } from "../i18n/es-PY";
import { tarjetaDeLaFase } from "./guion-de-fases";
import { luzDeLaSalida } from "./luz-de-la-salida";

const EN_TIERRA: Situacion = {
  /*
   * **Sin viento, la del aire y la del suelo son la misma**, y estas pruebas no
   * tienen viento. Se escriben las dos porque la máquina de fases pregunta por
   * la del suelo —rodar, pararse y arrancar son cosas del suelo— y el resto del
   * juego por la del aire. Ver `groundSpeed` en `model.ts`.
   */
  estado: {
    airspeed: 0,
    groundSpeed: 0,
    verticalSpeed: 0,
  } as Situacion["estado"],
  alaRuta: 0,
  restante: 500,
  alEjeDePista: 500,
  backTaxi: false,
  alLargoDePista: -900,
  pistaRestante: 2400,
  // Pista de sobra: lo que se prueba aquí son las fases, no si cabe.
  pistaQueNecesita: 0,
  enPista: false,
  sobreElSuelo: 0,
  motor: false,
  desalineado: 0,
};

/*
 * **Y las ruedas tocan cuando se está en el suelo**, salvo que la prueba diga
 * otra cosa: la máquina de fases baja al suelo por el contacto y no por la
 * altura. Ver `pisa` en `vuelo.ts`.
 */
const con = (cambios: Partial<Situacion>): Situacion => ({
  ...EN_TIERRA,
  ...cambios,
  estado: {
    ...EN_TIERRA.estado,
    onGround: (cambios.sobreElSuelo ?? EN_TIERRA.sobreElSuelo) < 3,
    ...(cambios.estado ?? {}),
  },
});

/**
 * Mantiene una situación durante unos segundos, a 20 fotogramas por segundo.
 *
 * **Los tiempos no son decorativos.** La máquina deduce la fase cada fotograma
 * y una fase nueva tiene que sostenerse medio segundo antes de sustituir a la
 * vieja; si una prueba mantiene una situación menos que eso, la fase no llega
 * a asentarse y el test falla sin que nada esté roto. Un segundo por paso, que
 * además es lo que tarda una persona en hacer cualquiera de estas cosas.
 */
function durante(v: Vuelo, s: Situacion, segundos: number): Fase {
  let fase: Fase = v.actual;
  for (let t = 0; t < segundos; t += 0.05) fase = v.paso(s, 0.05).fase;
  return fase;
}

describe("un vuelo entero", () => {
  it("recorre las fases en orden, de estacionado a apagado", () => {
    const v = new Vuelo();
    v.reiniciar();
    const vistas: Fase[] = [v.actual];
    const anotar = (f: Fase) => {
      if (f !== vistas[vistas.length - 1]) vistas.push(f);
    };

    anotar(durante(v, con({ motor: true }), 1));
    anotar(
      durante(
        v,
        con({ motor: true, estado: { airspeed: 6, groundSpeed: 6 } as never }),
        1,
      ),
    );
    anotar(
      durante(
        v,
        con({
          motor: true,
          restante: 10,
          estado: { airspeed: 0, groundSpeed: 0 } as never,
        }),
        1,
      ),
    );
    // Parado en la raya: la torre tarda en mirar y en contestar.
    anotar(durante(v, con({ motor: true, restante: 10 }), 5));
    anotar(
      durante(v, con({ motor: true, enPista: true, alEjeDePista: 30 }), 1),
    );
    anotar(
      durante(
        v,
        con({ motor: true, enPista: true, alEjeDePista: 2, desalineado: 1 }),
        1,
      ),
    );
    anotar(
      durante(
        v,
        con({ motor: true, enPista: true, alEjeDePista: 2, sobreElSuelo: 60 }),
        1,
      ),
    );
    // Vuela un rato y vuelve. **Un rato de verdad**: hay que subir a altura de
    // circuito y estar en el aire un mínimo antes de poder volver a entrar, o
    // un salto de rana contaría como vuelo completo.
    anotar(
      durante(
        v,
        con({ motor: true, sobreElSuelo: 700, alEjeDePista: 900 }),
        20,
      ),
    );
    anotar(
      durante(
        v,
        con({
          motor: true,
          sobreElSuelo: 120,
          alEjeDePista: 20,
          desalineado: 3,
          estado: { airspeed: 30, groundSpeed: 30, verticalSpeed: -3 } as never,
        }),
        1,
      ),
    );
    anotar(
      durante(
        v,
        con({
          motor: true,
          sobreElSuelo: 1,
          alEjeDePista: 5,
          enPista: true,
          estado: { airspeed: 25, groundSpeed: 25, verticalSpeed: 0 } as never,
        }),
        1,
      ),
    );
    anotar(
      durante(
        v,
        con({
          motor: true,
          alEjeDePista: 5,
          estado: { airspeed: 6, groundSpeed: 6 } as never,
        }),
        1,
      ),
    );
    anotar(
      durante(v, con({ motor: true, alEjeDePista: 120, restante: 400 }), 1),
    );
    anotar(
      durante(
        v,
        con({
          motor: true,
          alEjeDePista: 200,
          restante: 5,
          estado: { airspeed: 0, groundSpeed: 0 } as never,
        }),
        1,
      ),
    );
    anotar(
      durante(v, con({ motor: false, alEjeDePista: 200, restante: 5 }), 1),
    );

    expect(vistas).toEqual([
      "estacionado",
      "arrancando",
      "rodando",
      "esperando",
      "autorizado",
      "alineando",
      "despegando",
      "en-vuelo",
      "final",
      "aterrizado",
      "abandonando",
      "a-plataforma",
      "en-puesto",
      "apagado",
    ]);
  });
});

describe("las trampas", () => {
  /*
   * **La lección de rodar acaba en la raya, y se tiene que saber.** Antes la
   * torre callaba y ya: el avión se quedaba con la mano roja para siempre.
   */
  it("la lección de rodar se da por hecha al parar en la doble raya", () => {
    const v = new Vuelo();
    v.reiniciar();
    v.acabaEnLaEspera = true;
    const rodando = con({
      motor: true,
      estado: { airspeed: 6, groundSpeed: 6 } as never,
    });
    durante(v, con({ motor: true }), 1);
    durante(v, rodando, 1);
    // Pasando por encima sin parar no cuenta.
    durante(v, { ...rodando, restante: 10 }, 3);
    expect(v.paso({ ...rodando, restante: 10 }, 0.05).leccionHecha).toBe(false);
    durante(v, con({ motor: true, restante: 10 }), 3);
    const p = v.paso(con({ motor: true, restante: 10 }), 0.05);
    expect(p.leccionHecha).toBe(true);
    // Y la torre sigue sin autorizar: es la lección de rodar, no la de volar.
    expect(p.luzVerde).toBe(false);
  });

  it("no autoriza a quien no para en la doble raya", () => {
    // Es la lección entera: si se autoriza por llegar y no por parar, cruzar
    // la raya a toda velocidad sale gratis y no se aprende nada.
    const v = new Vuelo();
    v.reiniciar();
    durante(v, con({ motor: true }), 1);
    durante(
      v,
      con({ motor: true, estado: { airspeed: 6, groundSpeed: 6 } as never }),
      1,
    );
    // Llega a la raya pero sin frenar del todo.
    const fase = durante(
      v,
      con({
        motor: true,
        restante: 5,
        estado: { airspeed: 5, groundSpeed: 5 } as never,
      }),
      8,
    );
    expect(fase).toBe("rodando");
    expect(v.autorizado).toBe(false);
  });

  it("con la pista ocupada por otro, la torre te deja en la roja hasta que la deja", () => {
    /*
     * La verde no miraba la frecuencia: con otro autorizado a aterrizar, la
     * torre lo mandaba al aire para dártela a vos. Ahora te deja esperando el
     * rato que haga falta, y en cuanto la pista queda libre te mira el mismo
     * rato de siempre antes de darte paso: no en el mismo instante en que el
     * otro la deja.
     */
    const v = new Vuelo();
    v.reiniciar();
    durante(v, con({ motor: true }), 1);
    durante(
      v,
      con({ motor: true, estado: { airspeed: 6, groundSpeed: 6 } as never }),
      1,
    );
    v.pistaDeOtros = true;
    const enLaRaya = con({ motor: true, restante: 10 });
    expect(durante(v, enLaRaya, 120)).toBe("esperando");
    expect(v.autorizado).toBe(false);
    v.pistaDeOtros = false;
    // Recién libre, todavía no: la torre te mira antes de dártela.
    expect(durante(v, enLaRaya, 1)).toBe("esperando");
    expect(durante(v, enLaRaya, 5)).toBe("autorizado");
  });

  it("con la lista de antes de despegar a medias, la torre espera a que se lea; y no para siempre", () => {
    /*
     * De verdad la lista se hace parado en el punto de espera, y la torre
     * autoriza detrás del «listo». Aquí miraba a los cuatro segundos de
     * parar, y las frases de los flaps y del compensador se caían detrás de
     * su roja y de su verde (H29n). Ver `listaPorLeer`.
     */
    const v = new Vuelo();
    v.reiniciar();
    durante(v, con({ motor: true }), 1);
    durante(
      v,
      con({ motor: true, estado: { airspeed: 6, groundSpeed: 6 } as never }),
      1,
    );
    v.listaPorLeer = true;
    const enLaRaya = con({ motor: true, restante: 10 });
    expect(durante(v, enLaRaya, 20)).toBe("esperando");
    v.listaPorLeer = false;
    // Leída, la torre te mira el rato de siempre antes de dártela.
    expect(durante(v, enLaRaya, 1)).toBe("esperando");
    expect(durante(v, enLaRaya, 5)).toBe("autorizado");

    // Y si se queda a medias, la torre mira igual pasado su tope.
    const otra = new Vuelo();
    otra.reiniciar();
    durante(otra, con({ motor: true }), 1);
    durante(
      otra,
      con({ motor: true, estado: { airspeed: 6, groundSpeed: 6 } as never }),
      1,
    );
    otra.listaPorLeer = true;
    expect(durante(otra, enLaRaya, LA_LISTA_COMO_MUCHO - 5)).toBe("esperando");
    expect(durante(otra, enLaRaya, 10)).toBe("autorizado");
  });

  it("el permiso se gasta al entrar en pista", () => {
    const v = new Vuelo();
    v.reiniciar();
    durante(v, con({ motor: true }), 1);
    durante(
      v,
      con({ motor: true, estado: { airspeed: 6, groundSpeed: 6 } as never }),
      1,
    );
    durante(
      v,
      con({
        motor: true,
        restante: 5,
        estado: { airspeed: 0, groundSpeed: 0 } as never,
      }),
      1,
    );
    durante(v, con({ motor: true, restante: 5 }), 5);
    expect(v.autorizado).toBe(true);
    durante(
      v,
      con({ motor: true, enPista: true, alEjeDePista: 2, desalineado: 1 }),
      1,
    );
    // Ya se usó: no queda un verde colgado para la próxima vez.
    expect(v.autorizado).toBe(false);
  });

  it("no da por aterrizado a quien nunca despegó", () => {
    const v = new Vuelo();
    v.reiniciar(true);
    // Arranca en pista, no llega a subir, y se para. No hay aterrizaje.
    const fase = durante(
      v,
      con({
        motor: true,
        enPista: true,
        alEjeDePista: 4,
        sobreElSuelo: 1,
        estado: { airspeed: 5, groundSpeed: 5 } as never,
      }),
      6,
    );
    expect(fase).toBe("despegando");
  });

  it("apagar el motor en el suelo termina el vuelo se esté donde se esté", () => {
    // «Ya aterricé y esto gasta queroseno» es una razón válida para terminar.
    const v = new Vuelo();
    v.reiniciar(true);
    durante(v, con({ motor: true, enPista: true, sobreElSuelo: 400 }), 20);
    expect(v.actual).toBe("en-vuelo");
    durante(
      v,
      con({
        motor: true,
        sobreElSuelo: 1,
        alEjeDePista: 5,
        enPista: true,
        estado: { airspeed: 20, groundSpeed: 20, verticalSpeed: -1 } as never,
      }),
      1,
    );
    const fase = durante(v, con({ motor: false, sobreElSuelo: 1 }), 0.5);
    expect(fase).toBe("apagado");
  });

  it("un salto de rana no cuenta como vuelo: no se puede aterrizar recién despegado", () => {
    // Sin esta regla, el avión despegaba, subía quince metros, se asentaba un
    // instante y a los dos segundos el juego lo daba por aproximación final.
    // Catorce fases en veinte segundos y ni una vuelta.
    const v = new Vuelo();
    v.reiniciar(true);
    durante(v, con({ motor: true, enPista: true, sobreElSuelo: 20 }), 1);
    expect(v.actual).toBe("en-vuelo");
    const fase = durante(
      v,
      con({
        motor: true,
        sobreElSuelo: 18,
        alEjeDePista: 5,
        estado: { airspeed: 32, groundSpeed: 32, verticalSpeed: -1 } as never,
      }),
      5,
    );
    expect(fase).toBe("en-vuelo");
  });

  it("quien se pasa de largo en final vuelve a en-vuelo y puede repetir", () => {
    // Una frustrada. No es un fallo: es una maniobra, y hay que poder hacerla
    // sin que el juego se quede colgado esperando un aterrizaje que no llega.
    const v = new Vuelo();
    v.reiniciar(true);
    durante(v, con({ motor: true, enPista: true, sobreElSuelo: 400 }), 20);
    durante(
      v,
      con({
        motor: true,
        sobreElSuelo: 120,
        alEjeDePista: 20,
        estado: { airspeed: 30, groundSpeed: 30, verticalSpeed: -3 } as never,
      }),
      1.5,
    );
    expect(v.actual).toBe("final");
    const fase = durante(v, con({ motor: true, sobreElSuelo: 600 }), 0.5);
    expect(fase).toBe("en-vuelo");
  });
});

/*
 * **Aterrizado es con las ruedas en el suelo, no a doce metros de él.**
 *
 * La máquina bajaba al suelo por altura, y en la recogida eso era pedir
 * «frená» a un avión que seguía volando: antes que «thirty», «twenty» y
 * «ten». En El Hierro, con la pista en lo alto de la costa, en todos los
 * vuelos. Ver `pisa` en `vuelo.ts`.
 */
describe("se aterriza al tocar", () => {
  /** Un vuelo que ya voló y viene en final, alineado y bajando. */
  function enFinal(): Vuelo {
    const v = new Vuelo();
    v.reiniciar(true);
    durante(v, con({ motor: true, enPista: true, sobreElSuelo: 400 }), 20);
    durante(
      v,
      con({
        motor: true,
        sobreElSuelo: 120,
        alEjeDePista: 3,
        estado: { airspeed: 40, groundSpeed: 40, verticalSpeed: -3 } as never,
      }),
      1.5,
    );
    expect(v.actual).toBe("final");
    return v;
  }

  /** En la recogida, sobre la pista y todavía sin tocar. */
  const recogida = (alto: number, alLargo = -500) =>
    con({
      motor: true,
      enPista: true,
      alEjeDePista: 2,
      alLargoDePista: alLargo,
      sobreElSuelo: alto,
      estado: {
        airspeed: 38,
        groundSpeed: 38,
        verticalSpeed: -1,
        onGround: false,
      } as never,
    });

  /** Ya rodando la carrera, con las ruedas en el asfalto. */
  const carrera = con({
    motor: true,
    enPista: true,
    alEjeDePista: 2,
    alLargoDePista: -300,
    sobreElSuelo: 1,
    estado: { airspeed: 36, groundSpeed: 36, verticalSpeed: 0 } as never,
  });

  it("a diez metros sobre la pista, sin tocar, todavía no es aterrizado", () => {
    const v = enFinal();
    for (const alto of [11, 9, 6, 3, 1.5])
      expect(durante(v, recogida(alto), 0.5)).toBe("final");
  });

  it("y en cuanto las ruedas tocan, sí", () => {
    const v = enFinal();
    durante(v, recogida(4), 1);
    // Inmediata, sin esperar a la histéresis: frenar se pide al tocar.
    expect(v.paso(carrera, 0.05).fase).toBe("aterrizado");
  });

  it("un bote después de tocar no devuelve al aire", () => {
    const v = enFinal();
    durante(v, carrera, 1);
    expect(v.actual).toBe("aterrizado");
    // Las ruedas se separan dos metros y medio: sigue siendo la carrera.
    expect(durante(v, recogida(3.5, -250), 1)).toBe("aterrizado");
    expect(durante(v, carrera, 1)).toBe("aterrizado");
  });

  it("y flotando pasado el centro de la pista no se manda a dar una vuelta", () => {
    // El banco en El Hierro tocó a novecientos metros de una pista de mil
    // doscientos: pasado el centro, todavía en el aire, esto era «andá a dar
    // una vuelta» a tres metros del asfalto.
    const v = enFinal();
    durante(v, recogida(8), 1);
    expect(durante(v, recogida(3, 150), 1)).toBe("final");
    expect(v.paso(carrera, 0.05).fase).toBe("aterrizado");
  });

  it("pero subiendo de verdad sobre la pista es una frustrada, como siempre", () => {
    const v = enFinal();
    durante(v, recogida(5, 150), 1);
    const subiendo = con({
      motor: true,
      enPista: true,
      alEjeDePista: 2,
      alLargoDePista: 300,
      sobreElSuelo: 40,
      estado: {
        airspeed: 40,
        groundSpeed: 40,
        verticalSpeed: 6,
        onGround: false,
      } as never,
    });
    expect(durante(v, subiendo, 6)).toBe("en-vuelo");
  });

  it("y la ida al aire tras rozar no pasa por «abandonando» aunque se aparte de la pista (H112)", () => {
    // El 747 del banco en Los Rodeos, ronda de la tanda 33: rozó a 615 m con
    // la toma larga propuesta, metió gas y, subiendo por debajo de los doce
    // metros, se salió del rectángulo de la pista: dos segundos en
    // «abandonando» antes de «en vuelo».
    const v = enFinal();
    durante(v, carrera, 0.5);
    expect(v.actual).toBe("aterrizado");
    const subiendoAlLado = (alto: number) =>
      con({
        motor: true,
        enPista: false,
        alEjeDePista: 30,
        alLargoDePista: 200,
        sobreElSuelo: alto,
        perdida: 30,
        estado: {
          airspeed: 40,
          groundSpeed: 40,
          verticalSpeed: 4,
          onGround: false,
        } as never,
      });
    for (const alto of [3, 6, 9, 11]) expect(durante(v, subiendoAlLado(alto), 0.5)).toBe("aterrizado");
    expect(durante(v, subiendoAlLado(40), 6)).toBe("en-vuelo");
  });

  it("pero rodando fuera de la pista, sí se deja la carrera", () => {
    const v = enFinal();
    durante(v, carrera, 0.5);
    const fuera = con({
      motor: true,
      enPista: false,
      alEjeDePista: 30,
      alLargoDePista: 200,
      sobreElSuelo: 1,
      perdida: 30,
      estado: { airspeed: 25, groundSpeed: 25, verticalSpeed: 0 } as never,
    });
    expect(durante(v, fuera, 1)).toBe("abandonando");
  });
});

describe("recuperarse de haberse salido del guion", () => {
  // Estas tres pruebas son la razón de que la máquina deduzca en vez de
  // avanzar. Con la versión de lista, las tres se quedaban colgadas para
  // siempre — y las tres las encontró alguien jugando, no un test.

  it("despegar en travesía desde una calle de rodaje se reconoce como vuelo", () => {
    // «Nada me impide salirme, despegar de manera transversal.» Pues no, nada
    // se lo impide, y ahora el juego se entera.
    const v = new Vuelo();
    v.reiniciar();
    durante(
      v,
      con({ motor: true, estado: { airspeed: 8, groundSpeed: 8 } as never }),
      1,
    );
    expect(v.actual).toBe("rodando");
    // Se sale de la calle, acelera y se va al aire, sin pasar por la pista.
    const fase = durante(
      v,
      con({
        motor: true,
        alaRuta: 200,
        alEjeDePista: 900,
        sobreElSuelo: 60,
        estado: { airspeed: 40, groundSpeed: 40 } as never,
      }),
      2,
    );
    expect(fase).toBe("en-vuelo");
  });

  it("al volver a tierra fuera de la pista, retoma y manda a la plataforma", () => {
    // «Al volver ya no puedo aterrizar para retomar la guía por la calle de
    // rodadura, ya estoy en vuelo.» Ahora sí puede.
    //
    // **Y sin pasar por «aterrizado».** Esto esperaba que tocar tierra a
    // ochocientos metros del eje contara como carrera de aterrizaje mientras
    // se fuera deprisa, y eso es lo que había que quitar: en esa fase el tope
    // de rodaje es un trinquete que impide acelerar y **no frena**, así que un
    // avión que deja el asfalto a veintisiete metros por segundo se lleva esa
    // velocidad por toda la plataforma. En Tenerife Norte acababa dentro de la
    // terminal dos veces de cada seis. Fuera del rectángulo de la pista no se
    // aterriza: se rueda, y rodando hay un tope que sí frena.
    const v = new Vuelo();
    v.reiniciar();
    durante(
      v,
      con({
        motor: true,
        sobreElSuelo: 400,
        estado: { airspeed: 40, groundSpeed: 40 } as never,
      }),
      20,
    );
    expect(v.actual).toBe("en-vuelo");
    // Toma tierra lejos de la pista y frena.
    durante(
      v,
      con({
        motor: true,
        sobreElSuelo: 1,
        alEjeDePista: 800,
        estado: { airspeed: 30, groundSpeed: 30 } as never,
      }),
      1,
    );
    expect(v.actual).toBe("a-plataforma");
    const fase = durante(
      v,
      con({ motor: true, sobreElSuelo: 1, alEjeDePista: 800, restante: 900 }),
      2,
    );
    expect(fase).toBe("a-plataforma");
  });

  it("y saliendo de la pista deprisa deja de aterrizar y pasa a rodar", () => {
    /*
     * El fallo entero, en una prueba: el avión toca, frena poco, sale del
     * asfalto todavía a veintisiete metros por segundo **y sigue en
     * «aterrizado»**, que es la fase en la que el tope de rodaje no frena. En
     * Tenerife Norte eso acababa dentro de la terminal dos vuelos de cada
     * seis; se ve en la traza a metro y medio del suelo, a doscientos noventa
     * metros del eje de pista y a noventa y siete por hora.
     */
    const v = new Vuelo();
    v.reiniciar();
    durante(
      v,
      con({
        motor: true,
        sobreElSuelo: 400,
        estado: { airspeed: 40, groundSpeed: 40 } as never,
      }),
      20,
    );
    expect(v.actual).toBe("en-vuelo");
    // Toca en la pista y corre: eso sí es aterrizar.
    durante(
      v,
      con({
        motor: true,
        sobreElSuelo: 1,
        enPista: true,
        alEjeDePista: 2,
        estado: { airspeed: 30, groundSpeed: 30 } as never,
      }),
      2,
    );
    expect(v.actual).toBe("aterrizado");
    // Y sale del asfalto sin haber frenado. Ya no aterriza: rueda.
    const fase = durante(
      v,
      con({
        motor: true,
        sobreElSuelo: 1,
        enPista: false,
        alEjeDePista: 40,
        estado: { airspeed: 27, groundSpeed: 27 } as never,
      }),
      2,
    );
    expect(fase).not.toBe("aterrizado");
  });

  it("rodar hacia atrás desde la doble raya no deja al tutor colgado", () => {
    // Lo que motivó la máquina de un solo sentido. Ahora se puede retroceder y
    // la fase lo sigue, sin parpadear: la histéresis la sostiene medio segundo.
    const v = new Vuelo();
    v.reiniciar();
    durante(
      v,
      con({ motor: true, estado: { airspeed: 8, groundSpeed: 8 } as never }),
      1,
    );
    durante(
      v,
      con({
        motor: true,
        restante: 10,
        estado: { airspeed: 0, groundSpeed: 0 } as never,
      }),
      1,
    );
    expect(v.actual).toBe("esperando");
    const fase = durante(
      v,
      con({
        motor: true,
        restante: 400,
        estado: { airspeed: 8, groundSpeed: 8 } as never,
      }),
      2,
    );
    expect(fase).toBe("rodando");
  });

  it("no parpadea cuando el avión oscila en el filo de un umbral", () => {
    // Un fotograma sí y otro no, justo en el límite de «parado». Sin
    // histéresis esto cambiaba de fase varias veces por segundo.
    const v = new Vuelo();
    v.reiniciar();
    durante(
      v,
      con({ motor: true, estado: { airspeed: 8, groundSpeed: 8 } as never }),
      1,
    );
    const inicio = v.actual;
    let cambios = 0;
    let previa = inicio;
    for (let i = 0; i < 60; i++) {
      const rapido = i % 2 === 0;
      const f = v.paso(
        con({
          motor: true,
          restante: 10,
          estado: {
            airspeed: rapido ? 3 : 0,
            groundSpeed: rapido ? 3 : 0,
          } as never,
        }),
        0.05,
      ).fase;
      if (f !== previa) cambios++;
      previa = f;
    }
    expect(cambios).toBeLessThanOrEqual(1);
  });
});

describe("saltarse la luz de la torre", () => {
  it("se nota, y se avisa una sola vez", () => {
    // «¿Y qué pasaría si me salto la luz esa?» Pasa que se nota. No hay muro
    // invisible ni vuelo reiniciado: eso enseñaría que no se puede, y lo que
    // hay que enseñar es que no se hace.
    const v = new Vuelo();
    v.reiniciar();
    durante(
      v,
      con({ motor: true, estado: { airspeed: 8, groundSpeed: 8 } as never }),
      1,
    );
    let avisos = 0;
    for (let i = 0; i < 40; i++) {
      const p = v.paso(
        con({
          motor: true,
          enPista: true,
          alEjeDePista: 5,
          estado: { airspeed: 8, groundSpeed: 8 } as never,
        }),
        0.05,
      );
      if (p.saltoLaLuz) avisos++;
    }
    expect(avisos).toBe(1);
  });

  it("quien espera la luz no recibe el aviso", () => {
    const v = new Vuelo();
    v.reiniciar();
    durante(
      v,
      con({ motor: true, estado: { airspeed: 8, groundSpeed: 8 } as never }),
      1,
    );
    durante(
      v,
      con({
        motor: true,
        restante: 10,
        estado: { airspeed: 0, groundSpeed: 0 } as never,
      }),
      6,
    );
    expect(v.autorizado).toBe(true);
    let avisos = 0;
    for (let i = 0; i < 40; i++) {
      const p = v.paso(
        con({
          motor: true,
          enPista: true,
          alEjeDePista: 5,
          estado: { airspeed: 8, groundSpeed: 8 } as never,
        }),
        0.05,
      );
      if (p.saltoLaLuz) avisos++;
    }
    expect(avisos).toBe(0);
  });
});

describe("el salto de rana, por sus dos puertas", () => {
  it("rebotar en la carrera de despegue no mete al juego en modo de vuelta", () => {
    // Doce metros de rebote bastaban para que el juego se creyera que ya
    // habías volado: pasaba a «salí de la pista, volvé a tu lugar» **en mitad
    // del despegue**. Se vio volando el circuito entero con el piloto
    // automático: catorce fases completas y un vuelo de catorce metros.
    const v = new Vuelo();
    v.reiniciar(true);
    const enPista = { motor: true, enPista: true, alEjeDePista: 4 };
    durante(
      v,
      con({
        ...enPista,
        sobreElSuelo: 20,
        estado: { airspeed: 42, groundSpeed: 42 } as never,
      }),
      2,
    );
    expect(v.actual).toBe("en-vuelo");
    // Vuelve al asfalto: sigue despegando, no aterrizando.
    const fase = durante(
      v,
      con({
        ...enPista,
        sobreElSuelo: 1,
        estado: { airspeed: 42, groundSpeed: 42 } as never,
      }),
      2,
    );
    expect(fase).toBe("despegando");
    expect(v.vuelve).toBe(false);
  });

  it("un vuelo de verdad sí cuenta", () => {
    const v = new Vuelo();
    v.reiniciar(true);
    durante(
      v,
      con({
        motor: true,
        sobreElSuelo: 400,
        estado: { airspeed: 42, groundSpeed: 42 } as never,
      }),
      20,
    );
    expect(v.vuelve).toBe(true);
    const fase = durante(
      v,
      con({
        motor: true,
        sobreElSuelo: 1,
        alEjeDePista: 4,
        enPista: true,
        estado: { airspeed: 42, groundSpeed: 42 } as never,
      }),
      1,
    );
    expect(fase).toBe("aterrizado");
  });
});

describe("la aproximación final", () => {
  it("no se declara pasado el otro extremo de la pista", () => {
    // Bajando, alineado y cerca del eje prolongado, pero cuatro kilómetros
    // pasado el extremo contrario y alejándose. El juego decía «bajá
    // suavecito» mientras el avión se iba al monte.
    const v = new Vuelo();
    v.reiniciar(true);
    durante(
      v,
      con({
        motor: true,
        sobreElSuelo: 400,
        estado: { airspeed: 45, groundSpeed: 45 } as never,
      }),
      20,
    );
    const fase = durante(
      v,
      con({
        motor: true,
        sobreElSuelo: 200,
        alEjeDePista: 100,
        alLargoDePista: 4000,
        desalineado: 3,
        estado: { airspeed: 45, groundSpeed: 45, verticalSpeed: -3 } as never,
      }),
      2,
    );
    expect(fase).toBe("en-vuelo");
  });

  it("sí se declara viniendo hacia la cabecera", () => {
    const v = new Vuelo();
    v.reiniciar(true);
    durante(
      v,
      con({
        motor: true,
        sobreElSuelo: 400,
        estado: { airspeed: 45, groundSpeed: 45 } as never,
      }),
      20,
    );
    const fase = durante(
      v,
      con({
        motor: true,
        sobreElSuelo: 200,
        alEjeDePista: 100,
        alLargoDePista: -3000,
        desalineado: 3,
        estado: { airspeed: 45, groundSpeed: 45, verticalSpeed: -3 } as never,
      }),
      2,
    );
    expect(fase).toBe("final");
  });
});

/**
 * El punto de no retorno del despegue.
 *
 * Lo que se comprueba no es un número: es que **la cuenta dependa de la
 * pista**. La misma avioneta a la misma velocidad está comprometida en una
 * pista corta y no lo está en una larga, que es exactamente lo que pasa de
 * verdad y lo que hace que en Tenerife Norte casi nunca llegue a saltar.
 */
describe("ya no se puede parar", () => {
  const rodando = (kmh: number, pistaRestante: number): Fase => {
    const v = new Vuelo();
    const s = con({
      estado: {
        airspeed: kmh / 3.6,
        groundSpeed: kmh / 3.6,
        verticalSpeed: 0,
      } as Situacion["estado"],
      motor: true,
      enPista: true,
      alEjeDePista: 4,
      sobreElSuelo: 1,
      desalineado: 0,
      pistaRestante,
    });
    // Un segundo: una fase nueva tiene que sostenerse antes de sustituir a la
    // vieja, como explica `durante`.
    return durante(v, s, 1);
  };

  it("con pista de sobra se sigue despegando sin más", () => {
    expect(rodando(100, 3000)).toBe("despegando");
  });

  it("con la pista acabándose ya no se puede parar", () => {
    expect(rodando(100, 200)).toBe("comprometido");
  });

  it("parado no compromete a nadie, quede la pista que quede", () => {
    expect(rodando(0, 0)).not.toBe("comprometido");
  });

  it("la misma velocidad compromete antes en pista corta que en larga", () => {
    expect(rodando(80, 200)).toBe("comprometido");
    expect(rodando(80, 1500)).toBe("despegando");
  });

  /*
   * El número, escrito para que se pueda discutir: a cien por hora una
   * avioneta necesita unos trescientos cincuenta metros entre reaccionar y
   * parar. En los 3390 de Tenerife Norte eso no llega nunca, y está bien que
   * no llegue: con esa pista por delante siempre se puede abortar. Donde sí
   * salta es en las pistas de kilómetro, que son las que hay que respetar.
   */
  it("en una pista de tres kilómetros y medio no se llega a comprometer", () => {
    expect(rodando(100, 3390 - 600)).toBe("despegando");
  });

  /*
   * **Y solo en los que deciden con V1** (H44a). En el 172 y en el Seneca su
   * manual para aunque no quede pista —gas cerrado, freno y recto, esquivando
   * lo que haya—, así que «ya despegamos: seguí» contaba una decisión que su
   * manual no toma. Su carrera es «despegando» hasta que vuelan.
   */
  it("sin V1 no hay «comprometido», quede la pista que quede; con V1 sí", () => {
    const enLaPistaCorta = (decideConV1: boolean): Fase => {
      const v = new Vuelo();
      const s = con({
        estado: { airspeed: 100 / 3.6, groundSpeed: 100 / 3.6, verticalSpeed: 0 } as Situacion["estado"],
        motor: true,
        enPista: true,
        alEjeDePista: 4,
        sobreElSuelo: 1,
        desalineado: 0,
        pistaRestante: 200,
        decideConV1,
      });
      return durante(v, s, 1);
    };
    expect(enLaPistaCorta(false)).toBe("despegando");
    expect(enLaPistaCorta(true)).toBe("comprometido");
  });

  it("y la tarjeta de la carrera sin V1 es la del gas, no la de «seguí», con torre o sin ella", () => {
    const donde = {
      conBici: false,
      enCasa: false,
      aterrizando: false,
      haciaOtroCampo: false,
      remontaUnTrecho: false,
    };
    for (const contesta of ["torre", "afis", "nadie"] as const) {
      const t = tarjetaDeLaFase("despegando", { ...donde, contesta });
      expect(t.clave, contesta).toBe("vuelo.despegando");
      expect(t.icono, contesta).not.toBe("nopara");
    }
  });
});

/**
 * La carrera de aterrizaje, que es donde el juego se quedó callado.
 *
 * Se grabó un aterrizaje entero en Tenerife Norte y **al tocar tierra no salió
 * ninguna tarjeta**: ni «frená», ni nada, hasta que apareció la de salir por
 * E4 quince segundos después. Con tres kilómetros y medio de pista por delante
 * y sin nadie diciendo que hay que frenar, el avión se la comió entera y se
 * salió por el final.
 *
 * La pregunta que responden estas pruebas es la primera que había que hacerse:
 * ¿llega la máquina de fases a «aterrizado»? Porque si no llega, la tarjeta no
 * puede salir y el problema no está en la tarjeta.
 */
describe("la carrera de aterrizaje", () => {
  /** Un vuelo ya hecho: hace falta para que el juego dé la vuelta por buena. */
  const yaVoló = (): Vuelo => {
    const v = new Vuelo();
    v.reiniciar();
    durante(v, con({ motor: true, enPista: true, alEjeDePista: 2 }), 1);
    durante(
      v,
      con({
        motor: true,
        enPista: true,
        alEjeDePista: 2,
        estado: { airspeed: 40, groundSpeed: 40 } as never,
      }),
      3,
    );
    durante(
      v,
      con({
        motor: true,
        sobreElSuelo: 300,
        estado: { airspeed: 55, groundSpeed: 55, verticalSpeed: 4 } as never,
      }),
      25,
    );
    return v;
  };

  /** Posado en el eje, rodando deprisa: lo que pasa justo tras la toma. */
  const enLaCarrera = (velocidad: number) =>
    con({
      motor: true,
      enPista: true,
      alEjeDePista: 1,
      alLargoDePista: -1400,
      pistaRestante: 3000,
      restante: 3000,
      sobreElSuelo: 0,
      estado: { airspeed: velocidad, groundSpeed: velocidad } as never,
    });

  it("al tocar tierra deprisa, la fase es «aterrizado»", () => {
    const v = yaVoló();
    expect(durante(v, enLaCarrera(40), 1)).toBe("aterrizado");
  });

  it("y se queda ahí mientras siga corriendo", () => {
    const v = yaVoló();
    durante(v, enLaCarrera(40), 1);
    expect(durante(v, enLaCarrera(30), 6)).toBe("aterrizado");
  });

  it("al bajar de velocidad de rodaje, toca dejar la pista libre", () => {
    const v = yaVoló();
    durante(v, enLaCarrera(40), 1);
    expect(durante(v, enLaCarrera(8), 2)).toBe("abandonando");
  });

  /*
   * **Y no parpadea, que es lo que hacía.**
   *
   * Con un solo listón —doce— la fase cruzaba la raya arriba y abajo mientras
   * el avión frenaba, y con ella la orden de la pantalla. Contado sobre un
   * vídeo: treinta segundos alternando «frená · B» y «salí por E4», cada pocos
   * segundos una orden distinta. Ver `AÚN_ATERRIZANDO`.
   */
  it("y frenando alrededor del listón no se pone a parpadear", () => {
    const v = yaVoló();
    durante(v, enLaCarrera(40), 1);
    const vistas = new Set();
    // Frenando de verdad, pasando justo por el listón que antes hacía saltar
    // la fase de una a otra. Los números siguen la velocidad de rodaje: se
    // subió de nueve a trece y con ella los dos listones, y otra vez con la
    // recta larga de un avión de línea, treinta nudos. Ver `vuelo.ts`.
    for (const velocidad of [24, 21, 23, 19, 22, 20, 23, 19]) {
      vistas.add(durante(v, enLaCarrera(velocidad), 1));
    }
    expect([...vistas]).toEqual(["aterrizado"]);
  });

  it("pero cuando de verdad se rueda, sí cambia", () => {
    const v = yaVoló();
    durante(v, enLaCarrera(40), 1);
    durante(v, enLaCarrera(19), 3);
    expect(durante(v, enLaCarrera(13), 2)).toBe("abandonando");
    // Y ya no vuelve atrás por un rebote de un metro por segundo.
    expect(durante(v, enLaCarrera(17), 2)).toBe("abandonando");
  });
});

/**
 * El back-taxi: en la pista, al revés, y eso no es alinearse.
 *
 * Donde la plataforma está en un extremo y hay que despegar por el otro, la
 * única forma de llegar a la cabecera es entrar en la pista y recorrerla en
 * sentido contrario. Todo ese rato el avión cumple las dos condiciones que
 * esta máquina usaba para decir «ponete derechito en el eje» —está sobre el
 * asfalto y está torcido— y ponerse derechito ahí es justo lo que no hay que
 * hacer. Ver #151.
 */
describe("rodando por la pista para ir a la cabecera", () => {
  const enLaPista = (mas: Partial<Situacion>): Situacion =>
    con({
      motor: true,
      enPista: true,
      alEjeDePista: 4,
      estado: { airspeed: 8, groundSpeed: 8 } as never,
      ...mas,
    });

  it("con la bandera puesta, la fase es el back-taxi y no alinearse", () => {
    const v = new Vuelo();
    expect(durante(v, enLaPista({ backTaxi: true, desalineado: 178 }), 2)).toBe(
      "back-taxi",
    );
  });

  /*
   * **Y si se despega antes de llegar al sitio de girar, se despega.**
   *
   * El punto de giro se traza con la pista que uno **querría** tener —casi
   * cinco veces la carrera de despegue: sitio para el despegue, para uno mal
   * hecho y para arrepentirse a mitad—, así que en una pista larga queda muy
   * atrás: en Pettirossi, con 3359 m, el Pykasu tendría que volver 920 metros
   * para ganar los 1200 que el plan le quiere dejar delante.
   *
   * Nadie hace eso, y hace bien. Pero como la bandera seguía puesta, el juego
   * pensaba que aquello era rodaje: **ni V1, ni Vr, ni la flecha de tirar**.
   * Medido en el banco, las fases de un vuelo entero en Pettirossi iban
   * «autorizado → back-taxi → en vuelo» sin pasar por ninguna de las tres de
   * despegue.
   */
  it("pero si ya se está despegando, el hecho gana al plan", () => {
    const v = new Vuelo();
    durante(v, enLaPista({ backTaxi: true, desalineado: 178 }), 2);
    expect(
      durante(
        v,
        enLaPista({
          backTaxi: true,
          desalineado: 1,
          alEjeDePista: 2,
          estado: { airspeed: 30, groundSpeed: 30 } as never,
        }),
        2,
      ),
    ).toBe("despegando");
  });

  /*
   * **Y se apunta, una vez, que la carrera empezó sin remontar** (H41f), con
   * si desde ahí la pista bastaba: la torre dijo «backtrack» y se dio gas en
   * la boca. La fase hace lo de siempre —despegue si basta, rodaje si no— y
   * el juego lo cuenta. Ver `vigilarElRemonte`.
   */
  describe("la carrera sin remontar (H41f)", () => {
    const corriendo = (mas: Partial<Situacion>): Situacion =>
      enLaPista({
        backTaxi: true,
        desalineado: 1,
        alEjeDePista: 2,
        estado: { airspeed: 20, groundSpeed: 20 } as never,
        ...mas,
      });
    const sucesos = (v: Vuelo, s: Situacion, segundos: number) => {
      const vistos: (string | null)[] = [];
      for (let t = 0; t < segundos; t += 0.05) vistos.push(v.paso(s, 0.05).sinRemontar);
      return vistos.filter((x) => x !== null);
    };

    it("con la pista que basta, se despega y se apunta una vez", () => {
      const v = new Vuelo();
      durante(v, enLaPista({ backTaxi: true, desalineado: 1, alEjeDePista: 2 }), 1);
      expect(sucesos(v, corriendo({ pistaRestante: 800, pistaQueNecesita: 600 }), 3)).toEqual([
        "basta",
      ]);
      expect(v.actual).toBe("despegando");
    });

    it("sin ella, sigue siendo rodaje, y se apunta que no basta", () => {
      const v = new Vuelo();
      durante(v, enLaPista({ backTaxi: true, desalineado: 1, alEjeDePista: 2 }), 1);
      expect(sucesos(v, corriendo({ pistaRestante: 500, pistaQueNecesita: 600 }), 3)).toEqual([
        "noBasta",
      ]);
      expect(v.actual).toBe("back-taxi");
    });

    it("rodando por la raya, o ya dada la vuelta, no se apunta nada", () => {
      const v = new Vuelo();
      // A paso de rodaje y derecho: la entrada en la pista, no una carrera.
      expect(
        sucesos(v, enLaPista({ backTaxi: true, desalineado: 1, alEjeDePista: 2 }), 2),
      ).toEqual([]);
      // Hacia la cabecera, que es remontar.
      expect(sucesos(v, corriendo({ desalineado: 178 }), 2)).toEqual([]);
      // Y sin remonte por delante, la carrera es la de siempre.
      expect(sucesos(v, corriendo({ backTaxi: false }), 2)).toEqual([]);
    });

    it("quien remontó y dio la vuelta antes del lazo, sí hizo lo que dijo la torre", () => {
      const v = new Vuelo();
      // Entra en el metro 0 y va hacia la cabecera ochenta metros.
      for (let a = 0; a >= -80; a -= 2)
        v.paso(enLaPista({ backTaxi: true, desalineado: 178, alLargoDePista: a }), 0.05);
      expect(
        sucesos(v, corriendo({ alLargoDePista: -70, pistaRestante: 800, pistaQueNecesita: 600 }), 2),
      ).toEqual([]);
    });
  });

  /*
   * Y **rodar no es despegar**: con la bandera puesta, derecho en el eje pero a
   * paso de rodaje, sigue siendo back-taxi. Si no, la propia entrada en la
   * pista —que se hace alineada— ya contaría como carrera.
   */
  it("y a paso de rodaje sigue siendo back-taxi, aunque vaya derecho", () => {
    const v = new Vuelo();
    expect(
      durante(
        v,
        enLaPista({ backTaxi: true, desalineado: 1, alEjeDePista: 2 }),
        2,
      ),
    ).toBe("back-taxi");
  });

  it("y en cuanto se llega al sitio de girar, vuelve a ser alinearse", () => {
    const v = new Vuelo();
    durante(v, enLaPista({ backTaxi: true, desalineado: 178 }), 2);
    expect(
      durante(v, enLaPista({ backTaxi: false, desalineado: 178 }), 2),
    ).toBe("alineando");
  });

  it("dada la vuelta y en el eje, se despega", () => {
    const v = new Vuelo();
    durante(v, enLaPista({ backTaxi: true, desalineado: 178 }), 2);
    durante(v, enLaPista({ backTaxi: false, desalineado: 90 }), 2);
    expect(
      durante(
        v,
        enLaPista({ backTaxi: false, desalineado: 1, alEjeDePista: 2 }),
        2,
      ),
    ).toBe("despegando");
  });

  it("torcido en la pista sin bandera sigue siendo alinearse", () => {
    // La bandera la pone el plan de vuelo, que es quien ha trazado la ruta.
    // Sin ella, un avión torcido en la pista es alguien que se ha metido
    // torcido, y a ése hay que decirle que se enderece.
    const v = new Vuelo();
    expect(durante(v, enLaPista({ desalineado: 178 }), 2)).toBe("alineando");
  });
});

/**
 * **La autorización de despegar llega en el eje, venga como venga** (H41j).
 *
 * Se da en «alineando» —la verde fija y su «cleared for take-off», ver
 * `luzDeLaSalida`— y la fase nueva tiene que sostenerse medio segundo. Quien
 * ponía el morro en el eje de golpe al acabar el remonte pasaba del back-taxi
 * a «despegando» sin «alineando», y despegaba sin que la torre le autorizara.
 */
describe("la autorización de despegar, en el eje y de golpe (H41j)", () => {
  const enLaPista = (mas: Partial<Situacion>): Situacion =>
    con({
      motor: true,
      enPista: true,
      alEjeDePista: 4,
      estado: { airspeed: 6, groundSpeed: 6 } as never,
      ...mas,
    });
  /** En el eje, mirando hacia donde se despega, quieto. */
  const enElEje = (mas: Partial<Situacion> = {}): Situacion =>
    enLaPista({
      desalineado: 0,
      alEjeDePista: 1,
      estado: { airspeed: 0, groundSpeed: 0 } as never,
      ...mas,
    });

  /** Del puesto a la doble raya, y la pista dada: con remonte, los destellos. */
  function conLaPista(remonte: boolean): Vuelo {
    const v = new Vuelo();
    v.reiniciar();
    durante(v, con({ motor: true }), 1);
    durante(v, con({ motor: true, estado: { airspeed: 6, groundSpeed: 6 } as never }), 1);
    durante(v, con({ motor: true, restante: 5, backTaxi: remonte }), 6);
    expect(v.actual).toBe("autorizado");
    return v;
  }

  /** Las fases y las luces de unos segundos, sin repetir la de seguido. */
  function mirar(v: Vuelo, s: Situacion, segundos: number, remonte: boolean) {
    const fases: Fase[] = [];
    const luces: string[] = [];
    const sinAutorizacion: number[] = [];
    for (let t = 0; t < segundos; t += 0.05) {
      const p = v.paso(s, 0.05);
      if (fases.at(-1) !== p.fase) fases.push(p.fase);
      const luz = luzDeLaSalida(p.fase, p.luzVerde, remonte && s.backTaxi);
      if (luz && luces.at(-1) !== luz) luces.push(luz);
      if (p.sinAutorizacion) sinAutorizacion.push(t);
    }
    return { fases, luces, sinAutorizacion };
  }

  it("dado la vuelta de golpe y quieto en el eje: «alineando», la verde y la carrera", () => {
    const v = conLaPista(true);
    const ida = mirar(v, enLaPista({ backTaxi: true, desalineado: 178 }), 3, true);
    expect(ida.fases.at(-1)).toBe("back-taxi");
    expect(ida.luces).toEqual(["rodar"]);
    // El morro en el eje en un fotograma, y la bandera bajada a la vez.
    const r = mirar(v, enElEje(), 3, true);
    expect(r.fases).toEqual(["back-taxi", "alineando", "despegando"]);
    // Los destellos hasta que se asienta «alineando», y una verde fija.
    expect(r.luces).toEqual(["rodar", "verde"]);
    expect(r.sinAutorizacion).toEqual([]);
  });

  it("y llegando ya corriendo, es un despegue: no se castiga, se apunta una vez", () => {
    const v = conLaPista(true);
    mirar(v, enLaPista({ backTaxi: true, desalineado: 178 }), 3, true);
    const corriendo = enElEje({ estado: { airspeed: 20, groundSpeed: 20 } as never });
    const r = mirar(v, corriendo, 3, true);
    expect(r.fases).toEqual(["back-taxi", "despegando"]);
    expect(r.luces).not.toContain("verde");
    expect(r.sinAutorizacion).toHaveLength(1);
    // Y una vez por vuelo.
    expect(mirar(v, corriendo, 2, true).sinAutorizacion).toEqual([]);
  });

  it("sin remonte, la verde ya se dio en la doble raya: del eje a la carrera, sin esperar", () => {
    const v = conLaPista(false);
    const r = mirar(v, enElEje(), 3, false);
    expect(r.fases).toEqual(["autorizado", "despegando"]);
    expect(r.sinAutorizacion).toEqual([]);
  });

  it("quien no remonta lo cuenta `sinRemontar`, y no dos veces", () => {
    const v = conLaPista(true);
    const vistos: { sinRemontar: string | null; sinAutorizacion: boolean }[] = [];
    const corriendo = enElEje({ backTaxi: true, estado: { airspeed: 20, groundSpeed: 20 } as never });
    for (let t = 0; t < 3; t += 0.05) vistos.push(v.paso(corriendo, 0.05));
    expect(v.actual).toBe("despegando");
    expect(vistos.filter((x) => x.sinRemontar)).toHaveLength(1);
    expect(vistos.filter((x) => x.sinAutorizacion)).toHaveLength(0);
  });

  it("y quien entra sin la pista es el percance de la luz, no esto", () => {
    const v = new Vuelo();
    v.reiniciar();
    durante(v, con({ motor: true }), 1);
    const r = mirar(v, enElEje({ estado: { airspeed: 20, groundSpeed: 20 } as never }), 3, false);
    expect(r.fases.at(-1)).toBe("despegando");
    expect(r.sinAutorizacion).toEqual([]);
  });
});

describe("las órdenes que se quedan puestas", () => {
  /**
   * Todas las fases que se viven **con las ruedas en el suelo**.
   *
   * Es la lista entera menos las tres de volar: en-vuelo, final y el tramo de
   * circuito no existe como fase. Se escribe a mano a propósito — si mañana
   * aparece una fase nueva de tierra, el que la escriba tiene que venir aquí y
   * decidir si su tarjeta espera o pasa.
   */
  const EN_EL_SUELO: Fase[] = [
    "estacionado",
    "arrancando",
    "rodando",
    "esperando",
    "autorizado",
    "back-taxi",
    "alineando",
    "despegando",
    "comprometido",
    "aterrizado",
    "abandonando",
    "a-plataforma",
    "en-puesto",
    "apagado",
  ];

  /*
   * **En el suelo, el juego siempre tiene algo que pedir.**
   *
   * Y una tarjeta que caduca a los seis segundos en una fase que dura más deja
   * la pantalla en blanco: quien juega se queda sin saber qué hacer, que es
   * literalmente lo que pasó —«en pista, ya aterrizado, nadie me indica por
   * dónde abandonar la pista»—. Se arregló así cuatro veces, siempre por el
   * mismo camino: alguien lo notaba jugando o lo cazaba el banco del vuelo
   * entero. La última, nueve segundos en blanco corriendo por el asfalto a
   * treinta y cuatro metros por segundo.
   *
   * Las dos excepciones son de verdad cortas: arrancar dura lo que tarda la
   * hélice en coger vueltas, y apagado es el final del vuelo. Con el tractor,
   * arrancar dura el empuje entero, pero la tarjeta es la del tractor y la
   * devuelve él: ver `la-tarjeta-que-se-repone.ts`.
   */
  it("ninguna fase de tierra que dure deja la pantalla en blanco", () => {
    expect(EN_EL_SUELO.filter((f) => !SE_QUEDAN.has(f))).toEqual([
      "arrancando",
      "apagado",
    ]);
  });

  it("y las de volar no se quedan puestas, que ahí las fases pasan solas", () => {
    for (const f of ["en-vuelo", "final"] as Fase[]) {
      expect(SE_QUEDAN.has(f)).toBe(false);
    }
  });
});

describe("el guion en la pista de casa", () => {
  const dichos = ES_PY as Record<string, string>;

  /*
   * En una pista particular no hay torre que encienda una lámpara ni nadie
   * detrás que meta prisa. Se mira el texto de verdad, el que se oye y se lee:
   * si una frase del guion de allí habla de luces, de torres o de «otro», el
   * juego vuelve a enseñar lo que no es.
   */
  it("no habla de lámparas, de torres ni de nadie que venga detrás", () => {
    for (const fase of Object.keys(GUION) as Fase[])
      for (const conBici of [true, false]) {
        const { clave } = guionSinTorre(fase, conBici);
        const texto = dichos[clave];
        expect(texto, clave).toBeTruthy();
        expect(texto, clave).not.toMatch(/\bluz\b|torre|viene otro|otro avión/i);
      }
  });

  it("antes de entrar se para y se mira: la manga, los animales y la pista", () => {
    const g = guionSinTorre("esperando", false);
    expect(g.icono).toBe("manga");
    for (const cosa of ["manga", "animales", "pista"])
      expect(dichos[g.clave]).toContain(cosa);
  });

  it("y a quien sale a buscarte en bici se la nombra solo si sale", () => {
    expect(dichos[guionSinTorre("abandonando", true).clave]).toContain("Jazlyn");
    expect(dichos[guionSinTorre("abandonando", false).clave]).not.toContain(
      "Jazlyn",
    );
  });
});

describe("el guion donde contesta un AFIS", () => {
  const dichos = ES_PY as Record<string, string>;

  /*
   * Un AFIS no enciende lámparas ni da permiso: informa, y quien vuela decide.
   * Si la frase del punto de espera o la de entrar hablan de una luz o de un
   * permiso, el juego enseña una torre donde no la hay.
   */
  it("en el punto de espera no hay luz que esperar ni permiso que pedir", () => {
    for (const fase of ["esperando", "autorizado"] as Fase[]) {
      const { clave } = guionAfis(fase);
      expect(clave, fase).not.toBe(GUION[fase].clave);
      expect(dichos[clave], clave).toBeTruthy();
      expect(dichos[clave], clave).not.toMatch(/\bluz\b|torre|autoriz/i);
    }
    expect(dichos[guionAfis("esperando").clave]).toMatch(/decidís vos/);
  });

  it("y lo demás es lo de siempre: en un AFIS hay tráfico, y viene otro", () => {
    for (const fase of Object.keys(GUION) as Fase[])
      if (fase !== "esperando" && fase !== "autorizado")
        expect(guionAfis(fase), fase).toBe(GUION[fase]);
  });
});

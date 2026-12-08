/**
 * **La instructora en la bajada y en la final: una acción y un objetivo.**
 *
 * Es la queja que más veces ha vuelto, y siempre con la misma forma:
 *
 * > «Bajas muy lento, métele gas; le meto gas y bajas muy rápido; ¿qué se
 * > supone que tengo que hacer?»
 *
 * > «Vas despacito», luego «bajas muy rápido»… «no es que la instructora me
 * > corrija, es que no sé lo que tengo que hacer».
 *
 * Y bajando a Gran Canaria, a la vez: *sink rate*, *airspeed low*, «metéle
 * gas» y «bajás rápido». «El avión hay que bajarlo.»
 *
 * Se arregló dos veces en el sitio equivocado —se cambió una frase, se
 * calló otra— y por eso volvía. Las frases no eran el problema: **había
 * cuatro sitios del juego dando consejos de la final cada uno por su cuenta**
 * —la banda de velocidad, la explicación del *sink rate*, los aros y el
 * tutor— y cada uno decía **el síntoma** que veía. Ninguno sabía lo que había
 * dicho el otro ni esperaba a ver qué hacía el avión. Así salen dos consejos
 * contrarios seguidos.
 *
 * Ahora hay uno solo, éste, y sigue las reglas de una instructora de verdad:
 *
 * 1. **Dice la acción y el objetivo**, no lo que pasa: «un poquito más de gas,
 *    hasta la marca», «nariz un pelín abajo, hasta ver dos blancas y dos
 *    rojas». Con **un solo mando** por consejo.
 * 2. **La técnica de la final de cualquier avión**: con el morro se lleva la
 *    senda y con el gas la velocidad. Lento y alto se arreglan a la vez
 *    bajando el morro; rápido y bajo, levantándolo. Y **lento nunca se
 *    arregla subiendo el morro**: con poca velocidad, tirar es el camino a la
 *    pérdida. Con *speed low* en la final, gas y la nariz quieta.
 * 3. **Espera el efecto** antes de volver a corregir. Un consejo dado queda
 *    esperando a que el avión responda —la aguja que acelera, el variómetro
 *    que se mueve— y **nunca va detrás otro contrario** sin que haya
 *    respondido. Lo que ya se está corrigiendo no se dice.
 * 4. **Un suceso, una voz.** Cuando el que avisa es una caja del avión —*sink
 *    rate*, *airspeed low*—, el consejo es la explicación que va detrás de la
 *    máquina, y sale de aquí igual: ver `porLaCaja`.
 *
 * Este módulo no habla ni dibuja: decide. Lo que dice cada consejo, con qué
 * frase grabada y con qué dibujo, lo pone `game.ts` con `FRASES`.
 */

import type { Senda, Velocidad } from "./perfil-vertical";
import { SIN_VER } from "./lo-que-se-nombra";

export type { Senda, Velocidad } from "./perfil-vertical";

/**
 * **Lo que se le pide a quien vuela.** Cada una es un solo mando:
 *
 * - `masGas` y `menosGas`: la palanca del gas.
 * - `frenar`: algo que frene cuando ya no queda gas que quitar —los flaps en
 *   la final, los aerofrenos en la bajada—. Cuál, lo decide quien lo dice,
 *   que sabe qué lleva el avión.
 * - `narizArriba` y `narizAbajo`: la palanca de mando, un pelín.
 * - `nivelar`: bajando por debajo del perfil, bajar más suave o nivelar un
 *   momento hasta que el perfil llegue. Nunca subir: ver `queHacer`.
 */
export type Accion =
  | "masGas"
  | "menosGas"
  | "frenar"
  | "narizArriba"
  | "narizAbajo"
  | "nivelar";

/**
 * **Con qué se lleva qué, según el avión.** Lo que pidió el ADR 0017 —«queda
 * por decidir el consejo por tipo»— y lo que dice el manual de cada uno:
 *
 * - `morroSenda`: **con el morro la senda y con el gas la velocidad.** Es
 *   como se vuela a mano un avión con gases automáticos o con mandos
 *   eléctricos, que al soltarlo sostiene su trayectoria; y en Guyrami, donde
 *   el gas es la velocidad por regla del peldaño.
 * - `morroVelocidad`: **con el morro la velocidad y con el gas la senda.** Es
 *   el avión de cables sin gases automáticos puestos, en el modelo completo:
 *   soltándolo vuelve a su velocidad compensada, y lo que lo sube o lo baja
 *   es el gas. «Pitch for airspeed, power for altitude» (FAA, *Airplane
 *   Flying Handbook*, FAA-H-8083-3C, cap. 9, la aproximación estabilizada).
 *   Ver `mandos` en `aircraft.ts` y `flight/mano.ts`.
 * - `gasVelocidad`: **el modelo sencillo de Guyrami**, donde el gas es la
 *   velocidad y el morro solo la senda (ADR 0002). Como `morroSenda`, salvo
 *   que lento es siempre gas: ahí bajar el morro no da velocidad. Medido en
 *   la bajada a Gando: lento y alto, la instructora pedía «bajá un poco la
 *   nariz» con el morro ya abajo del todo y la aguja quieta.
 */
export type Tecnica = "morroSenda" | "morroVelocidad" | "gasVelocidad";

/** Por qué se pide: lo que se ha visto. */
export type Motivo = "lento" | "rapido" | "alto" | "bajo" | "hundiendose";

export interface Consejo {
  readonly accion: Accion;
  readonly motivo: Motivo;
}

/**
 * **Los consejos que se contradicen**: el mismo mando hacia el otro lado, o
 * el gas contra lo que frena. No se dan seguidos sin que el avión haya
 * respondido al primero. Ver `ConsejoDeLaBajada`.
 */
export function contrarias(a: Accion, b: Accion): boolean {
  const par = (x: Accion, y: Accion) => (a === x && b === y) || (a === y && b === x);
  return (
    par("masGas", "menosGas") ||
    par("masGas", "frenar") ||
    par("narizArriba", "narizAbajo") ||
    par("nivelar", "narizAbajo") ||
    par("nivelar", "frenar")
  );
}

/** Qué mando toca cada acción. Uno por consejo. */
export function mandoDe(a: Accion): "gas" | "freno" | "nariz" {
  return a === "masGas" || a === "menosGas"
    ? "gas"
    : a === "frenar"
      ? "freno"
      : "nariz";
}

/** Lo que el consejero necesita ver del avión en cada paso. */
export interface Lectura {
  /**
   * Si toca aconsejar ahora: bajando hacia una pista, en la bajada del plan o
   * en la final, con el avión en manos de quien vuela. Mientras no toca no se
   * dice nada, **pero no se olvida lo dicho**: subir un momento para coger la
   * senda no es empezar otra bajada. Lo que hace olvidar es acabar la bajada
   * —tocar tierra, irse al aire, salir de ella—, y eso lo dice quien sabe
   * llamando a `reiniciar`.
   */
  readonly activo: boolean;
  /**
   * La velocidad frente a la marca, ya juzgada con su histéresis, o `null` si
   * la velocidad no es de quien vuela —los gases automáticos la llevan—.
   */
  readonly velocidad: Velocidad | null;
  /** Si va muy lejos de la marca. Ver `velocidadMuyFuera`. */
  readonly velocidadMuyFuera?: boolean;
  /**
   * La senda, ya juzgada, o `null` si no hay senda a la vista —o la lleva el
   * automático—.
   */
  readonly senda: Senda | null;
  readonly sendaMuyFuera?: boolean;
  /** Si la caja de proximidad al suelo está diciendo *sink rate*. */
  readonly hundiendose?: boolean;
  /**
   * **Si un mando lo lleva el automático**: el morro, con el automático
   * bajando por la senda; el gas, con los gases automáticos. Lo que lleva él
   * no se le pide a quien vuela —tocarlo lo suelta—, tampoco detrás de una
   * caja que canta.
   */
  readonly morroDelAutomatico?: boolean;
  readonly gasDelAutomatico?: boolean;
  /**
   * La marca de la velocidad, nudos: la de la escalera de velocidades. Si
   * salta un peldaño, lo que pasa ha cambiado aunque el avión no se haya
   * movido. Ver `sePuedeDar`.
   */
  readonly marca?: number;
  /** Si se va por la bajada del plan o por la final. Ver `Desvio.modo`. */
  readonly modo?: "bajada" | "final";
  /** Con qué se lleva qué en este avión. Sin decir, `morroSenda`. Ver `Tecnica`. */
  readonly tecnica?: Tecnica;
  /**
   * **Si el avión ya no baja más deprisa** sin coger velocidad: el gas al
   * mínimo —el de la mano o el de los gases automáticos—, o el morro abajo
   * del todo. Es la condición del «DRAG REQUIRED» de Boeing. Ver `queHacer`.
   */
  readonly alLimite?: boolean;
  /** Indicada, nudos. */
  readonly kt: number;
  /** Cómo cambia la indicada, nudos por segundo. */
  readonly aceleracion: number;
  /** Velocidad vertical, pies por minuto. */
  readonly vertical: number;
  /** El ritmo de la senda, pies por minuto, o `null` si no lo hay. */
  readonly verticalObjetivo: number | null;
  /** Lo que se va sobre la senda, en puntos, o `null`. */
  readonly desvio: number | null;
  /** Si queda gas que quitar. Sin él, lo que frena es otra cosa. */
  readonly quedaGas: boolean;
  /** Si hay con qué frenar cuando ya no queda gas: flaps o aerofrenos. */
  readonly puedeFrenar: boolean;
  /**
   * **Si «lento» lo canta una caja del avión**, y entonces su consejo llega
   * solo por `porLaCaja`, detrás de la máquina: dicho antes por la
   * instructora, la caja sonaría detrás repitiendo lo mismo, al revés del
   * orden de una cabina.
   */
  readonly lentoLoCantaLaCaja?: boolean;
  /** El paso, s. */
  readonly dt: number;
  /**
   * **Si solo se dice lo que no puede esperar**: ir lento y la explicación del
   * *sink rate*. Pasada la puerta de los quinientos pies, en la final: ahí se
   * mira la pista y se posa, y corregir la senda o la velocidad a cada
   * bamboleo es la «pesada» que no deja volar. Tampoco se celebra nada:
   * callarse ahí no es que algo se haya arreglado. Ver `mirarLaSenda` en
   * `game.ts`.
   */
  readonly soloLoUrgente?: boolean;
}

/** Lo que no puede esperar: ir lento y lo que canta la caja. */
const URGENTES: ReadonlySet<Motivo> = new Set<Motivo>(["lento", "hundiendose"]);

/**
 * **Cuánto tiene que durar lo que se ve para decir algo**, s.
 *
 * Tres segundos fuera es una tendencia, no un bache: es lo que ya pedía la
 * banda de velocidad antes de hablar. Y la mitad cuando se va muy fuera, que
 * ahí esperar es perder lo que queda para corregir.
 *
 * No es un reloj que rearme nada: es cuánto tiene que sostenerse una cosa
 * para que sea verdad. Lo que vuelve a abrir un consejo es que cambie lo que
 * pasa, nunca que pase un rato. Ver la memoria del proyecto «el reloj no
 * rearma un aviso».
 */
export const SOSTENER = 3;
export const SOSTENER_MUY_FUERA = 1.5;

/**
 * **Nunca dos consejos de la bajada en pocos segundos**, s: ocho.
 *
 * Bajando a Gando, Enrique oyó «bajá el motor» y, dos segundos después,
 * otra vez «por encima de la senda»: dos mandos distintos, cada uno con su
 * motivo, y quien vuela sin tiempo de hacer ninguno. Ocho segundos es lo que
 * tarda en decirse un consejo, en leerse su tarjeta y en verse empezar su
 * efecto. No rearma nada: un consejo que no puede darse espera, y si cuando
 * pasa el respiro ya no hace falta, no se da. Ver la memoria «el reloj no
 * rearma un aviso».
 */
export const ENTRE_CONSEJOS = 8;

/**
 * **Cuándo ha respondido el avión** a un consejo.
 *
 * Medio nudo por segundo es una aguja que se mueve de verdad, y tres nudos
 * ya ganados no son ruido. Doscientos pies por minuto en el variómetro es el
 * morro movido a propósito; y un tercio de punto menos de desvío es la senda
 * acercándose.
 */
export const RESPONDE_ACELERACION = 0.5;
export const RESPONDE_KT = 3;
export const RESPONDE_VERTICAL = 200;
export const RESPONDE_DESVIO = 0.3;

/**
 * **Lo que ya se está corrigiendo no se dice.** Algo más que una respuesta:
 * la aguja yendo hacia la marca con ganas, o el variómetro bajando trescientos
 * pies por minuto más deprisa que la senda cuando se va alto. Decirlo
 * entonces es regañar por lo que se acaba de hacer bien.
 */
export const YA_CORRIGE_ACELERACION = 0.6;
export const YA_CORRIGE_VERTICAL = 300;

/**
 * **Y el desvío que ya va hacia cero**, puntos por segundo: el rombo que se
 * acerca al medio. Dos centésimas por segundo es un punto en cincuenta
 * segundos: coger la senda desde un punto por encima bajando doscientos pies
 * por minuto más deprisa que ella, a cuatro millas, va así —a una milla, el
 * doble de rápido—. Menos que eso es el rombo quieto.
 *
 * Es la otra mitad de «lo que ya se está corrigiendo no se dice», y la que
 * faltaba: se miraba solo el variómetro frente al ritmo de la senda, y quien
 * llegaba a ella desde arriba bajando un poco más deprisa que la senda —lo
 * normal— oía igual «estás por encima» a medio punto de cogerla. Enrique, con
 * el JAZ 120: «avisa que estoy por encima cuando la estaba ya tocando».
 */
export const YA_CORRIGE_DESVIO = 0.02;

/**
 * Cuánto se suaviza el ritmo del desvío, s: un segundo. El desvío sale de la
 * posición en cada fotograma, y su derivada a pelo es ruido.
 */
const SUAVIZA_EL_DESVIO = 1;

/**
 * **Qué hay que hacer, mirando todo a la vez.** Uno solo, y el que arregla lo
 * que más importa. Ver la cabecera.
 *
 * Con *sink rate* sonando, si se va lento se pide gas —tirar sin velocidad es
 * el camino a la pérdida— y si no, nariz arriba.
 */
export function queHacer(l: Lectura, hundiendose = false): Consejo | null {
  const c = queHacerConTodo(l, hundiendose);
  if (!c) return null;
  // Y nada de lo que lleva el automático. Ver `Lectura.morroDelAutomatico`.
  const mando = mandoDe(c.accion);
  if (mando === "nariz" && l.morroDelAutomatico) return null;
  if (mando === "gas" && l.gasDelAutomatico) return null;
  return c;
}

/**
 * **Cuánto hay que ir bajando para que el perfil alto sea de aerofrenos**,
 * pies por minuto: quinientos, que es bajar de verdad. Nivelado y por encima
 * del perfil no hace falta frenar nada: hace falta empezar a bajar.
 */
export const BAJANDO_DE_VERDAD = 500;

function queHacerConTodo(l: Lectura, hundiendose: boolean): Consejo | null {
  const v = l.velocidad ?? "bien";
  const s = l.senda ?? "bien";
  const porVelocidad = l.tecnica === "morroVelocidad";
  const enElPerfil = l.modo === "bajada";
  if (hundiendose)
    return v === "lento"
      ? { accion: "masGas", motivo: "lento" }
      : porVelocidad
        ? // En el de cables, lo que frena la caída es el gas: el morro es la velocidad.
          { accion: "masGas", motivo: "hundiendose" }
        : { accion: "narizArriba", motivo: "hundiendose" };
  if (v === "lento") {
    if (l.tecnica === "gasVelocidad") return { accion: "masGas", motivo: "lento" };
    if (porVelocidad)
      // Con el morro la velocidad: abajo. Y si además se va bajo, el gas, que
      // es lo único que no empeora ninguna de las dos.
      return s === "bajo"
        ? { accion: "masGas", motivo: "lento" }
        : { accion: "narizAbajo", motivo: "lento" };
    return s === "alto"
      ? // Lento y alto: el morro abajo da velocidad y baja a la senda.
        { accion: "narizAbajo", motivo: "lento" }
      : // Lento y en la senda o bajo: gas, y la nariz quieta.
        { accion: "masGas", motivo: "lento" };
  }
  if (v === "rapido") {
    if (porVelocidad) {
      // Rápido y alto: quitar gas baja y, con el morro quieto, no acelera.
      if (s === "alto")
        return l.quedaGas
          ? { accion: "menosGas", motivo: "alto" }
          : l.puedeFrenar
            ? { accion: "frenar", motivo: "rapido" }
            : null;
      // Por debajo del perfil, el morro que frena es el que baja más suave.
      if (s === "bajo" && enElPerfil) return { accion: "nivelar", motivo: "bajo" };
      return { accion: "narizArriba", motivo: "rapido" };
    }
    // Rápido y bajo: el morro arriba frena y sube a la senda. En el perfil,
    // bajar más suave, que también frena: ahí no se sube.
    if (s === "bajo")
      return enElPerfil ? { accion: "nivelar", motivo: "bajo" } : { accion: "narizArriba", motivo: "bajo" };
    if (l.quedaGas) return { accion: "menosGas", motivo: "rapido" };
    if (l.puedeFrenar) return { accion: "frenar", motivo: "rapido" };
    // Sin gas que quitar y sin nada que frene no hay mando que pedir: si así
    // no se llega bien, es una aproximación que no va a salir, y eso lo dicen
    // los mínimos. Ver `porQueNoSeSigue`.
    return null;
  }
  if (s === "alto") {
    /*
     * **El «DRAG REQUIRED» de Boeing**: por encima del perfil, bajando, y el
     * avión ya no baja más deprisa sin coger velocidad —el gas al mínimo, o
     * el morro abajo del todo—. El ordenador de vuelo escribe eso, y lo que
     * pide son los aerofrenos (Boeing 737 FCOM, *FMC Messages*, y el FCTM,
     * cap. 4, *Descent — Speedbrakes*). Enrique, bajando a Gando desde el
     * FL184 a todo lo que daba el avión y a la velocidad de su marca: «estás
     * por encima de la senda, bajá un poquito», una y otra vez. «Estoy
     * bajando lo que me da el avión… no puede decirme que voy mal, porque
     * entonces yo ya no sé qué hacer.»
     */
    if (enElPerfil && l.alLimite && l.vertical < -BAJANDO_DE_VERDAD)
      return l.puedeFrenar ? { accion: "frenar", motivo: "alto" } : null;
    if (porVelocidad)
      return l.quedaGas
        ? { accion: "menosGas", motivo: "alto" }
        : l.puedeFrenar
          ? { accion: "frenar", motivo: "alto" }
          : null;
    return { accion: "narizAbajo", motivo: "alto" };
  }
  if (s === "bajo") {
    /*
     * **Por debajo del perfil de la bajada no se sube: se baja más suave, o
     * se nivela un momento, y el perfil llega.** Es como se coge cualquier
     * senda, desde abajo. A siete mil pies, con la ventanilla en dos mil cien
     * y Gando a nivel del mar, la instructora le dijo a Enrique «un poco bajo
     * para la pista, levantá suave»: ni era la pista ni había que subir.
     */
    if (enElPerfil)
      return porVelocidad
        ? { accion: "masGas", motivo: "bajo" }
        : { accion: "nivelar", motivo: "bajo" };
    return porVelocidad
      ? { accion: "masGas", motivo: "bajo" }
      : { accion: "narizArriba", motivo: "bajo" };
  }
  return null;
}

/** Lo que se dijo y cómo estaba el avión entonces. */
interface Dado {
  readonly consejo: Consejo;
  readonly kt: number;
  readonly vertical: number;
  readonly desvio: number | null;
  /** Cómo estaba todo al decirlo. Ver `claseDe`. */
  readonly clase: string;
  readonly muyFuera: boolean;
  readonly marca: number | null;
  readonly modo: string | null;
  respondio: boolean;
  /**
   * Si lo que lo motivó ya se arregló. **Se sigue recordando**: lo que se
   * arregló sin que el avión hiciera nada —porque la marca bajó un peldaño,
   * por ejemplo— no deja decir lo contrario enseguida.
   */
  resuelto: boolean;
}

/** Lo que el consejero devuelve en un paso. */
export type Paso = Consejo | "bien" | null;

/**
 * **El consejero de la bajada.** Un paso por fotograma con `paso`; las cajas
 * del avión piden su explicación con `porLaCaja`; un aro perdido, con
 * `porElAro`. Las tres pasan por las mismas reglas.
 */
export class ConsejoDeLaBajada {
  private dado: Dado | null = null;
  /** Lo que se querría decir y desde cuándo se sostiene. */
  private quiere: { consejo: Consejo; durante: number } | null = null;
  /** Si en esta bajada se ha corregido algo: para decir «¡eso es!» al final. */
  private huboConsejo = false;
  /** El desvío del paso anterior, puntos. Ver `YA_CORRIGE_DESVIO`. */
  private desvioAntes: number | null = null;
  /** A qué ritmo cambia el desvío, puntos por segundo, suavizado. */
  private ritmoDelDesvio = 0;
  /** Desde cuándo no se da un consejo, s. Ver `ENTRE_CONSEJOS`. */
  private desdeElUltimo = Infinity;

  /** Lo último que se dijo y si el avión respondió. Para el banco. */
  get ultimo(): (Consejo & { respondio: boolean }) | null {
    return this.dado ? { ...this.dado.consejo, respondio: this.dado.respondio } : null;
  }

  /**
   * **El último consejo, si todavía hace falta decirlo** (H201): ni arreglado
   * ni el avión ya corrigiéndolo. Es hasta cuándo vale su voz si espera turno:
   * lo que se arregló o ya se está corrigiendo no se dice. Ver
   * `yaNoEsVerdad` en `audio/boca.ts`.
   */
  get pendiente(): Consejo | null {
    const d = this.dado;
    return d && !d.resuelto && !d.respondio ? d.consejo : null;
  }

  /** Vuelo nuevo, o la bajada acabada: se olvida todo. */
  reiniciar(): void {
    this.dado = null;
    this.quiere = null;
    this.huboConsejo = false;
    this.desvioAntes = null;
    this.ritmoDelDesvio = 0;
    this.desdeElUltimo = Infinity;
  }

  /** A qué ritmo va el desvío, puntos por segundo. Ver `YA_CORRIGE_DESVIO`. */
  private seguirElDesvio(l: Lectura): void {
    if (l.desvio === null || this.desvioAntes === null || l.dt <= 0) {
      this.desvioAntes = l.desvio;
      this.ritmoDelDesvio = 0;
      return;
    }
    const ahora = (l.desvio - this.desvioAntes) / l.dt;
    const k = Math.min(1, l.dt / SUAVIZA_EL_DESVIO);
    this.ritmoDelDesvio += (ahora - this.ritmoDelDesvio) * k;
    this.desvioAntes = l.desvio;
  }

  paso(l: Lectura): Paso {
    this.desdeElUltimo += l.dt;
    this.seguirElDesvio(l);
    this.mirarLaRespuesta(l);
    if (!l.activo) {
      this.quiere = null;
      return null;
    }
    /*
     * **Lo que se arregló, se suelta.** Y si con eso todo está en su sitio y
     * había hecho falta corregir, se dice: callarse no es lo mismo que decir
     * que salió bien, y a los cuatro años esa diferencia es todo.
     */
    const d = this.dado;
    if (d && !d.resuelto && resuelto(d.consejo.motivo, l)) {
      d.resuelto = true;
      /*
       * **Y se celebra lo que hizo quien vuela**, no lo que se arregló solo:
       * si el avión no respondió —la marca bajó un peldaño, o el dato saltó—,
       * no hay nada que felicitar. Medido en el banco: un «¡eso es!» tres
       * décimas después de «metéle gas», sin que nadie hubiera tocado nada.
       */
      if (this.huboConsejo && d.respondio && todoBien(l) && !l.soloLoUrgente) {
        this.huboConsejo = false;
        this.quiere = null;
        return "bien";
      }
    }
    const quiere = queHacer(l);
    if (
      !quiere ||
      (quiere.motivo === "lento" && l.lentoLoCantaLaCaja) ||
      (l.soloLoUrgente && !URGENTES.has(quiere.motivo))
    ) {
      this.quiere = null;
      return null;
    }
    const igual =
      this.quiere &&
      this.quiere.consejo.accion === quiere.accion &&
      this.quiere.consejo.motivo === quiere.motivo;
    this.quiere = igual
      ? { consejo: quiere, durante: this.quiere!.durante + l.dt }
      : { consejo: quiere, durante: 0 };
    const hace = muyFuera(quiere, l) ? SOSTENER_MUY_FUERA : SOSTENER;
    if (this.quiere.durante < hace) return null;
    if (yaLoEstaCorrigiendo(quiere, l, this.ritmoDelDesvio)) return null;
    if (!this.sePuedeDar(quiere, l)) return null;
    return this.dar(quiere, l);
  }

  /**
   * **La explicación de lo que acaba de cantar una caja del avión**: *sink
   * rate*, *airspeed low* o *glideslope*. La caja ya esperó lo suyo para
   * cantarlo, así que aquí no se espera más; pero las reglas son las mismas:
   * si lo que tocaría es lo mismo que ya se dijo, o lo contrario sin que el
   * avión haya respondido, la máquina suena sola y la instructora calla.
   *
   * `bajo` es el modo 5 del avisador: la caja ya sabe que se va por debajo de
   * la senda del ILS, aunque la senda del juego, con su histéresis, todavía
   * no lo haya juzgado. Ver `flight/modos-3-y-5.ts`.
   */
  porLaCaja(que: "hundiendose" | "lento" | "bajo", l: Lectura): Consejo | null {
    if (!l.activo) return null;
    this.mirarLaRespuesta(l);
    const c =
      que === "hundiendose"
        ? queHacer(l, true)
        : que === "bajo"
          ? queHacer({ ...l, senda: "bajo" })
          : queHacer({ ...l, velocidad: "lento" });
    if (!c || !this.sePuedeDar(c, l)) return null;
    return this.dar(c, l);
  }

  /**
   * **Un aro perdido por arriba o por abajo.** Es una prueba de golpe de
   * cómo va la senda, y no hace falta que se sostenga: el aro ya pasó.
   */
  porElAro(donde: "alto" | "bajo", l: Lectura): Consejo | null {
    if (!l.activo) return null;
    this.mirarLaRespuesta(l);
    const c = queHacer({ ...l, senda: donde });
    if (!c || !this.sePuedeDar(c, l)) return null;
    return this.dar(c, l);
  }

  /**
   * **Lo que acaba de pedir otro, anotado como dicho.** Lo usa la cadena del
   * «¿y ahora qué?»: al cambiar la marca de peldaño dice «menos gas, hasta la
   * marca», y tres segundos después aquí se vería la velocidad lejos de la
   * marca nueva y se diría lo mismo. Es el mismo suceso, y lleva una sola
   * voz: con esto, lo que se pidió allí sigue aquí las mismas reglas —no se
   * repite mientras dure, ni va detrás lo contrario sin que el avión haya
   * respondido—. Ver `flight/siguiente-paso.ts`.
   *
   * No se celebra: no fue una corrección, fue el paso siguiente.
   */
  anotar(c: Consejo, l: Lectura): void {
    this.mirarLaRespuesta(l);
    const hubo = this.huboConsejo;
    this.dar(c, l);
    this.huboConsejo = hubo;
  }

  /**
   * **Si este consejo se puede dar ahora**, mirando el último que se dio.
   *
   * - El mismo otra vez, no mientras dure lo que lo motivó: se espera a que
   *   haga efecto. Solo si lo que pasa empeoró hasta ir muy fuera, que ya es
   *   otra cosa. Arreglado y vuelto a estropear, es otra vez.
   * - El contrario, solo si el avión respondió al primero. Así no sale nunca
   *   «metéle gas» y enseguida «quitá gas» sin que la aguja se haya movido.
   *   O si lo que se pide cambió de verdad: la marca bajó un peldaño de la
   *   escalera, o se pasó de la bajada a la final.
   * - Otro distinto, si el avión respondió, si lo primero se arregló o si
   *   cambió lo que pasa.
   */
  private sePuedeDar(c: Consejo, l: Lectura): boolean {
    const d = this.dado;
    if (!d) return true;
    if (this.desdeElUltimo < ENTRE_CONSEJOS) return false;
    if (c.accion === d.consejo.accion)
      return d.resuelto || (!d.respondio && !d.muyFuera && muyFuera(c, l));
    if (contrarias(c.accion, d.consejo.accion))
      return d.respondio || cambioElObjetivo(d, l);
    return d.respondio || d.resuelto || claseDe(l) !== d.clase;
  }

  private dar(c: Consejo, l: Lectura): Consejo {
    this.dado = {
      consejo: c,
      kt: l.kt,
      vertical: l.vertical,
      desvio: l.desvio,
      clase: claseDe(l),
      muyFuera: muyFuera(c, l),
      marca: l.marca ?? null,
      modo: l.modo ?? null,
      respondio: false,
      resuelto: false,
    };
    this.huboConsejo = true;
    this.quiere = null;
    this.desdeElUltimo = 0;
    return c;
  }

  /** Si el avión ya hizo lo que se le pidió. Ver `RESPONDE_KT`. */
  private mirarLaRespuesta(l: Lectura): void {
    const d = this.dado;
    if (!d || d.respondio) return;
    d.respondio = respondio(d, l);
  }
}

/** Si el avión respondió a lo que se le pidió. */
function respondio(d: Dado, l: Lectura): boolean {
  const desvioMejor =
    d.desvio !== null &&
    l.desvio !== null &&
    Math.abs(l.desvio) < Math.abs(d.desvio) - RESPONDE_DESVIO;
  /*
   * El gas que se pide para la senda —el avión de cables, o los aerofrenos
   * del perfil— responde en el variómetro, no en la aguja: con el morro
   * quieto, la velocidad se queda y lo que cambia es lo que se baja.
   */
  const porLaSenda = d.consejo.motivo === "alto" || d.consejo.motivo === "bajo";
  switch (d.consejo.accion) {
    case "masGas":
      return porLaSenda || d.consejo.motivo === "hundiendose"
        ? l.vertical - d.vertical > RESPONDE_VERTICAL || desvioMejor
        : l.aceleracion > RESPONDE_ACELERACION || l.kt - d.kt > RESPONDE_KT;
    case "menosGas":
    case "frenar":
      return porLaSenda
        ? d.vertical - l.vertical > RESPONDE_VERTICAL || desvioMejor
        : l.aceleracion < -RESPONDE_ACELERACION || d.kt - l.kt > RESPONDE_KT;
    case "narizArriba":
    case "nivelar":
      return l.vertical - d.vertical > RESPONDE_VERTICAL || desvioMejor;
    case "narizAbajo":
      return d.vertical - l.vertical > RESPONDE_VERTICAL || desvioMejor;
  }
}

/**
 * **Si lo que se pide cambió**, sin que el avión haya hecho nada: la marca de
 * la velocidad saltó un peldaño de la escalera —más de cinco nudos—, o se
 * pasó de la bajada del plan a la final. Ver `sePuedeDar`.
 */
function cambioElObjetivo(d: Dado, l: Lectura): boolean {
  const marca =
    d.marca !== null && l.marca !== undefined && Math.abs(l.marca - d.marca) > 5;
  const modo = d.modo !== null && l.modo !== undefined && l.modo !== d.modo;
  return marca || modo;
}

/** Si lo que motivó el consejo ya no está. */
function resuelto(m: Motivo, l: Lectura): boolean {
  switch (m) {
    case "lento":
      return l.velocidad !== "lento";
    case "rapido":
      return l.velocidad !== "rapido";
    case "alto":
      return l.senda !== "alto";
    case "bajo":
      return l.senda !== "bajo";
    case "hundiendose":
      return !l.hundiendose;
  }
}

function todoBien(l: Lectura): boolean {
  return (
    (l.velocidad === null || l.velocidad === "bien") &&
    (l.senda === null || l.senda === "bien") &&
    !l.hundiendose
  );
}

/** Si lo que lleva a este consejo va muy fuera. */
function muyFuera(c: Consejo, l: Lectura): boolean {
  return c.motivo === "lento" || c.motivo === "rapido"
    ? !!l.velocidadMuyFuera
    : c.motivo === "hundiendose"
      ? false
      : !!l.sendaMuyFuera;
}

/**
 * **Si eso ya se está haciendo.** Ver `YA_CORRIGE_ACELERACION` y
 * `YA_CORRIGE_DESVIO`.
 *
 * @param ritmoDelDesvio a qué ritmo cambia el desvío, puntos por segundo
 */
function yaLoEstaCorrigiendo(c: Consejo, l: Lectura, ritmoDelDesvio = 0): boolean {
  // Lo que se pide para la senda se ve en ella: el rombo yendo al medio.
  const subeHaciaElla =
    (l.verticalObjetivo !== null && l.vertical > l.verticalObjetivo + YA_CORRIGE_VERTICAL) ||
    (l.desvio !== null && l.desvio < 0 && ritmoDelDesvio > YA_CORRIGE_DESVIO);
  const bajaHaciaElla =
    (l.verticalObjetivo !== null && l.vertical < l.verticalObjetivo - YA_CORRIGE_VERTICAL) ||
    (l.desvio !== null && l.desvio > 0 && ritmoDelDesvio < -YA_CORRIGE_DESVIO);
  if (c.motivo === "bajo" && c.accion !== "narizArriba") return subeHaciaElla;
  if (c.motivo === "alto" && c.accion !== "narizAbajo") return bajaHaciaElla;
  switch (c.accion) {
    case "nivelar":
      return subeHaciaElla;
    case "masGas":
      return l.aceleracion > YA_CORRIGE_ACELERACION;
    case "menosGas":
    case "frenar":
      return l.aceleracion < -YA_CORRIGE_ACELERACION;
    case "narizAbajo":
      // Alto y bajando más deprisa que la senda, o con el rombo yendo al
      // medio: la va a coger. Y lento y alto ganando velocidad, igual: ya se
      // bajó el morro.
      return c.motivo === "lento"
        ? l.aceleracion > YA_CORRIGE_ACELERACION
        : (l.verticalObjetivo !== null &&
            l.vertical < l.verticalObjetivo - YA_CORRIGE_VERTICAL) ||
            (l.desvio !== null && l.desvio > 0 && ritmoDelDesvio < -YA_CORRIGE_DESVIO);
    case "narizArriba":
      return c.motivo === "hundiendose"
        ? false
        : (l.verticalObjetivo !== null &&
            l.vertical > l.verticalObjetivo + YA_CORRIGE_VERTICAL) ||
            (l.desvio !== null && l.desvio < 0 && ritmoDelDesvio > YA_CORRIGE_DESVIO);
  }
}

/**
 * **Cómo está todo**, en una palabra: la velocidad y la senda juzgadas, con
 * una marca si van muy fuera. Que cambie es «que cambie algo que pasa», lo
 * único que deja dar un consejo distinto sin esperar la respuesta al
 * anterior.
 */
function claseDe(l: Lectura): string {
  return `${l.velocidad ?? "-"}${l.velocidadMuyFuera ? "!" : ""}/${l.senda ?? "-"}${l.sendaMuyFuera ? "!" : ""}`;
}

// ── Lo que se dice ────────────────────────────────────────────────────

/**
 * **El objetivo que se nombra**, que es lo que se ve y a lo que se apunta:
 *
 * - `marca`: la muesca magenta de la cinta de velocidad —«la marca rosa»—.
 * - `papi`: las cuatro luces al costado de la pista —dos blancas y dos
 *   rojas—, o las dos del APAPI —una blanca y una roja—. Solo donde las hay
 *   y se ven.
 * - `senda`: el rombo del desvío vertical en la pantalla de vuelo, en el
 *   avión que lo lleva —ver `equipoDeSenda`—.
 * - `aro`: los aros de la lección de aterrizar, en casa.
 * - `ritmo`: la marca del ritmo en el variómetro.
 * - `nada`: nada a lo que apuntar **que se vea ahora**: se dice la acción sin
 *   el «hasta». Ver `flight/lo-que-se-nombra.ts`.
 */
export type Objetivo = "marca" | "papi" | "senda" | "aro" | "ritmo" | "nada";

/** Una frase grabada concreta: la clave y cuál de sus formas. */
export interface Forma {
  readonly clave: string;
  /** La forma número tal de `audio/variantes.ts`; cero es la de `i18n`. */
  readonly forma: number;
}

/**
 * Lo que se dice para un consejo con un objetivo.
 *
 * Si no hay ni nueva ni grabada —los aerofrenos sin marca a la que
 * apuntar—, la tarjeta lleva el dibujo y la palabra corta, y la voz calla.
 */
export interface Frase {
  /**
   * **La frase nueva**, que nombra la acción y el objetivo. Se dice si
   * tiene su grabación; si no, una de `grabadas`.
   */
  readonly nueva: string | null;
  /**
   * **Las que ya están grabadas y sirven**, porque nombran la acción. Una de
   * ellas, si hay varias. `[]` si ninguna sirve: entonces el consejo se ve
   * en la tarjeta y la voz se calla, que una frase sin grabar es muda.
   */
  readonly grabadas: readonly Forma[];
  /** La palabra corta de la tarjeta, para el peldaño que lee una palabra. */
  readonly corta: string;
}

const UNA = (clave: string, forma = 0): Forma => ({ clave, forma });

/**
 * **Qué se dice para cada acción, según a qué se apunta.**
 *
 * Las grabadas que sirven: «Venís lento: metéle gas» nombra el gas; «Bajá el
 * motor», también; «Vamos lentos: bajá un poco la nariz» es justo lo que se
 * pide lento y alto; «Bajás muy de golpe: levantá un poco la nariz», lo del
 * *sink rate*. De las formas de los aros se quedan las que piden un solo
 * mando: «Venís bajo. Tirá un poquito y un toque de motor» pide dos.
 */
export function fraseDe(
  c: Consejo,
  objetivo: Objetivo,
  frena: "flaps" | "aerofrenos",
  /**
   * **Por qué senda**: la del perfil de la bajada (`VDEV`) o la de la final.
   * Las del perfil hablan del perfil, no de la pista: «un poco bajo para la
   * pista» a siete mil pies no es verdad. Sin decir, la de la final.
   */
  modo: "bajada" | "final" = "final",
  /**
   * **Y qué luces son**: las cuatro del PAPI o las dos del APAPI, que en la
   * senda no se ven «dos blancas y dos rojas» sino una de cada. Cada frase
   * del PAPI tiene la suya del APAPI, con la misma clave acabada en `Apapi`.
   */
  indicador: "papi" | "apapi" = "papi",
): Frase {
  const perfil = modo === "bajada";
  const luces = objetivo === "papi";
  const deLasLuces = (clave: string): string =>
    indicador === "apapi" ? clave.replace(/Papi$/, "Apapi") : clave;
  /*
   * **Y lo que no se ve, no se nombra** (272, 273): sin el rombo ni las luces a
   * la vista —`objetivo` «nada»—, la misma frase sin el «hasta», que es su
   * `SIN_VER`. Lo decide quien la dice, que sabe qué hay en la pantalla; ver
   * `decirElConsejo` en `game.ts` y `flight/lo-que-se-nombra.ts`.
   */
  const porLaSenda = (delPerfil: string, conLuces: string, conRombo: string): string =>
    perfil
      ? objetivo === "senda"
        ? delPerfil
        : (SIN_VER[delPerfil] ?? delPerfil)
      : luces
        ? deLasLuces(conLuces)
        : objetivo === "senda"
          ? conRombo
          : (SIN_VER[conRombo] ?? conRombo);
  /** La del perfil o la de la final, si se ve con qué apuntar; si no, `null`. */
  const siSeVe = (delPerfil: string, conLuces: string, conRombo: string): string | null =>
    objetivo === "senda" || luces ? porLaSenda(delPerfil, conLuces, conRombo) : null;
  switch (c.accion) {
    /*
     * **La marca, solo donde hay marca.** La cinta de los de cristal la lleva
     * y los pictogramas de los pequeños también; el anemómetro redondo de una
     * avioneta, no. Ahí se dice la grabada, que nombra el gas sin apuntar a
     * una marca que no existe.
     */
    case "masGas":
      /*
       * **El gas por la senda**, en el avión de cables: lo que lo sube o lo
       * baja es el gas. Ninguna grabada lo pide sin decir «venís lento», que
       * no es lo que pasa: se ve en la tarjeta y la voz espera su grabación.
       */
      if (c.motivo === "bajo")
        return {
          nueva: porLaSenda(
            "vuelo.consejo.masGasPerfil",
            "vuelo.consejo.masGasPapi",
            "vuelo.consejo.masGasSenda",
          ),
          grabadas: [],
          corta: "palabra.masGas",
        };
      if (c.motivo === "hundiendose")
        return { nueva: "vuelo.consejo.masGasSuave", grabadas: [], corta: "palabra.masGas" };
      return {
        nueva: objetivo === "marca" ? "vuelo.consejo.masGas" : null,
        grabadas: [UNA("vuelo.lentoYBajo")],
        corta: "palabra.masGas",
      };
    case "menosGas":
      if (c.motivo === "alto")
        return {
          nueva: porLaSenda(
            "vuelo.consejo.menosGasPerfil",
            "vuelo.consejo.menosGasPapi",
            "vuelo.consejo.menosGasSenda",
          ),
          grabadas: [UNA("tutor.slow")],
          corta: "palabra.menosGas",
        };
      return {
        nueva: objetivo === "marca" ? "vuelo.consejo.menosGas" : null,
        grabadas: [UNA("tutor.slow")],
        corta: "palabra.menosGas",
      };
    case "frenar":
      // Los aerofrenos del perfil: el «DRAG REQUIRED». Ver `queHacer`.
      if (c.motivo === "alto" && frena === "aerofrenos")
        return {
          nueva:
            objetivo === "senda"
              ? "vuelo.consejo.aerofrenosPerfil"
              : "vuelo.consejo.aerofrenosPerfil.sinVer",
          grabadas: [],
          corta: "palabra.aerofrenos",
        };
      return frena === "flaps"
        ? { nueva: null, grabadas: [UNA("vuelo.pediFlaps")], corta: "palabra.flaps" }
        : {
            nueva:
              objetivo === "marca" ? "vuelo.consejo.aerofrenos" : "vuelo.consejo.aerofrenos.sinVer",
            grabadas: [],
            corta: "palabra.aerofrenos",
          };
    /*
     * **Por debajo del perfil, bajar más suave o nivelar**: ninguna grabada
     * lo dice —las de los aros piden subir—, así que hasta tener la suya se
     * ve y no se oye.
     */
    case "nivelar":
      return {
        nueva:
          objetivo === "senda"
            ? "vuelo.consejo.nivelarPerfil"
            : "vuelo.consejo.nivelarPerfil.sinVer",
        grabadas: [],
        corta: "palabra.nivela",
      };
    case "narizAbajo": {
      if (objetivo === "aro")
        return {
          nueva: null,
          grabadas: [UNA("vuelo.aroAlto"), UNA("vuelo.aroAlto", 1), UNA("vuelo.aroAlto", 2), UNA("vuelo.aroAlto", 3)],
          corta: "palabra.narizAbajo",
        };
      // La del perfil no nombra la pista: de las de los aros, la que no la nombra.
      const grabadas =
        c.motivo === "lento" ? [UNA("vuelo.planeoLento")] : [UNA("vuelo.aroAlto", 1)];
      return {
        nueva:
          c.motivo === "lento"
            ? objetivo === "marca"
              ? "vuelo.consejo.narizAbajoMarca"
              : null
            : siSeVe(
                "vuelo.consejo.narizAbajoPerfil",
                "vuelo.consejo.narizAbajoPapi",
                "vuelo.consejo.narizAbajoSenda",
              ),
        grabadas,
        corta: "palabra.narizAbajo",
      };
    }
    case "narizArriba": {
      // Rápido en el de cables: con el morro la velocidad.
      if (c.motivo === "rapido")
        return {
          nueva:
            objetivo === "marca"
              ? "vuelo.consejo.narizArribaMarca"
              : "vuelo.consejo.narizArribaMarca.sinVer",
          grabadas: [],
          corta: "palabra.narizArriba",
        };
      // En el perfil no se sube: se baja más suave. Ver `nivelar`.
      if (perfil && c.motivo !== "hundiendose")
        return {
          nueva:
            objetivo === "senda"
              ? "vuelo.consejo.nivelarPerfil"
              : "vuelo.consejo.nivelarPerfil.sinVer",
          grabadas: [],
          corta: "palabra.nivela",
        };
      if (c.motivo === "hundiendose")
        return {
          nueva: objetivo === "ritmo" ? "vuelo.consejo.narizArribaRitmo" : "vuelo.consejo.narizArribaSuave",
          grabadas: [UNA("vuelo.bajasRapido")],
          corta: "palabra.narizArriba",
        };
      if (objetivo === "aro")
        return {
          nueva: null,
          grabadas: [UNA("vuelo.aroBajo"), UNA("vuelo.aroBajo", 2), UNA("vuelo.aroBajo", 3)],
          corta: "palabra.narizArriba",
        };
      return {
        nueva:
          objetivo === "papi"
            ? deLasLuces("vuelo.consejo.narizArribaPapi")
            : objetivo === "senda"
              ? "vuelo.consejo.narizArribaSenda"
              : null,
        grabadas: [UNA("vuelo.aroBajo", 3)],
        corta: "palabra.narizArriba",
      };
    }
  }
}

/**
 * **Lo que dice la cabina en el peldaño de arriba**, en inglés: el canto de
 * quien vuela al lado o el de la caja del avión. Ver `Game.cantar`.
 *
 * *Airspeed low* es de una caja; *airspeed*, *too high, come down* y *too
 * low, climb* son de la tripulación; *sink rate* lo canta la caja por su
 * cuenta y aquí solo se le pone la explicación.
 */
export function cantoDe(
  c: Consejo,
  cajaDeLento: boolean,
  modo: "bajada" | "final" = "final",
): string | null {
  /*
   * **Y por debajo del perfil de la bajada, ninguno**: *too low, climb* es de
   * la final, y en el perfil no se sube. Ahí la tarjeta, y en los peldaños de
   * abajo la instructora. Ver `queHacer`.
   */
  if (modo === "bajada" && c.motivo === "bajo") return null;
  return CANTOS[c.motivo === "lento" && cajaDeLento ? "lentoConCaja" : c.motivo];
}

const CANTOS = {
  lentoConCaja: "airspeed low",
  lento: "airspeed",
  rapido: "airspeed",
  alto: "too high, come down",
  bajo: "too low, climb",
  hundiendose: "sink rate",
} as const;

/**
 * Todos los cantos que puede pedir el consejero, para que la prueba de las
 * tomas de cabina los vea: viven aquí y no en `game.ts`. Ver `cabina.test.ts`.
 */
export const CANTOS_DEL_CONSEJO: readonly string[] = Object.values(CANTOS);

/**
 * Una ventana al estado, **solo en desarrollo**.
 *
 * Existe porque comprobar el rodaje desde fuera exige saber dónde está el
 * avión y por dónde va la ruta, y sin esto la única forma de mirar era una
 * captura. El primer intento de comprobación automática rodó tan mal que
 * despegó de la plataforma a doscientos por hora sin que nadie se enterara.
 *
 * `import.meta.env.DEV` la borra del paquete que se publica: no es una puerta
 * trasera, es un banco de pruebas.
 *
 * ## Por qué vive aquí y no en `game.ts`
 *
 * Eran seiscientas líneas dentro de un fichero de casi siete mil, y ninguna de
 * ellas llega al navegador de quien juega. Sacarlas es el primer corte de #30
 * y el más barato: no hay decisión de diseño que tomar, porque esto no decide
 * nada — solo mira.
 *
 * Lo que sí trae es una consecuencia, y conviene decirla: **las piezas del
 * juego que esta ventana lee dejaron de ser `private`**. Son las partes de las
 * que el juego está hecho —el vuelo, el terreno, la cámara, el HUD, el plan— y
 * ahora se ven desde aquí. Lo demás sigue guardado.
 *
 * Si alguna cambia de nombre, esto deja de compilar, que es justo lo que se
 * quiere: la alternativa era un `as unknown as` y enterarse en la pista.
 */
import { pendienteAlAterrizar, pendienteAlDespegar } from "../world/pendiente-de-la-pista";
import { HelicopteroComoModelo } from "../flight/fdm-helicoptero";
import { velocidadesEnTierra } from "../flight/velocidades-en-tierra";
import { esDeChorro, propulsionDe } from "../flight/aircraft";
import type { Termica } from "../flight/termicas";
import { seSigueEnV1 } from "../flight/lo-que-se-dice-al-despegar";
import { comoSeRecogen } from "../flight/flaps-de-despegue";
import { codificarRejilla, ficheroDelPavimento } from "../world/pavimento-horneado";
import {
  Box3,
  InstancedMesh,
  Matrix4,
  Raycaster,
  Vector2,
  Vector3,
  type Object3D,
} from "three";
import type { Game } from "../game";
import type { Plano } from "../flight/motor-del-pasaje";
import { CAMERA_MODES } from "../cameras";
import { PANELES_DEL_VUELO, type PanelDelVuelo } from "../ui/paneles";
import { bankAngleOf, pitchAngleOf } from "../ui/actitud";
import { airDensity, indicatedAirspeed } from "../flight/atmosphere";
import { amortiguaElMorro, autoridadDelTimon } from "../flight/piloto-automatico";
import { t, type TranslationKey } from "../i18n";
import { cabeceraEnUso } from "../world/terrain";
import { oaciDe } from "../world/scenarios";
import { sendaDeLaCabecera } from "../world/sendas-publicadas";
import { enEjesDePista } from "../world/rumbo";
import { vistaDesdeLaOtraCabecera } from "../world/umbral-desplazado";
import {
  cifrasDeLaCabina,
  rotulosDeLaCabina,
  ultimaCartaDeLaCabina,
} from "../world/pantallas-cabina";
import type { Intruso } from "../flight/tcas";
import type { Galon } from "../flight/galones";
import { familiaDe } from "../ui/familia";
import { ilustracionPedida } from "../ui/ilustraciones";
import type { Lluvia } from "../world/meteo";
import {
  alturaDeEdificio,
  enElPavimento,
  esAfis,
  helipuertosDe,
  paraUnAvion,
  sinTorre,
} from "../world/aerodrome";
import { laDibujaLaGranja } from "../world/granja";
import { glbDePrueba } from "../world/glb-de-prueba";
import {
  escalaDelCircuitoDe,
  formaDelCircuito,
  loPublicado,
  verticesDelCircuito,
} from "../world/circuito";
import { guardarAjuste, leerAjustes, type Ajustes } from "../ui/ajustes";
import { leerGafas } from "../flight/gafas";
import {
  carreraHastaVr,
  distanciaDeAterrizaje,
  rodaduraDeFrenada,
  velocidadDeToma,
} from "../flight/carrera";
import { InstructorGrabado } from "../audio/instructor-grabado";
import { pistaEnCastellano, pistaEnPiezas, rellenoDe } from "../flight/matricula";
import { BOCA } from "../audio/boca";
import { esDeLaMegafonia } from "../audio/turnos";
import { conPasaje, conTripulacion } from "../audio/megafonia";
import { planeoDe } from "../flight/sin-motor";
import { PilotoDelDescenso } from "../flight/despresurizacion";
import { laCuentaDe } from "../flight/avisos-de-altura";
import { vfeDeAterrizaje } from "../flight/limites";
import { conUnMotor, maniobraCon, perdidaCon } from "../flight/velocidades-de-despegue";
import { muescasDeLaPalanca } from "../flight/flaps";
import { esSelloDelViaje } from "../flight/lo-que-se-toca";
import { gasDeSubida } from "../flight/gases-automaticos";
import { OndasDeMontana, type Inversion } from "../flight/ondas";

/**
 * **El campo en el que el banco aterriza por la otra punta**, o `null`.
 *
 * La pista en uso la fija el viento y el piloto del banco vuela siempre a ella.
 * Pero se aterriza también por la contraria —con el viento en calma, o con
 * permiso—, y así llegó Enrique a Fuerteventura: la 01 en uso y la toma por la
 * 19. Lo que se rompió después —la raya a la espalda, sin coche ni señalero—
 * no lo veía ningún banco, porque ningún banco llegaba por ahí. Con esto, las
 * sondas de final y de pista de ese campo contestan con la otra cabecera y el
 * mismo piloto aterriza al revés. Lo pone `OGA_OTRA_PUNTA=1` en
 * `verificar-vuelo-entero.mjs`; el juego no se entera de nada.
 */
let porLaOtraPunta: string | null = null;

/** La misma pista, vista por quien entra por la otra cabecera. */
function alReves<
  T extends { heading: number; desplazado?: number; desplazadoEnfrente?: number },
>(p: T): T {
  return vistaDesdeLaOtraCabecera(p);
}

/**
 * Un punto en final de un campo cualquiera, a `d` metros de su umbral en uso y
 * sobre su eje. Con `d` negativo, hacia dentro de la pista.
 *
 * **Del umbral de aterrizar**, que con el umbral desplazado está pista
 * adentro: es desde donde se vuela la final y adonde apunta la senda. Lo que
 * mide un banco en final —cuánto queda, a qué altura se cruza, dónde se tocó—
 * se mide contra él. `desplazado` dice cuánto asfalto queda por detrás, hasta
 * la punta. Ver `umbral-desplazado.ts`.
 */
function puntoDeFinalEn(
  campo: ReturnType<Game["campoParaBanco"]>,
  d: number,
  suelo: (x: number, z: number) => number,
): {
  x: number;
  z: number;
  h: number;
  suelo: number;
  cabecera: string | null;
  desplazado: number;
} | null {
  const pista = campo?.aerodromo?.runways[0];
  if (!campo || !pista) return null;
  const nombre = cabeceraEnUso(campo.escenario);
  const con = Object.entries(pista.thresholds).filter((e) => e[1]?.xy);
  if (con.length < 2) return null;
  const enUso = nombre ? con.findIndex(([n]) => n === nombre) : 0;
  // Y la otra cabecera, si este es el campo en el que se entra al revés.
  const i =
    campo.escenario.id === porLaOtraPunta ? (enUso === 0 ? 1 : 0) : enUso;
  const umbral = con[i >= 0 ? i : 0]![1]!;
  const entrada = umbral.xy!;
  const salida = con[(i >= 0 ? i : 0) === 0 ? 1 : 0]![1]!.xy!;
  const l = Math.hypot(salida[0] - entrada[0], salida[1] - entrada[1]) || 1;
  const ux = (salida[0] - entrada[0]) / l;
  const uy = (salida[1] - entrada[1]) / l;
  const desplazado = Math.max(0, Math.min(umbral.displacedM ?? 0, l / 2));
  const x = entrada[0] + ux * (desplazado - d);
  const y = entrada[1] + uy * (desplazado - d);
  return {
    x,
    z: -y,
    h: (Math.atan2(ux, uy) + 2 * Math.PI) % (2 * Math.PI),
    suelo: suelo(x, -y),
    cabecera: nombre,
    desplazado,
  };
}

export function abrirLaVentanaDePruebas(juego: Game): void {
  if (!import.meta.env.DEV) return;
  (globalThis as { __oga?: unknown }).__oga = {
    estado: () => juego.flight.state,
    /**
     * **El helicóptero**, si es lo que se vuela: el rotor, los mandos que le
     * llegan con su estabilización, la actitud, el colectivo del estacionario
     * y dónde está su helipuerto. `null` en un avión. Lo usa
     * `scripts/ver-helicoptero.mjs`.
     */
    helicoptero: () => {
      const f = juego.flight;
      if (!(f instanceof HelicopteroComoModelo)) return null;
      const r = f.modelo.rotor();
      const sitio = helipuertosDe(juego.scenario.aerodrome)[0] ?? null;
      return {
        nr: r.vueltasPorUno,
        par: r.par,
        rpm: (r.vueltas * 60) / (2 * Math.PI),
        mandos: { ...f.modelo.mandosAhora() },
        actitud: f.modelo.actitud(),
        estacionario: f.gasPara(0),
        helipuerto: sitio ? { x: sitio[0], z: -sitio[1] } : null,
        anguloDelRotor: juego.aircraftMesh.rotores?.angulo ?? null,
        // Si lo que se dibuja es el modelo de verdad (con el rotor del kit de arte) o la silueta de cajas.
        modeloDeVerdad: juego.aircraftMesh.deVerdad === true,
        percance: juego.percance,
        // Para el banco del sonido: qué ficha vuela, el aire que cruza el disco y lo que suena.
        ficha: f.modelo.ficha.id,
        flujo: r.flujo,
        avance: r.avance,
        sonido: juego.audio.rotorQueSuena(),
      };
    },
    /**
     * **Para el rotor del helicóptero posado**, con los motores parados: para ver
     * las palas caídas. Lo usan las capturas del rotor.
     */
    pararElRotor: () => {
      const f = juego.flight;
      if (!(f instanceof HelicopteroComoModelo)) return false;
      juego.input.controls.engineOn = false;
      f.modelo.reset({ position: f.state.position.clone(), heading: f.state.heading, rotorEnMarcha: false });
      return true;
    },
    /**
     * La tarjeta del avión: abrirla o cerrarla como al tocar la placa, y
     * cuánto ha pintado su visor. Lo usa `verificar-rendimiento.mjs` para
     * medir el vuelo con ella abierta y cerrada.
     */
    tarjetaDelAvion: () => ({
      abierta: juego.tarjeta?.abierta ?? false,
      pintadas: juego.tarjeta?.pintadas ?? 0,
    }),
    alternarTarjeta: () => juego.abrirLaTarjeta(),
    fase: () => juego.faseAnunciada,
    // Los mandos, para poder pilotar desde una comprobación sin pasar por el
    // teclado: cada tecla enviada desde fuera cuesta un viaje de ida y vuelta
    // al navegador, y rodar ciento cuarenta metros así tardaba minutos.
    /** Los mandos, para poder mirarlos desde una comprobación. */
    controles: () => juego.input.controls,
    /**
     * **Y la palanca de gases de la pantalla**, que no es el gas: el tope de
     * rodaje recorta el gas y la palanca se queda donde la dejó el dedo. Un
     * banco que pilota con el dedo mide lo que movió el dedo aquí, no en
     * `controles`. Ver `flight/palanca-de-gas.ts`.
     */
    palancaDeGas: () => ({
      gas: juego.input.palancaDeGas,
      marcas: [...juego.input.marcasDeLaPalanca],
    }),
    /**
     * **Y la palanca del tren**, que no es un mando como los otros.
     *
     * El tren no se pone: **se pide**, y tarda diez segundos en llegar. Por eso
     * no vale escribir `controls.tren` —eso es la posición, no la orden— y
     * hacía falta una sonda aparte. Sin ella el banco no podía meter ni sacar
     * el tren, y el reactor volaba entero con las patas fuera y aterrizaba sin
     * haberlas pedido nunca. Ver `alternarTren` en `flight/input.ts`.
     */
    pedirTren: (fuera: boolean) => {
      if (juego.input.trenQueSePide !== fuera) juego.input.alternarTren();
    },
    /**
     * **Y la palanca de flaps**, por lo mismo que la del tren: los flaps
     * tardan en llegar, así que `controls.flaps` es dónde están y no lo que
     * se ha pedido. Escribirlo desde fuera los teletransporta, que es
     * justo lo que un piloto no puede hacer. Ver `flight/flaps.ts`.
     */
    pedirFlaps: (donde: number) => juego.input.ponerPalancaDeFlaps(donde),
    palancaDeFlaps: () => juego.input.palancaDeFlaps,
    /**
     * **Dónde va el compensador para despegar**: la marca y su franja, o
     * `null` si este avión, en este peldaño, no tiene compensador que poner.
     * Es la franja que pinta el indicador TRIM en la espera, y el banco la
     * usa como quien juega: llevando la aguja ahí. Ver
     * `flight/compensador-de-despegue.ts`.
     */
    compensadorDeDespegue: () => juego.compensadorDeDespegueParaBanco(),
    /**
     * **El centrado que vuela**, m hacia la cola: el que pide la hoja de carga
     * del hangar o de la dirección (`Game.centradoDeAhora`) y el que tiene
     * puesto el modelo de vuelo (`ponerCentrado`). Cero los dos con la carga
     * de su ficha. Ver `flight/centrado.ts`.
     */
    centrado: () => ({
      juego: juego.centradoDeAhora(),
      modelo: (juego.flight as { centradoAhora?: () => number }).centradoAhora?.() ?? null,
    }),
    /**
     * **Lo que va en las ruedas**, de 0 a 1, o `null` con el modelo sencillo,
     * que no lo sabe. El banco del vuelo entero mide la frenada contra eso.
     */
    pesoEnLasRuedas: () => juego.flight.pesoEnLasRuedas?.() ?? null,
    /** Lo hecho con la lista de antes de despegar y la recogida. */
    listaDelDespegue: () => juego.flapsDelDespegueParaBanco,
    /** Lo que se le ha pedido al tren: la orden, no la posición. */
    trenQueSePide: () => juego.input.trenQueSePide,
    /**
     * **Qué sostiene la mano** del teclado y del dedo, y dónde se pinta la
     * palanca del aire. Ver `flight/mano.ts`.
     */
    mano: () => ({
      alabeo: juego.input.mano.llevaAlabeo,
      cabeceo: juego.input.mano.llevaCabeceo,
      palanca: juego.input.mano.palanca(),
    }),
    /**
     * Cuántos hitos del paisaje lleva señalados el vuelo.
     *
     * Es lo único que se puede mirar desde fuera de una cosa que es voz y
     * tarjeta: el número sube cuando la comandante dice «a la izquierda, el
     * Teide». Ver `flight/lo-que-se-ve.ts`.
     */
    ventanilla: () => juego.hitosSenalados,
    /**
     * **La raya del alisio** (#87): si hay raya cerca, si ya se señaló en este
     * vuelo, de qué isla, y cuántas veces se le ha explicado a este perfil. Ver
     * `world/lado-verde-y-seco.ts`.
     */
    raya: () => juego.rayaParaBanco,
    /**
     * **La ilustración de la historia**: con un sitio la pone, con `null` la quita y
     * sin nada dice cuál hay y dónde quedó —placa o esquina, y su caja en
     * píxeles de pantalla—. Los bancos la ponen a mano para medirla sin
     * esperar a que la comandante la cuente. Ver `ui/ventana-de-historia.ts`.
     * Con `ilustracion:<clave>`, la ilustración de la escena de pasaje: ver
     * `ui/ilustraciones.ts`.
     */
    historia: (sitio?: string | null) => {
      const ilustrada = sitio ? ilustracionPedida(sitio) : null;
      if (ilustrada !== null) juego.hud.historia.mostrarIlustracion(ilustrada);
      else if (sitio) juego.hud.historia.mostrar(sitio);
      else if (sitio === null) juego.hud.historia.quitar();
      return juego.hud.historia.estado;
    },
    /** La cota que da la foto sin filtrar, para comprobar lejos del aeropuerto. */
    cotaCruda: (x: number, z: number) =>
      juego.teselas?.medidaDirecta(x, z) ?? null,
    /**
     * De qué color se ven las luces del PAPI ahora mismo —las cuatro, o las
     * dos del APAPI—, **de la de fuera a la de junto a la pista**, que es como
     * las lee quien llega con el PAPI a su izquierda: en la senda, «blanca
     * blanca roja roja».
     */
    papi: () => {
      // El del campo que se tiene debajo: en el de llegada, el suyo.
      const m = juego.papiDeAhora?.grupo.getObjectByName("papi") as
        { count: number; instanceColor?: { array: ArrayLike<number> } } | undefined;
      const a = m?.instanceColor?.array;
      if (!m || !a) return null;
      // Azul alto es blanco; azul bajo es rojo. Es la separación que hay. Y la
      // malla las guarda de la de junto a la pista hacia fuera: se dan al revés.
      return Array.from({ length: m.count }, (_, k) =>
        a[k * 3 + 2]! > 0.5 ? "blanca" : "roja",
      ).reverse();
    },
    /**
     * Dónde está la cinta verde respecto del suelo, en metros.
     *
     * Existir no basta: sus cotas van horneadas, así que puede estar
     * perfectamente construida y **enterrada** bajo el asfalto. Un número
     * cerca de cero es que se ve; muy negativo, que está debajo.
     */
    cintaGuia: () => {
      const g = juego.plan?.grupo;
      if (!g) return null;
      const alturas: number[] = [];
      g.traverse((o) => {
        const geo = (o as { geometry?: { attributes?: { position?: never } } })
          .geometry;
        const pos = geo?.attributes?.position as
          | {
              count: number;
              getX(i: number): number;
              getY(i: number): number;
              getZ(i: number): number;
            }
          | undefined;
        if (!pos) return;
        for (let i = 0; i < pos.count; i += 7) {
          alturas.push(
            pos.getY(i) - juego.terrain.sampleHeight(pos.getX(i), pos.getZ(i)),
          );
        }
      });
      if (!alturas.length) return { vertices: 0, sobreElSuelo: null };
      alturas.sort((a, b) => a - b);
      return {
        vertices: alturas.length,
        sobreElSuelo: alturas[Math.floor(alturas.length / 2)]!,
      };
    },
    /**
     * Pone el avión en un sitio, de verdad.
     *
     * **Y hace falta que sea el modelo quien lo ponga.** Escribir en
     * `estado()` mueve el avión y le deja la velocidad puesta: el banco de
     * pruebas colocaba la avioneta en el puesto y allí seguía a treinta
     * metros por segundo, así que la máquina de fases no daba el vuelo por
     * terminado y una comprobación buena salía en rojo por culpa del banco.
     *
     * Esto llama al `reset` del modelo, que es lo que usa el propio juego
     * para colocar el avión al empezar una lección.
     */
    /*
     * Y **el rumbo, si se pide**: sin él, colocar el avión en un sitio nuevo
     * le dejaba el morro donde lo tuviera de antes. En el banco eso ponía el
     * avión en el eje de la pista mirando al campo, y lo que se medía luego
     * —seguir la raya de la salida— era en realidad recuperarse de un
     * atravesado que nadie había hecho. Sin argumento se comporta como
     * siempre.
     */
    colocar: (
      x: number,
      y: number,
      z: number,
      velocidad: number,
      rumbo?: number,
    ) =>
      juego.flight.reset({
        position: new Vector3(x, y, z),
        heading: rumbo ?? juego.flight.state.heading,
        airspeed: velocidad,
      }) ??
      (() => {
        juego.dichoDeLaToma = false;
        /*
         * Y se levanta el percance, si lo había: colocar el avión en otro
         * sitio es empezar otra situación, y una partida congelada no puede
         * sobrevivir a un teletransporte. Sin esto, una prueba del banco que
         * termina en percance dejaba **todas las de después** midiendo un
         * avión que no se mueve. Solo el percance: un vuelo terminado sigue
         * terminado, como siempre.
         */
        if (juego.percance) juego.partida.volverAVolar();
        juego.hud.cerrarFinDeVuelo();
        /*
         * **Y lo que se seguía del avión de antes se olvida.** Ver
         * `colocadoParaBanco`. Medido dos veces, las dos con el salto leído
         * como vuelo:
         *
         * - En `verificar-vuelo.mjs`, en Los Rodeos, pasando por encima de un
         *   aro justo después de la corta final a veinticuatro metros: el
         *   detector de frustradas seguía armado con lo más bajo de antes, y
         *   el tirón del teletransporte daba por hecha una frustrada de ciento
         *   sesenta metros que nadie voló —«going around, good decision», la
         *   senda callada y el banco sin tarjeta que corrigiera—, una vez de
         *   cada ocho.
         * - En el vuelo entero de El Hierro a La Gomera con el JAZ 60, al
         *   cruzar a la final de diez kilómetros: dos kilómetros de salto en
         *   un ciclo del TCAS son dos mil metros por segundo de acercamiento,
         *   y daba «traffic, traffic» a dos del circuito a nueve y a dieciséis
         *   kilómetros, que no se acercaban. Uno así, nombrado y retirado
         *   antes de la muestra siguiente, es el que el banco contaba como
         *   nombrado sin estar en el mundo. Con un salto de 2,5 km hacia uno
         *   quieto a quince, sin olvidar: aviso; olvidando: ninguno.
         *
         * La final de la torre, igual: su `reiniciar` es para esto, «o se
         * puso el avión en otro sitio».
         */
        juego.colocadoParaBanco();
      })(),
    /** Si la torre está mandando frustrar ahora mismo. Para el banco. */
    aproximacionManda: () => juego.laAproximacion?.mandanFrustrar ?? false,
    /** El tope de velocidad de este avión a esta altura, m/s. Para el banco. */
    limiteDeVelocidad: () => juego.flight.limiteDeVelocidad(),
    /** Y cuál de los dos topes manda ahora. Ver `topeDeVelocidad`. */
    quienLimita: () => juego.flight.quienLimita(),
    /** El escenario entero, para poder mirarle el aeródromo medido. */
    escenario: () => juego.scenario,
    /** El viario de la ciudad, para comprobar que no se construye encima. */
    vias: () => juego.scenario.ciudad?.vias ?? [],
    /** Los galones ganados en este vuelo, para comprobarlos desde el banco. */
    galones: () => juego.galones.lista,
    /**
     * La hoja de la instructora con estas partes marcadas, en el HUD y, si se
     * pide, en el final del vuelo. Para mirarla sin volar. Ver `ui/hoja.ts`.
     */
    hojaParaBanco: (lista: string[], enElFinal = false) =>
      juego.ensenarLaHojaParaBanco(lista as never, enElFinal),
    /** Y la manga del HUD con las barras de otro grado. */
    gradoParaBanco: (barras: number, clave: string) =>
      juego.hud.ponerGrado(barras, clave as TranslationKey),
    /** Y la pantalla del ascenso, con las barras de antes ya cosidas. */
    ascensoParaBanco: (barras: number, nombre: string, antes: number) =>
      juego.hud.mostrarAscenso(barras, nombre, "", antes),
    /** Los bultos con los que se choca, para poder apuntarles desde el banco. */
    bultos: () => juego.bultos,
    /** Segundos que le quedan al aviso de bulto. Para el banco. */
    avisoDeBulto: () => juego.avisandoDelBulto,
    /**
     * Si el coche del sígame ya se ha echado a un lado. Para el banco.
     *
     * Apartado deja de ser un atropello —ver `yaSeAparto`—, así que la
     * comprobación de «no se le atropella» tiene que dejar de mirarlo
     * también: si no, mide un coche aparcado al lado del puesto.
     */
    cocheApartado: () => juego.sigueme.yaSeAparto,
    /**
     * A cuánto va el coche por delante de este avión, m. Para el banco: es lo
     * que dice si un «a treinta metros» es cerca o es debajo del morro. Ver
     * `adelantoDelSigueme`.
     */
    adelantoDelCoche: () => juego.adelantoDelSigueme,
    /**
     * Si quien sale a buscarte va en bici. Para el banco.
     *
     * Cambia la regla entera: al coche no se le adelanta y atropellarlo es un
     * percance; **a la bici se le deja sitio y ella se aparta**, porque un
     * coche que se lleva un golpe es un chiste y una persona no. Ver `cede`
     * en `Game` y `construirBici`. Un banco que mida las dos con la misma
     * vara falla donde el juego hace lo que tiene que hacer.
     */
    enBici: () => juego.sigueme.enBici,
    /**
     * Quien sale a buscarte, entero: su grupo, para mirar si está **en la
     * escena** y no solo si él cree que se le ve. Ver
     * `verificar-llegadas.mjs`.
     */
    sigueme: () => juego.sigueme,
    /** Por dónde va el avión en su ruta, m. Ver `avanceEnLaRuta`. */
    avanceEnLaRuta: () => juego.plan?.avanceEnLaRuta ?? 0,
    /*
     * La lista de paneles que se abren encima del vuelo.
     *
     * La lee `verificar-acceso`, y ese es todo el motivo de que exista: el
     * banco tenía su propia copia escrita a mano, con cuatro de los seis, y
     * los dos que faltaban llevaban meses sin encierro del foco y sin
     * Escape sin que nadie lo midiera. Ahora quien añada un panel a la
     * tabla lo mete en el banco sin enterarse. Ver `ui/paneles.ts` y #70.
     */
    paneles: () =>
      PANELES_DEL_VUELO.map((p: PanelDelVuelo) => ({
        id: p.id,
        caja: p.caja,
        congela: p.congela ?? true,
      })),
    /**
     * Cómo anda el sonido, y qué ha sonado la concha desde la última vez
     * que se preguntó. Se vacía al leerlo, que es lo que hace fácil medir
     * «lo que sonó al pulsar esto» y no «lo que ha sonado en todo el rato».
     */
    sonido: () => ({
      ...juego.audio.comoVa(),
      concha: juego.loQueSonoLaConcha.splice(0),
    }),
    /**
     * El reloj del juego, en segundos, desde que arrancó la partida.
     *
     * Los bancos median el tiempo contando sus propias vueltas: «cien
     * milisegundos por vuelta, luego esto son doce segundos». Es mentira en
     * cuanto la máquina va cargada —seis pestañas de Chrome a la vez, que es
     * como se pasa un barrido entero— y es mentira del todo con el reloj
     * acelerado. Aquí está el número de verdad.
     */
    reloj: () => juego.relojDelJuego,
    /**
     * Pone el reloj del juego a ir más deprisa.
     *
     * Para los bancos, y con un motivo muy concreto: el vuelo entero son
     * ocho minutos de reloj por escenario y son siete escenarios. Devuelve
     * lo que quedó puesto, que puede no ser lo pedido — ver `acelerar`.
     */
    acelerar: (veces: number) => juego.acelerar(veces),
    /**
     * **La demostración de la escena de pasaje**, para el banco: una con
     * gracia aunque sus frases esperen toma —en el juego no saldría hasta
     * grabarlas— o `null` para la del sorteo. Se pide antes de que empiece la
     * demostración. Ver `flight/demostracion-con-gracia.ts`.
     */
    demostracion: (forma: Parameters<typeof juego.ponerLaDemostracionParaBanco>[0]) =>
      juego.ponerLaDemostracionParaBanco(forma),
    /**
     * Qué aeronave se está volando y **con qué se está dibujando**.
     *
     * Lo segundo es lo que hacía falta: el modelo de verdad se carga si está
     * y, si no, el juego sigue con las cajas sin decir nada. Es la regla de
     * la casa —que falte un recurso externo no puede dejar a nadie sin
     * volar— y su reverso es que nadie se entera de que se apagó. Pasó: la
     * aeronave cambió de identificador, el fichero se quedó con el nombre
     * viejo, y el salto visual más grande del juego se fue en silencio.
     */
    avion: () => ({
      id: juego.aircraft.id,
      nombre: juego.aircraft.name,
      /*
       * Si lleva pasaje, y con él megafonía: sin ella la comandante no tiene
       * a quién hablar. Ver `conPasaje`.
       */
      conPasaje: conPasaje(juego.aircraft.mass),
      // Si lleva tripulación de cabina: toboganes, servicio. Ver `conTripulacion`.
      conTripulacion: conTripulacion(juego.aircraft.mass),
      // «fábrica» y no «cajas»: el respaldo dejó de ser media docena de
      // cajas el día que hubo fábrica paramétrica. Ver #68.
      dibujo: juego.aircraftMesh.deVerdad ? "modelo" : "fábrica",
      /*
       * **Y sus velocidades**, que el banco necesita para volarlo.
       *
       * El piloto de `verificar-vuelo-entero` las llevaba escritas a mano —sube
       * a 34, crucero 50, rota a 27— y eran las del JAZ 20. Con la flota en
       * cinco aviones eso dejó de ser una simplificación y pasó a ser un error:
       * al turbohélice le mandaba subir a 34 metros por segundo, que está **por
       * debajo de su velocidad de pérdida**. Se comía la pista entera de
       * Tenerife Norte sin llegar a despegar.
       */
      rotacion: juego.aircraft.rotationSpeed,
      /*
       * Y **cuánto ángulo da cada décima de palanca**, que es lo que el
       * piloto del banco necesita para no tirar hasta el avisador. En este
       * modelo la palanca manda ángulo de ataque —`cm0 + cmα·α + cmδ·δ = 0`
       * en equilibrio—, así que con estos tres números se sabe cuánta es
       * demasiada sin esperar a verlo. Ver `limitarElAngulo` en
       * `verificar-vuelo-entero`.
       */
      cabeceo: {
        cm0: juego.aircraft.aero.cm0,
        cmAlpha: juego.aircraft.aero.cmAlpha,
        cmElevator: juego.aircraft.aero.cmElevator,
      },
      // La Vref de su peso de ahora, que es la que vuela el juego (H114); la de la ficha, al lado.
      aproximacion: juego.vrefDeAhora(),
      aproximacionDeLaFicha: juego.aircraft.approachSpeed,
      crucero: juego.aircraft.cruiseSpeed,
      // Y a qué vuela el circuito, que es lo que el banco tiene que volar
      // en él. Ver `velocidadDeCircuito` en `aircraft.ts`.
      circuito: juego.aircraft.velocidadDeCircuito,
      /*
       * Y su envergadura, que es con lo que se escala el modelo y por tanto lo
       * único con lo que se puede comprobar que **entró derecho**. Ver
       * `verificar-cabina`.
       */
      envergadura: juego.aircraft.wingSpan,
      /** Cuántos motores lleva, que es cuántos relojes tiene que haber. */
      motores: juego.aircraft.motores,
      /*
       * **Y qué se vuela con uno parado**: la V2 del de transporte o la línea
       * azul del bimotor de pistón. El banco del motor parado los vuela
       * distinto, como sus manuales. Ver `verificar-emergencias.mjs`.
       */
      conUnMotor: juego.aircraft.motores > 1 ? conUnMotor(juego.aircraft).nombre : null,
      /*
       * Si su manual decide el despegue con V1, que es donde se dice «ya
       * despegamos: seguí». Ver `flight/lo-que-se-dice-al-despegar.ts`.
       */
      seSigueEnV1: seSigueEnV1(juego.aircraft),
      /**
       * Y qué los mueve: hélice, chorro o rotor. El piloto del banco recoge un
       * turbohélice quitando el gas poco a poco y un reactor cortándolo de
       * golpe, como se hace de verdad. Ver `recoger` en
       * `verificar-vuelo-entero.mjs`.
       */
      propulsion: propulsionDe(juego.aircraft),
      // Y el gas con el que sube su manual: ver `gasDeSubida` (H57).
      gasDeSubida: gasDeSubida(juego.aircraft),
      /*
       * Y **lo que mide su tren**, que es la diferencia entre las ruedas y el
       * origen del avión. Sin esto no se puede comprobar desde fuera si un
       * avión ha nacido apoyado o flotando: el mismo metro y medio sobre el
       * terreno es estar en el suelo para uno y estar en el aire para otro.
       */
      tren: juego.aircraft.gearHeight,
      /*
       * Y si lleva las cajas que hablan —el radioaltímetro con su cuenta, el
       * avisador de terreno—: sin ellas, una sola palabra de la cuenta es un
       * fallo. Ver `laCuentaDe`.
       */
      avisosHablados: juego.aircraft.avisosHablados,
      // Y cuáles: cada clase canta los suyos, y uno de otra es un fallo.
      cuenta: laCuentaDe(juego.aircraft).map((e) => e.dice),
      // Y si solo la canta sin ILS delante, como el *five hundred* del TAWS de
      // un turbohélice: con ILS no suena, y no es un fallo.
      cuentaSoloSinIls: !!juego.aircraft.cuentaSoloSinIls,
      /*
       * **Y sus límites de configuración**, que el piloto del banco necesita
       * para aterrizar un reactor.
       *
       * Un reactor es limpio: al ralentí en descenso mantiene la velocidad, y
       * sin flaps ni tren no hay forma de frenarlo. El banco no los tocaba
       * nunca —ponía `flaps: 0` al empezar y ya— y el JAZ 90 llegaba a la pista
       * a 108 m/s con una aproximación de 68. Para sacarlos hay que saber
       * **a qué velocidad se puede**, que es lo que dicen estos dos.
       */
      trenRetractil: juego.aircraft.trenRetractil,
      // Y lo que tarda su tren, a salir y a entrar. Ver `verificar-tren`.
      tardaElTren: juego.aircraft.tardaElTren,
      /*
       * Y a qué rueda, m/s: en recta, en las largas, en los virajes y por una
       * salida rápida. El banco mide el rodaje contra esto y no contra un
       * número para todos. Ver `flight/velocidades-en-tierra.ts`.
       */
      rodaje: velocidadesEnTierra(juego.aircraft),
      llevaFlaps: juego.aircraft.llevaFlaps,
      vleKt: juego.aircraft.vleKt,
      // La de los flaps de aterrizaje, que es la que mira el piloto del banco
      // para sacarlos del todo. La placa entera, al lado.
      vfeKt: vfeDeAterrizaje(juego.aircraft.vfePorMuesca),
      vfePorMuesca: juego.aircraft.vfePorMuesca,
      /**
       * Y **lo que el propio juego calcula que le cuesta despegar**, m.
       *
       * De esta cuenta sale `cabeEn`, o sea qué aviones se ofrecen en cada
       * campo. Sacarla fuera es lo que permite comprobar desde el banco que lo
       * que el avión hace de verdad se parece a lo que su ficha promete; sin
       * eso, la regla puede estar diciendo que un JAZ 120 no cabe en El Hierro
       * mientras el avión despega tan ricamente. Ver `verificar-carrera.mjs`.
       */
      carreraHastaVr: carreraHastaVr(juego.avionConPeso()),
      /** Y lo que le cuesta pararse desde el umbral, m. */
      aterrizajeEn: distanciaDeAterrizaje(juego.avionConPeso()),
      /**
       * **Y lo que pesa ahora**, kg, con lo que hay en los depósitos, y sin
       * nada en ellos. Las tres cuentas de aquí arriba y de aquí abajo van con
       * este peso, que es el que vuela. Ver `masaConCombustible`.
       */
      masa: juego.masaDeAhora(),
      masaSinCombustible: juego.aircraft.masaSinCombustible,
      /*
       * Y **la frenada sola**, sin el planeo: los metros de rodadura y la
       * velocidad a la que se posa.
       *
       * De las dos sale la deceleración que este avión es capaz de dar
       * —`v²/2s`— y con ella un banco puede calcular cuánto tiene que costar
       * pararse desde cualquier velocidad, en vez de llevar un número a mano.
       * Y hace falta: el banco de frenos llevaba «se para en seis metros»
       * escrito de cuando el modelo sencillo frenaba a más de un g, y se quedó
       * en rojo el día que la frenada se hizo realista — exigiendo la avería.
       * Ver `rodaduraDeFrenada` en `flight/carrera.ts`.
       */
      frenadaEn: rodaduraDeFrenada(juego.avionConPeso()),
      tomaA: velocidadDeToma(juego.aircraft),
      /*
       * **Y su pérdida limpia**, indicada, m/s, con el peso de ahora: la vara
       * con la que el piloto del banco decide a qué sube con el ala limpia y
       * cuándo recoge los flaps de despegue. Subía a la Vr más un quince por
       * ciento, que es una velocidad de flaps de despegue, con el ala ya
       * limpia: 1,13 a 1,2 veces esta pérdida, y el «stall, stall» al poco de
       * despegar en el JAZ 50, el 60 y el 90 (#192).
       */
      perdidaLimpia: perdidaCon(juego.avionConPeso(), 0),
      /*
       * **Y la de maniobra de cada muesca de su palanca**, indicada, m/s, con
       * el peso de ahora: a lo que vuela el banco con esos flaps puestos. El
       * viento en cola lo volaba a la Vref más quince nudos, la misma con
       * cualquier muesca, y con la Vref de la FAA el JAZ 90 quedaba ahí a 1,19
       * veces su pérdida con quince grados de flaps: «stall, stall» virando en
       * Los Rodeos (enmienda H25a del ADR 0027). Ver `maniobraCon`.
       */
      maniobraPorMuesca: muescasDeLaPalanca(juego.aircraft).map((f) =>
        maniobraCon(juego.avionConPeso(), f),
      ),
      /*
       * **Y cuándo se recogen los flaps de despegue**: sobre el suelo en pies
       * y la indicada en nudos, lo mismo que la lista le pide a quien juega.
       * El piloto del banco se los quitaba a la avioneta a los treinta metros,
       * a la velocidad que llevara (enmienda H34d del ADR 0027).
       */
      recogeLosFlaps: comoSeRecogen(juego.avionDeLaVref(), esDeChorro(juego.aircraft)),
      /*
       * Y los colores de su ficha, que es quien manda sobre el modelo.
       *
       * Un `.glb` trae sus propios materiales, así que el cargador lo
       * repinta con esto al abrirlo. `verificar-librea` compara lo uno con
       * lo otro sobre el material que se va a pintar de verdad.
       */
      librea: {
        casco: juego.aircraft.appearance.body,
        capo: juego.aircraft.appearance.accent,
        detalle: juego.aircraft.appearance.trim,
        // La deriva, que es la del capó si la ficha no le da una suya.
        cola:
          juego.aircraft.appearance.cola ?? juego.aircraft.appearance.accent,
        // Y las aletas, igual. Ver `AircraftAppearance.remate`.
        remate:
          juego.aircraft.appearance.remate ?? juego.aircraft.appearance.accent,
        // Y el motivo de la cola, si lo lleva. Ver `world/librea.ts`.
        motivo: juego.aircraft.appearance.motivo ?? null,
      },
    }),
    /**
     * Cómo está puesto el avión: alabeo y cabeceo, en radianes.
     *
     * El estado de vuelo lleva la orientación como cuaternión, que es lo
     * correcto por dentro y lo inservible desde fuera. Y hace falta: un
     * piloto automático que manda alerón **sin mirar cuánto está inclinado**
     * no vira, entra en espiral — el alerón manda velocidad de alabeo, no
     * inclinación, así que sostenerlo es seguir girando sobre el eje hasta
     * quedarse boca abajo. Le pasó al piloto del banco en Guaraní: viraba
     * para volver, la inclinación crecía sola y bajaba de 168 a 39 metros
     * con la palanca pidiendo subir.
     */
    actitud: () => ({
      alabeo: bankAngleOf(juego.flight.state.orientation),
      cabeceo: pitchAngleOf(juego.flight.state.orientation),
    }),
    /** Cuántas veces el juego ha decidido decir «ya podés tocar». */
    vecesQueDijoToca: () => juego.vecesQueDijoToca,
    /**
     * Cambiar un ajuste desde fuera, por el camino de verdad. Para el banco.
     *
     * Y **por el camino de verdad** es la parte que importa: escribe el ajuste
     * donde se escribe y llama a `aplicarAjustes`, igual que pulsar la fila.
     * La alternativa —que el banco pusiera `data-contraste` en la raíz a mano—
     * mediría la hoja de estilos y no el juego: pasaría igual de bien el día
     * que la fila de ajustes dejara de estar conectada.
     */
    ponerAjuste: (cual: keyof Ajustes, valor: string) => {
      guardarAjuste(cual, valor as never);
      juego.aplicarAjustes(leerAjustes());
    },
    /** Las gafas de sol: si se han ganado y si se llevan. Para el banco. */
    gafas: () => leerGafas(),
    /**
     * Los sellos con nombre: los ganados, los que esperan su celebración y
     * los celebrados en esta sesión, con cómo iba el avión. Para el banco.
     */
    sellos: () => juego.sellosParaBanco,
    /** Qué tarjeta hay puesta ahora mismo. Para el banco. */
    tarjeta: () => juego.hud.senal.puesto,
    /** Cómo está el TERR INHIBIT. Ver `atenderAlTerrInhibit` en `game.ts`. */
    terrInhibit: () => juego.terrInhibitParaBanco,
    /**
     * El modo inicio: el paso, la fase, si el mundo espera, la última frase y
     * con qué mando se dibuja. Ver `scripts/verificar-inicio.mjs`.
     */
    inicio: () => juego.inicioParaBanco,
    /**
     * **El kit de viaje, ya**: la tripulante lo trae sin esperar a la bajada.
     * Para mirar los juegos sin volar media hora; el vuelo entero lo da en su
     * momento. Ver `flight/kit-de-viaje.ts`.
     */
    darElKit: () => juego.darElKitParaBanco(),
    /** **Lo de antes de ver el mundo, saltado**: para mirar la consola sin esperar dos minutos de láminas. */
    saltarLaApertura: () => juego.saltarLaAperturaParaBanco(),
    /** La luz verde, a otro ritmo o en otro peldaño: ver `Game.luzVerdeParaBanco`. */
    juegoDeLaTorre: (o: { ritmo?: number; peldano?: "dibujo" | "palabra" | "cifra" | "cabina" }) => juego.luzVerdeParaBanco(o),
    /** El hilo musical: lo que decide y lo que suena. Ver `audio/hilo-musical.ts`. */
    musica: () => juego.musicaParaBanco,
    /** La canción de la luz verde: lo que pide el kit y lo que suena. Ver `audio/cancion.ts`. */
    cancion: () => juego.cancionParaBanco,
    /*
     * Cómo anda la voz del instructor: cuántas piezas grabadas tiene
     * cargadas y qué fue lo último que se le pidió decir.
     *
     * Existe porque el pack de voz es una tubería entera —bajarlo,
     * descodificarlo, montarlo y tocarlo— cuyo contenido todavía no existe,
     * y una tubería que no se puede mirar desde fuera es una tubería que no
     * se ha probado. Ver `audio/instructor-grabado.ts`.
     */
    voz: () => ({
      piezas: juego.instructor.cuantasPiezas,
      porVoz: juego.instructor.piezasPorVoz,
      // Y cómo va la bajada: desde que los manifiestos llegan primero, saber
      // quién dice qué ya no quiere decir que sus piezas estén bajadas.
      pack: juego.instructor.estadoDelPack,
      // Y quién preguntó qué hay grabado antes de saberlo. Ver `sabeLoGrabado`.
      preguntadasSinSaber: [...juego.instructor.preguntadasSinSaber],
      ultima: juego.instructor.loUltimo,
      hablando: juego.instructor.hablando,
    }),
    /**
     * Y lo último que dijo **cada boca**, no solo la instructora.
     *
     * `voz().ultima` mira la instructora, y con eso no se puede comprobar que
     * la torre haya dicho algo: son objetos distintos. Es la misma ceguera que
     * dejó cinco frases de torre grabadas sin que sonara ninguna —resolver la
     * clave no es lo mismo que decirla en un vuelo—, y sin esta sonda el banco
     * no sabe distinguir las dos cosas.
     */
    dicho: () => {
      const salida: Record<string, string | null> = {};
      for (const [quien, boca] of Object.entries(juego.bocas)) {
        salida[quien] =
          boca instanceof InstructorGrabado ? boca.loUltimo : null;
      }
      return salida;
    },
    /**
     * Y pedirle que diga una frase, para poder oírla sin volar hasta ella.
     *
     * Media docena de las frases grabadas solo salen en un momento concreto
     * del vuelo —«pará en la doble raya», «salí de la pista»—, y probar el
     * pack esperando a que llegue ese momento es probarlo una vez cada tres
     * minutos. Ver `verificar-voz.mjs`.
     */
    decirlo: (clave: string) =>
      juego.instructor.decir(t(clave as TranslationKey), clave),
    /**
     * Qué boca dice esta frase y **con qué pack**, o `null` si le toca a la
     * voz del navegador.
     *
     * Es la sonda que faltaba el día que se grabaron seis voces y solo sonó
     * una: cada boca tiene su propio objeto, y hasta hoy tres de las cuatro no
     * miraban las grabaciones ni una sola vez.
     */
    quienDice: (clave: string, relleno?: Record<string, string>) => {
      const salida: Record<string, string | null> = {};
      for (const [quien, boca] of Object.entries(juego.bocas)) {
        salida[quien] =
          boca instanceof InstructorGrabado ? boca.vozDe(clave, relleno) : null;
      }
      return salida;
    },
    /**
     * Cómo se llama el otro avión en **este** vuelo.
     *
     * Estaba escrito a mano dentro de las cinco grabaciones, así que era el
     * mismo avión siempre y en todas partes. Ahora se sortea por vuelo y se
     * monta letra a letra, y el banco necesita ver las tres cosas: lo que se
     * lee, la matrícula, y con qué piezas se monta lo que se oye. Ver
     * `flight/matricula.ts`.
     */
    /**
     * Todo lo que se le fue pidiendo a cada boca, en orden.
     *
     * `dicho()` da lo último, y con el reloj a doce eso no basta: la carrera de
     * despegue entera cabe en dos fotogramas y entre V1 y Vr no hay ninguno.
     * Ver `historial` en `instructor-grabado.ts`.
     */
    /** Lo que ve el detector de V1. Ver `sondaDeV1` en `hud.ts`. */
    v1: () => juego.hud.sondaDeV1,
    /** Por dónde salió cada canto de cabina. Ver `cantados` en `game.ts`. */
    cantados: () => [...juego.cantados],
    /** Lo que enseña la radio de hablar: activa y reserva. Ver `laRadioDeHablar` en `game.ts`. */
    radioDeHablar: () => juego.laRadioDeHablar(),
    /** Lo que enseña el transpondedor: código, modo y si es de emergencia. Ver `elTranspondedor` en `game.ts`. */
    transpondedor: () => juego.elTranspondedor(),
    /**
     * **Dónde está en la página lo tocable del plano** de ese tipo, con ese
     * rótulo si se da, para tocarlo con el dedo desde el banco. Ver
     * `tocablesDelPlano` en `ui/mapa.ts`.
     */
    dondeTocarEnElPlano: (tipo: string, rotulo?: string) => {
      const m = juego.hud.mapa as unknown as {
        tocablesDelPlano(): { tipo: string; cx: number; cy: number; rotulo: string | null }[];
        encima: HTMLCanvasElement | null;
        enPantalla: number;
      };
      const t = m.tocablesDelPlano().find((x) => x.tipo === tipo && (!rotulo || x.rotulo === rotulo));
      const lienzo = m.encima;
      if (!t || !lienzo) return null;
      const r = lienzo.getBoundingClientRect();
      const aPlano = m.enPantalla / r.width;
      return { rotulo: t.rotulo, x: r.left + t.cx / aPlano, y: r.top + t.cy / aPlano };
    },
    /**
     * Lo que se pidió en cada recogida —la nariz, el gas o los dos—, que es lo
     * que obedece el piloto obediente. Ver `pedidosDeLaRecogida` en `game.ts`.
     */
    pedidosDeLaRecogida: () => [...juego.pedidosDeLaRecogida],
    /** Lo que el cuadro resalta ahora y su edad. Ver `flight/lo-que-cambia.ts`. */
    resaltes: () => juego.resaltesParaBanco,
    /** Lo que leyó `LoQueCambia` en cada paso, con lo que vio cambiar. Ver `mirarLoQueCambia`. */
    lecturasDelCambio: () => [...juego.lecturasDelCambioParaBanco],
    /** Lo que la boca tiró y por qué. Ver `descartadas` en `boca.ts`. */
    descartadas: () => [...BOCA.descartadas],
    /**
     * Lo que la boca tiró por reloj, sin tope: quién hablaba al pedirlo, qué
     * sonó mientras esperaba y cuánto esperó (H201). Ver `caducadas` en `boca.ts`.
     */
    caducadas: () => BOCA.caducadas.map((c) => ({ ...c, sonaron: [...c.sonaron] })),
    /**
     * Lo que se echó de una cola llena, sin tope, con lo que había dentro y por
     * qué no se echaba cada una (H213). Ver `echadas` en `boca.ts`.
     */
    echadas: () => BOCA.echadas.map((e) => ({ ...e, cola: [...e.cola] })),
    /**
     * **Sin instructora**, aunque el cuaderno no tenga el grado y sin tocar
     * el perfil: un banco no puede pedir antes diez aterrizajes. Ver
     * `flight/sin-instructora.ts`.
     */
    sinInstructora: (sin: boolean) => juego.sinInstructoraParaBanco(sin),
    /** Lo que el modo sin instructora no dejó decir, en orden. */
    calladas: () => [...juego.calladasParaBanco],
    /** Y la pregunta del principio, para mirarla. */
    preguntarSinInstructora: () => {
      juego.sinInstructoraParaBanco(true);
      juego.preguntarSiVuelaSinInstructora();
    },
    /**
     * Quién tiene la palabra y qué espera turno, ahora mismo. Para las trazas
     * del banco: con `habladas` se sabe qué sonó; con esto, qué esperaba
     * mientras tanto y en qué orden.
     */
    bocaAhora: () => ({
      ocupada: BOCA.ocupada,
      espera: (
        BOCA as unknown as { cola: { clave?: string }[] }
      ).cola.map((c) => c.clave ?? "?"),
      ultima: BOCA.habladas[BOCA.habladas.length - 1]?.clave ?? "",
    }),
    /**
     * Y la conversación en orden: qué sonó y cuándo, en segundos desde la
     * primera frase. Con esto y `descartadas` se lee un amontonamiento de
     * voces desde fuera. Ver `habladas` en `boca.ts`.
     */
    habladas: () => {
      const cero = BOCA.habladas[0]?.t ?? 0;
      return BOCA.habladas.map(
        (h) => `${((h.t - cero) / 1000).toFixed(1)}s ${h.clave}`,
      );
    },
    /**
     * Cuántas frases se han dicho en total, también las que ya no caben en
     * `habladas`. Con esto se sabe cuáles de las últimas son nuevas.
     */
    habladasTotal: () => BOCA.cuantasHabladas,
    /**
     * **Y lo que sonó por la megafonía**, con la misma hora que `habladas`.
     *
     * La comandante y la tripulación hablan por su propia boca —ver
     * `MEGAFONIA` en `boca.ts`— y el volcado de voces no las veía: el guion
     * de la cabina, del puesto a la despedida, no se podía leer en orden.
     */
    /**
     * **Si toca arrancar**: con tripulación, después del crosscheck. El piloto
     * del banco espera a esto en el puesto, como uno de verdad. Ver
     * `listoParaArrancarParaBanco`.
     */
    listoParaArrancar: () => juego.listoParaArrancarParaBanco,
    /** La lista de después del aterrizaje leída, punto por punto y con su hora. */
    listaTrasLaToma: () => juego.listaLeidaParaBanco.slice(),
    /**
     * **Lo que contó la comandante en el crucero**, con su hora y su altura,
     * y la forma de pedirlo sin grabar para mirar cuándo saldría. Ver
     * `contarLaVidaDeCabina` y `momentosSinGrabarParaBanco` en `game.ts`.
     */
    momentosDeCrucero: () => juego.momentosDichos.map((m) => ({ ...m })),
    momentosSinGrabar: (si: boolean) => {
      juego.momentosSinGrabarParaBanco = si;
    },
    /**
     * **Cuándo tocó y cuándo se contó cada porqué**: la cabina estéril, los
     * nudos y los platos. Ver `contarLosPorques` en `game.ts`.
     */
    porques: () => juego.porquesContados.map((p) => ({ ...p })),
    /**
     * **Lo que pasó con la voz de cada paso de la cadena** que se dio por
     * hablado: pedido, sonó o se cayó y por qué, con su hora. Ver
     * `pasosHablados` en `game.ts`.
     */
    pasosHablados: () => juego.pasosHablados.map((p) => ({ ...p })),
    megafonia: () => {
      /*
       * Ahora va en el mismo turno que la radio —ver `MEGAFONIA` en
       * `boca.ts`—, así que se saca de lo hablado por su clave.
       */
      const cero = BOCA.habladas[0]?.t ?? 0;
      return BOCA.habladas
        .filter((h) => esDeLaMegafonia(h.clave))
        .map((h) => `${((h.t - cero) / 1000).toFixed(1)}s ${h.clave}`);
    },
    /**
     * **La turbulencia del camino de este vuelo** y lo volado, y la forma de
     * pedir una: `ponerTurbulencia([{ desde, hasta, intensidad, como, capa }])`
     * por lo volado desde el despegue. Ver `flight/turbulencia-del-vuelo.ts`.
     */
    turbulencia: () => juego.turbulenciaParaBanco,
    /**
     * **La velocidad de turbulencia**: lo que se pidió en este vuelo, la marca
     * de ahora y si la pone la turbulencia. Ver `pedirLaVelocidadEnTurbulencia`.
     */
    velocidadEnTurbulencia: () => juego.velocidadEnTurbulenciaParaBanco,
    /**
     * **El guion de turbulencia que saldría con otra semilla**, con los datos
     * de este vuelo. Ver `flight/guion-de-turbulencia.ts`.
     */
    guionDeTurbulencia: (semilla: number) => juego.guionParaBanco(semilla),
    /** Y los de muchos vuelos seguidos por la misma ruta, sin repetir el de antes. */
    guionesSeguidos: (cuantos: number, semilla: number) =>
      juego.guionesSeguidosParaBanco(cuantos, semilla),
    /** Las ráfagas de ahora: si se está en una racha y lo que sopla. Ver `flight/rafagas.ts`. */
    rafagas: () => juego.rafagasParaBanco,
    /**
     * **El ala que se dobla**: cuánto ha subido la punta, m, y con qué se
     * dobla. `null` en el avión que no la dobla. Ver `world/ala-que-se-dobla.ts`.
     */
    ala: () => {
      const a = juego.aircraftMesh.ala;
      return a
        ? {
            punta: a.flexion.punta,
            porG: a.flexion.porG,
            hz: a.flexion.hz,
            piezas: a.piezas,
            raiz: a.raiz,
            largo: a.largo,
            estaciones: a.estaciones.length,
          }
        : null;
    },
    ponerTurbulencia: (zonas: Parameters<Game["ponerTurbulencia"]>[0]) =>
      juego.ponerTurbulencia(zonas),
    /**
     * **Lo que dijo la voz de la máquina**, con la misma hora que `habladas`:
     * la cuenta y los avisos de las cajas no pasan por la boca, y sin esto
     * el volcado de voces no los veía. Ver `audio/maquina.ts`.
     */
    /**
     * Lo que mira la caja de los modos 3 y 5 y cómo está, o `null` en el avión
     * que no la lleva. Ver `modos3y5ParaBanco` en `game.ts`.
     */
    modos3y5: () => juego.modos3y5ParaBanco,
    /** La cortante de viento: el F medio de la caja del modo 7, el aviso y el reventón. Ver `cortanteParaBanco`. */
    cortante: () => juego.cortanteParaBanco,
    /**
     * **El aire de la ladera ahora**: lo que sube el viento de ladera, la
     * brisa y cuántas cotas lleva pedidas, con el viento del parte. Ver
     * `flight/ladera.ts`.
     */
    ladera: () => {
      const l = juego.aireDeLaLadera;
      return {
        subeAhora: l.subeLaLadera,
        brisa: { ...l.brisa },
        cotas: l.cotasPedidas,
        viento: juego.vientoParaLaLadera(),
      };
    },
    /**
     * **Lo que subiría el viento de ladera en un punto**, m/s, a esa altura
     * sobre el suelo y con el viento del parte —o el que se le dé—, sin mover
     * el avión ni tocar lo guardado. Para medir los sitios.
     */
    laderaEn: (x: number, z: number, sobreElSuelo: number, viento?: { x: number; z: number }) =>
      juego.aireDeLaLadera.subidaEn(x, z, sobreElSuelo, viento ?? juego.vientoParaLaLadera()),
    /** **La cota que ve el aire de la ladera**, m: la del terreno con el agua como lámina. */
    cotaDelAire: (x: number, z: number) => juego.aireDeLaLadera.cotaEn(x, z),
    /**
     * **La onda de montaña ahora**: lo que sube en el avión, si el campo está
     * listo, lo que tardó su cuenta y con qué `N`. Ver `flight/ondas.ts`.
     */
    onda: () => {
      const o = juego.ondas;
      return {
        subeAhora: o.subeLaOnda,
        listo: o.listo,
        cuentas: o.cuentas,
        ultimaCuentaMs: o.ultimaCuentaMs,
        n: juego.nDeLaOnda(),
        viento: juego.vientoParaLaLadera(),
        // El rotor aquí y el meneo entero, σ_w en m/s. Ver «El rotor» en `flight/ondas.ts`.
        rotorAhora: juego.rotorAhora,
        meneo: juego.meneoParaBanco,
        rotorMasFuerte: { ...o.rotorMasFuerte },
        inversion: juego.inversionDeLaOnda(),
      };
    },
    /**
     * **El rotor con otro viento**, sin tocar el del juego: un campo nuevo
     * como `ondaConViento`, y lo que sacude el rotor en cada punto
     * `[x, z, altura sobre el agua, sobre el suelo]`, con el sitio donde la
     * presión de la onda más se acerca a la amplitud crítica.
     */
    rotorConViento: (
      cx: number,
      cz: number,
      u: number,
      v: number,
      n: number,
      puntos: readonly (readonly [number, number, number, number])[],
      // La inversión: la del día si no se da, ninguna con `null`. Ver «Las ondas atrapadas».
      inv?: Inversion | null,
    ) => {
      const o = new OndasDeMontana((x, z) =>
        Math.max(0, juego.aireDeLaLadera.cotaEn(x, z) - juego.scenario.waterLevel),
      );
      o.medirElRotorSobreElMar = true;
      o.calcularYa(cx, cz, u, v, n, inv === undefined ? juego.inversionDeLaOnda() : inv);
      return {
        sigma: puntos.map(([x, z, h, s]) => o.rotor(x, z, h, s)),
        // La amplitud de la presión partida por la crítica, en tierra y en el mar, y la crítica, m²/s².
        cerca: puntos.map(([x, z]) => o.cercaDelRotorEn(x, z)),
        presion: puntos.map(([x, z]) => o.cercaDelRotorEn(x, z, true)),
        critica: o.criticaDelRotor,
        masFuerte: { ...o.rotorMasFuerte },
      };
    },
    /**
     * **Lo que sube la onda en un punto**, m/s, a `altura` sobre el agua y
     * `sobreElSuelo` sobre el suelo, con el campo que tiene el juego. Sin
     * `sobreElSuelo`, sin fundir hacia el suelo.
     */
    ondaEn: (x: number, z: number, altura: number, sobreElSuelo?: number) => {
      const o = juego.ondas;
      if (sobreElSuelo === undefined) return o.vertical(x, z, altura);
      const v = juego.vientoParaLaLadera();
      return o.aire(x, z, altura, sobreElSuelo, v.x, v.z, juego.nDeLaOnda());
    },
    /**
     * **La onda con otro viento**, sin tocar la del juego: un campo nuevo con
     * el relieve del escenario centrado en `(cx, cz)`, y lo que sube en cada
     * punto `[x, z, altura sobre el agua, sobre el suelo]`. Para comparar
     * vientos en el banco. Devuelve también lo que tardó la cuenta.
     */
    ondaConViento: (
      cx: number,
      cz: number,
      u: number,
      v: number,
      n: number,
      puntos: readonly (readonly [number, number, number, number])[],
      // La inversión: la del día si no se da, ninguna con `null`. Ver «Las ondas atrapadas».
      inv?: Inversion | null,
    ) => {
      const o = new OndasDeMontana((x, z) =>
        Math.max(0, juego.aireDeLaLadera.cotaEn(x, z) - juego.scenario.waterLevel),
      );
      const t0 = performance.now();
      o.calcularYa(cx, cz, u, v, n, inv === undefined ? juego.inversionDeLaOnda() : inv);
      const ms = performance.now() - t0;
      return {
        ms,
        w: puntos.map(([x, z, h, s]) => o.aire(x, z, h, s, u, v, n)),
        // Y cuánto sube la línea de corriente en cada punto, m.
        eta: puntos.map(([x, z, h]) => o.desplazamiento(x, z, h)),
        // Y con la capa de abajo amontonada contra la isla. Ver «El bloqueo de la capa de abajo».
        subida: puntos.map(([x, z, h]) => o.subidaDeLaInversion(x, z, h)),
        capa: o.capa,
        salto: { ...o.saltoMasFuerte },
        // Y lo que sacude el salto de la capa de abajo en cada punto, σ_w en m/s. Ver `salto` en `ondas.ts`.
        sacudeElSalto: puntos.map(([x, z, h, s]) => o.salto(x, z, h, s)),
        masFuerte: { ...o.rotorMasFuerte },
      };
    },
    /**
     * **Las nubes de la onda**: las lenticulares puestas, las capas húmedas del
     * parte con las que se buscaron y el campo de la onda en el que están. Ver
     * `world/lenticulares.ts`.
     */
    lenticulares: () => ({
      listo: juego.ondas.listo,
      cuentas: juego.ondas.cuentas,
      centro: { ...juego.ondas.centro },
      capas: juego.capasHumedasAhora,
      nubes: juego.lenticulares.lista.map((l) => ({ ...l })),
      dibujadas: juego.lenticulares.malla.count,
      nivel: juego.scenario.waterLevel,
    }),
    /** Enseñar o esconder las lenticulares, para medir lo que cuestan. */
    verLasLenticulares: (si: boolean) => {
      juego.lenticulares.malla.visible = si;
    },
    /** Cuánto sube la línea de corriente en `(x, z)` a `altura` sobre el agua, m. */
    desplazamientoDeLaOnda: (x: number, z: number, altura: number) =>
      juego.ondas.desplazamiento(x, z, altura),
    maquina: () => {
      const cero = BOCA.habladas[0]?.t ?? juego.maquina.oidas[0]?.t ?? 0;
      return juego.maquina.oidas.map(
        (o) => `${((o.t - cero) / 1000).toFixed(1)}s ${o.clave}: ${o.que}`,
      );
    },
    /**
     * Y cada número de la cuenta con lo que marcaba el radioaltímetro al
     * pedirlo, en pies. Ver `cuentaOida` en `game.ts`.
     */
    cuentaOida: () => {
      const cero = BOCA.habladas[0]?.t ?? juego.cuentaOida[0]?.t ?? 0;
      return juego.cuentaOida.map((c) => ({
        ...c,
        t: +((c.t - cero) / 1000).toFixed(1),
      }));
    },
    /** Las voces grabadas con las que ha hablado cada boca. */
    vocesDeCadaBoca: () =>
      Object.fromEntries(
        Object.entries(juego.bocas).map(([q, b]) => [
          q,
          b instanceof InstructorGrabado ? [...b.vocesUsadas] : [],
        ]),
      ),
    dichoTodo: () => {
      const salida: Record<string, string[]> = {};
      for (const [quien, boca] of Object.entries(juego.bocas)) {
        salida[quien] =
          boca instanceof InstructorGrabado ? [...boca.historial] : [];
      }
      return salida;
    },
    /**
     * Lo mismo, con las piezas con que sonó cada frase, o `null` si no sonó
     * grabada. Ver `InstructorGrabado.piezasDelHistorial`.
     */
    dichoConPiezas: () => {
      const salida: Record<string, { clave: string; piezas: readonly string[] | null }[]> = {};
      for (const [quien, boca] of Object.entries(juego.bocas)) {
        salida[quien] =
          boca instanceof InstructorGrabado
            ? boca.historial.map((clave, i) => ({
                clave,
                piezas: boca.piezasDelHistorial[i] ?? null,
              }))
            : [];
      }
      return salida;
    },
    /**
     * Quiénes están ahora mismo en la frecuencia.
     *
     * Van cambiando: cada uno hace su vuelo y cuando lo termina se va y llega
     * otro con otra matrícula. Hay que **muestrearlo a lo largo del rato**,
     * porque en un instante solo se ven los dos que hay, y lo que se quiere
     * comprobar es justo que no sean siempre los mismos dos. Ver
     * `flight/radio.ts`.
     */
    enLaFrecuencia: () => [...juego.matriculasDeLaRadio],
    /**
     * Quién de la frecuencia tiene la pista ahora —alineado o autorizado a
     * aterrizar— y con qué orden. Mientras es tuya no tiene que haber nadie.
     * Ver `despejarLaPista` en `flight/radio.ts`.
     */
    pistaDeLosDemas: () => [...juego.pistaDeLosDemasParaBanco],
    /**
     * Quién **ocupa** la pista: la tiene, o viene en final sin permiso. Es lo
     * que mira la lámpara del punto de espera. Ver `ocupanLaPista` en
     * `flight/radio.ts`.
     */
    ocupanLaPista: () => [...juego.ocupanLaPistaParaBanco],
    /**
     * Si la pista es tuya ahora: su fase, y que no seas el número dos detrás
     * de uno que aterriza antes. Ver `laPistaEsTuya` en
     * `flight/turno-de-pista.ts`.
     */
    pistaEsTuya: () => juego.laPistaEsTuyaParaBanco,
    /**
     * **Los que salen antes que tú** en la fila de salida, en orden. Ver
     * `salenAntes` en `flight/turno-de-pista.ts`.
     */
    salenAntes: () => juego.salenAntesParaBanco,
    /** Por qué se espera en la roja, y por quién. Ver `porQueEsperasDe`. */
    porQueEsperas: () => juego.porQueEsperasParaBanco,
    // Y detrás de quién te dejó alinearte, con la condicional (H115).
    detrasDe: () => juego.detrasDeParaBanco,
    /** Por qué la torre no te mira en la doble raya. Ver `noTeMiraParaBanco`. */
    noTeMira: () => juego.noTeMiraParaBanco,
    /** Que uno de la frecuencia salga ya a rodar. Ver `sacarARodar`. */
    sacarARodar: () => juego.sacarARodarParaBanco(),
    /** Y que uno venga ya a aterrizar (H116). Ver `traerAAterrizar`. */
    traerAAterrizar: () => juego.traerAAterrizarParaBanco(),
    /** Uno del tráfico de ese tipo, sentado en ese puesto, y que salga cuando se diga (H152). Ver `sentarTraficoParaBanco`. */
    sentarTrafico: (tipo: string, puesto: string) => juego.sentarTraficoParaBanco(tipo, puesto),
    sacarDelPuesto: (matricula: string) => juego.sacarDelPuestoParaBanco(matricula),
    /** Y uno de ese tipo que viene a aterrizar y va a ese puesto. */
    traerAlPuesto: (tipo: string, puesto: string) => juego.traerAlPuestoParaBanco(tipo, puesto),
    /** La retención más larga de la torre, s. Ver `retenidos` en `turno-de-pista.ts`. */
    retencionMasLarga: () => juego.retencionMasLargaParaBanco,
    /** Lo pedido por el que tapa tu salida. Ver `flight/salida-tapada.ts`. */
    porTuSalida: () => juego.porTuSalidaParaBanco,
    /** La última salida del tráfico, para su estela. Ver `ultimaSalida`. */
    ultimaSalida: () => juego.trafico?.ultimaSalida() ?? null,
    /**
     * Si se está en la final de la torre, la que empieza a millas del umbral y
     * desde la que se pide tu permiso. Ver `flight/final-de-la-torre.ts`.
     */
    enLaFinalDeLaTorre: () => juego.enLaFinalDeLaTorreParaBanco,
    /**
     * **Si tu permiso para aterrizar tiene todavía algo por sonar.** El banco
     * vuela a tiempo real mientras tanto: la voz va con el reloj de pared, y a
     * ×3 la altura a la que suena sale comprimida. Ver
     * `permisoPorOirParaBanco` en `game.ts`.
     */
    permisoPorOir: () => juego.permisoPorOirParaBanco,
    /**
     * **Si espera turno algo que solo retira el juego**, al dejar de ser
     * verdad: las aves, el tráfico, la fase. El banco vuela a tiempo real
     * mientras tanto, que con el reloj del juego acelerado se retira antes de
     * poder sonar. Ver `algoPorOirParaBanco` en `game.ts`.
     */
    algoPorOir: () => juego.algoPorOirParaBanco,
    /**
     * El desvío de la senda en puntos —el del rombo— y el estado de tu permiso
     * para aterrizar. Ver `sendaYPermisoParaBanco` en `game.ts`.
     */
    sendaYPermiso: () => juego.sendaYPermisoParaBanco,
    /** Cuánto han subido los frenos de tierra, de 0 a 1. */
    frenosDeTierra: () => juego.input.controls.frenosDeTierra ?? 0,
    indicativo: () => {
      const otro = juego.indicativoDeLaRadio;
      const yo = juego.miMatricula;
      // La del campo de ahora, que es la que nombra la torre.
      const cabecera = cabeceraEnUso(
        juego.campoParaBanco()?.escenario ?? juego.scenario,
      );
      const pista = pistaEnPiezas(cabecera);
      // Y la misma pista en castellano, que es la que nombra la verde de la
      // lámpara: «pista dos cero». Ver `pistaEnCastellano`.
      const pistaEs = pistaEnCastellano(cabecera);
      return {
        // El otro avión de la frecuencia, que se sortea por vuelo.
        dicho: otro.dicho,
        matricula: otro.matricula,
        relleno: rellenoDe(otro),
        // Y el tuyo, que es el que lleva pintado tu avión y no cambia.
        yo: yo.matricula,
        yoDicho: yo.dicho,
        // Con lo que hace falta para montar una llamada de la torre entera.
        // Y el viento, que va en las autorizaciones de despegue y aterrizaje:
        // sin él, esas dos recetas no se montan. Ver `deTorre` en `game.ts`.
        deTorre: {
          ...rellenoDe(yo),
          viento: juego.vientoDeLaTorreParaBanco.relleno,
          ...(pista?.relleno ?? {}),
          ...(pistaEs?.relleno ?? {}),
        },
        viento: juego.vientoDeLaTorreParaBanco.dicho,
        pista: pista?.dicho ?? null,
        sufijo: pista?.sufijo ?? "",
      };
    },
    /** Si está puesta la pantalla de fin de vuelo. Para el banco. */
    finDeVuelo: () => juego.hud.finPuesto,
    /** La invitación al vuelo siguiente en el panel del final, para medirla. */
    ofrecerElSiguiente: () => juego.ofrecerElSiguienteParaBanco(),
    /**
     * El aviso de terreno vigente, o `null`.
     *
     * Se mira **esto y no la tarjeta**: la tarjeta dura tres segundos y se
     * queda puesta después de que el aviso se apague, así que una prueba que
     * mirase la tarjeta daba por bueno un aviso de hace tres segundos —y así
     * pasaba igual con el arreglo puesto que quitado, que es la definición
     * de una prueba que no prueba nada.
     */
    avisoDeTerreno: () => juego.terrenoDicho,
    /**
     * Y el de este instante, se haya dicho o no: el dicho se queda puesto
     * hasta tres segundos de calma, y una sonda que coloca el avión en varios
     * sitios seguidos leería el del sitio de antes. Ver `terrenoParaBanco`.
     */
    avisoDeTerrenoAhora: () => juego.terrenoParaBanco,
    /** El señalero, para mirarle los brazos sin rodar hasta el puesto. */
    senalero: () => juego.senalero,
    /**
     * El depósito: kilos, reserva y en qué estado va.
     *
     * Hace falta desde que el combustible se gasta de verdad: un vuelo de
     * banco corre con el reloj acelerado y el motor a fondo mucho más rato
     * que un vuelo de persona, así que **quedarse seco es un desenlace
     * posible** y hay que poder distinguirlo de un avión que no sube.
     */
    combustible: () => juego.depositoParaBanco,
    /** La vuelta al avión, la funda y el parte de hoy. Ver `Game.atenderAntesDeVolar`. */
    antesDeVolar: () => juego.antesDeVolarParaBanco,
    /**
     * Cuántas veces le salió la tarjeta del tiempo a este perfil y si se quitó
     * su explicación en voz. Ver `flight/explicacion-del-parte.ts`.
     */
    explicacionDelParte: () => juego.explicacionDelParteParaBanco,
    /**
     * Y las tres pantallas que se explican al abrirse: la tarjeta del tiempo,
     * la de las teclas y el final del vuelo. Ver `flight/explicacion-al-abrir.ts`.
     */
    explicaciones: () => juego.explicacionesParaBanco,
    /** El final de un vuelo, con su explicación, sin volarlo. */
    finalParaBanco: (lista: readonly Galon[] = []) => juego.finalParaBanco(lista),
    /** La aeronave montada: para saber si vuela el modelo o las cajas. */
    aeronave: () => ({
      grupo: juego.aircraftMesh.group,
      helice: juego.aircraftMesh.propeller.name || "(sin nombre)",
      /*
       * Y los ejes de todas, que en un bimotor son dos y cada uno tiene que
       * estar **sobre su motor**. Con un eje único para las dos hélices, éste
       * cae en el centro del avión y las pone a orbitar el morro. Lo mide
       * `verificar-cabina.mjs`. Ver `ejesDeHelice`.
       */
      helices: juego.aircraftMesh.helices ?? [juego.aircraftMesh.propeller],
      ojo: juego.aircraftMesh.ojo ?? null,
      deVerdad: !!juego.aircraftMesh.deVerdad,
    }),
    /**
     * El tronco de la cámara y **cuántos bits tiene el búfer de
     * profundidad**, que es de donde sale que la pintura se vea o no.
     */
    /**
     * Dónde está el ojo ahora mismo, y con qué ángulo.
     *
     * Lo pide el banco de accesibilidad: comprobar que con movimiento
     * reducido la cámara **no se balancea** es mirar su altura fotograma a
     * fotograma, y desde fuera no hay otra forma de verla.
     */
    ojoDeCamara: () => ({
      x: juego.camera.position.x,
      y: juego.camera.position.y,
      z: juego.camera.position.z,
      fov: juego.camera.fov,
    }),
    /**
     * Las pantallas del salpicadero: dónde cayó cada una y qué pinta.
     *
     * `null` si este avión no tiene cabina de verdad. Ver `verificar-cabina`.
     */
    pantallas: () => juego.aircraftMesh.pantallas?.orden ?? null,
    /**
     * **Dónde cae cada trasto de la cabina en la pantalla**, en píxeles.
     *
     * Es la sonda que faltaba, y se nota en que el banco de cabina daba 64 de
     * 64 mientras quien jugaba decía «todos descentrados y fuera de margen».
     * No se contradecían: el banco mide en el mundo —que el reloj esté a tantos
     * centímetros del asiento— y lo que se ve es otra cosa. Un panel puede
     * estar perfecto en metros y salir escorado en pantalla, que es justo lo
     * que pasa cuando el ojo no está delante de él.
     *
     * Devuelve, por cada malla con nombre de la cabina, la caja que ocupa en
     * píxeles: dónde empieza, dónde acaba y si se sale del cuadro. Con eso se
     * puede comprobar lo único que importa —que se vea entero, centrado y
     * derecho— sin que nadie tenga que mirar una captura.
     */
    enPantalla: (patron: string) => {
      const re = new RegExp(patron);
      const ancho = juego.renderer.domElement.clientWidth;
      const alto = juego.renderer.domElement.clientHeight;
      juego.camera.updateMatrixWorld();
      const v = new Vector3();
      const salida: {
        nombre: string;
        x0: number;
        x1: number;
        y0: number;
        y1: number;
        detras: boolean;
      }[] = [];
      juego.aircraftMesh.group.traverse((o) => {
        if (!re.test(o.name)) return;
        const malla = o as unknown as {
          geometry?: { attributes?: { position?: { count: number } } };
          matrixWorld: unknown;
        };
        const pos = malla.geometry?.attributes?.position;
        if (!pos) return;
        let x0 = Infinity;
        let x1 = -Infinity;
        let y0 = Infinity;
        let y1 = -Infinity;
        let detras = false;
        const g = o as unknown as {
          geometry: {
            attributes: {
              position: {
                getX: (i: number) => number;
                getY: (i: number) => number;
                getZ: (i: number) => number;
                count: number;
              };
            };
          };
        };
        for (let i = 0; i < g.geometry.attributes.position.count; i++) {
          v.set(
            g.geometry.attributes.position.getX(i),
            g.geometry.attributes.position.getY(i),
            g.geometry.attributes.position.getZ(i),
          );
          o.localToWorld(v);
          v.project(juego.camera);
          if (v.z > 1) detras = true;
          const px = ((v.x + 1) / 2) * ancho;
          const py = ((1 - v.y) / 2) * alto;
          x0 = Math.min(x0, px);
          x1 = Math.max(x1, px);
          y0 = Math.min(y0, py);
          y1 = Math.max(y1, py);
        }
        salida.push({
          nombre: o.name,
          x0: Math.round(x0),
          x1: Math.round(x1),
          y0: Math.round(y0),
          y1: Math.round(y1),
          detras,
        });
      });
      return { ancho, alto, piezas: salida };
    },
    /**
     * Tocar un mando de la cabina desde fuera, sin apuntar con el ratón.
     *
     * Hace falta para poder comprobar lo que hace **el mando**, que no siempre
     * es lo que hace la tecla: el del tren, por ejemplo, solo existe en el
     * avión que lo mete. Ver `world/botones-cabina.ts`.
     */
    tocarMando: (cual: string) => {
      juego.pulsarMandoDeCabina(cual as never);
    },
    /**
     * La caja de cada pieza de la cabina **en el avión**, en metros.
     *
     * La hermana de `enPantalla`: aquélla dice dónde cae algo en el cuadro y
     * ésta dónde está en el aparato. Hacen falta las dos y miden cosas
     * distintas — una pieza puede verse perfectamente y estar colgando fuera
     * del tablero, que es lo que pasaba con los botones del turbohélice: se
     * alcanzaban con el dedo y sobresalían por el canto.
     */
    enElAvion: (patron: string) => {
      const re = new RegExp(patron);
      juego.aircraftMesh.group.updateWorldMatrix(true, true);
      const salida: {
        nombre: string;
        x0: number;
        x1: number;
        y0: number;
        y1: number;
      }[] = [];
      juego.aircraftMesh.group.traverse((o) => {
        if (!re.test(o.name)) return;
        const caja = new Box3().setFromObject(o);
        if (!Number.isFinite(caja.min.x)) return;
        const a = juego.aircraftMesh.group.worldToLocal(caja.min.clone());
        const b = juego.aircraftMesh.group.worldToLocal(caja.max.clone());
        salida.push({
          nombre: o.name,
          x0: Math.min(a.x, b.x),
          x1: Math.max(a.x, b.x),
          y0: Math.min(a.y, b.y),
          y1: Math.max(a.y, b.y),
        });
      });
      return salida;
    },
    /** Cuántas patas se meten en el modelo, una por bisagra. Ver `world/patas.ts`. */
    patas: () => juego.aircraftMesh.patas?.cuantas ?? 0,
    /** Mover el tren a mano, para ver si el que no se mueve es el mando. */
    patasPoner: (donde: number) => juego.aircraftMesh.patas?.poner(donde),
    /** Cuántos flaps se mueven en el modelo. Ver `world/flaps.ts`. */
    flaps: () => juego.aircraftMesh.flaps?.cuantos ?? 0,
    /** Mover los flaps a mano, para mirarlos sin esperar a que lleguen. */
    flapsPoner: (donde: number) => juego.aircraftMesh.flaps?.poner(donde),
    /** Cuántos aerofrenos se mueven en el modelo, y cuántos suben en vuelo. */
    aerofrenosDelModelo: () => ({
      cuantos: juego.aircraftMesh.aerofrenos?.cuantos ?? 0,
      deVuelo: juego.aircraftMesh.aerofrenos?.deVuelo ?? 0,
    }),
    /**
     * Subir los aerofrenos a mano, para mirarlos: `vuelo` es la palanca hasta
     * su tope de vuelo y `tierra` los frenos de tierra, los dos de 0 a 1. Ver
     * `world/aerofrenos.ts`.
     */
    aerofrenosPoner: (vuelo: number, tierra: number) =>
      juego.aircraftMesh.aerofrenos?.poner(vuelo, tierra),
    /**
     * Y dejarlos así **mientras el juego sigue**, solo en el dibujo, o `null`
     * para soltarlos: el juego los vuelve a poner donde están en cada
     * fotograma. Ver `aerofrenosDeBanco` en `game.ts`.
     */
    aerofrenosFijos: (tierra: number | null) => {
      juego.aerofrenosDeBanco = tierra;
    },
    /** Y su palanca en la cabina, de 0 recogida a 1 arriba. */
    palancaDeAerofrenosPoner: (posicion: number) =>
      juego.aircraftMesh.palancaDeAerofrenos?.poner(posicion),
    /**
     * **Cómo están los flaps en el modelo**, sin redondear: la matriz de cada
     * vacío y cuántas tapas y huecos se están dibujando.
     *
     * Es lo que permite comprobar desde fuera que recogidos vuelven
     * **exactamente** a su sitio —la misma matriz, no una parecida— y que
     * con ellos recogidos no se dibuja nada que no estuviera antes. Ver
     * `world/flaps.ts`.
     */
    piezasDeFlaps: () => {
      const matrices: number[][] = [];
      let cierresVisibles = 0;
      juego.aircraftMesh.group.traverse((o) => {
        if (/^flap-[^-]+-(derecha|izquierda)$/.test(o.name))
          matrices.push([...o.matrix.elements]);
        if (/-tapas$|^hueco-(flap|cola)-/.test(o.name) && o.visible)
          cierresVisibles++;
      });
      return { matrices, cierresVisibles };
    },
    /** Con qué vista se está mirando: `chase`, `cockpit`, `wing`… */
    vista: () => juego.cameraMode,
    /** **Las gafas de física**, puestas o quitadas, como su botón: dice si las hay. Ver `ponerGafasDeFisica`. */
    gafasDeFisica: (puestas: boolean) => juego.ponerGafasDeFisica(puestas),
    /** Y ponerse en una, sin ir pulsando la tecla a ciegas. Para el banco. */
    /** **Poner un plano de la escena de pasaje** a mano, o `null` para dejarla: ver `planoForzadoParaBanco`. */
    ponerPlano: (plano: Plano | null) => {
      juego.planoForzadoParaBanco = plano;
    },
    /** **Poner un modo en la pantalla del asiento** a mano: ver `world/pantalla-del-respaldo.ts`. */
    modoDeLaPantalla: (modo: Parameters<typeof juego.modoDeLaPantallaParaBanco>[0]) => juego.modoDeLaPantallaParaBanco(modo),
    ponerVista: (cual: string) => {
      // Una vuelta entera como mucho: si la vista no es de este avión —la de
      // pasaje en una avioneta—, la tecla no llega nunca y se para ahí.
      for (let i = 0; i < CAMERA_MODES.length + 1 && juego.cameraMode !== cual; i++)
        juego.cicloDeCamara();
      return juego.cameraMode;
    },
    /**
     * **Lo que se mira**: lo último señalado por la ventanilla, el giro de la
     * cabeza y la vista que se tiene. Ver `cameras/mirada.ts`.
     */
    mirada: () => juego.miradaParaBanco,
    /** Tocar la tarjeta de lo señalado, sin apuntar con el dedo. */
    mirarHaciaLoSenalado: () => juego.mirarHaciaLoSenalado(),
    /**
     * **La cabina de pasaje**: cuánto tapa cada ventanilla, las luces, si se
     * deja tocar y qué hay al lado. Ver `world/cabina-de-pasaje.ts`.
     */
    cabina: () => juego.cabinaParaBanco,
    /** Tocar la ventanilla de uno —su persiana o su botón— desde el pasaje. */
    tocarLaVentanilla: () => juego.tocarLaVentanillaParaBanco(),
    /** Preparar la cabina para despegar o aterrizar a mano; `null`, a su hora. */
    prepararLaCabina: (si: boolean | null) => {
      juego.cabinaForzadaParaBanco = si;
    },
    /** Arrastrar el paisaje, en píxeles, y soltar si se pide. */
    arrastrarLaMirada: (dx: number, dy: number, soltar = false) =>
      juego.arrastrarLaMiradaParaBanco(dx, dy, soltar),
    /**
     * **Dónde cae un punto del mundo en la pantalla**, de −1 a 1 en los dos
     * ejes, y si está delante de la cámara. Lo que está dentro del cuadro
     * cae entre −1 y 1; el banco de la mirada lo usa para ver si lo señalado
     * se ve. Con la cámara del último fotograma pintado.
     */
    /**
     * En el pasaje, si ese punto se ve **por el cristal** desde la cámara de
     * ahora —y no detrás de la pared—; `null` fuera del pasaje.
     */
    porLaVentanilla: (x: number, y: number, z: number) =>
      juego.seVePorLaVentanillaParaBanco({ x, y, z }),
    /**
     * **Lo nombrado del paisaje en la escena de pasaje**, medido con lo que se
     * pinta ahora: dónde cae en la imagen, si se ve por el cristal y cuánta
     * nube hay por medio. Ver `paisajeParaBanco` en `game.ts`.
     */
    paisajeALaVista: (sitio: string) => juego.paisajeParaBanco(sitio),
    /**
     * **La ventanilla viva** (19-10-2026): los dos aros —el suave que invita a
     * tocar y el de lo tocado—, dónde cae en la pantalla cada cosa que se puede
     * tocar, si se ve y si cae por el cristal, y el cuaderno de viaje a la
     * vista sin llegar. Ver `tocarLaVentanillaViva` en `game.ts`.
     */
    ventanillaViva: () => juego.ventanillaVivaParaBanco,
    dondeTocar: (que: string) => juego.dondeTocarParaBanco(que),
    verElCuadernoDeViaje: (ganados: string[], nuevos: string[] = []) =>
      juego.verElCuadernoDeViajeParaBanco(
        ganados.filter(esSelloDelViaje),
        nuevos.filter(esSelloDelViaje),
      ),
    /**
     * **Ara asomada al pasillo** (punto 312): el letrero de la salida más
     * cercana y las tiras del suelo, medidos con la cámara de ahora. Ver
     * `pasilloParaBanco` en `game.ts`.
     */
    pasillo: () => juego.pasilloParaBanco(),
    enElCuadro: (x: number, y: number, z: number) => {
      const c = juego.camera;
      c.updateMatrixWorld();
      const p = new Vector3(x, y, z);
      const delante = p.clone().applyMatrix4(c.matrixWorldInverse).z < 0;
      p.project(c);
      return { x: p.x, y: p.y, delante };
    },
    camara: () => {
      const gl = juego.renderer.getContext();
      return {
        near: juego.camera.near,
        far: juego.camera.far,
        bits: gl.getParameter(gl.DEPTH_BITS) as number,
        logaritmico: juego.renderer.capabilities.logarithmicDepthBuffer,
      };
    },
    /**
     * A qué altura está cada malla del aeródromo **respecto del suelo**.
     *
     * Existir y estar encendida no basta: una malla puede estar
     * perfectamente montada y enterrada. Es lo que le pasó a la raya verde, y
     * es lo único que queda por descartar con la pintura de la pista.
     */
    alturaDeLasMallas: () => {
      const aero = juego.scenario.aerodrome;
      const recinto = aero
        ? juego.terrain.group.getObjectByName(`aerodromo:${aero.id}`)
        : null;
      const salida: string[] = [];
      recinto?.updateMatrixWorld(true);
      const p = new Vector3();
      const m = new Matrix4();
      recinto?.traverse((o) => {
        const pos = (
          o as {
            geometry?: {
              attributes?: {
                position?: {
                  count: number;
                  getX(i: number): number;
                  getY(i: number): number;
                  getZ(i: number): number;
                };
              };
            };
          }
        ).geometry?.attributes?.position;
        if (!pos || pos.count === 0) return;
        const d: number[] = [];
        const sobreElSuelo = (): void => {
          d.push(p.y - juego.terrain.sampleHeight(p.x, p.z));
        };
        /*
         * **Y las instancias, cada una en su sitio.** Las luces de pista son
         * una sola esfera de veinte centímetros repetida con una matriz por
         * luz —ver `luces` en `world/aerodrome.ts`—, y esto leía la esfera
         * tal cual, alrededor del origen: comparaba su cota, unos
         * centímetros, con el suelo del centro del escenario, que en Los
         * Rodeos está a 619 m. De ahí el «luces-pista: −619 m» de
         * `verificar-mallas.mjs`: las luces estaban bien y la sonda no.
         */
        if (o instanceof InstancedMesh) {
          const paso = Math.max(1, Math.floor(o.count / 40));
          for (let i = 0; i < o.count; i += paso) {
            o.getMatrixAt(i, m);
            p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
            sobreElSuelo();
          }
        } else {
          for (
            let i = 0;
            i < pos.count;
            i += Math.max(1, Math.floor(pos.count / 40))
          ) {
            p.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(
              o.matrixWorld,
            );
            sobreElSuelo();
          }
        }
        d.sort((a, b) => a - b);
        salida.push(
          `${o.name || "(sin nombre)"}: ${d[Math.floor(d.length / 2)]!.toFixed(2)} m ` +
            `(de ${d[0]!.toFixed(2)} a ${d[d.length - 1]!.toFixed(2)})`,
        );
      });
      return salida;
    },
    /** Qué hay montado en el aeródromo y qué se está viendo. */
    pavimentos: () => {
      const salida: string[] = [];
      const aero = juego.scenario.aerodrome;
      const recinto = aero
        ? juego.terrain.group.getObjectByName(`aerodromo:${aero.id}`)
        : null;
      recinto?.traverse((o) => {
        const geo = (
          o as {
            geometry?: { attributes?: { position?: { count: number } } };
          }
        ).geometry;
        if (!geo?.attributes?.position) return;
        const mat = (
          o as {
            material?: {
              polygonOffsetFactor?: number;
              polygonOffsetUnits?: number;
            };
          }
        ).material;
        salida.push(
          `${o.name || "(sin nombre)"} ${o.visible ? "VISIBLE" : "apagado"}` +
            ` ${geo.attributes.position.count}v` +
            ` off ${mat?.polygonOffsetFactor ?? 0}/${mat?.polygonOffsetUnits ?? 0}`,
        );
      });
      return salida;
    },
    /** Cómo va el aro que toca de la senda: para poder medir si se enciende. */
    aros: () => juego.runwayGuide.sonda(),
    /** Dónde empieza la senda. Para ver que se muda con el viento. */
    dondeEmpiezaLaSenda: () => juego.runwayGuide.dondeEmpieza,
    /**
     * Cuántos metros pista adentro está el punto **desde el que se cuenta** la
     * senda, el del PAPI: una senda de tres grados es recta desde ahí, no
     * desde el umbral. Ver `SENDA_DESDE` en `world/runway-guide.ts`.
     */
    sendaDesde: () => juego.runwayGuide.sendaDesde,
    /**
     * Poner un viento y ver qué se mueve con él.
     *
     * Cambiar de viento cambia **la cabecera en uso**, y con ella todo lo
     * que depende de por dónde se entra: el aeródromo, las luces de
     * aproximación, el plan de rodaje, el plano y la senda de aros. Esa
     * última se quedaba en el extremo contrario y no había forma de verlo
     * desde fuera. Para el banco.
     */
    ponerViento: (grados: number, nudos: number) =>
      juego.ponerTiempo({
        vientoDe: grados,
        vientoKt: nudos,
        qnh: 1013,
        temp: 24,
        techoM: juego.techoDeNubes,
        visibilidadM: 10000,
        lluvia: "nada",
        fuerzaDeLluvia: 0,
        fuente: "mano",
      }),
    /**
     * Y poner lluvia a mano, que es lo que permite verla sin esperar a que el
     * METAR de verdad traiga un día malo. Para el banco y para mirarla.
     */
    /** Pide el METAR de verdad, como el botón del panel del tiempo. */
    tiempoDeVerdad: () => juego.tiempoDeVerdad(),
    /** Qué está cayendo, y cuánta niebla hay. Para mirar la lluvia. */
    lloviendo: () => juego.lloviendo,
    nieblaAhora: () => juego.sky.fog.density,
    /**
     * Pone una hora sin recargar, como el panel del tiempo. Para mirar un
     * ocaso minuto a minuto desde el mismo sitio: recargando, cada hora es
     * otra página con otro arranque, y lo que se compara ya no es solo el sol.
     */
    ponerHora: (hora: number) => juego.ponerHora(hora),
    /**
     * **El cielo de noche de ahora**: cuánto se ven las estrellas, cuántas hay
     * puestas y dónde está la Luna, en grados. Ver `world/cielo-de-noche.ts`.
     */
    cieloDeNoche: () => {
      const c = juego.sky.cielo;
      const estrellas = juego.sky.group.getObjectByName("estrellas") as
        | (Object3D & { geometry?: { getAttribute(n: string): { count: number } } })
        | undefined;
      const luna = c
        ? {
            altura: (Math.asin(c.luna[1]) * 180) / Math.PI,
            acimut:
              (((Math.atan2(c.luna[0], -c.luna[2]) * 180) / Math.PI) + 360) % 360,
            fase: c.fase,
          }
        : null;
      return {
        seVen: juego.sky.seVenLasEstrellas,
        cuantas: estrellas?.geometry?.getAttribute("position").count ?? 0,
        dibujadas: !!estrellas?.visible,
        luna,
        lunaDibujada: !!juego.sky.group.getObjectByName("luna")?.visible,
      };
    },
    /**
     * Hacia dónde está, en el mundo, una estrella del catálogo —ascensión
     * recta y declinación J2000, en grados— a esta hora y en este sitio.
     */
    haciaLaEstrella: (ra: number, dec: number) => {
      const c = juego.sky.cielo;
      if (!c) return null;
      const r = (ra * Math.PI) / 180;
      const d = (dec * Math.PI) / 180;
      const v = [Math.cos(d) * Math.cos(r), Math.cos(d) * Math.sin(r), Math.sin(d)];
      const m = c.mundoDesdeJ2000;
      return {
        x: m[0] * v[0]! + m[1] * v[1]! + m[2] * v[2]!,
        y: m[3] * v[0]! + m[4] * v[1]! + m[5] * v[2]!,
        z: m[6] * v[0]! + m[7] * v[1]! + m[8] * v[2]!,
      };
    },
    /** Lo que se le vio a otro avión de noche en este vuelo, si ya salió. */
    lucesDeNoche: () => juego.lucesDeNocheParaBanco,
    /**
     * **Apaga la noche** —estrellas, Luna y Vía Láctea— para medir lo que
     * cuesta: el mismo cuadro con y sin ella. Solo para el banco.
     */
    apagarLaNoche: (apagada: boolean) => {
      const grupo = juego.sky.group.getObjectByName("cielo-estrellado");
      if (grupo) grupo.visible = !apagada;
      const cupula = juego.sky.group.getObjectByName("cielo") as
        | (Object3D & { material: { uniforms: Record<string, { value: unknown }> } })
        | undefined;
      const u = cupula?.material.uniforms.viaLactea;
      if (u) {
        const guardada = (u as { guardada?: number }).guardada;
        if (apagada) {
          (u as { guardada?: number }).guardada = u.value as number;
          u.value = 0;
        } else if (guardada !== undefined) u.value = guardada;
      }
      // Y las Nubes de Magallanes, que también las pinta la cúpula.
      const nubes = cupula?.material.uniforms.nubesDeMagallanes as
        | { value: Vector2; guardada?: Vector2 }
        | undefined;
      if (nubes) {
        if (apagada) {
          nubes.guardada = nubes.value.clone();
          nubes.value.set(0, 0);
        } else if (nubes.guardada) nubes.value.copy(nubes.guardada);
      }
    },
    ponerLluvia: (clase: string, fuerza = 0.7, granizo = 0) =>
      juego.ponerLluvia(clase as Lluvia, fuerza, granizo),
    /**
     * **Lo que suena en cada capa de los ruidos del vuelo**, medido en el
     * grafo de verdad —valor eficaz en decibelios—, y lo que se decidió para
     * cada una. La reproducción no se oye desde un banco; se mide. Ver
     * `audio/ruidos.ts` y `scripts/verificar-sonidos.mjs`.
     */
    ruidos: () => juego.audio.medirLosRuidos(),
    /** Los golpes sueltos que han sonado desde la última vez: `toque`, `tren:fuera`… */
    ruidosTocados: () => juego.audio.ruidosTocados(),
    /** Y el espectro de una capa, en dB por banda. Ver `RuidosEnElAire.espectro`. */
    ruidosEspectro: (nombre: string) => juego.audio.espectroDeLosRuidos(nombre),
    /** Y su forma de onda, dos tercios de segundo. Ver `RuidosEnElAire.muestras`. */
    ruidosMuestras: (nombre: string) => juego.audio.muestrasDeLosRuidos(nombre),
    /**
     * Vuelve a armar la senda desde donde está el avión.
     *
     * Para el banco: colocar el avión no rearma los aros, así que una prueba
     * que teletransporta hereda el índice de la prueba anterior y mide un
     * aro que ya no toca. Con esto, cada prueba de aros empieza en un sitio
     * conocido en vez de en el que dejó la de antes.
     */
    /**
     * Empieza otro vuelo, como el botón de la pantalla de fin.
     *
     * Para el banco: hay pruebas que necesitan un vuelo limpio —el percance
     * no puede saltar en un vuelo que ya terminó— y colocar el avión no
     * basta, porque lo que hay que rearmar es la partida, no la posición.
     */
    reiniciar: () => juego.resetFlight(),
    reiniciarSenda: () => juego.runwayGuide.reset(juego.flight.state.position),
    /** La cota del suelo en un punto del mundo. Para medir el suelo, no el vuelo. */
    suelo: (x: number, z: number) => juego.terrain.sampleHeight(x, z),
    /**
     * Y el suelo **tal y como lo ve el modelo de vuelo**, que no es el mismo.
     *
     * `suelo` da el terreno; el motor de vuelo usa `sampleSurface`, que además
     * levanta el suelo hasta el nivel del agua. Tenerlos separados es lo que
     * permite ver una diferencia entre los dos, que es justo lo que se estaba
     * buscando cuando esto se añadió.
     */
    sueloDeVuelo: (x: number, z: number) => juego.terrain.sampleSurface(x, z),
    /** Si en ese punto hay agua: el mar, el río de casa o un lago. Ver `Terrain.esAgua`. */
    esAgua: (x: number, z: number) => juego.terrain.esAgua(x, z),
    /** Dónde está el tajamar de la granja, con su radio, o `null`. Ver `Granja.tajamar`. */
    tajamar: () => juego.granja?.tajamar ?? null,
    /** De qué está hecho lo que pisa el avión ahora: asfalto, hierba o campo. */
    superficie: () => juego.superficieParaBanco,
    /**
     * Si el terreno lleva puesta la ortofoto, y de qué tamaño.
     *
     * Hacía falta porque «el escenario no tiene foto» y «la foto no se cargó»
     * se ven igual desde fuera —terreno liso— y la diferencia es de una hora de
     * trabajo. Catorce escenarios de dieciséis volaban sin foto y el síntoma que
     * se contaba era otro: «no me gusta volar sobre Maincraft».
     */
    /** La escena, para poder apagar capas y comparar. Solo desarrollo. */
    escena: () => juego.scene,
    ortofoto: () => {
      const malla = juego.terrain.group.getObjectByName("terreno") as
        | {
            material?: {
              map?: { image?: { width?: number; height?: number } };
            };
          }
        | undefined;
      const img = malla?.material?.map?.image;
      return img ? { ancho: img.width ?? 0, alto: img.height ?? 0 } : null;
    },
    /**
     * **Las teselas de ortofoto**: cuántas puestas, cuántas queridas, cuánto
     * bajado. Y con `teselasEncendidas(false)` se apagan sin tocar nada más,
     * para comparar la misma vista con ellas y sin ellas. Ver
     * `world/teselas-de-ortofoto.ts`.
     */
    teselas: () => juego.teselasDeOrtofoto?.estado() ?? null,
    teselasEncendidas: (si: boolean) => {
      if (juego.teselasDeOrtofoto) juego.teselasDeOrtofoto.encendidas = si;
      return !!juego.teselasDeOrtofoto;
    },
    /**
     * Dónde está el avión **en ejes de pista**: a lo largo y al costado.
     *
     * Es con lo que el juego decide `onRunway`, y de ahí cuelgan cosas que no
     * lo parecen: el destello de V1, el canto de Vr, el tope de velocidad en
     * tierra y qué fase es ésta. Cuando algo de eso no sale, la pregunta
     * siempre es la misma —¿se cree el juego que estás en la pista?— y no
     * había forma de contestarla desde fuera.
     */
    ejesDePista: () => {
      const r = juego.scenario.runway;
      const s = juego.flight.state;
      const e = enEjesDePista(s.position.x, s.position.z, r.x, r.z, r.heading);
      return {
        along: +e.along.toFixed(1),
        across: +e.across.toFixed(1),
        largo: r.length,
        ancho: r.width,
        rumbo: r.heading,
      };
    },
    /**
     * ¿Pisa asfalto el avión ahora mismo?
     *
     * Pista, calle o plataforma. Los bancos medían metros de desvío de la raya
     * verde, que no es lo mismo: una plataforma es ancha y treinta metros de
     * desvío ahí siguen siendo asfalto; una calle de rodaje son veintitrés y
     * doce metros ya son hierba. Ver `enElPavimento`.
     */
    enElPavimento: (margen = 0) => {
      const aero = juego.scenario.aerodrome;
      if (!aero) return null;
      const s = juego.flight.state;
      return enElPavimento(aero, [s.position.x, -s.position.z], margen);
    },
    /** El eje de la pista y las calles de rodaje, en coordenadas del mundo. */
    caminos: () => {
      const aero = juego.scenario.aerodrome;
      if (!aero) return [];
      const enElMundo = (p: readonly [number, number]) =>
        [p[0], -p[1]] as [number, number];
      /*
       * Y las plataformas, que es donde se empieza a rodar y donde se vio el
       * problema. De cada una se recorre su contorno y además las cuerdas
       * que unen vértices opuestos, que es la forma barata de cruzarla por
       * dentro sin ponerse a rellenar polígonos.
       */
      const plataformas = aero.aprons.map((a) => {
        const c = a.polygon.map(enElMundo);
        const cruces: [number, number][] = [];
        const mitad = Math.floor(c.length / 2);
        for (let i = 0; i < mitad; i++) {
          cruces.push(c[i]!, c[i + mitad]!);
        }
        return { que: "plataforma", puntos: [...c, c[0]!, ...cruces] };
      });
      return [
        ...aero.runways.map((r) => ({
          que: "pista",
          puntos: r.centerline.map(enElMundo),
        })),
        ...aero.taxiways.map((t) => ({
          que: "rodadura",
          puntos: t.path.map(enElMundo),
        })),
        ...plataformas,
      ];
    },
    /** Cuánto se subió el aeródromo sobre el datum para librar la foto. */
    alzado: () => juego.alzadoDelAerodromo,
    /** Cómo está el banco de nubes: si se ve, a qué altura y cuánto tapa. */
    /**
     * Y ponerlas, que es lo que hace falta para probar los mínimos.
     *
     * El techo va **sobre el aeródromo**, como en un parte de verdad: es la
     * misma llamada que hacen los tres botones del panel del tiempo.
     */
    ponerNubes: (techoM: number | null, tapadura = 0.9) =>
      juego.ponerTecho(techoM, tapadura),
    /**
     * La capa como cosa del mundo: base y techo en altitud y cuánto tapa, y
     * cuánto está el ojo dentro de la nube ahora. Ver `world/capa-de-nubes.ts`.
     */
    capaDeNubes: () =>
      juego.capaDeNubes && {
        ...juego.capaDeNubes,
        // Y el techo como lo da el parte, sobre el campo: lo que hay que
        // devolverle a `ponerNubes` para volver a ponerla.
        techoM: juego.techoDeNubes,
        enLaNube: juego.sky.enLaNube,
        niebla: juego.sky.fog.density,
      },
    /** Las rayas de lluvia, los jirones y las gotas del cristal de ahora. */
    agua: () => juego.aguaParaBanco,
    /** La ventanilla ALT a mano, en pies, para que el automático la guarde. */
    ponerVentanillaAlt: (pies: number) => juego.ponerVentanillaAltParaBanco(pies),
    /** Las teclas que tocan: pedir una como un paso, y ver cuál toca. */
    pedirTecla: (que: Parameters<Game["pedirTeclaParaBanco"]>[0]) => juego.pedirTeclaParaBanco(que),
    teclas: () => juego.teclasParaBanco,
    forzarTecla: (que: Parameters<Game["forzarTeclaParaBanco"]>[0]) => juego.forzarTeclaParaBanco(que),
    nubes: () => {
      const banco = juego.sky?.group.getObjectByName("nubes");
      if (!banco) return null;
      const capa = banco.children[0] as
        { material?: { opacity?: number } } | undefined;
      return {
        visible: banco.visible,
        altura: Math.round(banco.position.y),
        opacidad: capa?.material?.opacity ?? null,
      };
    },
    /** Un punto en final, a `d` metros del umbral en uso y sobre el eje. */
    puntoDeFinal: (d: number) => puntoDeFinalEn(juego.campoParaBanco(juego.scenario.id), d, (x, z) =>
        juego.terrain.sampleHeight(x, z),
      ),
    /**
     * Lo mismo en el campo que se tiene debajo, o en el de `id`.
     *
     * Es lo que deja al banco del vuelo entero aterrizar **fuera** con el mismo
     * piloto que aterriza en casa. Ver `Game.campoParaBanco`.
     */
    puntoDeFinalDe: (d: number, id?: string) =>
      puntoDeFinalEn(juego.campoParaBanco(id), d, (x, z) =>
        juego.terrain.sampleHeight(x, z),
      ),
    /**
     * La pista del campo que se tiene debajo. En casa, la de siempre.
     *
     * Y al revés en el campo en el que se entra por la otra punta, que es lo
     * que hace que el piloto del banco —que lo mide todo contra esta— vuele la
     * final y la carrera hacia la otra cabecera. Ver `porLaOtraPunta`.
     */
    pistaDeAhora: () => {
      const campo = juego.campoParaBanco();
      const pista = campo?.pista ?? juego.scenario.runway;
      return campo && campo.escenario.id === porLaOtraPunta
        ? alReves(pista)
        : pista;
    },
    /** Aterrizar en el campo `id` por la otra punta. Ver `porLaOtraPunta`. */
    aterrizarPorLaOtraPunta: (id: string | null) => {
      porLaOtraPunta = id;
    },
    /** Y la cota de su asfalto. Ver `cotaDePista`. */
    cotaDePistaDeAhora: (x: number, z: number) =>
      juego.campoParaBanco()?.cotaDePista(x, z) ?? juego.terrain.cotaDeLaPista(x, z),
    /** El estado del mundo de verdad, para las comprobaciones. */
    mundoReal: () => {
      if (!juego.teselas) return null;
      const s = juego.flight.state;
      // Lo único que de verdad importa: ¿están las ruedas encima del asfalto
      // de la fotografía, o dentro de él?
      const foto = juego.teselas.alturaEn(s.position.x, s.position.z);
      return {
        asentado: juego.teselas.asentado,
        desfase: juego.teselas.desfase,
        visibles: juego.teselas.visibles,
        nuestroSuelo: juego.terrain.sampleHeight(s.position.x, s.position.z),
        suSuelo: foto,
        ruedas: s.position.y - juego.aircraft.gearHeight,
        hundido:
          foto === null
            ? null
            : s.position.y - juego.aircraft.gearHeight - foto,
        bultos: juego.bultosQuitados,
        casas:
          (juego.scene.getObjectByName("ciudad")?.visible ?? false)
            ? (
                juego.scene.getObjectByName("ciudad")!.children as {
                  count?: number;
                }[]
              ).reduce((n, m) => n + (m.count ?? 0), 0)
            : 0,
      };
    },
    /**
     * Un piloto de pruebas: una función que toca los mandos **después** de
     * que los lea el teclado.
     *
     * Hace falta porque escribir en `controls` desde fuera no sirve de nada:
     * `input.update()` los reescribe enteros cada fotograma, así que el
     * primer comprobador le ponía timón al avión y el teclado se lo quitaba
     * al instante. El avión salía recto de la plataforma y se alejaba de su
     * ruta mientras la comprobación anotaba, tan contenta, que estaba
     * rodando.
     */
    pilotar: (fn: ((c: unknown) => void) | null) => {
      juego.pilotoDePruebas = fn as
        ((c: typeof juego.input.controls) => void) | null;
    },
    /** Si la torre ya dio la luz verde para entrar en pista. Para el banco. */
    luzVerde: () => juego.plan?.autorizado ?? null,
    /**
     * **La vuelta a la raya**: si la tarjeta del tractor está ofrecida, en qué va el
     * tractor, tocarla como un dedo y un sitio del campo junto a la raya donde pararse.
     * Lo usa `scripts/ver-vuelta-a-la-raya.mjs`. Ver `Game.atenderALaHierba`.
     */
    vueltaALaRaya: () => juego.vueltaALaRayaParaBanco,
    tocarElTractor: () => juego.tocarElTractorParaBanco(),
    hierbaJuntoALaRaya: (metros?: number) => juego.hierbaJuntoALaRayaParaBanco(metros),
    /** La raya entera de ahora, la que mira el tractor, en coordenadas del mundo. */
    laRaya: () => juego.plan?.laRaya ?? [],
    ruta: () => juego.plan?.rutaVisible() ?? [],
    /**
     * El arco de agua (#143) puesto `adelante` metros por delante del avión, con el
     * agua corriendo; con `"raya"`, donde lo pondría una llegada en la raya de ahora
     * leída al revés; con `null`, quitado. Para el banco de rendimiento y las capturas.
     */
    arcoDeAgua: (adelante: number | "raya" | null) => juego.arcoParaBanco(adelante),
    /** La puerta asignada a esta llegada. Tiene que ser siempre la misma. */
    puerta: () => juego.plan?.puertaAsignada ?? null,
    /** Y la misma sin redondear, que es donde se ven las horquillas. */
    rutaCruda: () => juego.plan?.rutaCruda() ?? [],
    /**
     * El back-taxi: dónde toca girar y dónde está el avión, en ejes de pista.
     *
     * De aquí cuelga que haya V1 o no: mientras la bandera esté puesta, el
     * juego cree que esto es rodaje. Ver `deducir` en `flight/vuelo.ts`.
     */
    backTaxi: () => {
      const r = juego.scenario.runway;
      const s = juego.flight.state;
      const e = enEjesDePista(s.position.x, s.position.z, r.x, r.z, r.heading);
      return {
        giro: juego.plan?.dondeSeGira ?? null,
        along: +e.along.toFixed(0),
        restante: +Math.max(0, r.length / 2 - e.along).toFixed(0),
      };
    },
    /** Qué mandos de cabina hay, y cuál cae bajo un punto de la pantalla. */
    botones: () => juego.aircraftMesh.botones?.hay ?? null,
    mandoEn: (x: number, y: number) => {
      const lienzo = juego.renderer.domElement;
      const r = lienzo.getBoundingClientRect();
      return (
        juego.aircraftMesh.botones?.cualEsta(
          ((x - r.left) / r.width) * 2 - 1,
          -(((y - r.top) / r.height) * 2 - 1),
          juego.camera,
        ) ?? null
      );
    },
    /**
     * **Qué pieza del avión hay en este píxel de la pantalla.**
     *
     * La sonda que faltaba, y se echó de menos delante de una captura: en la
     * cabina del biplano cruzaba un arco naranja por delante del salpicadero y
     * no había forma de saber qué era. Leyendo el guion de Blender salían tres
     * candidatos igual de plausibles —la hélice, el ala baja y el capó— y los
     * tres se podían defender con una regla de tres. Dos de los tres eran
     * mentira.
     *
     * Es la versión general de `mandoEn`, que ya hacía esto mismo pero solo
     * con los botones. Se mira **desde donde mira quien juega**, que es la
     * única forma de contestar a una queja que viene con foto: en píxeles de
     * pantalla, y contra la escena entera.
     *
     * Devuelve los nombres desde lo más cerca a lo más lejos, porque saber qué
     * hay detrás de lo que tapa es justo la mitad de la respuesta.
     */
    queHayEn: (x: number, y: number, cuantos = 4) => {
      const lienzo = juego.renderer.domElement;
      const r = lienzo.getBoundingClientRect();
      const rayo = new Raycaster();
      rayo.setFromCamera(
        new Vector2(
          ((x - r.left) / r.width) * 2 - 1,
          -(((y - r.top) / r.height) * 2 - 1),
        ),
        juego.camera,
      );
      const vistos: { nombre: string; a: number }[] = [];
      for (const t of rayo.intersectObject(juego.aircraftMesh.group, true)) {
        /*
         * **Solo superficies.** Un rayo «toca» una nube de puntos a menos de
         * un metro de cualquiera de ellos —el umbral del `Raycaster` va en
         * unidades del mundo, no en píxeles—, así que las luces del avión,
         * que son puntos de unos pocos píxeles, salían tapando relojes que se
         * veían enteros: el JAZ 25 daba sus luces de tráfico delante del
         * horizonte y del variómetro. Lo que tapa algo es una malla.
         */
        if (!(t.object as { isMesh?: boolean }).isMesh) continue;
        // El nombre que sirve es el de la pieza, y una malla sin nombre lo
        // hereda del grupo que la cuelga: lo contrario devuelve una lista de
        // cadenas vacías, que es no contestar.
        let quien: Object3D | null = t.object;
        while (quien && !quien.name) quien = quien.parent;
        vistos.push({
          nombre: quien?.name ?? "?",
          a: Math.round(t.distance * 100) / 100,
        });
        if (vistos.length >= cuantos) break;
      }
      return vistos;
    },
    /**
     * El pintor, para poder hacerle una foto a algo que está lejos.
     *
     * Plantar una cámara al lado de una pieza del mundo y pintar un fotograma
     * es la única forma de enseñar cómo se ve algo que está a dos kilómetros
     * sin volar hasta allí. Solo desarrollo, como toda esta bolsa.
     */
    pintor: () => juego.renderer,
    /**
     * Y la cámara de verdad, para poder clonarla y mirar desde otro sitio.
     *
     * **No se llama `camara` porque ese nombre ya estaba cogido** —lo usa la
     * sonda que cuenta los bits de profundidad— y en un objeto de JavaScript
     * la segunda clave repetida gana en silencio: puesta así, la otra dejaba
     * de existir sin que nada fallara. Lo cazó el compilador, que para eso
     * está; a ojo no se ve, porque las dos líneas están a cuatrocientas de
     * distancia.
     */
    camaraViva: () => juego.camera,
    /**
     * Dónde cae el sol en la pantalla, en píxeles, y a qué altura está.
     *
     * Hace falta para poder decir si una mancha rara del cielo **es** el sol o
     * es otra cosa. Sin esto se contesta mirando una captura y adivinando, que
     * es como se contestó la primera vez y se adivinó mal dos veces seguidas.
     *
     * `dentro` dice si cae en el cuadro; `altura` es la del sol sobre el
     * horizonte, en grados, que es lo que decide el color del cielo.
     */
    solEnPantalla: () => {
      const d = juego.sky.sunDirection;
      const lienzo = juego.renderer.domElement;
      const v = new Vector3(d.x, d.y, d.z)
        .multiplyScalar(1000)
        .add(juego.camera.position);
      juego.camera.updateMatrixWorld();
      v.project(juego.camera);
      return {
        x: Math.round(((v.x + 1) / 2) * lienzo.clientWidth),
        y: Math.round(((1 - v.y) / 2) * lienzo.clientHeight),
        dentro: v.x >= -1 && v.x <= 1 && v.y >= -1 && v.y <= 1 && v.z < 1,
        altura: Math.round((Math.asin(d.y) * 180) / Math.PI * 10) / 10,
      };
    },
    /**
     * Cuántas letras salieron en el último repintado de las pantallas de
     * cabina.
     *
     * Es la misma cuenta que el banco del cuadro plano ya hacía contando
     * rótulos del SVG —«en el primer peldaño el cuadro no tiene ni una
     * letra»—, traída a la superficie donde de verdad se mira. Sin ella, las
     * dos podían decir cosas distintas y de hecho las decían. Ver
     * `rotulosDeLaCabina`.
     */
    rotulosDeCabina: () => rotulosDeLaCabina(),
    /** Y cuántas cifras, que es lo otro que hay que poder medir. */
    cifrasDeCabina: () => cifrasDeLaCabina(),
    /** El otro avión de la frecuencia: dónde está cada uno. Ver `trafico.ts`. */
    trafico: () => juego.trafico?.quienes() ?? [],
    /**
     * Que un tráfico diga algo, y se le dibuje donde lo dice: para poner uno
     * que sale a rodar detrás de ti y mirar la cola sin esperar a que la
     * frecuencia lo saque. Ver `Trafico.anuncia`.
     */
    traficoAnuncia: (matricula: string, clave: string, puedeAterrizar = false) =>
      juego.trafico?.anuncia(matricula, clave, puedeAterrizar),
    /** Cómo va cada uno del tráfico por dentro. Ver `porDentro` en `trafico.ts`. */
    traficoPorDentro: () => juego.trafico?.porDentro() ?? [],
    /**
     * Quién del tráfico tiene una calle de tu raya, y lo que barre el que empujan.
     * Ver `tramosQueTienen` en `trafico.ts`.
     */
    traficoTramos: () => juego.trafico?.tramosQueTienen() ?? [],
    /** El grupo del tráfico, para mirar sus tractores. Ver `empujar` en `trafico.ts`. */
    traficoGrupo: () => juego.trafico?.grupo ?? null,
    /** La fila de llegadas del tráfico. Ver `secuencia` en `trafico.ts`. */
    secuencia: () => juego.trafico?.secuencia() ?? [],
    /**
     * Lo que ve el TCAS: qué equipo lleva el avión, qué pinta la carta y
     * cuántos avisos lleva dados. Ver `flight/tcas.ts`.
     */
    tcas: () => juego.tcasParaBanco,
    /** Cómo ve el TCAS a uno de ellos. Ver `Tcas.comoVeA`. */
    tcasComoVeA: (id: string) => juego.tcasComoVeAParaBanco(id),
    /**
     * **Lo que la radio ha nombrado de otros aviones**, con la matrícula o el
     * nombre del TCAS de cada uno. El banco comprueba que cada uno está en el
     * mundo al nombrarlo. Ver `nombrados` en `game.ts`.
     */
    nombrados: () => juego.nombradosParaBanco,
    /** Con quién se habla por la radio ahora. Ver `flight/dependencia.ts`. */
    dependencia: () => juego.dependenciaParaBanco,
    /**
     * Transpondedores de prueba para el TCAS, sin dibujo ni radio: el banco
     * del radar pone uno en cada dirección y mira dónde sale. `null` los quita.
     */
    intrusosDePrueba: (lista: Intruso[] | null) => {
      juego.intrusosDePrueba = lista ?? [];
    },
    /** La última carta pintada en la cabina, en píxeles. */
    cartaDeCabina: () => ultimaCartaDeLaCabina(),
    /**
     * **Cada avión del mundo, y si se ve**: de las tres fuentes de tráfico,
     * dónde está, si su dibujo está encendido y dónde cae en la pantalla.
     * Es lo que el banco cuenta frente a los rombos del TCAS. Un avión se da
     * por dibujado si hay un cuerpo encendido de su tráfico a menos de diez
     * metros de donde dice estar.
     */
    avionesDelMundo: () => {
      const s = juego.flight.state;
      const cam = juego.camera;
      cam.updateMatrixWorld();
      const lienzo = juego.renderer.domElement;
      const ancho = lienzo.clientWidth;
      const alto = lienzo.clientHeight;
      const cuerpos: Vector3[] = [];
      for (const g of juego.gruposDelTraficoParaBanco) {
        if (!g.visible) continue;
        for (const c of g.children) {
          let encendido = c.visible;
          for (let p = c.parent; p && encendido; p = p.parent)
            encendido = p.visible;
          if (encendido) cuerpos.push(c.getWorldPosition(new Vector3()));
        }
      }
      const fuentes: { id: string; x: number; y: number; z: number }[] = [];
      for (const q of juego.trafico?.quienes() ?? [])
        fuentes.push({ id: `circuito:${q.matricula}`, x: q.x, y: q.y, z: q.z });
      for (const q of juego.avionesDeRutaParaBanco?.quienes() ?? [])
        fuentes.push({ id: `ruta:${q.id}`, x: q.x, y: q.y, z: q.z });
      for (const q of juego.islenosParaBanco?.quienes() ?? [])
        fuentes.push({ id: `islas:${q.id}`, x: q.x, y: q.y, z: q.z });
      return fuentes.map((f) => {
        const v = new Vector3(f.x, f.y, f.z);
        const dibujado = cuerpos.some((c) => c.distanceTo(v) < 10);
        v.project(cam);
        const enPantalla =
          v.z > -1 && v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1;
        const suelo = juego.terrain.sampleHeight(f.x, f.z);
        return {
          id: f.id,
          x: f.x,
          y: f.y,
          z: f.z,
          enElSuelo: f.y - suelo < 5,
          distancia: Math.hypot(f.x - s.position.x, f.z - s.position.z),
          relativa: f.y - s.position.y,
          dibujado,
          enPantalla: dibujado && enPantalla,
          px: Math.round(((v.x + 1) / 2) * ancho),
          py: Math.round(((1 - v.y) / 2) * alto),
        };
      });
    },
    /**
     * A quién le ha dado ya la radio información de tráfico en esta pasada.
     * Ver `flight/informacion-de-trafico.ts`.
     */
    informacionDeTrafico: () => juego.informacionDeTraficoParaBanco,
    /** Por qué no se informó del tráfico en el último paso. */
    porQueCallaLaInformacion: () => juego.porQueCallaLaInformacionParaBanco,
    /**
     * Pone a uno del circuito donde dice una llamada —«otro.enCola»,
     * «otro.final»—, para mirar el TCAS sin esperar a que le toque hablar.
     * Solo mueve el dibujo: la frecuencia no se entera. Ver `Trafico.anuncia`.
     */
    anunciarTrafico: (matricula: string, clave: string, aterriza = true) =>
      juego.trafico?.anuncia(matricula, clave, aterriza),
    /**
     * De qué familia es el cuadro de este avión, que lo manda el motor.
     *
     * Hace falta fuera porque el banco de cabina exigía dos cristales a los
     * seis aviones —un G1000 en un entrenador de escuela— y sin esto no tenía
     * con qué distinguirlos. Ver `familiaDe`.
     */
    familia: () => familiaDe(juego.aircraft),
    /** Si esta cabina es de avión de línea: lo dice su panel de techo. */
    deLinea: () => !!juego.aircraftMesh.group.getObjectByName("panel-de-techo"),
    /** Cuántos asientos de pilotaje trae el modelo. */
    plazas: () => {
      let n = 0;
      juego.aircraftMesh.group.traverse((o) => {
        if (/^asiento(-\d+)?$/.test(o.name)) n++;
      });
      return n;
    },
    /**
     * La cota del asfalto **debajo de un punto**, m.
     *
     * Hace falta fuera porque una pista con pendiente no está a una sola cota:
     * la de La Palma baja once metros y medio, y un piloto que vuele la senda
     * contra la cota del centro toca ciento veinte metros corto en la cabecera
     * alta. Ver `Terrain.cotaDeLaPista`.
     */
    cotaDePista: (x: number, z: number) => juego.terrain.cotaDeLaPista(x, z),
    /** Por qué cabecera se opera hoy y con qué tiempo. Ver `conViento`. */
    cabecera: () =>
      cabeceraEnUso(juego.campoParaBanco()?.escenario ?? juego.scenario),
    meteo: () => juego.scenario.meteo ?? null,
    /** Qué relojes del panel están encendidos y qué mide cada uno. */
    relojes: () => juego.aircraftMesh.relojes?.hay ?? [],
    /** Todos los avisos sonoros, con su instante. Ver `Game.avisar`. */
    sonidos: () => juego.loQueSono,
    pista: () => juego.scenario.runway,
    /**
     * Los edificios del aeródromo, con su planta y su altura.
     *
     * Para el banco: comprobar que están dibujados **y** que paran a un
     * avión hace falta saber dónde están, y eso solo lo sabe el fichero del
     * aeródromo.
     */
    edificios: () =>
      (juego.scenario.aerodrome?.buildings ?? []).map((e) => ({
        alto: alturaDeEdificio(e),
        // Del fichero al mundo: la Y del norte es la Z negativa.
        puntos: e.polygon.map(([x, y]) => [x, -y] as [number, number]),
        /*
         * Y lo que el banco necesita para no pedir lo que no toca: una
         * marquesina no para a un avión a propósito —ver `paraUnAvion`—, y
         * los de la granja no son prismas del aeródromo, los levanta ella con
         * su forma —ver `laDibujaLaGranja`—. Sin esto el banco contaba los
         * siete tejados de Tenerife Norte como paredes que faltaban.
         */
        paraUnAvion: paraUnAvion(e),
        deLaGranja: juego.scenario.aerodrome?.granja === true && laDibujaLaGranja(e),
      })),
    /**
     * Cómo se sortean las órdenes de irse al aire: `siempre`, `nunca` o
     * `auto`. Para el banco. Ver `ordenes`.
     */
    mandarFrustrar: (como: "auto" | "siempre" | "nunca" = "siempre") => {
      juego.laAproximacion.ordenes = como;
    },
    /**
     * Y levantarla, como cuando la vaca se va de la pista: la torre da verde
     * con el avión en el aire. Para mirar qué dice la lámpara ahí, que es
     * «podés aterrizar» y no «podés entrar». Ver `luzDeTorre`.
     */
    levantarLaOrden: () => juego.laAproximacion.levantarLaOrden(),
    /** El percance que ha parado el vuelo, si lo hay. Congela el avión. */
    /**
     * Qué bulto hay más cerca de un punto, y de qué tamaño.
     *
     * Hizo falta el día que un percance «edificio» señalaba un edificio que
     * estaba a veintiocho metros: el índice de bultos no lleva solo los del
     * aeródromo —también la ciudad entera, el coche del sígame y la vaca— y sin
     * preguntarle a él no hay manera de saber contra qué se chocó.
     */
    bultoCerca: (x: number, z: number) => juego.bultos.cercaDe(x, z),
    /** Y si ahí, a esa altura, hay bulto de verdad. Es la pregunta que vale. */
    chocaEn: (x: number, y: number, z: number) => juego.bultos.choca(x, y, z),
    percance: () => juego.percance,
    /** La pista del otro aeropuerto, ya en coordenadas de este mundo. */
    pistaDelVecino: () => juego.pistaDelVecino,
    /** Las pistas de todos los destinos, en coordenadas de este mundo. */
    pistasDeLosVecinos: () => juego.pistasDeLosVecinos,
    /**
     * **La despresurización, desde fuera**: el ejercicio de la cabina sin
     * aire. Devuelve si pudo. Ver `Game.despresurizar` y
     * `flight/despresurizacion.ts`.
     */
    despresurizar: () => juego.despresurizar(),
    /**
     * Y cómo va: la altitud de cabina y su ritmo, en metros, si se perdió el
     * aire, los aerofrenos y el ejercicio con sus tiempos, si hay uno.
     */
    presurizacion: () => {
      const d = juego.descensoDeEmergencia;
      return {
        cabina: juego.cabinaDelAvion.altitud,
        ritmo: juego.cabinaDelAvion.ritmo,
        despresurizada: juego.cabinaDelAvion.despresurizada,
        aerofrenos: juego.input.controls.aerofrenos ?? 0,
        descenso: d
          ? {
              desde: d.desde,
              alturaAlEmpezar: d.alturaAlEmpezar,
              objetivo: d.objetivo,
              avisoEn: d.avisoEn,
              mascarasEn: d.mascarasEn,
              abajoEn: d.abajoEn,
              segundos: d.segundos,
            }
          : null,
      };
    },
    /** Los aerofrenos, pedidos como se piden: con su palanca. */
    pedirAerofrenos: (abiertos: boolean) => {
      juego.input.palancaDeAerofrenos.ponerPalanca(abiertos ? "fuera" : "recogida");
    },
    /**
     * **La palanca de los aerofrenos y el autofreno**, como están: la
     * posición, el selector, si el autofreno frena, y dónde están los paneles
     * de vuelo y los de tierra. Ver `flight/palanca-de-aerofrenos.ts`.
     */
    aerofrenos: () => {
      const p = juego.input.palancaDeAerofrenos;
      return {
        palanca: p.palanca,
        autofreno: p.modo,
        frenando: p.frenando,
        enVuelo: juego.input.controls.aerofrenos ?? 0,
        enTierra: juego.input.controls.frenosDeTierra ?? 0,
        pide: juego.input.controls.autofreno ?? 0,
      };
    },
    /** La palanca a una posición, como la mueve quien vuela. */
    ponerPalancaDeAerofrenos: (p: "recogida" | "armada" | "fuera") =>
      juego.input.palancaDeAerofrenos.ponerPalanca(p),
    /** El selector del autofreno. */
    ponerAutofreno: (m: "off" | "lo" | "med" | "max") =>
      juego.input.palancaDeAerofrenos.ponerAutofreno(m),
    /**
     * **Y un piloto que vuela el descenso de emergencia** como una
     * tripulación: gas al ralentí, aerofrenos —o el tren, en el que no los
     * lleva— y la velocidad máxima con el morro. Con `false`, lo suelta. Ver
     * `PilotoDelDescenso`.
     */
    volarElDescenso: (si = true) => {
      if (!si) {
        juego.pilotoDePruebas = null;
        return;
      }
      const avion = juego.aircraft;
      const piloto = new PilotoDelDescenso(avion);
      const rumbo = juego.flight.state.heading;
      let antes = juego.relojDelJuego;
      juego.pilotoDePruebas = (c) => {
        const s = juego.flight.state;
        const dt = Math.max(1 / 240, juego.relojDelJuego - antes);
        antes = juego.relojDelJuego;
        const aire = juego.flight.aireDelDia();
        const r = piloto.mandos(
          {
            heading: s.heading,
            alabeo: bankAngleOf(s.orientation),
            cabeceo: pitchAngleOf(s.orientation),
            altitud: s.position.y,
            vertical: s.velocity.y,
            velocidad: indicatedAirspeed(s.airspeed, s.position.y, aire),
            gas: 0,
            verdadera: s.airspeed,
            ritmoDeCabeceo: s.pitchRate,
            // Como el del juego. Ver `timonDelPaso` en `model.ts`.
            timon: juego.flight.timonDelPaso(),
            /*
             * Y el aire que sube o baja, como se lo da el juego a su
             * automático en cualquier modo, también cambiando de nivel con la
             * velocidad en el morro: la tripulación del ejercicio vuela con
             * ese mismo automático. Ver `porElAire`.
             */
            subeElAire: juego.subeElAireParaBanco,
            // Y lo que pide el ala inclinada, igual: ver `porElViraje`.
            ...juego.anguloSinSustentacion(),
          },
          rumbo,
          dt,
          aire,
        );
        c.throttle = 0;
        c.elevator = r.elevator;
        c.aileron = r.aileron;
        c.trim = 0;
        if (avion.aerofrenos !== null && !juego.input.aerofrenosAbiertos)
          juego.input.palancaDeAerofrenos.ponerPalanca("fuera");
        if (avion.aerofrenos === null && avion.trenRetractil && !juego.input.trenQueSePide)
          juego.input.alternarTren();
      };
    },
    /**
     * Lo que mueve el morro un timón a fondo, aquí y ahora: lo que el juego le da
     * a su automático, para que el banco se lo dé igual. Ver `autoridadDelTimon`.
     */
    autoridadDelTimon: () =>
      autoridadDelTimon(
        juego.aircraft,
        airDensity(juego.flight.state.position.y, juego.flight.aireDelDia()),
        juego.flight.state.airspeed,
      ),
    /**
     * Y lo que se amortigua solo su morro, también como en el juego (H120). Ver
     * `AMORTIGUAMIENTO_SUFICIENTE`.
     */
    amortiguaElMorro: () =>
      amortiguaElMorro(
        juego.aircraft,
        airDensity(juego.flight.state.position.y, juego.flight.aireDelDia()),
        juego.flight.state.airspeed,
      ),
    /**
     * Lo que sube el aire donde está el avión, m/s: lo que el juego le da a su
     * automático, para que el banco se lo dé igual. Ver `porElAire`.
     */
    subeElAire: () => juego.subeElAireParaBanco,
    /**
     * El ángulo de sustentación nula del ala con sus flaps de ahora, rad: lo
     * que el juego le da a su automático para el viraje, para que el banco se
     * lo dé igual. Ver `porElViraje`.
     */
    anguloSinSustentacion: () => juego.anguloSinSustentacion().anguloSinSustentacion,
    /**
     * **La palanca que pide el picado del suelo**, `−ΔCm/cmδ`, del último paso
     * del modelo: la que la recogida del banco suma para sostener el morro en
     * el colchón (H56). Cero en el modelo sencillo. Ver `palancaDelSuelo`.
     */
    palancaDelSuelo: () => juego.flight.palancaDelSuelo?.() ?? 0,
    /**
     * **La indicada de ahora**, m/s y sin redondear: la que se compara con las V
     * del manual —V1, Vr, V2, Vref—, que son indicadas. Un banco que tira cuando
     * la verdadera pasa la Vr rota antes que el juego en cuanto el campo es alto
     * o el día caliente (H38d). Ver `indicadaDe` en `flight/atmosphere.ts`.
     */
    indicada: () => juego.indicadaAhora(),
    /** La velocidad que recibe la pantalla de la cabina, en nudos. */
    velocidadDeCabina: () =>
      Math.round(juego.indicadaAhora() * 1.94384),
    /**
     * **Lo que el juego le suma a la Vref en la final**, nudos: la regla del
     * reactor o la de la FAA según el avión, con el viento del parte. El banco
     * del vuelo entero llevaba su propia cuenta —la del reactor en todos, con
     * lo que medía su anemómetro—. Ver `margenDeLaFinal`.
     */
    margenDeLaFinal: () => juego.margenDeLaFinalParaBanco,
    /**
     * **La marca de velocidad que pide la escalera ahora**, nudos indicados.
     * El banco del trayecto la vuela bajando en el avión sin gases
     * automáticos; en el que los lleva, ya la vuelan ellos.
     */
    marcaDeVelocidad: () => juego.marcaDeVelocidadParaBanco,
    /** En qué campo está el avión ahora: el de salida o el de destino. */
    campoDeAhora: () => juego.campoDeAhoraParaBanco,
    /** El OACI del aeródromo que se tiene debajo. */
    aerodromoDeAhora: () => juego.campoParaBanco()?.aerodromo?.id ?? null,
    /**
     * **La pendiente de la pista de ese campo por la cabecera en uso**, en
     * fracción y positiva cuesta arriba: la del despegue, de la punta al final
     * de la TORA, y la de la toma, del umbral al final de la LDA. Son las que
     * llevan la pista que hace falta hoy, la V1 y la toma (H229).
     */
    pendientesDeLaPista: (id?: string) => {
      const campo = juego.campoParaBanco(id);
      return campo
        ? { despegue: pendienteAlDespegar(campo.escenario), toma: pendienteAlAterrizar(campo.escenario) }
        : null;
    },
    /**
     * Si ese campo tiene frecuencia: uno sin torre —el privado, Ayolas, o una
     * pista sin aeródromo— no tiene quien conteste, ni tráfico que se oiga, ni
     * a nadie volando su circuito. Ver `ponerTrafico` y `sinTorre`.
     */
    conFrecuencia: (id?: string) => {
      const campo = juego.campoParaBanco(id);
      return !!campo && !sinTorre(campo.escenario.aerodrome);
    },
    /**
     * Si en ese campo contesta un AFIS, que informa y no autoriza: allí no hay
     * lámpara ni «cleared to land» que esperar, sino «pista libre». Ver
     * `Aerodrome.afis`.
     */
    conAfis: (id?: string) => esAfis(juego.campoParaBanco(id)?.escenario.aerodrome),
    /**
     * Si la lámpara de la torre se ve en pantalla. La luz se lleva por dentro
     * también en un AFIS —es la cuenta de cuándo la pista está libre—, así
     * que lo que se mira es lo que se ve. Ver `setLuzDeTorre` en `ui/hud.ts`.
     */
    lamparaEncendida: () => {
      const caja = document.querySelector<HTMLElement>('[data-hud="torre"]');
      return !!caja && !caja.hidden;
    },
    /** Los aeródromos que el cuaderno da por visitados. */
    aerodromosVisitados: () => juego.aerodromosVisitadosParaBanco,
    /** A cuánto y hacia dónde señala la aguja. Ver `Game.agujaParaBanco`. */
    aguja: () => juego.agujaParaBanco,
    /**
     * **Si se ha perdido lejos o mar adentro**, si el automático vira hacia el
     * campo y con qué rumbo. Lo usa `scripts/ver-perdido.mjs`; ver
     * `flight/perdido.ts`.
     */
    perdido: () => juego.perdidoParaBanco,
    /**
     * **Dónde está el rotor del helicóptero respecto al anillo turbillonario**:
     * lo que baja y lo que avanza en múltiplos de su inducida en estacionario, y
     * la zona. `null` en un avión. Ver `zonaDelAnillo` en `flight/helicoptero.ts`.
     */
    anillo: () => juego.anilloParaBanco,
    /**
     * **Cómo va la misión**: el objetivo de ahora, la espera, el sitio al que se
     * va, y lo dicho y lo de la gente en orden. Lo usa `scripts/ver-mision-teno.mjs`.
     */
    mision: () => juego.misionParaBanco,
    /**
     * **La gente de la misión**: cuántos esperan, andan y están dentro, el
     * tripulante, la puerta y dónde está cada uno. Ver `world/gente-de-la-mision.ts`.
     */
    gente: () => juego.genteParaBanco,
    /** Y quitarla del dibujo sin tocar lo que hace, para medir lo que cuesta. */
    genteApagada: (apagada: boolean) => {
      juego.genteDibujada.apagada = apagada;
    },
    /**
     * La ruta de este tramo: de dónde sale, a dónde va, el desvío de la
     * reserva si lo hay, el alternativo y a qué campo apunta la flecha.
     */
    rutaDelVuelo: () => juego.rutaParaBanco,
    /**
     * A qué campos puede ir este vuelo y cuáles no caben con este avión. Lo
     * pregunta el banco de vuelo entero antes de volar (H209). Ver
     * `Game.destinosParaBanco`.
     */
    destinosDelVuelo: () => juego.destinosParaBanco,
    /**
     * El plan de vuelo con sus puntos, a cuál se va y lo que falta. Ver
     * `Game.planParaBanco` y `flight/ruta.ts`.
     */
    planDeVuelo: () => juego.planParaBanco,
    /**
     * Apuntarse al punto de descenso, como se apuntaría la megafonía. Ver
     * `Game.alEmpezarElDescenso`.
     */
    alEmpezarElDescenso: (oyente: Parameters<Game["alEmpezarElDescenso"]>[0]) =>
      juego.alEmpezarElDescenso(oyente),
    /** Lo que persigue el piloto automático: rumbo, altitud y velocidad. */
    objetivosDelPiloto: () => juego.objetivosParaBanco,
    /**
     * **El juego entero, para las trazas.** Un banco que quiere saber quién
     * escribe un mando tiene que poder ponerle un espía al objeto de los
     * mandos, y eso no se hace con una pregunta cerrada. Solo en desarrollo,
     * como todo este fichero. Ver `scripts/verificar-crucero.mjs`.
     */
    juegoParaTrazas: () => juego,
    /** **El salto bajo tapa**: cómo va, y pedirlo a esa hora del vuelo. Ver `scripts/verificar-salto.mjs`. */
    salto: () => juego.saltoParaBanco,
    saltar: (t: number) => juego.pedirSalto(t),
    /** Cambia el destino como si se tocara la tarjeta hasta llegar a él. */
    ponerDestino: (id: string) => juego.ponerDestinoParaBanco(id),
    /** Deja el depósito con estos kilos, para llegar a la reserva sin esperar. */
    ponerCombustible: (kilos: number) => juego.ponerCombustibleParaBanco(kilos),
    /** Lo que se carga para el tramo de ahora. Ver `cargaDelTramoParaBanco`. */
    cargaDelTramo: () => juego.cargaDelTramoParaBanco,
    /**
     * La tarjeta del destino, como si se tocara: en tierra carga para el
     * destino nuevo. Ver `seCargaAlCambiarDeDestino`.
     */
    siguienteDestino: () => juego.siguienteDestino(),
    /** Si se vuela sin motor. Ver `flight/sin-motor.ts`. */
    sinMotor: () => juego.sinMotorParaBanco,
    /**
     * El ejercicio de emergencia en marcha: qué falla, cómo va y cómo acabó,
     * con los motores uno a uno. Ver `flight/practica.ts`.
     */
    ejercicio: () => juego.ejercicioParaBanco,
    /**
     * El ejercicio de la tormenta: cómo va, lo más cerca que se pasó del rojo
     * y cómo acabó, con la célula y lo que llueve dentro. Ver
     * `flight/practica-de-tormenta.ts`.
     */
    tormenta: () => juego.tormentaParaBanco,
    /**
     * La lección del helicóptero en marcha: cuál, por dónde va, lo que lleva
     * quieto, lo que pedía abajo y arriba y de quién son los pedales. Ver
     * `flight/lecciones-del-rotor.ts`.
     */
    leccionDelRotor: () => juego.leccionDelRotorParaBanco,
    /**
     * «Seguí la aguja»: la fase, lo que se apartó la estela, la estación y
     * dónde se empezó. Ver `flight/seguir-la-aguja.ts`.
     */
    seguirLaAguja: () => juego.seguirLaAgujaParaBanco,
    /**
     * «¿En qué radial estoy?»: la fase, el radial encontrado, si salió la
     * bandera al pasar y dónde se empezó. Ver `flight/en-que-radial-estoy.ts`.
     */
    enQueRadialEstoy: () => juego.enQueRadialEstoyParaBanco,
    /**
     * «Se apaga el GPS»: la fase, dónde se quedó el plano, si la tarjeta de
     * casa va sin GPS, la NAV y lo que queda por decir. Ver
     * `flight/gps-con-apagones.ts`.
     */
    gps: () => juego.gpsParaBanco,
    /**
     * «Interceptar un radial»: la fase, el radial pedido, lo que la barra se
     * fue al otro lado y dónde se empezó. Ver `flight/interceptar-un-radial.ts`.
     */
    interceptarUnRadial: () => juego.interceptarUnRadialParaBanco,
    /**
     * «Apuntá al viento»: la fase, el sitio, dónde empezó, lo que se apartó
     * la raya, la corrección medida y las dos rayas del suelo. Ver
     * `flight/deriva.ts`.
     */
    deriva: () => juego.derivaParaBanco,
    /**
     * La final con viento cruzado: la técnica, la fase, de qué lado entra el
     * viento, el cangrejo que pide, lo medido y cómo tocó. Ver
     * `flight/final-con-viento-cruzado.ts`.
     */
    cruzado: () => juego.cruzadoParaBanco,
    /**
     * El despegue de pista corta: la fase, cómo se pasó el monte y con cuánto
     * margen, dónde está el monte y las velocidades del avión. Ver
     * `flight/pista-corta.ts`.
     */
    pistaCorta: () => juego.pistaCortaParaBanco,
    /**
     * «Rumbo de noche»: la fase, la hora del ejercicio y la del cielo, el sol,
     * el rumbo pedido, lo que se apartó el morro, cómo llegó y si las luces
     * de la ciudad están encendidas. Ver `flight/rumbo-de-noche.ts`.
     */
    rumboDeNoche: () => juego.rumboDeNocheParaBanco,
    /**
     * «Rumbo y reloj»: la fase, el destino, el plan, lo que lleva y le queda
     * al reloj, el rumbo medio volado, dónde quedó el sitio, lo que enseña el
     * cronómetro y las dos rayas. Ver `flight/estima.ts`.
     */
    estima: () => juego.estimaParaBanco,
    /**
     * «El altímetro miente»: la fase, la colocación con la cima medida, el
     * QNH dado, cuándo se puso la rueda, el margen de verdad y el que decía
     * la aguja al pasar la cima, la ventanilla, la altitud de verdad y la
     * indicada. Ver `flight/el-altimetro-miente.ts`.
     */
    altimetro: () => juego.altimetroParaBanco,
    /**
     * El amerizaje: la fase, de dónde vienen las olas, dónde empezó, la nota al
     * tocar y lo que hay debajo. Ver `flight/amerizaje.ts`.
     */
    amerizaje: () => juego.amerizajeParaBanco,
    /**
     * «Dos radiales que se cortan»: la fase, las dos radios, los radiales
     * leídos, la cruz y lo lejos que cayó del avión. Ver `flight/dos-radiales.ts`.
     */
    dosRadiales: () => juego.dosRadialesParaBanco,
    /**
     * «Aterrizar con las agujas»: la fase, el ILS, lo que marcan las dos
     * agujas en puntos y lo que marcaban en los mínimos. Ver
     * `flight/ils-con-agujas.ts`.
     */
    ilsConAgujas: () => juego.ilsConAgujasParaBanco,
    /**
     * «La brújula baila»: la fase, la inclinación del campo, lo que marcan la
     * brújula del parabrisas y el direccional, el alabeo, cuánto mintió y
     * cuánto bailó. Ver `flight/brujula-que-baila.ts`.
     */
    brujula: () => juego.brujulaParaBanco,
    /**
     * El direccional que se va y «Poné en hora el giróscopo»: lo que marca,
     * lo que se ha ido, la brújula, la deriva, el reloj apurado y la fase.
     * Ver `flight/direccional.ts` y `flight/giroscopo-en-hora.ts`.
     */
    giroscopo: () => juego.giroscopoParaBanco,
    /** La perilla del direccional, como la tecla o el dedo: `pasos` muescas. */
    girarElDireccional: (pasos: number) => juego.girarElDireccional(pasos),
    /**
     * «El pitot se hiela»: lo que marca la aguja y lo de verdad, el hielo, la
     * calefacción, el frío de fuera, la nube y la fase. Ver
     * `flight/pitot-helado.ts`.
     */
    pitot: () => juego.pitotParaBanco,
    /** El interruptor de la calefacción del pitot, como la tecla. */
    calefaccionDelPitot: () => juego.alternarLaCalefaccionDelPitot(),
    /** El morse de la radio: si suena, de quién, y lo último identificado. Ver `audio/morse.ts`. */
    morse: () => juego.morseParaBanco,
    /** Enseña o esconde la nube de la tormenta, para medir lo que cuesta. */
    verLaTormenta: (si: boolean) => juego.verLaTormentaParaBanco(si),
    /** Un rayo de la tormenta ya: de lejos, o en el avión. */
    rayoDeLaTormenta: (enElAvion = false) => juego.rayoParaBanco(enElAvion),
    /**
     * El planeo de este avión —velocidad indicada, m/s, y fineza— con las dos
     * que el piloto del banco necesita para posarse: la de aproximación y el
     * tope de los flaps.
     */
    planeo: () => ({
      ...planeoDe(juego.avionConPeso()),
      vref: juego.vrefDeAhora(),
      // La de los flaps de aterrizaje, que es la que mira el piloto del banco
      // para sacarlos del todo. La placa entera, al lado.
      vfeKt: vfeDeAterrizaje(juego.aircraft.vfePorMuesca),
      vfePorMuesca: juego.aircraft.vfePorMuesca,
    }),
    /** Las células de tormenta de hoy. */
    celdasDeHoy: () => juego.celdasParaBanco,
    /** Los otros aviones de la ruta, con su nivel. */
    traficoDeRuta: () =>
      (juego.avionesDeRutaParaBanco?.quienes() ?? []).map((a) => ({
        id: a.id,
        rumbo: Math.round(a.rumbo),
        pies: a.pies,
        x: Math.round(a.x),
        z: Math.round(a.z),
      })),
    /**
     * Los barcos entre islas: dónde está cada uno, a cuánto va y cuántos se
     * dibujan. Vacío fuera de Canarias. Ver `world/barcos.ts`.
     */
    barcos: () => ({
      hay: juego.barcosParaBanco !== null,
      aLaVista: juego.barcosParaBanco?.aLaVista ?? 0,
      lista: (juego.barcosParaBanco?.quienes() ?? []).map((b) => ({
        id: b.id,
        clase: b.clase,
        x: Math.round(b.x),
        z: Math.round(b.z),
        rumbo: Math.round(b.rumbo),
        nudos: Math.round(b.nudos * 10) / 10,
      })),
    }),
    /** Adelanta el reloj de los barcos, para no esperar a que salgan. */
    adelantarBarcos: (segundos: number) => juego.adelantarLosBarcos(segundos),
    /** Los turbohélices de las islas que se cruzan ahora. */
    islenos: () => ({
      hay: juego.islenosParaBanco !== null,
      cruzados: juego.islenosParaBanco?.cruzados ?? 0,
      lista: juego.islenosParaBanco?.quienes() ?? [],
    }),
    /** Lanza ya uno que se cruce, si cabe. Devuelve si lo hubo. */
    lanzarIsleno: () => juego.lanzarUnIslenoParaBanco(),
    /** Esconde o enseña barcos y turbohélices, para medir lo que cuestan. */
    vidaDelMar: (si: boolean) => juego.mostrarLaVidaDelMar(si),
    /** El piloto automático: ponerlo, quitarlo y ver si está puesto. */
    /** El alabeo de ahora, en radianes, para ver qué hace el piloto. */
    alabeo: () => bankAngleOf(juego.flight.state.orientation),
    pilotoAutomatico: (puesto?: boolean) => {
      if (puesto !== undefined) juego.ponerPilotoAutomatico(puesto);
      return juego.pilotoPuesto;
    },
    /**
     * Cuántos escuchan cada hecho del vuelo. Ver `src/hechos.ts`.
     *
     * Sirve para distinguir dos averías que desde fuera se parecen: que el
     * juego no se dé cuenta de algo, y que se dé cuenta y no lo cuente nadie.
     * La primera es un fallo de la regla; la segunda, de cableado.
     */
    hechos: () => ({
      frustrada: juego.hechos.cuantosEscuchan("frustrada"),
      minimos: juego.hechos.cuantosEscuchan("minimos"),
      papi: juego.hechos.cuantosEscuchan("papi"),
      loCorregiste: juego.hechos.cuantosEscuchan("loCorregiste"),
      tramoDeCircuito: juego.hechos.cuantosEscuchan("tramoDeCircuito"),
      teLoPasaste: juego.hechos.cuantosEscuchan("teLoPasaste"),
      gestoDelSenalero: juego.hechos.cuantosEscuchan("gestoDelSenalero"),
      mandaronIrseAlAire: juego.hechos.cuantosEscuchan("mandaronIrseAlAire"),
      pistaLibreOtraVez: juego.hechos.cuantosEscuchan("pistaLibreOtraVez"),
      puntoDeDescenso: juego.hechos.cuantosEscuchan("puntoDeDescenso"),
    }),
    /**
     * Las luces del PAPI, como si se vieran en la final: saca su tarjeta, la
     * que se toca para abrir el PAPI por dentro. Ver `ver-figuras.mjs`.
     */
    papiVisto: (blancas: number) => juego.hechos.emit("papi", { blancas }),
    /** Si ahora mismo hay orden de irse al aire. */
    ordenDeFrustrar: () => juego.laAproximacion.mandanFrustrar,
    porQueSeMando: () => juego.laAproximacion.porQueSeMando,
    /** Y cuál de las dos órdenes es: pista ocupada o no estabilizada. */
    porQueMandaron: () => juego.laAproximacion.porqueMandaron,
    /**
     * Lo que cuesta el cuadro que se acaba de dibujar.
     *
     * Llamadas de dibujo y triángulos, que es lo que dice **por dónde** se va
     * el tiempo: los fotogramas solos dicen que va lento, y estos dos dicen
     * si es por dibujar demasiadas cosas o cosas demasiado gordas. Los usa
     * el banco de rendimiento. Ver `scripts/verificar-rendimiento.mjs`.
     */
    coste: () => ({
      llamadas: juego.renderer.info.render.calls,
      triangulos: juego.renderer.info.render.triangles,
      arboles: juego.vegetacion?.children.length ?? 0,
      aves: juego.dibujoDeBandadas.pintadas,
      // Lo que hay subido a la tarjeta: es lo que dice si un sitio soltado se soltó.
      geometrias: juego.renderer.info.memory.geometries,
      texturas: juego.renderer.info.memory.textures,
    }),
    /**
     * **Los sitios con modelo**: cuáles hay, dónde y si están puestos. Ver
     * `world/sitios-con-modelo.ts`.
     */
    sitios: () => juego.sitios?.estado() ?? [],
    /** **Las luces de los faros**: cuánto lucen ahora y dónde. */
    lucesDeFaro: () => juego.sitios?.lucesAhora() ?? [],
    /** Pone el reloj de los destellos en un segundo, y lo para si se pide: para fotografiar uno encendido. */
    ponerSegundoDeLosFaros: (segundos: number, quieto = false) => juego.sitios?.ponerSegundo(segundos, quieto),
    /**
     * Enseña u oculta los sitios con modelo, para medir lo que cuestan: todos,
     * o solo lo que se llame así —`sitio:faro-de-teno`, `luces-de-faro`—.
     * Cerca de Teno también está puesto el roque de Agando, y ocultarlos todos
     * cargaba sus triángulos en la cuenta del faro.
     */
    verLosSitios: (si: boolean, ...nombres: string[]) => {
      const grupo = juego.sitios?.grupo;
      if (!grupo) return;
      if (!nombres.length) grupo.visible = si;
      for (const n of nombres) {
        const uno = grupo.getObjectByName(n);
        if (uno) uno.visible = si;
      }
    },
    /**
     * **Un sitio de prueba en `x`, `z`**, con el `.glb` hecho por código de
     * `triangulos` triángulos, para medir el camino sin arte. Lo usa
     * `medir-mundo.mjs --sitio`. `false` si este campo no tiene sitios.
     */
    ponerSitioDePrueba: (o: { id: string; x: number; z: number; triangulos: number; alcance: number }) => {
      const sitios = juego.sitios;
      const casa = juego.scenario.aerodrome?.origin;
      if (!sitios || !casa) return false;
      const glb = glbDePrueba(o.triangulos);
      const url = URL.createObjectURL(new Blob([glb.slice().buffer], { type: "model/gltf-binary" }));
      const R = 6371008;
      const RAD = Math.PI / 180;
      sitios.anadir(
        {
          id: o.id,
          nombre: `prueba ${o.id}`,
          lat: casa.lat - o.z / (R * RAD),
          lon: casa.lon + o.x / (R * RAD * Math.cos(casa.lat * RAD)),
          giro: 0,
          cota: null,
          alcance: o.alcance,
          de: "banco",
        },
        url,
      );
      return true;
    },
    /**
     * **Las bandadas puestas**, con dónde está cada una ahora. Ver
     * `world/bandadas.ts`.
     */
    bandadas: () =>
      juego.bandadas.lista.map((b) => {
        const d = juego.bandadas.dondeEsta(b, juego.relojDeLasAves);
        return {
          id: b.id,
          campo: b.campo,
          especie: b.especie.id,
          forma: b.especie.forma,
          cuantas: b.cuantas,
          x: d.x,
          y: d.y,
          z: d.z,
          sobreElSuelo: b.altura,
          enFinal: !!b.enFinal,
          susto: juego.bandadas.sustoDe(b.id),
          // El corro: el suelo de su térmica, y si está ahora, que solo está en la que sube.
          fuente: b.fuente ? { x: b.fuente.x, z: b.fuente.z } : null,
          hayCorro: juego.bandadas.hayCorro(b),
        };
      }),
    /**
     * **Las térmicas del día alrededor del avión**: cuánto suben, hasta dónde,
     * dónde está la base de sus cúmulos y cuáles la pasan, y lo que sube el
     * aire de la térmica ahora mismo donde está el avión. Ver
     * `flight/termicas.ts` y `world/cumulos.ts`.
     */
    termicas: (radio = 6000) => {
      const t = juego.termicas;
      const p = juego.flight.state.position;
      const lista: Termica[] = [];
      if (t) t.alrededor(p.x, p.z, radio, lista);
      return {
        hay: !!t?.hay,
        capa: t?.capa ?? 0,
        wEstrella: t?.wEstrella ?? 0,
        subeAhora: juego.subeLaTermica,
        base: juego.cumulos.baseDeLasNubes,
        cumulosPuestos: juego.cumulos.puestas,
        conNube: juego.cumulos.conNube.length,
        // Cuánto está el ojo dentro de un cúmulo, y el blanco que pinta el cielo. Ver `Cumulos.cuantoDentro`.
        ojoEnElCumulo: juego.cumulos.enElOjo,
        ojoEnNube: juego.sky.enLaNube,
        meneo: juego.meneoParaBanco,
        // Lo que tapan en planta, y si cada térmica lleva su cúmulo. Ver `llevaCumulo`.
        cobertura: juego.cumulos.loQueTapan,
        // La hora con la que viven, s desde medianoche. Ver `vidaDeLaTermica`.
        hora: t?.hora ?? null,
        // Cuánto se ordenan en calles, de 0 a 1, y cómo van las filas. Ver `ordenEnCalles`.
        calles: t?.calles ?? 0,
        filas: t?.filas ?? null,
        menosZiSobreL: t?.menosZiSobreL ?? null,
        lista: lista.map((x) => {
          // Su nube, encima de lo alto de su columna corrida, y cuánto de ella hay ahora.
          const [nx, nz, nv] = juego.cumulos.nubeDe(x);
          return {
            x: x.x,
            z: x.z,
            suelo: x.suelo,
            techo: x.techo,
            fuerza: x.fuerza,
            conNube: juego.cumulos.llevaNube(x),
            nube: { x: nx!, z: nz!, vida: nv! },
          };
        }),
      };
    },
    /**
     * **Lo que sube el aire de la térmica en un punto**, m/s, a esa altura
     * sobre el suelo, sin mover el avión. Para medir dentro y fuera.
     */
    subidaEn: (x: number, z: number, sobreElSuelo: number) =>
      juego.termicas?.vertical(x, z, sobreElSuelo) ?? 0,
    /**
     * **El eje de la térmica que sale de un suelo**, a esa altura sobre él:
     * `{ x, z, vida, subeEnElEje }`, con el viento y la hora de ahora, o
     * `null` si ahí no sale ninguna. Ver `Termicas.columna`.
     */
    ejeDeLaTermica: (x: number, z: number, alto: number) => {
      const t = juego.termicas;
      const c = t?.cercana(x, z);
      if (!t || !c || c.distancia > 1) return null;
      const s = [0, 0, 0, 0];
      t.columna(c.termica, alto, s);
      return { x: s[0]!, z: s[1]!, vida: s[2]!, subeEnElEje: s[3]! };
    },
    /** **Cuánto se está dentro de un cúmulo en un punto**, de 0 a 1. Ver `Cumulos.cuantoDentro`. */
    cumuloEn: (x: number, y: number, z: number) => juego.cumulos.cuantoDentro(x, y, z),
    /**
     * **Planta el avión a `metros` de una bandada y mirándola**, a su altura:
     * la más cercana, la primera de esa especie o de esa forma, o con
     * `"mayor"` la que más aves lleva de las de este campo —el peor caso de lo
     * que cuestan—. Para medirlas y para fotografiarlas. Devuelve cuál, o
     * `null`.
     */
    mirarLaBandada: (metros = 300, cual?: string) => {
      const t = juego.relojDeLasAves;
      const p = juego.flight.state.position;
      let mejor: { b: (typeof juego.bandadas.lista)[number]; d: number } | null = null;
      for (const b of juego.bandadas.lista) {
        const w = juego.bandadas.dondeEsta(b, t);
        const d = Math.hypot(w.x - p.x, w.z - p.z);
        if (cual === "mayor") {
          if (d > 10_000 || b.especie.forma === "termica") continue;
          if (!mejor || b.cuantas > mejor.b.cuantas) mejor = { b, d };
          continue;
        }
        if (cual && b.especie.id !== cual && b.especie.forma !== cual && b.id !== cual)
          continue;
        if (!mejor || d < mejor.d) mejor = { b, d };
      }
      if (!mejor) return null;
      const w = juego.bandadas.dondeEsta(mejor.b, t);
      // Desde el sur-oeste de la bandada, con el sol de la tarde a la espalda.
      const desde = { x: w.x - metros * 0.7, z: w.z + metros * 0.7 };
      const rumbo = Math.atan2(w.x - desde.x, -(w.z - desde.z));
      const suelo = juego.terrain.sampleSurface(desde.x, desde.z);
      juego.flight.reset({
        position: new Vector3(desde.x, Math.max(w.y, suelo + 40), desde.z),
        heading: rumbo,
        airspeed: juego.aircraft.approachSpeed * 1.3,
      });
      return { id: mejor.b.id, especie: mejor.b.especie.id, x: w.x, y: w.y, z: w.z };
    },
    /**
     * **La bandada que se tiene delante**, a menos de setecientos metros y en
     * el cono del morro, o `null`. Para que el banco del vuelo entero la
     * fotografíe cuando pasa.
     */
    avesDelante: () => {
      const s = juego.flight.state;
      const t = juego.relojDeLasAves;
      for (const b of juego.bandadas.lista) {
        const d = juego.bandadas.dondeEsta(b, t);
        const dx = d.x - s.position.x;
        const dz = d.z - s.position.z;
        if (Math.hypot(dx, dz, d.y - s.position.y) > 700) continue;
        let a = Math.atan2(dx, -dz) - s.heading;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        if (Math.abs(a) < Math.PI / 6) return b.id;
      }
      return null;
    },
    /** Dónde está cada ave de una bandada ahora mismo. Para las fotos. */
    avesDe: (id: string) => {
      const b = juego.bandadas.lista.find((x) => x.id === id);
      if (!b) return [];
      const salida: Parameters<typeof juego.bandadas.aves>[2] = [];
      const n = juego.bandadas.aves(b, juego.relojDeLasAves, salida);
      return salida.slice(0, n).map((a) => ({ x: a.x, y: a.y, z: a.z }));
    },
    /** Para el banco: que la próxima final traiga aves seguro. */
    avesEnLaFinalSeguro: (si = true) => {
      juego.avesEnLaFinalSeguro = si;
    },
    /**
     * Coloca las aves para otra cámara, antes de pintar con ella: para las
     * fotos de lejos con `pintor`. Ver `world/bandadas-dibujo.ts`.
     */
    pintarLasAvesCon: (camara: Parameters<Game["dibujoDeBandadas"]["pintar"]>[2]) =>
      juego.dibujoDeBandadas.pintar(
        juego.bandadas,
        juego.relojDeLasAves,
        camara,
        juego.renderer.domElement.height,
      ),
    /** Termina el vuelo ahora mismo, para poder mirar su pantalla. */
    acabar: () => juego.terminarElVuelo(),
    /** Y la traza de por dónde ha ido, en coordenadas del fichero. */
    traza: () => juego.libreta.traza,
    /** Los cinco vértices del circuito de tráfico, si lo hay. */
    /**
     * Los vértices del circuito de tráfico de la cabecera en uso.
     *
     * **Aunque no esté dibujado.** El circuito se dibuja solo en los
     * peldaños que lo enseñan, pero su geometría existe siempre —depende de
     * la pista y de por dónde se entra, no de a quién se le enseña— y el
     * piloto del banco la necesita para volar la vuelta como se vuela. Sin
     * esto tendría que calcularla por su cuenta, o sea una segunda fuente de
     * verdad para la misma figura, que es como se acaba midiendo un circuito
     * que no es el que el juego dibuja.
     */
    /*
     * **Y por la mano que toque, que es la mitad de la respuesta.**
     *
     * Este respaldo pasaba `undefined` y `verticesDelCircuito` entiende por eso
     * «izquierda», que es la norma. Pero el circuito de verdad lo monta
     * `crearCircuito` preguntándole al terreno —`manoDelCircuito`—, y hay campos
     * donde la respuesta es la otra: en La Palma la izquierda es la ladera del
     * volcán, a doscientos cuarenta metros, y la derecha es el mar.
     *
     * O sea que el piloto del banco volaba **un circuito distinto del que el
     * juego dibuja**, y en La Palma eso es volar contra la isla: medido, el
     * avión bajando de 80 a 23 metros sobre el terreno con el morro apuntando
     * al monte. Dos fuentes de verdad para la misma figura, que es justo lo que
     * este fichero promete no hacer.
     */
    circuito: () => {
      /*
       * **En el otro campo, el de allí.** Esto daba siempre el de casa: llegando
       * de El Hierro a La Gomera con el JAZ 60 y frustrando allí, el piloto del
       * banco recibía el circuito de El Hierro, a sesenta y ocho kilómetros y
       * a noventa y seis metros sobre la pista de La Gomera —la cota de casa es
       * más baja—. Subía a esos noventa y seis, por debajo de los ciento
       * cincuenta de girar, y volaba recto hacia el este cuarenta minutos.
       */
      const deAlli = juego.circuitoDeAlliParaBanco;
      if (deAlli) return deAlli;
      if (juego.circuito) return juego.circuito.vertices;
      // Y la altura también, que ahora la pide el terreno: la misma cuenta
      // que `crearCircuito`, o el banco volaría otro circuito.
      // Con la senda de su cabecera, como `pistaDelCircuito` en `Game`.
      const pista = {
        ...juego.scenario.runway,
        senda: (sendaDeLaCabecera(oaciDe(juego.scenario), cabeceraEnUso(juego.scenario)) * Math.PI) / 180,
      };
      const escala = escalaDelCircuitoDe(juego.aircraft, pista);
      const forma = formaDelCircuito(
        pista,
        juego.terrain.runwayElevation,
        (x, z) => juego.terrain.sampleHeight(x, z),
        escala,
        loPublicado(
          juego.scenario,
          cabeceraEnUso(juego.scenario),
          escala,
          propulsionDe(juego.aircraft) === "chorro",
        ),
        juego.aircraft.velocidadDeCircuito,
      );
      return verticesDelCircuito(
        pista,
        juego.terrain.runwayElevation,
        forma.mano,
        escala,
        forma.altura,
        forma.enLaBase,
      );
    },
    /** A qué caída se tocó, m/s. Para el banco y para las sondas. */
    caida: () => juego.landing.caidaAlTocar,
    /** Desde qué caída es dura una toma en el modelo de ahora, m/s. Ver `limiteDeDuro`. */
    limiteDeDuro: () => juego.flight.limiteDeDuro(),
    /**
     * Qué palanca da este ritmo de subida, m/s, en el modelo sencillo; `null`
     * en el completo. Es la misma pregunta que le hace el piloto automático en
     * Guyrami —ver `mandoParaSubir` en `arcade.ts`—, y la necesita la recogida
     * del banco de vuelo entero: ahí la palanca es cuánto se sube, y un lazo
     * que lo busca a tientas llega tarde al suelo.
     */
    mandoParaSubir: (ritmo: number) => juego.flight.mandoParaSubir?.(ritmo) ?? null,
    /**
     * Qué gas sostiene esta velocidad verdadera, m/s, con lo que se lleva
     * sacado: la pregunta de `gasPara` en el modelo de ahora. La necesita la
     * recogida del banco de vuelo entero en Guyrami, donde el gas es la
     * velocidad: ver `gas` en la recogida de `verificar-vuelo-entero.mjs`.
     */
    gasPara: (velocidad: number) => juego.flight.gasPara(velocidad),
    /**
     * Lo más rápido que vuela el modelo de ahora, m/s: lo mismo que recibe el
     * juez de la toma para decidir si fue rápida —ver `CASI_A_TOPE` en
     * `flight/aterrizaje.ts`—. En Guyrami pone el listón por debajo de la
     * Vref y cuarto, y el banco de vuelo entero lo imprimía sin él (H101).
     */
    velocidadMaxima: () => juego.flight.velocidadMaxima(),
    /** Los pares puesto + espera que se consideraron, con sus metros. */
    pares: () => juego.plan?.paresVistos ?? [],
    /**
     * **La rejilla del pavimento hecha aquí, para hornearla o compararla**:
     * en el fichero de `data/aerodromes/`, en base 64, o `null` si no hay
     * aeródromo o no cae entera en el mapa fino. Ver
     * `scripts/hornear-pavimento.mjs` y el ADR 0028.
     */
    pavimentoParaHornear: () => {
      const aero = juego.scenario.aerodrome;
      if (!aero) return null;
      const { rejilla, huella, enElMapaFino } = juego.terrain.rejillaDelPavimento(true);
      if (!rejilla || !enElMapaFino) return null;
      const bytes = codificarRejilla(rejilla, huella);
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000)
        bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return { id: aero.id, fichero: ficheroDelPavimento(aero.id), huella, base64: btoa(bin) };
    },
    /** Si el pavimento que se pisa vino horneado. */
    pavimentoHorneado: () => juego.terrain.pavimentoHorneado,
    /**
     * A qué velocidad pide el juego que se ruede **aquí**, m/s.
     *
     * La calcula el plan por el radio de cada curva y la usa el tope de
     * rodaje. El banco la necesita para rodar como se debe: su piloto
     * sostenía nueve metros por segundo escritos a mano, así que subir la
     * velocidad de crucero del plan no cambiaba nada de lo que medía.
     */
    rodaje: () => juego.vistaActual?.velocidadSugerida ?? 0,
    /**
     * Y lo que se tarda en rodar la ruta de ahora siguiendo esa velocidad,
     * s. Ver `segundosDeLaRuta` en el plan.
     */
    segundosDeLaRuta: () => juego.plan?.segundosDeLaRuta ?? 0,
    /**
     * **Detrás de quién se rueda**: `cola` si es uno que va a despegar por tu
     * pista, `otro` si es un parado que no, `null` si nadie. El banco descuenta
     * del rodaje de ida el rato parado detrás de uno de tu cola, que es tráfico
     * y no rodaje lento. Ver `detrasDeQuien` en `world/plan-de-vuelo.ts`.
     */
    detrasDeQuien: () => juego.plan?.detrasDeQuien ?? null,
    /**
     * **Dónde se corta tu raya por uno que viene de frente**, m de ruta, o
     * `null` si nada la corta. Es lo que lleva a cero la velocidad que pide el
     * juego antes de la calle de otro, y el banco de despegue descuenta del
     * tope de rodaje el rato parado ahí, que es tráfico y no rodaje lento. Se
     * compara con `rodajeAsi().recorrido`. Ver `paradaDeTuRaya` en
     * `world/plan-de-vuelo.ts`.
     */
    paradaDeTuRaya: () => {
      const donde = juego.plan?.paradaDeTuRaya ?? Infinity;
      return Number.isFinite(donde) ? donde : null;
    },
    /**
     * Cómo va el rodaje por dentro: cuánta ruta queda y cuánto se va de ella.
     *
     * `restante` es lo que decide que la fase pase a «esperando» al llegar
     * a la doble raya, y no había forma de mirarlo desde fuera: el banco veía
     * el síntoma —una fase que no cambia— y no el número que lo causa. Ver
     * #151.
     */
    rodajeAsi: () => ({
      restante: Math.round(juego.vistaActual?.restante ?? -1),
      fuera: juego.vistaActual?.fuera ?? false,
      fase: juego.vistaActual?.fase ?? "",
      puntos: juego.plan?.rutaVisible().length ?? 0,
      vecesQueSePuso: juego.plan?.vecesQueSePusoLaRuta ?? 0,
      // Cuánto se está del tramo **que toca**, que es lo que mide la ayuda de
      // dirección. Ver `alRamalDeAhora` en `plan-de-vuelo.ts`.
      alRamal: +(juego.plan?.alRamalDeAhora ?? -1).toFixed(1),
      ...(juego.plan?.comoVaLaRuta ?? {}),
    }),
  };
}

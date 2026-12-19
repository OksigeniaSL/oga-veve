/**
 * Cómo se llama la flota: **JAZ**, y los pájaros en guaraní.
 *
 * Un avión se nombra en dos piezas —fabricante y modelo—: Boeing 747, Douglas
 * DC-9, Cessna 172. Esa estructura es en sí misma algo que se aprende, y da la
 * vuelta al problema de bautizar: si **JAZ es el fabricante**, cada avión
 * nuevo hereda la identidad sin discutirla otra vez. Un número libre y un
 * pájaro sin usar, y ya está bautizado.
 *
 * El número crece con el tamaño, como en la aviación de verdad, y no repite
 * los de nadie. El nombre en guaraní es como se le llama en realidad: un niño
 * paraguayo vuela un *Pykasu*, no un «avión de escuela n.º 1». El guaraní está
 * en la flota, no solo en la decoración.
 *
 * ## Lo que esto sustituye, y por qué no era un detalle
 *
 * El entrenador se llamaba **«Óga 172»**, y ciento setenta y dos es el número
 * de una avioneta de escuela que existe y cuyo fabricante protege su nombre y
 * su silueta como marca. Un número no es una marca, pero puesto detrás de una
 * palabra y delante de un ala alta de cuatro plazas **cita** a una: es
 * exactamente la asociación que este proyecto había decidido evitar, escrita
 * en la ficha. Ver #69 y `CREDITOS.md`.
 *
 * Y «Óga» es la marca de la granja, que es otra capa: Óga Veve es el juego y
 * Óga la granja, como Microsoft Flight Simulator y Boeing. El fabricante de
 * dentro del mundo del juego es JAZ.
 *
 * ## Lo que falta
 *
 * Los diez de la tabla están construidos y vuelan. Cuando llegue uno nuevo,
 * primero se reserva aquí su número y su nombre, que es el sitio donde tienen
 * que estar para que nadie los bautice dos veces, y se apunta en `ESTA_HECHO`
 * el día que vuele. Si vuela antes de poder dibujarse, espera en
 * `EN_EL_TALLER`: ver allí por qué. El último que pasó por ahí fue el JAZ 50
 * Tujuju, el de la clase del Twin Otter (#185).
 *
 * Y los nombres salen a producción sin esperar a nadie. Si alguno resulta
 * tener un sentido coloquial desafortunado en guaraní, se cambia la palabra y
 * ya está: es una fila de esta tabla y una clave de traducción. Retener un
 * juego por eso cuesta más que arreglarlo.
 */

/** El fabricante, dentro del mundo del juego. */
export const FABRICANTE = "JAZ";

/**
 * Las siluetas, que son lo que de verdad distingue un avión de otro.
 *
 * Diez siluetas y no diez pinturas: ala alta, biplano, bimotor de ala baja,
 * bimotor de ala alta, cola en T, reactor en flecha, bimotor de fuselaje
 * ancho, cuatrimotor de fuselaje ancho, y dos helicópteros: el de ruedas y
 * cuatro palas y el de patines y dos. Es exactamente la destreza que enseña
 * el álbum de postales —reconocer una aeronave por su forma—, así que la
 * flota tiene que darle diez respuestas distintas o el álbum no tiene nada que
 * enseñar.
 */
export type Silueta = SiluetaDeAvion | SiluetaDeHelicoptero;

/**
 * **Las de ala rotatoria**, que no salen de la fábrica de siluetas: las monta
 * `world/silueta-de-helicoptero.ts` con la forma de su ficha.
 *
 * - `helicoptero`: el de **cuatro palas y ruedas**, la clase del Super Puma.
 * - `helicoptero-de-patines`: el de **dos palas y patines**, la clase del
 *   UH-1H. Se distingue del otro como se distinguen los reactores: contando
 *   —las palas del disco— y mirando a qué se posa. Es lo que dibuja
 *   `FormaDeHelicoptero` (`ui/dibujos-del-helicoptero.ts`, enmienda H295 del
 *   ADR 0026), así que la respuesta del álbum ya está en sus dibujos.
 */
export type SiluetaDeHelicoptero = "helicoptero" | "helicoptero-de-patines";

/** Si esta silueta es de un helicóptero, que no tiene ala ni hélice que montar. */
export function esSiluetaDeHelicoptero(s: Silueta): s is SiluetaDeHelicoptero {
  return s === "helicoptero" || s === "helicoptero-de-patines";
}

/**
 * **Las de ala fija**, que son las que sabe montar la fábrica de siluetas y
 * las que vuelan en el tráfico. El helicóptero no sale de ahí: no tiene ala
 * ni hélice, y su silueta la monta `world/silueta-de-helicoptero.ts`.
 */
export type SiluetaDeAvion =
  | "ala-alta"
  | "biplano"
  | "bimotor-ala-baja"
  /**
   * **El bimotor de ala alta**, la clase del Twin Otter: el ala por encima del
   * fuselaje con una riostra a cada lado, un motor colgado de cada semiala y
   * el tren fijo. Del ala alta de la avioneta se distingue contando motores, y
   * del bimotor de ala baja mirando dónde va el ala: las dos preguntas que el
   * álbum ya enseña a hacer.
   */
  | "bimotor-ala-alta"
  | "cola-en-t"
  | "reactor"
  /**
   * **El bimotor de fuselaje ancho**, que tampoco es un reactor grande: dos
   * motores enormes en un tubo gordo. Se distingue de los dos en un tubo
   * estrecho del reactor mirando el tubo y el tamaño del motor, y del
   * cuatrimotor, contando. Es lo que cruza hoy los océanos, y por eso es la
   * silueta que más se va a ver desde una ventanilla.
   */
  | "bimotor-ancho"
  /**
   * Y el cuatrimotor de fuselaje ancho, que es otra silueta y no un reactor
   * grande: **cuatro motores bajo el ala** se cuentan desde el suelo y desde
   * la ventanilla, y contarlos es exactamente la destreza que el álbum enseña.
   */
  | "cuatrimotor";

export interface Modelo {
  /** El número: crece con el tamaño y no se repite. */
  readonly numero: number;
  /** El pájaro, en guaraní. Es como se le llama de verdad. */
  readonly nombre: string;
  /** Qué es ese pájaro, para quien no habla guaraní. */
  readonly pajaro: string;
  /** Qué clase de avión es. */
  readonly silueta: Silueta;
  /** El identificador en el código, si ya está construido. */
  readonly id: string;
  /**
   * Por qué este nombre todavía no se puede usar, si hay un motivo.
   *
   * No es una nota al margen: la regla de la casa es que **un nombre no puede
   * estar dos veces en el mundo de Granja Óga**, y ya se coló una colisión
   * —el primer tramo se llamó Mainumby durante unas horas, que es también el
   * fumigador—. Un nombre en disputa se queda reservado y no vuela: lo impide
   * una prueba. Ver `flota.test.ts`.
   */
  readonly enDisputa?: string;
  /**
   * **Dónde lleva la luz blanca de atrás**: en la cola, o en el borde de
   * salida de cada punta de ala. La norma deja las dos —«as far aft as
   * practicable», 14 CFR 25.1385(c)— y cada fabricante elige. Sin decir, en
   * la cola. Ver `EquipoDeLuces` en `world/luces-del-trafico.ts`.
   */
  readonly blanca?: "cola" | "puntas";
  /**
   * **Si dónde va la blanca está sin confirmar.** El modelo la tiene que
   * dibujar en algún sitio —`blanca`—, pero la tarjeta no enseña lo que no se
   * sabe: dice «blanca atrás», que es lo que la norma pide a cualquiera, y no
   * en qué pieza. Ver `explicacionDe` en `ui/explicaciones-del-avion.ts`.
   */
  readonly blancaSinConfirmar?: true;
}

/**
 * Los diez, por número.
 *
 * El orden es el del número, y el número es el del tamaño: quien recorra la
 * lista en el hangar la recorre de pequeño a grande sin que nadie se lo
 * explique.
 */
export const FLOTA: readonly Modelo[] = [
  {
    numero: 20,
    nombre: "Pykasu",
    pajaro: "paloma",
    silueta: "ala-alta",
    id: "jaz-20",
  },
  {
    numero: 25,
    nombre: "Mainumby",
    pajaro: "colibrí",
    silueta: "biplano",
    id: "jaz-25",
  },
  {
    numero: 40,
    nombre: "Panambi",
    pajaro: "mariposa",
    silueta: "bimotor-ala-baja",
    id: "jaz-40",
  },
  {
    numero: 45,
    nombre: "Chahã",
    pajaro: "chajá",
    silueta: "helicoptero-de-patines",
    /*
     * El identificador es el de su ficha del rotor, `uh-1h`, y no `jaz-45`,
     * por lo mismo que el del Kirikiri'i: con él se lanzaba en desarrollo
     * —`?avion=uh-1h`—, con él se llaman su `.glb`, sus bancos y sus voces, y
     * con él siguen valiendo. El número y el nombre son los de la flota.
     */
    id: "uh-1h",
    /*
     * **El pájaro grande que se oye antes de verse.** El *Chauna torquata*
     * —chajá— es un ave grande y pesada, y vuela fuerte: 4,4 kg la única
     * hembra pesada que cita *Birds of the World* (Brady, «Southern Screamer»,
     * versión 1.0, 2020). Vive en los bañados, las lagunas y los campos
     * inundados, y su grito, en vuelo o posado, se oye a tres kilómetros (la
     * misma fuente); por él, a veces se lo tiene de guardián. El UH-1H es lo
     * mismo en helicóptero: el
     * golpe de sus dos palas se oye mucho antes de verlo —es el sonido que se
     * reconoce de un Huey, el de la enmienda H289 del ADR 0026—, y su oficio
     * es el del utilitario, llevar gente, camillas o carga a donde no llega
     * otra cosa.
     *
     * El nombre es el guaraní: *chahã*, como lo escribe la Vikipetã, la
     * Wikipedia en guaraní (artículo «Chahã», con *Chauna torquata* y
     * «chajá» en castellano), y el Catalogue of Life, que lo da como nombre
     * guaraní de la especie con la grafía «Chahâ» (por GBIF, especie
     * 5959222): el circunflejo es el sustituto de máquina de escribir de la
     * tilde nasal, como el acento grave de la lista de la ANDE lo era del puso
     * en *Kiri kiri`i*. Se escribe con la *ã*, que es como el alfabeto guaraní
     * escribe la vocal nasal, y sin acento escrito, porque es aguda, que en
     * guaraní es lo de siempre y no se marca. El «chajá» del castellano se
     * parece demasiado para no venir de ahí, pero la RAE da su origen por
     * dudoso (*Diccionario histórico*, «chajá», 13.ª entrega, 2022), y aquí
     * no se dice más que ella.
     *
     * **Su clase es la del Bell UH-1H** de la Fuerza Aérea Paraguaya, con los
     * números de los informes de la NASA: ver `uh-1h.ts`. Como los demás,
     * vuela los números de su clase y no lleva su rótulo: cuando el juego
     * habla del helicóptero de verdad lo llama UH-1H, y cuando habla del
     * suyo, Chahã.
     *
     * El 45, entre el JAZ 40 y el JAZ 50: con sus 4.309 kg al despegar
     * (CR-3144, fig. V-3) pesa el doble que el bimotor de ala baja (4.570 lb,
     * 2.073 kg) y menos que el de ala alta (5.670 kg). Entre los dos solo hay
     * un número redondo, y es el que se cogió, como el 70 entre el 60 y el 90.
     * No choca con ningún tramo, ningún pájaro de la flota ni ningún
     * personaje de Granja Óga.
     */
  },
  {
    numero: 50,
    nombre: "Tujuju",
    pajaro: "tuyuyú",
    silueta: "bimotor-ala-alta",
    id: "jaz-50",
    /*
     * **La cigüeña de los esteros**, decidido por quien bautiza (15-11-2026).
     * Ala larga y recta que planea despacio, y vive en los esteros del
     * Ñeembucú y del Chaco, en el barro y en el agua: donde están las pistas
     * de estancia a las que va este avión, y donde se posará con flotadores.
     *
     * *Tujuju* es la palabra guaraní de la que viene el «tuyuyú» del
     * castellano del Paraguay (RAE, *Diccionario histórico*, «tuyuyú», 7.ª
     * entrega, 2019), y Wikispecies da *tujuju kangy* para *Mycteria
     * americana*, el tuyuyú a secas. Ese pájaro vuela en el mundo —ver
     * `tuyuyu` en `world/aves.ts`—, así que el avión se llama como lo que se
     * ve desde su ventanilla, como el Pykasu y las palomas. No choca con
     * ningún tramo ni con ningún personaje de Granja Óga.
     *
     * **Vuela los números del DHC-6 Twin Otter de la Serie 400**, y no lleva
     * su rótulo. Estuvo en el taller (`EN_EL_TALLER`) mientras le faltaba la
     * silueta; salió con su modelo en 3D y su cabina (#185, ADR 0027,
     * enmiendas H11a, H12a y H13c).
     *
     * La blanca, **sin confirmar**: no se ha leído en su manual ni en su
     * lista mínima si va en el cono de cola o en otro sitio. Se queda en la
     * cola, lo más atrás del avión, y la tarjeta no dice dónde.
     */
    blanca: "cola",
    blancaSinConfirmar: true,
  },
  {
    numero: 60,
    nombre: "Arasunu",
    pajaro: "trueno",
    silueta: "cola-en-t",
    id: "jaz-60",
    /*
     * La blanca, en la cola: **sin confirmar** para la clase del Beech 1900D.
     * No se ha encontrado manual, MMEL ni foto de noche que diga si va en el
     * cono de cola o en lo alto de la cola en T. Se queda en el cono, que es
     * lo más atrás del avión, y la tarjeta no dice dónde.
     */
    blanca: "cola",
    blancaSinConfirmar: true,
  },
  {
    numero: 70,
    nombre: "Kirikiri'i",
    pajaro: "halconcito colorado",
    silueta: "helicoptero",
    /*
     * El identificador es el de la ficha del rotor, `super-puma`, y no
     * `jaz-70`: con él se lanzaba escondido —`?avion=super-puma`— y con él
     * siguen funcionando las direcciones, los bancos y lo guardado. El número
     * y el nombre son los de la flota; el identificador no se ve.
     */
    id: "super-puma",
    /*
     * **El halconcito que se queda quieto en el aire.** El *Falco sparverius*
     * —halconcito colorado, cernícalo americano— caza parado en el aire,
     * aleteando de cara al viento encima de donde va a bajar, que es lo que
     * hace un helicóptero en estacionario y lo primero que se aprende con él.
     *
     * El nombre sale de la lista de aves del plan de manejo ambiental de la
     * ANDE (anexo 7, «listado de aves»), que da «Falco sparverius (Linneo,
     * 1758) Kiri kiri`i». Se escribe *Kirikiri'i*, junto y con apóstrofo, por
     * dos motivos de ortografía: el acento grave de esa lista es el sustituto
     * de máquina de escribir del *puso*, la oclusión glotal, que el alfabeto
     * guaraní escribe con apóstrofo —igual que *karanda'y*—; y *kirikiri* es
     * una palabra sola, duplicada como tantos nombres de pájaro que imitan su
     * canto, la misma que el portugués de Brasil tomó del tupí como
     * *quiriquiri*. El *'i* del final es el diminutivo: el halconcito.
     *
     * **Su clase es la del Airbus Helicopters AS 332 Super Puma**, el AS332B1
     * que vuela el batallón de helicópteros del Ejército en Los Rodeos, con
     * los números de la ficha de la EASA y de Airbus: ver `super-puma.ts`. Como
     * los demás, vuela los números de su clase y no lleva su rótulo: cuando el
     * juego habla del helicóptero de verdad —el de Teno en 2016— lo llama
     * Super Puma, y cuando habla del suyo, Kirikiri'i.
     *
     * El 70, entre el JAZ 60 y el JAZ 90: con sus 8.600 kg al despegar es más
     * pesado que el turbohélice de diecinueve plazas y menos de un tercio del
     * reactor de ochenta.
     */
  },
  {
    numero: 90,
    nombre: "Arai",
    pajaro: "nube",
    silueta: "reactor",
    id: "jaz-90",
    /*
     * **La blanca, en las puntas de ala**, una en el borde de salida de cada
     * una, y no en el cono de cola: es lo que lleva su clase. La lista mínima
     * de la FAA para el ERJ-170/190 (MMEL, ítem 33-43-00, «Navigation
     * Lights»): «One green light at the right forward wingtip position, …
     * one red light at the left forward wingtip position, and … one white
     * light at each aft wingtip position».
     */
    blanca: "puntas",
    /*
     * **Se llamó Kuarahy y duró lo que tardó en verse la colisión.**
     *
     * *Kuarahy-memby* es la ardilla de Granja Óga, y esa raíz ya es suya: es
     * exactamente el motivo por el que el biplano dejó de llamarse Kuarahy y
     * pasó a Mainumby —«dos personajes con el mismo nombre se confunden en
     * vídeo»—. El reactor se topó con lo mismo y se quedó reservado hasta que
     * alguien lo bautizara.
     *
     * *Arai* es nube, y nombra lo que hace: es el único de la flota que va por
     * encima de ellas. Decidido por quien bautiza, que es quien decide esto.
     */
  },
  {
    numero: 110,
    nombre: "Tijereta",
    pajaro: "tijereta",
    silueta: "bimotor-ancho",
    id: "jaz-110",
    /*
     * La blanca, en el cono de cola. Es de los que la llevan en los dos sitios
     * —«white tailcone lights» y «white wingtip lights», MMEL de la FAA para el
     * B-787, rev. 19, 33-43-01—, y se dibuja la de la cola, la de toda su
     * clase. Decidido por Enrique.
     */
    blanca: "cola",
    /*
     * **El que se va y vuelve.** La tijereta se va del Paraguay en invierno y
     * vuelve en primavera, y este es el avión del vuelo largo. Va en castellano,
     * decidido por quien bautiza: en guaraní las fuentes no se ponían de acuerdo
     * en cómo se llama.
     *
     * **Vuela los números de un 787-9** y no lleva ni su rótulo ni su cara: un
     * bimotor de fuselaje ancho es una clase entera, y la máscara negra del
     * parabrisas, una marca. Ver `aircraft.ts`.
     */
  },
  {
    numero: 120,
    nombre: "Yvága",
    pajaro: "cielo",
    silueta: "cuatrimotor",
    id: "jaz-120",
    /*
     * La blanca, en el cono de cola, por donde sale la APU: «white (tail
     * cone) position lights» (Boeing, FCOM del 747-400, D6-30151-425, 1.40),
     * y la lista mínima de la FAA del 747-100/200 la llama «white tail light
     * assembly». Lo blanco de las puntas de un 747 son los destellos.
     */
    blanca: "cola",
    /*
     * **El grande, y vuela los números de un 747 de verdad.**
     *
     * La masa, las inercias, la superficie alar, la envergadura y la cuerda
     * salen de la NASA CR-2144 —*Aircraft Handling Qualities Data*, Heffley y
     * Jewell, 1972—, que publica el juego entero del B-747 en dominio público.
     * Ver `aircraft.ts`.
     *
     * Lo que no se copia es el rótulo ni la joroba: un cuatrimotor de fuselaje
     * ancho sin joroba es una clase entera —el DC-8, el 707, el A340— y no una
     * marca. Volar cómo vuela un avión de verdad es lo que este juego promete;
     * llamarlo como se llama, no.
     */
  },
];

/**
 * Cuáles están construidos de verdad. Los demás son número y nombre reservados.
 */
export const ESTA_HECHO: readonly string[] = [
  "jaz-20",
  "jaz-25",
  "jaz-40",
  "uh-1h",
  "jaz-50",
  "jaz-60",
  "super-puma",
  "jaz-90",
  "jaz-110",
  "jaz-120",
];

/**
 * El nombre entero: «JAZ 20 Pykasu».
 *
 * Las dos piezas juntas, que es como se nombra un avión. En pantalla puede
 * salir solo el pájaro —es lo que se recuerda— pero en la ficha van las dos,
 * porque la ficha es donde se aprende que un avión tiene fabricante y modelo.
 */
export function nombreEntero(m: Modelo): string {
  return `${FABRICANTE} ${m.numero} ${m.nombre}`;
}

/** El modelo con ese identificador, o `null` si no es de la flota. */
export function modeloPorId(id: string): Modelo | null {
  return FLOTA.find((m) => m.id === id) ?? null;
}

/**
 * **Un avión en el taller**: su número está reservado y su ficha de vuelo
 * existe y se mide, pero todavía no es de la flota que se ve.
 */
export interface EnElTaller {
  /** El número, reservado: ya no lo puede coger otro. */
  readonly numero: number;
  /**
   * El pájaro, cuando se decida; hasta entonces, `null`, y el avión se llama
   * solo por su número. Lo decide Enrique, que es quien bautiza.
   */
  readonly nombre: string | null;
  /** Qué es ese pájaro, para quien no habla guaraní; `null` sin pájaro. */
  readonly pajaro: string | null;
  /** El identificador de su ficha en `aircraft.ts`. */
  readonly id: string;
  /** La clase de avión de verdad cuyos números vuela. Para quien lo lea. */
  readonly clase: string;
}

/**
 * **Los que están en el taller.** Hoy, ninguno. El último fue el JAZ 50
 * Tujuju, que entró por pasos —su ficha y su modelo de vuelo, comprobados
 * contra su manual; su modelo en 3D; su cabina— y salió a la tabla con su
 * silueta (#185).
 *
 * **Un avión en el taller no está en `FLOTA`, y no por despiste.** Todo lo
 * que recorre esa tabla da por hecho que el avión ya se puede dibujar: el
 * tráfico y el álbum montan su silueta, «armá tu avión» le da un nivel y la
 * cabina del pasaje lo busca. Mientras le falta eso su número se guarda aquí,
 * donde `flota.test.ts` comprueba que no lo repite nadie, y su ficha va en
 * `RESERVADOS`, que es lo que mide el banco sin ofrecerlo.
 */
export const EN_EL_TALLER: readonly EnElTaller[] = [];

/**
 * El nombre entero del que tiene ese identificador: «JAZ 70 Kirikiri'i». Del
 * que está en el taller, igual si ya tiene pájaro —«JAZ 50 Tujuju»—, y si
 * no, el fabricante y el número.
 */
export function nombreEnteroDe(id: string): string {
  const m = modeloPorId(id);
  if (m) return nombreEntero(m);
  const t = EN_EL_TALLER.find((x) => x.id === id);
  if (!t) throw new Error(`No es de la flota: ${id}`);
  return t.nombre ? `${FABRICANTE} ${t.numero} ${t.nombre}` : `${FABRICANTE} ${t.numero}`;
}

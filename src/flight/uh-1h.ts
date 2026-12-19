/**
 * **El UH-1H**, el Huey de Bell: un solo rotor de dos palas, un turboeje y una
 * cabina de relojes. Es el helicóptero de la Fuerza Aérea Paraguaya y la otra
 * cabina del juego, frente a la de pantallas del Super Puma (#199). Ver la
 * enmienda H286 del ADR 0026.
 *
 * Todavía no se vuela: no está en `AERONAVES` ni en ninguna lista que lo
 * ofrezca. Solo lo usa, en el servidor de desarrollo, `?avion=uh-1h`, para
 * mirar su modelo en 3D (`modelos/jaz-uh-1h.py`, enmienda H288; ver
 * `uh-1h-en-desarrollo.ts`), oír su rotor (enmienda H289) y leer su cuadro de
 * relojes (enmienda H290) y su cabina por dentro (enmienda H294). Entra en el
 * hangar cuando tenga lo demás que pide la enmienda H292.
 * Lo que hay aquí es la ficha y su vuelo, comprobado sin pantalla en
 * `uh-1h.test.ts`, y las marcas de sus relojes.
 *
 * Las cifras salen de dos informes de la NASA, de dominio público:
 *
 * - **TM-73254**: Talbot y Corliss, *A Mathematical Force and Moment Model of a
 *   UH-1H Helicopter for Flight Dynamics Simulations*, 1977, revisado en 1978
 *   (NTRS 19770024231). El modelo de simulación de Ames, ajustado contra
 *   ensayos en vuelo de un UH-1H de 2.800 kg en estacionario y a 60 kt. Se cita
 *   con la página impresa: la 16 es la tabla 2, las constantes físicas; de la
 *   17 a la 20, la tabla 3, las del modelo.
 * - **CR-3144**: Heffley, Jewell, Lehman y Van Winkle, *A Compilation and
 *   Analysis of Helicopter Handling Qualities Data. Volume One: Data
 *   Compilation*, 1979 (NTRS 19800002851). Los datos de Bell, del programa C81
 *   del fabricante: la descripción en la 213, la tabla V-1 en la 214, el plano
 *   en la 215, los mandos en la 216 y la 217, los pesos y las inercias en la
 *   218, los puntos de vuelo en la 219 y las derivadas de la 220 a la 240. Se
 *   cita con la página impresa; en el PDF es catorce más.
 *
 * Cada número dice de dónde sale, con las tres clases de `super-puma.ts`: **de
 * la ficha** (aquí, de uno de los dos informes), **supuesto** y **ajustado**.
 * Cuando los dos informes no dicen lo mismo, manda el CR-3144, que es lo que
 * Bell dio, y se dice por qué.
 */

import type { FichaDeHelicoptero } from "./helicoptero";

const GRADO = Math.PI / 180;
const PULGADA = 0.0254;
/** El nudo y el pie, en metros: los de `helicoptero.ts` y los del juego. */
const NUDO = 0.514444;
const PIE = 0.3048;
/** Una milla terrestre por hora, m/s: Jane's da las velocidades del UH-1H así. */
const MPH = 0.44704;
/**
 * 324 vueltas por minuto, las de arriba de la banda con motor, de 314 a 324
 * (CR-3144, p. 214): son las 6.600 de la turbina libre, a las que se lleva.
 * El TM-73254 da una velocidad de punta de 760 pies por segundo (p. 16), que con
 * su radio son 301 rpm, fuera de esa banda; se queda la de Bell.
 */
const VUELTAS = (324 * 2 * Math.PI) / 60;

/*
 * **Dónde está cada cosa**, en las estaciones del fuselaje (FS, hacia atrás) y
 * las líneas de agua (WL, hacia arriba), en pulgadas, como las da Bell. El
 * centro de gravedad es el del peso nominal, 3.629 kg: FS 137 (CR-3144, tabla
 * V-2, p. 219) y WL 57,5 (fig. V-3, p. 218).
 */
const CG = { fs: 137, wl: 57.5 };
/** Lo que una estación está por delante del centro de gravedad, m. */
const adelante = (fs: number): number => (CG.fs - fs) * PULGADA;
/** Lo que una línea de agua está por encima del centro de gravedad, m. */
const encima = (wl: number): number => (wl - CG.wl) * PULGADA;

/** El radio del rotor principal, m: 24 pies (CR-3144, p. 214). El TM da 24,13 (p. 16). */
const RADIO = 7.32;
const CUERDA = 0.533;
/** La pendiente de sustentación del NACA 0012 de la pala (CR-3144, p. 214), 1/rad: supuesta, la de manual. */
const PENDIENTE = 5.73;
/**
 * La inercia de batimiento de cada pala, kg·m² (CR-3144, p. 214). Es de una
 * pala y no de las dos: con su radio y la masa de una pala de UH-1H, de unos
 * cien kilos, sale del orden de mR²/3; y el TM-73254 dice lo mismo en la nota
 * de su constante R6 (p. 17), que «con la inercia de una pala» da 16/γΩ de 0,072 s.
 */
const INERCIA_DE_PALA = 1641.2;

export const UH_1H: FichaDeHelicoptero = {
  id: "uh-1h",
  // Peso máximo: 9.500 lb, 4.309 kg (CR-3144, fig. V-3, p. 218). Vacío: la línea
  // de puntos «empty weight (approximate)» del mismo dibujo, unas 5.255 lb.
  masaMaxima: 4309,
  masaVacia: 2384,
  /*
   * Medida en el modelo: la que sostiene la estabilización de estacionario al
   * peso máximo, despegado y quieto a metro y medio del suelo. Morro arriba,
   * porque el centro de gravedad cae detrás del mástil y el mástil se inclina
   * cinco grados hacia delante. Lejos del suelo, a 3.629 kg, cuelga con 2,5° de
   * morro arriba y casi a nivel; el C81 de Bell da 4,04° y el lado izquierdo
   * 1,07° bajo (CR-3144, caso 122, p. 221). Ver la prueba.
   */
  actitudDeEstacionario: { cabeceo: 2.65 * GRADO, alabeo: 0 },
  ciclicoDeEstacionario: { cabeceo: 0.21, alabeo: -0.26 },
  rotor: {
    radio: RADIO,
    palas: 2,
    // 1,75 pies (CR-3144, p. 214; TM-73254, p. 16): una solidez de 0,046, la del TM.
    cuerda: CUERDA,
    vueltas: VUELTAS,
    pendiente: PENDIENTE,
    // −10,9° de la raíz a la punta (CR-3144, p. 214).
    torsion: -10.9 * GRADO,
    /*
     * El 0,009 de la sección sin sustentación, más lo que crece con el empuje:
     * el TM-73254 la lleva como δ₀ + δ₂T² (p. 17), y al peso nominal en
     * estacionario eso es 0,0102.
     */
    /*
     * **Ajustado**: 0,0068, para que en autorrotación a 60 kt baje lo que baja el
     * C81, 8,1 m/s (caso 134, p. 225). El TM-73254 lleva 0,009 sin sustentación más
     * lo que crece con el empuje, δ₀ + δ₂T² (p. 17), que al peso nominal es 0,0102;
     * pero su punta va a 232 m/s y la de Bell a 248, y con 0,0102 aquí bajaba a
     * 10,1 m/s. La potencia de la pala es lo que más pesa a 60 kt.
     */
    cd0: 0.0068,
    // Al revés que las agujas del reloj visto desde arriba, como los de Bell y los
    // americanos: al dar potencia el morro se va a la derecha y se pisa el pedal
    // izquierdo. Lo dice el paso del rotor de cola, abajo: el pedal izquierdo a
    // fondo es el que más paso le da, 18° contra −10° (TM-73254, p. 16).
    sentido: -1,
    /*
     * **Ajustado: el número de Lock**, 13, para que el amortiguamiento en
     * cabeceo en estacionario sea el del C81 de Bell, −0,190 1/s (caso 122,
     * p. 221). Con la inercia de una pala, γ = ρ·a·c·R⁴/Iβ sale 6,5, y el modelo
     * amortigua el doble: el retraso del disco, 16/γΩ, es todo lo que tiene un
     * rotor basculante para frenar los giros. El TM-73254 tampoco usó el de la
     * pala, y se fue al otro lado: la mitad, 3,5 (su R6, 0,144 s, «because
     * subjectively more realistic handling qualities resulted», p. 17), con la
     * barra aparte. Aquí manda Bell, y la barra va aparte también: ver `barra`.
     */
    lock: 13,
    /*
     * **Basculante**: las dos palas van unidas y el buje bascula entero sobre un
     * solo perno (CR-3144, p. 214, «teetering»), sin excentricidad. El buje no
     * empuja el fuselaje al inclinarse el disco: el único momento es el del
     * empuje, inclinado, por su brazo. Ver lo que esto no da en el ADR.
     */
    rigidez: 0,
    // El buje en FS 133,5 y WL 136,5 (CR-3144, p. 214): 2,0 m encima del centro
    // de gravedad y 9 cm por delante.
    alturaDelBuje: encima(136.5),
    bujeAdelante: adelante(133.5),
    // Cinco grados hacia delante (CR-3144, p. 214; TM-73254, p. 16).
    inclinacionDelMastil: 5 * GRADO,
    // Las dos palas alrededor del mástil, que es su inercia de batimiento cada una;
    // sin el buje ni la barra estabilizadora.
    inercia: 2 * INERCIA_DE_PALA,
    /*
     * El colectivo recorre 15°: 0,15° por cada uno por ciento de la palanca
     * (CR-3144, fig. V-2, p. 216); el TM-73254 da casi lo mismo, 0,0098 rad/cm por
     * 27,9 cm (p. 16 y 18). Dónde empieza no lo publica ninguno, pero el C81 lo
     * acota en la raíz de la pala: baja a 7,47° en autorrotación a 100 kt (caso
     * 135, p. 225) y llega a 18,29° subiendo a tope a 3.048 m (caso 147, p. 229);
     * así que el de abajo está entre 3,3° y 7,47°. Ajustado: 7°, lo más alto con
     * medio grado de margen. Con la palanca abajo y sin motor el rotor se embala por
     * encima de las 339 rpm, y menos cuanto más alto el tope: las vueltas en
     * autorrotación se llevan con el colectivo. Ver la prueba.
     */
    paso: { minimo: 7 * GRADO, maximo: 22 * GRADO },
    // ±12° adelante y atrás; a los lados, de +9° a −11° (TM-73254, p. 16). El
    // CR-3144 da 0,24° y 0,20° por cada uno por ciento (p. 216): ±12° y ±10°.
    ciclico: { cabeceo: 12 * GRADO, alabeo: 10 * GRADO },
  },
  cola: {
    // 8,5 pies de diámetro y dos palas (TM-73254, p. 16). El CR-3144 escribe 2,59 m
    // de «radius» (p. 214), que es el diámetro.
    radio: 1.295,
    palas: 2,
    // 0,70 pies, con la solidez de 0,105 del TM-73254 (p. 16). El CR-3144 da 0,297 m
    // (p. 214), que con este radio daría 0,146.
    cuerda: 0.213,
    // Engranado al principal, 5,123 veces más deprisa (CR-3144, p. 214): 226 m/s
    // en la punta, los 740 pies por segundo del TM-73254 (p. 16).
    vueltas: VUELTAS * 5.123,
    pendiente: PENDIENTE,
    torsion: 0,
    // Supuesto, el del principal.
    cd0: 0.0068,
    // El buje en FS 479,4 y WL 137,6 (CR-3144, p. 214): 8,7 m detrás del centro de
    // gravedad y 2,0 m encima.
    brazo: -adelante(479.4),
    altura: encima(137.6),
    // En la BL −15,16 (CR-3144, p. 214): a la izquierda, como lo lleva el modelo en 3D (H288).
    lado: "izquierda",
    // 18° con el pedal izquierdo a fondo y −10° con el derecho (TM-73254, p. 16).
    paso: { centro: 4 * GRADO, recorrido: 14 * GRADO },
  },
  fuselaje: {
    // 19,2 pies² de placa plana de frente (TM-73254, p. 16) y 169 de lado, que es
    // su D2 de 9,62 N/(m/s)² (p. 19).
    frente: 1.78,
    lado: 15.7,
    /*
     * Por debajo, donde le da la estela del rotor. El TM-73254 pone 50,5 m² (su
     * D3, p. 19, «estimated for this simulation»), pero contra la velocidad del
     * fuselaje y no contra la estela: aquí, con la estela, eso sería sostener un
     * quinto más del peso en estacionario. Supuesto, por la planta del fuselaje.
     */
    planta: 8,
    // Los patines no se recogen: van en el área de frente.
    tren: 0,
    // Al peso nominal (CR-3144, fig. V-3, p. 218). El producto Ixz, 1.695, no lo
    // lleva el modelo.
    inercia: { xx: 3966, yy: 14684, zz: 12541 },
  },
  // Los dos lados del estabilizador, 1,016 m² cada uno, en FS 363, con un
  // alargamiento de 2,0 (CR-3144, p. 214). En el UH-1H va unido al cíclico, que
  // lo mueve; aquí va fijo. La pendiente, la de un ala de ese alargamiento.
  estabilizador: { area: 2.03, brazo: -adelante(363), pendiente: 3.15, incidencia: -0.082 },
  // 1,036 m² en FS 450,3 y WL 104,7, con un alargamiento de 1,43 (CR-3144, p. 214).
  deriva: { area: 1.036, brazo: -adelante(450.3), altura: encima(104.7), pendiente: 2.62 },
  motores: {
    // Un Lycoming T53-L-13, «rated at 1400 shaft horsepower» (CR-3144, p. 213).
    cuantos: 1,
    potencia: 1400 * 745.7,
    /*
     * Pero al rotor no pasa todo eso: la transmisión lo limita. El AH-1G, con el
     * mismo motor y la transmisión del UH-1C, lo lleva «derated to 1100 shaft
     * horsepower» (CR-3144, p. 115). Con ese tope, y sin ajustar nada más, el
     * modelo sube hacia delante a toda potencia lo que el C81 de Bell (casos 132 y
     * 133, p. 224, y los de los otros pesos); con los 1.400 subiría ocho metros por
     * segundo más. Ver la prueba.
     */
    tope: 1100 * 745.7,
    /*
     * Ajustado: cómo cae con la altura la potencia del motor, para que a 3.048 m y
     * 60 kt suba lo que sube el C81, 10,9 m/s (caso 148, p. 229): casi como la
     * densidad, igual que en el Super Puma. Con eso el motor da el tope de la
     * transmisión hasta unos 2.300 m, y por encima cae.
     */
    caida: 1.07,
    rendimiento: 0.94,
    respuesta: 0.6,
    arranque: 30,
  },
  /*
   * **La barra estabilizadora de Bell**, cruzada con las palas (CR-3144, p. 213):
   * mete en el cíclico 0,48° por cada grado por segundo de cabeceo o de alabeo, con
   * un retraso de tres segundos (fig. V-2, p. 216). El TM-73254 la lleva con 3,3 s
   * (p. 17 y 18). Las derivadas del C81 son sin ella (p. 213), y así se comparan.
   */
  barra: { ganancia: 0.48, tiempo: 3 },
  // Sin freno del rotor: el UH-1H no lo lleva.
  // Con motor, de 314 a 324 rpm; sin motor, de 294 a 339 (CR-3144, p. 214).
  vueltasPermitidas: { conMotor: [314, 324], sinMotor: [294, 339] },
  /*
   * **Sus velocidades** (enmienda H296 del ADR 0026). Ni el TM-73254 ni el
   * CR-3144 las publican, y el manual del operador no está en abierto; salen de
   * Jane's y del manual de vuelo del UH-1H de DCS (Belsimtek, 2020), el que ya dio
   * las marcas de sus relojes.
   */
  velocidades: {
    /*
     * 127 millas por hora, 110 kt, a 5.700 pies y al peso máximo: Jane's All the
     * World's Aircraft 1987-88, p. 365, leído en la ficha del UH-1H de la
     * Wikipedia inglesa, que lo cita (enmienda H295). DCS recomienda de 80 a 90 al
     * nivel del mar (9.4), que es otra cosa: la de ir cómodo, no la de ir deprisa.
     */
    crucero: 127 * MPH,
    // «The indicator is red lined at 124 knots» (DCS, 5.1.4), la raya roja de su anemómetro.
    vne: 124 * NUDO,
    /*
     * La aproximación de DCS (9.5): se vira a final «at approximately 80 knots», y
     * se llega al último tramo, a 500 m del punto, a 40 o 30 kt. Las mismas que se
     * le habían supuesto al Super Puma.
     */
    aproximacion: 40 * NUDO,
    circuito: 80 * NUDO,
  },
  /*
   * **Su autorrotación**, del manual de vuelo de DCS (9.7), que la cuenta paso a
   * paso:
   *
   * - **la velocidad**, 60 kt: el centro de la de menos bajada, «Minimum rate of
   *   descent is achieved using a glide speed of 55 – 65 knots (indicated)», a
   *   1.400–1.800 ft/min. Es también la del caso 134 del C81 de Bell (CR-3144,
   *   p. 225), contra el que se ajustó la resistencia de la pala: el modelo baja
   *   ahí a 8,1 m/s, 1.600 ft/min. Los 70 kt del Super Puma lo llevaban hacia la
   *   de más alcance, de 80 a 90;
   * - **la recogida y la toma**, a 100 y a 15 ft de los patines, **sin fuente
   *   del UH-1H**: las de la FAA, como en el Super Puma (de 40 a 100 ft según el
   *   helicóptero, FAA-P-8740-71; de 3 a 15 ft para nivelar, FAA-H-8083-21B,
   *   11-5). DCS cuenta otra manera, «not the only possible method»: recoger
   *   entre 200 y 150 ft y nivelar entre 100 y 80. La ayuda vuela la de la FAA,
   *   y con las alturas de DCS su recogida tocaba de 2,4 a 8,8 m/s; con estas,
   *   de 0,8 a 1,7 (enmienda H296);
   * - **el morro**, hasta 20°: «a pitch angle of +15 – 20°» en la recogida.
   */
  autorrotacion: { velocidad: 60 * NUDO, recogida: 100 * PIE, toma: 15 * PIE, morro: 20 * GRADO },
  /*
   * **Las marcas de sus relojes** (enmienda H290 del ADR 0026). Las del motor
   * son las del capítulo 5 del manual del operador, el TM 55-1520-210-10 del
   * Ejército de los Estados Unidos, **leídas en la copia del manual de vuelo del
   * UH-1H de DCS** (Belsimtek, apartado 5.1), que las trae con sus colores: el
   * TM no se ha encontrado en abierto entero. Por verificar con su figura 5-1.
   */
  relojes: {
    // Las 6.600 de la turbina libre son las 324 del rotor: «6600/324» en el mismo
    // manual, y la relación de la caja de la que sale la banda con motor de Bell.
    turbina: 6600,
    // El par de la placa del motor, «Data Plate Torque (50 PSI in this case)»: la
    // raya del torquímetro, el tope de la transmisión, los 1.100 shp de arriba.
    par: 50,
    // «Continuous (green)» de 400 a 610 °C; de 610 a 625, treinta minutos; 625, la
    // raya. Los 760 de arrancar, cinco segundos, no los lleva la escala del juego.
    egt: { verde: [400, 610], ambar: [610, 625], raya: 625 },
    // El generador de gas: ralentí de 68 a 72 % y la raya en 101,5 %.
    n1: { ralenti: 70, raya: 101.5 },
  },
  /*
   * **Patines**, no ruedas: medidos en el plano de Bell (CR-3144, fig. V-1,
   * p. 215). Apoyan en la WL −15, 1,84 m por debajo del centro de gravedad; la
   * parte que toca el suelo va de FS 50 a FS 188, y de patín a patín hay unos
   * 2,6 m. No ruedan: agarran hacia delante como de lado. Se toman los dos
   * extremos de cada uno.
   */
  ruedas: [
    { x: adelante(50), y: -1.3, z: encima(-15) * -1, patin: true },
    { x: adelante(50), y: 1.3, z: encima(-15) * -1, patin: true },
    { x: adelante(188), y: -1.3, z: encima(-15) * -1, patin: true },
    { x: adelante(188), y: 1.3, z: encima(-15) * -1, patin: true },
  ],
};

/**
 * Malla de la aeronave, generada por código.
 *
 * Geométrica y sin texturas a propósito, y no por falta de tiempo: un modelo
 * de terceros traería licencias que auditar, y aun en CC0 traería la silueta
 * de un avión que existe, que es lo que este proyecto ha decidido no hacer.
 * Ver #68 y CREDITOS.md. Si hay un glTF propio en `assets/aeronaves/<id>.glb`,
 * manda él y esto es el respaldo — ver `aeronave-modelo.ts`.
 *
 * Orientación: el morro apunta a -Z, la panza a -Y. Es la convención que
 * espera el FDM y la de cualquier glTF exportado con "forward -Z", así que
 * el reemplazo futuro encaja sin rotaciones sorpresa.
 *
 * La forma la pone `fabrica-de-aeronaves.ts` y la silueta la dice la tabla de
 * la flota, no la ficha: un biplano se dibuja con dos alas y sus montantes, un
 * regional con la cola en T y un reactor con los motores colgados. Antes todas
 * salían iguales —el biplano parecía un monoplano— porque la geometría solo
 * miraba las medidas y no la forma.
 *
 * Aquí queda el ensamblaje: el casco fusionado en una sola llamada de dibujo,
 * y las hélices aparte, que son lo único que se mueve.
 */

import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshLambertMaterial,
  Object3D,
} from "three";
import type { AircraftConfig } from "../flight/aircraft";
import { esSiluetaDeHelicoptero, modeloPorId } from "../flight/flota";
import {
  crearLucesDePosicion,
  type LucesDePosicion,
} from "./luces-de-posicion";
import { fabricarAeronave, RADIO_DE_HELICE } from "./fabrica-de-aeronaves";
import { medirVistaAlFrente } from "./vista-al-frente";
import { crearSiluetaDeHelicoptero } from "./silueta-de-helicoptero";

export interface AircraftMesh {
  group: Group;
  /**
   * Las luces de posición: verde a estribor, roja a babor, blanca a la cola y
   * la de choque parpadeando. Ver `luces-de-posicion.ts`.
   */
  luces?: LucesDePosicion;
  /** Se hace girar con el motor. */
  propeller: Object3D;
  /**
   * Y las demás, si el avión lleva más de una.
   *
   * Un bimotor tiene dos hélices y cada una gira **sobre su propio eje**:
   * meterlas en un grupo y girar el grupo las pondría a dar vueltas una
   * alrededor de la otra, que es lo que hace un tiovivo y no un avión. Así que
   * son objetos sueltos y se giran todos. `propeller` sigue siendo el primero
   * para que nada de lo que ya existía tenga que enterarse.
   */
  helices?: readonly Object3D[];
  /**
   * Cuánto se ve cada hélice como disco en vez de como palas, de 0 a 1.
   *
   * Solo en los modelos que traen palas con nombre. Con una lista, lo de cada
   * una, en el orden de `helices`. Ver `discoDeHelice` en `aeronave-modelo.ts`.
   */
  borrarHelices?: (cuanto: number | readonly number[]) => void;
  /**
   * Dónde están los ojos del piloto, en coordenadas de la aeronave.
   *
   * Sin modelo no hay cabina que valga y la vista se coloca con una fórmula
   * sobre la cuerda del ala, que es lo que había. Con modelo, la cabina existe
   * de verdad y hay que ponerse **donde se sienta uno**: un palmo por detrás
   * del panel y a la altura de la cabeza, no flotando entre los asientos
   * traseros mirando el salón.
   */
  /** Las pantallas de la cabina, si el modelo las trae. */
  pantallas?: import("./pantallas-cabina").Pantallas | null;
  /** Y los relojes del panel, encendidos. Ver `relojes-cabina.ts`. */
  relojes?: import("./relojes-cabina").Relojes | null;
  /** Y los mandos que se pueden pulsar. Ver `botones-cabina.ts`. */
  botones?: import("./botones-cabina").BotonesDeCabina | null;
  /**
   * Y los dos asientos de ventanilla, en el avión que lleva pasaje y trae sus
   * ventanillas en el modelo. Ver `asiento-de-pasaje.ts`.
   */
  pasaje?: import("./asiento-de-pasaje").Pasaje | null;
  /** Y la placa con la matrícula en el panel. Ver `placa-de-cabina.ts`. */
  placa?: import("./placa-de-cabina").PlacaDeCabina | null;
  /** Y la radio de hablar, con su frecuencia puesta. Ver `atornillarRadioDeHablar`. */
  radioDeHablar?: import("./placa-de-cabina").RadioDeHablarEnCabina | null;
  /**
   * Y la luz de dentro: la que rebota de día y la roja del panel de noche.
   * Ver `luz-de-cabina.ts`.
   */
  luzDeCabina?: import("./luz-de-cabina").LuzDeCabina | null;
  /**
   * Y las patas, en el avión que las mete.
   *
   * `null` en el respaldo de cajas y en los modelos que no traen tren con
   * nombre: ésos vuelan igual, solo que con el tren siempre puesto. Ver
   * `world/patas.ts`.
   */
  patas?: import("./patas").Patas | null;
  /**
   * Y los flaps, en el avión cuyo modelo los trae sueltos.
   *
   * `null` en el respaldo de cajas y en el biplano, que no los tiene: la
   * palanca sigue mandando en el modelo de vuelo y en el reloj, pero en el
   * ala no hay nada que mover. Ver `world/flaps.ts`.
   */
  flaps?: import("./flaps").Flaps | null;
  /**
   * Y los aerofrenos, en el avión que los lleva y cuyo modelo los trae
   * sueltos: los dos reactores. `null` en los demás, que no los tienen, y en
   * el respaldo de cajas. Ver `world/aerofrenos.ts`.
   */
  aerofrenos?: import("./aerofrenos").Aerofrenos | null;
  /**
   * Y las reversas, en los turbofanes cuyo modelo trae el manguito suelto: el
   * JAZ 90 y el JAZ 120. `null` en los demás y en el respaldo de cajas. Ver
   * `world/reversas.ts`.
   */
  reversas?: import("./reversas").Reversas | null;
  /**
   * Y la puerta corredera del Super Puma, que se abre hacia el morro cuando
   * sale el tripulante a por la gente. `null` en los demás y en el respaldo de
   * cajas. Ver `world/reversas.ts` y `world/gente-de-la-mision.ts`.
   */
  puertaCorredera?: import("./reversas").Reversas | null;
  /**
   * Y los alerones, la profundidad y el timón de dirección, en los modelos
   * que los traen sueltos: los seis de la flota. `null` en el respaldo de
   * cajas. Ver `world/superficies-de-mando.ts`.
   */
  mandos?: import("./superficies-de-mando").SuperficiesDeMando | null;
  /**
   * Y el ala que se dobla con la carga, en los aviones grandes cuyo modelo la
   * trae: los dos reactores. `null` en los demás. Ver `world/ala-que-se-dobla.ts`.
   */
  ala?: import("./ala-que-se-dobla").AlaQueSeDobla | null;
  /**
   * Y su palanca en el pedestal de la cabina. Ver
   * `world/palanca-de-aerofrenos.ts`.
   */
  palancaDeAerofrenos?:
    | import("./palanca-de-aerofrenos").PalancaDeAerofrenos
    | null;
  /**
   * Y los mandos de la cabina que se mueven con los de verdad: el colectivo,
   * el cíclico, los pedales y las palancas del techo del helicóptero. `null`
   * en el modelo que no los trae. Ver `world/mandos-de-cabina.ts`.
   */
  mandosDeCabina?: import("./mandos-de-cabina").MandosDeCabina | null;
  /**
   * Si esto es el modelo de verdad y no las cajas de respaldo.
   *
   * Existe para poder **mirarlo desde fuera**, y hace falta porque el respaldo
   * es silencioso a propósito: si el glTF no está o está roto, el juego sigue
   * volando con cajas y no dice nada. Es la regla de la casa —que falte un
   * recurso externo no puede dejar a nadie sin volar— y tiene su reverso:
   * **nadie se entera de que se apagó**. Pasó el día que la aeronave cambió de
   * identificador y el fichero se quedó con el nombre viejo; el modelo se fue
   * y no lo notó ningún banco. Ver `flota.ts` y `__oga.avion`.
   */
  deVerdad?: boolean;
  /**
   * **Dónde está cada cosa de la vuelta al avión**, medida en este modelo: la
   * funda del pitot, la rueda de los calzos, la boca del combustible. Solo en
   * el modelo de verdad; con las cajas de respaldo no hay vuelta que dar. Ver
   * `puntos-de-la-vuelta.ts`.
   */
  vuelta?: import("./puntos-de-la-vuelta").PuntosDeLaVuelta | null;
  /**
   * `encuadre`: dónde caen la visera y los instrumentos vistos desde ahí, si el
   * modelo los trae. Ver `EncuadreDeCabina`.
   */
  ojo?: {
    x: number;
    y: number;
    z: number;
    encuadre?: import("./aeronave-modelo").EncuadreDeCabina;
  };
  /**
   * Lo que se ve del suelo por delante: el ángulo por encima del morro desde
   * esos ojos y el lomo del avión visto desde detrás. De aquí sale a cuánto
   * va el coche del sígame. Ver `vista-al-frente.ts`.
   */
  vista?: import("./vista-al-frente").VistaAlFrente | null;
  /**
   * Y los rotores, en el helicóptero: el juego los hace girar a las vueltas
   * que dice su modelo de vuelo, no con el gas. Ver
   * `world/silueta-de-helicoptero.ts`.
   */
  rotores?: import("./silueta-de-helicoptero").RotoresDeHelicoptero | null;
}

/**
 * Monta la aeronave con la fábrica paramétrica. Ver `fabrica-de-aeronaves.ts`.
 *
 * Aquí solo queda lo que la fábrica no puede saber: de dónde salen las medidas
 * —de la ficha de vuelo, para que el dibujo y la física midan lo mismo—, qué
 * silueta le toca —de la tabla de la flota, que es la única lista— y las
 * hélices, que son lo único que se mueve y por eso van aparte de la geometría
 * fusionada.
 */
export function createAircraftMesh(aircraft: AircraftConfig): AircraftMesh {
  // El helicóptero no sale de la fábrica de aviones: no tiene ala ni hélice.
  if (aircraft.helicoptero) return crearSiluetaDeHelicoptero(aircraft, aircraft.helicoptero);
  const group = new Group();
  group.name = `aeronave:${aircraft.id}`;

  const look = aircraft.appearance;
  const deLaFlota = modeloPorId(aircraft.id)?.silueta;
  const silueta = deLaFlota && !esSiluetaDeHelicoptero(deLaFlota) ? deLaFlota : "ala-alta";
  const hecho = fabricarAeronave(
    silueta,
    {
      envergadura: aircraft.wingSpan,
      cuerda: aircraft.chord,
      tren: aircraft.gearHeight,
    },
    { body: look.body, accent: look.accent, trim: look.trim },
  );

  /*
   * **Un material y una llamada de dibujo por avión**, que es todo el objetivo
   * de fusionar la geometría. El color viaja en los vértices; sin
   * `vertexColors` el avión sale blanco y parece que falta una textura.
   */
  const casco = new Mesh(
    hecho.geometria,
    new MeshLambertMaterial({ vertexColors: true }),
  );
  /*
   * La fábrica deja la panza en el cero porque el juego coloca la aeronave por
   * su tren; aquí se baja al origen de la aeronave, que es donde el resto del
   * juego espera encontrarla. Misma convención que con un glTF de fuera.
   */
  casco.position.y = -aircraft.gearHeight;
  group.add(casco);

  const helices: Object3D[] = [];
  for (const donde of hecho.helices) {
    const helice = new Group();
    helice.position.set(donde.x, donde.y - aircraft.gearHeight, donde.z);
    /*
     * **La hélice, con el tamaño de una hélice.**
     *
     * Medía por la cuerda del ala y las palas eran cajas **centradas en el
     * buje**, así que salían al otro lado: tres palas de dos metros y medio
     * cruzándose en una estrella por delante del capó. De cerca no parecía una
     * hélice, parecía un avión roto.
     *
     * Una hélice mide por la envergadura, que es lo que la relaciona con el
     * avión: alrededor de un noveno del ala a cada lado. Y cada pala sale
     * **del buje hacia fuera**, no lo atraviesa.
     */
    const radio = aircraft.wingSpan * RADIO_DE_HELICE;
    const buje = new Mesh(
      new CylinderGeometry(radio * 0.14, radio * 0.1, radio * 0.5, 10),
      new MeshLambertMaterial({ color: look.accent }),
    );
    // El cono, apuntando adelante: es lo que hace que se lea como morro y no
    // como un disco pegado.
    buje.rotation.x = -Math.PI / 2;
    buje.position.z = -radio * 0.2;
    helice.add(buje);
    for (let i = 0; i < look.blades; i++) {
      const pala = new Mesh(
        new BoxGeometry(radio, radio * 0.16, radio * 0.05),
        new MeshLambertMaterial({ color: look.trim }),
      );
      // Del buje hacia fuera, y repartidas por toda la vuelta.
      pala.position.x = radio * 0.55;
      const brazo = new Object3D();
      brazo.rotation.z = (i * 2 * Math.PI) / look.blades;
      brazo.add(pala);
      helice.add(brazo);
    }
    group.add(helice);
    helices.push(helice);
  }

  /*
   * **Y las luces de posición**, que son lo que hace que un avión de noche
   * sea un avión y no una silueta gris. Ver `luces-de-posicion.ts`.
   */
  /*
   * Y **sin volver a bajarlo**: las puntas se miden sobre el casco con su
   * matriz puesta, así que la altura del tren ya está descontada en ellas.
   * Restarla otra vez aquí ponía las luces un tren por debajo del avión.
   */
  const luces = crearLucesDePosicion(aircraft, casco);
  group.add(luces.grupo);

  const ojo = {
    x: hecho.ojo.x,
    y: hecho.ojo.y - aircraft.gearHeight,
    z: hecho.ojo.z,
  };
  return {
    group,
    luces,
    // `propeller` es la primera, para que lo que ya existía siga funcionando.
    propeller: helices[0] ?? new Group(),
    helices,
    /*
     * Y dónde se sienta el piloto, que aquí no hay cabina modelada —el cristal
     * va pintado— pero sí un sitio del que se ve lo que se tiene que ver:
     * encima del fuselaje y delante del ala. Ver `fabricarAeronave`.
     */
    ojo,
    // Y lo que se ve por delante, medido igual que en un modelo de verdad: con
    // el ojo delante del morro, desde la cabina no tapa nada, pero desde
    // detrás el lomo sí. Ver `vista-al-frente.ts`.
    vista: medirVistaAlFrente(group, ojo),
  };
}

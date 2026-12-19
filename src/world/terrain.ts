/**
 * Terreno: malla de relieve, agua, pista y consulta de cota.
 *
 * El relieve se genera aquí por código a partir de la semilla del escenario.
 * Cuando entren los mapas de altura reales de NASADEM, lo único que cambia
 * es de dónde sale `heights`: la malla, el color y el muestreo de cota se
 * quedan como están. Ese es el motivo de que la generación esté aislada en
 * `buildHeightfield` y no repartida por el constructor.
 *
 * El color se calcula por vértice a partir de la altitud y la pendiente. No
 * hay textura ni ortofoto: es una decisión de producto, no una limitación.
 * Ver docs/adr/0003-terreno-nasadem.md.
 */

import {
  type Material,
  type Texture,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DataTexture,
  DataUtils,
  Group,
  HalfFloatType,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  NearestFilter,
  PlaneGeometry,
  RedFormat,
  ShaderMaterial,
  Vector3,
  Vector4,
} from "three";
import { ponerGrano, texturaDeGrano, type PinturaEncima } from "./grano";
/*
 * La marca de dónde acaba la lectura de la foto: el fundido sustituye la de
 * three entera, y las teselas tienen que saber dónde colgarse detrás. Ver
 * `vestirConTeselas`.
 */
import { debajoDeLasTeselas, FIN_DE_LA_FOTO } from "./teselas-de-ortofoto";
import { ValueNoise2D } from "./noise";
import { createRunwayMarkings } from "./runway-markings";
import {
  aLaPolilinea,
  cercaDelPavimento,
  createAerodrome,
  type Aerodrome,
  type Punto,
} from "./aerodrome";
import { discoDeAgua, LADO_SIN_CURVA } from "./curvatura";
import {
  mapaDesdeRejilla,
  rejillaDelPavimento,
  type MapaDelPavimento,
  type RejillaDelPavimento,
} from "./mapa-del-pavimento";
import { huellaDelPavimento, pavimentoHorneado } from "./pavimento-horneado";
import { delante } from "./rumbo";
import { crearRompiente } from "./rompiente";
import {
  alturaDeLaIsla,
  barrancoEn,
  coladaEn,
  conoEn,
  fajanaEn,
  ladoDelViento,
  prepararIsla,
  type IslaInventada,
} from "./isla-inventada";
import { esAguaDeCasa } from "./agua-de-casa";
import { mallarConDetalle } from "./malla-lejana";
import {
  mallarElParche,
  refinarElHorizonte,
  tierraDelParche,
  type HorizonteRefinado,
} from "./parches-de-relieve";
import {
  AguaDeLosLagos,
  HUNDIDO_LAGO,
  crearLago,
  materialDelLago,
} from "./lagos";
import { AguaDeLasLagunas, crearLagunas } from "./lagunas";
import { vecesLejosDe, type Scenario } from "./scenarios";
import { cabeceraEnUso } from "./cabecera-en-uso";
import { cotaEnElPerfil, nudosDelPerfil, type NudoDelPerfil } from "./perfil-de-la-pista";

/*
 * Vive aparte para que la carta del hangar la pueda usar sin traerse el
 * relieve, y se sigue exportando desde aquí, que es de donde la importa todo.
 */
export { cabeceraEnUso };
import { sitioDelCielo, solALaHora } from "./cielo-de-noche";

/**
 * Nudos por lado de la manta fina.
 *
 * Ciento sesenta y uno sobre seis kilómetros son treinta y siete metros entre
 * nudo y nudo, algo más fino que la rejilla del relieve: así la manta sigue al
 * terreno en vez de cortarlo por los cerros.
 */
const NUDOS_MANTA = 161;

/** Qué fracción del borde de la manta se va en transparencia. */
const DESVANECIDO_MANTA = 0.12;

/** Cuánto se levanta la manta sobre el relieve, m. */
const ALZADO_MANTA = 0.05;

/**
 * **Desde dónde viene la luz que se cuece en el relieve**: el sol de mediodía
 * del día del vuelo, en el sitio del escenario.
 *
 * Se usa para teñir cada vértice según hacia dónde mira su ladera. Es la
 * mejor relación entre volumen y coste que hay: no hay sombras en el juego
 * —cuestan fotogramas en una tablet— y sin ellas un relieve se lee plano por
 * mucho que tenga bandas de color. Esto se calcula una vez, al construir la
 * malla, y luego es gratis.
 *
 * Es el sol de verdad —ver `solALaHora`—, y no uno escrito en el escenario:
 * el escrito se dibujaba del lado norte en todos, y en Canarias las laderas
 * que se cocían al sol eran las que miran al norte, justo las que el sol de
 * mediodía no toca (#50). Mediodía porque es una sola luz para todo el día:
 * la de la hora la pone encima la luz del sol del cielo, que sí se mueve.
 */
function solDelRelieve(
  scenario: Scenario,
  fecha: Date,
): { x: number; y: number; z: number } {
  const { lat, lon } = sitioDelCielo(scenario);
  const [x, y, z] = solALaHora(fecha, 12, lat, lon);
  return { x, y, z };
}

/**
 * Y la otra: la cabecera de la misma pista que **no** está en uso.
 *
 * La nombra la torre cuando alguien sin motor se alinea con ella —ver
 * `flight/la-otra-cabecera.ts`—, porque el número que se dice es el que se
 * tiene pintado delante. Con dos paralelas, la otra punta de la 03L es la
 * 21R, no la 21L: sale del mismo par de umbrales.
 */
export function cabeceraContraria(escenario: Scenario): string | null {
  const pista = escenario.aerodrome?.runways[0];
  const enUso = cabeceraEnUso(escenario);
  if (!pista || !enUso) return null;
  return (
    Object.entries(pista.thresholds).find(([n, u]) => n !== enUso && u?.xy)?.[0] ??
    null
  );
}

/**
 * Desde qué nivel el agua de casa es de río y no de mar, m: la de Canarias
 * va a dos. Ver `esAguaDeCasa`.
 */
const NIVEL_DE_TIERRA_ADENTRO = 10;

/**
 * Cuánto se hunde el río de casa bajo su lámina en un parche, m.
 *
 * Diez, que es lo que `esAguaDeCasa` todavía cuenta como agua de casa: así
 * el avión que se posa en el río flota a la cota de la lámina y no se hunde
 * hasta el fondo dibujado. Ver `sampleSurface`.
 */
const HUNDIDO_DEL_RIO = 10;

/** El radio con el que se sacaron los mapas, m. Ver `Terrain.aGrados`. */
const RADIO_DE_LOS_MAPAS = 6371008;

/** Cuánto se hunde el mar del mapa lejano bajo el agua, m. Ver `buildFarMesh`. */
const HUNDIDO_LEJOS = 30;

/**
 * **La franja en la que el mapa fino se funde con el de fuera**, m por dentro
 * de su borde. Ver `Terrain.fundirElBorde`.
 *
 * **Dos kilómetros**, los mismos con los que la ladera fundía los dos mapas
 * para el aire antes de que lo hiciera el suelo: el escalón más alto medido en
 * la costura, 141,5 m en La Palma, queda repartido en una pendiente de 0,11
 * como mucho —seis grados—, y los cuadros del horizonte que pisan el borde por
 * dentro, hasta uno y medio de trescientos metros, caen enteros en ella. Y
 * lejos de los aeródromos: el pavimento más apartado del centro de su mapa,
 * en todos los campos, queda a más de esta franja del borde —ver
 * `terrain.test.ts`, «el borde del mapa fino»—.
 */
export const FRANJA_DEL_BORDE = 2000;

/**
 * La foto de lo que hay pasado el borde del mapa fino, con su exposición. Ver
 * `Terrain.fundirLaFotoCon`.
 */
export interface FotoDeFuera {
  readonly textura: Texture;
  /** Sus coordenadas de textura en las del mapa fino. */
  uv(x: number, z: number): { u: number; v: number };
  /** Lo que multiplica a esa foto en la malla que la lleva. */
  readonly exposicion: number;
}

/** Lo que deja escrito el fundido en el sombreador: con esto se sabe si ya está. */
const MARCA_DEL_FUNDIDO = "uniform sampler2D fotoHorizonte;";

/**
 * El trozo de programa del fundido: la lectura de la foto del mapa fino, con
 * la de fuera mezclada hacia el borde. Aparte para poder mirarlo en una
 * prueba. Ver `Terrain.fundirLaFotoCon`.
 */
export const GLSL_DEL_FUNDIDO = {
  cabecera: /* glsl */ `
    uniform sampler2D fotoHorizonte;
    uniform vec3 afinU;
    uniform vec3 afinV;
    uniform float ajusteHorizonte;
    uniform float medioLadoFino;
    uniform float fundidoFino;
    varying vec2 vEnElMapaFino;
  `,
  mapa: /* glsl */ `
    #ifdef USE_MAP
      vec4 sampledDiffuseColor = texture2D(map, vMapUv);
      float alBorde = medioLadoFino - max(abs(vEnElMapaFino.x), abs(vEnElMapaFino.y));
      float gruesa = 1.0 - smoothstep(0.0, fundidoFino, alBorde);
      if (gruesa > 0.0) {
        vec3 p = vec3(vEnElMapaFino, 1.0);
        vec4 deFuera = texture2D(fotoHorizonte, vec2(dot(afinU, p), dot(afinV, p)));
        deFuera.rgb *= ajusteHorizonte;
        sampledDiffuseColor = mix(sampledDiffuseColor, deFuera, gruesa);
      }
      diffuseColor *= sampledDiffuseColor;
    #endif
    ${FIN_DE_LA_FOTO}
  `,
  cabeceraDelVertice: /* glsl */ `varying vec2 vEnElMapaFino;`,
  vertice: /* glsl */ `vEnElMapaFino = position.xz;`,
} as const;

/**
 * Cuánto puede apartarse un bloque del horizonte de sus muestras, m. Ver
 * `world/malla-lejana.ts`.
 *
 * **Cuatro metros.** Una muestra de trescientos metros ya yerra decenas en
 * cualquier ladera —es lo que mide y no más—, y cuatro metros en un llano de
 * kilómetros, con la foto encima, no se ven ni sobrevolándolo a mil pies: es
 * menos de un grado de pendiente en un cuadro. Medido sobre el mapa de
 * Fuerteventura a 313 m: con dos metros, 178.000 triángulos; con cuatro,
 * 127.000; con ocho, 91.000. Los mundos del oeste —La Palma, Los Rodeos, La
 * Gomera, El Hierro— apenas cambian: allí casi no hay llano.
 */
const TOLERANCIA_LEJOS = 4;

/**
 * El bloque más grande del horizonte, en cuadros: dieciséis, unos cinco
 * kilómetros a trescientos metros por muestra.
 *
 * Por la curva de la Tierra, que se dibuja doblando cada nudo —ver
 * `world/curvatura.ts` y el ADR 0009—: entre dos nudos a cinco kilómetros, el
 * triángulo se aparta de la curva `s²/8R`, medio metro. Más grande, y la
 * curva empieza a notarse en la forma; y en Fuerteventura los bloques de
 * treinta y dos ya no quitan nada más. La regla del ADR —nada de triángulos
 * de más de 250 m donde se apoye algo— no toca aquí: en el horizonte no se
 * apoya nada, que las ciudades y los aeródromos van en los mapas finos.
 */
const BLOQUE_LEJOS = 16;


/**
 * Un mapa de orillas: la cota de cada nudo sobre el agua, en una textura, y
 * dónde cae en el mundo —la esquina del primer nudo y el paso entre nudos—.
 * Ver `Terrain.vestirElAgua`.
 */
export interface MapaDeOrillas {
  readonly textura: DataTexture;
  readonly x0: number;
  readonly z0: number;
  readonly paso: number;
  /** Nudos por lado. */
  readonly lado: number;
}

/** La cota sobre el agua del nudo `i` de un mapa de orillas, como la guarda. */
export function nudoDeOrillas(mapa: MapaDeOrillas, i: number): number {
  return DataUtils.fromHalfFloat((mapa.textura.image.data as Uint16Array)[i]!);
}

/**
 * Lo que se escribe en un mapa de orillas donde no hay que mirar: sobre el
 * mapa fino de una isla vecina, que tiene su propia malla. Mucha agua, así
 * que el agua se pinta como si no hubiera mapa. Ver `Terrain.vestirElAgua`.
 */
export const SIN_ORILLA = -1000;

/**
 * Hace un mapa de orillas de un mapa de alturas cuadrado de `lado` nudos.
 * `sobre` dice la cota sobre el agua de cada nudo, por su columna y su fila.
 */
export function mapaDeOrillas(
  lado: number,
  esquina: number,
  paso: number,
  sobre: (col: number, fila: number) => number,
): MapaDeOrillas {
  const medias = new Uint16Array(lado * lado);
  for (let fila = 0; fila < lado; fila++)
    for (let col = 0; col < lado; col++) {
      // Mil metros bastan: lo que importa es el signo y el cero, y así no se
      // sale del medio flotante, que cerca del cero afina al milímetro.
      const h = Math.max(SIN_ORILLA, Math.min(1000, sobre(col, fila)));
      medias[fila * lado + col] = DataUtils.toHalfFloat(h);
    }
  const textura = new DataTexture(medias, lado, lado, RedFormat, HalfFloatType);
  /*
   * Un nudo por texel, y el reparto entre nudos lo hace el sombreador, en los
   * dos triángulos de la malla: ver `GLSL_DE_LAS_ORILLAS` en `world/sky.ts`.
   * Con el filtro de la tarjeta el reparto era a cuatro esquinas, y la orilla
   * no era la de la malla.
   */
  textura.minFilter = NearestFilter;
  textura.magFilter = NearestFilter;
  textura.generateMipmaps = false;
  textura.needsUpdate = true;
  return { textura, x0: esquina, z0: esquina, paso, lado };
}

/**
 * La cota sobre el agua que da un mapa de orillas en un punto, repartida
 * entre los tres nudos del triángulo de la malla en el que cae. Es la cuenta
 * de `orillaEn` en el agua —ver `world/sky.ts`—, aquí para poder comprobarla.
 * `null` fuera del mapa.
 */
export function sobreElAguaEn(
  mapa: MapaDeOrillas,
  x: number,
  z: number,
): number | null {
  const gx = (x - mapa.x0) / mapa.paso;
  const gz = (z - mapa.z0) / mapa.paso;
  if (gx < 0 || gz < 0 || gx > mapa.lado - 1 || gz > mapa.lado - 1) return null;
  const c = Math.min(Math.floor(gx), mapa.lado - 2);
  const f = Math.min(Math.floor(gz), mapa.lado - 2);
  return enLosDosTriangulos(
    (cc, ff) => nudoDeOrillas(mapa, ff * mapa.lado + cc),
    c,
    f,
    gx - c,
    gz - f,
  );
}

/**
 * **El valor dentro de un cuadro, como lo dibuja la malla**: en dos
 * triángulos partidos por la diagonal que va de la esquina (1, 0) a la
 * (0, 1), que es la de `buildTerrainMesh` y `buildFarMesh`. `u` va por las
 * columnas y `v` por las filas, de 0 a 1.
 *
 * No es lo mismo que repartirlo a cuatro esquinas: en un cuadro de costa
 * del horizonte, con una esquina en tierra y tres en el mar hundido, las dos
 * cuentas ponen la orilla hasta un cuarto de cuadro más allá una de la otra.
 * Ver `GLSL_DE_LAS_ORILLAS` en `world/sky.ts`.
 */
export function enLosDosTriangulos(
  h: (col: number, fila: number) => number,
  c: number,
  f: number,
  u: number,
  v: number,
): number {
  const b = h(c + 1, f);
  const d = h(c, f + 1);
  if (u + v <= 1) {
    const a = h(c, f);
    return a + (b - a) * u + (d - a) * v;
  }
  const e = h(c + 1, f + 1);
  return e + (d - e) * (1 - u) + (b - e) * (1 - v);
}

/**
 * **Soltar un material y lo que cuelga de él.** three.js no suelta las texturas con el
 * material, porque pueden ser de otros: medido al cambiar de mundo bajo tapa, se quedaban
 * en la tarjeta dieciocho de Canarias sobre las treinta y dos del Paraguay. Si alguna la
 * usa otro, no se pierde: se vuelve a subir la próxima vez que se pinte.
 */
export function soltarElMaterial(m: Material): void {
  for (const v of Object.values(m)) if ((v as { isTexture?: boolean } | null)?.isTexture) (v as Texture).dispose();
  m.dispose();
}

export class Terrain {
  readonly group = new Group();
  /** Cota del terreno en cada nudo de la malla, en metros. */
  private readonly heights: Float32Array;
  private readonly resolution: number;
  private readonly step: number;
  private readonly half: number;
  readonly scenario: Scenario;
  /** Cuánto se ha subido el mundo desde que se construyó. Ver `subirTodo`. */
  private runwayElevationMovida = 0;

  /**
   * La cota de la pista **debajo de este punto**, en metros.
   *
   * ## Por qué no vale un solo número
   *
   * `runwayElevation` es la cota del **centro** de la pista, y una pista con
   * pendiente no está a esa cota en ningún sitio salvo por casualidad: la de La
   * Palma baja 11,6 metros de una punta a otra, así que en el umbral el asfalto
   * está casi seis metros por encima —o por debajo— de ese número.
   *
   * Y con ese número se decidían cosas que pasan **en el umbral**: si ya se
   * puede tocar, si se viene alto o bajo en la senda, si se ha aterrizado. Seis
   * metros ahí lo cambian todo. Medido al cambiar la cabecera en uso de La
   * Palma —que es lo que destapó esto—: el juego no dijo ni una vez «ya podés
   * tocar» en un vuelo entero, porque medía la altura contra un asfalto que
   * estaba seis metros más abajo que el de verdad.
   *
   * ## Cómo se calcula
   *
   * Se proyecta el punto sobre el eje de la pista y se interpola entre las
   * cotas de sus dos umbrales, cada una donde la pone su AIP —la del umbral en
   * el umbral y la de la punta en la punta, ver `perfil-de-la-pista.ts`—, que
   * es exactamente lo que hace el aplanado del
   * terreno —ver `cota` en `flattenAerodrome`—, así que el asfalto dibujado y
   * esta cuenta dicen lo mismo por construcción. Fuera de la pista se estira el
   * mismo plano, que es lo que hace falta en la aproximación: quien viene en
   * final está alineado con el eje, a kilómetros del umbral.
   *
   * Sin umbrales medidos —una pista inventada— es el número de siempre.
   */
  cotaDeLaPista(x: number, z: number): number {
    const umbrales = this.umbralesDePista;
    if (!umbrales) return this.runwayElevation;
    const { ax, az, dx, dz, largo2, nudos } = umbrales;
    /*
     * **Fuera del asfalto manda el umbral, no la prolongación del plano.**
     *
     * Esto estiraba la pendiente de la pista media longitud por cada punta, y
     * parecía lo natural hasta que se miró contra qué se mide una
     * aproximación: **contra el umbral**, que es el punto al que se llega, y
     * no contra un asfalto imaginario que sigue subiendo por detrás. En La
     * Palma —once metros y medio de desnivel en 2.202— la prolongación pone la
     * referencia hasta 5,8 m por encima del umbral alto, y todo lo que se
     * decide ahí —«ya podés tocar», el aviso de terreno, la senda— se decidía
     * con esos metros de error.
     */
    const t = Math.max(
      0,
      Math.min(1, ((x - ax) * dx + (z - az) * dz) / largo2),
    );
    return cotaEnElPerfil(nudos, t) + this.runwayElevationMovida;
  }

  /**
   * Los dos umbrales de la pista principal en coordenadas de mundo, si los hay.
   *
   * Se calcula una vez: son dos puntos que no se mueven, y `cotaDeLaPista` se
   * llama varias veces por fotograma.
   */
  private readonly umbralesDePista: {
    ax: number;
    az: number;
    dx: number;
    dz: number;
    largo2: number;
    /** La cota a lo largo, de punta a punta: ver `perfil-de-la-pista.ts`. */
    nudos: readonly NudoDelPerfil[];
  } | null = null;

  /** Cota de la pista. La necesita el juego para colocar el avión. */
  get runwayElevation(): number {
    return this.runwayElevationBase + this.runwayElevationMovida;
  }

  private readonly runwayElevationBase: number;

  /** El día del vuelo, del que sale la luz cocida del relieve. */
  private readonly fecha: Date;

  /**
   * `fecha` es el día del vuelo: el de quien juega, o el que se pida con
   * `?fecha=`. Ver `solDelRelieve`.
   *
   * `deFuera` es lo que hay pasado el borde del mapa fino, si no es el
   * horizonte propio: el de la isla vecina, que no lo trae, lo pide al de
   * casa. Ver `fundirElBorde` y `MundoVecino`.
   */
  constructor(
    scenario: Scenario,
    fecha: Date = new Date(),
    deFuera?: (x: number, z: number) => number | null,
  ) {
    this.scenario = scenario;
    this.fecha = fecha;
    this.resolution = scenario.segments + 1;
    this.step = scenario.size / scenario.segments;
    this.half = scenario.size / 2;
    this.lagos = scenario.lagos?.length ? new AguaDeLosLagos(scenario.lagos) : null;
    this.lagunas = scenario.lagunas?.length ? new AguaDeLasLagunas(scenario.lagunas) : null;

    this.heights = buildHeightfield(scenario);

    if (scenario.aerodrome) {
      // Se aplana primero y **se mide después**. La cota del aeródromo es la
      // de su punto de referencia, y una pista con pendiente no está a esa
      // cota en ningún punto salvo por casualidad: la de Asunción cae trece
      // metros, así que el avión aparecía seis metros en el aire y se caía
      // nada más empezar.
      flattenAerodrome(this.heights, scenario, scenario.aerodrome);
      this.runwayElevationBase = this.sampleHeight(
        scenario.runway.x,
        scenario.runway.z,
      );
      /*
       * Y los dos umbrales en coordenadas de mundo, para poder decir la cota
       * del asfalto **en cada punto** y no solo en el centro. Ver
       * `cotaDeLaPista`. En el fichero la Y apunta al norte y aquí el norte es
       * la Z negativa, de ahí el cambio de signo.
       */
      const pista = scenario.aerodrome.runways[0];
      const dos = pista
        ? Object.values(pista.thresholds).filter(
            (u): u is NonNullable<typeof u> =>
              u !== null && u.xy !== null && u.elevM !== null,
          )
        : [];
      if (dos.length >= 2) {
        const [a, b] = dos as [
          NonNullable<(typeof dos)[0]>,
          NonNullable<(typeof dos)[0]>,
        ];
        const ax = a.xy![0];
        const az = -a.xy![1];
        const dx = b.xy![0] - ax;
        const dz = -b.xy![1] - az;
        this.umbralesDePista = {
          ax,
          az,
          dx,
          dz,
          largo2: dx * dx + dz * dz || 1,
          nudos: nudosDelPerfil(a, b),
        };
      }
    } else {
      this.runwayElevationBase = this.sampleHeight(
        scenario.runway.x,
        scenario.runway.z,
      );
      flattenRunway(this.heights, scenario, this.runwayElevation);
    }

    // Y el borde, con el mapa de fuera, antes de mallar nada. Ver `fundirElBorde`.
    this.fundirElBorde(deFuera);

    // El horizonte primero: va detrás de todo y así el mapa fino lo tapa.
    const horizonte = this.buildFarMesh();
    if (horizonte) this.group.add(horizonte);
    this.group.add(this.buildTerrainMesh());
    this.group.add(this.buildWater());
    // Y en la isla inventada, la espuma de la orilla, que no trae ninguna
    // fotografía. Ver `world/rompiente.ts`.
    const isla = scenario.isla;
    if (isla)
      this.group.add(
        crearRompiente({
          heights: this.heights,
          resolution: this.resolution,
          step: this.step,
          half: this.half,
          nivel: scenario.waterLevel,
          viento: (x, z) => ladoDelViento(isla, x, z),
          ruido: new ValueNoise2D(scenario.seed ^ 0x5ea),
        }),
      );
    // Y cada lago, a su cota. Ver `world/lagos.ts`.
    if (scenario.aerodrome)
      for (const lago of scenario.lagos ?? [])
        this.group.add(crearLago(lago, (lat, lon) => this.aMetros(lat, lon), scenario.water));
    // Y las lagunas del mapa fino, todas en una malla. Ver `world/lagunas.ts`.
    if (scenario.lagunas?.length) this.group.add(crearLagunas(scenario.lagunas, scenario.water));
    // Con aeródromo real no se dibuja la pista de juguete: la pone él.
    if (scenario.aerodrome) {
      this.group.add(
        createAerodrome(
          scenario.aerodrome,
          this.runwayElevation,
          {
            de: scenario.meteo?.vientoDe ?? null,
            kt: scenario.meteo?.vientoKt ?? 0,
          },
        ),
      );
    } else {
      this.group.add(this.buildRunway());
    }
  }

  /**
   * **El borde del mapa fino, fundido con el mapa de fuera.**
   *
   * Pasado el borde del mapa fino, lo que se pisa y lo que se dibuja es el
   * mapa de fuera —el del horizonte, a trescientos metros por muestra—, y los
   * dos no dicen lo mismo en una ladera: una muestra de trescientos metros
   * yerra decenas. Al cruzar el borde, el suelo saltaba. Medido con
   * `scripts/ver-costura.mjs`, solo sobre tierra: 141,5 m en cuatro metros en
   * La Palma, 139,4 en Los Rodeos, 49,3 en El Hierro, 37 en Tenerife Sur, 35,9
   * en Asunción y 29,2 en Yvytu Rape. En el dibujo era un cantil a lo largo
   * del borde —o una rendija bajo el borde del fino, por la que se veía lo de
   * detrás—, y en el suelo un escalón contra el que se choca.
   *
   * Así que en la franja de `FRANJA_DEL_BORDE` por dentro del borde, cada
   * nudo pasa del fino al de fuera con un paso suave: entero el fino a dos
   * kilómetros del borde, entero el de fuera en el borde, y con la pendiente
   * del de fuera al cruzarlo, que el paso es llano en sus dos puntas. Se
   * escribe en el mapa de alturas antes de mallar, así que la malla, el agua y
   * `sampleHeight` lo leen igual: **lo que se pisa es lo que se dibuja**, a
   * los dos lados de la costura. El mapa fino solo es más fino dentro; en la
   * franja manda poco a poco lo que se ve fuera.
   *
   * Lo de fuera es el horizonte propio, o `deFuera` si se da: el de la isla
   * vecina no trae horizonte —ver `sinHorizonte`— y lo que hay pasado su
   * borde es el de casa.
   *
   * Cuesta una pasada por la franja al cargar, una vez.
   */
  private fundirElBorde(deFuera?: (x: number, z: number) => number | null): void {
    if (!deFuera && !this.scenario.relieveLejano) return;
    const fuera = deFuera ?? ((x: number, z: number) => this.cotaDelHorizonte(x, z));
    const { resolution, step, half, heights } = this;
    const franja = this.franjaDelBorde;
    for (let fila = 0; fila < resolution; fila++) {
      const z = -half + fila * step;
      for (let col = 0; col < resolution; col++) {
        const x = -half + col * step;
        const borde = half - Math.max(Math.abs(x), Math.abs(z));
        if (borde >= franja) continue;
        const h = fuera(x, z);
        if (h === null) continue;
        const s = Math.max(0, borde / franja);
        const i = fila * resolution + col;
        heights[i] = h + (heights[i]! - h) * s * s * (3 - 2 * s);
      }
    }
  }

  /** La franja que funde `fundirElBorde`, m: la de siempre, o media mitad en un mapa pequeño. */
  private get franjaDelBorde(): number {
    return Math.min(FRANJA_DEL_BORDE, this.half / 2);
  }

  /**
   * **El primer nudo, contado desde el borde, que `fundirElBorde` no toca
   * nunca**, con uno de margen para que un redondeo en la cuenta de la
   * distancia al borde no lo meta en la franja. Ver `rejillaDelPavimento`.
   */
  private get nudosDeLaFranja(): number {
    return Math.floor(this.franjaDelBorde / this.step) + 1;
  }

  /**
   * Reescribe el mapa de alturas con lo que diga otra fuente. De una pasada.
   *
   * Existe porque **nuestro aeropuerto es una meseta y el de verdad no lo es.**
   * `flattenAerodrome` aplana el recinto entero a una cota para que la pista de
   * polígonos quede plana, y eso está bien cuando el suelo lo dibujamos
   * nosotros. Con la fotogrametría debajo, un desfase constante casa los dos
   * suelos en el centro de la pista y **entierra el avión cinco metros y medio
   * en la plataforma** — o lo va hundiendo y sacando según rueda, que fue como
   * se describió: «convertido mi avioneta en un topo».
   *
   * Así que se le pregunta a la foto nodo a nodo y se escribe. A partir de ahí
   * el suelo con el que choca el avión y el que se ve **son el mismo**, no dos
   * que se parecen, y no hay desfase que mantener.
   *
   * **De una pasada y no a plazos.** La primera versión repartía los rayos
   * entre fotogramas para no congelar nada, y sencillamente no llegaba a
   * terminar: el avión seguía diecinueve metros bajo tierra y no había forma de
   * ver por qué. Nueve mil rayos de golpe son medio segundo de tirón al empezar
   * —una vez, con el juego recién abierto— y funcionan. Lo elegante puede
   * esperar a que lo correcto esté hecho.
   *
   * Devuelve cuántos nodos se han escrito, que es lo único que dice si ha hecho
   * algo.
   */
  moldearDesde(
    cota: (x: number, z: number) => number | null,
    centro: readonly [number, number],
    lado: number,
  ): number {
    const { resolution, step, half } = this;
    const desde = (v: number): number =>
      Math.max(0, Math.floor((v - lado / 2 + half) / step));
    const hasta = (v: number): number =>
      Math.min(resolution - 1, Math.ceil((v + lado / 2 + half) / step));

    this.pavimento = null;
    let escritos = 0;
    for (let fila = desde(centro[1]); fila <= hasta(centro[1]); fila++) {
      for (let col = desde(centro[0]); col <= hasta(centro[0]); col++) {
        const y = cota(-half + col * step, -half + fila * step);
        if (y === null) continue;
        this.heights[fila * resolution + col] = y;
        escritos++;
      }
    }
    return escritos;
  }

  /**
   * Sube o baja el mapa de alturas entero.
   *
   * Fuera del trozo que se moldea con rayos, nuestro terreno de Copernicus
   * **tiene la forma bien y el datum mal**: es la misma ladera, cuarenta y ocho
   * metros más abajo. Sumarle el desfase medido la pone donde va, y con eso el
   * mundo entero casa con la fotografía en vez de solo los seis kilómetros de
   * alrededor del aeropuerto — que era una isla correcta dentro de un mapa
   * desplazado, con su escalón en el borde.
   *
   * Cuesta una pasada sin un solo rayo, así que sale gratis.
   */
  subirTodo(metros: number): void {
    this.pavimento = null;
    for (let i = 0; i < this.heights.length; i++) this.heights[i]! += metros;
    this.runwayElevationMovida += metros;
  }

  /**
   * Quita del suelo lo que no es suelo: aviones, hangares, terminal, árboles.
   *
   * Copiar las alturas de la fotogrametría trae **todo** lo que hay ahí, y en un
   * aeropuerto hay bastante: el rayo que cae sobre la terminal devuelve la
   * altura del tejado, y el suelo con el que choca el avión acaba con un
   * chichón de veinte metros en mitad de la plataforma. Rodando cerca de la
   * terminal, el avión se le sube encima.
   *
   * Se arregla con la cuenta de siempre: un nudo que está mucho más alto que
   * **la mediana de sus ocho vecinos** no es terreno, es un bulto. Se le pone la
   * mediana y ya está. La mediana y no la media, porque un edificio grande
   * arrastra la media y no arrastra la mediana.
   *
   * Lo que sobrevive es lo que debe: una ladera de verdad sube poco a poco y
   * cada nudo se parece a sus vecinos, así que ninguna montaña se aplana.
   */
  /**
   * Suaviza el relieve copiado de la fotografía: una media de nueve nudos.
   *
   * `alisarPicos` quita lo que **sobresale** —una terminal, un hangar, un avión
   * aparcado— comparando cada nudo con la mediana de sus vecinos. No quita lo
   * otro: los **escalones**. Copiar una superficie fotogramétrica sobre una
   * rejilla de cincuenta y siete metros deja saltos de uno o dos metros entre
   * nudo y nudo, y un salto de dos metros a treinta por hora es una rampa: el
   * avión sale despedido, el juego lo da por volando y grita «¡el suelo!».
   *
   * Se vio midiendo. Rodando quince segundos en Tenerife Norte, el avión pasaba
   * **trescientos treinta y uno de novecientos fotogramas en el aire** sin que
   * nadie hubiera tocado el mando de subir. En Asunción, que es llano, cero.
   *
   * Una pasada de media a nueve no toca la forma del terreno —una montaña
   * sigue siendo una montaña, porque sus nudos ya se parecen entre sí— y se
   * lleva por delante justo lo que sobra.
   */
  suavizar(centro: readonly [number, number], lado: number, pasadas = 1): void {
    this.pavimento = null;
    const { resolution, step, half, heights } = this;
    const desde = (v: number): number =>
      Math.max(1, Math.floor((v - lado / 2 + half) / step));
    const hasta = (v: number): number =>
      Math.min(resolution - 2, Math.ceil((v + lado / 2 + half) / step));
    const c0 = desde(centro[0]);
    const c1 = hasta(centro[0]);
    const f0 = desde(centro[1]);
    const f1 = hasta(centro[1]);

    for (let p = 0; p < pasadas; p++) {
      // Se lee de una copia: suavizar sobre el mismo array arrastra el
      // resultado en la dirección del recorrido y deja el terreno peinado.
      const antes = heights.slice();
      for (let f = f0; f <= f1; f++) {
        for (let c = c0; c <= c1; c++) {
          let suma = 0;
          for (let df = -1; df <= 1; df++) {
            for (let dc = -1; dc <= 1; dc++)
              suma += antes[(f + df) * resolution + (c + dc)]!;
          }
          heights[f * resolution + c] = suma / 9;
        }
      }
    }
  }

  alisarPicos(
    centro: readonly [number, number],
    lado: number,
    umbral: number,
  ): number {
    this.pavimento = null;
    const { resolution, step, half, heights } = this;
    const desde = (v: number): number =>
      Math.max(1, Math.floor((v - lado / 2 + half) / step));
    const hasta = (v: number): number =>
      Math.min(resolution - 2, Math.ceil((v + lado / 2 + half) / step));

    // Sobre una copia: si se lee de lo que ya se está escribiendo, un edificio
    // se va corriendo hacia un lado nudo a nudo.
    const antes = Float32Array.from(heights);
    const vecinos: number[] = [];
    let quitados = 0;

    for (let fila = desde(centro[1]); fila <= hasta(centro[1]); fila++) {
      for (let col = desde(centro[0]); col <= hasta(centro[0]); col++) {
        vecinos.length = 0;
        for (let df = -1; df <= 1; df++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (df === 0 && dc === 0) continue;
            vecinos.push(antes[(fila + df) * resolution + (col + dc)]!);
          }
        }
        vecinos.sort((a, b) => a - b);
        const mediana = (vecinos[3]! + vecinos[4]!) / 2;
        const i = fila * resolution + col;
        if (antes[i]! - mediana > umbral) {
          heights[i] = mediana;
          quitados++;
        }
      }
    }
    return quitados;
  }

  /**
   * Vuelve a dibujar el aeródromo con otro tiempo.
   *
   * Lo único que cambia es la manga, que apunta a donde va el viento. Podría
   * moverse la malla existente, pero la manga está fundida con el poste y con
   * el resto del aeródromo en una sola geometría —para no gastar llamadas de
   * dibujo— y separarla costaría más de lo que cuesta rehacerlo entero: son mil
   * triángulos y pasa una vez, cuando alguien toca el viento.
   *
   * El relieve **no** se toca: lo aplanado del aeródromo no depende de por
   * dónde se despegue.
   */
  /**
   * Vuelve a asentar el aeródromo en el mapa de alturas, subido `alzado`.
   *
   * **Es lo que pone de acuerdo lo que se ve con lo que se pisa.** Al llegar la
   * fotografía, el terreno del aeródromo pasa a copiarse de ella, y la copia se
   * hace sobre una rejilla de cincuenta y siete metros: entre nudo y nudo
   * interpola una recta donde la foto tiene su superficie de verdad. Las dos se
   * cruzan, y en los cruces pasa todo lo que se vio jugando — el avión se hunde
   * en el asfalto, la pista de la foto y la nuestra se mezclan a trozos, la
   * pintura se borra a lo lejos y, al rodar, el juego cree que estás en el aire
   * y grita «¡el suelo, subí!».
   *
   * Con esto el aeródromo vuelve a ser **una sola superficie lisa**, la que
   * sale de los umbrales de OpenStreetMap, y la fotografía se queda debajo.
   * Quien elige el `alzado` mide cuánto hay que subirla para que se quede
   * debajo **en todas partes**, no de media.
   */
  reasentarAerodromo(
    escenario: Scenario,
    alzado: number,
    perfil: ((t: number) => number) | null = null,
  ): void {
    if (!escenario.aerodrome) return;
    this.pavimento = null;
    flattenAerodrome(
      this.heights,
      escenario,
      escenario.aerodrome,
      alzado,
      perfil,
    );
  }

  rehacerAerodromo(escenario: Scenario): void {
    if (!escenario.aerodrome) return;
    this.pavimento = null;
    const viejo = this.group.getObjectByName(
      `aerodromo:${escenario.aerodrome.id}`,
    );
    if (viejo) {
      viejo.traverse((o) => {
        if (o instanceof Mesh) {
          o.geometry.dispose();
          const m = o.material;
          if (Array.isArray(m)) m.forEach((x) => x.dispose());
          else m.dispose();
        }
      });
      this.group.remove(viejo);
    }
    this.group.add(
      createAerodrome(
        escenario.aerodrome,
        this.runwayElevation,
        {
          de: escenario.meteo?.vientoDe ?? null,
          kt: escenario.meteo?.vientoKt ?? 0,
        },
        // Lo que haya subido el mundo al llegar la fotografía. Sin esto, el
        // aeródromo se reconstruye en el datum viejo y queda enterrado.
        this.runwayElevationMovida,
        /*
         * **Y sobre el mapa de alturas, que es lo que se pisa.**
         *
         * Hubo un intento de construirlo siguiendo la fotografía punto a punto.
         * Es más exacto respecto a la foto y es peor: la física lee el mapa de
         * alturas, así que el asfalto que se ve y el que se pisa dejaban de ser
         * el mismo y el avión se hundía. Ahora el mapa de alturas del aeródromo
         * se reasienta liso —ver `reasentarAerodromo`— y el pavimento se apoya
         * en él. Una superficie, no dos.
         */
        (p) => this.sampleHeight(p[0], -p[1]),
      ),
    );
    // Y su hierba pisada, pintada como el suelo. Ver `pintarLoPisado`.
    this.pintarLoPisado();
  }

  /**
   * Cota del terreno en unas coordenadas de mundo, con interpolación
   * bilineal. La llama el modelo de vuelo en cada subpaso —240 veces por
   * segundo— así que no reserva memoria ni hace nada caro.
   */
  /**
   * De dónde sale el suelo **fuera del escenario**, si hay quien lo sepa.
   *
   * El mapa de alturas cubre dieciocho o veintidós kilómetros y fuera devuelve
   * el borde repetido, que es un suelo invisible y plano. Con el mundo
   * fotorrealista puesto se puede volar mucho más lejos —Gran Canaria está a
   * setenta kilómetros— y verlo perfectamente mientras se choca contra una
   * llanura que no existe.
   */
  private sueloLejano: ((x: number, z: number) => number | null) | null = null;

  /** Dónde hay agua de lago, y a qué cota. Ver `world/lagos.ts`. */
  private readonly lagos: AguaDeLosLagos | null;

  /** Y de laguna, en el mapa fino. Ver `world/lagunas.ts`. */
  private readonly lagunas: AguaDeLasLagunas | null;

  /**
   * **De metros de este mundo a grados, y de vuelta**, con la proyección con
   * la que se sacaron sus mapas: el coseno del origen, fijo. Ver
   * `copernicus-a-relieve.mjs`. Con otra, los parches y los lagos caerían
   * unos metros al lado de su foto.
   */
  private aGrados(x: number, z: number): { lat: number; lon: number } {
    const o = this.scenario.aerodrome?.origin ?? { lat: 0, lon: 0 };
    return {
      lat: o.lat + (-z * 180) / (RADIO_DE_LOS_MAPAS * Math.PI),
      lon: o.lon + (x * 180) / (RADIO_DE_LOS_MAPAS * Math.PI * Math.cos((o.lat * Math.PI) / 180)),
    };
  }

  private aMetros(lat: number, lon: number): { x: number; z: number } {
    const o = this.scenario.aerodrome?.origin ?? { lat: 0, lon: 0 };
    return {
      x: ((lon - o.lon) * RADIO_DE_LOS_MAPAS * Math.PI * Math.cos((o.lat * Math.PI) / 180)) / 180,
      z: -((lat - o.lat) * RADIO_DE_LOS_MAPAS * Math.PI) / 180,
    };
  }

  /**
   * **El horizonte con sus parches puestos**, o `null` si no hay ninguno.
   * Ver `world/parches-de-relieve.ts`.
   *
   * Se hace una vez y se rehace al recortar el horizonte: dónde caen los
   * vecinos decide qué cuadros se dibujan, y en el borde de lo que no se
   * dibuja el parche se funde con el horizonte.
   */
  private horizonteRefinado(): HorizonteRefinado | null {
    if (this.refinado !== undefined) return this.refinado;
    const lejos = this.scenario.relieveLejano;
    const parches = this.scenario.parches;
    if (!lejos || !parches?.length || !this.scenario.aerodrome) return (this.refinado = null);
    const n = lejos.resolucion;
    const tamano = this.scenario.size * vecesLejosDe(this.scenario);
    const paso = tamano / (n - 1);
    const mitad = tamano / 2;
    const alturas = this.cotasLejanas(lejos);
    // Lo mismo que dibuja `buildFarMesh`, sin mirar en qué mitad del anillo.
    const casa = this.half - paso;
    const hundido = this.scenario.waterLevel - HUNDIDO_LEJOS;
    const cota = (f: number, c: number): number => alturas[clampInt(f, 0, n - 1) * n + clampInt(c, 0, n - 1)]!;
    this.refinado = refinarElHorizonte(
      {
        lado: n,
        paso,
        mitad,
        cota,
        dibujable: (f, c) => {
          /*
           * **El mar abierto no se dibuja, salvo que un parche tenga tierra en él.**
           * A trescientos metros por muestra, Punta de Teno cae entera en cuadros
           * de mar, y lo que el horizonte no dibuja no se refina: el faro se
           * quedaba en el agua con el parche que lo tiene puesto. Ver
           * `tierraDelParche`.
           */
          if (
            cota(f, c) <= hundido &&
            cota(f + 1, c) <= hundido &&
            cota(f, c + 1) <= hundido &&
            cota(f + 1, c + 1) <= hundido &&
            !this.tierraDeParcheEn(f, c, paso, mitad)
          )
            return false;
          const cx = -mitad + (c + 0.5) * paso;
          const cz = -mitad + (f + 0.5) * paso;
          if (Math.abs(cx) < casa && Math.abs(cz) < casa) return false;
          // Y lo mismo sobre el mapa fino de cada vecino.
          return !this.enUnHueco(cx, cz, paso);
        },
      },
      parches,
      (x, z) => this.aGrados(x, z),
      (lat, lon) => this.aMetros(lat, lon),
      (h, lat, lon) => {
        // El fondo de los lagos, hundido como en el resto del horizonte.
        const lago = this.lagos?.cotaEn(lat, lon) ?? null;
        if (lago !== null) return Math.min(h, this.fondoDelLago(lago));
        /*
         * **Y el río de casa, también.** El relieve mide la lámina del río
         * como suelo: bajo Itaipú, el Paraná va a 102-105 m y el agua de
         * Guaraní a 105, y dos superficies a tres metros se turnan de lejos.
         * Lo que queda a la cota del agua de casa o por debajo, tierra
         * adentro, se hunde como el mar del horizonte, y el agua lo tapa.
         * Ver `sobreElAguaRefinado`.
         */
        const nivel = this.scenario.waterLevel;
        if (nivel >= NIVEL_DE_TIERRA_ADENTRO && h <= nivel + 1 && h >= nivel - HUNDIDO_DEL_RIO)
          return nivel - HUNDIDO_DEL_RIO;
        return h;
      },
    );
    return this.refinado;
  }

  /**
   * **Si algún parche tiene tierra en el cuadro (f, c) del horizonte.** Ver
   * `tierraDelParche` y `horizonteRefinado`.
   */
  private tierraDeParcheEn(f: number, c: number, paso: number, mitad: number): boolean {
    const parches = this.scenario.parches;
    if (!parches?.length) return false;
    // La esquina del noroeste y la del sureste: la Z del mundo crece hacia el sur.
    const no = this.aGrados(-mitad + c * paso, -mitad + f * paso);
    const se = this.aGrados(-mitad + (c + 1) * paso, -mitad + (f + 1) * paso);
    return parches.some((p) => tierraDelParche(p, se.lat, no.lat, no.lon, se.lon, this.scenario.waterLevel));
  }

  /**
   * **El agua de casa sobre un parche**, para el mapa de orillas: cuánto
   * queda sobre el agua lo más bajo de los cuatro cuadros de alrededor de un
   * nudo del horizonte, si los cuatro van refinados; `null` si no.
   *
   * El mapa de orillas va nudo a nudo del horizonte —uno cada kilómetro y
   * setecientos en Guaraní—, y un cañón de quinientos metros no cabe en él:
   * decía «tierra» a medio río y el agua se cortaba en una raya recta. Así
   * que donde hay parche dice «agua» en todo cuadro que tenga río —hundido,
   * ver `horizonteRefinado`— y el fondo de profundidad hace la orilla, que
   * con el río diez metros por debajo de la lámina ya no empata.
   */
  private sobreElAguaRefinado(fila: number, col: number): number | null {
    const r = this.horizonteRefinado();
    if (!r) return null;
    for (const p of r.parches) {
      if (
        !p.refinado(fila - 1, col - 1) ||
        !p.refinado(fila - 1, col) ||
        !p.refinado(fila, col - 1) ||
        !p.refinado(fila, col)
      )
        continue;
      const i0 = (fila - 1 - p.f0) * p.s;
      const j0 = (col - 1 - p.c0) * p.s;
      let bajo = Infinity;
      for (let i = i0; i <= i0 + 2 * p.s; i++)
        for (let j = j0; j <= j0 + 2 * p.s; j++) {
          const h = p.alturas[i * p.columnas + j]!;
          if (h < bajo) bajo = h;
        }
      return bajo - this.scenario.waterLevel;
    }
    return null;
  }

  /**
   * A qué cota se dibuja el fondo de un lago que está a `lago` metros.
   *
   * `HUNDIDO_LAGO` por debajo, **pero no por debajo del agua de casa** si el
   * lago está por encima de ella: el Ypacaraí está a 63 y el río de Asunción
   * a 56, y un fondo a 48 sería un hueco por debajo de la lámina de casa,
   * que se pintaría debajo del lago. Seis metros bastan para que el agua y
   * el fondo no empaten de lejos.
   */
  private fondoDelLago(lago: number): number {
    const nivel = this.scenario.waterLevel;
    return lago > nivel ? Math.max(lago - HUNDIDO_LAGO, nivel + 1) : lago - HUNDIDO_LAGO;
  }

  /** Ver `horizonteRefinado`; `undefined` es «sin hacer todavía». */
  private refinado: HorizonteRefinado | null | undefined = undefined;

  /**
   * Los trozos del horizonte que no se mallan porque otro mapa fino los cubre.
   *
   * El anillo del horizonte ya se recortaba sobre el mapa fino **de casa** —
   * dos superficies a la misma cota se pelean por el fondo de profundidad—,
   * pero no sobre el del vecino, y desde que se vuela a otra isla el vecino
   * trae el suyo. Resultado: encima del aeropuerto de destino hay la malla
   * detallada del aeródromo **y, pisándola, un cuadro de trescientos metros
   * de lado** a la cota media de la zona. Donde ese cuadro queda por encima
   * del asfalto aplanado, se traga lo que haya: el avión, el coche del sígame
   * y al señalero.
   *
   * Contado jugando, dos veces y en dos islas, las dos siendo destino: «el
   * avión está metido en una duna, el coche no se ve, ese ya quedó enterrado
   * del todo», «el señor que me señala está enterrado bajo la arena», «las
   * dunas de Tenerife Sur».
   *
   * Y no era arena: era el horizonte por encima del aeropuerto.
   */
  private huecosDelHorizonte: readonly {
    readonly x: number;
    readonly z: number;
    readonly medio: number;
    /** El nivel del agua de ese mundo, m. Ver «el agua de cada campo». */
    readonly nivel?: number;
  }[] = [];

  /**
   * Recorta el horizonte donde otro mapa fino se hace cargo, y lo rehace.
   *
   * Se llama después de montar los vecinos, que es cuando se sabe dónde caen.
   * Rehacer el anillo cuesta una vez al cargar y **quita** triángulos, así
   * que no se paga nada por esto: se cobra.
   */
  /**
   * Parte el anillo del horizonte en dos para que cada trozo lleve su foto.
   *
   * La de en medio cubre cincuenta y cuatro kilómetros a diecisiete metros
   * por píxel; la del horizonte, el mundo entero a ciento treinta y cuatro.
   * Entre el borde del mapa fino —nueve kilómetros— y el del mundo había un
   * salto de ocho a uno en detalle, y es justo la franja por la que se vuela:
   * «¿dónde están los paisajes?».
   *
   * Se llama antes de ponerles la foto, y devuelve si de verdad se partió:
   * sin foto de en medio no se parte nada.
   */
  partirElHorizonte(medio: number): boolean {
    if (!this.scenario.relieveLejano || medio <= 0) return false;
    const viejo = this.group.getObjectByName("horizonte") as Mesh | undefined;
    if (!viejo) return false;
    this.group.remove(viejo);
    viejo.geometry.dispose();
    this.medioDelHorizonte = medio;
    for (const dentro of [true, false]) {
      const m = this.buildFarMesh({ medio, dentro });
      if (m) this.group.add(m);
    }
    return true;
  }

  /** Hasta dónde llega la foto de en medio, si la hay. Ver `partirElHorizonte`. */
  private medioDelHorizonte = 0;

  /** Las cotas que dibuja el horizonte. Ver `cotasLejanas`. */
  private cotasDelHorizonte: Float32Array | null = null;

  /**
   * **Las cotas que dibuja el horizonte**, nudo a nudo: las del mapa lejano,
   * con el mar hundido —ver `buildFarMesh`— y la costa a medio camino.
   *
   * Hechas una vez y no en cada pregunta: el horizonte se rehace dos o tres
   * veces al cargar —entero, partido y recortado sobre los vecinos— y en
   * cada una se preguntaba varias veces por cada nudo si era mar. Con el
   * millón de nudos de los mapas de trescientos metros, eso era lo que se
   * notaba al arrancar. Y de aquí las lee también el agua, para que su
   * orilla sea la de la malla: ver `mapasDeOrillas`.
   *
   * ## La costa, a medio camino entre la muestra de tierra y la de mar
   *
   * Hundir el mar treinta metros pone la orilla —la raya en la que la malla
   * cruza el agua— donde caiga entre las dos muestras, y eso depende de lo
   * alta que sea la de tierra. Con una playa a cinco metros, la orilla se
   * queda pegada a la tierra; con un acantilado de trescientos, como el norte
   * de La Palma o Jandía, se va al noventa por ciento del camino hacia la
   * muestra de mar, o sea casi un cuadro entero mar adentro. Cada cuadro de
   * costa con su esquina en lo alto del acantilado era una cuña de tierra que
   * salía al mar, y como encima va la foto, que ahí es mar, salía oscura: los
   * dientes oscuros a lo largo de la costa, que se vieron en las capturas del
   * relieve lejano de La Palma y de Fuerteventura.
   *
   * Dónde está la costa de verdad entre dos muestras de trescientos metros no
   * lo sabe el mapa, pero más allá de la mitad del camino no hay por qué
   * ponerla. Así que el mar que linda con tierra se hunde tanto como sube la
   * tierra de al lado —la más alta—, si es más que los treinta de siempre: en
   * un acantilado la orilla cae a mitad de camino, y en una playa se queda
   * donde estaba, del lado de la tierra. Lo hundido no se ve, que el agua lo
   * tapa.
   */
  private cotasLejanas(lejos: {
    readonly datos: Int16Array;
    readonly resolucion: number;
  }): Float32Array {
    if (this.cotasDelHorizonte) return this.cotasDelHorizonte;
    const nivel = this.scenario.waterLevel;
    const hundido = nivel - HUNDIDO_LEJOS;
    const datos = lejos.datos;
    const n = lejos.resolucion;
    const alturas = Float32Array.from(datos, (h) =>
      esAguaDeCasa(h, nivel) ? hundido : h,
    );
    for (let f = 0; f < n; f++)
      for (let c = 0; c < n; c++) {
        const i = f * n + c;
        if (alturas[i] !== hundido) continue;
        let tierra = nivel;
        for (let df = -1; df <= 1; df++)
          for (let dc = -1; dc <= 1; dc++) {
            const ff = f + df;
            const cc = c + dc;
            if (ff < 0 || cc < 0 || ff >= n || cc >= n) continue;
            const h = datos[ff * n + cc]!;
            if (h > tierra) tierra = h;
          }
        alturas[i] = Math.min(hundido, nivel - (tierra - nivel));
      }
    /*
     * **Y el fondo de cada lago, hundido**, por lo mismo que el mar: el
     * relieve mide la lámina como suelo, y el agua del lago va a esa misma
     * cota. Ver `world/lagos.ts`.
     */
    if (this.lagos) {
      const tamano = this.scenario.size * vecesLejosDe(this.scenario);
      const paso = tamano / (n - 1);
      for (let f = 0; f < n; f++)
        for (let c = 0; c < n; c++) {
          const { lat, lon } = this.aGrados(-tamano / 2 + c * paso, -tamano / 2 + f * paso);
          const lago = this.lagos.cotaEn(lat, lon);
          if (lago !== null) alturas[f * n + c] = Math.min(alturas[f * n + c]!, this.fondoDelLago(lago));
        }
    }
    this.cotasDelHorizonte = alturas;
    return alturas;
  }

  recortarElHorizonte(
    huecos: readonly { x: number; z: number; medio: number; nivel?: number }[],
  ): void {
    if (!huecos.length || !this.scenario.relieveLejano) return;
    this.huecosDelHorizonte = huecos;
    // Los parches, otra vez: ver `horizonteRefinado`.
    this.refinado = undefined;
    /*
     * Y se rehace **como estuviera**: entero si no hay foto de en medio, y
     * partido en dos si la hay. Rehacer solo la de fuera dejaría la de dentro
     * con el agujero sin recortar, que es el fallo que esto viene a arreglar.
     */
    const partido = this.medioDelHorizonte > 0;
    for (const nombre of ["horizonte", "horizonte-medio"]) {
      const viejo = this.group.getObjectByName(nombre);
      if (!viejo) continue;
      this.group.remove(viejo);
      (viejo as Mesh).geometry?.dispose();
    }
    const trozos = partido
      ? [
          { medio: this.medioDelHorizonte, dentro: true },
          { medio: this.medioDelHorizonte, dentro: false },
        ]
      : [null];
    for (const t of trozos) {
      const nuevo = this.buildFarMesh(t);
      // Detrás de todo: el mapa fino lo tapa por delante.
      if (nuevo) this.group.add(nuevo);
    }
    // Y el agua deja de mirar el mapa sobre las islas vecinas.
    this.vestirElAgua();
  }

  /**
   * Si un cuadro del horizonte cae dentro de un mapa fino ajeno.
   *
   * Con el mismo margen que el de casa —un paso menos por cada lado—: así el
   * cuadro del borde se queda y no hay ranura entre las dos superficies.
   */
  private enUnHueco(cx: number, cz: number, paso: number): boolean {
    for (const h of this.huecosDelHorizonte) {
      const dentro = h.medio - paso;
      if (dentro <= 0) continue;
      if (Math.abs(cx - h.x) < dentro && Math.abs(cz - h.z) < dentro)
        return true;
    }
    return false;
  }

  /**
   * La cota que dice el mapa del horizonte, o `null` si no hay mapa o si el
   * punto tampoco cabe en él.
   *
   * Interpola como la malla que lo dibuja, en sus dos triángulos: un escalón
   * de trescientos metros entre muestras se nota volando aunque no se vea, y
   * uno entre lo que se pisa y lo que se ve, posado. Ver
   * `cotaDelHorizonteSinLagos`.
   */
  private cotaDelHorizonte(x: number, z: number): number | null {
    const h = this.cotaDelHorizonteSinLagos(x, z);
    if (h === null || !this.lagos) return h;
    /*
     * Sobre un lago, la lámina: el fondo del parche va hundido para el
     * dibujo, y lo que se pisa —o lo que se mide para el plano— es el agua.
     */
    const { lat, lon } = this.aGrados(x, z);
    const lago = this.lagos.cotaParaPisar(lat, lon);
    return lago === null ? h : Math.max(h, lago);
  }

  private cotaDelHorizonteSinLagos(x: number, z: number): number | null {
    const lejos = this.scenario.relieveLejano;
    if (!lejos) return null;
    // Donde hay un parche, el parche. Ver `world/parches-de-relieve.ts`.
    const fino = this.horizonteRefinado()?.cota(x, z) ?? null;
    if (fino !== null) return fino;
    const lado = this.scenario.size * vecesLejosDe(this.scenario);
    const mitad = lado / 2;
    if (Math.abs(x) > mitad || Math.abs(z) > mitad) return null;

    const paso = lado / (lejos.resolucion - 1);
    const gx = (x + mitad) / paso;
    const gz = (z + mitad) / paso;
    const max = lejos.resolucion - 1;
    const x0 = clampInt(Math.floor(gx), 0, max);
    const z0 = clampInt(Math.floor(gz), 0, max);
    const tx = clamp01(gx - x0);
    const tz = clamp01(gz - z0);
    /*
     * **Lo que se pisa es lo que se dibuja**: las cotas de la malla —con el
     * mar de la orilla hundido— y repartidas en sus dos triángulos, no a
     * cuatro esquinas. En un cuadro de trescientos metros con mar y
     * acantilado, las dos cuentas se separan metros: en la explanada del
     * puerto de Garachico, donde se posa el Super Puma de la misión de Teno,
     * el suelo de vuelo iba cuatro metros por debajo del dibujado, y el
     * helicóptero —y la gente que bajaba— se posaba enterrado hasta los
     * motores. Ver `enLosDosTriangulos` y `cotasLejanas`.
     */
    const alturas = this.cotasLejanas(lejos);
    const h = (col: number, fila: number): number =>
      alturas[clampInt(fila, 0, max) * lejos.resolucion + clampInt(col, 0, max)] ?? 0;
    return enLosDosTriangulos(h, x0, z0, tx, tz);
  }

  /**
   * **La cota del horizonte** en un punto, o `null` si no hay horizonte o si
   * el punto no cabe en él: lo que se pisa y se dibuja donde no contesta
   * ningún mapa fino. La pide el mapa fino de una isla vecina, que no trae
   * horizonte, para fundir su borde con lo que hay al otro lado. Ver
   * `fundirElBorde`.
   */
  cotaDelHorizonteEn(x: number, z: number): number | null {
    return this.cotaDelHorizonte(x, z);
  }

  ponerSueloLejano(
    fuente: ((x: number, z: number) => number | null) | null,
  ): void {
    this.sueloLejano = fuente;
  }

  sampleHeight(x: number, z: number): number {
    // Fuera del mapa, si hay quien sepa qué hay ahí, se le pregunta. Dentro no
    // se pregunta nunca: esto se llama doscientas cuarenta veces por segundo.
    if (Math.abs(x) > this.half || Math.abs(z) > this.half) {
      if (this.sueloLejano) {
        const fuera = this.sueloLejano(x, z);
        if (fuera !== null) return fuera;
      }
      /*
       * **Y si nadie sabe, lo sabe el mapa del horizonte.**
       *
       * Está ahí desde que el Teide no cabía, se dibuja, y hasta ahora no se
       * pisaba: fuera del mapa fino el suelo era el borde repetido, o sea una
       * meseta invisible a la cota del último nudo. Medido volando de Tenerife
       * Norte a Tenerife Sur: a treinta kilómetros, donde hay mar, el suelo
       * daba **mil cuatrocientos nueve metros**.
       *
       * Con el mapa lejano puesto ahí da lo que hay: cero, que es el mar. Es
       * grueso —trescientos metros por muestra— y da igual, porque el sitio
       * donde un metro importa es el aeropuerto, y de eso se encargan el mapa
       * fino de casa y el del vecino, que contestan antes.
       */
      const horizonte = this.cotaDelHorizonte(x, z);
      if (horizonte !== null) return horizonte;
    }

    const gx = (x + this.half) / this.step;
    const gz = (z + this.half) / this.step;
    const max = this.resolution - 1;

    const x0 = clampInt(Math.floor(gx), 0, max);
    const z0 = clampInt(Math.floor(gz), 0, max);
    const x1 = clampInt(x0 + 1, 0, max);
    const z1 = clampInt(z0 + 1, 0, max);
    const tx = clamp01(gx - x0);
    const tz = clamp01(gz - z0);

    const h00 = this.heights[z0 * this.resolution + x0] ?? 0;
    const h10 = this.heights[z0 * this.resolution + x1] ?? 0;
    const h01 = this.heights[z1 * this.resolution + x0] ?? 0;
    const h11 = this.heights[z1 * this.resolution + x1] ?? 0;

    return lerp(lerp(h00, h10, tx), lerp(h01, h11, tx), tz);
  }

  /**
   * La cota, **o `null` donde nadie la sabe**.
   *
   * `sampleHeight` no puede contestar «no sé»: el avión necesita un suelo en
   * todas partes, y fuera de todo lo que hay devuelve el borde repetido. El
   * plano sí puede, y tiene que poder: pintaba mar donde no sabía, y tierra
   * adentro eso es un océano inventado. Pregunta a los mismos por el mismo
   * orden —el mapa fino, los destinos y el horizonte— y se calla donde los
   * tres se callan.
   */
  cotaConocida(x: number, z: number): number | null {
    if (Math.abs(x) <= this.half && Math.abs(z) <= this.half)
      return this.sampleHeight(x, z);
    const fuera = this.sueloLejano?.(x, z) ?? null;
    if (fuera !== null) return fuera;
    return this.cotaDelHorizonte(x, z);
  }

  /**
   * **Lo que pisa el avión**: el asfalto donde hay asfalto, el terreno donde
   * no, y nunca por debajo del agua, que sirve para flotar.
   *
   * El asfalto no es el terreno. El aeródromo se dibuja `RESALTE` por encima
   * del terreno aplanado —ver `flattenAerodrome`— y el modelo de vuelo
   * apoyaba las ruedas en el terreno: todos los aviones de la flota, en todos
   * los campos, rodaban con el tren treinta y cinco centímetros metido en la
   * pista. Ver `resalteEn`.
   */
  sampleSurface(x: number, z: number): number {
    /*
     * **Y en el campo de llegada, con su agua y no con la de casa.**
     *
     * El nivel del agua es de cada mundo: el Paraná en Ciudad del Este va a
     * ciento cinco metros, y la pista de Asunción está a ochenta y nueve.
     * Con el agua de casa en todas partes, el avión que llegaba a Asunción
     * desde Guaraní se posaba en un agua invisible dieciséis metros por
     * encima de la pista. Quien sabe la cota del vecino sabe también su
     * superficie. Ver `ponerSuperficieLejana`.
     */
    if (Math.abs(x) > this.half || Math.abs(z) > this.half) {
      const fuera = this.superficieLejana?.(x, z);
      if (fuera !== null && fuera !== undefined) return fuera;
    }
    const h = this.sampleHeight(x, z);
    const suelo = h + this.resalteEn(x, z);
    /*
     * Y fuera del mapa fino, a flote solo donde el horizonte pinta agua: ver
     * `esAguaDeCasa`. Dentro, el agua es la de siempre, que ahí el mapa de
     * casa es el que manda —y el del valle, que no es medido, tiene sus ríos
     * tallados bien por debajo de su lámina—.
     */
    const fuera = Math.abs(x) > this.half || Math.abs(z) > this.half;
    const conLamina =
      !fuera || esAguaDeCasa(h, this.scenario.waterLevel)
        ? Math.max(suelo, this.scenario.waterLevel)
        : suelo;
    // Y el agua que se dibuja aparte, a su cota: ver `ponerAguaDibujada`.
    const dibujada = fuera ? null : (this.aguaDibujada?.(x, z) ?? null);
    const conDibujada = dibujada === null ? conLamina : Math.max(conLamina, dibujada);
    // Y la de las lagunas, con la lámina que se ve: ver `world/lagunas.ts`.
    const laguna = fuera ? null : (this.lagunas?.cotaEn(x, z) ?? null);
    return laguna === null ? conDibujada : Math.max(conDibujada, laguna);
  }

  /**
   * **Si lo que hay en este punto es agua**: el mar, el río de casa o un lago.
   *
   * Es la pregunta que le faltaba a `sampleSurface`, que pone el agua a su
   * cota para que el avión no se hunda en el fondo dibujado y con eso la
   * convertía en un suelo más: el avión se posaba en el mar y rodaba por él.
   * Ver `percanceEnElAgua` en `flight/percance.ts`.
   *
   * Contesta con lo mismo que decide la superficie, para que lo que se pisa
   * como agua sea lo que se llama agua:
   *
   * - **El mar y el río**: donde el suelo, con su pavimento, queda por debajo
   *   de la lámina —y fuera del mapa fino, solo donde el horizonte pinta agua,
   *   ver `esAguaDeCasa`—. Así sabe dónde hay agua el mundo: por la cota, y no
   *   por un contorno. Un río que el relieve no talla por debajo de su lámina
   *   no existe para esto.
   * - **Los lagos**: el relieve mide su lámina como suelo, así que la cota no
   *   los distingue, y se pregunta a su contorno. Ver `world/lagos.ts`.
   * - **En el mundo de un vecino**, lo que diga él, con su lámina.
   * - **El agua que se dibuja aparte**, como el tajamar de Yvytu Rape: la
   *   pone quien la dibuja, con su mismo borde. Ver `ponerAguaDibujada`.
   * - **Las lagunas, balsas y embalses del mapa fino**, con el contorno del
   *   que sale su lámina. Ver `world/lagunas.ts`.
   */
  esAgua(x: number, z: number): boolean {
    const fuera = Math.abs(x) > this.half || Math.abs(z) > this.half;
    if (fuera) {
      const lejos = this.aguaLejana?.(x, z);
      if (lejos !== null && lejos !== undefined) return lejos;
    }
    const h = this.sampleHeight(x, z);
    const nivel = this.scenario.waterLevel;
    if ((!fuera || esAguaDeCasa(h, nivel)) && h + this.resalteEn(x, z) < nivel)
      return true;
    if (!fuera && (this.aguaDibujada?.(x, z) ?? null) !== null) return true;
    if (!fuera && (this.lagunas?.cotaEn(x, z) ?? null) !== null) return true;
    if (!this.lagos) return false;
    const { lat, lon } = this.aGrados(x, z);
    return this.lagos.cotaParaPisar(lat, lon) !== null;
  }

  /**
   * **El agua que se dibuja aparte del terreno**, y su cota en cada punto, o
   * `null` donde no la hay.
   *
   * El tajamar de Yvytu Rape lo cava la granja: es una lámina de veinticuatro
   * metros sobre un bajo del potrero, más chica que una muestra del mapa de
   * alturas, así que ni la cota ni un contorno de lago lo distinguen. Se
   * dibujaba y la física no lo sabía: el avión que se posaba en él rodaba por
   * el agua. Ahora quien lo dibuja le dice al terreno dónde está, con el mismo
   * borde con el que lo dibuja —ver `Granja.aguaEn`—, y el terreno lo cuenta
   * como agua en `esAgua` y como suelo a su cota en `sampleSurface`, igual que
   * el mar. Solo dentro del mapa fino, que es donde está la granja de casa; la
   * de un vecino se la dice a su propio terreno.
   */
  private aguaDibujada: ((x: number, z: number) => number | null) | null = null;

  ponerAguaDibujada(fuente: ((x: number, z: number) => number | null) | null): void {
    this.aguaDibujada = fuente;
  }

  /** Quién sabe dónde hay agua fuera del mapa fino. Ver `esAgua`. */
  private aguaLejana: ((x: number, z: number) => boolean | null) | null = null;

  ponerAguaLejana(fuente: ((x: number, z: number) => boolean | null) | null): void {
    this.aguaLejana = fuente;
  }

  /** Quién sabe la superficie fuera del mapa fino. Ver `sampleSurface`. */
  private superficieLejana: ((x: number, z: number) => number | null) | null =
    null;

  ponerSuperficieLejana(
    fuente: ((x: number, z: number) => number | null) | null,
  ): void {
    this.superficieLejana = fuente;
  }

  /**
   * Cuánto sobresale lo dibujado sobre el mapa de alturas en este punto, m:
   * lo que esté el pavimento del aeródromo —`RESALTE`, casi siempre—, lo suyo
   * en la pista de juguete de los escenarios sin aeródromo, y cero en la
   * hierba.
   *
   * Es la mitad que le faltaba a `sampleHeight` para ser el suelo de verdad:
   * `sampleHeight` dice dónde está el terreno, y el terreno bajo una pista no
   * se ve — se ve la pista. Ver `mapa-del-pavimento.ts`.
   *
   * Fuera del mapa fino contesta quien contesta la cota: el aeródromo del
   * vecino, con su propio pavimento. Ver `ponerResalteLejano`.
   */
  resalteEn(x: number, z: number): number {
    if (Math.abs(x) > this.half || Math.abs(z) > this.half)
      return this.resalteLejano?.(x, z) ?? 0;
    if (!this.pavimentoALaVista) return 0;
    const aero = this.scenario.aerodrome;
    if (!aero) return this.resalteDeLaPistaDeJuguete(x, z);
    if (!this.pavimento) {
      const hecha = this.rejillaDelPavimento();
      this.pavimentoHorneado = hecha.horneada;
      this.pavimento = mapaDesdeRejilla(hecha.rejilla);
    }
    return this.pavimento.alzadoEn(x, z);
  }

  /**
   * **La rejilla del pavimento: la horneada, si es de este dibujo, o hecha
   * aquí.** Ver `world/pavimento-horneado.ts` y el ADR 0028.
   *
   * La horneada solo vale si su huella es la de los triángulos que hay
   * dibujados y el mapa de alturas que hay debajo, y si cae entera dentro del
   * mapa fino: fuera, la cota la contesta el vecino o el horizonte, y eso no
   * va en la huella. `viva` la hace aquí siempre: es lo que hornea y lo que
   * compara `scripts/hornear-pavimento.mjs`.
   *
   * **Y el mapa de alturas va en la huella sin la franja del borde.** Desde
   * que el borde se funde con lo de fuera —ver `fundirElBorde`—, esa franja
   * depende de cómo se monte el campo: de salida, con su horizonte; de vecino,
   * con el de casa; y sin nada en las pruebas. Con la franja dentro, la huella
   * de un campo montado de vecino no era nunca la del fichero, y la rejilla se
   * hacía en el navegador sin avisar: lo vio `pavimento-de-los-vecinos.test.ts`
   * en los diecinueve campos. Así que la huella lee solo los nudos que la
   * franja no toca, y la horneada solo vale si cae entera dentro de ellos; el
   * pavimento más apartado queda lejos de la franja en todos los campos —ver
   * `terrain.test.ts`, «el borde del mapa fino»—.
   */
  rejillaDelPavimento(viva = false): {
    rejilla: RejillaDelPavimento | null;
    huella: string;
    horneada: boolean;
    /** Si cae entera en el mapa fino y fuera de la franja del borde, que es cuando se puede hornear. */
    enElMapaFino: boolean;
  } {
    const aero = this.scenario.aerodrome;
    const mallas: Mesh[] = [];
    if (aero)
      this.group
        .getObjectByName(`aerodromo:${aero.id}`)
        ?.traverse((o) => {
          if (o instanceof Mesh && o.name.startsWith("pavimento:"))
            mallas.push(o);
        });
    const { resolution, heights } = this;
    const desde = this.nudosDeLaFranja;
    const lado = Math.max(0, resolution - 2 * desde);
    const dentro = new Float32Array(lado * lado);
    for (let f = 0; f < lado; f++) {
      const i = (desde + f) * resolution + desde;
      dentro.set(heights.subarray(i, i + lado), f * lado);
    }
    const huella = huellaDelPavimento(mallas, [
      dentro,
      desde,
      this.resolution,
      this.step,
      this.half,
    ]);
    // Hasta el último nudo que va en la huella: más allá, la cuenta lee la franja.
    const limite = this.half - desde * this.step;
    const enMapaFino = (r: RejillaDelPavimento | null): boolean =>
      !!r &&
      r.x0 + r.celda / 2 >= -limite &&
      r.z0 + r.celda / 2 >= -limite &&
      r.x0 + (r.nx - 0.5) * r.celda <= limite &&
      r.z0 + (r.nz - 0.5) * r.celda <= limite;
    if (!viva && aero) {
      const horneada = pavimentoHorneado(aero.id, huella);
      if (horneada && enMapaFino(horneada))
        return { rejilla: horneada, huella, horneada: true, enElMapaFino: true };
    }
    const rejilla = rejillaDelPavimento(mallas, (px, pz) =>
      this.sampleHeight(px, pz),
    );
    return { rejilla, huella, horneada: false, enElMapaFino: enMapaFino(rejilla) };
  }

  /** Si la rejilla del pavimento que se pisa vino horneada. Para los bancos. */
  pavimentoHorneado = false;

  /**
   * El pavimento dibujado, pasado a rejilla la primera vez que se pisa. Se
   * tira cada vez que cambia el mapa de alturas o se rehace el aeródromo,
   * porque guarda la distancia entre los dos.
   */
  private pavimento: MapaDelPavimento | null = null;

  /**
   * Si el pavimento dibujado es el que se pisa. Deja de serlo cuando se apaga
   * para dejar ver el de la fotografía: ver `pavimentoDeLaFoto`.
   */
  private pavimentoALaVista = true;

  /**
   * El pavimento se apaga y manda el de la fotografía, que es el mapa de
   * alturas asentado. Ver `asentarAerodromoSobreLaFoto`.
   */
  pavimentoDeLaFoto(): void {
    this.pavimentoALaVista = false;
  }

  /** Quién sabe el resalte fuera del mapa fino. Ver `ponerSueloLejano`. */
  private resalteLejano: ((x: number, z: number) => number | null) | null =
    null;

  ponerResalteLejano(
    fuente: ((x: number, z: number) => number | null) | null,
  ): void {
    this.resalteLejano = fuente;
  }

  /**
   * La pista de juguete, un rectángulo de `ALZADO_PISTA_DE_JUGUETE` sobre el
   * terreno aplanado, con una rampa de un metro en el filo por lo mismo que
   * el pavimento: ver «Por qué se interpola» en `mapa-del-pavimento.ts`.
   */
  private resalteDeLaPistaDeJuguete(x: number, z: number): number {
    const { runway } = this.scenario;
    const [sin, cos] = delante(runway.heading);
    const dx = x - runway.x;
    const dz = z - runway.z;
    const fuera = Math.max(
      Math.abs(dx * sin + dz * cos) - runway.length / 2,
      Math.abs(dx * cos - dz * sin) - runway.width / 2,
    );
    return ALZADO_PISTA_DE_JUGUETE * clamp01(0.5 - fuera);
  }

  /**
   * Le pone al terreno la ortofoto encima.
   *
   * Se calculan las coordenadas de textura **desde la posición de cada
   * vértice**, no desde un índice de rejilla: el terreno se moldea y se
   * reasienta, así que lo único de fiar es dónde ha acabado cada punto.
   *
   * Y se apagan los colores por vértice. Si se dejaran, el color del relieve
   * multiplicaría a la fotografía y el mundo saldría teñido de verde — que es
   * exactamente lo que se quiere quitar.
   *
   * Si no hay ortofoto no se llama a esto y el terreno sigue con sus bandas,
   * que es lo que había antes y sigue funcionando.
   */
  ponerOrtofoto(
    orto: {
      textura: Texture;
      uv(x: number, z: number): { u: number; v: number };
    },
    /**
     * Cuánto se multiplica la foto. Uno en casa; otro número en la isla del
     * vecino, para que case con el horizonte que la rodea. Ver
     * `exposicionDelVecino`.
     */
    exposicion = 1,
  ): void {
    const malla = this.group.getObjectByName("terreno") as Mesh | undefined;
    if (!malla) return;
    const pos = malla.geometry.getAttribute("position");
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const { u, v } = orto.uv(pos.getX(i), pos.getZ(i));
      uvs[i * 2] = u;
      uvs[i * 2 + 1] = v;
    }
    malla.geometry.setAttribute("uv", new BufferAttribute(uvs, 2));
    const mat = malla.material as MeshLambertMaterial;
    mat.map = orto.textura;
    mat.vertexColors = false;
    mat.color.setScalar(exposicion);
    /*
     * **Y el grano del suelo, aquí, que es el terreno que tienen todos.**
     *
     * El primer intento se lo puso solo a la manta fina, y eso dejó fuera a
     * Paraguay entero: sus cuatro campos **no tienen capa fina** —Sentinel-2
     * llega a ocho metros y medio por píxel y ahí se acaba lo publicado—, que
     * es justamente donde más falta hacía. Es el mismo error de siempre en
     * esta casa: arreglar en la superficie que se estaba mirando. Ver
     * `world/grano.ts`.
     */
    ponerGrano(mat, this.grano(), this.pintura);
    this.exposicionDeLaFoto = exposicion;
    // El grano rehace el programa, y con él se iría el fundido del borde.
    this.fundirLaFoto();
    mat.needsUpdate = true;
  }

  /** Lo que multiplica a la foto del mapa fino. Ver `ponerOrtofoto`. */
  private exposicionDeLaFoto = 1;

  /** La foto de pasado el borde y la franja en la que entra. */
  private fotoDeFuera: { readonly foto: FotoDeFuera; readonly franja: number } | null = null;

  /** Lo que puso el último fundido y lo que había debajo. Ver `fundirLaFoto`. */
  private fundido: {
    readonly envoltorio: MeshLambertMaterial["onBeforeCompile"];
    readonly debajo: MeshLambertMaterial["onBeforeCompile"];
    readonly llave: () => string;
    readonly llaveDebajo: () => string;
  } | null = null;

  /**
   * **El borde de la foto del mapa fino, fundido con la de fuera.**
   *
   * El mapa fino lleva su foto, a ocho metros por píxel; pasado su borde, la
   * malla del horizonte lleva la suya, a diecisiete en la de en medio y a
   * setenta en la del horizonte. El paso de una a otra era una raya recta en
   * el suelo, a nueve kilómetros del campo, aunque el relieve ya casara —ver
   * `fundirElBorde`—: en Asunción, una diagonal clara cruzando el barrio.
   *
   * Así que en la franja junto al borde la foto fina se va cambiando por la
   * de fuera, **la misma que lleva la malla del otro lado** y con su misma
   * exposición: al llegar al canto ya son iguales y no queda nada que se vea.
   * Es una lectura más de textura en esa franja y ninguna en el resto; ni
   * mallas nuevas ni transparencias, que debajo está el horizonte con otro
   * relieve.
   *
   * La foto de fuera se lee con una cuenta afín de la posición: la proyección
   * de la foto es una recta —ver `uv` en `ortofoto.ts`— y tres puntos la
   * escriben entera, así que en cada punto del borde sale lo mismo que la
   * malla de fuera pone allí.
   *
   * Lo que se pisa no cambia: esto es solo el color.
   */
  fundirLaFotoCon(foto: FotoDeFuera, franja: number = FRANJA_DEL_BORDE): void {
    this.fotoDeFuera = { foto, franja };
    this.fundirLaFoto();
  }

  private fundirLaFoto(): void {
    const f = this.fotoDeFuera;
    const malla = this.group.getObjectByName("terreno") as Mesh | undefined;
    const mat = malla?.material as MeshLambertMaterial | undefined;
    // Sin foto fina el terreno va con sus colores: no hay borde que fundir.
    if (!f || !mat?.map) return;
    const o = f.foto.uv(0, 0);
    const ex = f.foto.uv(1000, 0);
    const ez = f.foto.uv(0, 1000);
    const afinU = new Vector3((ex.u - o.u) / 1000, (ez.u - o.u) / 1000, o.u);
    const afinV = new Vector3((ex.v - o.v) / 1000, (ez.v - o.v) / 1000, o.v);
    // El color del material ya multiplica por la exposición del mapa fino.
    const ajuste = f.foto.exposicion / this.exposicionDeLaFoto;
    const medioLado = this.half;
    const franja = Math.min(f.franja, this.half / 2);
    /*
     * Lo que ya tuviera el material —el grano—, y no el fundido de una vez
     * anterior: envolverlo dos veces declara los uniformes dos veces. **Ni
     * las teselas**, que van por fuera y pueden haber llegado antes que la
     * foto de fuera: envolviéndolas, el fundido de antes seguía dentro de
     * ellas y el de ahora se ponía encima, con sus declaraciones dos veces.
     * El programa no compilaba, el mapa fino de la isla no se dibujaba y el
     * horizonte, recortado debajo, dejaba ver el cielo por el tajo: La Palma
     * el 03-12 y la cuenca de La Laguna el 09-10 (H151). Las teselas vuelven
     * a vestirlo por fuera en su siguiente paso. Ver `debajoDeLasTeselas`.
     */
    const { antes, llave } = debajoDeLasTeselas(mat);
    const previo = antes === this.fundido?.envoltorio ? this.fundido.debajo : antes;
    const llaveDebajo = llave === this.fundido?.llave ? this.fundido.llaveDebajo : llave;
    const envoltorio: MeshLambertMaterial["onBeforeCompile"] = (shader, pintor) => {
      previo.call(mat, shader, pintor);
      mat.userData.fundido = true;
      shader.uniforms.fotoHorizonte = { value: f.foto.textura };
      shader.uniforms.afinU = { value: afinU };
      shader.uniforms.afinV = { value: afinV };
      shader.uniforms.ajusteHorizonte = { value: ajuste };
      shader.uniforms.medioLadoFino = { value: medioLado };
      shader.uniforms.fundidoFino = { value: franja };
      // Y si ya está, por quien sea que lo envolviera antes, no se repite.
      if (shader.fragmentShader.includes(MARCA_DEL_FUNDIDO)) return;
      shader.vertexShader = shader.vertexShader
        .replace("void main() {", GLSL_DEL_FUNDIDO.cabeceraDelVertice + "\nvoid main() {")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n" + GLSL_DEL_FUNDIDO.vertice,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace("void main() {", GLSL_DEL_FUNDIDO.cabecera + "\nvoid main() {")
        .replace("#include <map_fragment>", GLSL_DEL_FUNDIDO.mapa);
    };
    /*
     * Y la llave, la de debajo con el fundido: dos programas distintos con la
     * misma llave se quedan con el primero. Ver `ponerGrano`.
     */
    const llaveNueva = () => llaveDebajo.call(mat) + "+fundido";
    this.fundido = { envoltorio, debajo: previo, llave: llaveNueva, llaveDebajo };
    mat.onBeforeCompile = envoltorio;
    mat.customProgramCacheKey = llaveNueva;
    mat.needsUpdate = true;
  }

  /** Lo pintado encima de la foto, si lo hay. Ver `pintarEncima`. */
  private pintura: PinturaEncima | null = null;

  /**
   * Pinta algo encima de la foto: hoy, los potreros de la granja.
   *
   * Va en el sombreador del terreno y no en una malla aparte, que parpadearía
   * contra el suelo en cuanto se mirara de lejos. Ver `potrerosDe` en
   * `granja.ts`. Si la foto todavía no ha llegado, se guarda y la pone
   * `ponerOrtofoto`; sin foto no hay nada que tapar.
   */
  pintarEncima(pintura: PinturaEncima | null): void {
    this.pintura = pintura;
    this.pintarLoPisado();
    const malla = this.group.getObjectByName("terreno") as Mesh | undefined;
    const mat = malla?.material as MeshLambertMaterial | undefined;
    if (!mat?.map) return;
    ponerGrano(mat, this.grano(), pintura);
    this.fundirLaFoto();
  }

  /**
   * **Y la plataforma y las calles de hierba, con lo mismo que el suelo.**
   *
   * Son mallas por encima del suelo —las ruedas se apoyan en ellas— y se
   * pintaban de un verde liso: desde el aire, una losa de hierba con los
   * bordes a regla. Pintadas con lo mismo que el suelo que las rodea, en el
   * mismo sitio del mismo lienzo, son el trozo gastado del potrero que son, y
   * el borde deja de verse. Se rehace cada vez que se rehace el aeródromo.
   */
  private pintarLoPisado(): void {
    const pintura = this.pintura;
    if (!pintura) return;
    this.group.traverse((o) => {
      if (o instanceof Mesh && o.name === "pavimento:hierba-segada")
        ponerGrano(o.material as MeshLambertMaterial, this.grano(), pintura);
    });
  }

  /**
   * Cuánto detalle lleva la malla del relieve: un nudo de cada `salto`.
   *
   * Lo usa la isla del vecino. Desde que el plano lejano llega hasta donde
   * llega el mundo, las islas vecinas se dibujan aunque estén a ciento y pico
   * kilómetros, y cada una son trescientos cuarenta mil triángulos de mapa
   * fino — a esa distancia, un píxel por cada muchos. Con un salto de cuatro
   * son veintidós mil, con las mismas normales, que son las que dan el
   * sombreado, así que de lejos se ve igual. Ver `MundoVecino.alPaso`.
   */
  ponerDetalle(salto: number): void {
    const malla = this.group.getObjectByName("terreno") as Mesh | undefined;
    if (!malla) return;
    const geo = malla.geometry;
    const guardados = (geo.userData.indices ??= {}) as Record<
      number,
      BufferAttribute
    >;
    guardados[1] ??= geo.getIndex()!;
    if (!guardados[salto]) {
      const n = this.resolution;
      const nudos: number[] = [];
      for (let i = 0; i < n - 1; i += salto) nudos.push(i);
      nudos.push(n - 1);
      const indices = new Uint32Array((nudos.length - 1) ** 2 * 6);
      let k = 0;
      for (let f = 0; f < nudos.length - 1; f++)
        for (let c = 0; c < nudos.length - 1; c++) {
          const a = nudos[f]! * n + nudos[c]!;
          const b = nudos[f]! * n + nudos[c + 1]!;
          const cc = nudos[f + 1]! * n + nudos[c]!;
          const d = nudos[f + 1]! * n + nudos[c + 1]!;
          // Con menos detalle, el mismo mar abierto fuera: es de lejos
          // cuando más falta hace. Ver `cuadroBajoElAgua`.
          if (this.cuadroBajoElAgua(a, b, cc, d)) continue;
          indices[k++] = a;
          indices[k++] = cc;
          indices[k++] = b;
          indices[k++] = b;
          indices[k++] = cc;
          indices[k++] = d;
        }
      guardados[salto] = new BufferAttribute(indices.slice(0, k), 1);
    }
    if (geo.getIndex() !== guardados[salto]) geo.setIndex(guardados[salto]!);
  }

  /**
   * El material del agua, que lo pone el cielo.
   *
   * La lámina se construye aquí con uno de Lambert porque el terreno no sabe
   * de cielos; el juego le pasa el del cielo en cuanto lo tiene, que es el
   * que refleja el atardecer y casa con el mar de la cúpula. Ver
   * `SkyRig.materialDelAgua`.
   *
   * `alcance` es hasta dónde se dibuja —el plano lejano de la cámara—: el
   * agua que queda más allá no se pinta, y ahí la cúpula tiene que seguir
   * pintando mar. Ver `radioDelAgua` en `world/sky.ts`.
   */
  ponerMaterialDelAgua(
    material: Material,
    alcance: number = Number.POSITIVE_INFINITY,
  ): void {
    const agua = this.group.getObjectByName("agua") as Mesh | undefined;
    if (!agua) return;
    (agua.material as Material).dispose();
    agua.material = material;
    this.alcanceDelAgua = alcance;
    this.ponerMaterialDeLosLagos(material);
    this.vestirElAgua();
  }

  /**
   * **Los lagos y las lagunas, con el agua del juego**, y nada más: es lo que
   * hace falta en el mundo de un vecino, cuyo mar no se toca —va oculto o
   * con el suyo, ver `MundoVecino`— y cuyas lagunas salían con el material
   * provisional. Ver `materialDelLago`.
   */
  ponerMaterialDeLosLagos(delMar: Material): void {
    for (const o of this.group.children)
      if (o.name.startsWith("lago:") && o instanceof Mesh) {
        (o.material as Material).dispose();
        o.material = materialDelLago(delMar);
      }
  }

  /** Hasta dónde se dibuja el agua. Ver `ponerMaterialDelAgua`. */
  private alcanceDelAgua = Number.POSITIVE_INFINITY;

  /** Hasta dónde tapa el agua a la cúpula, m. Ver `vestirElAgua`. */
  private radioQueTapa = 0;

  /**
   * **Dónde hay tierra, para que el agua no se pinte encima.**
   *
   * El agua es una lámina a una cota, y la tierra que queda a pocos metros
   * por encima de ella se separa del agua solo por el fondo de profundidad.
   * De cerca basta; de lejos no: con el plano cercano a sesenta centímetros
   * y veinticuatro bits, a veinte kilómetros el fondo no distingue cuarenta
   * metros a lo largo del rayo, y desde ocho mil pies eso son cinco de
   * altura. En Asunción media llanura del Chaco está entre uno y diez metros
   * sobre la lámina del río: se turnaba con el agua fila a fila, y al avanzar
   * veinte metros las rayas de agua naranja parpadeaban por todo el llano. Y
   * antes del disco de agua, con el cuadrado, el mismo empate lo ganaba el
   * agua entera: el Chaco salía inundado.
   *
   * Así que el agua pregunta al mapa, y no al fondo de profundidad, si
   * donde cae hay tierra, y si la hay no se pinta: las mismas cotas de las
   * que están hechas las mallas, así que la orilla que dice es la raya en la
   * que la malla cruza el agua —con la salvedad de cómo se reparte por dentro
   * de cada cuadro, ver `GLSL_DE_LAS_ORILLAS` en `world/sky.ts`—. Lo que
   * queda por encima es tierra a cualquier distancia, y el río sigue siendo
   * río.
   *
   * Dos mapas: el fino y el lejano —con su mar hundido treinta metros, como
   * su malla, ver `buildFarMesh`—. Sobre el mapa fino de una isla vecina, que
   * tiene sus propias alturas y su propia malla, no se mira: ahí el agua
   * sigue como estaba. Fuera del mundo, agua.
   *
   * Se rehace cada vez que se viste: con el material nuevo y cuando se
   * recorta el horizonte, que es cuando se sabe dónde caen los vecinos.
   */
  private vestirElAgua(): void {
    const material = (this.group.getObjectByName("agua") as Mesh | undefined)
      ?.material;
    if (!(material instanceof ShaderMaterial)) return;
    const u = material.uniforms;
    /*
     * Y hasta dónde tapa el agua, que la cúpula no calcula el mar que queda
     * detrás de ella. Lo que llega el disco, y no más allá del plano lejano:
     * lo que queda fuera no se pinta.
     */
    const disco = this.agua?.geometry.boundingSphere?.radius ?? 0;
    this.radioQueTapa = Math.min(disco, this.alcanceDelAgua);
    if (u.radioDelAgua)
      u.radioDelAgua.value = this.agua?.visible === false ? 0 : this.radioQueTapa;
    if (!u.orillaFina) return;
    for (const m of [this.orillas?.fina, this.orillas?.lejana])
      m?.textura.dispose();
    this.orillas = this.mapasDeOrillas();
    const { fina, lejana } = this.orillas;
    const sitio = (m: MapaDeOrillas, v: Vector4): Vector4 =>
      v.set(m.x0, m.z0, 1 / m.paso, m.lado);
    u.orillaFina.value = fina.textura;
    sitio(fina, u.orillaFinaSitio!.value as Vector4);
    u.hayOrillaLejana!.value = lejana ? 1 : 0;
    if (lejana) {
      u.orillaLejana!.value = lejana.textura;
      sitio(lejana, u.orillaLejanaSitio!.value as Vector4);
    }
    u.conOrillas!.value = 1;
  }

  /** Los mapas de orillas que lleva el agua. Ver `vestirElAgua`. */
  private orillas: {
    fina: MapaDeOrillas;
    lejana: MapaDeOrillas | null;
  } | null = null;

  /**
   * Los mapas de orillas, en texturas: la cota de cada nudo **sobre el
   * agua**. Uno por malla de relieve.
   *
   * Se leen **de las mallas**, no del mapa de alturas: la orilla que importa
   * es la que se dibuja. El mapa se puede tocar después de mallar —se moldea
   * contra la fotogrametría— y el lejano lleva el mar hundido, que el mapa no
   * lleva. Y sobre el mapa fino de cada isla vecina, `SIN_ORILLA`.
   */
  mapasDeOrillas(): { fina: MapaDeOrillas; lejana: MapaDeOrillas | null } {
    const nivel = this.scenario.waterLevel;
    const alturasDe = (nombre: string): ((i: number) => number) | null => {
      const malla = this.group.getObjectByName(nombre) as Mesh | undefined;
      const pos = malla?.geometry.getAttribute("position");
      return pos ? (i) => pos.getY(i) : null;
    };
    const fino = alturasDe("terreno") ?? ((i) => this.heights[i] ?? 0);
    const n = this.resolution;
    const fina = mapaDeOrillas(
      n,
      -this.half,
      this.step,
      (col, fila) => fino(fila * n + col) - nivel,
    );
    const lejos = this.scenario.relieveLejano;
    if (!lejos || !alturasDe("horizonte")) return { fina, lejana: null };
    /*
     * **Y el lejano, con la misma cuenta que su malla**, que ya no se puede
     * leer por el número de nudo: desde que el horizonte solo lleva los
     * nudos de tierra —ver «solo los nudos que usa algún cuadro» en
     * `buildFarMesh`—, el nudo `i` de la malla no es la muestra `i` del mapa.
     * La cota que se dibuja es la del mapa con el mar hundido, tal cual, y
     * esa no se moldea después: es esta.
     */
    const alturas = this.cotasLejanas(lejos);
    const lejano = (i: number): number => alturas[i] ?? 0;
    const tamano = this.scenario.size * vecesLejosDe(this.scenario);
    const paso = tamano / (lejos.resolucion - 1);
    const m = lejos.resolucion;
    /*
     * **Y el agua de cada campo es la suya.** En Canarias todos los mundos
     * tienen el mar a dos metros, y sobre la isla vecina el agua de casa se
     * pinta como si no hubiera mapa —`SIN_ORILLA`— porque es la misma agua.
     * Tierra adentro no: el Paraná en Ciudad del Este va a ciento cinco
     * metros y la pista de Asunción está a ochenta y nueve. Desde Guaraní se
     * llegaba a Asunción volando sobre un lago a ciento cinco metros que
     * tapaba la ciudad, y el aeropuerto debajo del agua.
     *
     * Así que donde manda un campo con otro nivel —su mapa fino, o el
     * horizonte más cerca de él que de casa— el agua de casa no se pinta: la
     * suya la pone él. Con el mismo nivel, lo de siempre.
     */
    const otroNivel = (x: number, z: number): boolean => {
      let cerca = Math.hypot(x, z);
      let suyo = nivel;
      for (const h of this.huecosDelHorizonte) {
        const d = Math.hypot(x - h.x, z - h.z);
        if (d < cerca) {
          cerca = d;
          suyo = h.nivel ?? nivel;
        }
      }
      return Math.abs(suyo - nivel) > 1;
    };
    const lejana = mapaDeOrillas(m, -tamano / 2, paso, (col, fila) => {
      const x = -tamano / 2 + col * paso;
      const z = -tamano / 2 + fila * paso;
      if (otroNivel(x, z)) return -SIN_ORILLA;
      for (const h of this.huecosDelHorizonte)
        if (Math.abs(x - h.x) < h.medio && Math.abs(z - h.z) < h.medio)
          return SIN_ORILLA;
      /*
       * Y la tierra baja que no es agua de casa, como tierra: su malla no se
       * hunde —ver `esAguaDeCasa`— y está por debajo de la lámina, así que la
       * cuenta de siempre la daría por agua.
       */
      const crudo = lejos.datos[fila * m + col] ?? 0;
      // Sobre un parche, lo que diga el parche. Ver `sobreElAguaRefinado`.
      const fino = this.sobreElAguaRefinado(fila, col);
      if (fino !== null) return fino;
      /*
       * Y un lago no es agua de casa: su lámina la pone él, a su cota, y
       * la de casa no se pinta encima. Ver `world/lagos.ts`.
       */
      if (this.lagos) {
        const { lat, lon } = this.aGrados(x, z);
        const lago = this.lagos.cotaEn(lat, lon);
        if (lago !== null) return Math.max(crudo, lago) - nivel;
      }
      if (crudo < nivel && !esAguaDeCasa(crudo, nivel)) return nivel - crudo;
      return lejano(fila * m + col) - nivel;
    });
    return { fina, lejana };
  }

  /**
   * Y la fotografía del **horizonte**, sobre el anillo lejano.
   *
   * Esto es lo que quita la llanura de color plano que empezaba donde acababa
   * la ortofoto de dieciocho kilómetros. Contado jugando, dos veces: «el
   * paisaje es de estilo Minecraft, no se extiende el mapa realista en todo el
   * trayecto» y «lo mal que se ve la topografía».
   *
   * El anillo mide ciento veintiocho o ciento sesenta kilómetros según el
   * escenario y su foto va a setenta metros por píxel — que suena poco y es de
   * sobra, porque **la geometría de ese anillo va a trescientos veinte metros
   * por muestra**: la foto es cuatro veces más fina que el relieve que viste.
   * Pedir más sería pagar megabytes por detalle que no se puede apoyar en
   * ninguna forma. Ciento cincuenta kilobytes por isla.
   *
   * Y se le apagan los colores por vértice, como a la del mapa fino: dejarlos
   * multiplicaría la foto por el verde del relieve y saldría todo teñido.
   */
  ponerOrtofotoLejana(
    orto: {
      textura: Texture;
      uv(x: number, z: number): { u: number; v: number };
    },
    /**
     * Cuánto se oscurece para casar con el mapa fino, de medio a uno.
     *
     * Es una multiplicación en el material, o sea gratis. Ver `exposicionDe`
     * en `ortofoto.ts` y la nota de `FichaDeOrtofoto.exposicion`.
     */
    exposicion = 1,
    /**
     * A cuál de las dos mallas del anillo. Ver `partirElHorizonte`.
     *
     * Por omisión, la de siempre: así el escenario sin capa de en medio no
     * se entera de que esto existe.
     */
    cual: "horizonte" | "horizonte-medio" = "horizonte",
  ): void {
    const malla = this.group.getObjectByName(cual) as Mesh | undefined;
    if (!malla) return;
    const pos = malla.geometry.getAttribute("position");
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const { u, v } = orto.uv(pos.getX(i), pos.getZ(i));
      uvs[i * 2] = u;
      uvs[i * 2 + 1] = v;
    }
    malla.geometry.setAttribute("uv", new BufferAttribute(uvs, 2));
    const mat = malla.material as MeshLambertMaterial;
    mat.map = orto.textura;
    mat.vertexColors = false;
    // El color multiplica a la textura, que es justo lo que hace falta.
    mat.color.setScalar(exposicion);
    mat.needsUpdate = true;
    /*
     * Y si es la malla que linda con el mapa fino —la de en medio, si el
     * anillo está partido—, el borde de la foto fina se funde con esta. Ver
     * `fundirLaFotoCon`.
     */
    if (cual === (this.medioDelHorizonte > 0 ? "horizonte-medio" : "horizonte"))
      this.fundirLaFotoCon({
        textura: orto.textura,
        uv: (x, z) => orto.uv(x, z),
        exposicion,
      });
  }

  /**
   * Le pone encima la fotografía **fina**, recortada sobre el aeródromo.
   *
   * La ancha cubre dieciocho kilómetros a ocho metros por píxel, que desde
   * arriba está bien y a ras de suelo es una acuarela: rodando se ve el color
   * de la manzana, no la manzana. La fina cubre seis kilómetros a dos, y seis
   * kilómetros son la pista entera de Tenerife Norte con sus dos
   * aproximaciones — o sea, justo el trozo de mundo donde pasa la lección.
   *
   * Va en su propia malla y no en la del relieve porque son dos encuadres
   * distintos de la misma foto: una malla no puede llevar dos texturas sin
   * escribir un shader, y aquí no hace falta ninguno.
   *
   * ## El borde se desvanece
   *
   * Un recorte cuadrado de foto nítida sobre foto borrosa deja un cuadrado
   * dibujado en el suelo, y desde el aire se ve perfectamente. Por eso los
   * últimos metros se van en transparencia: la nitidez se acaba sin que se vea
   * dónde. Es el mismo truco que usan los simuladores para sus zonas de
   * detalle.
   *
   * ## Y por debajo de lo que se pisa
   *
   * Se levanta cinco centímetros sobre el relieve —lo justo para que la
   * interpolación de la malla no la muerda— y el pavimento del aeródromo está
   * metro y medio más arriba, así que la manta nunca tapa la pista ni su
   * pintura. La física no la ve: esto es una fotografía, no un suelo.
   */
  ponerOrtofotoFina(orto: {
    textura: Texture;
    uv(x: number, z: number): { u: number; v: number };
    limites: { x0: number; x1: number; z0: number; z1: number };
  }): void {
    const vieja = this.group.getObjectByName("manta-fina");
    if (vieja) {
      if (vieja instanceof Mesh) {
        vieja.geometry.dispose();
        (vieja.material as MeshLambertMaterial).dispose();
      }
      this.group.remove(vieja);
    }

    const { x0, x1, z0, z1 } = orto.limites;
    const n = NUDOS_MANTA;
    const pos = new Float32Array(n * n * 3);
    const uvs = new Float32Array(n * n * 2);
    // Cuatro componentes: el blanco no cambia nada y la cuarta es el
    // desvanecido del borde. Es la manera de tener transparencia por vértice
    // sin material propio.
    const col = new Float32Array(n * n * 4);
    const secos = new Uint8Array(n * n);

    for (let fz = 0; fz < n; fz++) {
      const tz = fz / (n - 1);
      const z = z0 + (z1 - z0) * tz;
      for (let fx = 0; fx < n; fx++) {
        const tx = fx / (n - 1);
        const x = x0 + (x1 - x0) * tx;
        const i = fz * n + fx;
        pos[i * 3] = x;
        pos[i * 3 + 1] = this.sampleHeight(x, z) + ALZADO_MANTA;
        pos[i * 3 + 2] = z;
        const { u, v } = orto.uv(x, z);
        uvs[i * 2] = u;
        uvs[i * 2 + 1] = v;
        col[i * 4] = 1;
        col[i * 4 + 1] = 1;
        col[i * 4 + 2] = 1;
        const alBorde = Math.min(tx, 1 - tx, tz, 1 - tz);
        /*
         * **Y sobre el mar, nada.** La foto del mar es casi negra, y la manta
         * no escribe profundidad y va empujada hacia la cámara —ver
         * `polygonOffsetUnits`—: cinco centímetros sobre el fondo, que está
         * dos metros bajo el agua, y a dos o tres kilómetros el empujón ya
         * gana a esos dos metros. Volando a dos mil quinientos sobre Gando
         * salía un cuadrado oscuro pintado encima del agua, del tamaño del
         * recorte. El agua ya dice cómo es el mar; la foto sobra ahí.
         */
        const seca = this.sampleHeight(x, z) > this.scenario.waterLevel;
        secos[i] = seca ? 1 : 0;
        col[i * 4 + 3] = seca ? Math.min(1, alBorde / DESVANECIDO_MANTA) : 0;
      }
    }

    const indices = new Uint32Array((n - 1) * (n - 1) * 6);
    let k = 0;
    for (let fz = 0; fz < n - 1; fz++) {
      for (let fx = 0; fx < n - 1; fx++) {
        const a = fz * n + fx;
        const b = a + 1;
        const c = a + n;
        const d = c + 1;
        // Un cuadro sin ninguna esquina en tierra es transparente entero:
        // no se paga.
        if (!secos[a] && !secos[b] && !secos[c] && !secos[d]) continue;
        indices[k++] = a;
        indices[k++] = c;
        indices[k++] = b;
        indices[k++] = b;
        indices[k++] = c;
        indices[k++] = d;
      }
    }

    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(pos, 3));
    geo.setAttribute("uv", new BufferAttribute(uvs, 2));
    geo.setAttribute("color", new BufferAttribute(col, 4));
    geo.setIndex(new BufferAttribute(indices.slice(0, k), 1));
    geo.computeVertexNormals();

    const material = new MeshLambertMaterial({
      map: orto.textura,
      vertexColors: true,
      transparent: true,
        // No escribe profundidad: es una calcomanía sobre el relieve, no un
        // suelo. Si escribiera, se taparía a sí misma con su propio borde
        // desvanecido.
        depthWrite: false,
        /*
         * **Empujón constante, no proporcional a la pendiente.**
         *
         * Llevaba `factor: -2`, y el factor escala con la pendiente de
         * profundidad del polígono: mirando la pista desde la cabina, a ras de
         * suelo, un píxel cubre decenas de metros de asfalto y ese −2 se
         * convierte en un empujón enorme. La manta le ganaba al pavimento a lo
         * lejos y lo perdía de cerca, así que **la pista se iba pintando de
         * gris según avanzabas** — con la foto y nuestro asfalto turnándose,
         * y con los dos «30» ligeramente descolocados entre sí.
         *
         * Es el mismo mecanismo que ya obligó a quitarle el `polygonOffset` al
         * pavimento, repetido desde arriba. Con solo unidades, el empate exacto
         * contra el relieve se resuelve igual y no crece con el ángulo.
         */
      polygonOffset: true,
      polygonOffsetFactor: 0,
      polygonOffsetUnits: -4,
    });
    /*
     * **Y el grano del suelo, encima de la foto.**
     *
     * La foto da el color y no puede dar más: dos metros por píxel en
     * Canarias y ocho y medio en Paraguay, que es el tope de lo que hay
     * publicado. A trescientos metros de altura eso es una mancha, y se dijo
     * así: «quiero paisajes realistas». Ver `world/grano.ts`, que cuenta por
     * qué esto no es falsear el terreno sino devolverle la aspereza que la
     * foto perdió al promediar.
     */
    ponerGrano(material, this.grano());
    const malla = new Mesh(geo, material);
    malla.name = "manta-fina";
    malla.castShadow = false;
    malla.receiveShadow = false;
    this.group.add(malla);
  }

  /** La trama del grano: una sola, compartida por todas las mantas. */
  private granoCache: Texture | null = null;

  private grano(): Texture {
    this.granoCache ??= texturaDeGrano(() => document.createElement("canvas"));
    return this.granoCache;
  }

  dispose(): void {
    this.group.traverse((object) => {
      if (object instanceof Mesh) {
        object.geometry.dispose();
        const material = object.material;
        if (Array.isArray(material)) material.forEach(soltarElMaterial);
        else soltarElMaterial(material);
      }
    });
    for (const m of [this.orillas?.fina, this.orillas?.lejana]) m?.textura.dispose();
  }

  // ── Construcción de mallas ────────────────────────────────────────────

  /** Si un nudo del mapa fino queda bajo la lámina de agua. */
  private nudoBajoElAgua(i: number): boolean {
    return (this.heights[i] ?? 0) <= this.scenario.waterLevel;
  }

  /**
   * Si un cuadro del mapa fino es mar abierto: sus **cuatro** esquinas bajo el
   * agua. Con una sola en tierra se malla, y así la costa sale entera.
   *
   * El mapa lejano ya lo hacía —ver `buildFarMesh`— y el fino no, y el fino
   * también se ve de lejos: el de cada isla vecina está a ochenta o cien
   * kilómetros, y ahí el fondo de profundidad de veinticuatro bits, con el
   * plano cercano a sesenta centímetros, **no distingue setecientos metros**.
   * El fondo del mapa fino —el cero de Copernicus en el mar— y la lámina de
   * agua, dos metros más arriba, se turnaban fila a fila: el mar alrededor de
   * Tenerife salía rayado, con la costa sobre un zócalo claro, como flotando,
   * y el agua, que lleva pintado el resplandor del sol, se colaba a franjas
   * por el pie de la isla. Medido ocultando mallas: las franjas eran
   * `terreno` de los vecinos. Y de cerca, lo mismo a menor escala: a dos mil
   * quinientos metros sobre Gando el mar salía cruzado de rayas.
   *
   * Lo que está bajo el agua no se ve, y lo que no se dibuja no puede
   * pelearse con el agua a ninguna distancia. **No se hunde**, como hace el
   * lejano: aquí un cuadro mide cuarenta metros y hundir sus esquinas de mar
   * movería la raya de la costa veinte metros tierra adentro, sobre la foto.
   * La franja de un cuadro que queda en la costa es menos de un píxel a la
   * distancia a la que empieza a pelearse.
   *
   * Solo cambia lo que se pinta: `sampleHeight` sigue leyendo el mapa.
   */
  private cuadroBajoElAgua(a: number, b: number, c: number, d: number): boolean {
    return (
      this.nudoBajoElAgua(a) &&
      this.nudoBajoElAgua(b) &&
      this.nudoBajoElAgua(c) &&
      this.nudoBajoElAgua(d)
    );
  }

  private buildTerrainMesh(): Mesh {
    const { resolution, step, half, heights } = this;
    const vertexCount = resolution * resolution;
    const positions = new Float32Array(vertexCount * 3);
    const colours = new Float32Array(vertexCount * 3);
    const indices = new Uint32Array(
      this.scenario.segments * this.scenario.segments * 6,
    );

    const tint = new Color();
    // Ruido de color, aparte del de relieve y a frecuencia mucho más baja:
    // produce manchas grandes de tono —un prado más seco, una ladera más
    // oscura— en vez del grano por vértice de la primera versión, que era
    // invisible. Es lo que hace que el terreno parezca pintado y no calculado.
    const patches = new ValueNoise2D(this.scenario.seed ^ 0x5eed);
    const patchScale = 7.5 / this.scenario.size;
    const sun = solDelRelieve(this.scenario, this.fecha);
    // El lado verde y el lado seco, y el verde de los barrancos, en la isla
    // inventada. Ver `ladoDelViento` y `barrancoEn`.
    const isla = this.scenario.isla;
    const islaPreparada = isla ? prepararIsla(isla, this.scenario.seed) : null;
    const volcan: Volcan | null = islaPreparada
      ? { cono: 0, colada: 0, fajana: 0, franja: 0 }
      : null;
    const { runway } = this.scenario;
    const [pistaSin, pistaCos] = delante(runway.heading);

    for (let row = 0; row < resolution; row++) {
      for (let col = 0; col < resolution; col++) {
        const index = row * resolution + col;
        const height = heights[index] ?? 0;
        positions[index * 3] = -half + col * step;
        positions[index * 3 + 1] = height;
        positions[index * 3 + 2] = -half + row * step;

        const variation = patches.fbm(
          positions[index * 3]! * patchScale,
          positions[index * 3 + 2]! * patchScale,
          3,
        );
        if (volcan && islaPreparada) {
          const x = positions[index * 3]!;
          const z = positions[index * 3 + 2]!;
          volcan.cono = conoEn(islaPreparada, x, z);
          volcan.colada = coladaEn(islaPreparada, x, z);
          volcan.fajana = fajanaEn(islaPreparada, x, z);
          // La franja de la pista: los mismos ejes con los que se dibuja.
          const dx = x - runway.x;
          const dz = z - runway.z;
          const largo = Math.abs(dx * pistaSin + dz * pistaCos);
          const ancho = Math.abs(dx * pistaCos - dz * pistaSin);
          volcan.franja =
            smoothFalloff(ancho, FRANJA_DE_PISTA, FRANJA_DE_PISTA + 45) *
            smoothFalloff(largo, runway.length / 2 + 60, runway.length / 2 + 110);
        }
        colourFor(
          height,
          isla ? pendienteDeIsla(this.slopeAt(row, col)) : this.slopeAt(row, col),
          this.scenario,
          variation,
          this.sunlightAt(row, col, sun),
          tint,
          undefined,
          isla
            ? ladoDelViento(isla, positions[index * 3]!, positions[index * 3 + 2]!)
            : 0,
          islaPreparada
            ? barrancoEn(islaPreparada, positions[index * 3]!, positions[index * 3 + 2]!)
            : 0,
          volcan,
        );
        colours[index * 3] = tint.r;
        colours[index * 3 + 1] = tint.g;
        colours[index * 3 + 2] = tint.b;
      }
    }

    let cursor = 0;
    for (let row = 0; row < this.scenario.segments; row++) {
      for (let col = 0; col < this.scenario.segments; col++) {
        const a = row * resolution + col;
        const b = a + 1;
        const c = a + resolution;
        const d = c + 1;
        // El mar abierto no se malla: ya lo pinta el agua. Ver
        // `cuadroBajoElAgua`.
        if (this.cuadroBajoElAgua(a, b, c, d)) continue;
        // Orden antihorario visto desde arriba: normales hacia +Y.
        indices[cursor++] = a;
        indices[cursor++] = c;
        indices[cursor++] = b;
        indices[cursor++] = b;
        indices[cursor++] = c;
        indices[cursor++] = d;
      }
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("color", new BufferAttribute(colours, 3));
    geometry.setIndex(new BufferAttribute(indices.slice(0, cursor), 1));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();

    const mesh = new Mesh(
      geometry,
      new MeshLambertMaterial({ vertexColors: true }),
    );
    mesh.name = "terreno";
    mesh.matrixAutoUpdate = false;
    return mesh;
  }

  /**
   * El horizonte: el mismo sitio, seis veces más ancho, con un agujero en medio.
   *
   * **Por qué existe.** El mapa fino llega a nueve kilómetros de la pista y el
   * Teide está a treinta y siete y medio, así que no salía. Lo que se veía al
   * fondo desde la cabecera 30 y se tomaba por él era la Cumbre de Tigaiga:
   * mil seiscientos setenta y un metros a once kilómetros y medio, y
   * justamente en esa dirección. Con el mapa ancho el Teide sale a tres mil
   * seiscientos noventa y cinco, que es lo que mide.
   *
   * **Por qué con agujero.** Los dos mapas se solapan en los dieciocho
   * kilómetros centrales, y dos superficies a la misma cota se pelean por el
   * fondo de profundidad. Se quitan los cuadros cuyo centro cae dentro del
   * mapa fino y ya no hay con qué pelearse. Los del borde se quedan: el fino
   * los tapa por delante y así no queda ranura entre uno y otro.
   *
   * **Y sin aplanar el aeropuerto**, que aquí no hace falta y a doscientos
   * sesenta metros por muestra sería aplanar medio valle.
   */
  private buildFarMesh(
    /**
     * Qué mitad del anillo se construye, cuando hay capa de en medio.
     *
     * `null` es el anillo entero, como siempre. Con un lado, se parte en dos
     * mallas: la de dentro lleva la foto de en medio —diecisiete metros por
     * píxel— y la de fuera la del horizonte, que va a ciento treinta y
     * cuatro. Una malla no puede llevar dos texturas sin escribir un shader,
     * y aquí no hace falta ninguno: es el mismo reparto que ya hacen el mapa
     * fino y el lejano.
     */
    trozo: { readonly medio: number; readonly dentro: boolean } | null = null,
  ): Mesh | null {
    const lejos = this.scenario.relieveLejano;
    if (!lejos) return null;

    /*
     * **Y se dibujan todas las muestras que trae el fichero.**
     *
     * Eran una de cada dos, con este argumento escrito al lado: ochenta y
     * siete mil triángulos en vez de trescientos cuarenta y seis mil, y «a
     * treinta y siete kilómetros, exactamente la misma montaña». Lo primero
     * es cierto y lo segundo no lo era: con una de cada dos, cada cuadro del
     * horizonte mide **seiscientos metros de lado**, y eso a veinte
     * kilómetros son facetas que se ven una por una. Contado jugando, dos
     * veces, y con foto: «el paisaje es de estilo Minecraft» y «lo mal que se
     * ve la topografía».
     *
     * Con todas, el cuadro baja a trescientos dos metros —que es lo que mide
     * el dato de Copernicus y por tanto todo lo que hay— y el coste está
     * medido: en el banco de rendimiento, a cuatro veces más lento que este
     * portátil —que es una tablet de gama media—, la mediana en el aire pasa
     * de 11,3 ms a 11,5, con 904k triángulos en vez de 1.159k. Lo exigido son
     * 33,3 ms, así que esto era detalle que estaba pagado y sin cobrar. Ver
     * `scripts/verificar-rendimiento.mjs`.
     *
     * Se deja el número aquí y no se borra la idea: el día que haga falta
     * bajar el coste en un aparato flojo, éste es el sitio.
     */
    const SALTO = 1;
    const res = Math.floor((lejos.resolucion - 1) / SALTO) + 1;
    const tamano = this.scenario.size * vecesLejosDe(this.scenario);
    const paso = (tamano / (lejos.resolucion - 1)) * SALTO;
    const mitad = tamano / 2;

    const tinte = new Color();
    const manchas = new ValueNoise2D(this.scenario.seed ^ 0x5eed);
    const escala = 7.5 / tamano;
    const sol = solDelRelieve(this.scenario, this.fecha);

    /*
     * La cota de un nudo, **con el mar hundido treinta metros**.
     *
     * El mapa lejano da cero en el océano y el agua se dibuja a dos, así que a
     * cuarenta kilómetros esos dos metros no los distingue el fondo de
     * profundidad y el mar entero centellea. Hundir lo que ya está bajo el agua
     * no se ve —está debajo— y quita el problema de raíz.
     */
    const hundido = this.scenario.waterLevel - HUNDIDO_LEJOS;
    const ancho = lejos.resolucion;
    const alturas = this.cotasLejanas(lejos);
    const cota = (fila: number, col: number): number =>
      alturas[
        clampInt(fila, 0, res - 1) * SALTO * ancho +
          clampInt(col, 0, res - 1) * SALTO
      ]!;

    const dentro = this.half - paso;
    /*
     * **Y el mar abierto no se malla, que ya lo pinta el agua.**
     *
     * El anillo cubre el mundo entero, y un mundo de Canarias es sobre todo
     * océano: con Los Rodeos a trescientos veinticuatro kilómetros para
     * alcanzar La Palma, más de la mitad de los dos millones de triángulos
     * del horizonte eran agua hundida treinta metros **debajo del plano de
     * agua**, o sea invisible. Pagar por eso es pagar por nada.
     *
     * Se quita un cuadro solo cuando sus **cuatro esquinas** están bajo el
     * agua: así la costa se conserva entera —el cuadro que tiene una esquina
     * en tierra se malla— y lo único que desaparece es lo que no se veía.
     *
     * Medido en Los Rodeos con los cinco vecinos y el mundo de 324 km: de
     * 3.231k triángulos a 1.233k, la mediana en el aire a ×4 de 13,9 ms a
     * 11,7 y el percentil noventa y cinco de 29,5 a 14,2. O sea que el
     * escenario más grande del juego va ahora **mejor** que el de esta
     * mañana, que tenía un vecino y un mundo cinco veces menor.
     */
    const bajoElAgua = (fila: number, col: number): boolean =>
      cota(fila, col) <= hundido;
    // Los cuadros que van partidos en un parche. Ver `horizonteRefinado`.
    const refinado = this.horizonteRefinado();
    /*
     * Lo que decide en qué malla va un cuadro, sin mirar el mar ni los
     * parches: el mapa fino, los vecinos y el reparto entre las dos mitades.
     */
    const enEstaMalla = (fila: number, col: number): boolean => {
      const cx = -mitad + (col + 0.5) * paso;
      const cz = -mitad + (fila + 0.5) * paso;
      if (Math.abs(cx) < dentro && Math.abs(cz) < dentro) return false;
      // Y lo mismo sobre el mapa fino del vecino. Ver `huecosDelHorizonte`.
      if (this.enUnHueco(cx, cz, paso)) return false;
      /*
       * Y el reparto entre la foto de en medio y la del horizonte: cada
       * cuadro va en una de las dos, y el borde lo comparten nudo a nudo.
       */
      if (trozo) {
        const aqui =
          Math.abs(cx) < trozo.medio + paso &&
          Math.abs(cz) < trozo.medio + paso;
        if (aqui !== trozo.dentro) return false;
      }
      return true;
    };
    const va = (fila: number, col: number): boolean => {
      if (refinado?.refinado(fila, col)) return false;
      // El mar abierto primero, que es casi todo el mundo y lo más barato.
      if (
        bajoElAgua(fila, col) &&
        bajoElAgua(fila + 1, col) &&
        bajoElAgua(fila, col + 1) &&
        bajoElAgua(fila + 1, col + 1)
      )
        return false;
      return enEstaMalla(fila, col);
    };
    /*
     * **Y con los triángulos donde hay relieve**, no uno por cada cuadro.
     *
     * Fuerteventura se quedó en ochocientos metros por muestra porque a
     * trescientos su horizonte pasaba de 41.000 triángulos a 264.000: lleva
     * tres islas, y dos de ellas son llanos de kilómetros. Lo llano se junta
     * en bloques de hasta dieciséis cuadros mientras ninguna muestra se
     * aparte más de `TOLERANCIA_LEJOS`; la montaña, la costa y los bordes con
     * otra malla van cuadro a cuadro como siempre. Ver `world/malla-lejana.ts`.
     */
    const nivel = this.scenario.waterLevel;
    const costa = (fila: number, col: number): boolean =>
      cota(fila, col) <= nivel ||
      cota(fila + 1, col) <= nivel ||
      cota(fila, col + 1) <= nivel ||
      cota(fila + 1, col + 1) <= nivel;
    const indices = mallarConDetalle(
      res,
      cota,
      va,
      costa,
      TOLERANCIA_LEJOS,
      BLOQUE_LEJOS,
    );

    /*
     * **Y solo los nudos que usa algún cuadro.**
     *
     * Se hacían todos —el millón largo de la rejilla de mil veinticuatro—,
     * con su color, su ruido y su sitio en la tarjeta, aunque los cuadros que
     * se dibujan son los de tierra: en un mundo de Canarias, menos de uno de
     * cada diez. Y en dos mallas, la de dentro y la de fuera, porque el anillo
     * va partido en dos. Eran setenta y cinco megas de posiciones, colores y
     * normales por escenario, la mitad en la memoria del navegador y la otra
     * en la de la tarjeta, para dibujar mar que no se dibuja. Con La Palma
     * pasando de 760 a 297 metros por muestra —lo «a bloques» de la captura
     * de Enrique del punto 166, ver `segmentosLejos`— habrían sido setenta y
     * cinco más.
     *
     * Así que primero se decide qué cuadros van, y luego se hacen solo sus
     * nudos, renumerados. Lo que se dibuja es exactamente lo mismo: las
     * normales salen de las mismas caras.
     */
    const nuevo = new Int32Array(res * res).fill(-1);
    // Y en qué nudo de la rejilla cae cada uno, para no recorrerla entera.
    const orden: number[] = [];
    for (let k = 0; k < indices.length; k++) {
      const v = indices[k]!;
      if (nuevo[v]! < 0) {
        nuevo[v] = orden.length;
        orden.push(v);
      }
      indices[k] = nuevo[v]!;
    }
    const usados = orden.length;
    const posiciones = new Float32Array(usados * 3);
    const colores = new Float32Array(usados * 3);
    for (let i = 0; i < usados; i++) {
      const fila = Math.floor(orden[i]! / res);
      const col = orden[i]! - fila * res;
      const h = cota(fila, col);
      const x = -mitad + col * paso;
      const z = -mitad + fila * paso;
      posiciones[i * 3] = x;
      posiciones[i * 3 + 1] = h;
      posiciones[i * 3 + 2] = z;

      // La pendiente a esta escala, que es la que decide si se pinta de
      // roca o de hierba. Con el paso del mapa fino salían acantilados por
      // todas partes.
      const dx = (cota(fila, col + 1) - cota(fila, col - 1)) / (2 * paso);
      const dz = (cota(fila + 1, col) - cota(fila - 1, col)) / (2 * paso);
      const pendiente = Math.min(1, Math.hypot(dx, dz));
      const luz = clamp01(0.55 + (-dx * sol.x - dz * sol.z + sol.y) * 0.45);
      colourFor(
        h,
        pendiente,
        this.scenario,
        manchas.fbm(x * escala, z * escala, 3),
        luz,
        tinte,
        // La tierra baja del horizonte no es fondo de río. Ver `cota`.
        h <= hundido,
      );
      colores[i * 3] = tinte.r;
      colores[i * 3 + 1] = tinte.g;
      colores[i * 3 + 2] = tinte.b;
    }

    /*
     * **Y los parches, en la misma malla**: sus nudos detrás de los del
     * horizonte, con el mismo color, y sus triángulos con los índices
     * corridos. Así llevan la misma foto, las mismas teselas y la misma
     * curva sin que nadie tenga que enterarse. Ver
     * `world/parches-de-relieve.ts`.
     */
    let todasPosiciones = posiciones;
    let todosColores = colores;
    let todosIndices: number[] = indices;
    if (refinado?.parches.length) {
      const pos: number[] = Array.from(posiciones);
      const col: number[] = Array.from(colores);
      todosIndices = indices.slice();
      for (const p of refinado.parches) {
        const suyos = mallarElParche(p, enEstaMalla);
        if (!suyos.length) continue;
        const pasoFino = paso / p.s;
        // Las que se dibujan: con el asiento de los sitios con modelo. Ver `Asiento`.
        const h = (i: number, j: number): number =>
          p.dibujadas[clampInt(i, 0, p.filas - 1) * p.columnas + clampInt(j, 0, p.columnas - 1)]!;
        const renumerado = new Map<number, number>();
        for (const v of suyos) {
          let k = renumerado.get(v);
          if (k === undefined) {
            k = pos.length / 3;
            renumerado.set(v, k);
            const i = Math.floor(v / p.columnas);
            const j = v - i * p.columnas;
            const x = -mitad + (p.c0 + j / p.s) * paso;
            const z = -mitad + (p.f0 + i / p.s) * paso;
            const y = h(i, j);
            pos.push(x, y, z);
            const dx = (h(i, j + 1) - h(i, j - 1)) / (2 * pasoFino);
            const dz = (h(i + 1, j) - h(i - 1, j)) / (2 * pasoFino);
            const luz = clamp01(0.55 + (-dx * sol.x - dz * sol.z + sol.y) * 0.45);
            colourFor(
              y,
              Math.min(1, Math.hypot(dx, dz)),
              this.scenario,
              manchas.fbm(x * escala, z * escala, 3),
              luz,
              tinte,
              y <= hundido,
            );
            col.push(tinte.r, tinte.g, tinte.b);
          }
          todosIndices.push(k);
        }
      }
      todasPosiciones = Float32Array.from(pos);
      todosColores = Float32Array.from(col);
    }

    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(todasPosiciones, 3));
    geo.setAttribute("color", new BufferAttribute(todosColores, 3));
    geo.setIndex(todosIndices);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    const malla = new Mesh(
      geo,
      new MeshLambertMaterial({ vertexColors: true }),
    );
    malla.name = trozo?.dentro ? "horizonte-medio" : "horizonte";
    malla.matrixAutoUpdate = false;
    return malla;
  }

  private buildWater(): Mesh {
    // Hasta donde llegue el terreno que haya: con horizonte lejano, el mar del
    // mapa fino se acababa a doce kilómetros y a partir de ahí el océano era
    // una llanura verde.
    const lado =
      this.scenario.size *
      (this.scenario.relieveLejano ? vecesLejosDe(this.scenario) * 1.05 : 1.4);
    /*
     * **Un disco, y no un cuadrado**, por la curva de la Tierra: ver
     * `discoDeAgua`. Con un radio algo mayor que la media diagonal del
     * cuadrado de antes, que lo cubre entero; pegado al ojo cubre además lo
     * que haga falta hasta el horizonte, y más allá sigue la cúpula.
     */
    const geometry = discoDeAgua(lado * 0.75);
    const mesh = new Mesh(
      geometry,
      new MeshLambertMaterial({
        color: this.scenario.water,
        transparent: true,
        opacity: 0.86,
      }),
    );
    mesh.position.y = this.scenario.waterLevel;
    mesh.name = "agua";
    mesh.matrixAutoUpdate = false;
    /*
     * **Y en su turno de lo transparente**, que no puede depender de dónde
     * esté. three ordena lo transparente por la distancia al sitio de cada
     * objeto, y el cuadrado estaba en el origen del escenario —lejos—, así
     * que se pintaba después de las nubes (que van con `renderOrder` −1) y
     * antes que casi todo lo demás. Pegado al ojo pasaría a ser lo más
     * cercano y a pintarse **encima** de las luces de la costa, que no
     * escriben profundidad. Entre las nubes y el resto, como estaba.
     */
    mesh.renderOrder = -0.5;
    mesh.updateMatrix();
    this.agua = mesh;
    return mesh;
  }

  /** El disco de agua, a mano: se mueve cada fotograma. */
  private agua: Mesh | null = null;

  /**
   * Lleva el disco de agua a donde está el ojo, cada fotograma.
   *
   * El disco tiene los anillos apretados en el centro, que es donde el error
   * de repartir la curva en recta es menor —ver `discoDeAgua`—, así que su
   * centro tiene que ser el ojo. En el plano no cambia nada: el agua es la
   * misma lámina a la misma cota, solo que teselada de otra manera.
   */
  llevarElAguaA(x: number, z: number): void {
    const agua = this.agua;
    if (!agua) return;
    agua.position.x = x;
    agua.position.z = z;
    agua.updateMatrix();
    /*
     * Y si el agua no se ve —con el mundo de fotografías se apaga—, no tapa
     * nada: la cúpula vuelve a pintar su mar entero. Se mira cada fotograma
     * porque quien la apaga no pasa por aquí.
     */
    const u = (agua.material as Partial<ShaderMaterial>).uniforms?.radioDelAgua;
    if (u) u.value = agua.visible ? this.radioQueTapa : 0;
  }

  private buildRunway(): Group {
    const { runway } = this.scenario;
    const group = new Group();
    group.name = "pista";

    /*
     * En tramos de un cuarto de kilómetro y no en una pieza: con la curva de
     * la Tierra, una pista de tres kilómetros de dos triángulos se hundía
     * casi veinte centímetros por el medio y dejaba las marcas, a cinco,
     * flotando. Ver `LADO_SIN_CURVA`.
     */
    const surface = new PlaneGeometry(
      runway.width,
      runway.length,
      1,
      Math.max(1, Math.ceil(runway.length / LADO_SIN_CURVA)),
    );
    surface.rotateX(-Math.PI / 2);
    // Lambert y no Basic: con material sin iluminar la pista no compartía la
    // luz del paisaje y se leía como una mancha de barro plana pegada encima.
    const asphalt = new Mesh(
      surface,
      new MeshLambertMaterial({ color: runway.firme ?? 0x7c7268 }),
    );
    group.add(asphalt);

    // Marcas del eje, cada cincuenta metros como en una pista de verdad.
    //
    // Antes eran cinco trazos repartidos por los ochocientos metros centrales,
    // o sea uno cada doscientos: a treinta metros por segundo, una marca cada
    // seis segundos y medio. Eso no comunica velocidad ninguna. La velocidad
    // no se ve, se deduce de lo que pasa cerca, y hacía falta que pasara algo
    // cada segundo y medio.
    const markSpacing = 50;
    const markCount = Math.floor((runway.length * 0.92) / markSpacing);
    const markGeometry = new PlaneGeometry(
      runway.width * 0.05,
      markSpacing * 0.55,
    );
    markGeometry.rotateX(-Math.PI / 2);
    const marks = new InstancedMesh(
      markGeometry,
      new MeshLambertMaterial({ color: 0xe8e2d4 }),
      markCount,
    );
    const placement = new Matrix4();
    for (let i = 0; i < markCount; i++) {
      const along = (i - (markCount - 1) / 2) * markSpacing;
      placement.makeTranslation(0, 0.05, along);
      marks.setMatrixAt(i, placement);
    }
    marks.instanceMatrix.needsUpdate = true;
    group.add(marks);

    // Postes de borde, a los dos lados. Son la referencia cercana que de
    // verdad vende la carrera de despegue: pasan a quince metros de la cámara
    // y a doscientos por hora se ven cruzar.
    const postSpacing = 40;
    const postCount = Math.floor((runway.length * 0.98) / postSpacing) * 2;
    const postGeometry = new CylinderGeometry(0.22, 0.28, 1.9, 4);
    postGeometry.translate(0, 0.95, 0);
    const posts = new InstancedMesh(
      postGeometry,
      new MeshLambertMaterial({ color: 0xe4e2da }),
      postCount,
    );
    const edge = runway.width * 0.5 + 4;
    for (let i = 0; i < postCount; i++) {
      const index = Math.floor(i / 2);
      const side = i % 2 === 0 ? -1 : 1;
      const along = (index - postCount / 4 + 0.5) * postSpacing;
      placement.makeTranslation(side * edge, 0, along);
      posts.setMatrixAt(i, placement);
    }
    posts.instanceMatrix.needsUpdate = true;
    group.add(posts);

    group.add(createRunwayMarkings(this.scenario));

    group.position.set(
      runway.x,
      this.runwayElevation + ALZADO_PISTA_DE_JUGUETE,
      runway.z,
    );
    group.rotation.y = -(runway.heading * Math.PI) / 180;
    group.updateMatrix();
    group.matrixAutoUpdate = false;
    return group;
  }

  /**
   * Cuánto sol recibe la ladera de un nudo, de 0 (a contraluz) a 1 (de cara).
   *
   * La normal sale del gradiente del campo de alturas, que ya está en
   * memoria, así que esto es aritmética y no geometría. El resultado se
   * mezcla en el color del vértice: laderas al sol más claras y cálidas, en
   * sombra más oscuras y frías. Es lo que hace que un valle se lea como un
   * valle sin una sola sombra proyectada.
   */
  private sunlightAt(
    row: number,
    col: number,
    sun: { x: number; y: number; z: number },
  ): number {
    const max = this.resolution - 1;
    const left =
      this.heights[row * this.resolution + clampInt(col - 1, 0, max)] ?? 0;
    const right =
      this.heights[row * this.resolution + clampInt(col + 1, 0, max)] ?? 0;
    const up =
      this.heights[clampInt(row - 1, 0, max) * this.resolution + col] ?? 0;
    const down =
      this.heights[clampInt(row + 1, 0, max) * this.resolution + col] ?? 0;

    // Normal sin normalizar: (-dh/dx, 1, -dh/dz) con el paso de malla.
    const nx = -(right - left) / (2 * this.step);
    const nz = -(down - up) / (2 * this.step);
    const length = Math.sqrt(nx * nx + 1 + nz * nz);

    const dot = (nx * sun.x + sun.y + nz * sun.z) / length;
    // Medio Lambert: nunca llega a negro, que a contraluz quedaría muerto.
    return clamp01(0.5 + 0.5 * dot);
  }

  /** Pendiente aproximada, 0 llano, 1 muy inclinado. */
  private slopeAt(row: number, col: number): number {
    const max = this.resolution - 1;
    const left =
      this.heights[row * this.resolution + clampInt(col - 1, 0, max)] ?? 0;
    const right =
      this.heights[row * this.resolution + clampInt(col + 1, 0, max)] ?? 0;
    const up =
      this.heights[clampInt(row - 1, 0, max) * this.resolution + col] ?? 0;
    const down =
      this.heights[clampInt(row + 1, 0, max) * this.resolution + col] ?? 0;
    const gradient = Math.hypot(right - left, down - up) / (2 * this.step);
    return Math.min(1, gradient * 1.6);
  }
}

// ── Generación del relieve ──────────────────────────────────────────────

/**
 * Genera el campo de alturas del escenario.
 *
 * Mezcla ruido suave —las lomas— con ruido de crestas —las sierras— y
 * después excava el cauce del río. El exponente sobre la altura normalizada
 * es lo que aplana los valles y deja el relieve concentrado arriba: sin él,
 * el terreno parece una manta arrugada uniforme y no un paisaje.
 */
/**
 * El relieve de verdad, si lo hay.
 *
 * Cuando el escenario trae un mapa de alturas medido, **manda él y no se genera
 * nada**: ni ruido, ni río excavado a mano, ni isla dibujada con una elipse, ni
 * semilla elegida probando mil combinaciones a ver cuál dejaba el aeropuerto a
 * su cota. El terreno es el que hay.
 *
 * Media docena de problemas que llevábamos días parcheando desaparecen de
 * golpe: el escenario de Asunción tenía el treinta y ocho por ciento bajo el
 * agua porque la lámina se comía el llano, y Tenerife necesitaba una elipse
 * escrita a mano para tener costa. Con Copernicus, Asunción va de 54 a 161 m y
 * Tenerife de −2 a 1.671: el mar sale solo.
 */
export function buildHeightfield(scenario: Scenario): Float32Array {
  if (scenario.relieve) return desdeRelieve(scenario);
  return generarHeightfield(scenario);
}

/**
 * Remuestrea el mapa medido a la malla del escenario.
 *
 * Casi siempre coinciden —el fichero se extrae con la resolución del escenario
 * a propósito—, pero se interpola igual: cambiar `segments` sin volver a
 * extraer es lo primero que va a pasar, y no puede romper nada.
 */
function desdeRelieve(scenario: Scenario): Float32Array {
  const { datos, resolucion } = scenario.relieve!;
  const resolution = scenario.segments + 1;
  const heights = new Float32Array(resolution * resolution);
  const escala = (resolucion - 1) / (resolution - 1);

  const muestra = (col: number, fila: number): number => {
    const c = Math.max(0, Math.min(resolucion - 1, col));
    const f = Math.max(0, Math.min(resolucion - 1, fila));
    return datos[f * resolucion + c]!;
  };

  for (let fila = 0; fila < resolution; fila++) {
    const fy = fila * escala;
    const f0 = Math.floor(fy);
    const ty = fy - f0;
    for (let col = 0; col < resolution; col++) {
      const fx = col * escala;
      const c0 = Math.floor(fx);
      const tx = fx - c0;
      const a = muestra(c0, f0) * (1 - tx) + muestra(c0 + 1, f0) * tx;
      const b = muestra(c0, f0 + 1) * (1 - tx) + muestra(c0 + 1, f0 + 1) * tx;
      heights[fila * resolution + col] = a * (1 - ty) + b * ty;
    }
  }
  return heights;
}

function generarHeightfield(scenario: Scenario): Float32Array {
  if (scenario.isla) return generarIsla(scenario, scenario.isla);
  const resolution = scenario.segments + 1;
  const heights = new Float32Array(resolution * resolution);
  const noise = new ValueNoise2D(scenario.seed);
  const step = scenario.size / scenario.segments;
  const half = scenario.size / 2;

  for (let row = 0; row < resolution; row++) {
    const z = -half + row * step;
    for (let col = 0; col < resolution; col++) {
      const x = -half + col * step;
      const nx = (x / scenario.size) * scenario.reliefScale;
      const nz = (z / scenario.size) * scenario.reliefScale;

      const rolling = noise.fbm(nx * 4 + 3.1, nz * 4 + 7.9, 6);
      const ridges = noise.ridged(nx * 5.5 - 11.3, nz * 5.5 + 2.7, 5);
      const mixed =
        rolling * (1 - scenario.ridgeMix) + ridges * scenario.ridgeMix;

      let height = Math.pow(clamp01(mixed), 1.45) * scenario.reliefHeight;
      height -= riverCarve(x, z, scenario, noise);
      // Suelo del cauce. Sin este tope el río excava un cañón de decenas de
      // metros bajo el nivel del agua y el valle deja de parecer un valle.
      heights[row * resolution + col] = Math.max(
        height,
        scenario.waterLevel - 32,
      );
    }
  }

  return heights;
}

/**
 * El relieve de una isla inventada: el mismo recorrido de nudos, con la isla
 * en vez del ruido suelto. Ver `isla-inventada.ts`.
 */
function generarIsla(scenario: Scenario, isla: IslaInventada): Float32Array {
  const resolution = scenario.segments + 1;
  const heights = new Float32Array(resolution * resolution);
  const preparada = prepararIsla(isla, scenario.seed);
  const step = scenario.size / scenario.segments;
  const half = scenario.size / 2;
  for (let row = 0; row < resolution; row++) {
    const z = -half + row * step;
    for (let col = 0; col < resolution; col++) {
      const x = -half + col * step;
      heights[row * resolution + col] = alturaDeLaIsla(preparada, x, z);
    }
  }
  return heights;
}

/**
 * Profundidad excavada por el río en un punto.
 *
 * El cauce serpentea con una sinusoide perturbada por el propio ruido, para
 * que no se note el seno. El corte es una campana: hondo en el centro y
 * difuminado en los bordes, que es como se ve un valle fluvial desde arriba.
 */
function riverCarve(
  x: number,
  z: number,
  scenario: Scenario,
  noise: ValueNoise2D,
): number {
  if (scenario.riverWidth <= 0) return 0;

  const t = x / scenario.size;
  const meander = Math.sin(t * Math.PI * 2.4) * scenario.size * 0.16;
  const wobble = (noise.noise(t * 6.3, 4.2) - 0.5) * scenario.size * 0.06;
  const distance = Math.abs(z - (meander + wobble));

  const reach = scenario.riverWidth * 3.2;
  if (distance > reach) return 0;

  const falloff = 1 - distance / reach;
  return scenario.reliefHeight * 0.55 * falloff * falloff;
}

/**
 * Aplana la pista y sus alrededores.
 *
 * Se hace después de generar el relieve, no durante: hay que saber primero a
 * qué cota está el terreno donde va la pista. El difuminado del borde evita
 * el escalón de meseta que delataría el truco.
 */
function flattenRunway(
  heights: Float32Array,
  scenario: Scenario,
  elevation: number,
): void {
  const resolution = scenario.segments + 1;
  const step = scenario.size / scenario.segments;
  const half = scenario.size / 2;
  const { runway } = scenario;
  // **Los mismos ejes con los que se dibuja la pista.** Aquí ponía
  // `(sen h, +cos h)` y la pista se dibuja sobre `(sen h, −cos h)`: dos rectas
  // que se cruzan, así que se aplanaba una franja y se pintaba la pista sobre
  // otra. En el valle no se veía porque va a 90° y ahí las dos coinciden; en
  // el Chaco, a 30°, la pista quedaba sobre terreno sin tocar con 43 m de
  // desnivel a lo largo — enterrada por un extremo y **en el aire por el
  // otro**, que es justo como se veía.
  //
  // Es el fallo que dio origen a `rumbo.ts`, y este era el ejemplar que se
  // quedó sin corregir.
  const [sin, cos] = delante(runway.heading);

  // El núcleo plano se ensancha hasta cubrir al menos un par de celdas de
  // la malla. Una pista de 30 m sobre una malla de 36 m por celda no llegaría
  // a poner ningún nudo a la cota de la pista, y quedaría un lomo por el
  // centro con el que el avión tropieza al despegar.
  // Se suma una celda entera para que la superficie pintada de la pista
  // caiga completa dentro de la zona plana, bordes incluidos.
  const alongCore = Math.max(runway.length * 0.5, step * 1.5) + step;
  const acrossCore = Math.max(runway.width * 0.5, step * 1.5) + step;
  const alongReach = alongCore + 260;
  const acrossReach = acrossCore + 190;

  for (let row = 0; row < resolution; row++) {
    const z = -half + row * step - runway.z;
    for (let col = 0; col < resolution; col++) {
      const x = -half + col * step - runway.x;
      // Coordenadas locales de pista: a lo largo y a lo ancho.
      const along = x * sin + z * cos;
      const across = x * cos - z * sin;
      if (Math.abs(along) > alongReach || Math.abs(across) > acrossReach)
        continue;

      const weight = Math.min(
        smoothFalloff(Math.abs(along), alongCore, alongReach),
        smoothFalloff(Math.abs(across), acrossCore, acrossReach),
      );
      if (weight <= 0) continue;

      const index = row * resolution + col;
      const current = heights[index] ?? 0;
      heights[index] = current + (elevation - current) * weight;
    }
  }
}

/** 1 dentro del núcleo, 0 fuera del alcance, transición suave entre medias. */
/**
 * Aplana el terreno bajo un aeródromo real, respetando el perfil de su pista.
 *
 * Un aeródromo no es una pista suelta: son cincuenta calles de rodaje y
 * veinte plataformas repartidas por un par de kilómetros. Aplanarlo pista a
 * pista dejaría lomos por debajo del pavimento, así que se aplana **la huella
 * entera** con una rampa de mezcla al borde.
 *
 * Y la cota objetivo **no es constante**: a lo largo del eje de la pista sigue
 * su pendiente real —los trece metros de caída de Asunción— y fuera de ella se
 * queda a la cota del aeródromo. Sin eso, el pavimento con pendiente quedaría
 * flotando sobre un suelo plano por un extremo y enterrado por el otro.
 */
/**
 * Cuánto sobresale el pavimento sobre el terreno aplanado, m.
 *
 * Se exporta porque **el aeródromo tiene que usar este mismo número** cuando se
 * rehace sobre el suelo real. Tenía uno propio de cinco centímetros, y a la
 * primera racha de viento el pavimento aterrizaba justo encima de la manta de
 * la fotografía: dos superficies en el mismo plano, y la pista se iba pintando
 * de gris según se recorría.
 */
export const RESALTE = 0.35;

/**
 * Lo mismo en la pista de juguete de los escenarios sin aeródromo, m. Ver
 * `resalteEn`.
 */
const ALZADO_PISTA_DE_JUGUETE = 0.15;

function flattenAerodrome(
  heights: Float32Array,
  scenario: Scenario,
  aero: Aerodrome,
  /** Cuánto se sube todo el aeródromo, en metros. Ver `reasentarAerodromo`. */
  alzado = 0,
  /**
   * El perfil de la pista a lo largo, si se conoce mejor que las cotas de los
   * umbrales: recibe cuánto se lleva recorrido de umbral a umbral, de 0 a 1, y
   * devuelve la cota.
   *
   * Existe porque **una pista no es una recta**. Interpolando entre las dos
   * cotas de OurAirports, la fotografía de Tenerife Norte se aparta más de
   * metro y medio en la sexta parte de los puntos, y taparla obligaba a subir
   * el aeródromo entero dos metros: quedaba flotando, con un escalón de dos
   * metros en el filo del asfalto.
   */
  perfil: ((t: number) => number) | null = null,
): void {
  const resolution = scenario.segments + 1;
  const step = scenario.size / scenario.segments;
  const half = scenario.size / 2;
  const base = (aero.elevationM ?? 0) + alzado;

  // **La huella no es un círculo: es una banda a lo largo de la pista.**
  //
  // Aplanando en redondo alrededor del punto de referencia salía un disco liso
  // de cuatro kilómetros que desde el aire se veía como lo que era: un disco.
  // Un aeropuerto de verdad es una terraza alargada, porque lo que hubo que
  // explanar fue la pista y lo que la rodea.
  //
  // El ancho de la banda **sale de los datos**, no de un número puesto a mano:
  // se mide qué es lo más apartado del eje que hay que sostener. En Tenerife
  // Norte es un edificio a 394 m; en Silvio Pettirossi, una plataforma a 850.
  const { eje, nucleo } = bandaDelAerodromo(aero, step);

  // Perfil de la pista principal, para la cota a lo largo del eje.
  const pista = aero.runways[0];
  const umbrales = pista
    ? Object.values(pista.thresholds).filter(
        (u): u is NonNullable<typeof u> =>
          u !== null && u.xy !== null && u.elevM !== null,
      )
    : [];
  const [a, b] = umbrales;
  const nudos = a && b ? nudosDelPerfil(a, b) : [];

  const cota = (x: number, z: number): number => {
    if (!a || !b) return base;
    const ax = a.xy![0];
    const ay = a.xy![1];
    const dx = b.xy![0] - ax;
    const dy = b.xy![1] - ay;
    const largo2 = dx * dx + dy * dy || 1;
    const t = Math.max(
      0,
      Math.min(1, ((x - ax) * dx + (z - ay) * dy) / largo2),
    );
    if (perfil) return perfil(t) + alzado;
    return cotaEnElPerfil(nudos, t) + alzado;
  };

  // Cuánto tiene que moverse el terreno para recibir al aeródromo. Si el
  // relieve de alrededor ya estaba a su cota, el margen de cuatrocientos
  // metros sobra; si el aeródromo está en una meseta a seiscientos metros y
  // el ruido dejó el llano a doscientos, cuatrocientos metros de mezcla son
  // **un acantilado de cuatrocientos por cuatrocientos**, y el juego pone un
  // muro alrededor del aeropuerto.
  //
  // Así que la mezcla se estira con el desnivel, a razón de ocho a uno: una
  // cuesta empinada, de las que hay de verdad subiendo a La Laguna, pero
  // cuesta y no pared. Con tope, porque estirarla sin límite deja alrededor
  // del aeropuerto un disco liso que desde el aire canta.
  const bordeX = nucleo + 400;
  const desnivel = Math.abs(
    cota(0, 0) - sampleGrid(heights, resolution, step, half, bordeX, 0),
  );
  const alcance = nucleo + Math.max(400, Math.min(desnivel * 8, 1800));

  /*
   * **Y el mar se queda en el mar.** La banda va a los dos lados de la pista
   * con el ancho de lo más apartado que haya que sostener, y ese algo casi
   * siempre está en el lado de tierra: la plataforma de Fuerteventura, a
   * medio kilómetro al oeste del eje. En el lado del mar la banda y su rampa
   * subían el fondo a la cota del aeródromo, y quedaba una meseta de
   * diecisiete metros metida en el agua con la fotografía del mar estirada
   * encima —que junto a la costa el PNOA trae a cuadros de colores—: «una
   * tira de cuadrados marrones, granates y negros sobre el mar», llegando a
   * Fuerteventura. Pasaba en los siete aeropuertos de Canarias con la costa
   * junto a la pista, de cuarenta y ocho nudos en Tenerife Sur a más de tres
   * mil en Lanzarote.
   *
   * Así que un nudo que el mapa medido pone bajo el agua solo se sube si
   * tiene pavimento encima o a dos nudos, que eso sí hay que sostenerlo: una
   * pista ganada al mar que el mapa no llegara a ver no puede quedarse
   * colgando. Todo lo demás es mar, y lo pinta el agua. La caja es solo para
   * no preguntar al pavimento por cada nudo del mar abierto.
   *
   * Y a dos nudos **también de la plataforma**, que la rejilla interpola
   * entre nudos: uno solo de mar junto al borde baja el suelo de toda la
   * celda que pisa la plataforma. Ver `cercaDelPavimento`.
   */
  const nivel = scenario.waterLevel;
  const sostener = step * 2;
  const caja = cajaDelPavimento(aero, sostener);

  for (let row = 0; row < resolution; row++) {
    const mundoZ = -half + row * step;
    for (let col = 0; col < resolution; col++) {
      const mundoX = -half + col * step;
      // Coordenadas del fichero: su origen es el punto de referencia del
      // aeropuerto, que está en el (0, 0) del mundo, y su Y apunta al norte.
      const x = mundoX;
      const z = -mundoZ;
      // Distancia **al eje de la pista**, no al punto de referencia.
      const d = eje.length ? aLaPolilinea([x, z], eje) : Math.hypot(x, z);
      if (d >= alcance) continue;
      const peso = smoothFalloff(d, nucleo, alcance);
      const i = row * resolution + col;
      if (
        heights[i]! <= nivel &&
        !(
          x >= caja.x0 &&
          x <= caja.x1 &&
          z >= caja.y0 &&
          z <= caja.y1 &&
          cercaDelPavimento(aero, [x, z], sostener)
        )
      )
        continue;
      // El terreno se aplana un pelín **por debajo** del pavimento. A la
      // misma cota exacta, el asfalto queda enterrado por el redondeo de la
      // malla y no se ve nada. Un firme real también sobresale de su
      // explanada, así que además es lo que toca.
      heights[i] = heights[i]! * (1 - peso) + (cota(x, z) - RESALTE) * peso;
    }
  }
}

/**
 * La huella del aeródromo: su eje y hasta dónde llega el núcleo llano.
 *
 * **No es un círculo: es una banda a lo largo de la pista.** Aplanando en
 * redondo alrededor del punto de referencia sale un disco liso de cuatro
 * kilómetros que desde el aire se ve como lo que es. Un aeropuerto de verdad
 * es una terraza alargada, porque lo que hubo que explanar fue la pista y lo
 * que la rodea.
 *
 * El ancho sale de los datos, no de un número a mano: se mide qué es lo más
 * apartado del eje que hay que sostener. En Tenerife Norte es un edificio a
 * 394 m; en Silvio Pettirossi, una plataforma a 850.
 */
function bandaDelAerodromo(
  aero: Aerodrome,
  step: number,
): { eje: readonly Punto[]; nucleo: number } {
  const eje = aero.runways[0]?.centerline ?? [];
  let lateral = 0;
  const mirar = (pts: readonly Punto[]) => {
    for (const p of pts) lateral = Math.max(lateral, aLaPolilinea(p, eje));
  };
  for (const t of aero.taxiways) mirar(t.path);
  for (const a of aero.aprons) mirar(a.polygon);
  for (const b of aero.buildings) mirar(b.polygon);
  mirar(aero.windsocks);
  return { eje, nucleo: (eje.length ? lateral : 0) + step * 2 + 60 };
}

/**
 * Lo que abarca el pavimento de un aeródromo, en los ejes de su fichero,
 * ensanchado `margen` metros y medio ancho de lo más ancho que tenga. Ver «el
 * mar se queda en el mar» en `flattenAerodrome`.
 */
function cajaDelPavimento(
  aero: Aerodrome,
  margen: number,
): { x0: number; x1: number; y0: number; y1: number } {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  const mirar = (pts: readonly Punto[]): void => {
    for (const [x, y] of pts) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  };
  // Con los anchos que da por buenos `enElPavimento` cuando faltan.
  let ancho = 45;
  for (const p of aero.runways) {
    mirar(p.centerline);
    ancho = Math.max(ancho, p.widthM ?? 0);
  }
  for (const t of aero.taxiways) {
    mirar(t.path);
    ancho = Math.max(ancho, t.widthM ?? 0);
  }
  for (const a of aero.aprons) mirar(a.polygon);
  const mas = ancho / 2 + margen;
  return { x0: x0 - mas, x1: x1 + mas, y0: y0 - mas, y1: y1 + mas };
}

/** Cota de la malla en un punto del mundo, por vecino más cercano. */
function sampleGrid(
  heights: Float32Array,
  resolution: number,
  step: number,
  half: number,
  x: number,
  z: number,
): number {
  const col = Math.round((x + half) / step);
  const row = Math.round((z + half) / step);
  if (col < 0 || row < 0 || col >= resolution || row >= resolution) return 0;
  return heights[row * resolution + col]!;
}

function smoothFalloff(distance: number, core: number, reach: number): number {
  if (distance <= core) return 1;
  if (distance >= reach) return 0;
  const t = 1 - (distance - core) / (reach - core);
  return t * t * (3 - 2 * t);
}

// ── Color ───────────────────────────────────────────────────────────────

/**
 * Color de un vértice según su altitud, su pendiente y la mancha de color
 * que le toca.
 *
 * Las bandas de altitud dan el aspecto ilustrado que buscamos, pero solo si
 * se distinguen: la banda no se elige a secas, se mezcla un poco con la
 * vecina en el borde para que la transición se lea como pincelada y no como
 * escalón de mapa topográfico.
 *
 * La pendiente desatura hacia roca, que es lo que hace que un barranco se
 * lea como barranco sin textura ninguna. Y la mancha de baja frecuencia
 * rompe la uniformidad: sin ella, dos laderas a la misma altura salen
 * exactamente del mismo color y se nota que lo ha pintado una máquina.
 */
function colourFor(
  height: number,
  slope: number,
  scenario: Scenario,
  variation: number,
  sunlight: number,
  out: Color,
  /** Si ese nudo queda bajo el agua. Ver `esAguaDeCasa` en el horizonte. */
  agua = height < scenario.waterLevel,
  /**
   * De qué lado del viento cae, de uno —barlovento— a menos uno —sotavento—.
   * Solo lo pasa la isla inventada; ver `ladoDelViento`.
   */
  viento = 0,
  /** Cuánto de cauce de barranco, de cero a uno. Ver `barrancoEn`. */
  cauce = 0,
  /** Lo que solo tiene una isla volcánica. Ver `Volcan`. */
  volcan: Volcan | null = null,
): void {
  const bands = scenario.bands;
  let index = 0;
  for (let i = 0; i < bands.length; i++) {
    if (height >= bands[i]!.from) index = i;
  }

  const current = bands[index]!;
  out.setHex(current.colour);

  // Difuminado hacia la banda siguiente en el último tramo antes del salto.
  const next = bands[index + 1];
  if (next) {
    const span = next.from - current.from;
    const progress = span > 0 ? (height - current.from) / span : 0;
    if (progress > 0.72) {
      BLEND.setHex(next.colour);
      out.lerp(BLEND, ((progress - 0.72) / 0.28) * 0.5);
    }
  }

  if (volcan) {
    // La piedra de una isla volcánica es basalto, oscuro, y en las paredes
    // se ven las coladas apiladas: capas pardas y rojizas entre las negras.
    // Con la roca de los demás —un gris claro, de caliza o de granito— las
    // paredes salían grises y lisas, y la isla, de arena.
    const capa = 0.5 + 0.5 * Math.sin(height / 17 + variation * 7);
    BLEND.copy(BASALTO).lerp(TOBA, capa * 0.6);
    out.lerp(BLEND, Math.pow(slope, 1.15) * 0.88);
  } else out.lerp(ROCK, Math.pow(slope, 1.15) * 0.8);

  // El lado verde y el lado seco. El verde se pega donde se pega la nube del
  // alisio, a media ladera; el seco baja hasta la costa. Menos en la roca
  // pelada, que es roca a los dos lados.
  //
  // Y el verde es monte cerrado, no un tinte: en una isla del alisio, el lado
  // de la nube es un bosque continuo de laurisilva que desde el aire se ve
  // como un terciopelo oscuro, y el seco no es arena sino tierra parda y
  // rojiza con tabaibas. Con un tinte de un tercio, la isla salía beige con
  // árboles sueltos encima: una duna.
  if (viento !== 0 && !agua && height > scenario.waterLevel + 6) {
    const roca = 1 - Math.min(1, slope * 1.4);
    if (viento > 0) {
      const nube = Math.min(1, Math.max(0, (height - 120) / 260)) *
        Math.min(1, Math.max(0, (1050 - height) / 250));
      out.lerp(BARLOVENTO, Math.min(1, viento * 1.3) * (0.45 + 0.5 * nube) * roca);
    } else out.lerp(SOTAVENTO, Math.min(1, -viento * 1.3) * 0.6 * roca);
  }
  // Y el fondo del barranco, verde hasta en el lado seco.
  if (cauce > 0 && !agua) out.lerp(CAUCE, cauce * 0.5);

  // La mancha mueve la luminosidad arriba y abajo, y de paso empuja un poco
  // hacia el verde húmedo las zonas bajas de cada mancha.
  const shade = 0.86 + variation * 0.3;
  out.multiplyScalar(shade);
  // En la isla, el verde húmedo y el monte de las manchas solo donde llega la
  // nube: una mancha de bosque en el lado seco pintaría lluvia donde no llueve.
  const humedo = volcan ? clamp01(0.25 + viento) : 1;
  if (variation < 0.42) out.lerp(DAMP, (0.42 - variation) * 0.5 * humedo);

  // Y donde la mancha es alta, monte: verde de dosel, más oscuro y más
  // saturado. Desde tres mil metros un bosque no se ve como árboles sueltos,
  // se ve como una mancha de color distinta, y eso es lo que pinta esta
  // línea. Los árboles de verdad solo hacen falta cerca.
  if (variation > 0.58) out.lerp(CANOPY, (variation - 0.58) * 1.5 * humedo);

  if (volcan && !agua) {
    // Lo que no sale de ninguna banda: la lava reciente, negra, que corta la
    // ladera de arriba abajo; los conos de picón, rojizos y con la boca
    // oscura; la fajana, colada vieja con matorral; y la franja de la pista,
    // tierra apisonada y clara alrededor del asfalto, que es lo que hace que
    // una pista se vea desde lejos: una raya clara con otra oscura dentro.
    if (volcan.colada > 0) out.lerp(MALPAIS, volcan.colada * 0.95);
    // Y la cumbre, de ceniza y lapilli oscuros: por encima de la nube no
    // crece el monte, y lo que queda a la vista es lo que echó el volcán.
    if (height > 800) out.lerp(CENIZA, clamp01((height - 800) / 200) * 0.55);
    if (volcan.cono > 0) {
      out.lerp(PICON, Math.min(1, volcan.cono * 2.2) * 0.65);
      if (volcan.cono > 0.65) out.lerp(MALPAIS, ((volcan.cono - 0.65) / 0.35) * 0.6);
    }
    if (volcan.fajana > 0) out.lerp(FAJANA, volcan.fajana * 0.7);
    if (volcan.franja > 0) out.lerp(FRANJA, volcan.franja * 0.9);
  }

  // Y la orientación al sol, que es lo que da el volumen. La ladera de
  // enfrente se calienta hacia el ocre; la de espaldas se enfría hacia el
  // azul de la sombra, que es lo que hace el cielo en un valle de verdad.
  //
  // En la isla, menos: a veinticinco grados sur el sol del mediodía está casi
  // en la vertical y le da de lleno a casi todo, y con la cuenta de los demás
  // todo lo que le miraba subía un veinte por ciento y se iba hacia el ocre
  // claro. Ahí estaba la mitad de la duna.
  //
  // Y el calor y el frío, como tinte y no mezclando con un color claro: el
  // color se mezcla en lineal, y un diez por ciento de ocre claro sobre el
  // verde oscuro del monte lo dejaba en oliva —medido en las fotos con la
  // Intel, 91, 85, 56—. Multiplicando, lo oscuro sigue oscuro.
  if (volcan) {
    out.multiplyScalar(0.7 + sunlight * 0.4);
    const calor = sunlight > 0.62 ? (sunlight - 0.62) * 0.3 : 0;
    const frio = sunlight < 0.62 ? (0.62 - sunlight) * 0.5 : 0;
    out.r *= 1 + calor * 0.6 - frio * 0.3;
    out.b *= 1 - calor * 0.6 + frio * 0.4;
  } else {
    out.multiplyScalar(0.72 + sunlight * 0.5);
    if (sunlight > 0.62) out.lerp(WARM, (sunlight - 0.62) * 0.5);
    else out.lerp(COOL, (0.62 - sunlight) * 0.55);
  }

  // Bajo el agua se apaga: no se ve el fondo pero tampoco se ve un prado
  // verde debajo de un río, que es lo que pasaría sin esto.
  if (agua) out.lerp(DEEP, 0.6);
}

/**
 * **La pendiente que pinta roca en la isla inventada**, más tarde que en el
 * resto.
 *
 * Una isla volcánica es empinada entera: su ladera de siempre anda por los
 * diecisiete grados, y con la cuenta de los demás escenarios —pensada para
 * lomas— eso ya era un tercio de roca. Vista con la Intel, la isla salía
 * entera de un pardo claro, sin el verde de las bandas ni el lado verde del
 * alisio. Aquí la roca empieza pasados esos diecisiete grados y es entera a
 * los treinta y tantos: las paredes de los barrancos y los acantilados, que
 * es donde se ve la piedra en una isla de verdad.
 */
function pendienteDeIsla(pendiente: number): number {
  return Math.max(0, (pendiente - 0.5) / 0.5);
}

/**
 * Lo que solo tiene una isla volcánica, nudo a nudo, de cero a uno: picón,
 * malpaís, fajana y la franja de la pista. Ver `conoEn`, `coladaEn` y
 * `fajanaEn` en `isla-inventada.ts`.
 */
interface Volcan {
  cono: number;
  colada: number;
  fajana: number;
  franja: number;
}

/**
 * **La franja de la pista de la isla**, m a cada lado del eje: la tierra
 * despejada y apisonada que rodea el asfalto, como en cualquier campo de
 * verdad. En la isla hace además lo que el asfalto solo no podía: el firme
 * pardo de siempre sobre una ladera parda no se veía en final a dos
 * kilómetros.
 */
const FRANJA_DE_PISTA = 55;

const WARM = new Color(0xd9c48a);
const BARLOVENTO = new Color(0x243f22);
const SOTAVENTO = new Color(0x61442f);
const BASALTO = new Color(0x3d3935);
const TOBA = new Color(0x6c4c3a);
const MALPAIS = new Color(0x2a2826);
const CENIZA = new Color(0x403835);
const PICON = new Color(0x58301f);
const FAJANA = new Color(0x4a443d);
const FRANJA = new Color(0xa39a86);
const CAUCE = new Color(0x3f5733);
const COOL = new Color(0x4a6480);
const ROCK = new Color(0x9b9186);
const DEEP = new Color(0x27485a);
const DAMP = new Color(0x38663f);
const CANOPY = new Color(0x27502e);
const BLEND = new Color();

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function clampInt(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

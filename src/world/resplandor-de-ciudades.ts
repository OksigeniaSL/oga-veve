/**
 * **El resplandor de las ciudades en el cielo de noche**: la cúpula de luz
 * que levanta una ciudad sobre su horizonte y que apaga, cerca de ella, las
 * estrellas débiles, la Vía Láctea y las Nubes de Magallanes (#179).
 *
 * Las luces de la ciudad eran puntos en el suelo y no aclaraban el cielo: la
 * Vía Láctea se veía igual sobre Asunción que en pleno Chaco. Y de verdad no
 * es así. Desde el centro de Asunción no se ve; desde el Chaco, a ciento
 * cincuenta kilómetros, cruza el cielo entero. Y lo primero que se ve al
 * acercarse de noche a una ciudad, antes que sus luces, es su resplandor en
 * el horizonte.
 *
 * ## Las cuentas, y de dónde salen
 *
 * - **Cuánto aclara una ciudad**: la ley de Walker (M. F. Walker, 1977, «The
 *   effects of urban lighting on the brightness of the night sky», *PASP* 89,
 *   405-409). Medida con fotómetro alrededor de ciudades de California: el
 *   cielo a 45° de altura **mirando hacia la ciudad** aclara, sobre el cielo
 *   natural, `I = C·P·D^−2,5`, con `P` la población y `D` la distancia en
 *   kilómetros. La luz de una ciudad va con su población (su apartado II) y
 *   cae con la distancia a la potencia −2,5 (su tabla III y su figura 2).
 *   `C` sale de su tabla IV: las cuatro distancias a las que King City,
 *   Salinas, San José y el condado de Santa Clara aclaran el cielo 0,2
 *   magnitudes. Ver `C_DE_WALKER`.
 * - **Hacia dónde**: la luz de la ciudad sube, y el aire que hay sobre quien
 *   mira la desvía hacia sus ojos. Es la misma dispersión que aclara el cielo
 *   con la Luna, con la ciudad en el papel de una Luna en el horizonte: la de
 *   Rayleigh, casi igual hacia todos lados, y la de los aerosoles, que se
 *   amontona hacia donde viene la luz (Krisciunas y Schaefer, 1991, ver
 *   `luz-de-la-luna.ts`). Por eso el cielo aclara mucho más **sobre el
 *   horizonte de la ciudad** —la cúpula— y algo en el cenit. Y más cerca del
 *   horizonte, porque se mira a través de más aire.
 * - **Lo que se apaga**: con el cielo `1 + I` veces más claro, una mancha
 *   tenue —la Vía Láctea, las Nubes— se queda con `1/(1 + I)` de su
 *   contraste, como con la Luna. Y las estrellas: el límite a simple vista
 *   baja con el brillo del cielo según el umbral de contraste del ojo de
 *   Crumey (2014, «Human contrast threshold and astronomical visibility»,
 *   *MNRAS* 442, 2600, su ecuación 53, con los datos de Blackwell). Ver
 *   `cuantoBajaElLimite`.
 *
 * ## Y cómo se comprueba
 *
 * Contra el atlas mundial del brillo artificial del cielo (Falchi y otros,
 * 2016, «The new world atlas of artificial night sky brightness», *Science
 * Advances* 2, e1600377). Ver `LUZ_POR_HABITANTE` y las pruebas.
 *
 * ## En Canarias, la Ley del Cielo y el mar de nubes
 *
 * Walker midió en California, y sobre los observatorios de Canarias se
 * equivoca por arriba: daba el cielo del Teide dos veces más claro que el
 * natural, y el del Roque de los Muchachos, 0,4 veces. De verdad son de los
 * más oscuros del mundo, por dos cosas que Walker no conoce. Una es la ley:
 * la Ley 31/1988 limita el alumbrado de La Palma entera y de la parte de
 * Tenerife que se ve desde ella, ver `LUZ_BAJO_LA_LEY`. La otra es el mar de
 * nubes: con la capa por debajo, la luz de la costa se queda debajo, ver
 * `loQueDejaPasarLaCapa`.
 *
 * ## Lo que no es
 *
 * No es una textura ni una imagen de nadie: la cúpula del cielo y las
 * estrellas lo cuentan en su sombreador con cuatro ciudades —las que más
 * aclaran desde donde está el ojo— y lo que suman las demás. De día, nada:
 * las luces se encienden con el sol, ver `encendidoSegunElSol`.
 */

import type { CapaDeNubes } from "./capa-de-nubes";
import { GRADO } from "./cielo-de-noche";
import { FOCOS_DE_LUZ, type FocoDeLuz, type IslaDeLaLey } from "./focos-de-luz";
import { EXTINCION_V, masaDeAireDelCielo } from "./luz-de-la-luna";

export type { FocoDeLuz };

/** Kilómetros por grado de latitud: el radio medio de la Tierra, 6371 km. */
export const KM_POR_GRADO = (6371 * Math.PI) / 180;

/**
 * **El cielo aclara 0,2 magnitudes**: lo que Walker tomó como lo más que se
 * le podía consentir a un observatorio, en veces el cielo natural.
 */
export const DOS_DECIMAS = Math.pow(10, 0.4 * 0.2) - 1;

/**
 * **La tabla IV de Walker (1977)**: población (1975) y distancia en km a la
 * que el cielo a 45° hacia la ciudad aclara 0,2 magnitudes.
 */
export const TABLA_IV_DE_WALKER: readonly { nombre: string; poblacion: number; km: number }[] = [
  { nombre: "King City", poblacion: 4320, km: 10.0 },
  { nombre: "Salinas", poblacion: 68600, km: 27 },
  { nombre: "San José", poblacion: 547500, km: 66 },
  { nombre: "Condado de Santa Clara", poblacion: 1190030, km: 95 },
];

/**
 * **La constante de Walker**: la que pone sus cuatro ciudades de la tabla IV
 * en su sitio, la media de sus logaritmos. Sale 0,0134: el «0,01» con el que
 * se suele citar la ley, con las cifras de su tabla.
 */
export const C_DE_WALKER = Math.pow(
  10,
  TABLA_IV_DE_WALKER.reduce(
    (s, c) => s + Math.log10((DOS_DECIMAS * Math.pow(c.km, 2.5)) / c.poblacion),
    0,
  ) / TABLA_IV_DE_WALKER.length,
);

/**
 * **La luz por habitante, frente a la de California en 1976.**
 *
 * Walker lo dice en su conclusión: la ley vale «en regiones de desarrollo
 * económico y técnica de alumbrado parecidos». Asunción en 2022 no es San
 * José en 1976, así que su nivel se comprueba con el atlas de Falchi y otros
 * (2016), su tabla 2: en Paraguay, el cielo artificial pasa de 688 µcd/m²
 * —cuatro veces el natural, donde ya no se ve la Vía Láctea— en el 0,6 % del
 * país (unos 2400 km²) y de 3000 µcd/m² —diecisiete veces, donde el ojo ya no
 * se hace a la oscuridad— en el 0,1 % (unos 400 km²); y por gente, el 55,0 %
 * de los paraguayos vive con el cenit por encima de lo primero y el 34,7 %
 * por encima de lo segundo. Con la constante de Walker tal cual salen el
 * 59 % y el 46 %: Paraguay echa al cielo **la mitad de luz por habitante**
 * que la California de 1976. Con la mitad salen el 56 % y el 33 %, y unos
 * 3100 y 380 km². Ver las pruebas.
 *
 * Los demás no tienen número: el atlas da cada país entero, y para
 * comprobarlo habría que tener todas sus ciudades. Argentina y Brasil, las
 * del otro lado de la frontera, y España, con la de Walker; salvo lo que
 * alumbra bajo la Ley del Cielo, ver `LUZ_BAJO_LA_LEY`.
 */
export const LUZ_POR_HABITANTE: Readonly<Partial<Record<string, number>>> = {
  PY: 0.5,
};

/**
 * **La luz por habitante bajo la Ley del Cielo**, frente a la de Walker.
 *
 * La Ley 31/1988 sobre protección de la calidad astronómica de los
 * observatorios del Instituto de Astrofísica de Canarias, y su reglamento
 * (Real Decreto 243/1992, con lo que le cambió el 580/2017), mandan en el
 * alumbrado de La Palma entera y de la parte de Tenerife que se ve desde La
 * Palma: ninguna luminaria echa luz por encima del horizonte (sus artículos 6
 * y 8); en las calles, sodio de baja presión, el amarillo de una sola raya, y
 * el de alta solo donde se autorice (el 9); menos del 15 % de la radiancia por
 * debajo de 440 nm (el 7); desde medianoche, las calles a un tercio, y los
 * monumentos, los campos de deporte y los anuncios, apagados (del 11 al 14).
 *
 * La ley no da cuánta luz llega al cielo con eso: dice cómo se alumbra, no
 * cuánto. Así que la cifra sale de lo medido en cada observatorio, y es una
 * calibración, dicha así. Lleva dentro todo lo que Walker no sabe de cada
 * sitio —la ley, pero también el relieve de cada isla y el aire limpio de
 * encima de la inversión—, y no se puede separar con lo que hay medido. Es la
 * media de la noche: lo de medianoche va dentro.
 *
 * - **La Palma, 0,014.** En el Roque de los Muchachos, la luz artificial suma
 *   un 2 % al cielo natural del cenit (Alarcón, Serra-Ricart, Lemes-Perera y
 *   Mallorquín, 2021, «Natural night sky brightness during solar minimum»,
 *   *The Astronomical Journal* 162, 25: la mediana de las noches despejadas
 *   de 2018 y 2019 en la cumbre, con mar de nubes y sin él, con un fotómetro
 *   TESS; y el IAC da menos de 0,03 magnitudes, un 2,8 %). Walker pone allí
 *   1,5 centésimas de las otras islas, del horizonte del este; las 0,5 que
 *   quedan son de La Palma, que con Walker tal cual daría 0,38. Con el 2,8 %
 *   del IAC saldría 0,035.
 * - **La parte de Tenerife que mira a La Palma, 0,27.** En el Observatorio
 *   del Teide, con el cielo despejado, la luz artificial del cenit en la
 *   banda V es la misma que la natural, y las ciudades de esa parte que están
 *   aquí —La Orotava, Los Realejos, el Puerto de la Cruz, Icod, Tacoronte y
 *   Adeje— dan el 34,0 % (Aubé, Simoneau, Muñoz-Tuñón, Díaz-Castro y
 *   Serra-Ricart, 2020, «Restoring the night sky darkness at Observatorio del
 *   Teide: first application of the model Illumina version 2», *MNRAS*,
 *   doi:10.1093/mnras/staa2113, sus tablas 5 y 6: el modelo Illumina con cada
 *   farola de la isla, comprobado con lo que mide el ASTMON). Walker tal cual
 *   da por ellas 1,26 veces el natural; Aubé y otros, 0,34.
 *
 * Las dos no salen iguales, y con lo medido no se puede decir por qué: puede
 * ser la ley —en La Palma manda en la isla entera desde 1988; en Tenerife, en
 * una parte—, el relieve o el aire. Fuera de la zona, Tenerife sigue con la de
 * Walker, como el resto de España.
 */
export const LUZ_BAJO_LA_LEY: Readonly<Record<IslaDeLaLey, number>> = {
  "La Palma": 0.014,
  Tenerife: 0.27,
};

/**
 * **La densidad de una ciudad**, habitantes por km²: la de Asunción en el
 * censo de 2022 (462 241 en 117 km²). Da el radio del casco de cada foco,
 * `√(P/πρ)`: dentro de la ciudad, la luz no viene de un punto.
 */
export const DENSIDAD_URBANA = 462241 / 117;

/**
 * **Lo más cerca que midió Walker**: King City, a 4,8 km. Más cerca de un
 * foco, la ley no se extrapola: la distancia que cuenta no baja de esta.
 */
export const LO_MAS_CERCA_KM = 4.8;

/**
 * **Hasta dónde se cuenta**: Walker siguió las luces de San José hasta 154 km
 * con la misma ley; más allá la curva de la Tierra tapa lo que queda, que es
 * menos de una décima del cielo natural incluso para Madrid.
 */
export const HASTA_KM = 250;

/**
 * **La altura de escala del aire**, en metros: lo que sube el ojo, deja
 * debajo aire que ya no brilla encima. A ocho mil cuatrocientos metros queda
 * la tercera parte del aire, y del resplandor.
 */
export const ESCALA_DEL_AIRE = 8400;

/** El cielo a 45° hacia la ciudad aclara `I` veces el natural: la ley de Walker. */
export function leyDeWalker(poblacion: number, km: number): number {
  return C_DE_WALKER * poblacion * Math.pow(km, -2.5);
}

/** El radio del casco de un foco, km. Ver `DENSIDAD_URBANA`. */
export function radioDelCasco(poblacion: number): number {
  return Math.sqrt(poblacion / (Math.PI * DENSIDAD_URBANA));
}

/**
 * **La dispersión de la luz en el aire** con un ángulo ρ entre la luz que
 * llega y la que sale, en grados, en unidades de 10^5,36: la de Rayleigh y la
 * de los aerosoles. Krisciunas y Schaefer (1991), ecs. 16 y 17.
 */
export function dispersion(rho: number): number {
  const r = Math.max(rho, 1);
  const c = Math.cos(r * GRADO);
  return 1.06 + c * c + Math.pow(10, 6.15 - 5.36 - r / 40);
}

/**
 * Lo mismo con la ciudad alrededor, en vez de en un sitio: el promedio de
 * la de Rayleigh por todos los rumbos a esa altura, y la de los aerosoles a
 * noventa grados.
 */
export function dispersionAlrededor(alturaGrados: number): number {
  const c = Math.cos(alturaGrados * GRADO);
  return 1.06 + 0.5 * c * c + Math.pow(10, 6.15 - 5.36 - 90 / 40);
}

/** La parte del aire que brilla mirando a `zenit` grados del cenit. Krisciunas y Schaefer (1991). */
function aireQueBrilla(zenit: number): number {
  return 1 - Math.pow(10, -0.4 * EXTINCION_V * masaDeAireDelCielo(zenit));
}

/** El cielo natural a `zenit` grados, en veces el del cenit. Krisciunas y Schaefer (1991), ec. 2. */
export function cieloNatural(zenit: number): number {
  const X = masaDeAireDelCielo(zenit);
  return Math.pow(10, -0.4 * EXTINCION_V * (X - 1)) * X;
}

/**
 * **El paso de Walker al sombreador**: por lo que se multiplica la `I` de una
 * ciudad para que, a 45° mirando hacia ella, el cielo artificial sea `I`
 * veces el natural de esa altura, en unidades del cielo natural del cenit.
 */
export const A_45_GRADOS = cieloNatural(45) / (dispersion(45) * aireQueBrilla(45));

/** Una ciudad vista desde el ojo: hacia dónde, cuánto y cómo de concentrada. */
export interface ResplandorVisto {
  /** Hacia la ciudad en horizontal, en los ejes del juego: X al este, Z al sur. */
  readonly x: number;
  readonly z: number;
  /** De 0 —el ojo dentro del casco, la luz por todos lados— a 1 —un punto en el horizonte—. */
  readonly concentrado: number;
  /** La `I` de Walker, ya con la luz por habitante y la altura del ojo. */
  readonly I: number;
}

/**
 * **Cómo ve el ojo una ciudad**: desde `lat`, `lon` y a `alturaM` metros
 * sobre el mar. `null` si está más allá de `HASTA_KM`.
 */
export function resplandorDe(
  foco: FocoDeLuz,
  lat: number,
  lon: number,
  alturaM: number,
): ResplandorVisto | null {
  const norte = (foco.lat - lat) * KM_POR_GRADO;
  const este = (foco.lon - lon) * KM_POR_GRADO * Math.cos(lat * GRADO);
  const d = Math.hypot(norte, este);
  if (d > HASTA_KM) return null;
  const R = radioDelCasco(foco.poblacion);
  const efectiva = Math.sqrt(d * d + R * R + LO_MAS_CERCA_KM * LO_MAS_CERCA_KM);
  const I =
    leyDeWalker(foco.poblacion, efectiva) *
    (foco.leyDelCielo ? LUZ_BAJO_LA_LEY[foco.leyDelCielo] : (LUZ_POR_HABITANTE[foco.pais] ?? 1)) *
    Math.exp(-Math.max(0, alturaM) / ESCALA_DEL_AIRE);
  const llano = d > 1e-6 ? d : 1;
  return { x: d > 1e-6 ? este / llano : 0, z: d > 1e-6 ? -norte / llano : -1, concentrado: d / efectiva, I };
}

/**
 * **Cuánto aclara el cielo**, en veces el natural de esa dirección: lo mismo
 * que cuenta el sombreador —ver `GLSL_DEL_RESPLANDOR`—, para las pruebas.
 * `dir` es una dirección del juego, Y arriba.
 */
export function cieloArtificialEn(
  dir: readonly [number, number, number],
  vistos: readonly ResplandorVisto[],
): number {
  const seno = Math.max(0, Math.min(1, dir[1]));
  const altura = Math.asin(seno) / GRADO;
  const zenit = 90 - altura;
  const alrededor = dispersionAlrededor(altura);
  let suma = 0;
  for (const v of vistos) {
    const c = dir[0] * v.x + dir[2] * v.z;
    const rho = Math.acos(Math.max(-1, Math.min(1, c))) / GRADO;
    const f = alrededor + (dispersion(rho) - alrededor) * v.concentrado;
    suma += v.I * A_45_GRADOS * f;
  }
  return (suma * aireQueBrilla(zenit)) / cieloNatural(zenit);
}

/** Lo que se le pasa al sombreador: las cuatro que más aclaran y lo que suman las demás. */
export interface ResplandorParaElCielo {
  /** Cuatro veces x, z, concentrado y fuerza; fuerza cero, sin ciudad. */
  readonly principales: Float32Array;
  /** Lo que suman las demás, alrededor. */
  difuso: number;
}

export const CUANTAS_PRINCIPALES = 4;

export function crearResplandorParaElCielo(): ResplandorParaElCielo {
  return { principales: new Float32Array(CUANTAS_PRINCIPALES * 4), difuso: 0 };
}

/**
 * **Lo que deja pasar la capa de nubes** de la luz de las ciudades hacia el
 * cielo de encima del ojo, de 0 a 1. El ojo y la capa, en altitudes del
 * mundo.
 *
 * Es el mar de nubes visto desde el Teide: el estratocúmulo del alisio, de
 * trescientos a seiscientos metros de grueso con la base hacia los mil,
 * tapa por debajo las ciudades de la costa. La luz que aclara el cielo sobre
 * una cumbre lejana sale de la ciudad casi rasante, a unos pocos grados, y a
 * ese ángulo cruza kilómetros de nube: no pasa nada derecho. La que pasa
 * rebotando sale por arriba hacia todos lados, como de una pantalla de
 * lámpara, encima de la propia ciudad: alumbra la cara de arriba de la capa,
 * que no se cuenta, como tampoco la de abajo. Así que llega la que sale por
 * los huecos: `1 − tapadura`, que es la parte del cielo que la capa deja sin
 * cubrir (ver `CapaDeNubes`).
 *
 * Con el ojo debajo de la capa, toda: la luz de la ciudad se queda bajo las
 * nubes con él. Al subir por ella, va pasando de una a otra, como las
 * estrellas en `sky.ts`. Se supone la ciudad por debajo de la base, que es lo
 * que pasa con el mar de nubes y con cualquier capa del parte: la base se
 * cuenta sobre el campo, y las ciudades de la lista están en la costa o a
 * pocos cientos de metros.
 */
export function loQueDejaPasarLaCapa(capa: CapaDeNubes | null, ojoY: number): number {
  if (!capa) return 1;
  const t = Math.max(0, Math.min(1, (ojoY - capa.base) / Math.max(1, capa.techo - capa.base)));
  const subido = t * t * (3 - 2 * t);
  return 1 - Math.max(0, Math.min(1, capa.tapadura)) * subido;
}

/**
 * **Las ciudades que se ven desde el ojo**, de la que más aclara a la que
 * menos, y lo que se le pasa al sombreador. `encendido` es lo que dejan las
 * luces encendidas según el sol —de día, nada— por lo que deja pasar la capa
 * de nubes de debajo, ver `loQueDejaPasarLaCapa`.
 */
export function ponerResplandor(
  destino: ResplandorParaElCielo,
  lat: number,
  lon: number,
  alturaM: number,
  encendido: number,
  focos: readonly FocoDeLuz[] = FOCOS_DE_LUZ,
): ResplandorVisto[] {
  const vistos: ResplandorVisto[] = [];
  if (encendido > 0) {
    for (const f of focos) {
      const v = resplandorDe(f, lat, lon, alturaM);
      if (v && v.I > 1e-4) vistos.push({ ...v, I: v.I * encendido });
    }
    vistos.sort((a, b) => b.I - a.I);
  }
  destino.principales.fill(0);
  destino.difuso = 0;
  vistos.forEach((v, i) => {
    if (i < CUANTAS_PRINCIPALES) {
      destino.principales.set([v.x, v.z, v.concentrado, v.I * A_45_GRADOS], i * 4);
    } else {
      destino.difuso += v.I * A_45_GRADOS;
    }
  });
  return vistos;
}

/**
 * **Cuánto baja el límite a simple vista** con el cielo `veces` más claro que
 * el natural, en magnitudes. Crumey (2014), ec. 53: la estrella más débil que
 * se ve tiene que dar `(r1·B^¼ + r2·B^½)²` lux, con `r1 = 6,505·10⁻⁴` y
 * `r2 = −8,461·10⁻⁴`, y B el cielo en cd/m²; con el cielo oscuro de su
 * artículo, 2·10⁻⁴ cd/m². Vale hasta 3,4·10⁻² cd/m², ciento setenta veces el
 * natural: el cielo de una gran ciudad.
 */
export function cuantoBajaElLimite(veces: number): number {
  const q = Math.min(171, Math.max(1, 1 + veces));
  return 5 * Math.log10(LIMITE_A * Math.pow(q, 0.25) + LIMITE_B * Math.sqrt(q));
}

const B_OSCURO = 2e-4;
const R1 = 6.505e-4;
const R2 = -8.461e-4;
const G_OSCURO = R1 * Math.pow(B_OSCURO, 0.25) + R2 * Math.sqrt(B_OSCURO);
/** Los dos términos de Crumey con el cielo oscuro sacado fuera: `a·q^¼ + b·q^½`, uno con `q = 1`. */
export const LIMITE_A = (R1 * Math.pow(B_OSCURO, 0.25)) / G_OSCURO;
export const LIMITE_B = (R2 * Math.sqrt(B_OSCURO)) / G_OSCURO;

/**
 * **El límite a simple vista en un cielo oscuro**: entre 5,98 y 6,57 según
 * quien mire, Crumey (2014). El catálogo del juego llega a la sexta, así que
 * sin ciudad no se apaga ninguna.
 */
export const LIMITE_OSCURO = 6.5;

/** El ancho del paso, en magnitudes: una estrella en el límite no se apaga de golpe. */
export const ANCHO_DEL_LIMITE = 0.5;

/** **El color del resplandor**: el de las luces de la ciudad del suelo, sodio sobre todo. */
export const COLOR_DEL_RESPLANDOR: readonly [number, number, number] = (() => {
  // Lo de `luces-de-ciudad.ts`: 76 % sodio, 18 % led cálido y 6 % blanco frío, en lineal.
  const lineal = (c: number): number => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const mezcla = [0, 0, 0];
  for (const [hex, peso] of [
    [0xff9a36, 0.76],
    [0xffd08a, 0.18],
    [0xe4eeff, 0.06],
  ] as const) {
    mezcla[0]! += lineal((hex >> 16) & 255) * peso;
    mezcla[1]! += lineal((hex >> 8) & 255) * peso;
    mezcla[2]! += lineal(hex & 255) * peso;
  }
  const lum = 0.2126 * mezcla[0]! + 0.7152 * mezcla[1]! + 0.0722 * mezcla[2]!;
  return [mezcla[0]! / lum, mezcla[1]! / lum, mezcla[2]! / lum];
})();

/**
 * **El cielo natural del cenit en el juego**: la luminancia en lineal del
 * cenit de la noche cerrada de la cúpula, `0x03050c`. El resplandor se suma
 * en esa unidad, así que el cielo sobre la ciudad aclara en pantalla lo que
 * aclara de verdad.
 */
export const CIELO_NATURAL_EN_EL_JUEGO = (() => {
  const lineal = (c: number): number => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lineal(0x03) + 0.7152 * lineal(0x05) + 0.0722 * lineal(0x0c);
})();

/**
 * **El trozo de sombreador**, el mismo en la cúpula y en las estrellas:
 * `resplandorEn(dir)` da el cielo artificial en unidades del natural del
 * cenit y en veces el natural de esa dirección. Lo que cuesta: un arcocoseno
 * y una exponencial por ciudad en cada píxel de cielo, y solo de noche con
 * alguna ciudad a la vista. Ver `cieloArtificialEn`, que es la misma cuenta.
 */
export const GLSL_DEL_RESPLANDOR = /* glsl */ `
  uniform vec4 resplandores[${CUANTAS_PRINCIPALES}];
  uniform float resplandorDifuso;
  vec2 resplandorEn(vec3 dir) {
    float seno = clamp(dir.y, 0.0, 1.0);
    float c2 = 1.0 - seno * seno;
    float X = inversesqrt(1.0 - 0.96 * c2);
    float aire = 1.0 - exp(${(-0.4 * EXTINCION_V * Math.LN10).toFixed(6)} * X);
    float natural = X * exp(${(-0.4 * EXTINCION_V * Math.LN10).toFixed(6)} * (X - 1.0));
    float alrededor = 1.06 + 0.5 * c2 + ${Math.pow(10, 6.15 - 5.36 - 90 / 40).toFixed(6)};
    float suma = resplandorDifuso * alrededor;
    for (int i = 0; i < ${CUANTAS_PRINCIPALES}; i++) {
      vec4 r = resplandores[i];
      if (r.w <= 0.0) break;
      float c = clamp(dot(dir.xz, r.xy), -1.0, 1.0);
      // Con ρ no menos de un grado, como en \`dispersion\`.
      float cr = min(c, ${Math.cos(GRADO).toFixed(8)});
      float rho = acos(cr) * ${(1 / GRADO).toFixed(6)};
      float f = 1.06 + cr * cr + exp(${Math.LN10.toFixed(6)} * (${(6.15 - 5.36).toFixed(2)} - rho / 40.0));
      suma += r.w * mix(alrededor, f, r.z);
    }
    float artificial = suma * aire;
    return vec2(artificial, artificial / natural);
  }
`;

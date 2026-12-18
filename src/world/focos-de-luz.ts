/**
 * **Los focos de luz**: las ciudades que aclaran el cielo de noche donde se
 * vuela, con su gente y su sitio. Ver `resplandor-de-ciudades.ts`.
 *
 * Lo grande de una ciudad, para la ley de Walker, es **su población**: la luz
 * que echa al cielo va con la gente que vive en ella (Walker, 1977, su
 * apartado II). El juego no la tenía —los datos de `data/cities/` son la
 * forma del pueblo, no su gente—, así que va aquí, con su fuente al lado:
 *
 * - Paraguay: el Censo Nacional de Población y Viviendas 2022 del INE.
 * - España: el padrón municipal del INE.
 * - Argentina: el Censo Nacional 2022 del INDEC.
 * - Brasil: el Censo Demográfico 2022 del IBGE.
 *
 * Cada municipio, con su gente en su centro: el que da OpenStreetMap
 * (© colaboradores de OpenStreetMap, ODbL 1.0) al buscarlo por su nombre.
 * Gran Asunción va por distritos, y no como una sola ciudad: desde dentro, la
 * luz viene de todos lados, y desde fuera se suman.
 *
 * Están las de las rutas del juego y las que les quedan cerca, también las del
 * otro lado de la frontera: a Encarnación la alumbra Posadas, y a Ciudad del
 * Este, Foz de Iguazú. Y los pueblos de las islas pequeñas, aunque sean de
 * cinco mil, porque son los que hay. En Canarias, los municipios cuya gente
 * vive casi toda, o la mayoría, en la costa —Arona en Los Cristianos, San
 * Bartolomé de Tirajana en Playa del Inglés, San Miguel de Abona en Las
 * Chafiras— van con el centro del núcleo y no con el del casco, que está monte
 * arriba y no es de donde sale la luz.
 *
 * Lo que no está, no alumbra: un pueblo pequeño suelto en el campo no aclara
 * el cielo más que unos kilómetros alrededor, y no se ha buscado.
 */

export interface FocoDeLuz {
  readonly nombre: string;
  /** El país, en ISO 3166: dice de dónde es su gente y cuánta luz echa cada uno. */
  readonly pais: string;
  /** El centro del casco, en grados. */
  readonly lat: number;
  readonly lon: number;
  /** Habitantes, de la fuente de su línea. */
  readonly poblacion: number;
  /**
   * **Bajo el alumbrado de la Ley del Cielo**, y en qué isla: ver
   * `LUZ_BAJO_LA_LEY` en `resplandor-de-ciudades.ts`. Sin él, la luz del país.
   */
  readonly leyDelCielo?: IslaDeLaLey;
  /**
   * **De una isla de la ley, pero fuera de la zona**: ver
   * `LUZ_FUERA_DE_LA_ZONA` en `resplandor-de-ciudades.ts`. Sin él ni la ley,
   * la luz del país.
   */
  readonly fueraDeLaZona?: IslaDeLaLey;
}

/**
 * **Las dos islas con el alumbrado de la Ley del Cielo** (Ley 31/1988, de 31
 * de octubre, sobre protección de la calidad astronómica de los observatorios
 * del Instituto de Astrofísica de Canarias): La Palma entera y, según el
 * artículo 3.2 de su reglamento (Real Decreto 243/1992), «la parte de la isla
 * de Tenerife que tiene visión directa desde la isla de La Palma».
 */
export type IslaDeLaLey = "La Palma" | "Tenerife";

/** La gente de Paraguay en el censo de 2022, resultados finales del INE: 6 109 903. */
export const POBLACION_DE_PARAGUAY = 6109903;

/**
 * **La gente de Tenerife** en el padrón municipal a 1 de enero de 2026, cifras
 * oficiales del INE: la de sus treinta y un municipios, que están todos aquí.
 * El ISTAC daba 966 469 a 1 de enero de 2025.
 */
export const POBLACION_DE_TENERIFE = 969563;

export const FOCOS_DE_LUZ: readonly FocoDeLuz[] = [
  // Paraguay: INE, Censo Nacional de Población y Viviendas 2022.
  { nombre: "Asunción", pais: "PY", lat: -25.2800, lon: -57.6344, poblacion: 462241 },
  { nombre: "Luque", pais: "PY", lat: -25.2665, lon: -57.4927, poblacion: 259705 },
  { nombre: "Capiatá", pais: "PY", lat: -25.3548, lon: -57.4427, poblacion: 236999 },
  { nombre: "San Lorenzo", pais: "PY", lat: -25.3425, lon: -57.5094, poblacion: 225395 },
  { nombre: "Limpio", pais: "PY", lat: -25.1729, lon: -57.4778, poblacion: 139652 },
  { nombre: "Lambaré", pais: "PY", lat: -25.3455, lon: -57.6261, poblacion: 127150 },
  { nombre: "Ñemby", pais: "PY", lat: -25.3925, lon: -57.5471, poblacion: 116383 },
  { nombre: "Fernando de la Mora", pais: "PY", lat: -25.3282, lon: -57.5521, poblacion: 110255 },
  { nombre: "Itauguá", pais: "PY", lat: -25.3947, lon: -57.3533, poblacion: 93213 },
  { nombre: "Mariano Roque Alonso", pais: "PY", lat: -25.2118, lon: -57.5346, poblacion: 85133 },
  { nombre: "Villa Elisa", pais: "PY", lat: -25.3715, lon: -57.5898, poblacion: 71383 },
  { nombre: "Areguá", pais: "PY", lat: -25.3129, lon: -57.3847, poblacion: 70298 },
  { nombre: "Itá", pais: "PY", lat: -25.5075, lon: -57.3632, poblacion: 69049 },
  { nombre: "Ypané", pais: "PY", lat: -25.4574, lon: -57.5093, poblacion: 66700 },
  { nombre: "J. Augusto Saldívar", pais: "PY", lat: -25.4439, lon: -57.4430, poblacion: 60162 },
  { nombre: "San Antonio", pais: "PY", lat: -25.4115, lon: -57.5758, poblacion: 57843 },
  { nombre: "Villeta", pais: "PY", lat: -25.5045, lon: -57.5694, poblacion: 35941 },
  { nombre: "Guarambaré", pais: "PY", lat: -25.4921, lon: -57.4559, poblacion: 27695 },
  { nombre: "Ypacaraí", pais: "PY", lat: -25.4047, lon: -57.2858, poblacion: 21030 },
  { nombre: "Nueva Italia", pais: "PY", lat: -25.6121, lon: -57.4677, poblacion: 9941 },
  { nombre: "Villa Hayes", pais: "PY", lat: -25.0929, lon: -57.5246, poblacion: 47967 },
  { nombre: "Ciudad del Este", pais: "PY", lat: -25.5169, lon: -54.6169, poblacion: 325819 },
  { nombre: "Minga Guazú", pais: "PY", lat: -25.4910, lon: -54.7677, poblacion: 81072 },
  { nombre: "Hernandarias", pais: "PY", lat: -25.4042, lon: -54.6320, poblacion: 83285 },
  { nombre: "Presidente Franco", pais: "PY", lat: -25.5652, lon: -54.6156, poblacion: 88744 },
  { nombre: "Encarnación", pais: "PY", lat: -27.3376, lon: -55.8669, poblacion: 106842 },
  { nombre: "Cambyretá", pais: "PY", lat: -27.3591, lon: -55.7614, poblacion: 47717 },
  { nombre: "Pedro Juan Caballero", pais: "PY", lat: -22.5498, lon: -55.7384, poblacion: 127437 },
  { nombre: "Concepción", pais: "PY", lat: -23.4068, lon: -57.4428, poblacion: 73360 },
  { nombre: "Pilar", pais: "PY", lat: -26.8583, lon: -58.3034, poblacion: 34741 },
  { nombre: "Ayolas", pais: "PY", lat: -27.3899, lon: -56.8447, poblacion: 17337 },
  { nombre: "Mariscal Estigarribia", pais: "PY", lat: -22.0298, lon: -60.5984, poblacion: 13174 },
  { nombre: "Coronel Oviedo", pais: "PY", lat: -25.4501, lon: -56.4407, poblacion: 98323 },
  { nombre: "Caaguazú", pais: "PY", lat: -25.4662, lon: -56.0182, poblacion: 98200 },
  { nombre: "Caacupé", pais: "PY", lat: -25.3857, lon: -57.1405, poblacion: 50409 },
  // Argentina: INDEC, Censo Nacional 2022, resultados definitivos por gobierno local.
  { nombre: "Posadas", pais: "AR", lat: -27.3665, lon: -55.8943, poblacion: 328879 },
  { nombre: "Clorinda", pais: "AR", lat: -25.2900, lon: -57.7126, poblacion: 60171 },
  { nombre: "Formosa", pais: "AR", lat: -26.1853, lon: -58.1745, poblacion: 264452 },
  { nombre: "Corrientes", pais: "AR", lat: -27.4687, lon: -58.8312, poblacion: 430170 },
  { nombre: "Resistencia", pais: "AR", lat: -27.4511, lon: -58.9865, poblacion: 300640 },
  // Brasil: IBGE, Censo Demográfico 2022 (tabla 4709).
  { nombre: "Foz do Iguaçu", pais: "BR", lat: -25.5304, lon: -54.5831, poblacion: 285415 },
  { nombre: "Ponta Porã", pais: "BR", lat: -22.5287, lon: -55.7234, poblacion: 92017 },
  // España: INE, padrón municipal a 1 de enero de 2026, cifras oficiales.
  // Tenerife, sus treinta y un municipios: ver `POBLACION_DE_TENERIFE`. Bajo
  // la Ley del Cielo, los que Aubé y otros (2020, su tabla 6) ponen enteros en
  // la zona que mira a La Palma; los demás, fuera de ella. La Laguna y
  // Arona, que la tabla da como mixtos, van fuera: el artículo no dice cuánta
  // de su gente queda dentro, y no se ha encontrado quien lo diga.
  { nombre: "Santa Cruz de Tenerife", pais: "ES", lat: 28.4672, lon: -16.2508, poblacion: 212301, fueraDeLaZona: "Tenerife" },
  { nombre: "San Cristóbal de La Laguna", pais: "ES", lat: 28.4858, lon: -16.3159, poblacion: 162146, fueraDeLaZona: "Tenerife" },
  { nombre: "El Rosario", pais: "ES", lat: 28.4325, lon: -16.3684, poblacion: 18124, fueraDeLaZona: "Tenerife" },
  { nombre: "Candelaria", pais: "ES", lat: 28.3547, lon: -16.3710, poblacion: 29326, fueraDeLaZona: "Tenerife" },
  { nombre: "Arafo", pais: "ES", lat: 28.3586, lon: -16.4403, poblacion: 6098, fueraDeLaZona: "Tenerife" },
  { nombre: "Güímar", pais: "ES", lat: 28.3150, lon: -16.4100, poblacion: 22121, fueraDeLaZona: "Tenerife" },
  { nombre: "Fasnia", pais: "ES", lat: 28.2356, lon: -16.4394, poblacion: 3231, fueraDeLaZona: "Tenerife" },
  { nombre: "Arico", pais: "ES", lat: 28.1905, lon: -16.4978, poblacion: 9753, fueraDeLaZona: "Tenerife" },
  // En San Isidro: ver la cabecera.
  { nombre: "Granadilla de Abona", pais: "ES", lat: 28.0734, lon: -16.5564, poblacion: 60286, fueraDeLaZona: "Tenerife" },
  { nombre: "Vilaflor de Chasna", pais: "ES", lat: 28.1588, lon: -16.6473, poblacion: 1985, fueraDeLaZona: "Tenerife" },
  // En Las Chafiras: con Guargacho y El Roque, dos tercios de su gente, y el
  // casco, uno de cada siete (nomenclátor del INE, 2014). Ver la cabecera.
  { nombre: "San Miguel de Abona", pais: "ES", lat: 28.0479, lon: -16.6227, poblacion: 24789, fueraDeLaZona: "Tenerife" },
  // En Los Cristianos: ver la cabecera.
  { nombre: "Arona", pais: "ES", lat: 28.0526, lon: -16.7170, poblacion: 89534, fueraDeLaZona: "Tenerife" },
  // En Costa Adeje: ver la cabecera.
  { nombre: "Adeje", pais: "ES", lat: 28.0870, lon: -16.7358, poblacion: 49753, leyDelCielo: "Tenerife" },
  { nombre: "Guía de Isora", pais: "ES", lat: 28.2152, lon: -16.7590, poblacion: 22947, leyDelCielo: "Tenerife" },
  // En Puerto de Santiago: con Los Gigantes, casi dos tercios de su gente, y
  // el casco, uno de cada veinticinco (nomenclátor del INE, 2014). Ver la cabecera.
  { nombre: "Santiago del Teide", pais: "ES", lat: 28.2380, lon: -16.8408, poblacion: 12962, leyDelCielo: "Tenerife" },
  { nombre: "Buenavista del Norte", pais: "ES", lat: 28.3330, lon: -16.8663, poblacion: 4700, leyDelCielo: "Tenerife" },
  { nombre: "Los Silos", pais: "ES", lat: 28.3523, lon: -16.8143, poblacion: 4788, leyDelCielo: "Tenerife" },
  { nombre: "El Tanque", pais: "ES", lat: 28.3563, lon: -16.7798, poblacion: 2838, leyDelCielo: "Tenerife" },
  { nombre: "Garachico", pais: "ES", lat: 28.3266, lon: -16.7520, poblacion: 4871, leyDelCielo: "Tenerife" },
  { nombre: "Icod de los Vinos", pais: "ES", lat: 28.3681, lon: -16.7176, poblacion: 24710, leyDelCielo: "Tenerife" },
  { nombre: "La Guancha", pais: "ES", lat: 28.3509, lon: -16.6449, poblacion: 5687, leyDelCielo: "Tenerife" },
  { nombre: "San Juan de la Rambla", pais: "ES", lat: 28.3527, lon: -16.6248, poblacion: 5043, leyDelCielo: "Tenerife" },
  { nombre: "Los Realejos", pais: "ES", lat: 28.3815, lon: -16.5839, poblacion: 38134, leyDelCielo: "Tenerife" },
  { nombre: "Puerto de la Cruz", pais: "ES", lat: 28.4159, lon: -16.5533, poblacion: 31198, leyDelCielo: "Tenerife" },
  { nombre: "La Orotava", pais: "ES", lat: 28.3899, lon: -16.5236, poblacion: 42627, leyDelCielo: "Tenerife" },
  { nombre: "Santa Úrsula", pais: "ES", lat: 28.4062, lon: -16.4799, poblacion: 15560, leyDelCielo: "Tenerife" },
  { nombre: "La Victoria de Acentejo", pais: "ES", lat: 28.4348, lon: -16.4682, poblacion: 9452, leyDelCielo: "Tenerife" },
  { nombre: "La Matanza de Acentejo", pais: "ES", lat: 28.4375, lon: -16.4393, poblacion: 9010, leyDelCielo: "Tenerife" },
  { nombre: "El Sauzal", pais: "ES", lat: 28.4506, lon: -16.4209, poblacion: 9340, leyDelCielo: "Tenerife" },
  { nombre: "Tacoronte", pais: "ES", lat: 28.4805, lon: -16.4138, poblacion: 24797, leyDelCielo: "Tenerife" },
  { nombre: "Tegueste", pais: "ES", lat: 28.5180, lon: -16.3358, poblacion: 11452, leyDelCielo: "Tenerife" },
  { nombre: "Las Palmas de Gran Canaria", pais: "ES", lat: 28.1289, lon: -15.4349, poblacion: 384340 },
  { nombre: "Telde", pais: "ES", lat: 27.9985, lon: -15.4167, poblacion: 104900 },
  // En Vecindario: ver la cabecera.
  { nombre: "Santa Lucía de Tirajana", pais: "ES", lat: 27.8467, lon: -15.4408, poblacion: 79777 },
  // En Playa del Inglés: ver la cabecera.
  { nombre: "San Bartolomé de Tirajana", pais: "ES", lat: 27.7595, lon: -15.5741, poblacion: 54520 },
  { nombre: "Arucas", pais: "ES", lat: 28.1184, lon: -15.5232, poblacion: 39330 },
  // En Cruce de Arinaga: ver la cabecera.
  { nombre: "Agüimes", pais: "ES", lat: 27.8753, lon: -15.4290, poblacion: 34471 },
  { nombre: "Ingenio", pais: "ES", lat: 27.9184, lon: -15.4358, poblacion: 33039 },
  { nombre: "Arrecife", pais: "ES", lat: 28.9640, lon: -13.5499, poblacion: 71537 },
  // En Costa Teguise: ver la cabecera.
  { nombre: "Teguise", pais: "ES", lat: 28.9959, lon: -13.4972, poblacion: 24366 },
  // En Puerto del Carmen: ver la cabecera.
  { nombre: "Tías", pais: "ES", lat: 28.9204, lon: -13.6507, poblacion: 21754 },
  { nombre: "San Bartolomé (Lanzarote)", pais: "ES", lat: 29.0017, lon: -13.6139, poblacion: 19781 },
  // En Playa Blanca: ver la cabecera.
  { nombre: "Yaiza", pais: "ES", lat: 28.8632, lon: -13.8299, poblacion: 19436 },
  { nombre: "Puerto del Rosario", pais: "ES", lat: 28.4993, lon: -13.8599, poblacion: 46813 },
  // En Corralejo: ver la cabecera.
  { nombre: "La Oliva", pais: "ES", lat: 28.7401, lon: -13.8694, poblacion: 30500 },
  // En Morro Jable: ver la cabecera.
  { nombre: "Pájara", pais: "ES", lat: 28.0502, lon: -14.3522, poblacion: 21887 },
  { nombre: "Santa Cruz de La Palma", pais: "ES", lat: 28.6819, lon: -17.7663, poblacion: 15713, leyDelCielo: "La Palma" },
  { nombre: "Los Llanos de Aridane", pais: "ES", lat: 28.6592, lon: -17.9152, poblacion: 20856, leyDelCielo: "La Palma" },
  { nombre: "El Paso", pais: "ES", lat: 28.6514, lon: -17.8799, poblacion: 8332, leyDelCielo: "La Palma" },
  { nombre: "Breña Alta", pais: "ES", lat: 28.6638, lon: -17.7868, poblacion: 7609, leyDelCielo: "La Palma" },
  { nombre: "San Sebastián de La Gomera", pais: "ES", lat: 28.0910, lon: -17.1110, poblacion: 9509 },
  { nombre: "Valverde", pais: "ES", lat: 27.8097, lon: -17.9151, poblacion: 5371 },
  { nombre: "La Frontera", pais: "ES", lat: 27.7535, lon: -18.0107, poblacion: 4773 },
  { nombre: "Madrid", pais: "ES", lat: 40.4168, lon: -3.7035, poblacion: 3486621 },
  { nombre: "Alcobendas", pais: "ES", lat: 40.5400, lon: -3.6358, poblacion: 124618 },
  { nombre: "San Sebastián de los Reyes", pais: "ES", lat: 40.5474, lon: -3.6261, poblacion: 100530 },
  { nombre: "Coslada", pais: "ES", lat: 40.4238, lon: -3.5553, poblacion: 79954 },
  { nombre: "Torrejón de Ardoz", pais: "ES", lat: 40.4588, lon: -3.4793, poblacion: 146359 },
  { nombre: "Alcalá de Henares", pais: "ES", lat: 40.4820, lon: -3.3640, poblacion: 206605 },
  { nombre: "Getafe", pais: "ES", lat: 40.3071, lon: -3.7332, poblacion: 196337 },
  { nombre: "Leganés", pais: "ES", lat: 40.3282, lon: -3.7653, poblacion: 197096 },
  { nombre: "Alcorcón", pais: "ES", lat: 40.3493, lon: -3.8284, poblacion: 177957 },
  { nombre: "Móstoles", pais: "ES", lat: 40.3239, lon: -3.8649, poblacion: 215945 },
  { nombre: "Fuenlabrada", pais: "ES", lat: 40.2825, lon: -3.7923, poblacion: 190477 },
];

/**
 * **La bruma por distancia, y del color de lo que hay detrás.**
 *
 * La niebla de three.js tenía dos cosas que no son como la bruma de verdad, y
 * las dos se notan al atardecer y al girar la vista:
 *
 * - **Se contaba por la profundidad en la vista**, no por la distancia: lo
 *   que hay delante del ojo a lo largo del eje de la cámara. Una montaña a
 *   treinta kilómetros en el borde de la pantalla salía bastante menos velada
 *   que la misma montaña en el centro —con el campo de visión de un teléfono
 *   tumbado, a casi una vez y media de distancia de la que contaba—, y al
 *   girar la cabeza se velaba y se desvelaba sin moverse nada. El aire no sabe
 *   hacia dónde mira la cámara: vela lo que tiene de por medio.
 * - **Era de un solo color en todas las direcciones.** Al ponerse el sol el
 *   horizonte de debajo del sol arde y el de enfrente se queda malva, y la
 *   cúpula y el agua ya lo pintaban así —ver `nieblaEn` en `sky.ts`—; el
 *   terreno no, y una isla recortada contra el ocaso se apagaba hacia un color
 *   que no tiene detrás, mientras el mar de al lado se iba hacia otro. Se
 *   había puesto un treinta por ciento del lado del sol en todas partes, que
 *   era un apaño entre los dos.
 *
 * Así que se cambian los cuatro trozos de niebla de three.js por estos, para
 * todos los materiales a la vez, como hace la curvatura con la proyección:
 * la distancia de verdad, del ojo al punto, y el color del horizonte de esa
 * dirección, con el mismo lóbulo con el que la cúpula reparte el calor del
 * ocaso —`pow(haciaElSol, 2.5)` en `cieloEn`—, para que el monte lejano se
 * funda con el cielo que tiene detrás. A mediodía los dos colores son el mismo
 * y del color no cambia nada.
 *
 * La idea, y la manera de hacerla —sustituir los trozos y no tocar material
 * por material—, son de la Three.js Cinematic Skill (MIT, Michael Heina):
 * «Atmosphere chunk» en `sky-clouds-atmosphere.md`. De allí se toma lo barato
 * y nada más: ni la niebla por alturas con su textura de manchas, ni las
 * sombras de las nubes, ni el recorte de luminancia. Ver el ADR 0035.
 *
 * ## Lo que cuesta
 *
 * Ni pasadas ni texturas: un `vec3` más que va del vértice al fragmento, una
 * matriz de tres por tres en cada vértice y, en cada píxel, una longitud, un
 * producto escalar, una potencia y una mezcla. Medido con
 * `verificar-rendimiento.mjs` antes de entrar: ver el ADR.
 *
 * ## Y sin bloques negros
 *
 * El primer fallo del catálogo de esa skill: un material que compila el trozo
 * nuevo **sin recibir sus uniforms** los tiene a cero, y si la cuenta no lo
 * aguanta sale un NaN, que en pantalla es negro —«bloques negros enormes» con
 * la NVIDIA del portátil, y nada con SwiftShader—. Aquí no puede: los colores
 * por dirección van en un uniform cuyo cuarto número dice si está puesto, y
 * **con todo a cero el trozo es exactamente la niebla de antes**, con su
 * `fogColor`; la dirección se mira solo si el vector tiene largo; y la
 * potencia recibe un número recortado a [0, 1]. Las pruebas lo vigilan.
 *
 * Los uniforms llegan a todos los materiales de three porque se añaden a sus
 * plantillas (`ShaderLib`) **con un `Float32Array` de valor**: three copia los
 * colores y los vectores de cada plantilla al crear cada programa, pero un
 * `Float32Array` lo pasa tal cual, así que todos los materiales leen el mismo
 * y basta con escribirlo una vez por fotograma. Ver `updateSky`.
 */

import { ShaderChunk, ShaderLib, UniformsLib } from "three";

/**
 * El color de la bruma lejos del sol, ya en el espacio de la pantalla (sRGB,
 * como `fogColor`), y en el cuarto número un uno si está puesto. Con cero, la
 * niebla de siempre.
 */
export const NIEBLA_LEJOS_DEL_SOL = new Float32Array(4);
/** El color de la bruma justo debajo del sol, igual que el de arriba. */
export const NIEBLA_HACIA_EL_SOL = new Float32Array(4);
/**
 * Hacia dónde está el sol en el horizonte: `x` y `z` del mundo, de largo uno,
 * o cero si está en el cenit.
 */
export const SOL_EN_EL_HORIZONTE = new Float32Array(2);

/** Los uniforms nuevos, por su nombre en el sombreador. */
const UNIFORMES = {
  nieblaLejosDelSol: NIEBLA_LEJOS_DEL_SOL,
  nieblaHaciaElSol: NIEBLA_HACIA_EL_SOL,
  solEnElHorizonte: SOL_EN_EL_HORIZONTE,
} as const;

export const TROZOS_DE_NIEBLA = {
  fog_pars_vertex: /* glsl */ `
#ifdef USE_FOG
  varying float vFogDepth;
  varying vec3 vNieblaRayo;
#endif
`,
  /*
   * `vFogDepth` se sigue escribiendo: las nubes, el cumulonimbo y las luces
   * lo leen para sus cuentas propias. Lo nuevo es el rayo del ojo al punto en
   * los ejes del mundo —la misma traspuesta del giro de la cámara que usa la
   * curvatura—, que **se reparte bien por el triángulo** porque es lineal en
   * la posición. Su largo no lo sería: en un triángulo grande, el centro
   * saldría a la distancia media de las esquinas y no a la suya.
   */
  fog_vertex: /* glsl */ `
#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vNieblaRayo = mvPosition.xyz * mat3( viewMatrix );
#endif
`,
  /*
   * `NIEBLA_POR_DISTANCIA` avisa a quien se cuenta su niebla a mano —las
   * luces, que apagan y no mezclan— de que el rayo está declarado.
   */
  fog_pars_fragment: /* glsl */ `
#ifdef USE_FOG
  #define NIEBLA_POR_DISTANCIA
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying vec3 vNieblaRayo;
  uniform vec4 nieblaLejosDelSol;
  uniform vec4 nieblaHaciaElSol;
  uniform vec2 solEnElHorizonte;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif
`,
  fog_fragment: /* glsl */ `
#ifdef USE_FOG
  float nieblaLejos = length( vNieblaRayo );
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * nieblaLejos * nieblaLejos );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, nieblaLejos );
  #endif
  vec3 colorDeLaNiebla = fogColor;
  if ( nieblaLejosDelSol.a > 0.5 ) {
    vec2 nieblaH = vNieblaRayo.xz;
    float nieblaL = length( nieblaH );
    float haciaElSol = nieblaL > 1e-3
      ? clamp( dot( nieblaH / nieblaL, solEnElHorizonte ) * 0.5 + 0.5, 0.0, 1.0 )
      : 0.5;
    colorDeLaNiebla = mix( nieblaLejosDelSol.rgb, nieblaHaciaElSol.rgb, pow( haciaElSol, 2.5 ) );
  }
  gl_FragColor.rgb = mix( gl_FragColor.rgb, colorDeLaNiebla, fogFactor );
#endif
`,
} as const;

let puesta = false;

/**
 * Cambia los trozos de niebla y reparte los uniforms. Tiene que llamarse
 * **antes de compilar nada**, como `instalarCurvatura`: three guarda los
 * programas ya hechos. Volver a llamarla no hace nada.
 */
export function instalarNiebla(): void {
  if (puesta) return;
  puesta = true;
  const trozos = ShaderChunk as unknown as Record<string, string>;
  for (const [nombre, glsl] of Object.entries(TROZOS_DE_NIEBLA)) trozos[nombre] = glsl;
  const fog = UniformsLib.fog as unknown as Record<string, { value: unknown }>;
  const plantillas = ShaderLib as unknown as Record<
    string,
    { uniforms: Record<string, { value: unknown }> }
  >;
  for (const [nombre, valor] of Object.entries(UNIFORMES)) {
    fog[nombre] = { value: valor };
    for (const plantilla of Object.values(plantillas))
      if (plantilla.uniforms.fogColor) plantilla.uniforms[nombre] = { value: valor };
  }
}

/**
 * Escribe los dos colores, en sRGB de cero a uno, y la dirección del sol.
 * `sol` no hace falta que venga normalizado; si está en el cenit, el
 * horizonte no tiene lado del sol y los dos colores se mezclan a medias.
 */
export function ponerNieblaDelSol(
  lejos: { r: number; g: number; b: number },
  hacia: { r: number; g: number; b: number },
  sol: { x: number; z: number },
): void {
  NIEBLA_LEJOS_DEL_SOL[0] = lejos.r;
  NIEBLA_LEJOS_DEL_SOL[1] = lejos.g;
  NIEBLA_LEJOS_DEL_SOL[2] = lejos.b;
  NIEBLA_LEJOS_DEL_SOL[3] = 1;
  NIEBLA_HACIA_EL_SOL[0] = hacia.r;
  NIEBLA_HACIA_EL_SOL[1] = hacia.g;
  NIEBLA_HACIA_EL_SOL[2] = hacia.b;
  NIEBLA_HACIA_EL_SOL[3] = 1;
  const largo = Math.hypot(sol.x, sol.z);
  SOL_EN_EL_HORIZONTE[0] = largo > 1e-6 ? sol.x / largo : 0;
  SOL_EN_EL_HORIZONTE[1] = largo > 1e-6 ? sol.z / largo : 0;
}

/**
 * La misma cuenta que el trozo, en TypeScript: el color de la bruma mirando
 * hacia `rayo` (del ojo al punto, en el mundo). Para las pruebas.
 */
export function colorDeLaNieblaHacia(
  rayo: { x: number; z: number },
  fogColor: readonly [number, number, number],
): [number, number, number] {
  if (!(NIEBLA_LEJOS_DEL_SOL[3]! > 0.5)) return [...fogColor];
  const l = Math.hypot(rayo.x, rayo.z);
  const haciaElSol =
    l > 1e-3
      ? Math.min(
          1,
          Math.max(
            0,
            ((rayo.x / l) * SOL_EN_EL_HORIZONTE[0]! + (rayo.z / l) * SOL_EN_EL_HORIZONTE[1]!) *
              0.5 +
              0.5,
          ),
        )
      : 0.5;
  const t = Math.pow(haciaElSol, 2.5);
  return [0, 1, 2].map(
    (i) => NIEBLA_LEJOS_DEL_SOL[i]! + (NIEBLA_HACIA_EL_SOL[i]! - NIEBLA_LEJOS_DEL_SOL[i]!) * t,
  ) as [number, number, number];
}

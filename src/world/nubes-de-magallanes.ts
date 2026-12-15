/**
 * **Las Nubes de Magallanes**: las dos galaxias vecinas que se ven a simple
 * vista en el cielo del sur, como dos trozos sueltos de la Vía Láctea.
 *
 * Desde Paraguay están siempre ahí: desde Asunción, a veinticinco grados sur,
 * las dos son **circumpolares** —giran alrededor del polo sur del cielo sin
 * ponerse nunca—, la Grande a cinco grados del horizonte en lo más bajo y la
 * Pequeña a ocho. Desde Canarias **no sale ninguna**: con la Grande a casi
 * setenta grados sur, lo más alto que llega sobre Tenerife es ocho grados
 * por debajo del horizonte (90 − 28,5 − 69,8), y la Pequeña, once. Para verla
 * hay que bajar a unos veinte grados de latitud norte. No se pone a mano en
 * ningún sitio: sale de su declinación y de la latitud, como las estrellas.
 *
 * ## De dónde sale cada número
 *
 * - **Dónde están**, en J2000: las posiciones preferidas de NED, la NASA/IPAC
 *   Extragalactic Database (la Grande, de 2013AJ....146...86T; la Pequeña, de
 *   2015MNRAS.446..943V).
 * - **Su tamaño, su forma y su brillo**: el *Third Reference Catalogue of
 *   Bright Galaxies*, el RC3 (de Vaucouleurs et al., 1991; en VizieR,
 *   VII/155): el diámetro D25 —donde el brillo baja a 25 magnitudes por
 *   segundo de arco cuadrado en B—, cuánto más largo que ancho, hacia dónde
 *   apunta el eje largo, la magnitud total en B y el color B−V. La Grande
 *   mide **diez grados y tres cuartos** —veinte lunas llenas en fila—, y la
 *   Pequeña, cinco.
 *
 * ## Cómo se dibuja
 *
 * Como lo que es: luz de miles de millones de estrellas que el ojo no separa,
 * más clara en el centro y apagándose hacia fuera. El perfil, el de un disco
 * de galaxia: exponencial, con la escala y el brillo del centro que hacen
 * cuadrar a la vez la magnitud total y el D25 del RC3. Así la Pequeña, más
 * recogida, sale con el centro algo más claro que la Grande, aunque la Grande
 * abulte el cuádruple.
 *
 * Lo dibuja la cúpula, como la Vía Láctea —ver `sky.ts`—, sin textura ni
 * imagen de nadie: una cuenta por píxel de cielo cerca de cada una, y solo de
 * noche y cuando están sobre el horizonte. Con la Luna alta se apagan —ver
 * `loQueDejaVerLaLuna`—, igual que la Vía Láctea: no se van, las tapa el
 * cielo que aclara la Luna.
 */

import {
  aplicar,
  type CieloDeAhora,
  GALACTICAS_DESDE_J2000,
  GRADO,
  unitario,
  type Vec3,
} from "./cielo-de-noche";

/** Lo que dice el catálogo de cada una. Ver la cabecera. */
export interface NubeDelCatalogo {
  /** Ascensión recta y declinación J2000, en grados. NED. */
  readonly ra: number;
  readonly dec: number;
  /** El diámetro D25, en grados, y cuántas veces es más largo que ancho. RC3. */
  readonly d25: number;
  readonly alargada: number;
  /** El ángulo del eje largo, desde el norte por el este, en grados. RC3. */
  readonly angulo: number;
  /** La magnitud total en B y el color B−V. RC3. */
  readonly bT: number;
  readonly bv: number;
}

/** La Grande: NED (posición) y RC3 (log D25 = 3,81, log R25 = 0,07, PA 170, B_T 0,91, (B−V)_T 0,51). */
export const NUBE_GRANDE: NubeDelCatalogo = {
  ra: 80.89416667,
  dec: -69.75611111,
  d25: Math.pow(10, 3.81) / 600,
  alargada: Math.pow(10, 0.07),
  angulo: 170,
  bT: 0.91,
  bv: 0.51,
};

/** La Pequeña: NED (posición) y RC3 (log D25 = 3,50, log R25 = 0,23, PA 45, B_T 2,70, (B−V)_T 0,45). */
export const NUBE_PEQUENA: NubeDelCatalogo = {
  ra: 13.18666667,
  dec: -72.82861111,
  d25: Math.pow(10, 3.5) / 600,
  alargada: Math.pow(10, 0.23),
  angulo: 45,
  bT: 2.7,
  bv: 0.45,
};

/** Segundos de arco por grado. */
const SEGUNDOS = 3600;

/**
 * **El perfil exponencial** que cuadra a la vez la magnitud total y el D25:
 * el brillo del centro `mu0` en magnitudes por segundo cuadrado, en B y en V,
 * y la escala `h` en grados, sobre el eje largo.
 *
 * Con un perfil `μ(r) = μ0 + 1,0857·r/h` sobre una elipse de ejes `a` y `a/q`,
 * la magnitud total es `μ0 − 2,5·log(2π·h²/q)`, y en el borde del D25 el
 * brillo es 25. Con `x = a/h` queda una ecuación en `x` sola, que se resuelve
 * partiendo el intervalo: la raíz del lado del disco, la de `x > 1`.
 */
export function perfilDe(nube: NubeDelCatalogo): { mu0B: number; mu0V: number; h: number } {
  const a = (nube.d25 / 2) * SEGUNDOS;
  const q = nube.alargada;
  const fijo = 25 - nube.bT - 2.5 * Math.log10((2 * Math.PI * a * a) / q);
  // 1,0857·x − 5·log x = fijo
  const f = (x: number): number => 1.0857 * x - 5 * Math.log10(x) - fijo;
  let lo = 2.0;
  let hi = 12;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (f(m) > 0) hi = m;
    else lo = m;
  }
  const x = (lo + hi) / 2;
  const mu0B = 25 - 1.0857 * x;
  return { mu0B, mu0V: mu0B - nube.bv, h: nube.d25 / 2 / x };
}

/**
 * **El brillo medio dentro del D25**, en B y magnitudes por minuto de arco
 * cuadrado, del perfil de `perfilDe`. Es la `m'25` del RC3: la prueba de que
 * el perfil es el de la galaxia y no uno cualquiera.
 */
export function brilloMedioDelPerfil(nube: NubeDelCatalogo): number {
  const { h } = perfilDe(nube);
  const a = nube.d25 / 2;
  const x = a / h;
  const dentro = 1 - (1 + x) * Math.exp(-x);
  const area = Math.PI * (a * 60) * ((a * 60) / nube.alargada);
  return nube.bT - 2.5 * Math.log10(dentro) + 2.5 * Math.log10(area);
}

/** Los ejes de una nube en el cielo, en vectores J2000: su centro, su eje largo y su eje corto. */
export function ejesDe(nube: NubeDelCatalogo): { centro: Vec3; largo: Vec3; corto: Vec3 } {
  const centro = unitario(nube.ra, nube.dec);
  const ra = nube.ra * GRADO;
  const dec = nube.dec * GRADO;
  // Hacia el norte y hacia el este en el cielo, desde el centro.
  const norte: Vec3 = [-Math.sin(dec) * Math.cos(ra), -Math.sin(dec) * Math.sin(ra), Math.cos(dec)];
  const este: Vec3 = [-Math.sin(ra), Math.cos(ra), 0];
  const c = Math.cos(nube.angulo * GRADO);
  const s = Math.sin(nube.angulo * GRADO);
  return {
    centro,
    largo: [c * norte[0] + s * este[0], c * norte[1] + s * este[1], c * norte[2] + s * este[2]],
    corto: [-s * norte[0] + c * este[0], -s * norte[1] + c * este[1], -s * norte[2] + c * este[2]],
  };
}

/**
 * **El brillo del centro en el juego**, en la escala de la Vía Láctea de la
 * cúpula —uno es su sitio más brillante, `MEDIDO_DE_NOCHE.viaLactea`—.
 *
 * Lo que sale del catálogo es **la proporción entre las dos**: la Pequeña, con
 * su centro 0,4 magnitudes más claro que el de la Grande. El nivel de la
 * Grande está puesto mirando con la tarjeta del portátil contra la Vía Láctea
 * de la cúpula, como se ven a simple vista: dos trozos sueltos de ella, más
 * tenues que su centro en Sagitario. Ver la cabecera.
 */
export const BRILLO_DE_LA_GRANDE = 0.45;

export function brilloDelCentro(nube: NubeDelCatalogo): number {
  const grande = perfilDe(NUBE_GRANDE).mu0V;
  return BRILLO_DE_LA_GRANDE * Math.pow(10, -0.4 * (perfilDe(nube).mu0V - grande));
}

/**
 * **Hasta dónde se dibuja**, en radianes sobre el eje largo: un poco más allá
 * del D25, que no es un borde sino el sitio donde ya casi no hay luz.
 */
export const HASTA_EL_D25 = 1.35;

/** Lo que necesita la cúpula de una nube, en galácticas: el trozo de sombreador. */
export function glslDeLaNube(nube: NubeDelCatalogo, nombre: string): string {
  const { centro, largo, corto } = ejesDe(nube);
  const g = (v: Vec3): string => {
    const [x, y, z] = aplicar(GALACTICAS_DESDE_J2000, v);
    return `vec3(${x.toFixed(6)}, ${y.toFixed(6)}, ${z.toFixed(6)})`;
  };
  const a = (nube.d25 / 2) * GRADO;
  const { h } = perfilDe(nube);
  const hasta = a * HASTA_EL_D25;
  const nucleo = 0.25 * h * GRADO;
  return /* glsl */ `
  float ${nombre}(vec3 g) {
    float z = dot(g, ${g(centro)});
    if (z < ${Math.cos(hasta).toFixed(6)}) return 0.0;
    // En el plano del cielo junto a la nube, en radianes sobre su eje largo.
    float x = dot(g, ${g(largo)}) / z;
    float y = dot(g, ${g(corto)}) / z * ${nube.alargada.toFixed(4)};
    float r = sqrt(x * x + y * y);
    /*
     * El perfil exponencial, con el centro redondeado un cuarto de escala: el
     * pico de una exponencial es una punta, y una galaxia no tiene punta.
     */
    float perfil = exp((${nucleo.toFixed(6)} - sqrt(r * r + ${(nucleo * nucleo).toExponential(4)})) / ${(h * GRADO).toFixed(6)});
    return perfil * (1.0 - smoothstep(${a.toFixed(6)}, ${hasta.toFixed(6)}, r));
  }`;
}

/** La altura de una nube sobre el horizonte, en grados, con el cielo de un instante y un sitio. */
export function alturaDeLaNube(nube: NubeDelCatalogo, cielo: CieloDeAhora): number {
  const d = aplicar(cielo.mundoDesdeJ2000, unitario(nube.ra, nube.dec));
  return Math.asin(Math.max(-1, Math.min(1, d[1]))) / GRADO;
}

/** Su dirección en los ejes del juego. */
export function direccionDeLaNube(nube: NubeDelCatalogo, cielo: CieloDeAhora): Vec3 {
  return aplicar(cielo.mundoDesdeJ2000, unitario(nube.ra, nube.dec));
}

/**
 * **La altura más alta** que alcanza en el cielo desde una latitud, en grados:
 * al pasar por el meridiano, `90 − |latitud − declinación|`. Por debajo de
 * cero, desde ahí no sale nunca.
 */
export function alturaMaxima(nube: NubeDelCatalogo, latitud: number): number {
  return 90 - Math.abs(latitud - nube.dec);
}

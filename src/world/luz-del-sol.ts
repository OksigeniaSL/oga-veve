/**
 * **El color del sol, sacado de su altura**: lo que el aire deja pasar.
 *
 * Hasta ahora el color del sol estaba puesto a mano en tres alturas —en el
 * horizonte, a doce grados y a sesenta— y se interpolaba en recta entre ellas.
 * A doce grados acertaba de lleno; en los demás, no. Medido contra la cuenta de
 * aquí: con el sol a treinta y cuatro grados, a media tarde, la paleta seguía
 * dando una luz de las cinco y media, porque la recta entre doce y sesenta
 * tarda en blanquear y el sol de verdad blanquea enseguida en cuanto sube de
 * los veinte; y pegado al horizonte se quedaba en un naranja claro cuando lo
 * que llega es casi solo rojo.
 *
 * La cuenta es la de cualquier libro de dispersión atmosférica: la luz del sol
 * cruza el aire en línea recta, y por el camino la quitan las moléculas
 * (Rayleigh, mucho más al azul que al rojo, con una escala de altura de ocho
 * kilómetros), las partículas (Mie, igual a todos los colores, con kilómetro y
 * pico de escala) y el ozono (una capa alrededor de los veinticinco kilómetros,
 * que se queda con algo de verde y de rojo). Lo que pasa de cada color es la
 * exponencial de lo que ha cruzado, y lo que ha cruzado depende de la altura
 * del sol: a mediodía, unos ocho kilómetros de aire equivalente; pegado al
 * horizonte, cerca de cuarenta veces más. Las constantes son las de la
 * atmósfera de referencia de Bruneton (2017), y la forma de integrarla —una
 * Tierra redonda, sesenta y cuatro pasos más apretados cerca del suelo, y el
 * color **relativo** al del sol con el que se eligió la luz— es la de
 * `sunTransmittance` y `setSun` de la Three.js Cinematic Skill (MIT, Michael
 * Heina). Ver `CREDITOS.md` y el ADR 0035.
 *
 * Solo el color: lo normaliza al canal más alto, como la skill. **La fuerza de
 * la luz se queda a mano** (`fuerza` en `MOMENTOS`): la de verdad, con el sol
 * en el horizonte, es un cuatro por ciento de la de mediodía, y el ojo y las
 * cámaras lo compensan abriendo; el juego no tiene esa adaptación, así que esa
 * fuerza elegida hace de exposición. Y solo por encima del horizonte: con el
 * sol puesto la luz directa no llega a nada, y lo que alumbra es el cielo, que
 * sigue siendo la paleta del crepúsculo.
 *
 * Cuesta sesenta y cuatro pasos de una cuenta corta **cada vez que se pone la
 * hora**, en la CPU. En la tarjeta no cuesta nada: sigue siendo un color.
 */

type Rgb = [number, number, number];

/** La atmósfera de referencia, en kilómetros y en 1/km. */
export const ATMOSFERA = {
  /** El radio del suelo y el del techo del aire. */
  suelo: 6360,
  techo: 6460,
  /** Rayleigh al nivel del mar, por canal (rojo, verde, azul), y su escala. */
  rayleigh: [5.802e-3, 13.558e-3, 33.1e-3] as const,
  escalaRayleigh: 8,
  /** Mie, la extinción de las partículas: gris, igual en los tres canales. */
  mie: 4.44e-3,
  escalaMie: 1.2,
  /** El ozono: lo que absorbe en su máximo, y dónde está la capa. */
  ozono: [0.65e-3, 1.881e-3, 0.085e-3] as const,
  alturaDelOzono: 25,
  anchoDelOzono: 15,
} as const;

/**
 * **El sol con el que se eligió la luz**: el de la paleta de mediodía. El
 * color de cualquier otra altura sale de este, multiplicado por lo que el aire
 * deja pasar ahí y dividido por lo que dejaba pasar aquí. Así, a sesenta
 * grados no cambia nada de lo que ya se veía.
 */
export const SOL_DE_REFERENCIA = { altura: 60, color: 0xfff4e2 } as const;

/** Pasos por el camino de la luz. */
const PASOS = 64;

/**
 * Lo que deja pasar el aire de cada canal, de 0 a 1, con el sol a una altura
 * cuyo seno es `seno` y el ojo a `ojoKm` kilómetros sobre el suelo.
 *
 * El camino va del ojo al techo del aire, en la dirección del sol, sobre una
 * Tierra redonda: por eso pegado al horizonte el camino es largo pero no
 * infinito. Los pasos se aprietan cerca del ojo, que es donde está casi todo
 * el aire.
 */
export function transmitancia(seno: number, ojoKm = 0.1): Rgb {
  const a = ATMOSFERA;
  const desde = a.suelo + ojoKm;
  const lado = Math.sqrt(Math.max(0, 1 - seno * seno));
  const b = desde * seno;
  const c = desde * desde - a.techo * a.techo;
  const largo = -b + Math.sqrt(Math.max(0, b * b - c));
  let moleculas = 0;
  let particulas = 0;
  let ozono = 0;
  for (let i = 0; i < PASOS; i++) {
    const f = (i + 0.5) / PASOS;
    const t = f * f * largo;
    const dt = ((2 * f) / PASOS) * largo;
    const alto = Math.max(0, Math.hypot(lado * t, desde + seno * t) - a.suelo);
    moleculas += Math.exp(-alto / a.escalaRayleigh) * dt;
    particulas += Math.exp(-alto / a.escalaMie) * dt;
    ozono += Math.max(0, 1 - Math.abs(alto - a.alturaDelOzono) / a.anchoDelOzono) * dt;
  }
  return [0, 1, 2].map((k) =>
    Math.exp(-(a.rayleigh[k]! * moleculas + a.mie * particulas + a.ozono[k]! * ozono)),
  ) as Rgb;
}

/** De sRGB a lineal, un canal. */
function aLineal(x: number): number {
  return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
}

/** De lineal a sRGB, un canal. */
function aSrgb(x: number): number {
  return x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
}

const REFERENCIA_LINEAL = [16, 8, 0].map((d) =>
  aLineal(((SOL_DE_REFERENCIA.color >> d) & 0xff) / 255),
) as Rgb;
const PASA_EN_LA_REFERENCIA = transmitancia(
  Math.sin((SOL_DE_REFERENCIA.altura * Math.PI) / 180),
);

/**
 * El color del sol a `altura` grados, **en lineal** y con el canal más alto a
 * uno. Por debajo del horizonte da el del horizonte: lo que se haga allí es
 * cosa de quien llama. Ver `momentoDe` en `sky.ts`.
 */
export function colorDelSol(altura: number): Rgb {
  const seno = Math.sin((Math.max(0, altura) * Math.PI) / 180);
  const pasa = transmitancia(seno);
  const c = REFERENCIA_LINEAL.map((v, k) => (v * pasa[k]!) / PASA_EN_LA_REFERENCIA[k]!);
  const tope = Math.max(...c);
  return c.map((v) => v / tope) as Rgb;
}

/**
 * Lo mismo en hexadecimal sRGB, que es como se escriben los colores de las
 * paletas del cielo y como los lee `Color.setHex`.
 */
export function hexDelSol(altura: number): number {
  const c = colorDelSol(altura);
  return c.reduce(
    (hex, v) => (hex << 8) | Math.round(Math.min(1, Math.max(0, aSrgb(v))) * 255),
    0,
  );
}

/**
 * Señalización de pista.
 *
 * Antes la pista era un rectángulo marrón con unos trazos por el eje. Una
 * pista de verdad está cubierta de marcas, y no por adorno: cada una dice
 * algo, y quien aprende aquí las va a reconocer el día que mire por la
 * ventanilla de un avión de línea.
 *
 * Lo que se pinta, de cabecera hacia dentro:
 *
 * - **Umbral en piano**: la franja de barras gruesas que marca dónde empieza
 *   el asfalto utilizable. Es la marca más reconocible que existe.
 * - **Designador**: el número de la pista. Y aquí está la lección regalada —
 *   **ese número es el rumbo magnético**. La 09 apunta al 090. Al alinearse,
 *   el rumbo del HUD coincide con el número pintado en el suelo, y el clic
 *   mental está garantizado sin que nadie lo explique.
 * - **Punto de toma**: los dos rectángulos gordos, de 150 a 400 m según lo
 *   que mide la pista, que es donde hay que posar las ruedas.
 * - **Zona de toma**: los pares de barras que van contando distancia, cada
 *   ciento cincuenta metros, y donde acaban se acaba la zona.
 * - **Líneas de borde**: dicen dónde acaba lo pavimentado, que es
 *   exactamente lo que faltaba cuando el avión se salía y seguía rodando.
 *
 * Todo en geometría plana y colores planos, sin una sola imagen: los números
 * se dibujan en un lienzo al arrancar. Ver la dirección de arte.
 */

import { UNA_PASADA } from "./una-pasada";
import {
  CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import {
  LARGO_DE_LA_BARRA,
  LARGO_DEL_PUNTO_DE_VISADA,
  marcasDeLaZonaDeToma,
  puntoDeVisada,
} from "../flight/toma-larga";
import { LADO_SIN_CURVA } from "./curvatura";
import type { Scenario } from "./scenarios";

const PAINT = 0xe8e2d4;

/**
 * Construye las marcas en coordenadas locales de pista: +Z hacia la cabecera
 * de entrada, el eje en x = 0.
 */
export function createRunwayMarkings(scenario: Scenario): Group {
  const group = new Group();
  group.name = "marcas";

  const { runway } = scenario;
  const material = new MeshLambertMaterial({ color: PAINT, side: DoubleSide });

  // Líneas de borde, continuas de punta a punta.
  for (const side of [-1, 1]) {
    group.add(
      slab(
        runway.width * 0.055,
        runway.length * 0.98,
        material,
        side * (runway.width * 0.46),
        0,
      ),
    );
  }

  // Las dos cabeceras. La de entrada mira al rumbo de la pista; la contraria,
  // al recíproco: la 09 por un lado es la 27 por el otro, y es el mismo
  // trozo de asfalto.
  // Los rumbos del escenario son verdaderos; el número pintado es magnético.
  const mag = (verdadero: number) =>
    (verdadero + scenario.magneticVariation + 360) % 360;
  addThreshold(group, scenario, material, 1, mag(runway.heading));
  addThreshold(group, scenario, material, -1, mag(runway.heading + 180));

  return group;
}

/**
 * @param sign +1 para la cabecera en +Z, -1 para la contraria
 * @param heading rumbo con el que se aterriza por esta cabecera
 */
function addThreshold(
  group: Group,
  scenario: Scenario,
  material: MeshLambertMaterial,
  sign: number,
  heading: number,
): void {
  const { runway } = scenario;
  const edge = (runway.length / 2) * sign;

  // Umbral en piano: ocho barras a lo ancho, separadas del borde.
  const bars = 8;
  const barWidth = runway.width * 0.055;
  const barLength = runway.width * 0.9;
  for (let i = 0; i < bars; i++) {
    const offset = (i - (bars - 1) / 2) * runway.width * 0.105;
    group.add(
      slab(
        barWidth,
        barLength,
        material,
        offset,
        edge - sign * (barLength / 2 + 8),
      ),
    );
  }

  // Designador. El texto se dibuja en un lienzo y se pega en un plano: dos
  // cifras no justifican una fuente ni un fichero de imagen.
  const label = designator(heading);
  const texture = numberTexture(label);
  const plate = new Mesh(
    new PlaneGeometry(runway.width * 0.62, runway.width * 0.78),
    new MeshLambertMaterial({
      map: texture,
      color: texture ? 0xffffff : PAINT,
      transparent: true,
      side: DoubleSide,
      ...UNA_PASADA,
    }),
  );
  plate.rotation.x = -Math.PI / 2;
  // El número se lee desde el aire viniendo por esta cabecera, así que hay
  // que darle la vuelta en la contraria.
  plate.rotation.z = sign > 0 ? 0 : Math.PI;
  plate.position.set(0, 0.06, edge - sign * (runway.width * 1.6));
  group.add(plate);

  /*
   * Punto de toma y zona de toma, **por su tabla y con la misma cuenta que los
   * aeródromos de verdad** (`marcasDeLaZonaDeToma` en `flight/toma-larga.ts`).
   * Iban el punto a trescientos y los pares a 150, 450 y 600 en todas las
   * pistas, larga o corta. Las dos señales empiezan a su distancia del umbral;
   * `slab` va centrado, de ahí el medio largo. Aquí no hay umbral desplazado:
   * lo que mide la pista es lo que hay para aterrizar y entre umbrales.
   */
  const visada = puntoDeVisada(runway.length);
  for (const side of [-1, 1]) {
    group.add(
      slab(
        runway.width * 0.14,
        LARGO_DEL_PUNTO_DE_VISADA,
        material,
        side * runway.width * 0.24,
        edge - sign * (visada + LARGO_DEL_PUNTO_DE_VISADA / 2),
      ),
    );
  }
  for (const distance of marcasDeLaZonaDeToma(runway.length)) {
    for (const side of [-1, 1]) {
      group.add(
        slab(
          runway.width * 0.06,
          LARGO_DE_LA_BARRA,
          material,
          side * runway.width * 0.24,
          edge - sign * (distance + LARGO_DE_LA_BARRA / 2),
        ),
      );
    }
  }
}

/**
 * Número de pista a partir del rumbo: las decenas, redondeadas, con cero a la
 * izquierda. Rumbo 090 es la pista 09; rumbo 275 es la 27.
 */
/**
 * El número pintado en una cabecera, a partir de su rumbo.
 *
 * **AVISO: el rumbo que hay que darle es el MAGNÉTICO, no el verdadero.**
 *
 * El designador de una pista son los primeros dos dígitos de su rumbo
 * magnético. Y la diferencia no es un detalle: el umbral 02 de Silvio
 * Pettirossi apunta a **10° verdaderos**, así que calcularlo desde el rumbo
 * verdadero daría «01» y habríamos pintado el número equivocado en una pista
 * de verdad. Con escenarios inventados nunca se nota, porque allí no hay
 * declinación; con aeródromos reales, sí.
 *
 * Para los aeródromos extraídos no hace falta llamar a esta función: el
 * designador real viene en el propio `.aero.json`, y ahí va también la
 * declinación deducida. Esto es para el terreno inventado.
 *
 * Y la comprobación que sirve siempre: **las dos cabeceras de una pista se
 * diferencian en 18**, y no hay ninguna por encima de 36.
 */
export function designator(heading: number): string {
  const normalised = ((heading % 360) + 360) % 360;
  const tens = Math.round(normalised / 10) || 36;
  return String(tens).padStart(2, "0");
}

/** Un rectángulo de pintura tumbado sobre el asfalto. */
function slab(
  width: number,
  length: number,
  material: MeshLambertMaterial,
  x: number,
  z: number,
): Mesh {
  // En tramos, por la curva de la Tierra: ver `LADO_SIN_CURVA`.
  const geometry = new PlaneGeometry(
    width,
    length,
    1,
    Math.max(1, Math.ceil(length / LADO_SIN_CURVA)),
  );
  geometry.rotateX(-Math.PI / 2);
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, 0.05, z);
  return mesh;
}

/**
 * Dibuja el número en un lienzo. Cero bytes de imagen en el paquete.
 *
 * Devuelve `null` donde no hay DOM —los tests corren en Node— para que la
 * geometría del escenario se pueda construir y comprobar sin navegador. Los
 * tests del terreno y de la senda de aproximación se rompieron justo aquí en
 * cuanto la pista empezó a llevar números.
 */
export function numberTexture(label: string): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#e8e2d4";
  // Tipografía de pista: muy estrecha y muy alta, como la de verdad.
  context.font = `bold ${size * 0.78}px system-ui, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.setTransform(0.72, 0, 0, 1, size / 2, size / 2);
  context.fillText(label, 0, 0);
  const textura = new CanvasTexture(canvas);
  // En sRGB, que es en lo que pinta un lienzo. Ver `relojes-cabina.ts`.
  textura.colorSpace = SRGBColorSpace;
  return textura;
}

/**
 * El atlas de letreros de calle de rodaje: cada letra en amarillo sobre un
 * recuadro negro, todas en un mismo lienzo cuadriculado.
 *
 * No es un capricho de color. En un aeródromo **el amarillo dice «esto no es
 * pista»**, y por eso la letra que identifica la calle se pinta en amarillo,
 * mientras que todo lo que va escrito en la pista es blanco. Quien aprenda
 * aquí a seguir la A hasta el punto de espera está aprendiendo exactamente lo
 * que se hace de verdad.
 *
 * El recuadro negro tampoco es decorativo: sobre asfalto gris el amarillo solo
 * no se lee, y por eso los rótulos de superficie llevan siempre fondo oscuro y
 * orla amarilla.
 *
 * Van todas juntas porque cada textura suelta cuesta una llamada de dibujo, y
 * el aeródromo entero tiene un presupuesto de doce.
 */
export function letreroAtlasTexture(
  labels: readonly string[],
  lado: number,
): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const celda = 128;
  const canvas = document.createElement("canvas");
  canvas.width = celda * lado;
  canvas.height = celda * lado;
  const context = canvas.getContext("2d")!;
  labels.forEach((label, i) => {
    const x = (i % lado) * celda;
    const y = Math.floor(i / lado) * celda;
    context.fillStyle = "#14140f";
    context.fillRect(x, y, celda, celda);
    context.strokeStyle = "#e8b62c";
    context.lineWidth = celda * 0.05;
    context.strokeRect(
      x + celda * 0.07,
      y + celda * 0.07,
      celda * 0.86,
      celda * 0.86,
    );
    context.fillStyle = "#e8b62c";
    context.font = `bold ${celda * (label.length > 1 ? 0.42 : 0.6)}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(label, x + celda / 2, y + celda / 2 + celda * 0.02);
  });
  /*
   * En sRGB, que es en lo que pinta un lienzo: tomado por lineal, el negro
   * del cartel salía gris y el amarillo, lavado. Un cartel de calle de rodaje
   * es negro y amarillo en todos los aeropuertos del mundo.
   */
  const textura = new CanvasTexture(canvas);
  textura.colorSpace = SRGBColorSpace;
  return textura;
}

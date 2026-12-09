/**
 * **La pendiente de la pista por la que se despega**, de un solo sitio.
 *
 * La pista que hace falta hoy (`pistaNecesariaHoy`) la cuentan tres: la hoja
 * de carga en el hangar, la torre en el parte de salida (`Game.leerElParte`) y
 * el plan de tierra al decidir si se entra por la intersección o se remonta.
 * Si cada uno sacara la pendiente por su lado, dirían cosas distintas de la
 * misma pista. Sale de aquí.
 *
 * **De las cotas de los dos umbrales**, que son las del AD 2.12 de su AIP, y
 * de las de las puntas donde el umbral está desplazado y el AIP las publica:
 * las mismas con las que se aplana el terreno (`perfil-de-la-pista.ts`), así
 * que el asfalto por el que rueda el avión tiene esta pendiente y no otra. Sin
 * desplazados es un plano, y vale igual **desde cualquier entrada**,
 * intersección incluida: lo que queda por delante de un plano tiene la
 * pendiente del plano. El perfil entero del AIP no es un plano —Los Rodeos
 * sube un 0,65 % los primeros 662 m de la 12 y luego baja—, y desde una
 * intersección su media es otra; el mundo no lo dibuja, y la cuenta dice lo
 * que vuela el avión (ADR 0019, enmiendas H171 y H172).
 */

import type { Scenario } from "./scenarios";
import { cabeceraEnUso } from "./cabecera-en-uso";
import { cotaEnElPerfil, nudosDelPerfil } from "./perfil-de-la-pista";
import { umbralPublicado } from "./umbrales-publicados";

/**
 * La pendiente media de la pista en uso **en la dirección del despegue**, en
 * fracción: positiva cuesta arriba. La cabecera en uso es la del rumbo del
 * escenario —la que eligió el viento, ver `conViento`—. Cero si la pista no
 * tiene las dos cotas medidas, que es lo que el mundo dibuja entonces: llana.
 */
export function pendienteAlDespegar(escenario: Scenario): number {
  const pista = escenario.aerodrome?.runways[0];
  const nombre = cabeceraEnUso(escenario);
  if (!pista || nombre === null) return 0;
  const desde = pista.thresholds[nombre];
  const hasta = Object.values(pista.thresholds).find((u) => u?.xy && u !== desde);
  if (!desde?.xy || !hasta?.xy || desde.elevM === null || hasta.elevM === null) return 0;
  const largo = Math.hypot(hasta.xy[0] - desde.xy[0], hasta.xy[1] - desde.xy[1]);
  if (!(largo > 0)) return 0;
  /*
   * **Sobre la pista que se corre, con la cota de cada punto donde la pone su
   * AIP**: de la punta por la que se sale hasta donde acaba su TORA (AD 2.13).
   * En Fuerteventura la 19 no se corre entera —los últimos 1.001 m no sirven
   * para despegar— y acaba en el umbral de la 01, a 11,3 m, no en la punta sur.
   * Donde la TORA es la pista entera, de punta a punta, como antes (enmienda
   * H172).
   */
  const tora = umbralPublicado(escenario.aerodrome?.id, nombre)?.tora ?? null;
  const corre = tora !== null && tora > 0 && tora < largo ? tora : largo;
  const nudos = nudosDelPerfil(desde, hasta);
  return (cotaEnElPerfil(nudos, corre / largo) - cotaEnElPerfil(nudos, 0)) / corre;
}

/**
 * **La pendiente de la pista en uso en la dirección de la toma**, en
 * fracción: positiva cuesta arriba, que acorta la toma. Se aterriza por la
 * misma cabecera por la que se despega, la que eligió el viento, pero no
 * sobre la misma pista: la toma empieza en el umbral, que puede estar
 * desplazado, y acaba donde acaba su LDA (AD 2.13). En Fuerteventura por la
 * 01 son los 2.406 m del umbral, a 11,3 m, a la punta norte; por la TORA,
 * los 3.406 desde la punta sur. Sin LDA publicada, del umbral a la otra
 * punta (H229). Cero si a la pista le falta alguna cota, como
 * `pendienteAlDespegar`.
 */
export function pendienteAlAterrizar(escenario: Scenario): number {
  const pista = escenario.aerodrome?.runways[0];
  const nombre = cabeceraEnUso(escenario);
  if (!pista || nombre === null) return 0;
  const desde = pista.thresholds[nombre];
  const hasta = Object.values(pista.thresholds).find((u) => u?.xy && u !== desde);
  if (!desde?.xy || !hasta?.xy || desde.elevM === null || hasta.elevM === null) return 0;
  const largo = Math.hypot(hasta.xy[0] - desde.xy[0], hasta.xy[1] - desde.xy[1]);
  if (!(largo > 0)) return 0;
  const umbral = Math.min(largo, Math.max(0, desde.displacedM));
  const lda = umbralPublicado(escenario.aerodrome?.id, nombre)?.lda ?? null;
  const fin = lda !== null && lda > 0 ? Math.min(largo, umbral + lda) : largo;
  if (!(fin > umbral)) return 0;
  const nudos = nudosDelPerfil(desde, hasta);
  return (cotaEnElPerfil(nudos, fin / largo) - cotaEnElPerfil(nudos, umbral / largo)) / (fin - umbral);
}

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
 * las mismas con las que se aplana el terreno: `Terrain.cotaDeLaPista`
 * interpola entre ellas, así que el asfalto por el que rueda el avión tiene
 * esta pendiente y no otra. Por eso vale igual **desde cualquier entrada**,
 * intersección incluida: lo que queda por delante de un plano tiene la
 * pendiente del plano. El perfil del AIP no es un plano —Los Rodeos sube un
 * 0,65 % los primeros 662 m de la 12 y luego baja—, y desde una intersección
 * su media es otra; el mundo no lo dibuja, y la cuenta dice lo que vuela el
 * avión (ADR 0019, enmienda H171).
 */

import type { Scenario } from "./scenarios";
import { cabeceraEnUso } from "./cabecera-en-uso";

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
  return (hasta.elevM - desde.elevM) / largo;
}

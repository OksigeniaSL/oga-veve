/**
 * El umbral desplazado: dónde **empieza la pista para aterrizar**, que no
 * siempre es donde empieza el asfalto.
 *
 * Hay cabeceras cuyo umbral de aterrizaje está metido pista adentro. El trozo
 * de antes es pista de verdad —se rueda por él y se despega desde él, con toda
 * su longitud—, pero **no se toca en él**: por un obstáculo en la
 * aproximación, por ruido o porque el firme de esa punta no aguanta un
 * aterrizaje. En Fuerteventura, la 01 tiene su umbral a mil metros de la punta
 * y la 19 a cuatrocientos sesenta; en Lanzarote, la 03 a ochenta y siete.
 *
 * El dato viene del fichero del aeródromo (`displacedM`, de OpenStreetMap) y
 * aquí solo se lee: **donde no está, es cero y todo sigue como siempre**.
 *
 * Lo que cambia con él es todo lo que dice «por aquí se aterriza»: la senda
 * (aros, hilo, PAPI y luces de aproximación), el embudo de final, la
 * distancia al umbral con la que se miden los mínimos y el aviso de terreno,
 * el «ya podés tocar», el veredicto de la toma y dónde se supone que se deja
 * de correr. Lo que no cambia es lo que dice «esto es pista»: el rectángulo
 * del asfalto, por dónde se rueda y desde dónde se despega.
 *
 * Y se pinta como se pinta de verdad, que es lo que lo hace reconocible el día
 * que se vea desde una ventanilla: flechas blancas por el eje apuntando al
 * umbral y una barra blanca de lado a lado donde empieza la pista para
 * aterrizar. Ver `runway-markings.ts`.
 */

/** Lo que hace falta de una pista para saber dónde se aterriza en ella. */
export interface ConUmbralDesplazado {
  readonly length: number;
  /**
   * Metros de asfalto antes del umbral de aterrizaje **de la cabecera en
   * uso**, la de `heading`. Cero o ausente: el umbral está en la punta.
   */
  readonly desplazado?: number;
}

/**
 * Lo que hace falta para saber **hasta dónde** se aterriza: la otra punta y
 * si la pista para aterrizar acaba en su umbral. Ver `umbrales-publicados.ts`.
 */
export interface ConFinDeToma extends ConUmbralDesplazado {
  /** El desplazado de la cabecera de enfrente, m. */
  readonly desplazadoEnfrente?: number;
  /**
   * Si aterrizando por esta cabecera la pista acaba **en el umbral de
   * enfrente** y no en la punta del asfalto: en La Palma, las dos; en
   * Lanzarote, la 21.
   */
  readonly acabaEnElOtroUmbral?: boolean;
}

/**
 * **La distancia de aterrizaje**, m: del umbral de aterrizaje al final de la
 * pista para aterrizar. Es la LDA de la tabla 2.13 del AIP, sacada de la
 * geometría. Donde no hay nada desplazado, el largo de la pista.
 */
export function paraAterrizarDe(pista: ConFinDeToma): number {
  return hastaElUmbralDeToma(pista) + hastaElFinDeToma(pista);
}

/**
 * **Del umbral de aterrizaje al de enfrente**, m. Con él se cuentan los pares
 * de la zona de toma, que se pintan en las dos cabeceras: ver
 * `marcasDeLaZonaDeToma` en `flight/toma-larga.ts`. Sin desplazados, lo que
 * mide la pista; en Fuerteventura, mil cuatrocientos metros menos.
 */
export function entreUmbralesDe(pista: ConFinDeToma): number {
  return (
    hastaElUmbralDeToma(pista) +
    hastaElUmbralDeToma({ length: pista.length, desplazado: pista.desplazadoEnfrente })
  );
}

/**
 * Del centro de la pista al **final de la pista para aterrizar**, hacia
 * delante, m: la punta del asfalto, o el umbral de enfrente si la pista acaba
 * en él. Se pasa a `puntoDePista` como `hastaElUmbralDeToma`, con el signo al
 * revés.
 *
 * Existe por La Palma: con sus dos umbrales desplazados, el último trozo de
 * asfalto de cada cabecera es el primero de la otra —«the last 142 m of RWY 18
 * are not usable for take-off and landing»—, y medir la pista que queda hasta
 * la punta daba ciento cuarenta y dos metros que no se pueden usar para parar.
 */
export function hastaElFinDeToma(pista: ConFinDeToma): number {
  if (!pista.acabaEnElOtroUmbral) return pista.length / 2;
  return hastaElUmbralDeToma({ length: pista.length, desplazado: pista.desplazadoEnfrente });
}

/** Cuánto asfalto hay antes del umbral de aterrizaje en uso, m. */
export function desplazadoDe(pista: ConUmbralDesplazado): number {
  const d = pista.desplazado ?? 0;
  // Nunca más de media pista: un dato así no es un umbral desplazado, es un
  // dato roto, y con él el umbral de aterrizaje acabaría por detrás del de la
  // otra punta.
  return Number.isFinite(d) ? Math.max(0, Math.min(d, pista.length / 2)) : 0;
}

/**
 * Cuánto hay del centro de la pista a su umbral de aterrizaje, hacia la
 * cabecera en uso, m.
 *
 * Es la cuenta que en todo el juego se escribía `length / 2`, y lo sigue
 * siendo donde no hay umbral desplazado. Se pasa tal cual a `puntoDePista` o a
 * `enLaPistaDe` para tener el punto.
 */
export function hastaElUmbralDeToma(pista: ConUmbralDesplazado): number {
  return pista.length / 2 - desplazadoDe(pista);
}

/**
 * Si un punto a lo largo del eje —medido desde el centro, positivo hacia
 * delante— cae **en la zona desplazada**: pista, pero antes del umbral de
 * aterrizaje.
 */
export function enLaZonaDesplazada(
  pista: ConUmbralDesplazado,
  along: number,
): boolean {
  const d = desplazadoDe(pista);
  return d > 0 && along >= -pista.length / 2 && along < -hastaElUmbralDeToma(pista);
}

/** Una pista con sus dos umbrales desplazados y su rumbo, en grados. */
export interface PistaConSusUmbrales extends ConUmbralDesplazado {
  readonly heading: number;
  /** El desplazado de la cabecera de la otra punta, m. */
  readonly desplazadoEnfrente?: number;
}

/**
 * **La misma pista vista desde la otra cabecera**, con lo de cada punta
 * cambiado de sitio: el rumbo, los dos desplazados y dónde acaba cada una.
 *
 * Estaba escrito tres veces —en las sondas, en la otra cabecera y en una
 * prueba— con solo los desplazados, y la de dónde acaba la pista se habría
 * quedado mirando hacia el lado de antes.
 */
export function vistaDesdeLaOtraCabecera<
  P extends {
    readonly heading: number;
    readonly desplazado?: number;
    readonly desplazadoEnfrente?: number;
    readonly acabaEnElOtroUmbral?: boolean;
    readonly acabaEnElOtroUmbralEnfrente?: boolean;
    readonly origenDeLaSenda?: number | null;
    readonly origenDeLaSendaEnfrente?: number | null;
  },
>(p: P): P {
  return {
    ...p,
    heading: (p.heading + 180) % 360,
    desplazado: p.desplazadoEnfrente ?? 0,
    desplazadoEnfrente: p.desplazado ?? 0,
    acabaEnElOtroUmbral: p.acabaEnElOtroUmbralEnfrente ?? false,
    acabaEnElOtroUmbralEnfrente: p.acabaEnElOtroUmbral ?? false,
    // El PAPI de cada punta, que es donde empieza su punto de visada.
    origenDeLaSenda: p.origenDeLaSendaEnfrente ?? null,
    origenDeLaSendaEnfrente: p.origenDeLaSenda ?? null,
  };
}

/**
 * La misma pista **vista por quien llega con este rumbo**: a lo largo del eje
 * hacia donde va, y con el desplazado de la cabecera por la que entra.
 *
 * Quien aterriza por la otra punta —con el viento de cola, o porque sí— entra
 * por el otro umbral, y ese tiene el suyo: en Fuerteventura, cuatrocientos
 * sesenta metros la 19 frente a los mil de la 01.
 */
function vistaPorQuienLlega(
  pista: PistaConSusUmbrales,
  along: number,
  rumbo: number,
): { pista: ConUmbralDesplazado; along: number } {
  const giro = ((rumbo - pista.heading) * Math.PI) / 180;
  if (Math.cos(giro) >= 0) return { pista, along };
  return {
    pista: { length: pista.length, desplazado: pista.desplazadoEnfrente },
    along: -along,
  };
}

/**
 * Si se toca aquí, ¿es **antes del umbral de aterrizaje**? `along` desde el
 * centro, positivo hacia `heading`; `rumbo` del avión, en grados.
 */
export function antesDelUmbralDeToma(
  pista: PistaConSusUmbrales,
  along: number,
  rumbo: number,
): boolean {
  const v = vistaPorQuienLlega(pista, along, rumbo);
  return enLaZonaDesplazada(v.pista, v.along);
}

/**
 * ¿Está sobre la pista **donde se puede tocar**: de su umbral de aterrizaje a
 * la otra punta? Es donde se dice «ya podés tocar».
 *
 * **Sin margen por delante del umbral**, y eso es todo el arreglo. Llevaba
 * trescientos metros, los mismos con los que el aviso de terreno se calla
 * llegando a la pista —ver `ANTES_DEL_UMBRAL` en `pistas-del-vuelo.ts`—, y son dos
 * preguntas distintas: callar el aviso antes del umbral es no asustar a quien
 * cruza la valla a quince metros; decir «tocá» antes del umbral es mandar
 * tocar donde no se puede. Con el desplazado se veía: en la 01 de
 * Fuerteventura, con una final baja, el aviso salía sobre las flechas a 249
 * metros de la barra, el avión tocaba 108 metros antes de ella y la
 * instructora le decía «corto». Dos instrucciones contradictorias, y justo en
 * el caso para el que existe el umbral desplazado. Sin desplazado era lo
 * mismo sobre el campo, que es peor.
 *
 * Y no se pierde el aviso de quien viene bien: la senda cruza el umbral a
 * quince metros, por debajo de los dieciocho de `ALTURA_DE_TOMA`, así que lo
 * oye al pasar la barra. Quien viene bajo lo oye también ahí, y no antes.
 */
export function sobreDondeSeToca(
  pista: PistaConSusUmbrales,
  along: number,
  rumbo: number,
): boolean {
  const v = vistaPorQuienLlega(pista, along, rumbo);
  return v.along >= -hastaElUmbralDeToma(v.pista) && v.along <= pista.length / 2;
}

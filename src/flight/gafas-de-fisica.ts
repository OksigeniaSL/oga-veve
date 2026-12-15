/**
 * **Las gafas de física: lo que ya calcula el modelo, a la vista** (#40).
 *
 * La regla del issue es la de todo este módulo: **toda visualización es una
 * lectura del estado real del motor de vuelo, nunca una animación aparte.** Una
 * flecha que no fuera la fuerza calculada sería un fraude. Así que aquí no se
 * calcula ninguna fuerza: se leen las que el modelo acaba de sumar
 * (`FlightModel.fuerzas`) y se ponen a escala. Y donde el modelo no las tiene
 * —el sencillo de Guyrami, que persigue una velocidad, o el helicóptero— no se
 * dibuja nada: no se inventan.
 *
 * Dos piezas, la primera parte del issue:
 *
 * - **La cuña del ángulo de ataque**, entre el eje del avión y el aire que le
 *   llega. «La menos vistosa y la más valiosa»: es lo que decide la pérdida, y
 *   la pérdida no depende de la velocidad sino de este ángulo.
 * - **Las fuerzas**, a escala relativa de verdad: el peso mide siempre lo
 *   mismo y las demás, lo que son a su lado. Volando recto y nivelado la
 *   sustentación iguala al peso; en un viraje crece, porque además de sostener
 *   tiene que torcer la trayectoria.
 *
 * Y una cosa que no se enseña aunque salga en mil libros: la explicación de los
 * tiempos de tránsito iguales. La sustentación sí es una diferencia de presión,
 * y el ángulo de ataque es lo que la manda; por eso la cuña va al lado de las
 * flechas, y no un dibujo de caminos por encima y por debajo del ala.
 */

import { anguloDePerdida, sustentacionDeLosFlaps } from "./flaps";
import type { Fuerzas } from "./model";

/** Lo que la cuña necesita de la ficha. */
export interface FichaDeLaCuna {
  readonly aero: { readonly cl0: number; readonly clAlpha: number; readonly alphaStall: number };
  readonly flapsLift: number;
  readonly sustentacionPorMuesca?: readonly number[];
  readonly bordeDeAtaque?: { readonly perdidaPorMuesca: readonly number[] };
}

/**
 * **El margen de la aproximación**, en veces la velocidad de pérdida: por
 * debajo de él, la cuña pasa a ámbar.
 *
 * Es el 1,3 clásico de la velocidad de referencia de la final (14 CFR 25.125,
 * antes de la VSR: VREF no menos de 1,3 VS). Volando más deprisa que eso hay
 * más margen que en ninguna final; por debajo, se va con menos que el que se
 * deja para aterrizar.
 */
export const MARGEN_DE_LA_FINAL = 1.3;

/**
 * **El margen de la cuña roja**, en veces la velocidad de pérdida.
 *
 * Por debajo de todas las velocidades que se vuelan a propósito —la más baja,
 * la V2, no baja de 1,13 la de pérdida de referencia ni de 1,2 la de antes— y
 * por encima del avisador, que suena a 1,07 (`MARGEN_DEL_AVISADOR`). Así la
 * cuña está roja **antes** de que suene «stall»: lo que se ve no va detrás de
 * lo que se oye.
 */
export const MARGEN_ROJO = 1.1;

/** Los dos ángulos de ataque donde cambia de color la cuña, rad. */
export interface UmbralesDeLaCuna {
  readonly ambar: number;
  readonly rojo: number;
  /** Y el de la pérdida de la ficha con esos flaps, para dibujar la escala. */
  readonly perdida: number;
}

/**
 * **Dónde cambia de color la cuña, con estos flaps**, rad.
 *
 * Con la pérdida **de la ficha**, la del avión de verdad, y no con la que el
 * modelo alarga en los peldaños de abajo para perdonar el tirón de un crío: lo
 * que se enseña es real, y la red del peldaño es una ayuda, no el avión.
 *
 * Contado como lo cuenta un avisador (`anguloDeAviso`): no como una parte del
 * ángulo, que con los flaps fuera cambia de sentido, sino por la sustentación
 * que da el ala. Volando recto, ir a `veces` la velocidad de pérdida es pedirle
 * al ala `CLmax / veces²`; el ángulo que da eso con los flaps así es el umbral.
 */
export function umbralesDeLaCuna(a: FichaDeLaCuna, flaps: number): UmbralesDeLaCuna {
  const perdida = anguloDePerdida(a, flaps);
  const conLosFlaps = sustentacionDeLosFlaps(a, flaps);
  const clMax = a.aero.cl0 + a.aero.clAlpha * perdida + conLosFlaps;
  const angulo = (veces: number): number =>
    (clMax / (veces * veces) - a.aero.cl0 - conLosFlaps) / a.aero.clAlpha;
  return { ambar: angulo(MARGEN_DE_LA_FINAL), rojo: angulo(MARGEN_ROJO), perdida };
}

/** Los tres colores de la cuña: los de la cabina, normal, cerca del límite y el límite. */
export type ColorDeLaCuna = "normal" | "precaucion" | "limite";

/**
 * **De qué color va la cuña con este ángulo.** Con signo: empujando, el ala no
 * se acerca a la pérdida de la que avisa nadie, igual que el avisador.
 */
export function colorDeLaCuna(alpha: number, u: UmbralesDeLaCuna): ColorDeLaCuna {
  if (alpha >= u.rojo) return "limite";
  if (alpha >= u.ambar) return "precaucion";
  return "normal";
}

/**
 * **Cuánto mide el peso dibujado**, en veces la envergadura.
 *
 * Media envergadura: se ve entera desde la cámara de detrás y el doble —un
 * viraje de sesenta grados— todavía cabe en la pantalla.
 */
export const PESO_EN_ENVERGADURAS = 0.5;

/** Una flecha en los ejes del dibujo del avión: x a la derecha, y arriba, z hacia la cola. */
export interface Flecha {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * **Las fuerzas del paso, a escala y en los ejes del avión**, m.
 *
 * El peso mide `largoDelPeso` y cada una de las otras, lo que es a su lado: la
 * sustentación de un avión que sostiene su peso, lo mismo; la resistencia de un
 * reactor en crucero, la decimoquinta parte. Las direcciones son las de las
 * cuentas del modelo (`step` en `fdm.ts`): la sustentación, perpendicular al
 * aire en el plano de simetría, inclinada hacia delante el ángulo de ataque;
 * la resistencia, a favor del aire; el empuje, por el eje. El peso va hacia
 * abajo del mundo, y por eso no está aquí: lo pone quien sabe hacia dónde
 * está el suelo.
 */
export function flechasDelAvion(
  f: Readonly<Fuerzas>,
  largoDelPeso: number,
): { readonly sustentacion: Flecha; readonly resistencia: Flecha; readonly empuje: Flecha; readonly peso: number } {
  const k = f.peso > 0 ? largoDelPeso / f.peso : 0;
  const sen = Math.sin(f.alpha);
  const cos = Math.cos(f.alpha);
  // El morro es −z y arriba es +y. Ver `FORWARD_LOCAL` en `fdm.ts`.
  return {
    sustentacion: { x: 0, y: f.sustentacion * k * cos, z: -f.sustentacion * k * sen },
    resistencia: { x: 0, y: f.resistencia * k * sen, z: f.resistencia * k * cos },
    empuje: { x: 0, y: 0, z: -f.empuje * k },
    peso: f.peso * k,
  };
}

/**
 * **La cuña dibujada de perfil**, con el morro a la derecha, en las unidades
 * del dibujo: el arco que va del eje del avión a la dirección por la que el
 * avión se mueve por el aire.
 *
 * El ángulo, tal cual, sin agrandarlo: cinco grados son una cuña fina, y eso
 * también es la lección. En el dibujo `y` crece hacia abajo, así que con el
 * ángulo positivo —el aire que viene de debajo del morro— la línea del
 * movimiento queda por debajo del eje.
 */
export function cunaDePerfil(
  alpha: number,
  cx: number,
  cy: number,
  radio: number,
): { readonly cuna: string; readonly punta: { readonly x: number; readonly y: number } } {
  const x = cx + radio * Math.cos(alpha);
  const y = cy + radio * Math.sin(alpha);
  const barrido = alpha >= 0 ? 1 : 0;
  const r = (v: number): string => v.toFixed(2);
  return {
    cuna: `M${r(cx)} ${r(cy)} L${r(cx + radio)} ${r(cy)} A${r(radio)} ${r(radio)} 0 0 ${barrido} ${r(x)} ${r(y)} Z`,
    punta: { x, y },
  };
}

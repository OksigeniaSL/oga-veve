/**
 * **Contar las filas hasta la salida**, en la demostración de seguridad (#81).
 *
 * La demostración ya dice dónde están las salidas y que la más cercana puede
 * estar detrás, y Ara se asoma al pasillo a mirarla. Lo que faltaba es lo que
 * sirve el día que hay humo: con humo no se ve nada, ni el letrero ni las
 * luces del suelo, y se llega a la puerta tocando los respaldos con la mano.
 * Por eso se cuentan antes, con la cabina tranquila y la luz encendida.
 *
 * Así que detrás de las salidas la tripulación pide contarlas, y Ara lo hace
 * asomada al pasillo: toca el respaldo de cada fila de delante, se ve el
 * número y lo dice, hasta la puerta. El número es **el de su asiento en esa
 * cabina**, el mismo que pone las filas y las puertas en el mundo
 * (`filasHastaLaSalida` en `world/pasillo-de-pasaje.ts`), y le llega a la
 * escena por la lectura del vuelo: no hay un número escrito aparte que se
 * pueda quedar viejo si cambia el modelo o el asiento. Si la escena no lo
 * tiene —un avión sin cabina medida, o con la salida más cercana detrás, que
 * desde el pasillo no se ve—, la tripulación lo pide igual y Ara no cuenta:
 * contar un número inventado enseñaría a contar mal.
 *
 * La mano que toca cada respaldo la pinta el juego encima del respaldo de
 * verdad, con la fila de cada frase (`Linea.fila`). Ver `ui/cuenta-de-filas.ts`.
 */

import type { Linea } from "./conversacion";

/**
 * **Hasta cuántas filas cuenta Ara**, una frase grabada por número. Las dos
 * cabinas que vuelan el pasaje quedan muy por debajo —nueve en el JAZ 90 y
 * cinco en el JAZ 110—; si alguna pasara de aquí, no cuenta, que una cuenta
 * que se queda a medias tampoco es verdad.
 */
export const FILAS_QUE_SE_CUENTAN = 12;

/** La tripulación pide contar las filas, por la megafonía. */
export const PIDE_CONTAR_LAS_FILAS: Linea = {
  quien: "tripulacion",
  clave: "inicio.tripulacion.pasaje.demo.filas",
  megafonia: true,
};

/** La clave del número que dice Ara al tocar el respaldo de la fila `n`. */
export const claveDeLaFila = (n: number): string => `inicio.ara.pasaje.fila.${n}`;

/** Si la frase es uno de los números de la cuenta: lo que va al compás del dedo. */
export const esUnNumeroDeLaCuenta = (l: Linea): boolean =>
  l.quien === "ara" && l.fila !== undefined && l.clave === claveDeLaFila(l.fila);

/**
 * **Contar con Ara tocando la pantalla** (#81, H231). Mientras Ara cuenta,
 * quien juega puede contar con ella: cada toque es una fila, y Ara la dice
 * con la mano en ese respaldo y el número grande encima. Al primer toque, los
 * números que quedan esperan cada uno su toque, este rato como mucho —s de
 * escena, desde que Ara podría decirlo—; si no llega, Ara sigue sola a su
 * paso, como si nadie hubiera tocado. Quien no toca oye la cuenta de siempre:
 * no se espera a nadie ni se castiga nada.
 *
 * Dos segundos y medio: lo que tarda un niño pequeño en levantar el dedo y
 * volver a tocar con calma, el doble del paso de Ara —un número de unos
 * siete décimos y el silencio entre frases—. Con nueve filas y un niño que no
 * vuelve a tocar, la cuenta se alarga eso una vez, no nueve.
 */
export const ESPERA_AL_DEDO = 2.5;

/**
 * **Lo que se dice para contar las filas**: la tripulación lo pide y, si se
 * sabe cuántas hay, Ara las cuenta una a una, cada número con el respaldo que
 * toca, y acaba con la mano en el último, que es el que tiene la puerta
 * delante.
 */
export function laCuentaDeLasFilas(filas: number | null | undefined): readonly Linea[] {
  if (!filas || filas < 1 || filas > FILAS_QUE_SE_CUENTAN || !Number.isInteger(filas)) return [PIDE_CONTAR_LAS_FILAS];
  const cuenta: Linea[] = [];
  for (let n = 1; n <= filas; n++) cuenta.push({ quien: "ara", clave: claveDeLaFila(n), fila: n });
  return [
    PIDE_CONTAR_LAS_FILAS,
    ...cuenta,
    { quien: "ara", clave: "inicio.ara.pasaje.filasContadas", fila: filas },
  ];
}

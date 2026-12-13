/**
 * Lo transparente de doble cara, en una sola pasada.
 *
 * three pinta un material transparente de doble cara en **dos pasadas**: la
 * cara de atrás primero y la de delante después, para que un objeto cerrado
 * de colores distintos se vea por dentro en buen orden. Son dos dibujos en
 * vez de uno, y para hacerlos le cambia la cara y lo marca como cambiado
 * (`needsUpdate`) dos veces en cada fotograma: cada marca le hace volver a
 * mirar qué programa le toca. Arreglado el bucle doble de la H259, la sonda
 * contó en el puesto de Tenerife Norte tres materiales que subían de versión
 * dos veces por fotograma: los letreros de las calles, la sombra del avión y
 * una zona del cielo; y en Asunción, además, el número de la pista.
 *
 * En este juego no hay nada transparente de doble cara que necesite ese
 * orden. O es una lámina plana —letreros, números, sombra, discos de hélice,
 * la raya del camino—, y de una lámina se ve una cara cada vez; o es un
 * volumen de **un solo color** —el haz del objetivo, el de la cabecera, la
 * cortina de una zona, la de lluvia, el cristal de la cabina—, y dos capas del
 * mismo color se mezclan igual en cualquier orden: con la mezcla normal da
 * `C·(a₁ + a₂ − a₁a₂) + fondo·(1 − a₁)(1 − a₂)`, que no cambia si se cambian
 * a₁ y a₂; o suma luz, como el rayo, y sumar tampoco tiene orden. Lo único
 * que se pierde es la niebla, que tiñe un poco distinto la pared lejana y la
 * cercana: una diferencia de a₁·a₂ por la diferencia de niebla, solo donde se
 * cruzan las dos.
 *
 * Lo vigila `una-pasada.test.ts` en los fuentes y, en la escena, el banco de
 * rendimiento, que da un ✗ a un material que cambia de versión en cada
 * fotograma.
 */
export const UNA_PASADA = { forceSinglePass: true } as const;

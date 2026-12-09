# 0036 — Las zonas restringidas, donde están

Fecha: 2026-12-09
Estado: aceptado · H222 (issue #93) · módulos nuevos `world/zonas-publicadas.ts`
y `world/zonas-en-el-cielo.ts`; la carta (`ui/mapa.ts`), las dos pantallas de
navegación (`ui/carta.ts`, `ui/tablero.ts`, `world/pantallas-cabina.ts`) y la
instructora (`Game.mirarLasZonas`)

## Contexto

Del issue #93 quedaba «el espacio aéreo pintado en el cielo, con las zonas
prohibidas y restringidas». El juego ya sabía de los TMA para la radio
(`flight/dependencia.ts`), pero no había ninguna zona en la carta, ni en la
pantalla de navegación, ni por la ventana. Y la primera que pisan las rutas
del juego es la del Teide: el parque nacional es la GCR151, del suelo al
FL220, a once millas de Los Rodeos.

## Decisión

**Las zonas, del ENR 5.1 de su AIP y de ningún otro sitio.** Las de Canarias
salen del AIP de España (ENAIRE), con su página en cada una: cuatro parques
nacionales (GCR148 a GCR151), los dos observatorios del IAC con sus tres
sectores (GCR174 y GCR175) y once peligrosas de tiro. No hay ninguna
prohibida en Canarias. Quedan fuera la GCR173 (Islas Salvajes, a 30° N) y la
GCD79 (Canasur, mar adentro, con el contorno en una página sin comprobar).

**Paraguay, ninguna.** El AIP de la DINAC tiene ENR 5.1 (páginas 5.1-1 a
5.1-3, del 04 NOV 2021, según su GEN 0.4), pero no viene en la enmienda que hay
bajada y su web no respondía. Una zona sin fuente enseñaría un sitio que no
existe. Se pone cuando se pueda bajar.

**Con el símbolo de la carta.** Anexo 4, recogido en el GEN 2.3 de cualquier
AIP: la raya del borde y un rayado corto por dentro, con la designación y sus
dos límites tal como los escribe el AIP («GCR151», «FL220/SFC»). Igual en la
carta, en tinta azul de datos aeronáuticos, y en las dos pantallas de
navegación, en blanco a media tinta: es un dato, no un aviso.

**En el cielo, una cortina rayada sobre el borde**, del límite de abajo al de
arriba, que se enciende a menos de cuatro millas, nunca pasa de 0,42 de
opacidad, no escribe profundidad y se apaga hacia arriba. Más lejos, la malla
no se dibuja.

**Quien juega, a dos millas de un parque y por debajo del techo.** La tarjeta con el borde
rayado y la flecha que lo rodea, en los cuatro peldaños; la palabra en el
segundo y la designación con sus límites desde el tercero. La instructora lo
cuenta una vez por vuelo en los tres de abajo, y si se entra en un parque,
que se sale por lo más corto y con calma. Nada se rompe ni se pinta de rojo.

**Las peligrosas no se cuentan.** Se activan por NOTAM, el juego no tiene
NOTAM, y la GCD23 queda junto a la final de la 30 de Los Rodeos: contarla en
cada llegada sería avisar de algo que casi nunca está activo.

**Las del IAC tampoco.** El AIP manda pedir la autorización al IAC para
cruzarlas, y cada llegada a La Palma baja por la de Roque de los Muchachos.
Contarla en cada vuelo enseñaría que todas esas llegadas se meten donde no
deben. Se pintan, porque están, y no se dice nada al cruzarlas.

**El control no dice nada.** En lo que hay a mano —los reglamentos y el AIP de
la DINAC, el AIP de España— no hay una frase publicada para avisar a quien se
acerca a una zona restringida, y no se inventa una: en el peldaño de cabina
queda la tarjeta con la designación y los límites, que es lo que se lee en la
carta.

## Consecuencias

- Una zona nueva es una fila con su página del ENR 5.1, y entra sola en la
  carta, en las dos pantallas y en el cielo.
- Las peligrosas se pintan siempre, aunque solo estén activas por NOTAM: el
  juego no tiene NOTAM, y la carta también las pinta siempre.
- Si un día hay frase de control publicada para esto, va en `mirarLasZonas`,
  delante de la instructora y no a la vez.

## Enmienda H225 (09-12-2026): los rótulos no se pisan

Cerca de Los Rodeos, con la pantalla de navegación a 40 NM, caen en el disco
el Teide, los tres anillos de Izaña y tres peligrosas. Cada rótulo iba al
punto de su contorno más cercano al avión, y dentro de una zona junto al
avión, así que se amontonaban todos en el centro, encima del avión y de los
puntos de la ruta. En la carta grande pasaba lo mismo alrededor de Tenerife
y de Gran Canaria, con los rótulos encima de las radioayudas.

No hay a mano un manual de pantalla que diga cómo coloca estos rótulos. Se
sigue la regla de cualquier carta: un rótulo no se escribe encima de otro, y
si no cabe se quita el texto antes que montarlo. En concreto:

- **Un rótulo por designación.** Los anillos A, B y C de la GCR174 son la
  misma zona: uno lleva rótulo, el suyo con sus límites, y los otros dos
  solo la raya y el rayado. En la pantalla de navegación, el anillo con el
  borde más cerca del avión; en la carta grande, el primero donde quepa.
- **En la pantalla de navegación** (`zonasEnLaCarta`, para las dos
  superficies), de la zona más cercana a la más lejana, cada rótulo busca
  por su contorno, desde el punto más cercano al avión, el primer sitio
  donde cabe entero en el disco sin tocar el avión, los puntos del plan con
  su nombre y su cota, el T/D y el T/C, el destino, el alternativo, los
  tráficos ni otro rótulo de zona.
- **En la carta grande** (`rotularZonas`), por dentro del contorno y
  empezando por el norte, después de las radioayudas, los campos y la rosa,
  y antes de los demás rótulos, que ya lo esquivan.
- **Si no cabe, la zona se queda sin rótulo.** El contorno rayado ya dice que
  ahí hay una zona, y al cerrar el rango o acercar el plano el nombre sale.

`scripts/ver-las-zonas.mjs` lo mide en píxeles de pantalla en la tablet y en
el teléfono apaisado, con el cuadro abierto.

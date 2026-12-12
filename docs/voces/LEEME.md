# Las voces del juego

Once voces —cuántas frases y caracteres lleva cada una lo dice el guion al
acabar—. Esto dice **qué se graba, con qué voz, cómo vuelve y qué se le
hace después**.

La lista la genera el propio juego, así que nunca se queda vieja:

```bash
node scripts/frases-para-grabar.mjs
```

Escribe en esta carpeta:

| fichero           | para qué                                                                |
| ----------------- | ----------------------------------------------------------------------- |
| `frases.tsv`      | la tabla entera: voz, fichero, idioma, texto y dónde suena              |
| `frases.json`     | lo mismo, para que lo lea el juego                                      |
| `guion-<voz>.txt` | **solo el texto**, una frase por línea: es lo que se pega en el estudio |
| `guion-<voz>.tsv` | el mismo guion numerado, para casar los audios que vuelven              |

## Las once voces

| voz                | idioma                                  | frases | cómo suena                                                      | por qué                                                                                                                                                                                                                                                                                                |
| ------------------ | --------------------------------------- | ------ | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **instructor**     | castellano paraguayo                    | 83     | cercana, tranquila, **hablándole a un chico**                   | Es la voz que sustituye al texto en el peldaño que empieza a los cuatro años y no lee. Es la que más se oye y la que más importa.                                                                                                                                                                      |
| **cabina**         | inglés aeronáutico                      | 21     | seca, plana, **sin emoción**                                    | Son los cantos del avión: _terrain, pull up_, _one hundred_, _V1_. En un avión de verdad los dice una máquina, y por eso una voz con intención suena mal aquí.                                                                                                                                         |
| **torre**          | inglés aeronáutico y castellano         | 7      | neutra, profesional, con prisa                                  | Va con efecto de radio, y por eso se graba **limpia**: el filtro se pone después.                                                                                                                                                                                                                      |
| **torre-canarias** | castellano canario e inglés aeronáutico | 2      | **Yeray**: hombre, grave y sin prisa, con el habla de las islas | La torre de los campos canarios. No es solo acento: son otras palabras —«puedes entrar», no «podés»—, porque una torre de Tenerife que vosea suena tan rara como una de Asunción que no lo haga. Quién habla así lo dice el indicativo OACI: todo lo que empieza por `GC`. Ver `src/i18n/habla.ts`.    |
| **comandante** | castellano paraguayo | 242 | **Jazlyn**: mujer joven, clara y con chispa, hablando por el altavoz del techo | La megafonía de cabina. Es la única voz del juego que **no** es cercana —le habla a cien personas— y por eso se reconoce sin saber quién es. Solo suena en los aviones que llevan pasaje: del turbohélice para arriba. Sin efecto de radio: la torre suena por una radio y esto por un altavoz, que es otra cosa. Ver `src/audio/megafonia.ts`. |
| **otro**           | castellano paraguayo                    | 5      | otra persona, otro timbre                                       | Otro avión en la frecuencia. **Ya suenan en el juego** con la voz del sistema: ver `src/flight/radio.ts`, que las dice en orden —saluda, rueda, viento en cola, final, pista libre— y se calla en cuanto habla el instructor. No hay tráfico dibujado todavía (#118), pero la radio ya no está muerta. |
| **tripulacion** | castellano paraguayo | 8 | **Derlis**: hombre joven, cálido y atento, por el altavoz del techo | La tripulación de cabina de los vuelos de Paraguay: el servicio a bordo con lo de la granja —fruta deshidratada, maní, chipa, mbejú— y los cinturones al empezar a bajar. Solo en los aviones que llevan auxiliares: del JAZ 90 para arriba. Le habla al pasaje de usted, como cualquier tripulación. Ver `src/audio/servicio-a-bordo.ts`. |
| **tripulacion-canarias** | castellano canario | 10 | **Idaira**: mujer canaria, serena y amable, por el altavoz del techo | Lo mismo en los vuelos entre islas, con el habla de allí: «plátano» y «manises», y a veces «un sabor de Paraguay». Claves `tripulacion.canario.*`, que no se pisan con las de casa. |
| **ara** | castellano paraguayo | 10 | **Ara**: una voz blanca, curiosa y alegre, que no dice si es niño o niña, en el asiento de al lado | Solo en el modo inicio, donde Jazlyn le enseña a volar: Ara pregunta y ella enseña. Jazlyn habla ahí con la voz de la comandante pero **sin megafonía**: le habla a Ara, no al pasaje (`inicio.mama.*`, en la voz `comandante`). Nada de lo que dice Ara lleva género: «¡Volé yo, sin ayuda!», no «yo solito». Ver `src/flight/inicio.ts`. |
| **tierra** | castellano paraguayo | 3 | **Celso**: hombre paraguayo de unos cuarenta, técnico de rampa, firme y tranquilo, por los auriculares | La persona de tierra que empuja el avión con el tractor y habla con la cabina por el cable del interfono, al salir de un puesto con pasarela: «Cabina, tierra: empezamos a empujar», el freno de aparcamiento y «Desconecto. Miren mi señal a la izquierda». Solo en el peldaño de cabina: en los de abajo lo cuenta la instructora. Le habla de ustedes a la cabina. Ver `hablaLaTierra` en `src/game.ts` y el ADR 0025. |
| **tierra-canarias** | castellano canario | 3 | **Airam**: hombre canario de unos treinta y cinco, más joven y más agudo que Yeray | Lo mismo en los campos de las islas, con el habla de allí. Se eligió entre tres muestras por ser la más distinta de Yeray, la torre, que habla en la misma salida (0,78 de parecido medido con huellas de voz; la propuesta daba 0,85). Claves `tierra.canario.*`. **Y es la tripulación del Super Puma** en la misión de Teno, en el peldaño de cabina: un tripulante del batallón de helicópteros de Los Rodeos, por el interfono, corto y operativo (`mission.teno.tripulacion.*`). En un helicóptero no hay tractor que empuje, así que las dos cosas no coinciden nunca. |

Tres cosas que no cambian:

- **El inglés se graba una vez** y vale para los tres idiomas del juego. Los
  cantos de cabina no se traducen jamás, igual que IAS o HDG: reconocerlos es
  parte de lo que se aprende aquí.
- **El guaraní no entra.** No hay voz de guaraní en ningún sintetizador y una
  voz castellana leyendo guaraní escrito suena a burla. Esa capa espera a una
  persona que lo hable (#6).
- **La torre de cada sitio habla como su sitio.** Las siete frases de la torre
  son cinco de inglés aeronáutico —que no cambian en ningún aeropuerto del
  mundo, y esa es media lección— y dos de castellano, que son las que cambian.
  Las canarias van con claves propias (`torre.canario.*`) porque el pack busca
  por clave: con la misma clave sonaría la voz que se hubiera cargado antes.
- **La torre y el otro avión pueden ser la misma persona** con distinto tono si
  hiciera falta, pero el instructor no: es la única que se oye todo el rato y
  tiene que ser reconocible.

### Y los agudos, medidos

Una voz con mucha energía entre 2 y 5 kHz es la que más se oye por encima del
ruido de una sala llena, y en una clase acabó en risas e interrupciones: un
guía robot a 270 Hz con un 30 % de su energía en esa franja. Se le bajó de tono
y se le suavizó la franja hasta el 2–3 %; las voces de narrador no pasan del
1 % (`shared/diseno-por-edades.md` de hq). Así salen las de este juego,
medidas el 28-11-2026 sobre los `.ogg` horneados, que son los que suenan: hasta
ochenta frases por voz, solo los tramos con voz, el tono por autocorrelación y
la franja sobre lo que hay entre 50 Hz y 10 kHz.

| voz                  | tono mediano | 2–5 kHz |
| -------------------- | ------------ | ------- |
| instructor           | 237 Hz       | 3,0 %   |
| comandante           | 230 Hz       | 10,2 %  |
| ara                  | 334 Hz       | 13,5 %  |
| tripulacion          | 135 Hz       | 3,7 %   |
| tripulacion-canarias | 251 Hz       | 2,7 %   |
| otro                 | 140 Hz       | 7,9 %   |
| tierra               | 129 Hz       | 7,9 %   |

La instructora, que es la guía y la que más se oye, queda en la franja del guía
ya arreglado. La comandante tiene más agudos, pero no se toca: es la voz de
Jazlyn de mayor y habla por el altavoz del techo, a cien personas, no al oído.
Ara es una voz blanca, infantil, y suena solo en el modo inicio. Las cifras de hq salieron con otra herramienta: entre las voces de esta
tabla se comparan bien; con las de hq, como orden de magnitud.

## Cómo vuelven los ficheros

Uno por frase, **con el nombre que dice la tabla**, en esta estructura:

```
data/voces/
  instructor/vuelo.rodando.ogg
  instructor/vuelo.esperando.ogg
  cabina/cabina.oneHundred.ogg
  torre/torre.goAround.ogg
  otro/otro.enCola.ogg
```

Si el estudio los devuelve numerados —`001.mp3`, `002.mp3`…— sirve igual:
`guion-<voz>.tsv` lleva el mismo orden y el número delante, así que renombrar
es una línea de shell.

Formato de entrega: lo que salga del estudio, en la calidad más alta que dé.
La conversión a lo que usa el juego se hace aquí.

## Las tomas, con ElevenLabs

Ciento veintiuna frases y dos mil cuatrocientos caracteres pegados a mano en
una web es la clase de trabajo que se hace una vez y se hace mal la segunda.
Hay un guion:

```bash
export ELEVENLABS_API_KEY=...          # del entorno, nunca de un fichero
node scripts/voces-elevenlabs.mjs --voces    # lista las de la cuenta
node scripts/voces-elevenlabs.mjs --cuanto   # qué se va a gastar, sin gastarlo
node scripts/voces-elevenlabs.mjs instructor # y a grabar
```

Escribe un fichero por frase en `crudo/<voz>/`, con el nombre que dice la
tabla, y **salta lo que ya está**: una tanda que se corta —la red, un límite de
la cuenta, un Ctrl-C— se reanuda sin pagar dos veces lo mismo.

### Lo que cuesta, que es menos de lo que parece

El pack entero son **2.829 caracteres**, o sea otros tantos créditos. El plan
Creator que hay contratado da **121.000 al mes**: el juego entero cabe
cuarenta y dos veces en una mensualidad.

Eso no es un dato de contabilidad, es permiso para no conformarse. Una voz que
no acaba de sonar como tiene que sonar **se vuelve a grabar entera** —con
`--rehacer`, o borrando su carpeta en `crudo/`— y no hay que pensárselo. Lo
caro de un pack de voz nunca fue el audio: es volver a montarlo.

Antes hace falta decir qué voz de la cuenta hace de cuál, en
`docs/voces/voces.json`. Es configuración, no un secreto: un identificador de
voz no abre nada.

```json
{ "instructor": "…", "cabina": "…", "torre": "…", "otro": "…" }
```

**La clave sale del entorno y no se escribe en ningún sitio.** Sin `VITE_`
delante: cualquier variable con ese prefijo la mete Vite dentro del paquete que
se publica, o sea dentro del navegador de quien juegue.

Y una nota sobre el modelo: `eleven_multilingual_v2` es el que aguanta el
voseo —«arrancá», «seguí», «andá»—, que es la mitad de lo que hace que el
instructor suene de Paraguay y no de un doblaje.

### Y cada frase con su tono

Una frase puede traer sus propios ajustes de voz en `frases.json`, y entonces
se graba con ellos y no con los de la cuenta. Hay dos juegos, y son opuestos:

- **En calma** (`EN_CALMA`): los avisos que explican una alarma. Voz estable y
  sin estilo, que un aviso leído como alarma enseña a asustarse.
- **Con chispa** (`AJUSTES_CON_CHISPA`): lo que se ve por la ventanilla. Menos
  estabilidad y algo de estilo, que es contar algo bonito con ganas. Medido con
  el tono de cada toma, se mueven unos cuatro semitonos arriba y abajo, contra
  dos y medio o tres de la megafonía de siempre.

Y una advertencia que costó cuatro tomas: **con chispa, una frase muy corta se
inventa lo que falta**. «Mirá a tu izquierda», veinte letras, volvió con nueve
segundos de voz. Por debajo de treinta letras el guion avisa; se alarga la
frase y se graba entera.

## El horneado: un comando, y ya

```bash
node scripts/hacer-pack-de-voz.mjs crudo/instructor instructor
```

Coge las tomas, aplica la cadena de abajo, escribe los **dos** formatos y el
manifiesto en `data/voces/instructor/`. Y va aquí y no en el estudio por una
razón concreta: para que **la frase veintisiete suene igual dentro de un año**.
Si el tratamiento vive en la cabeza de quien mezcló la primera tanda, la segunda
no pega con la primera y se nota en cuanto suenan seguidas — es el fallo clásico
de los packs de voz.

### Las recetas: montar como los GPS

Un GPS no graba «gire a la derecha en doscientos metros hacia la calle Mayor».
Graba **piezas** y las monta. Aquí igual, y por eso al lado de las tomas puede
ir un `recetas.json` que diga qué piezas monta cada frase del diccionario:

```json
{
  "vuelo.rodando": ["segui", "la-raya-verde"],
  "vuelo.calle": ["segui", "la-calle", "{letra}"]
}
```

`{letra}` es un hueco: lo rellena el juego con la pieza de la calle que toque.

**Y los números de la comandante, en frases enteras.** El plan de vuelo y el
descenso —«el vuelo va a durar unos quince minutos», «vamos a aterrizar en unos
diez; allá está nublado; la temperatura es de dieciocho grados»— cambian con
cada vuelo, así que se montan. Pero cada trozo es una **frase entera con su
número dentro**, no el número suelto: un «diez» grabado aparte y pegado en
mitad de una frase de megafonía se nota al instante. Las plantillas están en el
diccionario (`comandante.minutos`, `comandante.temperatura`…) y
`frases-para-grabar.mjs` las rellena con el número en letras para cada valor
que el juego puede pedir, que saca de `src/audio/partes-de-la-comandante.ts`.
Una prueba abre el manifiesto horneado y comprueba que están todos: ver
`src/audio/guion-grabado.test.ts`.

Las recetas montadas de la megafonía son cuatro, y viven en el `recetas.json` de
su voz: `comandante.bienvenidaConPlan`, `comandante.descenso` y el servicio de
cada tripulación, `tripulacion.servicio` y `tripulacion.canario.servicio`.
Veintiséis piezas de una sílaba cubren así todas las calles de rodaje de todos
los aeropuertos del juego. Ver #126 y `src/audio/banco-de-voz.ts`.

Sin `recetas.json`, cada fichero es su propia frase de una pieza. Es lo que vale
para la cabina y la torre: `cabina.oneHundred` es un canto entero y no se monta
con nada.

Y una regla que el guion comprueba y no perdona: **una receta no puede nombrar
una pieza que no se grabó**. Media frase es peor que ninguna, así que el juego
descarta la receta entera y la dice con la voz del navegador — mejor enterarse
al hornear que al volar.

### Dos formatos, y no es por gusto

Opus a 24 kbps y **gemelo en AAC**, porque Safari no decodifica Opus de forma
fiable. Los dos se hornean desde la misma toma y con el mismo filtro, nunca uno
desde el otro: encadenar dos códecs con pérdida sobre una voz suena a teléfono
roto, y el gemelo existe justo para que a quien le toque Safari no le toque una
versión peor. El juego elige según lo que diga `canPlayType`.

### Y no entra en la precarga

El pack se baja **después del primer gesto** —que es cuando el navegador deja
sonar algo— y se guarda en su propia caché, `oga-veve-voz-v1`. Así las veinte
tablets de un aula lo bajan una vez y todas las sesiones siguientes van sin red,
y la primera carga del juego sigue pesando lo que pesaba. El service worker lo
deja pasar a propósito para no guardar una segunda copia de lo mismo: ver
`scripts/plantilla-sw.js`.

### Y en memoria, sin descodificar

Lo que baja de fondo se queda **tal como llega**, en Opus o AAC, y cada pieza se
descodifica cuando una frase la pide. Hasta la tanda 117 se descodificaba todo
al bajar, y eso era la mayor parte de lo que pesaba la página: el pack son
2.594 piezas y tres horas y diez minutos de voz, y descodificado —coma flotante
de 32 bits a 48 kHz, 188 KB por segundo— ocupaba **2,1 GB** de los 2,7 que la
página tenía fuera del montón de JS, en una tablet de gama media que no los
tiene. Comprimido son 41 MB. Lo midió el volcado de memoria de Chrome por
asignador el 11-12-2026 (H251): 2,2 GB en la partición de los `ArrayBuffer`, que
JavaScript no había creado.

Descodificar una frase tarda de cuatro a seis milisegundos de mediana, y lo
bajado **no espera en la cola** por eso: al pedirla cuenta como lista y sus
piezas se mandan descodificar, y si le toca antes de que acaben guarda su turno
esos milisegundos, sin sonar, y luego suena (`hablarYa`). La primera versión la
hacía esperar en la cola como a lo que todavía no ha bajado (`estaLista`), y el
tiempo de descodificar se veía en el orden, en la caducidad y en la gemela de
lo que se fue de la vista, que pasaba a la voz del navegador: cada banco
arreglado destapaba otro. La cola sigue esperando solo a lo que no ha bajado, y
la boca mira en cuanto llega, sin esperar a su vuelta siguiente. **Lo
descodificado tiene tope**: 64 MB, unos seis minutos de voz
(`TOPE_DESCODIFICADO`). Pasado el tope se suelta lo que hace más que no suena,
salvo las piezas de la frase que se está preparando, y la copia bajada se queda
siempre, así que lo soltado se vuelve a descodificar de ella, sin red, si vuelve
a sonar. Sin tope, un vuelo largo volvía a llenar la memoria con lo que se iba
diciendo. El altavoz descodifica una copia, porque `decodeAudioData` se queda con
lo que se le da y lo deja vacío. **La voz de cabina sí se descodifica al bajar**,
porque es la de la máquina: la cuenta del radioaltímetro y los avisos de las
cajas suenan en el instante en que pasa lo que avisan y no esperan a nada. Ver
`SIEMPRE_DESCODIFICADAS` en `src/audio/instructor-grabado.ts`.

## El tratamiento, con ffmpeg

Esto es lo que hace el guion de arriba. Está escrito aquí para poder repetirlo a
mano, no para tener que hacerlo.

### 1. Todas las voces: limpiar, igualar y comprimir

Quita el silencio de los extremos, iguala el volumen entre frases —que es lo
que hace que unas no peguen un salto sobre otras— y deja un OGG Opus mono
pequeño:

```bash
ffmpeg -i entrada.mp3 -af "
  silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,
  areverse,
  silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,
  areverse,
  loudnorm=I=-16:TP=-1.5:LRA=11
" -ac 1 -ar 48000 -c:a libopus -b:a 48k salida.ogg
```

A 48 kbps mono, las ciento dieciséis frases pesan menos de un mega y medio en
total: menos que una sola de las ortofotos que ya carga el juego.

### 2. La torre y el otro avión: la radio

Lo que hace creíble una radio **no es la voz, es el filtro**. Banda estrecha
—una radio de aviación va de 300 a 3.400 Hz y no da más—, un poco de
saturación blanda y compresión fuerte, que es lo que hace que todo llegue al
mismo volumen:

```bash
ffmpeg -i limpia.ogg -af "
  highpass=f=300,
  lowpass=f=3400,
  acompressor=threshold=-18dB:ratio=8:attack=5:release=60,
  aeval='tanh(1.6*val(0))/1.6':c=same,
  volume=2dB
" -ac 1 -ar 48000 -c:a libopus -b:a 48k radio.ogg
```

### 3. Y el clic del final, que es la mitad del efecto

Una transmisión de radio **empieza y acaba con un chasquido**: el del pulsador
al soltarse. Se graba —o se sintetiza— una vez y se pega al final de cada
frase de torre:

```bash
# Un clic corto de ruido rosa, 60 ms, una sola vez
ffmpeg -f lavfi -i "anoisesrc=d=0.06:c=pink:a=0.3" \
  -af "highpass=f=800,lowpass=f=3000,afade=t=out:st=0.03:d=0.03" clic.ogg

# Y pegado detrás de cada frase
ffmpeg -i radio.ogg -i clic.ogg -filter_complex "[0][1]concat=n=2:v=0:a=1" con-clic.ogg
```

No hace falta que sea perfecto: a los cuatro años, ese clic es lo que dice
«esto viene de otro sitio».

## Qué falta en el juego, y qué no

**Nada del motor: ya está puesto.** `Instructor` era una interfaz desde el
primer día precisamente para esto, y la implementación que toca ficheros existe
—`src/audio/instructor-grabado.ts`—, está enganchada y baja el pack tras el
primer gesto. Lo que falta son las grabaciones.

Y no hace falta tenerlas todas para empezar a oírlas: **el pack se puede subir
por partes**. Una frase sin receta no calla el juego, la dice la voz del
navegador como hasta ahora. Así se puede grabar de diez en diez y oír el
resultado el mismo día, en vez de esperar a las ciento dieciséis.

Lo que hay mientras tanto es la voz del navegador, que suena a robot y que **en
muchos sistemas no existe**: en Linux, sin `speech-dispatcher` instalado,
`speechSynthesis.getVoices()` devuelve una lista vacía y el instructor se queda
mudo sin decir por qué. El juego ya avisa de eso una vez al arrancar; con las
frases grabadas, deja de depender del sistema.

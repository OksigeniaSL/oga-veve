/**
 * **Las ondas de montaña**: el aire estable que el viento pasa por encima de
 * un monte ancho no se queda quieto a sotavento, sino que sube y baja en una
 * onda que se levanta hasta muy por encima de la cima y se tumba hacia
 * barlovento al subir. Es lo que vuelan los veleros a sotavento de la sierra,
 * y lo que menea a un avión de línea a once mil metros encima de una
 * cordillera (#35).
 *
 * ## La cuenta
 *
 * La teoría lineal del flujo estratificado sobre el relieve, en tres
 * dimensiones y por la transformada de Fourier del relieve (Smith, «Linear
 * theory of stratified hydrostatic flow past an isolated mountain», *Tellus*
 * 32, 1980; la forma no hidrostática, con la misma relación de dispersión, en
 * Smith y Barstad, «A linear theory of orographic precipitation», *J. Atmos.
 * Sci.* 61, 2004). Cada ondulación del suelo de números de onda `(k, l)`
 * desplaza las líneas de corriente a la altura `z` como
 *
 *     η̂(k, l, z) = ĥ(k, l)·e^{i·m·z},   m² = K²·(N²/σ² − 1),
 *
 * con `K² = k² + l²` y `σ = U·k + V·l` la frecuencia con la que el viento
 * `(U, V)` pasa por encima de esa ondulación. Una sola cuenta da los dos
 * comportamientos:
 *
 * - **Donde `N² > σ²`, la onda sube**: `m` es real y la ondulación no se
 *   apaga con la altura. El signo es el de `σ` —la condición de radiación: la
 *   energía va hacia arriba, no baja del cielo—, y con él las crestas de la
 *   onda **se tumban hacia barlovento** al subir, como dicen el *Glider Flying
 *   Handbook* de la FAA (FAA-H-8083-13A, cap. 9: «mountain wave lift sometimes
 *   tilts upwind with height») y el *Aviation Weather Handbook*
 *   (FAA-H-8083-28, 16.2.3).
 * - **Donde `N² < σ²`, se apaga**: `m` es imaginario, `e^{i·m·z}` decae, y con
 *   `N = 0` decae como `e^{−K·z}`, que es exactamente el flujo potencial del
 *   viento de ladera (`flight/ladera.ts`).
 *
 * Lo que sube el aire es `ŵ = i·σ·η̂`: el viento por la pendiente de las
 * líneas de corriente. A ras de suelo es `U·∇h` con cualquier `N`, la misma
 * condición de contorno de la ladera.
 *
 * ## Lo que sube la línea de corriente
 *
 * Y se guarda también `η`, **entera** (H254): cuánto ha subido sobre el nivel
 * al que venía el aire que está a cada altura. Es lo que lo enfría y hace la
 * nube de la onda (`world/lenticulares.ts`), y lo que pedirán los rotores. No
 * es la diferencia con la cuenta sin estabilidad, como `w`: ninguna otra
 * parte del juego pone una `η`. Con `N = 0` se queda a cero —sin aire estable
 * no hay onda ni nube de onda— y en el nivel del agua es el relieve que asoma
 * por encima de la base. Lo medio del relieve, el número de onda cero, no
 * tiene `σ`: sube como `cos(N·z/U)`, el límite de las ondulaciones largas a lo
 * largo del viento, y las demás con `σ = 0` no suben nada. La prueba la
 * compara con la `η` de Queney; lo que queda es la cresta fundida al borde de
 * la rejilla, que pesa más en `η` que en `w` porque `η` no lleva el `σ` que
 * apaga lo largo, y se parte por dos cada vez que la rejilla se dobla.
 *
 * Comprobado contra la solución de Queney («The problem of air flow over
 * mountains», *BAMS* 29, 1948; la resume Smith, «The influence of mountains
 * on the atmosphere», *Adv. Geophys.* 21, 1979) para la cresta de campana con
 * el aire hidrostático: `η = h₀·a·(a·cos ℓz − x·sen ℓz)/(x² + a²)`, con
 * `ℓ = N/U`. Ver la prueba.
 *
 * ## La `N`, de la atmósfera del juego
 *
 * `N² = (g/T)·(g/c_p − Γ)`: lo que le cuesta al aire subir, por lo que el
 * gradiente del día `Γ` se queda por debajo del adiabático seco, `g/c_p`
 * = 9,76 K/km. Con la atmósfera tipo, `Γ` = 6,5 K/km y a tres mil metros
 * `T` = 268,65 K: `N² = 0,0365 × 0,00326 = 1,19·10⁻⁴ s⁻²`, **`N` = 0,0109 s⁻¹**.
 * Con un día caliente el gradiente del juego se acerca al adiabático y la `N`
 * baja —con 27 °C en Los Rodeos, 0,0077 s⁻¹—, que es lo que dice el manual:
 * con el aire casi adiabático no hay onda. Ver `frecuenciaDeFlotabilidad` en
 * `flight/atmosphere.ts`.
 *
 * ## Sin contar dos veces la ladera
 *
 * Lo que se guarda y se suma es **la diferencia entre la onda con `N` y la
 * misma cuenta con `N = 0`**, en la misma rejilla. Lo que se apaga con la
 * altura ya lo pone la ladera, con su alisado de alta resolución bajo el
 * avión; aquí solo entra lo que la estabilidad le añade. Con `N = 0` la
 * diferencia es cero idéntico y la ladera queda como estaba; y a ras de
 * suelo también, porque ahí las dos cuentas dan `U·∇h`.
 *
 * ## El monte que levanta la onda
 *
 * La cuenta lineal pide `N·h/U` pequeño, y con el Teide y veinte nudos es de
 * dos a cuatro. Con el monte así de alto frente a `U/N`, el aire de abajo no
 * tiene fuerza para subirlo: se frena y lo rodea, y solo pasa por encima el
 * de la capa de arriba, `U/N` por debajo de la cumbre —la línea de corriente
 * que divide, de Sheppard («Airflow over mountains», *QJRMS* 82, 1956)—. Es lo
 * que hacen los modelos de tiempo con el relieve que no ven (Lott y Miller,
 * *QJRMS* 123, 1997): la onda la levanta solo **lo que asoma por encima de esa
 * base**, y su altura se cuenta desde ella. Aquí la base de cada sitio es la
 * cumbre más alta en quince kilómetros alrededor menos `U/N`, suavizada; con
 * un monte más bajo que `U/N`, cero, y la cuenta es la de siempre. El resto
 * del bloqueo —el aire que se frena delante y rodea la isla— no está.
 *
 * ## Pegado al suelo, la ladera
 *
 * La onda se suma entera a partir de `U/N` sobre el suelo de debajo —un
 * kilómetro con veinte nudos— y se funde a cero hacia él: abajo manda la
 * ladera. Sin la base de arriba ni este fundido, pegado a la ladera de
 * barlovento la cuenta lineal daba una bajada donde todo piloto de vuelo a
 * vela encuentra la ascendencia de ladera. Y el manual lo separa así: «Slope soaring occurs on the upwind side
 * of a ridge or mountain, while mountain wave soaring occurs on the downwind
 * side» (FAA-H-8083-13A, cap. 9). Por encima de las cumbres, y a sotavento a
 * la altura del crucero, la onda va entera.
 *
 * ## Las ondas atrapadas
 *
 * En Canarias el aire casi nunca es de una capa: abajo va la del alisio,
 * húmeda y mezclada; encima, la inversión, que es el techo del mar de nubes; y
 * por encima, el aire seco y estable. La onda que se queda atrapada en la
 * inversión deja trenes de nubes a sotavento de las islas. Con una sola `N`
 * toda onda que sube sigue subiendo y se va; con la inversión, no (H256).
 *
 * **La cuenta.** En la misma FFT, cada ondulación cumple `η'' + m²·η = 0` en
 * tres capas empalmadas (Scorer, «Theory of waves in the lee of mountains»,
 * *QJRMS* 75, 1949):
 *
 * - del agua a la base de la inversión `H`, la capa del alisio, mezclada:
 *   `N = 0`, y `η = A·e^{K·z} + B·e^{−K·z}`;
 * - la inversión, de `H` a `H + d`, con `N_i² = g·Δθ/(θ₀·d)`;
 * - y encima, la `N` del día, con la condición de radiación: la onda se apaga
 *   hacia arriba o lleva su energía hacia arriba.
 *
 * En las juntas siguen `η` y `η'`: la presión, `p̂/ρ = σ²·η'/K²`, no salta en
 * una inversión con grosor; con `d → 0` es el salto de Scorer y de Vosper,
 * `g' = g·Δθ/θ₀ = N_i²·d`. Se integra de arriba abajo y se normaliza con
 * `η(0) = ĥ`. Con la inversión fina, el modo atrapado es el de la relación de
 * dispersión de dos capas, `k·coth(k·H) + √(k² − ℓ²) = g'/U²` con `ℓ = N/U`
 * (Vosper, «Inversion effects on mountain lee waves», *QJRMS* 130, 2004;
 * Sachsperger, Serafin y Grubišić, «Lee waves on the boundary-layer inversion
 * and their dependence on free-atmospheric stability», *Front. Earth Sci.* 3,
 * 2015, su ec. 7). La prueba la compara con la cresta de campana, y con el día
 * de las Desertas de Madeira, con su sondeo: 4,4 km en la foto del satélite,
 * 4,5 en la cuenta.
 *
 * **El relieve se reparte**, sin contar nada dos veces: la onda de la
 * inversión la levanta el relieve hasta el techo de la inversión; la de una
 * capa, lo que asoma por encima de la base de la capa que rodea el monte o del
 * techo de la inversión, lo más alto, y su altura se cuenta desde ahí. Y como
 * en la de una capa, se guarda **lo que añade al flujo potencial** del mismo
 * relieve, que es la ladera: `w` y `η` de la inversión menos los de `N = 0`.
 * Se guardan aparte, por la altura sobre el agua, y se suman al leer. La `η`
 * de la inversión se funde hacia el suelo como su viento: donde la isla asoma
 * por encima de la inversión, la inversión no está. Y por encima del techo de
 * la inversión, las dos se funden a cero a lo largo de `U/N`: lo que sube lo
 * pone la cuenta de una capa, con su capa que rodea el monte, y la isla entera
 * hasta la inversión no levanta arriba la onda de un monte ancho que no pasa.
 *
 * **Los polos.** Los modos atrapados son ceros de `η(0)` del problema sin
 * relieve: polos de `ĥ/η(0)` en el eje real cuando arriba la onda se apaga.
 * En la integral de Fourier se resuelven con un rozamiento de Rayleigh que se
 * hace tender a cero, que es lo que pone el tren a sotavento y no a barlovento
 * (Lyra, 1943; Queney, 1948). En una rejilla periódica no se puede tender a
 * cero: se deja pequeño, `σ → σ − i·ε` en las tres capas con `ε` = 1/3600 s⁻¹
 * (`ROZAMIENTO_DE_LAS_ATRAPADAS`). Aparta los polos del eje: la respuesta queda
 * acotada y nunca es cero, y no es un umbral. El tren sale a sotavento y pierde
 * del 18 al 27 % de su amplitud en cada longitud de onda, medido con vientos
 * de 8 a 12 m/s; lo que se mide en las simulaciones con el rozamiento del
 * suelo va del 10,8 al 24 % (Hills, Durran y Blossey, *J. Atmos. Sci.* 73,
 * 2016; Jiang, Doyle y Smith, *J. Atmos. Sci.* 63, 2006: la amplitud de las
 * atrapadas cae exponencial a sotavento por la capa límite). Así, lo que da la
 * vuelta a la rejilla por el borde llega casi apagado. Teixeira y Argaín
 * (*QJRMS* 148, 2022) usan un rozamiento así, y avisan de que muy pequeño la
 * cuenta se va al polo. Donde arriba la onda sube, el modo ya pierde energía
 * hacia arriba sin `ε` —la fuga de Sachsperger y otros— y `ε` casi no cambia
 * nada. La cuenta de una capa no tiene polos y no lleva `ε`.
 *
 * ## El bloqueo de la capa de abajo
 *
 * Tenerife asoma muy por encima de la inversión, y junto a ella la cuenta
 * lineal no vale (H261). Bajo la inversión, la capa del alisio es agua somera
 * con la gravedad reducida `g' = g·Δθ/θ₀` y el alto `H` de la base, con su
 * número de Froude `F = U/√(g'·H)`: así la tratan Smith y otros con el alisio
 * de San Vicente («The wake of St. Vincent», *J. Atmos. Sci.* 54, 1997, 7a.1)
 * y el diagrama de regímenes de Schär y Smith (*J. Atmos. Sci.* 50, 1993).
 * Con veinte nudos y la inversión de diciembre, `F` = 0,65. Cuando la isla
 * asoma, la capa no pasa por encima: se parte delante y la rodea («the
 * obstacle pierces the fluid surface, causing the flow to split on the
 * upstream face», Rotunno y Bryan, *J. Atmos. Sci.* 77, 2020, fig. 1, tras
 * Schär y Smith). Lo que sale de la cuenta (`capaDeAbajo`):
 *
 * - **Lo más que sube la inversión es `U²/2g'`**: Bernoulli, `½·|u|² +
 *   g'·(D + h)` igual por la línea de corriente (Durran, «Downslope winds»,
 *   2002, p. 6), exacto en la capa somera; donde el aire se para contra la
 *   isla, sube eso, y en ningún sitio más. La cuenta lineal lo pasaba de largo
 *   junto a la costa —de 200 a 700 m con veinte nudos, cuando `U²/2g'` es
 *   289—. Lo que sube la onda de la inversión es ahora el Bernoulli entero
 *   con la velocidad de la cuenta lineal, `ζₗ − ζₗ²/4s` con `s = U²/2g'`,
 *   que llega a `s` donde el aire se para y no pasa de ahí; y lo que sube el
 *   aire, con su derivada. Lo pequeño casi no cambia: el tren de lejos, de
 *   cuarenta metros, un 3 %.
 * - **Hasta dónde llega la capa, `E = H + U²/2g'`**: el relieve más alto no lo
 *   sube, lo rodea. Y el que pasa de la altura crítica `h_c` (abajo) no lo
 *   cruza tal cual: lo cruza en crítico y manda aguas arriba un resalto que la
 *   engorda. Lo que sube la inversión delante de ese relieve y a sus lados
 *   —delante y a los lados, hasta `RADIO_DE_LA_CUMBRE` estirado por
 *   `1/√(1 − F²)` (H261 delante; H262 a los lados, que es hacia donde lo
 *   estira la capa somera subcrítica, la de Prandtl y Glauert)— y sin nada
 *   detrás que sea más alto que lo de delante (H262) es la capa amontonada
 *   contra la ladera, el mar de nubes contra el norte de la isla, o la que la
 *   rodea, y no una onda: una onda quieta no se queda a barlovento, porque su
 *   energía va más despacio que el viento y se la lleva a sotavento (Scorer,
 *   1949). Su nube es la de la capa, no una lenticular, así que
 *   `desplazamiento`, del que salen las lenticulares, no la cuenta;
 *   `subidaDeLaInversion` sí.
 * - **Lo que levanta la onda de la inversión** sigue siendo el relieve hasta
 *   su techo: donde la isla asoma, la capa no está, y su huella es lo que la
 *   capa rodea. No se recorta a la altura crítica de los pasos: lo que la
 *   capa le hace a la inversión al rodear una isla es del orden de `U²/2g'`
 *   (Bernoulli en el punto de parada), no de esa altura, que con `F` cerca de
 *   uno va a cero.
 * - **Los pasos y el salto**: la altura crítica `h_c = H·(1 + F²/2 −
 *   (3/2)·F^{2/3})` (Pratt y Whitehead, *Rotating Hydraulics*, ec. 1.6.1, por
 *   Long, 1954). Un paso entre `h_c` y `E` la capa lo cruza en crítico, baja
 *   supercrítica y vuelve con un salto hidráulico («a transition from
 *   subcritical to supercritical flow occurs at the top of the obstacle […]
 *   fluid parcels eventually decelerate when they pass through a turbulent
 *   hydraulic jump», Durran 2002, p. 6–7): `saltoHidraulico`, por la línea
 *   del viento de cada nudo. Es el del rotor de tipo 2, el que la cuenta
 *   lineal no da.
 * - **El salto en tres dimensiones** (H262): solo donde lo pone el diagrama de
 *   regímenes, `saltaDesde`, porque alrededor de un monte aislado la capa
 *   también se va por los lados y el salto pide un monte más alto que en una
 *   dimensión (Esler, Rump y Johnson, *J. Fluid Mech.* 574, 2007, Γ₋ ≈ −1,2,
 *   con Schär y Smith, 1993a). Y **sacude** (`salto`), con la energía
 *   turbulenta de Rotunno y Bryan (*J. Atmos. Sci.* 75, 2018), `tke ≈
 *   0,1·⟨u⟩²` con el viento medio en el salto, a lo largo de cuatro a seis
 *   veces la capa de después (Peterka, 1958; Chow, 1959), del suelo a la base
 *   de la inversión y a cero en su techo. Entra en `turbulencia.ts` como el
 *   rotor, sin sumarse a la mecánica, al camino ni al rotor: ver
 *   `sacudeElSalto`.
 *
 * **La inversión del día** (`inversionDelDia`): en Canarias, la de los sondeos
 * de Güímar de ese mes (Carrillo y otros, *Boundary-Layer Meteorology* 158,
 * 2016), o con el mar de nubes del parte, su techo; en Paraguay, ninguna, y la
 * onda es la de una capa de siempre.
 *
 * ## El rotor
 *
 * Bajo las crestas de la onda, a sotavento y del suelo a más o menos la
 * cumbre, el aire da vueltas: el viento del suelo va al revés y la turbulencia
 * es «usually moderate to severe» (FAA-H-8083-13B, cap. 9; FAA-H-8083-28,
 * 16.2.5: «near or below ridge level on the downwind side of the mountain,
 * under a wave crest»). Hay dos (Hertenstein y Kuettner, *Tellus* 57A, 2005):
 * el de **tipo 1**, bajo cada cresta de un tren de ondas atrapadas, y el de
 * **tipo 2**, el del salto hidráulico al final de la tormenta de ladera, que
 * sube mucho más y sacude más.
 *
 * **Cuándo**: la capa de abajo, frenada por el suelo, se despega bajo la
 * presión que sube debajo de la cresta (Doyle y Durran, *J. Atmos. Sci.* 59,
 * 2002). Vosper, Sheridan y Brown (*QJRMS* 132, 2006) lo dejan en un número:
 * hay rotor cuando la amplitud de la presión de la onda a ras de suelo, `Δp`
 * —la mitad de lo que sube del valle a la cresta—, partida por `u*²`, pasa de
 * una crítica que depende de `λ/z0` (su fig. 7, de 130 a 268; ver
 * `amplitudCriticaDelRotor`). Aquí:
 *
 * - **la presión de la onda en su suelo**, de la misma cuenta, por las
 *   relaciones de polarización de Smith: `p̂/ρ = i·m·σ²·ĥ/K²` —con `m = i·μ`
 *   donde se apaga—, que es la del flujo potencial con `N = 0` y la de Queney
 *   en la cresta de campana. Como la onda, cuenta desde la base de la capa
 *   que rodea el monte; por debajo, quieta, la presión baja tal cual;
 * - **`Δp`**, lo que sube desde lo más bajo de la media onda de barlovento,
 *   con `λ = 2π·U/N`;
 * - **`u*`**, de la ley logarítmica con el viento del parte y la rugosidad de
 *   campo abierto, la del suelo y no la del relieve, que cae dentro de lo que
 *   simuló Vosper;
 * - **a sotavento**: lo más alto de lo que asoma sobre la base, en la onda de
 *   barlovento, más alto que aquí y que lo de delante. A barlovento la presión
 *   también sube, al llegar al monte, y eso no es un rotor;
 * - **sobre tierra**: sobre el mar `λ/z0` queda muy por encima de lo simulado;
 * - **con viento**: de quince nudos a veinte, lo que pide la onda en la cumbre
 *   (FAA-H-8083-13B, cap. 9); por debajo, nada.
 *
 * Lo que sacude es la energía turbulenta de los rotores de tipo 1 de
 * Hertenstein y Kuettner, «del orden de 10 m²/s²», en `σ_w` = 2,6 m/s,
 * entero de la crítica a vez y media (el manual: «the intensity of rotor
 * turbulence increases with the amplitude of lee waves»), del suelo a tres
 * cuartos de la cumbre que lo hace y a cero en ella. Entra en `turbulencia.ts`
 * sin sumarse a la mecánica ni a la del camino. Se busca **una vez por
 * campo**, en un trozo propio: una FFT inversa y una pasada por la rejilla.
 *
 * Con inversión, la presión en el suelo es la de las dos cuentas, y «a
 * sotavento» mira el relieve que levanta las dos. El criterio es el mismo.
 *
 * **Lo que da con honradez.** Sin inversión, la onda es de una sola capa, con
 * `U` y `N` iguales a todas las alturas: **no tiene ondas atrapadas**, así que
 * no da el tren de rotores de tipo 1, uno bajo cada cresta, ni **el salto** del
 * tipo 2, que es de la onda que rompe y no sale de ninguna cuenta lineal. Lo que da es la primera cresta de la presión a
 * sotavento que pone la parte no hidrostática de la onda donde el relieve que
 * asoma es estrecho y empinado frente a `U/N`, y el rotor debajo si llega a la
 * crítica. Bajo un monte ancho y redondo la presión se recobra despacio a
 * sotavento y no llega: con el monte de las pruebas, de veinte a cuarenta
 * nudos, se queda entre 0,12 y 0,18 de la crítica. El viento al revés del rotor (hasta 8 m/s en Hertenstein y
 * Kuettner; de 20 a 30 nudos y hasta 180° en menos de un minuto en el
 * manual) no sale de una cuenta lineal, y no está: la manga y la torre siguen
 * con el viento del parte.
 *
 * ## Lo que cuesta
 *
 * Se hace **una vez por escenario, por viento y por sitio**, no por fotograma:
 * el relieve se muestrea en una rejilla gruesa de 128 × 128 nudos a 1,5 km
 * —ciento noventa y dos kilómetros de lado, una isla entera y su mar—, se le
 * hace una FFT, y para cada nivel de altura, cada trescientos metros hasta
 * los doce kilómetros, una FFT inversa. Los niveles se reparten entre
 * fotogramas, unos pocos en cada uno, y el campo nuevo sustituye al viejo
 * cuando está entero; los campos son reales, así que cada FFT inversa da dos
 * niveles. Medido en Node antes de guardar `η`: unos 24 ms la cuenta entera,
 * en 21 trozos; el primero, el del relieve con la base de su capa y su FFT,
 * 3,4 ms, y los otros, de 1 a 1,4 (la primera vez, sin compilar, 68 ms y un
 * primero de 28). En el navegador, la del juego, 36 ms. Con `η`, que pide una
 * FFT inversa más por cada dos niveles, de 39 a 49 ms en los mismos 21 trozos,
 * de 1,7 a 2 ms cada uno y de 4 a 6 el primero (H254). El rotor, un trozo
 * más, de unos 2,2 ms: de 42 a 45 ms en 22 trozos (H255). Lo de cada fotograma
 * es una interpolación de ocho números, y la del rotor, de dos. Con inversión
 * (H256), un trozo más para prepararla, de 5,5 ms, y otros veintiuno para sus
 * niveles, de unos 2,6 ms, con dos FFT inversas cada dos niveles: de 105 a 110
 * ms en 43 trozos en Node con una isla como Tenerife, contra 44 a 50 en 22 sin
 * ella; en el navegador, con el relieve de Tenerife, de 109 a 115 ms contra 48
 * a 55. En cada fotograma, ocho números más. Con el bloqueo de la capa de
 * abajo (H261), los niveles de la inversión por encima de su techo más `U/N`,
 * que son cero, no se calculan: en Node, con una meseta como Tenerife y una
 * vecina, de 70 a 71 ms en 30 trozos, contra 101 a 110 en 43; el trozo más
 * caro, el de preparar la inversión, 5 ms, y el del rotor con el salto, 3. Con
 * lo que sacude el salto (H262), el trozo de lo que rodea la capa y el salto
 * pasa de 4,0–4,5 ms a 4,0–5,1 con el relieve de Tenerife, y en cada fotograma
 * se lee un número más. El primer trozo, el del relieve y su FFT, era el más
 * caro en el navegador —de 31 a 45 ms con la CPU ×4, en el cuadro de saltar a
 * otra isla— y va desde H266 en cinco (`TROZOS_DEL_ESPECTRO`), cuatro cuadros
 * más de cuenta. El campo se hace también en tierra,
 * para que la nube de la onda se vea antes de despegar. Se
 * rehace cuando el viento cambia más de un metro y medio por segundo, la `N`
 * más de un diez por ciento, o el avión se aleja más de un cuarto de la
 * rejilla de donde se centró.
 *
 * La rejilla gruesa no pierde nada que importe: una ondulación más corta que
 * `2π·U/N` —seis kilómetros con veinte nudos— se apaga igual con `N` que sin
 * ella, y la diferencia que queda es pequeña; lo fino ya lo pone la ladera.
 * El borde de la rejilla se funde a cero, para que la FFT, que da la vuelta
 * al mundo por el borde, no meta la isla de un lado por el otro.
 *
 * ## Lo que no está
 *
 * - **El rotor del salto**, ni el viento al revés del rotor, ni su nube: ver
 *   «El rotor» arriba. Las lenticulares ya están (H254, `world/lenticulares.ts`).
 * - **Con inversión, lo que no es lineal**: la capa que rodea la isla se mide
 *   con Bernoulli y la capa somera (ver «El bloqueo de la capa de abajo»),
 *   pero no se resuelve: ni la estela de vórtices a sotavento, ni lo que baja
 *   la inversión en los flancos más allá de lo lineal. El salto se busca por
 *   la línea del viento, en una dimensión, y solo cuenta donde el diagrama de
 *   tres lo pone; el viento al revés bajo él y el que acelera la lámina no
 *   están. El viento que cambia con la altura tampoco: `U` es la misma en las
 *   tres capas.
 * - **El viento de los campos y la torre** bajo las ondas atrapadas, y frases
 *   nuevas: no entraron (H256).
 * - **El resto del bloqueo**: el aire que se frena delante del monte y lo
 *   rodea por los lados; solo está la base de arriba de la capa que lo rodea.
 * - **La amplitud que crece con la altura** por la densidad (FAA-H-8083-28,
 *   16.2.3): la cuenta es de Boussinesq, con la densidad igual arriba y abajo.
 * - **La tropopausa**: la `N` es la de la troposfera hasta arriba.
 *
 * Sin three.js: entra el relieve y el viento, sale el aire. Unidades SI.
 * Norte es −Z y este +X, como en el resto del juego.
 */

/**
 * **Hasta dónde se busca la cumbre** que pone la base de la capa que levanta
 * la onda, m: la semianchura de un macizo como el del Teide y Las Cañadas.
 */
const RADIO_DE_LA_CUMBRE = 15000;

/** El máximo de cada nudo en el cuadrado de `radio` nudos alrededor, filas y columnas. */
function maximoAlrededor(de: Float64Array, a: Float32Array, tmp: Float64Array, n: number, radio: number): void {
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let m = 0;
      for (let k = Math.max(0, i - radio); k <= Math.min(n - 1, i + radio); k++) m = Math.max(m, de[j * n + k]!);
      tmp[j * n + i] = m;
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let m = 0;
      for (let k = Math.max(0, j - radio); k <= Math.min(n - 1, j + radio); k++) m = Math.max(m, tmp[k * n + i]!);
      a[j * n + i] = m;
    }
}

/** La media de cada nudo en el cuadrado de `radio` nudos alrededor, en el sitio. */
function mediaAlrededor(a: Float32Array, tmp: Float64Array, n: number, radio: number): void {
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let s = 0;
      let c = 0;
      for (let k = Math.max(0, i - radio); k <= Math.min(n - 1, i + radio); k++, c++) s += a[j * n + k]!;
      tmp[j * n + i] = s / c;
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let s = 0;
      let c = 0;
      for (let k = Math.max(0, j - radio); k <= Math.min(n - 1, j + radio); k++, c++) s += tmp[k * n + i]!;
      a[j * n + i] = s / c;
    }
}

/** Cómo es la rejilla de la cuenta. */
export interface RejillaDeOndas {
  /** Nudos por lado: una potencia de dos. */
  readonly lado: number;
  /** Metros entre nudos. */
  readonly paso: number;
  /** Metros entre niveles de altura. */
  readonly entreNiveles: number;
  /** Cuántos niveles, desde el del agua: el último está a `(niveles − 1)·entreNiveles`. */
  readonly niveles: number;
}

/** La del juego: 192 km de lado a 1,5 km, y de 0 a 12 km cada 300 m. */
export const REJILLA_DEL_JUEGO: RejillaDeOndas = Object.freeze({
  lado: 128,
  paso: 1500,
  entreNiveles: 300,
  niveles: 41,
});

/** Cuántos niveles se calculan en cada paso: ver «Lo que cuesta». */
export const NIVELES_POR_PASO = 2;

/**
 * **En cuántos trozos se prepara el espectro del relieve** (H266): muestrear el
 * relieve, el máximo alrededor de cada nudo, la base de la capa con sus dos
 * medias, la FFT, y lo de cada número de onda. Ver «Lo que cuesta».
 */
export const TROZOS_DEL_ESPECTRO = 5;

/** Con qué cambio de viento se rehace el campo, m/s. */
const CAMBIO_DE_VIENTO = 1.5;
/** Con qué cambio relativo de la `N`. */
const CAMBIO_DE_N = 0.1;
/** Con menos viento que esto no hay onda que calcular, m/s. */
const SIN_VIENTO = 0.3;

/** Nudos a metros por segundo. */
const KT = 0.514444;

/**
 * **El viento que pide la onda para que haya rotor**, m/s: «at least 15 to 20
 * knots at mountaintop level» (FAA-H-8083-13B, cap. 9). Por debajo de quince
 * nudos no hay rotor; desde veinte, entero; entre medias, repartido. Ver «El
 * rotor» arriba.
 */
const VIENTO_DEL_ROTOR_MIN = 15 * KT;
const VIENTO_DEL_ROTOR_ENTERO = 20 * KT;

/**
 * **Lo que sacude el rotor en su núcleo**, σ_w en m/s: la energía turbulenta
 * de los rotores de tipo 1 simulados por Hertenstein y Kuettner (*Tellus* 57A,
 * 2005), «del orden de 10 m²/s²», repartida igual en las tres direcciones:
 * `σ_w = √(⅔·10)` = 2,6. Es severa en `nivelDe`, y el *Glider Flying Handbook*
 * la da «usually moderate to severe».
 */
export const SACUDE_EL_ROTOR = Math.sqrt((2 / 3) * 10);

/**
 * **La rugosidad del suelo bajo el rotor**, m: la de campo abierto, tres
 * centímetros, que es la del suelo y no la del relieve, y cae dentro de las que
 * simularon Vosper y otros (de 0,005 a 0,05 m).
 */
const RUGOSIDAD_DEL_ROTOR = 0.03;

/**
 * **La amplitud crítica de Vosper**: la presión de la onda bajo su cresta,
 * partida por `u*²`, a partir de la cual la capa de abajo se despega y hay
 * rotor, según `λ/z0` (Vosper, Sheridan y Brown, *QJRMS* 132, 2006, fig. 7).
 * La recta, en lo logarítmico, por sus simulaciones: 130 con `λ/z0` = 2,2·10⁵
 * y 268 con 3·10⁶. Fuera de lo simulado no se extrapola: el del borde.
 */
export function amplitudCriticaDelRotor(lambdaPorZ0: number): number {
  const d = Math.log10(Math.max(2.2e5, Math.min(3e6, lambdaPorZ0)));
  return 130 + 121 * (d - Math.log10(2.2e5));
}

/** Un paso suave de 0 a 1. */
function suave(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/** El relieve que ve la onda: metros sobre el agua, nunca negativo. */
export type RelieveDeLaOnda = (x: number, z: number) => number;

/**
 * La FFT compleja en el sitio, de base dos. `inversa` usa `e^{+i}` y no
 * divide: eso lo hace quien la llama.
 */
function fft(re: Float64Array, im: Float64Array, inicio: number, salto: number, n: number, inversa: boolean): void {
  // El orden de bits al revés.
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const a = inicio + i * salto;
      const b = inicio + j * salto;
      const tr = re[a]!;
      const ti = im[a]!;
      re[a] = re[b]!;
      im[a] = im[b]!;
      re[b] = tr;
      im[b] = ti;
    }
  }
  for (let largo = 2; largo <= n; largo <<= 1) {
    const ang = ((inversa ? 2 : -2) * Math.PI) / largo;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    const mitad = largo >> 1;
    for (let i = 0; i < n; i += largo) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < mitad; k++) {
        const a = inicio + (i + k) * salto;
        const b = inicio + (i + k + mitad) * salto;
        const xr = re[b]! * cr - im[b]! * ci;
        const xi = re[b]! * ci + im[b]! * cr;
        re[b] = re[a]! - xr;
        im[b] = im[a]! - xi;
        re[a] = re[a]! + xr;
        im[a] = im[a]! + xi;
        const t = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = t;
      }
    }
  }
}

/** La FFT de dos dimensiones, filas y columnas, de una rejilla `n × n`. */
function fft2(re: Float64Array, im: Float64Array, n: number, inversa: boolean): void {
  for (let f = 0; f < n; f++) fft(re, im, f * n, 1, n, inversa);
  for (let c = 0; c < n; c++) fft(re, im, c, n, n, inversa);
}

/**
 * **Cuánto se funde el relieve hacia el borde de la rejilla**, de 0 a 1: entero
 * en los tres cuartos de dentro y a cero en el borde, con medio coseno.
 */
function fundidoDelBorde(i: number, n: number): number {
  const d = Math.min(i, n - 1 - i) / (n / 8);
  return d >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * d);
}

/**
 * **Cuánto de la onda llega a esta altura sobre el suelo**, de 0 a 1: nada en
 * el suelo, entera a `U/N` de él, con la forma de un paso suave. Ver «Pegado
 * al suelo, la ladera» arriba.
 */
export function fundidoDelSuelo(sobreElSuelo: number, viento: number, n: number): number {
  if (!(sobreElSuelo > 0) || !(n > 0)) return 0;
  const t = Math.min(1, (sobreElSuelo * n) / Math.max(viento, SIN_VIENTO));
  return t * t * (3 - 2 * t);
}

/**
 * **La inversión que atrapa la onda**: su base, m sobre el agua; su grosor,
 * m; y lo que sube la temperatura potencial al cruzarla, K. Por debajo, el
 * aire mezclado y casi neutro de la capa del alisio; por encima, el aire
 * estable del día. Ver «Las ondas atrapadas» arriba e `inversionDelDia`.
 */
export interface Inversion {
  readonly base: number;
  readonly grosor: number;
  readonly salto: number;
}

/** La gravedad, m/s², y la temperatura potencial de referencia de la cuenta de Boussinesq, K. */
const G = 9.80665;
const THETA_DE_REFERENCIA = 295;
/** El grosor más fino con el que se cuenta la inversión, m: un salto sin grosor no cabe entre niveles. */
const GROSOR_MINIMO = 50;

/**
 * **El rozamiento que pone los modos atrapados en su sitio**, ε en s⁻¹: un
 * rozamiento de Rayleigh pequeño, `σ → σ − i·ε`, que aparta del eje real los
 * polos de los modos atrapados. Ver «Los polos» arriba.
 */
export const ROZAMIENTO_DE_LAS_ATRAPADAS = 1 / 3600;

/**
 * **La inversión del alisio en los sondeos de Güímar**, la mediana de los días
 * con una sola inversión de 2003 a 2013 (Carrillo, Guerra, Cuevas y Barrancos,
 * *Boundary-Layer Meteorology* 158, 2016; las tablas, en la tesis de Carrillo,
 * Universidad de La Laguna, 2017, tabla 3.3): en invierno, de enero a marzo, la
 * base a 1522 m, 210 m de grosor y 2,7 °C de salto; en verano, de julio a
 * septiembre, a 949 m, 308 m y 4,6 °C. El salto de la temperatura potencial es
 * el de la temperatura más lo que se habría enfriado subiendo seca por el
 * grosor, `g/c_p` = 9,76 K/km: 4,8 y 7,6 K.
 */
const INVIERNO_EN_GUIMAR: Inversion = Object.freeze({ base: 1522, grosor: 210, salto: 2.7 + 9.76 * 0.21 });
const VERANO_EN_GUIMAR: Inversion = Object.freeze({ base: 949, grosor: 308, salto: 4.6 + 9.76 * 0.308 });

/**
 * **La inversión del día**, o ninguna.
 *
 * - **En Canarias** (los aeródromos `GC…`), la de los sondeos de Güímar del
 *   mes: la de invierno en febrero, la de verano en agosto y entre medias por
 *   un coseno. Está en el 92 % de los sondeos de Güímar. Si el parte trae el
 *   mar de nubes, su techo, `techoDelMarDeNubes` m sobre el agua, es la base
 *   de la inversión: el estratocúmulo del alisio crece hasta ella y no pasa.
 * - **En Paraguay, y en el resto**, ninguna: allí no hay alisio, y no se ha
 *   encontrado ninguna medida de una inversión elevada que dure como la suya
 *   (el archivo de sondeos de Wyoming no tiene los de Asunción; lo medido es
 *   el chorro de capas bajas, de 500 m a 3 km, Vera y otros, *BAMS* 87, 2006,
 *   que no es una inversión). La onda es la de una capa de siempre.
 */
export function inversionDelDia(oaci: string | null, mes: number, techoDelMarDeNubes: number | null): Inversion | null {
  if (!oaci?.startsWith("GC")) return null;
  const peso = 0.5 + 0.5 * Math.cos((2 * Math.PI * (mes - 2)) / 12);
  const v = VERANO_EN_GUIMAR;
  const i = INVIERNO_EN_GUIMAR;
  const delMes = {
    base: v.base + (i.base - v.base) * peso,
    grosor: v.grosor + (i.grosor - v.grosor) * peso,
    salto: v.salto + (i.salto - v.salto) * peso,
  };
  if (techoDelMarDeNubes !== null && techoDelMarDeNubes > 300 && techoDelMarDeNubes < 2500)
    return { ...delMes, base: techoDelMarDeNubes };
  return delMes;
}

/**
 * **La capa de abajo como agua somera**: bajo la inversión, la capa del
 * alisio es una lámina de agua somera con la gravedad reducida
 * `g' = g·Δθ/θ₀` y el alto `H` de la base de la inversión (Smith, *Adv.
 * Geophys.* 31, 1989; Schär y Smith, *J. Atmos. Sci.* 50, 1993). De ella
 * salen:
 *
 * - su **número de Froude**, `F = U/√(g'·H)`: con `F < 1` es subcrítica;
 * - **lo más que sube la inversión**, `U²/2g'`: Bernoulli por la línea de
 *   corriente de arriba de la capa, `½·|u|² + g'·zᵢ` igual en toda ella, así
 *   que donde el aire se para contra la isla la inversión sube eso y en
 *   ningún sitio sube más;
 * - **hasta dónde llega la capa**, `E = H + U²/2g'`: el relieve más alto lo
 *   rodea, porque la capa no tiene con qué subirlo;
 * - **la altura crítica del obstáculo**, `h_c = H·(1 + F²/2 − (3/2)·F^{2/3})`
 *   (Long, *Tellus* 6, 1954; la frontera de los regímenes de Schär y Smith):
 *   un paso más bajo lo cruza subcrítica; uno entre `h_c` y `E` lo cruza en
 *   crítico, baja supercrítica por el otro lado y vuelve con un salto.
 */
export interface CapaDeAbajo {
  readonly gReducida: number;
  readonly froude: number;
  readonly subida: number;
  /** La altura crítica de Long, la de una dimensión, m. */
  readonly critica: number;
  /**
   * **Desde qué altura salta de verdad**, m: la de tres dimensiones, la del
   * diagrama de regímenes (ver `SALTO_EN_TRES_D`), y nunca menos que la de una.
   */
  readonly saltaDesde: number;
  readonly llega: number;
}

/**
 * **Γ₋, la frontera del salto en tres dimensiones**: el número de semejanza
 * transcrítico `Γ = (F − 1)·M^{−2/3}` en el que aparecen el salto y la zona
 * supercrítica sobre un monte aislado (Esler, Rump y Johnson, «Non-dispersive
 * and weakly dispersive single-layer flow over an axisymmetric obstacle»,
 * *J. Fluid Mech.* 574, 2007, ec. 2.21 y tabla 2, p. 234: de −1,208 a −1,237
 * en sus cinco montes, la campana de Agnesi, la gaussiana, el cono, el
 * semielipsoide y el paraboloide; «the drag becomes non-zero when a hydraulic
 * jump and supercritical region first appear at Γ = Γ₋ ≈ −1.2», p. 223). Es el
 * diagrama de regímenes de Schär y Smith (1993a) en `(M, F)`, su fig. 6, con la
 * curva de una dimensión al lado: en tres, el salto pide un monte más alto,
 * porque la capa también se va por los lados. Se toma la media, −1,22.
 */
const SALTO_EN_TRES_D = -1.22;

/** La capa de abajo de esta inversión con este viento: ver `CapaDeAbajo`. */
export function capaDeAbajo(inv: Inversion, viento: number): CapaDeAbajo {
  const H = Math.max(1, inv.base);
  const gReducida = (G * Math.max(0, inv.salto)) / THETA_DE_REFERENCIA;
  const froude = viento / Math.sqrt(Math.max(1e-9, gReducida * H));
  const subida = (viento * viento) / (2 * Math.max(1e-9, gReducida));
  const critica = H * Math.max(0, 1 + (froude * froude) / 2 - 1.5 * Math.cbrt(froude * froude));
  /*
   * **El salto en tres dimensiones**: `M = ((1 − F)/|Γ₋|)^{3/2}`. Es teoría
   * de monte bajo, y se comprobó con lo que se pudo leer de Schär y Smith: en
   * San Vicente, con `F` = 0,33, un monte de `M` = 0,4 no da estela y uno de
   * 0,67 da el salto (Smith y otros, *J. Atmos. Sci.* 54, 1997, 7a.1, p. 617;
   * «According to the regime diagram in Schär and Smith (1993a), these
   * parameters will allow hydraulic jump formation»). Con `F` = 0,33 sale 0,41,
   * entre las dos; la de una dimensión, 0,34, pondría salto con 0,4. Con `F`
   * muy pequeño la teoría ya no vale y la de tres quedaría por debajo de la de
   * una: se toma la mayor, porque rodear el monte nunca lo pone antes.
   */
  const tresD = froude < 1 ? H * Math.pow((1 - froude) / -SALTO_EN_TRES_D, 1.5) : 0;
  return { gReducida, froude, subida, critica, saltaDesde: Math.max(critica, tresD), llega: H + subida };
}

/**
 * **La energía turbulenta del salto** partida por el cuadrado del viento
 * medio en él: «the layer-average tke ≈ 10 m² s⁻² (near x = 1 km), while
 * Fig. 7a suggests ⟨u⟩ ≈ 10 m s⁻¹; the ratio tke/⟨u⟩² ≈ 0.1, which is
 * comparable to observed values (Townsend 1976, their Fig. 6.6a)» (Rotunno y
 * Bryan, «Numerical simulations of two-layer flow past topography. Part I: The
 * leeside hydraulic jump», *J. Atmos. Sci.* 75, 2018, p. 1237). Es su salto a
 * sotavento de un monte de mil metros en una capa de 1500, con la inversión.
 */
const TKE_DEL_SALTO_POR_U2 = 0.1;

/**
 * **Lo largo que es el salto**, en veces la capa de después: de unas cuatro en
 * los débiles a unas 6,2 en los estables y fuertes (Peterka, *Hydraulic design
 * of stilling basins and energy dissipators*, USBR, 1958; Chow, *Open-channel
 * hydraulics*, 1959). Y por el Froude de la lámina que llega: hasta 1,7 el
 * salto es ondulado, sin rodillo y con menos del 5 % de la energía perdida; de
 * 1,7 a 2,5, débil; de 2,5 a 4,5, oscilante; desde 4,5, estable (la misma
 * clasificación).
 */
const SALTO_ONDULADO = 1.7;
const SALTO_DEBIL = 2.5;
const SALTO_ESTABLE = 4.5;
const LARGO_DEL_SALTO_DEBIL = 4;
const LARGO_DEL_SALTO_ESTABLE = 6.2;

/**
 * **Lo que sacude un salto**, σ_w en m/s, y lo largo que es, m: la energía
 * turbulenta de Rotunno y Bryan con el viento medio en el salto, el caudal
 * partido por la capa media entre la lámina y la conjugada, `2q/(h₁ + h₂)`,
 * repartida igual en las tres direcciones, `σ_w = √(⅔·tke)`, como el rotor.
 * Con su caso (`U` = 5 m/s, 1500 m de capa, `g'` = 0,34 m/s² y el monte de
 * mil metros), la cuenta da un viento medio en el salto de 8,6 m/s contra los
 * 10 de su fig. 7a, y 7,5 m²/s² contra sus 10. El ondulado, sin rodillo, no
 * sacude; del ondulado al débil, repartido.
 */
export function sacudeElSalto(salto: { readonly alto: number; readonly froude: number; readonly conjugada: number; readonly caudal: number }): {
  readonly sigma: number;
  readonly largo: number;
} {
  const medio = (2 * salto.caudal) / Math.max(1, salto.alto + salto.conjugada);
  const rodillo = suave((salto.froude - SALTO_ONDULADO) / (SALTO_DEBIL - SALTO_ONDULADO));
  const t = Math.max(0, Math.min(1, (salto.froude - SALTO_DEBIL) / (SALTO_ESTABLE - SALTO_DEBIL)));
  return {
    sigma: Math.sqrt((2 / 3) * TKE_DEL_SALTO_POR_U2 * medio * medio) * rodillo,
    largo: salto.conjugada * (LARGO_DEL_SALTO_DEBIL + (LARGO_DEL_SALTO_ESTABLE - LARGO_DEL_SALTO_DEBIL) * t),
  };
}

/**
 * **El salto hidráulico a sotavento de un paso**, por la teoría de la capa
 * somera (Long, 1954; Baines, *Topographic Effects in Stratified Flows*,
 * 1995, cap. 2): si la cresta del paso está entre `h_c` y `E`, la capa la
 * cruza en crítico, con el alto `D_c = ⅔·(E − cresta)` y el caudal
 * `q = √(g'·D_c³)`, y baja por la ladera de sotavento supercrítica, delgada
 * y deprisa: a la cota `suelo`, la raíz supercrítica de
 * `D + q²/(2g'·D²) = E − suelo`. De ahí vuelve a la capa de lejos con un
 * salto, cuya profundidad conjugada es `D₃ = D·(√(1 + 8F²) − 1)/2`. El salto
 * se queda donde esa conjugada llega a lo que hay de capa lejos, `H − suelo`:
 * más arriba la ladera lo empuja hacia abajo. Devuelve el alto supercrítico,
 * su Froude y la conjugada, m, o nada si la capa no cruza en crítico.
 */
export function saltoHidraulico(
  capa: CapaDeAbajo,
  cresta: number,
  suelo: number,
): { readonly alto: number; readonly froude: number; readonly conjugada: number; readonly caudal: number } | null {
  // Solo donde el diagrama de tres dimensiones pone salto: por debajo, la capa lo cruza subcrítica o lo rodea.
  if (!(cresta > capa.saltaDesde && cresta < capa.llega && suelo < cresta)) return null;
  const gp = capa.gReducida;
  const dc = (2 / 3) * (capa.llega - cresta);
  const q2 = gp * dc * dc * dc;
  const e = capa.llega - suelo;
  /*
   * La raíz supercrítica de `D³ − e·D² + q²/2g' = 0`, la menor de las dos
   * positivas, por la fórmula trigonométrica de la cúbica (con `D = y + e/3`,
   * `y³ + p·y + r = 0`).
   */
  const p = (-e * e) / 3;
  const r = (-2 * e * e * e) / 27 + q2 / (2 * gp);
  const m = 2 * Math.sqrt(-p / 3);
  const fi = Math.acos(Math.max(-1, Math.min(1, ((3 * r) / (p * m)))));
  const alto = m * Math.cos(fi / 3 - (2 * Math.PI) / 3) + e / 3;
  const froude = Math.sqrt(q2 / (gp * alto * alto * alto));
  return { alto, froude, conjugada: (alto * (Math.sqrt(1 + 8 * froude * froude) - 1)) / 2, caudal: Math.sqrt(q2) };
}

/** Si dos inversiones son la misma para la cuenta. */
function mismaInversion(a: Inversion | null, b: Inversion | null): boolean {
  if (!a || !b) return a === b;
  return Math.abs(a.base - b.base) < 100 && Math.abs(a.grosor - b.grosor) < 100 && Math.abs(a.salto - b.salto) < 0.5;
}

/** Lo que sale de las cuentas complejas sin crear objetos. */
let cr = 0;
let ci = 0;
/** La raíz cuadrada compleja principal, en `cr`, `ci`. */
function csqrt(re: number, im: number): void {
  const m = Math.hypot(re, im);
  const a = Math.sqrt(Math.max(0, (m + re) / 2));
  const b = Math.sqrt(Math.max(0, (m - re) / 2));
  cr = a;
  ci = im < 0 ? -b : b;
}
/** `e^{re + i·im}`, en `cr`, `ci`. */
function cexp(re: number, im: number): void {
  const e = Math.exp(re);
  cr = e * Math.cos(im);
  ci = e * Math.sin(im);
}
/** `(ar + i·ai)/(br + i·bi)`, en `cr`, `ci`. */
function cdiv(ar: number, ai: number, br: number, bi: number): void {
  const d = br * br + bi * bi;
  cr = (ar * br + ai * bi) / d;
  ci = (ai * br - ar * bi) / d;
}

/**
 * **El campo de la onda**: lo que sube el aire por la estabilidad, m/s, a
 * cada nivel de la rejilla. Se rehace por trozos (`trabajar`) y se lee con
 * `vertical`.
 */
export class OndasDeMontana {
  /** Lo que sube la onda ahora, m/s. Para el banco. */
  subeLaOnda = 0;
  /** Lo que tardó la última cuenta entera, ms, sumando sus trozos. Para el banco. */
  ultimaCuentaMs = 0;
  /** Cuántas cuentas enteras se han hecho. Para la prueba de lo que cuesta. */
  cuentas = 0;
  /**
   * **Dónde la onda más se acerca a hacer rotor**: la amplitud de su presión
   * partida por la crítica (1 es el rotor que empieza), en tierra a
   * sotavento, y su sitio, m. Para el banco.
   */
  rotorMasFuerte = { cuanto: 0, x: 0, z: 0 };
  /**
   * **Para el banco**: con `medirElRotorSobreElMar`, la amplitud de la presión
   * partida por la crítica en cada nudo a sotavento, de tierra o de mar —en
   * el juego solo cuenta en tierra—, para ver por qué no sale el rotor.
   */
  medirElRotorSobreElMar = false;
  cercaDelRotor: Float32Array | null = null;
  /** Y la crítica con la que se partió, `Δp/ρ` en m²/s², y la presión de la onda en el suelo, `p/ρ`. */
  criticaDelRotor = 0;
  presionDelSuelo: Float32Array | null = null;
  /**
   * **Para el banco**: la capa de abajo del último campo con inversión, y el
   * salto hidráulico más fuerte que se queda de pie a sotavento de un paso que
   * la capa cruza en crítico (Froude de la lámina que baja, su alto y su
   * conjugada, m, y su sitio). Ver `capaDeAbajo` y `saltoHidraulico`.
   */
  capa: CapaDeAbajo | null = null;
  /** Y lo que sacude ese salto, σ_w en m/s, y lo largo que es, m: ver `sacudeElSalto`. */
  saltoMasFuerte = { froude: 0, alto: 0, conjugada: 0, cresta: 0, x: 0, z: 0, sacude: 0, largo: 0 };

  readonly rejilla: RejillaDeOndas;
  private readonly relieve: RelieveDeLaOnda;
  private readonly celdas: number;

  /** El campo listo: `niveles × lado × lado`, o nada. */
  private campo: Float32Array | null = null;
  /**
   * **Y cuánto ha subido el aire**: el desplazamiento de las líneas de
   * corriente `η`, m, en la misma rejilla. Ver «Lo que sube la línea de
   * corriente» arriba.
   */
  private eta: Float32Array | null = null;
  /** Y la base de su capa en cada nudo, m sobre el agua. */
  private base: Float32Array | null = null;
  /** Y el suelo de cada nudo, m sobre el agua: la onda de la inversión se funde hacia él. */
  private suelo: Float32Array | null = null;
  /**
   * **El rotor**: en cada nudo, cuánto del rotor hay a ras de suelo, de 0 a 1,
   * y hasta dónde llega, m sobre el agua. Ver «El rotor» arriba.
   */
  private rotorDe: Float32Array | null = null;
  private techoDelRotor: Float32Array | null = null;
  /**
   * **El salto de la capa de abajo**: en cada nudo, lo que sacude, σ_w en
   * m/s, del suelo a la base de la inversión, y a cero en su techo. Ver
   * `buscarElSalto` y `salto`.
   */
  private saltoDe: Float32Array | null = null;
  private inversionDelSalto: Inversion | null = null;
  /**
   * **La onda de la inversión**: lo que sube el aire y `η`, m/s y m, por la
   * altura sobre el agua y no sobre la base. Ver «Las ondas atrapadas» arriba.
   */
  private campoInv: Float32Array | null = null;
  private etaInv: Float32Array | null = null;
  /**
   * **Lo que tiene delante una isla que la capa rodea**, de 0 a 1 en cada
   * nudo: ahí lo que sube la inversión es la capa amontonada contra la isla y
   * no una onda. Ver «El bloqueo de la capa de abajo» arriba.
   */
  private barlovento: Float32Array | null = null;
  /** Dónde y con qué se hizo el listo. */
  private hecho: { x: number; z: number; u: number; v: number; n: number; inv: Inversion | null } = {
    x: 0,
    z: 0,
    u: 0,
    v: 0,
    n: 0,
    inv: null,
  };
  /** Lo de cada número de onda para la onda de la inversión: solo si hay inversión. */
  private atr: Atrapadas | null = null;

  /** La cuenta en marcha. */
  private obra: {
    readonly x: number;
    readonly z: number;
    readonly u: number;
    readonly v: number;
    readonly n: number;
    /** La inversión, o nada: sin ella, la cuenta de una capa de siempre. */
    readonly inv: Inversion | null;
    nivel: number;
    ms: number;
    /** Cuántos trozos del espectro van hechos, de `TROZOS_DEL_ESPECTRO`: ver `prepararElEspectro`. */
    preparada: number;
    /** Si ya se preparó la onda de la inversión, en su trozo, y por qué nivel va. */
    invPreparada: boolean;
    nivelInv: number;
    readonly campoInv: Float32Array | null;
    readonly etaInv: Float32Array | null;
    /** Lo que tiene delante una isla que la capa rodea, y la capa de abajo. */
    readonly barlovento: Float32Array | null;
    capa: CapaDeAbajo | null;
    /** Lo que levanta la onda entre las dos cuentas, m, para el rotor: ver `buscarElRotor`. */
    readonly forzado: Float32Array | null;
    readonly campo: Float32Array;
    /** El desplazamiento de las líneas de corriente, m: `niveles × lado × lado`. */
    readonly eta: Float32Array;
    /** La base de la capa que levanta la onda, m sobre el agua, en cada nudo. */
    readonly base: Float32Array;
    /** Si ya se buscó el rotor, en su trozo, y lo que rodea la capa de abajo y el salto, en el suyo. */
    rotorBuscado: boolean;
    rodeaMirado: boolean;
    /** El suelo de cada nudo, m sobre el agua, y el rotor y su techo. */
    readonly suelo: Float32Array;
    readonly rotor: Float32Array;
    readonly techo: Float32Array;
    /** Lo que sacude el salto de la capa de abajo en cada nudo: solo con inversión. */
    readonly salto: Float32Array | null;
  } | null = null;

  // El espectro del relieve y lo de cada número de onda.
  private readonly hRe: Float64Array;
  private readonly hIm: Float64Array;
  private readonly sigma: Float64Array;
  /** `e^{i·m·Δz}` y `e^{−K·Δz}`, el paso de un nivel al siguiente. */
  private readonly pasoRe: Float64Array;
  private readonly pasoIm: Float64Array;
  private readonly pasoCero: Float64Array;
  /** `e^{i·m·z}` y `e^{−K·z}` en el nivel en que va la obra. */
  private readonly faseRe: Float64Array;
  private readonly faseIm: Float64Array;
  private readonly faseCero: Float64Array;
  private readonly bufRe: Float64Array;
  private readonly bufIm: Float64Array;
  /** Los de `η`, con su FFT aparte. */
  private readonly etaRe: Float64Array;
  private readonly etaIm: Float64Array;
  /** La presión de la onda en su suelo, `p/ρ`, para el rotor. */
  private readonly presRe: Float64Array;
  private readonly presIm: Float64Array;

  /**
   * `hidrostatica` deja la relación de dispersión en `m² = K²·N²/σ²`, la de
   * Smith (1980), con la que la cresta de campana tiene la solución exacta de
   * Queney. El juego usa la entera.
   */
  constructor(
    relieve: RelieveDeLaOnda,
    rejilla: RejillaDeOndas = REJILLA_DEL_JUEGO,
    private readonly hidrostatica = false,
  ) {
    this.relieve = relieve;
    this.rejilla = rejilla;
    const n = rejilla.lado;
    if (n < 4 || (n & (n - 1)) !== 0) throw new Error("el lado de la rejilla va en potencias de dos");
    this.celdas = n * n;
    const c = this.celdas;
    this.hRe = new Float64Array(c);
    this.hIm = new Float64Array(c);
    this.sigma = new Float64Array(c);
    this.pasoRe = new Float64Array(c);
    this.pasoIm = new Float64Array(c);
    this.pasoCero = new Float64Array(c);
    this.faseRe = new Float64Array(c);
    this.faseIm = new Float64Array(c);
    this.faseCero = new Float64Array(c);
    this.bufRe = new Float64Array(c);
    this.bufIm = new Float64Array(c);
    this.etaRe = new Float64Array(c);
    this.etaIm = new Float64Array(c);
    this.presRe = new Float64Array(c);
    this.presIm = new Float64Array(c);
  }

  /** Si hay campo listo. */
  get listo(): boolean {
    return this.campo !== null;
  }

  /** Dónde está centrado el campo listo, m. */
  get centro(): { readonly x: number; readonly z: number } {
    return this.hecho;
  }

  /** Se olvida todo: al cambiar de escenario, el relieve es otro. */
  olvidar(): void {
    this.campo = null;
    this.eta = null;
    this.campoInv = null;
    this.etaInv = null;
    this.barlovento = null;
    this.rotorDe = null;
    this.techoDelRotor = null;
    this.saltoDe = null;
    this.inversionDelSalto = null;
    this.obra = null;
    this.subeLaOnda = 0;
  }

  /**
   * **Pide el campo** para este sitio, este viento (hacia donde va, m/s) y
   * esta `N`. Si el listo vale, no hace nada; si no, empieza una cuenta nueva
   * (o sigue con la que va, si es para lo mismo).
   */
  pedir(x: number, z: number, u: number, v: number, n: number, inv: Inversion | null = null): void {
    const vale = (h: { x: number; z: number; u: number; v: number; n: number; inv: Inversion | null }): boolean =>
      mismaInversion(inv, h.inv) &&
      Math.hypot(u - h.u, v - h.v) < CAMBIO_DE_VIENTO &&
      Math.abs(n - h.n) <= CAMBIO_DE_N * Math.max(h.n, 1e-6) &&
      Math.max(Math.abs(x - h.x), Math.abs(z - h.z)) <
        (this.rejilla.lado * this.rejilla.paso) / 4;
    if (this.campo && vale(this.hecho)) return;
    if (this.obra && vale(this.obra)) return;
    // Centrada en un nudo de la rejilla, para que el mismo sitio dé la misma.
    const p = this.rejilla.paso;
    this.empezar(Math.round(x / p) * p, Math.round(z / p) * p, u, v, n, inv);
  }

  /** Hace la cuenta entera de una vez. Para las pruebas y el banco. */
  calcularYa(x: number, z: number, u: number, v: number, n: number, inv: Inversion | null = null): void {
    this.pedir(x, z, u, v, n, inv);
    while (this.obra) this.trabajar(this.rejilla.niveles);
  }

  /**
   * **Sigue con la cuenta**: hasta `cuantos` niveles. El primer trozo, además,
   * muestrea el relieve y le hace la FFT.
   */
  trabajar(cuantos: number = NIVELES_POR_PASO): void {
    const obra = this.obra;
    if (!obra) return;
    const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    const r = this.rejilla;
    const n = r.lado;
    const c = this.celdas;
    while (obra.preparada < TROZOS_DEL_ESPECTRO) {
      // El relieve y su FFT, en trozos propios cuando la cuenta va por trozos.
      this.prepararElEspectro(obra, obra.preparada);
      obra.preparada++;
      if (cuantos < r.niveles) {
        obra.ms += (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
        return;
      }
    }
    if (obra.inv && !obra.invPreparada) {
      // La onda de la inversión, en otro trozo propio: su relieve, su FFT y lo de cada número de onda.
      this.prepararLaInversion(obra);
      obra.invPreparada = true;
      if (cuantos < r.niveles) {
        obra.ms += (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
        return;
      }
    }
    if (!obra.rotorBuscado) {
      // El rotor, en otro trozo propio: una FFT inversa y una pasada por la rejilla.
      this.buscarElRotor(obra);
      obra.rotorBuscado = true;
      if (cuantos < r.niveles) {
        obra.ms += (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
        return;
      }
    }
    if (obra.inv && !obra.rodeaMirado) {
      // Lo que la capa de abajo no cruza y lo que tiene delante, y el salto, en otro trozo.
      this.mirarLoQueRodea(obra);
      this.buscarElSalto(obra);
      obra.rodeaMirado = true;
      if (cuantos < r.niveles) {
        obra.ms += (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
        return;
      }
    }
    let hechos = 0;
    while (obra.nivel < r.niveles && hechos < cuantos) {
      const nivel = obra.nivel;
      if (nivel === 0 || obra.n <= 0) {
        // A ras del agua, y sin estabilidad, las dos cuentas son la misma.
        obra.campo.fill(0, nivel * c, (nivel + 1) * c);
        // Y `η`: en el agua, el relieve, ya puesto; sin estabilidad, nada.
        if (nivel > 0) obra.eta.fill(0, nivel * c, (nivel + 1) * c);
        obra.nivel++;
        hechos++;
        continue;
      }
      /*
       * **Dos niveles con una FFT**: los dos campos son reales, así que el de
       * arriba va en la parte imaginaria del de abajo y la inversa los
       * devuelve separados. La mitad de trabajo.
       */
      const dos = nivel + 1 < r.niveles;
      for (let i = 0; i < c; i++) {
        const s = this.sigma[i]!;
        const hr = this.hRe[i]!;
        const hi = this.hIm[i]!;
        // Un nivel más arriba: cada fase avanza su paso.
        let fr = this.faseRe[i]! * this.pasoRe[i]! - this.faseIm[i]! * this.pasoIm[i]!;
        let fi = this.faseRe[i]! * this.pasoIm[i]! + this.faseIm[i]! * this.pasoRe[i]!;
        let f0 = this.faseCero[i]! * this.pasoCero[i]!;
        // ŵ = i·σ·ĥ·(e^{imz} − e^{−Kz})
        let dr = fr - f0;
        const aRe = -s * (hr * fi + hi * dr);
        const aIm = s * (hr * dr - hi * fi);
        // η̂ = ĥ·e^{imz}, entera: lo que sube la línea de corriente. Con σ = 0, nada.
        const sube = s !== 0;
        const eaRe = sube ? hr * fr - hi * fi : 0;
        const eaIm = sube ? hr * fi + hi * fr : 0;
        let bRe = 0;
        let bIm = 0;
        let ebRe = 0;
        let ebIm = 0;
        if (dos) {
          const gr = fr * this.pasoRe[i]! - fi * this.pasoIm[i]!;
          fi = fr * this.pasoIm[i]! + fi * this.pasoRe[i]!;
          fr = gr;
          f0 *= this.pasoCero[i]!;
          dr = fr - f0;
          bRe = -s * (hr * fi + hi * dr);
          bIm = s * (hr * dr - hi * fi);
          if (sube) {
            ebRe = hr * fr - hi * fi;
            ebIm = hr * fi + hi * fr;
          }
        }
        this.faseRe[i] = fr;
        this.faseIm[i] = fi;
        this.faseCero[i] = f0;
        // El de abajo, tal cual; el de arriba, por i.
        this.bufRe[i] = aRe - bIm;
        this.bufIm[i] = aIm + bRe;
        this.etaRe[i] = eaRe - ebIm;
        this.etaIm[i] = eaIm + ebRe;
      }
      fft2(this.bufRe, this.bufIm, n, true);
      fft2(this.etaRe, this.etaIm, n, true);
      const escala = 1 / c;
      const base = nivel * c;
      for (let i = 0; i < c; i++) obra.campo[base + i] = this.bufRe[i]! * escala;
      if (dos) for (let i = 0; i < c; i++) obra.campo[base + c + i] = this.bufIm[i]! * escala;
      /*
       * **Lo medio del relieve**, el número de onda cero, no tiene `σ`: es el
       * límite de las ondulaciones largas a lo largo del viento, que suben
       * como `cos(N·z/U)` (la mitad con `m = +N/U` y la otra con `−N/U`).
       * Con la cresta de campana de la prueba son cincuenta metros; con una
       * isla en su rejilla, dos o tres.
       */
      const medio = this.hRe[0]! * escala;
      const l = obra.n / Math.max(Math.hypot(obra.u, obra.v), SIN_VIENTO);
      const ea = medio * Math.cos(l * nivel * r.entreNiveles);
      for (let i = 0; i < c; i++) obra.eta[base + i] = this.etaRe[i]! * escala + ea;
      if (dos) {
        const eb = medio * Math.cos(l * (nivel + 1) * r.entreNiveles);
        for (let i = 0; i < c; i++) obra.eta[base + c + i] = this.etaIm[i]! * escala + eb;
      }
      obra.nivel += dos ? 2 : 1;
      hechos += dos ? 2 : 1;
    }
    // Y la onda de la inversión, nivel a nivel por la altura sobre el agua, en los trozos que sigan.
    while (obra.inv && obra.nivel >= r.niveles && obra.nivelInv < r.niveles && hechos < cuantos) {
      const k = this.nivelesDeLaInversion(obra);
      obra.nivelInv += k;
      hechos += k;
    }
    const t1 = typeof performance !== "undefined" ? performance.now() : Date.now();
    obra.ms += t1 - t0;
    if (obra.nivel >= r.niveles && (!obra.inv || obra.nivelInv >= r.niveles)) {
      this.campo = obra.campo;
      this.eta = obra.eta;
      this.campoInv = obra.campoInv;
      this.etaInv = obra.etaInv;
      this.barlovento = obra.barlovento;
      this.capa = obra.capa;
      this.base = obra.base;
      this.suelo = obra.suelo;
      this.rotorDe = obra.rotor;
      this.techoDelRotor = obra.techo;
      this.saltoDe = obra.salto;
      this.inversionDelSalto = obra.inv;
      this.hecho = { x: obra.x, z: obra.z, u: obra.u, v: obra.v, n: obra.n, inv: obra.inv };
      this.ultimaCuentaMs = obra.ms;
      this.cuentas++;
      this.obra = null;
    }
  }

  /**
   * **Lo que sube el aire de la onda** en `(x, z)` a `altura` metros sobre el
   * agua, m/s. Cero sin campo, fuera de la rejilla o bajo el agua; por encima
   * del último nivel, el del último nivel: la onda que sube no se apaga.
   */
  vertical(x: number, z: number, altura: number): number {
    return this.leer(this.campo, x, z, altura) + this.leerSobreElAgua(this.campoInv, x, z, altura);
  }

  /**
   * **Cuánto ha subido la línea de corriente** que pasa por `(x, z)` a
   * `altura` metros sobre el agua, m: lo que el aire que está ahí se ha
   * levantado sobre el nivel al que venía —negativo si ha bajado—. Es lo que
   * enfría el aire y hace la nube de la onda (`flight/lenticulares.ts`). Cero
   * sin campo, sin estabilidad, fuera de la rejilla o por debajo de la base
   * de la capa que levanta la onda. Sin la capa de abajo amontonada delante de
   * la isla que rodea, que no es onda: ver `subidaDeLaInversion`.
   */
  desplazamiento(x: number, z: number, altura: number): number {
    return this.desplazado(x, z, altura, true);
  }

  /**
   * **Cuánto sube la línea de corriente, también contra la isla**: como
   * `desplazamiento`, con lo que la capa de abajo se amontona a barlovento de
   * la isla que rodea. Para el banco. Ver «El bloqueo de la capa de abajo».
   */
  subidaDeLaInversion(x: number, z: number, altura: number): number {
    return this.desplazado(x, z, altura, false);
  }

  private desplazado(x: number, z: number, altura: number, soloLaOnda: boolean): number {
    const inv = this.leerSobreElAgua(this.etaInv, x, z, altura);
    if (inv === 0) return this.leer(this.eta, x, z, altura);
    /*
     * La de la inversión, fundida hacia el suelo como la onda en `aire`: donde
     * la isla asoma por encima de la inversión, la inversión no está, y la
     * cuenta lineal de lo que la isla le hace por debajo de su techo no vale
     * pegada a ella. Ver «Las ondas atrapadas» arriba.
     */
    const r = this.rejilla;
    const n = r.lado;
    const gx = (x - this.hecho.x) / r.paso + n / 2;
    const gz = (z - this.hecho.z) / r.paso + n / 2;
    const suelo = this.suelo ? bilineal(this.suelo, n, gx, gz) : 0;
    const funde = fundidoDelSuelo(altura - suelo, Math.hypot(this.hecho.u, this.hecho.v), this.hecho.n);
    /*
     * **Delante de la isla que la capa rodea no hay onda**: lo que sube ahí es
     * la capa amontonada, el mar de nubes contra la ladera, y su nube es la de
     * la capa, no una lenticular. Una onda quieta no se queda a barlovento: su
     * energía va más despacio que el viento y se la lleva a sotavento (Scorer,
     * 1949). Ver «El bloqueo de la capa de abajo» arriba.
     */
    const delante = soloLaOnda && this.barlovento ? bilineal(this.barlovento, n, gx, gz) : 0;
    return this.leer(this.eta, x, z, altura) + inv * funde * (1 - delante);
  }

  /** **Para el banco**: lo que guarda `cercaDelRotor`, o `presionDelSuelo`, en el nudo más cercano a `(x, z)`. */
  cercaDelRotorEn(x: number, z: number, presion = false): number {
    const c = presion ? this.presionDelSuelo : this.cercaDelRotor;
    if (!c) return Number.NaN;
    const r = this.rejilla;
    const n = r.lado;
    const i = Math.round((x - this.hecho.x) / r.paso + n / 2);
    const j = Math.round((z - this.hecho.z) / r.paso + n / 2);
    return i >= 0 && j >= 0 && i < n && j < n ? c[j * n + i]! : Number.NaN;
  }

  /** Lo que lleva una rejilla de la onda de la inversión, por la altura sobre el agua. */
  private leerSobreElAgua(campo: Float32Array | null, x: number, z: number, altura: number): number {
    if (!campo || !(altura > 0)) return 0;
    const r = this.rejilla;
    const n = r.lado;
    const gx = (x - this.hecho.x) / r.paso + n / 2;
    const gz = (z - this.hecho.z) / r.paso + n / 2;
    if (!(gx >= 0 && gz >= 0 && gx <= n - 1 && gz <= n - 1)) return 0;
    const gy = Math.min(altura / r.entreNiveles, r.niveles - 1);
    const k0 = Math.min(Math.floor(gy), r.niveles - 2);
    const c = this.celdas;
    const abajo = bilineal(campo.subarray(k0 * c, (k0 + 1) * c), n, gx, gz);
    const arriba = bilineal(campo.subarray((k0 + 1) * c, (k0 + 2) * c), n, gx, gz);
    return abajo + (arriba - abajo) * (gy - k0);
  }

  /** Lo que lleva la rejilla, de `vertical` o de `desplazamiento`, en un punto. */
  private leer(campo: Float32Array | null, x: number, z: number, altura: number): number {
    if (!campo || !(altura > 0)) return 0;
    const r = this.rejilla;
    const n = r.lado;
    const gx = (x - this.hecho.x) / r.paso + n / 2;
    const gz = (z - this.hecho.z) / r.paso + n / 2;
    if (!(gx >= 0 && gz >= 0 && gx <= n - 1 && gz <= n - 1)) return 0;
    const i0 = Math.min(Math.floor(gx), n - 2);
    const j0 = Math.min(Math.floor(gz), n - 2);
    // La onda cuenta su altura desde la base de la capa que la levanta.
    const b = this.base;
    let sobreLaBase = altura;
    if (b) {
      const q = j0 * n + i0;
      const fx = gx - i0;
      const b0 = b[q]! + (b[q + 1]! - b[q]!) * fx;
      const b1 = b[q + n]! + (b[q + n + 1]! - b[q + n]!) * fx;
      sobreLaBase -= b0 + (b1 - b0) * (gz - j0);
    }
    if (!(sobreLaBase > 0)) return 0;
    const gy = Math.min(sobreLaBase / r.entreNiveles, r.niveles - 1);
    const k0 = Math.min(Math.floor(gy), r.niveles - 2);
    const tx = gx - i0;
    const tz = gz - j0;
    const ty = gy - k0;
    const c = this.celdas;
    const en = (k: number): number => {
      const b = k * c + j0 * n + i0;
      const a0 = campo[b]! + (campo[b + 1]! - campo[b]!) * tx;
      const a1 = campo[b + n]! + (campo[b + n + 1]! - campo[b + n]!) * tx;
      return a0 + (a1 - a0) * tz;
    };
    const abajo = en(k0);
    return abajo + (en(k0 + 1) - abajo) * ty;
  }

  /**
   * **Lo que sacude el rotor** en `(x, z)` a `altura` metros sobre el agua y
   * `sobreElSuelo` sobre el suelo de debajo, σ_w en m/s: entero desde el suelo
   * hasta tres cuartos de su alto, y a cero en su techo, la cumbre que lo hace.
   * Cero sin campo, fuera del rotor o por encima. Ver «El rotor» arriba.
   */
  rotor(x: number, z: number, altura: number, sobreElSuelo: number): number {
    const de = this.rotorDe;
    const techo = this.techoDelRotor;
    if (!de || !techo || !(sobreElSuelo >= 0)) return 0;
    const r = this.rejilla;
    const n = r.lado;
    const gx = (x - this.hecho.x) / r.paso + n / 2;
    const gz = (z - this.hecho.z) / r.paso + n / 2;
    if (!(gx >= 0 && gz >= 0 && gx <= n - 1 && gz <= n - 1)) return 0;
    const cuanto = bilineal(de, n, gx, gz);
    if (!(cuanto > 0)) return 0;
    const alto = bilineal(techo, n, gx, gz) - (altura - sobreElSuelo);
    if (!(alto > 0) || sobreElSuelo >= alto) return 0;
    const t = sobreElSuelo / alto;
    return SACUDE_EL_ROTOR * cuanto * (t <= 0.75 ? 1 : 1 - suave((t - 0.75) / 0.25));
  }

  /**
   * **Lo que sacude el salto de la capa de abajo** en `(x, z)` a `altura`
   * metros sobre el agua y `sobreElSuelo` sobre el suelo, σ_w en m/s: entero
   * del suelo a la base de la inversión, y a cero en su techo, porque el salto
   * es la inversión que se vuelca y se mezcla («overturning of the density
   * interface and a transition to turbulence», Rotunno y Bryan, 2018). Cero
   * sin inversión, sin campo o fuera del salto. Ver `buscarElSalto`.
   */
  salto(x: number, z: number, altura: number, sobreElSuelo: number): number {
    const de = this.saltoDe;
    const inv = this.inversionDelSalto;
    // Donde el suelo llega a la base de la inversión no hay capa que salte.
    if (!de || !inv || !(sobreElSuelo >= 0) || altura - sobreElSuelo >= inv.base) return 0;
    const r = this.rejilla;
    const n = r.lado;
    const gx = (x - this.hecho.x) / r.paso + n / 2;
    const gz = (z - this.hecho.z) / r.paso + n / 2;
    if (!(gx >= 0 && gz >= 0 && gx <= n - 1 && gz <= n - 1)) return 0;
    const sigma = bilineal(de, n, gx, gz);
    if (!(sigma > 0)) return 0;
    if (altura <= inv.base) return sigma;
    return sigma * (1 - suave((altura - inv.base) / Math.max(GROSOR_MINIMO, inv.grosor)));
  }

  /**
   * **Lo que sube el aire de la onda donde vuela el avión**, m/s: `vertical`
   * fundida a cero hacia el suelo de debajo, a lo largo de `U/N` de altura.
   * Ver «Pegado al suelo, la ladera» arriba.
   */
  aire(x: number, z: number, altura: number, sobreElSuelo: number, u: number, v: number, n: number): number {
    return this.vertical(x, z, altura) * fundidoDelSuelo(sobreElSuelo, Math.hypot(u, v), n);
  }

  /**
   * **Un paso**: pide el campo para aquí, avanza la cuenta un trozo y devuelve
   * lo que sube la onda. En tierra no sopla, como la ladera. `altura` es sobre
   * el agua y `sobreElSuelo`, sobre el suelo de debajo.
   */
  paso(
    x: number,
    z: number,
    altura: number,
    sobreElSuelo: number,
    enTierra: boolean,
    vientoX: number,
    vientoZ: number,
    n: number,
    inv: Inversion | null = null,
  ): number {
    this.subeLaOnda = 0;
    if (!(n > 0) || !(Math.hypot(vientoX, vientoZ) >= SIN_VIENTO)) {
      this.olvidar();
      return 0;
    }
    /*
     * En tierra no sopla, pero el campo se hace igual: las nubes de la onda se
     * ven desde el suelo, y antes de despegar. Ver `flight/lenticulares.ts`.
     */
    this.pedir(x, z, vientoX, vientoZ, n, inv);
    this.trabajar(NIVELES_POR_PASO);
    if (enTierra) return 0;
    this.subeLaOnda = this.aire(x, z, altura, sobreElSuelo, vientoX, vientoZ, n);
    return this.subeLaOnda;
  }

  /**
   * **Muestrea el relieve, le hace la FFT y prepara lo de cada número de onda**,
   * en `TROZOS_DEL_ESPECTRO` trozos, uno por llamada: `trozo` dice cuál.
   *
   * Iba de una vez, y era el trozo más caro de la cuenta: al saltar de El Hierro
   * a encima de La Gomera, con la CPU ×4 y la Intel, de 31 a 45 ms en el cuadro
   * del salto —muestrear el relieve con la ladera, 8; el máximo alrededor, de 6
   * a 9; las dos medias, de 4 a 12; la FFT, 5; y lo de cada número de onda, de
   * 6 a 8— cuando los demás trozos se quedan en 7 a 10 (H266). Partido por sus
   * costuras, ninguno pasa de lo que pasa uno de los niveles.
   *
   * Es la misma cuenta, en el mismo orden y con los mismos números: lo que
   * pasa de un trozo al siguiente vive en la obra (`suelo`, `base`) y en
   * `bufRe` —el relieve crudo—, `hRe` y `hIm`, que nadie más toca hasta que la
   * obra acaba o se tira por otra (`empezar`). `bufIm` es de paso dentro de
   * cada trozo.
   */
  private prepararElEspectro(obra: NonNullable<OndasDeMontana["obra"]>, trozo: number): void {
    if (trozo === 0) this.muestrearElRelieve(obra);
    else if (trozo === 1) this.buscarLaCumbre(obra);
    else if (trozo === 2) this.ponerLaBase(obra);
    else if (trozo === 3) this.hacerLaFFTDelRelieve(obra);
    else this.prepararLosNumerosDeOnda(obra);
  }

  /** El relieve crudo en `bufRe` y en el suelo de la obra. Ver `prepararElEspectro`. */
  private muestrearElRelieve(obra: NonNullable<OndasDeMontana["obra"]>): void {
    const r = this.rejilla;
    const n = r.lado;
    const crudo = this.bufRe;
    for (let j = 0; j < n; j++) {
      const z = obra.z + (j - n / 2) * r.paso;
      for (let i = 0; i < n; i++) {
        const x = obra.x + (i - n / 2) * r.paso;
        const h = this.relieve(x, z);
        crudo[j * n + i] = Number.isFinite(h) ? Math.max(0, h) : 0;
        obra.suelo[j * n + i] = crudo[j * n + i]!;
      }
    }
  }

  /**
   * **La capa que rodea el monte**: lo que sube por encima y levanta la
   * onda es solo lo de arriba, `U/N` por debajo de la cumbre de alrededor.
   * Ver «El monte que levanta la onda» arriba.
   */
  private alcanceDeLaCapa(obra: NonNullable<OndasDeMontana["obra"]>): number {
    return Math.hypot(obra.u, obra.v) / obra.n;
  }

  /** La cumbre de alrededor de cada nudo, en la base de la obra. Ver `prepararElEspectro`. */
  private buscarLaCumbre(obra: NonNullable<OndasDeMontana["obra"]>): void {
    if (!Number.isFinite(this.alcanceDeLaCapa(obra))) return;
    const r = this.rejilla;
    const radio = Math.max(1, Math.round(RADIO_DE_LA_CUMBRE / r.paso));
    maximoAlrededor(this.bufRe, obra.base, this.bufIm, r.lado, radio);
  }

  /** La base de la capa que levanta la onda, de la cumbre de alrededor. Ver `prepararElEspectro`. */
  private ponerLaBase(obra: NonNullable<OndasDeMontana["obra"]>): void {
    const r = this.rejilla;
    const n = r.lado;
    const base = obra.base;
    const alcance = this.alcanceDeLaCapa(obra);
    if (Number.isFinite(alcance)) {
      for (let i = 0; i < this.celdas; i++) base[i] = Math.max(0, base[i]! - alcance);
      const suave = Math.max(1, Math.round(RADIO_DE_LA_CUMBRE / (2 * r.paso)));
      for (let k = 0; k < 2; k++) mediaAlrededor(base, this.bufIm, n, suave);
    } else base.fill(0);
    /*
     * **Con inversión, la capa de arriba empieza encima de ella**: lo que hay
     * por debajo de su techo lo levanta la onda de la inversión, y se reparte
     * el relieve sin contar nada dos veces. Ver «Las ondas atrapadas» arriba.
     */
    if (obra.inv) {
      const techo = obra.inv.base + Math.max(obra.inv.grosor, GROSOR_MINIMO);
      for (let i = 0; i < this.celdas; i++) base[i] = Math.max(base[i]!, techo);
    }
  }

  /** Lo que asoma por encima de la base, fundido al borde, y su FFT. Ver `prepararElEspectro`. */
  private hacerLaFFTDelRelieve(obra: NonNullable<OndasDeMontana["obra"]>): void {
    const n = this.rejilla.lado;
    const crudo = this.bufRe;
    const base = obra.base;
    for (let j = 0; j < n; j++) {
      const fz = fundidoDelBorde(j, n);
      for (let i = 0; i < n; i++) {
        const idx = j * n + i;
        this.hRe[idx] = Math.max(0, crudo[idx]! - base[idx]!) * fz * fundidoDelBorde(i, n);
      }
    }
    // A ras de la base, la línea de corriente sigue el relieve que asoma.
    if (obra.n > 0) for (let i = 0; i < this.celdas; i++) obra.eta[i] = this.hRe[i]!;
    else obra.eta.fill(0, 0, this.celdas);
    this.hIm.fill(0);
    fft2(this.hRe, this.hIm, n, false);
  }

  /** Para cada número de onda, `σ`, el paso de un nivel al siguiente y la presión en el suelo. Ver `prepararElEspectro`. */
  private prepararLosNumerosDeOnda(obra: NonNullable<OndasDeMontana["obra"]>): void {
    const r = this.rejilla;
    const n = r.lado;
    const dk = (2 * Math.PI) / (n * r.paso);
    const dz = r.entreNiveles;
    const N2 = obra.n * obra.n;
    for (let j = 0; j < n; j++) {
      const jj = j < n / 2 ? j : j - n;
      const l = jj * dk;
      for (let i = 0; i < n; i++) {
        const ii = i < n / 2 ? i : i - n;
        const k = ii * dk;
        const idx = j * n + i;
        this.faseRe[idx] = 1;
        this.faseIm[idx] = 0;
        this.faseCero[idx] = 1;
        // Lo de Nyquist no tiene pareja con la que dar un aire real: fuera.
        this.presRe[idx] = 0;
        this.presIm[idx] = 0;
        if (i === n / 2 || j === n / 2) {
          this.sigma[idx] = 0;
          this.pasoRe[idx] = 1;
          this.pasoIm[idx] = 0;
          this.pasoCero[idx] = 1;
          continue;
        }
        const K = Math.hypot(k, l);
        const s = obra.u * k + obra.v * l;
        this.sigma[idx] = s;
        this.pasoCero[idx] = Math.exp(-K * dz);
        const s2 = s * s;
        if (s2 > 0 && (N2 > s2 || (this.hidrostatica && N2 > 0))) {
          // Sube: m real, con el signo de σ.
          const m = Math.sign(s) * K * Math.sqrt(N2 / s2 - (this.hidrostatica ? 0 : 1));
          this.pasoRe[idx] = Math.cos(m * dz);
          this.pasoIm[idx] = Math.sin(m * dz);
          // La presión en el suelo de la onda: p̂/ρ = i·m·σ²·ĥ/K². Ver «El rotor».
          const q = (m * s2) / (K * K);
          this.presRe[idx] = -q * this.hIm[idx]!;
          this.presIm[idx] = q * this.hRe[idx]!;
        } else if (s2 > 0) {
          // Se apaga: m = i·K·√(1 − N²/σ²).
          const mu = K * Math.sqrt(1 - N2 / s2);
          this.pasoRe[idx] = Math.exp(-mu * dz);
          this.pasoIm[idx] = 0;
          // Y su presión, con m = i·μ: p̂/ρ = −μ·σ²·ĥ/K².
          const q = (-mu * s2) / (K * K);
          this.presRe[idx] = q * this.hRe[idx]!;
          this.presIm[idx] = q * this.hIm[idx]!;
        } else {
          // σ = 0: el viento no pasa por encima de esta ondulación; no sube nada.
          this.pasoRe[idx] = 1;
          this.pasoIm[idx] = 0;
        }
      }
    }
  }

  /**
   * **Prepara la onda de la inversión**: el relieve de abajo, hasta el techo
   * de la inversión, y su FFT; y para cada número de onda, la estructura en
   * la vertical de las tres capas empalmadas, de arriba abajo, con la
   * condición de radiación encima. Suma su presión en el suelo a la del
   * rotor. Ver «Las ondas atrapadas» arriba.
   */
  private prepararLaInversion(obra: NonNullable<OndasDeMontana["obra"]>): void {
    const inv = obra.inv;
    const forzado = obra.forzado;
    if (!inv || !forzado) return;
    const r = this.rejilla;
    const n = r.lado;
    const a = this.atr ?? (this.atr = nuevasAtrapadas(this.celdas));
    const H = Math.max(0, inv.base);
    const d = Math.max(inv.grosor, GROSOR_MINIMO);
    const techo = H + d;
    // El relieve que ve la capa de abajo: hasta el techo de la inversión, fundido al borde.
    for (let j = 0; j < n; j++) {
      const fz = fundidoDelBorde(j, n);
      for (let i = 0; i < n; i++) {
        const idx = j * n + i;
        const h = Math.min(obra.suelo[idx]!, techo) * fz * fundidoDelBorde(i, n);
        a.hlRe[idx] = h;
        a.hlIm[idx] = 0;
        forzado[idx] = h + obra.eta[idx]!;
      }
    }
    fft2(a.hlRe, a.hlIm, n, false);
    // La capa de abajo: lo que tiene delante la isla que no cruza va en el trozo del rotor. Ver `mirarLoQueRodea`.
    obra.capa = capaDeAbajo(inv, Math.hypot(obra.u, obra.v));
    const Ni2 = (G * inv.salto) / (THETA_DE_REFERENCIA * d);
    const N2 = obra.n * obra.n;
    const eps = ROZAMIENTO_DE_LAS_ATRAPADAS;
    const dz = r.entreNiveles;
    const dk = (2 * Math.PI) / (n * r.paso);
    for (let j = 0; j < n; j++) {
      const jj = j < n / 2 ? j : j - n;
      for (let i = 0; i < n; i++) {
        const ii = i < n / 2 ? i : i - n;
        const idx = j * n + i;
        const s = this.sigma[idx]!;
        const K = Math.hypot(ii * dk, jj * dk);
        a.epot[idx] = 1;
        a.activo[idx] = 0;
        if (i === n / 2 || j === n / 2 || !(K > 0) || s === 0) continue;
        // 1/σ̃², con σ̃ = σ − i·ε: el rozamiento que aparta los polos. Ver «Los polos».
        const sr = s * s - eps * eps;
        const si = -2 * eps * s;
        const d2 = sr * sr + si * si;
        const ir = sr / d2;
        const ii2 = -si / d2;
        const K2 = K * K;
        // Encima: m² = K²·(N²/σ̃² − 1), con la raíz que se apaga hacia arriba o
        // lleva la energía hacia arriba, que con ε > 0 es la misma.
        csqrt(K2 * (N2 * ir - 1), K2 * N2 * ii2);
        let m2r = cr;
        let m2i = ci;
        if (m2i < 0 || (m2i === 0 && Math.sign(m2r) !== Math.sign(s))) {
          m2r = -m2r;
          m2i = -m2i;
        }
        const pr = -m2i;
        const pi = m2r;
        // En la inversión, q = i·m con su N; cualquiera de las dos raíces: van las dos.
        csqrt(K2 * (Ni2 * ir - 1), K2 * Ni2 * ii2);
        const qr = -ci;
        const qi = cr;
        // De arriba abajo, con η = 1 y η' = p en el techo de la inversión.
        cdiv(pr, pi, qr, qi);
        const rr = cr;
        const ri = ci;
        cexp(-qr * d, -qi * d);
        const emr = cr;
        const emi = ci;
        cexp(qr * d, qi * d);
        const epr = cr;
        const epi = ci;
        const air = 0.5 * ((1 + rr) * emr - ri * emi);
        const aii = 0.5 * ((1 + rr) * emi + ri * emr);
        const bir = 0.5 * ((1 - rr) * epr + ri * epi);
        const bii = 0.5 * ((1 - rr) * epi - ri * epr);
        // En la base de la inversión, η y η' siguen: la presión no salta.
        const etr = air + bir;
        const eti = aii + bii;
        const dfr = air - bir;
        const dfi = aii - bii;
        const edr = (qr * dfr - qi * dfi) / K;
        const edi = (qr * dfi + qi * dfr) / K;
        // La capa de abajo, neutra: η = A·e^{K·z} + B·e^{−K·z}.
        const eK = Math.exp(-K * H);
        const a1r = 0.5 * (etr + edr) * eK;
        const a1i = 0.5 * (eti + edi) * eK;
        const b1r = (0.5 * (etr - edr)) / eK;
        const b1i = (0.5 * (eti - edi)) / eK;
        // Y en el suelo, η = ĥ: todo por ĥ/η(0).
        cdiv(a.hlRe[idx]!, a.hlIm[idx]!, a1r + b1r, a1i + b1i);
        const fr = cr;
        const fi = ci;
        a.a1Re[idx] = a1r * fr - a1i * fi;
        a.a1Im[idx] = a1r * fi + a1i * fr;
        a.b1Re[idx] = b1r * fr - b1i * fi;
        a.b1Im[idx] = b1r * fi + b1i * fr;
        a.aiRe[idx] = air * fr - aii * fi;
        a.aiIm[idx] = air * fi + aii * fr;
        a.biRe[idx] = bir * fr - bii * fi;
        a.biIm[idx] = bir * fi + bii * fr;
        a.tRe[idx] = fr;
        a.tIm[idx] = fi;
        a.qRe[idx] = qr;
        a.qIm[idx] = qi;
        a.pRe[idx] = pr;
        a.pIm[idx] = pi;
        cexp(pr * dz, pi * dz);
        a.ppRe[idx] = cr;
        a.ppIm[idx] = ci;
        a.activo[idx] = 1;
        // La presión en el suelo, p̂/ρ = σ²·η'(0)/K², con η'(0) = K·(A − B). Para el rotor.
        const q = (s * s) / K;
        this.presRe[idx] = this.presRe[idx]! + q * (a.a1Re[idx]! - a.b1Re[idx]!);
        this.presIm[idx] = this.presIm[idx]! + q * (a.a1Im[idx]! - a.b1Im[idx]!);
      }
    }
  }

  /**
   * **`η` de la onda de la inversión menos la del flujo potencial** del mismo
   * relieve, en el número de onda `i` y a `z` m sobre el agua, en `cr`, `ci`.
   * Se llama nivel a nivel, de abajo arriba: lleva `e^{−K·z}` y la fase de
   * encima de un nivel al siguiente.
   */
  private etaAtrapada(a: Atrapadas, i: number, z: number, dz: number, H: number, techo: number): void {
    const ep = a.epot[i]! * this.pasoCero[i]!;
    a.epot[i] = ep;
    let er: number;
    let ei: number;
    if (z <= H) {
      const up = 1 / ep;
      er = a.a1Re[i]! * up + a.b1Re[i]! * ep;
      ei = a.a1Im[i]! * up + a.b1Im[i]! * ep;
    } else if (z <= techo) {
      cexp(a.qRe[i]! * (z - H), a.qIm[i]! * (z - H));
      const xr = cr;
      const xi = ci;
      const x2 = xr * xr + xi * xi;
      const yr = xr / x2;
      const yi = -xi / x2;
      er = a.aiRe[i]! * xr - a.aiIm[i]! * xi + a.biRe[i]! * yr - a.biIm[i]! * yi;
      ei = a.aiRe[i]! * xi + a.aiIm[i]! * xr + a.biRe[i]! * yi + a.biIm[i]! * yr;
    } else {
      let fr: number;
      let fi: number;
      if (z - dz <= techo) {
        cexp(a.pRe[i]! * (z - techo), a.pIm[i]! * (z - techo));
        fr = cr;
        fi = ci;
      } else {
        const gr = a.ftRe[i]!;
        const gi = a.ftIm[i]!;
        fr = gr * a.ppRe[i]! - gi * a.ppIm[i]!;
        fi = gr * a.ppIm[i]! + gi * a.ppRe[i]!;
      }
      a.ftRe[i] = fr;
      a.ftIm[i] = fi;
      er = a.tRe[i]! * fr - a.tIm[i]! * fi;
      ei = a.tRe[i]! * fi + a.tIm[i]! * fr;
    }
    cr = er - a.hlRe[i]! * ep;
    ci = ei - a.hlIm[i]! * ep;
  }

  /**
   * **Uno o dos niveles de la onda de la inversión**, por la altura sobre el
   * agua, con una FFT inversa para `w` y otra para `η`. Devuelve cuántos.
   */
  private nivelesDeLaInversion(obra: NonNullable<OndasDeMontana["obra"]>): number {
    const a = this.atr;
    const inv = obra.inv;
    const campo = obra.campoInv;
    const eta = obra.etaInv;
    const r = this.rejilla;
    if (!a || !inv || !campo || !eta) return r.niveles;
    const nivel = obra.nivelInv;
    // A ras del agua, η es el relieve en las dos cuentas: nada que sumar.
    if (nivel === 0) return 1;
    const n = r.lado;
    const c = this.celdas;
    const dz = r.entreNiveles;
    const H = Math.max(0, inv.base);
    const techo = H + Math.max(inv.grosor, GROSOR_MINIMO);
    /*
     * **Por encima de `techo + U/N` la onda de la inversión es cero** (ver el
     * fundido de abajo): esos niveles se quedan en el cero con el que nacen,
     * sin hacerles las FFT. Con la inversión de diciembre y veinte nudos, de
     * cuarenta niveles quedan nueve, y la cuenta con inversión vuelve casi a
     * lo que costaba sin ella.
     */
    const alcance = Math.hypot(obra.u, obra.v) / Math.max(obra.n, 1e-6);
    if (nivel * dz >= techo + alcance) return r.niveles - nivel;
    const dos = nivel + 1 < r.niveles;
    for (let i = 0; i < c; i++) {
      if (!a.activo[i]) {
        this.bufRe[i] = 0;
        this.bufIm[i] = 0;
        this.etaRe[i] = 0;
        this.etaIm[i] = 0;
        continue;
      }
      const s = this.sigma[i]!;
      this.etaAtrapada(a, i, nivel * dz, dz, H, techo);
      const ar = cr;
      const ai = ci;
      let br = 0;
      let bi = 0;
      if (dos) {
        this.etaAtrapada(a, i, (nivel + 1) * dz, dz, H, techo);
        br = cr;
        bi = ci;
      }
      // ŵ = i·σ·η̂; el de abajo, tal cual; el de arriba, por i.
      this.bufRe[i] = -s * ai - s * br;
      this.bufIm[i] = s * ar - s * bi;
      this.etaRe[i] = ar - bi;
      this.etaIm[i] = ai + br;
    }
    fft2(this.bufRe, this.bufIm, n, true);
    fft2(this.etaRe, this.etaIm, n, true);
    /*
     * **Por encima de la inversión, se funde a cero a lo largo de `U/N`**: lo
     * que sube de ahí lo pone la cuenta de una capa, con la capa que rodea el
     * monte. Sin esto, la isla entera hasta el techo de la inversión levantaba
     * arriba la onda de un monte ancho de mil seiscientos metros, que la H253
     * ya dice que no pasa por encima: medido, la línea de corriente a 3000 m
     * sobre el Teide pasaba de ±600 m a ±1700 y el sombrero de la H254 se iba.
     * Ver «El relieve se reparte» arriba.
     */
    const funde = (z: number): number => (z <= techo ? 1 : 1 - suave((z - techo) / alcance));
    const fa = funde(nivel * dz);
    const fb = funde((nivel + 1) * dz);
    const escala = 1 / c;
    const base = nivel * c;
    /*
     * **Lo que sube no pasa de `U²/2g'`**: es Bernoulli por la línea de arriba
     * de la capa, exacto en la capa somera, y la cuenta lineal lo pasa junto a
     * una isla que asoma muy por encima de la inversión. La lineal es
     * Bernoulli con `ζₗ = −U·u'/g'`; el entero, con la misma `u'`, es
     * `ζ = (U² − (U + u')²)/2g' = ζₗ − ζₗ²/4s`, con `s = U²/2g'`, y llega a `s`
     * donde el aire se para, `ζₗ = 2s`, `u' = −U`; de ahí no pasa. Lo que sube
     * el aire, por la derivada, `1 − ζₗ/2s`, para que siga siendo el viento
     * por la pendiente de la línea. Lo que baja se queda en la lineal: a
     * sotavento la `u'` lineal no es la de la estela. Ver «El bloqueo de la
     * capa de abajo» arriba.
     */
    const s = obra.capa?.subida;
    for (let i = 0; i < c; i++) {
      let e = this.etaRe[i]! * escala;
      let w = this.bufRe[i]! * escala;
      if (e > 0 && s !== undefined) {
        // ζ = ζₗ − ζₗ²/4s hasta la parada, ζₗ = 2s, donde vale s; y w, por la derivada, 1 − ζₗ/2s.
        const t = Math.min(1, e / (2 * s));
        w *= 1 - t;
        e = t < 1 ? e - (e * e) / (4 * s) : s;
      }
      campo[base + i] = w * fa;
      eta[base + i] = e * fa;
    }
    if (dos)
      for (let i = 0; i < c; i++) {
        let e = this.etaIm[i]! * escala;
        let w = this.bufIm[i]! * escala;
        if (e > 0 && s !== undefined) {
          // ζ = ζₗ − ζₗ²/4s hasta la parada, ζₗ = 2s, donde vale s; y w, por la derivada, 1 − ζₗ/2s.
          const t = Math.min(1, e / (2 * s));
          w *= 1 - t;
          e = t < 1 ? e - (e * e) / (4 * s) : s;
        }
        campo[base + c + i] = w * fb;
        eta[base + c + i] = e * fb;
      }
    return dos ? 2 : 1;
  }

  private empezar(x: number, z: number, u: number, v: number, n: number, inv: Inversion | null): void {
    const r = this.rejilla;
    // Sin estabilidad arriba no se cuenta onda ninguna, tampoco la de la inversión: ver `paso`.
    const conInv = inv && n > 0 && inv.salto > 0 ? inv : null;
    // Lo del banco de la capa de abajo, de cero: sin inversión no hay capa somera ni salto.
    this.capa = null;
    this.saltoMasFuerte = { froude: 0, alto: 0, conjugada: 0, cresta: 0, x: 0, z: 0, sacude: 0, largo: 0 };
    this.obra = {
      x,
      z,
      u,
      v,
      n,
      inv: conInv,
      invPreparada: false,
      nivelInv: 0,
      campoInv: conInv ? new Float32Array(r.niveles * this.celdas) : null,
      etaInv: conInv ? new Float32Array(r.niveles * this.celdas) : null,
      barlovento: conInv ? new Float32Array(this.celdas) : null,
      capa: null,
      forzado: conInv ? new Float32Array(this.celdas) : null,
      nivel: 0,
      ms: 0,
      preparada: 0,
      campo: new Float32Array(r.niveles * this.celdas),
      eta: new Float32Array(r.niveles * this.celdas),
      base: new Float32Array(this.celdas),
      rotorBuscado: false,
      rodeaMirado: false,
      suelo: new Float32Array(this.celdas),
      rotor: new Float32Array(this.celdas),
      techo: new Float32Array(this.celdas),
      salto: conInv ? new Float32Array(this.celdas) : null,
    };
  }

  /**
   * **Busca el rotor**: la presión de la onda en su suelo, y en cada nudo de
   * tierra a sotavento del relieve, lo que sube desde el mínimo de la media
   * onda de barlovento contra la amplitud crítica de Vosper. Ver «El rotor»
   * arriba.
   */
  private buscarElRotor(obra: NonNullable<OndasDeMontana["obra"]>): void {
    const r = this.rejilla;
    const n = r.lado;
    const c = this.celdas;
    obra.rotor.fill(0);
    obra.techo.fill(0);
    this.rotorMasFuerte = { cuanto: 0, x: 0, z: 0 };
    const viento = Math.hypot(obra.u, obra.v);
    const porViento = suave(
      (viento - VIENTO_DEL_ROTOR_MIN) / (VIENTO_DEL_ROTOR_ENTERO - VIENTO_DEL_ROTOR_MIN),
    );
    // Sin viento de onda se mira igual, para el banco, y no se pone ninguno.
    if (!(obra.n > 0) || !(viento > 0)) return;
    const medir = this.medirElRotorSobreElMar ? new Float32Array(c).fill(Number.NaN) : null;
    this.cercaDelRotor = medir;
    fft2(this.presRe, this.presIm, n, true);
    const p = this.presRe;
    for (let i = 0; i < c; i++) p[i] = p[i]! / c;
    this.presionDelSuelo = medir ? Float32Array.from(p) : null;
    /*
     * Lo que asoma del relieve sobre la base, a ras de la base: `η` del nivel
     * del agua. Con inversión, lo que levanta las dos cuentas, y la cumbre es
     * la del suelo; la presión de la de la inversión ya va sumada en su trozo.
     */
    const asoma = obra.forzado ?? obra.eta;
    const base = obra.base;
    const lambda = (2 * Math.PI * viento) / obra.n;
    const friccion = (0.4 * viento) / Math.log(10 / RUGOSIDAD_DEL_ROTOR);
    const critica = amplitudCriticaDelRotor(lambda / RUGOSIDAD_DEL_ROTOR) * friccion * friccion;
    // Hacia dónde va el viento, en nudos de la rejilla por metro.
    const ex = obra.u / viento / r.paso;
    const ez = obra.v / viento / r.paso;
    /*
     * Como mucho un octavo de la rejilla, lo que funde su borde: con la `N` muy
     * floja `λ` se va a cientos de kilómetros, y la pasada, a segundos en un
     * fotograma. Con la del juego son de cuatro a seis nudos.
     */
    const pasos = Math.max(1, Math.min(n / 8, Math.round(lambda / r.paso)));
    const media = Math.max(1, Math.round(pasos / 2));
    let mas = { cuanto: 0, x: 0, z: 0 };
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const idx = j * n + i;
        // Solo sobre tierra: sobre el mar, λ/z0 queda muy fuera de lo simulado.
        const enTierra = obra.suelo[idx]! > 0;
        if (!enTierra && !medir) continue;
        const aqui = asoma[idx]!;
        let minimo = p[idx]!;
        let subeArriba = 0;
        let cumbre = 0;
        let subeAbajo = 0;
        for (let k = 1; k <= pasos; k++) {
          const d = k * r.paso;
          const ax = i - ex * d;
          const az = j - ez * d;
          if (ax >= 0 && az >= 0 && ax <= n - 1 && az <= n - 1) {
            if (k <= media) minimo = Math.min(minimo, bilineal64(p, n, ax, az));
            const a = bilineal(asoma, n, ax, az);
            if (a > subeArriba) {
              subeArriba = a;
              cumbre = obra.forzado ? bilineal(obra.suelo, n, ax, az) : a + bilineal(base, n, ax, az);
            }
          }
          const bx = i + ex * d;
          const bz = j + ez * d;
          if (bx >= 0 && bz >= 0 && bx <= n - 1 && bz <= n - 1)
            subeAbajo = Math.max(subeAbajo, bilineal(asoma, n, bx, bz));
        }
        // A sotavento: lo más alto del relieve está a barlovento, no aquí ni delante.
        if (!(subeArriba > aqui && subeArriba > subeAbajo)) continue;
        const amplitud = 0.5 * (p[idx]! - minimo);
        if (medir) medir[idx] = amplitud / critica;
        if (!enTierra) continue;
        if (amplitud / critica > mas.cuanto)
          mas = { cuanto: amplitud / critica, x: obra.x + (i - n / 2) * r.paso, z: obra.z + (j - n / 2) * r.paso };
        const cuanto = suave((amplitud / critica - 1) / 0.5) * porViento;
        if (!(cuanto > 0)) continue;
        obra.rotor[idx] = cuanto;
        obra.techo[idx] = cumbre;
      }
    this.rotorMasFuerte = mas;
    this.criticaDelRotor = critica;
  }

  /**
   * **Lo que tiene delante la isla que la capa no cruza tal cual**, en
   * `obra.barlovento`, en el trozo del rotor: el de preparar la inversión ya
   * es el más caro. Ver «El bloqueo de la capa de abajo» arriba.
   */
  private mirarLoQueRodea(obra: NonNullable<OndasDeMontana["obra"]>): void {
    const r = this.rejilla;
    const n = r.lado;
    /*
     * **Lo que la capa no cruza tal cual, y lo que tiene delante**: el relieve
     * más alto que la altura crítica `h_c` no lo cruza sin cambiar lo que le
     * llega: por encima, lo cruza en crítico y manda aguas arriba un resalto
     * que la engorda, y si pasa de `E = H + U²/2g'` no lo sube y lo rodea
     * (Pratt y Whitehead, sec. 1.6; por debajo, «a subcritical steady state
     * with a dip in the upper surface»). Lo que queda delante a lo largo del
     * viento y a sus lados, sin él detrás, es la capa amontonada o la que lo
     * rodea, y no una onda: la capa somera subcrítica responde alrededor del
     * obstáculo, y la onda quieta solo a sotavento. Hasta dónde llega delante
     * y a los lados: la semianchura del macizo, `RADIO_DE_LA_CUMBRE`, estirada
     * por `1/√(1 − F²)` (`(1 − F²)·∂²/∂x² + ∂²/∂y²`); con `F` de uno o más,
     * toda la rejilla. Detrás, `RADIO_DE_LA_CUMBRE`. Ver «El bloqueo de la
     * capa de abajo» arriba.
     */
    const viento = Math.hypot(obra.u, obra.v);
    const capa = obra.capa;
    const delante = obra.barlovento;
    if (capa && delante && viento > 0) {
      const ex = obra.u / viento;
      const ez = obra.v / viento;
      const radio = Math.max(1, Math.round(RADIO_DE_LA_CUMBRE / r.paso));
      const estira = 1 - capa.froude * capa.froude;
      const alcance = estira > 0 ? Math.min(n, Math.round(radio / Math.sqrt(estira))) : n;
      // Lo más alto delante, de aquí a `alcance`, y a los lados, hasta `deLado`; y detrás, por la línea del viento.
      const masDelante = this.etaRe;
      const masDetras = this.etaIm;
      const tmp = this.bufRe;
      const lado = this.bufIm;
      maximoPorElViento(obra.suelo, n, ex, ez, alcance, masDelante, tmp);
      for (let q = 0; q < this.celdas; q++) masDelante[q] = Math.max(masDelante[q]!, obra.suelo[q]!);
      /*
       * A los lados, la semianchura estirada por `1/√(1 − F²)`: es lo que
       * llega de lado la respuesta de la capa somera subcrítica, la de
       * Prandtl y Glauert, y cerca de crítico la región de fuera de Esler,
       * Rump y Johnson (2007, p. 214), «the cross-stream scale on which the
       * leading-order free-surface height and streamwise velocity vary», a
       * `|y| ~ ε^{−1/2}`. Con treinta nudos, `F` = 0,97, unos 64 km.
       */
      const deLado = estira > 0 ? Math.min(n, Math.round(radio / Math.sqrt(estira))) : n;
      maximoPorElViento(masDelante, n, -ez, ex, deLado, lado, tmp);
      maximoPorElViento(masDelante, n, ez, -ex, deLado, masDetras, tmp);
      for (let q = 0; q < this.celdas; q++) masDelante[q] = Math.max(masDelante[q]!, lado[q]!, masDetras[q]!);
      maximoPorElViento(obra.suelo, n, -ex, -ez, radio, masDetras, tmp);
      for (let q = 0; q < this.celdas; q++) {
        const aqui = obra.suelo[q]!;
        /*
         * Algo más alto que aquí que la capa no cruza tal cual: delante, la
         * capa amontonada; detrás, sotavento. Y **sotavento de lo que manda**:
         * solo si lo de detrás es por lo menos tan alto como lo de delante. Una
         * punta de costa de cuarenta metros detrás no hace una onda de cien
         * delante de un macizo de mil quinientos: lo que sube ahí es la capa
         * amontonada contra el macizo. La cota sigue siendo la de una
         * dimensión, la más baja: con la de tres, lo que se tapa delante de la
         * isla empezaría un kilómetro más cerca de ella.
         */
        const cota = Math.max(capa.critica, aqui);
        const detras = masDetras[q]! > cota && masDetras[q]! >= masDelante[q]!;
        delante[q] = aqui < capa.llega && masDelante[q]! > cota && !detras ? 1 : 0;
      }
      mediaAlrededor(delante, this.bufIm, n, 1);
    }
  }

  /**
   * **El salto hidráulico de la capa de abajo**: en cada nudo, la cresta más
   * alta a barlovento por la línea del viento, hasta `RADIO_DE_LA_CUMBRE`; si
   * la capa la cruza en crítico (`saltoHidraulico`, solo donde el diagrama de
   * tres dimensiones pone salto), baja supercrítica, y el salto se queda donde
   * su conjugada deja de llegar a la capa de lejos: detrás del último nudo de
   * la lámina, por la línea del viento. Desde ahí sacude lo que dice
   * `sacudeElSalto` a lo largo del salto, de cuatro a seis veces la capa de
   * después. Lo más fuerte, para el banco. Ver «El bloqueo de la capa de
   * abajo» arriba.
   */
  private buscarElSalto(obra: NonNullable<OndasDeMontana["obra"]>): void {
    this.capa = obra.capa;
    this.saltoMasFuerte = { froude: 0, alto: 0, conjugada: 0, cresta: 0, x: 0, z: 0, sacude: 0, largo: 0 };
    const capa = obra.capa;
    const inv = obra.inv;
    const sacude = obra.salto;
    const viento = Math.hypot(obra.u, obra.v);
    if (!capa || !inv || !sacude || !(viento > 0)) return;
    sacude.fill(0);
    const r = this.rejilla;
    const n = r.lado;
    const ex = obra.u / viento;
    const ez = obra.v / viento;
    const radio = Math.max(1, Math.round(RADIO_DE_LA_CUMBRE / r.paso));
    // Lo que sacudiría el salto detrás de cada nudo de la lámina, y lo largo que es; cero fuera de ella.
    const sigma = this.bufRe;
    const largo = this.bufIm;
    sigma.fill(0);
    largo.fill(0);
    let mas = this.saltoMasFuerte;
    // Solo cerca de lo que sube por encima de donde salta: lo demás no tiene paso que cruzar en crítico.
    const caja = cajaDe(obra.suelo, n, capa.saltaDesde, radio);
    for (let j = caja.j0; j <= caja.j1; j++)
      for (let i = caja.i0; i <= caja.i1; i++) {
        const aqui = obra.suelo[j * n + i]!;
        let cresta = 0;
        for (let k = 1; k <= radio; k++) {
          const a = Math.round(i - ex * k);
          const b = Math.round(j - ez * k);
          if (a >= 0 && b >= 0 && a < n && b < n) cresta = Math.max(cresta, obra.suelo[b * n + a]!);
        }
        const s = saltoHidraulico(capa, cresta, aqui);
        // Supercrítica todavía: su conjugada llega a la capa de lejos y el salto no la ha alcanzado.
        if (!s || s.conjugada < inv.base - aqui) continue;
        const fuerza = sacudeElSalto(s);
        sigma[j * n + i] = fuerza.sigma;
        largo[j * n + i] = fuerza.largo;
        // Lo fuerte de un salto es lo que sube la capa en él, de la lámina a su conjugada.
        if (s.conjugada - s.alto > mas.conjugada - mas.alto)
          mas = {
            froude: s.froude,
            alto: s.alto,
            conjugada: s.conjugada,
            cresta,
            x: obra.x + (i - n / 2) * r.paso,
            z: obra.z + (j - n / 2) * r.paso,
            sacude: fuerza.sigma,
            largo: fuerza.largo,
          };
      }
    /*
     * **Dónde está el salto**: detrás del último nudo de la lámina por la línea
     * del viento, donde el siguiente ya no es supercrítico, y a lo largo del
     * salto desde ahí. Si dos se pisan, el más fuerte.
     */
    for (let j = caja.j0; j <= caja.j1; j++)
      for (let i = caja.i0; i <= caja.i1; i++) {
        const q = j * n + i;
        if (!(largo[q]! > 0) || !(sigma[q]! > 0)) continue;
        const a = Math.round(i + ex);
        const b = Math.round(j + ez);
        if (a >= 0 && b >= 0 && a < n && b < n && largo[b * n + a]! > 0) continue;
        const pasos = Math.max(1, Math.round(largo[q]! / r.paso));
        for (let k = 1; k <= pasos; k++) {
          const c = Math.round(i + ex * k);
          const d = Math.round(j + ez * k);
          if (!(c >= 0 && d >= 0 && c < n && d < n)) break;
          const t = d * n + c;
          // Por debajo de la base de la inversión: donde el suelo llega a ella, no hay capa que salte.
          if (obra.suelo[t]! >= inv.base) break;
          if (sigma[q]! > sacude[t]!) sacude[t] = sigma[q]!;
        }
      }
    this.saltoMasFuerte = mas;
  }
}

/**
 * **Lo de cada número de onda de la onda de la inversión**, para no rehacerlo
 * en cada nivel: el relieve de abajo y su espectro, los coeficientes de cada
 * capa —`η = A·e^{K·z} + B·e^{−K·z}` en la de abajo, `A·e^{q·ζ} + B·e^{−q·ζ}`
 * en la inversión y `T·e^{p·ζ}` encima—, y lo que va subiendo nivel a nivel.
 */
interface Atrapadas {
  readonly hlRe: Float64Array;
  readonly hlIm: Float64Array;
  readonly a1Re: Float64Array;
  readonly a1Im: Float64Array;
  readonly b1Re: Float64Array;
  readonly b1Im: Float64Array;
  readonly aiRe: Float64Array;
  readonly aiIm: Float64Array;
  readonly biRe: Float64Array;
  readonly biIm: Float64Array;
  readonly qRe: Float64Array;
  readonly qIm: Float64Array;
  readonly tRe: Float64Array;
  readonly tIm: Float64Array;
  readonly pRe: Float64Array;
  readonly pIm: Float64Array;
  /** `e^{p·Δz}`, el paso de un nivel al siguiente encima de la inversión. */
  readonly ppRe: Float64Array;
  readonly ppIm: Float64Array;
  /** `e^{−K·z}` y `e^{p·(z − techo)}` en el nivel en que va la cuenta. */
  readonly epot: Float64Array;
  readonly ftRe: Float64Array;
  readonly ftIm: Float64Array;
  /** Si el número de onda cuenta: ni el cero, ni Nyquist, ni `σ = 0`. */
  readonly activo: Uint8Array;
}

function nuevasAtrapadas(c: number): Atrapadas {
  const f = (): Float64Array => new Float64Array(c);
  return {
    hlRe: f(),
    hlIm: f(),
    a1Re: f(),
    a1Im: f(),
    b1Re: f(),
    b1Im: f(),
    aiRe: f(),
    aiIm: f(),
    biRe: f(),
    biIm: f(),
    qRe: f(),
    qIm: f(),
    tRe: f(),
    tIm: f(),
    pRe: f(),
    pIm: f(),
    ppRe: f(),
    ppIm: f(),
    epot: f(),
    ftRe: f(),
    ftIm: f(),
    activo: new Uint8Array(c),
  };
}

/**
 * **Lo más alto de `suelo` por la línea `(ex, ez)`**, de uno a `pasos` nudos
 * de cada nudo, en `a`; fuera de la rejilla, cero. Por duplicación: con
 * ventanas de 1, 2, 4… nudos, `log₂(pasos)` pasadas por la rejilla en vez de
 * `pasos`, y la ventana que falta, con dos que se solapan.
 */
function maximoPorElViento(
  suelo: ArrayLike<number>,
  n: number,
  ex: number,
  ez: number,
  pasos: number,
  a: Float64Array,
  tmp: Float64Array,
): void {
  const en = (de: ArrayLike<number>, i: number, j: number, m: number): number => {
    const x = Math.round(i + ex * m);
    const z = Math.round(j + ez * m);
    return x >= 0 && z >= 0 && x < n && z < n ? de[z * n + x]! : 0;
  };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[j * n + i] = en(suelo, i, j, 1);
  let ancho = 1;
  while (ancho * 2 <= pasos) {
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) tmp[j * n + i] = Math.max(a[j * n + i]!, en(a, i, j, ancho));
    a.set(tmp);
    ancho *= 2;
  }
  if (ancho < pasos) {
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) tmp[j * n + i] = Math.max(a[j * n + i]!, en(a, i, j, pasos - ancho));
    a.set(tmp);
  }
}

/**
 * **La caja de nudos donde el suelo pasa de `cota`**, ensanchada `radio`
 * nudos por cada lado y dentro de la rejilla; vacía (`i0 > i1`) si no pasa en
 * ninguno.
 */
function cajaDe(suelo: Float32Array, n: number, cota: number, radio: number): { i0: number; i1: number; j0: number; j1: number } {
  let i0 = n;
  let i1 = -1;
  let j0 = n;
  let j1 = -1;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++)
      if (suelo[j * n + i]! >= cota) {
        if (i < i0) i0 = i;
        if (i > i1) i1 = i;
        if (j < j0) j0 = j;
        if (j > j1) j1 = j;
      }
  if (i1 < 0) return { i0: 0, i1: -1, j0: 0, j1: -1 };
  return { i0: Math.max(0, i0 - radio), i1: Math.min(n - 1, i1 + radio), j0: Math.max(0, j0 - radio), j1: Math.min(n - 1, j1 + radio) };
}

/** Lo que vale una rejilla `n × n` en el punto `(gx, gz)` de nudos, dentro. */
function bilineal(a: Float32Array, n: number, gx: number, gz: number): number {
  const i0 = Math.min(Math.floor(gx), n - 2);
  const j0 = Math.min(Math.floor(gz), n - 2);
  const tx = gx - i0;
  const tz = gz - j0;
  const q = j0 * n + i0;
  const a0 = a[q]! + (a[q + 1]! - a[q]!) * tx;
  const a1 = a[q + n]! + (a[q + n + 1]! - a[q + n]!) * tx;
  return a0 + (a1 - a0) * tz;
}

/** Lo mismo, con números dobles. */
function bilineal64(a: Float64Array, n: number, gx: number, gz: number): number {
  const i0 = Math.min(Math.floor(gx), n - 2);
  const j0 = Math.min(Math.floor(gz), n - 2);
  const tx = gx - i0;
  const tz = gz - j0;
  const q = j0 * n + i0;
  const a0 = a[q]! + (a[q + 1]! - a[q]!) * tx;
  const a1 = a[q + n]! + (a[q + n + 1]! - a[q + n]!) * tx;
  return a0 + (a1 - a0) * tz;
}

"""
El UH-1H, el Huey de Bell, modelado en Blender (#199).

El JAZ 45 Chahã de la flota, de la clase del UH-1H de la Fuerza Aérea
Paraguaya, y la otra cabina del juego, la de relojes: el aparato por fuera
(enmienda H288 del ADR 0026), su cabina por dentro (enmienda H294), con los
relojes que el juego enciende, y la librea de la casa (enmienda H300; ver «La
librea», abajo). Ver `src/flight/uh-1h.ts`, que es su ficha de vuelo, y «La
cabina por dentro», abajo.

**Lo que lo hace un Huey y no otro helicóptero**, y por eso es lo que más
cuidado lleva:

- **el rotor de dos palas, anchas y rectas**, con **la barra estabilizadora**
  de Bell cruzada debajo, en ángulo recto con ellas y con sus dos pesas en las
  puntas;
- el mástil alto, con el plato oscilante a la vista sobre el lomo;
- la cabina de morro redondo y mucho cristal, con las dos ventanas del suelo
  bajo los pies de los pilotos;
- **la puerta corredera grande** a cada costado, con sus dos ventanillas, y el
  panel estrecho con bisagras delante de ella;
- el lomo del motor y la transmisión, más estrecho que la cabina, que acaba en
  el escape;
- el botalón de cola largo y fino, con el estabilizador cruzado a media cola,
  la aleta en flecha y **el rotor de cola de dos palas a la izquierda**;
- y **los patines**: dos tubos con dos travesaños en arco, sin ruedas.

**De dónde salen las medidas.** De las cotas de Bell en el CR-3144 (Heffley y
otros, NASA, 1979; NTRS 19800002851), la tabla V-1 de la p. 214 y el plano de
tres vistas de la p. 215 (figura V-1, «UH-1H General Arrangement»), con lo que
añade el TM-73254 (Talbot y Corliss, NASA, 1977), tabla 2 de la p. 16. Las
páginas son las impresas; en el PDF del CR son catorce más y en el del TM,
siete. Lo que no trae ninguna tabla —el perfil del fuselaje, la planta, dónde
van las puertas y las ventanas, los travesaños de los patines— se ha medido en
el plano, que lleva acotadas la estación del morro (FS −7,60), la del mástil
(FS 133,048) y la del rotor de cola (FS 479,398): **la escala sale de esas
estaciones**, 2,485 píxeles por pulgada a 300 ppp, la misma a lo alto y a lo
largo, y el suelo es la WL −15 de los patines.

Las cotas del plano no casan del todo entre sí: con esa escala el buje cae en
la WL 137 —la tabla dice 136,5— pero el rotor de cola sale nueve pulgadas más
bajo que la WL 137,6 de la tabla, y la etiqueta «WL 141,744» de la punta de la
pala no cuadra con ninguna escala. **Cuando chocan, manda la tabla**, que es
la que usa el modelo de vuelo: el rotor de cola va en su WL 137,6 y la aleta se
estira hasta él.

**Y el rotor se entrega parado y recto**, que es el contrato con el rotor del
juego (`src/world/rotor-del-helicoptero.ts`), el mismo que el del Super Puma:

- `rotor-principal`: el vacío que gira, en el buje, con el mástil en su Z
  local. Cuelgan de él `rotor-principal-pala-1` y `-2` con sus puntas
  `…-punta`, y la cabeza, `rotor-principal-buje`, **con la barra
  estabilizadora**: gira con el rotor pero no es una pala, así que no cae ni
  se funde en el disco.
- `rotor-de-cola`: lo mismo, con `rotor-de-cola-pala-1` y `-2` y
  `rotor-de-cola-buje`.

Parado, el rotor principal deja las palas a los costados: el juego mide lo
ancho del modelo para ponerlo a escala, y así lo ancho es el diámetro.

    blender --background --python modelos/jaz-uh-1h.py

Origen: el centro de gravedad del peso nominal, FS 137 y WL 57,5, el mismo que
el de la ficha de vuelo. El suelo queda 1,84 m por debajo.
"""

import math
import os
import sys

import bpy
import bmesh
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import (  # noqa: E402
    COLORES, _bm_a_objeto, _caja_en, _cano_en, _que_se_mueve, _visera,
    asiento_de_una_pieza, boton, caja, exportar, juntar_por_material, limpiar,
    reloj, se_busca_por_nombre, solido, tornillos,
)
from exterior import (  # noqa: E402
    Piel, _malla_en_escena, _orientar, _tubo, banda, centro_de_gravedad,
    contorno, curva, de_ala, dentro_de, espejo, estacion, liso, paneles,
    paneles_zy, simetricos, superficie, torno, varillas,
)

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, "public", "assets", "aeronaves", "uh-1h.glb")
# La letra de la carta, ya en el paquete con su licencia (OFL; ver
# CREDITOS.md): es la de la matrícula del botalón, como la de «RESCATE» en el
# Kirikiri'i.
LETRA = os.path.join(RAIZ, "src", "assets", "letras",
                     "BarlowCondensed-SemiBold.woff2")

# ── Las medidas ───────────────────────────────────────────────────────────
#
# Bell da todo en pulgadas, en estaciones del fuselaje (FS, hacia atrás desde
# delante del morro), líneas de agua (WL, hacia arriba) y líneas de costado
# (BL, positivas a la derecha). Aquí se escribe en esas mismas cotas, que son
# las que se leen en el plano, y se pasan a metros desde el centro de gravedad.
PULGADA = 0.0254
CG_FS, CG_WL = 137.0, 57.5


def fs(x):
    """La estación `x`, en metros hacia la cola desde el centro de gravedad."""
    return (x - CG_FS) * PULGADA


def wl(y):
    """La línea de agua `y`, en metros por encima del centro de gravedad."""
    return (y - CG_WL) * PULGADA


def bl(x):
    """La línea de costado `x`, en metros a la derecha del eje."""
    return x * PULGADA


SUELO = wl(-15.0)          # los patines, plano de la p. 215
# El rotor: 48 pies de diámetro, dos palas de 1,75 pies de cuerda y −10,9° de
# torsión (CR-3144, p. 214).
RADIO = 7.32
DIAMETRO = 2 * RADIO
CUERDA = 0.533
TORSION = -10.9
# El buje en FS 133,5 y WL 136,5, con el mástil cinco grados hacia delante
# (CR-3144, p. 214; TM-73254, p. 16).
BUJE = (0.0, wl(136.5), fs(133.5))
MASTIL = math.radians(5.0)
# El rotor de cola: 8,5 pies de diámetro y dos palas de 0,213 m (TM-73254,
# p. 16), en FS 479,4, WL 137,6 y **BL −15,16: a la izquierda** (CR-3144,
# p. 214). La cuerda es la de la ficha de vuelo, con la solidez que publica el
# TM; el CR-3144 da 0,297, que es la del AH-1G (ver la enmienda H286).
RADIO_COLA = 1.295
CUERDA_COLA = 0.213
BUJE_COLA = (bl(-15.16), wl(137.6), fs(479.4))
# Del morro, FS −7,60 (plano), a lo último de la caja del rotor de cola, que en
# la planta del plano acaba en la FS 498.
MORRO_FS, COLA_FS = -7.6, 498.0
LARGO = (COLA_FS - MORRO_FS) * PULGADA

# La matrícula, pintada. **Ningún aparato de la flota la lleva todavía en el
# modelo** —el Kirikiri'i lleva «RESCATE»; los aviones, la firma de la casa—,
# así que va donde la pone la norma en un aerodino: «en el fuselaje a cada
# lado, entre las alas y el grupo de cola», con «por lo menos 30 cm» de alto
# (LAR 45.205, el reglamento regional de la OACI para Sudamérica, en la
# presentación del SRVSOP de 2011). Un helicóptero no tiene alas, y lo que
# tiene entre la cabina y la cola es el botalón, donde iba el H-0429 de la
# Fuerza Aérea, que este aparato ya no lleva porque es de la flota. Es la misma que dicen la placa del cuadro y la
# radio, `MATRICULAS` en `src/flight/matricula.ts`.
MATRICULA = "ZP-CHA"
ALTO_DE_MATRICULA = 0.30

# Los colores que solo lleva este aparato, **con nombre propio para que el
# juego no los repinte**. La chapa no está aquí: va en `casco`, `capo`,
# `detalle` y `cola`, las ranuras de la flota (ver `RANURAS` en
# `src/world/aeronave-modelo.ts`), que el juego pinta con la librea de la
# casa. Aquí queda lo que no es chapa, que sigue su color de máquina.
COLORES.update({
    # Lo que no es chapa pintada: la cabeza del rotor, el plato, el eje de
    # cola, el escape y los patines. Es el oliva oscuro de la H288, que se
    # queda: es el color de la máquina, no el de la librea.
    "oliva-oscuro": (0.20, 0.21, 0.15, 1.0),
    # Las palas, gris oscuro mate; y sus puntas del mismo gris: el aro del disco
    # girando sale del color de las puntas, y no se pone una marca de color que
    # no se ha visto en este aparato.
    "rotor": (0.17, 0.18, 0.18, 1.0),
    "punta-de-rotor": (0.17, 0.18, 0.18, 1.0),
    # El ocre de la casa, el del sol de las colas (`CASA.ocre` en
    # `src/flight/aircraft.ts`, #dd923f): va en el sol del pie de la aleta, como
    # en el Kirikiri'i. Fijo: es el de la marca, no un color de la ficha.
    "ocre": (0.867, 0.573, 0.247, 1.0),
    # Las esferas de su columna de motor que no lleva ningún avión —el doble
    # tacómetro y la EGT—, del negro de las demás: el juego las repinta con su
    # lienzo (`world/relojes-cabina.ts`), y el nombre es lo que las enciende.
    "reloj_rotor": (0.04, 0.05, 0.05, 1.0),
    "reloj_egt": (0.04, 0.05, 0.05, 1.0),
})


# ── El fuselaje ───────────────────────────────────────────────────────────
#
# Medido en el plano: el perfil en la vista de costado y lo ancho en la planta.
# Cada estación es `(FS, medio ancho, techo, panza, altura de lo más ancho, n)`
# en pulgadas; con exponente 3 o más la sección es la caja de esquinas
# redondas de la cabina del Huey, y en el botalón baja hacia la elipse.
def _piel(estaciones, x=0.0, n=2.0):
    return Piel([(fs(a), b * PULGADA, wl(c), wl(d), wl(e), *resto)
                 for a, b, c, d, e, *resto in estaciones], x=x, n=n)


FUSELAJE = _piel([
    (-7.6, 0.0, 31.0, 31.0, 31.0, 2.0),
    (-6.0, 11.0, 37.0, 25.0, 31.0, 2.2),
    (-2.0, 19.0, 42.0, 20.5, 31.0, 2.4),
    (3.0, 25.0, 46.0, 16.5, 31.0, 2.6),
    (11.0, 31.0, 52.0, 12.6, 32.0, 2.8),
    (22.0, 37.0, 62.0, 9.0, 34.0, 3.0),
    (35.0, 41.5, 74.0, 6.5, 36.0, 3.2),
    (45.0, 43.5, 78.0, 5.0, 38.0, 3.4),
    (62.0, 44.5, 79.5, 3.0, 40.0, 3.6),
    (100.0, 45.0, 80.0, 2.5, 40.0, 3.6),
    (178.0, 44.5, 80.0, 2.5, 40.0, 3.6),
    (200.0, 41.0, 80.0, 4.0, 42.0, 3.4),
    (222.0, 34.0, 78.5, 9.5, 45.0, 3.0),
    (242.0, 25.0, 73.0, 17.0, 48.0, 2.8),
    (256.0, 18.5, 67.5, 24.0, 48.0, 2.6),
    (290.0, 16.0, 68.0, 31.5, 51.0, 2.4),
    (360.0, 13.0, 71.5, 45.0, 58.0, 2.3),
    (421.0, 10.5, 76.0, 57.5, 66.0, 2.2),
    (452.0, 8.5, 78.0, 63.0, 70.0, 2.2),
    (464.0, 6.0, 78.0, 68.0, 73.0, 2.2),
    (470.0, 0.0, 74.0, 74.0, 74.0, 2.0),
])

# El lomo: el capó del motor y de la transmisión, encima del techo y más
# estrecho que la cabina, del frente del mástil hasta el escape.
LOMO = _piel([
    (98.0, 0.0, 79.0, 79.0, 79.0),
    (104.0, 17.0, 85.0, 76.0, 80.0),
    (116.0, 23.0, 90.5, 76.0, 81.0),
    (134.0, 25.0, 93.5, 76.0, 82.0),
    (210.0, 25.0, 95.0, 76.0, 82.0),
    (240.0, 24.0, 95.0, 72.0, 82.0),
    (256.0, 20.0, 92.0, 67.0, 80.0),
    (266.0, 14.0, 87.0, 67.0, 78.0),
    (272.0, 0.0, 80.0, 80.0, 80.0),
], n=3.2)

# La caja de la transmisión de cola, en lo alto de la aleta, alrededor del
# buje del rotor de cola. En la planta del plano es lo último del aparato.
CAJA_DE_COLA = _piel([
    (461.0, 0.0, 136.0, 136.0, 136.0),
    (465.0, 5.0, 142.0, 128.0, 136.0),
    (478.0, 6.5, 144.5, 127.0, 137.0),
    (490.0, 5.0, 142.0, 130.0, 137.0),
    (COLA_FS, 0.0, 137.0, 137.0, 137.0),
], n=2.4)

# La aleta, en flecha: `(WL, borde de ataque, borde de salida, medio grueso)`
# en pulgadas, de abajo arriba. Del plano: el borde de ataque sale del lomo
# del botalón en la FS 421 y sube hasta la caja; abajo tiene unas 40 pulgadas
# de cuerda, que con su alto dan el 1,43 de alargamiento de la tabla V-1.
ALETA = [
    (72.0, 418.0, 463.0, 4.5),
    (85.0, 431.0, 468.0, 4.0),
    (100.0, 446.0, 474.0, 3.6),
    (115.0, 459.0, 480.0, 3.2),
    (130.0, 469.0, 487.0, 3.0),
]


# ── Ayudantes de este guion ───────────────────────────────────────────────
#
# Los mismos que los del Super Puma (`modelos/jaz-super-puma.py`), que no se
# pueden importar de allí: importar aquel guion lo construye y lo exporta.


def malla_de(nombre, bm, material_, angulo=40):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return liso(_malla_en_escena(nombre, bm, [material_]), angulo=angulo)


def colgar(hijos, padre):
    bpy.context.view_layer.update()
    for h in hijos:
        h.parent = padre
        h.matrix_parent_inverse = padre.matrix_world.inverted()


def vacio(nombre, donde, giro=(0.0, 0.0, 0.0)):
    bpy.ops.object.empty_add(location=donde)
    o = bpy.context.object
    o.name = nombre
    o.rotation_euler = giro
    bpy.context.view_layer.update()
    return o


def juntar_en(nombre, objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    o = objs[0]
    o.name = nombre
    o.data.name = f"m-{nombre}"
    return o


def girado(perfil_, nombre, material_, lados=24):
    """Un cuerpo de revolución alrededor de la Y, de pie."""
    o = torno(nombre, perfil_, en=(0, 0, 0), lados=lados, eje="z",
              material_=material_)
    o.data.transform(Matrix.Rotation(math.radians(-90), 4, "X"))
    return o


def pala(nombre, direccion, arriba, sentido, estaciones, material_,
         punta=False):
    """
    Una pala recta en el plano del rotor, con su perfil y su paso: la de
    `jaz-super-puma.py`. `sentido` dice hacia dónde gira por la regla de la
    mano derecha alrededor de `arriba`, y el borde de ataque va delante.
    Cada estación es `(radio, cuerda, espesor, paso en grados)`.
    """
    d = Vector(direccion).normalized()
    w = Vector(arriba).normalized()
    avance = w.cross(d) * sentido
    hacia_atras = -avance
    est = []
    for r, c, t, paso in estaciones:
        th = math.radians(paso)
        cd = hacia_atras * math.cos(th) - w * math.sin(th)
        gd = w * math.cos(th) + hacia_atras * math.sin(th)
        ataque = d * r - cd * (c * 0.25)
        est.append(estacion(ataque, c, t, cd, gd))
    return superficie(nombre, est, material_=material_, curvatura=0.0,
                      puntos=11, simetria=False, punta=punta, angulo=60)


# ── El rotor principal ────────────────────────────────────────────────────


def rotor_principal():
    """
    Dos palas, el buje basculante, la barra estabilizadora y el mástil.

    Gira **al revés que las agujas del reloj visto desde arriba**, como los de
    Bell (`sentido: -1` en `uh-1h.ts`): en la Z local del vacío es un giro
    positivo, y las palas llevan el borde de ataque delante en ese sentido.
    """
    al_buje = (Matrix.Translation(BUJE)
               @ Matrix.Rotation(-MASTIL, 4, "X"))
    arriba = Vector((0, 1, 0))
    piezas = []

    # Las palas: cuerda constante de punta a raíz, que es lo que hace a la del
    # Huey tan ancha y tan recta, un 12 % de espesor (NACA 0012) y los −10,9°
    # de torsión repartidos de la raíz a la punta. Empiezan en la horquilla del
    # buje, con un manguito de metal hasta donde la pala es pala.
    def paso(r):
        return 8.0 + TORSION * (r - 0.8) / (RADIO - 0.8)

    cuerpo = [(0.55, 0.30, 0.20, paso(0.8)), (0.85, CUERDA, 0.13, paso(0.85)),
              (4.0, CUERDA, 0.12, paso(4.0)), (6.95, CUERDA, 0.12, paso(6.95))]
    remate = [(6.95, CUERDA, 0.12, paso(6.95)),
              (RADIO - 0.035, CUERDA, 0.12, paso(RADIO))]
    # A los costados, derecha e izquierda: así lo ancho del modelo parado es el
    # diámetro del rotor.
    direcciones = [(1, 0, 0), (-1, 0, 0)]
    for i, d in enumerate(direcciones, start=1):
        nombre = f"rotor-principal-pala-{i}"
        hoja = pala(nombre, d, arriba, 1, cuerpo, "rotor")
        bm = bmesh.new()
        dv = Vector(d)
        _tubo(bm, dv * 0.16, dv * 0.62, 0.07, 12)
        # Del gris de la pala y no del oliva de la cabeza: con un solo material
        # la pala sale como una sola malla, que es lo que el rotor del juego
        # toma por pala; con dos, el manguito sería otra.
        manguito = malla_de(f"{nombre}-manguito", bm, "rotor")
        hoja = juntar_en(nombre, [hoja, manguito])
        punta = pala(f"{nombre}-punta", d, arriba, 1, remate,
                     "punta-de-rotor", punta=True)
        piezas += [hoja, punta]

    # La cabeza: el yugo con la tuerca del mástil encima, y debajo **la barra
    # estabilizadora**, en ángulo recto con las palas —parada, hacia el morro y
    # la cola—, con sus dos pesas en las puntas y los brazos que la unen al
    # mástil. Mide 2,88 m de punta a punta, medida en la planta y en la vista
    # de frente del plano; va unas diez pulgadas por debajo del plano de las
    # palas, como en la vista de costado.
    cabeza = [girado([(-0.12, 0.0), (-0.12, 0.10), (-0.06, 0.13),
                      (0.10, 0.13), (0.14, 0.08), (0.14, 0.0)],
                     "cabeza-tuerca", "oliva-oscuro", 16)]
    bm = bmesh.new()
    _tubo(bm, (-0.22, 0, 0), (0.22, 0, 0), 0.075, 12)        # el yugo
    _tubo(bm, (0, -0.06, -0.10), (0, -0.06, 0.10), 0.05, 10)  # el perno
    y_barra = -0.25
    _tubo(bm, (0, y_barra, -1.44), (0, y_barra, 1.44), 0.022, 8)
    for s in (-1, 1):
        # Las pesas, como dos puros al final de la barra.
        _tubo(bm, (0, y_barra, s * 1.10), (0, y_barra, s * 1.44), 0.05, 12)
        # Los brazos de la barra al mástil, y las bieletas que suben al
        # cuerno de paso de cada pala.
        _tubo(bm, (0, y_barra, s * 0.30), (0, -0.05, s * 0.06), 0.03, 8)
        _tubo(bm, (s * 0.24, -0.88, s * 0.12), (s * 0.30, -0.02, s * 0.12),
              0.018, 8)
    cabeza.append(malla_de("cabeza-barra", bm, "oliva-oscuro"))
    # El plato oscilante de arriba, el que gira con el rotor.
    cabeza.append(girado([(-0.93, 0.0), (-0.93, 0.25), (-0.88, 0.25),
                          (-0.88, 0.0)], "cabeza-plato", "oliva-oscuro", 24))
    # El mástil, desde el plato oscilante hasta el yugo.
    bm = bmesh.new()
    _tubo(bm, (0, -1.10, 0), (0, 0.02, 0), 0.085, 16)
    cabeza.append(malla_de("cabeza-mastil", bm, "aluminio"))
    buje = juntar_en("rotor-principal-buje", cabeza)
    piezas.append(buje)

    for p in piezas:
        p.data.transform(al_buje)

    # El vacío: como en el Super Puma, el giro de 175° alrededor de la X deja
    # la −Y local —que el glTF hace Z— en el mástil, cinco grados al morro.
    eje = vacio("rotor-principal", BUJE,
                (math.radians(180) - MASTIL, 0.0, 0.0))
    colgar(piezas, eje)

    # Lo que no gira: el plato oscilante de abajo, con sus dos servos, y el
    # cuello del mástil que asoma del lomo.
    bm = bmesh.new()
    for s in (-1, 1):
        _tubo(bm, (s * 0.22, -0.98, 0.0), (s * 0.22, -1.20, 0.0), 0.03, 8)
    fijo = [malla_de("plato-fijo-servos", bm, "oliva-oscuro"),
            girado([(-1.00, 0.0), (-1.00, 0.26), (-0.94, 0.26),
                    (-0.94, 0.0)], "plato-fijo-disco", "oliva-oscuro", 24),
            # El cuello es carenado, chapa del lomo: del color del casco.
            girado([(-1.38, 0.0), (-1.38, 0.20), (-1.20, 0.17),
                    (-1.06, 0.12), (-1.06, 0.0)], "plato-fijo-cuello",
                   "casco", 24)]
    plato = juntar_en("plato-fijo", fijo)
    plato.data.transform(al_buje)
    return [eje] + piezas + [plato]


def rotor_de_cola():
    """
    Dos palas a la izquierda de la aleta, en su eje que sale de la caja.

    El mismo contrato: el vacío `rotor-de-cola` en el buje con su **Z local**
    en el eje de giro, y una pala de pie. Gira con **la pala de arriba hacia la
    cola**, como el del Super Puma: ninguno de los dos informes dice hacia dónde
    gira el del UH-1H, y se cambia aquí, en el sentido de las palas y en el
    vacío.
    """
    # De pie en el origen y luego tumbado: la Y de construcción pasa a ser la
    # X del aparato, que es el eje del rotor de cola.
    al_buje = (Matrix.Translation(BUJE_COLA)
               @ Matrix.Rotation(math.radians(-90), 4, "Z"))
    arriba = Vector((0, 1, 0))
    piezas = []
    estaciones = [(0.16, 0.12, 0.20, 9.0), (0.30, CUERDA_COLA, 0.12, 8.0),
                  (RADIO_COLA - 0.016, CUERDA_COLA, 0.12, 8.0)]
    for i, d in enumerate([(-1, 0, 0), (1, 0, 0)], start=1):
        piezas.append(pala(f"rotor-de-cola-pala-{i}", d, arriba, 1,
                           estaciones, "rotor", punta=True))
    cabeza = [girado([(-0.08, 0.0), (-0.08, 0.10), (0.04, 0.10),
                      (0.08, 0.06), (0.10, 0.0)], "cola-tapa",
                     "oliva-oscuro", 16)]
    bm = bmesh.new()
    _tubo(bm, (-0.18, 0, 0), (0.18, 0, 0), 0.04, 10)
    cabeza.append(malla_de("cola-yugo", bm, "oliva-oscuro"))
    piezas.append(juntar_en("rotor-de-cola-buje", cabeza))
    for p in piezas:
        p.data.transform(al_buje)
    eje = vacio("rotor-de-cola", BUJE_COLA, (0.0, 0.0, math.radians(90)))
    colgar(piezas, eje)
    return [eje] + piezas


# ── La cola ───────────────────────────────────────────────────────────────


def aleta(nombre, anillos, n=2.6, lados=20):
    """
    La aleta: un pilón de esquinas redondas tendido entre anillos horizontales,
    como la deriva del Super Puma, y a alturas exactas por lo mismo.
    """
    bm = bmesh.new()
    vueltas = []
    for y_, za_, zb_, b_ in anillos:
        y, za, zb, b = wl(y_), fs(za_), fs(zb_), b_ * PULGADA
        a = (zb - za) / 2
        zc = (za + zb) / 2
        vuelta = []
        for i in range(lados):
            t = math.tau * i / lados
            s, c = math.sin(t), math.cos(t)
            x = math.copysign(abs(s) ** (2 / n), s) * b
            z = zc + math.copysign(abs(c) ** (2 / n), c) * a
            vuelta.append(bm.verts.new((x, y, z)))
        vueltas.append(vuelta)
    for va, vb in zip(vueltas, vueltas[1:]):
        for i in range(lados):
            j = (i + 1) % lados
            bm.faces.new((va[i], va[j], vb[j], vb[i]))
    bm.faces.new(list(reversed(vueltas[0])))
    bm.faces.new(vueltas[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # En `cola`, la ranura de la deriva: el verde de la casa, como la del
    # Kirikiri'i. Y a alturas exactas, por si un día lleva el motivo pintado
    # por el juego (`perfilDe` en `src/world/librea.ts`).
    return liso(_malla_en_escena(nombre, bm, ["cola"]), angulo=50)


def en_la_aleta(z, y, lado, fuera=0.0):
    """
    El punto del costado de la aleta a esa altura y esa distancia a lo largo,
    en metros, con su borde de ataque y su borde de salida a esa altura. Es
    `en_la_deriva` del Super Puma: entre dos anillos la piel es la mezcla
    lineal de los dos, así que basta con mezclar sus medidas.
    """
    anillos = [(wl(y_), fs(za), fs(zb), b * PULGADA) for y_, za, zb, b in ALETA]
    for (ya, za, zb, ba), (yb, zc, zd, bb) in zip(anillos, anillos[1:]):
        if y <= yb:
            break
    k = max(0.0, min(1.0, (y - ya) / (yb - ya)))
    ataque = za + (zc - za) * k
    salida = zb + (zd - zb) * k
    b = ba + (bb - ba) * k
    a = (salida - ataque) / 2
    u = min(1.0, abs(z - (ataque + salida) / 2) / a)
    n = 2.6
    x = b * (1 - u ** n) ** (1 / n)
    return Vector((lado * (x + fuera), y, z)), ataque, salida


# ── La librea ──────────────────────────────────────────────────────────────


def rotulo(texto, piel, z_centro, y_centro, alto, lado, fuera=0.010):
    """
    Un rótulo pegado a la piel, el de `jaz-super-puma.py`: letras de verdad,
    llevadas punto a punto al costado. En el derecho el texto avanza hacia el
    morro y en el izquierdo hacia la cola, para que se lea en los dos.
    """
    curva_ = bpy.data.curves.new(f"letras-{texto}", "FONT")
    curva_.body = texto
    try:
        curva_.font = bpy.data.fonts.load(LETRA, check_existing=True)
    except RuntimeError:
        pass  # sin la letra de la carta, la de Blender: que no pare el guion
    curva_.resolution_u = 3
    curva_.align_x = "CENTER"
    obj = bpy.data.objects.new(f"letras-{texto}", curva_)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    plano = obj.evaluated_get(deps).to_mesh()
    bm = bmesh.new()
    bm.from_mesh(plano)
    obj.evaluated_get(deps).to_mesh_clear()
    bpy.data.objects.remove(obj)
    ys = [v.co.y for v in bm.verts]
    y0, y1 = min(ys), max(ys)
    escala = alto / (y1 - y0)
    # En tiras, para que siga la curva del botalón sin meterse por dentro.
    for k in range(1, 8):
        y = y0 + (y1 - y0) * k / 8
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
                               plane_co=(0, y, 0), plane_no=(0, 1, 0))
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    ym = (y0 + y1) / 2
    for v in bm.verts:
        z = z_centro - lado * v.co.x * escala
        y = y_centro + (v.co.y - ym) * escala
        v.co = piel.en(z, y, lado, fuera)
    _orientar(bm, piel)
    return bm


def raya(z):
    """
    La altura de la raya verde, que es la que manda en la librea del costado,
    como en el Kirikiri'i (`raya` en `jaz-super-puma.py`).

    Va recta por la cabina a la altura del suelo de dentro, la WL 12, un dedo
    por encima; detrás de la puerta corredera sube con la panza hacia el
    botalón, y por el botalón, algo por debajo de la mitad, hasta que al final
    se levanta al pie del borde de ataque de la aleta: la línea que lleva el
    ojo del morro a la cola. Arranca detrás de las ventanas del suelo, que
    bajan hasta la WL 14.
    """
    return _RAYA(z)


_RAYA = curva([fs(x) for x in (26.0, 178.0, 210.0, 242.0, 256.0, 290.0,
                               360.0, 400.0, 420.0)],
              [wl(y) for y in (13.0, 13.0, 19.0, 33.0, 39.0, 46.0, 55.0,
                               62.0, 71.0)])


def librea(piezas):
    """
    La de la flota, como la del Kirikiri'i: el casco crema, la franja
    terracota en lo bajo de la cabina que sube por el botalón, la raya verde
    encima con un filete de crema entre las dos, la aleta verde con el sol
    ocre naciendo en su pie (ver `sol_de_la_aleta`) y la matrícula en el
    botalón, encima de la raya.

    Van en las ranuras de la flota —`casco`, `capo`, `detalle` y `cola`—, que
    el juego pinta con los colores de la ficha: si la librea de la casa
    cambia, el Chahã cambia con ella.
    """
    # La franja terracota, de bajo la raya hasta la panza: en la cabina es lo
    # bajo del costado, y en el botalón, que es estrecho, su parte de abajo.
    def arriba(z):
        return raya(z) - 0.075

    def abajo(z):
        return FUSELAJE.abajo(z) + 0.004

    piezas.append(banda("franja", FUSELAJE, fs(34.0), fs(420.0), abajo, arriba,
                        fuera=0.010, paso=0.12, filas=4))
    piezas.append(banda("raya", FUSELAJE, fs(26.0), fs(420.0),
                        lambda z: raya(z) - 0.025, lambda z: raya(z) + 0.025,
                        material_="detalle", fuera=0.010, paso=0.12, filas=1))
    piezas.append(matricula())
    piezas += sol_de_la_aleta()


def matricula():
    """
    ZP-CHA en los dos costados del botalón, encima de la raya y en el verde de
    la casa, el de la raya y el de la firma de los aviones. Ver `MATRICULA`.
    """
    bm = bmesh.new()
    zc = fs(300.0)
    yc = wl(58.5)
    for lado in (-1, 1):
        parte = rotulo(MATRICULA, FUSELAJE, zc, yc, ALTO_DE_MATRICULA, lado)
        malla = bpy.data.meshes.new("tmp")
        parte.to_mesh(malla)
        parte.free()
        bm.from_mesh(malla)
        bpy.data.meshes.remove(malla)
    zs = [v.co.z for v in bm.verts]
    print(f"MATRICULA: de la FS {min(zs) / PULGADA + CG_FS:.1f} "
          f"a la {max(zs) / PULGADA + CG_FS:.1f}")
    return liso(_malla_en_escena("matricula", bm, ["detalle"]), angulo=80)


def sol_de_la_aleta():
    """
    El sol que nace en el pie de la aleta, el del Kirikiri'i
    (`sol_de_la_deriva` en `jaz-super-puma.py`): un disco ocre cuyo centro
    queda dentro del botalón, por debajo de su lomo, así que de él solo asoma
    lo que cae en el pie de la aleta. Lo separa del verde un filete del crema
    del casco, que es como la casa despega el ocre del verde (ver
    `librea.ts`).

    **A media cuerda, y no junto al borde de ataque como en el Kirikiri'i**:
    la aleta del Huey va en mucha flecha, y un sol grande con el centro
    delante quedaba rebanado por el borde de ataque en una franja inclinada,
    sin arco que leer. Más pequeño y a media cuerda, asoma sobre el botalón
    el medio sol entero, recortado solo por el borde de salida en la raíz.

    Va por filas de abajo arriba: en cada altura, de dónde a dónde cae el
    disco en la cuerda. Así el arco sale redondo y no en escalera.
    """
    centro_z, centro_y = fs(448.0), wl(72.0)
    radio, filete = 0.508, 0.578
    y_pie = wl(ALETA[0][0])
    # Las alturas de las filas, las mismas para el sol y su filete, y **por
    # ángulos de cada círculo, no a pasos iguales**: así se aprietan arriba,
    # donde el arco se tumba, y la cumbre sale redonda y no en pico. Con lo
    # más alto del sol entre ellas, o entre su última fila y la cumbre queda un
    # hueco sin pintar por el que asoma el verde de la aleta.
    pasos = 18
    alturas = sorted({y for r in (radio, filete) for y in (
        centro_y + r * math.sin(math.pi / 2 * k / pasos)
        for k in range(pasos + 1)) if y >= y_pie})
    salen = []
    for nombre, material_, r0, r1 in (("sol-de-la-aleta", "ocre", None, radio),
                                     ("filete-del-sol", "casco", radio, filete)):
        bm = bmesh.new()
        for lado in (-1, 1):
            filas = []
            for y in alturas:
                if y > centro_y + r1 + 1e-9:
                    continue
                _, ataque, salida = en_la_aleta(centro_z, y, lado)

                def borde(r, signo):
                    d = r * r - (y - centro_y) ** 2
                    return centro_z + signo * math.sqrt(max(d, 0.0))

                ini, fin = max(borde(r1, -1), ataque), min(borde(r1, 1), salida)
                fin = max(fin, ini)
                if r0 is None:
                    tramos = [(ini, fin)]
                else:
                    # El filete es el aro entre los dos radios, a los dos lados
                    # del sol; por encima del sol, los dos trozos se juntan en
                    # el centro. Donde un borde de la aleta se come un trozo,
                    # queda de ancho cero contra ese borde, y no hueco: así las
                    # filas siguen cosidas y no se abre un pico verde.
                    tramos = [(ini, max(ini, min(fin, borde(r0, -1)))),
                              (min(fin, max(ini, borde(r0, 1))), fin)]
                # Doce trozos a lo ancho, **más apretados junto a los bordes**:
                # allí la aleta se curva de golpe, y con trozos iguales la
                # cuerda del último se metía en ella y asomaba el verde.
                filas.append([[bm.verts.new(en_la_aleta(
                    p + (q - p) * (1 - math.cos(math.pi * j / 12)) / 2, y,
                    lado, 0.012)[0]) for j in range(13)] for p, q in tramos])
            for a, b in zip(filas, filas[1:]):
                for fa, fb in zip(a, b):
                    for j in range(12):
                        bm.faces.new((fa[j], fa[j + 1], fb[j + 1], fb[j]))
        # Los puntos repetidos, uno —la cumbre del sol, donde la fila es un
        # punto, y donde se tocan los dos trozos del filete—, para que la
        # cumbre tenga una sola normal y no salga una muesca oscura; y las
        # caras de ancho cero, fuera: solo estaban para coser las filas.
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_area() < 1e-8],
                         context="FACES_ONLY")
        for v in [v for v in bm.verts if not v.link_faces]:
            bm.verts.remove(v)
        bm.normal_update()
        for f in bm.faces:
            c = f.calc_center_median()
            if f.normal.x * c.x < 0:
                f.normal_flip()
        salen.append(liso(_malla_en_escena(nombre, bm, [material_]),
                          angulo=80))
    return salen


# ── Los cristales y las puertas ───────────────────────────────────────────


def cristales(piezas):
    """
    El parabrisas, las ventanas del suelo y las de las puertas, opacos como en
    el resto de la flota. Medidos en la vista de costado del plano, en
    pulgadas: `(FS, WL)` de cada esquina.
    """
    def zy(cuadro):
        return [(fs(a), wl(b)) for a, b in cuadro]

    def t(a, b):
        return math.degrees(FUSELAJE.t_de_y(fs(a), wl(b), 1))

    # El parabrisas: dos paneles grandes, del lomo de la nariz al techo, con el
    # montante en medio, que por los costados bajan hasta la WL 46 y acaban en
    # el poste de la puerta de los pilotos. En la vista de costado del plano es
    # todo lo que hay entre la nariz y la puerta por encima de esa línea.
    piezas.append(paneles("parabrisas", FUSELAJE, simetricos([
        [(fs(6.0), 2.5), (fs(37.5), 2.5), (fs(37.5), t(37.5, 46.0)),
         (fs(6.0), t(6.0, 46.0))],
    ]), fuera=0.010, div=8))
    # Las ventanas de los pies, en la barbilla, que en la vista de frente son
    # los dos ojos de abajo del Huey.
    piezas.append(paneles_zy("ventanas-del-suelo", FUSELAJE, [
        zy([(-2.0, 30.0), (22.0, 30.0), (24.0, 14.0), (2.0, 19.0)]),
    ], fuera=0.010, div=6))
    piezas.append(paneles_zy("ventanillas", FUSELAJE, [
        # La de la puerta de los pilotos, grande, y la de su parte baja.
        zy([(42.0, 40.0), (65.0, 40.0), (65.0, 71.0), (42.0, 71.0)]),
        zy([(42.0, 16.0), (65.0, 16.0), (65.0, 34.0), (42.0, 34.0)]),
        # La del panel con bisagras, estrecha y alta.
        zy([(82.0, 40.0), (96.0, 40.0), (96.0, 66.0), (82.0, 66.0)]),
        # Las dos de la puerta corredera.
        zy([(106.0, 40.0), (134.0, 40.0), (134.0, 64.0), (106.0, 64.0)]),
        zy([(144.0, 40.0), (170.0, 40.0), (170.0, 64.0), (144.0, 64.0)]),
    ], fuera=0.010, div=4))
    # Las juntas: la puerta de los pilotos, el panel con bisagras y la puerta
    # corredera, con su carril arriba y abajo. Una raya oscura, no otro color.
    for nombre, a, b, abajo, arriba_ in (
            ("puerta-de-pilotos", 38.0, 70.0, 12.0, 76.0),
            ("panel-con-bisagras", 77.5, 99.0, 8.0, 74.0),
            ("puerta-corredera", 100.0, 178.0, 8.0, 74.0)):
        zc, yc = fs((a + b) / 2), wl((abajo + arriba_) / 2)
        piezas.append(contorno(f"junta-{nombre}", FUSELAJE, zc, yc,
                               (arriba_ - abajo) * PULGADA,
                               (b - a) * PULGADA, radio=0.05, grueso=0.018,
                               fuera=0.011))
    tramos = []
    for lado in (-1, 1):
        for y_ in (75.5, 6.5):
            a = FUSELAJE.en(fs(100.0), wl(y_), lado, 0.03)
            b = FUSELAJE.en(fs(214.0), wl(y_), lado, 0.03)
            tramos.append((tuple(a), tuple(b), 0.014))
    piezas.append(varillas("carriles-de-puerta", tramos, material_="gris",
                           lados=6))


# ── Los patines ───────────────────────────────────────────────────────────


def patines():
    """
    Dos tubos a 51 pulgadas del eje, con la punta de delante doblada hacia
    arriba, y dos travesaños en arco, en la FS 75 y la FS 170, que suben a la
    panza. Del plano: la parte que apoya va de la FS 50 a la FS 188, como en la
    ficha de vuelo (`ruedas` en `uh-1h.ts`).
    """
    r = 0.045
    y0 = SUELO + r
    x = bl(51.0)
    # El tubo: la punta de delante sube en curva, la de atrás apenas.
    perfil_ = [(32.0, -2.0), (36.0, -8.5), (42.0, -12.5), (50.0, -14.0),
               (188.0, -14.0), (194.0, -13.0)]
    tramos = []
    for (a, b), (c, d) in zip(perfil_, perfil_[1:]):
        tramos.append(((x, wl(b) - wl(-14.0) + y0, fs(a)),
                       (x, wl(d) - wl(-14.0) + y0, fs(c)), r))
    # Los travesaños: del tubo suben hacia dentro en arco hasta la panza.
    arco = [(51.0, -13.0), (49.0, -7.0), (45.0, -2.0), (38.0, 1.5),
            (24.0, 3.0)]
    for est in (75.0, 170.0):
        for (a, b), (c, d) in zip(arco, arco[1:]):
            tramos.append(((bl(a), wl(b), fs(est)), (bl(c), wl(d), fs(est)),
                           0.038))
        tramos.append(((bl(24.0), wl(3.0), fs(est)),
                       (bl(-24.0), wl(3.0), fs(est)), 0.038))
    # Los travesaños del otro costado salen con la simetría; el tramo de en
    # medio, cruzado, queda doble y no importa.
    return varillas("patines", tramos, material_="oliva-oscuro", lados=10,
                    simetria=True)


# ── La cabina por dentro ──────────────────────────────────────────────────
#
# **Sin ella, desde el asiento no había nada** (enmienda H292): la piel y el
# cristal solo se pintan por fuera (`material` en `comun.py`), así que la vista
# de cabina era el mundo a pantalla entera, sin cuadro, sin velocidad, sin
# altura ni actitud. Va aquí y no en `cabina` de `comun.py`: la clase
# «helicóptero» de allí es la del Super Puma, de pantallas, y tocarla movería
# su `.glb`. Se usan sus piezas —el reloj, el asiento, la visera, el botón y
# el mando que se mueve— con los nombres que el juego busca.
#
# **La disposición** es la de un UH-1H: el comandante a la derecha, el
# copiloto a la izquierda; un solo panel de lado a lado, bajo, con los seis de
# vuelo del comandante delante de él y la columna de motor en el centro —el
# doble tacómetro arriba, y debajo el par, la EGT, el N1 y el depósito—; la
# consola central, larga, entre los dos asientos y con las radios; y los
# mandos de cada puesto, el colectivo a la izquierda del asiento, el cíclico
# entre las rodillas y los pedales. Delante de los pedales, **las ventanas del
# suelo**, por donde se ve el helipuerto al posarse. Que el comandante va a la
# derecha lo dice el manual de vuelo del UH-1H de DCS (Belsimtek, apartado 2),
# el mismo que dio las marcas de los relojes en la H290. **El sitio exacto de
# cada reloj está por verificar** con el TM 55-1520-210-10, que no se ha
# encontrado entero en abierto: los seis de vuelo van en el orden del cuadro
# plano, y la columna de motor, entre los dos asientos y en el orden de su
# columna plana.
#
# **Las medidas, del plano de Bell** (CR-3144, figura V-1, p. 215), que no
# dibuja asientos: el comandante se sienta junto a la puerta de los pilotos,
# que va de la FS 38 a la 70, con el respaldo en su poste de atrás y los ojos
# a media ventanilla, en la FS 55; el parabrisas acaba por los costados en la
# FS 37,5 y por abajo en la WL 46, y las ventanas del suelo van de la FS −2 a
# la 24 entre las WL 14 y 30. El suelo de dentro, en la WL 12, unas pulgadas
# por encima de la panza (WL 2,5 a 5 en la cabina). El resto —la altura de los
# ojos sobre el cojín, el panel a un brazo— es el de todas las cabinas del
# juego (`cabina` y `asiento_de_una_pieza` en `comun.py`).
OJO_FS = 55.0
PILOTO_BL = 18.0                 # el comandante, a la derecha; el copiloto, en −18
Y_SUELO = wl(12.0)
# El ojo, de 76 cm sobre el cojín, que es el de las demás cabinas: el juego lo
# pone diez centímetros sobre el respaldo y ocho por delante del centro del
# asiento (`ojoDePiloto`).
OJO_Y = wl(61.0)
Y_RESPALDO = OJO_Y - 0.10
# El canto de delante del cojín: el ojo va 14,5 cm por detrás de él.
OJOS_Z = fs(OJO_FS) - 0.145
ATRAS_FS = 74.0                  # detrás de los respaldos: la cabina de carga
# La cara del panel, a un brazo de los ojos: ver `cabina_por_dentro`.
PANEL_FS = (OJOS_Z - 0.58) / PULGADA + CG_FS
DENTRO = 0.03                    # lo que se separa el forro de la piel

# Las ventanas que se ven desde dentro, las mismas de `cristales`: lo que no
# se forra es ventana.
PARABRISAS_FS = (6.0, 37.5)
PARABRISAS_WL = 46.0
POSTE_DEL_MEDIO = 2.5            # grados a cada lado del lomo
VENTANA_DEL_SUELO = [(-2.0, 30.0), (22.0, 30.0), (24.0, 14.0), (2.0, 19.0)]
VENTANAS_DE_LA_PUERTA = [(42.0, 65.0, 40.0, 71.0), (42.0, 65.0, 16.0, 34.0)]


def hueco(z, y):
    """Medio ancho de la cabina por dentro a esa altura: la piel, menos el forro."""
    return FUSELAJE.en(z, y, 1).x - DENTRO


def _en_cuadrilatero(p, cuadro):
    """Si el punto `(FS, WL)` cae dentro del cuadrilátero, convexo."""
    signo = 0
    for (ax, ay), (bx, by) in zip(cuadro, cuadro[1:] + cuadro[:1]):
        c = (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax)
        if abs(c) < 1e-9:
            continue
        s = 1 if c > 0 else -1
        if signo and s != signo:
            return False
        signo = s
    return True


def _es_ventana(f, w, t):
    """
    Si el punto de la piel en la estación `f` y la línea de agua `w`, al
    ángulo `t` desde el lomo (radianes, con signo), cae en una ventana.
    """
    a = abs(math.degrees(t))
    if PARABRISAS_FS[0] < f < PARABRISAS_FS[1]:
        borde = math.degrees(abs(FUSELAJE.t_de_y(fs(f), wl(PARABRISAS_WL), 1)))
        if POSTE_DEL_MEDIO < a < borde:
            return True
    if a > 30 and _en_cuadrilatero((f, w), VENTANA_DEL_SUELO):
        return True
    return any(f0 < f < f1 and w0 < w < w1 and 40 < a < 150
               for f0, f1, w0, w1 in VENTANAS_DE_LA_PUERTA)


def forros():
    """
    El forro de dentro, una sola malla: del morro al mamparo de detrás de los
    asientos y todo alrededor, **con el hueco de cada ventana**.

    Las filas van a lo largo y los ángulos alrededor; a los ángulos fijos se
    les añaden los de los cantos de las ventanas en cada estación, para que
    los huecos salgan con su borde y no a dientes de sierra.
    """
    cortes = [PARABRISAS_FS[0], PARABRISAS_FS[1], -2.0, 2.0, 22.0, 24.0,
              42.0, 65.0]
    # Desde la punta del morro: con el forro empezando un poco más atrás, por
    # encima de la visera se veía el cielo por un agujero en la nariz.
    f0 = MORRO_FS + 0.05
    n = int((ATRAS_FS - f0) / 2.0)
    filas_fs = sorted({round(f0 + (ATRAS_FS - f0) * k / n, 3) for k in
                       range(n + 1)} | set(cortes))
    bm = bmesh.new()
    capucha = bmesh.new()
    for lado in (-1, 1):
        filas = []
        for f in filas_fs:
            z = fs(f)
            ts = {math.pi * k / 40 for k in range(41)}
            ts.add(math.radians(POSTE_DEL_MEDIO))
            for w in (PARABRISAS_WL, 71.0, 40.0, 34.0, 30.0, 19.0, 16.0, 14.0):
                ts.add(abs(FUSELAJE.t_de_y(z, wl(w), 1)))
            ts = sorted(ts)
            filas.append((f, [(t, FUSELAJE.punto(z, lado * t, -DENTRO))
                              for t in ts]))
        # Cada fila tiene los mismos ángulos fijos más los de sus cantos: se
        # emparejan por su orden, que es el mismo en todas.
        for (fa, a), (fb, b) in zip(filas, filas[1:]):
            for i in range(min(len(a), len(b)) - 1):
                pa, pb, pc, pd = a[i][1], a[i + 1][1], b[i + 1][1], b[i][1]
                if (pb - pa).length < 1e-4 and (pc - pd).length < 1e-4:
                    continue
                centro = (pa + pb + pc + pd) / 4
                t_medio = lado * (a[i][0] + a[i + 1][0] + b[i][0]
                                  + b[i + 1][0]) / 4
                f_medio = (fa + fb) / 2
                w_medio = centro.y / PULGADA + CG_WL
                if _es_ventana(f_medio, w_medio, t_medio):
                    continue
                # **Por delante del panel y por encima de las ventanas del
                # suelo, la capucha**: lo que se ve por encima de la visera
                # hasta el pie del parabrisas es la tapa del panel, que en el
                # Huey llega hasta el cristal, y es negra para que no
                # deslumbre. Con el gris del forro, por encima del panel se
                # veía una cúpula de cemento.
                malla = (capucha if f_medio < PANEL_FS and w_medio > 30.0
                         else bm)
                cara = malla.faces.new([malla.verts.new(p)
                                        for p in (pa, pb, pc, pd)])
                cara.normal_update()
                eje = Vector((0.0, FUSELAJE.seccion(centro.z)[3], centro.z))
                if cara.normal.dot(eje - centro) < 0:
                    cara.normal_flip()
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.remove_doubles(capucha, verts=capucha.verts, dist=1e-5)
    piezas = [_malla_en_escena("forros", bm, ["forro"]),
              _malla_en_escena("capucha", capucha, ["visera"])]

    # El suelo, de las ventanas de abajo al mamparo.
    bm = bmesh.new()
    filas = []
    for f in filas_fs:
        if f < 22.0:
            continue
        z = fs(f)
        w = hueco(z, Y_SUELO + 0.02)
        filas.append([bm.verts.new((x, Y_SUELO, z)) for x in (-w, 0.0, w)])
    for a, b in zip(filas, filas[1:]):
        for i in range(2):
            cara = bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
            cara.normal_update()
            if cara.normal.y < 0:
                cara.normal_flip()
    piezas.append(_malla_en_escena("suelo-cabina", bm, ["forro"]))

    # El mamparo de detrás de los asientos, entero: la cabina de carga no
    # tiene dentro todavía, y mirando atrás se vería el mundo por la piel.
    z = fs(ATRAS_FS)
    bm = bmesh.new()
    _, _, _, ym, _ = FUSELAJE.seccion(z)
    centro = bm.verts.new((0.0, ym, z))
    aro = [bm.verts.new(FUSELAJE.punto(z, math.tau * k / 48 - math.pi,
                                       -DENTRO)) for k in range(48)]
    for k in range(48):
        cara = bm.faces.new((centro, aro[k], aro[(k + 1) % 48]))
        cara.normal_update()
        if cara.normal.z > 0:
            cara.normal_flip()
    piezas.append(_malla_en_escena("mamparo", bm, ["forro"]))

    # Los montantes y los marcos, oscuros: lo que queda de chapa entre cristal
    # y cristal se lee como marco y no como un trozo de pared gris.
    def por_la_piel(puntos, lado):
        return [tuple(FUSELAJE.en(fs(f), wl(w), lado, -DENTRO - 0.012))
                for f, w in puntos]

    def recta(a, b, n=6):
        return [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)
                for k in range(n + 1)]

    tramos = []
    for lado in (-1, 1):
        marcos = [recta((PARABRISAS_FS[0], PARABRISAS_WL),
                        (PARABRISAS_FS[1], PARABRISAS_WL)),
                  recta((PARABRISAS_FS[1], PARABRISAS_WL),
                        (PARABRISAS_FS[1], 79.0))]
        for f0_, f1_, w0, w1 in VENTANAS_DE_LA_PUERTA:
            marcos.append(recta((f0_, w0), (f1_, w0), 4)
                          + recta((f1_, w0), (f1_, w1), 4)[1:]
                          + recta((f1_, w1), (f0_, w1), 4)[1:]
                          + recta((f0_, w1), (f0_, w0), 4)[1:])
        v = VENTANA_DEL_SUELO
        marcos.append(sum((recta(a, b, 4)[(1 if k else 0):]
                           for k, (a, b) in enumerate(zip(v, v[1:] + v[:1]))),
                          []))
        for m in marcos:
            p = por_la_piel(m, lado)
            tramos += [(p[k], p[k + 1], 0.016) for k in range(len(p) - 1)]
    # El poste del medio del parabrisas, por el lomo.
    p = [tuple(FUSELAJE.punto(fs(f), 0.0, -DENTRO - 0.012))
         for f in (PARABRISAS_FS[0] + 1, 14.0, 22.0, 30.0, PARABRISAS_FS[1])]
    tramos += [(p[k], p[k + 1], 0.022) for k in range(len(p) - 1)]
    piezas.append(varillas("pilares-de-cabina", tramos, material_="tablero",
                           lados=6))
    return piezas


def cabina_por_dentro():
    """
    Los asientos, el panel con sus relojes, la visera, la consola central y
    los mandos de los dos puestos.

    **Los relojes, con los nombres que el juego enciende**: cada esfera es un
    `reloj-…` con el material `reloj_<qué>` (`reloj` en `comun.py`), y `qué`
    es el nombre de `instrumentosDe` en `ui/cuadro.ts` —los seis de vuelo,
    `rotor` para el doble tacómetro, `par`, `egt`, `n1` y `fuel`—, que
    `world/relojes-cabina.ts` pinta con las escalas y las lecturas del cuadro
    plano de la H290. Un reloj por cada uno del cuadro plano, ni más ni menos:
    lo comprueba `cuadro-dos-vistas.test.ts`.
    """
    piezas = []
    puntos = []
    cx = bl(PILOTO_BL)
    ojo_y, ojo_z = OJO_Y, OJOS_Z + 0.145
    # El panel a un brazo, como en todas: ver `cabina` en `comun.py`.
    panel_z = OJOS_Z - 0.58
    hondo = 0.05
    # Bajo: el canto de arriba en la WL 47, veintiséis grados por debajo de
    # los ojos, y el de abajo en la WL 37,5, a 39°. **Por debajo se ven los
    # pedales y las ventanas del suelo**, que es por donde se mira el
    # helipuerto al posarse. Con el canto de abajo en la WL 35 —la columna de
    # motor en dos filas—, en estacionario la ventana quedaba detrás del panel
    # y de la ventana del suelo solo asomaba un hilo al pie de la pantalla.
    alto_panel = wl(47.0)
    # Y dos centímetros y medio por debajo de los relojes, donde el juego
    # atornilla la placa de la matrícula y la radio (`placa-de-cabina.ts`).
    y_pb = wl(37.5)

    # ── Los seis de vuelo, delante del comandante ──
    #
    # De 2,8 pulgadas de esfera y no de 3: con las de 3 la fila de abajo
    # bajaba hasta el canto del panel.
    r_s = 0.036
    paso_s = r_s * 2.45
    techo_inst = alto_panel - 0.03
    arriba_s = techo_inst - r_s * 1.2
    for i, que in enumerate(("asi", "ai", "alt", "tc", "dg", "vsi")):
        piezas += reloj(f"reloj-{que}", que, r_s,
                        (cx + (i % 3 - 1) * paso_s, arriba_s - (i // 3) * paso_s,
                         panel_z + 0.008), puntos)
    m = r_s * 1.2 + 0.014
    piezas.append(caja("subpanel", cx - paso_s - m, cx + paso_s + m,
                       arriba_s - paso_s - m, min(arriba_s + m, alto_panel - 0.01),
                       panel_z - 0.004, panel_z + 0.004, "subpanel"))

    # ── La columna de motor, entre los dos asientos ──
    #
    # El doble tacómetro arriba, más grande, y debajo los cuatro pequeños en
    # fila, en el orden de la columna del cuadro plano
    # (`ui/relojes-del-rotor.ts`): el par, la EGT, el N1 y el depósito. En una
    # fila y no en dos para que el panel acabe por encima de las ventanas del
    # suelo; y así la columna cae casi en el eje, entre los dos pilotos.
    r_p = 0.024
    paso_p = r_p * 2.5
    xc = cx - paso_s - m - 0.03 - 1.5 * paso_p - r_p * 1.2
    r_t = 0.040
    y_t = techo_inst - r_t * 1.2
    piezas += reloj("reloj-rotor", "rotor", r_t, (xc, y_t, panel_z + 0.008),
                    puntos)
    for k, (nombre, que) in enumerate((("reloj-par", "par"),
                                       ("reloj-egt", "egt"),
                                       ("reloj-n1", "n1"),
                                       ("reloj-combustible", "fuel"))):
        piezas += reloj(nombre, que, r_p,
                        (xc + (k - 1.5) * paso_p,
                         y_t - r_t * 1.2 - 0.010 - r_p * 1.2,
                         panel_z + 0.008), puntos)

    # ── Los mandos que se pulsan, a la derecha de los seis ──
    #
    # La baliza y el contacto. **Desviación consciente**: en un UH-1H el
    # arranque es un gatillo en el colectivo y la luz anticolisión va en la
    # consola de arriba; aquí van donde se alcanzan con el dedo, como en el
    # Super Puma (`botones-cabina.ts`). Sin el del tren —patines— ni el del
    # freno: no tiene ruedas que frenar.
    lado_b = 0.034
    for i, que in enumerate(("baliza", "motor")):
        piezas += boton(que, lado_b, lado_b * 0.78,
                        (cx + paso_s + m + 0.045,
                         arriba_s - 0.01 - i * lado_b * 1.4, panel_z + 0.008))

    # ── El panel, de lado a lado ──
    def ancho_en(y):
        return hueco(panel_z - hondo, y) - 0.015

    wt, wb = ancho_en(alto_panel), ancho_en(y_pb)
    verts = []
    for z in (panel_z - hondo, panel_z):
        verts += [(-wb, y_pb, z), (wb, y_pb, z), (wt, alto_panel, z),
                  (-wt, alto_panel, z)]
    caras = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2),
             (2, 6, 7, 3), (3, 7, 4, 0)]
    piezas.append(solido("panel", verts, caras, "tablero"))

    # ── La visera, de lado a lado ──
    arriba = alto_panel + 0.04
    z_labio = panel_z + 0.06
    z_delante = panel_z - 0.12
    medio = min(wt + 0.02, hueco(z_delante, arriba) - 0.02,
                hueco(z_labio, arriba) - 0.02)
    piezas.append(_visera(medio, arriba, alto_panel + 0.008, z_delante,
                          z_labio, 0.02, (ojo_y, ojo_z)))

    # ── La consola central, larga, entre los dos asientos ──
    #
    # Del pie del panel hasta la altura de las rodillas, con la tapa bajando
    # hacia los asientos: la de las radios y sus filas de mandos.
    medio_p = 0.12
    z_pf, z_pr = panel_z - 0.01, OJOS_Z + 0.25
    y_pf, y_pr = y_pb - 0.005, Y_SUELO + 0.36
    verts = []
    for z, yt in ((z_pf, y_pf), (z_pr, y_pr)):
        verts += [(-medio_p, Y_SUELO, z), (medio_p, Y_SUELO, z),
                  (medio_p, yt, z), (-medio_p, yt, z)]
    piezas.append(solido("consola-central", verts, caras, "gris_linea"))
    caras_r, pomos = bmesh.new(), bmesh.new()
    filas = 5
    for f in range(filas):
        u0 = 0.05 + f * (0.90 / filas)
        u1 = u0 + 0.90 / filas - 0.02
        za, zb = z_pf + (z_pr - z_pf) * u0, z_pf + (z_pr - z_pf) * u1
        ya, yb = y_pf + (y_pr - y_pf) * u0, y_pf + (y_pr - y_pf) * u1
        bmesh.ops.create_cube(
            caras_r, size=1.0,
            matrix=Matrix.Translation((0, (ya + yb) / 2 + 0.004, (za + zb) / 2))
            @ Matrix.Rotation(math.atan2(ya - yb, zb - za), 4, "X")
            @ Matrix.Diagonal((medio_p * 1.7, 0.008,
                               math.hypot(zb - za, yb - ya), 1.0)),
        )
        for x in (-0.06, 0.06):
            zc, yc = (za * 0.6 + zb * 0.4), (ya * 0.6 + yb * 0.4)
            bmesh.ops.create_cone(
                pomos, cap_ends=True, segments=6, radius1=0.011,
                radius2=0.010, depth=0.018,
                matrix=Matrix.Translation((x, yc + 0.016, zc))
                @ Matrix.Rotation(math.radians(-90), 4, "X"),
            )
    piezas.append(_bm_a_objeto("consola-radios", caras_r, "bisel"))
    piezas.append(_bm_a_objeto("consola-pomos", pomos, "pomo"))

    # ── Los asientos ──
    #
    # El del comandante primero y un milímetro por delante: `ojoDePiloto` se
    # sienta en el más adelantado, y así no depende del orden de los nodos.
    for i, x in enumerate((cx, -cx)):
        silla = asiento_de_una_pieza(
            "asiento" if i == 0 else f"asiento-{i}", OJOS_Z + 0.001 * i,
            medio_ancho=0.22, y_cojin=Y_SUELO + 0.40, y_respaldo=Y_RESPALDO,
        )
        silla.location.x += x
        piezas.append(silla)

    # ── Los mandos de cada puesto, que se mueven ──
    #
    # Los nombres y los giros, los de `_cabina_de_helicoptero` en `comun.py`,
    # que es lo que lee `world/mandos-de-cabina.ts`. Unidos, como en el de
    # verdad: los dos puestos hacen lo mismo a la vez.
    for n, x in ((1, cx), (2, -cx)):
        # **El colectivo**, a la izquierda del asiento: el brazo sale de atrás,
        # junto al cojín, y sube hacia delante hasta el puño del gas.
        xk = x - 0.265
        pie = (xk, Y_SUELO + 0.20, OJOS_Z + 0.40)
        puno = (xk, Y_SUELO + 0.40, OJOS_Z - 0.08)
        bm = bmesh.new()
        _cano_en(bm, pie, puno, 0.016, 10)
        # El puño de gas, que en un Huey se gira como el de una moto, y la
        # caja de interruptores en la punta.
        _cano_en(bm, (xk, puno[1] - 0.01, puno[2] + 0.12),
                 (xk, puno[1] + 0.005, puno[2] - 0.01), 0.024, 10)
        _caja_en(bm, xk - 0.028, xk + 0.028, puno[1] - 0.02, puno[1] + 0.045,
                 puno[2] - 0.07, puno[2] - 0.01)
        _caja_en(bm, xk - 0.025, xk + 0.025, pie[1] - 0.05, pie[1] + 0.03,
                 pie[2] - 0.04, pie[2] + 0.04)
        brazo = _bm_a_objeto(f"colectivo-{n}-brazo", bm, "pomo")
        piezas += _que_se_mueve(f"colectivo-{n}", pie, "colectivo", (1, 0, 0),
                                (0, 1), (0, 15), [brazo])

        # **El cíclico**, casi recto, del suelo entre los pies hasta el puño
        # entre las rodillas.
        zb_ = OJOS_Z - 0.28
        base = Vector((x, Y_SUELO, zb_))
        camino = [base + Vector(d) for d in (
            (0, 0.0, 0.0), (0, 0.22, 0.02), (0, 0.44, 0.06), (0, 0.58, 0.11))]
        bm = bmesh.new()
        for a, b in zip(camino, camino[1:]):
            _cano_en(bm, a, b, 0.015, 10)
        punta = camino[-1]
        _cano_en(bm, punta, punta + Vector((0, 0.12, 0.03)), 0.021, 10)
        _cano_en(bm, base - Vector((0, 0.01, 0)), base + Vector((0, 0.05, 0)),
                 0.05, 12)
        tubo_c = _bm_a_objeto(f"ciclico-{n}-tubo", bm, "pomo")
        dentro = _que_se_mueve(f"ciclico-{n}-profundidad", tuple(base),
                               "cabeceo", (1, 0, 0), (-1, 1), (-12, 12),
                               [tubo_c])
        piezas += _que_se_mueve(f"ciclico-{n}", tuple(base), "alabeo",
                                (0, 0, 1), (-1, 1), (10, -10), [dentro[0]])
        piezas += dentro[1:]

        # **Los pedales**, bajo el panel y por encima de las ventanas del
        # suelo, uno por pie.
        for lado, sx in (("izquierdo", -1), ("derecho", 1)):
            px = x + sx * 0.12
            zp = OJOS_Z - 0.62
            pivote = (px, Y_SUELO + 0.02, zp + 0.04)
            bm = bmesh.new()
            bmesh.ops.create_cube(
                bm, size=1.0,
                matrix=Matrix.Translation((px, Y_SUELO + 0.17, zp))
                @ Matrix.Rotation(math.radians(-20), 4, "X")
                @ Matrix.Diagonal((0.075, 0.20, 0.016, 1.0)),
            )
            _cano_en(bm, (px, Y_SUELO + 0.08, zp + 0.02), pivote, 0.012, 8)
            chapa = _bm_a_objeto(f"pedal-{n}-{lado}-chapa", bm, "metal")
            piezas += _que_se_mueve(f"pedal-{n}-{lado}", pivote, "guinada",
                                    (1, 0, 0), (-1, 1),
                                    (14 * sx, -14 * sx), [chapa])

    if puntos:
        piezas.append(tornillos("tornillos", puntos))
    return piezas


# ── El aparato entero ─────────────────────────────────────────────────────


def construir():
    limpiar()
    piezas = []
    piezas.append(FUSELAJE.malla("fuselaje", "casco", lados=40, paso=0.22,
                                 extra=[fs(x) for x in (35.0, 62.0, 178.0,
                                                        256.0, 421.0)]))
    piezas.append(LOMO.malla("lomo", "casco", lados=32, paso=0.2))
    # La caja del rotor de cola, en lo alto de la aleta, del verde de la cola
    # para que aleta y caja se lean como una sola cola. En `detalle`, que en la
    # librea es el mismo verde, y no en `cola`: el juego mide la deriva por
    # las piezas de `cola`, y la caja le torcería el perfil.
    piezas.append(CAJA_DE_COLA.malla("caja-de-cola", "detalle", lados=20,
                                     paso=0.1))
    piezas.append(aleta("aleta", ALETA))
    # El eje del rotor de cola, de la caja al buje, hacia la izquierda.
    bm = bmesh.new()
    _tubo(bm, (-0.05, BUJE_COLA[1], BUJE_COLA[2]),
          (BUJE_COLA[0] + 0.05, BUJE_COLA[1], BUJE_COLA[2]), 0.05, 12)
    piezas.append(malla_de("eje-de-cola", bm, "oliva-oscuro"))

    # El escape, al final del lomo, mirando atrás y un poco arriba.
    piezas.append(torno("escape", [
        (fs(262.0), 0.20, "oliva-oscuro"), (fs(278.0), 0.19),
        (fs(286.0), 0.17, "oscuro"), (fs(278.0), 0.15), (fs(278.0), 0.0),
    ], en=(0.0, wl(84.0), 0.0), lados=20, eje="z", material_="oliva-oscuro"))
    # Las rejillas de la toma del motor, a los costados del lomo.
    piezas.append(paneles_zy("rejillas-del-motor", LOMO, [
        [(fs(214.0), wl(80.0)), (fs(240.0), wl(80.0)), (fs(240.0), wl(91.0)),
         (fs(214.0), wl(91.0))],
    ], fuera=0.008, material_="oscuro", div=3))

    # El estabilizador, cruzado a media cola: 2,61 m de punta a punta y 0,72 m
    # de cuerda, de la FS 361 a la 389,5, medido en la planta del plano —la
    # tabla V-1 da 1,016 m² por lado con un alargamiento de 2—, en la WL 60 de
    # la vista de costado.
    piezas.append(superficie("estabilizador", [
        de_ala(0.0, wl(60.0), fs(361.0), 0.72, 0.13, 0.0, 0.0),
        de_ala(bl(51.5), wl(60.0), fs(363.0), 0.68, 0.11, 0.0, 0.0),
    ], material_="casco", simetria=True, curvatura=0.0))
    # El patín de cola, el tubo que protege el rotor de cola si se posa de cola.
    piezas.append(varillas("patin-de-cola", [
        ((0, wl(64.0), fs(450.0)), (0, wl(58.0), fs(478.0)), 0.022),
        ((0, wl(58.0), fs(478.0)), (0, wl(60.0), fs(492.0)), 0.022),
    ], material_="oliva-oscuro"))

    # ── La librea, los cristales y lo pequeño ────────────────────────────
    librea(piezas)
    cristales(piezas)
    # ── La cabina por dentro: ver «La cabina por dentro», arriba ─────────
    dentro = juntar_por_material(
        cabina_por_dentro() + forros(), "interior",
        deja=lambda n: se_busca_por_nombre(n) or n.startswith("reloj-"))
    dentro_de(FUSELAJE, dentro)
    piezas += dentro
    # Las antenas: la de cuchilla del techo y la del botalón.
    bm = bmesh.new()
    for z_, y_ in ((fs(60.0), FUSELAJE.arriba(fs(60.0))),
                   (fs(300.0), FUSELAJE.arriba(fs(300.0)))):
        for v in ((0.012, 0.10, 0.08),):
            hx, hy, hz = v
            vs = [bm.verts.new((sx * hx, y_ + hy + sy * hy, z_ + sz * hz))
                  for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
            for cara in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1),
                         (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
                bm.faces.new([vs[k] for k in cara])
    piezas.append(malla_de("antenas", bm, "oscuro"))

    piezas += rotor_principal()
    piezas += rotor_de_cola()
    piezas.append(patines())
    piezas.append(centro_de_gravedad(0.0, 0.0))
    return piezas


exportar(construir(), SALIDA, DIAMETRO, largo=LARGO, rotores=[
    dict(eje="rotor-principal", diametro=DIAMETRO, palas=2,
         mastil=(0.0, math.cos(MASTIL), -math.sin(MASTIL))),
    dict(eje="rotor-de-cola", diametro=2 * RADIO_COLA, palas=2,
         mastil=(1.0, 0.0, 0.0)),
])

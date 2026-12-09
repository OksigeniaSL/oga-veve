/**
 * **Las palas que tocan la pista** cuando la nariz baja sin su rueda (#90,
 * ADR 0014, enmienda H233).
 *
 * En el bimotor de pistón las hélices van en las góndolas, por delante de las
 * principales y cerca del suelo: con la rueda de morro en su pozo, al bajar la
 * nariz llegan a la pista antes que la panza. Es lo que cuentan los informes
 * de verdad: «The nose dropped, causing the propellers to contact the runway
 * surface» (AAIB, *Bulletin* 7/2011, G-BTGV, p. 35), y en el de la TAIC
 * «The blades and hubs of both propellers were damaged beyond repair» (informe
 * 05-007, ZK-MSL, p. 2). Nadie herido y sin fuego en ninguno de los dos.
 *
 * Lo que se ve aquí es eso y nada más: la hélice se para con la pala que toca
 * abajo, y esa pala se dobla hacia atrás. **La forma es del dibujo**: los
 * informes dicen que se rompen, no cómo quedan; doblada hacia atrás es lo que
 * deja de asomar por debajo de la panza cuando la nariz sigue bajando. Sin
 * chispas, que ninguno de los informes las cuenta.
 */

import { Matrix4, Vector3, type BufferGeometry, type Mesh, type Object3D } from "three";

/** Desde dónde se dobla la pala, en fracción de lo que mide desde el buje. Del dibujo. */
export const DOBLA_DESDE = 0.4;

/**
 * **Cuánto se dobla hacia atrás**, rad. Del dibujo: a cincuenta y cinco
 * grados, lo que pasa del codo deja de asomar por debajo de la panza en el
 * JAZ 40, cuya nariz sigue bajando unos siete grados después de tocar las
 * palas (de 10,8° a 17,6°, ver `palasTocanA` y `morroSinRueda` en su ficha).
 */
export const DOBLADA = (55 * Math.PI) / 180;

/** Si una malla es una pala: lo mismo que mira `discoDeHelice`. */
const esPala = (m: Mesh): boolean => m.isMesh && /pala|blade/i.test(m.name);

/**
 * **Dobla, en cada hélice, la pala que toca**: gira el eje lo justo para que
 * la pala más cercana a la vertical quede abajo —la que llega primero al
 * suelo— y dobla hacia atrás lo que de ella pasa del codo. Las demás palas y
 * el buje no cambian. Devuelve cómo deshacerlo, que un vuelo nuevo trae las
 * hélices enteras.
 *
 * La geometría se copia antes de tocarla: el mismo modelo se carga para la
 * tarjeta del hangar, y una geometría compartida doblaría también la de allí.
 */
export function doblarLasPalas(ejes: readonly Object3D[]): () => void {
  const guardadas: { malla: Mesh; antes: BufferGeometry }[] = [];
  const v = new Vector3();
  const p = new Vector3();
  const aEje = new Matrix4();
  const deEje = new Matrix4();
  for (const eje of ejes) {
    const palas: Mesh[] = [];
    eje.traverse((o) => {
      if (esPala(o as Mesh)) palas.push(o as Mesh);
    });
    if (!palas.length) continue;
    eje.updateWorldMatrix(true, true);
    const deLaMalla = (m: Mesh) => aEje.copy(eje.matrixWorld).invert().multiply(m.matrixWorld);
    /*
     * Hacia dónde va cada pala desde el buje, en el plano de la hélice: el
     * centro de sus vértices, en las coordenadas del eje.
     */
    const rumbos = palas.map((m) => {
      const pos = m.geometry.getAttribute("position");
      const mat = deLaMalla(m);
      const c = new Vector3();
      for (let i = 0; i < pos.count; i++) c.add(v.fromBufferAttribute(pos, i).applyMatrix4(mat));
      return Math.atan2(c.y, c.x);
    });
    /*
     * Abajo, en el eje girado `z`: (−sen z, −cos z). La pala más cercana a eso
     * es la que toca; se gira el eje lo que falte para que quede justo abajo,
     * por el camino más corto.
     */
    const z = eje.rotation.z;
    const abajo = Math.atan2(-Math.cos(z), -Math.sin(z));
    let cual = 0;
    let menor = Infinity;
    rumbos.forEach((r, i) => {
      const d = Math.abs(Math.atan2(Math.sin(r - abajo), Math.cos(r - abajo)));
      if (d < menor) {
        menor = d;
        cual = i;
      }
    });
    const rumbo = rumbos[cual]!;
    let nuevo = -Math.PI / 2 - rumbo;
    nuevo += 2 * Math.PI * Math.round((z - nuevo) / (2 * Math.PI));
    eje.rotation.z = nuevo;
    eje.updateWorldMatrix(false, true);

    const malla = palas[cual]!;
    const mat = deLaMalla(malla);
    deEje.copy(mat).invert();
    const hacia = new Vector3(Math.cos(rumbo), Math.sin(rumbo), 0);
    // Atrás es la Z positiva del eje, la de la cola: ver `giro-de-las-helices.ts`.
    const atras = new Vector3(0, 0, 1);
    const antes = malla.geometry;
    const doblada = antes.clone();
    const pos = doblada.getAttribute("position");
    let largo = 0;
    for (let i = 0; i < pos.count; i++) largo = Math.max(largo, v.fromBufferAttribute(pos, i).applyMatrix4(mat).dot(hacia));
    const codo = largo * DOBLA_DESDE;
    const c = Math.cos(DOBLADA);
    const s = Math.sin(DOBLADA);
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(mat);
      const d = p.dot(hacia);
      if (d <= codo) continue;
      const pasa = d - codo;
      // Lo que pasa del codo, girado hacia la cola alrededor del codo.
      p.addScaledVector(hacia, -pasa).addScaledVector(hacia, pasa * c).addScaledVector(atras, pasa * s);
      p.applyMatrix4(deEje);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    pos.needsUpdate = true;
    doblada.computeVertexNormals();
    doblada.computeBoundingSphere();
    malla.geometry = doblada;
    guardadas.push({ malla, antes });
  }
  return () => {
    for (const { malla, antes } of guardadas) {
      const doblada = malla.geometry;
      malla.geometry = antes;
      doblada.dispose();
    }
  };
}

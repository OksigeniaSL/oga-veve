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
 * **Hacia dónde va cada pala**, rad en el plano de la hélice, desde los
 * vértices de lo más lejos del buje: en el dibujo las palas de una hélice
 * pueden ir todas en una malla, así que se cuentan por sus puntas.
 */
export function rumbosDeLasPalas(puntos: readonly { x: number; y: number }[]): number[] {
  const radio = Math.max(0, ...puntos.map((p) => Math.hypot(p.x, p.y)));
  if (radio <= 0) return [];
  const lejos = puntos
    .filter((p) => Math.hypot(p.x, p.y) > radio * 0.85)
    .map((p) => Math.atan2(p.y, p.x))
    .sort((a, b) => a - b);
  // Grupos por huecos de más de un tercio de radián, dando la vuelta.
  const grupos: number[][] = [];
  for (const a of lejos) {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && a - ultimo[ultimo.length - 1]! < 0.35) ultimo.push(a);
    else grupos.push([a]);
  }
  if (grupos.length > 1 && lejos[0]! + 2 * Math.PI - lejos[lejos.length - 1]! < 0.35) {
    const primero = grupos.shift()!;
    grupos[grupos.length - 1]!.push(...primero.map((a) => a + 2 * Math.PI));
  }
  return grupos.map((g) => {
    const x = g.reduce((t, a) => t + Math.cos(a), 0);
    const y = g.reduce((t, a) => t + Math.sin(a), 0);
    return Math.atan2(y, x);
  });
}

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
  for (const eje of ejes) {
    const palas: Mesh[] = [];
    eje.traverse((o) => {
      if (esPala(o as Mesh)) palas.push(o as Mesh);
    });
    if (!palas.length) continue;
    eje.updateWorldMatrix(true, true);
    // De cada malla al eje: no cambia al girar el eje, que las lleva colgadas.
    const aEje = palas.map((m) => new Matrix4().copy(eje.matrixWorld).invert().multiply(m.matrixWorld));
    const puntos: Vector3[] = [];
    palas.forEach((m, k) => {
      const pos = m.geometry.getAttribute("position");
      for (let i = 0; i < pos.count; i++) puntos.push(new Vector3().fromBufferAttribute(pos, i).applyMatrix4(aEje[k]!));
    });
    const rumbos = rumbosDeLasPalas(puntos);
    if (!rumbos.length) continue;
    /*
     * Abajo, en el eje girado `z`: (−sen z, −cos z). La pala más cercana a eso
     * es la que toca; se gira el eje lo que falte para que quede justo abajo,
     * por el camino más corto.
     */
    const z = eje.rotation.z;
    const abajo = Math.atan2(-Math.cos(z), -Math.sin(z));
    let rumbo = rumbos[0]!;
    for (const r of rumbos) {
      const d = (x: number) => Math.abs(Math.atan2(Math.sin(x - abajo), Math.cos(x - abajo)));
      if (d(r) < d(rumbo)) rumbo = r;
    }
    let nuevo = -Math.PI / 2 - rumbo;
    nuevo += 2 * Math.PI * Math.round((z - nuevo) / (2 * Math.PI));
    eje.rotation.z = nuevo;
    eje.updateWorldMatrix(false, true);

    const hacia = new Vector3(Math.cos(rumbo), Math.sin(rumbo), 0);
    // Atrás es la Z positiva del eje, la de la cola: ver `giro-de-las-helices.ts`.
    const atras = new Vector3(0, 0, 1);
    const largo = Math.max(...puntos.map((q) => q.dot(hacia)));
    const codo = largo * DOBLA_DESDE;
    const c = Math.cos(DOBLADA);
    const s = Math.sin(DOBLADA);
    palas.forEach((malla, k) => {
      const mat = aEje[k]!;
      const deEje = new Matrix4().copy(mat).invert();
      const antes = malla.geometry;
      const doblada = antes.clone();
      const pos = doblada.getAttribute("position");
      let cambia = false;
      for (let i = 0; i < pos.count; i++) {
        p.copy(v.fromBufferAttribute(pos, i)).applyMatrix4(mat);
        const d = p.dot(hacia);
        if (d <= codo) continue;
        const pasa = d - codo;
        // Lo que pasa del codo, girado hacia la cola alrededor del codo.
        p.addScaledVector(hacia, -pasa).addScaledVector(hacia, pasa * c).addScaledVector(atras, pasa * s);
        p.applyMatrix4(deEje);
        pos.setXYZ(i, p.x, p.y, p.z);
        cambia = true;
      }
      if (!cambia) {
        doblada.dispose();
        return;
      }
      pos.needsUpdate = true;
      doblada.computeVertexNormals();
      doblada.computeBoundingSphere();
      malla.geometry = doblada;
      guardadas.push({ malla, antes });
    });
  }
  return () => {
    for (const { malla, antes } of guardadas) {
      const doblada = malla.geometry;
      malla.geometry = antes;
      doblada.dispose();
    }
  };
}

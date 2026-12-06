/**
 * **Las filas hasta la salida y la posición de seguridad**, en la demostración
 * (#81): que la tripulación pida contar las filas detrás de las salidas, que
 * Ara cuente las de verdad de su asiento en cada cabina —las del modelo que se
 * vuela, con la misma cuenta que monta el pasillo—, y que la tarjeta lleve la
 * posición de seguridad con su dibujo. Ver `contar-las-filas.ts`.
 */
import { describe, expect, it } from "vitest";
import { Euler, PerspectiveCamera, Quaternion, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { AIRCRAFT } from "./aircraft";
import { claveDeLaFila, FILAS_QUE_SE_CUENTAN, laCuentaDeLasFilas } from "./contar-las-filas";
import { GUION_NOCHE_DE_MADRID } from "./guion-noche-de-madrid";
import { AVION_DEL_PASAJE, GUION_TENERIFE_LA_PALMA, LADO_DE_ARA } from "./guion-tenerife-la-palma";
import type { LecturaDelPasaje } from "./motor-del-pasaje";
import { ES_PY } from "../i18n/es-PY";
import { EN } from "../i18n/en";
import { DIBUJOS_DEL_PASAJE } from "../ui/dibujos-del-pasaje";
import { colocarModelo } from "../world/aeronave-modelo";
import { medirElPasaje } from "../world/asiento-de-pasaje";
import { CABINA, filasHastaLaSalida, montarElPasillo, puertaDeDelante } from "../world/pasillo-de-pasaje";
import { SECCION } from "../world/cabina-333";

const fs = (
  globalThis as unknown as { process: { getBuiltinModule(nombre: string): unknown } }
).process.getBuiltinModule("node:fs") as { readFileSync(ruta: string): Uint8Array };

const texto = (clave: string): { es: string; en: string } => ({
  es: String(ES_PY[clave as keyof typeof ES_PY] ?? ""),
  en: String(EN[clave as keyof typeof EN] ?? ""),
});

const GUIONES = [
  { nombre: "Tenerife a La Palma", momentos: GUION_TENERIFE_LA_PALMA.momentos },
  { nombre: "la noche de Madrid", momentos: GUION_NOCHE_DE_MADRID.momentos },
] as const;

describe("la demostración pide contar las filas hasta la salida", () => {
  for (const g of GUIONES) {
    it(`${g.nombre}: justo detrás de las salidas, con Ara asomada al pasillo`, () => {
      const ids = g.momentos.map((m) => m.id as string);
      const salidas = ids.indexOf("demoSalidas");
      expect(salidas).toBeGreaterThan(0);
      expect(ids[salidas + 1]).toBe("demoFilas");
      const filas = g.momentos[salidas + 1]!;
      expect(filas.plano).toBe("pasillo");
      expect(filas.sigue).toBe("demostracion");
      expect(filas.lineas.map((l) => l.clave)).toEqual(["inicio.tripulacion.pasaje.demo.filas"]);
      expect(filas.lineas[0]!.megafonia).toBe(true);
      // Y cuenta las de la lectura, que son las de la cabina: con nueve, nueve respaldos y la frase del final.
      const dicho = filas.segun!({ filasHastaLaSalida: 9 } as LecturaDelPasaje, null as never);
      expect(dicho.map((l) => l.clave)).toEqual([
        "inicio.tripulacion.pasaje.demo.filas",
        ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(claveDeLaFila),
        "inicio.ara.pasaje.filasContadas",
      ]);
    });
  }

  it("cada número, con el respaldo que toca, en voz de Ara; y sin número sabido, no se cuenta", () => {
    const cuenta = laCuentaDeLasFilas(5);
    expect(cuenta.slice(1).map((l) => [l.quien, l.fila])).toEqual([
      ["ara", 1],
      ["ara", 2],
      ["ara", 3],
      ["ara", 4],
      ["ara", 5],
      ["ara", 5],
    ]);
    for (const n of [null, undefined, 0, FILAS_QUE_SE_CUENTAN + 1, 2.5])
      expect(laCuentaDeLasFilas(n).map((l) => l.clave)).toEqual(["inicio.tripulacion.pasaje.demo.filas"]);
  });

  it("con su texto en los dos idiomas: por qué se cuentan, y los números, de filas", () => {
    const pide = texto("inicio.tripulacion.pasaje.demo.filas");
    expect(pide.es).toMatch(/filas/);
    expect(pide.es).toMatch(/humo/);
    expect(pide.es).toMatch(/respaldos/);
    expect(pide.en).toMatch(/rows/);
    for (let n = 1; n <= FILAS_QUE_SE_CUENTAN; n++) {
      expect(texto(claveDeLaFila(n)).es, claveDeLaFila(n)).toBeTruthy();
      expect(texto(claveDeLaFila(n)).en, claveDeLaFila(n)).toBeTruthy();
    }
    expect(texto(claveDeLaFila(1)).es).toBe("Una.");
    expect(texto("inicio.ara.pasaje.filasContadas").en).toBeTruthy();
  });
});

/** El modelo de verdad de un avión, colocado, y lo que mide su cabina de pasaje. */
async function cabinaDe(id: string) {
  const a = AIRCRAFT.find((x) => x.id === id)!;
  const b = fs.readFileSync(`public/assets/aeronaves/${a.id}.glb`);
  const modelo = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, "");
  const grupo = colocarModelo(modelo.scene, a);
  const pasaje = medirElPasaje(modelo.scene, grupo)!;
  const ara = pasaje.deAra[LADO_DE_ARA]!;
  return { a, pasaje, ara };
}

describe("Ara cuenta las filas de verdad de su asiento, en cada cabina", () => {
  /*
   * Lo medido en los modelos: en el JAZ 90, Ara va encima del motor con nueve
   * filas hasta las puertas de delante, a ocho metros, y dieciséis hasta las de
   * detrás; en el JAZ 110, cinco filas hasta la puerta 2, a menos de cinco
   * metros, y catorce hasta la 3. Ver la nota del ADR 0020.
   */
  for (const [id, esperadas, entreFilas] of [
    [AVION_DEL_PASAJE, 9, CABINA.entreFilas],
    ["jaz-110", 5, SECCION.entreFilas],
  ] as const) {
    it(`${id}: ${esperadas} filas hasta la salida más cercana, que queda delante, y son los respaldos que monta el pasillo`, async () => {
      const { a, pasaje, ara } = await cabinaDe(id);
      const filas = filasHastaLaSalida(ara, pasaje.puertas, a.disposicionDelPasaje);
      expect(filas).toBe(esperadas);
      // La más cercana, delante: la de detrás queda más lejos.
      const z = ara.poses.sentada.ojo.z;
      const delante = puertaDeDelante(ara, pasaje.puertas)!;
      const detras = pasaje.puertas.filter((p) => p.zMin > z).sort((x, y) => x.zMin - y.zMin)[0]!;
      expect(z - delante.zMax).toBeLessThan(detras.zMin - z);
      // Los mismos respaldos que pone el pasillo en el mundo, uno por fila, de Ara hacia la puerta.
      const pasillo = montarElPasillo(ara, LADO_DE_ARA, pasaje.filas, pasaje.puertas, 0xbe5d38, a.disposicionDelPasaje)!;
      expect(pasillo.respaldos).toHaveLength(esperadas);
      for (let i = 1; i < pasillo.respaldos.length; i++)
        expect(pasillo.respaldos[i - 1]!.z - pasillo.respaldos[i]!.z).toBeCloseTo(entreFilas, 5);
      // Todos entre Ara y la puerta, y del lado de Ara: es su pasillo.
      for (const r of pasillo.respaldos) {
        expect(r.z).toBeLessThan(z);
        expect(r.z).toBeGreaterThan(delante.zMax);
        expect(Math.sign(r.x)).toBe(Math.sign(ara.ventanilla.centro.x));
      }
      // Y detrás del último no cabe otra fila antes de la puerta.
      expect(pasillo.respaldos.at(-1)!.z - delante.zMax).toBeLessThan(entreFilas + 1.6);
    });

    it(`${id}: los respaldos que toca caen en la pantalla, asomada al pasillo`, async () => {
      const { a, pasaje, ara } = await cabinaDe(id);
      const p = montarElPasillo(ara, LADO_DE_ARA, pasaje.filas, pasaje.puertas, 0xbe5d38, a.disposicionDelPasaje)!;
      const c = new PerspectiveCamera(p.pose.fov, 16 / 9, 0.05, 200);
      c.position.set(p.pose.ojo.x, p.pose.ojo.y, p.pose.ojo.z);
      c.quaternion.copy(new Quaternion().setFromEuler(new Euler(p.pose.cabeceo, p.pose.guinada, 0, "YXZ")));
      c.updateMatrixWorld(true);
      for (const r of p.respaldos) {
        const q = new Vector3(r.x, r.y, r.z);
        expect(q.clone().applyMatrix4(c.matrixWorldInverse).z).toBeLessThan(0);
        const v = q.project(c);
        expect(Math.abs(v.x), `${id} fila a ${r.z.toFixed(2)}`).toBeLessThan(1);
        expect(Math.abs(v.y), `${id} fila a ${r.z.toFixed(2)}`).toBeLessThan(1);
      }
    });
  }
});

describe("la tarjeta lleva la posición de seguridad, con su dibujo", () => {
  for (const g of GUIONES) {
    it(`${g.nombre}: detrás de la tarjeta y antes de los aparatos, por la megafonía y con el dibujo`, () => {
      const equipo = g.momentos.find((m) => m.id === "demoEquipo")!;
      const claves = equipo.lineas.map((l) => l.clave);
      const posicion = claves.indexOf("inicio.tripulacion.pasaje.demo.posicion");
      expect(posicion).toBeGreaterThan(claves.indexOf("inicio.tripulacion.pasaje.demo.tarjeta"));
      expect(posicion).toBeLessThan(claves.indexOf("inicio.tripulacion.pasaje.demo.aparatos"));
      const l = equipo.lineas[posicion]!;
      expect(l.quien).toBe("tripulacion");
      expect(l.megafonia).toBe(true);
      expect(l.dibujo).toBe("posicion");
    });
  }

  it("cuenta cómo y para qué, sin dramatizar", () => {
    const t = texto("inicio.tripulacion.pasaje.demo.posicion");
    expect(t.es).toMatch(/tarjeta/);
    expect(t.es).toMatch(/cabeza/);
    expect(t.es).toMatch(/asiento de delante/);
    expect(t.es).toMatch(/cintur[oó]n/);
    // El porqué: el latigazo de la cabeza y el golpe con lo de delante.
    expect(t.es).toMatch(/sacude/);
    expect(t.es).toMatch(/choca/);
    expect(t.es).not.toMatch(/emergencia|accidente|impacto|estrell|peligro/i);
    expect(t.en).toMatch(/brace position/);
    expect(t.en).not.toMatch(/emergency|crash|accident|impact|danger/i);
  });

  it("el dibujo existe, con su texto para quien no lo ve", () => {
    const svg = DIBUJOS_DEL_PASAJE.posicion;
    expect(svg).toMatch(/^<svg /);
    // Sin letras: se juega sin saber leer.
    expect(svg).not.toMatch(/<text/);
    expect(texto("inicio.dibujo.posicion").es).toMatch(/posición de seguridad/);
    expect(texto("inicio.dibujo.posicion").en).toMatch(/brace position/);
  });
});

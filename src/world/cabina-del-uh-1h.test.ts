/**
 * **La cabina del UH-1H por dentro**, preguntada al modelo de verdad: el `.glb`
 * que sale de `modelos/jaz-uh-1h.py` (enmienda H294 del ADR 0026, #199).
 *
 * Lo que se mira es el contrato entre los dos lenguajes, que es lo que se rompe
 * sin que se vea, como en la del Super Puma (`cabina-del-helicoptero.test.ts`):
 * que el ojo caiga en el asiento del comandante, el de la derecha; que los
 * relojes se llamen como los enciende el juego y sean los mismos que los del
 * cuadro plano; que los mandos de los dos puestos se muevan hacia donde se
 * mueven los de verdad; que desde el asiento se vea por el parabrisas y por la
 * ventana del suelo, y no a través de la chapa; y que cada reloj de la columna
 * pinte la escala y la lectura de su cuadro plano.
 */
import { describe, expect, it } from "vitest";
import { Box3, Raycaster, Vector3, type Mesh, type Object3D } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { UH_1H_EN_DESARROLLO } from "../flight/uh-1h-en-desarrollo";
import { UH_1H } from "../flight/uh-1h";
import { cuadroDe, instrumentosDe } from "../ui/cuadro";
import { colocarModelo, ojoDelModelo } from "./aeronave-modelo";
import { prepararMandosDeCabina } from "./mandos-de-cabina";
import { pintarReloj, type DatosDeRelojes } from "./relojes-cabina";

const fs = (
  globalThis as unknown as {
    process: { getBuiltinModule(nombre: string): unknown };
  }
).process.getBuiltinModule("node:fs") as {
  readFileSync(ruta: string): Uint8Array;
};

const RUTA = "public/assets/aeronaves/uh-1h.glb";
const PULGADA = 0.0254;
/** Las cotas de Bell a los ejes del modelo: ver `fs` y `wl` en la receta. */
const deFs = (x: number) => (x - 137) * PULGADA;
const deWl = (y: number) => (y - 57.5) * PULGADA;

async function huey(): Promise<{ raiz: Object3D; grupo: Object3D }> {
  const b = fs.readFileSync(RUTA);
  const datos = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  const modelo = await new GLTFLoader().parseAsync(datos as ArrayBuffer, "");
  const grupo = colocarModelo(modelo.scene, UH_1H_EN_DESARROLLO);
  grupo.updateWorldMatrix(true, true);
  return { raiz: modelo.scene, grupo };
}

/** El centro de una pieza, en los ejes del aparato. */
function centroDe(grupo: Object3D, nombre: string): Vector3 {
  const o = grupo.getObjectByName(nombre);
  expect(o, nombre).toBeTruthy();
  grupo.updateWorldMatrix(true, true);
  const c = new Box3().setFromObject(o!).getCenter(new Vector3());
  return grupo.worldToLocal(c);
}

/** Qué esferas trae el modelo, contadas por lo que miden: la de `cuadro-dos-vistas.test.ts`. */
function esferasDelModelo(): Record<string, number> {
  const glb = fs.readFileSync(RUTA);
  const largo = new DataView(glb.buffer, glb.byteOffset).getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + largo))) as {
    nodes?: { mesh?: number; name?: string }[];
    meshes: { primitives: { material?: number }[] }[];
    materials?: { name?: string }[];
  };
  const cuenta: Record<string, number> = {};
  for (const n of json.nodes ?? []) {
    if (n.mesh === undefined) continue;
    for (const p of json.meshes[n.mesh]!.primitives) {
      const nombre = json.materials?.[p.material ?? -1]?.name ?? "";
      if (!nombre.startsWith("reloj_")) continue;
      const que = nombre.slice("reloj_".length);
      cuenta[que] = (cuenta[que] ?? 0) + 1;
    }
  }
  return cuenta;
}

/**
 * Lo primero que se ve desde los ojos hacia el punto `(FS, WL)` del costado
 * `x`, en metros: lo que tape antes de llegar a él. La piel y el cristal solo
 * se pintan por fuera, así que desde dentro solo tapan los forros y los
 * muebles.
 */
function loQueTapa(
  raiz: Object3D,
  grupo: Object3D,
  ojo: Vector3,
  hacia: Vector3,
): { distancia: number; hasta: number; nombre: string | null } {
  const desde = grupo.localToWorld(ojo.clone());
  const a = grupo.localToWorld(hacia.clone());
  const rayo = new Raycaster(desde, a.clone().sub(desde).normalize());
  const mallas: Mesh[] = [];
  raiz.traverse((o) => {
    if ((o as Mesh).isMesh) mallas.push(o as Mesh);
  });
  const tocado = rayo.intersectObjects(mallas, false)[0];
  return {
    distancia: tocado?.distance ?? Infinity,
    hasta: a.distanceTo(desde),
    nombre: tocado?.object.name ?? null,
  };
}

describe("la cabina del UH-1H", () => {
  it("se sienta en el asiento de la derecha, el del comandante, junto a la puerta de los pilotos", async () => {
    const { raiz, grupo } = await huey();
    const ojo = ojoDelModelo(raiz, grupo);
    expect(ojo).toBeTruthy();
    // A la derecha, en la BL 18; y a media ventanilla de la puerta, de la FS 42 a la 65.
    expect(ojo!.x).toBeGreaterThan(0.4);
    expect(ojo!.x).toBeLessThan(0.5);
    expect(ojo!.z).toBeGreaterThan(deFs(48));
    expect(ojo!.z).toBeLessThan(deFs(62));
    // Sentado: unos dos metros sobre el suelo posado, el de los patines.
    const suelo = -UH_1H.ruedas[0]!.z;
    expect(ojo!.y - suelo).toBeGreaterThan(1.7);
    expect(ojo!.y - suelo).toBeLessThan(2.2);
    // Con su visera y sus instrumentos medidos: el encuadre de la cabina, con
    // el cuadro bajo de un helicóptero.
    expect(ojo!.encuadre).toBeTruthy();
    expect(ojo!.encuadre!.visera).toBeGreaterThan((18 * Math.PI) / 180);
  });

  it("trae un reloj por cada uno del cuadro plano, con los nombres que enciende el juego", () => {
    const cuenta: Record<string, number> = {};
    for (const x of instrumentosDe(UH_1H_EN_DESARROLLO)) cuenta[x] = (cuenta[x] ?? 0) + 1;
    expect(esferasDelModelo()).toEqual(cuenta);
  });

  it("los seis de vuelo, delante del comandante; la columna de motor, en el centro, a su izquierda", async () => {
    const { raiz, grupo } = await huey();
    const ojo = ojoDelModelo(raiz, grupo)!;
    const x = (n: string) => centroDe(grupo, n).x;
    const y = (n: string) => centroDe(grupo, n).y;
    // El horizonte en medio de la fila de arriba, en su cara.
    expect(Math.abs(x("reloj-ai") - ojo.x)).toBeLessThan(0.02);
    expect(x("reloj-asi")).toBeLessThan(x("reloj-ai"));
    expect(x("reloj-ai")).toBeLessThan(x("reloj-alt"));
    expect(y("reloj-dg")).toBeLessThan(y("reloj-ai"));
    // La columna, entre los dos asientos: el doble tacómetro arriba.
    for (const n of ["reloj-rotor", "reloj-par", "reloj-egt", "reloj-n1", "reloj-combustible"]) {
      expect(x(n), n).toBeGreaterThan(0);
      expect(x(n), n).toBeLessThan(x("reloj-asi"));
    }
    // El doble tacómetro arriba y, debajo, en el orden de la columna plana.
    expect(y("reloj-rotor")).toBeGreaterThan(y("reloj-par"));
    const fila = ["reloj-par", "reloj-egt", "reloj-n1", "reloj-combustible"].map(x);
    expect([...fila].sort((a, b) => a - b)).toEqual(fila);
    // Todo, por debajo de los ojos y delante de ellos.
    expect(centroDe(grupo, "visera").y).toBeLessThan(ojo.y);
    expect(centroDe(grupo, "reloj-rotor").z).toBeLessThan(ojo.z - 0.5);
  });

  it("trae los mandos de los dos puestos, y se mueven hacia donde se mueven los de verdad", async () => {
    const { raiz, grupo } = await huey();
    const m = prepararMandosDeCabina(raiz);
    expect(m).toBeTruthy();
    const cuantos = (q: string) => [...m!.cuales.values()].filter((v) => v === q).length;
    expect(cuantos("colectivo")).toBe(2);
    expect(cuantos("alabeo")).toBe(2);
    expect(cuantos("cabeceo")).toBe(2);
    expect(cuantos("guinada")).toBe(4);
    const reposo = { alabeo: 0, cabeceo: 0, guinada: 0, colectivo: 0 };
    m!.poner(reposo);
    // El colectivo, a la izquierda del asiento del comandante.
    const puno = centroDe(grupo, "colectivo-1-brazo");
    expect(puno.x).toBeLessThan(centroDe(grupo, "asiento").x);
    const ciclico = centroDe(grupo, "ciclico-1-tubo");
    const pedal = centroDe(grupo, "pedal-1-derecho-chapa");
    m!.poner({ ...reposo, colectivo: 1 });
    expect(centroDe(grupo, "colectivo-1-brazo").y).toBeGreaterThan(puno.y + 0.03);
    m!.poner({ ...reposo, cabeceo: 1 });
    expect(centroDe(grupo, "ciclico-1-tubo").z).toBeGreaterThan(ciclico.z + 0.02);
    m!.poner({ ...reposo, alabeo: 1 });
    expect(centroDe(grupo, "ciclico-1-tubo").x).toBeGreaterThan(ciclico.x + 0.02);
    m!.poner({ ...reposo, guinada: 1 });
    expect(centroDe(grupo, "pedal-1-derecho-chapa").z).toBeLessThan(pedal.z - 0.01);
  });

  it("desde el asiento se ve por el parabrisas y por la ventana del suelo, y no a través de la chapa", async () => {
    const { raiz, grupo } = await huey();
    const o = ojoDelModelo(raiz, grupo)!;
    const ojo = new Vector3(o.x, o.y, o.z);
    const piel = (f: number, w: number, x: number) => new Vector3(x, deWl(w), deFs(f));
    // Por encima de la visera, al frente: el parabrisas, sin nada delante.
    const frente = loQueTapa(raiz, grupo, ojo, ojo.clone().add(new Vector3(0, -0.6, -2.5)));
    expect(frente.distancia, String(frente.nombre)).toBeGreaterThan(2.0);
    // Por la ventana del suelo de su lado, por debajo del panel: la parte de
    // atrás, que es la que cae entre los pedales.
    const abajo = loQueTapa(raiz, grupo, ojo, piel(17, 20, 0.62));
    expect(abajo.distancia, String(abajo.nombre)).toBeGreaterThanOrEqual(abajo.hasta - 0.05);
    // Y por la ventanilla de la puerta, a la derecha.
    const puerta = loQueTapa(raiz, grupo, ojo, piel(54, 55, 1.2));
    expect(puerta.distancia, String(puerta.nombre)).toBeGreaterThanOrEqual(puerta.hasta - 0.12);
    // Entre el parabrisas y la puerta, el montante: chapa, con su forro.
    const chapa = loQueTapa(raiz, grupo, ojo, piel(38, 55, 1.2));
    expect(chapa.distancia).toBeLessThan(chapa.hasta - 0.1);
    // Y detrás, el mamparo: la cabina de carga no tiene dentro.
    const atras = loQueTapa(raiz, grupo, ojo, ojo.clone().add(new Vector3(-0.4, 0, 2)));
    expect(atras.distancia).toBeLessThan(1.2);
  });
});

// ── Lo que pintan sus relojes ─────────────────────────────────────────

/** Un lienzo que no pinta: apunta lo que se escribe. El de `cuadro-dos-vistas.test.ts`. */
function lienzoQueApunta() {
  const escrito: string[] = [];
  const estado: Record<string, unknown> = { fillStyle: "", strokeStyle: "", lineWidth: 1 };
  const g = new Proxy(estado, {
    get(obj, clave: string) {
      if (clave === "fillText") return (texto: string) => escrito.push(texto);
      if (clave === "measureText") return () => ({ width: 10 });
      if (clave in obj) return obj[clave];
      return () => undefined;
    },
    set(obj, clave: string, valor) {
      obj[clave] = valor;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { g, escrito };
}

const c = cuadroDe(UH_1H_EN_DESARROLLO);
const r = c.relojesDelRotor!;

function datos(rotor: DatosDeRelojes["rotor"]): DatosDeRelojes {
  return {
    motores: [0.7],
    flaps: 0,
    peldano: 4,
    velocidad: 80,
    pies: 300,
    fpm: 0,
    rumbo: 120,
    cabeceo: 0,
    alabeo: 0,
    derrape: 0,
    presion: { puesta: 1013, delSitio: 1013 },
    combustible: { kilos: 500, estado: "bien" },
    tren: 1,
    cuadro: c,
    rotor,
  };
}

const LECTURA = { motor: 6600, rotor: 324, par: 38.4, egt: 512.3, n1: 88.76 };

describe("los relojes de la columna del UH-1H, en la cabina", () => {
  it("el doble tacómetro lleva la escala de la turbina y la del rotor, con sus nombres, y sin lectura", () => {
    const { g, escrito } = lienzoQueApunta();
    pintarReloj(g, "rotor", -1, datos(LECTURA));
    const cifras = (e: typeof r.motor) => e.marcas.flatMap((m) => (m.cifra ? [m.cifra] : []));
    for (const x of [...cifras(r.motor), ...cifras(r.rotor)]) expect(escrito).toContain(x);
    for (const x of ["ENGINE", "ROTOR"]) expect(escrito).toContain(x);
    expect(escrito).not.toContain("6600");
  });

  it("el par, la EGT y el N1, con su escala del rotor y su lectura, y no la de un turbohélice", () => {
    for (const [que, e, lectura] of [
      ["par", r.par, "38"],
      ["egt", r.egt, "512"],
      ["n1", r.n1, "88.8"],
    ] as const) {
      const { g, escrito } = lienzoQueApunta();
      pintarReloj(g, que, 0, datos(LECTURA));
      expect(escrito, que).toEqual(expect.arrayContaining(e.marcas.flatMap((m) => (m.cifra ? [m.cifra] : []))));
      expect(escrito, que).toContain(e.rotulo);
      expect(escrito, que).toContain(lectura);
    }
  });

  it("sin lectura, las agujas en su cero y sin cifra que mienta", () => {
    const { g, escrito } = lienzoQueApunta();
    pintarReloj(g, "par", 0, datos(null));
    const deLaEscala = new Set(r.par.marcas.flatMap((m) => (m.cifra ? [m.cifra] : [])));
    expect(escrito).toContain("TORQUE");
    expect(escrito.filter((t) => !deLaEscala.has(t) && t !== r.par.rotulo && t !== r.par.unidad)).toEqual([]);
  });
});

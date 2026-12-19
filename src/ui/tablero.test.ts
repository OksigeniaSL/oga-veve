/**
 * Que el cuadro que se dibuja es **el del avión que se vuela**.
 *
 * Lo que de verdad contesta a «que cada aeronave parezca lo que es» hay que
 * mirarlo, y para eso está `scripts/verificar-cuadro.mjs`, que abre un
 * navegador y mide lo que el navegador pinta. Aquí se clavan las cosas que sí
 * se pueden comprobar sin ojos y que, mal, se notarían tarde: que cada avión
 * cae en su familia, que hay tantas agujas como motores y que el dibujo se
 * queda dentro de su caja.
 */

import { describe, expect, it } from "vitest";
import { huecosDeAviso, placaDeMatricula, Tablero } from "./tablero";
import { retratoDe } from "./retratos";
import { matriculaDe } from "../flight/matricula";
import { hayQueMoverElTrozo, marcasDeAltitud, POR_PIE } from "./cristal";
import { LUCES } from "../flight/avisos-de-cabina";
import { AERONAVES as AIRCRAFT, aeronavePorId } from "../flight/aeronaves";
import {
  ALTO_DEL_CUADRO,
  ANCHO_DEL_CUADRO,
  BANDA,
  corteDeArriba,
  familiaDe,
  VISERA,
  VISERA_FINA,
} from "./familia";

// Toda la flota, el helicóptero incluido: vive en `AERONAVES` y no en `AIRCRAFT`.
const dibujo = (id: string) => new Tablero().markup(aeronavePorId(id)!);

describe("el cuadro de cada avión", () => {
  it("lleva la caja de siempre, que es lo que lo mantiene centrado", () => {
    /*
     * La de siempre de ancho, en todos y en los cuatro peldaños; de alto, la
     * entera si la visera lleva el MCP y recortada por arriba si no: el
     * centro de lado a lado no se mueve nunca.
     */
    for (const a of AIRCRAFT) {
      for (const p of [1, 2, 3, 4]) {
        const corte = corteDeArriba(familiaDe(a), p);
        expect(new Tablero().markup(a, p)).toContain(
          `viewBox="0 ${corte} ${ANCHO_DEL_CUADRO} ${ALTO_DEL_CUADRO - corte}"`,
        );
      }
    }
  });

  /*
   * «Al abrir el panel podría verse mejor si hacemos el panel más bajo y más
   * ancho.» La franja vacía de encima de los instrumentos era la visera sin
   * nada que enseñar: en la avioneta no hay MCP y en Guyrami se esconde.
   */
  it("sin MCP que enseñar, la visera se queda fina y el cuadro, más apaisado", () => {
    const avioneta = AIRCRAFT.find((a) => familiaDe(a) === "esferas")!;
    const reactor = AIRCRAFT.find((a) => familiaDe(a) === "linea")!;
    for (const p of [1, 2, 3, 4]) {
      const t = new Tablero();
      t.markup(avioneta, p);
      expect(t.proporcion).toBeCloseTo(
        ANCHO_DEL_CUADRO / (ALTO_DEL_CUADRO - BANDA.y + VISERA_FINA),
      );
    }
    const enGuyrami = new Tablero();
    expect(enGuyrami.markup(reactor, 1)).toContain('data-visera="fina"');
    const conMcp = new Tablero();
    expect(conMcp.markup(reactor, 3)).toContain('data-visera="mcp"');
    expect(conMcp.proporcion).toBeCloseTo(ANCHO_DEL_CUADRO / ALTO_DEL_CUADRO);
    expect(enGuyrami.proporcion).toBeGreaterThan(conMcp.proporcion * 1.1);
  });

  it("y la familia que le toca por el motor que lleva", () => {
    for (const a of AIRCRAFT) {
      expect(new Tablero().markup(a)).toContain(
        `data-familia="${familiaDe(a)}"`,
      );
    }
  });

  it("una aguja por motor, en todos", () => {
    for (const a of AIRCRAFT) {
      const marcado = new Tablero().markup(a);
      // En el helicóptero de pantallas, las del FLI de su VMS: ver `ui/vms.ts`.
      // Y en el de relojes, la de su N1, una por turbina: ver `ui/relojes-del-rotor.ts`.
      expect(
        marcado.match(/data-motor-cifra="|data-vms-fli-cifra="|data-rotor-cifra="n1"/g)?.length,
        a.id,
      ).toBe(a.motores);
    }
  });

  it("el grande enseña sus cuatro columnas de N1", () => {
    const marcado = dibujo("jaz-120");
    expect(marcado.match(/data-motor-aguja="/g)).toHaveLength(4);
    expect(marcado).toContain("N1");
  });

  it("y la avioneta de un motor **sí** lleva cuentavueltas", () => {
    // Antes no lo llevaba, y era una decisión razonada que en la práctica
    // dejaba el hueco de la derecha en blanco. Un tacómetro es el primer
    // instrumento de motor que se aprende: la aguja en el verde.
    const marcado = dibujo("jaz-20");
    expect(marcado.match(/data-motor-aguja="/g)).toHaveLength(1);
    expect(marcado).toContain("RPM");
  });
});

describe("lo que lleva cada familia", () => {
  it("los de pistón, sus esferas y ninguna pantalla de navegación", () => {
    // Las seis de vuelo, el tacómetro y el depósito: el fumigador no lleva
    // flaps. Las mismas que su cabina; ver `cuadro-dos-vistas.test.ts`.
    const marcado = dibujo("jaz-25");
    expect(marcado.match(/data-dial="/g)).toHaveLength(8);
    expect(marcado).not.toContain('data-fondo="nd"');
  });

  it("el turbohélice, dos pantallas y una sola referencia de rumbo", () => {
    const marcado = dibujo("jaz-60");
    expect(marcado).toContain('data-fondo="pfd"');
    expect(marcado).toContain('data-fondo="nd"');
    // Ni cinta de rumbo además de la rosa: **una sola brújula por avión**.
    expect(marcado.match(/data-tira="hdg"/g)).toBeNull();
  });

  it("los de línea, cinta de rumbo en el horizonte y la rosa en el mapa", () => {
    const marcado = dibujo("jaz-90");
    expect(marcado.match(/data-tira="hdg"/g)).toHaveLength(1);
    expect(marcado.match(/data-cristal="rosa"/g)).toHaveLength(1);
    expect(marcado).toContain('data-fondo="eicas"');
  });

  /*
   * **La familia del helicóptero**: la retícula de la de línea con la VMS en
   * el sitio del EICAS, el helipuerto en la cinta y la radioaltura desde el
   * segundo peldaño. Ver `deHelicoptero`.
   */
  it("el helicóptero, su VMS con el FLI de cada motor y el reloj del rotor", () => {
    const marcado = dibujo("super-puma");
    expect(marcado).toContain('data-familia="helicoptero"');
    expect(marcado).toContain('data-fondo="vms"');
    expect(marcado).not.toContain('data-fondo="eicas"');
    expect(marcado.match(/data-vms-fli="/g)).toHaveLength(2);
    expect(marcado.match(/data-vms-disco="/g)).toHaveLength(2);
    expect(marcado.match(/data-vms-nf="/g)).toHaveLength(2);
    expect(marcado.match(/data-vms-nr=""/g)).toHaveLength(1);
    for (const r of [">FLI<", ">NR<", ">NF<", ">NG<", ">T4<"]) expect(marcado, r).toContain(r);
  });

  it("y en su pantalla de vuelo, el helipuerto y la radioaltura con su aparato", () => {
    const marcado = dibujo("super-puma");
    expect(marcado).toContain('class="cr__helipuerto"');
    expect(marcado).not.toContain('class="cr__pista" d=');
    expect(marcado).toMatch(/data-cristal="radio" data-desde="2"/);
    expect(dibujo("jaz-90")).toMatch(/data-cristal="radio" data-desde="4"/);
    // Sin automático no hay FMA que diga lo que hace, ni mínimos de una pista.
    expect(marcado).not.toContain('data-cristal="fma"');
  });

  it("el helicóptero, sin SPD ni HDG en la visera: no lleva automático", () => {
    const marcado = dibujo("super-puma");
    expect(marcado).not.toContain('data-mcp="spd"');
    expect(marcado).not.toContain('data-mcp="hdg"');
    // La de altitud sí, que pone su raya en la cinta y su avisador suena.
    expect(marcado).toContain('data-mcp="alt"');
  });

  it("y el MCP de la visera solo en los de línea", () => {
    expect(dibujo("jaz-120")).toContain('data-mcp="spd"');
    expect(dibujo("jaz-60")).not.toContain('data-mcp="spd"');
    expect(dibujo("jaz-60")).not.toContain('data-mcp="hdg"');
  });

  /*
   * **Y la ventanilla de altitud donde el avión la lleva**: el MCP de los
   * reactores y el preselector del turbohélice, con su rueda. Las avionetas
   * no llevan ninguna, y lo que el avión no lleva no se pinta.
   */
  it("la ventanilla ALT, con su rueda, en el turbohélice y los reactores", () => {
    for (const id of ["jaz-60", "jaz-90", "jaz-120"]) {
      expect(dibujo(id), id).toContain('data-mcp="alt"');
      expect(dibujo(id), id).toContain('data-mcp-rueda="1"');
      expect(dibujo(id), id).toContain('data-mcp-rueda="-1"');
      expect(dibujo(id), id).toContain('data-bug="alt-sel"');
    }
    for (const id of ["jaz-20", "jaz-25", "jaz-40"]) {
      expect(dibujo(id), id).not.toContain("data-mcp");
      expect(dibujo(id), id).not.toContain('data-bug="alt-sel"');
    }
  });

  it("y el T/C y el nivel del plan en la carta", () => {
    expect(dibujo("jaz-90")).toContain('data-carta="tc"');
    expect(dibujo("jaz-90")).toContain('data-cristal="crz"');
  });
});

describe("las patas del tren", () => {
  it("cinco en el grande y tres en el resto de los que lo meten", () => {
    expect(dibujo("jaz-120").match(/class="cr__tren"/g)).toHaveLength(5);
    expect(dibujo("jaz-90").match(/class="cr__tren"/g)).toHaveLength(3);
    expect(dibujo("jaz-40").match(/class="cr__tren"/g)).toHaveLength(3);
  });

  it("y ninguna en los de tren fijo, que no llevan luces de tren", () => {
    // Tres ruedas verdes en el cuadro de un entrenador de escuela son un
    // indicador que su avión de verdad no tiene. Ver `patasDe`.
    for (const id of ["jaz-20", "jaz-25"]) {
      expect(dibujo(id)).not.toContain('class="cr__tren"');
      expect(dibujo(id)).not.toContain('data-cristal="tren"');
    }
  });
});

/*
 * ── Los avisos, dentro de la visera ───────────────────────────────────────
 *
 * Cada luz tenía su sitio fijo en una columna de ocho, y ocho por veintitrés
 * píxeles son 184: la visera mide 64. De la tercera en adelante el aviso
 * salía por debajo de la banda negra, encima de los instrumentos. «El aviso
 * rojo se pone por debajo de la banda negra.»
 */
describe("el panel de avisos cabe en la visera", () => {
  const todas = LUCES.map((l) => l.id);

  it("con todas encendidas, ninguna se sale de los 64 de la visera", () => {
    const puestos = huecosDeAviso(todas);
    expect(puestos.length).toBeGreaterThan(0);
    // 20 de alto: el borde de abajo no puede pasar de la visera.
    for (const h of puestos) expect(h.y + 20).toBeLessThanOrEqual(VISERA);
  });

  it("y ninguna se mete en el MCP, que empieza en la 490", () => {
    for (const h of huecosDeAviso(todas)) expect(h.x + 96).toBeLessThan(490);
  });

  it("y la que esté encendida va a la esquina, no al hueco que le tocara", () => {
    /*
     * Lo que fallaba: la del freno es la última de la lista, así que se
     * dibujaba a y=146 —ochenta píxeles por debajo de la banda— aunque fuera
     * la única encendida.
     */
    expect(huecosDeAviso(["freno"])).toEqual([{ id: "freno", x: 8, y: 8 }]);
  });

  it("y si hubiera más de las que caben, se ven las primeras", () => {
    // `encendidas` las da por gravedad, así que las primeras son las graves.
    expect(huecosDeAviso(todas)).toHaveLength(4);
    expect(huecosDeAviso(todas).map((h) => h.id)).toEqual(todas.slice(0, 4));
  });

  it("y con la visera fina, las cuatro en fila dentro de ella", () => {
    const corte = BANDA.y - VISERA_FINA;
    const puestos = huecosDeAviso(todas, corte);
    expect(puestos).toHaveLength(4);
    for (const h of puestos) {
      expect(h.y).toBeGreaterThanOrEqual(corte);
      expect(h.y + 20).toBeLessThanOrEqual(BANDA.y);
      expect(h.x + 96).toBeLessThanOrEqual(ANCHO_DEL_CUADRO - 8);
    }
  });
});

/*
 * ── **Nunca un número solo** ──
 *
 * Una cifra sale desde el primer peldaño y su nombre desde el tercero, y en
 * medio el EICAS de Guyrami enseñaba «2050» y «4044» sin decir de qué eran.
 * La altura de la cabina se esconde con su rótulo, como la temperatura; los
 * kilos del depósito llevan el surtidor donde irá FUEL.
 */
describe("ninguna cifra sin su rótulo o su dibujo", () => {
  it("la altura de la cabina sale con CAB ALT, no antes", () => {
    for (const a of AIRCRAFT) {
      const m = /<text data-cristal="cabina"[^>]*>/.exec(new Tablero().markup(a));
      if (m) expect(m[0]).toContain('data-desde="3"');
    }
  });

  it("los kilos del depósito llevan el surtidor mientras FUEL no se lee", () => {
    for (const a of AIRCRAFT) {
      const marcado = new Tablero().markup(a);
      const deposito = marcado.split('data-cristal="combustible"')[1];
      if (!deposito) continue;
      expect(deposito.slice(0, 1600)).toMatch(/data-hasta="2" class="cr__icono"/);
    }
  });
});

/*
 * ── El depósito, en los seis y en las dos superficies ──────────────────────
 *
 * Esto es el fallo clásico de esta casa: un instrumento que existe en el
 * cuadro plano —el que se ve desde fuera— y no en las pantallas de la cabina,
 * o al revés. Ha pasado con la carta, con las cifras y con las luces del
 * tren, y las tres veces se contó jugando y no lo vio ningún test. Aquí se
 * clava lo que sí se puede clavar sin navegador: que el marcado del cuadro lo
 * lleva, y que el módulo de la cabina también lo dibuja.
 */
describe("el indicador de combustible", () => {
  it("está en el cuadro de los seis aviones", () => {
    for (const a of AIRCRAFT) {
      const marcado = new Tablero().markup(a);
      expect(marcado).toContain(">FUEL<");
      if (familiaDe(a) === "esferas") {
        // En los de pistón es una esfera, la misma que la de su cabina: la
        // aguja y el arco ámbar de la reserva, que es la meta.
        expect(marcado).toContain("data-fuel-aguja");
        expect(marcado).toMatch(/data-dial="fuel"[\s\S]*esfera__arco--ambar/);
      } else {
        expect(marcado).toContain('data-cristal="combustible"');
        expect(marcado).toContain('data-combustible="barra"');
        // Y la franja de la reserva, que es la meta hacia la que baja la barra.
        expect(marcado).toContain('data-combustible="reserva"');
      }
    }
  });

  it("y uno solo por cuadro: dos depósitos serían dos aviones", () => {
    for (const a of AIRCRAFT) {
      const marcado = new Tablero().markup(a);
      const reglas = marcado.match(/data-cristal="combustible"/g)?.length ?? 0;
      const esferas = marcado.match(/data-dial="fuel"/g)?.length ?? 0;
      expect(reglas + esferas).toBe(1);
    }
  });
});

/*
 * **La placa de la matrícula, en el cuadro de los seis**, como la llevan los
 * aviones de verdad delante de quien vuela. Y en los cuatro peldaños: no es un
 * rótulo que se lea, es la forma que la torre dice y que va pintada fuera.
 * «¿Cómo sé que soy yo?».
 */
describe("la placa de la matrícula", () => {
  it("va en el cuadro de cada avión, con la suya", () => {
    for (const a of AIRCRAFT) {
      const marcado = new Tablero().markup(a, 1);
      expect(marcado, a.id).toContain('data-hud="placa-matricula"');
      expect(marcado, a.id).toContain(matriculaDe(a.id).matricula);
    }
  });

  it("y no espera a ningún peldaño: se ve desde el primero", () => {
    expect(placaDeMatricula("ZP-ARS")).not.toContain("data-desde");
  });

  it("y cabe abajo a la izquierda, dentro del cuadro", () => {
    const m = /translate\((\d+) (\d+)\)/.exec(placaDeMatricula("ZP-ARS"))!;
    const ancho = Number(/width="(\d+)"/.exec(placaDeMatricula("ZP-ARS"))![1]);
    expect(Number(m[1]) + ancho).toBeLessThan(ANCHO_DEL_CUADRO / 2);
    expect(Number(m[2]) + 27).toBeLessThanOrEqual(ALTO_DEL_CUADRO);
  });
});

describe("la placa de las avionetas", () => {
  /*
   * En los dos peldaños de los pequeños la chapa no lleva letras, y el tercio
   * izquierdo del cuadro se quedaba vacío: las esferas se veían corridas a la
   * derecha. Lo que llena el hueco es el retrato del avión, que no es letra y
   * va en los cuatro peldaños, con su marco.
   */
  it("lleva el retrato de su avión, sin esperar a ningún peldaño", () => {
    for (const a of AIRCRAFT.filter((x) => familiaDe(x) === "esferas")) {
      const marcado = new Tablero().markup(a, 1);
      const retrato = marcado.match(/<image [^>]*>/)?.[0] ?? "";
      // El mismo fichero que en el hangar, con la huella de su imagen en el
      // nombre: ver `ui/retratos.ts`.
      expect(retrato).toContain(retratoDe(a.id));
      expect(retrato).toMatch(new RegExp(`${a.id}-[0-9a-f]{8}\\.webp`));
      expect(retrato).not.toContain("data-desde");
      const marco = marcado.match(/<rect data-fondo="placa"[^>]*>/)?.[0] ?? "";
      expect(marco).not.toContain("data-desde");
    }
  });
});

describe("la cinta de altitud, grabada a trozos", () => {
  /*
   * Se graba el trozo que rodea la altitud y no la cinta entera; lo que no
   * puede pasar es que asome su borde. Se sube de cero a cuarenta y cinco mil
   * pies de diez en diez, cambiando de trozo con la misma regla que el
   * tablero, y en cada paso la ventana tiene que caer entera dentro de las
   * marcas grabadas.
   */
  const ALTO = 380;
  const valores = (html: string) =>
    [...html.matchAll(/y1="(-?[\d.]+)"/g)].map((m) => -Number(m[1]) / POR_PIE);

  it("nunca enseña el borde del trozo", () => {
    let base = 0;
    let marcas = valores(marcasDeAltitud(base, ALTO));
    const medio = ALTO / 2 / POR_PIE;
    for (let pies = -900; pies <= 45000; pies += 10) {
      if (hayQueMoverElTrozo(pies, base, ALTO)) {
        base = Math.round(pies / 100) * 100;
        marcas = valores(marcasDeAltitud(base, ALTO));
      }
      expect(Math.min(...marcas)).toBeLessThanOrEqual(
        Math.max(-1000, pies - medio),
      );
      expect(Math.max(...marcas)).toBeGreaterThanOrEqual(pies + medio);
    }
  });

  it("y es un trozo: unas decenas de marcas y no quinientas", () => {
    expect(marcasDeAltitud(20000, ALTO).match(/<line/g)!.length).toBeLessThan(
      40,
    );
  });
});

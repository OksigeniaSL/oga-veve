/**
 * El hilo que ata los instrumentos (#83, H221): «cada instrumento tiene un
 * punto ciego, y las normas existen para cubrir los puntos ciegos». Que la
 * instructora lo cuente una vez por sesión, en crucero, solo en el avión que
 * lleva radar, TCAS y avisador de terreno, cuando en ese vuelo ya se han visto
 * dos piezas de la cadena, en sus peldaños, con su dibujo y sin pisar otra voz.
 */

import { describe, expect, it } from "vitest";
import fuenteDelJuego from "../game.ts?raw";
import { Huecos } from "../audio/turnos";
import { EN } from "../i18n/en";
import { ES_PY } from "../i18n/es-PY";
import { DIBUJOS } from "../ui/senal";
import { AIRCRAFT } from "./aircraft";
import { PELDANOS, type Peldano } from "./escalera";
import { SUPER_PUMA_EN_EL_JUEGO } from "./helicoptero-en-el-juego";
import { NOMBRA } from "./lo-que-se-nombra";
import {
  claveDelPorque,
  PorquesDeCabina,
  seCuentaEn,
  sigueValiendo,
  type LecturaDelPorque,
  type Porque,
} from "./porques-de-cabina";
import {
  llevaLosTres,
  llevaRadarMeteorologico,
  PIEZAS_PARA_EL_HILO,
  PiezasVistas,
  type LoQueSeVe,
} from "./puntos-ciegos";
import { SIN_BAJAR_POR_DEBAJO } from "./tcas";

const PIE = 0.3048;
/** Una voz: cuándo empieza y cuándo acaba, s. */
type Voz = readonly [number, number];
/** Lo que tarda la frase en decirse, s: unas cuatrocientas letras a quince por segundo. */
const DURA = 26;

interface Dicho {
  readonly que: Porque;
  readonly t: number;
  readonly pisa: boolean;
  readonly enCrucero: boolean;
  readonly enFaseDeTrabajo: boolean;
}

/**
 * **Un salto entre islas paso a paso**, como el del ADS-B: rueda, sube,
 * nivela, cruza, baja y toma. `piezas` dice cuántas piezas se han visto a
 * cada segundo del vuelo.
 */
function volar(
  porques: PorquesDeCabina,
  o: {
    losTres: boolean;
    piezas: (t: number) => number;
    voces?: readonly Voz[];
    esterilEnCrucero?: boolean;
  },
): Dicho[] {
  const dichos: Dicho[] = [];
  const huecos = new Huecos();
  const crucero = 12000 * PIE;
  const dt = 0.5;
  const voces: Voz[] = [...(o.voces ?? [])];
  const porDecir: Porque[] = [];
  let h = 0;
  let nivelado = 0;
  for (let t = 0; t < 1500; t += dt) {
    const enTierra = t < 60 || t >= 1450;
    if (t >= 60 && t < 1000) h = Math.min(crucero, h + 10 * dt);
    else if (t >= 1000) h = Math.max(0, h - 10 * dt);
    nivelado = h >= crucero && t < 1000 ? nivelado + dt : 0;
    const bajandoAlDestino = t >= 1000;
    const enCrucero = nivelado >= 20 && !bajandoAlDestino;
    const enFaseDeTrabajo = o.esterilEnCrucero === true || !enCrucero;
    const l: LecturaDelPorque = {
      enTierra,
      altitud: h,
      sobreElCampo: h,
      conPasaje: true,
      bajandoAlDestino,
      unidadesDelAire: false,
      enFaseDeTrabajo,
      enCrucero,
      llevaLosTres: o.losTres,
      piezasVistas: o.piezas(t),
    };
    const habla = voces.some(([a, b]) => t >= a && t < b);
    huecos.paso(dt, { alguienHabla: habla, megafoniaHabla: false });
    const toca = porques.paso(l);
    if (toca) porDecir.push(toca);
    for (const p of [...porDecir])
      if (!sigueValiendo(p, l)) {
        porDecir.splice(porDecir.indexOf(p), 1);
        porques.noSeConto(p);
      }
    if (!huecos.hayHueco || porDecir.length === 0) continue;
    const que = porDecir.shift()!;
    huecos.usar();
    const pisa = voces.some(([a, b]) => a < t + DURA && b > t);
    voces.push([t, t + DURA]);
    dichos.push({ que, t, pisa, enCrucero, enFaseDeTrabajo });
  }
  return dichos;
}

const delHilo = (d: readonly Dicho[]): Dicho[] => d.filter((x) => x.que === "puntosCiegos");
const dos = (): number => 2;

describe("el hilo se cuenta una vez, en crucero y con dos piezas vistas", () => {
  it("con los tres aparatos y dos piezas vistas: una vez, en crucero y fuera de la cabina estéril", () => {
    const dichos = delHilo(volar(new PorquesDeCabina(), { losTres: true, piezas: dos }));
    expect(dichos).toHaveLength(1);
    expect(dichos[0]!.enCrucero).toBe(true);
    expect(dichos[0]!.enFaseDeTrabajo).toBe(false);
  });

  it("con una sola pieza vista, no: cuatro nombres sueltos no son un hilo", () => {
    expect(PIEZAS_PARA_EL_HILO).toBe(2);
    expect(delHilo(volar(new PorquesDeCabina(), { losTres: true, piezas: () => 1 }))).toHaveLength(0);
  });

  it("espera a la segunda pieza, y se cuenta después de verla", () => {
    const dichos = delHilo(
      volar(new PorquesDeCabina(), { losTres: true, piezas: (t) => (t < 700 ? 1 : 2) }),
    );
    expect(dichos).toHaveLength(1);
    expect(dichos[0]!.t).toBeGreaterThanOrEqual(700);
  });

  it("y no vuelve en el vuelo siguiente: una vez por sesión", () => {
    const porques = new PorquesDeCabina();
    expect(delHilo(volar(porques, { losTres: true, piezas: dos }))).toHaveLength(1);
    expect(delHilo(volar(porques, { losTres: true, piezas: dos }))).toHaveLength(0);
  });

  it("en un avión sin los tres aparatos, nunca", () => {
    expect(delHilo(volar(new PorquesDeCabina(), { losTres: false, piezas: () => 4 }))).toHaveLength(0);
  });

  it("con el crucero entero en la cabina estéril, no se cuenta", () => {
    expect(
      delHilo(volar(new PorquesDeCabina(), { losTres: true, piezas: dos, esterilEnCrucero: true })),
    ).toHaveLength(0);
  });

  it("no encima de otra voz: espera a que se calle y no la pisa", () => {
    const voces: Voz[] = [
      [180, 600],
      [640, 990],
    ];
    const dichos = delHilo(volar(new PorquesDeCabina(), { losTres: true, piezas: dos, voces }));
    expect(dichos).toHaveLength(1);
    expect(dichos[0]!.pisa).toBe(false);
    expect(dichos[0]!.t).toBeGreaterThanOrEqual(600);
  });

  it("subiendo, bajando, en tierra o en la final no vale", () => {
    const crucero: LecturaDelPorque = {
      enTierra: false,
      altitud: 3500,
      sobreElCampo: 3500,
      conPasaje: true,
      bajandoAlDestino: false,
      unidadesDelAire: true,
      enFaseDeTrabajo: false,
      enCrucero: true,
      llevaLosTres: true,
      piezasVistas: 2,
    };
    expect(sigueValiendo("puntosCiegos", crucero)).toBe(true);
    expect(sigueValiendo("puntosCiegos", { ...crucero, enCrucero: false })).toBe(false);
    expect(sigueValiendo("puntosCiegos", { ...crucero, bajandoAlDestino: true })).toBe(false);
    expect(sigueValiendo("puntosCiegos", { ...crucero, enTierra: true })).toBe(false);
    expect(sigueValiendo("puntosCiegos", { ...crucero, sobreElCampo: 200 })).toBe(false);
    expect(sigueValiendo("puntosCiegos", { ...crucero, llevaLosTres: undefined })).toBe(false);
    expect(sigueValiendo("puntosCiegos", { ...crucero, piezasVistas: undefined })).toBe(false);
  });

  it("y con el ADS-B en el mismo crucero, primero el ADS-B y después el hilo, sin pisarse", () => {
    const porques = new PorquesDeCabina();
    const base: LecturaDelPorque = {
      enTierra: false,
      altitud: 3500,
      sobreElCampo: 3500,
      conPasaje: true,
      bajandoAlDestino: false,
      unidadesDelAire: false,
      enFaseDeTrabajo: false,
      enCrucero: true,
      llevaAdsB: true,
      llevaLosTres: true,
      piezasVistas: 2,
    };
    expect(porques.paso(base)).toBe("adsb");
    expect(porques.paso(base)).toBe("puntosCiegos");
    expect(porques.paso(base)).toBeNull();
  });
});

describe("solo con los aparatos que lleva el avión", () => {
  it("los cinco de turbina llevan los tres; la avioneta, el agrícola y el Seneca, ninguno", () => {
    const lleva = Object.fromEntries(AIRCRAFT.map((a) => [a.id, llevaLosTres(a)]));
    expect(lleva).toEqual({
      "jaz-20": false,
      "jaz-25": false,
      "jaz-40": false,
      "jaz-50": true,
      "jaz-60": true,
      "jaz-90": true,
      "jaz-110": true,
      "jaz-120": true,
    });
  });

  it("el helicóptero suena a turbohélice, pero no lleva ni TCAS ni avisador: sin hilo", () => {
    expect(llevaRadarMeteorologico(SUPER_PUMA_EN_EL_JUEGO)).toBe(true);
    expect(llevaLosTres(SUPER_PUMA_EN_EL_JUEGO)).toBe(false);
  });

  it("y lo que dice la frase es lo que hace el juego: el TCAS no pide bajar pegado al suelo", () => {
    expect(SIN_BAJAR_POR_DEBAJO).toBe(1100);
  });

  it("y el juego lo lee de la ficha del avión", () => {
    expect(fuenteDelJuego).toMatch(/const conLosTres = llevaLosTres\(this\.aircraft\);/);
    expect(fuenteDelJuego).toMatch(/llevaLosTres: conLosTres,\n {6}piezasVistas: this\.piezasVistas\.cuantas,/);
    expect(fuenteDelJuego).toMatch(/this\.piezasVistas\.olvidar\(\);/);
  });
});

describe("las piezas vistas en un vuelo", () => {
  const nada: LoQueSeVe = {
    enTierra: false,
    cartaALaVista: true,
    rombo: false,
    relieve: false,
    ecos: false,
    fundaQuitada: false,
  };

  it("el rombo, el relieve y los ecos cuentan en el aire; cada una, una vez", () => {
    const v = new PiezasVistas();
    v.paso({ ...nada, rombo: true });
    v.paso({ ...nada, rombo: true });
    expect(v.cuantas).toBe(1);
    v.paso({ ...nada, relieve: true });
    expect(v.cuantas).toBe(2);
    v.paso({ ...nada, ecos: true });
    expect(v.cuantas).toBe(3);
    expect(v.vista("trafico") && v.vista("relieve") && v.vista("ecos")).toBe(true);
  });

  it("en tierra no: el TCAS está en espera y la carta no pinta lo de volar", () => {
    const v = new PiezasVistas();
    v.paso({ ...nada, enTierra: true, rombo: true, relieve: true, ecos: true });
    expect(v.cuantas).toBe(0);
  });

  it("con la carta fuera de la vista, ni el relieve ni los ecos se han visto", () => {
    const v = new PiezasVistas();
    v.paso({ ...nada, cartaALaVista: false, relieve: true, ecos: true });
    expect(v.cuantas).toBe(0);
  });

  it("la funda quitada a mano cuenta, también en tierra, que es donde se quita", () => {
    const v = new PiezasVistas();
    v.paso({ ...nada, enTierra: true, fundaQuitada: true });
    expect(v.vista("vuelta")).toBe(true);
  });

  it("y se olvidan con el vuelo", () => {
    const v = new PiezasVistas();
    v.paso({ ...nada, rombo: true, relieve: true });
    v.olvidar();
    expect(v.cuantas).toBe(0);
  });

  it("y el juego las mira donde están: el rombo a la vista, el relieve de la carta y la funda de la vuelta", () => {
    expect(fuenteDelJuego).toMatch(/rombo: this\.tcas\.enPantalla\.length > 0 && this\.seVe\("trafico"\),/);
    expect(fuenteDelJuego).toMatch(/relieve: hayRelieveEnLaCarta\(\),/);
    expect(fuenteDelJuego).toMatch(/vuelta\.hecha\("pitot"\) \|\| vuelta\.hecha\("sondas"\)/);
  });
});

describe("en sus peldaños, con su dibujo y sus palabras", () => {
  const donde = (q: Porque): Peldano[] => PELDANOS.filter((p) => seCuentaEn(q, p));

  it("en los tres donde explica la instructora; en el de cabina, nada", () => {
    expect(donde("puntosCiegos")).toEqual(["dibujo", "palabra", "cifra"]);
  });

  it("una sola frase, sin cifras en ningún peldaño", () => {
    for (const p of PELDANOS) expect(claveDelPorque("puntosCiegos", p)).toBe("vuelo.porque.puntosCiegos");
  });

  it("con su texto en castellano y en inglés, y lo que cuenta es la cadena del #83", () => {
    const es = ES_PY["vuelo.porque.puntosCiegos"];
    expect(es).toBeTruthy();
    expect(EN["vuelo.porque.puntosCiegos"]).toBeTruthy();
    expect(es).not.toMatch(/\bmand(?:ar|ale|o|a)\b/i);
    // El radar no ve el aire claro: por eso el cinturón.
    expect(es).toMatch(/radar ve la lluvia/);
    expect(es).toMatch(/cinturón/);
    // El que ve a los otros aviones no ve el suelo, y al revés.
    expect(es).toMatch(/El que ve a los otros aviones no ve el suelo/);
    expect(es).toMatch(/el que ve el suelo no ve a los otros aviones/);
    // Ninguno ve la funda del pitot: por eso la vuelta al avión.
    expect(es).toMatch(/funda puesta en el pitot/);
    expect(es).toMatch(/vuelta al avión/);
    expect(es).toMatch(/tapa lo que el otro no ve/);
    // Sin números, que lo oye también quien no lee.
    expect(es).not.toMatch(/\d/);
    // No nombra nada de la pantalla: no espera a tener nada a la vista.
    expect(NOMBRA["vuelo.porque.puntosCiegos"]).toBeUndefined();
  });

  it("la tarjeta: las cuatro piezas en corro y el ojo tachado, sin palabra", () => {
    expect(DIBUJOS.puntosCiegos.startsWith("<svg ")).toBe(true);
    // La funda roja del pitot, con su cinta.
    expect(DIBUJOS.puntosCiegos).toMatch(/class="senal__roja"/);
    expect(fuenteDelJuego).toMatch(
      /this\.hud\.senal\.mostrar\("puntosCiegos", "", null, \{ segundos: 20, prioridad: 0 \}\)/,
    );
  });
});

describe("en la lista de grabar, al final y sin renumerar", () => {
  const fs = (
    globalThis as unknown as {
      process: { getBuiltinModule(nombre: string): unknown };
    }
  ).process.getBuiltinModule("node:fs") as {
    readFileSync(ruta: string, cod: string): string;
  };
  const frases = JSON.parse(fs.readFileSync("docs/voces/frases.json", "utf8")) as {
    id: string;
    voz: string;
    texto: string;
  }[];

  it("con la voz de la instructora y el texto del diccionario, detrás de las ya grabadas", () => {
    const suyas = frases.filter((f) => f.voz === "instructor");
    const donde = suyas.findIndex((f) => f.id === "vuelo.porque.puntosCiegos");
    expect(suyas[donde]?.texto).toBe(ES_PY["vuelo.porque.puntosCiegos"]);
    // La última que había al hacerlo (H219): todo lo de antes conserva su número.
    expect(donde).toBeGreaterThan(suyas.findIndex((f) => f.id === "vuelo.decididoCumplido"));
    expect(suyas.findIndex((f) => f.id === "vuelo.decididoCumplido")).toBe(1005);
  });
});

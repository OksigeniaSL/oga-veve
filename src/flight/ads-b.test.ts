/**
 * El ADS-B (#83, H199): «eso que miras en el móvil, ahora lo llevas tú». Que
 * la instructora lo cuente una vez por sesión, en crucero, fuera de la cabina
 * estéril, en sus peldaños, solo en los aviones que lo llevan de verdad y no
 * encima de otra voz; y que la tarjeta diga, desde Taguato, lo que el avión
 * emite con sus palabras.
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
  PASO_DEL_ADS_B,
  piesDelAdsB,
  PorquesDeCabina,
  seCuentaEn,
  sigueValiendo,
  type LecturaDelPorque,
  type Porque,
} from "./porques-de-cabina";

const PIE = 0.3048;
/** Una voz: cuándo empieza y cuándo acaba, s. */
type Voz = readonly [number, number];
/** Lo que tarda la frase en decirse, s: unas doscientas letras a catorce por segundo. */
const DURA = 15;

interface Dicho {
  readonly que: Porque;
  readonly t: number;
  /** Si alguna otra voz sonaba mientras se decía. */
  readonly pisa: boolean;
  readonly enCrucero: boolean;
  readonly enFaseDeTrabajo: boolean;
}

/**
 * **Un salto entre islas paso a paso**: rueda, sube, nivela, cruza, baja y
 * toma. Lo que toca espera su hueco en `Huecos`, como en el juego, y se dice
 * en cuanto lo hay. `voces` son las de los demás, que ocupan el aire.
 */
function volar(
  porques: PorquesDeCabina,
  o: {
    lleva: boolean;
    voces?: readonly Voz[];
    esterilEnCrucero?: boolean;
    conGps?: boolean;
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
      llevaAdsB: o.lleva,
      conGps: o.conGps ?? true,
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

const delAdsB = (d: readonly Dicho[]): Dicho[] => d.filter((x) => x.que === "adsb");

describe("el ADS-B se cuenta una vez, en crucero", () => {
  it("en un avión que lo lleva: una vez, en crucero y fuera de la cabina estéril", () => {
    const dichos = delAdsB(volar(new PorquesDeCabina(), { lleva: true }));
    expect(dichos).toHaveLength(1);
    expect(dichos[0]!.enCrucero).toBe(true);
    expect(dichos[0]!.enFaseDeTrabajo).toBe(false);
  });

  it("y no vuelve en el vuelo siguiente: una vez por sesión", () => {
    const porques = new PorquesDeCabina();
    expect(delAdsB(volar(porques, { lleva: true }))).toHaveLength(1);
    expect(delAdsB(volar(porques, { lleva: true }))).toHaveLength(0);
  });

  it("en un avión que no lo lleva, nunca", () => {
    expect(delAdsB(volar(new PorquesDeCabina(), { lleva: false }))).toHaveLength(0);
  });

  it("con el crucero entero en la cabina estéril, no se cuenta", () => {
    expect(delAdsB(volar(new PorquesDeCabina(), { lleva: true, esterilEnCrucero: true }))).toHaveLength(0);
  });

  it("sin GPS no dice bien dónde está, y no se cuenta", () => {
    expect(delAdsB(volar(new PorquesDeCabina(), { lleva: true, conGps: false }))).toHaveLength(0);
  });

  it("no encima de otra voz: espera a que se calle y no la pisa", () => {
    // La comandante y la torre hablando casi todo el crucero, con un hueco largo en medio.
    const voces: Voz[] = [
      [180, 600],
      [640, 990],
    ];
    const dichos = delAdsB(volar(new PorquesDeCabina(), { lleva: true, voces }));
    expect(dichos).toHaveLength(1);
    expect(dichos[0]!.pisa).toBe(false);
    expect(dichos[0]!.t).toBeGreaterThanOrEqual(600);
    expect(dichos[0]!.t).toBeLessThan(640);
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
      llevaAdsB: true,
    };
    expect(sigueValiendo("adsb", crucero)).toBe(true);
    expect(sigueValiendo("adsb", { ...crucero, enCrucero: false })).toBe(false);
    expect(sigueValiendo("adsb", { ...crucero, bajandoAlDestino: true })).toBe(false);
    expect(sigueValiendo("adsb", { ...crucero, enTierra: true })).toBe(false);
    expect(sigueValiendo("adsb", { ...crucero, sobreElCampo: 200 })).toBe(false);
    expect(sigueValiendo("adsb", { ...crucero, llevaAdsB: undefined })).toBe(false);
  });
});

describe("quién lo lleva", () => {
  it("los de más de 5.700 kg y el fumigador de fábrica; la avioneta, el Seneca y el Twin Otter no", () => {
    const lleva = Object.fromEntries(AIRCRAFT.map((a) => [a.id, a.adsB]));
    expect(lleva).toEqual({
      "jaz-20": false,
      "jaz-25": true,
      "jaz-40": false,
      "jaz-50": false,
      "jaz-60": true,
      "jaz-90": true,
      "jaz-110": true,
      "jaz-120": true,
    });
    expect(SUPER_PUMA_EN_EL_JUEGO.adsB).toBe(false);
  });

  it("y el juego lo lee de la ficha del avión", () => {
    expect(fuenteDelJuego).toMatch(/llevaAdsB: this\.aircraft\.adsB,/);
    expect(fuenteDelJuego).toMatch(/enCrucero: this\.enCruceroDeVerdad,\n {6}llevaAdsB/);
    expect(fuenteDelJuego).toMatch(/conGps: this\.hud\.mapa\.dondeSeQuedo === null,/);
  });
});

describe("en sus peldaños, con su dibujo y sus palabras", () => {
  const donde = (q: Porque): Peldano[] => PELDANOS.filter((p) => seCuentaEn(q, p));

  it("en los tres donde explica la instructora", () => {
    expect(donde("adsb")).toEqual(["dibujo", "palabra", "cifra"]);
  });

  it("con su cifra en el que lee números, y sin ella abajo", () => {
    expect(claveDelPorque("adsb", "dibujo")).toBe("vuelo.porque.adsb");
    expect(claveDelPorque("adsb", "palabra")).toBe("vuelo.porque.adsb");
    expect(claveDelPorque("adsb", "cifra")).toBe("vuelo.porque.adsbConCifras");
  });

  it("cada frase con su texto en castellano y en inglés, y lo que cuenta es lo de verdad", () => {
    for (const clave of ["vuelo.porque.adsb", "vuelo.porque.adsbConCifras"] as const) {
      expect(ES_PY[clave], clave).toBeTruthy();
      expect(EN[clave], clave).toBeTruthy();
      expect(ES_PY[clave], clave).not.toMatch(/\bmand(?:ar|ale|o|a)\b/i);
      // «Eso que miras en el móvil, ahora lo llevas tú», en el castellano de quien juega.
      expect(ES_PY[clave], clave).toMatch(/celular/);
      expect(ES_PY[clave], clave).toMatch(/ahora lo llevás vos/);
      expect(ES_PY[clave], clave).toMatch(/quién es/);
      expect(ES_PY[clave], clave).toMatch(/antenas en el suelo/);
      // No nombra nada de la pantalla: no espera a tener nada a la vista.
      expect(NOMBRA[clave]).toBeUndefined();
    }
    // AIM 4-5-7 a.: «approximately once per second»; 14 CFR 91.227 (e)(3), «at least».
    expect(ES_PY["vuelo.porque.adsbConCifras"]).toMatch(/una vez por segundo/);
    expect(ES_PY["vuelo.porque.adsbConCifras"]).toMatch(/altura.*velocidad/);
    // Abajo, sin números.
    expect(ES_PY["vuelo.porque.adsb"]).not.toMatch(/\d|\bsegundos?\b|\bpies\b/);
  });

  it("la tarjeta: el avión, la antena y el teléfono, y desde Taguato la matrícula y la altitud", () => {
    expect(DIBUJOS.adsb.startsWith("<svg ")).toBe(true);
    expect(fuenteDelJuego).toMatch(/this\.hud\.senal\.mostrar\("adsb", dice, null, \{ segundos: 10, prioridad: 0 \}\)/);
    // La identificación es la matrícula sin guion, como va en el plan.
    expect(fuenteDelJuego).toMatch(/this\.miIndicativo\.matricula\.replace\(\/\[\^A-Z0-9\]\/gi, ""\)/);
    // Y la altitud, la de presión: con 1013, no con la del sitio.
    expect(fuenteDelJuego).toMatch(/piesDelAdsB\(\s*alturaIndicada\(s\.position\.y, QNH_ESTANDAR, this\.qnhDelSitio\),/);
    // Y «ft» pegado a su cifra: en la tablet se partía y se quedaba solo abajo.
    expect(fuenteDelJuego).toMatch(/\)\}\\u00a0ft`/);
  });

  it("la altitud del ADS-B va de veinticinco en veinticinco pies", () => {
    expect(PASO_DEL_ADS_B).toBe(25);
    expect(piesDelAdsB(11000 * PIE)).toBe(11000);
    expect(piesDelAdsB(11013 * PIE)).toBe(11025);
    expect(piesDelAdsB(11010 * PIE)).toBe(11000);
    expect(piesDelAdsB(0)).toBe(0);
  });
});

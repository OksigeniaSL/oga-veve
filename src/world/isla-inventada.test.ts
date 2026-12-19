/**
 * **La isla inventada** (#14): que está en el juego como los demás, que su
 * pista lleva el número de su rumbo, que es una isla de verdad —mar alrededor,
 * cumbre, barrancos, pista en una repisa sobre el mar— y que la semilla da
 * siempre la misma.
 */

import { describe, expect, it } from "vitest";
import type { Mesh } from "three";
import {
  DEL_HANGAR,
  ISLA_YVYTY,
  oaciDe,
  SCENARIOS,
  scenarioById,
} from "./scenarios";
import { buildHeightfield, Terrain } from "./terrain";
import { designador } from "../ui/hangar";
import { DE_CADA_CAMPO } from "../ui/sellos";
import { floraDe } from "./vegetation";
import { regionDe } from "./aves";
import { delante } from "./rumbo";
import { t } from "../i18n";

const ISLA = ISLA_YVYTY;

describe("la isla inventada entra por la misma puerta", () => {
  it("está en la lista y en el hangar, en el grupo de los inventados", () => {
    expect(SCENARIOS).toContain(ISLA);
    expect(DEL_HANGAR).toContain(ISLA);
    expect(scenarioById("isla-yvyty")).toBe(ISLA);
    expect(ISLA.pais).toBe("inventado");
  });

  it("sin indicativo OACI ni aeródromo: no se inventa el de nadie", () => {
    expect(ISLA.aerodrome).toBeUndefined();
    expect(oaciDe(ISLA)).toBeNull();
  });

  it("con su nombre, su sello y su flora", () => {
    expect(t(ISLA.nameKey as never)).toBe("Isla Yvyty");
    expect(DE_CADA_CAMPO[ISLA.id]).toEqual({ tinta: "inventado", paisaje: "volcan" });
    // Ni un lapacho en medio del mar, ni un tuyuyú planeando sobre el volcán.
    expect(floraDe(ISLA).map((s) => s.name)).not.toContain("lapacho");
    expect(regionDe(ISLA)).toBeNull();
  });
});

describe("la pista lleva el número de su rumbo", () => {
  it("130° verdaderos y trece de declinación oeste: 143° magnéticos, la 14/32", () => {
    expect(ISLA.runway.heading).toBe(130);
    expect(ISLA.magneticVariation).toBe(13);
    expect(designador(ISLA)).toBe("14/32");
  });

  it("y se opera de cara al alisio, que sopla de donde apunta la 14", () => {
    const viento = ISLA.vientoDominante?.vientoDe ?? 0;
    const diferencia = Math.abs(((viento - ISLA.runway.heading + 540) % 360) - 180);
    expect(diferencia).toBeLessThan(20);
  });
});

describe("es una isla, y la misma en cada partida", () => {
  const alturas = buildHeightfield(ISLA);
  const n = ISLA.segments + 1;
  const paso = ISLA.size / ISLA.segments;
  const mitad = ISLA.size / 2;
  const nivel = ISLA.waterLevel;
  const en = (x: number, z: number): number => {
    const col = Math.round((x + mitad) / paso);
    const fila = Math.round((z + mitad) / paso);
    return alturas[fila * n + col]!;
  };

  it("la semilla da la misma isla, nudo a nudo", () => {
    const otra = buildHeightfield(ISLA);
    expect(otra).toEqual(alturas);
    // Y la de hoy, no otra: si cambia el generador, cambia la isla que todos
    // conocen, y eso tiene que ser a propósito.
    const huella = [0, 0.25, 0.5, 0.75].map((f) =>
      Math.round(alturas[Math.floor(f * n) * n + Math.floor(n / 2)]!),
    );
    // El mar al norte, la costa, la cumbre y el mar al sur, por el meridiano del centro.
    //
    // Era [0, 108, 906, 0] hasta que la isla tuvo cráter y barrancos de fondo
    // llano: el punto de la costa norte cae ahora en el cauce de uno, más
    // ancho, y la ladera de la cumbre sube con el cono más alto que hace
    // falta para que el borde del cráter quede a mil cincuenta.
    expect(huella).toEqual([0, 68, 946, 0]);
  });

  it("con mar alrededor: todo el borde del mapa es agua", () => {
    for (let i = 0; i < n; i++) {
      expect(alturas[i]!).toBeLessThan(nivel);
      expect(alturas[(n - 1) * n + i]!).toBeLessThan(nivel);
      expect(alturas[i * n]!).toBeLessThan(nivel);
      expect(alturas[i * n + n - 1]!).toBeLessThan(nivel);
    }
  });

  it("pequeña: entre un cuarto y dos tercios del mapa en seco, y la cumbre por encima de los novecientos", () => {
    let seco = 0;
    let cumbre = -Infinity;
    for (const h of alturas) {
      if (h > nivel) seco++;
      cumbre = Math.max(cumbre, h);
    }
    const parte = seco / alturas.length;
    expect(parte).toBeGreaterThan(0.25);
    expect(parte).toBeLessThan(0.67);
    expect(cumbre).toBeGreaterThan(900);
    expect(cumbre).toBeLessThan(1300);
  });

  it("con barrancos: dando la vuelta a media ladera se cruzan al menos ocho vaguadas", () => {
    // A media altura, en un anillo alrededor del centro: cada barranco es un
    // mínimo entre dos lomos. Sin ellos, el anillo sería una curva suave.
    const [cx, cz] = ISLA.isla!.centro;
    const cotas: number[] = [];
    for (let i = 0; i < 720; i++) {
      const a = (i / 720) * Math.PI * 2;
      cotas.push(en(cx + Math.cos(a) * 1900, cz + Math.sin(a) * 1500));
    }
    let vaguadas = 0;
    for (let i = 0; i < cotas.length; i++) {
      const h = cotas[i]!;
      const antes = Math.max(...[1, 2, 3, 4, 5, 6, 7, 8].map((k) => cotas[(i - k + 720) % 720]!));
      const despues = Math.max(...[1, 2, 3, 4, 5, 6, 7, 8].map((k) => cotas[(i + k) % 720]!));
      if (h <= Math.min(...[-1, 1].map((k) => cotas[(i + k + 720) % 720]!)) && antes - h > 25 && despues - h > 25)
        vaguadas++;
    }
    expect(vaguadas).toBeGreaterThanOrEqual(8);
  });

  it("la costa acaba en espuma, y solo en la isla: ninguna fotografía la trae", () => {
    const terreno = new Terrain(ISLA);
    const espuma = terreno.group.getObjectByName("rompiente") as Mesh | undefined;
    expect(espuma).toBeDefined();
    const pos = espuma!.geometry.getAttribute("position");
    const triangulos = (espuma!.geometry.index?.count ?? 0) / 3;
    // Una cinta alrededor de toda la costa, de unos pocos miles de triángulos.
    expect(triangulos).toBeGreaterThan(1000);
    expect(triangulos).toBeLessThan(20000);
    // Y pegada a la orilla de verdad: el borde de tierra de la cinta cae
    // donde el relieve cruza el nivel del mar.
    for (let i = 0; i < pos.count; i += 2 * 37) {
      expect(Math.abs(terreno.sampleHeight(pos.getX(i), pos.getZ(i)) - nivel)).toBeLessThan(1);
    }
    expect(new Terrain(scenarioById("valle-cordillera")).group.getObjectByName("rompiente")).toBeUndefined();
  });

  it("la pista va en una repisa entre el mar y la montaña", () => {
    const terreno = new Terrain(ISLA);
    const { x, z, heading } = ISLA.runway;
    expect(terreno.runwayElevation).toBeGreaterThan(20);
    expect(terreno.runwayElevation).toBeLessThan(40);
    // De través: hacia el sudoeste, el mar a menos de un kilómetro; hacia el
    // nordeste, la montaña.
    const [sx, sz] = delante(heading + 90);
    let mar = Infinity;
    for (let d = 0; d <= 1500; d += 25) {
      if (terreno.sampleHeight(x + sx * d, z + sz * d) < nivel) {
        mar = d;
        break;
      }
    }
    expect(mar).toBeLessThan(1000);
    const [nx, nz] = delante(heading - 90);
    expect(terreno.sampleHeight(x + nx * 2000, z + nz * 2000)).toBeGreaterThan(150);
  });
});

/**
 * La comprobación del banco del vuelo entero que separa lo que la instructora
 * pierde por reloj en dos montones. Ver `explicaciones-caducadas.mjs`.
 */
import { describe, expect, it } from "vitest";
import { explicacionesCaducadas, lineaDeCaducada } from "./explicaciones-caducadas.mjs";

/*
 * Lo que caducó en la medida de la H200 —Lanzarote a Fuerteventura con el JAZ
 * 60, a ×4—, como lo apunta ahora la boca: con quién hablaba y cuánto esperó.
 */
const DE_FUERTEVENTURA = [
  { t: 11.7, clave: "piloto.colacionAutorizacion@x", hablaba: "torre.canario.clearedTo@zp", sonaron: [], espero: 5.5, aguantaba: 12000 },
  { t: 258.5, clave: "vuelo.alturaDeLaTorreYMarca@vuelo.paso.velocidad.260", hablaba: "otro.pirep.ligera@e", sonaron: ["torre.canario.lineUpWait@e"], espero: 15.2, aguantaba: 4000 },
  { t: 613.7, clave: "vuelo.pediFlaps", hablaba: "torre.canario.relevo@zp", sonaron: ["torre.canario.continueApproach@zp"], espero: 13.8, aguantaba: 4000 },
  { t: 647.6, clave: "vuelo.pilotoSuelto", hablaba: "torre.canario.clearedLand@zp", sonaron: [], espero: 9.5, aguantaba: 4000 },
  { t: 647.6, clave: "vuelo.consejo.narizAbajoMarca", hablaba: "torre.canario.clearedLand@zp", sonaron: [], espero: 9.4, aguantaba: 4000 },
  { t: 666.4, clave: "vuelo.paso.senda", hablaba: "torre.canario.aterrizar@zp", sonaron: ["torre.canario.clearedLand@zp"], espero: 14.6, aguantaba: 4000 },
];

describe("lo que la instructora pierde por reloj", () => {
  it("lo que vale mientras sea verdad, y los pasos de la cadena, son un fallo", () => {
    const suyas = explicacionesCaducadas(DE_FUERTEVENTURA);
    // La colación es del piloto, no de la instructora.
    expect(suyas.map((c) => c.clave.replace(/@.*$/, ""))).toEqual([
      "vuelo.alturaDeLaTorreYMarca",
      "vuelo.pediFlaps",
      "vuelo.pilotoSuelto",
      "vuelo.consejo.narizAbajoMarca",
      "vuelo.paso.senda",
    ]);
    expect(suyas.filter((c) => c.monton === "vale").map((c) => c.clave.replace(/@.*$/, ""))).toEqual([
      "vuelo.alturaDeLaTorreYMarca",
      "vuelo.pilotoSuelto",
      "vuelo.consejo.narizAbajoMarca",
      "vuelo.paso.senda",
    ]);
  });

  it("y lo que es de un instante, no", () => {
    const suyas = explicacionesCaducadas([
      { t: 1736.6, clave: "vuelo.corregido", hablaba: "torre.canario.clearedLand@zp", sonaron: [], espero: 4.2, aguantaba: 4000 },
      { t: 1745.2, clave: "vuelo.corregido~4", hablaba: "nadie", sonaron: [], espero: 4.1, aguantaba: 4000 },
    ]);
    expect(suyas.map((c) => c.monton)).toEqual(["instante", "instante"]);
    // Ni el gas que se suelta se toma por un paso, ni un paso por el gas.
    expect(explicacionesCaducadas([{ clave: "vuelo.paso.gasTuyo" }])[0]?.monton).toBe("vale");
  });

  /*
   * La tarjeta del tractor (H214), como la apuntó la boca: llegando a la GA 2
   * con el JAZ 20, y saliendo de Los Rodeos con el JAZ 90 en Guyrami y en
   * Taguató. Lo del pasador es de un instante.
   */
  it("y la tarjeta del tractor tampoco puede caerse por reloj", () => {
    const suyas = explicacionesCaducadas([
      { t: 386.2, clave: "vuelo.remolqueDeEspaldas", hablaba: "torre.canario.clearedTakeoff@ec", sonaron: [], espero: 4, aguantaba: 4000 },
      { t: 18, clave: "vuelo.remolque", hablaba: "nadie", sonaron: ["torre.canario.destino@ec"], espero: 6.5, aguantaba: 4000 },
      { t: 26.4, clave: "vuelo.remolqueArranca", hablaba: "torre.canario.destino@ec", sonaron: ["torre.canario.clearedTo@ec"], espero: 11.5, aguantaba: 4000 },
      { t: 30, clave: "vuelo.remolqueSuelta", hablaba: "nadie", sonaron: [], espero: 4.1, aguantaba: 4000 },
    ]);
    expect(suyas.map((c) => c.monton)).toEqual(["vale", "vale", "vale", "instante"]);
  });

  it("la línea dice detrás de quién, qué sonó y cuánto esperó", () => {
    expect(lineaDeCaducada(DE_FUERTEVENTURA[3])).toBe(
      "647.6 s vuelo.pilotoSuelto · hablaba torre.canario.clearedLand · esperó 9.5 s · aguantaba 4 s",
    );
    // Lo que no tiene reloj llega del navegador como null.
    expect(lineaDeCaducada({ t: 1, clave: "x", hablaba: "y", sonaron: ["z@a"], espero: 2, aguantaba: null })).toBe(
      "1 s x · hablaba y · sonaron z · esperó 2 s · aguantaba sin reloj",
    );
  });
});

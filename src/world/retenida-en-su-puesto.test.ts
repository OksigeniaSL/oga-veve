/**
 * **La avioneta de la GA 2 que la torre retiene espera en su puesto, no en la W** (ADR 0025, enmienda H161). La W es
 * la única calle de la GA 2 y por ella llega quien juega desde la H159: una avioneta suelta y parada en ella, con el
 * motor en marcha, se la encontraba delante, y en la mesa de la H160 una de esas esperas pasó de los cinco minutos.
 * Lo de verdad: no se la saca del puesto si no va a poder rodar.
 *
 * Con la frecuencia, el turno y el tráfico de Los Rodeos montados como en el juego, quien juega parado en el AG1 y la
 * palanca del banco como la de `game.ts` (sentarla con `RETENIDO`, sacarla con la frecuencia). Ver
 * `remolcandoHastaSuCalle`, `quienDejaLaPistaPorSuRaya` y `quienTapaSuSalida` en `trafico.ts`.
 */
import { describe, expect, it } from "vitest";
import { categoriaDeEstela } from "../flight/estela";
import { Frecuencia, RETENIDO } from "../flight/radio";
import { TurnoDePista } from "../flight/turno-de-pista";
import type { Aerodrome } from "./aerodrome";
import { conSuAerodromo, SCENARIOS } from "./scenarios";
import { sueloDelTrafico } from "./suelo-del-trafico";
import { crearTrafico, PONE_EN_MARCHA, tiposDelCampo } from "./trafico";

/** El paso del reloj, s: como a tiempo real, a la mitad de fotogramas. */
const DT = 1 / 30;

const dados = (semilla: number) => {
  let x = semilla >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0), x / 4294967296);
};

describe("Los Rodeos, la avioneta de la GA 2 retenida (H161)", async () => {
  const esc = await conSuAerodromo(SCENARIOS.find((e) => e.id === "tenerife-norte")!);
  const aero = esc.aerodrome as Aerodrome;
  const cota = aero.elevationM ?? 0;
  const puesto = (ref: string) => aero.parkingPositions!.find((p) => p.ref === ref)!;
  const ag1 = puesto("AG1");
  /** El eje de la W de verdad, sin las rayas solo pintadas. */
  const w = aero.taxiways.filter((t) => t.ref === "W" && !t.soloPintada);
  const aLaW = (x: number, y: number): number => {
    let d = Infinity;
    for (const t of w)
      for (let i = 1; i < t.path.length; i++) {
        const [a, b] = [t.path[i - 1]!, t.path[i]!];
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const l2 = dx * dx + dy * dy;
        const k = l2 > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0;
        d = Math.min(d, Math.hypot(a[0] + dx * k - x, a[1] + dy * k - y));
      }
    return d;
  };

  /**
   * Sienta una avioneta en `ref`, trae antes a uno a aterrizar si `traer`, y a los `sacaEn` s la saca como la palanca
   * del banco: la frecuencia dice su «rodando» cuando puede. Devuelve lo más que estuvo quieta y suelta en la W, y
   * dónde estaba cada vez que dijo su llamada «en su puesto».
   */
  const volar = (ref: string, cabecera: number, semilla: number, traer: boolean, sacaEn: number, dura: number) => {
    const pista = { ...esc.runway, heading: cabecera };
    const suelo = sueloDelTrafico(aero, pista, aero.runways[0]?.widthM ?? 45)!;
    const radio = new Frecuencia(dados(semilla), aero.id);
    const trafico = crearTrafico(pista, cota, "ala-alta", "izquierda", 1, undefined, {
      tipos: tiposDelCampo(aero.id, pista.length),
      /*
       * Tu puesto con tus alas, como en `game.ts` (H162): sin ellas, `puestoLibre` daba todos por cogidos, y el que
       * llegaba se buscaba puesto sin mirar a los demás; desde que llega a la GA 2, al AG7 con la otra sentada en él.
       */
      tierra: () => ({ suelo, alto: () => cota, tuPuesto: { x: ag1.xy[0], z: -ag1.xy[1], semiala: 5.5 } }) as never,
      quienJuega: () =>
        ({
          alUmbral: null,
          enLaPista: false,
          enTierra: { x: ag1.xy[0], z: -ag1.xy[1], separacion: 6, porDondeVa: [], esperandoLaPista: false },
        }) as never,
    });
    const turno = new TurnoDePista({
      radio,
      boca: { retirar: () => {}, espera: () => false, esperaAlguna: () => false },
      trafico: () => trafico as never,
      torre: () => true,
      privado: () => false,
      alUmbral: () => Infinity,
      alto: () => 0,
      enTierra: () => true,
      miEstela: () => categoriaDeEstela(1000),
      decirAOtro: () => null,
      autorizarte: () => {},
      mandarteAlAire: () => {},
      sabeRetener: () => true,
    } as never);
    const oir = () => turno.oir(DT, { fase: "estacionado", deDia: true, instructorHablando: false });
    for (let t = 0; t < 3; t += DT) oir();
    const m = radio.apartarParaElBanco()!;
    trafico.paraElBanco(m, "avioneta", { x: puesto(ref).xy[0], z: -puesto(ref).xy[1] });
    trafico.anuncia(m, RETENIDO);
    if (traer) radio.traerAAterrizar();
    let reloj = 0;
    let sacada = false;
    let quieta = { x: NaN, y: NaN, desde: 0, enLaW: false };
    let enLaW = 0;
    const llamadas: { recorrido: number; conTractor: boolean }[] = [];
    let rueda = false;
    let antes: { rumbo: number; conTractor: boolean } | null = null;
    let giraAlSoltarla = 0;
    for (; reloj < dura; reloj += DT) {
      if (!sacada && reloj >= sacaEn) {
        sacada = true;
        // Como `sacarDelPuestoParaBanco` en `game.ts`.
        radio.sacarARodar(m);
        const t = trafico as unknown as { esperaSuRemolque?: (m: string) => boolean };
        if (!t.esperaSuRemolque?.(m)) trafico.anuncia(m, "otro.rodando");
      }
      const dice = oir();
      const d = trafico.porDentro().find((x) => x.matricula === m);
      if (dice?.de.matricula === m && dice.enSuPuesto && dice.voz !== "torre" && d)
        llamadas.push({ recorrido: d.recorrido, conTractor: d.conTractor });
      if (!d || d.camino !== "salida") continue;
      const q = trafico.quienes().find((x) => x.matricula === m)!;
      // Y al irse el tractor, mirando como la dejó: ver `PASADO_EL_REMOLQUE`.
      if (antes?.conTractor && !d.conTractor)
        giraAlSoltarla = Math.max(giraAlSoltarla, Math.abs(((q.rumbo - antes.rumbo + 540) % 360) - 180));
      antes = { rumbo: q.rumbo, conTractor: d.conTractor };
      const [x, y] = [q.x, -q.z];
      const suelta = !d.conTractor && aLaW(x, y) < 3 && d.recorrido > 3;
      if (d.recorrido > 100) rueda = true;
      if (Math.hypot(quieta.x - x, quieta.y - y) > 0.05 || quieta.enLaW !== suelta) quieta = { x, y, desde: reloj, enLaW: suelta };
      else if (suelta) enLaW = Math.max(enLaW, reloj - quieta.desde);
    }
    return { enLaW, llamadas, rueda, giraAlSoltarla };
  };

  /*
   * Lo más que puede estar quieta y suelta en la W: su rato de arrancar y lo que tarde la frecuencia en darle la
   * palabra. Retenida en la W eran de dos a tres minutos.
   */
  const COMO_MUCHO = PONE_EN_MARCHA + 6;

  it("con uno ya en el circuito: la retienen en su puesto, enganchada, y no se la saca hasta que puede rodar", () => {
    const pista = esc.runway.heading;
    for (const ref of ["AG4", "AG7"])
      for (const semilla of [4, 6]) {
        const caso = `${ref}, semilla ${semilla}`;
        /*
         * Cuatrocientos segundos de juego para verla rodar. Eran 340, y del AG4 rodaba sus cien metros a los 334,8; desde que
         * el tractor del que llega a la GA 2 viene rodando a la W (H163), que la tiene ocupada unos quince segundos más, a los
         * 349,7 y los 353,6. Es lo que se mira, no un umbral: esos siguen igual.
         */
        const r = volar(ref, pista, semilla, true, 10, 400);
        expect(r.llamadas.length, caso).toBeGreaterThan(0);
        for (const l of r.llamadas) {
          expect(l.recorrido, caso).toBeLessThan(0.5);
          expect(l.conTractor, caso).toBe(true);
        }
        expect(r.enLaW, caso).toBeLessThan(COMO_MUCHO);
        expect(r.rueda, caso).toBe(true);
        expect(r.giraAlSoltarla, caso).toBeLessThan(3);
      }
  });

  it("y el que aparece mientras se la remolca o arranca espera a llamar: no la retienen en la W", () => {
    for (const cabecera of [esc.runway.heading, (esc.runway.heading + 180) % 360])
      for (const ref of ["AG4", "AG7"])
        for (const semilla of [2, 4]) {
          const caso = `${ref} por el ${cabecera.toFixed(0)}, semilla ${semilla}`;
          const r = volar(ref, cabecera, semilla, false, 4, 200);
          expect(r.enLaW, caso).toBeLessThan(COMO_MUCHO);
          expect(r.rueda, caso).toBe(true);
          expect(r.giraAlSoltarla, caso).toBeLessThan(3);
        }
  });
});

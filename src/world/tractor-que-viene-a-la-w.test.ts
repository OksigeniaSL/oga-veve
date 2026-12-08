/**
 * **Lo que quedaba de la GA 2 de Los Rodeos** (ADR 0025, enmienda H163): la tarjeta del tractor, con su voz, y el tractor
 * de la llegada, que viene rodando desde donde espera en la GA 2 hasta la rueda de morro de quien ha parado en la W. Hasta
 * la H162 la tarjeta decía «nos lleva a la raya», sin grabar, y el tractor aparecía enganchado en el mismo fotograma en
 * que se apagaba.
 */
import { describe, expect, it } from "vitest";
import { AIRCRAFT } from "../flight/aircraft";
import { ES_PY as es } from "../i18n/es-PY";
import { EN as en } from "../i18n/en";
import juego from "../game.ts?raw";
import { Remolque, SE_ENGANCHA, vector, type PuntoXZ } from "./remolque";
import { porDondeVieneElTractor, RECULA_EN_LA_CALLE, remolqueDesdeSuCalle, tractorSinPisarANadie } from "./remolque-hasta-la-calle";
import { pavimentoDibujado } from "./rodaje";
import { MORRO_DEL_TRAFICO, morroDe } from "./rueda-de-morro";
import { conSuAerodromo, SCENARIOS } from "./scenarios";
import { sueloDelTrafico, type EnElPlano } from "./suelo-del-trafico";
import { crearTrafico, TIPOS, type EnTierra } from "./trafico";

const { readFileSync } = (
  globalThis as unknown as { process: { getBuiltinModule(nombre: string): unknown } }
).process.getBuiltinModule("node:fs") as { readFileSync(ruta: string, cod: string): string };

const PASO = 1 / 30;
const CLAVES = ["vuelo.remolqueHaciaDelante", "vuelo.remolqueDeEspaldas"] as const;

describe("Los Rodeos, la GA 2: la tarjeta del tractor con su voz, y el tractor que llega rodando (H163)", async () => {
  const esc = await conSuAerodromo(SCENARIOS.find((e) => e.id === "tenerife-norte")!);
  const aero = esc.aerodrome!;
  const cota = aero.elevationM ?? 0;
  const ga2 = aero.parkingPositions!.filter((p) => p.aip?.conTractorHasta === "W");
  const pavimento = pavimentoDibujado(aero);
  const enEl = (ref: string): EnElPlano => {
    const p = aero.parkingPositions!.find((q) => q.ref === ref)!;
    return { x: p.xy[0], z: -p.xy[1] };
  };
  /** Lo que hay de `p` al avión que pudiera estar aparcado en cada otro puesto de la GA 2: a su punto, m. */
  const aLosOtros = (p: PuntoXZ, suyo: string) =>
    Math.min(...ga2.filter((q) => q.ref !== suyo).map((q) => Math.hypot(p.x - q.xy[0], p.z + q.xy[1])));

  it("la tarjeta dice lo que pasa, con su frase grabada en la voz de la instructora", () => {
    const frases = JSON.parse(readFileSync("docs/voces/frases.json", "utf8")) as { id: string; voz: string; texto: string }[];
    const manifiesto = JSON.parse(readFileSync("data/voces/instructor/manifiesto.json", "utf8")) as {
      piezas: Record<string, { ms: number }>;
      recetas: Record<string, string[]>;
    };
    for (const clave of CLAVES) {
      expect(es[clave], clave).toBeTruthy();
      expect((en as Record<string, string>)[clave], clave).toBeTruthy();
      const fila = frases.find((f) => f.id === clave);
      expect(fila?.voz, clave).toBe("instructor");
      expect(fila?.texto, clave).toBe(es[clave]);
      // Horneada, con su receta: si no, en el Brave de Linux, que no tiene voces del sistema, la tarjeta es muda.
      expect(manifiesto.recetas[clave], clave).toEqual([clave]);
      expect(manifiesto.piezas[clave]?.ms, clave).toBeGreaterThan(1000);
    }
    // Cortas y con calma, como las del empuje: menos de setenta letras y no más de veintiuna por segundo.
    for (const clave of CLAVES) {
      expect(es[clave].length, clave).toBeLessThan(70);
      expect(es[clave].length / (manifiesto.piezas[clave]!.ms / 1000), clave).toBeLessThan(21);
    }
    expect(es["vuelo.remolqueHaciaDelante"]).toMatch(/calle/);
    expect(es["vuelo.remolqueDeEspaldas"]).toMatch(/de espaldas/);
    // Y la tarjeta del tractor de la GA 2 las usa: la de la vuelta a la raya ya no.
    const tarjeta = juego.slice(juego.indexOf("private tarjetaDelRemolque("), juego.indexOf("private elRemolqueLlevaLaSalida("));
    expect(tarjeta).toContain('clave: "vuelo.remolqueDeEspaldas"');
    expect(tarjeta).toContain('clave: "vuelo.remolqueHaciaDelante"');
    expect(tarjeta).not.toContain("vuelo.tractorALaRaya.tarjeta");
  });

  it("la ficha dice por dónde viene el tractor de la GA 2, y viene por el pavimento sin pasar junto a nadie aparcado", () => {
    for (const p of ga2) {
      const desde = porDondeVieneElTractor(aero, enEl(p.ref!));
      expect(desde, p.ref!).not.toBeNull();
      for (const q of desde!) expect(pavimento([q.x, -q.z]), `${p.ref}: (${q.x}, ${-q.z})`).toBe(true);
    }
  });

  it("al llegar, de cada puesto y con el JAZ 20 y el JAZ 40: viene rodando, recula, se engancha y espera a que se le pida", () => {
    for (const id of ["jaz-20", "jaz-40"])
      for (const p of ga2) {
        const caso = `${id} al ${p.ref}`;
        const a = AIRCRAFT.find((x) => x.id === id)!;
        const morro = morroDe(a);
        const puesto = enEl(p.ref!);
        const r0 = remolqueDesdeSuCalle(aero, puesto, a, morro, pavimento);
        expect(r0, caso).not.toBeNull();
        const { empuje } = r0!;
        const medidas = { batalla: a.batalla, envergadura: a.wingSpan, rueda: morro.rueda };
        const desde = porDondeVieneElTractor(aero, puesto)!;
        const r = new Remolque(empuje, medidas, null, { desde, recula: RECULA_EN_LA_CALLE });
        expect(r.fase, caso).toBe("llegando");
        expect(tractorSinPisarANadie(aero, r.caminoHastaLaRueda, puesto, pavimento), caso).toBe(true);
        const rueda = r.ruedaDeMorro;
        const avion0 = r.avion;
        // Sale de lejos: de la losa delante del hangar, a más de veinte metros de la rueda de morro.
        expect(Math.hypot(r.tractor.x - rueda.x, r.tractor.z - rueda.z), caso).toBeGreaterThan(20);
        let peor = Infinity;
        let llego = -1;
        let enganchado = -1;
        for (let t = 0; t < 120; t += PASO) {
          r.paso(PASO);
          if (r.fase === "llegando") {
            // Mientras viene, el avión quieto, la persona en el tractor y nada enganchado.
            expect(r.personaALaVista, caso).toBe(false);
            expect(r.enganchado, caso).toBe(false);
            peor = Math.min(peor, aLosOtros(r.tractor, p.ref!));
            expect(pavimento([r.tractor.x, -r.tractor.z]), `${caso}: tractor fuera en (${r.tractor.x.toFixed(1)}, ${(-r.tractor.z).toFixed(1)})`).toBe(true);
          } else if (llego < 0) llego = t;
          if (r.fase === "enganchado" && enganchado < 0) enganchado = t;
          expect(Math.hypot(r.avion.x - avion0.x, r.avion.z - avion0.z), caso).toBeLessThan(1e-6);
        }
        expect(llego, `${caso}: llega`).toBeGreaterThan(5);
        expect(enganchado - llego, caso).toBeGreaterThanOrEqual(SE_ENGANCHA - 2 * PASO);
        // Y se queda enganchado, sin empujar, hasta que se le pide.
        expect(r.fase, caso).toBe("enganchado");
        expect(peor, `${caso}: a un puesto de otro`).toBeGreaterThan(4);
        // Enganchado delante del morro, mirando como el avión, con la cuna en la rueda.
        const v = vector(r.avion.rumbo);
        expect((r.tractor.x - rueda.x) * v.x + (r.tractor.z - rueda.z) * v.z, caso).toBeGreaterThan(0);
        r.empezar();
        for (let t = 0; t < 120 && !r.acabado; t += PASO) r.paso(PASO);
        expect(r.acabado, `${caso}: lo mete`).toBe(true);
        expect(r.empujado, caso).toBeCloseTo(empuje.largo, 2);
      }
  });

  it("en el juego, la llave y la tarjeta no piden el tractor mientras viene, y lo que trae la ficha es lo que usa", () => {
    const engancha = juego.slice(juego.indexOf("private engancharALaLlegada("), juego.indexOf("private quitarElRemolque("));
    expect(engancha).toContain("porDondeVieneElTractor(aero");
    expect(engancha).toContain("tractorSinPisarANadie(");
    // Mientras viene, la tarjeta del tractor va sin tocar: sin tecla ni acción. Y no se acerca con la hélice girando.
    expect(juego).toContain("sinTocar: r.fase !== \"enganchado\" || this.paraEmpujar !== null");
    expect(juego).toMatch(/: delRemolque\?\.sinTocar\s*\?\s*null/);
    // Y callada mientras viene: «tocá el tractor» se dice cuando ya se puede tocar.
    expect(juego).toMatch(/!soloLaTarjetaTrasIrse &&[\s\S]{0,400}!delRemolque\?\.sinTocar\s*\)\s*this\.instructor\.decir\(frase, clave\)/);
    const paso = juego.slice(juego.indexOf("private empujarElAvion("), juego.indexOf("private empujarElAvion(") + 3000);
    expect(paso).toContain("r.puedeLlegar = !this.input.controls.engineOn && this.giroDeHelice < HELICE_QUIETA");
  });

  /*
   * **Y su voz vale mientras sea esa la tarjeta** (H214): sin reloj, como la de la fase, y la retira en cada fotograma la
   * misma regla que dice qué tarjeta va, también con la fase callada. Ver `esLaTarjetaDelTractor` en `audio/boca.ts`.
   */
  it("y la voz de la tarjeta la retira el juego cuando la tarjeta deja de ir, en cada fotograma", () => {
    const desde = juego.indexOf("private avanzarPlan(");
    const plan = juego.slice(desde, juego.indexOf("this.engancharALaLlegada();", desde));
    expect(plan).toContain("this.retirarLaVozDelTractorQueYaNoSeVe(vista);");
    const regla = juego.slice(
      juego.indexOf("private retirarLaVozDelTractorQueYaNoSeVe("),
      juego.indexOf("private elRemolqueLlevaLaSalida("),
    );
    expect(regla).toContain("this.tarjetaDelRemolque(vista)");
    expect(regla).toContain("conSusMotores(tarjeta.clave");
    expect(regla).toContain("BOCA.retirar((c) => yaNoVaLaTarjetaDelTractor(c, laQueVa))");
    expect(regla).toContain("this.faseTrasElCrosscheck = null");
  });

  it("y al tráfico: la avioneta para en la W, y el tractor le viene rodando desde la GA 2 antes de meterla de espaldas", () => {
    const suelo = sueloDelTrafico(aero, esc.runway, aero.runways[0]?.widthM ?? 45, 6, () => 40)!;
    const tu: EnTierra = { ...enEl("AG1"), separacion: 12, porDondeVa: [], esperandoLaPista: false };
    const trafico = crearTrafico(esc.runway, cota, "ala-alta", "izquierda", 1, undefined, {
      tipos: [TIPOS.avioneta],
      quienJuega: () => ({ alUmbral: null, enLaPista: false, enTierra: tu }),
      tierra: () => ({ suelo, alto: () => cota, tuPuesto: { ...enEl("AG1"), semiala: 5.5 } }),
    });
    trafico.anuncia("EC-BCO", "otro.enCola", true);
    let primero: { x: number; z: number; fase: string } | null = null;
    let enLaParada: { x: number; z: number } | null = null;
    let seMueveAntes = 0;
    let hastaEngancharse = 0;
    let aparcada = false;
    for (let t = 0; t < 700 && !aparcada; t += 0.1) {
      trafico.paso(0.1);
      const q = trafico.quienes().find((x) => x.matricula === "EC-BCO");
      const d = trafico.porDentro().find((x) => x.matricula === "EC-BCO");
      if (!q || !d) break;
      if (d.tractor && !primero) {
        primero = d.tractor;
        enLaParada = { x: q.x, z: q.z };
      }
      if (enLaParada && d.tractor && d.tractor.fase !== "empujando" && d.tractor.fase !== "frenado" && !/solt|apart|anda|salud|libre/.test(d.tractor.fase)) {
        seMueveAntes = Math.max(seMueveAntes, Math.hypot(q.x - enLaParada.x, q.z - enLaParada.z));
        if (d.tractor.fase === "llegando" || d.tractor.fase === "enganchando") hastaEngancharse += 0.1;
      }
      const morro = MORRO_DEL_TRAFICO.avioneta.rueda;
      const r = (q.rumbo * Math.PI) / 180;
      const ag7 = enEl("AG7");
      if (Math.hypot(q.x + Math.sin(r) * morro - ag7.x, q.z - Math.cos(r) * morro - ag7.z) < 0.5) aparcada = true;
    }
    expect(primero, "se le pone un tractor").not.toBeNull();
    expect(primero!.fase).toBe("llegando");
    // Viene de lejos, no aparece delante del morro.
    expect(Math.hypot(primero!.x - enLaParada!.x, primero!.z - enLaParada!.z)).toBeGreaterThan(20);
    // Mientras viene y se engancha, la avioneta no se mueve; y tarda lo que tarda en venir.
    expect(seMueveAntes).toBeLessThan(0.05);
    expect(hastaEngancharse).toBeGreaterThan(SE_ENGANCHA + 5);
    expect(aparcada, "y la mete en el AG7").toBe(true);
  });
});

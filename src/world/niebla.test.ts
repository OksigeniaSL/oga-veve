import { describe, expect, it } from "vitest";
import { ShaderChunk, ShaderLib, UniformsLib, UniformsUtils } from "three";
import {
  colorDeLaNieblaHacia,
  instalarNiebla,
  NIEBLA_HACIA_EL_SOL,
  NIEBLA_LEJOS_DEL_SOL,
  ponerNieblaDelSol,
  SOL_EN_EL_HORIZONTE,
  TROZOS_DE_NIEBLA,
} from "./niebla";
import { nieblaConDensidadPropia } from "./cumulonimbo";
import { GLSL_DE_LUCES } from "./material-de-luces";
import { GLSL_DEL_CIELO } from "./sky";

const trozos = ShaderChunk as unknown as Record<string, string>;
const plantillas = ShaderLib as unknown as Record<
  string,
  { uniforms: Record<string, { value: unknown }>; vertexShader: string; fragmentShader: string }
>;

describe("la bruma por distancia y por dirección", () => {
  it("cuenta la distancia del ojo al punto, no la profundidad en la vista", () => {
    const f = TROZOS_DE_NIEBLA.fog_fragment;
    expect(f).toContain("float nieblaLejos = length( vNieblaRayo );");
    expect(f).toContain("fogDensity * fogDensity * nieblaLejos * nieblaLejos");
    expect(f).not.toContain("vFogDepth * vFogDepth");
    // El rayo, en el vértice: lineal en la posición, para que se reparta bien.
    expect(TROZOS_DE_NIEBLA.fog_vertex).toContain("vNieblaRayo = mvPosition.xyz * mat3( viewMatrix );");
    // Y lo que leen las nubes, el cumulonimbo y las luces, sigue escrito.
    expect(TROZOS_DE_NIEBLA.fog_vertex).toContain("vFogDepth = - mvPosition.z;");
  });

  it("y el agua y el mar de la cúpula la cuentan igual, para que la costa no se note", () => {
    expect(GLSL_DEL_CIELO.agua).toContain("fogDensity * fogDensity * alOjo * alOjo");
    expect(GLSL_DEL_CIELO.fragmento).toContain("fogDensity * fogDensity * lejos * lejos");
    expect(GLSL_DEL_CIELO.fragmento).not.toContain("vVista");
  });

  it("sin sus uniforms, el trozo es la niebla de siempre: ni NaN ni negro", () => {
    /*
     * El primer fallo del catálogo de la skill: un material que compila el
     * trozo nuevo sin recibir sus uniforms los tiene a cero. Con cero, el
     * color es `fogColor` tal cual, y lo de la dirección no se calcula.
     */
    const f = TROZOS_DE_NIEBLA.fog_fragment;
    expect(f).toContain("vec3 colorDeLaNiebla = fogColor;");
    expect(f).toContain("if ( nieblaLejosDelSol.a > 0.5 )");
    // La dirección solo si tiene largo, y la potencia de algo entre 0 y 1.
    expect(f).toContain("nieblaL > 1e-3");
    expect(f).toMatch(/clamp\( dot\( nieblaH \/ nieblaL, solEnElHorizonte \) \* 0\.5 \+ 0\.5, 0\.0, 1\.0 \)/);
    NIEBLA_LEJOS_DEL_SOL.fill(0);
    NIEBLA_HACIA_EL_SOL.fill(0);
    SOL_EN_EL_HORIZONTE.fill(0);
    expect(colorDeLaNieblaHacia({ x: 1, z: 0 }, [0.4, 0.5, 0.6])).toEqual([0.4, 0.5, 0.6]);
  });

  it("hacia el sol, el horizonte de debajo del sol; de espaldas, el de enfrente", () => {
    const lejos = { r: 0.6, g: 0.55, b: 0.72 };
    const hacia = { r: 1, g: 0.66, b: 0.3 };
    ponerNieblaDelSol(lejos, hacia, { x: 0, z: -3 });
    const deFrente = colorDeLaNieblaHacia({ x: 0, z: -10 }, [0, 0, 0]);
    const deEspaldas = colorDeLaNieblaHacia({ x: 0, z: 10 }, [0, 0, 0]);
    const deLado = colorDeLaNieblaHacia({ x: 10, z: 0 }, [0, 0, 0]);
    expect(deFrente[0]).toBeCloseTo(hacia.r, 6);
    expect(deFrente[2]).toBeCloseTo(hacia.b, 6);
    expect(deEspaldas[0]).toBeCloseTo(lejos.r, 6);
    expect(deEspaldas[2]).toBeCloseTo(lejos.b, 6);
    // De lado, sobre todo lo de enfrente: el calor es un lóbulo, no medio cielo.
    expect(deLado[2]).toBeGreaterThan((lejos.b + hacia.b) / 2);
    // Y con el sol en el cenit, sin lado: mitad y mitad del lóbulo, sin NaN.
    ponerNieblaDelSol(lejos, hacia, { x: 0, z: 0 });
    for (const v of colorDeLaNieblaHacia({ x: 1, z: 1 }, [0, 0, 0])) expect(Number.isFinite(v)).toBe(true);
  });

  it("y el cumulonimbo usa la misma, con su densidad", () => {
    // Con la nueva y con la de serie: solo cambia la densidad.
    const nueva = nieblaConDensidadPropia(TROZOS_DE_NIEBLA.fog_fragment);
    expect(nueva).toContain(
      "(fogDensity * nieblaPropia) * (fogDensity * nieblaPropia) * nieblaLejos * nieblaLejos",
    );
    expect(nueva).toContain("smoothstep( fogNear / nieblaPropia, fogFar / nieblaPropia, nieblaLejos )");
    expect(nueva).toContain("colorDeLaNiebla = mix( nieblaLejosDelSol.rgb");
    const deSerie = nieblaConDensidadPropia(
      "float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );",
    );
    expect(deSerie).toContain("(fogDensity * nieblaPropia) * (fogDensity * nieblaPropia) * vFogDepth");
  });

  it("y las luces, que se apagan con su cuenta propia, por distancia cuando la hay", () => {
    expect(TROZOS_DE_NIEBLA.fog_pars_fragment).toContain("#define NIEBLA_POR_DISTANCIA");
    expect(GLSL_DE_LUCES.cuerpo).toMatch(
      /#ifdef NIEBLA_POR_DISTANCIA\s+float lejosDeLaLuz = length\(vNieblaRayo\);\s+#else\s+float lejosDeLaLuz = vFogDepth;/,
    );
    expect(GLSL_DE_LUCES.cuerpo).not.toContain("* vFogDepth");
  });

  it("con el mismo lóbulo con el que la cúpula pinta el horizonte", () => {
    expect(GLSL_DEL_CIELO.fragmento).toContain("pow(haciaElSol, 2.5)");
    expect(TROZOS_DE_NIEBLA.fog_fragment).toContain("pow( haciaElSol, 2.5 )");
  });

  it("instalada, llega a todos los materiales de three y la comparten", () => {
    instalarNiebla();
    for (const [nombre, glsl] of Object.entries(TROZOS_DE_NIEBLA)) expect(trozos[nombre]).toBe(glsl);
    expect(UniformsLib.fog).toHaveProperty("nieblaHaciaElSol");
    let conNiebla = 0;
    for (const [nombre, p] of Object.entries(plantillas)) {
      if (!p.uniforms.fogColor) continue;
      conNiebla++;
      // three copia las plantillas al crear cada programa: el Float32Array no.
      const copia = UniformsUtils.clone(p.uniforms) as Record<string, { value: unknown }>;
      expect(copia.nieblaLejosDelSol?.value, nombre).toBe(NIEBLA_LEJOS_DEL_SOL);
      expect(copia.nieblaHaciaElSol?.value, nombre).toBe(NIEBLA_HACIA_EL_SOL);
      expect(copia.solEnElHorizonte?.value, nombre).toBe(SOL_EN_EL_HORIZONTE);
    }
    expect(conNiebla).toBeGreaterThan(5);
  });

  it("y todo material de three que pinta la niebla declara el rayo en el vértice", () => {
    /*
     * Un `varying` que el fragmento usa y el vértice no declara no enlaza.
     * Los de three incluyen los dos trozos a la vez; si una versión deja de
     * hacerlo, esto lo caza antes que la pantalla en negro.
     */
    for (const [nombre, p] of Object.entries(plantillas)) {
      if (!p.fragmentShader.includes("#include <fog_fragment>")) continue;
      expect(p.vertexShader, nombre).toContain("#include <fog_pars_vertex>");
      expect(p.vertexShader, nombre).toContain("#include <fog_vertex>");
    }
  });
});

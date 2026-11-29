/**
 * **La pantalla en blanco en tierra, con el tractor.** Ver `la-tarjeta-que-se-repone.ts`.
 */
import { describe, expect, it } from "vitest";
import { laDelTractor, queSeRepone } from "./la-tarjeta-que-se-repone";

describe("qué tarjeta vuelve cuando un aviso de paso se lleva la que esperaba", () => {
  it("en el puesto, rodando o parado en la doble raya, la de la fase, como siempre", () => {
    expect(queSeRepone("estacionado", false, "")).toBe("la-fase");
    expect(queSeRepone("rodando", false, "libre")).toBe("la-fase");
    expect(queSeRepone("esperando", false, "libre")).toBe("la-fase");
  });

  it("y en el puesto con el tractor y los motores parados, también la de la fase, que es la que pide el empuje o la llave", () => {
    expect(queSeRepone("estacionado", false, "pedido")).toBe("la-fase");
    expect(queSeRepone("estacionado", false, "sin-motores")).toBe("la-fase");
  });

  it("con los motores en marcha y el tractor enganchado, la del tractor: la fase se calla y nadie más la pondría", () => {
    expect(queSeRepone("arrancando", true, "con-motores")).toBe("remolque");
    expect(queSeRepone("arrancando", true, "saludo")).toBe("pasador");
  });

  it("y arrancado sin tractor, o ya suelto, la de la fase: dura hasta que se echa a andar", () => {
    expect(queSeRepone("arrancando", false, "")).toBe("la-fase");
    expect(queSeRepone("arrancando", false, "libre")).toBe("la-fase");
  });

  it("apagado sí es de paso: es el final del vuelo", () => {
    expect(queSeRepone("apagado", false, "")).toBeNull();
  });

  it("el tractor espera con su dibujo empujando y al enseñar el pasador, no antes ni después", () => {
    expect(laDelTractor("con-motores")).toBe("remolque");
    expect(laDelTractor("saludo")).toBe("pasador");
    for (const lo of ["", "sin-baliza", "enganchado", "pedido", "sin-motores", "libre"] as const)
      expect(laDelTractor(lo)).toBeNull();
  });
});

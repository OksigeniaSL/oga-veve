/**
 * **La radio de hablar, con su frecuencia puesta** (H181, #72 y #93): la
 * activa es la de la dependencia con la que se habla, el relevo pone la nueva
 * en la reserva y la cambia, y tocar una frecuencia de hablar en la carta la
 * deja en la reserva. Las cifras salen del AIP, por el mismo camino que el
 * relevo: `frecuenciasDeLaCarta` y `frecuenciaDelRelevo`.
 */
import { describe, expect, it } from "vitest";
import {
  SIN_SINTONIZAR,
  alRelevo,
  alTocarLaCarta,
  cambiar,
  cifraDelRotulo,
  radioAlSalir,
  seVeLaRadioDeHablar,
} from "./radio-de-hablar";
import { frecuenciaDelRelevo } from "./relevo-de-frecuencia";
import { frecuenciasDeLaCarta } from "../world/frecuencias-publicadas";
import { AIRCRAFT } from "./aircraft";
import { radioDeHablar, Tablero } from "../ui/tablero";

/** La radio al salir de un campo, como la pone `Game.radioDeHablarAlDia`. */
function alSalirDe(oaci: string) {
  return radioAlSalir(
    frecuenciasDeLaCarta(oaci)?.torre?.f.cifra ?? null,
    frecuenciaDelRelevo("salida", { salida: oaci, aqui: oaci })?.cifra ?? null,
  );
}

describe("la radio de hablar", () => {
  it("en tierra, la activa es la torre que rotula la carta y la reserva, la aproximación de salida", () => {
    // AD 2-GCXO-9: TWR 118.700, APP 124.800.
    expect(alSalirDe("GCXO")).toEqual({ activa: "118.700", reserva: "124.800" });
    // SGAS AD 2.1-7: TWR 118.1, APP 119.7.
    expect(alSalirDe("SGAS")).toEqual({ activa: "118.1", reserva: "119.7" });
    // Encarnación no publica APP: la reserva va vacía, sin inventar.
    expect(alSalirDe("SGEN")).toEqual({ activa: "118.0", reserva: null });
  });

  it("el relevo pone la nueva en la activa y deja la de antes en la reserva", () => {
    const enTierra = alSalirDe("GCXO");
    const salida = alRelevo(enTierra, "124.800");
    expect(salida).toEqual({ activa: "124.800", reserva: "118.700" });
    // Sin cifra en el relevo, como el de Canarias Approach en ruta, no se inventa nada.
    expect(alRelevo(salida, null)).toBe(salida);
    // Y la que ya está activa no se cambia.
    expect(alRelevo(salida, "124.800")).toBe(salida);
  });

  it("de Los Rodeos a La Palma, cada relevo con la cifra de su AIP pasa a la radio", () => {
    let r = alSalirDe("GCXO");
    const salida = frecuenciaDelRelevo("salida", { salida: "GCXO", aqui: "GCXO" })!.cifra;
    r = alRelevo(r, salida);
    expect(r.activa).toBe("124.800");
    const enRuta = frecuenciaDelRelevo("tma", { salida: "GCXO", aqui: "GCXO" })?.cifra ?? null;
    r = alRelevo(r, enRuta);
    expect(r.activa).toBe("124.800");
    const llegada = frecuenciaDelRelevo("aproximacion", { salida: "GCXO", aqui: "GCLA" })!.cifra;
    r = alRelevo(r, llegada);
    expect(r).toEqual({ activa: "126.100", reserva: "124.800" });
    const torre = frecuenciaDelRelevo("torre", { salida: "GCXO", aqui: "GCLA" })!.cifra;
    r = alRelevo(r, torre);
    expect(r).toEqual({ activa: "118.900", reserva: "126.100" });
  });

  it("tocar la frecuencia de la torre en la carta la deja en la reserva, y la activa no se toca", () => {
    const cifra = cifraDelRotulo("TWR 118.900");
    expect(cifra).toBe("118.900");
    const r = alTocarLaCarta({ activa: "126.100", reserva: "124.800" }, cifra!);
    expect(r).toEqual({ activa: "126.100", reserva: "118.900" });
    // Y si el relevo trae esa misma, el cambio la pasa a la activa.
    expect(alRelevo(r, "118.900")).toEqual({ activa: "118.900", reserva: "126.100" });
    expect(cifraDelRotulo("TWR 118.1")).toBe("118.1");
    expect(cifraDelRotulo("MSA")).toBeNull();
  });

  it("el botón de cambio pasa la reserva a la activa", () => {
    expect(cambiar({ activa: "118.700", reserva: "124.800" })).toEqual({ activa: "124.800", reserva: "118.700" });
    expect(SIN_SINTONIZAR).toEqual({ activa: null, reserva: null });
  });

  it("se ve desde Taguató, el peldaño que da cifras", () => {
    expect(seVeLaRadioDeHablar("simple")).toBe(false);
    expect(seVeLaRadioDeHablar("basic")).toBe(false);
    expect(seVeLaRadioDeHablar("numeric")).toBe(true);
    expect(seVeLaRadioDeHablar("full")).toBe(true);
  });
});

describe("la radio de hablar en el cuadro plano", () => {
  it("cada avión de la flota lleva la ventanilla COM con su activa y su reserva, desde el tercer peldaño", () => {
    const ventanilla = radioDeHablar();
    expect(ventanilla).toContain('data-desde="3"');
    expect(ventanilla).toContain('data-com="activa"');
    expect(ventanilla).toContain('data-com="reserva"');
    expect(ventanilla).toContain(">COM<");
    expect(ventanilla).toContain(">STBY<");
    for (const a of AIRCRAFT) expect(new Tablero().markup(a, 3), a.id).toContain('data-hud="radio-de-hablar"');
  });
});

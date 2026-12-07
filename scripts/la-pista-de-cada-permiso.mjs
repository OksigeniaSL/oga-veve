/**
 * **La pista de cada permiso, campo a campo** (H190): lo que el banco del vuelo
 * entero oye que la torre les da a los demás, con el campo y la pista de cada
 * permiso. Lo usa la comprobación «la pista que es tuya no la tiene nadie más»
 * en `verificar-vuelo-entero.mjs`, y lo prueba `la-pista-de-cada-permiso.test.mjs`
 * sin navegador.
 *
 * La cuenta era un solo mapa para todo el vuelo, sin campos ni pistas. Con
 * `OGA_RUTA` el trayecto se vuela entero, y de Lanzarote a Fuerteventura dio
 * rojo: «sonó la tuya sin anular la de otro: 1690 s … con: 393.6s
 * torre.canario.clearedLand». Ese «cleared to land» se le dio a otro en
 * Lanzarote veintidós minutos antes. El juego cambia de campo a medio camino
 * —otra frecuencia y otra gente, ver `montarElCampo` en `game.ts`— y el tráfico
 * de allí se quita sin que el banco lo oiga aterrizar ni irse al aire, así que
 * su permiso se quedaba apuntado para siempre. El mapa solo se vaciaba en el
 * salto al otro campo del banco sin `OGA_RUTA`, y con `OGA_RUTA` ese salto
 * llega a once kilómetros del umbral: la torre de allí ya te ha dado el
 * permiso en su final.
 *
 * Un permiso de aterrizar o de alinearse es **de una pista de un campo**, y
 * solo choca con otro de la misma pista del mismo campo:
 *
 * - **El campo** es el de la frecuencia que lo dice: el que el banco ve debajo
 *   al oírlo (`campoDeAhora`). El juego monta el campo nuevo con un kilómetro
 *   de holgura a mitad de camino, donde no se oye ninguna torre.
 * - **La pista**, en un campo de una sola, es la de siempre. En uno con
 *   paralelas la frase lleva el lado en la clave —«torre.canario.clearedLand.L»—
 *   y el número en las dos últimas cifras del relleno —ver `deTorre` en
 *   `game.ts`—. La 03L y la 21R son la misma franja de asfalto vista desde las
 *   dos puntas, así que el lado se cuenta desde la punta baja.
 *
 * **Y no se afloja**: si una de las dos frases no dice el lado, se da por la
 * misma pista; y dentro de un campo, lo de antes sigue igual. Lo que lo
 * originó sigue cazándose: en Pettirossi, tu «cleared to land» y seis segundos
 * después un «line up and wait» a otro.
 *
 * **Y al volver a un campo, su frecuencia empieza de cero**, como en el juego:
 * lo apuntado de una visita anterior se olvida al llegar otra vez.
 *
 * Va a la página como texto —ver `addScriptTag` en el banco—, así que la
 * función no toca nada de fuera de ella.
 */
export function libroDePermisos() {
  /*
   * Una frase de la radio, como la da `habladas`: su hora delante, quién
   * habla, el habla del campo, el verbo, el lado de la pista y, detrás de la
   * arroba, el relleno: las letras de a quién va y las cifras de la pista.
   */
  const PARTES = /^(?:[\d.]+s )?(torre|otro)\.(?:[a-z]+\.)?([A-Za-z]+)(?:\.([LCR]))?@(.*)$/;
  const DA_LA_PISTA = /^(lineUpWait|clearedLand|afisFree)$/;
  const LA_QUITA_LA_TORRE = /^(clearedTakeoff|goAround|afisFreeTakeoff|afisOccupied)$/;
  const SIN_CAMPO = "—";

  function partes(frase) {
    const m = PARTES.exec(frase ?? "");
    if (!m) return null;
    const relleno = m[4].split("-");
    // A quién va, por sus letras: las del alfabeto, sin la pista.
    const quien = relleno.filter((l) => l.startsWith("fonetico.")).join("-");
    /*
     * El número de la pista solo hace falta con lado, y solo se dice el lado
     * cuando se nombra la pista: entonces las dos últimas cifras sueltas son
     * las suyas. Sin lado podrían ser las de un indicativo con número.
     */
    let numero = null;
    if (m[3]) {
      const cifras = relleno
        .map((l) => /^cifra\.(?:es\.)?(\d)$/.exec(l)?.[1])
        .filter((c) => c !== undefined);
      if (cifras.length >= 2) {
        const n = Number(cifras.slice(-2).join(""));
        if (n >= 1 && n <= 36) numero = n;
      }
    }
    return { voz: m[1], verbo: m[2], lado: m[3] ?? null, numero, quien };
  }

  /** La pista de una frase oída en un campo: `{ campo, lado }`, con el lado desde la punta baja. */
  function pistaDe(frase, campo) {
    const p = partes(frase);
    const otro = { L: "R", R: "L", C: "C" };
    const lado = !p?.lado ? null : p.numero !== null && p.numero > 18 ? otro[p.lado] : p.lado;
    return { campo: campo ?? SIN_CAMPO, lado };
  }

  /** Si dos pistas son la misma: el mismo campo, y el mismo lado si las dos lo dicen. */
  function mismaPista(a, b) {
    if (!a || !b) return true;
    if (a.campo !== b.campo) return false;
    return a.lado === null || b.lado === null || a.lado === b.lado;
  }

  /** Quién tiene una pista de la frecuencia, por campo y letras: su frase y su pista. */
  const conPermiso = new Map();
  let campoAntes = null;

  return {
    pistaDe,
    mismaPista,
    /**
     * **El campo en el que se está.** Al llegar a otro, la frecuencia de allí
     * empieza de cero: lo que se apuntó de él en otra visita ya no está.
     */
    campo(campo) {
      const c = campo ?? SIN_CAMPO;
      if (c === campoAntes) return;
      campoAntes = c;
      for (const [k, v] of conPermiso) if (v.pista.campo === c) conPermiso.delete(k);
    },
    /**
     * **Una frase nueva de la radio**, oída en `campo`. Lo tuyo (`mia`) no se
     * apunta aquí. A otro, «line up and wait», «cleared to land» o el «runway
     * free» de un AFIS le dan la pista; el despegue, la ida al aire, la pista
     * ocupada de un AFIS o su «pista libre» se la quitan.
     */
    oir(frase, campo, mia) {
      const p = partes(frase);
      if (!p || mia) return;
      const clave = `${campo ?? SIN_CAMPO}|${p.quien}`;
      if (p.voz === "torre" && DA_LA_PISTA.test(p.verbo))
        conPermiso.set(clave, { frase, pista: pistaDe(frase, campo) });
      else if (
        (p.voz === "torre" && LA_QUITA_LA_TORRE.test(p.verbo)) ||
        (p.voz === "otro" && p.verbo === "pistaLibre")
      )
        conPermiso.delete(clave);
    },
    /** **Los que tienen la pista de tu permiso**, al sonar: sus frases. */
    conLaTuya(frase, campo) {
      const tuya = pistaDe(frase, campo);
      return [...conPermiso.values()].filter((v) => mismaPista(tuya, v.pista)).map((v) => v.frase);
    },
    vaciar() {
      conPermiso.clear();
    },
  };
}

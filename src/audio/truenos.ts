/**
 * **Los truenos grabados** (#66): tres, de unos seis segundos, de dominio
 * público, para el único sonido del tiempo que sintetizado se nota.
 *
 * La lluvia, el granizo y el viento se hacen aquí con ruido, filtros y
 * golpes calculados, y se reconocen al momento. El trueno no: un golpe de
 * ruido grave con cola es pasable, pero le falta lo que hace que un trueno sea
 * un trueno —el chasquido del que cae cerca, los rebotes del retumbo, que no
 * hay dos iguales—. Es el caso en el que compensan muestras.
 *
 * - **Cerca**: el chasquido seco y el retumbo detrás, de una tormenta grabada
 *   el 6 de junio de 2007 (stephan, pdsounds.org).
 * - **Medio**: el golpe sin chasquido y su cola, con la lluvia debajo
 *   (Sundbyberg, Estocolmo, 27 de agosto de 2006).
 * - **Lejos**: solo el retumbo, grave y largo (sur de Finlandia, 15 de agosto
 *   de 2007).
 *
 * De dónde sale cada uno, su autor, su licencia y por dónde se cortó, en
 * `CREDITOS.md`, «Los ruidos». Se bajan la primera vez que hace falta —al
 * empezar a llover o con el primer trueno—: unos sesenta y cinco kilobytes los
 * tres, y quien no vuela con tormenta no los baja nunca. Sin red, el trueno
 * sintetizado de siempre.
 */
import { EXTENSIONES, type Formato } from "./banco-de-voz";

/** Los tres truenos, de cerca a lejos. */
export const TRUENOS = ["cerca", "medio", "lejos"] as const;
export type Trueno = (typeof TRUENOS)[number];

/**
 * **Cuál suena**, por la fuerza con la que lo pide el juego: lo cerca que
 * cayó, de 0 a 1. A tercios: el que cae encima o al lado chasca; el de la
 * tormenta de al lado golpea; el de lejos solo retumba.
 */
export function cualTrueno(fuerza: number): Trueno {
  const f = Number.isFinite(fuerza) ? Math.max(0, Math.min(1, fuerza)) : 0;
  return f >= 2 / 3 ? "cerca" : f >= 1 / 3 ? "medio" : "lejos";
}

/**
 * **Lo que se baja cada uno para no sonar más fuerte que el de antes**, en
 * amplitud: a −8,1, −3,6 y −8,3 dB.
 *
 * Medido fuera del juego con lo que hace `audio.ts`: el sintetizado —ruido
 * blanco por un paso bajo de 180 Hz, Q 0,9, con su envolvente de 50 ms y
 * 2,5 s— y cada grabado a la mitad de la ganancia de aquel, en ventanas de
 * 100 ms. Con fuerza 1, 0,5 y 0,2, el pico del grabado salía 8,1, 3,6 y
 * 8,3 dB por encima. Igualados en el pico, el grabado no sobresalta más de lo
 * que sobresaltaba el de antes, que es lo que pide la calma: un trueno se
 * oye, no asusta. Y el de lejos sigue por debajo del de cerca, como su
 * fuerza.
 */
const AJUSTE: Readonly<Record<Trueno, number>> = { cerca: 0.39, medio: 0.66, lejos: 0.38 };

/**
 * **Lo fuerte que suena**, de la ganancia del trueno sintetizado: la misma
 * subida con la fuerza (de la mitad a entero), la mitad de altura —la
 * muestra viene a tres decibelios del tope— y su ajuste (`AJUSTE`).
 */
export function volumenDelTrueno(fuerza: number): number {
  const f = Number.isFinite(fuerza) ? Math.max(0, Math.min(1, fuerza)) : 0;
  return 0.5 * (0.5 + 0.5 * f) * AJUSTE[cualTrueno(f)];
}

/**
 * **Y no dos iguales**: cada uno, un poco más grave o más agudo, hasta un
 * ocho por ciento. Un trueno no se repite, y tres muestras que se repiten tal
 * cual se oyen enseguida como tres muestras.
 */
export function velocidadDelTrueno(azar: number): number {
  const a = Number.isFinite(azar) ? Math.max(0, Math.min(1, azar)) : 0.5;
  return 0.92 + 0.16 * a;
}

/**
 * **Los ficheros**, como URL con su huella, igual que la música: entran por
 * `import`, Vite les pone la huella y el trabajador de servicio los guarda la
 * primera vez que suenan. Ver `hilo-musical.ts`.
 */
const FICHEROS = import.meta.glob("../assets/truenos/*.{ogg,m4a}", {
  query: "?url",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** El fichero de un trueno en el formato de este navegador, o `null`. */
export function ficheroDelTrueno(t: Trueno, formato: Formato): string | null {
  return FICHEROS[`../assets/truenos/${t}.${EXTENSIONES[formato]}`] ?? null;
}

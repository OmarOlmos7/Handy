// Respaldo de la evaluación con IA: se empieza con el modelo elegido (Haiku 5.5 por omisión) y, si
// no devuelve respuesta, se vuelve a pedir con Sonnet 5.5 bajo. Sin "server-only" para probarlo.
import { PRECISION_RESPALDO, hayRespaldo } from "./configuracion";
import type { PrecisionIA, ResultadoReactivo } from "./tipos";

/** true si la evaluación no trae nada útil: ningún resultado o ninguna respuesta leída. */
export function sinRespuestaIA(resultados: Pick<ResultadoReactivo, "respuestaLeida" | "puntosObtenidos">[]): boolean {
  return resultados.length === 0 || resultados.every((r) => !r.respuestaLeida?.trim() && !(r.puntosObtenidos > 0));
}

export class SinSaldoRespaldo extends Error {}

/**
 * Llama a la IA con la precisión inicial; si falla o no trae respuesta y la inicial es Haiku, la
 * repite con el respaldo (Sonnet 5.5 bajo). `puedePagar` revisa el saldo del respaldo antes de
 * pedirlo. Devuelve el resultado y la precisión con que se obtuvo.
 */
export async function conRespaldo<T>(
  inicial: PrecisionIA,
  llamar: (p: PrecisionIA) => Promise<T>,
  vacia: (r: T) => boolean,
  puedePagar: (p: PrecisionIA) => boolean = () => true,
): Promise<{ resultado: T; precision: PrecisionIA; respaldo: boolean }> {
  let fallo: unknown;
  try {
    const resultado = await llamar(inicial);
    if (!vacia(resultado) || !hayRespaldo(inicial)) return { resultado, precision: inicial, respaldo: false };
  } catch (e) {
    if (!hayRespaldo(inicial)) throw e;
    fallo = e;
  }
  if (!puedePagar(PRECISION_RESPALDO)) throw new SinSaldoRespaldo(fallo instanceof Error ? fallo.message : "");
  console.warn("Haiku no dio respuesta; se evalúa con Sonnet 5.5 bajo", fallo ?? "");
  const resultado = await llamar(PRECISION_RESPALDO);
  return { resultado, precision: PRECISION_RESPALDO, respaldo: true };
}

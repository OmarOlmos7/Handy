// IA de "Secuencia didáctica": redacta la secuencia de aprendizaje activo de una actividad con lo
// que pidió el profesor (tema, recursos, enfoque, fases y duración). Solo recibe datos del profesor,
// nunca de alumnos. El código vuelve la respuesta secciones del editor y reparte los puntos.
import "server-only";
import { ErrorIA, pedir, type UsoIA } from "./ia";
import { EsquemaSecuencia, SISTEMA_SECUENCIA, peticionSecuencia, type SecuenciaIA } from "./secuencia";

export async function generarSecuencia(datos: Parameters<typeof peticionSecuencia>[0], uso: UsoIA): Promise<SecuenciaIA> {
  const salida = await pedir({
    tipo: "generar",
    uso,
    system: SISTEMA_SECUENCIA,
    esquema: EsquemaSecuencia,
    contenido: [{ type: "text", text: peticionSecuencia(datos) }],
    maxTokens: 24000,
  });
  if (!salida.fases.length) throw new ErrorIA("La IA no propuso fases para la secuencia. Intenta de nuevo con más detalle.");
  return salida;
}

// Consultas a Pascal desde su tarjeta flotante: datos técnicos (fórmulas, constantes, sugerencias)
// o guía socrática con preguntas. Aquí van las reglas que calcula el código: modos, límites,
// costo, historial y el contexto de la actividad que se manda a la IA (sin respuestas ni datos
// del alumno).
import { creditosPorPagina, precisionPascal, sumarCreditos } from "./configuracion";
import type { Actividad, ConfiguracionProfesor, ConsultaPascal } from "./tipos";

export type ModoPascal = "socratico" | "tecnico";
export const MODOS_PASCAL: ModoPascal[] = ["socratico", "tecnico"];
export const esModoPascal = (x: unknown): x is ModoPascal => x === "socratico" || x === "tecnico";

/** Largo máximo de cada pregunta del alumno. */
export const LARGO_PREGUNTA = 500;
/** Mensajes anteriores de la conversación que se mandan como contexto. */
export const TURNOS_HISTORIAL = 6;
/** Consultas por alumno en 24 horas. */
export const LIMITE_CONSULTAS_DIA = 30;

/** Créditos por consulta: la cuarta parte de una hoja con el modelo de Pascal de la Configuración (solo texto, respuesta corta). */
export function costoConsulta(config?: ConfiguracionProfesor): number {
  return sumarCreditos(creditosPorPagina(precisionPascal(config)) / 4);
}

/** Consultas que le quedan al alumno en las próximas 24 horas. */
export function consultasRestantes(lista: Pick<ConsultaPascal, "alumnoId" | "fecha">[], alumnoId: string, ahora: Date = new Date()): number {
  const desde = ahora.getTime() - 24 * 3600_000;
  const hechas = lista.filter((c) => c.alumnoId === alumnoId && Date.parse(c.fecha) > desde).length;
  return Math.max(0, LIMITE_CONSULTAS_DIA - hechas);
}

export interface TurnoPascal {
  rol: "alumno" | "pascal";
  texto: string;
}

/** Historial que manda el navegador, limpio: solo roles válidos, textos acotados y los últimos turnos. */
export function historialValido(x: unknown): TurnoPascal[] {
  if (!Array.isArray(x)) return [];
  return x
    .filter((t): t is TurnoPascal => !!t && typeof t === "object" && (t.rol === "alumno" || t.rol === "pascal") && typeof t.texto === "string")
    .map((t) => ({ rol: t.rol, texto: t.texto.trim().slice(0, t.rol === "alumno" ? LARGO_PREGUNTA : 1500) }))
    .filter((t) => t.texto)
    .slice(-TURNOS_HISTORIAL);
}

/**
 * Lo que Pascal sabe de la actividad: título, instrucciones y enunciados de los reactivos (con
 * sus opciones). Nunca las respuestas ni la solución del profesor: es trabajo que se evalúa.
 */
export function contextoActividad(a: Pick<Actividad, "titulo" | "descripcion" | "instruccionesAlumno" | "reactivos">): string {
  const lineas = [`Actividad: ${a.titulo}`];
  if (a.descripcion?.trim()) lineas.push(`Descripción: ${a.descripcion.trim().slice(0, 400)}`);
  const ins = (a.instruccionesAlumno ?? []).map((x) => x.trim()).filter(Boolean);
  if (ins.length) lineas.push(`Instrucciones: ${ins.join(" · ").slice(0, 600)}`);
  for (const r of a.reactivos.slice(0, 20)) {
    const opciones = r.opciones?.length ? ` Opciones: ${r.opciones.join(" | ")}` : "";
    lineas.push(`Reactivo ${r.numero} (${r.tipo}; tema: ${r.tema}): ${r.enunciado.trim().slice(0, 500)}${opciones}`);
  }
  return lineas.join("\n");
}

/**
 * Actividades del curso para el selector "Sobre" del chat: primero las que siguen abiertas (la que
 * cierra antes va arriba), luego las demás de la más reciente a la más antigua.
 */
export function actividadesParaChat(
  actividades: Pick<Actividad, "id" | "titulo" | "envioHasta" | "fechaAplicacion">[],
  ahora: Date = new Date(),
): { id: string; titulo: string }[] {
  const abierta = (a: { envioHasta?: string }) => !!a.envioHasta && Date.parse(a.envioHasta) >= ahora.getTime();
  return [...actividades]
    .sort((x, y) => {
      const ax = abierta(x);
      const ay = abierta(y);
      if (ax !== ay) return ax ? -1 : 1;
      if (ax) return Date.parse(x.envioHasta!) - Date.parse(y.envioHasta!);
      return (y.fechaAplicacion ?? "").localeCompare(x.fechaAplicacion ?? "");
    })
    .map((a) => ({ id: a.id, titulo: a.titulo }));
}

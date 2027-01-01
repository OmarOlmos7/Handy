// Avance del alumno en el mapa del curso: su promedio por tema y subtema con las calificaciones ya
// liberadas. Lo usan la página del mapa y "Redefinir ruta de aprendizaje".
import { calificacion, escalaDe } from "./estadisticas";
import { aPorcentaje, avanceTemario, type AvanceNodo } from "./mapa-temario";
import { actividadesVisibles } from "./portal-alumno";
import { resultadosDisponibles } from "./resultados";
import type { Actividad, Asignatura, BaseDeDatos } from "./tipos";

export function avanceDelAlumno(
  db: Pick<BaseDeDatos, "actividades" | "entregas">,
  grupoId: string,
  matricula: string,
  asignatura: Asignatura,
  ahora: Date,
): { actividades: Actividad[]; avance: Record<string, AvanceNodo> } {
  const actividades = actividadesVisibles(db.actividades, grupoId, ahora).filter((a) => a.temario?.asignaturaId === asignatura.id);
  const porId = new Map(actividades.map((a) => [a.id, a]));
  const avance = avanceTemario(asignatura, actividades, (actId) => {
    const act = porId.get(actId)!;
    const entrega = db.entregas.find((e) => e.actividadId === actId && e.matricula === matricula);
    if (!entrega) return { porcentaje: null, entregada: false };
    const liberada = entrega.estado === "aprobada" && resultadosDisponibles(act, ahora);
    return { porcentaje: liberada ? aPorcentaje(calificacion(act, entrega), escalaDe(act)) : null, entregada: true };
  });
  return { actividades, avance };
}

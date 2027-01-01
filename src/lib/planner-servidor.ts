// Quién entra al iEureka planner de un equipo: los integrantes del equipo (dan de alta y editan sus
// actividades y comentan) y los profesores evaluadores del proyecto (ven el plan y comentan).
import "server-only";
import { puedeEvaluar } from "./proyectos";
import { alumnoActual, matriculaEnCurso, profesorActual } from "./sesion";
import type { BaseDeDatos, EquipoProyecto, Grupo, Proyecto } from "./tipos";

export interface AccesoPlanner {
  proyecto: Proyecto;
  grupo: Grupo;
  equipo: EquipoProyecto;
  /** Integrante del equipo con sesión (edita), o undefined si entra un profesor. */
  matricula?: string;
  /** Profesor evaluador con sesión (comenta), o undefined. */
  profesorId?: string;
}

export async function accesoPlanner(db: BaseDeDatos, proyectoId: string, equipoId: string): Promise<AccesoPlanner | undefined> {
  const proyecto = (db.proyectos ?? []).find((p) => p.id === proyectoId);
  const grupo = proyecto && db.grupos.find((g) => g.id === proyecto.grupoId);
  const equipo = proyecto?.equipos.find((e) => e.id === equipoId);
  if (!proyecto || !grupo || !equipo) return undefined;
  const matricula = matriculaEnCurso(await alumnoActual(), grupo.id);
  if (matricula && equipo.matriculas.includes(matricula)) return { proyecto, grupo, equipo, matricula };
  const profesor = await profesorActual();
  if (profesor && puedeEvaluar(proyecto, profesor.id)) return { proyecto, grupo, equipo, profesorId: profesor.id };
  return undefined;
}

/** Nombres para el planner: integrantes del equipo (por matrícula) y profesores (por id). */
export function nombresPlanner(db: BaseDeDatos, grupo: Grupo, proyecto: Proyecto): Record<string, string> {
  const nombres: Record<string, string> = {};
  for (const a of grupo.alumnos) nombres[`alumno:${a.matricula}`] = a.nombre;
  for (const id of [proyecto.profesorId, ...proyecto.evaluadores]) {
    const p = db.profesores.find((x) => x.id === id);
    if (p) nombres[`profesor:${id}`] = p.nombre;
  }
  return nombres;
}

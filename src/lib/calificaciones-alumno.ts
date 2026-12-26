// Resumen de calificaciones del alumno en todos sus cursos: por curso, el promedio de cada tipo de
// actividad (con su peso en el plan de evaluación de ese curso) y la nota final. Cada curso tiene
// su propia ponderación y escala; para el promedio general todo se lleva a la misma escala.
import { resumenAutoestudio } from "./autoestudio";
import { cuadernoAlumno, type CuadernoAlumno } from "./portal-alumno";
import { columnasDeProyectos } from "./proyectos";
import type { BaseDeDatos, Escala, Grupo } from "./tipos";

/** Cuaderno del alumno en un curso con proyectos y autoestudio, igual que en su página del cuaderno. */
export function cuadernoCompletoAlumno(
  db: Pick<BaseDeDatos, "actividades" | "entregas" | "autoactividades" | "proyectos" | "evaluacionesProyecto">,
  grupo: Grupo,
  matricula: string,
  textos: { sinEtiqueta: string; proyecto: string },
  ahora: Date = new Date(),
): { cuaderno: CuadernoAlumno; autoestudio: number | null } {
  const auto = resumenAutoestudio(db.autoactividades ?? [], grupo.id, matricula);
  // Los proyectos entran como columnas con el promedio de sus etapas ya cerradas.
  const deProyectos = columnasDeProyectos((db.proyectos ?? []).filter((p) => p.grupoId === grupo.id), db.evaluacionesProyecto ?? [], grupo.alumnos, textos.proyecto);
  const cuaderno = cuadernoAlumno(
    grupo,
    [...db.actividades, ...deProyectos.actividades],
    [...db.entregas, ...deProyectos.entregas],
    matricula,
    ahora,
    textos.sinEtiqueta,
    auto.promedio,
  );
  return { cuaderno, autoestudio: auto.promedio };
}

export interface TipoCalificacion {
  etiqueta: string;
  /** Peso del tipo en el plan del curso (undefined si el curso no tiene plan). */
  peso?: number;
  /** Promedio del alumno en el tipo, en la escala del curso; null si aún no hay calificaciones. */
  promedio: number | null;
  /** Actividades del tipo que ya puede ver. */
  actividades: number;
}

export interface CalificacionCurso {
  grupoId: string;
  curso: string;
  escala: Escala;
  tipos: TipoCalificacion[];
  /** Autoestudio con peso en la nota (promedio sobre 100). */
  autoestudio?: { peso: number; promedio: number | null };
  /** Nota final en la escala del curso: la del plan de evaluación si lo hay; si no, su promedio. */
  final: number | null;
  /** Qué tanto del plan ya está calificado (100 si no hay plan). */
  ponderacionActual: number;
  conPlan: boolean;
}

const redondear = (n: number) => Math.round(n * 10) / 10;

/** Calificaciones de un curso, agrupadas por tipo de actividad. */
export function calificacionCurso(grupo: Grupo, cuaderno: CuadernoAlumno, autoestudio: number | null): CalificacionCurso {
  const peso = grupo.pesoAutoestudio ?? 0;
  return {
    grupoId: grupo.id,
    curso: `${grupo.materia} · ${grupo.nombre}`,
    escala: cuaderno.escala,
    tipos: cuaderno.grupos.map((g) => ({
      etiqueta: g.etiqueta,
      ...(g.peso !== undefined ? { peso: g.peso } : {}),
      promedio: g.promedio,
      actividades: g.columnas.length,
    })),
    ...(peso > 0 ? { autoestudio: { peso, promedio: autoestudio } } : {}),
    final: cuaderno.final ? cuaderno.final.nota : cuaderno.promedio,
    ponderacionActual: cuaderno.final?.ponderacionActual ?? 100,
    conPlan: Boolean(grupo.planEvaluacion) || (grupo.periodos?.length ?? 0) > 1,
  };
}

/**
 * Promedio general de las notas finales de todos los cursos. Si todos usan escala 10 sale sobre 10;
 * si alguno usa 100, todo se lleva a 100. Cursos sin nota no cuentan.
 */
export function promedioGeneral(cursos: Pick<CalificacionCurso, "final" | "escala">[]): { promedio: number | null; escala: Escala; cursos: number } {
  const con = cursos.filter((c): c is { final: number; escala: Escala } => c.final !== null);
  const escala: Escala = cursos.length > 0 && cursos.every((c) => c.escala === 10) ? 10 : 100;
  if (!con.length) return { promedio: null, escala, cursos: 0 };
  const suma = con.reduce((s, c) => s + (c.final * escala) / c.escala, 0);
  return { promedio: redondear(suma / con.length), escala, cursos: con.length };
}

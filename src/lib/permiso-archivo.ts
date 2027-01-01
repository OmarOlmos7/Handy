// Quién puede ver un archivo guardado (actividades/<id>/..., proyectos/<id>/... y avisos/<id>/...): lo usan la descarga y el
// previsualizador de documentos.
import "server-only";
import { puedeVerAviso } from "./avisos";
import { esDelProfesor } from "./cuentas";
import { matriculasDeSujeto, puedeEvaluar } from "./proyectos";
import { resultadosDisponibles } from "./resultados";
import { alumnoActual, matriculaEnCurso, profesorActual } from "./sesion";
import type { BaseDeDatos } from "./tipos";

export async function puedeVerArchivo(db: BaseDeDatos, ruta: string[]): Promise<"si" | "no" | "no_encontrado"> {
  const [raiz, actividadId, tipo, matricula] = ruta;
  if (raiz === "proyectos" && actividadId) return puedeVerEvidenciaProyecto(db, ruta);
  if (raiz === "avisos" && actividadId) return puedeVerAnexoAviso(db, actividadId);
  if (raiz !== "actividades" || !actividadId) return "no_encontrado";
  const profesor = await profesorActual();
  if (profesor && esDelProfesor(db, actividadId, profesor.id)) return "si";
  const actividad = db.actividades.find((a) => a.id === actividadId);
  if (!actividad) return "no";
  const alumno = await alumnoActual();
  const enCurso = matriculaEnCurso(alumno, actividad.grupoId);
  // Material de una actividad de contenido: lo ven todos los alumnos del curso.
  if (tipo === "anexos" && actividad.contenido && enCurso) return "si";
  // Audios, lecturas e imágenes de los reactivos cargados a plataforma: son parte del enunciado, así
  // que los ve todo alumno con sesión al que la página de la actividad ya le muestra los reactivos
  // (no solo quien aparece en la lista del curso con el mismo correo; si no, veía el texto sin la imagen).
  if (tipo === "recursos" && (enCurso || alumno)) return "si";
  // Creación manual: las imágenes, videos y archivos del contenido son parte de la actividad, que
  // se ve con su liga o QR aun antes de iniciar sesión (como el texto de los reactivos).
  if (tipo === "recursos" && matricula === "manual") return "si";
  if (tipo === "entregas" && matricula && enCurso === matricula) {
    const entrega = db.entregas.find((e) => e.actividadId === actividadId && e.matricula === matricula);
    if (entrega?.estado === "aprobada" && resultadosDisponibles(actividad)) return "si";
  }
  // Actividad en equipo: los compañeros ven los archivos que entregó quien envió por el equipo.
  if (tipo === "entregas" && matricula && enCurso && enCurso !== matricula) {
    const copia = db.entregas.find((e) => e.actividadId === actividadId && e.matricula === enCurso && e.equipoDe === matricula);
    if (copia?.estado === "aprobada" && resultadosDisponibles(actividad)) return "si";
  }
  return "no";
}

/**
 * Evidencia de una etapa de proyecto (proyectos/<id>/...): la ven los profesores evaluadores y el
 * alumno (o los integrantes del equipo) que la entregó.
 */
async function puedeVerEvidenciaProyecto(db: BaseDeDatos, ruta: string[]): Promise<"si" | "no" | "no_encontrado"> {
  const proyecto = (db.proyectos ?? []).find((p) => p.id === ruta[1]);
  if (!proyecto) return "no_encontrado";
  const profesor = await profesorActual();
  if (profesor && puedeEvaluar(proyecto, profesor.id)) return "si";
  const relativa = ruta.join("/");
  // Archivos del iEureka planner (proyectos/<id>/planner/<equipo>/...): los integrantes del equipo.
  if (ruta[2] === "planner") {
    const equipo = proyecto.equipos.find((e) => e.id === ruta[3]);
    const tarea = (db.planner ?? []).find((t) => t.proyectoId === proyecto.id && t.anexos.some((a) => a.ruta === relativa));
    if (!equipo || !tarea || tarea.equipoId !== equipo.id) return "no";
    const mia = matriculaEnCurso(await alumnoActual(), proyecto.grupoId);
    return mia && equipo.matriculas.includes(mia) ? "si" : "no";
  }
  const entrega = (db.entregasProyecto ?? []).find((e) => e.proyectoId === proyecto.id && e.archivos.includes(relativa));
  if (!entrega) return "no";
  const enCurso = matriculaEnCurso(await alumnoActual(), proyecto.grupoId);
  return enCurso && matriculasDeSujeto(proyecto, entrega.sujeto).includes(enCurso) ? "si" : "no";
}

/** Anexo de un aviso (avisos/<id>/...): lo ven el profesor del curso, quien lo escribió y sus destinatarios. */
async function puedeVerAnexoAviso(db: BaseDeDatos, avisoId: string): Promise<"si" | "no" | "no_encontrado"> {
  const aviso = (db.avisos ?? []).find((a) => a.id === avisoId);
  if (!aviso) return "no_encontrado";
  const grupo = db.grupos.find((g) => g.id === aviso.grupoId);
  const profesor = await profesorActual();
  const profesorDelCurso = Boolean(profesor && grupo?.profesorId === profesor.id);
  const matricula = profesorDelCurso ? undefined : matriculaEnCurso(await alumnoActual(), aviso.grupoId);
  return puedeVerAviso(aviso, { profesorDelCurso, matricula }) ? "si" : "no";
}

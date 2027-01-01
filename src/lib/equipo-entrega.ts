// Revisión de los integrantes al entregar una actividad en equipo (entrega con fotos o en la app).
import { esEnEquipo, leerIntegrantes, MAX_INTEGRANTES, resolverIntegrantes } from "./equipos-actividad";
import type { Diccionario } from "./i18n/diccionario";
import { formato } from "./i18n/idiomas";
import type { Actividad, Alumno, BaseDeDatos, Entrega, Grupo } from "./tipos";

/**
 * Devuelve los compañeros que se guardan en la entrega (y los que hay que agregar al curso) o el
 * mensaje de error para el alumno. En una actividad individual no hay compañeros.
 */
export function revisarEquipo(
  db: BaseDeDatos,
  grupo: Grupo,
  actividad: Actividad,
  autor: string,
  previa: Entrega | undefined,
  integrantes: FormDataEntryValue | null,
  t: Diccionario,
  comoProfesor = false,
): { matriculas: string[]; nuevos: Alumno[] } | { error: string } {
  const te = t.altaReactivos.equipo;
  if (previa?.equipoDe && !comoProfesor) {
    const quien = grupo.alumnos.find((a) => a.matricula === previa.equipoDe);
    return { error: formato(te.errores.yaEntregoEquipo, { nombre: quien?.nombre || previa.equipoDe }) };
  }
  if (!esEnEquipo(actividad)) return { matriculas: [], nuevos: [] };
  const r = resolverIntegrantes(db, grupo, actividad.id, autor, leerIntegrantes(integrantes));
  if (!r.ok) return { error: formato(te.errores[r.error], { n: MAX_INTEGRANTES, lista: r.lista.join(", ") }) };
  return { matriculas: r.alumnos.map((a) => a.matricula), nuevos: r.nuevos };
}

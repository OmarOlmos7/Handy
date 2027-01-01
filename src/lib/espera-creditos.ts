// Evaluaciones detenidas: entregas que esperan créditos del profesor (o que se quedaron a medias
// porque se reinició el servidor). Funciones puras: las usan el reanudador, el panel y la actividad.
import type { BaseDeDatos, Entrega } from "./tipos";

/** Minutos tras los que una evaluación "en curso" se considera abandonada (igual que en evaluacion.ts). */
export const MINUTOS_ABANDONO = 10;

/** Errores que guardaban las versiones anteriores al quedarse sin créditos (antes de `esperaCreditos`). */
const ERROR_SIN_SALDO = /no hay créditos suficientes/i;

/** La entrega no se evaluó porque el profesor no tenía créditos y sigue esperando. */
export function enEsperaDeCreditos(e: Pick<Entrega, "estado" | "esperaCreditos" | "error" | "equipoDe">): boolean {
  return e.estado === "entregada" && !e.equipoDe && (Boolean(e.esperaCreditos) || ERROR_SIN_SALDO.test(e.error ?? ""));
}

/** La evaluación empezó pero nunca terminó (por ejemplo, el servidor se reinició a la mitad). */
export function evaluacionAbandonada(e: Pick<Entrega, "estado" | "evaluandoDesde" | "error" | "equipoDe">, ahora = Date.now()): boolean {
  return (
    e.estado === "entregada" &&
    !e.equipoDe &&
    !e.error &&
    Boolean(e.evaluandoDesde) &&
    ahora - Date.parse(e.evaluandoDesde!) >= MINUTOS_ABANDONO * 60_000
  );
}

/** Actividades con entregas en espera de créditos, por profesor: profesorId → actividadId → matrículas. */
export function pendientesPorReanudar(db: Pick<BaseDeDatos, "entregas" | "actividades" | "grupos">, ahora = Date.now()): Map<string, Map<string, string[]>> {
  const res = new Map<string, Map<string, string[]>>();
  for (const e of db.entregas) {
    if (!enEsperaDeCreditos(e) && !evaluacionAbandonada(e, ahora)) continue;
    // Sin evidencia no hay nada que evaluar.
    if (!e.imagenes?.length && !e.respuestas) continue;
    const actividad = db.actividades.find((a) => a.id === e.actividadId);
    if (!actividad?.rubricaConfirmada || actividad.reactivos.length === 0) continue;
    const profesorId = db.grupos.find((g) => g.id === actividad.grupoId)?.profesorId;
    if (!profesorId) continue;
    const porActividad = res.get(profesorId) ?? new Map<string, string[]>();
    porActividad.set(e.actividadId, [...(porActividad.get(e.actividadId) ?? []), e.matricula]);
    res.set(profesorId, porActividad);
  }
  return res;
}

/** Resumen para el profesor: cuántas entregas esperan créditos en cada actividad suya. */
export function esperaCreditosDe(db: Pick<BaseDeDatos, "entregas" | "actividades" | "grupos">, profesorId: string): { actividadId: string; titulo: string; n: number }[] {
  const grupos = new Set(db.grupos.filter((g) => g.profesorId === profesorId).map((g) => g.id));
  const conteo = new Map<string, number>();
  for (const e of db.entregas) {
    if (enEsperaDeCreditos(e)) conteo.set(e.actividadId, (conteo.get(e.actividadId) ?? 0) + 1);
  }
  return db.actividades
    .filter((a) => grupos.has(a.grupoId) && conteo.has(a.id))
    .map((a) => ({ actividadId: a.id, titulo: a.titulo, n: conteo.get(a.id)! }));
}

"use server";

// Detonador de actividades: el profesor elige, por tipo de actividad, qué avisos automáticos manda
// la app (al publicar y un día antes de la entrega). Se abre desde la personalización del curso
// (engrane de la tarjeta) y desde la herramienta de Avisos.
import { revalidatePath } from "next/cache";
import { leer, modificar } from "@/lib/almacen";
import { detonadoresDe, limpiarDetonadores, tiposDelCurso } from "@/lib/detonadores";
import { textos } from "@/lib/i18n/servidor";
import { requerirProfesor } from "@/lib/sesion";
import type { DetonadoresCurso } from "@/lib/tipos";

export interface DatosDetonadores {
  config: DetonadoresCurso;
  /** Tipos de actividad del curso, como los escribió el profesor. */
  tipos: string[];
}

export async function leerDetonadores(grupoId: string): Promise<DatosDetonadores | { error: string }> {
  const profesor = await requerirProfesor();
  const db = await leer();
  const grupo = db.grupos.find((g) => g.id === grupoId && g.profesorId === profesor.id);
  const { t } = await textos();
  if (!grupo) return { error: t.detonadores.error };
  const actividades = db.actividades.filter((a) => a.grupoId === grupo.id);
  return { config: detonadoresDe(grupo), tipos: tiposDelCurso(t.profesor.etiquetas.sugeridas, grupo, actividades) };
}

export async function guardarDetonadores(grupoId: string, entrada: unknown): Promise<{ ok: true } | { error: string }> {
  const profesor = await requerirProfesor();
  const config = limpiarDetonadores(entrada);
  const ok = modificar((db) => {
    const g = db.grupos.find((x) => x.id === grupoId && x.profesorId === profesor.id);
    if (!g) return false;
    g.detonadores = config;
    return true;
  });
  if (!ok) {
    const { t } = await textos();
    return { error: t.detonadores.error };
  }
  revalidatePath("/profesor", "layout");
  return { ok: true };
}

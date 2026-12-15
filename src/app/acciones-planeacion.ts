"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { borrarCarpeta, leer, modificar } from "@/lib/almacen";
import { leerCatalogo } from "@/lib/catalogo-planeacion";
import { calendarioPlaneacion, limitarFechaPunto, sincronizarPlaneacion } from "@/lib/planeacion";
import { requerirProfesor } from "@/lib/sesion";
import type { BaseDeDatos, Planeacion } from "@/lib/tipos";

const CAMPOS = { actividad: 300, ensenanza: 600, aprendizaje: 600 } as const;

/** Guarda una celda de la tabla de planeación (nombre de la actividad o una estrategia). */
export async function guardarCeldaPlaneacion(id: string, unidad: number, tema: number, campo: keyof typeof CAMPOS, valor: string): Promise<boolean> {
  const profesor = await requerirProfesor();
  if (!(campo in CAMPOS)) return false;
  const texto = String(valor ?? "").replace(/\s+/g, " ").trim().slice(0, CAMPOS[campo]);
  return modificar((db) => {
    const u = db.planeaciones?.find((p) => p.id === id && p.profesorId === profesor.id)?.unidades[unidad];
    if (!u) return false;
    let fila = u.filas.find((f) => f.tema === tema);
    if (!fila) {
      fila = { tema, actividad: "", ensenanza: "", aprendizaje: "" };
      u.filas.push(fila);
      u.filas.sort((a, b) => a.tema - b.tema);
    }
    fila[campo] = texto;
    return true;
  });
}

/** Guarda los tipos de actividad que se ofrecen en la columna "Actividades IA" de la planeación. */
export async function guardarCatalogoPlaneacion(id: string, tipos: string[]): Promise<boolean> {
  const profesor = await requerirProfesor();
  const catalogo = leerCatalogo(tipos);
  return modificar((db) => {
    const plan = db.planeaciones?.find((p) => p.id === id && p.profesorId === profesor.id);
    if (!plan) return false;
    plan.catalogo = catalogo;
    plan.actualizadaEn = new Date().toISOString();
    return true;
  });
}

function calendarioDe(db: BaseDeDatos, plan: Planeacion) {
  const asignatura = db.asignaturas?.find((a) => a.id === plan.asignaturaId);
  const grupo = db.grupos.find((g) => g.id === plan.grupoId);
  const unidades = asignatura?.unidades ?? [];
  return { unidades, cal: calendarioPlaneacion(unidades, grupo?.inicio, grupo?.fin, plan.unidades.map((u) => u.fechas)) };
}

/**
 * Mueve la fecha de un subtema en la línea de tiempo de la planeación (sin salir de su unidad ni
 * pasar a sus vecinos). Con fecha vacía vuelve a la propuesta. Devuelve la fecha que quedó.
 */
export async function guardarFechaPlaneacion(id: string, unidad: number, clave: string, fecha: string | null): Promise<string | null> {
  const profesor = await requerirProfesor();
  return modificar((db) => {
    const plan = db.planeaciones?.find((p) => p.id === id && p.profesorId === profesor.id);
    const up = plan?.unidades[unidad];
    if (!plan || !up) return null;
    const { cal } = calendarioDe(db, plan);
    if (!cal[unidad]?.puntos.some((p) => p.clave === clave)) return null;
    const fechas = { ...(up.fechas ?? {}) };
    if (fecha) {
      const limitada = limitarFechaPunto(cal[unidad], clave, String(fecha));
      if (!limitada) return null;
      fechas[clave] = limitada;
    } else delete fechas[clave];
    up.fechas = Object.keys(fechas).length ? fechas : undefined;
    sincronizarPlaneacion(db, plan, new Map([[unidad, new Set([clave])]]));
    return calendarioDe(db, plan).cal[unidad].puntos.find((p) => p.clave === clave)?.desde ?? null;
  });
}

/** Regresa todas las fechas de la línea de tiempo a la propuesta en partes iguales. */
export async function restablecerFechasPlaneacion(id: string): Promise<boolean> {
  const profesor = await requerirProfesor();
  return modificar((db) => {
    const plan = db.planeaciones?.find((p) => p.id === id && p.profesorId === profesor.id);
    if (!plan) return false;
    const claves = new Map(plan.unidades.map((up, i) => [i, new Set(Object.keys(up.fechas ?? {}))]));
    plan.unidades.forEach((up) => delete up.fechas);
    sincronizarPlaneacion(db, plan, claves);
    return true;
  });
}

/**
 * Una sola vez por unidad (planeaciones hechas antes de la línea de tiempo): sus actividades toman la
 * fecha de su subtema y el temario nombra el subtema. La llaman la planeación y la vista del curso.
 */
export async function sincronizarPendientes(grupoId: string): Promise<boolean> {
  const profesor = await requerirProfesor();
  const db = await leer();
  const pendiente = (db.planeaciones ?? []).some((p) => p.grupoId === grupoId && p.profesorId === profesor.id && p.unidades.some((u) => !u.sincronizada));
  if (!pendiente) return false;
  return modificar((d) => {
    for (const plan of (d.planeaciones ?? []).filter((p) => p.grupoId === grupoId && p.profesorId === profesor.id)) {
      const pendientes = new Set(plan.unidades.map((u, i) => (u.sincronizada ? -1 : i)).filter((i) => i >= 0));
      if (!pendientes.size) continue;
      sincronizarPlaneacion(d, plan, "todas", pendientes);
      for (const i of pendientes) plan.unidades[i].sincronizada = true;
    }
    return true;
  });
}

/** Borra la planeación y sus documentos. El curso, la asignatura y las actividades se conservan. */
export async function borrarPlaneacion(id: string) {
  const profesor = await requerirProfesor();
  const borrada = modificar((db) => {
    const antes = db.planeaciones?.length ?? 0;
    db.planeaciones = (db.planeaciones ?? []).filter((p) => !(p.id === id && p.profesorId === profesor.id));
    return db.planeaciones.length < antes;
  });
  if (borrada) borrarCarpeta(`planeaciones/${id}`);
  revalidatePath("/profesor/planeacion");
  redirect("/profesor/planeacion");
}

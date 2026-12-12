"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { borrarCarpeta, modificar } from "@/lib/almacen";
import { calendarioPlaneacion, generadasPorPunto, generadasPorTema, limitarFechaPunto } from "@/lib/planeacion";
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

function calendarioDe(db: BaseDeDatos, plan: Planeacion) {
  const asignatura = db.asignaturas?.find((a) => a.id === plan.asignaturaId);
  const grupo = db.grupos.find((g) => g.id === plan.grupoId);
  const unidades = asignatura?.unidades ?? [];
  return { unidades, cal: calendarioPlaneacion(unidades, grupo?.inicio, grupo?.fin, plan.unidades.map((u) => u.fechas)) };
}

/**
 * Las actividades dadas de alta desde la planeación toman la fecha de su subtema (las del tema en
 * general, la del primer subtema). Solo las de los puntos que cambiaron.
 */
function fechasDeActividades(db: BaseDeDatos, plan: Planeacion, unidad: number, claves: Set<string>) {
  const { unidades, cal } = calendarioDe(db, plan);
  const temas = unidades[unidad]?.temas ?? [];
  const up = plan.unidades[unidad];
  if (!up) return;
  const actividades = new Map(db.actividades.filter((a) => a.grupoId === plan.grupoId).map((a) => [a.id, a]));
  const porPunto = generadasPorPunto(temas, generadasPorTema(temas, up, actividades).temas);
  for (const p of cal[unidad]?.puntos ?? []) {
    if (!claves.has(p.clave)) continue;
    for (const g of porPunto.get(p.clave) ?? []) g.actividad.fechaAplicacion = p.desde;
  }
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
    fechasDeActividades(db, plan, unidad, new Set([clave]));
    return calendarioDe(db, plan).cal[unidad].puntos.find((p) => p.clave === clave)?.desde ?? null;
  });
}

/** Regresa todas las fechas de la línea de tiempo a la propuesta en partes iguales. */
export async function restablecerFechasPlaneacion(id: string): Promise<boolean> {
  const profesor = await requerirProfesor();
  return modificar((db) => {
    const plan = db.planeaciones?.find((p) => p.id === id && p.profesorId === profesor.id);
    if (!plan) return false;
    plan.unidades.forEach((up, i) => {
      const claves = new Set(Object.keys(up.fechas ?? {}));
      if (!claves.size) return;
      delete up.fechas;
      fechasDeActividades(db, plan, i, claves);
    });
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

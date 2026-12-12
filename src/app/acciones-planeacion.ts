"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { borrarCarpeta, modificar } from "@/lib/almacen";
import { requerirProfesor } from "@/lib/sesion";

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

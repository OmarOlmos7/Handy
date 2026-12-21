"use server";

// Guía de primer ingreso: encenderla o apagarla (desde Configuración/Ajustes o desde el propio tutorial).
import { revalidatePath } from "next/cache";
import { modificar } from "@/lib/almacen";
import { alumnoActual, profesorActual } from "@/lib/sesion";
import type { RolGuia } from "@/lib/guia";

export async function cambiarGuia(rol: RolGuia, activa: boolean) {
  if (rol === "profesor") {
    const yo = await profesorActual();
    if (!yo) throw new Error("No autorizado");
    modificar((db) => {
      const p = db.profesores.find((x) => x.id === yo.id);
      if (p) p.guiaActiva = activa;
    });
    revalidatePath("/profesor", "layout");
    return;
  }
  const alumno = await alumnoActual();
  if (!alumno) throw new Error("No autorizado");
  modificar((db) => {
    const c = db.cuentasAlumno.find((x) => x.id === alumno.id);
    if (c) c.guiaActiva = activa;
  });
  revalidatePath("/alumno", "layout");
}

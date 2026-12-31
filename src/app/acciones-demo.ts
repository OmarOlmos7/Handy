"use server";

// Curso Demo 01: crearlo (profesores que ya tenían cuenta), restablecerlo o quitarlo desde Configuración.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { borrarCarpeta, modificar } from "@/lib/almacen";
import { agregarCursoDemo, quitarCursoDemo } from "@/lib/curso-demo";
import { crearHerramientasDemo, quitarHerramientasDemo } from "@/lib/curso-demo-servidor";
import { requerirProfesor } from "@/lib/sesion";

/** Crea el Curso Demo 01 del profesor (si no lo tiene) y lo abre. */
export async function crearCursoDemo() {
  const profesor = await requerirProfesor();
  const id = modificar((db) => agregarCursoDemo(db, profesor.id));
  crearHerramientasDemo(profesor.id);
  revalidatePath("/profesor", "layout");
  redirect(`/profesor/grupos/${id}`);
}

/** Borra el Curso Demo 01 con todo lo que cambió el profesor y lo vuelve a crear como nuevo. */
export async function restablecerCursoDemo() {
  const profesor = await requerirProfesor();
  const { carpetas, id } = modificar((db) => {
    const carpetas = quitarCursoDemo(db, profesor.id);
    return { carpetas, id: agregarCursoDemo(db, profesor.id) };
  });
  carpetas.forEach((c) => borrarCarpeta(c));
  quitarHerramientasDemo(profesor.id);
  crearHerramientasDemo(profesor.id);
  revalidatePath("/profesor", "layout");
  redirect(`/profesor/grupos/${id}`);
}

/** Quita el Curso Demo 01 y sus herramientas de ejemplo. */
export async function quitarCursoDemoProfesor() {
  const profesor = await requerirProfesor();
  const carpetas = modificar((db) => quitarCursoDemo(db, profesor.id));
  carpetas.forEach((c) => borrarCarpeta(c));
  quitarHerramientasDemo(profesor.id);
  revalidatePath("/profesor", "layout");
  redirect("/profesor/configuracion?s=demo#demo");
}

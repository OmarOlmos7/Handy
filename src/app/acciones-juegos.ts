"use server";

// Juega con Pascal: crear, duplicar y borrar juegos desde la lista del profesor (Herramientas).
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { nuevaPreguntaJuego } from "@/lib/juegos";
import { borrarJuego, copiarArchivosJuego, crearJuego, juegoDelProfesor } from "@/lib/juegos-servidor";
import { requerirProfesor } from "@/lib/sesion";

const idPregunta = () => randomUUID().slice(0, 12);

export async function nuevoJuego() {
  const profesor = await requerirProfesor();
  const j = crearJuego(profesor.id, "Juego sin título", [nuevaPreguntaJuego(idPregunta())]);
  redirect(`/profesor/juegos/${j.id}`);
}

export async function duplicarJuego(codigo: string) {
  const profesor = await requerirProfesor();
  const original = juegoDelProfesor(codigo, profesor.id);
  if (!original) return;
  const copia = crearJuego(profesor.id, `${original.titulo} (2)`, original.preguntas.map((p) => ({ ...p, id: idPregunta() })), original);
  copiarArchivosJuego(original.id, copia.id);
  revalidatePath("/profesor/juegos");
  redirect(`/profesor/juegos/${copia.id}`);
}

export async function eliminarJuego(codigo: string) {
  const profesor = await requerirProfesor();
  if (!juegoDelProfesor(codigo, profesor.id)) return;
  borrarJuego(codigo);
  revalidatePath("/profesor/juegos");
}

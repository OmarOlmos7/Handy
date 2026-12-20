"use server";

// Consultas en vivo: crear, duplicar y borrar desde la lista del profesor (Herramientas → Consultas).
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { nuevaDiapositiva } from "@/lib/consultas";
import { borrarConsulta, consultaDelProfesor, copiarImagenes, crearConsulta } from "@/lib/consultas-servidor";
import { textos } from "@/lib/i18n/servidor";
import { requerirProfesor } from "@/lib/sesion";

export async function nuevaConsulta() {
  const profesor = await requerirProfesor();
  const { t } = await textos();
  const c = crearConsulta(profesor.id, t.consultas.tituloOmision, [nuevaDiapositiva(randomUUID().slice(0, 12))]);
  redirect(`/profesor/consultas/${c.id}`);
}

export async function duplicarConsulta(codigo: string) {
  const profesor = await requerirProfesor();
  const original = consultaDelProfesor(codigo, profesor.id);
  if (!original) return;
  // La copia lleva las mismas preguntas e imágenes, sin respuestas.
  const copia = crearConsulta(profesor.id, `${original.titulo} (2)`, original.diapositivas.map((d) => ({ ...d, id: randomUUID().slice(0, 12) })));
  copiarImagenes(original.id, copia.id);
  revalidatePath("/profesor/consultas");
  redirect(`/profesor/consultas/${copia.id}`);
}

export async function eliminarConsulta(codigo: string) {
  const profesor = await requerirProfesor();
  if (!consultaDelProfesor(codigo, profesor.id)) return;
  borrarConsulta(codigo);
  revalidatePath("/profesor/consultas");
}

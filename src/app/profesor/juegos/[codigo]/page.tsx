import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditorJuego } from "@/components/juegos/editor";
import { juegoDelProfesor } from "@/lib/juegos-servidor";
import { requerirProfesor } from "@/lib/sesion";

export const metadata: Metadata = { title: "Juega con Pascal" };

/** Editor de un juego: reglas de puntos y preguntas con su respuesta correcta y tiempo. */
export default async function PaginaEditorJuego({ params }: PageProps<"/profesor/juegos/[codigo]">) {
  const { codigo } = await params;
  const profesor = await requerirProfesor();
  const juego = juegoDelProfesor(codigo, profesor.id);
  if (!juego) notFound();
  return <EditorJuego juego={juego} />;
}

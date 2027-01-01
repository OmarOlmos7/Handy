import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditorConsulta } from "@/components/consultas/editor";
import { consultaDelProfesor } from "@/lib/consultas-servidor";
import { textos } from "@/lib/i18n/servidor";
import { requerirProfesor } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.consultas.titulo };
}

/** Editor de una consulta en vivo (miniaturas, diapositiva y ajustes de cada pregunta). */
export default async function PaginaEditorConsulta({ params }: PageProps<"/profesor/consultas/[codigo]">) {
  const { codigo } = await params;
  const profesor = await requerirProfesor();
  const consulta = consultaDelProfesor(codigo, profesor.id);
  if (!consulta) notFound();
  return <EditorConsulta consulta={consulta} />;
}

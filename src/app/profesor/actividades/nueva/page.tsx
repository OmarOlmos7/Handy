import type { Metadata } from "next";
import { PaginaAltaActividad } from "@/components/pagina-alta-actividad";
import { textos } from "@/lib/i18n/servidor";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.profesor.nueva.titulo };
}

export default async function Nueva({ searchParams }: PageProps<"/profesor/actividades/nueva">) {
  const { grupo, tipo } = await searchParams;
  return <PaginaAltaActividad grupo={typeof grupo === "string" ? grupo : undefined} proyecto={tipo === "proyecto"} />;
}

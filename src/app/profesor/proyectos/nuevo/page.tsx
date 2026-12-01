import type { Metadata } from "next";
import { PaginaAltaActividad } from "@/components/pagina-alta-actividad";
import { textos } from "@/lib/i18n/servidor";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.marco.menu.nuevoProyecto };
}

/** "Nuevo proyecto" de la franja izquierda: el alta con el tipo Proyecto ya elegido (y el curso, si viene de uno). */
export default async function NuevoProyecto({ searchParams }: PageProps<"/profesor/proyectos/nuevo">) {
  const { grupo } = await searchParams;
  return <PaginaAltaActividad grupo={typeof grupo === "string" ? grupo : undefined} proyecto />;
}

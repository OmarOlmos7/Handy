import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaginaNuevoProyecto } from "@/components/pagina-nuevo-proyecto";
import { grupoDe } from "@/lib/almacen";
import { textos } from "@/lib/i18n/servidor";
import { datosProfesor } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.altaProyecto.nuevo.titulo };
}

/** Alta de un proyecto desde "Proyectos del grupo": el paso A de su ruta, con el curso fijo. */
export default async function NuevoProyecto({ params }: PageProps<"/profesor/grupos/[id]/proyectos/nuevo">) {
  const { id } = await params;
  const { db } = await datosProfesor();
  const grupo = grupoDe(db, id);
  if (!grupo) notFound();
  const { t } = await textos();
  return (
    <PaginaNuevoProyecto
      grupo={grupo.id}
      migas={[
        { texto: `${grupo.materia} · ${grupo.nombre}`, href: `/profesor/grupos/${grupo.id}` },
        { texto: t.proyecto.grupo.titulo, href: `/profesor/grupos/${grupo.id}/proyectos` },
      ]}
    />
  );
}

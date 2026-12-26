import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogoLogros } from "@/components/logros-catalogo";
import { BotonLink, Encabezado } from "@/components/ui";
import { grupoDe } from "@/lib/almacen";
import { logrosDe } from "@/lib/logros";
import { datosProfesor } from "@/lib/sesion";

export const metadata: Metadata = { title: "Catálogo de insignias" };

/** Catálogo de insignias, puntos y premios del curso (se abre desde el engrane de la tarjeta). */
export default async function CatalogoInsignias({ params }: PageProps<"/profesor/grupos/[id]/insignias/catalogo">) {
  const { id } = await params;
  const { db } = await datosProfesor();
  const grupo = grupoDe(db, id);
  if (!grupo) notFound();
  const l = logrosDe(db, grupo.id);
  return (
    <>
      <Encabezado
        migas={[
          { texto: "Mis cursos", href: "/profesor" },
          { texto: `${grupo.materia} · ${grupo.nombre}`, href: `/profesor/grupos/${grupo.id}` },
          { texto: "Insignias y puntos", href: `/profesor/grupos/${grupo.id}/insignias` },
        ]}
        titulo="Personalizar insignias, puntos y premios"
        subtitulo={l.activo ? "La gamificación está activa en este curso." : "La gamificación está apagada: actívala en el engrane de la tarjeta o en el tablero del grupo."}
        acciones={
          <BotonLink variante="secundario" href={`/profesor/grupos/${grupo.id}/insignias`}>
            🏆 Tablero del grupo
          </BotonLink>
        }
      />
      <CatalogoLogros key={JSON.stringify(l.insignias.map((i) => i.id))} grupoId={grupo.id} inicial={{ insignias: l.insignias, premios: l.premios, puntos: l.puntos }} />
    </>
  );
}

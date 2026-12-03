import { redirect } from "next/navigation";

/** El Tablero SOLO ahora va dentro de "Perfil de aprendizaje del grupo"; la ruta anterior lleva ahí. */
export default async function TableroSoloGrupo({ params }: PageProps<"/profesor/grupos/[id]/perfil/solo">) {
  const { id } = await params;
  redirect(`/profesor/grupos/${encodeURIComponent(id)}/perfil#solo`);
}

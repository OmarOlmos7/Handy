import { redirect } from "next/navigation";

/**
 * "Más de mi perfil" ya va en la misma página del perfil de aprendizaje (columna derecha; pedido de
 * Omar, 2026-12-03). Esta dirección se conserva para los enlaces viejos y lleva al perfil.
 */
export default async function TableroDelAlumno({ params }: PageProps<"/alumno/cursos/[id]/perfil/tablero">) {
  const { id } = await params;
  redirect(`/alumno/cursos/${id}/perfil`);
}

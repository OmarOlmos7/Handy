import { NuevaPlaneacion } from "@/components/nueva-planeacion";
import { Encabezado } from "@/components/ui";
import { textos } from "@/lib/i18n/servidor";
import { datosProfesor } from "@/lib/sesion";

/**
 * Crear Planeación Didáctica iA sobre un curso y una asignatura ya dados de alta (pedido de Omar,
 * 2026-12-15). Sin la lista de planeaciones: cada curso abre la suya en "Planeación académica".
 */
export default async function PaginaPlaneaciones({ searchParams }: PageProps<"/profesor/planeacion">) {
  const { grupo } = await searchParams;
  const { profesor, db } = await datosProfesor();
  const { t } = await textos();
  const tp = t.planeacion;
  const planes = (db.planeaciones ?? []).filter((p) => p.profesorId === profesor.id);
  const cursos = db.grupos
    .filter((g) => g.profesorId === profesor.id && !g.archivado)
    .map((g) => ({
      id: g.id,
      materia: g.materia,
      nombre: g.nombre,
      asignaturaId: g.asignaturaId || undefined,
      inicio: g.inicio,
      fin: g.fin,
      planId: planes.find((p) => p.grupoId === g.id)?.id,
    }));
  const asignaturas = (db.asignaturas ?? []).filter((a) => a.profesorId === profesor.id).map((a) => ({ id: a.id, nombre: a.nombre, unidades: a.unidades.length }));
  return (
    <>
      <Encabezado migas={[{ texto: t.profesor.comun.panel, href: "/profesor" }]} titulo={tp.titulo} subtitulo={tp.subtitulo} />
      <div className="mx-auto max-w-4xl">
        <NuevaPlaneacion cursos={cursos} asignaturas={asignaturas} cursoInicial={typeof grupo === "string" ? grupo : undefined} />
      </div>
    </>
  );
}

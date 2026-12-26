import { ConFlujo } from "@/components/flujo-actividad";
import { notFound, redirect } from "next/navigation";
import { EditorManual } from "@/components/editor-manual";
import { Encabezado } from "@/components/ui";
import { actividadDe, grupoDe } from "@/lib/almacen";
import { datosProfesor } from "@/lib/sesion";
import { textos } from "@/lib/i18n/servidor";
import { conPuntaje } from "@/lib/modalidad";
import { escalaDe } from "@/lib/estadisticas";
import { leerFormato } from "@/lib/plataforma";

/** "Creación manual": el profesor arma el contenido y los reactivos de cada sección de la estructura. */
export default async function Manual({ params }: PageProps<"/profesor/actividades/[id]/manual">) {
  const { id } = await params;
  const { db } = await datosProfesor();
  const actividad = actividadDe(db, id);
  if (!actividad) notFound();
  if (!actividad.manual) redirect(`/profesor/actividades/${id}/hoja`);
  const grupo = grupoDe(db, actividad.grupoId)!;
  const { t } = await textos();
  const te = t.manual.editor;
  return (
    <>
      <Encabezado
        migas={[
          { texto: t.profesor.comun.panel, href: "/profesor" },
          { texto: `${grupo.materia} · ${grupo.nombre}`, href: `/profesor/grupos/${grupo.id}` },
          { texto: actividad.titulo, href: `/profesor/actividades/${id}/hoja` },
        ]}
        titulo={`${actividad.secuencia ? t.secuencia.tarjeta : te.titulo} · ${actividad.titulo}`}
        subtitulo={actividad.secuencia ? t.secuencia.editorSubtitulo : te.subtitulo}
      />
      <ConFlujo vista={1} db={db} actividad={actividad}>
        <EditorManual
          actividadId={id}
          seccionesIniciales={actividad.manual.secciones}
          formato={leerFormato(actividad.formato)}
          escala={conPuntaje(actividad) ? escalaDe(actividad) : undefined}
          conEntregas={db.entregas.some((e) => e.actividadId === id && e.estado !== "sin_entregar")}
        />
      </ConFlujo>
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EncabezadoProyecto } from "@/components/encabezado-proyecto";
import { EquiposProyecto } from "@/components/equipos-proyecto";
import { ConFlujoProyecto } from "@/components/flujo-proyecto";
import { leer } from "@/lib/almacen";
import { textos } from "@/lib/i18n/servidor";
import { accesoProyecto } from "@/lib/proyectos-servidor";
import { requerirProfesor } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.altaProyecto.equipos.titulo };
}

/** Paso C de la ruta del proyecto: los equipos en tarjetas (nombre e integrantes). Solo el profesor del curso. */
export default async function EquiposDelProyecto({ params }: PageProps<"/profesor/proyectos/[id]/equipos">) {
  const { id } = await params;
  const profesor = await requerirProfesor();
  const db = await leer();
  const acceso = accesoProyecto(db, id, profesor.id);
  if (!acceso?.esDueno) notFound();
  const { proyecto, grupo } = acceso;
  const { t } = await textos();
  return (
    <>
      <EncabezadoProyecto t={t} proyecto={proyecto} grupo={grupo} esDueno activa="equipos" />
      <ConFlujoProyecto vista="equipos" proyecto={proyecto} t={t}>
        <EquiposProyecto
          key={proyecto.equipos.map((q) => q.id).join()}
          proyectoId={proyecto.id}
          grupoId={grupo.id}
          inicial={proyecto.equipos}
          alumnos={grupo.alumnos.filter((a, i) => grupo.alumnos.findIndex((x) => x.matricula === a.matricula) === i).map((a) => ({ matricula: a.matricula, nombre: a.nombre }))}
          etapasPorEquipo={proyecto.etapas.filter((e) => e.porEquipo).map((e) => e.nombre)}
        />
      </ConFlujoProyecto>
    </>
  );
}

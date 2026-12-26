import { IconoIA } from "@/components/nueva-planeacion";
import { BotonLink, Encabezado } from "@/components/ui";
import { VistaPlaneacion } from "@/components/vista-planeacion";
import { textos } from "@/lib/i18n/servidor";
import { datosProfesor } from "@/lib/sesion";

/**
 * Planeación académica del curso, en la administración del curso (arriba de Actividades). Es la
 * planeación más reciente que se creó para este curso; si no hay, invita a crearla.
 */
export default async function PaginaPlaneacionCurso({ params }: PageProps<"/profesor/grupos/[id]/planeacion">) {
  const { id } = await params;
  const { profesor, db } = await datosProfesor();
  const plan = (db.planeaciones ?? []).find((p) => p.grupoId === id && p.profesorId === profesor.id);
  if (plan) return <VistaPlaneacion planId={plan.id} enCurso />;
  const { t } = await textos();
  const grupo = db.grupos.find((g) => g.id === id);
  return (
    <>
      <Encabezado
        migas={[
          { texto: t.profesor.comun.panel, href: "/profesor" },
          ...(grupo ? [{ texto: `${grupo.materia} · ${grupo.nombre}`, href: `/profesor/grupos/${grupo.id}` }] : []),
        ]}
        titulo={t.planeacion.curso.titulo}
      />
      <div className="mx-auto max-w-2xl rounded-xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
        <p className="text-sm text-slate-600">{t.planeacion.curso.sinPlaneacion}</p>
        <BotonLink href={`/profesor/planeacion?grupo=${encodeURIComponent(id)}`} className="mt-4">
          <IconoIA /> {t.planeacion.curso.crear}
        </BotonLink>
      </div>
    </>
  );
}

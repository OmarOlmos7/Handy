import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PlannerEquipo } from "@/components/planner-equipo";
import { Tarjeta } from "@/components/ui";
import { leer } from "@/lib/almacen";
import { ahoraEnMexico } from "@/lib/asesorias";
import { textos } from "@/lib/i18n/servidor";
import { hitosDeProyecto, tareasDeEquipo } from "@/lib/planner";
import { nombresPlanner } from "@/lib/planner-servidor";
import { equipoDe } from "@/lib/proyectos";
import { alumnoActual } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.planner.nombre };
}

/** iEureka planner del equipo del alumno en un proyecto: Gantt de sus actividades y chat de cada una. */
export default async function PlannerAlumno({ params }: PageProps<"/alumno/cursos/[id]/proyecto/[proyectoId]/planner">) {
  const { id, proyectoId } = await params;
  const alumno = await alumnoActual();
  if (!alumno) redirect("/alumno");
  const curso = alumno.cursos.find((c) => c.grupo.id === id);
  if (!curso) notFound();
  const { grupo, alumno: enCurso } = curso;
  const db = await leer();
  const proyecto = (db.proyectos ?? []).find((p) => p.id === proyectoId && p.grupoId === grupo.id);
  if (!proyecto) notFound();
  const { t } = await textos();
  const tp = t.planner;
  const equipo = equipoDe(proyecto, enCurso.matricula);
  const integrantes = equipo ? grupo.alumnos.filter((a) => equipo.matriculas.includes(a.matricula)).map((a) => ({ matricula: a.matricula, nombre: a.nombre })) : [];
  return (
    <>
      <div className="mb-6">
        <nav className="mb-1 flex flex-wrap gap-1 text-sm text-slate-500" aria-label={t.profesor.comun.ruta}>
          <Link href="/alumno" className="hover:text-tinta-700">
            {t.alumno.panel.titulo}
          </Link>
          <span>/</span>
          <Link href={`/alumno/cursos/${grupo.id}`} className="hover:text-tinta-700">
            {grupo.materia} · {grupo.nombre}
          </Link>
          <span>/</span>
          <Link href={`/alumno/cursos/${grupo.id}/proyecto`} className="hover:text-tinta-700">
            {proyecto.titulo}
          </Link>
        </nav>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">📅 {tp.nombre}</h1>
        <p className="mt-1 text-sm text-slate-600">{tp.subtitulo}</p>
        {equipo && (
          <p className="mt-2 text-sm text-slate-700">
            <span className="font-semibold">👥 {equipo.nombre}</span> · {integrantes.map((a) => a.nombre).join(", ")}
          </p>
        )}
      </div>
      {equipo ? (
        <PlannerEquipo
          proyectoId={proyecto.id}
          equipoId={equipo.id}
          integrantes={integrantes}
          tareas={tareasDeEquipo(db.planner, proyecto.id, equipo.id)}
          hitos={hitosDeProyecto(proyecto)}
          hoy={ahoraEnMexico().fecha}
          puedeEditar
          yo={`alumno:${enCurso.matricula}`}
          moderador={false}
          nombres={nombresPlanner(db, grupo, proyecto)}
        />
      ) : (
        <Tarjeta className="text-sm text-slate-600">{tp.sinEquipo}</Tarjeta>
      )}
    </>
  );
}

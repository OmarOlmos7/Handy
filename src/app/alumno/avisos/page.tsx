import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ChatAvisos } from "@/components/chat-avisos";
import { Encabezado } from "@/components/ui";
import { leer } from "@/lib/almacen";
import { avisosDelAlumno, avisosDelGrupo } from "@/lib/avisos";
import { vistaAlumno } from "@/lib/avisos-vista";
import { textos } from "@/lib/i18n/servidor";
import { alumnoActual } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.avisos.meta };
}

/** Avisos de todos los cursos del alumno. */
export default async function AvisosAlumno({ searchParams }: PageProps<"/alumno/avisos">) {
  const { c: inicial } = await searchParams;
  const alumno = await alumnoActual();
  if (!alumno) redirect("/alumno");
  const { t, locale } = await textos();
  const ta = t.avisos;
  const db = await leer();
  const cursos = alumno.cursos.map(({ grupo, alumno: enCurso }) => {
    const todos = avisosDelGrupo(db.avisos ?? [], grupo.id);
    const nombreProfesor = db.profesores.find((p) => p.id === grupo.profesorId)?.nombre ?? ta.tuProfesor;
    return {
      grupo,
      avisos: avisosDelAlumno(todos, grupo.id, enCurso.matricula).map((a) => ({
        orden: a.enviadoEn,
        vista: { ...vistaAlumno(a, { grupo, todos, nombreProfesor, locale, conCurso: true }, enCurso.matricula), cursoHref: `/alumno/cursos/${grupo.id}/avisos` },
      })),
    };
  });
  const avisos = cursos
    .flatMap((c) => c.avisos)
    .sort((a, b) => b.orden.localeCompare(a.orden))
    .map((x) => x.vista);

  return (
    <>
      <Encabezado titulo={ta.titulo} subtitulo={ta.alumnoPanel.subtitulo} />
      <ChatAvisos
        avisos={avisos}
        rol="alumno"
        vacio={ta.alumnoPanel.ninguno}
        cursos={cursos.map(({ grupo }) => ({ id: grupo.id, nombre: `${grupo.materia} · ${grupo.nombre}` }))}
        inicial={typeof inicial === "string" ? inicial : undefined}
      />
    </>
  );
}

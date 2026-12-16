import type { Metadata } from "next";
import { ChatAvisos, type CursoDestino } from "@/components/chat-avisos";
import { Encabezado } from "@/components/ui";
import { avisosDelGrupo, equiposDelGrupo } from "@/lib/avisos";
import { vistaProfesor } from "@/lib/avisos-vista";
import { textos } from "@/lib/i18n/servidor";
import { datosProfesor } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.avisos.meta };
}

/**
 * Avisos del profesor de todos sus cursos, como un chat: arriba los destinatarios, a la izquierda las
 * conversaciones y abajo la línea para escribir un aviso nuevo a cualquier curso.
 */
export default async function AvisosProfesor({ searchParams }: PageProps<"/profesor/avisos">) {
  const { c } = await searchParams;
  const { db, profesor } = await datosProfesor();
  const { t, locale } = await textos();
  const ta = t.avisos;
  const grupos = db.grupos.filter((g) => !g.archivado);
  const avisos = grupos
    .flatMap((grupo) => {
      const todos = avisosDelGrupo(db.avisos ?? [], grupo.id);
      return todos.map((a) => ({
        orden: a.enviadoEn,
        vista: { ...vistaProfesor(a, { grupo, todos, nombreProfesor: profesor.nombre, locale, conCurso: true }), cursoHref: `/profesor/grupos/${grupo.id}/avisos` },
      }));
    })
    .sort((a, b) => b.orden.localeCompare(a.orden))
    .map((x) => x.vista);
  const destinos: CursoDestino[] = grupos.map((grupo) => ({
    id: grupo.id,
    nombre: `${grupo.materia} · ${grupo.nombre}`,
    alumnos: [...grupo.alumnos].sort((a, b) => a.nombre.localeCompare(b.nombre, locale)).map((a) => ({ matricula: a.matricula, nombre: a.nombre })),
    equipos: equiposDelGrupo(db, grupo.id).map((e) => ({ valor: `equipo:${e.proyectoId}:${e.equipoId}`, nombre: e.nombre, proyecto: e.proyecto, n: e.matriculas.length })),
  }));

  return (
    <>
      <Encabezado titulo={ta.titulo} subtitulo={ta.panel.subtitulo} />
      <ChatAvisos avisos={avisos} rol="profesor" vacio={ta.panel.ningunoEnviado} destinos={destinos} inicial={typeof c === "string" ? c : undefined} />
    </>
  );
}

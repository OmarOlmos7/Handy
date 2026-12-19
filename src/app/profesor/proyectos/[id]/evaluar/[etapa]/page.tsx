import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Encabezado, Tarjeta } from "@/components/ui";
import { leer } from "@/lib/almacen";
import { textos } from "@/lib/i18n/servidor";
import { avanceEtapa, evaluadoresEtapa } from "@/lib/proyectos";
import { accesoProyecto } from "@/lib/proyectos-servidor";
import { requerirProfesor } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.marco.proyectoCurso.evaluarEtapa };
}

/**
 * "Evaluar" de una etapa (desde Actividades proyecto): lleva a la rúbrica del primer equipo o alumno
 * que el profesor aún no termina de evaluar (o al primero, si ya los terminó todos).
 */
export default async function EvaluarEtapaInicio({ params }: PageProps<"/profesor/proyectos/[id]/evaluar/[etapa]">) {
  const { id, etapa: etapaId } = await params;
  const profesor = await requerirProfesor();
  const db = await leer();
  const acceso = accesoProyecto(db, id, profesor.id);
  if (!acceso) notFound();
  const { proyecto, grupo, esDueno } = acceso;
  const etapa = proyecto.etapas.find((e) => e.id === etapaId);
  if (!etapa || (!esDueno && !evaluadoresEtapa(proyecto, etapa).includes(profesor.id))) notFound();
  const evaluaciones = (db.evaluacionesProyecto ?? []).filter((e) => e.proyectoId === id);
  const entregas = (db.entregasProyecto ?? []).filter((e) => e.proyectoId === id);
  const filas = avanceEtapa(proyecto, etapa, grupo.alumnos, evaluaciones, entregas, profesor.id);
  const siguiente = filas.find((f) => !f.mia?.terminada) ?? filas[0];
  if (siguiente) redirect(`/profesor/proyectos/${id}/evaluar/${etapa.id}/${encodeURIComponent(siguiente.sujeto)}`);
  const { t } = await textos();
  const tp = t.marco.proyectoCurso;
  const volver = esDueno ? `/profesor/grupos/${grupo.id}?vista=proyecto#etapa-curso-${etapa.id}` : `/profesor/proyectos/${id}?etapa=${etapa.id}`;
  return (
    <>
      <Encabezado
        migas={[{ texto: t.profesor.comun.panel, href: "/profesor" }, ...(esDueno ? [{ texto: `${grupo.materia} · ${grupo.nombre}`, href: `/profesor/grupos/${grupo.id}?vista=proyecto` }] : [])]}
        rutaEtiqueta={t.profesor.comun.ruta}
        titulo={`${tp.evaluarEtapa}: ${etapa.nombre}`}
        subtitulo={`🏆 ${proyecto.titulo}`}
      />
      <Tarjeta className="text-sm text-slate-600">
        {tp.sinSujetos}{" "}
        <Link href={volver} className="font-medium text-tinta-700 hover:underline">
          {tp.volver}
        </Link>
      </Tarjeta>
    </>
  );
}

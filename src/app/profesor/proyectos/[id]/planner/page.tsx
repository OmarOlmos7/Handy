import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EncabezadoProyecto } from "@/components/encabezado-proyecto";
import { PlannerEquipo } from "@/components/planner-equipo";
import { Tarjeta } from "@/components/ui";
import { leer } from "@/lib/almacen";
import { ahoraEnMexico } from "@/lib/asesorias";
import { textos } from "@/lib/i18n/servidor";
import { hitosDeProyecto, resumenPlanner, tareasDeEquipo } from "@/lib/planner";
import { nombresPlanner } from "@/lib/planner-servidor";
import { accesoProyecto } from "@/lib/proyectos-servidor";
import { requerirProfesor } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.planner.nombre };
}

/**
 * iEureka planner visto por el profesor: una pestaña por equipo con su avance; el Gantt del equipo
 * elegido y el chat de cada actividad. El profesor comenta; solo el equipo edita sus actividades.
 */
export default async function PlannerProfesor({ params, searchParams }: PageProps<"/profesor/proyectos/[id]/planner">) {
  const { id } = await params;
  const { equipo: elegido } = await searchParams;
  const profesor = await requerirProfesor();
  const db = await leer();
  const acceso = accesoProyecto(db, id, profesor.id);
  if (!acceso) notFound();
  const { proyecto, grupo, esDueno } = acceso;
  const { t } = await textos();
  const tp = t.planner;
  const hoy = ahoraEnMexico().fecha;
  const equipo = proyecto.equipos.find((q) => q.id === elegido) ?? proyecto.equipos[0];
  const integrantes = equipo ? grupo.alumnos.filter((a) => equipo.matriculas.includes(a.matricula)).map((a) => ({ matricula: a.matricula, nombre: a.nombre })) : [];
  return (
    <>
      <EncabezadoProyecto t={t} proyecto={proyecto} grupo={grupo} esDueno={esDueno} activa="planner" />
      <p className="mb-4 text-sm text-slate-600">
        📅 <span className="font-semibold">{tp.nombre}</span> · {tp.subtitulo}
      </p>
      {!equipo ? (
        <Tarjeta className="text-sm text-slate-600">{tp.sinEquipos}</Tarjeta>
      ) : (
        <>
          <nav className="mb-4 flex gap-2 overflow-x-auto pb-1" aria-label={tp.equipo}>
            {proyecto.equipos.map((q) => {
              const r = resumenPlanner(tareasDeEquipo(db.planner, proyecto.id, q.id), hoy);
              const activo = q.id === equipo.id;
              return (
                <Link
                  key={q.id}
                  href={`/profesor/proyectos/${proyecto.id}/planner?equipo=${q.id}`}
                  aria-current={activo ? "page" : undefined}
                  className={`shrink-0 rounded-xl px-4 py-2 text-sm ring-1 transition ${activo ? "bg-tinta-600 text-white ring-tinta-600" : "bg-white text-slate-700 ring-slate-200 hover:ring-tinta-300"}`}
                >
                  <span className="block font-semibold">👥 {q.nombre}</span>
                  <span className={`block text-xs ${activo ? "text-tinta-100" : "text-slate-500"}`}>
                    {r.total} {tp.resumen.total.toLowerCase()} · {r.avance}%{r.atrasadas ? ` · ⚠ ${r.atrasadas}` : ""}
                  </span>
                </Link>
              );
            })}
          </nav>
          <p className="mb-3 text-sm text-slate-700">
            <span className="font-semibold">{tp.integrantes}:</span> {integrantes.map((a) => a.nombre).join(", ") || "—"}
          </p>
          <p className="mb-4 rounded-lg bg-tinta-50 px-4 py-2 text-sm text-tinta-700">{tp.verComoProfesor}</p>
          <PlannerEquipo
            key={equipo.id}
            proyectoId={proyecto.id}
            equipoId={equipo.id}
            integrantes={integrantes}
            tareas={tareasDeEquipo(db.planner, proyecto.id, equipo.id)}
            hitos={hitosDeProyecto(proyecto)}
            hoy={hoy}
            puedeEditar={false}
            yo={`profesor:${profesor.id}`}
            moderador={esDueno}
            nombres={nombresPlanner(db, grupo, proyecto)}
          />
        </>
      )}
    </>
  );
}

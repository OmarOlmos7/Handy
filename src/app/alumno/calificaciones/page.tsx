import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Encabezado, Tarjeta, colorCalificacion } from "@/components/ui";
import { num } from "@/components/tablero";
import { leer } from "@/lib/almacen";
import { colorDe, coloresPorCurso } from "@/lib/colores";
import { calificacionCurso, cuadernoCompletoAlumno, promedioGeneral } from "@/lib/calificaciones-alumno";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { alumnoActual } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.tableroAlumno.calificaciones.titulo };
}

/**
 * Resumen de calificaciones del alumno en todos sus cursos: por curso, su promedio en cada tipo de
 * actividad (con lo que vale en ese curso) y la calificación final. Los números salen del mismo
 * cuaderno que ve el alumno dentro de cada curso.
 */
export default async function CalificacionesAlumno() {
  const alumno = await alumnoActual();
  if (!alumno) redirect("/alumno");
  const { t } = await textos();
  const tq = t.tableroAlumno.calificaciones;
  const db = await leer();
  const ahora = new Date();
  const cuenta = db.cuentasAlumno.find((c) => c.id === alumno.id);
  const archivados = cuenta?.archivados ?? {};
  const cursos = alumno.cursos
    .filter(({ grupo }) => !archivados[grupo.id])
    .map(({ grupo, alumno: enCurso }) => {
      const { cuaderno, autoestudio } = cuadernoCompletoAlumno(db, grupo, enCurso.matricula, { sinEtiqueta: t.profesor.calculo.sinEtiqueta, proyecto: t.proyecto.chip }, ahora);
      return calificacionCurso(grupo, cuaderno, autoestudio);
    });
  const general = promedioGeneral(cursos);
  // Cada curso en su pastel: el mismo color de su tarjeta en el panel; si no tiene, uno libre.
  const colores = coloresPorCurso(
    alumno.cursos.filter(({ grupo }) => !archivados[grupo.id]).map(({ grupo }) => ({ grupoId: grupo.id, color: cuenta?.colores?.[grupo.id] ?? grupo.color })),
  );
  const actividades = (n: number) => (n === 1 ? tq.actividades1 : formato(tq.actividadesN, { n }));

  return (
    <>
      <Encabezado migas={[{ texto: t.alumno.panel.titulo, href: "/alumno" }]} rutaEtiqueta={t.profesor.comun.ruta} titulo={`📊 ${tq.titulo}`} subtitulo={tq.subtitulo} />
      {cursos.length === 0 ? (
        <Tarjeta className="text-sm text-slate-600">{tq.sinCursos}</Tarjeta>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 sm:max-w-md">
            <Tarjeta className="!p-4">
              <p className="text-xs text-slate-500">{tq.general}</p>
              <p className={`mt-1 text-3xl font-semibold tabular-nums ${general.promedio === null ? "text-slate-400" : colorCalificacion(general.promedio, general.escala)}`}>
                {general.promedio === null ? "—" : num(general.promedio)}
              </p>
            </Tarjeta>
            <Tarjeta className="!p-4">
              <p className="text-xs text-slate-500">{tq.cursos}</p>
              <p className="mt-1 text-3xl font-semibold text-slate-900 tabular-nums">{cursos.length}</p>
            </Tarjeta>
          </div>
          <p className="-mt-3 mb-6 text-xs text-slate-500">
            {general.promedio === null ? tq.generalVacio : formato(general.cursos === 1 ? tq.generalNota1 : tq.generalNota, { n: general.cursos, e: general.escala })}
          </p>

          <ul className="space-y-3">
            {cursos.map((c) => (
              <li key={c.grupoId} className={`rounded-xl p-4 shadow-sm ring-1 sm:p-5 ${colorDe(colores.get(c.grupoId))?.pastel ?? "bg-white ring-slate-200"}`}>
                <div className="grid gap-4 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_7rem] md:items-start">
                  <div className="min-w-0">
                    <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">{tq.curso}</p>
                    <p className="font-semibold text-slate-900">{c.curso}</p>
                    <Link href={`/alumno/cursos/${c.grupoId}/cuaderno`} className="mt-1 inline-block text-sm text-tinta-700 hover:underline">
                      {tq.verCuaderno} →
                    </Link>
                  </div>
                  <div className="min-w-0">
                    <p className="mb-2 text-xs font-medium tracking-wide text-slate-500 uppercase">{tq.tipos}</p>
                    {c.tipos.length === 0 && !c.autoestudio ? (
                      <p className="text-sm text-slate-500">{tq.sinActividades}</p>
                    ) : (
                      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                        {c.tipos.map((x) => (
                          <li key={x.etiqueta} className="flex items-center justify-between gap-2 rounded-lg bg-white/80 px-3 py-2 ring-1 ring-slate-200">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-slate-800" title={x.etiqueta}>
                                {x.etiqueta}
                              </p>
                              <p className="text-xs text-slate-500">
                                {x.peso !== undefined && <span className="font-semibold text-slate-600">{x.peso}% · </span>}
                                {actividades(x.actividades)}
                              </p>
                            </div>
                            <span className={`shrink-0 text-lg font-semibold tabular-nums ${x.promedio === null ? "text-slate-400" : colorCalificacion(x.promedio, c.escala)}`} title={x.promedio === null ? tq.sinCalificar : undefined}>
                              {x.promedio === null ? "—" : num(x.promedio)}
                            </span>
                          </li>
                        ))}
                        {c.autoestudio && (
                          <li className="flex items-center justify-between gap-2 rounded-lg bg-violet-50 px-3 py-2 ring-1 ring-violet-200">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-violet-900">✨ {tq.autoestudio}</p>
                              <p className="text-xs text-violet-700">
                                <span className="font-semibold">{c.autoestudio.peso}%</span> · {formato(tq.sobre, { e: 100 })}
                              </p>
                            </div>
                            <span className={`shrink-0 text-lg font-semibold tabular-nums ${c.autoestudio.promedio === null ? "text-slate-400" : colorCalificacion(c.autoestudio.promedio, 100)}`}>
                              {c.autoestudio.promedio === null ? "—" : num(c.autoestudio.promedio)}
                            </span>
                          </li>
                        )}
                      </ul>
                    )}
                    <p className="mt-2 text-xs text-slate-500">{c.conPlan ? formato(tq.avance, { p: c.ponderacionActual }) : tq.sinPlan}</p>
                  </div>
                  <div className="flex items-baseline gap-2 border-t border-black/5 pt-3 md:block md:border-0 md:pt-0 md:text-right">
                    <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">{tq.final}</p>
                    <p className={`text-3xl font-bold tabular-nums ${c.final === null ? "text-slate-400" : colorCalificacion(c.final, c.escala)}`}>{c.final === null ? "—" : num(c.final)}</p>
                    <p className="text-xs text-slate-500">{formato(tq.sobre, { e: c.escala })}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
